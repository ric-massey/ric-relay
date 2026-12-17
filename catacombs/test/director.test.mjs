// What comes to you, since the director was taken out (2026-12-16, Ric: "removing the director might be the good choice
// because the borrowed and red one are suppose to be the scary monsters in the kings crown"). What this holds: the
// Borrowed and the red one come again 10 to 15 minutes after a visit, on their own floor, the red one after his sign;
// the third man comes with the red candle lit and goes when it is put out, and if it burns down in your hand he is
// there (the dark, the earth); the red candle lasts three minutes; the wisp and the Court are off; the Borrowed's two
// lines (the Rue d'Enfer plaque, any way off floor 2); a save taken in the middle goes on exactly as the original; nothing in it kills.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

// standing in the passage beside a crown place: the plaque on floor 2, the bone door on floor 3
function at(L, n, from = 1, game = 4) {
  const g = C.create(map, { game }), l = g.levels[L], f = l.Q.crown().find(c => c.n === n); let spot = null;
  for (let r = from; r < 30 && !spot; r += .5) for (let a = 0; a < 6.28; a += .2) { const x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r; if (l.dist(x, y) > .6) { spot = [x, y]; break; } }
  const p = g.me; Object.assign(p, { level: L, x: spot[0], y: spot[1], look: 0, out: false, off: 60, hp: 1, dead: 0, lamp: true, charge: 1 });
  return { g, p, M: g.mobs, MB: g.mobs.MOBS };
}
const redCandle = (p, left = 0.8) => { const c = { id: 'red1', what: 'candle', red: true, lit: true, left }; p.bag.push(c); p.use = c.id; return c; };
const walk = k => ({ mx: Math.cos(k / 170) * .4, my: Math.sin(k / 170) * .4 });
const has = (p, what) => p.bag.some(t => t.what === what);
const run = (g, s, inp = () => ({}), hz = 120) => { const ev = []; for (let k = 0; k < s * hz; k++) { g.tick(1 / hz, inp(k)); ev.push(...g.take()); } return ev; };

/* ---- the red candle: three minutes ---- */
{ const { g, p } = at(1, 1); const c = redCandle(p); let t = 0;
  while (p.bag.includes(c) && t < 400) { g.tick(1 / 20, {}); g.take(); t += 1 / 20; }
  ok(Math.abs(t - 180) < 2, `the chest's red candle burns ${t.toFixed(0)} s, three minutes (Ric)`); }

/* ---- the third man: lit, he is with you, but lays no prints of his own while it burns (Ric, 2026-12-17: "Turn off his
   live prints for now except for the ones the run at you before the scare"); a save in the middle ---- */
{ const { g, p, M, MB: MB_ } = at(1, 1); redCandle(p, 0.8);
  g.tick(1 / 120, {}); g.take();
  ok(M.state.third.length === 1 && M.state.third[0].who === p.id, 'light the red candle and he comes');
  let printed = false; const B = C.create(map, { game: 4 }); let saved = false, same = null;
  for (let k = 0; k < 120 * 60; k++) {
    g.tick(1 / 120, walk(k)); g.take();
    const m = M.state.third[0];
    if (m && m.prints.length) printed = true;
    if (!saved && m && k === 120 * 15) { B.load(g.save()); saved = k; }
    if (saved && k > saved && k < saved + 120 * 20) { B.tick(1 / 120, walk(k)); B.take(); if (k === saved + 120 * 20 - 1) same = B.save() === g.save(); }
  }
  ok(!printed && p.steps > 20 && !MB_.third.walk, `a minute walking with it lit (${p.steps} steps): no prints beside yours, none early, none on ahead`);
  ok(same === true, 'a save in the middle of his visit goes on exactly as the original for 20 s');
  p.bag.find(t => t.id === 'red1').lit = false; const ev = run(g, 1).map(e => e.type);
  ok(!M.state.third.length && !ev.includes('thirdscare') && !has(p, 'earth'), 'put it out and he is simply gone'); }

const haunt = (g, p, M, dx = -6) => { M.state.borrowed.length = 0; const m = { who: p.id, level: p.level, x: p.x + dx, y: p.y, keep: 6, born: g.time - 60, until: g.time + 900, prank: g.time + 900, busy: g.time + 900, path: [], gait: 0, steps: 0, seen: true, dir: 0, gone: 0, coat: 0 }; M.state.borrowed.push(m); return m; };
/* ---- burnt down: a note is left with an X where he lies, and he never moves (Ric, 2026-12-17: "move his body to a
   different location then where it is now not make it so he is moving around"; "Note marks his body") ---- */
{ const { g, p } = at(1, 1); const CR = g.crown; CR.prize(p, 'crown', 'lead'); CR.ready(p); const st = CR.state, B = g.levels[1].Q.crown().find(c => c.n === 5).things[0], was = [B.x, B.y];
  redCandle(p, 0.01); run(g, 8, () => ({}), 20);
  const notes = () => g.items(1, p.x, p.y, 3).filter(o => o.what === 'rednote').length + p.bag.filter(t => t.what === 'rednote').length;
  ok(st.noted && notes() === 1, 'the candle burnt out: "The Red Candle" is left at your feet');
  ok(B.x === was[0] && B.y === was[1] && CR.bodyAt()[0] === B.x && CR.bodyAt()[1] === B.y && B.him, 'and he lies where he lay, at the end of his trail');
  CR.burnt(p); ok(notes() === 1, 'once a game');
  Object.assign(p, { x: B.x + .5, y: B.y });
  ok(!CR.sees(p, B), 'without the note, and the candle out, nothing to search');
  ok(g.stow(p, 'rednote', { x: B.x, y: B.y }) && CR.sees(p, B), 'with "The Red Candle" note, he can be searched, candle or none');
  const B3 = C.create(map, { game: 4 }); B3.load(g.save()); ok(B3.crown.state.noted, 'a save keeps that the note was left');
  st.moved = { x: 1, y: 2, a: 0, by: 'x', set: true }; delete st.noted; const B4 = C.create(map, { game: 4 }); B4.load(g.save());
  ok(B4.crown.state.noted && !B4.crown.state.moved, 'a save from when a burnt-out candle moved him loads with him at the end of his trail'); }
/* ---- the red candle lit: his shovel in the wall every minute, a grunt every 40 s; and no Borrowed (Ric, 2026-12-17) ---- */
{ const { g, p, M } = at(1, 1); redCandle(p, 0.8); const digs = [], grunts = []; const t0 = g.time;
  for (let k = 0; k < 20 * 181; k++) { g.tick(1 / 20, {}); for (const e of g.take()) { if (e.type === 'thirddig') digs.push(g.time - t0); if (e.type === 'thirdgrunt') grunts.push(g.time - t0); } }
  ok(digs.length === 2 && Math.abs(digs[0] - 60) < .2 && Math.abs(digs[1] - 120) < .2, `three minutes lit: his shovel in the wall at ${digs.map(v => v.toFixed(0)).join(', ')} s`);
  ok(grunts.length === 4 && grunts.every((v, i) => Math.abs(v - 40 * (i + 1)) < .2), `and a grunt at ${grunts.map(v => v.toFixed(2)).join(', ')} s`); }
{ const { g, p, M } = at(1, 1); const m = haunt(g, p, M); redCandle(p, 0.8); const until = m.until;
  const ev = run(g, 20); ok(M.state.borrowed.includes(m) && m.gone > g.time && Math.abs(m.until - until - 20) < .1 && !ev.some(e => e.type === 'prank' || e.type === 'igotyou'), 'holding the red candle lit, the Borrowed waits out of sight, his visit stopped');
  p.bag.find(t => t.id === 'red1').lit = false; run(g, 2); ok(!(m.gone > g.time + 5) && Math.abs(m.until - until - 20) < .2, 'put it out and his visit goes on'); }
/* ---- his ending: green prints running at you, out of the dark in front, reaching you as the candle dies (Ric, 2026-12-17) ---- */
for (const L of [1, 2]) { const { g, p, M } = at(L, L === 1 ? 1 : 4, L === 1 ? 1 : 8); const c = redCandle(p, 0.03); g.tick(1 / 120, {}); g.take();
  let first = null, nearest = 1e9, scareAt = null, runAt = null; const m = M.state.third[0];
  for (let k = 0; k < 120 * 10 && scareAt == null; k++) { g.tick(1 / 120, {}); const ev = g.take();
    const run = m ? m.prints.filter(f => f.run) : [];
    if (run.length && first == null) { first = Math.hypot(run[0].x - p.x, run[0].y - p.y); runAt = g.time; }
    if (run.length) nearest = Math.min(nearest, Math.hypot(run.at(-1).x - p.x, run.at(-1).y - p.y));
    if (ev.some(e => e.type === 'thirdscare')) scareAt = g.time; }
  ok(first != null && first > 4, `floor ${L + 1}: his prints come running from in front of you (the first ${first != null ? first.toFixed(1) : '?'} m off)`);
  ok(scareAt != null && runAt != null && scareAt - runAt > 1.5 && scareAt - runAt < 2.6 && nearest < 1, `and reach you (${nearest.toFixed(2)} m) as it goes out, ${scareAt != null && runAt != null ? (scareAt - runAt).toFixed(1) : '?'} s after they start: then the scare`); }
/* ---- let it burn down in your hand: he is there, the dark, the earth; on floor 3 too ---- */
for (const L of [1, 2]) { const { g, p, M } = at(L, L === 1 ? 1 : 4, L === 1 ? 1 : 8); redCandle(p, 0.03);
  const evs = run(g, 10), ev = evs.map(e => e.type);
  ok(evs.some(e => e.type === 'closeup' && e.n === 55 && e.who === p.id) && p.faces.includes(55), 'his face, close up (55)');
  ok(ev.includes('thirdcomes') && ev.includes('thirdscare') && ev.includes('thirdend') && !M.state.third.length, `floor ${L + 1}: the candle burns out in your hand and he is there`);
  ok(has(p, 'earth') && p.dark > 0 && p.hp === 1 && !p.dead, 'your light gone a moment, wet earth in your pack, and he never hurts you'); }

/* ---- dropped in its last seconds it has not burnt out in your hand: he is only gone (Ric, 2026-12-17: "dropping in the
   last 2 sec shouldn't count as burning out") ---- */
{ const { g, p, M } = at(1, 1); redCandle(p, 1.5 / 225); g.tick(1 / 120, {}); g.take(); run(g, .5);
  ok(M.state.third.length === 1, 'he is there with a second of candle left');
  g.putDown(p, 'red1'); const ev = run(g, 5).map(e => e.type);
  ok(!M.state.third.length && !ev.includes('thirdscare') && !has(p, 'earth') && !(p.faces || []).includes(55) && !g.crown.state.noted, 'dropped in its last second: no scare, no earth, no note'); }

/* ---- his mound (Ric, 2026-12-17): once a game, fresh earth across the passage between the candle holder and a partner
   10 m or more behind, in no light and 3 m from everybody, a true wall for everybody; failing that, in front of them
   late in the candle; gone when the candle goes out ---- */
const TRAIL = [[-32.1, 309], [-24.4, 305.9], [-23.4, 306.6], [-26.2, 309.7], [-26.2, 311.1], [-22.3, 314.6], [-22, 316.7], [-24.1, 319.2], [-23.7, 320.6], [-21.3, 323.4], [-20.9, 325.1], [-23.7, 328.6], [-23.7, 330.4], [-20.9, 333.5], [-22.3, 336], [-24.1, 337.7], [-23.7, 339.8], [-21.6, 342.3], [-21.6, 343.7], [-25.1, 347.2], [-26.9, 353.5], [-26.9, 359.8]];
const down = (q, x, y) => Object.assign(q, { level: 1, x, y, look: Math.PI / 2, out: false, off: 60, hp: 1, dead: 0, lamp: false, charge: 1 });
{ const g = C.create(map, { game: 4 }), p = g.me, q = g.join(), M = g.mobs, l = g.levels[1];
  down(p, -26.9, 359.8); down(q, -25.4, 347.5); const c = redCandle(p, 0.8); let made = null, at = null;
  for (let k = 0; k < 120 * 40 && !made; k++) { g.tick(1 / 120, [{}, {}]); for (const e of g.take()) if (e.type === 'thirdmound') { made = e; at = g.time; } }
  const o = M.state.mounds[0];
  ok(made && made.side === 'behind' && at >= 15 && o, `a mound comes up behind the candle holder, ${at != null ? at.toFixed(0) : '?'} s after it is lit`);
  ok(o && Math.hypot(o.x - p.x, o.y - p.y) > o.r + 3 && Math.hypot(o.x - q.x, o.y - q.y) > o.r + 3 && o.y < p.y && o.y > q.y, 'between them, and 3 m or more from both');
  ok(o && !g.litAt(1, o.x, o.y) && l.dist(o.x, o.y) < -0.5, 'in no light, and solid');
  const B = C.create(map, { game: 4 }); B.load(g.save()); B.tick(1 / 120, [{}, {}]); g.tick(1 / 120, [{}, {}]); B.take(); g.take();
  ok(B.save() === g.save() && B.mobs.state.mounds.length === 1, 'a save keeps it, and goes on the same');
  for (let k = 0; k < 120 * 8; k++) { g.tick(1 / 120, [{ mx: 0, my: -0.5 }, { mx: 0, my: 0.5 }]); g.take(); }
  ok(p.y > o.y + o.r && q.y < o.y - o.r, `a true wall: walking at it, neither gets through (${p.y.toFixed(1)} and ${q.y.toFixed(1)}, the mound ${(o.y - o.r).toFixed(1)} to ${(o.y + o.r).toFixed(1)})`);
  c.lit = false; const ev = run(g, 1).map(e => e.type);
  ok(ev.includes('thirdmoundfall') && !M.state.mounds.length && l.dist(o.x, o.y) > 0.3, 'the candle out: it drops, and the passage is open');
  c.lit = true; p.use = c.id; run(g, 30); ok(!M.state.mounds.length, 'once a game: lit again, no second'); }
{ const g = C.create(map, { game: 4 }), p = g.me, q = g.join(), M = g.mobs;
  down(p, -26.9, 359.8); down(q, -25.4, 347.5); Object.assign(q, { lamp: true, look: Math.PI / 2 }); redCandle(p, 0.8);
  run(g, 30, () => [{}, { look: Math.PI / 2 }]);
  ok(!M.state.mounds.length || !g.litAt(1, M.state.mounds[0].x, M.state.mounds[0].y), "the partner's light on the way between them: never where it falls"); }
{ const g = C.create(map, { game: 5 }), p = g.me, M = g.mobs; down(p, ...TRAIL[0]); const c = redCandle(p, 100 / 225); let i = 1, made = null;
  for (let k = 0; k < 95 * 60 && !made && i < TRAIL.length; k++) {
    const [tx, ty] = TRAIL[i], d = Math.hypot(tx - p.x, ty - p.y); if (d < 0.4) { i++; continue; }
    g.tick(1 / 60, { mx: ((tx - p.x) / d) * 0.5, my: ((ty - p.y) / d) * 0.5, look: Math.atan2(ty - p.y, tx - p.x) });
    for (const e of g.take()) if (e.type === 'thirdmound') made = { ...e, left: c.left * g.RULES.redBurn, d: Math.hypot(e.x - p.x, e.y - p.y) };
  }
  ok(made && made.side === 'front' && made.d > 3, `alone, following his trail: one comes up in front of you (${made ? made.d.toFixed(1) : '?'} m ahead, ${made ? made.left.toFixed(0) : '?'} s of candle left)`); }

/* ---- the wisp and the Court are off ---- */
{ const { g, p, M, MB } = at(1, 1);
  ok(MB.wisp.off && MB.court.off && !M.visitUneasy(p, 'wisp') && !M.visitUneasy(p, 'court'), 'the wisp and the Court of Miracles are switched off (Ric)'); }

/* ---- the Borrowed comes again 10 to 15 minutes after a visit, on floor 2 ---- */
{ const { g, p, M, MB } = at(1, 1); p.floorIntro = { L: 1, at: g.time, done: { borrowed: true }, signed: null };
  { const l = g.levels[1]; let best = 0; for (let a = 0; a < 6.28; a += .1) { const r = l.ray(p.x, p.y, a + Math.PI, 15); if (r > best) { best = r; p.look = a; } } } // room behind for him
  run(g, .5);
  const h = p.haunt, wait = h && h.borrowed - g.time;
  ok(h && wait >= MB.borrowed.gap[0] - 1 && wait <= MB.borrowed.gap[1], `after a visit the next is ${(wait / 60).toFixed(1)} min away (10 to 15)`);
  h.borrowed = g.time - 1; run(g, .5);
  ok(M.state.borrowed.some(m => m.who === p.id), 'and then he comes');
  p.uneasy = { got: true }; M.state.borrowed.length = 0; run(g, .5); p.haunt.borrowed = g.time - 1; run(g, .5);
  ok(M.state.borrowed.some(m => m.who === p.id), 'he comes again after he has said it (no more once a game)'); }

/* ---- the red one comes again after a gap, on floor 3, after his sign ---- */
{ const { g, p, M } = at(2, 4, 8, 6); p.floorIntro = { L: 2, at: g.time, done: { red: true }, signed: null };
  run(g, .5); p.haunt.red = g.time - 1;
  const ev = run(g, 15).filter(e => e.type === 'sign').map(e => e.what);
  ok((ev.includes('patter') || ev.includes('giggle')) && M.state.reds.length === 1, 'small bare feet, then the red one');
  M.state.reds.length = 0; run(g, .5);
  ok(p.haunt.red - g.time >= 590, 'and the next is 10 to 15 minutes after'); }

/* ---- the Borrowed's lines: "Don't go in there" at the Rue d'Enfer plaque, "Don't leave me" by any way off his floor ---- */
// Ric, 2026-12-16: "the borrowed says the dont go in there in a right spot right? and he doesnt follow them in there right?";
// 2026-12-17: "It wasn't suppose to be the crypt. It's suppose to be the one with the chest. The rue room"
const said = ev => ev.filter(e => e.type === 'borrowedcall' && e.what === 'rue');
const rueOf = g => { const f2 = g.levels[1].Q.crown().find(c => c.n === 2); g.crown.state.plaque.open = true; g.levels[1].gate('enfer', true);
  const out = [f2.mouth[0] - f2.A.nx * .4, f2.mouth[1] - f2.A.ny * .4], along = (k, u = out) => [u[0] + f2.A.dx * k, u[1] + f2.A.dy * k];
  return { f2, out, along, room: [f2.A.x + f2.A.nx * 5.3, f2.A.y + f2.A.ny * 5.3] }; };
const inRue = (g, x, y) => g.crown.inRue(1, x, y);
// walking in: 3 m down the passage, to the plaque, in through it to the first room, 1.4 m/s
const walkIn = (g, p, R, s) => { const pts = [R.along(3), R.out, R.room]; const ev = []; let t = 0, inAt = null, seg = 0, u = 0;
  for (let k = 0; k < s * 120; k++) { if (seg < pts.length - 1) { const [a, b] = [pts[seg], pts[seg + 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]); u += 1.4 / 120 / L; if (u >= 1) { u = 0; seg++; } const q = seg < pts.length - 1 ? [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u] : pts[pts.length - 1]; Object.assign(p, { x: q[0], y: q[1] }); }
    g.tick(1 / 120, {}); for (const e of g.take()) ev.push({ ...e, t }); if (inAt == null && inRue(g, p.x, p.y)) inAt = t; t += 1 / 120; }
  return { ev, inAt }; };
const placeAt = (p, q) => Object.assign(p, { x: q[0], y: q[1] });
{ const { g, p, M } = at(1, 1); const R = rueOf(g); placeAt(p, R.along(1.5)); haunt(g, p, M); p.look = Math.atan2(R.f2.mouth[1] - p.y, R.f2.mouth[0] - p.x);
  ok(!said(run(g, 6, () => ({ look: p.look }))).length, 'by the open plaque, outside, looking at it: nothing yet'); }
{ const { g, p, M } = at(1, 1); const R = rueOf(g); placeAt(p, R.along(3)); const m = haunt(g, p, M, 0); placeAt(m, R.along(9));
  const { ev, inAt } = walkIn(g, p, R, 10), c = said(ev);
  ok(inAt != null && c.length === 1, `walk in through the plaque and he says "Don't go in there", once`);
  ok(c.length && c[0].t - inAt > .3 && c[0].t - inAt < 1.8, `right as you go in: the run-up, then the words ${c.length ? (c[0].t - inAt).toFixed(1) : '?'} s after the threshold`);
  ok(!inRue(g, m.x, m.y), 'and he never comes in'); }
{ const { g, p, M } = at(1, 1); const R = rueOf(g); const m = haunt(g, p, M, 0); placeAt(m, R.along(2.5));
  placeAt(p, R.room); g.tick(1 / 120, {}); g.take();
  ok(m.ghost && m.ghost.call === 'rue' && Math.hypot(m.ghost.x - m.ghost.to.x, m.ghost.y - m.ghost.to.y) >= 5.9, 'close behind you, his run starts 6 m down the passage, so it is heard as a run');
  const ev = run(g, 4); ok(said(ev).length === 1 && !m.ghost, 'and it ends at the plaque with the words'); }
{ const { g, p, M } = at(1, 1); const R = rueOf(g); placeAt(p, R.along(3)); const m = haunt(g, p, M, 0); placeAt(m, R.along(9));
  walkIn(g, p, R, 8); placeAt(p, R.along(1)); run(g, 2);
  ok(!said(walkIn(g, p, R, 8).ev).length, 'out and in again: once a visit'); }
{ const { g, p, M } = at(1, 1); const R = rueOf(g); const m = haunt(g, p, M); m.rue = true;
  placeAt(p, R.room); placeAt(m, [R.room[0] - R.f2.A.nx * 1.5, R.room[1] - R.f2.A.ny * 1.5]);
  ok(inRue(g, m.x, m.y), 'he was over the threshold behind you');
  const until = m.until; run(g, 30);
  ok(M.state.borrowed.includes(m) && !inRue(g, m.x, m.y) && Math.hypot(m.x - R.out[0], m.y - R.out[1]) < 2, 'he does not go in: he is put back just outside the plaque');
  ok(Math.abs(m.until - until - 30) < .1, 'and his visit waits for you, outside (30 s in, 30 s added)');
  const x = m.x, y = m.y; run(g, 10); ok(m.x === x && m.y === y, 'he stays there while you are in');
  placeAt(p, R.along(1)); ok(!inRue(g, p.x, p.y), 'you come back out');
  run(g, 1); ok(!m.waiting && M.state.borrowed.includes(m), 'come out and he is with you again'); }
// "Don't leave me" by any way off floor 2, up or down (Ric, 2026-12-17: "This needs to be any exit")
for (const [to, what] of [[0, 'up to the first floor'], [2, 'down to the third']]) { const { g, p, M } = at(1, 1); const l = g.levels[1]; let well = null;
  for (let x = -100; x < 450 && !well; x += 40) for (let y = -100; y < 400 && !well; y += 40) for (const o of l.around(x, y, 40)) if (o.kind === 'well' && o.to === to) { well = o; break; }
  let spot = null; for (let r = 2; r < 8 && !spot; r += .5) for (let a = 0; a < 6.28; a += .3) if (l.dist(well.x + Math.cos(a) * r, well.y + Math.sin(a) * r) > .6) { spot = [well.x + Math.cos(a) * r, well.y + Math.sin(a) * r]; break; }
  Object.assign(p, { x: spot[0], y: spot[1] }); M.state.borrowed.push({ who: p.id, level: 1, x: p.x - 8, y: p.y, keep: 8, born: g.time, until: g.time + 900, prank: g.time + 900, busy: g.time + 900, path: [], gait: 0, steps: 0, seen: true, dir: 0, gone: 0, coat: 0 });
  const ev = run(g, 4).filter(e => e.type === 'borrowedcall' && e.what === 'leave');
  ok(ev.length === 1 && Math.hypot(ev[0].x - p.x, ev[0].y - p.y) >= 4, `by a way ${what} he yells "Don't leave me" from off, once`); }

/* ---- a death lets everything go; the haunting is one player's ---- */
{ const { g, p, M } = at(1, 1); const q = g.join(); Object.assign(q, { level: 1, x: p.x + .5, y: p.y, out: false, off: 60, hp: 1, dead: 0 });
  redCandle(p); run(g, .2); ok(M.state.third.length === 1 && M.state.third[0].who === p.id, 'he comes to the one with the candle');
  M.forget(p); ok(!M.state.third.length, 'a death lets him go'); }

/* ---- the red one: he waits for you to be busy, opens your pack, takes nothing you need, leaves a tooth ---- */
{ const { g, p, M } = at(1, 1); p.bag.push({ id: 'cn', what: 'can' }, { id: 'ce', what: 'cells', n: 1 }, { id: 'mt', what: 'matches', n: 5 }, { id: 'ck', what: 'chalk' });
  ok(M.visitUneasy(p, 'red') && M.state.reds[0].phase === 'near', 'he comes, and waits behind you');
  for (let k = 0; k < 120 * 5; k++) g.tick(1 / 120, {}); ok(M.state.reds[0] && M.state.reds[0].phase === 'near', 'nothing while you are not busy');
  p.busy = true; p.paper = 'notes'; let ev = []; for (let k = 0; k < 30; k++) { g.tick(1 / 120, {}); ev.push(...g.take().map(e => e.type)); }
  ok(ev.includes('redunzip') && M.state.reds[0].phase === 'pack', 'you read: your pack is unzipped behind you');
  const B = C.create(map, { game: 4 }); B.load(g.save()); for (let k = 0; k < 120 * 3; k++) { g.tick(1 / 120, {}); B.tick(1 / 120, {}); } g.take(); B.take(); ok(B.save() === g.save(), 'a save at your pack goes on exactly as the original');
  p.paper = 'pack'; ev = []; for (let k = 0; k < 10; k++) { g.tick(1 / 120, {}); ev.push(...g.take().map(e => e.type)); }
  ok(ev.includes('redhand') && !M.state.reds.length, 'open the pack while he is in it: his hand (first visit), and he is gone');
  ok(has(p, 'tooth') && !has(p, 'can') && has(p, 'cells') && has(p, 'matches') && has(p, 'chalk'), 'a milk tooth in, one small thing out, never a battery, a match or your chalk');
  ok(g.items(p.level, p.x, p.y, 7).some(o => o.what === 'can'), 'what he took is set down in the way ahead');
  ok(p.hp === 1, 'he never hurts you');
  p.busy = false; p.paper = null; M.visitUneasy(p, 'red'); ok(M.state.reds[0].n === 1, 'the second visit');
  p.busy = true; p.paper = 'notes'; for (let k = 0; k < 30; k++) g.tick(1 / 120, {}); ev = g.take().map(e => e.type); ok(ev.includes('redrummage'), 'the second time: small hands in your pack');
  p.busy = false; p.look += Math.PI; ev = []; for (let k = 0; k < 120 * 4; k++) { g.tick(1 / 120, {}); ev.push(...g.take().map(e => e.type)); }
  ok(ev.includes('redbolt') && !M.state.reds.length, 'you stop and turn: crouched at your feet a moment, and he bolts');
  ok(M.visitUneasy(p, 'red'), 'and he can come a third time (no cap since 2026-12-16)'); M.state.reds.length = 0;
  const m = { who: p.id, level: p.level, x: p.x + .6, y: p.y, dir: 0, phase: 'near', n: 0, t: 0, gait: 0, foot: 0 }; M.state.reds.push(m);
  ok(!M.struck(p, (x, y) => Math.hypot(x - m.x, y - m.y) < .3, { harm: .1 }).includes('red') && M.state.reds.includes(m), 'he cannot be hit'); }

/* ---- the four of the ground never come on top of a haunting ---- */
ok(/mine\(p\)\) continue;/.test(require('node:fs').readFileSync(new URL('../rules/mobs.js', import.meta.url), 'utf8')), 'the scare clock waits while a haunting is on you');

console.log(bad ? `${bad} failed` : 'all ok'); process.exit(bad ? 1 : 0);
