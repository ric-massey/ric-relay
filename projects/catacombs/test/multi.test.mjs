// Multiplayer (multi.js, 2026-12-01), without a network: a host and two guests over a pretend wire that carries
// messages as text, a little late, and loses some of the ones sent on the fast channel. Everybody walks and does
// things; one guest comes in at the start, the other half a minute later, and one leaves. Every copy of the world has
// to end exactly as the host's, and a guest whose copy is knocked out of true has to be put right by itself.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Multi = require('../rules/multi.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const gen = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647, r = gen(5);

/* The wire: each end's mail, delivered at the start of the next frame. The fast channel loses one in ten. */
const mail = [];
const wire = (to, m, reliable) => { if (!reliable && r() < .1) return; mail.push([to, JSON.parse(JSON.stringify(m))]); };
const deliver = () => { for (const [to, m] of mail.splice(0)) to(m); };

const hw = C.create(map, { above: true, game: 31 }), hDO = Multi.actions(hw);
hw.goDown(hw.me, hw.entrances[1].id);
const H = Multi.host(hw, hDO, (link, m, rel) => wire(link.to, m, rel));
const guests = [];
function newGuest(n) {
  const w = C.create(map, { above: true, game: 1000 + n }), g = { w, n, joined: false, said: [] };
  g.link = { to: m => g.G && g.G.receive(m) };
  g.G = Multi.guest(w, Multi.actions(w), (m, rel) => wire(msg => H.receive(g.link, msg), m, rel), { you: pid => { g.joined = true; g.G.act('dress', [[n, n + 2, 7]]); g.G.act('rename', ['Guest <' + n + '>  with a long name']); g.G.act('down', [w.entrances[n % 6].id]); } });
  H.add(g.link); guests.push(g); return g;
}
const input = (k, who) => { const a = Math.sin(k / 300 + who * 1.7) * 3; return { mx: Math.cos(a), my: Math.sin(a), look: a, pace: (k / 900 | 0) % 3 === 0 ? 'hurry' : 'walk' }; };
const ACTS = [['toggle'], ['use'], ['swing'], ['chalk'], ['hurl'], ['mark'], ['setMark', ['circle']], ['setMark', ['bogus']], ['join'], ['leave'], ['dress', [[9, 0, 0]]], ['dress', [[1, 1]]], ['rename', [42]]];
let hostRes = 0, guestRes = 0;
function frame(f) {
  deliver();
  for (const g of guests) if (g.G) { g.G.pump(); if (g.joined) { g.G.input(input(f * 2, g.n), f * 16); if (f % 53 === g.n * 7) { const a = ACTS[(f / 53 | 0) % ACTS.length]; g.G.act(a[0], a[1], () => guestRes++); } } }
  if (f % 61 === 0) { const a = ACTS[(f / 61 | 0) % 6]; H.act(a[0], a[1], () => hostRes++); }
  for (let t = 0; t < 2; t++) H.tick(input(H.k, 0)); H.flush();
}
const settle = n => { for (let i = 0; i < n; i++) { deliver(); for (const g of guests) if (g.G) g.G.pump(); } };

H.act('dress', [[3, 4, 5]]); H.act('rename', ['Ric']);   // the host puts on what it chose, and its name, as the server opens
let f = 0; newGuest(1);
for (; f < 30 * 60; f++) frame(f);
const g2 = newGuest(2);
for (; f < 90 * 60; f++) frame(f);
settle(3);
ok(guests.every(g => g.joined && g.w.me === g.w.players[g.G.pid] && g.G.pid > 0), `both guests are in, as players ${guests.map(g => g.G.pid)}`);
ok(guests.every(g => !g.w.me.out), 'and both chose a way down and went in');
ok(hw.players.length === 3, `nobody could make or remove a player by asking (${hw.players.length} players)`);
ok(guests.every(g => g.w.save() === hw.save()), 'every copy of the world is exactly the host\'s after a minute and a half');
ok(hw.players.map(p => p.dress.join('')).join(' ') === '345 137 247' && guests.every(g => g.w.players.every((p, i) => p.dress.join() === hw.players[i].dress.join())), `everybody wears what they chose, in every copy, and a bad choice changes nothing (${hw.players.map(p => p.dress.join('')).join(' ')})`);
ok(hw.players.map(p => p.name).join('|') === 'Ric|Guest 1 with|Guest 2 with' && guests.every(g => g.w.players.every((p, i) => p.name === hw.players[i].name)), `everybody goes by the name they chose, cut to twelve, in every copy, and a name that isn't words changes nothing (${hw.players.map(p => p.name).join('|')})`);
ok(hostRes > 10 && guestRes > 10, `actions came back with what they came to (${hostRes} the host's, ${guestRes} the guests')`);

/* A guest knocked out of true asks for the world again and is put right. */
g2.w.players[1].x += .5; let healed = false;
for (let i = 0; i < 12 * 60 && !healed; i++, f++) { frame(f); settle(1); healed = g2.w.save() === hw.save(); }
ok(healed, 'a guest whose world has drifted is given it again and matches');

/* One leaves: the host takes them out of the world, and the other guest sees the same. */
H.drop(guests[0].link); guests[0].G = null;
for (let i = 0; i < 120; i++, f++) frame(f);
settle(3);
ok(hw.players[1].out && g2.w.players[1].out, 'somebody who leaves climbs out, for everybody');
ok(g2.w.save() === hw.save(), 'and the one still there is still exactly the host\'s');
if (bad) { console.error(bad + ' failed'); process.exit(1); }
