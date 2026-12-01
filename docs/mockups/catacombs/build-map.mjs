/* Writes world-map.html: the whole of the catacombs as the game's own seed makes it, and where everybody in
   characters.src.html would live. Run it again when the ground or the cast changes:
     node docs/mockups/catacombs/build-map.mjs
   It only reads the game. The ossuaries (more bones; Ric, 2026-12-01: "Maybe more bones area") and everybody's
   places are PROPOSED here and are not in the game. The page carries everything in itself, so it can be sent. */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url), here = new URL('.', import.meta.url);
const G = require('../../../projects/catacombs/ground.js'), map = require('../../../projects/catacombs/map-data.js'), C = require('../../../projects/catacombs/core.js');
const SEED = 1859, levels = G.create(map, SEED, C.RULES || { body: .25, thin: .14, roomy: .28 }), h = G.h32, hyp = Math.hypot;

/* ---- proposed: ossuaries, a rule of their own laid over the districts, so nothing else in the world moves ---- */
const OSS = { G: 165, chance: [0, .5, .3, 0], r: [22, 22] };
function ossuaries(L) {
  const b = G.LEVELS[L].box, S = SEED * 7 + L * 101, o = [];
  for (let j = Math.floor(b[1] / OSS.G); j <= b[3] / OSS.G; j++) for (let i = Math.floor(b[0] / OSS.G); i <= b[2] / OSS.G; i++) {
    if (h(i, j, S + 320) > OSS.chance[L]) continue; const x = (i + .2 + .6 * h(i, j, S + 321)) * OSS.G, y = (j + .2 + .6 * h(i, j, S + 322)) * OSS.G, r = OSS.r[0] + OSS.r[1] * h(i, j, S + 323);
    if (x < b[0] + r || y < b[1] + r || x > b[2] - r || y > b[3] - r) continue;
    let sheet = false; for (let a = 0; a < 16; a++) if (levels[L].known(x + Math.cos(a * .393) * r, y + Math.sin(a * .393) * r) || levels[L].known(x, y)) sheet = true; if (sheet) continue;
    o.push({ x, y, r, at: (X, Y) => { const d = hyp(X - x, Y - y) || 1e-6; return d < r * (.72 + .56 * G.noise((X - x) / d * 1.5 + i * 3.1 + 7, (Y - y) / d * 1.5 + j * 2.3 + 7, S + 324)); } });
  } return o;
}

/* ---- each level as the seed has it ---- */
const CELL = 4, out = [], P = [];
for (let L = 0; L < G.LEVELS.length; L++) {
  const l = levels[L], st = G.LEVELS[L], b = st.box, w = Math.ceil((b[2] - b[0]) / CELL), hh = Math.ceil((b[3] - b[1]) / CELL), oss = ossuaries(L), ids = new Map(), D = [], cells = new Int16Array(w * hh).fill(-1);
  const idOf = (x, y) => { if (st.bare || l.known(x, y)) return -1; const n = oss.findIndex(q => q.at(x, y)), key = n >= 0 ? 'o' + n : l.Q.district(x, y); if (!ids.has(key)) { ids.set(key, D.length); D.push({ id: D.length, kind: n >= 0 ? 'bones' : key.kind, oss: n >= 0, area: 0, sx: 0, sy: 0, nodes: [], links: [], who: null, set: null }); } return ids.get(key); };
  for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) { const x = b[0] + (i + .5) * CELL, y = b[1] + (j + .5) * CELL, d = idOf(x, y); cells[j * w + i] = d; if (d >= 0) { D[d].area += CELL * CELL; D[d].sx += x * CELL * CELL; D[d].sy += y * CELL * CELL; } }
  for (const d of D) { d.x = d.sx / d.area; d.y = d.sy / d.area; d.set = l.Q.setAt(d.x, d.y); }
  const plan = G.plan(SEED, L), nodes = [...plan.nodes.entries()], at = new Map(), links = [], Q = l.Q;
  // the biggest piece that hangs together is the one people walk in
  const seen = new Map(); let big = null; for (const [k] of nodes) { if (seen.has(k)) continue; const q = [k]; seen.set(k, k); for (let n = 0; n < q.length; n++) for (const t of plan.nodes.get(q[n]).to) if (!seen.has(t)) { seen.set(t, k); q.push(t); } if (!big || q.length > big.n) big = { k, n: q.length }; }
  for (const [k, { a }] of nodes) { const [x, y] = Q.lies(a.x, a.y), n = { k, x, y, room: a.room, on: !!big && seen.get(k) === big.k && !l.known(x, y) }; n.d = n.on ? idOf(x, y) : -1; at.set(k, n); if (n.d >= 0 && D[n.d]) D[n.d].nodes.push(n); }
  let km = 0, kmIn = 0;
  for (const [, { a }] of nodes) for (const [k, di, dj] of [[0, 1, 0], [1, 0, 1], [2, 1, 1]]) {
    const n = plan.nodes.get(plan.key(a.i + di, a.j + dj)); if (!n) continue; const e = Q.link(a, n.a, k); if (!e) continue;
    const dx = n.a.x - a.x, dy = n.a.y - a.y, len = hyp(dx, dy), mid = Q.lies((a.x + n.a.x) / 2 - dy / len * e.bend, (a.y + n.a.y) / 2 + dx / len * e.bend), p = at.get(plan.key(a.i, a.j)), q = at.get(plan.key(n.a.i, n.a.j));
    if (l.known(...mid)) continue; const m = hyp(mid[0] - p.x, mid[1] - p.y) + hyp(q.x - mid[0], q.y - mid[1]); km += m; const d = idOf(...mid); if (d >= 0 && D[d].kind === 'bones') kmIn += m;
    links.push([p.x, p.y, mid[0], mid[1], q.x, q.y, e.half]); if (d >= 0 && p.on && q.on) D[d].links.push({ x: mid[0], y: mid[1], half: e.half, m });
  }
  const halls = []; for (let J = Math.floor(b[1] / G.HG) - 1; J <= b[3] / G.HG; J++) for (let I = Math.floor(b[0] / G.HG) - 1; I <= b[2] / G.HG; I++) { const H = Q.hall(I, J); if (!H) continue; const pts = []; for (let a = 0; a < 36; a++) { let r = 0; while (r < H.R * 1.6 && H.edge(Math.cos(a * .1745) * r, Math.sin(a * .1745) * r) < 0) r += .5; pts.push(H.x + Math.cos(a * .1745) * r, H.y + Math.sin(a * .1745) * r); } halls.push({ x: H.x, y: H.y, R: H.R, pts, d: idOf(H.x, H.y) }); }
  for (const H of halls) if (H.d >= 0) (D[H.d].halls ||= []).push(H);
  const shafts = plan.shafts.filter(s => !l.known(s.x, s.y) && !(levels[L + 1] && levels[L + 1].known(s.x, s.y)));
  const bone = D.filter(d => d.kind === 'bones').reduce((a, d) => a + d.area, 0) / Math.max(1, D.reduce((a, d) => a + d.area, 0)), boneNow = D.filter(d => d.kind === 'bones' && !d.oss).reduce((a, d) => a + d.area, 0) / Math.max(1, D.reduce((a, d) => a + d.area, 0));
  // the surveyed sheet, as a picture of what is open
  let sheet = null; const src = l.src; if (src.w) { const raw = Buffer.from(src.rle, 'base64'), kind = new Uint8Array(src.w * src.h); for (let i = 0, p = 0; p < raw.length;) { const k = raw[p++]; let n = 0, s = 0, c; do { c = raw[p++]; n |= (c & 127) << s; s += 7; } while (c & 128); kind.fill(k, i, i + n); i += n; }
    const F = 2, sw = Math.floor(src.w / F), sh = Math.floor(src.h / F), bits = new Uint8Array(Math.ceil(sw * sh / 8)); for (let j = 0; j < sh; j++) for (let i = 0; i < sw; i++) if (kind[j * F * src.w + i * F] === 0 || kind[j * F * src.w + i * F + 1] === 0) bits[(j * sw + i) >> 3] |= 1 << ((j * sw + i) & 7);
    sheet = { x: src.i * l.cell, y: src.j * l.cell, w: sw, h: sh, c: l.cell * F, bits: Buffer.from(bits).toString('base64') }; }
  P.push({ L, l, D, at, plan, links, halls, shafts, cells, w, hh, b, idOf, oss, km, kmIn, bone, boneNow, sheet });
}
/* ---- who lives where: proposed. Each wants a level, kinds of district, a size, and something to stand in ---- */
const rooms = d => d.nodes.filter(n => n.room), tight = d => d.links.filter(e => e.half < .62);
const spot = { room: (d, u) => { const r = rooms(d); return r[Math.floor(u * r.length)]; }, narrow: (d, u) => { const r = tight(d); return r[Math.floor(u * r.length)]; }, hall: d => d.halls[0], any: (d, u) => d.nodes[Math.floor(u * d.nodes.length)] };
const fits = { room: d => rooms(d).length, narrow: d => tight(d).length, hall: d => d.halls && d.halls.length, any: d => d.nodes.length };
// Four floors (Ric, 2026-12-01). The first is only the real map, and the only people on it are cataphiles ("Cataphiles
// can be on the first floor they wont hurt you"). Two floors have two places each (`mixed` in ground.js), so each wants
// a floor, a place on it, how many, kinds of district (any if empty), least and most m2, and where they stand
const WANT = [
  [22, 1, 'old', 1, [], 5000, 1e9, 'hall'], [16, 3, 'wrong', 1, [], 1500, 1e9, 'hall'], [10, 3, 'wrong', 1, [], 1500, 1e9, 'room'], [8, 2, 'war', 1, [], 2500, 1e9, 'room'],
  [11, 1, 'old', 1, [], 600, 20000, 'narrow'], [13, 1, 'old', 1, [], 1200, 60000, 'room'], [45, 1, 'old', 1, [], 1500, 60000, 'narrow'], [45, 1, 'cata', 1, [], 1500, 40000, 'narrow'],
  [9, 1, 'cata', 1, [], 1200, 1e9, 'room'], [20, 1, 'old', 1, [], 600, 30000, 'narrow'], [21, 2, 'wet', 2, [], 2500, 1e9, 'any'], [14, 1, 'cata', 1, [], 3000, 1e9, 'any'], [14, 1, 'old', 1, [], 2500, 1e9, 'any'],
  [48, 2, 'war', 1, [], 2000, 1e9, 'room'], [1, 1, 'cata', 1, [], 1200, 1e9, 'room']];
// what they are (Ric, 2026-12-01: "some of the people arent actual scares tho"): only these count as a scare
const REAL = new Set([8, 10, 15, 16, 21, 22, 45, 48]);
// and nobody lives where the eight ways down come out, so nothing has you as you step off the ladder
const landing = new Set(levels[0].downs.map(s => P[1].idOf(s.x, s.y))), lands = (p, d) => p.L === 1 && landing.has(d.id);
const who = []; let un = 0;
const put = (n, p, d, s) => { d.who = n; who.push({ n, L: p.L, d: d.id, x: +s.x.toFixed(1), y: +s.y.toFixed(1), area: Math.round(d.area) }); };
for (const p of P.slice(1)) for (const d of p.D) if (!lands(p, d) && d.kind === 'bones' && d.nodes.length >= 2) put(15, p, d, spot.any(d, h(d.id, p.L, 91)));
for (const [n, L, set, count, kinds, lo, hi, where] of WANT) for (let c = 0; c < count; c++) {
  const p = P[L], mine = who.filter(q => q.L === L), can = p.D.filter(d => d.who == null && (n === 1 || !lands(p, d)) && d.set === set && d.area >= lo && d.area <= hi && (!kinds.length || kinds.includes(d.kind)) && fits[where](d) && d.nodes.length);
  // the seed chooses, among places 120 m or more from anybody else and not against the edge of the world
  // (taking the furthest of all put everybody in the corners, where nobody goes)
  let best = null, bs = -1; for (const d of can) { const s = spot[where](d, h(d.id, n * 31 + c, SEED)); if (!s) continue; const near = Math.min(120, ...mine.filter(q => q.n !== 15).map(q => hyp(q.x - s.x, q.y - s.y))), edge = Math.min(60, s.x - p.b[0], s.y - p.b[1], p.b[2] - s.x, p.b[3] - s.y), sc = (near / 120) * (.25 + .75 * edge / 60) * (.4 + .6 * h(d.id, n + c, SEED + 5)); if (sc > bs) { bs = sc; best = [d, s]; } }
  if (best) put(n, p, ...best); else { un++; console.log('no place for', n, 'on', G.LEVELS[L].name, set); }
}
{ const l = levels[0], src = l.src, raw = Buffer.from(src.rle, 'base64'), kind = new Uint8Array(src.w * src.h); for (let i = 0, p = 0; p < raw.length;) { const k = raw[p++]; let n = 0, s = 0, c; do { c = raw[p++]; n |= (c & 127) << s; s += 7; } while (c & 128); kind.fill(k, i, i + n); i += n; }
  const R = Math.ceil(1.6 / l.cell), open = (a, b) => a >= 0 && b >= 0 && a < src.w && b < src.h && kind[b * src.w + a] === 0, cand = [];
  for (let b = R; b < src.h - R; b += 6) for (let a = R; a < src.w - R; a += 6) { if (!open(a, b)) continue; let ok = true; for (let v = -R; v <= R && ok; v += 2) for (let u = -R; u <= R && ok; u += 2) if (u * u + v * v <= R * R && !open(a + u, b + v)) ok = false; if (ok) cand.push([(a + src.i + .5) * l.cell, (b + src.j + .5) * l.cell]); }
  // only where somebody who came in by one of the ways can walk: the sheet has pockets cut off from the rest. The
  // walls are grown by his shoulders side on (0.14 m), and the biggest piece a way comes down in is the floor
  const q0 = Math.max(1, Math.round(.14 / l.cell)), fat = new Uint8Array(kind.length); for (let b = 0; b < src.h; b++) for (let a = 0; a < src.w; a++) { if (!open(a, b)) continue; let ok = 1; for (const [u, v] of [[q0, 0], [-q0, 0], [0, q0], [0, -q0]]) if (!open(a + u, b + v)) ok = 0; fat[b * src.w + a] = ok; }
  let reach = new Uint8Array(kind.length), most = 0; for (const e of C.create(map, { seed: SEED }).entrances) { const i = Math.floor(e.x / l.cell) - src.i, j = Math.floor(e.y / l.cell) - src.j, seen = new Uint8Array(kind.length), st = [j * src.w + i]; if (!fat[st[0]]) continue; seen[st[0]] = 1; let n = 0; while (st.length) { const k = st.pop(); n++; for (const d of [1, -1, src.w, -src.w]) if (fat[k + d] && !seen[k + d]) { seen[k + d] = 1; st.push(k + d); } } if (n > most) { most = n; reach = seen; } }
  console.log('first floor: walkable from a way in', Math.round(100 * most / fat.reduce((a, b) => a + b, 0)) + '% of its open ground');
  const all = cand.length; for (let n = cand.length - 1; n >= 0; n--) { const i = Math.floor(cand[n][0] / l.cell) - src.i, j = Math.floor(cand[n][1] / l.cell) - src.j; if (!reach[j * src.w + i]) cand.splice(n, 1); } console.log('spots', all, '->', cand.length);
  const feet = [...C.create(map, { seed: SEED }).entrances.map(e => [e.x, e.y]), ...l.downs.map(s => [s.x, s.y])], mine = [];
  for (let n = 0; n < 4; n++) { let best = null, bs = -1; for (const c of cand) { if (feet.some(f => hyp(f[0] - c[0], f[1] - c[1]) < 12)) continue; const near = Math.min(90, ...mine.map(m => hyp(m[0] - c[0], m[1] - c[1]))), sc = near / 90 * (.5 + .5 * h(Math.round(c[0] * 4), Math.round(c[1] * 4), SEED + n)); if (sc > bs) { bs = sc; best = c; } } mine.push(best); who.push({ n: 1, L: 0, d: -1, x: +best[0].toFixed(1), y: +best[1].toFixed(1), area: 0 }); } }
/* ---- the one who hums (53): many areas, over the top of anybody's (Ric: "it can have alot of areas even ones that
   overlap with others"). Not districts: rounds on a lattice of their own, off the sheet, and not where you land ---- */
const over = []; for (const p of P.slice(1)) { const S = SEED * 7 + p.L * 101, g = 120; for (let j = Math.floor(p.b[1] / g); j <= p.b[3] / g; j++) for (let i = Math.floor(p.b[0] / g); i <= p.b[2] / g; i++) {
  if (h(i, j, S + 340) > .62) continue; const x = (i + .15 + .7 * h(i, j, S + 341)) * g, y = (j + .15 + .7 * h(i, j, S + 342)) * g, r = 32 + 36 * h(i, j, S + 343); if (x < p.b[0] + r * .6 || y < p.b[1] + r * .6 || x > p.b[2] - r * .6 || y > p.b[3] - r * .6) continue;
  if (p.L === 1 && levels[0].downs.some(s => hyp(s.x - x, s.y - y) < r + 12)) continue; let sheet = false; for (let a = 0; a < 16; a++) if (p.l.known(x + Math.cos(a * .393) * r, y + Math.sin(a * .393) * r)) sheet = true; if (sheet) continue;
  over.push({ n: 53, L: p.L, x: +x.toFixed(1), y: +y.toFixed(1), r: +r.toFixed(1), area: Math.round(Math.PI * r * r) }); } }
console.log('53 has', over.length, 'areas:', P.slice(1).map(p => over.filter(o => o.L === p.L).length).join(' '), '| of each level', P.slice(1).map(p => { let c = 0, n = 0; for (let y = p.b[1]; y < p.b[3]; y += 8) for (let x = p.b[0]; x < p.b[2]; x += 8) { n++; if (over.some(o => o.L === p.L && hyp(o.x - x, o.y - y) < o.r)) c++; } return Math.round(100 * c / n) + '%'; }).join(' '));

/* ---- how often that is: walkers sent through the real tunnels ----
   They go 0.9 m/s, a walk with its stops, and mostly keep straight on. On the lower level they start at the
   ways down, elsewhere anywhere. Crossing into the area of a real one is a scare some of the time (`share`: the rest
   are slipped past, which does not start the clock again; nobody can know the share until it is played). The same one
   is not met again for half an hour. The thing comes when the clock runs out: 15 to 30 minutes since the last real
   scare, one time in five 30 to 40, and never inside somebody's area. */
let rs = 12345; const rnd = () => (rs = rs * 16807 % 2147483647) / 2147483647;
const at_ = (a, q) => { a.sort((x, y) => x - y); return a.length ? Math.round(a[Math.floor(q * (a.length - 1))]) : null; };
function walk(p, share, thing = true) {
  const on = [...p.at.values()].filter(n => n.on), gaps = [], first = []; let seen = 0;
  for (let w = 0; w < 400; w++) {
    let n = on[Math.floor(rnd() * on.length)]; if (p.L === 1) { const s = levels[0].downs[w % levels[0].downs.length]; n = on.reduce((b, m) => hyp(m.x - s.x, m.y - s.y) < hyp(b.x - s.x, b.y - s.y) ? m : b); }
    let dir = rnd() * 6.283, t = 0, last = 0, f = null, at = new Map(); const quiet = () => 60 * (rnd() < .2 ? 30 + 10 * rnd() : 15 + 15 * rnd()); let q = quiet();
    const scare = () => { if (f == null) { f = t / 60; first.push(f); } else gaps.push((t - last) / 60); last = t; q = quiet(); };
    while (t < 4 * 3600) {
      const to = p.plan.nodes.get(n.k).to.map(k => p.at.get(k)); if (!to.length) break;
      let b = to[0], bs = -9; for (const m of to) { const s = Math.cos(Math.atan2(m.y - n.y, m.x - n.x) - dir) + rnd() * .9; if (s > bs) { bs = s; b = m; } }
      dir = Math.atan2(b.y - n.y, b.x - n.x) + (rnd() - .5) * .3; t += hyp(b.x - n.x, b.y - n.y) / .9; n = b;
      const d = n.d >= 0 ? p.D[n.d] : null, real = d && REAL.has(d.who);
      if (real && t - (at.get(d) ?? -1e9) > 1800 && rnd() < share) scare(); else if (thing && t - last > q && !(d && d.who)) scare();
      if (real) at.set(d, t);
    }
    if (f == null) first.push(240);
  }
  return { first: at_(first, .5), mid: at_(gaps, .5), hi: at_(gaps, .9), lo: at_(gaps, .1), long: gaps.length ? Math.round(100 * gaps.filter(x => x > 45).length / gaps.length) : 0, soon: gaps.length ? Math.round(100 * gaps.filter(x => x < 5).length / gaps.length) : 0 };
}
const pace = P.map(p => { if (!p.L) return { all: null }; const a = walk(p, .5), full = walk(p, 1), few = walk(p, .25), none = walk(p, .5, false); console.log(G.LEVELS[p.L].name.padEnd(13), 'half', JSON.stringify(a), '| all', full.mid, full.soon + '% <5', '| quarter', few.mid, '| no thing', none.mid, none.first); return { all: a.mid, ...a, full: full.mid, few: few.mid }; });
P.forEach((p, i) => console.log(G.LEVELS[i].name.padEnd(13), 'districts', String(p.D.length).padStart(3), 'lived in', String(p.D.filter(d => d.who).length).padStart(2), 'km', (p.km / 1000).toFixed(0).padStart(3), 'bones', (100 * p.boneNow).toFixed(1) + '% ->', (100 * p.bone).toFixed(1) + '%', (p.kmIn / 1000).toFixed(1) + ' km'));
console.log('placed', who.length, 'unplaced', un, 'ossuaries', P.reduce((a, p) => a + p.oss.length, 0));

const r1 = v => Math.round(v * 10), data = P.map((p, i) => ({ name: ['the real map', 'lower and old workings', 'flooded and bunkers', 'underneath'][i], box: p.b, km: +(G.survey(SEED, i).metres / 1000).toFixed(0), bone: p.bone, pace: pace[i], w: p.w, h: p.hh, kinds: p.D.map(d => d.kind), oss: p.D.map(d => d.oss ? 1 : 0), cells: Buffer.from(Uint8Array.from(p.cells, v => v + 1)).toString('base64'), links: p.links.map(e => [...e.slice(0, 6).map(r1), Math.round(e[6] * 100)]).flat(), rooms: [...p.at.values()].filter(n => n.room && !p.l.known(n.x, n.y)).map(n => [r1(n.x), r1(n.y), r1(n.room)]).flat(), halls: p.halls.map(H => H.pts.map(r1)), shafts: p.shafts.map(s => [r1(s.x), r1(s.y)]).flat(), sheet: p.sheet }));
if (P.some(p => p.D.length > 254)) throw new Error('too many districts for a byte');
data[0].ways = C.create(map, { seed: SEED }).entrances.map(e => ({ name: e.name, x: +e.x.toFixed(1), y: +e.y.toFixed(1) })); data[0].downs = levels[0].downs.map(s => [+s.x.toFixed(1), +s.y.toFixed(1)]); data[G.END.level].end = G.END; data[1].lands = data[0].downs;
{ const q = P[0].sheet; Object.assign(data[0], { box: [q.x - 8, q.y - 8, q.x + q.w * q.c + 8, q.y + q.h * q.c + 8], km: 0, bone: 0, w: 1, h: 1, cells: 'AA==', links: [], rooms: [], halls: [], shafts: [], only: 1 }); }
const cast = readFileSync(new URL('characters.src.html', here), 'utf8'), art = cast.slice(cast.indexOf('"use strict";'), cast.indexOf('/* ---- the page ---- */')), ren = cast.slice(cast.indexOf('const hash='), cast.indexOf('for(const c of sheet){const W='));
const font = readFileSync(new URL('../../../projects/catacombs/fonts/JacquesFrancois-Regular.ttf', here)).toString('base64');
writeFileSync(new URL('world-map.html', here), readFileSync(new URL('world-map.src.html', here), 'utf8').replace('/*ART*/', () => art + ren).replace('/*DATA*/', () => 'const DATA=' + JSON.stringify(data) + ',WHO=' + JSON.stringify(who) + ',OVER=' + JSON.stringify(over) + ';').replace('FONT64', () => font));
