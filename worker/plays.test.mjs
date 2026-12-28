/* The games' rounds: what /play keeps, what it refuses, and what /stats/games
   makes of them — against the real Worker routing and a real SQLite.

       node worker/plays.test.mjs */

import assert from 'node:assert/strict';
import worker, { TrainingLog } from './worker.mjs';
import { memoryD1, haveSqlite } from './d1-memory.mjs';
import { cleanFacts, spread } from './plays.mjs';

if (!haveSqlite) { console.log('SKIPPED — node:sqlite needs Node 22.13 or newer'); process.exit(0); }

const TOKEN = 'test-token-long-enough', DAY = 86400000;
const UA = 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Safari/605.1.15';
function setup() {
  const mem = new Map();
  const log = new TrainingLog({ storage: { get: async k => mem.get(k), put: async (k, v) => { mem.set(k, v); }, delete: async k => { mem.delete(k); }, list: async () => new Map() } }, { LOG_TOKEN: TOKEN });
  const env = { LOG: { idFromName: () => 'training', get: () => log }, STATS: memoryD1() };
  const call = (path, init = {}) => worker.fetch(new Request('https://w' + path, init), env, null);
  const play = (body, { origin = 'https://ricmassey.com', ua = UA } = {}) => call('/play', { method: 'POST', body: typeof body === 'string' ? body : JSON.stringify(body), headers: { 'content-type': 'text/plain', origin, 'user-agent': ua } });
  const auth = { authorization: 'Bearer ' + TOKEN };
  const report = async (q = 'range=30d&tz=-300') => (await call('/stats/games?' + q, { headers: auth })).json();
  const rows = () => env.STATS.raw.prepare('SELECT * FROM plays ORDER BY ts, id').all();
  return { env, call, play, report, rows, auth };
}
const V = n => `visitor-${n}-aaaaaaaa`, S = n => `session-${n}-aaaaaaaa`, R = n => `round-${n}-aaaaaaaaaa`;
const round = (n, o = {}) => ({ v: V(1), s: S(1), i: R(n), g: 'tetris', m: 'sprint', r: 0, n: 1, a: 20, w: 30, o: 'lost', d: {}, ...o });

let n = 0;
const test = async (name, fn) => { await fn(); n++; console.log('ok', name); };

await test('a round is one row, and each beacon is the whole round so far', async () => {
  const { play, rows } = setup();
  assert.equal((await play(round(1, { o: '', a: 10, w: 15 }))).status, 204);
  await play(round(1, { n: 3, a: 200, w: 300, d: { score: 900, lines: 12 } }));
  await play(round(1, { n: 2, o: '', a: 100, w: 150 }));                       // late, and out of order
  const L = rows();
  assert.equal(L.length, 1);
  assert.deepEqual([L[0].active, L[0].outcome, JSON.parse(L[0].facts)], [200, 'lost', { score: 900, lines: 12 }]);
  await play(round(1, { n: 9, v: V(2), o: 'won' }));
  assert.equal(rows()[0].outcome, 'lost', "nobody else's browser can rewrite a round");
});

await test('only the listed facts are kept, in range, and no free text', async () => {
  assert.deepEqual(cleanFacts('catacombs', { floor: 9, cause: 'mare', place: 'my house', name: 'Ric', under: 12.6, party: 'four' }), { floor: 4, cause: 'mare', under: 13 });
  assert.deepEqual(cleanFacts('nope', { score: 1 }), {});
  const { play, rows } = setup();
  await play(round(1, { g: 'constructor' })); await play(round(1, { g: 'poker' })); await play(round(1, { v: 'x' })); await play('null'); await play('[');
  await play(round(1), { origin: 'https://evil.example' }); await play(round(1), { ua: 'HeadlessChrome/140' });
  await play(round(1, { d: { score: 'x'.repeat(2000) } }));
  await play(round(2, { m: '<b>', o: 'exploded' }));
  const L = rows();
  assert.deepEqual(L.map(x => [x.id, x.mode, x.outcome]), [[R(2), '', '']]);
});

await test('nobody but Ric reads it', async () => {
  const { call } = setup();
  assert.equal((await call('/stats/games')).status, 401);
});

await test('retries: another round after one ended, in the same visit', async () => {
  const { env, play, report } = setup();
  /* visit 1: lost, tried again, lost, went. visit 2: lost once. visit 3: closed the page on it. */
  for (const [i, s, o, ago] of [[1, 1, 'lost', 900], [2, 1, 'lost', 500], [3, 2, 'lost', 300], [4, 3, '', 100]]) {
    await play(round(i, { s: S(s), o }));
    env.STATS.raw.prepare('UPDATE plays SET ts = ? WHERE id = ?').run(Date.now() - ago * 1000, R(i));
  }
  const g = (await report()).games[0];
  assert.deepEqual([g.rounds, g.players, g.visits, g.active], [4, 1, 3, 80]);
  assert.deepEqual(g.retry, { n: 1, of: 3 });
  assert.deepEqual(g.ends, { sprint: { lost: 3, left: 1 } });
});

await test('a saved round carried on is not a new round, nor a retry', async () => {
  const { env, play, report } = setup();
  for (const [i, s, o, r, ago] of [[1, 1, '', 0, 9000], [2, 2, 'won', 1, 500], [3, 2, 'won', 0, 100], [4, 3, 'saved', 0, 50]]) {
    await play(round(i, { g: 'chess', m: 'cpu', s: S(s), o, r, d: { vs: 'computer' } }));
    env.STATS.raw.prepare('UPDATE plays SET ts = ? WHERE id = ?').run(Date.now() - ago * 1000, R(i));
  }
  const g = (await report()).games[0];
  assert.equal(g.rounds, 3); assert.equal(g.carried, 1);
  assert.deepEqual(g.carriedOn, { n: 1, of: 2 });
  assert.deepEqual(g.retry, { n: 1, of: 2 });
  assert.deepEqual(g.facts.vs.words, [['computer', 4]]);
});

await test('coming back: a later day within a week, asked only of those who have had the week', async () => {
  const { env, play, report } = setup(), noon = Math.floor(Date.now() / DAY) * DAY + 17 * 3600000;   // noon Eastern
  const at = [[1, 1, 20], [2, 1, 17], [3, 2, 20], [4, 2, 20], [5, 3, 20], [6, 3, 9], [7, 4, 2], [8, 4, 1]];
  for (const [i, v, days] of at) {
    await play(round(i, { v: V(v), s: S(i) }));
    env.STATS.raw.prepare('UPDATE plays SET ts = ? WHERE id = ?').run(noon - days * DAY + i * 1000, R(i));
  }
  /* 1 came back in three days; 2 only the same day; 3 after eleven days; 4 first played this week, so not asked */
  const d = await report('range=today&tz=-300');
  assert.deepEqual(d.total.back, { n: 1, of: 3 });
  assert.deepEqual((await report('range=90d&tz=-300')).games[0].back, { n: 1, of: 3 });
});

await test("Ric's own devices come out, past rounds and all", async () => {
  const { call, play, report, auth } = setup();
  await play(round(1)); await play(round(2, { v: V(2), s: S(2) }));
  assert.equal((await report()).total.players, 2);
  await call('/stats/exclude', { method: 'POST', headers: { ...auth, 'content-type': 'application/json' }, body: JSON.stringify({ visitor: V(1) }) });
  const d = await report();
  assert.deepEqual([d.total.players, d.total.rounds, d.total.retry.of], [1, 1, 1]);
});

await test('scores by mode, words by count, numbers spread', async () => {
  const { play, report } = setup();
  for (let i = 0; i < 10; i++) await play(round(i, { m: i < 5 ? 'sprint' : '', d: { score: i < 5 ? 60 + i : 1000 * i, pb: i ? 'no' : 'first', lines: 40 } }));
  const f = (await report()).games[0].facts;
  assert.equal(f['score:sprint'].median, 62); assert.equal(f.score.max, 9000); assert.equal(f.lines.sum, 400);
  assert.deepEqual(f['pb:sprint'].words, [['no', 4], ['first', 1]]);
  const s = spread([[0, 1], [5, 2], [100, 1]]);
  assert.equal(s.bins.reduce((a, b) => a + b[1], 0), 4); assert.ok(s.bins.length <= 8);
  assert.equal(spread([]), null);
  assert.deepEqual((await setup().report()).games, [], 'and nothing yet is an empty list');
});

console.log(`\n${n} passed`);
