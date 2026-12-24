// The red ones (Ric, 2026-12-24): "there are hundreds down there.  they go in groups so when one person gets one everyone
// gets one they can be hit off and they will run a way for a bit"; a hand or a face in the pack with none near; none in the
// crypt; and with the crown lifted, twenty or thirty behind you at a way up, 5 a hit, one or two of them up after you.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const FLOORS = require('../map/floors.js'), map = require('../map/map-data.js'), C = require('../rules/core.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const HZ = 60;

// a way up from floor 3 and the walk to it, from `far` m off by foot: a flood over a 0.4 m grid from the shaft
const G0 = C.create(map, { game: 4 }), S = .4;
function walkTo(l, w, far) {
  const key = (i, j) => i + ',' + j, from = new Map([[key(0, 0), null]]), q = [[0, 0, 0]];
  for (let n = 0; q.length && n < 60000; n++) {
    let b = 0; for (let k = 1; k < q.length; k++) if (q[k][2] < q[b][2]) b = k; // the nearest first, so diagonals count for what they are
    const [i, j, d] = q.splice(b, 1)[0];
    if (d >= far) { const out = []; let k = key(i, j); while (k) { const [a, b] = k.split(',').map(Number); out.push([w.x + a * S, w.y + b * S]); k = from.get(k); } return out; }
    for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) { const k = key(i + a, j + b); if (from.has(k) || l.dist(w.x + (i + a) * S, w.y + (j + b) * S) < .42) continue; from.set(k, key(i, j)); q.push([i + a, j + b, d + S * Math.hypot(a, b)]); }
  }
  return null;
}
let way = null, well = null;
for (const u of FLOORS.find(f => f.L === 2).ups) { const [ux, uy] = Array.isArray(u) ? u : [u.x, u.y], o = G0.levels[2].around(ux, uy, 3).find(o => o.kind === 'well' && o.to === 1); if (!o || o.id === 'w1:0,7') continue; /* the priest's demon is on the way to that one */ const r = walkTo(G0.levels[2], o, 42); if (r) { well = o; way = r; break; } }
ok(way, `a way up from floor 3 with 42 m of passage to it (number ${well && (well.no || well.id)})`);

function game(n = 1) {
  const g = C.create(map, { game: 4 }), M = g.mobs; while (g.players.length < n) g.join();
  M.MOBS.borrowed.off = true;
  g.players.forEach((p, i) => { Object.assign(p, { level: 2, x: way[0][0], y: way[0][1], look: 0, out: false, off: 60, hp: 1, dead: 0, lamp: true, charge: 1, busy: false, paper: null, bag: [] }); p.scare = { due: 1e9, at: -1e9 }; });
  return { g, M, p: g.me };
}
const bag = p => p.bag.push({ id: 'cn' + p.id, what: 'can' }, { id: 'ce' + p.id, what: 'cells', n: 1 }, { id: 'ck' + p.id, what: 'chalk' }, { id: 'rc' + p.id, what: 'candle', red: true, left: .8 }, { id: 'cr' + p.id, what: 'crown' }, { id: 'gs' + p.id, what: 'gskull' }, { id: 'nt' + p.id, what: 'note' });
const has = (p, w) => p.bag.some(t => t.what === w);
const reds = (M, ph) => M.state.reds.filter(m => !ph || m.phase === ph);
const still = (g, s, each) => { const ev = []; for (let k = 0; k < s * HZ; k++) { if (each) each(k); g.mobsOnly ? 0 : g.tick(1 / HZ, g.players.map(() => ({}))); ev.push(...g.take()); } return ev; };
const spot = (p, i) => Object.assign(p, { x: way[i][0], y: way[i][1], look: Math.atan2(way[i + 1][1] - way[i][1], way[i + 1][0] - way[i][0]) });

/* ---- a visit: everybody gets one ---- */
{ const { g, M, p } = game(3); g.players.forEach((q, i) => { spot(q, 40 + i * 4); q.lamp = false; bag(q); });
  const away = g.players[2]; away.level = 1;
  ok(M.visitUneasy(p, 'red') && reds(M).length === 2 && !reds(M).some(m => m.who === away.id), 'one comes for you, and one for everybody else on the floor, not for a friend on floor 2');
  const ev = still(g, 6); ok(g.players.slice(0, 2).every(q => reds(M, 'on').some(m => m.who === q.id)) && ev.filter(e => e.type === 'redon').length === 2, 'they run in and get on your backs');
  const B = C.create(map, { game: 4 }); B.join(); B.join(); B.load(g.save()); B.mobs.MOBS.borrowed.off = true;
  for (let k = 0; k < 25 * HZ; k++) { g.tick(1 / HZ, [{}, {}, {}]); B.tick(1 / HZ, [{}, {}, {}]); } g.take(); B.take(); ok(B.save() === g.save(), 'a save with one on your back goes on exactly as the original');
  const m = reds(M, 'on').find(m => m.who === p.id); ok(m && m.has.length === 1 && !p.bag.includes(m.has[0]) && ['can', 'cells'].includes(m.has[0].what), `he has gone through your pack and taken something (${m && m.has.map(t => t.what)})`);
  ok(['chalk', 'crown', 'gskull', 'note'].every(w => has(p, w)) && p.bag.some(t => t.red), 'never the crown, the skull, a paper, your chalk or the red candle');
  p.look = p.body = 1; g.take(); ok(M.struck(p, () => false, undefined).length === 0 && M.struck(p, () => false, g.armOf(p)).length === 0 && m.phase === 'on', 'aiming changes nothing');
  const inArc = (x, y, r) => { const d = Math.hypot(x - p.x, y - p.y); return d < .6 + r && Math.cos(Math.atan2(y - p.y, x - p.x) - p.look) > .8; };
  const took = m.has[0]; ok(M.struck(p, inArc, g.armOf(p)).includes('red') && m.phase === 'bolt', 'swing at anything, bare hands and all, and he is off your back');
  ok(g.items(2, p.x, p.y, 2).some(o => o.thing === took), 'and drops what he took');
  still(g, 3); ok(!reds(M).some(m => m.who === p.id), 'he runs, and is gone'); ok(p.haunt.again && p.haunt.again.at > g.time + 40, 'for a bit');
  p.haunt.again.at = g.time; still(g, 1); ok(reds(M).some(m => m.who === p.id), 'and then he is back');
  ok(p.hp > .99, 'a visit never hurts you'); }

/* ---- a friend sees him on you and hits him off (Ric, 2026-12-24) ---- */
{ const { g, M, p } = game(2), q = g.players[1]; spot(p, 40); spot(q, 60); p.lamp = q.lamp = false; bag(p); bag(q); M.visitUneasy(p, 'red'); still(g, 25);
  const m = reds(M, 'on').find(m => m.who === p.id), took = m && m.has[0]; ok(m && took, 'one on your back with something of yours');
  // the friend comes up behind you, bare hands, and swings for real
  Object.assign(q, { x: m.x + (m.x - p.x) * 1.5, y: m.y + (m.y - p.y) * 1.5, lamp: true }); q.look = q.body = Math.atan2(m.y - q.y, m.x - q.x); const hp = p.hp; g.take(); g.swing(q); const ev = still(g, 1.2);
  ok(ev.some(e => e.type === 'redbolt') && m.phase !== 'on' && g.items(2, p.x, p.y, 3).some(o => o.thing === took), 'a friend swings at him and he is off you, and drops it'); ok(p.hp >= hp - 1e-9, 'and you are not hurt by it'); }

/* ---- not hit off: two things and a tooth ---- */
{ const { g, M, p } = game(); spot(p, 40); p.lamp = false; bag(p); M.visitUneasy(p, 'red'); const ev = still(g, 55).map(e => e.type);
  ok(ev.filter(t => t === 'redtook').length === 2 && ev.includes('redtooth') && has(p, 'tooth') && !reds(M).length, 'left alone he takes two things, leaves a milk tooth, and goes');
  ok(g.items(2, p.x, p.y, 20).filter(o => ['can', 'cells'].includes(o.what)).length === 2, 'what he took is dropped where he ran to'); }

/* ---- your light on him on his way in ---- */
{ const { g, M, p } = game(); spot(p, 40); M.visitUneasy(p, 'red'); const m = reds(M)[0]; let was = false; for (let k = 0; k < 4 * HZ && !was; k++) { p.look = Math.atan2(m.y - p.y, m.x - p.x); g.tick(1 / HZ, [{ look: p.look }]); was = m.phase === 'bolt'; }
  ok(was && p.haunt.again, 'catch him in your light on the way in and he runs, for now'); }

/* ---- the hand and the face with none near ---- */
{ const { g, M, p } = game(); spot(p, 40); let n = 0, kinds = new Set(), last = -1e9, tight = false; M.MOBS.red.runs = [1e9, 1e9];
  for (let k = 0; k < 160; k++) { g.tick(1 / HZ, [{ busy: true, paper: 'pack' }]); p.busy = true; p.paper = 'pack'; M.tick(0); for (const e of g.take()) if (e.type === 'redhand' || e.type === 'redface') { n++; kinds.add(e.type); if (g.time - last < 60) tight = true; last = g.time; } p.busy = false; p.paper = null; M.tick(0); for (let j = 0; j < 20; j++) g.tick(.2, [{}]); M.state.reds.length = 0; p.haunt.red = 1e9; p.hp = 1; p.dead = 0; if (p.level !== 2) spot(Object.assign(p, { level: 2, out: false, off: 60 }), 40); }
  ok(n >= 3 && kinds.size === 2 && !tight, `open your pack on their floor with none near you: a hand or a face now and then (${n} in 160 openings over ${Math.round(160 * 4 / 60)} minutes)`); }

/* ---- laughing in the dark, and a few crossing your light ---- */
{ const { g, M, p } = game(); M.MOBS.red.runs = [70, 160]; /* MOBS is one for every game: the block above turned these off */ spot(p, 50); p.floorIntro = { level: 2, at: 1e9, done: { red: true }, signed: null }; const at = []; let runs = 0, seen = new Set();
  for (let k = 0; k < 300 * 10; k++) { p.haunt && (p.haunt.red = 1e9); p.look = Math.floor(k / 40); g.tick(.1, [{ look: p.look }]); for (const e of g.take()) if (e.type === 'sign' && e.what === 'giggle') at.push(g.time); for (const m of reds(M)) if (m.who == null && !seen.has(m)) { seen.add(m); runs++; } }
  ok(at.length && at[0] < 16, `the first laugh ${at[0] && at[0].toFixed(0)} s after you come down`); ok(at.length > 4 && at.length < 20, `then here and there (${at.length} in five minutes)`); ok(runs >= 3, `and some of them running across the end of your light (${runs})`); }

/* ---- the way out with the crown ---- */
function out(sprint, keep) {
  const { g, M, p } = game(); M.MOBS.red.runs = [1e9, 1e9]; p.floorIntro = { level: 2, at: 1e9, done: { red: true }, signed: null }; g.crown.state.taken = true; bag(p); let i = 0, wind = 5, rush = null, most = 0, minHp = 1; const v = () => sprint && wind > 0 ? 2.7 : 1.39;
  spot(p, 0); const ev = []; let climbed = null;
  for (let k = 0; k < 60 * HZ; k++) {
    p.haunt && (p.haunt.red = 1e9);
    if (climbed == null) { const s = v() / HZ; if (sprint && rush != null) wind -= 1 / HZ; const speed = rush == null ? 1.39 / HZ : s; let go = speed; while (go > 0 && i < way.length - 1) { const [x, y] = way[i + 1], d = Math.hypot(x - p.x, y - p.y); if (d <= go) { p.x = x; p.y = y; i++; go -= d; } else { p.look = p.body = Math.atan2(y - p.y, x - p.x); p.x += (x - p.x) / d * go; p.y += (y - p.y) / d * go; go = 0; } } }
    g.tick(1 / HZ, [{ look: p.look }]);
    for (const e of g.take()) { ev.push(e); if (e.type === 'redrush') rush = { t: g.time, d: Math.hypot(p.x - well.x, p.y - well.y), back: Math.hypot(e.x - p.x, e.y - p.y) }; }
    most = Math.max(most, reds(M, 'rush').filter(m => m.level === 2).length); minHp = Math.min(minHp, p.hp);
    if (keep && keep(g, M, p, rush)) break;
    if (climbed == null && i >= way.length - 1 && !keep) { g.take(); p.x = well.x; p.y = well.y; if (g.use(p) === 'up') climbed = g.time; }
    if (climbed && g.time > climbed + 6) break;
  }
  return { g, M, p, rush, most, minHp, ev, climbed };
}
{ const { g, M, p } = game(); spot(p, 60); g.tick(1 / HZ, [{}]); for (let i = 60; i < way.length - 2; i++) { spot(p, i); g.tick(.2, [{}]); } ok(!reds(M, 'rush').length, 'without the crown lifted, nobody runs at you at a way up'); }
{ const { g, M, p } = game(); M.MOBS.red.runs = [1e9, 1e9]; g.crown.state.taken = true; p.floorIntro = { level: 2, at: 1e9, done: { red: true }, signed: null }; let n = 0; for (let i = way.length - 2; i > 1; i--) { spot(p, i); g.tick(.25, [{ look: p.look }]); n += reds(M, 'rush').length; }
  ok(!n, 'down the ladder with it and walking off, nobody comes: only on your way to it'); }
{ const r = out(true); ok(r.rush && r.rush.d <= 20, `the crown lifted, ${r.rush && r.rush.d.toFixed(0)} m from the way up they come, from ${r.rush && r.rush.back.toFixed(0)} m behind`);
  ok(r.most >= 20 && r.most <= 30, `${r.most} of them`); ok(r.climbed && r.minHp > .74, `run and you get up it (health ${Math.round(r.minHp * 100)})`);
  const up = r.M.state.reds.filter(m => m.up); ok(r.p.level === 1 && up.length >= 1 && up.length <= 2 && up.every(m => m.level === 1), `and ${up.length} come up after you`);
  for (let k = 0; k < 6 * HZ; k++) r.g.tick(1 / HZ, [{}]); ok(r.p.hp < r.minHp + .02, 'who go on clawing at you'); const a = r.p, m = up[0]; r.M.struck(a, (x, y) => x === m.x && y === m.y, r.g.armOf(a)); ok(m.phase === 'bolt', 'until they are hit off');
  const B = C.create(map, { game: 4 }); B.load(r.g.save()); B.mobs.MOBS.red.runs = [1e9, 1e9]; for (let k = 0; k < 60; k++) { r.g.tick(1 / HZ, [{}]); B.tick(1 / HZ, [{}]); } ok(B.save() === r.g.save(), 'a save in the middle of it goes on exactly as the original'); }
{ const r = out(false); const h = r.ev.filter(e => e.type === 'hurt'); ok(h.length >= 1 && h.every(e => Math.abs(e.share - .05) < 1e-9), `walk and they have you: 5 at a time (${h.length} times)`); ok(has(r.p, 'crown') && has(r.p, 'note') && r.p.bag.some(t => t.red), 'but never the crown out of your pack'); }
{ let ms = 0, n = 0, inRock = 0; out(false, (g, M, p, rush) => { const R = reds(M, 'rush'); if (R.length) { n++; for (const m of R) if (g.levels[2].dist(m.x, m.y) < .02) inRock++; const t = performance.now(); M.tick(0); ms += performance.now() - t; } return rush && g.time > rush.t + 8; }); ok(!inRock, 'none of them ever runs through the stone'); ok(ms / n < 4, `and all of them take ${(ms / n).toFixed(2)} ms a step`); }

/* ---- the crypt ---- */
{ const { g, M, p } = game(); const c = g.levels[2].Q.crown().find(f => f.n === 3); g.levels[2].gate('crypt', true); let at = null; for (let r = 0; r < 6 && !at; r += .3) for (let a = 0; a < 6.28; a += .3) { const x = c.x + Math.cos(a) * r, y = c.y + Math.sin(a) * r; if (g.crown.inCrypt(2, x, y) && g.levels[2].dist(x, y) > .4) { at = [x, y]; break; } }
  spot(p, 40); p.lamp = false; M.visitUneasy(p, 'red'); still(g, 5); ok(reds(M, 'on').length === 1, 'one on your back'); p.x = at[0]; p.y = at[1]; still(g, .1); ok(!reds(M, 'on').length, 'into the crypt, and he will not come with you'); still(g, 3); ok(!M.visitUneasy(p, 'red') && !reds(M).length, 'and none comes for you in there');
  const ev = still(g, 60); ok(!ev.some(e => e.type === 'sign'), 'nor do you hear them'); }

console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0);
