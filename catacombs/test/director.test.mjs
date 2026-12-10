// HORROR-2, built (2026-12-06): a director for each player, the third man (floor 2) and the Court of Miracles (floor 3).
// What this holds: each one plays through to its ending and leaves what it leaves; nothing in it kills; a save taken in
// the middle of any of them goes on exactly as the original (multiplayer depends on it); a sign comes before every
// start on a monster's ground; a death lets everything go. How often it all happens is measured by hand, not here:
// node test/director.mjs.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

// standing in the passage beside a crown place: the plaque on floor 2 (the third man's ground), the bone door on floor 3
// (the Court's)
function at(L, n, from = 1, game = 4) {
  const g = C.create(map, { game }), l = g.levels[L], f = l.Q.crown().find(c => c.n === n); let spot = null;
  for (let r = from; r < 30 && !spot; r += .5) for (let a = 0; a < 6.28; a += .2) { const x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r; if (l.dist(x, y) > .6) { spot = [x, y]; break; } }
  const p = g.me; Object.assign(p, { level: L, x: spot[0], y: spot[1], look: 0, out: false, off: 60, hp: 1, dead: 0, lamp: true, charge: 1 });
  return { g, p, M: g.mobs, MB: g.mobs.MOBS };
}
const redCandle = p => { const c = { id: 'red1', what: 'candle', red: true, lit: true, left: 1 }; p.bag.push(c); p.use = c.id; };
const walk = k => ({ mx: Math.cos(k / 170) * .4, my: Math.sin(k / 170) * .4 });
const has = (p, what) => p.bag.some(t => t.what === what);

/* ---- the third man: digging beside you, his prints under the red candle a beat behind yours, the ending, the earth ---- */
{ const { g, p, M, MB } = at(1, 1);
  ok(M.onThird(p) && !M.onThird({ ...p, level: 2 }), 'the plaque on floor 2 is his ground, and only floor 2');
  ok(M.visitUneasy(p, 'third') && M.state.third.length === 1 && M.state.third[0].who === p.id, 'he comes, to one player');
  ok(!M.visitUneasy(p, 'third'), 'never twice at once');
  redCandle(p);
  let printed = false, late = true, ended = false, ev = [];
  const B = C.create(map, { game: 4 }); let saved = false;
  for (let k = 0; k < 120 * 400; k++) {
    g.tick(1 / 120, walk(k)); for (const e of g.take()) ev.push(e.type);
    const m = M.state.third[0];
    if (m && m.prints.some(f => f.t <= g.time)) printed = true;
    if (m && m.prints.length && m.prints.some(f => f.t > g.time + 1)) late = false;
    if (!saved && m && m.prints.length > 4) { B.load(g.save()); saved = k; }
    if (saved && k > saved && k < saved + 120 * 30) B.tick(1 / 120, walk(k));
    if (saved && k === saved + 120 * 30 - 1) { B.take(); ok(B.save() === g.save(), 'a save in the middle of his visit goes on exactly as the original for 30 s'); }
    if (!m && ev.includes('thirdend')) { ended = true; break; }
  }
  ok(printed && late, 'under the red candle his fresh prints come, none more than a beat ahead of their moment');
  ok(ev.includes('thirdhush'), 'the digging stops in the red light');
  ok(ended && ev.includes('thirdbehind') && has(p, 'earth'), 'his ending: the print behind you, and a handful of wet earth in your pack');
  ok(p.hp === 1 && !p.dead, 'he never hurts anybody');
  ok(p.director && p.director.ends.third === 1, 'the ending is counted (twice a game, endings only)');
  ok(MB.director.ends === 2, 'twice a game for each (Ric)'); }

/* ---- the Court: slumped figures, standing while your light is off them, the close, one blow that never kills, a sou ---- */
{ const { g, p, M } = at(2, 4, 8);
  g.tick(1 / 120, {}); M.slumps();
  ok(M.state.slumps.length >= 3 && M.state.slumps.every(s => s.level === 2), `slumped figures round the crypt, placed only near somebody (${M.state.slumps.length})`);
  ok(M.onCourt(p), 'the bone door\'s galleries are their ground');
  p.hp = .05;   // nearly gone: the blow must still leave him standing
  ok(M.visitUneasy(p, 'court'), 'they come');
  const B = C.create(map, { game: 4 }); B.load(g.save()); let same = true;
  const ev = [];
  for (let k = 0; k < 120 * 300; k++) { const inp = { mx: Math.cos(k / 140) * .3, my: Math.sin(k / 140) * .3, look: k % 2400 < 1200 ? k / 170 : k / 170 + Math.PI };
    g.tick(1 / 120, inp); for (const e of g.take()) ev.push(e.type); if (k < 120 * 20) { B.tick(1 / 120, inp); B.take(); if (k === 120 * 20 - 1) same = B.save() === g.save(); }
    if (!M.state.court.length) break; }
  ok(same, 'a save as they come goes on exactly as the original for 20 s');
  ok(ev.includes('crutch'), 'one stands, and a crutch falls');
  if (ev.includes('courtend')) { ok(ev.includes('courtclose') && ev.includes('courtblow'), 'close all round: the dark, then the blow');
    ok(!p.dead && p.hp >= .04 - 1e-9, `one small blow, never the last of you (hp ${p.hp.toFixed(3)})`); ok(has(p, 'sou'), 'and a sou in your pack'); }
  else ok(false, 'they never reached the end in five minutes'); }

/* ---- the director: quiet, then Build, a sign, then a start; never a start without a sign on a monster's ground ---- */
{ const { g, p } = at(1, 1);
  const ev = []; let starts = 0, signed = -1e9, unsigned = 0;
  for (let k = 0; k < 20 * 60 * 25; k++) { g.tick(1 / 20, walk(k * 6)); p.hp = Math.max(p.hp, .5); p.charge = 1;
    for (const e of g.take()) { if (e.type === 'sign' && e.by === p.id) signed = g.time; if (e.type === 'uneasy' && e.who === p.id) { starts++; if (g.time - signed > 120) unsigned++; } ev.push(e.type); } }
  ok(p.director && ['quiet', 'build', 'on'].includes(p.director.s), 'every player has a director');
  ok(ev.includes('sign'), 'on his ground, signs come during Build');
  ok(starts >= 1 && unsigned === 0, `starts come (${starts} in 25 min), each after a sign`);
  const S = JSON.parse(g.save()); ok(S.players[0].director && S.players[0].director.s === p.director.s, 'the director is in the save'); }

/* ---- a test hold switches it off; a death lets everything go ---- */
{ const { g, p, M } = at(1, 1); p.uneasy = { due: Infinity };
  for (let k = 0; k < 20 * 600; k++) { g.tick(1 / 20, walk(k * 6)); g.take(); }
  ok(!M.state.third.length && !g.save().includes('"type":"sign"'), 'held, nothing comes');
  p.uneasy = null; M.visitUneasy(p, 'third'); ok(M.state.third.length === 1, 'started by hand');
  M.forget(p); ok(!M.state.third.length && !p.director, 'a death lets him go and starts the director over'); }

/* ---- two players: the haunting is one player's alone; the sign is everybody's ---- */
{ const { g, p, M } = at(1, 1); const q = g.join(); Object.assign(q, { level: 1, x: p.x + .5, y: p.y, out: false, off: 60, hp: 1, dead: 0 });
  M.visitUneasy(p, 'third'); ok(M.state.third.length === 1 && M.state.third[0].who === p.id && !M.state.third.some(m => m.who === q.id), 'he comes to one of them');
  ok(typeof M.directorOf(q) === 'object' && M.directorOf(q) !== M.directorOf(p), 'each has a director of their own'); }

/* ---- 2b, the red one remade: he waits for you to be busy, opens your pack, takes nothing you need, leaves a tooth ---- */
{ const { g, p, M, MB } = at(1, 1); p.bag.push({ id: 'cn', what: 'can' }, { id: 'ce', what: 'cells', n: 1 }, { id: 'mt', what: 'matches', n: 5 });
  ok(M.visitUneasy(p, 'red') && M.state.reds[0].phase === 'near', 'he comes, and waits behind you');
  for (let k = 0; k < 120 * 5; k++) g.tick(1 / 120, {}); ok(M.state.reds[0] && M.state.reds[0].phase === 'near', 'nothing while you are not busy');
  p.busy = true; p.paper = 'notes'; let ev = []; for (let k = 0; k < 30; k++) { g.tick(1 / 120, {}); ev.push(...g.take().map(e => e.type)); }
  ok(ev.includes('redunzip') && M.state.reds[0].phase === 'pack', 'you read: your pack is unzipped behind you');
  const B = C.create(map, { game: 4 }); B.load(g.save()); for (let k = 0; k < 120 * 3; k++) { g.tick(1 / 120, {}); B.tick(1 / 120, {}); } g.take(); B.take(); ok(B.save() === g.save(), 'a save at your pack goes on exactly as the original');
  p.paper = 'pack'; ev = []; for (let k = 0; k < 10; k++) { g.tick(1 / 120, {}); ev.push(...g.take().map(e => e.type)); }
  ok(ev.includes('redhand') && !M.state.reds.length, 'open the pack while he is in it: his hand (first visit), and he is gone');
  ok(has(p, 'tooth') && !has(p, 'can') && has(p, 'cells') && has(p, 'matches'), 'a milk tooth in, one small thing out, never a battery or a match');
  ok(g.items(p.level, p.x, p.y, 7).some(o => o.what === 'can'), 'what he took is set down in the way ahead');
  ok(p.hp === 1 && p.director.ends.red === 1, 'he never hurts you; one ending counted');
  p.busy = false; p.paper = null; M.visitUneasy(p, 'red'); ok(M.state.reds[0].n === 1, 'the second visit is the last');
  p.busy = true; p.paper = 'notes'; for (let k = 0; k < 30; k++) g.tick(1 / 120, {}); ev = g.take().map(e => e.type); ok(ev.includes('redrummage'), 'the second time: small hands in your pack');
  p.busy = false; p.look += Math.PI; ev = []; for (let k = 0; k < 120 * 4; k++) { g.tick(1 / 120, {}); ev.push(...g.take().map(e => e.type)); }
  ok(ev.includes('redbolt') && !M.state.reds.length, 'you stop and turn: crouched at your feet a moment, and he bolts');
  ok(p.director.ends.red === 2 && !M.visitUneasy(p, 'red'), 'twice a game, then never');
  const m = { who: p.id, level: p.level, x: p.x + .6, y: p.y, dir: 0, phase: 'near', n: 0, t: 0, gait: 0, foot: 0 }; M.state.reds.push(m);
  ok(!M.struck(p, (x, y) => Math.hypot(x - m.x, y - m.y) < .3, { harm: .1 }).includes('red') && M.state.reds.includes(m), 'he cannot be hit'); }

/* ---- 2b, the wisp remade: a friend's light, its light on you, your steps coming, the double, white, your prints ---- */
{ const { g, p, M, MB } = at(1, 1, 1, 5); let ev = [];
  ok(M.visitUneasy(p, 'wisp'), 'a light comes on ahead');
  const m = M.state.wisps[0]; ok(g.lights(p, 8).some(o => o.head != null && Math.hypot(o.x - m.x, o.y - m.y) < .01), 'drawn as a player\'s beam, for you');
  const q = g.join(); Object.assign(q, { level: p.level, x: m.x, y: m.y + .1, out: false, off: 60, hp: 1, dead: 0 }); ok(!g.lights(q, 8).some(o => o.head != null && o.only != null), 'and nobody else sees it'); Object.assign(q, { out: true });
  // walking it through its phases by hand: the look, the dark steps, the back, the turn, the white
  m.follow = MB.wisp.follow + 1; m.phase = 'look'; m.t = g.time; for (let k = 0; k < 120 * 2; k++) { g.tick(1 / 120, {}); ev.push(...g.take().map(e => e.type)); }
  ok(ev.includes('wispdark') && m.phase === 'come', 'it holds its light on you, then goes dark and its steps come');
  const B = C.create(map, { game: 5 }); B.load(g.save()); for (let k = 0; k < 120 * 2; k++) { g.tick(1 / 120, walk(k)); B.tick(1 / 120, walk(k)); } g.take(); B.take(); ok(B.save() === g.save(), 'a save while its steps come goes on exactly as the original');
  if (M.state.wisps[0]) { const w0 = M.state.wisps[0], l = g.levels[p.level]; for (let a = 0; a < 6.28; a += .1) if (l.ray(p.x, p.y, a, 3) > 2.6) { p.look = a; break; } Object.assign(w0, { phase: 'back', x: p.x + Math.cos(p.look) * 1.5, y: p.y + Math.sin(p.look) * 1.5 }); }
  ev = []; for (let k = 0; k < 120 * 3; k++) { g.tick(1 / 120, {}); ev.push(...g.take().map(e => e.type)); }
  ok(ev.includes('wispturns') && ev.includes('wispwhite') && !M.state.wisps.length, 'round the corner it turns, and the white');
  ok(g.prints.filter(f => !f.bare && f.level === p.level && f.t >= g.time - 3).length >= 2, 'and your own footprints go away from you');
  ok(p.hp === 1 && p.director.ends.wisp === 1 && !g.items(p.level, p.x, p.y, 20).some(o => /^d\d+:m$/.test(o.id)), 'unhurt, nothing left for you, one ending counted'); }

/* ---- 2b: the wisp and the red one come after a sign of their own; 1d: nothing of the four comes on top of a haunting ---- */
{ const { g, p, M } = at(1, 2, 1, 6); const d = M.directorOf(p); p.floorIntro = { L: 1, at: g.time, done: { red: true }, signed: null }; // the scheduled floor 3 introduction has already happened
  d.s = 'build'; d.at = -1e3; d.pend = { k: 'red', can: ['red'], sign: 'red', signAt: g.time }; let ev = [];
  for (let k = 0; k < 120 * 15 && M.state.reds.length === 0; k++) { g.tick(1 / 120, {}); ev.push(...g.take().filter(e => e.type === 'sign').map(e => e.what)); }
  ok((ev.includes('patter') || ev.includes('giggle')) && M.state.reds.length === 1, 'small bare feet before the red one');
  M.state.reds.length = 0; d.s = 'build'; d.started = -1e9; d.pend = { k: 'wisp', can: ['wisp'], sign: 'wisp', signAt: g.time }; ev = [];
  for (let k = 0; k < 120 * 15 && M.state.wisps.length === 0; k++) { g.tick(1 / 120, {}); ev.push(...g.take().filter(e => e.type === 'sign').map(e => e.what)); }
  ok(ev.includes('click') && M.state.wisps.length === 1, 'a flashlight clicks on before the wisp');
  ok(String(M.tick).length > 0 && /mine\(p\)\) continue;/.test(require('node:fs').readFileSync(new URL('../rules/mobs.js', import.meta.url), 'utf8')), 'the scare clock waits while a haunting is on you'); }

console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0);
