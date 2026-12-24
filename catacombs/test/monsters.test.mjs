// The cast as Ric settled it on 2026-12-02 (TODO "In order" 2): who can be hurt, how much each takes, what each leaves,
// and what the ones who cannot be hurt do instead. The walk test plays most of them in the tunnels; this holds the
// numbers and the parts it does not reach: the thing's 500, cataphiles, the priest, the red one, the Choir, the
// Borrowed's pranks, the buried man's 300, the Cata Guide, and a swing that reaches nothing.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const R = C.RULES, only = m => (x, y) => x === m.x && y === m.y;
/* Somewhere open on a floor: a point with a clear line `far` m long from it. */
function open(g, L, far = 4) { const l = g.levels[L], e = L ? { x: 0, y: 0 } : g.entrances[0];
  for (let r = 0; r < 300; r += 2.3) for (let t = 0; t < 6.28; t += 1.3 / (1 + r)) { const x = e.x + Math.cos(t) * r, y = e.y + Math.sin(t) * r; if (l.dist(x, y) < .5 || (L && l.known(x, y))) continue; for (let a = 0; a < 6.28; a += .4) if (l.ray(x, y, a, far + .5) > far && l.ray(x, y, a + Math.PI, far + .5) > far) return { x, y, a }; }
  return null; }
const fresh = (L = 1) => { const g = C.create(map, { game: 4 }), p = g.me, o = open(g, L); Object.assign(p, { level: L, x: o.x, y: o.y, look: o.a, body: o.a, out: false, off: 60, hp: 1, dead: 0, lamp: true, charge: 1 }); p.scare = { due: Infinity }; p.uneasy = { due: Infinity }; return { g, p, M: g.mobs, MB: g.mobs.MOBS, o }; };

/* ---- health: the living have 100, everything is a share of 1 ---- */
{ const { M, MB } = fresh();
  ok(MB.cataphile.life === 1 && MB.acolyte.life === 1 && MB.priest.life === 1 && MB.buried.life === 3 && R.thingLife === 5, 'cataphiles, acolytes and the priest have 100, the buried man 300, the thing 500');
  ok(MB.swallower.harm === .25 && MB.swallower.fall === .1 && MB.swallower.inside === 5 && MB.lady.harm === .5 && MB.mare.miss === .5 && MB.mare.ride === .05, 'the swallower 25 and 10 for the fall after 5 s inside; the White Lady\'s throw 50; the Mare 50 for a miss, 5 a second riding');
  const G = M.GUIDE, cast = ['thing', 'seven', 'choir', 'priest', 'ankou', 'acolyte', 'hooded', 'buried', 'wax', 'washer', 'operator', 'voisin', 'lady', 'reader', 'swallower', 'red', 'wisp', 'hums'];
  ok(G && cast.every(k => typeof G[k] === 'string' && G[k].length > 8) && G.mare === null && G.borrowed === null, 'the Cata Guide has a line for each of the cast, and none yet for the Mare or the Borrowed');
  ok(/light/i.test(G.thing) && /sound|hear|quiet|noise/i.test(G.thing), `its line on the thing is about light and sound ("${G.thing}")`);
  ok(MB.swallower.keep.includes('map') && MB.swallower.keep.includes('sketchbook') && MB.swallower.keep.includes('notebook') && MB.swallower.keep.includes('guide'), 'the swallower never takes the map, the sketchbook, the notebook or the Cata Guide'); }

/* ---- skeletons: half your top speed, 50, and killed for good (Ric, 2026-12-20) ---- */
{ const { g, p, M, MB } = fresh(); M.rise(p, 'crown-wall', 1); const b = M.state.bones[0];
  ok(MB.walls.slower === .5 && MB.walls.life === .5 && b, 'a skeleton has 50 and goes at half of what you can run');
  const hit = harm => { b.phase = 'walk'; return M.struck(p, only(b), { harm }).includes('bones'); };
  for (let k = 0; k < 2; k++) hit(.2); ok(b.phase === 'down', 'two hits of a knife and it still puts itself back together');
  g.load(g.save()); const c = M.state.bones[0]; ok(Math.abs(c.hp - .1) < 1e-9, 'what it took is kept in a saved game');
  g.take(); c.phase = 'walk'; M.struck(p, only(c), { harm: .2 }); ok(c.phase === 'dead' && g.take().some(e => e.type === 'bonesdie'), 'the third kills it');
  Object.assign(p, { x: c.x + .4, y: c.y, hp: 1 }); const at = [c.x, c.y]; for (let k = 0; k < 60 * 10; k++) g.tick(1 / 60, {});
  ok(c.phase === 'dead' && c.x === at[0] && c.y === at[1] && !M.struck(p, only(c), { harm: 1 }).includes('bones'), 'it does not get up, move, or take another hit');
  // Ric, 2026-12-20: "make them hit for 20", and "if you get far enough away from them they despawn"
  M.rise(p, 'crown-wall', 1); const e = M.state.bones.find(o => o.phase !== 'dead'); let took = 0;
  ok(e, 'another comes out');
  // the skull wall's go for nobody off floor 1, so this one is given the ground he stands on
  const D = g.levels[p.level].Q.district(p.x, p.y); e.key = p.level + ':' + D.I + ',' + D.J;
  for (let k = 0; k < 60 * 20 && !took; k++) { Object.assign(e, { phase: 'walk', x: p.x + .3, y: p.y }); const hp = p.hp; g.tick(1 / 60, {}); took = hp - p.hp; }
  ok(MB.walls.lose === 20 && MB.walls.harm === .2 && Math.abs(took - .2) < .01, `it hits for 20 (${(took * 100).toFixed(1)})`);
  const holes = M.state.holes.length; p.hp = 1;
  Object.assign(e, { phase: 'walk', rest: 99, halt: 99, x: p.x + MB.walls.lose - .5, y: p.y }); g.tick(1 / 60, {}); ok(M.state.bones.includes(e), 'inside 20 m it is still after you');
  Object.assign(e, { x: p.x + MB.walls.lose + .5 }); g.tick(1 / 60, {});
  ok(!M.state.bones.includes(e) && M.state.holes.length === holes - 1 && M.state.bones.includes(c), 'past 20 m from everybody it is gone, its hole with it, and the killed one still lies there'); }

/* ---- acolytes are parked while the Crown's encounter mix is tested ---- */
{ const { g, p, M, MB } = fresh(), seat = M.seat();
  const districts = Object.entries(seat).filter(([name, own]) => name.startsWith('acolyte') && own);
  ok(districts.some(([name]) => name.includes('~')), 'acolyte copies keep their districts');
  for (const [, own] of districts) { Object.assign(p, { x: own.x, y: own.y, level: own.level }); g.tick(1 / 60, {}); }
  if (MB.acolyte.off) {
    ok(M.state.acolytes.length === 0 && M.state.niches.length === 0, 'no acolyte spawns in any of its original or copied districts');
    const [name, own] = districts[0];
    M.state.acolytes.push({ name, level: own.level, x: own.x, y: own.y });
    M.state.niches.push({ level: own.level, x: own.x, y: own.y, t: g.time, out: 0 });
    g.load(g.save());
    ok(M.state.acolytes.length === 0 && M.state.niches.length === 1, 'loading an old save removes its acolytes and keeps their lit candles');
    M.state.niches[0].t = g.time - MB.acolyte.burn - 601;
    g.tick(1 / 60, {});
    ok(M.state.acolytes.length === 0 && M.state.niches.length === 0, 'old candles expire and acolytes stay gone');
  }
}

/* ---- the thing: 500 kept between fights; 100 in one fight drives it off; killed, it is gone for whoever killed it ---- */
{ const { g, p } = fresh(), T = g.thing, q = g.join(), far = g.join(); Object.assign(q, { level: p.level, x: p.x + 1, y: p.y, out: false }); Object.assign(far, { level: 0, x: 0, y: 0, out: false });
  const meet = () => { T.mode = 'gone'; return g.place(p); };
  ok(meet(), 'the thing comes'); g.take();
  ok(!g.wound(p, .8) && T.mode !== 'gone' && T.wounds === .8, 'four fifths of 100 in a fight and it stays');
  ok(g.wound(p, .2) && T.mode === 'gone' && g.take().some(e => e.type === 'drove'), 'the rest of 100 and it is driven off');
  meet(); ok(Math.abs(T.wounds - 1) < 1e-9 && !T.bout, 'and what it took is kept for the next fight');
  let n = 0; while (!p.thingDead && n++ < 10) { if (T.mode === 'gone') meet(); g.wound(p, 1); } const ev = g.take();
  ok(p.thingDead && ev.some(e => e.type === 'thingdies') && n === 4, `${n} more fights of 100 and it is dead (500 in all)`);
  ok(q.thingDead && !far.thingDead, 'gone for good for whoever killed it and anyone with them, not for a friend far off');
  T.mode = 'gone'; ok(!g.place(p) && !g.place(q), 'the scare clock never brings it to them again');
  Object.assign(far, { level: p.level, x: p.x, y: p.y }); let met = false; for (let k = 0; k < 20 && !met; k++) { far.look = k; met = g.place(far); } ok(met, 'but the friend who was not there can still meet it'); }

/* ---- on floor 3, it can be driven off even if it cannot get out of the beam, and it can give up while it still hears you ---- */
function thirdFloorThing() {
  const { g, p, o } = fresh(2), T = g.thing, x = p.x + Math.cos(o.a) * 2, y = p.y + Math.sin(o.a) * 2;
  Object.assign(T, { mode: 'stalk', level: p.level, after: p.id, x, y, sx: p.x, sy: p.y, noticed: false, lost: 0 });
  const run = (seconds, noise = false) => {
    for (let k = 0; k < seconds * 20 && T.mode !== 'gone'; k++) {
      // Reproduce a corner where it has no clear route out of the beam, and a player it can keep hearing.
      T.x = x; T.y = y; if (noise) p.shot = g.time;
      g.tick(1 / 20, { look: o.a });
    }
  };
  return { g, p, T, run };
}
for (const keepLight of [false, true]) {
  const { g, p, T, run } = thirdFloorThing(); run(.5);
  ok(T.mode === 'flee', 'the flashlight makes the Thing retreat on floor 3');
  if (!keepLight) {
    const old = JSON.parse(g.save()); delete old.thing.fleeLight; g.load(JSON.stringify(old));
  }
  p.lamp = keepLight; run(6, true);
  ok(T.mode === 'gone' && g.take().some(e => e.type === 'away' && e.from === 'thing'),
    keepLight ? 'a retreat ends even when it stays in the beam' : 'a light retreat from an old save ends after the beam moves away');
}
{
  const { g, p, T, run } = thirdFloorThing(); p.lamp = false;
  run(30, true); ok(T.mode === 'stalk' && T.noticed, 'it stays dangerous while it can still hear you');
  const save = g.save(); run(31, true); const after = g.save();
  ok(T.mode === 'gone' && g.take().some(e => e.type === 'away' && e.from === 'thing'), 'a continuous hunt ends even if it still hears you');
  g.load(save); run(31, true);
  ok(g.save() === after, 'loading midway through the hunt preserves when it gives up');
}

/* ---- brought by an acolyte's scream, light burns it instead of driving it off, the first time ---- */
{ const { g, p, o } = fresh(), T = g.thing; T.mode = 'gone'; g.place(p);
  Object.assign(T, { x: p.x + Math.cos(o.a) * 2, y: p.y + Math.sin(o.a) * 2, sx: p.x, sy: p.y, brave: true, burnt: 0, first: null, mode: 'stalk', held: 0, wounds: 0, bout: 0 });
  let fled = false; for (let k = 0; k < 30; k++) { T.x = p.x + Math.cos(o.a) * 2; T.y = p.y + Math.sin(o.a) * 2; p.charge = 1; g.tick(1 / 60, { look: o.a }); if (T.mode === 'flee') fled = true; }
  ok(!fled && T.wounds > .05 && T.brave, `in the light it does not run, it burns (${(T.wounds * 100).toFixed(0)} in half a second)`);
  for (let k = 0; k < 120 && T.brave && T.mode !== 'gone'; k++) { T.x = p.x + Math.cos(o.a) * 2; T.y = p.y + Math.sin(o.a) * 2; p.charge = 1; g.tick(1 / 60, { look: o.a }); }
  ok(!T.brave, `and after ${R.braveFor} s of it, it is itself again`); }

/* ---- cataphiles: 100; hurt, they run; killed, they drop what they carry and that floor turns rough a while ---- */
{ const { g, p, M, MB } = fresh(0); const c = (id, mood, lead) => { const m = { id, level: 0, x: p.x + .6, y: p.y, dir: 0, phase: 'walk', t: 0, path: [], gait: 0, s: .5, sit: 0, coat: 0, next: 0, mood, lead, has: ['bat', 'matches'], wants: 'bone', arm: 'bat', swing: 0, rest: 0, calm: 0, offer: null, go: 0, at: null, watched: 0, pointed: 0 }; M.state.cataphiles.push(m); return m; };
  M.state.cataphiles.length = 0; const a = c('a', 'ignore', null), b = c('b', 'ignore', 'a'); b.x = p.x + 30;
  M.struck(p, only(a), { harm: .5 }); ok(M.state.cataphiles.includes(a) && a.phase === 'flee', 'hurt, he runs');
  g.take(); M.struck(p, only(a), { harm: .5 }); const left = g.items(0, a.x, a.y, 1).map(o => o.what), ev = g.take();
  ok(!M.state.cataphiles.includes(a) && left.includes('bat') && left.includes('matches') && ev.some(e => e.type === 'catadies'), `killed, he drops what he had (${left.join(', ')})`);
  ok(b.phase === 'chase' || b.phase === 'flee', 'and the one with him runs or comes at you');
  const d = c('d', 'trade', null); M.struck(p, only(d), { harm: .2 }); ok(d.phase === 'chase', 'and for a while after, any on that floor comes at you when hit');
  const L1 = c('e', 'ignore', null); L1.level = 1; const q = g.join(); Object.assign(q, { level: 1, x: L1.x, y: L1.y, out: false }); M.struck(q, only(L1), { harm: .2 }); ok(L1.phase === 'flee', 'but not on another floor'); }

/* ---- the priest: 100, killing him no longer sets the Mare on you (Ric, 2026-12-24), and his demon goes down; a second priest in the bunkers ---- */
{ const { g, p, M, MB } = fresh(); const seat = M.seat();
  ok(seat.priest2 === null || (seat.priest2 && seat.priest2.level === 2), `a second priest on the third floor, in the bunkers (${seat.priest2 ? 'seated' : 'no war district here'})`);
  const m = { id: 'priest', level: p.level, x: p.x + .6, y: p.y, dir: 0, door: 0, phase: 'called', t: 0, calm: 0, hp: 1 }, d = { of: 'priest', level: p.level, x: p.x + 3, y: p.y, phase: 'loose', t: 0, prey: p.id, path: [], gait: 0, rest: 0 };
  M.state.priest.push(m); M.state.demon.push(d);
  M.struck(p, only(d), { harm: 1 }); ok(d.phase === 'loose', 'his demon cannot be hurt');
  M.struck(p, only(m), { harm: .5 }); ok(m.phase !== 'dead' && !p.mare, 'half of 100 and he stands');
  g.take(); M.struck(p, only(m), { harm: .5 }); ok(m.phase === 'dead' && d.phase === 'down' && !p.mare && g.take().some(e => e.type === 'priestdies'), 'killed, his demon goes down and the Mare does not come after you'); }

/* ---- the buried man: 300, and a friend can hit him while he has you ---- */
{ const { g, p, M } = fresh(); M.visit(p, 'buried'); const m = M.state.buried[0], q = g.join(); Object.assign(q, { level: p.level, x: p.x + .5, y: p.y, out: false });
  Object.assign(m, { phase: 'chase', x: p.x + 1, y: p.y }); M.struck(q, only(m), { harm: 1 }); M.struck(q, only(m), { harm: 1 }); ok(M.state.buried.includes(m) && Math.abs(m.hp - 1) < 1e-9, '200 and he is still after you');
  g.take(); M.struck(q, only(m), { harm: 1 }); ok(!M.state.buried.includes(m) && g.take().some(e => e.type === 'buriedies'), 'the third 100 from a friend and he is dead');
  M.visit(p, 'buried'); const s = M.state.buried[0]; s.phase = 'seek'; M.struck(p, only(s), { harm: 1 }); ok(s.hp === 3, 'in the wall, nothing reaches him'); }

/* ---- cataphiles can be swallowed too (Ric, 2026-12-02): it sags under him, he freezes, it shuts, and what he lost lies at its edge ---- */
{ const { g, p, M, MB } = fresh(); let made = false; for (let k = 0; k < 16 && !made; k++) { p.look = p.body = k * .4; made = M.visit(p, "swallower"); }
  ok(made, "a swallower lies on the second floor"); if (made) { const m = M.state.swallower[0];
    const c = { id: "cs", level: p.level, x: m.x, y: m.y, dir: 0, phase: "walk", t: 0, path: [], gait: 0, s: .5, sit: 0, coat: 0, next: 0, mood: "ignore", lead: null, has: ["bat", "matches"], wants: "bone", arm: "bat", swing: 0, rest: 0, calm: 0, offer: null, go: 0, at: null, watched: 0, pointed: 0 };
    M.state.cataphiles.length = 0; M.state.cataphiles.push(c); const away = (() => { for (let a = 0; a < 6.28; a += .3) { const r = g.levels[p.level].ray(m.x, m.y, a, 7); if (r > 6) return [m.x + Math.cos(a) * 5, m.y + Math.sin(a) * 5]; } return [m.x + 5, m.y]; })(); p.x = away[0]; p.y = away[1];
    g.take(); for (let k = 0; k < 6; k++) { p.charge = 1; g.tick(1 / 60, {}); } ok(c.phase === "sunk" && m.phase === "open", "a cataphile walks onto it: it sags and he freezes");
    for (let k = 0; k < (MB.swallower.shut + .5) * 60; k++) { p.charge = 1; p.hp = 1; g.tick(1 / 60, {}); } const ev = g.take().find(e => e.type === "cataswallowed"), left = g.items(p.level, m.x, m.y, 1.5).map(o => o.what);
    ok(ev && !M.state.cataphiles.includes(c) && ev.lost.length >= 1 && ev.lost.every(k => left.includes(k)) && M.state.swallower.includes(m) && m.phase === "busy", `three seconds and it shuts on him, and what he lost lies at its edge (${ev && ev.lost.join(", ")})`);
    ok(p.level === 1 && !p.held, "and you are left where you were"); } }

/* ---- the red one cannot be hit (HORROR-2 2b; the rest of him is in director.test.mjs) ---- */
{ const { g, p, M } = fresh(); const m = { who: p.id, level: p.level, x: p.x + .6, y: p.y, dir: 0, phase: 'near', n: 0, t: 0, gait: 0, foot: 0 }; M.state.reds.push(m); g.take();
  M.struck(p, only(m), { harm: .1 }); ok(M.state.reds.includes(m) && !g.take().some(e => e.type === 'reddrops'), 'hit the red one and nothing happens to him'); }

/* ---- the Choir: a hit is a touch, and they sing louder; the note in their hall ---- */
{ const { g, p, M, MB } = fresh(); const m = { level: p.level, x: p.x, y: p.y, R: 4, door: 0, phase: 'sing', t: 0, inside: [], cross: 0, loud: 0, blessed: {}, touching: {} }; M.state.choir.push(m);
  const [sx, sy] = M.singers(m)[0]; g.take(); M.struck(p, (x, y) => x === sx && y === sy, { harm: .2 }); ok(Math.abs(m.loud - MB.choir.louder) < 1e-9 && g.take().some(e => e.type === 'louder'), 'hit one and they sing louder');
  const [nx, ny] = M.noteAt(m); Object.assign(p, { x: nx, y: ny }); g.take(); const r = M.speak(p), e = g.take().find(e => e.type === 'read');
  ok(r === 'read' && e && /Jesus/.test(e.text), `a note in their hall: "${e && e.text}"`); }

/* ---- the Borrowed: walked through he is gone a while; in your papers he is in there with you ---- */
{ const { g, p, M, MB } = fresh(); ok(M.visitUneasy(p, 'borrowed'), 'the Borrowed follows you'); const m = M.state.borrowed[0];
  const prank = (paper, fix) => { Object.assign(p, { busy: !!paper && paper !== 'search', paper: paper === 'search' ? null : paper }); if (fix) fix(); m.busy = -1; m.prank = 1e9; g.take(); M.tick(1 / 60); return g.take().filter(e => e.type === 'prank'); };
  // he takes nothing (Ric, 2026-12-11: "make it so the borrowed can't take anything")
  g.stow(p, 'cells'); const bag0 = JSON.stringify(p.bag); let ev = prank('pack');
  ok(!ev.length && JSON.stringify(p.bag) === bag0, 'your pack open, he takes nothing out of it');
  ev = prank('search'); ok(!ev.length && JSON.stringify(p.bag) === bag0, 'going through something, he snatches nothing');
  ev = prank('map'); ok(ev.some(e => e.what === 'draw' && Number.isFinite(e.seed)), 'your map open, he draws on it');
  ev = prank('notes'); ok(ev.some(e => e.what === 'notes' && typeof e.text === 'string'), `your notebook open, he writes in it ("${ev[0] && ev[0].text}")`);
  // at most five lines in the notebook and eight scribbles on the map a game (Ric, 2026-12-11)
  { let draws = 1, writes = 1; for (let k = 0; k < 20; k++) { draws += prank('map').filter(e => e.what === 'draw').length; writes += prank('notes').filter(e => e.what === 'notes').length; }
    ok(draws === MB.borrowed.draws && writes === MB.borrowed.writes && p.uneasy.drew === 8 && p.uneasy.wrote === 5, `and no more than ${MB.borrowed.draws} drawings and ${MB.borrowed.writes} lines a game (${draws}, ${writes})`); }
  // the arrow he chalks is in your coat's colour, though you have never chalked (2026-12-09: it was white till you had)
  { p.busy = false; p.paper = null; p.colour = '#7a3b2e'; const by = () => g.marks.filter(o => o.by === p.id); ok(!by().length, 'no mark of yours yet');
    for (let n = 0; n < 400 && !by().length; n++) { m.prank = -1; M.tick(1 / 60); } g.take();
    ok(by().length && by().every(o => o.colour === '#7a3b2e'), `the arrow he chalks near you is in your colour (${by().map(o => o.colour).join()})`); g.marks.length = 0; }
  p.busy = false; p.paper = null; Object.assign(m, { x: p.x, y: p.y, gone: 0 }); g.take(); M.tick(1 / 60); ok(m.gone > g.time && g.take().some(e => e.type === 'through'), `walk through him and he is not there for ${MB.borrowed.through} s`);
  ok(MB.borrowed.ward === null, 'and nothing keeps him away yet (Ric: "leave it open for when i get one")'); }

/* ---- the Borrowed coming for you (Ric, 2026-12-05): closer in the dark, still in your light, backing off as you come,
   gone from sight a moment when a friend walks through him, his run halfway, and "I'm behind you" (it was "I got you"), after which
   he is gone; since 2026-12-16 he comes again after his gap (director.test.mjs) ---- */
{ const { g, p, M, MB } = fresh(); const K = MB.borrowed, vanish = K.vanish; K.vanish = 0; ok(M.visitUneasy(p, 'borrowed'), 'he comes'); const m = M.state.borrowed[0];
  { const life = m.until - m.born; m.born = g.time - life / 2 - 1; m.until = m.born + life; m.rushed = true; }   // past the half and his run (both paced below)
  const run = (s, each) => { for (let t = 0; t < s && M.state.borrowed.includes(m); t += 1 / 30) { if (each) each(); M.tick(1 / 30); } };
  Object.assign(p, { speed: 0, vx: 0, vy: 0 }); const d0 = () => Math.hypot(p.x - m.x, p.y - m.y);
  // your light on him (within the beam's reach): he stops and looks at you
  p.look = Math.atan2(m.y - p.y, m.x - p.x); { const r = Math.min(d0(), g.reachOf(p) - 1.5); Object.assign(m, { x: p.x + Math.cos(p.look) * r, y: p.y + Math.sin(p.look) * r, keep: r, path: [] }); } const a = d0(); run(20); ok(m.lit && Math.abs(d0() - a) < .05 && Math.abs(Math.cos(m.dir - Math.atan2(p.y - m.y, p.x - m.x)) - 1) < 1e-6, `in your light he does not come a step (${a.toFixed(2)} → ${d0().toFixed(2)} m) and he is looking at you`);
  // your back to him, light on: he comes, slowly
  p.look += Math.PI; const k0 = m.keep; run(10); ok(!m.lit && m.keep < k0 - K.creep * 9, `your back to him, he comes (${k0.toFixed(1)} → ${m.keep.toFixed(1)} m in 10 s)`);
  // walk at him: he backs off, facing you, and you never get closer
  p.look = Math.atan2(m.y - p.y, m.x - p.x); const b = d0(); let least = b;
  run(3, () => { const u = Math.atan2(m.y - p.y, m.x - p.x), xy = g.settle(g.levels[p.level], p.x + Math.cos(u) * 1.4 / 30, p.y + Math.sin(u) * 1.4 / 30); if (xy) [p.x, p.y] = xy; Object.assign(p, { speed: 1.4, vx: Math.cos(u) * 1.4, vy: Math.sin(u) * 1.4, look: u }); least = Math.min(least, d0()); });
  ok(least > Math.min(b, K.cornered) - .1 || m.gone > g.time, `walk at him and he backs away (closest ${least.toFixed(2)} m from ${b.toFixed(2)})`);
  Object.assign(p, { speed: 0, vx: 0, vy: 0 });
  // turn your light on with him close in the dark, and it falters before it holds
  { Object.assign(m, { x: p.x + Math.cos(p.look + Math.PI) * 1.5, y: p.y + Math.sin(p.look + Math.PI) * 1.5, keep: 1.5, gone: 0 }); p.lamp = false; g.take(); g.toggle(p); const seen = []; const ev0 = g.take(); for (let k = 0; k < 30; k++) { seen.push(g.power(p)); g.tick(1 / 30, { look: p.look }); }
    ok(ev0.some(e => e.type === 'flicker') && seen.some(v => v === 0) && Math.abs(g.power(p) - p.charge) < 1e-9, `with him within ${K.flicker} m your light stutters (${seen.map(v => v.toFixed(1)).join(' ')}) and holds at the battery's level`); m.keep = 4; }
  // sometimes, when you turn to him, he is not there
  { K.vanish = 1; Object.assign(m, { wasLit: false, gone: 0, x: p.x + Math.cos(p.look) * 2.5, y: p.y + Math.sin(p.look) * 2.5, path: [] }); M.tick(1 / 30); ok(m.gone > g.time, 'turn round and, sometimes, he is not there'); K.vanish = 0; m.gone = 0; }
  // halfway, in the dark, his steps sprint at you, and when they get to you nobody is there
  { const o9 = open(g, 1, 9); Object.assign(p, { x: o9.x, y: o9.y, look: o9.a }); const a = p.look + Math.PI, r = Math.min(9, g.levels[p.level].ray(p.x, p.y, a, 10) - .5);
    Object.assign(m, { x: p.x + Math.cos(a) * r, y: p.y + Math.sin(a) * r, keep: r, path: [], gone: 0, rushed: false, ghost: null }); const at = [m.x, m.y]; let t = 0, hid = true;
    M.tick(1 / 30); const went = !!m.ghost; for (; t < 6 && m.ghost; t += 1 / 30) { hid = hid && m.gone > g.time; M.tick(1 / 30); }
    const back = m.gone > g.time && m.x === at[0] && m.y === at[1];
    ok(r > K.rush.from && went && !m.ghost && hid && back && M.state.borrowed.includes(m), `from ${r.toFixed(1)} m his steps sprint at you in ${t.toFixed(1)} s, he is nowhere while they come, and after them nobody is there`);
    m.gone = 0; m.keep = Math.max(m.keep, 3); }
  // no light at all: he comes faster, and when he reaches you he says it, and is gone until his next visit
  p.lamp = false; g.take(); const k1 = m.keep; run(1); ok(k1 - m.keep > K.dark * .9, 'in the dark he comes faster');
  run(120); const ev = g.take(); ok(!M.state.borrowed.includes(m) && ev.some(e => e.type === 'igotyou' && e.who === p.id) && p.uneasy.got, '"I\'m behind you", and he is gone');
  ok(p.dark > g.time + 1 && g.power(Object.assign(p, { lamp: true })) === 0, `and as he says it your light is out for ${K.blind} s, with no face`); p.lamp = false;
  const slip = p.bag.find(t => t.what === 'slip'); ok(slip && typeof slip.text === 'string' && R.tucked.includes('slip') && R.kept.includes('slip'), `and in your pack, tucked in the notebook, a note: "${slip && slip.text}"`);
  ok(slip && slip.text === "I'm behind you.", 'his note says what he said (Ric, 2026-12-16)');
  // a friend: he can come for them; walking through him hides him a moment, and he goes on haunting them
  const q = g.join ? g.join() : null; MB.borrowed.half = false;   // both of them, here: who he latches onto is tested below
  if (q) { Object.assign(q, { level: p.level, x: p.x, y: p.y, out: false, dead: 0, look: p.look, lamp: true, charge: 1, uneasy: { due: Infinity } }); ok(M.visitUneasy(q, 'borrowed'), 'he can still come for your friend');
    const n = M.state.borrowed.find(o => o.who === q.id); Object.assign(p, { x: n.x, y: n.y }); g.take(); M.tick(1 / 30); ok(M.state.borrowed.includes(n) && n.gone > g.time && g.take().some(e => e.type === 'borrowedgone'), `and you walking through him hides him from them for ${K.through} s, and he stays`);
    // paced, on a visit of his own: in the dark from the start, the run comes at halfway and not before, and "I got you" after it
    { Object.assign(p, { x: p.x + 3, out: true }); { const lq = g.levels[q.level]; let a = 0, far = 0; for (let k = 0; k < 16; k++) { const r = lq.ray(q.x, q.y, k / 16 * 6.283, 4); if (r > far) { far = r; a = k / 16 * 6.283; } } Object.assign(n, { gone: 0, x: q.x + Math.cos(a) * Math.min(3, far - .5), y: q.y + Math.sin(a) * Math.min(3, far - .5), path: [] }); Object.assign(q, { speed: 0, vx: 0, vy: 0 }); } q.lamp = false; const half = (n.until - n.born) / 2, t0 = g.time; let ran = null, got = null, least = 99, from = 0;
      for (let t = 0; t < half + 240 && got == null; t += .5) { g.tick(.5, { look: p.look }); const ev = g.take(); if (n.ghost && ran == null) { ran = g.time - t0; from = Math.hypot(q.x - n.ghost.x, q.y - n.ghost.y); } if (ran == null && !(n.gone > g.time)) least = Math.min(least, Math.hypot(q.x - n.x, q.y - n.y)); if (ev.some(e => e.type === 'igotyou' && e.who === q.id)) got = g.time - t0; }
      ok(ran != null && Math.abs(ran - half) < 2 && from >= K.rush.from - .6 && got != null && got > ran, `placed close: his run comes at ${(ran / 60).toFixed(1)} min, halfway through his ${(2 * half / 60).toFixed(0)}, from ${from.toFixed(1)} m; "I got you" only after, at ${got && (got / 60).toFixed(1)} min`);
      p.out = false; } }
  else ok(false, 'a second player can join'); K.vanish = vanish; MB.borrowed.half = true; }

/* ---- he latches onto half the server (Ric, 2026-12-11): one alone always; two, one; three, one certain, one never, one
   even chance; four, two; five, two certain, two never, one even chance. Somebody gone does not count. ---- */
{ const want = { 1: [1, 1], 2: [1, 1], 3: [1, 2], 4: [2, 2], 5: [2, 3] }; let fine = true, coin = 0, games = 0;
  for (let game = 1; game <= 40; game++) { const g = C.create(map, { game }); const M = g.mobs; while (g.players.length < 5) g.join();
    for (let n = 1; n <= 5; n++) { const on = g.players.slice(0, n); for (const q of g.players) q.gone = !on.includes(q);
      const got = on.filter(q => M.latches(q)).length; if (got < want[n][0] || got > want[n][1]) fine = false; if (n === 3 || n === 5) { coin += got - want[n][0]; games++; } } }
  ok(fine, 'one alone always; otherwise half certain, half never, and the odd one out a coin toss');
  ok(coin / games > .3 && coin / games < .7, `the odd one out gets him about half the time (${(coin / games * 100).toFixed(0)}% of ${games})`);
  const g = C.create(map, { game: 4 }), p = g.me, o = open(g, 1); g.join(); Object.assign(p, { level: 1, x: o.x, y: o.y, look: o.a, out: false, off: 60 });
  const left = g.players.find(q => !g.mobs.latches(q)); ok(left && !g.mobs.visitUneasy(left, 'borrowed'), 'with two, the one he does not latch onto never has him');
  g.players.find(q => q !== left).gone = true; ok(g.mobs.latches(left), 'and once the other has gone from the server, he does'); }

/* ---- the Borrowed stays on floor 2: any way off it ends his visit (Ric, 2026-12-17: "He stays on floor 2"; from
   2026-12-05 he followed you down to floors 3 and 4) ---- */
for (const [to, what] of [[2, 'down to floor 3'], [0, 'up to the first floor']]) { const { g, p, M } = fresh(1); ok(M.visitUneasy(p, 'borrowed'), 'he comes for you on floor 2'); const m = M.state.borrowed[0];
  const o = open(g, to); Object.assign(p, { level: to, x: o.x, y: o.y, look: o.a }); g.take(); M.tick(1 / 30);
  ok(!M.state.borrowed.includes(m) && !p.uneasy.got && !g.take().some(e => e.type === 'borrowedfollows'), `go ${what} and he is gone, without a word`); }

/* ---- a swing that reaches nothing changes nothing, whoever is about (aim's dry run) ---- */
{ const { g, p, M } = fresh(); M.seat(); for (let k = 0; k < 600; k++) { p.charge = 1; p.hp = 1; g.tick(1 / 10, {}); }
  M.visit(p, 'buried'); M.visitUneasy(p, 'red'); M.visitUneasy(p, 'borrowed');
  const before = JSON.stringify(M.save()), rnd0 = JSON.stringify(g.save()); M.struck(p, () => false, undefined); M.struck(p, () => false, g.armOf(p));
  ok(JSON.stringify(M.save()) === before && JSON.stringify(g.save()) === rnd0, 'a swing that reaches nothing changes nothing, not even the dice'); }

/* ---- what the rules change is saved ---- */
{ const { g, p, M } = fresh(); p.thingDead = true; g.thing.wounds = 2.5; const s = g.save(), h = C.create(map, { game: 4 }); h.load(s);
  ok(h.me.thingDead && h.thing.wounds === 2.5, 'the thing\'s wounds and who killed it are saved'); }

/* ---- dead, everything after you lets you go (Ric, 2026-12-03: "if you die the mare should not follow you anymore when
   you die any deamons chasing you reset and the timers as well") ---- */
{ const { g, p, M, MB } = fresh(), q = g.join(); Object.assign(q, { level: p.level, x: p.x + 1, y: p.y, out: false, hp: 1 });
  M.state.priest.push({ id: 'priest', level: p.level, x: p.x + 40, y: p.y, dir: 0, door: 0, phase: 'mass', t: 0, calm: 0, hp: 1 });
  const d = { of: 'priest', level: p.level, x: p.x + 3, y: p.y, phase: 'loose', t: 0, prey: p.id, path: [], gait: 0, rest: 0 };
  const c = { id: 'c1', level: p.level, x: p.x + 4, y: p.y, phase: 'chase', at: p.id, t: 0, path: [], mood: 'rough', hp: 1, calm: 0 };
  const hd = { level: p.level, x: p.x + 6, y: p.y, phase: 'aim', at: p.id, t: 0, pair: 9 };
  const wh = { level: p.level, x: p.x + 2, y: p.y, phase: 'hold', prey: p.id, t: 0 }, wq = { level: p.level, x: p.x + 2, y: p.y, phase: 'hold', prey: q.id, t: 0 };
  M.state.demon.push(d); M.state.cataphiles.push(c); M.state.hooded.push(hd); M.state.washer.push(wh, wq);
  M.visitUneasy(p, 'red'); M.visitUneasy(q, 'red'); p.poison = { green: 0 }; p.scare = { due: g.time + 5, last: 'buried', at: g.time };
  const mine = M.state.reds.filter(m => m.who === p.id).length, theirs = M.state.reds.filter(m => m.who === q.id).length;
  // the Mare, with her haunting switched on (it is off in the game since 2026-12-24)
  MB.mare.haunts = true;
  const h = { until: g.time + 999, left: 3, next: g.time + 999, sides: [], still: 0, calm: 0 }; p.mare = h; M.state.pieces.push({ who: p.id, level: p.level, x: p.x + 2, y: p.y, a: 0, side: 1, kind: 'arm', t: g.time });
  ok(p.mare && mine === 1 && theirs === 1, 'the Mare and the red one are on him, and a red one on his friend');
  g.hurt(p, 5, 0); ok(p.dead && p.mare, 'he dies; nothing has let go until the step is over');
  g.tick(1 / 60, [{}, {}]);
  ok(!p.mare && !M.state.pieces.some(o => o.who === p.id), 'the Mare no longer follows him');
  ok(d.prey == null && d.phase === 'down' && c.phase === 'walk' && c.at == null && hd.phase === 'walk' && hd.at == null && wh.prey == null, 'the demon, the cataphile, the hooded man and the washerwoman all let him go');
  ok(wq.prey === q.id && M.state.reds.filter(m => m.who === q.id).length === 1 && M.state.reds.filter(m => m.who === p.id).length === 0, 'what his friend has going is left as it was');
  ok(!p.poison && p.scare.due > g.time + 30 && !p.uneasy, 'and the poison is gone and the scare clock and the unease start over');
  const sv = g.save(); g.load(sv); ok(!g.players[0].mare, 'and it stays that way in a saved world'); MB.mare.haunts = false; }

/* ---- the Seven (Ric, 2026-12-05): always a ball until a foot or a hand is on it; its jump scare every time; three to four
   seconds to run; then it hunts by light alone, and where it lost you it goes on the way it saw you go ---- */
{ const { g, p, M, MB } = fresh(2), S = MB.seven, seat = M.seat(); let m = null;
  const nests = Object.entries(seat).filter(([id]) => id.startsWith('seven~'));
  ok(nests.every(([, o]) => o && o.level >= 2) && nests.filter(([, o]) => o.level === 2).length === S.many && nests.filter(([, o]) => o.level === 3).length >= 18 && nests.filter(([, o]) => o.level === 3).length <= S.many, 'the Seven has no nests on floor 2, and keeps its nests on floors 3 and 4');
  // An already-started floor 2 in an old save must not keep either a ball or an awake Seven.
  const old = JSON.parse(g.save()), lower = nests.find(([, o]) => o.level === 2), before = JSON.stringify(old.mobs.seat[lower[0]]);
  old.mobs.seat['seven~1~0'] = { ...lower[1], level: 1 };
  old.mobs.state.seven.push({ id: 'seven~1~0', level: 1, x: p.x, y: p.y, phase: 'sleep' }, { id: 'seven~1~1', level: 1, x: p.x, y: p.y, phase: 'chase' });
  old.mobs.state.seven.push({ id: lower[0], level: 2, x: lower[1].x, y: lower[1].y, phase: 'sleep' });
  g.load(JSON.stringify(old));
  ok(!M.state.seven.some(o => o.level === 1) && !Object.keys(M.save().seat).some(id => id.startsWith('seven~1~')) && !M.balls(1).length, 'loading an old game removes floor 2 Seven, asleep or chasing, and their nests');
  ok(M.state.seven.some(o => o.id === lower[0]) && JSON.stringify(M.save().seat[lower[0]]) === before, 'loading keeps the Seven and its nest on floor 3 unchanged');
  // Continue with real placement, not the minimal actors inserted for the migration check.
  M.state.seven.length = 0;
  for (const id of Object.keys(seat).filter(k => k.startsWith('seven~2~'))) { const o = seat[id]; if (!o) continue; Object.assign(p, { x: o.x + .9, y: o.y }); for (let k = 0; k < 30 && !(m = M.state.seven.find(s => s.id === id)); k++) g.tick(1 / 30, {}); if (m && m.phase === 'sleep') break; m = null; }
  ok(m && S.grace[0] === 3 && S.grace[1] === 4, 'a Seven lies asleep as a ball, and gives you three to four seconds');
  if (m) { const l = g.levels[2], at = (d, a) => { Object.assign(p, { x: m.x + Math.cos(a) * d, y: m.y + Math.sin(a) * d }); };
    let a = 0, room = 0; for (let k = 0; k < 24; k++) { const r = l.ray(m.x, m.y, k / 24 * 6.2832, 12); if (r > room) { room = r; a = k / 24 * 6.2832; } }
    const run = (s, dark) => { for (let k = 0; k < Math.round(s * 30); k++) { if (dark) p.lamp = false; g.tick(1 / 30, {}); p.hp = 1; } };
    at(Math.min(.8, room - .2), a); p.lamp = true; run(2); ok(m.phase === 'sleep', 'beside it, lit, it sleeps on: only a foot or a hand wakes it');
    const o = g.nearby(p); ok(o && o.kind === 'seven', `walk up to it and E offers it (${o && o.kind})`); g.take();
    ok(g.use(p) === 'seven' && m.phase === 'rise', 'pick it up and it unfolds'); let ev = g.take();
    ok(ev.some(e => e.type === 'closeup' && e.n === 45 && e.who === p.id) && ev.some(e => e.type === 'unfolds' && e.x === m.x), 'its jump scare, and its screech where it lies');
    ok(m.wait >= S.grace[0] && m.wait <= S.grace[1], `a grace of ${m.wait.toFixed(1)} s`);
    const x0 = m.x, y0 = m.y; at(Math.min(5, room - .3), a); run(S.grace[0] - .2); ok(m.phase === 'rise' && Math.hypot(m.x - x0, m.y - y0) < 1e-9, 'through the grace it stays where it lay, watching');
    ok(Math.abs(Math.atan2(Math.sin(m.seen.dir - a), Math.cos(m.seen.dir - a))) < .3, 'and it saw which way you went');
    p.lamp = false; for (const t of p.bag) if (t.lit) t.lit = false; let hid = null; for (let r = 25; r < 50 && !hid; r += 1.7) for (let t = 0; t < 6.28 && !hid; t += .3) { const x = x0 + Math.cos(t) * r, y = y0 + Math.sin(t) * r; if (l.dist(x, y) > .5 && l.ray(x0, y0, Math.atan2(y - y0, x - x0), r) < r - 1) hid = [x, y]; }
    Object.assign(p, { x: hid[0], y: hid[1] }); run(S.grace[1] - S.grace[0] + .5, true);   // dark, out of its sight, but on its floor (nothing is stepped with nobody within 60 m)
    ok(['chase', 'miss'].includes(m.phase) && m.tx != null, `then it comes (${m.phase})`);
    run(8, true); const gone = Math.hypot(m.x - x0, m.y - y0), way = Math.abs(Math.atan2(Math.sin(Math.atan2(m.y - y0, m.x - x0) - a), Math.cos(Math.atan2(m.y - y0, m.x - x0) - a)));
    ok(gone > 3 && way < 1.3, `with you gone it goes on the way it saw you go (${gone.toFixed(1)} m, ${way.toFixed(2)} rad off it)`);
    run(S.fold + 1, true); ok(m.phase === 'sleep', 'and, finding nobody, it folds up into a ball again where it is');
    Object.assign(p, { level: 2, x: m.x + .2, y: m.y }); g.take(); run(.1); ev = g.take(); ok(m.phase === 'rise' && ev.some(e => e.type === 'closeup' && e.n === 45), 'step on it and it is up again, with its jump scare again');
    const dry = JSON.stringify(m); ok(!M.poke(p, 'nobody') && JSON.stringify(m) === dry, 'and a hand on nothing wakes nothing'); } }

if (bad) { console.error(bad + ' failed'); process.exit(1); } else console.log('catacombs monsters: all ok');
