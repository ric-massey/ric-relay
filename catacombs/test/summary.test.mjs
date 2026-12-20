// The summary page out with the crown (2026-12-20; Ric: "everyone can see where everyone traveled. like a strava map
// almost lol", "how many batteries and candles you went through"): every player keeps a record of the way they went
// and what they used up (core.js `p.run`), and draw/crown.js `summary` shows it with draw/route-map.js. This holds the
// record: a line that follows him, pencils given in the order people came down, the five counts, a death marked, a
// record that stays small, and one that every copy of the world keeps the same through a save.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), F = require('../map/floors.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const gen = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647;

const w = C.create(map, { above: true, game: 4242 }); w.join(); w.join();
const [a, b, c] = w.players;
ok(a.run && a.run.ink === null && a.run.legs.length === 0, 'a new player has an empty record and no pencil yet');
w.goDown(a, w.entrances[0].id);
/* a walker of the test's own that keeps to the tunnels: on along the way he faces, turning to the most open way when
   the wall comes near, never back the way he came unless he must */
const head = [0, 0, 0];
const step = (k, who) => {
  const ins = w.players.map((p, i) => {
    if (!who.includes(i)) return { mx: 0, my: 0, look: head[i], pace: 'walk' };
    const l = w.levels[p.level];
    if (k % 30 === 0 && l.ray(p.x, p.y, head[i], 3) < 2.5) {
      let best = head[i], far = -1;
      for (let n = 1; n < 16; n++) { const t = head[i] + (n / 16) * 6.283, d = l.ray(p.x, p.y, t, 8) - (Math.abs(Math.cos(t - head[i]) + 1) < .3 ? 4 : 0); if (d > far) { far = d; best = t; } }
      head[i] = best;
    }
    return { mx: Math.cos(head[i]), my: Math.sin(head[i]), look: head[i], pace: 'walk' };
  });
  w.tick(1 / 120, ins); w.take();
};
let k = 0;
for (; k < 120 * 30; k++) step(k, [0]);
w.goDown(c, w.entrances[0].id);
for (; k < 120 * 600; k++) step(k, [0, 2]);
ok(a.run.ink === 0 && c.run.ink === 1 && b.run.ink === null, 'pencils go in the order people came down, and nobody who stayed up top has one');
ok(a.run.legs.length >= 1 && a.run.legs[0].L === 0, 'his way is kept, on the floor he walked');
const pts = a.run.legs.reduce((n, l) => n + l.p.length / 3, 0);
ok(a.run.m > 50, `the metres he walked are counted (${a.run.m.toFixed(0)} m)`);
ok(pts <= a.run.m / 3 + 2 * a.run.legs.length + 10, `a point every 3 m at most (${pts} points for ${a.run.m.toFixed(0)} m)`);
{ // the line is never off where he went by more than a step or two: its last point is near where he stands
  const l = a.run.legs.at(-1), q = l.p, d = Math.hypot(q[q.length - 3] / 10 - a.x, q[q.length - 2] / 10 - a.y);
  ok(d < 3.5, `the line ends where he is (${d.toFixed(2)} m off)`);
  let back = true; for (let i = 5; i < q.length; i += 3) if (q[i] < q[i - 3]) back = false;
  ok(back, 'its times only go forwards');
}
// standing still holds the line where he stood
{ const before = a.run.legs.at(-1).p.length; for (let n = 0; n < 120 * 40; n++, k++) step(k, [2]);
  ok(a.run.legs.at(-1).p.length === before, 'standing still adds nothing');
  for (let n = 0; n < 120 * 10; n++, k++) step(k, [0, 2]);
  const q = a.run.legs.at(-1).p; let held = false;
  for (let i = before; i + 3 < q.length; i += 3) if (q[i] === q[i - 3] && q[i + 1] === q[i - 2] && q[i + 2] - q[i - 1] >= 20) held = true;
  ok(held || before >= q.length - 3, 'and setting off again after a while keeps the wait on the line');
}

// the five counts
{ const n0 = a.run.n.slice();
  a.bag.push({ id: 'tc1', what: 'candle', left: 1, lit: false }, { id: 'tb1', what: 'bottle' });
  w.light(a, 'tc1'); w.toggle(a); w.toggle(a);   // lit, out, lit again: one candle, two matches
  w.light(a, 'tc1');                              // away
  w.chalk(a);
  w.hurl(a, 'tb1');
  w.change(a);
  const d = a.run.n.map((v, i) => v - n0[i]);
  ok(d[1] === 1, `a candle counts once however often it is lit (${d[1]})`);
  ok(d[2] === 2, `every match struck counts (${d[2]})`);
  ok(d[3] === 1, `a chalk mark counts (${d[3]})`);
  ok(d[4] === 1, `a thing thrown counts (${d[4]})`);
  ok(d[0] === 1, `a set of batteries changed counts (${d[0]})`);
  const red = { id: 'tr1', what: 'candle', red: true, left: .8, lit: false }; a.bag.push(red); const was = a.run.n[1];
  w.light(a, 'tr1'); ok(a.run.n[1] === was, 'the red candle is not one of the candles');
}

// dying marks the spot and ends the stretch
{ const legs = a.run.legs.length; w.hurt(a, 5); ok(a.run.ends.some(e => e.what === 'died' && e.L === a.level), 'a death is marked where he fell');
  for (let n = 0; n < 120 * 20; n++, k++) step(k, [2]);
  w.goDown(a, w.entrances[0].id); for (let n = 0; n < 120 * 5; n++, k++) step(k, [0, 2]);
  ok(a.run.legs.length === legs + 1 && a.run.ink === 0, 'coming down again starts a new stretch, with the same pencil'); }

// every copy keeps it the same
{ const t = C.create(map, { above: true, game: 1 }); t.load(w.save());
  ok(JSON.stringify(t.players.map(p => p.run)) === JSON.stringify(w.players.map(p => p.run)), 'the record comes through a save whole');
  const S = JSON.parse(w.save()); for (const p of S.players) delete p.run; const u = C.create(map, { above: true, game: 1 }); u.load(JSON.stringify(S));
  const v = u.players.find(p => p.out); u.goDown(v, u.entrances[0].id);
  for (let n = 0; n < 240; n++) u.tick(1 / 120, u.players.map(() => ({ mx: 1, my: 0, look: 0, pace: 'walk' })));
  ok(v.run && v.run.legs.length === 1 && v.run.ink != null, 'a world saved before the record began starts one for whoever comes down');
  const per = w.save().length / 1024; ok(per < 400, `ten minutes for two adds little to a save (${per.toFixed(0)} KB in all)`); }

// the map's floors, from the carried maps' own file
{ globalThis.self = globalThis; require('../draw/route-map.js');
  const fl = globalThis.CatacombsRouteMap.floorsOf(F);
  ok(fl.length === 4 && fl.every(f => f.box.length === 4), 'the summary map has the four floors');
  ok(fl[1].rings.some(r => r[3] === 'up') && fl[1].rings.some(r => r[3] === 'down') && fl[0].rings.every(r => r[3] === 'down'), 'with the ways up and down, as the carried map marks them');
  ok(globalThis.CatacombsRouteMap.INKS.length === 12, 'twelve pencils'); }

if (bad) { console.error(`${bad} failed`); process.exit(1); }
