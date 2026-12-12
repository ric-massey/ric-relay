/* The King's Crown is Ric's ornate crown everywhere (Ric, 2026-12-11: "The higher quality one is the one that should be
 * used everywhere else"; tools/bake-crown.py).
 *
 * Reads the baked crown out of draw/papers.js and checks it is the crown mockup's own: 144 x 128 for close-ups and
 * 48 x 44 for the pack, with as many lit pixels as the mockup's renditions of ornate-front.png had when it was baked
 * (10959 and 1091, measured in the mockup 2026-12-11). Checks that close-ups (Inspect, the crown's screens, the King,
 * the crown in a hand) take the big one, that the pack takes the small one, that a crown on the floor is drawn, and
 * that the old drawn-in-code circlet is gone.
 *
 *     node catacombs/test/crown-art.test.mjs                                                                         */
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { flat } from './page-source.mjs';

const at = f => new URL('../' + f, import.meta.url);
const PAPERS = flat(readFileSync(at('draw/papers.js'), 'utf8')), PERSON = flat(readFileSync(at('draw/person2d.js'), 'utf8')), CROWNJS = flat(readFileSync(at('draw/crown.js'), 'utf8'));
let n = 0; const ok = (c, m) => { assert.ok(c, m); n++; console.log('ok ' + m); };

const block = PAPERS.match(/\/\* crown-art:start[\s\S]*?\/\* crown-art:end \*\//); ok(block, 'papers.js has the baked crown (crown-art markers)');
const art = {}; for (const m of block[0].matchAll(/(\w+): \[(\d+), (\d+), "([^"]+)"\]/g)) art[m[1]] = { w: +m[2], h: +m[3], s: m[4] };
const lit = ({ w, h, s }) => { const [mask, rgb] = s.split('|').map(x => Buffer.from(x, 'base64')); let on = 0; for (let k = 0; k < w * h; k++) if (mask[k >> 3] >> (k & 7) & 1) on++; return { on, colours: rgb.length / 3, maskBytes: mask.length }; };
for (const [k, w, h, on] of [['close', 144, 128, 10959], ['small', 48, 44, 1091]]) {
  ok(art[k] && art[k].w === w && art[k].h === h, `the ${k} crown is ${w} x ${h}, the mockup's grid`);
  const L = lit(art[k]); ok(L.maskBytes === Math.ceil(w * h / 8) && L.on === on && L.colours === on, `and has the mockup's ${on} lit pixels, each with its colour`); }

ok(/crown: \(\) => unbake\(\.\.\.CROWN\.small\)/.test(PAPERS), 'the pack, its slots and the floor of a search show the 48 px crown');
ok(/const CLOSE = \{ crown: \(\) => unbake\(\.\.\.CROWN\.close\) \}/.test(PAPERS), 'close-ups show the 144 px crown');
ok(/Papers\.picture = name => \(?CLOSE\[name\]/.test(PAPERS) && /\(CLOSE\[kind\(t\)\] \|\| pics\[kind\(t\)\]/.test(PAPERS), "the crown's screens and Inspect ask for the close-up");
ok(/P\.picture\("crown"\)/.test(PERSON), 'the King in his coffin and the crown in a hand are made small from the close-up');
ok(/crown: \(\) => crownAt\(0, 0, 10\)/.test(PERSON), 'a crown on the floor is drawn, from the same picture');
ok(!/fleur/i.test(PAPERS.replace(/\/\*[\s\S]*?\*\//g, '')) && !/trim\(art\(96, 64/.test(PAPERS), 'the old drawn-in-code circlet is gone');
ok(!/fleurs-de-lis|battered gold crown|stolen jewels/.test(CROWNJS), "the crown's screens describe the crown that is shown");
console.log(n + ' passed');
