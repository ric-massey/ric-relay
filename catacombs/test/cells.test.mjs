// Batteries (Ric, 2026-12-17): "if you look at them in your backpack they say the % if they are the same percent they
// stack. also make it so when you remove a battery you put it in your backpack at whatever percent it was. also make it
// so the brightness of the flashlight directly coorispoinds with the percentage". And "harder to find batteries ... like
// 50% less", starting with four sets in the Crown.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const sets = p => p.bag.filter(t => t.what === 'cells');
const pct = t => Math.round((t.charge != null ? t.charge : 1) * 100);
const finish = (g, p) => { for (let k = 0; k < 120 * 4 && (p.swap || p.swapFor); k++) { g.tick(1 / 120, {}); g.take(); } };

{ const g = C.create(map, { game: 4 }), p = g.me;
  ok(sets(p).length === 3 && sets(p).every(t => pct(t) === 100), 'going in: three full sets (the Crown adds a fourth)');
  // brightness is the charge
  for (const c of [1, .6, .25, .1]) { p.charge = c; p.lamp = true; ok(Math.abs(g.power(p) - c) < 1e-9, `at ${c * 100}% the light is ${c * 100}% as bright`); }
  // changing: the fullest set goes in, the old one comes back at what it had
  p.bag = p.bag.filter(t => t.what !== 'cells'); g.stow(p, 'cells', { charge: .4 }); g.stow(p, 'cells'); g.stow(p, 'cells', { charge: .4 });
  const places0 = new Set(sets(p).map(pct)).size;
  ok(places0 === 2, 'a 40% set and a full one are two stacks; the two 40% sets one');
  p.charge = .63; ok(g.change(p) === true, 'change the batteries'); finish(g, p);
  ok(Math.abs(p.charge - 1) < .01, 'the fullest set went in');
  ok(sets(p).some(t => pct(t) === 63) && sets(p).filter(t => pct(t) === 40).length === 2 && !sets(p).some(t => pct(t) === 100), 'the old set is in the pack at 63%');
  // a chosen set
  const forty = sets(p).find(t => pct(t) === 40); p.charge = .9; g.change(p, forty.id); finish(g, p);
  ok(Math.abs(p.charge - .4) < .01 && sets(p).some(t => pct(t) === 90), 'tap a set in the pack and that one goes in; the 90% one comes out');
  // flat ones come back too
  p.charge = 0; g.change(p); finish(g, p); ok(sets(p).some(t => pct(t) === 0), 'a flat set comes out at 0%');
  // a save keeps every set's charge
  const B = C.create(map, { game: 4 }); B.load(g.save()); ok(JSON.stringify(sets(B.players[p.id]).map(pct).sort()) === JSON.stringify(sets(p).map(pct).sort()), 'a save keeps every set at its percent');
}
/* Cut off, and going up (found by a bug search, 2026-12-25). Changing takes 2.6 s with the new set out of the pack: saving,
   giving up, a lost connection or dying in the middle of it lost the set. */
const Keep = require('../rules/keep.js'), Multi = require('../rules/multi.js');
const down = (num = 9) => { const g = C.create(map, { above: true, game: num }), p = g.me; g.goDown(p, g.entrances[0].id); p.climb = 0; return { g, p }; };
const half = (g, p) => { p.charge = .1; g.change(p); for (let k = 0; k < 60; k++) g.tick(1 / 120, []); };
for (const [how, cut] of [['giving up', (g, p) => g.goUp(p, 'quit')], ['a lost connection', (g, p) => g.goUp(p, 'gone')], ['dying on floor 1', (g, p) => g.hurt(p, 2, 0)]]) {
  const { g, p } = down(); half(g, p); ok(p.swap > 0 && sets(p).length === 2, `half way through changing them, then ${how}:`); cut(g, p);
  ok(sets(p).length === 3 && sets(p).every(t => pct(t) === 100) && p.swapIn == null && !p.swap && pct(p) === 10, '  the new set is back in the pack, the old one still in the light');
  ok(p.run.n[0] === 0, '  and it is not counted as used');
}
{ const { g, p } = down(); p.level = 1; half(g, p); g.hurt(p, 2, 0); const lying = g.save(); ok(JSON.parse(lying).dropped.filter(d => d.what === 'cells').length === 3, 'dying deeper, all three sets lie where he fell'); }
{ const { g, p } = down(); const q = g.join(); g.goDown(q, g.entrances[0].id); q.climb = 0; q.charge = .1; g.change(q); half(g, p);
  const W = C.create(map, { above: true, game: 1 }); Keep.into(C, map, W, Keep.make(g.save(), 1, { host: 0 })); ok(sets(W.players[1]).length === 3, 'saved while a friend is changing his: his set is in his pack when he comes back');
  finish(W, W.me); ok(pct(W.me) > 99 && sets(W.me).some(t => pct(t) === 10) && sets(W.me).length === 3, 'saved while the host is changing his: the change is finished in the carried-on game'); }
{ const { g, p } = down(); p.charge = .05; p.hp = .3; p.bleed = .4; g.goUp(p, 'left'); g.goDown(p, g.entrances[0].id);
  ok(p.charge === .05 && p.hp === .3 && p.bleed === .4, 'climbing out and in again fills no flashlight and mends no wound');
  p.climb = 0; g.hurt(p, 2, 0); for (let k = 0; k < 120 * 5; k++) g.tick(1 / 120, []); g.goDown(p, g.entrances[0].id); ok(p.hp === 1 && p.charge <= .05, 'after a death he starts whole; dead on floor 1 he keeps his pack, and the flashlight what it had'); }
{ const { g, p } = down(); const h = g.stow(p, 'headlamp', { charge: .1 }); g.light(p, h.id); g.change(p); ok(g.putDown(p, h.id) === false && p.use === h.id, 'a headlamp having its batteries changed cannot be dropped, and stays on his head'); }
{ const { g, p } = down(), DO = Multi.actions(g); g.hurt(p, .3, 0); const hp = p.hp; for (const t of p.bag.filter(t => t.what !== 'kit')) DO.patch(p, t.id);
  ok(p.hp === hp, 'only a first aid kit mends: anything else sent by a page does nothing'); DO.patch(p, p.bag.find(t => t.what === 'kit').id); ok(p.hp === 1, 'and a kit still does'); }
/* With no flashlight the set went nowhere (found by a bug search, 2026-12-26). */
{ const { g, p } = down(); p.charge = .4; g.putDown(p, 'torch'); const n = sets(p).length; ok(p.torchless && g.change(p) === 'nolight' && !p.swap && sets(p).length === n && p.run.n[0] === 0, 'with no flashlight, no batteries are changed and the set stays in the pack');
  ok(g.light(p, sets(p)[0].id) === 'nolight' && sets(p).length === n, 'nor by tapping a set'); const c = g.stow(p, 'candle', { left: .5, lit: false }); g.light(p, c.id); ok(g.change(p) === 'nolight' && sets(p).length === n, 'nor with a candle in his hand'); g.light(p, c.id);
  const h = g.stow(p, 'headlamp', { charge: .1 }); g.light(p, h.id); ok(g.change(p) === true, 'a headlamp still takes them'); finish(g, p); ok(pct(h) > 98 && p.charge === .4 && sets(p).length === n, 'and they go into it, not the flashlight he put down'); }
/* A tampered page could say the page it tore out was the crown, and end the game by carrying it up (2026-12-25). */
{ const { g, p } = down(), DO = Multi.actions(g), had = new Set(p.bag), pic = [{ t: 'pencil', p: [10, 10, 200, 200] }];
  DO.stow(p, 'page', { what: 'crown', id: 'mine', n: 99, pic }); DO.stow(p, 'page', { pic: 5 }); DO.stow(p, 'page'); DO.stow(p, 'crown', {});
  const got = p.bag.filter(t => !had.has(t)); ok(got.length === 3 && got.every(t => t.what === 'page' && t.id !== 'mine' && t.n == null && Array.isArray(t.pic)), 'a torn-out page is only ever a page, whatever is sent with it');
  ok(JSON.stringify(got[0].pic) === JSON.stringify(pic), 'and keeps its drawing'); }
console.log(bad ? `catacombs cells: ${bad} failed` : 'catacombs cells: all ok'); process.exit(bad ? 1 : 0);
