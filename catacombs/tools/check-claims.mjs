// The prize checker (2026-12-10, docs/ACCOUNTS.md). Run by .github/workflows/catacombs-claims.yml every 15 minutes,
// with the service role, which is the only thing allowed to write a prize to an account. For every waiting claim it
// replays the proof (rules/proof.js `verify`) against the fingerprints the account sent while playing, and marks it
// ok or refused. A prize's last moment (the crown carried out) is kept only when every earlier moment of it (the
// skull wall, the plaque, the third piece, the crypt's door, the lid, the crown taken) was proven in the same world,
// by this account or anybody else signed in who played in it. Proofs are emptied once checked, and old trails go.
//
//   CATACOMBS_SERVICE_KEY=… node catacombs/tools/check-claims.mjs          (the URL is atlas/config.js's)
//   node catacombs/tools/check-claims.mjs --dry                            (reads and replays, writes nothing)
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Proof = require('../rules/proof.js');

const URL_ = process.env.CATACOMBS_SUPABASE_URL || /SUPABASE_URL:\s*'([^']+)'/.exec(readFileSync(new URL('../../atlas/config.js', import.meta.url), 'utf8'))[1];
const KEY = process.env.CATACOMBS_SERVICE_KEY, DRY = process.argv.includes('--dry');
if (!KEY) { console.log('No CATACOMBS_SERVICE_KEY: nothing to check with. (Set it as a repository secret.)'); process.exit(0); }
const DAY = 24 * 3600 * 1000;

async function rest(path, opts = {}) {
  const r = await fetch(URL_ + path, { method: opts.method || 'GET', headers: { apikey: KEY, authorization: 'Bearer ' + KEY, 'content-type': 'application/json', ...(opts.prefer ? { prefer: opts.prefer } : {}) }, body: opts.body == null ? undefined : JSON.stringify(opts.body) });
  if (!r.ok) throw new Error(`${opts.method || 'GET'} ${path.split('?')[0]}: ${r.status} ${await r.text()}`);
  const t = await r.text(); return t ? JSON.parse(t) : null;
}
const q = encodeURIComponent;
const write = (path, body, method = 'PATCH') => DRY ? Promise.resolve(console.log('  (dry) would', method, path.split('?')[0], JSON.stringify(body).slice(0, 120))) : rest(path, { method, body, prefer: 'return=minimal' });
const tagOf = id => createHash('sha256').update('catacombs:' + id).digest('hex').slice(0, 16);   // the page's `tag` (account.js)

async function trailOf(user, game, from, to) {
  const rows = await rest(`/rest/v1/catacombs_trail?select=k,h&user_id=eq.${q(user)}&game=eq.${q(game)}${from != null ? `&k=gte.${from}&k=lte.${to}` : ''}&order=k&limit=100000`);
  return new Map(rows.map(r => [r.k, Number(r.h)]));
}
const settle = (c, status, why) => write(`/rest/v1/catacombs_claims?id=eq.${c.id}`, { status, why, proof: null, checked_at: new Date().toISOString() });

const waiting = await rest('/rest/v1/catacombs_claims?select=*&status=eq.waiting&order=made_at&limit=200');
console.log(`${waiting.length} waiting`);
let kept = 0;
// earlier moments first, so the last one can see them
const order = c => { const P = Proof.PRIZES[c.prize]; return P && c.moment === P.last ? 1 : 0; };
for (const c of waiting.sort((a, b) => order(a) - order(b))) {
  const P = Proof.PRIZES[c.prize], last = !!P && c.moment === P.last;
  let replayed = c.why === 'replayed';
  if (!replayed) {
    let proof; try { proof = JSON.parse(gunzipSync(Buffer.from(c.proof || '', 'base64')).toString('utf8')); } catch (e) { await settle(c, 'refused', 'the proof could not be read'); continue; }
    const t0 = Date.now(), v = Proof.verify(C, map, { prize: c.prize, moment: c.moment, k0: c.k0, k1: c.k1, proof }, await trailOf(c.user_id, c.game, c.k0, c.k1), tagOf(c.user_id));
    console.log(`  #${c.id} ${c.prize}/${c.moment}: ${v.ok ? 'replays' : 'refused: ' + v.why} (${Date.now() - t0} ms)`);
    if (!v.ok) { await settle(c, 'refused', v.why); continue; }
    if (!last) { await settle(c, 'ok', ''); continue; }
    // keep the last moment waiting until the earlier ones are in, without replaying it again
    if (!DRY) await rest(`/rest/v1/catacombs_claims?id=eq.${c.id}`, { method: 'PATCH', body: { why: 'replayed', proof: null }, prefer: 'return=minimal' });
    replayed = true;
  }
  // The earlier moments: proven in this world by somebody, this account or another whose trail shares a fingerprint
  // with this one's (the same game, the same world).
  const all = await rest(`/rest/v1/catacombs_claims?select=user_id,moment,status&game=eq.${q(c.game)}&prize=eq.${q(c.prize)}`);
  const mine = await trailOf(c.user_id, c.game), same = new Map([[c.user_id, true]]);
  const sameWorld = async u => { if (!same.has(u)) { const t = await trailOf(u, c.game); same.set(u, [...t].some(([k, h]) => mine.get(k) === h)); } return same.get(u); };
  const need = Object.keys(P.moments).filter(m => m !== P.last), missing = [], pending = [];
  for (const m of need) {
    const of = all.filter(x => x.moment === m);
    let proven = false, wait = false;
    for (const x of of) if (await sameWorld(x.user_id)) { if (x.status === 'ok') proven = true; else if (x.status === 'waiting') wait = true; }
    if (!proven) (wait ? pending : missing).push(m);
  }
  if (!missing.length && !pending.length) {
    await write('/rest/v1/catacombs_prizes?on_conflict=user_id,prize,game', { user_id: c.user_id, prize: c.prize, game: c.game }, 'POST');
    await settle(c, 'ok', ''); kept++; console.log(`  #${c.id}: ${c.prize} kept`);
  } else if (!pending.length && Date.now() - Date.parse(c.made_at) > DAY) {
    await settle(c, 'refused', 'never proven: ' + missing.join(', ')); console.log(`  #${c.id}: refused, never proven: ${missing.join(', ')}`);
  } else console.log(`  #${c.id}: waiting on ${[...pending, ...missing].join(', ')}`);
}
// a trail is kept two days, longer only while a claim on its game still waits; checked proofs are already emptied
if (!DRY) {
  const old = new Date(Date.now() - 2 * DAY).toISOString(), busy = new Set((await rest('/rest/v1/catacombs_claims?select=game&status=eq.waiting')).map(x => x.game));
  const games = await rest(`/rest/v1/catacombs_games?select=user_id,game&last_at=lt.${old}&limit=1000`);
  for (const g of games) if (!busy.has(g.game)) { await rest(`/rest/v1/catacombs_trail?user_id=eq.${q(g.user_id)}&game=eq.${q(g.game)}`, { method: 'DELETE' }); await rest(`/rest/v1/catacombs_games?user_id=eq.${q(g.user_id)}&game=eq.${q(g.game)}`, { method: 'DELETE' }); }
  console.log(`${kept} kept; ${games.length} old trails looked at`);
}
