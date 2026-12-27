// Putting things in a chest (Ric, 2026-12-24): "when your in a chest make it so you can click on stuff and drop it or put
// in chest". It is there for anybody, a save keeps it, and the chest never fills again over it.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Multi = require('../rules/multi.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const g = C.create(map, { game: 4, calm: true }), p = g.me, R = g.RULES;
Object.assign(p, { out: false, level: 0 });
const chest = { id: 'test:chest', search: 'chest', level: 0, x: p.x + .5, y: p.y };
p.into = chest; const b = g.box(chest), n = b.slots.length;
b.slots.fill(null); g.take();
const cells = p.bag.find(t => t.what === 'cells');
ok(g.putIn(p, cells.id) === null && p.bag.includes(cells) && g.take().some(e => e.type === 'boxfull' && e.shut), 'nothing goes in before a place is turned over');
b.shown = n;
ok(g.putIn(p, cells.id) === 'cells' && b.slots[0] === cells && !p.bag.includes(cells), 'batteries go in, out of the pack');
const candle = g.stow(p, 'candle', { left: .5, lit: false }); g.light(p, candle.id);
ok(candle.lit && p.use === candle.id && g.putIn(p, candle.id) && !candle.lit && p.use === null, 'a lit candle is put out and out of his hand');
p.charge = .4; ok(g.putIn(p, 'torch') === 'flashlight' && p.torchless && !p.lamp && b.slots[2].charge === .4, 'his flashlight, with what its batteries had');
ok(g.putIn(p, 'torch') === null, 'and not twice');
p.arm = 'bat'; ok(g.putIn(p, 'arm') === 'bat' && !p.arm, 'the weapon in his hand');
const skull = g.stow(p, 'gskull'), note = g.stow(p, 'note', { typed: {} });
ok(!g.putIn(p, skull.id) && !g.putIn(p, note.id) && p.bag.includes(skull) && p.bag.includes(note), "neither the third man's skull nor a prize's paper");
const B = C.create(map, { game: 4, calm: true }); B.load(g.save());
ok(B.box(chest).slots.map(t => t && t.what).join() === b.slots.map(t => t && t.what).join() && B.box(chest).put.length === 4, 'a save keeps what was put in');
// left alone far longer than it takes to fill again
const wait = w => { const q = w.me; q.into = null; q.out = true; for (let k = 0; k < (R.refill + 10) * 4; k++) { w.tick(1 / 4, {}); w.take(); } };
wait(B); ok(B.box(chest).slots.some(t => t && t.id === candle.id), 'left alone it never fills again over what was put in');
const D = C.create(map, { game: 4, calm: true }); D.load(g.save()); const e = D.box(chest);
D.me.into = chest; for (let k = 0; k < n; k++) if (e.slots[k]) D.grab(D.me, k);
ok(D.me.bag.some(t => t.id === candle.id) && D.me.bag.some(t => t.what === 'flashlight') && D.me.arm === 'bat', 'and anybody can take it all back');
wait(D); ok(D.box(chest) !== e, 'emptied, it fills again as any chest does');
// his own weapon, left in the chest by a swap with a full pack, was lost when it filled again (2026-12-26)
{ const F = C.create(map, { game: 4, calm: true }), q = F.me; Object.assign(q, { out: false, level: 0, into: chest, arm: 'pick' }); const f = F.box(chest); f.shown = n; f.slots.fill(null); f.slots[0] = { id: 'found', what: 'crowbar' };
  while (F.placesIn(q) < 12) F.stow(q, 'headlamp', { charge: .5 });
  ok(F.grab(q, 0) === 'crowbar' && q.arm === 'crowbar' && f.slots[0].what === 'pick', 'with a full pack, a weapon taken out leaves his own in its place'); const own = f.slots[0].id;
  const S = C.create(map, { game: 4, calm: true }); S.load(F.save()); wait(S); ok(S.box(chest).slots.some(t => t && t.id === own), 'and it is still there however long the chest is left'); }
p.into = chest; for (let k = 0; k < n; k++) if (!b.slots[k]) b.slots[k] = g.fresh ? g.fresh('bone') : { id: 'x' + k, what: 'bone' };
const m = p.bag.find(t => t.what === 'matches'); g.take();
ok(g.putIn(p, m.id) === null && p.bag.includes(m) && g.take().some(x => x.type === 'boxfull' && !x.shut), 'full, it takes nothing and says so');
ok(typeof Multi.actions(g).putIn === 'function', 'and in a server it goes through the same action for everybody');
console.log(bad ? `catacombs put in: ${bad} failed` : 'catacombs put in: all ok'); process.exit(bad ? 1 : 0);
