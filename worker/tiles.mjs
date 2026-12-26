/* Black Tiles: was this run really played? (Ric, 2026-12-26, after a made-up 0.950 s took first place in a test.)

   The page sends every tap: which column, and how long after the one before. The tile pattern comes from the run's own
   id, and the id starts with a ticket this Worker gave out, so the taps can be played back here through the game's own
   rules. What this stops is a score nobody played, and a game slowed down in the console. A careful bot that waits and
   taps unevenly still gets through; nothing in a browser can stop that. */
import P from '../black-tiles/rules.js';

/* Speed was called Endless when its first scores were saved (black-tiles/README.md) */
const MODE = { 'tiles-20': '20', 'tiles-50': '50', 'tiles-100': '100', 'tiles-200': '200', 'tiles-endless': 'speed', 'tiles-calm': 'endless' };
export const isTiles = board => Object.hasOwn(MODE, board);
/* Nobody keeps up twenty taps a second. Speed gets there at 3,285 tiles. */
export const FASTEST = 20, MOST = { 'tiles-endless': 3300, 'tiles-calm': 100000 };
export const RUN = /^([0-9a-f]{24})-(\d{1,7})$/;

/* { score, ms } for a run that holds up, { why } for one that doesn't. Never throws. */
export function judge(board, id, text) {
  const mode = MODE[board];
  if (!mode || typeof text !== 'string' || !/^([A-D][0-9a-z]{1,7})+$/.test(text)) return { why: 'no taps' };
  const s = P.create(mode, P.seeded(id)), goal = s.goal, times = [];
  let ms = 0;
  for (const [, col, gap] of text.matchAll(/([A-D])([0-9a-z]+)/g)) {
    const i = times.length;
    if (i >= (goal || MOST[board])) return { why: 'too many taps' };
    ms += parseInt(gap, 36);
    if (i === 0 && ms !== 0) return { why: 'the clock starts at the first tap' };
    if ('ABCD'.indexOf(col) !== P.column(s, i)) return { why: 'a white tile' };
    if (!goal) {
      /* where the board had got to: the tile must be on it, neither gone nor still to come */
      const at = P.reach(mode, ms / 1000), give = .15;
      if (at >= i + 1 + give) return { why: 'the tile had gone' };
      if (i - P.SLOP > at + P.ROWS + give) return { why: 'the tile had not come yet' };
    }
    times.push(ms);
    if (i >= FASTEST && ms - times[i - FASTEST] < 900) return { why: 'too fast' };
  }
  if (goal && times.length !== goal) return { why: 'not finished' };
  /* People are never this even. Speed is judged against its own pace, so its gaps shrink; compare neighbours. */
  if (times.length >= 20) {
    let drift = 0;
    for (let i = 2; i < times.length; i++) drift += Math.abs(times[i] - 2 * times[i - 1] + times[i - 2]);
    if (drift / (times.length - 2) < .03 * ms / (times.length - 1)) return { why: 'too even' };
  }
  return { score: goal ? Math.max(1, ms) : times.length, ms };
}
