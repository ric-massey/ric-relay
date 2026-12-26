// The page and the pack, without a browser: index.html's own script and papers.js run on stand-in elements, with
// the clock and the timers worked by hand. For what goes wrong between the rules and the page.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';
import { flat, pageFiles, pageScript, pageText } from './page-source.mjs';
const require = createRequire(import.meta.url), map = require('../map/map-data.js'), C = require('../rules/core.js'), at = f => new URL('../' + f, import.meta.url);
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };

/* An element that holds classes and listeners, and makes whatever it is asked for. */
function El() {
  const cls = new Set(), found = new Map(), on = {};
  const e = { cls, on, style: { setProperty() {} }, dataset: {}, hidden: false, textContent: '', rect: { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 }, removed: false,
    classList: { add: (...a) => a.forEach(c => cls.add(c)), remove: (...a) => a.forEach(c => cls.delete(c)), toggle: (c, v) => { v ? cls.add(c) : cls.delete(c); }, contains: c => cls.has(c) },
    addEventListener: (t, f) => (on[t] = on[t] || []).push(f), querySelector: s => { if (!found.has(s)) found.set(s, El()); return found.get(s); }, querySelectorAll: () => [],
    append() {}, remove() { e.removed = true; }, focus() {}, blur() {}, setAttribute() {}, cloneNode: () => (e.clone = El()), closest: () => null, getBoundingClientRect: () => e.rect, lastChild: {}, firstChild: { style: {} },
    getContext: () => new Proxy({}, { get: () => () => {}, set: () => true }) };
  return e;
}
function page(realScreens = false, opt = {}) {
  const ids = new Map(), on = {}, timers = [], calls = []; let now = 0, frame = [], hooks, draws = 0, blood = 0;
  const $ = i => { if (!ids.has(i)) ids.set(i, El()); return ids.get(i); };
  for (const id of ['bottles', 'dialer', 'end', 'tutpage']) $(id).hidden = true;
  const root = El(); root.requestFullscreen = () => Promise.resolve();
  const document = { getElementById: $, body: El(), documentElement: root, elementFromPoint: (...xy) => opt.hit?.(...xy), querySelector: () => El(), addEventListener() {}, createElement: () => El(), hidden: false };
  const papers = { showing: null, open(w, ask) { papers.showing = w; calls.push([w, ask]); if (!w) hooks.closed(); }, away() { papers.open(null); }, tick() {}, fill() {}, full: () => papers.showing === "search", tell() {}, saw() {},
    moveMap: (...args) => calls.push(['moveMap', ...args]), turn: dir => calls.push(['turn', dir]) };
  let crownScreens = { showing: null, show(what) { this.showing = what; }, away() { this.showing = null; }, paint() {}, sheet() {}, shape() {} };
  const screenRoot = {}; if (realScreens) new Function('self', 'document', readFileSync(at('draw/crown.js'), 'utf8'))(screenRoot, document);
  const env = { performance: { now: () => now }, document, location: opt.location || { search: '' }, history: { replaceState: (a, b, u) => calls.push(['url', u]) }, matchMedia: () => ({ matches: false }), localStorage: { getItem: k => (opt.store || {})[k] ?? null, setItem: (k, v) => { if (opt.store) opt.store[k] = v; } }, navigator: opt.navigator, innerWidth: 1280, innerHeight: 800, self: { CatacombsMulti: require('../rules/multi.js'), CatacombsGround: require('../rules/ground.js'), ...opt.self },
    requestAnimationFrame: f => { frame.push(f); }, setTimeout: (f, ms = 0) => { timers.push({ f, t: now + ms }); return timers.length; }, clearTimeout() {}, addEventListener: (t, f) => (on[t] = on[t] || []).push(f),
    CATACOMBS_MAP: map, Catacombs: { ...C, create: (m, o) => C.create(m, { ...o, game: 1 }) }, CatacombsView2D: () => ({ draw: () => { draws++; return { sx: 0, sy: 0 }; }, splash() { blood++; }, clearBlood() { blood = 0; }, snap() {}, hideTags() {} }), CatacombsPapers: (el, w, s, h) => { hooks = h; return papers; },
    CatacombsWorksScreen: () => ({ showing: false, tick() {}, event() {}, away() {}, pad() {} }),
    CatacombsCrownScreens: (el, h) => { if (realScreens) crownScreens = screenRoot.CatacombsCrownScreens(el, h); return crownScreens; } };
  const src = pageScript();
  new Function(...Object.keys(env), src)(...Object.values(env));
  const run = s => { for (let t = 0; t < s; t += 1 / 60) { now += 1000 / 60; for (const x of timers.filter(x => x.t <= now)) { timers.splice(timers.indexOf(x), 1); x.f(); } const ff = frame; frame = []; ff.forEach(f => f(now)); } };
  const G = env.self.CATACOMBS, enter = () => { G.choose('Choose where to go in.'); run(1.2);   // a world of its own, as the title runs behind it: there is no single player button (2026-12-04)
    hooks.enter(G.world.entrances[0].id); run(2.8); };
  const key = code => { let kept = true; on.keydown.forEach(f => f({ code, target: {}, preventDefault() { kept = false; } })); return kept; }, keyUp = code => (on.keyup || []).forEach(f => f({ code }));
  const lands = type => { if (type === 'touch') (on.touchstart || []).forEach(f => f({ target: {} })); (on.pointerdown || []).forEach(f => f({ pointerType: type === 'tap' ? 'mouse' : type, target: {}, preventDefault() {} })); };
  const finger = () => (on.touchstart || []).forEach(f => f({ target: {} }));
  return { draws: () => draws, blood: () => blood, screens: crownScreens, body: document.body, finger, lands, key, keyUp, useKit: t => hooks.use(t), $, run, enter, calls, papers, G, esc: () => on.keydown.forEach(f => f({ code: 'Escape', target: {}, preventDefault() {} })) };
}

// A carried map stops drawing the cave, without pausing time, multiplayer actions or damage (Ric, 2026-12-04).
{ const g = page(); g.enter(); const w = g.G.world; w.me.climb = 0;
  g.papers.open('map'); const n = g.draws(), t = w.time; g.run(.4);
  ok(g.draws() === n && w.time > t + .3, 'while reading the map, the world keeps stepping and the cave is not redrawn');
  w.hurt(w.me, .1, 0); g.run(.05);
  ok(!g.papers.showing && g.draws() > n, 'damage closes the map and immediately resumes cave drawing');
  g.papers.open('map'); const m = g.draws(); g.papers.open(null); g.run(.05);
  ok(g.draws() > m, 'putting the map away also resumes drawing'); }

// the washerwoman's black lifts the moment she has not got you: dead in it, it hid the death screen for up to 20 s (2026-12-25)
{ let up = false; const g = page(false, { self: { CatacombsCloseups: () => ({ get dark() { return up; }, black() { up = true; }, lift() { up = false; }, play() {}, load() {} }) } }); g.enter(); const w = g.G.world, p = w.me; p.climb = 0;
  p.held = { by: 'her', struggle: 0 }; up = true; g.run(.5); ok(up, 'black for as long as she has you'); w.hurt(p, 2, 0); p.held = null; g.run(.05); ok(!up, 'and gone if you die in it'); }

/* every line that names a key marks it to be drawn as one (Ric, 2026-12-22: "the box around the button") */
{ const src = ['loop', 'world'].map(n => readFileSync(new URL(`../page/${n}.js`, import.meta.url), 'utf8')).join('\n').replace(/\/\*[\s\S]*?\*\//g, ''); ok(!/(Press|Tap|Hold) (\$\{|Pack\b|Chalk\b)|"Press " \+/.test(src) && /Press \[\[/.test(src), "the game's own lines box the key they name"); }

/* ---- the tutorial (page/tutorial.js, docs/TUTORIAL.md): start to end on the game's own rules, never in a server ---- */
{ const went = [], g = page(false, { location: { search: '', pathname: '/catacombs/', replace: u => went.push(u), reload: () => went.push('reload') } }), w = g.G.world, T = g.G.tutorial, X = 680, Y = 628;
  g.$('ttut').onclick(); g.run(1.5); const p = w.me, to = (x, y, l = p.level) => { Object.assign(p, { x: X + x, y: Y + y, level: l, vx: 0, vy: 0 }); g.run(.2); }, put = what => p.bag.find(t => t.what === what);
  ok(g.G.state === 'play' && T.step === 'intro' && !p.out && p.level === 0, 'the Tutorial button starts in the house, on the page that says what the game is');
  { const css = readFileSync(new URL('../page/page.css', import.meta.url), 'utf8'), low = [...css.matchAll(/([^{}]*#tut\b[^{}]*)\{([^{}]*)\}/g)].filter(([, sel, b]) => sel.split(',').some(q => /#tut[.\w:()-]*$/.test(q.trim())) && /(^|[\s;])(bottom:(?!\s*auto)|top:\s*auto|left:\s*auto)/.test(b));
    ok(!low.length && !/lesson[^{}]*#say/.test(css), "every instruction of the tutorial's is top left, and the game's own line stays where the real game has it (Ric, 2026-12-22)"); }
  T.press[0](); g.run(.2); ok(T.step === 'pack' && p.torchless && p.charge === 0, 'Start, and the first thing is the backpack (Ric, 2026-12-23)');
  g.key('KeyF'); g.run(3); ok(!p.lamp, 'no light before he has it'); to(1, 2.2); g.key('KeyE'); g.run(3); ok(!T.torch, 'nor the nightstand before the backpack');
  const shutDoor = () => w.levels[0].dist(X + 6.5, Y + 3.5) < 0;
  to(5.8, 3.5); ok(shutDoor() && g.$('say').textContent === 'E: open the door', 'the way to the cellar is behind a shut door'); g.key('KeyE'); g.run(.1); ok(shutDoor() && /locked/.test(g.$('say').textContent), 'and it is locked without the key');
  to(10.9, .3); g.key('KeyE'); g.run(.1); ok(T.packed && put('doorkey') && /skeleton/.test(put('slip').text) && T.step === 'see-notes', 'the backpack is in another room, with the key and the note in it, and then he is shown what is in it');
  ok(T.step === 'see-notes', 'the notebook first, with the note (Ric, 2026-12-23): the kit is for when he is hit'); let read = false; g.papers.read = () => read; g.papers.open('notes'); g.run(.1); g.papers.open(null); g.run(.1); ok(T.step === 'see-notes', 'opening it is not enough: the note has to be read'); g.papers.open('notes'); read = true; g.run(.1); ok(T.step === 'see-notes', 'and he may read it as long as he likes'); g.papers.open(null); g.run(.1);
  { const shut = () => { g.papers.open(null); g.run(.1); }; ok(T.step === 'see-map' && !g.papers.showing, 'then the map'); g.papers.sheet = 0; g.papers.open('pack'); g.run(.1); ok(T.step === 'see-map', 'opening the pack is not enough');
    g.papers.open('map'); g.run(.1); shut(); ok(T.step === 'see-map', "nor opening the map: he has to turn to the cellar, where the chest is (Ric, 2026-12-23)"); g.papers.open('map'); g.papers.sheet = 1; g.run(.1); ok(T.step === 'see-map', 'and he may look as long as he likes'); shut(); }
  ok(T.step === 'guide' && !g.papers.showing, 'the Guide is asked for and never opens by itself'); g.papers.open('guide'); g.run(.1); g.papers.open(null); g.run(.1); ok(T.step === 'guide', 'and only the skeletons\' page will do');
  T.book = { showing: 'walldead' }; g.papers.open('guide'); T.book = { showing: 'walldead' }; g.run(.1); g.papers.open(null); g.run(.1); ok(T.step === 'take-torch', 'read, and back for his flashlight');
  to(5.8, 3.5); g.key('KeyE'); g.run(.1); ok(shutDoor() && /nightstand/.test(g.$('say').textContent), 'the cellar stays shut without it'); g.run(3.5);
  to(1, 2.2); ok(g.$('say').textContent === 'E: open the nightstand', 'the nightstand says what it is'); g.key('KeyE'); g.run(.2); w.grab(p, 0); g.run(.1); ok(T.torch && !p.torchless && !put('flashlight') && p.charge === 0 && !g.papers.showing, 'the flashlight is out of it and in his hand, empty');
  to(5.8, 3.5); g.key('KeyE'); g.run(.1); ok(shutDoor() && /batteries/.test(g.$('say').textContent), 'the cellar stays shut till there are batteries in it');
  ok(w.RULES.fixed.includes('flashlight'), 'his flashlight has no Drop');
  ok(T.step === 'torch' && p.charge === 0 && !/sketchbook/.test(T.step), 'then its batteries: it is empty'); g.papers.open('pack'); g.run(.2); ok(T.step === 'torch', 'and stays so till he does it');
  { const sets = () => p.bag.filter(t => t.what === 'cells').length, n = sets(); g.useKit(put('cells')); g.papers.open(null); g.run(3); ok(T.step === 'worn' && p.charge === 1 && !p.lamp && sets() === n - 1 && n === 2, `the batteries go in, no dead set comes out, it is left off for the cellar, and a set is left (${T.step}, ${p.charge}, ${n}, ${sets()})`); g.run(4); }
  ok(T.step === 'door', 'told that they run out, and on to the cellar door');
  to(3.4, -4.4); g.run(3); ok(g.$('say').textContent === 'E: open the cabinet', 'the kitchen cabinet says what it is'); g.key('KeyE'); g.run(.2); w.grab(p, 0); g.run(.1); g.papers.open(null); g.run(.1);
  ok(p.arm === 'knife' && T.step === 'door' && !/\b(t|m|late): [^\n]*knife/i.test(pageText()), 'the knife in it is found, never pointed out');
  ok(!w.putDown(p, put('doorkey').id), 'the key cannot be dropped');
  to(5.8, 3.5); g.key('KeyE'); g.run(.1); ok(!shutDoor() && !put('doorkey') && T.step === 'hatch', 'the key opens the door');
  to(7.6, 3.5); g.key('KeyE'); g.run(6); ok(p.level === 1 && T.step === 'light', 'the hatch goes down to the cellar');
  p.lamp = true; g.run(.2); ok(T.step === 'chalk', 'the light, then chalk'); w.marks.push({ level: 1, x: X + 7, y: Y + 3, a: 0, t: 0 }); g.run(.1); ok(T.step === 'marked', 'the mark is spoken of by itself'); g.run(4.2); ok(T.step === 'search', 'then searching');
  to(7.6, 3.5); g.key('KeyE'); g.run(.1); ok(!p.climb && p.level === 1, 'the ladder is shut till the chest has been opened');
  to(3, 1); g.papers.open('search'); g.run(.2); ok(T.step === 'search', 'he may look as long as he likes'); g.papers.open(null); g.run(.2); ok(T.step === 'chest', 'one thing searched, and on to the chest'); g.run(60);
  ok(p.charge === 1 && p.lamp, 'and the light never runs out down there (Ric, 2026-12-22)'); to(5.6, 5); ok(T.step === 'chest' && !T.foe, 'no skeleton yet'); to(7.6, 3.5); g.key('KeyE'); g.run(.1); ok(!p.climb, 'the ladder is still shut');
  to(-9.6, 5); w.stow(p, 'crowbar'); w.wield(p, put('crowbar').id); g.run(.2); ok(T.step === 'swing' && put('knife') && !T.foe, 'the crowbar, with the knife gone into the pack, and he is shown how to swing it');
  g.key('Space'); g.run(2); ok(T.step === 'leave' && !T.foe, 'then the ladder'); p.lamp = true; to(-5, 8.9); p.look = p.body = 0; g.run(6); ok(T.foe, 'and on the way it is there');
  for (let k = 0; k < 60 && T.step === 'hit'; k++) g.run(1); ok(T.step === 'heal' && p.hp < 1 && T.foe.phase !== 'dead', `it hits him, and he is told at once, with it still up (${T.step})`);
  { const t = w.time; g.run(1); ok(w.time > t, 'and nothing stops for it (Ric, 2026-12-23: "you dont have the game paused to do the medkit")'); }
  p.hp = 1; p.bleed = 0; g.run(.2); ok(T.step === 'kill', 'healed, he has it to kill'); to(7.6, 3.5); g.key('KeyE'); g.run(.1); ok(!p.climb, 'and cannot leave till he has');
  { const hits = p.boned; g.papers.open('search'); g.run(20); ok(p.boned === hits && g.papers.showing === 'search', 'it never hits him while he has something open'); g.papers.open(null); }
  g.run(60); ok(!p.dead && p.hp > .1 && w.mobs.state.bones.includes(T.foe), 'standing still for a minute does not kill him, and it is never lost');
  T.foe.phase = 'dead'; g.run(.2); ok(T.step === 'back', 'dead, and he may go');
  to(7.6, 3.5); g.key('KeyE'); g.run(8); ok(p.level === 0 && g.papers.showing !== 'guide', 'back up, and no Guide opens'); g.run(1.5);
  ok(!went.length && !g.$('tutpage').hidden && /You finished the tutorial/.test(readFileSync(new URL('../page/tutorial.js', import.meta.url), 'utf8')) && T.press.length === 1, 'a page says he has finished, and waits for him (Ric, 2026-12-23: "just have it so you know you finished it")'); T.press[0](); g.run(.2);
  ok(went.length === 1 && went[0] === '/catacombs/' && !/practi[cs]e server/i.test(readFileSync(new URL('../page/tutorial.js', import.meta.url), 'utf8')), `then the title, once, and no lesson in joining a server (Ric, 2026-12-23; ${T.step}, ${went})`); }
{ const g = page(false, { location: { search: '?test=cellar', pathname: '/catacombs/', replace() {}, reload() {} } }), w = g.G.world, T = g.G.tutorial, p = w.me; g.run(.5);
  Object.assign(p, { x: 680 + 3, y: 628 + 1, lamp: true, charge: 1 }); p.arm = 'crowbar'; T.go('there'); g.run(1.3); ok(T.step === 'hit', 'the skeleton is up');
  const swings = s => { for (let t = 0; t < s && T.step === 'hit'; t += .1) { const f = T.foe, a = Math.atan2(f.y - p.y, f.x - p.x); if (Math.hypot(f.x - p.x, f.y - p.y) > .7) Object.assign(p, { x: f.x - Math.cos(a) * .65, y: f.y - Math.sin(a) * .65 }); p.look = p.body = a; w.swing(p); g.run(.1); } };
  swings(30); ok(T.step !== 'hit' && p.hp < 1 && T.foe.phase !== 'dead', `swinging without a stop, he is still hit once (${T.step}, ${p.hp})`);
  ok(T.foe.hp > .1 && T.foe.hp < .2, `and only the blow that put it down has counted (${T.foe.hp})`); }
{ // its two maps are pictures now, and the pictures are of the house as it is (Ric, 2026-12-23: "The maps are laggy in the tutorial")
  const g = page(false, { location: { search: '?test=tutorial', pathname: '/catacombs/', replace() {}, reload() {} } }), h = G => createHash('sha256').update(G).digest('hex'), read = f => readFileSync(new URL('../' + f, import.meta.url)), made = JSON.parse(read('map/house-maps.json'));
  g.run(1); const again = '; run tools/build-house-maps.cjs';
  ok(made.plan === h(g.G.tutorial.house.drawn()), "the tutorial's maps are of the house and cellar as they are dug and furnished" + again);
  ok(made.tool === h(read('tools/build-house-maps.cjs')), 'and drawn by the tool as it is' + again);
  ok(made.pictures.length === 2 && made.pictures.every((p, L) => p === h(read(`map/house-${L + 1}.png`)) && read(`map/house-${L + 1}.png`).length < 5e5), 'and are the two pictures it made, each small');
  ok(!/setProperty\("--own"/.test(read('draw/papers.js') + ''), 'no picture is written into a style');
  const c = read('page/controller.js') + '', t = read('page/tutorial.js') + '', v = read('draw/view2d.js') + '';
  ok(/function interfaceLayer\(\) \{\s*if \(!\$\("tutpage"\)\.hidden\) return \$\("tutpage"\)/.test(c) && /pageFocus\(\);\s*words\(\);/.test(t), "a controller's A presses Start: the lesson's page is on top, and its button takes the focus as soon as it can");
  ok(/drawArrays[\s\S]*wiped = true/.test(v.slice(v.indexOf('function finish(l)'), v.indexOf('function covers('))) && read('page/loop.js').includes('papers.showing === "map" && !(view.wiped && view.wiped())'), 'each light draws a pixel as it is finished, so its first real use does not stop the game, and the cave is drawn again after'); }
{ // Use says what it would do on a phone, as the E line does with keys (Ric, 2026-12-23: "It should tell you what your doing")
  const g = page(false, { location: { search: '?test=tutorial', pathname: '/catacombs/', replace() {}, reload() {} } }), T = g.G.tutorial, u = g.$('tu'), said = () => (u.innerHTML || '') + (u.textContent || '') + JSON.stringify(u.said || ''), p = g.G.world.me;
  u.append = (...a) => { u.said = [...(u.said || []), ...a.map(x => (typeof x === 'string' ? x : x.textContent))]; };
  g.run(1); g.lands('touch'); T.press[0](); g.run(.5); ok(u.hidden, 'nothing in reach, no Use button');
  Object.assign(p, { x: 690.9, y: 628.3 }); g.run(.5); ok(!u.hidden && /Use/.test(said()) && /pick up your backpack/.test(said()), 'at the backpack it says Use, and that it picks it up'); }
{ const g = page(), w = g.G.world, tick = w.tick; ok(w.tick === tick && !g.G.tutorial.step && !w.daylight, 'a page that never presses Tutorial has none of it');
  const src = flat(pageText()); ok(src.includes('if (begun || (net && net.role)) return;') && src.includes('$("ttut").hidden = !!(net && net.role);'), 'it cannot start in a server, and is not offered there'); }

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
for (const paper of ['map', 'pack']) {
  const g = page(); g.enter(); const w = g.G.world; g.papers.open(paper); g.run(.5);
  w.hurt(w.me, 2, 0); g.run(.1);
  ok(g.blood() && !g.papers.showing, `the fatal hit shows blood and closes the ${paper}`);
  g.run(4.5);
  ok(g.G.state === 'choose' && !g.blood(), 'the blood is gone before picking a new entrance');
  g.enter();
  ok(!g.blood() && !w.me.pack && !w.me.read, 'the next descent starts clear of blood and paper poses');
}
for (const wait of [.5, 2.9, 3.2, 3.5, 3.9]) {
  const g = page(); g.enter(); g.G.world.hurt(g.G.world.me, 2, 0); g.run(wait); g.esc(); g.$('quit').onclick(); g.run(6);
  ok(g.G.state === 'title' && !g.$('over').cls.has('on'), `giving up ${wait} s into dying goes to the title and stays there (${g.G.state})`);
  g.enter(); ok(g.G.state === 'play' && !g.$('over').cls.has('on'), 'and the next game does not open on the death screen');
}
/* ---- the death screen says what did it (2026-12-05, Ric: "say something that will let you know what you died by") ---- */
{ const g = page(); g.enter(); g.G.world.hurt(g.G.world.me, 2, 0, 'washer'); g.run(.5);
  ok(g.$('overby').textContent === 'The washerwoman held you under.', `killed, it names what did it (${g.$('overby').textContent})`);
  const h = page(); h.enter(); h.G.world.hurt(h.G.world.me, 2, 0); h.run(.5);
  ok(h.$('overby').textContent === 'Something down here had you.', 'and with nothing named, it says something did');
  // every blow that can kill names what dealt it, and the page has words for every name
  const html = pageText(), named = new Set([...html.match(/const KILLED = \{([^}]*)\}/)[1].matchAll(/(\w+): "/g)].map(m => m[1])), bare = [];
  for (const f of ['rules/core.js', 'rules/mobs.js']) { const src = readFileSync(at(f), 'utf8');
    for (const m of src.matchAll(/(?<![\w.])(?:w\.hurt|hurt|blow)\(/g)) {
      let i = m.index + m[0].length, d = 1; while (d && i < src.length) { const c = src[i++]; if (c === '(') d++; else if (c === ')') d--; }
      const call = src.slice(m.index, i), by = call.match(/, "(\w+)"\)$/);
      if (/, by\)$/.test(call) || /"player:"/.test(call)) continue;   // the definitions, and blow() passing its own on
      if (!by || !named.has(by[1])) bare.push(`${f}: ${call.slice(0, 70)}`); } }
  ok(!bare.length, `every killing blow is named and has its words on the death screen${bare.length ? ': ' + bare.join(' | ') : ''}`); }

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
function pack(reduced = true, model = null, extra = {}, store = null) {
  const on = {}, saved = [], sounds = [], el = El(), dropped = [], made = [], self = { CATACOMBS_FLOORS: require('../map/floors.js'), CATACOMBS_NAMES: require('../map/names.js') }, world = model || { me: { bag: [], arm: null, charge: 1, look: 0 }, entrances: [], power: () => 1, lightOf: () => 1, held: () => null, offMap: () => false, scale: 1 };
  const env = { self, document: { createElement: () => { const e = El(); made.push(e); return e; } }, localStorage: { getItem: () => store, setItem(k, v) { saved.push(v); } }, matchMedia: () => ({ matches: reduced }), innerWidth: 1280, innerHeight: 800, addEventListener: (t, f) => (on[t] = on[t] || []).push(f), setTimeout: () => 1, clearTimeout() {} };
  self.document = env.document; self.matchMedia = env.matchMedia; new Function('self', readFileSync(at('draw/notebook.js'), 'utf8'))(self);
  new Function(...Object.keys(env), readFileSync(at('draw/papers.js'), 'utf8'))(...Object.values(env));
  const P = self.CatacombsPapers(el, world, model ? map.sheet : { x: 0, y: 0, w: 1, h: 1 }, { closed() {}, drop: id => dropped.push(id), sound: name => sounds.push(name), ...extra }), box = el.querySelector('.pp-bag'), it = El(); it.dataset.t = 't0';
  const fire = (t, x, y, pointerId = 1) => (on[t] || []).forEach(f => f({ clientX: x, clientY: y, pointerId, pointerType: 'mouse' }));
  P.open('pack'); box.rect = { left: 100, top: 100, right: 500, bottom: 400, width: 400, height: 300 };
  const grab = () => { el.querySelector('.pp-pack').on.pointerdown.forEach(f => f({ button: 0, pointerId: 1, clientX: 200, clientY: 200, target: { closest: s => s === '[data-t]' ? it : null } })); fire('pointermove', 230, 230); };
  return { self, saved, sounds, el, P, box, it, fire, grab, dropped, made, ghost: () => it.querySelector('canvas').clone };
}
// The niche uses real slots; what it gives is tucked in the notebook, whose tabs drop down Read, Drop and Inspect.
// Keep the original wall prompt and E action; solving the skull only adds the requested searchable contents.
{
  const g = page(true); g.enter(); const w = g.G.world, p = w.me; p.climb = 0;
  w.crown.prize(p, 'crown', 'lead'); w.crown.ready(p); g.run(12);
  Object.assign(p, { x: 234, y: 179.3, busy: false }); g.run(.05);
  ok(g.$('say').textContent === 'E: look at the wall', 'the Innocents uses its original E prompt');
  g.key('KeyE'); ok(g.screens.showing === 'wall', 'E opens the original skull-wall screen'); g.screens.away();
  const a = w.crown.state.a; w.crown.skull(p, a.row, a.col); w.take(); g.run(.05);
  ok(g.$('say').textContent === 'E: look at the wall', 'the E prompt stays the same after the skull is solved');
  g.key('KeyE'); g.run(.05);
  ok(g.papers.showing === 'search' && p.into && p.into.search === 'niche', 'E at the solved wall still accesses its searchable map piece and note');
}

{
  const w = C.create(map, { above: true, calm: true, game: 22 }), p = w.me, used = [];
  w.crown.prize(p, 'crown', 'lead'); w.crown.ready(p); w.goDown(p, w.entrances[0].id); Object.assign(p, { x: 234, y: 179.3, climb: 0 });
  w.crown.skull(p, w.crown.state.a.row, w.crown.state.a.col); w.use(p); const b = w.box(p.into); b.shown = 2;
  const k = pack(true, w, { grab: n => w.grab(p, n), use: t => used.push(t.id), paperIds: () => used }); k.P.open('search');
  const click = dataset => k.el.on.click.forEach(f => f({ detail: 1, target: { closest: () => ({ dataset, getBoundingClientRect: () => ({ left: 0, top: 0, right: 40, bottom: 40, width: 40, height: 40 }) }) } }));
  click({ k: '0' }); click({ k: '1' });
  ok(p.bag.some(t => t.what === 'piece') && p.bag.some(t => t.what === 'note') && b.slots.every(t => !t) && k.P.showing === 'search', 'ordinary pointer clicks take both niche items and keep the search open');
  click({ t: p.bag.find(t => t.what === 'piece').id });
  ok(used.length === 0 && k.P.showing === 'search', 'tapping ordinary inventory while searching leaves it packed');
  const conf = p.bag.find(t => t.what === 'confession'), note = p.bag.find(t => t.what === 'note'), menu = k.el.querySelector('.pp-menu'), look = k.el.querySelector('.pp-look');
  ok(w.placesIn(p) === w.placesIn({ bag: p.bag.filter(t => !w.RULES.tucked.includes(t.what)) }), 'the papers the niche gave are tucked in the notebook, using no place in the pack');
  // the notebook opened flat (draw/notebook.js, 2026-12-09): your notes, then every paper taped in, tabs down its edge
  k.P.open('notes'); const nb = k.P.notebook, nbEl = k.el.querySelector('.pp-nb'), tabOf = g => k.made.filter(e => e.dataset.g == g).pop(), G = n => String(k.self.CatacombsNotebook.GROUPS.findIndex(x => x.k === n));
  const nbClick = b => [...nbEl.on.click, ...k.el.on.click].forEach(f => f({ detail: 1, target: { closest: () => b } }));
  ok(!nbEl.hidden && k.el.querySelector('.pp-book').hidden && nb.state.pages.join() === 'notes,notes,letter0,letter1,confession,note,map', 'the notebook opens flat on your notes, the letter torn across the next spread, and the other papers taped in after, in order: ' + nb.state.pages.join());
  { const was = p.bag.slice(); p.bag.push({ id: 'ord', what: 'order' }); k.P.open(null); k.P.open('notes'); ok(nb.state.pages.join().includes('order0,order1'), 'the work order is torn across two pages, so it fits without scrolling: ' + nb.state.pages.join()); p.bag.length = 0; p.bag.push(...was); k.P.open(null); k.P.open('notes'); }
  ok(tabOf(G('confession')) && tabOf(G('note')) && tabOf(G('map')) && tabOf(G('notes')), 'each paper has an index tab');
  nbClick(tabOf(G('confession'))); ok(nb.state.L === 4 && nb.showing(conf.id), 'a tab turns to its paper');
  click({ tt: conf.id }); ok(!menu.hidden && /Read/.test(menu.innerHTML) && !/Drop/.test(menu.innerHTML) && /Inspect/.test(menu.innerHTML), "a Crown paper's tab drops down Read and Inspect, and no Drop (Ric, 2026-12-09: \"you shouldnt be able to drop those type of notes\")");
  click({ mn: 'use' }); ok(used.join() === conf.id && menu.hidden && k.P.showing === 'notes', 'Read on the paper showing takes it out, to read large beside the notebook, which stays open');
  nb.hold('L'); nbClick(tabOf(G('map'))); ok(nb.state.hold === 'L' && nb.showing(conf.id) && nb.state.R === 6, 'the ribbon holds a page while another paper comes to the facing page, to compare them');
  nb.hold('L'); ok(!nb.state.hold, 'and untied, the book is as it was');
  used.length = 0; k.P.open('pack'); k.P.open('notes'); ok(k.P.notebook.state.L === 6, 'untied, it stays on the paper last brought; and opens again where it was left');
  click({ tt: note.id }); click({ mn: 'look' }); ok(!look.hidden && look.querySelector('h2').textContent === `${w.crown.state.a.men[0].name}'s note`, "Inspect shows it up close with its name, this game's first man's");
  k.P.away(); ok(look.hidden && k.P.showing === 'notes', 'putting away the close-up leaves the notebook open');
  click({ tt: note.id }); click({ mn: 'drop' }); ok(k.dropped.includes(note.id), 'Drop puts a paper down');
  k.P.open('pack'); const kit = p.bag.find(t => t.what === 'kit');
  click({ t: kit.id }); ok(!menu.hidden && /Use/.test(menu.innerHTML) && /Drop/.test(menu.innerHTML) && /Inspect/.test(menu.innerHTML) && !/Throw/.test(menu.innerHTML), 'a thing in the pack drops down Use, Drop and Inspect, and no Throw');
  click({ t: kit.id }); ok(menu.hidden, 'clicking it again closes the list');
  const bone = { id: 'tb', what: 'bone' }; p.bag.push(bone); click({ t: 'tb' }); ok(!/Use/.test(menu.innerHTML), 'a bone has nothing to use it for here: it is thrown with T');
}
// Polish of 2026-12-05: a search's slots say how much, a full pack is said under them and the slot shakes, a thing in a
// search can be looked at without taking it, a stack can be dropped all at once, and unread papers carry a mark.
{
  const w = C.create(map, { above: true, calm: true, game: 23 }), p = w.me; w.goDown(p, w.entrances[0].id); p.climb = 0;
  const o = { id: 'polish', x: p.x, y: p.y, level: p.level, search: 'chest' }, b = w.box(o); p.into = o;
  b.slots = [{ id: 'pa', what: 'matches', n: 7 }, { id: 'pb', what: 'candle', left: .5, lit: false }, { id: 'pc', what: 'sledge' }, { id: 'pd', what: 'scrap' }, null, null]; b.shown = 4;
  let room = true; const k = pack(true, w, { grab: n => (room ? w.grab(p, n) : null), use() {} }); k.P.open('search'); k.P.tick(.016, p);
  const said = () => k.made.map(e => e.textContent);
  ok(said().includes('Matches (7)') && said().includes('A candle (half burnt)'), 'a search\'s slots say how much is there, as the pack does');
  const slots = k.el.querySelector('.pp-slots'), held = k.el.querySelector('.pp-look');
  slots.on.contextmenu.forEach(f => f({ preventDefault() {}, target: { closest: () => ({ dataset: { k: '2' } }) } }));
  ok(!held.hidden && held.querySelector('h2').textContent === 'Sledgehammer' && b.slots[2], 'a right-click looks at a thing in a search without taking it');
  held.hidden = true;
  const click = dataset => k.el.on.click.forEach(f => f({ detail: 1, target: { closest: () => ({ dataset, getBoundingClientRect: () => ({ left: 0, top: 0, right: 40, bottom: 40, width: 40, height: 40 }) }) } }));
  room = false; click({ k: '2' }); ok(k.P.full() && k.made.some(e => e.cls.has('nope')), 'a thing that will not go in shakes its slot');
  k.P.tick(.016, p); ok(k.el.querySelector('.pp-find').querySelector('p').textContent === 'The pack is full.', 'and the search itself says the pack is full');
  room = true; click({ k: '3' }); k.P.tell('Tucked in your notebook.'); k.P.tick(.016, p);
  ok(k.el.querySelector('.pp-find').querySelector('p').textContent === 'Tucked in your notebook.' && p.bag.some(t => t.what === 'scrap'), 'a paper taken from a search says where it went');
  k.P.open('pack'); const scrap = p.bag.find(t => t.what === 'scrap'), sg = String(k.self.CatacombsNotebook.GROUPS.findIndex(x => x.k === 'scrap')), tab = () => k.made.filter(e => e.dataset.g == sg).pop();
  ok(k.el.querySelector('[data-o="notes"]').cls.has('new'), 'an unread paper is marked on the notebook in the pack');
  k.P.open('notes'); ok(tab() && tab().cls.has('new'), 'and its tab sticks out of the notebook');
  k.el.querySelector('.pp-nb').on.click.forEach(f => f({ target: { closest: () => tab() } }));
  ok(!tab().cls.has('new') && !k.el.querySelector('[data-o="notes"]').cls.has('new'), 'turning to it once takes its mark off');
  // the mark is a dot of ink (Ric, 2026-12-20), and what was read is remembered by this browser, for this game only
  ok(/\.nb-tab\.new::before \{[^}]*background: #1b2340/.test(readFileSync(at('page/page.css'), 'utf8')), 'the mark is a dot on the tab');
  { const book = { text: '', pages: [], seen: [[w.game, p.bag.map(t => t.id)]] }, marked = s => { const j = pack(true, w, {}, JSON.stringify(s)); j.P.open('pack'); return j.el.querySelector('[data-o="notes"]').cls.has('new'); };
    ok(!marked(book) && marked({ ...book, seen: [[w.game + 1, book.seen[0][1]]] }), 'a game opened again marks nothing already read; another game starts with everything new'); }
  for (const id of ['b1', 'b2', 'b3']) p.bag.push({ id, what: 'bone' }); k.P.open('pack'); const menu = k.el.querySelector('.pp-menu');
  click({ t: 'b1' }); ok(/Drop all/.test(menu.innerHTML), 'a stack drops down Drop all');
  click({ mn: 'all' }); ok(['b1', 'b2', 'b3'].every(id => k.dropped.includes(id)), 'Drop all puts every one down');
  click({ t: p.bag.find(t => t.what === 'kit').id }); ok(!/Drop all/.test(menu.innerHTML), 'a thing on its own has no Drop all');
}
// Closing a paper read from the notebook goes back to the pack, not to the notebook or out of the pack (2026-12-05).
{
  const g = page(true); g.enter(); const w = g.G.world, p = w.me; p.climb = 0;
  w.crown.prize(p, 'crown', 'lead'); w.crown.ready(p);
  for (const n of [1, 2]) { g.papers.open('notes'); for (const t of p.bag.filter(t => ['letter', 'confession'].includes(t.what)).slice(0, n)) g.useKit(t); g.screens.away();
    ok(!g.screens.showing && g.papers.showing === 'pack', `closing ${n} paper${n > 1 ? 's' : ''} read from the notebook returns to the pack`); }
  g.papers.open('search'); w.events.push({ type: 'full', who: p.id }); g.run(.05); ok(g.$('say').textContent !== 'The pack is full.', 'a full pack is said in the search, not under it');
}
// Actual page hooks and Crown screens: the second paper occupies the pack's side, and closing returns to the pack.
{
  const g = page(true); g.enter(); const w = g.G.world, p = w.me; p.climb = 0;
  w.crown.prize(p, 'crown', 'lead'); w.crown.ready(p); g.papers.open('pack');
  g.useKit(p.bag.find(t => t.what === 'confession'));
  ok(g.screens.count === 1 && g.body.cls.has('reading') && !g.body.cls.has('comparing') && g.papers.showing === 'pack', 'the first paper opens on the left while the backpack remains on the right');
  g.useKit(p.bag.find(t => t.what === 'letter'));
  ok(g.screens.count === 2 && g.body.cls.has('comparing'), 'the second paper activates the full two-paper view');
  g.screens.away();
  ok(g.screens.count === 0 && !g.body.cls.has('reading') && !g.body.cls.has('comparing') && g.papers.showing === 'pack', 'closing the two papers restores just the backpack');
  for (const count of [1, 2]) {
    g.papers.open('pack');
    for (const t of p.bag.filter(t => ['letter', 'confession'].includes(t.what)).slice(0, count)) g.useKit(t);
    w.hurt(p, .1, 0); g.run(.05);
    ok(!g.screens.showing && !g.papers.showing && !g.body.cls.has('reading') && !g.body.cls.has('comparing'), `damage puts away the pack and all ${count} open paper(s)`);
  }
}
// Floor 1's plain blue rings use its four shafts plus the long descent, in survey pixels (five ways down since 2026-12-10).
// The Borrowed's pencil (mobs.js "draw" prank) is on the sheet you were looking at, in this game only (2026-12-09): it
// used to be one canvas over every floor's sheet, the survey you choose a way in from too, and it outlived the game.
{
  const real = C.create(map, { above: true, calm: true, game: 1 }); real.scale = map.scale;
  const w = Object.create(real); Object.defineProperty(w, 'game', { value: 1, writable: true }); w.me.level = 2;
  const k = pack(true, w), his = () => k.made.filter(e => e.className === 'pp-scrib'), shown = () => his().filter(e => !e.removed && e.style.display !== 'none').map(e => +e.dataset.floor);
  k.P.open('map'); k.P.floor(2); k.P.scribble(7);
  ok(his().length === 1 && shown().join() === '2', 'he draws on the sheet you are looking at');
  k.P.floor(0); ok(!shown().length, 'and it is not on floor 1');
  k.P.scribble(9); ok(shown().join() === '0', 'what he draws on floor 1 is on floor 1 alone'); k.P.floor(2); ok(shown().join() === '2', 'and turning back finds his floor 3 mark where it was');
  k.P.open('choose'); ok(!shown().length, 'none of it is on the survey you choose a way in from');
  k.P.open('map'); w.game = 2; k.P.floor(2); ok(!shown().length, 'a new game starts with a clean map');
  k.P.scribble(11); ok(his().filter(e => e.removed).length === 2 && shown().join() === '2', "the last game's marks are gone, and he can draw again");
}
{
  const w = C.create(map, { above: true, calm: true, game: 1 }); w.scale = map.scale;
  const before = w.save(), k = pack(true, w), svg = k.el.querySelector('.pp-downs'); k.P.open('map');
  const markers = [...svg.innerHTML.matchAll(/<g data-down="([^"]+)" transform="translate\(([-.\d]+) ([-.\d]+)\)"/g)];
  const expected = [...w.levels[0].downs, { id: 'ramp', x: w.ramp.top[0], y: w.ramp.top[1] }];
  ok(markers.length === 5 && expected.every(s => {
    const m = markers.find(m => m[1] === s.id), x = (s.x * map.scale - map.sheet.x) / map.sheet.w * 1290, y = (s.y * map.scale - map.sheet.y) / map.sheet.h * 930;
    return m && Math.abs(+m[2] - x) < .001 && Math.abs(+m[3] - y) < .001;
  }), 'all four first-floor shafts and the sloping descent are marked at their real positions');
  ok((svg.innerHTML.match(/class="pp-down-ring" r="11"/g) || []).length === 5 && !svg.innerHTML.includes('pp-down-dot') && svg.innerHTML.includes('Red: up') && svg.innerHTML.includes('Blue: down'), 'all five connections are plain blue rings and the key says red up, blue down');
  /* every way down is numbered, the same on the sheet above and below, one run west to east (Ric, 2026-12-09) */
  { const F = require('../map/floors.js'), at2 = id => id === 'ramp' ? w.ramp.at : (s => [s.x, s.y])(w.levels[0].downs.find(s => s.id === id)), r1 = v => Math.round(v * 10) / 10;
    const nums = [...svg.innerHTML.matchAll(/<g data-down="([^"]+)" [^>]*data-no="(\d+)"[^>]*>.*?<text class="pp-down-no"[^>]*>(\d+)<\/text>/g)];
    ok(nums.length === 5 && nums.every(m => m[2] === m[3]) && nums.map(m => +m[2]).sort((a, b) => a - b).join() === '1,2,3,4,5', "floor 1's five rings hold the numbers 1 to 5 inside them");
    const byX = [...expected].sort((a, b) => a.x - b.x || a.y - b.y).map(s => s.id), no = id => +nums.find(m => m[1] === id)[2];
    ok(byX.every((id, n) => no(id) === n + 1), 'floor 1 numbers its ways west to east');
    const up2 = F.find(q => q.L === 1).ups;
    ok(up2.length === 5 && expected.every(s => { const [x, y] = at2(s.id), u = up2.find(u => u[0] === r1(x) && u[1] === r1(y)); return u && u[2] === no(s.id); }), "floor 2's red rings carry the same numbers as floor 1's blue rings, the sloping descent included");
    let next = 6;
    for (const L of [1, 2]) { const D = F.find(q => q.L === L).downs, U = F.find(q => q.L === L + 1).ups, want = D.map((_, n) => next + n);
      ok(D.length && [...D].sort((a, b) => a[0] - b[0] || a[1] - b[1]).every((d, n) => d[2] === want[n]) && U.length === D.length && D.every(d => U.some(u => u[0] === d[0] && u[1] === d[1] && u[2] === d[2])), `floors ${L + 1} and ${L + 2} share their shafts' numbers, ${want[0]} to ${want[want.length - 1]} west to east`);
      next += D.length; }
    ok(next === 16, 'fifteen ways down in all, each with a number of its own: five to floor 2, seven to floor 3, three to floor 4');
    ok(F.find(q => q.L === 1).downs.length === 7 && F.find(q => q.L === 2).downs.length === 3, 'seven ways down from floor 2 and three from floor 3'); }
  ok(!markers.some(m => m[1] === 'd0:5') && markers.every(m => +m[2] >= 0), 'way number 1, the shaft just beyond the sheet edge, is gone (Ric, 2026-12-10)');
  ok(!svg.hidden, 'the connections show on the carried floor 1 map');
  k.P.floor(1); ok(svg.hidden, 'switching to floor 2 hides the first-floor connections');
  k.P.floor(0); ok(!svg.hidden, 'switching back restores them');
  /* floor 1 in play is drawn like the others, on the survey sheet's own box, so everything on the sheet lines up (Ric, 2026-12-03) */
  { const F = require('../map/floors.js'), F0 = F.find(q => q.L === 0), s = map.sheet, kk = map.scale, pj = flat(readFileSync(at('draw/papers.js'), 'utf8')), ix = flat(pageText());
    ok(F[0].L === 1 && F0 && [s.x / kk, s.y / kk, (s.x + s.w) / kk, (s.y + s.h) / kk].every((v, i) => Math.abs(F0.box[i] - v) < 1e-9) && F0.rows.split(';').length === F0.h, 'floor 1 is in map/floors.js, last, in the survey sheet\'s own box');
    ok(k.el.querySelector('.pp-face').src === 'map/floor-1.png' && ix.includes('.pp-map.inked .pp-pan .f { background-image: url(../map/floor-1.png); }'), 'the carried map in play shows baked floor 1 in ink');
    for (let n = 1; n <= 3; n++) { k.P.floor(n); ok(k.el.querySelector('.pp-low').src === `map/floor-${n + 1}.png`, `floor ${n + 1} displays its baked image`); } k.P.floor(0);
    /* the lower floors' rings are the page's, from map/floors.js, and keep their size on the screen as the map zooms (Ric, 2026-12-14) */
    { const rings = k.el.querySelector('.pp-rings'), got = () => [...rings.innerHTML.matchAll(/<g class="pp-ring (up|down)" [^>]*data-no="(\d+)"[^>]*>.*?<text[^>]*>(\d+)<\/text>/g)];
      const nm = n => (require('../map/names.js')[n - 1] || []).map(t => t.n), words = () => [...rings.innerHTML.matchAll(/<g class="pp-name" [^>]*><g class="pp-ring-k"><text[^>]*>([^<]*)<\/text>/g)].map(m => m[1].replace(/&amp;/g, '&'));
      ok(!rings.hidden && !got().length && words().join() === nm(1).join(), "floor 1 in play has its names drawn by the page and no rings beside its own");
      { const NM = require('../map/names.js'); k.P.floor(1); ok(words().join() === nm(2).join() && NM[0].length && words().length === NM[1].length, 'floor 2 draws its passage names over the picture'); k.P.floor(2); ok(!words().length, 'floor 3 has none'); k.P.floor(0); }
      ok([1, 2, 3].every(n => { k.P.floor(n); const Fn = F.find(q => q.L === n), g = got(), want = [...Fn.ups.map(p => 'up' + p[2]), ...Fn.downs.map(p => 'down' + p[2])];
        return !rings.hidden && g.length === want.length && g.every(m => m[2] === m[3]) && g.map(m => m[1] + m[2]).join() === want.join(); }), 'floors 2 to 4 draw every way up and down as a numbered ring');
      k.P.floor(0); ok(!got().length, 'and turning back to floor 1 puts the lower rings away');
      k.P.open('choose'); ok(rings.hidden, 'choosing a way in keeps the survey with its own engraved names'); k.P.open('map');
      ok((pj.match(/<g class="pp-ring-k">/g) || []).length === 4 && ix.includes('.pp-ring-k { transform: scale(var(--kr, 1)); }') && pj.includes('paper.style.setProperty("--kr", Math.min(ownMaps ? 2.2 : 1.25, 1 / Math.pow(z, 0.8)));'), "every floor's rings and names scale against the zoom, up to 1.25 times (2.2 on the tutorial's own two sheets)");
      ok(pj.includes('<i class="m" data-c="${c}" data-r="${r}"></i>') && pj.includes('el.querySelectorAll(".pp-pan .m")') && ix.includes('.pp-map:not(.flat) .pp-lay { visibility: hidden; }'), "the mechanic's X's are on the folding panels, so they open with the sheet (Ric, 2026-12-24)");
      ok(pj.includes('z = Math.min(w / PW, h / PH);') && !/\.view\b/.test(pj.slice(pj.indexOf('function frame()'), pj.indexOf('function keepIn()'))), "the tutorial's maps open on the whole sheet (Ric, 2026-12-23)"); }
    const hash = createHash('sha256').update(readFileSync(at('map/floors.js'))).digest('hex');
    ok([1, 2, 3, 4].every(n => { const png = readFileSync(at(`map/floor-${n}.png`)); return png.subarray(1, 4).toString() === 'PNG' && png.readUInt32BE(16) === 2580 && png.readUInt32BE(20) === 1860 && png.includes(Buffer.from('floors-sha256\0' + hash)); }), 'all four baked images match the source ground maps and retain the same 2x paper size');
    const NM = require('../map/names.js'), names = n => (NM[n - 1] || []).map(t => t.n);
    ok(NM.sha === hash && Object.values(NM).flat().every(t => typeof t !== 'object' || (t.x > 0 && t.x < 1290 && t.y > 0 && t.y < 930 && Math.abs(t.a) <= 90)), 'map/names.js is made from the same ground maps, every name on its sheet and the right way up');
    ok(names(1).includes('Rue des Catacombes') && names(1).includes("Avenue d'Enfer") && names(2).includes("RUE D'ENFER") && names(2).length === F[0].ways.length && names(3).length === 0 && names(4).length === 0, 'floors 1 and 2 have their passage names, while floors 3 and 4 stay unnamed');
    ok([1, 2, 3, 4].every(n => readFileSync(at(`map/floor-${n}.png`)).includes(Buffer.from('map-key\0Red: up | Blue: down; numbered rings drawn by the page'))), 'every baked floor carries the red-up, blue-down key, and its rings are left to the page');
    ok(pj.includes('alt="Lower-floor map" draggable="false" hidden><div class="pp-crease"></div>'), 'one crease layer sits above every floor image, outside the first-floor-only unfolding layer');
    ok(!pj.includes('function drawLow(') && !pj.includes('toDataURL(') && ix.includes('.pp-map.flat .pp-folds { display: none; }'), 'opening or switching maps does not rasterise tunnels or retain the eight folding faces on screen'); }
  /* no floor buttons: the four floors are sheets folded together, turned by a tap on the right or left half (Ric, 2026-12-03) */
  // the pack's words only show on a hover, or on the one thing whose list is open; the map sits at the others' scale (Ric, 2026-12-04)
  // since 2026-12-05 the books stand in the pack's sleeve, drawn like everything else at the one scale (`stand`)
  { const pj = flat(readFileSync(at('draw/papers.js'), 'utf8')), ix = flat(pageText());
    ok(!/body\.touch \.pp-it span ?\{[^}]*opacity: ?1/.test(ix) && ix.includes('.pp-it.on span') && pj.includes('bagAt(c, x, y, c.width * K)') && pj.includes('stand(c, x, y, w, sp ? "book spine" : "book")'), 'the names in the pack wait for a hover, and the map is drawn at the scale of everything else'); }
  { const pj = flat(readFileSync(at('draw/papers.js'), 'utf8')), ix = flat(pageText()); ok(!pj.includes('pp-floors') && !ix.includes('pp-floors') && pj.includes('pp-stack') && pj.includes('turn(side(e))'), 'no floor buttons; a tap on either half of the sheet turns it'); }
  ok(typeof k.P.turn === 'function' && k.P.turn(-1) === false, 'there is no floor before the first');
  k.P.open('choose'); ok(!svg.hidden && k.el.querySelector('.pp-face').src === 'map/sheet.jpg', 'choosing an entrance keeps the original survey and its connections');
  ok(w.save() === before, 'showing and switching the map changes no game or multiplayer state');
}
{
  const w = C.create(map, { above: true, calm: true, game: 1 }), k = pack(false, w), sheet = k.el.querySelector('.pp-map');
  k.P.open('map'); k.P.unfoldAt(2); k.P.away();
  ok(sheet.cls.has('out'), 'putting away the map starts the closing animation');
  k.P.open(null); // Finish the scheduled close in the pack harness.
  w.me.level = 1;
  k.P.open('map');
  ok(!sheet.cls.has('out') && k.el.querySelector('.pp-low').src === 'map/floor-2.png', 'reopening on floor 2 clears the closing animation');
  ok(k.P.turn(-1) && sheet.cls.has('flat') && !sheet.cls.has('out') && k.el.querySelector('.pp-rise').style.visibility === '', 'turning back from floor 2 shows the flat floor 1 sheet without the drop');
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
  k.P.open('notes'); ok(k.sounds.at(-1) === 'book-open' && k.el.querySelector('.pp-nb').cls.has('lift'), 'book opening sound and visual lift start together');
  k.P.away(); ok(k.sounds.at(-1) === 'book-close' && k.el.querySelector('.pp-nb').cls.has('out'), 'book closing sound begins with the downward movement');
}
// Nothing is dragged into or out of the pack (Ric, 2026-12-04: "This mechanic has been finicky"): no pointer listener on
// the pack, Drop on the list puts a thing down, and the weapon on its loop drops down the same list.
{ const world = { me: { bag: [{ id: 'k1', what: 'kit', left: 1 }], arm: null, charge: 1, look: 0 }, entrances: [], power: () => 1, lightOf: () => 1, held: () => null, offMap: () => true, scale: 1 };
  const k = pack(true, world), menu = k.el.querySelector('.pp-menu');
  const click = dataset => k.el.on.click.forEach(f => f({ detail: 1, target: { closest: s => s === '.pp-menu' && !dataset.mn ? null : { dataset, getBoundingClientRect: () => ({ left: 0, top: 0, right: 40, bottom: 40, width: 40, height: 40 }) } } }));
  ok(!(k.el.querySelector('.pp-pack').on.pointerdown || []).length, 'nothing in the pack can be dragged');
  click({ arm: '1' }); ok(menu.hidden, 'an empty loop has no list');
  world.me.arm = 'crowbar'; click({ arm: '1' }); ok(!menu.hidden && !/Use/.test(menu.innerHTML) && /Drop/.test(menu.innerHTML) && /Inspect/.test(menu.innerHTML), 'the weapon on its loop drops down Drop and Inspect');
  click({ mn: 'drop' }); ok(k.dropped.join() === 'arm' && menu.hidden, 'Drop puts the weapon down');
  click({ t: 'k1' }); click({ mn: 'drop' }); ok(k.dropped.join() === 'arm,k1', 'and Drop on a thing in the pack puts it down'); }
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
  ok(!same(a, b), "and the cataphile's canvas still holds the cataphile once the man has been painted");
  /* going through the open pack is a movement, not a pose (Ric, 2026-12-04: "an animation for searching your backpack
     instead of the t pose"): open, the picture changes as time passes and is not the pack held still */
  const st = { ...me, speed: 0, vx: 0, vy: 0, gait: 0, swing: 0, swap: 0, hp: 1, look: 0, body: 0, face: 0, x: 0, y: 0 }, pic = (pack, t) => P.person({ ...st, pack }, w.RULES, t, 1).pix.slice();
  // breathing alone changes about 15 pixels between these two moments; his hand in the pack and up out of it, about 110
  const differ = (x, y) => { let n = 0; for (let i = 0; i < x.length; i += 4) if (x[i] !== y[i] || x[i + 1] !== y[i + 1] || x[i + 2] !== y[i + 2]) n++; return n; };
  ok(differ(pic(1, .5), pic(1, 1.7)) > 60, 'going through the open pack moves: his hand digs in it and comes up with something');
  /* nothing in his hands and they swing (Ric, 2026-12-22: "if your not carying anything your character has an animation") */
  { const R = w.RULES, px = o => P.person({ ...st, vx: 1, arm: null, hold: 'torch', torchless: true, ...o }, R, .5, 1).pix.slice(), go = { speed: R.walk, gait: R.step / 2 };
    ok(differ(px(go), px({ ...go, steps: 1 })) > 60, 'empty-handed his arms swing as he walks'); ok(differ(px({}), px({ torchless: false })) > 60, 'and hang at his sides when he stands, not held out as if with a light'); }
  // and as the game really has him: the rules put him side on while the pack is open (`up` to 0), which for a day hid
  // the whole animation, since the test above drew him standing (2026-12-05, Ric: "it doesn't seem to work")
  { const g = C.create(map, { above: true, game: 1 }), o = g.me; o.out = false; o.climb = 0; o.busy = true;
    for (let n = 0; n < 60; n++) g.tick(1 / 60, {});
    ok(o.up < .1 && o.pack > .9, 'with the pack open the rules have him side on and the pack round in front');
    const real = t => P.person({ ...o, swing: 0, x: 0, y: 0 }, g.RULES, t, 1).pix.slice();
    ok(differ(real(.5), real(1.7)) > 60, 'and drawn as the rules have him, his hand still digs in the pack'); } }
/* ---- every kind of thing to search has its drawing, its inside and its covers ---- */
{ let drawn = 0; const self = {}, cv = () => { const c = El(); c.getContext = () => ({ fillRect() { drawn++; } }); return c; };
  new Function('self', 'document', readFileSync(at('draw/things2d.js'), 'utf8'))(self, { createElement: cv }); const n = () => { drawn++; }, K = Object.keys(C.RULES.slots), T = self.CatacombsThings.THINGS({ fill: n, cap: n, oval: n, box: n, rbox: n, ring: n, tex: (f, x, y, r, col) => { n(); col(x, y, -1); }, M: .029 });
  const src = readFileSync(at('draw/things2d.js'), 'utf8'), has = (name, k) => new RegExp('\n    ' + k + ':').test(src.slice(src.indexOf('const ' + name + ' = {')));
  ok(K.every(k => { let all = true; for (const s of [.05, .5, .95]) for (const open of [false, true]) { drawn = 0; T[k]({ s, open }); all = all && drawn > 5; } drawn = 0; self.CatacombsThings.panel(k, 100, 90); self.CatacombsThings.cover(k, 3); return all && drawn > 500 && has('PANEL', k) && has('COVER', k); }), `each thing to search is drawn, shut and gone through, inside and over (${K.join(', ')})`); }
/* ---- the close-ups and every script parse ----  the pictures are the mockup's (make-closeups.mjs), and a script that
   does not parse leaves the page saying it needs WebGL, which no other test here would notice (it happened, 2026-12-01) */
{ let same = true; try { execFileSync('node', [fileURLToPath(at('tools/make-closeups.mjs')), '--check']); } catch (e) { same = false; } ok(same, "the close-ups in the game are the mockup's");
  const bad1 = [...pageFiles(), 'rules/dmath.js', 'rules/ground.js', 'rules/mobs.js', 'rules/core.js', 'draw/closeup.js', 'sounds/sounds.js', 'sounds/sound-scene.js', 'sounds/catalogue.js', 'draw/things2d.js', 'draw/person2d.js', 'draw/view2d.js', 'draw/graffiti.js', 'draw/papers.js'].filter(f => { try { new Function(readFileSync(at(f), 'utf8')); return false; } catch (e) { return true; } });
  ok(!bad1.length, `every script the page loads parses (${bad1.join(', ') || 'all'})`); }
/* a letter read beside the open pack, and the map, notebook and sketchbook put back into the pack they came out of
   (Ric, 2026-12-03: "letters should open next to the backpack", "when exiting map or scratchpaper it should go to the backpack first") */
{ const pj = flat(readFileSync(at('draw/papers.js'), 'utf8')), ix = flat(pageText());
  ok(pj.includes('openUp(o); backTo = "pack";') && pj.includes('openUp(back)') && pj.includes('["map", "notes", "draw", "guide"].includes(open)'), 'the map, notebook, sketchbook and Cata Guide taken out of the pack go back into it');
  ok(ix.includes('document.body.classList.add("reading")') && ix.includes('body.reading #papers { left: 46vw; }') && !ix.includes('papers.open(null); if (t.what === "piece")'), 'a letter opens beside the pack, which stays open'); }
/* the rules' `me` is players[0], the host: a call from a page that leaves the player out asks about the host, which in a
   server showed everybody the host's prompt (Ric, 2026-12-03). Every page-side call names its player. */
{ const core = readFileSync(at('rules/core.js'), 'utf8'), names = [...core.matchAll(/function (\w+)\([^)]*= me\b/g)].map(m => m[1]);
  const files = [...pageFiles(), 'draw/view2d.js', 'draw/papers.js', 'draw/crown.js', 'sounds/sound-scene.js'], left = [];
  for (const n of files) { const t = readFileSync(at(n), 'utf8'); for (const k of names) if (t.includes('world.' + k + '()')) left.push(n + ': ' + k); }
  ok(names.includes('nearby') && !left.length, "the page asks the rules about its own player, never the host by default (" + (left.join(', ') || 'none') + ')'); }
{ const v = flat(readFileSync(at('draw/view2d.js'), 'utf8')), pj = flat(readFileSync(at('draw/papers.js'), 'utf8'));
  ok(/win\.v === l\.version/.test(v) && /v: l\.version/.test(v), "the view draws the ground again when a gate opens (the Rue d'Enfer way was rock until you walked off)");
  ok(/b\.what === "niche" \? "" : "That's everything\."/.test(pj), 'the Innocents slot says nothing once both things show'); }
// every kind of thing that can be gone through has words for its E (the cellar's heaps and the Ankou's cart said
// "E: undefined" until 2026-12-04); the Innocents slot is the crown's own and keeps "E: look at the wall"
{ const ix = flat(pageText()), verb = ix.match(/const VERB = \{([\s\S]*?)\};/)[1], have = new Set([...verb.matchAll(/(\w+):\s*"/g)].map(m => m[1]));
  const kinds = new Set(); for (const f of ['rules/ground.js', 'rules/mobs.js', 'rules/core.js', 'rules/crown.js', 'rules/works.js', 'draw/things2d.js']) for (const m of readFileSync(at(f), 'utf8').matchAll(/search: "(\w+)"/g)) kinds.add(m[1]);
  const missing = [...kinds].filter(k => k !== 'niche' && !have.has(k));
  ok(kinds.size > 10 && !missing.length, 'everything that can be searched says what E does (' + (missing.join(', ') || 'none missing') + ')');
  ok(/\(!o \|\| o\.search \|\| o\.kind === "item"\) && world\.crown && world\.crown\.readable\(p\)/.test(ix), 'what can be read shows even with a box or a thing on the floor in reach'); }
// M opens the map in the game and puts it away again (Ric, 2026-12-04: "when your in game. And you press M. It opens your map").
{ const g = page(); g.enter(); g.G.world.me.climb = 0; g.key('KeyM'); const opened = g.papers.showing; g.key('KeyM');
  ok(opened === 'map' && !g.papers.showing, 'M opens the map in the game, and M again puts it away'); }
// One way in, and it is there from the first paint (Ric, 2026-12-04: "Remove single player in its entirety", and the
// button "takes longer than the rest of the page to load"): no Go in after him, and Become a Cataphile is not hidden in the markup.
{ const ix = flat(pageText()), b = ix.match(/<button[^>]*id="tmp"[^>]*>[\s\S]*?<span class="lbl">([^<]*)</);   // a scrap since 2026-12-10: its words are in its label
  ok(!/id="go"/.test(ix) && !ix.includes('>Go in after him<'), 'there is no single player button');
  ok(b && b[1] === 'Become a Cataphile' && !/id="tmp"[^>]*hidden/.test(b[0]), 'Become a Cataphile is on the title from the first paint'); }

/* ---- the controls are this browser's to change (Controls, 2026-12-06; Ric: "make it so the controls are editable"):
   a key moved to another action works there and not where it was; turning with the keys turns without walking; a saved
   setting that is not one is ignored; and a controller's bound button calls what the key would */
{ const store = { 'catacombs:controls': JSON.stringify({ keys: { pack: ['KeyP', null] } }) }, g = page(false, { store }); g.enter(); g.G.world.me.climb = 0;
  g.key('KeyB'); ok(!g.papers.showing, 'with the pack moved to P, B no longer opens it'); g.key('KeyP'); ok(g.papers.showing === 'pack', 'and P does'); g.key('KeyP'); ok(!g.papers.showing, 'and P puts it away'); }
{ const store = { 'catacombs:controls': JSON.stringify({ steer: 'keys' }) }, g = page(false, { store }); g.enter(); const p = g.G.world.me; p.climb = 0; g.run(.3);
  const x = p.x, y = p.y, l = p.look; g.key('ArrowLeft'); g.run(.5); g.keyUp('ArrowLeft'); g.run(.3);
  ok(Math.abs(Math.atan2(Math.sin(p.look - l), Math.cos(p.look - l))) > .6 && Math.hypot(p.x - x, p.y - y) < .05, 'turning with the keys, the left arrow turns him and does not walk him'); }
{ const store = { 'catacombs:controls': JSON.stringify({ keys: { pack: ['Escape', 7], fwd: 'KeyW' }, pad: { pack: [99, null] }, size: 9, pos: { tall: { tp: [4, 0] } } }) }, g = page(false, { store }); g.enter(); g.G.world.me.climb = 0;
  g.key('KeyB'); ok(g.papers.showing === 'pack', 'controls saved wrong are ignored, and the keys are where they started'); }
{ const pad = { id: 'Pad (STANDARD GAMEPAD)', connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })) };
  const store = { 'catacombs:controls': JSON.stringify({ pad: { pack: [2, null] } }) }, g = page(false, { store, navigator: { getGamepads: () => [pad] } }); g.enter(); g.G.world.me.climb = 0; g.$('bottles').hidden = true; g.run(.1);
  pad.buttons[3] = { pressed: true, value: 1 }; g.run(.1); pad.buttons[3] = { pressed: false, value: 0 }; g.run(.1); ok(!g.papers.showing, 'a controller with the pack moved off Y: Y does nothing');
  pad.buttons[2] = { pressed: true, value: 1 }; g.run(.1); pad.buttons[2] = { pressed: false, value: 0 }; g.run(.1); ok(g.papers.showing === 'pack', 'and X opens it'); }
{
  const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
  const store = { 'catacombs:controls': JSON.stringify({ pad: { light: [6, null], swing: [7, null], throw: [5, null], careful: [4, null] } }) };
  const g = page(false, { store, navigator: { getGamepads: () => [pad] } }); g.enter();
  const w = g.G.world, tick = w.tick, paces = [];
  w.tick = (dt, input) => { paces.push(input.pace); tick(dt, { mx: 0, my: 0, look: null }); };
  const button = (id, pressed, duration = .05) => { pad.buttons[id] = { pressed, value: Number(pressed) }; g.run(duration); };
  pad.axes[0] = 1; g.run(.1); ok(paces.at(-1) === 'walk', 'a fully tilted left stick walks');
  button(10, true);
  ok(paces.at(-1) === 'hurry', 'click L3 to sprint');
  button(10, false);
  ok(paces.at(-1) === 'hurry', 'release L3 to continue sprinting');
  button(10, true);
  ok(paces.at(-1) === 'walk', 'click L3 again to stop sprinting');
  button(10, false);
  ok(paces.at(-1) === 'walk', 'remain walking after release');
  pad.axes[0] = 0;
  button(7, true, .75); ok(g.G.set.across === 5 && !w.me.swing, 'old RT swing default migrates to zoom in, with a close limit');
  button(7, false); button(6, true, 2); ok(g.G.set.across === 17 && w.me.lamp, 'old LT light default migrates to zoom out, with a far limit');
  button(6, false);
  ok(g.$('padguide').hidden, 'the controller guide is hidden during gameplay');
  button(12, true); button(12, false);
  ok(g.papers.showing === 'map' && !g.$('padguide').hidden && /<kbd>Right stick<\/kbd> Pan/.test(g.$('padguide').innerHTML), 'the controller guide is visible on the carried map');
  pad.axes[2] = 1; button(7, true);
  ok(g.calls.some(([type, x, , zoom]) => type === 'moveMap' && x > 0 && zoom > 1) && g.G.set.across === 17, 'the stick and triggers pan and zoom the map separately from the cave');
  button(7, false); pad.axes[2] = 0; button(15, true);
  ok(g.calls.some(([type, dir]) => type === 'turn' && dir === 1), 'D-pad right turns the map to the next floor');
  button(15, false); button(1, true);
  ok(!g.papers.showing, 'B puts away the map');
}
{
  const pad = { connected: true, axes: [0, 0, 0, 0], buttons: Array.from({ length: 16 }, () => ({ pressed: false, value: 0 })) };
  const item = El(), elsewhere = El(); let x = 0, hit = item, clicks = 0;
  item.closest = () => item; item.click = () => { clicks++; }; elsewhere.closest = () => elsewhere; elsewhere.click = () => { clicks += 100; };
  const g = page(false, { navigator: { getGamepads: () => [pad] }, hit: px => { x = px; return hit; } }); g.enter();
  g.$('papers').contains = el => el === item;
  g.papers.open('pack'); pad.axes[0] = 1; g.run(.2); pad.axes[0] = 0;
  ok(x > 640 && !g.$('padcursor').hidden && item.cls.has('pad-hover'), 'the movement stick points at a pack item');
  pad.buttons[0].pressed = true; g.run(.1);
  ok(clicks === 1, 'A clicks the item under the controller cursor');
  pad.buttons[0].pressed = false; g.run(.1); hit = elsewhere;
  pad.buttons[0].pressed = true; g.run(.1);
  ok(clicks === 1 && !item.cls.has('pad-hover'), 'the controller cannot click through the active pane');
  pad.connected = false; g.run(.1); ok(g.$('padcursor').hidden, 'disconnecting clears the controller cursor');
}
if (bad) { console.error(bad + ' failed'); process.exit(1); } else console.log('catacombs page: all ok');
