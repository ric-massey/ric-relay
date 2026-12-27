/* The Mechanic's Cap (rules/works.js): the bag and papers going in, the three machines worked by hand from start to
   finish, alone and by three at once, the flood and its current, the floors shut, the monsters that stay away, saving,
   and who has earned the cap. Every hand goes through `fix`, as the page's do. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const need = createRequire(import.meta.url), C = need('../rules/core.js'), Works = need('../rules/works.js'), Multi = need('../rules/multi.js'), Keep = need('../rules/keep.js'), Proof = need('../rules/proof.js'), map = need('../map/map-data.js');
const DT = 1 / 120, { G, P, F } = Works.GEO, test = (n, f) => { f(); console.log('  ok ' + n); };
function game(n = 1, num = 777) {
  const w = C.create(map, { above: true, game: num }), DO = Multi.actions(w), all = [w.me]; while (all.length < n) all.push(w.join());
  DO.prize(all[0], 'mechanic', 'lead'); all.slice(1).forEach(p => DO.prize(p, 'mechanic', 'aid')); all.forEach(p => DO.ready(p));
  return { w, DO, all, run(s, ins) { for (let i = 0; i < s * 120; i++) w.tick(DT, ins || []); }, T: w.works };
}
const calm = g => { for (const k in g.w.mobs.state) if (Array.isArray(g.w.mobs.state[k])) g.w.mobs.state[k].length = 0; };
function put(g, p, m) { const q = Works.PLACES[m], [x, y] = g.T.stand(m); Object.assign(p, { out: false, climb: 0, level: q.level, x, y, vx: 0, vy: 0, hp: 1, look: q.a + Math.PI }); }
function step(g, p, m) { put(g, p, m); assert.equal(g.DO.use(p), 'fix', 'E at ' + m); }
const hand = (g, p, ...a) => g.DO.fix(p, a), click = (g, p, x, y) => { hand(g, p, 'd', x, y); hand(g, p, 'u', x, y); };
// a hand going round something at a speed, for a time, a point every 1/40 s
function round(g, p, c, r, speed, secs, stop) { let a = p.fixA ?? 0; for (let t = 0; t < secs && !(stop && stop()); t += 0.025) { a += speed * 0.025; hand(g, p, 'm', c.x + Math.cos(a) * r, c.y + Math.sin(a) * r); g.run(0.025); } return a; }

function fixGenerator(g, p) {
  const M = g.T.state.m[0]; click(g, p, 100, 200); g.run(0.6);
  for (let i = 0; i < 6; i++) { const s = M.slots[i]; if (!s.f.b) continue; const q = G.slot(i); click(g, p, q.x, q.y); assert(p.fix.hold, 'pulled'); click(g, p, 400, 330); assert(!p.fix.hold);
    click(g, p, G.box.x + 24 + s.s * 47.3, G.box.y + 40); assert.equal(p.fix.hold.s, s.s); click(g, p, q.x, q.y); assert(s.f && !s.f.b, 'fitted'); }
  hand(g, p, 'd', G.wheel.x + 44, G.wheel.y); round(g, p, G.wheel, 44, G.full * 0.72, 12, () => M.needle > 0.66); assert(M.needle > 0.6, 'needle ' + M.needle);
  hand(g, p, 'u', 0, 0); g.run(0.7); click(g, p, G.sw.x, 90); g.run(0.4);
}
function fixPump(g, p, watch = 200) {
  const M = g.T.state.m[1], S = P.shelf, at = q => ({ x: q[0], y: q[1] });
  const oil = i => { click(g, p, S.x + 10, S.y + 10); const c = at(P.gears[i]); hand(g, p, 'd', c.x + 4, c.y); for (let k = 0; k < 40 && M.gears[i].oil < 1; k++) g.run(0.05); hand(g, p, 'u', c.x, c.y); click(g, p, S.x + 10, S.y + 10); assert(!M.flasks.some(f => f.by === p.id)); };
  const free = i => { const c = at(P.gears[i]); hand(g, p, 'd', c.x + 4, c.y); for (let k = 0; k < 200 && M.gears[i].stuck; k++) { hand(g, p, 'm', c.x + (k & 1 ? 4 : -2), c.y + 6); g.run(0.025); } assert.equal(p.fix.on, i, 'still has hold of it when it breaks loose'); hand(g, p, 'u', c.x, c.y); };
  const mend = () => { for (let i = 0; i < 8; i++) if (M.gears[i].stuck) { oil(i); free(i); assert(!M.gears[i].stuck, 'freed ' + i); } click(g, p, P.button.x, P.button.y); };
  mend();
  for (let t = 0; t < watch && !g.T.running(1); t += 0.5) { g.run(0.5); if (!M.on && !g.T.running(1)) mend(); else if (M.press > 0.6) { hand(g, p, 'd', P.lever.x - 15, P.lever.y - 6); g.run(1.2); hand(g, p, 'u', 0, 0); } const low = M.gears.findIndex(q => q.oil < 0.5); if (low >= 0 && M.on) oil(low); }
}
function fixGate(g, p) {
  const M = g.T.state.m[2];
  g.T.state.her = { ph: 'gone', t: 0 }; // the washerwoman has tests of her own, below: here she has been
  // make a straight-forward line out of whatever is there: along the bottom row and up the last column
  const way = [10, 11, 12, 13, 14, 9, 4], want = way.map((k, i) => (i === 4 ? { bend: true, rot: 2 } : i === 6 ? { bend: true, rot: 0 } : { bend: false, rot: i < 4 ? 0 : 1 }));
  way.forEach((k, i) => { M.at[k] = { ...want[i], tight: 0, spin: 0, rattle: 0 }; });
  const tighten = k => { const m = Works.mid(k); if (M.tool.by !== p.id) { hand(g, p, 'u', 0, 0); g.run(0.8); click(g, p, F.peg.x + 5, F.peg.y); assert.equal(M.tool.by, p.id, 'has the wrench'); } hand(g, p, 'd', m.x + 9, m.y); round(g, p, m, 9, 6, 3, () => M.at[k].tight >= 1); hand(g, p, 'u', m.x, m.y); assert(M.at[k].tight >= 1, 'tight'); };
  way.forEach(tighten); click(g, p, F.valve.x, F.valve.y);
  for (let t = 0; t < 240 && !g.T.running(2); t += 0.25) {
    g.run(0.25); for (const [i, k] of way.entries()) { if (!M.at[k]) M.at[k] = { ...want[i], tight: 0, spin: 0, rattle: 0 }; if (M.at[k].tight < 1) tighten(k); }
    if (M.jams.length && M.jammed) { const j = M.jams.reduce((a, b) => (a.stop < b.stop ? a : b)), q = Works.grabAt(j), y = 142, x = j.x + j.lean * (143 - y); hand(g, p, 'd', x, y); assert(p.fix.tug >= 0, 'hold of it'); hand(g, p, 'm', q.x - 40, q.y); g.run(1.3); hand(g, p, 'u', 0, 0); }
  }
}

test('going in: the order, the directions, fuses, oil, four sets of batteries, once each', () => {
  const g = game(2); for (const p of g.all) { for (const k of [...Works.PAPERS, 'fuses', 'oil']) assert.equal(p.bag.filter(t => t.what === k).length, 1, k); assert.equal(p.bag.filter(t => t.what === 'cells').length, 4); }
  const n = g.all[0].bag.length; assert.equal(g.DO.ready(g.all[0]), false); assert.equal(g.all[0].bag.length, n);
  assert.equal(g.DO.drop(g.all[0], g.all[0].bag.find(t => t.what === 'order').id) || false, false, 'the work order cannot be put down');
  const c = C.create(map, { above: true, game: 777 }); c.crown.prize(c.me, 'crown', 'lead'); c.crown.ready(c.me); assert(!c.me.bag.some(t => Works.PAPERS.includes(t.what)) && !c.works.live(), 'nothing of it on the crown');
});
test('one person, all three machines, and out', () => {
  const g = game(), p = g.all[0], T = g.T; calm(g);
  step(g, p, 1); const M1 = T.state.m[1]; assert.equal(M1.flasks.length, 2); assert(!p.bag.some(t => t.what === 'oil'));
  for (const q of M1.gears) { q.stuck = false; q.oil = 1; } click(g, p, P.button.x, P.button.y); assert(!M1.on, 'no power yet'); M1.gears[0].stuck = M1.gears[5].stuck = true; M1.gears[0].oil = M1.gears[5].oil = 0;
  hand(g, p, 'q'); assert.equal(p.fix, null);
  step(g, p, 2); click(g, p, F.valve.x, F.valve.y); assert.equal(T.state.m[2].valve, 0, 'too deep before the pump runs'); hand(g, p, 'q');
  step(g, p, 0); assert.equal(T.state.m[0].loose.length, 3); fixGenerator(g, p); assert(T.running(0), 'the generator runs'); g.run(0.1, [{ mx: 1, my: 0 }]); assert.equal(p.fix, null, 'walking leaves it');
  step(g, p, 1); fixPump(g, p); assert(T.running(1), 'the pump has drained it, level ' + M1.level); hand(g, p, 'q');
  step(g, p, 2); fixGate(g, p); assert(T.running(2), 'the gate is down'); assert(T.over()); assert(!g.w.crown.state.won);
  g.run(80); assert.equal(T.left(), 0, 'the water has gone'); g.w.goUp(p, 'left'); const won = g.w.crown.state.won; assert.equal(won.prize, 'mechanic'); assert.deepEqual(won.earned, [p.id]); assert.deepEqual(won.alive, [p.id]);
});
test('three at one machine at once: every hand is there, one to a part', () => {
  const g = game(3), [a, b, c] = g.all; calm(g); g.all.forEach(p => step(g, p, 0)); click(g, a, 100, 200); g.run(0.6);
  hand(g, a, 'd', G.wheel.x + 44, G.wheel.y); hand(g, b, 'd', G.wheel.x + 44, G.wheel.y); assert(a.fix.crank && !b.fix.crank);
  const M = g.T.state.m[0], i = M.slots.findIndex(s => s.f.b), q = G.slot(i); click(g, b, q.x, q.y); click(g, c, q.x, q.y); assert(b.fix.hold && !c.fix.hold, 'a fuse is in one hand');
  const before = M.loose.length; g.w.goUp(b, 'gone'); g.run(0.02); assert.equal(b.fix, null); assert(M.loose.length + M.bits.length > before, 'what he held is not lost');
});
test('a gear that breaks loose stays in the hand, and with none stuck the whole train turns with it and runs on', () => {
  const g = game(), p = g.all[0]; calm(g); g.T.state.fixed[0] = 1; step(g, p, 1); const M = g.T.state.m[1];
  M.gears.forEach((q, i) => Object.assign(q, { stuck: i === 1 || i === 6, oil: 1 }));
  const c = { x: P.gears[1][0], y: P.gears[1][1] }, swirl = (o, i, secs) => { const c = { x: P.gears[i][0], y: P.gears[i][1] }; for (let t = 0; t < secs; t += .025) { o.a += .2; hand(g, p, 'm', c.x + Math.cos(o.a) * 12, c.y + Math.sin(o.a) * 12); g.run(.025); } }, o = { a: 0 };
  hand(g, p, 'd', c.x + 12, c.y); for (let k = 0; k < 400 && M.gears[1].stuck; k++) swirl(o, 1, .025);
  assert(!M.gears[1].stuck && p.fix.on === 1, 'freed and still held'); const t0 = M.turn; swirl(o, 1, 1); assert.equal(M.turn, t0, 'the other stuck one still stops the train'); assert(M.gears[1].wob, 'but it gives');
  M.gears[6].stuck = false; swirl(o, 1, 1.5); assert(p.fix.on === 1 && M.turn - t0 > 3, 'none stuck, it spins with the hand: ' + (M.turn - t0));
  const t1 = M.turn; hand(g, p, 'u', 0, 0); g.run(.5); assert(M.turn > t1 + .3, 'runs on'); g.run(6); const t2 = M.turn; g.run(1); assert.equal(M.turn, t2, 'and stops');
});
test('dropped breaks, set down does not, too big bumps', () => {
  const g = game(), p = g.all[0]; calm(g); step(g, p, 0); const M = g.T.state.m[0]; click(g, p, 100, 200); g.run(0.6);
  click(g, p, G.box.x + 24, G.box.y + 40); click(g, p, 420, 200); assert.equal(M.bits.length, 1); click(g, p, G.box.x + 120, G.box.y + 40); const small = M.slots.findIndex(s => s.s === 0); M.slots[small].f = null; click(g, p, G.slot(small).x, 196); assert(p.fix.hold, 'too big'); click(g, p, 420, 320); assert.equal(M.bits.length, 1); assert(M.loose.some(o => o.x === 420));
});
test('the current: harder the nearer, nothing going with it, a bit of a slide on stopping, wet underfoot, gone after', () => {
  const g = game(), p = g.all[0], T = g.T; calm(g); const near = [], F2 = Works.FLOOD; let found = null;
  for (let j = 0; j < F2.rows.length / F2.w; j++) for (let i = 0; i < F2.w; i++) { const c = T.current(1, F2.x + i + 0.5, F2.y + j + 0.5); if (c) near.push(c); if (c && c.d === 6 && g.w.levels[1].dist(F2.x + i + .5, F2.y + j + .5) > 0.5) found = [F2.x + i + .5, F2.y + j + .5, c]; }
  assert(near.length > 800); const s = d => near.filter(c => c.d === d)[0].s; assert(s(2) > s(12) && s(12) > s(25), 'nearer is harder'); assert(s(1) < 0.9, 'never a wall');
  const [x, y, c] = found; Object.assign(p, { out: false, climb: 0, level: 1, x, y }); assert(T.against(p, c.x, c.y) < 0.4); assert.equal(T.against(p, -c.x, -c.y), 1);
  const was = [p.x, p.y], steps = p.steps; p.idle = 0; g.run(2); const slid = [p.x - was[0], p.y - was[1]], far = Math.hypot(...slid);
  assert(far > 0.2 && far < 0.8 && slid[0] * c.x + slid[1] * c.y < 0, 'stopping slides him back a bit, ' + far.toFixed(2) + ' m'); assert.equal(p.steps, steps, 'and it is not walking');
  const still = [p.x, p.y]; g.run(5); assert(Math.hypot(p.x - still[0], p.y - still[1]) < 0.01, 'then he has his feet: never carried off');
  { const at = T.stand(2); [p.x, p.y] = at; p.idle = 0; g.run(2); assert(Math.hypot(p.x - at[0], p.y - at[1]) < 0.01, 'at the gate he has hold of it'); [p.x, p.y] = [x, y]; }
  assert.equal(g.w.floorAt(g.w.levels[1], x, y) === 'water' || g.w.floorAt(g.w.levels[1], x, y) === 'mud', true); assert.equal(T.current(0, x, y), null);
  T.state.fixed = [1, 1, g.w.players[0] && 0.001]; g.run(80); assert.equal(T.current(1, x, y), null);
});
test('from the way down you can walk to the floodgate against it', () => {
  const g = game(), p = g.all[0], T = g.T; calm(g); Object.assign(p, { out: false, climb: 0, level: 1 }); const F2 = Works.FLOOD; let far = null, bd = 0;
  for (let j = 0; j < F2.rows.length / F2.w; j++) for (let i = 0; i < F2.w; i++) { const X = F2.x + i + .5, Y = F2.y + j + .5, c = T.current(1, X, Y); if (c && c.d > bd && c.d < 22 && g.w.levels[1].dist(X, Y) > 0.6) { bd = c.d; far = [X, Y]; } }
  [p.x, p.y] = far; let t = 0; const to = T.stand(2); while (t < 180 && Math.hypot(p.x - to[0], p.y - to[1]) > 1.2) { calm(g); const c = T.current(1, p.x, p.y), d = Math.hypot(p.x - to[0], p.y - to[1]); const a = d < 3 ? Math.atan2(to[1] - p.y, to[0] - p.x) : c ? Math.atan2(c.y, c.x) : 0; g.run(0.05, [{ mx: Math.cos(a), my: Math.sin(a), look: a, pace: 'walk' }]); t += 0.05; }
  assert(t < 180, 'got there'); console.log('     ' + bd + ' m against it, walking: ' + Math.round(t) + ' s');
});
test('floors 3 and 4 are shut, and only on this prize', () => {
  const g = game(), p = g.all[0]; calm(g); let o = null; for (let x = 60; x < 300 && !o; x += 30) for (let y = 40; y < 260 && !o; y += 30) o = g.w.levels[1].around(x, y, 30).find(q => q.kind === 'well' && q.down);
  Object.assign(p, { out: false, climb: 0, level: 1, x: o.x, y: o.y }); assert.equal(g.w.use(p), 'underwater'); assert.equal(p.climb, 0);
  const c = C.create(map, { above: true, game: 777 }); Object.assign(c.me, { out: false, climb: 0, level: 1, x: o.x, y: o.y }); assert.equal(c.use(c.me), 'down');
});
test('no Borrowed and no red ones on this job', () => {
  const g = game(), p = g.all[0]; Object.assign(p, { out: false, climb: 0, level: 1 }); const at = g.w.places.find(o => o.level === 1) || { x: 214, y: 77 }; [p.x, p.y] = g.w.settle(g.w.levels[1], at.x, at.y) || [214.2, 76.5];
  for (let i = 0; i < 60 * 8 * 30; i++) { g.w.tick(1 / 30, []); p.hp = 1; p.dead = 0; if (p.held) p.held = null; } assert.equal(g.w.mobs.state.borrowed.length, 0); assert.equal(g.w.mobs.state.reds.length, 0);
});
test('the lamps: red till what they stand for runs, the gate\'s two green when it can be worked', () => {
  const g = game(), T = g.T, on = l => T.lamps(l).map(o => o.on); assert.deepEqual([on(0), on(1)], [[false], [false, false]]);
  T.state.fixed = [1, 0, 0]; assert.deepEqual([on(0), on(1)], [[false], [true, false]]); T.state.fixed = [1, 1, 0]; assert.deepEqual([on(0), on(1)], [[true], [true, true]]);
  for (const l of [0, 1]) for (const o of T.lamps(l)) assert(g.w.levels[l].dist(o.x + Math.cos(o.a) * 0.22, o.y + Math.sin(o.a) * 0.22) > 0.05, 'its light is out of the wall');
  const c = C.create(map, { above: true, game: 777 }); assert.equal(c.works.lamps(1).length, 0, 'none on another prize');
});
test('monsters in the current: slower against it, slid back a bit on stopping, not on another prize', () => {
  const g = game(), p = g.all[0], T = g.T; calm(g); Object.assign(p, { out: false, climb: 0, level: 1 }); const l = g.w.levels[1], F2 = Works.FLOOD; let at = null;
  for (let j = 0; j < F2.rows.length / F2.w && !at; j++) for (let i = 0; i < F2.w; i++) { const X = F2.x + i + .5, Y = F2.y + j + .5, c = T.current(1, X, Y); if (c && c.d === 6 && l.dist(X, Y) > 0.9) { at = [X, Y, c]; break; } }
  const [x, y, c] = at, settle = (a, b) => g.w.settle(l, a, b, 0.2), one = { level: 1, x, y }, st = { bones: [one] };
  let was = T.wading(st); assert.equal(was.size, 1); one.x += c.x * 0.05; one.y += c.y * 0.05; T.wash(was, DT, settle); const up = (one.x - x) * c.x + (one.y - y) * c.y; assert(up > 0 && up < 0.03, 'held back, ' + up.toFixed(3) + ' of 0.05 m');
  const from = [one.x, one.y]; for (let i = 0; i < 240; i++) { was = T.wading(st); T.wash(was, DT, settle); } const back = -((one.x - from[0]) * c.x + (one.y - from[1]) * c.y); assert(back > 0.2 && back < 0.9, 'slid back ' + back.toFixed(2) + ' m, then stands');
  const c2 = C.create(map, { above: true, game: 777 }); assert.equal(c2.works.wading({ bones: [{ level: 1, x, y }] }), null);
});
test('the Thing never comes on this job, and one in an old save goes', () => {
  const g = game(), p = g.all[0]; calm(g); Object.assign(p, { out: false, climb: 0, level: 1, x: 217.8, y: 188 }); assert.equal(g.w.thing.mode, 'gone');
  for (let i = 0; i < 40; i++) assert(!g.w.place(p)); g.w.thing.mode = 'stalk'; Object.assign(g.w.thing, { level: 1, x: 214, y: 190, after: 0 }); g.run(0.1); assert.equal(g.w.thing.mode, 'gone');
  const c = C.create(map, { above: true, game: 777 }); Object.assign(c.me, { out: false, climb: 0, level: 1, x: 217.8, y: 188 }); let came = false; for (let i = 0; i < 40 && !came; i++) came = !!c.place(c.me); assert(came, 'it still does on the crown');
});
// ready for the floodgate, everybody `m` metres down the current from it
function wade(g, m) {
  calm(g); g.T.state.fixed[0] = g.T.state.fixed[1] = 0.001; const [x, y] = g.T.stand(2), to = g.T.way(x, y, m, false).pop();
  g.all.forEach(p => { Object.assign(p, { out: false, climb: 0, level: 1, x: to[0], y: to[1], vx: 0, vy: 0, hp: 1, lamp: true }); }); return to;
}
const until = (g, f, s, ins) => { for (let t = 0; t < s; t += 0.05) { if (f()) return true; g.run(0.05, ins); calm(g); } return f(); };
test('the washerwoman: a hum far off, by you against the current, tricks, then one of them taken 10 m away, once', () => {
  for (const n of [1, 3]) {
    const g = game(n, 40 + n), T = g.T, [a] = g.all; wade(g, 14); g.w.take(); g.run(0.1); const H = () => T.state.her; assert.equal(H().ph, 'far'); assert(H().hum > 0 && H().hum < 0.3);
    const go = () => { const c = T.current(1, a.x, a.y); return [{ mx: c.x, my: c.y }]; }; let near = 9, by = null;
    for (let t = 0; t < 20 && H().ph !== 'lurk'; t += 0.05) { g.run(0.05, go()); calm(g); if (H().ph === 'by') { by = by || [H().x, H().y]; near = Math.min(near, Math.hypot(H().x - a.x, H().y - a.y)); } }
    assert(by && near < 1.6 && near > 0.3, 'she swims by him, ' + near.toFixed(2) + ' m off');
    g.all.forEach(p => step(g, p, 2)); const M = T.state.m[2], set = M.at.map(q => q && [q, q.rot]); assert(set.some(q => q && q[0].tight < 1), 'some set and not tight'); const tight = M.at.map(q => q && q.tight >= 1 && JSON.stringify(q)); assert(until(g, () => H().peeks > 0, 150), 'her face, before anybody is taken');
    M.at.forEach((q, k) => { if (tight[k]) assert.equal(JSON.stringify(q), tight[k], 'a tight pipe is never touched'); }); set.forEach(q => { if (q) assert.equal(q[0].rot, q[1], 'and none that is set is turned by anybody but you'); });
    M.gate = 0.6; assert(until(g, () => H().ph === 'swell', 60)); g.w.take(); const prey = g.all.find(p => p.id === H().prey); assert(prey);
    assert(until(g, () => H().ph === 'hush', 6)); assert.equal(H().hum, 0, 'the humming stops first'); assert(until(g, () => H().ph === 'says', 3)); assert(until(g, () => H().ph === 'drag', 4));
    const from = [prey.x, prey.y]; assert(prey.held && !prey.fix && !prey.lamp, 'off the gate, his light out'); assert(until(g, () => H().ph === 'gone', 6)); const far = Math.hypot(prey.x - from[0], prey.y - from[1]);
    assert(far > 5 && far < 12, 'taken ' + far.toFixed(1) + ' m'); assert(!prey.held && prey.hp === 1 && !prey.dead, 'and let go, not hurt'); assert(g.all.every(p => p === prey || (p.fix && !p.held)), 'only one of them');
    const e = g.w.take(); for (const k of ['hersays', 'hertakes', 'herlets', 'closeup']) assert.deepEqual(e.filter(q => q.type === k).map(q => q.who), [prey.id], k); const line = e.find(q => q.type === 'hersays').n; assert(line >= 1 && line <= Works.HER.says.length);
    g.run(30); assert.equal(H().ph, 'gone'); assert(!g.w.take().some(q => /^her/.test(q.type)), 'and never again');
    if (n === 1) { step(g, prey, 2); M.gate = 0; M.next = M.wash = 0; fixGate(g, prey); assert(T.running(2), 'and he goes back and finishes it'); }
  }
});
test('she is shy of a hand, she lets go of the dead, goes with the water, and is on no other prize', () => {
  const g = game(1, 41), p = g.all[0], T = g.T; wade(g, 6); g.run(0.1); step(g, p, 2); assert(until(g, () => T.state.her.do && T.state.her.do.k === 'peek' && T.state.her.do.t > 0.6, 200)); const o = T.state.her.do; hand(g, p, 'm', o.side < 0 ? 10 : 310, 90); g.run(0.5); assert.notEqual(T.state.her.do, o, 'gone from a hand');
  T.state.m[2].gate = 0.6; assert(until(g, () => T.state.her.ph === 'drag', 60)); g.w.hurt(p, 2, 0, 'bones'); g.run(0.2); assert.equal(T.state.her.ph, 'gone'); assert(!p.held);
  // quitting in her black, or being cut off: she kept him, and her face came up over the title (2026-12-26)
  for (const how of ['quit', 'gone']) { const e = game(2, 45), q = e.all[1]; wade(e, 6); // (a world with nobody left in it stops)
    e.run(0.1); Object.assign(e.T.state.her, { ph: 'says', t: 9, prey: q.id }); e.run(0.5); assert.equal(e.T.state.her.ph, 'drag'); e.w.goUp(q, how); const at = [q.x, q.y]; e.run(7);
    assert.equal(e.T.state.her.ph, 'gone'); assert(!q.held); assert.deepEqual([q.x, q.y], at, 'not pulled any further'); const ev = e.w.take().filter(x => x.who === q.id).map(x => x.type); assert(ev.includes('herlets') && !ev.includes('closeup'), 'the black goes and no face comes: ' + how); }
  const d = game(1, 42); wade(d, 6); d.run(0.1); assert(d.T.state.her); d.T.state.fixed[2] = d.w.time - 80; d.run(0.1); assert.equal(d.T.state.her.ph, 'gone', 'the water is hers');
  const c = C.create(map, { above: true, game: 777 }); Object.assign(c.me, { out: false, climb: 0, level: 1, x: 217.8, y: 188 }); for (let i = 0; i < 60; i++) c.tick(DT, []); assert.equal(c.works.state.her, null);
});
test('her hand takes a pipe loose in the water, down and up on the other side, and gets nothing if you are quicker', () => {
  const g = game(1, 44), p = g.all[0], T = g.T; wade(g, 6); g.run(0.1); step(g, p, 2); const M = T.state.m[2], sink = () => until(g, () => T.state.her.do && T.state.her.do.k === 'sink', 200);
  assert(sink()); const l = M.lost.find(q => q.hers), was = l.x; assert(l && !l.sunk, 'it is still there while her hand comes'); g.run(Works.HER.grab + 0.3); assert(l.sunk > 0 && !l.hers, 'then it is under');
  g.run(Works.HER.sunk + 0.2); assert(!l.sunk && (l.x < 160) !== (was < 160), 'and up on the other side'); const all = M.lost.length;
  assert(sink()); const k = M.lost.findIndex(q => q.hers); M.lost.splice(k, 1); g.run(Works.HER.grab + 0.2); assert(!T.state.her.do && M.lost.length === all - 1 && !M.lost.some(q => q.sunk), 'somebody had it first');
});
test('a world saved while she has somebody goes on the same', () => {
  const g = game(2, 43); wade(g, 6); g.run(0.1); g.all.forEach(p => step(g, p, 2));
  for (const ph of ['lurk', 'swell', 'drag']) { if (ph === 'swell') g.T.state.m[2].gate = 0.6; assert(until(g, () => g.T.state.her.ph === ph, 60), ph); g.run(0.7); const w2 = C.create(map, { above: true, game: 43 }); w2.load(g.w.save()); for (let i = 0; i < 120; i++) { g.w.tick(DT, []); w2.tick(DT, []); } assert.equal(w2.save(), g.w.save(), ph); }
});
test('a machine is something you walk round', () => { const g = game(), p = g.all[0]; calm(g); for (const m of [0, 1, 2]) { put(g, p, m); const q = Works.PLACES[m]; g.run(2, [{ mx: -Math.cos(q.a), my: -Math.sin(q.a), look: q.a, pace: 'walk' }]); assert((p.x - q.x) * Math.cos(q.a) + (p.y - q.y) * Math.sin(q.a) > q.d, 'into ' + q.key); } });
test('saved in the middle and put back, it goes on the same; and a save opens on today\'s rules', () => {
  const g = game(2), [a, b] = g.all; calm(g); step(g, a, 0); step(g, b, 0); click(g, a, 100, 200); g.run(0.5); hand(g, a, 'd', G.wheel.x + 44, G.wheel.y);
  const w2 = C.create(map, { above: true, game: 777 }); w2.load(g.w.save()); assert.equal(w2.save(), g.w.save());
  const g2 = { ...g, w: w2, DO: Multi.actions(w2), T: w2.works, run(s) { for (let i = 0; i < s * 120; i++) w2.tick(DT, []); } }; const [a2, b2] = w2.players;
  for (const [h, p, q] of [[g, a, b], [g2, a2, b2]]) { round(h, p, G.wheel, 44, 9, 1); click(h, q, G.box.x + 24, G.box.y + 40); h.run(1); } assert.equal(w2.save(), g.w.save(), 'the same after');
  g.T.state.fixed[0] = 5; const s = Keep.make(g.w.save(), 1, { host: 0, name: 'x', prize: 'mechanic' }), w3 = C.create(map, { above: true, game: 777 }); w3.load(Keep.text(C, map, s)); assert.equal(w3.works.state.fixed[0], 5); assert(!w3.players[0].fix, 'a hand on a machine is not kept');
  const old = JSON.parse(C.create(map, { above: true, game: 5 }).save()); delete old.works; delete old.crown.prizes.mechanic; w3.load(JSON.stringify(old)); assert(w3.works.live() === false && w3.crown.state.prizes.mechanic);
});
test('a hand that is not a hand is refused', () => { const g = game(), p = g.all[0]; calm(g); assert.equal(g.DO.fix(p, ['d', 1, 1]), false); step(g, p, 0); for (const a of [null, 'x', ['d'], ['d', 'a', 1], ['m', NaN, 1], ['z', 1, 1], ['m', ...Array(60).fill(1)]]) assert.equal(g.DO.fix(p, a), false); });
test('a fixed machine is scratched off the order and its directions stamped, and only those', () => {
  const el = () => ({ setAttribute(k, v) { this[k] = v; }, getTotalLength: () => 10, getPointAtLength: t => ({ x: t, y: 0 }) }); globalThis.document = { createElementNS: el }; need('../draw/directions.js'); const D = globalThis.CatacombsDirections, n = (h, q) => h.split(q).length - 1;
  assert.equal(n(D.paper('order', [0, 0, 0]), 'class="scratch"'), 0); assert.equal(n(D.paper('order', [9, 0, 0]), 'class="scratch"'), 1); assert(D.paper('order', [9, 8, 0]).includes('<s>Pump</s>') && !D.paper('order', [9, 8, 0]).includes('<s>Floodgate</s>'));
  assert.equal(n(D.paper('dirgen', [9, 0, 0]), 'class="done"'), 1); assert.equal(n(D.paper('dirpump', [9, 0, 0]), 'class="done"'), 0); assert.equal(n(D.paper('dirgate'), 'class="done"'), 0); delete globalThis.document;
});
test('where the water reaches is floor 2 as it is dug (tools/build-flood.mjs writes it)', async () => {
  const { spawnSync } = await import('node:child_process'), { fileURLToPath } = await import('node:url'); const r = spawnSync(process.execPath, [fileURLToPath(new URL('../tools/build-flood.mjs', import.meta.url)), '--check'], { encoding: 'utf8' }); assert.equal(r.status, 0, r.stdout + r.stderr);
});
test('the proof knows its moments', () => { const g = game(); g.T.state.fixed = [1, 0, 0]; const s = Proof.PRIZES.mechanic.state(g.w), m = Proof.PRIZES.mechanic.moments; assert(m.generator(s) && !m.pump(s) && !m.won(s)); });
console.log('works: all well');
