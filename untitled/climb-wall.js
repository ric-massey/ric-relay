"use strict";
/* The practice wall for climb.js: sandstone that bulges and leans, with ledges of every size scattered over it, upright edges to pull on sideways, and five cracks: one to
   sink his fingers in, one that widens from fingers to fists, one for hands, an offwidth and a chimney. The same every time. climb.html draws it and tools/climb-test.mjs climbs it.
   The real map has its own holds (holds.js); this is only somewhere to watch him move. */
const ClimbWall = (() => {
  const hash = (a, b, c = 0) => { let h = Math.imul(a | 0, 374761393) ^ Math.imul(b | 0, 668265263) ^ Math.imul(c | 0, 2147483647 - 58); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
  const noise = (x, z, k) => { const i = Math.floor(x), j = Math.floor(z), f = x - i, g = z - j, u = f * f * (3 - 2 * f), v = g * g * (3 - 2 * g); return (hash(i, j, k) * (1 - u) + hash(i + 1, j, k) * u) * (1 - v) + (hash(i, j + 1, k) * (1 - u) + hash(i + 1, j + 1, k) * u) * v - 0.5; };
  const WIDE = 7, TALL = 16, CELL = 0.27;                                    // metres each side of the middle, and up
  const y = (x, z) => -0.36 + 0.42 * noise(x * 0.42 + 7, z * 0.36, 1) + 0.10 * noise(x * 1.3, z * 1.1, 2) + 0.018 * noise(x * 6, z * 9, 3);
  // Cracks, from his left to his right. x(z): its middle; wide(z): how far across, 0 where there is none; deep: how far in. y() goes on giving the face as if they were not there
  const run = (at, k, a, b, deep) => ({ deep, x: (z) => at + 0.22 * noise(z * 0.22, k, 20) + 0.05 * noise(z * 0.9, k, 21), wide: (z) => (z < 0.05 || z > TALL - 0.6 ? 0 : Math.max(0, a + (b - a) * (z / TALL) + (0.12 * Math.min(a, b)) * noise(z * 0.8, k, 22))) });
  const cracks = [run(5.2, 1, 0.024, 0.026, 0.3), run(3.3, 2, 0.022, 0.112, 0.4), run(1.4, 3, 0.055, 0.062, 0.4), run(-2.0, 4, 0.23, 0.25, 0.9), run(-4.9, 5, 0.92, 0.56, 1.5)];
  /** The crack whose edge is nearest to x at this height, and how far off that edge is (less than nothing: x is in it). */
  const crack = (x, z) => { let best = null; for (const c of cracks) { const w = c.wide(z); if (w < 0.012) continue; const off = Math.abs(x - c.x(z)) - w / 2; if (!best || off < best.off) best = { c, off }; } return best; };
  /** How far a ball round p is into the rock. */
  const into = (p, r) => { const face = y(p[0], p[2]) + r - p[1]; if (face <= 0) return 0; let least = face; for (const c of cracks) { const h = c.wide(p[2]) / 2; if (h > 0) least = Math.min(least, Math.max(0, Math.abs(p[0] - c.x(p[2])) + r - h, y(p[0], p[2]) - c.deep + r - p[1])); } return least; };
  const cells = new Map(), holds = [];
  for (let i = Math.ceil(-WIDE / CELL) + 1; i < WIDE / CELL - 1; i++) for (let j = 1; j < TALL / CELL - 1; j++) {
    const side = hash(i, j, 5) < 0.15 ? (hash(i, j, 12) < 0.5 ? 1 : -1) : 0; if (!side && hash(i, j, 5) < 0.24) continue; const x = (i + (hash(i, j, 6) - 0.5) * 0.8) * CELL, z = (j + (hash(i, j, 7) - 0.5) * 0.8) * CELL, deep = 0.035 + 0.045 * hash(i, j, 8) ** 2, h = { x, z, y: y(x, z) + deep * 0.55, deep, wide: 0.09 + 0.15 * hash(i, j, 9) ** 1.5, tall: 0.03 + 0.05 * hash(i, j, 10), tilt: (hash(i, j, 11) - 0.5) * 0.5, seed: i * 997 + j, side };      // side: an upright edge that faces his left (1) or his right (-1), and is no good to stand on
    const by = crack(x, z); if (by && by.off < h.wide / 2 + 0.05) continue; if (side) { h.wide = Math.max(h.wide, 0.15); h.tilt *= 0.5; }
    holds.push(h); const k = `${i},${j}`; cells.set(k, h);
  }
  const near = (x, z, r) => { const out = []; for (let i = Math.floor((x - r) / CELL) - 1; i <= (x + r) / CELL + 2; i++) for (let j = Math.floor((z - r) / CELL) - 1; j <= (z + r) / CELL + 2; j++) { const h = cells.get(`${i},${j}`); if (h && Math.hypot(h.x - x, h.z - z) <= r) out.push(h); } return out; };
  return { y, near, holds, cracks, crack, into, WIDE, TALL, hash, noise };
})();
if (typeof module === "object") module.exports = ClimbWall;
