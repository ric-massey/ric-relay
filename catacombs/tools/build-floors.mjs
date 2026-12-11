/* Writes map/floors.js: the maps of floors 2, 3 and 4 that everybody carries from the start, and last, floor 1 drawn the
   same way for the carried map in play (KINGS-CROWN.md; Ric,
   2026-12-03: "everyone will have access to all the maps off rip. but they only show entrences and exits they do not
   show where you are except for on floor 1"). Read straight off ground.js's distance field, so the tunnels on the map
   are the tunnels you walk; each floor's open ground row by row as runs, the shafts up and down, and on floor 2 the
   inspectors' passages with the streets they run under. The hidden way at Rue d'Enfer is shut while this runs, so it
   is not on the map. Run it again when the ground changes (a few minutes):
     node catacombs/tools/build-floors.mjs
   Then run tools/build-map-images.py to bake the four carried-map PNGs. Keep these runs too: the crown's torn
   map puzzle reads the geometry directly without fetching image pixels, including when opened from a folder. */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url), here = new URL('..', import.meta.url);
const G = require('../rules/ground.js'), map = require('../map/map-data.js'), C = require('../rules/core.js');
const W = C.create(map, { calm: true }), levels = W.levels;
function floor(L, res, box) {
  const l = levels[L], b = box || G.LEVELS[L].box, w = Math.ceil((b[2] - b[0]) / res), h = Math.ceil((b[3] - b[1]) / res), rows = [];
  for (let j = 0; j < h; j++) { const run = []; let open = false, n = 0;
    for (let i = 0; i < w; i++) { const o = l.dist(b[0] + (i + .5) * res, b[1] + (j + .5) * res) > 0; if (o !== open) { run.push(n); n = 0; open = o; } n++; }
    if (open) run.push(n); rows.push(run.join(",")); }
  const r1 = v => Math.round(v * 10) / 10;
  if (L === 0) return { L, box: b, res, w, h, rows: rows.join(";"), ups: [], downs: [], ways: [] };   // its ways up and down are marked by the page from the world itself
  /* Each ring carries its shaft's number, the same on the sheet above and the sheet below (no(), below) */
  const downs = L < 3 ? downsOf(L).map(s => [r1(s.x), r1(s.y), no(L, s)]) : [];
  const ups = L === 1 ? [...levels[0].downs.map(s => [r1(s.x), r1(s.y), no(0, s)]), [r1(W.ramp.at[0]), r1(W.ramp.at[1]), no(0, RAMP)]]
    : G.plan(1, L - 1).shafts.map(s => [r1(s.x), r1(s.y), no(L - 1, s)]);
  const names = G.LEVELS[L].ways && G.LEVELS[L].ways.names, ways = names ? l.Q.features().filter(f => f.kind === "way").map((f, n) => ({ name: names[n], a: [r1(f.x0), r1(f.y0)], b: [r1(f.x1), r1(f.y1)] })) : [];
  return { L, box: b, res, w, h, rows: rows.join(";"), ups, downs, ways };
}
/* Every way down is numbered, so the ring you went down on one sheet has the same number on the sheet below (Ric,
   2026-12-09: "The tunnels need numbered. So it's easier to find the tunnel your at when going to the 2nd floor";
   "number the ways down and when you go to map 2 they are numbered the same. Every shaft all floors", "Inside the
   rings", one run through the quarry, west to east). Floors 1-2 are 1 to 5 since 2026-12-10 (four shafts and the sloping
   descent), 2-3 run on from there, then 3-4. West to east by where the way leaves the upper floor; draw/papers.js
   numbers floor 1's live rings by the same rule (shaftNumbers), and test/page.test.mjs holds the two to each other. */
function downsOf(L) { const l = levels[L]; return G.plan(1, L).shafts.filter(s => !l.known(s.x, s.y) && !(levels[L + 1] && levels[L + 1].known(s.x, s.y))); }
const RAMP = { x: W.ramp.top[0], y: W.ramp.top[1], ramp: true }, key = s => s.ramp ? "ramp" : s.x + "," + s.y;
let counted = 0;
const NO = [[...levels[0].downs, RAMP], downsOf(1), downsOf(2)].map(list => { const m = new Map(); [...list].sort((a, b) => a.x - b.x || a.y - b.y).forEach(s => m.set(key(s), ++counted)); return m; });
function no(pair, s) { const n = NO[pair].get(key(s)); if (!n) throw new Error(`no number for the way at ${s.x}, ${s.y} (floors ${pair + 1}-${pair + 2})`); return n; }

/* Floor 1 goes last, so floors 2 to 4 keep their places (crown.js reads [0] as floor 2). Its box is the survey sheet's
   own, in metres, so it lies exactly where the sheet does: the mark of where you are, the ways in and down, the
   Innocents and your pencil all line up on it (Ric, 2026-12-03: "make it so the first map matches the other maps in
   the game not when spawning"). */
const t0 = Date.now(), sh = map.sheet, sk = map.scale, F = [floor(1, .5), floor(2, .5), floor(3, .25), floor(0, .25, [sh.x / sk, sh.y / sk, (sh.x + sh.w) / sk, (sh.y + sh.h) / sk])];
const out = `/* The maps of floors 2, 3 and 4, and floor 1 last, made by tools/build-floors.mjs from the ground itself. Never edit by hand. */\n(function (r) { const F = ${JSON.stringify(F)}; if (typeof module === "object" && module.exports) module.exports = F; else r.CATACOMBS_FLOORS = F; })(typeof self !== "undefined" ? self : this);\n`;
writeFileSync(new URL('map/floors.js', here), out);
console.log('drawn in', ((Date.now() - t0) / 1000).toFixed(0), 's;', (out.length / 1024).toFixed(0), 'KB');
