"use strict";
/* What joins his lines to his risers, and his brake lines to their toggles (Ric, 2026-12-31: "Replace the oversized carabiner-looking hardware with realistic parachute connector links" and "The brake line must terminate at that exact point every frame").
   No page and no graphics. land.js gives it every canopy as it comes in (Person.canopy, nine.js), and it gives back the same one with
     - its four links made anew. BASE: a #5 stainless Rapide link, 49.5 mm long of 5 mm wire (the maker's), half under a silicone cover. Skydiving main and reserve: soft links, a few turns of cord 26 mm long with a tab (judged: no maker gives a size)
     - every line beginning at its link, and looped round it
     - each brake line beginning at the top of its toggle, KNOT, at every moment of the opening, to the last bit
     - more points low down in the lines, where line twists wind them
   Metres from between the rings on his harness, Z up, his left +X, the tail +Y. */
const Links = (() => {
  const HARD = { long: 0.0495, wire: 0.0025, half: 0.0088, pitch: 0.0027 }, SOFT = { long: 0.026, wire: 0.0010, half: 0.0052, pitch: 0.0021 };      // half: from its middle to the middle of the wire at its side. pitch: between one line's loop and the next
  const LINE = 1, BRAKE = 2, STILL = 3, TOGGLE = 4, RUN = 108, STOPS = 152, OLD = 44, FINE = 96;      // tools/wing.py: points in a line and in a brake line, and along the lowest part of either
  const KNOT = [0.2395, 0.119, 0.3765], GRIP = [0.248, 0.088, 0.289];         // open: the top of a toggle, and where his fist holds it (person.js, grip)
  const RING = [0.206, 0.147, 0.445];                                         // the guide ring on each rear riser, on the skydiving rig
  const sub = (a, b) => a.map((v, i) => v - b[i]), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => { const l = Math.hypot(...a) || 1; return a.map((v) => v / l); }, cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];

  /** A round cord along a path. In a link's own frame: x across it, y through it, z up it, from where the riser goes round it. */
  function cord(out, path, r, stuff, shut = true, sides = 7) {
    const n = path.length, at = out.P.length; let side = [0, 1, 0];
    for (let i = 0; i < n; i++) { const a = path[shut ? (i + n - 1) % n : Math.max(0, i - 1)], b = path[shut ? (i + 1) % n : Math.min(n - 1, i + 1)], t = unit(sub(b, a)); let u = sub(side, t.map((v) => v * dot(side, t))); if (Math.hypot(...u) < 0.1) u = cross(t, [1, 0, 0]); u = unit(u); side = u; const w = cross(t, u), R = typeof r === "function" ? r(i / n) : r;
      for (let k = 0; k < sides; k++) { const g = k / sides * 2 * Math.PI, d = u.map((v, j) => v * Math.cos(g) + w[j] * Math.sin(g)); out.P.push(path[i].map((v, j) => v + d[j] * R)); out.N.push(d); out.S.push(stuff); } }
    for (let i = 0; i < n - (shut ? 0 : 1); i++) for (let k = 0; k < sides; k++) { const a = at + i * sides + k, b = at + i * sides + (k + 1) % sides, c = at + ((i + 1) % n) * sides + k, d = at + ((i + 1) % n) * sides + (k + 1) % sides; out.T.push(a, c, d, a, d, b); }
  }
  /** A flat strap along a path in the plane x = 0, `wide` across. */
  function strap(out, path, wide, thick, stuff) {
    const at = out.P.length, n = path.length; path.forEach((p, i) => { const t = unit(sub(path[Math.min(n - 1, i + 1)], path[Math.max(0, i - 1)])), m = [0, -t[2], t[1]], w = typeof wide === "function" ? wide(i / (n - 1)) : wide; for (const [x, s, nn] of [[-1, -1, 0], [1, -1, 0], [1, 1, 0], [-1, 1, 0]]) { out.P.push([x * w / 2, p[1] + m[1] * s * thick / 2, p[2] + m[2] * s * thick / 2]); out.N.push(unit([x * 0.35, m[1] * s, m[2] * s])); out.S.push(stuff); } });
    for (let i = 0; i < n - 1; i++) for (let k = 0; k < 4; k++) { const a = at + i * 4 + k, b = at + i * 4 + (k + 1) % 4; out.T.push(a, a + 4, b + 4, a, b + 4, b); }
  }
  const oval = (half, long, n, y = 0) => { const L = long / 2 - half; return Array.from({ length: n }, (_, i) => { const g = i / n * 2 * Math.PI, s = Math.sin(g), c = Math.cos(g); return [half * Math.sign(c) * Math.abs(c) ** 0.9, y, long / 2 + (s >= 0 ? L : -L) + half * s]; }); };
  /* What each is made of: [its color, 0..255; which of land.js's stuffs it is, by the second number it keeps where cloth has its place on the wing]. Steel is told by being pale */
  const STEEL = [[188, 187, 184], 0], RUBBER = [[52, 52, 55], 0.25], CORD = [[140, 137, 126], 0.5], TAPE = [[46, 45, 47], 0.75];
  /** One link, with the riser's end round the bottom of it and `lines` loops round the top. */
  function build(kind, lines) {
    const K = kind === "hard" ? HARD : SOFT, o = { P: [], N: [], T: [], S: [] }, seat = K.wire + 0.0012, bend = (r, z) => Array.from({ length: 9 }, (_, i) => { const g = Math.PI * i / 8; return [0, Math.cos(g) * r, z + Math.sin(g) * r]; });
    if (kind === "hard") {
      const half = K.half, long = K.long - 2 * K.wire; cord(o, oval(half, long, 30).map((p) => [p[0], p[1], p[2] + K.wire]), K.wire, STEEL, true, 8);
      const z = K.wire + long * 0.54, nut = [0, 1, 2, 3].map((i) => [half, 0, z + (i - 1.5) * 0.0043]); cord(o, nut, (t) => (t < 0.1 || t > 0.7 ? 0.0036 : 0.0041), STEEL, false, 6);      // the nut that shuts it, on one side
      for (const s of [-1, 1]) cord(o, Array.from({ length: 9 }, (_, i) => [s * half, 0, 0.0085 + i * 0.0018]), (t) => 0.0046 - 0.0012 * (2 * t - 0.9) ** 4, RUBBER, false, 9);      // the cover: silicone, over both sides of its lower half
    } else {
      for (const [y, d] of [[-0.0021, 0], [0, 0.0007], [0.0021, 0.0002]]) cord(o, oval(K.half - d, K.long - 2 * K.wire - d, 22, y).map((p) => [p[0], p[1], p[2] + K.wire]), K.wire * 1.25, CORD, true, 6);      // three turns of cord
      strap(o, [[0, 0.0036, 0.004], [0, 0.0046, 0.009], [0, 0.0044, 0.0145]], 0.0085, 0.0016, TAPE);      // the tab that stops it coming undone
    }
    // the riser: its webbing folded narrow and sewn back on itself, round the bottom
    const wide = kind === "hard" ? 0.0125 : 0.0085, r = K.wire * (kind === "hard" ? 1 : 2.4) + 0.0016; strap(o, [[0, r + 0.0022, -0.030], [0, r + 0.0010, -0.012], ...bend(r, K.wire), [0, -r - 0.0010, -0.012], [0, -r - 0.0022, -0.030]], wide, 0.0026, TAPE)      // gathered to the width of the link and tucked down into the riser: flared to the riser's own width it stuck out as two ears;
    for (let k = 0; k < lines; k++) { const x = (k - (lines - 1) / 2) * K.pitch, R = (kind === "hard" ? K.wire : 0.0034) + 0.0011, z = K.long - K.wire * (kind === "hard" ? 1 : 1.2); cord(o, Array.from({ length: 12 }, (_, i) => { const g = i / 12 * 2 * Math.PI; return [x, Math.cos(g) * R, z + Math.sin(g) * R * 1.12]; }), 0.00105, CORD, true, 5); }
    return { ...o, seat, foot: (k) => [(k - (lines - 1) / 2) * K.pitch, 0, K.long + (kind === "hard" ? 0.0014 : 0.0030)] };
  }
  /** The guide ring on a rear riser, and the tape it is sewn on with. */
  function guide() { const o = { P: [], N: [], T: [], S: [] }; cord(o, Array.from({ length: 16 }, (_, i) => { const g = i / 16 * 2 * Math.PI; return [Math.cos(g) * 0.0085, Math.sin(g) * 0.0085, 0]; }), 0.0016, STEEL, true, 6); strap(o, [[0, -0.0085, -0.018], [0, -0.0095, -0.006], [0, -0.0085, 0.003], [0, -0.0070, -0.004]], 0.012, 0.0018, TAPE); return o; }

  /* A stowed toggle and the two elastic keepers it is tucked through, both sides in one, his left at x + APART. x across the riser, y out from it, z up; the toggle's top, where its line begins, is at 0. As Blender's packed rig has it (riser() in tools/pack.py):
     30 mm wide, 62 in 100 of that at its line's end, 3 mm thick; the keepers 11 mm. The file's own toggle is a loop open round his fist, and has too few points to fold flat, so land.js changes one for the other inside his hand as he takes it */
  const APART = 0.05, HIDE = [[50, 46, 43], 0.35], ELASTIC = [[72, 71, 74], 0.75];
  function stowage() {
    const o = { P: [], N: [], T: [], S: [] }, long = STOW[1] - STOW[0];
    for (const s of [1, -1]) {
      const from = o.P.length; strap(o, Array.from({ length: 12 }, (_, i) => [0, -0.0030, -long * i / 11]), (t) => 0.030 * (t < 0.3 ? 0.62 + 0.38 * Math.sin(t / 0.3 * Math.PI / 2) : t > 0.92 ? 1 - 1.75 * (t - 0.92) : 1), 0.0030, HIDE);
      for (const z of [-0.030, -0.082]) { const a = o.P.length; strap(o, Array.from({ length: 13 }, (_, i) => { const x = (i - 6) / 6; return [0, -0.0062 + 0.0056 * (1 - x ** 6), x * 0.0222]; }), 0.011, 0.0012, ELASTIC); for (let i = a; i < o.P.length; i++) { const [x, y, w] = o.P[i], n = o.N[i]; o.P[i] = [w, y, z - x]; o.N[i] = [n[2], n[1], -n[0]]; } }
      for (let i = from; i < o.P.length; i++) o.P[i][0] += s * APART; }
    return o;
  }

  /** Where the parts of a canopy are among its points. */
  function parts(c) {
    const kind = (i) => c.c[i * 4 + 3], steel = [], knots = [[], []], lines = [], S = c.stages - 1, u = c.span / 32767, at = (s, i) => [0, 1, 2].map((k) => c.p[(s * c.n + i) * 4 + k] * u);
    for (let i = 0; i < c.n; i++) {
      const k = kind(i); if (k === STILL && Math.min(c.c[i * 4], c.c[i * 4 + 1], c.c[i * 4 + 2]) > 150) steel.push(i); if (k === TOGGLE) { const p = at(S, i); if (p[2] > 0.37) knots[p[0] > 0 ? 0 : 1].push(i); }
      if ((k === LINE || k === BRAKE) && !(i > 0 && i < (lines.at(-1)?.end ?? 0))) { const len = k === LINE ? RUN : STOPS; lines.push({ kind: k, at: i, end: i + len, side: at(S, i)[0] > 0 ? 0 : 1, back: at(S, i)[1] > 0.08 ? 1 : 0 }); }
    }
    return { steel, knots, lines, at, u };
  }
  /** What share of each point of a line is its foot, and what its two or four ends: tools/wing.py's strings(). [foot, end, ...] */
  const seg = (a, b, n) => Array.from({ length: n }, (_, i) => a.map((v, k) => v + (b[k] - v) * i / (n - 1))), I = (i, n) => Array.from({ length: n }, (_, k) => +(k === i)), knot3 = [.26, .37, .37], k0 = [.48, .13, .13, .13, .13], k1 = [.24, .315, .315, .065, .065], k2 = [.24, .065, .065, .315, .315];
  const SHARE = { [LINE]: [...seg(I(0, 3), knot3, 44), ...seg(knot3, I(1, 3), 5), ...seg(knot3, I(2, 3), 5)], [BRAKE]: [...seg(I(0, 5), k0, 44), ...seg(k0, k1, 6), ...seg(k0, k2, 6), ...seg(k1, I(1, 5), 5), ...seg(k1, I(2, 5), 5), ...seg(k2, I(3, 5), 5), ...seg(k2, I(4, 5), 5)] };
  const NEAR = Array.from({ length: FINE }, (_, i) => { const t = i / (FINE - 1); return 0.62 * t + 0.38 * t ** 3; });      // how far up the lowest part each of its new points is: 2 cm apart where a twist is, 7 cm at the top

  const FINER = 100;      // the links are kept a hundred times as big as they are, or whole numbers of half a millimetre made them lumpy. land.js puts them where `seats` says

  /** The canopy with all that done. rest: a breath now and then. `strings`: for sail.js, every line's points and what share of them each end is. */
  async function fit(c, rest = null) {
    if (c.fitted) return c; const soft = /^(nine|reserve)_/.test(c.way), kind = soft ? "soft" : "hard", { steel, knots, lines, at, u } = parts(c); if (steel.length < 20 || knots.some((k) => !k.length) || lines.length < 18) throw new Error("links.js can't find the links, toggles or lines in " + c.way + ".");
    const S = c.stages, last = S - 1, groups = [0, 1, 2, 3].map((g) => steel.filter((i) => { const p = at(last, i); return (p[0] > 0 ? 0 : 1) === g >> 1 && (p[1] > 0.08 ? 1 : 0) === (g & 1); })), runs = [0, 1, 2, 3].map((g) => lines.filter((l) => l.kind === LINE && l.side === g >> 1 && l.back === (g & 1)));
    const model = runs.map((r) => build(kind, r.length)), ring = soft ? guide() : null, tucked = stowage(), extra = tucked.P.length + model.reduce((a, m) => a + m.P.length, 0) + (ring ? 2 * ring.P.length : 0), n = c.n + lines.length * FINE * 2 + extra;
    const p = new Int16Array(S * n * 4), m = new Int8Array(S * n * 4), col = new Uint8Array(n * 4), e = new Uint16Array(n * 2), drop = new Uint8Array(c.n); col.set(c.c); e.set(c.e); for (const i of steel) drop[i] = 1; for (const l of lines) for (let i = 0; i < OLD * 2; i++) drop[l.at + i] = 1;
    const tri = []; for (let i = 0; i < c.tri.length; i += 3) if (!drop[c.tri[i]]) tri.push(c.tri[i], c.tri[i + 1], c.tri[i + 2]);
    const strings = lines.map((l, j) => { const from = c.n + j * FINE * 2, low = SHARE[l.kind][OLD - 1], tone = 1 + 0.16 * Math.sin(j * 2.4 + 1); for (let i = 0; i < FINE; i++) for (const one of [0, 1]) { const q = from + i * 2 + one; for (let k = 0; k < 3; k++) col[q * 4 + k] = Math.min(255, c.c[l.at * 4 + k] * tone); col[q * 4 + 3] = l.kind; e.set([one * 65535, c.e[l.at * 2 + 1] * (NEAR[i] < 0.045 ? 1.6 : 1)], q * 2); if (i && one) tri.push(q - 3, q - 2, q, q - 3, q, q - 1); }      // thicker at the bottom, where it is spliced back inside itself
      return { ...l, fine: from, share: [...NEAR.map((t) => low.map((v, k) => (k ? 0 : 1) * (1 - t) + v * t)), ...SHARE[l.kind].slice(OLD)] }; });
    let o = c.n + lines.length * FINE * 2; const put = [], stuff = (m_, from, g) => { m_.S.forEach(([rgb, s], i) => { col.set([...rgb, STILL], (from + i) * 4); e.set([Math.round((0.4 + 0.1 * g) * 65535), Math.round(s * 65535)], (from + i) * 2); }); for (const t of m_.T) tri.push(t + from); };
    model.forEach((m_, g) => { put.push(o); stuff(m_, o, g); o += m_.P.length; }); if (ring) for (const s of [0, 1]) { put.push(o); stuff(ring, o, 4 + s); o += ring.P.length; } put.push(o); stuff(tucked, o, 6); o += tucked.P.length;
    const feet = Array.from({ length: S }, () => []), seats = new Float32Array(S * 24), knot = new Float32Array(S * 6), low = groups.map((g) => { const z = g.map((i) => at(last, i)[2]), a = Math.min(...z); return g.filter((_, k) => z[k] < a + 0.006); }), high = groups.map((g) => { const z = g.map((i) => at(last, i)[2]), a = Math.max(...z); return g.filter((_, k) => z[k] > a - 0.006); });
    const mean = (s, list) => { const q = [0, 0, 0]; for (const i of list) { const v = at(s, i); for (let k = 0; k < 3; k++) q[k] += v[k] / list.length; } return q; }, X = [0, 0, 0];
    for (let s = 0; s < S; s++) {
      const to = s * n * 4, from = s * c.n * 4; p.set(c.p.subarray(from, from + c.n * 4), to); m.set(c.m.subarray(from, from + c.n * 4), to);
      const write = (i, q, d) => { for (let k = 0; k < 3; k++) { p[to + i * 4 + k] = Math.round(Math.max(-1, Math.min(1, q[k] / c.span)) * 32767); if (d) m[to + i * 4 + k] = Math.round(d[k] * 127); } };
      [...model, ...(ring ? [ring, ring] : []), tucked].forEach((m_, g) => m_.P.forEach((q, i) => write(put[g] + i, q.map((v) => v * FINER), m_.N[i])));
      const foot = []; runs.forEach((r, g) => {      // each link lies along the pull: from the top of its riser to the middle of its lines
        const base = mean(s, low[g]), up = mean(s, r.map((l) => l.at + 2 * (OLD - 1))), old = sub(mean(s, high[g]), base), z = unit(Math.hypot(...sub(up, base)) > 0.3 ? sub(up, base) : Math.hypot(...old) > 1e-4 ? old : [0, 0, 1]), x0 = [1, 0, 0], x = unit(sub(x0, z.map((v) => v * dot(x0, z)))), y = cross(z, x); seats.set([...base, ...z], s * 24 + g * 6);
        r.forEach((l, k) => { const f = model[g].foot(k); foot[lines.indexOf(l)] = base.map((v, i) => v + x[i] * f[0] + y[i] * f[1] + z[i] * f[2]); }); });
      lines.forEach((l, j) => { if (l.kind === BRAKE) { const q = mean(s, knots[l.side]).map((v) => Math.round(v / c.span * 32767) / 32767 * c.span); foot[j] = q; knot.set(q, s * 6 + l.side * 3); } });      // the brake line begins where its toggle ends: the same whole numbers, so nothing is left between them
      strings.forEach((l, j) => {
        const old = at(s, l.at), d = sub(foot[j], old), all = SHARE[l.kind], was = Array.from({ length: OLD }, (_, i) => at(s, l.at + i * 2)); feet[s].push(foot[j]);
        for (let i = 0; i < FINE; i++) { const t = NEAR[i] * (OLD - 1), a = Math.min(OLD - 2, Math.floor(t)), f = t - a, w = l.share[i][0]; for (let k = 0; k < 3; k++) X[k] = was[a][k] * (1 - f) + was[a + 1][k] * f + d[k] * w; const q = i ? X : foot[j], along = unit(sub(was[a + 1], was[a]).map((v, k) => v + (k === 2 ? 1e-9 : 0))); write(l.fine + i * 2, q, along); write(l.fine + i * 2 + 1, q, along); }
        for (let i = OLD; i < all.length; i++) { const q = at(s, l.at + i * 2).map((v, k) => v + d[k] * all[i][0]); write(l.at + i * 2, q); write(l.at + i * 2 + 1, q); } });
      if (rest && s % 6 === 5) await rest();
    }
    return { ...c, n, p, m, c: col, e, tri: n > 65535 ? Uint32Array.from(tri) : Uint16Array.from(tri), fitted: kind, strings, feet, seats, knot, links: { from: put[0], to: o }, ring: soft ? RING : null, long: (soft ? SOFT : HARD).long };
  }
  /** Where each link is, a share f of the way from stage i to the next, and which way it points: front left, back left, front right, back right. */
  const seatsAt = (c, i, f) => { const P = [], Z = []; for (let g = 0; g < 4; g++) { const v = Array.from({ length: 6 }, (_, k) => c.seats[i * 24 + g * 6 + k] * (1 - f) + c.seats[Math.min(c.stages - 1, i + 1) * 24 + g * 6 + k] * f); P.push(...v.slice(0, 3)); Z.push(...unit(v.slice(3))); } return [P, Z]; };
  /** Where the top of a toggle is in the file, a share f of the way from stage i to the next: what the shader gives the brake line's first point. */
  const knotAt = (c, i, f) => Array.from({ length: 6 }, (_, k) => c.knot[i * 6 + k] * (1 - f) + c.knot[Math.min(c.stages - 1, i + 1) * 6 + k] * f);
  /* A toggle in his fist turns about it until it lines up with its line's pull; its top is KNOT, and there the line begins. All in the wing's frame. knot: from the file; hand: how far his hand has moved it; toward: what the line goes to next.
     Gives [the turn, where the top of the toggle is] */
  function leads(knot, hand, side, toward, much = 1) {
    const g = [side * GRIP[0], GRIP[1], GRIP[2]], arm = sub(knot, g), l = Math.hypot(...arm), a = unit(arm), at = g.map((v, i) => v + hand[i]); let b = unit(sub(toward, at)); if (l < 0.02 || l > 0.2) return { q: [0, 0, 0, 1], g, top: knot.map((v, i) => v + hand[i]) };
    b = unit(a.map((v, i) => v + (b[i] - v) * much)); const c = cross(a, b), w = 1 + dot(a, b), m = Math.hypot(...c, w) || 1, q = w < 1e-3 ? [1, 0, 0, 0] : [c[0] / m, c[1] / m, c[2] / m, w / m]; return { q, g, at, arm, top: at.map((v, i) => v + b[i] * l) };
  }
  /* A back riser and the toggle stowed on it (Ric, 2027-01-01: "give an actual location for the toggles [...] the blender one actually has a spot for them"). In Blender's packed rig it lies flat along the back of the back riser, a strip 30 mm wide (riser() in tools/pack.py);
     here it does so under the canopy too, STOW: from and to how high, metres over his rings as the file ends. He takes hold of the riser above it, so it is under his hand.
     Pulled down, the riser above BEND[1] comes with his fist and what is below, down to BEND[0], goes slack and bows out behind him, as long as it was (land.js has the same sum: change them together) */
  const STOW = [0.315, 0.415], BEND = [0.18, 0.44], TOP = 0.507, STROKE = 0.15, FOOT = [0.148, 0.036], FACE = [0.956, 0.292], BOW = [0.291, 0.889, -0.354];      // FACE: which way is across the strap, his left and back: it is turned 17 degrees. BOW: which way it bows, square to itself
  const bows = (z, rear) => { const l = BEND[1] - BEND[0], t = Math.min(1, Math.max(0, (z - BEND[0]) / l)), c = l - STROKE * rear; return [STROKE * rear * t, c * (Math.max(0, l / c - 1) / 1.33) ** 0.64 * Math.sin(Math.PI * t)]; };
  /** Where a stowed toggle lies. rest, up and out: its top, and which way are up along it and out from the riser, before he pulls that; top: where its top is with the riser `rear` of the way down. land.js bends the whole of it with the riser. seat: where its riser ends, before he pulls it; side: 1 his left */
  function stows(seat, side, rear = 0) {
    const foot = [side * FOOT[0], FOOT[1], BEND[0]], at = (z) => { const t = (z - BEND[0]) / (TOP - BEND[0]); return [foot[0] + (seat[0] - foot[0]) * t, foot[1] + (seat[1] - 0.003 - foot[1]) * t, foot[2] + (seat[2] - foot[2]) * t]; };
    const top = at(STOW[1]), up = unit(sub(top, at(STOW[0]))), f = [side * FACE[0], FACE[1], 0], x = unit(f.map((v, i) => v - up[i] * dot(up, f))), b = [0, 1, 0].map((v, i) => v - up[i] * up[1]), k = dot(b, x), out = unit(b.map((v, i) => v - x[i] * k)); const rest = top.map((v, i) => v + out[i] * 0.0065), [drop, bow] = bows(rest[2], rear); return { rest, top: [rest[0] + side * BOW[0] * bow, rest[1] + BOW[1] * bow, rest[2] + BOW[2] * bow - drop], up, out };
  }
  /** Between two of those, turning about his fist: the top is worked out from the turn, so the two can't differ. */
  function mixed(a, b, f) { if (f <= 0 || a === b) return a; const s = a.q[0] * b.q[0] + a.q[1] * b.q[1] + a.q[2] * b.q[2] + a.q[3] * b.q[3] < 0 ? -1 : 1, q = unit(a.q.map((v, i) => v + (b.q[i] * s - v) * f)), [x, y, z, w] = q, v = a.arm; if (!v) return a; const t = [2 * (y * v[2] - z * v[1]), 2 * (z * v[0] - x * v[2]), 2 * (x * v[1] - y * v[0])]; return { ...a, q, top: a.at.map((o, i) => o + v[i] + w * t[i] + [y * t[2] - z * t[1], z * t[0] - x * t[2], x * t[1] - y * t[0]][i]) }; }
  return { fit, stows, bows, mixed, knotAt, seatsAt, leads, build, KNOT, GRIP, RING, HARD, SOFT, FINE, SHARE };
})();
if (typeof module === "object") module.exports = Links;
