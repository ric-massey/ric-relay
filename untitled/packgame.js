"use strict";
/* Packing his parachute step by step, each step a thing done by hand. No page and no graphics in here: pack-page.js draws it and passes on the pointer.

   Ric, 2026-12-31, gave the thirteen steps and what goes wrong in four of them (`wrong` below, his words in PACKING.md), and: "The game should not tell you if it was done correctly or not."
   Later the same day, of hand packing working only for the skydiving main and the other two still being the animation: "put this in please". So there are three packs (KITS). Of the steps that do no harm done badly: "no the 9 dont need consiquences". They stay harmless, and the steps only the other two packs have are harmless too.
   So nothing here is ever refused, nothing says right or wrong, and he can go on from any step whatever state it is in. A mistake can be SEEN by looking (the toggle beside its loop, three turns of a band), as on a real one.
   `verdict()` is for the malfunctions and for tests. Never show it to the player.

   Everything is on a table 1000 wide and 640 high. A step: start() its state; down, move, up: the pointer; good(): was it done well; harm(): only where a poor job is not always the malfunction */
const PackGame = (() => {
  const W = 1000, H = 640, TAU = 2 * Math.PI, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), near = (p, x, y, r) => Math.hypot(p.x - x, p.y - y) < r, wrap = (a) => a - TAU * Math.round(a / TAU);
  const RING = 250, EYE = 100, FOLD = 130, FLAPS = [[500, 600], [500, 60], [800, 330], [200, 330]], MID = [500, 330], BANDS = [320, 440, 560, 680], TRAY = [420, 340], HAND = [250, 330], STOWS = 6;
  /** The bend in the lines he runs his hands up. */
  const bend = (y) => 500 + 60 * Math.sin((y - 90) / 85);

  const STEPS = [
    { id: "lay", name: "Lay out the container and parachute",
      start: () => ({ rig: { x: 170, y: 500 }, wing: { x: 830, y: 470 }, held: null }),
      down(s, p) { s.held = near(p, s.wing.x, s.wing.y, 90) ? "wing" : near(p, s.rig.x, s.rig.y, 80) ? "rig" : null; },
      move(s, p) { if (s.held) { s[s.held].x = clamp(p.x, 70, 930); s[s.held].y = clamp(p.y, 80, 580); } }, up(s) { s.held = null; },
      good: (s) => Math.abs(s.rig.x - s.wing.x) < 45 && s.rig.y - s.wing.y > 300 },

    { id: "toggles", name: "Stow the toggles",
      // pull: how far the brake line has been drawn down through the ring. Its loop is at the ring at EYE. tip: where the toggle is; stowed: it has been pushed through the line, wherever the loop was
      start: () => ({ side: [0, 1].map((i) => ({ x: i ? 670 : 330, pull: i ? 18 : 30, tip: null, stowed: false })), held: null }),
      down(s, p) { s.held = null; s.side.forEach((t, i) => { const at = t.stowed ? [t.x, RING] : [t.x + (i ? 110 : -110), 400]; if (Math.abs(p.x - at[0] - (i ? 10 : -10)) < 36 && p.y > at[1] - 30 && p.y < at[1] + 100) { s.held = [i, "tip", p.x - at[0], p.y - at[1]]; t.stowed = false; t.tip = { x: at[0], y: at[1] }; } else if (!t.stowed && Math.abs(p.x - t.x) < 45 && p.y > RING + 20) s.held = [i, "line", p.y - t.pull]; }); },
      move(s, p, e) { if (!s.held) return; const t = s.side[s.held[0]]; if (s.held[1] === "tip") t.tip = { x: p.x - s.held[2], y: p.y - s.held[3] }; else { const was = t.pull; t.pull = clamp(p.y - s.held[2], 0, 210); if ((was < EYE) !== (t.pull < EYE)) e("tick"); } },
      up(s, p, e) { if (s.held?.[1] === "tip") { const t = s.side[s.held[0]]; t.stowed = near(t.tip, t.x, RING, 42); t.tip = null; if (t.stowed) e("snap"); } s.held = null; },
      good: (s) => s.side.every((t) => t.stowed && Math.abs(t.pull - EYE) < 13), wrong: "toggles" },

    { id: "lines", name: "Run the lines",
      start: () => ({ y: 560, x: bend(560), held: false, snags: [], out: false }),
      down(s, p) { s.held = near(p, s.x, s.y, 70); },
      move(s, p, e) { if (!s.held || p.y >= s.y) { if (s.held) s.x = p.x; return; } s.x = p.x; s.y = Math.max(90, p.y); const off = s.x - bend(s.y); if (Math.abs(off) > 42) { if (!s.out) { s.snags.push({ y: s.y, side: Math.sign(off) }); e("tick"); } s.out = true; } else s.out = false; },
      up(s) { s.held = false; }, good: (s) => s.y < 125 && !s.snags.length },

    { id: "cells", name: "Count the cells",      // nine, or seven (KITS)
      // Each cell is taken from the nose and put in his hand. Let go of too soon, it slips and hangs below, and can be picked up again
      start: (kit) => ({ cells: Array.from({ length: kit?.cells || 9 }, () => "nose"), at: null, held: -1 }),
      where: (s, i) => (s.cells[i] === "slipped" ? [470 + i * 26, 505] : [470 + i * 50, 270]),
      down(s, p) { s.held = -1; let best = 60; s.cells.forEach((c, i) => { if (c === "hand") return; const [x, y] = this.where(s, i), d = Math.hypot(p.x - x, (p.y - y) * 0.45); if (d < best) { best = d; s.held = i; } }); s.at = { x: p.x, y: p.y }; },
      move(s, p) { if (s.held >= 0) s.at = { x: p.x, y: p.y }; },
      up(s, p, e) { if (s.held >= 0) { const got = near(s.at, HAND[0], HAND[1], 95); s.cells[s.held] = got ? "hand" : "slipped"; e(got ? "cloth" : "slip"); } s.held = -1; }, good: (s) => s.cells.every((c) => c === "hand") },

    { id: "split", name: "Separate the lines",
      start: () => ({ out: { LA: 0, LB: 0, LC: 0, RA: 0, RB: 0, RC: 0 }, order: [], held: null }),
      where: (s, k) => { const m = k[0] === "L" ? -1 : 1; return [500 + m * (45 + 260 * s.out[k]), 210 + 110 * "ABC".indexOf(k[1])]; },
      down(s, p) { s.held = Object.keys(s.out).find((k) => near(p, ...this.where(s, k), 42)) || null; },
      move(s, p) { if (s.held) s.out[s.held] = clamp((Math.abs(p.x - 500) * (Math.sign(p.x - 500) === (s.held[0] === "L" ? -1 : 1) ? 1 : 0) - 45) / 260); },
      up(s, p, e) { const k = s.held; if (k) { s.order = s.order.filter((o) => o !== k); if (s.out[k] > 0.7) { s.order.push(k); e("cloth"); } } s.held = null; }, good: (s) => s.order.join() === "LA,LB,LC,RA,RB,RC" },

    { id: "cocoon", name: "Wrap it into a cocoon and lay it down",
      // The tag on the tail is brought up to the front, then wound round, then the whole of it is laid down
      start: () => ({ tag: { x: 500, y: 520 }, front: false, turns: 0, laid: 0, held: null, a: null }),
      down(s, p) { s.a = null; s.held = near(p, s.tag.x, s.tag.y, 60) ? "tag" : s.front && Math.abs(p.x - 500) < 130 && p.y < 470 ? "body" : null; s.from = p.y - s.laid * 260; },
      move(s, p, e) {
        if (s.held === "body") { const was = s.laid; s.laid = clamp((p.y - s.from) / 260); if (was < 1 && s.laid >= 1) e("thud"); }
        else if (s.held === "tag") {
          if (!s.front) { s.tag = { x: p.x, y: p.y }; if (near(p, 500, 285, 60)) { s.front = true; e("cloth"); } return; }
          const a = Math.atan2(p.y - 285, p.x - 500), r = Math.hypot(p.x - 500, p.y - 285); if (r > 18 && s.a !== null) { const was = Math.floor(Math.abs(s.turns)); s.turns += wrap(a - s.a) / TAU; if (Math.floor(Math.abs(s.turns)) !== was) e("cloth"); } if (r > 18) s.a = a; s.tag = { x: 500 + Math.cos(a) * 62, y: 285 + Math.sin(a) * 62 };
        } },
      up(s) { if (s.held === "tag" && !s.front) s.tag = { x: 500, y: 520 }; s.held = null; }, good: (s) => s.laid > 0.95 && Math.abs(s.turns) > 1.4 && Math.abs(s.turns) < 3.6 },

    { id: "sides", name: "Fold the sides in",
      // A BASE canopy is not wound up: each side is folded in to the width of the container. L, R: how far over, 0 to 1. Its edge is 250 out, and comes to just past the middle
      start: () => ({ L: 0, R: 0, held: null }), edge: (t) => 95 + 155 * Math.cos(3 * t),
      down(s, p) { s.held = ["L", "R"].find((k) => Math.abs(p.x - 500 - (k === "L" ? -1 : 1) * this.edge(s[k])) < 65 && Math.abs(p.y - 320) < 230) || null; },
      move(s, p, e) { if (!s.held) return; const out = (p.x - 500) * (s.held === "L" ? -1 : 1), was = s[s.held]; s[s.held] = Math.acos(clamp((out - 95) / 155, Math.cos(3), 1)) / 3; if (was < 0.5 && s[s.held] >= 0.5) e("cloth"); },
      up(s) { s.held = null; }, good: (s) => s.L > 0.8 && s.R > 0.8 },

    { id: "cock", name: "Cock the pilot chute",
      start: () => ({ pull: 0, held: false }),
      down(s, p) { s.held = near(p, 480 + s.pull * 330, 368, 68); s.from = p.x - s.pull * 330; },
      move(s, p, e) { if (!s.held) return; const was = s.pull; s.pull = clamp((p.x - s.from) / 330); if (was < 0.95 && s.pull >= 0.95) e("snap"); }, up(s) { s.held = false; }, good: (s) => s.pull >= 0.93, wrong: "cock" },

    { id: "press", name: "Lay on it and tighten the fabric",
      // Air under him goes toward the open end, up the table. Rushed, most of it stays
      start: () => ({ air: Array.from({ length: 6 }, () => [1, 1, 1]), at: null, held: false }),
      down(s, p) { s.held = true; s.at = { x: p.x, y: p.y }; },
      move(s, p) { if (!s.held) return; const far = Math.hypot(p.x - s.at.x, p.y - s.at.y), slow = clamp(12 / (far + 1)); s.at = { x: p.x, y: p.y };
        s.air.forEach((row, r) => row.forEach((v, c) => { const d = Math.hypot((p.x - (400 + c * 100)) / 100, (p.y - (120 + r * 80)) / 80); if (d < 1.1) { const goes = v * 0.09 * slow * (1.1 - d) * Math.min(1, far / 3); row[c] -= goes; if (r) s.air[r - 1][c] = Math.min(1.3, s.air[r - 1][c] + goes * 0.55); } })); },
      up(s) { s.held = false; s.at = null; }, left: (s) => s.air.flat().reduce((a, b) => a + b) / 18, good(s) { return this.left(s) < 0.4; } },

    { id: "sfold", name: "S-fold it and put it in the bag",
      // The long cocoon, 390 of it, in two folds of about a bag's length, and the bag drawn over
      start: () => ({ folds: [], live: 0, bag: { x: 830, y: 330 }, on: false, held: null }),
      end: (s) => (s.folds.length === 0 ? [430, 525] : [430, 135 + 390 - s.folds[0] * 1.5]),
      down(s, p) { s.held = !s.on && near(p, s.bag.x, s.bag.y, 85) ? "bag" : s.on && near(p, 430, 330, 110) ? "bag" : !s.on && s.folds.length < 2 && near(p, ...this.end(s), 90) ? "end" : null; if (s.held === "bag") s.on = false; s.from = p.y; s.live = 0; },
      move(s, p) { if (s.held === "bag") s.bag = { x: p.x, y: p.y }; else if (s.held === "end") s.live = clamp(Math.abs(p.y - s.from) / 2, 0, 190); },
      up(s, p, e) { if (s.held === "end" && s.live > 30) { s.folds.push(s.live); e("cloth"); } if (s.held === "bag") { s.on = near(s.bag, 430, 330, 120); if (s.on) { s.bag = { x: 430, y: 330 }; e("thud"); } } s.live = 0; s.held = null; }, good: (s) => s.on && s.folds.length === 2 && s.folds.every((f) => Math.abs(f - FOLD) < 32) },

    { id: "bands", name: "Rubber bands",
      // A bight of line is brought up through each band, and the band is wound round it by circling. turns is counted in whole ones
      start: () => ({ stows: BANDS.map((x) => ({ x, y: 450, through: false, turn: 0 })), held: -1, a: null }),
      wraps: (t) => (t.through ? Math.floor(Math.abs(t.turn) / TAU + 0.15) : 0),
      down(s, p) { s.a = null; s.held = s.stows.findIndex((t) => Math.abs(p.x - t.x) < 45 && p.y > t.y - 45 && p.y < (t.through ? 400 : 535)); },
      move(s, p, e) { const t = s.stows[s.held]; if (!t) return; if (!t.through) { t.y = clamp(p.y, 230, 470); if (t.y < 285) { t.through = true; t.turn = 0; t.y = 262; e("cloth"); } return; }
        if (p.y > 420) { t.through = false; t.turn = 0; t.y = 450; s.a = null; e("slip"); return; }      // drawn back out, to do again
        const dx = p.x - t.x, dy = p.y - 300; if (Math.hypot(dx, dy) < 14) { s.a = null; return; } const a = Math.atan2(dy, dx), was = this.wraps(t); if (s.a !== null) t.turn += wrap(a - s.a); s.a = a; if (this.wraps(t) !== was) e("snap"); },
      up(s) { const t = s.stows[s.held]; if (t && !t.through) t.y = 450; s.held = -1; }, good(s) { return s.stows.every((t) => this.wraps(t) === 2); }, harm(s) { return s.stows.some((t) => this.wraps(t) > 2); }, wrong: "bands" },

    { id: "pocket", name: "Stow the lines in the pocket",
      // No bands on these two: the lines lie in the pocket in folds, from one edge of it to the other and back. folds: where each one turned
      start: () => ({ folds: [], at: { x: 500, y: 400 }, held: false }),
      down(s, p) { s.held = s.folds.length < STOWS && near(p, s.at.x, s.at.y, 75); }, move(s, p) { if (s.held) s.at = { x: clamp(p.x, 150, 850), y: clamp(p.y, 250, 480) }; },
      up(s, p, e) { if (s.held && Math.abs(s.at.x - (s.folds.at(-1) ?? 500)) > 50) { s.folds.push(s.at.x); e("cloth"); } s.at.y = 400; s.held = false; },
      off: (s) => s.folds.filter((x, i) => Math.abs(Math.abs(x - 500) - 125) > 45 || (i && (x > 500) === (s.folds[i - 1] > 500))).length + STOWS - s.folds.length,
      good(s) { return !this.off(s); } },

    { id: "folds", name: "Fold it into the container",
      // The end the lines come out of goes in first, and the rest on top of it. in: how far each of the two got, 0 to 1
      start: () => ({ in: [0, 0], n: 0, held: false }),
      down(s, p) { s.held = Math.abs(p.x - 500) < 190 && p.y > 170; if (s.held) { if (s.n === 0 && s.in[0] > 0.5) s.n = 1; s.from = p.y + s.in[s.n] * 330; } },
      move(s, p, e) { if (!s.held) return; const was = s.in[s.n]; s.in[s.n] = clamp((s.from - p.y) / 330); if (was < 1 && s.in[s.n] >= 1) e("thud"); }, up(s) { s.held = false; },
      good: (s) => s.in.every((t) => t > 0.9) },

    { id: "into", name: "Put the bag in the container",
      // It is picked up with its lines pointing away. A tap turns it round
      start: () => ({ bag: { x: 800, y: 260 }, turned: false, in: false, held: false, moved: 0 }),
      down(s, p) { s.held = near(p, s.bag.x, s.bag.y, 95); s.moved = 0; s.last = { x: p.x, y: p.y }; },
      move(s, p) { if (!s.held) return; const d = [p.x - s.last.x, p.y - s.last.y]; s.moved += Math.hypot(...d); s.bag.x += d[0]; s.bag.y += d[1]; s.last = { x: p.x, y: p.y }; if (s.moved > 8) s.in = false; },
      up(s, p, e) { if (s.held) { if (s.moved < 8) { s.turned = !s.turned; e("cloth"); } if (near(s.bag, ...TRAY, 90)) { s.bag = { x: TRAY[0], y: TRAY[1] }; if (!s.in) e("thud"); s.in = true; } } s.held = false; }, good: (s) => s.in && s.turned },

    { id: "spring", name: "Press the pilot chute down",
      // The reserve's is on a spring and sits on top of it all: set in the middle, and pressed right down. Let go of early, it comes half way up again
      start: () => ({ at: { x: 210, y: 420 }, on: false, down: 0, held: null }),
      down(s, p) { s.held = near(p, s.at.x, s.at.y, 110) ? (s.on ? "press" : "it") : null; s.from = p.y - s.down * 170; },
      move(s, p, e) { if (s.held === "it") s.at = { x: p.x, y: p.y }; else if (s.held === "press") { const was = s.down; s.down = clamp((p.y - s.from) / 170); if (was < 0.95 && s.down >= 0.95) e("snap"); } },
      up(s, p, e) { if (s.held === "it" && near(s.at, ...MID, 130)) { s.on = true; e("cloth"); } if (s.held === "press" && s.down < 0.95) s.down *= 0.5; s.held = null; },
      good: (s) => s.on && s.down >= 0.95 && near(s.at, ...MID, 45) },

    { id: "close", name: "Close the container",
      // shut: the flaps in the order they were brought in, each over the last. Only the top one can be opened again, and none while the pin is in
      // The BASE rig has two pins, each with a loop of its own; the reserve has two flaps and a cover that goes with its pin
      start: (kit) => { const pins = (kit?.loops || [MID]).map((at, i) => ({ x: 860, y: 560 - i * 130, at, in: false })); return { shut: [], live: null, flaps: kit?.flaps || [0, 1, 2, 3], pins, get pin() { return pins[0]; }, get pinned() { return pins.every((q) => q.in); }, held: null }; },
      where: (s, i) => (s.shut.includes(i) ? MID : FLAPS[i]),
      down(s, p) { s.live = null; s.held = null; const pin = s.pins.findIndex((q) => near(p, q.x, q.y, q.in ? 34 : 55)); if (pin >= 0) { s.held = "pin"; s.which = pin; s.pins[pin].in = false; return; } if (s.pins.some((q) => q.in)) return;
        const top = s.shut[s.shut.length - 1], out = FLAPS.findIndex((f, i) => s.flaps.includes(i) && !s.shut.includes(i) && near(p, ...f, 95)); if (out >= 0) s.held = out; else if (top !== undefined && near(p, ...MID, 100)) { s.held = top; s.shut.pop(); } if (s.held !== null) s.live = { x: p.x, y: p.y }; },
      move(s, p) { if (s.held === "pin") Object.assign(s.pins[s.which], { x: p.x, y: p.y }); else if (s.held !== null) s.live = { x: p.x, y: p.y }; },
      up(s, p, e) { if (s.held === "pin") { const q = s.pins[s.which], to = s.pins.find((o) => !s.pins.some((v) => v.in && v.to === o.at) && near(q, ...o.at, 45)); if (to) { Object.assign(q, { x: to.at[0], y: to.at[1], in: true, to: to.at }); e("snap"); } } else if (s.held !== null && near(s.live, ...MID, 110)) { s.shut.push(s.held); e("cloth"); } s.held = s.live = null; }, good: (s) => s.shut.join() === s.flaps.join() && s.pinned, wrong: "close" },

    { id: "stow", name: "Stow the pilot chute",
      // Folded in half, and again, then pushed into the pouch as far as it goes. in: 0 to 1; its handle should be left out
      start: () => ({ folds: 0, live: 0, at: { x: 300, y: 300 }, in: 0, held: null }),
      down(s, p) { const d = near(p, s.at.x, s.at.y, 130); s.held = !d ? null : s.in > 0 ? "push" : s.folds < 2 && p.x < s.at.x - 25 ? "edge" : "all"; s.from = { x: p.x, y: p.y, in: s.in }; s.live = 0; },
      move(s, p) { if (s.held === "edge") s.live = clamp((p.x - s.from.x) / 150); else if (s.held === "all") { s.at = { x: p.x, y: p.y }; if (p.x > 600 && Math.abs(p.y - 430) < 80) { s.held = "push"; s.from = { x: p.x, y: p.y, in: 0 }; s.at.y = 430; } } else if (s.held === "push") { s.in = clamp(s.from.in + (p.x - s.from.x) / 220); s.at = { x: 600 + s.in * 180, y: 430 }; } },
      up(s, p, e) { if (s.held === "edge" && s.live > 0.6) { s.folds++; e("cloth"); } if (s.held === "push" && s.in > 0.5) e("thud"); s.live = 0; s.held = null; }, good: (s) => s.folds === 2 && s.in > 0.6 && s.in < 0.96 },
  ];
  /* What each of Ric's four mistakes WILL do. When there is more than one, the first in this list that he meets is what happens; a hesitation only comes before the others. */
  const WRONG = { cock: "hesitation", close: "tow", bands: "baglock", toggles: "brake" };

  /* The three parachutes he can pack. "main" is Ric's thirteen steps. The other two leave out what those rigs have not got: a BASE rig has no bag, no bands and a pilot chute that needs no cocking, and its canopy is folded and not wound (RIG.md, "Packing it");
     a reserve has a pocket for its lines and its pilot chute is on a spring (SKYRIG.md). In their order here they must keep to ORDER. */
  const ORDER = STEPS.map((s) => s.id);
  const KITS = {
    main: { cells: 9, steps: ["lay", "toggles", "lines", "cells", "split", "cocoon", "cock", "press", "sfold", "bands", "into", "close", "stow"] },
    base: { cells: 7, loops: [[500, 168], [500, 312]], steps: ["lay", "toggles", "lines", "cells", "split", "sides", "press", "pocket", "folds", "close", "stow"] },
    reserve: { cells: 7, flaps: [2, 3], steps: ["lay", "toggles", "lines", "cells", "split", "cocoon", "press", "sfold", "pocket", "into", "spring", "close"] },
  };
  const WHAT = { reserve: { tow: "hesitation" } };      // closed wrongly, the reserve comes late, on its spring, and not never: there is nothing left after it. Judged

  /** A pack job. on(what): snap, tick, cloth, slip or thud, for sounds. kit: which parachute, a name from KITS. */
  function make(on = () => {}, kit = "main") {
    const K = KITS[kit], steps = K.steps.map((id) => STEPS[ORDER.indexOf(id)]);
    const g = { kit, K, steps, i: 0, over: false, states: steps.map((s) => s.start(K)), get step() { return steps[g.i]; }, get state() { return g.states[g.i]; },
      down: (p) => g.over || g.step.down(g.state, p, on), move: (p) => g.over || g.step.move(g.state, p, on), up: (p) => g.over || g.step.up(g.state, p, on),
      again() { if (!g.over) g.states[g.i] = g.step.start(K); }, next() { if (g.over) return; if (g.i === steps.length - 1) g.over = true; else g.i++; },
      /** What this pack will do in the air. faults: Ric's malfunctions, certain. untidy: the other steps done badly, which do nothing (Ric, 2026-12-31). Not for the player. */
      verdict() {
        const bad = [], harm = []; steps.forEach((s, i) => { const st = g.states[i], ill = !s.good(st); if (s.wrong && (s.harm ? s.harm(st) : ill)) harm.push(s.id); else if (ill) bad.push(s.id); });
        const cock = steps.findIndex((s) => s.id === "cock"); return { kit, faults: Object.keys(WRONG).filter((k) => harm.includes(k)).map((k) => WHAT[kit]?.[WRONG[k]] || WRONG[k]), untidy: bad, cocked: cock < 0 ? 1 : g.states[cock].pull, side: g.states[1].side.map((t) => t.stowed && Math.abs(t.pull - EYE) < 13) }; } };
    return g;
  }
  return { W, H, ALL: STEPS, ORDER, KITS, STEPS: KITS.main.steps.map((id) => STEPS[ORDER.indexOf(id)]), WRONG, RING, EYE, FLAPS, MID, BANDS, TRAY, HAND, STOWS, bend, make };
})();
if (typeof module === "object") module.exports = PackGame;
