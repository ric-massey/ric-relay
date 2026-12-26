/* Black Tiles' rules, with no page in them, so test/rules.test.cjs can play whole games.

   Ric, 2026-12-25: "5 different modes. 1 thats 20 tiles 2 50 tiles 3 100 tiles 4 200
   tiles 5 endless. endless moves faster throughout time. 1-4 only moves when you click
   the right one. any of them a mistake is wrong. and there are only 4 tiles."

   Rows are numbered up from 0. Tile i fills row i, from height i to i + 1. `scroll` is
   the height at the bottom edge of the board, which shows ROWS rows. */
(function (root) {
  'use strict';
  /* Three and a half rows. Ric, 2026-12-25: four was too short ("the tiles should be longer.
     look at white tiles 4"), then three was "a little long". The next tile waits REST of a
     row up, so three rows from it upward show. */
  const COLS = 4, ROWS = 3.5, REST = 0.5;
  /* Speed was called Endless until Ric renamed it the same day and asked for an Endless that is
     "slow but not too slow and its consistant … its suppose to be relaxing". `rate` is rows a
     second after t seconds: Speed starts at a walk and never stops climbing. `far` is how many rows
     that comes to by then; the scoreboard (worker/tiles.mjs) checks a run's taps against it. */
  const MODES = {
    20: { goal: 20, song: 'twinkle' },
    50: { goal: 50, song: 'ode' },
    100: { goal: 100, song: 'elise' },
    200: { goal: 200, song: 'canon' },
    speed: { goal: 0, song: 'all', rate: (t) => 2.4 + t * 0.06, far: (t) => 2.4 * t + .03 * t * t },
    endless: { goal: 0, song: 'all', rate: () => 3, far: (t) => 3 * t },
  };
  /* A thumb lands a little high or low. This much of a row either side of the next tile
     still counts, so long as it is in the right column. */
  const SLOP = 0.3;
  const reach = (mode, t) => MODES[mode].far(t) - REST;
  const speed = (s) => MODES[s.mode].rate(s.t);

  /* The same text always gives the same tiles, so the scoreboard can lay out a run's board again. */
  function seeded(text) {
    let h = 1779033703 ^ text.length;
    for (let i = 0; i < text.length; i++) { h = Math.imul(h ^ text.charCodeAt(i), 3432918353); h = h << 13 | h >>> 19; }
    return () => { h = h + 0x6D2B79F5 | 0; let t = Math.imul(h ^ h >>> 15, 1 | h); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  /* One tap as it is sent: the column as a letter, then the milliseconds since the tap before. */
  const mark = (col, ms) => 'ABCD'[col] + ms.toString(36);

  function create(mode, random) {
    return { mode, goal: MODES[mode].goal, random: random || Math.random, cols: [], next: 0, scroll: -REST, t: 0, started: false, over: false, won: false, wrong: null };
  }
  function column(s, i) {
    while (s.cols.length <= i) {
      const n = s.cols.length;
      let c = Math.floor(s.random() * COLS);
      /* never three in a row in one column */
      if (n > 1 && s.cols[n - 1] === c && s.cols[n - 2] === c) c = (c + 1 + Math.floor(s.random() * (COLS - 1))) % COLS;
      s.cols.push(c);
    }
    return s.cols[i];
  }
  function lose(s, col, row) { s.over = true; s.wrong = { col, row }; return 'miss'; }
  function hit(s) {
    s.started = true;
    s.next++;
    if (s.goal) {
      s.scroll = s.next - REST;          /* the races move only here */
      if (s.next === s.goal) s.over = s.won = true;
    }
    return 'hit';
  }
  /* A touch at column `col`, height `y`. Returns 'hit', 'miss' or '' for a touch that
     means nothing: before the start, off the ends, or on a black tile out of turn.
     `seen` is the same touch measured on the board as drawn, which trails the real one while
     a race glides. A touch that is right by either is right. */
  function tap(s, col, y, seen = y) {
    if (s.over) return '';
    const on = (h) => col === column(s, s.next) && h > s.next - SLOP && h < s.next + 1 + SLOP;
    if (on(y) || on(seen)) return hit(s);
    const harmless = (row) => row < 0 || (s.goal && row >= s.goal) || column(s, row) === col;
    if (!s.started || harmless(Math.floor(y)) || harmless(Math.floor(seen))) return '';
    return lose(s, col, Math.floor(seen));
  }
  /* How a race's board gets to its next row: a critically damped spring, solved exactly so
     it is the same at 60 and 120 frames a second. It keeps its speed from one tap to the
     next, so quick taps run together into one glide (Ric, 2026-12-25: "make it move
     smoother in the ones that move when you click"). `at` is {x, v}: height and speed. */
  const PULL = 28;
  function glide(at, to, dt) {
    const x = at.x - to, c = at.v + PULL * x, e = Math.exp(-PULL * dt);
    at.x = to + (x + c * dt) * e;
    at.v = (at.v - PULL * c * dt) * e;
  }
  /* A key names a column, so it always means the next tile. */
  function key(s, col) {
    if (s.over) return '';
    if (col === column(s, s.next)) return s.next < s.scroll + ROWS ? hit(s) : '';
    return s.started ? lose(s, col, s.next) : '';
  }
  /* Speed and Endless: move on by dt seconds. A tile that leaves the bottom ends the run. */
  function advance(s, dt) {
    if (s.goal || !s.started || s.over) return;
    s.scroll += MODES[s.mode].rate(s.t + dt / 2) * dt;
    s.t += dt;
    if (s.scroll >= s.next + 1) lose(s, column(s, s.next), s.next);
  }

  /* One note a tile, so playing it right plays the tune. All long out of copyright:
     Twinkle Twinkle, Beethoven's Ode to Joy and Für Elise, and Pachelbel's Canon. */
  const SONGS = {
    twinkle: 'C4 C4 G4 G4 A4 A4 G4 F4 F4 E4 E4 D4 D4 C4 G4 G4 F4 F4 E4 E4 D4 G4 G4 F4 F4 E4 E4 D4 C4 C4 G4 G4 A4 A4 G4 F4 F4 E4 E4 D4 D4 C4',
    ode: 'E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4 D4 D4 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4 C4 C4 D4 D4 E4 C4 D4 E4 F4 E4 C4 D4 E4 F4 E4 D4 C4 D4 G3 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4 C4 C4',
    elise: 'E5 D#5 E5 D#5 E5 B4 D5 C5 A4 C4 E4 A4 B4 E4 G#4 B4 C5 E4 E5 D#5 E5 D#5 E5 B4 D5 C5 A4 C4 E4 A4 B4 E4 C5 B4 A4 B4 C5 D5 E5 G4 F5 E5 D5 F4 E5 D5 C5 E4 D5 C5 B4 E4 E5 E4 E5',
    canon: 'F#5 E5 D5 C#5 B4 A4 B4 C#5 D5 C#5 B4 A4 G4 F#4 G4 E4 D4 F#4 A4 G4 F#4 D4 F#4 E4 D4 B3 D4 A4 G4 B4 A4 G4 F#4 D4 E4 C#5 D5 F#5 A5 A4 B4 G4 A4 F#4 D4 D5 D5 C#5 A5 F#5 G5 A5 F#5 G5 A5 A4 B4 C#5 D5 E5 F#5 G5 F#5 D5 E5 F#5 F#4 G4 A4 B4 A4 G4 A4 F#4 G4 A4 G4 B4 A4 G4 F#4 E4 F#4 E4 D4 E4 F#4 G4 A4 B4 G4 B4 A4 B4 C#5 D5 A4 B4 C#5 D5 E5 F#5 G5 A5',
  };
  const STEP = { C: 0, 'C#': 1, D: 2, 'D#': 3, E: 4, F: 5, 'F#': 6, G: 7, 'G#': 8, A: 9, 'A#': 10, B: 11 };
  const pitch = (n) => 440 * 2 ** ((STEP[n.slice(0, -1)] + 12 * (+n.slice(-1) + 1) - 69) / 12);
  const tunes = {};
  for (const k in SONGS) tunes[k] = SONGS[k].split(' ').map(pitch);
  tunes.all = [].concat(tunes.ode, tunes.elise, tunes.canon, tunes.twinkle);
  function note(mode, i) { const t = tunes[MODES[mode].song]; return t[i % t.length]; }

  /* A tap gives the board a shove as well, so it is moving in the very next frame (Ric, later
     that day: "when you click it it registers imediatly"). Never so hard it would overshoot. */
  const SHOVE = 9;
  function shove(at, to) { at.v = Math.max(at.v, Math.min(at.v + SHOVE, PULL * (to - at.x))); }

  const api = { COLS, ROWS, REST, MODES, SLOP, speed, reach, seeded, mark, create, column, tap, key, advance, glide, shove, note, tunes };
  for (const m of Object.values(MODES)) Object.freeze(m);   /* so the console can't slow the game down */
  Object.freeze(MODES); Object.freeze(api);
  if (typeof module === 'object' && module.exports) module.exports = api; else root.BlackTiles = api;
})(typeof globalThis === 'object' ? globalThis : this);
