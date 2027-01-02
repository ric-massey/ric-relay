"use strict";
/* The person in the world: what stands on the rock, walks, runs, jumps, falls, skydives and flies his canopy, and where the camera that follows goes. No graphics and no page in here.

   Ric, 2026-12-30: "can you add in a person? like get ready for that?", and then the real one: he is posed by person.js from the moves made in Blender (PERSON.md), played by the
   distance covered and never the clock, or his feet slide. `skin` is every bone's turn and move, for land.js to draw him by; `bones` is the same for the ragdoll's fifteen
   parts ({ q, x } from his rest pose: metres, Z up, he faces -Y, his left is +X). Both are about `origin` in the map (metres, Y up).

   `doing`: stand, walk, run, slide, air; fall (the ragdoll has him); sky (freefall, held by his own muscles); chute (from reaching for the pilot chute until he lands).

   The world is one function, `depth(x, y, z)`: how many metres into rock this is, less than 0 in the open (land.depth). `top(x, z)` is about how high the ground
   is. feet.js has his feet: what is here only says how fast, which way and how he leans. Numbers from the walk and run are PERSON.md's; the rest (how steep is too steep, how high he jumps) are set by feel and are Ric's to change. */
const Body = (() => {
  const F = typeof Feet === "object" ? Feet : require("./feet.js"), Cloth = typeof Drape === "object" ? Drape : require("./drape.js"), Fingers = typeof Hands === "object" ? Hands : require("./hands.js"), A = typeof Air === "object" ? Air : require("./air.js"), PW = typeof PackWork === "object" ? PackWork : require("./packwork.js"), S = typeof Flight === "object" ? Flight : require("./flight.js"), X = typeof Faults === "object" ? Faults : require("./faults.js"), Pack = typeof Packing === "object" ? Packing : require("./packing.js"), H = typeof Haul === "object" ? Haul : require("./haul.js"), Cut = typeof Cutaway === "object" ? Cutaway : require("./cutaway.js"), E = typeof Exits === "object" ? Exits : require("./exits.js");
  const WALK = 1.4, RUN = 1609.344 / 300, JUMP = 2.9, STEP = 0.42, G = 9.81, TERMINAL = 55;      // metres a second: he runs a five minute mile (Ric, 2026-12-31), which the run is made for (PACE in tools/mocap.py); the most he steps up without climbing, metres
  const SLIDES = 0.62, WALL = 0.40;                                          // how level the ground is (1 flat, 0 upright): under the first he slides, under the second there is nothing to stand on
  const LETGO = 5.5;                                                         // falling faster than this (a drop of about 1.5 m) he is the ragdoll's, or, with room under him, skydiving
  // How a body with weight gets going, stops and turns. Ric, 2026-12-30: "i want it to seem lie an actual human". Set by feel, a bit quicker than people really are so he does as he is told
  const STARTS = 5, STOPS = 8.5, CORNERS = 13, SPINS = 5.5;                  // metres a second each second: speeding up, braking, sideways in a turn; and radians a second, turning on the spot
  const DIP = [0.13, 0.05];                                   // seconds his knees bend before a jump, standing and running
  // The air. Set by feel and by what is usual, not measured, and Ric's to change
  const ROOM = 24;                                                           // metres of air under him before a fall is a skydive and not a tumble
  const HANGS = 1.394;                                                       // the rings on his harness above the soles of his shoes: under his canopy, and in freefall, he is placed by them
  const SAFE = 6.5;                                                          // the hardest landing he keeps his feet in, metres a second downward. How the canopy flies is in air.js
  const LETS = (t) => t < 5.15 || t > 6.1 ? 0 : 0.33 * Math.sin(Math.PI * (t - 5.15) / 0.95);      // letting the brakes off, seconds into the opening: both toggles a third of the way down and up again
  const TAKES = [4.05, 4.9];                                                 // seconds into the opening: his hands go to the toggles, and have them (TOGGLES in tools/opening.py)
  const FULL = 6.6, BRAKES = 5.7;                                            // seconds into the opening (tools/opening.py): wing full and hands up; and the brakes let off, from when the toggles are his
  /* Unstowing them is the player's to do (TODO.md 4.1, 4.2; Ric, 2027-01-01), where `me.unstows` is on, as the game has it; without it they come off by themselves. RESEARCH.md, 4.1, says what was read, seen and judged.
     Until then his fists wait on them (WAITS, seconds into the opening) and the stowed brakes hold the tail part way down. SET: how far, of a whole pull: shallow for an opening with a slider (40 cm on a maker's chart), deep for one without (half way from there
     to the stall, a maker's rule). To let them off he pulls both down past that (PAST, judged), in DOWN seconds (about half a second on film, with taking hold). Line, tail and hand are one from there: held down the wing does not surge, let up it does */
  const WAITS = 4.95, SET = { shallow: 0.4, deep: 0.65 }, PAST = 0.15, DOWN = 0.3, SNAP = { for: 1, lets: 3.5 };      // SNAP: steering as they come off, he pushes the other toggle right up (Johnny Utah): for so many seconds after, so many whole pulls a second. On film about a quarter of a second
  /* Taking them by himself (Ric, 2027-01-01), where `me.takes` is on, as the game has it. Nobody steering as it opens, he takes them as soon as the wing is full. Steering, he has the back risers instead, and takes them LETS_BE seconds after he was last asked to turn (Ric: "about a second after you let go"). E takes them
     sooner. With two canopies out he leaves them for E. Not before the wing is full, nor while line twists have his hands.
     How a hand goes from a stowed toggle to the back riser beside it, or back: in GRABS seconds it opens, goes over and closes, and only closed can it pull (grabs()). HOLDS_ON: how high over his rings, metres: on the riser over the stowed toggle, just under its link (USPA's "above the toggle"), and on the stowed toggle itself, where his fists wait; ONRISER() is the middle of the riser there, which swings as the wing fills (c.sway, land.js). The toggle is a handle lying across, palm forward; the riser is a strap standing up, and he has it as one has a rope overhead: ONTO is how his left hand is turned, palm in and thumb up, the strap slantwise through the HOLLOW of it (metres from the middle of his knuckles: along the hand, out of the palm), his fingers round it (ROUND, degrees as in hands.js) and his elbow out to the side and a little ahead (OUTWARD). All three were searched for against limits.js, since the first grip, turned in by eye, bent his wrist right back (Ric, the same day: "wtf is that hand and wrist doing"). KEYED: how far one key pulls, 4 inches of the 6. S alone, or a stick, stops there on
     both, which slows him; A and D together (`me.hauls`) go on to where it stalls (Ric, the same day). The times are judged */
  const LETS_BE = 1, GRABS = 0.3, HOLDS_ON = [0.462, 0.365], ONTO = [0.6107, -0.4299, 0.4417, -0.4971], HOLLOW = [0.006, 0.024], OUTWARD = [0.455, -0.455, -0.766], ROUND = { bend: [[60, 90, 44], [64, 92, 46], [67, 92, 46], [70, 88, 44]], apart: [-1, 0, 0, 0], thumb: [[0.74, 0.50, 0.45], [0.66, 0.72, -0.20], [0.42, 0.62, -0.66]] }, KEYED = 0.7, ONRISER = (m, z, tug, sway) => { const t = (z - 0.18) / 0.327; return [m * (0.148 + 0.076 * t), 0.036 + (0.105 + sway[0]) * t, z + sway[1] * t - A.REAR.stroke * tug]; }, grabs = (g) => ({ over: A.ease((g - 0.12) / 0.6), shut: A.ease((g - 0.68) / 0.32), open: A.ease(g / 0.25) * (1 - A.ease((g - 0.68) / 0.32)) });
  /* Where his toggles are, metres from where the canopy files have them. Ric, 2026-12-30, with a photograph of a real one: "See something different with how far they are reaching for the handles?" Until he takes them they are
     stowed, lying flat on the back of the back risers (stows() in links.js), and his fists wait on them there (STOWED); they peel off into his hands as he pulls (c.stow: how far each still lies there). Then they come off, and are only in his hands: arms nearly straight, up and out (HIGH), the brake line straight from there to the wing. A full pull ends at his hips (HIPS), out in front of him on the way */
  const STOWED = [-0.012, 0.022, 0.068], HIGH = [0.232, -0.158, 0.341], HIPS = [0.02, -0.04, -0.58], FREE = [5.15, 5.7], UP = [5.6, 6.5];
  const TOGGLE = (side, k, up) => { const from = STOWED.map((v, i) => mix(v, HIGH[i], up)), b = Math.sin(Math.PI * k); return [side * (mix(from[0], HIPS[0], k) + 0.02 * b), mix(from[1], HIPS[1], k) - 0.17 * b, mix(from[2], HIPS[2], k)]; };
  const REVERSED = 2;                                                       // how many times round he is wound by turning hard one way and straight away hard the other. Ric, 2027-01-01: "you get like two twists"
  const FALL = { foot: [50, 1.1, 0.10], tow: [54, 0, 0], weak: [55, 0, 0] };                   // when his pack stays shut (faults.js): how fast he still falls, how fast he is spun (radians a second), how far he is thrown over
  const NEAR = 1.7;                                                          // how close to his canopy he has to be to pack it
  const LIES = 6;                                                            // seconds until his canopy has finished settling
  const BALLS = [[0.62, 0.23], [1.02, 0.23], [1.42, 0.23], [1.68, 0.13]], FEET = [[0.2, 0.17], ...BALLS];    // what of him can't go into rock: height above his feet, radius. His feet only count in the air: on the ground they find their own height
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const turn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  const about = (axis, a) => [axis === 0 ? Math.sin(a / 2) : 0, axis === 1 ? Math.sin(a / 2) : 0, axis === 2 ? Math.sin(a / 2) : 0, Math.cos(a / 2)];
  // his frame to the map's and back: he faces -Y with Z up, the map at yaw 0 looks along -Z with Y up
  const out = (v) => [-v[0], v[2], v[1]], into = (v) => [-v[0], v[2], v[1]];

  /* What a fall does to him. Ric, 2026-12-30: "falls are realistic in the death. but not broken bones. also heads being knocked out will be important." So nothing
     is counted down: he is all right, knocked out, or dead, by how hard his head and trunk are really hit as he lands and tumbles. Broken bones are begun but switched off
     (`me.breaks`): "im going to add in broken bones.. i just need it to be realistic so i didnt want to do it yet". ragdoll.js says which (BREAKS), and `me.broken` keeps them until he is put down somewhere new. Each blow
     adds to `harm` by the fourth power of its speed over these, so one bad one kills and many small ones hardly count; at 1 he is dead. Set so that about
     half of falls on to flat rock kill from 12 to 14 m (the figure usually given for people is four or five storeys) and hardly any do from 5. */
  const KILLS = { head: 18.5, trunk: 13.7 }, BLOW = 3;                       // metres a second lost in one blow; less than BLOW is only a bump
  const LIMPS = [0.75, 0.45], LEGS = /^(foot|calf|thigh)/;                     // metres a second he can manage with one leg broken, and with both. Real people mostly could not walk at all; judged, so that the game goes on
  const OUT = [5, 16], DAZED = 12;                                           // seconds he is out, for the lightest knock that does it and the worst he lives through; and how long after that he can't run

  function make({ depth, top, brush }, Rag, Guy, moves) {
    const rag = Rag.make(), by = rag.by, guy = Guy.make(moves), feet = F.make(guy, (...a) => floor(...a));      // feet.js has the ground under him
    const me = { on: false, times: guy.times, p: [0, 0, 0], v: [0, 0, 0], yaw: 0, gone: 0, speed: 0, doing: "stand", origin: [0, 0, 0], bones: null, grounded: true, up: [0, 1, 0], dead: false, breaks: false, broken: [], out: 0, dazed: 0, harm: 0, knock: 0, skin: null, chute: null, pack: "shut", ready: {}, spent: null, byhand: true, torn: [], blow: [0, 0, 1, 0], clock: 0, turned: 0, jolt: 1, high: 99, toggles: {}, grips: {} };      // byhand: he packs step by step (packwork.js); false is the 31 seconds of packing.js instead, for its own tests. ready: which openings have come down (editor.js); he can't throw what isn't there
    const flight = S.diver(), payload = A.payload(); me.flight = flight; me.payload = payload; me.surfaceFlight = false; me.sit = false;
    let seen = 0, stride = 0, down = 0, rise = null, air = 0, jumped = 0, legs = 0, time = 0, shown = null, kind = "", from = null, sky = 0, style = "belly", held = false, wind = 0, tuck = 0, pitch = 0, bank = 0, grade = 0, turning = 0, was = [0, 0, 0], going = false, spin = 0, kneel = 0, lame = [false, false];
    const wing = A.wing(), over = A.flips(), sp = (hz, damp) => A.spring(hz, damp), hung = { roll: sp(0.75, 0.24), pitch: sp(0.62, 0.22), twist: sp(0.55, 0.28), l: sp(0.95, 0.16), r: sp(0.85, 0.15), kl: sp(1.3, 0.2), kr: sp(1.2, 0.2), brace: sp(0.8, 0.9), nod: sp(0.8, 0.8), turn: sp(1.1, 0.8) }, soar = { roll: sp(0.8, 0.5), pitch: sp(0.55, 0.42), side: sp(0.9, 0.7), tip: sp(1.6, 0.8), see: sp(1.7, 0.9), track: sp(0.55, 0.85), slow: sp(0.8, 0.8), dive: sp(0.6, 0.85), back: sp(0.5, 0.9), tuck: sp(1.5, 0.95), arm: sp(2.4, 1), lead: sp(1.7, 1), loop: sp(1.3, 1) }, body_ = { lean: sp(1.0, 1), tilt: sp(1.1, 1), arms: sp(1.1, 0.95), out: sp(1.1, 0.95), sit: sp(1.3, 1), nod: sp(1.2, 1) };      // hung and soar: what hangs or trails, each on a spring of its own, so it starts late and swings past. body_, on his feet, never swings past: a man holds himself up (Ric, 2026-12-30, of the walk: "he leans forward and sways back i need it to be realistic not arcadey or swingiy")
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
      hopped = false; leans = tipped = 0; lies_(BELLY); me.p = [x, y ?? top(x, z), z]; me.v = [0, 0, 0]; me.yaw = yaw; seen = me.p[1]; stride = legs = down = air = 0; rise = null; me.grounded = true; me.up = slope(x, me.p[1], z, 0.22); me.doing = "stand"; me.speed = 0; me.dead = false; me.broken = []; me.out = me.dazed = me.harm = me.knock = 0; me.chute = null; me.pack = "shut"; me.torn = []; me.made = me.spare = null; rig.fresh(); job = null; me.rig = null; me.work = false; knelt = 0; hold = grasp = 0; kind = ""; from = null; pitch = bank = grade = turning = wind = tuck = spin = 0; still(body_); me.spent = me.slung = me.line = me.cords = null; bump = 0; going = false; was = [0, 0, 0]; feet.free(guy.solve(guy.going(guy.gait(0), 0, time), facing()), me.p, yaw); room(me.p, me.v, true); pose(0); return me;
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
      lame = ["_l", "_r"].map((s) => me.broken.some((b) => LEGS.test(b) && b.endsWith(s))); if (lame[0] || lame[1]) { const l = Math.hypot(...want), most = LIMPS[lame[0] && lame[1] ? 1 : 0]; if (l > most) want = want.map((v) => v * most / l); jump = false; }      // no running and no jumping on a broken leg
      const n = Math.max(1, Math.ceil(Math.hypot(...me.v, 1) * dt / 0.09)), h = dt / n; jumped = Math.max(0, jumped - dt);
      if (knelt > 0.15) { want = [0, 0]; jump = false; }      // still on his knees
      const line = tied(); if (line && line.mid) { want = strains(line, want, dt); if (line.snag?.taut) jump = false; if (line.yank > H.DOWN && me.grounded) return floored(line); } else tug *= Math.exp(-dt * 7);      // what he drags
      if (job?.what === "pack") { want = goesTo(dt); jump = false; }      // to where he works, and no further
      if (job?.what === "tie") { want = [0, 0]; jump = false; }
      if (job?.what === "reel") { want = facesIt(); jump = false; }      // he stands and pulls it in
      const asked = asks = Math.hypot(...want), e = asked > 0.05 ? Math.atan2(Math.sin(Math.atan2(want[0], -want[1]) - me.yaw), Math.cos(Math.atan2(want[0], -want[1]) - me.yaw)) : 0, fast = Math.hypot(me.v[0], me.v[2]); turning = asked > 0.05 ? e : 0; spin = 0;
      if (me.grounded && asked > 0.05) {                                     // he turns, and goes the way he faces. Right round on the run: he brakes first, and then turns
        const about_ = Math.abs(e) > 1.9 && fast > 1.6; if (!about_) { const most = Math.min(job?.what === "pack" ? 4.5 : SPINS, CORNERS / Math.max(fast, 0.1)); spin = clamp(e * 9, -most, most); me.yaw += Math.sign(spin) * Math.min(Math.abs(spin) * dt, Math.abs(e)); }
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
          if (me.grounded) { hopped = true; tipped = 0; } if (off && !slip) { v[1] = JUMP; me.grounded = false; jumped = 0.35; air = 0; jump = off = false; }
        }
        if (me.grounded) {
          const was = [...p], hop = (dx, dz) => { p[0] = was[0] + dx; p[1] = was[1]; p[2] = was[2] + dz; if (!room(p, v, true)) return false; const l = Math.hypot(p[0] - was[0], p[2] - was[2]), y = footing(p[0], p[2], was[1] + STEP, was[1] - STEP - l); if (y === null) return depth(p[0], was[1] + STEP, p[2]) > 0 || line && floor(p[0], p[2], was[1] + STEP, was[1] - 2.4) === null ? false : null; p[1] = y; return true; };
          let ok = hop(v[0] * h, v[2] * h); if (ok === false) { ok = hop(v[0] * h, 0); if (ok) v[2] = 0; else if (ok === false) { ok = hop(0, v[2] * h); if (ok) v[0] = 0; } }      // round what is in the way, if there is a way round
          if (ok === false) { p[0] = was[0]; p[1] = was[1]; p[2] = was[2]; v[0] = v[2] = 0; }
          else if (ok === null) { me.grounded = false; air = 0; v[1] = Math.min(0, (p[1] - was[1]) / h); }
          else { const u = slope(p[0], p[1], p[2], 0.22); me.up = me.up.map((a, i) => mix(a, u[i], 1 - Math.exp(-h * 18))); if (line && u[1] < WALL) { p[0] = was[0]; p[1] = was[1]; p[2] = was[2]; v[0] = v[2] = 0; } else if (u[1] < WALL && me.up[1] < WALL) { me.grounded = false; air = 0; v[1] = 0; v[0] += u[0] * 0.4; v[2] += u[2] * 0.4; } else v[1] = 0; me.gone += Math.hypot(p[0] - was[0], p[2] - was[2]); }
        } else {
          air += h; const s = Math.hypot(...v), d = G * s / TERMINAL ** 2 * h; v[1] -= G * h; for (let i = 0; i < 3; i++) v[i] -= v[i] * d; v[0] += (want[0] - v[0]) * h * 0.5 * (want[0] ? 1 : 0); v[2] += (want[1] - v[2]) * h * 0.5 * (want[1] ? 1 : 0);
          const y0 = p[1]; for (let i = 0; i < 3; i++) p[i] += v[i] * h; room(p, v, false);
          if (v[1] <= 0) { const y = footing(p[0], p[2], Math.max(y0, p[1]) + 0.25, p[1] - 0.02); if (y !== null && y >= p[1] - 0.02) { const u = slope(p[0], y, p[2], 0.22); if (u[1] > WALL + 0.1) { p[1] = y; me.up = u; me.grounded = true; legs = clamp(-v[1] / LETGO, 0, 1); v[1] = 0; } } }
          if (leans && air > 0.06) tipped = Math.sign(leans); if (me.surfaceFlight && tipped && air > 0.12 && high(p)) return dive(true);      // W or S held as he jumps: he throws himself round from the edge (Ric, 2027-01-01)
          if (v[1] < -LETGO) return high(p) ? dive(hopped) : drop();
        }
      }
      stuck = !line && (want[0] || want[1]) && Math.hypot(me.v[0], me.v[2]) < 0.05 && wedged() ? stuck + dt : 0; if (stuck > 0.7) { stuck = 0; const had = laid(), off = me.rig, left = rig.let_, torn = me.torn; me.settle(me.p[0], me.p[2], me.yaw, me.p[1] + 2); me.torn = torn; if (had) { me.spent = had; me.rig = off; me.pack = "open"; rig.let_ = left; } return me; }      // caught in a crack: put down beside it
      me.speed = Math.hypot(me.v[0], me.v[2]);
      me.doing = !me.grounded ? "air" : me.up[1] < SLIDES ? "slide" : me.speed < 0.15 ? "stand" : me.speed < 2.3 ? "walk" : "run"; pose(dt);
      if (((jump && !held) || asking) && !me.grounded && air > 0.1) toss("feet");
    }

    /** Shows a pose, eased out of whatever he was doing before: `what` names it, and a new name starts the change. about: the point of him that is put at `origin`. */
    function show(dt, what, p, over, whole, place, fix) {
      // the difference between the two is what fades, and not the old pose: a frozen pose faded out stops him dead in the middle of a move
      if (what !== kind) { from = kind && shown && over ? { q: shown.q.map((q, i) => Guy.qmul(q, Guy.conj(p.q[i]))), d: shown.t.map((v, i) => v - p.t[i]), t: 0, over } : null; kind = what; }
      if (from) { from.t += dt; const u = Math.min(1, from.t / from.over), w = (1 - u) ** 3 * (1 + 3 * u + 6 * u * u); if (u >= 1) from = null; else p = { q: p.q.map((q, i) => Guy.qmul(Guy.slerp([0, 0, 0, 1], from.q[i], w), q)), t: p.t.map((v, i) => v + from.d[i] * w) }; }
      if (grasp > 0.01) { p = { q: p.q.slice(), t: p.t }; for (const i of DIGITS) p.q[i] = Guy.slerp(p.q[i], FIST[i], grasp * 0.8); } if (graspl > 0.01) { p = { q: p.q.slice(), t: p.t }; for (const i of DIGITS_L) p.q[i] = Guy.slerp(p.q[i], FIST[i], graspl * 0.8); } shown = p; const s = guy.solve(p, whole); place(s); if (fix) fix(s); if (rig.pulls.length) rig.arms(s, dt, into(me.origin), into(me.v), hinged); stood = s; me.skin = guy.lists(s); me.bones = guy.parts(s);
    }
    const facing = () => about(2, -me.yaw);

    /** On his feet, or in the air for a moment: the walk and the run by how far he has gone, leaning as he speeds up, brakes and turns, crouched before a jump and as he lands. feet.js puts it on the ground. */
    function pose(dt) {
      if (me.grounded && !rise && (job?.what === "pack" && job.down || knelt > 0.01) && laid()) return kneels(dt); knelt = 0; if (rise) return gathers(dt);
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
      const dip = wind > 0 ? 0.7 : 0, k = Math.max(Guy.ease(legs), dip, slides ? 0.5 : 0, job?.what === "pack" ? stoops() * 0.85 : stoops(), tug * 0.10); const lifts = (job?.what === "pack" && job.there) || job?.what === "tie" ? stoops() : 0; bow = mix(bow, lifts, soft(8)); /* bow: over at the hips; the rest is his knees */ kneel = mix(kneel, k, soft(rise ? 60 : lifts || bow > 0.05 ? 8 : 22)); const c = kneel, hill = grade > 0 ? grade * 0.42 : grade * 0.16, e = clamp(turning, -1, 1);
      const on = (i) => { const q = (stride * 2 + (i ? 0 : 0.5)) % 1; return moves && lame[i] && q < 0.62 ? Math.sin(q / 0.62 * Math.PI) : 0; }, sore = [on(0), on(1)], limp_ = sore[0] + sore[1];      // how much of his weight is on a broken leg: he drops and leans over it, and comes off it
      let p = guy.going(g, stride, time); const handles = me.slung?.hands; twist_ = mix(twist_, handles ? handles.back : 0, soft(7)); if (Math.abs(twist_) > 0.01) p = guy.bent(p, { spine_01: [0, 0, -0.10 * twist_], spine_02: [0, 0, -0.16 * twist_], spine_03: [0, 0, -0.14 * twist_], head: [0, 0, -0.20 * twist_] }); /* round to his right, after his hand */ leant = mix(leant, handles ? handles.leans : 0, soft(6)); if (leant > 0.005) p = guy.bent(p, { pelvis: [leant, 0, 0], thigh_l: [-leant, 0, 0], thigh_r: [-leant, 0, 0], spine_01: [leant * 0.5, 0, 0], spine_02: [leant * 0.4, 0, 0] }); /* and over it, to see it down */ if (job?.what === "undo" || handles || nods > 0.01) { const t = handles ? 0 : job?.what === "undo" ? job.t : 9; nods = mix(nods, t < 0.8 ? 1 : 0, soft(9)); p = guy.bent(p, { spine_03: [0.06 * nods, 0, 0], neck_01: [0.22 * nods, 0, 0], head: [0.30 * nods, 0, 0] }); }      // he looks down at what he undoes
      jerk = mix(jerk, jerked, soft(jerked > jerk ? 30 : 7)); jerked *= Math.exp(-dt * 6); if (jerk > 0.01) p = guy.bent(p, { spine_02: [-0.10 * jerk, 0, 0], neck_01: [0.25 * jerk, 0, 0], head: [0.30 * jerk, 0, 0], upperarm_l: [-0.95 * jerk, -0.25 * jerk, 0], upperarm_r: [-0.95 * jerk, 0.25 * jerk, 0], lowerarm_l: [-0.35 * jerk, 0, 0], lowerarm_r: [-0.35 * jerk, 0, 0], thigh_l: [-0.30 * jerk, 0, 0], thigh_r: [-0.12 * jerk, 0, 0], calf_l: [0.25 * jerk, 0, 0], calf_r: [0.3 * jerk, 0, 0] });      // his shoulders stop and the rest of him goes on
      if (bow > 0.01) p = guy.bent(p, { pelvis: [0.60 * bow, 0, 0], thigh_l: [-0.60 * bow, 0, 0], thigh_r: [-0.60 * bow, 0, 0], spine_01: [0.30 * bow, 0, 0], spine_02: [0.25 * bow, 0, 0], neck_01: [-0.10 * bow, 0, 0] });      // right down to his rig, to put it on the ground or take it up
      if (limp_ > 0) p = guy.bent(p, { spine_01: [0.05 * limp_, 0.07 * (sore[0] - sore[1]), 0], spine_02: [0.04 * limp_, 0.07 * (sore[0] - sore[1]), 0], head: [0.05 * limp_, -0.06 * (sore[0] - sore[1]), 0] }); if (Math.abs(trail) + Math.abs(flung) + Math.abs(pitch) + Math.abs(nod) > 0.008) { const n = pitch * 0.55 - Math.max(0, pitch) * 0.9; p = guy.bent(p, { spine_02: [-n * 0.5, 0, 0], neck_01: [-Math.abs(n) * 0.5 * Math.sign(pitch) - nod * 0.4, 0, 0], head: [-Math.abs(n) * 0.6 * Math.sign(pitch) - nod * 0.6, flung * 0.3, 0], upperarm_l: [trail, flung * 0.6, 0], upperarm_r: [trail, flung * 0.6, 0], lowerarm_l: [trail * 0.6 - Math.abs(trail) * 0.5, 0, 0], lowerarm_r: [trail * 0.6 - Math.abs(trail) * 0.5, 0, 0] }); }      // his arms and head come along late
      if (c > 0.005 || tuck > 0.005 || Math.abs(hill) > 0.005 || Math.abs(e) > 0.01) {
        const t = tuck, more = { spine_01: [c * 0.34 + hill * 0.5 + t * 0.12, 0, -e * 0.06], spine_02: [c * 0.28 + hill * 0.5 + t * 0.1, 0, -e * 0.1], neck_01: [-c * 0.18 - hill * 0.3, 0, -e * 0.14], head: [-c * 0.22 - hill * 0.4, 0, -e * 0.22] };
        for (const [s, m] of [["_l", 1], ["_r", -1]]) { more["upperarm" + s] = [(wind > 0 ? c * 0.9 : -c * 0.35) - t * (me.speed > 0.8 ? 0.9 : 2.1), -(c * 0.3 + t * 0.6) * m, 0]; more["lowerarm" + s] = [-c * 0.55 - t * 0.7, 0, 0]; const b = t; if (b > 0.005) { more["thigh" + s] = [-b * (m > 0 ? 1 : 0.6), 0, 0]; more["calf" + s] = [b * 1.65, 0, 0]; more["foot" + s] = [b * 0.4, 0, 0]; } } p = guy.bent(p, more);
      }
      if (ground && dt) seen -= clamp((me.up[0] * me.v[0] + me.up[2] * me.v[2]) / Math.max(0.5, me.up[1]) * dt, -0.2, 0.2);      // up and down a slope with him
      seen = ground ? mix(me.p[1], seen, Math.exp(-dt * 11)) : me.p[1]; if (Math.abs(seen - me.p[1]) > 0.5) seen = me.p[1];      // a step up is taken over a moment, not at once
      const what = ground ? "ground" : "air"; me.origin = [me.p[0], seen, me.p[2]]; const whole = ground ? qmul(facing(), qmul(about(0, pitch + tug * 0.27 - bow * 0.14 - jerk * 0.30), about(1, -bank))) : facing();
      show(dt, what, p, ground ? 0.16 : 0.14, whole, (s) => { for (const h of s.H) h[2] += Guy.FLOOR; }, (s) => {
        carries(s, dt);
        if (!ground) { feet.free(s, me.origin, me.yaw); return; }
        feet.ground(s, { dt, origin: me.origin, p: me.p, yaw: me.yaw, v: me.v, speed: me.speed, phase: stride, gait: g, moves, slides, up: me.up, crouch: c * 0.27 + sit + 0.035 * limp_ });
      });
    }

    // --- the air: freefall, and under his canopy. `p` is where the rings on his harness are, and `origin` with it
    const p_ = () => me.p, meets = (p, v, far, long) => {      // is there rock on the way he is going, within so many metres down and seconds? Along his arc and not straight down: a cliff bulges out under its lip
      let x = p[0], y = p[1], z = p[2], w = v[1]; const h = 0.03; for (let t = 0; t < long && p[1] - y < far; t += h) { w -= G * h; x += v[0] * h; y += w * h; z += v[2] * h; if (depth(x, y, z) > 0) return true; } return false; };
    const high = (p) => !meets([p[0], p[1] + 0.3, p[2]], me.v, ROOM, 4);
    const hang = (s) => { const c = guy.rings(s); for (const h of s.H) for (let i = 0; i < 3; i++) h[i] -= c[i]; };
    const inRock = (near = 0.25) => [-0.9, -0.3, 0.3].some((h) => depth(me.p[0], me.p[1] + h, me.p[2]) > -near);
    function dive(stood = false) { me.p[1] += HANGS; me.origin = [...me.p]; me.doing = "sky"; me.grounded = false; sky = 0; steady = 9; style = "belly"; rise = null; still(soar); over.start(); flight.start(me.yaw); turns = 0; lies_(stood && me.surfaceFlight ? 0 : BELLY);
      if (!lie.goal && tipped) Object.assign(lie, { way: tipped, held: true, from: 0 }); tipped = 0;      // a tap as he left the edge counts, though he let go before he was clear of it
      if (!lie.goal) { lay = about(0, -BELLY); flight.q = qmul(facing(), lay); over.q = [...lay]; if (shown) shown = { q: shown.q.map((q, i) => (i === guy.id.pelvis ? Guy.qmul(Guy.conj(lay), q) : q)), t: shown.t }; }      // upright, as he left the edge: the turn is in how he lies now and not in his hips
      if (!trailing() && !laid()) me.spent = null; }
    /* It can go wrong, and faults.js says how and how often. loose: how badly he is placed when he throws, 0 steady to 1: diving, leaning hard into a turn (an ordinary slide, 0.42, does not count), or having just rolled over. me.luck: tests put their own here. */
    const BELLY = Math.PI / 2, lies_ = (to) => { lie = { at: to, goal: to, way: 0, held: false }; }, onFeet = () => me.surfaceFlight && Math.abs(A.wrap(lie.at)) < 0.7; let lie = { at: BELLY, goal: BELLY, way: 0, held: false }, hopped = false, leans = 0, tipped = 0; me.lie = () => lie;
    const LOOP = 4.6, loose = () => Math.min(1, (style === "dive" ? 0.5 : 0) + clamp((Math.abs(soar.roll.x) - 0.45) / 0.15, 0, 1) + (steady < 0.6 ? 0.5 : 0)); let steady = 9, turns = 0, goes_ = () => me.doing !== "sky" ? 0 : me.surfaceFlight ? -flight.omega[2] : turns /* how fast he is going round to his right, radians a second */, upright = null, effort = 0, asks = 0, lay = null; me.luck = Math.random;
    // Ric, 2026-12-30: "C is deploy paraqchute and when you click it the charachter imidatly pulls the pilot chute". The openings begin with half a second of falling before his hand moves (REACH in tools/opening.py): they are taken up from there.
    // Then: "Make it so you can always deploy the parachute when falling". So from any height, and tumbling too. Asked for when it can't come out yet (not clear of the edge, against the wall, still loading), it is remembered until it
    // can or he is down. One that is out already is the only one he has
    const AT_ONCE = 0.5; let asking = false; me.throw = () => { if (laid() || me.slung || lineOn()) return; if (me.chute?.bad && me.chute.fault.kind === "horseshoe" && me.chute.fault.tries < X.TRIES) { me.chute.fault.ask = true; return; } if (rig.kit === "sky" && rig.let_.thrown) {
      if (me.doing === "fall" && !trailing() && (rig.let_.reserve || !rig.let_.cut)) { rig.fresh(); asking = true; return; }      // knocked out from under both: a fresh pack, as after any wall
      if (rig.second() && me.doing === "fall") asking = true; return; } if (me.chute?.fault) me.chute.fault.ask = true; else if (!me.grounded && !me.dead && me.doing !== "chute") asking = true; };
    // While his canopy lies unpacked he has nothing to throw, however far he falls. Ric, 2026-12-31: "your chute stays there and you cant deploy again you have to go get your chute and pack it". (For a few hours before that he had a fresh pack off a cliff.) editor.js says so when Space is pressed
    /* Space throws the pilot chute, and the pilot chute opens the parachute, if it can (Ric, 2026-12-30: "when you press space bar in the air your pulling out the pilot chute not deploying the chute"). It pulls as hard as the air going past
       it, and the pin holds until that is PIN_HOLDS newtons on a tight line: about 10 metres a second, a fall of a bit over 5 m, and faster where the air is thin. Thrown slower, it is out on its line with the pack still shut ("you will throw your
       pilot but the chute wont deploy"): "weak" in faults.js. It stays out, trailing after him over the ground, and if he falls fast enough later it opens then, by itself. PIN_HOLDS is judged, and for Ric's brother.
       LET_GO: when it leaves his hand (tools/opening.py); GOES: about how long after that it has the pin out. */
    const PIN_HOLDS = 18, LET_GO = 1.2, GOES = 0.35; let stood = null;
    const trailing = () => me.spent?.fault?.kind === "weak", through = (more = 0) => { const w = windAt(); return Math.hypot(me.v[0] - w[0], me.v[1] - more - w[1], me.v[2] - w[2]); };
    const pulls = (more) => A.TOW.drag * (me.density ?? A.CANOPY.rho) / A.CANOPY.rho * through(more) ** 2 >= PIN_HOLDS;
    /** Seconds until he meets the ground as he is going, if that is within a second. p: his feet. */
    const lands = (p) => { let [x, y, z] = p, w = me.v[1]; const h = 0.02; for (let t = h; t < 1; t += h) { w -= G * h; x += me.v[0] * h; y += w * h; z += me.v[2] * h; if (depth(x, y, z) > 0) return t; } return 9; };
    /** Reaches back for the pilot chute. way: how he is falling, which is how it is made to open (RIG.md). w: it is out already, and has just pulled the pin. In a hop he is quicker about it, to have it out before he lands. */
    function toss(way, w = null) { if (laid()) { asking = false; return; } if (rig.kit === "sky" && rig.let_.cut) return second(); const inhand = !w && holding(); if (me.spent?.tied && !w && !inhand) { asking = false; return; } const left = !w && me.doing === "air" ? lands(me.p) : 9, mine = w ? null : me.made, foul_ = w ? null : mine ? (way === "back" && me.luck() < X.FOOT ? "foot" : mine.faults[0] || (me.luck() < X.LOOSE * loose() ? "twists" : null)) : me.doing === "sky" || me.doing === "fall" ? X.draw(me.luck, way === "back", loose(), rig.kit === "sky") : null, rate_ = w ? 0 : goes_(), winds_ = X.whirled(rate_), foul = foul_ || (winds_ > 0 && me.luck() < winds_ ? "twists" : null), foot = foul === "foot" && me.ready.back, has = foot ? "back" : me.ready[way] ? way : Object.keys(me.ready)[0]; if (!has) { asking = true; return; } const side_ = mine ? (mine.side[0] && !mine.side[1] ? 1 : mine.side[1] && !mine.side[0] ? -1 : 0) : 0, last_ = mine?.faults[1], fault = w ? w.fault.then : !foul ? null : mine && foul === mine.faults[0] ? X.packed(foul, me.luck, foul === "hesitation" && last_ ? X.packed(last_, me.luck, null, side_) : null, side_, mine.cocked) : X.start(foul, me.luck), t0 = w ? guy.times[has][1] - 0.35 : inhand ? HELD_AT : AT_ONCE; if (fault?.kind === "twists" && Math.abs(rate_) > 0.5) { fault.side = rate_ > 0 ? -1 : 1; fault.goal = -fault.side * Math.abs(fault.goal); } /* he goes on round the way he was going */ me.made = null; me.spent = job = null; if (fault?.kind === "tow" && rig.kit === "sky") fault.much = 0.62; /* not cocked when it was packed: it never fills (land.js) */ if (me.doing !== "sky" && me.doing !== "fall") dive(); me.doing = "chute"; asking = false; rig.let_.thrown = true; me.chute = { way: has, t: t0, at: t0, quick: clamp((LET_GO + 0.05 - t0) / left, 1, 3), q: [0, 0, 0, 1], fly: [0, 0, 0, 0], start: soar.roll.x, fault, clip: foot ? "caught" : has, bad: !!fault?.shut, spin: 0, soft: inhand ? 0.16 : 0.3 };
      still(hung); payload.reset(); wing.fit(nine() ? A.NINE : null).start(me.yaw, time); }
    /** Is the canopy over him the skydiving rig's nine-cell main (nine.js)? */
    function nine_(c) { return rig.kit === "sky" && !c.reserve; }
    function nine() { return rig.kit === "sky" && !!me.chute && !me.chute.reserve; }
    /* The skydiving rig (cutaway.js). second: the reserve, once its pin is out. Its pilot chute is on a spring, so it needs no throwing and no speed: the opening is taken up from where the BASE one has left his hand. No chance of faults.js is drawn for it: it goes wrong only if he packed it himself, and packed it wrong (me.spare; packgame.js).
       letGo: the main leaves him, and he falls. What is left of it is `rig.lost`, which land.js draws like the one he flies. */
    const rig = Cut.make(guy); me.sky = rig; me.cut = () => me.grounded ? unties() : laid()?.aloft ? !me.dead && me.out <= 1e-3 && !laid().reserve && rig.cut() : !me.dead && me.doing === "chute" && me.chute.t > LET_GO && rig.cut();
    function second() {
      const has = me.ready.belly ? "belly" : Object.keys(me.ready)[0]; if (!has) { asking = true; return; } if (trailing() || me.spent) me.spent = null; job = null; asking = rig.asked = false; rig.let_.reserve = true; rig.let_.shut = me.pack !== "open"; const t0 = LET_GO + 0.05, mine = me.spare, foul = mine?.faults[0], last_ = mine?.faults[1], side_ = mine ? (mine.side[0] && !mine.side[1] ? 1 : mine.side[1] && !mine.side[0] ? -1 : 0) : 0, fault = foul ? X.packed(foul, me.luck, last_ ? X.packed(last_, me.luck, null, side_) : null, side_, mine.cocked) : null; me.spare = null;
      me.doing = "chute"; me.chute = { way: has, t: t0, at: t0, quick: 1, q: [0, 0, 0, 1], fly: [0, 0, 0, 0], start: 0, fault, clip: has, bad: !!fault?.shut, spin: 0, soft: 0.45, reserve: true }; still(hung); payload.reset(); wing.fit(null).start(me.yaw, time);
    }
    /** The reserve while the main is still on him: both fly (Cut.pair). With the main's pack still shut there is only the reserve; the pilot chute that did nothing is faded out. */
    function two() {
      if (me.chute.bad && me.chute.fault.code > 7) { const c = me.chute; rig.lost = comesOff(c, true); falls(c); return second(); }
      if (me.chute.bad) { letGo(); return second(); }
      const has = me.ready.belly ? "belly" : Object.keys(me.ready)[0], t0 = LET_GO + 0.05; rig.let_.reserve = true; rig.let_.shut = false; me.spare = null;      // how he packed it is not counted with both out: not made
      rig.both = { way: has, reserve: true, t: t0, at: t0, q: me.chute.q, fly: [0, 0, 0, 0], fault: null, bad: false, soft: 0.45, spin: 0, start: 0, form: Cut.force === "side" || Cut.force !== "bi" && me.luck() < Cut.BESIDE ? "side" : "bi", side: me.luck() < 0.5 ? 1 : -1, strain: 0, apart: 0, fore: 0, dives: 0, tilt: [0, 0], stage: t0, snag: null };
    }
    /** How far a main is spread out, for what comes up under it. A wound-up one is narrow. */
    const spread = (c) => Guy.ease((c.t - guy.times[c.way][1] - 0.4) / 1.5) * (1 - (c.fault?.kind === "twists" && !c.fault.over ? 0.5 * c.fault.much : 0));
    /** Lines run across the reserve's cloth and melt a hole in it (cutaway.js, burns). */
    const burnt = (r, heat, side) => { const half = Cut.burns(heat); if (half && (r.torn ||= []).length < 4) r.torn.push(Cut.hole(half, side, me.luck)); };
    /** The reserve's lines have come tight: has it gone up into the main? And has either opened faster than it can stand? */
    function meets_(r, b) {
      const { v } = me, w = windAt(), d = [0, 1, 2].map((i) => w[i] - v[i]), s = Math.hypot(...d) || 1; for (const h of Cut.bursts(s * Math.sqrt((me.density ?? 1.225) / 1.225), me.luck)) (r.torn ||= []).push(Cut.blows(h, nine_(r) ? A.NINE : A.CANOPY)); if (!r.reserve && r.torn) me.torn = [...r.torn]; if (!r.reserve) return;
      if (b) { const c = me.chute, deep = Cut.into(turn(Guy.conj(c.q), [-d[0], d[2], d[1]]), spread(c), me.spun, me.luck); if (deep) { b.snags = true; b.deep = deep; b.hit = s; } }
      else if (rig.lost?.on) { const c = rig.lost, deep = Cut.into(into(d), c.fault.kind === "horseshoe" ? 0.3 : 0, me.spun || 0, me.luck); if (deep) { r.snag = Cut.tangle(deep, me.spun || 0, me.luck); r.snag.cut = c.on === "pouch"; r.stage = r.t; c.snag = r; } }      // a main that never opened is over him still
      else if (rig.lost?.out && !rig.lost.snag && rig.lost.lies === 0) {      // the main he let go of: has he left it behind yet? It is his end of it that the reserve would go into
        const q = rig.lost.p.map((x, i) => x - me.p[i]), along = q.reduce((a, x, i) => a + x * d[i] / s, 0), off = q.map((x, i) => x - d[i] / s * along); if (Cut.follows(along, [Math.hypot(...off), 0], me.spun || 0, me.luck)) { r.snag = Cut.tangle(0.2, me.spun, me.luck); r.snag.cut = true; r.stage = r.t; rig.lost.snag = r; } }
    }
    const loose_ = pilot_(); function letGo() {
      const c = me.chute; if (!c) return; if (c.bad && c.fault.code > 7) { rig.lost = comesOff(c); return falls(c); } const out = me.pack === "open" && c.t > guy.times[c.way][0] + 0.05; rig.lost = { way: c.way, silk: c.silk, fault: c.bad ? c.fault : c.fault?.kind === "twists" && !c.fault.over ? { ...c.fault } : null, t: c.t, at: c.at, p: [...me.p], v: [...me.v], q: c.q, q0: c.q, fly: [...c.fly], sides: c.sides, fold: c.fold, foot: c.foot, pin: c.pin, pilot: c.pilot, nose: c.nose, towed: false, age: 0, gone: 0, lies: 0, ground: -1e9, out, spin: (me.luck() - 0.5) * 1.2, bare: c.bare, press: c.press, bump: c.bump, looks: c.looks, stage: c.stage };
      falls(c); }
    function falls(c) {
      me.chute = null; me.doing = "sky"; me.grounded = false; sky = 1; steady = 9; style = "belly"; rise = null; asking = false; still(soar); over.start(); flight.start(me.yaw); lies_(BELLY); if (c.whole) flight.q = [...c.whole]; /* he falls from the way he hung: flung out flat, if it was spinning */ turns = 0;
      const b = rig.both; if (b) { rig.both = null; me.chute = b; if (!b.snag && b.t > guy.times[b.way][1] && Cut.trails(b, me.spun, me.luck)) { b.snag = Cut.tangle(0.2, me.spun, me.luck); b.snag.k = 0.4; } if (!b.snag) b.t = Math.min(b.t, b.stage); else if ((b.snag.left = Cut.parts(b.snag, spread(c), me.spun)).how === "clear") { burnt(b, b.snag.left.heat, b.snag.side); b.snag = null; b.t = b.stage; } else { b.t = Math.max(b.t, BRAKES - 0.8); rig.lost.snag = b; } b.looks = null; me.doing = "chute"; me.pack = "open"; still(hung); payload.reset(); wing.fit(null).start(me.yaw, time); }      // the reserve has him already
    }
    /** The main once nobody hangs from it: it stops flying, folds up on itself and comes down slowly with the wind, some way off. A pilot chute whose pack never opened is only faded out. The rate it sinks at is judged. */
    const EMPTY = -3;      // metres a second. It was 5.2, faster than a man under a canopy, who comes down at about 4 (Ric, 2027-01-01: "Cutaway parachutes should be falling slower then the person"). No figure was found: judged
    /* A wing keeps its shape by the weight on its lines and the air driven into its nose, and a cut ends both (TODO.md 1.4; Ric, 2027-01-01: it was "laggy". It had stayed spread out as if he still flew it, swinging round the end of its lines). So it goes back to the loose cloth it was CRUMPLES seconds after the lines
       came tight, its ends let go of their air (sail.js does the rest), and it tumbles about its own middle, HEART metres up the lines. LIMP: how open what is left of it is. What held it as he let go fades, so that nothing jumps. cave: its middle falls in first, from a photograph Ric sent. The times are judged (RESEARCH.md) */
    const CRUMPLES = 0.55, HEART = 3.9, LIMP = 0.35, WIDE = 0.8;
    const crumples = (c, a) => {
      const f = c.left ||= { at: Math.min(c.stage ?? c.at, FULL), fly: [...c.fly], press: c.press2 || c.press, bump: c.bump, looks: c.looks, shy: c.shy, sides: c.sides || [0, 0, 0, 0], heart: c.p.map((x, i) => { const o = turn(c.q, [0, 0, HEART]); return x + [-o[0], o[2], o[1]][i]; }) }, fades = Math.exp(-a * 3), to = guy.times[c.way][1] + CRUMPLES, soft = A.ease(a / 0.7), at = f.at > to ? to + (f.at - to) * Math.exp(-a * WIDE) : f.at;
      c.cave = A.ease(a / 0.5) * Math.exp(-Math.max(0, a - 1.2) * 0.8); if (c.stage !== undefined) c.stage = at; c.at = at; c.fly = [f.fly[0] * fades, f.fly[1] * fades, f.fly[2] + (Math.min(LIMP, f.fly[2]) - f.fly[2]) * soft, 5 + (Math.max(f.fly[3], 5) - 5) * Math.exp(-a * 1.6)]; c.sides = f.sides.map((x, i) => x + ((i < 2 ? 0.5 : 0.8) - x) * soft);
      c.press2 = f.press ? [f.press[0], f.press[1] * fades] : null; c.bump = f.bump ? [f.bump[0] * fades, f.bump[1], f.bump[2]] : null; c.looks = f.looks ? [f.looks[0], f.looks[1] * fades, f.looks[2], f.looks[3] * fades] : null; if (f.shy) c.shy = [...f.shy.slice(0, 4), f.shy[4] * fades, f.shy[5]]; return f.heart;
    };
    function drifts(dt) {
      const c = rig.lost; if (!c) return; if (c.on) return hangsOn(c, dt); const a = c.age += dt, w = windAt(), k = 1 - Math.exp(-dt * 1.4); if (!c.out) { c.gone = a; c.p = [...me.p]; if (a >= 1) rig.lost = null; return; }
      if (c.snag && (me.chute !== c.snag || !c.snag.snag)) c.snag = null; if (c.snag) {      // let go of, but caught on the reserve: his end of its lines is up in the reserve's, and it streams out above
        const r = c.snag, s = r.snag, w_ = me.v.map((x, i) => w[i] - x), l = Math.hypot(...w_) || 1, t = s.clock, wrap = s.choke, d = w_.map((x, i) => x / l + 0.16 * Math.sin(t * (1.9 + i * 0.6) + i * 2)), n = Math.hypot(...d), to = [-d[0] / n, d[2] / n, d[1] / n], o = turn(r.q, [s.side * 0.55 * (1 - wrap), 0.15 - 0.15 * wrap, 1.75 - 2.0 * wrap]), k = 1 - Math.exp(-dt * 3); c.age = 0; c.hang = Math.min(1, (c.hang || 0) + dt / 0.6);
        c.p = me.p.map((x, i) => x + [-o[0], o[2], o[1]][i] * A.ease(c.hang)); c.v = [...me.v]; const up_ = turn(c.q, [0, 0, 1]), on = up_.map((x, i) => x + (to[i] - x) * k); c.q = qmul(Guy.between(up_, on.map((x) => x / Math.hypot(...on))), c.q); c.stage = (c.stage ?? c.at) + (guy.times[c.way][1] + 0.30 + 0.04 * wrap + 0.12 * (1 - 0.7 * wrap) * Math.sin(t * 3.1) - (c.stage ?? c.at)) * (1 - Math.exp(-dt * 2.2)); c.fly = [0, 0, c.fly[2] + (LIMP - c.fly[2]) * k, me.speed]; c.q0 = c.q; c.left = null; c.cave = 0; loose_(c, c.p, dt); return;
      }
      if (a > 150 || Math.hypot(...c.p.map((x, i) => x - me.p[i])) > 2500) { rig.lost = null; return; } if (c.lies > 0) { c.lies = Math.min(1, c.lies + dt / 1.9); if (c.aside) c.q = Guy.slerp(c.q0, qmul(about(2, -c.yaw + c.aside * 1.35), about(0, -1.5)), A.ease(c.lies * 1.4)); return; }      // aside: over backward, as settling() lays the main, but next to it and not through it
      const heart = crumples(c, Math.max(0, c.age - dt)); for (let i = 0; i < 3; i++) { c.v[i] += ((i === 1 ? (c.locked ? -15 : EMPTY) : w[i] + Math.sin(a * 0.9 + i) * 0.8) - c.v[i]) * k; heart[i] += c.v[i] * dt; }
      if (c.fault?.kind === "twists") { const f = c.fault; f.turn *= Math.exp(-dt * 2.4); f.much = clamp(Math.abs(f.turn) / 2, 0, 1); if (Math.abs(f.turn) < 0.05) c.fault = null; }      // nobody on the end of them, and the lines whip straight
      const on = A.ease(a / 1.2), over_ = 0.60 * A.ease(a / 1.6) + 0.26 * Math.sin(a * 2.9) * on, side_ = (0.30 * Math.sin(a * 2.1) + 0.10 * Math.sin(a * 4.7)) * on; c.q = qmul(about(2, -c.spin * a), qmul(c.q0, qmul(about(0, -over_), about(1, side_)))); { const o = turn(c.q, [0, 0, HEART]); c.p = [heart[0] + o[0], heart[1] - o[2], heart[2] - o[1]]; }
      if (!c.bare) (c.reserve ? sheds : loose_)(c, c.p, dt); const y = floor(c.p[0], c.p[2], c.p[1] + 1, c.p[1] - 0.6); if (y !== null) { c.ground = y; c.lies = 0.01; c.p[1] = y + 0.12; }
    }
    /** Once a frame, before he moves. */
    function kits(dt) {
      if (rig.kit !== "sky") return; knocked(dt); if (me.dead || me.grounded || me.doing === "fall") { rig.pulls = rig.pulls.filter((p) => p.t >= Cut.REACH || tied()); if (me.grounded && !me.spent && me.pack === "shut" && (rig.let_.thrown || rig.let_.reserve)) rig.let_ = {}; }
      for (const e of rig.step(dt)) if (e === "cut") { if (me.grounded) lets(); else if (laid()?.aloft) { const c = laid(); me.spent = null; rig.lost = { ...c, aloft: 0, ground: -1e9, p: [...c.p], v: [...me.v], q0: c.q, age: 0, gone: 0, lies: 0, out: true, spin: (me.luck() - 0.5) * 1.2, towed: false }; if (rig.rsl && !rig.let_.reserve) rig.auto = PULLS; } else if (rig.lost?.on) loosed(); else { letGo(); if (rig.rsl && !rig.let_.reserve && rig.lost?.out) rig.auto = PULLS; } } else if (me.doing === "sky") second(); else if (me.doing === "chute") two(); else if (me.doing === "fall" && rig.let_.cut) { rig.let_.reserve = false; asking = true; }
      if (rig.auto > 0 && (rig.auto -= dt) <= 0) { rig.fires(); if (me.doing === "sky") second(); else if (me.doing === "fall") asking = true; }      // the main has the line's end, and the reserve's pin with it
      const b = rig.both; if (b && me.doing !== "chute") { rig.both = null; rig.lost = { ...b, aside: me.grounded ? b.side : 0, yaw: me.yaw, p: [...me.p], v: [...me.v], q0: b.q, age: 0, gone: 0, lies: me.grounded ? 0.01 : 0, ground: me.grounded ? me.p[1] : -1e9, out: true, towed: false }; if (me.grounded) rig.lost.p[1] += 0.12; }      // down, or knocked out of the air: the reserve lies by the main
      drifts(dt);
    }
    /** Start in full flight without replaying a deployment or inventing a second rig. Position: harness rings, map metres. */
    me.canopyAt = (position, yaw = me.yaw) => {
      const way = ["belly","feet","dive","back"].find(k=>me.ready[k]); if (!way || !position.every(Number.isFinite)) return false;
      me.on = true; me.dead = false; me.broken = []; me.out = me.dazed = me.harm = 0; me.spent = null; me.grounded = false; me.doing = "chute"; me.p = [...position]; me.origin = [...position]; me.yaw = yaw; me.pack = "open"; rig.fresh(); rig.let_.thrown = true; asking = 0; rise = null;
      me.chute = { way, t: FULL, at: FULL, q: facing(), fly: [0,0,1,0], soft: 0.3, bad: false, spin: 0, let: 9 }; wing.fit(nine() ? A.NINE : null).start(yaw,time); still(hung); payload.reset();
      const scale = Math.sqrt(A.CANOPY.rho/(me.density ?? A.CANOPY.rho)), wind = windAt(); me.v = [Math.sin(yaw)*wing.trim[0]*scale+wind[0], -wing.trim[1]*scale, -Math.cos(yaw)*wing.trim[0]*scale+wind[2]]; fly(1/240,[0,0]); return true;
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
      stands: { spine_01: 7, spine_02: 7, spine_03: 6, neck_01: 8, head: 14, upperarm: [0.86, -0.40, -0.24], lowerarm: [0.52, -0.78, -0.36], palm: [0, 0.9, -0.3], thigh: [0.16, 0.97, -0.14], calf: [0.08, 0.98, 0.18], foot: 16 },      // falling on his feet: long, arms out wide and up a little
      tuck: { spine_01: 20, spine_02: 22, spine_03: 20, neck_01: 28, head: 26, upperarm: [0.40, 0.30, -0.87], lowerarm: [-0.20, 0.75, -0.63], thigh: [0.15, -0.74, -0.66], calf: [-0.05, 0.98, -0.17], foot: 30, shins: true },
      /* A roll, stage by stage, from frames of a student rolling in freefall and an instructor in a tunnel (PERSON.md, "Rolling"), and the USPA's manual: "aggressively drive one arm across your chest in a punching
         motion ... create a scissoring action with your arms and legs". near is the side he rolls toward. Ric, 2026-12-30: "Rolls are like straightening your arm", and "look at pictures of people doing it" */
      punch: { spine_03: 3, neck_01: -4, near: { upperarm: [0.34, -0.16, -0.93], lowerarm: [-0.72, -0.66, -0.20], palm: [-0.1, -0.35, -0.93], thigh: [-0.02, 0.80, -0.60], calf: [-0.30, 0.93, 0.20] }, far: { upperarm: [0.90, -0.24, 0.36], lowerarm: [0.36, -0.90, 0.24], palm: [0, -0.4, -0.92], thigh: [0.22, 0.96, 0.16], calf: [0.10, 0.72, 0.68] }, foot: 8 },
      side: { spine_01: 4, spine_02: 6, spine_03: 6, neck_01: -4, near: { upperarm: [0.16, -0.40, -0.90], lowerarm: [-0.52, -0.84, 0.10], palm: [-0.4, -0.3, -0.87], thigh: [0.02, 0.84, -0.54], calf: [-0.10, 0.88, 0.46] }, far: { upperarm: [0.74, -0.56, -0.37], lowerarm: [-0.44, -0.78, -0.44], palm: [-0.5, 0.2, -0.84], thigh: [0.10, 0.92, -0.38], calf: [0.06, 0.82, 0.57] }, foot: 10 },
      over: { spine_01: 5, spine_02: 7, spine_03: 6, neck_01: -4, head: -4, near: { upperarm: [0.84, -0.28, -0.46], lowerarm: [0.38, -0.72, -0.58], palm: [0, -0.8, -0.6], thigh: [0.36, 0.66, -0.66], calf: [0.22, 0.84, -0.50] }, far: { upperarm: [0.80, -0.12, -0.59], lowerarm: [-0.04, -0.52, -0.85], palm: [0, -0.85, -0.5], thigh: [0.36, 0.66, -0.66], calf: [0.22, 0.84, -0.50] }, foot: 14 },
      /* Turning flat, as coaches and competition teams do it (Rhythm Skydiving's "Arm Turns", frame by frame): elbows out level with his shoulders, forearms folded in front of his face with the palms on the wind, then the
         hand on the side he is going to comes up by his head and the other goes down. He turns toward the high hand. Ric, 2026-12-30: "He isn't bending his elbow for the spins", then "look at pros not beginers" */
      turn: { near: { upperarm: [0.93, -0.14, 0.34], lowerarm: [-0.52, -0.83, 0.20], palm: [0, -0.25, -0.97] }, far: { upperarm: [0.88, -0.18, -0.44], lowerarm: [-0.62, -0.71, -0.34], palm: [0, -0.1, -0.99] } } };
    for (const k of ["punch", "side", "over", "turn"]) for (const on of ["_r", "_l"]) HELD[k + on] = { ...HELD[k], on }; delete HELD.punch; delete HELD.side; delete HELD.over; delete HELD.turn;
    // where in the roll each stage is, degrees round: halfway he changes arms, and the other one brings him the rest of the way
    const ROLL = (near, far) => [[0, null], [48, "punch" + near], [92, "side" + near], [180, "over" + near], [262, "side" + far], [345, null], [360, null]], ROLLS = { 1: ROLL("_r", "_l"), "-1": ROLL("_l", "_r") };
    const rolled = (box, way, turn) => { const R = ROLLS[way], a = ((turn * 180 / Math.PI) % 360 + 360) % 360; let i = 0; while (a >= R[i + 1][0]) i++; const [p, q] = [R[i], R[i + 1]], of = (k) => (k ? heldAs[k] : box); return guy.blend(of(p[1]), of(q[1]), Guy.ease((a - p[0]) / (q[0] - p[0]))); };
    /* His hands in the air, from the same frames (Ric, 2026-12-30: "something weird for the hands"): fingers together and a little curved with the thumb beside them, the hand going on straight from the forearm, and the palm to the
       wind. Aiming an arm says nothing of which way it is rolled, so that is done here: the elbow has to be a hinge, and the palm turns only as far as a forearm goes. palm: where it is to look, as the limbs are given; none, leave it. */
    const hand = Fingers.make(guy), AIR = { bend: [[8, 16, 9], [9, 18, 10], [11, 20, 11], [14, 22, 12]], apart: [-2, 0, 1, 2], thumb: [[0.80, 0.30, 0.52], [0.90, 0.24, 0.36], [0.94, 0.22, 0.26]] }, dot3 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit3 = (a) => { const l = Math.hypot(...a) || 1; return a.map((x) => x / l); }, less = (a, d) => { const k = dot3(a, d); return a.map((x, i) => x - d[i] * k); };
    const cross3 = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], armOf = (s, sd) => { const [a, b, c] = ["upperarm", "lowerarm", "hand"].map((n) => guy.id[n + sd]), u = unit3(s.H[b].map((x, i) => x - s.H[a][i])), f = unit3(s.H[c].map((x, i) => x - s.H[b][i])); return { a, b, c, u, f, hinge: unit3(cross3(u, f)) }; };
    const HINGE = (() => { const s = guy.solve(guy.at("fall", 0)), o = {}; for (const sd of ["_l", "_r"]) { const { a, hinge } = armOf(s, sd); o[sd] = turn(Guy.conj(s.Q[a]), hinge); } return o; })(), about3 = (d, t) => [...d.map((x) => x * Math.sin(t / 2)), Math.cos(t / 2)], round3 = (from, to, d) => Math.atan2(dot3(cross3(from, to), d), dot3(from, to));
    const AIRS = { _l: hand.shape(AIR, "_l"), _r: hand.shape(AIR, "_r") }, fingers = (pose) => { for (const sd of ["_l", "_r"]) for (const b in AIRS[sd]) pose.q[guy.id[b]] = AIRS[sd][b]; return pose; };
    function handed(s, palm) {
      for (const [sd, m] of [["_l", 1], ["_r", -1]]) {
        const to = palm(sd), { a, b, c, u, f, hinge: bends } = armOf(s, sd), { run, palm: out } = hand.built[sd]; if (!to) continue;
const t0 = round3(unit3(less(turn(s.Q[a], HINGE[sd]), u)), unit3(less(bends, u)), u), sure = Guy.ease(clamp((Math.acos(clamp(dot3(u, f), -1, 1)) - 0.35) / 0.6, 0, 1)); s.Q[a] = qmul(about3(u, clamp(t0, -0.8, 0.8) * sure), s.Q[a]); const hinge = unit3(less(turn(s.Q[a], HINGE[sd]), f));      // the shoulder rolled so that his elbow bends the way an elbow does; an arm near straight has no way to say, and is left
        const mid = hinge.map((x) => x * m), down = unit3(less(u, f)), t = unit3(less([to[0] * m, to[1], to[2]], f)), rolled = clamp(Math.atan2(dot3(t, down), dot3(t, mid)), -0.35, 1.1), looks = mid.map((x, i) => x * Math.cos(rolled) + down[i] * Math.sin(rolled));
        const point = unit3(f.map((x, i) => x * 0.985 - looks[i] * 0.17)), q1 = Guy.between(turn(s.Q[c], run), point), Q = qmul(q1, s.Q[c]), whole = qmul(about3(point, round3(unit3(less(turn(Q, out), point)), unit3(less(looks, point)), point)), Q);
        const had = unit3(less(turn(s.Q[b], out), f)), roll_ = round3(had, unit3(less(looks, f)), f); s.Q[b] = qmul(about3(f, roll_ * 0.5), s.Q[b]); s.Q[c] = whole;      // no twisting bones in his forearm: it takes half of the turn, his wrist the rest
      }
      return s;
    }
    const heldAs = {}; for (const k in HELD) {
      const h = HELD[k], bend = {}; for (const b of ["spine_01", "spine_02", "spine_03", "neck_01", "head"]) if (h[b]) bend[b] = [h[b] * Math.PI / 180, 0, 0]; for (const sd of ["_l", "_r"]) if (h.foot) bend["foot" + sd] = [h.foot * Math.PI / 180, 0, 0];
      const s = guy.solve(guy.bent(guy.at("fall", 0), bend)); for (const [sd, m] of [["_l", 1], ["_r", -1]]) for (const [b, end] of [["upperarm", "lowerarm"], ["lowerarm", "hand"], ["thigh", "calf"], ["calf", "foot"]]) { const i = guy.id[b + sd], e = guy.id[end + sd], to = (h.on ? (h.on === sd ? h.near : h.far) : h)[b]; if (to) guy.swing(s, i, Guy.between(s.H[e].map((v, a) => v - s.H[i][a]), [to[0] * m, to[1], to[2]])); }
      if (h.shins) for (const [sd, m] of [["_l", 1], ["_r", -1]]) { const a = s.H[guy.id["calf" + sd]], b = s.H[guy.id["foot" + sd]]; guy.arm(s, sd, [mix(a[0], b[0], 0.40) + m * 0.02, mix(a[1], b[1], 0.40), mix(a[2], b[2], 0.40) - 0.07], [m, 0.1, 0.5]); }      // holding his shins
      if (!h.shins) handed(s, (sd) => (h.on ? (h.on === sd ? h.near : h.far) : h).palm || [0, -0.35, -0.94]); heldAs[k] = fingers(guy.posed(s, [0, 0, 0, 1])); if (h.shins) { const fist = guy.at("open_belly", 1e4, false); for (const b in guy.id) if (/^(index|middle|ring|pinky|thumb)_/.test(b)) heldAs[k].q[guy.id[b]] = Guy.slerp(heldAs[k].q[guy.id[b]], fist.q[guy.id[b]], 0.65); }
    }

    /* Freefall. He turns to face the way you look, and the rest is how he holds himself: W straightens him into a track, S reaches out and backs him up, A and D turn him, Q and E roll him (`twist`: [turn, roll], left -1 to right 1, for as long as
       it is asked); looking down, W is a dive, and looking up, S is over on his back. (A sideways `want` still slides him, but no key asks for it now.) He is never moved by hand: his arms and legs go first, the air does the rest (air.js), and he has to push back the other way to stop a turn. */
    // Held tucked (Shift), W and S throw him over head first or backward, and Q and E roll him faster. Let go and he opens out, slows, and the air lays him belly down again (air.js, flips()).
    /** How he means to lie, for flight.js to get him there if the air will: level and facing `off` round from here, tipped by `nose` and `roll`; or, curled up, going round as fast as he can throw himself. */
    const THROWS = [5.4, 5.6], OPEN = 4.1; function means(w, ask, nose, roll, off) {
      const push = lie.way ? mix(70, 4, Guy.ease(clamp((sky - 0.8) / 1.4, 0, 1))) : sky < 0.5 ? 45 : 4;      // just off the edge he has the push of his legs still, and throws his arms and legs about. Judged
      if (lie.way && !ask && w.tuck < 0.5) { const left = (lie.goal - lie.at) * lie.way; if (left > 1.6) return { rate: [lie.way * LOOPS, 0, 0], firm: 5, push }; }      // he has further to go the same way round
      if (ask) return { rate: [ask[0] * THROWS[0], ask[1] * mix(OPEN * (1 - 0.32 * Math.max(0, -over.up())), THROWS[1], w.tuck), 0], firm: 5, push };
      if (w.tuck > 0.5 && (over.off() > 0.6 || Math.hypot(...flight.omega) > 1.2)) return { rate: [null, null, null], push };      // curled up and going round: he lets it go
      const rate = clamp(off * 2.0, -1, 1) * 2.3 * (1 - 0.4 * w.track - 0.3 * w.dive) * (astray() > 1.2 ? 0 : 1), q = qmul(facing(), qmul(about(0, nose + lie.goal - BELLY), about(1, -roll))); return { q, rate: turn(Guy.conj(q), [0, 0, -rate]), push };
    }
    /* Which way up he is (Ric, 2027-01-01: "If you want to move your chest forward in rotation you hold w. S is backwards"). at: how far forward he has turned from upright, radians: 0 on his feet, BELLY on his front, -BELLY on his back.
       Held, W and S turn him and keep turning him. Let go, he stops at the next of those three that way round: forward that is always his front; backward it is upright, then his back, and past that he finishes the flip.
       goal: the one he is making for, on the same count as `at`; way: 1 or -1 while he is getting there, 0 when he has. A roll is not counted: seen from his own left, which stays level in a flip. LOOPS: radians a second, opened out; tucked it is THROWS. Judged */
    const LOOPS = 3.3, near_ = (a, to) => to + A.wrap(a - to), astray = () => (lie.way ? Math.PI : lie.goal === BELLY ? over.off() : 2 * Math.acos(Math.min(1, Math.abs(over.q.reduce((s, x, i) => s + x * about(0, lie.goal - BELLY)[i], 0)))));
    function leansTo(ask, w, other) {      // ask: 1 W, -1 S. other: something that is only done lying on his front
      const h = turn(over.q, [0, -1, 0]), b = turn(over.q, [0, 0, 1]), l = turn(over.q, [1, 0, 0]); const now = near_(BELLY + Math.atan2(-h[2], b[2]), lie.at); if (Math.abs(l[2]) < 0.6 && (ask || lie.way || lie.held || Math.abs(now - lie.goal) < 1)) lie.at = now;      // lying still and suddenly the other way up, he has rolled there
      if (ask) { if (!lie.held) lie.from = lie.way ? null : lie.goal; lie.way = Math.sign(ask); lie.held = true; return; }
      if (w.tuck > 0.5 && lie.way) { lie.held = true; return; }      // curled up, he goes on round until he opens out
      if (lie.held) {
        lie.held = false; const a = lie.at + clamp(flight.omega.reduce((s, x, i) => s + x * turn(facing(), [1, 0, 0])[i], 0), -6, 6) * mix(0.5, 0.12, Guy.ease(clamp((sky - 0.4) / 1.6, 0, 1))), full = 2 * Math.PI;      // as far as he will have gone before he can stop: further with little air to stop him
        if (lie.way > 0) { const n = Math.floor((a - BELLY) / full) * full + BELLY, past = a - n; lie.goal = past < 1.2 ? n : n + full; }      // just past his front he comes back to it: a touch of W doesn't send him round
        else { const n = Math.ceil((a - BELLY) / full) * full + BELLY, past = n - a; lie.goal = past < BELLY + 0.15 && !(lie.from === 0 && n === BELLY) ? n - BELLY : past < 2 * BELLY + 0.3 ? n - 2 * BELLY : n - full; }
        lie.way = Math.sign(lie.goal - a) || lie.way;
      }
      if (other && !lie.way && lie.goal !== BELLY) { lie.goal = BELLY; lie.way = lie.at < BELLY ? 1 : -1; }
      if (lie.way && Math.abs(lie.goal - lie.at) < 0.3) { const k = Math.round((lie.goal - BELLY) / (2 * Math.PI)) * 2 * Math.PI, g = lie.goal - k; lie.at -= k; lie.goal = [BELLY, 0, -BELLY].find((x) => Math.abs(A.wrap(x - g)) < 0.1); lie.at = near_(lie.at, lie.goal); lie.way = 0; }
    }
    let carry = false, rolls = 0; function skydive(dt, want, jump, look, curl, twist = [0, 0]) {
      const { p, v } = me; sky += dt; const l = Math.hypot(...want), sl = Math.sin(look), cl = Math.cos(look), ahead = l > 0.1 ? (want[0] * sl - want[1] * cl) / l : 0, across = l > 0.1 ? (want[0] * cl + want[1] * sl) / l : 0, hard = l > 2 && !curl, before = style;
      style = ahead > 0.6 && hard ? "dive" : ahead < -0.6 && hard ? "back" : "belly"; steady = style === before ? steady + dt : 0; const leaning = me.surfaceFlight && !(l > 0.1) ? clamp(twist[2] || 0, -1, 1) : 0;
      const much = Math.min(1, l / WALK) * (curl ? 0 : 1), on = style === "belly" ? ahead * much : 0, bite = A.bites(v), q = soar;
      const w = { tuck: clamp(q.tuck.to(curl ? 1 : 0, dt), 0, 1), track: clamp(q.track.to(Math.max(0, on), dt), 0, 1), slow: clamp(q.slow.to(Math.max(0, -on), dt), 0, 1), dive: clamp(q.dive.to(style === "dive" ? 1 : 0, dt), 0, 1), back: clamp(q.back.to(style === "back" ? 1 : 0, dt), 0, 1), side: clamp(q.side.to(across * much, dt), -1, 1) };
      // the turn: how far his arms are tipped, then what the air makes of it. The nearer he is and the faster he is already turning, the less he asks for, and near the end he asks for the other way
      if (me.surfaceFlight) leansTo(leaning, w, l > 0.1 && !curl || !!twist[1] || me.sit); const flips = curl && l > 0.1, asked = leaning ? [leaning * mix(LOOPS, THROWS[0], w.tuck) / THROWS[0], clamp(-twist[1], -1, 1), 0] : flips || twist[1] ? [flips ? ahead : 0, clamp(-(flips ? across : 0) - twist[1], -1, 1), 0] : null, spin = asked || astray() > 1.2 ? 0 : twist[0], off_ = spin ? spin * 0.9 : carry ? 0 : Math.atan2(Math.sin(look - me.yaw), Math.cos(look - me.yaw)), tip = clamp(q.tip.to(clamp(off_ * 2.4 - turns * 0.85, -1, 1), dt), -1.1, 1.1), sharp = (1 - 0.45 * w.track - 0.3 * w.dive) * (1 - 0.6 * w.tuck);
      if (!me.surfaceFlight) { over.step(dt, curl && l > 0.1 ? [ahead, -across] : [0, 0], w.tuck, bite, sky < 0.5); turns += (tip * 7.5 * sharp * Math.max(0.10, bite) - turns * (0.5 + 1.9 * bite)) * dt; me.yaw += turns * dt; A.falls(dt, v, me.yaw, w); for (let i = 0; i < 3; i++) p[i] += v[i] * dt; }
      if (astray() > 0.5) steady = 0;
      // he lies on the wind, wherever it comes from: stepping off the edge it is in his face, and he tips forward on to it as he picks up speed. Pitch is hardly damped, so he rocks when he changes
      let round = 0; const fall_ = Math.max(1, -v[1]), into_ = v[0] * Math.sin(me.yaw) - v[2] * Math.cos(me.yaw), lies = clamp(Math.atan2(into_, fall_), -0.4, 1.15) * (1 - w.track) * (1 - 0.8 * w.dive) * (1 - w.back) * (1 - w.tuck) * (lie.goal === BELLY ? 1 : 0) * Guy.ease(clamp(sky / 0.7, 0, 1)), t = me.clock, calm = 1 - 0.5 * w.track;
      const roll = q.roll.to(clamp(w.side * 0.40 + turns * (0.13 + 0.20 * w.track) + tip * 0.07, -0.6, 0.6), dt), nose = q.pitch.to(-lies + w.track * 0.20 + w.dive * 0.45 - w.slow * 0.20 + A.rough(t * 0.5, 9) * 0.05 * calm, dt);
      let at = guy.blend(fingers(guy.posed(handed(guy.solve(guy.at("fall", time * guy.FPS)), () => [0, -0.35, -0.94]), [0, 0, 0, 1])), heldAs.slow, w.slow); time += dt; at = guy.blend(at, heldAs.track, w.track); if (w.dive > 0.002) at = guy.blend(at, fingers(guy.at("open_dive", 7 - 7 * Math.cos(time * 2))), w.dive); if (w.back > 0.002) { const hips = guy.id.pelvis, low = at.q[hips], b = fingers(guy.at("open_back", 7 - 7 * Math.cos(time * 2))); at = guy.blend(at, b, w.back); upright ||= Guy.slerp(guy.at("fall", 0).q[hips], b.q[hips], 0.5); if (w.back < 1) at.q[hips] = w.back < 0.5 ? Guy.slerp(low, upright, w.back * 2) : Guy.slerp(upright, b.q[hips], w.back * 2 - 1); }
      // which way up he is decides how he holds himself: on his feet, long and with his arms out; on his back, the openings' own, turned to lie as he does
      const calm_ = (1 - w.track) * (1 - w.slow) * (1 - w.dive) * (1 - w.back) * (1 - w.tuck), stands = me.surfaceFlight ? Guy.ease(clamp(1 - Math.abs(A.wrap(lie.at)) / 1.3, 0, 1)) * calm_ : 0, supine = me.surfaceFlight ? Guy.ease(clamp(1 - Math.abs(A.wrap(lie.at + BELLY)) / 1.3, 0, 1)) * calm_ : 0;
      if (stands > 0.002) at = guy.blend(at, heldAs.stands, stands); if (supine > 0.002) { const hips = guy.id.pelvis, b = fingers(guy.at("open_back", 7 - 7 * Math.cos(time * 2))); b.q[hips] = Guy.qmul(about(0, Math.PI), b.q[hips]); at = guy.blend(at, b, supine); }
      const loops = q.loop.to(leaning, dt) * (1 - w.tuck), fore = Math.max(0, loops), aft = Math.max(0, -loops); if (Math.abs(loops) > 0.002) at = guy.bent(at, { spine_01: [fore * 0.35 - aft * 0.10, 0, 0], spine_02: [fore * 0.35 - aft * 0.12, 0, 0], neck_01: [fore * 0.35 - aft * 0.25, 0, 0], head: [fore * 0.30 - aft * 0.25, 0, 0], thigh_l: [-fore * 1.0 - aft * 0.7, 0, 0], thigh_r: [-fore * 1.0 - aft * 0.7, 0, 0], calf_l: [fore * 0.5, 0, 0], calf_r: [fore * 0.5, 0, 0] });      // USPA, Category E: bent hard at the waist with his head to his knees; or knees up as if sitting, and his head back      // over on to his back he goes feet first, by way of upright: from head down the short way round is the other one, and he would flick between them
      // what steers him: his arms (HELD.turn, the hand on the side he turns to high and the other low), his other knee drops, and he looks where he is going first. Sliding, that whole side goes down. With little air under him he has to reach further
      let mantis = 0; { const b = mantis = Math.min(1, Math.abs(tip) * 1.5) * (1 - w.tuck) * (1 - w.track) * (1 - w.dive) * (1 - w.back) * (1 - stands) * (1 - supine); if (b > 0.002) at = guy.blend(at, tip > 0 ? heldAs.turn_r : heldAs.turn_l, Guy.ease(b)); } at = guy.blend(at, heldAs.tuck, w.tuck); {      // rolling: his limbs go by how far round he is, and lead it while he is asking for more; let go, and they go with him as he comes level
        if (twist[1] && w.tuck < 0.5) rolls = Math.sign(twist[1]); else if (over.off() < 0.3 || flips || w.tuck > 0.5) rolls = rolls && q.arm.x > 0.02 && !flips ? rolls : 0;
        const on = clamp(q.arm.to(rolls && (twist[1] || over.off() > 0.3) ? 1 : 0, dt), 0, 1) * (1 - w.tuck), lead = q.lead.to(twist[1] ? 0.84 : 0, dt); if (rolls && on > 0.002) { const gone = ((-rolls * 2 * Math.atan2(over.q[1], over.q[3])) % 6.2832 + 6.2832) % 6.2832; at = guy.blend(at, rolled(at, rolls, gone + lead * (1 - 0.62 * Guy.ease(clamp(gone / 1.9, 0, 1)) * (gone < 5.6 ? 1 : clamp((6.2832 - gone) / 0.68, 0, 1)))), on); } }
      const reach = 1 + 0.7 * (1 - Math.min(1, bite)), T = tip * reach, D = w.side, flat = (1 - 0.55 * w.track - 0.5 * w.dive) * (1 - w.tuck), arms = T * (1 - mantis), z = (arms * 0.26 + D * 0.28) * flat, other = (arms * 0.15 + D * 0.18) * flat, few = (1 - Math.min(1, bite * 2.2)) * (1 - w.tuck), wheel = few * 0.30 * Math.min(1, sky * 2);
      const eyes = q.see.to(clamp(off_, -1, 1), dt), right = Math.max(0, z) + Math.min(0, other), left = Math.max(0, -z) + Math.min(0, -other), over_ = 1 - 2 * Math.max(w.back, supine);      // on his back, down is the other way
      at = guy.bent(at, { spine_02: [0, 0, 0], spine_03: [0, T * 0.10 * over_, T * 0.13 * over_], clavicle_r: [0, 0, right * 0.25 * over_], clavicle_l: [0, 0, -left * 0.25 * over_],
        upperarm_r: [wheel * Math.sin(t * 6.1), wheel * Math.cos(t * 6.1), right * over_], upperarm_l: [wheel * Math.sin(t * 5.6 + 2), wheel * Math.cos(t * 5.6 + 2), -left * over_], lowerarm_r: [0, 0, right * 0.35 * over_], lowerarm_l: [0, 0, -left * 0.35 * over_],
        thigh_l: [-(Math.max(0, T) * 0.20 + Math.max(0, -D) * 0.24) * flat * over_ + few * 0.12 * Math.sin(t * 4.3), 0, 0], thigh_r: [-(Math.max(0, -T) * 0.20 + Math.max(0, D) * 0.24) * flat * over_ + few * 0.12 * Math.sin(t * 4.7 + 1), 0, 0], calf_l: [Math.max(0, T) * 0.16 * flat, 0, 0], calf_r: [Math.max(0, -T) * 0.16 * flat, 0, 0],
        neck_01: [0, 0, -eyes * 0.22 * over_], head: [0, 0, -eyes * 0.36 * over_ - D * 0.12] });
      if (me.surfaceFlight) {
        if (me.sit) at = guy.blend(at, guy.at("open_feet", 0, false), 0.9);
        if (curl && l > 0.1) at = guy.bent(at, { spine_02: [ahead*.35*w.tuck,0,0], upperarm_l: [0,0,across*.45*w.tuck], upperarm_r: [0,0,across*.45*w.tuck] });
        const velocity = into(v); flight.step(dt, velocity, S.surfaces(guy.solve(at),guy), {wind:into(windAt()),rho:me.density??A.CANOPY.rho, cup: w.track, pilot: means(w, asked, nose + 0.09 * (1 - w.tuck) + w.track * 0.10 + w.dive * 0.12 - w.slow * 0.02, roll - w.side * 0.22, off_)}); me.v = out(velocity); for (let i=0;i<3;i++) p[i] += me.v[i]*dt;
        const q = flight.q, own = turn(q, [1, 0, 0]), flat_ = (lie.way || lie.goal !== BELLY) && Math.hypot(own[0], own[1]) > 0.3, yaw = flat_ ? Math.atan2(-own[1], own[0]) /* his left stays level however far he tips */ : q[3]*q[3]+q[2]*q[2] > 0.01 ? -2*Math.atan2(q[2],q[3]) : me.yaw; turns = A.wrap(yaw-me.yaw)/dt; carry = !asked && astray() < 1.2 && (!!spin || (carry && Math.abs(turns) > 0.12)); round = carry ? A.wrap(yaw-me.yaw) : 0; me.yaw += A.wrap(yaw-me.yaw); over.q = qmul(Guy.conj(facing()),q); lay = over.q;
      } else lay = qmul(qmul(about(0, nose), about(1, -roll)), over.q);
      me.origin = [...p]; me.speed = Math.hypot(...me.v); me.turned = round; me.over = over; show(dt, "sky", buffet(at, me.speed, 1 - 0.35 * w.track - 0.7 * w.tuck), 0.8, qmul(facing(), lay), hang, elbows(dt));
      if (((jump && !held) || asking) && sky > 0.15) { if (over.up() < -0.3) style = "back"; else if (onFeet()) style = "feet"; toss(style === "belly" && sky < 0.6 && over.off() < 0.5 ? "feet" : style); }
      if (me.doing === "chute") lying();      // thrown just now: however he was lying, he goes on from there
      if (inRock() || (me.doing === "sky" && meets(p, v, 45, 0.8))) drop();      // the ground is coming: the ragdoll braces for it
    }
    const fallBy = (dt, fast) => { const { p, v } = me, s = Math.hypot(...v); v[1] -= G * dt; for (let i = 0; i < 3; i++) { v[i] -= v[i] * Math.min(0.5, G * s / fast ** 2 * dt); p[i] += v[i] * dt; } };

    function lying() { shown = { q: shown.q.map((q, i) => (i === guy.id.pelvis ? Guy.qmul(lay, q) : q)), t: shown.t }; me.chute.soft = 0.3 + 0.14 * over.off(); }
    /** Under his canopy, from reaching for the pilot chute until he lands. pull: [left, right], how far each toggle is wanted down: the only two things that fly it (air.js). */

    /** He takes his toggles off the risers, as soon as the wing is full. True if they were still stowed. */
    me.unstow = () => { if (!me.stowed) return false; me.chute.asked = true; return true; };
    Object.defineProperty(me, "stowed", { get: () => { const c = me.chute; return !!(c && me.unstows && !c.bad && !c.rolls && c.let === undefined && c.t > guy.times[c.way][1]); } });
    /** Whether they are still stowed and he is not about to take them by himself: then the page says how. */
    Object.defineProperty(me, "waits", { get: () => me.stowed && !me.chute.asked && !!(!me.takes || me.chute.rode || rig.both) });
    let feel = 0; me.rough = 0; me.wind = [0.914, 0.406]; me.windSpeed = 0; me.risers = [0,0]; me.density = null;      // editor enables a synthetic wind; tests can use still air. Direction alone is the terrain roughness query.
    const windAt = () => me.wind ? [me.wind[0]*me.windSpeed,0,me.wind[1]*me.windSpeed] : [0,0,0];
    function fly(dt, pull) {
      if (me.chute.rolls) return somersault(dt); if (me.chute.bad) return me.chute.fault.code > 7 ? stuckOpen(dt) : tumble(dt); const toggles_ = pull;
      let f = me.chute.fault; const c = me.chute, { p, v } = me, [out_, tight] = guy.times[c.way], open = Guy.ease((c.t - tight - 0.4) / 1.5), has = me.unstows ? Guy.ease((c.let || 0) / DOWN) : Guy.ease((c.t - BRAKES) / (FULL - BRAKES)), was = [...v], yaw0 = wing.yaw, hand = c.t < LET_GO, t_ = c.t; c.t += dt * (hand ? c.quick || 1 : nine() && c.t > tight && c.t < tight + 1.9 ? A.NINE.opens : 1); time += dt;      // the main opens slowly, behind its slider
      if (hand && c.t >= LET_GO && !pulls(G * GOES)) { c.fault = X.start("weak", me.luck); c.fault.then = f; c.bad = true; }      // gone from his hand with too little air to pull the pin
      if (c.t > out_ + 0.05) me.pack = "open";
      if (!c.reserve) c.torn ||= [...me.torn];      // the rips it got on the ground fly with it (4.6)
      if (c.let !== undefined) c.let += dt; else if (open > 0.97 && c.t >= WAITS && !(f?.hold > 0.3)) { if (me.takes && !rig.both && (!c.rode || c.idle >= LETS_BE)) c.asked = true; if (c.asked && !(c.grab > 0)) c.let = 0; }      // not before it is full, nor while his hands are on the risers
      const sets = me.unstows ? (c.reserve || nine() ? SET.shallow : SET.deep) * open : 0, wants = (pull) => pull.map((x) => !me.unstows ? x * has : c.let === undefined ? sets : c.let < DOWN ? Math.max(x * has, sets + PAST * has) : x);      // how far down each side of the tail is asked for: by the stows, by the pull that lets them off, and then by him
      // Until the toggles are off he steers with the back risers, a fist just by each stowed toggle (RESEARCH.md 4.1). Asked to, his hands go up as the wing fills and not by the clip. 0.62 is a key held (TURNS in editor.js): 4 inches
      const steers = me.unstows && c.let === undefined && !(f?.hold > 0.3), asks_ = steers && open > 0.4 && Math.max(...toggles_) > 0.05; c.reach = asks_ ? Math.min(1, (c.reach || 0) + dt / GRABS) : c.t > TAKES[1] ? 0 : c.reach || 0;
      if (asks_) { c.rode = true; c.idle = 0; } else if (c.rode) c.idle += dt;
      const rides = steers && c.rode && c.idle < LETS_BE && !(c.asked && open > 0.97 && c.t >= WAITS); c.grab = clamp((c.grab || 0) + (rides ? dt : -dt) / GRABS, 0, 1); const has_ = grabs(c.grab), deep_ = me.hauls ? 0 : Math.max(0, Math.min(1, Math.min(...toggles_) * 1.13) - KEYED);
      const rears_ = steers ? toggles_.map((x) => (Math.min(1, x * 1.13) - deep_) * has_.shut * (rig.both ? 0.6 : 1)) : [0, 0];
      if (c.t < tight) { fallBy(dt, 55); wing.yaw = me.yaw; }
      else {                                                               // the lines snap tight, the cloth bites, and then the wing takes over bit by bit
        if (t_ < tight) { meets_(c, null); if (f?.kind === "baglock") { c.bad = true; c.live = true; return stuckOpen(dt); } }
        const s = Math.hypot(...v), hard = Math.min((nine() ? A.NINE.hardest : A.HARDEST) * G, G * (s / A.caught(c.t - tight)) ** 2) * (1 - open); for (let i = 0; i < 3; i++) v[i] -= v[i] / Math.max(s, 0.1) * Math.min(hard * dt, s * 0.5);
        if (Math.abs(wing.wound) > 1.4 * 2 * Math.PI && (!f || (f.over && f.kind !== "over"))) { const s = Math.sign(wing.wound); wing.wound = 0; f = c.fault = X.start("twists", me.luck); f.side = s; f.goal = -s * (1.5 + 0.7 * me.luck()) * 2 * Math.PI; f.from = c.t - tight; }      // spun by a wing half stalled: it goes round faster than he can, and winds the lines up
        if (wing.snaps && !rig.both && (!f || (f.over && f.kind !== "over"))) { f = c.fault = X.start("twists", me.luck); f.side = wing.snaps; f.goal = -f.side * REVERSED * 2 * Math.PI; f.from = c.t - tight; }      // hard one way and at once the other: the wing goes round and he is still going the old way
        if (f) { X.step(f, dt, c.t - tight - f.from, me.unstows && f.kind === "brake" && c.let !== undefined ? [1, 1] : pull, has, me.luck); pull = f.pull; wing.yaw += f.yawed; }
        const b = rig.both, full2 = b ? Guy.ease((b.stage - guy.times[b.way][1] - 0.4) / 1.5) : 0, held = b || c, raw = [0, 1].map((i) => toggles_[i] * has); if (b) b.full = full2;
        // a tangle: how it comes about, and what he can do about it (cutaway.js)
        if (b && !b.met && b.t > guy.times[b.way][1]) { b.met = true; meets_(b, b); } if (b && b.snags && b.t > guy.times[b.way][1] + 0.45) { b.snags = false; b.snag = Cut.tangle(b.deep, me.spun, me.luck); burnt(b, Cut.rubbed(b.snag, b.hit), b.snag.side); } if (held.snag && Cut.wrestle(held.snag, dt, raw, me.luck, me.spun, Math.hypot(...v))) { held.snag = null; if (b) { b.form = "side"; b.strain = 0; } }
        const caught = Cut.drags(held.snag); if (b && !b.snag) { Cut.pair(b, dt, [pull[0] * has, pull[1] * has].map((x, i) => Math.max(x, me.risers[i])), open > 0.95 && full2 > 0.95, !!f && !f.over && f.kind === "twists"); if (b.hit) { const k = Math.min(b.hit, 0.8), sy = Math.sin(wing.yaw), cy = Math.cos(wing.yaw), beside = b.form === "side" ? b.side : 0; v[0] += (beside ? -cy * beside : sy) * k; v[2] += (beside ? -sy * beside : -cy) * k; wing.yaw += 0.10 * k * (beside || Math.sign(Math.sin(b.clock * 7))); } /* a knock is felt: ahead, or to the side the main is on */ pull = pull.map((x) => x * 0.6); wing.yaw += 0.35 * b.dives * b.side * dt; } if (caught) wing.yaw += held.snag.side * caught * (0.9 + 0.4 * Math.sin(held.snag.clock * 1.3)) * dt;      // two wings answer one pair of toggles slowly
        for (const r of b ? [c, b] : [c]) if (r.torn?.length) { const rig_ = nine_(r) ? A.NINE : A.CANOPY, [was_] = Cut.costs(r.torn, rig_), air_ = Cut.presses(Math.hypot(...v), c.g || 1, (r === b ? full2 : open) * (r.snag ? 0.4 + 0.6 * r.snag.fill : 1), me.density ?? A.CANOPY.rho, rig_) * (1 - 0.8 * Cut.fails(was_)); for (const h of r.torn) { const went = Cut.grows(h, air_, dt, rig_); if (went) { r.tears = time; if (went === "seam") r.seams = (r.seams || 0) + 1; } } }      // what the air does to the rips he has: more as it opens, and in a dive (cutaway.js)
        const [gone_, lame] = Cut.costs(c.torn, nine_(c) ? A.NINE : A.CANOPY), rag = c.rag = Cut.fails(gone_), holds = open * (1 - 0.8 * rag) * (1 - (b ? b.dives : 0)) * (1 - 0.8 * caught) * (1 - (held.snag?.choke || 0)), more_ = 1 + 0.65 * full2;      // more_: how much more wing there is, the one behind being in the other's dirty air. Judged
        if ((feel -= dt) <= 0) { feel = 0.1; me.rough = me.wind ? A.behind([p[0], p[1] + 4, p[2]], top, me.wind) : 0; }
        wing.step(dt, v, wants(pull), holds, me.rough, me.luck, { wind: windAt(), rho: (me.density ?? A.CANOPY.rho) * more_ * (1 - A.RIPPED.lift * gone_), lets: me.unstows && c.let < SNAP.for && Math.abs(pull[0] - pull[1]) > 0.3 ? SNAP.lets : 0, rears: rears_, risers: me.risers.map(x=>x*has*(f && f.much > 0.45 && f.kind === "twists" ? 0 : 1)), rips: gone_, steer: (f ? f.steer : 0) - 1.5 * lame, sag: f ? f.sag : 0, slips: f && f.spins ? X.SPIN.slips * f.dives : 0 }); c.fold = [...wing.fold, me.rough * open]; if (rag > 0) for (const i of [0, 1]) c.fold[i] = Math.min(1, c.fold[i] + rag * ((lame > 0.04 ? i === 0 : lame < -0.04 ? i === 1 : false) ? 0.62 : 0.34) * (1 + 0.28 * Math.sin(time * (2.1 + 0.7 * i) + i * 2)));      // what is left of it draws together and heaves
        if (rag) { const s = Math.hypot(...v), side_ = Math.abs(lame) > 0.04 ? Math.sign(lame) : 0; for (let i = 0; i < 3; i++) v[i] -= v[i] / Math.max(s, 0.1) * Math.min(G * (s / Cut.RAG) ** 2 * rag * open * dt, s * 0.5); wing.yaw -= side_ * Math.min(1, Math.abs(lame) * 3) * Cut.WHIRLS * rag * (0.85 + 0.25 * Math.sin(time * 2.3)) * dt; }      // it has come apart: cloth on lines, going round on what is left
        if (caught) { const s = Math.hypot(...v); for (let i = 0; i < 3; i++) v[i] -= v[i] / Math.max(s, 0.1) * Math.min(G * (s / Cut.sinks(held.snag)) ** 2 * caught * dt, s * 0.5); }      // half a wing and a rag: mostly drag
        if (b) { const s = Math.hypot(...v), bite2 = b.t > guy.times[b.way][1] && open < 0.9 && !b.snag ? Math.min(A.HARDEST * G, G * (s / A.caught(b.t - guy.times[b.way][1])) ** 2) * (1 - full2) : 0; for (let i = 0; i < 3; i++) v[i] -= v[i] / Math.max(s, 0.1) * Math.min((bite2 + G * (s / Cut.SINKS) ** 2 * b.dives) * dt, s * 0.5); }      // pointing at the ground on either side of him, they hold nothing up: only drag
        for (let i = 0; i < 3; i++) p[i] += v[i] * dt;
      }
      me.turned = wing.yaw - yaw0; me.spun = (me.spun || 0) + (Math.abs(me.turned) / dt - (me.spun || 0)) * (1 - Math.exp(-dt * 4)); me.yaw = wing.yaw; me.jolt = Math.hypot(v[0] - was[0], v[1] - was[1] + G * dt, v[2] - was[2]) / dt / G; c.g = me.jolt; me.origin = [...p]; me.speed = Math.hypot(...v);
      // the wing leans and swings about the rings; he hangs from them and comes after it, late, past it and back
      const roll = wing.roll.x * open, swing = wing.swing.x, h = hung, [l, r] = wing.pull.map((x) => me.unstows ? x * has : x); c.at = Math.min(c.t, FULL); const lets = me.unstows ? 0 : LETS(c.t), tail = (i) => me.unstows ? wing.pull[i] * (f?.kind === "brake" && i === (f.side > 0 ? 1 : 0) ? 1 - f.much : 1) + (f && f.kind !== "brake" ? f.set[i] : 0) : Math.max([l, r][i], lets) + (f ? f.set[i] : 0); c.fly = [Math.min(1, tail(0)), Math.min(1, tail(1)), clamp((c.t - tight - 0.5) / 2.5, 0, 1), wing.speed]; c.stall = wing.stall; c.sides = [...wing.sep.map(Guy.ease), ...wing.limp.map(Guy.ease)]; c.risers = [...wing.riser]; c.rears = [...wing.rear]; c.q = qmul(facing(), qmul(about(0, -swing), about(1, -roll)));
      const b_ = rig.both, S = (b_ || c).snag; if (b_ && !b_.aim) b_.aim = [[0, 0], [0, -0.62]];
      if (b_) {      // eased toward where they belong, so that going into a tangle and out of it is a movement
        const w = S ? S.k : 0, q = S ? Math.sin(S.clock * 1.9) : 0, to = S ? [[-S.side * 0.10 + 0.05 * q, 0.16], [S.side * 0.40 + 0.06 * q, -0.17 + 0.05 * Math.sin(S.clock * 2.7)]] : [[b_.side * b_.apart, b_.fore], [-b_.side * b_.apart, -Math.max(b_.fore, b_.lag || 0)]], quick = 1 - Math.exp(-dt * (S ? 3 : b_.was ? 2.2 : 12)); if (S) b_.was = 1; else if (b_.was && (b_.was -= dt / 2.5) <= 0) b_.was = 0;
        b_.aim = b_.aim.map((a, i) => a.map((x, j) => x + (to[i][j] - x) * quick)); c.tilt = b_.aim[0]; b_.tilt = b_.aim[1]; c.press = [Math.max(0.30, b_.apart), b_.side * (b_.press || 0) * (1 - w)]; b_.press2 = [c.press[0], -c.press[1]]; { const k = (b_.dent || 0) * (1 - w), ends_ = b_.press > 0.5; c.bump = [k, ends_ ? 3 : 1, -b_.side]; b_.bump = [k, ends_ ? 3 : 2, b_.side]; }
      } else c.press = c.bump = null;
      if (!b_ && c.tilt) c.tilt = c.tilt.map((x) => x * Math.exp(-dt * 2.2));      // side by side, or one ahead of the other. Alone again, it swings back over his head
      const sits = ([side, fore]) => qmul(facing(), qmul(about(1, side), qmul(about(0, -swing + fore), about(1, -roll)))); if (c.tilt) c.q = sits(c.tilt);
      const loose2 = (r) => { const T = guy.times[r.way][1], s = r.snag, to = s ? T + 0.62 - 0.40 * s.choke + 0.75 * s.fill + 0.35 * s.pumped * (1 - 0.7 * s.choke) + 0.05 * Math.sin(s.clock * 5) : 5.1; r.stage = s ? r.stage + (to - r.stage) * (1 - Math.exp(-dt * 3)) : Math.min(5.1, r.stage + dt); const k = s ? s.k * (1 - 0.5 * s.fill) : 0; r.looks = s ? [3, k, s.side, s.turn] : null; r.fold = s ? [0.75 * k, 0.85 * k, 0.25 * k, 1] : r.fold; };      // how far open the reserve is, whatever the time
      if (b_) { b_.shy = [...qmul(Guy.conj(c.q), sits(b_.tilt)), S ? Math.max(S.k, (b_.tuck || 0) * (1 - S.k)) : Math.max(b_.was || 0, b_.tuck || 0), S ? (b_.held = S.side) : (b_.held || 0) * (b_.was || 0)]; } else delete c.shy;      // its cloth keeps under the main's (cutaway.js, under)
      if (b_) { const T = guy.times[b_.way][1]; b_.t += dt; loose2(b_); b_.at = b_.stage; b_.press = b_.press || 0; b_.q = sits(b_.tilt); b_.fly = [0.3, 0.3, clamp((b_.stage - T - 0.5) / 2.5, 0, 1), wing.speed]; if (!b_.snag) b_.fold = null; if (b_.t > T + 0.1) sheds(b_, p, dt); c.looks = b_.snag ? [5, 0.9 * b_.snag.k * (1 - 0.5 * b_.snag.fill), b_.snag.side, 0] : null; }
      else if (c.stage !== undefined) { if (c.snag || c.stage < 5.1) loose2(c); else { delete c.stage; c.looks = null; } }      // its brakes stay stowed: he flies the main
      if (!c.bare && c.t > tight + (c.reserve ? 0.1 : 0.3)) (c.reserve ? sheds : back)(c, p, dt);
      // A separate suspended body's natural period follows its suspension length, not the Blender clip's clock.
      const acceleration = v.map((x,i)=>(x-was[i])/dt), sy=Math.sin(me.yaw), cy=Math.cos(me.yaw);
      payload.step(dt,[acceleration[0]*sy-acceleration[2]*cy, acceleration[0]*cy+acceleration[2]*sy,acceleration[1]+G],wing.rate,[swing,wing.roll.x]);
      if (c.from) { const k = Guy.ease((c.t - tight) / 1.1); c.q = Guy.slerp(c.from, c.q, k); if (k >= 1) c.from = null; }      // from a rollover: the lines came tight some way off straight up
      const lost = Guy.ease(c.stall), gone = lost * (c.sides[2] + c.sides[3]) / 2, falls = lost - gone, tip = f ? f.tip : [0, 0], pedal = f && f.kind === "twists" && !f.over ? f.much * (0.22 + 0.45 * Math.abs(f.kick)) : 0, step_ = f ? f.beat * 6.5 : 0;      // stalled: falls, while it lets go of him, and gone, once the air has left it
      const br = payload.angle[1]*open + tip[1], bp = payload.angle[0]*open + tip[0] - falls * 0.28 + gone * 0.06 * Math.sin(me.clock * 2.4), tw = payload.angle[2]*open, whole = f && f.spins ? qmul(about(2, -(me.yaw + tw)), qmul(about(0, -bp), qmul(about(1, -br), about(2, -f.turn)))) : qmul(about(2, -(me.yaw + tw + (f ? f.turn : 0))), qmul(about(0, -bp), about(1, -br)));      // spinning he is flung far out, so he hangs along the lines first and is wound round them second
      c.whole = whole; if (c.t > tight + 2) { let d = 0; const x = p[0] + v[0], z = p[2] + v[2]; d = p[1] - HANGS - Math.max(top(x, z), top(p[0], p[2])); me.high = d; } else me.high = 99;
      const near = h.brace.to(clamp((13 - me.high) / 9, 0, 1), dt), fore = h.pitch.v * 0.32, over = payload.omega[1] * open * 0.3, sway = A.rough, t = me.clock, free = open;      // brace: legs out in front as the ground comes
      const tl = h.l.to((fore + sway(t * 0.7, 3) * 0.10 - 0.05) * free, dt), tr = h.r.to((fore + sway(t * 0.65, 13) * 0.10 - 0.02) * free, dt), kl = h.kl.to((0.16 + sway(t, 4) * 0.12 + Math.max(0, -fore) * 0.8) * free, dt), kr = h.kr.to((0.10 + sway(t * 0.9, 14) * 0.12 + Math.max(0, -fore) * 0.8) * free, dt), heaves = c.rears[0] + c.rears[1], lean = r - l + (c.rears[1] - c.rears[0]), strains = heaves * 0.016 * Math.sin(me.clock * 47), look = h.turn.to(clamp(lean * 0.55 + sway(t * 0.3, 6) * 0.16, -0.7, 0.7) * free, dt), nod = h.nod.to((0.10 + near * 0.30 - Math.min(l, r) * 0.12 - lost * 0.35 + (f && f.kind === "twists" ? f.much * 0.28 : 0)) * free, dt);      // stalled he looks up at it; wound up, the lines push his head down
      const more = { thigh_l: [tl - near * 0.42 - falls * 0.55 - pedal * (0.5 + Math.sin(step_)) - gone * 0.10 * Math.sin(me.clock * 5.1), -over - lean * 0.07 * free, 0], thigh_r: [tr - near * 0.30 - falls * 0.42 - pedal * (0.5 - Math.sin(step_)) - gone * 0.10 * Math.sin(me.clock * 4.3 + 2), -over - lean * 0.07 * free, 0], calf_l: [Math.max(0, kl) + near * 0.34 + falls * 0.5 + pedal * (0.9 + 0.7 * Math.cos(step_)), 0, 0], calf_r: [Math.max(0, kr) + near * 0.30 + falls * 0.35 + pedal * (0.9 - 0.7 * Math.cos(step_)), 0, 0], foot_l: [0.22 * free * (1 - near) + sway(t * 1.1, 5) * 0.06, 0, 0], foot_r: [0.25 * free * (1 - near) + sway(t, 15) * 0.06, 0, 0], spine_01: [-bp * 0.10, 0, 0], spine_02: [near * 0.08 + heaves * 0.05, (-lean * 0.05 - (c.rears[1] - c.rears[0]) * 0.11) * free, 0], spine_03: [heaves * 0.08 + strains, (-lean * 0.04 - (c.rears[1] - c.rears[0]) * 0.10) * free, -lean * 0.06 * free], neck_01: [nod * 0.4, 0, -look * 0.4], head: [nod * 0.6, 0, -look * 0.6] };
      let pose_ = guy.bent(guy.at("open_" + c.way, c.at * guy.FPS, false), more); const blows = me.speed * (1 - 0.4 * open); if (c.t < tight) pose_ = buffet(pose_, blows, 0.7);
      const on_ = me.unstows ? (c.let === undefined ? 1 : 1 - Guy.ease(c.let / 0.2)) : 1 - Guy.ease((c.t - FREE[0]) / 0.3), takes = Math.max(Guy.ease((c.t - TAKES[0]) / (TAKES[1] - TAKES[0])), Guy.ease(c.reach || 0)), closed = Math.max(has_.shut, (1 - has_.open) * (1 - has_.over) * takes) * on_ * (1 - (f ? f.hold : 0)); c.held = [mix(HOLDS_ON[1], HOLDS_ON[0], has_.over), closed];      // held: how high on the risers his hands are, and how hard: land.js bunches the webbing there
      if (closed > 0 && c.grab <= 0) { const q = pose_.q.slice(); for (const i in clasp) q[i] = Guy.slerp(q[i], clasp[i], closed); pose_ = { q, t: pose_.t }; }
      if (c.grab > 0) { const q = pose_.q.slice(); for (const i in clasp) q[i] = Guy.slerp(q[i], clasp[i], takes * (1 - has_.over) * on_); for (const i of [...DIGITS, ...DIGITS_L]) q[i] = Guy.slerp(Guy.slerp(q[i], SPREAD[i], has_.open), clasp[i], has_.shut); pose_ = { q, t: pose_.t }; }      // his fingers let go of the toggle, and close round the riser
      const rest = guy.solve(guy.at("open_" + c.way, 1e4, false)), mid = guy.rings(rest);      // the clip's last moment: his fists on toggles that hang still
      show(dt, "chute", pose_, c.soft, whole, hang, (s) => {
        const hold = f ? f.hold : 0;      // wound up, he has hold of the risers and pulls them apart; cutting a line, his right hand is up at it
        c.hands = []; { const off = me.unstows ? (c.let === undefined ? 1 : 1 - Guy.ease(c.let / 0.1)) : 1 - Guy.ease((c.t - FREE[0]) / 0.15); c.stow = [off, off]; /* quicker than his hands go down, or they ran ahead of the toggles */ if (f?.kind === "brake") c.stow[f.side > 0 ? 1 : 0] *= 1 - f.much; if (rig.both) rig.both.stow = [1, 1]; } const free = (me.unstows ? Guy.ease((c.let || 0) / DOWN) : Guy.ease((c.t - FREE[0]) / (FREE[1] - FREE[0]))) * (1 - hold), high = (me.unstows ? Guy.ease(((c.let || 0) - 0.1) / DOWN) : Guy.ease((c.t - UP[0]) / (UP[1] - UP[0]))) * (1 - hold); for (const [side, m, k] of [["_l", 1, Math.max(l, lets)], ["_r", -1, Math.max(r, lets)]]) {      // his fists are on the toggles, wherever the lines have them
          const g = guy.grip(rest, side), riser = wing.riser[m>0?0:1], grip0 = g.map((v, i) => v - mid[i]), rests = TOGGLE(m, k, high).map((v, i) => v * c.fly[2] - (i === 2 ? A.REAR.stroke * c.rears[m > 0 ? 0 : 1] : 0)), hangs = grip0.map((v, i) => v + rests[i]), off_ = turn(Guy.conj(c.q), turn(whole, hangs)), toggle = hangs.map((v, i) => mix(v, off_[i], free)), front = [m*.225,.08,.50-riser*.10], tug = c.rears[m > 0 ? 0 : 1], grasp_ = onto_[side], fist_ = turn(grasp_, hollow[side]), onto = on_ * (1 - hold), held_ = Math.max(has_.over, onto), sway = c.sway || [0, 0], low_ = ONRISER(m, HOLDS_ON[1], 0, sway).map((v, i) => v - fist_[i]), high_ = ONRISER(m, HOLDS_ON[0], tug, sway).map((v, i) => v - fist_[i]), back__ = low_.map((v, i) => mix(v, high_[i], has_.over) + (i ? 0 : m * 0.02 * Math.sin(Math.PI * has_.over))), at = toggle.map((x,i)=>mix(mix(x,back__[i],held_),front[i],Guy.ease(clamp(riser*3,0,1)))), up_ = f && f.kind === "over" ? (m < 0 ? hold : 0) : hold, to = turn(c.q, at).map((x, i) => mix(x, (f && f.kind === "over" ? turn(c.q, [f.side * 0.14, -0.02, 0.62 + 0.03 * Math.sin(me.clock * 19)]) : turn(whole, [m * (f && f.kind === "twists" ? mix(0.25, 0.135, f.much) : 0.25), 0.05, 0.34]))[i], up_)), sure = Math.max(takes, up_), now = guy.grip(s, side), e = Math.max(Guy.ease(k * 1.15), 0.7 * held_), a = guy.id["upperarm" + side], b = guy.id["lowerarm" + side], h_ = guy.id["hand" + side];
          c.hands.push(...toggle.map((v, i) => mix(v, low_[i], onto) - grip0[i])); c.palm = has_.over * on_; if (!(sure > 0)) { elbow(s, side, dt); continue; }
          const own = [0, 1, 2].map((i) => s.H[b][i] - (s.H[a][i] + s.H[h_][i]) / 2), ol = Math.hypot(...own) || 1, over_ = held_ * (1 - up_), pole = turn(whole, [m * mix(0.5, OUTWARD[0], over_), mix(0.6, OUTWARD[1], over_), mix(-0.9, OUTWARD[2], over_)]); me.toggles[side] = to; guy.arm(s, side, now.map((q, i) => mix(q, to[i], sure)), own.map((q, i) => mix(q / ol, pole[i], e))); if (over_ > 0) { const way = Guy.slerp(s.Q[h_], qmul(c.q, grasp_), over_), aim = now.map((q, i) => mix(q, to[i], sure)), bend = own.map((q, i) => mix(q / ol, pole[i], e)); for (let n = 0; n < 4; n++) { guy.swing(s, h_, qmul(way, Guy.conj(s.Q[h_]))); guy.arm(s, side, aim, bend); } } elbow(s, side, dt); me.grips[side] = guy.grip(s, side);
        }
        feet.free(s, me.origin, me.yaw);
      });
      const y = floor(p[0], p[2], p[1] - 0.2, p[1] - HANGS - 0.05), up = y === null ? null : slope(p[0], y, p[2], 0.22);
      if (y !== null && c.t > tight + 1 && -v[1] < SAFE && up[1] > WALL + 0.1) {      // down, on his feet
        me.spent = leaves(y); return touch(y, up);
      }
      if (y !== null && c.t < out_ && -v[1] < LETGO && up[1] > WALL + 0.1) { me.spent = trail(c); return touch(y, up); }      // down before it could pull: only a hop
      function leaves(y) { me.pack = "open"; return { way: c.way, silk: c.silk, reserve: c.reserve, bare: c.bare, stage: c.stage, looks: c.looks, shed: c.shed, bag: c.bag, torn: c.reserve ? c.torn : undefined, fault: c.fault, t: c.t, at: c.at, p: [...p], q: c.q, hands: c.hands, fly: c.fly, stow: c.stow, palm: c.palm, held: c.held, fold: c.fold, pilot: c.pilot, nose: c.nose, towed: true, ground: y, gone: 0, lies: 0, age: 0, yaw: me.yaw, swing, roll, drift: [v[0], v[2]] }; }
      if (y !== null && c.t > tight + 1 && (c.bad || up[1] > WALL + 0.1)) { const left = leaves(y); drop(); me.spent = left; return; }      // too hard to stand: he tumbles, and his canopy still lies there to be packed. Not on rock too steep to lie on: there it goes down with him (collapsed())
      if (y !== null || inRock() || (open > 0.4 && depth(p[0], p[1] + 5, p[2]) > 0)) drop();      // into a wall, he or his canopy, or down too hard
    }
    /** On his feet out of the air, and off at a run if he was going fast. */
    function touch(y, up) {
        const { p, v } = me; me.chute = null; me.p = [p[0], y, p[2]]; legs = clamp(-v[1] / 5, 0.25, 1); const s = Math.hypot(v[0], v[2]), f = Math.min(1, RUN / (s || 1)); me.v = [v[0] * f, 0, v[2] * f]; me.up = up; me.grounded = true; seen = y; jumped = 0.5; me.doing = "run"; me.speed = s * f; stride = 0; still(body_); was_(me.v); room(me.p, me.v, true);
    }
    /** The pilot chute out on its line with the pack shut, once he is no longer held by it: it goes with him, whatever he does. */
    const trail = (c) => ({ way: c.way, fault: c.fault?.kind === "weak" ? c.fault : Object.assign(X.start("weak", me.luck), { then: c.fault }), towed: c.towed, t: 1.9, at: 1.9, p: [...me.p], q: facing(), fly: [0, 0, 1, 0], foot: c.foot, pin: c.pin, pilot: c.pilot, nose: c.nose, tied: true, live: true, gone: 0, lies: 0, age: 0, ground: -1e9 });
    /* E, on the ground (Ric, 2026-12-30: "youll be able to pick up your pilot and hold it"). Lying out, he turns to it, pulls its line in hand over hand, stoops and has it in his right hand. In his hand, he puts it back in its pouch. Packed, he takes it
       out to hold, so that he can throw it as he jumps. Space throws it from his hand at once, with no reaching back for it. In his hand it opens nothing, however fast he falls; a tumble knocks it out of his hand.
       job: what he is doing with it, and for how long. hold: how far his right arm is given over to it. POUCH and CARRY: his hand at the pouch and where he carries it, from the rings: [left, back, up]. HELD_AT: where in the opening his arm goes out to throw. */
    const HELD_AT = 1.05, REELS = 1.9, STOWS = 0.95, TAKEN = 0.85, POUCH = [-0.17, 0.21, -0.34], CARRY = [-0.27, -0.20, -0.42], DIGITS = Object.keys(guy.id).filter((b) => /^(index|middle|ring|pinky|thumb)_.*_r$/.test(b)).map((b) => guy.id[b]), FIST = guy.at("open_belly", 1e4, false).q, SPREAD = guy.at("open_belly", 3.5 * guy.FPS, false).q, DIGITS_L = Object.keys(guy.id).filter((b) => /^(index|middle|ring|pinky|thumb)_.*_l$/.test(b)).map((b) => guy.id[b]);
    // His hands round the risers (ONTO, ROUND, above): how each is turned, his right the left in a mirror; where the strap goes through it, from what guy.grip calls the middle of his fist; and his fingers
    const onto_ = { _l: ONTO, _r: [ONTO[0], -ONTO[1], -ONTO[2], ONTO[3]] }, hollow = {}, clasp = {}; { const hd = Fingers.make(guy), flat_ = guy.solve(guy.at("open_belly", 1e4, false)); for (const e of ["_l", "_r"]) { const w = guy.id["hand" + e], { run, palm } = hd.built[e], g = turn(Guy.conj(flat_.Q[w]), guy.grip(flat_, e).map((v, i) => v - flat_.H[w][i])), a = guy.head[guy.id["middle_01" + e]], b = guy.head[guy.id["ring_01" + e]]; hollow[e] = a.map((v, i) => (v + b[i]) / 2 - guy.head[w][i] + run[i] * HOLLOW[0] + palm[i] * HOLLOW[1] - g[i]); const q = hd.shape(ROUND, e); for (const n in q) clasp[guy.id[n]] = q[n]; } }
    let job = null, hold = 0, grasp = 0, graspl = 0; const holding = () => trailing() && me.spent.hand === 1;
    me.grab = () => {
      if (laid()) return false;      // that is packed by holding the key, not by a press of it: me.work
      if (!me.grounded || rise || me.dead || me.out || job || wind) return false;
      if (trailing()) job = holding() ? { what: "stow", t: 0 } : { what: "reel", t: 0, from: [...towed.weak.p] }; else if (!me.spent && me.pack === "shut" && Object.keys(me.ready).length) job = { what: "take", t: 0 }; else return false; return true; };
    /** Where it is, for the page: packed, out, held, or busy while he is doing something with it. */
    Object.defineProperty(me, "pilot", { get: () => job?.what === "pack" ? "packing" : laid()?.aloft ? "aloft" : laid() ? (byIt() ? "near" : "lying") : job ? "busy" : holding() ? "held" : trailing() ? "out" : "packed" });
    const toIt = () => { const o = towed.weak.p; return [o[0] - me.p[0], o[2] - me.p[2]]; };
    const facesIt = () => { const d = toIt(), l = Math.hypot(...d); if (l < 0.3 || job.t > 0) return [0, 0]; return d.map((v) => v / l * 0.07); };
    /* His canopy on the ground (Ric, 2026-12-31: "you have to walk up to the chute after you land and hold e to put it up"). It lies where it came down until he has packed it, and until then he has nothing to throw beside it; jumping off somewhere he leaves it behind (left()). me.work: is the key held. Let go, he stands up and
       it stays as far as he had got; `packed` on me.spent is that: which step, how far into it, and where he laid it out. packing.js has the steps. */
    const laid = () => (me.spent && !me.spent.tied && !trailing() ? me.spent : null), flat = (x, z) => [Math.sin(x) * z, -Math.cos(x) * z];
    const spot = (k, r, f) => [k.at[0] + Math.cos(k.yaw) * r + Math.sin(k.yaw) * f, k.at[2] + Math.sin(k.yaw) * r - Math.cos(k.yaw) * f], on_ = (k, [r, f, up]) => { const [x, z] = spot(k, r, f), d = [x - k.at[0], z - k.at[2]]; return [x, k.at[1] + k.slope[0] * d[0] + k.slope[1] * d[1] + up, z]; };
    const byIt = () => { const c = laid(); if (!c || !c.mid) return false; const k = c.packed; if (!k) return Math.hypot(c.mid[0] - me.p[0], c.mid[2] - me.p[2]) < NEAR && Math.abs(c.mid[1] - me.p[1]) < 2.5; return [0.4, 1.3, 2.2].some((f) => { const [x, z] = spot(k, 0, f); return Math.hypot(x - me.p[0], z - me.p[2]) < 1.8; }) && Math.abs(k.at[1] - me.p[1]) < 2.5; };
    /* Until it is packed it is still on him by its lines, and they are all the room he has. Ric, 2026-12-31: "you should get stuck unless you cuttaway C but then your chute stays there". tied: what lies there, while he is on its lines. lets: they have come off him.
       On the skydiving rig C is the red handle, as in the air. A BASE rig has none (nor has a reserve): there his hands go up to his shoulders and he undoes his risers. Most real BASE rigs have nothing to undo; the game's has, because he asked for it.
       c.tie, for land.js: where his end of them is, which way his left is, how far they hang from him rather than from where he landed, and which way the risers go. */
    const UNDO = 1.15, UNDONE = 0.62, LINES = 3.9, mapped = (s, v) => { const r = guy.rings(s), d = turn(facing(), v); return out(r.map((x, i) => x + d[i])).map((x, i) => x + me.origin[i]); } /* a place by his rings, his own way round, on the map */, tied = () => { const c = laid(); return c && !c.cut && !me.rig && !(c.packed?.i > 0) ? c : null; }; let tug = 0, nods = 0, twist_ = 0, leant = 0, bow = 0, jerk = 0, jerked = 0; const haul = H.make({ floor, brush, luck: () => me.luck() });
    const lets = () => { const c = laid(); if (!c || c.cut) return; c.cut = true; if (c.tie) c.tie.v = [0, 0, 0]; };
    const unties = () => { const c = tied(); if (!c || c.age < 0.8 || rise || me.dead || me.out || job || knelt > 0.01) return false; if (rig.kit === "sky" && !c.reserve) return rig.cut(); job = { what: "undo", t: 0 }; return true; };
    Object.defineProperty(me, "tied", { get: () => !!tied() }); Object.defineProperty(me, "hauling", { get: () => { const c = tied(); return c?.mid ? { fast: c.quick > 0.05 ? c.quick * 4 : 0, at: c.mid, told: c.told, yank: jerked } : null; } });      // for the page: how fast it slides, where, and the last thing that happened to it
    /** What the lines let him do. He drags it wherever he goes (haul.js), and leans into it; caught on something it holds him, throws him back, or rips. Ric, 2026-12-31: "You should be able to pull the parachute around. It just can snag on stuff and rip or pull you back if you have momentum." */
    function strains(c, want, dt) {
      const to = haul.strains(c, want, me.v, me.p, dt), d = [me.p[0] - c.mid[0], me.p[2] - c.mid[2]], l = Math.hypot(...d) || 1, hard = c.lean * Math.max(0, (Math.sin(me.yaw) * d[0] - Math.cos(me.yaw) * d[1]) / l); tug += (hard * (0.82 + 0.18 * Math.sin(me.clock * 4.2)) - tug) * (1 - Math.exp(-dt * 5));
      if (c.yank > 0.9) jerked = clamp(c.yank / 4.5, 0.25, 1); return c.reel > 0 ? [0, 0] : to;
    }
    /** Run into the end of the lines and he is pulled off his feet, backward. */
    function floored(c) {
      const d = [me.p[0] - c.mid[0], me.p[2] - c.mid[2]], l = Math.hypot(...d) || 1, n = d.map((v) => v / l), k = clamp(c.yank * 0.5, 1.6, 2.8); me.v = [-n[0] * 1.1, 0.5, -n[1] * 1.1]; tug = jerked = 0; drop(into([-n[1] * k, 0, n[0] * k])); }
    /** How the ground lies under it. */
    function beds(c) {
      const h = (x, z) => floor(c.mid[0] + x, c.mid[2] + z, c.ground + 2.5, c.ground - 4), y = h(0, 0), go = (a, b, w) => (a === null || b === null ? 0 : clamp((a - b) / w, -0.8, 0.8)); if (y === null) return false;
      c.mid[1] = y; c.falls = [go(h(1.5, 0), h(-1.5, 0), 3), go(h(0, 1.5), h(0, -1.5), 3)]; c.under = y + c.falls[0] * (c.p[0] - c.mid[0]) + c.falls[1] * (c.p[2] - c.mid[2]); return true;
    }
    /** The stones under a canopy on the ground, for land.js to lay it over (drape.js): his own, and one he has cut away. */
    function drapes(dt) {
      const c = me.spent, l = rig.lost; if (c?.mid && c.lie) { c.drape ||= Cloth.make(floor); c.drape.step(c.mid, (x, z) => c.ground + c.lie[0] * (x - c.p[0]) + c.lie[1] * (z - c.p[2]), dt); }
      if (l?.lies > 0) { if (!l.over_) { const d = out(turn(l.q, [0, 0.6, LINES + 1])), m = Math.hypot(d[0], d[2]) || 1, f = Math.min(1, 3.5 / m); l.over_ = [l.p[0] + d[0] * f, l.ground, l.p[2] + d[2] * f]; } l.drape ||= Cloth.make(floor); l.drape.step(l.over_, () => l.ground, dt); }
    }
    /** Once a frame, after he has moved, on his feet or tumbling: it comes after him. Far below it, it is torn off him. */
    function hauls(dt) {
      const c = tied(); if (!c || !c.mid) return; if (c.packed) { if (job?.what === "pack") { c.snag = null; return; } c.packed = null; c.packing = null; } if (me.p[1] < c.mid[1] - 5) return lets(); if (!haul.moves(c, me.p, dt)) return;
      const k = 1 - Math.exp(-dt * 10); if (!beds(c)) { c.under = c.ground; c.mid[1] += (me.p[1] - c.mid[1]) * k; c.under = c.ground += (me.p[1] - c.ground) * k; } c.had = c.ground = mix(c.ground, c.under, k); c.p[1] = c.ground + 0.12; c.lie[0] = mix(c.lie[0], c.falls[0], k); c.lie[1] = mix(c.lie[1], c.falls[1], k); c.q = qmul(about(2, -c.round), c.q);
    }
    /** Once a frame, after he has moved: his end of the lines. */
    function lines(dt) {
      const c = laid(); if (!c || !stood) return; const t = c.tie ||= { at: [...c.p], left: [1, 0, 0], w: 0, on: [0, 1, 0], sag: 0 }; t.w = Math.min(1, t.w + dt / 1.1);
      const to = c.mid ? [c.mid[0] - t.at[0], c.mid[1] + 0.1 - t.at[1], c.mid[2] - t.at[2]] : [0, 1, 0], l = Math.hypot(...to) || 1, k = 1 - Math.exp(-dt * 9), taut = clamp(l / (c.far || LINES), 0, 1); let on;
      if (!c.cut) {
        const o = me.origin, at = me.rig ? turn(me.rig.Q, [0, 0.02, 1.394]).map((v, i) => v + me.rig.X[i]) : guy.rings(stood), q = me.rig ? me.rig.Q : stood.Q[guy.id.spine_03]; t.at = out(at).map((v, i) => v + o[i]); t.left = out(turn(q, [1, 0, 0]));
        const loose = c.mid ? (1 - taut) * 5 : 0; on = [to[0] / l, to[1] / l - loose, to[2] / l]; t.sag = Math.sqrt(Math.max(0, 1 - taut * taut)) * LINES * 0.5;
      } else {      // they drop, and spring back a little toward the canopy
        const v = t.v ||= [0, 0, 0], y = floor(t.at[0], t.at[2], t.at[1] + 0.6, t.at[1] - 2) ?? c.ground; if (!t.down) { v[1] -= G * dt; const f = 1.1 * Math.exp(-(t.fell = (t.fell || 0) + dt) * 3); t.at = t.at.map((x, i) => x + (v[i] + (i === 1 ? 0 : to[i] / l * f)) * dt); if (t.at[1] < y + 0.04) { t.at[1] = y + 0.04; t.down = true; } }
        on = [to[0] / l, t.down ? (c.mid[1] - t.at[1]) / l : 0.5, to[2] / l]; t.left = t.left.map((x, i) => (i === 1 ? x * (1 - k) : x)); t.sag += (LINES * 0.5 - t.sag) * k;
      }
      t.on = t.on.map((x, i) => mix(x, on[i], k)); const m = Math.hypot(...t.on) || 1; t.on = t.on.map((x) => x / m);
    }
    /** Where to lay it out: in line with where it lies, or, if the ground there falls away, whichever way is flattest. Packed with his own hands (packwork.js) it takes up more room, him beside it and all, so there the whole patch is looked over for stones, and up to a few steps away. */
    function layOut(c) {
      const d = [me.p[0] - c.mid[0], me.p[2] - c.mid[2]], first = Math.hypot(...d) < 0.4 ? me.yaw + Math.PI : Math.atan2(d[0], -d[1]); let best = null; const wide = me.byhand;
      for (const [sx, sz] of wide ? [[0, 0], [1.5, 0], [-1.5, 0], [0, 1.5], [0, -1.5], [2.2, 2.2], [-2.2, 2.2], [2.2, -2.2], [-2.2, -2.2]] : [[0, 0]]) for (const a of [0, 0.5, -0.5, 1, -1, 1.6, -1.6, 2.3, -2.3, 3.1]) {
        const yaw = first + a, [x, z] = flat(yaw, -Pack.STAND), at = [me.p[0] + x + sx, me.p[1], me.p[2] + z + sz], k = { at, yaw, slope: [0, 0] }, h = (r, f) => { const [x, z] = spot(k, r, f); return floor(x, z, me.p[1] + 1.2, me.p[1] - 1.8); }, hs = [0, 0.7, 1.4, 2.1, 2.8].map((f) => h(0, f)), miss = hs.filter((v) => v === null).length;
        const got = hs.map((v) => v ?? me.p[1]), lift = (got[4] + got[3] - got[1] - got[0]) / 4.2, base = got.reduce((n, v) => n + v, 0) / 5 - lift * 1.4, l = h(-0.45, 1.4), r = h(0.45, 1.4), tilt = l === null || r === null ? 0 : (r - l) / 0.9, rough = Math.max(...got.map((v, i) => Math.abs(v - base - lift * i * 0.7)));
        let cost = miss * 3 + Math.abs(lift) * 1.5 + Math.abs(tilt) + rough * 4 + Math.abs(a) * 0.12;
        if (wide && (!best || cost + Math.hypot(sx, sz) * 0.12 < best.cost)) { cost += Math.hypot(sx, sz) * 0.12; for (let r = -1.2; r < 1.3; r += 0.3) for (let f = -0.4; f < 3.3; f += 0.3) { const v = h(r, f), up = v === null ? 1 : Math.abs(v - base - lift * (f - 1.4) - lift * 1.4 - tilt * r); if (up > 0.10) cost += 0.12 + Math.min(up, 1) * 0.4; } } else if (wide) continue;
        if (!best || cost < best.cost) { k.at[1] = base; k.slope = [Math.sin(yaw) * lift + Math.cos(yaw) * tilt, -Math.cos(yaw) * lift + Math.sin(yaw) * tilt]; best = { k, cost }; }
      }
      return { ...best.k, yaw: A.wrap(best.k.yaw), i: 0, t: 0 };
    }
    /** Once a frame: how far he has got. */
    function packs(dt) {
      const c = laid(), k = c?.packed, W = k?.work && k.i === 1 ? k.work : null; me.hands = null; if (W && job?.what === "pack") {      // step by step with the player's own hand (packwork.js)
        if (!me.grounded || rise || me.dead || me.out || !me.work) { W.stops(); job = null; return; }
        const pos = W.local(me.p), st = W.stand(pos); job.down = st.down && !!job.there; W.step(dt, pos, !!job.there && !st.passing && (st.down ? knelt > 0.85 : knelt < 0.15)); grasp += (W.grip * 0.9 - grasp) * (1 - Math.exp(-dt * 12)); me.hands = W;
        if (W.done) { if (c.reserve) me.spare = W.g.verdict(); else me.made = W.g.verdict(); k.i = Pack.INDEX.on; k.t = 0; job.there = job.down = false; job.waits = 0; me.hands = null; }
      } else if (job?.what === "pack") {
        const name = Pack.STEPS[k.i][0], last = Pack.STEPS[k.i][1], own = (name === "off" && k.t > last * 0.15) || name === "on";      // half out of his harness he goes on: there is no stopping there
        if (!me.grounded || rise || me.dead || me.out || (!me.work && !own)) { if (name === "off" && k.t < last * 0.3) { k.t = 0; me.rig = null; } job = null; return; }
        if (job.there) { job.down = k.i > 0 && name !== "on"; if (!job.down || knelt > 0.8) k.t += dt; if (k.t >= last) { k.t = 0; k.i++; if (k.i === 1) job.there = false; if (k.i >= Pack.STEPS.length) { me.spent = job = me.rig = null; me.pack = "shut"; return; } } }
      } else if (me.work && !job && byIt() && c.age > 2.6 && me.grounded && !rise && !me.dead && !me.out && !wind) { if (!c.packed) { c.packed = layOut(c); if (me.byhand) { const k = c.packed, d = [c.mid[0] - k.at[0], c.mid[2] - k.at[2]]; k.work = PW.make(k, [Math.cos(k.yaw) * d[0] + Math.sin(k.yaw) * d[1], Math.sin(k.yaw) * d[0] - Math.cos(k.yaw) * d[1]], (what) => { (me.heard ||= []).push(what); }, rig.kit !== "sky" ? "base" : c.reserve ? "reserve" : "main"); } } job = { what: "pack", there: false, down: false, waits: 0 }; }
      if (!k) return; const u = k.t / Pack.STEPS[k.i][1], w = Pack.layout(Pack.STEPS[k.i][0], u), [x, y, z] = c.p; me.pack = w.shut >= 1 ? "shut" : "open"; const own_ = k.work && k.i === 1 ? k.work : null; if (own_) me.pack = "open";
      c.packing = own_ ? [[k.at[0] - x, k.at[1] - y, k.at[2] - z, k.yaw], ...own_.shape()] : [[k.at[0] - x, k.at[1] - y, k.at[2] - z, k.yaw], [w.flake, w.left, w.right, w.press], [w.stow, w.into, w.shut, w.rig], [...w.pilot, w.bunch]]; c.lie = [c.lie[0], c.lie[1], ...k.slope];
      // the container: on his back, on its way to the ground or back, or lying there with the side that opens up and its top to the canopy
      const put_ = own_?.rigAt(), at = on_(k, put_ ? [put_[0], put_[1], 0.04 + put_[2]] : k.work && k.i === 0 ? [0.55 * Pack.part(u, 0.5, 0.95), w.rig, 0.04] : [0, w.rig, 0.04]), rest = [0, 0.08, 1.22], q = qmul(about(2, Math.PI - k.yaw), about(0, Math.PI / 2)), o = me.origin, lies = { Q: q, X: into(at.map((v, i) => v - o[i])).map((v, i) => v - turn(q, rest)[i]) }, name = Pack.STEPS[k.i][0], back = name === "off" ? 1 - Pack.part(u, 0.32, 0.92) : name === "on" ? Pack.part(u, 0.40, 0.78) : 0;
      if (k.i === 0 && u < 0.32 || name === "on" && back >= 1) { me.rig = null; return; } const ground = [k.slope[0], k.slope[1], k.at[1] - o[1] + k.slope[0] * (o[0] - k.at[0]) + k.slope[1] * (o[2] - k.at[2]), 1];
      if (back > 0 && stood) { const b = guy.id.spine_03, bq = stood.Q[b], mid = turn(bq, rest.map((v, i) => v - guy.head[b][i])).map((v, i) => v + stood.H[b][i]), end = turn(lies.Q, rest).map((v, i) => v + lies.X[i]), Q = Guy.slerp(lies.Q, bq, back), side = Math.sin(Math.PI * back), aside = turn(facing(), [-0.38 * side, 0, 0.16 * side]), now = end.map((v, i) => mix(v, mid[i], back) + aside[i]); me.rig = { Q, X: now.map((v, i) => v - turn(Q, rest)[i]), on: ground, mid: now }; }      // round his right side, by its shoulder straps
      else me.rig = { ...lies, on: ground, mid: turn(lies.Q, rest).map((v, i) => v + lies.X[i]) };
      if (own_ && me.rig) { me.rig.flaps = own_.flaps(); me.rig.pouched = own_.pouched(); if (me.draws !== false) me.rig.props = PW.bytes(own_.mesh(), o, k.yaw); }
    }
    /** Which way he walks to get to where he works; and once there, he turns to it. */
    function goesTo(dt) {
      { const k = me.spent.packed, W = k.work && k.i === 1 ? k.work : null; if (W) {      // to the next place, on his feet: up off his knees, there, turned to it, and only then down again
        const st = W.stand(W.local(me.p)), to = W.map([...st.at, 0]), d = [to[0] - me.p[0], to[2] - me.p[2]], l = Math.hypot(...d), off = A.wrap(st.yaw - me.yaw), key = st.at.map((v) => v.toFixed(1)).join(); if (job.key !== key) { job.key = key; job.waits = 0; } job.waits += dt; job.goes = job.waits < 9 && l > (job.goes ? 0.08 : 0.20); W.went = false;
        if (job.goes) { job.there = job.down = false; return knelt > 0.15 ? [0, 0] : d.map((v) => v / l * Math.min(WALK * 1.1, 0.35 + l * 1.9)); } if (st.passing) return [0, 0]; if (Math.abs(off) > 0.30) { job.there = job.down = false; return knelt > 0.15 ? [0, 0] : flat(st.yaw, 0.07); }
        job.there = true; me.yaw = A.wrap(me.yaw + off * (1 - Math.exp(-dt * 5))); const s = Math.min(1, 0.35 * dt / (l || 1)); if (l > 0.01 && knelt < 0.1) { me.p[0] += d[0] * s; me.p[2] += d[1] * s; } return [0, 0]; } }
      const k = me.spent.packed, name = Pack.STEPS[k.i][0], u = k.t / Pack.STEPS[k.i][1], [x, z] = spot(k, 0, Pack.root(name, u)), d = [x - me.p[0], z - me.p[2]], l = Math.hypot(...d), off = A.wrap(k.yaw - me.yaw), soft = 1 - Math.exp(-dt * 5);
      if (!job.there) { job.waits += dt; if (l > 0.22 && job.waits < 6) return d.map((v) => v / l * Math.min(WALK, 0.3 + l * 1.6)); if (Math.abs(off) > 0.25 && job.waits < 7.5) return flat(k.yaw, 0.07); job.there = true; }
      me.yaw = A.wrap(me.yaw + off * soft); const s = Math.min(1, 0.6 * dt / (l || 1)); if (l > 0.005 && l < 1.2) { me.p[0] += d[0] * s; me.p[2] += d[1] * s; } return [0, 0];
    }
    /** A fist to a place on the map, over a moment and never in a jump, with the elbow toward `pole`; and not so close to his own shoulder that the arm would have to fold flat. */
    const fists = { at: {}, pole: {}, when: -9 }; function puts(s, e, to, pole, w, dt) {
      const f = facing(), o = me.origin, own = turn(Guy.conj(f), into(to.map((v, i) => v - o[i]))), fresh = me.clock - fists.when > 0.2 && !fists.at[e], k = 1 - Math.exp(-dt * 16); if (fresh || !fists.at[e]) { fists.at[e] = turn(Guy.conj(f), guy.grip(s, e)); fists.pole[e] = [...pole]; }
      const gap = Math.hypot(...own.map((v, i) => v - fists.at[e][i])) || 1, go = Math.min(k, 3.2 * dt / gap); fists.at[e] = fists.at[e].map((v, i) => mix(v, own[i], go));      // no faster than a hand goes
      fists.pole[e] = fists.pole[e].map((v, i) => mix(v, pole[i], k)); fists.when = me.clock; let goal = turn(f, fists.at[e]); const a = s.H[guy.id["upperarm" + e]], d = goal.map((v, i) => v - a[i]), l = Math.hypot(...d) || 1; if (l < 0.3) goal = a.map((v, i) => v + d[i] / l * 0.3);
      const now = guy.grip(s, e); const elbow = s.H[guy.id["lowerarm" + e]], own_ = elbow.map((v, i) => v - (a[i] + s.H[guy.id["hand" + e]][i]) / 2), long = Math.hypot(...own_) || 1, k_ = Guy.ease(clamp(w * 1.6, 0, 1)); guy.arm(s, e, now.map((v, i) => mix(v, goal[i], w)), turn(f, fists.pole[e]).map((v, i) => mix(own_[i] / long, v, k_))); hinged(s, e, Math.min(1, w * 3));
    }
    /** On his knees at it. He leans as far as his hands need, and no further; his shins are on the ground by whatever of him is lowest. */
    let lean = 0.1, hips = 0, knelt = 0; function kneels(dt) {
      const c = me.spent, k = c.packed, name = Pack.STEPS[k.i][0], u = k.t / Pack.STEPS[k.i][1], w = k.work && k.i === 1 ? k.work.fists || Pack.hands(name, u) : Pack.hands(name, u), soft = (r) => 1 - Math.exp(-dt * r), at_it = job?.what === "pack", down = at_it && job.down; if (knelt < 0.01) lean = 0.05; knelt = clamp(knelt + (down ? dt : -dt) / 0.95, 0, 1); const one = Guy.ease(clamp(knelt * 1.45, 0, 1)), two = Guy.ease(clamp(knelt * 1.45 - 0.45, 0, 1)); time += dt; going = false; me.speed = 0; hold += ((at_it ? 1 : 0) - hold) * soft(6);      // down on his left knee first and then the right, and up again the other way
      seen = mix(me.p[1], seen, Math.exp(-dt * 11)); me.origin = [me.p[0], seen, me.p[2]]; wind = tuck = legs = 0;
      hips = mix(hips, name === "pilot" || name === "close" ? 0.35 : name === "press" ? 0 : 0.12, soft(3)); const goal = { _r: into(on_(k, w.r).map((v, i) => v - me.origin[i])), _l: into(on_(k, w.l).map((v, i) => v - me.origin[i])) }, press = name === "press" ? 0.03 * Math.sin(u * 12 * Math.PI) : 0, rest = guy.going(guy.gait(0), 0, time);
      const make = (L) => { const p = L * 0.42, bend_ = (b) => { const t = (-0.12 - hips * 0.9) * b - 0.75 * Math.sin(Math.PI * b); return { t, c: (Math.PI / 2 + 0.06 + hips * 0.9) * b + 0.95 * Math.sin(Math.PI * b), f: 0.62 * b * b - 0.42 * Math.sin(Math.PI * b) }; }, A_ = bend_(one), B_ = bend_(two), side = turn(facing(), [1, 0, 0]), turned = clamp((goal._r[2] - goal._l[2]) * 0.4, -0.12, 0.12) + 0.75 * clamp((goal._r[0] + goal._l[0]) * side[0] + (goal._r[1] + goal._l[1]) * side[1], -0.8, 0.8) * 0.5; return guy.bent(rest, { pelvis: [p, 0, 0], thigh_l: [A_.t - p, 0.05 * one, 0], thigh_r: [B_.t - p, -0.05 * two, 0], calf_l: [A_.c, 0, 0], calf_r: [B_.c, 0, 0], foot_l: [A_.f, 0, 0], foot_r: [B_.f, 0, 0], spine_02: [L * 0.22, 0, turned], spine_03: [L * 0.14, 0, turned], spine_01: [L * 0.22 + press, turned * 0.5, turned * 0.4], neck_01: [-L * 0.10 + 0.05 * one, 0, 0], head: [-L * 0.12 + 0.08 * one, 0, 0] }); };
      const ground = (s) => { let least = 9; s.H.forEach((h, i) => { if (i) least = Math.min(least, h[2] - (i === guy.id.ball_l || i === guy.id.ball_r ? 0.032 : i === guy.id.foot_l || i === guy.id.foot_r ? 0.075 : 0.06)); }); return guy.move(s, [0, 0, -least]); }, far = (L) => { const s = ground(guy.solve(make(L), facing())); return Math.max(...["_l", "_r"].map((e) => Math.hypot(...s.H[guy.id["upperarm" + e]].map((v, i) => v - goal[e][i])))); };
      let lo = 0.1, hi = 1.5; if (far(lo) > 0.60) { for (let i = 0; i < 5; i++) { const m = (lo + hi) / 2; if (far(m) > 0.60) lo = m; else hi = m; } } else hi = lo; if (!down) hi = name === "on" && at_it ? 0.9 : 0.05; lean = mix(lean, hi * (name === "on" && at_it ? 1 : Math.min(1, knelt * 1.3)), soft(6)); if (name === "on" && at_it) bow = 1; else bow = 0; me.reach = 0;
      show(dt, "pack", make(lean), 0.35, facing(), () => {}, (s) => { ground(s); for (const [e, m] of [["_l", 1], ["_r", -1]]) { puts(s, e, on_(k, e === "_r" ? w.r : w.l), [m * 0.8, 0.35, 0.25], hold, dt); me.reach = Math.max(me.reach, Math.hypot(...guy.grip(s, e).map((v, i) => v - goal[e][i]))); } feet.free(s, me.origin, me.yaw); });
    }
    /* Up off the ground the way a person gets up. A row is a moment: seconds; how far over his back is; how far he leans to his right, and is turned that way;
       his front leg and then his back one: thigh forward, thigh out, thigh rolled so that the shin comes in under him, knee, heel up (all nothing standing straight); how much each hand is on the ground, front leg's side first;
       and where that is from under his shoulder, out and behind. Written for the left foot forward, and turned about for the other. */
    const KNEEL = [0.2, 0, 0, 1.77, 0.62], FOURS = [0.62, 0.05, 0, 2.19, 0.62], UPS = {
      front: [[0, 1.2, 0, 0, ...FOURS, ...FOURS, 1, 1, 0.05, -0.06], [0.8, 1.4, 0, 0, ...FOURS, ...FOURS, 1, 1, 0.05, -0.1], [1.25, 1.25, 0.16, -0.1, 1.95, 0.12, 0, 2.2, 0.2, ...KNEEL, 0.5, 1, 0.05, -0.04], [1.58, 0.95, 0.1, 0, 1.55, 0, 0, 1.55, 0, ...KNEEL, 0, 0.7, 0, 0], [1.92, 0.62, 0, 0, 0.85, 0, 0, 0.95, 0.1, 0.15, 0, 0, 0.95, 0.45, 0, 0, 0, 0], [2.35]],
      // onto one hip and that hand, the leg on that side folded under him; over onto its knee; and up off the other foot
      back: [[0, -0.1, 0.5, 0.24, 1.8, 0.1, 0, 0.5, 0.05, 1.6, 0.6, -0.9, 0.7, 0.5, 0, 0.6, 0.12, 0.2], [0.35, 0.05, 0.5, 0.24, 1.95, 0.12, -0.1, 0.95, 0.05, 1.55, 0.9, -1.2, 1.1, 0.6, 0, 1, 0.12, 0.2], [0.8, 0.21, 0.5, 0.24, 2.01, 0.12, -0.12, 1.6, 0.05, 1.63, 1.06, -1.2, 2.34, 0.7, 0, 1, 0.1, 0.18], [1.25, 1.0, 0.35, 0.1, 1.9, 0.1, 0, 1.95, 0.05, 0.75, 0.45, -0.4, 2.1, 0.62, 0, 1, 0.08, 0.02], [1.6, 0.95, 0.08, 0, 1.5, 0, 0, 1.5, 0, ...KNEEL, 0, 0.4, 0, 0], [1.95, 0.6, 0, 0, 0.85, 0, 0, 0.95, 0.1, 0.15, 0, 0, 0.95, 0.45, 0, 0, 0, 0], [2.4]],
      feet: [[0, 0.8, 0, 0, 1.5, 0.08, 0, 1.75, 0.25, 1.5, 0.08, 0, 1.75, 0.25, 0, 0, 0, 0], [0.22, 0.85, 0, 0, 1.4, 0.08, 0, 1.65, 0.25, 1.4, 0.08, 0, 1.65, 0.25, 0, 0, 0, 0], [0.95]] }, PLANTS = { front: 1.58, back: 1.6, feet: 0 }, GOES_ON = { front: 0.45, back: 0.44, feet: 0 }, FADES = { front: 0.85, back: 0.7, feet: 0.4 };      // when his front foot is down for good; how far in front of where he lay that is; and how long the pose he lay in takes to go
    const RESTS_ON = Object.entries(guy.id).reduce((o, [k, i]) => { o[i] = /^(pelvis|spine|neck|head)/.test(k) ? 1 : /^(thigh|calf|foot|ball)/.test(k) ? 2 : 0; return o; }, []);      // not his arms: they are put where they go after the rest of him
    const HIP = 0.95, norm = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
    const LEADS = Object.fromEntries(["_l", "_r"].map((e) => [e, new Set(["thigh", "calf", "foot", "ball"].map((k) => guy.id[k + e]))]));
    function gathers(dt) {
      time += dt; const t = rise.t, K = UPS[rise.how], i = Math.max(1, K.findIndex((k) => k[0] >= t)), a = K[i - 1], b = K[i], u = Guy.ease(clamp((t - a[0]) / (b[0] - a[0]), 0, 1)), [, x, roll, twist, f1, o1, r1, k1, h1, f2, o2, r2, k2, h2, g1, g2, hx, hy] = a.map((v, n) => mix(v, b[n] || 0, u)), m = rise.m, F = m > 0 ? "_l" : "_r", O = m > 0 ? "_r" : "_l", root = x * 0.42, rest = guy.going(guy.gait(0), 0, time);
      const z_ = (v) => about(2, v), leg = (e, s_, f, o, r, k, h) => { const i = guy.id["thigh" + e]; p.q[i] = qmul(qmul(qmul(z_(o * s_), about(0, -root - f)), z_(r * s_)), rest.q[i]); return { ["calf" + e]: [k, 0, 0], ["foot" + e]: [mix(f - k, h, Guy.ease(clamp((h - 0.25) / 0.3, 0, 1))), 0, 0] }; };      // h: a little, how far the heel is up off a flat foot; a lot, how far the toes point back behind a knee that is down
      let p = guy.bent(rest, { pelvis: [root, -roll * 0.35 * m, -twist * 0.3 * m], spine_01: [x * 0.22, -roll * 0.25 * m, -twist * 0.3 * m], spine_02: [x * 0.22, -roll * 0.25 * m, -twist * 0.3 * m], spine_03: [x * 0.12, 0, 0], neck_01: [-x * 0.2, roll * 0.25 * m, twist * 0.4 * m], head: [-x * 0.2, roll * 0.2 * m, twist * 0.3 * m] });
      const lower = { ...leg(F, m, f1, o1, r1, k1, h1), ...leg(O, -m, f2, o2, r2, k2, h2) };  p = guy.bent(p, lower);
      const ahead = t < PLANTS[rise.how] ? GOES_ON[rise.how] : 0.45 * Math.sin(f1) - 0.43 * Math.sin(k1 - f1); p.t = [p.t[0], p.t[1] + ahead, p.t[2]];      // he comes up over the foot he has put down, which stays where it is
      seen = me.p[1]; me.origin = [...me.p]; wind = tuck = legs = kneel = bow = 0; going = false; me.speed = 0;
      show(dt, "up", p, FADES[rise.how] / rise.pace, facing(), () => {}, (s) => {
        let all = 9, trunk = 9; const back = rise.how === "back", plant = PLANTS[rise.how], toes = (f) => 0.032 + 0.055 * clamp(f / 0.35, 0, 1), t1 = toes(m > 0 ? h1 : h2), t2 = toes(m > 0 ? h2 : h1), id = guy.id; s.H.forEach((h, j) => { if (!j || !RESTS_ON[j]) return; const leg_ = RESTS_ON[j] > 1; if (leg_ && plant && LEADS[F].has(j)) return; const z = h[2] - (j === id.ball_l ? t1 : j === id.ball_r ? t2 : j === id.foot_l || j === id.foot_r ? 0.075 : j === id.pelvis ? 0.13 : leg_ ? 0.06 : 0.1); all = Math.min(all, z); if (!leg_) trunk = Math.min(trunk, z); });
        const sits = back ? 1 - Guy.ease(clamp((t - 0.78) / 0.25, 0, 1)) : 0, on = plant ? Guy.ease(clamp((t - plant + 0.2) / 0.2, 0, 1)) : 0, lead = s.H[id["foot" + F]][2] - 0.08; guy.move(s, [0, 0, -mix(mix(all, trunk, sits), lead, on)]);      // sitting, it is the seat of him that is on the ground, and rising, the foot he has put down; a leg that would go into it bends
        for (const e of ["_l", "_r"]) { const f = s.H[id["foot" + e]], ball = s.H[id["ball" + e]], toe = e === "_l" ? t1 : t2, up = Math.max(0, 0.075 - f[2], toe - ball[2]), down = e === F && back ? Math.max(0, f[2] - 0.08) * Guy.ease(clamp(t / 0.4, 0, 1)) : 0; if (up > 0.001 || down > 0.001) { const to = [f[0], f[1], f[2] + (up > 0.001 ? up : -down)], c = id["calf" + e], was = Guy.conj(s.Q[c]); guy.leg(s, e, to); if (e === O && back) guy.leg(s, e, to, qmul(s.Q[c], was)); } }      // the folded one's foot goes with its shin, or his ankle would do the turning
        for (const e of ["_l", "_r"]) { const i = guy.id["thigh" + e], c = guy.id["calf" + e], w = norm(s.H[c].map((v, k) => v - s.H[i][k])), own = norm(guy.head[c].map((v, k) => v - guy.head[i][k])), q = qmul(Guy.conj(s.Q[guy.id.pelvis]), s.Q[i]), half = 2 * Math.atan2(q[0] * own[0] + q[1] * own[1] + q[2] * own[2], q[3]), tw = Math.atan2(Math.sin(half), Math.cos(half)), over = tw - clamp(tw, -HIP, HIP); if (over) guy.swing(s, i, [...w.map((v) => v * Math.sin(-over / 2)), Math.cos(over / 2)]); }      // and lifting that foot clear, a hip turns no further than one does
        for (const [e, n, hand] of [[F, m, g1], [O, -m, g2]]) if (hand > 0.01) { const h = s.H[guy.id["upperarm" + e]], to = turn(facing(), [n * hx, hy, 0]), X = me.origin[0] - h[0] - to[0], Z = me.origin[2] + h[1] + to[1], g = floor(X, Z, me.origin[1] + 0.4, me.origin[1] - 0.5); puts(s, e, [X, (g ?? me.origin[1]) + 0.045 + 0.14 * Math.sin(Math.PI * clamp(t / 0.55, 0, 1)), Z], back ? [n * 0.3, 0.95, 0.1] : [n * 0.7, 0.6, 0.2], hand * Guy.ease(clamp(t / 0.45, 0, 1)), dt); }
        feet.free(s, me.origin, me.yaw); });
      rise.t += dt * rise.pace; if (rise.t >= K.at(-1)[0]) rise = null;
    }
    const reeled = () => job?.what === "reel" ? clamp(job.t / REELS, 0, 1) : 0, stoops = () => { const u = reeled(), own_ = job?.what === "pack" && me.spent?.packed?.work; if (own_ && me.spent.packed.i === 1) return job.there || own_.stand(own_.local(me.p)).bow > 0.9 ? own_.stand(own_.local(me.p)).bow : 0; if (job?.what === "pack" && job.there && !job.down) { const k = me.spent.packed, v = k.t / Pack.STEPS[k.i][1]; return k.i === 0 ? Pack.part(v, 0.36, 0.72) : 1 - Pack.part(v, 0.44, 0.7); } if (job?.what === "tie") return Math.sin(Math.PI * clamp(job.t / E.TIES, 0, 1)) ** 0.6; return u ? 0.8 * Guy.ease(clamp((u - 0.5) / 0.22, 0, 1)) * (1 - Guy.ease(clamp((u - 0.84) / 0.16, 0, 1))) : 0; };
    /** Once a frame, before he moves. */
    function works(dt) {
      packs(dt); if (job?.what === "pack") return;
      { const g = me.slung?.hands?.grip, k = 1 - Math.exp(-dt * (g ? 18 : 12)); grasp += ((g ? g[0] : holding() || reeled() > 0.05 ? 1 : 0) - grasp) * k; graspl += ((g ? g[1] : 0) - graspl) * k; }      // his fist, wherever he is: it opens again once he has thrown it
      if (job && (!me.grounded || rise || me.dead || me.out)) { if (trailing() && job.what !== "reel") me.spent.hand = 1; job = null; }
      if (job?.what === "undo") { job.t += dt; if (job.t >= UNDONE) lets(); if (job.t >= UNDO) job = null; return; }
      if (job?.what === "tie") { job.t += dt; if (job.t >= E.TIES || !me.line) job = null; return; }
      if (!job) return; if (job.what === "reel") { const d = toIt(), off = Math.abs(A.wrap(Math.atan2(d[0], -d[1]) - me.yaw)); job.waits = (job.waits || 0) + dt; if (job.t > 0 || Math.hypot(...d) < 0.3 || off < 0.35 || job.waits > 1.5) job.t += dt; if (job.t >= REELS) { me.spent.hand = 1; job = null; } return; }
      job.t += dt; if (job.what === "take") { if (job.t > TAKEN * 0.45 && !trailing()) { me.spent = Object.assign(trail({ way: Object.keys(me.ready)[0] }), { hand: 1 }); me.spent.fault.much = 1; } if (job.t >= TAKEN) job = null; }
      else if (job.t >= STOWS) { me.spent = job = null; }
    }
    /** His arms, while he has it or is about it. s: how he stands. */
    function carries(s, dt) {
      const busy = job?.what, soft = (r) => 1 - Math.exp(-dt * r), put = busy === "stow" ? Guy.ease(clamp(job.t / (STOWS * 0.6), 0, 1)) : busy === "take" ? 1 - Guy.ease(clamp((job.t / TAKEN - 0.45) / 0.55, 0, 1)) : 0, u = reeled();
      if (me.slung) { hold = 0; if (me.slung.hands) for (const [e, i] of [["_r", 0], ["_l", 1]]) { const h = me.slung.hands; if (h.sure[i] > 0.01) puts(s, e, mapped(s, h.at[i]), h.pole[i], h.sure[i], dt); else delete fists.at[e]; } return; }
      if (busy !== "pack" && busy !== "tie") fists.at = {}; const own_ = busy === "pack" && me.spent.packed.i === 1 ? me.spent.packed.work : null; hold += ((own_ ? (own_.free || !own_.fists ? 0 : 1) : busy === "pack" ? (job.there ? 1 : 0) : busy === "reel" ? (job.t > 0 ? 1 : 0) : busy || holding() ? 1 : 0) - hold) * soft(busy === "take" || !holding() ? 13 : 9); if (hold < 0.01) return;
      const r = guy.rings(s), f = facing(), at = (v) => { const d = turn(f, v); return r.map((x, i) => x + d[i]); }, reach = (side, v, pole, w) => { const now = guy.grip(s, side), to = at(v); guy.arm(s, side, now.map((x, i) => mix(x, to[i], w)), turn(f, pole)); hinged(s, side, w); };
      if (own_) { if (own_.fists) for (const [e, m] of [["_r", -1], ["_l", 1]]) puts(s, e, on_(me.spent.packed, own_.fists[e[1]]), [m * 0.8, 0.35, -0.45], hold, dt); return; }
      if (busy === "pack") {      // out of his harness, or back into it: his hands go to the shoulder straps, and then with them
        const v = me.spent.packed.t / Pack.STEPS[me.spent.packed.i][1], off = me.spent.packed.i === 0, up = [0.14, -0.21, 0.0]; for (const [e, m] of [["_r", -1], ["_l", 1]]) { let to = r.map((x, i) => x + turn(f, [m * up[0], up[1], up[2]])[i]), w = hold; if (me.rig) { const at_ = turn(me.rig.Q, [m * 0.13, -0.14, 1.24]).map((x, i) => x + me.rig.X[i]); to = at_; }
          if (!off) w *= 1 - Pack.part(v, 0.8, 1); puts(s, e, out(to).map((x, i) => x + me.origin[i]), [m * 0.9, 0.3, -0.5], w, dt); } return;
      }
      if (busy === "tie") { const w = hold * Math.sin(Math.PI * clamp(job.t / E.TIES, 0, 1)) ** 0.5, l = me.line.at, q = Math.sin(job.t * 9) * 0.05; for (const [e, m] of [["_r", -1], ["_l", 1]]) puts(s, e, [l[0] - m * Math.cos(me.yaw) * (0.07 + q * m), l[1] + 0.12, l[2] - m * Math.sin(me.yaw) * (0.07 + q * m)], [m * 0.8, 0.35, -0.45], w, dt); return; }      // down at the rock with it
      if (busy === "undo") {      // both hands up to the risers at his shoulders, a tug outward, and down
        const t = job.t, up = Guy.ease(clamp(t / 0.38, 0, 1)), off = Guy.ease(clamp((t - UNDONE + 0.1) / 0.24, 0, 1)), w = 1 - Guy.ease(clamp((t - 0.85) / 0.3, 0, 1)); for (const [e, m] of [["_r", -1], ["_l", 1]]) reach(e, [m * mix(0.15, 0.30, off), mix(mix(-0.30, -0.15, up), -0.27, off), mix(mix(-0.25, 0.05, up), -0.10, off)], [m * 0.8, 0.35, -0.6], Math.min(hold, w)); grasp = Math.max(grasp, up * w); return;
      }
      if (busy === "reel") {      // hand over hand: one goes out along the line as the other comes back to his waist; then down for it, and up
        const q = Math.min(1, u / 0.62) * 3 * Math.PI, low = stoops(), out_ = (k) => 0.5 + 0.5 * Math.cos(q + k), a = out_(0), b = out_(Math.PI), v = (m, k) => [m * (0.10 + 0.08 * (1 - k)), -0.24 - 0.30 * k, -0.34 + 0.10 * k], end = Guy.ease(clamp((u - 0.5) / 0.2, 0, 1)), up = Guy.ease(clamp((u - 0.84) / 0.16, 0, 1));
        const R = v(-1, a).map((x, i) => mix(mix(x, [-0.08, -0.42, -0.62][i], end), CARRY[i], up)); reach("_r", R, [-0.5, 0.6, -0.4], hold); reach("_l", v(1, b), [0.5, 0.6, -0.4], hold * (1 - end)); return;
      }
      const bob = moving() * 0.05 * Math.sin(stride * 4 * Math.PI), way = [0, 1, 2].map((i) => mix(CARRY[i] + (i === 2 ? bob * 0.5 : i === 1 ? bob : 0), POUCH[i], put)); way[0] -= 0.13 * Math.sin(Math.PI * put); reach("_r", way, [-0.6, 0.7, -0.3], hold);      // round his side, not through it
    }
    const moving = () => clamp(me.speed / 2, 0, 1);
    /** An elbow is a hinge: his upper arm turns about its own length until it bends the way the hinge goes, or he looks as if it had come out (limits.js, "elbow sideways"). */
    const cross_ = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], unit_ = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); };
    function hinged(s, side, w) {
      const [a, b, c] = ["upperarm", "lowerarm", "hand"].map((n) => guy.id[n + side]), pins = (P) => cross_(unit_(P[b].map((v, i) => v - P[a][i])), unit_(P[c].map((v, i) => v - P[b][i]))), now = pins(s.H), l = Math.hypot(...now); if (l < 0.05) return;
      s.Q[a] = qmul(Guy.slerp([0, 0, 0, 1], Guy.between(turn(s.Q[a], unit_(pins(guy.head))), unit_(now)), Math.min(1, w * 20) * Math.min(1, l * 3)), s.Q[a]);
    }
    /** In the air and under his canopy: his arms are only aimed there, by Blender or guy.arm, and not rolled, so they were wrung 40 to 70 degrees (Ric, 2026-12-31: "fix the elbows too"). As hinged(), but no faster than a shoulder rolls:
        as an arm passes through straight, the way its elbow bends changes ends at once, and his sleeve span. wrung: how far each is rolled from the pose. */
    const wrung = { _l: 0, _r: 0 }, ROLLS_AT = 14, BENDS = Object.fromEntries(["_l", "_r"].map((sd) => [sd, armOf({ H: guy.head }, sd).hinge]));      // BENDS: from his rest pose. HINGE is from the fall, which was one of the wrung ones
    function elbow(s, sd, dt) {
      const { a, u, f, hinge } = armOf(s, sd), bent = Guy.ease(clamp((Math.acos(clamp(dot3(u, f), -1, 1)) - 0.05) / 0.3, 0, 1)), to = round3(unit3(less(turn(s.Q[a], BENDS[sd]), u)), unit3(less(hinge, u)), u) * bent, go = Math.atan2(Math.sin(to - wrung[sd]), Math.cos(to - wrung[sd]));
      wrung[sd] += clamp(go * (1 - Math.exp(-dt * 40)), -ROLLS_AT * dt, ROLLS_AT * dt); s.Q[a] = qmul(about3(u, wrung[sd]), s.Q[a]);
    }
    const elbows = (dt) => (s) => { elbow(s, "_l", dt); elbow(s, "_r", dt); };
    /** Where it is when it is his hands that move it, and not the air: in from where it lay, up into his hand, and with his hand. Nothing when it is loose. */
    function kept(c, s) {
      const hand = out(guy.grip(s, "_r")).map((x, i) => x + me.origin[i]); if (c.hand) return { p: hand, bunch: 1, via: 1, nose: [0, -1, 0] }; if (job?.what !== "reel") return null;
      const u = reeled(), q = Math.min(1, u / 0.62) * 3, k = Math.min(3, Math.floor(q)), in_ = Math.min(1, (k + Guy.ease(q - k)) / 3), lift = Guy.ease(clamp((u - 0.66) / 0.2, 0, 1)), spot = [me.p[0] + Math.sin(me.yaw) * 0.55, 0, me.p[2] - Math.cos(me.yaw) * 0.55], g = [0, 1, 2].map((i) => mix(job.from[i], spot[i], in_)); g[1] = (floor(g[0], g[2], me.p[1] + 1.5, me.p[1] - 3) ?? me.p[1]) + 0.12;
      const d = [g[0] - hand[0], 0, g[2] - hand[2]], l = Math.hypot(...d) || 1; return { p: g.map((x, i) => mix(x, hand[i], lift)), bunch: lift, via: Guy.ease(clamp(job.t / 0.3, 0, 1)), nose: d.map((x, i) => mix(x / l, [0, -1, 0][i], lift)), low: lift < 0.05 };
    }
    /** Once a frame while it trails: where it has got to, and whether it has the pin out. */
    function trailed(dt) {
      if (holding() && me.doing === "fall" && rag.hits) { me.spent.hand = 0; towed.weak.v = [...me.v]; }
      const by_ = kept(me.spent, stood); if (by_) { const c = me.spent; c.q = facing(); tows(c, stood, dt, -1e9, by_); c.ground = Math.min(by_.p[1] - 0.12, me.p[1]); c.lies = by_.low ? 0.01 : 0; c.fly = [0, 0, 1, me.speed]; return; }
      const c = me.spent, o = towed.weak, d = me.doing, q = c.towed ? o.p : me.p, under = floor(q[0], q[2], q[1] + 1, q[1] - 4) ?? (depth(q[0], q[1] + 1, q[2]) > 0 ? q[1] + 1 : -1e9);
      c.q = facing(); tows(c, stood, dt, under + 0.12); c.ground = Math.min(under, me.flying ? -1e9 : me.p[1]); c.lies = me.grounded ? 0.01 : 0; c.fly = [0, 0, 1, me.speed];      // lies: only enough for land.js to keep the line out of the ground
      if (me.grounded || me.dead || me.out || o.tight < 0.5 || !pulls() || (d !== "air" && inRock())) return;
      comes(c);
    }
    /** The pin is out, and not by his hand: it opens from there, however he is. w: what had it out; its fault's `then` is what else is wrong. */
    function comes(w) { const d = me.doing; if (d === "fall") tossed(w); else if (d === "air") toss("feet", w); else if (d === "sky") { if (over.up() < -0.3) style = "back"; else if (onFeet()) style = "feet"; toss(style, w); if (me.doing === "chute" && lay && sky > 0) lying(); } }

    // --- out of the pack and not open: a bag lock, a horseshoe (faults.js)
    /* LOCKED, RAGGED: metres from his rings to the bag, for each. The second is as far as the pilot chute's line lets it go, from the pouch. STREAMS: newtons for each (m/s)2 that the air drags it by, and what it weighs: under a good reserve there is too little wind to hold it up, and it hangs below him. SPILT: how much of a horseshoe's cloth is still in the bag.
       PULLS: seconds from the rings letting go to the reserve's pin coming out, on the line: judged. OFF_IT: how often the main, cut away, takes the pilot chute out of the pouch with it; WORKS: how often it works out later, each second, while he falls. Both judged */
    const LOCKED = 3.95, RAGGED = 2.15, STREAMS = { baglock: 0.19, horseshoe: 0.28 }, WEIGHS = 3.6 * G, SPILT = 0.72, PULLS = 0.12, OFF_IT = 0.5, WORKS = 0.1, BRIDLE_ = 2.9; let bump = 0;
    /** The way it streams from him, on the map, and its frame: turned so that up is that way. */
    function streams(c, kind, dt) {
      const w = windAt().map((x, i) => x - me.v[i]), s = Math.hypot(...w), t = me.clock, k = 1 - Math.exp(-dt * 5), to = w.map((x, i) => x * s * STREAMS[kind] - (i === 1 ? WEIGHS : 0)), l = Math.hypot(...to) || 1, loose = (kind === "horseshoe" ? 0.20 : 0.07) * Math.min(1, s / 30); c.dir ||= s > 3 ? w.map((x) => x / s) : [0, 1, 0];
      const d = c.dir.map((x, i) => x + (to[i] / l + loose * (A.rough(t * 1.7, 50 + i * 7) + 0.5 * Math.sin(t * (7 + i * 2.3))) - x) * k), n = Math.hypot(...d) || 1; c.dir = d.map((x) => x / n); return c.dir;
    }
    const upTo = (c, d) => { c.q ||= facing(); const a = turn(c.q, [0, 0, 1]), b = into(d); return Guy.qmul(Guy.between(a, b), c.q); };
    /** Puts the bag, its cloth and the pilot chute where they are for land.js. far: metres from the rings to the bag; full: how much is still in it; at: where c's rings are on the map; end: where the pilot chute is held, on the map, or nothing and it flies. */
    function bagAt(c, far, full, at, dt, end = null) {
      const own = Guy.conj(c.q), see = (d) => turn(own, into(d)), b = [0, 0.06, far]; c.bag = [...b, -1 - full]; c.heap = full < 1 ? [0, 0, far - 3.9, 1] : null; c.fly = [0, 0, 1, me.speed]; c.p = [...at];
      if (end) { c.pilot = [...see(end.map((x, i) => x - at[i])), 1]; c.nose = [0, 0, 1]; c.towed = false; return; }
      const o = out(turn(c.q, b)).map((x, i) => x + at[i]); c.sewn = b; c.tow ||= A.pilot(2.9); if (!c.towed) { c.tow.start(o, me.v, me.clock); c.towed = true; } c.tow.step(dt, o, -1e9, windAt()); c.pilot = [...see(c.tow.p.map((x, i) => x - at[i])), c.tow.tight]; c.nose = see(c.tow.nose);
    }
    const pouch_ = (s) => { const b = guy.id.pelvis; return out(turn(s.Q[b], [-0.15, 0.17, 0.98].map((x, i) => x - guy.head[b][i])).map((x, i) => x + s.H[b][i])).map((x, i) => x + me.origin[i]); };      // where the pilot chute is kept: bottom of the container, on his right
    /** Once a frame with the main out and not open. Space in a horseshoe reaches back for the pilot chute (X.drag). */
    function stuckOpen(dt) {
      const c = me.chute, f = c.fault, { p, v } = me, lock = f.kind === "baglock", T = guy.times[c.way][1], was = [...v]; c.t += dt; time += dt; f.clock += dt; c.live = true; const k = Guy.ease(f.clock / 0.9), freed = !lock && X.drag(f, dt, me.luck);
      fallBy(dt, mix(55, X.HELD[f.kind], k)); me.jolt = Math.hypot(v[0] - was[0], v[1] - was[1] + G * dt, v[2] - was[2]) / dt / G; me.origin = [...p]; me.speed = Math.hypot(...v); me.high = 99; c.at = lock ? T + 0.02 : T + 0.16;
      const t = me.clock, sway = A.rough, d = streams(c, f.kind, dt); c.q = upTo(c, d); c.spin += (lock ? 0.25 : 0.5) * sway(t * 0.3, 77) * dt;
      // a bag lock has him by the shoulders, half stood up. A horseshoe tugs at his shoulders and his back both, and throws him about
      const tip = (lock ? 0.16 : 0.10) * sway(t * 1.1, 61) - (lock ? 0.65 : 0.35) * k, roll = (lock ? 0.14 : 0.30) * sway(t * 0.9, 62) * k, whole = qmul(about(2, -me.yaw - c.spin), qmul(about(0, tip), about(1, roll))); c.whole = whole; const pose_ = f.tug ? guy.at("open_" + c.way, (0.55 + 0.36 * Math.sin(Math.PI * Math.min(1, f.tug / 1.1))) * guy.FPS, false) : lock ? guy.at("open_" + c.way, (T + 0.12) * guy.FPS, false) : guy.blend(guy.at("open_" + c.way, 1.8 * guy.FPS, false), guy.at("open_" + c.way, (T + 0.05) * guy.FPS, false), 0.5 * k);
      show(dt, f.tug ? "tug" : "stuck", buffet(pose_, me.speed, lock ? 0.9 : 1.3), 0.35, whole, hang, (s) => { elbows(dt)(s); const far = lock ? LOCKED : mix(0.35, RAGGED + 0.25 * sway(t * 2.1, 63), Guy.ease(f.clock / 0.45)); bagAt(c, far, lock ? 1 : mix(1, SPILT, Guy.ease((f.clock - 0.3) / 0.5)), p, dt, lock ? null : pouch_(s)); });
      if (freed) { rig.let_.pouch = false; c.bad = c.live = c.towed = false; c.fault = f.then || null; c.bag = c.heap = c.sewn = null; c.from = c.q; c.t = c.at = T - 0.14; return; }      // the pilot chute is out, and lifts it all straight
      if (inRock() || floor(p[0], p[2], p[1] - 0.2, p[1] - HANGS - 0.05) !== null || meets(p, v, 30, 0.35)) { rig.lost = comesOff(c, true); drop(); }
    }
    /** What is left of one of those once it isn't `me.chute`. on: "risers", still on his shoulders, with the reserve out as well; "pouch", let go of but held by its pilot chute; or nothing, and it is off him. */
    function comesOff(c, on = false) {
      const kind = c.fault.kind, by = on ? "risers" : kind === "horseshoe" && me.luck() >= OFF_IT ? "pouch" : null, free = !by; if (free) rig.let_.pouch = false;
      return { way: c.way, fault: kind === "horseshoe" && free ? null : c.fault, kind, t: c.t, at: c.at, p: [...c.p], v: [...me.v], q: c.q, q0: c.q, dir: c.dir, fly: [...c.fly], foot: c.foot, pin: c.pin, pilot: c.pilot, nose: c.nose, bag: c.bag, heap: c.heap, sewn: [0, 0.06, c.bag[2]], towed: false, age: 0, gone: 0, lies: 0, ground: -1e9, out: true, locked: true, spin: (me.luck() - 0.5) * 1.2, on: by };
    }
    /** C with the reserve out: the main leaves his shoulders. */
    function loosed() {
      const c = rig.lost, r = me.chute, off = comesOff(c); off.v = [...me.v]; rig.lost = off; if (!r?.snag) { off.snag = null; return; }
      if (!off.on && (r.snag.left = Cut.parts(r.snag, 0.25, me.spun || 0)).how === "clear") { burnt(r, r.snag.left.heat, r.snag.side); r.snag = null; } else { r.snag.cut = true; off.snag = r; }
    }
    /** One that is still on him goes where he goes. Held by its pilot chute it hangs the other way up: the bag is at the near end, and his end of its lines flies loose beyond. */
    function hangsOn(c, dt) {
      c.age = 0; if (c.snag && (me.chute !== c.snag || !c.snag.snag)) c.snag = null; const down = me.grounded || me.doing === "fall" && rag.hits || me.dead, s = stood;
      if (down) { const y = floor(me.p[0], me.p[2], me.p[1] + 0.5, me.p[1] - 3) ?? me.p[1]; c.on = null; c.yaw = me.yaw; c.aside = 1; c.q0 = c.q; c.ground = y; c.lies = 0.01; c.p = [me.p[0], y + 0.12, me.p[2]]; rig.let_.pouch = false; return; }
      const lock = c.kind === "baglock", d = streams(c, c.kind, dt), full = -1 - c.bag[3]; if (c.on === "risers") { c.q = upTo(c, d); bagAt(c, c.bag[2], full, me.p, dt, lock || !s ? null : pouch_(s)); return; }
      const at = s ? pouch_(s) : me.p, far = 2.5; c.q = upTo(c, d.map((x) => -x)); bagAt(c, far, full, at.map((x, i) => x + d[i] * (BRIDLE_ + far)), dt, at); if (me.speed > 20 && me.luck() < WORKS * dt) { c.on = null; c.fault = null; c.v = [...me.v]; c.q0 = c.q; rig.let_.pouch = false; }
    }
    /** Leaving the plane he may rub his container on the door and knock the pin out (USPA): the main then comes out by itself a few seconds later. plane-page.js says when he leaves. */
    me.leaves = () => { if (rig.kit === "sky" && me.luck() < X.BUMP) bump = 1.5 + 4 * me.luck(); };
    function knocked(dt) {
      if (X.force === "horseshoe" && !bump && me.doing === "sky" && !rig.let_.thrown) bump = 2; if (!bump || me.doing !== "sky") return; if (rig.let_.thrown || me.pack !== "shut" || laid() || lineOn()) { bump = 0; return; } if ((bump -= dt) > 0) return; bump = 0;
      const has = me.ready.belly ? "belly" : Object.keys(me.ready)[0]; if (!has) return; const mine = me.made, bad = mine?.faults.find((k) => !E.NEVER.cliff.includes(k)), f = X.start("horseshoe", me.luck); f.then = bad ? X.packed(bad, me.luck) : null; me.made = me.spent = job = null; asking = false;
      me.doing = "chute"; me.pack = "open"; rig.let_.thrown = rig.let_.pouch = true; me.chute = { way: has, t: guy.times[has][0] + 0.06, at: guy.times[has][1] + 0.16, quick: 1, q: null, fly: [0, 0, 1, 0], start: 0, fault: f, clip: has, bad: true, live: true, spin: 0, soft: 0.35 }; still(hung); payload.reset(); wing.fit(nine() ? A.NINE : null).start(me.yaw, time); lying();
    }

    // --- a static line, and a rollover (exits.js)
    /** How far off the edge is that way, if it is within `far`: the first place with CLEAR metres of air under it. */
    const lip = (yaw, far) => { const x = Math.sin(yaw), z = -Math.cos(yaw), y = me.p[1]; if (top(me.p[0] + x * (far + 2.5), me.p[2] + z * (far + 2.5)) > y - E.CLEAR * 0.6) return null; for (let d = 0.1; d <= far; d += 0.12) { const X_ = me.p[0] + x * d, Z_ = me.p[2] + z * d; if (depth(X_, y + 0.5, Z_) < 0 && floor(X_, Z_, y + 0.5, y - E.CLEAR) === null) return d; } return null; };
    /** The nearest edge: { d, yaw }, the way he looks first. */
    const edge = (far) => { let best = null; for (let i = 0; i < 12; i++) { const yaw = me.yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 6, d = lip(yaw, far); if (d !== null && (!best || d < best.d - 0.15)) best = { d, yaw }; } return best; };
    /** The nearest place he could let it down from, the way he would face, how far out it hangs and how hard he jumps: { at, yaw, tilt, off }. Much of this rock rounds over by degrees, so it is not enough that there is a drop: he has to be able to walk there and stand, the parachute has to hang clear of the rock, and he has to clear it himself when he jumps.
        It looks all round him, behind too: right at the lip, where R is pressed, the good place is a step back, and it used to look only ahead (Ric, 2026-12-31: "i walk up to the edge and click r and he doesnt take it out of the pack"). */
    const LEAVES = []; for (let t = 0; t < 0.72; t += 0.035) for (const h of t > 0.6 ? [0, 0.49, 1.09, 1.69] : [0.49, 1.09, 1.69]) LEAVES.push([t, h]);      // seconds, and metres above his soles
    function brink() {
      const [a, y0, b] = me.p; if (brink.was && Math.hypot(a - brink.was[0], b - brink.was[1]) < 0.05) return brink.is; brink.was = [a, b]; brink.is = null; const ways = [], air = (X_, y, Z_, gap) => depth(X_, y, Z_) < -gap;
      for (let i = 0; i < 12; i++) ways.push(me.yaw + (i % 2 ? -1 : 1) * Math.ceil(i / 2) * Math.PI / 6);
      const tries = (X_, y, Z_) => {
        for (const yaw of ways) {
          const x = Math.sin(yaw), z = -Math.cos(yaw); if (top(X_ + x * 5, Z_ + z * 5) > y - E.CLEAR * 0.6) continue;
          const tilt = E.TILTS.find((k) => { const n = Math.hypot(k, 1); return [2.4, 3.2, 4, 4.8].every((l) => air(X_ + x * (0.16 + k / n * l), y + HANGS - l / n, Z_ + z * (0.16 + k / n * l), 0.05)); }); if (!tilt) continue;
          const off = E.OFF.find(([out_, up]) => [0.5, 0.7, 0.9, 1.2, 1.6, 2].every((t) => air(X_ + x * out_ * t, y + 0.6 + up * t - G / 2 * t * t, Z_ + z * out_ * t, 0.4)) && LEAVES.every(([t, h]) => air(X_ + x * out_ * t, y + h + up * t - G / 2 * t * t, Z_ + z * out_ * t, 0.05))) /* and all of him clears the rim as he leaves it: what somersault() asks */; if (off) return { at: [X_, Z_], yaw, tilt, off };
        } return null;
      };
      if ((brink.is = tries(a, y0, b)) && me.up[1] >= E.LEVEL) return brink.is; let best = null, least = E.REACH.roll + 0.01;
      for (const yaw of ways) {      // out from him one step at a time, as far as he could walk
        let y = y0; for (let d = 0.3; d < least; d += 0.3) { const X_ = a + Math.sin(yaw) * d, Z_ = b - Math.cos(yaw) * d; y = floor(X_, Z_, y + 0.4, y - 0.4); if (y === null) break; const level = slope(X_, y, Z_)[1]; if (level < SLIDES) break; if (level < E.LEVEL) continue; const e = tries(X_, y, Z_); if (e) { best = e; least = d; break; } }
      }
      return brink.is = best;
    }
    const idle = () => me.grounded && !rise && !me.dead && !me.out && !job && !wind && me.pack === "shut" && !me.spent && me.speed < 2.5, lineOn = () => me.line && !me.line.done;
    /** What he could do here, for the page: "line" tied or not, "roll" let down or not, null if nothing. */
    me.edges = () => { if (rig.kit !== "base") return null; if (me.slung) return { roll: me.slung.down ? "down" : "up" }; if (lineOn()) return { line: "tied" }; if (!idle() || !Object.keys(me.ready).length) return null; const e = edge(E.REACH.line); return e ? { line: "free", roll: me.speed < 0.6 && brink() ? "free" : null } : null; };
    /** Ties a static line to the rock, or unties it. False if there is nowhere to. */
    me.tie = () => {
      if (rig.kit !== "base" || !me.grounded) return false; if (lineOn()) { me.line = null; if (job?.what === "tie") job = null; return "off"; } const e = idle() && Object.keys(me.ready).length ? edge(E.REACH.line) : null; if (!e) return false;
      const x = Math.sin(e.yaw), z = -Math.cos(e.yaw), to = clamp(e.d - 0.15, 0.06, 0.3), at = [me.p[0] + x * to, me.p[1], me.p[2] + z * to]; /* between his feet and the lip, where his hands can get to it */ at[1] = (floor(at[0], at[2], me.p[1] + 0.8, me.p[1] - 0.8) ?? me.p[1]) + 0.03; me.line = { kind: "cliff", at, long: E.LINE.cliff, edge: [me.p[0] + x * (e.d + 0.05), me.p[1] + 0.03, me.p[2] + z * (e.d + 0.05)], t: 0, done: null }; job = { what: "tie", t: 0 }; return "on";
    };
    /** In the plane: hooked up to it. at: where, on the map; plane-page.js moves it. */
    me.hook = (at) => { me.line = at ? { kind: "plane", at: [...at], long: E.LINE.plane, t: 0, done: null, v: [0, 0, 0] } : null; };
    const wrongs = (kind) => { const never = E.NEVER[kind], mine = me.made; me.made = null; if (mine) { const k = mine.faults.find((q) => !never.includes(q)); return k ? X.packed(k, me.luck, null, mine.side[0] && !mine.side[1] ? 1 : mine.side[1] && !mine.side[0] ? -1 : 0) : null; } const k = X.draw(me.luck, false, 0, rig.kit === "sky"); return k && !never.includes(k) ? X.start(k, me.luck) : null; };
    /** Once a frame: has he fallen as far as his line goes? */
    function leads(dt) {
      const L = me.line; if (!L) { me.cords = null; return; } const s = stood, b = guy.id.spine_03, pin = s ? out(turn(s.Q[b], PIN.map((x, i) => x - guy.head[b][i])).map((x, i) => x + s.H[b][i])).map((x, i) => x + me.origin[i]) : me.p, d = Math.hypot(...pin.map((x, i) => x - L.at[i])), plane = L.kind === "plane"; L.t += dt; let to = pin, up = null;
      if (!L.done) {
        if (me.grounded && !plane && (d > L.long + 0.4 || me.pack !== "shut" || me.spent || me.dead)) { me.line = me.cords = null; if (job?.what === "tie") job = null; return; }      // he has walked off with it: it comes undone
        if (d > L.long && !me.grounded && ["air", "sky", "fall"].includes(me.doing) && me.pack === "shut") { L.done = "pulled"; L.t = 0; const then = wrongs(L.kind); comes({ fault: { then } }); if (me.doing !== "chute") { L.done = null; } else { if (plane) me.chute.bare = true; me.chute.t = me.chute.at = guy.times[me.chute.way][0] + 0.06; } }
      }
      if (L.done === "pulled") { const c = me.chute, T = c && guy.times[c.way][1]; if (!c || c.t >= T) { L.done = "broke"; L.t = 0; L.end = L.last || [...pin]; } else { const k = clamp((c.t - T + 0.5) / 0.5, 0, 1); to = L.last = out(turn(c.q, [0, 0.1, mix(0.15, 4.0, k ** 1.5)])).map((x, i) => x + me.p[i]); } }
      if (L.done === "broke") {      // off the cliff it swings back and hangs down the rock. Out of the plane it trails from the door with the empty bag on it, until somebody pulls it in
        if (plane) { if (L.t > E.STOWS) { me.line = me.cords = null; return; } const q = L.v.map((x, i) => -x - (i === 1 ? 14 : 0)), l = Math.hypot(...q) || 1, from_ = L.edge || L.at, free_ = L.long - Math.hypot(...from_.map((x, i) => x - L.at[i])), goal = q.map((x, i) => from_[i] + (x / l + 0.06 * Math.sin(L.t * (9 + i * 3))) * free_), k = 1 - Math.exp(-dt * 6); L.end = L.end.map((x, i) => x + L.v[i] * dt).map((x, i) => x + (goal[i] - x) * k); up = L.end.map((x, i) => from_[i] - x); to = L.end; }
        else { const far = Math.hypot(...L.edge.map((x, i) => x - L.at[i])), w = Math.exp(-L.t * 0.7), goal = [L.edge[0] + 0.15 * w * Math.sin(L.t * 2.2), L.edge[1] - (L.long - far), L.edge[2] + 0.15 * w * Math.cos(L.t * 1.9)], k = 1 - Math.exp(-dt * 3); L.end = L.end.map((x, i) => x + (goal[i] - x) * k); to = L.end; }
      }
      if (Math.hypot(...L.at.map((x, i) => x - me.origin[i])) > 160) { me.cords = null; return; } const away = Math.hypot(...L.at.map((x, i) => x - me.origin[i])), over_ = plane ? L.done === "broke" && !!L.edge : !me.grounded && to[1] < L.edge[1], r = Math.max(0.006, away * 0.0007);
      me.cords = E.mesh([{ pts: E.runs(L.at, to, L.done ? 0 : L.long, over_ ? L.edge : null), r, color: plane ? [0.50, 0.42, 0.10] : [0.62, 0.20, 0.08] }], plane && L.done === "broke" ? [{ at: L.end, up, size: [0.19, 0.15, 0.05], color: [0.08, 0.085, 0.10] }] : [], me.origin);
    }
    /** Lets his canopy down over the edge in front of him, or begins to pull it up again. */
    me.roll = () => {
      if (rig.kit !== "base") return false; if (me.slung) { me.slung.down = !me.slung.down; return me.slung.down ? "down" : "up"; } const has = me.ready.feet ? "feet" : Object.keys(me.ready)[0], e = idle() && !lineOn() && has ? brink() : null; if (!e) return false;
      me.slung = { way: has, yaw: e.yaw, to: e.at, tilt: e.tilt, off: e.off, walked: 0 /* seconds getting there; not t, which slings() sets */, k: 0, out: 0, down: true, t: 0, at: 0, q: null, fly: [0, 0, 0, 0], lies: 0, gone: 0, ground: -1e9, p: [...me.p], dir: null, hands: null, over: 0 }; return "down";
    };
    /** Standing at the edge: he takes it out of his pack (c.out), lets it down hand over hand (c.k), and stands there with it hanging under him. Space, once it is all the way down, and he goes over it. */
    function atLip(dt, jump) {
      const c = me.slung, x = c.to[0] - me.p[0], z = c.to[1] - me.p[2], d = Math.hypot(x, z), near = c.there ||= d < 0.06 || ((c.walked += dt) > 3.5 && d < 0.3), off_ = A.wrap(c.yaw - me.yaw), fast = Math.min(0.9, d * 4) / (d || 1);
      const round = near ? 0 : A.wrap(Math.atan2(x, -z) - me.yaw), faces = c.faces ||= Math.abs(round) < 0.3; /* he turns round before he walks back: setting off as he turned took him over the lip */ if (!near && !faces) me.yaw += clamp(round, -3.5 * dt, 3.5 * dt);
      if (near && Math.abs(off_) < 0.2) { if (c.down) { if (c.out < 1) c.out = Math.min(1, c.out + dt / E.OUTS); else c.k = Math.min(1, c.k + dt / E.LOWERS); } else if (c.k > 0) c.k = Math.max(0, c.k - dt / E.LIFTS); else c.out = Math.max(0, c.out - dt / E.OUTS); } if (near) c.hands = handling(c);
      walk(dt, near || !faces ? [0, 0] : [x * fast, z * fast], false); if (!me.slung) return; if (!near && c.walked > 6) { me.slung = null; me.pack = "shut"; return; } if (near) me.yaw += clamp(off_, -2.5 * dt, 2.5 * dt); if (!me.grounded || me.doing === "slide") return over_(0);
      slings(dt); if (!c.down && c.out <= 0) { me.slung = null; me.pack = "shut"; return; } if (((jump && !held) || c.go) && c.k >= 1) over_(1); c.go = false;
    }
    /* His hands on it. Ric, 2026-12-31: "Animate his hands". Places are metres from his rings, his own way round: [to his left, behind him, up].
       c.out, taking it out: his right hand goes round his side to the pack (FROM), draws the cloth round (BY) to his front, and his left comes to meet it (INHAND). c.k, letting it down: each hand in turn holds the lines and goes down with them, opens,
       and comes up for the next length. STROKE: metres of line to a full turn of both hands; GRIPS: the share of that a hand is shut; TOP: how far down the lines it takes hold. Going the other way, the same sums pull it up. All judged, by eye */
    const FROM = [-0.16, 0.25, -0.24], BY = [-0.46, -0.06, -0.30], INHAND = [0.02, -0.40, -0.34], STROKE = 0.56, GRIPS = 0.58, TOP = 0.20, FIRST = 0.62, part_ = (u, a, b) => Guy.ease(clamp((u - a) / (b - a), 0, 1));
    const hung_ = (c) => { const q = c.k, e = q < 0.06 ? q * q / 0.12 : q > 0.94 ? 0.94 - (1 - q) ** 2 / 0.12 : q - 0.03; return mix(FIRST, E.HANGS, clamp(e / 0.94, 0, 1)); };      // how far from his rings the cloth is: it starts and stops softly
    const way_ = (c, D) => { const k = part_(D, FIRST, 1.9), a = [INHAND[0], INHAND[1] - 0.10, INHAND[2] - 0.06], n = Math.hypot(...a), t = c.tilt + c.over, m = Math.hypot(t, 1), b = [0, -t / m, -1 / m], d = a.map((v, i) => mix(v / n, b[i], k)), l = Math.hypot(...d); return d.map((v) => v / l); };
    function handling(c) {
      const u = c.out, D = hung_(c), dir = way_(c, D), on = part_(D, FIRST, FIRST + 0.22), end = part_(c.k, 0.92, 1), turns = (D - FIRST) / STROKE, at = [], grip = [], sure = [], pole = [];
      for (const [i, m] of [[0, -1], [1, 1]]) {
        const f = ((turns + (i ? 0.5 : 0)) % 1 + 1) % 1, shut = f < GRIPS, b = shut ? 0 : (f - GRIPS) / (1 - GRIPS), s = TOP + STROKE * (shut ? f : GRIPS * (1 - Guy.ease(b))), lift = shut ? 0 : Math.sin(Math.PI * b), stay = mix(s, TOP + 0.14 + 0.06 * i, end);
        const line = dir.map((v) => v * stay); line[0] += m * (0.075 + 0.05 * lift * (1 - end)); line[1] -= 0.05 + 0.07 * lift * (1 - end);
        const first = [INHAND[0] + m * 0.13, INHAND[1], INHAND[2]]; let to;
        if (i) { to = [0, 1, 2].map((a) => mix([0.20, -0.30, -0.50][a], first[a], part_(u, 0.52, 0.82))); sure.push(part_(u, 0.45, 0.70)); }
        else { const r = part_(u, 0.02, 0.28), a = part_(u, 0.40, 0.62), b_ = part_(u, 0.58, 0.88), tug = Math.sin(Math.PI * clamp((u - 0.28) / 0.14, 0, 1)) * 0.04, side = [-0.36, 0.02, -0.46]; to = [0, 1, 2].map((q) => mix(mix(mix(side[q], FROM[q], r), BY[q], a), first[q], b_)); to[0] -= tug; sure.push(part_(u, 0, 0.22)); }
        at.push(to.map((v, q) => mix(v, line[q], on))); grip.push(u < 1 ? (i ? part_(u, 0.76, 0.86) : part_(u, 0.27, 0.34)) : mix(1, shut || end > 0.5 ? 1 : 0.15, on)); pole.push([m * 0.85, mix(0.45, 0.7, i ? 0 : 1 - part_(u, 0.4, 0.7)), -0.35]);
      }
      return { at, grip, sure, pole, D, dir, leans: 0.22 * part_(u, 0.6, 1) * (1 - 0.6 * end), back: part_(u, 0.02, 0.26) * (1 - part_(u, 0.42, 0.75)) };
    }
    /** Where the cloth is: still in his pack, in his right hand, in both, and then at the end of its lines. */
    function slings(dt) {
      const c = me.slung, h = c.hands; if (!h || c.out < 0.34) { c.t = c.at = 0; c.p = [...me.p]; if (c.out < 0.34) me.pack = "shut"; return; } me.pack = "open"; const r = guy.rings(stood), t = me.clock, T = guy.times[c.way][1], f = Guy.conj(facing()), own = (e) => turn(f, guy.grip(stood, e).map((v, i) => v - r[i]));
      const a = own("_r"), b = own("_l"), both = part_(c.out, 0.78, 0.98), fist = a.map((v, i) => mix(v, (v + b[i]) / 2, both)), sway = 0.03 * Math.sin(t * 1.5) * part_(h.D, 1, 3), down = h.dir.map((v) => v * h.D), lines_ = part_(h.D, FIRST, FIRST + 0.3), held_ = [fist[0], fist[1] - 0.10 * both, fist[2] - 0.05], at = held_.map((v, i) => mix(v, down[i], lines_)); at[0] += sway * h.D;
      { const reach = out(turn(facing(), at)), q = out(r).map((v, i) => v + me.origin[i] + reach[i]), want = h.D < 2.6 && lines_ > 0.5 && depth(q[0], q[1] - 0.1, q[2]) > -0.28 ? 1 : 0; c.over = clamp(c.over + (want ? 1.3 : h.D > 2.2 ? -0.5 : 0) * dt, 0, 0.9); }      // the lip is in the way: he holds it further out until it is past
      const D = Math.hypot(...at), d = turn(facing(), at.map((v) => v / D)); c.p = out(r).map((v, i) => v + me.origin[i]); c.dir = out(d); c.q = Guy.qmul(Guy.between([0, 0, 1], d), facing()); c.t = c.at = T + 0.03; c.heap = [0, 0, D - E.HANGS, 0.04]; c.fly = [0, 0, 1, 2];
      const small = mix(1, 0.66, part_(c.out, 0.38, 0.85)) * (1 - part_(h.D, FIRST + 0.1, 2.4)); c.bag = small > 0.001 ? [0, 0, D + 0.12 * (1 - part_(h.D, 1, 2.4)), -1 - small] : [0, 0, 0, 0];      // how small it is: it swells as it comes out from under the flaps, is an armful in his hands, and loosens on the way down
      const far = mix(0.05, 3.5, part_(h.D, 1.5, 3.9)); c.pilot = [0.1 * Math.sin(t * 1.1) * far / 3.5, 0.1, D + far, h.D < 1.5 ? -1 : 1];      /* below 0 it isn't drawn: bundled in with the cloth until it drops out from under it */ c.nose = [0, 0, 1];
    }
    /** Over he goes. how: 1, he jumps and somersaults; 0, the edge went from under him. */
    function over_(how) {
      const c = me.slung; if (c.k < 0.5) c.dir ||= [0, -1, 0]; else if (stood) shown = guy.posed(stood, facing()); /* he lets go of it from where his hands are */ const r = [...c.p], up = how ? c.off : [0.4, 0], x = Math.sin(me.yaw), z = -Math.cos(me.yaw); me.slung = null; if (c.k < 0.5) { me.pack = "shut"; return; } me.doing = "chute"; me.grounded = false; me.p = r; me.origin = [...r]; me.v = [x * up[0], up[1], z * up[0]]; job = null; still(hung); payload.reset(); wing.fit(null).start(me.yaw, time); me.made = null;
      me.chute = { way: c.way, t: guy.times[c.way][1] + 0.03, at: guy.times[c.way][1] + 0.03, quick: 1, q: c.q, fly: [0, 0, 1, 0], start: 0, fault: null, clip: c.way, bad: false, spin: 0, soft: 0.3, pilot: c.pilot, nose: c.nose, rolls: { t: 0, turns: how, b: r.map((v, i) => v + c.dir[i] * E.HANGS), v: [0, 0, 0] } };
    }
    /** From the edge until his lines come tight: he falls past his canopy, which the air holds back, and is under it. */
    function somersault(dt) {
      const c = me.chute, r = c.rolls, { p, v } = me, T = guy.times[c.way][1], was = [...v]; r.t += dt; time += dt; fallBy(dt, 55); const s = Math.hypot(...r.v), w = windAt(); r.v[1] -= G * dt; for (let i = 0; i < 3; i++) { r.v[i] -= (r.v[i] - w[i]) * Math.min(0.5, G * s / E.RAG ** 2 * dt); r.b[i] += r.v[i] * dt; }
      const d = r.b.map((x, i) => x - p[i]), D = Math.hypot(...d) || 1e-3, k = 1 - Math.exp(-dt * 14 * Math.min(1, D / 1.5)); me.jolt = Math.hypot(v[0] - was[0], v[1] - was[1] + G * dt, v[2] - was[2]) / dt / G; me.origin = [...p]; me.speed = Math.hypot(...v); me.high = 99; me.turned = 0;
      { const a = turn(c.q, [0, 0, 1]), b = into(d.map((x) => x / D)), to = a.map((x, i) => x + (b[i] - x) * k), l = Math.hypot(...to); if (l > 0.05) c.q = Guy.qmul(Guy.between(a, to.map((x) => x / l)), c.q); } c.heap = [0, 0, D - E.HANGS, clamp((E.HANGS - D) / 0.6, 0.02, 1)]; c.fly = [0, 0, 1, s]; back(c, p, dt);
      const u = clamp(r.t / E.FLIPS, 0, 1), a = r.turns * 2 * Math.PI * (u * u * (3 - 2 * u) * 0.6 + u * 0.4), tuck_ = Guy.ease(r.t / 0.35) * (1 - Guy.ease((r.t - 1.0) / 0.5)), whole = qmul(facing(), about(0, a)), open_ = guy.at("open_" + c.way, T * guy.FPS, false); c.whole = whole;
      show(dt, "roll", buffet(guy.bent(open_, { spine_02: [0.35 * tuck_, 0, 0], head: [0.3 * tuck_, 0, 0], thigh_l: [-1.1 * tuck_, 0, 0], thigh_r: [-1.0 * tuck_, 0, 0], calf_l: [1.2 * tuck_, 0, 0], calf_r: [1.1 * tuck_, 0, 0] }), me.speed, 0.5), 0.4, whole, hang, elbows(dt));
      if (D >= E.HANGS && d[1] > 0 && r.t > 0.5) {
        const behind_ = Math.max(0, w[0] * Math.sin(me.yaw) - w[2] * Math.cos(me.yaw)); c.rolls = c.heap = null; c.from = c.q; c.t = c.at = T - 1e-3; c.towed = false; c.fault = wrongs("roll"); if (me.luck() < behind_ * E.OVER) c.fault = X.start("over", me.luck); return;      // the lines are tight. Wind from behind blows the cloth over on itself
      }
      if (inRock(r.t > 0.7 ? 0.25 : 0.02) /* leaving a round rim he is close beside it: only really touching it counts */ || (r.t > 0.6 && floor(p[0], p[2], p[1] - 0.2, p[1] - HANGS - 0.05) !== null)) drop();      // not in the first moment: the edge he jumped from is still under his feet
    }
    /** The pilot chute is out and the pack stays shut (faults.js). "foot": its line is round his ankle and drags him feet up; the last two seconds of the move go round until the ground. "tow": it drags from his back, and he can reach round for its line. "weak": it hasn't the air to pull the pin yet. */
    function tumble(dt) {
      const c = me.chute, f = c.fault, { p, v } = me, foot = f.kind === "foot", [slow, spin, lean] = FALL[f.kind], tight = guy.times[c.clip][1], was = [...v], k = Guy.ease((c.t - tight) / 1.6); c.t += dt; time += dt;
      fallBy(dt, c.t < tight ? 55 : slow); c.spin += spin * k * dt * (1 + 0.25 * Math.sin(c.t * 1.3)); me.jolt = Math.hypot(v[0] - was[0], v[1] - was[1] + G * dt, v[2] - was[2]) / dt / G; me.origin = [...p]; me.speed = Math.hypot(...v); me.high = 99;
      const a = lean * k, whole = qmul(about(2, -me.yaw - c.spin), qmul(about(0, -a), about(1, -0.12 * k * spin * Math.sin(c.t * 2.1)))), weak = f.kind === "weak", T0 = foot ? 1.15 : weak ? 0 : 1.5, freed = weak ? towed.weak.tight > 0.5 && c.towed && pulls() : X.drag(f, dt, me.luck); c.q = whole; c.at = Math.min(c.t, 1.9);
      const at = foot ? (c.t < FULL ? c.t : LOOP + (c.t - LOOP) % (FULL - LOOP)) : f.tug ? 0.55 + 0.36 * Math.sin(Math.PI * Math.min(1, f.tug / 1.1)) : Math.min(c.t, 1.8); c.fly = [0, 0, weak ? 1 : Guy.ease((c.t - T0) / 0.3), me.speed];
      show(dt, f.tug ? "tug" : "chute", buffet(guy.at("open_" + c.clip, at * guy.FPS, false), me.speed, 0.5), c.soft, whole, hang, (s) => { elbows(dt)(s); if (c.t > T0) { c.live = true; tows(c, s, dt); } });
      if (freed) { c.bad = false; c.fault = f.then || null; c.live = c.towed = false; c.t = c.at = guy.times[c.way][1] - 0.35; return; }      // the pin is out, and it opens like any other
      const y = floor(p[0], p[2], p[1] - 0.2, p[1] - HANGS - 0.05), up = y === null ? null : slope(p[0], y, p[2], 0.22); if (weak && y !== null && -v[1] < LETGO && up[1] > WALL + 0.1) { me.spent = trail(c); return touch(y, up); }
      if (inRock() || y !== null || ((!weak || -v[1] > LETGO) && meets(p, v, 30, 0.35))) drop();
    }
    /** The pilot chute on its line, from his ankle or from his shut pack, wherever those are now, `s` being how he stands: flown by air.js like the one behind his wing. PIN: where the line goes into the pack, on him standing. What land.js is given is seen from c.q, about the rings. */
    // STRAP: his right leg strap, which a line routed wrong is under, so that it pulls on him and not on the pin
    const PIN = [-0.012, 0.17, 1.23], STRAP = [-0.17, 0.09, 0.93], towed = { foot: A.pilot(1.9), tow: A.pilot(2.9), weak: A.pilot(2.9) };
    function tows(c, s, dt, ground, by_ = null) {
      const f = c.fault, o = towed[f.kind], b = guy.id.spine_03, put = (q) => out(q).map((x, i) => x + me.origin[i]), r = put(guy.rings(s)), pin = f.kind === "tow" && rig.kit !== "sky" ? put(turn(s.Q[guy.id.pelvis], STRAP.map((x, i) => x - guy.head[guy.id.pelvis][i])).map((x, i) => x + s.H[guy.id.pelvis][i])) : put(turn(s.Q[b], PIN.map((x, i) => x - guy.head[b][i])).map((x, i) => x + s.H[b][i])), foot = put(s.H[guy.id.foot_r]), at = f.kind === "foot" ? foot : pin;
      if (!c.towed) { o.start(at, me.v, me.clock); c.towed = true; if (f.kind === "weak") { const r_ = [Math.cos(me.yaw), 0, Math.sin(me.yaw)]; o.p = put(s.H[guy.id.hand_r]); o.v = me.v.map((x, i) => x + r_[i] * 3.2 + (i === 1 ? 1.2 : 0)); o.tight = 0; f.much = 1; } } if (by_) { o.p = [...by_.p]; o.v = [...me.v]; o.at = [...at]; o.tight = 0; } else o.step(dt, at, ground, windAt()); const own = Guy.conj(c.q), see = (d) => turn(own, [-d[0], d[2], d[1]]), from = (q) => see(q.map((x, i) => x - r[i]));
      c.p = r; c.pin = from(pin); c.foot = from(foot); c.pilot = [...from(o.p), o.tight]; c.nose = see(o.nose);
      if (f.kind === "weak") {      // side: how bunched up it is, in his hand. turn: how far its line goes by way of his hand, which is `foot` then
        const s_ = 1 - Math.exp(-dt * 8); f.side = by_ ? by_.bunch : f.side * (1 - s_); f.turn = by_ ? by_.via : f.turn * (1 - s_); c.foot = from(put(guy.grip(s, "_r"))); if (by_) { f.much += (1 - f.much) * s_; const l = Math.hypot(...by_.nose) || 1; c.nose = see(by_.nose.map((x) => x / l)); return; }
      }
      if (f.kind === "weak") {      // much: how empty it is. Loose cloth out of his hand, it fills as the air gets into it, and on the ground it lies flat
        const w = windAt(), lying_ = ground > -1e8 && o.p[1] < ground + 0.02, air_ = Math.hypot(...o.v.map((x, i) => x - w[i])); f.much += ((lying_ ? 1 : 1 - clamp((air_ - 3) / 5, 0, 1)) - f.much) * (1 - Math.exp(-dt * (lying_ ? 7 : 5)));
        if (lying_) { const d = [o.p[0] - at[0], 0, o.p[2] - at[2]], l = Math.hypot(...d) || 1; c.nose = see(d.map((x) => x / l)); } }
    }
    const was_ = (v) => { was = [...v]; };
    /** The pilot chute behind the canopy `c`, whose rings are at `p`: air.js flies it, and this says where it is as the wing sees it, for land.js. SEWN: where its line is sewn on, the same as in BODY_VS. */
    const SEWN = [0, 0.1, 4.24], back = pilot_();
    function pilot_() { const tow = A.pilot(); return (c, p, dt, ground) => {
      const o = turn(c.q, c.sewn ? c.sewn : c === rig.lost && !c.reserve || (c === me.chute || c === me.spent) && rig.kit === "sky" && !c.reserve ? A.NINE.sewn : SEWN), at = [p[0] - o[0], p[1] + o[2], p[2] + o[1]]; if (!c.towed) { tow.start(at, me.v, me.clock); c.towed = true; } tow.step(dt, at, ground, windAt()); const own = Guy.conj(c.q), see = (d) => turn(own, [-d[0], d[2], d[1]]);
      c.pilot = [...see(tow.p.map((v, i) => v - p[i])), tow.tight]; c.nose = see(tow.nose);
    }; }
    /** The reserve's pilot chute and bag. They are not tied to it (SKYRIG.md): the bag slides off as the lines come tight, and the two drift down by themselves. How fast is judged. c.bag: where the bag is as the wing sees it, and 1 while there is anything to draw, 2 after. */
    function sheds(c, p, dt, ground = -1e9) {
      const own = Guy.conj(c.q), see = (d) => turn(own, [-d[0], d[2], d[1]]); if (!c.shed) { const o = turn(c.q, [0, 0.1, 4.1]); c.shed = { p: [p[0] - o[0], p[1] + o[2], p[2] + o[1]], v: me.v.map((x, i) => x * 0.55 + (i === 1 ? 2 : 0)), tow: A.pilot(), age: 0 }; c.shed.tow.start(c.shed.p, me.v, me.clock); }
      const s = c.shed, w = windAt(); if (s.done || (s.age += dt) > 40) { s.done = true; c.bag = [0, 0, 0, 2]; return; } const k = 1 - Math.exp(-dt * 1.8), low = (floor(s.p[0], s.p[2], s.p[1] + 1, s.p[1] - 1) ?? -1e9) + 0.1; if (s.p[1] <= low + 0.02) s.v = [0, 0, 0];
      else for (let i = 0; i < 3; i++) s.v[i] += ((i === 1 ? -5 : w[i]) + 0.7 * Math.sin(s.age * (1.3 + i * 0.4) + i * 2) - s.v[i]) * k; for (let i = 0; i < 3; i++) s.p[i] += s.v[i] * dt; s.p[1] = Math.max(s.p[1], low);
      s.tow.step(dt, s.p, Math.max(ground, low), w); c.bag = [...see(s.p.map((x, i) => x - p[i])), 1]; c.pilot = [...see(s.tow.p.map((x, i) => x - p[i])), s.tow.tight]; c.nose = see(s.tow.nose);
    }
    /** One that is still tied to him goes where he goes, and comes down after him. */
    function trails(c, dt) {
      if (me.doing !== "fall") { if ((c.gone += dt) >= 1) me.spent = null; return; } if (rag.hits) c.ground = floor(me.p[0], me.p[2], me.p[1] + 0.4, me.p[1] - 1.5) ?? me.p[1] - 0.15;
      if (me.bones) tows(c, guy.fromParts(me.bones, 0.3), dt, c.ground + 0.12); c.fly = [0, 0, 1, me.speed];
    }
    /** The canopy once he is down: with nobody's weight on it, it stops flying, comes over behind him and settles on the ground. */
    function settling(dt) {
      const c = me.spent; if (trailing()) return; if (c.tied) return trails(c, dt); if (c.aloft) return comesDown(c, dt); const a = c.age += dt, over = 1.5 * A.ease(a / 2.1) * (0.55 + 0.45 * A.ease(a / 1.4)), slow = Math.exp(-a * 1.6); if (!c.lie) c.lie = [0, 0, 0, 0]; if (tied()) { if (a < 0.7) { const k = 1 - Math.exp(-dt * 7); c.p[0] += (me.p[0] - c.p[0]) * k; c.p[2] += (me.p[2] - c.p[2]) * k; } } if (a > LIES) return;      // while it is still over him it comes along with him      // then it just lies there
      if (a > 0.7 && !c.mid) { const k = nine_(c) ? A.NINE.sewn[2] / SEWN[2] : 1, d = out(turn(qmul(about(2, -c.yaw), about(0, -1.5)), [0, 0.6, LINES * k])); c.mid = [c.p[0] + d[0], c.ground, c.p[2] + d[2]]; c.far = Math.hypot(d[0], d[2]) + 0.35; c.torn = c.reserve ? [] : me.torn; if (!beds(c)) { c.falls = [0, 0]; c.under = c.ground; } c.had = c.ground; }      // where the middle of it will lie
      if (c.mid) { const w = A.ease((a - 0.7) / 1.5); c.lie[0] = c.falls[0] * w; c.lie[1] = c.falls[1] * w; c.ground = mix(c.had, c.under, w); }
      c.p[0] += c.drift[0] * slow * dt * 0.2; c.p[2] += c.drift[1] * slow * dt * 0.2; c.p[1] = Math.max(c.ground + 0.12, c.p[1] - dt * 0.9); c.lies = clamp((a - 0.7) / 1.9, 0, 1); c.gone = 0;
      c.fly = [c.fly[0] * slow, c.fly[1] * slow, 1 - 0.75 * A.ease(a / 1.6), 9 * slow]; c.q = qmul(about(2, -c.yaw), qmul(about(0, -c.swing * (1 - A.ease(a)) - over), about(1, -c.roll * (1 - A.ease(a / 1.5))))); if (c.q0 && a < 1.2) c.q = Guy.slerp(c.q0, c.q, A.ease(a / 1.2)); if (!c.bare) (c.reserve ? sheds : back)(c, c.p, dt, c.ground + 0.15);
    }

    // --- falling: ragdoll.js has him, from the pose and the speed he had
    const near = (x, y, z, r) => { const o = me.origin, X = o[0] - x, Y = o[1] + z, Z = o[2] + y, d = depth(X, Y, Z) + r; if (d <= 0) return null; const n = into(slope(X, Y, Z, 0.09)); return [n[0], n[1], n[2], Math.min(d, 0.25)]; };
    /* A good canopy that has hit something, or whose man has (TODO.md 1.2; Ric, 2027-01-01: "Sometimes if the parachute was pulled out and you hit something the chute disappears"). It is still on him: it stops flying, folds up, streams out above him as he tumbles, and comes down where he does. It is me.spent from the
       start, with `aloft` until he is down, and then settling() lays it out as after any landing. It does not slow his fall: how much it should is not known yet. */
    const collapsed = (c) => ({ way: c.way, silk: c.silk, reserve: c.reserve, bare: c.bare, stage: c.stage, looks: c.looks, shed: c.shed, bag: c.bag, torn: c.reserve ? c.torn : undefined, fault: c.fault, t: c.t, at: c.at, p: [...me.p], q: c.q, hands: c.hands, fly: c.fly, stow: c.stow, palm: c.palm, held: c.held, fold: c.fold, pilot: c.pilot, nose: c.nose, towed: c.towed, ground: -1e9, gone: 0, lies: 0, age: 0, yaw: me.yaw, swing: 0, roll: 0, drift: [0, 0], aloft: 1e-3 });
    function comesDown(c, dt) {
      const a = c.aloft += dt, s = me.doing === "fall" && me.bones ? guy.fromParts(me.bones, 0.3) : null, v = me.v, l = Math.hypot(...v); c.p = s ? out(guy.rings(s)).map((x, i) => x + me.origin[i]) : [...me.p];
      if (l > 2) { const w = [0, 1, 2].map((i) => -v[i] / l + 0.14 * Math.sin(a * (2.1 + i * 0.7) + i * 2)), n = Math.hypot(...w), up = turn(c.q, [0, 0, 1]), to = [-w[0] / n, w[2] / n, w[1] / n], on = up.map((x, i) => x + (to[i] - x) * (1 - Math.exp(-dt * 3))), m = Math.hypot(...on); if (m > 0.05) c.q = qmul(Guy.between(up, on.map((x) => x / m)), c.q); }
      c.fly = [0, 0, 1 - 0.62 * A.ease(a / 1.2), Math.min(l, 12)]; if (!c.bare) (c.reserve ? sheds : back)(c, c.p, dt);
      const y = floor(me.p[0], me.p[2], me.p[1] + 0.4, me.p[1] - 1.6); c.rests = me.doing === "fall" && y !== null && rag.hits && me.speed < 1 ? (c.rests || 0) + dt : 0;      // stopped against the wall for a moment, he is not down yet
      if (c.rests > 0.6 || me.grounded) { c.aloft = 0; c.ground = y ?? me.p[1]; c.p[1] = Math.max(c.p[1], c.ground + 0.12); c.yaw = me.yaw; c.q0 = c.q; c.age = 0; c.towed = true; }
    }
    function drop(spin = [0, 0, 0]) { const lies = me.chute ? null : laid(), c = me.chute, good = c && !c.bad && c.t >= guy.times[c.way][0] ? collapsed(c) : null, tied = c && c.bad && c.live && c.fault.code < 8 ? { way: c.way, fault: c.fault, t: c.t, at: c.at, p: [...me.p], q: c.q, fly: c.fly, foot: c.foot, pin: c.pin, pilot: c.pilot, nose: c.nose, tied: true, live: true, gone: 0, lies: 0, age: 0, ground: -1e9 } : null, slack = c && (c.fault?.kind === "weak" || (!c.bad && c.t >= LET_GO && c.t < guy.times[c.way][0])) ? trail(c) : trailing() ? me.spent : null;
      me.dead = false; me.out = me.harm = me.knock = 0; rag.breaks = me.breaks; rag.start(me.bones, into(me.v), spin, 1, me.broken); me.doing = "fall"; me.grounded = false; me.chute = me.slung = null; me.spent = slack || tied || good || lies; down = 0; rise = null; limp(); }
    const limp = () => { me.bones = rag.pose(); const s = stood = guy.fromParts(me.bones, rag.fist); me.skin = guy.lists(s); return s; };
    function fall(dt, jump) {
      const n = Math.max(1, Math.ceil(dt * 60 - 0.2)); for (let i = 0; i < n; i++) {
        const h = dt / n, was = {}; for (const k of ["head", "chest", "pelvis"]) was[k] = by[k].v; rag.step(h, near); if (rag.broke.length) me.broken = [...rag.broken]; if (!rag.hits || me.dead) continue;
        const hit = (k) => Math.hypot(...by[k].v.map((v, j) => v - was[k][j] + (j === 2 ? G * h : 0))), head = hit("head"), trunk = Math.max(hit("chest"), hit("pelvis"));
        if (head > BLOW) me.harm += (head / KILLS.head) ** 4; if (trunk > BLOW) me.harm += (trunk / KILLS.trunk) ** 4; me.knock = Math.max(me.knock, head);
        if (me.harm >= 1) { me.dead = true; rag.awake = 0; me.out = 0; }
        else if (rag.awake === 0 && !me.out) { me.dazed = DAZED; me.out = mix(OUT[0], OUT[1], clamp((me.knock - 6) / 9, 0, 1)); }      // the ragdoll says when a knock puts him out
      }
      if (me.out) me.out = Math.max(1e-3, me.out - dt);
      const c = out(rag.middle()), slow = Math.max(...rag.parts.map((p) => Math.hypot(...p.v))); me.p = c.map((v, i) => v + me.origin[i]); me.v = out(by.pelvis.v); me.speed = Math.hypot(...me.v); limp(); me.awake = rag.awake; me.mood = rag.doing; if (((jump && !held) || asking) && !me.dead && me.out <= 1e-3 /* come round: fall() counts it down to that and no further */ && !laid() && (!me.spent?.tied || holding()) && Object.keys(me.ready).some((k) => !FALL[k]) && !inRock()) return tossed();
      { const m = rag.middle(), go = by.pelvis.v, l = by.foot_l.x, r = by.foot_r.x, v = out(go), w = by.pelvis.x; sure = rag.awake > 0.5 && !me.broken.length && rag.feet && rag.tall > 0.55 && Math.hypot(v[0], v[2]) < 1.8 && Math.abs(v[1]) < 1.3 && w[2] - Math.min(l[2], r[2]) > 0.28 && Math.hypot(m[0] + go[0] * 0.3 - (l[0] + r[0]) / 2, m[1] + go[1] * 0.3 - (l[1] + r[1]) / 2) < 0.34 ? sure + dt : 0; if (!me.dead && sure > 0.05) return stand(true); }      // he has landed on his feet, and where his weight is heading (0.3 s on, about as long as a man takes to topple) is over them: he stands up out of it, and doesn't fall over
      down = rag.hits && slow < 1.1 ? down + dt : Math.max(0, down - dt); if (!me.dead && down > 0.8 && me.out <= 1e-3) stand();
    }
    /** Throws it out of a tumble: he is taken from the ragdoll as he lies, and goes on from there. On his back it can catch on him, as it can in a skydive. */
    function tossed(w = null) {
      const s = limp(), f = out(turn(by.chest.q, [0, -1, 0])), c = out(guy.rings(s)); if (Math.hypot(f[0], f[2]) > 0.3) me.yaw = Math.atan2(f[0], -f[2]);
      me.p = c.map((v, i) => v + me.origin[i]); me.origin = [...me.p]; if (!holding() && !laid()) me.spent = null; me.knock = me.harm = 0; still(soar); steady = 9; style = f[1] > 0.3 ? "back" : "belly";
      toss(style, w); if (me.doing === "chute") { shown = guy.posed(s, facing()); kind = "down"; me.chute.soft = 0.5; }
    }
    let sure = 0; function stand(feet = false) {                                                       // back on his feet, where he stopped
      const o = [...me.origin], at = [...me.p], s = limp(), f = out(turn(by.chest.q, [0, -1, 0])), along = out(turn(by.chest.q, [0, 0, 1])), back = !feet && f[1] > 0.25; sure = 0; if (feet) { const a = into(at.map((v, i) => v - o[i])), l = by.foot_l.x, r = by.foot_r.x, d = out([(l[0] + r[0]) / 2 - a[0], (l[1] + r[1]) / 2 - a[1], 0]); at[0] += d[0]; at[2] += d[2]; } let y = floor(at[0], at[2], at[1] + 0.35, at[1] - 2);
      const w = !feet && Math.hypot(along[0], along[2]) > 0.5 ? along.map((v) => (back ? -v : v)) : f; if (Math.hypot(w[0], w[2]) > 0.3) me.yaw = Math.atan2(w[0], -w[2]);      // off his front he comes up facing where his head was, off his back where his feet were
      if (y !== null && !feet) { const go = back ? GOES_ON.back : GOES_ON.front, x_ = at[0] + Math.sin(me.yaw) * go, z_ = at[2] - Math.cos(me.yaw) * go, g = floor(x_, z_, y + 0.35, y - 0.3), mid = floor(at[0] + Math.sin(me.yaw) * 0.21, at[2] - Math.cos(me.yaw) * 0.21, y + 0.35, y - 0.3); if (g !== null && mid !== null && Math.abs(g - y) < 0.2) { at[0] = x_; at[2] = z_; y = g; } }      // and over his feet, if there is ground there
      me.p = [at[0], y ?? at[1] - 0.2, at[2]]; me.v = [0, 0, 0]; me.speed = 0; me.grounded = true; me.up = slope(me.p[0], me.p[1], me.p[2], 0.22); seen = me.p[1]; legs = 0; me.out = 0; jumped = 0.9; if (!laid()) me.pack = "shut"; room(me.p, me.v, true);
      const d = into([0, 1, 2].map((i) => o[i] - me.p[i])); guy.move(s, [d[0], d[1], d[2] - Guy.FLOOR]); shown = guy.posed(s, facing()); kind = "down"; { const how = feet ? "feet" : back ? "back" : "front", right = turn(by.chest.q, [-1, 0, 0])[2], hurt_ = clamp(me.harm * 2.5 + (me.dazed ? 0.5 : 0), 0, 1); rise = { t: 0, how, m: Math.abs(right) > 0.12 ? (right < 0 ? 1 : -1) : me.luck() < 0.5 ? 1 : -1, pace: feet ? 1 : mix(1.05, 0.62, hurt_) }; } me.doing = "stand"; pose(0);      // over the side he is lying more on, and slower the more it hurt
    }

    /** Once a frame. want: [x, z], which way to go and how fast; jump: is it held (in the air it throws the pilot chute); look: the way the camera looks; pull: [left, right],
        how far down each toggle is wanted, 0 to 1: all there is to do under a canopy. */
    me.step = (dt, want = [0, 0], jump = false, look = me.yaw, pull = [0, 0], curl = false, twist = [0, 0]) => {
      if (dt <= 0) return me; const d = me.doing; me.clock += dt; if (me.grounded || d === "chute") asking = false; me.turned = 0; me.jolt = 1; if (d !== "chute") me.rough = feel = 0; if (rig.kit === "sky" && rig.let_.thrown && jump && !held && !me.grounded) me.throw(); if (rig.kit === "sky" && rig.let_.thrown) jump = false; if (me.spent) settling(dt); works(dt); kits(dt); const doing_ = me.doing;
      leans = twist[2] || 0; if (doing_ === "fall") fall(dt, jump); else if (doing_ === "sky") skydive(dt, want, jump, look, curl, twist); else if (doing_ === "chute") fly(dt, pull); else if (rise) { me.v = [0, 0, 0]; pose(dt); } else if (me.slung) atLip(dt, jump); else walk(dt, want, jump); held = jump; leads(dt); if (trailing()) trailed(dt); hauls(dt); drapes(dt); lines(dt);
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
    me.eye = (dt, yaw, pitch, aspect) => {      // and while he packs with the player's hand: up from behind him to above his parachute (packwork.js, PLACES)
      const e = behind(dt, yaw, pitch), W = me.hands; cam.over = clamp((cam.over || 0) + (W ? dt : -dt) / (W ? 1.9 : 1.3), 0, 1); if (W) { const to = W.eye(aspect), k = cam.above ? 1 - Math.exp(-dt * 2.4) : 1; cam.above = cam.above ? { p: mixed(cam.above.p, to.p, k), at: mixed(cam.above.at, to.at, k), fov: to.fov } : to; }
      if (cam.over <= 0) { cam.above = null; return e; } if (!cam.above) return e; const w = Guy.ease(cam.over), p = mixed(e.p, cam.above.p, w); p[1] += 0.5 * Math.sin(Math.PI * w); const f = mixed(e.p.map((v, i) => v + e.f[i] * cam.now), cam.above.at, w).map((v, i) => v - p[i]), l = Math.hypot(...f) || 1; if (w > 0.2) me.near = false; return { p, f: f.map((v) => v / l), fov: mix(e.fov, cam.above.fov, w) };
    };
    const mixed = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), behind = (dt, yaw, pitch) => {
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
