// How long you walk before you meet something (TODO "In order" 3). A measurement, run by hand, not a test:
//   node test/meet.mjs [walkers]
// For each floor below the first: wanderers start at the ways in to that floor and walk the open ground at walking
// pace (1.39 m/s), keeping on down a way and choosing at random where it branches, never straight back unless it is a
// dead end. "Met" is coming within 12 m of where somebody lives (a resident or a copy's seat, a Seven's nest, a bone
// room's wall dead) with nothing in between, or walking into the ground of one of the four who come to you (the thing,
// the buried man, the swallower, the wax man: since 2026-12-03 they have ground, not a clock). Cataphiles are not
// placed, so they are not here; how often they come is printed from MOBS as it is.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), G = require('../rules/ground.js');
const N = +process.argv[2] || 60, LIMIT = 60 * 60, SEE = 12, CELL = 1;
const g = C.create(map, { game: 4 }), M = g.mobs, R = C.RULES, seat = M.seat();
let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

for (let L = 1; L < g.levels.length; L++) {
  const l = g.levels[L], b = G.LEVELS[L].box, W = Math.ceil((b[2] - b[0]) / CELL), H = Math.ceil((b[3] - b[1]) / CELL);
  const open = new Uint8Array(W * H); for (let j = 0; j < H; j++) for (let i = 0; i < W; i++) open[j * W + i] = l.dist(b[0] + (i + .5) * CELL, b[1] + (j + .5) * CELL) >= R.thin ? 1 : 0;   // side on: a 1 m grid misses most ways a body only just fits, and walkers were shut in at the foot of a ladder
  // who lives here: seats, nests, and the wall dead of every bone room
  const who = []; for (const k in seat) { const s = seat[k]; if (s && s.level === L) who.push({ k: k.split("~")[0], x: s.x, y: s.y }); }
  for (let y = b[1]; y < b[3]; y += 9) for (let x = b[0]; x < b[2]; x += 9) { const c = g.mobs.ownerAt(L, x, y); if (c === "walldead" && l.dist(x, y) > .5) who.push({ k: "walldead", x, y }); }
  const count = {}; for (const o of who) count[o.k] = (count[o.k] || 0) + 1;
  // where you come in: the ways down from the floor above (and up from below)
  const ins = [...G.plan(0, L - 1).shafts, ...G.plan(0, L).shafts].map(s => g.settle(l, s.x, s.y)).filter(Boolean);
  if (L === 1) ins.push(g.settle(l, ...g.ramp.at));
  const D = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]];
  const near = (x, y) => { const h = M.hauntAt(L, x, y); if (h) return { d: 0, k: h.kind }; let best = null; for (const o of who) { const d = Math.hypot(o.x - x, o.y - y); if (d < SEE && (!best || d < best.d) && l.ray(x, y, Math.atan2(o.y - y, o.x - x), d) >= d - .5) best = { d, k: o.k }; } return best; };
  const firstAt = [], firstWho = {}, reach = []; let never = 0, kindsMet = {};
  for (let n = 0; n < N; n++) {
    const s = ins[n % ins.length]; if (!s) continue; let i = Math.floor((s[0] - b[0]) / CELL), j = Math.floor((s[1] - b[1]) / CELL), h = Math.floor(rnd() * 8), t = 0, met = null, _ = (() => { for (let r = 0; r < 4 && !open[j * W + i]; r++) for (let dj = -r; dj <= r; dj++) for (let di = -r; di <= r; di++) if (!open[j * W + i] && open[(j + dj) * W + i + di]) { i += di; j += dj; } })(), seen = new Set(), been = new Set();
    while (t < LIMIT) {
      const opts = []; for (let k = -2; k <= 2; k++) { const d = (h + k + 8) % 8, ii = i + D[d][0], jj = j + D[d][1]; if (ii >= 0 && jj >= 0 && ii < W && jj < H && open[jj * W + ii]) opts.push(d); }
      if (!opts.length) h = (h + 4) % 8; else h = rnd() < .85 && opts.includes(h) ? h : opts[Math.floor(rnd() * opts.length)];
      const ii = i + D[h][0], jj = j + D[h][1]; if (!(ii >= 0 && jj >= 0 && ii < W && jj < H && open[jj * W + ii])) { t += 1; continue; }
      i = ii; j = jj; been.add(j * W + i); t += Math.hypot(...D[h]) * CELL / R.walk;
      if ((i + j) % 3) continue; const x = b[0] + (i + .5) * CELL, y = b[1] + (j + .5) * CELL, m = near(x, y);
      if (m) { if (!met) met = { t, k: m.k }; seen.add(m.k); }
    }
    reach.push(been.size); if (met) { firstAt.push(met.t); firstWho[met.k] = (firstWho[met.k] || 0) + 1; } else never++;
    for (const k of seen) kindsMet[k] = (kindsMet[k] || 0) + 1;
  }
  firstAt.sort((a, b) => a - b); const q = f => firstAt.length ? (firstAt[Math.floor(f * (firstAt.length - 1))] / 60).toFixed(1) + " min" : "-";
  console.log(`\nFloor ${L + 1}: ${ins.length} ways in, ${who.length} places somebody lives (${Object.entries(count).map(([k, v]) => k + " " + v).join(", ")})`);
  console.log(`  first meeting, walking: median ${q(.5)}, quarter ${q(.25)}, three-quarters ${q(.75)}; never in an hour: ${never} of ${N}`);
  reach.sort((a, b) => a - b); console.log(`  how much ground a walker covered in the hour (square metres): least ${reach[0]}, median ${reach[reach.length >> 1]}, most ${reach[reach.length - 1]}`);
  console.log(`  who was met first: ${Object.entries(firstWho).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + v).join(", ")}`);
  console.log(`  met at all in an hour: ${Object.entries(kindsMet).sort((a, b) => b[1] - a[1]).map(([k, v]) => k + " " + v).join(", ")}`);
}
const T = M.MOBS, mm = a => a.map(s => (s / 60).toFixed(1)).join(" to ") + " min";
console.log(`\nThe rest: none of the four in the ${mm(T.first)} after going down, nor ${mm(T.next)} after a real scare; something small every ${mm(T.small)}; the wisp, the Borrowed or the red one every ${mm(T.uneasy)}; cataphiles one every ${T.cataphile.come} s on average near you on floors 1 and 2, at most ${T.cataphile.n}.`);
