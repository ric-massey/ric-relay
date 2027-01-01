"use strict";
/* What is holding him up. climb.js asks this before it lets anything go.

   Ric, 2026-12-31: "Make his movement depend on how much force each existing contact can support, in which direction, and how his body can balance against them."

   Each hand and foot can push or pull him in a few directions, each up to so many body weights (`ways`). `solve` finds the easiest set of those that holds his weight at his centre of mass without
   turning him over, and says how much is left unheld. It is a statics sum: the forces are what a still body would need. What a hold can take is estimated from how deep it is and how a jam works,
   not measured (the table below); the sum on top of it is the real one.

   Metres, in the wall's frame, as climb.js: Z up, the rock toward -Y. Forces are in body weights, and are what the rock does to him. */
const ClimbLoad = (() => {
  const P = typeof Person === "object" ? Person : require("./person.js"), { turn } = P;
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], mul = (a, k) => [a[0] * k, a[1] * k, a[2] * k], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], long = (a) => Math.hypot(a[0], a[1], a[2]);

  // Share of his weight in each part, and where along it its middle is (de Leva 1996, men, trunk split as his skeleton is)
  const PARTS = [["pelvis", "spine_01", 0.5, 0.112], ["spine_01", "spine_03", 0.5, 0.163], ["spine_03", "neck_01", 0.5, 0.160], ["neck_01", "head", 1, 0.069]];
  for (const s of ["_l", "_r"]) PARTS.push(["upperarm" + s, "lowerarm" + s, 0.577, 0.027], ["lowerarm" + s, "hand" + s, 0.457, 0.016], ["hand" + s, "hand" + s, 0, 0.006], ["thigh" + s, "calf" + s, 0.41, 0.142], ["calf" + s, "foot" + s, 0.446, 0.043], ["foot" + s, "ball" + s, 0.5, 0.014]);
  /** Where his weight is, in a pose. Not his pelvis: with his arms up and a leg out they are 10 or 20 cm apart. */
  function mass(guy, s) { let c = [0, 0, 0], all = 0; for (const [a, b, k, w] of PARTS) { const p = s.H[guy.id[a]], q = s.H[guy.id[b]]; c = add(c, mul(add(p, mul(sub(q, p), k)), w)); all += w; } return mul(c, 1 / all); }

  /** The ways a hand or foot at p can hold him: [[direction, most]]. An estimate, by what kind of hold it is. */
  function ways(n, p) {
    const h = p.how, foot = n.startsWith("foot"), m = n.endsWith("_l") ? 1 : -1, fit = h?.fit || "", out = [], put = (x, y, z, most) => { const l = Math.hypot(x, y, z); out.push([[x / l, y / l, z / l], most]); }; if (fit === "flag") return out;      // a leg out for balance holds nothing if (fit === "flag") return out;      // a leg out for balance holds nothing
    if (h?.kind === "jam" && !foot) { const good = { finger: 0.55, "ring lock": 0.5, hand: 1.0, fist: 0.8, "stacked hand": 0.55, "stacked fist": 0.6 }[fit] ?? 0.6; put(0, 0, 1, good); put(1, 0, 0.3, good * 0.6); put(-1, 0, 0.3, good * 0.6); put(0, -1, 0.6, good * 0.7); put(0, 1, 0.8, good * 0.3); }      // a jam holds down, out and to either side; that is what makes it a jam
    else if (h?.kind === "jam") { put(0, 0, 1, 1.6); put(1, 0, 0.6, 0.5); put(-1, 0, 0.6, 0.5); put(0, 1, 0.8, 0.5); put(0, -1, 0.8, 0.35); }
    else if (h?.kind === "wide") {
      if (foot) { put(0, 0, 1, 1.4); put(1, 0, 0.5, 0.7); put(-1, 0, 0.5, 0.7); put(0, -1, 0.5, 0.4); put(0, 1, 0.5, 0.4); }      // heel against one wall and toe on the other: it cams, and holds by itself
      else if (h.arm) { const w = fit === "chicken wing" ? 0.45 : 0.32; put(0, 0, 1, w); put(1, 0, 0.3, 0.5); put(-1, 0, 0.3, 0.5); put(0, -1, 0.3, w); }      // it stops him falling out more than it holds him up
      else { put(-m, -0.4, 0.4, 0.45); put(0, -1, 0.4, 0.3); put(0, 0, 1, 0.2); } }
    else if (h?.kind === "body" || fit === "palm") { const nn = h.n && Math.abs(h.n[0]) > 0.5 ? h.n : [h.palm ? -h.palm[0] : 0, 0, 0], mu = foot ? 0.75 : 0.45, most = foot ? 1.3 : 0.45; put(nn[0], 0, mu, most); put(nn[0], 0, 0.1, most); put(nn[0], mu, mu * 0.3, most * 0.6); put(nn[0], -mu, mu * 0.3, most * 0.6); }      // nothing but friction: it holds only as hard as he pushes on it
    else if (foot) { const lip = fit === "smear" ? 0.75 : 1.5; put(0, 0, 1, lip); put(0, -0.3, 1, lip * 0.6); put(0.35, 0.2, 1, lip * 0.6); put(-0.35, 0.2, 1, lip * 0.6); put(0, fit === "smear" ? 0.9 : 1.3, 1, lip * 0.6); if (fit.includes("hook")) put(0, -1, 0.3, 0.4); }
    else if (fit === "sidepull") { put(-m, -0.35, 0.25, 0.6); put(-m * 0.6, -0.3, 0.8, 0.5); }
    else { const k = p.shape === "jug" ? 1 : 0.6; put(0, -0.35, 1, k); put(0, -0.9, 1, k * 0.6); put(0.4, -0.3, 1, k * 0.6); put(-0.4, -0.3, 1, k * 0.6); }
    return out;
  }

  /** contacts: [{ n, p }]; com: where his weight is; back: [[p, n], ...] his back, and in a squeeze his knees, pressed on a wall, if they are. Gives the force on each, how far short of holding him they are (0 is held, in body weights), and how hard the hardest-worked is, 0 to 1. */
  function solve(contacts, com, back) {
    const cols = [], owner = [], cap = []; const push = (n, p, d, most) => { const r = sub(p, com), t = cross(r, d); cols.push([d[0], d[1], d[2], t[0] * 2, t[1] * 2, t[2] * 1.2]); owner.push([n, d]); cap.push(most); };
    for (const { n, p } of contacts) for (const [d, most] of ways(n, p)) push(n, p, d, most * 1.25);
    for (const [p, n] of back || []) for (const z of [0.5, -0.1]) { const l = Math.hypot(1, z); push("back", p, [n[0] / l, n[1] / l, z / l], 1); }
    const want = [0, 0, 1, 0, 0, 0], left = want.slice(), w = cols.map(() => 0), EASE = 0.02, ARMS = 4;      // EASE: dearer the nearer a hold is to all it has, so he shares his weight out. ARMS: and dearer again on an arm: what climbers do that beginners do not is spare them (Asakawa & Sakamoto 2019)
    const size = cols.map((c) => c.reduce((a, v) => a + v * v, 0));
    for (let k = 0; k < 400; k++) { let moved = 0; for (let i = 0; i < cols.length; i++) { const c = cols[i], e = EASE * (owner[i][0].startsWith("hand") ? ARMS : 1) / (cap[i] * cap[i]); let g = -e * w[i]; for (let j = 0; j < 6; j++) g += c[j] * left[j]; const to = Math.min(cap[i], Math.max(0, w[i] + g / (size[i] + e))), d = to - w[i]; if (d) { w[i] = to; for (let j = 0; j < 6; j++) left[j] -= c[j] * d; moved += Math.abs(d); } } if (moved < 4e-4) break; }
    const force = {}, use = {}; for (const { n } of contacts) { force[n] = [0, 0, 0]; use[n] = 0; } if (back) force.back = [0, 0, 0];
    w.forEach((v, i) => { const [n, d] = owner[i]; force[n] = add(force[n], mul(d, v)); use[n] = Math.max(use[n] || 0, v / cap[i]); });
    return { force, short: Math.hypot(...left), work: Math.max(0, ...Object.values(use)), load: Object.fromEntries(Object.entries(force).map(([n, f]) => [n, long(f)])) };
  }
  return { mass, ways, solve, PARTS };
})();
if (typeof module === "object") module.exports = ClimbLoad;
