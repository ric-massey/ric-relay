/* Catacombs — the site account, if you want one (2026-12-10, docs/ACCOUNTS.md)
   ────────────────────────────────────────────────────────────────────────────
   Ric: "people can make accounts if they want. which will save their settings and prizes. but you shouldnt need to sign
   in", and "this should be the same account to my website". So this is the site account (ATLAS's Supabase project,
   atlas/config.js), signed into on the game's own sign-in page (or the site's /account/), the session the rest of the
   site keeps in this browser.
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
  const cfg = self.CONFIG || {},
    URL_ = cfg.SUPABASE_URL,
    KEY = cfg.SUPABASE_ANON_KEY,
    Proof = self.CatacombsProof;
  if (!URL_ || !KEY || typeof fetch !== "function") return;
  const STORE = "sb-" + new URL(URL_).hostname.split(".")[0] + "-auth-token";
  const KEEP = ["catacombs:settings", "catacombs:controls", "catacombs:dress", "catacombs:name", "catacombs:reward"];
  const SYNCED = "catacombs:account-synced",
    WAITING = "catacombs:account-claims";
  const ls = {
    get: k => {
      try {
        return localStorage.getItem(k);
      } catch (e) {
        return null;
      }
    },
    set: (k, v) => {
      try {
        v == null ? localStorage.removeItem(k) : localStorage.setItem(k, v);
      } catch (e) {}
    }
  };

  /* ---- the session ---- */
  const read = () => {
    try {
      const s = JSON.parse(ls.get(STORE) || "null");
      return s && s.access_token && s.user ? s : null;
    } catch (e) {
      return null;
    }
  };
  let refreshing = null;
  async function session() {
    const s = read();
    if (!s) return null;
    if ((s.expires_at || 0) * 1000 - Date.now() > 60000) return s;
    if (!refreshing)
      refreshing = (async () => {
        try {
          const r = await fetch(URL_ + "/auth/v1/token?grant_type=refresh_token", {
            method: "POST",
            headers: { apikey: KEY, "content-type": "application/json" },
            body: JSON.stringify({ refresh_token: s.refresh_token })
          });
          if (!r.ok) {
            if (r.status === 400 || r.status === 401) ls.set(STORE, null);
            return null;
          }
          const d = await r.json();
          if (!d.expires_at && d.expires_in) d.expires_at = Math.floor(Date.now() / 1000) + d.expires_in;
          ls.set(STORE, JSON.stringify(d));
          return d;
        } catch (e) {
          return null;
        } finally {
          setTimeout(() => {
            refreshing = null;
          }, 0);
        }
      })();
    return refreshing;
  }
  async function rest(path, opts = {}) {
    const s = await session();
    if (!s) throw new Error("signed out");
    const r = await fetch(URL_ + path, {
      method: opts.method || "GET",
      keepalive: !!opts.keepalive,
      headers: Object.assign(
        { apikey: KEY, authorization: "Bearer " + s.access_token, "content-type": "application/json" },
        opts.headers || {}
      ),
      body: opts.body == null ? undefined : JSON.stringify(opts.body)
    });
    if (!r.ok) {
      let why = "";
      try {
        why = (await r.json()).message || "";
      } catch (e) {}
      throw Object.assign(new Error(why || "the account service said " + r.status), { status: r.status });
    }
    const t = await r.text();
    return t ? JSON.parse(t) : null;
  }
  const rpc = (fn, args, keepalive) => rest("/rest/v1/rpc/" + fn, { method: "POST", body: args, keepalive });

  /* Which account a player is, inside the world: a short tag, not the account (core.js `sign`). */
  let tagOf = null;
  const tag = async () => {
    const s = read();
    if (!s) return null;
    if (tagOf && tagOf.id === s.user.id) return tagOf.t;
    const d = new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("catacombs:" + s.user.id)));
    tagOf = { id: s.user.id, t: [...d.slice(0, 8)].map(b => b.toString(16).padStart(2, "0")).join("") };
    return tagOf.t;
  };

  /* ---- settings ----
     What is on the account wins when it changed since this browser last synced (another device), and the page starts
     again once to read it; otherwise what is here is sent. Then anything changed here is sent within a few seconds. */
  const local = () => {
    const o = {};
    for (const k of KEEP) {
      const v = ls.get(k);
      if (v != null) o[k] = v;
    }
    return o;
  };
  let sent = null;
  async function pull() {
    const rows = await rest("/rest/v1/catacombs_players?select=settings,updated_at");
    const row = rows && rows[0],
      mine = local(),
      last = ls.get(SYNCED);
    if (row && row.updated_at !== last && Object.keys(row.settings || {}).length) {
      const theirs = row.settings,
        differ = KEEP.some(k => (theirs[k] == null ? null : String(theirs[k])) !== (mine[k] == null ? null : mine[k]));
      for (const k of KEEP) ls.set(k, theirs[k] == null ? null : String(theirs[k]));
      ls.set(SYNCED, row.updated_at);
      sent = JSON.stringify(local());
      if (differ && !sessionStorage.getItem("catacombs:account-reloaded")) {
        sessionStorage.setItem("catacombs:account-reloaded", "1");
        location.reload();
      }
      return;
    }
    sent = row ? JSON.stringify(row.settings || {}) : "{}";
    await push();
  }
  async function push() {
    const now = JSON.stringify(local());
    if (now === sent) return;
    const rows = await rest("/rest/v1/catacombs_players?on_conflict=user_id", {
      method: "POST",
      headers: { prefer: "resolution=merge-duplicates,return=representation" },
      body: { settings: JSON.parse(now), updated_at: new Date().toISOString() }
    });
    sent = now;
    if (rows && rows[0]) ls.set(SYNCED, rows[0].updated_at);
  }

  /* ---- a server: the trail, and the proofs ---- */
  let marks = new Map(),
    markT = 0,
    say = null; // game → [[k, h]]
  async function sendMarks(keepalive) {
    for (const [game, list] of marks) {
      if (!list.length) continue;
      const out = list.splice(0, 300);
      try {
        await rpc("catacombs_mark", { game, marks: out }, keepalive);
      } catch (e) {
        if (e.status !== 401 && e.status !== 403) list.unshift(...out);
      }
    }
  }
  const waiting = () => {
    try {
      return JSON.parse(ls.get(WAITING) || "[]");
    } catch (e) {
      return [];
    }
  };
  const keepWaiting = list => ls.set(WAITING, list.length ? JSON.stringify(list.slice(-12)) : null);
  async function gz(text) {
    const s = new Blob([text]).stream().pipeThrough(new CompressionStream("gzip")),
      b = new Uint8Array(await new Response(s).arrayBuffer());
    let bin = "";
    for (let i = 0; i < b.length; i += 32768) bin += String.fromCharCode.apply(null, b.subarray(i, i + 32768));
    return btoa(bin);
  }
  async function claim(c) {
    await sendMarks();
    try {
      await rpc("catacombs_claim", {
        game: c.game,
        prize: c.prize,
        moment: c.moment,
        k0: c.k0,
        k1: c.k1,
        proof: c.proof
      });
      return true;
    } catch (e) {
      return e.status === 409 || /duplicate/.test(e.message);
    }
  }
  /* A proof is kept in this browser until the server has it, so closing the page on the way up loses nothing; then only
     the prize's last moment is kept, to hear back about. */
  async function sendWaiting() {
    const left = [];
    for (const c of waiting()) {
      if (c.sent) {
        left.push(c);
        continue;
      }
      if (!(await claim(c))) left.push(c);
      else if (c.last) left.push({ game: c.game, prize: c.prize, moment: c.moment, sent: true, last: true });
    }
    keepWaiting(left);
  }

  /* Garnier, who hired you (draw/crown.js's letter), keeps the crown once he has looked at it. No player-facing text
     names him (catacombs/AGENTS.md, 2026-12-10), so kept and refused say "the man who hired you" (Claude's words). The
     wait line is Ric's, plain (2026-12-11): "the crown may take a few minutes to appear on your account". */
  const GARNIER = {
    crown: {
      wait: "The crown may take a few minutes to appear on your account.",
      kept: "Word from the man who hired you: the crown is real, and it is yours to keep.",
      refused: "Word from the man who hired you: this is not the crown you were sent for."
    },
    mechanic: {
      wait: "The cap may take a few minutes to appear on your account.",
      kept: "Word from the city: the machines are holding, and the cap is yours to keep.",
      refused: "Word from the city: the job doesn't check out, so there is no cap."
    }
  };
  /* Ask for the check now (2026-12-23, Ric: "Fix the crown delay"). GitHub starts its 15-minute timer every three to
     eight hours, so the page rings the site's Worker (worker/catacombs.mjs), which starts the check for an account with
     something waiting. A ring that fails costs nothing but the wait: the timer is still there. */
  const BELL = "https://training-log.rmbuster82.workers.dev/claims/ring";
  async function ring() {
    const s = await session();
    if (s)
      await fetch(BELL, { method: "POST", headers: { authorization: "Bearer " + s.access_token } }).catch(() => {});
  }
  let watchT = 0,
    again = 3; // rings left for a crown still waiting: one can wait a day on another player's proof
  async function watch() {
    clearTimeout(watchT);
    const mine = waiting().filter(c => c.sent && c.last);
    if (!mine.length) return;
    try {
      const rows =
        (await rest(
          "/rest/v1/catacombs_claims?select=game,prize,moment,status&status=neq.waiting&order=made_at.desc&limit=50"
        )) || [];
      const left = [];
      for (const c of waiting()) {
        const r = c.sent && c.last && rows.find(x => x.game === c.game && x.prize === c.prize && x.moment === c.moment);
        if (!r) {
          left.push(c);
          continue;
        }
        const g = GARNIER[c.prize];
        if (g && say) say(r.status === "ok" ? g.kept : g.refused, 8);
        if (r.status === "ok") loadPrizes();
      }
      keepWaiting(left);
    } catch (e) {}
    if (!waiting().some(c => c.sent && c.last)) return;
    if (again-- > 0) ring();
    watchT = setTimeout(watch, 60000);
  }

  /* multi.js asks for this when a server is made or joined. Returns its lockstep hooks, or nothing when signed out. */
  function playing(o) {
    if (!read() || !Proof) return {};
    say = o.say || say;
    const world = o.world,
      game = () => String(o.room) + "-" + world.game;
    const mark = (k, h) => {
      const g = game();
      if (!marks.has(g)) marks.set(g, []);
      marks.get(g).push([k, h]);
      if (marks.get(g).length === 1 && !markT)
        markT = setTimeout(() => {
          markT = 0;
          sendMarks();
        }, 2000);
    };
    const R = Proof.recorder(world, {
      prize: o.prize,
      mark,
      moment: async x => {
        if (!x.proof) return; // joined too late in the game to have kept a save from before it
        const P = Proof.PRIZES[x.prize],
          last = !!P && x.moment === P.last;
        const s = last && P.state(world),
          me = world.me;
        if (last && !(s && P.by(s, me.id))) return; // somebody else's win, not ours to claim
        let proof;
        try {
          proof = await gz(JSON.stringify(x.proof));
        } catch (e) {
          return;
        }
        const c = { game: game(), prize: x.prize, moment: x.moment, k0: x.k0, k1: x.k1, proof, last };
        keepWaiting([...waiting(), c]);
        await sendWaiting();
        if (last) {
          again = 3;
          ring();
          const g = GARNIER[x.prize];
          if (g && say) setTimeout(() => say(g.wait, 8), 6000);
          watchT = setTimeout(watch, 90000);
        }
      }
    });
    const sign = () =>
      tag()
        .then(t => {
          if (t) o.act("sign", [t]);
        })
        .catch(() => {});
    setTimeout(sign, 0);
    /* `mark(k, h)`: a game carried on from a save begins with the fingerprint of the world it opened as (saves, below) */
    return { played: R.played, loaded: R.loaded, you: sign, mark, game };
  }

  /* ---- saved games (2026-12-16, Ric: "it should be a save button", "lets just do host only", "you can save 3";
     docs/ACCOUNTS.md "Saved games") ----
     The host's own, on the account, three at most. A save is sent with the world it was made from, at a step whose
     fingerprint this page has already sent, so the checker can see it is the world that was played. It is usable at once
     (Ric, 2026-12-24: "Make saves instant"), unless the checker refuses it. Signed out, none of this exists. */
  async function gunz(b64) {
    const bin = atob(b64),
      b = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) b[i] = bin.charCodeAt(i);
    const s = new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"));
    return await new Response(s).text();
  }
  const saves = () =>
    rest(
      "/rest/v1/catacombs_saves?select=id,name,prize,game,k,summary,status,why,saved_at,played_at&order=saved_at.desc"
    ).then(r => r || []);
  /* `s`: { name, prize, game, k, keep, world, summary }; `replace`: one of yours to throw away for it, or nothing.
     Says the new save's id. Throws "full" with three already, "late" when the fingerprint never reached the account. */
  async function save(s, replace) {
    await sendMarks();
    try {
      const id = await rpc("catacombs_save", {
        name: s.name,
        prize: s.prize,
        game: s.game,
        k: s.k,
        keep: await gz(JSON.stringify(s.keep)),
        world: await gz(s.world),
        summary: s.summary || {},
        replace: replace == null ? null : replace
      });
      ring();
      return id;
    } catch (e) {
      throw Object.assign(e, {
        code: /three saves/.test(e.message) ? "full" : /fingerprint/.test(e.message) ? "late" : e.code || "lost"
      });
    }
  }
  /* a save, read back to open it */
  async function openSave(id) {
    const r = await rest("/rest/v1/catacombs_saves?select=id,keep,status,game,k&id=eq." + encodeURIComponent(id));
    if (!r || !r[0]) throw Object.assign(new Error("That save has gone."), { code: "gone" });
    return Object.assign({}, r[0], { keep: JSON.parse(await gunz(r[0].keep)) });
  }
  const resumed = (id, game) => rpc("catacombs_resume", { save: id, game });
  const throwAway = id =>
    rest("/rest/v1/catacombs_saves?id=eq." + encodeURIComponent(id), { method: "DELETE" }).then(() => true);

  /* ---- the prizes it has kept, worn (Ric, 2026-12-11: "build it") ----
     Read once signed in, and again when the man who hired you keeps one. Any crown on the account is worn: the page's
     `wornReward` asks `kept` and hears `catacombs:prizes` when it changes. Only the checker (or Ric, by hand) writes
     these rows, so a crown here is one nobody wrote in from a browser. */
  let prizes = [];
  async function loadPrizes() {
    let rows = [];
    if (read()) {
      try {
        rows = (await rest("/rest/v1/catacombs_prizes?select=prize,game,won_at&order=won_at.desc")) || [];
      } catch (e) {
        return;
      }
    }
    const was = prizes.length + ":" + prizes.map(r => r.prize).join();
    prizes = rows;
    paint();
    if (was !== prizes.length + ":" + prizes.map(r => r.prize).join()) dispatchEvent(new Event("catacombs:prizes"));
  }
  const crowns = () => prizes.filter(r => r.prize === "crown").length;

  /* ---- signing in, in the game (Ric, 2026-12-11: "There also should be a login button on the main screen ... and there
     needs to be a login page", then "make sure they know it makes an account for Ricmassey.com"). The same Supabase
     auth the site's /account/ page uses, over plain HTTP: the session goes in supabase-js's own key, so signing in here
     is signing in on the whole site. An email's link (finishing an account, or choosing a new password) comes back to
     this page: Supabase lets a link return to any page on the site's own domain. ---- */
  const back = () => location.origin + location.pathname;
  const auth = async (path, body, token) => {
    const r = await fetch(URL_ + "/auth/v1/" + path, {
      method: token && !body.email ? "PUT" : "POST",
      headers: Object.assign(
        { apikey: KEY, "content-type": "application/json" },
        token ? { authorization: "Bearer " + token } : {}
      ),
      body: JSON.stringify(body)
    });
    let d = null;
    try {
      d = await r.json();
    } catch (e) {}
    if (!r.ok) {
      const code = (d && (d.error_code || d.code || d.error)) || "",
        msg = (d && (d.msg || d.error_description || d.message)) || "";
      throw Object.assign(new Error(said(code, msg, r.status)), { code, status: r.status });
    }
    return d || {};
  };
  /* what the page says when the account service says no: plain, and never whether an email has an account */
  function said(code, msg, status) {
    const t = code + " " + msg;
    if (/invalid_credentials|invalid_grant|invalid login/i.test(t))
      return "That email and password don't match an account.";
    if (/email_not_confirmed|not confirmed/i.test(t))
      return "That account isn't finished yet: open the link in the email we sent, then sign in.";
    if (/user_already_exists|already registered|exists/i.test(t))
      return "That email already has a ricmassey.com account: sign in instead.";
    if (/weak_password|password/i.test(t) && status === 422)
      return "That password is too easy to guess: try a longer one.";
    if (/rate|limit/i.test(t) || status === 429) return "Too many tries just now. Wait a minute, then try again.";
    if (/signup_disabled|signups? not allowed|disabled/i.test(t))
      return "New accounts are switched off on ricmassey.com right now.";
    if (/email_address_invalid|invalid.*email|email.*invalid/i.test(t)) return "That email doesn't look right.";
    return (
      "The account service didn't answer as it should" +
      (status ? " (" + status + ")" : "") +
      ". Try again in a minute."
    );
  }
  const keep = d => {
    if (!d.expires_at && d.expires_in) d.expires_at = Math.floor(Date.now() / 1000) + d.expires_in;
    ls.set(STORE, JSON.stringify(d));
  };
  function arrived() {
    try {
      sessionStorage.removeItem("catacombs:account-reloaded");
    } catch (e) {}
    ls.set(SYNCED, null);
    pull().catch(() => {});
    sendWaiting()
      .then(watch)
      .catch(() => {});
    loadPrizes();
    paint();
    dispatchEvent(new Event("catacombs:account"));
  }
  async function signIn(email, password) {
    const d = await auth("token?grant_type=password", { email: String(email).trim().toLowerCase(), password });
    if (!d.access_token || !d.user) throw new Error(said("", "", 0));
    keep(d);
    arrived();
  }
  /* "in" when the account is made and signed in at once, "check" when the email's link has to finish it first */
  async function signUp(name, email, password) {
    const d = await auth("signup?redirect_to=" + encodeURIComponent(back()), {
      email: String(email).trim().toLowerCase(),
      password,
      data: { display_name: String(name).trim().slice(0, 40) }
    });
    if (d.access_token && d.user) {
      keep(d);
      arrived();
      return "in";
    }
    return "check";
  }
  /* says nothing either way about whether the email has an account */
  async function recover(email) {
    try {
      await auth("recover?redirect_to=" + encodeURIComponent(back()), { email: String(email).trim().toLowerCase() });
    } catch (e) {
      if (e.status === 429) throw e;
    }
  }
  async function newPassword(password) {
    const s = await session();
    if (!s) throw new Error("The link has run out: ask for another.");
    await auth("user", { password }, s.access_token);
  }
  async function signOut() {
    try {
      const s = await session();
      if (s)
        await fetch(URL_ + "/auth/v1/logout", {
          method: "POST",
          headers: { apikey: KEY, authorization: "Bearer " + s.access_token }
        });
    } catch (e) {}
    ls.set(STORE, null);
    ls.set(SYNCED, null);
    loadPrizes();
    paint();
    dispatchEvent(new Event("catacombs:account"));
  }
  /* coming back from an email's link: the session is in the address (#access_token=…&type=signup or recovery), or why
     it is not (#error_description=…). It is kept, the address is cleaned, and the page hears what happened. */
  const landing = (async () => {
    const h = new URLSearchParams(location.hash.slice(1));
    if (!h.has("access_token") && !h.has("error_description") && !h.has("error")) return null;
    try {
      history.replaceState(null, "", location.pathname + location.search);
    } catch (e) {}
    if (!h.has("access_token"))
      return {
        type: "error",
        why: /expired|invalid/i.test(h.get("error_description") || h.get("error_code") || "")
          ? "That link has run out or was used already. Ask for a new one."
          : "That link didn't work. Ask for a new one."
      };
    const d = {
      access_token: h.get("access_token"),
      refresh_token: h.get("refresh_token"),
      token_type: h.get("token_type") || "bearer",
      expires_in: +h.get("expires_in") || 3600,
      expires_at: +h.get("expires_at") || 0
    };
    try {
      const r = await fetch(URL_ + "/auth/v1/user", {
        headers: { apikey: KEY, authorization: "Bearer " + d.access_token }
      });
      if (!r.ok) throw 0;
      d.user = await r.json();
    } catch (e) {
      return { type: "error", why: "That link didn't work. Ask for a new one." };
    }
    keep(d);
    arrived();
    return { type: h.get("type") === "recovery" ? "recovery" : "signup" };
  })().catch(() => null);

  /* ---- Settings: one row, Account ---- */
  const $ = i => document.getElementById(i);
  function paint() {
    const b = $("acct"),
      n = $("acctnote");
    if (!b) return;
    const s = read();
    b.textContent = s ? "Sign out" : "Sign in";
    if (n)
      n.textContent = s
        ? "signed in as " +
          (s.user.email || "you") +
          " · settings and prizes kept" +
          (prizes.length ? " · " + prizes.length + (prizes.length === 1 ? " cosmetic item" : " cosmetic items") : "")
        : "not needed to play · keeps your settings and prizes";
  }
  function wire() {
    const b = $("acct");
    if (!b) return;
    b.addEventListener("click", async () => {
      if (!read()) {
        dispatchEvent(new Event("catacombs:signin"));
        return;
      } // the page's own sign-in page (page/signin.js)
      signOut();
    });
    paint();
  }

  /* everything waiting goes before the page closes, as far as a closing page lets it */
  addEventListener("pagehide", () => {
    sendMarks(true);
  });
  setInterval(() => {
    if (read()) {
      sendMarks();
      push().catch(() => {});
    }
  }, 120000);
  setInterval(() => {
    if (read()) push().catch(() => {});
  }, 5000);
  addEventListener("storage", e => {
    if (e.key === STORE) loadPrizes();
  });

  self.CatacombsAccount = Object.freeze({
    playing,
    saves,
    save,
    openSave,
    resumed,
    throwAway,
    tag,
    get signedIn() {
      return !!read();
    },
    signIn,
    signUp,
    recover,
    newPassword,
    signOut,
    landed: () => landing,
    /* the name the account was made with, or nothing (never the email: other people see this) */
    get name() {
      const s = read();
      return s
        ? String((s.user.user_metadata || {}).display_name || "")
            .trim()
            .slice(0, 24)
        : "";
    },
    /* whether the signed-in account has kept a King's Crown, as last read (false signed out or not read yet) */
    get crown() {
      return !!read() && crowns() > 0;
    },
    /* every kind of prize the signed-in account has kept, as last read: ["crown", …] (the Reward row's choices) */
    get kept() {
      return read() ? [...new Set(prizes.map(r => r.prize))] : [];
    },
    /* the prizes this account has kept, for the page to show or wear: [{ prize, game, won_at }] */
    prizes: () => rest("/rest/v1/catacombs_prizes?select=prize,game,won_at&order=won_at.desc").catch(() => [])
  });

  if (document.readyState === "loading") addEventListener("DOMContentLoaded", wire);
  else wire();
  landing.then(l => {
    if (!l && read()) {
      pull().catch(() => {});
      sendWaiting()
        .then(watch)
        .catch(() => {});
      loadPrizes();
    }
  });
})();
