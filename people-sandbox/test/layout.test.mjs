// Where houses stand (TODO 23, 2026-11-27): villages laid out as real ones are.
//
// What is held:
//   1. each of the forms appears where its land and its people call for it: street, green, cluster
//      and scattered farms in a farming world, water somewhere in twelve seeds, a grid for a
//      surveying people, a ring of huts for foragers;
//   2. a house fronts what it should: on a street it faces the street's middle line, round a green
//      it faces the green, in a camp it faces the middle;
//   3. a people's first village sets the custom its later villages take where the land allows it;
//   4. no house stands in the sea or a lake, and the same seed lays out the same houses;
//   5. a household's fields lie behind its house more often than in front of it.
//
// node people-sandbox/test/layout.test.mjs
import assert from "node:assert/strict";
import { createRequire } from "node:module";
const People = createRequire(import.meta.url)("../people.js");

const forms = {}, worlds = [];
for (let seed = 1; seed <= 12; seed++) {
  const w = People.create({ seed, people: 400 });
  worlds.push(w);
  for (const v of w.villages) if (v.alive && v.lay) forms[v.lay.form] = (forms[v.lay.form] || 0) + 1;
}
console.log("  twelve farming worlds: " + JSON.stringify(forms));
for (const k of ["street", "green", "cluster", "farms", "water"]) assert.ok(forms[k] > 0, "a farming world has villages laid out as " + k);
assert.ok(!forms.grid && !forms.camp, "and no grid or camp: early farmers neither survey nor forage");
{
  const w = People.create({ seed: 1, people: 400, era: "industrial" });
  assert.ok(w.villages.some(v => v.alive && v.lay && v.lay.form === "grid"), "a surveying people lays its villages out on a grid");
  const g = w.villages.find(v => v.alive && v.lay && v.lay.form === "grid");
  assert.equal(g.lay.ang, 0, "laid to north, as a survey is");
  const c = People.create({ seed: 1, people: 400, era: "foragers" });
  assert.ok(c.villages.filter(v => v.alive).every(v => v.lay && v.lay.form === "camp"), "foragers' camps are rings of huts");
}

/* 2. Houses face what they front (TODO 26: the nearest street or lane, along the village's own network). */
let street = 0, green = 0, camp = 0;
const facing = (h, tx, ty) => { const fx = Math.cos(h.face), fy = Math.sin(h.face); return (tx - h.x) * fx + (ty - h.y) * fy; };
const nearest = (L, x, y) => { let best = [Infinity, 0, 0]; for (const l of L.net) { const p = l.pts; for (let i = 0; i + 3 < p.length; i += 2) { const ax = p[i], ay = p[i + 1], dx = p[i + 2] - ax, dy = p[i + 3] - ay, q = dx * dx + dy * dy, t = q > 0 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / q)) : 0, d = Math.hypot(x - ax - dx * t, y - ay - dy * t); if (d < best[0]) best = [d, ax + dx * t, ay + dy * t]; } } return best; };
for (const w of worlds) for (const h of w.homes) {
  const v = w.villages[h.v], L = v && v.lay; if (!L || h.face == null || !L.net || L.form === "farms") continue;
  const [d] = nearest(L, h.x, h.y);
  assert.ok(d < 30 / 250, "a house stands on the front of its plot, by its street");
  /* A house on a corner may stand nearer the cross street than its own: it faces one within 25 m. */
  const fx = Math.cos(h.face), fy = Math.sin(h.face), ahead = nearest(L, h.x + fx * 12 / 250, h.y + fy * 12 / 250)[0];
  assert.ok(ahead < d + 1e-9 || ahead < 25 / 250, "a house faces its street"); if (L.form === "green") green++; else street++;
}
{
  const c = People.create({ seed: 2, people: 400, era: "foragers" });
  for (const h of c.homes) { const v = c.villages[h.v]; if (h.face == null) continue; assert.ok(facing(h, v.x, v.y) > 0, "a hut faces the middle of its camp"); camp++; }
}
console.log("  facing what they front: " + street + " on streets and lanes, " + green + " round greens, " + camp + " huts");
assert.ok(street > 20 && green > 20 && camp > 20, "enough houses were looked at");

/* 2b. TODO 26 (2026-12-18, Ric: "as realistic as I can get it … based on the people and land"): nothing stands on
   anything else, nothing on a street, nothing in water; each way out of a village is a walk over the land; the
   better off live nearer the middle; a married child near the parents. */
{
  const rect = (x, y, a, hl, hw) => ({ x, y, a, hl, hw });
  const overlap = (A, B) => { for (const R of [A, B]) for (let k = 0; k < 2; k++) { const nx = k ? -Math.sin(R.a) : Math.cos(R.a), ny = k ? Math.cos(R.a) : Math.sin(R.a), ext = Q => Math.abs(Math.cos(Q.a) * nx + Math.sin(Q.a) * ny) * Q.hl + Math.abs(-Math.sin(Q.a) * nx + Math.cos(Q.a) * ny) * Q.hw; if (Math.abs((B.x - A.x) * nx + (B.y - A.y) * ny) >= ext(A) + ext(B)) return false; } return true; };
  let pairs = 0, onWater = 0, seen = 0, unsited = 0;
  const worldsB = worlds.slice(0, 6);
  for (const w of worldsB) {
    w.step(24 * 20);
    unsited += w.unsited;
    const things = w.homes.map(h => [h.v, rect(h.x, h.y, h.ang, h.len / 2, h.wid / 2)]).concat(w.buildings().filter(b => b.kind !== "dock" && b.kind !== "fort").map(b => [b.v, rect(b.x, b.y, b.ang, b.len / 2, b.wid / 2)]));
    for (let i = 0; i < things.length; i++) for (let j = i + 1; j < things.length; j++) { const [va, A] = things[i], [vb, B] = things[j]; if (va !== vb || Math.hypot(A.x - B.x, A.y - B.y) > 0.25) continue; seen++; if (overlap(A, B)) pairs++; }
    for (const [, A] of things) { const g = w.ground[Math.floor(A.y) * w.cols + Math.floor(A.x)]; if (g <= 1) onWater++; }
  }
  console.log("  six worlds, twenty days: " + seen + " near pairs of houses and buildings, " + pairs + " overlapping; " + onWater + " in water; " + unsited + " houses no street had room for");
  assert.equal(pairs, 0, "no house or building stands on another");
  assert.equal(onWater, 0, "none stands in water");
  /* The ways out are walks round water: no way's point is in the sea or a lake. */
  for (const w of worldsB) for (const v of w.villages) if (v.alive && v.lay && v.lay.net) for (const l of v.lay.net) for (let i = 0; i < l.pts.length; i += 2) {
    const g = w.ground[Math.floor(l.pts[i + 1]) * w.cols + Math.floor(l.pts[i])]; assert.ok(g > 1 || i === l.pts.length - 2 || i === 0, "a way keeps out of the sea and the lakes");
  }
  /* The better off nearer the middle: the founders' biggest third against their smallest third, in villages along streets. */
  let rich = 0, poor = 0, nr = 0, np = 0;
  for (const w of worlds) for (const v of w.villages) {
    if (!v.lay || v.lay.form === "farms" || v.lay.form === "camp" || v.lay.form === "grid") continue;
    const hs = w.homes.filter(h => h.v === v.id && h.id < 400).sort((a, b) => b.len * b.wid - a.len * a.wid); if (hs.length < 9) continue;
    const k = Math.floor(hs.length / 3), d = h => Math.hypot(h.x - v.x, h.y - v.y);
    for (const h of hs.slice(0, k)) { rich += d(h); nr++; } for (const h of hs.slice(-k)) { poor += d(h); np++; }
  }
  console.log("  the richest third of founders' houses " + (rich / nr * 250).toFixed(0) + " m from the middle on average, the poorest third " + (poor / np * 250).toFixed(0) + " m");
  assert.ok(rich / nr < poor / np, "the better off live nearer the middle");
}

/* 3. Custom leans: a people's villages take its first village's form where the land allows it. */
{
  let same = 0, all = 0;
  for (const w of worlds) for (const f of w.factions) {
    if (!f.lay) continue;
    for (const v of w.villages) if (v.alive && v.f === f.id && v.lay && v.lay.form !== "farms") { all++; if (v.lay.form === f.lay) same++; }
  }
  console.log("  villages on land that allows a choice, in their people's custom: " + same + " of " + all);
  assert.ok(same / all > 0.6, "a people's custom leans its villages its way");
}

/* 4. No house in water, and the same seed lays out the same houses. */
for (const w of worlds) for (const h of w.homes) {
  const g = w.ground[Math.floor(h.y) * w.cols + Math.floor(h.x)];
  assert.ok(g > 1, "no house stands in the sea or a lake");   // a river square is 250 m across; a house may stand beside a stream that can be waded, as under the spiral
}
{
  const a = People.create({ seed: 5, people: 400 }), b = People.create({ seed: 5, people: 400 });
  assert.deepEqual(a.homes.map(h => [h.x, h.y, h.ang]), b.homes.map(h => [h.x, h.y, h.ang]), "the same seed, the same houses");
}

/* 5. Fields behind the house. */
{
  let behind = 0, ahead = 0;
  for (const w of worlds.slice(0, 6)) {
    w.step(24 * 3);
    for (const h of w.homes) {
      if (h.face == null || !h.fields) continue;
      const fx = Math.cos(h.face), fy = Math.sin(h.face);
      for (const i of h.fields) { const d = (i % w.cols + 0.5 - h.x) * fx + (((i / w.cols) | 0) + 0.5 - h.y) * fy; if (d < 0) behind++; else ahead++; }
    }
  }
  console.log("  a household's fields: " + behind + " behind the house, " + ahead + " in front");
  assert.ok(behind > ahead, "fields lie behind the house more than in front");
}
/* 6. The page draws a field's furrows the way the engine's rows run: the same hash, copied (2026-11-27). */
{
  const { readFileSync } = await import("node:fs");
  const body = (src, name) => { const k = src.indexOf("const " + name + " = (a, b, c) => {"); if (k < 0) return null; const a = src.indexOf("{", k), b = src.indexOf("};", a); return src.slice(a, b); };
  const engine = body(readFileSync(new URL("../people.js", import.meta.url), "utf8"), "h01"), page = body(readFileSync(new URL("../index.html", import.meta.url), "utf8"), "rowHash");
  assert.ok(engine && page && engine === page, "the page's furrows and the engine's rows use the same hash");
}
/* 7. What villages leave on the ground reaches the page (2026-11-27): a layout's streets and green, the squares
   a ditch waters, a sacred grove (and a tap on it opens it), and worn soil once a day. */
{
  const Host = (await import("node:module")).createRequire(import.meta.url)("../people-host.js");
  const got = [];
  const host = Host.create(People, m => got.push(m));
  const ask = m => { got.length = 0; host.receive(m); return got[got.length - 1]; };
  ask({ t: "start", values: { seed: 3, weather: 1, rivers: 0.9, map: 30 } });
  const w = host.world;
  let dv = null; for (const o of w.villages) { if (!o.alive) continue; w.ditchDug(o.id); if (o.ditch && o.ditch.tiles.length > 4) { dv = o; break; } }
  w.step(24 * 3);
  const f = ask({ t: "frame", cam: { x: w.cols / 2, y: w.rows / 2, s: 4, w: w.cols * 4, h: w.rows * 4 }, view: "faction", fresh: true, land: { force: true, at: -1 } });
  assert.ok(f.vs.some(v => v.lay && (v.lay.lines.length || v.lay.green)), "a village's streets or green are sent");
  for (const v of f.vs) if (v.lay) for (const l of v.lay.lines) assert.ok(l.length >= 4 && l.length % 2 === 0 && l.every(Number.isFinite), "each street is a line of points");
  assert.ok(dv && f.vs[dv.id].watered && f.vs[dv.id].watered.length === dv.ditch.tiles.length, "the squares a ditch waters are sent");
  assert.ok(f.worn && f.worn.length === w.worn.length * 2, "worn soil is sent with the land");
  const g = f.vs.find(v => v.sacred >= 0);
  if (g) {
    const i = g.sacred, t = ask({ t: "at", seq: 1, x: i % w.cols + 0.5, y: Math.floor(i / w.cols) + 0.5, r: 0.05 });
    assert.deepEqual(t.thing, { sacred: g.id }, "a tap on a sacred grove is the grove");
  } else console.log("  (no sacred grove chosen yet in this world: its tap not looked at)");
  console.log("  sent: " + f.vs.filter(v => v.lay).length + " layouts, " + (dv ? dv.ditch.tiles.length : 0) + " watered squares, " + f.vs.filter(v => v.sacred >= 0).length + " groves, " + w.worn.length + " worn squares");
}
console.log("layout: ok");
