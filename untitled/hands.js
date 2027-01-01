"use strict";
/* What his fingers do. No page and no graphics in here, like person.js: `Hands.make(guy)`, then set() puts a shape on a hand and pads() says where his fingertips ended up.

   Ric, 2026-12-30: "Put more look into the actual fingers and hands and the feet. The point is making it looking realistic". Before this one number shut every finger of a hand by the
   same amount, so a fist was a claw and a hand jam was flat. Here every knuckle has its own angle, in degrees, as a doctor would write it: 0 is straight, and the three are the knuckle
   (against the back of the hand), the middle joint and the end one. A thumb does not bend in one plane, so it is said as where its three bones point.

   Where they come from: the middle joint is what motion capture of climbers measured (about 70 in a half crimp and 39 with an open hand, https://pmc.ncbi.nlm.nih.gov/articles/PMC11048272/);
   the end one is straight or a little back in a crimp; the jams are the crack climbers' own accounts (PERSON.md, "Cracks"). */
const Hands = (() => {
  const { qmul, turn, about, slerp, between, conj } = typeof Person === "object" ? Person : require("./person.js");
  const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const FINGERS = ["index", "middle", "ring", "pinky"], rad = Math.PI / 180, TIP = 0.021, SKIN = 0.007;      // from the last joint to the middle of a fingertip's pad, and from the bone out to the skin
  /* bend: [knuckle, middle, end] for index, middle, ring and little finger. apart: how far each leans to the thumb's side, in degrees; his knuckles are wider than his fingers, so side by side is a little together.
     thumb: which way its three bones point: [along the hand, out of the palm, to the thumb's side]. */
  const SHAPES = {
    // Hanging in the air: each finger a little more shut than the one before it, which is what a hand does when nobody is telling it anything
    loose: { bend: [[16, 26, 12], [20, 32, 16], [25, 36, 18], [30, 38, 20]], apart: [3, 1, -1, -4], thumb: [[0.72, 0.42, 0.55], [0.88, 0.32, 0.34], [0.94, 0.28, 0.18]] },
    // Reaching for something: open, but not stiff
    reach: { bend: [[4, 20, 10], [6, 24, 12], [10, 26, 13], [14, 24, 12]], apart: [8, 2, -5, -13], thumb: [[0.66, 0.35, 0.66], [0.80, 0.25, 0.55], [0.88, 0.22, 0.42]] },
    // A small ledge: the middle joints square, the ends pressed flat, the thumb laid against the first finger
    crimp: { bend: [[26, 78, -4], [20, 84, -6], [24, 80, -4], [38, 70, 0]], apart: [-3, 0, 2, 3], thumb: [[0.66, 0.52, 0.54], [0.80, 0.58, 0.16], [0.82, 0.57, -0.02]] },
    // A big one: the whole hand hangs over it
    jug: { bend: [[34, 58, 30], [30, 64, 32], [34, 62, 32], [44, 54, 28]], apart: [-1, 0, 0, -1], thumb: [[0.68, 0.45, 0.58], [0.86, 0.42, 0.28], [0.90, 0.42, 0.10]] },
    // Round an upright edge, open-handed
    hook: { bend: [[18, 42, 22], [16, 48, 26], [20, 48, 26], [28, 44, 24]], apart: [2, 0, -1, -4], thumb: [[0.62, 0.40, 0.68], [0.80, 0.42, 0.44], [0.86, 0.42, 0.28]] },
    // Fingers sunk in a crack no wider than they are, one above the other
    // Fingers locked in a crack: the thumb does not fit, and lies on the rock outside, below them
    lock: { bend: [[1, 7, 4], [-1, 7, 4], [1, 8, 4], [4, 12, 7]], apart: [-6, 0, 3, 7], thumb: [[0.62, 0.20, 0.76], [0.60, 0.05, 0.80], [0.62, -0.05, 0.78]] },
    slot: { bend: [[1, 7, 4], [-1, 7, 4], [1, 8, 4], [4, 12, 7]], apart: [-6, 0, 3, 7], thumb: [[0.74, 0.30, 0.60], [0.92, 0.22, 0.32], [0.97, 0.18, 0.12]] },
    // Baggy fingers: the index wraps over the thumb; the remaining fingers follow.
    // This is a fitted shape for this hand, not a universal crack-size boundary.
    ring: { bend: [[10, 16, 8], [4, 11, 6], [2, 11, 6], [3, 13, 7]], apart: [-7, -1, 3, 6], thumb: [[0.72, 0.30, 0.62], [0.95, 0.22, 0.02], [0.96, 0.18, -0.12]] },
    // A hand jam: the fingers straight but bent at the knuckles, tips on one wall and the back of the hand on the other, and the thumb pushed across the palm to the little finger, which is what makes it wide
    cup: { bend: [[44, 14, 8], [48, 14, 8], [48, 16, 8], [46, 18, 10]], apart: [-5, 0, 3, 6], thumb: [[0.62, 0.70, 0.34], [0.74, 0.62, -0.26], [0.80, 0.48, -0.36]] },
    // A real fist, the thumb shut down over the first two fingers
    fist: { bend: [[88, 106, 66], [90, 108, 66], [91, 108, 66], [92, 104, 64]], apart: [-2, 0, 1, 2], thumb: [[0.78, 0.48, 0.40], [0.58, 0.76, -0.28], [0.22, 0.38, -0.90]] },
    // Flat on a wall, pushing
    flat: { bend: [[2, 5, 3], [0, 4, 2], [2, 5, 3], [5, 8, 4]], apart: [10, 2, -6, -17], thumb: [[0.64, 0.18, 0.74], [0.80, 0.08, 0.59], [0.88, 0.00, 0.47]] }
  };

  function make(guy) {
    const { id, head } = guy, built = {}, made = {};
    for (const s of ["_l", "_r"]) {
      const H = (b) => head[id[b + s]], wrist = H("hand"), run = unit(sub(H("middle_01"), wrist)), across = sub(H("index_01"), H("pinky_01")), thumb = unit(sub(across, mul(run, dot(across, run)))); let palm = unit(cross(run, thumb)); if (dot(palm, sub(H("middle_03"), H("middle_02"))) < 0) palm = mul(palm, -1);
      const f = {}; for (const n of FINGERS) { const d = [sub(H(n + "_02"), H(n + "_01")), sub(H(n + "_03"), H(n + "_02"))].map(unit), flat = unit(sub(d[0], mul(palm, dot(d[0], palm)))), hinge = unit(cross(flat, palm)), up = (v) => Math.atan2(dot(v, palm), dot(v, flat)) / rad; f[n] = { hinge, aside: Math.atan2(dot(flat, thumb), dot(flat, run)) / rad, own: [up(d[0]), up(d[1]) - up(d[0]), 6], tip: d[1] }; }      // hinge: a turn about it shuts the finger. own: how bent it already is as he was built
      const t = [sub(H("thumb_02"), H("thumb_01")), sub(H("thumb_03"), H("thumb_02"))].map(unit); built[s] = { run, thumb, palm, f, t: [t[0], t[1], t[1]] };
    }
    /** Every bone's turn for a shape, kept once worked out. spec: a name in SHAPES, or one like them. */
    function shape(spec, s) {
      const key = typeof spec === "string" ? spec + s : null; if (key && made[key]) return made[key]; const { bend, apart, thumb } = SHAPES[spec] || spec, b = built[s], q = {};
      FINGERS.forEach((n, i) => { const { hinge, own, aside } = b.f[n], a = bend[i].map((v, k) => (v - own[k]) * rad); q[n + "_01" + s] = qmul(about(unit(cross(b.run, b.thumb)), (apart[i] - aside) * rad), about(hinge, a[0])); q[n + "_02" + s] = about(hinge, a[1]); q[n + "_03" + s] = about(hinge, a[2]); });
      let Q = [0, 0, 0, 1]; thumb.forEach((d, k) => { const to = unit(add(add(mul(b.run, d[0]), mul(b.palm, d[1])), mul(b.thumb, d[2]))), more = between(turn(Q, b.t[k]), to), next = qmul(more, Q); q[`thumb_0${k + 1}${s}`] = qmul(conj(Q), next); Q = next; });
      if (key) made[key] = q; return q;
    }
    /** Puts a hand in a shape, or part of the way there from how it is, in a pose from guy.at. t(finger): how far, 0 to 1: they need not all go at once. */
    function set(pose, s, to, t) { const b = shape(to, s); for (const n in b) pose.q[id[n]] = t ? slerp(pose.q[id[n]], b[n], t(n.slice(0, n.indexOf("_")))) : b[n]; }
    /** The middle of the pads of his first three fingers, as he is posed: what a hold touches. */
    function pads(pose, s) { let p = [0, 0, 0]; for (const n of ["index", "middle", "ring"]) { const i = id[n + "_03" + s], f = built[s].f[n]; p = add(p, add(pose.H[i], turn(pose.Q[i], add(mul(f.tip, TIP), mul(built[s].palm, SKIN))))); } return mul(p, 1 / 3); }
    /** The same, from his wrist and in his hand's own frame, for a shape once it is all the way shut. */
    const where = {}; function reach(spec, s) {
      const key = spec + s; if (where[key]) return where[key]; const q = shape(spec, s), at = (b) => head[id[b + s]], H = {}, Q = {}; for (const n of ["index", "middle", "ring"]) { let u = "hand"; H.hand = [0, 0, 0]; Q.hand = [0, 0, 0, 1]; for (const k of ["_01", "_02", "_03"]) { const b = n + k; H[b] = add(H[u], turn(Q[u], sub(at(b), at(u)))); Q[b] = qmul(Q[u], q[b + s]); u = b; } }
      let p = [0, 0, 0]; for (const n of ["index", "middle", "ring"]) p = add(p, add(H[n + "_03"], turn(Q[n + "_03"], add(mul(built[s].f[n].tip, TIP), mul(built[s].palm, SKIN))))); return (where[key] = mul(p, 1 / 3));
    }
    return { set, pads, reach, shape, built };
  }
  return { make, SHAPES, FINGERS };
})();
if (typeof module === "object") module.exports = Hands;
