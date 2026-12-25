/* The King's Crown on the account, worn (Ric, 2026-12-11: "build it"; docs/ACCOUNTS.md, "Worn").
 *
 * Runs account.js against a stand-in for the account service, and index.html's own `keptPrize`/`wornReward` lines
 * (read out of the page, not copied), and checks that only an account's crown is worn (Ric, 2026-12-11: "Yes only an
 * account"): signed out, none, whatever this browser says; signed in, a crown the account has kept is worn
 * (shimmering if this browser saw it earned without dying), and without one none is; and the page hears when the
 * account's crowns change.
 *
 *     node catacombs/test/wear.test.mjs                                                                              */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { pageText } from './page-source.mjs';

const at = f => new URL('../' + f, import.meta.url);
const ACCOUNT = readFileSync(at('account.js'), 'utf8'), PAGE = pageText();
const line = name => { const m = PAGE.match(new RegExp('^const ' + name + ' = [\\s\\S]*?;$(?=\\n[^\\s})\\]])', 'm'));   /* a whole statement, to the ; the next one follows */ assert.ok(m, 'the page still has ' + name); return m[0]; };
const RULE = ['keptPrize', 'REWARDS', 'owns', 'wearing', 'wornReward'].map(line).join('\n') + '\nreturn wornReward;';

function world({ signedIn, rows = [], kept = null }) {
  const store = new Map(), events = new Map(), calls = [];
  if (kept != null) store.set('catacombs:crown', String(kept));
  if (signedIn) store.set('sb-stand-auth-token', JSON.stringify({ access_token: 'a', refresh_token: 'r', expires_at: Date.now() / 1000 + 3600, user: { id: 'u1', email: 'ric@example.test' } }));
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const fetch = async (url, o = {}) => {
    calls.push(url);
    const body = url.includes('/catacombs_prizes') ? JSON.stringify(rows) : url.includes('/catacombs_claims') ? '[]' : url.includes('/catacombs_players') ? '[]' : '';
    return { ok: true, status: 200, text: async () => body, json: async () => JSON.parse(body || 'null') };
  };
  const g = {
    CONFIG: { SUPABASE_URL: 'https://stand.supabase.co', SUPABASE_ANON_KEY: 'k' }, CatacombsProof: {}, fetch, localStorage,
    document: { readyState: 'complete', getElementById: () => null },
    addEventListener: (n, f) => { if (!events.has(n)) events.set(n, []); events.get(n).push(f); },
    dispatchEvent: e => { for (const f of events.get(e.type) || []) f(e); },
    Event: class { constructor(t) { this.type = t; } }, setInterval: () => 0, setTimeout: (f) => 0, clearTimeout: () => {}, crypto: globalThis.crypto, TextEncoder,
  };
  g.self = g;
  new Function(...Object.keys(g), ACCOUNT)(...Object.values(g));
  const worn = new Function('self', 'localStorage', RULE)(g, localStorage);
  const heard = []; g.addEventListener('catacombs:prizes', () => heard.push(worn()));
  return { A: g.CatacombsAccount, ls: localStorage, worn, heard, calls, settle: () => new Promise(f => setImmediate(f)).then(() => new Promise(f => setImmediate(f))) };
}

const crown = [{ prize: 'crown', game: 'given-by-ric', won_at: '2026-12-11T15:20:00Z' }];
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok ' + m); };

{ const w = world({ signedIn: false, kept: 2 }); await w.settle();
  ok(w.worn() === 0, "signed out, a crown this browser kept is not worn: only an account's is");
  ok(!w.calls.some(u => u.includes('catacombs_prizes')), 'signed out, nothing asks the account service for prizes'); }
{ const w = world({ signedIn: false }); await w.settle(); ok(w.worn() === 0, 'signed out with nothing kept, no crown'); }
{ const w = world({ signedIn: true, rows: crown }); ok(w.worn() === 0, 'signed in, nothing is worn before the account has answered'); await w.settle();
  ok(w.A.crown === true, "the account's crown is read once signed in");
  ok(w.worn() === 1, 'signed in with a crown on the account, it is worn, on a browser that never earned one');
  ok(w.heard.length === 1 && w.heard[0] === 1, 'the page hears the crown arrive, to put it on in the server (`catacombs:prizes`)'); }
{ const w = world({ signedIn: true, rows: crown, kept: 2 }); await w.settle(); ok(w.worn() === 2, 'a crown on the account shimmers where this browser saw it earned without dying'); }
{ const w = world({ signedIn: true, rows: [], kept: 2 }); await w.settle();
  ok(w.worn() === 0, "signed in, a crown only this browser says it has is not worn: the account decides");
  const bare = new Function('self', 'localStorage', RULE)({}, { getItem: () => '2' });
  ok(bare() === 0, 'with no account service on the page at all, no crown');
  ok(w.heard.length === 0, 'and nothing is heard when the account has none'); }
{ const w = world({ signedIn: true, rows: [{ prize: 'grail', game: 'x', won_at: '2026-12-11T00:00:00Z' }] }); await w.settle();
  ok(w.worn() === 0, 'another prize is not a crown'); }
{ const w = world({ signedIn: true, rows: crown, kept: 2 }); await w.settle();
  w.ls.setItem('catacombs:reward', 'none'); ok(w.worn() === 0, 'a crown on the account is not worn once you choose none (the Reward row, `catacombs:reward`)');
  w.ls.setItem('catacombs:reward', 'crown'); ok(w.worn() === 2, 'and is worn again when you choose it');
  w.ls.setItem('catacombs:reward', 'grail'); ok(w.worn() === 2, 'choosing a reward the account has not got wears the one it has'); }
{ // the mechanic's cap: blue and black (3), or blue and gold where this browser saw it earned without dying (4)
  const cap = { prize: 'mechanic', game: 'x', won_at: '2026-12-24T00:00:00Z' };
  const w = world({ signedIn: true, rows: [cap] }); await w.settle(); ok(w.worn() === 3, "the mechanic's cap on the account is worn");
  w.ls.setItem('catacombs:mechanic', '2'); ok(w.worn() === 4, 'and is gold for a job he never died on');
  w.ls.setItem('catacombs:crown', '2'); w.ls.setItem('catacombs:reward', 'crown'); ok(w.worn() === 4, 'a crown the account has not got is not worn over it');
  const b = world({ signedIn: true, rows: [...crown, cap] }); await b.settle(); b.ls.setItem('catacombs:reward', 'mechanic'); ok(b.worn() === 3, 'with both, the one you choose'); b.ls.setItem('catacombs:reward', 'crown'); ok(b.worn() === 1, 'either way'); }
ok(/"catacombs:reward"/.test(ACCOUNT.match(/const KEEP = \[[^\]]*\]/)[0]), 'whether you wear it follows the account, with your other settings');
ok(!/catacombs_prizes[^\n]*method:\s*"(POST|PATCH|PUT|DELETE)"/.test(ACCOUNT), 'the page still only ever reads catacombs_prizes (no browser writes a prize)');
console.log(n + ' passed');
