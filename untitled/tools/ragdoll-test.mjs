// Throws him off things and checks that he still has the body of a person when he lands. `--film out.json [pose.json]` keeps one fall for Blender to draw, from a pose of his if given. `bones` runs only what breaks him, which is switched off in the game.
import { createRequire } from "node:module"; import { writeFileSync, readFileSync } from "node:fs";
const R = createRequire(import.meta.url)("../ragdoll.js"); let bad = 0; const ok = (is, what) => { console.log((is ? "ok   " : "FAIL ") + what); if (!is) bad++; };
const plane = (n, d) => (x, y, z, r) => { const s = x * n[0] + y * n[1] + z * n[2] - d; return s < r ? [...n, r - s] : null; };
const deepest = (...f) => (x, y, z, r) => { let b = null; for (const g of f) { const t = g(x, y, z, r); if (t && (!b || t[3] > b[3])) b = t; } return b; };
const box = (a, b) => (x, y, z, r) => { const q = [x, y, z], c = q.map((v, i) => Math.min(b[i], Math.max(a[i], v))), d = q.map((v, i) => v - c[i]), l = Math.hypot(...d); if (l > 1e-9) return l < r ? [...d.map((v) => v / l), r - l] : null; let k = 0, s = 0, m = 9e9; for (let i = 0; i < 3; i++) for (const [e, t] of [[q[i] - a[i], -1], [b[i] - q[i], 1]]) if (e < m) { m = e; k = i; s = t; } const n = [0, 0, 0]; n[k] = s; return [...n, r + m]; };
const flat = plane([0, 0, 1], 0), s = Math.sin(0.6), c = Math.cos(0.6), slope = plane([0, -s, c], 0), ledge = deepest(flat, box([-2, -0.6, 0], [2, 3, 3.0]));

function drop(name, world, up, v, spin, seconds, awake = 0) {
  const m = R.make().start(Object.fromEntries(R.PARTS.map((p) => [p[0], { x: [0, 0, up] }])), v, spin, awake); let gap = 0, over = 0, under = 0, top = 0, rest = 0, film = [], t0 = process.cpuUsage().user;
  for (let i = 0; i < seconds * 60; i++) {
    m.step(1 / 60, world); if (i % 2 === 0) film.push(m.bones());
    for (const j of m.joints) { gap = Math.max(gap, m.gap(j)); const b = m.bend(j); over = Math.max(over, j.hinge ? Math.max(j.least / Math.PI * 180 - b, b - j.most / Math.PI * 180) : b - j.cone / Math.PI * 180); }
    for (const p of m.parts) { top = Math.max(top, Math.hypot(...p.v)); for (const b of p.balls) { const q = p.q, u = [q[1] * b[2] - q[2] * b[1], q[2] * b[0] - q[0] * b[2], q[0] * b[1] - q[1] * b[0]].map((e) => e * 2), at = [p.x[0] + b[0] + q[3] * u[0] + q[1] * u[2] - q[2] * u[1], p.x[1] + b[1] + q[3] * u[1] + q[2] * u[0] - q[0] * u[2], p.x[2] + b[2] + q[3] * u[2] + q[0] * u[1] - q[1] * u[0]], t = world && world(...at, b[3]); if (t) under = Math.max(under, t[3]); } }
    if (!rest && m.still > 0.5) rest = i / 60;
  }
  const ms = (process.cpuUsage().user - t0) / 1000 / (seconds * 60); console.log(`\n${name}: joints apart ${(gap * 100).toFixed(1)} cm, past a limit ${over.toFixed(1)} deg, into the ground ${(under * 100).toFixed(1)} cm, fastest ${top.toFixed(1)} m/s, still after ${rest || "never"} s, ${ms.toFixed(2)} ms a frame`); return { m, gap, over, under, top, rest, film, ms };
}
if (process.argv[2] === "bones") { // bones. Ric: "what if you were skydiving and hit something on the way down and broke your foot?" Twelve falls from each height, then a ledge that catches one part of him
  const falls = (h) => { let n = 0; for (const spin of [-1.5, -0.5, 0.5, 1.5]) for (const v of [[0, -3.5, 0.3], [1, -1.5, 0.3], [0, 0, 0]]) { const m = R.make().start(Object.fromEntries(R.PARTS.map((p) => [p[0], { x: [0, 0, h] }])), v, [spin, 0.3, 0], 1); m.breaks = true; for (let i = 0; i < 110; i++) m.step(1 / 60, flat); n += m.broken.size > 0; } return n; }, n = [1.5, 3, 6, 10].map(falls);
  console.log(`\nof 12 falls, something breaks in: 1.5 m ${n[0]}, 3 m ${n[1]}, 6 m ${n[2]}, 10 m ${n[3]}`); ok(n[0] === 0 && n[1] <= 3, "a small drop breaks nothing, and 3 m seldom"); ok(n[2] >= 4 && n[2] <= 10 && n[3] >= 11, "6 m often does, and 10 m always");
  const q = [Math.SQRT1_2, 0, 0, Math.SQRT1_2], lying = Object.fromEntries(R.PARTS.map((p) => [p[0], { q, x: [0, 1, 0] }])), clip = (v, b, was) => { const m = R.make().start(lying, [0, 0, -v], [0, 0, 0], 1, was); m.breaks = true; const f = m.joints.find((j) => j.b.name === "foot_l"); let far = 0; for (let i = 0; i < 60; i++) { m.step(1 / 60, b); far = Math.max(far, m.bend(f)); } return { m, far, f }; };      // belly down
  const under = box([0.1, 0.75, -20], [3, 3, -3]), c = clip(20, under); ok(c.m.broken.has("foot_l") && !c.m.broken.has("foot_r") && c.m.awake === 1, `falling at 20 m/s, a ledge catches his left foot: that foot breaks and he is still awake (${[...c.m.broken].join(", ")})`); ok(!clip(6, under).m.broken.size, "  at 6 m/s it doesn't");
  const w = clip(20, null).f, whole = w.cone; ok(c.f.cone > whole + 0.4 && c.f.pull === 0 && c.far < c.f.cone * 180 / Math.PI + 8, "  a broken ankle goes further than it should, with no strength in it, and still not all the way round"); const k = clip(20, null, ["foot_l"]); ok(k.m.broken.has("foot_l"), "  one that was broken already stays so"); k.m.start(lying); ok(!k.m.broken.size && k.f.cone === whole && k.f.pull > 0, "  and started afresh he is whole");
  process.exit(bad ? 1 : 0);
}
const a = drop("dropped 4 m", flat, 4, [0.5, -1, 0], [2, 1, 0], 7); ok(a.gap < 0.02, "joints hold together"); ok(a.over < 8, "no joint goes past its limit by much"); ok(a.under < 0.05, "stays on top of the ground"); ok(a.rest > 0, "comes to rest"); ok(a.m.middle()[2] < 0.45, "ends up lying down"); ok(a.ms < 12, "cheap enough for every frame");
const b = drop("off a 3 m ledge", ledge, 3.03, [0, -2.2, 0.5], [1.2, 0, 0.3], 7); ok(b.gap < 0.02 && b.over < 8, "still a person"); ok(b.m.middle()[1] < -0.6 && b.m.middle()[2] < 0.5, "went over the edge"); ok(b.rest > 0, "comes to rest");
const d = drop("down a 34 degree slope", slope, 1.5, [0, 3, 0], [-2, 0, 0], 8); ok(d.gap < 0.02 && d.over < 10, "still a person"); ok(d.under < 0.08, "stays on the slope");
const e = drop("falling for 25 s", null, 3000, [0, 0, 0], [0.5, 0.2, 0], 25); ok(Math.abs(e.m.by.pelvis.v[2] + 55) < 4, "reaches a skydiver's speed, about 55 m/s"); ok(e.gap < 0.01, "holds together in the air");
const f = drop("hits the ground at 40 m/s", flat, 6, [5, 0, -40], [3, 0, 1], 6); ok(f.gap < 0.12 && Number.isFinite(f.gap), "a terrible landing does not break the sums"); ok(f.rest > 0, "comes to rest");
{ // awake against limp, the same six falls from 3 m. Ric: "when people fall they dont do full ragdoll tho right?"
  const go = (awake, up) => { let feet = 0, head = 0, out = 0, gap = 0; for (const spin of [-1.5, 0, 1.5]) for (const v of [[0, -3.5, 0.3], [1, -1.5, 0.3]]) { const m = R.make().start(Object.fromEntries(R.PARTS.map((p) => [p[0], { x: [0, 0, up] }])), v, [spin, 0.3, 0], awake); let first = 0, worst = 0; for (let i = 0; i < 200; i++) { const b = m.by.head.v; m.step(1 / 60, flat); if (!first && m.hits) first = m.feet ? 1 : 2; worst = Math.max(worst, Math.hypot(...m.by.head.v.map((e, k) => e - b[k]))); for (const j of m.joints) gap = Math.max(gap, m.gap(j)); } feet += first === 1; head += worst / 6; out += m.awake === 0; } return { feet, head, out, gap }; };
  const up = go(1, 3), limp = go(0, 3), far = go(1, 20); console.log(`\nsix falls from 3 m: awake, feet first ${up.feet}, head knocked ${up.head.toFixed(1)} m/s, ${up.out} knocked out; limp, ${limp.head.toFixed(1)} m/s. From 20 m: ${far.out} knocked out`);
  ok(up.feet >= 5, "awake, he gets his feet under him"); ok(up.head < limp.head * 0.75, "and saves his head"); ok(up.out <= 1, "a 3 m fall rarely puts him out"); ok(far.out >= 5, "20 m does"); ok(up.gap < 0.02 && far.gap < 0.12, "his muscles do not pull him apart");
}
const y = drop("awake, dropped 3 m", flat, 3, [0, -3, 0], [0, 0, 0], 7, 1); ok(y.over < 8 && y.under < 0.06, "still a person"); ok(y.rest > 0, "comes to rest");
{ // let go in a pose further than his joints go: put right without a jolt
  const pose = Object.fromEntries(R.PARTS.map((p) => [p[0], { x: [0, 0, 5] }])); pose.upperarm_l.x = [0.03, 0.02, 5.05]; pose.calf_r.x = [0.02, 0, 4.98]; const m = R.make().start(pose, [0, 0, 0]); m.step(1 / 60, null); console.log(""); ok(Math.max(...m.parts.map((p) => Math.hypot(...p.v))) < 1.2, "a pose that does not quite fit him does not throw him");
}
const again = drop("dropped 4 m again", flat, 4, [0.5, -1, 0], [2, 1, 0], 1), once = drop("and again", flat, 4, [0.5, -1, 0], [2, 1, 0], 1); ok(JSON.stringify(again.m.bones()) === JSON.stringify(once.m.bones()), "the same fall twice is the same fall");
const at = process.argv.indexOf("--film"); if (at > 0) {
  const pose = process.argv[at + 2] ? JSON.parse(readFileSync(process.argv[at + 2])) : {}; for (const p of R.PARTS) { const s = (pose[p[0]] = pose[p[0]] || { x: [0, 0, 0] }); s.x[2] += 3.1; s.x[1] -= 0.3; }
  const m = R.make().start(pose, [0, -3.2, 1.2], [0, 0, 0], 1), film = []; let worst = 0; for (let i = 0; i < 270; i++) { if (i % 2 === 0) film.push({ ...m.bones(), fist: m.fist }); m.step(1 / 60, ledge); if (i < 3) for (const p of m.parts) worst = Math.max(worst, Math.hypot(p.v[0], p.v[1] + 3.2, p.v[2] - 1.2)); } ok(worst < 1.5, `carries on as he was going when he lets go (${worst.toFixed(1)} m/s off)`); writeFileSync(process.argv[at + 1], JSON.stringify(film));
}
process.exit(bad ? 1 : 0);
