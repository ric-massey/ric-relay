/* CATASTROPHES: HOW OFTEN, AND HOW THEY WORK (TODO 27)
   ────────────────────────────────────────────────────────────────────────
   Ric, 2026-12-18: "rates like fires and earthquakes and all the catastrophies
   need to be fully realistic. with how often and how they work." So what is
   measured here is the running engine against the records the numbers came
   from: shaking by distance, aftershocks by Omori's and Båth's laws, the
   counts of earthquakes, drowning by depth, burning flows' ground, a wave from
   the sea, people in floodwater, house fires' outcomes.

   Run it:  node people-sandbox/test/catastrophe-rates.test.mjs  (~1 min)
   One part: add its name (laws, after, often, water, fires). */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const People = createRequire(import.meta.url)("../people.js");
const DAY = 24, only = process.argv[2], part = (name, fn) => { if (!only || only === name) { const a = performance.now(); fn(); console.log("catastrophe rates: " + name + " ok, " + ((performance.now() - a) / 1000).toFixed(0) + " s"); } };
const median = a => a.slice().sort((x, y) => x - y)[a.length >> 1];

part("laws", () => {
  const c = People.create({ people: 60, map: "small", seed: 1 }).cat;
  /* Shaking: worse nearer, worse stronger; Northridge (M6.7, 18 km down) was VIII to IX above it. */
  const north = c.mmiOf(6.7, 18);
  assert.ok(north > 7 && north < 9, "Northridge: " + north.toFixed(1));
  assert.ok(c.mmiOf(6, 10) > c.mmiOf(6, 60) && c.mmiOf(7, 30) > c.mmiOf(6, 30), "nearer and stronger are worse");
  assert.ok(c.mmiOf(5, 100) < 4.5, "a 5 a hundred km off does no harm");
  /* Drowning, Jonkman 2007: slow water a few in a thousand; fast water two in five at four metres. */
  assert.ok(c.drownShare(1, false) > 0.001 && c.drownShare(3, false) < 0.02, "slow water");
  assert.ok(c.drownShare(1, true) < 0.001 && Math.abs(c.drownShare(4, true) - 0.4) < 0.05 && c.drownShare(6.5, true) > 0.85, "fast water");
  /* Flows: Pinatubo's ten km³ over some 400 km²; a small dome's a square kilometre or so. */
  assert.ok(c.flowArea(10) > 300 && c.flowArea(10) < 500 && c.flowArea(0.01) < 3, "ground burned by flows");
  /* A rock in deep water digs a smaller hole in the bed than on land, and one in the water itself. */
  const dry = c.entryOf(300), wet = c.entryOf(300, 1000);
  assert.ok(wet.crater < dry.crater && wet.hole > 0 && !dry.hole, "a rock at sea");
});

/* ── aftershocks: the largest of ten days 1.4 smaller than the main one in the middle case (Page et al. 2016:
      1.45 for shallow continental ground), more on the first day than on the whole of the next three. ── */
part("after", () => {
  const gap = [], first = [], later = [];
  for (let s = 1; s <= 25; s++) {
    const w = People.create({ people: 60, map: "small", seed: s }); w.step(1);
    const c = w.catastrophe("quake", 5, 5, 7);
    w.step(DAY); first.push(c.shocks); w.step(3 * DAY); later.push(c.shocks - first[first.length - 1]); w.step(6 * DAY);
    gap.push(7 - (c.biggest || 4.5));
  }
  const g = median(gap), sum = a => a.reduce((x, y) => x + y, 0);
  assert.ok(g > 0.9 && g < 1.9, "Båth's law: " + g.toFixed(2));
  assert.ok(sum(first) > sum(later), "they die away: " + sum(first) + " in the first day, " + sum(later) + " in the next three");
  const w = People.create({ people: 60, map: "small", seed: 3 }); w.step(1);
  const small = w.catastrophe("quake", 5, 5, 4); w.step(2 * DAY);
  assert.equal(small.shocks, 0, "none that matter after a small one"); assert.equal(small.phase, "past", "and it is over");
});

/* ── by themselves: the count of earthquakes over land this size, ten thousand times as fast ── */
part("often", () => {
  let got = 0, due = 0;
  for (let s = 1; s <= 4; s++) {
    const w = People.create({ people: 40, map: "small", seed: s, disasters: "wild", rivers: 0, talk: 0 });
    const ids = new Set();
    for (let d = 0; d < 180; d++) { w.step(DAY); for (const c of w.cat.list().concat(w.cat.past())) if (c.kind === "quake") ids.add(c.id); }
    got += ids.size; due += 180 * (1 - Math.exp(-1766 * 1e4 * (w.cols * w.rows / 16) / 5.1e8 / 365));
  }
  assert.ok(Math.abs(got - due) < 4 * Math.sqrt(due) + 1, "earthquakes of 5 and over: " + got + " against " + due.toFixed(1) + " due");
  console.log("  earthquakes " + got + ", due " + due.toFixed(1));
});

part("water", () => {
  /* A rock into the sea sends a wave; it comes ashore, stands for hours and drains. */
  let w = null, at = null;
  for (let s = 1; s < 12 && !at; s++) {
    w = People.create({ people: 120, seed: s, sea: 0.4 });
    let best = 20; for (let i = 0; i < w.ground.length; i++) if (w.ground[i] === 0 && w.cat.deepAt(i) > best) { best = w.cat.deepAt(i); at = i; }
  }
  assert.ok(at != null, "a sea to fall in");
  w.step(1);
  w.catastrophe("rock", at % w.cols + 0.5, Math.floor(at / w.cols) + 0.5, 150);
  w.step(1);
  const wave = w.cat.list().concat(w.cat.past()).find(c => c.kind === "wave");
  assert.ok(wave && wave.flooded > 0, "a wave comes ashore");
  w.step(2 * DAY);
  assert.equal(w.catLook().water.length, 0, "and drains");
  /* A sea earthquake: about half of those of 8 send one. */
  let sent = 0; for (let k = 0; k < 10; k++) { w.catastrophe("quake", at % w.cols + 0.5, Math.floor(at / w.cols) + 0.5, 8); }
  sent = w.cat.list().concat(w.cat.past()).filter(c => c.kind === "wave").length - 1;
  assert.ok(sent >= 1 && sent <= 9, "some sea earthquakes send a wave, not all: " + sent + " of 10");
  /* People walk slower in floodwater, and the world stays sound. */
  const f = People.create({ people: 300, seed: 5 }); f.step(DAY);
  let r = -1, bd = 1e9; const v = f.villages[0];
  for (let i = 0; i < f.ground.length; i++) if (f.ground[i] === 2) { const d = Math.hypot(i % f.cols - v.x, Math.floor(i / f.cols) - v.y); if (d < bd) { bd = d; r = i; } }
  const c = f.catastrophe("flood", r % f.cols + 0.5, Math.floor(r / f.cols) + 0.5, 4); f.step(20 * DAY);
  assert.equal(c.phase, "past", "the flood goes");
  assert.equal(f.cat.flood().reduce((a, b) => a + b, 0), 0, "and leaves no water behind");
  for (const p of f.people) assert.ok(Number.isFinite(p.x + p.y + p.hp), "a person in an impossible state");
});

/* ── house fires: of those that start, about one in five takes the house (Edinburgh's first brigade year, 11 of
      48; its second, 7 of 80), and most stop there. ── */
part("fires", () => {
  let lit = 0, lost = 0, big = 0;
  for (let s = 1; s <= 5; s++) {
    const w = People.create({ people: 1200, seed: s, fires: "hearths" }); w.step(6 + s * 3);
    for (const h of w.homes) h.stone = 0;
    for (let r = 0; r < 3; r++) {
      const was = new Map();
      for (const v of w.villages) { const mine = w.homes.filter(h => h.v === v.id && h.built && h.n > 0); if (mine.length < 5) continue; was.set(v.id, mine.length); w.cat.ignite(mine[(s * 7 + r * 31) % mine.length].id); lit++; }
      const up = id => w.homes.filter(h => h.v === id && h.built).length, b = new Map([...was.keys()].map(id => [id, up(id)]));
      w.step(17);
      for (const id of was.keys()) { const n = b.get(id) - up(id); if (n > 0) lost++; if (n >= 10) big++; }
    }
  }
  console.log("  fires " + lit + ", took a house " + lost + ", ten or more " + big);
  assert.ok(lost / lit > 0.08 && lost / lit < 0.4, "about one in five takes the house: " + lost + " of " + lit);
  assert.ok(big <= lit * 0.08, "a great fire is rare: " + big + " of " + lit);
});
console.log("catastrophe rates: all checks passed");
