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
console.log(bad ? `catacombs cells: ${bad} failed` : 'catacombs cells: all ok'); process.exit(bad ? 1 : 0);
