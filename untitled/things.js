/* The shapes of what lies and grows on the ground: boulders, blocks, slabs, stones, junipers (two, and a dead one), sage,
   blackbrush, Mormon tea, rabbitbrush, grass.
   rock.js decides where they go; land.js draws them. Each is about one metre across and stands on y = 0, in a few
   levels of detail. A point is 9 numbers: where, which way it faces, and three for the surface: for stone, its height;
   for a leaf, its place on leaves.webp and how much sky reaches it; for wood, -1 last. */
"use strict";
const THINGS = (() => {
  let seed = 7; const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }, span = (a, b) => a + (b - a) * rnd();
  const unit = (v) => { const l = Math.hypot(...v) || 1; return v.map((x) => x / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
  const ball = (k) => {
    const t = (1 + Math.sqrt(5)) / 2; let v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(unit);
    let f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    for (; k > 0; k--) { const m = new Map(), mid = (a, b) => { const q = a < b ? a + "," + b : b + "," + a; if (!m.has(q)) { m.set(q, v.length); v.push(unit(v[a].map((x, i) => x + v[b][i]))); } return m.get(q); }; f = f.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [b, y, x], [c, z, y], [x, y, z]]; }); }
    return { v, f };
  };
  /** A stone: what is left inside a set of flat cuts, its corners worn, its faces a little uneven. */
  const stone = (cuts, worn, wide, tall, deep, levels) => {
    const bump = Array.from({ length: 9 }, () => [unit([rnd() - 0.5, rnd() - 0.5, rnd() - 0.5]), span(2.5, 11), span(0, 6)]);
    const at = (d) => { let s = 0; for (const [n, o] of cuts) { const c = dot(d, n) / o; if (c > 0) s += c ** worn; } let r = 1 / s ** (1 / worn); for (const [n, f, p] of bump) r += (Math.sin(dot(d, n) * f + p) * 0.016) / f ** 0.3; return [d[0] * r * wide, d[1] * r * tall, d[2] * r * deep]; };
    const made = levels.map((k) => {
      const { v, f } = ball(k), p = v.map(at), e = 0.02, n = v.map((d) => { const a = unit(cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])), b = cross(d, a), q = (t, s) => at(unit(d.map((x, i) => x + t[i] * s))), u = q(a, e), w = q(a, -e), x = q(b, e), y = q(b, -e); let m = unit(cross(u.map((h, i) => h - w[i]), x.map((h, i) => h - y[i]))); if (dot(m, d) < 0) m = m.map((h) => -h); return m; });
      const out = []; p.forEach((q, i) => out.push(q[0], q[1] + tall * 0.42, q[2], ...n[i], q[1] / tall, 0, 0)); return { v: new Float32Array(out), i: new Uint16Array(f.flat()) };
    });
    made.cuts = cuts.map(([n, o]) => { const p = [n[0] / wide, n[1] / tall, n[2] / deep], l = Math.hypot(...p); return [...p.map((x) => x / l), (o + n[1] * 0.42) / l]; }); return made;      // the same flat cuts, for whatever has to touch it: which way each faces, and how far out it is
  };
  const some = (n, near, far) => Array.from({ length: n }, () => [unit([rnd() - 0.5, (rnd() - 0.5) * 1.1, rnd() - 0.5]), span(near, far)]);
  const box = (j) => [[1, 0, 0], [-1, 0, 0], [0, 1, 0], [0, -1, 0], [0, 0, 1], [0, 0, -1]].map((n) => [unit(n.map((x) => x + span(-j, j))), span(0.40, 0.5)]);

  const plant = () => { const v = [], i = []; return { v, i, done: () => ({ v: new Float32Array(v), i: new Uint16Array(i) }) }; };
  /** A card of leaves: it starts at p and reaches out along d. */
  const card = (g, p, d, turn, w, h, cx, cy, heart, light) => {
    const a = unit(cross(d, unit([Math.sin(turn), 0.25, Math.cos(turn)]))), k = g.v.length / 9, own = [span(-0.4, 0.4), span(-0.2, 0.45), span(-0.4, 0.4)];
    for (const [s, t] of [[-1, 0], [1, 0], [1, 1], [-1, 1]]) { const q = p.map((x, i) => x + a[i] * s * w * 0.5 + d[i] * t * h), n = unit(unit([q[0] - heart[0], (q[1] - heart[1]) * 0.8 + 0.35, q[2] - heart[2]]).map((x, i) => x + own[i])); g.v.push(...q, ...n, (cx + 0.5 + s * 0.49) / 3, (cy + 1 - t * 0.98 - 0.01) / 2, Math.min(1, light * (0.55 + 0.45 * t))); }
    g.i.push(k, k + 1, k + 2, k, k + 2, k + 3);
  };
  const limb = (g, path, r0, r1, sides) => {
    const k = g.v.length / 9; path.forEach((p, j) => { const d = unit((path[j + 1] || p).map((x, i) => x - (path[j + 1] ? p : path[j - 1])[i])), a = unit(cross(d, [0.3, 0.2, 1])), b = cross(d, a), r = r0 + ((r1 - r0) * j) / (path.length - 1); for (let s = 0; s < sides; s++) { const t = (s / sides) * 6.2832, n = a.map((x, i) => x * Math.cos(t) + b[i] * Math.sin(t)); g.v.push(...p.map((x, i) => x + n[i] * r * (1 + 0.18 * Math.sin(t * 3 + j))), ...n, 0, 0, -1); } });
    for (let j = 0; j + 1 < path.length; j++) for (let s = 0; s < sides; s++) { const a = k + j * sides + s, b = k + j * sides + ((s + 1) % sides); g.i.push(a, b, a + sides, b, b + sides, a + sides); }
  };
  // a juniper, after photographs: grey twisted trunks you can see, limbs that wander off, and foliage in separate tufts
  // with sky between them. Not a ball. `bare` is one that has died: all limbs
  const juniper = (trunks, tall, spread, lean, bare) => {
    const limbs = [], tufts = [], side = span(0, 6.28);
    const grow = (p, a, up, len, n, r) => { const path = [p]; for (let j = 0; j < n; j++) { a += span(-0.55, 0.55); up += span(-0.22, 0.26); const q = path[path.length - 1], s = len / n; path.push([q[0] + Math.sin(a) * Math.cos(up) * s, q[1] + Math.sin(up) * s, q[2] + Math.cos(a) * Math.cos(up) * s]); } limbs.push([path, r]); return path; };
    for (let t = 0; t < trunks; t++) {
      const a = side + (t * 6.283) / trunks + span(-0.5, 0.5), main = grow([Math.sin(a) * 0.03, -0.05, Math.cos(a) * 0.03], t ? a : side, span(0.95, 1.3) - lean, tall * span(0.8, 1.05), 7, 0.062);
      for (let j = bare ? 2 : 1; j < 8; j++) for (let k = 0; k < (j < 4 && bare ? 1 : 2); k++) { const b = grow(main[j], a + span(-1.9, 1.9), span(0.0, 0.8), spread * span(0.5, 1) * (1.15 - j * 0.07), 4, 0.026); tufts.push([b[4], span(0.12, 0.19)], [b[3].map((x, i) => x + span(-0.09, 0.09) * (i === 1 ? 0.6 : 1)), span(0.10, 0.15)]); if (rnd() < 0.4) tufts.push([b[2].map((x, i) => x + (i === 1 ? 0.06 : span(-0.05, 0.05))), span(0.08, 0.12)]); if (bare) grow(b[3], a + span(-2, 2), span(0.2, 1), 0.16, 3, 0.012); }
      tufts.push([main[7], span(0.12, 0.17)]);
    }
    const made = [[20, 0.72, 6], [7, 1.12, 4], [3, 1.6, 3], [0.5, 2.7, bare ? 3 : 0], [0, 1, bare ? 3 : 0]].map(([n, big, sides]) => { const g = plant(); if (sides) for (const [l, r] of limbs) if (sides > 3 || r > 0.02) limb(g, sides < 5 ? l.filter((_, i) => i % 2 === 0 || i === l.length - 1) : l, r, r * 0.3, sides);
      if (bare) return g.done();
      for (const [c, r] of n < 1 ? tufts.filter((_, i) => i % 2) : tufts) for (let k = 0; k < n; k++) { const d = unit([rnd() - 0.5, rnd() * 0.9 - 0.32, rnd() - 0.5]), p = c.map((x, i) => x + d[i] * r * span(0.05, 0.85) * (i === 1 ? 0.7 : 1)); card(g, p, unit([d[0], d[1] + 0.45, d[2]]), rnd() * 6.3, 0.20 * big, 0.19 * big, 0, 0, [c[0] * 0.75, c[1] - r * 0.7, c[2] * 0.75], 0.46 + 0.54 * Math.min(1, Math.max(0, 0.2 + (p[1] - c[1]) / r * 0.35 + Math.hypot(p[0], p[2]) * 0.7 + p[1] * 0.45))); }
      if (!n) for (let k = 0; k < 6; k++) { const t = tufts[(k * 5) % tufts.length][0]; card(g, [t[0] * 0.7, Math.max(-0.02, t[1] - 0.30), t[2] * 0.7], unit([t[0] * 0.4, 1, t[2] * 0.4]), k * 1.26, 0.62, 0.55, 0, 0, [0, 0.35, 0], 0.8); }   // from half a mile off, six sprays will do
      return g.done(); });
    made.trunks = limbs.filter(([, r]) => r > 0.05); return made;      // what can't be pushed through
  };
  /** A low mound of sprigs that come up all over it. As leaves out of one point, a bush looks like a yucca. */
  const bush = (cx, cy, n, flatness, wide = 0.30, tall = 0.5) => [[n, 1], [Math.round(n * 0.7), 1.1], [Math.round(n * 0.42), 1.25], [9, 1.4]].map(([m, big]) => { const g = plant(); for (let k = 0; k < m; k++) { const a = k * 2.4 + span(-0.3, 0.3), o = Math.sqrt((k + 0.5) / m), f = o * flatness, d = unit([Math.sin(a) * f + span(-0.25, 0.25), 1.1 - o * 0.45, Math.cos(a) * f + span(-0.25, 0.25)]); card(g, [Math.sin(a) * o * wide, -0.04, Math.cos(a) * o * wide], d, a + span(-1.2, 1.2), tall * 0.95 * big, tall * span(0.8, 1.3) * (1.12 - 0.35 * o) * (big ** 0.4), cx, cy, [0, -0.1, 0], 0.72 + 0.28 * o); } return g.done(); });
  const grass = [6, 4, 3, 2].map((m) => { const g = plant(); for (let k = 0; k < m; k++) card(g, [span(-0.08, 0.08), -0.03, span(-0.08, 0.08)], unit([span(-0.22, 0.22), 1, span(-0.22, 0.22)]), (k / m) * 3.14, 0.95, span(0.85, 1.05), 0, 1, [0, -0.6, 0], 1); return g.done(); });
  // sandstone breaks along its beds and its joints: boxes with their corners knocked off, not river stones
  return [stone([...box(0.22), ...some(16, 0.46, 0.60)], 38, 1, 0.80, 0.88, [4, 3, 2, 1, 0]), stone([...box(0.09), ...some(12, 0.54, 0.68)], 60, 1, 0.74, 0.80, [4, 3, 2, 1, 0]), stone([...box(0.06), ...some(11, 0.52, 0.70)], 60, 1.25, 0.36, 0.95, [4, 3, 2, 1, 0]), stone([...box(0.25), ...some(10, 0.40, 0.54)], 60, 1, 0.58, 0.82, [3, 2, 1, 0]), juniper(3, 0.86, 0.36, 0.05), bush(1, 0, 34, 0.75, 0.30, 0.56), bush(1, 1, 38, 0.95, 0.34, 0.46), grass,
    bush(2, 0, 24, 0.38, 0.30, 0.66), juniper(2, 0.95, 0.40, 0.55, true), juniper(2, 0.95, 0.44, 0.38), bush(2, 1, 32, 0.6, 0.28, 0.6)];
})();
if (typeof module !== "undefined") module.exports = THINGS;
