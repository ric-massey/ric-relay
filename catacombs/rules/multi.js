/* Catacombs — playing together (2026-12-01)
   ────────────────────────────────────────────────────────────────────────────
   Ric: "do what kondrite does". So it is KONDRITE's way exactly: somebody presses Create server, their own page is
   the server, and it is in everybody's list until they close it; anybody presses Multiplayer, clicks it and is in. No
   accounts and no password. The connection is KONDRITE's own (`../kondrite/net.js`, WebRTC straight between the
   browsers) and so is the list (KONDRITE's room service, with these rooms marked `mode: "catacombs"`, which KONDRITE's
   own lobby leaves out). Nothing here was deployed for it.

   How the world is shared: everybody runs the same world. Its rules (core.js) do exactly the same thing from the same
   inputs on any machine with the same JavaScript engine (test/save.test.mjs), so what crosses the wire is not the
   world but what people did to it: each step's movement for every player, and every action (a light, a swing, a
   search, a shaft). The host's page decides the order, a step at a time, and every guest plays the same steps in the
   same order. Somebody who joins a game already going is handed the world as it stands (`world.save`) first.

   Different browsers can disagree in the last bit of a sine, and the world would slowly come apart between them, so
   every two seconds the host sends a fingerprint of its world and a guest whose copy no longer matches asks for the
   whole of it again. That is also the only thing that can move a guest's world by itself.

   Since 2026-12-03 the steps also ride on the fast channel, so a lost packet does not freeze a guest, and a guest is
   drawn a moment ahead of the host on a copy of the world (`predict`), so its own walking and light answer at once.

   The two halves: `Lockstep` (no network, no page — test/multi.test.mjs drives a host and two guests over a pretend
   wire) and `page`, the lobby and the wire, which only a browser has.                                            */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./dmath.js"));
  else (root.CatacombsMulti = make(root.CatacombsMath)).source = String(make); // its own text, for `build`
})(typeof self !== "undefined" ? self : this, function (Dm) {
  "use strict";
  const Math = Dm.math; // the same maths on every device: rules/dmath.js
  const DT = 1 / 120,
    CHECK = 240,
    PACE = ["walk", "hurry", "careful"],
    IDLE = [0, 0, null, 0, 0],
    CHUNK = 48000,
    MAX = 5; // five to a server at most, the host included (Ric, 2026-12-03: "a max of 5 people to a map to prevent lag")
  /* A guest's world got there one frame at a time on the reliable channel, which keeps order: one lost packet held
     every step behind it until it was sent again, a fifth of a second to a second on wifi, and the host never waits
     on it, so only the guests froze (Ric, 2026-12-03: "its lagging for people who arent the server owner alot"). So
     the last few steps also go on the fast channel, which loses but never waits, and a guest plays whichever copy
     comes first. `SPARE` is how many steps ride along on each fast copy, `ROOM` the most text one may be (about one
     packet: a fast message cut into pieces is lost when any piece is), and `GAP` how long a missing step is waited for
     on the reliable channel before the guest asks for the world again. */
  const SPARE = 10,
    ROOM = 1100,
    GAP = 5000;
  /* A weak line (2026-12-13, Ric: "my brother lags in catacombs ... he was lagging with 5g"). Three things for it:
     - Smoothing: a guest on mobile data gets the host's steps in bursts, and played as they came everybody else jerked
       and skipped. So a page's guest (`smooth`) holds them back a little and plays them out evenly: `HOLD` is the most it
       ever holds (ms), and how much it does hold is measured from how unevenly the steps have been arriving over the
       last `JITTER` ms, taking the `LATE` share of them in time (`G.delay`). On an even line it holds nearly nothing.
     - A missing step is asked for again on the fast channel (`miss`), `MISS` ms after it is first found missing and
       every `MISS` ms after, rather than waiting on the reliable channel's resend; the host keeps `PAST` steps to answer
       from. Only after `GAP` ms of that does the guest ask for the whole world, which on a weak line is a long freeze.
     - Seeing yourself ahead costs a phone less: see `predict`. */
  const HOLD = 300,
    JITTER = 3000,
    LATE = 0.95,
    MISS = 120,
    PAST = 1200;
  /* A guest sees itself walk and look at once, not a round trip later: `AHEAD` is the most steps (half a second: the
     round trip on mobile data plus the smoothing's hold) it plays its own movement ahead of the host, on a copy of the
     world that is drawn from and never sent. */
  /* Taking over a server whose host went: how long (steps) a new link may take to say who it was, and how long (steps)
     the old server's players are waited for before they are counted gone. */
  const HELLO = 3 * 120,
    ASK = 120 * 120, // how long a saved game waits for somebody to say who they were (`who`, `was`): a person is choosing
    WAIT = 60 * 120;
  /* Through a stall everybody else is drawn walking on for at most `COAST` s and `DRIFT` m (`coast`). */
  const COAST = 0.15,
    DRIFT = 0.3;
  const AHEAD = 60,
    POSE = [
      "x",
      "y",
      "look",
      "body",
      "vx",
      "vy",
      "wx",
      "wy",
      "speed",
      "walked",
      "gait",
      "steps",
      "up",
      "prone",
      "axis",
      "face",
      "idle"
    ];

  /* What travels for one player's step, and what the rules are given from it. Rounded, because the host has to give
     its own rules exactly what it sends everybody else. */
  const pack = i =>
    !i
      ? IDLE
      : [
          Math.round((+i.mx || 0) * 1000) / 1000,
          Math.round((+i.my || 0) * 1000) / 1000,
          i.look == null || !isFinite(i.look) ? null : Math.round(i.look * 1e4) / 1e4,
          Math.max(0, PACE.indexOf(i.pace)),
          i.busy ? 1 : 0
        ];
  const unpack = a => ({ mx: a[0], my: a[1], look: a[2], pace: PACE[a[3]] || "walk" });
  const okIn = a =>
    Array.isArray(a) &&
    a.length === 5 &&
    [0, 1, 3, 4].every(k => typeof a[k] === "number" && isFinite(a[k])) &&
    (a[2] === null || (typeof a[2] === "number" && isFinite(a[2]))) &&
    Math.hypot(a[0], a[1]) <= 1.01;
  /* A fingerprint of a world, to notice two copies drifting apart. */
  function hash(s) {
    let h = 2166136261;
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }
  /* Which rules this page runs, as one number (2026-12-15, Ric: "Make them refresh the page"): every copy of the world
     must run the same code, and a page kept from before a deploy does not. The text of every file in rules/ that the
     world steps through; null where one does not keep its text (Node, which is never a page). */
  function build(root) {
    const all = [
      "Catacombs",
      "CatacombsMobs",
      "CatacombsCrown",
      "CatacombsWorks",
      "CatacombsGround",
      "CatacombsMath",
      "CatacombsMulti"
    ].map(k => root && root[k] && root[k].source);
    return all.every(s => typeof s === "string") ? hash(all.join("\n")).toString(36) : null;
  }
  /* What a guest is told an action came to. The rules sometimes answer with one of their own objects; only whether
     there was one goes back. */
  const plain = r => (r === undefined ? null : r && typeof r === "object" && !Array.isArray(r) ? true : r);

  /* Everything a person can do to the world, by name, so it can be sent. The page does them only through here, alone
     or not (`act`, page/world.js); `join` and `leave` are the host's, and a guest asking for one is ignored. */
  function actions(world) {
    const DO = {
      toggle: p => world.toggle(p),
      use: p => world.use(p),
      swing: p => world.swing(p),
      chalk: p => world.chalk(p),
      mark: p => world.mark(p),
      hurl: (p, id) => world.hurl(p, id),
      change: p => world.change(p),
      light: (p, id) => world.light(p, id),
      patch: (p, id) => {
        const t = p.bag.find(q => q.id === id),
          r = t ? world.patch(p, t) : null;
        return [r == null ? null : r, t ? t.left : 0];
      },
      grab: (p, k) => world.grab(p, k),
      drop: (p, id) => world.putDown(p, id),
      putIn: (p, id) => world.putIn(p, id),
      wield: (p, id) => world.wield(p, id),
      // a page torn out of the sketchbook, and only its drawing is taken from what was sent: with the rest, a tampered page
      // could say it was the crown (2026-12-25)
      stow: (p, what, more) =>
        what === "page" && world.stow(p, "page", { pic: more && Array.isArray(more.pic) ? more.pic : [] }),
      leaveOff: p => world.leaveOff(p),
      down: (p, id) => world.goDown(p, id),
      up: (p, how) => world.goUp(p, how === "end" ? "end" : "quit"),
      choose: (p, k) => world.mobs && world.mobs.choose(p, k),
      dial: (p, v) => world.mobs && world.mobs.dial(p, String(v).slice(0, 3)),
      setMark: (p, m) => {
        if (world.MARKS.includes(m)) p.mark = m;
      },
      // the White Lady's dance, an arrow at a time; and which of the papers is open, for the Borrowed (mobs.js)
      step: (p, k) => world.mobs && world.mobs.dance(p, +k),
      paper: (p, v) => {
        p.paper = ["pack", "map", "notes", "draw", "guide"].includes(v) ? v : null;
      },
      dress: (p, d) => world.dress(p, d),
      rename: (p, n) => world.rename(p, n),
      sign: (p, t) => world.sign && world.sign(p, t),
      // the prizes, and the King's Crown's puzzles (crown.js); each checks where he is and what he has itself
      prize: (p, id, how) => world.crown && world.crown.prize(p, String(id), String(how)),
      ready: p => world.crown && world.crown.ready(p),
      skull: (p, r, c) => world.crown && world.crown.skull(p, +r, +c),
      setskull: p => world.crown && world.crown.setSkull(p),
      press: (p, i) => world.crown && world.crown.press(p, +i),
      cipher: (p, id, c, l) => world.crown && world.crown.cipher(p, id, +c, l),
      fit: p => world.crown && world.crown.fit(p),
      unfit: (p, id) => world.crown && world.crown.unfit(p, id),
      // a hand on one of the mechanic's machines (works.js): a press, a few points it moved through, a letting go
      fix: (p, a) => world.works && world.works.hand(p, a),
      line: (p, id, x, y, q) => world.crown && world.crown.line(p, id, +x, +y, +q),
      // a connection lost is not a climb out: "gone" leaves the crown where he stood (crown.js `out`, 2026-12-09)
      // Up top already, he is only marked gone (2026-12-11: he was left looking present, leading the prize and counted
      // by the Borrowed's half, mobs.js `latches`); the crown is told as for anybody gone.
      join: () => world.join(),
      // somebody in a saved game coming back as who they were (rules/keep.js, `was`)
      back: p => world.back(p),
      leave: p => {
        if (!p || p.gone) return;
        const below = !p.out;
        if (below) world.goUp(p, "gone");
        else {
          p.gone = true;
          if (world.crown) world.crown.out(p, "gone");
        }
        // somebody who came back into a carried-on game and leaves again is offered again when they come back, where
        // they stood (Ric, 2026-12-16: "offer them their old player"); `came` is set by core.js `back`
        if (p.came) p.away = { out: !below };
      }
    };
    DO.join.host = DO.leave.host = DO.back.host = true;
    return DO;
  }

  /* One step of the shared world: the actions first, in the order the host took them, then everybody's movement. */
  function step(world, DO, cmds, ins, told) {
    for (const c of cmds) {
      const f = DO[c[1]],
        p = c[0] < 0 ? null : world.players[c[0]];
      let r = null;
      if (f && (p || c[0] < 0)) {
        try {
          r = f(p, ...(c[2] || []));
        } catch (e) {
          r = null;
        }
      }
      if (told) told(c, r);
    }
    const all = world.players.map((p, i) => {
      const a = ins[i] || IDLE;
      p.busy = !!a[4];
      return unpack(a);
    });
    world.tick(DT, all);
  }

  /* The server a taken-over one goes on as (2026-12-11): the same name with the next number on (`c1x2y3-1`, `-2`…), so
     everybody left behind knows where to look, and the room service gives it to whoever claims it first. `line`: the
     first server's name, which an account keeps its proof under for the whole game (account.js `playing`). */
  const line = id => String(id).replace(/-\d+$/, "");
  const next = id => {
    const m = /^(.*)-(\d+)$/.exec(id);
    return m ? m[1] + "-" + (+m[2] + 1) : id + "-1";
  };

  /* ---- the host: keeps the clock and the order ---- */
  /* `hooks.played(k, cmds, ins, h, save)`, after every step played on the real world, host or guest: what the step was
     and, every CHECK steps, the fingerprint and the save it was made from. The page's prize recorder (rules/proof.js)
     keeps these to prove a moment later. It must not change anything. */
  /* `start`: the step the world is at. A new server starts at 0; one taken over from a host who went (`page`, "taking
     over") goes on from the step its world had reached, so the steps, the fingerprints and an account's proof of a prize
     (rules/proof.js) run on unbroken across the change of host. */
  function host(world, DO, send, hooks = {}, start = 0) {
    /* `past`: the last PAST steps' records, the first of them step `pastK`, to send a guest one it is missing (`miss`) */
    const H = {
      k: start,
      links: new Set(),
      queue: [],
      inputs: [],
      recs: [],
      recent: [],
      past: [],
      pastK: start + 1,
      expect: null,
      expectUntil: 0
    };
    /* `link` is whatever the wire calls one person; `send(link, msg, reliable)` gets it there.
       Taking over (2026-12-11), the players of the old server are waited for (`expect`, their player numbers): each new
       link waits a moment (`HELLO` steps) for its "hi", which says which of them it was, and is given that player back,
       standing where he was. A link that says nothing, or names nobody expected, comes in as a new player. */
    /* A saved game opened again (2026-12-16, rules/keep.js): its players who are not back yet are `away`. Each new link
       is told who they are (`who`) and given a while to say which of them it was (`was`, a pid, or null for somebody
       new), and is given that player back, where they stood (core.js `back`). */
    const away = () =>
      world.players
        .filter(p => p && p.away && p.gone && !H.claimed.has(p.id))
        .map(p => ({
          pid: p.id,
          name: String(p.name || "Nobody").slice(0, 12),
          acct: p.acct || null,
          where: p.away.out ? "up top" : "floor " + ((p.level || 0) + 1)
        }));
    H.claimed = new Set();
    H.add = link => {
      link.pid = null;
      link.from = null;
      link.seq = new Map();
      link.q = -1;
      link.used = -1;
      H.links.add(link);
      const list = away();
      if (list.length) {
        link.waiting = H.k;
        link.asked = true;
        send(link, { t: "who", game: world.game, list }, true);
        return;
      }
      if (H.expect && H.expect.size) {
        link.waiting = H.k;
        return;
      }
      H.queue.push([-1, "join", [], link]);
    };
    H.drop = link => {
      if (!H.links.delete(link)) return;
      if (link.pid != null) H.queue.push([link.pid, "leave", []]);
      // theirs to claim again once they have left (the leave makes them `away`)
      if (link.pid != null) H.claimed.delete(link.pid);
    };
    /* The host's own actions go in the same queue as everybody else's, so they happen at the same step everywhere. */
    H.act = (name, args, done) => H.queue.push([world.me.id, name, args || [], null, done]);
    H.receive = (link, m) => {
      if (!m || !H.links.has(link)) return;
      // the fast channel does not keep order: an older movement arriving after a newer one is not taken
      if (m.t === "in" && link.pid != null && okIn(m.i)) {
        const q = Number.isInteger(m.q) ? m.q : null;
        if (q == null || q > link.q) {
          H.inputs[link.pid] = m.i;
          if (q != null) link.q = q;
        }
      } else if (
        m.t === "do" &&
        link.pid != null &&
        typeof m.n === "string" &&
        DO[m.n] &&
        !DO[m.n].host &&
        Array.isArray(m.a) &&
        m.a.length <= 3 &&
        !(m.n === "prize" && m.a[1] === "host")
      )
        H.queue.push([link.pid, m.n, m.a, link, null, m.s]);
      else if (m.t === "sync") link.want = true;
      else if (m.t === "miss" && Number.isInteger(m.k) && Number.isInteger(m.n)) H.missing(link, m.k, m.n);
      else if (m.t === "was" && link.asked && link.waiting != null) {
        link.waiting = null;
        link.asked = false;
        const p = Number.isInteger(m.pid) ? world.players[m.pid] : null;
        if (p && p.away && p.gone && !H.claimed.has(p.id)) {
          H.claimed.add(p.id);
          H.queue.push([p.id, "back", []]);
          link.pid = p.id;
          link.want = true;
          link.you = p.id;
        } else H.queue.push([-1, "join", [], link]);
      } else if (m.t === "hi" && link.waiting != null) {
        // asked who they were in a saved game: only a rejoin after a change of host answers here; the rest wait for `was`
        if (link.asked && !(Number.isInteger(m.pid) && H.expect && H.expect.has(m.pid))) return;
        link.waiting = null;
        link.asked = false;
        if (
          Number.isInteger(m.pid) &&
          H.expect &&
          H.expect.has(m.pid) &&
          world.players[m.pid] &&
          !world.players[m.pid].gone
        ) {
          H.expect.delete(m.pid);
          link.pid = m.pid;
          link.want = true;
          link.you = m.pid;
        } else H.queue.push([-1, "join", [], link]);
      }
    };
    /* One step, with the host's own movement. */
    H.tick = mine => {
      for (const l of H.links)
        if (l.waiting != null && H.k - l.waiting > (l.asked ? ASK : HELLO)) {
          l.waiting = null;
          l.asked = false;
          H.queue.push([-1, "join", [], l]);
        }
      // whoever of the old server has not come back by then has gone, as a lost connection (`leave`)
      if (H.expect && H.k >= H.expectUntil) {
        for (const pid of H.expect) H.queue.push([pid, "leave", []]);
        H.expect = null;
      }
      const cmds = H.queue.splice(0),
        done = [];
      // somebody coming in, or asking for the world again, is given it as it stands before this step
      let snap = null;
      for (const l of H.links)
        if (l.want || cmds.some(c => c[3] === l && c[1] === "join")) {
          snap = snap || world.save();
          l.want = false;
          l.snap = { k: H.k, save: snap };
          l.from = H.k;
        }
      const ins = world.players.map((p, i) => (i === world.me.id ? pack(mine) : H.inputs[i] || IDLE));
      step(world, DO, cmds, ins, (c, r) => {
        if (c[1] === "join" && c[3] && r) {
          c[3].pid = r.id;
          c[3].you = r.id;
        }
        if (c[4]) done.push([c[4], r]);
        else if (c[3] && c[5] != null) (c[3].res = c[3].res || []).push([c[5], plain(r)]);
      });
      H.k++;
      const rec = [cmds.map(c => [c[0], c[1], c[2]]), ins];
      let s = null;
      if (H.k % CHECK === 0) rec.push(hash((s = world.save())));
      H.recs.push(rec);
      if (hooks.played) hooks.played(H.k, rec[0], ins, rec.length > 2 ? rec[2] : null, s);
      H.recent.push(rec);
      if (H.recent.length > SPARE) H.recent.shift();
      H.past.push(rec);
      if (H.past.length > PAST) {
        H.past.shift();
        H.pastK++;
      }
      // which of each guest's movements this step was played with, so the guest knows what is still only its own
      for (const l of H.links) l.used = l.q;
      for (const [f, r] of done) f(r);
    };
    /* Steps `from` to H.k as a message's records: a step whose movement is the same as the one before carries 0. */
    const records = (list, first, after) => {
      const out = [];
      let last = null;
      for (let j = 0; j < list.length; j++) {
        if (first + j <= after) continue;
        const [c, ins, h] = list[j],
          same =
            last &&
            ins.length === last.length &&
            ins.every((a, i) => a === last[i] || (a && last[i] && a.every((v, q) => v === last[i][q])));
        out.push(h == null ? [c, same ? 0 : ins] : [c, same ? 0 : ins, h]);
        last = ins;
      }
      return out;
    };
    /* After the steps of a frame: everybody is sent what they have not had. */
    H.flush = () => {
      const recs = H.recs.splice(0),
        first = H.k - recs.length + 1;
      for (const l of H.links) {
        if (l.snap) {
          const s = l.snap.save,
            n = Math.ceil(s.length / CHUNK);
          for (let i = 0; i < n; i++)
            send(
              l,
              Object.assign(
                { t: "w", k: l.snap.k, i, n, d: s.slice(i * CHUNK, (i + 1) * CHUNK) },
                i === 0 && H.build ? { b: H.build } : {}
              ),
              true
            );
          l.snap = null;
        }
        if (l.from == null) continue;
        const mine = records(recs, first, l.from),
          a = l.used;
        if (mine.length) send(l, { t: "f", k: Math.max(first, l.from + 1), r: mine, a }, true);
        /* the same steps and a few before them on the fast channel, cut to what fits in one packet */
        if (mine.length) {
          const f0 = H.k - H.recent.length + 1;
          let spare = records(H.recent, f0, l.from),
            k = H.k - spare.length + 1,
            text;
          while (spare.length > 1 && (text = JSON.stringify(spare)).length > ROOM) {
            spare = records(H.recent.slice(H.recent.length - spare.length + 1), H.k - spare.length + 2, l.from);
            k = H.k - spare.length + 1;
          }
          if (spare.length) send(l, { t: "f", k, r: spare, a }, false);
        }
        if (l.you != null) {
          send(l, { t: "you", pid: l.you, host: world.me.id }, true);
          l.you = null;
        } // `host`: whose world it is, for taking over if he goes
        if (l.res) {
          for (const [s, v] of l.res) send(l, { t: "r", s, v }, true);
          l.res = null;
        }
      }
    };
    /* A guest is missing steps `k` on (`n` of them, at most two seconds' worth a time): they go again on the fast channel,
       in pieces that each fit in a packet and each carry their movement in full. Without `a`, which would say the guest's
       movement was played sooner than it was. Asked at most every 60 ms a guest, so a guest cannot make it a firehose. */
    H.missing = (l, k, n, now = Date.now()) => {
      if (l.from == null || now - (l.missAt || 0) < 60) return;
      l.missAt = now;
      const from = Math.max(k, l.from + 1, H.pastK),
        to = Math.min(k + Math.min(n, 240), H.k + 1);
      let i = from;
      while (i < to) {
        let m = Math.min(40, to - i),
          r;
        while (
          ((r = records(H.past.slice(i - H.pastK, i - H.pastK + m), i, l.from)),
          m > 1 && JSON.stringify(r).length > ROOM)
        )
          m = Math.ceil(m / 2);
        if (r.length) send(l, { t: "f", k: i, r }, false);
        i += m;
      }
    };
    H.people = () => 1 + [...H.links].filter(l => l.pid != null).length;
    /* Taking over: `pids` are the old server's other players, waited for (`expect`); `old` the host who went, who leaves
       at once, as a lost connection does (the crown he led passes on: crown.js `out`). */
    // and the new host takes the prize the old one led: whoever hosts leads (Ric, 2026-12-11), not the first who aided
    H.resume = (pids, old) => {
      H.expect = new Set(pids);
      H.expectUntil = H.k + WAIT;
      const c = world.crown;
      const led = (c && Object.keys(c.state.prizes).find(k => c.state.prizes[k].lead === old)) || null;
      if (old != null && world.players[old] && !world.players[old].gone) H.queue.push([old, "leave", []]);
      if (led) H.queue.push([world.me.id, "prize", [led, "host"]]);
    };
    return H;
  }

  /* ---- a guest: plays the host's steps ---- */
  /* `opts.smooth`: play the host's steps out evenly rather than as they come (the page's guests; the tests' guests play
     them at once unless they ask). */
  function guest(world, DO, send, hooks = {}, opts = {}) {
    /* `ahead`: steps that came before the one wanted next (the fast channel's copies are not in order), by step, with
       their movement written out in full; `gapAt` when the next one was first found missing, `missAt` when it was last
       asked for. The smoothing: `newest` the newest step heard of, `late` when each newest one came and which step it
       was, `rate` the host's pace measured from them, `delay` how long they are held, `play` the step the playing has got to (with a fraction). `mine`: our own
       movements, acknowledged or not, by when they began, for the copy drawn ahead. */
    const G = {
      k: -1,
      ready: false,
      pid: null,
      inbox: [],
      parts: [],
      waiting: new Map(),
      seq: 0,
      sent: null,
      sentAt: -1e9,
      ahead: new Map(),
      gapAt: 0,
      ins: null,
      acked: -1,
      q: 0,
      hist: [],
      acks: new Map(),
      shadow: null,
      cost: 0,
      slowUntil: 0,
      missAt: 0,
      newest: -1,
      late: [],
      delay: 0,
      rate: 0,
      play: null,
      playAt: 0,
      mine: [],
      anchor: null,
      every: 0,
      lastN: 1,
      lastPlayAt: 0,
      coastAt: 0,
      drift: new Map(),
      rtt: 0,
      rttQ: 0,
      net: { played: [], misses: 0, syncs: 0 }
    };
    const smooth = !!opts.smooth;
    G.receive = m => {
      if (!m) return;
      if (G.stale) return;
      if (m.t === "w") {
        /* A world from other rules than this page's (a page kept from before a deploy, or a host's that is): it would
           never stay the same as the host's, so it is not loaded, and the page says to reload (`stale`, 2026-12-15). A
           host or page too old to say its build is not checked. */
        if (m.i === 0 && opts.build && m.b && m.b !== opts.build) {
          G.stale = true;
          if (hooks.stale) hooks.stale();
          return;
        }
        if (m.i === 0) G.parts = [];
        G.parts[m.i] = m.d;
        if (G.parts.filter(x => x != null).length === m.n) {
          world.load(G.parts.join(""));
          G.parts = [];
          G.k = m.k;
          G.ready = true;
          G.ahead.clear();
          G.ins = null;
          G.gapAt = 0;
          G.play = null;
          G.anchor = null;
          if (G.pid != null) world.me = world.players[G.pid];
          if (hooks.loaded) hooks.loaded(m.k);
        }
      } else if (m.t === "who" && Array.isArray(m.list)) {
        /* a saved game asks who you were (2026-12-16): the page answers, at once or once you have picked (`hooks.who`) */
        const answer = pid => send({ t: "was", pid: Number.isInteger(pid) ? pid : null }, true);
        if (hooks.who) hooks.who(m.list, answer, m.game);
        else answer(null);
      } else if (m.t === "you") {
        G.pid = m.pid;
        G.pending = true;
        if (Number.isInteger(m.host)) G.host = m.host;
      } else if (m.t === "f" && Array.isArray(m.r) && Number.isInteger(m.k)) G.inbox.push(m);
      else if (m.t === "r") {
        const f = G.waiting.get(m.s);
        G.waiting.delete(m.s);
        if (f) f(m.v);
      }
    };
    const resync = () => {
      G.net.syncs++;
      G.ready = false;
      G.inbox.length = 0;
      G.ahead.clear();
      G.ins = null;
      G.gapAt = 0;
      G.play = null;
      G.anchor = null;
      send({ t: "sync" }, true);
    };
    /* How far the playing may go by `now` (smoothing): the steps are held back by `delay`, measured from when they have
       been arriving, and the playing runs at the host's own pace, pulled gently toward that rather than jumping, so a
       burst is spread out and a late step does not stop the world dead and then rush it. Half a second out, it jumps.
       The host's pace is measured (`rate`, steps a ms), not taken to be 120 a second: a host on a phone drops the time of
       any frame past a tenth of a second (page/loop.js), so its world runs at 80-95% of the clock, and played at the full
       120 the steps ran out every few frames and the world stood still on nearly half of them (2026-12-13, Ric: "when he
       was playing on his phone and i joined his wasnt bad but mine was"). */
    const due = now => {
      const cut = now - JITTER;
      while (G.late.length && G.late[0][0] < cut) G.late.shift();
      if (!G.late.length) return Infinity;
      const n = G.late.length,
        full = 1 / (DT * 1000);
      let rate = full;
      // over at least a second of them, the line through when each newest step came: its slope is the host's pace
      if (n > 8 && now - G.late[0][0] > 1000) {
        let st = 0,
          sk = 0;
        for (const [t, k] of G.late) {
          st += t;
          sk += k;
        }
        const mt = st / n,
          mk = sk / n;
        let tk = 0,
          tt = 0;
        for (const [t, k] of G.late) {
          tk += (t - mt) * (k - mk);
          tt += (t - mt) * (t - mt);
        }
        if (tt > 0) rate = Math.max(full * 0.5, Math.min(full * 1.1, tk / tt));
      }
      G.rate = rate;
      let base = Infinity;
      const off = G.late.map(([t, k]) => t - k / rate);
      for (const v of off) if (v < base) base = v;
      const spread = off.map(v => v - base).sort((a, b) => a - b),
        want = Math.min(HOLD, spread[Math.min(spread.length - 1, Math.floor(spread.length * LATE))] + 4);
      // held longer at once when the line gets worse, and let go slowly when it is better
      G.delay = want > G.delay ? want : G.delay + (want - G.delay) * 0.02;
      const target = (now - base - G.delay) * rate;
      if (G.play == null || Math.abs(target - G.play) > 60) G.play = target;
      else {
        G.play += (now - G.playAt) * rate;
        G.play += (target - G.play) * 0.05;
      }
      G.playAt = now;
      return G.play;
    };
    /* Play every step that has come in, from either channel, in order. Returns how many. */
    G.pump = now => {
      let n = 0;
      for (const m of G.inbox.splice(0)) {
        if (!G.ready) continue;
        let ins = null;
        for (let j = 0; j < m.r.length; j++) {
          const k = m.k + j,
            [c, i, h] = m.r[j];
          if (i !== 0) ins = i;
          if (k <= G.k || G.ahead.has(k) || !ins) continue;
          G.ahead.set(k, [c, ins, h]);
        }
        // when the newest step was first heard of: how unevenly they come is what the smoothing holds back for
        const last = m.k + m.r.length - 1;
        if (now != null && last > G.newest) {
          G.newest = last;
          G.late.push([now, last]);
        }
        if (Number.isInteger(m.a)) {
          const last = m.k + m.r.length - 1;
          if (!(G.acks.get(last) >= m.a)) G.acks.set(last, m.a);
          // the round trip, for `?net`: from a movement beginning to the host saying it has played it
          if (now != null && m.a > G.rttQ) {
            G.rttQ = m.a;
            const h = G.hist.find(e => e.q === m.a);
            if (h && now - h.t < 5000) G.rtt = G.rtt ? G.rtt * 0.9 + (now - h.t) * 0.1 : now - h.t;
          }
        }
      }
      const upTo = smooth && now != null && G.ready ? due(now) : Infinity;
      while (G.ready && G.ahead.has(G.k + 1) && G.k + 1 <= upTo) {
        const k = G.k + 1,
          [c, ins, h] = G.ahead.get(k);
        G.ahead.delete(k);
        step(world, DO, c, ins);
        G.k = k;
        G.ins = ins;
        n++;
        let s = null;
        if (h != null && hash((s = world.save())) !== h) {
          resync();
          if (hooks.drift) hooks.drift(k);
          return n;
        }
        if (hooks.played) hooks.played(k, c, ins, h == null ? null : h, s);
      }
      // stopped short by a step not here yet: the playing waits for it rather than running on, so it is not then rushed
      if (upTo !== Infinity && G.play > G.k + 1) G.play = G.k + 1;
      // which of our movements the host has played, as of the steps played here
      for (const [k, a] of G.acks)
        if (k <= G.k) {
          if (a > G.acked) G.acked = a;
          G.acks.delete(k);
        }
      /* A step missing with later ones here: asked for again on the fast channel, and only after GAP of that, the whole
         world. (Later steps held back by the smoothing are not a gap.) */
      if (G.ready && G.ahead.size && !G.ahead.has(G.k + 1)) {
        const t = now == null ? Date.now() : now;
        if (!G.gapAt) G.gapAt = t;
        else if (t - G.gapAt > GAP) resync();
        else if (t - G.gapAt >= MISS && t - G.missAt >= MISS) {
          G.missAt = t;
          let first = Infinity;
          for (const k of G.ahead.keys()) if (k < first) first = k;
          G.net.misses++;
          send({ t: "miss", k: G.k + 1, n: first - G.k - 1 }, false);
        }
      } else G.gapAt = 0;
      // told who we are once the step that made us has been played here
      if (G.pending && G.ready && world.players[G.pid]) {
        G.pending = false;
        world.me = world.players[G.pid];
        if (hooks.you) hooks.you(G.pid);
      }
      if (now != null) {
        G.lastN = n;
        if (n) G.lastPlayAt = now;
        G.net.played.push(n);
        if (G.net.played.length > 600) G.net.played.shift();
      }
      return n;
    };
    G.act = (name, args, done) => {
      const s = ++G.seq;
      if (done) G.waiting.set(s, done);
      send({ t: "do", s, n: name, a: args || [] }, true);
    };
    /* Our own movement, whenever it changes and twenty times a second besides, on the fast channel that may lose it.
       Each different movement is numbered (`q`, sent again under the same number), and kept with when it began, until
       the host says it has played it. */
    G.input = (i, now) => {
      const a = pack(i),
        j = JSON.stringify(a);
      if (j !== G.sent) {
        G.q++;
        G.hist.push({ q: G.q, t: now, a });
        if (G.hist.length > 400) G.hist.shift();
        G.mine.push({ t: now, a });
        if (G.mine.length > 400) G.mine.shift();
      }
      if (j !== G.sent || now - G.sentAt > 50) {
        G.sent = j;
        G.sentAt = now;
        send({ t: "in", i: a, q: G.q }, false);
      }
    };
    /* Where we are about to be: the world as the host last said, on a copy, played on with our own movements the host
       has not played yet, for as long as each was held, and everybody else's as they last were. Only drawn from: what it
       returns is how we stand (POSE), or null when there is nothing to show ahead of the host, or a copy cannot be had.
       `make` gives a world to play it on.
       Cheap enough for a phone (2026-12-13): it used to make the copy afresh from the host's word and play it all the
       way ahead every frame, up to 30 steps of the whole world each time, and a phone that could not afford that gave
       up for ten seconds at a time, bringing the round trip back to its own walking. Now the copy is made afresh
       (`anchor`) only when the host's word has moved on and `every` ms have passed, and in between it is only played
       on by the frame's own steps. `every` is set by what making it costs here: every frame on a computer, up to five
       times a second on a slow phone. Only if even the frames' own steps cost too much does it stop for a while. */
    const mineAt = ts => {
      for (let i = G.mine.length - 1; i >= 0; i--) if (G.mine[i].t <= ts) return G.mine[i].a;
      return G.hist[0].a;
    };
    G.predict = (now, make) => {
      while (G.hist.length && G.hist[0].q <= G.acked) G.hist.shift();
      const me = G.ready && G.pid != null && world.players[G.pid];
      if (!me || !G.ins || !G.hist.length || now < G.slowUntil || me.out || me.dead) {
        G.anchor = null;
        return null;
      }
      const t0 = G.hist[0].t;
      if (Math.floor((now - t0) / 1000 / DT) < 1) {
        G.anchor = null;
        return null;
      }
      const clock = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
      try {
        if (!G.shadow) {
          G.shadow = make();
          if (!G.shadow) return null;
          G.shadow.load(world.save());
        }
      } catch (e) {
        G.shadow = null;
        G.slowUntil = now + 10000;
        return null;
      } // making the copy is not counted against it
      const fresh = !G.anchor || (G.anchor.k !== G.k && now - G.anchor.at >= G.every),
        began = clock();
      try {
        if (fresh) {
          G.shadow.load(world.save());
          G.anchor = { k: G.k, t0, at: now, done: 0 };
        }
        const A = G.anchor,
          // never more than AHEAD steps past the host's word as it stands here now
          want = Math.min(G.k - A.k + AHEAD, Math.floor((now - A.t0) / 1000 / DT));
        for (; A.done < want; A.done++) {
          const ins = G.ins.slice();
          while (ins.length < world.players.length) ins.push(IDLE);
          ins[G.pid] = mineAt(A.t0 + A.done * DT * 1000);
          step(G.shadow, null, [], ins);
        }
      } catch (e) {
        G.shadow = null;
        G.anchor = null;
        G.slowUntil = now + 10000;
        return null;
      }
      const cost = clock() - began;
      if (fresh) {
        G.cost = G.cost * 0.8 + cost * 0.2;
        G.every = Math.min(200, G.cost * 8);
      } else {
        G.inc = (G.inc || 0) * 0.9 + cost * 0.1;
        if (G.inc > 8) {
          G.slowUntil = now + 10000;
          G.inc = 0;
          G.anchor = null;
        }
      }
      const q = G.shadow.players[G.pid];
      // through a shaft, a squeeze or a fall: the host's word for it, not a guess
      if (
        !q ||
        q.level !== me.level ||
        q.out ||
        q.dead ||
        !!q.climb !== !!me.climb ||
        !!q.squeeze !== !!me.squeeze ||
        !!q.crawl !== !!me.crawl ||
        !!q.into !== !!me.into
      ) {
        G.anchor = null;
        return null;
      }
      const pose = {};
      for (const f of POSE) pose[f] = q[f];
      /* Made afresh, the copy can stand a few centimetres from where the last one had him (the host played his movements
         a little sooner or later than he made them). That difference is not shown as a jump: it is carried (`err`) and
         let go over a tenth of a second. Past half a metre it is a real difference, and shown as one. */
      const L = G.lastPose,
        e = G.err || (G.err = { x: 0, y: 0 });
      if (L && fresh && L.level === q.level) {
        const dx = L.x + e.x - q.x,
          dy = L.y + e.y - q.y;
        if (Math.hypot(dx, dy) < 0.5) {
          e.x = dx;
          e.y = dy;
        } else e.x = e.y = 0;
      }
      const fade = L ? Math.exp(-Math.max(0, now - L.at) / 100) : 0;
      e.x *= fade;
      e.y *= fade;
      G.lastPose = { x: q.x, y: q.y, level: q.level, at: now };
      pose.x += e.x;
      pose.y += e.y;
      return pose;
    };
    /* Everybody else, through a stall: when a frame played no step (the host's next one is late), the other players are
       drawn walking on the way they were going, for up to `COAST` s, rather than freezing; when the steps come again,
       what they were drawn ahead by is let go over a quarter of a second, so they slow a moment and never jump back
       (2026-12-13, Ric: "is there anyway to improve it more?"). Only drawn from, like `predict`: what it returns is how
       far to draw each one from where the world has him, [player, dx, dy]; never more than `DRIFT` m, never into a wall. */
    G.coast = now => {
      const dt = G.coastAt ? Math.min(0.1, (now - G.coastAt) / 1000) : 0,
        out = [];
      G.coastAt = now;
      if (!smooth || !G.ready || G.pid == null) {
        G.drift.clear();
        return out;
      }
      const on = now - G.lastPlayAt < COAST * 1000,
        fade = Math.exp(-dt / 0.25);
      world.players.forEach((q, i) => {
        if (i === G.pid || !q || q.out || q.dead || q.gone || q.climb || q.squeeze || q.crawl || q.into) {
          G.drift.delete(i);
          return;
        }
        let d = G.drift.get(i);
        if (!d || d.level !== q.level || Math.hypot(q.x - d.px, q.y - d.py) > 1)
          G.drift.set(i, (d = { x: 0, y: 0, level: q.level, px: q.x, py: q.y, vx: 0, vy: 0 }));
        const mx = q.x - d.px,
          my = q.y - d.py,
          moved = Math.hypot(mx, my);
        d.px = q.x;
        d.py = q.y;
        // how he has really been moving (a man pressed into a wall is trying to go faster than he goes)
        if (G.lastN > 0) {
          d.vx = mx / (G.lastN * DT);
          d.vy = my / (G.lastN * DT);
        }
        if (G.lastN === 0) {
          // stalled: walked on while it is short, then held where he was drawn (letting go here would step him back)
          if (on && (d.vx || d.vy)) {
            const nx = d.x + d.vx * dt,
              ny = d.y + d.vy * dt,
              len = Math.hypot(nx, ny),
              l = world.levels[q.level];
            if (len <= DRIFT && (!l || !l.ray || l.ray(q.x, q.y, Math.atan2(ny, nx), len + 0.15) >= len + 0.15)) {
              d.x = nx;
              d.y = ny;
            }
          }
        } else {
          /* the steps came again: let go over a quarter of a second, but by less than he really moved this frame, so the
             drawn man only slows and never steps back; one who has stopped dead is let go of as it comes */
          const len = Math.hypot(d.x, d.y),
            cut = moved > 0 ? Math.min(len * (1 - fade), moved * 0.7) : len * (1 - fade),
            k = len > 0 ? (len - cut) / len : 0;
          d.x *= k;
          d.y *= k;
        }
        if (Math.abs(d.x) + Math.abs(d.y) > 1e-4) out.push([i, d.x, d.y]);
      });
      return out;
    };
    /* For `?net`: how this guest's line is doing. */
    G.stats = () => {
      const p = G.net.played;
      return {
        hold: G.delay,
        pace: G.rate * 1000,
        still: p.length ? p.filter(n => n === 0).length / p.length : 0,
        rtt: G.rtt,
        every: G.every,
        off: G.slowUntil > 0,
        misses: G.net.misses,
        syncs: G.net.syncs
      };
    };
    return G;
  }

  /* ════ the page: the list, the wire, and keeping the server going in a background tab ════ */
  const ROOM_HOST = "https://kondrite-rooms.rmbuster82.workers.dev";
  function page(o) {
    const N = (typeof self !== "undefined" ? self : globalThis).KondriteNet;
    if (!N || !N.supported || typeof fetch !== "function") return null;
    const $ = i => document.getElementById(i),
      BUILD = build(typeof self !== "undefined" ? self : globalThis); // this page's rules, stamped on the world a host sends
    /* `?rooms=` points at a local room runner for testing, loopback only, as in KONDRITE's lobby. */
    const SERVICE = (() => {
      const a = (new URLSearchParams(location.search).get("rooms") || "").trim();
      try {
        const u = new URL(a);
        if (/^https?:$/.test(u.protocol) && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(u.hostname))
          return a.replace(/\/+$/, "");
      } catch (e) {}
      return ROOM_HOST;
    })();
    const get = (p, opts) =>
      fetch(SERVICE + p, Object.assign({ signal: AbortSignal.timeout(6000), cache: "no-store" }, opts));
    const post = (p, body) =>
      get(p, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body) });
    const hostKey = (() => {
      const make = () => Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2);
      try {
        let k = localStorage.getItem("catacombs.hostkey.v1");
        if (!k) {
          k = make();
          localStorage.setItem("catacombs.hostkey.v1", k);
        }
        return k;
      } catch (e) {
        return make();
      }
    })();
    /* the relay's list is kept as well as given to the game's connection: the voice links (sounds/voice.js) use it too */
    let ice = null,
      iceList = null;
    const iceReady = () =>
      ice ||
      (ice = get("/ice")
        .then(r => (r.ok ? r.json() : null))
        .then(d => {
          if (d && Array.isArray(d.iceServers) && d.iceServers.length) iceList = d.iceServers;
          return d && N.setIce(d.iceServers);
        })
        .catch(() => false));
    /* `you`: the name the page has you going by, for the list; `prize`: what the server is after, chosen by whoever makes
       it and shown in everybody's list (Ric, 2026-12-10: "When making the server. They should choose which item they are
       chasing. And it should show on the server list which item"). The world itself knows it as the prize the host leads. */
    const M = { role: null, H: null, G: null, title: "", you: "", prize: "crown" };
    const say = (s, bad) => o.say(s, !!bad); // the page puts it where the player is looking
    /* The site account, when the page has one and somebody is signed in (catacombs/account.js, docs/ACCOUNTS.md): it
       records the steps to prove a prize's moments, and tags this player with the account (`sign`). Without it, or
       signed out, a server is exactly what it was. */
    const account = (room, prize, act) => {
      const A = (typeof self !== "undefined" ? self : globalThis).CatacombsAccount;
      return A && A.playing ? A.playing({ world: o.world(), room: line(room), prize, act, say: o.say }) : {};
    }; // `line`: one game across a change of host
    /* A host's hooks: the account's, and a save waiting for the next fingerprinted step (`M.snapshot`). */
    let snap = null;
    const hosting = acct =>
      Object.assign({}, acct, {
        played: (k, c, ins, h, s) => {
          if (acct.played) acct.played(k, c, ins, h, s);
          if (snap && h != null && s != null) {
            const f = snap;
            snap = null;
            f({ k, text: s, game: acct.game ? acct.game() : null, host: o.world().me.id });
          }
        }
      });
    M.acct = null;

    /* A clock that keeps going in a background tab (a page's own timers slow to once a second or worse there), so the
       server's world does not stop for everybody when its host looks at another tab. KONDRITE does the same. */
    let beat = null;
    try {
      beat = new Worker(
        URL.createObjectURL(new Blob(["setInterval(() => postMessage(0), 50)"], { type: "text/javascript" }))
      );
    } catch (e) {}
    let beatAt = 0,
      roomAt = 0;
    /* "Not drawing" rather than "hidden": a minimized or covered window can say it is visible and still get no frames. */
    if (beat)
      beat.onmessage = () => {
        const now = performance.now();
        if (M.role && (document.hidden || now - o.drawn() > 250))
          o.pump(Math.min(0.25, (now - (beatAt || now)) / 1000));
        beatAt = now;
        if (M.role === "host" && now - roomAt > 2000) {
          roomAt = now;
          hostBeat();
        }
      };
    else
      setInterval(() => {
        if (M.role === "host") hostBeat();
      }, 2000);

    /* ---- hosting ---- */
    let room = "",
      pass = ""; // the password is sent with every beat, as KONDRITE does; the service keeps only a hash
    const handlers = {
      onOpen: l => {
        if (M.H) {
          M.H.add(l);
          o.changed();
        }
      },
      onMessage: (m, l) => {
        if (m && m.t === "v") return voiceIn(l, m);
        if (M.H) M.H.receive(l, m);
      },
      onClose: l => {
        if (M.H) {
          M.H.drop(l);
          o.changed();
        }
      }
    };
    /* Once the crown is lifted nobody can join (Ric, 2026-12-10: "you cant join once the [crown] is lifted it should just
       say that it was already finished"): the list shows it finished and the service turns joins away. */
    const over = () => {
      const c = o.world().crown;
      return !!(c && c.state && (c.state.taken || c.state.won)) || !!(o.world().works && o.world().works.over());
    };
    async function hostBeat() {
      if (M.role !== "host" || !room) return;
      let d;
      try {
        const r = await post("/room/" + room + "/host", {
          key: hostKey,
          name: M.you,
          title: M.title,
          pass,
          mode: "catacombs",
          prize: M.prize,
          players: M.H.people(),
          max: MAX,
          listed: true,
          done: over()
        });
        d = await r.json();
        if (!r.ok) {
          if (r.status === 429 || r.status >= 500) return;
          return say(d.error || "The list turned the server down.", true);
        }
      } catch (e) {
        return say("Can't reach the list, so nobody can see your server just now.", true);
      }
      for (const j of d.joins || []) {
        if (over()) continue; // nobody comes into a game whose crown is out (the list says "finished")
        if (N.host.links.filter(l => !l.dead).length >= MAX - 1) continue; // the list keeps links that have gone, so count only the live ones
        try {
          await iceReady();
          const made = await N.host.answer(j.offer, handlers);
          await post("/room/" + room + "/answer", { key: hostKey, id: j.id, answer: made.code });
        } catch (e) {}
      }
    }
    /* `from`: carrying on from a save (2026-12-16, rules/keep.js), already opened into the page's world: { id, k, h },
       `h` its fingerprint as it opened (page/servers.js `openSaved`), since the world has moved on by here. The
       server starts at the step it was saved at, and the account hears that this game carries on from it. */
    M.create = async (name, password, prize, from) => {
      if (M.role) return;
      await iceReady();
      pass = String(password || "").slice(0, 24);
      M.prize = /^[a-z]{1,16}$/.test(prize || "") ? prize : "crown";
      M.title =
        String(name || "")
          .replace(/[^\p{L}\p{N} '\-!?.]/gu, "")
          .replace(/\s+/g, " ")
          .trim()
          .slice(0, 24) || "The way down";
      room = "c" + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
      const acct = account(room, M.prize, (n, a) => M.H && M.H.act(n, a));
      M.acct = acct;
      M.H = host(o.world(), o.DO, (l, m, rel) => l.send(m, rel), hosting(acct), from ? from.k : 0);
      M.H.build = BUILD;
      M.from = null;
      M.saved = from ? { id: from.id, at: Date.now() } : null;
      if (from && acct.mark && acct.game) {
        acct.mark(from.k, from.h);
        const A = (typeof self !== "undefined" ? self : globalThis).CatacombsAccount;
        if (A && A.resumed) A.resumed(from.id, acct.game()).catch(() => {});
      }
      M.role = "host";
      roomAt = performance.now();
      await hostBeat();
      if (M.role !== "host") return;
      o.changed();
    };
    M.close = () => {
      if (M.role !== "host") return;
      if (room) post("/room/" + room + "/close", { key: hostKey }).catch(() => {});
      room = "";
      pass = "";
      const H = M.H;
      M.role = null;
      M.H = null;
      M.acct = null;
      snap = null;
      N.host.close();
      for (const l of H.links) if (l.pid != null) o.DO.leave(o.world().players[l.pid]);
      say("The server is closed. The world goes on, just you in it.");
      o.changed();
    };

    /* The world at the next fingerprinted step, for a save (2026-12-16): { k, text, game, host }. Host only: a guest
       never saves (Ric: "lets just do host only"). Null if the server closes first. */
    M.snapshot = () =>
      M.role !== "host"
        ? Promise.resolve(null)
        : new Promise(f => {
            const was = snap;
            snap = v => {
              if (was) was(v);
              f(v);
            };
            setTimeout(() => {
              if (snap && M.role !== "host") {
                snap = null;
                f(null);
              }
            }, 5000);
          });

    /* ---- the list, and going into somebody else's ---- */
    let looking = 0;
    async function list() {
      try {
        const r = await get("/rooms"),
          d = await r.json();
        o.rooms((d.rooms || []).filter(x => x.mode === "catacombs"));
      } catch (e) {
        o.rooms(null);
      }
    }
    /* The page shows the list on scraps, and while it is open the list keeps itself up to date (`o.rooms`: the rooms, or
       null when the list can't be reached). */
    M.peek = () => {
      if (!looking) list();
    }; // once, for the title's line about who is down there
    M.look = on => {
      clearInterval(looking);
      looking = 0;
      if (on) {
        list();
        looking = setInterval(list, 3000);
      }
    };
    /* Why a try went wrong, for the page to say and offer the way on: `pass` a wrong password, `full` the server filled,
       `lost` anything else on the way in. */
    const fail = (msg, code) => Object.assign(new Error(msg), { code });
    /* `claim`: coming back into a server taken over from a host who went, as the player you were (`hi`, `H.resume`). */
    async function join(s, password, claim) {
      if (M.role) return;
      M.look(false);
      M.from = { id: s.id, title: s.title, prize: s.prize, pass: password || "" }; // where to look if this host goes
      try {
        await iceReady();
        const w = o.world();
        const acct = account(s.id, s.prize || "crown", (n, a) => M.G && M.G.act(n, a));
        M.G = guest(
          w,
          o.DO,
          (m, rel) => N.guest.send(m, rel),
          {
            you: pid => {
              o.joined(pid);
              if (acct.you) acct.you();
            },
            drift: () => {},
            played: acct.played,
            loaded: acct.loaded,
            /* a saved game asks who you were: the page answers (`o.who`); coming back after a change of host, the
               server already knows (`hi` with `claim`) */
            who: (list, answer, game) => {
              if (claim != null) return;
              if (o.who) o.who(list, answer, game);
              else answer(null);
            },
            stale: () =>
              gone(
                "This server is on a different version of the game from your page. Reload the page to get the newest, then join again.",
                "stale",
                true
              )
          },
          { smooth: true, build: BUILD }
        ); // played out evenly: see HOLD
        M.role = "guest";
        const offer = await N.guest.offer({
          onOpen: () => {
            say(claim == null ? "Connected. Waiting for the world…" : "Back in. Waiting for the world…");
            N.guest.send({ t: "hi", pid: claim == null ? null : claim }, true);
          },
          onMessage: m => {
            if (m && m.t === "v") {
              if (o.voice && Number.isInteger(m.f)) o.voice(m.f, m.d);
              return;
            }
            if (M.G) M.G.receive(m);
          },
          onClose: () => {
            if (M.role !== "guest") return;
            if (M.G && M.G.ready && M.G.pid != null && !M.G.pending) orphan();
            else gone("The server has gone.");
          }
        });
        const r = await post("/room/" + s.id + "/join", { offer, name: M.you, pass: password || "" }),
          d = await r.json();
        if (!r.ok)
          throw d.error === "finished"
            ? fail(
                `“${s.title}” is already finished: ${s.prize === "mechanic" ? "the job is done" : "the crown was lifted"}.`,
                "done"
              )
            : d.error === "wrong password"
              ? fail("That isn't their password. Check with whoever made it.", "pass")
              : r.status === 429
                ? fail("Too many wrong passwords. Wait a minute and try again.", "pass")
                : fail(
                    d.error === "no such room" ? "That server has closed." : d.error || "That server didn't answer.",
                    "lost"
                  );
        for (let i = 0; i < 20; i++) {
          await new Promise(f => setTimeout(f, 500));
          if (M.role !== "guest") return;
          const p = await get("/room/" + s.id + "/join/" + d.id),
            g = await p.json();
          if (g.answer) {
            await N.guest.take(g.answer);
            setTimeout(() => {
              if (M.role === "guest" && !(N.guest.link && N.guest.link.open))
                gone(
                  "Found the server, but the two of you couldn't connect. A school, office or phone network usually blocks this: try another wifi."
                );
            }, N.grace || 15000);
            return;
          }
          if (!p.ok) throw fail(g.error || "That server went away.", "lost");
        }
        /* nobody answered: a host turns away anybody past five, so look again at whether it filled up meanwhile */
        let now = null;
        try {
          now = ((await (await get("/rooms")).json()).rooms || []).find(x => x.id === s.id);
        } catch (e) {}
        throw now && now.done
          ? fail(
              `“${s.title}” is already finished: ${s.prize === "mechanic" ? "the job was done" : "the crown was lifted"} while you were getting ready.`,
              "done"
            )
          : now && now.players >= now.max
            ? fail(`“${s.title}” filled up while you were getting ready.`, "full")
            : fail("That server isn't answering. They may have closed it.", "lost");
      } catch (e) {
        gone(e.message || "That didn't work.", e.code || "lost");
      }
    }
    M.join = join;
    function gone(why, code, always) {
      if (M.role !== "guest") return;
      const was = !always && !!(M.G && M.G.pid != null);
      M.role = null;
      M.G = null;
      N.guest.close();
      o.left(why, was ? "out" : code);
    }
    M.leave = () => {
      if (M.role === "orphan") {
        lost = null;
        M.role = null;
        if (o.orphan) o.orphan(null);
        return o.left("You left the server.", "out");
      }
      gone("You left the server.");
    };

    /* ---- taking over a server whose host went (Ric, 2026-12-11: "It's suppose to offer for someone else to host the
       game"; and 2026-12-02: "pause it immediately for everyone and then ask who wants to be host"). Every guest already
       holds the whole world, so when the host's connection goes, the world stops where it was for everybody (`orphan`:
       nothing is played) and each is asked (`o.orphan`, the page's scrap) whether they will host it. The first to say yes
       claims the next server's name (`next`: the room service gives a name to whoever claims it first), hosts his own
       copy of the world from the step it had reached, and everybody else finds that name in the list and comes back into
       it as the player they were (`join` with `claim`). Nobody within `ORPHAN` ms, and it is over, as it always was. A
       crown already out needs no new host: its award is up, and the game ends with it. ---- */
    const ORPHAN = 30000;
    let lost = null;
    function orphan() {
      const G = M.G,
        s = M.from,
        c = o.world().crown;
      if (!s || (c && c.state && c.state.won)) return gone("The server has gone.");
      M.role = "orphan";
      M.G = null;
      N.guest.close();
      lost = { s, to: next(s.id), pid: G.pid, host: G.host, k: G.k, until: Date.now() + ORPHAN, claiming: false };
      if (o.orphan) o.orphan({ title: s.title, until: lost.until });
      look4();
    }
    async function look4() {
      while (M.role === "orphan" && lost) {
        const L = lost;
        if (Date.now() > L.until) {
          lost = null;
          M.role = null;
          if (o.orphan) o.orphan(null);
          return o.left(`The host of “${L.s.title}” went, and nobody took the server over.`, "out");
        }
        if (!L.claiming) {
          let r = null;
          try {
            r = ((await (await get("/rooms")).json()).rooms || []).find(x => x.id === L.to);
          } catch (e) {}
          if (r && M.role === "orphan" && lost === L && !L.claiming) {
            lost = null;
            M.role = null;
            if (o.orphan) o.orphan(null);
            return join({ id: L.to, title: r.title || L.s.title, prize: L.s.prize }, L.s.pass, L.pid);
          }
        }
        await new Promise(f => setTimeout(f, 1500));
      }
    }
    /* Yes, I'll host it: true once this page is the server, false when somebody else got there first (the list finds
       theirs in a moment) or it couldn't be claimed. */
    M.takeOver = async () => {
      if (M.role !== "orphan" || !lost || lost.claiming) return false;
      const L = lost;
      L.claiming = true;
      try {
        await iceReady();
      } catch (e) {}
      const title = L.s.title,
        prize = L.s.prize || "crown";
      let r = null;
      try {
        r = await post("/room/" + L.to + "/host", {
          key: hostKey,
          name: M.you,
          title,
          pass: L.s.pass,
          mode: "catacombs",
          prize,
          players: 1,
          max: MAX,
          listed: true,
          done: over()
        });
      } catch (e) {}
      if (M.role !== "orphan" || lost !== L) return false;
      if (!r || !r.ok) {
        L.claiming = false;
        return false;
      }
      lost = null;
      room = L.to;
      pass = L.s.pass;
      M.title = title;
      M.prize = prize;
      const w = o.world();
      if (w.players[L.pid]) w.me = w.players[L.pid];
      M.acct = account(room, prize, (n, a) => M.H && M.H.act(n, a));
      M.H = host(w, o.DO, (l, m, rel) => l.send(m, rel), hosting(M.acct), L.k);
      M.saved = null; // the new host's saves are their own (Ric, 2026-12-16)
      M.H.build = BUILD;
      M.H.resume(
        w.players.filter(p => p && !p.gone && p.id !== L.pid && p.id !== L.host).map(p => p.id),
        L.host
      );
      M.role = "host";
      roomAt = performance.now();
      if (o.orphan) o.orphan(null);
      o.changed();
      hostBeat();
      return true;
    };

    /* ---- every frame (or every beat in a background tab) ---- */
    M.tick = mine => {
      if (M.H) M.H.tick(mine);
    };
    let counted = 0;
    M.flush = () => {
      if (!M.H) return;
      M.H.flush();
      const n = M.H.people();
      if (n !== counted) {
        counted = n;
        o.changed();
      }
    };
    M.act = (name, args, done) => {
      if (M.role === "orphan") {
        if (done) done(null);
        return null;
      }
      return (M.role === "host" ? M.H : M.G).act(name, args, done);
    }; // nothing is done in a world that has stopped
    M.input = i => {
      if (M.G && M.G.pid != null) M.G.input(i, performance.now());
    };
    M.pump = () => (M.G ? M.G.pump(performance.now()) : 0);
    /* how a guest stands a moment ahead of the host, for drawing only (`G.predict`); `o.shadow` makes the copy */
    M.predict = () => (M.role === "guest" && M.G ? M.G.predict(performance.now(), o.shadow) : null);
    /* how far to draw everybody else from where the world has them, through a stall (`G.coast`), for drawing only */
    M.coast = () => (M.role === "guest" && M.G ? M.G.coast(performance.now()) : null);
    /* `?net`: the line, as numbers. A host's own pace is measured here, over the last three seconds of steps. */
    const paced = [];
    M.stats = () => {
      const now = performance.now();
      if (M.role === "guest" && M.G) return { role: "guest", people: null, ...M.G.stats() };
      if (M.role !== "host" || !M.H) return { role: M.role || "none" };
      paced.push([now, M.H.k]);
      while (paced.length > 2 && paced[0][0] < now - 3000) paced.shift();
      const [t0, k0] = paced[0];
      return { role: "host", people: M.H.people(), pace: now > t0 ? ((M.H.k - k0) / (now - t0)) * 1000 : 0 };
    };
    M.people = () => (M.H ? M.H.people() : 0);

    /* ---- voices (sounds/voice.js, 2026-12-06): the setting-up of every pair's own audio link rides here, never the
       voices themselves, and never anything the world hears. A guest's goes to the host, who passes it on by player
       number; one for nobody here comes back as "gone". It never touches the steps, the queue or the fingerprint. ---- */
    const linkOf = pid => [...(M.H ? M.H.links : [])].find(l => l.pid === pid && !l.dead);
    function voiceIn(l, m) {
      if (!M.H || !M.H.links.has(l) || l.pid == null || !m.d || typeof m.d !== "object" || !Number.isInteger(m.to))
        return;
      if (JSON.stringify(m.d).length > 24000) return;
      if (m.to === o.world().me.id) return o.voice && o.voice(l.pid, m.d);
      const t = linkOf(m.to);
      if (t) t.send({ t: "v", f: l.pid, d: m.d }, true);
      else l.send({ t: "v", f: m.to, d: { k: "gone" } }, true);
    }
    M.voice = (to, d) => {
      if (M.role === "host") {
        const me = o.world().me.id,
          t = to === me ? null : linkOf(to);
        if (t) t.send({ t: "v", f: me, d }, true);
        else if (o.voice && to !== me) setTimeout(() => o.voice(to, { k: "gone" }), 0);
      } else if (M.role === "guest") N.guest.send({ t: "v", to, d }, true);
    };
    /* your player number in this server, once you have one; and everybody else's */
    M.me = () =>
      M.role === "host"
        ? o.world().me.id
        : M.role === "guest" && M.G && M.G.ready && M.G.pid != null && !M.G.pending
          ? M.G.pid
          : null;
    M.ice = () => iceList || [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }];
    return M; // a page closed without Close server leaves its room in the list for the 25 s the service keeps one
  }

  return { host, guest, page, actions, pack, unpack, hash, build, step, DT, CHECK, POSE, HELLO, WAIT, next };
});
