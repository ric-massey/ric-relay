const test = require('node:test'), assert = require('node:assert/strict');
const P = require('../rules.js');
const seeded = (n) => () => (n = (n * 16807) % 2147483647) / 2147483647;
const mid = (s) => s.next + .5;

test('the six modes Ric asked for, four columns wide', () => {
  assert.equal(P.COLS, 4);
  assert.deepEqual(Object.values(P.MODES).map((m) => m.goal).sort((a, b) => a - b), [0, 0, 20, 50, 100, 200]);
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
test('Speed waits for Start, keeps getting faster, and ends when a tile gets away', () => {
  const s = P.create('speed', seeded(2)), rate = P.MODES.speed.rate; P.advance(s, 10); assert.equal(s.scroll, -P.REST);
  for (let t = 0; t < 600; t += 10) assert(rate(t + 10) > rate(t));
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
/* Ric, 2026-12-25: "make it move smoother in the ones that move when you click". */
test('a race glides: it eases in, never overshoots, runs quick taps together, and is the same at any frame rate', () => {
  const run = (hz, taps, every, secs) => {
    const at = { x: 0, v: 0 }, steps = []; let to = 0;
    for (let i = 0; i < hz * secs; i++) {
      const want = Math.min(taps, 1 + Math.floor(i / hz / every + 1e-9)), before = at.x;
      if (want > to) { to = want; P.shove(at, to); }
      P.glide(at, to, 1 / hz); steps.push(at.x - before); assert(at.x <= to + 1e-9, 'never past the row');
    }
    return { at, steps };
  };
  const one = run(60, 1, 1, 1);
  assert(one.steps[0] > .1 && one.steps[0] < .25, 'the first frame already moves, but is no jump: ' + one.steps[0]);
  assert(Math.min(...one.steps) >= -1e-9); assert(Math.abs(one.at.x - 1) < .001, 'it arrives');
  assert(run(60, 1, 1, .15).at.x > .9, 'and is nearly there in .15 s');
  assert(Math.abs(run(120, 1, 1, .1).at.x - run(60, 1, 1, .1).at.x) < 1e-9);
  const fast = run(60, 99, 1 / 6, 2).steps.slice(60);
  assert(Math.max(...fast) < .25 && Math.min(...fast) > .01, 'six taps a second: ' + Math.min(...fast) + ' to ' + Math.max(...fast));
});
test('mid-glide, a touch on the tile where it is drawn counts, and a white one still ends it', () => {
  const s = P.create('20', seeded(5)); P.tap(s, P.column(s, 0), .5);
  const drawn = s.scroll - .9, up = 1.5 + .9 - s.scroll;   /* the middle of tile 1 as drawn, .9 of a row behind */
  assert.equal(P.tap(s, P.column(s, 1), s.scroll + up, drawn + up), 'hit');
  const free = [0, 1, 2, 3].find((c) => ![1, 2, 3, 4].some((r) => P.column(s, r) === c));
  const w = free === undefined ? (P.column(s, 2) + 1) % 4 : free;
  assert.equal(P.tap(s, w, 2.5, 2.5), P.column(s, 2) === w ? 'hit' : 'miss');
});
/* Ric, 2026-12-25: "moves at like 3 tiles per sec … its consistant … its suppose to be relaxing". */
test('Endless keeps one steady pace, three tiles a second, however long you last', () => {
  const s = P.create('endless', seeded(4)); P.tap(s, P.column(s, 0), .5);
  const at = []; for (let i = 0; i < 60 * 600; i++) { P.advance(s, 1 / 60); while (s.next < s.scroll + 1) P.tap(s, P.column(s, s.next), mid(s)); if (i % 3600 === 0) at.push(s.scroll); }
  assert(!s.over); for (let i = 1; i < at.length; i++) assert(Math.abs(at[i] - at[i - 1] - 180) < 1e-6); assert.equal(P.speed(s), 3);
  assert.equal(P.tap(s, (P.column(s, s.next) + 1) % 4, mid(s)), 'miss', 'a white tile still ends it');
});
/* 2026-12-26: the scoreboard plays runs again (worker/tiles.mjs), so all of this has to stay repeatable. */
test('the same run id lays out the same tiles, another one different ones, spread evenly', () => {
  const lay = (id, n) => { const s = P.create('endless', P.seeded(id)); P.column(s, n - 1); return s.cols; };
  assert.deepEqual(lay('abc-1', 300), lay('abc-1', 300)); assert.notDeepEqual(lay('abc-1', 300), lay('abc-2', 300));
  const seen = [0, 0, 0, 0]; for (let i = 0; i < 400; i++) for (const c of lay('t-' + i, 20)) seen[c]++;
  for (const n of seen) assert(Math.abs(n - 2000) < 200, String(seen));
});
test('Speed and Endless are where the clock says, at any frame rate, and the console cannot slow them', () => {
  for (const mode of ['speed', 'endless']) for (const hz of [5, 20, 60, 120]) {
    const s = P.create(mode, seeded(8)); P.key(s, P.column(s, 0));
    for (let i = 0; i < hz * 60; i++) { while (s.next < s.scroll + 3) P.key(s, P.column(s, s.next)); P.advance(s, 1 / hz); }
    assert(!s.over); assert(Math.abs(s.scroll - P.reach(mode, 60)) < 1e-6, mode + ' at ' + hz);
  }
  assert.throws(() => { 'use strict'; P.MODES.speed.rate = () => .01; });
  assert(Object.isFrozen(P) && Object.isFrozen(P.MODES));
});
