// The King's Crown (docs/KINGS-CROWN.md), played through by the rules alone: two players take the prize, one leads and
// one helps; the skull wall, the tin and Jacques's note on the first floor; the Rue d'Enfer plaque, the hidden way and
// the cellar on the second; the three pieces fitted, the map lined up, the tomb opened, the crown carried out. A save
// taken halfway has to load into the same world, and the places the crown makes have to be walkable: on 2026-12-03 the
// hidden way stopped 0.4 m short of the cellar and nothing but a walk caught it.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { pageScript, pageText } from './page-source.mjs';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Multi = require('../rules/multi.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

const w = C.create(map, { above: true, game: 777 }); const p = w.me, q = w.join(), cr = w.crown, a = cr.state.a;
const lines = () => p.bag.find(t => t.what === 'confession').lines;

// Stage 1: the prize menu, the letter and the confession
ok(!cr.live(), 'nothing of the crown answers until somebody leads it');
ok(cr.prize(p, 'crown', 'lead') && cr.prize(q, 'crown', 'aid'), 'one leads the crown and one helps');
ok(!cr.prize(q, 'grail', 'lead'), 'only the crown is built');
const cellsOf = r => r.bag.filter(t => t.what === 'cells').length, before = cellsOf(p);
cr.ready(p); cr.ready(q);
ok(cellsOf(p) === before + 1 && cellsOf(q) === before + 1, 'the crown gives one more set of batteries, to the lead and the aid (Ric, 2026-12-05: "do just 1 not 3 more")');
cr.ready(p); ok(cellsOf(p) === before + 1, 'and only once');
ok(['letter', 'confession'].every(k => p.bag.some(t => t.what === k)), 'the letter and the confession are in the pack');
ok(w.placesIn(p) === w.placesIn({ bag: p.bag.filter(t => !w.RULES.tucked.includes(t.what)) }) && w.placesIn(p) === w.placesIn(q), "the papers are tucked in the notebook and take none of the pack's places");

// The starting page must carry this game's usable key before anybody solves the skull wall (Ric, 2026-12-04).
{
  const root = {}, el = { addEventListener() {} }; let copied = false, searched = false;
  new Function('self', readFileSync(new URL('../draw/crown.js', import.meta.url), 'utf8'))(root);
  const screens = root.CatacombsCrownScreens(el, { world: () => w, act() {}, copyBy() { copied = true; }, niche() { searched = true; } });
  screens.show('letter');
  ok(el.innerHTML.includes('To the Explorer,') && el.innerHTML.includes('They believed it was sacred.') && el.innerHTML.includes('Three months ago,') && el.innerHTML.includes('more riches than the crown is worth.'), 'the first letter uses Ric\'s revised invitation');
  ok(el.innerHTML.includes('In the spring of 1786 the city emptied the cemetery of the Innocents into the old quarries under the road to Orléans.'), 'the original opening paragraph stays');
  ok(!el.innerHTML.includes('He said one more thing') && !el.innerHTML.includes('Mind the locks') && el.innerHTML.includes('in your backpack, along with all the gear you should need.</p>\n      <p>On your map, I marked the place'), 'Garnier\'s "Mind the locks" paragraph is gone, and the paragraphs either side of it are as they were');
  screens.show('confession', p.bag.find(t => t.what === 'confession'));
  ok(!cr.state.wall.open && [...a.key].every((c, i) => el.innerHTML.includes(`aria-label="${c}: cipher symbol ${i + 1}"`)) && (el.innerHTML.match(/class="cr-k"/g) || []).length === 26, 'all 26 letter-to-symbol mappings are carried before the skull wall is solved');
  ok(el.innerHTML.indexOf('Count as we counted the dead:') < el.innerHTML.indexOf('Three of us, three pieces.') && el.innerHTML.indexOf('Three of us, three pieces.') < el.innerHTML.indexOf(`${a.men[0].name} Morel`) && el.innerHTML.includes(a.countSaid) && el.innerHTML.includes(a.rowSaid) && el.innerHTML.includes(a.name), 'the second page keeps the seeded skull clue, then three pieces, then the names');
  // Ric, 2026-12-04: one of the three is the second of his name, and his first letter is the plaque's answer
  ok(a.men.length === 3 && new Set(a.men.map(m => m.l)).size === 3 && a.men.every(m => 'RUEDNF'.includes(m.l)) && a.men.filter(m => m.ii).length === 1 && a.men.find(m => m.ii).l === a.man, 'three different first names off the plaque, one of them the second of his name, and his letter is the answer');
  ok(a.men.every(m => el.innerHTML.includes(`${m.name} ${m.sur}${m.ii ? ' Jr.' : ''}`)) && (el.innerHTML.match(/ Jr\.</g) || []).length === 1, 'the names are printed, with Jr. after the one');
  // Ric, 2026-12-20: "just the dozen and bakers dozen"
  { const said = new Set(); for (let g = 1; g <= 200; g++) { const y = C.create(map, { above: true, game: g }).crown.state.a; said.add(`${y.count} ${y.col} ${y.countSaid}`); }
    ok([...said].sort().join() === "12 11 by the dozen,13 12 by the baker's dozen", 'the skull is counted by the dozen or the baker\'s dozen, and both come up'); }
  { const seen = new Set(), ans = new Set(); let dMen = 0, dAns = 0; for (let g = 1; g <= 200; g++) { const x = C.create(map, { above: true, game: g }), y = x.crown.state.a; seen.add(y.two); ans.add(y.man); if (y.men.some(m => m.l === 'D')) dMen++; if (y.man === 'D') dAns++; }
    ok(seen.size === 3, 'each of the three is the second of his name in some game');
    // Ric, 2026-12-04: "Make it so the 2nd can never be the letter D. That's a cop out lol"
    ok(dAns === 0 && dMen > 0 && ['R', 'U', 'E', 'N', 'F'].every(l => ans.has(l)), 'the second of his name is never D, though a D can be one of the others, and every other letter answers in some game'); }
  ok(!cr.NOTE.includes('PRESS') && cr.UNDER === 'THE FIRST LETTER OF JR', 'the note only leads to the plaque; the plaque says what to press');
  // Ric, 2026-12-04: the plaque is the wall, a stone for each letter you can press, and no letter on a joint
  screens.show('plaque');
  const letters = [...cr.STREET].filter(c => /[A-Z]/.test(c)), R = screens.rubble();
  ok((el.innerHTML.match(/data-press="/g) || []).length === letters.length && letters.every(c => el.innerHTML.includes(`aria-label="Press the stone ${c}"`)), 'the plaque is a stone to press for every letter of the street');
  ok(cr.UNDER.split(' ').every(word => el.innerHTML.includes(`<span class="cr-word-cut">${word}</span>`)) && R.cut.filter(q => q.word).length === cr.UNDER.split(' ').length, 'the words under it are cut a word to a stone');
  // the letters are pixels cut in the wall's picture (Ric: "Make the letter pixel art too"): every cut pixel, and a pixel's
  // breadth round it, is on the stone it was cut in, and every stone has its letter or word cut in it
  { let onJoint = 0, cut = 0; const own = new Set(); for (let i = 0; i < R.W * R.H; i++) if (R.G[i]) { cut++; const x = i % R.W, y = (i / R.W) | 0, k = R.L[i]; own.add(k);
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) if (R.L[(y + dy) * R.W + x + dx] !== k || k < 0 || k >= 1000) onJoint++; }
    ok(cut > 400 && onJoint === 0 && R.cut.every((q, k) => own.has(k)) && R.cut.every(q => q.x0 >= 0 && q.y0 >= 0 && q.x1 <= R.W && q.y1 <= R.H), 'no cut pixel sits on a joint, every stone has its letters, and every cut stone is wholly on the wall'); }
  screens.show('niche');
  ok(searched && !el.innerHTML && !copied, 'the niche hands off to normal searching, without a second key or automatic sketchbook');
}

// Stage 2: the skull wall, the tin and the cipher
w.goDown(p, w.entrances[0].id); Object.assign(p, { x: 234, y: 179.3, climb: 0 });
w.goDown(q, w.entrances[0].id); Object.assign(q, { x: 233, y: 179.6, climb: 0 });
ok(w.nearby(p) && w.nearby(p).what === 'wall', 'the ossuary wall is there to look at');
ok([232.7, 235.3].every(x => w.lights(p).some(l => Math.hypot(l.x - x, l.y - 179) < .1) && w.levels[0].dist(x, 179) > .1), 'two torches either side of the prompt light the wall, standing in the open: inside the rock they lit nothing');
ok(!w.levels[0].around(234, 179, 6).some(t => t.kind === 'prop' && !t.sheet && Math.abs(t.x - 234) < 6 && Math.abs(t.y - 179) < 4), 'no rubbish lies in the way of the Innocents wall');
const wrong = a.row === 0 && a.col === 0 ? [1, 1] : [0, 0];
// The wall shares three consecutive errors across people; closing it or rejoining never resets them.
ok(cr.skull(p, ...wrong) === 'wrong' && cr.state.wall.wrong === 1, 'the first wrong skull rattles, with no timed lock');
ok(cr.skull(q, ...wrong) === 'wrong' && cr.state.wall.wrong === 2, 'another player makes the second consecutive mistake immediately');
{ // everybody at the wall is told of a press, whoever made it (Ric, 2026-12-24: "if someone clicks something everyone sees it")
  const told = w.take().filter(e => e.type === 'skullpress');
  ok(told.map(e => [e.who, e.by, e.r, e.n].join()).join(' ') === [[p.id, p.id, 'wrong', 1], [q.id, p.id, 'wrong', 1], [p.id, q.id, 'wrong', 2], [q.id, q.id, 'wrong', 2]].map(x => x.join()).join(' ') && told.every(e => e.row === wrong[0] && e.col === wrong[1]), 'each press is shown to both players at the wall, with the skull and how many are wrong');
  const x = q.x; q.x += 30; cr.skull(p, NaN, 0); cr.state.wall.wrong = 0; cr.skull(p, ...wrong);
  ok(w.take().filter(e => e.type === 'skullpress').map(e => e.who).join() === String(p.id), 'somebody far from the wall is not'); q.x = x; cr.state.wall.wrong = 2; }
ok(cr.skull(p, NaN, 0) === null && cr.skull(p, 5, 0) === null && cr.skull(p, 0, 13) === null && cr.state.wall.wrong === 2, 'invalid skull coordinates do not count as guesses');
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
w.take();
ok(cr.skull(p, a.row, a.col) === 'right', 'the right skull opens the niche');
ok([p.id, q.id].every(id => w.events.some(e => e.type === 'skullpress' && e.who === id && e.r === 'right' && e.row === a.row && e.col === a.col)), 'and both players are shown it sinking in');
ok(cr.state.wall.wrong === 0, 'the right answer clears consecutive errors');
ok(!p.bag.some(t => t.what === 'note' || t.what === 'piece'), 'solving the skull does not automatically put either item in the pack');
ok(w.nearby(p).search === 'niche' && w.use(p) === 'search', 'the opened wall is searched through the same use action as bags and bodies');
ok(w.use(q) === 'search' && w.box(q.into) === w.box(p.into), 'the other player, who pressed nothing, has the same slot open at the same time'); w.leaveOff(q);
const slot = w.box(p.into);
ok(slot.slots.length === 2 && slot.slots[0].what === 'piece' && slot.slots[1].what === 'note' && !slot.shown && w.grab(p, 0) === null, 'the map piece and paper wait in two unrevealed slots');
const beforeLoot = C.create(map, { above: true, game: 5 }); beforeLoot.join(); beforeLoot.load(w.save());
ok(beforeLoot.save() === w.save() && beforeLoot.box(beforeLoot.me.into).slots[1].what === 'note', 'a late join keeps the same waiting items and search progress');
slot.shown = 2;
ok(w.grab(p, 0) === 'piece' && w.grab(p, 1) === 'note', 'the player moves each revealed item into the pack');
w.leaveOff(p); Object.assign(q, { x: p.x, y: p.y }); w.use(q);
ok(w.grab(q, 0) === null && w.grab(q, 1) === null && w.box(q.into).slots.every(t => !t), 'another player cannot take the same items twice');
w.leaveOff(q);
ok(lines().join() === 'wall' && q.bag.find(t => t.what === 'confession').lines.join() === 'wall', 'both confessions grow a line');
const note = p.bag.find(t => t.what === 'note');
for (const c of cr.NOTE) if (cr.ABC.includes(c)) cr.cipher(p, note.id, a.key.indexOf(c), c);
ok(note.done, 'the note decodes');
{ const qn = q.bag.find(t => t.what === 'note'), qc = q.bag.find(t => t.what === 'confession').lines;
  ok(qn && qn !== note && qn.done && cr.NOTE.split('').filter(c => cr.ABC.includes(c)).every(c => qn.typed[a.key.indexOf(c)] === c) && qc.includes('note'),
    'and decodes in the aid\'s notebook too, with its line on his confession (Ric, 2026-12-11: "When someone accomplishes something everyone\'s notes get updated")'); }

// Real loading, interrupted searching, and a full pack: neither quest item may disappear or refill.
{
  const g = C.create(map, { above: true, calm: true, game: 18 }), r = g.me;
  g.crown.prize(r, 'crown', 'lead'); g.crown.ready(r); g.goDown(r, g.entrances[0].id);
  Object.assign(r, { x: 234, y: 179.3, climb: 0 });
  g.crown.skull(r, g.crown.state.a.row, g.crown.state.a.col); g.use(r);
  const b = g.box(r.into), step = s => { for (let t = 0; t < s; t += .05) g.tick(.05, [{}]); };
  step(g.RULES.slot * .5); ok(b.shown === 0, 'the first slot takes time to search');
  step(g.RULES.slot * .6); ok(b.shown === 1 && g.grab(r, 1) === null, 'slots reveal one at a time, and the second cannot be taken early');
  g.leaveOff(r); g.use(r); step(g.RULES.slot * 1.1); ok(b.shown === 2, 'leaving and returning preserves revealed slots');
  r.bag = []; for (let i = 0; i < g.RULES.bagSize; i++) g.stow(r, 'kit');
  ok(g.grab(r, 0) === 'piece' && g.placesIn(r) === g.RULES.bagSize, 'a full pack still takes the map piece: it goes in the notebook');
  g.leaveOff(r); Object.assign(r, { out: true }); g.tick(g.RULES.refill + 3, [{}]);
  ok(g.crown.state.wall.box === b && b.slots[0] === null && b.slots[1].what === 'note', 'time away never refills a taken map piece or loses the remaining paper');
  const legacy = JSON.parse(g.save()); delete legacy.crown.wall.loot; delete legacy.crown.wall.box; g.load(JSON.stringify(legacy));
  ok(g.box({ id: 'crown-wall-niche' }).slots.every(t => !t), 'an old opened-wall save does not duplicate its previously awarded items');
}

// Stage 3: the plaque, the hidden way and the cellar
const l1 = w.levels[1];
ok(l1.shut.has('enfer'), 'the hidden way starts shut');
const pl = cr.spots({ level: 1, out: false }).find(o => o.what === 'plaque'); Object.assign(p, { level: 1, x: pl.x, y: pl.y });
ok(w.nearby(p) && w.nearby(p).what === 'plaque', 'the Rue d\'Enfer plaque is there to press');
// Ric, 2026-12-04: a wrong letter rings a bell and nothing happens; the second wrong one brings the buried man out of the
// wall with his jump scare; and there is no minute's lock either way
{ const bad1 = [...cr.STREET].findIndex(c => /[A-Z]/.test(c) && c !== a.man), hp0 = p.hp; w.take();
  ok(cr.press(p, bad1) === 'wrong' && cr.state.plaque.wrong === 1 && l1.shut.has('enfer'), 'a wrong letter: the way stays shut');
  const ev1 = w.take();
  ok(!ev1.some(e => e.type === 'plaquebell') && !ev1.some(e => e.type === 'catches' || e.type === 'closeup') && p.hp === hp0 && !w.mobs.state.buried.some(m => m.who === p.id), 'the first wrong letter rings a bell and nothing else happens');
  const copy = C.create(map, { above: true, game: 5 }); copy.join(); copy.load(w.save());
  ok(copy.save() === w.save() && copy.crown.state.plaque.wrong === 1, 'the wrong letter is saved and shared');
  ok(cr.press(p, bad1) === 'wrong' && cr.state.plaque.wrong === 2, 'the second wrong letter: still only "Incorrect"');
  ok(cr.press(p, bad1) === 'scare' && cr.state.plaque.wrong === 0 && !('lock' in cr.state.plaque), 'the third wrong letter, straight away: no lock, the trap');
  const ev2 = w.take(), him = w.mobs.state.buried.find(m => m.who === p.id);
  ok(him && him.phase === 'hand' && him.level === 1 && Math.hypot(him.x - p.x, him.y - p.y) < 3.5, 'the buried man comes out of the wall beside him');
  ok(ev2.some(e => e.type === 'closeup' && e.n === 50 && e.who === p.id) && ev2.some(e => e.type === 'plaquetrap' && e.who === p.id) && p.hp < hp0, 'his jump scare plays, it hurts, and the plaque lets go of the player');
  ok(!w.mobs.burst(p) && w.mobs.state.buried.filter(m => m.who === p.id).length === 1, 'a second trap does not make a second buried man');
  w.mobs.state.buried.splice(w.mobs.state.buried.indexOf(him), 1); p.hp = hp0; }
const f2 = l1.Q.crown().find(f => f.n === 2), A = f2.A, W = (u, v) => [A.x + A.nx * u + A.dx * v, A.y + A.ny * u + A.dy * v];
ok(!l1.low(...W(9.5, .9)), 'while it is shut, nothing behind the wall is crawled under');
w.take();
ok(cr.press(p, cr.STREET.indexOf(a.man)) === 'right' && !l1.shut.has('enfer'), 'the letter of the second of his name opens the way');
{ const ev = w.take(); ok(ev.some(e => e.type === 'dust' && e.who === p.id) && ev.some(e => e.type === 'slab'), 'dust comes down on him as it opens'); }
const w2 = C.create(map, { above: true, game: 5 }); w2.join(); w2.load(w.save());
ok(w.save() === w2.save() && !w2.levels[1].shut.has('enfer'), 'a save taken here loads into the same world');
ok(!w.items(1, p.x, p.y, 6).some(o => ['piece', 'candle', 'scrap'].includes(o.what)), 'nothing is left lying on the floor');
// Ric, 2026-12-04: "it leads to a room with a chest that has the next clue and the next map. Then you have to crawl out";
// since 2026-12-17 the chest is past the crawl, at the end of the cellar's middle way ("Move the chest back there in one of
// those ways. Instead of it being in the first room")
const chest = l1.around(...f2.chest, 1).find(o => o.id === '1:crown:chest');
ok(chest && chest.search === 'chest', 'a chest stands at the end of one of the ways on out of the cellar');
ok(!l1.around(...W(5.3, 0), 2.5).some(o => o.search === 'chest'), 'and not in the room behind the slab');
{ const cb = w.box(chest); ok(cb === cr.state.plaque.box && ['piece', 'scrap', 'candle'].every(k => cb.slots.some(t => t && t.what === k)) && cb.slots.find(t => t && t.what === 'piece').n === 2, 'in it: the second piece, the scrap and a candle');
  ok(cb.slots.filter(t => t && t.what === 'candle').length === 2 && cb.slots.some(t => t && t.what === 'candle' && t.red) && cb.slots.some(t => t && t.what === 'candle' && !t.red), 'and an ordinary candle beside the red one (Ric, 2026-12-05)');
  Object.assign(p, { x: chest.x - A.nx * .8, y: chest.y - A.ny * .8 }); p.into = chest; cb.shown = cb.slots.length;
  for (let k = 0; k < cb.slots.length; k++) if (cb.slots[k]) w.grab(p, k); p.into = null;
  ok(['piece', 'candle', 'scrap'].every(k => p.bag.some(t => t.what === k)) && cb.slots.every(t => !t) && w.box(chest) === cb, 'taken, they are gone from it for good');
  const conf = p.bag.find(t => t.what === 'confession'); ok(conf.lines.includes('chest') && cr.said('chest').startsWith(a.men[1].name) && cr.said('chest').includes('Clothe a flame in what the fallen spilled.') && cr.said('chest').includes('Stop where the traveller did.') && cr.RIDDLE.length === 4, 'the scrap is Ric’s riddle, all four lines'); }
const crawl = l1.low(...W(9.5, .9));
ok(crawl && crawl.id === '1:crown-crawl', 'the way on out of the room is choked with bones, to be crawled under');
{ const toChest = reach(l1, [pl.x, pl.y], [f2.chest]); ok(toChest[0] < 1.3, `the chest can be walked to from the plaque (${toChest[0].toFixed(1)} m)`); }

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
const heaps = l1.around(...W(26, 4), 5).filter(o => o.heap != null);
ok(heaps.length === 5 && heaps.every(h => h.search === 'heap'), 'five heaps to search in the cellar');
const far = reach(l1, [pl.x, pl.y], [W(29, 5.3), ...heaps.map(h => [h.x, h.y])]);
ok(far.every(d => d < 1.3), `the cellar's niche and every heap can be walked to from the plaque (nearest ${far.map(d => d.toFixed(1)).join(', ')} m)`);

// the words that were cut in the end wall came out (Ric, 2026-12-04). Since 2026-12-17 the third man is not in the cellar:
// the red candle from the chest, held lit, shows his footprints going back out, through the plaque and about 90 s across
// floor 2, to where he lies, the same every game (Ric: "follow the footsteps for a while. Untill you stumble on his body")
const f5 = l1.Q.crown().find(f => f.n === 5), his = f5 && f5.things[0];
ok(his && his.whole && his.search === 'heap' && his.den != null, 'he lies out on floor 2, whole, to be searched');
ok(!l1.around(...W(28, 4), 14).some(o => o.den != null), 'nobody lies in the cellar\'s ways any more');
{ const c0 = W(26.5, 4), [x, y] = f2.chest; let hid = false; for (let t = .1; t < .95; t += .02) if (l1.dist(c0[0] + (x - c0[0]) * t, c0[1] + (y - c0[1]) * t) < 0) hid = true;
  ok(hid, 'the chest cannot be seen from the middle of the cellar'); }
cr.tick();
ok(his.him, 'he is there to be found');
const red = p.bag.find(t => t.what === 'candle');
ok(red && red.red && w.RULES.redDim < 1 && w.RULES.redDim >= .85, 'the chest’s candle is the red candle, a little dimmer than a candle');
ok(!cr.readable(p), 'nothing is cut in the cellar wall');
Object.assign(p, { x: his.x + .4, y: his.y, look: Math.PI });
const prompt = () => { const o = w.nearby(p); return o && o.den != null; };
ok(!prompt() && !cr.sees(p, his) && !cr.prints(p), 'without the red candle he cannot be found: nothing to search, no footprints');
p.use = red.id; ok(!prompt(), 'a red candle held but not lit shows nothing');
p.use = null; ok(w.light(p, red.id) === 'lit' && p.use === red.id, 'lit, it is in his hand');
ok(prompt() && cr.sees(p, his), 'holding the red candle lit, he is there to search');
{ const T = cr.prints(p), P = T && T.path, end = P && P[P.length - 1], m = f2.mouth;
  let len = 0, out = 0, rock = 0;
  for (let i = 1; P && i < P.length; i++) { const d = Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); len += d;
    for (let s = 0; s <= d; s += .1) if (l1.dist(P[i - 1][0] + (P[i][0] - P[i - 1][0]) * s / d, P[i - 1][1] + (P[i][1] - P[i - 1][1]) * s / d) <= 0) rock++; }
  for (let i = 1, run = 0; P && i < P.length; i++) { run += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); if (Math.hypot(P[i][0] - m[0], P[i][1] - m[1]) < 1.5) { out = run; break; } } // walked by the plaque
  ok(T && Math.hypot(P[0][0] - f2.chest[0], P[0][1] - f2.chest[1]) < 1.2 && Math.hypot(end[0] - his.x, end[1] - his.y) < .8, 'and his footprints show, from the chest to him');
  ok(P && P.some(q => Math.hypot(q[0] - m[0], q[1] - m[1]) < 1.5), 'they go back out through the plaque');
  const walk = (len - out) / w.RULES.walk;
  ok(walk > 80 && walk < 100, `and on across floor 2 for ${walk.toFixed(0)} s at a walk ("About 1.5 minutes")`);
  ok(!rock, 'every step of them is on open ground (tools/third-trail.mjs --check)'); }
{ const L = w.lights(p, 8).find(l => l.c === 5); ok(L && Math.abs(L.i - w.RULES.candle.i * w.RULES.redDim) < 1e-9, 'it gives a red light, a tiny bit dimmer than a candle’s'); }
{ p.use = null; ok(!prompt() && !cr.prints(p), 'put back in the pack, he is gone again'); p.use = red.id; }

// Stage 4: the third piece, the map, the tomb, the crown
const h = his;
const b = w.box(h); p.into = h; b.shown = b.slots.length; const k = b.slots.findIndex(t => t && t.what === 'piece');
ok(b.slots.map(t => t && t.what).join() === 'gskull,bone,piece', 'searched, he is his own skull, a bone and the third piece');
ok(k >= 0 && w.grab(p, k) && cr.state.piece3, 'he holds the third piece');
// Ric, 2026-12-04: "instead of a normal skull it should be named after the guy whose skull it is"
ok(w.grab(p, 0) && p.bag.some(t => t.what === 'gskull') && cr.dead() === `${a.men[2].name} Fayet`, `his skull is in the pack, and it is ${cr.dead()}'s`);
ok(!w.RULES.stack.includes('gskull') && !w.RULES.throw.loud.gskull, 'it is not one of the skulls: it never stacks with them or is thrown in their place');
ok(cr.fit(p) && p.bag.some(t => t.what === 'gmap') && !p.bag.some(t => t.what === 'piece'), 'three pieces fit into the gravediggers\' map');
const g = p.bag.find(t => t.what === 'gmap'), c = cr.cut();
ok(!cr.line(p, g.id, c.x, c.y, c.turn + 1) && cr.line(p, g.id, c.x + 2, c.y, c.turn), 'the map lines up only the right way round');
ok(w.players.every(o => o.bag.filter(t => t.what === 'gmap').every(t => t.lined)) && w.players.filter(o => cr.on(o) === 'crown').every(o => o.bag.find(t => t.what === 'confession').lines.includes('map')), 'lined for everybody, and the line on every confession, wherever they are');
{ const t = c.tomb, d = Math.hypot(t[0] - c.x, t[1] - c.y); ok(d >= 6 && d <= 12.01, `the tomb falls ${d.toFixed(1)} m from the sheet's middle, never on the corner where the pieces meet`); }
// Ric, 2026-12-04: "i want the kings crown to be on level three"; the crypt is shut by a wall of skulls with one gone
const l2 = w.levels[2];
ok(!l1.Q.crown().some(f => f.n === 3) && l2.Q.crown().some(f => f.n === 3), 'the crypt is on floor 3, not floor 2');
const f3 = l2.Q.crown().find(f => f.n === 3), B = f3.B, door = l2.Q.crown().find(f => f.n === 4).things[0];
ok(l2.shut.has('crypt') && l2.dist(f3.crypt.x + 2, f3.crypt.y) < 0, 'the crypt is rock until its door is opened');
{ const d = reach(l2, [151, 342], [[door.x, door.y]]); ok(d[0] < .6, `the bone door can be walked to from the shaft up to floor 2 (${d[0].toFixed(2)} m)`); }
p.into = null; Object.assign(p, { level: 2, x: door.x + Math.cos(door.a) * .7, y: door.y + Math.sin(door.a) * .7 });
{ const sk = p.bag.find(t => t.what === 'gskull'); p.bag = p.bag.filter(t => t !== sk);
  // Ric, 2026-12-04: "when you walk up. it just says (e) inspect wall ... you click the empty spot to place the head"
  ok(w.nearby(p) && w.nearby(p).what === 'door' && w.use(p) === 'doorwall' && l2.shut.has('crypt'), 'E at the wall of skulls only looks at it');
  ok(cr.setSkull(p) === 'none' && l2.shut.has('crypt'), 'without his skull the gap takes nothing and the wall stays shut');
  p.bag.push(sk); w.take(); ok(cr.setSkull(p) === 'set' && !l2.shut.has('crypt') && !p.bag.some(t => t.what === 'gskull') && cr.state.doorAt === w.time, 'his skull set in the gap, it opens, and the skull stays in the wall');
  ok(w.take().some(e => e.type === 'dust' && e.shake && e.who === p.id), 'and the vault shakes its sand down on him'); }
{ const copy = C.create(map, { above: true, game: 5 }); copy.join(); copy.load(w.save()); ok(!copy.levels[2].shut.has('crypt') && copy.crown.state.door, 'an opened bone door is saved and shared'); }
{ const ts = f3.things.filter(t => t.what === 'torch'), d = ts.map(t => l2.dist(t.x, t.y));
  ok(ts.length === 4 && d.every(v => v > .14 && v < .5) && ts.every(t => t.light && t.light.r >= 4.3), `a torch in each corner of the crypt, against the walls and lighting past the middle (${d.map(v => v.toFixed(2)).join(', ')} m)`); }
const toTomb = reach(l2, [151, 342], [[f3.crypt.x, f3.crypt.y]]);
ok(toTomb[0] < 1.6, `the tomb can be walked to from the shaft (${toTomb[0].toFixed(1)} m)`);
Object.assign(p, { x: f3.crypt.x - B.nx * .8, y: f3.crypt.y - B.ny * .8 });   // beside the coffin: it answers only from there
// "it shows an animation of you pushing it and it sliding off", "your character grabs it and puts it in his bag"
const wait = s => { for (let n = 0; n < s * 60; n++) w.tick(1 / 60, { mx: 1, my: 0, pace: 'walk' }); };
{ ok(w.nearby(p).what === 'lid' && w.use(p) === 'lid' && p.act && p.act.k === 'push', 'he pushes the lid off with both hands');
  const at = [p.x, p.y]; wait(.5); ok(p.x === at[0] && p.y === at[1] && p.act, 'and stands to it while he pushes'); wait(1.5); ok(!p.act, 'then he is free'); }
ok(w.nearby(p).what === 'crown' && w.use(p) === 'crown' && p.act.k === 'grab' && p.bag.some(t => t.what === 'crown'), 'the crown is taken, grabbed and put in the pack');
/* Ric, 2026-12-08: taking the crown is not a boss fight. The torches still die, the King stays lying in his coffin, and
   nothing is sent after the crown: "the final challenge to be finding your way out". Looking at him is a choice, once a
   crown, and he answers it as a wall dead: the skeleton's jump scare, its sprite and blows, inside the crypt only. */
const coffin = f3.things.find(t => t.what === 'coffin'), king = () => w.mobs.state.bones.filter(o => o.key === 'crypt' || o.key === 'king' || o.king);
ok(!king().length && !coffin.king, 'taking it wakes nobody, and he still lies in the coffin');
ok(w.nearby(p) && w.nearby(p).what === 'king', 'with the crown gone, E: inspect the skeleton is offered');
{ const ts = f3.things.filter(t => t.what === 'torch'); const was = w.mobs.state.bones.length; let out = 0, bonesEver = 0, hurt = 0;
  wait(2); ok(ts.some(t => t.doused) && ts.some(t => !t.doused), 'the torches go out one at a time');
  wait(5.5); ok(ts.every(t => t.doused) && !w.lights(p).some(l => ts.some(t => t.x === l.x && t.y === l.y)), 'then all four are out, and give no light');
  for (let n = 0; n < 60 * 90; n++) { const hp = p.hp; w.tick(1 / 60, {}); const ev = w.take(); out += ev.filter(e => /^king(out|sees|near|climbs|rungs|takes)$/.test(e.type) || e.type === 'closeup').length; bonesEver = Math.max(bonesEver, w.mobs.state.bones.length - was); if (p.hp < hp) hurt++; }
  ok(!king().length && !bonesEver && !out && !hurt && !coffin.king && cr.state.king === false, 'a minute and a half in the dark with the crown: nothing gets up, nothing comes, nothing is spawned'); }
{ const copy = C.create(map, { above: true, game: 777 }); copy.join(); copy.load(w.save()); const cp = copy.players[0];
  ok(copy.nearby(cp) && copy.nearby(cp).what === 'king', 'a save keeps the choice to look open'); }
// he answers whoever looks: the woken skull's close-up every time (even for somebody the wall dead showed it to), then out of the coffin
p.faces = [15]; p.hp = 1;
{ ok(w.use(p) === 'king', 'E on the skeleton'); const ev = w.take(), k = king();
  ok(ev.some(e => e.type === 'closeup' && e.n === 15 && e.who === p.id) && ev.some(e => e.type === 'walls' && e.who === p.id), "the skeleton's own jump scare plays, even seen before");
  ok(k.length === 1 && k[0].key === 'crypt' && !k[0].king && k[0].phase === 'out' && k[0].level === 2, 'one skeleton, the ordinary wall dead, climbing out of the coffin');
  ok(Math.hypot(k[0].x - coffin.x, k[0].y - coffin.y) < 1.4, 'over the coffin\'s far side');
  ok(coffin.king && cr.state.king, 'and the coffin is empty while he is up');
  ok(!w.nearby(p) || w.nearby(p).what !== 'king', 'once a crown: there is nothing left to inspect');
  ok(w.use(p) !== 'king' && king().length === 1, 'and pressing E again wakes nobody else'); }
// multiplayer: a copy loaded mid-encounter steps to exactly the same place
{ const copy = C.create(map, { above: true, game: 777 }); copy.join(); copy.load(w.save()); const k1 = king()[0], k2 = copy.mobs.state.bones.find(o => o.key === 'crypt');
  for (let n = 0; n < 60 * 3; n++) { w.tick(1 / 60, {}); copy.tick(1 / 60, {}); } w.take(); copy.take();
  ok(k2 && k1.x === k2.x && k1.y === k2.y && k1.phase === k2.phase && p.hp === copy.players[0].hp, 'the woken King is the same on every copy of the world'); p.hp = 1; }
// "when you get damaged you need to be able to run away from the skelitons. like 1 sec between hits": the wall dead's rules
{ const k = king()[0], hits = []; let fast = 0;
  for (let n = 0; n < 60 * 6; n++) { const hp = p.hp, x = k.x, y = k.y, top = w.topSpeed(p); w.tick(1 / 60, {}); w.take(); if (p.hp < hp) hits.push(w.time); if (k.phase === 'walk') fast = Math.max(fast, Math.hypot(k.x - x, k.y - y) * 60 / top); if (p.dead) break; p.hp = Math.max(p.hp, .5); }
  ok(hits.length >= 2, `he pursues and strikes like any skeleton (${hits.length} blows in 6 s)`);
  ok(hits.every((t, i) => !i || t - hits[i - 1] >= w.mobs.MOBS.walls.gap - 1e-9), 'never twice inside the wall dead\'s gap');
  ok(fast > .4 && fast <= .5 + 1e-6, `and never faster than half of what the man can run (${(fast * 100).toFixed(0)}%)`);
  const hit = w.mobs.struck(p, (x, y) => Math.hypot(x - k.x, y - k.y) < .01, { harm: .25 });
  ok(hit.includes('bones') && k.phase === 'down' && king().length === 1, 'one swing knocks him down, and does not kill him');
  // killed, he stays where he fell and his coffin stays empty (Ric, 2026-12-20: "make it so you can kill them"); on a copy, he is still wanted below
  const d = C.create(map, { above: true, game: 777 }); d.join(); d.load(w.save()); const kk = d.mobs.state.bones.find(o => o.key === 'crypt'), r = d.players[0];
  for (let n = 0; n < 3; n++) { kk.phase = 'walk'; d.mobs.struck(r, (x, y) => x === kk.x && y === kk.y, { harm: .25 }); }
  const at = [kk.x, kk.y]; for (let n = 0; n < 60 * 20; n++) d.tick(1 / 60, {});
  const box = d.levels[2].Q.crown().find(f => f.n === 3).things.find(t => t.what === 'coffin');
  ok(kk.phase === 'dead' && kk.x === at[0] && kk.y === at[1] && box.king, 'killed, the King lies where he fell and his coffin stays empty'); }
// run: he stops at the crypt's edge, loses you, walks back and lies down again; he never leaves the crypt or the floor
{ const door = l2.Q.crown().find(f => f.n === 4).things[0], k = king()[0]; p.hp = 1;
  Object.assign(p, { x: door.x + Math.cos(door.a) * .7, y: door.y + Math.sin(door.a) * .7 }); ok(!cr.inCrypt(2, p.x, p.y), 'outside the crypt, by the bone door');
  let left = false, hurt = 0, gone = null;
  for (let n = 0; n < 60 * 40 && gone == null; n++) { w.tick(1 / 60, {}); if (w.take().some(e => e.type === 'hurt' && e.who === p.id && e.share === w.mobs.MOBS.walls.harm)) hurt++; /* his 20 only: the thing may find a man standing out there, and hits for 36 */ if (!king().length) gone = w.time; else if (k.level !== 2 || !cr.inCrypt(2, k.x, k.y)) left = true; }
  ok(gone != null && !left && !hurt, 'he never follows out of the crypt, and with nobody in it he goes back');
  ok(!coffin.king, 'and lies in his coffin again');
  for (let n = 0; n < 60 * 20; n++) w.tick(1 / 60, {}); w.take(); ok(!king().length && !w.nearby(p), 'he does not come back for the crown'); }
w.goUp(p, 'left');
ok(cr.state.won && cr.state.won.by === 0, 'carried out, it is won');
// somebody who takes the crown after all of it was found is given every paper the team found (Ric, 2026-12-09: "give late joiners all the papers too")
{ const late = w.join(), had = cr.state.found.map(f => f.what + (f.n || '')).sort().join();
  ok(had === 'note,piece1,piece2,piece3,scrap', `the team's found papers are recorded (${had})`);
  ok(cr.prize(late, 'crown', 'aid') && cr.ready(late), 'a late teammate takes the crown as an aid');
  const of = k => late.bag.filter(t => t.what === k), lateNote = of('note')[0];
  ok(of('letter').length === 1 && of('confession').length === 1 && of('scrap').length === 1 && lateNote && [1, 2, 3].every(n => of('piece').filter(t => t.n === n).length === 1), 'he has his own letter and confession, the note, the poem and all three pieces, one of each');
  ok(lateNote && lateNote.done && Object.keys(lateNote.typed).length === Object.keys(p.bag.find(t => t.what === 'note').typed).length && lateNote !== p.bag.find(t => t.what === 'note'), 'the note already decoded comes to him decoded, his own copy (2026-12-11: until then blank, for his own cipher work)');
  ok(of('piece').find(t => t.n === 3).skull && !late.bag.some(t => ['gskull', 'candle', 'crown'].includes(t.what)), 'only papers come: no skull, candle or crown');
  ok(!cr.ready(late) && of('note').length === 1 && of('piece').length === 3, 'and readying again gives nothing more');
  { const lead = p.bag.find(t => t.what === 'confession').lines, mine = of('confession')[0].lines, team = cr.state.lines;
    ok(['wall', 'note', 'plaque', 'chest', 'map'].every(k => team.includes(k)) && team.every(k => mine.includes(k)) && lead.every(k => mine.includes(k)), `his confession carries every line the team earned (${mine.join(', ')}; Ric, 2026-12-09: "give them the confession lines too")`); }
  { late.out = false; late.level = p.level; const n0 = late.bag.length;
    ok(['letter', 'confession', 'note', 'scrap', 'piece'].every(k => !w.putDown(late, of(k)[0].id)) && late.bag.length === n0, 'none of the Crown\'s papers can be put down'); late.out = true;
    const pg = w.stow(late, 'page'); late.out = false; ok(w.putDown(late, pg.id), 'a torn sketchbook page still can'); late.out = true; }
  const w5 = C.create(map, { above: true, game: 5 }); w5.join(); w5.join(); w5.load(w.save()); ok(w.save() === w5.save(), 'a save taken here loads into the same world'); }

// Walked, not flooded: in through the slab, across the room, down on his belly under the bones, and on to the cellar
{ const w4 = C.create(map, { above: true, game: 12 }), r = w4.me, c4 = w4.crown; c4.prize(r, 'crown', 'lead'); c4.ready(r); w4.goDown(r, w4.entrances[0].id);
  const L = w4.levels[1], F = L.Q.crown().find(f => f.n === 2), B2 = F.A, V = (u, v) => [B2.x + B2.nx * u + B2.dx * v, B2.y + B2.ny * u + B2.dy * v];
  const at = c4.spots({ level: 1, out: false }).find(o => o.what === 'plaque'); Object.assign(r, { level: 1, x: at.x, y: at.y, climb: 0 }); c4.press(r, c4.STREET.indexOf(c4.state.a.man));
  let crawled = false; for (const [gx, gy] of [V(1.5, 0), V(4.5, .6), V(7, .9), V(12, .9), V(18, 2.4), V(24.2, 4)]) for (let n = 0; n < 4800; n++) { const dx = gx - r.x, dy = gy - r.y, d = Math.hypot(dx, dy); if (d < .3) break; w4.tick(1 / 120, { mx: dx / d, my: dy / d, look: Math.atan2(dy, dx), pace: 'walk' }); crawled = crawled || r.crawl; }
  const e = V(24.2, 4); ok(crawled && !r.crawl && Math.hypot(r.x - e[0], r.y - e[1]) < .5, 'walked from the plaque through the room, crawled under the bones and stood up again on the way to the cellar'); }

// Dying keeps the papers: the dead keep everything the team shares (RULES.kept; Ric, 2026-12-09: "notes and papers shouldnt drop because everyone gets them")
const w3 = C.create(map, { above: true, game: 9 }), r = w3.me; w3.crown.prize(r, 'crown', 'lead'); w3.crown.ready(r); w3.goDown(r, w3.entrances[0].id); w3.hurt(r, 2, 0);
ok(r.bag.filter(t => t.what === 'confession').length === 1 && !w3.items(0, r.x, r.y, 2).some(o => o.what === 'confession'), 'a dead player keeps his confession, and none is left on the floor');
{ const g = C.create(map, { above: true, game: 9 }), d = g.me; g.crown.prize(d, 'crown', 'lead'); g.crown.ready(d); g.goDown(d, g.entrances[0].id);
  const xy = g.settle(g.levels[1], ...g.levels[1].Q.crown().find(f => f.n === 2).chest) || [0, 0]; Object.assign(d, { level: 1, x: xy[0], y: xy[1], climb: 0 });
  const note = g.stow(d, 'note', { typed: { 3: 'R' } }), map2 = g.stow(d, 'gmap', { lined: true }); g.stow(d, 'piece', { n: 1 }); g.stow(d, 'scrap'); g.stow(d, 'gskull'); g.stow(d, 'crown'); g.hurt(d, 2, 0);
  const lying = g.items(1, d.x, d.y, 3).map(o => o.what);
  ok(['letter', 'confession', 'note', 'gmap', 'piece', 'scrap'].every(k => d.bag.some(t => t.what === k)) && d.bag.includes(note) && note.typed[3] === 'R' && map2.lined && !lying.some(k => ['note', 'gmap', 'piece', 'scrap', 'confession', 'letter'].includes(k)), 'dead on floor 2, he keeps every paper: the note with its cipher progress, the lined-up map, the pieces and the poem (Ric, 2026-12-09: "notes and papers shouldnt drop")');
  ok(lying.includes('gskull') && lying.includes('crown') && !d.bag.some(t => ['gskull', 'crown'].includes(t.what)), 'the third man\'s skull and the crown still drop where he fell'); }

/* The starting papers, once each, and the poem from Rue d'Enfer's chest for the whole crown team (2026-12-09). In a
   playtest an aid going in handed the lead a second letter and confession with fresh ids (`ready` packed them, and
   `pack` shares papers), and a player who died before the chest was opened, after taking the poem, or who came to the
   prize after it was emptied, could not get the poem's clue: the confession and the poem were dropped where he fell,
   and the chest is never refilled. */
{ const g = C.create(map, { above: true, game: 31 }), c = g.crown, L = g.me, B = g.join(), id = g.entrances[0].id, a3 = c.state.a;
  const n = (q, what) => q.bag.filter(t => t.what === what).length, conf = q => q.bag.find(t => t.what === 'confession');
  const once = q => n(q, 'letter') === 1 && n(q, 'confession') === 1;
  const run = s => { for (let k = 0; k < s * 30; k++) g.tick(1 / 30, {}); };
  const back = q => { for (let k = 0; k < 600 && !q.out; k++) g.tick(1 / 30, {}); return g.goDown(q, id); };
  const l1 = g.levels[1], f2 = l1.Q.crown().find(f => f.n === 2); let plaque = null;
  const onFloor2 = q => { const xy = g.settle(l1, plaque.x, plaque.y) || [plaque.x, plaque.y]; Object.assign(q, { level: 1, x: xy[0], y: xy[1], climb: 0, squeeze: false, vx: 0, vy: 0 }); };
  const candles = () => g.players.reduce((k, q) => k + n(q, 'candle'), 0) + g.items(1, f2.chest[0], f2.chest[1], 400).filter(o => o.what === 'candle').length;
  c.prize(L, 'crown', 'lead'); c.prize(B, 'crown', 'aid'); const cells0 = n(B, 'cells'); plaque = c.spots({ level: 1, out: false }).find(o => o.what === 'plaque');
  c.ready(L); c.ready(B);
  ok(once(L) && once(B), `the lead and the aid each hold one letter and one confession after the aid goes in (lead ${n(L, 'letter')}/${n(L, 'confession')}, aid ${n(B, 'letter')}/${n(B, 'confession')})`);
  ok(!c.ready(B) && once(B) && n(B, 'cells') === cells0 + 1, 'readying again gives nothing: one set of extra batteries a player');
  g.goDown(L, id); g.goDown(B, id); run(4);
  // the aid dies on floor 2 before the chest is opened
  onFloor2(B); g.hurt(B, 2, 0);
  ok(B.dead > 0 && n(B, 'confession') === 1 && n(B, 'letter') === 1, 'dead on floor 2 before the poem is found, he keeps his confession and letter');
  ok(!g.items(1, B.x, B.y, 3).some(o => ['confession', 'letter'].includes(o.what)), 'and neither is left on the floor');
  // the lead opens the plaque and empties the chest
  Object.assign(L, { level: 1, x: plaque.x, y: plaque.y, climb: 0 }); ok(c.press(L, c.STREET.indexOf(a3.man)) === 'right', 'the lead opens Rue d\'Enfer');
  const chest = l1.around(...f2.chest, 1).find(o => o.id === '1:crown:chest'), cb = g.box(chest);
  Object.assign(L, { x: chest.x - f2.A.nx * .8, y: chest.y - f2.A.ny * .8 }); L.into = chest; cb.shown = cb.slots.length;
  for (let k = 0; k < cb.slots.length; k++) if (cb.slots[k]) g.grab(L, k); L.into = null; const c0 = candles();
  const poemId = L.bag.find(t => t.what === 'scrap').id;
  ok(cb.slots.every(t => !t) && conf(L).lines.includes('chest'), 'the lead has the poem, and its line on his confession');
  ok(n(B, 'scrap') === 1 && B.bag.find(t => t.what === 'scrap').id === poemId && conf(B).lines.includes('chest'), 'the dead aid has it too, and its line is copied into his kept confession');
  ok(back(B) && n(B, 'scrap') === 1 && conf(B).lines.includes('chest') && once(B), 'and going in again he still has one poem, one letter and one confession');
  // the lead dies on floor 2 after taking it
  onFloor2(L); g.hurt(L, 2, 0);
  ok(n(L, 'scrap') === 1 && n(L, 'confession') === 1 && conf(L).lines.includes('chest'), 'dead after taking the poem, he keeps it and its line');
  ok(!g.items(1, L.x, L.y, 3).some(o => ['scrap', 'piece'].includes(o.what)) && L.bag.some(t => t.what === 'piece' && t.n === 2), 'no poem or map piece is left on the floor: he keeps the piece too');
  ok(cb.slots.every(t => !t) && candles() === c0, `the chest stays empty and no candle is made (${candles()} of ${c0})`);
  ok(back(L) && n(L, 'scrap') === 1 && conf(L).lines.includes('chest') && once(L) && L.bag.filter(t => t.what === 'piece' && t.n === 2).length === 1 && candles() === c0, 'going in again he has the poem and its line, one copy of the piece, and no candle he did not pick up');
  // somebody comes to the prize after the chest was emptied
  const T = g.join(); ok(c.prize(T, 'crown', 'aid') && c.ready(T), 'a late teammate takes the crown as an aid');
  ok(once(T) && n(T, 'scrap') === 1 && T.bag.find(t => t.what === 'scrap').id === poemId && conf(T).lines.includes('chest'), 'he is handed the poem with his own letter and confession, its line on it');
  ok(once(L) && once(B), 'and nobody else is given a second letter or confession');
  ok(!T.bag.some(t => t.what === 'candle') && T.bag.filter(t => t.what === 'piece' && t.n === 2).length === 1 && cb.slots.every(t => !t) && candles() === c0, 'the chest is not refilled: he gets a copy of its map piece, as a paper, and no candle');
  { const g2 = C.create(map, { above: true, game: 31 }); g2.join(); g2.join(); g2.load(g.save()); ok(g2.save() === g.save(), 'a save taken here loads into the same world'); }
  // a save from before the fix: the duplicates `ready` made, and a poem dropped where its carrier fell, the chest empty
  { const s = JSON.parse(g.save()); delete s.crown.poem;
    const lc = s.players[0].bag.find(t => t.what === 'confession'); lc.lines = ['wall'];
    s.players[0].bag.push({ id: 'tdup1', what: 'letter' }, { id: 'tdup2', what: 'confession', lines: ['note', 'wall', 'plaque'], man: a3.man }, { id: 'tnote', what: 'note', typed: { 3: 'R', 7: 'E' } });
    s.players[0].bag = s.players[0].bag.filter(t => t.what !== 'scrap');
    const g3 = C.create(map, { above: true, game: 31 }); g3.join(); g3.join(); g3.load(JSON.stringify(s)); const P = g3.players[0], pc = P.bag.find(t => t.what === 'confession');
    ok(once(P) && pc.id === lc.id && ['wall', 'note', 'plaque'].every(k => pc.lines.includes(k)) && P.bag.find(t => t.what === 'note').typed[3] === 'R' && P.bag.find(t => t.what === 'note').typed[7] === 'E', `an old save's duplicate confession is merged into the first, keeping every line (${pc.lines.join(', ')}), and cipher progress is untouched`);
    ok(g3.crown.state.poem === poemId, 'an old save with the chest emptied records the poem under the id a teammate holds');
    g3.tick(1 / 30, {}); ok(P.bag.filter(t => t.what === 'scrap').length === 1 && pc.lines.includes('chest'), 'and the next step hands it back, with its line'); }
}

// Render the actual screens: a lost row/count or a missing skull image made this puzzle unusable in play.
{
  const root = {}, events = {}, el = { addEventListener(k, f) { events[k] = f; }, querySelector: () => ({ dataset: {} }), querySelectorAll: () => [] }; let reading = 0, typed, back;
  new Function('self', 'document', readFileSync(new URL('../draw/crown.js', import.meta.url), 'utf8'))(root, { activeElement: null });
  const screens = root.CatacombsCrownScreens(el, { world: () => w, act(name, args, done) { typed = [name, args]; if (done) done(); }, reading(n) { reading = n; }, closed(toPack) { back = toPack; } });
  const conf = p.bag.find(t => t.what === 'confession'); screens.read(conf); screens.read(note);
  ok(reading === 2 && (el.innerHTML.match(/class="cr-reader"/g) || []).length === 2 && el.innerHTML.includes('Cipher key') && el.innerHTML.includes(`data-note="${note.id}"`), 'the confession key and cipher can be open together');
  const letter = p.bag.find(t => t.what === 'letter'); screens.read(letter);
  ok(screens.count === 2 && el.innerHTML.includes('Cipher key') && !el.innerHTML.includes(`data-note="${note.id}"`), 'a third paper replaces the second, keeping the first clue and a maximum of two');
  screens.read(note);
  ok(!el.innerHTML.includes('A paper covered in small shapes, some with dots.'), 'the cipher page has no unwanted description');
  events.input({ target: { dataset: { cell: '2', note: note.id }, value: 'R' } });
  ok(typed[0] === 'cipher' && typed[1][0] === note.id && typed[1][1] === 2, 'typing in a paired cipher uses that paper\'s own item ID');
  screens.limit(1);
  ok(screens.count === 1 && el.innerHTML.includes('Cipher key') && !el.innerHTML.includes(`data-note="${note.id}"`), 'opening a map or book leaves only the first note, for two open items in total');
  screens.read(note);
  ok(!el.innerHTML.includes('data-readclose'), 'the paired view has one close action instead of separate paper buttons');
  events.click({ target: { closest: () => ({ dataset: { x: 'close' } }) } });
  ok(reading === 0 && screens.count === 0 && el.hidden && back === true, 'closing the papers puts both away and asks to return to the backpack');
  screens.show('wall');
  ok((el.innerHTML.match(/data-skull=/g) || []).length === 65 && (el.innerHTML.match(/of 13/g) || []).length === 65, 'the skull wall renders all five rows of 13, with a count on every target');
  ok(el.innerHTML.includes('5 rows · 13 skulls in each row') && el.innerHTML.includes(a.countSaid) && el.innerHTML.includes(a.rowSaid), 'the wall states the row length and keeps the carried confession visible');
  ok(!/cr-row-num|cr-edge/.test(el.innerHTML), 'the numbers are in the picture, under the skulls, and the rows have none');
  { // a letter with no shape was cut as an E, so the plaque read THE FIRST LETTER OF ER until 2026-12-24
    const small = readFileSync(new URL('../draw/crown.js', import.meta.url), 'utf8').split('const SMALL = {')[1].split('};')[0];
    ok([...cr.UNDER.replaceAll(' ', '')].every(c => new RegExp(`\\b${c}: \\[`).test(small)), 'every letter under the plaque has a shape to be cut in'); }
  { // the press (draw/skull-press.js): the cuts are the picture's, and every way a skull moves ends where it should
    const pr = {}; for (const f of ['skull-cuts.js', 'skull-press.js']) new Function('self', readFileSync(new URL('../draw/' + f, import.meta.url), 'utf8'))(pr);
    const { px, skulls } = pr.CatacombsSkullCuts, WAYS = pr.CatacombsSkullPress.WAYS;
    ok(skulls.length === 65 && skulls.every(([top, jaw, ...run], i) => { const xs = run.filter((v, q) => run[q | 1]), mid = (Math.min(...xs) + Math.max(...xs)) / 2;
      return Math.floor(mid / 32) === i % 13 && top + run.length / 2 <= 1217 / px && run.length / 2 > 25 && (!jaw || (jaw > top + 15 && jaw < top + run.length / 2)); }), 'each of the 65 skulls is cut out over its own press, its jaw inside it');
    const q = { from: .5, jaw: 1, side: 1 };
    ok(WAYS.wrong(90, q).d === -1 && WAYS.wrong(100, q).jaw > 0 && WAYS.wrong(431, q) === null && WAYS.wrong(431, { ...q, hard: true }) !== null, 'a wrong skull is shoved back out with its jaw clacking, longer the second time, and ends flush');
    ok(WAYS.right(0, q).d === .5 && WAYS.right(5000, q).d === 1 && [0, 200, 400, 600, 800].every((t, i, a) => !i || WAYS.right(t, q).d >= WAYS.right(a[i - 1], q).d), 'the right one only ever goes further in, and stays'); }
  const page = pageText();
  const webp = f => readFileSync(new URL('../draw/' + f, import.meta.url)), wallImage = webp('skull-wall-13.webp');
  ok(page.includes('url("../draw/skull-wall-13.webp") 0 0 / 100% 100% no-repeat') && !el.innerHTML.includes('<img') && wallImage.subarray(8, 12).toString() === 'WEBP', 'one continuous bone wall underlays all 65 transparent skull targets, without separate icon images');
  { // the presses' rows, in 1/32 of a skull, must add up to the picture, or a number would pick another row's skull
    const rows = [...page.matchAll(/\.cr-wall-fit \.cr-row:nth-of-type\(\d\) \{\s*--h: ([\d.]+)/g)].map(m => +m[1]), at = wallImage.indexOf('VP8 ');
    const wide = wallImage.readUInt16LE(at + 14) & 0x3fff, high = wallImage.readUInt16LE(at + 16) & 0x3fff;
    ok(rows.length === 4 && Math.abs((rows.reduce((a, b) => a + b, 52) / 32) / 13 - high / wide) < 0.001, 'the five rows of presses are exactly as tall as the picture'); }
  ok(webp('skull-wall.webp').subarray(8, 12).toString() === 'WEBP' && page.includes('url("../draw/skull-wall.webp") 0 0 / calc(var(--c) * 6) calc(var(--c) * 7.5) repeat-x'), 'the bone wall by the crypt keeps the plain art');
  { // a save from when a row was 24 long, its answer past the thirteenth: still solvable
    const old = JSON.parse(w.save()); old.crown.wall.open = false; Object.assign(old.crown.a, { count: 24, countSaid: 'by the two dozen', col: 23 });
    const v = C.create(map, { game: w.game }); v.load(JSON.stringify(old)); const b = v.crown.state.a;
    ok(b.col === 12 && b.count === 13 && b.countSaid === "by the baker's dozen", 'an old save counted past 13 is counted by the baker\'s dozen'); }
  { // the wall is the group's: somebody else's press moves the skull on your screen, and their right one opens yours
    const did = [], notes = { textContent: '' }, later = [], bones = { classList: { add() {}, remove() {} } }, sent = []; let done, opened = 0;
    const r2 = { CatacombsSkullPress: () => ({ press: (r, c) => (did.push(['in', r, c]), true), answer: (r, c, way, hard) => did.push([way, r, c, !!hard]) }) }, on2 = {};
    const el2 = { addEventListener(k, f) { on2[k] = f; }, querySelector: s => s === '.cr-note' ? notes : s === '.cr-bones' ? bones : { classList: bones.classList }, querySelectorAll: () => [] };
    new Function('self', 'document', 'setTimeout', readFileSync(new URL('../draw/crown.js', import.meta.url), 'utf8'))(r2, { activeElement: null }, f => later.push(f));
    const s2 = r2.CatacombsCrownScreens(el2, { world: () => w, act(name, args, f) { sent.push(args); done = f; }, niche() { opened++; } }), hit = (r, c) => on2.click({ target: { closest: () => ({ dataset: { skull: r + ',' + c } }) } });
    s2.skullPressed({ row: 1, col: 1, r: 'wrong', n: 1 }); ok(!did.length, 'with the wall not open, a press shows nothing');
    s2.show('wall'); s2.skullPressed({ row: 2, col: 7, r: 'wrong', n: 2 });
    ok(JSON.stringify(did) === '[["in",2,7],["wrong",2,7,true]]' && /harder/.test(notes.textContent), 'another player\'s wrong skull goes in and is shoved out on your wall too');
    hit(0, 3); s2.skullPressed({ row: 4, col: 9, r: 'right', n: 0 }); done('open');
    ok(did.some(d => d.join() === 'right,4,9,false') && did.at(-1).slice(0, 3).join() === ',0,3' && s2.showing === 'wall' && !opened, 'their right one sinks in on your wall, and your own late press only comes back out');
    hit(0, 4); ok(sent.length === 1, 'nothing more can be pressed while it opens');
    later.forEach(f => f()); ok(opened === 1 && s2.showing === null, 'then the slot opens for you, though you did not find it'); }
  p.bag = p.bag.filter(t => t.what !== 'confession'); screens.show('wall');
  ok(!el.innerHTML.includes('Your confession:'), 'a player without the confession is not given its clue');
  screens.show('crown', null);
  ok(el.innerHTML.includes('class="cr-pic') && el.innerHTML.includes('data-pic="crown"'), 'the crown screen displays the designed crown');
  // out with the crown, the award opens on Garnier's last letter, Ric's three lines, and a scrap to turn the page (2026-12-10)
  screens.show('award', { all: [0], alive: [0], by: 0, at: 60 });
  ok(el.innerHTML.includes('Your money has been sent to you.') && el.innerHTML.includes('<p>Keep it.</p>') && el.innerHTML.includes('data-x="awnext"') && !el.innerHTML.includes('class="cr-close"'), 'the award opens on the last letter, turned by a scrap, not a button');
  // the scrap from Rue d'Enfer's chest is called the Poem wherever it is read (2026-12-09); its id and kind stay `scrap`
  screens.read({ id: 'poem', what: 'scrap' });
  ok(el.innerHTML.includes('aria-label="The Poem"') && el.innerHTML.includes('<h2>The Poem</h2>') && !el.innerHTML.includes('The scrap') && cr.RIDDLE.every(l => el.innerHTML.includes(l)), 'the poem reads as "The Poem", with all four lines');
  { const src = readFileSync(new URL('../draw/papers.js', import.meta.url), 'utf8') + readFileSync(new URL('../draw/crown.js', import.meta.url), 'utf8'); ok((src.match(/scrap: "The Poem"/g) || []).length === 3 && !src.includes('"The scrap"'), 'the Notebook, the chest\'s slots, the reading view and the sheaf all name it "The Poem"'); }
}

// Ric, 2026-12-04: "Make an animation for them to stand with the map". With the map open he stands holding it (`read`),
// and the pack stays on his back; with the pack open it comes off as before. Drawn from what is shared (`busy`, `paper`).
{ const w5 = C.create(map, { above: true, game: 4 }), r = w5.me; w5.goDown(r, w5.entrances[0].id); r.climb = 0;
  const hold = (busy, paper) => { r.paper = paper; for (let n = 0; n < 120; n++) { r.busy = busy; w5.tick(1 / 120, { mx: 0, my: 0, look: 0, busy }); } };
  hold(true, 'map'); ok(r.read > .99 && r.pack < .01, 'with the map open he stands holding it, his pack on his back');
  hold(false, null); ok(r.read < .01, 'put away, he lets it go');
  hold(true, 'pack'); ok(r.read === 0 && r.pack > .99, 'with the pack open the pack comes off instead');
  const root = {}; new Function('self', readFileSync(new URL('../draw/person2d.js', import.meta.url), 'utf8'))(root);
  ok(/read/.test(readFileSync(new URL('../draw/person2d.js', import.meta.url), 'utf8')) && typeof root.CatacombsPerson.Painter === 'function', 'the drawing knows the pose'); }

// Found 2026-12-09: the map put together and taken apart used to hand everybody else a new map or three new pieces each
// time; a lost connection won the crown from floor 3; a quit carried it out and back down to floor 1; and the third
// man's skull, left behind, was gone when his search refilled, so the bone door could never open.
{ const w6 = C.create(map, { above: true, game: 777 }), r = w6.me, s = w6.join(), c6 = w6.crown, Multi6 = Multi.actions(w6);
  c6.prize(r, 'crown', 'lead'); c6.prize(s, 'crown', 'aid'); c6.ready(r); c6.ready(s);
  for (const n of [1, 2, 3]) r.bag.push({ id: 'pc' + n, what: 'piece', n });
  const count = (x, k) => x.bag.filter(t => t.what === k).length;
  for (let i = 0; i < 3; i++) { ok(c6.fit(r), 'fitted'); ok(c6.unfit(r, r.bag.find(t => t.what === 'gmap').id), 'and taken apart'); }
  ok(count(r, 'piece') === 3 && count(r, 'gmap') === 0 && count(s, 'piece') === 0 && count(s, 'gmap') === 1, `three rounds of fitting and taking apart give the others one map and nothing more (${count(s, 'gmap')} maps, ${count(s, 'piece')} pieces)`);
  c6.fit(r); ok(r.bag.find(t => t.what === 'gmap').id === s.bag.find(t => t.what === 'gmap').id, 'the map is one paper, under one id');
  // quitting and a lost connection leave the crown and the skull where he stood
  w6.goDown(s, w6.entrances[0].id); s.climb = 0; Object.assign(s, { level: 2 }); s.bag.push({ id: 'cr6', what: 'crown' }, { id: 'gs6', what: 'gskull' }, { id: 'rc6', what: 'candle', red: true, lit: true, left: .5 }); s.use = 'rc6';
  Multi6.leave(s);
  ok(s.out && !c6.state.won && !c6.state.alive.includes(s.id) && !s.bag.some(t => t.what === 'crown' || t.what === 'gskull'), 'a lost connection does not win the crown or carry it out');
  ok(['crown', 'gskull'].every(k => JSON.parse(w6.save()).dropped.some(d => d.what === k && d.level === 2)), 'the crown and the skull lie on floor 3 where he was');
  { const rc = JSON.parse(w6.save()).dropped.find(d => d.thing && d.thing.red);
    ok(rc && rc.level === 2 && !rc.thing.lit && rc.thing.left === .5 && !s.bag.some(t => t.red), 'and the red candle too, put out, with what it had left (Ric, 2026-12-17: "protect the red candle same way as skull and crown")'); }
  w6.goDown(r, w6.entrances[0].id); r.climb = 0; Object.assign(r, { level: 2 }); r.bag.push({ id: 'cr7', what: 'crown' });
  Multi6.up(r, 'quit'); ok(r.out && !c6.state.won && !r.bag.some(t => t.what === 'crown'), 'a quit from the menu leaves the crown down there too');
  // his piece taken and his skull left: a refill still holds the skull, and never a second piece
  const his6 = his, b6 = w6.box(his6);
  ok(b6.slots.map(t => t && t.what).join() === 'gskull,bone,piece', 'searched, he is his skull, a bone and the piece');
  Object.assign(r, { out: false, level: 1, x: his6.x + .4, y: his6.y, into: his6 }); b6.shown = 3; ok(w6.grab(r, 2) && c6.state.piece3, 'the piece taken, the skull left');
  Object.assign(r, { level: 0, into: null }); b6.quiet = -1e9; for (let n = 0; n < 600; n++) w6.tick(1 / 60, w6.players.map(() => ({ mx: 0, my: 0, look: 0 }))); w6.take();
  const b7 = w6.box(his6); ok(b7 !== b6 && b7.slots.map(t => t && t.what).join() === 'gskull,bone,bone', `refilled, his skull is still there and the piece is not (${b7.slots.map(t => t && t.what).join()})`);
  // Found by a second search the same day: the floor keeps 400 things, and a long game pushed a dropped crown or skull
  // off the end of it, so the bone door could never open
  Object.assign(r, { out: false, dead: 0, level: 2, into: null, climb: 0 });
  for (let n = 0; n < 450; n++) { r.bag.push({ id: 'bn' + n, what: 'bone' }); w6.putDown(r, 'bn' + n); }
  const floor6 = JSON.parse(w6.save()).dropped;
  ok(floor6.length <= 400 && ['crown', 'gskull'].every(k => floor6.some(d => d.what === k)) && floor6.some(d => d.thing && d.thing.red), `450 bones later the crown, the skull and the red candle still lie there (${floor6.length} things on the floor)`); }

// Found by the second search: the pieces are shared, so a teammate handed the map still held all three, and fitting them
// gave him a second map under the same id
{ const w8 = C.create(map, { above: true, game: 777 }), r = w8.me, s = w8.join(), c8 = w8.crown;
  c8.prize(r, 'crown', 'lead'); c8.prize(s, 'crown', 'aid'); c8.ready(r); c8.ready(s);
  for (const n of [1, 2, 3]) c8.got(r, w8.stow(r, 'piece', { n }));
  const count = (x, k) => x.bag.filter(t => t.what === k).length;
  ok(count(s, 'piece') === 3, 'the pieces one finds, everybody has');
  c8.fit(r); ok(count(s, 'gmap') === 1 && count(s, 'piece') === 3, 'one fits them: the others get the map and keep their pieces');
  ok(c8.fit(s) && count(s, 'gmap') === 1 && count(s, 'piece') === 0, `a teammate fitting his own puts the pieces away and still has one map (${count(s, 'gmap')})`); }

/* A lead whose connection goes passes the lead to the first who aids (2026-12-11): he used to lead it forever. */
{ const w = C.create(map, { game: 6 }), a = w.me, b = w.join(), c = w.join(); for (const q of [a, b, c]) q.out = false;
  const P = w.crown.state.prizes.crown; P.lead = b.id; P.aid = [c.id, a.id];
  w.goUp(b, 'gone'); ok(P.lead === c.id && !P.aid.includes(b.id) && P.aid.includes(a.id) && b.gone === true, `a lead who loses his connection hands it on (now ${P.lead})`); }
{ const w = C.create(map, { above: true, game: 7 }), a = w.me, b = w.join(), P = w.crown.state.prizes.crown; P.lead = a.id; P.aid = [b.id];
  Multi.actions(w).leave(a); ok(a.gone === true && P.lead === b.id, 'and so does one who goes while still up top'); }
{ const w = C.create(map, { above: true, game: 8 }), a = w.me, b = w.join(), c = w.join(), cr = w.crown, P = cr.state.prizes.crown;
  cr.prize(a, 'crown', 'lead'); cr.prize(b, 'crown', 'aid'); cr.prize(c, 'crown', 'aid');
  ok(cr.prize(c, 'crown', 'host') && P.lead === c.id && P.aid.join() === [a.id, b.id].join(), 'whoever hosts leads, and the one who led aids (Ric, 2026-12-11: "Whoever is host is leading")'); }

if (bad) { console.error(bad, 'failed'); process.exit(1); }
