// Who earns the King's Crown (Ric, 2026-12-10; docs/mockups/catacombs/complete.html): anybody within 40 m, on the same
// floor, of any one lock when it opened, and still on the server when the crown comes out. 40 m is past the voices'
// reach, so standing near enough to talk is not enough. Leaving before it comes out loses it; going in again wins it back.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

const w = C.create(map, { above: true, game: 4242 }), cr = w.crown;
const [a, b, c, d] = [w.me, w.join(), w.join(), w.join()];
for (const [p, n] of [[a, 'Ric'], [b, 'Sam'], [c, 'Ollie'], [d, 'Jules']]) { p.name = n; cr.prize(p, 'crown', p === a ? 'lead' : 'aid'); cr.ready(p); w.goDown(p, w.entrances[0].id); }
const at = (p, L, x, y) => Object.assign(p, { level: L, x, y });

at(a, 1, 100, 100); at(b, 1, 139, 100); at(c, 1, 141, 100); at(d, 0, 100, 100);
cr.saw('plaque', 1, 100, 100);
ok(cr.state.near[a.id] && cr.state.near[b.id] && !cr.state.near[c.id], 'within 40 m of the plaque counts, 41 m does not');
ok(!cr.state.near[d.id], 'the same spot on another floor does not count');
at(d, 0, 234, 170); cr.saw('wall', 0, 234, 178.6);
ok(cr.state.near[d.id] && cr.state.near[d.id].k.join() === 'wall' && cr.state.near[d.id].n === 'Jules', 'one lock is enough, and the name is kept');
cr.saw('plaque', 1, 100, 100); ok(cr.state.near[a.id].k.join() === 'plaque', 'a lock is counted once');

const saved = w.save(), again = C.create(map, { above: true, game: 4242 }); for (let i = 0; i < 3; i++) again.join(); again.load(saved);
ok(again.save() === saved, 'who was near what saves and loads');

w.goUp(d, 'gone'); ok(cr.state.left.includes(d.id), 'a lost connection before the crown comes out is off the server');
w.goUp(b, 'quit'); w.goDown(b, w.entrances[0].id); ok(!cr.state.left.includes(b.id), 'quitting and going in again is back on the server');
a.hp = 0; cr.died(a); ok(cr.state.fell[a.id] === 1, 'the floor somebody first died on is kept');
w.goDown(a, w.entrances[0].id);
a.bag.push({ id: 'crown-test', what: 'crown' }); w.goUp(a, 'left');
const won = cr.state.won;
ok(won && won.earned.slice().sort().join() === [a.id, b.id].sort().join(), 'the crown goes to those near a lock and still here: not 41 m away, not gone');
ok(won.team.includes(c.id) && !won.team.includes(d.id), 'the team listed is everybody still on the server');
w.goUp(c, 'gone'); ok(!cr.state.left.includes(c.id), 'leaving after it is out changes nothing');

if (bad) { console.error(bad + ' failed'); process.exit(1); } console.log('catacombs earning the crown: all ok');
