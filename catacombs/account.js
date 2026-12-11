/* Catacombs — the site account, if you want one (2026-12-10, docs/ACCOUNTS.md)
   ────────────────────────────────────────────────────────────────────────────
   Ric: "people can make accounts if they want. which will save their settings and prizes. but you shouldnt need to sign
   in", and "this should be the same account to my website". So this is the site account (ATLAS's Supabase project,
   atlas/config.js), signed into at /account/?for=catacombs, the session the rest of the site keeps in this browser.
   Signed out, it does nothing at all and the game is exactly what it was.

   Signed in, it does three things:
   - keeps the game's own settings (the `catacombs:*` local storage) on the account, so they follow you;
   - in a server, records the steps (rules/proof.js), sends the world's fingerprints as they are made, and at each of
     a prize's moments sends a proof, which a checker that is not yours replays before the prize is kept. No browser
     can write a prize, yours included;
   - says, in Garnier's voice, that the crown is being checked, and when it is kept.

   Talks to Supabase over plain HTTP, no SDK, the way KONDRITE's cloud.js does (no dependencies in a room's page). The
   session is supabase-js's own, read and refreshed in its own storage key, so signing in or out anywhere on the site
   is signing in or out here.                                                                                         */
(() => {
  "use strict";
  const cfg = self.CONFIG || {}, URL_ = cfg.SUPABASE_URL, KEY = cfg.SUPABASE_ANON_KEY, Proof = self.CatacombsProof;
  if (!URL_ || !KEY || typeof fetch !== "function") return;
  const STORE = "sb-" + new URL(URL_).hostname.split(".")[0] + "-auth-token";
  const KEEP = ["catacombs:settings", "catacombs:controls", "catacombs:dress", "catacombs:name", "catacombs:reward"];
  const SYNCED = "catacombs:account-synced", WAITING = "catacombs:account-claims";
  const ls = { get: k => { try { return localStorage.getItem(k); } catch (e) { return null; } }, set: (k, v) => { try { v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v); } catch (e) {} } };

  /* ---- the session ---- */
  const read = () => { try { const s = JSON.parse(ls.get(STORE) || "null"); return s && s.access_token && s.user ? s : null; } catch (e) { return null; } };
  let refreshing = null;
  async function session() {
    const s = read(); if (!s) return null;
    if ((s.expires_at || 0) * 1000 - Date.now() > 60000) return s;
    if (!refreshing) refreshing = (async () => {
      try {
        const r = await fetch(URL_ + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
        if (!r.ok) { if (r.status === 400 || r.status === 401) ls.set(STORE, null); return null; }
        const d = await r.json(); if (!d.expires_at && d.expires_in) d.expires_at = Math.floor(Date.now() / 1000) + d.expires_in;
        ls.set(STORE, JSON.stringify(d)); return d;
      } catch (e) { return null; } finally { setTimeout(() => { refreshing = null; }, 0); }
    })();
    return refreshing;
  }
  async function rest(path, opts = {}) {
    const s = await session(); if (!s) throw new Error("signed out");
    const r = await fetch(URL_ + path, { method: opts.method || "GET", keepalive: !!opts.keepalive, headers: Object.assign({ apikey: KEY, authorization: "Bearer " + s.access_token, "content-type": "application/json" }, opts.headers || {}), body: opts.body == null ? undefined : JSON.stringify(opts.body) });
    if (!r.ok) { let why = ""; try { why = (await r.json()).message || ""; } catch (e) {} throw Object.assign(new Error(why || "the account service said " + r.status), { status: r.status }); }
    const t = await r.text(); return t ? JSON.parse(t) : null;
  }
  const rpc = (fn, args, keepalive) => rest("/rest/v1/rpc/" + fn, { method: "POST", body: args, keepalive });

  /* Which account a player is, inside the world: a short tag, not the account (core.js `sign`). */
  let tagOf = null;
  const tag = async () => {
    const s = read(); if (!s) return null;
    if (tagOf && tagOf.id === s.user.id) return tagOf.t;
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("catacombs:" + s.user.id)));
    tagOf = { id: s.user.id, t: [...d.slice(0, 8)].map(b => b.toString(16).padStart(2, "0")).join("") }; return tagOf.t;
  };

  /* ---- settings ----
     What is on the account wins when it changed since this browser last synced (another device), and the page starts
     again once to read it; otherwise what is here is sent. Then anything changed here is sent within a few seconds. */
  const local = () => { const o = {}; for (const k of KEEP) { const v = ls.get(k); if (v != null) o[k] = v; } return o; };
  let sent = null;
  async function pull() {
    const rows = await rest("/rest/v1/catacombs_players?select=settings,updated_at");
    const row = rows && rows[0], mine = local(), last = ls.get(SYNCED);
    if (row && row.updated_at !== last && Object.keys(row.settings || {}).length) {
      const theirs = row.settings, differ = KEEP.some(k => (theirs[k] == null ? null : String(theirs[k])) !== (mine[k] == null ? null : mine[k]));
      for (const k of KEEP) ls.set(k, theirs[k] == null ? null : String(theirs[k]));
      ls.set(SYNCED, row.updated_at); sent = JSON.stringify(local());
      if (differ && !sessionStorage.getItem("catacombs:account-reloaded")) { sessionStorage.setItem("catacombs:account-reloaded", "1"); location.reload(); }
      return;
    }
    sent = row ? JSON.stringify(row.settings || {}) : "{}";
    await push();
  }
  async function push() {
    const now = JSON.stringify(local()); if (now === sent) return;
    const rows = await rest("/rest/v1/catacombs_players?on_conflict=user_id", { method: "POST", headers: { prefer: "resolution=merge-duplicates,return=representation" }, body: { settings: JSON.parse(now), updated_at: new Date().toISOString() } });
    sent = now; if (rows && rows[0]) ls.set(SYNCED, rows[0].updated_at);
  }

  /* ---- a server: the trail, and the proofs ---- */
  let marks = new Map(), markT = 0, say = null;   // game → [[k, h]]
  async function sendMarks(keepalive) {
    for (const [game, list] of marks) { if (!list.length) continue; const out = list.splice(0, 300); try { await rpc("catacombs_mark", { game, marks: out }, keepalive); } catch (e) { if (e.status !== 401 && e.status !== 403) list.unshift(...out); } }
  }
  const waiting = () => { try { return JSON.parse(ls.get(WAITING) || "[]"); } catch (e) { return []; } };
  const keepWaiting = list => ls.set(WAITING, list.length ? JSON.stringify(list.slice(-12)) : null);
  async function gz(text) {
    const s = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip")), b = new Uint8Array(await new Response(s).arrayBuffer());
    let bin = ""; for (let i = 0; i < b.length; i += 32768) bin += String.fromCharCode.apply(null, b.subarray(i, i + 32768)); return btoa(bin);
  }
  async function claim(c) {
    await sendMarks();
    try { await rpc("catacombs_claim", { game: c.game, prize: c.prize, moment: c.moment, k0: c.k0, k1: c.k1, proof: c.proof }); return true; }
    catch (e) { return e.status === 409 || /duplicate/.test(e.message); }
  }
  /* A proof is kept in this browser until the server has it, so closing the page on the way up loses nothing; then only
     the prize's last moment is kept, to hear back about. */
  async function sendWaiting() {
    const left = [];
    for (const c of waiting()) { if (c.sent) { left.push(c); continue; } if (!(await claim(c))) left.push(c); else if (c.last) left.push({ game: c.game, prize: c.prize, moment: c.moment, sent: true, last: true }); }
    keepWaiting(left);
  }

  /* Garnier, who hired you (draw/crown.js's letter), keeps the crown once he has looked at it. No player-facing text
     names him (catacombs/AGENTS.md, 2026-12-10), so kept and refused say "the man who hired you" (Claude's words). The
     wait line is Ric's, plain (2026-12-11): "the crown may take a few minutes to appear on your account". */
  const GARNIER = {
    crown: { wait: "The crown may take a few minutes to appear on your account.",
      kept: "Word from the man who hired you: the crown is real, and it is yours to keep.",
      refused: "Word from the man who hired you: this is not the crown you were sent for." }
  };
  let watchT = 0;
  async function watch() {
    clearTimeout(watchT); const mine = waiting().filter(c => c.sent && c.last); if (!mine.length) return;
    try {
      const rows = await rest("/rest/v1/catacombs_claims?select=game,prize,moment,status&status=neq.waiting&order=made_at.desc&limit=50") || [];
      const left = [];
      for (const c of waiting()) { const r = c.sent && c.last && rows.find(x => x.game === c.game && x.prize === c.prize && x.moment === c.moment); if (!r) { left.push(c); continue; } const g = GARNIER[c.prize]; if (g && say) say(r.status === "ok" ? g.kept : g.refused, 8); if (r.status === "ok") loadPrizes(); }
      keepWaiting(left);
    } catch (e) {}
    if (waiting().some(c => c.sent && c.last)) watchT = setTimeout(watch, 60000);
  }

  /* multi.js asks for this when a server is made or joined. Returns its lockstep hooks, or nothing when signed out. */
  function playing(o) {
    if (!read() || !Proof) return {};
    say = o.say || say;
    const world = o.world, game = () => String(o.room) + "-" + world.game;
    const R = Proof.recorder(world, {
      prize: o.prize,
      mark: (k, h) => { const g = game(); if (!marks.has(g)) marks.set(g, []); marks.get(g).push([k, h]); if (marks.get(g).length === 1 && !markT) markT = setTimeout(() => { markT = 0; sendMarks(); }, 2000); },
      moment: async x => {
        if (!x.proof) return;   // joined too late in the game to have kept a save from before it
        const P = Proof.PRIZES[x.prize], last = !!P && x.moment === P.last;
        const s = last && P.state(world), me = world.me;
        if (last && !(s && P.by(s, me.id))) return;   // somebody else's win, not ours to claim
        let proof; try { proof = await gz(JSON.stringify(x.proof)); } catch (e) { return; }
        const c = { game: game(), prize: x.prize, moment: x.moment, k0: x.k0, k1: x.k1, proof, last };
        keepWaiting([...waiting(), c]); await sendWaiting();
        if (last) { const g = GARNIER[x.prize]; if (g && say) setTimeout(() => say(g.wait, 8), 6000); watchT = setTimeout(watch, 90000); }
      }
    });
    const sign = () => tag().then(t => { if (t) o.act("sign", [t]); }).catch(() => {});
    setTimeout(sign, 0);
    return { played: R.played, loaded: R.loaded, you: sign };
  }

  /* ---- the prizes it has kept, worn (Ric, 2026-12-11: "build it") ----
     Read once signed in, and again when the man who hired you keeps one. Any crown on the account is worn: the page's
     `wornCrown` asks `crown` and hears `catacombs:prizes` when it changes. Only the checker (or Ric, by hand) writes
     these rows, so a crown here is one nobody wrote in from a browser. */
  let prizes = [];
  async function loadPrizes() {
    let rows = []; if (read()) { try { rows = await rest("/rest/v1/catacombs_prizes?select=prize,game,won_at&order=won_at.desc") || []; } catch (e) { return; } }
    const was = prizes.length + ":" + prizes.map(r => r.prize).join(); prizes = rows; paint();
    if (was !== prizes.length + ":" + prizes.map(r => r.prize).join()) dispatchEvent(new Event("catacombs:prizes"));
  }
  const crowns = () => prizes.filter(r => r.prize === "crown").length;

  /* ---- Settings: one row, Account ---- */
  const $ = i => document.getElementById(i);
  function paint() {
    const b = $("acct"), n = $("acctnote"); if (!b) return; const s = read();
    b.textContent = s ? "Sign out" : "Sign in";
    if (n) n.textContent = s ? "signed in as " + (s.user.email || "you") + " · settings and prizes kept" + (prizes.length ? " · " + prizes.length + (prizes.length === 1 ? " cosmetic item" : " cosmetic items") : "") : "not needed to play · keeps your settings and prizes";
  }
  function wire() {
    const b = $("acct"); if (!b) return;
    b.addEventListener("click", async () => {
      if (!read()) { location.href = new URL("../account/?for=catacombs", location.href).href; return; }
      try { const s = await session(); if (s) await fetch(URL_ + "/auth/v1/logout", { method: "POST", headers: { apikey: KEY, authorization: "Bearer " + s.access_token } }); } catch (e) {}
      ls.set(STORE, null); ls.set(SYNCED, null); loadPrizes();
    });
    paint();
  }

  /* everything waiting goes before the page closes, as far as a closing page lets it */
  addEventListener("pagehide", () => { sendMarks(true); });
  setInterval(() => { if (read()) { sendMarks(); push().catch(() => {}); } }, 120000);
  setInterval(() => { if (read()) push().catch(() => {}); }, 5000);
  addEventListener("storage", e => { if (e.key === STORE) loadPrizes(); });

  self.CatacombsAccount = Object.freeze({ playing, get signedIn() { return !!read(); },
    /* whether the signed-in account has kept a King's Crown, as last read (false signed out or not read yet) */
    get crown() { return !!read() && crowns() > 0; },
    /* every kind of prize the signed-in account has kept, as last read: ["crown", …] (the Reward row's choices) */
    get kept() { return read() ? [...new Set(prizes.map(r => r.prize))] : []; },
    /* the prizes this account has kept, for the page to show or wear: [{ prize, game, won_at }] */
    prizes: () => rest("/rest/v1/catacombs_prizes?select=prize,game,won_at&order=won_at.desc").catch(() => []) });

  if (document.readyState === "loading") addEventListener("DOMContentLoaded", wire); else wire();
  if (read()) { pull().catch(() => {}); sendWaiting().then(watch).catch(() => {}); loadPrizes(); }
})();
