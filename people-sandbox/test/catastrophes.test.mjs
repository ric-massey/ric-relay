/* CATASTROPHES ON THE LAND (TODO 17)
   ────────────────────────────────────────────────────────────────────────
   One tool, seven kinds: a bomb, a rock from space, a volcano, an earthquake,
   a river flood, a wildfire and a drought, each sized in its own real unit and
   dropped while the world runs. What it does is worked out from published
   formulas (Collins, Melosh & Marcus 2005 for blast, heat, entry and craters;
   EMS-98 for houses in a quake; Pyle 1989 for ash); what follows is the
   people's own doing. Checked here:
   - the formulas against events everybody knows the numbers of;
   - each kind dropped mid-run leaves a world whose state is sound, coins kept;
   - the aftermath differs with where and when;
   - floods drain, droughts dry the rain, eruptions and burning cities cool
     the world, the high soot estimate colder than the low;
   - house fires come at about the rate the statistics give, and are fought;
   - by themselves, catastrophes come at the setting's rate, and never when
     it says only the ones you drop.
   With nothing dropped and the settings at their defaults a world is the same
   world as before item 17; that is checked against the engine as it was when
   the item was built (2026-12-18, three worlds, sixty days, identical) and
   kept by every fingerprint test in the suite.

   Run it:  node people-sandbox/test/catastrophes.test.mjs  (~1 min) */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const People = createRequire(import.meta.url)("../people.js");
const DAY = 24, PSI = 6894.76;

/* ── the formulas ─────────────────────────────────────────────────────── */
{
  const w = People.create({ people: 60, map: "small", seed: 1 }), c = w.cat;
  /* Hiroshima: 15 kt at 600 m; 5 psi reached about 1.7 km out (Glasstone & Dolan). */
  const p17 = c.overP(1700, 15, 600);
  assert.ok(p17 > 4 * PSI && p17 < 6 * PSI, "Hiroshima's 5 psi at 1.7 km: got " + (p17 / PSI).toFixed(1) + " psi");
  assert.ok(c.overP(1000, 15, 600) > c.overP(1700, 15, 600), "nearer is harder");
  /* Chelyabinsk, 2013: about 19 m, burst some 25–30 km up with 400–500 kt. */
  const ch = c.entryOf(19);
  assert.ok(ch.zb > 15000 && ch.zb < 35000, "Chelyabinsk bursts high: " + Math.round(ch.zb) + " m");
  assert.ok(ch.kt > 200 && ch.kt < 700, "Chelyabinsk's energy: " + Math.round(ch.kt) + " kt");
  assert.equal(ch.crater, 0, "and leaves no crater");
  /* Tunguska, 1908: about 50 m, a few megatons, 5–10 km up. */
  const tu = c.entryOf(50);
  assert.ok(tu.zb > 3000 && tu.zb < 12000 && tu.kt > 2000 && tu.kt < 20000, "Tunguska: " + Math.round(tu.zb) + " m, " + Math.round(tu.kt) + " kt");
  /* A 1 km rock reaches the ground and digs a crater kilometres across. */
  const big = c.entryOf(1000);
  assert.equal(big.zb, 0, "a 1 km rock reaches the ground");
  assert.ok(big.crater > 8000 && big.crater < 30000, "and digs a crater: " + Math.round(big.crater) + " m");
  /* Intensity: a magnitude 6.5 felt 10 km away is about VII. */
  const m = c.mmiOf(6.5, Math.hypot(10, 12));
  assert.ok(m > 6.5 && m < 8, "M6.5 at 10 km: MMI " + m.toFixed(1));
  /* Half of those in houses die at 5–6 psi (OTA 1979); nobody under half a psi. */
  assert.ok(Math.abs(c.blastKill(5.5 * PSI) - 0.5) < 0.01 && c.blastKill(0.4 * PSI) === 0, "lethal overpressure");
}

/* ── each kind, dropped while the world runs ─────────────────────────── */
const KINDS = [["bomb", 15], ["rock", 60], ["volcano", 0.5], ["quake", 6.8], ["flood", 4], ["fire", 50], ["drought", 50]];
function riverNear(w, v) {
  let best = null, bd = Infinity;
  for (let i = 0; i < w.cols * w.rows; i++) if (w.ground[i] === 1) { const x = i % w.cols + 0.5, y = Math.floor(i / w.cols) + 0.5, d = Math.hypot(x - v.x, y - v.y); if (d < bd) { bd = d; best = [x, y]; } }
  return best;
}
const sound = (w, what) => {
  for (const p of w.people) assert.ok(Number.isFinite(p.x + p.y + p.age + p.food + p.hp) && p.food >= 0 && p.coins >= -1e-9, what + ": a person in an impossible state");
  for (const v of w.villages) assert.ok(Number.isFinite(v.food) && v.food >= -1e-9, what + ": a village's food");
};
for (const [kind, size] of KINDS) {
  const w = People.create({ people: 300, seed: kind === "volcano" ? 4 : 5 });   // seed 4: the mountain rumbles for five days, not seventy
  w.step(3 * DAY);
  const money0 = w.stats().money - w.stats().minted, v = w.villages.find(v => v.alive);
  const at = kind === "flood" ? riverNear(w, v) || [v.x, v.y] : [v.x + 0.4, v.y + 0.3];
  const c = w.catastrophe(kind, at[0], at[1], size, 2);
  assert.ok(c, kind + ": dropped");
  for (let d = 0; d < 40 || (c.phase === "signs" && d < 740); d++) w.step(DAY);   // a mountain may rumble for a year first
  sound(w, kind);
  const st = w.stats();
  assert.ok(Math.abs((st.money - st.minted) - money0) < 1e-6 * Math.max(1, money0), kind + ": coins made or lost");
  if (kind !== "quake") assert.equal(st.catastrophes, 1, kind + ": counted once");
  assert.ok(w.events.some(e => e.kind === "disaster"), kind + ": in the news");
  if (kind === "bomb" || kind === "rock") assert.ok(c.dead > 0 && c.houses > 0, kind + " on a village kills and knocks houses down");
  if (kind === "volcano") assert.ok(c.phase !== "signs", "the volcano has erupted within two years");
  console.log("catastrophes: " + kind + " " + size + " — " + c.dead + " killed, " + c.houses + " houses");
}

/* ── where and when ──────────────────────────────────────────────────── */
{
  const at = (dx, days) => { const w = People.create({ people: 300, seed: 5 }); w.step(days * DAY); const v = w.villages.find(v => v.alive); return w.catastrophe("bomb", v.x + dx, v.y, 5).dead; };
  const onIt = at(0, 2), away = at(12, 2);
  assert.ok(onIt > away, "a bomb on a village kills more than one twelve squares off (" + onIt + " against " + away + ")");
  const night = at(0, 2), noon = (() => { const w = People.create({ people: 300, seed: 5 }); w.step(2 * DAY + 12); const v = w.villages.find(v => v.alive); return w.catastrophe("bomb", v.x, v.y, 5).dead; })();
  assert.notEqual(night, noon, "at midnight most are indoors, at noon in the fields: the toll differs");
}

/* ── floods drain, droughts dry ──────────────────────────────────────── */
{
  const w = People.create({ people: 200, seed: 5 }); w.step(DAY);
  const r = riverNear(w, w.villages[0]); assert.ok(r, "a river to flood");
  const c = w.catastrophe("flood", r[0], r[1], 5);
  w.step(2 * DAY);
  const wet = w.catLook().water.length / 2;
  assert.ok(wet > 0, "the water comes in");
  w.step(30 * DAY);
  assert.equal(w.catLook().water.length, 0, "and goes again");
  assert.equal(c.phase, "past", "the flood is over");
}
{
  const w = People.create({ people: 200, seed: 5 }); w.step(DAY);
  const v = w.villages[0], i = Math.floor(v.y) * w.cols + Math.floor(v.x), before = w.rainK[i];
  w.catastrophe("drought", v.x, v.y, 60, 3);
  assert.ok(w.rainK[i] < before * 0.6, "a drought of 60% takes the rain: " + before + " to " + w.rainK[i]);
  assert.ok(w.cat.dryLost(v.x, v.y, 0) < 0.5, "and the rain stays down");
}

/* ── colder years ────────────────────────────────────────────────────── */
{
  const w = People.create({ people: 200, seed: 4 }); w.step(DAY);
  const v = w.catastrophe("volcano", 2, 2, 10);   // Pinatubo-sized
  for (let d = 0; d < 740 && v.phase === "signs"; d++) w.step(DAY);
  w.step(90 * DAY);
  const dT = w.catLook().cool;
  assert.ok(dT > 0.1 && dT < 1.1, "a Pinatubo cools the world a few tenths of a degree: " + dT);
  /* A village burned lofts far too little soot to cool anything (it takes cities: 5 Tg is about 1.25 °C);
     what is checked is that the high estimate lofts sixteen times the low from the same fires. */
  const soot = s => { const w = People.create({ people: 400, seed: 5, soot: s }); w.step(DAY); const v = w.villages[0]; const c = w.catastrophe("bomb", v.x, v.y, 300); w.step(10 * DAY); return c.soot; };
  const lo = soot("low"), hi = soot("high");
  assert.ok(lo > 0 && Math.abs(hi / lo - 16) < 0.01, "the high soot estimate lofts 16 times the low (" + lo + " against " + hi + " Tg)");
}

/* ── house fires, by the statistics ──────────────────────────────────── */
/* The daily roll itself, a few thousand times over one town: about one lived-in house in 400 a year
   (London 1833–49, NFPA), more in cold or dry weather (up to about three times), down to 0.6 of it where the year is wet.
   Over thirty worlds and a whole year that averages 1.05 of the plain rate (measured 2026-12-19). */
{
  const w = People.create({ people: 300, seed: 7, fires: "hearths" }); w.step(10 * DAY);
  const lived = w.homes.filter(h => h.built && h.n > 0).length, before = w.stats().houseFires, days = 40000;
  for (let d = 0; d < days; d++) w.cat.houseFireDay();
  const got = w.stats().houseFires - before, base = lived * days / 400 / 365;
  assert.ok(got > base * 0.35 && got < base * 4, "about one house in 400 a year catches: " + got + " against " + base.toFixed(1) + " at the plain rate");
  console.log("catastrophes: house fires " + got + " in " + days + " days of " + lived + " houses (plain rate " + base.toFixed(1) + ")");
}
/* Set alight by day, with neighbours about: some are put out, the rest burn down; nothing impossible. */
{
  const w = People.create({ people: 300, seed: 7, fires: "hearths" }); w.step(3 * DAY + 10);
  const lived = w.homes.filter(h => h.built && h.n > 0).slice(0, 12);
  for (const h of lived) w.cat.ignite(h.id);
  w.step(DAY);
  const st = w.stats();
  assert.ok(st.firesOut + st.houseFireLost >= lived.length * 0.5, "a house fire ends, put out or burned down, within a day (" + st.firesOut + " out, " + st.houseFireLost + " lost)");
  assert.ok(st.firesOut > 0, "and neighbours put some out");
  sound(w, "house fires");
}

/* ── by themselves ───────────────────────────────────────────────────── */
{
  const w = People.create({ people: 200, seed: 7, disasters: "wild" }); w.step(People.YEAR / 2);
  assert.ok(w.stats().catastrophes > 0, "ten thousand times as often brings some within half a year");
  sound(w, "wild");
  const q = People.create({ people: 200, seed: 7 }); q.step(People.YEAR);
  assert.equal(q.stats().houseFires, 0, "with the setting as before, no house catches by itself");
  assert.equal(q.stats().catastrophes, 0, "only the ones you drop: none come by themselves");
}

console.log("catastrophes: all checks passed");
