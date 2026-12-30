/* The editor: fly freely round the map. land.js draws it; this file is only the camera.
   Nothing is marked on the map and there are no tools: Ric asked for flying and nothing else (2026-12-29:
   "dont mark climbs or highlines dont do anything you werent told to do"). */
"use strict";
(async () => {
  const $ = (id) => document.getElementById(id), canvas = $("view");
  let map, land;
  // Low or High. Low is held to 60 frames a second (Ric, 2026-12-29: "we are aiming for on low 60fps"); a phone starts on it
  const kept = (() => { try { return localStorage.getItem("untitled.detail"); } catch { return null; } })(), coarse = matchMedia("(pointer:coarse)").matches, low = kept ? kept === "low" : coarse;
  try {
    const [m, skins] = await Promise.all([loadMap("maps/moab/"), loadSkins("textures/")]);
    map = m; land = makeLand(canvas, map, skins, low, coarse);
  } catch (e) {
    $("step").textContent = "The map didn't load. " + e.message; console.error(e); return;
  }
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), [mw, mh] = map.size;
  $("credit").prepend(map.info.credit + " ");                  // OpenStreetMap has to be credited wherever its roads show

  // The day. The sun goes over as it does here in early October: up a little south of east, down a little south of west. The
  // moon is always full and straight across from it. Daylight lasts about half an hour and the dark about ten minutes
  const LAT = 38.5 * Math.PI / 180, DEC = -6 * Math.PI / 180, DAY = 12.6 / 1900, NIGHT = 11.4 / 600;       // hours a second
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
  try { const at = JSON.parse(sessionStorage.getItem("untitled.at")); sessionStorage.removeItem("untitled.at"); if (at?.p?.length === 3 && [...at.p, at.yaw, at.pitch].every(Number.isFinite)) { Object.assign(cam, { p: at.p, yaw: at.yaw, pitch: at.pitch }); if (at.hour >= 0 && at.hour < 24) { day.hour = at.hour; day.going = at.going !== false; setSun(); } } } catch { /* start from the top */ }
  $("detail").textContent = low ? "Detail: Low" : "Detail: High"; $("detail").hidden = false;
  $("detail").onclick = () => { try { localStorage.setItem("untitled.detail", low ? "high" : "low"); sessionStorage.setItem("untitled.at", JSON.stringify({ p: cam.p, yaw: cam.yaw, pitch: cam.pitch, hour: day.hour, going: day.going })); } catch { return; } location.reload(); };
  // the clock: drag it to any time, or stop it to keep the light you like
  let shown = ""; const showTime = () => {
    const m = Math.floor(day.hour * 60) % 1440, h = Math.floor(m / 60), text = `${h % 12 || 12}:${String(m % 60).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`; if (text === shown) return;
    shown = text; $("clock").textContent = text; $("hour").value = m; $("hour").setAttribute("aria-valuetext", text);
  };
  const showGoing = () => { $("going").textContent = day.going ? "Stop" : "Go"; $("going").setAttribute("aria-label", day.going ? "Stop time" : "Let time go on"); };
  $("hour").oninput = (e) => { day.hour = Math.min(23.99, e.target.value / 60); setSun(); showTime(); }; $("hour").onchange = () => { if (coarse) return; canvas.focus({ preventScroll: true }); };
  $("going").onclick = () => { day.going = !day.going; showGoing(); }; showTime(); showGoing(); $("day").hidden = false;

  const keys = new Set(), FLY = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.matches?.("a,button") && e.code === "Space") || (e.target.matches?.("input") && e.code.startsWith("Arrow"))) return;
    if (FLY.includes(e.code)) { keys.add(e.code); e.preventDefault(); }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  let fast = false; for (const t of ["keydown", "keyup", "pointermove"]) addEventListener(t, (e) => { fast = e.shiftKey; });
  addEventListener("blur", () => { keys.clear(); fast = false; });
  for (const b of document.querySelectorAll("[data-k]")) {
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); keys.add(b.dataset.k); };
    b.onpointerup = b.onpointercancel = () => keys.delete(b.dataset.k); b.oncontextmenu = (e) => e.preventDefault();
  }

  // The mouse looks round as in a first-person game (Ric, 2026-12-29): click once and it is held, move right to turn right,
  // Esc lets it go. Some browsers won't hold a mouse (the Claude app's pane is one): there it turns with the pointer
  // instead, and goes on turning while the pointer is near an edge. A finger drags the view along with it
  const turn = (x, y) => { cam.yaw += clamp(x, -250, 250) * 0.0022; cam.pitch = clamp(cam.pitch - clamp(y, -250, 250) * 0.0022, -1.55, 1.55); };
  const locked = () => document.pointerLockElement === canvas; let loose = null, edge = [0, 0];      // loose: where the pointer was, when it can't be held
  const free = (at) => { loose = at; edge = [0, 0]; canvas.classList.toggle("looking", !!at); };
  const near = (v) => (v < 0.12 ? v / 0.12 - 1 : v > 0.88 ? (v - 0.88) / 0.12 : 0);
  document.addEventListener("mousemove", (e) => {
    if (locked()) return turn(e.movementX, e.movementY);
    if (!loose) return;
    if (loose.x !== undefined) turn(e.clientX - loose.x, e.clientY - loose.y);
    loose = { x: e.clientX, y: e.clientY }; edge = e.target === canvas ? [near(e.clientX / innerWidth), near(e.clientY / innerHeight)] : [0, 0];
  });
  document.documentElement.addEventListener("mouseleave", () => { edge = [0, 0]; if (loose) loose = {}; });
  document.addEventListener("pointerlockchange", () => { if (locked()) free(null); });
  addEventListener("keydown", (e) => { if (e.code === "Escape") free(null); }); addEventListener("blur", () => free(null));
  canvas.addEventListener("click", (e) => {
    if (e.pointerType !== "mouse" || locked()) return;
    const no = () => { if (!locked()) free({ x: e.clientX, y: e.clientY }); };
    try { const p = canvas.requestPointerLock?.(); if (p?.catch) p.catch(no); else if (!canvas.requestPointerLock) no(); } catch { no(); }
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
    e.preventDefault();
    const d = locked() || loose ? land.ray(0.5, 0.5) : land.ray(e.clientX / innerWidth, e.clientY / innerHeight), at = map.hit([...cam.p], d), far = at ? Math.hypot(...[0, 1, 2].map((i) => at[i] - cam.p[i])) : 1500;
    const step = (clamp(-e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) / 1000) * Math.max(far, 40) * 3.2; for (let i = 0; i < 3; i++) cam.v[i] += d[i] * step;
  }, { passive: false });
  const stick = $("stick"), knob = stick.firstElementChild; let push = [0, 0];
  const lean = (e) => { const r = stick.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / 46, y = (e.clientY - r.top - r.height / 2) / 46, l = Math.max(1, Math.hypot(x, y)); push = [x / l, y / l]; knob.style.transform = `translate(${push[0] * 40}px,${push[1] * 40}px)`; };
  stick.onpointerdown = (e) => { stick.setPointerCapture(e.pointerId); lean(e); }; stick.onpointermove = (e) => { if (stick.hasPointerCapture(e.pointerId)) lean(e); };
  stick.onpointerup = stick.onpointercancel = () => { push = [0, 0]; knob.style.transform = ""; };

  const best = Math.min(devicePixelRatio || 1, coarse ? (low ? 1.4 : 1.75) : 2); const late = low ? 0.0195 : coarse ? 0.024 : 0.042, early = low ? 0.0175 : coarse ? 0.0205 : 0.040;      // a phone on High gives up sharpness before it gives up smoothness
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
    // slow near the ground, quick high up
    const pace = clamp((cam.p[1] - map.height(cam.p[0], cam.p[2])) * 0.9, 7, 2600) * (fast ? 4 : 1), ease = 1 - Math.exp(-dt * 6);
    for (let i = 0; i < 3; i++) { cam.v[i] += ((f[i] * go + r[i] * across + (i === 1 ? up : 0)) * pace - cam.v[i]) * ease; cam.p[i] += cam.v[i] * dt; }
    cam.p[0] = clamp(cam.p[0], -mw * 0.5, mw * 1.5); cam.p[2] = clamp(cam.p[2], -mh * 0.5, mh * 1.5); cam.p[1] = Math.min(cam.p[1], 30000);
    if (cam.p[1] < map.height(cam.p[0], cam.p[2]) + 60) cam.p[1] = land.clear(cam.p);      // rock is solid
    if (day.going) { day.hour = (day.hour + dt * (land.sun[1] > -0.12 ? DAY : NIGHT)) % 24; setSun(); showTime(); }
    land.camera(cam.p, f, 1.05); land.draw(now / 1000);
  }
  $("say").textContent = matchMedia("(pointer:coarse)").matches ? "Drag to look. The stick flies." : "W A S D to fly, E and Q for up and down, Shift for fast. Click, then move the mouse to look. Esc frees it.";
  $("say").hidden = false; setTimeout(() => { $("say").hidden = true; }, 9000);
  $("wait").hidden = true; canvas.focus();
  requestAnimationFrame(frame);
  window.UNTITLED = { map, land, cam, day, setSun };                        // for the console
})();
