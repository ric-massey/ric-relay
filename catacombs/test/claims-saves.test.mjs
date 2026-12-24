// The checker and saved games (tools/check-claims.mjs, 2026-12-16), against a small stand-in for the account service:
// a save of the world that was played is kept with the prize's moments proven by then, a forged one is refused; a
// game carried on from it is confirmed by its first fingerprint; the crown carried out of that game is kept, under the
// first game's name ("crown counts if you get it after a save. still had to go through it all"), and only for somebody
// who played in that world; a game that did not begin from its save gets nothing; a save unplayed for 90 days goes.
import { createRequire } from 'node:module';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { gzipSync } from 'node:zlib';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Keep = require('../rules/keep.js'), Multi = require('../rules/multi.js'), Proof = require('../rules/proof.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const gz = t => gzipSync(Buffer.from(t)).toString('base64');

/* ---- the stand-in: PostgREST's filters as the checker uses them ---- */
const T = { catacombs_claims: [], catacombs_trail: [], catacombs_games: [], catacombs_prizes: [], catacombs_saves: [], catacombs_resumes: [] };
const KEYS = { catacombs_prizes: ['user_id', 'prize', 'game'] };
const match = (row, params) => [...params].every(([c, v]) => {
  if (['select', 'order', 'limit', 'on_conflict'].includes(c)) return true;
  const i = v.indexOf('.'), op = v.slice(0, i), want = v.slice(i + 1), have = row[c];
  const num = typeof have === 'number', a = num ? have : String(have), b = num ? Number(want) : want;
  return op === 'eq' ? String(have) === want : op === 'neq' ? String(have) !== want : op === 'gte' ? a >= b : op === 'lte' ? a <= b : op === 'lt' ? a < b : false;
});
const server = createServer((req, res) => {
  let body = ''; req.on('data', d => (body += d)); req.on('end', () => {
    const u = new URL(req.url, 'http://x'), table = u.pathname.split('/').pop(), rows = T[table], p = u.searchParams;
    if (!rows) { res.writeHead(404); return res.end('{}'); }
    const send = v => { res.writeHead(200, { 'content-type': 'application/json' }); res.end(v == null ? '' : JSON.stringify(v)); };
    if (req.method === 'GET') return send(rows.filter(r => match(r, p)));
    if (req.method === 'DELETE') { T[table] = rows.filter(r => !match(r, p)); return send(null); }
    const b = JSON.parse(body || '{}');
    if (req.method === 'PATCH') { for (const r of rows) if (match(r, p)) Object.assign(r, b); return send(null); }
    if (req.method === 'POST') { const k = KEYS[table] || []; if (!rows.some(r => k.length && k.every(c => r[c] === b[c]))) rows.push({ ...b }); return send(null); }
  });
});
await new Promise(f => server.listen(0, '127.0.0.1', f));
const URL_ = 'http://127.0.0.1:' + server.address().port;
// the checker runs as it does in the Action, as a process of its own, talking to the stand-in
const run = () => new Promise(f => { const c = spawn(process.execPath, [fileURLToPath(new URL('../tools/check-claims.mjs', import.meta.url))], { env: { ...process.env, CATACOMBS_SUPABASE_URL: URL_, CATACOMBS_SERVICE_KEY: 'test' } }); let out = ''; c.stdout.on('data', d => (out += d)); c.stderr.on('data', d => (out += d)); c.on('close', code => { if (code) console.error(out); f(out); }); });

/* ---- a game, saved ---- */
const now = Date.now(), iso = t => new Date(t).toISOString(), A = 'aaaaaaaa-0000-0000-0000-00000000000a', B = 'bbbbbbbb-0000-0000-0000-00000000000b', X = 'cccccccc-0000-0000-0000-00000000000c';
const w = C.create(map, { above: true, game: 4242 }); w.join();
for (let k = 0; k < 600; k++) { w.tick(1 / 120, w.players.map(() => ({ mx: 0, my: 0 }))); w.take(); }
const text = w.save(), keep = Keep.make(text, 7200, { host: 0, name: 'The way down', prize: 'crown' });
const P = Proof.PRIZES.crown, earlier = Object.keys(P.moments).filter(m => m !== P.last);
T.catacombs_trail.push({ user_id: A, game: 'g0-4242', k: 7200, h: Multi.hash(text) });
for (const m of earlier) T.catacombs_claims.push({ id: T.catacombs_claims.length + 1, user_id: A, game: 'g0-4242', prize: 'crown', moment: m, status: 'ok', why: '', made_at: iso(now) });
const save = (id, o) => T.catacombs_saves.push({ id, user_id: A, name: 'The way down', prize: 'crown', game: 'g0-4242', root: 'g0-4242', k: 7200, keep: gz(JSON.stringify(keep)), world: gz(text), summary: {}, proven: [], status: 'waiting', why: '', saved_at: iso(now), played_at: iso(now), ...o });
save(1);
const forged = JSON.parse(JSON.stringify(keep)); forged.world.players[0].bag.push({ what: 'crown' });
save(2, { keep: gz(JSON.stringify(forged)) });
save(3, { status: 'ok', world: null, played_at: iso(now - 100 * 86400000) });

let out = await run();
const s1 = T.catacombs_saves.find(s => s.id === 1), s2 = T.catacombs_saves.find(s => s.id === 2);
ok(s1 && s1.status === 'ok' && s1.world === null && earlier.every(m => s1.proven.includes(m)), 'a save of the world that was played is kept, with the moments proven by then');
ok(s2 && s2.status === 'refused', 'a forged save is refused');
ok(!T.catacombs_saves.some(s => s.id === 3), 'a save unplayed for 90 days is thrown away');

/* ---- carried on: A hosts it as g1, B plays in it and carries the crown out; X claims one in g2, which did not begin from the save ---- */
const h0 = Proof.start(C, map, keep);
T.catacombs_resumes.push({ game: 'g1-4242', save_id: 1, user_id: A, root: 'g0-4242', k: 7200, proven: s1.proven, status: 'waiting', at: iso(now) });
T.catacombs_resumes.push({ game: 'g2-4242', save_id: 1, user_id: X, root: 'g0-4242', k: 7200, proven: s1.proven, status: 'waiting', at: iso(now) });
T.catacombs_trail.push({ user_id: A, game: 'g1-4242', k: 7200, h: h0 }, { user_id: A, game: 'g1-4242', k: 7440, h: 99 }, { user_id: B, game: 'g1-4242', k: 7440, h: 99 });
T.catacombs_trail.push({ user_id: X, game: 'g2-4242', k: 7200, h: h0 + 1 });
const won = (id, user, game) => T.catacombs_claims.push({ id, user_id: user, game, prize: 'crown', moment: P.last, k0: 7440, k1: 9000, proof: null, status: 'waiting', why: 'replayed', made_at: iso(now) });
won(50, B, 'g1-4242'); won(51, X, 'g2-4242');
const stranger = 'dddddddd-0000-0000-0000-00000000000d';
T.catacombs_trail.push({ user_id: stranger, game: 'g1-4242', k: 7440, h: 12345 });
won(52, stranger, 'g1-4242');
out = await run();
const r1 = T.catacombs_resumes.find(r => r.game === 'g1-4242'), r2 = T.catacombs_resumes.find(r => r.game === 'g2-4242');
ok(r1.status === 'ok', 'a game that began from its save is confirmed');
ok(r2.status === 'refused', 'one that did not is refused');
ok(T.catacombs_prizes.some(p => p.user_id === B && p.prize === 'crown' && p.game === 'g0-4242'), "the crown carried out after the save is kept, under the first game's name");
ok(!T.catacombs_prizes.some(p => p.user_id === X), 'nothing for a game that did not begin from its save');
ok(!T.catacombs_prizes.some(p => p.user_id === stranger), 'nor for somebody whose world was never the save\'s');
// opened again, the same save gives B no second crown
T.catacombs_resumes.push({ game: 'g3-4242', save_id: 1, user_id: A, root: 'g0-4242', k: 7200, proven: s1.proven, status: 'waiting', at: iso(now) });
T.catacombs_trail.push({ user_id: A, game: 'g3-4242', k: 7200, h: h0 }, { user_id: A, game: 'g3-4242', k: 7440, h: 77 }, { user_id: B, game: 'g3-4242', k: 7440, h: 77 });
won(53, B, 'g3-4242');
out = await run();
ok(T.catacombs_prizes.filter(p => p.user_id === B).length === 1, 'the same save opened again gives nobody a second crown');
/* ---- opened before it was checked (Ric, 2026-12-24: "Make saves instant"): save 5 waits, B carries the crown out of a game
   made from it, and one run settles the save, then the game, then the crown. A forged save opened early gives nothing ---- */
T.catacombs_prizes = [];
save(5); save(6, { keep: gz(JSON.stringify(forged)), binned: true }); save(7, { status: 'ok', world: null, binned: true });
for (const [game, id, n] of [['g5-4242', 5, 55], ['g6-4242', 6, 66]]) {
  T.catacombs_resumes.push({ game, save_id: id, user_id: A, root: 'g0-4242', k: 7200, proven: [], status: 'waiting', at: iso(now) });
  T.catacombs_trail.push({ user_id: A, game, k: 7200, h: h0 }, { user_id: A, game, k: 7440, h: n }, { user_id: B, game, k: 7440, h: n });
}
won(56, B, 'g6-4242'); out = await run();
ok(T.catacombs_resumes.find(r => r.game === 'g6-4242').status === 'refused' && !T.catacombs_prizes.length, 'a forged save opened before its check gives no crown');
const r5 = T.catacombs_resumes.find(r => r.game === 'g5-4242');
ok(r5.status === 'ok' && earlier.every(m => r5.proven.includes(m)), "a game opened before its save was checked is confirmed in the same run, with the save's moments");
won(55, B, 'g5-4242'); out = await run();
ok(T.catacombs_prizes.some(p => p.user_id === B && p.game === 'g0-4242'), 'and the crown out of it is kept');
ok(!T.catacombs_saves.some(s => s.binned), 'a save thrown away meanwhile goes once nothing waits on it');
/* ---- the page's own fingerprint of a save it opens, in a world already walked about in, is the one the checker works out.
   Ric's first two carried-on games were refused, 2026-12-24: it was taken after he was dressed and the world had run on ---- */
{ const { readFileSync } = await import('node:fs'), src = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');
  const used = C.create(map, { above: true, game: 987654 }); used.scale = map.scale; const DO = Multi.actions(used);
  used.join(); used.goDown(used.me, used.entrances[0].id); for (let k = 0; k < 900; k++) { used.tick(1 / 120, used.players.map(() => ({ mx: 1, my: .3 }))); used.take(); }
  const opens = new Function('Acc', 'Keep', 'Catacombs', 'M', 'world', 'papers', 'self', src('page/servers.js').match(/^async function openSaved\([\s\S]*?^}/m)[0] + '\nreturn openSaved;')(
    () => ({ openSave: async () => ({ keep: JSON.parse(JSON.stringify(keep)) }) }), Keep, C, map, used, { open() {} }, { CatacombsMulti: Multi });
  const from = await opens({ id: 1 });
  ok(from.h === h0 && from.k === keep.k, 'the page fingerprints an opened save as the checker does');
  DO.rename(used.me, 'Somebody else'); used.tick(1 / 120, used.players.map(() => ({ mx: 0, my: 0 })));
  ok(Multi.hash(used.save()) !== h0, 'which it no longer would once he is named and the world has moved');
  ok(/acct\.mark\(from\.k, from\.h\)/.test(src('rules/multi.js')), 'and that is the one it sends'); }
if (bad) console.error(out);
server.close();
if (bad) { console.error(bad + ' failed'); process.exit(1); }
console.log('catacombs claims and saves: all ok');
