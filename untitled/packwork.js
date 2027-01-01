"use strict";
/* Packing a parachute with his own hands: the skydiving main, its reserve, or the BASE rig (KITS in packgame.js). Ric, 2026-12-31: "We need to use the actual models. So the camera will go from behind the character to above the actual parachute. And then worked from there", and
   "They guy should walk over to do all those pay close attention to the animation".
   No page and no graphics in here. packgame.js has the rules; this says where he stands or kneels for each step, where his fists are, what the canopy, the container and the small things look like, and where the eye is. body.js moves
   him by it, land.js draws it, editor.js passes on the pointer.

   HIS HAND DOES IT, NOT THE POINTER. The pointer says where his hand is to go. The hand gets there at the speed a hand goes, takes hold, and the rules are told where the hand is. Nothing moves that he isn't touching.

   Where things are: metres [r, f, up], as in packing.js: f from the tail of the laid out canopy toward the container, r square to it. The container lies on its front with its top to the canopy, so r is his LEFT when he wears it.
   A step's table (packgame.js, 1000 by 640) is laid on the real thing: `at` is its middle, `x` and `y` which way its two sides go, `s` metres to a unit. Every size and place here is judged. */
const PackWork = (() => {
  const Game = typeof PackGame === "object" ? PackGame : require("./packgame.js");
  const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t); return t * t * (3 - 2 * t); }, TAU = 2 * Math.PI, len = (v) => Math.hypot(...v), add = (a, b, k = 1) => a.map((v, i) => v + b[i] * k);
  const EDGE = 1.35, LONG = 0.85, RIG = [2.6, 1.72], HOLD = [1.5, 1.22], BAG = [0.30, 0.27, 0.11], UNIT = LONG / 390, PILOT = [-0.95, 1.9, 0.05], NOD = 0.14, FAST = 2.4;
  const L = [-1, 0], R = [1, 0], UP = [0, -1], ON = [0, 1];
  /* stand: where he is [r, f], which way he faces (0 along f, 90 along r), and whether he kneels. bow: how far he bends, standing. eye: what is looked at, and from where, about it. hand: how high his hand works.
     The eye always has the canopy's end of things up the screen, so it never spins round between two steps */
  const PLACES = {
    lay: { at: [0, 1.75, 0.1], x: L, y: ON, s: 0.0048, stand: [0, 2.0, 0], eye: [[0, 1.7, 0.2], [0, 1.5, 4.3]], hand: 0.6 },
    toggles: { at: [0, RIG[0] - 0.64, 0.05], x: L, y: ON, s: 0.001, stand: [-0.62, RIG[0] - 0.72, 90], down: true, eye: [[0.02, RIG[0] - 0.62, 0.05], [0.10, 0.34, 0.92]], hand: 0.05 },
    lines: { at: [0, 1.795, 0.35], x: L, y: ON, s: 0.0019, stand: [-0.46, 2.2, 180], bow: 0.3, eye: [[0, 1.75, 0.35], [0.35, 0.85, 1.75]], hand: 0.42 },
    cells: { at: [0, HOLD[0], HOLD[1]], x: R, y: UP, s: 0.001, stand: [-0.50, HOLD[0] - 0.06, 90], bow: 0.12, eye: [[0.06, HOLD[0], HOLD[1]], [0.14, 0.62, 0.72]], hand: 0.05 },
    split: { at: [0, HOLD[0] - 0.02, HOLD[1]], x: L, y: UP, s: 0.0009, stand: [-0.50, HOLD[0] - 0.06, 90], bow: 0.12, eye: [[0.03, HOLD[0], HOLD[1]], [0.22, 0.42, 1.0]], hand: 0.03 },
    cocoon: { at: [0, HOLD[0], HOLD[1]], x: R, y: UP, s: 0.001, stand: [-0.52, HOLD[0] - 0.08, 90], bow: 0.12, eye: [[0.0, 1.32, 0.8], [0.35, 0.75, 1.55]], hand: 0.03 },
    cock: { at: [PILOT[0] + 0.42, PILOT[1], 0.05], x: R, y: ON, s: 0.001, stand: [PILOT[0] + 0.46, PILOT[1] - 0.62, 0], down: true, eye: [[PILOT[0] + 0.34, PILOT[1] + 0.02, 0.05], [0.06, 0.82, 0.86]], hand: 0.05 },
    press: { at: [0, 0.93, 0.16], x: R, y: UP, s: 0.0021, stand: [0, 0.53, 0], via: [-0.66, 0.2], down: true, eye: [[0, 0.95, 0.1], [0.30, 1.05, 1.25]], hand: 0.05 },
    sfold: { at: [-0.1526, 0.947, 0.12], x: L, y: UP, s: UNIT, stand: [-0.54, 0.92, 90], via: [-0.66, 0.2], down: true, eye: [[0, 0.98, 0.1], [0.15, 0.50, 1.25]], hand: 0.08 },
    sides: { at: [0, 0.95, 0.10], x: R, y: UP, s: 0.002, stand: [0, 0.53, 0], via: [-0.66, 0.2], down: true, eye: [[0, 0.95, 0.1], [0.10, 0.70, 1.55]], hand: 0.08 },
    pocket: { at: [0, EDGE - 0.02, 0.15], x: L, y: ON, s: 0.001, stand: [-0.60, EDGE - 0.02, 90], via: [-0.66, 0.2], down: true, eye: [[0, EDGE, 0.12], [0.06, 0.34, 0.76]], hand: 0.05 },
    folds: { at: [0, 1.45, 0.12], x: L, y: UP, s: 0.0016, stand: [-0.56, 1.45, 90], down: true, eye: [[0, 1.45, 0.1], [0.12, 0.50, 1.25]], hand: 0.10 },
    spring: { at: [-0.012, RIG[1] - 0.13, 0.10], x: R, y: ON, s: 0.001, stand: [-0.60, RIG[1] - 0.12, 90], down: true, eye: [[-0.06, RIG[1] - 0.10, 0.12], [0.10, 0.42, 0.86]], hand: 0.16 },
    bands: { at: [0, EDGE + 0.02, 0.10], x: L, y: ON, s: 0.0007, stand: [-0.60, EDGE - 0.02, 90], down: true, eye: [[0, EDGE + 0.02, 0.08], [0.06, 0.28, 0.62]], hand: 0.04 },
    into: { at: [-0.144, RIG[1] + 0.024, 0.12], x: L, y: ON, s: 0.0018, stand: [-0.53, RIG[1] - 0.22, 90], down: true, eye: [[0, 1.58, 0.1], [0.12, 0.50, 1.25]], hand: 0.12 },
    close: { at: [-0.012, RIG[1] + 0.05, 0.16], x: L, y: ON, s: 0.00075, stand: [-0.62, RIG[1] + 0.05, 90], down: true, eye: [[0, RIG[1] + 0.06, 0.12], [0.08, 0.32, 0.72]], hand: 0.06 },
    stow: { at: [-0.29, RIG[1] + 0.13, 0.10], x: R, y: ON, s: 0.001, stand: [-0.74, RIG[1] + 0.06, 90], down: true, eye: [[-0.22, RIG[1] + 0.14, 0.1], [0.20, 0.62, 0.72]], hand: 0.05 },
  };
  /* The reserve has the top half of its container, so what is done there is done that much nearer the canopy. The BASE rig's pouch is lower than the skydiving rig's */
  const moved = (P, df) => ({ ...P, at: [P.at[0], P.at[1] + df, P.at[2]], stand: [P.stand[0], P.stand[1] + df, P.stand[2]], eye: [[P.eye[0][0], P.eye[0][1] + df, P.eye[0][2]], P.eye[1]] }), HIGH = -0.18;
  const OWN = { main: PLACES, base: { ...PLACES, stow: moved(PLACES.stow, 0.05) }, reserve: { ...PLACES, into: moved(PLACES.into, HIGH), close: moved(PLACES.close, HIGH) } };
  /** The table's own point for a place, and a place for the table's point. */
  const place = (P, p, up = 0) => { const a = (p.x - 500) * P.s, b = (p.y - 320) * P.s; return [P.at[0] + P.x[0] * a + P.y[0] * b, P.at[1] + P.x[1] * a + P.y[1] * b, P.at[2] + up]; };
  const point = (P, q) => { const d = [q[0] - P.at[0], q[1] - P.at[1]]; return { x: 500 + (d[0] * P.x[0] + d[1] * P.x[1]) / P.s, y: 320 + (d[0] * P.y[0] + d[1] * P.y[1]) / P.s }; };

  /** k: where it is laid out (body.js, layOut): { at, yaw, slope }. wing: about where the middle of the canopy lies now, [r, f]. on: sounds. */
  function make(k, wing = [0, 0.9], on = () => {}, kit = "main") {
    const PLACES = OWN[kit], BASE = kit === "base", TOP = kit === "reserve", HALF = TOP ? HIGH : 0, blank = {}, g = Game.make((what) => on(what), kit), cy = Math.cos(k.yaw), sy = Math.sin(k.yaw), of = (id) => { const i = g.steps.findIndex((s) => s.id === id); return i < 0 ? blank[id] ||= Game.ALL[Game.ORDER.indexOf(id)].start(g.K) : g.states[i]; },      // a step this kit has not got stays as it starts
      id = () => g.step.id, P = () => PLACES[id()];
    const me = { g, kit, place: () => PLACES[g.step.id], done: false, ready: false, grip: 0, clock: 0 };
    // --- the real places of things at the start of each step, where they are not the table's own
    { const s = of("lay"), P = PLACES.lay, w = point(P, [clamp(wing[0], -1.6, 1.6), clamp(wing[1], 0.75, 1.5)]); s.rig = point(P, [0.55, RIG[0]]); s.wing = { x: w.x, y: clamp(w.y, 90, 300) }; if (Math.abs(s.wing.x - s.rig.x) < 120) s.wing.x = s.rig.x + 190; }
    const fresh = () => { if (id() === "lay") { me.laid = 0; } if (id() === "sfold") g.state.bag = { x: 606, y: 178 }; if (id() === "into") { g.state.bag = point(PLACES.into, [0, EDGE - NOD]); } if (id() === "stow") g.state.at = { x: 330, y: 330 }; if (id() === "cells" || id() === "split" || id() === "cocoon") me.up = 1; };
    me.laid = 0; me.up = 0;
    // --- his hand: where on the table it is, and what the pointer wants of it. phase: "" idle, "go" on its way to take hold, "hold"
    let aim = { x: 500, y: 320 }, want = { ...aim }, phase = "", let_ = false, path = [], hand = { ...aim }, seen = false, side = "r";
    /** The pointer, as a line from the eye: o where the eye is on the map, d which way. */
    me.look = (o, d) => {
      const at = [o[0] - k.at[0], o[1] - k.at[1], o[2] - k.at[2]], q = [cy * at[0] + sy * at[2], sy * at[0] - cy * at[2], at[1] - k.slope[0] * at[0] - k.slope[1] * at[2]], w = [cy * d[0] + sy * d[2], sy * d[0] - cy * d[2], d[1] - k.slope[0] * d[0] - k.slope[1] * d[2]], h = P().at[2]; if (w[2] > -0.05) return;
      const t = (h - q[2]) / w[2], p = point(P(), add(q, w, t)); aim = { x: clamp(p.x, -60, 1060), y: clamp(p.y, -60, 700) }; seen = true; if (phase && !let_) { const last = path.at(-1) || hand; if (Math.hypot(aim.x - last.x, aim.y - last.y) > 2) path.push(aim); }
    };
    me.press = () => { if (g.over || !me.ready || phase) return false; phase = "go"; let_ = false; want = { ...aim }; path = [want]; return true; };
    me.release = () => { if (phase && !let_) { let_ = true; me.drop = { ...aim }; } };      // let go before he has walked over to it, he still picks it up and takes it there
    const stop = () => { if (phase === "hold") g.up(hand); phase = ""; let_ = false; path = []; };
    me.next = () => { if (g.over) return; stop(); g.next(); if (!g.over) fresh(); me.ready = false; me.new = 3; seen = false; hand = { ...hand }; const h = P(); hand = point(h, fist); if (!isFinite(hand.x)) hand = { x: 500, y: 320 }; };
    me.again = () => { if (g.over) return; stop(); g.again(); fresh(); };
    me.stops = () => { stop(); me.ready = false; };

    // --- what it all looks like. v: each thing eased to where it should be, so nothing jumps between two steps
    const v = { hang: 0, narrow: 0, wrap: 0, slack: 1, run: 0, out: 0, rig: [0.55, RIG[0], 0], bag: [0, EDGE - NOD, 0], turn: 0, press: 0, spread: 0, tail: 0, shut: [0, 0, 0, 0], pilot: [...PILOT], bunch: 0.42, stowed: 0, near: 0, L: [0, HOLD[0], HOLD[1]], sides: [0, 0], fold: 0, cover: 0 }, cells = Array.from({ length: 9 }, () => [0, 0, 0]), parts = { LA: 0, LB: 0, LC: 0, RA: 0, RB: 0, RC: 0 };
    let fist = [0, 1.6, 0.6], other = [-0.2, 1.6, 0.6]; me.v = v;
    const to = (key, goal, dt, r = 7) => { const w = 1 - Math.exp(-dt * r); v[key] = Array.isArray(goal) ? v[key].map((a, i) => mix(a, goal[i], w)) : mix(v[key], goal, w); };
    const past = (n) => g.over || Game.ORDER.indexOf(id()) > Game.ORDER.indexOf(n), STOWS = BASE || TOP ? "pocket" : "bands", shutAll = () => g.K.flaps ? g.K.flaps.every((i) => v.shut[i] > 0.93) : v.shut.every((q) => q > 0.93), now = (n) => !g.over && id() === n;
    /** Where the bag lies, once the cloth is folded: what it is lifted by goes with how far his hand has it. */
    const bagAt = () => { if (BASE) return [0, EDGE - NOD, 0]; if (past("into")) return [v.rig[0] - 0.012, v.rig[1] + 0.055 + HALF, 0.035]; if (now("into")) { const s = g.state, q = place(PLACES.into, s.bag), far = Math.abs(q[1] - (v.rig[1] + 0.055 + HALF)); return [q[0], q[1], s.held ? 0.20 : far < 0.1 || s.in ? 0.035 : 0]; } return [0, EDGE - NOD, 0]; };

    /** Where he is wanted: [r, f], which way he faces (radians, on the map), whether he kneels, how far he bends. pos: where he is, [r, f]. */
    me.stand = (pos) => {
      if (g.over) return { at: [-0.62, 1.2], yaw: k.yaw, down: false, bow: 0 }; const h = P(); let at = h.stand.slice(0, 2), face = h.stand[2];
      if (now("lay")) { const s = g.state, what = s.held || me.goes; if (phase && what) { const q = place(h, phase === "hold" ? want : s[what]); at = what === "rig" ? [q[0], q[1] - 0.46] : [q[0] - 0.30, q[1] + 0.52]; face = what === "rig" ? 0 : 180; } else if (pos) { at = me.stays || at; } if (phase) me.stays = at; }
      if (now("lines")) at[1] = place(h, hand)[1] + 0.10;
      if (h.via && !me.went) { if (pos && Math.hypot(pos[0] - h.via[0], pos[1] - h.via[1]) > 0.3 && (me.viaFor !== id() || !me.passed)) { me.viaFor = id(); me.passed = false; if (pos[0] < -0.4 && (id() === "sfold" || id() === "pocket") && pos[1] > 0.5 || Math.hypot(pos[0] - h.stand[0], pos[1] - h.stand[1]) < 0.3) me.passed = true; else at = h.via; } else { me.viaFor = id(); me.passed = true; } }
      return { at, yaw: k.yaw + face * Math.PI / 180, down: !!h.down && at !== h.via, bow: now("lay") ? (phase === "go" && me.took ? 0.95 : 0) : now("cocoon") ? mix(h.bow, 0.95, ease(g.state.laid)) : h.bow || 0, passing: at === h.via };
    };
    /** Once a frame. pos: where he is, [r, f]. there: he is at his place, turned to it, and down on his knees if he should be. */
    me.step = (dt, pos, there) => {
      me.clock += dt; if (me.new > 0) { me.new--; there = false; } if (g.over) { me.ready = false; me.done = true; } else if (now("lay")) lays(dt, pos); else {
        me.ready = there; const h = P(), s = g.state; if (phase && !there && !now("lines")) stop();
        if (there || now("lines")) {
          // everything the pointer drew is gone over in order, however late the hand comes to it: a quick circle is still a circle. The further behind it is, the faster it goes, up to a point
          const most = (now("lines") ? 0.75 : FAST) / h.s * dt; if (phase !== "hold") { const goal = phase ? want : seen ? aim : hand, d = [goal.x - hand.x, goal.y - hand.y], far = Math.hypot(...d), w = far > 1e-6 ? Math.min(1 - Math.exp(-dt * 22), most / far) : 1; hand = { x: hand.x + d[0] * w, y: hand.y + d[1] * w }; if (phase && far * (1 - w) * h.s < 0.008) { hand = { ...want }; g.down(hand); phase = "hold"; path.shift(); } }
          else { let left = 0, at = hand; for (const q of path) { left += Math.hypot(q.x - at.x, q.y - at.y); at = q; } let go = Math.min(most, Math.max(left * (1 - Math.exp(-dt * 22)), 1)); while (path.length && go > 0) { const q = path[0], d = Math.hypot(q.x - hand.x, q.y - hand.y); if (d <= go) { hand = { ...q }; go -= d; path.shift(); } else { hand = { x: hand.x + (q.x - hand.x) * go / d, y: hand.y + (q.y - hand.y) * go / d }; go = 0; } g.move(hand); } if (let_ && !path.length) { g.up(hand); phase = ""; let_ = false; } }
        }
      }
      shows(dt, pos); hands(dt, pos);
    };
    /* Laying it out is done on his feet: he goes to the thing, picks it up, and carries it where the pointer says. What he has is where he is, and not where the pointer is. */
    function lays(dt, pos) {
      const h = P(), s = g.state; me.ready = true;
      if (phase === "go" && !me.goes) { const d = (q) => Math.hypot(q.x - want.x, q.y - want.y); me.goes = d(s.wing) < 170 ? "wing" : d(s.rig) < 110 ? "rig" : null; if (!me.goes) { phase = ""; return; } }
      const where = me.stand(pos).at, off = Math.hypot(where[0] - pos[0], where[1] - pos[1]);
      if (phase === "go" && off < 0.16) { me.took = (me.took || 0) + dt; if (me.took > 0.55) { g.down({ ...s[me.goes] }); phase = "hold"; me.took = 0; want = { ...(let_ ? me.drop : aim) }; } }
      else if (phase === "hold") {
        want = { ...(let_ ? me.drop : aim) }; const what = s.held, was = { ...s[what] }, q = what === "rig" ? [pos[0], pos[1] + 0.46] : [pos[0] + 0.30, pos[1] - 0.52], p = point(h, q); hand = p; g.move(p); if (what === "wing") me.laid = clamp(me.laid + Math.hypot(s.wing.x - was.x, s.wing.y - was.y) * h.s / 0.9);
        if (let_ && off < 0.12) { g.up(p); phase = ""; let_ = false; me.goes = null; }
      }
    }
    function shows(dt, pos) {
      const s = g.state, h = P(), lay = of("lay"), w = PLACES.lay;
      if (now("lay")) { const r = place(w, lay.rig), c = place(w, lay.wing), up = lay.held === "rig" ? 0.42 : 0; v.rig = [r[0], r[1], mix(v.rig[2], up, 1 - Math.exp(-dt * 7))]; v.bag = [c[0], c[1] + 0.285, 0]; v.L = [c[0], c[1] + 0.46, 0.62]; to("tail", lay.held === "wing" ? 1 : 0, dt); }
      else { to("tail", 0, dt); const near = past(STOWS) ? 1 : now("pocket") ? of("pocket").folds.length / Game.STOWS : now("bands") ? of("bands").stows.filter((t) => t.through).length / 4 : 0; to("rig", [0, mix(RIG[0], RIG[1], ease(near)), 0], dt, 3); to("bag", bagAt(), dt, now("into") && s.held ? 22 : 9); if (!now("cocoon")) to("L", [0, HOLD[0], HOLD[1]], dt); }
      const c = of("cocoon"), ln = of("lines"); if (now("cocoon")) { const d = ease(c.laid); v.L = [0, mix(HOLD[0], EDGE, d), mix(HOLD[1], 0.02, d)]; to("hang", 1 - d, dt, 14); } else to("hang", now("cells") || now("split") ? 1 : 0, dt, 3.5);
      to("narrow", past("split") && !BASE ? clamp(Math.abs(c.turns) / 1.6 + (past("cocoon") ? 0.35 : 0)) : 0, dt); to("wrap", c.turns, dt, 12); to("run", past("lines") ? 1 : now("lines") ? clamp((560 - ln.y) / 470) : 0, dt, 14); to("slack", past("lines") ? 0 : 1, dt, 3);
      of("cells").cells.forEach((q, i) => { const t = of("cells"), P = PLACES.cells; let d = [0, 0, 0]; if (now("cells")) { const at = t.held === i && t.at ? t.at : q === "hand" ? { x: Game.HAND[0] + 26, y: Game.HAND[1] - 32 + i * 8 } : { x: Game.ALL[3].where(t, i)[0], y: Game.ALL[3].where(t, i)[1] }, z = place(P, at, q === "slipped" && t.held !== i ? -0.10 : 0.02 + i * 0.003); d = add(z, v.L, -1); d[1] += q === "nose" && t.held !== i ? 0.05 : 0; d[2] += 0.05; } cells[i] = cells[i].map((a, j) => mix(a, d[j], 1 - Math.exp(-dt * (t.held === i ? 25 : 9)))); });
      for (const n in parts) parts[n] = mix(parts[n], past("lines") && !past("cocoon") ? of("split").out[n] * (now("cocoon") ? 1 - 0.6 * v.narrow : 1) : 0, 1 - Math.exp(-dt * 12)); to("spread", now("split") ? 1 : 0, dt);
      const pr = of("press"); to("press", past("cock") ? clamp(1.25 * (1 - Game.ALL[Game.ORDER.indexOf("press")].left(pr))) : 0, dt);
      { const q = of("sides"); to("sides", [q.L, q.R], dt, 20); const f = of("folds"), c = of("close"); to("fold", (f.in[0] + f.in[1]) / 2, dt, 16); to("cover", c.pinned ? 1 : 0, dt, 5); }
      const b = of("into"); to("turn", past(STOWS) ? (b.turned ? 1 : 0) : 0, dt, 6); const bd = of("bands"); to("stowed", STOWS === "pocket" ? of("pocket").folds.length / Game.STOWS : past("sfold") ? bd.stows.reduce((n, t) => n + (t.through ? 1 : clamp((450 - t.y) / 200) * 0.5), 0) / 4 : 0, dt, 12);
      const cl = of("close"); for (let i = 0; i < 4; i++) { const f = Game.FLAPS[i], live = cl.held === i && cl.live, full = Math.hypot(f[0] - Game.MID[0], f[1] - Game.MID[1]), goal = cl.shut.includes(i) ? 1 : live ? clamp(1 - Math.hypot(cl.live.x - Game.MID[0], cl.live.y - Game.MID[1]) / full, 0, 0.97) : 0; v.shut[i] = mix(v.shut[i], goal, 1 - Math.exp(-dt * (live ? 20 : 8))); }
      const ck = of("cock"), st = of("stow"), sp = of("spring"), z = TOP && (past("into") || g.over) ? place(PLACES.spring, sp.at, sp.held === "it" ? 0.10 : sp.on ? -0.02 + 0.13 * (1 - sp.down) * (1 - 0.8 * Math.max(v.shut[2], v.shut[3])) : -0.07) : now("stow") || g.over ? place(PLACES.stow, st.at, st.held ? 0.07 : 0.0) : now("close") ? [-0.46, RIG[1] + 0.02, 0.05] : PILOT; to("pilot", z, dt, (now("stow") && st.held) || (now("spring") && sp.held) ? 20 : 4); to("bunch", TOP ? (past("into") ? 0.75 : 0.12) : BASE && !past("close") ? 0.12 : past("close") ? (st.in > 0 ? 1 : 0.12 + 0.40 * Math.min(2, st.folds + st.live * (st.held === "edge" ? 1 : 0))) : 0.42 * (1 - ck.pull), dt, 10);
    }
    /** Where his fists are. One does it; the other steadies what is being worked on. */
    function hands(dt, pos) {
      const h = P(), s = g.state; me.grip = phase === "hold" ? 1 : 0; let a, b;
      if (g.over) { a = b = null; }
      else if (now("lay")) { const what = s.held || (phase === "go" ? me.goes : null), low = what && !s.held; if (what === "rig") { const q = v.rig, z = low ? 0.14 : 0.62; a = [q[0] + 0.14, q[1] - 0.12, z]; b = [q[0] - 0.14, q[1] - 0.12, z]; } else if (what === "wing") { const q = low ? [v.bag[0], v.bag[1] + 0.12, 0.16] : v.L; a = [q[0] - 0.05, q[1], q[2]]; b = [q[0] + 0.12, q[1], q[2]]; } if (!a || Math.hypot(a[0] - pos[0], a[1] - pos[1]) > 0.95) a = b = null; }
      else {
        const lift = h.hand + (phase ? 0 : 0.05); a = place(h, hand, lift); let near = false;
        if (now("lines")) b = add(a, [-0.03, 0.22, -0.03]);
        else if (now("cells")) { b = place(h, { x: Game.HAND[0] + 20, y: Game.HAND[1] }, 0.0); near = true; }
        else if (now("split")) b = [v.L[0] - 0.10, v.L[1] - 0.10, v.L[2] - 0.05];
        else if (now("cocoon")) { b = [v.L[0] - 0.08, v.L[1], v.L[2] + 0.02]; if (s.held === "body") a = [v.L[0] - 0.02, v.L[1] - 0.16, v.L[2] + 0.04]; }
        else if (now("press")) { b = add(a, [0.17 * (a[0] > 0 ? -1 : 1), -0.03, 0.01]); if (!phase) { a = add(a, [0, 0, 0.06]); b = add(b, [0, 0, 0.06]); } }
        else if (now("toggles")) { const i = s.held ? s.held[0] : hand.x < 500 ? 0 : 1; b = place(h, { x: s.side[i].x - 26, y: Game.RING - 70 }, 0.05); }
        else if (now("cock")) b = place(h, { x: 408, y: 360 }, 0.03);
        else if (now("sfold")) b = s.held === "bag" ? add(a, [0, 0.22, 0]) : [-0.12, clamp(a[1] - 0.05, 0.75, 1.25), 0.2];
        else if (now("bands") || now("pocket")) b = [-0.14, EDGE - 0.10, 0.18];
        else if (now("sides")) b = add(a, [0, a[1] > 0.95 ? -0.20 : 0.20, 0]); else if (now("folds")) { b = add(a, [-0.15, 0, 0]); a = add(a, [0.02, 0, 0]); }
        else if (now("spring")) { if (s.held === "press" || s.on) a = add(a, [0, 0, -0.10 * s.down]); b = add(a, [0.11, 0.03, 0]); }
        else if (now("into")) { const q = v.bag; if (phase === "hold" && s.held) { a = [q[0] - 0.02, q[1] - 0.15, q[2] + 0.08]; b = [q[0] - 0.02, q[1] + 0.15, q[2] + 0.08]; } else b = [-0.22, v.rig[1] - 0.10 + HALF, 0.16]; }
        else if (now("close")) b = [-0.25, v.rig[1] - 0.06 + HALF, 0.13]; else if (now("stow")) b = s.held === "push" ? [-0.16, v.rig[1] + 0.12, 0.16] : [v.pilot[0] - 0.07, v.pilot[1] - 0.08, 0.13];
        if (!me.ready && !now("lines")) { a = b = null; }
        // which hand: whichever is on that side of him. It is not changed while he has hold of something
        if (a && b && !phase && !near) { const f = me.stand(pos).yaw - k.yaw, right = [Math.cos(f), -Math.sin(f)], d = (a[0] - b[0]) * right[0] + (a[1] - b[1]) * right[1]; if (Math.abs(d) > 0.06) side = d > 0 ? "r" : "l"; } if (near) side = "r";
      }
      me.free = !a; if (!a) { const f = me.stand(pos).yaw - k.yaw, d = me.stand(pos).down, q = (m) => [pos[0] + Math.sin(f) * 0.30 + Math.cos(f) * 0.16 * m, pos[1] + Math.cos(f) * 0.30 - Math.sin(f) * 0.16 * m, d ? 0.42 : 0.85]; me.fists = { r: q(1), l: q(-1) }; return; }
      fist = a; other = b; me.fists = side === "r" ? { r: a, l: b } : { r: b, l: a };
    }
    /** The eye, on the map: where it is and what it looks at. aspect: how wide the screen is for its height; a narrow one stands further off. */
    me.eye = (aspect = 1.6) => { const h = g.over ? PLACES.stow : P(), far = Math.max(1, 1.25 / aspect), [q, d] = h.eye, f = [...q]; if (now("lines")) f[1] = mix(f[1], place(h, hand)[1], 0.35); if (now("cocoon")) f[2] = mix(0.25, 1.0, v.hang); return { p: map(add(f, d, far)), at: map(f), fov: 0.95 }; };
    const map = me.map = ([r, f, up]) => { const x = cy * r + sy * f, z = sy * r - cy * f; return [k.at[0] + x, k.at[1] + k.slope[0] * x + k.slope[1] * z + up, k.at[2] + z]; };
    me.local = (p) => { const x = p[0] - k.at[0], z = p[2] - k.at[2]; return [cy * x + sy * z, sy * x - cy * z]; };
    /** For lay() in land.js, after the place itself (uPkA): uPkB to uPkD as packing.js has them, then its own. */
    me.shape = () => {
      const f = of("sfold"), on_ = !BASE && (past("sfold") || f.on), l1 = f.folds[0] ?? (f.folds.length === 0 ? f.live : 0), l2 = f.folds[1] ?? (f.folds.length === 1 ? f.live : 0), a1 = LONG - l1 * UNIT, a2 = a1 - l2 * UNIT, tail = v.tail;
      return [[now("lay") ? me.laid : 1, ...(BASE ? v.sides : [v.narrow, v.narrow]), v.press], [v.stowed, BASE ? v.fold : 0, shutAll() && past("close") ? 1 : 0, v.rig[1]], [...v.pilot, g.over || TOP && shutAll() ? 2 : Math.min(1.4, v.bunch)],
        [Math.max(v.hang, tail * 0.62), ...v.L], [v.wrap * v.hang, v.run, 114 * v.slack / 1000, v.rig[0]], [...v.bag, v.turn * Math.PI], [a1, ease(l1 / 60), a2, ease(l2 / 60)], [on_ && !BASE ? 1 : 0, STOWS === "pocket" ? 2 : 1, now("toggles") ? 1 : 0, v.spread], ["LA", "LB", "LC"].map((n) => parts[n]), ["RA", "RB", "RC"].map((n) => parts[n]), cells.flat()];
    };
    me.rigAt = () => v.rig; me.flaps = () => ({ kit, t: TOP ? [0, v.cover, v.shut[2], v.shut[3]] : v.shut, cover: v.cover, over: [0, 1, 2, 3].map((i) => Math.max(0, of("close").shut.indexOf(i))) }); me.pouched = () => g.over && kit === "main";
    me.mesh = () => things(me, g, v, { of, past, now, place, map, PLACES, BASE, TOP, HALF, STOWS, shutAll }); return me;
  }

  // --- the small things there is no model of: risers and toggles laid out, the bag, its rubber bands, the kill line, the tag and the pin
  function things(me, g, v, { of, past, now, place, map, PLACES, BASE, TOP, HALF, STOWS, shutAll }) {
    const p = [], n = [], c = [], u = [], kind = [], tri = [], BLACK = [0.022, 0.022, 0.025], TAPE = [0.10, 0.095, 0.09], PALE = [0.42, 0.40, 0.36], STEEL = [0.55, 0.55, 0.56], RED = [0.42, 0.03, 0.025], GREEN = [0.05, 0.30, 0.10], RUBBER = [0.33, 0.25, 0.15], BLUE = [0.035, 0.085, 0.16];
    const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit = (a) => { const l = len(a) || 1; return a.map((x) => x / l); };
    const put = (q, m, col, k, s, t) => { p.push(map(q)); n.push(m); c.push(col); kind.push(k); u.push([s, t]); return p.length - 1; };
    /** A tube, round or flat, along points. w, h: half its width and half its height; closed: a ring. */
    const tube = (pts, w, h, col, k = 6, closed = false, sides = 8) => { const N = pts.length, first = p.length; let far = 0; for (let i = 0; i < N; i++) { const a = pts[closed ? (i + N - 1) % N : Math.max(0, i - 1)], b = pts[closed ? (i + 1) % N : Math.min(N - 1, i + 1)], T = unit(add(b, a, -1)), S = unit(Math.abs(T[2]) > 0.95 ? cross(T, [0, 1, 0]) : cross(T, [0, 0, 1])), U = cross(S, T); if (i) far += len(add(pts[i], pts[i - 1], -1)); for (let j = 0; j < sides; j++) { const q = (j + 0.5) / sides * TAU, x = Math.cos(q), y = Math.sin(q), flat = h < w * 0.5, X = flat ? Math.sign(x) * Math.min(1, Math.abs(x) * 1.3) : x; put(add(add(pts[i], S, X * w), U, y * h), unit(add(S.map((e) => e * x * h), U, y * w)), col, k, far, j / sides * 0.05); } } for (let i = 0; i < (closed ? N : N - 1); i++) for (let j = 0; j < sides; j++) { const a = first + i * sides + j, b = first + i * sides + (j + 1) % sides, d = first + (i + 1) % N * sides + j, e = first + (i + 1) % N * sides + (j + 1) % sides; tri.push(a, d, b, b, d, e); } if (!closed) for (const e of [0, N - 1]) { const f = first + e * sides; for (let j = 1; j < sides - 1; j++) tri.push(f, f + (e ? j : j + 1), f + (e ? j + 1 : j)); } };
    /** A soft box: the bag. size: [r, f, up]; a: turned by this much. */
    const pillow = (at, size, a, col, k = 6) => { const N = 14, M = 14, ca = Math.cos(a), sa = Math.sin(a), pow = (x, e) => Math.sign(x) * Math.abs(x) ** e; for (const low of [1, -1]) { const first = p.length; for (let i = 0; i <= N; i++) for (let j = 0; j <= M; j++) { const x = i / N * 2 - 1, y = j / M * 2 - 1, e = Math.max(Math.abs(x), Math.abs(y)), z = (1 - e ** 6) ** 0.5 * (0.92 + 0.08 * Math.sin(x * 9 + y * 4) * Math.sin(y * 8)), q = [x * size[0] / 2, y * size[1] / 2, low * z * size[2] / 2], m = unit([pow(x, 5) * 1.4, pow(y, 5) * 1.4, low * (1.15 - e ** 5)]), rot = ([X, Y, Z]) => [X * ca - Y * sa, X * sa + Y * ca, Z]; put(add(at, rot(q)), rot(m), col, k, x * size[0], y * size[1]); } for (let i = 0; i < N; i++) for (let j = 0; j < M; j++) { const a = first + i * (M + 1) + j, b = a + 1, d = a + M + 1; low > 0 ? tri.push(a, d, b, b, d, d + 1) : tri.push(a, b, d, b, d + 1, d); } } };
    const ring = (at, r1, r2, axis, col, thin = 0.0016, k = 6, N = 22) => { const X = unit(Math.abs(axis[2]) > 0.9 ? [1, 0, 0] : cross(axis, [0, 0, 1])), Y = unit(cross(axis, X)); tube(Array.from({ length: N }, (_, i) => { const a = i / N * TAU; return add(add(at, X, Math.cos(a) * r1), Y, Math.sin(a) * r2); }), thin, thin, col, k, true, 6); };
    const bow = (a, b, sag, N = 12, side = [0, 0, 0]) => Array.from({ length: N + 1 }, (_, i) => { const t = i / N, k = 4 * t * (1 - t); return add([mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t) - sag * k], side, k); });

    // the two risers, side by side: the ring the brake line runs through, its loop, and the toggle
    if (now("toggles")) { const P = PLACES.toggles, s = g.state; s.side.forEach((t, i) => {
      const at = (x, y, z = 0) => place(P, { x, y }, z), m = i ? 1 : -1; tube(bow(at(t.x, 40), at(t.x, 640, 0.02), 0.01, 16), 0.018, 0.0022, BLACK, 6); tube([at(t.x, 226, 0.004), at(t.x, 274, 0.004)], 0.019, 0.0024, TAPE, 6); ring(at(t.x, Game.RING, 0.010), 0.010, 0.010, [0, 0, 1], STEEL, 0.0022, 7);
      const eye = Game.RING + t.pull - Game.EYE, end = at(t.x + m * 12, Game.RING + 60 + t.pull, 0.012); tube([at(t.x + 4, -60, 0.02), at(t.x + 2, eye < Game.RING ? eye : Game.RING, 0.014)], 0.0016, 0.0016, PALE, 7, false, 6); if (eye > Game.RING) tube([at(t.x, Game.RING, 0.014), at(t.x + 1, eye, 0.014)], 0.0016, 0.0016, PALE, 7, false, 6);
      ring(at(t.x, eye, 0.015), 0.007, 0.012, [0, 0, 1], PALE, 0.0018, 7, 14); const grip = t.tip ? at(t.tip.x, t.tip.y, 0.03) : t.stowed ? at(t.x, Game.RING, 0.016) : at(t.x + m * 110, 400, 0.012), low = add(grip, [0, 0.115, t.stowed ? 0 : 0.0]); tube(bow(at(t.x, eye + 12, 0.014), end, 0, 6), 0.0016, 0.0016, PALE, 7, false, 6); tube(bow(end, low, 0.004, 10, [0, 0.03, 0]), 0.0016, 0.0016, PALE, 7, false, 6);
      tube([add(grip, [0, -0.022, 0]), add(grip, [0, 0.004, 0])], 0.0055, 0.0035, STEEL, 7); tube(bow(add(grip, [0, 0.004, 0]), low, -0.006, 8), 0.0135, 0.0050, RED, 6);      // its peg, and the part he holds
    }); }
    // the slider he runs up the lines: a square of cloth with a grommet at each corner. The BASE rig has none
    if (!BASE && (now("lines") || (past("lines") && !past("cocoon")))) { const h = now("lines") ? me.fists.r && place(PLACES.lines, { x: g.state.x, y: g.state.y }, 0.33) : add(v.L, [0, 0.13, -0.34]); if (h) { const w = 0.085; tube(bow(add(h, [-w, 0, 0]), add(h, [w, 0, 0]), 0.012, 10), 0.055, 0.0018, BLUE, 6); for (const x of [-1, 1]) for (const y of [-1, 1]) ring(add(h, [x * w * 0.94, y * 0.044, 0.002]), 0.011, 0.011, [0, 0, 1], STEEL, 0.0026, 7, 14); } }
    // the tag on the tail
    if (now("cocoon")) { const s = g.state, t = place(PLACES.cocoon, s.tag, 0.02), foot = [v.L[0] - 0.02, v.L[1] - 0.10, v.L[2] - 0.30 * v.hang]; const w = s.front ? add(v.L, [Math.cos(s.a ?? 0) * 0.06, -Math.sin(s.a ?? 0) * 0.06, 0.02]) : t; tube(bow(foot, w, -0.01, 8), 0.02, 0.0015, BLUE, 6); tube([w, add(w, [0, -0.035, 0.004])], 0.012, 0.0016, RED, 6); }
    // the pilot chute's bridle, with the kill line inside it: a window shows its colored part once it is right through
    if (past("lay") && !past("stow") && !(TOP && past("into"))) { const pull = of("cock").pull, a = add(v.pilot, [0.03, 0, 0.012]), end = past("sfold") ? add(v.bag, [-0.10, 0, 0.12]) : [-0.38, 1.30, 0.03]; if (now("cock")) { const P = PLACES.cock, at = (x, z = 0) => place(P, { x, y: 368 }, z), W = 480; tube(bow(a, at(400, 0.004), 0, 6), 0.0125, 0.0018, TAPE, 6); tube(bow(at(400, 0.004), at(900, 0.004), 0, 12), 0.0125, 0.0018, TAPE, 6); tube([at(424, 0.0068), at(452, 0.0068)], 0.008, 0.0012, pull >= 0.93 ? GREEN : BLACK, 6); tube([at(424 + 60 * pull, 0.0075), at(W + pull * 330, 0.0075)], 0.0024, 0.0024, PALE, 7, false, 6); ring(at(W + pull * 330 + 14, 0.010), 0.017, 0.011, [0, 0, 1], RED, 0.0034, 6, 16); tube(bow(at(900, 0.004), end, 0, 8), 0.0125, 0.0018, TAPE, 6); } else if (!now("stow") || of("stow").in < 0.9) tube(bow(a, past("into") ? [-0.10, v.rig[1] + 0.10 + HALF, 0.17] : end, 0.02, 14, [0, 0.10, 0]).map((q) => [q[0], q[1], Math.max(q[2], 0.012)]), 0.0125, 0.0018, TAPE, 6); }
    // the bag, its flap and its rubber bands
    if (!BASE && past("cock") && !g.over && !shutAll()) {
      const s = of("sfold"), on = s.on || past("sfold"), a = v.turn * Math.PI, at = on ? add(v.bag, [0, 0, BAG[2] / 2 + 0.004]) : s.held === "bag" ? place(PLACES.sfold, s.bag, 0.09) : [...place(PLACES.sfold, now("press") ? { x: 606, y: 178 } : s.bag).slice(0, 2), 0.03], rot = ([x, y, z]) => add(at, [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z]);
      pillow(at, on ? BAG : [BAG[0], BAG[1], 0.035], a, BLACK); tube(bow(rot([-0.145, 0.137, 0.012]), rot([0.145, 0.137, 0.012]), 0, 8), 0.012, 0.003, TAPE, 6);
      if (on && !TOP) of("bands").stows.forEach((t, i) => { const P = PLACES.bands, x = -(t.x - 500) * P.s, root = rot([x, 0.140, 0.020]), axis = [-Math.sin(a), Math.cos(a), 0], turns = Math.abs(t.turn) / TAU; ring(rot([x, 0.146, 0.026]), 0.013, 0.010, axis, STEEL, 0.0018, 7, 14);
        const live = now("bands") ? Math.max(0, (450 - t.y) / 188) : t.through ? 1 : 0; if (t.through) { const all = 1 + Math.floor(turns + 0.15); for (let j = 0; j < Math.min(all, 6); j++) ring(rot([x, 0.160 + j * 0.0052, 0.028]), 0.0105, 0.0095, axis, RUBBER, 0.0019); tube(Array.from({ length: 13 }, (_, j) => { const q = j / 12 * TAU / 2, e = Math.sin(q); return rot([x + Math.cos(q) * 0.012 * (0.6 + e), 0.156 + e * 0.036 - 0.02 * (1 - e), 0.028]); }), 0.0048, 0.0036, PALE, 6, false, 6); }
        else { ring(add(root, axis, 0.022), 0.011, 0.018, [0, 0, 1], RUBBER, 0.0019); if (now("bands") && live > 0.02) { const q = place(P, { x: t.x, y: t.y }, 0.02); tube(bow(add(q, [-0.012, 0.06, -0.03]), add(q, [0.012, 0.06, -0.03]), -0.03, 8, [0, -0.06, 0]), 0.004, 0.003, PALE, 6, false, 6); } } });
    }
    // the lines in their pocket, folded where he turned them: on the back of the canopy by its tail, or, for the reserve, on its bag
    if (STOWS === "pocket" && (now("pocket") || past("pocket")) && !g.over && !shutAll() && v.fold < 0.6) {
      const s = of("pocket"), P = PLACES.pocket, a = v.turn * Math.PI, high = TOP ? BAG[2] + 0.012 : 0.155, in_ = ease(v.fold * 2), at = ([x, y, z]) => { const q = [v.bag[0] + x * Math.cos(a) - y * Math.sin(a), v.bag[1] + x * Math.sin(a) + y * Math.cos(a), v.bag[2] + z]; return BASE ? [q[0], mix(q[1], v.rig[1] - 0.17, in_), mix(q[2], 0.10, in_) + 0.20 * Math.sin(Math.PI * in_)] : q; };
      const row = (i) => NOD - 0.03 - i * 0.016, across = (x) => -(x - 500) * P.s, pts = [[0, NOD + 0.02, high - 0.01]]; s.folds.forEach((x, i) => { const r = across(x), was = pts.at(-1); pts.push([mix(was[0], r, 0.5), row(i) + 0.002, high + 0.002], [r, row(i), high], [r, row(i) - 0.012, high]); });
      if (pts.length > 1) tube(pts.map(at), 0.0062, 0.0042, PALE, 6, false, 6); tube([-0.15, -0.05, 0.05, 0.15].map((x) => at([x, NOD - 0.005, high - 0.006])), 0.006, 0.0022, TAPE, 6);
      if (now("pocket") && s.folds.length < Game.STOWS) { const q = place(P, s.at, s.held ? 0.05 : 0.0), last = at(pts.at(-1)); tube(bow(last, q, -0.02, 8), 0.0062, 0.0042, PALE, 6, false, 6); tube(bow(q, [0, v.rig[1] - 0.36, 0.04], 0.03, 12), 0.0062, 0.0042, PALE, 6, false, 6); }
    }
    // the reserve pilot chute's spring, under its cloth
    if (TOP && past("into") && !g.over && !shutAll()) { const s = of("spring"), low = s.on ? 0.045 : s.held ? v.pilot[2] - 0.13 : 0.01, high = Math.max(v.pilot[2], low + 0.02); tube(Array.from({ length: 61 }, (_, i) => { const t = i / 60, q = t * 5 * TAU; return [v.pilot[0] + 0.058 * Math.cos(q), v.pilot[1] + 0.058 * Math.sin(q), mix(low, high, t)]; }), 0.0016, 0.0016, STEEL, 7, false, 6); }
    // the closing loops and the pins: two on the BASE rig
    if (past("into") && !g.over) { const P = PLACES.close, s = of("close"), h = BASE || TOP ? 0.065 - 0.035 * v.cover : 0.05 + 0.018 * s.shut.length; if (now("close") || past("close")) s.pins.forEach((pin, i) => { const m = place(P, { x: pin.at[0], y: pin.at[1] }, h - 0.02), to_ = pin.in && pin.to !== pin.at ? place(P, { x: pin.to[0], y: pin.to[1] }, h - 0.02) : m; ring(add(m, [0, 0, 0.014]), 0.006, 0.013, [0, 1, 0], PALE, 0.0014, 7, 14); const q = pin.in ? add(to_, [0, 0, 0.020]) : place(P, pin, s.held === "pin" && s.which === i ? 0.06 : -0.13); tube(Array.from({ length: 11 }, (_, i) => { const t = i / 10 * 2 - 1; return add(q, [t * 0.030, 0.012 * t * t, 0]); }), 0.0021, 0.0021, STEEL, 7, false, 8); ring(add(q, [-0.036, 0.013, 0]), 0.006, 0.006, [0, 0, 1], STEEL, 0.0018, 7, 14); if (now("close")) tube(bow(add(q, [-0.042, 0.014, 0]), pin.in ? [-0.24, v.rig[1] + 0.12 + HALF, 0.10] : [-0.40, v.rig[1] + 0.10 + HALF, 0.03], 0.004, 8), 0.0125, 0.0018, TAPE, 6); }); }
    return { p, n, c, u, kind, tri };
  }

  /* --- the four flaps of the open container (person/sky.bin, box1), each to be shut by itself. tools/skyrig.py, `emptied`, says how they were turned out: this is that, backward. order: bottom, top, right, left, as he wears it */
  function flaps(sky) {
    const src = new Uint8Array(sky.box1.slice().buffer.slice(0)), view = new DataView(src.buffer), n = src.length / 28, reach = sky.info.reach, P = Array.from({ length: n }, (_, i) => [0, 2, 4].map((a) => view.getInt16(i * 28 + a, true) / 32767 * reach)), N = Array.from({ length: n }, (_, i) => [8, 9, 10].map((a) => view.getInt8(i * 28 + a) / 127)), T = sky.box1Tri, up = P.map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, same = new Map();
    P.forEach((q, i) => { const key = q.map((x) => Math.round(x * 2e4)).join(); if (same.has(key)) up[top(i)] = top(same.get(key)); else same.set(key, i); }); for (let i = 0; i < T.length; i += 3) { up[top(T[i])] = top(T[i + 1]); up[top(T[i + 1])] = top(T[i + 2]); }
    const boxes = new Map(); P.forEach((q, i) => { const k = top(i); let b = boxes.get(k); if (!b) boxes.set(k, b = { lo: [9, 9, 9], hi: [-9, -9, -9] }); for (let a = 0; a < 3; a++) { b.lo[a] = Math.min(b.lo[a], q[a]); b.hi[a] = Math.max(b.hi[a], q[a]); } });
    const MIDX = -0.012, own = P.map((q, i) => { const b = boxes.get(top(i)); if (b.hi[2] < 1.045 && b.lo[2] > 0.99) return 0; if (b.lo[2] > 1.25 && b.hi[2] < 1.370 && b.hi[0] < 0.13) return 1; if (b.lo[0] < -0.2 && b.hi[0] > 0.18 && b.lo[2] > 1.02 && b.hi[2] < 1.36) return q[0] < MIDX ? 2 : 3; return -1; });
    const HINGE = [[2, 0.135, 1.034, -1.9], [2, 0.145, 1.281, 2.0], [0, 0.135, MIDX - 0.155, -1.9], [0, 0.135, MIDX + 0.155, 1.9]], list = own.map((f, i) => [f, i]).filter(([f]) => f >= 0); let last = "";
    return { count: [0, 1, 2, 3].map((f) => own.filter((o) => o === f).length), bytes: src, src: P, own,
      /** t: how far each is shut, 0 to 1; over: how many lie under it. True if anything has moved. */
      set(t, over = [0, 0, 0, 0]) {
        const key = t.map((x) => x.toFixed(3)).join() + over; if (key === last) return false; last = key;
        for (const [f, i] of list) { const [ax, y0, a0, full] = HINGE[f], w = t[f], q = P[i], m = N[i], y = q[1] - y0, z = q[ax] - a0, a = -full * w * ease(Math.hypot(y, z) / 0.03), ca = Math.cos(a), sa = Math.sin(a); let Y = y0 + y * ca - z * sa; const Z = a0 + y * sa + z * ca; Y = mix(Y, 0.118 + (Y - 0.118) / 0.28, w * w * 0.9) + 0.004 * over[f] * w; const r = [...q]; r[1] = Y; r[ax] = Z; const k = [...m]; k[1] = m[1] * ca - m[ax] * sa; k[ax] = m[1] * sa + m[ax] * ca;
          for (let j = 0; j < 3; j++) { view.setInt16(i * 28 + j * 2, clamp(Math.round(r[j] / reach * 32767), -32767, 32767), true); view.setInt8(i * 28 + 8 + j, clamp(Math.round(k[j] * 127), -127, 127)); } }
        return true;
      } };
  }
  /* The same for the BASE rig's open container (guy.bin, open) and the reserve's half of the skydiving rig (sky.bin, box2 and box3). Each flap goes round a line: which way it points, a place on it, how far round, and how far along. The BASE rig's were fitted to where the shut pack has them, within 2 cm, its open
     ones being curled; the reserve's sides are tools/skyrig.py's, backward. Then the cloth is laid on the outside of the shut pack, `over`. Order as above; 4 is the BASE rig's pin cover, sewn along the left flap's edge, which lies back on that flap until the pins are in */
  const ROUND = {
    base: [[[0.9997, 0.0195, 0.0149], [-0.0065, 0.1787, 1.0828], 1.711, -0.0072], [[-0.9687, -0.1388, -0.2056], [-0.0007, 0.1470, 1.4493], 1.098, 0.0038], [[-0.1952, 0.0649, -0.9786], [-0.1220, 0.1878, 1.0957], 1.478, -0.0665], [[-0.1292, 0.0121, 0.9915], [0.1161, 0.1833, 1.0838], 1.843, 0.0800]],
    reserve: [null, [[-1, 0, 0], [0, 0.150, 1.487], 2.15, 0], [[0, 0, -1], [-0.167, 0.135, 0], 1.9, 0], [[0, 0, 1], [0.143, 0.135, 0], 1.9, 0]],
  };
  const WITHIN = [[-0.141, 0.122, 1.045, 1.125], [-0.100, 0.092, 1.314, 1.482], [-0.166, -0.010, 0.997, 1.338], [0.013, 0.150, 0.995, 1.339], [-0.055, 0.018, 1.104, 1.349]];      // where the shut BASE pack has each of them: across from, to, up from, to
  const WHOSE = {
    base: ({ lo, hi }) => (hi[1] < 0.17 || lo[1] < 0.05 ? -1 : lo[2] > 0.98 && hi[2] < 1.09 ? 0 : lo[2] > 1.43 && hi[2] < 1.49 ? 1 : hi[2] > 1.30 ? -1 : hi[0] < -0.08 ? 2 : lo[0] > 0.12 && lo[1] > 0.19 ? 4 : lo[0] > 0.08 ? 3 : -1),
    reserve: ({ lo, hi }, q) => (lo[2] > 1.46 && hi[1] > 0.30 ? 1 : lo[2] > 1.21 && hi[2] < 1.50 && (lo[0] < -0.2 || hi[0] > 0.2) && hi[1] > 0.2 ? (q[0] < -0.012 ? 2 : 3) : -1),
  };
  function turning(kit, buf, tri, reach, over, hung = tri.length) {
    const bytes = new Uint8Array(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength)), view = new DataView(bytes.buffer), n = bytes.length / 28, P = Array.from({ length: n }, (_, i) => [0, 2, 4].map((a) => view.getInt16(i * 28 + a, true) / 32767 * reach)), up = new Uint32Array(n).map((_, i) => i), top = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, same = new Map();
    P.forEach((q, i) => { const key = q.map((x) => Math.round(x * 2e4)).join(); if (same.has(key)) up[top(i)] = top(same.get(key)); else same.set(key, i); }); for (let i = 0; i < hung; i += 3) { up[top(tri[i])] = top(tri[i + 1]); up[top(tri[i + 1])] = top(tri[i + 2]); }
    const boxes = new Map(); P.forEach((q, i) => { const k = top(i); let b = boxes.get(k); if (!b) boxes.set(k, b = { lo: [9, 9, 9], hi: [-9, -9, -9] }); for (let a = 0; a < 3; a++) { b.lo[a] = Math.min(b.lo[a], q[a]); b.hi[a] = Math.max(b.hi[a], q[a]); } });
    const own = P.map((q, i) => WHOSE[kit](boxes.get(top(i)), q)), skin = new Map(), CELL = 0.012, cell = (x, z) => Math.round(x / CELL) * 4096 + Math.round(z / CELL), sv = new DataView(over.buffer, over.byteOffset, over.byteLength);      // skin: how far out the shut pack comes, by where on his back
    for (let i = 0; i < over.byteLength / 28; i++) { const [x, y, z] = [0, 2, 4].map((a) => sv.getInt16(i * 28 + a, true) / 32767 * reach); if (y > 0.11 && Math.abs(x) < 0.2 && z > 0.97 && z < 1.52) { const k = cell(x, z); skin.set(k, Math.max(skin.get(k) ?? 0, y)); } }
    const out = (x, z) => { for (let w = 2; w < 6; w++) { let sum = 0, many = 0; for (let i = -w; i <= w; i++) for (let j = -w; j <= w; j++) { const y = skin.get(cell(x + i * CELL, z + j * CELL)); if (y) { sum += y; many++; } } if (many > 3) return sum / many + 0.004; } return 0.14; };      // smoothed: its own bumps, at another mesh's points, put the two sides of a flap through each other
    const round = ([u, , , ], a, q) => { const c = Math.cos(a), s = Math.sin(a), d = u[0] * q[0] + u[1] * q[1] + u[2] * q[2]; return [q[0] * c + (u[1] * q[2] - u[2] * q[1]) * s + u[0] * d * (1 - c), q[1] * c + (u[2] * q[0] - u[0] * q[2]) * s + u[1] * d * (1 - c), q[2] * c + (u[0] * q[1] - u[1] * q[0]) * s + u[2] * d * (1 - c)]; };
    const R = ROUND[kit], goes = (f, w, q) => { const [u, at, a, slide] = R[f], d = add(q, at, -1); let near_ = 1; if (kit === "reserve") near_ = ease((f === 1 ? Math.hypot(d[1], d[2]) : Math.hypot(d[0], d[1])) / 0.03); return [add(add(round(R[f], a * w * near_, d), at), u, slide * w), a * w * near_]; };
    const list = own.map((f, i) => [f, i]).filter(([f]) => f >= 0).map(([f, i]) => { const [end] = goes(f === 4 ? 3 : f, 1, P[i]), b = kit === "base" && WITHIN[f]; if (b) { end[0] = clamp(end[0], b[0], b[1]); end[2] = clamp(end[2], b[2], b[3]); } const m = [8, 9, 10].map((a) => view.getInt8(i * 28 + a) / 127), g = f === 4 ? 3 : f; const lining = kit === "base" && (f === 2 || f === 3) && bytes[i * 28 + 26] <= bytes[i * 28 + 24], under = round(R[g], R[g][2], m)[1] < 0; return { f, i, end, out: out(end[0], end[2]) - (under ? 0.004 : 0) - (lining ? 0.010 : 0) + (kit === "reserve" && f === 1 ? 0.014 : 0), m }; }), seam = WITHIN[4][1]; let last = "";
    // each sheet has an outside and an inside, and the BASE rig's side flaps a lining as well (the cloth that isn't blue): they lie in that order, or they show through each other
    return { count: [0, 1, 2, 3, 4].map((f) => own.filter((o) => o === f).length), bytes, src: P, own, list,
      /** As flaps().set. cover: how far the BASE rig's pin cover is over its pins. */
      set(t, lies = [0, 0, 0, 0], cover = 0) {
        const key = t.map((x) => x.toFixed(3)).join() + lies + cover.toFixed(3); if (key === last) return false; last = key;
        for (const { f, i, end, out, m } of list) { const g = f === 4 ? 3 : f, w = t[g], [q, a] = goes(g, w, P[i]); let k = round(R[g], a, m), flat = w ** 3; q[0] = mix(q[0], end[0], flat); q[2] = mix(q[2], end[2], flat); if (f === 4) { const back = Math.PI * w * (1 - cover), d = seam - q[0]; q[0] = seam - d * Math.cos(back); q[1] = mix(q[1], out, flat) + Math.abs(d) * Math.sin(back) + 0.004 * w; flat = 0; if (back > Math.PI / 2) k = k.map((x) => -x); } q[1] = mix(q[1], out + 0.0015 * lies[g], flat);
          for (let j = 0; j < 3; j++) { view.setInt16(i * 28 + j * 2, clamp(Math.round(q[j] / reach * 32767), -32767, 32767), true); view.setInt8(i * 28 + 8 + j, clamp(Math.round(k[j] * 127), -127, 127)); } }
        return true;
      } };
  }
  const half = (x) => { const s = x < 0 ? 0x8000 : 0; x = Math.abs(x); if (x < 6.1e-5) return s; const e = Math.min(15, Math.floor(Math.log2(x))); return s | (e + 15) << 10 | Math.min(1023, Math.round((x / 2 ** e - 1) * 1024)); };
  const REACH = 8;
  /** The small things, in the same 28 bytes a point as his rig, about `o` on the map. land.js draws them with bone 0 at rest. */
  function bytes(m, o, yaw) {
    const n = m.p.length, to = way(yaw), b = new DataView(new ArrayBuffer(n * 28)); for (let i = 0; i < n; i++) { const d = m.p[i].map((v, a) => v - o[a]), q = [-d[0], d[2], d[1]], w = i * 28; q.forEach((v, a) => b.setInt16(w + a * 2, clamp(Math.round(v / REACH * 32767), -32767, 32767), true)); b.setInt16(w + 6, m.kind[i], true); to(m.n[i]).forEach((v, a) => b.setInt8(w + 8 + a, Math.round(clamp(v, -1, 1) * 127))); m.u[i].forEach((v, a) => b.setUint16(w + 12 + a * 2, half(v), true)); b.setUint8(w + 20, 255); m.c[i].forEach((v, a) => b.setUint8(w + 24 + a, Math.round(Math.sqrt(clamp(v)) * 255))); b.setUint8(w + 27, 255); }
    return { v: new Uint8Array(b.buffer), t: Uint32Array.from(m.tri) };
  }
  /** A direction, [r, f, up], in his model's own axes. */
  const way = (yaw) => { const c = Math.cos(yaw), s = Math.sin(yaw); return ([r, f, up]) => [-(c * r + s * f), s * r - c * f, up]; };
  return { PLACES, OWN, RIG, REACH, make, flaps, turning, bytes, way, place, point };
})();
if (typeof module === "object") module.exports = PackWork;
