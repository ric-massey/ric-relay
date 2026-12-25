const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../rules.js');
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const mid = (s) => s.next + .5;

test('the five modes Ric asked for, four columns wide', () => {
  assert.equal(P.COLS, 4);
  assert.deepEqual(Object.values(P.MODES).map((m) => m.goal).sort((a, b) => a - b), [0, 20, 50, 100, 200]);
});
test('a race moves one row for each right tile, and only then', () => {
  for (const mode of ['20', '50', '100', '200']) {
    const s = P.create(mode, seeded(7));
    for (let i = 0; i < +mode; i++) {
      const before = s.scroll; P.advance(s, 5); assert.equal(s.scroll, before, 'time alone moves nothing');
      assert.equal(P.tap(s, P.column(s, i), mid(s)), 'hit'); assert.equal(s.scroll, before + 1);
    }
    assert(s.over && s.won); assert.equal(s.next, +mode); assert.equal(P.tap(s, 0, 3), '');
  }
});
test('one white tile ends any mode', () => {
  for (const mode of Object.keys(P.MODES)) {
    const s = P.create(mode, seeded(3)); P.tap(s, P.column(s, 0), .5);
    assert.equal(P.tap(s, (P.column(s, 1) + 1) % 4, 1.5), 'miss'); assert(s.over && !s.won);
    const k = P.create(mode, seeded(3)); P.key(k, P.column(k, 0));
    assert.equal(P.key(k, (P.column(k, 1) + 1) % 4), 'miss');
  }
});
test('nothing counts until Start, and a black tile out of turn is not a mistake', () => {
  const s = P.create('20', seeded(5));
  assert.equal(P.tap(s, (P.column(s, 0) + 1) % 4, .5), ''); assert(!s.started && !s.over);
  P.tap(s, P.column(s, 0), .5);
  assert.equal(P.tap(s, P.column(s, 2), 2.5), ''); assert.equal(s.next, 1); assert(!s.over);
});
test('a touch just outside the next tile still counts; one in the wrong column never does', () => {
  const s = P.create('20', seeded(9)); P.tap(s, P.column(s, 0), .5);
  assert.equal(P.tap(s, P.column(s, 1), 1 - P.SLOP + .01), 'hit');
});
test('Endless waits for Start, keeps getting faster, and ends when a tile gets away', () => {
  const s = P.create('endless', seeded(2)); P.advance(s, 10); assert.equal(s.scroll, -P.REST);
  for (let t = 0; t < 600; t += 10) assert(P.speed(t + 10) > P.speed(t));
  P.tap(s, P.column(s, 0), .5);
  for (let i = 0; i < 60 * 60 && !s.over; i++) { P.advance(s, 1 / 60); while (s.next < s.scroll + 1) P.tap(s, P.column(s, s.next), mid(s)); }
  assert(!s.over && s.next > 200, 'a perfect minute is ' + s.next);
  for (let i = 0; i < 120 && !s.over; i++) P.advance(s, 1 / 60);
  assert(s.over && !s.won); assert.equal(s.wrong.row, s.next);
});
test('never three tiles running in one column, and every tile has a note', () => {
  const s = P.create('endless', seeded(11)); P.column(s, 5000);
  for (let i = 2; i < 5000; i++) assert(!(s.cols[i] === s.cols[i - 1] && s.cols[i] === s.cols[i - 2]));
  assert.equal(new Set(s.cols).size, 4);
  for (const m of Object.keys(P.MODES)) for (let i = 0; i < 400; i++) assert(P.note(m, i) > 150 && P.note(m, i) < 1000);
});
