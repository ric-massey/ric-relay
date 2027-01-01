/* The names on the map from above: node untitled/tools/places-test.mjs
   Is every place on the map, is each tower or cliff really a high thing in the ground there, and does a click on a tag start him at it? */
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import vm from "node:vm";
const at = (f) => new URL("../" + f, import.meta.url), json = (f) => JSON.parse(readFileSync(at(f), "utf8"));
let bad = 0; const ok = (yes, what) => { if (!yes) { bad++; console.error("FAIL " + what); } };
const info = json("maps/moab/map.json"), places = json("maps/moab/places.json"), { width: W, height: H, spacing: S } = info, raw = gunzipSync(readFileSync(at("maps/moab/heights.bin"))), n = W * H, land = new Float32Array(n), above = new Int32Array(W);
for (let r = 0, i = 0; r < H; r++) { let run = 0; for (let c = 0; c < W; c++, i++) { const u = raw[i] | (raw[n + i] << 8); run += (u >>> 1) ^ -(u & 1); above[c] += run; land[i] = info.base + above[c] * info.step; } }
const height = (x, z) => land[Math.min(H - 1, Math.max(0, Math.round(z / S))) * W + Math.min(W - 1, Math.max(0, Math.round(x / S)))], KINDS = ["base", "climb", "highline", "hike"];

ok(places.length > 20, "there are places"); ok(new Set(places.map((p) => p.name)).size === places.length, "no name twice");
for (const p of places) {
  ok(p.x > 60 && p.z > 60 && p.x < W * S - 60 && p.z < H * S - 60, p.name + " is on the map");      // editor.js starts nobody nearer the edge than 60 m
  ok(p.for.length && p.for.every((k) => KINDS.includes(k)), p.name + " says what it is for");
  ok(Object.keys(p).every((k) => ["name", "for", "x", "z"].includes(k)), p.name + " holds nothing but its name, uses and place on the game's map");
}
/** How far the ground falls away within so many metres. */
const drop = (p, far) => { let low = Infinity; for (let z = -far; z <= far; z += S) for (let x = -far; x <= far; x += S) low = Math.min(low, height(p.x + x, p.z + z)); return height(p.x, p.z) - low; };
for (const name of ["The Sweet Spot", "Mary's Gash", "Castleton Tower", "Ancient Art", "The Titan", "The Rectory", "The Priest", "Moses", "Zeus", "Three Gossips", "Tower of Babel"]) { const p = places.find((q) => q.name === name); ok(p && drop(p, 100) > 90, `${name} stands ${p && Math.round(drop(p, 100))} m over what is round it`); }

// chart.js itself, with a page that is only as real as it needs
const heard = {}, words = [], pen = new Proxy({}, { get: (o, k) => k in o ? o[k] : k === "measureText" ? (t) => ({ width: t.length * 7 }) : k === "getImageData" ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === "fillText" ? (t) => words.push(t) : () => {}, set: (o, k, v) => { o[k] = v; return true; } });
const canvas = () => ({ style: {}, getContext: () => pen, addEventListener: (k, f) => { heard[k] = f; }, focus() {}, setPointerCapture() {} }), picked = [], page = { innerWidth: 1000, innerHeight: 800, devicePixelRatio: 1, VERSION: "", console, setTimeout: () => 0, clearTimeout() {}, addEventListener() {}, matchMedia: () => ({ matches: false }), document: { createElement: canvas }, ImageData: class { constructor(w, h) { this.data = new Uint8ClampedArray(w * h * 4); } }, bring: async () => ({ json: async () => places }) };
const box = { hidden: true, querySelector: canvas }, map = { size: [W * S, H * S], marks: { width: 8, height: 8 }, info, low: 1150, high: 2100, height };
const chart = vm.runInNewContext(readFileSync(at("chart.js"), "utf8") + ";Chart", page)(map, box, (x, z) => picked.push([x, z]), () => [9000, 9000, 0]);
await new Promise((r) => setImmediate(r)); chart.show();
const scale = Math.max(W * S / 1000, H * S / 800) * 1.04, on = (x, z) => ({ clientX: 500 + (x - W * S / 2) / scale, clientY: 400 + (z - H * S / 2) / scale, pointerType: "mouse", button: 0, pointerId: 1 }), click = (e) => { heard.pointerdown(e); heard.pointerup(e); return picked.pop(); };
for (const name of ["Castleton Tower", "Fruit Bowl", "Supercrack Buttress", "Delicate Arch"]) { const p = places.find((q) => q.name === name), e = on(p.x, p.z), got = click({ ...e, clientX: e.clientX + 3, clientY: e.clientY + 2 }); ok(got && got[0] === p.x && got[1] === p.z, "a click just off " + name + " starts him at it"); ok(words.includes(name), name + " has its name on the map"); }
const bare = click(on(9000, 6300)); ok(bare && Math.hypot(bare[0] - 9000, bare[1] - 6300) < 1, "a click on bare ground still starts him there");
console.log(bad ? bad + " failed" : `ok: ${places.length} places`); process.exit(bad ? 1 : 0);
