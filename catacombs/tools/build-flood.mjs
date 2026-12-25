/* Writes the flood's table into rules/works.js: how many metres each metre of floor 2 is from the floodgate, on foot. The
   rules may not search the ground while the game runs, so it is worked out here, once. Run it after the ground of floor 2
   or the floodgate's place changes:   node catacombs/tools/build-flood.mjs   (`--check` only says whether it is current) */
import { readFileSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
const need = createRequire(import.meta.url),
  C = need("../rules/core.js"),
  W = need("../rules/works.js"),
  map = need("../map/map-data.js");
const file = fileURLToPath(new URL("../rules/works.js", import.meta.url));
const FAR = 34, // m: past the water's own reach, so the slope at its edge is still known
  S = 0.5; // m: the ground is walked at this grain
const q = W.PLACES[W.PLACES.length - 1],
  l = C.create(map, { above: true, game: 1 }).levels[q.level];
const key = (i, j) => i + "," + j,
  open = (i, j) => l.dist((i + 0.5) * S, (j + 0.5) * S) >= 0.15;
const si = Math.floor((q.x + Math.cos(q.a) - Math.sin(q.a) * q.mouth) / S),
  sj = Math.floor((q.y + Math.sin(q.a) + Math.cos(q.a) * q.mouth) / S);
if (!open(si, sj)) throw new Error("the floodgate faces rock");
// Dijkstra, in buckets of a quarter of a metre
const D = new Map([[key(si, sj), 0]]),
  bins = [[[si, sj, 0]]];
for (let b = 0; b < bins.length; b++)
  for (const [i, j, d] of bins[b] || []) {
    if (D.get(key(i, j)) < d) continue;
    for (let v = -1; v <= 1; v++)
      for (let u = -1; u <= 1; u++) {
        if ((!u && !v) || !open(i + u, j + v)) continue;
        const e = d + S * Math.hypot(u, v),
          k = key(i + u, j + v);
        if (e > FAR || (D.has(k) && D.get(k) <= e + 1e-9)) continue;
        D.set(k, e);
        const n = Math.max(b, Math.floor(e * 4));
        (bins[n] ||= []).push([i + u, j + v, e]);
      }
  }
const cell = new Map();
for (const [k, d] of D) {
  const [i, j] = k.split(",").map(n => Math.floor(Number(n) * S)),
    c = key(i, j);
  if (!cell.has(c) || cell.get(c) > d) cell.set(c, d);
}
const at = [...cell.keys()].map(k => k.split(",").map(Number)),
  xs = at.map(a => a[0]),
  ys = at.map(a => a[1]),
  x = Math.min(...xs),
  y = Math.min(...ys),
  w = Math.max(...xs) - x + 1,
  h = Math.max(...ys) - y + 1;
const letter = d => {
  const n = Math.floor(d);
  return String.fromCharCode(n < 26 ? 65 + n : 97 + n - 26);
};
const rows = Array.from({ length: h }, (_, j) =>
  Array.from({ length: w }, (_, i) => (cell.has(key(x + i, y + j)) ? letter(cell.get(key(x + i, y + j))) : ".")).join(
    ""
  )
);
const text = `  const FLOOD = {
    x: ${x},
    y: ${y},
    w: ${w},
    rows: [
${rows.map(r => `      "${r}"`).join(",\n")}
    ].join("")
  };
`;
const src = readFileSync(file, "utf8"),
  a = src.indexOf("\n", src.indexOf("flood:start")) + 1,
  b = src.lastIndexOf("\n", src.indexOf("flood:end")) + 1,
  out = src.slice(0, a) + text + src.slice(b);
if (process.argv.includes("--check")) {
  if (out !== src) {
    console.error("rules/works.js: the flood's table is out of date. Run node catacombs/tools/build-flood.mjs");
    process.exit(1);
  }
  console.log("the flood's table is current");
} else {
  writeFileSync(file, out);
  console.log(`${w} by ${h} m, ${cell.size} m2 of floor`);
}
