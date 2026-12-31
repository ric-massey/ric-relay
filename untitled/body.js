"use strict";
/* The person in the world: what stands on the rock, walks, runs, jumps, falls, skydives and flies his canopy, and where the camera that follows goes. No graphics and no page in here.

   Ric, 2026-12-30: "can you add in a person? like get ready for that?", and then the real one: he is posed by person.js from the moves made in Blender (PERSON.md), played by the
   distance covered and never the clock, or his feet slide. `skin` is every bone's turn and move, for land.js to draw him by; `bones` is the same for the ragdoll's fifteen
   parts ({ q, x } from his rest pose: metres, Z up, he faces -Y, his left is +X). Both are about `origin` in the map (metres, Y up).

   `doing`: stand, walk, run, slide, air; fall (the ragdoll has him); sky (freefall, held by his own muscles); chute (from reaching for the pilot chute until he lands).

   The world is one function, `depth(x, y, z)`: how many metres into rock this is, less than 0 in the open (land.depth). `top(x, z)` is about how high the ground
   is. feet.js has his feet: what is here only says how fast, which way and how he leans. Numbers from the walk and run are PERSON.md's; the rest (how steep is too steep, how high he jumps) are set by feel and are Ric's to change. */
const Body = (() => {
  const F = typeof Feet === "object" ? Feet : require("./feet.js"), A = typeof Air === "object" ? Air : require("./air.js"), S = typeof Flight === "object" ? Flight : require("./flight.js"), X = typeof Faults === "object" ? Faults : require("./faults.js");
  const WALK = 1.4, RUN = 4.5, JUMP = 2.9, STEP = 0.42, G = 9.81, TERMINAL = 55;      // metres a second; the most he steps up without climbing, metres
  const SLIDES = 0.62, WALL = 0.40;                                          // how level the ground is (1 flat, 0 upright): under the first he slides, under the second there is nothing to stand on
  const LETGO = 5.5;                                                         // falling faster than this (a drop of about 1.5 m) he is the ragdoll's, or, with room under him, skydiving
  // How a body with weight gets going, stops and turns. Ric, 2026-12-30: "i want it to seem lie an actual human". Set by feel, a bit quicker than people really are so he does as he is told
  const STARTS = 5, STOPS = 8.5, CORNERS = 13, SPINS = 5.5;                  // metres a second each second: speeding up, braking, sideways in a turn; and radians a second, turning on the spot
  const DIP = [0.13, 0.05], GETS_UP = 2.1;                                   // seconds his knees bend before a jump, standing and running; and getting up off the ground
  // The air. Set by feel and by what is usual, not measured, and Ric's to change
  const ROOM = 24;                                                           // metres of air under him before a fall is a skydive and not a tumble
  const HANGS = 1.394;                                                       // the rings on his harness above the soles of his shoes: under his canopy, and in freefall, he is placed by them
  const SAFE = 6.5;                                                          // the hardest landing he keeps his feet in, metres a second downward. How the canopy flies is in air.js
  const FULL = 6.6, BRAKES = 5.7;                                            // seconds into the opening (tools/opening.py): wing full and hands up; and the brakes let off, from when the toggles are his
  const TOGGLE = (side, k) => [side * (0.02 * k + 0.02 * Math.sin(Math.PI * k)), -0.04 * k - 0.17 * Math.sin(Math.PI * k), -0.58 * k];      // where a toggle goes as it is pulled, metres. The same as in BODY_VS in land.js: change both or neither
  const FALL = { foot: [50, 1.1, 0.10], tow: [54, 0, 0] };                   // when his pack stays shut (faults.js): how fast he still falls, how fast he is spun (radians a second), how far he is thrown over
  const LIES = 6;                                                            // seconds his canopy lies there after he lands
  const BALLS = [[0.62, 0.23], [1.02, 0.23], [1.42, 0.23], [1.68, 0.13]], FEET = [[0.2, 0.17], ...BALLS];    // what of him can't go into rock: height above his feet, radius. His feet only count in the air: on the ground they find their own height
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const turn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  const about = (axis, a) => [axis === 0 ? Math.sin(a / 2) : 0, axis === 1 ? Math.sin(a / 2) : 0, axis === 2 ? Math.sin(a / 2) : 0, Math.cos(a / 2)];
  // his frame to the map's and back: he faces -Y with Z up, the map at yaw 0 looks along -Z with Y up
  const out = (v) => [-v[0], v[2], v[1]], into = (v) => [-v[0], v[2], v[1]];

  /* What a fall does to him. Ric, 2026-12-30: "falls are realistic in the death. but not broken bones. also heads being knocked out will be important." So nothing
     breaks and nothing is counted down: he is all right, knocked out, or dead, by how hard his head and trunk are really hit as he lands and tumbles. Each blow
     adds to `harm` by the fourth power of its speed over these, so one bad one kills and many small ones hardly count; at 1 he is dead. Set so that about
     half of falls on to flat rock kill from 12 to 14 m (the figure usually given for people is four or five storeys) and hardly any do from 5. */
  const KILLS = { head: 18.5, trunk: 13.7 }, BLOW = 3;                       // metres a second lost in one blow; less than BLOW is only a bump
  const OUT = [5, 16], DAZED = 12;                                           // seconds he is out, for the lightest knock that does it and the worst he lives through; and how long after that he can't run

  function make({ depth, top, brush }, Rag, Guy, moves) {
    const rag = Rag.make(), by = rag.by, guy = Guy.make(moves), feet = F.make(guy, (...a) => floor(...a));      // feet.js has the ground under him
    const me = { on: false, times: guy.times, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, gone: 0, speed: 0, doing: "stand", origin: [0, 0, 0], bones: null, grounded: true, up: [0, 1, 0], dead: false, out: 0, dazed: 0, harm: 0, knock: 0, skin: null, chute: null, pack: "shut", ready: {}, spent: null, blow: [0, 0, 1, 0], clock: 0, turned: 0, jolt: 1, high: 99, toggles: {}, grips: {} };      // ready: which openings have come down (editor.js); he can't throw what isn't there
    const flight = S.diver(), payload = A.payload(); me.flight = flight; me.payload = payload; me.surfaceFlight = false; me.sit = false;
    let seen = 0, stride = 0, down = 0, rise = null, air = 0, jumped = 0, legs = 0, time = 0, shown = null, kind = "", from = null, sky = 0, style = "belly", held = false, wind = 0, tuck = 0, pitch = 0, bank = 0, grade = 0, turning = 0, was = [0, 0, 0], going = false, spin = 0, kneel = 0;
    const wing = A.wing(), over = A.flips(), sp = (hz, damp) => A.spring(hz, damp), hung = { roll: sp(0.75, 0.24), pitch: sp(0.62, 0.22), twist: sp(0.55, 0.28), l: sp(0.95, 0.16), r: sp(0.85, 0.15), kl: sp(1.3, 0.2), kr: sp(1.2, 0.2), brace: sp(0.8, 0.9), nod: sp(0.8, 0.8), turn: sp(1.1, 0.8) }, soar = { roll: sp(0.8, 0.5), pitch: sp(0.55, 0.42), side: sp(0.9, 0.7), tip: sp(1.6, 0.8), see: sp(1.7, 0.9), track: sp(0.55, 0.85), slow: sp(0.8, 0.8), dive: sp(0.6, 0.85), back: sp(0.5, 0.9), tuck: sp(1.5, 0.95) }, body_ = { lean: sp(1.0, 1), tilt: sp(1.1, 1), arms: sp(1.1, 0.95), out: sp(1.1, 0.95), sit: sp(1.3, 1), nod: sp(1.2, 1) };      // hung and soar: what hangs or trails, each on a spring of its own, so it starts late and swings past. body_, on his feet, never swings past: a man holds himself up (Ric, 2026-12-30, of the walk: "he leans forward and sways back i need it to be realistic not arcadey or swingiy")
    const still = (...sets) => { for (const set of sets) for (const k in set) set[k].set(0); };

    const slope = (x, y, z, e = 0.18) => { const n = [depth(x - e, y, z) - depth(x + e, y, z), depth(x, y - e, z) - depth(x, y + e, z), depth(x, y, z - e) - depth(x, y, z + e)], l = Math.hypot(...n); return l > 1e-6 ? n.map((v) => v / l) : [0, 1, 0]; };
    /** The first rock below y0, going no lower than y1. Null if there is none, or if y0 is in rock already. */
    const floor = (x, z, y0, y1) => {
      let a = depth(x, y0, z); if (a > 0) return null;
      for (let y = y0; y > y1;) { const s = clamp(-a * 0.7, 0.07, 2), n = Math.max(y1, y - s), b = depth(x, n, z); if (b > 0) { let hi = y, lo = n; for (let i = 0; i < 6; i++) { const m = (hi + lo) / 2; if (depth(x, m, z) > 0) lo = m; else hi = m; } return (hi + lo) / 2; } y = n; a = b; }
      return null;
    };
    /** What his feet find: under the middle of him, or, with that over an edge, under a foot at the side. */
    const footing = (x, z, y0, y1) => { const m = floor(x, z, y0, y1); if (m !== null) return m; let best = null; for (const [a, b] of [[0.12, 0], [-0.12, 0], [0, 0.12], [0, -0.12]]) { const h = floor(x + a, z + b, y0, y1); if (h !== null && (best === null || h > best)) best = h; } return best; };
    /** Pushes him out of whatever he is into. Level only, on his feet: the ground sets his height. False if there is no room. */
    const room = (p, v, level) => {
      const balls = level ? BALLS : FEET;
      for (let turn = 0; turn < 4; turn++) {
        let worst = 0, n = null; for (const [h, r] of balls) { const d = depth(p[0], p[1] + h, p[2]) + r; if (d > worst) { worst = d; n = slope(p[0], p[1] + h, p[2]); } }
        if (!n || worst < 0.004) return true;
        if (level) { const l = Math.hypot(n[0], n[2]); if (l < 0.15) return false; n = [n[0] / l, 0, n[2] / l]; }
        for (let i = 0; i < 3; i++) p[i] += n[i] * Math.min(worst, 0.2); const w = v[0] * n[0] + v[1] * n[1] + v[2] * n[2]; if (w < 0) for (let i = 0; i < 3; i++) v[i] -= n[i] * w;
      }
      return balls.every(([h, r]) => depth(p[0], p[1] + h, p[2]) + r < 0.06);
    };

    /** Stands him on the ground at x, z. from: how high to start looking down, so he can be put under an arch and not on it. */
    me.place = (x, z, yaw = me.yaw, from = top(x, z) + 9) => {
      let y = floor(x, z, from, from - 60); for (let up = from; y === null && up < from + 60; up += 3) y = floor(x, z, up, up - 60);
      me.p = [x, y ?? top(x, z), z]; me.v = [0, 0, 0]; me.yaw = yaw; seen = me.p[1]; stride = legs = down = air = 0; rise = null; me.grounded = true; me.up = slope(x, me.p[1], z, 0.22); me.doing = "stand"; me.speed = 0; me.dead = false; me.out = me.dazed = me.harm = me.knock = 0; me.chute = null; me.pack = "shut"; kind = ""; from = null; pitch = bank = grade = turning = wind = tuck = spin = 0; still(body_); me.spent = null; going = false; was = [0, 0, 0]; feet.free(guy.solve(guy.going(guy.gait(0), 0, time), facing()), me.p, yaw); room(me.p, me.v, true); pose(0); return me;
    };

    /** The same, but at the nearest place he can stand, within 60 m: where you point may be the face of a cliff. */
    me.settle = (x, z, yaw = me.yaw, from) => {
      for (let i = 0; i < 260; i++) {                                      // round and outward, about as thick near as far
        const r = 0.23 * i, a = i * 2.4, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r, y0 = from ?? top(X, Z) + 9, y = floor(X, Z, y0, y0 - 40); if (y === null) continue;
        if (slope(X, y, Z, 0.22)[1] > 0.8 && BALLS.every(([h, b]) => depth(X, y + h, Z) + b < 0)) return me.place(X, Z, yaw, y + 0.5);
      }
      return me.place(x, z, yaw, from);
    };
    let stuck = 0; const wedged = () => BALLS.some(([h, r]) => depth(me.p[0], me.p[1] + h, me.p[2]) + r > 0.06);

    // --- on his feet
    const hurry = (s) => Guy.ease(clamp((s - WALK) / 2, 0, 1));      // 0 at a walk, 1 at a run: a walk sets off and stops gently, and he hardly leans for it. The recordings his lean was measured from are of runners
    function walk(dt, want, jump) {
      if (brush && me.grounded) { const b = brush(me.p[0], me.p[1] + 0.2, me.p[2]); if (b > 0) want = want.map((v) => v * (1 - 0.55 * b)); }      // through a bush, but slower
      if (me.dazed > 0) { me.dazed = Math.max(0, me.dazed - dt); const l = Math.hypot(...want), a = Math.sin(me.dazed * 2.3) * 0.35 * Math.min(1, me.dazed / 4); if (l > 1.1) want = want.map((v) => v * 1.1 / l); want = [want[0] * Math.cos(a) - want[1] * Math.sin(a), want[0] * Math.sin(a) + want[1] * Math.cos(a)]; if (me.dazed > 0) jump = false; }      // he wanders a little off the way he means to go
      const n = Math.max(1, Math.ceil(Math.hypot(...me.v, 1) * dt / 0.09)), h = dt / n; jumped = Math.max(0, jumped - dt);
      const asked = asks = Math.hypot(...want), e = asked > 0.05 ? Math.atan2(Math.sin(Math.atan2(want[0], -want[1]) - me.yaw), Math.cos(Math.atan2(want[0], -want[1]) - me.yaw)) : 0, fast = Math.hypot(me.v[0], me.v[2]); turning = asked > 0.05 ? e : 0; spin = 0;
      if (me.grounded && asked > 0.05) {                                     // he turns, and goes the way he faces. Right round on the run: he brakes first, and then turns
        const about_ = Math.abs(e) > 1.9 && fast > 1.6; if (!about_) { const most = Math.min(SPINS, CORNERS / Math.max(fast, 0.1)); spin = clamp(e * 9, -most, most); me.yaw += Math.sign(spin) * Math.min(Math.abs(spin) * dt, Math.abs(e)); }
        const k = about_ ? 0 : fast < 1 ? clamp((Math.cos(e) + 0.1) / 1.1, 0.06, 1) : 1; want = Math.abs(e) < 0.02 ? want.map((v) => v * k) : [Math.sin(me.yaw) * asked * k, -Math.cos(me.yaw) * asked * k];
      }
      if (jump && me.grounded && !jumped && !wind && me.up[1] >= SLIDES) wind = fast > 1 ? DIP[1] : DIP[0]; let off = false; if (wind > 0) { wind = Math.max(0, wind - dt); off = !wind && me.grounded; }
      for (let k = 0; k < n; k++) {
        const { p, v } = me;
        if (me.grounded) {
          const u = me.up, slip = u[1] < SLIDES; let to = [want[0], want[1]];
          const climb = -(to[0] * u[0] + to[1] * u[2]); if (climb > 0) { const l = Math.hypot(...to) || 1, f = clamp(1 - 0.75 * climb / l / u[1], 0.3, 1); to = [to[0] * f, to[1] * f]; }      // slower uphill
          if (slip) { const a = G * h * (0.35 + (SLIDES - u[1]) * 2), hill = Math.hypot(u[0], u[2]) || 1; v[0] += u[0] / hill * a; v[2] += u[2] / hill * a; const f = Math.exp(-h * 0.9); v[0] = v[0] * f + to[0] * h; v[2] = v[2] * f + to[1] * h; }
          else { const x = to[0] - v[0], z = to[1] - v[2], l = Math.hypot(x, z), s = Math.hypot(v[0], v[2]), on = s > 0.1 ? (x * v[0] + z * v[2]) / s : l, side = Math.sqrt(Math.max(0, l * l - on * on)), most = l > 1e-6 ? Math.hypot(on * (on < 0 ? mix(STOPS * 0.5, STOPS, hurry(s)) : mix(STARTS * 0.6, STARTS, hurry(Math.hypot(...to)))), side * CORNERS) / l : 1, k = l > 1e-6 ? Math.min(1 - Math.exp(-h * 14), most * h / l) : 0; v[0] += x * k; v[2] += z * k; if (!to[0] && !to[1] && s < 0.12) v[0] = v[2] = 0; }
          if (off && !slip) { v[1] = JUMP; me.grounded = false; jumped = 0.35; air = 0; jump = off = false; }
        }
        if (me.grounded) {
          const was = [...p], hop = (dx, dz) => { p[0] = was[0] + dx; p[1] = was[1]; p[2] = was[2] + dz; if (!room(p, v, true)) return false; const l = Math.hypot(p[0] - was[0], p[2] - was[2]), y = footing(p[0], p[2], was[1] + STEP, was[1] - STEP - l); if (y === null) return depth(p[0], was[1] + STEP, p[2]) > 0 ? false : null; p[1] = y; return true; };
          let ok = hop(v[0] * h, v[2] * h); if (ok === false) { ok = hop(v[0] * h, 0); if (ok) v[2] = 0; else if (ok === false) { ok = hop(0, v[2] * h); if (ok) v[0] = 0; } }      // round what is in the way, if there is a way round
          if (ok === false) { p[0] = was[0]; p[1] = was[1]; p[2] = was[2]; v[0] = v[2] = 0; }
          else if (ok === null) { me.grounded = false; air = 0; v[1] = Math.min(0, (p[1] - was[1]) / h); }
          else { const u = slope(p[0], p[1], p[2], 0.22); me.up = me.up.map((a, i) => mix(a, u[i], 1 - Math.exp(-h * 18))); if (u[1] < WALL && me.up[1] < WALL) { me.grounded = false; air = 0; v[1] = 0; v[0] += u[0] * 0.4; v[2] += u[2] * 0.4; } else v[1] = 0; me.gone += Math.hypot(p[0] - was[0], p[2] - was[2]); }
        } else {
          air += h; const s = Math.hypot(...v), d = G * s / TERMINAL ** 2 * h; v[1] -= G * h; for (let i = 0; i < 3; i++) v[i] -= v[i] * d; v[0] += (want[0] - v[0]) * h * 0.5 * (want[0] ? 1 : 0); v[2] += (want[1] - v[2]) * h * 0.5 * (want[1] ? 1 : 0);
          const y0 = p[1]; for (let i = 0; i < 3; i++) p[i] += v[i] * h; room(p, v, false);
          if (v[1] <= 0) { const y = footing(p[0], p[2], Math.max(y0, p[1]) + 0.25, p[1] - 0.02); if (y !== null && y >= p[1] - 0.02) { const u = slope(p[0], y, p[2], 0.22); if (u[1] > WALL + 0.1) { p[1] = y; me.up = u; me.grounded = true; legs = clamp(-v[1] / LETGO, 0, 1); v[1] = 0; } } }
          if (v[1] < -LETGO) return high(p) ? dive() : drop();
        }
      }
      stuck = (want[0] || want[1]) && Math.hypot(me.v[0], me.v[2]) < 0.05 && wedged() ? stuck + dt : 0; if (stuck > 0.7) { stuck = 0; return me.settle(me.p[0], me.p[2], me.yaw, me.p[1] + 2); }      // caught in a crack: put down beside it
      me.speed = Math.hypot(me.v[0], me.v[2]);
      me.doing = !me.grounded ? "air" : me.up[1] < SLIDES ? "slide" : me.speed < 0.15 ? "stand" : me.speed < 2.3 ? "walk" : "run"; pose(dt);
      if (((jump && !held) || asking) && !me.grounded && air > 0.1 && drops(me.p)) toss("feet");
    }

    /** Shows a pose, eased out of whatever he was doing before: `what` names it, and a new name starts the change. about: the point of him that is put at `origin`. */
    function show(dt, what, p, over, whole, place, fix) {
      // the difference between the two is what fades, and not the old pose: a frozen pose faded out stops him dead in the middle of a move
      if (what !== kind) { from = kind && shown && over ? { q: shown.q.map((q, i) => Guy.qmul(q, Guy.conj(p.q[i]))), d: shown.t.map((v, i) => v - p.t[i]), t: 0, over } : null; kind = what; }
      if (from) { from.t += dt; const u = Math.min(1, from.t / from.over), w = (1 - u) ** 3 * (1 + 3 * u + 6 * u * u); if (u >= 1) from = null; else p = { q: p.q.map((q, i) => Guy.qmul(Guy.slerp([0, 0, 0, 1], from.q[i], w), q)), t: p.t.map((v, i) => v + from.d[i] * w) }; }
      shown = p; const s = guy.solve(p, whole); place(s); if (fix) fix(s); me.skin = guy.lists(s); me.bones = guy.parts(s);
    }
    const facing = () => about(2, -me.yaw);

    /** On his feet, or in the air for a moment: the walk and the run by how far he has gone, leaning as he speeds up, brakes and turns, crouched before a jump and as he lands. feet.js puts it on the ground. */
    function pose(dt) {
      time += dt; const ground = me.grounded, slides = me.doing === "slide", soft = (r) => (dt ? 1 - Math.exp(-dt * r) : 1), g = guy.gait(ground ? me.speed : Math.min(me.speed, RUN) * 0.75); let moves = ground && !slides && !rise && (me.speed > 0.15 || Math.abs(spin) > 0.7);
      const short = 1 - 0.6 * Math.min(0.6, Math.abs(grade)); g.size *= short; g.loop *= short;      // shorter, quicker steps on a hill, either way
      if (moves && !going) { if (kind === "ground" || me.speed < 1) stride = feet.first(me.yaw, turning); else if (kind !== "air" || air > 0.15) stride = feet.catches(me.yaw); } going = moves;      // which foot takes him; off a little bump, the one that was going to
      if (moves) stride = (stride + dt * Math.max(me.speed / g.loop, Math.min(0.95, Math.abs(spin) * 0.3))) % 1; else if (!ground && me.speed > 2) { const to = (Math.ceil((stride - 0.16) * 4 - 0.05) / 4 + 0.16 - stride + 1) % 1; stride = (stride + Math.min(to, dt * 1.4)) % 1; }      // a leap: one leg reaching, the other behind, and held so
      legs = Math.max(0, legs - dt * (legs > 0.5 ? 3.2 : 1.8));
      const sy = Math.sin(me.yaw), cy = Math.cos(me.yaw), a = dt && ground && !rise ? [0, 1, 2].map((i) => (me.v[i] - was[i]) / dt) : [0, 0, 0]; was = [...me.v]; if (slides || Math.hypot(a[0], a[2]) > 40) a[0] = a[2] = 0;
      const on_ = a[0] * sy - a[2] * cy, off_ = a[0] * cy + a[2] * sy; effort = mix(effort, hurry(Math.max(me.speed, asks)), soft(6)); const much = mix(0.25, 1, effort); pitch = body_.lean.to(clamp(Math.atan2(on_, G) * (on_ > 0 ? 0.5 : 0.36), -0.17, 0.23) * much, dt);
      const sit = clamp(body_.sit.to(clamp(on_ > 0 ? on_ * 0.011 : -on_ * 0.007, 0, 0.06) * much, dt), -0.006, 0.08), nod = clamp(body_.nod.to(clamp(on_ * 0.012, -0.1, 0.08) * much, dt), -0.14, 0.12);      // measured from recordings of people setting off and stopping (tools/mocap.py): driving off, the back tips 20 to 28 degrees and the hips sink 5 cm more than in a steady run; braking hard they sit back, nearly upright, 6 cm down into the knees. On springs, so he settles when he has stopped
      bank = clamp(body_.tilt.to(clamp(Math.atan2(off_, G) * 0.45, -0.26, 0.26), dt), -0.25, 0.25); const trail = body_.arms.to(clamp(on_ * 0.012, -0.09, 0.14) * much, dt), flung = body_.out.to(clamp(off_ * 0.02, -0.16, 0.16), dt); grade = mix(grade, ground && !rise ? Math.atan2(-(me.up[0] * sy - me.up[2] * cy), Math.max(0.3, me.up[1])) * Math.min(1, me.speed / 1.2) : 0, soft(5));      // into the way he is pushed; and to the hill
      tuck = mix(tuck, ground ? 0 : (me.v[1] > -1.2 ? 0.45 : 0.2) * (me.speed > 2 ? 0.3 : 1), soft(me.v[1] > 0 ? 14 : 9));      // knees up as he rises, legs down again for the ground
      const dip = wind > 0 ? 0.7 : 0, up = rise ? rise.t / GETS_UP : 1, squat = rise ? 1.25 * Guy.ease(1.9 - up * 1.9) : 0, k = Math.max(Guy.ease(legs), dip, slides ? 0.5 : 0, squat); kneel = mix(kneel, k, soft(rise ? 60 : 22)); const c = kneel, hill = grade > 0 ? grade * 0.42 : grade * 0.16, e = clamp(turning, -1, 1);
      let p = guy.going(g, stride, time); if (Math.abs(trail) + Math.abs(flung) + Math.abs(pitch) + Math.abs(nod) > 0.008) { const n = pitch * 0.55 - Math.max(0, pitch) * 0.9; p = guy.bent(p, { spine_02: [-n * 0.5, 0, 0], neck_01: [-Math.abs(n) * 0.5 * Math.sign(pitch) - nod * 0.4, 0, 0], head: [-Math.abs(n) * 0.6 * Math.sign(pitch) - nod * 0.6, flung * 0.3, 0], upperarm_l: [trail, flung * 0.6, 0], upperarm_r: [trail, flung * 0.6, 0], lowerarm_l: [trail * 0.6 - Math.abs(trail) * 0.5, 0, 0], lowerarm_r: [trail * 0.6 - Math.abs(trail) * 0.5, 0, 0] }); }      // his arms and head come along late
      if (c > 0.005 || tuck > 0.005 || Math.abs(hill) > 0.005 || Math.abs(e) > 0.01) {
        const t = tuck, more = { spine_01: [c * 0.34 + hill * 0.5 + t * 0.12, 0, -e * 0.06], spine_02: [c * 0.28 + hill * 0.5 + t * 0.1, 0, -e * 0.1], neck_01: [-c * 0.18 - hill * 0.3, 0, -e * 0.14], head: [-c * 0.22 - hill * 0.4, 0, -e * 0.22] };
        for (const [s, m] of [["_l", 1], ["_r", -1]]) { more["upperarm" + s] = [(wind > 0 ? c * 0.9 : -c * 0.35) - t * (me.speed > 0.8 ? 0.9 : 2.1), -(c * 0.3 + t * 0.6) * m, 0]; more["lowerarm" + s] = [-c * 0.55 - t * 0.7, 0, 0]; const b = rise ? c : t; if (b > 0.005) { more["thigh" + s] = [-b * (rise ? 1.05 : m > 0 ? 1 : 0.6), 0, 0]; more["calf" + s] = [b * 1.65, 0, 0]; more["foot" + s] = [b * (rise ? -0.55 : 0.4), 0, 0]; } } p = guy.bent(p, more);
      }
      if (ground && dt) seen -= clamp((me.up[0] * me.v[0] + me.up[2] * me.v[2]) / Math.max(0.5, me.up[1]) * dt, -0.2, 0.2);      // up and down a slope with him
      seen = ground ? mix(me.p[1], seen, Math.exp(-dt * 11)) : me.p[1]; if (Math.abs(seen - me.p[1]) > 0.5) seen = me.p[1];      // a step up is taken over a moment, not at once
      const what = rise ? "up" : ground ? "ground" : "air"; me.origin = [me.p[0], seen, me.p[2]]; const whole = ground ? qmul(facing(), qmul(about(0, pitch), about(1, -bank))) : facing();
      show(dt, what, p, rise ? 0.95 : ground ? 0.16 : 0.14, whole, (s) => { for (const h of s.H) h[2] += Guy.FLOOR; }, (s) => {
        if (!ground || (rise && from)) { if (rise) { let least = 9; s.H.forEach((h, i) => { if (i) least = Math.min(least, h[2] - (i === guy.id.ball_l || i === guy.id.ball_r ? 0.032 : 0.07)); }); guy.move(s, [0, 0, -Math.max(least, -0.4) * (least < 0 ? 1 : Guy.ease(rise.t / 0.6))]); } feet.free(s, me.origin, me.yaw); return; }      // gathering himself: on the ground by whatever of him is lowest
        if (rise) guy.move(s, [0, 0, 0.0323 - Math.min(s.H[guy.id.ball_l][2], s.H[guy.id.ball_r][2])]);
        feet.ground(s, { dt, origin: me.origin, p: me.p, yaw: me.yaw, v: me.v, speed: me.speed, phase: stride, gait: g, moves, slides, up: me.up, crouch: rise ? 0 : c * 0.27 + sit });
      });
      if (rise) { rise.t += dt; if (rise.t >= GETS_UP) rise = null; }
    }

    // --- the air: freefall, and under his canopy. `p` is where the rings on his harness are, and `origin` with it
    const p_ = () => me.p, meets = (p, v, far, long) => {      // is there rock on the way he is going, within so many metres down and seconds? Along his arc and not straight down: a cliff bulges out under its lip
      let x = p[0], y = p[1], z = p[2], w = v[1]; const h = 0.03; for (let t = 0; t < long && p[1] - y < far; t += h) { w -= G * h; x += v[0] * h; y += w * h; z += v[2] * h; if (depth(x, y, z) > 0) return true; } return false; };
    const high = (p) => !meets([p[0], p[1] + 0.3, p[2]], me.v, ROOM, 4);
    const hang = (s) => { const c = guy.rings(s); for (const h of s.H) for (let i = 0; i < 3; i++) h[i] -= c[i]; };
    const inRock = () => [-0.9, -0.3, 0.3].some((h) => depth(me.p[0], me.p[1] + h, me.p[2]) > -0.25);
    function dive() { me.p[1] += HANGS; me.origin = [...me.p]; me.doing = "sky"; me.grounded = false; sky = 0; steady = 9; style = "belly"; rise = null; still(soar); over.start(); flight.start(me.yaw); turns = 0; me.spent = null; }
    /* It can go wrong, and faults.js says how and how often. loose: how badly he is placed when he throws, 0 steady to 1: diving, leaning hard into a turn (an ordinary slide, 0.42, does not count), or having just rolled over. me.luck: tests put their own here. */
    const LOOP = 4.6, loose = () => Math.min(1, (style === "dive" ? 0.5 : 0) + clamp((Math.abs(soar.roll.x) - 0.45) / 0.15, 0, 1) + (steady < 0.6 ? 0.5 : 0)); let steady = 9, turns = 0, upright = null, effort = 0, asks = 0, lay = null; me.luck = Math.random;
    // Ric, 2026-12-30: "C is deploy paraqchute and when you click it the charachter imidatly pulls the pilot chute". The openings begin with half a second of falling before his hand moves (REACH in tools/opening.py): they are taken up from there.
    // Then: "Make it so you can always deploy the parachute when falling". So from any height, and tumbling too. Asked for when it can't come out yet (not clear of the edge, against the wall, still loading), it is remembered until it
    // can or he is down. Only a hop is left out, with less than DROPS metres under him, or a second press of Space in a jump on the flat would throw it. One that has gone wrong is the only one he has
    const AT_ONCE = 0.5, DROPS = 2.5; let asking = false; me.throw = () => { if (me.chute?.fault) me.chute.fault.ask = true; else if (!me.grounded && !me.dead && me.doing !== "chute") asking = true; };
    const drops = (p) => !meets([p[0], p[1] + 0.3, p[2]], me.v, DROPS, 4);
    /** Reaches back for the pilot chute. way: how he is falling, which is how it is made to open (RIG.md). */
    function toss(way) { const foul = me.doing === "sky" || me.doing === "fall" ? X.draw(me.luck, way === "back", loose()) : null, foot = foul === "foot" && me.ready.back, has = foot ? "back" : me.ready[way] ? way : Object.keys(me.ready)[0]; if (!has) { asking = true; return; } const fault = foul ? X.start(foul, me.luck) : null; if (me.doing !== "sky" && me.doing !== "fall") dive(); me.doing = "chute"; asking = false; me.chute = { way: has, t: AT_ONCE, at: AT_ONCE, q: [0, 0, 0, 1], fly: [0, 0, 0, 0], start: soar.roll.x, fault, clip: foot ? "caught" : has, bad: !!fault?.shut, spin: 0, soft: 0.3 };
      still(hung); payload.reset(); wing.start(me.yaw, time); }
    /** Start in full flight without replaying a deployment or inventing a second rig. Position: harness rings, map metres. */
    me.canopyAt = (position, yaw = me.yaw) => {
      const way = ["belly","feet","dive","back"].find(k=>me.ready[k]); if (!way || !position.every(Number.isFinite)) return false;
      me.on = true; me.dead = false; me.out = me.dazed = me.harm = 0; me.spent = null; me.grounded = false; me.doing = "chute"; me.p = [...position]; me.origin = [...position]; me.yaw = yaw; me.pack = "open"; asking = 0; rise = null;
      me.chute = { way, t: FULL, at: FULL, q: facing(), fly: [0,0,1,0], soft: 0.3, bad: false, spin: 0 }; wing.start(yaw,time); still(hung); payload.reset();
      const scale = Math.sqrt(A.CANOPY.rho/(me.density ?? A.CANOPY.rho)), wind = windAt(); me.v = [Math.sin(yaw)*A.TRIM[0]*scale+wind[0], -A.TRIM[1]*scale, -Math.cos(yaw)*A.TRIM[0]*scale+wind[2]]; fly(1/240,[0,0]); return true;
    };

    /** The wind on his arms and legs: a slow correcting that never stops, and a shake that comes with speed. Each limb goes its own way. */
    function buffet(p, wind, loose = 1) {
      const t = me.clock, q = Math.min(1.2, (wind / 55) ** 2), r = A.rough, more = {}, slow = 0.085 * loose * Math.min(1, wind / 25), fast = 0.026 * q * loose; const shake = (seed) => Math.sin(t * 41 + seed * 2.3) * (0.6 + 0.4 * r(t * 3, seed)) + Math.sin(t * 57 + seed) * 0.5;
      for (const [s, m] of [["_l", 1], ["_r", -1]]) {
        const k = m > 0 ? 0 : 20; more["upperarm" + s] = [slow * r(t * 0.9, k + 1) + fast * shake(k + 1), slow * r(t * 0.8, k + 2) * m, slow * 0.8 * r(t, k + 3)]; more["lowerarm" + s] = [slow * r(t * 1.3, k + 4) + fast * 1.5 * shake(k + 4), fast * shake(k + 5), 0]; more["hand" + s] = [slow * r(t * 1.9, k + 6) + fast * 2.2 * shake(k + 6), 0, 0];
        more["thigh" + s] = [slow * 0.7 * r(t * 0.7, k + 7), slow * 0.6 * r(t * 0.6, k + 8), 0]; more["calf" + s] = [slow * 1.3 * r(t * 0.9, k + 9) + fast * 1.5 * shake(k + 9), 0, 0]; more["foot" + s] = [slow * r(t * 1.4, k + 10) + fast * 1.6 * shake(k + 10), 0, 0];
      }
      more.spine_02 = [slow * 0.35 * r(t * 0.6, 41), slow * 0.4 * r(t * 0.5, 42), 0]; more.head = [slow * 0.5 * r(t * 0.8, 43) + fast * 0.5 * shake(43), 0, slow * 1.2 * r(t * 0.35, 44)]; return guy.bent(p, more);
    }

    /* How he holds himself in the air, each made once from the freefall's box position by aiming his limbs: [out to his side, toward his feet, up his back]. What each is for is from how skydivers fly
       (PERSON.md, "Freefall"): track, legs straight and arms swept back beside him, back flat, chest a little hollow; slow, arms reached out in front of his head and heels up, which backs him up. */
    const HELD = {
      track: { spine_01: 5, spine_02: 6, spine_03: 6, neck_01: 6, head: 10, upperarm: [0.56, 0.80, -0.20], lowerarm: [0.30, 0.93, -0.22], thigh: [0.17, 0.985, -0.03], calf: [0.13, 0.985, 0.10], foot: 22 },
      slow: { spine_01: 2, spine_02: 3, spine_03: 3, upperarm: [0.74, -0.66, 0.02], lowerarm: [0.14, -0.98, 0.12], thigh: [0.40, 0.88, -0.24], calf: [0.20, 0.16, 0.97], foot: 0 },
      tuck: { spine_01: 20, spine_02: 22, spine_03: 20, neck_01: 28, head: 26, upperarm: [0.40, 0.30, -0.87], lowerarm: [-0.20, 0.75, -0.63], thigh: [0.15, -0.74, -0.66], calf: [-0.05, 0.98, -0.17], foot: 30, shins: true } };
    const heldAs = {}; for (const k in HELD) {
      const h = HELD[k], bend = {}; for (const b of ["spine_01", "spine_02", "spine_03", "neck_01", "head"]) if (h[b]) bend[b] = [h[b] * Math.PI / 180, 0, 0]; for (const sd of ["_l", "_r"]) if (h.foot) bend["foot" + sd] = [h.foot * Math.PI / 180, 0, 0];
      const s = guy.solve(guy.bent(guy.at("fall", 0), bend)); for (const [sd, m] of [["_l", 1], ["_r", -1]]) for (const [b, end] of [["upperarm", "lowerarm"], ["lowerarm", "hand"], ["thigh", "calf"], ["calf", "foot"]]) { const i = guy.id[b + sd], e = guy.id[end + sd]; guy.swing(s, i, Guy.between(s.H[e].map((v, a) => v - s.H[i][a]), [h[b][0] * m, h[b][1], h[b][2]])); }
      if (h.shins) for (const [sd, m] of [["_l", 1], ["_r", -1]]) { const a = s.H[guy.id["calf" + sd]], b = s.H[guy.id["foot" + sd]]; guy.arm(s, sd, [mix(a[0], b[0], 0.40) + m * 0.02, mix(a[1], b[1], 0.40), mix(a[2], b[2], 0.40) - 0.07], [m, 0.1, 0.5]); }      // holding his shins
      heldAs[k] = guy.posed(s, [0, 0, 0, 1]); if (h.shins) { const fist = guy.at("open_belly", 1e4, false); for (const b in guy.id) if (/^(index|middle|ring|pinky|thumb)_/.test(b)) heldAs[k].q[guy.id[b]] = Guy.slerp(heldAs[k].q[guy.id[b]], fist.q[guy.id[b]], 0.65); }
    }

    /* Freefall. He turns to face the way you look, and the rest is how he holds himself: W straightens him into a track, S reaches out and backs him up, A and D dip that side and slide; with Shift, W is head down and
       S is over on his back. He is never moved by hand: his arms and legs go first, the air does the rest (air.js), and he has to push back the other way to stop a turn. */
    // Held tucked (Q; it was Space until Ric made that the parachute), W and S throw him over head first or backward, A and D spin him about his length. Let go and he opens out, slows, and the air lays him belly down again (air.js, flips()).
    /** How he means to lie, for flight.js to get him there if the air will: level and facing `off` round from here, tipped by `nose` and `roll`; or, curled up, going round as fast as he can throw himself. */
    const THROWS = [5.4, 5.6]; function means(w, ask, nose, roll, off) {
      const push = sky < 0.5 ? 45 : 4;      // just off the edge he has the push of his legs still
      if (ask) return { rate: [ask[0] * THROWS[0], ask[1] * THROWS[1], 0], firm: 5, push };
      if (w.tuck > 0.5 && (over.off() > 0.6 || Math.hypot(...flight.omega) > 1.2)) return { rate: [null, null, null], push };      // curled up and going round: he lets it go
      const rate = clamp(off * 2.0, -1, 1) * 2.3 * (1 - 0.4 * w.track - 0.3 * w.dive) * (over.off() > 1.2 ? 0 : 1), q = qmul(facing(), qmul(about(0, nose), about(1, -roll))); return { q, rate: turn(Guy.conj(q), [0, 0, -rate]), push };
    }
    function skydive(dt, want, jump, look, curl) {
      const { p, v } = me; sky += dt; const l = Math.hypot(...want), sl = Math.sin(look), cl = Math.cos(look), ahead = l > 0.1 ? (want[0] * sl - want[1] * cl) / l : 0, across = l > 0.1 ? (want[0] * cl + want[1] * sl) / l : 0, hard = l > 2 && !curl, before = style;
      style = ahead > 0.6 && hard ? "dive" : ahead < -0.6 && hard ? "back" : "belly"; steady = style === before ? steady + dt : 0;
      const much = Math.min(1, l / WALK) * (curl ? 0 : 1), on = style === "belly" ? ahead * much : 0, bite = A.bites(v), q = soar;
      const w = { tuck: clamp(q.tuck.to(curl ? 1 : 0, dt), 0, 1), track: clamp(q.track.to(Math.max(0, on), dt), 0, 1), slow: clamp(q.slow.to(Math.max(0, -on), dt), 0, 1), dive: clamp(q.dive.to(style === "dive" ? 1 : 0, dt), 0, 1), back: clamp(q.back.to(style === "back" ? 1 : 0, dt), 0, 1), side: clamp(q.side.to(across * much, dt), -1, 1) };
      // the turn: how far his arms are tipped, then what the air makes of it. The nearer he is and the faster he is already turning, the less he asks for, and near the end he asks for the other way
      const off_ = Math.atan2(Math.sin(look - me.yaw), Math.cos(look - me.yaw)), tip = clamp(q.tip.to(clamp(off_ * 2.4 - turns * 0.85, -1, 1), dt), -1.1, 1.1), sharp = (1 - 0.45 * w.track - 0.3 * w.dive) * (1 - 0.6 * w.tuck);
      if (!me.surfaceFlight) { over.step(dt, curl && l > 0.1 ? [ahead, -across] : [0, 0], w.tuck, bite, sky < 0.5); turns += (tip * 7.5 * sharp * Math.max(0.10, bite) - turns * (0.5 + 1.9 * bite)) * dt; me.yaw += turns * dt; A.falls(dt, v, me.yaw, w); for (let i = 0; i < 3; i++) p[i] += v[i] * dt; }
      if (over.off() > 0.5) steady = 0;
      // he lies on the wind, wherever it comes from: stepping off the edge it is in his face, and he tips forward on to it as he picks up speed. Pitch is hardly damped, so he rocks when he changes
      const fall_ = Math.max(1, -v[1]), into_ = v[0] * Math.sin(me.yaw) - v[2] * Math.cos(me.yaw), lies = clamp(Math.atan2(into_, fall_), -0.4, 1.15) * (1 - w.track) * (1 - 0.8 * w.dive) * (1 - w.back) * (1 - w.tuck) * Guy.ease(clamp(sky / 0.7, 0, 1)), t = me.clock, calm = 1 - 0.5 * w.track;
      const roll = q.roll.to(clamp(w.side * 0.40 + turns * (0.13 + 0.20 * w.track) + tip * 0.07, -0.6, 0.6), dt), nose = q.pitch.to(-lies + w.track * 0.20 + w.dive * 0.45 - w.slow * 0.20 + A.rough(t * 0.5, 9) * 0.05 * calm, dt);
      let at = guy.blend(guy.at("fall", time * guy.FPS), heldAs.slow, w.slow); time += dt; at = guy.blend(at, heldAs.track, w.track); if (w.dive > 0.002) at = guy.blend(at, guy.at("open_dive", 7 - 7 * Math.cos(time * 2)), w.dive); if (w.back > 0.002) { const hips = guy.id.pelvis, low = at.q[hips], b = guy.at("open_back", 7 - 7 * Math.cos(time * 2)); at = guy.blend(at, b, w.back); upright ||= Guy.slerp(guy.at("fall", 0).q[hips], b.q[hips], 0.5); if (w.back < 1) at.q[hips] = w.back < 0.5 ? Guy.slerp(low, upright, w.back * 2) : Guy.slerp(upright, b.q[hips], w.back * 2 - 1); }      // over on to his back he goes feet first, by way of upright: from head down the short way round is the other one, and he would flick between them
      // what steers him: the arm and shoulder on the side he turns to go down into the wind and the others come up, his other knee drops, and he looks where he is going first. Sliding, that whole side goes down. With little air under him he has to reach further
      at = guy.blend(at, heldAs.tuck, w.tuck); const reach = 1 + 0.7 * (1 - Math.min(1, bite)), T = tip * reach, D = w.side, flat = (1 - 0.55 * w.track - 0.5 * w.dive) * (1 - w.tuck), z = (T * 0.26 + D * 0.28) * flat, other = (T * 0.15 + D * 0.18) * flat, few = (1 - Math.min(1, bite * 2.2)) * (1 - w.tuck), wheel = few * 0.30 * Math.min(1, sky * 2);
      const eyes = q.see.to(clamp(off_, -1, 1), dt), right = Math.max(0, z) + Math.min(0, other), left = Math.max(0, -z) + Math.min(0, -other), over_ = 1 - 2 * w.back;      // on his back, down is the other way
      at = guy.bent(at, { spine_02: [0, 0, 0], spine_03: [0, T * 0.10 * over_, T * 0.13 * over_], clavicle_r: [0, 0, right * 0.25 * over_], clavicle_l: [0, 0, -left * 0.25 * over_],
        upperarm_r: [wheel * Math.sin(t * 6.1), wheel * Math.cos(t * 6.1), right * over_], upperarm_l: [wheel * Math.sin(t * 5.6 + 2), wheel * Math.cos(t * 5.6 + 2), -left * over_], lowerarm_r: [0, 0, right * 0.35 * over_], lowerarm_l: [0, 0, -left * 0.35 * over_],
        thigh_l: [-(Math.max(0, T) * 0.20 + Math.max(0, -D) * 0.24) * flat * over_ + few * 0.12 * Math.sin(t * 4.3), 0, 0], thigh_r: [-(Math.max(0, -T) * 0.20 + Math.max(0, D) * 0.24) * flat * over_ + few * 0.12 * Math.sin(t * 4.7 + 1), 0, 0], calf_l: [Math.max(0, T) * 0.16 * flat, 0, 0], calf_r: [Math.max(0, -T) * 0.16 * flat, 0, 0],
        neck_01: [0, 0, -eyes * 0.22 * over_], head: [0, 0, -eyes * 0.36 * over_ - D * 0.12] });
      if (me.surfaceFlight) {
        if (me.sit) at = guy.blend(at, guy.at("open_feet", 0, false), 0.9);
        if (curl && l > 0.1) at = guy.bent(at, { spine_02: [ahead*.35*w.tuck,0,0], upperarm_l: [0,0,across*.45*w.tuck], upperarm_r: [0,0,across*.45*w.tuck] });
        const velocity = into(v); flight.step(dt, velocity, S.surfaces(guy.solve(at),guy), {wind:into(windAt()),rho:me.density??A.CANOPY.rho, cup: w.track, pilot: means(w, curl && l > 0.1 ? [ahead, -across] : null, nose + 0.09 * (1 - w.tuck) + w.track * 0.10 + w.dive * 0.12 - w.slow * 0.02, roll - w.side * 0.22, off_)}); me.v = out(velocity); for (let i=0;i<3;i++) p[i] += me.v[i]*dt;
        const q = flight.q, yaw = q[3]*q[3]+q[2]*q[2] > 0.01 ? -2*Math.atan2(q[2],q[3]) : me.yaw; turns = A.wrap(yaw-me.yaw)/dt; me.yaw += A.wrap(yaw-me.yaw); over.q = qmul(Guy.conj(facing()),q); lay = over.q;
      } else lay = qmul(qmul(about(0, nose), about(1, -roll)), over.q);
      me.origin = [...p]; me.speed = Math.hypot(...me.v); me.turned = 0; me.over = over; show(dt, "sky", buffet(at, me.speed, 1 - 0.35 * w.track - 0.7 * w.tuck), 0.8, qmul(facing(), lay), hang);
      if (((jump && !held) || asking) && sky > 0.15) { if (over.up() < -0.3) style = "back"; toss(style === "belly" && sky < 0.6 && over.off() < 0.5 ? "feet" : style); }
      if (me.doing === "chute") { shown = { q: shown.q.map((q, i) => (i === guy.id.pelvis ? Guy.qmul(lay, q) : q)), t: shown.t }; me.chute.soft = 0.3 + 0.14 * over.off(); }      // thrown just now: however he was lying, he goes on from there
      if (inRock() || (me.doing === "sky" && meets(p, v, 45, 0.8))) drop();      // the ground is coming: the ragdoll braces for it
    }
    const fallBy = (dt, fast) => { const { p, v } = me, s = Math.hypot(...v); v[1] -= G * dt; for (let i = 0; i < 3; i++) { v[i] -= v[i] * Math.min(0.5, G * s / fast ** 2 * dt); p[i] += v[i] * dt; } };

    /** Under his canopy, from reaching for the pilot chute until he lands. pull: [left, right], how far each toggle is wanted down: the only two things that fly it (air.js). */
    let feel = 0; me.rough = 0; me.wind = [0.914, 0.406]; me.windSpeed = 0; me.risers = [0,0]; me.density = null;      // editor enables a synthetic wind; tests can use still air. Direction alone is the terrain roughness query.
    const windAt = () => me.wind ? [me.wind[0]*me.windSpeed,0,me.wind[1]*me.windSpeed] : [0,0,0];
    function fly(dt, pull) {
      if (me.chute.bad) return tumble(dt);
      const c = me.chute, { p, v } = me, [out_, tight] = guy.times[c.way], f = c.fault, open = Guy.ease((c.t - tight - 0.4) / 1.5), has = Guy.ease((c.t - BRAKES) / (FULL - BRAKES)), was = [...v], yaw0 = wing.yaw; c.t += dt; time += dt; if (c.t > out_ + 0.05) me.pack = "open";
      if (c.t < tight) { fallBy(dt, 55); wing.yaw = me.yaw; }
      else {                                                               // the lines snap tight, the cloth bites, and then the wing takes over bit by bit
        const s = Math.hypot(...v), hard = Math.min(A.HARDEST * G, G * (s / A.caught(c.t - tight)) ** 2) * (1 - open); for (let i = 0; i < 3; i++) v[i] -= v[i] / Math.max(s, 0.1) * Math.min(hard * dt, s * 0.5);
        if (f) { X.step(f, dt, c.t - tight, pull, has, me.luck); pull = f.pull; wing.yaw += f.yawed; }
        if ((feel -= dt) <= 0) { feel = 0.1; me.rough = me.wind ? A.behind([p[0], p[1] + 4, p[2]], top, me.wind) : 0; }
        wing.step(dt, v, [pull[0] * has, pull[1] * has], open, me.rough, me.luck, { wind: windAt(), rho: me.density ?? A.CANOPY.rho, risers: me.risers.map(x=>x*has*(f && f.much > 0.45 && f.kind === "twists" ? 0 : 1)), steer: f ? f.steer : 0, sag: f ? f.sag : 0 }); c.fold = [...wing.fold, me.rough * open]; for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
      }
      me.turned = wing.yaw - yaw0; me.yaw = wing.yaw; me.jolt = Math.hypot(v[0] - was[0], v[1] - was[1] + G * dt, v[2] - was[2]) / dt / G; me.origin = [...p]; me.speed = Math.hypot(...v);
      // the wing leans and swings about the rings; he hangs from them and comes after it, late, past it and back
      const roll = wing.roll.x * open, swing = wing.swing.x, h = hung, [l, r] = wing.pull; c.at = Math.min(c.t, FULL); c.fly = [Math.min(1, l + (f ? f.set[0] : 0)), Math.min(1, r + (f ? f.set[1] : 0)), clamp((c.t - tight - 0.5) / 2.5, 0, 1), wing.speed]; c.stall = wing.stall; c.risers = [...wing.riser]; c.q = qmul(facing(), qmul(about(0, -swing), about(1, -roll)));
      if (c.t > tight + 0.3) back(c, p, dt);
      // A separate suspended body's natural period follows its suspension length, not the Blender clip's clock.
      const acceleration = v.map((x,i)=>(x-was[i])/dt), sy=Math.sin(me.yaw), cy=Math.cos(me.yaw);
      payload.step(dt,[acceleration[0]*sy-acceleration[2]*cy, acceleration[0]*cy+acceleration[2]*sy,acceleration[1]+G],wing.rate);
      const br = payload.angle[1]*open, bp = payload.angle[0]*open, tw = payload.angle[2]*open, whole = qmul(about(2, -(me.yaw + tw + (f ? f.turn : 0))), qmul(about(0, -bp), about(1, -br)));
      if (c.t > tight + 2) { let d = 0; const x = p[0] + v[0], z = p[2] + v[2]; d = p[1] - HANGS - Math.max(top(x, z), top(p[0], p[2])); me.high = d; } else me.high = 99;
      const near = h.brace.to(clamp((13 - me.high) / 9, 0, 1), dt), fore = h.pitch.v * 0.32, over = h.roll.v * 0.3, sway = A.rough, t = me.clock, free = open;      // brace: legs out in front as the ground comes
      const tl = h.l.to((fore + sway(t * 0.7, 3) * 0.10 - 0.05) * free, dt), tr = h.r.to((fore + sway(t * 0.65, 13) * 0.10 - 0.02) * free, dt), kl = h.kl.to((0.16 + sway(t, 4) * 0.12 + Math.max(0, -fore) * 0.8) * free, dt), kr = h.kr.to((0.10 + sway(t * 0.9, 14) * 0.12 + Math.max(0, -fore) * 0.8) * free, dt), lean = r - l, look = h.turn.to(clamp(lean * 0.55 + sway(t * 0.3, 6) * 0.16, -0.7, 0.7) * free, dt), nod = h.nod.to((0.10 + near * 0.30 - Math.min(l, r) * 0.12) * free, dt);
      const more = { thigh_l: [tl - near * 0.42, -over - lean * 0.07 * free, 0], thigh_r: [tr - near * 0.30, -over - lean * 0.07 * free, 0], calf_l: [Math.max(0, kl) + near * 0.34, 0, 0], calf_r: [Math.max(0, kr) + near * 0.30, 0, 0], foot_l: [0.22 * free * (1 - near) + sway(t * 1.1, 5) * 0.06, 0, 0], foot_r: [0.25 * free * (1 - near) + sway(t, 15) * 0.06, 0, 0], spine_01: [-bp * 0.10, 0, 0], spine_02: [near * 0.08, lean * 0.09 * free, 0], spine_03: [0, lean * 0.08 * free, -lean * 0.06 * free], neck_01: [nod * 0.4, 0, -look * 0.4], head: [nod * 0.6, 0, -look * 0.6] };
      let pose_ = guy.bent(guy.at("open_" + c.way, c.at * guy.FPS, false), more); const blows = me.speed * (1 - 0.4 * open); if (c.t < tight) pose_ = buffet(pose_, blows, 0.7);
      const rest = guy.solve(guy.at("open_" + c.way, c.at * guy.FPS, false)), mid = guy.rings(rest);
      show(dt, "chute", pose_, c.soft, whole, hang, (s) => {
        const hold = f ? f.hold : 0;      // wound up, he has hold of the risers and pulls them apart; cutting a line, his right hand is up at it
        if (has > 0 || hold > 0) for (const [side, m, k] of [["_l", 1, l], ["_r", -1, r]]) {      // his fists are on the toggles, wherever the lines have them
          const g = guy.grip(rest, side), riser = wing.riser[m>0?0:1], toggle = [0, 1, 2].map((i) => g[i] - mid[i] + TOGGLE(m, k)[i]), front = [m*.225,.08,.50-riser*.10], at = toggle.map((x,i)=>mix(x,front[i],Guy.ease(clamp(riser*3,0,1)))), up_ = f && f.kind === "over" ? (m < 0 ? hold : 0) : hold, to = turn(c.q, at).map((x, i) => mix(x, (f && f.kind === "over" ? turn(c.q, [f.side * 0.14, -0.02, 0.62 + 0.03 * Math.sin(me.clock * 19)]) : turn(whole, [m * 0.25, 0.03, 0.36]))[i], up_)), sure = Math.max(has, up_), now = guy.grip(s, side), e = Guy.ease(k * 1.15), a = guy.id["upperarm" + side], b = guy.id["lowerarm" + side], h_ = guy.id["hand" + side];
          const own = [0, 1, 2].map((i) => s.H[b][i] - (s.H[a][i] + s.H[h_][i]) / 2), ol = Math.hypot(...own) || 1, pole = turn(whole, [m * 0.5, 0.6, -0.9]); me.toggles[side] = to; guy.arm(s, side, now.map((q, i) => mix(q, to[i], sure)), own.map((q, i) => mix(q / ol, pole[i], e))); me.grips[side] = guy.grip(s, side);
        }
        feet.free(s, me.origin, me.yaw);
      });
      const y = floor(p[0], p[2], p[1] - 0.2, p[1] - HANGS - 0.05), up = y === null ? null : slope(p[0], y, p[2], 0.22);
      if (y !== null && c.t > tight + 1 && -v[1] < SAFE && up[1] > WALL + 0.1) {      // down, on his feet
        me.spent = { way: c.way, fault: c.fault, t: c.t, at: c.at, p: [...p], q: c.q, fly: c.fly, fold: c.fold, pilot: c.pilot, nose: c.nose, towed: true, ground: y, gone: 0, lies: 0, age: 0, yaw: me.yaw, swing, roll, drift: [v[0], v[2]] };
        me.chute = null; me.pack = "open"; me.p = [p[0], y, p[2]]; legs = clamp(-v[1] / 5, 0.25, 1); const s = Math.hypot(v[0], v[2]), f = Math.min(1, RUN / (s || 1)); me.v = [v[0] * f, 0, v[2] * f]; me.up = up; me.grounded = true; seen = y; jumped = 0.5; me.doing = "run"; me.speed = s * f; stride = 0; still(body_); was_(me.v); room(me.p, me.v, true); return;
      }
      if (y !== null || inRock() || (open > 0.4 && depth(p[0], p[1] + 5, p[2]) > 0)) drop();      // into a wall, he or his canopy, or down too hard
    }
    /** The pilot chute is out and the pack stays shut (faults.js). "foot": its line is round his ankle and drags him feet up; the last two seconds of the move go round until the ground. "tow": it drags from his back, and he can reach round for its line. */
    function tumble(dt) {
      const c = me.chute, f = c.fault, { p, v } = me, foot = f.kind === "foot", [slow, spin, lean] = FALL[f.kind], tight = guy.times[c.clip][1], was = [...v], k = Guy.ease((c.t - tight) / 1.6); c.t += dt; time += dt;
      fallBy(dt, c.t < tight ? 55 : slow); c.spin += spin * k * dt * (1 + 0.25 * Math.sin(c.t * 1.3)); me.jolt = Math.hypot(v[0] - was[0], v[1] - was[1] + G * dt, v[2] - was[2]) / dt / G; me.origin = [...p]; me.speed = Math.hypot(...v); me.high = 99;
      const a = lean * k, whole = qmul(about(2, -me.yaw - c.spin), qmul(about(0, -a), about(1, -0.12 * k * spin * Math.sin(c.t * 2.1)))), T0 = foot ? 1.15 : 1.5, freed = X.drag(f, dt, me.luck); c.q = whole; c.at = Math.min(c.t, 1.9);
      const at = foot ? (c.t < FULL ? c.t : LOOP + (c.t - LOOP) % (FULL - LOOP)) : f.tug ? 0.55 + 0.36 * Math.sin(Math.PI * Math.min(1, f.tug / 1.1)) : Math.min(c.t, 1.8); c.fly = [0, 0, Guy.ease((c.t - T0) / 0.3), me.speed];
      show(dt, f.tug ? "tug" : "chute", buffet(guy.at("open_" + c.clip, at * guy.FPS, false), me.speed, 0.5), c.soft, whole, hang, (s) => { if (c.t > T0) { c.live = true; tows(c, s, dt); } });
      if (freed) { c.bad = false; c.fault = null; c.live = c.towed = false; c.t = c.at = guy.times[c.way][1] - 0.35; return; }      // the pin is out, and it opens like any other
      if (inRock() || floor(p[0], p[2], p[1] - 0.2, p[1] - HANGS - 0.05) !== null || meets(p, v, 30, 0.35)) drop();
    }
    /** The pilot chute on its line, from his ankle or from his shut pack, wherever those are now, `s` being how he stands: flown by air.js like the one behind his wing. PIN: where the line goes into the pack, on him standing. What land.js is given is seen from c.q, about the rings. */
    const PIN = [-0.012, 0.17, 1.23], towed = { foot: A.pilot(1.9), tow: A.pilot(2.9) };
    function tows(c, s, dt, ground) {
      const f = c.fault, o = towed[f.kind], b = guy.id.spine_03, put = (q) => out(q).map((x, i) => x + me.origin[i]), r = put(guy.rings(s)), pin = put(turn(s.Q[b], PIN.map((x, i) => x - guy.head[b][i])).map((x, i) => x + s.H[b][i])), foot = put(s.H[guy.id.foot_r]), at = f.kind === "foot" ? foot : pin;
      if (!c.towed) { o.start(at, me.v, me.clock); c.towed = true; } o.step(dt, at, ground, windAt()); const own = Guy.conj(c.q), see = (d) => turn(own, [-d[0], d[2], d[1]]), from = (q) => see(q.map((x, i) => x - r[i]));
      c.p = r; c.pin = from(pin); c.foot = from(foot); c.pilot = [...from(o.p), o.tight]; c.nose = see(o.nose);
    }
    const was_ = (v) => { was = [...v]; };
    /** The pilot chute behind the canopy `c`, whose rings are at `p`: air.js flies it, and this says where it is as the wing sees it, for land.js. SEWN: where its line is sewn on, the same as in BODY_VS. */
    const SEWN = [0, 0.1, 4.24], back = pilot_();
    function pilot_() { const tow = A.pilot(); return (c, p, dt, ground) => {
      const o = turn(c.q, SEWN), at = [p[0] - o[0], p[1] + o[2], p[2] + o[1]]; if (!c.towed) { tow.start(at, me.v, me.clock); c.towed = true; } tow.step(dt, at, ground, windAt()); const own = Guy.conj(c.q), see = (d) => turn(own, [-d[0], d[2], d[1]]);
      c.pilot = [...see(tow.p.map((v, i) => v - p[i])), tow.tight]; c.nose = see(tow.nose);
    }; }
    /** One that is still tied to him goes where he goes, and comes down after him. */
    function trails(c, dt) {
      if (me.doing !== "fall") { if ((c.gone += dt) >= 1) me.spent = null; return; } if (rag.hits) c.ground = floor(me.p[0], me.p[2], me.p[1] + 0.4, me.p[1] - 1.5) ?? me.p[1] - 0.15;
      if (me.bones) tows(c, guy.fromParts(me.bones, 0.3), dt, c.ground + 0.12); c.fly = [0, 0, 1, me.speed];
    }
    /** The canopy once he is down: with nobody's weight on it, it stops flying, comes over behind him and settles on the ground. */
    function settling(dt) {
      const c = me.spent; if (c.tied) return trails(c, dt); const a = c.age += dt, over = 1.5 * A.ease(a / 2.1) * (0.55 + 0.45 * A.ease(a / 1.4)), slow = Math.exp(-a * 1.6); if (a > LIES) { me.spent = null; me.pack = "shut"; return; }
      c.p[0] += c.drift[0] * slow * dt * 0.5; c.p[2] += c.drift[1] * slow * dt * 0.5; c.p[1] = Math.max(c.ground + 0.12, c.p[1] - dt * 0.9); c.lies = clamp((a - 0.7) / 1.9, 0, 1); c.gone = clamp((a - LIES + 1.2) / 1.2, 0, 1);
      c.fly = [c.fly[0] * slow, c.fly[1] * slow, 1 - 0.75 * A.ease(a / 1.6), 9 * slow]; c.q = qmul(about(2, -c.yaw), qmul(about(0, -c.swing * (1 - A.ease(a)) - over), about(1, -c.roll * (1 - A.ease(a / 1.5))))); back(c, c.p, dt, c.ground + 0.15);
    }

    // --- falling: ragdoll.js has him, from the pose and the speed he had
    const near = (x, y, z, r) => { const o = me.origin, X = o[0] - x, Y = o[1] + z, Z = o[2] + y, d = depth(X, Y, Z) + r; if (d <= 0) return null; const n = into(slope(X, Y, Z, 0.09)); return [n[0], n[1], n[2], Math.min(d, 0.25)]; };
    function drop() { const c = me.chute, tied = c && c.bad && c.live ? { way: c.way, fault: c.fault, t: c.t, at: c.at, p: [...me.p], q: c.q, fly: c.fly, foot: c.foot, pin: c.pin, pilot: c.pilot, nose: c.nose, tied: true, live: true, gone: 0, lies: 0, age: 0, ground: -1e9 } : null;
      me.dead = false; me.out = me.harm = me.knock = 0; rag.start(me.bones, into(me.v), [0, 0, 0], 1); me.doing = "fall"; me.grounded = false; me.chute = null; me.spent = tied; down = 0; rise = null; limp(); }
    const limp = () => { me.bones = rag.pose(); const s = guy.fromParts(me.bones, rag.fist); me.skin = guy.lists(s); return s; };
    function fall(dt, jump) {
      const n = Math.max(1, Math.ceil(dt * 60 - 0.2)); for (let i = 0; i < n; i++) {
        const h = dt / n, was = {}; for (const k of ["head", "chest", "pelvis"]) was[k] = by[k].v; rag.step(h, near); if (!rag.hits || me.dead) continue;
        const hit = (k) => Math.hypot(...by[k].v.map((v, j) => v - was[k][j] + (j === 2 ? G * h : 0))), head = hit("head"), trunk = Math.max(hit("chest"), hit("pelvis"));
        if (head > BLOW) me.harm += (head / KILLS.head) ** 4; if (trunk > BLOW) me.harm += (trunk / KILLS.trunk) ** 4; me.knock = Math.max(me.knock, head);
        if (me.harm >= 1) { me.dead = true; rag.awake = 0; me.out = 0; }
        else if (rag.awake === 0 && !me.out) { me.dazed = DAZED; me.out = mix(OUT[0], OUT[1], clamp((me.knock - 6) / 9, 0, 1)); }      // the ragdoll says when a knock puts him out
      }
      if (me.out) me.out = Math.max(1e-3, me.out - dt);
      const c = out(rag.middle()), slow = Math.max(...rag.parts.map((p) => Math.hypot(...p.v))); me.p = c.map((v, i) => v + me.origin[i]); me.v = out(by.pelvis.v); me.speed = Math.hypot(...me.v); limp(); me.awake = rag.awake; if (((jump && !held) || asking) && !me.dead && !me.out && !me.spent?.tied && Object.keys(me.ready).some((k) => !FALL[k]) && !inRock() && drops(me.p)) return tossed();
      down = rag.hits && slow < 1.1 ? down + dt : Math.max(0, down - dt); if (!me.dead && down > 0.8 && me.out <= 1e-3) stand();
    }
    /** Throws it out of a tumble: he is taken from the ragdoll as he lies, and goes on from there. On his back it can catch on him, as it can in a skydive. */
    function tossed() {
      const s = limp(), f = out(turn(by.chest.q, [0, -1, 0])), c = out(guy.rings(s)); if (Math.hypot(f[0], f[2]) > 0.3) me.yaw = Math.atan2(f[0], -f[2]);
      me.p = c.map((v, i) => v + me.origin[i]); me.origin = [...me.p]; me.spent = null; me.knock = me.harm = 0; still(soar); steady = 9; style = f[1] > 0.3 ? "back" : "belly";
      toss(style); if (me.doing === "chute") { shown = guy.posed(s, facing()); kind = "down"; me.chute.soft = 0.5; }
    }
    function stand() {                                                       // back on his feet, where he stopped
      const o = [...me.origin], at = [...me.p], s = limp(), f = out(turn(by.chest.q, [0, -1, 0])), y = floor(at[0], at[2], at[1] + 0.35, at[1] - 2); if (Math.hypot(f[0], f[2]) > 0.3) me.yaw = Math.atan2(f[0], -f[2]);
      me.p = [at[0], y ?? at[1] - 0.2, at[2]]; me.v = [0, 0, 0]; me.speed = 0; me.grounded = true; me.up = slope(me.p[0], me.p[1], me.p[2], 0.22); seen = me.p[1]; legs = 0; me.out = 0; jumped = 0.9; me.pack = "shut"; room(me.p, me.v, true);
      const d = into([0, 1, 2].map((i) => o[i] - me.p[i])); guy.move(s, [d[0], d[1], d[2] - Guy.FLOOR]); shown = guy.posed(s, facing()); kind = "down"; rise = { t: 0 }; me.doing = "stand"; pose(0);
    }

    /** Once a frame. want: [x, z], which way to go and how fast; jump: is it held (in the air it throws the pilot chute); look: the way the camera looks; pull: [left, right],
        how far down each toggle is wanted, 0 to 1: all there is to do under a canopy. */
    me.step = (dt, want = [0, 0], jump = false, look = me.yaw, pull = [0, 0], curl = false) => {
      if (dt <= 0) return me; const d = me.doing; me.clock += dt; if (me.grounded || d === "chute") asking = false; me.turned = 0; me.jolt = 1; if (d !== "chute") me.rough = feel = 0; if (me.spent) settling(dt);
      if (d === "fall") fall(dt, jump); else if (d === "sky") skydive(dt, want, jump, look, curl); else if (d === "chute") fly(dt, pull); else if (rise) { me.v = [0, 0, 0]; pose(dt); } else walk(dt, want, jump); held = jump;
      const s = Math.hypot(...me.v), a = into(me.v); me.blow = s > 0.5 ? [-a[0] / s, -a[1] / s, -a[2] / s, s] : [0, 0, 1, 0]; return me;      // the air going past him, for his clothes
    };
    /** Where the eye will be if he goes off the edge in front of him, or as he is falling now: for land.js to have the wall and the landing ready. None if there is no
        edge near. yaw: the way he looks, which is the way he will go if he is standing. */
    me.ahead = (yaw) => {
      let p, v; const path = [];
      if (me.doing === "chute" && me.chute.t > 3) { for (let t = 2; t < 16; t += 2) { const x = me.p[0] + me.v[0] * t, z = me.p[2] + me.v[2] * t, y = me.p[1] + me.v[1] * t, h = top(x, z) + 2; path.push([x, Math.max(y, h), z]); if (y < h) break; } return path; }
      if (me.flying) { p = [...me.p]; v = [...me.v]; if (me.harm > 0 || rag.hits || p[1] - top(p[0], p[2]) < 4) { if (me.speed > 3) for (const t of [0.7, 1.6]) { const x = p[0] + v[0] * t, z = p[2] + v[2] * t; path.push([x, top(x, z) + 2, z]); } return path; } }      // tumbling: on down the slope
      else {
        const go = me.speed > 0.5 ? Math.atan2(me.v[0], -me.v[2]) : yaw, x = Math.sin(go), z = -Math.cos(go); if (!me.grounded) { p = [...me.p]; v = [...me.v]; }
        else { let edge = null; for (let d = 0; d < 36 && edge === null; d += 2) { const h = top(me.p[0] + x * d, me.p[2] + z * d); if (h - top(me.p[0] + x * (d + 8), me.p[2] + z * (d + 8)) > 9) edge = d; } if (edge === null) return path; const h = top(me.p[0] + x * edge, me.p[2] + z * edge); for (let i = 0; i < 9 && top(me.p[0] + x * edge, me.p[2] + z * edge) > h - 3; i++) edge++; p = [me.p[0] + x * edge, h + 1, me.p[2] + z * edge]; v = [x * RUN, 0, z * RUN]; }
      }
      const y0 = p[1]; let last = 1e9; for (let t = 0; t < 14 && path.length < 9; t += 0.1) { const s = Math.hypot(...v); v[1] -= G * 0.1; for (let i = 0; i < 3; i++) { v[i] -= v[i] * G * s / TERMINAL ** 2 * 0.1; p[i] += v[i] * 0.1; } if (p[1] < top(p[0], p[2]) + 1) { path.push([p[0], top(p[0], p[2]) + 2, p[2]]); break; } if (last - p[1] > 28) { path.push([...p]); last = p[1]; } }
      return y0 - p[1] > 6 || me.flying ? path : [];
    };
    me.launch = (v) => { me.v = [...v]; drop(); return me; };                // for tests and for whatever throws him
    Object.defineProperty(me, "flying", { get: () => me.doing === "fall" || me.doing === "sky" || me.doing === "chute" });      // `p` is the middle of him then, and not his feet

    /* The camera: behind his right shoulder, looking the way the mouse points, and never in the rock. It comes in at once when something is in the way
       and goes back out slowly, so it doesn't jump about beside a wall. */
    const cam = { far: 3.4, now: 3.4, at: null, fov: 1.05, shake: 0, drop: A.spring(1.1, 0.34), lag: [0, 1, 2].map(() => A.spring(0.9, 0.9)) };
    me.eye = (dt, yaw, pitch) => {
      const cp = Math.cos(pitch), f = [Math.sin(yaw) * cp, Math.sin(pitch), -Math.cos(yaw) * cp], r = [Math.cos(yaw), 0, Math.sin(yaw)], fell = me.flying, wing = me.chute && me.chute.t > 1.9;
      cam.goal = mix(cam.goal || cam.far, wing ? Math.max(cam.far, me.chute.bad ? 7 : 12) : fell && me.doing !== "fall" ? Math.max(cam.far, 3.8 + 0.5 * Math.min(1, me.speed / 55)) : cam.far, 1 - Math.exp(-dt * 1.6)); cam.lift = mix(cam.lift || 0, wing ? (me.chute.bad ? 0.7 : 2.4) : 0, 1 - Math.exp(-dt * 1.6));      // far enough back to see his whole wing
      const to = fell ? [me.p[0], me.p[1] + 0.45 + cam.lift, me.p[2]] : [me.origin[0], me.origin[1] + 1.55, me.origin[2]]; if (!cam.at || Math.hypot(...to.map((v, i) => v - cam.at[i])) > 12) cam.at = to; const e = fell || rise || cam.soft > 0 ? 1 - Math.exp(-dt * 14) : 1; cam.soft = fell || rise ? 0.5 : Math.max(0, (cam.soft || 0) - dt);
      cam.at = cam.at.map((v, i) => mix(v + (fell ? me.v[i] * dt : 0), to[i], e)); let side = 0.42; const c = [...cam.at];
      // an opening is felt: the eye goes on down past him as he is stopped, and shakes; at speed the wind shakes it and the view widens
      const hit = me.doing === "chute" ? Math.max(0, me.jolt - 1.6) : 0, rush = fell ? Math.min(1.2, (me.speed / 55) ** 2) : 0; cam.shake = Math.max(cam.shake * Math.exp(-dt * 3.2), Math.min(1, hit * 0.2)); if (dt > 0) c[1] += cam.drop.to(-Math.min(1.5, hit * 0.32), dt);
      const sh = cam.shake * 0.13 + rush * 0.011 + (me.rough || 0) * 0.012, t = me.clock; c[0] += sh * (Math.sin(t * 37) + 0.6 * Math.sin(t * 61 + 1)); c[1] += sh * (Math.sin(t * 43 + 2) + 0.6 * Math.sin(t * 71)); cam.fov = mix(cam.fov, 1.05 + (me.doing === "sky" ? 0.15 : 0.22) * rush + (me.doing === "run" ? 0.05 : 0), 1 - Math.exp(-dt * 2.5));
      for (let k = 0; k < 6; k++) { const d = depth(...c) + 0.21; if (d <= 0) break; const n = slope(...c); for (let i = 0; i < 3; i++) c[i] += n[i] * Math.min(d + 0.01, 0.3); }      // he may lie against rock: what it looks at has to be clear of it
      while (side > 0 && depth(c[0] + r[0] * side, c[1], c[2] + r[2] * side) > -0.2) side -= 0.07; side = Math.max(0, side);
      // falling, the eye is a second jumper behind him and not a stick on his back: when he picks up speed or slides off he goes first, and it catches up
      const air = me.doing === "sky" ? me.v : null, was = cam.v || air; cam.v = air && was.map((q, i) => q + (air[i] - q) * (1 - Math.exp(-dt * 1.7))); const gone = [0, 1, 2].map((i) => cam.lag[i].to(air ? clamp((cam.v[i] - air[i]) * 0.16, -1.1, 1.1) : 0, dt));
      if (Math.hypot(...gone) > 0.01 && depth(c[0] + gone[0], c[1] + gone[1], c[2] + gone[2]) < -0.4) for (let i = 0; i < 3; i++) c[i] += gone[i];
      const a = [c[0] + r[0] * side, c[1], c[2] + r[2] * side]; let free = cam.goal;
      for (let d = 0.1; d < cam.goal;) { const k = depth(a[0] - f[0] * d, a[1] - f[1] * d, a[2] - f[2] * d); if (k > -0.2) { free = Math.max(0.05, d - 0.1); break; } d += clamp(-k * 0.6, 0.1, 0.5); }
      cam.now = free < cam.now ? free : Math.min(free, cam.now + (free - cam.now) * (1 - Math.exp(-dt * 3))); me.near = cam.now < 0.75;      // so close that he would fill the view: he isn't drawn
      return { p: a.map((v, i) => v - f[i] * cam.now), f, fov: cam.fov };
    };
    me.feet = feet.feet; me.back = (by) => { cam.far = clamp(cam.far * by, 1.6, 12); }; return me;
  }
  return { make, WALK, RUN };
})();
if (typeof module === "object") module.exports = Body;
