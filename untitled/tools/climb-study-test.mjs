// Actual poses, contact geometry and the existing degree table, not named-move labels.
// node untitled/tools/climb-study-test.mjs [heel|gaston|cross|toe|slab|steep]
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
const need = createRequire(import.meta.url), P = need("../person.js"), Studies = need("../climb-study.js"), Limits = need("../limits.js");
const read = (file) => { const b = gunzipSync(readFileSync(new URL("../person/" + file, import.meta.url))); return P.unpack(b.buffer.slice(b.byteOffset, b.byteOffset + b.length)); };
const guy = P.make(read("moves.bin")), mesh = read("guy.bin"), limits = Limits.make(guy), { turn } = P;
const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), len = (a, b) => Math.hypot(...sub(a, b));
const bytes = new DataView(mesh.man.buffer, mesh.man.byteOffset), shoes = [];
for (let i = 0; i < mesh.man.byteLength; i += 28) if (bytes.getInt16(i + 6, true) === 3) {
  const p = [0, 2, 4].map((k) => bytes.getInt16(i + k, true) / 32767 * mesh.info.reach);
  shoes.push({ p, bones: [0, 1, 2, 3].map((k) => bytes.getUint8(i + 16 + k)), weights: [0, 1, 2, 3].map((k) => bytes.getUint8(i + 20 + k) / 255) });
}
function skin(v, s) { const p = [0, 0, 0]; for (let k = 0; k < 4; k++) if (v.weights[k]) { const b = v.bones[k], q = add(s.H[b], turn(s.Q[b], sub(v.p, guy.head[b]))); for (let i = 0; i < 3; i++) p[i] += q[i] * v.weights[k]; } return p; }
let bad = 0; const check = (ok, what) => { console.log((ok ? "ok   " : "FAIL ") + what); if (!ok) bad++; };
const selected = process.argv.slice(2), names = selected.length ? selected : ["gaston", "cross", "heel", "toe", "slab", "steep"];
for (const name of names) {
  const scene = Studies.make(name), player = Studies.player(guy, scene), c = player.climber, worst = {}, last = {}, velocity = {}, report = { off: 0, deep: 0, jerk: 0, hinge: 0, finite: true }; player.playing = true;
  const begin = performance.now();
  for (let f = 0; f < 840; f++) {
    const s = player.step(1 / 60, { x: 0, z: 0 });
    report.finite &&= s.H.flat().every(Number.isFinite) && s.Q.flat().every(Number.isFinite);
    for (const n of ["hand_l", "hand_r", "foot_l", "foot_r"]) {
      const limb = c.limb[n], hand = n.startsWith("hand"), actual = hand ? c.pads(s, n.slice(-2)) : add(s.H[guy.id[n]], turn(s.Q[guy.id[n]], limb.p.how?.site || [0, 0, 0]));
      if (limb.fly === 1 && len(actual, limb.p) > report.off) { report.off = len(actual, limb.p); report.offAt = `${n} ${f / 60}s`; }
    }
    for (const n of ["pelvis", "head", "calf_l", "calf_r", "lowerarm_l", "lowerarm_r"]) {
      const at = s.H[guy.id[n]], v = last[n] && sub(at, last[n]).map((v) => v * 60);
      if (f > 30 && v && velocity[n]) report.jerk = Math.max(report.jerk, len(v, velocity[n])); last[n] = at; velocity[n] = v;
    }
    if (f % 6 === 0) {
      for (const q of limits.over(s)) if (!worst[q.what] || q.past > worst[q.what].past) worst[q.what] = { past: q.past, at: q.at, t: f / 60 };
      for (const q of shoes) { const p = skin(q, s), deep = scene.wall.y(p[0], p[2]) - p[1]; if (deep > report.deep) { report.deep = deep; report.deepAt = `${f / 60}s (${q.p[0] > 0 ? "left" : "right"} shoe)`; } }
      for (const [k, v] of Object.entries(limits.read(s))) if (/^(knee|elbow).*sideways/.test(k)) report.hinge = Math.max(report.hinge, Math.abs(v));
    }
  }
  console.log(name, JSON.stringify({ ...report, ms: (performance.now() - begin) / 840, over: Object.fromEntries(Object.entries(worst).map(([k, v]) => [k, `${v.at.toFixed(1)} (${v.past.toFixed(1)} over at ${v.t.toFixed(1)}s)`])) }));
  check(report.finite, name + ": finite poses"); check(report.off < 0.02, name + ": actual finger/rubber contacts stay within 2 cm");
  check(report.deep < 0.012, name + ": the skinned shoes stay outside the solid wall"); check(report.hinge < 15, name + ": elbows and knees bend in their hinge planes");
  check(!Object.values(worst).some((v) => v.past > 1), name + ": all joints remain inside limits.js (1 degree numerical allowance)"); check(report.jerk < 2, name + ": no sudden joint-centre changes");
  player.playing = false; const frozen = JSON.stringify(player.step(1 / 60, { x: 0, z: 0 })); for (let i = 0; i < 20; i++) player.step(1 / 60, { x: 0, z: 0 }); check(frozen === JSON.stringify(player.step(1 / 60, { x: 0, z: 0 })), name + ": pause freezes the exact moment for orbiting");
}
const heel = Studies.make("heel"), hook = heel.moves.findIndex((m) => m.p.how?.fit === "heel hook"), reach = heel.moves.findIndex((m, i) => i > hook && m.n.startsWith("hand"));
check(heel.moves[hook].n === "foot_l" && heel.moves[reach].n === "hand_l" && heel.moves[reach - 1].label === "weight the left heel", "heel: place, load with both hands, reach with the left hand, then convert to a toe");
check(heel.moves[reach + 1].p.how?.fit === "inside edge", "heel: heel-to-toe conversion follows the reach");
process.exitCode = bad ? 1 : 0;
