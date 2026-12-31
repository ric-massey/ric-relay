"use strict";
/* His skydiving main: a nine-cell sport wing (Ric, 2026-12-31: "Build the nine-cell"). No page and no graphics: editor.js asks for it, land.js draws it. SKYRIG.md says what is measured and what is judged.

   There is no file of it. It is laid out here from the maker's numbers, and goes through each opening with the BASE wing's cloth (person/open_*.bin): every point knows which point of the BASE wing lies at the same share of the way across and back,
   moves as that one does, and is as far off it as the two open wings are apart, more and more as it spreads. So new openings need nothing done here. It does lean on the order tools/wing.py lays its points down in, and checks it: BASE below.

   Metres from between the rings on his harness; Z up, his left +X, the tail +Y, as there. */
const Nine = (() => {
  const CELLS = 9, H = CELLS * 2, AT = [0.075, 0.305, 0.535, 0.765], MOUTH = 0.07, FOOT = [0, 0.08, 0.548], HALF = 0.2245, TRIM = 10 * Math.PI / 180;      // H: half cells. AT: where the lines are sewn on, shares of the chord. TRIM: how far nose-down it hangs, so that a third of the way back it is right over him
  /* From the maker's chart of a 190's line lengths, solved for each pair of ribs from the middle out: metres between one row of lines and the next, and how far behind his risers the front row is sewn. It fits every length to 4 mm.
     The chords are the maker's in the middle and at the ends, and go between as the rows do */
  const LINE = 3.547, RIBS = [1, 3, 5, 7, 9].map((x) => x / 9), CHORD = [2.72, 2.72, 2.685, 2.576, 2.27], BACK = [0.089, 0.091, 0.098, 0.128, 0.170], CELL = 6.76 / CELLS;
  const TOP = [[0, .078], [.012, .100], [.035, .124], [.072, .1455], [.114, .157], [.177, .1635], [.218, .164], [.281, .159], [.403, .1355], [.605, .092], [.694, .073], [.79, .052], [.90, .026], [1, 0]].map(([a, h]) => [a, h * 0.80]);      // the BASE wing's section, thinner: 13% of the chord, judged
  const SLIDER = [0.894, 0.318], KIND = { cloth: 0, line: 1, brake: 2, slider: 8 }, SKIN = 0, UNDER = 1, RIB = 2, END = 3, SKIRT = 4;
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = (a) => Math.hypot(a[0], a[1], a[2]), unit = (a) => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const line = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * i / (n - 1)), along = (x, X, Y) => { let i = 0; while (i < X.length - 2 && x > X[i + 1]) i++; return Y[i] + (Y[i + 1] - Y[i]) * clamp((x - X[i]) / (X[i + 1] - X[i]), 0, 1); };
  // a round curve through the section's points, by how far along it they are
  const [curveA, curveH] = (() => { const d = [0]; for (let i = 1; i < TOP.length; i++) d.push(d[i - 1] + Math.hypot(TOP[i][0] - TOP[i - 1][0], TOP[i][1] - TOP[i - 1][1])); const m = TOP.map((_, i) => { const a = Math.max(0, i - 1), b = Math.min(TOP.length - 1, i + 1); return [0, 1].map((k) => (TOP[b][k] - TOP[a][k]) / (d[b] - d[a])); }), A = [], Y = [];
    for (let j = 0, i = 0; j < 400; j++) { const g = d[d.length - 1] * j / 399; while (i < d.length - 2 && g > d[i + 1]) i++; const h = d[i + 1] - d[i], t = (g - d[i]) / h, q = [0, 1].map((k) => (2 * t ** 3 - 3 * t * t + 1) * TOP[i][k] + (t ** 3 - 2 * t * t + t) * h * m[i][k] + (3 * t * t - 2 * t ** 3) * TOP[i + 1][k] + (t ** 3 - t * t) * h * m[i + 1][k]); A.push(j ? Math.max(A[j - 1], q[0]) : q[0]); Y.push(q[1]); } return [A, Y]; })();
  const top = (a) => { let l = 0, r = curveA.length - 1; while (r - l > 1) { const m = (l + r) >> 1; if (curveA[m] > a) r = m; else l = m; } const w = curveA[r] - curveA[l]; return w > 0 ? curveH[l] + (curveH[r] - curveH[l]) * clamp((a - curveA[l]) / w, 0, 1) : curveH[r]; }, low = (a) => clamp((MOUTH - a) / MOUTH, 0, 1) * TOP[0][1];

  // --- the open wing. s runs across it, 0 (his right) to 18: even ones are the ribs with lines. a: the share of the chord from the nose. h: how high off its flat bottom, in chords
  const pts = (() => { const k = CELL * 0.978, p = []; let g = Math.asin((k / 2 - HALF) / LINE); for (let i = 0; i < 5; i++) { p.push([HALF + LINE * Math.sin(g), LINE * Math.cos(g)]); g += 2 * Math.asin(k / 2 / LINE); } return [...p.map(([x, z]) => [-x, z]).reverse(), ...p]; })();
  const wide = (s) => Math.abs(s - CELLS) / CELLS, chord = (s) => along(wide(s), RIBS, CHORD), behind = (s) => along(wide(s), RIBS, BACK);
  function at(s, a, h) {
    const c = clamp(Math.floor(s / 2), 0, CELLS - 1), t = s / 2 - c, A = pts[c], B = pts[c + 1], d = [B[0] - A[0], B[1] - A[1]], l = Math.hypot(...d), up = 0.06 * (1 - (2 * t - 1) ** 2), ang = (p) => Math.atan2(p[0], p[1] + 0.6), q = ang(A) * (1 - t) + ang(B) * t, C = chord(s), z = h * C - 0.03 * ease((a - 0.78) / 0.22) * clamp(Math.abs(s - CELLS) / 6.5, 0, 1);
    const x = A[0] + d[0] * t - d[1] / l * up + Math.sin(q) * z, n = A[1] + d[1] * t + d[0] / l * up + Math.cos(q) * z, y = behind(s) + (a - AT[0]) * C; return [x, FOOT[1] + y * Math.cos(TRIM) - n * Math.sin(TRIM), FOOT[2] + y * Math.sin(TRIM) + n * Math.cos(TRIM)];
  }
  /** How far the cloth swells between two ribs. */
  const puff = (s, a, under) => { const t = s % 1, f = (4 * t * (1 - t)) ** 0.62, thick = clamp((top(a) - low(a)) / 0.131, 0, 1); return f * CELL / 2 * (under ? 0.115 : 0.215 * (1 + 0.35 * Math.exp(-a / 0.10))) * thick ** 0.55 / chord(s); };
  const upper = (s, a) => at(s, a, top(a) + puff(s, a, false)), lower = (s, a) => { const n = Math.min(s % 2, 2 - s % 2); let tug = 0; for (const q of AT) tug += 0.0055 * Math.exp(-(((a - q) / 0.026) ** 2)); return at(s, a, low(a) - puff(s, a, true) - tug * Math.exp(-((n / 0.16) ** 2))); };
  const SEWN = upper(CELLS, 0.36), TAIL = [at(CELLS, 1, 0)[1], at(0, 1, 0)[1]];

  // --- how tools/wing.py lays the BASE wing's points down: fourteen half cells, each its top and its bottom; fifteen ribs; two skirts; what is kept as it was; and the lines
  const BASE = { up: [0, .006, ...line(.016, .12, 8), ...line(.15, 1, 24)], dn: [.07, .078, ...line(.09, 1, 20)], cols: 11, rib: 20, skirt: [41, 7], knots: [.05, .094, .310, .531, .750, .93] };
  BASE.half = (BASE.up.length + BASE.dn.length) * BASE.cols; BASE.ribs = 14 * BASE.half; BASE.skirts = BASE.ribs + BASE.rib * (6 * 2 + 3 * 13); BASE.kept = BASE.skirts + 2 * BASE.skirt[0] * BASE.skirt[1];
  const RUN = 108, STOPS = 152, STRUNG = 16 * RUN + 2 * STOPS;                  // points in a line with its two branches, in his brake lines on one side, and in all of them
  const place = (v, X) => { let i = 0; while (i < X.length - 2 && v > X[i + 1]) i++; return [i, clamp((v - X[i]) / (X[i + 1] - X[i]), 0, 1)]; };
  /** The four points of the BASE wing's top or bottom round a place on it, and how much of each. x: the share of the way across. */
  function sheet(x, a, under, much, out) {
    const s = clamp(x * 14, 0, 14 - 1e-6), i = Math.floor(s), t = Math.acos(1 - 2 * (s - i)) / Math.PI * 10, c = Math.min(9, Math.floor(t)), f = t - c, rows = under ? BASE.dn : BASE.up, [r, g] = place(a, rows), o = i * BASE.half + (under ? BASE.up.length * BASE.cols : 0);
    for (const [dr, wr] of [[0, 1 - g], [1, g]]) for (const [dc, wc] of [[0, 1 - f], [1, f]]) if (wr * wc * much > 1e-6) out.push(o + (r + dr) * BASE.cols + c + dc, wr * wc * much); return out;
  }
  const skirtRows = (() => { const a = []; for (let k = 0; k < 5; k++) a.push(...line(BASE.knots[k], BASE.knots[k + 1], 9).slice(0, 8)); return [...a, BASE.knots[5]]; })();

  /** The open wing: its points, which cloth each is, and what each goes with on the BASE one. The same for every opening. */
  let made = null; function layout() {
    if (made) return made; const P = [], E = [], C = [], K = [], T = [], goes = []; let n = 0;
    const grid = (rows, cols, f, part, flip) => { const at0 = n; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const [p, s, a, w] = f(r, c); P.push(p); E.push([s / H, a]); C.push([part * 40 / 255, 0, 0]); K.push(KIND.cloth); goes.push(w); n++; } for (let r = 0; r < rows - 1; r++) for (let c = 0; c < cols - 1; c++) { const i = at0 + r * cols + c, q = [i, i + cols, i + cols + 1, i + 1]; for (const t of [[q[0], q[1], q[2]], [q[0], q[2], q[3]]]) T.push(...(flip ? t.reverse() : t)); } return at0; };
    const t = line(0, Math.PI, 9).map((v) => 0.5 - 0.5 * Math.cos(v)), up = [0, .006, ...line(.018, .12, 7), ...line(.16, 1, 18)], dn = [...new Set([MOUTH, ...AT, ...line(.12, 1, 15)])].sort((a, b) => a - b), foot = [], tail = [];
    for (let i = 0; i < H; i++) {
      const s = t.map((v) => clamp(i + v, i + 1e-7, i + 1 - 1e-7)); const u = grid(up.length, 9, (r, c) => [upper(s[c], up[r]), s[c], up[r], sheet(s[c] / H, up[r], false, 1, [])], SKIN, true), d = grid(dn.length, 9, (r, c) => [lower(s[c], dn[r]), s[c], dn[r], sheet(s[c] / H, dn[r], true, 1, [])], UNDER, false);
      if (i % 2 === 0) foot[i] = AT.map((q) => d + dn.indexOf(q) * 9); if (i === H - 1) foot[H] = AT.map((q) => d + dn.indexOf(q) * 9 + 8); tail[i] = u + (up.length - 1) * 9; if (i === H - 1) tail[H] = tail[i] + 8;
    }
    const ra = [...line(0, .12, 5), ...line(.2, 1, 11)]; for (let i = 0; i <= H; i++) { const e = i === 0 || i === H, s = clamp(i, 1e-7, H - 1e-7), k = e ? 6 : 3; grid(ra.length, k, (r, c) => { const a = ra[r], h = c / (k - 1), p = at(s, a, low(a) * (1 - h) + top(a) * h); if (e) p[0] += (i ? 1 : -1) * 0.024 * 4 * h * (1 - h) * clamp((top(a) - low(a)) / 0.08, 0, 1); return [p, i, a, sheet(s / H, a, false, h, sheet(s / H, a, true, 1 - h, []))]; }, e ? END : RIB, i === 0); }
    // the stabilisers: much smaller than a BASE wing's (judged)
    const knots = [.04, ...AT, .93], deep = [.02, .17, .19, .17, .11, .02], sa = []; for (let k = 0; k < 5; k++) sa.push(...line(knots[k], knots[k + 1], 7).slice(0, 6)); sa.push(knots[5]);
    for (const S of [1, -1]) { const s = S > 0 ? H - 1e-7 : 1e-7, o = BASE.skirts + (S > 0 ? 0 : BASE.skirt[0] * 7);
      const b = grid(sa.length, 5, (r, c) => { const a = sa[r], [k, u] = place(a, knots), lobe = 4 * u * (1 - u), d = along(a, knots, deep) * (1 - 0.2 * lobe * (k > 0 && k < 4)), e = c / 4, p = at(s, a, low(a)), run = unit(sub([S * HALF, p[1] * 0.3, FOOT[2]], p)), o0 = unit([S, 0, 0.15]), on = dot(o0, run), out = unit(o0.map((v, i) => v - run[i] * on)), b = 0.05 * lobe * Math.sin(Math.PI * (0.12 + 0.7 * e)) * e ** 0.35 * Math.min(d / 0.12, 1);
        const base = along(a, knots, BASE.knots), [q, g] = place(base, skirtRows), [m, f] = [Math.min(5, Math.floor(e * 6)), e * 6 - Math.min(5, Math.floor(e * 6))], w = []; for (const [i, wi] of [[0, 1 - g], [1, g]]) for (const [j, wj] of [[0, 1 - f], [1, f]]) if (wi * wj > 1e-6) w.push(o + (q + i) * 7 + m + j, wi * wj); return [p.map((v, i) => v + run[i] * d * e + out[i] * b), H * e, a, w]; }, SKIRT, S > 0);
      foot[S > 0 ? H : 0] = AT.map((q) => b + sa.indexOf(q) * 5 + 4); }
    // the lines, in the same pieces as tools/wing.py's: [the points of the wing they end at, which of the BASE wing's lines each goes like, his side]
    const runs = []; for (const S of [-1, 1]) { for (const pair of [0, 1]) for (let k = 0; k < 5; k++) { const rib = S < 0 ? k * 2 : 10 + k * 2; runs.push({ kind: KIND.line, thick: 0.0011, foot: [S * HALF + (k - 2) * 0.0036, pair ? 0.140 : 0.022, 0.548], ends: [foot[rib][pair * 2], foot[rib][pair * 2 + 1]], from: (S < 0 ? 0 : 8 * RUN + STOPS) + (pair * 4 + Math.round(k * 0.75)) * RUN, ring: (S < 0 ? 0 : 2) + pair }); }
      runs.push({ kind: KIND.brake, thick: 0.0010, foot: [S * 0.235, 0.125, 0.400], ends: [0, 2, 4, 6].map((r) => tail[S < 0 ? r : H - r]), from: (S < 0 ? 0 : 8 * RUN + STOPS) + 8 * RUN, ring: -1 }); }
    return (made = { P, E, C, K, T, goes, n, runs });
  }
  /** What share of the way to each of its ends every point along a line is, [foot, end, ...]: tools/wing.py's strings(). */
  const shares = (() => { const seg = (a, b, n) => Array.from({ length: n }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / (n - 1))), knot = [.26, .37, .37], I = (i, n) => Array.from({ length: n }, (_, k) => +(k === i)), add = (f) => Array.from({ length: 5 }, (_, i) => f(i)); const k0 = add((i) => (i ? .13 : .48)), k1 = add((i) => .5 * k0[i] + .25 * (i === 1 || i === 2)), k2 = add((i) => .5 * k0[i] + .25 * (i > 2));
    return { 1: [seg(I(0, 3), knot, 44), seg(knot, I(1, 3), 5), seg(knot, I(2, 3), 5)], 2: [seg(I(0, 5), k0, 44), seg(k0, k1, 6), seg(k0, k2, 6), seg(k1, I(1, 5), 5), seg(k1, I(2, 5), 5), seg(k2, I(3, 5), 5), seg(k2, I(4, 5), 5)] }; })();
  const lastOf = { 1: [48, 53], 2: [60, 65, 70, 75] };                         // which point of a line is sewn to the wing, counting along its pieces

  /* The slider (Ric, 2026-12-31: "The skydiving rig needs the sliders"): a square of nylon with a steel ring near each corner, and all the lines from one link go through one ring. The lines trying to spread push it down, and the wind on it holds it up,
     which is what makes the opening slow. Held up under the cloth until the wing has some air in it, then down the lines as they spread (tools/opening.py: HELD, DOWN), until it sits on the links behind his head. The main and the reserve each have one, drawn by the same code. */
  const SL = [21, 11], HEM = 0.026, EYE = [18, 7], SLID = SL[0] * SL[1] + 4 * EYE[0] * EYE[1], SLID_TRI = (SL[0] - 1) * (SL[1] - 1) * 6 + 4 * EYE[0] * (EYE[1] - 1) * 6;
  const ringAt = (F, M, down) => { const l = len(sub(M, F)), d = Math.min(1, (0.045 + (l - 0.16) * (1 - down)) / l); return { F, d, P: F.map((v, a) => v + (M[a] - v) * d) }; };
  const hold = (rings) => { const hub = [0, 1, 2].map((a) => rings.reduce((v, r) => v + r.P[a] / 4, 0)); for (const r of rings) for (const [a, half] of [[0, SLIDER[0] / 2], [1, SLIDER[1] / 2]]) r.P[a] = clamp(r.P[a], hub[a] - half, hub[a] + half); };      // the lines cannot stretch it
  /** How far a point on a line moves for the line to go through its ring. part: 0 below where it splits in two, 1 and 2 the halves; v: how far up it is; f, a, b: its foot and its two ends. With the slider up at the cloth the ring is above the split, and both halves go through it. */
  const FORK = 0.74; function bend(ring, part, v, f, a, b) {
    const { P, d } = ring, whole = f.map((x, i) => P[i] - x * (1 - d) - (a[i] + b[i]) / 2 * d); if (d <= FORK || !part) return whole.map((x) => x * (v < d ? v / d : (1 - v) / Math.max(1 - d, 1e-3)));
    const t = (d - FORK) / (1 - FORK), own = f.map((x, i) => P[i] - (x * 0.26 + (a[i] + b[i]) * 0.37) * (1 - t) - (part === 1 ? a : b)[i] * t); if (v > d) return own.map((x) => x * (1 - v) / Math.max(1 - d, 1e-3)); const g = clamp((v - FORK) / Math.max(d - FORK, 1e-3), 0, 1); return own.map((x, i) => whole[i] * FORK / d * (1 - g) + x * g);
  }
  /** The halves have only five points each, so the one nearest the ring goes right into it, or the line would cut the corner. */
  const inRing = (ring, part, v) => part > 0 && v > FORK + 1e-4 && v < 1 - 1e-4 && Math.abs(v - clamp(ring.d, 0, FORK + (1 - FORK) * 0.75)) <= (1 - FORK) / 8 + 1e-6;      // never the ends: those are tied to the cloth and to each other
  /** What never changes about it: its color, where on it each point is (land.js cuts the holes and sews the hem from that), and its triangles. */
  function sewn(col, E, tri, at0, color) {
    for (let r = 0; r < SL[0]; r++) for (let k = 0; k < SL[1]; k++) { const i = at0 + r * SL[1] + k; col.set([...color, KIND.slider], i * 4); E.set([Math.round(r / (SL[0] - 1) * 65535), Math.round(k / (SL[1] - 1) * 65535)], i * 2); if (r && k) tri.push(i - SL[1] - 1, i - 1, i, i - SL[1] - 1, i, i - SL[1]); }
    for (let g = 0; g < 4; g++) { const o = at0 + SL[0] * SL[1] + g * EYE[0] * EYE[1]; for (let i = 0; i < EYE[0]; i++) for (let k = 0; k < EYE[1]; k++) { const q = o + i * EYE[1] + k, f = o + (i + 1) % EYE[0] * EYE[1] + k; col.set([190, 189, 186, KIND.slider], q * 4); E.set([32768, 32768], q * 2); if (k) tri.push(q - 1, f - 1, f, q - 1, f, q); } }
  }
  /** Where it hangs: its points into X from at0 on. Down, it is drawn together behind his head, bellied by the wind. */
  function hang(rings, taut, down, X, at0) {
    const [a, b, d, h] = rings.map((x) => x.P), wide_ = Math.abs(d[0] - a[0]), deep = Math.abs(b[1] - a[1]), bx = 0.5 * Math.sqrt(Math.max(0, SLIDER[0] ** 2 - wide_ ** 2)), by = 0.5 * Math.sqrt(Math.max(0, SLIDER[1] ** 2 - deep ** 2)), x = unit([0, 1, 2].map((k) => d[k] + h[k] - a[k] - b[k] + (k ? 0 : 1e-6))), y0 = [0, 1, 2].map((k) => b[k] + h[k] - a[k] - d[k] + (k === 1 ? 1e-6 : 0)), on = dot(y0, x), y = unit(y0.map((v, k) => v - x[k] * on)), z = cross(x, y), spot = (v, w) => [0, 1, 2].map((k) => (a[k] * (1 - w) + b[k] * w) * (1 - v) + (d[k] * (1 - w) + h[k] * w) * v);
    for (let r = 0; r < SL[0]; r++) for (let q = 0; q < SL[1]; q++) {
      const m = r / (SL[0] - 1) * (SLIDER[0] + 2 * HEM) - HEM, l = q / (SL[1] - 1) * (SLIDER[1] + 2 * HEM) - HEM, v = clamp(m / SLIDER[0], 0, 1), w = clamp(l / SLIDER[1], 0, 1), belly = taut * (4 * v * (1 - v) * (bx * 0.55 * (1 - 0.5 * down) + 0.03) + 4 * w * (1 - w) * by * 0.35 * Math.min(1, 6 * v * (1 - v) + 0.25)), folds = 0.016 * down * Math.sin(v * 19 + w * 3) * 4 * w * (1 - w) * Math.min(1, 8 * v * (1 - v)), over = [m - v * SLIDER[0], l - w * SLIDER[1]], c = spot(v, w);
      for (let k = 0; k < 3; k++) X[(at0 + r * SL[1] + q) * 3 + k] = c[k] + x[k] * over[0] + y[k] * over[1] + (k === 2 ? belly * (1 - 0.35 * down) + folds : k === 1 ? belly * 0.7 * down + folds : 0);
    }
    rings.forEach((g, n) => { const o = at0 + SL[0] * SL[1] + n * EYE[0] * EYE[1]; for (let i = 0; i < EYE[0]; i++) for (let k = 0; k < EYE[1]; k++) { const t = i / EYE[0] * 2 * Math.PI, e = k / (EYE[1] - 1) * 2 * Math.PI, R = 0.0178 - 0.0056 * Math.cos(e), up = 0.0036 * Math.sin(e); for (let q = 0; q < 3; q++) X[(o + i * EYE[1] + k) * 3 + q] = g.P[q] + (x[q] * Math.cos(t) + y[q] * Math.sin(t)) * R + z[q] * up; } });
  }
  /** The reserve: one of the BASE wing's openings with a slider put on it, and its lines taken through the rings. c is what Person.canopy gives, with nothing sewn on yet. */
  async function reserve(c, tight, rest = null) {
    const n0 = c.n, n = n0 + SLID, S = c.stages, u = c.span / 32767, p = new Int16Array(S * n * 4), m = new Int8Array(S * n * 4), col = new Uint8Array(n * 4), E = new Uint16Array(n * 2), more = [], X = new Float64Array(SLID * 3), N = new Float64Array(SLID * 3), strung = n0 - STRUNG; if (c.c[strung * 4 + 3] !== 1 || c.c[(strung - 1) * 4 + 3] === 1 || c.c[(n0 - 1) * 4 + 3] !== 2) throw new Error("The BASE wing's lines are not where nine.js expects them: tools/wing.py has changed.");
    col.set(c.c); E.set(c.e); sewn(col, E, more, n0, [146, 143, 136]); const line_ = (q, k) => strung + (q >> 1) * (8 * RUN + STOPS) + ((q & 1) * 4 + k) * RUN, share = shares[1].flatMap((part, half) => part.map((w) => [half, 1 - w[0]]));
    for (let s = 0; s < S; s++) {
      const from = s * n0 * 4, to = s * n * 4; p.set(c.p.subarray(from, from + n0 * 4), to); m.set(c.m.subarray(from, from + n0 * 4), to); const at_ = (i) => [0, 1, 2].map((k) => c.p[from + i * 4 + k] * u), mean = (Q) => [0, 1, 2].map((k) => Q.reduce((v, q) => v + q[k] / Q.length, 0));
      const time = c.at[s], taut = ease((time - tight + 0.05) / 0.15), down = ease((time - tight - 0.45) / 1.05), ends = [0, 1, 2, 3].map((q) => [0, 1, 2, 3].map((k) => { const b = line_(q, k); return [at_(b), at_(b + 96), at_(b + 106)]; })), rings = ends.map((e) => ringAt(mean(e.map((v) => v[0])), mean(e.flatMap((v) => [v[1], v[2]])), down)); hold(rings);
      if (taut > 0) ends.forEach((e, q) => e.forEach(([f, a, b], k) => { share.forEach(([half, v], j) => { const m = bend(rings[q], half, v, f, a, b), stuck = inRing(rings[q], half, v); for (const one of [0, 1]) for (let i = 0; i < 3; i++) { const o = to + (line_(q, k) + j * 2 + one) * 4 + i; p[o] += Math.round((stuck ? rings[q].P[i] - p[o] * u : m[i]) * taut / u); } }); }));
      hang(rings, taut, down, X, 0); N.fill(0); for (let i = 0; i < more.length; i += 3) { const [A, B, D] = [0, 1, 2].map((k) => (more[i + k] - n0) * 3), f = cross([0, 1, 2].map((k) => X[B + k] - X[A + k]), [0, 1, 2].map((k) => X[D + k] - X[A + k])); for (const v of [A, B, D]) for (let k = 0; k < 3; k++) N[v + k] += f[k]; }
      for (let i = 0; i < SLID; i++) { const l = Math.hypot(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]) || 1; for (let k = 0; k < 3; k++) { p[to + (n0 + i) * 4 + k] = Math.round(X[i * 3 + k] / u); m[to + (n0 + i) * 4 + k] = Math.round(N[i * 3 + k] / l * 127); } }
      if (rest && s % 8 === 7) await rest();
    }
    const tri = new c.tri.constructor(c.tri.length + more.length); tri.set(c.tri); tri.set(more, c.tri.length); return { ...c, way: "reserve_" + c.way, n, p, m, c: col, e: E, tri };
  }

  /** One opening of it, made from the same opening of the BASE wing (what Person.canopy gives). tight: when the lines come tight. rest: a breath between stages. Throws if that file is laid out some other way. */
  async function build(c, tight, rest = null) {
    const L = layout(), n0 = c.n, S = c.stages, span = c.span, keep = n0 - BASE.kept - STRUNG, strung = n0 - STRUNG, u = span / 32767;
    const e = (i) => [c.e[i * 2] / 65535 * 14, c.e[i * 2 + 1] / 65535], kind = (i) => c.c[i * 4 + 3], near = (a, b) => Math.abs(a - b) < 0.002; for (const [i, s, a] of [[0, 0, 0], [BASE.half - 1, 1, 1], [13 * BASE.half + 10, 14, 0], [BASE.ribs, 0, 0], [BASE.skirts, 0, .05], [BASE.kept - 1, 14, .93]]) if (!near(e(i)[0], s) || !near(e(i)[1], a) || kind(i) !== 0) throw new Error("The BASE wing is not laid out as nine.js expects: tools/wing.py has changed.");
    if (keep < 0 || kind(BASE.kept) === 0 || kind(strung) !== 1 || kind(strung - 1) === 1 || kind(n0 - 1) !== 2) throw new Error("The BASE wing's lines are not where nine.js expects them: tools/wing.py has changed.");
    const lines = L.runs.reduce((a, r) => a + (r.kind === 1 ? RUN : STOPS), 0), nSl = SLID, cloth = L.n, n = cloth + keep + lines + nSl, p = new Int16Array(S * n * 4), m = new Int8Array(S * n * 4), col = new Uint8Array(n * 4), E = new Uint16Array(n * 2), tri = [...L.T];
    // what never changes: which part, which color, where on the wing
    for (let i = 0; i < cloth; i++) { col.set([Math.round(L.C[i][0] * 255), 0, 0, 0], i * 4); E.set(L.E[i].map((v) => Math.round(clamp(v, 0, 1) * 65535)), i * 2); }
    for (let i = 0; i < keep; i++) { for (let k = 0; k < 4; k++) col[(cloth + i) * 4 + k] = c.c[(BASE.kept + i) * 4 + k]; } for (let i = 0; i < c.tri.length; i += 3) { const t = [c.tri[i], c.tri[i + 1], c.tri[i + 2]]; if (t.every((v) => v >= BASE.kept && v < strung)) tri.push(...t.map((v) => v - BASE.kept + cloth)); }
    { let o = cloth + keep; for (const r of L.runs) for (const part of shares[r.kind]) { const b = r.kind === 1 ? [.56, .55, .53] : [.6, .55, .41]; part.forEach((_, i) => { for (const one of [0, 1]) { const q = o + i * 2 + one; col.set([...b.map((v) => Math.round(v * 255)), r.kind], q * 4); E.set([one * 65535, Math.round(r.thick / 0.01 * 65535)], q * 2); } if (i) { const q = o + i * 2 - 2; tri.push(q, q + 1, q + 3, q, q + 3, q + 2); } }); o += part.length * 2; } }
    const sl0 = n - nSl; sewn(col, E, tri, sl0, [70, 86, 106]);
    // the two wings, open: how far each point is from the one it goes with
    const old = (s, i) => { const o = (s * n0 + i) * 4; return [c.p[o] * u, c.p[o + 1] * u, c.p[o + 2] * u]; }, mean = (s, from, count, step = 1) => { const q = [0, 0, 0]; for (let i = 0; i < count; i++) { const v = old(s, from + i * step); for (let k = 0; k < 3; k++) q[k] += v[k] / count; } return q; };
    const start = new Int32Array(cloth + 1), who = [], much = []; L.goes.forEach((g, i) => { for (let k = 0; k < g.length; k += 2) { who.push(g[k]); much.push(g[k + 1]); } start[i + 1] = who.length; });
    const X = new Float64Array(n * 3), with_ = (s) => { const b = s * n0 * 4; for (let i = 0; i < cloth; i++) { let x = 0, y = 0, z = 0; for (let k = start[i]; k < start[i + 1]; k++) { const o = b + who[k] * 4, w = much[k] * u; x += c.p[o] * w; y += c.p[o + 1] * w; z += c.p[o + 2] * w; } X[i * 3] = x; X[i * 3 + 1] = y; X[i * 3 + 2] = z; } };
    // which way the wing faces and how far it is spread, from its two end ribs, its nose and its tail
    const lay = (s) => { const r = mean(s, BASE.ribs, 6 * BASE.rib), l = mean(s, BASE.skirts - 6 * BASE.rib, 6 * BASE.rib), nose = [0, 0, 0], tail = [0, 0, 0]; for (let i = 0; i < 14; i++) { const a = mean(s, i * BASE.half, 11), b = mean(s, i * BASE.half + (BASE.up.length - 1) * 11, 11); for (let k = 0; k < 3; k++) { nose[k] += a[k] / 14; tail[k] += b[k] / 14; } } const across = sub(l, r), x = unit(across), back = sub(tail, nose), on = dot(back, x), y = unit(back.map((v, i) => v - x[i] * on)), mid = nose.map((v, i) => (v + tail[i] + l[i] + r[i]) / 4); return { wide: len(across), x, y, z: cross(x, y), mid }; };
    const open = lay(S - 1); with_(S - 1); const off = new Float64Array(cloth * 3), inOpen = (d) => [dot(d, open.x), dot(d, open.y), dot(d, open.z)], far = len(sub(open.mid, FOOT)), more = LINE - 3.15, lift = unit(sub(open.mid, FOOT)).map((v) => v * more); for (let i = 0; i < cloth; i++) off.set(inOpen(L.P[i].map((v, k) => v - X[i * 3 + k] - lift[k])), i * 3);
    const N = new Float64Array(n * 3), T = Uint16Array.from(tri), clothTri = L.T.length, slTri = SLID_TRI;
    for (let s = 0; s < S; s++) {
      with_(s); const f = lay(s), k = Math.min(1, f.wide / open.wide), away = sub(f.mid, FOOT), g = Math.min(1, len(away) / far) * more, up = unit(away);
      for (let i = 0; i < cloth * 3; i += 3) for (let a = 0; a < 3; a++) X[i + a] = s === S - 1 ? L.P[i / 3][a] : X[i + a] + (off[i] * f.x[a] + off[i + 1] * f.y[a] + off[i + 2] * f.z[a]) * k + up[a] * g;
      for (let i = 0; i < keep; i++) X.set(old(s, BASE.kept + i), (cloth + i) * 3);
      const time = c.at[s], taut = ease((time - tight + 0.05) / 0.15), down = ease((time - tight - 0.45) / 1.05), rings = [0, 1, 2, 3].map((q) => { const of = L.runs.filter((r) => r.ring === q); return ringAt([0, 1, 2].map((a) => of.reduce((v, r) => v + r.foot[a] / 5, 0)), [0, 1, 2].map((a) => of.reduce((v, r) => v + (X[r.ends[0] * 3 + a] + X[r.ends[1] * 3 + a]) / 10, 0)), down); }); hold(rings);
      let o = cloth + keep; for (const r of L.runs) {
        const old_ = r.kind === 1 ? RUN : STOPS, b0 = strung + r.from, ends = [r.foot, ...r.ends.map((q) => [X[q * 3], X[q * 3 + 1], X[q * 3 + 2]])], was = [old(s, b0), ...lastOf[r.kind].map((q) => old(s, b0 + q * 2))], D = ends.map((q, i) => sub(q, was[i])), ring = r.ring < 0 ? null : rings[r.ring]; let j = 0;
        for (const [half, part] of shares[r.kind].entries()) { const from = o; for (const share of part) { const q = old(s, b0 + j * 2); for (let a = 0; a < 3; a++) for (let w = 0; w < share.length; w++) q[a] += share[w] * D[w][a];
          if (ring && taut > 0) { const v = 1 - share[0], m = bend(ring, half, v, ...ends), stuck = inRing(ring, half, v); for (let a = 0; a < 3; a++) q[a] += stuck ? (ring.P[a] - q[a]) * taut : m[a] * taut; }      // through its ring
          X.set(q, o * 3); X.set(q, o * 3 + 3); o += 2; j++; }
          for (let i = 0; i < part.length; i++) { const a = from + Math.max(0, i - 1) * 2, b = from + Math.min(part.length - 1, i + 1) * 2, d = unit([X[b * 3] - X[a * 3], X[b * 3 + 1] - X[a * 3 + 1], X[b * 3 + 2] - X[a * 3 + 2] + 1e-9]); N.set(d, (from + i * 2) * 3); N.set(d, (from + i * 2 + 1) * 3); } }
        if (j * 2 !== old_) throw new Error("A line came out the wrong length.");
      }
      hang(rings, taut, down, X, sl0);
      // which way each point faces
      const faces = (from, to, a, b) => { N.fill(0, a * 3, b * 3); for (let i = from; i < to; i += 3) { const A = T[i] * 3, B = T[i + 1] * 3, D = T[i + 2] * 3, ax = X[B] - X[A], ay = X[B + 1] - X[A + 1], az = X[B + 2] - X[A + 2], bx = X[D] - X[A], by = X[D + 1] - X[A + 1], bz = X[D + 2] - X[A + 2], x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; for (const v of [A, B, D]) { N[v] += x; N[v + 1] += y; N[v + 2] += z; } } for (let i = a * 3; i < b * 3; i += 3) { const l = Math.hypot(N[i], N[i + 1], N[i + 2]) || 1; N[i] /= l; N[i + 1] /= l; N[i + 2] /= l; } };
      faces(0, clothTri, 0, cloth); faces(T.length - slTri, T.length, sl0, n);
      const to = s * n * 4, bn = (s * n0 + BASE.kept) * 4; for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) { p[to + i * 4 + a] = Math.round(clamp(X[i * 3 + a] / span, -1, 1) * 32767); m[to + i * 4 + a] = i >= cloth && i < cloth + keep ? c.m[bn + (i - cloth) * 4 + a] : Math.round(N[i * 3 + a] * 127); }
      if (rest && s % 4 === 3) await rest();
    }
    return { way: "nine_" + c.way, n, stages: S, p, m, c: col, e: E, tri: T, at: c.at, span, plan: [H, CHORD[0], CELL / 2, LINE / 3.15], sewn: SEWN, tail: TAIL };
  }
  return { build, reserve, layout, at, upper, lower, chord, SEWN, TAIL, LINE, CHORD, AT, CELL, H, TRIM, FOOT, BASE, SLIDER, pts };
})();
if (typeof module === "object") module.exports = Nine;
