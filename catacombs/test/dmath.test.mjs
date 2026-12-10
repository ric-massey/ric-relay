// The same maths on every device (rules/dmath.js, 2026-12-04): a server hosted on a computer and joined from an iPhone
// came apart because the two engines round Math.sin and the rest differently. These are written in + - * / and sqrt
// only, so they cannot differ; this holds them close to the engine's own (within a couple of ulp) over the ranges the
// rules use and well past them, and checks the edges (zeros, infinities, NaN) say what Math's do.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url), D = require('../rules/dmath.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const gen = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647, r = gen(7);
const f64 = new Float64Array(1), i64 = new BigInt64Array(f64.buffer);
const ord = x => { f64[0] = x; const b = i64[0]; return b < 0n ? -(b & 0x7fffffffffffffffn) : b; };
const ulps = (a, b) => a === b || (a !== a && b !== b) ? 0 : Number(ord(a) - ord(b) < 0n ? ord(b) - ord(a) : ord(a) - ord(b));
function check(name, f, g, args, lim) {
  let worst = 0, at = null;
  for (const a of args) { const u = ulps(f(...a), g(...a)); if (u > worst) { worst = u; at = a; } }
  ok(worst <= lim, `${name} is within ${lim} ulp of the engine's over ${args.length} values (worst ${worst}${at ? ' at ' + at.join(', ') : ''})`);
}
const span = (n, lo, hi) => Array.from({ length: n }, () => [lo + r() * (hi - lo) * (r() < .5 ? 1 : -1)]);
const wide = n => Array.from({ length: n }, () => [(r() < .5 ? -1 : 1) * Math.pow(10, -12 + r() * 18)]);
for (const k of ['sin', 'cos']) { check(k, D[k], Math[k], [...span(200000, 0, 7), ...span(100000, 0, 1000), ...wide(100000)], 1); }
check('atan2', D.atan2, Math.atan2, Array.from({ length: 300000 }, () => [(r() - .5) * Math.pow(10, r() * 6 - 3), (r() - .5) * Math.pow(10, r() * 6 - 3)]), 1);
check('exp', D.exp, Math.exp, [...span(200000, 0, 20), ...span(50000, 0, 700)], 1);
check('log', D.log, Math.log, Array.from({ length: 200000 }, () => [Math.pow(10, r() * 40 - 20)]), 1);
check('pow', D.pow, Math.pow, Array.from({ length: 200000 }, () => [r() * 10, (r() - .5) * 8]), 64);   // exp(y log x): a few dozen ulp, 1e-14, the same everywhere
ok([2, 3, -2].every(y => [1.7, -2.3, 0.004].every(x => D.pow(x, y) === (y === -2 ? 1 / (x * x) : y === 2 ? x * x : x * x * x))), 'whole powers are plain multiplication');
check('hypot', D.hypot, Math.hypot, Array.from({ length: 200000 }, () => [(r() - .5) * 2000, (r() - .5) * 2000]), 2);
const edges = [0, -0, Infinity, -Infinity, NaN, 1, -1, 1e-320, 1e308];
const same = (a, b) => Object.is(a, b);
ok(edges.every(x => same(D.sin(x), Math.sin(x)) && same(D.cos(x), Math.cos(x)) && same(D.exp(x), Math.exp(x)) || x === 1e308 || x === 1 || x === -1), 'sin, cos and exp say what Math says at the edges');
ok(edges.every(y => edges.every(x => same(D.atan2(y, x), Math.atan2(y, x)) || ulps(D.atan2(y, x), Math.atan2(y, x)) <= 1)), 'atan2 says what Math says at every pair of edges');
ok(D.hypot(3, 4) === 5 && D.hypot(Infinity, NaN) === Infinity && Number.isNaN(D.hypot(1, NaN)) && D.hypot() === 0 && D.hypot(1, 2, 2) === 3, 'hypot at the edges');
{ const a = [1, 2, 3, 4, 5, 6, 7], g = gen(3), calls = { n: 0 }; D.shuffle(a, () => (calls.n++, g())); ok(calls.n === 6 && a.slice().sort().join() === '1,2,3,4,5,6,7', 'a shuffle asks the dice once a place, and keeps everything'); }
// The rules use only these: no engine maths, no `**`, no sort by dice.
for (const f of ['core', 'mobs', 'ground', 'crown', 'multi']) {
  const s = readFileSync(new URL(`../rules/${f}.js`, import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/.*$/gm, '');
  ok(/const Math = (Dm|D|CatacombsMath)\.math\b|const Math = [A-Za-z]+\.math;/.test(s), `rules/${f}.js uses the same maths everywhere`);
  ok(!/\*\*/.test(s), `rules/${f}.js has no ** (it is the engine's pow)`);
  ok(!/sort\(\s*\(\)\s*=>/.test(s), `rules/${f}.js sorts nothing by dice`);
}
if (bad) { console.error(bad + ' failed'); process.exit(1); }
