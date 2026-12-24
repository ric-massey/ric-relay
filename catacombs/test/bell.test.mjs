/* Asking for the crown's check at once (Ric, 2026-12-23: "Fix the crown delay"; docs/ACCOUNTS.md, "The check").
 *
 * Runs account.js against a stand-in for the account service and checks: a page with a crown waiting rings the site's
 * Worker as the signed-in player, a few times and no more; a kept crown, a proof not yet sent, or nobody signed in
 * rings nothing; saving a game rings; and a bell that is down changes nothing.
 *
 *     node catacombs/test/bell.test.mjs                                                                              */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';

const ACCOUNT = readFileSync(new URL('../account.js', import.meta.url), 'utf8');
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok ' + m); };
const settle = async () => { for (let i = 0; i < 12; i++) await new Promise(f => setTimeout(f, 2)); };

function world({ signedIn = true, waiting = [], checked = [], down = false, claim = 200 } = {}) {
  const store = new Map([['catacombs:account-claims', JSON.stringify(waiting)]]), rings = [], timers = [];
  if (signedIn) store.set('sb-stand-auth-token', JSON.stringify({ access_token: 'mine', refresh_token: 'r', expires_at: Date.now() / 1000 + 3600, user: { id: 'u1' } }));
  const fetch = async (url, o = {}) => {
    if (url.includes('training-log')) { rings.push({ url, ...o }); if (down) throw new TypeError('down'); return { ok: true, status: 200 }; }
    const status = url.includes('rpc/catacombs_claim') ? claim : 200;
    const body = url.includes('/catacombs_claims') ? JSON.stringify(checked) : url.includes('rpc/catacombs_save') ? '7' : '[]';
    return { ok: status < 300, status, text: async () => body, json: async () => JSON.parse(body) };
  };
  const g = {
    CONFIG: { SUPABASE_URL: 'https://stand.supabase.co', SUPABASE_ANON_KEY: 'k' }, CatacombsProof: {}, fetch,
    localStorage: { getItem: k => store.get(k) ?? null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) },
    document: { readyState: 'complete', getElementById: () => null }, addEventListener() {}, dispatchEvent() {},
    Event: class { constructor(t) { this.type = t; } }, setInterval: () => 0, setTimeout: (f, ms) => (timers.push([f, ms]), timers.length), clearTimeout() {}, crypto: globalThis.crypto, TextEncoder,
  };
  g.self = g;
  new Function(...Object.keys(g), ACCOUNT)(...Object.values(g));
  const minute = async () => { const t = timers.filter(x => x[1] === 60000).pop(); if (t) await t[0](); await settle(); };
  return { A: g.CatacombsAccount, rings, store, minute };
}
const sent = { game: 'r-1', prize: 'crown', moment: 'out', sent: true, last: true };

{ const w = world({ waiting: [sent] }); await settle();
  ok(w.rings.length === 1, 'a page opened with a crown waiting asks for the check');
  ok(w.rings[0].url.endsWith('/catacombs/ring') && w.rings[0].method === 'POST' && w.rings[0].headers.authorization === 'Bearer mine', 'as the signed-in player');
  ok(w.rings[0].body === undefined, 'and sends nothing else');
  for (let i = 0; i < 6; i++) await w.minute();
  ok(w.rings.length === 3, 'it asks again while the crown waits, three times in all and no more'); }
{ const w = world({ waiting: [sent], checked: [{ game: 'r-1', prize: 'crown', moment: 'out', status: 'ok' }] }); await settle();
  ok(w.rings.length === 0 && !w.store.get('catacombs:account-claims'), 'a crown already kept asks for nothing'); }
{ const w = world({ waiting: [{ ...sent, sent: false, proof: 'x', k0: 0, k1: 1 }], claim: 500 }); await settle(); ok(w.rings.length === 0, 'nor does a proof the server does not have yet'); }
{ const w = world({ waiting: [{ ...sent, sent: false, proof: 'x', k0: 0, k1: 1 }] }); await settle(); ok(w.rings.length === 1, 'which asks once it has gone'); }
{ const w = world({ signedIn: false, waiting: [sent] }); await settle(); ok(w.rings.length === 0, 'signed out, nothing is asked'); }
{ const w = world({ waiting: [sent], down: true }); await settle(); await w.minute(); ok(w.rings.length === 2 && w.store.get('catacombs:account-claims').includes('r-1'), 'with the bell down the crown still waits, and it asks again'); }
{ const w = world(); await settle(); const id = await w.A.save({ name: 'a', prize: 'crown', game: 'g', k: 1, keep: {}, world: 'w' }).catch(e => e); await settle();
  ok(id === 7 && w.rings.length === 1, 'saving a game asks for its check too, and still says the save\'s id'); }
console.log(n + ' ok');
