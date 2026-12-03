/* The weapons (TODO.md, "In order" 1, Ric's answers of 2026-12-02): every swung weapon does the same damage a second,
   the slower the harder, fists, the sledgehammer's knockdown, guns that load from the pack and fire down the line drawn
   in front of you, the hooded man's rifle, where guns and rounds are found, and the 50/50 of seeing rounds before a gun. */
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), G = require('../rules/ground.js');
const R = C.RULES; let bad = 0;
const ok = (c, m) => { if (c) console.log('ok ' + m); else { bad++; console.log('NOT OK ' + m); } };

// the numbers
{ const swung = Object.entries(R.arms).filter(([, A]) => !A.gun);
  ok(swung.every(([, A]) => Math.abs(A.harm / (A.wind + A.rest) - R.dps) < .002), `every swung weapon does ${R.dps * 100} a second (${swung.map(([k, A]) => k + ' ' + (A.harm * 100 / (A.wind + A.rest)).toFixed(1)).join(', ')})`);
  const by = swung.slice().sort((a, b) => a[1].harm - b[1].harm);
  ok(by.every((e, i) => !i || e[1].wind > by[i - 1][1].wind), 'the harder it hits, the longer it winds up');
  ok(swung.every(([, A]) => A.harm <= .7 || A.wind >= .5), 'anything over 70 winds up at least half a second');
  ok(R.arms.knife.harm === .2 && R.arms.pick.harm === .65 && R.arms.pick.wind === .4 && R.arms.sledge.harm === .98 && R.fists.harm === .1, "Ric's numbers: knife 20, pick 65 at 0.4 s, sledgehammer 98, fists 10");
  ok(R.arms.sledge.fell === 1.5 && R.arms.sledge.rest > R.arms.sledge.fell, 'the sledgehammer puts you down 1.5 s, less than it takes to swing again');
  ok(Object.values(R.arms).filter(A => A.gun).every(A => A.harm === .75 && A.wind === 1), 'a round does 75, after a second raising the gun'); }

// a world with two people facing each other in a tunnel
function pair(game = 5) {
  const w = C.create(map, { calm: true, game }), p = w.me, q = w.join(), l = w.levels[1];
  let at = null; for (let x = -200; x < 400 && !at; x += 7) for (let y = -150; y < 400 && !at; y += 7) { const s = w.settle(l, x, y); if (s && l.ray(s[0], s[1], 0, 12) > 10) at = s; }
  for (const o of [p, q]) Object.assign(o, { level: 1, out: false, climb: 0, climbTo: 0, dead: 0, hp: 1, bleed: 0, vx: 0, vy: 0, lamp: true, charge: 1 });
  [p.x, p.y] = at; q.x = at[0] + .8; q.y = at[1]; p.look = p.body = 0; q.look = q.body = Math.PI;
  if (w.mobs) w.mobs.tick = () => {}; return { w, p, q, at, l };
}
const run = (w, s, n = 2) => { for (let k = 0; k < s * 120; k++) w.tick(1 / 120, Array(n).fill({ look: w.players[0].look })); };

{ const { w, p, q } = pair(); p.arm = null;
  ok(w.swing(p), 'with nothing on the loop, he swings his fists'); run(w, .2); ok(Math.abs(q.hp - .9) < .02, `and a punch takes 10 (${((1 - q.hp) * 100).toFixed(0)})`); }
{ const { w, p, q } = pair(); p.arm = 'sledge'; w.swing(p); run(w, .5); ok(q.hp === 1, 'the sledgehammer has not landed at half a second');
  run(w, .15); ok(Math.abs(q.hp - .02) < .02 && q.down > 0, `then it lands, for 98, and he is on the floor (${((1 - q.hp) * 100).toFixed(0)})`);
  const x = q.x; for (let k = 0; k < 120; k++) w.tick(1 / 120, [{}, { mx: -1, my: 0 }]); ok(q.x === x && !w.swing(q), 'down, he cannot move or swing');
  run(w, 1.4); ok(q.down === 0, 'and in 1.5 s he is up'); }
{ const { w, p, q } = pair(); p.arm = 'pistol'; p.loaded = 0; p.bag = p.bag.filter(t => t.what !== 'rounds');
  w.take(); ok(!w.swing(p) && w.take().some(e => e.type === 'click'), 'an empty gun with no rounds clicks');
  p.bag.push({ id: 'r1', what: 'rounds', n: 12 }); ok(w.swing(p) && p.load > 0, 'with rounds in the pack, he loads it first'); run(w, R.rounds.load + .1);
  ok(p.loaded === R.arms.pistol.holds && p.bag.find(t => t.what === 'rounds').n === 4, `it takes what it holds (${p.loaded}), the rest stay in the pack`);
  const a = w.aim(p); ok(a.who === q && Math.abs(a.d - .8) < .4, `the line in front of him ends on the man in front (${a.d.toFixed(2)} m)`);
  w.swing(p); run(w, .9); ok(q.hp === 1, 'nothing for most of a second while the gun comes up'); run(w, .2);
  ok(Math.abs(q.hp - .25) < .02 && p.loaded === R.arms.pistol.holds - 1, 'then the round goes where the line was: 75'); ok(w.mobs.state.shots.some(s => s.who === p.id), 'with the tracer and the bang the hooded men have');
  q.y += 3; const b = w.aim(p); ok(!b.who && b.d > 5, `with nobody in it, the line runs to the wall (${b.d.toFixed(1)} m)`); }
{ const w = C.create(map, { calm: true }), p = w.me; p.bag = p.bag.filter(t => t.what !== 'rounds');
  w.stow(p, 'rounds', { n: 7 }); const t = { what: 'rounds', n: 6 }; const o = { kind: 'item', id: 'zz', what: 'rounds', thing: t, level: 0, x: p.x, y: p.y };
  w.pickUp(p, o); ok(p.bag.find(t => t.what === 'rounds').n === 10 && t.n === 3, 'no more than 10 rounds are carried; the rest are left'); }
{ const w = C.create(map, { calm: true }), m = w.mobs; ok(m.MOBS.hooded.harm === .75 && m.MOBS.hooded.rounds === 4, "a hooded man's round does 75, and his rifle holds 4 when he falls");
  const p = w.me; Object.assign(p, { level: 2, x: 0, y: 0, out: false }); m.state.hooded.push({ level: 2, x: .5, y: 0, dead: 0, pair: 0 });
  m.struck(p, () => true, { harm: 1 }); const g = w.items(2, .5, 0, 2).find(o => o.what === 'rifle'); ok(g && g.thing.loaded === 4, 'killed (he has 100), he leaves his rifle with 4 rounds in it');
  m.state.hooded[0].dead = 0; m.struck(p, () => true, { harm: 1 }); ok(w.items(2, .5, 0, 2).filter(o => o.what === 'rifle').length === 1, 'once: killed again, there is no second rifle'); }

// what is found where
function things(game) { const g = C.create(map, { calm: true, game }), all = []; for (let L = 0; L < 4; L++) { const l = g.levels[L], b = G.LEVELS[L].box, seen = new Map();
  for (let x = b[0]; x < b[2]; x += 20) for (let y = b[1]; y < b[3]; y += 20) for (const o of l.around(x + 10, y + 10, 15)) if (o.search && !seen.has(o.id)) seen.set(o.id, o);
  for (const o of seen.values()) all.push({ o, L, set: l.Q ? l.Q.setAt(o.x, o.y) : null, slots: g.box(o).slots.filter(Boolean).map(t => t.what) }); } return all; }
{ let chests = 0, pistols = 0, wrong = 0, bats = 0, top = 0, guns = 0; const where = {};
  for (let game = 1; game <= 12; game++) for (const f of things(game)) { const has = w => f.slots.includes(w);
    if (f.L === 3 && f.o.search === 'chest') { chests++; if (has('pistol')) pistols++; }
    if (f.slots.some(w => R.arms[w] && R.arms[w].gun) && !(f.L === 3 && f.o.search === 'chest')) guns++;
    if (has('bat')) bats++; if (has('rounds')) { where[f.o.search] = (where[f.o.search] || 0) + 1; if (['skeleton', 'bucket', 'barrel', 'cart'].includes(f.o.search)) wrong++; if (f.L === 0) top++; } }
  ok(!guns, 'no gun is found anywhere but floor 4\'s chests'); ok(pistols / chests > .15 && pistols / chests < .35, `about one chest in four on floor 4 has a pistol (${pistols} of ${chests} over 12 games)`);
  ok(!bats, 'the bat is never found by searching: only traded'); ok(!wrong && !top, `rounds only where they fit: on the dead, in bags and the bunkers (${Object.entries(where).map(([k, n]) => k + ' ' + n).join(', ')}), never on the first floor`); }
/* The 50/50 (Ric: "they should be something you have a 50/50 chance on seeing beofre you get a gun"). A run, as the
   README's three hours: about 45 minutes a floor, stopping to search something every 2.5 minutes, so 18 things a floor
   in a random order; on floor 4 he searches until he finds a gun. Over many games and walks, how often were rounds
   turned up before the gun. (A hooded man's rifle comes earlier for somebody who kills one; that is a fight, not luck.) */
{ let seen = 0, runs = 0; for (let game = 1; game <= 12; game++) { const all = things(game); let s = game * 7919;
    const rnd = () => (s = s * 16807 % 2147483647) / 2147483647, shuffle = a => { for (let i = a.length; i-- > 1;) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
    for (let walk = 0; walk < 40; walk++) { let rounds = false, gun = false;
      for (let L = 0; L < 3; L++) for (const f of shuffle(all.filter(f => f.L === L)).slice(0, 18)) if (f.slots.includes('rounds')) rounds = true;
      for (const f of shuffle(all.filter(f => f.L === 3))) { if (f.slots.includes('pistol')) { gun = true; break; } if (f.slots.includes('rounds')) rounds = true; }
      if (gun) { runs++; if (rounds) seen++; } } }
  ok(seen / runs > .4 && seen / runs < .6, `about half of runs see rounds before they find a gun (${(seen / runs * 100).toFixed(0)}% of ${runs})`); }
if (bad) { console.error(bad + ' failed'); process.exit(1); } else console.log('catacombs weapons: all ok');
