/* The ground before 2026-12-20, for floors.html: the GLSL view2d.js had, put back in its shader for the left-hand view,
   and the page round it. floors.html's comment says how it works. */
"use strict";
const DRY = `    if((floorK>1.5&&floorK<2.5)||zn.w>1.5){
      /* poured concrete, in bays, with a pale line painted along the foot of each wall to find the way out by */
      col=ramp(vec3(.25,.25,.24),vec3(.30,.30,.285),vec3(.345,.345,.33),vec3(.39,.39,.37),n*.6+grain*.35);
      vec2 j=fract(w/3.2); if(min(j.x,j.y)<.012)col*=.62; if(ns(w*.6+3.)>.68)col*=.86;
      if(d>.17&&d<.25)col=mix(col,vec3(.72,.78,.62),.85*(.7+.3*ns(w*3.)));
    } else if(floorK>2.5){
      /* fine pale dust, laid in rings nobody raked */
      col=ramp(vec3(.40,.37,.32),vec3(.47,.44,.38),vec3(.53,.50,.44),vec3(.58,.55,.49),n*.5+grain*.4);
      vec2 c=(floor(w/9.)+.5)*9.; if(fract(length(w-c)*1.6)<.11)col*=.84;
    } else {
      /* beaten limestone dust, with the slabs the quarrymen left showing through */
      col=ramp(vec3(.255,.215,.165),vec3(.335,.285,.215),vec3(.415,.355,.265),vec3(.48,.415,.315),tone);
      vec3 s=stones(w*vec2(1.5,1.9)+ns(w*2.)*.25); float slab=step(.64,big+ns(w*.9)*.22);
      if(slab>.5){col=ramp(vec3(.29,.255,.205),vec3(.375,.33,.265),vec3(.44,.39,.31),vec3(.50,.45,.36),s.z*.5+n*.35+grain*.15);if(s.y-s.x<.075)col=vec3(.15,.125,.10);else if(s.y-s.x<.12)col*=1.16;}
      /* grit, and lumps fallen from the roof, thickest along the walls */
      vec3 q=stones(w*7.+3.); float lump=.10+.34*side*ns(w*1.3+9.); if(q.z>1.-lump){if(q.x<.24)col=mix(vec3(.34,.30,.24),vec3(.60,.53,.42),q.z*1.4-.4)*(1.15-q.x);else if(q.x<.33)col*=.55;}
    }
`;
const WET = `    if((floorK>.5&&floorK<1.5)||zn.y>.5){ col=mix(col,mud,.85); /* the dry islands in it are mud */ /* standing water over all of it (the flooded level, or a wet district): dark, a little of the floor under it, and the light lying on top in ripples */
      float e=1.-smoothstep(.86,.89,wet)*step(.62,ns(w*.2)); col=mix(col,vec3(.045,.058,.058)+col*.07,e*smoothstep(.0,.10,d));
      float rip=ns(w*vec2(6.,8.)+vec2(time*.25,time*.4))*.7+ns(w*vec2(17.,13.)-vec2(time*.5,time*.2))*.3; float crest=smoothstep(.62,.64,rip)-smoothstep(.65,.69,rip); spec=e*(crest*.5+.10*b+.3*l2*crest)*exp(-L0*.3); }
    else if(wet>.60&&wet<=.70&&d>.12&&floorK<.5&&zn.w<1.5){ /* mud round the puddle: dark, and a dull shine */ float e=smoothstep(.60,.64,wet); col=mix(col,mud,e*.9); spec=e*step(.86,ns(w*11.))*.18*exp(-L0*.6); }
    else if(wet>.70&&d>.12&&floorK<2.5){float e=smoothstep(.70,.725,wet);col=mix(col*.55,vec3(.085,.085,.078),e);float rip=ns(w*vec2(7.,9.)+vec2(0.,time*.35));spec=e*step(.80,rip)*.55*exp(-L0*.55);}
`;
function before(src) {
  const cut = (from, to, put) => {
    const i = src.indexOf(from), j = src.indexOf(to, i);
    if (i < 0 || j < 0) throw new Error("floors.js: view2d.js's floor is not where it was: " + from);
    src = src.slice(0, i) + put + src.slice(j);
  };
  cut("    if((floorK>1.5&&floorK<2.5)||zn.w>1.5){", "    if(k>4.5&&k<5.5&&d<1.1){", DRY);
  cut("    if((floorK>.5&&floorK<1.5)||zn.y>.5){", "    /* the foot of the wall is", WET);
  return src;
}

const $ = id => document.getElementById(id), G = CatacombsGround;
const set = { gain: 1, across: 8, steady: matchMedia("(prefers-reduced-motion:reduce)").matches, cups: "off" };
const world = Catacombs.create(CATACOMBS_MAP, { above: true, game: 777 }), p = world.me;
world.goDown(p, world.entrances[0].id);
Object.assign(p, { climb: 0, climbDown: false });

/* a lamp over his shoulder, to see the ground by; the flashlight alone is how it looks in play */
let lamp = true;
const lights = world.lights;
world.lights = (q, n) => (lamp ? [{ x: p.x, y: p.y, r: 13, i: 3.2, c: 3, s: 0 }] : []).concat(lights(q, n));

world.levels[1].gate("enfer", true); // the two shut places, open here so they can be seen
world.levels[2].gate("crypt", true);

/* each view thinks its half of the page is the whole screen */
let size = [600, 600];
Object.defineProperty(self, "innerWidth", { get: () => size[0], configurable: true });
Object.defineProperty(self, "innerHeight", { get: () => size[1], configurable: true });
const views = ["a", "b"].map(id => {
  const c = document.createElement("canvas"), o = document.createElement("canvas"), f = $(id);
  f.append(c, o);
  c.setAttribute("aria-label", id === "a" ? "The ground as it was" : "The ground in the game");
  const gl = c.getContext("webgl", { antialias: false, alpha: false });
  if (id === "a" && gl) {
    const was = gl.shaderSource.bind(gl);
    gl.shaderSource = (s, t) => was(s, t.includes("uniform sampler2D field") ? before(t) : t);
  }
  const r = f.getBoundingClientRect();
  size = [r.width, r.height];
  const view = gl && CatacombsView2D(c, o, world, () => set);
  return view && { f, gl, view, id };
});
if (!views[0] || !views[1]) $("what").textContent = "This needs WebGL, which this browser has turned off.";

const PLACES = [
  ["Floor 1", [["The quarry", 0, 47.5, 159.1, 0, "Slabs break up and sink into the dust, and stop short of the walls. Mud dries and cracks round the puddles, and the floor shows through the shallows."],
    ["A way down", 0, 109.2, 187.7, 0, "A ring of cut stone round the shaft, polished by everybody who has climbed it."],
    ["The Innocents", 0, 234, 181.2, 0, "Square flags hollowed where people stand, soot and wax under the torches."]]],
  ["Floor 2", [
    ["Ordinary tunnels", 1, -128.8, 129.3, 0, "Older and rougher than floor 1: dark earth, one worn line down the middle, loose stone at the sides."],
    ["Galleries", 1, -9.8, 354.1, 0, "Pick strokes in the stone and chippings underfoot. Also the old clustered rooms and the raw ways."],
    ["Long-wall ways", 1, 111.4, -159.2, 0, "A path trodden pale down the middle, offcuts left along both sides."],
    ["Tubes", 1, -67.2, 11.3, 0, "Fine silt in ripples, smooth scooped rock where it is bare."],
    ["Canyons", 1, 217.5, -60.6, 0, "Bare grey rock in beds, washed cobbles in the hollows. Also the braids and joints."],
    ["Cellars", 1, 77.9, 360, 0, "Big laid flags, worn and cracked, following the cellars' own angle, in sections turned against each other."],
    ["Ossuary", 1, 394.9, 110.9, 0, "Dark trodden earth with crumbs of bone, square flags that turn with the ways."],
    ["The plaque", 1, -31.9, 308.4, 0, "Small setts, trodden smooth where people stop to read it. The same all round, so it gives nothing away."],
    ["The gravediggers' cellar", 1, -46.5, 286.5, 0, "Raw earth, spade cuts, and the lime they put on the dead."]]],
  ["Floor 3", [["Flooded", 2, 503.4, 82.9, 0, "Shallows where the ground shows, deeps where nothing does, silt by the walls, light in patches."],
    ["Bunkers", 2, 357.7, 329.9, 0, "Each bay poured on its own day: cracks, rust, a drain here and there, the painted line worn through."],
    ["The crypt", 2, 124.6, 333.6, 0, "Black and white stone laid cornerwise, a path worn round the coffin, all of it showing up through the water."]]],
  ["Floor 4", [["A big room", 3, 293, 182, 0, "One set of rings to a room, round its own middle."], ["The workings", 3, 466.1, 322.9, 0, "Bones trodden flat into the dust, and drag marks that start and stop for no reason."]]]
];
function stand(level, x, y, look, what) {
  const l = world.levels[level];
  let at = [x, y];
  for (let r = 0, ok = false; r < 10 && !ok; r += 0.2)
    for (let a = 0; a < 6.28 && !ok; a += 0.4)
      if (l.dist(x + Math.cos(a) * r, y + Math.sin(a) * r) > 0.4) { at = [x + Math.cos(a) * r, y + Math.sin(a) * r]; ok = true; }
  // look the way that is open furthest
  let far = 0;
  for (let a = 0; a < 6.28; a += 0.2) { const q = l.ray(at[0], at[1], a, 9); if (q > far + 0.3) { far = q; look = a; } }
  Object.assign(p, { level, x: at[0], y: at[1], look, body: look, up: 1, speed: 0 });
  views.forEach(v => v && v.view.snap());
  $("what").textContent = what + " Walk with W A S D or the arrows, or hold and drag; he looks at the pointer.";
}
for (const [floor, list] of PLACES) {
  const d = document.createElement("div"), i = document.createElement("i");
  i.textContent = floor;
  d.append(i);
  for (const [name, ...at] of list) {
    const b = document.createElement("button");
    b.textContent = name;
    b.setAttribute("aria-pressed", "false");
    b.onclick = () => {
      document.querySelectorAll("#places button").forEach(e => e.setAttribute("aria-pressed", e === b));
      stand(...at);
    };
    d.append(b);
  }
  $("places").append(d);
}
const light = on => { lamp = on; $("lamp").setAttribute("aria-pressed", on); $("torch").setAttribute("aria-pressed", !on); };
$("lamp").onclick = () => light(true);
$("torch").onclick = () => light(false);

const keys = new Set();
let drag = null;
addEventListener("keydown", e => { if (/^(Key[WASD]|Arrow)/.test(e.code) && !e.metaKey && !e.ctrlKey) { keys.add(e.code); e.preventDefault(); } });
addEventListener("keyup", e => keys.delete(e.code));
addEventListener("blur", () => keys.clear());
for (const id of ["a", "b"]) {
  const f = $(id), aim = e => { const r = f.getBoundingClientRect(); return [e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2]; };
  f.onpointerdown = e => { f.setPointerCapture(e.pointerId); drag = aim(e); };
  f.onpointermove = e => { const q = aim(e); p.look = p.body = Math.atan2(q[1], q[0]); if (drag) drag = q; };
  f.onpointerup = f.onpointercancel = () => (drag = null);
}
function walk(dt) {
  const on = (...k) => +k.some(c => keys.has(c));
  let x = on("KeyD", "ArrowRight") - on("KeyA", "ArrowLeft"), y = on("KeyS", "ArrowDown") - on("KeyW", "ArrowUp");
  if (drag && Math.hypot(...drag) > 40) [x, y] = drag;
  const m = Math.hypot(x, y);
  p.speed = 0;
  if (!m) return;
  const l = world.levels[p.level], s = (2.2 * dt) / m, go = (X, Y) => l.dist(X, Y) > 0.24 && ((p.x = X), (p.y = Y), true);
  if (go(p.x + x * s, p.y + y * s) || go(p.x + x * s, p.y) || go(p.x, p.y + y * s)) { p.speed = 2.2; p.walked += 2.2 * dt; }
}
let last = 0;
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000 || 0.016);
  last = now;
  walk(dt);
  for (const v of views) {
    if (!v) continue;
    const r = v.f.getBoundingClientRect();
    size = [r.width, r.height];
    v.view.draw(now / 1000, dt);
  }
  requestAnimationFrame(frame);
}
document.querySelectorAll("#places button")[0].click();
requestAnimationFrame(frame);
