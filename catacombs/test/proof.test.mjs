// Proving a prize (rules/proof.js, docs/ACCOUNTS.md, 2026-12-10). A browser never writes a prize to an account: it sends
// a proof of each moment, and the checker replays it. So a real win has to replay to the byte from what the page kept,
// and every way of making one up has to be refused: a world never sent while playing, a step changed, a fingerprint
// missing, a moment that had already happened, somebody else's win, an account that was not there.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Multi = require('../rules/multi.js'), Proof = require('../rules/proof.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

const TAG = 'a1b2c3d4e5f60718', OTHER = '0f1e2d3c4b5a6978';
const w = C.create(map, { above: true, game: 777 }), p = w.me, q = w.join(), cr = w.crown;
cr.prize(p, 'crown', 'lead'); cr.prize(q, 'crown', 'aid'); cr.ready(p); cr.ready(q);
w.goDown(p, w.entrances[0].id); w.goDown(q, w.entrances[0].id);

/* The page's half: a host's lockstep with the recorder on its steps, as the page wires it (multi.js `hooks.played`). */
const trail = new Map(), proofs = [];
const R = Proof.recorder(w, { prize: 'crown', mark: (k, h) => trail.set(k, h), moment: x => proofs.push(x) });
// He has the crown already and stands at the way up (before the world is ever fingerprinted, so the proof's world has it)
p.bag.push({ what: 'crown', id: 'crown1' });
const H = Multi.host(w, Multi.actions(w), () => {}, { played: R.played });
H.act('sign', [TAG]);
let n = 0;
const walk = steps => { for (let i = 0; i < steps; i++, n++) { H.tick({ look: Math.sin(n / 200) }); H.flush(); } };
walk(120 * 75);
ok(p.acct === TAG && q.acct == null, 'the sign action tags only the player who sent it');
ok(trail.size === Math.floor(n / Multi.CHECK), `every fingerprint went to the trail (${trail.size})`);
let used = null; H.act('use', [], r => { used = r; });
for (let i = 0; i < 120 * 10 && !cr.state.won; i++, n++) { H.tick({}); H.flush(); }
walk(Multi.CHECK * 2);   // the fingerprints after the moment are sent before a claim is
ok(used === 'leave' && cr.state.won && cr.state.won.by === p.id, `up the way out with the crown, it is won (${used})`);
const won = proofs.find(x => x.moment === 'won');
ok(won && won.proof, 'the moment came with a proof');
const kb = JSON.stringify(won.proof).length / 1024;
ok(won.k1 - won.k0 >= Proof.SHORTEST && won.k1 - won.k0 <= Proof.EVERY + Proof.SHORTEST, `it starts ${((won.k1 - won.k0) / 120).toFixed(0)} s before the moment (${kb.toFixed(0)} KB before gzip)`);
ok(proofs.every(x => x.moment === 'won'), 'and no other moment was claimed: they had not happened in this world');

/* The checker's half. A copy through JSON, as it travels. */
const claim = () => JSON.parse(JSON.stringify(won));
const t0 = Date.now(), real = Proof.verify(C, map, claim(), trail, TAG);
ok(real.ok, `a real win replays and is accepted (${Date.now() - t0} ms)${real.ok ? '' : ': ' + real.why}`);

const refused = (what, c, tr, tag) => { const v = Proof.verify(C, map, c, tr || trail, tag || TAG); ok(!v.ok, `${what} is refused (${v.why})`); };
refused('another account claiming it', claim(), null, OTHER);
{ const c = claim(); const s = JSON.parse(c.proof.save); s.players[1].acct = OTHER; c.proof.save = JSON.stringify(s); refused('a world edited to put another account on the winning team', c, null, OTHER); }
{ const c = claim(); const s = JSON.parse(c.proof.save); s.players[0].bag.push({ what: 'crown', id: 'x' }); c.proof.save = JSON.stringify(s); refused('a world edited to hold a crown', c); }
{ const c = claim(); c.proof.recs[10][0].push([0, 'use', []]); refused('a step changed (an action slipped in)', c); }
{ const c = claim(); const i = c.proof.recs.findIndex(x => x[1] !== 0); c.proof.recs[i][1] = c.proof.recs[i][1].map(a => [1, 0, a[2], a[3], a[4]]); refused('a step changed (a walk slipped in)', c); }
{ const c = claim(); for (const x of c.proof.recs) if (x.length > 2) x.length = 2; const t = new Map(trail); t.delete([...t.keys()].find(k => k > c.k0 && k < c.k1)); refused('a stretch with a fingerprint never sent', c, t); }
{ const c = claim(); c.proof.recs.pop(); refused('a stretch cut short', c); }
{ const c = claim(); c.moment = 'lid'; refused('a moment that never came', c); }
{ const c = claim(); const t = new Map(trail); t.set(c.k0, (t.get(c.k0) + 1) >>> 0); refused('a world that is not the one fingerprinted', c, t); }
{ const c = claim(); c.prize = 'grail'; refused('a prize that does not exist', c); }

/* Somebody who joins as a guest: the recorder starts from the world it is handed, and its steps match the host's. */
{ const g = C.create(map, { above: true, game: 1 }); const gt = new Map(); let wire = [];
  const R2 = Proof.recorder(g, { prize: 'crown', mark: (k, h) => gt.set(k, h) });
  const G = Multi.guest(g, Multi.actions(g), () => {}, { played: R2.played, loaded: R2.loaded });
  const link = { send: m => wire.push(m) }; const H2 = Multi.host(w, Multi.actions(w), (l, m) => l.send(m), {});
  H2.k = H.k; H2.add(link);
  for (let i = 0; i < Multi.CHECK * 3; i++) { H2.tick({}); H2.flush(); for (const m of wire.splice(0)) G.receive(m); G.pump(0); }
  ok(gt.size >= 2 && [...gt.keys()].every(k => k % Multi.CHECK === 0), `a guest's recorder keeps the fingerprints it plays (${gt.size})`);
  const last = Math.max(...gt.keys()); ok(G.k === H2.k && gt.get(last) != null, 'and plays the same steps as the host'); }

/* The gravediggers' chest, first opened, is made from the game's number (bug found 2026-12-25): the crown kept the number
   its world was created with, so a world loaded from another made a different chest, every guest drifted and had to load
   the whole world again, and the checker refused any stretch with the chest's opening in it. */
{ const w = C.create(map, { above: true, game: 4242 }); w.load(C.create(map, { above: true, game: 777 }).save());   // as the page is after a game: created with one number, playing another
  const p = w.me, cr = w.crown; cr.prize(p, 'crown', 'lead'); cr.ready(p); w.goDown(p, w.entrances[0].id);
  const o = w.levels[1].Q.crown().find(f => f.n === 2).things.find(t => t.what === 'chest'); cr.state.plaque.open = true; w.levels[1].gate('enfer', true);
  const at = w.settle(w.levels[1], o.x + .5, o.y) || w.settle(w.levels[1], o.x - .5, o.y); Object.assign(p, { level: 1, x: at[0], y: at[1], climb: 0 });
  const trail = new Map(), R = Proof.recorder(w, { prize: 'crown', mark: (k, h) => trail.set(k, h), moment: () => {} }), wire = []; let drift = 0;
  const g = C.create(map, { above: true, game: 5 }), link = {}, H = Multi.host(w, Multi.actions(w), (l, m) => wire.push(m), { played: R.played });
  const G = Multi.guest(g, Multi.actions(g), m => H.receive(link, m), { drift: () => drift++ }); H.add(link);
  const go = s => { for (let i = 0; i < s * 120; i++) { H.tick({}); H.flush(); for (const m of wire.splice(0)) G.receive(JSON.parse(JSON.stringify(m))); G.pump(0); } };
  go(3); let r = null; H.act('use', [], x => { r = x; }); go(33);
  ok(r === 'search' && cr.state.plaque.box, `the chest is opened with a guest in the server (${r})`);
  ok(drift === 0 && G.k === H.k, 'and the guest stays in step');
  const v = Proof.verify(C, map, JSON.parse(JSON.stringify(R.proof('piece3'))), trail, TAG); ok(v.why === 'the moment never came', `and the checker plays through its opening to the end (${v.why})`); }

if (bad) { console.error(bad + ' failed'); process.exit(1); }
