/* The man reading's rooms (`READS` in rules/mobs.js; Ric, 2026-12-24: "his room is too big you cant see him when you walk
   in.  he needs to be pretty much the only thing in the room"). For each of his seats on floor 2, the nearest small room
   with nothing standing or lying in it: closed all round but for one doorway, just
   wide enough for his chalk circle, and one you can walk into. The ground is the same in every game, so they are found here once and
   written down, never searched for while the game runs (AGENTS.md, "The ground is dug in a worker").
     node catacombs/tools/reader-rooms.mjs           prints them, to paste into `READS` (about a minute)
     node catacombs/tools/reader-rooms.mjs --check   says whether the ones in `READS` are still such rooms */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const require = createRequire(import.meta.url),
  RAYS = 48;
// far: how far a wall may be and still close the room; doors: ways in; open: how much of the way round may be open
export const K = { far: 2.5, doors: 1, open: 0.2 };
/* The room round x, y, if it is one: how much of it is open, and how far its walls are. */
export function room(l, x, y) {
  if (l.known(x, y) || l.dist(x, y) < 1) return null;
  const o = [];
  let sum = 0;
  for (let n = 0; n < RAYS; n++) {
    const r = l.ray(x, y, (n / RAYS) * 6.2832, 6);
    o.push(r > K.far);
    if (r <= K.far) sum += r;
  }
  const open = o.filter(Boolean).length,
    doors = o.filter((v, n) => v && !o[(n + RAYS - 1) % RAYS]).length;
  if (!open || open > RAYS * K.open || doors > K.doors) return null;
  if (l.around(x, y, 2.2).length) return null; // nothing standing, lying or to be searched
  return { open, doors, size: sum / (RAYS - open), wall: l.dist(x, y) };
}
/* Whether a walker gets from x, y to 15 m off, upright. */
export function reached(l, x, y) {
  const seen = new Set(["0,0"]),
    list = [[0, 0]];
  for (let n = 0; n < list.length && n < 20000; n++) {
    const [i, j] = list[n];
    if (Math.hypot(i, j) * 0.2 > 15) return true;
    for (const [a, b] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1]
    ]) {
      const k = i + a + "," + (j + b);
      if (seen.has(k) || l.dist(x + (i + a) * 0.2, y + (j + b) * 0.2) < 0.32) continue;
      seen.add(k);
      list.push([i + a, j + b]);
    }
  }
  return false;
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const map = require("../map/map-data.js"),
    C = require("../rules/core.js"),
    g = C.create(map, { game: 4 }),
    M = g.mobs,
    seat = M.seat(),
    l = g.levels[1],
    ids = Object.keys(seat).filter(k => /^reader(~|$)/.test(k) && seat[k]);
  if (process.argv.includes("--check")) {
    const all = Object.keys(M.READS),
      bad = all.filter(id => !room(l, ...M.READS[id]) || !reached(l, ...M.READS[id]));
    console.log(bad.length ? "not ok: " + bad.join(", ") : `ok: ${all.length} small empty rooms`);
    process.exit(bad.length ? 1 : 0);
  }
  const had = []; // no two of him near one another
  for (const id of ids) {
    const s = seat[id];
    let best = null;
    // the cells off a cellar's spine; his own ground or nobody's; in his district if it has one, or as near as there is
    for (let R = 0; R < 240 && !best; R += 10)
      for (let x = s.x - R - 10; x <= s.x + R + 10; x += 0.3)
        for (let y = s.y - R - 10; y <= s.y + R + 10; y += 0.3) {
          const d = Math.hypot(x - s.x, y - s.y);
          if (d < R || d >= R + 10 || had.some(o => Math.hypot(o.x - x, o.y - y) < 40)) continue;
          const c = l.Q.district(x, y);
          if (!c || c.place !== "cellars" || !["reader", null].includes(M.ownerAt(1, x, y))) continue;
          const f = l.dist(x, y);
          if (f < 1 || f > 2 || (best && f <= best.wall)) continue;
          const q = room(l, x, y);
          if (q && reached(l, x, y)) best = { x, y, ...q, d };
        }
    if (best) had.push(best);
    console.log(
      best
        ? `      "${id}": [${best.x.toFixed(1)}, ${best.y.toFixed(1)}], // ${best.size.toFixed(1)} m to the walls, ${best.d.toFixed(0)} m from his seat`
        : `      // ${id}: no such room`
    );
  }
}
