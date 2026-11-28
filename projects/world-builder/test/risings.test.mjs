/* RISINGS — A VILLAGE THAT HAS HAD ENOUGH, AND ITS PEOPLE'S ANSWER
   ────────────────────────────────────────────────────────────────────────
   Ric, 2026-11-28: "the four-year gate bunches breakaways together, and
   independence happens immediately before the parent faction responds".
   Until that date no village could break away in a world's first four years,
   so every village under the line went on day 1460, and the new people was
   made the day its loyalty crossed, before its old people had heard. These
   check the rule that replaced it (`unrest` in people.js):
   1. a village under the line does not rise at once, and does rise long
      before the fourth year;
   2. having risen it is still its people's until it is answered, and word
      takes at least a day;
   3. nothing on a calendar holds a village back, but a garrison standing in
      it does; a risen village pays no tax; and one that comes out free makes
      the others bolder;
   4. the watcher ruling a people answers its risings: let it go (no war),
      win it back (no tax, and it comes back only if its loyalty does), or
      put it down (a war).
   Loyalty is held down by hand here, every day, to make a rising happen on
   cue; nothing in the engine does that.

   Run it:  node projects/world-builder/test/risings.test.mjs  (about a minute) */
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const People = createRequire(import.meta.url)("../people.js");
const DAY = 24;
const SET = { factions: 1, villages: 4, people: 160, map: 30, rebel: 0.7, bandits: false, seed: 4 };

function world(extra) { return People.create(Object.assign({}, SET, extra)); }
/* Hold a village's grown-ups' loyalty under the line (0.43 at rebel 0.7). */
function sour(w, v) { for (const p of w.people) if (p.home === v.id && p.hp > 0) p.loyal = 0.1; }
function bigVillages(w, n) { return w.villages.filter(v => v.alive).sort((a, b) => b.pop - a.pop).slice(0, n); }
function days(w, n, each) { for (let d = 0; d < n; d++) { if (each) each(); w.step(DAY); } }

// 1 and 2. Not at once, well before year four, and answered before it is anything else.
{
  const w = world();
  w.step(DAY);
  const [v] = bigVillages(w, 1), f0 = v.f;
  assert.ok(v.adults >= 10, "the biggest village has ten grown-ups");
  let risenDay = -1, brokeDay = -1, risenF = -1;
  for (let d = 0; d < 400 && brokeDay < 0; d++) {
    sour(w, v); w.step(DAY);
    if (risenDay < 0 && v.rising) { risenDay = d; risenF = v.f; assert.ok(v.rising.heard >= v.rising.at + DAY, "word of a rising takes at least a day"); }
    if (v.f !== f0 && brokeDay < 0) brokeDay = d;
    if (risenDay >= 0 && v.rising && v.rising.how === "win") brokeDay = d;   // being won back is an answer too
  }
  assert.ok(risenDay >= 44, "rose after " + risenDay + " days under the line: not at once");
  assert.ok(risenDay < 140, "rose after " + risenDay + " days: well before the old four years");
  assert.equal(risenF, f0, "a village that has risen is still its people's until answered");
  assert.ok(brokeDay > risenDay, "answered after it rose (" + risenDay + " → " + brokeDay + ")");
  console.log("  rose after " + risenDay + " days under the line, answered on day " + brokeDay + ": " + (v.f !== f0 ? "it went" : "being won back"));
}

// 3. No calendar holds a village back, but real things do: a garrison standing in it keeps it
//    from rising; a risen village pays no tax; and one that comes out free makes the rest bolder.
{
  const w = world();
  w.step(DAY);
  const f = w.factions.find(x => x.alive);
  w.rule(f.id, true);   // nobody answers for 30 days: the wait is long enough to look
  const [a, b] = bigVillages(w, 2);
  a.heldTo = 1e12;   // as if soldiers who took it were standing in it
  let d = 0;
  for (; d < 200 && !(b.rising && b.rising.told); d++) { sour(w, a); sour(w, b); w.step(DAY); }
  assert.ok(b.rising, "the village with no garrison rose");
  assert.ok(!a.rising, "a village with a garrison standing in it rose");
  assert.equal(w.taxOf(b), 0, "a risen village still pays tax");
  assert.equal(w.answer(b.id, "let"), "let");
  assert.ok(w.days - f.lostFree / DAY < 1.01, "a village let go is news to the others: they are bolder");
  console.log("  garrisoned: held back; unheld: rose on day " + d + ", paid no tax, let go");
}

// 4. The watcher answers: let it go, win it back, put it down.
function risenFor(w, v, f) {
  for (let d = 0; d < 200; d++) { sour(w, v); w.step(DAY); if (v.rising && v.rising.told) return true; }
  return false;
}
{
  const w = world(); w.step(DAY);
  const f = w.factions.find(x => x.alive); w.rule(f.id, true);
  const [v] = bigVillages(w, 1);
  assert.ok(risenFor(w, v, f), "a rising under the watcher waits for their answer");
  assert.equal(v.f, f.id, "still theirs while it waits");
  assert.equal(w.answer(v.id, "let"), "let");
  assert.notEqual(v.f, f.id, "let go, it is a people of its own");
  assert.ok(!f.rel[v.f].war, "let go, there is no war");
}
{
  const w = world(); w.step(DAY);
  const f = w.factions.find(x => x.alive); w.rule(f.id, true);
  const [v] = bigVillages(w, 1);
  assert.ok(risenFor(w, v, f));
  assert.equal(w.answer(v.id, "win"), "win");
  assert.equal(w.taxOf(v), 0, "being won back, it pays no tax");
  assert.equal(v.f, f.id, "being won back, it is still theirs");
  days(w, 61, () => sour(w, v));   // held under the line: the offer does not win it
  assert.notEqual(v.f, f.id, "not won back in two months, it went");
  assert.ok(w.taxOf(v) >= 0 && !v.rising, "and the remission went with it");
}
{
  const w = world({ soldiers: 0.3 }); w.step(DAY);
  const f = w.factions.find(x => x.alive); w.rule(f.id, true);
  const [v] = bigVillages(w, 1);
  assert.ok(risenFor(w, v, f));
  const r = w.answer(v.id, "fight");
  if (r === "fight") {
    assert.notEqual(v.f, f.id, "put down by force, it is a people at war");
    assert.ok(f.rel[v.f].war, "and there is a war");
    console.log("  put down: at war with " + w.factions[v.f].name);
  } else {
    assert.equal(r, "Too few soldiers to put it down.");
    assert.equal(v.f, f.id, "refused, nothing changed");
    console.log("  put down: refused, too few soldiers");
  }
}
// And with nobody pressing, a world's own leader answers by itself.
{
  const w = world(); w.step(DAY);
  const [v] = bigVillages(w, 1), f0 = v.f;
  let answered = false;
  for (let d = 0; d < 250 && !answered; d++) { sour(w, v); w.step(DAY); answered = v.f !== f0 || (v.rising && v.rising.how === "win"); }
  assert.ok(answered, "a leader answered a rising by itself");
  const e = w.events.filter(x => x.kind === "secede" || x.kind === "rising").pop();
  assert.ok(e && e.why, "the answer says what it was weighed on");
  console.log("  the leader's answer: " + e.text + "  (" + e.why + ")");
}
console.log("world-builder risings: not at once, not bunched, answered before independence");
