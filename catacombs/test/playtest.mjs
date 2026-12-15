// A playtest by the rules alone, run by hand, not a test (2026-12-05, Ric: "do a playtest yourself and follow the
// goals ... tell me how scary it is"). Two players take the King's Crown the way a pair who knew the answers would:
// they walk every metre of it at walking pace on the real ground (A* over l.dist), the second a few steps behind the
// first, stop at each puzzle for about as long as people take over it, run when something is hunting them, change
// batteries when the light fails, and carry the crown out. Everything the first player would hear (the real sound
// system, sounds/sounds.js, with its scene, listening as him) and see (anything of the cast in his or his friend's
// light, or carrying its own) is written down with the time, and what happened to him (hits, jump scares, deaths).
//   node test/playtest.mjs [game] [--quiet]
// It prints a timeline and a summary. Puzzle times are guesses, said below; a real pair also gets lost, which this
// does not, so real time between things is longer than here.
// Where a bot is not a person, it says so in the timeline: it cannot work a squeeze, so it is carried 3 m past one; it
// swings at anything hunting within 1.8 m but never runs round a corner, so it dies more than a person would; and the
// lead is stood back up where he fell (a real game sends him to the surface), while a dead friend stays dead.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js');
const GAME = +(process.argv.find(a => /^\d+$/.test(a)) || 777), QUIET = process.argv.includes('--quiet');
const DT = 1 / 20, DWELL = { wall: 150, note: 90, plaque: 60, map: 120, door: 30 };   // seconds people stand over each puzzle (guessed)

const w = C.create(map, { above: true, game: GAME }), p = w.me, q = w.join(), cr = w.crown, a = cr.state.a, R = w.RULES;
cr.prize(p, 'crown', 'lead'); cr.prize(q, 'crown', 'aid'); cr.ready(p); cr.ready(q);

/* ---- listening: the game's own sound system, headless, as player 0 ---- */
const at = f => new URL('../' + f, import.meta.url);
const heard = [];
const self = { Audio: class { constructor() {} play() { return Promise.resolve(); } pause() {} removeAttribute() {} load() {} } };
const timers = []; let timerId = 0;
const env = { self, setTimeout: (f, ms) => { timers.push({ at: (typeof w !== 'undefined' ? w.time : 0) + (ms || 0) / 1000, f, id: ++timerId }); return timerId; }, clearTimeout: id => { const k = timers.findIndex(o => o.id === id); if (k >= 0) timers.splice(k, 1); },
  // a fade-out (sounds.js, 2026-12-10) ticks on an interval: on the game's clock too, run again after each go (`every`)
  setInterval: (f, ms) => { const e = Math.max(1, ms || 0) / 1000; timers.push({ at: (typeof w !== 'undefined' ? w.time : 0) + e, f, every: e, id: ++timerId }); return timerId; },
  clearInterval: id => { const k = timers.findIndex(o => o.id === id); if (k >= 0) timers.splice(k, 1); }, fetch: () => Promise.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(8) }), Date: { now: () => w.time * 1000 } };
vm.runInNewContext(readFileSync(at('sounds/catalogue.js'), 'utf8'), env);
vm.runInNewContext(readFileSync(at('sounds/sound-scene.js'), 'utf8'), env);
// listen in at the top of play(), whatever the code's layout (Prettier spread this line over two on 2026-12-12 and the
// old exact-text hook silently heard nothing); fail loudly if it is ever not found
const raw = readFileSync(at('sounds/sounds.js'), 'utf8'), HOOK = /(const g = gainAt\(name, x, y, level, extra\),\s*list = FILES\[name\];)/;
if (!HOOK.test(raw)) throw new Error('playtest: the hook into sounds.js play() is no longer found; update HOOK');
const src = raw.replace(HOOK, '$1 if (g > 0 && self.__heard) self.__heard(name, g, x, y, loop);');
vm.runInNewContext(src, env);
let seedS = 9; const rndS = () => (seedS = (seedS * 16807) % 2147483647) / 2147483647;
const S = self.CatacombsSounds.create({ listener: () => p, native: true, random: rndS }); S.unlock(); S.active(true);
self.__heard = (name, g, x, y, loop) => heard.push({ t: w.time, name, g, d: x == null ? null : Math.hypot(x - p.x, y - p.y), loop, level: p.level });

/* ---- seeing ---- */
const OWN_LIGHT = new Set(['cataphiles', 'hooded', 'acolytes', 'choir', 'priest', 'ankou', 'lady', 'wisps', 'candles']);
const NOT_CAST = new Set(['trail', 'phones', 'shots', 'drops', 'breath', 'chalk', 'holes', 'dust', 'pieces', 'niches', 'crosses', 'candles']);
const seenFirst = new Map(), seenSecs = {}, seenLog = [];
function look() {
  const S2 = w.mobs.state, list = [];
  for (const k in S2) { if (NOT_CAST.has(k) || !Array.isArray(S2[k])) continue; for (const m of S2[k]) if (m && m.level === p.level && m.x != null) list.push([k, m]); }
  if (w.thing && w.thing.mode !== 'gone' && w.thing.level === p.level) list.push(['thing', w.thing]);
  for (const [k, m] of list) {
    const d = Math.hypot(m.x - p.x, m.y - p.y); if (d > 16) continue;
    const lit = Math.max(w.litBy(p, m.x, m.y), q.level === p.level && !q.out ? w.litBy(q, m.x, m.y) : 0);
    const seen = (lit > .03 && w.sees(m.x, m.y, p)) || (OWN_LIGHT.has(k) && d < 12 && w.sees(m.x, m.y, p)) || d < 1.2;
    if (!seen) continue;
    const id = k + ':' + (m.id || m.key || m.home || (m.x | 0) + ',' + (m.y | 0));
    seenSecs[k] = (seenSecs[k] || 0) + .5;
    if (!seenFirst.has(id)) { seenFirst.set(id, w.time); seenLog.push({ t: w.time, k, phase: m.phase || m.mode || '', d }); }
  }
}

/* ---- walking: A* on a 0.4 m grid of the real ground ---- */
const CELL = .4;
// a tighter fit only when the comfortable one finds nothing: the crawl under the bones is narrower than a walk
function plan(L, from, to) { for (const FIT of [.34, .22, .12, .05]) { const r = plan1(L, from, to, FIT); if (r) return r; } return null; }
function plan1(L, from, to, FIT) {
  const l = w.levels[L];
  for (const margin of [25, 70, 180, 400]) {
    const x0 = Math.min(from[0], to[0]) - margin, y0 = Math.min(from[1], to[1]) - margin, W = Math.ceil((Math.max(from[0], to[0]) + margin - x0) / CELL), H = Math.ceil((Math.max(from[1], to[1]) + margin - y0) / CELL);
    const ok = new Int8Array(W * H).fill(-1), cx = i => x0 + (i % W + .5) * CELL, cy = i => y0 + ((i / W | 0) + .5) * CELL;
    const free = i => { if (ok[i] < 0) ok[i] = l.dist(cx(i), cy(i)) > FIT ? 1 : 0; return ok[i]; };
    const cell = (x, y) => Math.floor((y - y0) / CELL) * W + Math.floor((x - x0) / CELL);
    let s = cell(...from); const g0 = cell(...to);
    if (!free(s)) { let best = -1, bd = 1e9; for (let dj = -6; dj <= 6; dj++) for (let di = -6; di <= 6; di++) { const k = s + dj * W + di; if (k >= 0 && k < W * H && free(k) && Math.hypot(di, dj) < bd) { bd = Math.hypot(di, dj); best = k; } } if (best < 0) continue; s = best; }
    const gs = new Float64Array(W * H).fill(Infinity), prev = new Int32Array(W * H).fill(-1), heap = [];
    const hx = to[0], hy = to[1], h = i => Math.hypot(cx(i) - hx, cy(i) - hy) / CELL;
    const push = (i, f) => { heap.push([f, i]); let n = heap.length - 1; while (n) { const pa = (n - 1) >> 1; if (heap[pa][0] <= heap[n][0]) break; [heap[pa], heap[n]] = [heap[n], heap[pa]]; n = pa; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let n = 0; for (;;) { const l2 = 2 * n + 1, r2 = l2 + 1; let m = n; if (l2 < heap.length && heap[l2][0] < heap[m][0]) m = l2; if (r2 < heap.length && heap[r2][0] < heap[m][0]) m = r2; if (m === n) break; [heap[m], heap[n]] = [heap[n], heap[m]]; n = m; } } return top; };
    gs[s] = 0; push(s, h(s)); let end = -1, bestI = s, bestH = h(s), n = 0;
    while (heap.length && n++ < 4e6) {
      const [f, i] = pop(); const hi = h(i); if (f > gs[i] + hi + 1e-9) continue; if (hi < bestH) { bestH = hi; bestI = i; } if (hi < 2.5) { end = i; break; }
      const a2 = i % W, b2 = i / W | 0;
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const X = a2 + dx, Y = b2 + dy; if (X < 0 || Y < 0 || X >= W || Y >= H) continue; const k = Y * W + X; if (!free(k)) continue;
        if (dx && dy && (!free(b2 * W + X) || !free(Y * W + a2))) continue;
        const ng = gs[i] + (dx && dy ? 1.414 : 1); if (ng < gs[k]) { gs[k] = ng; prev[k] = i; push(k, ng + h(k)); }
      }
    }
    if (end < 0 && bestH < 5) end = bestI;
    if (end < 0) continue;
    const path = []; for (let i = end; i >= 0; i = prev[i]) path.push([cx(i), cy(i)]); path.reverse(); path.push(to); return path;
  }
  return null;
}

/* ---- the clock: one step of the world, both players, the listener ---- */
const events = [], trail = [], hops = [], huntMin = [], heardLevel = []; let swings = 0;
let hunted = 0, lastLook = 0, darkSecs = 0;
let hunter = null;
function huntedNow() {
  const S2 = w.mobs.state; let near = 1e9; hunter = null;
  for (const k in S2) { if (!Array.isArray(S2[k])) continue; for (const m of S2[k]) if (m && m.level === p.level && m.x != null && (['chase', 'hunt', 'run', 'hand', 'aim', 'rush', 'stalk', 'lunge'].includes(m.phase) || m.hot > w.time - 4)) { const d = Math.hypot(m.x - p.x, m.y - p.y); if (d < near) { near = d; hunter = m; } } }
  if (w.thing && w.thing.level === p.level && ['stalk', 'charge', 'hunt'].includes(w.thing.mode)) near = Math.min(near, Math.hypot(w.thing.x - p.x, w.thing.y - p.y));
  return near;
}
function step(inP, inQ) {
  // batteries: change them when the light is nearly gone, as a person would
  for (const r of [p, q]) if (!r.out && !r.dead && !r.use && !r.swap && r.charge < .06 && r.bag.some(t => t.what === 'cells')) w.change(r);
  w.tick(DT, [inP || {}, inQ || {}]);
  for (const e of w.take()) { events.push({ t: w.time, ...e }); S.event(e, w); }
  S.scene(w, DT); S.tick(); for (let k = 0; k < timers.length; k++) if (timers[k].at <= w.time) { const o = timers.splice(k--, 1)[0]; if (o.every) { o.at = w.time + o.every; timers.push(o); } o.f(); }
  if (!p.out && !p.dead && w.power(p) <= 0 && w.glow(p) <= 0) darkSecs += DT;
  if (w.time - lastLook >= .5) { lastLook = w.time; look(); }
  const hd = huntedNow(); if (hd < 14) { hunted += DT; huntMin[Math.floor(w.time / 60)] = 1; } heardLevel[Math.floor(w.time / 60)] = p.level;
  if (!p.out && (!trail.length || Math.hypot(trail.at(-1)[0] - p.x, trail.at(-1)[1] - p.y) > .3)) trail.push([p.x, p.y, p.level]);
  if (p.dead || q.dead) revive();
  { const n = p.bag.filter(t => t.what === 'flashlight').length; if (n !== (step.fl || 0)) { if (process.env.FLDEBUG) console.log('FLASH', clock(w.time), step.fl || 0, '->', n, JSON.stringify(events.slice(-4).map(e => e.type + ':' + (e.what || ''))), 'use', p.use, 'charge', p.charge.toFixed(2), 'torchless', p.torchless, 'swap', p.swap, p.swapFor); step.fl = n; } }
  return hd;
}
// a death is written down; then he is stood back up where he fell with his things (as if a friend had carried them
// back down to him), so the run goes on. Real play would send him to the surface and back.
const deaths = []; let friendDied = 0;
// the rules say who killed him (`killed`, core.js); failing that, whatever of the cast stood nearest
const killer = r => { const e = events.findLast(e => e.type === 'killed' && e.who === r.id); return e && e.by ? String(e.by) : null; };
function nearestMob(r) { const k0 = killer(r); if (k0) return k0; let best = '?', bd = 6; const S2 = w.mobs.state; for (const k in S2) { if (NOT_CAST.has(k) || !Array.isArray(S2[k])) continue; for (const m of S2[k]) if (m && m.level === r.level && m.x != null) { const d = Math.hypot(m.x - r.x, m.y - r.y); if (d < bd) { bd = d; best = k + ' ' + d.toFixed(1) + 'm ' + (m.phase || ''); } } } if (w.thing && w.thing.level === r.level && Math.hypot(w.thing.x - r.x, w.thing.y - r.y) < bd) best = 'thing'; return best; }
function revive() {
  for (const r of [p, q]) if (r.dead && (r === p || !friendDied)) {
    if (r === q) { friendDied = w.time; deaths.push({ t: w.time, who: q.id, level: q.level, by: nearestMob(q) }); note('his friend is dead and goes back to the surface; he goes on alone'); continue; }
    deaths.push({ t: w.time, who: r.id, level: r.level, by: nearestMob(r) });
    const lying = w.items(r.level, r.x, r.y, 3); for (const o of lying) if (o.thing && o.kind === 'item' && o.thing.what !== 'flashlight') w.pickUp(r, o);
    if (r === q && !p.dead) { q.level = p.level; q.x = p.x; q.y = p.y; }   // the friend gets up beside him, not back in whatever killed him
    r.dead = 0; r.hp = 1; r.bleed = 0; r.torchless = false; r.lamp = true; r.charge = Math.max(r.charge, .5);
  }
}
function followIn() {
  // q walks to the trail point a few metres behind p
  if (q.level !== p.level || q.climb || p.climb) return {};
  let i = trail.length - 1, d = 0; while (i > 0 && d < 2) { d += Math.hypot(trail[i][0] - trail[i - 1][0], trail[i][1] - trail[i - 1][1]); i--; }
  let k = i; for (let j = trail.length - 1; j >= Math.max(0, trail.length - 400); j--) { if (trail[j][2] !== q.level) break; if (Math.hypot(trail[j][0] - q.x, trail[j][1] - q.y) < .6) { k = Math.min(trail.length - 1, j + 2); break; } }
  const t = trail[Math.min(k, i)] || [p.x, p.y]; const dx = t[0] - q.x, dy = t[1] - q.y, D = Math.hypot(dx, dy);
  if (Math.hypot(p.x - q.x, p.y - q.y) < 1.6 || D < .2) return { look: Math.atan2(p.y - q.y, p.x - q.x) };
  return { mx: dx / D, my: dy / D, look: Math.atan2(dy, dx), pace: Math.hypot(p.x - q.x, p.y - q.y) > 5 ? 'hurry' : p.speed > 2 ? 'hurry' : 'walk' };
}
function walkTo(to, label, near = .6) {
  const L = p.level; let path = plan(L, [p.x, p.y], to); if (!path) { note(`no way found to ${label}`); return false; }
  let i = 0, best = 1e9, since = 0, replans = 0;
  while (true) {
    const tgt = path[Math.min(i, path.length - 1)]; let dx = tgt[0] - p.x, dy = tgt[1] - p.y, d = Math.hypot(dx, dy);
    while (d < .35 && i < path.length - 1) { i++; const t2 = path[i]; dx = t2[0] - p.x; dy = t2[1] - p.y; d = Math.hypot(dx, dy); }
    const left = Math.hypot(to[0] - p.x, to[1] - p.y); if (left < near && i >= path.length - 2) return true;
    const hd = huntedNow(), pace = hd < 14 && p.wind > .15 ? 'hurry' : 'walk';
    if (hunter && hd < 1.8) { const a = Math.atan2(hunter.y - p.y, hunter.x - p.x); p.look = a; if (w.swing(p)) swings++; step({ look: a }, followIn()); continue; }   // something on him: he turns and hits it
    step({ mx: dx / (d || 1), my: dy / (d || 1), look: Math.atan2(dy, dx), pace }, followIn());
    if (p.level !== L) return true;
    if (left < best - .2) { best = left; since = 0; } else if ((since += DT) > 6) { if (++replans > 3) {
      // the bot cannot work a squeeze or a tight bend; a player would. Carry him 3 m on along the way and say so.
      let k = i, run = 0; while (k < path.length - 1 && (run < 3 || w.levels[L].dist(...path[k]) < .3)) { run += Math.hypot(path[k + 1][0] - path[k][0], path[k + 1][1] - path[k][1]); k++; }
      hops.push({ t: w.time, at: [p.x, p.y], level: L }); note(`(the bot could not get through a tight spot on the way to ${label}; carried ${run.toFixed(1)} m on)`);
      p.x = path[k][0]; p.y = path[k][1]; p.vx = p.vy = 0; p.squeeze = false; i = k; replans = 0; since = 0; best = 1e9; continue; } { const a = (replans * 2.1) % 6.283; for (let k = 0; k < 20; k++) step({ mx: Math.cos(a), my: Math.sin(a), look: a, pace: 'walk' }, followIn()); }   // a step aside, as a person does at a corner
      path = plan(L, [p.x, p.y], to) || path; i = 0; since = 0; best = 1e9; }
    if (w.time > 4 * 3600) return false;
  }
}
const wait = (s, look) => { const end = w.time + s; while (w.time < end) step({ look: look == null ? p.look + .002 : look }, followIn()); };
const timeline = []; const note = s => { timeline.push({ t: w.time, s }); if (!QUIET) console.log(clock(w.time), s); };
const clock = t => `${String(Math.floor(t / 60)).padStart(3)}:${String(Math.floor(t % 60)).padStart(2, '0')}`;
function climb(r, kindOk) {
  const o = w.nearby(r, 2); if (!o || !kindOk(o)) return false; w.use(r); return true;
}
function changeFloor(goal, down) {
  // to the nearest shaft that goes the right way, toward where we are going next
  // tried nearest-first, and only one he can actually walk to: some shafts open off ground that does not join his
  const L = p.level, l = w.levels[L], cost = A => Math.hypot(A.x - p.x, A.y - p.y) + Math.hypot(A.x - goal[0], A.y - goal[1]);
  const all = l.around(goal[0], goal[1], 400).filter(o => o.kind === 'well' && (down ? o.down : o.to < L)).sort((A, B) => cost(A) - cost(B));
  let best = null; for (const c of all.slice(0, 8)) if (plan(L, [p.x, p.y], [c.x, c.y])) { best = c; break; }
  if (!best) { note('no shaft he can reach'); return false; }
  note(`walking to a shaft ${down ? 'down' : 'up'} (${Math.hypot(best.x - p.x, best.y - p.y).toFixed(0)} m away)`);
  if (!walkTo([best.x, best.y], 'the shaft', 1)) return false;
  for (let n = 0; n < 200 && !(q.level === p.level && Math.hypot(q.x - p.x, q.y - p.y) < 2.5); n++) step({}, followIn());
  const isW = o => o.kind === 'well';
  if (!climb(p, isW)) { note('could not take the shaft'); return false; }
  for (let n = 0; n < 40 && !q.climb; n++) { step({}, { mx: (best.x - q.x), my: (best.y - q.y) }); climb(q, isW); }
  for (let n = 0; n < 400 && (p.climb || q.climb); n++) step({}, {});
  note(`floor ${p.level + 1}${q.level !== p.level ? ' (his friend is on floor ' + (q.level + 1) + ')' : ''}`);
  return true;
}

/* ---- the run ---- */
const t0 = Date.now(); let kingT = null;
try {
const WALL = [234, 179.3];
const ent = w.entrances.slice().sort((A, B) => Math.hypot(A.x - WALL[0], A.y - WALL[1]) - Math.hypot(B.x - WALL[0], B.y - WALL[1]))[0];
w.goDown(p, ent.id); w.goDown(q, ent.id); for (let n = 0; n < 200 && (p.climb || q.climb); n++) step();
note(`down the ${ent.id} entrance, ${Math.hypot(ent.x - WALL[0], ent.y - WALL[1]).toFixed(0)} m from the Innocents wall`);
walkTo(WALL, 'the Innocents wall'); note('at the wall of skulls; counting'); wait(DWELL.wall, -Math.PI / 2);
cr.skull(p, a.row, a.col); w.use(p); for (let n = 0; n < 400 && p.into && w.box(p.into).shown < 2; n++) step();
w.grab(p, 0); w.grab(p, 1); w.leaveOff(p); note('the wall opens: the first piece and the note'); wait(DWELL.note);
const noteT = p.bag.find(t => t.what === 'note'); for (const c of cr.NOTE) if (cr.ABC.includes(c)) cr.cipher(p, noteT.id, a.key.indexOf(c), c);
note('the note says: Rue d\'Enfer, one floor down');
const pl0 = (() => { const l1 = w.levels[1]; const f2 = l1.Q.crown().find(f => f.n === 2); return f2; })();
const PLAQUE = (() => { const o = cr.spots({ level: 1, out: false }).find(o => o.what === 'plaque'); return [o.x, o.y]; })();
changeFloor(PLAQUE, true);
walkTo(PLAQUE, 'the plaque'); note('at the Rue d\'Enfer plaque'); wait(DWELL.plaque);
cr.press(p, cr.STREET.indexOf(a.man)); note('the slab opens');
const l1 = w.levels[1], f2 = l1.Q.crown().find(f => f.n === 2), A2 = f2.A, W2 = (u, v) => [A2.x + A2.nx * u + A2.dx * v, A2.y + A2.ny * u + A2.dy * v];
const chest = l1.around(...f2.chest, 1).find(o => o.id === '1:crown:chest');
walkTo([chest.x - A2.nx * .8, chest.y - A2.ny * .8], 'the chest', .5); p.into = null; w.use(p);
for (let n = 0; n < 600 && p.into && w.box(p.into).shown < w.box(p.into).slots.length; n++) step();
{ const b = w.box(chest); for (let k = 0; k < b.slots.length; k++) if (b.slots[k]) w.grab(p, k); } w.leaveOff(p); note('the chest: the second piece, the scrap, two candles');
cr.tick(); const dens = l1.around(...W2(28, 4), 14).filter(o => o.den != null).sort((x, y) => x.den - y.den), his = dens[a.den];
const red = p.bag.find(t => t.what === 'candle' && t.red); w.light(p, red.id); note('the red candle lit; following green footprints');
walkTo([his.x + .4, his.y], 'the third man', .5);
if (!red.lit) { const r = p.use === red.id ? w.toggle(p) : w.light(p, red.id); note(`the red candle had gone out on the way; lit again (${r})`); }
p.look = Math.atan2(his.y - p.y, his.x - p.x); { const o = w.nearby(p, 2); if (o !== his) note(`by the third man: ${Math.hypot(his.x - p.x, his.y - p.y).toFixed(2)} m off; E is on ${o ? o.kind + '/' + (o.what || o.id) : 'nothing'}; red lit ${red.lit}`); } w.use(p);
for (let n = 0; n < 600 && p.into && w.box(p.into).shown < w.box(p.into).slots.length; n++) step();
{ const b = w.box(his); for (let k = 0; k < b.slots.length; k++) if (b.slots[k]) w.grab(p, k); } w.leaveOff(p);
w.light(p, red.id); note('the third man found: his skull and the last piece; the candle put away');
if (p.bag.filter(t => t.what === 'piece').length < 3) note(`only ${p.bag.filter(t => t.what === 'piece').length} pieces; pack: ${p.bag.map(t => t.what + (t.n ? t.n : '')).join(' ')}; ${p.into ? 'still in ' + p.into : 'no box open'}`);
wait(DWELL.map); cr.fit(p); { const g = p.bag.find(t => t.what === 'gmap'), c = cr.cut(); cr.line(p, g.id, c.x + 2, c.y, c.turn); } note('the map put together: the tomb is on floor 3');
const l2 = w.levels[2], f3 = l2.Q.crown().find(f => f.n === 3), B = f3.B, door = l2.Q.crown().find(f => f.n === 4).things[0];
changeFloor([door.x, door.y], true);
walkTo([door.x + Math.cos(door.a) * .7, door.y + Math.sin(door.a) * .7], 'the bone door', .4); w.use(p); wait(DWELL.door); cr.setSkull(p); note('his skull set in the gap: the wall of skulls opens');
walkTo([f3.crypt.x - B.nx * .8, f3.crypt.y - B.ny * .8], 'the coffin', .3); w.use(p); wait(2.2); w.use(p); wait(1.6);
if (!cr.state.taken && events.some(e => e.type === 'full' && e.who === p.id && e.t > w.time - 4)) {
  // a full pack: he puts down what he needs least until there is a place, as a person would at the coffin
  const placeOf = t => R.tucked.includes(t.what) ? null : R.stack.includes(t.what) && !t.red ? t.what : t.id, places = () => new Set(p.bag.map(placeOf).filter(Boolean)).size, left = [];
  for (const what of ['bone', 'kit', 'chalk', 'skull', 'matches']) { while (places() >= R.bagSize) { const t = p.bag.find(t => t.what === what && t.id !== p.use); if (!t) break; w.putDown(p, t.id); left.push(what); } }
  note(`the pack is full (${p.bag.map(t => t.what).filter(x => !R.tucked.includes(x)).join(' ')}); he puts down ${left.join(', ')} for the crown`); wait(1); w.use(p); wait(1.6); }
note(cr.state.taken ? 'the crown is taken' : `the crown is NOT taken: door ${cr.state.door}, lid ${cr.state.lid}, pack ${p.bag.length} things, ${Math.hypot(f3.crypt.x - p.x, f3.crypt.y - p.y).toFixed(1)} m from the coffin, E on ${(w.nearby(p, 2) || {}).what}`);
kingT = w.time;
// out: up and up and out, the nearest ways
changeFloor([p.x, p.y], false); changeFloor([p.x, p.y], false);
{ const l0 = w.levels[0]; const way = w.entrances.slice().sort((A, B) => Math.hypot(A.x - p.x, A.y - p.y) - Math.hypot(B.x - p.x, B.y - p.y))[0];
  note(`to the nearest way out (${Math.hypot(way.x - p.x, way.y - p.y).toFixed(0)} m)`); walkTo([way.x, way.y], 'the way out', 1); w.use(p); for (let n = 0; n < 200; n++) step({}, followIn()); }
note(cr.state.won ? 'out with the crown: won' : 'not won');
} catch (err) { note('the run broke down: ' + err.stack.split('\n').slice(0, 4).join(' | ')); }

/* ---- what it was like ---- */
const T = w.time, mins = T / 60;
const OWN = /^(step|stone|dust|mud|water-walk|water-run|wade|crawl|squeeze|rung|cloth|pack|zip|book|page|paper|light-switch|battery|match|candle|lantern|chalk|map|pencil|pen|oil|kit|breath-player|grunt|swing|whoosh|title|music|room|drips|water-drips|shaft|amb)/;
const counts = {}; for (const h of heard) counts[h.name] = (counts[h.name] || 0) + 1;
const threat = heard.filter(h => !OWN.test(h.name));
console.log(`\n==== game ${GAME}: ${mins.toFixed(1)} minutes of play, ${(((Date.now() - t0) / 1000) | 0)} s to run ====`);
console.log(`the bot was carried through ${hops.length} tight spots; he swung ${swings} times`);
console.log('deaths:', deaths.length ? deaths.map(d => `${clock(d.t)} ${d.who ? 'friend' : 'lead'} on floor ${d.level + 1} by ${d.by}`).join(', ') : 'none');
const ev = k => events.filter(e => e.type === k && (e.who == null || e.who === p.id));
console.log(`hits taken: ${ev('hurt').length}; jump scares (close-ups) on him: ${ev('closeup').length} [${ev('closeup').map(e => clock(e.t) + ' #' + e.n).join(', ')}]`);
console.log(`time something was hunting within 14 m: ${(hunted / 60).toFixed(1)} min; time with no light at all: ${(darkSecs / 60).toFixed(1)} min; batteries left ${p.bag.filter(t => t.what === 'cells').length}`);
console.log(`\nthe cast seen (first time, distance, what it was doing):`); for (const s of seenLog) console.log(`  ${clock(s.t)} ${s.k} ${s.d.toFixed(1)} m ${s.phase}`);
console.log(`seconds in sight, by kind: ${Object.entries(seenSecs).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(', ') || 'nothing'}`);
console.log(`\nevery cue heard (times): ${Object.entries(counts).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(', ')}`);
// quiet stretches: longest gaps between anything not his own or the ambience
const ts = [0, ...threat.map(h => h.t), T].sort((x, y) => x - y); const gaps = []; for (let i = 1; i < ts.length; i++) gaps.push([ts[i] - ts[i - 1], ts[i - 1]]);
gaps.sort((x, y) => y[0] - x[0]);
console.log(`\nlongest stretches with nothing heard but himself, his friend and the ambience: ${gaps.slice(0, 6).map(([g, s]) => (g / 60).toFixed(1) + ' min from ' + clock(s)).join('; ')}`);
const byMin = new Array(Math.ceil(mins) + 1).fill(0); for (const h of threat) byMin[Math.floor(h.t / 60)]++;
console.log(`minutes with something heard (not himself, not ambience): ${byMin.filter(Boolean).length} of ${byMin.length}`);
console.log(`\nthreat cues in order:`); { let last = ''; for (const h of threat) { const s = `${h.name}${h.d != null ? ' ' + h.d.toFixed(0) + 'm' : ''}`; if (s.split(' ')[0] !== last) console.log(`  ${clock(h.t)} f${h.level + 1} ${s}`); last = s.split(' ')[0]; } }
{ // minute by minute: where he was, and the things he could hear that were not himself, his friend, the room or the music
  const BED = /^(menace|room|water-flow|water-drips|shaft-air|torch-crackle|music|king-breath|swing|hurt|punch|body-fall|crawl|battery|rung|crown-clink)/, where = new Map();
  for (const tr of trail) where.set(Math.floor((tr.t ?? 0) / 60), tr[2]);
  console.log('\nminute by minute (what he heard of the others; * = something hunting within 14 m that minute):');
  for (let k = 0; k <= Math.floor(T / 60); k++) { const hs = threat.filter(h => Math.floor(h.t / 60) === k && !BED.test(h.name)), names = {}; for (const h of hs) names[h.name] = Math.min(names[h.name] ?? 1e9, h.d ?? 1e9);
    console.log(`  ${String(k).padStart(2)}  f${(heardLevel[k] ?? 0) + 1}${huntMin[k] ? '*' : ' '} ${Object.entries(names).map(([n, d]) => n + (d < 1e8 ? ' ' + d.toFixed(0) + 'm' : '')).join(', ') || '-'}`); } }
const evc = {}; for (const e of events) evc[e.type] = (evc[e.type] || 0) + 1;
console.log(`\nevents: ${Object.entries(evc).sort((x, y) => y[1] - x[1]).map(([k, v]) => k + ' ' + v).join(', ')}`);
console.log(kingT == null ? 'the crown was never taken' : `the King: crown taken at ${clock(kingT)}, out at ${clock(T)}`);
