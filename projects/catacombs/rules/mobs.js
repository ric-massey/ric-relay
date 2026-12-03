/* Sound note, 2026-12-01: the historical "sound, left out" notes below describe
   the initial creature-only batches. Current playback is in sound-scene.js,
   reading this state without modifying the rules or multiplayer fingerprints.
   Sound-only encounters not represented here remain future work.
   Who is down there, besides you: batch 1 of the cast in docs/mockups/catacombs/characters.html ("Who is down there",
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
    wax: { step: 6, walk: 1.2, melt: 12, meltAt: 5, strike: 1.4, seal: 300, life: 240, drops: .7 },
    /* Batch 2: the second floor's residents. The Seven (45), the wall dead (15), the man reading (13) and the Mare (47). */
    seven: { top: 5.4, ramp: 4, light: 17, hear: { run: 20, walk: 11, careful: 5 }, relax: 5, fold: 120, corner: .9, fast: 3.5 },
    walls: { wake: 2, walkRate: .25, forget: 10, speed: 2.0, rest: 3.5, home: 60, down: 4 },
    reader: { room: 2.6, look: 1.2, mare: .6, back: 2 * 3600, haunt: [30 * 60, 60 * 60], pieces: [5, 10], show: 1.4, run: 1.6 },
    /* Batch 3: the rest of the second floor that needs no words. */
    /* Ric, 2026-12-02: "the cataphiles dont move they stay in one spot. add in trading. sometimes they will trade a bone
       for a bat sometimes they ignore you sometimes they are in groups sometimes they attack you. sometimes they have
       nothing." `come` s between arrivals on average; `group` the odds of one, two or three together; `mood` the odds
       for a group (on the first floor nothing hurts you, so `rough` is read as `ignore` there); `deal` s an offer stands;
       a rough one comes at you from `sees` m, strikes every `rest` s (`blow` bare-handed, 0.6 of his weapon's harm if he
       has one: he means to hurt you, not to kill you), runs at `run` m/s but never faster than `slower` of the
       fastest you can run right now, so turning and running always gets you away, hurt or wading (Ric, 2026-12-02: he
       could not get away once he had been hit, because a hit slows you below 1.8), and gives up after `chase` s or at `lose` m, then leaves you be for `calm` s. `empty`
       is the share who carry nothing; `has` and `wants` are weights. All chosen, none measured. */
    cataphile: { n: 5, walk: 1.1, sit: [10, 35], point: 4, right: 2 / 3, flee: 3, home: 140, come: 15, group: [.55, .3, .15],
      mood: { trade: .5, ignore: .3, rough: .2 }, deal: 6, sees: 9, rest: 2, blow: .1, run: 1.8, slower: .85, chase: 30, lose: 15, calm: 90, empty: .3,
      has: { bat: 2, knife: .5, cells: 2, candle: 2, matches: 1.5, chalk: 1, kit: 1, bottle: .8, oil: .5, headlamp: .25 },
      wants: { bone: 3, skull: 1.2, can: 1, bottle: 1, cells: 1, candle: 1, matches: 1, chalk: .6, kit: .5 } },
    acolyte: { walk: .9, every: 6, burn: 20 * 60, hear: 2 / 3, listen: 30 },
    ankou: { walk: .8, cart: 1.3, turn: [8, 40], look: 3, sees: 10, wait: 10, chase: 2.2, kneel: [30, 60] },
    /* Batch 4: the deeper floors. The washerwoman (21), the hooded men (8), the priest (10) and his demon (46). */
    washer: { hear: { run: 25, walk: 15, careful: 5 }, swim: 1.6, look: 2, under: 3, hold: 5, drag: .45, mash: .25, free: 1 },
    /* Ric, 2026-12-02: "they needs single fire weapons they need to only popup when they get close and you should see them
       first before they see you if your looking their way ... needs to be a cooldown on the jumpscare for them". So: one
       aimed round, then `again` s working the bolt; a round hits at `hit` near, falling to `miss` at `far` m, and less
       often somebody running; they hear at shorter ranges and see a light at `light` m, and each carries a shaded lantern
       (in `lights`) that shows him from much further; their face comes up at most once in `face` s, and only within
       `close` m (or when they kill you). Was: hear 20/11/5, light 12, a shot every 2 s that always hit, the face whenever
       you had not seen one for 30 s. All chosen, but `harm`: a round does 75 of your 100 (Ric, 2026-12-02; it was the
       0.36 every blow did), and `rounds` is what is left in his rifle when he falls (TODO.md, 1). */
    hooded: { harm: .75, rounds: 4, pairs: 3, walk: 1, hear: { run: 12, walk: 7, careful: 3 }, light: 8, aim: 1.2, again: 3.5, hit: .85, miss: .3, far: 20, face: 300, close: 8, ritual: [20 * 60, 60 * 60], every: 60 * 60, chant: 10 * 60, room: 4, dead: 3600, cross: 180 },
    priest: { door: 4, rise: 2.5, loose: 30, speed: 2.4, rest: 1.2, again: 20 * 60 },
    /* Batch 5: the ones who come to you alone. The wisp (27), the Borrowed (34) and the red one (37) on a looser clock of
       their own, every 20 to 40 minutes, never in the five minutes either side of a real scare; and the one who hums (53),
       outside every clock, in many areas over the top of everybody else's. */
    uneasy: [20 * 60, 40 * 60], apart: 5 * 60,
    hums: { share: .3, notes: 3, friend: 12 },
    red: { take: [40, 80], hide: 30, things: 2, look: 4, behind: 4.5 },
    wisp: { show: [12, 16], close: 9, follow: 120, alone: 40, give: 60, life: 600 },
    borrowed: { life: [20 * 60, 30 * 60], back: 6, prank: [90, 200] },
    /* Batch 6: the Choir (16), La Voisin (11), the White Lady (20); the cross and the totem are in core.js. */
    choir: { past: 2.2, turn: 1.5, pray: 4, black: 2, red: 5, black2: 4, reset: 3 },
    voisin: { walk: .6, reach: 5, speak: 2, tell: 10, green: [10, 15], blood: 10, dies: 10, streak: 3, forget: 3600, pass: 25 },
    lady: { notice: 8, throw: 4, open: 3600, walk: 20, dance: 5 },
    /* The operator (48), after the batches (Ric, 2026-12-01: "build the operator. Don't worry about the sounds. Just make
       it so there is a place for the sounds"). */
    operator: { phones: 10, apart: 20, area: 55, ring: [30, 90], rings: 20, his: .45, walk: 1, chase: 2.2, sees: 14, wire: 70, drag: .5, every: 3, mash: .25, home: [150, 300], sit: 30 },
    near: 60   // where nobody is within this many metres, the residents are not stepped (the mockup's "Online")
  };
  const VISITORS = ["thing", "buried", "swallower", "wax"];
  const SMALL = ["farlight", "candles", "wetprints", "chalk", "breath", "myprints", "dip"];

  function create(w) {
    const R = w.RULES, rnd = w.rnd, now = w.now, events = w.events;
    // Where everybody lives and where in it they stand is the same in every game, as the ground is (Ric, 2026-12-02:
    // "Residents should claim the same spots each multiplayer game"): those draws take this in place of the game.
    const SEAT = 1859;
    const state = { operator: [], phones: [], choir: [], voisin: [], lady: [], reds: [], wisps: [], borrowed: [], washer: [], hooded: [], crosses: [], shots: [], priest: [], demon: [], buried: [], swallower: [], wax: [], drops: [], candles: [], breath: [], chalk: [], seven: [], bones: [], holes: [], dust: [], reader: [], pieces: [], mares: [], cataphiles: [], acolytes: [], niches: [], ankou: [] };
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

    /* ---- whose district is whose (the mockup's "Areas") ----
       Drawn when the world starts and kept, so people can learn it: one district each for the Seven and the man
       reading on the second floor, and every bone district on any floor below the first is the wall dead's. Later
       batches add their own residents the same way, without moving these. */
    /* Since 2026-12-02 each has a kind of place made for them (DIRECTION.md: "The residents get places made for them"):
       the Seven and La Voisin and the White Lady the raw ways (not the canyons: their bends are smooth, and the Seven
       must meet a hard corner to overshoot it), the man reading the cellars, the Ankou the galleries,
       and on the fourth floor the Choir and the priest a chapel each (`chapel`, which of the two). */
    const RES = { seven: { level: 1, ok: c => c.place === "raw" && c.kind !== "bones" }, reader: { level: 1, ok: c => c.place === "cellars" && c.kind !== "bones" },
      // batch 3: an acolyte walks a district in each part of the second floor; the Ankou the wide galleries of the old workings
      acolyte1: { level: 1, ok: c => c.set === "cata" && c.kind !== "bones" }, acolyte2: { level: 1, ok: c => c.set === "old" && c.kind !== "bones" }, ankou: { level: 1, ok: c => c.place === "galleries" && c.kind !== "bones" },
      // batch 4: the washerwoman in two districts of the flooded part, the hooded men in one of the bunkers, the priest
      // in one chapel on the fourth floor
      washer1: { level: 2, ok: c => c.set !== "war" && c.kind !== "bones" }, washer2: { level: 2, ok: c => c.set !== "war" && c.kind !== "bones" },
      hooded: { level: 2, ok: c => c.set === "war" && c.kind !== "bones" }, priest: { level: 3, chapel: 1 },
      // batch 6: the Choir's hall on the fourth floor, La Voisin's and the White Lady's narrow ways in the old workings
      choir: { level: 3, chapel: 0 }, operator: { level: 2, ok: c => c.set === "war" && c.kind !== "bones" }, voisin: { level: 1, ok: c => c.place === "raw" && c.kind !== "bones" }, lady: { level: 1, ok: c => c.place === "raw" && c.kind !== "bones" } };
    const owned = new Map(), seat = {}, claimed = {};
    const dkey = (L, c) => L + ":" + c.I + "," + c.J;
    function claim(L) {
      if (claimed[L]) return; claimed[L] = true; const b = w.box(L), seen = new Map();
      // a district is warped by noise round its centre, so each is kept with points that really are in it
      for (let x = b[0]; x < b[2]; x += 9) for (let y = b[1]; y < b[3]; y += 9) { const c = w.district(L, x, y); if (!c) continue; const k = dkey(L, c); if (!seen.has(k)) seen.set(k, { c, at: [] }); seen.get(k).at.push([x, y]); }
      const all = [...seen.values()].sort((a, b) => a.c.I - b.c.I || a.c.J - b.c.J).map(o => Object.assign(Object.create(o.c), { at: o.at }));
      const Q = w.levels[L].Q, chapels = Q && Q.features ? Q.features().filter(f => f.kind === "chapel") : [];
      for (const name in RES) { if (RES[name].level !== L) continue;
        // a chapel's resident has the district the chapel is in, and keeps to the chapel itself
        if (RES[name].chapel != null) { const f = chapels[RES[name].chapel]; if (!f) continue; const d = w.district(L, f.x, f.y), c = Object.assign(Object.create(d), { at: [[f.x, f.y], [f.x + Math.cos(f.a) * 6, f.y + Math.sin(f.a) * 6], [f.x - Math.cos(f.a) * 6, f.y - Math.sin(f.a) * 6]] });
          owned.set(dkey(L, d), name); seat[name] = { level: L, c, key: dkey(L, d), x: f.x, y: f.y, chapel: true }; continue; }
        // anywhere on the floor (it was within 300 m of the middle, so nobody ever met one: DIRECTION.md)
        // and not a sliver: since 2026-12-02 districts there are smaller, and an edge of one may hold no tunnel at all
        const can = all.filter(c => RES[name].ok(c) && !owned.has(dkey(L, c)) && c.at.length >= 6);
        if (!can.length) continue; // (the game goes in h32's second place: in its third, one game's draw and the next's came out nearly alike)
        const c = can[Math.floor(w.h32(L, name.length * 31 + SEAT * 7919, 900) * can.length)]; owned.set(dkey(L, c), name);
        // seated where the ground is the district's own kind (a district's edges can lie in the floor's other part)
        const good = c.at.filter(([x, y]) => Q.setAt(x, y) === c.set), mid = (good.length ? good : c.at)[(good.length ? good : c.at).length >> 1]; seat[name] = { level: L, c, key: dkey(L, c), x: mid[0], y: mid[1] }; }
      if (L === 1) copies(L, all, Q);
    }
    /* The second floor is mostly lived in (Ric, 2026-12-02: "the empty ground should be mostly full with like maybe 20%
       nothing", and "Copies of everyone"; you do not always meet who lives somewhere, so lived-in ground is not crowded).
       Past the one of each above, nearly every district is given to one of them as well, a copy with a seat of its own
       ("seven~3"), picked from those its kind of place suits: the Seven and the two women where the ways are tight and
       turn hard, the man reading where there are rooms, the Ankou where it is wide, an acolyte anywhere in his part.
       About a district in four is left to nobody (and the wrong part always is); the hum is in some of those. */
    const SUITS = { seven: ["raw", "hagues", "joints", "braids", "lattice"], voisin: ["raw", "hagues", "joints", "canyons", "lattice"], lady: ["raw", "hagues", "joints", "canyons", "braids"],
      reader: ["cellars", "clumps", "lattice"], ankou: ["galleries", "tubes"] }, EMPTY = .27;
    function copies(L, all, Q) {
      const n = {}; for (const c of all) { const k = dkey(L, c); if (owned.has(k) || c.kind === "bones" || c.place === "wrong" || c.at.length < 3 || w.h32(c.I + 77, c.J + 91, SEAT + 1) < EMPTY) continue;
        const can = Object.keys(SUITS).filter(b => SUITS[b].includes(c.place)); can.push(c.set === "old" ? "acolyte2" : "acolyte1");
        const b = can[Math.floor(w.h32(c.I + 13, c.J + 17, SEAT + 2) * can.length)], id = b + "~" + (n[b] = (n[b] || 0) + 1); owned.set(k, id);
        const good = c.at.filter(([x, y]) => Q.setAt(x, y) === c.set), at = good.length ? good : c.at, mid = at[at.length >> 1]; seat[id] = { level: L, c, key: k, x: mid[0], y: mid[1] }; }
    }
    /* Each of them and their copies: the seats whose name is theirs. */
    const seatsOf = base => Object.keys(seat).filter(k => k === base || k.startsWith(base + "~"));
    const kindOf = id => id.split("~")[0];
    function ownerAt(L, x, y) { if (L < 1) return null; const c = w.district(L, x, y); if (!c) return null; if (c.kind === "bones") return "walldead"; claim(L); const o = owned.get(dkey(L, c)); return o ? kindOf(o) : null; }
    const sameDistrict = (L, x, y, key) => { const c = w.district(L, x, y); return !!c && dkey(L, c) === key; };
    /* A spot in a district: open by `lo` to `hi` metres, off the surveyed sheet, the best of a few tries. */
    function spotIn(L, key, c, lo, hi, salt) {
      const l = w.levels[L]; let best = null;
      for (let n = 0; n < 1500; n++) { const o = c.at[Math.floor(w.h32(n, salt + 3, SEAT + 29) * c.at.length)], a = w.h32(n, salt, SEAT + 31) * 6.283, d = Math.sqrt(w.h32(salt, n, SEAT + 37)) * 9, x = o[0] + Math.cos(a) * d, y = o[1] + Math.sin(a) * d, f = l.dist(x, y);
        if (f < lo || f > hi || l.known(x, y) || (key && !sameDistrict(L, x, y, key))) continue; if (!best || (hi > 5 ? f > best.f : true)) best = { x, y, f }; if (hi < 5 && best) break; }
      return best;
    }
    const nearAny = (L, x, y, r) => w.players.some(q => !q.out && !q.dead && q.level === L && Math.hypot(q.x - x, q.y - y) < r);
    const noise = q => q.speed > 2 ? "run" : q.speed > .9 ? "walk" : q.speed > .25 ? "careful" : null;

    /* ---- the Seven (45): a black dot the size of a football in tight tunnels. Touch him and he comes, through anything,
       at twice your running pace, but he carries his weight: 4 m to get up to speed, and at full speed he cannot take a
       corner. He goes at a light he can see from 17 m, else by sound. A hit and he lies relaxed five seconds. Two
       minutes without finding anybody and he folds up where he is. ---- */
    function tickSeven(dt) { for (const id of seatsOf("seven")) sevenOne(dt, id); }
    function sevenOne(dt, id) {
      const S = MOBS.seven, own = seat[id]; if (!own) return; let m = state.seven.find(o => (o.id || "seven") === id);
      if (!m) { if (!nearAny(own.level, own.x, own.y, 140)) return; const at = spotIn(own.level, own.key, own.c, .3, .72, 45); if (!at) { seat[id] = null; return; }
        m = { id, level: own.level, x: at.x, y: at.y, phase: "dot", v: 0, dir: 0, t: 0, lost: 0, path: [], think: 0, gait: 0, left: 0, lit: {} }; state.seven.push(m); }
      if (!nearAny(m.level, m.x, m.y, MOBS.near)) return; m.t += dt; const l = w.levels[m.level];
      if (m.phase === "dot") { for (const q of w.players) if (q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < R.body + .13) { Object.assign(m, { phase: "chase", v: 0, t: 0, lost: 0, path: [] }); scared(q); events.push({ type: "unfolds", who: q.id }); } return; }
      if (m.phase === "relax") { if (m.t > S.relax) Object.assign(m, { phase: "chase", t: 0, v: 0 }); return; }
      // what he goes for: a light he can see, else the loudest he can hear
      let tgt = null, best = 1e9;
      for (const q of w.players) { if (q.level !== m.level || q.out || q.dead) continue; const d = Math.hypot(q.x - m.x, q.y - m.y), lit = w.power(q) > 0 && w.lifted(q) > .5 && d < S.light && w.open(m.level, m.x, m.y, q.x, q.y), n = noise(q), heard = n && d < S.hear[n];
        if (w.shone(q, m.x, m.y) > .05) m.lit[q.id] = w.now(); if ((lit || heard) && d < best) { best = d; tgt = q; } }
      if (tgt) { m.lost = 0; m.tx = tgt.x; m.ty = tgt.y; } else { m.lost += dt; if (m.lost > S.fold) { Object.assign(m, { phase: "dot", v: 0 }); return; } }
      if (m.tx == null) return;
      if (m.phase === "miss") { const s = m.v * dt, q = w.settle(l, m.x + Math.cos(m.dir) * s, m.y + Math.sin(m.dir) * s, .12); m.v = Math.max(0, m.v - 7 * dt); m.left -= s; if (q && s > 0) { [m.x, m.y] = q; m.gait += s; } if (m.left <= 0 || m.v < .3 || !q) Object.assign(m, { phase: "chase", v: 0 }); return; }
      m.think -= dt; if (m.think <= 0) { m.think = .3; m.path = w.route(l, m.x, m.y, m.tx, m.ty, false, .12); }
      let g = m.path[0]; while (g && Math.hypot(g[0] - m.x, g[1] - m.y) < .3) { m.path.shift(); g = m.path[0]; }
      if (g) { // the way ahead turns hard at speed: he goes on past the opening
        const k = m.path[Math.min(3, m.path.length - 1)], want = Math.atan2(k[1] - m.y, k[0] - m.x), turn = Math.abs(Math.atan2(Math.sin(want - m.dir), Math.cos(want - m.dir)));
        if (m.v > S.fast && turn > S.corner) { const r = l.ray(m.x, m.y, m.dir, 3.2); Object.assign(m, { phase: "miss", left: Math.max(.3, Math.min(2 + w.h32(m.x * 9 | 0, m.y * 9 | 0, 5), r - .25)) }); return; }
        m.dir = Math.atan2(g[1] - m.y, g[0] - m.x); m.v = Math.min(S.top, m.v + S.top * S.top / (2 * S.ramp) * dt); const L = Math.hypot(g[0] - m.x, g[1] - m.y), s = Math.min(L, m.v * dt), q = w.settle(l, m.x + Math.cos(m.dir) * s, m.y + Math.sin(m.dir) * s, .12); if (q) { m.gait += Math.hypot(q[0] - m.x, q[1] - m.y); [m.x, m.y] = q; }
      } else m.v = 0;
      for (const q of w.players) if (q.level === m.level && !q.out && !q.dead && !q.climb && Math.hypot(q.x - m.x, q.y - m.y) < .6) {
        w.hurt(q, R.blow, Math.atan2(q.y - m.y, q.x - m.x)); scared(q); if (q.dead || w.now() - (m.lit[q.id] || -1e9) > 30) closeup(q, 45); Object.assign(m, { phase: "relax", t: 0, v: 0 }); break; }
    }

    /* ---- the wall dead (15): the walls of a bone district. Two seconds of running with a shoulder against them, all told
       in one district (walking a quarter as fast, careful not at all; ten seconds of touching nothing and it is
       forgotten), and they come out: dust at one second, the skulls rattling at one and a half. They go for the nearest
       and stop at the district's edge; a blow each, three kill. A swing knocks one down. When nobody has moved fast in
       there for a minute they walk back and climb in. ---- */
    const touch = new Map();
    function tickWalls(dt) {
      const W = MOBS.walls;
      for (const p of w.players) {
        if (p.out || p.dead || p.level < 1 || ownerAt(p.level, p.x, p.y) !== "walldead") continue; const l = w.levels[p.level], c = w.district(p.level, p.x, p.y), key = dkey(p.level, c);
        const a = touch.get(key) || { amount: 0, last: -1e9, fast: w.now() }; touch.set(key, a); const n = p.hit > 0 ? null : noise(p); if (n === "run") a.fast = w.now();   // knocked back is not running
        const against = l.dist(p.x, p.y) < R.body + .07, rate = against ? (n === "run" ? 1 : n === "walk" ? W.walkRate : 0) : 0;
        if (rate) { a.amount += rate * dt; a.last = w.now(); if (a.amount > 1 && w.rnd() < dt * 12) state.dust.push({ level: p.level, x: p.x + (w.rnd() - .5) * .6, y: p.y + (w.rnd() - .5) * .6, t: w.now(), rattle: a.amount > 1.5 }); }
        if (w.now() - a.last > W.forget) a.amount = 0;
        if (a.amount >= W.wake && !state.bones.some(b => b.key === key)) { a.amount = 0; wake(p, key); }
      }
      for (let i = state.dust.length; i--;) if (w.now() - state.dust[i].t > 1.5) state.dust.splice(i, 1);
      for (const b of state.bones.slice()) tickBone(b, dt);
    }
    function wake(p, key) {
      const l = w.levels[p.level], n = 3 + Math.floor(w.rnd() * 2); let made = 0;
      for (let k = 0; k < 24 && made < n; k++) { const a = p.body + Math.PI + (k / 24 - .5) * 5.5, d = l.ray(p.x, p.y, a, 6); if (d > 5.9 || d < .55) continue;
        const hx = p.x + Math.cos(a) * d, hy = p.y + Math.sin(a) * d, x = p.x + Math.cos(a) * (d - .3), y = p.y + Math.sin(a) * (d - .3); if (state.bones.some(b => Math.hypot(b.hx - hx, b.hy - hy) < .8)) continue;
        state.bones.push({ level: p.level, key, x, y, hx, hy, dir: a + Math.PI, phase: "out", t: 0, rest: 0, path: [], think: 0, gait: 0, s: w.rnd() }); state.holes.push({ level: p.level, x: hx, y: hy, t: w.now() }); made++; }
      if (made) { scared(p); closeup(p, 15); events.push({ type: "walls", who: p.id }); }
    }
    function tickBone(b, dt) {
      const W = MOBS.walls, l = w.levels[b.level], a = touch.get(b.key); b.t += dt; b.rest = Math.max(0, b.rest - dt);
      if (b.phase === "out") { if (b.t > 1) Object.assign(b, { phase: "walk", t: 0 }); return; }
      if (b.phase === "down") { if (b.t > W.down) Object.assign(b, { phase: "walk", t: 0 }); return; }
      if (b.phase !== "back" && a && w.now() - a.fast > W.home) Object.assign(b, { phase: "back", path: [] });
      let tgt = null, bd = 1e9; if (b.phase === "walk") for (const q of w.players) { if (q.level !== b.level || q.out || q.dead || !sameDistrict(q.level, q.x, q.y, b.key)) continue; const d = Math.hypot(q.x - b.x, q.y - b.y); if (d < bd) { bd = d; tgt = q; } }
      const gx = b.phase === "back" ? b.hx : tgt ? tgt.x : null, gy = b.phase === "back" ? b.hy : tgt ? tgt.y : null; if (gx == null) return;
      if (b.phase === "back" && Math.hypot(b.x - b.hx, b.y - b.hy) < .75) { state.bones.splice(state.bones.indexOf(b), 1); const h = state.holes.find(o => o.x === b.hx && o.y === b.hy); if (h) state.holes.splice(state.holes.indexOf(h), 1); return; }
      b.think -= dt; if (b.think <= 0) { b.think = .4; b.path = w.route(l, b.x, b.y, gx, gy, false); }
      let g = b.path[0]; while (g && Math.hypot(g[0] - b.x, g[1] - b.y) < .3) { b.path.shift(); g = b.path[0]; }
      if (g) { const L = Math.hypot(g[0] - b.x, g[1] - b.y), s = Math.min(L, W.speed * dt), q = w.settle(l, b.x + (g[0] - b.x) / L * s, b.y + (g[1] - b.y) / L * s, .2); if (q) { b.gait += Math.hypot(q[0] - b.x, q[1] - b.y); b.dir = Math.atan2(g[1] - b.y, g[0] - b.x); [b.x, b.y] = q; } }
      if (tgt && bd < .6 && !b.rest && !tgt.climb) { w.hurt(tgt, R.blow, Math.atan2(tgt.y - b.y, tgt.x - b.x)); b.rest = W.rest; scared(tgt); }
    }
    /* A swing that lands on one knocks it down for a few seconds. `inArc` is core.js's test for the swing. */
    function struck(p, inArc) { const hit = []; for (const b of state.bones) if (b.level === p.level && b.phase !== "down" && inArc(b.x, b.y, .25)) { Object.assign(b, { phase: "down", t: 0 }); hit.push("bones"); }
      // a cataphile runs, loudly; an acolyte dies, and there is one candle on him; he is replaced in an hour
      for (const m of state.cataphiles) if (m.level === p.level && m.phase !== "flee" && inArc(m.x, m.y, .25)) { Object.assign(m, { phase: "flee", t: 0, from: p.id }); hit.push("cataphile"); }
      for (const m of state.acolytes.slice()) if (m.level === p.level && inArc(m.x, m.y, .25)) { state.acolytes.splice(state.acolytes.indexOf(m), 1); if (seat[m.name]) seat[m.name].dead = w.now() + 3600; w.drop1(p.level, m.x, m.y, "candle", { left: .5, lit: false }); hit.push("acolyte"); }
      // a hooded man hit goes down dead for an hour; the demon turns on whoever hit it
      // and the first time each is killed, his rifle is left where he fell with 4 rounds in it (Ric, 2026-12-02: "if you kill a
      // hooded guy you should be able to take his weapon"; "killing a hooded guy is also suppose to be huge"). Once each, or
      // six men coming back every hour would make guns common.
      for (const m of state.hooded) if (!m.dead && m.level === p.level && inArc(m.x, m.y, .25)) { m.dead = w.now() + MOBS.hooded.dead; hit.push("hooded"); if (!m.gave) { m.gave = true; w.drop1(m.level, m.x, m.y, "rifle", { loaded: MOBS.hooded.rounds }); events.push({ type: "hoodedgun", who: p.id }); } }
      for (const d of state.demon) if (d.level === p.level && d.phase === "loose" && inArc(d.x, d.y, .4)) { d.prey = p.id; hit.push("demon"); }
      // the Borrowed: try to kill him and he is not there
      for (const m of state.borrowed.slice()) if (m.who === p.id && inArc(m.x, m.y, .25)) { state.borrowed.splice(state.borrowed.indexOf(m), 1); hit.push("nothing"); }
      return hit; }

    /* ---- the man reading (13) and the Mare (47) ----
       He reads in a chalk circle with five candles, in a room in his district. Step into the room and he looks up, has
       time to shake his head, and the Mare comes from nowhere, kills him and is gone; it does not touch you. Then for
       half an hour to an hour, for whoever was in the room, pieces of it at the very edge of the light: three fingers,
       the edge of the skull, hair, an arm, never twice the same way and further apart as it goes on. At the end it runs
       at you from behind (the sprinting footsteps are sound, so left out), and is gone. He is back two hours later in
       another room. Only those who saw him die see any of it. ---- */
    function tickReader(dt) { for (const id of seatsOf("reader")) readerOne(dt, id); }
    function readerOne(dt, id) {
      const R2 = MOBS.reader, own = seat[id]; if (!own) return; let m = state.reader.find(o => (o.id || "reader") === id);
      if (!m) { if (!nearAny(own.level, own.x, own.y, 140)) return; const at = spotIn(own.level, own.key, own.c, 1.8, 9, 13 + (SEAT % 97)); if (!at) { seat[id] = null; return; }
        m = { id, level: own.level, x: at.x, y: at.y, phase: "reading", t: 0, back: 0, dir: w.rnd() * 6.283, turn: 0 }; state.reader.push(m); }
      m.t += dt;
      if (m.phase === "dead") { if (w.now() > m.back) state.reader.splice(state.reader.indexOf(m), 1); return; }
      if (m.phase === "reading") { for (const q of w.players) if (q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < R2.room && w.open(m.level, m.x, m.y, q.x, q.y)) { Object.assign(m, { phase: "looks", t: 0, dir: Math.atan2(q.y - m.y, q.x - m.x) }); break; } return; }
      if (m.phase === "looks") { m.turn = Math.sin(m.t * 14) * .5; if (m.t > R2.look) { Object.assign(m, { phase: "mare", t: 0 }); state.mares.push({ level: m.level, x: m.x - Math.cos(m.dir) * .6, y: m.y - Math.sin(m.dir) * .6, dir: m.dir, t: w.now(), kill: true }); } return; }
      if (m.phase === "mare" && m.t > R2.mare) {
        Object.assign(m, { phase: "dead", t: 0, back: w.now() + R2.back }); events.push({ type: "readerdies", level: m.level, x: m.x, y: m.y });
        for (const q of w.players) if (q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < 12 && w.open(m.level, m.x, m.y, q.x, q.y)) { haunt(q); scared(q); }
      }
    }
    /* Haunted: pieces of it, then the run at the end. Used by the spiritists' table too, when that comes. */
    function haunt(q) { const R2 = MOBS.reader, n = Math.round(span(R2.pieces)), until = w.now() + span(R2.haunt); q.mare = { until, left: n, next: w.now() + 40 + w.rnd() * 80, sides: [] }; }
    function tickHaunts(dt) {
      const R2 = MOBS.reader;
      for (const q of w.players) { const h = q.mare; if (!h || q.out || q.dead) continue;
        if (h.left > 0 && w.now() >= h.next && w.power(q) > 0 && w.lifted(q) > .5) {
          // at the very edge of the light, never twice from the same side; the gaps grow
          const side = [-1, 1].find(s => h.sides[h.sides.length - 1] !== s) || 1, a = q.look + side * R.beamEdge * (.8 + .2 * w.rnd()), d = Math.min(w.reachOf(q) - .2, w.levels[q.level].ray(q.x, q.y, a, 6) - .15);
          if (d > 1.2) { state.pieces.push({ who: q.id, level: q.level, x: q.x + Math.cos(a) * d, y: q.y + Math.sin(a) * d, a: a + Math.PI, kind: ["fingers", "skull", "hair", "arm"][Math.floor(w.rnd() * 4)], t: w.now() }); h.sides.push(side); h.left--; const gap = (h.until - w.now()) / (h.left + 1); h.next = w.now() + gap * (.7 + .6 * w.rnd()); events.push({ type: "piece", who: q.id }); }
          else h.next = w.now() + 5;
        }
        if (h.left <= 0 && w.now() >= Math.min(h.next, h.until) && !h.ran) { h.ran = true; const a = q.look + Math.PI, d = Math.min(8, w.levels[q.level].ray(q.x, q.y, a, 9) - .3); state.mares.push({ level: q.level, x: q.x + Math.cos(a) * d, y: q.y + Math.sin(a) * d, dir: a + Math.PI, t: w.now(), run: q.id, from: [q.x + Math.cos(a) * d, q.y + Math.sin(a) * d] }); }
      }
      for (let i = state.pieces.length; i--;) { const o = state.pieces[i], q = w.players[o.who]; if (w.now() - o.t > R2.show || !q || Math.hypot(q.x - o.x, q.y - o.y) < 2) state.pieces.splice(i, 1); }
      for (let i = state.mares.length; i--;) { const o = state.mares[i];
        if (o.run != null) { const q = w.players[o.run], u = Math.min(1, (w.now() - o.t) / R2.run); if (!q) { state.mares.splice(i, 1); continue; } o.x = o.from[0] + (q.x - o.from[0]) * u; o.y = o.from[1] + (q.y - o.from[1]) * u; o.dir = Math.atan2(q.y - o.y, q.x - o.x);
          if (u >= 1) { closeup(q, 47); q.mare = null; scared(q); events.push({ type: "mareran", who: q.id }); state.mares.splice(i, 1); } }
        else if (w.now() - o.t > MOBS.reader.mare + .2) state.mares.splice(i, 1); }
    }

    /* ---- walking about, for those who keep to a district: a reachable open spot near by, in it ---- */
    function wander(m, l, key, far = 12) {
      for (let n = 0; n < 12; n++) { const a = w.rnd() * 6.283, d = 4 + w.rnd() * far, x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d; if (l.dist(x, y) < .5 || l.known(x, y) || (key && !sameDistrict(m.level, x, y, key))) continue;
        const path = w.route(l, m.x, m.y, x, y, false); if (path.length > 3) { m.path = path; return true; } }
      return false;
    }
    function step(m, l, dt, v) { let g = m.path[0]; while (g && Math.hypot(g[0] - m.x, g[1] - m.y) < .25) { m.path.shift(); g = m.path[0]; } if (!g) return 0; const L = Math.hypot(g[0] - m.x, g[1] - m.y), s = Math.min(L, v * dt), q = w.settle(l, m.x + (g[0] - m.x) / L * s, m.y + (g[1] - m.y) / L * s, .2); if (!q) { m.path = []; return 0; } const went = Math.hypot(q[0] - m.x, q[1] - m.y); m.dir = Math.atan2(g[1] - m.y, g[0] - m.x); [m.x, m.y] = q; m.gait = (m.gait || 0) + went; return went; }

    /* ---- cataphiles (1): alive, on the first floor and in the lower quarry of the second. They come alone or two or
       three together, walk the tunnels (the surveyed sheet too), sit with candles and go home. Stand still by one,
       looking at him, and he points a whole arm toward the nearest way up, right about two times in three. Each group
       has a mood: some trade (E: what he would give and for what; E again and it changes hands), some ignore you, and on
       the second floor some are rough and come at you. Some carry nothing. Swing at one and he runs. Their talk is
       sound, so left out. Until 2026-12-02 they hardly moved: on the sheet they walked only straight lines a ray could
       see, on the second floor the route they asked for refused the surveyed ground they stood on, and one try at
       arriving every 20 s mostly landed in rock (measured: one in three minutes on the first floor, none on the second). */
    const pickW = T => { let all = 0; for (const k in T) all += T[k]; let t = w.rnd() * all; for (const k in T) { t -= T[k]; if (t < 0) return k; } return null; };
    function cataphile(L, x, y, a, mood, lead) {
      const K = MOBS.cataphile, has = [];
      if (w.rnd() >= K.empty) { const n = w.rnd() < .35 ? 2 : 1; for (let k = 0; k < n; k++) { const t = pickW(K.has); if (!has.includes(t)) has.push(t); } }
      let wants = pickW(K.wants); if (has.includes(wants)) wants = "bone";
      const m = { id: "c" + Math.floor(w.rnd() * 1e9), level: L, x, y, dir: a, phase: "walk", t: 0, path: [], gait: 0, s: w.rnd(), sit: 0, coat: Math.floor(w.rnd() * 4), next: 0,
        mood, lead, has, wants, arm: has.find(t => w.RULES.arms[t]) || null, swing: 0, rest: 0, calm: 0, offer: null, go: 0, at: null, watched: 0, pointed: 0 };
      state.cataphiles.push(m); return m;
    }
    function tickCataphiles(dt) {
      const K = MOBS.cataphile, now = w.now();
      for (const L of [0, 1]) { const here = w.players.filter(q => q.level === L && !q.out && !q.dead); if (!here.length) continue; const l = w.levels[L];
        // now and then a few more, out of sight, somewhere they could have come from
        if (state.cataphiles.filter(m => m.level === L).length < K.n && w.rnd() < dt / K.come) { const q = here[Math.floor(w.rnd() * here.length)];
          for (let n = 0; n < 30; n++) { const a = w.rnd() * 6.283, d = 25 + w.rnd() * 35, x = q.x + Math.cos(a) * d, y = q.y + Math.sin(a) * d;
            if (l.dist(x, y) < .6 || (L > 0 && concrete(L, x, y)) || here.some(o => Math.hypot(o.x - x, o.y - y) < 25 || w.open(L, o.x, o.y, x, y))) continue;
            const g = w.rnd(), size = g < K.group[0] ? 1 : g < K.group[0] + K.group[1] ? 2 : 3; let mood = pickW(K.mood); if (mood === "rough" && L === 0) mood = "ignore";
            const head = cataphile(L, x, y, a, mood, null);
            for (let k = 1; k < size; k++) { const b = a + (w.rnd() - .5) * 3, at = w.settle(l, x - Math.cos(b) * (.8 + k * .4), y - Math.sin(b) * (.8 + k * .4), .22); if (at) cataphile(L, at[0], at[1], a, mood, head.id); }
            break; } }
      }
      for (const m of state.cataphiles.slice()) { const l = w.levels[m.level]; m.t += dt; m.rest = Math.max(0, m.rest - dt); m.swing = Math.max(0, m.swing - dt);
        if (!nearAny(m.level, m.x, m.y, K.home)) { state.cataphiles.splice(state.cataphiles.indexOf(m), 1); continue; }   // gone home
        if (m.phase === "flee") { const q = w.players.find(o => o.id === m.from); if (q) { const a = Math.atan2(m.y - q.y, m.x - q.x), r = l.ray(m.x, m.y, a, 1), s = Math.min(r - .3, K.flee * dt); if (s > 0) { m.x += Math.cos(a) * s; m.y += Math.sin(a) * s; m.dir = a; m.gait += s; } } if (m.t > 6) state.cataphiles.splice(state.cataphiles.indexOf(m), 1); continue; }
        if (m.phase === "chase") { chase(m, l, dt); continue; }
        if (m.phase === "point") { if (m.t > K.point) Object.assign(m, { phase: "walk", t: 0, point: null }); continue; }
        if (m.phase === "talk") { const q = m.offer && w.players.find(o => o.id === m.offer.who); if (q) m.dir = Math.atan2(q.y - m.y, q.x - m.x); if (!m.offer || now > m.offer.until) Object.assign(m, { phase: "walk", t: 0, offer: null }); continue; }
        // a rough one who sees somebody near comes for him, and whoever he is with comes too
        if (m.mood === "rough" && now > m.calm) { const q = w.players.find(o => o.level === m.level && !o.out && !o.dead && !o.climb && Math.hypot(o.x - m.x, o.y - m.y) < K.sees && w.sees(m.x, m.y, o));
          if (q) { for (const o of group(m)) if (o.phase !== "flee") Object.assign(o, { phase: "chase", t: 0, at: q.id, path: [], go: 0 }); events.push({ type: "cataangry", who: q.id }); continue; } }
        // somebody stopped by him and looking at him: he points the way up, once while they stay (not the rough ones)
        const q = m.mood !== "rough" && w.players.find(o => o.level === m.level && !o.out && !o.dead && o.speed < .2 && Math.hypot(o.x - m.x, o.y - m.y) < 2.5 && w.sees(m.x, m.y, o));
        if (q) { m.watched += dt; if (m.watched > 1 && !m.pointed) { const up = w.wayUp(m.level, m.x, m.y), a = up && w.rnd() < K.right ? Math.atan2(up[1] - m.y, up[0] - m.x) : w.rnd() * 6.283; Object.assign(m, { phase: "point", t: 0, point: a, dir: a, watched: 0, pointed: 1 }); events.push({ type: "points", who: q.id, a }); continue; } } else { m.watched = 0; m.pointed = 0; }
        // one who came with somebody keeps by him: walks up behind when left, waits (or sits) when close
        const head = m.lead && state.cataphiles.find(o => o.id === m.lead && o.level === m.level && o.phase !== "flee");
        if (m.lead && !head) m.lead = null;
        if (head) { const d = Math.hypot(head.x - m.x, head.y - m.y);
          if (d > 2.2) { if (!m.path.length || now > m.go) { m.go = now + 1; m.path = w.route(l, m.x, m.y, head.x, head.y, false, .24, true); } if (m.phase !== "walk") Object.assign(m, { phase: "walk", t: 0 }); step(m, l, dt, K.walk * 1.2); }
          else { m.path = []; const sit = head.phase === "sit"; if (m.phase !== (sit ? "sit" : "wait")) Object.assign(m, { phase: sit ? "sit" : "wait", t: 0, sit: 1e9 }); if (!sit) m.dir = head.dir; }
          continue; }
        if (m.phase === "sit") { if (m.t > m.sit) Object.assign(m, { phase: "walk", t: 0 }); continue; }
        if (m.phase === "wait") Object.assign(m, { phase: "walk", t: 0 });
        if (!m.path.length) { if (m.t > 8 && w.rnd() < .3) { Object.assign(m, { phase: "sit", t: 0, sit: span(K.sit) }); continue; } roam(m, l); }
        step(m, l, dt, K.walk);
      }
    }
    const group = m => { const h = m.lead || m.id; return state.cataphiles.filter(o => o.id === h || o.lead === h); };
    /* Walking about: on down the way he was going, as a rule, to somewhere he can get to a few metres to a dozen off. */
    function roam(m, l) {
      for (let n = 0; n < 12; n++) { const a = m.dir + (w.rnd() - .5) * (n < 6 ? 2.4 : 6.283), d = 5 + w.rnd() * 9, x = m.x + Math.cos(a) * d, y = m.y + Math.sin(a) * d; if (l.dist(x, y) < .5) continue;
        const path = w.route(l, m.x, m.y, x, y, false, .24, true); if (path.length > 6) { m.path = path; return true; } }
      return false;
    }
    /* A rough one after somebody: closes, strikes when near, gives up when it has gone on too long or he has lost him.
       Hit him and he runs (in `strike`). */
    function chase(m, l, dt) {
      const K = MOBS.cataphile, now = w.now(), q = w.players.find(o => o.id === m.at), d = q ? Math.hypot(q.x - m.x, q.y - m.y) : Infinity;
      if (!q || q.level !== m.level || q.out || q.dead || m.t > K.chase || d > K.lose) { for (const o of group(m)) if (o.phase === "chase") Object.assign(o, { phase: "walk", t: 0, path: [], at: null, calm: now + K.calm }); return; }
      m.dir = Math.atan2(q.y - m.y, q.x - m.x);
      if (d < .85) { if (!m.rest && !q.climb) { const A = m.arm && w.RULES.arms[m.arm]; w.hurt(q, A ? A.harm * .6 : K.blow, Math.atan2(q.y - m.y, q.x - m.x)); m.rest = K.rest; m.swing = A ? A.wind + A.rest : 0; events.push({ type: "catahit", who: q.id }); } return; }
      if (!m.path.length || now > m.go) { m.go = now + .7; m.path = w.route(l, m.x, m.y, q.x, q.y, false, .24, true); }
      step(m, l, dt, Math.min(K.run, K.slower * w.topSpeed(q)));
    }
    /* E by a cataphile: what he says, and a second E while his offer stands takes it. */
    function bargain(p, m) {
      const K = MOBS.cataphile, now = w.now();
      if (m.mood !== "trade") { events.push({ type: "cataignore", who: p.id }); return "ignored"; }
      const give = m.has[0], want = m.wants, hasIt = !!want && p.bag.some(t => t.what === want && t.id !== p.use);
      if (!want) { events.push({ type: "catadone", who: p.id }); return "nothing"; }
      if (!give) { events.push({ type: "cataempty", who: p.id }); return "nothing"; }
      if (m.offer && m.offer.who === p.id && now <= m.offer.until && hasIt) {
        if (!w.trade(p, want, give)) { events.push({ type: "full", who: p.id }); return "full"; }
        m.has.shift(); m.wants = null; m.arm = m.has.find(t => w.RULES.arms[t]) || null; Object.assign(m, { offer: null, phase: "walk", t: 0 });
        events.push({ type: "traded", who: p.id, gave: want, got: give }); return "traded"; }
      Object.assign(m, { phase: "talk", t: 0, path: [], offer: { who: p.id, until: now + K.deal } });
      events.push({ type: "cataoffer", who: p.id, give, want, can: hasIt }); return "offer";
    }
    /* The cataphile E would speak to: the nearest within 2.5 m who can see him, not running and not after him. */
    function cataBy(p) { let b = null, bd = 2.5; for (const m of state.cataphiles) { if (m.level !== p.level || m.phase === "flee" || m.phase === "chase") continue; const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < bd && w.sees(m.x, m.y, p)) { bd = d; b = m; } } return b; }

    /* ---- the acolyte (14): brown habit, the hood a hole, a tray of candles. Walks a long round of his district lighting
       candles in the niches, each burning twenty minutes, so the trail says how long ago he passed. Hears at two thirds
       of the usual distances, and his eyes are bandaged: a light means nothing. Heard once, he pinches out the candle
       and listens half a minute; heard again, he screams, and what is down there knows where you are (the scream is a
       sound, left out; what it does is not: the thing comes). Kill one and there is one candle on him. ---- */
    function tickAcolytes(dt) {
      const A = MOBS.acolyte, H = MOBS.seven.hear;
      for (const name of [...seatsOf("acolyte1"), ...seatsOf("acolyte2")]) { const own = seat[name]; if (!own) continue; let m = state.acolytes.find(o => o.name === name);
        if (!m) { if (!nearAny(own.level, own.x, own.y, 160) || (own.dead && w.now() < own.dead)) continue; const at = spotIn(own.level, own.key, own.c, .6, 9, 14 + name.length); if (!at) { seat[name] = null; continue; }
          m = { name, level: own.level, key: own.key, x: at.x, y: at.y, dir: 0, phase: "round", t: 0, path: [], gait: 0, lit: 0 }; state.acolytes.push(m); }
        if (!nearAny(m.level, m.x, m.y, MOBS.near)) continue; const l = w.levels[m.level]; m.t += dt;
        let heard = null; for (const q of w.players) { if (q.level !== m.level || q.out || q.dead) continue; const n = noise(q); if (n && Math.hypot(q.x - m.x, q.y - m.y) < H[n] * A.hear) heard = q; }
        if (m.phase === "round") {
          if (heard) { Object.assign(m, { phase: "listen", t: 0, by: heard.id }); const c = state.niches.filter(o => o.level === m.level && !o.out).sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0]; if (c && Math.hypot(c.x - m.x, c.y - m.y) < 2) c.out = w.now(); continue; }
          if (!m.path.length) wander(m, l, m.key, 14); m.lit += step(m, l, dt, A.walk);
          if (m.lit > A.every) { m.lit = 0; let best = null; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, d = l.ray(m.x, m.y, a, 1.3); if (d < 1.25 && (!best || d < best.d)) best = { a, d }; } if (best) { state.niches.push({ level: m.level, x: m.x + Math.cos(best.a) * (best.d - .08), y: m.y + Math.sin(best.a) * (best.d - .08), t: w.now(), out: 0 }); if (state.niches.length > 300) state.niches.shift(); } }
        } else if (m.phase === "listen") {
          if (heard && m.t > 1) { Object.assign(m, { phase: "round", t: 0 }); events.push({ type: "scream", level: m.level, x: m.x, y: m.y }); if (w.thing.mode === "gone") w.place(heard); continue; }
          if (m.t > A.listen) Object.assign(m, { phase: "round", t: 0 });
        }
      }
      for (let i = state.niches.length; i--;) if (w.now() - state.niches[i].t > A.burn + 600) state.niches.splice(i, 1);
    }

    /* ---- the Ankou (22): very tall, black rags, a hat so wide it is most of him from above, a scythe with the blade the
       wrong way round, and a two-wheeled cart with the dead on it in their own coats. He walks the wide galleries of the
       old workings, kneels at the dead and lays them on. Behind the cart he knows nothing until he turns round, 8 to 40
       seconds apart; he stops half a second before (the creak stopping is sound; the stopping is not). Rob the cart from
       behind (E: it is searched like anything else). Seen stealing: his face, and he comes after you, no faster than
       you and never out of his galleries, and he knows you now: if he ever sees you again he kills you, one cut. Stand
       in his way and he waits ten seconds for you to move. ---- */
    function tickAnkou(dt) { for (const id of seatsOf("ankou")) ankouOne(dt, id); }
    function ankouOne(dt, id) {
      const K = MOBS.ankou, own = seat[id]; if (!own) return; let m = state.ankou.find(o => (o.id || "ankou") === id);
      if (!m) { if (!nearAny(own.level, own.x, own.y, 160)) return; const at = spotIn(own.level, own.key, own.c, 1, 9, 22); if (!at) { seat[id] = null; return; }
        m = { id, level: own.level, key: own.key, x: at.x, y: at.y, dir: 0, cx: at.x, cy: at.y, phase: "walk", t: 0, path: [], gait: 0, turnAt: w.now() + span(K.turn), kneelAt: w.now() + span(K.kneel), wait: 0, knows: {} }; state.ankou.push(m); }
      if (!nearAny(m.level, m.x, m.y, MOBS.near)) return; const l = w.levels[m.level]; m.t += dt;
      const front = q => { const d = Math.hypot(q.x - m.x, q.y - m.y), off = Math.abs(Math.atan2(Math.sin(Math.atan2(q.y - m.y, q.x - m.x) - m.dir), Math.cos(Math.atan2(q.y - m.y, q.x - m.x) - m.dir))); return d < K.sees && off < 1.2 && w.open(m.level, m.x, m.y, q.x, q.y); };
      // caught, you have a moment while he brings the scythe round: "You can get away, he isn't faster than you"
      const cut = q => { if (w.now() < (m.grace || 0)) return; w.hurt(q, 1, Math.atan2(q.y - m.y, q.x - m.x)); events.push({ type: "cut", who: q.id }); };
      for (const q of w.players) { if (q.level !== m.level || q.out || q.dead) continue;
        if (front(q)) { if (m.knows[q.id]) { if (Math.hypot(q.x - m.x, q.y - m.y) < 1.6) cut(q); else { m.phase = "hunt"; m.prey = q.id; } }
          else if (q.into && q.into.id === (m.id || "ankou")) { m.knows[q.id] = true; closeup(q, 22); scared(q); w.leaveOff(q); Object.assign(m, { phase: "hunt", prey: q.id, t: 0, grace: w.now() + 1.6 }); events.push({ type: "caught", who: q.id }); } } }
      if (m.phase === "hunt") { const q = w.players[m.prey]; if (!q || q.dead || q.out || q.level !== m.level || !sameDistrict(m.level, q.x, q.y, m.key) || m.t > 40) { Object.assign(m, { phase: "walk", t: 0, path: [] }); }
        else { m.think = (m.think || 0) - dt; if (m.think <= 0) { m.think = .4; m.path = w.route(l, m.x, m.y, q.x, q.y, false); } step(m, l, dt, K.chase); if (Math.hypot(q.x - m.x, q.y - m.y) < 1.2) cut(q); } }
      else if (m.phase === "turned") { m.dir = m.face + Math.PI; if (m.t > K.look) Object.assign(m, { phase: "walk", t: 0, dir: m.face, turnAt: w.now() + span(K.turn) }); }
      else if (m.phase === "stop") { if (m.t > .5) Object.assign(m, { phase: "turned", t: 0, face: m.dir }); }
      else if (m.phase === "kneel") { if (m.t > 6) Object.assign(m, { phase: "walk", t: 0, kneelAt: w.now() + span(K.kneel) }); }
      else {
        if (w.now() > m.turnAt) { Object.assign(m, { phase: "stop", t: 0 }); }
        else if (w.now() > m.kneelAt) { Object.assign(m, { phase: "kneel", t: 0 }); }
        else { // somebody standing in his way: he waits ten seconds, then
          const blk = w.players.find(q => q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < 1.5 && front(q)); if (blk) { m.wait += dt; if (m.wait > K.wait) { cut(blk); m.wait = 0; } }
          else { m.wait = 0; if (!m.path.length) wander(m, l, m.key, 14); step(m, l, dt, K.walk); } }
      }
      // the cart comes behind him
      const bx = m.x - Math.cos(m.phase === "turned" ? m.face : m.dir) * K.cart, by = m.y - Math.sin(m.phase === "turned" ? m.face : m.dir) * K.cart; m.cx += (bx - m.cx) * Math.min(1, dt * 3); m.cy += (by - m.cy) * Math.min(1, dt * 3);
      // robbing a cart that has moved on stops
      for (const q of w.players) if (q.into && q.into.id === (m.id || "ankou") && Math.hypot(q.x - m.cx, q.y - m.cy) > 1.4) w.leaveOff(q);
    }
    /* What can be searched that is not lying in the ground: the Ankou's cart. */
    function searchables(L) { const o = []; for (const m of state.ankou) if (m.level === L) o.push({ id: m.id || "ankou", kind: "cart", search: "ankou", x: m.cx, y: m.cy, k: 0, R: .7, level: L, s: .5 }); return o; }

    /* ---- the washerwoman (21): she lives in the water of the flooded part, under the surface: a paler patch with hair
       spreading round it. She feels anything standing or moving in the water by its ripples (wading 15 m, running 25,
       careful 5; nothing on dry ground), comes up near, looks, goes down, then comes up under you and takes your legs:
       her face, and she pulls you toward deep water. Five seconds: struggle (E, again and again) or reach dry ground and
       she lets go and watches. Pulled under is death. Rings on the water with nobody in them are the tell. ---- */
    const wet = (L, x, y) => w.floorAt(w.levels[L], x, y) === "water";
    function tickWasher(dt) {
      const W = MOBS.washer;
      for (const name of ["washer1", "washer2"]) { const own = seat[name]; if (!own) continue; let m = state.washer.find(o => o.name === name);
        if (!m) { if (!nearAny(own.level, own.x, own.y, 140)) continue; let at = null; for (let n = 0; n < 2000 && !at; n++) { const o = own.c.at[Math.floor(w.h32(n, 21, SEAT) * own.c.at.length)], x = o[0] + (w.h32(21, n, SEAT) - .5) * 18, y = o[1] + (w.h32(n, 22, SEAT) - .5) * 18; if (w.levels[own.level].dist(x, y) > .4 && wet(own.level, x, y) && sameDistrict(own.level, x, y, own.key)) at = [x, y]; }
          if (!at) { seat[name] = null; continue; } m = { name, level: own.level, key: own.key, x: at[0], y: at[1], dir: 0, phase: "swim", t: 0, ring: 0, prey: null }; state.washer.push(m); }
        if (!nearAny(m.level, m.x, m.y, MOBS.near)) continue; const l = w.levels[m.level]; m.t += dt;
        // rings on the water with nobody in the middle of them
        m.ring -= dt; if (m.ring <= 0 && (m.phase === "swim" || m.phase === "under")) { m.ring = 1.4; w.ripples.push({ level: m.level, x: m.x, y: m.y, t: w.now(), s: w.rnd() * 9 }); }
        if (m.phase === "hold") { const q = w.players[m.prey]; if (!q || q.dead || q.out) { Object.assign(m, { phase: "swim", t: 0, prey: null }); continue; }
          if (!wet(q.level, q.x, q.y)) { q.held = null; Object.assign(m, { phase: "watch", t: 0 }); events.push({ type: "letgo", who: q.id }); continue; }
          if ((q.held.struggle || 0) >= W.free) { q.held = null; Object.assign(m, { phase: "watch", t: 0 }); events.push({ type: "letgo", who: q.id }); continue; }
          q.held.struggle = Math.max(0, (q.held.struggle || 0) - dt * .3);
          // toward deep water: away from the nearest dry ground she can find
          let best = null; for (let k = 0; k < 12; k++) { const a = k / 12 * 6.283, x = q.x + Math.cos(a) * .8, y = q.y + Math.sin(a) * .8; if (l.dist(x, y) > .3 && wet(q.level, x, y)) { let dry = 9; for (let j = 1; j < 6; j++) if (!wet(q.level, x + Math.cos(a) * j, y + Math.sin(a) * j)) { dry = j; break; } if (!best || dry > best.dry) best = { a, dry }; } }
          if (best) { const s2 = W.drag * dt, xy = w.settle(l, q.x + Math.cos(best.a) * s2, q.y + Math.sin(best.a) * s2); if (xy) [q.x, q.y] = xy; m.x = q.x; m.y = q.y; }
          if (m.t > W.hold) { q.held = null; w.hurt(q, 1, 0); events.push({ type: "under", who: q.id }); Object.assign(m, { phase: "swim", t: 0, prey: null }); }
          continue; }
        if (m.phase === "watch") { if (m.t > 8) Object.assign(m, { phase: "swim", t: 0 }); continue; }
        // who she can feel: somebody in the water, by their ripples; she takes the one furthest from the rest
        let tgt = null, bd = 1e9; for (const q of w.players) { if (q.level !== m.level || q.out || q.dead || !wet(q.level, q.x, q.y)) continue; const n = noise(q) || (q.speed > .05 ? "careful" : null), d = Math.hypot(q.x - m.x, q.y - m.y); if (n && d < W.hear[n] && d < bd) { bd = d; tgt = q; } }
        if (m.phase === "swim") { if (tgt) { m.prey = tgt.id; const go = Math.atan2(tgt.y - m.y, tgt.x - m.x), s2 = W.swim * dt, x = m.x + Math.cos(go) * s2, y = m.y + Math.sin(go) * s2; if (wet(m.level, x, y) && l.dist(x, y) > .2) { m.x = x; m.y = y; m.dir = go; } if (bd < 3) { Object.assign(m, { phase: "look", t: 0 }); scared(tgt); } } continue; }
        if (m.phase === "look") { if (m.t > W.look) Object.assign(m, { phase: "under", t: 0 }); continue; }
        if (m.phase === "under") { const q = w.players[m.prey]; if (!q || !wet(q.level, q.x, q.y)) { Object.assign(m, { phase: "swim", t: 0 }); continue; } const go = Math.atan2(q.y - m.y, q.x - m.x), d = Math.hypot(q.x - m.x, q.y - m.y), s2 = Math.min(d, W.swim * 1.3 * dt); m.x += Math.cos(go) * s2; m.y += Math.sin(go) * s2;
          if (q.cross > w.now()) { Object.assign(m, { phase: "watch", t: 0 }); continue; }   // the cross keeps her off
          if (m.t > W.under && d < 1.2) { q.held = { by: "washer", struggle: 0 }; q.vx = q.vy = 0; Object.assign(m, { phase: "hold", t: 0 }); closeup(q, 21); scared(q); events.push({ type: "held", who: q.id }); } else if (m.t > W.under + 6) Object.assign(m, { phase: "swim", t: 0 }); }
      }
    }
    /* E while held: struggle. */
    function struggle(p) { if (!p.held) return false; p.held.struggle = (p.held.struggle || 0) + (p.held.by === "operator" ? MOBS.operator.mash : MOBS.washer.mash); return true; }

    /* ---- the hooded men (8): the bunkers. Brown leather coats, crossed belts, black hoods with the point fallen back, old
       bolt-action rifles. Six of them, walking in twos, burning crosses as they go: charred on the floor, warm ash minutes
       old, a glow fresher still. About once an hour all six meet round a burning cross and chant ten minutes, and then
       nobody walks the district; walk in on it and all six shoot. A pair hears you at the usual distances and sees a
       light in front of them from 8 m: it aims 1.2 s, then fires one round, and a round that hits does 75 of your 100. They will not leave their
       district. Killed, they stay dead an hour, then two new ones come down. ---- */
    function tickHooded(dt) {
      const H = MOBS.hooded, own = seat.hooded; if (!own) return; const l = w.levels[own.level];
      if (!state.hooded.length) { if (!nearAny(own.level, own.x, own.y, 160)) return; own.ritualAt = own.ritualAt || w.now() + span(H.ritual);
        for (let k = 0; k < H.pairs; k++) { const at = spotIn(own.level, own.key, own.c, .7, 9, 80 + k * 7); if (!at) continue; for (const e of [-1, 1]) state.hooded.push({ level: own.level, key: own.key, pair: k, x: at.x + e * .4, y: at.y, dir: 0, phase: "walk", t: 0, path: [], gait: 0, aim: 0, burn: w.now() + w.rnd() * H.cross, dead: 0 }); } }
      if (!nearAny(own.level, own.x, own.y, 160)) return;
      // the ritual: all six round a burning cross for ten minutes
      if (!own.ritual && w.now() > own.ritualAt) { const at = spotIn(own.level, own.key, own.c, 2.5, 12, 88); if (at) { own.ritual = { x: at.x, y: at.y, until: w.now() + H.chant }; state.crosses.push({ level: own.level, x: at.x, y: at.y, t: w.now() + H.chant, big: true }); } own.ritualAt = w.now() + H.every; }
      if (own.ritual && w.now() > own.ritual.until) { own.ritual = null; events.push({ type: "chantstops", level: own.level }); }
      for (const m of state.hooded) { if (m.dead) { if (w.now() > m.dead) m.dead = 0; else continue; } m.t += dt;
        if (own.ritual && m.phase !== "aim") { const i = state.hooded.indexOf(m), gx = own.ritual.x + Math.cos(i * 1.047) * 1.6, gy = own.ritual.y + Math.sin(i * 1.047) * 1.6;
          if (Math.hypot(gx - m.x, gy - m.y) > .4) { if (!m.path.length || m.t > 2) { m.t = 0; m.path = w.route(l, m.x, m.y, gx, gy, false); } step(m, l, dt, H.walk * 1.4); } else m.dir = Math.atan2(own.ritual.y - m.y, own.ritual.x - m.x);
          // somebody walks into the room: all six shoot
          for (const q of w.players) if (q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - own.ritual.x, q.y - own.ritual.y) < H.room) Object.assign(m, { phase: "aim", at: q.id, aim: .5 });
          if (m.phase !== "aim") continue; }
        // notice: noise, or a light in front from 12 m; never past the district's edge
        let tgt = null; if (!own.ritual) for (const q of w.players) { if (q.level !== m.level || q.out || q.dead || !sameDistrict(q.level, q.x, q.y, m.key)) continue; const d = Math.hypot(q.x - m.x, q.y - m.y), n = noise(q), off = Math.abs(Math.atan2(Math.sin(Math.atan2(q.y - m.y, q.x - m.x) - m.dir), Math.cos(Math.atan2(q.y - m.y, q.x - m.x) - m.dir)));
          if ((n && d < H.hear[n]) || (w.power(q) > 0 && w.lifted(q) > .5 && d < H.light && off < 1.3 && w.open(m.level, m.x, m.y, q.x, q.y))) tgt = q; }
        if (tgt && m.phase !== "aim") { Object.assign(m, { phase: "aim", aim: H.aim, at: tgt.id }); scared(tgt); events.push({ type: "callout", level: m.level, x: m.x, y: m.y }); }
        if (m.phase === "aim") { const q = w.players[m.at]; if (!q || q.dead || q.out || !sameDistrict(q.level, q.x, q.y, m.key)) { Object.assign(m, { phase: "walk", t: 0 }); continue; }
          m.dir = Math.atan2(q.y - m.y, q.x - m.x); m.aim -= dt; if (m.aim > 0) continue; m.aim = H.again;
          const d = Math.hypot(q.x - m.x, q.y - m.y);
          if (w.open(m.level, m.x, m.y, q.x, q.y) && d < 25) { const chance = Math.max(H.miss, H.hit - (H.hit - H.miss) * d / H.far) * (q.speed > 2 ? .75 : 1);
            if (w.rnd() < chance) { w.hurt(q, H.harm, m.dir); state.shots.push({ level: m.level, x: m.x, y: m.y, tx: q.x, ty: q.y, t: w.now() });
              if (q.dead || (d < H.close && w.now() - (q.hoodedFace || -1e9) > H.face)) { q.hoodedFace = w.now(); closeup(q, 8); } }
            else { const a = m.dir + (w.rnd() < .5 ? -1 : 1) * (.06 + .1 * w.rnd()); state.shots.push({ level: m.level, x: m.x, y: m.y, tx: m.x + Math.cos(a) * (d + 3), ty: m.y + Math.sin(a) * (d + 3), t: w.now(), miss: true }); events.push({ type: "missed", who: q.id }); } }
          continue; }
        // walking, in twos: the second keeps by the first, and they burn a cross every few minutes
        const lead = state.hooded.find(o => o.pair === m.pair && o !== m && !o.dead); if (lead && state.hooded.indexOf(m) > state.hooded.indexOf(lead)) { m.path = Math.hypot(lead.x - m.x, lead.y - m.y) > 1.2 ? [[lead.x, lead.y]] : []; step(m, l, dt, H.walk * 1.2); }
        else { if (!m.path.length) wander(m, l, m.key, 14); step(m, l, dt, H.walk); if (w.now() > m.burn) { m.burn = w.now() + H.cross * (.7 + .6 * w.rnd()); state.crosses.push({ level: m.level, x: m.x, y: m.y, t: w.now() }); if (state.crosses.length > 60) state.crosses.shift(); } }
      }
      for (const q of w.players) if (state.hooded.some(m => !m.dead && m.level === q.level && w.sees(m.x, m.y, q) && Math.hypot(m.x - q.x, m.y - q.y) < 12)) q.sawHooded = w.now();
      for (let i = state.shots.length; i--;) if (w.now() - state.shots[i].t > .12) state.shots.splice(i, 1);
    }

    /* ---- the priest (10) and his demon (46): the fourth floor, one chapel. A black vestment with a gold cross upside down
       on the back, white lace sleeves, a shaved crown, a black altar with four candles and a gold cup. He says mass for as
       long as the world runs. Cross his threshold and he turns and raises his arms: it is lying in the floor between you
       and him, its full length, and opens its eyes; two and a half seconds to get up, then thirty seconds of it, a blow a
       hit, a little slower than you run and never tiring, and it does not fit in anything you go through sideways. Then
       it lies back down into the floor wherever it is. He will not call again for twenty minutes. ---- */
    function tickPriest(dt) {
      const P = MOBS.priest, own = seat.priest; if (!own) return; let m = state.priest[0];
      if (!m) { if (!nearAny(own.level, own.x, own.y, 160)) return; const at = spotIn(own.level, own.key, own.c, 1.8, 12, 10); if (!at) { seat.priest = null; return; } const l = w.levels[own.level]; let door = 0, far = 0; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, d = l.ray(at.x, at.y, a, 8); if (d > far) { far = d; door = a; } }
        m = { level: own.level, x: at.x, y: at.y, dir: door + Math.PI, door, phase: "mass", t: 0, calm: 0 }; state.priest.push(m); w.drop1(own.level, at.x - Math.cos(door) * .55, at.y - Math.sin(door) * .55, "cup", {}); }
      m.t += dt;
      if (m.phase === "mass") { if (w.now() < m.calm) return; for (const q of w.players) if (q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < P.door && w.open(m.level, m.x, m.y, q.x, q.y)) {
          const dx = m.x + Math.cos(m.door) * 2.2, dy = m.y + Math.sin(m.door) * 2.2; Object.assign(m, { phase: "called", t: 0, prey: q.id, dir: m.door }); state.demon.push({ level: m.level, x: dx, y: dy, dir: m.door + Math.PI, phase: "lying", t: 0, prey: q.id, path: [], gait: 0, rest: 0, think: 0 }); scared(q); events.push({ type: "called", who: q.id }); break; }
        return; }
      if (m.phase === "called" && !state.demon.length) Object.assign(m, { phase: "mass", t: 0, calm: w.now() + P.again, dir: m.door + Math.PI });
    }
    function tickDemon(dt) {
      const P = MOBS.priest;
      for (const d of state.demon.slice()) { const l = w.levels[d.level]; d.t += dt; d.rest = Math.max(0, d.rest - dt);
        if (d.phase === "lying") { if (d.t > P.rise) Object.assign(d, { phase: "loose", t: 0 }); continue; }
        if (d.phase === "down") { if (d.t > 2) state.demon.splice(state.demon.indexOf(d), 1); continue; }
        if (d.t > P.loose) { Object.assign(d, { phase: "down", t: 0 }); continue; }
        // it goes for whoever crossed first, and changes to anybody who hits it
        const q = w.players[d.prey]; if (!q || q.dead || q.out || q.level !== d.level) { Object.assign(d, { phase: "down", t: 0 }); continue; }
        d.think -= dt; if (d.think <= 0) { d.think = .3; d.path = w.route(l, d.x, d.y, q.x, q.y, false, .3); } step(d, l, dt, P.speed); d.dir = Math.atan2(q.y - d.y, q.x - d.x);
        if (Math.hypot(q.x - d.x, q.y - d.y) < .8 && !d.rest && !q.climb) { w.hurt(q, R.blow, d.dir); d.rest = P.rest; if (q.dead) closeup(q, 46); }
      }
    }

    /* ---- the one who hums (53): it stays just outside people's light anywhere in its areas and does nothing, until a
       light dies (the batteries going flat, never switching it off yourself) with nobody alive within 12 m. Then you
       have three seconds to start putting a battery in, and it waits while you do. Any light saves you: a candle, a lamp,
       your own. Otherwise it has you. Its three notes are the only warning in the mockup, and they are sound, so left
       out: the light going flat is all there is to go on. You only ever see it once. ---- */
    const humsAt = (L, x, y) => { if (L < 1) return false; const c = w.district(L, x, y); return !!c && w.h32(c.I * 7 + L, c.J * 13, SEAT + 530) < MOBS.hums.share; };
    function tickHums(dt) {
      for (const p of w.players) { if (p.out || p.dead || p.level < 1) { p.hum = null; continue; }
        const flat = w.flat(p), friend = w.players.some(q => q !== p && !q.out && !q.dead && q.level === p.level && Math.hypot(q.x - p.x, q.y - p.y) < MOBS.hums.friend);
        const lit = w.lightOf(p) > 0 || w.lightsNear(p, 2.5);
        if (!p.hum) { if (flat && !p.flatWas && humsAt(p.level, p.x, p.y) && !friend && !lit) { p.hum = { t: 0 }; events.push({ type: "hum", who: p.id }); } p.flatWas = flat; continue; }
        p.flatWas = flat; if (friend || lit) { p.hum = null; continue; }   // saved, and it is gone
        if (p.swap > 0) { p.hum.t = 0; continue; }                            // it has to wait while you change them
        p.hum.t += dt; if (p.hum.t >= MOBS.hums.notes) { p.hum = null; closeup(p, 53); w.hurt(p, 1, p.look + Math.PI); scared(p); events.push({ type: "hummed", who: p.id }); }
      }
    }

    /* ---- the looser clock: the wisp, the Borrowed and the red one, one at a time ---- */
    function tickUneasy(dt) {
      for (const p of w.players) { if (!below(p)) continue; const c = clock(p); p.uneasy = p.uneasy || { due: w.now() + span(MOBS.uneasy), last: null };
        const busy = state.reds.some(m => m.who === p.id) || state.wisps.some(m => m.who === p.id) || state.borrowed.some(m => m.who === p.id);
        if (busy || w.now() < p.uneasy.due || w.now() - c.at < MOBS.apart || c.due - w.now() < MOBS.apart) continue;
        const pick = ["red", "wisp", "borrowed"].filter(k => k !== p.uneasy.last).sort(() => w.rnd() - .5);
        for (const k of pick) if (k === "red" ? red(p) : k === "wisp" ? wisp(p) : borrowed(p)) { p.uneasy.last = k; p.uneasy.due = w.now() + span(MOBS.uneasy); events.push({ type: "uneasy", who: p.id, what: k }); break; }
        if (p.uneasy.due <= w.now()) p.uneasy.due = w.now() + 30;
      }
    }

    /* ---- the red one (37): hard to see; mostly a red something at the edge of your light, and it is not there. A real
       look at him (in your light within 4 m) and he holds something out, puts it down and goes, or just runs. When you
       are not looking he takes something, and hides it within 30 m in something you can search. Two things, and he
       leaves you alone. Four times your running pace, through any gap; he cannot be hit. Tiny bare footprints beside
       yours are the tell. ---- */
    function red(p) { state.reds.push({ who: p.id, level: p.level, x: p.x, y: p.y, dir: 0, took: 0, next: w.now() + span(MOBS.red.take), gait: 0, foot: 0 }); return true; }
    function tickReds(dt) {
      const K = MOBS.red;
      for (const m of state.reds.slice()) { const p = w.players[m.who], l = w.levels[m.level]; if (!p || p.dead || p.out || p.level !== m.level) { state.reds.splice(state.reds.indexOf(m), 1); continue; }
        // he keeps just behind, out of the beam
        const a = p.look + Math.PI + .5 * Math.sin(w.now() * .3), d = Math.min(K.behind, l.ray(p.x, p.y, a, K.behind + .5) - .3), gx = p.x + Math.cos(a) * d, gy = p.y + Math.sin(a) * d, go = Math.hypot(gx - m.x, gy - m.y);
        if (go > .05) { const s2 = Math.min(go, 10 * dt), q = w.settle(l, m.x + (gx - m.x) / go * s2, m.y + (gy - m.y) / go * s2, .1); if (q) { m.gait += s2; m.dir = Math.atan2(gy - m.y, gx - m.x); [m.x, m.y] = q; } else { m.x = gx; m.y = gy; } }
        m.foot -= dt; if (m.foot <= 0 && p.speed > .3) { m.foot = .5; const o = p.look + Math.PI / 2; w.prints.push({ level: p.level, x: p.x + Math.cos(o) * .35, y: p.y + Math.sin(o) * .35, a: p.look, side: 1, t: w.now(), life: 120, on: "dust", wet: false, mud: false, bare: true, small: true, s: 0 }); }
        if (w.shone(p, m.x, m.y) > .05 && Math.hypot(p.x - m.x, p.y - m.y) < K.look) { if (w.rnd() < .5) w.drop1(m.level, m.x, m.y, ["candle", "cells", "matches"][Math.floor(w.rnd() * 3)], { left: .7, n: 5, lit: false }); events.push({ type: "redgone", who: p.id }); state.reds.splice(state.reds.indexOf(m), 1); continue; }
        if (w.now() > m.next && !w.sees(m.x, m.y, p)) { m.next = w.now() + span(K.take); const can = p.bag.filter(t => t.id !== p.use && t.what !== "matches"); if (can.length) { const t = can[Math.floor(w.rnd() * can.length)]; p.bag.splice(p.bag.indexOf(t), 1); w.hide(p.level, p.x, p.y, K.hide, t); events.push({ type: "taken", who: p.id, what: t.what }); }
          if (++m.took >= K.things) state.reds.splice(state.reds.indexOf(m), 1); }
      }
    }

    /* ---- the wisp (27): a flashlight at the very edge of what you can see, round a bend or at the far end of a gallery.
       Right before you would see what holds it, it goes out, and is there again further on, always further from anybody.
       Follow it about two minutes, alone, and you turn one more corner and it has not gone anywhere: it stands with its
       back to you, and turns round. You, with a hole where the face is, and the light at the back of it. Then it is
       gone, you are unhurt, and a long way from anybody; two times in five there is something good there. Stop
       following and in a minute it gives up. Its footsteps are sound, left out. ---- */
    function wisp(p) { const at = further(p, p.look, MOBS.wisp.show); if (!at) return false; state.wisps.push({ who: p.id, level: p.level, x: at[0], y: at[1], phase: "light", born: w.now(), follow: 0, idle: 0, dir: Math.atan2(at[1] - p.y, at[0] - p.x) }); return true; }
    function further(p, around, [lo, hi]) { const l = w.levels[p.level]; let best = null; for (let k = 0; k < 20; k++) { const a = around + (k / 20 - .5) * 2.2, r = l.ray(p.x, p.y, a, hi); if (r >= lo * .7 && (!best || r > best.r)) best = { a, r }; } if (!best) return null; const d = best.r - .5; return [p.x + Math.cos(best.a) * d, p.y + Math.sin(best.a) * d]; }
    function tickWisps(dt) {
      const K = MOBS.wisp;
      for (const m of state.wisps.slice()) { const p = w.players[m.who]; if (!p || p.dead || p.out || p.level !== m.level || w.now() - m.born > K.life || p.cross > w.now()) { state.wisps.splice(state.wisps.indexOf(m), 1); continue; }
        const d = Math.hypot(p.x - m.x, p.y - m.y), alone = !w.players.some(q => q !== p && !q.out && q.level === p.level && Math.hypot(q.x - p.x, q.y - p.y) < K.alone);
        if (m.phase === "light") { if (p.speed > .3 && Math.cos(Math.atan2(m.y - p.y, m.x - p.x) - Math.atan2(p.vy, p.vx)) > .5) { m.follow += dt; m.idle = 0; } else m.idle += dt;
          if (m.idle > K.give) { state.wisps.splice(state.wisps.indexOf(m), 1); continue; }
          if (d < K.close) { if (m.follow > K.follow && alone) { const at = further(p, Math.atan2(m.y - p.y, m.x - p.x), [6, 10]) || [m.x, m.y]; Object.assign(m, { phase: "back", x: at[0], y: at[1], dir: Math.atan2(at[1] - p.y, at[0] - p.x) }); }
            else { const at = further({ ...p, x: m.x, y: m.y }, Math.atan2(m.y - p.y, m.x - p.x), K.show); if (at) { m.x = at[0]; m.y = at[1]; } else state.wisps.splice(state.wisps.indexOf(m), 1); } } continue; }
        if (m.phase === "back" && d < 5 && w.sees(m.x, m.y, p)) { m.phase = "turned"; m.t = w.now(); closeup(p, 27); events.push({ type: "wispturns", who: p.id }); continue; }
        if (m.phase === "turned" && w.now() - m.t > 1.5) { if (w.rnd() < .4) w.drop1(m.level, m.x, m.y, ["cells", "kit", "candle", "lantern"][Math.floor(w.rnd() * 4)], { left: 1, oil: .5, lit: false }); state.wisps.splice(state.wisps.indexOf(m), 1); }
      }
    }

    /* ---- the Borrowed (34): in your head. Another player, one you know if you have been with anybody (alone, he is you),
       but his arm swings with the leg on the same side. He follows you, stops when you stop, and you see him about half
       the time. Now and then he messes with you: a chalk arrow you made points the other way, your light is off. Try to
       kill him and he is not there. Leave him alone and after twenty to thirty minutes you notice you have not seen him in
       a while. Nobody else sees him; the chalk is real. His whispering is sound, left out. ---- */
    function borrowed(p) { const a = p.look + Math.PI, l = w.levels[p.level], d = Math.min(MOBS.borrowed.back, l.ray(p.x, p.y, a, 7) - .4); if (d < 2) return false;
      state.borrowed.push({ who: p.id, level: p.level, x: p.x + Math.cos(a) * d, y: p.y + Math.sin(a) * d, born: w.now(), until: w.now() + span(MOBS.borrowed.life), prank: w.now() + span(MOBS.borrowed.prank), path: [], gait: 0, steps: 0, seen: true, flip: 0, dir: 0 }); return true; }
    function tickBorrowed(dt) {
      const K = MOBS.borrowed;
      for (const m of state.borrowed.slice()) { const p = w.players[m.who], l = w.levels[m.level]; if (!p || p.dead || p.out || p.level !== m.level || w.now() > m.until || p.cross > w.now()) { state.borrowed.splice(state.borrowed.indexOf(m), 1); continue; }
        m.flip -= dt; if (m.flip <= 0) { m.flip = 4 + w.rnd() * 10; m.seen = w.rnd() < .5; }
        const d = Math.hypot(p.x - m.x, p.y - m.y); m.speed = 0;
        if (d > K.back && p.speed > .2) { m.think = (m.think || 0) - dt; if (m.think <= 0) { m.think = .5; m.path = w.route(l, m.x, m.y, p.x, p.y, false); } const went = step(m, l, dt, Math.min(2.7, p.speed * 1.05)); m.speed = went / dt; m.vx = Math.cos(m.dir); m.vy = Math.sin(m.dir); }
        if (d > 25) { const a = p.look + Math.PI, r = Math.min(K.back, l.ray(p.x, p.y, a, 7) - .4); m.x = p.x + Math.cos(a) * r; m.y = p.y + Math.sin(a) * r; }
        if (w.now() > m.prank) { m.prank = w.now() + span(K.prank);
          const mine = w.marks.filter(o => o.by === p.id && o.level === p.level && Math.hypot(o.x - p.x, o.y - p.y) < 40 && o.kind === "arrow");
          if (mine.length && w.rnd() < .5) { const o = mine[Math.floor(w.rnd() * mine.length)]; o.a += Math.PI; events.push({ type: "prank", who: p.id, what: "chalk" }); }
          else if (w.power(p) > 0 && !p.swap) { p.lamp = false; events.push({ type: "prank", who: p.id, what: "light" }); } }
      }
    }

    /* ---- somebody in a narrow way you cannot get round: nobody passes within half a metre of her unless let by ---- */
    function bar(m, lets) { for (const q of w.players) { if (q.level !== m.level || q.out || q.dead || lets(q)) continue; const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < .55 && d > 1e-3) { const xy = w.settle(w.levels[m.level], m.x + (q.x - m.x) / d * .55, m.y + (q.y - m.y) / d * .55); if (xy) [q.x, q.y] = xy; q.vx = q.vy = 0; } } }
    /* A narrow way in a district: tight, and long enough to walk up and down. */
    function narrowIn(own, salt, need = 3) { const l = w.levels[own.level];
      const try1 = (x, y) => { const f = l.dist(x, y); if (f < .42 || f > .7 || l.known(x, y) || !sameDistrict(own.level, x, y, own.key)) return null; let a = 0, far = 0; for (let k = 0; k < 16; k++) { const u = k / 16 * 3.1416, r2 = Math.min(l.ray(x, y, u, 6), l.ray(x, y, u + Math.PI, 6)); if (r2 > far) { far = r2; a = u; } } return far > need ? { x, y, a, reach: Math.min(MOBS.voisin.reach, far - .5) } : null; };
      for (let n = 0; n < 3000; n++) { const o = own.c.at[Math.floor(w.h32(n, salt, SEAT + 41) * own.c.at.length)], r = try1(o[0] + (w.h32(salt, n, SEAT + 43) - .5) * 18, o[1] + (w.h32(n, salt + 1, SEAT + 47) - .5) * 18); if (r) return r; }
      // a small district can hide its few narrow ways from three thousand guesses: then look everywhere in it, in order
      for (const o of own.c.at) for (let i = -9; i <= 9; i += .5) for (let j = -9; j <= 9; j += .5) { const r = try1(o[0] + i, o[1] + j); if (r) return r; }
      return null; }

    /* ---- the Choir (16): seven in gray shifts, shaved, heads tipped straight back, in a hall of candles with a wooden
       cross on a stone at the far end. Their singing is the music, so it is sound, left out. Step in and all seven are
       looking at you; leave now and nothing happens. Go on past the third row of flagstones and the door shuts, the
       cross turns over until it is upside down, they pray very fast for four seconds, and every candle and your light
       go out together. Two seconds of black. Then, in a faint red with nothing lit, they are all dead, blood everywhere,
       and one is standing in the middle, laughing; five seconds in there with that, the door will not open and your
       light will not come on. Black again, four seconds. Then her face, and you are dead. A totem wakes you outside the
       door. Afterward the candles are lit, the cross is the right way up, no blood, and your pack is in the middle of
       the floor. ---- */
    function tickChoir(dt) {
      const K = MOBS.choir, own = seat.choir; if (!own) return; let m = state.choir[0];
      if (!m) { if (!nearAny(own.level, own.x, own.y, 160)) return;
        // in the chapel itself, whichever district its edge lies in (a spot elsewhere in that district may be in another)
        const f0 = w.levels[own.level].dist(own.x, own.y), at = own.chapel && f0 >= 3 ? { x: own.x, y: own.y, f: f0 } : spotIn(own.level, own.chapel ? null : own.key, own.c, 3, 20, 16); if (!at) { seat.choir = null; return; } const l = w.levels[own.level]; let door = 0, far = 0; for (let k = 0; k < 24; k++) { const a = k / 24 * 6.283, d = l.ray(at.x, at.y, a, 12); if (d > far) { far = d; door = a; } }
        m = { level: own.level, x: at.x, y: at.y, R: Math.min(at.f, 5), door, phase: "sing", t: 0, inside: [], cross: 0 }; state.choir.push(m); }
      m.t += dt; const l = w.levels[m.level], inn = q => q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < m.R;
      if (m.phase === "sing" || m.phase === "look") { const here = w.players.filter(inn); m.phase = here.length ? "look" : "sing";
        const deep = here.filter(q => Math.hypot(q.x - m.x, q.y - m.y) < m.R - K.past); if (deep.length) { Object.assign(m, { phase: "shut", t: 0, inside: here.map(q => q.id) }); for (const q of here) { scared(q); events.push({ type: "doorshuts", who: q.id }); } } return; }
      if (m.phase === "after") { if (m.t > K.reset) Object.assign(m, { phase: "sing", t: 0, inside: [], cross: 0 }); return; }
      const inside = m.inside.map(i => w.players[i]).filter(q => q && !q.out && q.level === m.level);
      // the door is shut: nobody in there gets out
      for (const q of inside) { const d = Math.hypot(q.x - m.x, q.y - m.y); if (d > m.R - .3) { const xy = w.settle(l, m.x + (q.x - m.x) / d * (m.R - .3), m.y + (q.y - m.y) / d * (m.R - .3)); if (xy) [q.x, q.y] = xy; q.vx = q.vy = 0; } }
      const at = [K.turn, K.turn + K.pray, K.turn + K.pray + K.black, K.turn + K.pray + K.black + K.red, K.turn + K.pray + K.black + K.red + K.black2];
      m.cross = Math.min(1, m.t / K.turn); m.phase = m.t < at[0] ? "shut" : m.t < at[1] ? "pray" : m.t < at[2] ? "black" : m.t < at[3] ? "red" : m.t < at[4] ? "black2" : m.phase;
      if (m.t >= at[1]) for (const q of inside) q.dark = w.now() + 1;   // every light goes out, and will not come on
      if (m.t >= at[4] && m.phase !== "after") { m.phase = "after"; m.t = 0;
        for (const q of inside) { if (q.dead) continue; closeup(q, 16); w.hurt(q, 1, 0); if (q.ko > 0) { const xy = w.settle(l, m.x + Math.cos(m.door) * (m.R + 1.2), m.y + Math.sin(m.door) * (m.R + 1.2)); if (xy) [q.x, q.y] = xy; } else { for (const t of q.bag.splice(0)) w.drop1(m.level, m.x + (w.rnd() - .5) * .6, m.y + (w.rnd() - .5) * .6, t.what, t); } q.dark = 0; } }
    }

    /* ---- La Voisin (11): crimson velvet sewn with gold eagles, a white coif, the hem burnt, two bottles the same green.
       She walks up and down one narrow way you cannot get round her in. Come up to her and she waits for you to speak (E).
       Then the two bottles: one water, one poison. Whichever you drink, she steps aside and lets you by, and nothing tells
       you which it was. If it was poison: ten to fifteen seconds and it starts, green, and you slow; ten seconds more and
       it is blood; ten more and you are dead, and the kit does nothing. Choose right three times in a row and she does not
       step aside: she takes you. The tell is a line of text at 10 m: orange water and smoke. ---- */
    function tickVoisin(dt) { for (const id of seatsOf("voisin")) voisinOne(dt, id); }
    function voisinOne(dt, id) {
      const K = MOBS.voisin, own = seat[id]; if (!own) return; let m = state.voisin.find(o => (o.id || "voisin") === id);
      if (!m) { if (!nearAny(own.level, own.x, own.y, 160)) return; const at = narrowIn(own, 11); if (!at) { seat[id] = null; return; } m = { id, level: own.level, x: at.x, y: at.y, x0: at.x, y0: at.y, a: at.a, reach: at.reach, s: 0, v: 1, dir: at.a, phase: "walk", let: {}, told: {}, t: 0 }; state.voisin.push(m); }
      const l = w.levels[m.level]; m.t += dt;
      for (const q of w.players) { if (q.level !== m.level || q.out || q.dead) continue; const d = Math.hypot(q.x - m.x, q.y - m.y); if (d < K.tell && !m.told[q.id] && w.open(m.level, m.x, m.y, q.x, q.y)) { m.told[q.id] = true; events.push({ type: "voisintell", who: q.id }); } if (d > K.tell * 2) m.told[q.id] = false; }
      const near = w.players.find(q => q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < K.speak && !(m.let[q.id] > w.now()));
      if (near) { m.phase = "wait"; m.dir = Math.atan2(near.y - m.y, near.x - m.x); }
      else { m.phase = "walk"; m.s += m.v * K.walk * dt; if (Math.abs(m.s) > m.reach) { m.s = Math.sign(m.s) * m.reach; m.v = -m.v; } const xy = w.settle(l, m.x0 + Math.cos(m.a) * m.s, m.y0 + Math.sin(m.a) * m.s, .2); if (xy) [m.x, m.y] = xy; m.dir = m.a + (m.v < 0 ? Math.PI : 0); }
      bar(m, q => m.let[q.id] > w.now());
    }
    function tickPoison() {
      for (const q of w.players) { const P = q.poison; if (!P || q.dead || q.out) continue;
        if (!P.saidGreen && w.now() > P.green) { P.saidGreen = true; events.push({ type: "sick", who: q.id }); }
        if (!P.saidBlood && w.now() > P.blood) { P.saidBlood = true; q.bleed = 1; events.push({ type: "sickblood", who: q.id }); }
        if (w.now() > P.dies) { q.poison = null; q.noTotem = false; w.hurt(q, 1, 0); } }
    }
    /* The bottle he chose: 0 or 1. Which one is poison is new each time, so nobody can copy anybody. */
    function choose(p, k) {
      const m = p.asked && state.voisin.find(o => (o.id || "voisin") === (p.asked.id || "voisin")); if (!m || !p.asked || p.asked.who !== "voisin") return null; p.asked = null; const K = MOBS.voisin, poison = w.rnd() < .5;
      p.voisin = p.voisin && w.now() - p.voisin.at < K.forget ? p.voisin : { right: 0, at: 0 }; p.voisin.at = w.now();
      if (poison) { p.voisin.right = 0; const g = w.now() + span(K.green); p.poison = { green: g, blood: g + K.blood, dies: g + K.blood + K.dies }; }
      else if (++p.voisin.right >= K.streak) { p.voisin.right = 0; closeup(p, 11); w.hurt(p, 1, 0); events.push({ type: "taken", who: p.id, by: "voisin" }); return "taken"; }
      m.let[p.id] = w.now() + K.pass; events.push({ type: "drank", who: p.id }); return "drank";
    }

    /* ---- the White Lady (20): a white gown with a long train, black hair to the waist, a little cold light of her own,
       no shadow, no footprints. She waits where the way is too narrow to pass and asks one thing of each person: an object,
       your light out, to be walked with, or one dance. Agree (E) and the way is open for you for about an hour. Refuse,
       push past, and you are thrown 4 m: a blow. Hold the cross up and she lets you by without asking. ---- */
    const ASKS = ["something you carry", "your light out", "to be walked with", "one dance"];
    function tickLady(dt) { for (const id of seatsOf("lady")) ladyOne(dt, id); }
    function ladyOne(dt, id) {
      const K = MOBS.lady, own = seat[id]; if (!own) return; let m = state.lady.find(o => (o.id || "lady") === id);
      if (!m) { if (!nearAny(own.level, own.x, own.y, 160)) return; const at = narrowIn(own, 20, 3.6) || narrowIn(own, 20); if (!at) { seat[id] = null; return; } m = { id, level: own.level, x: at.x, y: at.y, dir: at.a, open: {}, asked: {}, deal: {} }; state.lady.push(m); }
      const l = w.levels[m.level];
      for (const q of w.players) { if (q.level !== m.level || q.out || q.dead) continue; const d = Math.hypot(q.x - m.x, q.y - m.y);
        if (q.cross > w.now()) m.open[q.id] = w.now() + K.open;
        if (d < K.notice && !m.asked[q.id] && !(m.open[q.id] > w.now()) && w.open(m.level, m.x, m.y, q.x, q.y)) { m.asked[q.id] = ASKS[Math.floor(w.h32(q.id + 1, 7, w.game + 202) * ASKS.length)]; q.asked = { who: "lady" }; events.push({ type: "lady", who: q.id, ask: m.asked[q.id] }); }
        // a deal under way: walked with her twenty metres, or a dance (standing with her five seconds)
        const deal = m.deal[q.id]; if (deal) { if (deal.ask === "to be walked with") { deal.went += Math.max(0, q.speed) * dt; if (deal.went > K.walk) { m.open[q.id] = w.now() + K.open; m.deal[q.id] = null; events.push({ type: "ladyopen", who: q.id }); } }
          else if (deal.ask === "one dance") { if (d < 1.5 && q.speed < .2) deal.went += dt; else deal.went = 0; if (deal.went > K.dance) { m.open[q.id] = w.now() + K.open; m.deal[q.id] = null; events.push({ type: "ladyopen", who: q.id }); } } }
        // pushing past without her leave: thrown 4 m, a blow
        if (d < .6 && !(m.open[q.id] > w.now())) { const a = Math.atan2(q.y - m.y, q.x - m.x), r = Math.min(K.throw, l.ray(m.x, m.y, a, K.throw + .3) - .3), xy = w.settle(l, m.x + Math.cos(a) * r, m.y + Math.sin(a) * r); if (xy) [q.x, q.y] = xy; w.hurt(q, R.blow, a); if (q.dead) closeup(q, 20); events.push({ type: "thrown", who: q.id }); }
      }
      // a walk: she comes along beside him; otherwise she stands in the way
      for (const id in m.deal) { const deal = m.deal[id], q = w.players[id]; if (deal && q && deal.ask === "to be walked with") { const xy = w.settle(l, q.x - Math.cos(q.look) * .8, q.y - Math.sin(q.look) * .8); if (xy) { m.x = xy[0]; m.y = xy[1]; } } }
      bar(m, q => m.open[q.id] > w.now());
    }
    const nearest = (list, p) => { let b = null, bd = 1e9; for (const m of list) { if (m.level !== p.level) continue; const d = Math.hypot(p.x - m.x, p.y - m.y); if (d < bd) { bd = d; b = m; } } return b; };
    /* E by La Voisin or the White Lady: speak to her, or agree. */
    function speak(p) {
      if (phoneBy(p)) return answer(p);
      const v = nearest(state.voisin, p); if (v && v.level === p.level && Math.hypot(p.x - v.x, p.y - v.y) < MOBS.voisin.speak && !(v.let[p.id] > w.now())) { p.asked = { who: "voisin", id: v.id || "voisin" }; events.push({ type: "voisin", who: p.id }); return "speak"; }
      const m = nearest(state.lady, p); if (m && m.level === p.level && Math.hypot(p.x - m.x, p.y - m.y) < 2.5 && m.asked[p.id] && !(m.open[p.id] > w.now()) && !m.deal[p.id]) { const ask = m.asked[p.id];
        if (ask === "something you carry") { const t = p.bag.find(o => o.id !== p.use); if (!t) return "nothing"; p.bag.splice(p.bag.indexOf(t), 1); m.open[p.id] = w.now() + MOBS.lady.open; events.push({ type: "ladyopen", who: p.id, took: t.what }); }
        else if (ask === "your light out") { p.lamp = false; const t = p.use && p.bag.find(o => o.id === p.use); if (t && t.lit) t.lit = false; m.open[p.id] = w.now() + MOBS.lady.open; events.push({ type: "ladyopen", who: p.id }); }
        else m.deal[p.id] = { ask, went: 0 };
        return "agree"; }
      const c = cataBy(p); if (c) return bargain(p, c);
      return null;
    }

    /* ---- the operator (48): the bunkers, one area. Dead and still at work: a gray-green wool coat, a rubber mask with two
       round fogged eyes, a headset, and a black wire from the headset along the floor behind him all the way back to his
       switchboard. Telephones on the walls round his area about every 25 m, each with a painted number and a name on a
       brass plate. Some ring, and some of the ones that ring are him. If you have never heard him breathe he walks
       straight past you. Answer one that is him and you hear breathing, and nothing else, and from then on he comes at you
       on sight from 14 m in front of him until you leave the floor. You can pick up any phone that is not ringing, wind
       the crank and ask for a number (typed, Ric: "it should be text and you type it"), and it rings at that phone. He
       comes at 2.2 m/s, slower than you run, and cannot leave his wire: 70 m of it along the way he walked. If he reaches
       you it goes round your leg and he pulls you back toward the board, a blow every three seconds; a friend can pull
       you loose, and alone you can struggle (E, again and again), which is this game's stand-in for the friend until
       there is a network. Left out on purpose: the switchboard puzzle of six callers, which Ric has deferred ("Idk yet.
       Probably won't happen"), and the wire catching on pillars, which is drawn as a length limit for now. ---- */
    const NAMES = ["GARNIER", "LEFEBVRE", "MOREAU", "ROUSSEL", "BLANCHARD", "DUVAL", "FAURE", "MERCIER", "LAMBERT", "BONNET", "GIRARD", "ROUSSEAU", "CHEVALIER", "BRUNET", "AUBERT"];
    const sound = (name, level, x, y, who) => events.push({ type: "sound", name, level, x, y, who });
    function tickOperator(dt) {
      // leaving the floor forgets the breathing: first, because the rest is not stepped once nobody is near him
      for (const q of w.players) if (q.opHeard != null && q.level !== q.opHeard) q.opHeard = null;
      const K = MOBS.operator, own = seat.operator; if (!own) return; let m = state.operator[0];
      if (!m) { if (!nearAny(own.level, own.x, own.y, 180)) return; const l = w.levels[own.level];
        // the board on a wall, and the phones round the area on the walls, about 25 m apart
        const wallBy = (x, y) => { let best = null; for (let k = 0; k < 16; k++) { const a = k / 16 * 6.283, d = l.ray(x, y, a, 1.6); if (d < 1.55 && (!best || d < best.d)) best = { a, d }; } return best && { x: x + Math.cos(best.a) * (best.d - .06), y: y + Math.sin(best.a) * (best.d - .06), a: best.a }; };
        const at = spotIn(own.level, own.key, own.c, .7, 6, 48); if (!at) { seat.operator = null; return; } const b = wallBy(at.x, at.y) || { x: at.x, y: at.y, a: 0 };
        const used = new Set(); // "his area" is what his wire reaches, not the district's line: his own district and the war ground next to it that
        // nobody else keeps, within 55 m of the board. Most of his districts are only 30 m across, and ten phones 20 m
        // apart do not fit in one (measured 2026-12-01: 1 to 3 of them did).
        for (let n = 0; n < 3000 && state.phones.length < K.phones; n++) { const a = w.h32(n, 48, SEAT + 61) * 6.283, r = Math.sqrt(w.h32(48, n, SEAT)) * K.area, x = b.x + Math.cos(a) * r, y = b.y + Math.sin(a) * r;
          if (l.dist(x, y) < .4 || l.known(x, y) || kind(own.level, x, y) !== "war" || (!sameDistrict(own.level, x, y, own.key) && ownerAt(own.level, x, y))) continue; const wp = wallBy(x, y); if (!wp || state.phones.some(q => Math.hypot(q.x - wp.x, q.y - wp.y) < K.apart) || Math.hypot(wp.x - b.x, wp.y - b.y) < 8) continue;
          let num, k = 0; do { num = 10 + Math.floor(w.h32(n, k++, SEAT + 63) * 89); } while (used.has(num)); used.add(num);   // a new draw each time, or a repeat loops for ever
          state.phones.push({ level: own.level, x: wp.x, y: wp.y, a: wp.a, num, name: NAMES[(num * 7) % NAMES.length], ring: 0, his: false }); }
        m = { level: own.level, key: own.key, bx: b.x, by: b.y, ba: b.a, x: b.x - Math.cos(b.a) * .6, y: b.y - Math.sin(b.a) * .6, dir: b.a + Math.PI, phase: "sit", t: 0, path: [], gait: 0, wire: [[b.x, b.y]], len: 0, next: w.now() + span(K.ring), home: w.now() + span(K.home), rest: 0, seen: {} }; state.operator.push(m); }
      if (!nearAny(m.level, m.x, m.y, MOBS.near) && !w.players.some(q => q.held && q.held.by === "operator")) return; const l = w.levels[m.level]; m.t += dt; m.rest = Math.max(0, m.rest - dt);
      // the phones: now and then one rings for twenty seconds, and some of the time it is him
      if (w.now() > m.next) { m.next = w.now() + span(K.ring); const ph = state.phones[Math.floor(w.rnd() * state.phones.length)]; if (ph && !ph.ring) { ph.ring = w.now() + K.rings; ph.his = w.rnd() < K.his; } }
      for (const ph of state.phones) if (ph.ring && w.now() > ph.ring) ph.ring = 0;
      // who he comes at: somebody who has heard him breathe, on sight, in front of him
      if (m.phase !== "drag") for (const q of w.players) { if (q.level !== m.level || q.out || q.dead || q.opHeard !== m.level || q.held) continue; const d = Math.hypot(q.x - m.x, q.y - m.y), off = Math.abs(Math.atan2(Math.sin(Math.atan2(q.y - m.y, q.x - m.x) - m.dir), Math.cos(Math.atan2(q.y - m.y, q.x - m.x) - m.dir)));
        if (d < K.sees && off < 1.2 && w.open(m.level, m.x, m.y, q.x, q.y) && m.phase !== "hunt") { Object.assign(m, { phase: "hunt", prey: q.id, t: 0 }); scared(q); if (!m.seen[q.id]) { m.seen[q.id] = true; closeup(q, 48); } events.push({ type: "operator", who: q.id }); } }
      if (m.phase === "drag") { const q = w.players[m.prey]; if (!q || q.dead || q.out || !q.held || q.held.by !== "operator") { Object.assign(m, { phase: "walk", t: 0, path: [] }); if (q && q.held && q.held.by === "operator") q.held = null; return; }
        if ((q.held.struggle || 0) >= 1) { q.held = null; Object.assign(m, { phase: "walk", t: 0, path: [], rest: 4 }); events.push({ type: "letgo", who: q.id }); return; } q.held.struggle = Math.max(0, (q.held.struggle || 0) - dt * .3);
        // back along the wire toward the board, with him
        const g = m.wire[m.wire.length - 1], d = Math.hypot(g[0] - q.x, g[1] - q.y); if (d < .3 && m.wire.length > 1) m.wire.pop(); else { const s2 = Math.min(d, K.drag * dt), xy = w.settle(l, q.x + (g[0] - q.x) / Math.max(d, 1e-3) * s2, q.y + (g[1] - q.y) / Math.max(d, 1e-3) * s2); if (xy) [q.x, q.y] = xy; }
        m.x = q.x + Math.cos(m.dir) * .5; m.y = q.y + Math.sin(m.dir) * .5; m.dir = Math.atan2(m.wire[m.wire.length - 1][1] - m.y, m.wire[m.wire.length - 1][0] - m.x); m.len = trail(m);
        if (m.t > K.every) { m.t = 0; w.hurt(q, R.blow, m.dir + Math.PI); if (q.dead) { closeup(q, 48); q.held = null; } } return; }
      if (m.phase === "hunt") { const q = w.players[m.prey]; if (!q || q.dead || q.out || q.level !== m.level || q.opHeard !== m.level || m.t > 60) { Object.assign(m, { phase: "walk", t: 0, path: [] }); return; }
        m.think = (m.think || 0) - dt; if (m.think <= 0) { m.think = .4; m.path = w.route(l, m.x, m.y, q.x, q.y, false); } walkWire(m, l, dt, K.chase);
        if (Math.hypot(q.x - m.x, q.y - m.y) < .7 && !m.rest) { q.held = { by: "operator", struggle: 0 }; q.vx = q.vy = 0; q.into = null; Object.assign(m, { phase: "drag", t: 0 }); sound("wire-leg", m.level, q.x, q.y); events.push({ type: "wired", who: q.id }); } return; }
      // back at his board every few minutes; otherwise walking his corridors
      if (m.phase === "sit") { m.dir = m.ba + Math.PI; if (m.t > K.sit) Object.assign(m, { phase: "walk", t: 0, path: [], home: w.now() + span(K.home) }); return; }
      if (m.phase === "home") { if (Math.hypot(m.x - m.bx, m.y - m.by) < 1) { Object.assign(m, { phase: "sit", t: 0 }); return; } if (!m.path.length) m.path = w.route(l, m.x, m.y, m.bx - Math.cos(m.ba) * .6, m.by - Math.sin(m.ba) * .6, false); walkWire(m, l, dt, K.walk); return; }
      if (w.now() > m.home) { Object.assign(m, { phase: "home", path: [] }); return; }
      if (!m.path.length) wander(m, l, m.key, 14); walkWire(m, l, dt, K.walk);
    }
    const trail = m => { let s2 = 0; for (let i = 1; i < m.wire.length; i++) s2 += Math.hypot(m.wire[i][0] - m.wire[i - 1][0], m.wire[i][1] - m.wire[i - 1][1]); return s2 + Math.hypot(m.x - m.wire[m.wire.length - 1][0], m.y - m.wire[m.wire.length - 1][1]); };
    /* A step with the wire behind him: it is laid where he walks and taken up where he walks back over it, and he cannot
       go past 70 m of it. */
    function walkWire(m, l, dt, v) {
      const K = MOBS.operator, x0 = m.x, y0 = m.y, went = step(m, l, dt, v); if (!went) return;
      const last = m.wire[m.wire.length - 1], prev = m.wire[m.wire.length - 2];
      if (prev && Math.hypot(m.x - prev[0], m.y - prev[1]) < .4) m.wire.pop(); else if (Math.hypot(m.x - last[0], m.y - last[1]) > .5) m.wire.push([m.x, m.y]);
      m.len = trail(m); if (m.len > K.wire) { m.x = x0; m.y = y0; m.wire.pop(); m.len = trail(m); m.path = []; if (!m.taut) { m.taut = true; sound("wire-taut", m.level, m.x, m.y); events.push({ type: "taut", level: m.level }); } } else m.taut = false;
    }
    /* E by a phone: answer it if it rings (and if it is him, you hear him breathe); otherwise wind the crank and ask for a
       number, which the page asks for in words and then calls `dial` with what was typed. */
    function phoneBy(p) { return state.phones.find(ph => ph.level === p.level && Math.hypot(ph.x - p.x, ph.y - p.y) < 1.2); }
    function answer(p) {
      const ph = phoneBy(p); if (!ph) return null; sound("phone-pickup", ph.level, ph.x, ph.y);
      if (ph.ring) { const his = ph.his; ph.ring = 0; if (his) { p.opHeard = p.level; sound("operator-breathing", ph.level, ph.x, ph.y, p.id); events.push({ type: "breathing", who: p.id }); return "breathing"; } sound("phone-nobody", ph.level, ph.x, ph.y, p.id); events.push({ type: "nobody", who: p.id }); return "nobody"; }
      sound("phone-crank", ph.level, ph.x, ph.y); p.asked = { who: "phone", from: ph.num }; events.push({ type: "dial", who: p.id, num: ph.num, name: ph.name }); return "dial";
    }
    function dial(p, typed) {
      if (!p.asked || p.asked.who !== "phone") return null; p.asked = null; const n = parseInt(String(typed).replace(/\D/g, ""), 10), ph = state.phones.find(q => q.num === n && q.level === p.level);
      if (!ph) { events.push({ type: "nonumber", who: p.id }); return "none"; } sound("phone-connect", p.level, p.x, p.y); ph.ring = w.now() + MOBS.operator.rings; ph.his = false; events.push({ type: "ringing", who: p.id, num: n }); return "ringing";
    }
    /* What goes on, for the page to keep a sound going while it does: phones ringing, his line hum and steps, the wire. */
    function going(L) {
      const o = []; for (const ph of state.phones) if (ph.level === L && ph.ring) o.push({ id: "ring" + ph.num, name: "phone-ring", x: ph.x, y: ph.y });
      for (const m of state.operator) if (m.level === L) { o.push({ id: "op-hum", name: "operator-hum", x: m.x, y: m.y }); o.push({ id: "board", name: "switchboard", x: m.bx, y: m.by });
        if (m.phase === "walk" || m.phase === "home") { o.push({ id: "op-steps", name: "operator-steps", x: m.x, y: m.y }); o.push({ id: "op-wire", name: "wire-drag", x: m.x, y: m.y }); }
        if (m.phase === "hunt") { o.push({ id: "op-run", name: "operator-run", x: m.x, y: m.y }); o.push({ id: "op-wire", name: "wire-drag", x: m.x, y: m.y }); }
        if (m.phase === "drag") o.push({ id: "op-drag", name: "dragged", x: m.x, y: m.y }); }
      for (const m of state.ankou) if (m.level === L && m.phase === "walk") o.push({ id: "cart" + (m.id || ""), name: "cart-creak", x: m.cx, y: m.cy });
      return o;
    }

    /* ---- every step ---- */
    function tick(dt) {
      const t = now();
      for (const m of state.buried.slice()) tickBuried(m, dt);
      for (const m of state.swallower.slice()) tickSwallower(m, dt);
      for (const m of state.wax.slice()) tickWax(m, dt);
      for (let L = 1; L < w.levels.length; L++) if (w.players.some(q => q.level === L && !q.out)) claim(L);
      tickSeven(dt); tickWalls(dt); tickReader(dt); tickHaunts(dt); tickCataphiles(dt); tickAcolytes(dt); tickAnkou(dt); tickWasher(dt); tickHooded(dt); tickPriest(dt); tickDemon(dt); tickHums(dt); tickUneasy(dt); tickReds(dt); tickWisps(dt); tickBorrowed(dt); tickChoir(dt); tickVoisin(dt); tickPoison(); tickLady(dt); tickOperator(dt);
      for (let i = state.candles.length; i--;) if (t > state.candles[i].gone) state.candles.splice(i, 1);
      for (let i = state.breath.length; i--;) if (t - state.breath[i].t > 2) state.breath.splice(i, 1);
      for (let i = state.chalk.length; i--;) if (t - state.chalk[i].t > 6) state.chalk.splice(i, 1);
      for (let i = state.drops.length; i--;) if (t - state.drops[i].t > 600) state.drops.splice(i, 1);
      for (const p of w.players) {
        if (p.out || p.dead) continue; const c = clock(p);
        if (!below(p) || after(p) || t < c.due) continue;   // anywhere, somebody's district too (Ric, 2026-12-02, once most of the second floor was lived in)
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
      for (const c of state.candles) if (c.level === level && now() < c.out) o.push({ x: c.x, y: c.y, r: 1.3, i: .3, c: 2, s: (c.x * 3.1) % 1 });
      for (const m of state.reader) if (m.level === level && m.phase !== "dead") o.push({ x: m.x, y: m.y, r: 2.6, i: .5, c: 2, s: .77 });
      for (const m of state.lady) if (m.level === level) o.push({ x: m.x, y: m.y, r: 1.6, i: .35, c: 1, s: 0 });
      for (const m of state.hooded) if (m.level === level && !m.dead) o.push({ x: m.x, y: m.y, r: 1.8, i: .3, c: 2, s: .63 });   // a shaded lantern each, seen before they see you (Ric, 2026-12-02)   // a little cold light of her own
      for (const m of state.choir) if (m.level === level && (m.phase === "sing" || m.phase === "look" || m.phase === "shut" || m.phase === "after")) o.push({ x: m.x, y: m.y, r: m.R + 1, i: .6, c: 2, s: .9 });
      for (const m of state.wisps) if (m.level === level && m.phase === "light") o.push({ x: m.x, y: m.y, r: 2.4, i: .55, c: 3, s: .2 });
      for (const m of state.priest) if (m.level === level) o.push({ x: m.x - Math.cos(m.door) * .5, y: m.y - Math.sin(m.door) * .5, r: 3, i: .55, c: 3, s: 0 });   // the altar's candles, with no flicker
      for (const c of state.crosses) if (c.level === level && now() < c.t + 180) o.push({ x: c.x, y: c.y, r: c.big ? 3.5 : 1.6, i: c.big ? .7 : .35 * (1 - Math.max(0, now() - c.t) / 180), c: 0, s: .5 });
      for (const m of state.cataphiles) if (m.level === level && m.phase !== "flee") o.push({ x: m.x, y: m.y, r: 2.6, i: .4, c: 3, s: m.s });   // their headlamps
      for (const c of state.niches) if (c.level === level && !c.out && now() - c.t < MOBS.acolyte.burn) o.push({ x: c.x, y: c.y, r: 1.3, i: .3 * (1 - .5 * (now() - c.t) / MOBS.acolyte.burn), c: 2, s: (c.x * 5.3) % 1 });
      return o;
    }
    /* Everything above that changes as the world goes on, as plain data, and put back into the same objects (multiplayer,
       2026-12-01: somebody joining a game already going is handed the world as it stands; core.js `save`). The objects
       stay the ones the functions above hold, so only their contents are replaced. */
    const put = (o, v) => { for (const k of Object.keys(o)) delete o[k]; Object.assign(o, v); };
    const save = () => ({ state, small, seat, claimed, owned: [...owned], touch: [...touch] });
    function load(s) {
      for (const k of Object.keys(state)) state[k].splice(0, state[k].length, ...(s.state[k] || []));
      put(small, s.small); put(seat, s.seat); put(claimed, s.claimed);
      owned.clear(); for (const [k, v] of s.owned) owned.set(k, v); touch.clear(); for (const [k, v] of s.touch) touch.set(k, v);
    }
    /* The visitors that touch the ground for somebody walking: wax a man melted into, and the swallower's patch. */
    return { save, load, dial, going, phoneBy, cataBy, speak, choose, humsAt, visitUneasy: (p, k) => k === "red" ? red(p) : k === "wisp" ? wisp(p) : borrowed(p), struggle, MOBS, state, tick, scared, free, enter, landed, lights, after, can, clock, ownerAt, searchables, seat: () => { for (let L = 1; L < w.levels.length; L++) claim(L); return seat; }, struck, haunt, touch, visit: (p, v) => v === "thing" ? w.place(p) : v === "buried" ? buried(p) : v === "swallower" ? swallower(p) : v === "wax" ? wax(p) : false, smallThing, doSmall: (k, p) => doSmall(k, p, w.levels[p.level], p.look) };
  }
  return { create, MOBS, VISITORS, SMALL };
});
