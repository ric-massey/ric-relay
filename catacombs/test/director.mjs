// The director against HORROR-2's targets (the third pass, "What the tuning is aiming at"). A measurement, run by
// hand, not a test:   node test/director.mjs [minutes] [games] [only this many together]
// Bots walk the third man's ground on floor 2 at a walking pace, turning at random, their light on, kept alive (a blow
// still counts: it is part of what the director reads). Alone, then five together, for the given minutes per game.
// What it prints is what the table asks: time between starts, share of time in Build and with something on you, two
// starts within 8 minutes, the five-together rate against alone, signs followed by a start, starts after a sign.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js');
const MIN = +process.argv[2] || 60, GAMES = +process.argv[3] || 4, HZ = 20;

function run(game, n) {
  const g = C.create(map, { game }), M = g.mobs, l = g.levels[1], f = l.Q.crown().find(c => c.n === 1);
  let spot = null; for (let r = 1; r < 20 && !spot; r += .5) for (let a = 0; a < 6.28; a += .3) { const x = f.x + Math.cos(a) * r, y = f.y + Math.sin(a) * r; if (l.dist(x, y) > .5) { spot = [x, y]; break; } }
  const ps = [g.me]; for (let k = 1; k < n; k++) ps.push(g.join());
  ps.forEach((p, k) => Object.assign(p, { level: 1, x: spot[0] + k * .2, y: spot[1], look: 0, out: false, off: 60, hp: 1, dead: 0, lamp: true, charge: 1 }));
  const r = { kinds: {}, cur: null, starts: [], signs: [], state: { quiet: 0, build: 0, on: 0 }, secs: 0 };
  let seed = game * 97 + n, turn = 0; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  let a = 0;
  for (let k = 0; k < MIN * 60 * HZ; k++) {
    if (k % (HZ * 4) === 0) a = rnd() * 6.283;
    turn = (turn + 1) % (HZ * 30);
    const lead = ps[0];
    for (const p of ps) { p.charge = 1; if (p.hp < .3) p.hp = .3; if (p.dead) { p.dead = 0; p.hp = 1; } if (p !== lead && Math.hypot(p.x - lead.x, p.y - lead.y) > 4) { p.x = lead.x; p.y = lead.y; p.level = lead.level; } }
    if (lead.level !== 1 || Math.hypot(lead.x - spot[0], lead.y - spot[1]) > 25) for (const p of ps) { p.level = 1; p.x = spot[0]; p.y = spot[1]; }
    g.tick(1 / HZ, { mx: Math.cos(a) * .4, my: Math.sin(a) * .4 });
    for (const e of g.take()) {
      if (e.type === 'uneasy' && e.who === 0) { r.starts.push(g.time); r.cur = { k: e.what, at: g.time }; }
      if (e.type === 'sign' && e.by === 0) r.signs.push(g.time);
    }
    const d = g.me.director; if (d && k % HZ === 0) { r.state[d.s]++; r.secs++; if (r.cur && d.s !== 'on') { (r.kinds[r.cur.k] = r.kinds[r.cur.k] || []).push(g.time - r.cur.at); r.cur = null; } }
  }
  return r;
}

const fmt = x => (x * 100).toFixed(0) + '%';
for (const n of process.argv[4] ? [+process.argv[4]] : [1, 5]) {
  const all = { kinds: {}, starts: 0, gaps: [], close: 0, signs: 0, led: 0, after: 0, state: { quiet: 0, build: 0, on: 0 }, secs: 0 };
  for (let game = 1; game <= GAMES; game++) {
    const r = run(game, n);
    all.starts += r.starts.length; all.signs += r.signs.length; all.secs += r.secs;
    for (const k in r.state) all.state[k] += r.state[k];
    for (const k in r.kinds) (all.kinds[k] = all.kinds[k] || []).push(...r.kinds[k]);
    for (let i = 1; i < r.starts.length; i++) { all.gaps.push(r.starts[i] - r.starts[i - 1]); if (r.starts[i] - r.starts[i - 1] < 8 * 60) all.close++; }
    for (const s of r.signs) if (r.starts.some(t => t > s && t - s < 60)) all.led++;
    for (const t of r.starts) if (r.signs.some(s => s < t && t - s < 120)) all.after++;
  }
  const mean = all.secs / 60 / Math.max(1, all.starts);
  console.log(`${n === 1 ? 'alone' : 'five together'}: ${all.starts} starts in ${(all.secs / 60).toFixed(0)} min, one every ${mean.toFixed(1)} min (target alone 12-18; five: at least 4x rarer, more than none)`);
  console.log(`  quiet ${fmt(all.state.quiet / all.secs)}, build ${fmt(all.state.build / all.secs)} (target >= 60%), on ${fmt(all.state.on / all.secs)} (target <= 20%)`);
  console.log(`  two starts within 8 min: ${all.close} (target never); signs ${all.signs}, followed by a start ${all.signs ? fmt(all.led / all.signs) : '-'} (target near half); starts after a sign ${all.starts ? fmt(all.after / all.starts) : '-'} (target always)`);
  console.log('  how long each stays on you: ' + Object.entries(all.kinds).map(([k, v]) => `${k} ${v.length}x ${(v.reduce((a, b) => a + b, 0) / v.length / 60).toFixed(1)} min`).join(', '));
}
