/* The page round floors-again-glsl.js: each of the six spots drawn twice, as it was and as it is in the game. */
"use strict";
const SIX = [
  ["The workings, floor 4", "Bones lie in heaps and against the walls, where somebody put them. The floor between is plain, with a path trodden through it.", 3, 458, 328, 0.9],
  ["Puddles", "Some are clear and shallow, some are mud holes with boot prints in them. The brown rim is no longer the same on every one.", 0, 140, 180, 1.9],
  ["Canyons, floor 2", "The rock breaks in blocks and steps down from the walls. Cobbles, gravel and sand lie in the channel at the bottom.", 1, 217.5, -60.6, -0.4],
  ["Bunkers, floor 3", "Cracks start at the corners of each slab. Rust runs from bolts, drains and the walls.", 2, 357.7, 329.9, 0],
  ["The big room, floor 4", "The perfect rings are gone. A path is worn round the pit, a little different each time round.", 3, 292.6, 183.6, 0.5],
  ["The quarry's paving, floor 1", "Big stones and small ones. They break up at the edges, and some are missing.", 0, 45, 160.5, 2.4]
];
const MM = CatacombsPerson.metre, W = 440, H = 300, $ = id => document.getElementById(id);
const world = Catacombs.create(CATACOMBS_MAP, { above: true, game: 777 }), p = world.me;
world.goDown(p, world.entrances[0].id);
Object.assign(p, { climb: 0, climbDown: false, speed: 0, body: 0 });
world.levels[1].gate("enfer", true);
world.levels[2].gate("crypt", true);

Object.defineProperty(self, "innerWidth", { get: () => W * 2, configurable: true });
Object.defineProperty(self, "innerHeight", { get: () => H * 2, configurable: true });

/* The old rings went by the whole room; the game now hands the shader the pit and the path round it (`nearPlaces`). For the
   old side, its question about a room finds no pit, and the half it takes of a room's size gives the whole. */
const l3 = world.levels[3], asked = new Set();
const Q3 = Object.create(l3.Q, { features: { value: (...a) => l3.Q.features(...a).map(f => {
  if (f.kind !== "room" && f.kind !== "chapel") return f;
  asked.add(f.r * 2);
  return { kind: f.kind, x: f.x, y: f.y, r: f.r * 2 };
}) } });
const levels = world.levels.slice();
levels[3] = Object.create(l3, { Q: { value: Q3 }, around: { value: (x, y, r) => l3.around(x, y, r).filter(q => q.what !== "hole" || !asked.has(r)) } });

function view(redrawn, lit) {
  const off = document.createElement("div"), c = document.createElement("canvas"), o = document.createElement("canvas");
  off.append(c, o);
  const gl = c.getContext("webgl", { antialias: false, alpha: false });
  if (!gl) return null;
  const was = gl.shaderSource.bind(gl);
  gl.shaderSource = (s, t) => {
    if (t.includes("uniform sampler2D field")) { if (!redrawn) t = before(t); if (lit) t = litUp(t); }
    was(s, t);
  };
  const own = Object.create(world, { mobs: { value: null }, levels: { value: redrawn ? world.levels : levels } });
  const v = CatacombsView2D(c, o, own, () => ({ gain: 1, across: (W + 20) * MM, steady: true, cups: "off" }));
  return v && { v, c };
}
let lit = true;
const views = {};
function draw(s) {
  Object.assign(p, { level: s.level, x: s.x, y: s.y, up: lit ? 0 : 1, look: s.look, body: s.look });
  for (const [n, out] of s.out.entries()) {
    const key = n + "" + lit, q = views[key] || (views[key] = view(n, lit));
    if (!q) { $("what").textContent = "This needs WebGL, which this browser has turned off."; return; }
    q.v.deep();
    q.v.light(true);
    q.v.snap();
    q.v.draw(7, 0);
    if (q.v.light() !== "whole") s.stale = true; // floor 1's light stands in until the whole one is built
    out.getContext("2d").drawImage(q.c, Math.round((W - q.c.width) / 2), Math.round((H - q.c.height) / 2));
  }
}
const spots = SIX.map(([name, what, level, x, y, look]) => {
  const e = document.createElement("section"), h = document.createElement("h2"), t = document.createElement("p"), two = document.createElement("div");
  h.textContent = name;
  t.textContent = what;
  two.className = "two";
  const s = { level, x, y, look, out: [], stale: true, e };
  for (const n of ["Before", "In the game now"]) {
    const f = document.createElement("figure"), k = document.createElement("figcaption"), c = document.createElement("canvas");
    c.width = W;
    c.height = H;
    c.tabIndex = 0;
    c.setAttribute("aria-label", `${name}, ${n.toLowerCase()}. Arrow keys move it.`);
    k.textContent = n;
    f.append(k, c);
    two.append(f);
    s.out.push(c);
    let at = null;
    c.onpointerdown = e => { at = [e.clientX, e.clientY]; c.setPointerCapture(e.pointerId); };
    c.onpointermove = e => {
      const b = c.getBoundingClientRect();
      if (!lit) { s.look = Math.atan2(e.clientY - b.top - b.height / 2, e.clientX - b.left - b.width / 2); s.stale = true; }
      if (!at) return;
      const z = (W / b.width) * MM;
      s.x -= (e.clientX - at[0]) * z;
      s.y -= (e.clientY - at[1]) * z;
      at = [e.clientX, e.clientY];
      s.stale = true;
    };
    c.onpointerup = c.onpointercancel = () => (at = null);
    c.onkeydown = e => {
      const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) return;
      e.preventDefault();
      s.x += d[0];
      s.y += d[1];
      s.stale = true;
    };
  }
  e.append(h, t, two);
  $("all").append(e);
  return s;
});
function light(on) {
  lit = on;
  $("lit").setAttribute("aria-pressed", on);
  $("torch").setAttribute("aria-pressed", !on);
  $("what").textContent = on ? "Drag a picture to look around. Both sides move together." : "Move the pointer over a picture to aim the flashlight. Drag to walk.";
  spots.forEach(s => (s.stale = true));
}
$("lit").onclick = () => light(true);
$("torch").onclick = () => light(false);
/* one at a time, the ones on the screen first, so the page stays quick while floor 2 is dug */
function work() {
  const seen = s => { const r = s.e.getBoundingClientRect(); return r.bottom > 0 && r.top < document.documentElement.clientHeight; };
  const s = spots.find(s => s.stale && seen(s)) || spots.find(s => s.stale);
  if (s) { s.stale = false; draw(s); }
  setTimeout(work, 16);
}
work();
