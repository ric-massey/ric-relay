/* When villages break away, run by hand: node test/breakaways.mjs [years] [seed ...].
   Prints, for each seed, the day each village broke away and every rising's notes,
   then how many breakaways came within thirty days of another in the same world
   (bunching) and how many fell on the old four-year mark. Counting only: it changes
   nothing in the world. Seeds run one after another; start several copies to run
   them side by side. */
import People from "../people.js";
const years = +(process.argv[2] || 10), seeds = process.argv.slice(3).map(Number);
if (!seeds.length) seeds.push(1, 2, 3);
const DAY = 24;
const SET = { factions: 1, villages: 6, map: 60, people: 300, rebel: 0.7, divided: 0.9, loyalty: 0.3 };
const all = [], kinds = {};
for (const seed of seeds) {
  const w = People.create({ ...SET, seed });
  let was = 0; const seen = new Set();
  for (let d = 0; d < years * 365; d++) {
    w.step(DAY);
    const n = w.stats().secessions;
    for (; was < n; was++) all.push({ seed, day: d });
    for (const e of w.events) if (!seen.has(e.id) && /^(rising|secede|coup)/.test(e.kind)) {
      seen.add(e.id); kinds[e.kind] = (kinds[e.kind] || 0) + 1;
      console.log("  " + seed + " day " + d + " [" + e.kind + "] " + e.text + (e.why ? "  (" + e.why + ")" : ""));
    }
  }
  console.log("seed " + seed + " breakaways on days: " + all.filter(a => a.seed === seed).map(a => a.day).join(", "));
}
let near = 0;
for (const a of all) if (all.some(b => b !== a && b.seed === a.seed && Math.abs(b.day - a.day) <= 30)) near++;
console.log("breakaways " + all.length + "; within 30 days of another in the same world " + near +
            "; on the old four-year mark (days 1460-1490) " + all.filter(a => a.day >= 1460 && a.day <= 1490).length +
            "; notes " + JSON.stringify(kinds));
