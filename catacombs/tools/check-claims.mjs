// The prize checker (2026-12-10, docs/ACCOUNTS.md). Run by .github/workflows/catacombs-claims.yml when
// the game rings for it (worker/catacombs.mjs, 2026-12-23) and on a slow timer besides, with the service role, which is the only thing allowed to write a prize to an account. For every waiting claim it
// replays the proof (rules/proof.js `verify`) against the fingerprints the account sent while playing, and marks it
// ok or refused. A prize's last moment (the crown carried out) is kept only when every earlier moment of it (the
// skull wall, the plaque, the third piece, the crypt's door, the lid, the crown taken) was proven in the same world,
// by this account or anybody else signed in who played in it. Proofs are emptied once checked, and old trails go.
//
// Saved games (2026-12-16, docs/ACCOUNTS.md "Saved games"): a save is the world's text at a fingerprinted step, checked
// against the saver's trail and made into the save again (Proof.verifySave), with the prize's moments proven by then
// (`proven`) written on it. A game carried on from a save (catacombs_resumes) is confirmed by the host's first
// fingerprint, which must be the world the save opens as (Proof.start). The crown carried out of such a game counts the
// moments in the save's `proven` ("crown counts if you get it after a save. still had to go through it all"), and is
// kept under the first game of the line (`root`), so one save opened again and again gives nobody a second crown.
// A save can be opened before it is checked (2026-12-24, Ric: "Make saves instant"), so a game waits here until its save
// has been looked at, and takes the save's `proven` then. One thrown away meanwhile is only hidden (`binned`) until then.
// A save nobody has carried on from for 90 days is thrown away.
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
const DAY = 24 * 3600 * 1000, KEPT_DAYS = 90;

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

const unzip = b64 => gunzipSync(Buffer.from(b64 || '', 'base64')).toString('utf8');

// Each thing can be waiting on another (a save on its game's claims, a game on its save, a crown on both, and a save of
// that game on the game), so it goes round again for as long as something was settled.
let kept = 0, settled = true;
for (let round = 0; settled && round < 8; round++) {
settled = false;
// Games carried on from a save: the host's first fingerprint must be the world the save opens as.
const resumes = await rest('/rest/v1/catacombs_resumes?select=*&status=eq.waiting&order=at&limit=200');
for (const r of resumes) {
  const sv = r.save_id == null ? null : (await rest(`/rest/v1/catacombs_saves?select=keep,status,proven&id=eq.${r.save_id}`))[0];
  const mine = await trailOf(r.user_id, r.game, r.k, r.k);
  let status = null, why = '';
  if (sv && sv.status === 'waiting') { console.log(`  resume ${r.game}: waiting on its save`); continue; }
  if (sv && sv.status === 'refused') { status = 'refused'; why = 'its save was refused'; }
  else if (!sv) { status = 'refused'; why = 'the save was thrown away before the game was checked'; }
  else if (!mine.has(r.k)) { if (Date.now() - Date.parse(r.at) > DAY) { status = 'refused'; why = 'its first fingerprint never came'; } }
  else {
    let h = null; try { h = Proof.start(C, map, JSON.parse(unzip(sv.keep))); } catch (e) { why = 'the save does not open'; }
    status = h != null && mine.get(r.k) === h ? 'ok' : 'refused'; if (status === 'refused' && !why) why = 'it did not begin from the save';
  }
  console.log(`  resume ${r.game}: ${status || 'waiting on its first fingerprint'}${why ? ' (' + why + ')' : ''}`);
  if (status) await write(`/rest/v1/catacombs_resumes?game=eq.${q(r.game)}`, status === 'ok' ? { status, proven: [...new Set([...(r.proven || []), ...(sv.proven || [])])] } : { status }), settled = true;
}
const resumeOf = async game => (await rest(`/rest/v1/catacombs_resumes?select=*&game=eq.${q(game)}`))[0] || null;

// The moments of a prize proven in a game, as one player in it sees them: proven there by anybody whose trail shares a
// fingerprint with theirs, or (a game carried on from a save, confirmed) by the save. `pending`: some are still waiting.
async function provenIn(game, user, prize) {
  const P = Proof.PRIZES[prize], all = await rest(`/rest/v1/catacombs_claims?select=user_id,moment,status&game=eq.${q(game)}&prize=eq.${q(prize)}`);
  const mine = await trailOf(user, game), same = new Map([[user, true]]);
  const sameWorld = async u => { if (!same.has(u)) { const t = await trailOf(u, game); same.set(u, [...t].some(([k, h]) => mine.get(k) === h)); } return same.get(u); };
  const proven = new Set(), pending = new Set();
  for (const x of all) if (x.moment !== P.last && await sameWorld(x.user_id)) { if (x.status === 'ok') proven.add(x.moment); else if (x.status === 'waiting') pending.add(x.moment); }
  const r = await resumeOf(game);
  if (r && r.status === 'waiting') pending.add('the save it carried on from');
  if (r && r.status === 'ok' && await sameWorld(r.user_id)) for (const m of r.proven || []) proven.add(m);
  for (const m of proven) pending.delete(m);
  return { proven, pending, root: r && r.status === 'ok' ? r.root : game };
}

const waiting = await rest('/rest/v1/catacombs_claims?select=*&status=eq.waiting&order=made_at&limit=200');
console.log(`${waiting.length} waiting`);
// earlier moments first, so the last one can see them
const order = c => { const P = Proof.PRIZES[c.prize]; return P && c.moment === P.last ? 1 : 0; };
for (const c of waiting.sort((a, b) => order(a) - order(b))) {
  const P = Proof.PRIZES[c.prize], last = !!P && c.moment === P.last;
  let replayed = c.why === 'replayed';
  if (!replayed) {
    let proof; try { proof = JSON.parse(gunzipSync(Buffer.from(c.proof || '', 'base64')).toString('utf8')); } catch (e) { await settle(c, 'refused', 'the proof could not be read'); settled = true; continue; }
    const t0 = Date.now(), v = Proof.verify(C, map, { prize: c.prize, moment: c.moment, k0: c.k0, k1: c.k1, proof }, await trailOf(c.user_id, c.game, c.k0, c.k1), tagOf(c.user_id));
    console.log(`  #${c.id} ${c.prize}/${c.moment}: ${v.ok ? 'replays' : 'refused: ' + v.why} (${Date.now() - t0} ms)`);
    if (!v.ok) { await settle(c, 'refused', v.why); settled = true; continue; }
    if (!last) { await settle(c, 'ok', ''); settled = true; continue; }
    // keep the last moment waiting until the earlier ones are in, without replaying it again
    if (!DRY) await rest(`/rest/v1/catacombs_claims?id=eq.${c.id}`, { method: 'PATCH', body: { why: 'replayed', proof: null }, prefer: 'return=minimal' });
    replayed = true;
  }
  // The earlier moments: proven in this world by somebody, this account or another whose trail shares a fingerprint
  // with this one's (the same game, the same world), or before the save this game carried on from.
  const got = await provenIn(c.game, c.user_id, c.prize);
  const need = Object.keys(P.moments).filter(m => m !== P.last), missing = need.filter(m => !got.proven.has(m) && !got.pending.has(m)), pending = [...got.pending];
  if (!missing.length && !pending.length) {
    await write('/rest/v1/catacombs_prizes?on_conflict=user_id,prize,game', { user_id: c.user_id, prize: c.prize, game: got.root }, 'POST');
    await settle(c, 'ok', ''); kept++; console.log(`  #${c.id}: ${c.prize} kept`);
  } else if (!pending.length && Date.now() - Date.parse(c.made_at) > DAY) {
    await settle(c, 'refused', 'never proven: ' + missing.join(', ')); console.log(`  #${c.id}: refused, never proven: ${missing.join(', ')}`);
  } else console.log(`  #${c.id}: waiting on ${[...pending, ...missing].join(', ')}`);
}
// Saves: the world kept for checking must be the one the saver's page fingerprinted, and make the same save again.
const saves = await rest('/rest/v1/catacombs_saves?select=id,user_id,game,k,prize,keep,world,saved_at&status=eq.waiting&order=saved_at&limit=100');
for (const sv of saves) {
  let v;
  try { v = Proof.verifySave(C, map, { k: sv.k, world: unzip(sv.world), keep: JSON.parse(unzip(sv.keep)) }, await trailOf(sv.user_id, sv.game, sv.k, sv.k)); }
  catch (e) { v = { ok: false, why: 'the save could not be read' }; }
  if (!v.ok) { console.log(`  save #${sv.id}: refused: ${v.why}`); await write(`/rest/v1/catacombs_saves?id=eq.${sv.id}`, { status: 'refused', why: v.why, world: null }); settled = true; continue; }
  const got = Proof.PRIZES[sv.prize] ? await provenIn(sv.game, sv.user_id, sv.prize) : { proven: new Set(), pending: new Set() };
  if (got.pending.size && Date.now() - Date.parse(sv.saved_at) < DAY) { console.log(`  save #${sv.id}: waiting on ${[...got.pending].join(', ')}`); continue; }
  console.log(`  save #${sv.id}: ok (${[...got.proven].join(', ') || 'nothing proven yet'})`);
  await write(`/rest/v1/catacombs_saves?id=eq.${sv.id}`, { status: 'ok', why: '', world: null, proven: [...got.proven] });
  settled = true;
}
if (DRY) break; // nothing it settled was written, so another round would only say it again
}

// a trail is kept two days, longer only while a claim, a save or a carried-on game on it still waits; checked proofs
// and saves' worlds are already emptied. A save unplayed for 90 days goes, and a refused one after a week.
if (!DRY) {
  await rest(`/rest/v1/catacombs_saves?played_at=lt.${new Date(Date.now() - KEPT_DAYS * DAY).toISOString()}`, { method: 'DELETE' });
  await rest(`/rest/v1/catacombs_saves?status=eq.refused&saved_at=lt.${new Date(Date.now() - 7 * DAY).toISOString()}`, { method: 'DELETE' });
  await rest('/rest/v1/catacombs_saves?binned=eq.true', { method: 'DELETE' }); // the database keeps one a game still waits on
  const old = new Date(Date.now() - 2 * DAY).toISOString(), busy = new Set([
    ...(await rest('/rest/v1/catacombs_claims?select=game&status=eq.waiting')).map(x => x.game),
    ...(await rest('/rest/v1/catacombs_saves?select=game&status=eq.waiting')).map(x => x.game),
    ...(await rest('/rest/v1/catacombs_resumes?select=game&status=eq.waiting')).map(x => x.game)]);
  const games = await rest(`/rest/v1/catacombs_games?select=user_id,game&last_at=lt.${old}&limit=1000`);
  for (const g of games) if (!busy.has(g.game)) { await rest(`/rest/v1/catacombs_trail?user_id=eq.${q(g.user_id)}&game=eq.${q(g.game)}`, { method: 'DELETE' }); await rest(`/rest/v1/catacombs_games?user_id=eq.${q(g.user_id)}&game=eq.${q(g.game)}`, { method: 'DELETE' }); }
  console.log(`${kept} kept; ${games.length} old trails looked at`);
}
