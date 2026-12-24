/* POST /catacombs/ring, through the Worker's own front door: who may start the prize check, and what is sent. */
import test from 'node:test';
import assert from 'node:assert/strict';
import worker from './worker.mjs';

const jwt = sub => 'x.' + Buffer.from(JSON.stringify({ sub })).toString('base64url') + '.y';
function rig({ claims = [], saves = [], auth = 200, gh = 204 } = {}) {
  const calls = [];
  const env = {
    LOG: { idFromName: () => 't', get: () => ({ fetch: () => { throw new Error('the training log was asked'); } }) },
    GH_TOKEN: 'gh-secret', SITE_SUPABASE_URL: 'https://stand.supabase.co', SITE_SUPABASE_KEY: 'pub',
    FETCH: async (url, init = {}) => {
      calls.push({ url, init });
      if (url.startsWith('https://api.github.com/')) return new Response(gh === 204 ? null : '{"message":"about the token"}', { status: gh });
      if (auth !== 200) return new Response('{}', { status: auth });
      return Response.json(url.includes('catacombs_claims') ? claims : saves);
    }
  };
  const ring = async (token, method = 'POST', path = 'ring') => {
    const r = await worker.fetch(new Request('https://x/catacombs/' + path, { method, headers: { origin: 'https://ricmassey.com', ...(token ? { authorization: 'Bearer ' + token } : {}) } }), env, null);
    return { status: r.status, headers: r.headers, body: r.status === 204 ? null : await r.json() };
  };
  return { env, ring, calls, rings: () => calls.filter(c => c.url.includes('api.github.com')) };
}

test('a player with a crown waiting starts the check, with the Worker\'s token and not their own', async () => {
  const g = rig({ claims: [{ id: 1 }] }), r = await g.ring(jwt('a'));
  assert.deepEqual([r.status, r.body.rang], [200, true]);
  assert.equal(r.headers.get('access-control-allow-origin'), 'https://ricmassey.com');
  const [c] = g.rings();
  assert.equal(c.url, 'https://api.github.com/repos/ric-massey/ric-relay/dispatches');
  assert.equal(c.init.headers.authorization, 'Bearer gh-secret');
  assert.deepEqual(JSON.parse(c.init.body), { event_type: 'catacombs-claims' });
  assert.equal(g.calls[0].init.headers.authorization, 'Bearer ' + jwt('a'), 'the accounts are asked as the player');
});
test('a waiting save starts it too', async () => assert.equal((await rig({ saves: [{ id: 2 }] }).ring(jwt('b'))).body.rang, true));
test('nobody else starts it: signed out, a bad session, nothing waiting', async () => {
  let g = rig({ claims: [{ id: 1 }] }); assert.equal((await g.ring()).status, 401); assert.equal(g.calls.length, 0);
  g = rig({ auth: 401 }); assert.equal((await g.ring(jwt('c'))).status, 401); assert.equal(g.rings().length, 0);
  g = rig(); assert.equal((await g.ring(jwt('d'))).body.rang, false); assert.equal(g.rings().length, 0);
});
test('a second ring straight away is held back, and another player\'s is not', async () => {
  const g = rig({ claims: [{ id: 1 }] });
  assert.equal((await g.ring(jwt('e'))).body.rang, true);
  assert.equal((await g.ring(jwt('e'))).body.rang, false);
  assert.equal((await g.ring(jwt('f'))).body.rang, true);
  assert.equal(g.rings().length, 2);
});
test('a ring GitHub refused can be tried again, and says nothing about the token', async () => {
  const g = rig({ claims: [{ id: 1 }], gh: 403 });
  for (let i = 0; i < 2; i++) { const r = await g.ring(jwt('g')); assert.equal(r.status, 502); assert(!/token|secret/.test(JSON.stringify(r.body))); }
  assert.equal(g.rings().length, 2);
});
test('no GitHub token, other methods and other paths', async () => {
  const g = rig({ claims: [{ id: 1 }] });
  assert.equal((await g.ring(null, 'OPTIONS')).status, 204);
  assert.equal((await g.ring(jwt('h'), 'GET')).status, 405);
  assert.equal((await g.ring(jwt('h'), 'POST', 'prizes')).status, 404);
  g.env.GH_TOKEN = ''; assert.equal((await g.ring(jwt('h'))).status, 503); assert.equal(g.calls.length, 0);
});
