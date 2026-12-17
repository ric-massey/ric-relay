// The third man's trail (Ric, 2026-12-17: "when they pick up the chest the green footsteps lead back out and you have to
// go back into the maze and follow the footsteps for a while. Untill you stumble on his body"; "About 1.5 minutes";
// "Same every game"). Every game digs the same ground (ground.js `GROUND`), so the way from the Rue d'Enfer plaque out
// into floor 2 to where he lies is found here, once, and written into ground.js as numbers (`TRAIL`, `BODY`): the
// rules never search the ground across a floor (AGENTS.md, "The ground is dug in a worker").
//   node catacombs/tools/third-trail.mjs           prints the trail and his spot, to paste into ground.js
//   node catacombs/tools/third-trail.mjs --check   says whether ground.js's trail is still open ground, end to end
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js');
const g = C.create(map, { game: 1 }), l = g.levels[1], f = l.Q.crown().find(c => c.n === 2);
const WALK = 90 * C.RULES.walk, // metres walked in about 90 s
  STEP = 0.35, CLEAR = 0.3, SEG = 0.28; // SEG with room to spare for rounding to 0.1 m; --check asks only a walker's width (RULES.body)
const open = (x, y, c = CLEAR) => l.dist(x, y) > c;
const clearLine = ([x0, y0], [x1, y1], c = SEG) => {
  const L = Math.hypot(x1 - x0, y1 - y0);
  if (L < 1e-6) return open(x0, y0, c);
  for (let s = 0; s <= L; s += 0.1) if (!open(x0 + ((x1 - x0) * s) / L, y0 + ((y1 - y0) * s) / L, c)) return false;
  return true;
};
if (process.argv.includes('--check')) {
  l.gate('enfer', true); // the plaque open, so the gravediggers' way is ground and their part of the trail is checked too
  const T = f.trail, B = l.Q.crown().find(c => c.n === 5);
  let bad = !T || !B ? 'no trail in ground.js' : '';
  if (!bad) for (let i = 0; i + 1 < T.length; i++) if (!clearLine(T[i], T[i + 1], C.RULES.body)) { bad = `segment ${i} runs into rock`; break; }
  if (!bad && !(l.dist(B.x, B.y) > C.RULES.body)) bad = 'his body lies in rock';
  console.log(bad ? 'not ok: ' + bad : `ok: ${T.length} points, open ground end to end, and he lies on the floor`);
  process.exit(bad ? 1 : 0);
}
const [mx, my] = f.mouth;
// out from the plaque (in a fresh game its way is shut, so rock: the search cannot wander back in): a step 1 m out
// into the way, then Dijkstra over open ground, 8 ways round
const sx = mx - f.A.nx * 1.0, sy = my - f.A.ny * 1.0, R = 110, N = Math.round((2 * R) / STEP);
const key = (i, j) => j * N + i, X = i => sx - R + i * STEP, Y = j => sy - R + j * STEP;
const cost = new Float64Array(N * N).fill(Infinity), from = new Int32Array(N * N).fill(-1), ok = new Int8Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) ok[key(i, j)] = open(X(i), Y(j)) ? 1 : 0;
const i0 = Math.round(R / STEP), q = [[0, key(i0, i0)]];
cost[key(i0, i0)] = 0;
while (q.length) {
  let b = 0;
  for (let k = 1; k < q.length; k++) if (q[k][0] < q[b][0]) b = k;
  const [c, k] = q[b]; q[b] = q[q.length - 1]; q.pop();
  if (c > cost[k] || c > WALK * 1.4) continue;
  const i = k % N, j = (k - i) / N;
  for (const [di, dj] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
    const a = i + di, e = j + dj; if (a < 0 || e < 0 || a >= N || e >= N) continue;
    const n = key(a, e); if (!ok[n]) continue;
    const nc = c + Math.hypot(di, dj) * STEP;
    if (nc < cost[n]) { cost[n] = nc; from[n] = k; q.push([nc, n]); }
  }
}
// where he lies: about WALK along the shortest way, beside something left there (a skeleton, a bag, a mattress), and
// as far off the long straight way the plaque is on as can be, so the trail goes into the maze
const way = f.A.f, offWay = (x, y) => Math.abs((x - way.x0) * Math.sin(way.a) - (y - way.y0) * Math.cos(way.a));
const cands = [];
for (let k = 0; k < N * N; k++) {
  if (Math.abs(cost[k] - WALK) > 4) continue;
  const i = k % N, j = (k - i) / N, x = X(i), y = Y(j);
  if (!open(x, y, 0.7)) continue;
  const by = l.around(x, y, 2.2).filter(o => o.kind === 'prop' && o.search && o.den == null && Math.hypot(o.x - x, o.y - y) > 0.9);
  if (!by.length) continue;
  cands.push({ k, x, y, by: by[0], off: offWay(x, y) });
}
cands.sort((a, b) => b.off - a.off);
const pick = cands[0];
if (!pick) throw new Error('nowhere to lie');
const path = [];
const r = v => Math.round(v * 10) / 10; // rounded before the string is pulled, so what is checked is what is written
for (let k = pick.k; k >= 0; k = from[k]) path.push([r(X(k % N)), r(Y((k - (k % N)) / N))]);
path.reverse();
// pull the string: the fewest points whose straight lines stay on open ground
const pts = [path[0]];
for (let a = 0; a < path.length - 1; ) {
  let b = path.length - 1;
  while (b > a + 1 && !clearLine(path[a], path[b])) b--;
  pts.push(path[b]); a = b;
}
const head = Math.atan2(pick.y - pts[pts.length - 2][1], pick.x - pts[pts.length - 2][0]) // his head the way he was going;
let len = 0; for (let i = 1; i < pts.length; i++) len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
console.log(`// ${len.toFixed(0)} m from the plaque, ${(len / C.RULES.walk).toFixed(0)} s at a walk; beside ${pick.by.what} ${pick.by.id}, ${pick.off.toFixed(0)} m off the plaque's way`);
console.log('TRAIL = ' + JSON.stringify(pts));
console.log('BODY = ' + JSON.stringify([r(pick.x), r(pick.y), Math.round(head * 100) / 100]));
