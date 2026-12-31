"use strict";
/* The cloth of his canopies (Ric, 2026-12-31: "Replace the artificial folding and excessive procedural wrinkles with a lightweight XPBD cloth simulation"). No page and no graphics: land.js steps it once a frame for each canopy in the air and draws the
   detailed wing moved by it. It changes nothing about how the canopy flies: it reads what body.js, air.js, faults.js and cutaway.js say of it, and nothing reads it back.

   A coarse wing of points, top and bottom skin, two to a half cell and eleven along: 638 for the BASE wing, 814 for the nine-cell. Each point is after two things:
     - SHAPE, where the flight says the wing is: the opening as Blender's cloth had it, then the toggles, a fold, a stall, two canopies side by side, a brake line over the front. Smooth, with no wrinkles in it
     - the cloth: skins and ribs that hardly stretch and buckle freely, lines that only pull, air pressure in each cell by itself, the wind on cloth that has none, and itself and the other canopy, which it can't go through
   Full of air it is held tight to the shape and lies still (Ric: "dont real canopies have no wind ripples?"). The less air a cell has in it, the looser it is held, until it is loose nylon on the end of some string.

   XPBD (Macklin, Müller and Chentanez, 2016): a constraint C with compliance a moves its points by its own share of dL = (-C - a~ L) / (sum w + a~), a~ = a / h^2; with one pass a step and small steps instead of many passes (Macklin and others, "Small Steps in
   Physics Simulation", 2019), so L starts at nothing each time and falls out. Weights, compliances and rates here are judged by eye, not measured on cloth.

   Metres from between the rings on his harness, Z up, his left +X, the tail +Y: the wing's own frame, as in the canopy files. */
const Sail = (() => {
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v), mix = (a, b, t) => a + (b - a) * t, st = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }, sign = Math.sign, { sin, cos, exp, hypot, abs, min, max, atan2, sqrt, PI } = Math;
  const RING = [0, 0.08, 0.5], PLAN = [14, 3.338, 0.4767, 1], MOUTH = 0.07, AT = { 14: [0.094, 0.310, 0.531, 0.750], 18: [0.075, 0.305, 0.535, 0.765] }, ENDS = { 14: [0.02, 1, 2, 4], 18: [0, 2, 4, 6] };      // where the lines and the brake lines are sewn on: tools/wing.py and nine.js
  const STEPS = 4, V = 11, TETHER = 0.5;                                      // steps a frame, points along, and how far empty cloth may get from the shape, metres

  /** The coarse wing of one opening (Links.fit's), from the detailed one's own points. */
  function of(c) {
    if (c.sail) return c.sail; const H = (c.plan || PLAN)[0], U = H * 2 + 1, N = U * V * 2, at = AT[H], up = [0, at[0], 0.2, at[1], 0.42, at[2], 0.64, at[3], 0.85, 0.93, 1], low = up.map((a, j) => (j ? a : MOUTH)), n = c.n, part = (i) => (c.c[i * 4 + 3] === 0 ? Math.round(c.c[i * 4] / 255 * 6.375) : -1), S = c.stages, u = c.span / 32767;
    // which of the detailed points stands for each of these: the nearest on the same skin
    const who = new Int32Array(N).fill(-1), far = new Float32Array(N).fill(9); for (let i = 0; i < n; i++) { const k = part(i); if (k !== 0 && k !== 1) continue; const s = c.e[i * 2] / 65535 * H, a = c.e[i * 2 + 1] / 65535, x = Math.round(s * 2), rows = k ? low : up; for (let q = max(0, x - 1); q <= min(U - 1, x + 1); q++) for (let j = 0; j < V; j++) { const d = abs(s - q / 2) * 0.5 + abs(a - rows[j]); const o = (k * V + j) * U + q; if (d < far[o]) { far[o] = d; who[o] = i; } } }
    if (far.some((d) => d > 0.06)) throw new Error("sail.js can't find its way about " + c.way + ".");
    const raw = new Float32Array(S * N * 3); for (let s = 0; s < S; s++) for (let i = 0; i < N; i++) for (let k = 0; k < 3; k++) raw[(s * N + i) * 3 + k] = c.p[(s * n + who[i]) * 4 + k] * u;
    const rest = raw.slice((S - 1) * N * 3), id = (l, j, i) => (l * V + j) * U + i, d0 = (a, b) => hypot(rest[a * 3] - rest[b * 3], rest[a * 3 + 1] - rest[b * 3 + 1], rest[a * 3 + 2] - rest[b * 3 + 2]);
    // what holds it together. slack: how much a constraint minds being pushed together, against pulled apart. kind: 0 across, 1 along, 2 the rest
    const A = [], B = [], L = [], soft = [], slack = [], tell = [], tie = (a, b, w, s, t, l = d0(a, b)) => { A.push(a); B.push(b); L.push(l); soft.push(w); slack.push(s); tell.push(t); };
    for (let l = 0; l < 2; l++) for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = id(l, j, i); if (i + 1 < U) tie(a, id(l, j, i + 1), 2e-7, 0.012, 0); if (j + 1 < V) tie(a, id(l, j + 1, i), 1e-7, 0.012, 1); if (i + 1 < U && j + 1 < V) { tie(a, id(l, j + 1, i + 1), 3e-6, 0.004, 2); tie(id(l, j + 1, i), id(l, j, i + 1), 3e-6, 0.004, 2); } }
    for (let i = 0; i < U; i++) { tie(id(0, V - 1, i), id(1, V - 1, i), 0, 1, 2); if (i % 2 === 0) for (let j = 0; j < V - 1; j++) { tie(id(0, j, i), id(1, j, i), 2e-7, 0.006, 2); tie(id(0, j, i), id(1, j + 1, i), 6e-7, 0.004, 2); tie(id(1, j, i), id(0, j + 1, i), 6e-7, 0.004, 2); } }      // the tail is sewn shut; the ribs
    for (let l = 0; l < 2; l++) for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const a = id(l, j, i); for (const [b, on] of [[id(l, j, i + 2), i + 2 < U], [id(l, j + 2, i), j + 2 < V]]) if (on) { A.push(a); B.push(b); L.push(d0(a, b) * 0.80); soft.push(4e-5); slack.push(2); tell.push(2); } }      // it bends as it likes in long folds, but not back on itself at every point: slack 2 is a thing that only pushes
    const lines = [], K = c.strings || []; for (const r of [...Array(H / 2 + 1).keys()].map((k) => k * 2)) at.forEach((a, q) => { const p = id(1, 1 + q * 2, r * 2), side = r < H / 2 ? -1 : 1, f = [side * 0.232, q > 1 ? 0.151 : 0.021, 0.53]; lines.push({ p, f, l: hypot(...f.map((v, k) => rest[p * 3 + k] - v)) }); });
    // the vertices' own places on it, for the shader: twice [across, along, which skin, how much]
    const sim = new Float32Array(n * 8), col = (s) => clamp(s * 2, 0, U - 1), row = (a, rows) => { let j = 0; while (j < V - 2 && a > rows[j + 1]) j++; return clamp(j + (a - rows[j]) / (rows[j + 1] - rows[j]), 0, V - 1); }, last = (S - 1) * n * 4, pos = (i, k) => c.p[last + i * 4 + k] * u;
    const near = (l, x, y, k) => { const i = min(U - 2, Math.floor(x)), j = min(V - 2, Math.floor(y)), f = x - i, g = y - j; return (rest[id(l, j, i) * 3 + k] * (1 - f) + rest[id(l, j, i + 1) * 3 + k] * f) * (1 - g) + (rest[id(l, j + 1, i) * 3 + k] * (1 - f) + rest[id(l, j + 1, i + 1) * 3 + k] * f) * g; };
    for (let i = 0; i < n; i++) {
      const k = part(i), o = i * 8, s = c.e[i * 2] / 65535 * H, a = c.e[i * 2 + 1] / 65535, x = col(s), kind = c.c[i * 4 + 3];
      if (k === 0) sim.set([x, row(a, up), 0, 1], o); else if (k === 4) sim.set([pos(i, 0) > 0 ? U - 1 : 0, row(a, low), 1, 1], o); /* what a skirt keeps there is how far down it a point is, and not how far across the wing */ else if (k === 1) sim.set([x, row(a, low), 1, 1], o);
      else if (k > 1) { const p = row(a, up), q = row(a, low), dU = hypot(...[0, 1, 2].map((e) => pos(i, e) - near(0, x, p, e))), dL = hypot(...[0, 1, 2].map((e) => pos(i, e) - near(1, x, q, e))), h = dU + dL > 1e-6 ? dL / (dU + dL) : 0; sim.set([x, p, 0, h, x, q, 1, 1 - h], o); }
      else if (kind === 6) sim.set([U / 2 - 0.5, row(0.36, up), 0, 1 - clamp((pos(i, 1) - 0.1) / 3.49, 0, 1)], o);
    }
    // lines: how much of each point goes with the ends it has, and which one it is of those on its side
    const count = [0, 0]; K.forEach((l) => {
      const ribs = H / 2 + 1, mine = K.filter((k) => k.kind === 1 && k.side === l.side && k.back === l.back), k = mine.indexOf(l), nth = count[l.side]++; let r = (l.side === 0 ? ribs - mine.length + k : k) * 2;      // his right's go from the end in, his left's from the middle out (tools/wing.py)
      if (l.kind === 1 && H === 18) r = l.side === 0 ? 10 + k * 2 : k * 2; if (l.kind === 1 && H === 14) r = l.side === 0 ? 8 + k * 2 : k * 2; const e = l.kind === 1 ? [[r, at[l.back * 2]], [r, at[l.back * 2 + 1]]] : ENDS[H].map((s) => [l.side ? s : H - s, 1]); const pts = [...Array(l.share.length - 44 > 0 ? l.share.length : 0).keys()];
      for (const j of pts) { const F = j < 96 ? 0 : 1, v = F ? l.at + (44 + j - 96) * 2 : l.fine + j * 2, w = l.share[j]; let q; if (l.kind === 1) q = [col(e[0][0]), row(e[0][1], low), nth, w[1], col(e[1][0]), row(e[1][1], low), nth, w[2]]; else { const g = w[1] + w[2], h = w[3] + w[4]; q = [col(g ? (e[0][0] * w[1] + e[1][0] * w[2]) / g : e[0][0]), V - 1, nth, g, col(h ? (e[2][0] * w[3] + e[3][0] * w[4]) / h : e[2][0]), V - 1, nth, h]; } sim.set(q, v * 8); sim.set(q, v * 8 + 8); }
    });
    const tris = []; for (let l = 0; l < 2; l++) for (let j = 0; j < V - 1; j++) for (let i = 0; i < U - 1; i++) { const a = id(l, j, i), b = id(l, j + 1, i); tris.push(a, b, b + 1, a, b + 1, a + 1); }
    // for speed, each of these in a plain row of numbers
    const w = { way: c.way, H, U, N, S, plan: c.plan || PLAN, tail: c.tail || [2.315, 2.315], at: c.at, up, low, raw, rest, A: Int32Array.from(A), B: Int32Array.from(B), L: Float32Array.from(L), soft: Float32Array.from(soft), slack: Float32Array.from(slack), tell: Uint8Array.from(tell), lines, tris: Int32Array.from(tris), sim, id, area: (rest[id(0, 5, U - 1) * 3] - rest[id(0, 5, 0) * 3]) };
    const deg = [new Float32Array(N), new Float32Array(N)]; for (let q = 0; q < A.length; q++) if (tell[q] < 2) { deg[tell[q]][A[q]]++; deg[tell[q]][B[q]]++; } w.deg = deg; return (c.sail = w);
  }

  /* SHAPE. g is what land.js draws a canopy from (show(), flown): fly [left toggle, right toggle, how open, metres a second], stall [his left, his right let go; then how empty], fold [left, right, front, how rough], press, shy, risers, fault [code, how much, side, radians].
     These were sums in land.js's vertex shader until 2026-12-31. The lines and the pilot chute's line go by the same ones now, because they are drawn from what the cloth does. Without the ripples that were in them: the cloth makes its own */
  const bite = (k) => clamp((k - 0.08) / 0.92, 0, 1);                         // the first few centimetres only take up the slack, as in air.js
  const letGo = (g, x) => { const k = st(-0.8, 0.8, x), o = g.fly[2]; return [mix(g.stall[1], g.stall[0], k) * o, mix(g.stall[3], g.stall[2], k) * o]; };
  // A brake line holds only the outer half of the tail on its own side (Ric, 2026-12-30: "when they pull a side it doesnt pull the entire thing"): that is all a pull bends, and the middle comes down a little between the two when both are pulled
  const pulled = (g, x) => { const l = bite(g.fly[0]), r = bite(g.fly[1]); return max(x > 0 ? l * st(0.3, 1.5, x) : r * st(0.3, 1.5, -x), min(l, r) * 0.5) * g.fly[2]; };
  const turn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  /** One point of the cloth: p as the opening has it, e where it is on the open wing, a how far back on it. Changes p. */
  function shape(p, e, a01, g, t, plan) {
    const [HC, CH, HW, LONG] = plan; let q = (void HC, void HW, p), code = g.fault[0], much = g.fault[1], side = g.fault[2], w_ = g.fault[3];
    { const s = clamp((a01 - 0.566) / 0.434, 0, 1); if (s > 0) { const a = pulled(g, p[0]) * 0.68 + letGo(g, p[0])[0] * 0.55, l = hypot(p[0], p[2]) || 1, d = a * s * s * 0.5 * 0.434 * CH; q[0] -= p[0] / l * d; q[1] -= a * a * s * s * s * 0.24; q[2] -= p[2] / l * d; } }      // the back of the wing curls down toward him, more the nearer its edge
    let x = q[0], y = q[1] - RING[1], z = q[2] - RING[2]; const o = g.fly[2];
    { const E = 0.014 * sin(t * 1.7) + 0.008 * sin(t * 4.3), s = 0.020 * sin(t * 1.1 + 2), k = clamp(z / 3.2, 0, 1); x = x * (1 + E * o) + z * s * o; z *= 1 - E * 0.6 * o; const f = q[0] > 0 ? g.risers[0] : g.risers[1], nose = 1 - st(-0.6, 0.85, q[1]); z -= 0.10 * f * nose * k; y -= 0.06 * f * nose * k; }      // it gives a little; and a front-riser pull: an estimated 10 cm, not a line-trim specification
    let r = hypot(x, z), a = atan2(x, z);
    { const f0 = a > 0 ? g.fold[0] : g.fold[1], n = g.fold[2]; if (f0 + n > 0.001) { const up = clamp(r / (3.7 * LONG), 0, 1.1), w = st(0.10, 0.70, abs(a)), f = f0 * w, nose = st(0.9, -0.6, q[1]) , back = 1 - st(-0.6, 0.9, q[1]); void nose; a *= 1 - 0.42 * f; r *= 1 - 0.40 * f * w - 0.16 * n * (1 - 0.4 * w); y += up * (0.75 * f * w + n * (0.35 + 0.85 * back)); r -= n * back * 1.05 * up; } }      // folded by rough air: that half comes in and down, slack; the front rolls down and under
    { const s = sign(g.press[1]), w = abs(g.press[1]); if (w >= 0.002) { const b = -a * s, from = g.press[0] - 0.30, d = b - from; if (d > 0) { const to = from + 0.30 * (1 - exp(-d / 0.30)), up = clamp(r / (3.4 * LONG), 0, 1.15); r += w * 0.9 * (b - to) * up * up; a = -s * mix(b, to, w); } } }      // side by side with another (cutaway.js, pair, pressed: the same sum). The end that meets it stands up against the plane half way between
    { const [k0, b] = letGo(g, r * sin(a)); if (k0 + b >= 0.002) {      // stalled (air.js, STALL). First its back is pulled under and its ends drop behind; then the air goes: the middle gathers from front to back while the ends stay long, which is the bow tie, and the ends come in
      const up = clamp(r / (3.6 * LONG), 0, 1.08), w = clamp(abs(a) / 0.95, 0, 1); y = mix(y, (0.50 + 0.12 * sin(t * 1.9)) * up, b * (0.66 - 0.56 * w * w)); y += up * (k0 * (0.10 + 0.42 * w * w) + b * 0.62 * w * w); a *= 1 - (0.07 * k0 * w + 0.27 * b * w) * st(0.2, 0.8, up); const in0 = 3.35 * LONG; if (r > in0) r = in0 + (r - in0) * (1 - 0.38 * b); r *= 1 - up * (0.03 * k0 + b * (0.05 + 0.10 * w * w)); } }
    if (code > 2.5 && code < 3.5) { const k = min(abs(w_) / 9, 1), up = clamp((r - 1) / 2.5, 0, 1); a *= 1 - 0.13 * k * up; a += 0.05 * k * up * sin(t * 2.6 + w_); y += 0.12 * k * up * sin(t * 3.1 + a * 2); }      // twisted: the lines hold its ends in, and it rocks and hunts about over him
    if (much > 0 && code > 3.5) { const up = clamp(r / (3.5 * LONG), 0, 1.1);
      if (code < 4.5) { const a0 = side * 0.40, d = (a - a0) * side, tie = exp(-d * d / 0.018), lobe = st(0.02, 0.25, d), high = st(0.15, 1, up); r *= 1 - much * (0.34 * tie * high + 0.13 * lobe * up); a -= side * much * 0.16 * lobe; y = mix(y, 0.45 * up, much * tie * 0.72 * high) + much * lobe * up * 0.45; }      // a brake line over the front: it ties the wing in at one place, and the part outside it hangs off as a smaller lobe
      else if (code < 5.5) { const in_ = st(0.16, 0.34, a * side) * (1 - st(0.66, 0.90, a * side)), back = st(-0.4, 2.1, y); r *= 1 - much * in_ * up * (0.07 + 0.17 * back); a = mix(a, side * 0.50, 0.24 * much * in_ * up * (0.4 + 0.6 * back)); }      // a knot in some of one side's lines: what they hold is pulled down in a dent, worst at the tail
      else if (code < 6.5) { const late = st(-0.12, 0.45, a * side), first = st(-0.12, 0.45, -a * side); a *= 1 - much * 0.42 * late * up; r *= 1 - much * 0.17 * late * up * up; y += much * (0.42 * late - 0.34 * first) * up; } }      // opening off heading: one side has its air first and flies ahead, and the other is still a bunch of cloth behind it. The side is the late one
    p[0] = r * sin(a); p[1] = RING[1] + y; p[2] = RING[2] + r * cos(a);
    if (g.shy[4] > 0) {      // tangled with the main, a reserve keeps under it (cutaway.js, under: the same sum)
      const v = turn(g.shy, p), X = v[0], Y = v[1] - RING[1], Z = v[2] - RING[2], R = hypot(X, Z), A_ = atan2(X, Z), s = A_ * g.shy[5], w = g.shy[4] * (1 - st(0.98, 1.25, abs(A_))) * st(-1.15, -0.80, Y) * (1 - st(2.35, 2.75, Y)); if (w > 0) { const dent = st(0.16, 0.34, s) * (1 - st(0.66, 0.90, s)) * (0.07 + 0.17 * st(-0.4, 2.1, Y)) * 0.9, from = (3.54 + 0.176 * Y) * (1 - dent) - 0.14 - 0.55; if (R > from) { const k = mix(R, from + 0.55 * (1 - exp(-(R - from) / 0.55)), w) / R, b = turn([-g.shy[0], -g.shy[1], -g.shy[2], g.shy[3]], [X * k, v[1], RING[2] + Z * k]); p[0] = b[0]; p[1] = b[1]; p[2] = b[2]; } } }
    void e; return p;
  }

  /** One canopy in the air, or falling. */
  function make(w) {
    const { U, N, H } = w, me = { w, X: new Float32Array(N * 3), P: new Float32Array(N * 3), Vel: new Float32Array(N * 3), G: new Float32Array(N * 3), G0: new Float32Array(N * 3), R: new Float32Array(N * 3), full: new Float32Array(H).fill(0), loose: new Float32Array(N), nS: new Float32Array(N * 3), nR: new Float32Array(N * 3), push: new Float32Array(N * 3), tight: [new Float32Array(N), new Float32Array(N)], pic: new Float32Array(U * V * 2 * 4 * 4), out: new Float32Array(N * 3), on: 0, t: null, began: false, work: 0, hits: 0 }; const p = [0, 0, 0]; me.slack = new Float32Array(w.lines.length); me.pulls = new Float32Array(w.lines.length); return Object.assign(me, { p }); }

  function normals(X, w, out) { const { U } = w; for (let l = 0; l < 2; l++) for (let j = 0; j < V; j++) for (let i = 0; i < U; i++) { const o = ((l * V + j) * U + i) * 3, i0 = (i ? o - 3 : o), i1 = i < U - 1 ? o + 3 : o, j0 = j ? o - U * 3 : o, j1 = j < V - 1 ? o + U * 3 : o, ax = X[i1] - X[i0], ay = X[i1 + 1] - X[i0 + 1], az = X[i1 + 2] - X[i0 + 2], bx = X[j1] - X[j0], by = X[j1 + 1] - X[j0 + 1], bz = X[j1 + 2] - X[j0 + 2], s = l ? -1 : 1; let x = (ay * bz - az * by) * s, y = (az * bx - ax * bz) * s, z = (ax * by - ay * bx) * s; const d = sqrt(x * x + y * y + z * z) || 1; out[o] = x / d; out[o + 1] = y / d; out[o + 2] = z / d; } }

  /** How full of air each half cell should be, and how loose the cloth is. */
  function fills(me, g, dt) {
    const { w } = me, { H } = w, o = g.fly[2], T = g.fault, burst = g.torn || 0;
    for (let i = 0; i < H; i++) {
      const x = ((i + 0.5) / H * 2 - 1) * 3, side = x > 0 ? 0 : 1, out = abs(x) / 3, empty = letGo(g, x), a = atan2(w.rest[w.id(0, 4, i * 2 + 1) * 3], w.rest[w.id(0, 4, i * 2 + 1) * 3 + 2] - 0.5), f = g.fold[side] * st(0.10, 0.70, abs(a)); let to = o * (1 - 0.55 * empty[0]) * (1 - 0.96 * empty[1]) * (1 - 0.9 * min(1, f * 1.2)) * (1 - 0.7 * min(1, g.fold[2] * 1.2)) * (1 - 0.25 * burst);
      if (T[1] > 0 && T[0] > 3.5) { const d = (a - T[2] * 0.40) * T[2]; if (T[0] < 4.5) to *= 1 - T[1] * (0.75 * exp(-d * d / 0.03) + 0.35 * st(0.02, 0.25, d)); else if (T[0] < 5.5) to *= 1 - T[1] * 0.6 * st(0.16, 0.34, a * T[2]) * (1 - st(0.66, 0.9, a * T[2])); else if (T[0] < 6.5) to *= 1 - T[1] * 0.9 * st(-0.12, 0.45, a * T[2]); }
      if (o < 1) to *= clamp(o * 1.6 - out * 0.5 * (1 - o) - 0.12 * (0.5 + 0.5 * sin(i * 5.1)) * (1 - o), 0, 1);      // the middle cells first, and no two quite alike
      const was = me.full[i], next = (me.full[max(0, i - 1)] + me.full[min(H - 1, i + 1)]) / 2, goal = mix(to, min(to, next), 0.12); me.full[i] = was + (goal - was) * (1 - exp(-dt / (goal > was ? 0.16 : 0.10))); }      // the cells share air through the holes in the ribs
    const { U, N } = w; for (let i = 0; i < N; i++) { const s = (i % U) / 2, a = clamp(Math.floor(s), 0, H - 1), b = clamp(Math.ceil(s) - 1, 0, H - 1), f = min(me.full[a], me.full[b]); me.loose[i] = clamp(1 - f, 0, 1); }
  }

  /* What it can't go through: its own cloth, and another canopy's. Looked for every other frame among the triangles near each point, then kept apart at every step. A point stays on the side of a triangle it was on when they met */
  const CELL = 0.4, HASH = 4096, heads = new Int32Array(HASH), next = new Int32Array(40000), what = new Int32Array(40000), hash = (x, y, z) => ((x * 73856093) ^ (y * 19349663) ^ (z * 83492791)) & (HASH - 1), MOST = 2400;
  const near = { p: new Int32Array(MOST), t: new Int32Array(MOST), s: new Float32Array(MOST), n: 0 }, seen = new Int32Array(8000);
  /** The pairs of points of `X` and triangles of (Y, tris) that are close. own: they are one cloth. */
  function meets(X, N, Y, tris, own, U, wants, gap) {
    heads.fill(-1); let m = 0; const T = tris.length / 3; near.n = 0; const F = Math.floor, one = 1 / CELL; for (let t = 0; t < T; t++) { const a = tris[t * 3] * 3, b = tris[t * 3 + 1] * 3, c = tris[t * 3 + 2] * 3, x0 = F((min(Y[a], Y[b], Y[c]) - gap) * one), y0 = F((min(Y[a + 1], Y[b + 1], Y[c + 1]) - gap) * one), z0 = F((min(Y[a + 2], Y[b + 2], Y[c + 2]) - gap) * one), x1 = min(x0 + 3, F((max(Y[a], Y[b], Y[c]) + gap) * one)), y1 = min(y0 + 3, F((max(Y[a + 1], Y[b + 1], Y[c + 1]) + gap) * one)), z1 = min(z0 + 3, F((max(Y[a + 2], Y[b + 2], Y[c + 2]) + gap) * one));
      for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) for (let z = z0; z <= z1; z++) { if (m >= next.length) break; const h = hash(x, y, z); next[m] = heads[h]; what[m] = t; heads[h] = m++; } }
    seen.fill(-1); for (let i = 0; i < N; i++) {
      if (wants && !wants(i)) continue; const x = X[i * 3], y = X[i * 3 + 1], z = X[i * 3 + 2], ui = i % U, vi = Math.floor(i / U) % V, li = i >= U * V ? 1 : 0;
      for (let e = heads[hash(Math.floor(x / CELL), Math.floor(y / CELL), Math.floor(z / CELL))]; e >= 0; e = next[e]) {
        const t = what[e]; if (seen[t] === i) continue; seen[t] = i; const A = tris[t * 3], B = tris[t * 3 + 1], C = tris[t * 3 + 2]; if (own) { const tu = A % U, tv = Math.floor(A / U) % V, tl = A >= U * V ? 1 : 0; if (abs(tu - ui) <= 2 && abs(tv - vi) <= 2 && (tl === li || tv >= V - 3 || vi >= V - 2)) continue; }      // its own neighbours
        const a = A * 3, b = B * 3, c = C * 3, ux = Y[b] - Y[a], uy = Y[b + 1] - Y[a + 1], uz = Y[b + 2] - Y[a + 2], vx = Y[c] - Y[a], vy = Y[c + 1] - Y[a + 1], vz = Y[c + 2] - Y[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = sqrt(nx * nx + ny * ny + nz * nz); if (l < 1e-7) continue; const d = ((x - Y[a]) * nx + (y - Y[a + 1]) * ny + (z - Y[a + 2]) * nz) / l; if (abs(d) > gap) continue; if (near.n >= MOST) return near;
        near.p[near.n] = i; near.t[near.n] = t; near.s[near.n++] = d < 0 ? -1 : 1; } }
    return near; }
  /** Keeps one point `thick` away from a triangle, if it is over it. moves: how much of it the triangle takes. Gives how far it had to go. */
  function apart(X, i, Y, tris, t, s, thick, moves, onlyIn) {
    const p = i * 3, a = tris[t * 3] * 3, b = tris[t * 3 + 1] * 3, c = tris[t * 3 + 2] * 3, ux = Y[b] - Y[a], uy = Y[b + 1] - Y[a + 1], uz = Y[b + 2] - Y[a + 2], vx = Y[c] - Y[a], vy = Y[c + 1] - Y[a + 1], vz = Y[c + 2] - Y[a + 2]; let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l2 = nx * nx + ny * ny + nz * nz; if (l2 < 1e-12) return 0; const l = sqrt(l2), dx = X[p] - Y[a], dy = X[p + 1] - Y[a + 1], dz = X[p + 2] - Y[a + 2], d = (dx * nx + dy * ny + dz * nz) / l * s; if (d >= thick || d < -0.18) return 0;
    const cw = ((uy * dz - uz * dy) * nx + (uz * dx - ux * dz) * ny + (ux * dy - uy * dx) * nz) / l2, bw = ((dy * vz - dz * vy) * nx + (dz * vx - dx * vz) * ny + (dx * vy - dy * vx) * nz) / l2, aw = 1 - bw - cw; if (aw < -onlyIn || bw < -onlyIn || cw < -onlyIn) return 0;
    const go = min(thick - d, 0.05) * s / l, m = moves / (1 + moves * (aw * aw + bw * bw + cw * cw)), k = go * (moves ? 1 - m * 0.5 : 1); X[p] += nx * k; X[p + 1] += ny * k; X[p + 2] += nz * k; if (moves) { const q = go * m * 0.5; const qa = q * aw, qb = q * bw, qc = q * cw; Y[a] -= nx * qa; Y[a + 1] -= ny * qa; Y[a + 2] -= nz * qa; Y[b] -= nx * qb; Y[b + 1] -= ny * qb; Y[b + 2] -= nz * qb; Y[c] -= nx * qc; Y[c + 1] -= ny * qc; Y[c + 2] -= nz * qc; } return abs(go) * l; }

  /** Once a frame. g: what is drawn; time: how far into the opening it is; t: the clock. */
  function step(me, g, time, t, dt) {
    const { w, X, P, Vel, G, G0, R, loose, nS, nR, p } = me, { N, U, H, A, B, L, soft, slack, tell, raw, rest } = w; let i0 = 0; while (i0 < w.at.length - 2 && time >= w.at[i0 + 1]) i0++; const f = clamp((time - w.at[i0]) / (w.at[i0 + 1] - w.at[i0]), 0, 1), a0 = i0 * N * 3, a1 = a0 + N * 3;
    const again = !me.began || dt <= 0 && me.t !== t || dt > 0.25; G0.set(G); for (let i = 0; i < N; i++) { const o = i * 3; for (let k = 0; k < 3; k++) p[k] = R[o + k] = raw[a0 + o + k] * (1 - f) + raw[a1 + o + k] * f; const l = i >= U * V, j = Math.floor(i / U) % V; shape(p, null, (l ? w.low : w.up)[j], g, t, w.plan); G[o] = p[0]; G[o + 1] = p[1]; G[o + 2] = p[2]; }
    if (again) { me.began = true; X.set(G); G0.set(G); Vel.fill(0); me.full.fill(g.fly[2] >= 1 ? 1 : 0); } me.t = t; dt = clamp(dt, 0, 1 / 20); const open = g.fly[2]; fills(me, g, dt); normals(R, w, nR);
    let most = 0, sum = 0; for (let i = 0; i < N; i++) { most = max(most, loose[i]); sum += loose[i]; } me.limp = sum / N; const bagged = 1 - st(0.02, 0.10, open), calm = most < 0.03 && open >= 1;      // still a bundle: Blender's cloth knows best how it comes out of the bag
    if (dt > 0) {
      const steps = calm ? 2 : STEPS, h = dt / steps, speed = clamp(g.fly[3], 2, 22), wy = speed * 0.94, wz = speed * 0.34, meet = most > 0.25 && bagged < 0.9; me.odd = !me.odd; if (!meet) me.pairs = null; else if (me.odd || !me.pairs) { const n = meets(X, N, X, w.tris, true, U, (i) => loose[i] > 0.2, 0.08).n; me.pairs = { p: near.p.slice(0, n), t: near.t.slice(0, n), s: near.s.slice(0, n) }; } const pairs = me.pairs, hits = pairs ? pairs.p.length : 0; me.hits = hits; let deep = 0;
      const Gu = me.gusts ||= new Float32Array(N * 3), Ho = me.hold ||= new Float32Array(N), pin = g.fault[1] > 0 && g.fault[0] > 3.5 && g.fault[0] < 5.5 ? 0.35 * g.fault[1] : 0;      // pin: one place in it is tied, and the cloth round it has to come after
      for (let i = 0; i < N; i++) { const k = loose[i], o = i * 3; Ho[i] = 1 - exp(-h / mix(0.012, 0.55, (max(k, pin) * (1 - bagged)) ** 0.7)); if (k <= 0.01) continue; const x = X[o], y = X[o + 1], z = X[o + 2], b = speed * 0.175 * k; Gu[o] = b * (sin(x * 3.1 + t * 7.3 + y * 1.7) + sin(y * 4.3 - t * 11.1 + z * 2.1)); Gu[o + 1] = wy * k * (1 + 0.175 * k * (sin(z * 3.7 + t * 9.1 - x * 2.3) + sin(x * 5.1 + t * 5.7))); Gu[o + 2] = wz * k + b * sin(y * 3.3 - t * 8.3 + x * 1.9); }      // the wind as it finds loose cloth: from ahead and below, and rough
      for (let e = 0; e < steps; e++) {
        const far = (e + 1) / steps; P.set(X); normals(X, w, nS);
        for (let i = 0; i < N; i++) {
          const o = i * 3, k = loose[i], q = 0.5 * 1.1 * speed * speed, still = 1 - (14 - 11.5 * k) * h; let vx = Vel[o], vy = Vel[o + 1], vz = Vel[o + 2];
          const air = q / 0.32 * (1 - k); vx += nS[o] * air * h; vy += nS[o + 1] * air * h; vz += (nS[o + 2] * air) * h;      // the pressure in its cell, on cloth that has the air next to it to move as well: 0.32 kg/m2, judged
          if (k > 0.01) { const rx = Gu[o] - vx, ry = Gu[o + 1] - vy, rz = Gu[o + 2] - vz, on = rx * nS[o] + ry * nS[o + 1] + rz * nS[o + 2], c = abs(on) * 1.7 * h / (1 + abs(on) * 1.7 * h) * on, s = 0.7 * h; vx += nS[o] * c + rx * s; vy += nS[o + 1] * c + ry * s; vz += nS[o + 2] * c + rz * s - 9.8 * k * h; }      // empty, it is cloth in the wind: pushed square to itself, and dragged a little along
          Vel[o] = vx * still; Vel[o + 1] = vy * still; Vel[o + 2] = vz * still; X[o] += Vel[o] * h; X[o + 1] += Vel[o + 1] * h; X[o + 2] += Vel[o + 2] * h; }
        const hh = h * h; for (let c = 0; c < A.length; c++) {
          const a = A[c] * 3, b = B[c] * 3, dx = X[a] - X[b], dy = X[a + 1] - X[b + 1], dz = X[a + 2] - X[b + 2], l = sqrt(dx * dx + dy * dy + dz * dz); if (l < 1e-6) continue; const C = l - L[c], u_ = slack[c], y = u_ > 1.5 ? (C > 0 ? 0 : 0.35) : C > 0 ? 1 : u_; if (y === 0) continue; const k = -C / (2 + soft[c] / hh) / l * y; X[a] += dx * k; X[a + 1] += dy * k; X[a + 2] += dz * k; X[b] -= dx * k; X[b + 1] -= dy * k; X[b + 2] -= dz * k; }
        for (const s of w.lines) { const o = s.p * 3, dx = X[o] - s.f[0], dy = X[o + 1] - s.f[1], dz = X[o + 2] - s.f[2], l = hypot(dx, dy, dz), m = max(s.l, 0) * 1.004; if (l > m) { const k = (m - l) / l; X[o] += dx * k; X[o + 1] += dy * k; X[o + 2] += dz * k; } }      // a line can't stretch, and can't push
        if (pairs) for (let q = 0; q < hits; q++) deep = max(deep, apart(X, pairs.p[q], X, w.tris, pairs.t[q], pairs.s[q], 0.022, 1, 0.02));
        for (let i = 0; i < N; i++) {      // back toward the shape: at once when full, hardly at all when empty, and never further off than TETHER
          const o = i * 3, k = max(loose[i], pin) * (1 - bagged), hold = Ho[i], gx = G0[o] + (G[o] - G0[o]) * far, gy = G0[o + 1] + (G[o + 1] - G0[o + 1]) * far, gz = G0[o + 2] + (G[o + 2] - G0[o + 2]) * far; let dx = gx - X[o], dy = gy - X[o + 1], dz = gz - X[o + 2]; const l = sqrt(dx * dx + dy * dy + dz * dz), R_ = 0.03 + TETHER * k, more = l > R_ ? max(hold, 1 - R_ / l) : hold; X[o] += dx * more; X[o + 1] += dy * more; X[o + 2] += dz * more; }
        for (let o = 0; o < N * 3; o++) Vel[o] = clamp((X[o] - P[o]) / h, -25, 25);
      } me.deep = deep;
    }
    // how slack the cloth is, across and along, and each line
    const [sx, sy] = me.tight, k = 1 - exp(-dt * 9), tx = me.tx ||= new Float32Array(N), ty = me.ty ||= new Float32Array(N); tx.fill(0); ty.fill(0); for (let c = 0; c < A.length; c++) { if (tell[c] > 1) continue; const a = A[c], b = B[c], l = hypot(X[a * 3] - X[b * 3], X[a * 3 + 1] - X[b * 3 + 1], X[a * 3 + 2] - X[b * 3 + 2]), s = clamp(1 - l / L[c], 0, 0.6), to = tell[c] ? ty : tx; to[a] += s; to[b] += s; }
    for (let i = 0; i < N; i++) { const a = clamp(tx[i] / w.deg[0][i] * 5 - 0.08, 0, 1), b = clamp(ty[i] / w.deg[1][i] * 5 - 0.08, 0, 1), q = again ? 1 : k; sx[i] += (a - sx[i]) * q; sy[i] += (b - sy[i]) * q; }
    w.lines.forEach((s, i) => { const l = hypot(X[s.p * 3] - s.f[0], X[s.p * 3 + 1] - s.f[1], X[s.p * 3 + 2] - s.f[2]), to = clamp(s.l - l - 0.025, 0, 0.7) * open; me.slack[i] += (to - me.slack[i]) * (again ? 1 : 1 - exp(-dt * 12)); }); void rest; void H;
  }
  /** Two canopies in the air at once push each other's cloth aside. qa, qb: how each is turned. */
  function touch(a, b, qa, qb) {
    const inv = [-qa[0], -qa[1], -qa[2], qa[3]], q = mul(inv, qb), Y = a.other ||= new Float32Array(3000), n = b.w.N; if (Y.length < n * 3) a.other = new Float32Array(n * 3); for (let i = 0; i < n; i++) { const v = turn(q, [b.X[i * 3], b.X[i * 3 + 1], b.X[i * 3 + 2]]); Y[i * 3] = v[0]; Y[i * 3 + 1] = v[1]; Y[i * 3 + 2] = v[2]; }
    let deep = 0; for (const [P, np, T, tris, U] of [[a.X, a.w.N, Y, b.w.tris, a.w.U], [Y, n, a.X, a.w.tris, b.w.U]]) { const m = meets(P, np, T, tris, false, U, null, 0.10); for (let r = 0; r < 2; r++) for (let i = 0; i < m.n; i++) deep = max(deep, apart(P, m.p[i], T, tris, m.t[i], m.s[i], 0.03, 1, 0.02)); }
    const back = [-q[0], -q[1], -q[2], q[3]]; for (let i = 0; i < n; i++) { const v = turn(back, [Y[i * 3], Y[i * 3 + 1], Y[i * 3 + 2]]); b.X[i * 3] = v[0]; b.X[i * 3 + 1] = v[1]; b.X[i * 3 + 2] = v[2]; } return deep; }
  const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  /** The picture the shader reads: four blocks, one over another, each U across, the top skin's rows and then the bottom's. How far each point is from where the opening has it, and how slack its line is; which way it faces, and how slack across; which way it faced, and how slack along; where the opening had it, and how empty it is. */
  function picture(me, much = 1) {
    const { w, R, nS, nR, pic, tight, loose, out: X } = me, { U, N } = w; X.set(me.X); if (me.limp > 0.01) for (const d of [3, U * 3]) for (let i = 0; i < N; i++) { const k = loose[i] * 0.30, j = Math.floor(i / U) % V, q = i % U; if (k <= 0 || (d === 3 ? q < 1 || q > U - 2 : j < 1 || j > V - 2)) continue; const o = i * 3; for (let e = 0; e < 3; e++) X[o + e] += ((me.X[o + e - d] + me.X[o + e + d]) / 2 - me.X[o + e]) * k; }      // the coarse points zigzag a little where it is slack: smoothed
    normals(X, w, nS); for (let i = 0; i < N; i++) { const a = i * 4, b = (N + i) * 4, c = (2 * N + i) * 4, d = (3 * N + i) * 4, o = i * 3; for (let k = 0; k < 3; k++) { pic[d + k] = R[o + k]; pic[a + k] = (X[o + k] - R[o + k]) * much; pic[b + k] = nS[o + k]; pic[c + k] = nR[o + k]; } pic[a + 3] = 0; pic[d + 3] = loose[i] * much; pic[b + 3] = max(tight[0][i], 0) * much; pic[c + 3] = tight[1][i] * much; }
    for (let q = 0; q < w.lines.length; q++) { const o = w.lines[q].p; for (const d of [0, 1]) if ((o % U) + d < U) pic[(o + d) * 4 + 3] = pic[(o - U + d) * 4 + 3] = me.slack[q] * much; } return pic; }
  /** Where the middle of what a brake line holds is. side: 0 his left, 1 his right. */
  const holds = (me, side) => { const { w, X } = me, q = [0, 0, 0]; for (const s of ENDS[w.H]) { const i = w.id(1, V - 1, clamp(Math.round((side ? s : w.H - s) * 2), 0, w.U - 1)) * 3; for (let k = 0; k < 3; k++) q[k] += X[i + k] / 4; } return q; };
  return { of, make, step, touch, picture, holds, shape, V, RING, PLAN };
})();
if (typeof module === "object") module.exports = Sail;
