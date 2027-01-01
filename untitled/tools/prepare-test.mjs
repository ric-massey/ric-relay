// The climber made ready a little at a time is the same man as the one made in one go, and no picture waits for him.
// node untitled/tools/prepare-test.mjs
import { createRequire } from "node:module"; import { gunzipSync } from "node:zlib"; import { readFileSync } from "node:fs";
const need = createRequire(import.meta.url), P = need("../person.js"), Climb = need("../climb.js"), Studies = need("../climb-study.js"), Ready = need("../climb-ready.js"), z = gunzipSync(readFileSync(new URL("../person/moves.bin", import.meta.url)));
const guy = P.make(P.unpack(z.buffer.slice(z.byteOffset, z.byteOffset + z.length))); let bad = 0; const ok = (is, what) => { console.log((is ? "ok   " : "FAIL ") + what); if (!is) bad++; }, still = { x: 0, z: 0 };
for (const name of ["easy", "wall", "hands"]) Climb.make(guy, Studies.make(name).wall, [0.4, 0.5]);      // the first time through, a machine is still learning the sums

const longest = [], all = [];
for (const name of ["easy", "moderate", "hard", "red", "wall", "hands"]) for (const start of [[0, 0.4], [0.9, 1.3]]) {
  const scene = Studies.make(name), t0 = performance.now(), whole = Climb.make(guy, scene.wall, start); all.push(performance.now() - t0);
  const ready = Ready.make(guy); ready.aim(scene.wall, start); let n = 0, most = 0; for (; !ready.done && n < 500; n++) { const t = performance.now(); ready.work(2); most = Math.max(most, performance.now() - t); } longest.push(most);
  const c = ready.take(start), same = () => JSON.stringify(c.pose()) === JSON.stringify(whole.pose()); let alike = same(); for (let k = 0; k < 120; k++) { for (const q of [c, whole]) q.step(1 / 60, { x: 0, z: 1 }); if (k % 30 === 29) alike &&= same(); }
  ok(alike, `${name} at ${start}: the same man, and he climbs on the same for two seconds (${n} pictures)`);
}
all.sort((a, b) => a - b); longest.sort((a, b) => a - b); const mid = (a) => a[a.length >> 1];
console.log(`in one go: ${mid(all).toFixed(0)} ms as a rule, ${all.at(-1).toFixed(0)} at worst. Ahead: the longest wait in a picture ${mid(longest).toFixed(1)} ms as a rule, ${longest.at(-1).toFixed(1)} at worst`);
ok(mid(longest) < 8, "no picture waits as long as half a sixtieth of a second, as a rule"); ok(longest.at(-1) < 16.7, "nor a whole one, at worst");
{
  const wall = Studies.make("easy").wall, r = Ready.make(guy), run = () => { let n = 0; while (!r.work(2) && n++ < 500); };
  ok(r.take([0, 0.4]) === null, "nothing to take before he has been near the rock"); r.aim(wall, [0, 0.4]); r.work(2); ok(r.take([0, 0.4]) === null, "nor while he is being made"); run();
  r.aim(wall, [0.2, 0.4]); ok(r.done, "a short step along the wall keeps him"); ok(r.take([2, 0.4]) === null, "he is no use two metres off"); r.aim(wall, [2, 0.4]); ok(!r.done, "and walking there starts again"); run(); ok(!!r.take([2, 0.4]) && !r.done, "taken once, he is gone"); r.aim(wall, [0, 0.4]); run(); r.drop(); ok(r.take([0, 0.4]) === null, "and dropped when he walks off");
}
console.log(bad ? `\n${bad} wrong` : "\nall good"); process.exitCode = bad ? 1 : 0;
