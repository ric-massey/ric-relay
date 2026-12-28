/* PLAYS — what happens inside the games
   ────────────────────────────────────────────────────────────────────────────
   Ric, 2026-12-28: "The three metrics I'd prioritize above everything else:
   active playtime, voluntary retries, and voluntary return rate. Those are the
   closest behavioral indicators of whether people actually want to play."

   assets/plays.js sends a round to POST /play a few times while it is played,
   each beacon the whole round so far. A round is one row in `plays` (made by
   visitors.mjs with its own tables). GET /stats/games adds them up for Ric.

   The browser id is visit.js's: random, made up by that browser, and the same
   one the page views use, so "Ignore this device" takes a device out of the
   games too, its past rounds included.

   ── what the words mean ──
   round     somebody made a real first move. Laying out a board is not a round.
   carried on  a saved round opened again. Its own row, but not a new round.
   retry     after a round ended (won, lost, or given up), the same visit began
             another of the same game. Nothing starts a round by itself, so
             every one of them is somebody pressing something. A round the
             page was closed on is neither: nobody was there to try again.
   came back of the people whose first round was at least a week ago, those who
             played again on a later day within the week after it. Nothing here
             emails or notifies anybody, so every return is voluntary. */

import { ID, NOT_ME, takeBeacon } from './visitors.mjs';

/* ── what each game may say ── a number (its range), or one of a few words.
   A key or value not listed here is dropped, so a forged beacon cannot store
   free text, and nobody adds a fact without it being written down. */
const num = (max) => ({ max });
const words = (s) => ({ words: s.split(' ') });
const BOARD = { pb: words('first beat no'), vs: words('computer friend online'), level: words('easy medium hard'), resigned: num(1), score: num(1e8) };
export const GAMES = {
  catacombs: {
    floor: num(4),                      // the deepest floor reached
    steps: num(8), machines: num(3),    // puzzle progress: the crown's steps, the mechanic's machines
    under: num(86400),                  // seconds underground
    cause: words('thing buried court swallower wax seven king walls mare cataphile ankou washer hooded demon hums choir poison voisin lady operator reds player other'),
    died: num(4),                       // the floor it happened on
    place: words('sheet trodden rooms remote bones wet work camp shelter office store shoes chairs doors other'),
    deaths: num(1), prize: words('crown mechanic none'), job: words('crown mechanic none'),
    party: num(12), saves: num(99)
  },
  kondrite: { far: num(1e9), dist: num(1e10), charted: num(1e6), jobs: num(1e4), wave: num(1e4), lasted: num(86400), deaths: num(1e4), pilots: num(5), online: num(1), mission: num(3) },
  tiles: { score: num(1e8), tiles: num(1e6), pb: BOARD.pb },
  people: { days: num(1e7), changes: num(1e5), acts: num(1e5), copied: num(1e3), linked: num(1), people: num(1e6), start: words('preset custom') },
  physics: { seconds: num(1e7), changes: num(1e5), acts: num(1e5), copied: num(1e3), linked: num(1), start: words('preset custom') },
  farlight: { score: num(1e9), pb: BOARD.pb },
  offramp: { score: num(1e9), km: num(1e5), exits: num(1e4), pb: BOARD.pb },
  tetris: { ...BOARD, lines: num(1e5) }, snake: BOARD, solitaire: BOARD, sudoku: BOARD, minesweeper: BOARD,
  wordle: BOARD, chess: BOARD, checkers: BOARD, tictactoe: BOARD
};
const OUTCOMES = new Set(['won', 'lost', 'drawn', 'done', 'died', 'surfaced', 'saved', 'quit']);

export function cleanFacts(game, d) {
  const out = {}, may = GAMES[game];
  if (!may || !d || typeof d !== 'object') return out;
  for (const k of Object.keys(may)) {
    const v = d[k];
    if (may[k].words) { if (may[k].words.includes(v)) out[k] = v; }
    else if (typeof v === 'number' && Number.isFinite(v)) out[k] = Math.max(0, Math.min(may[k].max, Math.round(v)));
  }
  return out;
}

/* ── POST /play ── public; answers 204 whatever happens, like /hit. */
export function handlePlay(request, env, ctx) {
  return takeBeacon(request, env, ctx, (body) => {
    const visitor = String(body.v || ''), session = String(body.s || ''), id = String(body.i || '');
    const game = String(body.g || '');
    if (!ID.test(visitor) || !ID.test(session) || !ID.test(id) || !Object.hasOwn(GAMES, game)) return;
    const int = (x, max) => Math.max(0, Math.min(max, Math.round(Number(x) || 0)));
    const wall = int(body.w, 7 * 86400), active = Math.min(int(body.a, 86400), wall + 1), seq = int(body.n, 1e6);
    const mode = /^[a-z0-9-]{1,20}$/.test(String(body.m || '')) ? String(body.m) : '';
    const over = OUTCOMES.has(body.o) ? body.o : '';
    const now = Date.now();
    /* The whole round every time, so a beacon that never arrived costs nothing and one that arrives late
       (`seq` lower) changes nothing. A round keeps its browser: nobody else's id can rewrite it. */
    return (db) => db.prepare(`INSERT INTO plays (id, ts, visitor, session, game, mode, resumed, seq, active, wall, outcome, facts)
                      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                      ON CONFLICT(id) DO UPDATE SET seq = excluded.seq, active = MAX(active, excluded.active),
                        wall = excluded.wall, outcome = excluded.outcome, facts = excluded.facts
                      WHERE excluded.seq > plays.seq AND excluded.visitor = plays.visitor AND excluded.game = plays.game`)
      .bind(id, now - wall * 1000, visitor, session, game, mode, body.r ? 1 : 0, seq, active, wall, over,
            JSON.stringify(cleanFacts(game, body.d))).run();
  });
}

/* ── a list of [value, how many] into the few numbers worth reading ── */
export function spread(pairs) {
  const L = pairs.map(([v, n]) => [Number(v), n]).filter(([v]) => Number.isFinite(v)).sort((a, b) => a[0] - b[0]);
  const n = L.reduce((a, x) => a + x[1], 0);
  if (!n) return null;
  const at = (q) => { let seen = 0; for (const [v, c] of L) { seen += c; if (seen >= q * n) return v; } return L[L.length - 1][0]; };
  const max = L[L.length - 1][0];
  /* Up to eight even bars of a round width, reaching the 95th percentile; the last holds everything past it. */
  const top = Math.max(1, at(0.95)), rough = top / 8, p = 10 ** Math.floor(Math.log10(rough));
  const width = Math.max(1, [1, 2, 5, 10].map((x) => x * p).find((x) => x >= rough));
  const count = Math.min(8, Math.floor(top / width) + 1), bins = Array.from({ length: count }, (_, i) => [i * width, 0]);
  for (const [v, c] of L) bins[Math.min(count - 1, Math.floor(v / width))][1] += c;
  return { n, sum: L.reduce((a, [v, c]) => a + v * c, 0), median: at(0.5), p90: at(0.9), max, width, bins };
}

/* ── GET /stats/games ── owner only (visitors.mjs asks). */
const WEEK = 7 * 86400000;
export async function gamesReport(db, { from, now, tz }) {
  const off = tz * 60000, W = `ts >= ? AND ${NOT_ME}`;
  /* "A later day" is by Ric's midnight, as everywhere in the counter. */
  const DAY = (c) => `CAST((${c} + ${off}) / 86400000 AS INTEGER)`;
  const cohort = [now - 13 * WEEK, now - WEEK];
  const r = (await db.batch([
    db.prepare(`SELECT game, SUM(resumed = 0) AS rounds, SUM(resumed) AS carried, COUNT(DISTINCT visitor) AS players,
                       COUNT(DISTINCT session) AS visits, SUM(active) AS active FROM plays WHERE ${W} GROUP BY game`).bind(from),       // 0
    db.prepare(`SELECT game, mode, outcome, COUNT(*) AS n FROM plays WHERE ${W} GROUP BY game, mode, outcome`).bind(from),           // 1
    /* After a round ended, did that visit begin another? `id` breaks a tie. */
    db.prepare(`WITH o AS (SELECT game, outcome, resumed,
                    LEAD(resumed) OVER (PARTITION BY session, game ORDER BY ts, id) AS nxt FROM plays WHERE ${W})
                SELECT game, COUNT(*) AS n, SUM(COALESCE(nxt = 0, 0)) AS again FROM o WHERE outcome NOT IN ('', 'saved') GROUP BY game`).bind(from),   // 2
    /* A round put down unfinished: did that browser ever carry it on? */
    db.prepare(`WITH o AS (SELECT game, outcome,
                    LEAD(resumed) OVER (PARTITION BY visitor, game ORDER BY ts, id) AS nxt FROM plays WHERE ${W})
                SELECT game, COUNT(*) AS n, SUM(COALESCE(nxt = 1, 0)) AS again FROM o WHERE outcome IN ('', 'saved') GROUP BY game`).bind(from), // 3
    db.prepare(`SELECT game, SUM(active) AS a FROM plays WHERE ${W} GROUP BY game, session`).bind(from),                                // 4
    /* Coming back, over the last thirteen weeks whatever the range: a week has to pass before anybody can have. */
    db.prepare(`WITH f AS (SELECT game, visitor, MIN(ts) AS t FROM plays WHERE ${NOT_ME} GROUP BY game, visitor)
                SELECT game, COUNT(*) AS n, SUM(EXISTS (SELECT 1 FROM plays p WHERE p.game = f.game AND p.visitor = f.visitor
                  AND ${DAY('p.ts')} > ${DAY('f.t')} AND ${DAY('p.ts')} <= ${DAY('f.t')} + 7)) AS back
                FROM f WHERE t >= ? AND t < ? GROUP BY game`).bind(...cohort),                                                       // 5
    db.prepare(`WITH f AS (SELECT visitor, MIN(ts) AS t FROM plays WHERE ${NOT_ME} GROUP BY visitor)
                SELECT COUNT(*) AS n, SUM(EXISTS (SELECT 1 FROM plays p WHERE p.visitor = f.visitor
                  AND ${DAY('p.ts')} > ${DAY('f.t')} AND ${DAY('p.ts')} <= ${DAY('f.t')} + 7)) AS back
                FROM f WHERE t >= ? AND t < ?`).bind(...cohort),                                                                     // 6
    /* Every fact of every game in one pass. Scores are kept apart by mode: a sprint's seconds are not a marathon's points. */
    db.prepare(`SELECT game, CASE WHEN j.key IN ('score', 'pb') THEN mode ELSE '' END AS m, j.key AS k, j.value AS v, COUNT(*) AS n
                FROM plays, json_each(plays.facts) AS j WHERE ${W} GROUP BY game, m, k, v LIMIT 50000`).bind(from),                    // 7
    db.prepare(`SELECT COUNT(DISTINCT visitor) AS players, SUM(active) AS active, SUM(resumed = 0) AS rounds,
                       COUNT(DISTINCT session) AS visits FROM plays WHERE ${W}`).bind(from),                                          // 8
    db.prepare(`SELECT MIN(ts) AS t FROM plays WHERE ${NOT_ME}`)                                                                    // 9
  ])).map((x) => x.results || []);

  const per = (i) => new Map(r[i].map((x) => [x.game, x]));
  const again = per(2), carried = per(3), back = per(5);
  const rate = (x, k) => ({ n: (x && x[k]) || 0, of: (x && x.n) || 0 });
  const lengths = new Map();
  for (const x of r[4]) (lengths.get(x.game) || lengths.set(x.game, []).get(x.game)).push([x.a || 0, 1]);
  const facts = new Map();
  for (const x of r[7]) {
    const g = facts.get(x.game) || facts.set(x.game, new Map()).get(x.game), key = x.k + (x.m ? ':' + x.m : '');
    (g.get(key) || g.set(key, []).get(key)).push([x.v, x.n]);
  }
  const games = r[0].map((x) => {
    /* How rounds ended, kept by mode: Catacombs' tutorial has endings too, and they are no part of its escape rate. */
    const ends = {};
    for (const o of r[1]) if (o.game === x.game) (ends[o.mode] ||= {})[o.outcome || 'left'] = o.n;
    const f = {};
    for (const [key, pairs] of facts.get(x.game) || []) {
      const spec = GAMES[x.game] && GAMES[x.game][key.split(':')[0]];
      if (spec) f[key] = spec.words ? { words: pairs.sort((a, b) => b[1] - a[1]) } : spread(pairs);
    }
    return {
      game: x.game, rounds: x.rounds || 0, players: x.players, visits: x.visits, active: x.active || 0,
      visitSeconds: (spread(lengths.get(x.game) || []) || { median: 0 }).median,
      retry: rate(again.get(x.game), 'again'), carriedOn: rate(carried.get(x.game), 'again'), carried: x.carried || 0,
      back: rate(back.get(x.game), 'back'), ends, facts: f
    };
  }).sort((a, b) => b.active - a.active);
  const t = r[8][0] || {};
  const all = [...again.values()].reduce((a, x) => ({ n: a.n + x.again, of: a.of + x.n }), { n: 0, of: 0 });
  return { since: (r[9][0] || {}).t || null, games,
           total: { players: t.players || 0, active: t.active || 0, rounds: t.rounds || 0, visits: t.visits || 0, retry: all, back: rate(r[6][0], 'back') } };
}
