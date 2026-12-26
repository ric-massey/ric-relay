/* The lobby's lists stay put (Ric, 2026-12-24: saves "look like they are going away and coming back every few sec").
 * The list is heard every three seconds, and a scrap taken out and put back plays its drop again, so page/servers.js's
 * `settle` (read out of the page, not copied) may only touch what changed. Checks that, and that both lists use it.
 *
 *     node catacombs/test/lobby.test.mjs                                                                             */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
const SRC = readFileSync(new URL('../page/servers.js', import.meta.url), 'utf8');
const settle = new Function(SRC.match(/^function settle\([\s\S]*?^}/m)[0] + '\nreturn settle;')();
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok ' + m); };

const moved = [], L = { children: [], insertBefore(k, at) { moved.push(k.id); const c = L.children, i = c.indexOf(k); if (i >= 0) c.splice(i, 1); c.splice(at ? c.indexOf(at) : c.length, 0, k); } };
const el = id => ({ id, remove() { L.children.splice(L.children.indexOf(this), 1); } });
const [a, b, c, d] = ['a', 'b', 'c', 'd'].map(el), shows = () => L.children.map(x => x.id).join('');
const to = (...k) => { moved.length = 0; settle(L, k); return shows() + ':' + moved.join(''); };
ok(to(a, b, c) === 'abc:abc', 'a new list is put in, in order');
ok(to(a, b, c) === 'abc:', 'the same list again touches nothing');
ok(to(a, c) === 'ac:', 'one gone leaves the rest where they are');
ok(to(a, d, c) === 'adc:d', 'one new is the only one put in');
ok(to(c, a, d) === 'cad:c', 'one moved up is the only one moved');
ok(to() === ':', 'and an empty list empties it');
const body = name => SRC.match(new RegExp('^function ' + name + '\\([\\s\\S]*?^}', 'm'))[0];
ok(['paintList', 'paintSaves'].every(f => /settle\(/.test(body(f)) && !/replaceChildren/.test(body(f))), 'both lists are drawn with it');
const reword = new Function(SRC.match(/^function reword\([\s\S]*?^}/m)[0] + '\nreturn reword;')();
let writes = 0; const word = { set textContent(t) { writes++; } };
for (const t of ['1 minute ago', '1 minute ago', '1 minute ago', '2 minutes ago']) reword(word, t);
ok(writes === 2, 'words are written when they change, and not again the same');
ok(!/\.(textContent|innerHTML) = /.test(body('paintSaves')) && !/\.innerHTML = /.test(body('paintList')), 'and the lobby writes its words that way');
/* no prize asks for a password (Ric, 2026-12-25: "open it to everyone"); the lock itself still works for the next one held back,
 * tried here with one put on the cap: asked making a server after it or joining one, remembered once right */
{ const cut = SRC.slice(SRC.indexOf('const LOCKS ='), SRC.indexOf('const prizeOf =')), held = cut.replace('const LOCKS = {};', 'const LOCKS = { mechanic: "test" };'), kept = new Map(), els = { mkey: { value: '', select() {}, focus() {} }, mkeyl: {} }, said = [];
  const make = (code, view, chase, picked) => new Function('localStorage', '$', 'note', 'mview', 'chase', 'picked', code + '\nreturn { opened, paintKey };')({ getItem: k => kept.get(k) ?? null, setItem: (k, v) => kept.set(k, v) }, id => els[id], m => said.push(m), view, chase, picked);
  const both = (code, id) => [make(code, 'new', id, null), make(code, 'join', 'crown', { prize: id })];
  ok(['crown', 'mechanic'].every(id => both(cut, id).every(m => (m.paintKey(), els.mkeyl.hidden && m.opened()))) && !said.length, 'neither prize asks for a password, making a server or joining one');
  ok(held !== cut && both(held, 'mechanic').every(m => (m.paintKey(), !els.mkeyl.hidden && !m.opened())), 'a prize held back does');
  els.mkey.value = 'wrong'; ok(!make(held, 'new', 'mechanic', null).opened() && !kept.size, 'a wrong one is refused');
  els.mkey.value = 'test'; ok(make(held, 'new', 'mechanic', null).opened() && make(held, 'join', 'crown', { prize: 'mechanic' }).opened(), 'the right one opens it, and this browser remembers'); }
console.log(n + ' ok');
