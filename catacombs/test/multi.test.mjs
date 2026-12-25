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
/* A bad line (2026-12-03, Ric: "its lagging for people who arent the server owner alot"). The reliable channel keeps
   order, so one lost packet holds everything behind it until it is sent again; here it is held for 30 frames at a time,
   now and then, while the fast channel loses one in five and comes out of order. A guest has to keep playing on the
   fast copies through every hold, never ask for the world again because of one, and still end exactly as the host. */
{
  const lag = [], fast = []; let biggest = 0, held = 0, syncs = 0, played = 0, stalled = 0;
  const w3 = C.create(map, { above: true, game: 77 }), g3 = { w: w3 };
  g3.link = { to: m => g3.G && g3.G.receive(m) };
  const wire3 = (to, m, reliable) => { const c = JSON.parse(JSON.stringify(m)); if (!reliable && m.t === 'f') biggest = Math.max(biggest, JSON.stringify(m).length); if (reliable) lag.push([to, c]); else if (r() > .2) fast.push([to, c]); };
  const H3 = Multi.host(hw, hDO, (link, m, rel) => link === g3.link ? wire3(link.to, m, rel) : wire(link.to, m, rel));
  g3.G = Multi.guest(w3, Multi.actions(w3), (m, rel) => { if (m.t === 'sync') syncs++; wire3(msg => H3.receive(g3.link, msg), m, rel); }, { you: () => { g3.G.act('down', [w3.entrances[3].id]); } });
  H3.add(g3.link);
  for (let i = 0; i < 40 * 60; i++) {
    if (i > 300 && i % 200 === 0) held = 30;
    // the fast mail comes in any order; the reliable mail waits while it is held, then all comes at once, in order
    fast.sort(() => r() - .5); for (const [to, m] of fast.splice(0)) to(m);
    if (held > 0) held--; else for (const [to, m] of lag.splice(0)) to(m);
    const before = g3.G.k; played += g3.G.pump(i * 16); if (held > 0 && i > 300 && g3.G.k > before) stalled++;
    if (g3.G.pid != null) g3.G.input(input(i * 2, 3), i * 16);
    for (let t = 0; t < 2; t++) H3.tick(input(H3.k, 0)); H3.flush();
  }
  held = 0; for (let i = 0; i < 5; i++) { for (const [to, m] of fast.splice(0)) to(m); for (const [to, m] of lag.splice(0)) to(m); g3.G.pump(40 * 60 * 16); }
  ok(g3.G.ready && w3.save() === hw.save(), `a guest on a bad line ends exactly as the host (${played} steps played)`);
  ok(biggest > 0 && biggest < 1200, `each fast copy fits in about one packet (the biggest was ${biggest} characters)`);
  ok(syncs === 0, `and never had to ask for the whole world again (${syncs} times)`);
  ok(stalled > 100, `it kept playing while the reliable channel was held (${stalled} frames moved on while it was)`);

  /* Seeing yourself at once: the guest's own movement is played ahead on a copy of the world, the host's word on
     everything else, and the guest's own world is not touched by it. */
  const shadowMade = []; const make = () => { const w = C.create(map, { above: true, game: 5 }); shadowMade.push(w); return w; };
  for (let i = 0; i < 120; i++) { for (const [to, m] of fast.splice(0)) to(m); for (const [to, m] of lag.splice(0)) to(m); g3.G.pump(40 * 60 * 16 + i * 16); H3.tick(input(H3.k, 0)); H3.flush(); }
  const me = w3.players[g3.G.pid], T = 100000; let tm = T;
  const mail3 = now => { for (const [to, m] of fast.splice(0)) to(m); for (const [to, m] of lag.splice(0)) to(m); g3.G.pump(now); };
  // he turns to the way with the most room in front of him, and the host plays that, so nothing is left to send
  let a = 0, room = -1; for (let i = 0; i < 24; i++) { const b = i / 24 * 6.283, d = w3.levels[me.level].ray(me.x, me.y, b, 6); if (d > room) { room = d; a = b; } }
  for (let i = 0; i < 120; i++) { tm += 1000 / 60; mail3(tm); g3.G.input({ mx: 0, my: 0, look: a, pace: 'walk' }, tm); for (let t = 0; t < 2; t++) H3.tick(input(H3.k, 0)); H3.flush(); }
  mail3(tm);
  // then walks that way, hard, with the host's answer not back yet: the movement is sent and the reply sits in the mail
  g3.G.input({ mx: Math.cos(a), my: Math.sin(a), look: a, pace: 'hurry' }, tm);
  for (let i = 0; i < 12; i++) { tm += 1000 / 60; for (let t = 0; t < 2; t++) H3.tick(input(H3.k, 0)); H3.flush(); }
  const sure = w3.save(), at = [me.x, me.y], pose = g3.G.predict(tm, make), went = pose ? (pose.x - at[0]) * Math.cos(a) + (pose.y - at[1]) * Math.sin(a) : 0;
  ok(pose && Multi.POSE.every(f => f in pose), 'a guest is told where it is about to be');
  ok(went > .15, `ahead of the host it has already set off that way (${went.toFixed(2)} m in a fifth of a second, ${room.toFixed(1)} m of room)`);
  ok(w3.save() === sure && shadowMade.length === 1, 'and its own world is just as it was: the walking ahead was done on a copy');
  // the host's steps come in: what is drawn ahead is caught up to, and nothing is left ahead of it
  for (let i = 0; i < 40; i++) { tm += 1000 / 60; mail3(tm); g3.G.input({ mx: Math.cos(a), my: Math.sin(a), look: a, pace: 'hurry' }, tm); for (let t = 0; t < 2; t++) H3.tick(input(H3.k, 0)); H3.flush(); }
  mail3(tm);
  ok(g3.G.acked === g3.G.q && g3.G.predict(tm, make) === null, `once the host has played the movement, nothing is drawn ahead (${g3.G.acked} of ${g3.G.q})`);
  ok(w3.save() === hw.save(), 'and the guest is still exactly the host');
}


/* The host goes, and somebody else hosts it (2026-12-11, Ric: "It's suppose to offer for someone else to host the
   game"). A host, A and B and C as guests; the host leads the crown, A aids. The host's connection goes: A hosts its own
   copy from the step it had reached (`host(..., start)`, `resume`), B comes back as the player he was (`hi`), C never
   comes back, and a stranger who says nothing comes in new. */
{ const post = [], send = (to, m) => post.push([to, JSON.parse(JSON.stringify(m))]), go = () => { for (const [to, m] of post.splice(0)) to(m); };
  const ow = C.create(map, { above: true, game: 41 }); ow.goDown(ow.me, ow.entrances[1].id);
  let OH = Multi.host(ow, Multi.actions(ow), (l, m) => send(l.to, m));
  const mk = n => { const w = C.create(map, { above: true, game: 500 + n }), g = { w, n }; g.link = { to: m => g.G && g.G.receive(m) };
    g.G = Multi.guest(w, Multi.actions(w), m => send(msg => OH && OH.receive(g.link, msg), m), {}); OH.add(g.link); return g; };
  const A = mk(1), B = mk(2), Cg = mk(3), all = [A, B, Cg];
  const run = (Hh, gs, n) => { for (let i = 0; i < n; i++) { go(); for (const g of gs) if (g.G) g.G.pump(); Hh.tick({ mx: 0, my: 0, look: null }); Hh.flush(); } go(); for (const g of gs) if (g.G) g.G.pump(); };
  run(OH, all, 120); OH.act('prize', ['crown', 'lead']); run(OH, all, 60); A.G.act('prize', ['crown', 'aid']); run(OH, all, 600);
  const old = ow.me.id, pids = all.map(g => g.G.pid);
  ok(all.every(g => g.G.ready && g.w.save() === ow.save() && g.G.host === old), `three guests in, every copy the host's, and each knows whose world it is (players ${pids}, host ${old})`);
  ok(ow.crown.state.prizes.crown.lead === old && ow.crown.state.prizes.crown.aid.includes(A.G.pid), 'the host leads the crown and A aids');
  // the host's connection goes: nothing more from him
  OH = null; const k0 = A.G.k, n0 = A.w.players.length;
  A.w.me = A.w.players[A.G.pid]; const NH = Multi.host(A.w, Multi.actions(A.w), (l, m) => send(l.to, m), {}, k0);
  NH.resume(A.w.players.filter(p => !p.gone && p.id !== A.G.pid && p.id !== old).map(p => p.id), old);
  ok(NH.k === k0 && NH.expect.size === 2, `A hosts his own copy from step ${k0}, waiting for the other two`);
  const back = (g, said) => { const w = g.w; g.link = { to: m => g.G && g.G.receive(m) }; g.G = Multi.guest(w, Multi.actions(w), m => send(msg => NH.receive(g.link, msg), m), {}); NH.add(g.link); if (said !== undefined) g.G.receive && send(msg => NH.receive(g.link, msg), { t: 'hi', pid: said }); };
  const bPid = B.G.pid; back(B, bPid); Cg.G = null;
  const stranger = { w: C.create(map, { above: true, game: 999 }), n: 9 }; back(stranger);   // says nothing
  run(NH, [B, stranger], 4 * 120);
  ok(B.G.ready && B.G.pid === bPid && B.w.me === B.w.players[bPid] && B.w.save() === A.w.save(), `B comes back as player ${bPid}, his world exactly the new host's`);
  ok(stranger.G.ready && stranger.G.pid === n0 && A.w.players.length === n0 + 1, `somebody who says nothing comes in new, as player ${stranger.G.pid}`);
  ok(A.w.players[old].gone && A.w.players[old].out, 'the old host has left the world, as a lost connection does');
  ok(A.w.crown.state.prizes.crown.lead === A.G.pid && !A.w.crown.state.prizes.crown.aid.includes(A.G.pid), `and the crown he led is led by A, who hosts now (lead ${A.w.crown.state.prizes.crown.lead})`);
  const before = A.w.crown.state.prizes.crown.lead; send(msg => NH.receive(B.link, msg), { t: 'do', n: 'prize', a: ['crown', 'host'], s: 1 }); run(NH, [B, stranger], 30);
  ok(A.w.crown.state.prizes.crown.lead === before, 'a guest who asks to lead as the host is not listened to');
  ok(!A.w.players[Cg.G === null ? pids[2] : -1].gone, 'C, not back yet, is still waited for');
  run(NH, [B, stranger], Multi.WAIT);
  ok(A.w.players[pids[2]].gone && NH.expect === null && B.w.save() === A.w.save(), `C, not back within ${Multi.WAIT / 120} s, is counted gone, for everybody`);
  ok(Multi.next('cab12') === 'cab12-1' && Multi.next('cab12-1') === 'cab12-2', 'the server goes on as the same name with the next number'); }

// A page from other rules is told to reload, not let in (2026-12-15, Ric: "Make them refresh the page"): a browser kept
// from before a deploy would play a different world from the host's and re-sync over and over. The host stamps its
// build on the world it sends; a guest of another build loads nothing and says `stale`. One too old to say is let in.
{ const pair = (hb, gb) => {
    const q = [], hw2 = C.create(map, { above: true, game: 77 }), H2 = Multi.host(hw2, Multi.actions(hw2), (l, m) => q.push([l.to, JSON.parse(JSON.stringify(m))]));
    H2.build = hb;
    const w2 = C.create(map, { above: true, game: 78 }), out = { stale: 0, joined: false, w: w2 }, link = {};
    const G2 = Multi.guest(w2, Multi.actions(w2), m => H2.receive(link, JSON.parse(JSON.stringify(m))), { you: () => (out.joined = true), stale: () => out.stale++ }, { build: gb });
    link.to = m => G2.receive(m); H2.add(link);
    for (let i = 0; i < 400; i++) { for (const [to, m] of q.splice(0)) to(m); G2.pump(); H2.tick(); H2.flush(); }
    for (const [to, m] of q.splice(0)) to(m); G2.pump();
    out.same = w2.save() === hw2.save(); return out; };
  const a = pair('abc', 'abc'), b = pair('abc', 'xyz'), c = pair(null, 'xyz'), d = pair('abc', null);
  ok(a.joined && a.same && !a.stale, 'the same build is let in and plays the same world');
  ok(b.stale === 1 && !b.same, 'another build loads nothing and is told, once, to reload');
  ok(c.same && !c.stale && d.same && !d.stale, 'a host or page that does not say its build is not checked');
  const fake = { Catacombs: { source: 'a' }, CatacombsMobs: { source: 'b' }, CatacombsCrown: { source: 'c' }, CatacombsWorks: { source: 'w' }, CatacombsGround: { source: 'd' }, CatacombsMath: { source: 'e' }, CatacombsMulti: { source: 'f' } };
  const b1 = Multi.build(fake); fake.CatacombsMobs.source = 'b2';
  ok(typeof b1 === 'string' && Multi.build(fake) !== b1 && Multi.build({}) === null, 'the build is every rules file\'s text, and any change to one changes it'); }

if (bad) { console.error(bad + ' failed'); process.exit(1); }
