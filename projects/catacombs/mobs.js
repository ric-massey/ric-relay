/* Who is down there, besides you: batch 1 of the cast in docs/mockups/catacombs/characters.html ("Who is down there",
   the second draft with Ric's changes of 2026-12-01). Ric, 2026-12-01: "add in all the mobs", then "In batches, play
   each", "Leave sound parts out", close-ups "Use them, with the setting", and his brother's notes after all of them.

   This batch: the scare clock, the four who come to you (the thing, already in core.js, and here the buried man, the
   swallower and the wax man), and the small things you can see. The mockup's cards are the spec; the numbers below
   are theirs unless a comment says otherwise. Nothing in here draws: view2d.js reads `state`.

   Left out for now, on purpose:
     - anything that is only a sound (Ric: "Leave sound parts out"): the things you hear, the buried man's grinding,
       the wax man's music box, the smell of a church;
     - the residents and the districts they own, which come with them in the next batches. Until then nobody owns
       anywhere, so "never while you are in somebody's area" has nothing to keep you out of;
     - what friends do for each other (pulling you off the swallower, two looking at the wax man): there is no
       network yet. The rules already take every player in `players`, so they work for two on one machine. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CatacombsMobs = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const MOBS = {
    /* One scare clock per player (the mockup's "Areas"): the first about 20 minutes after going down, then 15 to 30
       minutes after the last real scare, one time in five 30 to 40. Then one of the four comes to you, never the same
       one twice running, and only where it can be. */
    first: [18 * 60, 22 * 60], next: [15 * 60, 30 * 60], late: [30 * 60, 40 * 60], lateOdds: .2,
    /* Between the scares, something small, one every 2 to 5 minutes (the mockup: "a guess, to be tested by playing"),
       never the same one twice in half an hour, never in the 90 s after a real scare, never while anything has noticed
       you, never on the first floor. */
    small: [120, 300], smallRepeat: 30 * 60, smallAfter: 90,
    buried: { feel: 5, again: 3, bulge: 3, grab: 1, hand: 1, speed: 2.4, lost: 3, gives: 60, fist: 3.2 },
    swallower: { shut: 3, busy: 60, life: 180, lose: 2 },
    wax: { step: 6, walk: 1.2, melt: 12, meltAt: 5, strike: 1.4, seal: 300, life: 240, drops: .7 }
  };
  const VISITORS = ["thing", "buried", "swallower", "wax"];
  const SMALL = ["farlight", "candles", "wetprints", "chalk", "breath", "myprints", "dip"];

  function create(w) {
    const R = w.RULES, rnd = w.rnd, now = w.now, events = w.events;
    const state = { buried: [], swallower: [], wax: [], drops: [], candles: [], breath: [], chalk: [] };
    const span = ([a, b]) => a + rnd() * (b - a);
    /* What a floor is made of here: the war's concrete, the flooded part, the old stone. `setAt` is ground.js's. */
    const kind = (level, x, y) => level === 0 ? "top" : level === 3 ? "under" : w.setAt(level, x, y);
    const concrete = (level, x, y) => level === 2 && kind(level, x, y) === "war";
    const flooded = (level, x, y) => level === 2 && kind(level, x, y) !== "war";
    const can = (v, p) => {
      if (v === "thing") return true;
      if (v === "buried") return (p.level === 1 || p.level === 2) && !concrete(p.level, p.x, p.y);
      if (v === "swallower") return (p.level === 1 || p.level === 2) && !concrete(p.level, p.x, p.y);
      if (v === "wax") return p.level >= 1 && !flooded(p.level, p.x, p.y);
      return false;
    };
    const below = p => !p.out && !p.dead && !p.climb && p.level >= 1 && p.off > 10;
    const clock = p => p.scare || (p.scare = { due: now() + span(MOBS.first), last: null, at: -1e9 });
    /* A real scare: one of them noticed you, came at you or touched you, your light found it inside 5 m, or you got
       away from it. The clock starts again from here. */
    function scared(p) { const c = clock(p); c.at = now(); c.due = now() + span(rnd() < MOBS.lateOdds ? MOBS.late : MOBS.next); }
    /* Is anybody after this player now? */
    const after = p => (w.thing.mode !== "gone" && w.thing.after === p.id) || ["buried", "swallower", "wax"].some(k => state[k].some(m => m.who === p.id));
    /* Where he is going: the way he is moving, or the way he faces. */
    const heading = p => p.speed > .2 ? Math.atan2(p.vy, p.vx) : p.look;
    const done = (k, m, got) => { state[k].splice(state[k].indexOf(m), 1); const p = w.players[m.who]; if (got && p) { scared(p); events.push({ type: "away", who: p.id, from: k }); } };
    const closeup = (p, n) => events.push({ type: "closeup", who: p.id, n });

    /* ---- the buried man (50) ---- */
    function buried(p) {
      if (state.buried.some(m => m.who === p.id)) return false;
      state.buried.push({ who: p.id, level: p.level, phase: "seek", felt: 0, need: MOBS.buried.feel, born: now(), x: p.x, y: p.y, t: 0, rest: 0, unseen: 0, path: [], think: 0, gait: 0, dir: 0 }); return true;
    }
    /* A wall just ahead of where he is going: the point on its face, and the way out of it. */
    function wallAhead(p) {
      const l = w.levels[p.level], h = heading(p), far = Math.max(.6, Math.min(2.6, l.ray(p.x, p.y, h, 3) - .4)), ax = p.x + Math.cos(h) * far, ay = p.y + Math.sin(h) * far;
      let best = null; for (const s of [-1, 1]) { const a = h + s * Math.PI / 2, d = l.ray(ax, ay, a, 4); if (d < 3.9 && (!best || d < best.d)) best = { d, a }; }
      if (!best) return null; return { x: ax + Math.cos(best.a) * best.d, y: ay + Math.sin(best.a) * best.d, nx: -Math.cos(best.a), ny: -Math.sin(best.a) };
    }
    function tickBuried(m, dt) {
      const B = MOBS.buried, p = w.players[m.who], l = w.levels[m.level];
      if (!p || p.dead || p.out || p.level !== m.level || p.off <= 0 || concrete(p.level, p.x, p.y)) return done("buried", m, p && !p.dead && m.phase !== "seek");
      if (now() - m.born > B.gives) return done("buried", m, true);
      m.rest = Math.max(0, m.rest - dt); m.t += dt;
      if (m.phase === "seek") {
        // he feels steps through the stone: not standing still, not in water, not in the middle of a wide gallery, and
        // careful steps take him twice as long
        const water = w.floorAt(l, p.x, p.y) === "water", near = l.dist(p.x, p.y) < .75;
        if (p.speed > .25 && !water && near) m.felt += dt * (p.speed < .9 ? .5 : 1);
        if (m.felt >= m.need) { const a = wallAhead(p); if (a) { Object.assign(m, { phase: "bulge", t: 0, wx: a.x, wy: a.y, nx: a.nx, ny: a.ny }); scared(p); events.push({ type: "grit", who: p.id }); } else m.felt = m.need * .6; }
        return;
      }
      if (m.phase === "bulge") {
        if (m.t < B.bulge) return;
        // right next to the wall he comes out of: he has you
        if (Math.hypot(p.x - m.wx, p.y - m.wy) < B.grab + R.body) { w.hurt(p, R.blow, Math.atan2(p.y - m.wy, p.x - m.wx)); closeup(p, 50); Object.assign(m, { phase: "seek", felt: 0, need: B.feel + 3 }); return; }
        Object.assign(m, { phase: "hand", t: 0, x: m.wx + m.nx * .3, y: m.wy + m.ny * .3, dir: Math.atan2(m.ny, m.nx) }); return;
      }
      if (m.phase === "hand") { if (m.t >= B.hand) Object.assign(m, { phase: "chase", t: 0, unseen: 0 }); return; }
      // out of the wall, after him on foot. Lose sight of him and he is back in the rock, getting ahead
      const d = Math.hypot(p.x - m.x, p.y - m.y), sees = w.open(m.level, m.x, m.y, p.x, p.y) && d < 14;
      m.unseen = sees ? 0 : m.unseen + dt; if (m.unseen > B.lost) { Object.assign(m, { phase: "seek", felt: 0, need: B.again }); return; }
      m.think -= dt; if (m.think <= 0) { m.think = .35; m.path = w.route(l, m.x, m.y, p.x, p.y, false); }
      walk(m, l, dt, B.speed, p);
      if (d < .62 && !m.rest && !p.climb) { w.hurt(p, R.blow, Math.atan2(p.y - m.y, p.x - m.x)); m.rest = B.fist; scared(p); }
    }
    /* Step along a path at v m/s. */
    function walk(m, l, dt, v, p) {
      let g = m.path[0]; while (g && Math.hypot(g[0] - m.x, g[1] - m.y) < .3) { m.path.shift(); g = m.path[0]; }
      if (!g) return 0; const L = Math.hypot(g[0] - m.x, g[1] - m.y), s = Math.min(L, v * dt), q = w.settle(l, m.x + (g[0] - m.x) / L * s, m.y + (g[1] - m.y) / L * s, .2);
      if (!q) return 0; const went = Math.hypot(q[0] - m.x, q[1] - m.y); [m.x, m.y] = q; m.gait += went; m.dir = Math.atan2(p.y - m.y, p.x - m.x); return went;
    }

    /* ---- the swallower (51) ---- */
    function swallower(p) {
      if (state.swallower.some(m => m.who === p.id)) return false;
      // ahead of him, where he is going, and leaving room to go round by the wall (a body is 0.5 m across)
      const l = w.levels[p.level], h0 = heading(p);
      for (const h of [h0, h0 + .3, h0 - .3, h0 + .6, h0 - .6]) { const ahead = l.ray(p.x, p.y, h, 16);
        for (let d = Math.min(12, ahead - 1.2); d >= 4.5; d -= .5) {
          const x = p.x + Math.cos(h) * d, y = p.y + Math.sin(h) * d, room = l.dist(x, y), r = Math.min(.8, room - .3);
          if (r < .35 || l.known(x, y) || w.floorAt(l, x, y) === "water" || concrete(p.level, x, y)) continue;
          state.swallower.push({ who: p.id, level: p.level, x, y, r, phase: "lie", t: 0, born: now(), near: false }); return true;
        } }
      return false;
    }
    function tickSwallower(m, dt) {
      const S = MOBS.swallower, p = w.players[m.who]; m.t += dt;
      if (!p || p.dead || p.out || p.level !== m.level) return done("swallower", m, false);
      const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < 8) m.near = true;
      if (m.phase === "busy") { if (m.t >= S.busy) done("swallower", m, true); return; }
      if (m.phase === "lie") {
        if (d < m.r) { Object.assign(m, { phase: "open", t: 0 }); scared(p); events.push({ type: "sags", who: p.id }); return; }
        if (now() - m.born > S.life || d > 30) done("swallower", m, m.near);
        return;
      }
      // open: three seconds, and then it shuts on whoever is on it
      if (m.t < S.shut) return;
      if (d < m.r) { swallow(p, m); done("swallower", m, false); scared(p); } else done("swallower", m, true);
    }
    /* Something thrown lands on it: it shuts on that and is busy for a minute. */
    function landed(level, x, y) { for (const m of state.swallower) if (m.level === level && m.phase !== "busy" && Math.hypot(x - m.x, y - m.y) < m.r + .1) { Object.assign(m, { phase: "busy", t: 0 }); events.push({ type: "shut", level, x: m.x, y: m.y }); return true; } return false; }
    /* It has him: he wakes a level down, wet, his light out, two of his things gone. Nothing says where. */
    function swallow(p, m) {
      closeup(p, 51); const L = Math.min(w.levels.length - 1, p.level + 1), l = w.levels[L], b = w.box(L); let at = null;
      const cx = Math.max(b[0] + 6, Math.min(b[2] - 6, p.x)), cy = Math.max(b[1] + 6, Math.min(b[3] - 6, p.y));
      for (let r = 0; r < 90 && !at; r += 1.5) for (let k = 0; k < 16 && !at; k++) { const a = k / 16 * 6.283 + r, x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r; if (l.dist(x, y) > .45 && !l.known(x, y) && w.floorAt(l, x, y) !== "water") at = w.settle(l, x, y); }
      if (!at) return;
      w.putOut(p); p.lamp = false; p.wetFeet = R.wetSteps; p.squeeze = false; p.crawl = false; p.vx = p.vy = p.speed = 0; p.into = null;
      for (let n = 0; n < 2 && p.bag.length; n++) { const k = Math.floor(rnd() * p.bag.length); if (p.bag[k].id === p.use) p.use = null; p.bag.splice(k, 1); }
      p.level = L; [p.x, p.y] = at; p.look = p.body = rnd() * 6.283; events.push({ type: "swallowed", who: p.id }); events.push({ type: "level", who: p.id, level: L });
    }

    /* ---- the wax man (52) ---- */
    function wax(p) {
      if (state.wax.some(m => m.who === p.id)) return false;
      const l = w.levels[p.level]; let best = null;
      for (let k = 0; k < 24; k++) { const a = p.look + (k / 24 - .5) * 2.4, r = l.ray(p.x, p.y, a, 24); if (r >= 12 && (!best || r > best.r)) best = { a, r }; }
      if (!best) return false; const d = Math.min(best.r - .6, 22), x = p.x + Math.cos(best.a) * d, y = p.y + Math.sin(best.a) * d;
      if (l.known(x, y) || l.dist(x, y) < .32 || flooded(p.level, x, y)) return false;
      state.wax.push({ who: p.id, level: p.level, x, y, dir: best.a + Math.PI, phase: "stand", born: now(), lit: 0, seen: -1e9, watched: false, close: 0, path: [], think: 0, gait: 0, drop: 0, t: 0, found: false }); return true;
    }
    const watching = m => w.players.some(q => q.level === m.level && !q.out && !q.dead && w.sees(m.x, m.y, q));
    function tickWax(m, dt) {
      const X = MOBS.wax, p = w.players[m.who], l = w.levels[m.level]; m.t += dt;
      if (m.phase === "melt") { if (m.t > 3) done("wax", m, true); return; }
      if (!p || p.dead || p.out || p.level !== m.level) return done("wax", m, false);
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (now() - m.born > X.life || d > 40) return done("wax", m, now() - m.seen < 60);
      const look = watching(m); if (look) m.seen = now();
      // a light held on him, unbroken and within 5 m, for twelve seconds: he softens, sinks and goes out
      const on = d < X.meltAt && w.shone(p, m.x, m.y) > .05; m.lit = on ? m.lit + dt : 0; if (on && !m.found) { m.found = true; scared(p); }
      if (m.lit >= X.melt) { Object.assign(m, { phase: "melt", t: 0 }); events.push({ type: "melted", who: p.id }); return; }
      if (look) {
        // you turn round and he is there
        if (d < X.strike + .3 && !m.watched) return strike(m, p);
        m.watched = true; m.close = 0; return;
      }
      // you looked away: he is one candle's length nearer, and goes on walking while nobody looks
      m.think -= dt; if (m.think <= 0 || m.watched) { m.think = .4; m.path = w.route(l, m.x, m.y, p.x, p.y, false, .32); }
      if (m.watched) { m.watched = false; let left = X.step; while (left > 0 && m.path.length && Math.hypot(p.x - m.x, p.y - m.y) > X.strike) { const g = m.path.shift(), s = Math.hypot(g[0] - m.x, g[1] - m.y); left -= s; m.drop += s; [m.x, m.y] = g; if (m.drop > X.drops) { m.drop = 0; drip(m); } } }
      else if (d > X.strike) { const went = walk(m, l, dt, X.walk, p); m.drop += went; if (m.drop > X.drops) { m.drop = 0; drip(m); } }
      m.dir = Math.atan2(p.y - m.y, p.x - m.x);
      // right behind him and still not looked at: he does not wait for ever
      if (d <= X.strike) { m.close += dt; if (m.close > 2.5) strike(m, p); } else m.close = 0;
    }
    function drip(m) { state.drops.push({ level: m.level, x: m.x + (rnd() - .5) * .2, y: m.y + (rnd() - .5) * .2, t: now() }); if (state.drops.length > 400) state.drops.shift(); }
    /* One blow, and his light is sealed with wax: at half for five minutes. The close-up only if he never knew. */
    function strike(m, p) {
      w.hurt(p, R.blow, Math.atan2(p.y - m.y, p.x - m.x)); p.sealed = now() + MOBS.wax.seal; if (now() - m.seen > 30 || p.dead) closeup(p, 52);
      scared(p); events.push({ type: "sealed", who: p.id }); done("wax", m, false);
    }

    /* ---- the small things (57, 59; 58 is sound only, left out) ---- */
    const small = { next: null, used: {} };
    function smallThing(p) {
      const l = w.levels[p.level], order = SMALL.slice().sort(() => rnd() - .5);
      for (const k of order) {
        if (now() - (small.used[k] || -1e9) < MOBS.smallRepeat) continue;
        // where he is looking, or near it: a tunnel that turns is not a reason for nothing to happen
        for (const h of [p.look, p.look + .5, p.look - .5, p.look + 1, p.look - 1])
          if (doSmall(k, p, l, h)) { small.used[k] = now(); events.push({ type: "small", who: p.id, what: k }); return k; }
      }
      return null;
    }
    function doSmall(k, p, l, h) {
      if (k === "farlight") return w.farLight(p);
      if (k === "dip") { if (w.power(p) <= 0) return false; p.dip = now() + 1.1; return true; }
      if (k === "breath") { if (w.power(p) <= 0) return false; const r = Math.min(2.2, l.ray(p.x, p.y, h, 3) - .3); if (r < 1) return false; state.breath.push({ level: p.level, x: p.x + Math.cos(h) * r, y: p.y + Math.sin(h) * r, a: h + Math.PI / 2 * (rnd() < .5 ? 1 : -1), t: now() }); return true; }
      if (k === "chalk") {
        const r = l.ray(p.x, p.y, h, 7); if (r < 2.5 || r > 6.5) return false; const x = p.x + Math.cos(h) * (r - .05), y = p.y + Math.sin(h) * (r - .05);
        w.marks.push({ level: p.level, x, y, a: rnd() * 6.283, kind: "arrow", wall: true, by: -1, colour: null, t: now() }); state.chalk.push({ level: p.level, x, y, t: now() }); return true;
      }
      if (k === "candles") {
        const r = l.ray(p.x, p.y, h, 14); if (r < 9) return false; const n = 5, row = [];
        for (let i = 0; i < n; i++) { const d = 4.5 + i * 1.3, x = p.x + Math.cos(h) * d, y = p.y + Math.sin(h) * d; if (l.dist(x, y) < .25) return false; row.push({ level: p.level, x, y, out: now() + 2 + (n - 1 - i) * .9, gone: now() + 120 }); }
        state.candles.push(...row); return true;   // far ones go out first, the nearest last
      }
      if (k === "wetprints") {
        const r = l.ray(p.x, p.y, h, 9); if (r < 5) return false; const cx = p.x + Math.cos(h) * Math.min(6, r - 1), cy = p.y + Math.sin(h) * Math.min(6, r - 1);
        // from the side wall into the middle of the floor, and they stop there
        const s = rnd() < .5 ? 1 : -1, side = h + s * Math.PI / 2, wd = l.ray(cx, cy, side, 4), a = side + Math.PI; if (wd > 3.9) return false;
        for (let i = 0; i < 7; i++) { const t = i / 6, d = wd * (1 - t) * .95, x = cx + Math.cos(side) * d + Math.cos(h) * (t - .5) * .6, y = cy + Math.sin(side) * d + Math.sin(h) * (t - .5) * .6; w.prints.push({ level: p.level, x, y, a, side: i % 2 ? 1 : -1, t: now() - (6 - i) * .5, life: 240, on: "dust", wet: true, mud: false, bare: true, s: i }); }
        return true;
      }
      if (k === "myprints") {
        const mine = w.prints.filter(f => f.level === p.level && !f.bare && now() - f.t < 90 && Math.hypot(f.x - p.x, f.y - p.y) < 14).slice(-10); if (mine.length < 6) return false;
        for (const f of mine) { const o = f.a + Math.PI / 2; w.prints.push({ ...f, x: f.x + Math.cos(o) * .32, y: f.y + Math.sin(o) * .32, a: f.a + Math.PI, side: -f.side, t: now() }); }
        return true;
      }
      return false;
    }

    /* ---- every step ---- */
    function tick(dt) {
      const t = now();
      for (const m of state.buried.slice()) tickBuried(m, dt);
      for (const m of state.swallower.slice()) tickSwallower(m, dt);
      for (const m of state.wax.slice()) tickWax(m, dt);
      for (let i = state.candles.length; i--;) if (t > state.candles[i].gone) state.candles.splice(i, 1);
      for (let i = state.breath.length; i--;) if (t - state.breath[i].t > 2) state.breath.splice(i, 1);
      for (let i = state.chalk.length; i--;) if (t - state.chalk[i].t > 6) state.chalk.splice(i, 1);
      for (let i = state.drops.length; i--;) if (t - state.drops[i].t > 600) state.drops.splice(i, 1);
      for (const p of w.players) {
        if (p.out || p.dead) continue; const c = clock(p);
        if (!below(p) || after(p) || t < c.due) continue;
        // the clock has run out: one of the four comes, never the one that came last, and only where it can be
        const pick = VISITORS.filter(v => v !== c.last && can(v, p)).sort(() => rnd() - .5);
        let came = null; for (const v of pick) if ((v === "thing" ? w.place(p) : v === "buried" ? buried(p) : v === "swallower" ? swallower(p) : wax(p))) { came = v; break; }
        if (came) { c.last = came; c.due = Infinity; events.push({ type: "visit", who: p.id, what: came }); } else c.due = t + 20;
      }
      // between the scares, something small for one of them
      if (small.next == null) small.next = t + span(MOBS.small);
      if (t >= small.next) {
        const p = w.players.filter(q => below(q) && !after(q) && t - clock(q).at > MOBS.smallAfter)[0];
        small.next = t + (p && smallThing(p) ? span(MOBS.small) : 15);
      }
    }
    /* The scare clock waits again once whoever came has gone. */
    function free(p) { const c = clock(p); if (c.due === Infinity && !after(p)) c.due = now() + span(rnd() < MOBS.lateOdds ? MOBS.late : MOBS.next); }
    /* Going in: the first comes about twenty minutes after. */
    function enter(p) { p.scare = { due: now() + span(MOBS.first), last: p.scare ? p.scare.last : null, at: -1e9 }; for (const k of ["buried", "swallower", "wax"]) for (const m of state[k].filter(m => m.who === p.id)) state[k].splice(state[k].indexOf(m), 1); }
    /* Lights of their own: the five candles in the wax man's head, and the row of candles before they go out. */
    function lights(level) {
      const o = []; for (const m of state.wax) if (m.level === level && m.phase !== "melt") o.push({ x: m.x, y: m.y, r: 1.5, i: .38, c: 2, s: .41 });
      for (const c of state.candles) if (c.level === level && now() < c.out) o.push({ x: c.x, y: c.y, r: 1.3, i: .3, c: 2, s: (c.x * 3.1) % 1 }); return o;
    }
    /* The visitors that touch the ground for somebody walking: wax a man melted into, and the swallower's patch. */
    return { MOBS, state, tick, scared, free, enter, landed, lights, after, can, clock, visit: (p, v) => v === "thing" ? w.place(p) : v === "buried" ? buried(p) : v === "swallower" ? swallower(p) : v === "wax" ? wax(p) : false, smallThing, doSmall: (k, p) => doSmall(k, p, w.levels[p.level], p.look) };
  }
  return { create, MOBS, VISITORS, SMALL };
});
