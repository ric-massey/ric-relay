/* What a climber can use, anywhere on any wall. Nothing is placed by hand and nothing is marked on the map: it reads the same rock
   that is drawn, so what it finds is what you see. land.holds(p, dir) asks; this runs in a worker of its own.

   It looks at the wall square on and works out how deep the rock is at every 2.5 cm: deep() from rock.js, then the relief of the
   scans, by the same rules land.js paints them (cutAt and real1: change both or neither). Then it looks for places where the rock steps back
   going up (something to pull down on or stand on), or going sideways (something to lean off), and for cracks.

   The answer: { holds, slope, seen }. slope: degrees the wall leans back from upright (less than 0, it overhangs). seen: how much of
   the patch had rock in it, 0 to 1. Each hold: kind, x, y, z on the rock you see, and
     jug, edge, crimp   deep: metres of ledge (5 cm and more, 2.5, 1.5); wide: metres along it
     sloper             rounds away; deep as above
     side               a corner to lean off; to: which way it faces, -1 left or 1 right as you look at the wall
     crack              wide: metres across; fits: finger, hand, fist, arm, body; deep: metres in
   The thin ones, under 6 cm, are drawn and not cut (seam() in rock.js); deep says 0.3 for them all. Where there is no hold it is blank, and only slope says if a shoe would stay on it. */
"use strict";
if (typeof importScripts === "function") importScripts("rock.js" + self.location.search); else globalThis.ROCK = require("./rock.js");
const HOLDS = (() => {
  const { flat, step, column, deep, seam } = ROCK, N = 1024, STEP = 0.025, CELL = 0.04296875, A = 72, B = 96;        // 1.8 m across, 2.4 m up
  const WIDE = [2.38, 2.7, 1.83, 2], DEPTH = [0.055, 0.055, 0.075, 0.02]; let high = null;
  const read = (k, u, v) => {
    u = (u - Math.floor(u)) * N - 0.5; v = (v - Math.floor(v)) * N - 0.5; const i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j, o = k * N * N, a = (i + N) % N, b = (i + 1) % N, c = ((j + N) % N) * N + o, d = ((j + 1) % N) * N + o;
    return ((high[c + a] * (1 - f) + high[c + b] * f) * (1 - g) + (high[d + a] * (1 - f) + high[d + b] * f) * g) / 255;
  };
  const patch = (k, u, v) => {                                    // how high one scan stands here, 0 to 1: cutAt()
    const s = (flat(u * 0.45, v * 0.45, k + 80) * 0.5 + 0.5) * 6, i = Math.floor(s), f = s - i, q = k + 8, a = read(k, u + i * 0.7549 + q * 0.37, v + i * 0.5698 + q * 0.71), b = read(k, u + (i + 1) * 0.7549 + q * 0.37, v + (i + 1) * 0.5698 + q * 0.71), w = step(0.3, 0.7, f); return a + (b - a) * w;
  };
  /** How far the rock you see lies in from the smooth shape, along each of x, y, z. */
  function relief(x, y, z, nx, ny, nz, le, real, ka, mud, out) {
    real *= 1 - 0.45 * ka;
    let mx = nx ** 6, my = ny ** 6, mz = nz ** 6, s = mx + my + mz; mx = Math.max(mx / s - 0.06, 0); my = Math.max(my / s - 0.06, 0); mz = Math.max(mz / s - 0.06, 0); s = mx + my + mz; mx /= s; my /= s; mz /= s;
    const rough = step(0.05, 0.35, 0.22 * mud - 0.2 * ka + flat(x * 0.5 + y * 0.33, z * 0.5 + y * 0.21, 90) * 0.7 + flat(x * 1.7 + y * 1.3, z * 1.7 + y * 1.1, 91) * 0.35), tp = step(0.74, 0.93, ny), bd = (1 - tp) * step(0.35, 0.65, step(0.12, 0.45, ny) * 0.62 + 0.22 * mud - 0.15 * ka + flat(le * 0.045, 3.5, 92) * 0.5), face = 1 - tp - bd, q = [face * (1 - rough), face * rough, bd, tp];
    let used = 0, a = 0, b = 0, c = 0;
    for (let k = 0; k < 4; k++) { if (q[k] <= 0.04) continue; const t = 1 / WIDE[k], w = q[k] * DEPTH[k]; used += q[k]; if (mx > 0.02) a += (1 - patch(k, z * t, -y * t)) * w * mx; if (mz > 0.02) c += (1 - patch(k, (x + 31.7) * t, -y * t)) * w * mz; if (my > 0.02) b += (1 - patch(k, x * t, z * t)) * w * my; }
    out[0] = (a / used) * real; out[1] = (b / used) * real; out[2] = (c / used) * real; return out;
  }
  const FITS = [[0.035, "finger"], [0.08, "hand"], [0.115, "fist"], [0.3, "arm"], [9, "body"]];
  function find(job) {
    const [px, py, pz] = job.p, l = Math.hypot(...job.dir) || 1, dx = job.dir[0] / l, dz = job.dir[1] / l, rx = -dz, rz = dx, y0 = py - 1.1, S = CELL * job.n, NEAR = 1.6, T = Math.round((2 * NEAR) / STEP);
    const D = new Float32Array(A * B).fill(NaN), flat0 = new Float32Array(A * B).fill(NaN), cracks = [], cs = [], mid = new Float32Array(A * B).fill(9), half = new Float32Array(A * B), le = new Float32Array(A), ka = new Float32Array(A), kt = new Float32Array(A); for (let t = 0; t <= T; t++) cs.push({});
    // the smooth shape: a line of columns going in at each step across, then up each one
    for (let i = 0; i < A; i++) {
      const s = (i - A / 2) * STEP, x = px + rx * s, z = pz + rz * s, on = new Uint8Array(T + 1), get = (t) => { if (!on[t]) { on[t] = 1; const d = t * STEP - NEAR; column(job, x + dx * d, z + dz * d, cs[t]); } return cs[t]; }; let was = -1;
      for (let j = 0; j < B; j++) {
        const y = y0 + j * STEP, solid = (t) => deep(get(t), y, CELL); let t = was < 0 ? 0 : was, v = solid(t);
        if (was >= 0) { while (t > 0 && v > 0) v = solid(--t); }           // from where the row below met rock, out to the open first
        else if (v > 0) continue;
        let a = v; while (t < T && v <= 0) { a = v; v = solid(++t); } if (v <= 0) { was = -1; continue; }
        flat0[j * A + i] = (t - 1 + a / (a - v)) * STEP - NEAR; was = t;
        const c = cs[t]; le[i] = c.sway - c.lift; { const d = t * STEP - NEAR, q = seam(c, x + dx * d, y, z + dz * d, CELL); mid[j * A + i] = q[0]; half[j * A + i] = q[1]; } { const u = (x - job.x) / S, w = (z - job.z) / S, of = (k) => (k[0] * (1 - u) + k[1] * u) * (1 - w) + (k[2] * (1 - u) + k[3] * u) * w; ka[i] = of(job.rk[1]); kt[i] = of(job.rk[2]); }
      }
    }
    // cracks: a gap with rock on both sides, a third of a metre across at most. Its true width is asked of rock.js, just inside the face: steps of
    // 2.5 cm are too coarse to tell a hand from a fist
    const c = {}; for (let j = 0; j < B; j++) for (let i = 1; i < A - 2; i++) {
      const lip = flat0[j * A + i - 1]; if (lip !== lip || !(flat0[j * A + i] >= lip + 0.1 || flat0[j * A + i] !== flat0[j * A + i])) continue;
      let k = i, back = 9; while (k < A && !(flat0[j * A + k] < lip + 0.1)) { if (flat0[j * A + k] > lip) back = back === 9 ? flat0[j * A + k] : Math.max(back, flat0[j * A + k]); k++; }
      const gap = (k - i) * STEP; if (k >= A || gap > 0.34) { i = k; continue; }
      const m = (i + k - 1) / 2, s = (m - A / 2) * STEP, t = Math.max(lip, flat0[j * A + k]) + 0.04; column(job, px + rx * s + dx * t, pz + rz * s + dz * t, c); c.note = []; deep(c, y0 + j * STEP, CELL);
      let wide = gap; for (let q = 0; q < c.note.length; q += 3) if (c.note[q + 1] < c.note[q] && Math.abs(2 * c.note[q] - gap) < 0.05) wide = 2 * c.note[q]; c.note = null;
      cracks.push(Math.round(m), j, wide, back === 9 ? 2 * NEAR : back - lip, Math.max(lip, flat0[j * A + k])); i = k;
    }
    // the ones too thin for that: where the distance to the middle of a crack changes sign, and not in a jump
    for (let j = 0; j < B; j++) for (let i = 0; i < A - 1; i++) {
      const q = j * A + i, a = mid[q], b = mid[q + 1]; if (a * b > 0 || Math.abs(a - b) > STEP * 2 || !(half[q] > 0.002)) continue;
      const w = 2 * half[q]; if (w >= 0.01) cracks.push(i + a / (a - b), j, w, 0.3, Math.min(flat0[q], flat0[q + 1]) + 0.01);
    }
    // the relief of the scans on top of it
    const at = (M, i, j) => M[Math.min(B - 1, Math.max(0, j)) * A + Math.min(A - 1, Math.max(0, i))], out = [0, 0, 0]; let seen = 0;
    for (let j = 0; j < B; j++) for (let i = 0; i < A; i++) {
      const d = flat0[j * A + i]; if (d !== d) continue; seen++; const diff = (a, b, w) => { const v = (a - b) / w; return v === v ? Math.max(-8, Math.min(8, v)) : 0; }, i0 = Math.max(0, i - 1), i1 = Math.min(A - 1, i + 1), j0 = Math.max(0, j - 1), j1 = Math.min(B - 1, j + 1);
      const across = diff(flat0[j * A + i1], flat0[j * A + i0], (i1 - i0) * STEP), up = diff(flat0[j1 * A + i], flat0[j0 * A + i], (j1 - j0) * STEP), m = Math.hypot(1, across, up), fw = -1 / m, fr = across / m, fy = up / m;      // which way it faces: out of the wall, along it, up
      const s = (i - A / 2) * STEP, x = px + rx * s + dx * d, z = pz + rz * s + dz * d, y = y0 + j * STEP, nx = dx * fw + rx * fr, nz = dz * fw + rz * fr;
      relief(x, y, z, nx, fy, nz, y + le[i], 1, ka[i], kt[i] * (1 - step(1765, 1805, y + le[i])), out); D[j * A + i] = d + Math.min(0.15, (out[0] * Math.abs(nx) + out[1] * Math.abs(fy) + out[2] * Math.abs(nz)) / Math.max(-fw, 0.25));
    }
    const holds = [], put = (kind, i, j, score, more) => { const s = (i - A / 2) * STEP, d = more.lip ?? at(D, i, j); if (d === d) holds.push({ kind, x: px + rx * s + dx * d, y: y0 + j * STEP, z: pz + rz * s + dz * d, score, ...more }); };
    // ledges: how far the rock goes back before it stands up again, looked at over a finger's width three steps wide
    const shelf = new Float32Array(A * B), round = new Float32Array(A * B), side = new Float32Array(A * B);
    for (let i = 0; i < A; i++) for (let j = 0; j < B - 1; j++) { let s = 0, r = 0; for (let k = j; k < Math.min(B - 1, j + 5); k++) { const e = at(D, i, k + 1) - at(D, i, k); if (!(e >= 0.02)) break; s += e; } for (let k = j; k < Math.min(B - 1, j + 7); k++) { const e = at(D, i, k + 1) - at(D, i, k); if (!(e >= 0.009)) break; r += e; } shelf[j * A + i] = s; round[j * A + i] = r; }
    for (let j = 0; j < B; j++) for (let i = 1; i < A - 1; i++) { const e = at(D, i + 1, j) - at(D, i - 1, j); side[j * A + i] = e === e ? e : 0; }
    const best = (M, i, j) => { let m = 0; for (let k = -1; k < 2; k++) m = Math.max(m, Math.abs(i < 0 ? 0 : at(M, i, j + k))); return m; };
    for (let j = 1; j < B - 1; j++) for (let i = 1; i < A - 1; i++) {
      const s = Math.min(best(shelf, i - 1, j), at(shelf, i, j), best(shelf, i + 1, j));
      if (s >= 0.015) { let w = 1; for (let k = 1; k < 12 && i + k < A && best(shelf, i + k, j) >= s * 0.6; k++) w++; for (let k = 1; k < 12 && i - k >= 0 && best(shelf, i - k, j) >= s * 0.6; k++) w++; put(s >= 0.05 ? "jug" : s >= 0.025 ? "edge" : "crimp", i, j, 1 + Math.min(s, 0.12) * 10 + Math.min(w * STEP, 0.3), { deep: s, wide: w * STEP }); continue; }
      const r = Math.min(at(round, i - 1, j), at(round, i, j), at(round, i + 1, j)); if (r >= 0.05) put("sloper", i, j, 0.6 + Math.min(r, 0.12) * 3, { deep: r });
      const c = at(side, i, j); if (Math.abs(c) >= 0.05) { let run = 0; for (let k = -3; k < 4; k++) if (at(side, i, j + k) * Math.sign(c) >= 0.035) run++; if (run >= 6) put("side", i, j, 0.8 + Math.min(Math.abs(c), 0.12) * 4, { deep: Math.abs(c), to: Math.sign(c) }); }
    }
    for (let q = 0; q < cracks.length; q += 5) { const [i, j, w, d, lip] = cracks.slice(q, q + 5); put("crack", i, j, 2.5, { lip, wide: w, deep: d, fits: FITS.find((f) => w <= f[0])[1] }); }
    // the best of what lies together: a hand covers about 12 cm
    holds.sort((a, b) => b.score - a.score); const kept = []; for (const h of holds) if (kept.every((k) => Math.hypot(k.x - h.x, k.y - h.y, k.z - h.z) > (h.kind === "side" ? 0.2 : 0.12))) kept.push(h); for (const h of kept) delete h.lip;
    let lean = 0, n = 0; for (let i = 0; i < A; i += 6) { let a = NaN, b = NaN, ja = 0, jb = 0; for (let j = 0; j < B; j++) { const d = flat0[j * A + i]; if (d === d) { if (a !== a) { a = d; ja = j; } b = d; jb = j; } } if (jb - ja > B / 2) { lean += Math.atan2(b - a, (jb - ja) * STEP); n++; } }
    return { holds: kept, slope: n ? (lean / n) * 180 / Math.PI : null, seen: seen / (A * B) };
  }
  return { find, relief, use: (h) => { high = h; } };
})();
if (typeof module !== "undefined") module.exports = HOLDS;
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) self.onmessage = ({ data }) => { if (data.high) HOLDS.use(data.high); else self.postMessage({ id: data.id, ...HOLDS.find(data) }); };
