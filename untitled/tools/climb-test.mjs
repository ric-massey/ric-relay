// Climbs the practice wall every way, and measures him: does he get there, do his hands and feet stay on their holds, is he in one piece, is anything sudden.
// node untitled/tools/climb-test.mjs
import { createRequire } from "node:module"; import { gunzipSync } from "node:zlib"; import { readFileSync } from "node:fs";
const need = createRequire(import.meta.url), Person = need("../person.js"), Climb = need("../climb.js"), Whole = need("../climb-wall.js"), Wall = { ...Whole, crack: null, near: (x, z, r) => Whole.near(x, z, r) }, z = gunzipSync(readFileSync(new URL("../person/moves.bin", import.meta.url)));
const guy = Person.make(Person.unpack(z.buffer.slice(z.byteOffset, z.byteOffset + z.length))), { id } = guy; let bad = 0; const ok = (v, what) => { console.log(v ? "ok  " : "NOT OK", what); if (!v) bad++; }, len = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
const JOINTS = ["pelvis", "head", "hand_l", "hand_r", "foot_l", "foot_r", "calf_l", "calf_r", "lowerarm_l", "lowerarm_r"];

function go(name, want, seconds, start) {
  const c = Climb.make(guy, Wall, start), r = { off: 0, miss: 0, top: {}, jerk: {}, knee: [9, 0], deep: 0, stuck: 0, nan: 0, bends: [], where: "" }, last = {}, v0 = {}, planted = {}; let from = c.body.p.slice(), ms = process.cpuUsage().user;
  for (let f = 0; f < seconds * 60; f++) {
    const w = typeof want === "function" ? want(f / 60) : want; c.step(1 / 60, w); const s = c.pose(); if (c.stuck) r.stuck++; if (!s.H.flat().every(Number.isFinite) || !s.Q.flat().every(Number.isFinite)) r.nan++;
    for (const n of Climb.NAMES) { const l = c.limb[n]; if (!(l.fly < 1) && !l.slip && c.miss[n] > r.miss) { r.miss = c.miss[n]; r.where = n + " at " + (f / 60).toFixed(1); } const g = n.startsWith("hand") ? len(c.pads(s, n.slice(4)), l.p) : 0; if (!(l.fly < 1)) { r.off = Math.max(r.off, g); if (planted[n] && l.p !== planted[n]) r.moved = true; } planted[n] = l.fly < 1 ? null : l.p; }
    for (const j of JOINTS) { const p = s.H[id[j]], v = last[j] && p.map((a, i) => (a - last[j][i]) * 60); if (v && v0[j]) { r.top[j] = Math.max(r.top[j] || 0, Math.hypot(...v)); const k = len(v, v0[j]); r.jerk[j] = Math.max(r.jerk[j] || 0, k); if (k > (r.worst || 0)) { r.worst = k; r.when = `${j} at ${(f / 60).toFixed(2)} s, ${(c.now?.s ?? -1).toFixed(2)} through`; } } v0[j] = v; last[j] = p; const into = Wall.y(p[0], p[2]) + (/foot|calf/.test(j) ? 0.045 : 0.03) - p[1]; if (into > r.deep) { r.deep = into; r.what = `${j} at ${(f / 60).toFixed(2)} s`; } }
    const a = s.H[id.thigh_l], b = s.H[id.calf_l], d = s.H[id.foot_l], u = [0, 1, 2].map((i) => b[i] - a[i]), v = [0, 1, 2].map((i) => d[i] - b[i]); r.bends.push(Math.acos(Math.min(1, (u[0] * v[0] + u[1] * v[1] + u[2] * v[2]) / Math.hypot(...u) / Math.hypot(...v))) * 57.3);
  }
  r.ms = (process.cpuUsage().user - ms) / 1000 / (seconds * 60); r.gone = [c.body.p[0] - from[0], c.body.p[2] - from[2]]; r.steps = c.steps; const most = (o) => { const k = Object.keys(o).sort((a, b) => o[b] - o[a])[0]; return `${k} ${o[k].toFixed(2)}`; };
  console.log(`\n${name}: went ${r.gone.map((v) => v.toFixed(2)).join(" across, ")} up in ${r.steps} steps; off a hold ${(r.off * 100).toFixed(1)} cm (short ${(r.miss * 100).toFixed(1)} ${r.where}), into the rock ${(r.deep * 100).toFixed(1)} cm (${r.what || ""}), fastest ${most(r.top)} m/s, most sudden ${most(r.jerk)} m/s in a frame (${r.when}), knee ${Math.min(...r.bends).toFixed(0)} to ${Math.max(...r.bends).toFixed(0)} deg, stuck ${(r.stuck / 60).toFixed(1)} s, ${r.ms.toFixed(2)} ms a frame`); return r;
}
const sound = (r, most = 1.35) => { ok(!r.nan, "  every number is a number"); ok(r.off < 0.02 && r.miss < 0.02, "  hands and feet stay on their holds"); ok(r.deep < 0.045, "  nothing goes into the rock"); ok(Math.max(...Object.values(r.jerk)) < most, "  nothing sudden"); ok(!r.moved, "  a hold he has stays where it is"); };
const up = go("up", { x: 0, z: 1 }, 12, [0, 0.3]); sound(up); ok(up.gone[1] > 6 && Math.abs(up.gone[0]) < 1, "  he gets up it"); ok(Math.min(...up.bends) < 40 && Math.max(...up.bends) > 85, "  his legs bend deep and push long");
const fast = go("up, hurrying", { x: 0, z: 1, fast: true }, 7, [0.2, 0.3]); sound(fast, 2.2); ok(fast.gone[1] > 5, "  and faster");
const down = go("down", { x: 0, z: -1 }, 9, [1, 9]); sound(down); ok(down.gone[1] < -4, "  he gets down");
const left = go("left", { x: 1, z: 0 }, 8, [-3, 5]); sound(left); ok(left.gone[0] > 2 && Math.abs(left.gone[1]) < 1, "  he goes left"); const right = go("right", { x: -1, z: 0 }, 8, [3, 5]); sound(right); ok(right.gone[0] < -2 && Math.abs(right.gone[1]) < 1, "  and right");
const slant = go("up and left", { x: 0.7, z: 0.7 }, 7, [-3, 2]); sound(slant); ok(slant.gone[0] > 1 && slant.gone[1] > 2, "  and slantwise");
const mixed = go("all over, changing his mind", (t) => [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0.3, fast: true }, { x: 0, z: 0.5 }][Math.floor(t / 1.7) % 6], 25, [0, 5]); sound(mixed);
const hang = go("hanging still", { x: 0, z: 0 }, 5, [0, 4]); sound(hang); ok(Math.hypot(...hang.gone) < 0.06 && hang.steps === 0, "  he stays put"); ok(hang.top.head > 0.004, "  but he breathes and looks about");
let edge = 0; for (let k = 0; k < 12; k++) { const r = go("from " + k, { x: 0, z: 1 }, 6, [-3.8 + k * 0.69, 1 + (k % 5) * 1.3]); if (r.gone[1] > 2.2 && r.off < 0.03 && !r.nan) edge++; } ok(edge >= 11, `from a dozen places on the wall he gets going (${edge})`);
ok(up.ms < 3, "cheap enough for every frame"); console.log(bad ? `\n${bad} NOT OK` : "\nall good"); process.exit(bad ? 1 : 0);
