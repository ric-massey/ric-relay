// node untitled/tools/plane-test.mjs — model scale, a real opening, flight, and the actual person leaving it.
import assert from "node:assert/strict";
import { createRequire } from "node:module";
import { readFileSync } from "node:fs";
import { gunzipSync } from "node:zlib";
import vm from "node:vm";
const require = createRequire(import.meta.url), Plane = require("../plane.js"), Person = require("../person.js"), Body = require("../body.js"), Rag = require("../ragdoll.js");
const g = Plane.geometry(), bounds = [[Infinity, -Infinity], [Infinity, -Infinity], [Infinity, -Infinity]];
let count = 0;
for (const [name, data] of Object.entries(g)) {
  assert.equal(data.length % 36, 0, name + ": whole triangles");
  for (let i = 0; i < data.length; i += 12) {
    for (let k = 0; k < 12; k++) assert(Number.isFinite(data[i + k]), name + ": finite mesh data");
    const n = Math.hypot(...data.subarray(i + 3, i + 6)); assert(n > .98 && n < 1.02, name + ": unit normals");
    for (let k = 0; k < 3; k++) { bounds[k][0] = Math.min(bounds[k][0], data[i + k]); bounds[k][1] = Math.max(bounds[k][1], data[i + k]); }
    // The middle of the doorway contains neither the shell nor fake glass. Furniture/step are below it; handrail above.
    assert(!(data[i] < -.87 && data[i] > -1.01 && data[i + 1] > .45 && data[i + 1] < 1.20 && data[i + 2] > .55 && data[i + 2] < 1.95), "the jump doorway is open");
  }
  count += data.length / 36;
}
assert(Math.abs(bounds[0][1] - bounds[0][0] - 19.88) < .10, "full-size wingspan");
assert(Math.abs(bounds[2][1] - bounds[2][0] - 15.77) < .01, "full-size fuselage");
assert(count < 100000, "aircraft stays below 100,000 triangles");
console.log(`ok   aircraft: ${count} triangles, 15.77 m long, full wings, an open door and finite normals`);

const plane = Plane.flight([25000, 24000], 2200);
for (let i = 0; i < 40; i++) {
  const before = [...plane.p], v = plane.velocity(); plane.step(.001);
  assert(Math.hypot(...plane.p.map((x, k) => (x - before[k]) / .001 - v[k])) < .001, "forward velocity agrees with its actual flight path");
  assert(Math.abs(Math.hypot(...v) - 45) < 1e-8, "constant airspeed");
  const forward = plane.vector([0, 0, -45]), current = plane.velocity(); assert(Math.hypot(...forward.map((x, k) => x - current[k])) < 1e-8, "nose points along its velocity");
  plane.step(150);
  assert(plane.p[0] > 0 && plane.p[0] < 25000 && plane.p[2] > 0 && plane.p[2] < 24000, "circuit remains on the map");
}
assert(Math.abs(Math.tan(Math.abs(plane.roll)) * 9.81 - plane.speed ** 2 / plane.radius) < 1e-9, "bank matches the turn");
console.log("ok   continuous circuit: nose, speed, displacement and bank agree");

const buf = gunzipSync(readFileSync(new URL("../person/moves.bin", import.meta.url))), moves = Person.unpack(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength));
const body = Body.make({ depth: (x, y) => -y, top: () => 0 }, Rag, Person, moves);
const nodes = new Map(), element = () => ({ hidden: false, textContent: "", style: {}, children: [], setAttribute() {}, append(...a) { this.children.push(...a); }, focus() {} });
for (const id of ["step", "walk", "say", "view", "chart"]) nodes.set(id, element()); nodes.get("chart").hidden = true;
const land = { gl: {}, show(b) { this.person = b; }, draw() { this.drawn = true; } }, game = { body, land, map: { size: [25000, 24000], high: 2200 }, cam: { p: [0, 0, 0], yaw: 0, pitch: 0, v: [0, 0, 0] } };
const listeners = [], document = { getElementById: (id) => nodes.get(id), createElement: element, body: element(), head: element() }, win = { UNTITLED: game, innerWidth: 1400, innerHeight: 900 };
vm.runInNewContext(readFileSync(new URL("../plane-page.js", import.meta.url), "utf8"), { window: win, JumpPlane: { ...Plane, renderer: () => ({ draw() {} }) }, document, performance: { now: () => 0 }, requestAnimationFrame: (f) => f(), addEventListener: (...a) => listeners.push(a), setTimeout: () => 0, clearTimeout() {} });
game.plane.board(); assert(game.plane.aboard && body.on && !body.dead);
for (let i = 0; i < 120; i++) body.step(1 / 60);
assert.equal(body.doing, "stand", "held aboard rather than falling through the cabin");
assert(body.p[1] > 4900, "aboard the plane at altitude");
land.show(body); assert.equal(land.person, null, "first-person rider doesn't clip through the low cabin roof");
const wide = body.eye(1 / 60).p; win.innerWidth = 375; win.innerHeight = 812; const portrait = body.eye(1 / 60).p;
assert(Math.hypot(...portrait.map((v, i) => v - body.p[i])) > Math.hypot(...wide.map((v, i) => v - body.p[i])) * 1.8, "portrait camera fits the wings"); win.innerWidth = 1400; win.innerHeight = 900;
game.plane.changeView(); assert(game.plane.cabin); let eye = body.eye(1 / 60, game.cam.yaw, game.cam.pitch); assert(Math.hypot(...eye.p.map((v, i) => v - game.plane.plane.p[i])) < 3, "cabin camera really is inside");
const v0 = game.plane.plane.velocity(); game.plane.jump(); assert(!body.grounded && !game.plane.aboard && body.on); assert(Math.hypot(...body.v.map((v, i) => v - v0[i])) < 3, "inherits aircraft velocity");
for (let i = 0; i < 120; i++) body.step(1 / 60, [0, 0], false, body.yaw);
assert.equal(body.doing, "sky", "actual body enters its existing freefall system"); assert(body.v[1] < -12 && body.p[1] > 4800 && Number.isFinite(body.eye(1 / 60, body.yaw, -.1).p[1]));
assert(Object.values(body.bones).every((b) => [...b.q, ...b.x].every(Number.isFinite)), "jumper's bones remain finite");
game.plane.board(); body.on = false; land.draw(1); assert(!game.plane.aboard, "F can leave for the flying editor");
game.plane.board(); body.settle(20, 20); assert(!game.plane.aboard && body.grounded && body.p[1] < .1, "map selection restores normal ground placement");
const keydown = listeners.find(([name]) => name === "keydown")[1]; let stopped = 0;
const key = (code, repeat = false) => keydown({ code, repeat, target: { matches: () => false }, preventDefault() {}, stopImmediatePropagation() { stopped++; } });
key("KeyP"); assert(game.plane.aboard, "P boards"); key("Space", true); assert(game.plane.aboard, "a repeated jump key doesn't cause an accidental exit"); key("KeyV"); assert(game.plane.cabin, "V shows the cabin"); key("Space"); assert(!game.plane.aboard && body.doing === "air" && stopped === 3, "Space exits and is consumed before the walking jump handler");
console.log("ok   real person: boards, rides, views the cabin, exits into freefall, boards again, and returns to editor/map");
