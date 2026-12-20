/* Every floor of the Catacombs lit the same all over, with nobody in it, for floors-lit.html: a sheet of every kind of
   ground, and each whole floor as a map drawn a tile at a time by the game's own renderer. */
"use strict";
/* Only the light is changed in the game's shader. Each cut stops with an error if that code has moved. */
function litUp(src) {
  const cut = (from, to, put) => {
    const i = src.indexOf(from), j = src.indexOf(to, i);
    if (i < 0 || j < 0) throw new Error("floors-lit.js: view2d.js's light is not where it was: " + from);
    src = src.slice(0, i) + put + src.slice(j);
  };
  // no eye to see from, no beam, no shadows: as if seen from 2 m, straight ahead, under an even light
  cut("  vec2 v=p-me; float L0=", "  float grain=", "  float L0=2., off=0., b=.8, t1=.56, pool=0., ob=0., l2=0., lit=.56; vec3 lc=vec3(0.);\n");
  cut("dot(g,(me-p)/max(L0,.01));\n  }", "\n  }", ".6;");
  return src;
}

const $ = id => document.getElementById(id), G = CatacombsGround, MM = CatacombsPerson.metre;
const T = Math.round(16 / MM), TM = T * MM; // a tile: about 16 m, a whole number of the game's pixels
const world = Catacombs.create(CATACOMBS_MAP, { above: true, game: 777 }), p = world.me;
world.goDown(p, world.entrances[0].id);
Object.assign(p, { climb: 0, climbDown: false, up: 0, speed: 0, look: 0, body: 0 });
world.levels[1].gate("enfer", true); // the two shut places, open here so they can be seen
world.levels[2].gate("crypt", true);

/* the renderer draws a square a little bigger than a tile, off the page */
const SIDE = 800;
Object.defineProperty(self, "innerWidth", { get: () => SIDE, configurable: true });
Object.defineProperty(self, "innerHeight", { get: () => SIDE, configurable: true });
const off = document.createElement("div"), glc = document.createElement("canvas"), over = document.createElement("canvas");
off.append(glc, over);
const gl = glc.getContext("webgl", { antialias: false, alpha: false });
if (gl) {
  const was = gl.shaderSource.bind(gl);
  gl.shaderSource = (s, t) => was(s, t.includes("uniform sampler2D field") ? litUp(t) : t);
}
const view = gl && CatacombsView2D(glc, over, Object.create(world, { mobs: { value: null } }), () => ({ gain: 1, across: TM, steady: true, cups: "off" }));
if (!view) $("what").textContent = "This needs WebGL, which this browser has turned off.";

/* the ground from (gx, gy), in the game's pixels, onto a canvas of w by h */
function ground(level, gx, gy, w, h) {
  Object.assign(p, { level, x: (gx + w / 2) * MM, y: (gy + h / 2) * MM });
  view.snap();
  view.draw(7, 0);
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const x0 = Math.floor(p.x / MM - glc.width / 2), y0 = Math.floor(p.y / MM - glc.height / 2);
  c.getContext("2d").drawImage(glc, x0 - gx, y0 - gy);
  return c;
}
function shrunk(c, n) {
  while (c.width > n) {
    const d = document.createElement("canvas");
    d.width = d.height = Math.max(n, c.width >> 1);
    const x = d.getContext("2d");
    x.imageSmoothingQuality = "high";
    x.drawImage(c, 0, 0, d.width, d.height);
    c = d;
  }
  return c;
}

/* ---- the floors ---- each one small (OV pixels to a tile) and whole, with nearer tiles kept while they are wanted. The small
   one is cut in blocks of BL tiles, so drawing one tile doesn't send the whole floor to the graphics card again. */
const OV = 64, BL = 8, KEEP = { 0: 90, 1: 420 }; // how many tiles are kept at full size and at half
const floors = [0, 1, 2, 3].map(level => {
  const f = CATACOMBS_FLOORS.find(f => f.L === level), i0 = Math.floor(f.box[0] / TM) - 1, j0 = Math.floor(f.box[1] / TM) - 1,
    nx = Math.ceil(f.box[2] / TM) + 1 - i0, ny = Math.ceil(f.box[3] / TM) + 1 - j0; const blocks = [],
    want = new Set(), k = OV / TM;
  for (let b = 0; b < ny; b += BL)
    for (let a = 0; a < nx; a += BL) {
      const c = document.createElement("canvas"), x = c.getContext("2d");
      c.width = c.height = BL * OV;
      x.fillStyle = "#3a3126";
      x.setTransform(1, 0, 0, 1, -a * OV, -b * OV);
      blocks.push({ a, b, c, x });
    }
  const wide = Math.ceil(nx / BL), block = (i, j) => blocks[Math.floor((j - j0) / BL) * wide + Math.floor((i - i0) / BL)];
  // the tunnels in one flat tone, off the pack's map, until the ground itself is drawn over them
  f.rows.split(";").forEach((row, r) => {
    let at = 0;
    row.split(",").forEach((n, i) => {
      n = +n;
      if (i % 2 && n) {
        const X = f.box[0] + at * f.res, Y = f.box[1] + r * f.res;
        const tj = Math.floor(Y / TM);
        for (let ti = Math.floor((X - 0.7) / TM); ti <= Math.floor((X + n * f.res + 0.7) / TM); ti++) want.add(ti + "," + tj);
        for (let a = Math.floor(X / TM); a <= Math.floor((X + n * f.res) / TM) + BL; a += BL) {
          const o = block(Math.min(a, i0 + nx - 1), tj);
          o.x.fillRect((X - i0 * TM) * k, (Y - j0 * TM) * k, n * f.res * k, f.res * k + 0.3);
        }
      }
      at += n;
    });
  });
  for (const key of [...want]) { // the walls drawn just over a tile's edge
    const [a, b] = key.split(",").map(Number);
    want.add(a + "," + (b + 1)).add(a + "," + (b - 1));
  }
  return { level, i0, j0, nx, ny, blocks, block, want, drawn: new Set(), all: want.size, near: [new Map(), new Map()], at: null };
});
function tile(F, key, keep) {
  const [i, j] = key.split(",").map(Number), c = ground(F.level, i * T, j * T, T, T), half = shrunk(c, T >> 1);
  if (keep) [c, half].forEach((c, m) => {
    F.near[m].set(key, c);
    if (F.near[m].size > KEEP[m]) F.near[m].delete(F.near[m].keys().next().value);
  });
  if (!F.drawn.has(key)) {
    F.drawn.add(key);
    const X = (i - F.i0) * OV, Y = (j - F.j0) * OV;
    const x = F.block(i, j).x;
    x.clearRect(X, Y, OV, OV);
    x.drawImage(shrunk(half, OV), X, Y);
  }
}

/* ---- digging ---- Floor 2 takes about 50 ms for each 12 m of ground, so the ground is dug off the page's own thread, as
   rules/digger.js does it but by as many workers as the machine has room for. A tile is drawn once its ground is there. */
const diggers = [], asked = new Map();
try {
  const text = `"use strict";const M=(${CatacombsMath.source})();const Gr=(${G.source})(M);let L=null;
onmessage=e=>{const d=e.data;if(d.map){L=Gr.create(d.map,1859,d.R);L[1].gate("enfer",true);L[2].gate("crypt",true);return;}
const p=L[d.L].make(d.ci,d.cj);postMessage({...d,p},[p.f.buffer,p.kind.buffer,p.neck.buffer]);};`;
  const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
  for (let n = Math.max(1, Math.min(6, (navigator.hardwareConcurrency || 4) - 2)); n > 0; n--) {
    const w = new Worker(url), o = { w, busy: 0 };
    w.onmessage = e => {
      const d = e.data, l = world.levels[d.L];
      o.busy--;
      asked.delete(d.L + ":" + d.ci + ":" + d.cj);
      l.put(d.ci, d.cj, d.p, l.version);
    };
    w.onerror = () => { diggers.length = 0; asked.clear(); }; // without them the page digs as it draws
    w.postMessage({ map: CATACOMBS_MAP, R: JSON.parse(JSON.stringify(world.RULES)) });
    diggers.push(o);
  }
} catch (e) { diggers.length = 0; }
/* Is the ground a spot's picture needs all there (28 m across, what view2d.js puts on the card)? If not, ask for it. */
function dug(level, x, y) {
  if (!diggers.length) return true;
  const l = world.levels[level], P = G.C * l.cell, r = 112 * l.cell;
  let all = true;
  for (let cj = Math.floor((y - r) / P); cj <= Math.floor((y + r) / P); cj++)
    for (let ci = Math.floor((x - r) / P); ci <= Math.floor((x + r) / P); ci++) {
      if (!l.want((ci + 0.5) * P, (cj + 0.5) * P, 0).length) continue;
      all = false;
      const k = level + ":" + ci + ":" + cj, o = diggers.reduce((a, b) => (b.busy < a.busy ? b : a));
      if (asked.has(k) || o.busy > 2) continue;
      asked.set(k, 1);
      o.busy++;
      o.w.postMessage({ L: level, ci, cj });
    }
  return all;
}

/* ---- the map ---- */
const map = $("map"), mx = map.getContext("2d");
let F = null, cam = null, dirty = true;
const least = () => Math.min(map.width / (F.nx * TM), map.height / (F.ny * TM)), most = 2.5 / MM;
function look(level, x, y, z) {
  F = floors[level];
  size();
  if (x == null) cam = { x: (F.i0 + F.nx / 2) * TM, y: (F.j0 + F.ny / 2) * TM, z: least() };
  else cam = { x, y, z };
  dirty = true;
}
function size() {
  const r = map.getBoundingClientRect(), d = devicePixelRatio || 1;
  if (map.width !== Math.round(r.width * d) || map.height !== Math.round(r.height * d)) {
    map.width = Math.round(r.width * d);
    map.height = Math.round(r.height * d);
  }
  dirty = true;
}
function zoom(by, px, py) {
  const z = Math.max(least() * 0.8, Math.min(most, cam.z * by)), ax = px - map.width / 2, ay = py - map.height / 2;
  cam.x += ax / cam.z - ax / z;
  cam.y += ay / cam.z - ay / z;
  cam.z = z;
  dirty = true;
}
/* which kept size is wanted at this zoom: 0 full, 1 half, 2 the whole small one */
const size4 = () => (cam.z > 0.55 / MM ? 0 : cam.z > (OV / TM) * 1.3 ? 1 : 2);
function inView() {
  const w = map.width / 2 / cam.z, h = map.height / 2 / cam.z, o = [];
  for (let j = Math.floor((cam.y - h) / TM); j <= Math.floor((cam.y + h) / TM); j++)
    for (let i = Math.floor((cam.x - w) / TM); i <= Math.floor((cam.x + w) / TM); i++) if (F.want.has(i + "," + j)) o.push([i, j]);
  return o;
}
function paint() {
  const X = x => Math.round((x - cam.x) * cam.z + map.width / 2), Y = y => Math.round((y - cam.y) * cam.z + map.height / 2);
  mx.fillStyle = "#000";
  mx.fillRect(0, 0, map.width, map.height);
  mx.imageSmoothingEnabled = true;
  for (const { a, b, c } of F.blocks) {
    const x0 = X((F.i0 + a) * TM), y0 = Y((F.j0 + b) * TM), x1 = X((F.i0 + a + BL) * TM), y1 = Y((F.j0 + b + BL) * TM);
    if (x1 > 0 && y1 > 0 && x0 < map.width && y0 < map.height) mx.drawImage(c, x0, y0, x1 - x0, y1 - y0);
  }
  const m = size4();
  if (m > 1) return;
  mx.imageSmoothingEnabled = cam.z < 1 / MM;
  for (const [i, j] of inView()) {
    const key = i + "," + j, c = F.near[m].get(key) || F.near[1 - m].get(key);
    if (!c) continue;
    if (c === F.near[m].get(key)) { F.near[m].delete(key); F.near[m].set(key, c); } // wanted lately
    const a = X(i * TM), b = Y(j * TM);
    mx.drawImage(c, a, b, X((i + 1) * TM) - a, Y((j + 1) * TM) - b);
  }
}
/* The tiles worth drawing, in order: what is on the screen first, nearest the middle, then the rest of the floor, in
   blocks of eight by eight so the ground dug for one tile is still kept (500 pieces a floor) when its neighbours come. */
let queue = [], queued = "";
function next() {
  const m = size4(), is = [F.level, m, Math.round(cam.x / 8), Math.round(cam.y / 8), map.width, Math.round(Math.log2(cam.z) * 4)] + "";
  if (is !== queued) {
    queued = is;
    const far = (a, b) => Math.hypot(a * TM - cam.x, b * TM - cam.y), B = v => Math.floor(v / 8) * 8 + 4;
    const near = m > 1 ? [] : inView().filter(q => !F.near[m].has(q + "")).map(([i, j]) => [i, j, far(i + 0.5, j + 0.5)]);
    const rest = [...F.want].filter(k => !F.drawn.has(k)).map(k => k.split(",").map(Number)).map(([i, j]) => [i, j, 1e5 + far(B(i), B(j)) * 100 + (j & 7) + (i & 7) / 8]);
    queue = near.concat(rest).sort((a, b) => a[2] - b[2]);
  }
  for (let n = 0; n < Math.min(queue.length, 24); n++) {
    const [i, j, d] = queue[n], key = i + "," + j;
    if (d >= 1e5 ? F.drawn.has(key) : F.near[m].has(key)) { queue.splice(n--, 1); continue; }
    if (dug(F.level, (i + 0.5) * TM, (j + 0.5) * TM)) { queue.splice(n, 1); return [key, d < 1e5]; } // and whether it is wanted near to
  }
  return null;
}

/* ---- the sheet of every kind of ground ---- */
const CW = 300, CH = 225, todo = [];
for (const [floor, list] of PLACES) {
  const h = document.createElement("h2"), d = document.createElement("div");
  h.textContent = floor;
  for (const [name, level, x, y, , what] of list) {
    const b = document.createElement("button"), c = document.createElement("canvas");
    c.width = CW;
    c.height = CH;
    b.append(c, name);
    b.title = what;
    b.onclick = () => { show(level + 1); look(level, x, y, 0.9 * devicePixelRatio / MM); $("what").textContent = `${name}. ${what}`; };
    d.append(b);
    todo.push({ level, x, y, draw: () => c.getContext("2d").drawImage(ground(level, Math.round(x / MM - CW / 2), Math.round(y / MM - CH / 2), CW, CH), 0, 0) });
  }
  $("sheet").append(h, d);
}

const HOW = "Drag to move, scroll or pinch to zoom.";
let tab = 0;
function show(n) {
  tab = n;
  $("sheet").hidden = n > 0;
  map.hidden = !n;
  [...$("tabs").children].forEach((b, i) => b.setAttribute("aria-pressed", i === n));
  $("what").textContent = n ? HOW : "Every kind of ground, at the size it is in the game. Pick one to go and look round it.";
  if (n) {
    map.setAttribute("aria-label", `Floor ${n}, lit all over`);
    look(n - 1);
  }
}
["Every kind", "Floor 1", "Floor 2", "Floor 3", "Floor 4"].forEach((name, i) => {
  const b = document.createElement("button");
  b.textContent = name;
  b.onclick = () => show(i);
  $("tabs").append(b);
});

/* moving about */
const fingers = new Map(), at = e => { const r = map.getBoundingClientRect(), d = map.width / r.width; return [(e.clientX - r.left) * d, (e.clientY - r.top) * d]; };
const spread = () => { const [a, b] = [...fingers.values()]; return b ? [Math.hypot(a[0] - b[0], a[1] - b[1]), (a[0] + b[0]) / 2, (a[1] + b[1]) / 2] : [0, a[0], a[1]]; };
map.onpointerdown = e => { map.setPointerCapture(e.pointerId); fingers.set(e.pointerId, at(e)); };
map.onpointermove = e => {
  if (!fingers.has(e.pointerId)) return;
  const was = spread();
  fingers.set(e.pointerId, at(e));
  const is = spread();
  cam.x -= (is[1] - was[1]) / cam.z;
  cam.y -= (is[2] - was[2]) / cam.z;
  if (was[0] > 0 && is[0] > 0) zoom(is[0] / was[0], is[1], is[2]);
  dirty = true;
};
map.onpointerup = map.onpointercancel = e => fingers.delete(e.pointerId);
map.addEventListener("wheel", e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.deltaMode ? 0.05 : e.ctrlKey ? 0.01 : 0.002)), ...at(e)); }, { passive: false });
map.onkeydown = e => {
  const d = 60 / cam.z, k = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key];
  if (k) { cam.x += k[0]; cam.y += k[1]; }
  else if (/^[+=]$/.test(e.key)) zoom(1.25, map.width / 2, map.height / 2);
  else if (e.key === "-") zoom(0.8, map.width / 2, map.height / 2);
  else return;
  e.preventDefault();
  dirty = true;
};
addEventListener("resize", () => { if (tab) size(); });

let fresh = false, painted = 0;
function work() { // off the frames, so it goes on at the same pace while the page is behind something
  const t0 = performance.now();
  if (tab) {
    for (let q; performance.now() - t0 < 12 && (q = next()); fresh = true) tile(F, ...q);
    const pc = Math.floor((F.drawn.size / F.all) * 100);
    if ($("what").textContent.startsWith(HOW)) {
      const says = HOW + (pc < 100 ? ` Drawing the ground: ${pc}%.` : "");
      if ($("what").textContent !== says) $("what").textContent = says;
    }
  } else {
    const n = todo.findIndex((q, n) => n < 5 && dug(q.level, q.x, q.y));
    if (n >= 0) todo.splice(n, 1)[0].draw();
  }
  setTimeout(work, 4);
}
function frame(now) {
  // painting a whole floor is slow, so new ground waits for the next quarter second unless the map is moved
  if (tab && (dirty || (fresh && now - painted > 250))) { paint(); dirty = fresh = false; painted = now; }
  requestAnimationFrame(frame);
}
if (view) { show(0); work(); requestAnimationFrame(frame); }
