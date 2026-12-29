/* FARLIGHT, played headless. The game it replaced was beaten by holding one key
   (2026-12-29), so the first thing held here is that playing well beats mashing
   and that doing nothing ends the run. */
import fs from 'node:fs';
import assert from 'node:assert/strict';
const page = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const SMASH = new Function(page.match(/<script id="rules">([\s\S]*?)<\/script>/)[1] + ';return SMASH')();
const HZ = 120, show = process.argv.includes('--show');

/* bot(run, t) returns true to tap */
function play(seed, bot, secs) {
  const run = SMASH.make(seed), g = run.g; let i = 0;
  const seen = {};
  for (; i < secs * HZ && g.mode !== 'dead'; i++) {
    if (bot(run, i / HZ)) run.tap();
    run.step(1 / HZ);
    for (const e of g.events.splice(0)) seen[e.type] = (seen[e.type] || 0) + 1;
    assert.ok(Number.isFinite(g.x + g.y + g.score), 'a number went missing');
    assert.ok(g.x - g.cam < 580, `the ship left the screen (${Math.round(g.x - g.cam)})`);
  }
  return { s: i / HZ, score: g.score, world: g.world, chain: g.longest, cause: g.cause, seen };
}
const perfect = () => { let at = 0; return (r, t) => { if (t < at) return false; if (r.g.mode === 'bore') { at = t + 0.18; return true; } if (r.aim() && !r.g.dash) { at = t + 0.05; return true; } return false; }; };
/* Somebody: sees a target come into reach, taps a reaction later, no faster than six a second. A worm is drummed. */
const person = (seed, react, wobble) => { let n = seed, id = 0, due = 0, lastTap = -1; const rnd = () => ((n = (n * 16807) % 2147483647) / 2147483647); const gauss = () => rnd() + rnd() + rnd() + rnd() - 2;
  return (r, t) => { const o = r.g.mode === 'bore' ? { id: 'b' + Math.floor(t * 5) } : r.aim(); if (!o) { id = 0; return false; } if (o.kind === 'worm') { if (t - lastTap > 0.15 + 0.03 * gauss()) { lastTap = t; return true; } return false; }
    if (o.id + ':' + o.hp !== id) { id = o.id + ':' + o.hp; due = t + (r.g.mode === 'bore' ? 0 : Math.max(0.05, react + wobble * gauss())); }
    if (t >= due && t - lastTap > 0.16) { lastTap = t; due = t + 0.3; return true; } return false; }; };
const mash = (hz) => { let at = 0; return (r, t) => { if (t < at) return false; at = t + 1 / hz; return true; }; };
const N = 40, seeds = Array.from({ length: N }, (_, i) => i * 7919 + 3);
const med = (a, k) => a.map((x) => x[k]).sort((x, y) => x - y)[a.length >> 1];
const many = (f, secs = 400) => seeds.map((s) => play(s, f(s), secs));
const row = (name, a) => { if (show) { const c = {}; for (const x of a) c[x.cause || 'alive'] = (c[x.cause || 'alive'] || 0) + 1; console.log(name.padEnd(22), 'secs', med(a, 's').toFixed(1).padStart(6), ' score', String(med(a, 'score')).padStart(9), ' world', med(a, 'world'), ' chain', med(a, 'chain'), JSON.stringify(c)); } return a; };

const idle = row('nobody', many(() => () => false));
const best = row('perfect', many(perfect, 260));
const good = row('good', many((s) => person(s, 0.17, 0.05)));
const okay = row('ordinary', many((s) => person(s, 0.22, 0.09)));
const slow = row('first time', many((s) => person(s, 0.29, 0.13)));
const m4 = row('mash 4/s', many(() => mash(4))), m7 = row('mash 7/s', many(() => mash(7))), m12 = row('mash 12/s', many(() => mash(12)));

assert.ok(idle.every((x) => x.s < 4 && x.score === 0), 'doing nothing must end the run at once');
assert.ok(best.filter((x) => !x.cause).length >= N * 0.95, 'every wall must be beatable');
assert.ok(best.every((x) => x.world >= 4 || x.cause), 'a clean run meets the giants');
assert.ok(med(okay, 'score') > 4 * Math.max(med(m4, 'score'), med(m7, 'score'), med(m12, 'score')), 'timing must beat mashing');
assert.ok(med(good, 'score') > med(okay, 'score') && med(okay, 'score') > med(slow, 'score'), 'better must score better');
const a = play(5, perfect(), 60), b = play(5, perfect(), 60);
assert.deepEqual(a, b, 'the same seed plays the same');
console.log('farlight: playing beats mashing, everything can be beaten, nobody idles');
