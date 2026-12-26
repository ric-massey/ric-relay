const test = require('node:test'), assert = require('node:assert/strict');
const TilesUnsent = require('../unsent.js');
const row = (id) => ({ id, board: 'tiles-20', initials: 'REM', score: 2876, at: 1 });
function make(post) {
  let kept = null; const sent = [];
  const q = TilesUnsent({ get: () => kept, set: (r) => { kept = r; return true; }, post, sent: (r) => sent.push(r.id) });
  return { q, sent };
}
test('a score that could not be sent waits, and goes up once with the id it had', async () => {
  let up = false; const got = [];
  const { q, sent } = make(async (r) => { if (!up) throw Error('closed'); got.push(r.id); return []; });
  q.add(row('a')); q.add(row('b')); q.add(row('a'));
  await q.send(); assert.equal(q.all().length, 2); assert.deepEqual(sent, []);
  up = true; await Promise.all([q.send(), q.send()]);
  assert.deepEqual(got.sort(), ['a', 'b']); assert.deepEqual(q.all(), []); assert.equal(sent.length, 2);
});
test('too many at once stops and keeps the rest', async () => {
  let n = 0; const { q } = make(async () => { if (++n > 1) throw Error('wait'); return []; });
  for (const i of ['a', 'b', 'c']) q.add(row(i));
  await q.send(); assert.deepEqual(q.all().map((r) => r.id), ['b', 'c']); assert.equal(n, 2);
});
test('one the scoreboard will never take is dropped and does not block the others', async () => {
  const { q, sent } = make(async (r) => { if (r.id === 'bad') throw Error('refused'); return []; });
  q.add(row('bad')); q.add(row('ok')); await q.send();
  assert.deepEqual(q.all(), []); assert.deepEqual(sent, ['ok']);
});
test('a score saved while others are going up is not lost', async () => {
  const { q } = make(async (r) => { if (r.id === 'a') q.add(row('late')); return []; });
  q.add(row('a')); await q.send(); assert.deepEqual(q.all().map((r) => r.id), ['late']);
});
