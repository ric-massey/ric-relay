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
  const e = { cls, on, style: { setProperty(k, v) { this[k] = v; } }, dataset: {}, hidden: false, textContent: '', rect: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, removed: false,
    classList: { add: (...a) => a.forEach(c => cls.add(c)), remove: (...a) => a.forEach(c => cls.delete(c)), toggle: (c, v) => { v ? cls.add(c) : cls.delete(c); }, contains: c => cls.has(c) },
    addEventListener: (t, f) => (on[t] = on[t] || []).push(f), querySelector: s => { if (!found.has(s)) found.set(s, El()); return found.get(s); }, querySelectorAll: () => [],
    append(...nodes) { (e.appended ||= []).push(...nodes); }, remove() { e.removed = true; }, focus() {}, blur() {}, setAttribute() {}, cloneNode: () => (e.clone = El()), closest: () => null, getBoundingClientRect: () => e.rect, lastChild: {},
    toDataURL: () => "data:image/png;base64,map", getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) };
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
function pack(reduced = true, model = null, width = 1280, height = 800, extraHooks = {}) {
  const on = {}, saved = [], sounds = [], el = El(), dropped = [], self = { CATACOMBS_FLOORS: require('../map/floors.js') }, world = model || { me: { bag: [], arm: null, charge: 1, look: 0 }, entrances: [], power: () => 1, lightOf: () => 1, held: () => null, offMap: () => false, scale: 1 };
  const faces = Array.from({ length: 8 }, () => El()), cols = Array.from({ length: 4 }, () => El()), bottoms = Array.from({ length: 4 }, () => El());
  el.querySelectorAll = s => s === '.pp-pan .f' ? faces : s === '.pp-col' ? cols : s === '.pp-pan[data-r="1"]' ? bottoms : [];
  const env = { self, document: { body: El(), createElement: () => El(), createElementNS: () => { const e = El(); e.setAttribute = (k, v) => e[k] = v; return e; } }, localStorage: { getItem: () => null, setItem(k, v) { saved.push(v); } }, matchMedia: () => ({ matches: reduced }), innerWidth: width, innerHeight: height, addEventListener: (t, f) => (on[t] = on[t] || []).push(f), setTimeout: () => 1, clearTimeout() {} };
  new Function(...Object.keys(env), readFileSync(at('draw/papers.js'), 'utf8'))(...Object.values(env));
  const P = self.CatacombsPapers(el, world, model ? map.sheet : { x: 0, y: 0, w: 1, h: 1 }, { closed() {}, drop: id => dropped.push(id), sound: name => sounds.push(name), ...extraHooks }), box = el.querySelector('.pp-bag'), it = El(); it.dataset.t = 't0';
  const fire = (t, x, y, pointerId = 1) => (on[t] || []).forEach(f => f({ clientX: x, clientY: y, pointerId, pointerType: 'mouse' }));
  P.open('pack'); box.rect = { left: 100, top: 100, right: 500, bottom: 400, width: 400, height: 300 };
  const grab = () => { el.querySelector('.pp-pack').on.pointerdown.forEach(f => f({ button: 0, pointerId: 1, clientX: 200, clientY: 200, target: { closest: s => s === '[data-t]' ? it : null } })); fire('pointermove', 230, 230); };
  const strokes = [], ink = el.querySelector('.pp-ink'); ink.append = (...p) => strokes.push(...p); Object.defineProperty(ink, 'textContent', { get: () => '', set() { strokes.length = 0; } });
  el.rect = { left: 0, top: 0, right: width, bottom: height, width, height };
  const hold = el.querySelector('.pp-hold'); hold.rect = { left: 30, top: 60, width: width - 60, height: height - 180 };
  const gesture = (where, kind, x, y, id = 1, pointerType = 'touch') => where['onpointer' + kind]({ clientX: x, clientY: y, pointerId: id, pointerType, button: 0, target: { closest: () => null }, preventDefault() {}, stopPropagation() {} });
  return { body: env.document.body, strokes, faces, cols, hold, gesture, saved, sounds, el, P, box, it, fire, grab, dropped, ghost: () => it.querySelector('canvas').clone };
}
// The marked sheet is the base texture, with the same coordinate frame as the player and entrance markers.
{
  const w = C.create(map, { above: true, calm: true, game: 1 }); w.scale = map.scale;
  const before = w.save(), k = pack(true, w), svg = readFileSync(at('map/floor1.svg'), 'utf8'); k.P.open('map');
  const markers = [...svg.matchAll(/<g data-down="([^"]+)" transform="translate\(([-.\d]+) ([-.\d]+)\)"/g)];
  const expected = [...w.levels[0].downs, { id: 'ramp', x: w.ramp.top[0], y: w.ramp.top[1] }];
  ok(markers.length === 10 && expected.every(s => {
    const m = markers.find(m => m[1] === s.id), x = (s.x * map.scale - map.sheet.x) / map.sheet.w * 1290, y = (s.y * map.scale - map.sheet.y) / map.sheet.h * 930;
    const spot = k.P.spot(s);
    return m && Math.abs(+m[2] - x) < .001 && Math.abs(+m[3] - y) < .001 && Math.abs(spot[0] - (x + 24) / 1338 * 1290) < .001 && Math.abs(spot[1] - (y + 48) / 1002 * 930) < .001;
  }), 'the marked base sheet and player marker agree on every shaft and the sloping descent');
  ok(svg.includes('viewBox="-24 -48 1338 1002"') && markers.every(m => +m[2] >= -24 && +m[2] < 1314), 'the base sheet includes a paper margin for the west-edge shaft');
  ok((svg.match(/class="down-ring" r="5"/g) || []).length === 10 && (svg.match(/class="down-dot" r="1.8"/g) || []).length === 10, 'every connection is printed on the base sheet with the matching circle and centre dot');
  ok(k.faces.every(f => f.style.backgroundImage.includes('map/floor1.svg')), 'the open spread prints the marked base map');
  ok(!k.el.innerHTML.includes('pp-floors') && k.el.innerHTML.includes('pp-mapcase'), 'the maps live in a book with no row of floor tabs');
  k.P.floor(1); ok(k.faces.every(f => f.style.backgroundImage.startsWith('url("data:image/png')) && k.el.querySelector('.pp-low').hidden && k.el.querySelector('.pp-rise').style.visibility === '', 'floor 2 fills the same spread with its own map texture');
  k.P.floor(0); ok(k.faces.every(f => f.style.backgroundImage.includes('map/floor1.svg')), 'returning to floor 1 restores the marked base sheet');
  k.P.open('choose'); ok(k.faces.every(f => f.style.backgroundImage.includes('map/sheet.jpg')) && k.el.querySelector('.pp-mapnav').hidden && !k.el.querySelector('.pp-spawn-downs').hidden, 'spawn selection restores the original survey and its separate markers, with no book navigation');
  const shaft = expected[0], spawnSpot = k.P.spot(shaft);
  ok(Math.abs(spawnSpot[0] - (shaft.x * map.scale - map.sheet.x) / map.sheet.w * 1290) < .001 && Math.abs(spawnSpot[1] - (shaft.y * map.scale - map.sheet.y) / map.sheet.h * 930) < .001, 'spawn selection keeps the original unpadded survey coordinates');
  ok(w.save() === before, 'opening and turning the book changes no game or multiplayer state');
  let fresh = true; try { execFileSync('node', [fileURLToPath(at('tools/build-floor1.mjs')), '--check']); } catch { fresh = false; }
  ok(fresh, 'the marked base map matches the real ground and original survey');
}
// PC arrows turn a two-sided leaf at the centre; repeated clicks cannot interrupt a turn.
{
  const k = pack(false), label = () => k.el.querySelector('.pp-map-floor').textContent, book = k.el.querySelector('.pp-mapcase');
  const leaf = () => k.hold.appended.filter(e => e.className === 'pp-leaf').at(-1);
  k.P.open('map');
  ok(k.el.querySelector('.pp-map').cls.has('flat') && k.sounds.at(-1) === 'book-open', 'the carried map opens as a full book spread');
  for (let floor = 2; floor <= 4; floor++) {
    const before = k.sounds.length; k.el.querySelector('.pp-map-next').onclick(); const page = leaf();
    ok(label() === 'Floor ' + floor && book.cls.has('turning') && page.style.transformOrigin === '0 50%' && page.appended.length === 2, `the next map turns the right leaf about the centre, with front and back faces (${floor})`);
    k.el.querySelector('.pp-map-next').onclick(); ok(label() === 'Floor ' + floor, 'a second click waits for the current turn');
    k.P.tick(.3); ok(/^rotateY\(-/.test(page.style.transform), 'next turns the leaf leftwards');
    k.P.tick(.4); ok(page.removed && !book.cls.has('turning') && k.sounds.length - before === 1 && k.sounds.at(-1) === 'page-turn', 'the completed turn removes its copies and plays one page sound');
  }
  k.el.querySelector('.pp-map-next').onclick(); ok(label() === 'Floor 4' && k.el.querySelector('.pp-map-next').disabled, 'the right arrow stops at floor 4');
  for (let i = 0; i < 3; i++) { k.el.querySelector('.pp-map-prev').onclick(); const page = leaf(); k.P.tick(.3); ok(page.style.transformOrigin === '100% 50%' && /^rotateY\([\d.]+deg/.test(page.style.transform), 'previous turns the left leaf rightwards'); k.P.tick(.4); }
  k.el.querySelector('.pp-map-prev').onclick(); ok(label() === 'Floor 1' && k.el.querySelector('.pp-map-prev').disabled, 'the left arrow stops at floor 1');
  k.el.querySelector('.pp-map-next').onclick(); const page = leaf(); k.P.open(null);
  ok(page.removed && !book.cls.has('turning'), 'closing during a turn removes the animated leaf');
  k.P.open('map'); ok(label() === 'Floor 1', 'the book always opens on the marked base map');
}
// Mobile: left advances, right goes back; cancelled touches, vertical drags and pinching do not turn pages.
{
  const k = pack(true, null, 375, 812), label = () => k.el.querySelector('.pp-map-floor').textContent, rail = k.el.querySelector('.pp-mapnav');
  const swipe = (where, dx, cancel = false) => { k.gesture(where, 'down', 100, 180); k.gesture(where, 'move', 100 + dx, 180); k.gesture(where, cancel ? 'cancel' : 'up', 100 + dx, 180); };
  k.P.open('map'); swipe(k.hold, -110); ok(label() === 'Floor 2', 'a leftward mobile swipe advances to floor 2');
  swipe(k.hold, 110); ok(label() === 'Floor 1', 'a rightward mobile swipe returns to floor 1');
  swipe(k.hold, -110, true); ok(label() === 'Floor 1', 'a cancelled swipe cannot turn the page');
  k.gesture(k.hold, 'down', 100, 100); k.gesture(k.hold, 'move', 108, 230); k.gesture(k.hold, 'up', 108, 230); ok(label() === 'Floor 1', 'vertical panning does not turn a page');
  k.gesture(k.hold, 'down', 100, 100, 1); k.gesture(k.hold, 'down', 200, 100, 2); k.gesture(k.hold, 'move', 300, 100, 2); k.gesture(k.hold, 'up', 300, 100, 2); k.gesture(k.hold, 'up', 100, 100, 1);
  ok(label() === 'Floor 1', 'pinching zooms without accidentally turning the page');
  swipe(k.hold, 110); ok(label() === 'Floor 1', 'one finger pans the zoomed map instead of changing floors');
  swipe(rail, -110); ok(label() === 'Floor 2', 'the bottom edge still turns pages while zoomed');
  k.P.open('choose'); swipe(rail, 110); ok(label() === 'Floor 1', 'the entrance-selection map cannot be swiped to a lower floor');
}
// Ric's phone can announce a touch as a mouse pointer: use the game's established touch mode too.
{
  const k = pack(true, null, 375, 812), label = () => k.el.querySelector('.pp-map-floor').textContent;
  const swipe = () => { k.gesture(k.hold, 'down', 80, 160, 1, 'mouse'); k.gesture(k.hold, 'move', -50, 160, 1, 'mouse'); k.gesture(k.hold, 'up', -50, 160, 1, 'mouse'); };
  k.P.open('map'); swipe(); ok(label() === 'Floor 1', 'a real mouse drag still pans instead of changing maps');
  k.P.open('map'); k.body.classList.add('touch'); swipe(); ok(label() === 'Floor 2', 'a phone reporting mouse pointers can still swipe between maps');
}
// The new book viewport must not change where the Crown's tracing sheet lands on floor 2.
{
  const F = require('../map/floors.js').find(f => f.L === 1), cut = { x: 40, y: -20, size: 40, tomb: [41, -19] }, tracing = El(); let placed;
  const k = pack(true, null, 375, 812, { crownMap: () => ({ id: 'g1', lined: false, cut }), crownSheet: () => tracing, crownLine: (id, x, y, q, done) => { placed = [id, x, y, q]; done(false); } });
  const beforeSound = k.sounds.length; k.P.open('map', null, 1);
  ok(k.el.querySelector('.pp-map-floor').textContent === 'Floor 2' && k.sounds.length - beforeSound === 1, 'opening the Crown tracing selects floor 2 directly, with one book-opening sound');
  const scale = Math.min(1290 / (F.box[2] - F.box[0]), 930 / (F.box[3] - F.box[1])), x0 = (1290 - (F.box[2] - F.box[0]) * scale) / 2, y0 = (930 - (F.box[3] - F.box[1]) * scale) / 2;
  const zoom = Math.min(1.15, (375 - 60) * .96 / 1290, (812 - 180) * .94 / 930), x = 100 + (x0 + (cut.x - F.box[0]) * scale - 1290 / 2) * zoom, y = 100 + (y0 + (cut.y - F.box[1]) * scale - 930 / 2) * zoom;
  tracing.onpointerdown({ clientX: 100, clientY: 100, pointerId: 1, preventDefault() {}, stopPropagation() {} }); tracing.onpointermove({ clientX: x, clientY: y }); tracing.onpointerup();
  ok(placed && placed[0] === 'g1' && Math.hypot(placed[1] - cut.x, placed[2] - cut.y) < .001, 'the Crown tracing map still lines up in real floor coordinates inside the phone-sized book');
}
// Drawing on a leaf must not be mistaken for a page swipe, and each leaf keeps its own marks.
{
  const k = pack(true, null, 375, 812), label = () => k.el.querySelector('.pp-map-floor').textContent;
  k.P.open('map'); k.el.querySelector('.pp-pen').on.click[0]({ target: { closest: () => ({ dataset: { pen: 'on' } }) } });
  k.gesture(k.hold, 'down', 100, 180); k.gesture(k.hold, 'move', 220, 180); k.gesture(k.hold, 'up', 220, 180);
  ok(label() === 'Floor 1' && k.strokes.length === 1, 'a horizontal pencil line draws on the map without turning it');
  const line = k.strokes[0].d; k.P.floor(1); ok(k.strokes.length === 0, 'floor 2 starts with its own blank annotation layer');
  k.P.floor(0); ok(k.strokes.length === 1 && k.strokes[0].d === line, 'turning back restores the exact pencil line');
}
// Mobile paper light stays in the middle through dragging; desktop light still follows the mouse.
{
  const k = pack(true, null, 375, 812), light = k.el.querySelector('.pp-map').style;
  k.body.classList.add('touch'); k.P.open('map'); k.P.tick(.1);
  const middle = [light['--map-mx'], light['--map-my']];
  k.fire('pointermove', 2, 3); k.P.tick(.1); k.fire('pointermove', 370, 805); k.P.tick(.1);
  ok(middle[0] === k.hold.rect.width / 2 + 'px' && middle[1] === k.hold.rect.height / 2 + 'px' && light['--map-mx'] === middle[0] && light['--map-my'] === middle[1], 'mobile map light stays at the centre of the spread regardless of finger position');
  ok(k.el.style['--mx'] === '187.5px' && k.el.style['--my'] === '406px', 'the mobile pack and notebooks also have a fixed central light');
  k.body.classList.remove('touch'); k.fire('pointermove', 60, 90); k.P.tick(.5);
  ok(light['--map-mx'] !== middle[0] && light['--map-my'] !== middle[1], 'desktop paper light still follows the cursor');
}
// Only the spawn map keeps its old four-hinge unfolding and sounds.
{
  const k = pack(false); k.P.open('choose'); const times = [];
  for (let t = 0; t < 2; t += 1 / 120) { const before = k.sounds.length; k.P.tick(1 / 120); if (k.sounds.length > before) times.push(t); }
  ok(times.length === 4 && times.every((t, i) => Math.abs(t - [.2, .5, .8, 1.18][i]) < .055), 'spawn map rustles still land on the four original hinge beats');
  k.P.open('choose'); k.P.tick(.03); k.P.open(null); const count = k.sounds.length;
  for (let i = 0; i < 240; i++) k.P.tick(1 / 120);
  ok(k.sounds.length === count, 'closing the spawn map cancels its remaining fold sounds');
}
{
  const k = pack(true); k.P.open('choose'); k.P.tick(2);
  ok(k.sounds.filter(n => n === 'paper-fold').length === 1, 'reduced motion gives the spawn map one immediate rustle');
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
if (bad) { console.error(bad + ' failed'); process.exit(1); } else console.log('catacombs page: all ok');
