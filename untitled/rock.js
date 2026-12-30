/* The rock near you, as real shapes. The survey only says how high the ground is every few metres; this turns that
   into sandstone: columns split by joints, corners, roofs, worn ledges with dark partings between them, pockets.

   It works on "how deep inside the rock is this point" (deep), which can fold over itself, so a wall can overhang.
   A tile of it is cut into cubes and the surface found (surface nets). Runs in workers; the page only asks for tiles.
   The same place always comes out the same, on any tile and any machine, so tiles meet. */
"use strict";
const ROCK = (() => {
  // --- chance, always the same for the same place
  const hash = (x, y, s) => { let n = Math.imul(x | 0, 1597334673) ^ Math.imul(y | 0, 3812015801 | 0) ^ Math.imul(s | 0, 958689277); n = Math.imul(n ^ (n >>> 15), 2246822519 | 0); n = Math.imul(n ^ (n >>> 13), 3266489917 | 0); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
  const P = new Float32Array(65536); for (let i = 0; i < 65536; i++) P[i] = hash(i, 77, 5) * 2 - 1;
  const flat = (x, y, s) => {                                    // smooth noise on a plane, -1..1
    const i = Math.floor(x), j = Math.floor(y); let f = x - i, g = y - j; f = f * f * (3 - 2 * f); g = g * g * (3 - 2 * g);
    const a = P[(i * 131 + j * 7919 + s * 4099) & 65535], b = P[((i + 1) * 131 + j * 7919 + s * 4099) & 65535], c = P[(i * 131 + (j + 1) * 7919 + s * 4099) & 65535], d = P[((i + 1) * 131 + (j + 1) * 7919 + s * 4099) & 65535];
    return a + (b - a) * f + (c - a) * g + (a - b - c + d) * f * g;
  };
  const solid = (x, y, z, s) => {                                // and in space
    const k = Math.floor(y); let h = y - k; h = h * h * (3 - 2 * h); return flat(x + k * 37.7, z + k * 71.3, s) * (1 - h) + flat(x + (k + 1) * 37.7, z + (k + 1) * 71.3, s) * h;
  };
  const step = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };

  // --- the layers: one stack for the whole country, 10 cm at a time. out: how far each bed stands proud; part: the gaps
  const L0 = 900, LN = 16000, bedOut = new Float32Array(LN), bedPart = new Float32Array(LN), bedHard = new Float32Array(LN);
  for (let i = 0, k = 0; i < LN; k++) {
    const thick = Math.max(4, Math.round((0.5 + 5.5 * hash(k, 1, 9) ** 2.6) * 10)), o = hash(k, 2, 9) * 2 - 1, p = hash(k, 3, 9) ** 1.6, hard = hash(k, 4, 9);
    for (let j = 0; j < thick && i < LN; j++, i++) { const e = Math.min(j, thick - j) / 10; bedOut[i] = o + 0.75 * Math.sqrt(Math.min(1, e / Math.min(1.1, thick / 20))); bedPart[i] = p * (1 - step(0, 0.32, e)); bedHard[i] = hard; }
  }
  const bed = (t, y) => { const v = Math.min(LN - 2, Math.max(0, (y - L0) * 10)), i = v | 0; return t[i] + (t[i + 1] - t[i]) * (v - i); };

  // --- joints: the country cracked into upright blocks. Which block, how far to its edge, and who is on the other side
  const J = { list: [], id: 0, edge: 0, pair: 0, r2: 0, mi: 0, mj: 0, ni: 0, nj: 0, nx: 0, nz: 0 };
  const joints = (x, z, size, s, near = 0) => {
    const u = x / size, v = z / size, ci = Math.floor(u), cj = Math.floor(v); let d1 = 9, mx = 0, mz = 0, mi = 0, mj = 0;
    for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const a = ci + i, b = cj + j, px = a + 0.1 + 0.8 * hash(a, b, s) - u, pz = b + 0.1 + 0.8 * hash(a, b, s + 1) - v, d = px * px + pz * pz; if (d < d1) { d1 = d; mx = px; mz = pz; mi = a; mj = b; } }
    let e = 9, ni = 0, nj = 0, ex = 0, ez = 0; J.list.length = 0;
    for (let j = -2; j < 3; j++) for (let i = -2; i < 3; i++) { const a = mi + i, b = mj + j; if (!i && !j) continue; const px = a + 0.1 + 0.8 * hash(a, b, s) - u, pz = b + 0.1 + 0.8 * hash(a, b, s + 1) - v, dx = px - mx, dz = pz - mz, q = ((mx + px) * dx + (mz + pz) * dz) / (2 * Math.hypot(dx, dz)); if (q < e) { e = q; ni = a; nj = b; ex = dx; ez = dz; } if (near) { const w = 1 - ((px * px + pz * pz - d1) / 2) * size / near; if (w > 0) J.list.push(a, b, w); } }
    J.id = (mi * 73856093) ^ (mj * 19349663); J.edge = e * size; J.pair = J.id ^ (ni * 73856093) ^ (nj * 19349663); J.r2 = d1; J.mi = mi; J.mj = mj; J.ni = ni; J.nj = nj; const l = Math.hypot(ex, ez) || 1; J.nx = ex / l; J.nz = ez / l;
  };

  // --- slabs. land.js paints by the same rules (slabAt), so a scar's color ends where its edge does: change both or neither
  const SLAB = 17;
  const bendX = (x, z) => flat(x * 0.03, z * 0.03, 1) * 3.2 + flat(x * 0.21, z * 0.21, 2) * 0.35, bendZ = (x, z) => flat(x * 0.03, z * 0.03, 3) * 3.2 + flat(x * 0.21, z * 0.21, 4) * 0.35;

  // the survey's own surface between its points, and its slope
  const Q = { h: 0, x: 0, z: 0 };
  function survey(job, x, z) {
    const w = job.pw, h = job.h, u = Math.min(w - 3.001, Math.max(1, (x - job.px) / job.gap)), v = Math.min(w - 3.001, Math.max(1, (z - job.pz) / job.gap)), i = Math.floor(u), j = Math.floor(v), f = u - i, g = v - j;
    const X0 = ((-0.5 * f + 1) * f - 0.5) * f, X1 = (1.5 * f - 2.5) * f * f + 1, X2 = ((-1.5 * f + 2) * f + 0.5) * f, X3 = (0.5 * f - 0.5) * f * f, Dx0 = (-1.5 * f + 2) * f - 0.5, Dx1 = (4.5 * f - 5) * f, Dx2 = (-4.5 * f + 4) * f + 0.5, Dx3 = (1.5 * f - 1) * f;
    const Y0 = ((-0.5 * g + 1) * g - 0.5) * g, Y1 = (1.5 * g - 2.5) * g * g + 1, Y2 = ((-1.5 * g + 2) * g + 0.5) * g, Y3 = (0.5 * g - 0.5) * g * g, E0 = (-1.5 * g + 2) * g - 0.5, E1 = (4.5 * g - 5) * g, E2 = (-4.5 * g + 4) * g + 0.5, E3 = (1.5 * g - 1) * g;
    let s = 0, sx = 0, sz = 0;
    for (let k = 0; k < 4; k++) { const o = (j + k - 1) * w + i, a = h[o - 1], b = h[o], d = h[o + 1], e = h[o + 2], r = a * X0 + b * X1 + d * X2 + e * X3, y = k === 0 ? Y0 : k === 1 ? Y1 : k === 2 ? Y2 : Y3; s += r * y; sz += r * (k === 0 ? E0 : k === 1 ? E1 : k === 2 ? E2 : E3); sx += (a * Dx0 + b * Dx1 + d * Dx2 + e * Dx3) * y; }
    Q.h = s; Q.x = sx / job.gap; Q.z = sz / job.gap;
  }
  // The survey has a height every 5.5 m, so a fin two or three heights wide came out as a smooth horn, and a rim as a round shoulder.
  // Real ones have flat walls and broken tops. So where the ground drops a lot within a few metres, what is near the top is
  // lifted to it and what is near the foot let down; and each block has lost its own bit of the top. A plain slope is left alone.
  // hard: 1 for the rock that breaks sheer, with a sharp rim and foot (Wingate, Cutler), 0 for Arches, which wears round
  let hard = 0;
  function lay(job, x, z, id) {                                   // the height alone; true if a cliff was sharpened here
    survey(job, x, z); const w = job.pw, T = job.rim, B = job.foot, u = (x - job.px) / job.gap, v = (z - job.pz) / job.gap, i = Math.min(w - 3, Math.max(1, Math.floor(u))), j = Math.min(w - 3, Math.max(1, Math.floor(v))), f = Math.min(1, Math.max(0, u - i)), g = Math.min(1, Math.max(0, v - j)), q = j * w + i;
    const at = (a) => (a[q] * (1 - f) + a[q + 1] * f) * (1 - g) + (a[q + w] * (1 - f) + a[q + w + 1] * f) * g;
    const hi = at(T), lo = at(B), D = hi - lo, sheer = hard * step(18, 45, D), much = step(4, 13, D) * (0.85 + 0.12 * sheer), a0 = 0.2 + 0.08 * sheer; if (much <= 0) return false;
    const t = Math.min(1, Math.max(0, (Q.h - lo) / D)), s = step(a0, 1 - a0, t), S = t + (s - t) * much; Q.h = lo + D * S;
    if (id !== undefined) Q.h -= Math.max(0, P[(id + 71) & 65535] + 0.25) * Math.min(5, D * 0.13) * step(0.5, 0.95, S) * much;
    return true;
  }
  // Its slope is measured from the shape as it ends up, over the width of a cube. Worked out by formula at a point it missed how sharply a rim
  // falls, and the edge of every cliff that ran aslant came out as a row of teeth
  function ground(job, x, z, id) {
    if (!lay(job, x, z, id)) return; const h = Q.h, e = Math.max(0.1, job.cell * 1.25);
    lay(job, x + e, z, id); let gx = Q.h; lay(job, x - e, z, id); gx -= Q.h; lay(job, x, z + e, id); let gz = Q.h; lay(job, x, z - e, id); gz -= Q.h; Q.h = h; Q.x = gx / (2 * e); Q.z = gz / (2 * e);
  }
  const idOf = (i, j) => (i * 73856093) ^ (j * 19349663);

  // --- arches and balanced rocks: real ones, listed in the map's map.json, each traced from photographs. The survey sees no holes, so
  // these are built: an outline, looked at square on, with its openings, so thick at each place along it (thick) and at each height (taper).
  // out, holes: [along, up] in metres from x, z, y; along runs the way of u. What the survey had in the opening is taken out: in the hole
  // alone, or everything between clear[0] and clear[1] down to floor (the ground cut metres out on each side)
  const least = (a, b, k) => { const h = Math.max(0, k - Math.abs(a - b)) / k; return Math.min(a, b) - h * h * k * 0.25; };
  const along = (t, v) => { if (v <= t[0][0]) return t[0][1]; for (let i = 1; i < t.length; i++) if (v < t[i][0]) { const p = t[i - 1], q = t[i]; return p[1] + ((q[1] - p[1]) * (v - p[0])) / (q[0] - p[0]); } return t[t.length - 1][1]; };
  const soften = (p) => p.flatMap(([x, y], i) => { const [u, v] = p[(i + 1) % p.length]; return [[x + (u - x) * 0.22, y + (v - y) * 0.22], [x + (u - x) * 0.78, y + (v - y) * 0.78]]; });     // corners knocked off
  const within = (p, x, y) => { let d = 1e9, on = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [c, e] = p[j], ux = c - a, uy = e - b, t = Math.min(1, Math.max(0, ((x - a) * ux + (y - b) * uy) / (ux * ux + uy * uy || 1))); d = Math.min(d, Math.hypot(x - a - ux * t, y - b - uy * t)); if (b > y !== e > y && x < ((c - a) * (y - b)) / (e - b) + a) on = !on; } return on ? d : -d; };   // metres inside
  const drawn = new Map(), known = new WeakMap(), PAD = 6;
  function outline(F) {                                          // worked out once on a grid: how deep inside the outline, and inside a hole, each spot is
    let S = known.get(F); if (S) return S; const key = F.name + F.x + "/" + F.z + "/" + F.out + F.holes; S = drawn.get(key);
    if (!S) {
      const xs = F.out.map((p) => p[0]), ys = F.out.map((p) => p[1]), a0 = Math.min(...xs) - PAD, a1 = Math.max(...xs) + PAD, h0 = Math.min(...ys) - PAD, h1 = Math.max(...ys) + PAD, g = Math.max(0.2, (a1 - a0) / 220), w = Math.ceil((a1 - a0) / g) + 2, n = Math.ceil((h1 - h0) / g) + 2, rock = new Float32Array(w * n), hole = new Float32Array(w * n), out = soften(F.out), holes = F.holes.map((p) => soften(soften(p)));
      for (let j = 0; j < n; j++) for (let i = 0; i < w; i++) { const x = a0 + i * g, y = h0 + j * g; let o = -99; for (const p of holes) o = Math.max(o, within(p, x, y)); hole[j * w + i] = o; rock[j * w + i] = Math.min(within(out, x, y), -o); }
      S = { a0, a1, h0, h1, g, w, n, rock, hole, wide: Math.max(...F.thick.map((p) => p[1])) * Math.max(...F.taper.map((p) => p[1])) }; drawn.set(key, S);
    }
    known.set(F, S); return S;
  }
  const readAt = (S, t, a, h) => { const u = Math.min(S.w - 1.001, Math.max(0, (a - S.a0) / S.g)), v = Math.min(S.n - 1.001, Math.max(0, (h - S.h0) / S.g)), i = u | 0, j = v | 0, f = u - i, g = v - j, q = j * S.w + i; return (t[q] * (1 - f) + t[q + 1] * f) * (1 - g) + (t[q + S.w] * (1 - f) + t[q + S.w + 1] * f) * g; };
  function formed(F, d, x, y, z, le, cell) {
    const S = outline(F), dx = x - F.x, dz = z - F.z, h = y - F.y; if (h < S.h0 || h > S.h1) return d;
    const a = dx * F.u[0] + dz * F.u[1], b = dz * F.u[0] - dx * F.u[1], off = Math.abs(b); if (a < S.a0 || a > S.a1 || off > Math.max(F.cut, S.wide) + 5) return d;
    const wob = solid(x * 0.11, y * 0.11, z * 0.11, 51), mid = solid(x * 0.4, y * 0.5, z * 0.4, 52), A = a + wob * 0.35, H = h + solid(x * 0.17 + 9, y * 0.17, z * 0.17, 55) * 0.3;
    if (F.cut) { const open = F.clear ? Math.min(a - F.clear[0], F.clear[1] - a, h - F.floor[0] - ((F.floor[1] - F.floor[0]) * (b + F.cut)) / (2 * F.cut)) : readAt(S, S.hole, A, H); d = Math.min(d, -Math.min(open, F.cut - off)); }
    const k = F.rough ?? 1, thick = along(F.thick, a) * along(F.taper, h) - Math.abs(b - wob * 0.5 * k); let rock = least(readAt(S, S.rock, A, H), thick, F.round || 1.1);
    if (rock > -3 && rock < 6) {
      rock += (wob * 0.4 + mid * 0.2 + (bed(bedOut, le) * 0.72 - 0.25) * (F.beds ?? 0.1)) * k + (cell < 0.4 ? solid(x * 1.5, y * 1.9, z * 1.5, 53) * 0.05 * k : 0);
      // smooth in some places, and in others thin layers with worn partings, and cracks across them
      const worn = step(-0.12, 0.38, solid(x * 0.05 + 3, h * 0.13, z * 0.05, 56) + 0.25 * mid), ly = h + a * 0.05 + b * 0.03 + wob * 0.5;
      if (cell < 0.8) { rock += (flat(ly * 1.5, a * 0.06, 57) * 0.26 + (cell < 0.4 ? flat(ly * 4.2, a * 0.15, 58) * 0.11 : 0) - bed(bedPart, le) * 0.26) * worn * k; const cr = Math.abs(solid(x * 0.16 + 5, y * 0.10, z * 0.16, 59) + mid * 0.05), w = Math.max(0.012, cell * 0.10); if (cr < w * 3) rock -= (1 - step(w * 0.4, w * 3, cr)) * (0.10 + 0.22 * worn) * k; }
      if (cell < 0.4) { const f = solid(x * 0.8, y * 0.7, z * 0.8, 60); rock += (step(0.10, 0.16, f) + step(-0.30, -0.24, f) - 1) * 0.10 * (0.4 + worn) * k; }     // where a flake has come off
      for (const [at, tilt, deep] of F.seams) { const q = Math.abs(h - at - tilt * a + mid * 0.12); if (q < 1) rock -= deep * (1 - step(0.03, Math.max(0.28, cell * 1.5), q)) * (0.7 + 0.5 * wob); }     // the partings its layers have come apart along
    }
    return -least(-d, -rock, 1.0);
  }
  /** Which way a block's face points: its middle, the level line along its face, and how much of a face it has. */
  function facing(job, mi, mj) {
    const key = mi * 65536 + mj, had = (job.faces || (job.faces = new Map())).get(key); if (had) return had;
    let x = (mi + 0.1 + 0.8 * hash(mi, mj, 11)) * SLAB, z = (mj + 0.1 + 0.8 * hash(mi, mj, 12)) * SLAB; const bx = bendX(x, z), bz = bendZ(x, z); x -= bx; z -= bz;
    let gx = 0, gz = 0, m = 0; for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { survey(job, x + i * 6, z + j * 6); gx += Q.x; gz += Q.z; m += Math.hypot(Q.x, Q.z); }
    const l = Math.hypot(gx, gz) || 1e-6, f = { x, z, tx: -gz / l, tz: gx / l, k: 0.94 * step(0.5, 1.1, l / 9) * step(0.6, 0.88, l / (m || 1)) }; job.faces.set(key, f); return f;
  }

  /** One tile. job: x, z (its corner), cell (metres), n (cells across), and a patch of the survey round it:
      h (heights), pw, px, pz (its first point), gap (metres between points), rk (how much of each rock: canyon, arches, castle, creek) and lift, each at the tile's four corners. */
  // A face drawn out straight may shift half a metre or so from where the survey has it, no more. Further, and a sliver as high as the wall
  // stands out on the slope below with a trench behind it (Ric, 2026-12-29: "the edge of the cliffline doesnt lineup correctly")
  const near3 = [], G0 = { h: 0, x: 0, z: 0 }, SHIFT = 0.5;
  const keep = (by) => { const far = Math.hypot(G0.x, G0.z) * SHIFT + 0.4, d = Q.h - G0.h, a = Math.abs(d), k = (a > far ? far / a : 1) * by; if (k >= 1) return; Q.h = G0.h + d * k; Q.x = G0.x + (Q.x - G0.x) * k; Q.z = G0.z + (Q.z - G0.z) * k; };
  function column(job, x, z, c) {
    const w = job.pw, h = job.h, cell = job.cell, B = job.base || job, S = B.S || job.cell * job.n, tx = (x - B.x) / S, tz = (z - B.z) / S;
    if (!job.top) {                                               // the highest and lowest ground within 5 m, and whether a cliff is within 11
      const T = (job.top = new Float32Array(h.length)), C = (job.cliff = new Uint8Array(h.length));
      for (let q = w + 1; q < h.length - w - 1; q++) T[q] = Math.max(h[q], h[q - 1], h[q + 1], h[q - w], h[q + w], h[q - w - 1], h[q - w + 1], h[q + w - 1], h[q + w + 1]);
      const V = (job.thin = new Float32Array(h.length)); for (let q = w; q < h.length - w; q++) V[q] = step(4, 12, Math.max(Math.min(h[q] - h[q - 1], h[q] - h[q + 1]), Math.min(h[q] - h[q - w], h[q] - h[q + w])));
      // The top and foot a cliff here would have. Each neighbour counts less the ground's own fall to it, at the steepest that rubble lies: so a
      // plain slope has none, and the foot of a wall is the slope it stands on. Taking the lowest point nearby dug a moat along every wall
      const A = (job.rim = new Float32Array(h)), F = (job.foot = new Float32Array(h)), fall = 0.9 * job.gap; for (let q = w + 1; q < h.length - w - 1; q++) for (const [o, d] of [[1, fall], [w, fall], [w + 1, fall * 1.414], [w - 1, fall * 1.414]]) { const a = h[q - o], b = h[q + o]; A[q] = Math.max(A[q], a - d, b - d); F[q] = Math.min(F[q], a + d, b + d); }
      for (let j = 1; j < w - 1; j++) for (let i = 1; i < w - 1; i++) { const q = j * w + i; if (Math.abs(h[q + 1] - h[q - 1]) + Math.abs(h[q + w] - h[q - w]) > 7) for (let b = -3; b < 4; b++) for (let a = -3; a < 4; a++) { const m = i + a, n = j + b; if (m >= 0 && n >= 0 && m < w && n < w) C[n * w + m] = 1; } }
    }
    let by = 0; if (cell < 6) { const C = job.cliff, a = (x - job.px) / job.gap, d = (z - job.pz) / job.gap, i = Math.min(w - 2, Math.max(0, Math.floor(a))), j = Math.min(w - 2, Math.max(0, Math.floor(d))), f = a - i, g = d - j, o = j * w + i; by = (C[o] * (1 - f) + C[o + 1] * f) * (1 - g) + (C[o + w] * (1 - f) + C[o + w + 1] * f) * g; }
    const near = by > 0;      // by: 0 to 1, so what is done to cliffs comes in evenly and leaves no step round them
    { const k = job.rk[1]; hard = 1 - ((k[0] * (1 - tx) + k[1] * tx) * (1 - tz) + (k[2] * (1 - tx) + k[3] * tx) * tz); }
    let X = x, Z = z, mend = 0, mh = 0, mg = 0, apart = 0, own1 = null, vx = 0, vz = 0; const way = (F, n) => { const l = Math.hypot(Q.x, Q.z) || 1; let a = Q.x / l, b = Q.z / l; const g = b * F.tx - a * F.tz < 0 ? -F.k : F.k; a = a * (1 - F.k) - g * F.tz; b = b * (1 - F.k) + g * F.tx; const m = Math.hypot(a, b) || 1; vx += (a / m) * n; vz += (b / m) * n; };   // which way the wall faces, shared between the blocks that meet
    const wx = x + bendX(x, z), wz = z + bendZ(x, z);
    if (near) {
      // the survey ripples; real sandstone breaks flat. So each block's face is drawn out straight along its own level line
      const e = Math.max(1.1, cell * 4); joints(wx, wz, SLAB, 11, e); const F = facing(job, J.mi, J.mj), o = ((x - F.x) * F.tx + (z - F.z) * F.tz) * F.k; X -= o * F.tx; Z -= o * F.tz; own1 = F;
      ground(job, x, z); G0.h = Q.h; G0.x = Q.x; G0.z = Q.z; near3.length = 0; for (let k = 0; k < J.list.length; k += 3) { const G = facing(job, J.list[k], J.list[k + 1]), q = ((x - G.x) * G.tx + (z - G.z) * G.tz) * G.k, n = J.list[k + 2]; ground(job, x - q * G.tx, z - q * G.tz, idOf(J.list[k], J.list[k + 1])); keep(by); mh += Q.h * n; mg += Math.hypot(Q.x, Q.z) * n; mend += n; way(G, n); near3.push(Q.h, n); }   // blocks meet along lines and at corners: left as a jump, or with only two of the three blended, the mesh breaks into teeth
      if (mend > 0) { mh /= mend; mg /= mend; mend = mend / (1 + mend); }
    }
    ground(job, X, Z, near ? J.id : undefined); if (near) keep(by); const s = Q.h + (mh - Q.h) * mend; if (mend > 0) { apart = Math.abs(Q.h - s); let all = 1; for (let k = 0; k < near3.length; k += 2) { apart += Math.abs(near3[k] - s) * near3[k + 1]; all += near3[k + 1]; } apart *= 2 / all; }      // how far the blocks step past each other: the same number seen from any of them
    const own = Math.hypot(Q.x, Q.z), grad = Math.max(own + (mg - own) * mend, apart / Math.max(1.1, cell * 4)), u = (X - job.px) / job.gap, v = (Z - job.pz) / job.gap, i = Math.min(w - 2, Math.max(0, Math.floor(u))), j = Math.min(w - 2, Math.max(0, Math.floor(v))), f = u - i, g = v - j;
    const mix = (q) => (q[0] * (1 - tx) + q[1] * tx) * (1 - tz) + (q[2] * (1 - tx) + q[3] * tx) * tz, kc = mix(job.rk[0]), ka = mix(job.rk[1]), kt = mix(job.rk[2]), ki = mix(job.rk[3]);
    c.h = s; c.up = 1 / Math.sqrt(1 + grad * grad);
    c.wall = step(0.75, 1.9, grad); c.slope = step(0.28, 0.9, grad);       // 1 on a cliff; on the rubble slopes under it
    // a fin or a spike only a few metres through is left mostly whole: full-depth cracks would cut it to crumbs
    const T = job.top, V = job.thin, tall = (() => { const a = (x - job.px) / job.gap, d = (z - job.pz) / job.gap, i = Math.min(w - 2, Math.max(0, Math.floor(a))), j = Math.min(w - 2, Math.max(0, Math.floor(d))), f = a - i, g = d - j, o = j * w + i;
      c.wall *= 1 - 0.6 * ((V[o] * (1 - f) + V[o + 1] * f) * (1 - g) + (V[o + w] * (1 - f) + V[o + w + 1] * f) * g);
      return (T[o] * (1 - f) + T[o + 1] * f) * (1 - g) + (T[o + w] * (1 - f) + T[o + w + 1] * f) * g; })();     // read here and evenly, never at the block's own X, Z or the nearest point: that jumps between blocks, and leaves a thin false skin standing off the wall
    // how high the ground gets right round here: rock may bulge out of a cliff, but not grow up past its rim
    c.top = Math.max(s, tall) + 0.7;
    c.lift = mix(job.lift); c.x = x; c.z = z; c.forms = null; if (job.forms) for (const F of job.forms) if (Math.hypot(x - F.x, z - F.z) < F.r) (c.forms || (c.forms = [])).push(F);
    const J1 = kc * 1 + ki * 1.0 + kt * 0.7 + ka * 0.5;
    c.sway = flat(x * 0.006, z * 0.006, 5) * 9 + flat(x * 0.03, z * 0.03, 6) * 1.6 + flat(x * 0.13, z * 0.13, 7) * 0.35;   // layers are never quite level
    c.hard = hard; c.open2 = 0; c.id1 = 0; c.id2 = 0; c.e1 = 9; c.e2 = 9; c.r2 = 0; c.open = 0; c.j1 = J1;
    if (c.wall > 0 && near) {
      way(own1, 1); { const l = Math.hypot(vx, vz) || 1; vx /= l; vz /= l; }
      const cuts = () => 1 - step(0.3, 0.55, Math.abs(J.nx * vx + J.nz * vz));   // a joint that runs along behind the face would shave a sheet off it: only those that cut into it open up
      c.id1 = J.id; c.p1 = J.pair; c.n1 = (J.ni * 73856093) ^ (J.nj * 19349663); c.e1 = J.edge; c.r2 = J.r2; c.open = P[J.pair & 65535] > 0.15 ? 1 - step(0.5, 1.6, apart * c.up) : 0; c.open *= cuts();   // where two faces already step apart there is a corner, not a crack
      if (cell < 1.5) { joints(wx + 40, wz, 5.2, 21); c.id2 = J.id; c.n2 = (J.ni * 73856093) ^ (J.nj * 19349663); c.e2 = J.edge; c.cut2 = cuts(); c.p2 = J.pair; c.open2 = P[J.pair & 65535] > 0.2 - 0.45 * ki ? hard : 0; }      // Indian Creek has the most of them
    }
    const kl = kt * (1 - 0.65 * step(1765, 1805, s));       // the Fishers are layered; the towers above Castle Valley are Wingate, and hardly are
    c.band = Math.min(1, kl + ka * 0.45);                         // how far its layers show on a clean face: plainly at the Fishers, hardly in Wingate
    c.bedAmp = (kl * 1.0 + kc * 0.5 + ka * 0.36 + ki * 0.42) * (0.75 + 0.5 * flat(x * 0.011, z * 0.011, 8));
    c.flute = kt * (1 - step(1720, 1810, s));
    c.ka = ka; c.grad = own; c.round = ka * 1.25 + kc * 0.3 + kt * 0.45 + ki * 0.22;
    c.bare = step(0.05, 0.4, flat(x * 0.0125, z * 0.0125, 31) + 0.5 * flat(x * 0.05, z * 0.05, 32));                       // slickrock showing through the sand
  }
  const REACH = 5.6;                                              // nothing stands out or cuts in further than this
  function deep(c, y, cell) { let d = shaped(c, y, cell); if (c.forms) for (const F of c.forms) d = formed(F, d, c.x, y, c.z, y - c.lift + c.sway, cell); return d; }
  // How wide a crack is at this height, against its usual width. From photographs of climbers at Indian Creek: it keeps one width for a long
  // way, then at a parting in the layers it stops, or goes on wider or narrower
  const runs = (id, le, long) => { const l = (le + (id & 63) * 0.4) / long, k = Math.floor(l), t = step(0, 0.09, l - k), a = P[(id + (k - 1) * 577 + 9) & 65535], b = P[(id + k * 577 + 9) & 65535], of = (v) => (v < -0.45 ? 0 : 1 + v * 0.7); return of(a) + (of(b) - of(a)) * t; };
  // the broken edge of a fallen slab, in metres up or down. land.js (slabAt) has the same: change both or neither
  const chipped = (x, y, z) => flat(x * 0.9 + z * 0.4, y * 0.3 + z * 0.7, 71) * 0.34 + flat(x * 2.9 - z * 2.1, y * 0.7 + z * 1.7, 72) * 0.10;      // changes slowly going up, or it folds over and leaves holes
  // Cut a piece out: everything within the cut (inside: metres into it, less than 0 outside) down to so deep. Given as a true distance the cubes
  // follow it cleanly. Taken off as a steep step instead, edges came out as saw teeth and no crack could be thinner than 13 cm
  // k: the edge is rounded over this much; sharper than the cubes can hold and it comes out as teeth
  const cut = (d, inside, depth, k) => (depth > 0 ? least(d, Math.max(d - depth, -inside), k) : d);
  function shaped(c, y, cell) {
    const d0 = (c.h - y) * c.up; if (d0 > REACH || d0 < -REACH) return d0; let d = d0;
    const { wall, x, z } = c, le = y - c.lift + c.sway, tough = Math.max(wall, c.slope * 0.42, c.bare * 0.16);
    // most of a wall is blank; here and there it is broken up
    const busy = wall > 0 ? step(0.02, 0.42, solid(x * 0.021, y * 0.03, z * 0.021, 21) + 0.35 * solid(x * 0.07, y * 0.09, z * 0.07, 22)) : 0;
    if (tough > 0.01) {
      const o = bed(bedOut, le), p = bed(bedPart, le), show = tough * (1 - wall * (1 - c.band) * (1 - busy) * 0.9); d += (o * 0.72 - 0.25) * c.bedAmp * show;
      if (cell < 0.8) d -= p * (0.35 + 0.75 * c.bedAmp) * show * (0.55 + 0.45 * solid(x * 0.12, le * 0.1, z * 0.12, 12));
    }
    if (wall > 0 && c.e1 < 9) {
      // Every block stands a little in or out of its neighbours. Now and then a slab has dropped out between two joints:
      // a scar set back in the wall, under an arched roof, running out to nothing at its foot. Never many: a wall is mostly old skin
      const id = c.id1, lay = (le + P[(id + 3) & 65535] * 32) / 64, k = Math.floor(lay), f = (lay - k) * 64, close = cell < 0.1 || c.sharp, turn = step(0, close ? 0.14 : Math.max(0.35, cell * 3), c.e1), out = P[(id + 29) & 65535], next = P[(c.n1 + 29) & 65535]; d += ((out + next) / 2 + ((out - next) / 2) * turn) * (0.75 + 0.35 * c.hard) * c.j1 * wall;   // the step takes a cube or three to turn the corner: at once, it draws as stairs
      if (P[(id + k * 911) & 65535] < -0.62) { const q = 40 + 18 * P[(id + k * 577 + 5) & 65535] - Math.max(0, P[(id + 19) & 65535] * 0.5 + 0.75) * 34 * c.r2 - f + chipped(x, y, z); d = cut(d, q * 0.6, step(0, 9, f) * turn * 1.35 * c.j1 * wall, Math.max(0.05, cell * 3)); }
      const soft = 1 - c.hard, steep = step(0.5, 0.92, wall), e1 = c.e1 + solid(x * 1.1, y * 0.9, z * 1.1, 25) * (0.012 + 0.058 * soft); d -= (1 - step(0, 0.12 + 0.63 * soft, e1)) ** 2 * (0.05 + 0.15 * soft) * wall;   // corners wear round, and never run dead straight
      if (cell < 0.8 && c.open > 0) { const r1 = soft + c.hard * runs(c.p1, le, 26), w1 = Math.max(close ? (0.02 + 0.10 * Math.abs(P[(id + c.n1 + 61) & 65535])) * (1 + soft) : 0.13, cell * 0.72) * Math.max(1, r1) * (1 + 0.6 * solid(x * 0.06, y * 0.035, z * 0.06, 13)); if (r1 > 0) { d -= (1 - step(0, w1 * 3.5, e1)) * 0.16 * soft * c.open * c.j1 * steep; if (c.note) c.note.push(w1, e1, 2.2 * Math.min(1, r1 * 2.5) * c.open * c.j1 * steep); d = cut(d, w1 - e1, 2.2 * Math.min(1, r1 * 2.5) * c.open * c.j1 * steep, cell * 1.2); } }
      if (cell < 0.8 && c.open2 > 0 && c.e2 < 0.6) {                  // splitters: one joint, straight up a flat face, its sides parallel and its edges sharp
        // half its width: from a finger (3 cm across) to a fist and wider
        const r2 = runs(c.p2, le, 17), w = Math.max((0.014 + 0.055 * P[(c.p2 + 61) & 65535] ** 2) * r2, cell * 0.72), e2 = c.e2 + solid(x * 0.5, y * 0.35, z * 0.5, 27) * 0.035 + solid(x * 1.7, y * 1.5, z * 1.7, 26) * 0.012 + (close ? solid(x * 6, y * 5, z * 6, 28) * 0.006 : 0);
        if (r2 > 0 && c.note) c.note.push(w, e2, 1.3 * Math.min(1, r2 * 2.5) * c.open2 * c.cut2 * c.j1 * steep);      // for holds.js
        if (r2 > 0) d = cut(d, w - e2, 1.3 * Math.min(1, r2 * 2.5) * c.open2 * c.cut2 * c.j1 * steep, cell);      // never thinner than the cubes can hold, or it breaks into dashes: it ends by getting shallower
      }
      if (c.e2 < 9 && busy > 0) {
        const own = (id) => { const l = (le + (id & 127) * 0.21) / 8.5, k = Math.floor(l), t = step(0.90, 1, l - k), a = P[(id + k * 577) & 65535], b = P[(id + (k + 1) * 577) & 65535]; return a + (b - a) * t; }, a2 = own(c.id2), w = close ? 0.10 : Math.max(0.2, cell * 2);
        const n2 = c.e2 < w ? own(c.n2) : a2; d += ((a2 + n2) / 2 + ((a2 - n2) / 2) * step(0, w, c.e2)) * 0.62 * c.j1 * wall * busy;
        if (cell < 0.8 && P[(c.p2 + 31) & 65535] > 0) {              // asked of the pair: cut from one side of a joint only, it leaves a skin a finger thick on the other
          const w2 = Math.max(close ? 0.02 : 0.09, cell * 0.72), e2 = c.e2 + solid(x * 1.3, y * 1.1, z * 1.3, 26) * 0.03; d -= (1 - step(0, w2 * 3, e2)) * 0.05 * c.cut2 * c.j1 * wall * busy; if (c.note) c.note.push(w2, e2, 0.42 * c.cut2 * c.j1 * wall * busy); d = cut(d, w2 - e2, 0.42 * c.cut2 * c.j1 * wall * busy, cell); }
      }
    }
    if (c.flute > 0.02 && wall > 0) { const n = solid(x * 0.42, y * 0.018, z * 0.42, 23), m = solid(x * 0.95, y * 0.03, z * 0.95, 24); d += (0.45 - Math.abs(n) * 2.1) * 0.85 * c.flute * wall; if (cell < 1.5) d -= Math.abs(m) * 0.45 * c.flute * wall; }   // mud washed down the Fishers in flutes
    const r = Math.max(wall, c.slope * 0.35, 0.10), rough = r * (1 - wall * (1 - Math.min(1, c.round)) * (1 - busy) * 0.85);   // a clean face is smooth
    d += solid(x * 0.085, y * 0.085, z * 0.085, 14) * 0.95 * c.round * r;
    if (cell < 3) d += solid(x * 0.27, y * 0.27, z * 0.27, 15) * 0.34 * rough;
    if (cell < 1) { d += solid(x * 0.8, y * 0.9, z * 0.8, 16) * 0.13 * rough; if (wall > 0.2) { const q = solid(x * 0.52, y * 0.62, z * 0.52, 17); if (q > 0.5) d -= (q - 0.5) * 1.7 * wall * Math.min(1, c.round) * (0.4 + 0.6 * busy); } }
    if (cell < 0.5) d += solid(x * 2.1, y * 2.3, z * 2.1, 18) * 0.05 * rough;
    if (cell < 0.1 && tough > 0.01 && d < 0.3 && d > -0.3) {      // further in or out it could not change which side of the rock this is
      // what fingers find. Only in places: a clean wall stays clean (Ric, 2026-12-29: "some real rock looks smooth some doesnt")
      const broken = Math.min(1, 0.12 + step(-0.05, 0.4, solid(x * 0.13, y * 0.10, z * 0.13, 46)) + busy * 0.5) * (wall > 0.5 ? 1 : 0.6) * tough;
      const q = solid(x * 0.95, y * 0.6, z * 0.95, 42) + 0.30 * solid(x * 3.3, y * 2.5, z * 3.3, 43), n = solid(x * 6.5, y * 7.5, z * 6.5, 44);
      d += (step(0.10, 0.14, q) + step(-0.34, -0.30, q) - 1) * 0.028 * broken;                       // plates that have flaked off: edges a finger deep
      d += flat(le * 6.5, (x + z) * 0.12, 41) * 0.016 * broken * (0.4 + 0.6 * c.band);                 // the thin layers
      d += solid(x * 3.9, y * 4.6, z * 3.9, 45) * 0.018 * broken; if (n > 0.42) d -= (n - 0.42) * 0.13 * broken * (0.5 + 0.5 * Math.min(1, c.round));   // bumps and pits
    }
    d = d0 + (d - d0) * (1 - step(0.5, 1, Math.abs(d0) / REACH)); return d > c.top - y && d0 < REACH * 0.98 ? Math.max(c.top - y, -REACH) : d;
  }

  const cols = []; let grid = new Float32Array(1 << 20), index = new Int32Array(1 << 20);
  const room = (total) => { if (grid.length < total) { grid = new Float32Array((total * 1.3) | 0); index = new Int32Array(grid.length); } };
  function mesh(job) {
    const { n, cell } = job, E = 2, m = n + 2 * E + 3, x0 = job.x - (E + 1) * cell, z0 = job.z - (E + 1) * cell; let low = 1e9, high = -1e9;
    for (let j = 0, q = 0; j < m; j++) for (let i = 0; i < m; i++, q++) {
      const c = cols[q] || (cols[q] = {}); column(job, x0 + i * cell, z0 + j * cell, c); const r = REACH / c.up; c.y0 = c.h - r; c.y1 = c.h + r; if (c.forms) for (const F of c.forms) { const S = outline(F); c.y0 = Math.min(c.y0, F.y + S.h0); c.y1 = Math.max(c.y1, F.y + S.h1); } if (c.y0 < low) low = c.y0; if (c.y1 > high) high = c.y1;
    }
    const k0 = Math.floor(low / cell) - 1, ny = Math.ceil(high / cell) + 2 - k0; room(m * ny * m);       // y runs fastest, then x, then z
    for (let q = 0; q < m * m; q++) {
      const c = cols[q], a = Math.max(0, Math.floor(c.y0 / cell) - k0), b = Math.min(ny - 1, Math.ceil(c.y1 / cell) - k0), o = q * ny; c.a = a; c.b = b;
      for (let k = 0; k < a; k++) grid[o + k] = REACH; for (let k = b + 1; k < ny; k++) grid[o + k] = -REACH;
      if (cell > 0.5) for (let k = a; k <= b; k++) grid[o + k] = deep(c, (k + k0) * cell, cell);
      else for (let k = a, was = 0; k <= b; k += 4) {               // four at a time where it is plainly solid or plainly air
        const v = (grid[o + k] = deep(c, (k + k0) * cell, cell));
        if (k > a) { const sure = v * was > 0 && Math.abs(v) > 1.5 && Math.abs(was) > 1.5; for (let e = 1; e < 4; e++) grid[o + k - 4 + e] = sure ? was + ((v - was) * e) / 4 : deep(c, (k - 4 + e + k0) * cell, cell); }
        was = v; if (k + 4 > b) for (let e = k + 1; e <= b; e++) grid[o + e] = deep(c, (e + k0) * cell, cell);
      }
    }
    return skinOf(job, E, m, ny, k0, null);
  }

  /** The rock within reach of you: a tile only y0 to y1 high, in cubes of a few centimetres. The same shape as mesh() makes, with
      the small things added. It is looked over at 17 cm first, and only what lies near the surface is worked out finely. */
  // The first look must use the same sharp corners (sharp), or it skips cubes the surface runs through and leaves slots.
  const wide = []; let rough0 = new Float32Array(1 << 17), look = new Uint8Array(1 << 17);
  function close(job) {
    const { n, cell } = job, BIG = 0.171875, R = Math.round(BIG / cell), E = R, m = n + 2 * E + 3, M = 10, X0 = job.x - M * BIG, Z0 = job.z - M * BIG, w = Math.round((n * cell) / BIG) + 2 * M + 1;
    const K0 = Math.floor(job.y0 / BIG) - M, NY = Math.ceil(job.y1 / BIG) + M + 1 - K0, big = { ...job, cell: BIG, top: null };
    if (rough0.length < w * w * NY) { rough0 = new Float32Array(w * w * NY); look = new Uint8Array(w * w * NY); }
    for (let j = 0, q = 0; j < w; j++) for (let i = 0; i < w; i++, q++) { const c = wide[q] || (wide[q] = { sharp: true }); column(big, X0 + i * BIG, Z0 + j * BIG, c); for (let k = 0; k < NY; k++) rough0[q * NY + k] = deep(c, (K0 + k) * BIG, BIG); }
    let any = false;
    for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) {
      const q = j * w + i, at = [q, q + 1, q + w, q + w + 1], crack = Math.min(...at.map((v) => Math.min(wide[v].e1, wide[v].e2))) < 0.3;
      for (let k = 0; k < NY - 1; k++) { let lo = 1e9, hi = -1e9; for (const v of at) for (let e = 0; e < 2; e++) { const g = rough0[v * NY + k + e]; if (g < lo) lo = g; if (g > hi) hi = g; } const on = hi > -0.5 && lo < (crack ? 3.2 : 0.5); look[q * NY + k] = on ? 1 : 0; if (on) any = true; }
    }
    if (!any) return { pos: new Float32Array(0), nor: new Int8Array(0), tri: new Uint16Array(0) };
    const x0 = job.x - (E + 1) * cell, z0 = job.z - (E + 1) * cell, k0 = Math.round(job.y0 / cell) - E - 1, ny = Math.round((job.y1 - job.y0) / cell) + 2 * E + 3; room(m * m * ny);
    for (let j = 0, q = 0; j < m; j++) for (let i = 0; i < m; i++, q++) {
      const c = cols[q] || (cols[q] = {}), x = x0 + i * cell, z = z0 + j * cell, I = Math.floor((x - X0) / BIG + 1e-6), Jz = Math.floor((z - Z0) / BIG + 1e-6), Q0 = (Jz * w + I) * NY, o = q * ny; let ready = false; c.a = ny; c.b = 0;
      for (let k = 0; k < ny; k++) {
        const y = (k + k0) * cell, K = Math.floor(y / BIG + 1e-6) - K0;
        if (look[Q0 + K]) { if (!ready) { column(job, x, z, c); c.a = ny; c.b = 0; ready = true; } grid[o + k] = deep(c, y, cell); if (k < c.a) c.a = k; c.b = k; } else grid[o + k] = rough0[Q0 + K];
      }
    }
    // how shut in a point is, at the same distances as the rock around it, so the light does not change where one meets the other
    const shut = (x, y, z, gx, gy, gz) => { let dark = 0; for (const [r, f] of [[1.6, 0.42], [3.6, 0.36], [8, 0.3]]) { const i = Math.min(w - 1, Math.max(0, Math.round((x - X0) / BIG + gx * r))), j = Math.min(w - 1, Math.max(0, Math.round((z - Z0) / BIG + gz * r))), k = Math.min(NY - 1, Math.max(0, Math.round(y / BIG - K0 + gy * r))); dark += f * Math.min(1, Math.max(0, (rough0[(j * w + i) * NY + k] + r * BIG * 0.8) / (r * BIG * 0.9))); } return dark; };
    return skinOf(job, E, m, ny, k0, shut);
  }

  /** The surface through the numbers in grid. */
  function skinOf(job, E, m, ny, k0, shut) {
    const { n, cell } = job, my = m * ny;
    const pos = [], nor = [], tri = []; let count = 0; const at = [0, 1, ny, ny + 1, my, my + 1, my + ny, my + ny + 1];
    const EDGE = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
    const read = (i, k, j) => grid[Math.min(m - 1, Math.max(0, j)) * my + Math.min(m - 1, Math.max(0, i)) * ny + Math.min(ny - 1, Math.max(0, k))];
    for (let j = 0; j < m - 1; j++) for (let i = 0; i < m - 1; i++) {
      const q = j * m + i, a = Math.max(0, Math.min(cols[q].a, cols[q + 1].a, cols[q + m].a, cols[q + m + 1].a) - 1), b = Math.min(ny - 2, Math.max(cols[q].b, cols[q + 1].b, cols[q + m].b, cols[q + m + 1].b) + 1);
      for (let k = a; k <= b; k++) {
        const o = q * ny + k; let mask = 0; for (let e = 0; e < 8; e++) if (grid[o + at[e]] > 0) mask |= 1 << e; if (mask === 0 || mask === 255) continue;
        let sx = 0, sy = 0, sz = 0, s = 0;
        for (const [p, r] of EDGE) { if (((mask >> p) & 1) === ((mask >> r) & 1)) continue; const g = grid[o + at[p]], t = g / (g - grid[o + at[r]]); sy += (p & 1) + ((r & 1) - (p & 1)) * t; sx += ((p >> 1) & 1) + (((r >> 1) & 1) - ((p >> 1) & 1)) * t; sz += (p >> 2) + ((r >> 2) - (p >> 2)) * t; s++; }
        sx /= s; sy /= s; sz /= s;
        const G = (e) => grid[o + at[e]]; let gx = 0, gy = 0, gz = 0;
        for (let e = 0; e < 8; e++) { const g = G(e), wx = (e >> 1) & 1, wz = e >> 2, wy = e & 1; gx += (wx ? 1 : -1) * g * (wy ? sy : 1 - sy) * (wz ? sz : 1 - sz); gy += (wy ? 1 : -1) * g * (wx ? sx : 1 - sx) * (wz ? sz : 1 - sz); gz += (wz ? 1 : -1) * g * (wx ? sx : 1 - sx) * (wy ? sy : 1 - sy); }
        const l = -1 / (Math.hypot(gx, gy, gz) || 1); gx *= l; gy *= l; gz *= l;
        // how shut in it is: step out from the rock and see whether you are clear of it yet
        let dark = 0; for (const [r, w] of [[1.6, 0.42], [3.6, 0.36], [8, 0.3]]) { const g = read(Math.round(i + sx + gx * r), Math.round(k + sy + gy * r), Math.round(j + sz + gz * r)); dark += w * Math.min(1, Math.max(0, (g + r * cell * 0.8) / (r * cell * 0.9))); }
        if (shut) dark = 1 - (1 - dark * 0.55) * (1 - shut(job.x + (i - E - 1 + sx) * cell, (k + k0 + sy) * cell, job.z + (j - E - 1 + sz) * cell, gx, gy, gz));
        index[o] = count++; pos.push((i - E - 1 + sx) * cell, (k + k0 + sy) * cell - job.y, (j - E - 1 + sz) * cell); nor.push(gx * 127, gy * 127, gz * 127, 127 * Math.max(0.08, 1 - dark));
      }
    }
    for (let j = 1; j < m - 1; j++) for (let i = 1; i < m - 1; i++) {
      const q = j * m + i, c = cols[q], r = cols[q + 1], t = cols[q + m], a = Math.max(1, Math.min(c.a, r.a, t.a) - 1), b = Math.min(ny - 2, Math.max(c.b, r.b, t.b) + 1);   // a cliff can fall between two columns
      for (let k = a; k <= b; k++) {
        const o = q * ny + k, s = grid[o] > 0;
        const quad = (r, u, v) => { if (grid[o + r] > 0 === s) return; const A = index[o], B = index[o - u], C = index[o - u - v], D = index[o - v]; s ? tri.push(A, B, C, A, C, D) : tri.push(A, C, B, A, D, C); };
        if (i < m - 2 || j < m - 2) { quad(1, my, ny); } if (i < m - 1) quad(ny, 1, my); quad(my, ny, 1);
      }
    }
    // where one block steps past another the slope of the numbers can point into the rock, and it draws black: trust the triangles there
    const face = new Float32Array(count * 3);
    for (let i = 0; i < tri.length; i += 3) { const a = tri[i] * 3, b = tri[i + 1] * 3, c = tri[i + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx; for (const q of [a, b, c]) { face[q] += x; face[q + 1] += y; face[q + 2] += z; } }
    for (let i = 0; i < count; i++) { const x = face[i * 3], y = face[i * 3 + 1], z = face[i * 3 + 2], l = Math.hypot(x, y, z); if (l && nor[i * 4] * x + nor[i * 4 + 1] * y + nor[i * 4 + 2] * z < l * 127 * 0.45) { nor[i * 4] = (x / l) * 127; nor[i * 4 + 1] = (y / l) * 127; nor[i * 4 + 2] = (z / l) * 127; nor[i * 4 + 3] = Math.max(nor[i * 4 + 3], 80); } }
    // a crumb with nothing under it would hang in the air: anything small that touches no edge of the tile goes
    const root = new Int32Array(count); for (let i = 0; i < count; i++) root[i] = i; const find = (i) => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i]; } return i; };
    for (let i = 0; i < tri.length; i += 3) { const a = find(tri[i]); root[find(tri[i + 1])] = a; root[find(tri[i + 2])] = a; }
    const many = new Float64Array(count), S = n * cell; for (let i = 0; i < count; i++) many[find(i)] += pos[i * 3] < 0 || pos[i * 3 + 2] < 0 || pos[i * 3] > S || pos[i * 3 + 2] > S || (shut && (pos[i * 3 + 1] + job.y < job.y0 || pos[i * 3 + 1] + job.y > job.y1)) ? 1e6 : 1;
    let keep = 0; for (let i = 0; i < tri.length; i += 3) if (many[find(tri[i])] > 1500) { tri[keep++] = tri[i]; tri[keep++] = tri[i + 1]; tri[keep++] = tri[i + 2]; } tri.length = keep;
    return { pos: new Float32Array(pos), nor: new Int8Array(nor), tri: count < 65536 ? new Uint16Array(tri) : new Uint32Array(tri) };
  }

  // --- what lies and grows on it. Kinds: 0 boulder, 1 block, 2 slab, 3 stone, 4 juniper, 5 sage, 6 blackbrush, 7 grass
  /** Each thing is 8 numbers: x, y, z (from the tile's corner), size, turn, lean across x and z, its own chance. */
  // bare rock, where nothing much lies or grows: the same rule as in land.js (LIGHT_FS), which paints it
  const slickAt = (job, x, z, ka, grad, under) => { let s = ka * step(0.13, 0.30, grad) * (1 - Math.min(1, under * 1.3)); for (const [a, b, r] of job.slicks || []) s = Math.max(s, 1 - step(0.7, 1, Math.hypot(x - a, z - b) / r)); return s; };
  function scatter(job) {
    const c = {}, out = Array.from({ length: 12 }, () => []), S = job.cell * job.n, gap = job.every, cells = Math.round(S / gap), far = { ...job, cell: 0.6 };
    const ground = (x, z) => { column(far, x, z, c); let y = c.h + 3; for (let k = 0; k < 16; k++) { const d = deep(c, y, 0.6); if (d > -0.02) break; y += d * 0.9; } return y; };
    const rough = (x, z) => { column(far, x, z, c); return c; };
    for (let j = 0; j < cells; j++) for (let i = 0; i < cells; i++) {
      const gx = Math.round(job.x / gap) + i, gz = Math.round(job.z / gap) + j, R = (s) => hash(gx, gz, 100 + job.tier * 40 + s), x = (gx + R(0)) * gap, z = (gz + R(1)) * gap; if (x < 0 || z < 0) continue;
      const a = rough(x, z), wall = a.wall, slope = a.slope, up = a.up, h = a.h, ka = a.ka, grad = a.grad; let bare = a.bare; if (wall > 0.35 || job.wet(x, z)) continue;
      // is there a cliff above? then this is where its pieces ended up
      let under = 0; for (let k = 0; k < 6; k++) { const t = k * 1.047 + 0.3; for (const r of [14, 42, 105]) { rough(x + Math.cos(t) * r, z + Math.sin(t) * r); if (c.wall > 0.4 && c.h > h) under = Math.max(under, r < 20 ? 1 : r < 50 ? 0.8 : 0.55); } }
      const slick = slickAt(job, x, z, ka, grad, under), clean = 1 - 0.88 * slick; bare = Math.max(bare, slick); const talus = Math.min(1, under * 0.9 + slope * 0.55) * clean, patch = flat(x * 0.021, z * 0.021, 41) * 0.5 + 0.5, wash = flat(x * 0.006, z * 0.006, 42) * 0.5 + 0.5, pick = R(2);
      // a rock on a slope sits down to its low side, or that side hangs in the air
      const put = (kind, size, sink) => {
        let y = ground(x, z); if (c.forms && c.forms.some((F) => y > F.y + 5)) return; if (kind < 4) { let low = y; const r = size * 0.6; if (job.tier < 2) for (const [p, q] of [[r, 0], [-r, 0], [0, r], [0, -r]]) low = Math.min(low, ground(x + p, z + q)); else low -= Math.min(1, slope) * r; y += Math.max(low - y, -size * 0.7) * 0.85; }
        const lean = kind < 4 ? 0.5 : 0.12; out[kind].push(x - job.x, y - sink * size - job.y, z - job.z, size, R(5) * 6.2832, (R(6) - 0.5) * lean, (R(7) - 0.5) * lean, R(8)); };
      if (job.tier === 0) {                                        // the big things, seen from far off
        const rocks = 0.035 * clean + talus * 0.62; if (pick < rocks) { const t = R(3), size = 0.8 + 5.2 * t ** 5.5 * (0.35 + talus) + t * 0.9; put(R(4) < 0.45 ? 1 : R(4) < 0.75 ? 0 : 2, size, 0.22); }
        else if (pick > 1 - (0.07 + 0.32 * patch * patch) * (1 - wall) * (slope < 0.9 ? 1 : 0.3) * clean) R(4) < 0.10 ? put(9, 1.6 + 1.8 * R(3), 0.03) : put(R(4) < 0.55 ? 4 : 10, 1.6 + 2.9 * R(3) ** 1.5, 0.03);
      } else if (job.tier === 1) {
        const rocks = (0.07 + bare * 0.05) * clean + talus * 0.70; if (pick < rocks) put(R(4) < 0.45 ? 1 : R(4) < 0.6 ? 0 : 2, 0.20 + 0.95 * R(3) ** 2.6, 0.2);
        else if (pick > 1 - (0.30 + 0.55 * wash) * (0.55 + 0.75 * patch) * (1 - bare * 0.75) * (0.55 + 0.45 * up) * (0.25 + 0.75 * clean)) { const t = R(4), s = R(3); t < 0.10 + 0.30 * wash * wash ? put(5, 0.45 + 0.75 * s, 0.03) : t < 0.18 + 0.34 * wash * wash ? put(11, 0.45 + 0.6 * s, 0.03) : t < 0.30 + 0.34 * wash * wash ? put(8, 0.45 + 0.55 * s, 0.03) : put(6, 0.42 + 0.55 * s, 0.03); }   // mostly blackbrush; sage and rabbitbrush where water gathers
      } else {
        const heap = flat(x * 0.16, z * 0.16, 43) * 0.5 + 0.5, stones = (0.10 + 0.34 * heap * heap + bare * 0.05) * (0.2 + 0.8 * clean) + talus * 0.62; if (pick < stones) put(R(4) < 0.5 ? 3 : R(4) < 0.75 ? 1 : 2, 0.05 + 0.32 * R(3) ** 2.8, 0.25);
        else if (pick > 1 - (0.05 + 1.15 * step(0.45, 0.8, flat(x * 0.09, z * 0.09, 44) * 0.5 + 0.5)) * (0.4 + patch) * (1 - bare * 0.8) * (0.15 + 0.85 * clean)) put(7, 0.16 + 0.46 * R(3) ** 1.4, 0.02);   // in drifts, not one every metre
      }
    }
    // kept in 4 by 4 blocks, so the ones by your feet can be drawn finely and the rest of the tile plainly
    return out.map((v) => { const n = v.length / 8, at = (i) => Math.min(3, Math.max(0, (v[i * 8 + 2] / S * 4) | 0)) * 4 + Math.min(3, Math.max(0, (v[i * 8] / S * 4) | 0)), o = Array.from({ length: n }, (_, i) => i).sort((a, b) => at(a) - at(b)), a = new Float32Array(n * 8), ends = new Uint32Array(16); o.forEach((i, k) => { for (let q = 0; q < 8; q++) a[k * 8 + q] = v[i * 8 + q]; ends[at(i)]++; }); return { a, ends }; });
  }
  return { mesh, close, scatter, column, deep, flat, step, REACH, P, SLAB };
})();
if (typeof module !== "undefined") module.exports = ROCK;
if (typeof WorkerGlobalScope !== "undefined" && self instanceof WorkerGlobalScope) {
  self.onmessage = ({ data: job }) => {
    if (job.what === "mesh" || job.what === "close") { const m = ROCK[job.what](job); self.postMessage({ id: job.id, ...m }, [m.pos.buffer, m.nor.buffer, m.tri.buffer]); }
    else { const w = job.marks, s = job.cell * job.n; job.wet = (x, z) => { if (!w) return false; const i = Math.min(15, Math.max(0, ((x - job.x) / s * 16) | 0)), j = Math.min(15, Math.max(0, ((z - job.z) / s * 16) | 0)); return w[j * 16 + i] > 0; }; const things = ROCK.scatter(job); self.postMessage({ id: job.id, things }, things.map((t) => t.a.buffer)); }
  };
}
