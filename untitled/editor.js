/* The editor: fly freely round the map. land.js draws it; this file is only the camera.
   Nothing is marked on the map and there are no tools: Ric asked for flying and nothing else (2026-12-29:
   "dont mark climbs or highlines dont do anything you werent told to do"). */
"use strict";
(async () => {
  const $ = (id) => document.getElementById(id), canvas = $("view");
  let map, land, him;
  // Low or High. Low is held to 60 frames a second (Ric, 2026-12-29: "we are aiming for on low 60fps"); a phone starts on it
  const kept = (() => { try { return localStorage.getItem("untitled.detail"); } catch { return null; } })(), coarse = matchMedia("(pointer:coarse)").matches, low = kept ? kept === "low" : coarse;
  let lost = false;
  try {
    // how much has come, of all the files' sizes together. When files change, change SIZE: too small and it waits at 99, too big and it jumps at the end
    const SIZE = 38.8e6; let come = 0, last = -1;      // lost: a file never came. What is still coming mustn't write over that
    // The first half is the files, the second the shaders. The first time, and after any change to a shader, those take most of a minute, and with only the files
    // counted it looked frozen (Ric, 2026-12-30: "sometimes my browser frezes at 54%")
    const opened = openLand(canvas, low, coarse), began = performance.now();              // its shaders are made while the files come
    const show = (m) => { const p = Math.min(99, Math.floor(50 * Math.min(1, come / SIZE) + 50 * m)), slow = m < 1 && performance.now() - began > 4000, t = `Loading the map ${p}%` + (slow ? ". Getting the graphics ready: the first time can take a minute" : ""); if (t !== last) { last = t; $("step").textContent = t; } };
    const got = (n) => { come += n; if (!lost) show(opened.made()); }; got(0);
    const [m, skins, guy] = await Promise.all([loadMap("maps/moab/", got), loadSkins("textures/", got), Person.load("person/", got)]);
    come = SIZE; await opened.ready(show);
    $("step").textContent = "Loading the map 100%"; await new Promise((r) => setTimeout(r, 30));      // let it show: building the land holds the page still for a moment
    map = m; land = makeLand(canvas, map, skins, low, coarse, opened); land.dress(guy); him = guy;
  } catch (e) {
    lost = true; $("step").textContent = "The map didn't load. " + e.message; console.error(e); return;
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), [mw, mh] = map.size;
  $("credit").prepend(map.info.credit + " ");                  // OpenStreetMap has to be credited wherever its roads show

  // The day. The sun goes over as it does here in early October: up a little south of east, down a little south of west. The
  // moon is always full and straight across from it. Daylight lasts about half an hour and the dark about ten minutes
  const LAT = 38.5 * Math.PI / 180, DEC = -6 * Math.PI / 180, DAY = 12.6 / 7200, NIGHT = 11.4 / 1800;       // hours a second
  const day = { hour: 16.9, going: true };                   // it opens at a low sun, 9 degrees up
  const SUN_RA = Math.PI + Math.asin(Math.tan(-DEC) / Math.tan(23.44 * Math.PI / 180));      // where the sun is among the stars on that day, which says which stars are up
  const setSun = () => {
    const a = (day.hour - 12) * Math.PI / 12, c = Math.cos(DEC);
    land.sun = [-c * Math.sin(a), Math.sin(LAT) * Math.sin(DEC) + Math.cos(LAT) * c * Math.cos(a), -(Math.cos(LAT) * Math.sin(DEC) - Math.sin(LAT) * c * Math.cos(a))];
    const g = a + SUN_RA, cg = Math.cos(g), sg = Math.sin(g), cl = Math.cos(LAT), sl = Math.sin(LAT);
    land.heaven = [-sg, cl * cg, sl * cg, cg, cl * sg, sl * sg, 0, sl, -cl];      // the real sky as it stands over this latitude at this hour
  };
  setSun();

  if (coarse) land.detail = 0.6;   // a phone draws the fine rock nearer to you only

  // it opens high over the south edge, looking north across all of it
  const cam = { p: [mw * 0.5, 9500, mh * 1.12], yaw: 0, pitch: -0.62, v: [0, 0, 0] };
  // changing it loads the page again, and puts you back where you were
  let back = null;                                            // where he stood, if you were walking
  try { const at = JSON.parse(sessionStorage.getItem("untitled.at")); sessionStorage.removeItem("untitled.at"); if (at?.p?.length === 3 && [...at.p, at.yaw, at.pitch].every(Number.isFinite)) { Object.assign(cam, { p: at.p, yaw: at.yaw, pitch: at.pitch }); if (at.hour >= 0 && at.hour < 24) { day.hour = at.hour; day.going = at.going !== false; setSun(); } if (at.walk?.length === 3 && at.walk.every(Number.isFinite)) back = at.walk; } } catch { /* start from the top */ }
  $("detail").textContent = low ? "Detail: Low" : "Detail: High"; $("detail").hidden = false;
  $("detail").onclick = () => { try { localStorage.setItem("untitled.detail", low ? "high" : "low"); sessionStorage.setItem("untitled.at", JSON.stringify({ p: cam.p, yaw: cam.yaw, pitch: cam.pitch, hour: day.hour, going: day.going, walk: body.on ? [body.p[0], body.p[2], body.p[1] + 1.5] : null })); } catch { return; } location.reload(); };
  // the clock: drag it to any time, or stop it to keep the light you like
  let shown = ""; const showTime = () => {
    const m = Math.floor(day.hour * 60) % 1440, h = Math.floor(m / 60), text = `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; if (text === shown) return;
    shown = text; $("clock").textContent = text; $("hour").value = m; $("hour").setAttribute("aria-valuetext", text);
  };
  const showGoing = () => { $("going").textContent = day.going ? "Stop" : "Go"; $("going").setAttribute("aria-label", day.going ? "Stop time" : "Let time go on"); };
  $("hour").oninput = (e) => { day.hour = Math.min(23.99, e.target.value / 60); setSun(); showTime(); }; $("hour").onchange = () => { if (coarse) return; canvas.focus({ preventScroll: true }); };
  $("going").onclick = () => { day.going = !day.going; showGoing(); }; showTime(); showGoing(); $("day").hidden = false;

  // The person (body.js). F, or the button, puts him on the ground in the middle of the view, and F again lets you fly from where you are.
  // He is the one made in Blender (PERSON.md), in a version light enough for the game (person.js)
  const body = Body.make({ depth: land.depth, top: map.height, brush: land.brush }, Ragdoll, Person, him.moves); body.surfaceFlight = true; body.windSpeed = 3.2; let was = "", quiet = 0, dark = 0, told = false, looked = 0;
  const say = (t) => { $("say").textContent = t; $("say").hidden = false; clearTimeout(quiet); quiet = setTimeout(() => { $("say").hidden = true; }, 9000); };
  const tellHow = () => say(body.on ? (coarse ? "The stick walks, and runs pushed all the way. Up jumps, and in the air throws your parachute." : "W A S D to walk, Shift to run, Space to jump. In the air, Space throws your parachute. The wheel moves the camera in and out. F to fly, M for the map.") : (coarse ? "Drag to look. The stick flies." : "W A S D to fly, E and Q for up and down, Shift for fast. Click, then move the mouse to look. Esc frees it. F to walk, M for the map."));
  // The screen goes black by how hard his head is hit (Ric, 2026-12-30: "the screen should go black, it should depend on how hard you hit your head. death should
  // blackout as well"). A bump dims it for a moment; a harder one nearly blacks it out and takes longer to clear; from FAINTS up he is out, and it is all black for as long as he is
  // (body.js: 5 to 16 s, by the same blow). Dead is all black, then "You died", then the map to start again from ("after you die it says you died and shows the map to respawn"): at once if it was his head, and closing in over two seconds if not
  const BUMP = 3, FAINTS = 7; let veil = 0, clears = 1, struck = 0, gone = 0;      // metres a second his head loses in one blow
  const faint = (v) => { v = Math.round(v * 100) / 100; if (v !== dark) { dark = v; $("dark").style.opacity = v; $("dark").hidden = v === 0; } };
  const hurt = (dt) => {
    if (body.knock < struck) struck = 0;
    if (body.knock > struck) { struck = body.knock; const k = clamp((struck - BUMP) / (FAINTS - BUMP), 0, 1); if (k > 0) { veil = Math.max(veil, 0.2 + 0.7 * k); clears = 0.5 + 3 * k; } }      // clears: seconds until it is light again
    if (body.dead) {
      veil = struck >= FAINTS ? 1 : Math.min(1, veil + dt / 2); gone += dt; faint(veil);
      if (veil === 1 && gone > 1.2 && !told) { told = true; $("say").hidden = true; $("died").hidden = false; }
      if (told && gone > 4 && !chart.open) openMap(); return;
    }
    gone = 0; if (told) { told = false; $("died").hidden = true; }
    if (body.out > 0.01) { veil = 1; clears = 3; } else veil = Math.max(0, veil - dt / clears); faint(veil);
  };
  // Said once each: what he can do in the air is nowhere else to be found
  const tellAir = () => { const t = body.doing === "sky" ? (coarse ? "You turn to where you look. Push the stick a little to glide, all the way to dive. Hold Down to tuck, and push the stick to flip or spin. Up throws your parachute." : "You turn to where you look. W glides, S backs up, A and D slide. Hold Shift to tuck: with W or S you flip, with A or D you spin. Look straight down with W to dive, up with S to fall on your back. X holds a seated posture. Space throws your parachute.") : body.doing === "chute" ? (coarse ? "The stick is your two toggles: left or right pulls that side, down pulls both. Pull both just before you land." : "A and D pull the toggles; both flare. Shift with A or D pulls a front riser.") : ""; if (t && !body.chute?.bad && !tellAir.told?.has(t)) { (tellAir.told ||= new Set()).add(t); say(t); } };
  // his canopies, while you are already about: 2 to 3 MB each. Without one he can only throw another
  (async () => { for (const way of ["belly", "feet", "dive", "back"]) try { const c = await Person.canopy("person/", way, him.moves.info.openings?.[way]); land.wing(c); body.ready[way] = true; } catch (e) { console.warn("The parachute's " + way + " opening didn't load. " + e.message); } })();
  const showWalk = () => { $("walk").textContent = body.on ? "Fly" : "Walk"; $("walk").hidden = false; };
  const walkAt = (x, z, from) => { body.settle(clamp(x, 60, mw - 60), clamp(z, 60, mh - 60), cam.yaw, from); body.on = true; cam.v = [0, 0, 0]; cam.pitch = clamp(cam.pitch, -0.5, 0.3); showWalk(); };
  const swap = () => {
    if (body.on) { body.on = false; land.show(null); land.ahead = []; veil = gone = 0; faint(0); if (told) { told = false; $("died").hidden = true; } cam.v = [0, 0, 0]; }
    else { const d = land.ray(0.5, 0.5), at = map.hit([...cam.p], d); if (at && Math.hypot(...at.map((v, i) => v - cam.p[i])) < 40000) walkAt(at[0], at[2]); else walkAt(cam.p[0], cam.p[2], cam.p[1]); }
    showWalk(); tellHow();
  };
  $("walk").onclick = () => { swap(); if (!coarse) canvas.focus({ preventScroll: true }); }; showWalk();

  // The map from above (chart.js). M or the button opens it, a click puts him down there
  let held0 = false; const chart = Chart(map, $("chart"), (x, z) => { closeMap(true); veil = gone = 0; faint(0); walkAt(x, z); cam.pitch = -0.1; tellHow(); }, () => (body.on ? [body.p[0], body.p[2], body.yaw] : [cam.p[0], cam.p[2], cam.yaw]));
  const openMap = () => { held0 = document.pointerLockElement === canvas; if (held0) document.exitPointerLock(); free(null); keys.clear(); fast = false; push = [0, 0]; $("back").hidden = body.on && body.dead; chart.show(); };
  const closeMap = (picked) => { if (body.on && body.dead && picked !== true) return; chart.hide();      // dead, the only way out is to pick a place
    if (coarse) return; canvas.focus({ preventScroll: true }); if (held0) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* a click will do it */ } };
  $("map").onclick = openMap; $("map").hidden = false; $("back").onclick = closeMap;

  const startCanopy = () => { if (chart.open || body.dead || body.chute) return; if (body.canopyAt([cam.p[0],Math.max(cam.p[1],map.height(cam.p[0],cam.p[2])+150),cam.p[2]],cam.yaw)) { showWalk(); say("A and D pull the toggles; both flare. Shift with A or D pulls a front riser. F returns to the flying camera."); } else say("The canopy is still loading."); };
  $("canopy").onclick = () => { startCanopy(); if (!coarse) canvas.focus({ preventScroll: true }); };      // or the next Space presses the button again
  $("canopy").hidden = false;
  Faults.force = Faults.KINDS.find((k) => k === new URLSearchParams(location.search).get("fault")) || null;      // ?fault=twists: every throw goes wrong that way, to look at one
  const keys = new Set(), FLY = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "KeyX", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.matches?.("a,button") && e.code === "Space") || (e.target.matches?.("input") && e.code.startsWith("Arrow"))) return;
    if (e.code === "KeyM" && !e.repeat) { if (chart.open) closeMap(); else openMap(); return; }
    if (chart.open) { if (e.code === "Escape") closeMap(); return; }
    if (e.code === "KeyF" && !e.repeat) { swap(); return; }
    if (e.code === "KeyC" && !e.repeat && body.on) { body.throw(); return; }      // his parachute, the moment it is pressed
    if (e.code === "KeyO" && !e.repeat) { startCanopy(); return; }
    if (e.code === "Space" && !e.repeat && body.on && !body.grounded) body.throw();      // in the air Space is his parachute, and on the ground a jump (Ric, 2026-12-30: "if your in the air you can deploy it"). C still does it too
    if (FLY.includes(e.code)) { keys.add(e.code); e.preventDefault(); }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  let fast = false; for (const t of ["keydown", "keyup", "pointermove"]) addEventListener(t, (e) => { fast = e.shiftKey; });
  // Falling, Shift is his tuck (Ric, 2026-12-30: "It has to use like shift. Q doesn't work"). Pressed in the air only: he may have run off the edge with it held
  let curl = false; addEventListener("keydown", (e) => { if (e.key === "Shift" && !e.repeat && body.on && !body.grounded) curl = true; }); addEventListener("keyup", (e) => { if (e.key === "Shift") curl = false; });
  addEventListener("blur", () => { keys.clear(); fast = curl = false; });
  for (const b of document.querySelectorAll("[data-k]")) {
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); keys.add(b.dataset.k); };
    b.onpointerup = b.onpointercancel = () => keys.delete(b.dataset.k); b.oncontextmenu = (e) => e.preventDefault();
  }

  // The mouse looks round as in a first-person game (Ric, 2026-12-29): click once and it is held, move right to turn right,
  // Esc lets it go. Some browsers won't hold a mouse (the Claude app's pane is one): there it turns with the pointer
  // instead, and goes on turning while the pointer is near an edge. A finger drags the view along with it
  const turn = (x, y) => { cam.yaw += clamp(x, -250, 250) * 0.0022; cam.pitch = clamp(cam.pitch - clamp(y, -250, 250) * 0.0022, -1.55, 1.55); };
  // Now and then a browser reports one huge move that never happened, mostly backwards, and the view bounced (Ric, 2026-12-29). So a move far bigger than
  // the last few waits for the next: a real flick goes on the same way, and then both count; a false one stands alone and is dropped
  let usual = 0, odd = null;
  const steady = (x, y) => {
    const size = Math.hypot(x, y), big = size > 100 && size > usual * 5;
    if (odd) { const o = odd; odd = null; if (size > o.size * 0.25 && x * o.x + y * o.y > 0.5 * size * o.size) { turn(o.x, o.y); turn(x, y); usual = size; return; } }
    if (big) { odd = { x, y, size }; return; }
    usual += (size - usual) * 0.3; turn(x, y);
  };
  const locked = () => document.pointerLockElement === canvas; let loose = null, edge = [0, 0];      // loose: where the pointer was, when it can't be held
  const free = (at) => { loose = at; edge = [0, 0]; canvas.classList.toggle("looking", !!at); };
  const near = (v) => (v < 0.12 ? v / 0.12 - 1 : v > 0.88 ? (v - 0.88) / 0.12 : 0);
  document.addEventListener("mousemove", (e) => {
    if (locked()) return steady(e.movementX, e.movementY);
    if (!loose) return;
    if (loose.x !== undefined) steady(e.clientX - loose.x, e.clientY - loose.y);
    loose = { x: e.clientX, y: e.clientY }; edge = e.target === canvas ? [near(e.clientX / innerWidth), near(e.clientY / innerHeight)] : [0, 0];
  });
  document.documentElement.addEventListener("mouseleave", () => { edge = [0, 0]; if (loose) loose = {}; });
  document.addEventListener("pointerlockchange", () => { if (locked()) free(null); });
  addEventListener("keydown", (e) => { if (e.code === "Escape") free(null); }); addEventListener("blur", () => free(null));
  canvas.addEventListener("click", (e) => {
    if (e.pointerType !== "mouse" || locked()) return;
    const no = () => { if (!locked()) free({ x: e.clientX, y: e.clientY }); };
    // asked for the mouse's own movement first, before Windows speeds it up: that way has fewer false moves. Not every browser has it
    const plain = () => { try { const p = canvas.requestPointerLock(); if (p?.catch) p.catch(no); } catch { no(); } };
    if (!canvas.requestPointerLock) return no();
    try { const p = canvas.requestPointerLock({ unadjustedMovement: true }); if (p?.catch) p.catch((err) => (err.name === "NotSupportedError" ? plain() : no())); } catch { plain(); }
  });
  document.addEventListener("pointerlockerror", () => { if (!loose) free({}); });
  let held = null;
  canvas.addEventListener("pointerdown", (e) => { canvas.focus({ preventScroll: true }); if (held || e.pointerType === "mouse") return;
    canvas.setPointerCapture(e.pointerId); held = { id: e.pointerId, x: e.clientX, y: e.clientY }; });
  canvas.addEventListener("pointermove", (e) => {
    if (held?.id !== e.pointerId) return;
    cam.yaw -= (e.clientX - held.x) * 0.0032; cam.pitch = clamp(cam.pitch + (e.clientY - held.y) * 0.0032, -1.55, 1.55); held.x = e.clientX; held.y = e.clientY;
  });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, (e) => { if (held?.id === e.pointerId) held = null; });
  // scrolling moves toward whatever is under the pointer, or in the middle while the mouse is looking round
  canvas.addEventListener("wheel", (e) => {
    e.preventDefault(); if (body.on) { body.back(Math.exp(clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) / 900)); return; }
    const d = locked() || loose ? land.ray(0.5, 0.5) : land.ray(e.clientX / innerWidth, e.clientY / innerHeight), at = map.hit([...cam.p], d), far = at ? Math.hypot(...[0, 1, 2].map((i) => at[i] - cam.p[i])) : 1500;
    const step = (clamp(-e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) / 1000) * Math.max(far, 40) * 3.2; for (let i = 0; i < 3; i++) cam.v[i] += d[i] * step;
  }, { passive: false });
  const stick = $("stick"), knob = stick.firstElementChild; let push = [0, 0];
  const lean = (e) => { const r = stick.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46, l = Math.max(1, Math.hypot(x, y)); push = [x / l, y / l]; knob.style.transform = `translate(${push[0] * 40}px,${push[1] * 40}px)`; };
  stick.onpointerdown = (e) => { stick.setPointerCapture(e.pointerId); lean(e); }; stick.onpointermove = (e) => { if (stick.hasPointerCapture(e.pointerId)) lean(e); };
  stick.onpointerup = stick.onpointercancel = () => { push = [0, 0]; knob.style.transform = ""; };

  const best = Math.min(devicePixelRatio || 1, coarse ? (low ? 1.4 : 1.75) : 2); const late = low ? 0.0195 : coarse ? 0.024 : 0.042, early = low ? 0.0175 : coarse ? 0.0205 : 0.040;      // a phone on High gives up sharpness before it gives up smoothness
  // Under his canopy there are two controls and no more, his two toggles (Ric, 2026-12-30: "there should only really be two controls like a real parachute"). On a phone the stick is both
  // A key can't be pulled halfway, so one alone pulls as far as his chest, an ordinary turn; both together go right down, which is what a landing wants. The stick goes the whole way on either
  const TURNS = 0.62;
  const toggles = (k) => { const L = fast ? 0 : k("KeyA", "ArrowLeft"), R = fast ? 0 : k("KeyD", "ArrowRight"), far = L && R ? 1 : TURNS, down = Math.max(0, push[1]); return [Math.max(L * far, Math.min(1, down + Math.max(0, -push[0]))), Math.max(R * far, Math.min(1, down + Math.max(0, push[0])))]; };
  // The dust he raises and what is heard (dust.js, sound.js). Both only watch him. Sound is on unless it was turned off
  const heard = (() => { try { return localStorage.getItem("untitled.sound") !== "off"; } catch { return true; } })(), sound = Sound.make(heard), dust = Dust.make(), eyes = Dust.watcher(), ears = Cues.watcher(); land.dust = dust;
  const showSound = () => { $("sound").textContent = sound.on ? "Sound: on" : "Sound: off"; }; showSound(); $("sound").hidden = false;
  $("sound").onclick = () => { sound.set(!sound.on); showSound(); try { localStorage.setItem("untitled.sound", sound.on ? "on" : "off"); } catch { /* it is only not remembered */ } if (!coarse) canvas.focus({ preventScroll: true }); };
  for (const t of ["pointerdown", "pointerup", "keydown"]) addEventListener(t, (e) => { if (e.target !== $("sound")) sound.wake(); }, { passive: true }); document.addEventListener("visibilitychange", () => sound.rest(document.hidden));
  let ground = 1, asked = 0, color, up = [0, 1, 0];                                 // how loose it is under him: asked for as he steps, and four times a second as he slides
  const senses = (dt, t) => {
    const wind = [body.wind[0] * body.windSpeed, 0, body.wind[1] * body.windSpeed]; let air = body.windSpeed, slide = 0, over = cam.p[1] - map.height(cam.p[0], cam.p[2]);
    if (body.on) {
      const all = eyes.watch(body, dt), v = body.v, g = body.p[1] - map.height(body.p[0], body.p[2]); over = Math.max(0, g); if (body.flying) air = Math.hypot(v[0] - wind[0], v[1], v[2] - wind[2]);
      const drags = body.doing === "slide" || (body.doing === "fall" && body.speed > 0.8 && land.depth(body.p[0], body.p[1] - 0.45, body.p[2]) > 0); if (drags) slide = body.speed; asked -= dt; if (all.length || (drags && asked <= 0)) { asked = 0.25; up = body.flying ? [0, 1, 0] : [...body.up]; ground = land.looseAt(body.p[0], body.p[1], body.p[2], up); color = land.tintAt(body.p[0], body.p[1], body.p[2]); }
      for (const e of all) { if (e.kind === "hit") e.at[1] = land.depth(e.at[0], e.at[1] - 0.9, e.at[2]) > 0 ? e.at[1] - 0.25 : e.at[1]; dust.add(e, ground, v, up, color); if (e.kind !== "push") sound.event(e, ground); else if (e.dig > 0.15) sound.play("dirt", 0.14 * e.dig * ground, { rate: 1.25 }); }      // a foot that digs in is heard as it goes
      if (drags) dust.drag([body.p[0], body.p[1] - (body.flying ? 0.22 : 0), body.p[2]], slide, ground, v, dt, up, color);
    } else { eyes.forget(); air = body.windSpeed + Math.min(14, Math.hypot(...cam.v) * 0.02); }
    for (const [name, loud, rate] of ears.watch(body, dt)) sound.play(name, loud, { rate });      // his parachute (cues.js)
    dust.step(dt, wind); sound.frame(t, { air: chart.open ? 0 : air, over, slide: chart.open ? 0 : slide, loose: ground, dull: body.on && body.dead ? 1 : veil });
  };
  let follow = 0;                                            // how far the wing has turned that the view has still to come round
  let scale = best, slow = 0, quick = 0, before = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const real = (now - before) / 1000, dt = Math.min(0.05, real); before = now;
    // under about 24 frames a second for a while it draws fewer pixels, and goes back up once there is time to spare
    // (not under 30: some browsers hold a page at 30 on purpose). Low asks for 60. New rock arriving is not counted.
    if (real < 0.5 && !land.waiting) { slow = slow * 0.97 + (real > late ? 0.03 : 0); quick = real < early ? quick + real : Math.min(quick, Math.max(-20, quick - 0.3)); }
    if (slow > 0.7 && scale > 0.75) { scale = Math.max(0.75, scale * 0.88); slow = 0; quick = -20; }
    if (quick > 3 && scale < best) { scale = Math.min(best, scale / 0.88); quick = 0; }
    const cw = Math.round(innerWidth * scale), ch = Math.round(innerHeight * scale); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    if (loose && (edge[0] || edge[1])) turn(edge[0] * dt * 900, edge[1] * dt * 600);
    const k = (...c) => (c.some((v) => keys.has(v)) ? 1 : 0), cp = Math.cos(cam.pitch), f = [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp], r = [Math.cos(cam.yaw), 0, Math.sin(cam.yaw)];
    const go = k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown") - push[1], across = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft") + push[0], up = k("KeyE", "Space") - k("KeyQ");
    let look = f, wide = 1.05;
    if (body.on) {                                                         // on the level, whichever way he looks up or down
      const l = Math.hypot(go, across), steep = body.doing === "sky" && !coarse ? (go > 0 && cam.pitch < -1) || (go < 0 && cam.pitch > 0.35) : null, s = l > 0.05 ? ((steep ?? fast) || (coarse && l > 0.92) ? Body.RUN : Body.WALK) / Math.max(l, coarse ? 0.01 : 1) : 0, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
      body.risers = fast ? [k("KeyA","ArrowLeft"),k("KeyD","ArrowRight")] : [0,0]; body.sit = keys.has("KeyX"); body.density = Air.density(body.flying?body.p[1]:cam.p[1]);
      body.step(dt, [(sy * go + cy * across) * s, (sy * across - cy * go) * s], (keys.has("Space") && body.grounded) || keys.has("KeyE"), cam.yaw, toggles(k), curl || keys.has("KeyQ")); follow += body.turned; const swung = follow * (1 - Math.exp(-dt * 2.6)); follow -= swung; cam.yaw += swung; hurt(dt); if (body.doing !== was) { was = body.doing; tellAir(); } const wrong = body.chute?.fault; if (wrong && wrong !== tellAir.wrong && !wrong.over && body.chute.t > 2.6) { tellAir.wrong = wrong; say(Faults.tells(wrong, coarse)); } if (body.rough > 0.35 && !tellAir.rough) { tellAir.rough = true; say("Rough air: the wind breaks up behind cliffs, and it can fold your canopy. Get out into the open."); } if ((looked += dt) > 0.2) { looked = 0; land.ahead = body.ahead(cam.yaw); } const at = body.eye(dt, cam.yaw, cam.pitch); cam.p = at.p; look = at.f; wide = at.fov || 1.05;
      land.show(body);
    } else {
    // slow near the ground, quick high up
    const pace = clamp((cam.p[1] - map.height(cam.p[0], cam.p[2])) * 0.9, 7, 2600) * (fast ? 4 : 1), ease = 1 - Math.exp(-dt * 6);
    for (let i = 0; i < 3; i++) { cam.v[i] += ((f[i] * go + r[i] * across + (i === 1 ? up : 0)) * pace - cam.v[i]) * ease; cam.p[i] += cam.v[i] * dt; }
    cam.p[0] = clamp(cam.p[0], -mw * 0.5, mw * 1.5); cam.p[2] = clamp(cam.p[2], -mh * 0.5, mh * 1.5); cam.p[1] = Math.min(cam.p[1], 30000);
    if (cam.p[1] < map.height(cam.p[0], cam.p[2]) + 60) cam.p[1] = land.clear(cam.p);      // rock is solid
    }
    if (day.going) { day.hour = (day.hour + dt * (land.sun[1] > -0.12 ? DAY : NIGHT)) % 24; setSun(); showTime(); }
    senses(dt, now / 1000); land.camera(cam.p, look, wide); land.draw(now / 1000);
  }
  if (back) walkAt(...back); tellHow();
  $("wait").hidden = true; canvas.focus();
  requestAnimationFrame(frame);
  window.UNTITLED = { map, land, cam, day, setSun, body, walkAt, sound };                        // for the console
})();
