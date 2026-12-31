"use strict";
/* Climbing, worked out live. No page and no graphics in here, like person.js, which it stands on: `Climb.make(guy, wall)`, then step(seconds, want) and pose().

   Ric, 2026-12-30: "generate a procedural animation using spring physics/sine waves to do climbing animations", then "Build it". Nothing is played back. Each hand and foot goes to a real hold,
   his body is carried by springs, and the arms and legs are worked out from where those are. What is designed, and not left to the springs, is the timing: it is the climb he asked
   for (PERSON.md, "Climb"), the ladder with Link's surge in it: opposite hand and foot together, a leg that drives long, a beat, and the next.

   Metres, in the wall's own frame, which is his: Z up, the rock is toward -Y, his left is +X. The game turns that to face whichever wall he is on.
   wall: { y(x, z): where the rock's face is; near(x, z, r): holds within r, each { x, y, z }, the point on top that fingers and toes go to }. */
const Climb = (() => {
  const { qmul, turn, about, slerp, between, conj, ease } = typeof Person === "object" ? Person : require("./person.js"), Fingers = typeof Hands === "object" ? Hands : require("./hands.js");
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], long = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / (long(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const smooth = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (6 * t - 15) + 10); };
  const X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], rad = Math.PI / 180;
  const NAMES = ["hand_l", "hand_r", "foot_l", "foot_r"], PAIRS = [["foot_l", "hand_r"], ["foot_r", "hand_l"]], sideOf = (n) => (n.endsWith("_l") ? 1 : -1);

  const TIME = 0.6, FAST = 0.40, UP = 0.46, ACROSS = 0.27;                    // seconds a step takes, and hurried; how far one carries him, up and sideways
  const DRIVE = 0.80, OFF = 0.50, CLOSE = 0.40;                                          // how much of the climbing is in the push; how far his hips hang from the rock, and how close he pulls them in to reach further
  const HANDS = 0.72, FEET = 0.775, WIDE = { hand: 0.18, foot: 0.115 };    // the middle of his hands above his hips, of his feet below them, and how far each is out to its side
  const LEG = 0.90, ARM = 0.625, NEAR = 0.45;                              // the furthest an ankle gets from its hip and a grip from its shoulder; and the nearest that ankle, a knee bent about 120 degrees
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
       pole: which way the elbow or knee goes; or only how far out to the side: wing for an elbow, drop for a knee    out: how far it must come straight out before it can go anywhere else; n: which way out is
       hip: [x, y] where it wants his hips, dz: how high above them it should be, turn: which way it wants him to face. His body goes where the four of them say between them, so he goes over from one kind of climbing to the next a limb at a time. */
  const JAM = 0.50, KIND = { jam: { up: 0.25, time: 0.95 }, wide: { up: 0.23, time: 1.65 }, body: { up: 0.25, time: 1.35 } }, fits = (w) => (w < 0.13 ? "jam" : w < 0.38 ? "wide" : w < 1.15 ? "body" : null);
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

  /** Where hand or foot n goes in crack c at height z. f: which way he faces if he has to turn side-on, 1 to his left (his right side is in then). front: in a chimney, on the wall he faces. */
  function into(wall, c, n, z, kind, f, front, stem) {
    const m = sideOf(n), foot = n.startsWith("foot"), w = c.wide(z), h = w / 2, x = c.x(z), y = wall.y(x, z); if (w < 0.012 || fits(w) !== kind) return null; const give = (p, how) => { p.how = { kind, c, foot, ...how }; return p; };
    if (kind === "jam") {
      const hip = [x, y + JAM], base = { hip, turn: 0, n: Y };
      if (foot) { const deep = w < 0.034 ? 0.012 : w < 0.05 ? 0.045 : 0.115; return give([x - m * (h - 0.004), y - deep, z], { ...base, ...footed(about(Y, m * (w < 0.034 ? 52 : 70) * rad), m), roll: 26 * rad, drop: 0.95, dz: -0.72, out: deep + 0.03, fit: "toes" }); }
      if (w < 0.034) return give([x, y + 0.108, z], { ...base, wrist: true, ...leant(unit([0, -0.86, 0.51]), [m, 0, 0], 2.5 * rad), shape: "slot", pole: [m * 0.55, 0.45, -1], dz: 0.70, out: 0.085, fit: "finger" });      // thumb down, the elbow brought down after to twist them tight
      if (w < 0.086) { const c = cup(w); return give([x, y + 0.012, z], { ...base, wrist: true, ...leant(unit([0, -0.70, 0.71]), [-m, 0, 0], c.lean), shape: c.name, pole: [m * 0.3, 0.45, -1], dz: 0.70, out: 0.09, fit: "hand" }); }      // thumb up and folded into the palm
      return give([x, y + 0.005, z], { ...base, wrist: true, run: unit([0, -0.74, 0.67]), palm: unit([0, -0.67, -0.74]), shape: "fist", pole: [m * 0.45, 0.45, -1], dz: 0.70, out: 0.08, fit: "fist" });
    }
    const inside = m === -f; if (kind === "wide") {
      const base = { hip: [x - f * 0.02, y + 0.12], turn: f * 76 * rad, n: Y, out: 0 };
      if (foot) { const a = Math.acos(Math.min(1, w / 0.285)); return give([x + f * (h - 0.006), y - (inside ? 0.34 : 0.03), z], { ...base, ...footed(qmul(about(Z, Math.atan2(f * Math.cos(a), Math.sin(a))), about(X, -13 * rad)), m), pole: inside ? [f * 0.15, -1, 0.35] : [f * 0.8, 1, 0.3], dz: inside ? -0.62 : -0.77, fit: "heel and toe" }); }
      if (inside) return give([x + f * (h - 0.035), y - 0.39, z], { ...base, wrist: true, run: unit([0, -0.97, 0.1]), palm: [f, 0, 0], shape: "flat", pole: [-f * 0.6, 0.1, -1], dz: 0.38, fit: "arm bar" });
      return give([x + f * (h - 0.002), y - 0.030, z], { ...base, run: unit([-f * 0.50, -0.12, 0.86]), palm: unit([f * 0.1, -1, 0]), shape: "hook", pole: [f * 0.8, 0.8, -0.8], dz: 0.68, fit: "edge" });
    }
    if (stem) {      // on his way out of a chimney: in its mouth, facing in, a foot and a hand on each side
      const base = { hip: [x + stem * 0.10, y + 0.26], turn: 0, stem, n: [-m, 0, 0], out: 0 }; if (foot) return give([x + m * (h - 0.004), y - 0.07, z], { ...base, ...footed(about(Y, -m * 52 * rad), m), drop: 0.5, dz: -0.66, fit: "stem" });
      return give([x + m * (h - 0.03), y + 0.01, z], { ...base, n: Y, wrist: true, run: unit([0, -0.78, 0.62]), palm: [m, 0, 0], shape: "flat", wing: 1, dz: 0.32, fit: "palm" });
    }
    const hy = y - 0.40, s = front ? f : -f, base = { hip: [x - f * (h - 0.15), hy], turn: f * 90 * rad, front, n: [-s, 0, 0], out: 0 };
    if (foot) return give([x + s * (h - 0.004), hy + m * f * 0.105, z], { ...base, ...footed(qmul(about(Z, f * 90 * rad), about(X, (front ? -87 : 87) * rad)), m, 15), drop: 0.15, dz: front ? -0.32 : -0.70, near: 0.34, fit: front ? "foot in front" : "foot under him" });
    if (front) return w > 0.68 ? null : give([x + f * (h - 0.04), hy + m * f * 0.23, z], { ...base, wrist: true, run: unit([f * 0.3, 0, 0.95]), palm: unit([f, 0, -0.3]), shape: "flat", pole: [0, m * f * 0.9, -1], dz: 0.42, fit: "palm in front" });
    return give([x - f * (h - 0.035), hy + m * f * 0.27, z], { ...base, wrist: true, run: unit([-f * 0.05, m * f * 0.25, -0.95]), palm: unit([-f, 0, 0.05]), shape: "flat", pole: [f * 0.3, m * f, 0.4], dz: 0.06, fit: "palm behind" });
  }
  /** A hand round an upright edge: fingers behind it, thumb up, and his weight away from it. */
  const sidepull = (h) => { const m = h.side, p = [h.x + m * 0.004, h.y, h.z]; p.how = { kind: "face", fit: "sidepull", lean: -m, run: unit([m * 0.68, -0.22, 0.70]), palm: unit([-m * 0.15, -1, 0]), shape: "hook", pole: [m * 0.35, 0.5, -1] }; return p; };

  function make(guy, wall, start = [0, 0]) {
    const { id, offset, head } = guy, still = guy.at("stand", 0), fist = Fingers.make(guy), H0 = (b) => head[id[b]];
    // His hands as they were built: which way the fingers run, and which way the palm looks (the way the fingers already bend)
    const hands = Object.fromEntries(["_l", "_r"].map((s) => { const run = unit(sub(H0("middle_01" + s), H0("hand" + s))), curl = sub(H0("middle_03" + s), H0("middle_02" + s)); return [s, { run, palm: unit(sub(curl, mul(run, dot(curl, run)))) }]; }));
    const body = { p: [0, 0, 0], v: [0, 0, 0] }, S = {}; for (const k of ["roll", "yaw", "pitch", "side", "fold", "lookX", "lookZ", "lag", "sway", "knee_l", "knee_r", "pace", "turn", "deep"]) S[k] = spring();
    const limb = {}; let turnOf = 0, now = null, clock = 0, was = [0, 0, 0], stuck = false, steps = 0, seen = 0, face = 1, leave = 0, shy = null, held = 0;      // face: which way he turns in a wide crack; shy: the crack he has just climbed out of; held: seconds he has been told to go sideways in one

    /** Where his hips want to be for hands and feet at these places: between what his arms and his legs say, and never out of reach of either. */
    function rest(at) {
      let x = 0, z = 0, y = 0, lean = 0; for (const n of NAMES) { const p = at[n], h = p.how, foot = n.startsWith("foot"); x += (h?.hip ? h.hip[0] : p[0] - (cracked(at) ? sideOf(n) * WIDE[foot ? "foot" : "hand"] : 0)) * (foot ? 0.3 : 0.2); z += (p[2] - (h?.dz ?? (foot ? -FEET : HANDS))) / 4; if (h?.lean) lean += h.lean; }
      const T = turned(at), g = [x + clamp(lean, -1, 1) * 0.13, 0, z], free = NAMES.filter((n) => !at[n].how?.hip).length, own = NAMES.reduce((a, n) => a + (at[n].how?.hip ? at[n].how.hip[1] : 0), 0); y = (own + (free ? free * (lie(g[0], g[2]) + OFF) : 0)) / 4; g[1] = y;
      let q = g; for (let k = 0; k < 8; k++) { y = (own + (free ? free * (lie(q[0], q[2]) + OFF) : 0)) / 4; q[1] = clamp(q[1], y - (OFF - CLOSE), y + 0.04); for (const n of NAMES) { const e = tooFar(n, at[n], q, 0.995, T); if (e) q = add(q, mul(e, 0.6)); } } return q;
    }
    const cracked = (at) => NAMES.some((n) => at[n].how?.hip), turned = (at) => NAMES.reduce((a, n) => a + (at[n].how?.turn || 0) / 4, 0);
    /** Which way and how far his hips must go for a hand or foot to reach, or for a leg not to be folded flat. T: how far round he is turned. */
    function tooFar(n, spot, g, most = 1, T = 0) {
      const m = sideOf(n), foot = n.startsWith("foot"), J = foot ? HIP : SHOULDER, j = add(g, spun(T, [J[0] * m, J[1], J[2]])), how = spot.how, t = foot && !how ? stretched(long(sub(add(spot, ANKLE), j))) : 0, w = sub(foot ? add(spot, how ? how.ankle : ANKLE.map((v, i) => mix(v, TOES[i], t))) : spot, j), l = long(w), far = (foot ? (how ? 0.88 : LEG) : how?.kind === "jam" ? 0.55 : how?.wrist ? 0.515 : how ? 0.595 : ARM) * most, near = how?.near ?? NEAR; return l > far ? mul(w, (l - far) / l) : foot && l < near ? mul(w, (l - near) / l) : null;
    }
    const lie = (x, z) => { let sum = 0, top = -9; for (const [a, b] of [[0, 0], [0, 0.45], [0, -0.45], [0.22, -0.05], [-0.22, -0.05], [0, 0.22]]) { const y = wall.y(x + a, z + b); sum += y / 6; top = Math.max(top, y); } return mix(sum, top, 0.6); };      // the rock he lies along: mostly by what sticks out furthest, or his knees go into it
    const spots = () => Object.fromEntries(NAMES.map((n) => [n, limb[n].p]));

    /** How far short the worst of them is when his hips are at g: a hand and a foot can each be in reach and still pull him two ways. */
    const strain = (at, g) => Math.max(...NAMES.map((n) => { const e = tooFar(n, at[n], g, 1, turned(at)); return e ? long(e) : 0; }));

    /** The best few holds for a hand or foot near where it would like to be, best first. A foot with none stands on the bare rock; a hand with none has nowhere to go. */
    function pick(n, want, g, at, wide) {
      const m = sideOf(n), foot = n.startsWith("foot"), other = at[n.slice(0, 5) + (m > 0 ? "r" : "l")], over = at[(foot ? "hand" : "foot") + n.slice(4)]; const all = [];
      for (const h of wall.near(want[0], want[2], foot ? Math.min(wide, 0.26) : wide)) {
        if (h.side && (foot || h.side !== m)) continue; const across = m * (h.x - other[0]), far = Math.abs(h.z - other[2]); if (across < (far > 0.3 ? -0.04 : 0.09) || (foot ? over[2] - h.z < 0.55 : h.z - over[2] < 0.55) || tooFar(n, [h.x, h.y, h.z], g, 0.99, turned(at) / 2)) continue;
        const c = Math.hypot((h.x - want[0]) * 1.25, h.z - want[2]); all.push({ p: h.side ? sidepull(h) : ledge(h), hold: h, cost: c - (h.side ? 0.03 : 0) });
      }
      if (all.length || !foot || want[2] < 0.03) return all.sort((a, b) => a.cost - b.cost).slice(0, 4);
      const x = m * (want[0] - other[0]) < 0.09 ? other[0] + 0.09 * m : want[0], p = [x, wall.y(x, want[2]) + 0.012, want[2]]; return wall.crack?.(x, want[2])?.off < 0.03 || tooFar(n, p, g, 0.99) ? [] : [{ p, hold: null, cost: 0.2 }];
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
    function planIn(way, at, g) {
      const to = seek(way, g); return to && (inside(to, way, at, g) || (to.stem === 1 && !leave && inside({ ...to, stem: undefined }, way, at, g)) || null);
    }
    function inside(to, way, at, g) {
      const { c, kind, stem } = to, up = Math.abs(way[1]) > 0.25 ? Math.sign(way[1]) * Math.min(1, Math.abs(way[1]) * 1.3) : 0, inIt = (n) => at[n].how?.c === c && at[n].how.kind === kind && at[n].how.stem === stem, all = NAMES.every(inIt); if (all && !up) return { rest: true };
      const near = Math.sign(c.x(g[2]) - g[0]) || 1, behind = (n) => { const h = at[n].how; return inIt(n) ? (at[n][2] - g[2] - h.dz) * up : -1 - (sideOf(n) === near ? 0.2 : 0); }, trail = (pair) => pair.reduce((a, n) => a + behind(n), 0);
      const goal = (n, k) => {
        const other = at[n.slice(0, 5) + (sideOf(n) > 0 ? "r" : "l")], was = at[n].how, across = other.how?.kind === "body" ? other.how.front : null, foot = n.startsWith("foot"); let front = foot ? (inIt(n) ? (was.front ? across !== true : true) : across === null ? sideOf(n) === -face : !across) : true;      // the foot under him goes to the front; the one in front goes back under him if the other is there to hold him
        const probe = (fr) => { const a = into(wall, c, n, g[2], kind, face, fr, stem); if (!a) return null; const z = g[2] + up * KIND[kind].up * 1.5 * k + a.how.dz; let p = into(wall, c, n, z + (up ? 0 : k), kind, face, fr, stem); if (p && kind !== "body" && other.how?.c === c && Math.abs(z - other[2]) < 0.15) p = into(wall, c, n, other[2] + 0.17 * (up < 0 || (up === 0 && z < other[2]) ? -1 : 1), kind, face, fr, stem); return p; };
        return (n.startsWith("hand") && probe(true)) || probe(foot ? front : false);
      };
      const pairs = PAIRS.slice().sort((a, b) => trail(a) - trail(b)), tries = [...pairs, ...NAMES.slice().sort((a, b) => behind(a) - behind(b)).map((n) => [n])];
      for (const pair of tries) for (const k of up ? [1, 0.75, 0.5, 0.25] : [0, 0.12, -0.12, 0.24, -0.24]) {
        const got = {}, next = { ...at }; let ok = true; for (const n of pair) { const p = goal(n, k); if (!p) { ok = false; break; } got[n] = { p, hold: null }; next[n] = p; } if (!ok) continue;
        const end = rest(next), fresh = pair.some((n) => !inIt(n)), gain = (end[2] - g[2]) * up; if (strain(next, end) > (fresh ? 0.05 : 0.025) || (!fresh && gain < 0.03)) continue; if (PAIRS.includes(pair)) turnOf = PAIRS.indexOf(pair); return { pair, got, from: g, end, d: [0, up], s: 0, kind };
      }
      return null;
    }

    /** Chooses where the next hand and foot go. No good place at the size of step he likes: a smaller one, then holds further off his line. */
    function plan(way) {
      const at = spots(), g = rest(at), size = Math.hypot(way[0], way[1]) || 1, d = [way[0] / size, way[1] / size], inIt = planIn(d, at, g); if (inIt) return inIt;
      for (const pair of [PAIRS[turnOf], PAIRS[1 - turnOf]]) for (const [k, wide] of [[1, 0.24], [0.8, 0.28], [0.6, 0.32], [0.9, 0.40], [0.4, 0.40]]) {
        const to = [g[0] + d[0] * ACROSS * k, 0, g[2] + d[1] * UP * k]; to[1] = lie(to[0], to[2]) + OFF; const lists = pair.map((n) => {
          const foot = n.startsWith("foot"), m = sideOf(n), want = [to[0] + m * WIDE[foot ? "foot" : "hand"] + d[0] * ACROSS / 2 * k, 0, to[2] + (foot ? -FEET : HANDS) + d[1] * UP / 2 * k]; return pick(n, want, to, at, wide);
        });
        const both = lists[0].flatMap((a) => lists[1].map((b) => [a, b])).sort((a, b) => a[0].cost + a[1].cost - b[0].cost - b[1].cost);
        for (const [a, b] of both) {
          const next = { ...at, [pair[0]]: a.p, [pair[1]]: b.p }, end = rest(next), gain = (end[0] - g[0]) * d[0] + (end[2] - g[2]) * d[1]; if (gain < 0.07 || strain(next, end) > 0.02) continue;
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
        for (const h of wall.near(g[0] + d[0] * 0.3, h0, 0.65)) if (!(h.side && (foot || h.side !== m))) found.push({ p: h.side ? sidepull(h) : ledge(h), hold: h });
        if (foot) for (let x = -0.1; x < 0.6; x += 0.1) for (const z of [0, 0.15, -0.12, 0.3]) { const X = g[0] + d[0] * x, q = [X, wall.y(X, h0 + z) + 0.012, h0 + z]; if (q[2] > 0.03 && !(wall.crack?.(X, q[2])?.off < 0.03)) found.push({ p: q, hold: null }); }
        for (const a of found) a.cost = Math.hypot(a.p[0] - g[0] - d[0] * 0.25, a.p[2] - h0) + (a.hold ? 0 : 0.1) + Math.max(0, 0.08 - m * (a.p[0] - other[0])) * (foot ? 1.5 : 3);
        for (const a of found.sort((a, b) => a.cost - b.cost).slice(0, 14)) { const next = { ...at, [n]: a.p }, end = rest(next); if ((a.p[0] - at[n][0]) * d[0] + (a.p[2] - at[n][2]) * d[1] < 0.08 || (foot ? over[2] - a.p[2] : a.p[2] - over[2]) < 0.5 || Math.hypot(a.p[0] - other[0], a.p[2] - other[2]) < 0.07 || strain(next, end) > 0.04) continue; return { pair: [n], got: { [n]: a }, from: g, end, d, s: 0 }; }
      }
      return null;
    }

    /** Lets go with one hand and the opposite foot. */
    function begin(way) {
      const p = plan(way); stuck = !p; if (!p || p.rest) return; p.T = [turned(spots()), 0]; now = p; steps++;
      for (const n of p.pair) { const l = limb[n]; l.from = l.p; l.to = p.got[n].p; l.next = p.got[n].hold; l.fly = 0; } p.slow = Math.max(1, ...p.pair.map((n) => long(sub(limb[n].to, limb[n].from)) / (limb[n].from.how || limb[n].to.how ? 0.8 : 1.1))); p.T[1] = turned({ ...spots(), ...Object.fromEntries(p.pair.map((n) => [n, limb[n].to])) });
      p.hand = p.pair.find((n) => n.startsWith("hand")); const foot = p.pair.find((n) => n.startsWith("foot")) || (p.hand === "hand_r" ? "foot_r" : "foot_l"); p.stand = foot === "foot_l" ? "foot_r" : "foot_l"; const stand = limb[p.stand]; p.slips = p.pair.length > 1 && !stand.hold && !stand.p.how && Math.abs(Math.sin(stand.p[0] * 91.7 + stand.p[2] * 47.3)) < 0.22;      // a shoe on bare rock sometimes goes
    }

    function tick(dt, want) {
      clock += dt; const size = Math.min(1, Math.hypot(want.x, want.z)), going = size > 0.15; if (!now && going) begin([want.x, want.z]); if (!going) { stuck = false; held = 0; } else if (Math.abs(want.x) > 0.75 * size && !now && NAMES.every((n) => limb[n].p.how?.hip)) held += dt;
      S.pace.go(now ? 1 / mix(TIME, FAST, want.fast ? 1 : 0) / ((now.kind ? KIND[now.kind].time : 1) * now.slow) * mix(0.55, 1, going ? size : 0.8) : 1 / TIME, 9, 1, dt); let goal, bump = 0, top = -0.35, stand = null;
      if (now) {
        now.s = Math.min(1, now.s + S.pace.at * dt * (now.s > 0.75 && now.pair.some((n) => miss[n] > 0.035) ? 0.3 : 1));      // he waits for his body before he lets a hand down that would not reach
         const s = now.s, q = clamp((s - 0.08) / 0.66, 0, 1), k = DRIVE * q * q * (3 - 2 * q) + (1 - DRIVE) * s; goal = add(now.from, mul(sub(now.end, now.from), k));
        bump = Math.sin(Math.PI * s) ** 2 * sideOf(now.stand); top = Math.cos(2 * Math.PI * (s - 0.72)); stand = limb[now.stand];      // bump: +1 as he drives up on his left foot. top: +1 as that leg gets long, -1 sat in over it
        for (const n of now.pair) {
          const l = limb[n], foot = n.startsWith("foot"), w = foot ? clamp((s - 0.05) / 0.89, 0, 1) : clamp((s - 0.13) / 0.87, 0, 1), arc = Math.sin(Math.PI * w) ** 1.2, k = smooth(foot ? w ** 0.85 : w); l.fly = w; l.hold = null;
          // Straight out of the crack, over, and straight in to the next place: `out` is how far. From the face into a wide crack he goes round the edge and not through it
          const ha = l.from.how, hb = l.to.how, na = ha?.n || Y, nb = hb?.n || Y, oa = (ha?.out || 0), ob = (hb?.out || 0), A = add(l.from, mul(na, oa)), B = add(l.to, mul(nb, ob)), ra = 1 - smooth(w / 0.26), rb = smooth((w - 0.70) / 0.30), deepA = ha && ha.kind !== "face" && ha.kind !== "jam", deepB = hb && hb.kind !== "face" && hb.kind !== "jam";
          const p = add(A, mul(sub(B, A), k)); if (deepA !== deepB) { const late = deepB ? smooth((w - 0.42) / 0.58) : smooth(w / 0.55); p[1] = mix(A[1], B[1], late); if (deepB) p[0] = mix(A[0], B[0], smooth(w / 0.75)); else p[0] = mix(A[0], B[0], smooth((w - 0.25) / 0.75)); } else if (!deepA) p[1] = Math.max(p[1], wall.y(p[0], p[2]));
          const high = foot ? 0.13 : 0.075, both = deepA && deepB, gone = both ? 0.45 : ob || oa ? 0.6 : 1, nn = add(mul(na, 1 - k), mul(nb, k)); for (let i = 0; i < 3; i++) p[i] += nn[i] * high * gone * arc - na[i] * oa * ra - nb[i] * ob * rb; if (!both) p[0] += sideOf(n) * (foot ? 0.035 : 0.08) * arc * (ob ? 0.6 : 1); if (deepA || deepB) { const c = (deepB ? hb : ha).c, h = c.wide(p[2]) / 2 - (foot ? 0 : 0.03), x = c.x(p[2]), out = Math.abs(p[0] - x) - h; if (p[1] < wall.y(p[0], p[2]) && out > 0) p[0] -= Math.sign(p[0] - x) * out * ease((wall.y(p[0], p[2]) - p[1]) / 0.12); } l.p = p;      // never through the side of it
          if (w >= 1) { l.p = l.to; l.hold = l.next; if (!l.down) { l.down = true; body.v[2] -= foot ? 0.05 : 0.03; S.lag.v -= foot ? 0.25 : 0.12; } } else l.down = false;      // his weight comes on to it, and he gives a little
        }
        if (now.slips && s > 0.32) { now.slips = false; stand.slip = 1; S.sway.v -= sideOf(now.stand) * 1.4; }
        if (!now.kind) goal[0] += (stand.p[0] - goal[0]) * 0.28 * Math.abs(bump); else if (now.kind === "jam") goal[0] -= 0.045 * bump;      // in a crack both feet are under him: he sways off the hand that is reaching
        if (s >= 1) { for (const n of now.pair) { const l = limb[n]; l.p = l.to; l.hold = l.next; l.fly = 1; } if (now.pair.length > 1) turnOf = 1 - turnOf; now = null; if (going) begin([want.x, want.z]); }
      } else { goal = rest(spots()); goal[2] += 0.006 * Math.sin(clock * 1.6); goal[0] += 0.012 * Math.sin(clock * 0.7); }
      for (const n of NAMES) { const l = limb[n]; if (l.fly < 1) l.squeeze = 0; else l.squeeze = Math.min(1, (l.squeeze ?? 1) + dt / 0.22); if (l.slip) { if (l.slip > 0.75) { body.v[2] -= 4 * dt; body.v[0] -= sideOf(n) * 2 * dt; } l.slip = Math.max(0, l.slip - dt / 0.55); } }
      const T = now ? mix(now.T[0], now.T[1], smooth(now.s / 0.8)) : turned(spots()), side = Math.min(1, Math.abs(T) / 1.3); S.turn.go(T, 9, 0.9, dt); S.deep.go(NAMES.filter((n) => limb[n].p.how?.hip || (limb[n].fly < 1 && limb[n].to.how?.hip)).length / 4, 9, 1, dt);
      goal[1] -= 0.035 * top * (1 - side);                    // out to load the leg, in to the rock as he stands

      // His body, on springs: heavy, so it comes after his hands and feet and settles when they do
      const gv = mul(sub(goal, was), 1 / dt), rate = 15; was = goal; for (let i = 0; i < 3; i++) { body.v[i] += (rate * rate * (goal[i] - body.p[i]) - 2 * 0.62 * rate * (body.v[i] - 0.55 * clamp(gv[i], -3, 3))) * dt; body.p[i] += body.v[i] * dt; }
      for (const n of NAMES) { const early = limb[n].fly < 1 && limb[n].to.how ? 0.3 : 0.55, on = limb[n].fly < 1 ? ease((limb[n].fly - early) / (1 - early)) : 1, all = on && tooFar(n, limb[n].fly < 1 ? Object.assign(limb[n].p.slice(), { how: limb[n].to.how }) : limb[n].p, body.p, 1, S.turn.at), e = all && mul(all, limb[n].fly < 1 ? on * (early < 0.5 ? 0.12 : 0.3) : S.deep.at > 0.05 ? 0.2 : 0.6); if (e) { body.p = add(body.p, e); const u = unit(e), out = dot(body.v, u); if (out < 0) body.v = sub(body.v, mul(u, out * 0.3 * on)); } }      // a straight arm or leg stops him: nothing stretches

      const at = spots(), hx = (at.hand_l[0] + at.hand_r[0]) / 2 - (at.foot_l[0] + at.foot_r[0]) / 2, slope = Math.atan2(wall.y(body.p[0], body.p[2] - 0.35) - wall.y(body.p[0], body.p[2] + 0.55), 0.9);
      S.side.go(bump, 13, 0.75, dt); S.lag.go(clamp(-body.v[2] * 0.05, -0.08, 0.08), 9, 0.4, dt); S.sway.go(clamp(-body.v[0] * 0.12, -0.12, 0.12), 6.5, 0.32, dt);
      const barred = NAMES.filter((n) => (limb[n].fly < 1 ? limb[n].to : limb[n].p).how?.kind === "wide").length / 4;      // side-on in an offwidth he leans out, off the arm that is in it
      const lean = ["hand_l", "hand_r"].reduce((a, n) => a + ((limb[n].fly < 1 ? limb[n].to : limb[n].p).how?.lean || 0), 0);
      S.roll.go(-4 * rad * S.side.at + 0.55 * Math.atan2(hx, 1.5) * (1 - side) - 9 * rad * clamp(lean, -1, 1) + 6 * rad * Math.sign(T) * barred, 11, 0.7, dt); S.yaw.go(5 * rad * S.side.at, 11, 0.7, dt); S.pitch.go(((5 - 4 * top) * rad + slope * 0.9) * (1 - 0.8 * side) + (4 * side - 10 * (1 - side)) * rad * S.deep.at * (1 - 2.2 * side), 12, 0.7, dt); S.fold.go(-top * (1 - 0.6 * side), 11, 0.65, dt);
      const next = now?.hand ? limb[now.hand].to : null, look = next ? [clamp((next[0] - body.p[0]) * 1.3, -0.8, 0.8) * (1 - side), clamp((next[2] - body.p[2] - 0.7) * 1.1 + (now.d[1] < -0.3 ? -1.1 : 0.1), -1, 0.75)] : [0.32 * Math.sin(clock * 0.53) + 0.2 * Math.sin(clock * 0.21 + 1), 0.25 + 0.2 * Math.sin(clock * 0.37)];      // he looks where his hand is going; going down, at his feet
      S.lookX.go(look[0], 7, 0.85, dt); S.lookZ.go(look[1], 7, 0.85, dt);
    }

    /** Puts joint c on a point by a and b. The elbow or knee goes `way` (1 a knee, forward and up; -1 an elbow, forward and
        down) square to the line from a to c, and `out` to the side with it (L: which way his own left is); or, as `much` as it says, where `pole` points. In the `air` c goes no nearer to a than `least`: no limb ever goes quite straight, where a joint would snap; and a hand going up past his face goes round it. Said like this and not as a direction, because a fixed direction flips him over whenever the limb points along it. */
    const bends = {}; /** An elbow or knee takes a moment to come round, whatever the sum says: there is always some way a limb can point where the sum changes its mind at once. */
    function steady(c, u, d) {
      const was = bends[c], dt = was ? clock - was.at : 9; let v = u, rate = 0; if (was && dt <= 0) return was.u; if (was && dt < 0.2) { const w = sub(was.u, mul(d, dot(was.u, d))), l = long(w); if (l > 0.15) { const o = mul(w, 1 / l), side = cross(d, o), a = Math.atan2(dot(u, side), dot(u, o)), go = (rate = was.rate + clamp(clamp(a * 12, -8, 8) - was.rate, -60 * dt, 60 * dt)) * dt; v = add(mul(o, Math.cos(go)), mul(side, Math.sin(go))); } }
      bends[c] = { u: v, at: clock, rate }; return v;
    }
    const aims = {}; /** Nor does an arm swing round faster than an arm can, however close to his shoulder the hand's own way takes it. By the time it is there (air 0) it points where it was told. */
    function aimed(c, d, air) {
      const was = aims[c], dt = was ? clock - was.at : 9; if (was && dt <= 0) return was.d; let v = d, rate = 0;
      if (was && dt < 0.2 && air > 0) { const free = 1 / Math.max(0.04, Math.min(1, air * 1.5)), axis = cross(was.d, d), l = long(axis), a = Math.atan2(l, dot(was.d, d)); if (l > 1e-6) { rate = Math.min(a / dt, was.rate + 95 * free * dt, 10 * free, a * 18 * free); v = turn(about(mul(axis, 1 / l), rate * dt), was.d); } }
      aims[c] = { d: v, at: clock, rate }; return v;
    }
    function reach(s, a, b, c, to, way, out, air, least, L, pole, much, clear) {
      const l1 = long(offset[b]), l2 = long(offset[c]), A = s.H[a], all = l1 + l2, w = sub(to, A), l = long(w) || 1, far = clamp(l < 2 * least ? mix(l, least + l * l / (4 * least), air) : l > 0.95 * all ? all * (0.995 - 0.045 * Math.exp((0.95 - l / all) / 0.045)) : l, Math.abs(l1 - l2) + 0.05, all), d = way < 0 ? aimed(c, mul(w, 1 / l), S.deep.at > 0.05 ? air : 0) : mul(w, 1 / l), e = unit(mul(cross(d, L), way)), o = sub(L, mul(d, dot(d, L))), own = unit(add(e, mul(o, out))), told = pole && unit(sub(pole, mul(d, dot(d, pole)))), x = (l1 * l1 + far * far - l2 * l2) / (2 * far), y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
      let u = much ? unit(add(mul(own, 1 - much), mul(told, much))) : own; if (clear) { const E = add(add(A, mul(d, x)), mul(u, y)), deep = wall.y(E[0], E[2]) + clear - E[1]; if (deep > 0) u = unit(add(u, mul(add(sub(Y, mul(d, d[1])), mul(o, Math.sign(out) * 0.3)), 2.2 * Math.min(1, deep / 0.12)))); } u = steady(c, u, d);      // an elbow or a knee that would be in the rock goes out from it instead
      guy.swing(s, a, between(sub(s.H[b], A), add(mul(d, x), mul(u, y)))); guy.swing(s, b, between(sub(s.H[c], s.H[b]), sub(add(A, mul(d, far)), s.H[b]))); return mul(d, Math.max(0, l - far));
    }
    const open = (how) => !how || how.kind === "face" || how.kind === "jam";      // on the face, or in a crack too thin for his arm
    /** A hand on its way past his own shoulder goes round it, in front and to the outside (side-on in a wide crack, only to the outside): through it, the elbow has nowhere to be. */
    const around = (to, from, air, m, T) => { const l = long(sub(to, from)); return air > 0 && l < 0.6 ? add(to, mul(unit(spun(T, [m * 0.7, -0.6 * Math.cos(T) ** 2, 0.25])), 0.30 * ease(air * 1.4) * Math.exp(-((l / 0.22) ** 2)))) : to; };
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
    const miss = {}, lack = {};                                           // how far each really is from where it should be, once he is posed

    function pose() {
      const c = S.side.at, f = S.fold.at, lag = S.lag.at, sway = S.sway.at, breath = Math.sin(clock * 2.1) * 0.012, lx = S.lookX.at, lz = S.lookZ.at, more = {};
      for (const b of ["spine_01", "spine_02", "spine_03"]) more[b] = [0.032 * f - lag * 0.5 + (b === "spine_03" ? breath : 0), 0.056 * c * 0.9 + sway * 0.35, -0.07 * c + sway * 0.2];
      more.neck_01 = [-0.10 - 0.32 * lz, -0.3 * sway, 0.35 * lx]; more.head = [-0.08 - 0.42 * lz - 0.4 * lag, -0.4 * sway, 0.5 * lx];
      const p = guy.bent(still, more); for (const side of ["_l", "_r"]) grab(p, side);
      const T = S.turn.at, L = [Math.cos(T), Math.sin(T), 0], whole = qmul(about(Z, T), qmul(about(Y, S.roll.at), qmul(about(Z, S.yaw.at), about(X, S.pitch.at)))), s = guy.solve(p, whole); guy.move(s, sub(body.p, s.H[id.pelvis]));
      for (const side of ["_l", "_r"]) {
        const m = side === "_l" ? 1 : -1, h = limb["hand" + side], chest = s.Q[id.spine_03], fly = h.fly < 1 ? Math.sin(Math.PI * h.fly) : 0, high = ease((h.p[2] - s.H[id["upperarm" + side]][2] + 0.25) / 0.75);
        guy.swing(s, id["clavicle" + side], about(turn(chest, Y), -m * (2 + 26 * high) * rad)); const ja = s.H[id["clavicle" + side]], jb = s.H[id["upperarm" + side]], short = long(sub(h.p, jb)) / 0.67; if (short > 0.86) guy.swing(s, id["clavicle" + side], slerp([0, 0, 0, 1], between(sub(jb, ja), sub(h.p, ja)), 0.4 * ease((short - 0.86) / 0.2)));
        // The hand: fingers up the rock and hooked over the hold, palm to it. In the air it hangs back off the wrist and opens
        const i = id["hand" + side], ha = (h.fly < 1 ? h.from : h.p).how, hb = (h.fly < 1 ? h.to : h.p).how, over = h.fly < 1 ? ease((h.fly - 0.08) / 0.74) : 1, way = unit(sub(h.p, s.H[id["upperarm" + side]])), plain = () => facing(hands[side].run, hands[side].palm, unit([way[0] * 0.65, -0.30 - 0.25 * fly, 0.95 - 0.35 * fly]), [0, -1, -0.15]), Qof = (how) => (how?.run ? facing(hands[side].run, hands[side].palm, how.run, how.palm) : plain()), Q = ha === hb ? Qof(hb) : slerp(Qof(ha), Qof(hb), over);
        const loose = (how) => (how?.wrist ? 0 : 1), gripped = mix(loose(ha), loose(hb), over), poled = mix(ha?.pole ? 1 : 0, hb?.pole ? 1 : 0, over), pole = hb?.pole && ha?.pole ? ha.pole.map((v, k) => mix(v, hb.pole[k], over)) : hb?.pole || ha?.pole;
        const hold = mul(turn(Q, tipsOf(h, over, side)), gripped); lack["hand" + side] = reach(s, id["upperarm" + side], id["lowerarm" + side], i, around(sub(h.p, hold), s.H[id["upperarm" + side]], fly, m, T), -1, m * mix(ha?.wing ?? 0.85, hb?.wing ?? 0.85, over), fly, 0.25, L, pole, poled * 0.9, 0.06 * mix(open(ha) ? 1 : 0, open(hb) ? 1 : 0, over));
        const low = id["lowerarm" + side], axis = unit(offset[i]), r = qmul(conj(s.Q[low]), Q), t = dot(r, axis), tw = Math.atan2(t, r[3]) * 2, half = Math.atan2(Math.sin(tw), Math.cos(tw)) * 0.6; guy.swing(s, low, about(turn(s.Q[low], axis), half));      // the two bones of a forearm share the turn: all of it at the wrist wrings the skin
        guy.swing(s, i, qmul(Q, conj(s.Q[i])));
        const l = limb["foot" + side], air = l.fly < 1 ? l.fly : null, hip = s.H[id["thigh" + side]], slid = l.slip ? Math.sin(Math.PI * l.slip) : 0, fa = (air === null ? l.p : l.from).how, fb = (air === null ? l.p : l.to).how, went = air === null ? 1 : ease((air - 0.12) / 0.7), own = mix(fa ? 0 : 1, fb ? 0 : 1, went), toe = add(l.p, [0, (0.022 + 0.02 * slid) * own, -0.13 * slid]), full = stretched(long(sub(add(toe, ANKLE), hip)));
        const stood = 6 - 34 * full, tip = (air === null ? stood : mix(mix(stood, -20, ease(air * 3)), stood, ease(air * 1.6 - 0.6)) - 14 * Math.sin(Math.PI * air) ** 2) * rad, flat = Math.max(tip, -6 * rad - 0.5 * Math.max(0, -tip - 19 * rad)), A = qmul(about(Z, S.yaw.at * 0.5), about(Z, m * 11 * rad)), locking = air === null ? 0 : 1 - smooth((air - 0.72) / 0.28), freeing = air === null ? 0 : smooth(air / 0.2);
        const placed = (how, more, q, part) => (how ? qmul(how[part], about([0, 1, 0], m * (how.roll || 0) * more)) : q), blend = (q, part) => (fa === fb ? placed(fb, 0, q, part) : slerp(placed(fa, freeing, q, part), placed(fb, locking, q, part), went)), heel = blend(qmul(A, about(X, -tip)), "heel"), toes = blend(qmul(A, about(X, -flat)), "Q");
        const ankle = sub(sub(toe, turn(toes, [0, -0.070, -0.033])), turn(heel, [m * 0.003, -0.135, -0.066])), knee = S["knee" + side], dropOf = (how, more) => (how ? (how.drop || 0) + (how.roll ? 0.7 * more : 0) : 0.30 + knee.at), kneeOut = mix(dropOf(fa, freeing), dropOf(fb, locking), went), kp = mix(fa?.pole ? 1 : 0, fb?.pole ? 1 : 0, went), kPole = fa?.pole && fb?.pole ? fa.pole.map((v, k) => mix(v, fb.pole[k], went)) : fb?.pole || fa?.pole; lack["foot" + side] = reach(s, id["thigh" + side], id["calf" + side], id["foot" + side], ankle, 1, m * kneeOut + 0.4 * sway, air === null ? 0 : Math.sin(Math.PI * air), 0.36 - 0.06 * (1 - own), L, kPole, kp, open(fa) && open(fb) ? 0.05 : 0);
        const F = id["foot" + side], B = id["ball" + side], K = s.H[id["calf" + side]]; s.Q[F] = heel; s.Q[B] = toes; s.H[B] = add(s.H[F], turn(heel, offset[B])); knee.gap = fb?.hip && fb.kind !== "jam" || fa?.hip && fa.kind !== "jam" ? 1 : K[1] - wall.y(K[0], K[2]);
      }
      // Where his shoulder really is comes from how he is bent, and tooFar only guesses it: what is still short moves him
      for (const n of NAMES) { miss[n] = long(lack[n]); if (!(limb[n].fly < 1) && miss[n] > 0.004) body.p = add(body.p, mul(lack[n], S.deep.at > 0.05 ? 0.25 : 0.5)); }
      for (const k of ["knee_l", "knee_r"]) if (S[k].gap < 0.055) body.p[1] += Math.min(0.010, (0.055 - S[k].gap) * 0.4);      // and a knee against the rock pushes him off it
      return s;
    }

    for (const n of NAMES) { const m = sideOf(n), foot = n.startsWith("foot"), first = (n === "foot_l" || n === "hand_r") ? 0.2 : -0.2; limb[n] = { p: [start[0] + m * WIDE[foot ? "foot" : "hand"], 0, start[1] + (foot ? 0.30 : 1.785) + first], fly: 1, down: true }; }
    for (const n of NAMES) { const l = limb[n], h = wall.near(l.p[0], l.p[2], 0.3).sort((a, b) => Math.hypot(a.x - l.p[0], a.z - l.p[2]) - Math.hypot(b.x - l.p[0], b.z - l.p[2]))[0]; if (h) { l.p = ledge(h); l.hold = h; } else l.p[1] = wall.y(l.p[0], l.p[2]) + 0.012; }
    turnOf = 1; body.p = rest(spots()); was = body.p.slice(); S.pace.at = 1 / TIME;

    const api = {
      /** Where his fingertips are, in a pose from pose(). */
      pads: (s, side) => fist.pads(s, side),
      /** want: { x: -1 to 1, + is his left; z: up; fast }. */
      step(dt, want) { seen += Math.min(dt, 0.1); while (seen >= 1 / 120) { seen -= 1 / 120; tick(1 / 120, want); for (const k of ["knee_l", "knee_r"]) S[k].go(clamp((0.10 - (S[k].gap ?? 1)) * 20, 0, 1.3), 14, 1, 1 / 120); } },
      pose, limb, body, miss, springs: S, get stuck() { return stuck; }, get steps() { return steps; }, get busy() { return !!now; }, get now() { return now; },
      /** What each hand and foot is doing: "hand", "fist", "arm bar", "sidepull", ... ; nothing for a ledge or bare rock. For sound, and for whatever wants to say so. */
      get doing() { return Object.fromEntries(NAMES.map((n) => [n, limb[n].p.how?.fit || null])); }
    };
    for (let k = 0; k < 40; k++) { api.step(1 / 60, { x: 0, z: 0 }); pose(); }      // he has been hanging there a moment
    return api;
  }
  return { make, NAMES, KIND, fits };
})();
if (typeof module === "object") module.exports = Climb;
