"use strict";
/* The good guy: his files, and how he stands at any moment. No page and no graphics in here; land.js draws him, body.js says what he is doing.

   Everything in person/ is made from his Blender files by tools/light.py and tools/togame.py, never by hand. moves.bin holds each move as every bone's turn from
   his rest pose, seen from the bone it hangs from (metres, Z up, he faces -Y, his left is +X), 30 frames a second. So moves can be mixed with one another, and a new version
   of one is a new file and nothing else. Climbing is not in it yet (Ric, 2026-12-30: "climbing is the only thing i want you to hold off on"). */
const Person = (() => {
  const TYPES = { i1: Int8Array, u1: Uint8Array, i2: Int16Array, u2: Uint16Array, u4: Uint32Array, f4: Float32Array };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const conj = (q) => [-q[0], -q[1], -q[2], q[3]], turn = (q, v) => { const [x, y, z, w] = q, a = 2 * (y * v[2] - z * v[1]), b = 2 * (z * v[0] - x * v[2]), c = 2 * (x * v[1] - y * v[0]); return [v[0] + w * a + y * c - z * b, v[1] + w * b + z * a - x * c, v[2] + w * c + x * b - y * a]; };
  const about = (axis, a) => { const s = Math.sin(a / 2), l = Math.hypot(...axis) || 1; return [axis[0] * s / l, axis[1] * s / l, axis[2] * s / l, Math.cos(a / 2)]; };
  const slerp = (a, b, t) => { const s = a[0] * b[0] + a[1] * b[1] + a[2] * b[2] + a[3] * b[3] < 0 ? -1 : 1, q = [0, 1, 2, 3].map((i) => mix(a[i], b[i] * s, t)), l = Math.hypot(...q); return q.map((v) => v / l); };
  const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  /** The shortest turn that brings a to b. */
  const between = (a, b) => { const c = cross(a, b), w = Math.hypot(...a) * Math.hypot(...b) + dot(a, b), l = Math.hypot(...c, w); return l < 1e-9 ? [0, 0, 0, 1] : [c[0] / l, c[1] / l, c[2] / l, w / l]; };

  /** A .bin, already unzipped: its list and its arrays by name (tools/togame.py writes them). */
  function unpack(buf) {
    const n = new DataView(buf).getUint32(0, true), info = JSON.parse(new TextDecoder().decode(new Uint8Array(buf, 4, n))), out = { info };
    for (const [k, [t, size, at]] of Object.entries(info.arrays)) out[k] = Object.assign(new TYPES[t](buf, 4 + n + at, size.reduce((a, b) => a * b, 1)), { size }); return out;
  }
  const fetched = async (dir, f, got) => unpack(await new Response((await bring(dir, f + (typeof VERSION === "string" ? VERSION : ""), got)).body.pipeThrough(new DecompressionStream("gzip"))).arrayBuffer());

  /** Him, his packs, his pictures and his moves. The canopies are bigger and come later, with canopy(). */
  async function load(dir, got) {
    const pic = async (f) => createImageBitmap(await (await bring(dir, f + ".webp", got)).blob(), { colorSpaceConversion: "none", premultiplyAlpha: "none" });
    const [guy, moves, paint, bend] = await Promise.all([fetched(dir, "guy.bin", got), fetched(dir, "moves.bin", got), Promise.all(["skin", "pants", "shirt", "shoe", "hair", "face"].map(pic)), Promise.all(["skin-bend", "pants-bend", "shirt-bend", "shoe-bend", "weave-bend"].map(pic))]);
    return { guy, moves, paint, bend };
  }
  /** One way of opening: every stage of the canopy, put back together from what changed between them. */
  async function canopy(dir, way, source) {
    const c = await fetched(dir, `open_${way}.bin`), [k, , , n] = c.p.size, p = new Int16Array(k * n * 4), m = new Int8Array(k * n * 4);
    if (source && c.info.source !== source) throw new Error("Body and canopy exports differ; rebuild openings together.");
    for (let s = 0; s < k; s++) {
      for (let a = 0; a < 3; a++) { const o = (s * 3 + a) * 2 * n, l = (s * 3 + a) * n; for (let i = 0; i < n; i++) { const to = (s * n + i) * 4 + a, was = s ? to - n * 4 : -1; p[to] = (c.p[o + i] | (c.p[o + n + i] << 8)) + (s ? p[was] : 0); m[to] = (c.n[l + i] << 24 >> 24) + (s ? m[was] : 0); } }
      if (s % 6 === 5) await new Promise((r) => setTimeout(r, 0));          // he may be walking about meanwhile
    }
    label(p.subarray((k - 1) * n * 4), n, c.tri, c.c, c.info.span / 32767);
    return { way, n, stages: k, p, m, c: c.c, tri: c.tri, at: c.info.at, span: c.info.span };
  }
  /* Which part of the canopy each point is, kept in the fourth byte of its color, so land.js can bend each as it should: the file doesn't say. Points joined by triangles are one
     piece, and a piece is known by where it is on the open canopy (metres from the rings on his harness, Z up, his left +X, the tail +Y). */
  const PIECE = { cloth: 0, line: 1, brake: 2, still: 3, toggle: 4, slider: 5, bridle: 6, pilot: 7 };
  function label(p, n, tri, color, unit) {
    const up = new Int32Array(n).map((_, i) => i), root = (i) => { while (up[i] !== i) i = up[i] = up[up[i]]; return i; }, seen = new Map(), box = new Map();
    for (let i = 0; i < n; i++) { const k = `${p[i * 4]},${p[i * 4 + 1]},${p[i * 4 + 2]}`; if (seen.has(k)) up[root(i)] = root(seen.get(k)); else seen.set(k, i); }
    for (let i = 0; i < tri.length; i += 3) { up[root(tri[i])] = root(tri[i + 1]); up[root(tri[i + 1])] = root(tri[i + 2]); }
    for (let i = 0; i < n; i++) { const r = root(i); let b = box.get(r); if (!b) box.set(r, b = { lo: [99, 99, 99], hi: [-99, -99, -99] }); for (let a = 0; a < 3; a++) { const v = p[i * 4 + a] * unit; b.lo[a] = Math.min(b.lo[a], v); b.hi[a] = Math.max(b.hi[a], v); } }
    for (const b of box.values()) {
      const { lo, hi } = b, tall = hi[2] - lo[2]; b.is = lo[1] > 3 ? PIECE.pilot : lo[2] > 3.9 && hi[1] > 3 ? PIECE.bridle : lo[2] > 1.8 ? PIECE.cloth : lo[2] > 0.56 ? PIECE.slider : tall > 1 && lo[2] < 0.48 ? PIECE.brake : tall > 1 ? PIECE.line : lo[2] > 0.2 && hi[2] < 0.45 ? PIECE.toggle : PIECE.still;
    }
    for (let i = 0; i < n; i++) color[i * 4 + 3] = box.get(root(i)).is;
  }

  const PARTS = { pelvis: "pelvis", belly: "spine_02", chest: "spine_03", head: "head" }; for (const s of ["_l", "_r"]) for (const k of ["upperarm", "lowerarm", "hand", "thigh", "calf", "foot"]) PARTS[k + s] = k + s;      // the ragdoll's parts, and the bone each one is
  const FLOOR = 0.024, FPS = 30;                                             // how far the bottom of his shoes is below zero
  const HAND = { walk: { far: 2.92, speed: 1.4, down: 0.62 }, run: { far: 6.6, speed: 4.5, down: 0.27 } };      // metres he covers in a loop, so that his feet don't slide; the speed that is right for; the share of a stride a foot is down. The recorded moves bring their own (tools/mocap.py): these are for the hand-made ones

  /** Works out how he stands. A pose is { q: every bone's turn from the bone above it, t: where his pelvis is }. */
  function make(moves) {
    const { bones, parent, head, times, ring, gait: own = HAND } = moves.info, WALKS = own.walk.far, RUNS = own.run.far, WALK = own.walk.speed, RUN = own.run.speed, N = bones.length, id = Object.fromEntries(bones.map((b, i) => [b, i])), clips = {};
    for (const k in moves) if (k.endsWith(":q")) { const n = k.slice(0, -2), q = new Float32Array(moves[k].length); for (let i = 0; i < q.length; i++) q[i] = moves[k][i] / 32767; clips[n] = { q, t: moves[n + ":t"], n: moves[k].size[0] }; }
    const offset = head.map((h, i) => (parent[i] < 0 ? h : sub(h, head[parent[i]]))), fingers = bones.flatMap((b, i) => (/^(index|middle|ring|pinky|thumb)/.test(b) ? [i] : []));

    /** A move at a moment, counted in frames. A loop runs from its last frame into its first. */
    const at = (name, f, loops = true) => {
      const c = clips[name]; f = loops ? ((f % c.n) + c.n) % c.n : clamp(f, 0, c.n - 1); const a = Math.floor(f), b = loops ? (a + 1) % c.n : Math.min(a + 1, c.n - 1), w = f - a, q = new Array(N);
      for (let i = 0; i < N; i++) { const o = (a * N + i) * 4, e = (b * N + i) * 4; q[i] = slerp([c.q[o], c.q[o + 1], c.q[o + 2], c.q[o + 3]], [c.q[e], c.q[e + 1], c.q[e + 2], c.q[e + 3]], w); }
      return { q, t: [0, 1, 2].map((k) => mix(c.t[a * 3 + k], c.t[b * 3 + k], w)) };
    };
    const blend = (a, b, w) => (w <= 0 ? a : w >= 1 ? b : { q: a.q.map((q, i) => slerp(q, b.q[i], w)), t: a.t.map((v, i) => mix(v, b.t[i], w)) });
    // Standing: his arms and hands are the walk's as they pass his sides. The still pose has them held off him, with the fingers straight
    const still = at("stand", 0), left = at("walk", clips.walk.n * 27 / 64), right = at("walk", clips.walk.n * 11 / 64); bones.forEach((b, i) => { if (/^(clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/.test(b)) still.q[i] = (b.endsWith("_l") ? left : right).q[i]; });
    /** Bends some joints further: { bone: [about his left, about his back, about up] }, in radians. */
    const bent = (p, more) => { const q = p.q.slice(); for (const b in more) { const [x, y, z] = more[b], i = id[b]; q[i] = qmul(qmul(about([0, 0, 1], z || 0), qmul(about([0, 1, 0], y || 0), about([1, 0, 0], x || 0))), q[i]); } return { q, t: p.t }; };

    /** Every bone's own turn and move from the rest pose, all of him turned by `whole` about zero. */
    function solve(p, whole = [0, 0, 0, 1]) {
      const Q = new Array(N), H = new Array(N);
      for (let i = 0; i < N; i++) { const u = parent[i]; if (u < 0) { Q[i] = whole; H[i] = turn(whole, head[i]); } else { Q[i] = qmul(Q[u], p.q[i]); H[i] = i === id.pelvis ? turn(whole, p.t) : add(H[u], turn(Q[u], offset[i])); } }
      return { Q, H };
    }
    const move = (s, d) => { s.H = s.H.map((h) => add(h, d)); return s; };
    /** Takes everything from bone i outward round with it. */
    const swing = (s, i, q) => { const on = new Set([i]), c = s.H[i]; for (let k = i; k < N; k++) if (on.has(k) || on.has(parent[k])) { on.add(k); s.Q[k] = qmul(q, s.Q[k]); s.H[k] = add(c, turn(q, sub(s.H[k], c))); } };
    /** Puts an ankle where it is wanted, by the hip and the knee, and leaves the foot lying as it did, or turned by `tilt`. knee: how far his knee is turned out with it, radians. */
    function leg(s, side, to, tilt, knee = 0) {
      const a = id["thigh" + side], b = id["calf" + side], c = id["foot" + side], was = s.Q[c], ball = s.Q[id["ball" + side]], l1 = Math.hypot(...sub(s.H[b], s.H[a])), l2 = Math.hypot(...sub(s.H[c], s.H[b])), far = clamp(Math.hypot(...sub(to, s.H[a])), 0.3, (l1 + l2) * 0.998);
      const u = sub(s.H[b], s.H[a]), v = sub(s.H[c], s.H[b]); let axis = cross(u, v); if (Math.hypot(...axis) < 1e-4) axis = turn(s.Q[a], [1, 0, 0]);
      const now = Math.acos(clamp(dot(u, v) / l1 / l2, -1, 1)), then = Math.acos(clamp((far * far - l1 * l1 - l2 * l2) / (2 * l1 * l2), -1, 1)); swing(s, b, about(axis, then - now)); swing(s, a, between(sub(s.H[c], s.H[a]), sub(to, s.H[a]))); if (knee) swing(s, a, about(sub(s.H[a], s.H[c]), knee));
      s.Q[c] = tilt ? qmul(tilt, was) : was; const B = id["ball" + side]; s.Q[B] = tilt ? qmul(tilt, ball) : ball; s.H[B] = add(s.H[c], turn(s.Q[c], offset[B]));
    }
    /** Where his fist closes on something, from his wrist, in the hand's own frame. */
    const grips = Object.fromEntries(["_l", "_r"].map((s) => { const p = solve(at("open_belly", 1e4, false)), h = id["hand" + s], a = p.H[id["index_02" + s]], b = p.H[id["ring_02" + s]]; return [s, turn(conj(p.Q[h]), sub(a.map((v, i) => (v + b[i]) / 2), p.H[h]))]; }));
    const grip = (s, side) => add(s.H[id["hand" + side]], turn(s.Q[id["hand" + side]], grips[side]));
    /** Puts what his fist holds where it is wanted, by the shoulder and the elbow. pole: which way the elbow points from the line between shoulder and wrist. The hand goes with the forearm. */
    function arm(s, side, to, pole) {
      const a = id["upperarm" + side], b = id["lowerarm" + side], c = id["hand" + side], l1 = Math.hypot(...offset[b]), l2 = Math.hypot(...offset[c]);
      for (let k = 0; k < 9; k++) {
        const A = s.H[a], w = sub(sub(to, turn(s.Q[c], grips[side])), A), far = clamp(Math.hypot(...w), Math.abs(l1 - l2) + 0.03, (l1 + l2) * 0.995), l = Math.hypot(...w) || 1, d = w.map((v) => v / l), t = dot(pole, d); let u = sub(pole, d.map((v) => v * t)); const n = Math.hypot(...u) || 1; u = u.map((v) => v / n);
        const x = (l1 * l1 + far * far - l2 * l2) / (2 * far), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), E = d.map((v, i) => v * x + u[i] * y); swing(s, a, between(sub(s.H[b], A), E)); swing(s, b, between(sub(s.H[c], s.H[b]), sub(d.map((v, i) => A[i] + v * far), s.H[b])));
      }
    }
    /** The two lists the card wants: a point p of bone i goes to Q p + X. */
    const Qs = new Float32Array(N * 4), Xs = new Float32Array(N * 3);
    const lists = (s) => { for (let i = 0; i < N; i++) { Qs.set(s.Q[i], i * 4); Xs.set(sub(s.H[i], turn(s.Q[i], head[i])), i * 3); } return { Q: Qs, X: Xs }; };
    /** The same for the ragdoll's fifteen parts, to start it from. */
    const parts = (s) => { const o = {}; for (const k in PARTS) { const i = id[PARTS[k]]; o[k] = { q: s.Q[i], x: sub(s.H[i], turn(s.Q[i], head[i])) }; } return o; };
    /** And back: all of him from the ragdoll's parts. What it has no part for goes with its neighbours, and his fingers by how closed his fist is. */
    const open = still, shut = at("run", 0);
    function fromParts(B, fist = 0.3) {
      const Q = new Array(N), H = new Array(N), of = {}; for (const k in PARTS) of[PARTS[k]] = B[k].q;
      of.Root = B.pelvis.q; of.spine_01 = slerp(B.pelvis.q, B.belly.q, 0.5); of.neck_01 = slerp(B.chest.q, B.head.q, 0.5); for (const s of ["_l", "_r"]) { of["clavicle" + s] = B.chest.q; of["ball" + s] = B["foot" + s].q; }
      for (let i = 0; i < N; i++) { const u = parent[i]; Q[i] = of[bones[i]] || qmul(Q[u], slerp(open.q[i], shut.q[i], clamp(fist * 1.3, 0, 1))); H[i] = u < 0 ? [0, 0, 0] : i === id.pelvis ? add(turn(B.pelvis.q, head[i]), B.pelvis.x) : add(H[u], turn(Q[u], offset[i])); }
      return { Q, H };
    }
    /** A pose again, from where every bone is, for someone who faces `whole`. */
    const posed = (s, whole) => ({ q: s.Q.map((q, i) => (parent[i] < 0 ? [0, 0, 0, 1] : i === id.pelvis ? qmul(conj(whole), q) : qmul(conj(s.Q[parent[i]]), q))), t: turn(conj(whole), s.H[id.pelvis]) });
    /** Where the middle of the two big rings on his harness is: his canopy hangs from there. */
    const rings = (s) => { const i = id.spine_03; return add(s.H[i], turn(s.Q[i], sub(ring, head[i]))); };

    /** How he goes at a speed: how much of it is the run, how long his steps are (1 is the made move's own), and the metres he covers in a loop. Slower is shorter steps and
        fewer of them, as people do it, and not the same long steps in slow motion. The change from walk to run is quick: nobody does half of each. */
    const gait = (speed) => { const run = ease((speed - 1.9) / 0.6), w = Math.min(1.1, Math.sqrt(speed / WALK)), r = Math.min(1.06, (speed / RUN) ** 0.8); return { run, size: mix(w, r, run), loop: Math.max(0.05, mix(WALKS * w, RUNS * r, run)) }; };
    const legs = new Set(["pelvis", "thigh", "calf", "foot", "ball"].flatMap((k) => bones.flatMap((b, i) => (b.startsWith(k) ? [i] : []))));
    /** On his feet. phase: how far through a loop, by metres covered and never the clock. */
    const going = (g, phase, time) => {
      const size = Math.min(1, g.size), b = Math.sin(time * 1.5), look = Math.sin(time * 0.43) + 0.6 * Math.sin(time * 0.19 + 1), on = Math.sin(time * 0.52) + 0.5 * Math.sin(time * 0.23 + 2), idle = 1 - size; let p = null;
      if (size < 1) { p = bent(still, { pelvis: [0, 0.022 * on * idle, 0.02 * look * idle], spine_01: [0, -0.02 * on * idle], spine_02: [-0.008 - 0.008 * b], spine_03: [-0.008 * b, -0.01 * on * idle, 0.012 * look], head: [0.012 * b, 0, 0.09 * look * idle], upperarm_l: [0, 0.012 * b], upperarm_r: [0, -0.012 * b] }); p.t = [p.t[0] + 0.017 * on * idle, p.t[1], p.t[2] - 0.004 * Math.abs(on) * idle]; }      // he breathes, looks about, and rests on one leg and then the other
      if (size > 0) { let w = g.run < 1 ? at("walk", phase * clips.walk.n) : null; if (g.run > 0) { const r = at("run", phase * clips.run.n); w = w ? blend(w, r, g.run) : r; } p = p ? { q: p.q.map((q, i) => slerp(q, w.q[i], legs.has(i) ? size : mix(size, 1, g.run))), t: p.t.map((v, i) => mix(v, w.t[i], size)) } : w; }      // running slowly shortens his steps, but his arms still run
      return p;
    };
    return { N, id, at, blend, bent, solve, move, leg, arm, grip, swing, lists, parts, fromParts, posed, rings, going, gait, offset, head, legs: Math.hypot(...offset[id.calf_l]) + Math.hypot(...offset[id.foot_l]), WALKS, RUNS, DOWN: [own.walk.down, own.run.down], clips, times, FPS };
  }
  return { load, canopy, PIECE, unpack, make, FLOOR, qmul, turn, about, slerp, between, conj, ease };
})();
if (typeof module === "object") module.exports = Person;
