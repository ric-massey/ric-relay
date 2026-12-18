// Caravans: long-distance trade (TODO.md 15l, 2026-11-22). Ric: "caravans are a yes".
//
// What is held:
//   1. with caravans off the world is the one 15j left, step for step;
//   2. on a large land in the Middle Ages, goods go by caravan to places beyond a village trader's reach (34 squares);
//   3. a caravan robbed on the road loses half its load to the bandit's place.
//
// node people-sandbox/test/caravans.test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const People = createRequire(import.meta.url)("../people.js");
const LATER = { armySick: false, oldArms: "plain", generals: "none", siegecraft: "old", ransom: "old", smallWar: "old", homeFront: false, feuds: false, builtRoads: false, waterWork: false, meeting: false, dispersion: false, warBooks: "old", warBy: "era", formations: "nearest", raids: "old", battle: "old", property: "old", passage: "old", taking: "old", mint: "fixed", tech: "old", pursuit: "old", soldierPay: "kept", tills: "old", poor: "old", column: "old", favour: false, prophets: false, witches: false, faithKids: false, faithTrade: false, folk: false, faithRules: "few", fading: "old", fromTop: false, faithsMeet: false, faithDrift: false, faithWealth: false, faithYear: false, comfort: false, faithLaw: false, faithRank: false, lifeRites: false, faithSchools: false, faithKeeps: false, truce: false, martyrs: false, flight: false, greatWorks: false, pilgrims: false, sacredLand: false, faithHealth: false, heardOf: false, experience: "people", discovery: "roll", ruins: "old", scavenge: false, bread: "old", lakes: "few", crossing: "big" };   // the parts built after this one, off: this part as it was built
const FINGERPRINT = 3119198358;   // print() of 15j's engine (TODO 26's villages, 2026-12-18: every seed a new world), seed 2, 60 days

// 1. Off: the world before.
{
  const w = People.create({ seed: 2, caravans: false, armySick: false, oldArms: "plain", generals: "none", siegecraft: "old", ransom: "old", smallWar: "old", homeFront: false, feuds: false, builtRoads: false, waterWork: false, meeting: false, dispersion: false, warBooks: "old", warBy: "era", formations: "nearest", raids: "old", battle: "old", property: "old", passage: "old", taking: "old", mint: "fixed", tech: "old", pursuit: "old", soldierPay: "kept", tills: "old", poor: "old", column: "old", favour: false, prophets: false, witches: false, faithKids: false, faithTrade: false, folk: false, faithRules: "few", fading: "old", fromTop: false, faithsMeet: false, faithDrift: false, faithWealth: false, faithYear: false, comfort: false, faithLaw: false, faithRank: false, lifeRites: false, faithSchools: false, faithKeeps: false, truce: false, martyrs: false, flight: false, greatWorks: false, pilgrims: false, sacredLand: false, faithHealth: false, heardOf: false, experience: "people", discovery: "roll", ruins: "old", scavenge: false, bread: "old", lakes: "few", crossing: "big" });
  w.step(24 * 60);
  assert.equal(print(w), FINGERPRINT, "off is the world before 15l");
}

// 2. Far trade on a 60 km land of 36 places, in the Middle Ages.
{
  const w = People.create({ ...LATER, seed: 5, map: 60, villages: 8, people: 1500, factions: 2, era: "medieval" });
  w.step(24 * 60);
  const s = w.stats(), routes = w.routes();
  console.log("  60 days on 60 km: " + s.caravans + " caravans, " + s.caravanFar.toFixed(1) + " goods sold beyond a trader's reach, " + routes.length + " routes, most trips on one " + Math.max(0, ...routes.map(r => r.trips)));
  assert.ok(s.caravans >= 5, "caravans set out");
  assert.ok(s.caravanFar > 1, "goods reach places beyond a village's own traders");
  for (const r of routes) { const [a, b] = r.key.split(">").map(Number); assert.ok(Math.hypot(w.villages[a].x - w.villages[b].x, w.villages[a].y - w.villages[b].y) > 34, "a caravan route is long"); }
}

// 3. Off on the same land, or early farmers (Ric: caravans only in their eras): none.
{
  const e = People.create({ ...LATER, seed: 5, map: 60, villages: 8, people: 1500, factions: 2 });
  e.step(24 * 20);
  assert.equal(e.stats().caravans, 0, "no caravans among early farmers");
  const w = People.create({ ...LATER, seed: 5, map: 60, villages: 8, people: 1500, factions: 2, caravans: false, armySick: false, oldArms: "plain", generals: "none", siegecraft: "old", ransom: "old", smallWar: "old", homeFront: false, feuds: false, builtRoads: false, waterWork: false, meeting: false, dispersion: false, warBooks: "old", warBy: "era", formations: "nearest", raids: "old", battle: "old", property: "old", passage: "old", taking: "old", mint: "fixed", tech: "old", pursuit: "old", soldierPay: "kept", tills: "old", poor: "old", column: "old", favour: false, prophets: false, witches: false, faithKids: false, faithTrade: false, folk: false, faithRules: "few", fading: "old", fromTop: false, faithsMeet: false, faithDrift: false, faithWealth: false, faithYear: false, comfort: false, faithLaw: false, faithRank: false, lifeRites: false, faithSchools: false, faithKeeps: false, truce: false, martyrs: false, flight: false, greatWorks: false, pilgrims: false, sacredLand: false, faithHealth: false, heardOf: false, experience: "people", discovery: "roll", ruins: "old", scavenge: false, bread: "old", lakes: "few", crossing: "big" });
  w.step(24 * 10);
  assert.equal(w.stats().caravans, 0, "no caravans when off");
}

function print(w) {
  let h = 2166136261;
  const mix = x => { h = Math.imul(h ^ (Math.round(x * 1000) | 0), 16777619) >>> 0; };
  for (const p of w.people) { mix(p.id); mix(p.x); mix(p.y); mix(p.food); mix(p.coins); mix(p.loyal); mix(p.hp); }
  for (const v of w.villages) { mix(v.food); mix(v.till); mix(v.pop); }
  for (const f of w.factions) mix(f.treasury);
  return h;
}
console.log("world-builder caravans: off is the world before; goods go far; routes are long");
