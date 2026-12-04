// The page and the pack, without a browser: index.html's own script and papers.js run on stand-in elements, with
// the clock and the timers worked by hand. For what goes wrong between the rules and the page.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
const require = createRequire(import.meta.url), map = require('../map/map-data.js'), C = require('../rules/core.js'), at = f => new URL('../' + f, import.meta.url);
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

/* An element that holds classes and listeners, and makes whatever it is asked for. */
function El() {
  const cls = new Set(), found = new Map(), on = {};
  const e = { cls, on, style: { setProperty() {} }, dataset: {}, hidden: false, textContent: '', rect: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, removed: false,
    classList: { add: (...a) => a.forEach(c => cls.add(c)), remove: (...a) => a.forEach(c => cls.delete(c)), toggle: (c, v) => { v ? cls.add(c) : cls.delete(c); }, contains: c => cls.has(c) },
    addEventListener: (t, f) => (on[t] = on[t] || []).push(f), querySelector: s => { if (!found.has(s)) found.set(s, El()); return found.get(s); }, querySelectorAll: () => [],
    append() {}, remove() { e.removed = true; }, focus() {}, blur() {}, setAttribute() {}, cloneNode: () => (e.clone = El()), closest: () => null, getBoundingClientRect: () => e.rect, lastChild: {},
    getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) };
  return e;
}
function page() {
  const ids = new Map(), on = {}, timers = [], calls = []; let now = 0, frame = [], hooks;
  const $ = i => { if (!ids.has(i)) ids.set(i, El()); return ids.get(i); };
  const root = El(); root.requestFullscreen = () => Promise.resolve();
  const document = { getElementById: $, body: El(), documentElement: root, querySelector: () => El(), addEventListener() {}, createElement: () => El(), hidden: false };
  const papers = { showing: null, open(w, ask) { papers.showing = w; calls.push([w, ask]); if (!w) hooks.closed(); }, away() { papers.open(null); }, tick() {} };
  const crownScreens = { showing: null, show(what) { this.showing = what; }, away() { this.showing = null; }, paint() {}, sheet() {}, shape() {} };
  const env = { performance: { now: () => now }, document, location: { search: '' }, matchMedia: () => ({ matches: false }), localStorage: { getItem: () => null, setItem() {} }, innerWidth: 1280, innerHeight: 800, self: { CatacombsMulti: require('../rules/multi.js') },
    requestAnimationFrame: f => { frame.push(f); }, setTimeout: (f, ms = 0) => { timers.push({ f, t: now + ms }); return timers.length; }, clearTimeout() {}, addEventListener: (t, f) => (on[t] = on[t] || []).push(f),
    CATACOMBS_MAP: map, Catacombs: { ...C, create: (m, o) => C.create(m, { ...o, game: 1 }) }, CatacombsView2D: () => ({ draw: () => ({ sx: 0, sy: 0 }), splash() {}, snap() {}, hideTags() {} }), CatacombsPapers: (el, w, s, h) => { hooks = h; return papers; },
    CatacombsCrownScreens: () => crownScreens };
  const src = [...readFileSync(at('index.html'), 'utf8').matchAll(/<script>([\s\S]*?)<\/script>/g)].map(m => m[1]).find(s => s.includes('CatacombsPapers'));
  new Function(...Object.keys(env), src)(...Object.values(env));
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { now += 1000 / 60; for (const x of timers.filter(x => x.t <= now)) { timers.splice(timers.indexOf(x), 1); x.f(); } const ff = frame; frame = []; ff.forEach(f => f(now)); } };
  const G = env.self.CATACOMBS, enter = () => { $('go').onclick(); run(1.2); hooks.enter(G.world.entrances[0].id); run(2.8); };
  const key = code => { let kept = true; on.keydown.forEach(f => f({ code, target: {}, preventDefault() { kept = false; } })); return kept; };
  const lands = type => { if (type === 'touch') (on.touchstart || []).forEach(f => f({ target: {} })); (on.pointerdown || []).forEach(f => f({ pointerType: type === 'tap' ? 'mouse' : type, target: {}, preventDefault() {} })); };
  const finger = () => (on.touchstart || []).forEach(f => f({ target: {} }));
  return { screens: crownScreens, finger, lands, key, useKit: t => hooks.use(t), $, run, enter, calls, papers, G, esc: () => on.keydown.forEach(f => f({ code: 'Escape', target: {}, preventDefault() {} })) };
}

/* ---- the far light ---- */
{ const g = page(); g.enter(); const w = g.G.world, p = w.me; ok(g.G.state === 'play' && !p.out, 'choosing a way in puts you down there'); g.calls.length = 0;
  Object.assign(w.wisp, { on: 1, level: 0, x: p.x + 3, y: p.y, who: p.id, i: 1 }); g.run(2);
  ok(!w.wisp.on && g.G.state === 'play' && !g.calls.some(c => c[0] === 'choose'), 'when the far light goes out you are still down there'); }
{ const g = page(); g.enter(); g.G.world.goUp(g.G.world.me, 'left'); g.run(2); ok(g.G.state === 'choose' && g.papers.showing === 'choose', 'climbing out does ask where to go back in'); }

/* A nearby friend's third wrong skull must also let this player move, rather than leave the wall over the fight. */
{ const g = page(); g.enter(); g.screens.show('wall'); g.papers.open('pack');
  g.G.world.events.push({ type: 'skulltrap', who: g.G.world.me.id }); g.run(.05);
  ok(!g.screens.showing && !g.papers.showing && /Three skeletons/.test(g.$('say').textContent), "the skull trap closes the nearby player's puzzle and pack and explains what came out"); }

/* ---- dying, and giving up part way through it ---- */
{ const g = page(); g.enter(); g.G.world.hurt(g.G.world.me, 2, 0); g.run(.5); ok(g.$('over').cls.has('on'), 'killed, it says so'); g.run(5); ok(g.G.state === 'choose' && !g.$('over').cls.has('on'), 'then it is gone and you choose again'); }
for (const wait of [.5, 2.9, 3.2, 3.5, 3.9]) {
  const g = page(); g.enter(); g.G.world.hurt(g.G.world.me, 2, 0); g.run(wait); g.esc(); g.$('quit').onclick(); g.run(6);
  ok(g.G.state === 'title' && !g.$('over').cls.has('on'), `giving up ${wait} s into dying goes to the title and stays there (${g.G.state})`);
  g.enter(); ok(g.G.state === 'play' && !g.$('over').cls.has('on'), 'and the next game does not open on "It had you."');
}

/* ---- the end, and what the page says ---- */
{ const g = page(); g.enter(); const w = g.G.world, p = w.me; Object.assign(p, { level: w.END.level, x: w.END.x, y: w.END.y, climb: 0 }); g.run(.1); ok(g.$('end').cls.has('on'), 'the end comes up');
  const x = p.x, y = p.y; for (const k of ['KeyW', 'KeyB', 'Escape', 'Space']) g.key(k); g.run(1); ok(p.x === x && p.y === y && !g.papers.showing && g.G.state === 'end', 'and no key plays the game under it');
  w.hurt(p, 2, 0); g.run(6); ok(!p.dead && !p.out && g.G.state === 'end', 'and nothing kills him there'); g.$('endb').onclick(); g.$('endb').onclick(); g.run(2);
  ok(g.G.state === 'choose' && !g.$('end').cls.has('on') && g.$('end').hidden && g.calls.filter(c => c[0] === 'choose').length === 2, 'the way back up asks once where to go in'); }
for (const k of ['crawl', 'squeeze']) { const g = page(); g.enter(); const w = g.G.world, p = w.me, t = w.tick; w.tick = (d, i) => { t(d, i); p.x = w.entrances[0].x; p.y = w.entrances[0].y; p[k] = true; }; g.run(20); ok(!/^E:/.test(g.$('say').textContent), `no E prompt in a ${k}, where E does nothing`); }
{ const g = page(); g.enter(); const w = g.G.world, p = w.me, says = e => { w.events.push({ who: p.id, ...e }); g.run(.01); return g.$('say').textContent; };
  ok(/^An iron bar\./.test(says({ type: 'took', what: 'bar' })) && /^A knife\./.test(says({ type: 'took', what: 'knife' })), 'an iron bar, a knife');
  const kit = p.bag.find(t => t.what === 'kit'); p.climb = 0; p.hp = .3; kit.left = .77; g.useKit(kit); ok(!/last of/.test(g.$('say').textContent) && kit.left > .06 && kit.left < .08, 'a kit with a little left is not the last of it');
  p.hp = .3; g.useKit(kit); ok(/last of/.test(g.$('say').textContent), 'a used-up one is'); }
{ const g = page(); g.enter(); ok(!g.key('Tab') && g.papers.showing === 'pack' && g.key('Tab'), 'Tab opens the pack, and is let alone inside it'); }

/* ---- going through something ---- */
{ const g = page(); g.enter(); const w = g.G.world, p = w.me; p.climb = 0; const o = { id: 'x', x: p.x + .4, y: p.y, search: 'chest' }; const go = () => { p.into = o; p.search = w.RULES.slot; w.events.push({ type: 'searching', who: p.id, what: 'chest' }); g.run(.05); };
  go(); ok(g.papers.showing === 'search' && p.into === o, 'going through something opens it, and opening it does not stop him'); g.run(1.2); ok(w.box(o).shown >= 1 && p.into === o, 'and its places turn over while it is open');
  g.key('KeyE'); ok(!g.papers.showing && !p.into, 'E again leaves it'); go(); g.key('KeyW'); ok(!g.papers.showing && !p.into, 'and so does walking off'); go(); w.hurt(p, .1, 0); g.run(.1); ok(!g.papers.showing && !p.into, 'and being hit'); }

/* ---- dragging something off the pack ---- */
function pack(reduced = true, model = null) {
  const on = {}, saved = [], sounds = [], el = El(), dropped = [], self = { CATACOMBS_FLOORS: require('../map/floors.js') }, world = model || { me: { bag: [], arm: null, charge: 1, look: 0 }, entrances: [], power: () => 1, lightOf: () => 1, held: () => null, offMap: () => false, scale: 1 };
  const env = { self, document: { createElement: () => El() }, localStorage: { getItem: () => null, setItem(k, v) { saved.push(v); } }, matchMedia: () => ({ matches: reduced }), innerWidth: 1280, innerHeight: 800, addEventListener: (t, f) => (on[t] = on[t] || []).push(f), setTimeout: () => 1, clearTimeout() {} };
  new Function(...Object.keys(env), readFileSync(at('draw/papers.js'), 'utf8'))(...Object.values(env));
  const P = self.CatacombsPapers(el, world, model ? map.sheet : { x: 0, y: 0, w: 1, h: 1 }, { closed() {}, drop: id => dropped.push(id), sound: name => sounds.push(name) }), box = el.querySelector('.pp-bag'), it = El(); it.dataset.t = 't0';
  const fire = (t, x, y, pointerId = 1) => (on[t] || []).forEach(f => f({ clientX: x, clientY: y, pointerId, pointerType: 'mouse' }));
  P.open('pack'); box.rect = { left: 100, top: 100, right: 500, bottom: 400, width: 400, height: 300 };
  const grab = () => { el.querySelector('.pp-pack').on.pointerdown.forEach(f => f({ button: 0, pointerId: 1, clientX: 200, clientY: 200, target: { closest: s => s === '[data-t]' ? it : null } })); fire('pointermove', 230, 230); };
  return { saved, sounds, el, P, box, it, fire, grab, dropped, ghost: () => it.querySelector('canvas').clone };
}
// Floor 1's blue ring-and-dot markers use the actual nine shafts plus the long descent, in survey pixels.
{
  const w = C.create(map, { above: true, calm: true, game: 1 }); w.scale = map.scale;
  const before = w.save(), k = pack(true, w), svg = k.el.querySelector('.pp-downs'); k.P.open('map');
  const markers = [...svg.innerHTML.matchAll(/<g data-down="([^"]+)" transform="translate\(([-.\d]+) ([-.\d]+)\)"/g)];
  const expected = [...w.levels[0].downs, { id: 'ramp', x: w.ramp.top[0], y: w.ramp.top[1] }];
  ok(markers.length === 10 && expected.every(s => {
    const m = markers.find(m => m[1] === s.id), x = (s.x * map.scale - map.sheet.x) / map.sheet.w * 1290, y = (s.y * map.scale - map.sheet.y) / map.sheet.h * 930;
    return m && Math.abs(+m[2] - x) < .001 && Math.abs(+m[3] - y) < .001;
  }), 'all nine first-floor shafts and the sloping descent are marked at their real positions');
  ok((svg.innerHTML.match(/class="pp-down-ring" r="5"/g) || []).length === 10 && (svg.innerHTML.match(/class="pp-down-dot" r="1.8"/g) || []).length === 10, 'every connection uses the same circle and centre-dot sizes as the lower-floor maps');
  ok(markers.some(m => m[1] === 'd0:8') && markers.some(m => +m[2] < 0), 'the old unmarked ninth shaft and the shaft just beyond the sheet edge are both kept');
  ok(!svg.hidden, 'the connections show on the carried floor 1 map');
  k.P.floor(1); ok(svg.hidden, 'switching to floor 2 hides the first-floor connections');
  k.P.floor(0); ok(!svg.hidden, 'switching back restores them');
  /* floor 1 in play is drawn like the others, on the survey sheet's own box, so everything on the sheet lines up (Ric, 2026-12-03) */
  { const F = require('../map/floors.js'), F0 = F.find(q => q.L === 0), s = map.sheet, kk = map.scale, pj = readFileSync(at('draw/papers.js'), 'utf8'), ix = readFileSync(at('index.html'), 'utf8');
    ok(F[0].L === 1 && F0 && [s.x / kk, s.y / kk, (s.x + s.w) / kk, (s.y + s.h) / kk].every((v, i) => Math.abs(F0.box[i] - v) < 1e-9) && F0.rows.split(';').length === F0.h, 'floor 1 is in map/floors.js, last, in the survey sheet\'s own box');
    ok(pj.includes('inkFace(what === "map")') && ix.includes('.pp-map.inked .pp-pan .f{background-image:var(--face)}'), 'the carried map in play shows floor 1 in ink; choosing where to go in keeps the survey'); }
  /* no floor buttons: the four floors are sheets folded together, turned by a tap on the right or left half (Ric, 2026-12-03) */
  { const pj = readFileSync(at('draw/papers.js'), 'utf8'), ix = readFileSync(at('index.html'), 'utf8'); ok(!pj.includes('pp-floors') && !ix.includes('pp-floors') && pj.includes('pp-stack') && pj.includes('turn(side(e))'), 'no floor buttons; a tap on either half of the sheet turns it'); }
  ok(typeof k.P.turn === 'function' && k.P.turn(-1) === false, 'there is no floor before the first');
  k.P.open('choose'); ok(!svg.hidden, 'the same connections show on the entrance-selection map');
  ok(w.save() === before, 'showing and switching the map changes no game or multiplayer state');
}
// Paper sounds follow the same unfolding clock as the visual hinge angles.
{
  const k = pack(false); k.P.open('map'); const times = [];
  for (let t = 0; t < 2; t += 1 / 120) { const before = k.sounds.length; k.P.tick(1 / 120); if (k.sounds.length > before) times.push(t); }
  ok(times.length === 4 && times.every((t, i) => Math.abs(t - [.2, .5, .8, 1.18][i]) < .055), 'map rustles land on the four visual hinge beats');
  k.P.open('map'); k.P.tick(.03); k.P.open(null); const count = k.sounds.length;
  for (let i = 0; i < 240; i++) k.P.tick(1 / 120);
  ok(k.sounds.length === count, 'closing a map cancels its remaining fold sounds');
}
{
  const k = pack(true); k.P.open('map'); k.P.tick(2);
  ok(k.sounds.filter(n => n === 'paper-fold').length === 1, 'reduced motion has one immediate rustle instead of delayed phantom folds');
  k.P.open('notes'); ok(k.sounds.at(-1) === 'book-open' && k.el.querySelector('.pp-book').cls.has('lift'), 'book opening sound and visual lift start together');
  k.P.away(); ok(k.sounds.at(-1) === 'book-close' && k.el.querySelector('.pp-book').cls.has('out'), 'book closing sound begins with the downward movement');
}
// The crown's pack art is an image: dragging it must not assume every item is a canvas.
{ const k = pack(), pic = El(); delete pic.getContext; const ghost = El(); delete ghost.getContext; pic.cloneNode = () => ghost;
  const query = k.it.querySelector; k.it.querySelector = s => s === 'canvas' ? null : s === 'img' ? pic : query(s);
  k.grab(); k.fire('pointerup', 900, 600); ok(k.dropped.join() === 't0' && ghost.removed, 'the crown image can be dragged out of the pack and its ghost is removed'); }
{ const k = pack(); k.grab(); k.fire('pointerup', 900, 600); ok(k.dropped.join() === 't0', 'dragged off the pack, it is put down'); }
{ const k = pack(); k.grab(); k.fire('pointerup', 230, 230); ok(!k.dropped.length, 'let go of inside it, it is not'); }
{ const k = pack(); k.grab(); const gh = k.ghost(); k.P.open(null); k.box.rect = El().rect; k.fire('pointerup', 230, 230);
  ok(!k.dropped.length, 'hit while dragging, with the pack closed on him, he has not put it down'); ok(gh.removed && k.it.style.opacity === '', 'and its picture is gone from the screen'); }
{ const k = pack(); k.grab(); k.fire('pointerup', 900, 600, 2); k.fire('pointercancel', 0, 0, 2); ok(!k.dropped.length, 'another finger lifting does not put it down'); k.fire('pointerup', 900, 600); ok(k.dropped.join() === 't0', 'and the one holding it still does'); }
{ const k = pack(), cv = k.el.querySelector('.pp-draw canvas'); cv.rect = { left: 0, top: 0, right: 1000, bottom: 700, width: 1000, height: 700 }; cv.setPointerCapture = () => {}; k.P.open('draw');
  cv.onpointerdown({ button: 0, pointerId: 1, clientX: 200, clientY: 200 }); cv.onpointermove({ pointerId: 1, clientX: 300, clientY: 300 }); k.P.open(null); k.fire('pagehide');
  const d = k.saved.length && JSON.parse(k.saved.at(-1)); ok(d && d.pages[0].length === 1 && !('id' in d.pages[0][0]), 'a line he was drawing when he was hit is kept, even if the page is closed at once'); }
/* ---- a phone that does not say it is one (Ric, 2026-12-03: "Mobile doesn't have a way to open maps or backpack or
   anything"): the first finger brings Menu, Pack and Light, and a mouse click on a touch-screen laptop takes them away */
{ const g = page(); g.enter(); const shown = () => ['tp', 'tm', 'tl'].every(i => !g.$(i).hidden);
  ok(!shown(), 'with a mouse there are no touch buttons'); g.lands('touch'); ok(shown(), 'a finger on the screen brings Menu, Pack and Light');
  g.lands('mouse'); ok(shown(), 'a phone that calls the same tap a mouse keeps them'); g.run(2); g.lands('mouse'); ok(!shown(), 'and a real mouse click later takes them away again');
  g.lands('touch'); for (const i of ['tp', 'tm', 'tl']) g.$(i).hidden = true; g.run(.5); ok(shown(), 'buttons a missed step left hidden are back within half a second');
  const h = page(); h.enter(); h.finger(); h.lands('tap'); ok(['tp', 'tm', 'tl'].every(i => !h.$(i).hidden), 'a phone whose taps come only as touches and mouse pointers still gets them'); }
/* ---- every figure keeps its own picture (Ric, 2026-12-03: cataphiles drawn as him, "They still point the same way I
   do and dress the same way as me"): a browser may copy a stamped canvas only when the frame is shown, so two figures
   in one frame must never be painted on the same canvas */
{ const self = {}, made = [], cv = () => { const c = { width: 0, height: 0, pix: null }; c.getContext = () => ({ createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }), putImageData: d => { c.pix = d.data.slice(); }, drawImage() {} }); made.push(c); return c; };
  new Function('self', 'document', readFileSync(at('draw/person2d.js'), 'utf8'))(self, { createElement: cv });
  const w = C.create(map, { above: true, game: 1 }), P = self.CatacombsPerson.Painter(), me = { ...w.me, level: 0, up: 1, climb: 0, prone: 0, lit: true };
  const cat = { id: 'c', level: 0, x: 0, y: 0, dir: 2, phase: 'walk', gait: .3, coat: 0, has: [], arm: null, swing: 0 };
  const a = P.other(cat, w.RULES, 1, 1), b = P.person(me, w.RULES, 1, 1), same = (x, y) => x.pix.length === y.pix.length && x.pix.every((v, i) => v === y.pix[i]);
  ok(a !== b, 'a cataphile and the man are painted on different canvases');
  ok(!same(a, b), "and the cataphile's canvas still holds the cataphile once the man has been painted"); }
/* ---- every kind of thing to search has its drawing, its inside and its covers ---- */
{ let drawn = 0; const self = {}, cv = () => { const c = El(); c.getContext = () => ({ fillRect() { drawn++; } }); return c; };
  new Function('self', 'document', readFileSync(at('draw/things2d.js'), 'utf8'))(self, { createElement: cv }); const n = () => { drawn++; }, K = Object.keys(C.RULES.slots), T = self.CatacombsThings.THINGS({ fill: n, cap: n, oval: n, box: n, rbox: n, ring: n, tex: (f, x, y, r, col) => { n(); col(x, y, -1); }, M: .029 });
  const src = readFileSync(at('draw/things2d.js'), 'utf8'), has = (name, k) => new RegExp('\n    ' + k + ':').test(src.slice(src.indexOf('const ' + name + ' = {')));
  ok(K.every(k => { let all = true; for (const s of [.05, .5, .95]) for (const open of [false, true]) { drawn = 0; T[k]({ s, open }); all = all && drawn > 5; } drawn = 0; self.CatacombsThings.panel(k, 100, 90); self.CatacombsThings.cover(k, 3); return all && drawn > 500 && has('PANEL', k) && has('COVER', k); }), `each thing to search is drawn, shut and gone through, inside and over (${K.join(', ')})`); }
/* ---- the close-ups and every script parse ----  the pictures are the mockup's (make-closeups.mjs), and a script that
   does not parse leaves the page saying it needs WebGL, which no other test here would notice (it happened, 2026-12-01) */
{ let same = true; try { execFileSync('node', [fileURLToPath(at('tools/make-closeups.mjs')), '--check']); } catch (e) { same = false; } ok(same, "the close-ups in the game are the mockup's");
  const bad1 = ['rules/ground.js', 'rules/mobs.js', 'rules/core.js', 'draw/closeup.js', 'sounds/sounds.js', 'sounds/sound-scene.js', 'sounds/catalogue.js', 'draw/things2d.js', 'draw/person2d.js', 'draw/view2d.js', 'draw/graffiti.js', 'draw/papers.js'].filter(f => { try { new Function(readFileSync(at(f), 'utf8')); return false; } catch (e) { return true; } });
  ok(!bad1.length, `every script the page loads parses (${bad1.join(', ') || 'all'})`); }
/* a letter read beside the open pack, and the map, notebook and sketchbook put back into the pack they came out of
   (Ric, 2026-12-03: "letters should open next to the backpack", "when exiting map or scratchpaper it should go to the backpack first") */
{ const pj = readFileSync(at('draw/papers.js'), 'utf8'), ix = readFileSync(at('index.html'), 'utf8');
  ok(pj.includes('openUp(o); fromPack = true;') && pj.includes('openUp(back ? "pack" : null)') && pj.includes('["map", "notes", "draw"].includes(open)'), 'the map, notebook and sketchbook taken out of the pack go back into it');
  ok(ix.includes('document.body.classList.add("reading")') && ix.includes('body.reading #papers{left:46vw}') && !ix.includes('papers.open(null); if (t.what === "piece")'), 'a letter opens beside the pack, which stays open'); }
/* the rules' `me` is players[0], the host: a call from a page that leaves the player out asks about the host, which in a
   server showed everybody the host's prompt (Ric, 2026-12-03). Every page-side call names its player. */
{ const core = readFileSync(at('rules/core.js'), 'utf8'), names = [...core.matchAll(/function (\w+)\([^)]*= me\b/g)].map(m => m[1]);
  const files = ['index.html', 'draw/view2d.js', 'draw/papers.js', 'draw/crown.js', 'sounds/sound-scene.js'], left = [];
  for (const n of files) { const t = readFileSync(at(n), 'utf8'); for (const k of names) if (t.includes('world.' + k + '()')) left.push(n + ': ' + k); }
  ok(names.includes('nearby') && !left.length, "the page asks the rules about its own player, never the host by default (" + (left.join(', ') || 'none') + ')'); }
if (bad) { console.error(bad + ' failed'); process.exit(1); } else console.log('catacombs page: all ok');
