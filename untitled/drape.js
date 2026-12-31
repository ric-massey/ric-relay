"use strict";
/* The ground a landed canopy lies on, stones and all, so that it lies over them. Ric, 2026-12-31: "The chute should lay over the rocks."
   No page and no graphics in here. body.js keeps one of these for each canopy on the ground; land.js bends the cloth by it (BODY_VS, `lump`).

   Heights are found on a square grid that stays put in the world, a few dozen places a frame, so that landing never makes the game stop. Cloth does not follow a stone down its side: it hangs from the top like a tent,
   so every place is lifted to what is near it, less STEEP for each metre away. How steep it hangs is judged. Bushes and stones too small to stand on are not in it. */
const Drape = (() => {
  const CELL = 0.25, N = 60, EACH = 80, STEEP = 1.7, OVER = 2.5, UNDER = 4;      // metres; places along a side; how many are looked at in a frame; metres down for each along; how far over and under the canopy's middle to look
  /** floor: the first ground below y0 and not under y1, or null (body.js). */
  function make(floor) {
    const seen = new Map(), g = { n: N, cell: CELL, x: 0, z: 0, y: null, data: new Float32Array(N * N), version: 0, on: 0, done: false }; let ci = null, cj = null, next = 0;
    const raw = new Float32Array(N * N), look = (i, j, mid) => { const x = i * CELL, z = j * CELL; let h = floor(x, z, mid[1] + OVER, mid[1] - UNDER); return h; };
    /** Once a frame. mid: the middle of it, on the ground. plane(x, z): the slope it was laid on before, which is what it falls back to where nothing is known. */
    g.step = (mid, plane, dt) => {
      if (g.y === null) g.y = mid[1]; const i0 = Math.round(mid[0] / CELL) - N / 2, j0 = Math.round(mid[2] / CELL) - N / 2;
      if (ci === null || Math.max(Math.abs(i0 - ci), Math.abs(j0 - cj)) > 3) { ci = i0; cj = j0; next = 0; g.done = false; if (seen.size > 40000) seen.clear(); }
      if (!g.done) {
        for (let left = EACH; next < N * N && left > 0; next++) { const i = ci + next % N, j = cj + Math.floor(next / N), k = i + "," + j; if (!seen.has(k)) { seen.set(k, look(i, j, mid)); left--; } }
        if (next >= N * N) { g.done = true; hang(plane); }
      }
      if (g.version) g.on = Math.min(1, g.on + dt / 0.5); return g;
    };
    function hang(plane) {
      const at = (i, j) => seen.get((ci + i) + "," + (cj + j)); g.x = ci * CELL; g.z = cj * CELL;
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const p = plane(g.x + i * CELL, g.z + j * CELL), h = at(i, j); raw[j * N + i] = (h ?? p - 1.5) - p; }      // from here on, how far it stands out of the slope
      const d = g.data; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { let m = -9; for (let b = -1; b <= 1; b++) for (let a = -1; a <= 1; a++) { const x = i + a, y = j + b; if (x >= 0 && y >= 0 && x < N && y < N) m = Math.max(m, raw[y * N + x]); } d[j * N + i] = m > raw[j * N + i] + 0.06 ? m : raw[j * N + i]; if (d[j * N + i] > 0.12) d[j * N + i] += 0.05; }      // a stone's edge falls between two places: the one beside it counts too
      const S = STEEP * CELL, D = S * Math.SQRT2, up = (k, a, b, s) => { const x = k % N + a, y = Math.floor(k / N) + b; if (x >= 0 && y >= 0 && x < N && y < N) d[k] = Math.max(d[k], d[y * N + x] - s); };
      for (let k = 0; k < N * N; k++) { up(k, -1, 0, S); up(k, 0, -1, S); up(k, -1, -1, D); up(k, 1, -1, D); } for (let k = N * N - 1; k >= 0; k--) { up(k, 1, 0, S); up(k, 0, 1, S); up(k, 1, 1, D); up(k, -1, 1, D); }
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) d[j * N + i] += plane(g.x + i * CELL, g.z + j * CELL) - g.y; g.version++;
    }
    /** How high the cloth lies at a place, as land.js has it. */
    g.at = (x, z) => { const u = Math.min(N - 1.001, Math.max(0, (x - g.x) / CELL)), v = Math.min(N - 1.001, Math.max(0, (z - g.z) / CELL)), i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, d = g.data, k = j * N + i; return g.y + (d[k] * (1 - a) + d[k + 1] * a) * (1 - b) + (d[k + N] * (1 - a) + d[k + N + 1] * a) * b; };
    return g;
  }
  return { make, CELL, N, STEEP };
})();
if (typeof module === "object") module.exports = Drape;
