"use strict";
/* Climbing, worked out live. No page and no graphics in here, like person.js, which it stands on: `Climb.make(guy, wall)`, then step(seconds, want) and pose().

   Ric, 2026-12-30: "generate a procedural animation using spring physics/sine waves to do climbing animations", then "Build it". Nothing is played back. Each hand and foot goes to a real hold,
   his body is carried by springs, and the arms and legs are worked out from where those are. It began as a ladder, opposite hand and foot together on a beat. Since 2026-12-31 (Ric: "Offwidth,
   chimney and fist climbing shouldn't share that same movement cycle") a move is load, push, reach, settle: his weight goes to where what stays on can hold it (climb-load.js), he waits until it
   does, his legs lift him, and then the hand goes. How long each part takes comes from how far it has to go. Wide cracks each have their own order (`WORK`). Only easy ground keeps the diagonal pair.

   Metres, in the wall's own frame, which is his: Z up, the rock is toward -Y, his left is +X. The game turns that to face whichever wall he is on.
   wall: { y(x, z): where the rock's face is; near(x, z, r): holds within r, each { x, y, z }, the point on top that fingers and toes go to }. */
const Climb = (() => {
  const { qmul, turn, about, slerp, between, conj, ease } = typeof Person === "object" ? Person : require("./person.js"), Fingers = typeof Hands === "object" ? Hands : require("./hands.js");
  const Load = typeof ClimbLoad === "object" ? ClimbLoad : require("./climb-load.js");
  const Joints = typeof Limits === "object" ? Limits : typeof module === "object" ? require("./limits.js") : null;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], long = (a) => Math.sqrt(a[0] * a[0] + a[1] * a[1] + a[2] * a[2]), unit = (a) => mul(a, 1 / (long(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const dot4 = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3], smooth = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], rad = Math.PI / 180;
  const NAMES = ["hand_l", "hand_r", "foot_l", "foot_r"], PAIRS = [["foot_l", "hand_r"], ["foot_r", "hand_l"]], sideOf = (n) => (n.endsWith("_l") ? 1 : -1);

  const TIME = 0.6, FAST = 0.40, UP = 0.46, ACROSS = 0.27;                    // seconds a step takes, and hurried; how far one carries him, up and sideways
  const DRIVE = 0.80, OFF = 0.50, CLOSE = 0.40;                                          // how much of the climbing is in the push; how far his hips hang from the rock, and how close he pulls them in to reach further
  const HANDS = 0.72, FEET = 0.775, WIDE = { hand: 0.18, foot: 0.115 };    // the middle of his hands above his hips, of his feet below them, and how far each is out to its side
  const UP_H = 0.92, DOWN_F = 0.64;                                        // on the face: the middle of his hands above his hips, near the end of his arms, and of his feet below them, with his legs folded under him
  // The numbers behind how he flows from move to move (2026-12-31, all tried against the climbing tests together: change one and run them). arm: his reach on the face; up, down, step, across: how far apart he picks holds; hang, low, out: how he hangs from straight arms; flow, wide, body: how quickly his hips follow where they are going, on the face and thin cracks, in offwidths, in chimneys; drop: degrees his hip turns in as he pulls; apart, gap, side, over, bent, heel: his legs clear of each other; the rest, how fast a knee or a small correction may go
  const K = { arm: 0.74, up: 0.08, down: 0.06, hang: 1.14, low: 0.44, give: 0.6, step: 1.15, open: 0.86, lock: 0.6, held: 0.66, flow: 8, far: 0.09, drop: 40, apart: 100000, gap: 0.22, side: 0.25, out: 0.04, plan: 0.97, across: 0.29, knee: 0.16, kick: 0.03, pull: 0.014, shove: 0.02, most: 0.009, gap2: 0.26, wide: 6, entry: 25, body: 7, brake: 0.02, line: 0.4, over: 0.07, bent: 0.985, heel: 30, bent2: 0.95, ease: 0.4, more: 0.03, legs: 0.01,
    firm: 25, tense: 1.6, folds: 0.84, brings: 0.22, lifts: 0.9, pulled: 0.15, carry: 9, leak: 0.8, heave: 14, quick: 0.9, room: 9, swivel: 4, pivot: 62, rise: 0.30, lead: 0.76, top: 7, again: 0.6, sharp: 0.62, after: 0.54, latest: 0.62, steep: 1, brisk: 0.95, careful: 1.08, long2: 0.975, long3: 0.985, lengthen: 2.5, loosen: 3, tire: 12, cuts: 4, fold: 0.6, tuck: 0.14, swing: 1.5, dip: 0.07, wind: 0.3, drive: 0.36, flight: 0.28, rope: 0.78, taut: 11, parts: 0.16, legs_: 7, again_: 0.24, plants: 0.5, pulls: 7, leap: 1.9, below: 0.28, gather: 0.42, round: 0.18, limp: 0.18, ready: 0.95, fling: 2.3, clear: 0.42, lean: 0.28, stagger: 0.3, splay: 0.6, near: 0.03, flag: 2, trail: 0.86, back: 0.15, sink: 0.1, long: 0.2, tall: 0.1, squat: 0.1, hangs: 2, slack: 1.05, sag: 0.1, let: 0.9, spare: 0.15, length: 0.05, yield: 200, spring: 8, lift: 0.35, settle: 4, haul: 1.2, relax: 0.4, from: 8, stretch: 0.1 };      // on open rock (2027-01-01): what is short draws his hips after it at firm a second, never faster than quick nor gathering speed faster than heave; room, how quickly they make way for a knee; swivel, how quickly a hip turns in; pivot, degrees the shoe under it turns on its toe; rise, metres a second his hips make in a reach, which gives it its time; lead, how much of a reach they have done their part in: they go first and the hand comes after, and sharp is the same on hard ground; after and latest, the least and the most of a reach his hand stays behind for while his hips go; steep, the share of that on hard ground, where he needs both hands longer; brisk and careful, how long a reach takes on easy and on hard ground beside what its distance says; again, how much of a turn is left for the second hand of two when no foot has moved between them
  const LEG = 0.90, ARM = K.arm, NEAR = 0.45;                              // the furthest an ankle gets from its hip and a grip from its shoulder; and the nearest that ankle, a knee bent about 120 degrees
  const HIP = [0.113, 0.01, -0.012], SHOULDER = [0.20, -0.03, 0.50], ANKLE = [0, 0.20, 0.08], TOES = [0, 0.15, 0.166];      // near enough, from his hips; and his ankle from where he stands, flat, and up on his toes

  const stretched = (l) => ease((l / LEG - 0.70) / 0.29);                   // he comes up on to his toes as the leg gets long: it is the end of the push, and the last 8 cm of it

  /** A number on a spring: it is pulled to where it should be, goes a little past, and settles. rate: how quick, turns a second x 6.28. loose: 1 never overshoots. */
  const spring = (at = 0) => ({ at, v: 0, go(to, rate, loose, dt) { this.v += (rate * rate * (to - this.at) - 2 * loose * rate * this.v) * dt; this.at += this.v * dt; return this.at; } });
  /** The turn that takes one pair of directions to another: a to a2, and b as near to b2 as that allows. */
  const facing = (a, b, a2, b2) => {
    const q = between(a, a2), axis = unit(a2), flat = (v) => unit(sub(v, mul(axis, dot(v, axis)))), u = flat(turn(q, b)), w = flat(b2); return qmul(about(axis, Math.atan2(dot(cross(u, w), axis), dot(u, w))), q);
  };

  /* A place for a hand or foot is a point; one that is not just a ledge or bare rock also carries `how`, which says all that is particular about it. Real crack climbers, looked at size by size (PERSON.md, "Cracks"):
       run, palm: which way the fingers point and the palm looks    wrist: the point is where his wrist goes, not what his fingers close on    shape: what his fingers do (hands.js)
       Q, ankle: how the foot is turned, and his ankle from the point    roll: how much further over a foot is as it goes in, with the knee dropped out, before it is rolled up to lock
       free, freeHeel: how the front and the back of a foot are turned as it goes into a crack, before he has stood on it
       pole: which way the elbow or knee goes; or only how far out to the side: wing for an elbow, drop for a knee    out: how far it must come straight out before it can go anywhere else; n: which way out is
       hip: [x, y] where it wants his hips, dz: how high above them it should be, turn: which way it wants him to face. His body goes where the four of them say between them, so he goes over from one kind of climbing to the next a limb at a time. */
  const JAM = 0.50, KIND = { jam: { up: 0.25, time: 0.95 }, wide: { up: 0.23, time: 2.0 }, body: { up: 0.25, time: 1.35 } }, FIST = 0.108, STACK = 0.145, WIDER = 0.185, fits = (w) => (w < WIDER ? "jam" : w < 0.38 ? "wide" : w < 1.15 ? "body" : null);
  const spun = (a, [x, y, z]) => [x * Math.cos(a) - y * Math.sin(a), x * Math.sin(a) + y * Math.cos(a), z];
  /** A ledge as a place: his whole hand over a deep one, his fingertips on a small one. */
  const ledge = (h) => Object.assign([h.x, h.y, h.z], { shape: h.deep < 0.050 ? "crimp" : "jug" });
  /** A hand jam for a crack this wide: how far his hand leans back until its knuckles are on one wall, and how far his fingers bend until their tips are on the other. Metres are his own fingers'. The thumb goes across his palm once there is room for it. */
  const cup = (w) => {
    const k = Math.round(clamp(w, 0.034, 0.09) * 250), name = "cup" + k, h = k / 500; if (Fingers.SHAPES[name]) return Fingers.SHAPES[name];
    const lean = Math.asin(clamp((h - 0.012) / 0.116, 0, 1)), off = (a) => { const [b, c] = [a + 13, a + 20].map((v) => v * rad); a *= rad; return (0.037 * Math.sin(a) + 0.031 * Math.sin(b) + 0.021 * Math.sin(c) + 0.007 * Math.cos(c)) * Math.cos(lean) - (0.116 + 0.037 * Math.cos(a) + 0.031 * Math.cos(b) + 0.021 * Math.cos(c) - 0.007 * Math.sin(c)) * Math.sin(lean); };
    let a = 0, b = 80; for (let i = 0; i < 20; i++) { const c = (a + b) / 2; if (off(c) < h - 0.001) a = c; else b = c; } return (Fingers.SHAPES[name] = { ...Fingers.SHAPES.cup, name, lean, bend: [[a, 13, 7], [a, 13, 7], [a, 15, 8], [a, 18, 10]], ...(w < 0.05 ? { thumb: Fingers.SHAPES.slot.thumb } : {}) });
  };
  const leant = (run, palm, a) => ({ run: add(mul(run, Math.cos(a)), mul(palm, -Math.sin(a))), palm: add(mul(palm, Math.cos(a)), mul(run, Math.sin(a))) });
  const footed = (Q, m, bend = 0) => { const heel = qmul(Q, about(X, bend * rad)); return { Q, heel, ankle: mul(add(turn(Q, [0, -0.070, -0.033]), turn(heel, [m * 0.003, -0.135, -0.066])), -1) }; };      // bend: how far the shoe folds across the ball of his foot

  /** How far over on its edge the front of his shoe is in a crack this wide, in degrees: 90 is sole flat to the side. A shoe is about 9.5 cm across and 5.5 thick there, and goes into rather less than that: rubber and foot give (shod(), and uJam where he is drawn). */
  const edged = (w) => { let a = 82; while (a > 35 && 0.095 * Math.cos(a * rad) + 0.055 * Math.sin(a * rad) < w * 1.15) a--; return w < 0.034 ? 60 : a; };
  /** A foot in a crack. It goes in on its edge, all of a piece, knee out; then he stands on it: the front stays wedged about as it went in, and the back of it turns up level under him, heel a little down. */
  const jammed = (m, a, w_) => { const f = footed(about(Y, m * a * rad), m), back = Math.max(a - 34, w_ < 0.05 ? 30 : w_ > 0.086 ? K.heel : 12), heel = qmul(about(Y, m * back * rad), about(X, -9 * rad)), free = about(Y, m * Math.min(84, a + 10) * rad); return { Q: f.Q, heel, free, freeHeel: free, ankle: mul(add(turn(f.Q, [0, -0.070, -0.033]), turn(heel, [m * 0.003, -0.135, -0.066])), -1) }; };

  /** Where hand or foot n goes in crack c at height z. f: which way he faces if he has to turn side-on, 1 to his left (his right side is in then). front: in a chimney, on the wall he faces. */
  function into(wall, c, n, z, kind, f, front, stem) {
    const m = sideOf(n), foot = n.startsWith("foot"), w = c.wide(z), h = w / 2, x = c.x(z), y = wall.y(x, z); if (w < 0.012 || fits(w) !== kind) return null; const give = (p, how) => { p.how = { kind, c, foot, ...how }; return p; };
    if (kind === "jam") {
      const hip = [x, y + JAM], base = { hip, turn: 0, n: Y };
      if (foot && w >= FIST) { const a = Math.asin(clamp((w - 0.085) / 0.27, 0.06, 0.5)), Q = qmul(about(Z, m * a), about(X, -5 * rad)), free = qmul(about(Z, m * a * 0.3), about(Y, m * 30 * rad)); return give([x + m * (h - 0.046), y - 0.215, z], { ...base, ...footed(Q, m), free, freeHeel: free, drop: 0.55, dz: -0.72, out: 0.23, fit: "heel to toe" }); }      // wider than his shoe: all of it goes in, and he turns it till the heel is on one side and the toe on the other
      if (foot) { const deep = w < 0.020 ? -0.025 : w < 0.034 ? -0.012 : w < 0.05 ? 0.018 : 0.115, a = edged(w); return give([x - m * (w < 0.034 ? 0.022 : w < 0.05 ? 0.030 : 0.037) * Math.sin(a * rad), y - deep, z], { ...base, ...jammed(m, a, w), drop: 0.65, dz: -0.72, out: Math.max(0.03, deep + 0.03), fit: "toes" }); }
      if (w < (wall.ringlocks ? 0.029 : 0.034)) return give([x, y + (w < 0.020 ? 0.132 : 0.108), z], { ...base, wrist: true, ...leant(unit([0, -0.86, 0.51]), [m, 0, 0], 2.5 * rad), shape: "lock", pole: [m * 1.10, 0.45, -1], dz: 0.70, out: 0.085, fit: "finger" });      // thumb down, the elbow brought down after to twist them tight
      if (wall.ringlocks && w < 0.038) return give([x - m * 0.009, y + 0.074, z], { ...base, wrist: true, run: unit([0, -0.82, 0.57]), palm: [m, 0, 0], shape: "ring", pole: [m * 0.90, 0.45, -1], dz: 0.70, out: 0.095, fit: "ring lock" });
      if (w < 0.086) { const c = cup(w); return give([x + m * 0.012 * clamp(Math.min(w - 0.044, 0.085 - w) / 0.012, 0, 1), y + 0.012, z], { ...base, wrist: true, ...leant(unit([0, -0.70, 0.71]), [-m, 0, 0], c.lean), shape: c.name, pole: [m * 0.3, 0.45, -1], dz: 0.70, out: 0.09, fit: "hand" }); }      // thumb up and folded into the palm
      // Too wide for a fist: both hands at once, back to back with the thumbs up and his wrists crossed, each palm on the wall across from its own arm. Wider again, his right hand is a fist and the left fills what that leaves
      if (w >= FIST) {
        const two = w < STACK, own = two ? h - 0.013 : m > 0 ? w - 0.111 : 0.098, at = x - m * (h - own / 2 - (two ? 0.004 : m > 0 ? 0.022 : 0)), up = z + m * 0.022, stack = { ...base, wrist: true, stack: true, z, pole: [m * 0.85, 0.35, -1], dz: 0.70, out: 0.10 };
        if (!two && m < 0) return give([at, y + 0.005, up], { ...stack, run: unit([0, -0.80, 0.60]), palm: unit([0, -0.60, -0.80]), shape: "fist", fit: "stacked fist" });
        const c = cup(own); return give([at, y + 0.005, up], { ...stack, ...leant(unit([0, -0.80, 0.60]), [-m, 0, 0], c.lean), shape: c.name, fit: "stacked hand" });
      }
      return give([x, y + 0.005, z], { ...base, wrist: true, run: unit([0, -0.74, 0.67]), palm: unit([0, -0.67, -0.74]), shape: "fist", pole: [m * 0.45, 0.45, -1], dz: 0.70, out: 0.08, fit: "fist" });
    }
    const inside = m === -f; if (kind === "wide") {
      const base = { hip: [x - f * 0.02, y + 0.12], turn: f * 76 * rad, n: Y, out: 0 };
      if (foot) { const a = Math.acos(Math.min(1, w / 0.285)); return give([x + f * (h - 0.006), y - (inside ? 0.34 : 0.03), z], { ...base, ...footed(qmul(about(Z, Math.atan2(f * Math.cos(a), Math.sin(a))), about(X, -13 * rad)), m), pole: inside ? [f * 0.15, -1, 0.35] : [f * 0.8, 1, 0.3], dz: inside ? -0.75 : -0.77, fit: "heel and toe" }); }
      if (inside && w > 0.275) return give([x + f * (h - 0.035), y - (0.20), z], { ...base, wrist: true, run: unit([0, 0.6, 0.8]), palm: [f, 0, 0], shape: "flat", pole: [-f * (0.5), -1, 0.5], dz: 0.50, arm: true, fit: "chicken wing" });      // too wide for a straight arm to push across: elbow in first, the arm folded up tight, his palm on the wall before him and the back of his arm on the one behind
      if (inside) return give([x + f * (h - 0.035), y - 0.39, z], { ...base, wrist: true, run: unit([0, -0.97, 0.1]), palm: [f, 0, 0], shape: "flat", pole: [-f * 0.6, 0.1, -1], dz: 0.38, arm: true, fit: "arm bar" });
      return give([x + f * (h - 0.002), y - 0.030, z], { ...base, run: unit([-f * 0.50, -0.12, 0.86]), palm: unit([f * 0.1, -1, 0]), shape: "hook", pole: [f * 0.8, 0.8, -0.8], dz: 0.68, fit: "edge" });
    }
    if (stem) {      // on his way out of a chimney: in its mouth, facing in, a foot and a hand on each side
      const base = { hip: [x + stem * 0.10, y + 0.26], turn: 0, stem, n: [-m, 0, 0], out: 0 }; if (foot) return give([x + m * (h - 0.004), y - 0.07, z], { ...base, ...footed(about(Y, -m * 52 * rad), m), drop: 0.5, dz: -0.66, fit: "stem" });
      return give([x + m * (h - 0.03), y + 0.01, z], { ...base, n: Y, wrist: true, run: unit([0, -0.78, 0.62]), palm: [m, 0, 0], shape: "flat", wing: 1, dz: 0.32, fit: "palm" });
    }
    const hy = y - 0.40, s = front ? f : -f, base = { hip: [x - f * (h - 0.15), hy], turn: f * 90 * rad, front, n: [-s, 0, 0], out: 0 };
    if (foot) return give([x + s * (h - 0.004), hy + m * f * 0.105, z], { ...base, ...footed(qmul(about(Z, f * 90 * rad), about(X, (front ? -87 : 87) * rad)), m, 15), drop: 0.15, dz: front ? -0.32 : -0.70, near: 0.34, fit: front ? "foot in front" : "foot under him" });
    if (front) return w > 0.68 ? null : give([x + f * (h - 0.04), hy + m * f * 0.23, z], { ...base, wrist: true, run: unit([f * 0.05, 0, 0.95]), palm: unit([f, 0, -0.05]), shape: "flat", pole: [0, m * f * 0.9, -1], dz: 0.42, fit: "palm in front" });
    return give([x - f * (h - 0.035), hy + m * f * 0.27, z], { ...base, wrist: true, run: unit([-f * 0.05, m * f * 0.25, -0.95]), palm: unit([-f, 0, 0.05]), shape: "flat", pole: [f * 0.3, m * f, 0.4], dz: 0.06, fit: "palm behind" });
  }
  /** A hand round an upright edge: fingers behind it, thumb up, and his weight away from it. */
  const sidepull = (h) => { const m = h.side, p = [h.x + m * 0.004, h.y, h.z]; p.how = { kind: "face", fit: "sidepull", lean: -m, run: unit([m * 0.68, -0.22, 0.70]), palm: unit([-m * 0.15, -1, 0]), shape: "hook", pole: [m * 0.35, 0.5, -1] }; return p; };

  /** Contact geometry, shared by the planner and the movement studies. p is a rubber
      or finger contact, never an ankle or a wrist disguised as a contact. */
  function contact(h, n, technique = h.technique) {
    const m = sideOf(n), p = [h.x, h.y, h.z], foot = n.startsWith("foot");
    if (!foot) {
      if (technique === "gaston") p.how = { kind: "face", fit: "gaston", run: unit([-m * 0.95, -0.20, -0.12]), palm: [0, -1, 0], pole: [m, 0.35, 0.2], lean: m, shape: "hook", wing: 1.1 };
      else if (technique === "undercling") p.how = { kind: "face", fit: "undercling", run: [0, -0.25, -0.97], palm: [0, -1, 0], pole: [m * 0.25, 0.5, -1], shape: "jug" };
      else if (h.side) return sidepull(h);
      else { p.shape = h.deep < 0.05 ? "crimp" : "jug"; if (technique === "cross") p.how = { kind: "face", fit: "cross", shape: p.shape, wing: 0.25 }; }
      return p;
    }
    const kind = technique || "inside edge", yaw = (kind === "outside edge" ? -m * 35 : kind === "smear" ? m * 6 : m * 34) * rad;
    let Q = about(Z, yaw), site = [m * 0.003, -0.205, -0.099], pole = [m, -0.12, 0.30], bend = 0;
    if (kind === "heel hook") { Q = facing([0, -1, 0], Z, unit([m * 0.8, 0.12, 0.6]), Y); site = [-m * 0.044, 0.025, -0.030]; pole = [m * 0.8, -0.7, 0.6]; }
    else if (kind === "toe hook") { Q = qmul(about(Z, m * 18 * rad), about(X, -28 * rad)); site = [0, -0.205, 0.016]; pole = [m * 0.35, 0.35, 0.75]; }
    else if (kind === "smear") { Q = qmul(Q, about(X, 12 * rad)); bend = 8; pole = [m * 0.3, -1, 0.1]; }
    else if (kind === "outside edge") { Q = qmul(Q, about(Y, -m * 16 * rad)); pole = [-m * 0.25, -0.65, -0.5]; }
    else Q = qmul(Q, about(Y, m * 10 * rad));
    const f = footed(Q, m, bend); p.how = { kind: "face", fit: kind, ...f, site, ankle: mul(turn(f.heel, site), -1), pole, near: kind.includes("hook") ? 0.28 : 0.38, contact: true };
    return p;
  }

  function make(guy, wall, start = [0, 0], later = false) {      // later: whoever asked calls settle(ms) until it says true (climb-ready.js)
    const { id, offset, head } = guy, still = guy.at("stand", 0), fist = Fingers.make(guy), H0 = (b) => head[id[b]];
    // His hands as they were built: which way the fingers run, and which way the palm looks (the way the fingers already bend)
    const hands = Object.fromEntries(["_l", "_r"].map((s) => { const run = unit(sub(H0("middle_01" + s), H0("hand" + s))), curl = sub(H0("middle_03" + s), H0("middle_02" + s)); const palm = unit(sub(curl, mul(run, dot(curl, run)))), arm = unit(sub(H0("lowerarm" + s), H0("upperarm" + s))), fore = unit(sub(H0("hand" + s), H0("lowerarm" + s))); return [s, { run, palm, fore, elbow: unit(cross(arm, fore)) }]; }));
    for (const s of ["_l", "_r"]) { const b = fist.built[s]; Object.assign(hands[s], { run: b.run, palm: b.palm, thumb: b.thumb }); }      // the same three ways limits.js measures a wrist by
    let line = null, bound = false, allIn = false;      // allIn: all four have been in the crack, and none is on its way out
    const body = { p: [0, 0, 0], v: [0, 0, 0] }, S = {}; for (const k of ["jams", "trails", "roll", "yaw", "pitch", "side", "fold", "lookX", "lookZ", "lag", "sway", "knee_l", "knee_r", "pace", "turn", "deep", "techTurn", "techPitch", "hard", "ribTurn", "ribSide", "curl", "flow", "room", "top", "steep", "hung", "pivot_l", "pivot_r"]) S[k] = spring();
    S.hard.to = 0.45;
    let style = {}, manual = false;
    const limb = {}; let turnOf = 0, now = null, clock = 0, was = [0, 0, 0], stuck = false, steps = 0, seen = 0, face = 1, leave = 0, shy = null, held = 0;      // face: which way he turns in a wide crack; shy: the crack he has just climbed out of; held: seconds he has been told to go sideways in one

    /** Where his hips want to be for hands and feet at these places: between what his arms and his legs say, and never out of reach of either. */
    function rest(at) {
      let x = 0, z = 0, y = 0, lean = 0; for (const n of NAMES) { const p = at[n], h = p.how, foot = n.startsWith("foot"); x += (h?.hip ? h.hip[0] : p[0] - (cracked(at) ? sideOf(n) * WIDE[foot ? "foot" : "hand"] : 0)) * (foot ? 0.3 : 0.2); z += (p[2] - (h?.dz ?? (foot ? -FEET : HANDS))) / 4; if (h?.lean) lean += h.lean; }
      const T = turned(at), g = [x + clamp(lean, -1, 1) * 0.13, 0, z], free = NAMES.filter((n) => !at[n].how?.hip).length, own = NAMES.reduce((a, n) => a + (at[n].how?.hip ? at[n].how.hip[1] : 0), 0); y = (own + (free ? free * (lie(g[0], g[2]) + OFF) : 0)) / 4; g[1] = y;
      let q = g; for (let k = 0; k < 8; k++) { y = (own + (free ? free * (lie(q[0], q[2]) + OFF) : 0)) / 4; q[1] = clamp(q[1], y - (OFF - CLOSE), y + 0.04); for (const n of NAMES) { const e = tooFar(n, at[n], q, 0.995, T); if (e) q = add(q, mul(e, 0.6)); } } return q;
    }
    /** How far off the rock his hips must be for his knees to fit in front of him: a leg folded short sticks its knee out a long way, and only so much of that can go to the side. */
    function kneeRoom(at, g) {
      let most = 0; for (const n of ["foot_l", "foot_r"]) { const h = at[n].how; const jam = h?.kind === "jam", m = sideOf(n), a = add(at[n], h?.ankle || ANKLE), l = clamp(long(sub(a, add(g, [HIP[0] * m, HIP[1], HIP[2]]))), 0.3, 0.88), fold = Math.sqrt(Math.max(0, 0.445 * 0.445 - l * l / 4)); most = Math.max(most, 2 * (0.075 + (jam ? 0.65 : open_() ? mix(0.70, K.splay, S.steep.at) : 0.70) * fold) - (a[1] - wall.y(at[n][0], at[n][2]))); } return Math.min(most, 0.54);
    }
    /** Where his hips go on the face and in a crack too thin to get into. "hang": the arms long and the legs folded, which is how he rests and how he steps his feet up. "drive": stood up on his legs, hips in,
        for hand n to go. n: the hand or foot that is off. He is never pulled up by his arms: between the two it is the legs that lengthen. */
    const thin = (at) => NAMES.every((n) => { const k = at[n].how?.kind; return !k || k === "face" || k === "jam"; });
    function hips(at, mode, n, T = 0) {
      const [hl, hr, fl, fr] = NAMES.map((k) => at[k]), foot = n?.startsWith("foot"), m = n ? sideOf(n) : 0, jam = NAMES.filter((k) => at[k].how?.kind === "jam").length / 4, low = Math.min(hl[2], hr[2]), feet = (fl[2] + fr[2]) / 2, hands = (hl[2] + hr[2]) / 2, H = S.hard.at, wrists = ((hl.how?.kind === "jam") + (hr.how?.kind === "jam")) / 2, drive = mode === "drive", go = mode === "go";
      let x = (hl[0] + hr[0] + 1.2 * (fl[0] + fr[0])) / 4.4, z; for (const k of ["hand_l", "hand_r"]) if (at[k].how?.lean) x += at[k].how.lean * 0.09;
      if (n && !go) { const on = at[foot ? (m > 0 ? "foot_r" : "foot_l") : (m > 0 ? "foot_r" : "foot_l")]; x = mix(x, on[0], (foot ? 0.42 : 0.24) * (1 - 0.6 * jam)); if (!foot) x = mix(x, at[n][0], 0.22 * (1 - jam)); }      // over the foot that is to hold him, before anything leaves
      if (drive) z = clamp(at[n][2] - 1.06 - K.stretch * S.steep.at + (at[n].how?.kind === "jam" ? 0.09 : 0), feet + 0.62 - K.squat * S.steep.at, feet + 0.80); else if (go) z = (hands - UP_H + feet + DOWN_F) / 2 + wrists * 0.04; else z = clamp((low + hands) / 2 - mix(K.hang + K.sink * S.steep.at, 0.93, jam) + wrists * 0.09, feet + mix(K.low, 0.44, jam), feet + 0.74); if (go && jam === 1) z = Math.max(z, Math.max(fl[2], fr[2]) + 0.52);      // no knee fits between him and the rock lower than this with its foot jammed
      if (!drive && !go && jam === 0) z = Math.max(z, Math.max(fl[2], fr[2]) + 0.30);      // nor sit down past his own foot
      const under = (x) => Math.min(...["hand_l", "hand_r"].map((k) => (k === n && !go ? 99 : at[k][2] - (at[k].how?.fit === "finger" ? 0.64 : at[k].how?.kind === "jam" ? 0.48 : K.held) - 0.6 * clamp(0.20 - sideOf(k) * (at[k][0] - x), 0, 0.32)))); z = Math.min(z, Math.max(under(x), feet + 0.40));      // he does not climb past a hand he is still holding on with: his shoulder would be over his own wrist, and sooner for a hand in front of his face, whose elbow has to stay out to the side
      const out = mix(drive ? 0.27 : go ? 0.33 : 0.36 + K.out, drive ? 0.30 : 0.42, jam) + (drive ? -0.02 : 0.03) * H - K.near * S.steep.at + clamp(-(wall.angle || 0) * 0.005, -0.04, 0.10); let q = [x, 0, z]; if (!manual && fl.how?.hip && fr.how?.hip && fl.how.c.wide(fl[2]) > 0.05 && Math.abs(fl[2] - fr[2]) > 0.08) q[0] += K.over * (fl[2] < fr[2] ? 1 : -1);      // over his lower leg, whose knee has then room to open: straight up the crack its shin went through the shoe above it
      q[1] = lie(x, z) + out;
      for (let k = 0; k < 10; k++) { const y = lie(q[0], q[2]), room = kneeRoom(at, q); q[1] = clamp(q[1], y + Math.max(0.21, room), y + Math.max(out, room) + 0.10); let e = [0, 0, 0]; for (const j of NAMES) { const a = tooFar(j, at[j], q, at[j].how?.kind === "jam" ? (!manual && at[j].how.hip && (j === "foot_l" && fr.how?.hip && fl[2] < fr[2] - 0.08 || j === "foot_r" && fl.how?.hip && fr[2] < fl[2] - 0.08) ? (hl.how?.stack ? K.bent2 : K.bent) : 0.985) : K.plan, T); if (a) e = add(e, mul(a, 0.55)); } if (long(e) < 1e-4) break; for (let i = 0; i < 3; i++) q[i] += e[i]; q[2] = Math.min(q[2], Math.max(under(q[0]), feet + 0.40)); }
      if (!drive && !go && !manual && jam === 0 && S.steep.at > 0.5 && K.lean) for (let k = 0; k < 12; k++) { const g = [q[0], q[1] + K.lean * S.steep.at / 12, q[2]]; if (NAMES.some((j) => j !== n && tooFar(j, at[j], g, j.startsWith("hand") ? 0.985 : 0.97, T))) break; q = g; }      // and out from the rock until an arm is straight: with his feet up that is the only way one can be
      return q;
    }
    /** How far he may lean in with his hips at g: hips in, chest back, because his hands need the room between it and the rock to go past. On a slab he stands up straight over his feet, which is away from the rock. */
    const upright = (g) => Math.min(0, wall.angle || 0) * 0.8 * rad + Math.asin(clamp((g[1] - 0.03 - Math.max(wall.y(g[0], g[2] + 0.5), wall.y(g[0], g[2] + 0.75)) - 0.33 - K.back * S.steep.at) / 0.52, -0.5, 0.5));
    const settled = (at) => (thin(at) ? hips(at, "hang") : rest(at));
    const cracked = (at) => NAMES.some((n) => at[n].how?.hip), turned = (at) => NAMES.reduce((a, n) => a + (at[n].how?.turn || 0) * (at[n].how?.kind !== 'wide' || manual ? 0.25 : at[n].how.arm ? 0.6 : 0.4 / 3), 0);      // which way he faces: a quarter for each hand and foot, but in an offwidth it is the arm inside that needs him side-on, so he turns with it
    /** Which way and how far his hips must go for a hand or foot to reach, or for a leg, or the arm he is holding on with, not to be folded flat. T: how far round he is turned. */
    function tooFar(n, spot, g, most = 1, T = 0) {
      const m = sideOf(n), foot = n.startsWith("foot"), J = foot ? HIP : SHOULDER, tip = foot || manual || Math.abs(T) > 0.2 ? 0 : Math.min(5 * rad, upright(g)) - 4 * rad * S.deep.at, j = add(g, spun(T, [J[0] * m, J[1] - J[2] * Math.sin(tip), J[2] * Math.cos(tip)])), how = spot.how, t = foot && !how ? stretched(long(sub(add(spot, ANKLE), j))) : 0, w = sub(foot ? add(spot, how ? how.ankle : ANKLE.map((v, i) => mix(v, TOES[i], t))) : spot, j), l = long(w), far = (foot ? (how ? 0.88 : LEG) : how?.kind === "jam" ? 0.54 : how?.fit === "palm" || how?.arm ? 0.49 : how?.wrist ? 0.515 : how ? 0.595 : bound || cracked(limbsAt) ? 0.625 : ARM + K.length * S.steep.at) * most, near = how?.near ?? (foot ? NEAR : manual || how?.kind === "body" || how?.arm ? 0 : Math.abs(T) > 0.2 && (!how || how.kind === "face") ? 0.4 : 0.33); return l > far ? mul(w, (l - far) / l) : l < near ? mul(w, (l - near) / l) : null;
    }
    const limbsAt = { get hand_l() { return limb.hand_l.p; }, get hand_r() { return limb.hand_r.p; }, get foot_l() { return limb.foot_l.p; }, get foot_r() { return limb.foot_r.p; } };      // half in a crack he is square to it, and has not the whole of his arm
    const lie = (x, z) => { let sum = 0, top = -9; for (const [a, b] of [[0, 0], [0, 0.45], [0, -0.45], [0.22, -0.05], [-0.22, -0.05], [0, 0.22]]) { const y = wall.y(x + a, z + b); sum += y / 6; top = Math.max(top, y); } return mix(sum, top, 0.6); };      // the rock he lies along: mostly by what sticks out furthest, or his knees go into it
    /** The way of a hand into or out of a crack wide enough for his arm. Straight there it goes through his own shoulder, and the elbow whips round. It comes back toward his chest with the elbow low, goes round
        in front of him, turned as he is at the time, and reaches from there; in and out of the crack itself it goes in a line. */
    const chests = {}, swung = (l, n, w) => {
      const m = sideOf(n), { at, Q } = chests[n], ha = l.from.how, hb = l.to.how, line = (p, how) => (how?.arm ? add(p, [0, 0.27, -0.10]) : how?.hip ? add(p, mul(how.n, 0.05)) : add(p, [0, 0.05, 0])), A = line(l.from, ha), B = line(l.to, hb), t0 = ha?.arm ? 0.246 : 0.10, t1 = hb?.arm ? 1 - 0.246 : 0.88;
      if (w <= t0) return add(l.from, mul(sub(A, l.from), smooth(w / t0))); if (w >= t1) return add(B, mul(sub(l.to, B), smooth((w - t1) / (1 - t1))));
      const k = smooth((w - t0) / (t1 - t0)), front = add(at, turn(Q, mul(unit([m * 0.5, -1, -0.6]), 0.36))), a = 1 - k, by = 2 * a * k, near = 1 - 0.75 * Math.exp(-((long(sub(B, A)) / 0.2) ** 2)); return add(add(mul(A, a * a + by * (1 - near) / 2), mul(B, k * k + by * (1 - near) / 2)), mul(front, by * near));
    };
    const spots = () => Object.fromEntries(NAMES.map((n) => [n, limb[n].p]));

    /** How far short the worst of them is when his hips are at g: a hand and a foot can each be in reach and still pull him two ways. */
    const strain = (at, g) => Math.max(...NAMES.map((n) => { const e = tooFar(n, at[n], g, n.startsWith("hand") && !at[n].how?.hip && !manual ? Math.min(1, K.plan + 0.015) : 1, turned(at)); return e ? long(e) : 0; }));

    /** The best few holds for a hand or foot near where it would like to be, best first. A foot with none stands on the bare rock; a hand with none has nowhere to go. */
    function pick(n, want, g, at, wide) {
      const m = sideOf(n), foot = n.startsWith("foot"), other = at[n.slice(0, 5) + (m > 0 ? "r" : "l")], over = at[(foot ? "hand" : "foot") + n.slice(4)]; const all = [];
      for (const h of wall.near(want[0], want[2], foot ? Math.min(wide, 0.26) : wide)) {
        if (h.side && (foot || h.side !== m)) continue; const across = m * (h.x - other[0]), far = Math.abs(h.z - other[2]); if (across < (far > 0.3 ? -0.04 : 0.09) || (foot ? over[2] - h.z < 0.55 : h.z - over[2] < 0.55) || tooFar(n, [h.x, h.y, h.z], g, 0.99, turned(at) / 2)) continue;
        const c = Math.hypot((h.x - want[0]) * 1.25, h.z - want[2]); all.push({ p: foot ? contact(h, n) : h.side ? sidepull(h) : ledge(h), hold: h, cost: c - (h.side ? 0.03 : 0) + (foot ? 0 : 2 * Math.max(0, g[2] + 0.72 - h.z)) });
      }
      if (all.length || !foot || want[2] < 0.03) return all.sort((a, b) => a.cost - b.cost).slice(0, 4);
      const x = m * (want[0] - other[0]) < 0.09 ? other[0] + 0.09 * m : want[0], p = contact({ x, y: wall.y(x, want[2]) + 0.006, z: want[2] }, n, "smear"); return wall.crack?.(x, want[2])?.off < 0.03 || tooFar(n, p, g, 0.99) ? [] : [{ p, hold: null, cost: 0.2 }];
    }

    /** The crack he should be in: the one he is in, or one close enough to pull himself into. */
    function seek(way, g) {
      const mine = NAMES.map((n) => limb[n].p.how).find((h) => h?.hip)?.c, near = wall.crack?.(g[0], g[2]); if (!near) return null; const c = near.c, kind = fits(c.wide(g[2])), side = c.x(g[2]) - g[0];
      if (shy && (shy !== c || near.off > 0.75 || Math.abs(way[1]) > 0.8 && near.off > 0.45)) shy = null;
      if (!kind || shy === c || near.off > (mine === c ? 0.9 : kind === "body" ? 0.52 : 0.55) || (mine !== c && way[0] * side < -0.3)) return null;      // too far, or he is on his way past it
      if (Math.abs(way[0]) <= 0.75 || mine !== c) leave = 0; else if (held > 0.9) leave = Math.sign(way[0]);
      if (leave) { if (kind === "body" && !NAMES.every((n) => limb[n].p.how?.stem === leave)) return { c, kind, stem: leave }; shy = c; held = leave = 0; return null; }      // told to go sideways for a good while: out he comes
      if (mine !== c) { face = side < 0 ? 1 : -1; held = 0; }
      const door = kind === "body" && NAMES.some((n) => !limb[n].p.how?.hip); return { c, kind, stem: door ? 1 : undefined };      // into a chimney by its mouth: a foot and a hand on each side, and then he turns in
    }
    /** The next hand and foot in a crack. It goes on past where he can see, so there is nothing to search for: only how far. */
    function planIn(way, at, g, fast) {
      const to = seek(way, g); if (to?.kind === "jam" && thin(at)) { if (NAMES.every((n) => at[n].how?.c === to.c) && Math.abs(way[1]) < 0.25) return { rest: true }; const go = Math.abs(way[1]) < 0.25 ? [way[0], 0] : [0, Math.sign(way[1])], p = planFace(go, at, fast, to) || planFace(go, at, fast, to, true); if (p) return p; }
      if (to?.kind === "jam" && NAMES.every((n) => at[n].how?.c === to.c)) { const p = inside(to, way, at, g); if (!p?.pair) return p; const next = { ...at, ...Object.fromEntries(p.pair.map((n) => [n, p.got[n].p])) }; const open = Math.min(next.hand_l[2], next.hand_r[2]) - Math.max(next.foot_l[2], next.foot_r[2]); return open > (strain(next, hips(next, "go")) < 0.045 ? 0.95 : 1.15) ? p : null; }      // a jam that would fold him up is worse than none
      if (!manual && to && !leave && to.stem === undefined && to.kind !== "jam" && Math.abs(way[1]) > 0.25 && NAMES.every((n) => at[n].how?.c === to.c && at[n].how.kind === to.kind && at[n].how.stem === undefined)) { const p = worked(to, Math.sign(way[1]), at, fast); if (p) return p; }
      return to && (inside(to, way, at, g) || (to.stem === 1 && !leave && inside({ ...to, stem: undefined }, way, at, g)) || null);
    }
    /* Cracks he is inside of. Not a ladder: he sets his legs one at a time while his arms and back hold him and he goes nowhere, then the height comes at once, out of his legs, and his arms follow.
       Down is the same backwards. Each kind has its own order, its own size of surge and its own time for each part (seconds: a foot, the surge, the arm inside or a palm, the other hand).
         bar      an arm straight across, pushing. A long step with the outside foot, then two short pushes off it, and his inside leg, which has only the crack to bend in, is drawn up after each
         wing     the arm folded and wedged is a rest more than a push: he curls up under it, and then one quick push
         squeeze  no room to bend a knee far: little wriggles, both feet and then up
         chimney  a foot goes across to the front wall and the other back under him, his palms press down behind, both together, and his back slides up the wall */
    const WORK = { bar: { rise: 0.26, parts: 2, foot: 0.38, surge: 0.27, arm: 0.54, hand: 0.50, curl: 0.13 }, wing: { rise: 0.17, parts: 1, foot: 0.30, surge: 0.26, arm: 0.46, hand: 0.42, curl: 0.16 }, squeeze: { rise: 0.15, parts: 1, foot: 0.27, surge: 0.36, arm: 0.28, hand: 0.28, curl: 0.05 }, chimney: { rise: 0.22, parts: 1, foot: 0.52, surge: 0.62, arm: 0.36, hand: 0.36, curl: 0.10 } };
    let cyc = null;
    function worked(to, up, at, fast) {
      const { c, kind } = to, w = c.wide(body.p[2]), how = kind === "wide" ? (w > 0.275 ? "wing" : "bar") : w < 0.56 ? "squeeze" : "chimney", M = WORK[how], parts = how === "wing" && up < 0 ? 2 : M.parts, part = M.rise / parts, [inner, outer] = face > 0 ? ["_r", "_l"] : ["_l", "_r"], drawn = kind === "wide" ? "foot" + inner : null, arms = how === "chimney" ? ["hand" + inner] : ["hand" + inner, "hand" + outer];
      if (!cyc || cyc.c !== c || cyc.how !== how || cyc.up !== up || Math.abs(sent[2] - cyc.at) > 0.10) cyc = { c, how, up, i: 0, at: sent[2], fresh: up > 0 };
      for (let tries = 0; tries < 16; tries++) {
        if (cyc.i === 0) {
          const lead = at.foot_l.how.front ? "foot_r" : "foot_l", feet = [lead, lead === "foot_l" ? "foot_r" : "foot_l"], pushes = Array.from({ length: parts }, () => (!drawn ? ["surge"] : up > 0 ? ["surge", drawn] : [drawn, "surge"])).flat();
          cyc.swap = how === "chimney" ? { [feet[0]]: true, [feet[1]]: false } : {}; cyc.to = sent[2] + M.rise * up;
          if (drawn) cyc.order = up > 0 ? [...(cyc.fresh ? [drawn] : []), "foot" + outer, ...pushes, ...arms] : [...arms, ...pushes, "foot" + outer];
          else cyc.order = cyc.fresh && how === "chimney" ? [arms[0], "surge", arms[0]] : up > 0 ? [...feet, "surge", ...arms] : [...arms, "surge", ...feet];
          cyc.fresh = false;
        }
        const n = cyc.order[cyc.i], left = cyc.order.slice(cyc.i + 1).includes("surge"), z = sent[2]; cyc.i = (cyc.i + 1) % cyc.order.length;
        for (const k of [1, 0.75, 0.5, 0.3]) {
          const base = { d: [0, up], s: 0, kind, from: sent.slice(), how };
          if (n === "surge") { const end = rest(at); end[2] = z + part * k * up; if (strain(at, end) > 0.035) continue; cyc.at = end[2]; const t = (up > 0 ? M.surge : M.surge * 1.15) * (fast ? 0.75 : 1), via = add(base.from, [0, 0, -0.012 * up]); return { ...base, pair: [], got: {}, via, end, single: "surge", time: t, off: 0.22, on: 0.90, curl: (kind === "body" ? 0.8 : -0.5) * M.curl }; }
          const foot = n.startsWith("foot"), hand = !foot, a = foot ? into(wall, c, n, z, kind, face, cyc.swap[n] ?? false) : into(wall, c, n, z, kind, face, true) || into(wall, c, n, z, kind, face, false); if (!a) continue;
          // Where his hips will be when it is wanted: a push from now for the leg he draws up, the end of the round for anything else that goes before the push, and here for what comes after
          const hips_ = n === drawn ? (up < 0 && left ? z - part * k : z) : left && !(up > 0 && hand) ? z + (cyc.to - z) * k : z; let h = hips_ + a.how.dz + (n === drawn && how === "wing" ? (up > 0 ? 0.02 : -0.06) : 0) + (how === "chimney" && hand && !a.how.front ? M.rise - 0.02 : 0); if (foot && kind === "body") h = Math.min(h, z - (how === "squeeze" ? 0.56 : 0.40));
          const p2 = into(wall, c, n, h, kind, face, hand ? a.how.front === true : a.how.front) || into(wall, c, n, h, kind, face, false); if (!p2) continue; if (Math.abs(p2[2] - at[n][2]) < 0.04 && p2.how.front === at[n].how.front) break;
          const mate = how === "chimney" && hand ? (n === "hand_l" ? "hand_r" : "hand_l") : null, p3 = mate && (into(wall, c, mate, h, kind, face, p2.how.front) || into(wall, c, mate, h, kind, face, false)); if (mate && !p3) continue;
          const next = { ...at, [n]: p2, ...(mate ? { [mate]: p3 } : {}) }, end = rest(next); end[2] = z; if (strain(next, end) > 0.035) continue; cyc.at = z; const t = (foot ? M.foot : n === "hand" + inner ? M.arm : M.hand) * (fast ? 0.75 : 1);
          return { ...base, pair: mate ? [n, mate] : [n], got: { [n]: { p: p2, hold: null }, ...(mate ? { [mate]: { p: p3, hold: null } } : {}) }, via: sent.slice(), end, single: foot ? "foot" : "hand", time: t, off: 0.12, on: 0.92, curl: foot ? M.curl : 0.3 * M.curl };
        }
      }
      cyc = null; return null;
    }
    function inside(to, way, at, g) {
      const { c, kind, stem } = to, up = Math.abs(way[1]) > 0.25 ? Math.sign(way[1]) * Math.min(1, Math.abs(way[1]) * 1.3) : 0, inIt = (n) => at[n].how?.c === c && at[n].how.kind === kind && at[n].how.stem === stem, all = NAMES.every(inIt); if (all && !up) return { rest: true };
      const near = Math.sign(c.x(g[2]) - g[0]) || 1, behind = (n) => { const h = at[n].how; return inIt(n) ? (at[n][2] - g[2] - h.dz) * up : -1 - (sideOf(n) === near ? 0.2 : 0); }, trail = (pair) => pair.reduce((a, n) => a + behind(n), 0);
      const goal = (n, k) => {
        const other = at[n.slice(0, 5) + (sideOf(n) > 0 ? "r" : "l")], was = at[n].how, across = other.how?.kind === "body" ? other.how.front : null, foot = n.startsWith("foot"); let front = foot ? (inIt(n) ? (was.front ? across !== true : true) : across === null ? sideOf(n) === -face : !across) : true;      // the foot under him goes to the front; the one in front goes back under him if the other is there to hold him
        // a foot across a chimney stays below his hips: level with them it has nothing to push down on
        if (foot && kind === 'body' && !manual && c.wide(g[2]) < 0.56) front = false;      // a squeeze: no room for a foot flat on the wall he faces, so both go back under him and his knees press forward
        const probe = (fr) => { const a = into(wall, c, n, g[2], kind, face, fr, stem); if (!a) return null; const tight = !manual && !stem && c.wide(g[2]) < 0.56 && kind !== 'jam'; let z = g[2] + up * (tight ? 0.15 : KIND[kind].up) * 1.5 * k + a.how.dz; if (foot && tight) z = Math.min(z, g[2] - 0.6);      // in a tight one he shuffles, his legs nearly straight: a foot brought up high needs more room for its knee than there is
          if (foot && kind === "body" && fr && !manual) z = Math.min(z, g[2] - 0.18); let p = into(wall, c, n, z + (up ? 0 : k), kind, face, fr, stem); if (p && kind !== "body" && other.how?.c === c && Math.abs(z - other[2]) < 0.15) p = into(wall, c, n, other[2] + 0.17 * (up < 0 || (up === 0 && z < other[2]) ? -1 : 1), kind, face, fr, stem); return p; };
        return (n.startsWith("hand") && probe(true)) || probe(foot ? front : false);
      };
      const turning = (pair) => (!manual && stem && NAMES.some((n) => at[n].how?.kind === 'body' && !at[n].how.stem && n.startsWith('hand')) && !inIt(face > 0 ? 'hand_l' : 'hand_r') && !pair.includes(face > 0 ? 'hand_l' : 'hand_r') ? 9 : 0),      // out of a chimney the hand on the side he is facing goes first: the other would have to reach the far wall behind his own back
        pairs = PAIRS.slice().sort((a, b) => turning(a) + trail(a) - turning(b) - trail(b)), tries = [...pairs, ...NAMES.slice().sort((a, b) => behind(a) - behind(b)).map((n) => [n])];
      for (const pair of tries) for (const k of up ? [1, 0.75, 0.5, 0.25] : [0, 0.12, -0.12, 0.24, -0.24]) {
        if (!manual && !up && pair.length === 1 && pair[0] === lastIn && at[lastIn].how?.c === c) continue;      // not the foot he has just put there: that way he shuffles it from wall to wall and never gets in
        const got = {}, next = { ...at }; let ok = true; for (const n of pair) { const p = goal(n, k); if (!p) { ok = false; break; } got[n] = { p, hold: null }; next[n] = p; } if (!ok) continue;
        const end = rest(next), fresh = pair.some((n) => !inIt(n)), gain = (end[2] - g[2]) * up; if (strain(next, end) > (fresh ? 0.05 : 0.025) || (!fresh && gain < 0.03)) continue; if (PAIRS.includes(pair)) turnOf = PAIRS.indexOf(pair); return { pair, got, from: g, end, d: [0, up], s: 0, kind };
      }
      return null;
    }

    /** How hard the climbing is here, 0 to 1: how far it leans over him, and how little there is to hold. Easy ground he walks up, a hand and the far foot together; the harder it is the more he moves one thing
        at a time, feet first, slower, and with a hip turned in to the rock. */
    function hardness(at, g) {
      if (wall.grade !== undefined) return wall.grade; const lean = (wall.angle || 0) + Math.atan2(wall.y(g[0], g[2] + 0.7) - wall.y(g[0], g[2] - 0.7), 1.4) / rad; S.steep.to = open_() ? smooth((lean - K.from) / (26 - K.from)) : 0; const near = wall.near(g[0], g[2] + 0.6, 0.6), deep = near.length ? near.reduce((a, h) => a + (h.deep ?? 0.05), 0) / near.length : 0.03; return clamp(0.45 + lean / 45 + (0.05 - deep) * 14, 0, 1);
    }
    const footing = (h, n, how) => contact(h, n, how), bare = (x, z, n) => contact({ x, y: wall.y(x, z) + 0.006, z }, n, "smear");
    /** What hand or foot n can have near a point, best first: near where it would like to be, and big. */
    function holdsFor(n, want, at, reach, to, both) {
      if (to) {      // in a crack there is nothing to look for but how high: as near as may be to where he would like it, and not where the other hand or foot is
        const other = at[n.slice(0, 5) + (sideOf(n) > 0 ? "r" : "l")], in_ = other.how?.c === to.c, hand = n.startsWith("hand"), got = []; const by = Math.sign(want[2] - at[n][2]) || 1, places = [0, 0.05, -0.05, 0.10, -0.10, 0.16, -0.16, 0.22, -0.22].map((v) => want[2] + v); if (in_ && hand && other.how.stack) places.push(other.how.z); if (in_) places.push(...[0.30, 0.23, 0.16].map((v) => other[2] + by * v)); for (const z of places) { const pile = hand && to.kind === "jam" && to.c.wide(z) >= FIST; if (pile && in_ && other.how.stack ? !both && Math.abs(z - other.how.z) > 0.001 : in_ && Math.abs(z - other[2]) < 0.15) continue; const p = into(wall, to.c, n, z, to.kind, face, false); if (p) got.push({ p, hold: null, cost: Math.abs(z - want[2]) }); } return got;
      }
      const m = sideOf(n), foot = n.startsWith("foot"), other = at[n.slice(0, 5) + (m > 0 ? "r" : "l")], out = [], level = (z) => (open_() && !flagged(other) ? K.stagger * S.steep.at * Math.max(0, 1 - Math.abs(z - other[2]) / 0.22) : 0);      // not beside his other foot, as if on a shelf: above it or below it
      for (const h of wall.near(want[0], want[2], reach)) {
        if (h.side && (foot || h.side !== m)) continue; const across = m * (h.x - other[0]), apart = Math.abs(h.z - other[2]); if (across < (foot ? (apart > 0.35 ? 0.02 : 0.10) : apart > 0.25 ? -0.10 : 0.12)) continue;
        out.push({ p: foot ? footing(h, n) : h.side ? sidepull(h) : ledge(h), hold: h, cost: Math.hypot((h.x - want[0]) * 1.15, h.z - want[2]) - (h.deep || 0.05) * (foot ? 0.6 : 1.5) + (foot ? level(h.z) : 0) });
      }
      if (foot && want[2] > 0.03) { const x = m * (want[0] - other[0]) < 0.10 ? other[0] + 0.10 * m : want[0]; if (!(wall.crack?.(x, want[2])?.off < 0.03)) out.push({ p: bare(x, want[2], n), hold: null, cost: 0.12 + 0.10 * S.hard.at + level(want[2]) }); }
      return out.sort((a, b) => a.cost - b.cost).slice(0, 5);
    }
    /** The hand that has to come along when hand n moves: two hands stacked in a crack hold only as long as both are there, so he stands on his feet and moves the pair of them. */
    const piled = (at, n) => { const o = n === "hand_l" ? "hand_r" : n === "hand_r" ? "hand_l" : null; return o && at[n].how?.stack && at[o].how?.stack && at[n].how.c === at[o].how.c ? o : null; };
    /* Before anything lets go his weight goes to where the others can hold it. comOff: from his hips to his centre of mass, out of the last pose.
       Ric, 2026-12-31: "Shift his center of mass onto the supporting limbs before releasing a hand or foot." */
    let comOff = [0, -0.02, 0.18];
    const holding = (at, off, hip) => Load.solve(NAMES.filter((n) => !off.includes(n)).map((n) => ({ n, p: at[n] })), add(hip, comOff), backed(at, hip));
    /** In a chimney his back is on the wall behind him, and it is the other half of whatever his feet push against. */
    const backed = (at, hip) => { const c = NAMES.map((n) => at[n].how).find((h) => h?.kind === "body" && !h.stem)?.c; if (!c) return null; const on = (z, m) => [[c.x(hip[2] + z) - m * c.wide(hip[2] + z) / 2, hip[1], hip[2] + z], [m, 0, 0]]; return c.wide(hip[2]) < 0.56 ? [on(0.3, face), on(-0.35, -face)] : [on(0.3, face)]; };      // and in a tight one his knees are on the wall in front
    /** Hips to be at when `off` leave, starting from q: as far to the side as makes it easy for what stays on, and no further than it is worth. */
    function balanced(at, off, q) {
      let best = q, least = 1e9; for (const dx of [0, 0.04, -0.04, 0.08, -0.08, 0.12, -0.12, 0.17, -0.17]) {
        const g = [q[0] + dx, q[1], q[2]], pull = strain(at, g); if (pull > 0.03) continue; const r = holding(at, off, g), cost = 3 * r.short + 0.5 * r.work + Math.abs(dx) * 0.9 + pull * 8; if (cost < least) { least = cost; best = g; }
      } return best;
    }
    /** Seconds for each part of a move: getting his weight over and his legs under it, the reach, and settling on to the new hold. They come out of how far each has to go; nothing here is a beat. */
    function timed(p, shift, far, H, fast, rise = 0) { const k = (fast ? 0.66 : 1) * (open_() && !fast ? mix(K.brisk, K.careful, smooth((H - 0.5) / 0.5)) : 1), load = (0.05 + shift / mix(0.80, 0.55, H)) * k, hand = (0.16 + far / mix(1.8, 1.4, H)) * k, held = rise ? K.after * mix(1, K.steep, smooth((H - 0.5) / 0.5)) * ease(rise / 0.15) : 0, go = Math.max(hand * (1 - 0.45 * held) / (1 - held), rise / (K.rise * mix(5, 1.15, H)) * k); p.late = clamp(1 - hand / go, held, K.latest); const settle = (0.02 + 0.03 * H) * k, all = load + go + settle; p.lead = rise ? mix(K.lead, K.sharp, smooth((H - 0.5) / 0.5)) : 1; return Object.assign(p, { time: all, off: load / all, on: (load + go) / all }); }
    let flow = { p: start.length > 2 ? start.slice() : [start[0], 0, start[1]], v: [0, 0, 0] };      // where his hips are being drawn to, and how fast
    const holds_ = { hand_l: 1, hand_r: 1 };      // how long each hand has had its hold, 0 to 1
    const yields = { hand_l: 0, hand_r: 0 };      // and how much more it gives, for as long as his hand is short of the hold: the arm goes straight first
    const shrugs = () => [mix(0.86, K.slack, S.steep.at), mix(0.2, K.sag, S.steep.at), mix(0.15, K.relax, S.steep.at)];      // how long his arm is before the shoulder gives, and over how much
    const flagged = (p) => p.how?.fit === "flag";
    const open_ = () => !manual && !bound && !((wall.crack?.(body.p[0], body.p[2])?.off ?? 9) < 1.1) && NAMES.every((n) => !limb[n].p.how?.hip && !(limb[n].fly < 1 && (limb[n].to.how?.hip || limb[n].from.how?.hip))); let tug = [0, 0, 0], drift = [0, 0, 0], carry = [0, 0, 0];      // carry: what is short for longer moves the place he is making for, until nothing is; tug: how far and which way his hips are short of where his hands and feet need them; drift: how fast that is moving them
    let hung = 0, hungTo = [0, 0, -1], lastMoved = null, lastIn = null, shove = 0, sent = [0, 0, 0];      // sent: where his hips were last sent, before the small things added to it
    let sinceFlag = 9, sinceCut = 9, feetRun = 0, tired = 0, idle = 0, shook = "hand_l"; const hipsAt = {};

    /** A leg he does not need, for a reach on steep rock: the one across from the hand that goes comes off its hold and trails out to its own side, toe on the rock and no weight on it, so he does not swing off like a door.

        Only when the hand and foot that stay can hold him. Gives the place for its toe, and where his hips go first. */

    function flag(n, at, end, d, H) {

      if (!open_() || d[1] < 0.5 || S.steep.at < 0.5 || sinceFlag < K.flag) return null; const m = -sideOf(n), free = m > 0 ? "foot_l" : "foot_r"; if (flagged(at.foot_l) || flagged(at.foot_r)) return null;

      const on = at[m > 0 ? "foot_r" : "foot_l"], via = balanced(at, [n, free], add(sent, mul(sub(end, sent), K.lift))); if (strain(at, via) > 0.03 || holding(at, [n, free], via).short > K.spare) return null;

      for (const a of [38, 30, 46, 22]) {      // degrees out from straight down

        const hip = add(end, [HIP[0] * m, HIP[1], HIP[2]]), x = hip[0] + m * K.trail * 0.86 * Math.sin(a * rad), z = hip[2] - K.trail * 0.86 * Math.cos(a * rad), p = contact({ x, y: wall.y(x, z) + 0.006, z }, free, "inside edge"); p.how.fit = "flag"; p.how.load = false;

        if (Math.abs(z - on[2]) < 0.06 || m * (x - on[0]) < 0.22 || tooFar(free, p, end, 1) || tooFar(free, p, via, 1)) continue; return { n: free, p, via };

      } return null;

    }

    function planFace(d, at, fast, to, loose, high) {
      bound = !!to;      // on his way into a crack, or out of it
      const inIt = (n) => at[n].how?.c === to?.c, w = to && to.c.wide(body.p[2]), g = body.p, H = (S.hard.to = to ? clamp(w < 0.045 ? 0.75 : w < 0.078 ? 0.30 : 0.62, 0, 1) : hardness(at, g)), hands = (at.hand_l[2] + at.hand_r[2]) / 2, feet = (at.foot_l[2] + at.foot_r[2]) / 2, C = [(at.hand_l[0] + at.hand_r[0] + at.foot_l[0] + at.foot_r[0]) / 4, (hands - UP_H + feet + DOWN_F) / 2], wide = to ? { hand: 0.21, foot: 0.19 } : { hand: 0.23, foot: 0.24 }, tall = to ? 0 : 1;
      const home = (n) => (n.startsWith("foot") ? [C[0] + sideOf(n) * wide.foot, C[1] - DOWN_F - (K.down + K.tall * S.steep.at) * tall + (to ? 0.08 : 0)] : [C[0] + sideOf(n) * wide.hand, C[1] + UP_H + (K.up + K.long * S.steep.at) * tall - (to ? 0.09 : 0)]), lag = (n) => { const h = home(n); return (h[0] - at[n][0]) * d[0] + (h[1] - at[n][2]) * d[1] + (n.startsWith("foot") ? 0.06 : 0) - (n === lastMoved ? 0.12 : 0) + (flagged(at[n]) ? 1 : 0) + (to && !inIt(n) ? 5 + 0.3 * sideOf(n) * Math.sign(to.c.x(g[2]) - g[0]) + (n.startsWith("hand") ? 0.1 : 0) : 0); };      // the hand on that side first, then the rest of him, until he is in
      if (!line || Math.hypot(line.d[0] - d[0], line.d[1] - d[1]) > 0.1) line = { d: d.slice(), p: body.p.slice() }; const slant = !to && !manual && Math.abs(d[0]) > 0.3 && Math.abs(d[1]) > 0.3, on = [body.p[0] - line.p[0], body.p[2] - line.p[2]], along = on[0] * d[0] + on[1] * d[1], back = slant ? [0, 1].map((i) => clamp((along * d[i] - on[i]) * K.line, -0.12, 0.12)) : [0, 0];      // slantwise he keeps to the line he was asked for, and does not wander off up the nearest holds
      const order = NAMES.slice().sort((a, b) => lag(b) - lag(a)), far = Math.abs(d[1]) > 0.5 ? mix(0.36, 0.28, H) * (to ? 1 : K.step) * (to?.kind === 'jam' && w >= FIST ? 0.7 : 1) : to ? 0.27 : K.across, aim = (n, k) => { const h = home(n), f = far * k; return [h[0] + d[0] * f + back[0], 0, h[1] + d[1] * f + back[1]]; }, gain = (n, p) => (to && !inIt(n)) ? (n.startsWith("hand") && (p[2] - at[n][2]) * d[1] < -0.3 ? 0 : 1) : (p[0] - at[n][0]) * d[0] + (p[2] - at[n][2]) * d[1];
      // Nothing across his own body, and nothing down beside his ribs: there an arm has no strength and nowhere to put its elbow; nor a foot up by his hip
      const awkward = (next, q, n) => Math.max(next.foot_l[2], next.foot_r[2]) > q[2] - (to ? 0.42 : high ? K.tuck : 0.34) || ["hand_l", "hand_r"].some((k) => { const x = sideOf(k) * (next[k][0] - q[0]) - 0.20, z = next[k][2] - q[2] - 0.50; if (next[k].how?.kind === "jam") return z < (loose ? 0 : 0.10); return (n === k || !n) && (x < (next[k].how?.fit === "sidepull" ? 0 : -0.16) || z < 0.10) || z < -0.08 || x < -0.24; });
      const fits = (next, mode, n) => { const q = hips(next, mode, n); return strain(next, q) < (loose ? (to ? 0.050 : 0.034) : mix(0.022, 0.011, S.steep.at)) && !awkward(next, q, n) ? q : null; }, spread = (next) => { const lo = Math.max(next.foot_l[2], next.foot_r[2]), up = Math.min(next.hand_l[2], next.hand_r[2]); if (up - lo <= (to ? 0.62 : loose ? 0.72 : high ? K.fold : K.open)) return false; if (to) return loose || !inIt("foot_l") || !inIt("foot_r") || Math.abs(next.foot_l[2] - next.foot_r[2]) > (at.hand_l.how?.stack ? K.gap2 : K.gap);
        const l = next.foot_l, r = next.foot_r, [hi, m, under] = l[2] > r[2] ? [l, 1, r] : [r, -1, l], t = clamp((hi[2] - under[2]) / 0.75, 0, 1), shin = mix(under[0], g[0] - m * 0.113, t) - m * 0.10 * Math.sin(Math.PI * t); return m * (hi[0] - under[0]) > mix(K.side, 0.14, smooth((hi[2] - under[2] - 0.15) / 0.2)) && m * (hi[0] - shin) > 0.12; };      // and room between his legs: the higher foot clear of the other shin
      const pairUp = to ? fast && H < 0.7 : H < 0.42 || fast && H < 0.75; if (pairUp) for (const lead of order.slice(0, 2)) { const pair = PAIRS.find((q) => q.includes(lead)); for (const k of [1, 0.7, 1.3]) {
        const lists = pair.map((n) => holdsFor(n, aim(n, k), at, 0.24, to)), both = lists[0].flatMap((a) => lists[1].map((b) => [a, b])).sort((a, b) => a[0].cost + a[1].cost - b[0].cost - b[1].cost);
        for (const [a, b] of both) { if (gain(pair[0], a.p) < 0.10 || gain(pair[1], b.p) < 0.10) continue; const next = { ...at, [pair[0]]: a.p, [pair[1]]: b.p }; if (!spread(next)) continue; const end = fits(next, "go"); if (!end) continue; turnOf = PAIRS.indexOf(pair); return { pair, got: { [pair[0]]: a, [pair[1]]: b }, from: sent.slice(), via: balanced(at, [pair[0]], add(sent, mul(sub(end, sent), 0.35))), end, d, s: 0, ...timed({}, 0.06, 0.62, H, fast), stepped: true }; }
      } }
      if (high && sinceCut >= (high === 3 ? 0 : K.cuts) && S.steep.at > 0.7 && !at.hand_l.how && !at.hand_r.how) for (const n of order.filter((n) => n.startsWith("hand"))) {      // the next hold is further than he can reach standing still: he goes up off both feet, throws for it, catches it, and his feet come off and swing
        const o = n === "hand_l" ? "hand_r" : "hand_l"; const via = [1, 0.8, 0.6, 0.4, 0.2, 0].map((k) => add(sent, [0, -0.05 * k, 0.34 * k])).find((q) => strain(at, q) < 0.03) || sent.slice();
        const held = (next, q, k) => { q = q.slice(); for (let i = 0; i < 24; i++) for (const j of [n, o]) { const a = tooFar(j, next[j], q, k); if (a) q = add(q, mul(a, 0.6)); } return [n, o].some((j) => long(tooFar(j, next[j], q, k + 0.02) || [0, 0, 0]) > 0.015) ? null : q; };
        for (const k of [1, 0.8, 1.3]) for (const a of holdsFor(n, aim(n, k), at, 0.34, to)) { if (a.p.how || gain(n, a.p) < 0.25) continue; const next = { ...at, [n]: a.p }, caught = held(next, via, 0.88); if (!caught || long(sub(caught, via)) > 0.34) continue;
          const mx = (next.hand_l[0] + next.hand_r[0]) / 2, mz = (next.hand_l[2] + next.hand_r[2]) / 2, low = held(next, [mix(caught[0], mx, 0.7), caught[1] + 0.18, Math.min(caught[2], mz - 1.05)], 0.97); if (!low) continue;
          for (const r of [-1.25, -1.40, -1.10]) { const put = (f, w_) => holdsFor(f, [mx + sideOf(f) * 0.25, 0, mz + r + w_], next, 0.34, to).filter((b) => b.p[2] > at[f][2] - 0.05); for (const w_ of [0.1, -0.1]) for (const b of put("foot_l", w_)) for (const c of put("foot_r", -w_)) { const all = { ...next, foot_l: b.p, foot_r: c.p }; if (!spread(all)) continue; const end = fits(all, "hang"); if (!end || Math.max(b.p[2], c.p[2]) > end[2] - K.below) continue;
            return { pair: [n, "foot_l", "foot_r"], got: { [n]: a, foot_l: b, foot_r: c }, from: sent.slice(), via, caught, swing: low, end, d, s: 0, single: "throw", gone: true, twist: 0, time: 2.5, off: 0.30, on: 0.95, lead: 1 }; } } }
      }
      if (high > 1) return null;
      // Stretched out, he does not sink on to his arms to move a foot: he stays where he is and brings it up
      for (const wideOf of [0.24, 0.42]) for (const n of high ? order.filter((n) => n.startsWith("foot")) : order) for (const k of to ? [1.3, 1, 0.7, 0.4] : high ? [1.35, 1, 1.7, 0.7] : [1, 0.7, 1.35, 0.4]) for (const a of holdsFor(n, aim(n, k), at, wideOf, to, piled(at, n))) {
        if (gain(n, a.p) < (flagged(at[n]) ? -0.05 : loose ? 0.05 : 0.09)) continue; const foot = n.startsWith("foot"), next = { ...at, [n]: a.p }, mate = piled(at, n), too = mate && a.p.how?.stack && into(wall, to.c, mate, a.p.how.z, to.kind, face, false); if (mate && !too && a.p.how?.stack) continue; if (too) next[mate] = too; if (!spread(next)) continue; const mode = foot ? "hang" : d[1] < -0.2 ? "go" : "drive", end = fits(next, mode, foot ? undefined : n) || (foot && to && strain(next, sent) < (loose ? 0.05 : 0.022) && !awkward(next, sent, n) ? sent.slice() : null); if (!end) continue; const m = sideOf(n); let via; if (foot) { via = hips({ ...at }, "hang", n); if (strain(at, via) > 0.03) { via = sent.slice(); if (!to || strain(at, via) > 0.05) continue; } if (!to && S.steep.at > 0.5) for (let k = 0; k < 7 && holding(at, [n], via).short > 0.06; k++) { const g = [via[0], via[1] - 0.03, via[2]]; if (strain(at, g) > 0.02) break; via = g; } } else { { const lift = [1, 0.85, 0.7, 0.5, 0.3, 0].map((k) => add(sent, mul(sub(end, sent), k))).find((q) => strain(at, q) < 0.02 && (d[1] < -0.2 || q[2] < at[n][2] - (at[n].how?.kind === "jam" ? 0.42 : K.lock))); via = lift || sent.slice(); if (S.steep.at > 0.5) { const near = [via[0], mix(via[1], Math.min(via[1], end[1]), 0.8), via[2]]; if (strain(at, near) < 0.02) via = near; } } }
        const free = !foot && !to && !fast && flag(n, at, end, d, H); via = free ? free.via : balanced(at, mate ? [n, mate] : [n], via); const p_ = timed({}, long(sub(via, sent)), long(sub(a.p, at[n])) + (foot ? 0.9 : 0.3) * ((a.p.how?.out || 0) + (at[n].how?.out || 0)), H, fast, foot || to || d[1] < -0.2 || fast || !open_() ? 0 : long(sub(end, via)));
        const reachUp = !foot && a.p[2] - Math.max(at.hand_l[2], at.hand_r[2]) > 0.08; return { flag: free ? free.n : undefined, pair: too ? [n, mate] : free ? [n, free.n] : [n], got: too ? { [n]: a, [mate]: { p: too, hold: null } } : free ? { [n]: a, [free.n]: { p: free.p, hold: null } } : { [n]: a }, from: sent.slice(), via, end, d, s: 0, single: foot ? "foot" : "hand", twist: foot || to || d[1] < -0.2 ? 0 : -m * mix(12, K.drop, H) * (reachUp ? 1 : 0.6) * clamp((end[2] - Math.max(at.foot_l[2], at.foot_r[2]) - 0.45) / 0.2, 0.2, 1), ...p_ };
      }
      return null;
    }

    /** Chooses where the next hand and foot go. No good place at the size of step he likes: a smaller one, then holds further off his line. */
    function plan(way) {
      const at = spots(), g = rest(at), size = Math.hypot(way[0], way[1]) || 1, d = [way[0] / size, way[1] / size], inIt = planIn(d, at, g, way[2]); if (inIt) return inIt;
      if (thin(at)) { const p = (feetRun >= 3 && open_() && S.steep.at > 0.7 && !way[2] ? planFace(d, at, false, undefined, false, 2) : null) || planFace(d, at, way[2]) || (open_() && S.steep.at > 0.5 && !way[2] ? planFace(d, at, false, undefined, false, true) || planFace(d, at, false, undefined, true) || planFace(d, at, false, undefined, false, 3) : null); if (p) return p; }
      const outer = NAMES.find((n) => at[n].how?.fit === 'edge' && at[n === 'hand_l' ? 'hand_r' : 'hand_l'].how?.arm), first = !manual && outer ? PAIRS.findIndex((q) => q.includes(outer)) : turnOf; for (const pair of [PAIRS[first], PAIRS[1 - first]]) for (const [k, wide] of [[1, 0.24], [0.8, 0.28], [0.6, 0.32], [0.9, 0.40], [0.4, 0.40]]) {
        const to = [g[0] + d[0] * ACROSS * k, 0, g[2] + d[1] * UP * k]; to[1] = lie(to[0], to[2]) + OFF; const lists = pair.map((n) => {
          const foot = n.startsWith("foot"), m = sideOf(n), want = [to[0] + m * WIDE[foot ? "foot" : "hand"] + d[0] * ACROSS / 2 * k, 0, to[2] + (foot ? -FEET : HANDS) + d[1] * UP / 2 * k]; return pick(n, want, to, at, wide);
        });
        const both = lists[0].flatMap((a) => lists[1].map((b) => [a, b])).sort((a, b) => a[0].cost + a[1].cost - b[0].cost - b[1].cost);
        const roomy = ([a, b]) => { const q = { ...at, [pair[0]]: a.p, [pair[1]]: b.p }, l = q.foot_l, r = q.foot_r, [hi, m, lo] = l[2] > r[2] ? [l, 1, r] : [r, -1, l]; return m * (hi[0] - lo[0]) > mix(K.side, 0.14, smooth((hi[2] - lo[2] - 0.15) / 0.2)); };      // on steep rock, first the ones that leave room between his legs, as planFace() does
        for (const [a, b] of open_() && S.steep.at > 0.01 ? [...both.filter(roomy), ...both.filter((q) => !roomy(q))] : both) {
          const next = { ...at, [pair[0]]: a.p, [pair[1]]: b.p }, end = rest(next), gain = (end[0] - g[0]) * d[0] + (end[2] - g[2]) * d[1]; if (gain < 0.07 || strain(next, end) > mix(0.02, 0.002, S.steep.at) || S.steep.at > 0.5 && pair.some((n) => n.startsWith("hand") && long(tooFar(n, next[n], end, 1) || [0, 0, 0]) > 0.002)) continue;
          turnOf = PAIRS.indexOf(pair); return { pair, got: { [pair[0]]: a, [pair[1]]: b }, from: g, end, d, s: 0 };
        }
      }
      // No two will do: just the one that trails furthest, as anybody would
      const behind = (n) => (at[n][0] - g[0] - sideOf(n) * WIDE[n.slice(0, 4)]) * d[0] + (at[n][2] - g[2] - (n.startsWith("foot") ? -FEET : HANDS)) * d[1];
      for (const n of NAMES.slice().sort((a, b) => behind(a) - behind(b))) for (const k of [0.8, 0.45, 0.2]) {
        const foot = n.startsWith("foot"), want = [g[0] + sideOf(n) * WIDE[n.slice(0, 4)] + d[0] * ACROSS * k, 0, g[2] + (foot ? -FEET : HANDS) + d[1] * UP * k];
        for (const a of pick(n, want, add(g, [d[0] * 0.05, 0, d[1] * 0.05]), at, 0.4)) { const next = { ...at, [n]: a.p }, end = rest(next); if ((a.p[0] - at[n][0]) * d[0] + (a.p[2] - at[n][2]) * d[1] < 0.10 || strain(next, end) > 0.03) continue; return { pair: [n], got: { [n]: a }, from: g, end, d, s: 0 }; }
      }
      // Half out of a crack, or half way to one, and nothing where he would like it: whatever is there on the side he is going, close by the other hand or foot if need be
      if (NAMES.some((n) => at[n].how?.hip) || wall.crack?.(g[0], g[2])?.off < 0.9) for (const n of NAMES.slice().sort((a, b) => (at[b].how?.hip ? 1 : 0) - (at[a].how?.hip ? 1 : 0) || behind(a) - behind(b))) {
        const foot = n.startsWith("foot"), m = sideOf(n), h0 = g[2] + (foot ? -FEET : HANDS), over = at[(foot ? "hand" : "foot") + n.slice(4)], other = at[n.slice(0, 5) + (m > 0 ? "r" : "l")], found = [];
        for (const h of wall.near(g[0] + d[0] * 0.3, h0, 0.65)) if (!(h.side && (foot || h.side !== m))) found.push({ p: foot ? contact(h, n) : h.side ? sidepull(h) : ledge(h), hold: h });
        if (foot) for (let x = -0.1; x < 0.6; x += 0.1) for (const z of [0, 0.15, -0.12, 0.3]) { const X = g[0] + d[0] * x, q = [X, wall.y(X, h0 + z) + 0.012, h0 + z]; if (q[2] > 0.03 && !(wall.crack?.(X, q[2])?.off < 0.03)) found.push({ p: contact({ x: q[0], y: q[1] - 0.006, z: q[2] }, n, "smear"), hold: null }); }
        for (const a of found) a.cost = Math.hypot(a.p[0] - g[0] - d[0] * 0.25, a.p[2] - h0) + (a.hold ? 0 : 0.1) + Math.max(0, 0.08 - m * (a.p[0] - other[0])) * (foot ? 1.5 : 3) + (foot ? 0 : 2 * Math.max(0, g[2] + 0.72 - a.p[2]));
        for (const a of found.sort((a, b) => a.cost - b.cost).slice(0, 14)) { const next = { ...at, [n]: a.p }, end = rest(next); if ((a.p[0] - at[n][0]) * d[0] + (a.p[2] - at[n][2]) * d[1] < 0.08 || (foot ? over[2] - a.p[2] : a.p[2] - over[2]) < 0.5 || Math.hypot(a.p[0] - other[0], a.p[2] - other[2]) < 0.07 || strain(next, end) > 0.04) continue; return { pair: [n], got: { [n]: a }, from: g, end, d, s: 0 }; }
      }
      return null;
    }

    /** Lets go with one hand and the opposite foot. */
    function begin(way) {
      if (tired > K.tire && !way[2]) { const p = shake(1.9); if (p) return launch(p); }
      const p = plan(way); stuck = !p; if (!p || p.rest) return; launch(p);
    }
    /** One arm straight and the other hanging, shaken out: how he rests on steep rock. Only off a hand and two feet that can hold him. */
    function shake(time) {
      if (!open_() || S.steep.at < 0.5 || NAMES.some((n) => flagged(limb[n].p))) return null; const at = spots(), q = hips(at, "hang");
      for (const n of shook === "hand_l" ? ["hand_r", "hand_l"] : ["hand_l", "hand_r"]) { const on = at[n === "hand_l" ? "hand_r" : "hand_l"], side = balanced(at, [n], [mix(q[0], on[0] - sideOf(n) * 0.06, 0.6), q[1], q[2]]), other = n === "hand_l" ? "hand_r" : "hand_l", least = Math.max(at.foot_l[2], at.foot_r[2]) + 0.20, taut = (g) => NAMES.some((j) => j !== n && tooFar(j, at[j], g, j === other ? 1.01 : 1)); let via = side.slice(); for (let k = 0; k < 24 && via[2] - 0.025 > least; k++) { const g = [via[0], via[1], via[2] - 0.025]; if (taut(g)) break; via = g; } for (let k = 0; k < 14; k++) { const g = [via[0], via[1] + 0.02, via[2]]; if (taut(g)) break; via = g; } if (taut(via) || holding(at, [n], via).short > K.spare) continue;
        shook = n; tired = 0; return { pair: [n], got: { [n]: { p: limb[n].p, hold: limb[n].hold } }, from: sent.slice(), via, end: via, d: [0, 1], s: 0, single: "shake", twist: sideOf(n) * 14, time: time + 1.3, off: 0.12, on: 0.94, lead: 1 }; }
      return null;
    }
    /** Where a hand or a foot is that holds nothing: hanging from his shoulder or his hip, on its way down there, or on its way back. */
    function freed(n, l, w) {
      const m = sideOf(n), foot = n.startsWith("foot"), a = foot ? 0.40 : 0.26, b = foot ? 0.56 : 0.66, e = smooth(w / a) * (1 - smooth((w - b) / (1 - b))), J = foot ? hipsAt[n] : chests[n].at, by = Math.sin(clock * 21) * 0.018 * smooth((e - 0.8) / 0.2);
      const to = foot ? add(J, [m * 0.05, 0.10 + S.trails.at, m > 0 ? -0.80 : -0.84]) : add(J, [m * (0.08 + by), 0.06 + by, -0.49]), base = w < (a + b) / 2 ? l.from : l.to, bow = 4 * e * (1 - e); l.hang = e;
      if (foot) return add(add(mul(base, 1 - e), mul(to, e)), [m * 0.05 * bow, (w > 0.5 ? 0.20 : 0.08) * bow, 0]); const A = sub(base, J), B = sub(to, J), u = unit(add(add(mul(unit(A), 1 - e), mul(unit(B), e)), [m * 0.9 * bow, 0.5 * bow, 0])); return add(J, mul(u, mix(long(A), long(B), e) - 0.05 * bow));      // round his shoulder, out to the side: straight down in front of him his elbow folds up
    }
    /* Off his feet, and only ever because he went for a hold (Ric: "you cut feet genrally going for a move. And then the feet come off the wall and you hold tension to bring it back in"): he never lets go just to move his feet. Timed from film (RESEARCH.md, "Cutting feet, timed"): the hand flies a quarter of a second and lands as he stops rising; only then do his feet go, one after the other; he falls on to his arms and swings like a weight on a rope, held tight from his hands to his toes; at the far end of it his middle draws his hips back in, his knees come up in front of him, one foot goes on, and then the other. Nothing here is a drawn curve between the catch and the first foot back on: it is gravity, two arms, and two legs hanging. */
    let aloft = null, posedAt = null;
    /** How much too far from his shoulder, where it really was in the last picture, a hold would be with his hips at p: which way his hips must go, and how far. Swinging, his chest is not where it is when he stands. */
    const slackless = (g, p, most) => { if (!posedAt || !chests[g.n]) return tooFar(g.n, g.p, p, most, S.turn.at); const w = sub(g.p, add(chests[g.n].at, sub(p, posedAt))), l = long(w), far = 0.685 * most; return l > far ? mul(w, (l - far) / l) : null; };      // 0.685: measured, shoulder to hold, his arm dead straight
    const hermite = (p0, v0, p1, T, t) => { const u = clamp(t / T, 0, 1), a = 2 * u ** 3 - 3 * u * u + 1, b = (u ** 3 - 2 * u * u + u) * T; return p0.map((p, i) => p * a + v0[i] * b + p1[i] * (1 - a)); };
    function fly(dt) {
      if (aloft?.move !== now) { const low = now.got.foot_l.p[2] <= now.got.foot_r.p[2] ? "foot_l" : "foot_r"; aloft = { move: now, t: 0, p: body.p.slice(), v: body.v.slice(), p0: body.p.slice(), v0: body.v.slice(), tilt: 0, on: 0, first: low, feet: { foot_l: { at: "on" }, foot_r: { at: "on" } }, free: null, far: null, pull: 0 }; if (now.single === "throw") { let d = add(body.p, [0, 0.03, -K.dip]); for (let k = 0; k < 8; k++) for (const n of NAMES) { const e = n.startsWith("hand") ? slackless({ n, p: limb[n].p }, d, K.ready) : tooFar(n, limb[n].p, d, 0.99, S.turn.at); if (e) d = add(d, mul(e, 0.6)); } aloft.dip = d; aloft.up = Math.max(K.drive, long(sub(now.caught, d)) * 1.875 / K.leap); aloft.hand = Math.min(aloft.up + 0.1, Math.max(K.flight, long(sub(limb[now.hand].to, limb[now.hand].from)) / K.fling)); } }
      const A = aloft, t = (A.t += dt), jump = now.single === "throw", dip = A.dip, up = A.up, before = A.p; let w = null;
      if (jump) { w = clamp((t - K.wind - up + A.hand) / A.hand, 0, 1); if (t < K.wind) A.p = hermite(A.p0, A.v0, dip, K.wind, t); else if (t < K.wind + up) { const u = (t - K.wind) / up; A.p = add(dip, mul(sub(now.caught, dip), u ** 3 * (10 - 15 * u + 6 * u * u))); } else A.free ??= t; if (A.free === null) A.v = mul(sub(A.p, before), 1 / dt); }
      const grips = ["hand_l", "hand_r"].map((n) => ({ n, p: n === now.hand ? limb[n].to : limb[n].p })), mid = [0, 1, 2].map((i) => (grips[0].p[i] + grips[1].p[i]) / 2), since = A.free === null ? -1 : t - A.free;
      if (since >= 0) {
        const a = [0, 0, -9.81]; for (const g of grips) { const e = slackless(g, A.p, K.rope); if (e) { const l = long(e), u = mul(e, 1 / l), out = dot(A.v, u), f = smooth(since / K.limp) * Math.max(0, K.taut * K.taut * l * (1 + 30 * l * l) - 1.1 * K.taut * out * smooth(l / 0.05)); for (let i = 0; i < 3; i++) a[i] += u[i] * f; } }
        const push = since > 0.04 && since < 0.24 ? K.swing / 0.2 : 0; a[1] += push; for (let i = 0; i < 3; i++) a[i] -= A.v[i] * K.tense; a[0] -= 3 * A.v[0] + 6 * (A.p[0] - mid[0]);
        const near = lie(A.p[0], A.p[2]) + K.clear - A.p[1]; if (near > 0) a[1] += near * 120 - Math.min(0, A.v[1]) * 8;
        if (A.far === null && since > 0.3 && A.v[1] < 0.05) A.far = t;
        if (A.far !== null) { A.pull = smooth((t - A.far) / K.gather); const k = K.pulls, on = smooth(((limb.foot_l.fly + limb.foot_r.fly) / 2 - 0.85) / 0.15), to = [now.end[0], now.end[1] - K.pulled * (1 - on), now.end[2]]; for (let i = 0; i < 3; i++) a[i] = mix(a[i], k * k * (to[i] - A.p[i]) - 1.8 * k * A.v[i], A.pull); }
        A.v = add(A.v, mul(a, dt)); A.p = add(A.p, mul(A.v, dt)); for (const g of grips) { const e = slackless(g, A.p, 0.985); if (e) { const u = unit(e), out = Math.min(0, dot(A.v, u)); A.p = add(A.p, mul(e, 0.12)); A.v = sub(A.v, mul(u, out * 0.2)); } }
      }
      A.on = A.far === null ? smooth(since / 0.30) : 1 - A.pull; A.tilt = clamp(Math.atan2(A.p[1] - mid[1], Math.max(0.3, mid[2] - A.p[2])), -0.6, 0.6);
      for (const n of ["foot_l", "foot_r"]) {
        const l = limb[n], f = A.feet[n], m = sideOf(n), lead = n === A.first, hip = hipsAt[n] || A.p; l.hold = null; l.hang = 0;
        if (f.at === "on") { const e = tooFar(n, l.from, A.p, 1, S.turn.at); l.fly = 0; l.p = l.from.slice(); if (since > (lead ? K.parts : 0) || e && long(e) > 0.004 && (since >= 0 || !lead || long(e) > 0.03)) { f.len = long(sub(l.p, hip)); f.at = "off"; f.p = l.p.slice(); f.v = [0, 0, 0]; f.t = 0; } else { l.down = false; continue; } }
        f.t += dt; const goes = A.far !== null && t - A.far > K.brings + (lead ? 0 : K.again_);
        if (f.at === "off" && goes) { f.at = "back"; f.p0 = f.p.slice(); f.v0 = f.v.slice(); f.t = 0; }
        if (f.at === "off") {      // a weight on the end of his leg: it falls, his hip pulls it along, and past the bottom it runs on and the knee folds
          const r = sub(f.p, hip), d = long(r) || 1, back = clamp(r[1] / 0.5, 0, 1), most = f.len = clamp(mix(mix(0.85, K.folds, smooth(back)), 0.60, A.pull), f.len - 0.9 * dt, f.len + 0.9 * dt), line = unit([m * 0.07, Math.sin(A.tilt) + 0.10 - K.lifts * A.pull, -Math.cos(A.tilt)]), to = add(hip, mul(line, most)), a = [0, 0, -9.81 * 0.5];
          for (let i = 0; i < 3; i++) a[i] += K.legs_ * K.legs_ * (to[i] - f.p[i]) * smooth(f.t / 0.15) + 5 * (A.v[i] - f.v[i]); if (d > most) { const u = mul(r, 1 / d), out = dot(sub(f.v, A.v), u); for (let i = 0; i < 3; i++) a[i] -= u[i] * (400 * (d - most) + 24 * Math.max(0, out)); }
          const rock = wall.y(f.p[0], f.p[2]) + 0.10 * smooth(f.t / 0.15) - f.p[1]; if (rock > 0) a[1] += 300 * rock - 14 * Math.min(0, f.v[1]); f.v = add(f.v, mul(a, dt)); f.p = add(f.p, mul(f.v, dt)); l.fly = 0.15 + 0.3 * smooth(f.t / 0.5); l.p = f.p.slice();
        } else {
          const e = tooFar(n, l.to, A.p, 1, S.turn.at), wait = e && long(e) > 0.01 && f.t > K.plants * 0.8; if (wait) f.t -= dt * 0.9; const u = clamp(f.t / K.plants, 0, 1), bow = Math.sin(Math.PI * u) ** 1.3; l.p = add(hermite(f.p0, f.v0, l.to, K.plants, f.t), [m * 0.03 * bow, K.round * bow, 0]); { const r = sub(l.p, hip), d = long(r), least = 0.44 * (1 - smooth((u - 0.7) / 0.3)); if (d < least) l.p = add(hip, mul(r, least / (d || 1))); } l.p[1] = Math.max(l.p[1], wall.y(l.p[0], l.p[2])); l.fly = 0.45 + 0.55 * u;
          if (u >= 1) { l.p = l.to; l.fly = 1; l.hold = l.next; if (!l.down) { l.down = true; l.load = 0; } } else l.down = false;
        }
      }
      const done = A.feet.foot_l.at === "back" && A.feet.foot_r.at === "back" && limb.foot_l.fly >= 1 && limb.foot_r.fly >= 1 && A.pull >= 1 && (long(sub(A.p, now.end)) < 0.06 || long(A.v) < 0.25); now.s = done || t > 5 ? 1 : Math.min(0.97, t / 2.6); return w;
    }
    function launch(p) {
      feetRun = p.single === "foot" ? feetRun + 1 : 0; sinceCut = p.single === "throw" ? 0 : sinceCut + 1;
      if (!manual && !p.time && !p.kind && p.pair.some((n) => [limb[n].p.how?.kind, p.got[n].p.how?.kind].some((k) => k === "wide" || k === "body"))) p.time = 1.4;      // out of a crack he was inside of, the arm has a long way to come round
      p.T = [turned(spots()), 0]; now = p; steps++;
      if (!manual) style = { turn: p.twist * (p.twist * (style.turn || 0) < 0 && open_() && lastMoved?.startsWith("hand") ? K.again : 1) || (p.single === "foot" ? 0.45 * (style.turn || 0) : 0) }; if (p.single) lastMoved = p.pair[0]; sinceFlag = p.flag ? 0 : sinceFlag + 1; lastIn = p.pair.length === 1 ? p.pair[0] : null;
      for (const n of p.pair) { const l = limb[n]; l.from = l.p; l.depart = l.posedHeel; l.departToes = l.posedToe; l.to = p.got[n].p; l.next = p.got[n].hold; l.fly = 0; } p.slow = Math.max(1, ...p.pair.map((n) => long(sub(limb[n].to, limb[n].from)) / (limb[n].from.how || limb[n].to.how ? 0.8 : 1.1))); if (open_() && p.off === undefined && p.end) p.slow = Math.max(p.slow, mix(1, long(sub(p.end, body.p)) / (TIME * K.haul), S.steep.at));      // a hand and a foot at once on steep rock: no faster than a man can haul himself
      p.T[1] = turned({ ...spots(), ...Object.fromEntries(p.pair.map((n) => [n, limb[n].to])) });
      if (!manual && p.pair.some((n) => p.got[n].p.how?.hip || limb[n].from.how?.hip)) p.slow = Math.max(p.slow, 1 + 0.4 * Math.abs(p.T[1] - p.T[0]));      // and the further he has to turn round, the longer it takes
      if (!manual && p.pair.some((n) => n.startsWith("hand") && p.got[n].p.how?.kind === "jam" && limb[n].from.how?.kind !== "jam")) p.slow *= 1.12;      // the first hand into a jam is the longest way round: he takes his time over it
      p.hand = p.pair.find((n) => n.startsWith("hand")); const foot = p.pair.find((n) => n.startsWith("foot")) || (p.hand === "hand_r" ? "foot_r" : "foot_l"); p.stand = foot === "foot_l" ? "foot_r" : "foot_l"; const stand = limb[p.stand]; p.slips = p.pair.length > 1 && !p.time && !stand.hold && !stand.p.how && Math.abs(Math.sin(stand.p[0] * 91.7 + stand.p[2] * 47.3)) < 0.22;      // a shoe on bare rock sometimes goes
    }

    function tick(dt, want) {
      clock += dt; const size = Math.min(1, Math.hypot(want.x, want.z)), going = size > 0.15; S.trails.go(clamp(body.v[1] * 0.4, -0.18, 0.18), 7, 0.6, dt); S.jams.go(NAMES.every((n) => { const h = limb[n].p.how; return !(limb[n].fly < 1) ? h?.kind === "jam" && h.c.wide(body.p[2]) < FIST : limb[n].to.how?.kind === "jam" && limb[n].from.how?.kind === "jam"; }) ? 1 : 0, 4, 1, dt); tired = S.steep.at > 0.5 ? tired + dt : 0; idle = going ? 0 : idle + dt; if (now?.single === "shake" && going && now.idle && now.s > now.off + 0.26 * (now.on - now.off)) { now.s = Math.max(now.s, now.off + 0.66 * (now.on - now.off)); now.idle = false; } if (!now && going) begin([want.x, want.z, want.fast]); if (!now && !going && !manual && idle > 1.5 && tired > 2.5) { const p = shake(3.2); if (p) { p.idle = true; launch(p); } } if (!going) { stuck = false; held = 0; } else if (Math.abs(want.x) > 0.75 * size && !now && NAMES.every((n) => limb[n].p.how?.hip)) held += dt;
      S.hard.go(S.hard.to, 1.2, 1, dt); for (const n of ["hand_l", "hand_r"]) holds_[n] = clamp(holds_[n] + (limb[n].fly < 0.5 || limb[n].hang || S.steep.at < 0.5 ? -K.loosen : limb[n].fly < 1 ? K.lengthen * 1 : K.lengthen) * dt, 0, 1); for (const n of ["hand_l", "hand_r"]) yields[n] = S.steep.at > 0.01 ? clamp(yields[n] + (miss[n] > 0.004 ? clamp(miss[n] * K.yield, 0, 5) : -0.35) * dt, 0, 1) * (S.steep.at > 0.5 ? 1 : 1 - 4 * dt) : 0; S.steep.go(open_() ? S.steep.to || 0 : 0, 3, 1, dt);
      S.pace.go(now ? 1 / (now.time ? now.time * Math.max(1, now.slow * 0.8) : mix(TIME, FAST, want.fast ? 1 : 0) * (now.kind ? KIND[now.kind].time : 1) * now.slow) * mix(0.55, 1, going ? size : 0.8) : 1 / TIME, 9, 1, dt); let goal, bump = 0, top = -0.35, stand = null;
      if (now) {
        const gate = now.off !== undefined && !now.gone && now.s >= now.off - 0.02;
        if (gate) { const far = Math.hypot(body.p[0] - (now.via || now.end)[0], body.p[2] - (now.via || now.end)[2]), r = holding(spots(), now.pair, body.p); now.wait = (now.wait || 0) + dt; now.short = r.short; if ((far < K.far && r.short < 0.12) || now.wait > (want.fast ? 0.10 : now.kind || now.lead < 1 && long(sub(now.via, now.from)) < 0.03 ? 0.15 : 0.30)) now.gone = true; }
        if ((!gate || now.gone) && now.single !== "throw") now.s = Math.min(1, now.s + (now.duration ? 1 / now.duration : S.pace.at) * dt * (!now.duration && now.s > 0.75 && now.pair.some((n) => miss[n] > (limb[n].to.how ? 0.035 : 0.014)) ? (S.steep.at > 0.5 && now.hand && limb[now.hand].fly > 0.92 && miss[now.hand] > 0.016 && (now.stall = (now.stall || 0) + dt) < 0 ? 0 : 0.3) : 1));      // he waits for his body before he lets a hand down that would not reach
         const s = now.s, q = clamp((s - 0.08) / 0.66, 0, 1), k = DRIVE * q * q * (3 - 2 * q) + (1 - DRIVE) * s; goal = now.off !== undefined ? (s < now.off ? add(now.from, mul(sub(now.via || now.end, now.from), smooth(s / now.off))) : add(now.via || now.end, mul(sub(now.end, now.via || now.end), ((w) => (now.lead < 1 ? mix(smooth(w), clamp(w, 0, 1), 0.6) : smooth(w)))((s - now.off) / Math.max(0.05, ((now.stepped ? 0.75 : now.on) - now.off) * (now.lead || 1)))))) : now.via ? add(add(now.from, mul(sub(now.via, now.from), smooth(s / (now.single === "foot" ? 0.50 : 0.72)))), mul(sub(now.end, now.via), smooth((s - 0.45) / 0.55))) : add(now.from, mul(sub(now.end, now.from), k));
        const held_ = now.off !== undefined ? smooth(s / now.off) * (1 - smooth((s - now.on) / (1 - now.on + 1e-6))) : Math.sin(Math.PI * s) ** 2; bump = now.single === "surge" || now.single === "throw" ? 0 : held_ * sideOf(now.stand); top = now.single === "shake" ? -0.2 : now.single === "throw" ? (s > 0.10 && s < 0.42 ? 0.9 : -0.2) : now.off !== undefined && now.single !== "foot" ? mix(-0.4, 0.95, smooth(s / now.off)) :  now.single === "foot" ? -0.45 : Math.cos(2 * Math.PI * (s - 0.72)); stand = limb[now.stand];      // bump: +1 as he drives up on his left foot. top: +1 as that leg gets long, -1 sat in over it
        const airs = now.single === "throw", handAt = airs ? fly(dt) : null; if (airs) goal = aloft.p.slice();
        for (const n of now.pair) {
          if (airs && n.startsWith("foot")) continue;
          const l = limb[n], foot = n.startsWith("foot"), w = airs ? handAt : now.off !== undefined ? (now.flag === n ? clamp((s - now.off) / ((now.on - now.off) * 0.8), 0, 1) : now.stepped ? (foot ? clamp((s - now.off) / 0.55, 0, 1) : clamp((s - now.off - 0.14) / (0.84 - now.off), 0, 1)) : clamp((s - now.off - (n === now.pair[0] ? 0 : 0.05) - (now.late || 0) * (now.on - now.off)) / ((now.on - now.off) * (1 - (now.late || 0))), 0, 1)) : now.duration ? clamp((s - 0.22) / 0.64, 0, 1) : now.single ? (foot ? clamp((s - 0.20) / 0.72, 0, 1) : clamp((s - (n === now.pair[0] ? 0.20 : 0.26)) / 0.68, 0, 1)) : foot ? clamp((s - 0.05) / 0.89, 0, 1) : clamp((s - 0.13) / 0.87, 0, 1), arc = Math.sin(Math.PI * w) ** (airs ? 2 : 1.2), k = airs ? w ** 3 * (10 - 15 * w + 6 * w * w) : smooth(foot ? w ** 0.85 : w); l.fly = w; l.hold = null; l.hang = 0;
          if (now.single === "shake") { const u = clamp((s - now.off) / (now.on - now.off), 0, 1); l.fly = u; l.p = u > 0 && u < 1 ? freed(n, l, u) : u ? l.to : l.from.slice(); if (u >= 1) { l.hang = 0; l.hold = l.next; if (!l.down) { l.down = true; l.load = 0; } } else l.down = false; continue; }
          // Straight out of the crack, over, and straight in to the next place: `out` is how far. From the face into a wide crack he goes round the edge and not through it
          const ha = l.from.how, hb = l.to.how, na = ha?.n || Y, nb = hb?.n || Y, clear_ = (how) => (foot || manual || how?.kind !== 'jam' ? 0 : how.fit === 'finger' ? 0.08 : 0.05), /* a hand goes well clear of a jam and in along it, or his fingers go through its edge */ oa = (ha?.out || 0) + clear_(ha), ob = (hb?.out || 0) + clear_(hb), A = add(l.from, mul(na, oa)), B = add(l.to, mul(nb, ob)), ra = 1 - smooth(w / 0.32), rb = smooth((w - 0.58) / 0.42), deepA = ha && ha.kind !== "face" && ha.kind !== "jam", deepB = hb && hb.kind !== "face" && hb.kind !== "jam";
          const p = add(A, mul(sub(B, A), k)); if (deepA !== deepB) { const late = deepB ? smooth((w - 0.42) / 0.58) : smooth(w / 0.55); p[1] = mix(A[1], B[1], late); if (deepB) p[0] = mix(A[0], B[0], smooth(w / 0.75)); else p[0] = mix(A[0], B[0], smooth((w - 0.25) / 0.75)); } else if (!deepA) p[1] = Math.max(p[1], wall.y(p[0], p[2]));
          const high = foot ? 0.13 : 0.075, both = deepA && deepB, gone = both ? (foot && ha.kind === "wide" && hb.kind === "wide" ? 0.12 : 0.45) : ob || oa ? 0.6 : 1, nn = add(mul(na, 1 - k), mul(nb, k)); for (let i = 0; i < 3; i++) p[i] += nn[i] * high * gone * arc - na[i] * oa * ra - nb[i] * ob * rb; if (!both) p[0] += sideOf(n) * (foot ? manual && (hb?.fit === 'heel hook' || ha?.fit === 'heel hook') ? 0.20 : 0.035 : 0.08) * arc * (ob ? 0.6 : 1) * (!foot && !manual && (oa || ob) ? (oa ? 1 - ra : 1) * (ob ? 1 - rb : 1) : 1); if (!foot && !manual && (deepA || deepB) && !(ha?.arm && hb?.arm) && chests[n]) p.splice(0, 3, ...swung(l, n, w)); if (deepA || deepB) { const c = (deepB ? hb : ha).c, h = c.wide(p[2]) / 2 - (foot ? 0 : 0.03 + (manual ? 0 : 0.06 * arc)), x = c.x(p[2]), out = Math.abs(p[0] - x) - h; if (p[1] < wall.y(p[0], p[2]) && out > 0) p[0] -= Math.sign(p[0] - x) * out * ease((wall.y(p[0], p[2]) - p[1]) / 0.12); } if (foot && !manual && !deepA && !deepB && !ha?.hip === !hb?.hip) { const o = limb[n === "foot_l" ? "foot_r" : "foot_l"].p, m = sideOf(n), need = 0.14 * (1 - smooth((Math.abs(p[2] - o[2]) - 0.06) / 0.16)) - m * (p[0] - o[0]); if (need > 0) p[0] += m * need * Math.min(1, arc * 1.6); }      // round the other foot, not through it
          l.p = p;      // never through the side of it
          if (w >= 1) { l.p = l.to; l.hold = l.next; if (!l.down) { l.down = true; l.load = 0; body.v[2] -= foot ? 0.05 : 0.03; S.lag.v -= foot ? 0.25 : 0.12; } } else l.down = false;      // his weight comes on to it, and he gives a little
        }
        if (now.slips && s > 0.32) { now.slips = false; stand.slip = 1; S.sway.v -= sideOf(now.stand) * 1.4; }
        if (!now.duration) { if (!now.kind && !now.single) goal[0] += (stand.p[0] - goal[0]) * 0.28 * Math.abs(bump); else if (now.kind === "jam") goal[0] -= 0.045 * bump; }      // studies prescribe their load transfer; do not pull their hips back to the other foot
        if (s >= 1) { for (const n of now.pair) { const l = limb[n]; l.p = l.to; l.hold = l.next; l.fly = 1; } if (now.pair.length > 1 && !now.single) turnOf = 1 - turnOf; now = null; if (going && !manual) begin([want.x, want.z, want.fast]); }
      } else { goal = settled(spots()); if (!manual) goal = add(sent, mul(sub(goal, sent), 1 - Math.exp(-5 * dt))); const rests = goal.slice(); goal[2] += 0.006 * Math.sin(clock * 1.6); goal[0] += 0.012 * Math.sin(clock * 0.7); sent = rests; }      // he sinks on to his arms: he does not drop on to them
      for (const n of NAMES) { const l = limb[n]; if (!(l.fly < 1)) l.load = Math.min(1, (l.load ?? 1) + dt / 0.42); if (l.fly < 1) l.squeeze = 0; else l.squeeze = Math.min(1, (l.squeeze ?? 1) + dt / 0.22); if (l.slip) { if (l.slip > 0.75) { body.v[2] -= 4 * dt; body.v[0] -= sideOf(n) * 2 * dt; } l.slip = Math.max(0, l.slip - dt / 0.55); } }
      const T = now ? mix(now.T[0], now.T[1], smooth(now.s / 0.8)) : turned(spots()), side = Math.min(1, Math.abs(T) / 1.3); S.turn.go(T, 9, 0.9, dt); S.deep.go(NAMES.filter((n) => limb[n].p.how?.hip || (limb[n].fly < 1 && limb[n].to.how?.hip)).length / 4, 9, 1, dt);
      if (manual && style.hip && !now) goal = style.hip.slice(); if (now) sent = goal.slice();
      if (!manual) { allIn = NAMES.every((n) => (limb[n].fly < 1 ? allIn && limb[n].to : limb[n].p).how?.hip); S.flow.go(thin(spots()) ? K.flow : !allIn ? K.entry : NAMES.some((n) => limb[n].p.how?.kind === "body") ? K.body : K.wide, 4, 1, dt); const quick = S.flow.at; for (let i = 0; i < 3; i++) { flow.v[i] += (quick * quick * (goal[i] - flow.p[i]) - 2 * 0.85 * quick * flow.v[i]) * dt; flow.p[i] += flow.v[i] * dt; } goal = flow.p.slice(); } else flow = { p: goal.slice(), v: [0, 0, 0] };      // one line through all of it. Going from place to place and stopping at each looked like stairs (Ric: "There is movement almost constantly")
      if (open_()) top = S.top.go(top, K.top, 1, dt); else { S.top.at = top; S.top.v = 0; } goal[1] -= 0.035 * top * (1 - side);                    // out to load the leg, in to the rock as he stands
      S.techTurn.go((style.turn || 0) * rad, open_() ? K.swivel : 7, 1, dt); S.techPitch.go((style.pitch || 0) * rad, 7, 1, dt); for (const m of [1, -1]) S[m > 0 ? "pivot_l" : "pivot_r"].go(open_() ? smooth(-m * S.techTurn.at / (K.drop * rad)) : 0, 10, 1, dt);      // the hip that turns in takes its knee with it, and the shoe under it turns on to its outside edge: with both feet stuck fast his hips could only wring

      if (!manual && !side && !cracked(spots())) { goal[1] = Math.max(goal[1], lie(goal[0], goal[2]) + (open_() ? S.room.go(kneeRoom(spots(), body.p), K.room, 1, dt) : (S.room.v = 0, S.room.at = kneeRoom(spots(), body.p)))); const near = Math.min(S.knee_l.gap ?? 1, S.knee_r.gap ?? 1); shove = clamp(shove + clamp(0.052 - near, -0.02, 0.05) * (open_() ? 8 : 20) * dt, 0, 0.16); goal[1] += shove; }
      else if (!manual && thin(spots())) { const near = Math.min(S.knee_l.gap ?? 1, S.knee_r.gap ?? 1); const two = NAMES.some((n) => limb[n].p.how?.stack); /* both hands stacked: they leave together and his arms pull him in, so his knees need more room */ shove = clamp(shove + (!two && Math.max(miss.hand_l, miss.hand_r) > 0.008 ? -0.03 : clamp((two ? 0.07 : 0.07) - near, -0.02, 0.05)) * 20 * dt, 0, two ? 0.22 : 0.16); goal[1] += shove; if (two) goal[1] = Math.max(goal[1], wall.y(goal[0], goal[2]) + 0.42); }      // and as much again as his knees turn out to need

      if (open_() && S.steep.at > 0.01) { let best = null; for (const n of ["hand_l", "hand_r"]) if (!(limb[n].fly < 1)) { const a = tooFar(n, limb[n].p, body.p, 0.01, S.turn.at), l = a ? long(a) + ARM * 0.01 : 0; if (a && (!best || l > best.l)) best = { l, u: mul(a, -1 / long(a)) }; }
        const reaching = now?.hand ? 1 - K.let * smooth(now.s / ((now.off ?? 0.05) + 0.10)) : 1; hung = S.hung.go(best ? clamp((ARM + K.length) * K.plan - best.l - 2 * Math.max(miss.hand_l, miss.hand_r, miss.foot_l, miss.foot_r), 0, 0.24) * reaching * K.hangs * S.steep.at : 0, reaching < 1 ? K.spring : K.settle, 1, dt); if (best) hungTo = best.u; goal = add(goal, [0, hungTo[1] * hung * 0.6, Math.max(hungTo[2] * hung, -Math.max(0, goal[2] - Math.max(limb.foot_l.p[2], limb.foot_r.p[2]) - 0.26))]); }      // on steep rock he hangs off a straight arm, like washing: only the pull of a reach bends it
      if (open_()) goal = add(goal, carry); else carry = [0, 0, 0];
      // His body, on springs: heavy, so it comes after his hands and feet and settles when they do
      const gv = mul(sub(goal, was), 1 / dt), rate = 15; was = goal; for (let i = 0; i < 3; i++) { body.v[i] += (rate * rate * (goal[i] - body.p[i]) - 2 * 0.62 * rate * (body.v[i] - 0.55 * clamp(gv[i], -3, 3))) * dt; body.p[i] += body.v[i] * dt; }
      const soft = open_(), need = tug.slice(); for (const n of NAMES) { const early = limb[n].fly < 1 && limb[n].to.how ? 0.3 : 0.55, on = limb[n].fly < 1 ? ease((limb[n].fly - early) / (1 - early)) : 1, all = on && tooFar(n, limb[n].fly < 1 ? Object.assign(limb[n].p.slice(), { how: limb[n].to.how }) : limb[n].p, body.p, 1 - (give[n] || 0), S.turn.at), e = all && mul(all, limb[n].fly < 1 ? on * (early < 0.5 ? 0.12 : 0.3) : S.deep.at > 0.05 && !thin(spots()) ? 0.2 : 0.6); if (e && soft) { for (let i = 0; i < 3; i++) need[i] += e[i]; } else if (e) { body.p = add(body.p, mul(e, manual ? 1 : Math.min(1, K.most / long(e)))); const u = unit(e), out = dot(body.v, u); if (out < 0) body.v = sub(body.v, mul(u, out * 0.3 * on)); } }      // a straight arm or leg stops him: nothing stretches
      if (soft) { const hurry = want.fast ? 2 : 1; let to = mul(need, K.firm); const l = long(to); if (l > K.quick * hurry) to = mul(to, K.quick * hurry / l); const d = sub(to, drift), a = long(d); drift = add(drift, mul(d, Math.min(1, K.heave * hurry * dt / (a || 1)))); body.p = add(body.p, mul(drift, dt)); carry = carry.map((v, i) => clamp(v * (1 - K.leak * dt) + need[i] * K.carry * dt, -0.2, 0.2)); } else drift = [0, 0, 0];      // he has weight: he used to be put where he had to be, all at once, and it showed as a twitch in every move

      if (aloft && (now === aloft.move || aloft.p)) { body.p = aloft.p.slice(); body.v = aloft.v.slice(); flow = { p: aloft.p.slice(), v: aloft.v.slice() }; was = aloft.p.slice(); sent = aloft.p.slice(); drift = [0, 0, 0]; carry = [0, 0, 0]; S.hung.at = S.hung.v = 0; if (now !== aloft.move) aloft = null; }      // in the air nothing draws him anywhere: he is where his weight takes him
      const at = spots(), hx = (at.hand_l[0] + at.hand_r[0]) / 2 - (at.foot_l[0] + at.foot_r[0]) / 2, slope = Math.atan2(wall.y(body.p[0], body.p[2] - 0.35) - wall.y(body.p[0], body.p[2] + 0.55), 0.9);
      S.side.go(bump, 13, 0.75, dt); S.lag.go(clamp(-body.v[2] * 0.05, -0.08, 0.08), 9, 0.4, dt); S.sway.go(clamp(-body.v[0] * 0.12, -0.12, 0.12), 6.5, 0.32, dt);
      const barred = NAMES.filter((n) => (limb[n].fly < 1 ? limb[n].to : limb[n].p).how?.kind === "wide").length / 4;      // side-on in an offwidth he leans out, off the arm that is in it
      const lean = ["hand_l", "hand_r"].reduce((a, n) => a + ((limb[n].fly < 1 ? limb[n].to : limb[n].p).how?.lean || 0), 0);
      S.roll.go(-4 * rad * S.side.at + 0.55 * Math.atan2(hx, 1.5) * (1 - side) - 9 * rad * clamp(lean, -1, 1) + 6 * rad * Math.sign(T) * barred, 11, 0.7, dt); S.yaw.go(5 * rad * S.side.at, 11, 0.7, dt); const chest = upright(body.p);
      S.pitch.go(mix((manual ? (5 - 4 * top) * rad + slope * 0.9 : Math.min((5 - 4 * top) * rad + slope * 0.9, side ? 9 : chest)) * (1 - 0.8 * side) + (4 * side - (thin(at) ? 4 : 10) * (1 - side)) * rad * S.deep.at * (1 - 2.2 * side), aloft?.tilt || 0, aloft?.on || 0), 12, 0.7, dt); S.fold.go(-top * (1 - 0.6 * side), 11, 0.65, dt);
      { const reaching = now?.hand && now.single === "hand" ? 1 : 0.7, h = manual ? 0 : 1;      // his ribs come after his hips, turn back against them, and lift on the side that is reaching
        S.ribSide.go(h * 0.17 * bump * reaching * (1 - 0.4 * side), 8, 0.85, dt); S.ribTurn.go(h * (-0.15 * bump * (1 - 0.5 * side) - 0.5 * S.techTurn.at), 8, 0.85, dt); S.curl.go(h * (now?.curl || 0), 8, 0.9, dt); }
      const next = now?.hand ? limb[now.hand].to : null, look = next ? [clamp((next[0] - body.p[0]) * 1.3, -0.8, 0.8) * (1 - side), clamp((next[2] - body.p[2] - 0.7) * 1.1 + (now.d[1] < -0.3 ? -1.1 : 0.1), -1, 0.75)] : [0.32 * Math.sin(clock * 0.53) + 0.2 * Math.sin(clock * 0.21 + 1), 0.25 + 0.2 * Math.sin(clock * 0.37)];      // he looks where his hand is going; going down, at his feet
      if (now?.single === "foot" && now.s < 0.85) { const f = limb[now.pair[0]].to; look[0] = clamp((f[0] - body.p[0]) * 1.4, -0.6, 0.6); look[1] = -0.95; }
      S.lookX.go(look[0], 7, 0.85, dt); S.lookZ.go(look[1], 7, 0.85, dt);
    }

    /** Puts joint c on a point by a and b. The elbow or knee goes `way` (1 a knee, forward and up; -1 an elbow, forward and
        down) square to the line from a to c, and `out` to the side with it (L: which way his own left is); or, as `much` as it says, where `pole` points. In the `air` c goes no nearer to a than `least`: no limb ever goes quite straight, where a joint would snap; and a hand going up past his face goes round it. Said like this and not as a direction, because a fixed direction flips him over whenever the limb points along it. */
    let slot = null, jamKnee = 0;      // slot: the crack his knee has to fit in. jamKnee: how far out to its own side a knee in a crack belongs
    const legs = {}, mixed = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);      // each leg as it was drawn last: [from, to, how thick], for the other to keep out of
    /** How near two straight pieces come to each other. */
    function between_(p1, q1, p2, q2) {
      const u = sub(q1, p1), v = sub(q2, p2), r = sub(p1, p2), a = dot(u, u), e = dot(v, v), f = dot(v, r), c = dot(u, r), b = dot(u, v), n = a * e - b * b; let s = n > 1e-9 ? clamp((b * f - c * e) / n, 0, 1) : 0, t = (b * s + f) / e; if (t < 0) { t = 0; s = clamp(-c / a, 0, 1); } else if (t > 1) { t = 1; s = clamp((b - c) / a, 0, 1); }
      return long(sub(add(p1, mul(u, s)), add(p2, mul(v, t))));
    }
    const bends = {}; /** An elbow or knee takes a moment to come round, whatever the sum says: there is always some way a limb can point where the sum changes its mind at once. */
    function steady(c, u, d) {
      const was = bends[c], dt = was ? clock - was.at : 9; let v = u, rate = 0; if (was && dt <= 0) return was.u; if (was && dt < 0.2) { const w = sub(was.u, mul(d, dot(was.u, d))), l = long(w); if (l > 0.15) { const o = mul(w, 1 / l), side = cross(d, o), a = Math.atan2(dot(u, side), dot(u, o)), go = (rate = was.rate + clamp(clamp(a * 12, -8, 8) - was.rate, -60 * dt, 60 * dt)) * dt; v = add(mul(o, Math.cos(go)), mul(side, Math.sin(go))); } }
      bends[c] = { u: v, at: clock, rate, before: was && dt < 0.2 ? was.u : null, stepped: was?.step || 0, step: 0 }; return v;
    }
    const aims = {}; /** Nor does an arm swing round faster than an arm can, however close to his shoulder the hand's own way takes it. By the time it is there (air 0) it points where it was told. */
    function aimed(c, d, air) {
      let was = aims[c]; if (was && was.at === clock) was = was.before; const dt = was ? clock - was.at : 9; let v = d, rate = 0;      // asked again in one picture, with the hand turned a little: the same start, and a new answer. The old answer put his grip 10 cm off the hold
      if (was && dt < 0.2 && air > 0) { const free = 1 / Math.max(0.04, Math.min(1, air * 1.5)), axis = cross(was.d, d), l = long(axis), a = Math.atan2(l, dot(was.d, d)); if (l > 1e-6) { rate = Math.min(a / dt, was.rate + 95 * free * dt, 10 * free, a * 18 * free); v = turn(about(mul(axis, 1 / l), rate * dt), was.d); } }
      aims[c] = { d: v, at: clock, rate, before: was && { ...was, before: null } }; return v;
    }
    const barring = (c) => { const l = limb[c === id.hand_l ? "hand_l" : "hand_r"]; return l.fly < 1 && !!(l.from.how?.arm || l.to.how?.arm); };      // his arm is on its way into an offwidth or out of one
    function reach(s, a, b, c, to, way, out, air, least, L, pole, much, clear, endQ) {
      const held = way < 0 && !manual ? mix(S.jams.at, smooth(holds_[c === id.hand_l ? "hand_l" : "hand_r"]), smooth(1 - S.jams.at * 2)) : 0, soft = mix(0.95, mix(K.long2, K.long3, S.steep.at), held), top = mix(0.995, 0.9995, held);      // how near straight the limb is before it eases off: an arm that holds him goes almost all the way, and on steep rock comes to it gradually, or his elbow snaps (in a crack coming to it gradually is what snaps)
      const l1 = long(offset[b]), l2 = long(offset[c]), A = s.H[a], all = l1 + l2, w = sub(to, A), l = long(w) || 1, far = clamp(l < 2 * least ? mix(l, least + l * l / (4 * least), air) : l > soft * all ? all * (top - (top - soft) * Math.exp((soft - l / all) / (top - soft))) : l, way < 0 && !manual ? Math.sqrt(l1 * l1 + l2 * l2 - 2 * l1 * l2 * Math.cos(20 * rad)) : Math.abs(l1 - l2) + 0.05, all), d = way < 0 && !manual ? aimed(c, mul(w, 1 / l), S.deep.at > 0.05 && !thin(spots()) ? air * (barring(c) ? 1 : 0.5) : 0) : mul(w, 1 / l), e = unit(mul(cross(d, L), way)), o = sub(L, mul(d, dot(d, L))), own = unit(add(e, mul(o, out))), told = pole && unit(sub(pole, mul(d, dot(d, pole)))), x = (l1 * l1 + far * far - l2 * l2) / (2 * far), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      let u = much ? unit(add(mul(own, 1 - much), mul(told, much))) : own; if (clear) { const E = add(add(A, mul(d, x)), mul(u, y)), deep = wall.y(E[0], E[2]) + clear - E[1]; if (deep > 0) u = unit(add(u, mul(add(sub(Y, mul(d, d[1])), mul(o, Math.sign(out) * 0.3)), 2.2 * Math.min(1, deep / 0.12)))); }      // an elbow or a knee that would be in the rock goes out from it instead
      // Pointing the bones alone left their roll arbitrary: an elbow bent sideways and a knee
      // bent backwards although the joint centres looked right. Carry the anatomical hinge
      // round with the upper segment, then bend the lower one in that same plane.
      const bindUpper = unit(offset[b]), bindLower = unit(offset[c]), hinge = way < 0 ? unit(cross(bindUpper, bindLower)) : unit(sub(X, mul(bindUpper, bindUpper[0]))), m = a === id.thigh_l || a === id.upperarm_l ? 1 : -1, parent = s.Q[way < 0 ? id.spine_03 : id.pelvis];
      const stays = jamKnee === 0.15 && bends[c] ? Math.sign(dot(bends[c].u, L)) || m : m, deg = 180 / Math.PI, asin = (v) => Math.asin(clamp(v, -1, 1)) * deg, twist = (r, axis) => { const a = 2 * Math.atan2(dot(r, axis), r[3]) * deg; return (a + 540) % 360 - 180; }, excess = (v, lo, hi) => Math.max(0, lo - v, v - hi) ** 2, limit = (joint, axis, v) => { const r = Joints.TABLE[joint][axis]; return excess(v, r[0] + 3, r[3] - 3); };
      const candidate = (v) => {
        v = unit(sub(v, mul(d, dot(v, d))));
        const upper = unit(add(mul(d, x), mul(v, y))), lower = unit(sub(mul(d, far), add(mul(d, x), mul(v, y)))), normal = unit(cross(upper, lower)), qa = facing(bindUpper, hinge, upper, normal), qb = facing(bindLower, hinge, lower, normal), r = qmul(conj(parent), qa), j = turn(r, bindUpper);
        let cost = (way < 0 ? 90 : 14) * (1 - dot(v, u)); if (jamKnee) cost += 4000 * Math.max(0, jamKnee - stays * dot(v, L)) ** 2;      // of the two ways a leg can fold in a crack it is always the one with the knee on its own side: going from one to the other took it 15 cm through the rock
        if (!manual && way > 0 && legs[-m]) { const E = add(A, add(mul(d, x), mul(v, y))), F = add(A, mul(d, far)); let deep = 0; for (const [p, q, r] of [[mixed(A, E, 0.35), E, 0.07], [E, F, 0.052]]) for (const [p2, q2, r2] of legs[-m]) deep = Math.max(deep, r + r2 + K.legs - between_(p, q, p2, q2)); cost += deep * deep * K.apart; }      // his other leg is there
        if (bends[c]) cost += (manual ? 50 : 14) * (1 - dot(v, bends[c].u)); if (clear) { const E = add(A, add(mul(d, x), mul(v, y))); cost += Math.max(0, wall.y(E[0], E[2]) + clear - E[1]) ** 2 * 200000; }
        if (slot) { const E = add(A, add(mul(d, x), mul(v, y))); if (E[1] < wall.y(E[0], E[2])) cost += Math.max(0, Math.abs(E[0] - slot.x(E[2])) - slot.wide(E[2]) / 2 + 0.07) ** 2 * 200000; }      // a knee inside an offwidth has only the crack to be in
        if (way > 0) { cost += 4 * (limit("hip", "twist", twist(r, bindUpper)) + limit("hip", "out", asin(m * j[0])) + limit("hip", "forward", Math.atan2(-j[1], -j[2]) * deg)); if (endQ) { const foot = qmul(conj(qb), endQ), f = turn(foot, [0, -1, 0]); cost += 0.6 * (limit("ankle", "up", asin(f[2])) + limit("ankle", "roll", asin(m * turn(foot, X)[2])) + limit("ankle", "turn", Math.atan2(m * f[0], -f[1]) * deg)); } }
        else cost += (manual ? 1 : 4) * (limit("shoulder", "twist", twist(r, bindUpper)) + limit("shoulder", "across", asin(-m * j[0])) + limit("shoulder", "behind", asin(j[1]))) + (endQ ? (S.deep.at > 0.05 && !manual ? 0.4 : 0.15) * Math.min(500, wristed(qb, endQ, m).reduce((n, w) => n + excess(w[0], w[1], w[2]), 0)) : 0);
        const outside = (joint, axis, value) => { const r = Joints.TABLE[joint][axis]; return Math.max(0, r[0] - value, value - r[3]); };
        const violation = way > 0 ? Math.max(outside("hip", "twist", twist(r, bindUpper)), outside("hip", "out", asin(m * j[0])), outside("hip", "forward", Math.atan2(-j[1], -j[2]) * deg)) : Math.max(outside("shoulder", "twist", twist(r, bindUpper) * (!manual && cracked(spots()) ? 1.06 : 1)), outside("shoulder", "across", asin(-m * j[0])), outside("shoulder", "behind", asin(j[1])), manual ? 0 : 60 * (-0.25 - dot(v, u)));      // the last: an elbow on the far side of the arm from where elbows hang
        return { qa, qb, cost, v, violation };
      };
      // The pole is a preference, not permission to wring the thigh or shoulder. Search
      // around the reach axis for a bend plane compatible with the planted shoe.
      const was = bends[c]; let best = candidate(was?.at === clock ? was.u : u); if (was?.at !== clock) {
        const look = (from, angles) => { for (const a of angles) { const v = candidate(turn(about(d, a * rad), from)); if (v.cost < best.cost) best = v; } };
        if (was && clock - was.at < 0.2) { const v = candidate(was.u); if (v.cost < best.cost) best = v; }      // from where it was: a joint does not jump to the far side of its range for a little better fit
        if (!was || best.cost > 25) look(u, [30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330]); for (const a of [14, 5, 1.7]) look(best.v, [-a, a]);
      }
      let chosen = candidate(steady(c, best.v, d));
      // Keep the slow bend-plane motion until it reaches the actual degree-table
      // boundary. Project to the nearest legal plane there, rather than allowing
      // the spring to carry the hip/shoulder through it.
      if (chosen.violation > 0.25 && (manual || way > 0 || dot(chosen.v, best.v) > 0.2 || best.violation > 0.25)) {      // on its way back from the wrong side it may pass through
        const both = (k) => [candidate(turn(about(d, k * rad), chosen.v)), candidate(turn(about(d, -k * rad), chosen.v))].sort((a, b) => (a.violation > 0.25 ? a.violation * 1000 : a.cost) - (b.violation > 0.25 ? b.violation * 1000 : b.cost))[0], most = manual || !was || clock - was.at > 0.2 ? 60 : 9; let q = chosen; for (let k = 1; k <= most; k += k < 12 ? 1 : 4) { q = both(k); if (q.violation <= 0.25) break; }      // no faster than a joint can turn: 9 degrees in one picture
        if (q.violation < chosen.violation) { chosen = q; bends[c] = { ...bends[c], u: chosen.v, at: clock, rate: 0 }; }
      }
      const then = bends[c]?.before; if (!manual && then) { const w = unit(sub(then, mul(d, dot(then, d)))), a = Math.acos(clamp(dot(w, chosen.v), -1, 1)), way_ = dot(cross(w, chosen.v), d) < 0 ? -1 : 1, had = bends[c].stepped || 0, soft = S.deep.at > 0.05 && !thin(spots()) ? a * K.ease + 0.006 : 9, most = Math.min(soft, way < 0 && had * way_ < -0.05 ? 0.03 : Math.min(way < 0 ? 0.17 : K.knee, Math.abs(had) + K.kick)); let go = way_ * Math.min(a, most); if (K.brake && soft === 9 && (way > 0 || !cracked(spots()))) { const top = way < 0 ? 0.17 : K.knee, kick = K.kick; go = clamp(way_ * Math.min(a, top, Math.sqrt(2 * K.brake * a)), had - kick, had + kick); } else if (soft < 9 && Math.abs(go) < a && chosen.violation <= 0.25) for (let k = 0; k < 4 && Math.abs(go) < a && candidate(turn(about(d, go), w)).violation > 0.25; k++) go = way_ * Math.min(a, Math.abs(go) + K.more, Math.max(Math.abs(go), Math.abs(had) + K.kick));      // quicker where easing over would leave a joint past its range
        bends[c].step = go; if (Math.abs(go - way_ * a) > 1e-6) { chosen = candidate(turn(about(d, go), w)); bends[c] = { ...bends[c], u: chosen.v, rate: 0 }; } }      // and all of a picture's corrections together no further than a joint can turn in one, and an elbow stops before it goes back the other way. Inside a wide crack they slow down before they get there, too
      const { qa, qb } = chosen;
      guy.swing(s, a, qmul(qa, conj(s.Q[a]))); guy.swing(s, b, qmul(qb, conj(s.Q[b]))); return mul(d, Math.max(0, l - far));
    }
    const pressed = (how) => !!how?.arm || !!how?.fit?.startsWith("palm");
    const wingOf = (how) => how?.wing ?? (!how || how.kind === "face" ? 0.30 : 0.85);      // his elbows hang under his hands. Held out to the side they look like a chicken's, and bend his wrists
    const open = (how) => !how || how.kind === "face" || how.kind === "jam";      // on the face, or in a crack too thin for his arm
    const outside = (how) => open(how) || how.kind === "wide" && how.pole[1] > 0;      // the leg he leaves out of an offwidth: its knee has the face beside the crack to keep off
    /** A hand on its way past his own shoulder goes round it, in front and to the outside (side-on in a wide crack, only to the outside): through it, the elbow has nowhere to be. */
    const wrists_ = {}, flung = (t, air, m) => {      // a hand on its way has weight: from one picture to the next it can only speed up or turn aside so much, whatever it is going round
      let w = wrists_[m]; if (manual) return t; if (!w || clock - w.at > 0.2 || clock < w.at) w = wrists_[m] = { at: clock, p: t, was: t, v: [0, 0, 0] }; if (clock > w.at) { w.v = sub(w.p, w.was); w.was = w.p; w.at = clock; }
      if (air > 0) { const to = add(w.was, mul(w.v, 1 - 0.4 * (limb[m > 0 ? "hand_l" : "hand_r"].hang || 0))), d = sub(t, to), l = long(d); const most = now?.single === "throw" ? 0.03 : 0.022; if (l > most) t = add(to, mul(d, most / l)); } w.p = t; return t;
    };
    const around = (to, from, air, m, T) => flung(rounded(to, from, air, m, T), air, m), rounded = (to, from, air, m, T) => { const l = long(sub(to, from)); return air > 0 && l < 0.6 ? add(to, mul(unit(spun(T, [m * 0.7, -0.6 * Math.cos(T) ** 2, 0.25])), 0.24 * smooth(air) * Math.exp(-((l / 0.22) ** 2)))) : to; };
    /** His fingers. They open as the hand leaves, one after another, reach, and shut on the next thing one after another; into a crack they go flat, and swell once they are in. The last of the squeeze comes after the hand is down. */
    const FIRST = { index: 0, middle: 0.03, ring: 0.06, pinky: 0.10, thumb: 0.12 };
    function grab(p, side) {
      const l = limb["hand" + side], air = l.fly < 1, w = l.fly, was = air ? l.from : l.p, shape = (q) => q.how?.shape || q.shape || "jug", to = air ? l.to : l.p, jam = to.how?.kind === "jam";
      const loose = (q, f) => (!q.how && (f === "ring" || f === "pinky") ? 0.10 + 0.08 * Math.sin(q[0] * 37 + q[2] * 61) : 0);      // no two ledges get quite the same hand
      if (air) { fist.set(p, side, shape(was)); fist.set(p, side, "reach", (f) => Math.max(loose(was, f), ease((w - FIRST[f] * 0.8) / 0.42))); if (jam) fist.set(p, side, "slot", () => ease((w - 0.4) / 0.25)); } else fist.set(p, side, jam ? "slot" : "reach");
      const first = jam ? 0.25 : 0.90, squeezed = air ? 0 : l.squeeze ?? 1; fist.set(p, side, shape(to), (f) => (1 - loose(to, f)) * (first * ease((w - 0.42 - FIRST[f]) / 0.46) + (1 - first) * ease(squeezed * 1.36 - FIRST[f] * 3)));
    }
    /** Where the hold is from his wrist: by the shape his hand is going to have there and not the one it has, or opening his fingers would throw his arm back. */
    const tipsOf = (l, over, side) => { const of = (q) => fist.reach(q.how?.shape || q.shape || "jug", side); return l.fly < 1 ? add(mul(of(l.from), 1 - over), mul(of(l.to), over)) : of(l.p); };
    const give = {};      // how much shorter an arm or a leg turned out to be than the sum in tooFar says, as he is bent now
    const palms = {}, shoes = {}, miss = {}, lack = {};                                           // how far each really is from where it should be, once he is posed

    // A shoe can swivel around its contact, but the ankle cannot swivel without
    // limit inside it. Reconstruct a nearby orientation in the shin's frame.
    function safeShoe(Q, shin, m) {
      const table = Joints.TABLE.ankle, r = qmul(conj(shin), Q), f = turn(r, [0, -1, 0]), pitch = clamp(Math.asin(clamp(f[2], -1, 1)), (table.up[0] + 5) * rad, (table.up[3] - 6) * rad), yaw = clamp(Math.atan2(f[0], -f[1]), (table.turn[0] + 5) * rad, (table.turn[3] - 5) * rad), F = [Math.sin(yaw) * Math.cos(pitch), -Math.cos(yaw) * Math.cos(pitch), Math.sin(pitch)], R = unit(cross(Z, F)), U = cross(F, R), wanted = turn(r, X), a = clamp(Math.atan2(dot(wanted, U), dot(wanted, R)), (table.roll[0] + 10) * rad, (table.roll[3] - 10) * rad), across = add(mul(R, Math.cos(a)), mul(U, Math.sin(a)));
      return qmul(shin, facing([0, -1, 0], X, F, across));
    }

    /** How the wrist is bent, and the forearm rolled, with a hand turned Q on a forearm turned L: [degrees, least, most] for each, as limits.js reads them, a little inside its table. */
    function wristed(L, Q, m) {
      const h = hands[m > 0 ? "_l" : "_r"], T = Joints.TABLE, r = qmul(conj(L), Q), d = turn(conj(r), h.fore), flat = (v) => unit(sub(v, mul(h.fore, dot(v, h.fore)))), palm = turn(r, h.palm), a = flat(mul(h.elbow, m)), p = flat(Math.abs(dot(palm, h.fore)) > 0.94 ? turn(r, mul(h.run, -Math.sign(dot(palm, h.fore)))) : palm), deg = 1 / rad;
      return [[Math.atan2(-dot(d, h.palm), dot(d, h.run)) * deg, T.wrist.bend[0] + 12, T.wrist.bend[3] - 12], [Math.asin(clamp(-dot(d, h.thumb), -1, 1)) * deg, T.wrist.side[0] + 7, T.wrist.side[3] - 5], [-m * Math.atan2(dot(cross(a, p), h.fore), dot(a, p)) * deg, T.forearm.roll[0] + 5, T.forearm.roll[3] - 5]];
    }
    /** The nearest a hand can be to Q on that forearm. A grip that wants more than a wrist has is given up a little, and never the wrist. */
    function safeHand(Q, L, m) {
      const h = hands[m > 0 ? "_l" : "_r"], fore = turn(L, h.fore); for (let k = 0; k < 2; k++) {
        const [b, s, r] = wristed(L, Q, m), B = clamp(...b) * rad, D = clamp(...s) * rad; if (b[0] < b[1] || b[0] > b[2] || s[0] < s[1] || s[0] > s[2]) Q = qmul(between(turn(Q, add(add(mul(h.run, Math.cos(D) * Math.cos(B)), mul(h.palm, -Math.cos(D) * Math.sin(B))), mul(h.thumb, -Math.sin(D)))), fore), Q);
        const over = r[0] - clamp(...r); if (over) Q = qmul(about(fore, m * over * rad), Q);
      } return Q;
    }

    function pose() {
      const c = S.side.at, f = S.fold.at, lag = S.lag.at, sway = S.sway.at, breath = Math.sin(clock * 2.1) * 0.012, lx = S.lookX.at, lz = S.lookZ.at, more = {};
      // His back is not one hinge: the small of it does most of the bending and hardly turns, and his ribs do the turning (White & Panjabi's ranges, shared out over the three bones he has)
      if (manual) for (const b of ["spine_01", "spine_02", "spine_03"]) more[b] = [0.032 * f - lag * 0.5 + (b === "spine_03" ? breath : 0), 0.056 * c * 0.9 + sway * 0.35, -0.07 * c + sway * 0.2];
      else ["spine_01", "spine_02", "spine_03"].forEach((b, i) => { more[b] = [(0.096 * f + S.curl.at - lag * 1.5) * [0.50, 0.30, 0.20][i] + (i === 2 ? breath : 0), (S.ribSide.at + sway * 1.05) * [0.42, 0.33, 0.25][i], (S.ribTurn.at + sway * 0.6) * [0.12, 0.33, 0.55][i]]; });
      more.neck_01 = [-0.10 - 0.32 * lz, -0.3 * sway, 0.35 * lx]; more.head = [-0.08 - 0.42 * lz - 0.4 * lag, -0.4 * sway, 0.5 * lx];
      const p = guy.bent(still, more); for (const side of ["_l", "_r"]) grab(p, side);
      const soft_ = open_(), swivelled = K.pivot * rad, T = S.turn.at + S.techTurn.at, L = [Math.cos(T), Math.sin(T), 0], whole = qmul(about(Z, T), qmul(about(Y, S.roll.at), qmul(about(Z, S.yaw.at), about(X, S.pitch.at + S.techPitch.at)))), s = guy.solve(p, whole); guy.move(s, sub(body.p, s.H[id.pelvis])); posedAt = body.p.slice();
      for (const side of ["_l", "_r"]) {
        const m = side === "_l" ? 1 : -1, h = limb["hand" + side], chest = s.Q[id.spine_03], fly = h.fly < 1 ? Math.sin(Math.PI * h.fly) : 0, high = ease((h.p[2] - s.H[id["upperarm" + side]][2] + 0.25) / 0.75);
        guy.swing(s, id["clavicle" + side], about(turn(chest, Y), -m * (2 + 26 * high) * rad)); const ja = s.H[id["clavicle" + side]], jb = s.H[id["upperarm" + side]], short = long(sub(h.p, jb)) / 0.67; const up_ = mix(ease((short - shrugs()[0]) / shrugs()[1]), ease((short - 0.62) / 0.44), soft_ && h.fly < 1 ? smooth(Math.min(h.fly / 0.3, (1 - h.fly) / shrugs()[2])) : 0); const lift = Math.max(up_, yields["hand" + side]); if (lift > 0) guy.swing(s, id["clavicle" + side], slerp([0, 0, 0, 1], between(sub(jb, ja), sub(h.p, ja)), 0.4 * lift));      // his shoulder goes up after the hand all through a reach. Left to the last few centimetres it jumped, and threw his elbow
        chests["hand" + side] = { at: s.H[id["upperarm" + side]].slice(), Q: chest };
        // The hand: fingers up the rock and hooked over the hold, palm to it. In the air it hangs back off the wrist and opens
        const i = id["hand" + side], ha = (h.fly < 1 ? h.from : h.p).how, hb = (h.fly < 1 ? h.to : h.p).how, over = h.fly < 1 ? ease((h.fly - 0.08) / 0.74) : 1, way = unit(sub(h.p, s.H[id["upperarm" + side]])), plain = () => facing(hands[side].run, hands[side].palm, unit([way[0] * 0.65, -0.30 - 0.25 * fly, 0.95 - 0.35 * fly]), [0, -1, -0.15]), Qof = (how) => (how?.run ? facing(hands[side].run, hands[side].palm, how.run, how.palm) : plain()); let Q = ha === hb ? Qof(hb) : slerp(Qof(ha), Qof(hb), over);
        const loose = (how) => (how?.wrist ? 0 : 1), gripped = mix(loose(ha), loose(hb), over), poled = mix(ha?.pole ? 1 : 0, hb?.pole ? 1 : 0, over), pole = hb?.pole && ha?.pole ? ha.pole.map((v, k) => mix(v, hb.pole[k], over)) : hb?.pole || ha?.pole;
        const limp = h.fly < 1 ? ease(h.hang || 0) : 0, hold = mul(turn(Q, tipsOf(h, over, side)), gripped * (1 - limp)); lack["hand" + side] = reach(s, id["upperarm" + side], id["lowerarm" + side], i, around(sub(h.p, hold), s.H[id["upperarm" + side]], fly, m, T), -1, m * mix(wingOf(ha), wingOf(hb), over), fly, 0.25, L, pole, poled * 0.9, 0.06 * mix(open(ha) ? 1 : 0, open(hb) ? 1 : 0, over), Q);
        if (limp) Q = slerp(Q, s.Q[i], limp);
        for (let k = 0; k < (manual ? 3 : 7); k++) {
          const low = s.Q[id["lowerarm" + side]], wanted = Q; if (manual) { const fore = unit(sub(s.H[i], s.H[id["lowerarm" + side]])), run = unit(add(mul(fore, 0.82), mul(turn(Q, hands[side].run), 0.18))); Q = facing(hands[side].run, hands[side].palm, run, hb?.palm || [0, -1, 0]); }
          if (!manual && hb?.kind === "jam" && over > 0) {      // in a crack his hand can only turn the way the crack runs: as he goes up past it his fingers swing down with his forearm, and stay in
            const v = sub(s.H[i], s.H[id["lowerarm" + side]]), up = Math.atan2(hb.run[2], -hb.run[1]), arm = Math.atan2(v[2], -v[1]), tilt = about(X, clamp(clamp(up, arm - 26 * rad, arm + 26 * rad), Math.min(up, 2 * rad), 66 * rad) - up), q = facing(hands[side].run, hands[side].palm, turn(tilt, hb.run), turn(tilt, hb.palm)); Q = over < 1 ? slerp(Qof(ha), q, over) : q;
          }
          else if (!manual && (pressed(ha) || pressed(hb))) {      // a palm flat on a wall can turn on it, and turns to suit his arm
            const v = sub(s.H[i], s.H[id["lowerarm" + side]]), suited = (how) => (pressed(how) ? facing(hands[side].run, hands[side].palm, unit(add(mul(sub(v, mul(how.palm, dot(v, how.palm))), 1 / long(v)), mul(how.run, 0.6))), how.palm) : Qof(how)); Q = ha === hb ? suited(hb) : slerp(suited(ha), suited(hb), over);
          }
          const asked = Q; Q = safeHand(Q, low, m); if (!manual && (Q === wanted || Q === asked && Math.abs(dot4(Q, wanted)) > 0.99999)) break; if (k > 2) Q = slerp(wanted, Q, 0.6); lack["hand" + side] = reach(s, id["upperarm" + side], id["lowerarm" + side], i, around(sub(h.p, mul(turn(Q, tipsOf(h, over, side)), gripped * (1 - limp))), s.H[id["upperarm" + side]], fly, m, T), -1, m * mix(wingOf(ha), wingOf(hb), over), fly, 0.25, L, pole, poled * 0.9, 0.06 * mix(open(ha) ? 1 : 0, open(hb) ? 1 : 0, over), Q);
        }
        if (!manual) { const then = palms[side], dt = then ? clock - then.at : 9; if (then && dt > 0 && dt < 0.2) { const far = 2 * Math.acos(clamp(Math.abs(dot4(then.Q, Q)), 0, 1)), most = Math.min((h.fly < 1 ? 16 : hb?.kind === "jam" ? 14 : 7) * dt, then.step + 0.035); const quick = far > most; if (quick) Q = slerp(then.Q, Q, most / far); for (let k = ha?.kind === "jam" || hb?.kind === "jam" ? 3 : quick ? 1 : 0; k--;) { if (h.fly < 1 || hb?.kind === "jam") Q = slerp(Q, safeHand(Q, s.Q[id["lowerarm" + side]], m), (ha?.kind === "jam" ? 1 : ease(h.fly * 4)) * (hb?.kind === "jam" ? 1 : ease((1 - h.fly) * 4))); lack["hand" + side] = reach(s, id["upperarm" + side], id["lowerarm" + side], i, around(sub(h.p, mul(turn(Q, tipsOf(h, over, side)), gripped * (1 - limp))), s.H[id["upperarm" + side]], fly, m, T), -1, m * mix(wingOf(ha), wingOf(hb), over), fly, 0.25, L, pole, poled * 0.9, 0.06 * mix(open(ha) ? 1 : 0, open(hb) ? 1 : 0, over), Q); } } if (!then || dt > 0) palms[side] = { Q, at: clock, step: then && dt < 0.2 ? 2 * Math.acos(clamp(Math.abs(dot4(then.Q, Q)), 0, 1)) : 0 }; }      // there can be two ways to hold a thing within a wrist's reach, and he goes from one to the other and does not appear in it
        const low = id["lowerarm" + side], axis = unit(offset[i]), r = qmul(conj(s.Q[low]), Q), t = dot(r, axis), tw = Math.atan2(t, r[3]) * 2, half = Math.atan2(Math.sin(tw), Math.cos(tw)) * 0.6; guy.swing(s, low, about(turn(s.Q[low], axis), half));      // the two bones of a forearm share the turn: all of it at the wrist wrings the skin
        guy.swing(s, i, qmul(Q, conj(s.Q[i])));
        const l = limb["foot" + side], air = l.fly < 1 ? l.fly : null, hip = hipsAt["foot" + side] = s.H[id["thigh" + side]].slice(), slid = l.slip ? Math.sin(Math.PI * l.slip) : 0, fa = (air === null ? l.p : l.from).how, fb = (air === null ? l.p : l.to).how, went = air === null ? 1 : ease((air - 0.12) / 0.7), own = mix(fa ? 0 : 1, fb ? 0 : 1, went), toe = add(l.p, [0, (0.022 + 0.02 * slid) * own, -0.13 * slid]), full = stretched(long(sub(add(toe, ANKLE), hip)));
        const stood = 6 - 34 * full, tip = (air === null ? stood : mix(mix(stood, -20, ease(air * 3)), stood, ease(air * 1.6 - 0.6)) - 14 * Math.sin(Math.PI * air) ** 2) * rad, flat = Math.max(tip, -6 * rad - 0.5 * Math.max(0, -tip - 19 * rad)), A = qmul(about(Z, S.yaw.at * 0.5), about(Z, m * 11 * rad)), stand_ = smooth(l.load ?? 1), locking = air === null ? 1 - stand_ : 1, freeing = air === null ? 1 - stand_ : 1 - stand_ * (1 - smooth(air / 0.2));      // on its edge till it is in and down; then he stands on it
        const placed = (how, more, q, part) => (how ? (how.free ? slerp(how[part], part === "heel" ? how.freeHeel : how.free, more) : how[part]) : q), blend = (q, part) => (fa === fb ? placed(fb, locking, q, part) : slerp(manual && l.depart ? (part === "heel" ? l.depart : l.departToes) : placed(fa, freeing, q, part), placed(fb, locking, q, part), went)); let heel = blend(qmul(A, about(X, -tip)), "heel"), toes = blend(qmul(A, about(X, -flat)), "Q"); if (soft_ && fb?.site) { const over = about(Z, -m * swivelled * S["pivot" + side].at); heel = qmul(over, heel); toes = qmul(over, toes); } if (l.hang && l.fly < 1) { const q = qmul(A, about(X, -38 * rad)); heel = slerp(heel, q, ease(l.hang)); toes = slerp(toes, q, ease(l.hang)); } const wedged = toes, inCrack = !manual && fb?.free && (air === null || fa?.free || air > 0.7), kept = (was) => { if (!inCrack) return qmul(heel, qmul(conj(was), toes)); const q = qmul(conj(heel), wedged), a = 2 * Math.acos(clamp(Math.abs(q[3]), 0, 1)); return qmul(heel, slerp([0, 0, 0, 1], q, Math.min(1, 38 * rad / (a || 1)))); };      // a foot wedged in a crack stays as the crack holds it, and what the ankle cannot do the middle of the foot gives, up to a point
        const site = fa?.site && fb?.site ? add(mul(fa.site, 1 - went), mul(fb.site, went)) : fb?.site || fa?.site, ankle = (jamKnee = !manual && fb?.c && !fb.stem ? (fb.kind === 'jam' ? 0.3 : 0.15) : 0, site) ? sub(toe, turn(heel, site)) : sub(sub(toe, turn(toes, [0, -0.070, -0.033])), turn(heel, [m * 0.003, -0.135, -0.066])), knee = (slot = !manual && fb?.c && fb.kind !== "jam" && (!fa?.c || fa.kind !== "jam") ? fb.c : null, S["knee" + side]), dropOf = (how, more) => (how ? (how.drop || 0) + (how.free ? 0.85 * more : 0) : 0.30 + knee.at), kneeOut = mix(dropOf(fa, freeing), dropOf(fb, locking), went), kp = mix(fa?.pole ? 1 : 0, fb?.pole ? 1 : 0, went), kPole = fa?.pole && fb?.pole ? fa.pole.map((v, k) => mix(v, fb.pole[k], went)) : fb?.pole || fa?.pole; lack["foot" + side] = reach(s, id["thigh" + side], id["calf" + side], id["foot" + side], ankle, 1, m * kneeOut + 0.4 * sway, air === null ? 0 : Math.sin(Math.PI * air), 0.36 - 0.06 * (1 - own), L, kPole, kp, open(fa) && open(fb) ? (jamKnee ? 0.08 : 0.05) : outside(fa) && outside(fb) ? 0.07 : 0, heel);
        const F = id["foot" + side], B = id["ball" + side];
        for (let k = 0; k < (manual ? 3 : 7); k++) {
          const was = heel; heel = safeShoe(heel, s.Q[id["calf" + side]], m); if (site) toes = heel; else toes = kept(was);      // the shoe swivels about what it stands on, and keeps its own bend
          if (!manual && Math.abs(dot4(heel, was)) > 0.99999) break; lack["foot" + side] = reach(s, id["thigh" + side], id["calf" + side], F, site ? sub(toe, turn(heel, site)) : sub(sub(toe, turn(toes, [0, -0.070, -0.033])), turn(heel, [m * 0.003, -0.135, -0.066])), 1, m * kneeOut + (manual ? 0 : 0.4 * sway), air === null ? 0 : Math.sin(Math.PI * air), manual ? 0.3 : 0.36 - 0.06 * (1 - own), L, kPole, kp, open(fa) && open(fb) ? (jamKnee ? 0.08 : 0.04) : outside(fa) && outside(fb) ? 0.07 : 0, heel);
        }
        if (!manual) { const then = shoes[side], dt = then ? clock - then.at : 9, by = (a, b) => 2 * Math.acos(clamp(Math.abs(dot4(a, b)), 0, 1)); if (then && dt > 0 && dt < 0.2) { const far = by(then.heel, heel), across = air !== null && (fa?.kind === 'body' || fb?.kind === 'body'), most = Math.min((air === null ? 7 : across ? 6 : 10) * dt, then.step + (across ? 0.02 : 0.035), far * (across ? 0.25 : 0.4) + 0.002); if (far > most) { const was = heel; heel = safeShoe(slerp(then.heel, heel, most / far), s.Q[id["calf" + side]], m); toes = site ? heel : kept(was); for (let k = 0; k < 4; k++) { lack["foot" + side] = reach(s, id["thigh" + side], id["calf" + side], F, site ? sub(toe, turn(heel, site)) : sub(sub(toe, turn(toes, [0, -0.070, -0.033])), turn(heel, [m * 0.003, -0.135, -0.066])), 1, m * kneeOut + 0.4 * sway, air === null ? 0 : Math.sin(Math.PI * air), 0.36 - 0.06 * (1 - own), L, kPole, kp, open(fa) && open(fb) ? (jamKnee ? 0.08 : 0.04) : outside(fa) && outside(fb) ? 0.07 : 0, heel); const held = heel; heel = safeShoe(heel, s.Q[id["calf" + side]], m); if (Math.abs(dot4(heel, held)) > 0.99999) break; toes = site ? heel : kept(held); } } } if (!then || dt > 0) shoes[side] = { heel, at: clock, step: then && dt < 0.2 ? by(then.heel, heel) : 0 }; }
        slot = null; jamKnee = 0; l.posedHeel = heel; l.posedToe = toes; const K = s.H[id["calf" + side]]; s.Q[F] = heel; s.Q[B] = toes; s.H[B] = add(s.H[F], turn(heel, offset[B])); knee.gap = fb?.hip && fb.kind !== "jam" || fa?.hip && fa.kind !== "jam" ? 1 : K[1] - wall.y(K[0], K[2]);
      }
      for (const m of [1, -1]) { const [h, k, a, b] = ["thigh", "calf", "foot", "ball"].map((n) => s.H[id[n + (m > 0 ? "_l" : "_r")]]); legs[m] = [[mixed(h, k, 0.35), k.slice(), 0.07], [k.slice(), a.slice(), 0.052], [add(a, [0, 0, -0.03]), mixed(a, b, 1.45), 0.042]]; }
      // Where his shoulder really is comes from how he is bent, and tooFar only guesses it: what is still short moves him
      const soft = open_(); tug = [0, 0, 0]; for (const n of NAMES) { miss[n] = long(lack[n]); if (!manual) give[n] = cracked(limbsAt) ? 0 : clamp((give[n] || 0) + (limb[n].fly < 1 ? -0.004 : miss[n] > 0.003 ? K.give * miss[n] : -0.0006), 0, 0.12); const on = limb[n].fly < 1 ? (manual ? 0 : 0.5 * smooth((limb[n].fly - 0.6) / 0.4)) : 1; if (on && miss[n] > 0.002 && soft) tug = add(tug, mul(lack[n], on)); else if (on && miss[n] > 0.004) body.p = add(body.p, mul(lack[n], manual ? 0.5 : Math.min(on * (S.deep.at > 0.05 && !thin(spots()) ? 0.25 : 0.5), K.pull / miss[n]))); }
      for (const k of ["knee_l", "knee_r"]) { const room = cracked(spots()) && !manual ? 0.075 : 0.055; if (S[k].gap < room && soft) tug[1] += (room - S[k].gap) * 0.5; else if (S[k].gap < room) body.p[1] += Math.min(NAMES.some((n) => limb[n].p.how?.stack) ? 0.018 : S[k].gap < 0 ? K.shove : 0.010, (room - S[k].gap) * 0.4); }      // and a knee against the rock pushes him off it
      if (!manual) { const c_ = sub(Load.mass(guy, s), body.p); comOff = comOff.map((v, i) => v + (c_[i] - v) * 0.2); }
      return s;
    }

    for (const n of NAMES) { const m = sideOf(n), foot = n.startsWith("foot"), first = (n === "foot_l" || n === "hand_r") ? 0.2 : -0.2; limb[n] = { p: [start[0] + m * WIDE[foot ? "foot" : "hand"], 0, start[1] + (foot ? 0.30 : 1.785) + first], fly: 1, down: true }; }
    for (const n of NAMES) { const l = limb[n], h = wall.near(l.p[0], l.p[2], 0.3).sort((a, b) => Math.hypot(a.x - l.p[0], a.z - l.p[2]) - Math.hypot(b.x - l.p[0], b.z - l.p[2]))[0]; if (h) { l.p = n.startsWith("foot") ? contact(h, n) : ledge(h); l.hold = h; } else if (n.startsWith("foot")) l.p = contact({ x: l.p[0], y: wall.y(l.p[0], l.p[2]) + 0.006, z: l.p[2] }, n, "smear"); else l.p[1] = wall.y(l.p[0], l.p[2]) + 0.012; }
    turnOf = 1; S.hard.at = S.hard.to = hardness(spots(), [start[0], 0, start[1] + 1]); body.p = settled(spots()); was = body.p.slice(); sent = body.p.slice(); flow.p = body.p.slice(); S.pace.at = 1 / TIME; S.room.at = kneeRoom(spots(), body.p); S.flow.at = S.flow.to = thin(spots()) ? K.flow : K.wide;

    const api = {
      /** The crack each hand and foot is in or on its way in or out of, for whoever draws him: a shoe is wider than most cracks he puts it in, and has to give, and so has a hand. [middle, half its width, the rock's face, how far the middle moves for each metre up, at what height], or null. In the order of NAMES. */
      shod: () => NAMES.map((n) => { const l = limb[n], h = [l.p, l.fly < 1 ? l.to : l.p, l.fly < 1 ? l.from : l.p].map((p) => p.how).find((h) => h?.kind === "jam"); if (!h) return null; const z = l.p[2], x = h.c.x(z); return [x, h.c.wide(z) / 2, wall.y(x, z), (h.c.x(z + 0.05) - h.c.x(z - 0.05)) * 10, z]; }),
      /** Where his fingertips are, in a pose from pose(). */
      pads: (s, side) => fist.pads(s, side),
      /** want: { x: -1 to 1, + is his left; z: up; fast }. */
      step(dt, want) { seen += Math.min(dt, 0.1); while (seen >= 1 / 120) { seen -= 1 / 120; tick(1 / 120, want); for (const k of ["knee_l", "knee_r"]) S[k].go(clamp((0.10 - (S[k].gap ?? 1)) * 20, 0, 1.3), 14, 1, 1 / 120); } },
      pose, limb, body, miss, springs: S, get stuck() { return stuck; }, get steps() { return steps; }, get busy() { return !!now; }, get now() { return now; },
      /** A movement study supplies actual contacts and a balance intention, not joint keyframes. */
      stance(at, intent = {}) { manual = true; style = intent; now = null; for (const n of NAMES) { Object.assign(limb[n], { p: at[n], fly: 1, squeeze: 1, down: true, hold: null }); } body.p = intent.hip?.slice() || rest(at); body.v = [0, 0, 0]; was = body.p.slice(); S.techTurn.at = (intent.turn || 0) * rad; S.techPitch.at = (intent.pitch || 0) * rad; return api; },
      move(n, p, intent = {}) { if (now || !NAMES.includes(n)) return false; manual = true; style = { ...style, ...intent }; const at = spots(), next = { ...at, [n]: p }; launch({ pair: p === at[n] ? [] : [n], got: { [n]: { p, hold: null } }, from: body.p.slice(), end: intent.hip?.slice() || rest(next), d: [p[0] - at[n][0], p[2] - at[n][2]], s: 0, duration: intent.seconds || 1.4 }); return true; },
      /** What each hand and foot is doing: "hand", "fist", "arm bar", "sidepull", ... ; nothing for a ledge or bare rock. For sound, and for whatever wants to say so. */
      get doing() { return Object.fromEntries(NAMES.map((n) => [n, limb[n].p.how?.fit || null])); }
    };
    // He has been hanging there a moment. It is most of what making him costs, so settle(ms) can do it a little at a time, over as many pictures as it takes; the same steps either way, so the same man
    let hung_ = 0; api.settle = (ms = Infinity) => { const from = performance.now(); while (hung_ < (open_() ? 90 : 40)) { api.step(1 / 60, { x: 0, z: 0 }); pose(); hung_++; if (performance.now() - from >= ms) break; } return hung_ >= (open_() ? 90 : 40); };
    if (!later) api.settle();
    return api;
  }
  return { make, NAMES, KIND, fits, contact };
})();
if (typeof module === "object") module.exports = Climb;
