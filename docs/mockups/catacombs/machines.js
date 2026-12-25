/* What the machine mockups share (generator.html, floodgate.html, pump.html; Ric, 2026-12-24): the pen, the wall, the hands, the light,
   the even grid and the sounds. Plain top-level names, as the game's page/*.js are. A page loads this after its canvas, then
   its own script, which must define nothing here twice. */
"use strict";
const W = 640, H = 360, PW = 320, PH = 180, TAU = Math.PI * 2;
const cv = document.getElementById("cv"), screen2d = cv.getContext("2d");
// everything is drawn on `pic`, one dot to a pixel; `present` alone puts it on the screen
const pic = document.createElement("canvas"), g = pic.getContext("2d"); pic.width = PW; pic.height = PH;
const $ = id => document.getElementById(id);
const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
const R = (n = 1) => Math.random() * n, pickOne = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(R(i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

let touch = false, mates = 0;
const near = (a, b, r) => Math.hypot(a.x - b.x, a.y - b.y) < r;
const wrap = d => d - TAU * Math.round(d / TAU);
const at = e => { const b = cv.getBoundingClientRect(); return { x: (e.clientX - b.left) / b.width * W, y: (e.clientY - b.top) / b.height * H }; };
const reach = r => r * 1.33 + (touch ? 9 : 0);
const h2 = v => Math.round(v / 2);

/* ---- sounds: the game's own ---- */
const S = "../../../catacombs/sounds/";
let loud = true, FILES = {}; const pool = {};
function play(name, k = 1) {
  if (!loud) return;
  const [f, vol, rate] = FILES[name], q = pool[name] = pool[name] || [];
  let a = q.find(x => x.ended || x.paused);
  if (!a) { if (q.length > 5) return; a = new Audio(S + f + ".wav"); a.preservesPitch = false; q.push(a); }
  a.volume = clamp(vol * k); a.playbackRate = rate * (0.95 + R(0.1)); a.currentTime = 0;
  const p = a.play(); if (p) p.catch(() => {});
}
let LOOPS = {}; const running = {};
function sound(name, k) { // a sound that goes on, as loud as k
  let a = running[name]; if (!loud || k < 0.02) { if (a && !a.paused) a.pause(); return; }
  const [f, vol, rate] = LOOPS[name]; if (!a) { a = running[name] = new Audio(S + f + ".wav"); a.loop = true; a.preservesPitch = false; a.playbackRate = rate; }
  a.volume = clamp(vol * k); if (a.paused) { const p = a.play(); if (p) p.catch(() => {}); }
}

/* ---- the pen: the game's own way of drawing a thing (catacombs/draw/papers.js) ---- */
const hash = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
function pen(x, w, h) {
  const r = (a, b, u, v, col) => { x.fillStyle = col; x.fillRect(a, b, u, v); };
  const over = (f, on) => { const [a, b, u, v] = f.at || [0, 0, w, h]; for (let j = Math.max(0, b); j < Math.min(h, b + v); j++) for (let i = Math.max(0, a); i < Math.min(w, a + u); i++) if (f(i, j)) on(i, j); };
  // `worn`: a number is the pack's grain; "h" or "v" is wood, its grain running that way. Between two tones, a little checker
  const solid = (f, cols, line = "#17100b", worn = 0) => over(f, (i, j) => {
    const e = !f(i - 1, j) || !f(i + 1, j) || !f(i, j - 1) || !f(i, j + 1);
    if (e && line) return r(i, j, 1, 1, line);
    const odd = worn && (i + j) & 1, hi = !f(i - 2, j) || !f(i, j - 2) || (odd && (!f(i - 3, j) || !f(i, j - 3))), lo = !f(i + 3, j) || !f(i, j + 3) || (odd && (!f(i + 5, j) || !f(i, j + 5)));
    let n = hi ? 2 : lo ? 0 : 1; if (worn && n === 1) { const [a, b] = worn === "v" ? [j, i] : [i, j], q = worn > 0 ? hash(i, j) : hash((a + Math.floor(hash(b, 3) * 20)) >> 3, b), k = worn > 0 ? worn : 0.16; n = q < k ? 0 : q > 1 - k * 0.7 ? 2 : 1; }
    r(i, j, 1, 1, cols[n]);
  });
  const crack = (a, b, n, dx, dy, col) => { for (let k = 0; k < n; k++) { r(Math.round(a), Math.round(b), 1, 1, col); a += dx + (hash(k, a | 0) - 0.5) * 1.6; b += dy + (hash(k + 9, b | 0) - 0.5) * 1.6; } };
  const flat = (f, col) => over(f, (i, j) => r(i, j, 1, 1, col));
  const cast = (f, dx = 2, dy = 3) => { const q = (i, j) => f(i - dx, j - dy); if (f.at) q.at = [f.at[0] + dx, f.at[1] + dy, f.at[2], f.at[3]]; flat(q, "rgba(8,5,3,.5)"); };
  const words = (s, a, b, col) => { for (const ch of s) { (LETTER[ch] || "").split("/").forEach((row, j) => [...row].forEach((k, i) => { if (k === "1") r(a + i, b + j, 1, 1, col); })); a += 6; } };
  const bolt = (a, b, c = BRASS) => { r(a, b, 3, 3, "#17100b"); r(a, b, 2, 2, c[1]); r(a, b, 1, 1, c[2]); };
  return { r, solid, flat, cast, words, bolt, crack };
}
function art(w, h, fn) { const c = document.createElement("canvas"); c.width = w; c.height = h; fn(pen(c.getContext("2d"), w, h)); return c; }
const box = (a, b, u, v, k = 2) => { const f = (i, j) => { const p = Math.max(a + k - i, 0, i - (a + u - 1 - k)), q = Math.max(b + k - j, 0, j - (b + v - 1 - k)); return i >= a && j >= b && i < a + u && j < b + v && p * p + q * q <= k * k + 0.5; }; f.at = [a, b, u, v]; return f; };
const round = (x, y, q) => { const f = (i, j) => (i - x) ** 2 + (j - y) ** 2 <= q * q + q * 0.6; f.at = [Math.floor(x - q - 1), Math.floor(y - q - 1), Math.ceil(q * 2 + 3), Math.ceil(q * 2 + 3)]; return f; };
const LETTER = { D: "11110/10001/10001/10001/10001/10001/11110", A: "01110/10001/10001/11111/10001/10001/10001", N: "10001/11001/10101/10011/10001/10001/10001", G: "01110/10001/10000/10111/10001/10001/01110", E: "11111/10000/10000/11110/10000/10000/11111",
  R: "11110/10001/10001/11110/10100/10010/10001", M: "10001/11011/10101/10101/10001/10001/10001", O: "01110/10001/10001/10001/10001/10001/01110", T: "11111/00100/00100/00100/00100/00100/00100", U: "10001/10001/10001/10001/10001/10001/01110", V: "10001/10001/10001/10001/10001/01010/00100",
  o: "01110/01010/01110/00000/01110/00000/00000", 1: "00100/01100/00100/00100/00100/00100/01110", 3: "11110/00001/00001/01110/00001/00001/11110", 7: "11111/00001/00010/00100/00100/01000/01000",
  W: "10001/10001/10001/10101/10101/11011/10001", L: "10000/10000/10000/10000/10000/10000/11111", P: "11110/10001/10001/11110/10000/10000/10000", S: "01111/10000/10000/01110/00001/00001/11110" };
const WOOD = ["#4a2e1a", "#6e4527", "#956238"], BRASS = ["#5a4418", "#a8843a", "#d8b868"], COPPER = ["#5e2c18", "#9a5230", "#cf8452"], STEEL = ["#3e3d3a", "#64625c", "#8e8b82"], RED = ["#5a1812", "#8c2c22", "#b84a36"],
  GREEN = ["#26392e", "#3b5745", "#557a60"], RUSTY = ["#3a2118", "#5c3524", "#7f4d32"], SLATE = ["#1d2123", "#2a3033", "#3c4446"], BONE = ["#a08e68", "#d8cba6", "#f1e8cb"], IRON = ["#23211f", "#38352f", "#544f46"];
const WATER = ["#0f1f22", "#1d3a3f", "#3a666a", "#7fa8a5", "#d3e4da"];
// how far along a line at angle a from the middle, and how far off it
const arm = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), Math.abs(y * Math.cos(a) - x * Math.sin(a))];
const put = (c, x, y) => g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
const LAMP = [0, 1].map(on => art(19, 19, ({ r, solid, flat }) => {
  solid(round(9, 9, 8), IRON); flat(round(9, 9, 5.4), on ? "#ffe7a0" : "#454b47"); if (on) flat(round(9, 9, 3), "#fff8dc"); else r(6, 6, 2, 2, "#7d8780");
  for (const x of [6, 9, 12]) r(x, 3, 1, 13, IRON[0]); r(3, 9, 13, 1, IRON[0]);
}));

function wall(r) {
  // the wall and the ground are the game's own (Ric, 2026-12-24: "make the wals match the walls in the game better"): the
  // dry stone and the dust of floor 1, their sums copied out of the shader in catacombs/draw/view2d.js (kind 3, and the
  // `ramp` over `tone`), colours, joints and all, seen from as near as this. Change them there first
  const PX = 0.0115, frac = v => v - Math.floor(v), mod = (a, b) => a - b * Math.floor(a / b), mix = (a, b, t) => a + (b - a) * t;
  const h1 = (x, y) => { x = frac(mod(x, 289) * 123.34); y = frac(mod(y, 289) * 345.45); const d = x * (x + 34.345) + y * (y + 34.345); return frac((x + d) * (y + d)); };
  const ns = (x, y) => { const a = Math.floor(x), b = Math.floor(y); let u = x - a, v = y - b; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); return mix(mix(h1(a, b), h1(a + 1, b), u), mix(h1(a, b + 1), h1(a + 1, b + 1), u), v); };
  const stones = (x, y) => { const i = Math.floor(x), j = Math.floor(y); let a = 9, b = 9, id = 0; for (let q = -1; q <= 1; q++) for (let p = -1; p <= 1; p++) { const n = h1(i + p, j + q), d = Math.hypot(p + n * 0.76 + 0.12 - (x - i), q + h1(i + p + n + 7.1, j + q + n + 7.1) * 0.76 + 0.12 - (y - j)); if (d < a) { b = a; a = d; id = h1(i + p + 3.3, j + q + 3.3); } else if (d < b) b = d; } return [a, b, id]; };
  const ramp = (c, t) => c[t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.75 ? 2 : 3], WARM = [1.1, 0.96, 0.75];
  const dot = (x, y, c, k) => { const o = c.map((v, n) => { const l = v * k * WARM[n] * 1.55 * LIT; return Math.round(255 * Math.min(1, l / (1 + l * 0.62))); }); r(x, y, 1, 1, `rgb(${o})`); }, LIT = 0.82;
  const DRY = [[0.248, 0.204, 0.152], [0.31, 0.255, 0.19], [0.43, 0.36, 0.27], [0.53, 0.455, 0.345]], GAP = [0.16, 0.125, 0.09], DUST = [[0.255, 0.215, 0.165], [0.335, 0.285, 0.215], [0.415, 0.355, 0.265], [0.48, 0.415, 0.315]];
  for (let y = 0; y < 180; y++) for (let x = 0; x < 320; x++) {
    const a = x * PX + 3, b = y * PX + 7, n = ns(a * 1.7, b * 1.7) * 0.6 + ns(a * 5.1, b * 5.1) * 0.4, grain = h1(x, y);
    if (y < 143) {
      const w = 0.3 * ns(a * 3, b * 3), [s1, s2, id] = stones(a * 4.3 + w, b * 6.5 + w), e = s2 - s1;
      if (e < 0.1) dot(x, y, GAP, 0.55); else dot(x, y, ramp(DRY, id * 0.6 + n * 0.25 + grain * 0.15 - s1 * 0.2 + 0.1), (e < 0.19 ? 0.78 : 1) * (y > 137 ? 0.8 : 1));
    } else { // darkest at the foot of the wall, in its shadow
      const [c1, c2, id] = stones(a * 7 + 5, b * 12 + 5), k = mix(0.3, 0.86, clamp((y - 143) / 9)), chip = id < 0.13 && c1 < 0.3;
      dot(x, y, chip ? ramp(DUST, 0.82 + id * 2 - c1 * 1.5) : ramp(DUST, n * 0.75 + grain * 0.22), k * (id < 0.13 && !chip && c1 < 0.42 ? 0.6 : 1));
    }
  }
}

/* Everybody is a mouse's grab hand, open or shut on something, in a colour of their own; yours has a circle round it
   (Ric, 2026-12-24, over whole arms in work gloves: "i dont really like the arms... just do like a mouse grab hand").
   # is the line round it, o the colour. */
const OPEN = `
....#.#.....
...#o#o##...
...#o#o#o#..
.#.#o#o#o##.
#o##o#o#o#o#
#oo#ooooooo#
.#ooooooooo#
..#oooooooo#
..#ooooooo#.
...#ooooo#..
...#ooooo#..
...#######..`, SHUT = `
............
............
............
...##.##....
..#oo#oo##..
..#oo#oo#o#.
.##ooooooo#.
#ooooooooo#.
#ooooooooo#.
.#ooooooo#..
..#ooooo#...
..#######...`;
const COLOURS = ["#f4ecd8", "#6fa8ff", "#ff6f61", "#7fd672", "#ffc53d"];
// twice the size with its corners cut (Scale2x), so a phone's bigger hand is still in the picture's own pixels
const twice = p => { const at = (x, y) => (p[y] && p[y][x]) || ".", out = []; for (let y = 0; y < p.length; y++) { const r = ["", ""]; for (let x = 0; x < p[0].length; x++) {
  const B = at(x, y - 1), D = at(x - 1, y), E = at(x, y), F = at(x + 1, y), N = at(x, y + 1);
  r[0] += (D === B && B !== F && D !== N ? D : E) + (B === F && B !== D && F !== N ? F : E); r[1] += (D === N && D !== B && N !== F ? D : E) + (N === F && D !== N && B !== F ? F : E); } out.push(...r); } return out; };
const grab = (rows, col) => art(rows[0].length, rows.length, ({ r }) => rows.forEach((row, y) => [...row].forEach((k, x) => { if (k !== ".") r(x, y, 1, 1, k === "#" ? "#120d08" : col); })));
const ROWS = [OPEN, SHUT].map(p => p.trim().split("\n")), GRABS = COLOURS.map(c => ({ 1: ROWS.map(p => grab(p, c)), 2: ROWS.map(p => grab(twice(p), c)) }));
let big = 1; // twice as big on a phone, or it is too small to see
const sizeUp = () => { big = cv.clientWidth < 560 ? 2 : 1; };

function ring(x, y) { // yours, over the dark, so it is never lost
  const q = 9 * big + 1;
  for (const [w, col] of [[1, "#120d08"], [0, "#ffffff"]]) { g.fillStyle = col; for (let i = 0; i < 160; i++) { const a = i / 160 * TAU; g.fillRect(Math.round(x + Math.cos(a) * q) - w, Math.round(y + Math.sin(a) * q) - w, 1 + 2 * w, 1 + 2 * w); } }
}

/* ---- the dark ---- */
const shade = document.createElement("canvas"); shade.width = PW; shade.height = PH;
let darkKey = ""; const LIGHT = new Float32Array(PW * PH), DARK = new ImageData(PW, PH), STEPS = [240, 200, 158, 116, 76, 36, 0], BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16 * 0.8 + 0.1);
function dark(all, room) {
  const key = room + "|" + all.map(q => q.map(Math.round)).join(";");
  if (key !== darkKey) { // worked out again only when a light has moved a pixel
    darkKey = key; LIGHT.fill(room);
    for (const [a, b, q] of all) for (let y = Math.max(0, Math.ceil(b - q)); y < Math.min(PH, b + q); y++) for (let x = Math.max(0, Math.ceil(a - q)), k = y * PW + x; x < Math.min(PW, a + q); x++, k++) { const d = 1 - Math.sqrt((x - a) * (x - a) + (y - b) * (y - b)) / q; if (d > 0) { const n = room + (1 - room) * Math.min(1, d * 1.7); if (n > LIGHT[k]) LIGHT[k] = n; } }
    for (let k = 0; k < PW * PH; k++) DARK.data[k * 4 + 3] = STEPS[Math.min(6, Math.floor(LIGHT[k] * 6 + BAYER[(((k / PW) | 0) & 3) * 4 + (k % PW & 3)]))];
    shade.getContext("2d").putImageData(DARK, 0, 0);
  }
  g.setTransform(1, 0, 0, 1, 0, 0); g.drawImage(shade, 0, 0);
}

/* ---- one even grid on every screen (Ric, 2026-12-24: "enforce a consistent pixel grid") ----
   Stretched by 1.9, some of the picture's pixels came out two of the screen's wide and some one. So: a whole number of
   the screen's own pixels to each, when that fills most of the room there is. When it doesn't, up to the next whole number
   and evenly back down, which leaves them all the same size with a hair of softness between. */
const upto = document.createElement("canvas"); let exact = true;
function fit() {
  const dpr = window.devicePixelRatio || 1, room = Math.max(W / dpr, Math.min(document.documentElement.clientWidth, (innerHeight - 150) * W / H)) * dpr, n = Math.floor(room / PW + 1e-6);
  exact = n * PW >= room * 0.88;
  const w = exact ? n * PW : Math.floor(room), h = Math.round(w * H / W), up = Math.ceil(w / PW);
  cv.width = w; cv.height = h; cv.style.width = w / dpr + "px"; cv.style.height = h / dpr + "px";
  upto.width = PW * up; upto.height = PH * up;
  cv.style.translate = "none"; const b = cv.getBoundingClientRect(), off = q => (Math.round(q * dpr) - q * dpr) / dpr; // and starting on one
  cv.style.translate = `${off(b.left)}px ${off(b.top)}px`;
  sizeUp();
}
function present() {
  screen2d.imageSmoothingEnabled = !exact;
  if (exact) return screen2d.drawImage(pic, 0, 0, cv.width, cv.height);
  const u = upto.getContext("2d"); u.imageSmoothingEnabled = false; u.drawImage(pic, 0, 0, upto.width, upto.height);
  screen2d.imageSmoothingQuality = "high"; screen2d.drawImage(upto, 0, 0, cv.width, cv.height);
}
addEventListener("resize", fit);

const mark = () => document.querySelectorAll("#mates button").forEach(b => b.setAttribute("aria-pressed", +b.dataset.n === mates));
