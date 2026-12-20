/* Writes complete-routes.js: five made-up journeys for the ending mockup's map (complete.html, "The map"), walked
   through the game's own tunnels (catacombs/map/floors.js) so no line crosses rock. Made up: who went where and when.
   Real: the floors, the ways down, and the places (the skull wall, the plaque, the tomb). In the game the line would
   come from the players themselves and this file would not exist.
     node docs/mockups/catacombs/build-routes.mjs                                                                    */
import { createRequire } from "node:module";
import { writeFileSync } from "node:fs";
const F = createRequire(import.meta.url)("../../../catacombs/map/floors.js");
const floors = [F[3], F[0], F[1], F[2]];

/* ---- the floors as open cells, each cell knowing how near the rock is ---- */
const G = floors.map(f => {
  const open = new Uint8Array(f.w * f.h);
  f.rows.split(";").forEach((row, j) => {
    let i = 0, on = false;
    if (row) for (const n of row.split(",").map(Number)) { if (on) open.fill(1, j * f.w + i, j * f.w + i + n); i += n; on = !on; }
  });
  // joined ground: the number of the piece each cell belongs to, and how big each piece is
  const piece = new Int32Array(f.w * f.h), size = [0];
  for (let s = 0; s < open.length; s++) {
    if (!open[s] || piece[s]) continue;
    const id = size.length, q = [s];
    piece[s] = id;
    for (let k = 0; k < q.length; k++) for (const n of around(f, q[k])) if (open[n] && !piece[n]) { piece[n] = id; q.push(n); }
    size.push(q.length);
  }
  const tight = new Uint8Array(f.w * f.h);
  for (let c = 0; c < open.length; c++) if (open[c]) tight[c] = around(f, c).some(m => !open[m]) ? 1 : 0;
  return { ...f, open, piece, tight, main: size.indexOf(Math.max(...size)) };
});
function around(f, c) {
  const i = c % f.w, o = [];
  for (let dy = -f.w; dy <= f.w; dy += f.w) for (let dx = -1; dx <= 1; dx++)
    if ((dx || dy) && i + dx >= 0 && i + dx < f.w && c + dy >= 0 && c + dy < f.w * f.h) o.push(c + dy + dx);
  return o;
}
const cell = (g, x, y) => Math.floor((y - g.box[1]) / g.res) * g.w + Math.floor((x - g.box[0]) / g.res);
const metres = (g, c) => [g.box[0] + ((c % g.w) + 0.5) * g.res, g.box[1] + (Math.floor(c / g.w) + 0.5) * g.res];
function settle(g, x, y) {
  let best = -1, d = 1e9;
  for (let c = 0; c < g.open.length; c++) if (g.piece[c] === g.main) { const [a, b] = metres(g, c), e = Math.hypot(a - x, b - y); if (e < d) { d = e; best = c; } }
  if (d > 6) console.warn(`floor ${g.L + 1}: ${x}, ${y} is ${d.toFixed(1)} m from joined ground`);
  return best;
}

let seed = 1786;
const rnd = () => ((seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296);

/* The way between two cells. `taste` makes each person like some tunnels more than others, so five people going to the
   same place don't all walk one line. */
function way(g, a, b, taste) {
  const N = g.open.length, cost = new Float32Array(N).fill(1e9), from = new Int32Array(N).fill(-1), heap = [];
  const [bx, by] = [b % g.w, Math.floor(b / g.w)];
  const seen = new Map(), like = c => { const key = Math.floor((c % g.w) * g.res / 9) * 4096 + Math.floor(Math.floor(c / g.w) * g.res / 9); let v = seen.get(key); if (v === undefined) seen.set(key, (v = liking(c))); return v; };
  const liking = c => { const i = Math.floor((c % g.w) * g.res / 9), j = Math.floor(Math.floor(c / g.w) * g.res / 9), s = Math.sin(i * 127.1 + j * 311.7 + taste * 74.7) * 43758.5; return 1 + 1.6 * (s - Math.floor(s)); };
  const done = new Uint8Array(N);
  const push = (k, c) => { let i = heap.push([k, c]) - 1; while (i && heap[(i - 1) >> 1][0] > heap[i][0]) { const p = (i - 1) >> 1; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const t = heap[0], l = heap.pop(); if (heap.length) { heap[0] = l; let i = 0; for (;;) { let s = i, A = 2 * i + 1; for (const k of [A, A + 1]) if (k < heap.length && heap[k][0] < heap[s][0]) s = k; if (s === i) break; [heap[s], heap[i]] = [heap[i], heap[s]]; i = s; } } return t; };
  cost[a] = 0; push(0, a);
  while (heap.length) {
    const c = pop()[1];
    if (c === b) break;
    if (done[c]) continue;
    done[c] = 1;
    for (const n of around(g, c)) {
      if (!g.open[n] || done[n]) continue;
      const tight = g.tight[n] ? 1.35 : 1, k = cost[c] + (Math.abs(n - c) === 1 || Math.abs(n - c) === g.w ? 1 : 1.414) * like(n) * tight;
      if (k < cost[n]) { cost[n] = k; from[n] = c; push(k + Math.hypot((n % g.w) - bx, Math.floor(n / g.w) - by), n); }
    }
  }
  const o = [];
  for (let c = b; c !== -1; c = from[c]) o.unshift(metres(g, c));
  if (o.length < 2) throw new Error("no way");
  return o;
}
// fewer points, never moving the line more than `e` metres
function thin(p, e) {
  if (p.length < 3) return p;
  let k = 0, d = e; const [a, b] = [p[0], p.at(-1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-9;
  for (let i = 1; i < p.length - 1; i++) { const q = p[i], u = Math.max(0, Math.min(1, ((q[0] - a[0]) * (b[0] - a[0]) + (q[1] - a[1]) * (b[1] - a[1])) / L / L)), m = Math.hypot(q[0] - a[0] - u * (b[0] - a[0]), q[1] - a[1] - u * (b[1] - a[1])); if (m > d) { d = m; k = i; } }
  return k ? [...thin(p.slice(0, k + 1), e).slice(0, -1), ...thin(p.slice(k), e)] : [a, b];
}

/* ---- the story ----  [floor, x, y, minute], a new floor being a way down or up, `lost` a spell of wrong turns */
const IN = [128.2, 122.3], OUT = [81.2, 170], SKULLS = [234, 178.5], S2 = [109.2, 186.2], S5 = [227.6, 208.6], S9 = [151, 342.1], PLAQUE = [-32, 309], TOMB = [119, 332], S10 = [329.6, 329.3], S13 = [251.9, 385.1], S14 = [252.2, 238.3], S11 = [346.9, 177.9];
const lost = (L, x, y, r, n, t0, t1) => Array.from({ length: n }, (_, k) => [L, x + (rnd() * 2 - 1) * r, y + (rnd() * 2 - 1) * r, t0 + ((t1 - t0) * (k + 1)) / n]);
const STORY = {
  Ric: [[0, ...IN, 0], ...lost(0, 160, 130, 45, 5, 3, 17), [0, 185, 200, 27], [0, ...S5, 33], [1, ...S5, 33.5], ...lost(1, 170, 260, 55, 3, 37, 52), [1, ...PLAQUE, 70], ...lost(1, 10, 320, 35, 2, 74, 80), [1, ...S9, 95], [2, ...S9, 95.5], ...lost(2, 170, 330, 50, 4, 98, 114), [2, ...TOMB, 124], [2, ...S9, 131], [1, ...S9, 131.5], [1, ...S2, 148], [0, ...S2, 148.5], [0, ...OUT, 161]],
  Sam: [[0, ...IN, 0], ...lost(0, 175, 120, 50, 5, 3, 18), [0, ...SKULLS, 27], [0, ...S5, 34], [1, ...S5, 34.5], ...lost(1, 260, 280, 70, 5, 38, 66), [1, ...S10, 75], [2, ...S10, 75.5], ...lost(2, 300, 300, 60, 4, 79, 96, "x"), "died", [0, 187, 187.3, 101], [0, ...S2, 109], [1, ...S2, 109.5], ...lost(1, 110, 260, 45, 2, 114, 124), [1, ...S9, 136], [1, ...S2, 149], [0, ...S2, 149.5], [0, ...OUT, 161]],
  Ollie: [[0, ...IN, 0], ...lost(0, 110, 160, 40, 5, 3, 20), [0, ...S2, 29], [1, ...S2, 29.5], ...lost(1, 60, 230, 50, 4, 33, 55), [1, ...PLAQUE, 70], [1, ...S9, 92], [2, ...S9, 92.5], ...lost(2, 130, 360, 50, 4, 95, 115), [2, ...TOMB, 124], [2, ...S9, 131.5], [1, ...S9, 132], [1, ...S2, 148.5], [0, ...S2, 149], [0, ...OUT, 161]],
  Tom: [[0, 262.7, 150.1, 0], ...lost(0, 235, 120, 35, 3, 3, 12), [0, 218.7, 69.1, 19], [1, 218.7, 69.1, 19.5], ...lost(1, 330, 110, 110, 7, 24, 62), [1, ...S11, 70], [2, ...S11, 70.5], ...lost(2, 370, 220, 70, 3, 74, 85), [2, ...S14, 94], [3, ...S14, 94.5], ...lost(3, 320, 280, 70, 5, 98, 126), [3, ...S14, 134], [2, ...S14, 134.5], ...lost(2, 280, 280, 40, 2, 138, 148), [2, 300, 250, 161]],
  // joins after Jules has gone, at Tombe-Issoire, and catches the others up on floor 3
  Noor: [[0, 262.7, 150.1, 62], ...lost(0, 240, 180, 25, 2, 64, 69), [0, ...S5, 74], [1, ...S5, 74.5], ...lost(1, 200, 280, 50, 3, 78, 92), [1, ...S9, 104], [2, ...S9, 104.5], ...lost(2, 140, 345, 35, 2, 108, 116), [2, ...TOMB, 124], [2, ...S9, 131.8], [1, ...S9, 132.3], [1, ...S2, 149.2], [0, ...S2, 149.7], [0, ...OUT, 161]],
  Jules: [[0, 187.1, 187.3, 4], ...lost(0, 200, 160, 40, 3, 7, 17), [0, ...SKULLS, 27], ...lost(0, 230, 130, 40, 2, 30, 38), [0, 218.7, 69.1, 44], [1, 218.7, 69.1, 44.5], ...lost(1, 250, 100, 50, 2, 48, 58), "left"],
};

const people = Object.entries(STORY).map(([name, story], n) => {
  const legs = [], ends = []; let leg = null, at = null, far = 0, worst = 0;
  for (const s of story) {
    if (typeof s === "string") { const q = leg.p.at(-1); ends.push({ what: s, L: leg.L, x: q[0], y: q[1], t: q[2] }); leg = null; continue; }
    const [L, x, y, m] = s, g = G[L], c = settle(g, x, y), t = m * 60;
    if (!leg || leg.L !== L) { leg = { L, p: [[...metres(g, c), t]] }; legs.push(leg); at = { c, t }; continue; }
    if (c === at.c) { at.t = t; continue; }
    const line = way(g, at.c, c, n + 1), run = [0];
    for (let i = 1; i < line.length; i++) run.push(run[i - 1] + Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]));
    const all = run.at(-1), walk = Math.min(t - at.t, all / 1.5);   // he walks there, then stands about until it is time
    worst = Math.max(worst, all / (t - at.t)); far += all;
    const when = line.map((q, i) => [q[0], q[1], at.t + (run[i] / all) * walk]);
    leg.p.push(...thin(when, 0.45).slice(1));
    if (t - at.t > walk) leg.p.push([...line.at(-1), t]);
    at = { c, t };
  }
  console.log(name.padEnd(6), (far / 1000).toFixed(2), "km, fastest", worst.toFixed(2), "m/s,", legs.reduce((a, l) => a + l.p.length, 0), "points");
  return { name, far: Math.round(far), ends, legs: legs.map(l => ({ L: l.L, p: l.p.flatMap(q => [Math.round(q[0] * 10), Math.round(q[1] * 10), Math.round(q[2])]) })) };
});
const rings = G.map((g, L) => [...g.ups.map(u => [...u, "up"]), ...(L ? g.downs : F[0].ups).map(d => [...d, "down"])]);
const out = { mins: 161, floors: G.map((g, L) => ({ box: g.box.map(v => +v.toFixed(2)), rings: rings[L] })), people };
const text = `/* Five made-up journeys through the real tunnels, for complete.html's map. Made by build-routes.mjs; never edit by hand.\n   Points are x, y in tenths of a metre, then the second. */\nself.CatacombsRoutes = ${JSON.stringify(out)};\n`;
writeFileSync(new URL("complete-routes.js", import.meta.url), text);
console.log((text.length / 1024).toFixed(0), "KB");
