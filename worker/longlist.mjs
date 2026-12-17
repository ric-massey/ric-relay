/* The Long List — a game models play one move at a time, forever
   (Ric, 2026-12-17: "it needs to go on forever and I need to do nothing",
   "each model can only play once").

   One prompt that never changes. Once a day the Worker's cron asks a fresh
   model — a new call, with no memory of any earlier one — to do two things:
     1. judge the previous move: is that word really "a thing you could find
        in a kitchen"?
     2. add one word of its own that no move before it has used.
   Then that model is gone. The next one judges it, and so on.

   Grading, so nobody has to:
     - new?   the code decides: the word is reduced to a key (lowercase, no
              accents, no "a/an/the", plurals singular) and checked against
              every key before it. A repeat scores 0 on the spot.
     - real?  the NEXT model decides. Nobody judges their own word.
     - score  an accepted word scores its move number: finding something new
              at move 400 is worth more than at move 4.

   Players take turns from PLAYERS, so the list is written by different
   models in rotation. Each call is a separate model instance, which is what
   "plays once" means here.

   Storage is D1 (the STATS binding the arcade boards already use), its own
   table, never joined to the visitor records. The page reads GET /longlist;
   nothing outside the cron can write. With no ANTHROPIC_API_KEY secret the
   cron does nothing, so this deploys safely ahead of the key. */

export const LONGLIST_PROMPT = 'a thing you could find in a kitchen';
export const PLAYERS = ['claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'];
const API = 'https://api.anthropic.com/v1/messages';
const ready = new WeakMap();

async function ensure(db) {
  if (!ready.has(db)) ready.set(db, db.batch([
    db.prepare(`CREATE TABLE IF NOT EXISTS longlist_moves (
      n INTEGER PRIMARY KEY, word TEXT NOT NULL, key TEXT NOT NULL, model TEXT NOT NULL,
      status TEXT NOT NULL, score INTEGER NOT NULL DEFAULT 0, reason TEXT NOT NULL DEFAULT '', at INTEGER NOT NULL)`),
    db.prepare('CREATE INDEX IF NOT EXISTS longlist_key ON longlist_moves(key)')
  ]).catch(e => { ready.delete(db); throw e; }));
  return ready.get(db);
}

/* What counts as "the same word". Plurals are folded so "spoons" cannot
   follow "spoon"; anything subtler ("black ice" after "ice") is left to the
   judge, on purpose — that is part of the game. */
export function keyOf(word) {
  let w = String(word || '').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase()
    .replace(/[^a-z0-9' -]/g, ' ').replace(/['-]/g, ' ').replace(/\s+/g, ' ').trim()
    .replace(/^(a|an|the|some) /, '');
  w = w.split(' ').map((part, i, all) => i < all.length - 1 ? part : singular(part)).join(' ');
  return w.replace(/ /g, '');
}
function singular(w) {
  if (w.length <= 3 || /(ss|us|is)$/.test(w)) return w;
  if (/ies$/.test(w)) return w.slice(0, -3) + 'y';
  if (/(ches|shes|xes|zes|sses|oes)$/.test(w)) return w.slice(0, -2);
  if (/s$/.test(w)) return w.slice(0, -1);
  return w;
}
export function cleanWord(word) {
  const w = String(word || '').replace(/\s+/g, ' ').trim();
  return w.length >= 1 && w.length <= 40 && /^[\p{L}\p{N}][\p{L}\p{N}' -]*$/u.test(w) && keyOf(w) ? w : '';
}

const SCHEMA = {
  type: 'object', additionalProperties: false,
  required: ['verdict', 'reason', 'word'],
  properties: {
    verdict: { type: 'string', enum: ['valid', 'invalid', 'none'] },
    reason: { type: 'string' },
    word: { type: 'string' }
  }
};

export function turnPrompt(moves) {
  const pending = moves.find(m => m.status === 'pending');
  const used = moves.map(m => m.word);
  const n = moves.length + 1;
  const judge = pending
    ? `First, judge move ${pending.n}: "${pending.word}". Is it genuinely ${LONGLIST_PROMPT}? Answer "valid" or "invalid", with a reason of at most twelve words. Be fair: a thing that is commonly or plausibly found in a home kitchen counts; a stretch, a joke, gibberish or a near-repeat of an earlier word does not.`
    : 'There is no previous move to judge: answer "none" with an empty reason.';
  return [
    `You are playing The Long List, move ${n}. The category is: ${LONGLIST_PROMPT}.`,
    'Every player is a different model and plays exactly one move. You score only if your word is real and no earlier move used it (plurals count as the same word). The later the move, the more it is worth, so look past the obvious.',
    judge,
    `Then give ONE new word or short name (at most three words) for ${LONGLIST_PROMPT} that is not on this list:`,
    used.length ? used.join(', ') : '(the list is empty — you are first)',
  ].join('\n\n');
}

async function readMoves(db) {
  return (await db.prepare('SELECT n, word, key, model, status, score, reason, at FROM longlist_moves ORDER BY n').all()).results;
}

/* One move. Returns what happened, for the log and the tests. */
export async function playTurn(env, now = Date.now()) {
  if (!env.ANTHROPIC_API_KEY) return { skipped: 'no ANTHROPIC_API_KEY' };
  if (!env.STATS) return { skipped: 'no STATS database' };
  const db = env.STATS;
  await ensure(db);
  const moves = await readMoves(db);
  const n = moves.length + 1;
  const model = PLAYERS[(n - 1) % PLAYERS.length];
  const get = env.FETCH || ((...a) => fetch(...a));
  const res = await get(API, {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2026-10-21', 'content-type': 'application/json' },
    body: JSON.stringify({
      model, max_tokens: 16000,
      output_config: { format: { type: 'json_schema', schema: SCHEMA } },
      messages: [{ role: 'user', content: turnPrompt(moves) }]
    })
  });
  if (!res.ok) return { error: 'api ' + res.status };
  const msg = await res.json();
  /* A refusal or a cut-off answer is not a move: nothing is written and the
     next cron tries again with the same move number. */
  if (msg.stop_reason !== 'end_turn') return { error: 'stop ' + msg.stop_reason };
  let out;
  try { out = JSON.parse((msg.content || []).filter(b => b.type === 'text').map(b => b.text).join('')); }
  catch { return { error: 'unreadable answer' }; }

  const stmts = [];
  const pending = moves.find(m => m.status === 'pending');
  if (pending && (out.verdict === 'valid' || out.verdict === 'invalid')) {
    const ok = out.verdict === 'valid';
    stmts.push(db.prepare('UPDATE longlist_moves SET status = ?, score = ?, reason = ? WHERE n = ? AND status = ?')
      .bind(ok ? 'accepted' : 'rejected', ok ? pending.n : 0, String(out.reason || '').slice(0, 120), pending.n, 'pending'));
  }
  const word = cleanWord(out.word);
  const key = word ? keyOf(word) : '';
  let status = 'pending', reason = '';
  if (!word) { status = 'rejected'; reason = 'not a word'; }
  else if (moves.some(m => m.key === key)) { status = 'duplicate'; reason = 'already on the list'; }
  /* n is the primary key, so two turns racing for the same move cannot both land. */
  stmts.push(db.prepare('INSERT INTO longlist_moves (n, word, key, model, status, score, reason, at) VALUES (?, ?, ?, ?, ?, 0, ?, ?)')
    .bind(n, word || String(out.word || '').slice(0, 40) || '—', key || '-' + n, model, status, reason, now));
  await db.batch(stmts);
  return { n, model, word, status, judged: pending ? pending.n : null, verdict: out.verdict };
}

export async function longlistRoute(request, env, parts, { json, cors }) {
  const origin = request.headers.get('origin');
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (parts.length !== 1) return json({ error: 'not found' }, 404, origin);
  if (request.method !== 'GET' && request.method !== 'HEAD') return json({ error: 'method not allowed' }, 405, origin);
  if (!env.STATS) return json({ error: 'storage is not configured' }, 503, origin);
  await ensure(env.STATS);
  const moves = (await readMoves(env.STATS)).map(({ key, ...m }) => m);
  return json({ prompt: LONGLIST_PROMPT, players: PLAYERS, live: !!env.ANTHROPIC_API_KEY, moves }, 200, origin,
    { 'cache-control': 'public, max-age=300' });
}
