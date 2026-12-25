// Old paper (draw/aged.js): clean going in, fully dirty at three hours down (Ric, 2026-12-05), every mark where the
// paper and the game put it whatever the time, more dirt only ever adding marks, and the page dressing every paper.
// No browser: a stand-in canvas that records where things are drawn.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { flat, pageScript, pageText } from './page-source.mjs';
const require = createRequire(import.meta.url);
require('../draw/aged.js'); const A = globalThis.CatacombsAged;
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// a canvas that records the geometry it is asked to draw (colours and alphas are left out: they are what dirt changes)
const GEOM = new Set(['fillRect', 'ellipse', 'arc', 'translate', 'quadraticCurveTo', 'drawImage', 'rect']);
let log = null;
function canvas(w, h) {
  const g = new Proxy({ canvas: null }, { get(o, k) {
    if (k in o) return o[k];
    if (k === 'createImageData') return (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
    if (k === 'createLinearGradient' || k === 'createRadialGradient') return () => ({ addColorStop() {} });
    if (k === 'createPattern') return () => ({});
    return (...a) => { if (log && GEOM.has(k)) log.push(k + ':' + a.filter(v => typeof v === 'number').map(v => v.toFixed(3)).join(',')); };
  }, set(o, k, v) { o[k] = v; return true; } });
  const c = { width: w, height: h, getContext: () => g, toDataURL: () => 'data:,' }; return c;
}
A.canvas = canvas;

// 1. the clock: nothing going in, half at an hour and a half, all of it at three hours and after; nothing on the surface
const W = { time: 20000 }, P = t => ({ inAt: W.time - t, out: false });
assert.equal(A.HOURS, 3, 'fully dirty at three hours (Ric)');
assert.equal(A.dirtOf(W, P(0)), 0, 'clean going in');
assert.equal(A.dirtOf(W, P(5400)), .5, 'half at an hour and a half');
assert.equal(A.dirtOf(W, P(10800)), 1, 'fully dirty at three hours');
assert.equal(A.dirtOf(W, P(30000)), 1, 'and no dirtier after');
assert.equal(A.dirtOf(W, { ...P(9000), out: true }), 0, 'clean on the surface');
assert.equal(A.dirtOf(W, { out: false }), 0, 'a player not yet in is clean');
assert.equal(A.step(.5001), .5, 'drawn again only every five minutes');
assert.equal(A.STEPS, 36);

// 2. where everything is depends on the paper and the game, never the time
const strip = P => JSON.stringify(P, (k, v) => k === 'S' || k === 'K' ? undefined : v);
for (const kind of Object.keys(A.KINDS)) assert.equal(strip(A.plan(kind, 500, 640, 1234)), strip(A.plan(kind, 500, 640, 1234)), kind + ': the same plan every time');
assert.notEqual(strip(A.plan('letter', 500, 640, 1)), strip(A.plan('letter', 500, 640, 2)), 'two copies wear differently');

// 3. more dirt only adds marks: everything drawn at a little dirt is drawn, in the same place, at more
const drawn = (kind, d) => { log = []; A.paint(A.plan(kind, 420, 560, 99), d, 1); const r = log; log = null; return r; };
const count = l => l.reduce((m, k) => m.set(k, (m.get(k) || 0) + 1), new Map());
for (const kind of Object.keys(A.KINDS)) {
  let before = count(drawn(kind, 0));
  for (const d of [.25, .5, .75, 1]) { const now = count(drawn(kind, d));
    for (const [k, n] of before) assert.ok((now.get(k) || 0) >= n, `${kind}: a mark drawn at less dirt is still there, unmoved, at ${d} (${k})`);
    assert.ok([...now.values()].reduce((a, b) => a + b) >= [...before.values()].reduce((a, b) => a + b), kind + ': dirt never takes marks away');
    before = now; }
  assert.ok(drawn(kind, 1).length > drawn(kind, 0).length, kind + ': three hours down is dirtier than going in');
}
// the nicks the catacombs put in the edge come with the dirt, and the outline is otherwise the plan's
{ const pl = A.plan('letter', 420, 560, 99); assert.deepEqual(A.outline(pl, 0).map(p => p.slice(0, 2)), pl.pts.map(p => p.slice(0, 2)), 'no nicks going in');
  assert.ok(A.outline(pl, 1).some((p, i) => p[0] !== pl.pts[i][0] || p[1] !== pl.pts[i][1]), 'nicked at three hours'); }
// a torn corner is torn: no point of the outline outside the tear
for (const kind of ['scrap', 'slip']) { const pl = A.plan(kind, 420, 200, 7), lo = Math.min(...pl.pts.filter(p => p[2] && p[4] === 1).map(p => p[1]));
  assert.ok(pl.pts.every(p => p[1] >= lo - 1e-9), kind + ': nothing sticks up past the torn top'); }

// 4. the page: every paper marked with its kind, the file loaded, every paper dressed, the light masked to its outline
const html = flat(pageText()), crown = flat(read('draw/crown.js'));
assert.ok(html.indexOf('<script src="draw/aged.js">') > 0 && html.indexOf('<script src="draw/aged.js">') < html.indexOf('<script src="draw/crown.js">'), 'aged.js loads before the screens that use it');
for (const k of ['letter', 'conf', 'note', 'scrap', 'slip']) assert.ok(crown.includes(`data-paper="${k}"`), 'the ' + k + ' is marked as its kind of paper');
assert.ok(crown.includes('data-fresh="1"'), "Garnier's last letter is fresh: it came after you came up");
assert.ok(/Ag\.sheet\("gmap"/.test(crown), "the gravediggers' map and its pieces are on old paper");
for (const s of ['Aged.dress(el, el.dataset.paper', 'Aged.backdrop(cv, "book"', 'papers.age()', 'ageSoon(); every();']) assert.ok(html.includes(s), 'the page dresses: ' + s);
// the notebook opened flat (draw/notebook.js, 2026-12-09) dresses its own pages and every paper taped in them
const nbjs = flat(readFileSync(new URL('../draw/notebook.js', import.meta.url), 'utf8'));
for (const s of ['Aged.dress(el, "book"', 'Aged.dress(t, t.dataset.paper']) assert.ok(nbjs.includes(s), 'the notebook dresses: ' + s);
for (const k of ['letterTop', 'letterFoot', 'orderTop', 'orderFoot']) assert.ok(A.KINDS[k] && A.KINDS[k].torn, 'the letter (and the work order) torn in two is a kind of its own: ' + k);
assert.ok(html.includes('.cr-paper.aged::after { -webkit-mask: var(--shape)'), "the light's dark is masked to the paper's own outline");
{ const groups = nbjs.slice(nbjs.indexOf('const GROUPS'), nbjs.indexOf('const N ='));
  for (const k of ['letter', 'confession', 'note', 'scrap', 'slip', 'gmap', 'piece', 'page']) assert.ok(groups.includes(`"${k}"`), 'a tab for every tucked paper: ' + k); }
assert.ok(!/\bfilter\s*=/.test(read('draw/aged.js')), 'no canvas filter (iPhone Safari ignores it)');
console.log('aged paper: clean going in, fully dirty at three hours, marks only added, every paper dressed');
