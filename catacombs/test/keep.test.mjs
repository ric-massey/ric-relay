// A saved game (rules/keep.js, 2026-12-16, Ric: "you come back where u stood with everything you had", "the saves should
// be able to load into an updated one too"). Three people play a while on the lower floors with the cast about; the
// game is saved; a fresh page opens it. Everybody has to come back where they stood with what they had, the floor and
// the prize as they were, the cast where it was, and the host alone in until the others come back as who they were.
// A save missing a kind of monster, or one whose players lack a field a newer game has, still opens; one from a newer
// version is refused, never half loaded.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Ground = require('../rules/ground.js'), Keep = require('../rules/keep.js'), Multi = require('../rules/multi.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const gen = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647;

function start() {
  const w = C.create(map, { above: true, game: 4242 }); w.join(); w.join();
  const r = gen(17);
  w.players.forEach((p, i) => {
    p.name = ['Ric', 'Mara', 'Theo'][i];
    if (i === 0) { w.goDown(p, w.entrances[0].id); return; }
    const L = i, b = Ground.LEVELS[L].box, l = w.levels[L];
    for (let n = 0; n < 5000; n++) { const x = b[0] + r() * (b[2] - b[0]), y = b[1] + r() * (b[3] - b[1]), q = w.settle(l, x, y); if (q && l.dist(q[0], q[1]) > .5) { w.goDown(p, w.entrances[0].id); Object.assign(p, { level: L, x: q[0], y: q[1], climb: 0, climbDown: false }); break; } }
  });
  return w;
}
function drive(w, k) {
  const r = gen(k * 7919 + 13); const all = w.players.map((p, i) => { const a = Math.sin(k / 240 + i * 2) * 3 + r() * .3; return { mx: Math.cos(a), my: Math.sin(a), look: a, pace: r() < .2 ? 'hurry' : 'walk' }; });
  if (k % 97 === 0) for (const p of w.players) { const a = r(); if (a < .2) w.use(p); else if (a < .35) w.swing(p); else if (a < .45) w.toggle(p); else if (a < .55) w.chalk(p); }
  w.tick(1 / 120, all); w.take();
}

const A = start();
for (let k = 0; k < 120 * 60; k++) drive(A, k);
const text = A.save(), S = JSON.parse(text);
const keep = Keep.make(text, 7200, { host: 0, name: 'The way down', prize: 'crown' });
const packed = JSON.stringify(keep);
ok(packed.length < text.length, `a save is smaller than the world it came from (${(packed.length / 1024).toFixed(0)} KB of ${(text.length / 1024).toFixed(0)} KB)`);
ok(!('blood' in keep.world) && !('prints' in keep.world) && !keep.world.players.some(p => 'director' in p), 'what only lasts a moment is left out');

// a fresh page opens it
const B = C.create(map, { above: true, game: 1 });
Keep.into(C, map, B, JSON.parse(packed));
const T = JSON.parse(B.save());
ok(B.game === A.game && T.time === S.time, 'the same game, at the same time');
ok(B.me === B.players[0] && !B.me.gone && !B.me.away, 'the host is in, as the host');
const same = (a, b, keys) => keys.every(k => JSON.stringify(a[k]) === JSON.stringify(b[k]));
ok(same(B.players[0], S.players[0], ['level', 'x', 'y', 'hp', 'bag', 'charge', 'out']), 'the host stands where they stood, with everything they had');
ok(B.players.slice(1).every(p => p.away && p.gone && p.out), 'everybody else is away until they come back');
ok(JSON.stringify(T.dropped) === JSON.stringify(S.dropped.concat(T.dropped.slice(S.dropped.length))) && same(T, S, ['searched', 'boxes', 'marks']), 'the floor, what was searched and the chalk marks are as they were');
ok(JSON.stringify(T.crown) === JSON.stringify(S.crown) || (T.crown && S.crown && T.crown.game === S.crown.game), "the prize's progress is kept");
const cast = s => Object.entries(s.mobs.state).filter(([k]) => !['shots', 'drops', 'breath', 'dust', 'candles'].includes(k)).map(([k, v]) => k + v.length).join();
ok(cast(T) === cast(S), `the cast is where it was (${Object.values(S.mobs.state).reduce((n, a) => n + a.length, 0)} about)`);
ok(T.blood.length === 0 && T.prints.length === 0, 'blood and footprints start fresh');

// Mara comes back, as Mara
const mara = B.players[1], was = JSON.parse(JSON.stringify(S.players[1]));
const DO = Multi.actions(B);
Multi.step(B, DO, [[1, 'back', []]], B.players.map(() => null));
ok(!mara.away && !mara.gone && same(mara, was, ['level', 'bag', 'hp', 'name']) && mara.out === was.out, 'Mara comes back where she stood, with what she had');
ok(Keep.waiting(B).map(p => p.name).join() === 'Theo', 'Theo can still come back; Mara is taken');
Multi.step(B, DO, [[1, 'back', []]], B.players.map(() => null));
ok(!mara.away, 'coming back twice does nothing');

// it goes on as a world: a minute of play, saved and loaded, stays the same
const D = C.create(map, { above: true, game: 1 }); D.load(B.save());
let apart = false; for (let k = 0; k < 120 * 30; k++) { drive(B, k); drive(D, k); }
apart = B.save() !== D.save();
ok(!apart, 'the opened game plays on in lockstep like any other');

// An update: a save whose players lack a field the game now has, and that has no list for a kind of monster, still opens
{ const old = JSON.parse(packed); for (const p of old.world.players) delete p.mark; delete old.world.mobs.state.seven; old.world.mobs.state.nolonger = [{ x: 1 }];
  const E = C.create(map, { above: true, game: 1 }); let threw = null; try { Keep.into(C, map, E, old); } catch (e) { threw = e; }
  const U = threw ? null : JSON.parse(E.save());
  ok(!threw && U.players[0].mark === 'arrow' && Array.isArray(U.mobs.state.seven) && !('nolonger' in U.mobs.state), 'a save from before an update opens: new fields start fresh, a monster no longer in the game is left out'); }
// one from a newer version is refused
{ const E = C.create(map, { above: true, game: 1 }); let why = '';
  try { Keep.into(C, map, E, Object.assign(JSON.parse(packed), { kv: Keep.V + 1 })); } catch (e) { why = e.message; }
  ok(why === 'too new' && E.game === 1, 'a save from a newer version is refused, and the world is left alone'); }
// the list's line
{ const s = Keep.summary(keep, [2, 3]); ok(s.who.join() === 'Ric,Mara,Theo' && s.floor === (S.players[0].out ? 0 : S.players[0].level + 1) && s.locks[0] === 2, 'the list says who was in it, the floor and the locks'); }

// Over the wire: the host opens the save as a server; somebody says they were Mara and is Mara again, somebody new comes
// in as a new player, and somebody else saying they were Mara too is not given her twice.
{ const H0 = C.create(map, { above: true, game: 1 }); Keep.into(C, map, H0, JSON.parse(packed));
  const q = [], H = Multi.host(H0, Multi.actions(H0), (l, m) => q.push([l.to, JSON.parse(JSON.stringify(m))]), {}, 7200);
  const guest = pick => { const w = C.create(map, { above: true, game: 9 }), g = { w, asked: null, pid: null }, link = {};
    const G = Multi.guest(w, Multi.actions(w), m => H.receive(link, JSON.parse(JSON.stringify(m))), { you: pid => (g.pid = pid), who: (list, answer) => { g.asked = list.map(x => x.name); answer(pick(list)); } });
    link.to = m => G.receive(m); H.add(link); g.G = G; g.link = link; return g; };
  const run = n => { for (let i = 0; i < n; i++) { for (const [to, m] of q.splice(0)) to(m); H.tick(); H.flush(); } for (const [to, m] of q.splice(0)) to(m); };
  const a = guest(list => list.find(x => x.name === 'Mara').pid); run(60);
  const b = guest(() => null); run(60);
  const c = guest(() => 1); run(60);
  for (const g of [a, b, c]) g.G.pump();
  ok(a.asked && a.asked.join() === 'Mara,Theo' && a.pid === 1 && !H0.players[1].away, 'asked who they were, the one who says Mara is Mara again');
  ok(b.pid === 3 && H0.players.length >= 4, 'somebody new comes in as a new player');
  ok(c.asked && c.asked.join() === 'Theo' && c.pid !== 1, 'Mara, once taken, is not offered or given again');
  ok(a.w.save() === H0.save() && b.w.save() === H0.save(), 'and everybody plays the same world');
  // Mara leaves and comes back the same session: she is offered again and is Mara again (Ric, 2026-12-16: "offer them
  // their old player"); somebody who came in new and leaves is not
  H.drop(a.link); H.drop(b.link); run(30);
  const d = guest(list => (list.find(x => x.name === 'Mara') || {}).pid ?? null); run(60); d.G.pump();
  ok(d.asked && d.asked.includes('Mara') && d.pid === 1 && !H0.players[1].away && !H0.players[1].gone && !d.asked.includes(H0.players[3].name || 'Nobody'), 'a player who came back and left again is offered again, and is that player once more');
  ok(d.w.save() === H0.save(), 'and plays the same world'); }

// The checker's half (rules/proof.js): a save is the world that was played, or it is refused; and the game carried on
// from it begins with a fingerprint the checker can work out from the save alone.
{ const Proof = require('../rules/proof.js'), trail = new Map([[7200, Multi.hash(text)]]);
  ok(Proof.verifySave(C, map, { k: 7200, world: text, keep }, trail).ok, 'a save of the world that was played is good');
  const other = JSON.parse(text); other.players[0].hp = 0.01;
  ok(!Proof.verifySave(C, map, { k: 7200, world: JSON.stringify(other), keep }, trail).ok, 'a world nobody fingerprinted is refused');
  const forged = JSON.parse(packed); forged.world.players[0].bag = [];
  ok(!Proof.verifySave(C, map, { k: 7200, world: text, keep: forged }, trail).ok, "a save that is not the world's is refused");
  ok(!Proof.verifySave(C, map, { k: 9600, world: text, keep }, trail).ok, 'so is one at a step never fingerprinted');
  const opened = C.create(map, { above: true, game: 3 }); Keep.into(C, map, opened, JSON.parse(packed));
  ok(Proof.start(C, map, JSON.parse(packed)) === Multi.hash(opened.save()), "the checker works out the first fingerprint of a game carried on from a save, as the host's page does"); }

if (bad) { console.error(bad + ' failed'); process.exit(1); }
console.log('catacombs keep: all ok');
