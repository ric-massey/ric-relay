/* The Long List (longlist.mjs): one move per cron, judged by the next model,
   repeats caught by code, the public read shows no key. A fake API answers. */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';
import { playTurn, keyOf, cleanWord, turnPrompt, PLAYERS } from './longlist.mjs';
import { memoryD1, haveSqlite } from './d1-memory.mjs';

const answer = (o, stop = 'end_turn') => ({ ok: true, json: async () => ({ stop_reason: stop, content: [{ type: 'text', text: JSON.stringify(o) }] }) });
function env(replies) {
  const sent = [];
  return { sent, STATS: memoryD1(), ANTHROPIC_API_KEY: 'test-key',
    LOG: { idFromName: n => n, get: () => ({ fetch: () => { throw Error('The Long List must not ask the owner log.'); } }) },
    FETCH: async (url, init) => { sent.push({ url, body: JSON.parse(init.body), headers: init.headers }); return replies.shift(); } };
}
const read = async e => (await (await worker.fetch(new Request('https://example.test/longlist'), e, {})).json());

test('keys fold case, articles, accents and plurals; junk is not a word', () => {
  assert.equal(keyOf('Spoons'), keyOf('spoon'));
  assert.equal(keyOf('the Dishes'), keyOf('dish'));
  assert.equal(keyOf('Cherries'), keyOf('cherry'));
  assert.equal(keyOf('Crème brûlée'), keyOf('creme brulee'));
  assert.equal(keyOf('glass'), 'glass');
  assert.notEqual(keyOf('black ice'), keyOf('ice'));
  for (const w of ['', '   ', '<script>', '!!!', 'x'.repeat(41)]) assert.equal(cleanWord(w), '', w);
  assert.equal(cleanWord('  rolling   pin '), 'rolling pin');
});

test('the first move has nothing to judge; the next model judges it and scores it by move number', { skip: !haveSqlite }, async () => {
  const e = env([answer({ verdict: 'none', reason: '', word: 'Spatula' }), answer({ verdict: 'valid', reason: 'a cooking tool', word: 'colander' })]);
  let r = await playTurn(e, 1000);
  assert.deepEqual([r.n, r.status, r.model], [1, 'pending', PLAYERS[0]]);
  assert.match(e.sent[0].body.messages[0].content, /no previous move to judge/);
  assert.equal(e.sent[0].headers['x-api-key'], 'test-key');
  r = await playTurn(e, 2000);
  assert.equal(r.model, PLAYERS[1]);
  assert.match(e.sent[1].body.messages[0].content, /judge move 1: "Spatula"/);
  const data = await read(e);
  assert.deepEqual(data.moves.map(m => [m.n, m.word, m.status, m.score]), [[1, 'Spatula', 'accepted', 1], [2, 'colander', 'pending', 0]]);
  assert(!('key' in data.moves[0]), 'the key is not published');
  assert.equal(data.live, true);
});

test('a repeat scores nothing on the spot; a rejected word scores nothing; junk is rejected', { skip: !haveSqlite }, async () => {
  const e = env([
    answer({ verdict: 'none', reason: '', word: 'spoon' }),
    answer({ verdict: 'invalid', reason: 'too vague', word: 'Spoons' }),
    answer({ verdict: 'valid', reason: 'x', word: '<b>' })
  ]);
  await playTurn(e); await playTurn(e); await playTurn(e);
  const m = (await read(e)).moves;
  assert.deepEqual(m.map(x => [x.status, x.score]), [['rejected', 0], ['duplicate', 0], ['rejected', 0]]);
  assert.equal(m[0].reason, 'too vague');
  assert.match(e.sent[2].body.messages[0].content, /spoon, Spoons/);
});

test('a refusal, an error or a cut-off writes nothing; no key means no call at all', { skip: !haveSqlite }, async () => {
  const e = env([answer({ verdict: 'none', reason: '', word: 'kettle' }, 'refusal'), { ok: false, status: 529 }, answer({ verdict: 'none', reason: '', word: 'kettle' }, 'max_tokens')]);
  assert.match((await playTurn(e)).error, /refusal/);
  assert.match((await playTurn(e)).error, /529/);
  assert.match((await playTurn(e)).error, /max_tokens/);
  assert.equal((await read(e)).moves.length, 0);
  const none = env([]); delete none.ANTHROPIC_API_KEY;
  assert.equal((await playTurn(none)).skipped, 'no ANTHROPIC_API_KEY');
  assert.equal(none.sent.length, 0);
});

test('the route is read-only and explicit', { skip: !haveSqlite }, async () => {
  const e = env([]);
  for (const [path, method, code] of [['longlist', 'POST', 405], ['longlist/turn', 'POST', 404], ['longlist/x', 'GET', 404], ['longlist', 'OPTIONS', 204]]) {
    const r = await worker.fetch(new Request('https://example.test/' + path, { method }), e, {});
    assert.equal(r.status, code, path + ' ' + method);
  }
  assert.match(turnPrompt([]), /you are first/);
});
