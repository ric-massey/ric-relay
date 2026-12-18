// Who holds the land (TODO.md item 7c, 2026-11-16). Ric: "It should be a setting for each tribe.
// And the leader decides that or sometimes the people. Like different governments".
//
// What is held:
//   1. common fields ("village"): nobody holds any;
//   2. families: every lived-in house holds fields of its own village's land near it, no square is
//      held twice, households work their own, and somebody who works another household's field
//      gives that household half;
//   3. a leader's land: a third of what is brought in goes to the village store;
//   4. chiefs choose by their own leanings, so factions differ; a people who vote choose what most
//      lean to; and whoever rules a faction can set it, and the news says so.
//
// node people-sandbox/test/fields.test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const People0 = createRequire(import.meta.url)("../people.js");
/* TODO 15.5 (2026-11-22): these checks were made on worlds before 15.5's later parts and sit near their thresholds by seed (each passes with any of several of those parts off, 2026-11-22); so its worlds keep these at their old values unless a check sets them. */
const PIN = { health: "simple", sexes: "none", childwork: "none", housework: "none", landchange: "fixed", beasts: "none", irrigation: "none", climate: 0, sleep: "simple", hearth: "village", plenty: false, govern: "leader", faith: false, marriage: "liking", finds: 0, works: "none", armies: "trickle", roaming: "settled", campaign: "home", caravans: false, armySick: false, oldArms: "plain", generals: "none", siegecraft: "old", ransom: "old", smallWar: "old", homeFront: false, feuds: false, builtRoads: false, waterWork: false, meeting: false, dispersion: false, warBooks: "old", warBy: "era", formations: "nearest", raids: "old", battle: "old", property: "old", passage: "old", taking: "old", mint: "fixed", tech: "old", pursuit: "old", soldierPay: "kept", tills: "old", poor: "old", column: "old", favour: false, prophets: false, witches: false, faithKids: false, faithTrade: false, folk: false, faithRules: "few", fading: "old", fromTop: false, faithsMeet: false, faithDrift: false, faithWealth: false, faithYear: false, comfort: false, faithLaw: false, faithRank: false, lifeRites: false, faithSchools: false, faithKeeps: false, truce: false, martyrs: false, flight: false, greatWorks: false, pilgrims: false, sacredLand: false, faithHealth: false, heardOf: false, experience: "people", discovery: "roll", ruins: "old", scavenge: false, bread: "old", lakes: "few", crossing: "big" };
const People = Object.assign({}, People0, { create: (o, ...rest) => People0.create(Object.assign({}, PIN, o), ...rest) });

// 1. Common fields.
{
  const w = People.create({ seed: 11, land: "village" });
  w.step(48);
  assert.equal(w.held.size, 0, "nobody holds land when the fields are the village's");
  assert.ok(w.factions.every(f => f.land === "village"), "the world's setting fixes the rule");
}

// 2. Families.
{
  const w = People.create({ seed: 11, land: "family" });
  w.step(48);
  const lived = new Set(w.people.filter(p => p.hp !== -99).map(p => p.dwelling));
  let holding = 0, livedIn = 0;
  for (const h of w.homes) {
    if (!h.built || !lived.has(h.id)) continue;
    livedIn++;
    if (h.fields && h.fields.length) holding++;
    for (const i of h.fields || []) {
      assert.equal(w.owner[i], h.v, "a house holds its own village's land");
      assert.equal(w.held.get(i), h.id, "the map of holdings agrees");
      assert.ok(Math.hypot(i % w.cols + 0.5 - h.x, Math.floor(i / w.cols) + 0.5 - h.y) < 11, "near the house");
    }
  }
  assert.ok(holding / livedIn > 0.6, "most households hold fields: " + holding + " of " + livedIn);
  let own = 0, others = 0;
  for (let k = 0; k < 24 * 6; k++) {
    w.step(1 / 6);
    for (const p of w.people) if (p.task === "field" && p.hp !== -99) {
      const by = w.held.get(Math.floor(p.ty) * w.cols + Math.floor(p.tx));
      if (by === p.dwelling) own++; else if (by !== undefined) others++;
    }
  }
  assert.ok(own > others, "families work their own fields first: " + own + " against " + others);
  /* Somebody finishing a stint on another household's field: that household gets half. Set up on purpose
     since 2026-11-27: until then this was met by farmers stopping up to 125 m short of their own field, inside
     a neighbour's square (in this world nobody chose another's field; 19.6 days of food "shared" all the same).
     Now a farmer stands on the field they meant, and one whose own land is bare does other work, another's
     field being worth half to them. */
  const fh = w.homes.find(h => h.fields && h.fields.length && h.head && w.byId.get(h.head));
  const tile = fh.fields.find(i => w.stock[i] > 0) ?? fh.fields[0];
  w.stock[tile] = Math.max(w.stock[tile], 5);
  /* Somebody awake (2026-12-18, TODO 26: in the new world the first adult found was asleep and went straight back to bed). */
  const worker = w.people.find(q => w.adult(q) && q.hp > 0 && q.dwelling !== fh.id && q.job !== "soldier" && q.task !== "sleep");
  const tx = tile % w.cols + 0.5, ty = Math.floor(tile / w.cols) + 0.5;
  w.place(worker, tx, ty); worker.tx = tx; worker.ty = ty; worker.task = "field"; worker.harvesting = true; worker.lf.row = 0; worker.lf.rowWalk = 0; worker.wait = 0;
  const s0 = w.stats().shares;
  w.step(1);
  assert.ok(w.stats().shares > s0, "and a household whose field somebody else worked gets half (" + (w.stats().shares - s0).toFixed(1) + ")");
}

// 3. A leader's land.
{
  const w = People.create({ seed: 11, land: "leader" }), c = People.create({ seed: 11, land: "village" });
  /* What the store holds on average over the second ten days: at any one hour it is a few
     rations either way, eaten as fast as it comes (one world read 3 against 10 at day 20, 2026-11-17). */
  const store = x => x.villages.reduce((a, v) => a + v.food, 0);
  let sw = 0, sc = 0;
  for (let h = 0; h < 24 * 20; h++) { w.step(1); c.step(1); if (h >= 24 * 10) { sw += store(w); sc += store(c); } }
  assert.ok(w.stats().rent > 0, "a third of the harvest goes to the leader's barn");
  assert.ok(sw > sc, "the store holds more than with common fields: " + Math.round(sw / 240) + " against " + Math.round(sc / 240) + " on average");
}

// 4. Each faction decides; you can decide for one you rule.
{
  const w = People.create({ seed: 12, rule: "chief" });
  w.step(48);
  const rules = new Set(w.factions.map(f => f.land));
  assert.ok(rules.size >= 2, "chiefs choose differently: " + [...rules].join(", "));
  const v = People.create({ seed: 12, rule: "elected" });
  v.step(48);
  for (const f of v.factions) {
    let fam = 0, com = 0;
    for (const p of v.people) if (p.f === f.id && v.adult(p) && p.hp !== -99) { if (v.viewOf(p) > 0.3) com++; else fam++; }
    assert.equal(f.land, fam >= com ? "family" : "village", f.name + " votes for what most lean to");
  }
  const f = v.factions[0];
  v.rule(f.id, true);
  v.order(f.id, { land: "leader" });
  assert.equal(f.land, "leader", "whoever rules a faction sets its land rule");
  assert.ok(v.events.some(e => e.kind === "rule" && /leader's/.test(e.text)), "and the news says so");
  v.step(48);
  assert.equal(f.land, "leader", "and it holds while they rule");
}

console.log("world-builder fields: common fields, families' own, a leader's for a share, each faction its own rule");
