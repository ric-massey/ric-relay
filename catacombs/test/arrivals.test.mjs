// Ric, 2026-12-07: the Borrowed five minutes into floor 2, the red one five minutes into floor 3.
// Advance the real world's clock with calm:true, then run the real mobs tick at each boundary. This isolates
// arrival timing from combat and random walking, while exercising placement, events and the actual save format.
import { createRequire } from 'node:module';
import assert from 'node:assert/strict';
const require = createRequire(import.meta.url);
const C = require('../rules/core.js'), map = require('../map/map-data.js');

function at(L) {
  const g = C.create(map, { calm: true, game: 4 }), p = g.me, l = g.levels[L];
  g.mobs.MOBS.borrowed.half = false;   // the timers for everybody here; who he latches onto is monsters.test.mjs's
  const f = l.Q.crown().find(f => f.n === (L === 1 ? 1 : 4)); let spot;
  for (let r = 1; r < 15 && !spot; r += .5) for (let a = 0; a < 6.28 && !spot; a += .3) {
    const x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r;
    if (l.dist(x, y) < .6) continue;
    for (let b = 0; b < 6.28; b += .3) if (l.ray(x, y, b, 6) > 3) { spot = [x, y, b + Math.PI]; break; }
  }
  assert.ok(spot, 'an ordinary passage with room behind the player');
  Object.assign(p, { level: L, x: spot[0], y: spot[1], look: spot[2], body: spot[2], out: false, off: 60 });
  p.scare = { due: Infinity, at: -1e9 };
  const d = g.mobs.directorOf(p); d.until = 1e9;
  g.mobs.tick(0); g.take(); return { g, p, M: g.mobs };
}
function advance(g, seconds) { g.tick(seconds, {}); g.mobs.tick(0); return g.take(); }
const count = (M, kind, p) => M.state[kind].filter(m => m.who === p.id).length;

{ const { g, p, M } = at(1);
  const early = M.directorOf(p); early.s = 'build'; early.at = -1e3; early.pend = { k: 'borrowed', can: ['borrowed'], startAt: 0 };
  M.tick(0); assert.equal(M.state.borrowed.length, 0, 'an older pending director choice cannot bring the Borrowed early');
  early.s = 'quiet'; early.until = 1e9;
  advance(g, 100); const q = g.join(); Object.assign(q, { level: 1, x: p.x, y: p.y, look: p.look, out: false, off: 60 });
  q.scare = { due: Infinity, at: -1e9 }; M.directorOf(q).until = 1e9; M.tick(0); g.take();
  const warning = advance(g, 194);
  assert.ok(!warning.some(e => e.type === 'sign' && e.by === p.id && e.what === 'shovel'), 'no shovel before him: the third man comes only with the red candle since 2026-12-16');
  advance(g, 5.99); assert.equal(M.state.borrowed.length, 0, 'no Borrowed before 5:00');
  const events = advance(g, .01);
  assert.equal(count(M, 'borrowed', p), 1, 'the Borrowed arrives at 5:00 despite director quiet time');
  assert.equal(count(M, 'borrowed', q), 0, 'joining later does not inherit another player\'s timer');
  assert.ok(events.some(e => e.type === 'uneasy' && e.what === 'borrowed' && e.who === p.id));
  advance(g, 100); assert.equal(count(M, 'borrowed', q), 1, 'the second player gets his own five-minute arrival');
  M.state.borrowed.length = 0; M.forget(p); advance(g, 301);
  assert.equal(count(M, 'borrowed', p), 0, 'death does not repeat an introduction already completed that game');
  console.log('ok floor 2: exact boundary, personal timers, no repeat of the arrival');
}

{ const { g, p, M } = at(2);
  const early = M.directorOf(p); early.s = 'build'; early.at = -1e3; early.pend = { k: 'red', can: ['red'], startAt: 0 };
  M.tick(0); assert.equal(M.state.reds.length, 0, 'the random director cannot bring the red one before his introduction');
  early.s = 'quiet'; early.until = 1e9;
  assert.ok(M.visitUneasy(p, 'borrowed'), 'a Borrowed already on you (a test can put him on floor 3; the game never does since 2026-12-17)');
  advance(g, 294); advance(g, 5.99); assert.equal(count(M, 'reds', p), 0, 'no red one before 5:00');
  const events = advance(g, .01);
  assert.equal(count(M, 'reds', p), 1, 'the red one arrives at 5:00');
  assert.equal(count(M, 'borrowed', p), 1, 'his arrival does not dismiss the Borrowed');
  assert.ok(events.some(e => e.type === 'uneasy' && e.what === 'red' && e.who === p.id));
  assert.equal(p.floorIntro.done.red, true);
  console.log('ok floor 3: red one at five minutes, Borrowed kept');
}

{ const { g, p, M } = at(1);
  advance(g, 299); p.level = 0; M.tick(0); advance(g, 100);
  p.level = 1; M.tick(0); advance(g, 299.99);
  assert.equal(count(M, 'borrowed', p), 0, 'leaving early resets the continuous time on that floor');
  const other = C.create(map, { calm: true, game: 4 }); other.load(g.save());
  const a = advance(g, .01), b = advance(other, .01);
  assert.equal(count(M, 'borrowed', p), 1, 'the return visit reaches its own 5:00');
  assert.deepEqual(b.filter(e => e.type === 'uneasy'), a.filter(e => e.type === 'uneasy'), 'a save just before arrival emits the same arrival events');
  assert.equal(other.save(), g.save(), 'a save just before arrival produces the identical multiplayer world');
  const snapshot = JSON.parse(g.save()); delete snapshot.players[0].floorIntro;
  other.load(JSON.stringify(snapshot)); other.mobs.state.borrowed.length = 0; other.me.uneasy = null; other.mobs.tick(0);
  assert.equal(other.me.floorIntro.at, other.time, 'older saves start a fresh timer rather than guessing an entry time');
  console.log('ok leaving, returning, saved timing and older saves');
}

console.log('catacombs arrivals: all ok');
