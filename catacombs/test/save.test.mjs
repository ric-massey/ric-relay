// Multiplayer (2026-12-01): everybody in a game runs the same world from the same inputs, and somebody joining one
// already going is handed it by `save` and `load` (core.js). So a world loaded from a save has to go on exactly as the
// original does: same people, same blood, same mobs, same dice. Anything the rules change that `save` misses shows up
// here as the two drifting apart. Three people are put down on the lower floors, off the map, where the cast lives,
// and do things (walk, run, light, swing, chalk, throw, search) on their own deterministic schedule.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Ground = require('../rules/ground.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

/* A little generator of its own, so the test's choices never touch the world's dice. */
const gen = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647;

function start() {
  const w = C.create(map, { above: true, game: 777 }); w.join(); w.join();
  const r = gen(91);
  w.players.forEach((p, i) => {
    if (i === 0) { w.goDown(p, w.entrances[0].id); return; }
    const L = i, b = Ground.LEVELS[L].box, l = w.levels[L];
    for (let n = 0; n < 5000; n++) { const x = b[0] + r() * (b[2] - b[0]), y = b[1] + r() * (b[3] - b[1]), q = w.settle(l, x, y); if (q && l.dist(q[0], q[1]) > .5) { w.goDown(p, w.entrances[0].id); Object.assign(p, { level: L, x: q[0], y: q[1], climb: 0 }); break; } }
  });
  return w;
}
/* The same input and the same actions for a given tick, whichever world is asking. */
function drive(w, k) {
  const r = gen(k * 7919 + 13); const all = w.players.map((p, i) => { const a = Math.sin(k / 240 + i * 2) * 3 + r() * .3; return { mx: Math.cos(a), my: Math.sin(a), look: a, pace: r() < .2 ? 'hurry' : 'walk' }; });
  if (k % 97 === 0) for (const p of w.players) { const a = r(); if (a < .2) w.use(p); else if (a < .35) w.swing(p); else if (a < .45) w.toggle(p); else if (a < .55) w.chalk(p); else if (a < .65) w.hurl(p); else if (a < .7) w.mark(p); }
  w.tick(1 / 120, all); w.take();
}

const A = start(); let k = 0;
for (; k < 120 * 60; k++) drive(A, k);
const text = A.save();
ok(text.length < 2e6, `a save is small enough to send (${(text.length / 1024).toFixed(0)} KB)`);
const B = C.create(map, { above: true, game: 1 }); B.load(text);
ok(B.save() === text, 'a loaded world saves back to exactly what it was given');
ok(B.players.length === 3 && B.players[0] === B.me, 'the players are the same objects the rules hold');
let same = true, at = -1;
for (let n = 0; n < 120 * 90; n++, k++) { drive(A, k); drive(B, k); if (n % 1200 === 0 && A.save() !== B.save()) { same = false; at = n / 120; break; } }
ok(same && A.save() === B.save(), same ? 'the loaded world goes on exactly as the original for a minute and a half' : `they drifted apart by ${at} s`);
{ const S = JSON.parse(A.save()), busy = Object.values(S.mobs.state).reduce((n, a) => n + a.length, 0);
  console.log(`  (by the end: ${S.blood.length} blood, ${S.prints.length} prints, ${S.marks.length} chalk marks, ${S.boxes.length} boxes opened, ${busy} of the cast about, the thing ${S.thing.mode})`); }
/* The areas you have walked into keep their names through a save (bug found 2026-12-07, fixed 2026-12-11): `been`
   was an array, JSON drops names on one, and each area's first notice came again after rejoining. An old save's
   array loads as an empty record rather than breaking. */
{ const w = C.create(map, { game: 5 }), p = w.me; p.been.old = true; p.been.bunker = true;
  const t = C.create(map, { game: 5 }); t.load(w.save());
  ok(!Array.isArray(t.me.been) && t.me.been.old === true && t.me.been.bunker === true, 'the areas you have been to keep their names through a save');
  const S = JSON.parse(w.save()); S.players[0].been = [true]; const u = C.create(map, { game: 5 }); u.load(JSON.stringify(S));
  ok(u.me.been && !Array.isArray(u.me.been), 'and an old save, with the array, loads as a record'); }
if (bad) { console.error(bad + ' failed'); process.exit(1); }
