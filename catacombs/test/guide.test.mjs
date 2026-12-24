// The Cata Guide's monsters (draw/guide.js, Ric 2026-12-09: "only the ones that are active"): every line of GUIDE in
// rules/mobs.js has a page, a monster switched off (`off: true`) has none, and a number named `off` (the buried man's
// 2.5 m) does not switch anybody off. Each page with a line has a photograph to show; the two with none (the Mare, the
// Borrowed) stay Unknown. No browser: the book itself is checked in docs/mockups/catacombs/guide.html.
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { GUIDE, MOBS } = require('../rules/mobs.js');
require('../draw/guide.js'); const B = globalThis.CatacombsGuide;

const keys = B.CAST.map(c => c.k);
assert.equal(new Set(keys).size, keys.length, 'no monster twice');
for (const k in GUIDE) assert.ok(keys.includes(k), `GUIDE has ${k} and the book has no page for it`);
for (const c of B.CAST) {
  assert.ok(c.k in GUIDE, `the book has ${c.k}, which GUIDE does not`);
  assert.ok(B.SECTIONS.some(s => s.k === c.s), `${c.k} is in no section`);
  assert.ok(Number.isInteger(c.no) && c.no > 0, `${c.k} has the cast's number`);
  assert.ok(c.mob ? c.mob in MOBS : true, `${c.k}'s switch is in MOBS`);
}

const shown = B.listed(GUIDE, MOBS).map(c => c.k);
for (const c of B.CAST) {
  const off = (MOBS[c.mob || c.k] || {}).off === true;
  assert.equal(shown.includes(c.k), !off, `${c.k} ${off ? 'is switched off and still has a page' : 'is on and has no page'}`);
}
assert.ok(!shown.includes('acolyte') && !shown.includes('ankou') && !shown.includes('voisin'), 'the acolyte, the Ankou (2026-12-06/07) and La Voisin (2026-12-24) are switched off');
assert.ok(shown.includes('buried'), "the buried man's `off` is a distance, not the switch");
// turn one off and its page goes; back on and it comes back
assert.ok(!B.listed(GUIDE, { ...MOBS, wax: { ...MOBS.wax, off: true } }).some(c => c.k === 'wax'), 'a switched-off monster loses its page');

for (const k of shown) {
  if (GUIDE[k] == null) { assert.ok(['mare', 'borrowed'].includes(k), `${k} has no line`); continue; }
  assert.ok(B.PLATES[k] || k === 'hums', `${k} has a line but no photograph`);
}
console.log(`guide: ${shown.length} pages of the cast, ${B.CAST.length - shown.length} switched off`);

// it turns as fast as he clicks (Ric, 2026-12-22): nothing ignores a click because a page is still turning, and a page is
// made once, not at both ends of every turn. The turning itself needs a browser.
import { readFileSync } from 'node:fs';
const src = readFileSync(new URL('../draw/guide.js', import.meta.url), 'utf8').replace(/\s+/g, ' ');
assert.ok(!/if \(busy/.test(src), 'no click is thrown away while a page turns');
assert.ok(/function turn\(d\) \{ const quick = !!land; if \(land\) land\(\);/.test(src), 'a click lands the page that is turning');
assert.ok((src.match(/[^n] page\(i\)/g) || []).length === 1, 'pages are made in one place, `sheet`, and kept');
