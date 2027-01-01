// Packs a parachute well, then once for every mistake, with the same pointer moves a player makes. node untitled/tools/packgame-test.mjs
import { createRequire } from "node:module";
import assert from "node:assert/strict";
const P = createRequire(import.meta.url)("../packgame.js"), TAU = 2 * Math.PI;
const drag = (g, ...points) => { const [a, ...rest] = points.map(([x, y]) => ({ x, y })); let at = a; g.down(a); for (const b of rest) { const n = Math.max(1, Math.ceil(Math.hypot(b.x - at.x, b.y - at.y) / 6)); for (let i = 1; i <= n; i++) g.move({ x: at.x + (b.x - at.x) * i / n, y: at.y + (b.y - at.y) * i / n }); at = b; } g.up(at); };
const round = (x, y, r, turns) => Array.from({ length: Math.ceil(Math.abs(turns) * 24) + 1 }, (_, i) => [x + r * Math.cos(-Math.PI / 2 + i / 24 * TAU), y + r * Math.sin(-Math.PI / 2 + i / 24 * TAU)]);
const toggle = (g, i, pull) => { const x = i ? 670 : 330, was = g.state.side[i].pull; drag(g, [x, 450], [x, 450 + pull - was]); drag(g, [x + (i ? 110 : -110), 400], [x, P.RING]); };
const flaps = (g, order) => { for (const i of order) drag(g, P.FLAPS[i], P.MID); }, pin = (g) => drag(g, [860, 560], P.MID), stow = (g, x, n) => drag(g, [x, 450], [x, 262], ...round(x, 300, 40, n));
const WELL = {
  lay: (g) => { drag(g, [170, 500], [500, 540]); drag(g, [830, 470], [500, 160]); },
  toggles: (g) => { toggle(g, 0, P.EYE); toggle(g, 1, P.EYE); },
  lines: (g) => drag(g, ...Array.from({ length: 48 }, (_, i) => [P.bend(560 - i * 10), 560 - i * 10])),
  cells: (g) => { for (let i = 0; i < 9; i++) drag(g, [470 + i * 50, 270], P.HAND); },
  split: (g) => { for (const k of ["LA", "LB", "LC", "RA", "RB", "RC"]) { const [x, y] = g.step.where(g.state, k); drag(g, [x, y], [k[0] === "L" ? 200 : 800, y]); } },
  cocoon: (g) => { drag(g, [500, 520], [500, 285], ...round(500, 285, 60, 2.2)); drag(g, [500, 200], [500, 470]); },
  cock: (g) => drag(g, [480, 330], [815, 330]),
  press: (g) => { for (let k = 0; k < 6; k++) for (const x of [400, 500, 600]) { g.down({ x, y: 540 }); for (let y = 540; y > 90; y -= 4) g.move({ x, y }); g.up({ x, y: 90 }); } },
  sfold: (g) => { drag(g, [430, 525], [430, 265]); const e = g.step.end(g.state); drag(g, e, [e[0], e[1] + 260]); drag(g, [830, 330], [430, 330]); },
  bands: (g) => { for (const x of P.BANDS) stow(g, x, 2); },
  into: (g) => { drag(g, [800, 260]); drag(g, [800, 260], P.TRAY); },
  close: (g) => { flaps(g, [0, 1, 2, 3]); pin(g); },
  stow: (g) => { drag(g, [220, 300], [380, 300]); drag(g, [220, 300], [380, 300]); drag(g, [310, 300], [605, 430], [785, 430]); },
};
const pack = (how = {}) => { const g = P.make(); for (const s of P.STEPS) { assert.equal(g.step.id, s.id); (how[s.id] || WELL[s.id])(g); g.next(); } assert.ok(g.over); return g.verdict(); };
let n = 0; const check = (what, how, faults, untidy = []) => { const v = pack(how); assert.deepEqual([v.faults, v.untidy], [faults, untidy], what); console.log("ok  " + what); n++; return v; }, none = () => {};

check("packed well: nothing goes wrong", {}, []);
assert.deepEqual(check("left toggle beside its loop", { toggles: (g) => { toggle(g, 0, P.EYE + 30); toggle(g, 1, P.EYE); } }, ["brake"]).side, [false, true]);
check("a toggle never stowed", { toggles: (g) => toggle(g, 0, P.EYE) }, ["brake"]);
check("pilot chute not cocked", { cock: none }, ["hesitation"]);
check("pilot chute half cocked", { cock: (g) => drag(g, [480, 330], [700, 330]) }, ["hesitation"]);
check("one band wound three times", { bands: (g) => P.BANDS.forEach((x, i) => stow(g, x, i ? 2 : 3)) }, ["baglock"]);
check("flaps out of order", { close: (g) => { flaps(g, [0, 2, 1, 3]); pin(g); } }, ["tow"]);
check("pin left out", { close: (g) => flaps(g, [0, 1, 2, 3]) }, ["tow"]);
check("flaps wrong, opened, and done again", { close: (g) => { flaps(g, [0, 2]); drag(g, P.MID, P.FLAPS[2]); flaps(g, [1, 2, 3]); pin(g); } }, []);
check("everything skipped", Object.fromEntries(P.STEPS.map((s) => [s.id, none])), ["hesitation", "tow", "brake"], ["lay", "lines", "cells", "split", "cocoon", "press", "sfold", "bands", "into", "stow"]);
for (const id of ["lay", "lines", "cells", "split", "cocoon", "press", "sfold", "into", "stow"]) check("only skipped: " + id, { [id]: none }, [], [id]);
check("press rushed", { press: (g) => { for (const x of [400, 500, 600]) { g.down({ x, y: 540 }); for (let y = 540; y > 90; y -= 90) g.move({ x, y }); g.up({ x, y: 90 }); } } }, [], ["press"]);
check("bands wound once: loose, but not more than twice", { bands: (g) => P.BANDS.forEach((x) => stow(g, x, 1)) }, [], ["bands"]);
// everything can be taken hold of all over what is drawn, not only at its middle (pack-page.js)
{ const holds = { toggles: [[210, 375], [210, 485], [790, 375], [790, 485]], cock: [[480, 330], [460, 400], [500, 400]], bands: [[320, 455], [320, 515], [680, 515]], sfold: [[380, 510], [480, 510], [830, 270]], lay: [[170, 440], [170, 560]], into: [[730, 260], [870, 260]], close: [[860, 560], [500, 520], [280, 330]] };
  for (const [id, points] of Object.entries(holds)) for (const [x, y] of points) { const g = P.make(); g.i = P.STEPS.findIndex((s) => s.id === id); g.down({ x, y }); const h = g.state.held; assert.ok(h !== null && h !== false && h !== -1, `${id} can't be taken hold of at ${x}, ${y}`); } console.log("ok  every part can be taken hold of where it is drawn"); }
// the other two (KITS)
{ const OWN = { cells: (g) => { for (let i = 0; i < 7; i++) drag(g, [470 + i * 50, 270], P.HAND); }, sides: (g) => { drag(g, [250, 320], [558, 320]); drag(g, [750, 320], [442, 320]); }, pocket: (g) => { let x = 500; for (let i = 0; i < P.STOWS; i++) { const to = i % 2 ? 625 : 375; drag(g, [x, 400], [to, 300]); x = to; } }, folds: (g) => { drag(g, [500, 520], [500, 180]); drag(g, [500, 520], [500, 180]); }, spring: (g) => { drag(g, [210, 420], P.MID); drag(g, P.MID, [500, 510]); } };
  const CLOSE = { base: (g, order = [0, 1, 2, 3], pins = 2) => { flaps(g, order); P.KITS.base.loops.slice(0, pins).forEach((at, i) => drag(g, [860, 560 - i * 130], at)); }, reserve: (g, order = [2, 3]) => { flaps(g, order); pin(g); } };
  const job = (kit, how = {}) => { const g = P.make(() => {}, kit); assert.deepEqual(g.steps.map((s) => s.id), P.ORDER.filter((id) => P.KITS[kit].steps.includes(id)), "its steps are in order"); for (const s of g.steps) { (how[s.id] || (s.id === "close" ? CLOSE[kit] : OWN[s.id] || WELL[s.id]))(g); g.next(); } assert.ok(g.over); return g.verdict(); };
  const sees = (kit, what, how, faults, untidy = []) => { const v = job(kit, how); assert.deepEqual([v.faults, v.untidy], [faults, untidy], kit + ": " + what); console.log("ok  " + kit + ": " + what); n++; };
  for (const kit of ["base", "reserve"]) { sees(kit, "packed well", {}, []); sees(kit, "a toggle never stowed", { toggles: (g) => toggle(g, 0, P.EYE) }, ["brake"]); for (const id of P.KITS[kit].steps) if (!["toggles", "close"].includes(id)) sees(kit, "only skipped: " + id + ", which does nothing", { [id]: none }, [], [id]); }
  sees("base", "flaps out of order", { close: (g) => CLOSE.base(g, [0, 2, 1, 3]) }, ["tow"]); sees("base", "one pin left out", { close: (g) => CLOSE.base(g, undefined, 1) }, ["tow"]); sees("reserve", "flaps out of order: late, never not at all", { close: (g) => CLOSE.reserve(g, [3, 2]) }, ["hesitation"]); }
console.log(`${n} pack jobs, all as expected`);
