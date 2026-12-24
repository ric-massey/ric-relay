/* POST /claims/ring — start the Catacombs prize check now (2026-12-23).

   The check (.github/workflows/catacombs-claims.yml) asks to run every 15
   minutes, and GitHub really starts it every three to eight hours, so a won
   crown sat unchecked for most of a day under a line saying "a few minutes".
   Ric: "Fix the crown delay". The game's page rings here once its proof is in,
   and this asks GitHub, for the reason /movies/_pull does: a token that can
   start a workflow cannot live in a public page.

   Not Ric's alone, unlike the other two doorbells: any player can ring it. So
   it rings only for a signed-in account that has something waiting, which
   Supabase answers with the caller's own session (row-level security shows
   them only their own rows). The session is never stored. The ring carries
   nothing and decides nothing; the checker alone says whether a crown is real.

   `/claims` and not `/catacombs`: that is the game's own folder, and dev.mjs
   serves both from one address, so the game would stop opening there.

   One ring an account every 20 seconds, in this isolate's memory. A ring that
   is turned away is not lost: the page rings again while it waits, and the
   workflow's concurrency group folds a burst into one run and one queued. */
const GAP = 20000;
const rung = new Map();   // account id → when it last rang

export async function catacombsRoute(request, env, parts, { json, cors }, now = Date.now()) {
  const origin = request.headers.get('origin');
  if (parts.length !== 2 || parts[1] !== 'ring') return json({ error: 'not found' }, 404, origin);
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers: cors(origin) });
  if (request.method !== 'POST') return json({ error: 'method not allowed' }, 405, origin);

  const a = request.headers.get('authorization') || '';
  const session = a.startsWith('Bearer ') ? a.slice(7) : '';
  if (!session || session.length > 4096) return json({ error: 'unauthorized' }, 401, origin);
  const base = String(env.SITE_SUPABASE_URL || '').replace(/\/+$/, '');
  if (!env.GH_TOKEN || !env.SITE_SUPABASE_KEY || !/^https:\/\/[a-z0-9.-]+$/.test(base)) {
    return json({ ok: false, rang: false, why: 'not set up here' }, 503, origin);
  }

  const ask = env.FETCH || fetch;
  let who = '';
  try {
    for (const table of ['catacombs_claims', 'catacombs_saves']) {
      const r = await ask(`${base}/rest/v1/${table}?select=id&status=eq.waiting&limit=1`, {
        headers: { apikey: env.SITE_SUPABASE_KEY, authorization: 'Bearer ' + session }
      });
      if (r.status === 401 || r.status === 403) return json({ error: 'unauthorized' }, 401, origin);
      if (!r.ok) throw new Error('supabase ' + r.status);
      const rows = await r.json();
      /* Supabase has just checked the session's signature, so its claims can
         be read here; and a row is the account's own, so either names it. */
      if (Array.isArray(rows) && rows.length) { who = accountOf(session) || table + rows[0].id; break; }
    }
  } catch { return json({ ok: false, rang: false, why: 'could not reach the accounts' }, 502, origin); }
  if (!who) return json({ ok: true, rang: false, why: 'nothing waiting' }, 200, origin);

  if (now - (rung.get(who) ?? -Infinity) < GAP) return json({ ok: true, rang: false, why: 'just asked' }, 200, origin);
  if (rung.size > 500) rung.clear();
  rung.set(who, now);

  let r = null;
  try {
    r = await ask(`https://api.github.com/repos/${env.GH_REPO || 'ric-massey/ric-relay'}/dispatches`, {
      method: 'POST',
      headers: {
        authorization: 'Bearer ' + env.GH_TOKEN, accept: 'application/vnd.github+json',
        'content-type': 'application/json', 'user-agent': 'ricmassey-training-log'
      },
      body: JSON.stringify({ event_type: 'catacombs-claims' })
    });
  } catch {}
  if (!r || !r.ok) {
    rung.delete(who);     // a ring that failed is not remembered as done
    /* The number only: GitHub's words are about Ric's token, and this caller is anybody. */
    return json({ ok: false, rang: false, why: r ? 'GitHub said ' + r.status : 'could not reach GitHub' }, 502, origin);
  }
  return json({ ok: true, rang: true }, 200, origin);
}

function accountOf(jwt) {
  try { return String(JSON.parse(atob(jwt.split('.')[1].replace(/-/g, '+').replace(/_/g, '/'))).sub || ''); }
  catch { return ''; }
}
