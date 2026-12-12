/* Signing in, in the game (Ric, 2026-12-11: "There also should be a login button on the main screen ... and there needs
 * to be a login page", then "make sure they know it makes an account for Ricmassey.com"; docs/ACCOUNTS.md, "Signing in").
 *
 * Runs account.js against a stand-in for the account service and checks: signing in keeps the session where the rest of
 * the site reads it; a wrong password, an unfinished account and a taken email each say so plainly; making an account
 * sends its name and an email link back to this page; a forgotten password never says whether an email has an account;
 * coming back from an email's link signs you in (or opens a new password) and cleans the address; Settings' row opens
 * the game's own page; and the page itself names ricmassey.com wherever an account is made or used.
 *
 *     node catacombs/test/signin.test.mjs                                                                            */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { flat, pageText } from './page-source.mjs';

const at = f => new URL('../' + f, import.meta.url);
const ACCOUNT = readFileSync(at('account.js'), 'utf8'), PAGE = pageText();
const KEY = 'sb-stand-auth-token', PAGE_URL = 'https://ricmassey.com/catacombs/index.html';
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok ' + m); };

function world({ hash = '', answer = () => null } = {}) {
  const store = new Map(), events = new Map(), calls = [], heard = [];
  const localStorage = { getItem: k => store.has(k) ? store.get(k) : null, setItem: (k, v) => store.set(k, String(v)), removeItem: k => store.delete(k) };
  const reply = (d, status = 200) => ({ ok: status < 300, status, text: async () => d == null ? '' : JSON.stringify(d), json: async () => d });
  const fetch = async (url, o = {}) => {
    calls.push({ url, method: o.method || 'GET', body: o.body ? JSON.parse(o.body) : null });
    const a = answer(url, o); if (a) return reply(...a);
    if (url.includes('/auth/v1/user')) return reply({ id: 'u1', email: 'ric@example.test', user_metadata: { display_name: 'Ric' } });
    return reply(url.includes('/rest/v1/') ? [] : {});
  };
  const loc = { hash, origin: 'https://ricmassey.com', pathname: '/catacombs/index.html', search: '', href: PAGE_URL + hash };
  const history = { replaceState: (a, b, u) => { loc.hash = ''; loc.cleaned = u; } };
  const g = {
    CONFIG: { SUPABASE_URL: 'https://stand.supabase.co', SUPABASE_ANON_KEY: 'k' }, CatacombsProof: {}, fetch, localStorage,
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} }, location: loc, history,
    document: { readyState: 'complete', getElementById: () => null },
    addEventListener: (t, f) => { if (!events.has(t)) events.set(t, []); events.get(t).push(f); },
    dispatchEvent: e => { heard.push(e.type); for (const f of events.get(e.type) || []) f(e); },
    Event: class { constructor(t) { this.type = t; } }, setInterval: () => 0, setTimeout: () => 0, clearTimeout: () => {}, crypto: globalThis.crypto, TextEncoder,
  };
  g.self = g;
  new Function(...Object.keys(g), ACCOUNT)(...Object.values(g));
  return { A: g.CatacombsAccount, store, calls, heard, loc, settle: () => new Promise(f => setImmediate(f)).then(() => new Promise(f => setImmediate(f))) };
}
const session = (email = 'ric@example.test') => [{ access_token: 'a', refresh_token: 'r', expires_in: 3600, token_type: 'bearer', user: { id: 'u1', email, user_metadata: { display_name: 'Ric' } } }];
const no = (code, msg, status = 400) => [{ code, msg }, status];

{ const w = world({ answer: u => u.includes('grant_type=password') ? session() : null }); await w.settle();
  ok(!w.A.signedIn, 'signed out to start');
  await w.A.signIn('  Ric@Example.TEST ', 'secret12'); await w.settle();
  const c = w.calls.find(x => x.url.includes('grant_type=password'));
  ok(c && c.method === 'POST' && c.body.email === 'ric@example.test' && c.body.password === 'secret12', 'signing in asks the account service with the email tidied');
  ok(!c.url.includes('ric@') && !c.url.includes('secret'), 'and never puts the email or password in the address');
  const s = JSON.parse(w.store.get(KEY)); ok(s.access_token === 'a' && s.expires_at > Date.now() / 1000, "the session is kept in supabase-js's own key, so the whole site is signed in");
  ok(w.A.signedIn && w.A.name === 'Ric', 'and the page knows the name the account was made with');
  ok(w.heard.includes('catacombs:account'), 'the page hears it, to show your name on the title');
  ok(w.calls.some(x => x.url.includes('/catacombs_players')) && w.calls.some(x => x.url.includes('/catacombs_prizes')), 'your settings and prizes are read at once');
  await w.A.signOut(); ok(!w.A.signedIn && !w.store.has(KEY), 'signing out forgets the session'); }

for (const [code, msg, says] of [['invalid_credentials', 'Invalid login credentials', /don't match an account/], ['email_not_confirmed', 'Email not confirmed', /open the link in the email/]]) {
  const w = world({ answer: u => u.includes('grant_type=password') ? no(code, msg) : null });
  let err = null; try { await w.A.signIn('a@b.test', 'whatever1'); } catch (e) { err = e; }
  ok(err && says.test(err.message) && !w.A.signedIn, `"${msg}" says so plainly, and nobody is signed in`); }

{ const w = world({ answer: u => u.includes('/signup') ? [{ id: 'u2', email: 'new@example.test' }] : null });
  ok(await w.A.signUp(' Ric ', 'New@Example.test', 'secret12') === 'check', 'making an account that needs its email checked says to check it');
  const c = w.calls.find(x => x.url.includes('/signup'));
  ok(c.body.data.display_name === 'Ric' && c.body.email === 'new@example.test', 'it is made with your name, as the site\'s own page makes one');
  ok(decodeURIComponent(c.url.split('redirect_to=')[1]) === PAGE_URL, "the email's link brings you back to the game");
  ok(!w.A.signedIn, 'and nobody is signed in until it is finished'); }
{ const w = world({ answer: u => u.includes('/signup') ? session('new@example.test') : null });
  ok(await w.A.signUp('Ric', 'new@example.test', 'secret12') === 'in' && w.A.signedIn, 'an account the service signs in at once is signed in'); }
{ const w = world({ answer: u => u.includes('/signup') ? no('user_already_exists', 'User already registered', 422) : null });
  let err = null; try { await w.A.signUp('Ric', 'a@b.test', 'secret12'); } catch (e) { err = e; }
  ok(err && /already has a ricmassey\.com account/.test(err.message), 'an email with an account already says to sign in instead'); }

{ for (const status of [200, 400]) {
    const w = world({ answer: u => u.includes('/recover') ? [{}, status] : null });
    let err = null; try { await w.A.recover('Someone@Example.test'); } catch (e) { err = e; }
    const c = w.calls.find(x => x.url.includes('/recover'));
    ok(!err && c.body.email === 'someone@example.test' && decodeURIComponent(c.url.split('redirect_to=')[1]) === PAGE_URL, `a forgotten password's link is asked for and says the same either way (${status})`); } }

{ const w = world({ hash: '#access_token=fresh&refresh_token=r2&expires_in=3600&token_type=bearer&type=recovery' });
  const l = await w.A.landed(); await w.settle();
  ok(l && l.type === 'recovery', "coming back from a forgotten password's link opens a new password");
  ok(JSON.parse(w.store.get(KEY)).access_token === 'fresh' && w.A.signedIn && w.A.name === 'Ric', 'signed in, with the account read from the service');
  ok(w.loc.hash === '' && w.loc.cleaned === '/catacombs/index.html', 'and the address is cleaned of the link');
  await w.A.newPassword('newsecret1'); const c = w.calls.find(x => x.url.endsWith('/auth/v1/user') && x.method === 'PUT');
  ok(c && c.body.password === 'newsecret1', 'the new password is kept on the account'); }
{ const w = world({ hash: '#access_token=fresh&refresh_token=r2&expires_in=3600&type=signup' });
  const l = await w.A.landed(); ok(l && l.type === 'signup' && w.A.signedIn, "coming back from the email that finishes an account signs you in"); }
{ const w = world({ hash: '#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid+or+has+expired' });
  const l = await w.A.landed(); ok(l && l.type === 'error' && /run out/.test(l.why) && !w.A.signedIn, 'a link run out says so, and asks for a new one'); }
{ const w = world(); ok(await w.A.landed() === null, 'an ordinary visit is no link at all'); }

/* the page: Settings' row opens it, and it names ricmassey.com wherever an account is used or made */
ok(/dispatchEvent\(new Event\("catacombs:signin"\)\)/.test(ACCOUNT) && !/location\.href = new URL\("\.\.\/account\//.test(ACCOUNT), "Settings' Account row opens the game's own page, not the site's");
ok(/addEventListener\("catacombs:signin"/.test(PAGE), 'and the page opens for it');
const pages = PAGE.match(/const ACCT = \{[\s\S]*?\n\};/); ok(pages, 'index.html has its account pages (ACCT)');
for (const k of ['in', 'make', 'forgot', 'newpw', 'out']) ok(new RegExp('\\b' + k + ': \\{ h: [^{}]*?ricmassey\\.com').test(flat(pages[0])), `the ${k} page says it is a ricmassey.com account`);
ok(/id="tacct"/.test(PAGE) && /Your ricmassey\.com account, if you want one\. You never need it to play\./.test(PAGE), 'the title has the fourth scrap, and the page says you never need it to play');
console.log(n + ' passed');
