/* `catmockups` (terminal.html) opens docs/mockups/catacombs/index.html, the one
   page of every Catacombs mockup (Ric, 2026-12-10). A static site can't list a
   folder, so the page's list is kept by hand; this fails when a mockup is added
   to the folder and not to the page, or the page links to one that isn't there.

   Run: node .github/test/catmockups.mjs */
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const DIR = join(ROOT, 'docs', 'mockups', 'catacombs');
const page = readFileSync(join(DIR, 'index.html'), 'utf8');
const NOT_LISTED = new Set(['index.html', 'characters.src.html']); // the source characters.html is baked from

const linked = new Set([...page.matchAll(/<li><a href="([^"]+\.html)"/g)].map((m) => m[1]));
for (const f of readdirSync(DIR).filter((f) => f.endsWith('.html') && !NOT_LISTED.has(f))) {
  assert.ok(linked.has(f), `docs/mockups/catacombs/index.html lists ${f}`);
}
for (const f of linked) assert.ok(existsSync(join(DIR, f)), `${f} exists`);
assert.match(page, /<meta name="robots" content="noindex">/, 'the mockups page says noindex');

const term = readFileSync(join(ROOT, 'terminal.html'), 'utf8');
assert.match(term, /catmockups: \(\) => \{[\s\S]{0,120}goTo\("docs\/mockups\/catacombs\/index\.html"\)/, 'catmockups opens the page');
assert.match(term, /cattutorial: \(\) => \{[\s\S]{0,120}goTo\("catacombs\/index\.html\?test=tutorial"\)/, 'cattutorial opens the tutorial');
assert.match(readFileSync(join(ROOT, 'catacombs/page/tutorial.js'), 'utf8'), /test=\(tutorial\|/, 'and the game still answers that address');
console.log(`catmockups: ${linked.size} mockups listed`);
