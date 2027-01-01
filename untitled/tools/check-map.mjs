/* Looks over every cliff on a map for faults, so nobody has to (Ric, 2026-12-30: "there is lots of errors in the maps right now and i dont
   want to have to go over every cliff that would take forever"). It only looks: it changes nothing.

     node untitled/tools/check-map.mjs                     a minute's worth of cliffs from all over the map, in cubes of 69 cm
     node untitled/tools/check-map.mjs --minutes 5         more of them. Cliffs come in a shuffled order, the same every time, so wherever it stops is a fair sample
     node untitled/tools/check-map.mjs --all               every cliff: about two hours with the whole computer busy
     node untitled/tools/check-map.mjs --needles           every needle point on the map (the survey says where to look, so it is quick)
     node untitled/tools/check-map.mjs --at 22400,15200,300   everything within 300 m of a place (metres from the map's northwest corner)
     node untitled/tools/check-map.mjs --cell 0.171875     finer cubes, as they are drawn near you (slow: use it with --at or as a sample)
     node untitled/tools/check-map.mjs --out faults.json   keeps every fault found
     UNTITLED_ROCK=<file> node ...                         with another copy of rock.js, to compare
     node untitled/tools/check-map.mjs --test              plants faults in a plain sheet and sees that each is found

   The triangles are the game's own, from rock.js. jobFor() here is land.js's: change both or neither. What each fault means, and what
   the check cannot see, is in README.md, "The checker". */
import { Worker, isMainThread, parentPort, workerData } from "node:worker_threads";
import { readFileSync, writeFileSync } from "node:fs";
import { gunzipSync, inflateSync } from "node:zlib";
import { availableParallelism } from "node:os";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const ROCK = createRequire(import.meta.url)(process.env.UNTITLED_ROCK || "../rock.js"), DIR = new URL("../maps/moab/", import.meta.url), N = 64;

// How bad a thing has to be before it counts. Chosen by looking, not measured from anything
const LIMIT = { spike: 12, tip: 7, trench: 0.8, trenchLong: 5, teeth: 8, skin: 0.7, stone: 0.35 };
const TELL = {
  floating: "rock joined to nothing (some of it is out of sight behind other rock)", hole: "a hole in the surface", seam: "two tiles that do not meet", spike: "a tower that comes to a needle point", lip: "a lip along a rim with a trench behind it",
  ditch: "a ditch along the foot of a wall", teeth: "a ragged, saw-toothed patch", skin: "a thin sheet standing off the wall", stone: "a loose stone in the air",
};

// --- the map, without a browser
function png(file) {                                               // plain 8 bit pictures, which is all stitch.py writes
  const b = readFileSync(new URL(file, DIR)), parts = []; let w = 0, h = 0, k = 0;
  for (let i = 8; i < b.length; ) { const n = b.readUInt32BE(i), type = b.toString("latin1", i + 4, i + 8), d = b.subarray(i + 8, i + 8 + n); if (type === "IHDR") { w = d.readUInt32BE(0); h = d.readUInt32BE(4); k = { 0: 1, 2: 3, 6: 4 }[d[9]]; if (d[8] !== 8 || !k || d[12]) throw new Error(file + ": a kind of PNG this cannot read"); } else if (type === "IDAT") parts.push(d); i += n + 12; }
  const raw = inflateSync(Buffer.concat(parts)), row = w * k, o = new Uint8Array(new SharedArrayBuffer(row * h));
  for (let j = 0; j < h; j++) { const f = raw[j * (row + 1)]; for (let i = 0; i < row; i++) { const a = i >= k ? o[j * row + i - k] : 0, u = j ? o[(j - 1) * row + i] : 0, c = i >= k && j ? o[(j - 1) * row + i - k] : 0, p = a + u - c, pa = Math.abs(p - a), pb = Math.abs(p - u), pc = Math.abs(p - c); o[j * row + i] = raw[j * (row + 1) + 1 + i] + [0, a, u, (a + u) >> 1, pa <= pb && pa <= pc ? a : pb <= pc ? u : c][f]; } }
  return { w, h, k, d: o };
}
function load() {
  const info = JSON.parse(readFileSync(new URL("map.json", DIR), "utf8")), { width: W, height: H, base, step } = info, n = W * H, raw = gunzipSync(readFileSync(new URL("heights.bin", DIR))), z = new Float32Array(new SharedArrayBuffer(n * 4)), above = new Int32Array(W);
  if (raw.length !== n * 2) throw new Error("heights.bin is the wrong size");
  for (let r = 0, i = 0; r < H; r++) for (let c = 0, run = 0; c < W; c++, i++) { const u = raw[i] | (raw[n + i] << 8); run += (u >>> 1) ^ -(u & 1); above[c] += run; z[i] = base + above[c] * step; }
  return { info, z, rock: png("rock.png"), lift: png("lift.png"), marks: png("marks.png") };
}
const mir = (v, m) => { v = ((v % (2 * m)) + 2 * m) % (2 * m); return v < m ? v : 2 * m - 1 - v; };
function mapOf({ info, z, rock, lift, marks }) {
  const { width: W, height: H, spacing: CELL } = info, size = [W * CELL, H * CELL], at = (c, r) => z[mir(r, H) * W + mir(c, W)];
  const height = (x, y) => { const u = x / CELL - 0.5, v = y / CELL - 0.5, c = Math.floor(u), r = Math.floor(v), a = u - c, b = v - r; return (at(c, r) * (1 - a) + at(c + 1, r) * a) * (1 - b) + (at(c, r + 1) * (1 - a) + at(c + 1, r + 1) * a) * b; };
  const grey = (p) => (x, y, ch = 0) => { const u = (x / size[0]) * p.w - 0.5, v = (y / size[1]) * p.h - 0.5, i = Math.floor(u), j = Math.floor(v), f = u - i, t = v - j, q = (a, b) => p.d[(mir(b, p.h) * p.w + mir(a, p.w)) * p.k + ch]; return (q(i, j) * (1 - f) + q(i + 1, j) * f) * (1 - t) + (q(i, j + 1) * (1 - f) + q(i + 1, j + 1) * f) * t; };
  const rockAt = grey(rock), liftAt = grey(lift), markAt = grey(marks), forms = info.forms || [], slicks = forms.filter((F) => F.slick).map((F) => [F.x, F.z, F.slick]); for (const F of forms) F.r = Math.max(...F.out.map((p) => Math.abs(p[0]))) + 6;
  const jobFor = (x, z0, cell, extra, n = N) => {
    const s = cell * n, m = Math.max(4 * cell, extra) + 8 * CELL, i0 = Math.floor((x - m) / CELL), j0 = Math.floor((z0 - m) / CELL), pw = Math.ceil((s + 2 * m) / CELL) + 4, h = new Float32Array(pw * pw);
    for (let j = 0, q = 0; j < pw; j++) for (let i = 0; i < pw; i++, q++) h[q] = at(i0 + i, j0 + j);
    const cs = [[x, z0], [x + s, z0], [x, z0 + s], [x + s, z0 + s]], k = cs.map(([a, b]) => { const r = [0, 1, 2].map((c) => rockAt(a, b, c) / 255), o = Math.max(0, 1 - r[0] - r[1] - r[2]), t = o + r[0] + r[1] + r[2]; return [o / t, r[0] / t, r[1] / t, r[2] / t]; });
    const stand = forms.filter((F) => F.x + F.r > x - m && F.x - F.r < x + s + m && F.z + F.r > z0 - m && F.z - F.r < z0 + s + m);
    return { forms: stand.length ? stand : null, slicks, x, z: z0, y: Math.round(height(x + s / 2, z0 + s / 2)), cell, n, h, pw, px: (i0 + 0.5) * CELL, pz: (j0 + 0.5) * CELL, gap: CELL, rk: [0, 1, 2, 3].map((c) => k.map((v) => v[c])), lift: cs.map(([a, b]) => liftAt(a, b) * 2 - 256) };
  };
  const NAMES = ["Canyons", "Arches", "Castle Valley and the Fishers", "Indian Creek"], place = (x, y) => { const r = [0, 1, 2].map((c) => rockAt(x, y, c) / 255), k = [1 - r[0] - r[1] - r[2], ...r]; return NAMES[k.indexOf(Math.max(...k))]; };
  return { W, H, CELL, size, at, height, jobFor, place, forms, markAt, layer: (x, y, h) => h - (liftAt(x, y) * 2 - 256) };
}

// --- looking at a mesh. Everything is in metres from the tile's corner; ground(x, z) is the survey's height there, against the same zero
const EMPTY = -1;
function linksOf(tri, count) {                                      // for each side of each triangle, the triangle over it: -1 where there is none
  let bits = 1; while (bits < tri.length * 2) bits <<= 1; const slot = new Int32Array(bits).fill(EMPTY), next = (e) => (e % 3 === 2 ? e - 2 : e + 1), over = new Int32Array(tri.length).fill(EMPTY), key = (a, b) => (Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) & (bits - 1);
  for (let e = 0; e < tri.length; e++) { let k = key(tri[e], tri[next(e)]); while (slot[k] !== EMPTY) k = (k + 1) & (bits - 1); slot[k] = e; }
  for (let e = 0; e < tri.length; e++) { const a = tri[next(e)], b = tri[e]; let k = key(a, b); while (slot[k] !== EMPTY) { const o = slot[k]; if (tri[o] === a && tri[next(o)] === b) { over[e] = (o / 3) | 0; break; } k = (k + 1) & (bits - 1); } }
  return over;
}
/** The separate pieces of a mesh: which each corner is in, and for each its size, whether it runs off the tile, and the room inside it (less than 0: a cave shut inside the rock). */
function piecesOf(pos, tri, S) {
  const count = pos.length / 3, root = new Int32Array(count).map((_, i) => i), find = (i) => { while (root[i] !== i) { root[i] = root[root[i]]; i = root[i]; } return i; }, all = new Map();
  for (let i = 0; i < tri.length; i += 3) { const a = find(tri[i]); root[find(tri[i + 1])] = a; root[find(tri[i + 2])] = a; }
  for (let i = 0; i < tri.length; i += 3) {
    const r = find(tri[i]); let p = all.get(r); if (!p) all.set(r, (p = { r, tris: 0, room: 0, off: false, lo: [1e9, 1e9, 1e9], hi: [-1e9, -1e9, -1e9], any: tri[i] })); p.tris++; const v = [0, 1, 2].map((k) => { const q = tri[i + k] * 3; return [pos[q], pos[q + 1], pos[q + 2]]; }), [a, b, c] = v, o = pos[p.any * 3], u = pos[p.any * 3 + 1], w = pos[p.any * 3 + 2];
    for (const t of v) for (let k = 0; k < 3; k++) { if (t[k] < p.lo[k]) p.lo[k] = t[k]; if (t[k] > p.hi[k]) p.hi[k] = t[k]; }
    const x1 = a[0] - o, y1 = a[1] - u, z1 = a[2] - w, x2 = b[0] - o, y2 = b[1] - u, z2 = b[2] - w, x3 = c[0] - o, y3 = c[1] - u, z3 = c[2] - w; p.room += (x1 * (y2 * z3 - z2 * y3) - y1 * (x2 * z3 - z2 * x3) + z1 * (x2 * y3 - y2 * x3)) / 6;
  }
  for (const p of all.values()) p.off = p.lo[0] < 0 || p.lo[2] < 0 || p.hi[0] > S || p.hi[2] > S;
  return { find, all: [...all.values()].sort((a, b) => b.tris - a.tris) };
}
const middle = (p) => [0, 1, 2].map((k) => (p.lo[k] + p.hi[k]) / 2);
/** Points close together made one fault: how many there were, how far they run, and where the worst of them is. */
function gather(list, gap) {
  const left = new Map(), key = (p) => p.map((v) => Math.floor(v / gap)); list.forEach((q) => { const k = key(q.p).join(); left.has(k) ? left.get(k).push(q) : left.set(k, [q]); }); const out = [];
  for (const k0 of [...left.keys()]) { if (!left.has(k0)) continue; const open = [k0], got = []; while (open.length) { const k = open.pop(), h = left.get(k); if (!h) continue; left.delete(k); got.push(...h); const [a, b, c] = k.split(",").map(Number); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let l = -1; l < 2; l++) open.push([a + i, b + j, c + l].join()); }
    const worst = got.reduce((a, b) => (b.bad > a.bad ? b : a)), long = Math.hypot(...[0, 1, 2].map((k) => { let a = 1e9, b = -1e9; for (const q of got) { a = Math.min(a, q.p[k]); b = Math.max(b, q.p[k]); } return b - a; })); out.push({ ...worst, n: got.length, long }); }
  return out;
}
function look(m, S, cell, ground) {
  const { pos, tri } = m, faults = [], add = (kind, p, bad, more) => faults.push({ kind, p, bad, ...more }), T = tri.length / 3, over = linksOf(tri), inside = (x, z, by = 0) => x >= by && z >= by && x < S - by && z < S - by;
  const nor = new Float32Array(T * 3), area = new Float32Array(T); for (let t = 0; t < T; t++) { const a = tri[t * 3] * 3, b = tri[t * 3 + 1] * 3, c = tri[t * 3 + 2] * 3, ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2], vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2], x = uy * vz - uz * vy, y = uz * vx - ux * vz, z = ux * vy - uy * vx, l = Math.hypot(x, y, z) || 1e-9; nor[t * 3] = x / l; nor[t * 3 + 1] = y / l; nor[t * 3 + 2] = z / l; area[t] = l / 2; }
  // out from the rock, a blade; folded in, it is only the back of a crack, and every crack has those
  const juts = (t, o) => { let d = 0; for (let k = 0; k < 3; k++) d += nor[t * 3 + k] * (pos[tri[o * 3] * 3 + k] + pos[tri[o * 3 + 1] * 3 + k] + pos[tri[o * 3 + 2] * 3 + k] - pos[tri[t * 3] * 3 + k] - pos[tri[t * 3 + 1] * 3 + k] - pos[tri[t * 3 + 2] * 3 + k]); return d < 0; };
  // holes: a side with no triangle over it, anywhere but the tile's own edge. Teeth: two good-sized triangles folded back on each other
  const open = [], fold = [];
  for (let e = 0; e < tri.length; e++) {
    const a = tri[e] * 3, t = (e / 3) | 0; if (over[e] < 0) { if (inside(pos[a], pos[a + 2])) open.push({ p: [pos[a], pos[a + 1], pos[a + 2]], bad: 1 }); continue; }
    const o = over[e]; if (o < t || !inside(pos[a], pos[a + 2])) continue; const small = cell * cell * 0.12; if (area[t] > small && area[o] > small && nor[t * 3] * nor[o * 3] + nor[t * 3 + 1] * nor[o * 3 + 1] + nor[t * 3 + 2] * nor[o * 3 + 2] < -0.35 && juts(t, o)) fold.push({ p: [pos[a], pos[a + 1], pos[a + 2]], bad: 1 });
  }
  for (const q of gather(open, cell * 2)) add("hole", q.p, q.long, { long: q.long });
  for (const q of gather(fold, cell * 2)) if (q.n >= LIMIT.teeth) add("teeth", q.p, q.n, { long: q.long });
  // pieces on their own. One that runs off the tile may be joined to the rest out there: the caller looks again with more round it (doubt)
  const { find, all } = piecesOf(pos, tri, S), whole = new Map(), spot = (a, b, c) => Math.floor(a / cell) + "," + Math.floor(b / cell) + "," + Math.floor(c / cell); if (all.length > 1) for (const v of new Set(tri)) if (find(v) === all[0].r) whole.set(spot(pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]), 1);
  // a piece stuck in a crack has rock close by on most sides, and nobody could tell it from one that is joined on
  const wedged = (p) => { let n = 0, by = 0; for (const v of new Set(tri)) { if (find(v) !== p.r) continue; n++; const [a, b, c] = [pos[v * 3], pos[v * 3 + 1], pos[v * 3 + 2]]; near: for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (whole.has(spot(a + i * cell, b + j * cell, c + k * cell))) { by++; break near; } } return by > n * 0.4; };
  for (const p of all.slice(1)) { const c = middle(p); if (wedged(p)) continue; if (!p.off && p.room < 0) continue; if (p.off && !inside(c[0], c[2], -cell * 2)) continue; add("floating", [...c], Math.hypot(...[0, 1, 2].map((k) => p.hi[k] - p.lo[k])), { doubt: p.off, at: [0, 1, 2].map((k) => pos[p.any * 3 + k]) }); }
  // the land seen from above: the highest the mesh gets over each square
  const g = Math.max(cell, 0.34375), w = Math.floor(S / g), top = new Float32Array(w * w).fill(-1e9); for (let i = 0; i < pos.length; i += 3) { const a = Math.floor(pos[i] / g), b = Math.floor(pos[i + 2] / g); if (a >= 0 && b >= 0 && a < w && b < w && pos[i + 1] > top[b * w + a]) top[b * w + a] = pos[i + 1]; }
  const high = (x, z) => { const a = Math.floor(x / g), b = Math.floor(z / g); return a < 0 || b < 0 || a >= w || b >= w || top[b * w + a] < -1e8 ? null : top[b * w + a]; };
  // needles: a summit with a long drop all round, and next to nothing of it a few metres down
  const r = Math.ceil(3 / g); for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) {
    const h = top[b * w + a]; if (h < -1e8) continue; let best = true; for (let j = -r; j <= r && best; j++) for (let i = -r; i <= r; i++) { const A = a + i, B = b + j; if (A < 0 || B < 0 || A >= w || B >= w) continue; const v = top[B * w + A]; if (v > h || (v === h && (j < 0 || (j === 0 && i < 0)))) { best = false; break; } } if (!best) continue;
    const x = (a + 0.5) * g, z = (b + 0.5) * g; let falls = 0, drop = 1e9; for (let k = 0; k < 12; k++) { const d = h - ground(x + Math.cos(k * 0.5236) * 11, z + Math.sin(k * 0.5236) * 11); if (d > LIMIT.spike) falls++; drop = Math.min(drop, d); } if (falls < 10) continue;
    const seen = new Set([b * w + a]), go = [[a, b]]; let edge = false; while (go.length && seen.size < 4000) { const [A, B] = go.pop(); for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const X = A + i, Z = B + j, q = Z * w + X; if (X < 0 || Z < 0 || X >= w || Z >= w) { edge = true; continue; } if (!seen.has(q) && top[q] > h - 3) { seen.add(q); go.push([X, Z]); } } }
    if (!edge && seen.size * g * g < LIMIT.tip) add("spike", [x, h, z], LIMIT.tip / (seen.size * g * g), { drop: Math.round(drop), tip: seen.size * g * g });
  }
  // lips and ditches: a dip across the fall of the land, where the survey has none within a few metres
  const hollow = (x, z, ux, uz) => { const v = []; for (let t = -9; t <= 9; t++) v.push(ground(x + ux * t * 0.75, z + uz * t * 0.75)); for (let i = 5; i < 14; i++) if (Math.min(Math.max(...v.slice(i - 5, i)), Math.max(...v.slice(i + 1, i + 6))) - v[i] > 0.3) return true; return false; };
  const dips = []; for (let b = 0; b < w; b++) for (let a = 0; a < w; a++) {
    const h = top[b * w + a]; if (h < -1e8) continue; const x = (a + 0.5) * g, z = (b + 0.5) * g, gx = ground(x + 5.5, z) - ground(x - 5.5, z), gz = ground(x, z + 5.5) - ground(x, z - 5.5), l = Math.hypot(gx, gz); if (l < 7) continue;
    const ux = gx / l, uz = gz / l, here = ground(x, z), most = (s, f) => { let v = -1e9; for (let t = 1; t <= 4.2; t += 0.8) { const q = f(x + ux * t * s, z + uz * t * s); if (q === null) return null; v = Math.max(v, q); } return v; };
    const dn = most(-1, high); if (dn === null || dn - h < LIMIT.trench) continue; const up = most(1, high); if (up === null || up - h < LIMIT.trench) continue; if (hollow(x, z, ux, uz)) continue; const bad = Math.min(dn, up) - h; if (bad < LIMIT.trench) continue;      // the survey dips there too: a gully
    let hi = here, lo = here; for (let t = 2; t <= 16; t += 2) { hi = Math.max(hi, ground(x + ux * t, z + uz * t)); lo = Math.min(lo, ground(x - ux * t, z - uz * t)); } const up1 = (here - lo) / Math.max(1, hi - lo); dips.push({ p: [x, h, z], bad, kind: up1 > 0.6 ? "lip" : up1 < 0.4 ? "ditch" : null });
  }
  for (const kind of ["lip", "ditch"]) for (const q of gather(dips.filter((d) => d.kind === kind), g * 1.5)) if (q.long >= LIMIT.trenchLong) add(kind, q.p, q.bad, { long: q.long });
  // how much shape a wall has: patches 11 m across, against the smoothest curved sheet through them
  const patch = new Map(); for (let t = 0; t < T; t++) { if (Math.abs(nor[t * 3 + 1]) > 0.45) continue; const a = tri[t * 3] * 3; if (!inside(pos[a], pos[a + 2])) continue; const k = [pos[a], pos[a + 1], pos[a + 2]].map((v) => Math.floor(v / 11)).join(); let p = patch.get(k); if (!p) patch.set(k, (p = [])); p.push(t); }
  const walls = []; for (const list of patch.values()) {
    let A = 0, nx = 0, nz = 0, ny = 0; for (const t of list) { A += area[t]; nx += nor[t * 3] * area[t]; ny += nor[t * 3 + 1] * area[t]; nz += nor[t * 3 + 2] * area[t]; } const l = Math.hypot(nx, ny, nz); if (A < 60 || l < A * 0.8) continue; nx /= l; ny /= l; nz /= l; const f = Math.hypot(nx, nz), ax = -nz / f, az = nx / f, bx = ny * az, by = nz * ax - nx * az, bz = -ny * ax;
    const c = [0, 0, 0]; for (const t of list) for (let k = 0; k < 3; k++) c[k] += pos[tri[t * 3] * 3 + k] / list.length; const M = Array.from({ length: 6 }, () => new Float64Array(7)), pts = [];
    for (const t of list) { const i = tri[t * 3] * 3, x = pos[i] - c[0], y = pos[i + 1] - c[1], z = pos[i + 2] - c[2], u = (x * ax + z * az) / 5, v = (x * bx + y * by + z * bz) / 5, d = x * nx + y * ny + z * nz, B = [1, u, v, u * u, u * v, v * v]; pts.push([B, d]); for (let p = 0; p < 6; p++) { for (let q = 0; q < 6; q++) M[p][q] += B[p] * B[q]; M[p][6] += B[p] * d; } }
    for (let p = 0; p < 6; p++) { M[p][p] += 1e-6; for (let q = 0; q < 6; q++) if (q !== p) { const k = M[q][p] / M[p][p]; for (let s = p; s < 7; s++) M[q][s] -= k * M[p][s]; } } let e = 0; for (const [B, d] of pts) { let v = d; for (let p = 0; p < 6; p++) v -= (B[p] * M[p][6]) / M[p][p]; e += v * v; } e = Math.sqrt(e / pts.length); walls.push({ p: c, e, A });
  }
  return { faults, walls, find, all };
}

// --- one tile, all of it. `beside`: the tiles west and north of it, to see that they meet
function tile(map, x, z, cell, stones) {
  const S = cell * N, job = map.jobFor(x, z, cell, 0), m = ROCK.mesh(job), ground = (a, b) => map.height(x + a, z + b) - job.y, got = look(m, S, cell, ground), out = [], c = {}, solid = (px, py, pz, j = job) => { ROCK.column(j, px, pz, c); return ROCK.deep(c, py, j.cell); };
  let wide = null; for (const f of got.faults) {
    if (f.kind === "floating" && f.doubt) {                        // the same place in the middle of a tile twice the size. Gone there, or shut there, it holds on to nothing
      if (!wide) { const j = map.jobFor(x - S / 2, z - S / 2, cell, 0, N * 2), k = ROCK.mesh(j); wide = { j, k, ...piecesOf(k.pos, k.tri, S * 2) }; }
      const [a, b, d] = [f.at[0] + S / 2, f.at[1] + job.y - wide.j.y, f.at[2] + S / 2]; let near = -1, best = (cell * 0.8) ** 2; const { pos, tri } = wide.k; for (let e = 0; e < tri.length; e++) { const i = tri[e] * 3, q = (pos[i] - a) ** 2 + (pos[i + 1] - b) ** 2 + (pos[i + 2] - d) ** 2; if (q < best) { best = q; near = tri[e]; } }
      if (near >= 0) { const p = wide.all.find((q) => q.r === wide.find(near)); if (p === wide.all[0] || p.off || p.room < 0) continue; }
    }
    out.push(f);
  }
  // a sheet standing off the wall: straight in from the face there is rock, then air, then rock again
  const { pos, nor } = m, skins = []; for (let i = 0; i < pos.length / 3; i += Math.round(23 * Math.max(1, (0.6875 / cell) ** 2))) { const ny = nor[i * 4 + 1] / 127, l = Math.hypot(nor[i * 4], nor[i * 4 + 2]); if (Math.abs(ny) > 0.35 || !l) continue; const X = pos[i * 3], Y = pos[i * 3 + 1], Z = pos[i * 3 + 2]; if (X < 0 || Z < 0 || X >= S || Z >= S) continue; const ux = -nor[i * 4] / l, uz = -nor[i * 4 + 2] / l; let was = true, air = 0, mid = 0; for (let t = 0.3; t < 3; t += 0.3) { const d = solid(x + X + ux * t, job.y + Y, z + Z + uz * t); if (d < -0.05) { if (was && t > LIMIT.skin * 2) break; was = false; air += 0.3; mid = t - air / 2 + 0.15; } else if (!was) { if (d > 0.05 && air >= 0.3 && solid(x + X + ux * mid, job.y + Y + 0.9, z + Z + uz * mid) < 0 && solid(x + X + ux * mid, job.y + Y - 0.9, z + Z + uz * mid) < 0) skins.push({ p: [X, Y, Z], bad: air }); break; } } }
  for (const q of gather(skins, 4)) if (q.n >= 3) out.push({ kind: "skin", p: q.p, bad: q.bad, long: q.long });
  if (stones) {                                                    // loose boulders: is there rock under the foot of each?
    const s = map.jobFor(x, z, cell, 108), tier = 0; Object.assign(s, { tier, every: 8, cell, n: N, wet: (a, b) => map.markAt(a, b, 0) > 40 || map.markAt(a, b, 2) > 60 }); const fine = map.jobFor(x - 11, z - 11, 0.34375, 0, 192); ROCK.scatter(s).slice(0, 4).forEach(({ a }) => { for (let i = 0; i < a.length; i += 8) { const X = x + a[i], Y = s.y + a[i + 1], Z = z + a[i + 2], size = a[i + 3]; let gap = 1e9; for (const [p, q] of [[0, 0], [0.35, 0], [-0.35, 0], [0, 0.35], [0, -0.35]]) for (let t = 0; t < 4; t += 0.15) if (solid(X + p * size, Y - t, Z + q * size, fine) > 0) { gap = Math.min(gap, t); break; } if (gap > LIMIT.stone) out.push({ kind: "stone", p: [a[i], a[i + 1] + s.y - job.y, a[i + 2]], bad: Math.min(9, gap), size }); } });
  }
  const world = (p) => [x + p[0], job.y + p[1], z + p[2]]; return { faults: out.map(({ at, doubt, ...f }) => ({ ...f, p: world(f.p) })), walls: got.walls.map((q) => ({ e: q.e, A: q.A, p: world(q.p) })), m, y: job.y, tris: m.tri.length / 3 };
}
/** Do two tiles meet? Both draw a little past the line between them, so each corner of one near the line should have one of the other's on it. */
function meets(a, b, S, cell, way) {
  const at = way ? 2 : 0, near = (t, off) => { const o = []; for (let i = 0; i < t.m.pos.length; i += 3) { const v = t.m.pos[i + at] - off; if (Math.abs(v) < cell * 0.75) o.push([v, t.m.pos[i + 1] + t.y, t.m.pos[i + 2 - at]]); } return o; }, A = near(a, S), B = near(b, 0), box = new Map(), bad = [], key = (y, z) => Math.floor(y / cell) + "," + Math.floor(z / cell);
  for (const q of B) { const k = key(q[1], q[2]); box.has(k) ? box.get(k).push(q) : box.set(k, [q]); }
  for (const q of A) { if (Math.abs(q[0]) > cell * 0.4 || q[2] < 0 || q[2] > S) continue; let d = 1e9; const j = Math.floor(q[1] / cell), k = Math.floor(q[2] / cell); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (const r of box.get(j + u + "," + (k + v)) || []) d = Math.min(d, Math.hypot(q[0] - r[0], q[1] - r[1], q[2] - r[2])); if (d > cell * 0.6) bad.push({ p: [0, q[1], q[2]], bad: Math.min(9, d) }); }
  return gather(bad, cell * 2).filter((q) => q.n > 2);
}

// --- many tiles at once
if (!isMainThread && workerData?.data) {
  const map = mapOf(workerData.data), { cell } = workerData, S = cell * N;
  const told = (f) => { f.place = map.place(f.p[0], f.p[2]); f.layer = Math.round(map.layer(f.p[0], f.p[2], f.p[1])); f.form = map.forms.find((F) => Math.hypot(f.p[0] - F.x, f.p[2] - F.z) < F.r)?.name; f.p = f.p.map((v) => Math.round(v * 10) / 10); for (const k of ["bad", "long", "size", "tip"]) if (f[k] !== undefined) f[k] = Math.round(f[k] * 100) / 100; return f; };
  parentPort.on("message", ({ block, peaks: tops }) => {
    if (tops) return parentPort.postMessage(tops.map(([x, z]) => summit(map, x, z)).filter(Boolean).map(told));
    const done = new Map(), faults = [], walls = [], bad = []; let tris = 0;
    for (const [i, j] of block) {
      try {
        const t = tile(map, i * S, j * S, cell, true); tris += t.tris; faults.push(...t.faults); walls.push(...t.walls.map((q) => [q.e, q.A, map.place(q.p[0], q.p[2]), map.layer(...[q.p[0], q.p[2], q.p[1]])])); done.set(i + "," + j, t);
        const l = done.get(i - 1 + "," + j), u = done.get(i + "," + (j - 1)); if (l) for (const q of meets(l, t, S, cell, 0)) faults.push({ kind: "seam", p: [i * S, q.p[1], j * S + q.p[2]], bad: q.bad, long: q.long }); if (u) for (const q of meets(u, t, S, cell, 1)) faults.push({ kind: "seam", p: [i * S + q.p[2], q.p[1], j * S], bad: q.bad, long: q.long });
      } catch (e) { bad.push([i, j, e.message]); }
    }
    faults.forEach(told);
    parentPort.postMessage({ faults, walls, bad, tris, n: block.length });
  });
}

async function run(cell, minutes, at, file, needles, workers) {
  const data = load(), map = mapOf(data), S = cell * N, began = Date.now(), nx = Math.floor(map.size[0] / S), nz = Math.floor(map.size[1] / S), spot = at?.split(",").map(Number), blocks = new Map(); let count = 0;
  for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {       // a tile with a cliff in it, and only those
    if (spot && Math.hypot((i + 0.5) * S - spot[0], (j + 0.5) * S - spot[1]) > spot[2]) continue; const a = Math.max(1, Math.floor((i * S) / map.CELL)), b = Math.max(1, Math.floor((j * S) / map.CELL)), c = Math.min(map.W - 2, Math.ceil(((i + 1) * S) / map.CELL)), d = Math.min(map.H - 2, Math.ceil(((j + 1) * S) / map.CELL)); let steep = 0;
    for (let v = b; v <= d; v++) for (let u = a; u <= c; u++) steep = Math.max(steep, Math.hypot(map.at(u + 1, v) - map.at(u - 1, v), map.at(u, v + 1) - map.at(u, v - 1)) / (2 * map.CELL));
    if (steep < 1.1) continue; const k = Math.floor(i / 2) + "," + Math.floor(j / 2); blocks.has(k) ? blocks.get(k).push([i, j]) : blocks.set(k, [[i, j]]);
  }
  // blocks of 2 by 2 are kept whole, so that neighbours can be compared
  let list = [...blocks.entries()].map(([k, v]) => { const [a, b] = k.split(",").map(Number); return [(((Math.imul(a, 73856093) ^ Math.imul(b, 19349663)) >>> 0) % 9973) / 9973, v]; }).sort((a, b) => a[0] - b[0]).map((v) => v[1]); const every = list.reduce((s, v) => s + v.length, 0);
  if (needles) return points(map, data, file, workers, began);
  console.log(`${every} tiles of ${S} m have a cliff in them; looking at ${minutes < 1e9 ? `what ${minutes} minutes allow` : "all of them"}, in cubes of ${Math.round(cell * 100)} cm`);
  const faults = [], walls = [], broke = []; let tris = 0, said = 0;
  await Promise.all(Array.from({ length: Math.max(1, Math.min(list.length, workers)) }, () => new Promise((on, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { data, cell } }), next = () => { const block = (Date.now() - began) / 60000 < minutes ? list.pop() : null; if (block) w.postMessage({ block }); else { w.terminate(); on(); } }; w.on("error", no); w.on("message", (r) => { for (const f of r.faults) faults.push(f); for (const q of r.walls) walls.push(q); broke.push(...r.bad); count += r.n; tris += r.tris; if (Date.now() - said > 30000) { said = Date.now(); console.error(`${count} looked at, ${Math.round((said - began) / 1000)} s`); } next(); }); next(); })));
  report(once(faults), walls, count, every, Math.round((Date.now() - began) / 1000)); if (broke.length) { console.log("\nCould not be made:", broke.length, broke.slice(0, 5)); process.exitCode = 1; }
  if (file) { writeFileSync(file, JSON.stringify({ cell, tiles: count, of: every, faults: once(faults).sort((a, b) => (a.kind < b.kind ? -1 : a.kind > b.kind ? 1 : b.bad - a.bad)) })); console.log("\nEvery one of them is in " + file); }
}
/** Where the survey has a peak that drops away nearly all round. */
function peaks(map) {
  const out = []; for (let r = 2; r < map.H - 2; r++) for (let c = 2; c < map.W - 2; c++) { const h = map.at(c, r); if (map.at(c + 1, r) > h || map.at(c - 1, r) > h || map.at(c, r + 1) > h || map.at(c, r - 1) > h) continue; let falls = 0; for (const [a, b] of [[2, 0], [-2, 0], [0, 2], [0, -2], [2, 1], [-2, -1], [1, -2], [-1, 2]]) if (h - map.at(c + a, r + b) > LIMIT.spike * 0.7) falls++; if (falls > 5) out.push([(c + 0.5) * map.CELL, (r + 0.5) * map.CELL]); } return out;
}
/** The shape of one summit: how high it stands and how much of it there is 1, 3, 6 and 12 m down. Only the finished heights are asked for, not the whole rock, so every peak on a map takes a minute. */
function summit(map, x, z) {
  const cell = 0.6875, n = 40, x0 = x - (n / 2) * cell, z0 = z - (n / 2) * cell, job = map.jobFor(x0, z0, cell, 0, n), c = {}, h = new Float32Array(n * n); for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { ROCK.column(job, x0 + i * cell, z0 + j * cell, c); h[j * n + i] = c.h; }
  let q0 = -1, m = n / 2 | 0; for (let j = m - 6; j <= m + 6; j++) for (let i = m - 6; i <= m + 6; i++) if (q0 < 0 || h[j * n + i] > h[q0]) q0 = j * n + i; const H = h[q0], X = x0 + (q0 % n) * cell, Z = z0 + Math.floor(q0 / n) * cell; let falls = 0; const drops = []; for (let k = 0; k < 12; k++) { const d = H - map.height(X + Math.cos(k * 0.5236) * 11, Z + Math.sin(k * 0.5236) * 11); if (d > LIMIT.spike) falls++; drops.push(d); }
  const wide = [1, 3, 6, 12].map((d) => { const seen = new Set([q0]), go = [q0]; while (go.length) { const q = go.pop(), i = q % n, j = (q / n) | 0; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const u = i + a, v = j + b, k = v * n + u; if (u >= 0 && v >= 0 && u < n && v < n && !seen.has(k) && h[k] > H - d) { seen.add(k); go.push(k); } } } return Math.round(seen.size * cell * cell * 10) / 10; });
  return falls < 10 ? null : { kind: "spike", p: [X, H, Z], bad: LIMIT.tip / wide[1], drop: Math.round(drops.sort((a, b) => a - b)[6]), tip: wide[1], wide, sharp: wide[1] < LIMIT.tip };
}
async function points(map, data, file, workers, began) {
  const all = peaks(map), got = []; let k = 0; await Promise.all(Array.from({ length: workers }, () => new Promise((on, no) => { const w = new Worker(new URL(import.meta.url), { workerData: { data, cell: 0.6875 } }), next = () => { if (k < all.length) { w.postMessage({ peaks: all.slice(k, k + 40) }); k += 40; } else { w.terminate(); on(); } }; w.on("error", no); w.on("message", (r) => { got.push(...r); next(); }); next(); })));
  const towers = once(got), sharp = towers.filter((t) => t.sharp); report(sharp, [], 0, 1, Math.round((Date.now() - began) / 1000)); const by = {}; for (const t of towers) { const b = (by[t.place] ||= [0, 0]); b[0]++; if (t.sharp) b[1]++; }
  console.log(`Of ${towers.length} free-standing summits on the whole map, ${sharp.length} come to a point:`, Object.entries(by).map(([n, [a, b]]) => `${n} ${b} of ${a}`).join(", ")); if (file) writeFileSync(file, JSON.stringify(towers));
}
/** One fault found from two tiles, or in two bits, is one fault. */
const once = (list) => { const kept = []; for (const f of [...list].sort((a, b) => b.bad - a.bad)) if (!kept.some((q) => q.kind === f.kind && Math.hypot(...q.p.map((v, k) => v - f.p[k])) < 4)) kept.push(f); return kept; };
function report(faults, walls, tiles, every, took) {
  const by = (list, f) => { const m = new Map(); for (const v of list) { const k = f(v); m.has(k) ? m.get(k).push(v) : m.set(k, [v]); } return [...m].sort((a, b) => b[1].length - a[1].length); };
  console.log(`\n${tiles ? `${tiles} tiles, ${((tiles / every) * 100).toFixed(1)}% of the cliffs, ` : ""}${took} s. Faults: ${faults.length}\n`);
  for (const [kind, list] of by(faults, (f) => f.kind)) { console.log(`${String(list.length).padStart(7)}  ${kind}: ${TELL[kind]}`); console.log("         " + by(list, (f) => f.place).map(([k, v]) => `${k} ${v.length}`).join(", ")); for (const f of [...list].sort((a, b) => b.bad - a.bad).slice(0, 4)) console.log(`         ${f.p.join(", ")}  bad ${f.bad}${f.long ? `, ${f.long} m long` : ""}${f.drop ? `, ${f.drop} m drop` : ""}${f.form ? `, ${f.form}` : ""}`); }
  if (walls.length) console.log("\nHow much shape the walls have (how far they stray from a smooth sheet over 11 m; the middle wall, and a tenth have less than)");
  for (const [k, list] of by(walls, (q) => (q[2].startsWith("Castle") ? q[2] + (q[3] < 1785 ? ", low (mudstone rules)" : ", high (Wingate rules)") : q[2]))) { const e = list.map((q) => q[0]).sort((a, b) => a - b); console.log(`  ${k}: ${e[e.length >> 1].toFixed(2)} m, ${e[(e.length * 0.1) | 0].toFixed(2)} m, over ${list.length} patches`); }
}

// --- does it find what it should? A plain slope with a cliff in it, then the same with one fault put in at a time
function test() {
  const cell = 0.6875, S = cell * N, w = N + 5, base = (x, z) => 40 * ROCK.step(20, 26, x) + z * 0.01, sheet = (f) => { const pos = [], tri = []; for (let j = 0; j < w; j++) for (let i = 0; i < w; i++) { const x = (i - 2) * cell, z = (j - 2) * cell; pos.push(x, f(x, z), z); } for (let j = 0; j < w - 1; j++) for (let i = 0; i < w - 1; i++) { const a = j * w + i; tri.push(a, a + w, a + 1, a + 1, a + w, a + w + 1); } return { pos, tri }; };
  const ball = ({ pos, tri }, p, r, turn = 1) => { const o = pos.length / 3, at = (j, i) => (j === 0 ? o : j === 8 ? o + 1 : o + 2 + (j - 1) * 12 + (i % 12)), put = (...t) => tri.push(...(turn > 0 ? t : t.reverse())); pos.push(p[0], p[1] + r, p[2], p[0], p[1] - r, p[2]); for (let j = 1; j < 8; j++) for (let i = 0; i < 12; i++) { const a = (i / 12) * 6.28318, b = (j / 8) * 3.14159; pos.push(p[0] + r * Math.sin(b) * Math.cos(a), p[1] + r * Math.cos(b), p[2] + r * Math.sin(b) * Math.sin(a)); }
    for (let j = 0; j < 8; j++) for (let i = 0; i < 12; i++) { if (j) put(at(j, i), at(j, i + 1), at(j + 1, i)); if (j < 7) put(at(j, i + 1), at(j + 1, i + 1), at(j + 1, i)); } return { pos, tri }; };
  const kinds = (m, g = base) => [...new Set(look({ pos: Float32Array.from(m.pos), tri: Uint32Array.from(m.tri) }, S, cell, g).faults.map((f) => f.kind))].sort().join(), cone = (x, z) => Math.max(0, 30 - Math.hypot(x - 22, z - 22) * 9), tower = (x, z) => 30 * (1 - ROCK.step(5, 7, Math.hypot(x - 22, z - 22)));
  let bad = 0; const is = (what, got, want) => { const ok = got === want; if (!ok) bad++; console.log(`${ok ? "ok  " : "BAD "} ${what}${ok ? "" : `: found "${got}", not "${want}"`}`); };
  is("a clean cliff has nothing wrong", kinds(sheet(base)), "");
  is("a ball in the air", kinds(ball(sheet(base), [10, 25, 20], 2)), "floating"); is("a cave shut inside the rock cannot be seen, and is not a fault", kinds(ball(sheet(base), [35, 20, 20], 2, -1)), "");
  { const m = sheet(base); m.tri.splice(6 * (w * 30 + 12), 6); is("two triangles missing", kinds(m), "hole"); }
  is("a piece wedged in a slot is let be", kinds(ball(sheet((x, z) => base(x, z) - (x > 7 && x < 10 ? 2.4 : 0)), [8.5, -1, 20], 1.1)).includes("floating"), false); is("a crack is not teeth", kinds(sheet((x, z) => base(x, z) - (Math.abs(z - 20) < 0.5 && x > 28 ? 6 : 0))).includes("teeth"), false);
  is("a needle", kinds(sheet(cone), cone), "spike"); is("a tower with a flat top is not one", kinds(sheet(tower), tower), "");
  is("a trench behind the rim", kinds(sheet((x, z) => base(x, z) - 1.5 * ROCK.step(26, 27.5, x) * ROCK.step(30, 28.5, x))), "lip"); is("a ditch at the foot", kinds(sheet((x, z) => base(x, z) - (x > 17.8 && x < 19.6 ? 2.5 : 0))), "ditch");
  is("teeth", kinds(sheet((x, z) => base(x, z) + (x > 6 && x < 12 && z > 10 && z < 20 && Math.round(z / cell) % 2 ? 3 : 0))).includes("teeth"), true);
  { const at = (m, y = 0) => ({ m: { pos: Float32Array.from(m.pos) }, y }), a = at(sheet((x) => x * 0.1)), b = at(sheet((x) => S * 0.1 + x * 0.1)), c = at(sheet((x) => S * 0.1 + x * 0.1 + 1)); is("tiles that meet", meets(a, b, S, cell, 0).length, 0); is("tiles that do not", meets(a, c, S, cell, 0).length > 0, true); }
  console.log(bad ? `\n${bad} wrong` : "\nIt finds what it should"); process.exitCode = bad ? 1 : 0;
}
const arg = (k, d) => { const i = process.argv.indexOf("--" + k); return i < 0 ? d : process.argv[i + 1]; }, has = (k) => process.argv.includes("--" + k);
if (isMainThread && process.argv[1]?.endsWith("check-map.mjs")) { if (has("test")) test(); else await run(+arg("cell", 0.6875), has("all") || has("at") || has("needles") ? Infinity : +arg("minutes", 1), arg("at"), arg("out"), has("needles"), +arg("workers", Math.floor(availableParallelism() * 0.75))); }
export { load, mapOf, tile, look, piecesOf, ROCK, N };
