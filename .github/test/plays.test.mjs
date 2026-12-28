/* Counting what happens inside the games (Ric, 2026-12-28): assets/plays.js on a clock of the test's own, every
   game page loading it, and Catacombs' counter watching a real world. The Worker's half is worker/plays.test.mjs. */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { cleanFacts, GAMES } from '../../worker/plays.mjs';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const require = createRequire(import.meta.url);
const ID = 'browser-0001', SID = 'session-0001';

/* a browser with only what plays.js touches; `pass` moves its clock and rings its timers */
function browser({ webdriver = false, protocol = 'https:', framed = false, ignore = false } = {}) {
  let now = 1e12; const timers = [], on = {}, sent = [];
  const ls = { 'visit:id': ID, 'visit:session': JSON.stringify({ id: SID, at: now }) };
  if (ignore) ls['visit:ignore'] = '1';
  const listen = (t, f) => (on[t] ||= []).push(f);
  const w = {
    location: { protocol, hostname: 'ricmassey.com', origin: 'https://ricmassey.com' }, crypto: globalThis.crypto,
    navigator: { webdriver, sendBeacon: (u, b) => { sent.push(JSON.parse(b)); w.url = u; return true; } },
    localStorage: { getItem: k => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = v; } },
    document: { visibilityState: 'visible', addEventListener: listen }, addEventListener: listen,
    setInterval: (f, ms) => { timers.push({ f, ms, at: now + ms }); }, Date: { now: () => now }, JSON, Math
  };
  w.window = w.self = w; w.top = framed ? {} : w;
  vm.createContext(w); vm.runInContext(read('assets/plays.js'), w);
  const fire = (t, e = {}) => (on[t] || []).forEach(f => f(e));
  return { w, sent, fire, ls, pass(s, busy = false) {
    for (let i = 0; i < s; i++) { now += 1000; if (busy) fire('keydown'); for (const t of timers) if (now >= t.at) { t.at += t.ms; t.f(); } }
  }, hide() { w.document.visibilityState = 'hidden'; fire('visibilitychange'); }, show() { w.document.visibilityState = 'visible'; fire('visibilitychange'); } };
}
const tests = [];
const test = (n, f) => tests.push([n, f]);

test('a short round is one beacon, and says only what it should', () => {
  const b = browser(), P = b.w.PLAYS;
  P.begin('snake', { mode: 'classic' }); b.pass(9, true); P.end('done', { score: 40, pb: undefined });
  assert.equal(b.sent.length, 1);
  const { i, ...rest } = b.sent[0];
  assert.match(i, /^[a-z0-9-]{8,40}$/);
  assert.deepEqual(rest, { v: ID, s: SID, g: 'snake', m: 'classic', r: 0, n: 1, a: 9, w: 9, o: 'done', d: { score: 40 } });
  assert.match(b.w.url, /\/play$/);
  P.end('lost'); P.note({ score: 1 }); assert.equal(b.sent.length, 1, 'over is over');
});
test('a few beacons, not a stream: fifteen seconds in, then every five minutes', () => {
  const b = browser(); b.w.PLAYS.begin('people'); b.pass(20 * 60, true);
  assert.ok(b.sent.length >= 4 && b.sent.length <= 5, String(b.sent.length));
  assert.equal(b.sent[0].w <= 17, true);
});
test('active time stops a minute after the last hand on it, and while the page is away', () => {
  const b = browser(), P = b.w.PLAYS;
  P.begin('chess'); b.pass(30, true); b.pass(600); b.fire('pointerdown'); b.pass(10, true);
  b.hide(); b.pass(300); b.show(); b.pass(5, true); P.end('won');
  const last = b.sent.at(-1);
  assert.equal(last.a, 30 + 60 + 10 + 5); assert.equal(last.w, 945);
});
test('a round put away and never ended says so; a game tidying up as the page closes has not been given up', () => {
  const b = browser(), P = b.w.PLAYS;
  P.begin('offramp'); b.pass(5, true); b.fire('pagehide'); P.end('quit', { km: 2 });
  assert.equal(b.sent.at(-1).o, ''); assert.equal(b.sent.at(-1).d.km, 2);
  b.fire('pageshow', { persisted: true }); P.begin('offramp'); P.end('quit'); assert.equal(b.sent.at(-1).o, 'quit');
});
test('a round begun over another gives the first one up', () => {
  const b = browser(), P = b.w.PLAYS; P.begin('tetris'); P.begin('tetris'); P.end('done');
  assert.deepEqual(b.sent.map(x => x.o), ['quit', 'done']); assert.notEqual(b.sent[0].i, b.sent[1].i);
});
test('nothing is counted for automation, a file, a frame, or a device told to be ignored', () => {
  for (const o of [{ webdriver: true }, { protocol: 'file:' }, { framed: true }, { ignore: true }]) {
    const b = browser(o), P = b.w.PLAYS; P.begin('snake'); P.add('x'); P.note({ a: 1 }); b.pass(400, true); P.end('done'); b.fire('pagehide');
    assert.equal(b.sent.length, 0, JSON.stringify(o));
  }
});
test('every game counted loads the recorder, and the games it names are the ones the Worker takes', () => {
  const PAGES = { tiles: 'black-tiles', people: 'people-sandbox', physics: 'physics-sandbox' };
  for (const g of Object.keys(GAMES)) assert.match(read(`${PAGES[g] || g}/index.html`), /<script src="\.\.\/assets\/plays\.js"/, g);
  for (const g of ['catacombs', 'kondrite']) assert.match(read(g + '/index.html'), /<script src="plays\.js" defer>/, g);
});

/* ── Catacombs, on a real world ── */
function down({ join = 0, tutorial = null } = {}) {
  const map = require(path.join(ROOT, 'catacombs/map/map-data.js')), C = require(path.join(ROOT, 'catacombs/rules/core.js'));
  const w = C.create(map, { above: true, game: 4242 }); for (let i = 0; i < join; i++) w.join();   // the world starts with one
  w.me = w.players[0];
  const said = { begun: null, facts: {}, over: null }, timers = [];
  const PLAYS = { on: () => !!said.begun && !said.over, begin: (g, o) => { said.begun = [g, o]; said.facts = {}; said.over = null; }, note: f => Object.assign(said.facts, f),
    add: k => { said.facts[k] = (said.facts[k] || 0) + 1; }, end: (how, f) => { Object.assign(said.facts, f); said.over = how; } };
  const box = { PLAYS, CATACOMBS: { world: w, state: 'play', net: null, tutorial }, setInterval: f => timers.push(f), Date, Math, Object, String };
  box.self = box; vm.createContext(box); vm.runInContext(read('catacombs/plays.js'), box);
  const run = s => { for (let i = 0; i < s; i++) { for (let k = 0; k < 120; k++) { w.tick(1 / 120, w.players.map(() => ({ mx: 0, my: 0, look: 0, pace: 'walk' }))); w.take(); } timers.forEach(f => f()); } };
  return { w, said, run, look: () => timers.forEach(f => f()), box };
}
test('catacombs: nothing before he goes down or while the world stands still; then floor, party and time', () => {
  const g = down({ join: 1 }), p = g.w.me;
  if (p.out) { g.run(2); assert.equal(g.said.begun, null, 'still above ground'); }
  g.w.goDown(p, g.w.entrances[0].id); g.look(); g.look(); assert.equal(g.said.begun, null, 'the world is standing still');
  g.run(3); assert.equal(g.said.begun[0], 'catacombs'); assert.equal(g.said.begun[1].mode, 'alone'); assert.equal(g.said.begun[1].resumed, false);
  g.run(4);
  assert.equal(g.said.facts.floor, 1); assert.equal(g.said.facts.party, 2); assert.ok(g.said.facts.under >= 3);
  assert.deepEqual(cleanFacts('catacombs', g.said.facts), { ...g.said.facts, under: Math.round(g.said.facts.under) }, 'every fact is one the Worker keeps');
});
test('catacombs: a death says what did it and where, and the next trip is a new round', () => {
  const g = down(), p = g.w.me; g.w.goDown(p, g.w.entrances[0].id); g.run(3);
  g.box.CatacombsPlays.hear({ type: 'killed', by: 'player:3' });
  assert.equal(g.said.over, 'died');
  const f = cleanFacts('catacombs', g.said.facts);
  assert.equal(f.cause, 'player'); assert.equal(f.died, 1); assert.ok(f.place);
});
test('catacombs: climbing out is getting out, with no prize', () => {
  const g = down(), p = g.w.me; g.w.goDown(p, g.w.entrances[0].id); g.run(3);
  p.out = true; g.box.CatacombsPlays.hear({ type: 'out', how: 'left' });
  assert.equal(g.said.over, 'surfaced'); assert.equal(g.said.facts.prize, 'none');
});
test('catacombs: watching a world changes nothing in it', () => {
  const src = read('catacombs/plays.js');
  assert.ok(!/\b(?:w|p|st)\.[\w.]+\s*(?:=[^=]|\+=|\+\+)/.test(src.replace(/\/\*[\s\S]*?\*\//g, '')), 'plays.js writes to the world');
});

let failed = 0;
for (const [n, f] of tests) { try { f(); console.log('ok ' + n); } catch (e) { failed++; console.log('not ok ' + n + '\n' + e.stack); } }
console.log(`${tests.length - failed} passed`); process.exit(failed ? 1 : 0);
