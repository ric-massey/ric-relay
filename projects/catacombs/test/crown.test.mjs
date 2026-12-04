// The King's Crown (docs/KINGS-CROWN.md), played through by the rules alone: two players take the prize, one leads and
// one helps; the skull wall, the tin and Jacques's note on the first floor; the Rue d'Enfer plaque, the hidden way and
// the cellar on the second; the three pieces fitted, the map lined up, the tomb opened, the crown carried out. A save
// taken halfway has to load into the same world, and the places the crown makes have to be walkable: on 2026-12-03 the
// hidden way stopped 0.4 m short of the cellar and nothing but a walk caught it.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Multi = require('../rules/multi.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

const w = C.create(map, { above: true, game: 777 }); const p = w.me, q = w.join(), cr = w.crown, a = cr.state.a;
const lines = () => p.bag.find(t => t.what === 'confession').lines;

// Stage 1: the prize menu, the letter and the confession
ok(!cr.live(), 'nothing of the crown answers until somebody leads it');
ok(cr.prize(p, 'crown', 'lead') && cr.prize(q, 'crown', 'aid'), 'one leads the crown and one helps');
ok(!cr.prize(q, 'grail', 'lead'), 'only the crown is built');
cr.ready(p); cr.ready(q);
ok(['letter', 'confession'].every(k => p.bag.some(t => t.what === k)), 'the letter and the confession are in the pack');
ok(w.placesIn(p) === w.placesIn(q), 'the papers share one place in the pack');

// The starting page must carry this game's usable key before anybody solves the skull wall (Ric, 2026-12-04).
{
  const root = {}, el = { addEventListener() {} }; let copied = false;
  new Function('self', readFileSync(new URL('../draw/crown.js', import.meta.url), 'utf8'))(root);
  const screens = root.CatacombsCrownScreens(el, { world: () => w, act() {}, copyBy() { copied = true; } });
  screens.show('letter');
  ok(el.innerHTML.includes('To the Explorer,') && el.innerHTML.includes('They believed it was sacred.') && el.innerHTML.includes('Three months ago,') && el.innerHTML.includes('more riches than the crown is worth.'), 'the first letter uses Ric\'s revised invitation');
  ok(el.innerHTML.includes('In the spring of 1786 the city emptied the cemetery of the Innocents into the old quarries under the road to Orléans.'), 'the original opening paragraph stays');
  screens.show('confession', p.bag.find(t => t.what === 'confession'));
  ok(!cr.state.wall.open && [...a.key].every((c, i) => el.innerHTML.includes(`aria-label="${c}: cipher symbol ${i + 1}"`)) && (el.innerHTML.match(/class="cr-k"/g) || []).length === 26, 'all 26 letter-to-symbol mappings are carried before the skull wall is solved');
  ok(el.innerHTML.indexOf('Count as we counted the dead:') < el.innerHTML.indexOf('Three of us, three pieces.') && el.innerHTML.indexOf('Three of us, three pieces.') < el.innerHTML.indexOf('Jacques Morel') && el.innerHTML.includes(a.countSaid) && el.innerHTML.includes(a.rowSaid) && el.innerHTML.includes(a.name), 'the second page keeps the seeded skull clue, then three pieces, then the names');
  screens.show('niche');
  ok(!el.innerHTML.includes('cr-key') && !copied && el.innerHTML.includes("Jacques's note"), 'the niche holds the found papers without a second key or automatic sketchbook');
}

// Stage 2: the skull wall, the tin and the cipher
w.goDown(p, w.entrances[0].id); Object.assign(p, { x: 234, y: 179.3, climb: 0 });
w.goDown(q, w.entrances[0].id); Object.assign(q, { x: 233, y: 179.6, climb: 0 });
ok(w.nearby(p) && w.nearby(p).what === 'wall', 'the ossuary wall is there to look at');
ok(w.lights(p).some(l => Math.hypot(l.x - 230.7, l.y - 179.75) < .1), 'the fire bowl lights the wall');
const wrong = a.row === 0 && a.col === 0 ? [1, 1] : [0, 0];
// The wall shares three consecutive errors across people; closing it or rejoining never resets them.
ok(cr.skull(p, ...wrong) === 'wrong' && cr.state.wall.wrong === 1, 'the first wrong skull rattles, with no timed lock');
ok(cr.skull(q, ...wrong) === 'wrong' && cr.state.wall.wrong === 2, 'another player makes the second consecutive mistake immediately');
ok(cr.skull(p, NaN, 0) === null && cr.skull(p, 5, 0) === null && cr.skull(p, 0, 24) === null && cr.state.wall.wrong === 2, 'invalid skull coordinates do not count as guesses');
const replay = C.create(map, { above: true, game: 5 }); replay.join(); replay.load(w.save());
ok(replay.save() === w.save() && replay.crown.state.wall.wrong === 2, 'a late join carries both wrong guesses');
w.take(); replay.take();
const liveDO = Multi.actions(w), copyDO = Multi.actions(replay);
ok(liveDO.skull(p, ...wrong) === 'scare' && copyDO.skull(replay.me, ...wrong) === 'scare', 'the third wrong skull triggers the trap through multiplayer actions');
const guards = w.mobs.state.bones.filter(b => b.key === 'crown-wall');
ok(guards.length === 3 && guards.every(b => b.level === 0 && w.levels[0].dist(b.x, b.y) > .2), 'exactly three real skeletons come out on walkable first-floor ground');
const trapEvents = w.take(); replay.take();
ok(trapEvents.some(e => e.type === 'rattle' && e.level === 0 && e.r === 20), 'the third mistake keeps the audible, spatial bone rattle');
ok(trapEvents.some(e => e.type === 'closeup' && e.n === 15 && e.who === p.id), 'the existing skeleton jump scare plays for the player who guessed');
ok([p.id, q.id].every(id => trapEvents.some(e => e.type === 'skulltrap' && e.who === id)), 'both nearby players are pulled out of the puzzle to face the skeletons');
ok(cr.state.wall.wrong === 0 && !cr.state.wall.open && !('lock' in cr.state.wall), 'after three errors the streak resets without a minute lock');
ok(w.save() === replay.save(), 'the trap, skeleton positions and seeded dice match on both multiplayer copies');
const starts = guards.map(b => [b.x, b.y]);
for (let i = 0; i < 240; i++) { w.tick(1 / 120, [{}, {}]); replay.tick(1 / 120, [{}, {}]); }
ok(guards.some((b, i) => Math.hypot(b.x - starts[i][0], b.y - starts[i][1]) > .15), 'the released skeletons actually chase across the surveyed floor');
ok(w.save() === replay.save(), 'the chase stays identical across multiplayer copies');
// Move the helpers back within reach if a skeleton knocked one aside.
Object.assign(p, { x: 234, y: 179.3, hit: 0, dead: false, hp: 1 });
Object.assign(q, { x: 233, y: 179.6, hit: 0, dead: false, hp: 1 });
ok(cr.skull(p, a.row, a.col) === 'right', 'the right skull opens the niche');
ok(cr.state.wall.wrong === 0, 'the right answer clears consecutive errors');
ok(p.bag.some(t => t.what === 'note') && p.bag.some(t => t.what === 'piece'), 'the tin gives the note and the first piece');
ok(lines().join() === 'wall' && q.bag.find(t => t.what === 'confession').lines.join() === 'wall', 'both confessions grow a line');
const note = p.bag.find(t => t.what === 'note');
for (const c of cr.NOTE) if (cr.ABC.includes(c)) cr.cipher(p, note.id, a.key.indexOf(c), c);
ok(note.done, 'the note decodes');

// Stage 3: the plaque, the hidden way and the cellar
const l1 = w.levels[1];
ok(l1.shut.has('enfer'), 'the hidden way starts shut');
const pl = cr.spots({ level: 1, out: false }).find(o => o.what === 'plaque'); Object.assign(p, { level: 1, x: pl.x, y: pl.y });
ok(w.nearby(p) && w.nearby(p).what === 'plaque', 'the Rue d\'Enfer plaque is there to press');
ok(cr.press(p, cr.STREET.indexOf(a.man)) === 'right' && !l1.shut.has('enfer'), 'the second man\'s letter opens the way');
const w2 = C.create(map, { above: true, game: 5 }); w2.join(); w2.load(w.save());
ok(w.save() === w2.save() && !w2.levels[1].shut.has('enfer'), 'a save taken here loads into the same world');
for (const o of w.items(1, p.x, p.y, 4)) w.pickUp(p, o);
ok(['piece', 'candle', 'scrap'].every(k => p.bag.filter(t => t.what === k).length), 'the second piece, a candle and the scrap lie inside');

/* Can a person walk there from here? A flood over the open ground, 0.15 m a step and
   eight ways, kept the rules' half a shoulder width (RULES.body, 0.25 m) off rock. */
function reach(l, from, tos, r = .25) {
  const S = .15, x0 = from[0] - 45, y0 = from[1] - 45, N = 600, seen = new Uint8Array(N * N), at = (i, j) => [x0 + i * S, y0 + j * S];
  const st = [Math.round((from[0] - x0) / S), Math.round((from[1] - y0) / S)], Q = [st]; seen[st[0] * N + st[1]] = 1;
  const best = tos.map(() => 1e9);
  while (Q.length) { const [i, j] = Q.pop(), [x, y] = at(i, j); tos.forEach((t, k) => { best[k] = Math.min(best[k], Math.hypot(x - t[0], y - t[1])); });
    for (const [u, v] of [[i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1], [i + 1, j + 1], [i - 1, j - 1], [i + 1, j - 1], [i - 1, j + 1]]) { if (u < 0 || v < 0 || u >= N || v >= N || seen[u * N + v]) continue; seen[u * N + v] = 1; if (l.dist(...at(u, v)) > r) Q.push([u, v]); } }
  return best;
}
const f2 = l1.Q.crown().find(f => f.n === 2), A = f2.A, W = (u, v) => [A.x + A.nx * u + A.dx * v, A.y + A.ny * u + A.dy * v];
const heaps = l1.around(...W(26, 4), 5).filter(o => o.heap != null);
ok(heaps.length === 5 && heaps.every(h => h.search === 'heap'), 'five heaps to search in the cellar');
const far = reach(l1, [pl.x, pl.y], [W(29, 5.3), ...heaps.map(h => [h.x, h.y])]);
ok(far.every(d => d < 1.3), `the cellar's niche and every heap can be walked to from the plaque (nearest ${far.map(d => d.toFixed(1)).join(', ')} m)`);

Object.assign(p, { x: W(29, 5.3)[0], y: W(29, 5.3)[1], look: Math.atan2(A.ny, A.nx) });
ok(!cr.readable(p), 'the cellar wall cannot be read in the dark');
const cand = p.bag.find(t => t.what === 'candle'); w.light(p, cand.id); w.putDown(p, cand.id);
Object.assign(p, { x: W(27.5, 5)[0], y: W(27.5, 5)[1] });
ok(cr.readable(p) && cr.readable(p).what === 'cellar', 'a candle in the niche lets the mark be read');

// Stage 4: the third piece, the map, the tomb, the crown
const h = heaps.find(o => o.heap === a.heap); Object.assign(p, { x: h.x, y: h.y });
const b = w.box(h); p.into = h; b.shown = b.slots.length; const k = b.slots.findIndex(t => t && t.what === 'piece');
ok(k >= 0 && w.grab(p, k) && cr.state.piece3, 'the marked heap holds the third piece');
ok(cr.fit(p) && p.bag.some(t => t.what === 'gmap') && !p.bag.some(t => t.what === 'piece'), 'three pieces fit into the gravediggers\' map');
const g = p.bag.find(t => t.what === 'gmap'), c = cr.cut();
ok(!cr.line(p, g.id, c.x, c.y, c.turn + 1) && cr.line(p, g.id, c.x + 2, c.y, c.turn), 'the map lines up only the right way round');
const f3 = l1.Q.crown().find(f => f.n === 3), B = f3.B;
const toTomb = reach(l1, [B.x, B.y], [[f3.crypt.x, f3.crypt.y]]);
ok(toTomb[0] < 1.6, `the tomb can be walked to from its way (${toTomb[0].toFixed(1)} m)`);
Object.assign(p, { x: B.x + B.nx * 8, y: B.y + B.ny * 8 }); p.into = null;
ok(w.nearby(p).what === 'lid' && w.use(p) && w.nearby(p).what === 'crown' && w.use(p), 'the lid comes off and the crown is taken');
ok(p.bag.some(t => t.what === 'crown'), 'the crown is carried');
ok(w.mobs.state.bones.filter(o => o.key === 'crypt').length === 7, 'the crypt\'s dead stand up');
w.goUp(p, 'left');
ok(cr.state.won && cr.state.won.by === 0, 'carried out, it is won');

// Dying with the papers leaves them where you fell
const w3 = C.create(map, { above: true, game: 9 }), r = w3.me; w3.crown.prize(r, 'crown', 'lead'); w3.crown.ready(r); w3.goDown(r, w3.entrances[0].id); w3.hurt(r, 2, 0);
ok(w3.items(0, r.x, r.y, 2).some(o => o.what === 'confession'), 'a dead player\'s confession is left on the floor');

// Render the actual screens: a lost row/count or a missing skull image made this puzzle unusable in play.
{
  const root = {}, el = { addEventListener() {}, querySelector: () => ({ dataset: {} }) };
  new Function('self', readFileSync(new URL('../draw/crown.js', import.meta.url), 'utf8'))(root);
  const screens = root.CatacombsCrownScreens(el, { world: () => w, act() {} });
  screens.show('wall');
  ok((el.innerHTML.match(/data-skull=/g) || []).length === 120 && (el.innerHTML.match(/of 24/g) || []).length === 120, 'the skull wall renders all five rows of 24, with a count on every target');
  ok(el.innerHTML.includes('5 rows · 24 skulls in each row') && el.innerHTML.includes(a.countSaid) && el.innerHTML.includes(a.rowSaid), 'the wall states the row length and keeps the carried confession visible');
  const page = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const wallImage = readFileSync(new URL('../draw/skull-wall.webp', import.meta.url));
  ok(page.includes('url("draw/skull-wall.webp") 0 0/432px 540px repeat-x') && !el.innerHTML.includes('<img') && wallImage.subarray(8, 12).toString() === 'WEBP', 'one continuous bone wall underlays all 120 transparent skull targets, without separate icon images');
  p.bag = p.bag.filter(t => t.what !== 'confession'); screens.show('wall');
  ok(!el.innerHTML.includes('Your confession:'), 'a player without the confession is not given its clue');
  for (const mode of ['crown', 'prizes', 'award']) {
    screens.show(mode, mode === 'award' ? { all: [0], alive: [0] } : null);
    ok(el.innerHTML.includes('class="cr-pic') && el.innerHTML.includes('data-pic="crown"'), `the ${mode} screen displays the designed crown`);
  }
}

if (bad) { console.error(bad, 'failed'); process.exit(1); }
