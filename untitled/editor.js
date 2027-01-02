/* The editor: fly freely round the map. land.js draws it; this file is only the camera.
   Nothing is marked on the land and there are no tools (real places are named on the map from above, chart.js): Ric asked for flying and nothing else (2026-12-29:
   "dont mark climbs or highlines dont do anything you werent told to do"). */
"use strict";
(async () => {
  const $ = (id) => document.getElementById(id), canvas = $("view"), mine = document.currentScript?.src.match(/\?v=(\d+)/)?.[1];
  // A browser can keep an old page and still be sent today's scripts: the web server takes no notice of ?v=. The old page lacks what they ask for (2027-01-01, Ric's phone: no "bar"). So when loading fails, a fresh
  // copy of the page is fetched, past the browser's store, and if it names another version the page loads again. Once a minute at most, or it could go round for good
  const outdated = async () => {
    try {
      if (!mine || Date.now() - (+sessionStorage.getItem("untitled.outdated") || 0) < 60000) return false;
      const r = await fetch(location.href, { cache: "reload" }), now = r.ok && (await r.text()).match(/editor\.js\?v=(\d+)/)?.[1];
      if (!now || now === mine) return false;
      sessionStorage.setItem("untitled.outdated", Date.now()); location.reload(); return true;
    } catch { return false; }
  };
  if (typeof missing !== "undefined" && missing) return;      // index.html has said so
  let map, land, him, packed, paint;      // packed: what he wears and flies, still to be made ready
  // Low or High. Low is held to 60 frames a second (Ric, 2026-12-29: "we are aiming for on low 60fps"); a phone starts on it
  const kept = (() => { try { return localStorage.getItem("untitled.detail"); } catch { return null; } })(), coarse = matchMedia("(pointer:coarse)").matches;
  // How much the computer is asked to do (QUALITY in land.js). Until someone picks, it goes by what the graphics card calls itself: one built into the processor starts on Low, none at all on Lowest
  const guess = () => { if (coarse) return "low"; try { const g = document.createElement("canvas").getContext("webgl2"), x = g?.getExtension("WEBGL_debug_renderer_info"), n = String(g?.getParameter(x ? x.UNMASKED_RENDERER_WEBGL : g.RENDERER) || ""); g?.getExtension("WEBGL_lose_context")?.loseContext(); return /swiftshader|llvmpipe|basic render|software/i.test(n) ? "lowest" : /intel(?!.*arc)|radeon\(tm\) (vega|graphics)|radeon graphics|mali|adreno|powervr/i.test(n) ? "low" : "high"; } catch { return "high"; } };
  const level = Object.hasOwn(QUALITY, kept || "") ? kept : guess(), quality = QUALITY[level], low = quality.low;
  const crisp = (() => { try { const v = +localStorage.getItem("untitled.crisp"); return v >= 0.5 && v <= 1 ? v : 1; } catch { return 1; } })();      // the share of its dots he has asked for
  let lost = false; const bar = (f) => { $("bar").style.transform = `scaleX(${f})`; $("bar").parentElement.setAttribute("aria-valuenow", Math.round(f * 100)); };
  try {
    // how much has come, of all the files' sizes together. When files change, change SIZE: too small and it waits at 99, too big and it jumps at the end
    const SIZE = 54.3e6; let come = 0, last = -1;      // lost: a file never came. What is still coming mustn't write over that
    // The files are the first 45, the shaders the next 45, and the last 10 are him and his canopies (ready(), below). The first time, and after any change to a shader, those take most of a minute, and with only the files
    // counted it looked frozen (Ric, 2026-12-30: "sometimes my browser frezes at 54%")
    const opened = openLand(canvas, quality, coarse), began = performance.now();              // its shaders are made while the files come
    const show = (m) => { const p = Math.floor(45 * Math.min(1, come / SIZE) + 45 * m), slow = m < 1 && performance.now() - began > 4000, t = `Loading the map ${p}%` + (slow ? ". Getting the graphics ready: the first time can take a minute" : ""); if (t !== last) { last = t; $("step").textContent = t; bar(p / 100); } };
    const got = (n) => { come += n; if (!lost) show(opened.made()); }; got(0);
    const [m, skins, [guy, kit, sewn]] = await Promise.all([loadMap("maps/moab/", got), loadSkins("textures/", got), Person.load("person/", got).then((g) => Promise.all([g,      // without the skydiving rig, or one of his canopies, there is still a map
      Person.sky("person/", g.guy, got).catch((e) => console.warn("The skydiving rig didn't load: " + e.message)),
      Promise.all(["belly", "feet", "dive", "back"].map((way) => Person.canopy("person/", way, g.moves.info.openings?.[way], got).catch((e) => console.warn("The parachute's " + way + " opening didn't load. " + e.message))))]))]);
    come = SIZE; await opened.ready(show);
    $("step").textContent = "Loading the map 90%"; await new Promise((r) => setTimeout(r, 30));      // let it show: building the land holds the page still for a moment
    map = m; land = makeLand(canvas, map, skins, quality, coarse, opened); land.dress(guy); him = guy; paint = opened.state; packed = { kit, sewn: sewn.filter(Boolean) };
  } catch (e) {
    lost = true; console.error(e); if (await outdated()) { $("step").textContent = "The game has been updated. Loading it again"; return; }
    $("step").textContent = "The map didn't load. " + e.message; return;
  }
  bar(0.9);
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
  const again = () => { try { sessionStorage.setItem("untitled.at", JSON.stringify({ p: cam.p, yaw: cam.yaw, pitch: cam.pitch, hour: day.hour, going: day.going, walk: body.on ? [body.p[0], body.p[2], body.p[1] + 1.5] : null })); } catch { /* it starts from the top */ } location.reload(); };
  const panel = (on) => { $("settings").hidden = !on; $("detail").setAttribute("aria-expanded", on); if (on) { if (document.pointerLockElement) document.exitPointerLock(); $("settings").querySelector("input:checked")?.focus(); } else if (!coarse) canvas.focus({ preventScroll: true }); };
  $("detail").textContent = "Settings"; $("detail").hidden = false; $("detail").onclick = () => panel($("settings").hidden); $("shut").onclick = () => panel(false);
  for (const [id, q] of Object.entries(QUALITY)) {
    const l = document.createElement("label"), i = document.createElement("input"), n = document.createElement("b"), d = document.createElement("span"); i.type = "radio"; i.name = "quality"; i.value = id; i.checked = id === level; n.textContent = q.name; d.textContent = q.about; l.append(i, n, d); $("levels").append(l);
  }
  $("crisp").value = String(crisp); $("fast").checked = (() => { try { return localStorage.getItem("untitled.fps") !== "off"; } catch { return true; } })(); $("fps").hidden = !$("fast").checked;
  $("fast").onchange = () => { $("fps").hidden = !$("fast").checked; try { localStorage.setItem("untitled.fps", $("fast").checked ? "on" : "off"); } catch { /* only not remembered */ } };
  const differs = () => { const q = $("levels").querySelector("input:checked")?.value; $("apply").disabled = q === level && +$("crisp").value === crisp; }; $("settings").onchange = differs; differs();
  $("apply").onclick = () => { try { localStorage.setItem("untitled.detail", $("levels").querySelector("input:checked").value); localStorage.setItem("untitled.crisp", $("crisp").value); } catch { return; } again(); };      // the shaders differ, so the page is loaded again, and puts you back where you were
  $("settings").onkeydown = (e) => { if (e.code === "Escape") panel(false); e.stopPropagation(); };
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
  const body = Body.make({ depth: land.depth, top: map.height, brush: land.brush }, Ragdoll, Person, him.moves); body.surfaceFlight = body.unstows = body.takes = true; body.wind = null; let was = "", quiet = 0, dark = 0, told = false, looked = 0;
  const say = (t) => { $("say").textContent = t; $("say").hidden = false; clearTimeout(quiet); quiet = setTimeout(() => { $("say").hidden = true; }, 9000); };
  const tellHow = () => { $("grab").hidden = !body.on; say(body.on ? (coarse ? "The stick walks, and runs pushed all the way. Jump jumps. In the air that button is Deploy, which throws your pilot chute. Pilot takes it in your hand, or puts it away." : "W A S D to walk, Shift to run, Space to jump. In the air, Space throws your pilot chute. E takes it in your hand, or puts it away. The wheel moves the camera in and out. F to fly, M for the map.") : (coarse ? "Drag to look. The stick flies." : "W A S D to fly, E and Q for up and down, Shift for fast. Click, then move the mouse to look. Esc frees it. F to walk, M for the map.")); };
  // The screen goes black by how hard his head is hit (Ric, 2026-12-30: "the screen should go black, it should depend on how hard you hit your head. death should
  // blackout as well"). A bump dims it for a moment; a harder one nearly blacks it out and takes longer to clear; from FAINTS up he is out, and it is all black for as long as he is
  // (body.js: 5 to 16 s, by the same blow). Dead is all black, then "You died", then the map to start again from ("after you die it says you died and shows the map to respawn"): at once if it was his head, and closing in over two seconds if not
  const BUMP = 3, FAINTS = 7; let veil = 0, clears = 1, struck = 0, gone = 0;      // metres a second his head loses in one blow
  const faint = (v) => { v = Math.round(v * 100) / 100; if (v !== dark) { dark = v; $("dark").style.opacity = v; $("dark").hidden = v === 0; } };
  const LIMB = { foot: "foot", calf: "shin", thigh: "thigh", hand: "wrist", lowerarm: "forearm", upperarm: "upper arm" }, told_ = (l) => { const n = l.map((b) => `${b.endsWith("_l") ? "left" : "right"} ${LIMB[b.slice(0, -2)]}`); return n.length > 1 ? n.slice(0, -1).join(", ") + " and " + n.at(-1) : n[0]; }; let broke = 0;
  const hurt = (dt) => {
    if (body.broken.length < broke) broke = 0; if (body.broken.length > broke && !body.dead) { broke = body.broken.length; say(`You broke your ${told_(body.broken)}.`); }      // Ric, 2026-12-30: "and broke your foot?"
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
  const tellAir = () => { const t = body.sky.auto > 0 ? "" : body.doing === "sky" && body.sky.let_.cut && !body.sky.let_.reserve ? (coarse ? "The main is gone. Tap Reserve." : "The main is gone. Space pulls the reserve.") : body.doing === "sky" ? (coarse ? "The stick turns you left and right. Push it forward for a moment to lie on your front, or hold it there to flip; pull it back to go backward. Hold Track to glide, and push the stick all the way with it to dive. Hold Tuck to curl up. Deploy throws your pilot chute." : "A and D turn you. Tap W to lean on to your front, or hold it to flip; S goes backward. Hold Shift to track, and look straight down with it to dive. Caps Lock tucks. Q and E roll you. X holds a seated posture. Space throws your pilot chute.") : body.doing === "chute" ? (body.chute.let === undefined ? (coarse ? "The stick pulls your back risers, and both stall it. Tap Take the toggles to fly with those." : "A and D pull your back risers, and both stall it. E takes your toggles off, to fly with those.") : coarse ? "The stick is your two toggles: left or right pulls that side, down pulls both. Halfway between, down and to one side, dives. Pull both just before you land." : "A and D pull your toggles; both flare. Add S to pull one all the way and dive. Shift with A or D pulls a front riser.") + (!body.chute.reserve && body.torn.length ? " It's ripped, so it comes down faster." : "") + (body.sky.kit === "sky" && !body.chute.reserve ? (body.sky.rsl ? (coarse ? " Cut away lets this canopy go, and it pulls the reserve for you." : " C cuts this canopy away, and the line on it pulls the reserve. R unhooks that line, and then Space pulls it.") : coarse ? " Cut away lets this canopy go; Reserve then pulls the reserve." : " C cuts this canopy away; Space then pulls the reserve.") : "") : ""; if (t && !body.chute?.bad && !tellAir.told?.has(t)) { (tellAir.told ||= new Set()).add(t); say(t); } };
  // The skydiving rig (cutaway.js) is on him when he leaves the plane (plane-page.js), and wherever he is put down with ?rig=sky
  const KIT = new URLSearchParams(location.search).get("rig") === "sky" ? "sky" : "base"; body.sky.kit = KIT;
  /* Him and every canopy, made and drawn once behind the loading screen (Ric, 2026-12-31: "make it load the person and the chute in the loading screen so it stops freezing when i jump of go to person mode for the
     first time"). The card only finishes a shader the first time something is drawn with it, and holds the page still for seconds while it does. A second body is drawn, so that nothing is left over on his own.
     Without one of the canopies he can only throw another. The skydiving main and reserve (nine.js) are made from the BASE openings; if they can't be, he has the BASE wing in their colors */
  const ready = async () => {
    let breath = performance.now(); const rest = async () => { if (performance.now() - breath > 50) { await new Promise((r) => setTimeout(r, 0)); breath = performance.now(); } }, { times } = him.moves.info, { kit, sewn } = packed, gl = land.gl, looks = sewn.length * 3 + 1, all = sewn.length * 3 + looks; let n = 0; packed = null;
    const on = () => { $("step").textContent = `Loading him and his parachutes ${90 + Math.min(9, Math.floor(10 * n++ / all))}%`; bar(0.9 + 0.1 * Math.min(1, n / all)); return new Promise((r) => setTimeout(r, 20)); };
    if (kit) try { land.kit(kit); } catch (e) { console.warn("The skydiving rig didn't load: " + e.message); }
    for (const c of sewn) {
      await on(); try { land.wing(await Links.fit(Cutaway.bag(c), rest)); body.ready[c.way] = true; } catch (e) { console.warn("The parachute's " + c.way + " opening didn't load. " + e.message); }
      for (const make of [Nine.build, Nine.reserve]) { await on(); try { land.wing(await Links.fit(Cutaway.bag(await make(c, times[c.way][1], rest)), rest)); } catch (e) { console.warn("A skydiving canopy's " + c.way + " opening wasn't made. " + e.message); } }
    }
    const it = Body.make({ depth: land.depth, top: map.height, brush: land.brush }, Ragdoll, Person, him.moves), [x, z] = back || [mw / 2, mh / 2], still = () => it.step(1 / 60, [0, 0], false, 0, [0, 0], false, [0, 0]); it.ready = { ...body.ready };
    const look = async () => {      // one picture of him, and a wait until the card has finished it, without holding the page
      const p = it.flying ? it.p : it.origin; await on(); land.camera([p[0], p[1] + 2, p[2] + 12], [0, 0, -1], 1.05); land.show(it); land.draw(performance.now() / 1000);
      const f = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0); gl.flush(); for (let i = 0; i < 3000 && f && !gl.isContextLost() && gl.getSyncParameter(f, gl.SYNC_STATUS) !== gl.SIGNALED; i++) await new Promise((r) => setTimeout(r, 10)); gl.deleteSync(f);
    };
    try {
      it.on = true; it.settle(x, z, 0); still(); await look();
      for (const way in it.ready) for (const [rig, reserve] of [["base", false], ["sky", false], ["sky", true]]) { it.sky.kit = rig; if (!it.canopyAt([x, map.height(x, z) + 400, z], 0)) continue; still(); Object.assign(it.chute, { way, reserve }); await look(); }
    } catch (e) { console.warn("He couldn't be drawn beforehand: " + e.message); }
    land.show(null);
  };
  const showWalk = () => { $("walk").textContent = body.on ? "Fly" : "Walk"; $("walk").hidden = false; };
  // Picked from above, an arch marked `stand` in map.json is stood on and not under (TODO.md 1.6; Ric, 2027-01-01: "You should be able to stand on delicate arch"). The survey's height is the ground below it. onTop: the middle of its top and how high to start looking down, if x, z is within `far` of it; its name on the map is 9 m off
  const tops = (map.info.forms || []).filter((F) => F.stand).map((F) => ({ ...F, top: F.y + Math.max(...F.out.map((q) => q[1])) })), onTop = (x, z, far = 12) => { const F = tops.find((F) => Math.hypot(x - F.x, z - F.z) < far); return F && [F.x, F.z, F.top + 3]; };
  const walkAt = (x, z, from) => { body.sky.kit = KIT; body.settle(clamp(x, 60, mw - 60), clamp(z, 60, mh - 60), cam.yaw, from); body.on = true; cam.v = [0, 0, 0]; cam.pitch = clamp(cam.pitch, -0.5, 0.3); showWalk(); };
  const swap = () => {
    if (body.on) { body.on = false; land.show(null); land.ahead = []; veil = gone = 0; faint(0); if (told) { told = false; $("died").hidden = true; } cam.v = [0, 0, 0]; }
    else { const d = land.ray(0.5, 0.5), at = map.hit([...cam.p], d); const arch = tops.map((F) => { const k = (F.top - cam.p[1]) / d[1]; return k > 0 && d[1] < 0 ? [cam.p[0] + d[0] * k, cam.p[2] + d[2] * k] : null; }).find((q) => q && onTop(...q, 7)); if (arch) walkAt(...onTop(...arch)); else if (at && Math.hypot(...at.map((v, i) => v - cam.p[i])) < 40000) walkAt(at[0], at[2]); else walkAt(cam.p[0], cam.p[2], cam.p[1]); }
    showWalk(); tellHow();
  };
  $("walk").onclick = () => { swap(); if (!coarse) canvas.focus({ preventScroll: true }); }; showWalk();

  // The map from above (chart.js). M or the button opens it, a click puts him down there
  let held0 = false; const chart = Chart(map, $("chart"), (x, z) => { closeMap(true); veil = gone = 0; faint(0); walkAt(...(onTop(x, z) || [x, z])); cam.pitch = -0.1; tellHow(); }, () => (body.on ? [body.p[0], body.p[2], body.yaw] : [cam.p[0], cam.p[2], cam.yaw]));
  const openMap = () => { held0 = document.pointerLockElement === canvas; if (held0) document.exitPointerLock(); free(null); keys.clear(); fast = false; push = [0, 0]; $("back").hidden = body.on && body.dead; chart.show(); };
  const closeMap = (picked) => { if (body.on && body.dead && picked !== true) return; chart.hide();      // dead, the only way out is to pick a place
    if (coarse) return; canvas.focus({ preventScroll: true }); if (held0) try { canvas.requestPointerLock()?.catch?.(() => {}); } catch { /* a click will do it */ } };
  $("map").onclick = openMap; $("map").hidden = false; $("back").onclick = closeMap;

  const startCanopy = () => { if (chart.open || body.dead || body.chute) return; body.sky.kit = KIT; if (body.canopyAt([cam.p[0],Math.max(cam.p[1],map.height(cam.p[0],cam.p[2])+150),cam.p[2]],cam.yaw)) { showWalk(); say("A and D pull the toggles; both flare. S with one pulls it all the way. Shift with A or D pulls a front riser. F returns to the flying camera."); } else say("The canopy is still loading."); };
  $("canopy").onclick = () => { startCanopy(); if (!coarse) canvas.focus({ preventScroll: true }); };      // or the next Space presses the button again
  $("canopy").hidden = false;
  Faults.force = Faults.KINDS.find((k) => k === new URLSearchParams(location.search).get("fault")) || null;      // ?fault=twists: every throw goes wrong that way, to look at one
  Cutaway.force = ["tangle", "side", "bi", "wrap"].find((k) => k === new URLSearchParams(location.search).get("two")) || null;      // ?two=tangle: what happens each time both are out
  const cuts = () => { const two = !!body.sky.both; if (body.cut()) say(two ? body.sky.both.snag ? "Cutting the main away. Whether it comes off the reserve depends on how tightly it is wound." : "Cutting the main away. The reserve has you." : body.sky.lost?.on ? "Cutting the main away." : body.sky.rsl && body.pack === "open" ? "Cutting the main away. It pulls the reserve as it goes." : coarse ? "Cutting the main away. Tap Reserve." : "Cutting the main away. Space pulls the reserve."); };
  /* On the ground C lets go of the canopy he landed under, which holds him by its lines; in the air there is then nothing to throw (Ric, 2026-12-31: "you should get stuck unless you cuttaway C but then your chute stays there and you cant deploy again you have to go get your chute and pack it") */
  const frees = () => { if (body.cut()) say(`Cut away. Your parachute stays here, and you can't throw another until you come back and pack it: hold ${coarse ? "Pack" : "E"} beside it.`); };
  /* A static line, a rollover (exits.js), and on the skydiving rig the line from the main to the reserve (cutaway.js). L, R; and a button for each, for a phone. Ric, 2026-12-31, asked for all three */
  const ties = () => { if (body.sky.kit === "sky") { if (body.grounded) say("This rig's static line is in the plane. Hook it up before you jump."); return; } if (!body.grounded || body.slung) return; const r = body.tie(); say(r === "on" ? "Tying a static line. Jump, and it opens your parachute when you have fallen its length." : r === "off" ? "Static line untied." : "Stand near the edge of something high to tie a static line."); };
  $("brakes").onclick = () => { body.unstow(); if (!coarse) canvas.focus({ preventScroll: true }); };
  const lowers = () => { if (!body.grounded) return; const r = body.roll(), jump = coarse ? "tap Jump" : "press Space"; say(r === "down" ? `Letting your parachute down over the edge. When it's all the way out, ${jump} to somersault over it.` : r === "up" ? "Pulling it back up." : body.line && !body.line.done ? `Untie the static line first${coarse ? "" : ", with L"}.` : body.spent || body.pack !== "shut" ? "Your parachute has to be packed and put away first." : body.edges()?.line ? "There's nowhere just here to hang it clear of the rock. Try a little further along the edge." : "Stand at the edge of something high to let your parachute down over it."); };
  const unhooks = () => { const s = body.sky; if (body.grounded && !window.UNTITLED?.plane?.aboard) { say("You have the skydiving rig on. A rollover needs the BASE rig: pick a place on the map to start with it."); return; } if (s.let_.reserve || s.let_.cut) return; s.rsl = !s.rsl; say(s.rsl ? "Reserve line hooked up: cutting the main away pulls the reserve." : `Reserve line unhooked: after cutting the main away, ${coarse ? "the Reserve button" : "Space"} pulls the reserve.`); };
  const sky_ = () => body.sky.kit === "sky"; for (const [id, f] of [["line", ties], ["roll", () => (sky_() ? unhooks() : lowers())]]) $(id).onclick = () => { if (body.on) f(); if (!coarse) canvas.focus({ preventScroll: true }); };
  const ways = () => { if (tellAir.let && !body.slung && body.grounded && tellAir.let.down && body.pack === "shut") say("There's no good place to stand just there. Try a little further along."); tellAir.let = body.slung; const aboard = !!window.UNTITLED?.plane?.aboard, e = body.edges(), s = body.sky, L = $("line"), R = $("roll"), B = $("brakes"), sky = sky_() && !s.let_.cut && !s.let_.reserve && (aboard || body.doing === "chute" || body.doing === "sky"); B.hidden = !body.waits; B.textContent = "Take the toggles" + (coarse ? "" : " · E"); L.hidden = !e?.line; R.hidden = !(e?.roll || sky); if (!L.hidden) L.textContent = (e.line === "tied" ? "Untie line" : "Static line") + (coarse ? "" : " · L"); if (!R.hidden) R.textContent = (sky ? (s.rsl ? "Unhook reserve line" : "Hook up reserve line") : e.roll === "down" ? "Pull it up" : e.roll === "up" ? "Let it down" : "Rollover") + (coarse ? "" : " · R");
    if (e?.line === "free" && !tellAir.edge) { tellAir.edge = true; say(coarse ? "You're at an edge. Static line opens your parachute for you as you fall. Rollover lets it down over the edge first." : "You're at an edge. L ties a static line, which opens your parachute for you as you fall. R lets it down over the edge first, for a rollover."); } };
  const throws = () => { if (body.pilot === "aloft") say(body.sky.kit === "sky" && !body.spent.reserve ? (coarse ? "Your parachute has collapsed above you. Cut away, and the reserve can open." : "Your parachute has collapsed above you. C cuts it away, and the reserve can open.") : "Your parachute is out and has collapsed. There is nothing left to throw."); else if (["lying", "near", "packing"].includes(body.pilot)) say("Your pack is empty. Your parachute is still on the ground where you left it."); else body.throw(); };
  const keys = new Set(), FLY = ["KeyW", "KeyA", "KeyS", "KeyD", "KeyQ", "KeyE", "KeyX", "Space", "ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"];
  addEventListener("keydown", (e) => {
    if (e.ctrlKey || e.metaKey || e.altKey || (e.target.matches?.("a,button") && e.code === "Space") || (e.target.matches?.("input") && e.code.startsWith("Arrow"))) return;
    if (e.code === "KeyM" && !e.repeat) { if (chart.open) closeMap(); else openMap(); return; }
    if (chart.open) { if (e.code === "Escape") closeMap(); return; }
    if (e.code === "KeyF" && !e.repeat) { swap(); return; }
    if (e.code === "KeyC" && !e.repeat && body.on) { if (body.grounded) frees(); else if (body.sky.kit === "sky") cuts(); else throws(); return; }      // his parachute, the moment it is pressed. On the skydiving rig it cuts the main away (Ric, 2026-12-31: "C should be the cutaway")
    if (e.code === "KeyL" && !e.repeat && body.on) { ties(); return; }
    if (e.code === "KeyR" && !e.repeat && body.on) { if (sky_()) unhooks(); else lowers(); return; }
    if (e.code === "KeyO" && !e.repeat) { startCanopy(); return; }
    if (e.code === "Space" && !e.repeat) pressed();      // a tap too short for a slow frame to see still counts.      // in the air Space is his parachute, and on the ground a jump (Ric, 2026-12-30: "if your in the air you can deploy it"). C still does it too
    if (e.code === "KeyE" && !e.repeat && body.on && body.unstow()) return;      // under his canopy E takes the toggles off the risers (TODO.md 4.1)
    if (e.code === "KeyE" && !e.repeat && body.on && body.grounded) { body.grab(); if (byHand()) tapped = performance.now(); }      // on the ground E is for picking things up (Ric, 2026-12-30: "i think e will be interact"); so far, his pilot chute
    if (FLY.includes(e.code)) { keys.add(e.code); e.preventDefault(); }
  });
  addEventListener("keyup", (e) => keys.delete(e.code));
  let fast = false; for (const t of ["keydown", "keyup", "pointermove"]) addEventListener(t, (e) => { fast = e.shiftKey; });
  // Falling, Shift tracks and Caps Lock tucks, each for as long as it is held (Ric, 2027-01-01; Ctrl was his first thought, but Ctrl+W closes the tab). Shift counts only if pressed in the air: he may have run off the edge with it held
  let curl = false, glide = false; addEventListener("keydown", (e) => { if (e.code === "CapsLock") curl = true; if (e.key === "Shift" && !e.repeat && body.on && !body.grounded) glide = true; }); addEventListener("keyup", (e) => { if (e.code === "CapsLock") curl = false; if (e.key === "Shift") glide = false; });
  addEventListener("blur", () => { keys.clear(); fast = curl = glide = false; });
  { const g = $("grab"); g.onpointerdown = (e) => { g.setPointerCapture(e.pointerId); keys.add("Grab"); if (body.on && body.flying && body.sky.kit === "sky") cuts(); else if (body.on && body.tied && body.pilot === "lying") frees(); else if (body.on) body.grab(); }; g.onpointerup = g.onpointercancel = () => keys.delete("Grab"); g.oncontextmenu = (e) => e.preventDefault(); g.onclick = (e) => { if (e.detail !== 0 || !body.on) return; if (body.flying && body.sky.kit === "sky") cuts(); else if (body.tied && body.pilot === "lying") frees(); else body.grab(); }; }      // pressed, not clicked: packing his parachute is a held button
  /* What Space does the moment it is pressed, for it and for the phone's button (`PadUp`). The button says what it will do: it said Up all the way down, and Ric found "no way to deploy" on a phone (2027-01-01). On the BASE rig it did nothing either once the pilot chute was out, so no line could be cut or pulled free with it */
  const pressed = () => { if (!body.on) return; if (window.UNTITLED?.plane?.aboard) { window.UNTITLED.plane.jump(); return; } if (body.slung) body.slung.go = true; if (!body.grounded) throws(); };
  const does = () => { const s = body.sky, f = body.chute?.fault; if (!body.on) return "Up"; if (body.grounded || (body.doing === "fall" && body.p[1] - map.height(body.p[0], body.p[2]) < 4)) return "Jump"; if (f?.kind === "horseshoe" && body.chute.bad && f.tries < Faults.TRIES) return "Throw"; if (s.kit === "sky" && s.let_.thrown) return s.let_.reserve || (!s.let_.cut && body.chute && body.chute.t < 3) ? "" : "Reserve"; if (!body.chute) return "Deploy"; return f && !f.over ? f.kind === "over" ? "Cut line" : f.kind === "tow" ? "Pull" : "" : ""; };
  const pads = (() => { const up = document.querySelector("[data-k=PadUp]"), down = document.querySelector("[data-k=PadDown]"); let was = null; return () => { const t = does(), low = !body.on ? "Down" : body.doing === "sky" ? "Tuck" : "", k = t + low + !!body.sky.let_?.cut; if (k === was) return; was = k; up.classList.toggle("now", !!t && !["Up", "Jump"].includes(t) && (t !== "Reserve" || !!body.sky.let_.cut)); for (const [b, x] of [[up, t], [down, low]]) { b.style.visibility = x ? "" : "hidden"; if (x) b.textContent = x; else keys.delete(b.dataset.k); } }; })();      // hidden but still holding its place, so that none moves under a thumb. Reserve waits 3 s after the throw, or tapping Deploy twice would open both
  for (const b of document.querySelectorAll("[data-k]")) {
    b.onpointerdown = (e) => { b.setPointerCapture(e.pointerId); keys.add(b.dataset.k); if (b.dataset.k === "PadUp") pressed(); };
    if (b.dataset.k === "PadUp") b.onclick = (e) => { if (e.detail === 0) pressed(); };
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
    if (e.pointerType !== "mouse" || locked() || body.hands) return;
    const no = () => { if (!locked()) free({ x: e.clientX, y: e.clientY }); };
    // asked for the mouse's own movement first, before Windows speeds it up: that way has fewer false moves. Not every browser has it
    const plain = () => { try { const p = canvas.requestPointerLock(); if (p?.catch) p.catch(no); } catch { no(); } };
    if (!canvas.requestPointerLock) return no();
    try { const p = canvas.requestPointerLock({ unadjustedMovement: true }); if (p?.catch) p.catch((err) => (err.name === "NotSupportedError" ? plain() : no())); } catch { plain(); }
  });
  document.addEventListener("pointerlockerror", () => { if (!loose) free({}); });
  // Packing his parachute by hand (packwork.js): the pointer is let go of, and says where his hand is to go. E once is enough, and he stays at it until he is walked away. Nothing here says whether a step was done well (Ric, 2026-12-31)
  let tapped = -1e9; const byHand = () => body.pilot === "near" && body.spent;      // a tap too short for a slow frame to see still counts, until he has started or is walked off
  let stays = false, since = 0, stepAt = -1, finger = null; const packing = (moves) => {
    if (!stays && (keys.has("KeyE") || keys.has("Grab") || performance.now() - tapped < 3000) && body.pilot === "packing" && body.spent?.packed?.work) { stays = true; since = performance.now(); } if (stays && (body.pilot !== "packing" && performance.now() - since > 500 || moves && performance.now() - since > 700)) stays = false; if (stays || moves) tapped = -1e9;
    const W = body.hands, at = W ? W.g.i : -1; for (const what of body.heard || []) { const q = { snap: ["thud", 0.10, 2.4], tick: ["thud", 0.05, 3], cloth: ["dirt", 0.10, 1.5], slip: ["dirt", 0.08, 1.1], thud: ["thud", 0.16, 1.1] }[what]; if (q) sound.play(q[0], q[1], { rate: q[2] }); } body.heard = [];
    if (at !== stepAt) { stepAt = at; $("pack").hidden = !W; canvas.style.cursor = W ? "grab" : ""; finger = null; if (W) { push = [0, 0]; knob.style.transform = ""; if (locked()) document.exitPointerLock(); free(null); $("say").hidden = true; $("packstep").textContent = `${at + 1} of ${W.g.steps.length}: ${W.g.step.name}`; $("packnext").textContent = at === W.g.steps.length - 1 ? "Put it on" : "Next step"; } }
  };
  const points = (e) => body.hands?.look(cam.p, land.ray(e.clientX / innerWidth, e.clientY / innerHeight));
  $("packnext").onclick = () => { body.hands?.next(); canvas.focus({ preventScroll: true }); }; $("packagain").onclick = () => { body.hands?.again(); canvas.focus({ preventScroll: true }); }; $("packstop").onclick = () => { stays = false; canvas.focus({ preventScroll: true }); };
  canvas.addEventListener("pointerdown", (e) => { if (!body.hands || finger !== null || e.button > 0) return; finger = e.pointerId; canvas.setPointerCapture(finger); points(e); body.hands.press(); }); canvas.addEventListener("pointermove", (e) => { if (body.hands && (finger === null || finger === e.pointerId)) points(e); });
  for (const t of ["pointerup", "pointercancel"]) canvas.addEventListener(t, (e) => { if (e.pointerId === finger) { finger = null; body.hands?.release(); } });
  let held = null;
  canvas.addEventListener("pointerdown", (e) => { if (body.hands) return; canvas.focus({ preventScroll: true }); if (held || e.pointerType === "mouse") return;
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

  const best = Math.min(devicePixelRatio || 1, coarse ? (low ? 1.4 : 1.75) : 2, (devicePixelRatio || 1) * Math.min(1, quality.sharp), quality.sharp > 1 ? quality.sharp : 9) * crisp, least = Math.min(best, quality.floor), late = quality.late, early = quality.early;      // a phone on High gives up sharpness before it gives up smoothness
  // Under his canopy there are two controls and no more, his two toggles (Ric, 2026-12-30: "there should only really be two controls like a real parachute"). On a phone the stick is both (`stick` in air.js)
  // A key can't be pulled halfway, so one alone pulls as far as his chest, an ordinary turn; both together go right down, which is what a landing wants.
  // With S as well, one toggle goes all the way too, and it dives (TODO.md 4.4; Ric, 2027-01-01)
  // While they are still stowed S alone pulls both back risers as far as one key does, 4 inches, which only slows him; A and D together pull them on to where he stalls (Ric, 2027-01-01)
  const TURNS = Air.TURN;
  const toggles = (k) => { const L = fast ? 0 : k("KeyA", "ArrowLeft"), R = fast ? 0 : k("KeyD", "ArrowRight"), far = (L && R) || k("KeyS", "ArrowDown") ? 1 : TURNS, both = body.stowed && !L && !R && !fast && k("KeyS", "ArrowDown") ? TURNS : 0, thumb = Air.stick(...push); return [Math.max(L * far, both, thumb[0]), Math.max(R * far, both, thumb[1])]; };
  // The dust he raises and what is heard (dust.js, sound.js). Both only watch him. Sound is on unless it was turned off
  const heard = (() => { try { return localStorage.getItem("untitled.sound") !== "off"; } catch { return true; } })(), sound = Sound.make(heard), dust = Dust.make(), eyes = Dust.watcher(), ears = Cues.watcher(); land.dust = dust;
  const showSound = () => { $("sound").textContent = sound.on ? "Sound: on" : "Sound: off"; }; showSound(); $("sound").hidden = false;
  $("sound").onclick = () => { sound.set(!sound.on); showSound(); try { localStorage.setItem("untitled.sound", sound.on ? "on" : "off"); } catch { /* it is only not remembered */ } if (!coarse) canvas.focus({ preventScroll: true }); };
  for (const t of ["pointerdown", "pointerup", "keydown"]) addEventListener(t, (e) => { if (e.target !== $("sound")) sound.wake(); }, { passive: true }); document.addEventListener("visibilitychange", () => sound.rest(document.hidden));
  let dragged = 0, dragOn = [1, null], yanked = false, toldN = 0, ground = 1, asked = 0, color, up = [0, 1, 0];                                 // how loose it is under him: asked for as he steps, and four times a second as he slides
  const senses = (dt, t) => {
    const wind = [2.92, 0, 1.30]; let air = 3.2,      // a light breeze, for the dust and the sound on the ground only: no wind moves him or his canopy (Ric, 2026-12-30: "It shouldn't have the wind effects")
      slide = 0, over = cam.p[1] - map.height(cam.p[0], cam.p[2]);
    if (body.on) {
      const all = eyes.watch(body, dt), v = body.v, g = body.p[1] - map.height(body.p[0], body.p[2]); over = Math.max(0, g); if (body.flying) air = Math.hypot(...v);
      const drags = body.doing === "slide" || (body.doing === "fall" && body.speed > 0.8 && land.depth(body.p[0], body.p[1] - 0.45, body.p[2]) > 0); if (drags) slide = body.speed; asked -= dt; if (all.length || (drags && asked <= 0)) { asked = 0.25; up = body.flying ? [0, 1, 0] : [...body.up]; ground = land.looseAt(body.p[0], body.p[1], body.p[2], up); color = land.tintAt(body.p[0], body.p[1], body.p[2]); }
      for (const e of all) { if (e.kind === "hit") e.at[1] = land.depth(e.at[0], e.at[1] - 0.9, e.at[2]) > 0 ? e.at[1] - 0.25 : e.at[1]; dust.add(e, ground, v, up, color); if (e.kind !== "push") sound.event(e, ground); else if (e.dig > 0.15) sound.play("dirt", 0.14 * e.dig * ground, { rate: 1.25 }); }      // a foot that digs in is heard as it goes
      if (drags) dust.drag([body.p[0], body.p[1] - (body.flying ? 0.22 : 0), body.p[2]], slide, ground, v, dt, up, color);
    } else { eyes.forget(); air = 3.2 + Math.min(14, Math.hypot(...cam.v) * 0.02); }
    for (const [name, loud, rate] of ears.watch(body, dt)) sound.play(name, loud, { rate });      // his parachute (cues.js)
    { const h = body.on && !body.dead ? body.hauling : null; if (h) {      // his canopy on the ground, dragged along by its lines (haul.js)
      if (h.fast > 0.2) { slide = Math.max(slide, h.fast * 0.45); if ((dragged -= dt) <= 0) { dragged = 0.3; dragOn = [land.looseAt(...h.at, [0, 1, 0]), land.tintAt(...h.at)]; } dust.drag([h.at[0], h.at[1] + 0.05, h.at[2]], h.fast * 0.7, dragOn[0], [body.v[0], 0, body.v[2]], dt, [0, 1, 0], dragOn[1]); }
      if (h.yank > 0.2 && !yanked) sound.play("thud", 0.25 + 0.35 * h.yank, { rate: 1.3 }); yanked = h.yank > 0.2; if (h.told && h.told.n !== toldN) { toldN = h.told.n; const thing = { bush: "a bush", rock: "a rock", ground: "something" }[h.told.kind]; if (h.told.what === "rip") { sound.play("rip", 0.8); say("Your parachute ripped."); } else if (h.told.what === "snag") say(`Your parachute caught on ${thing}. Walk back to it to free it. Pull hard and it may rip.`); else { sound.play("dirt", 0.2, { rate: 1.4 }); say("It came free."); } } } else toldN = 0; }
    dust.step(dt, wind); sound.frame(t, { air: chart.open ? 0 : air, over, slide: chart.open ? 0 : slide, loose: ground, dull: body.on && body.dead ? 1 : veil });
  };
  let follow = 0;                                            // how far the wing has turned that the view has still to come round
  let scale = best, above = false /* the first look down on the whole map: the short shaders will do */, advised = false, shutIn = false, heldAt = performance.now(), most = 0, lastAt = null, aheadAt = 0, slow = 0, quick = 0, before = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const real = (now - before) / 1000, dt = Math.min(0.05, real); before = now;
    // under about 24 frames a second for a while it draws fewer pixels, and goes back up once there is time to spare
    // (not under 30: some browsers hold a page at 30 on purpose). Low asks for 60. New rock arriving counts for a third.
    if (real < 0.5) { const w = land.waiting ? 0.01 : 0.03; slow = slow * (1 - w) + (real > late ? w : 0); quick = real < early ? quick + real : Math.min(quick, Math.max(-20, quick - 0.3)); }
    if (slow > 0.7 && scale > least) { scale = Math.max(least, scale * 0.88); slow = 0; quick = -20; }
    else if (slow > 0.85 && level !== "lowest" && !advised) { advised = true; say("This is running slowly. Settings, at the top right, has lighter ones."); }
    if (quick > 3 && scale < best) { scale = Math.min(best, scale / 0.88); quick = 0; }
    const cw = Math.round(innerWidth * scale), ch = Math.round(innerHeight * scale); if (canvas.width !== cw || canvas.height !== ch) { canvas.width = cw; canvas.height = ch; }
    tells(real);
    if (shutIn) { curtain(now); return; }
    if (loose && (edge[0] || edge[1])) turn(edge[0] * dt * 900, edge[1] * dt * 600);
    const k = (...c) => (c.some((v) => keys.has(v)) ? 1 : 0), cp = Math.cos(cam.pitch), f = [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp], r = [Math.cos(cam.yaw), 0, Math.sin(cam.yaw)];
    let go = k("KeyW", "ArrowUp") - k("KeyS", "ArrowDown") - push[1], across = k("KeyD", "ArrowRight") - k("KeyA", "ArrowLeft") + push[0], up = k("KeyE", "Space", "PadUp") - k("KeyQ", "PadDown");
    let look = f, wide = 1.05; pads();
    if (body.on) {                                                         // on the level, whichever way he looks up or down
      // Falling (Ric, 2026-12-30): "a is rotate to the left d is rotate to the right, w is forward movement (even go into a front flip). S is all backwards movement (including into a backflip). Q is roll to the left and e is roll to the right"
      // and 2027-01-01: "If you want to move your chest forward in rotation you hold w. S is backwards". So W and S turn him over (`lean`), and going forward is Shift's. Looking steeply down with it is a dive; with S he backs up
      const sky = body.doing === "sky", tucks = curl || keys.has("PadDown"), twist = [tucks && coarse ? 0 : across, sky ? k("KeyE") - k("KeyQ") + (tucks && coarse ? push[0] : 0) : 0, 0], tracks = sky && !tucks && (glide || keys.has("PadTrack")), lean = (sky || body.doing === "air") && !tracks && Math.abs(go) > 0.35 ? clamp(go, -1, 1) : 0, on_ = go, side = sky ? 0 : across; twist[2] = lean; if (sky) go = tracks ? (on_ < -0.35 ? -1 : 1) : 0; const l = Math.hypot(go, side), steep = sky ? go > 0 && (coarse ? on_ > 0.92 : cam.pitch < -1) : null, s = l > 0.05 ? ((steep ?? fast) || (coarse && !sky && l > 0.92) ? Body.RUN : Body.WALK) / Math.max(l, coarse ? 0.01 : 1) : 0, sy = Math.sin(cam.yaw), cy = Math.cos(cam.yaw);
      body.hauls = !!(k("KeyA", "ArrowLeft") && k("KeyD", "ArrowRight")); body.risers = fast ? [k("KeyA","ArrowLeft"),k("KeyD","ArrowRight")] : [0,0]; body.sit = keys.has("KeyX"); body.density = Air.density(body.flying?body.p[1]:cam.p[1]);
      packing(go || across || keys.has("Space")); body.work = keys.has("KeyE") || keys.has("Grab") || stays || performance.now() - tapped < 3000; body.step(dt, [(sy * go + cy * side) * s, (sy * side - cy * go) * s], (keys.has("Space") || keys.has("PadUp")) && body.grounded, cam.yaw, toggles(k), tucks, twist); if (sky) cam.yaw += body.turned; else follow += body.turned; const swung = follow * (1 - Math.exp(-dt * 2.6)); follow -= swung; cam.yaw += swung; hurt(dt); const now_ = body.doing === "chute" && body.chute.t < 2.4 ? "throw" : body.doing; if (now_ !== was) { was = now_; if (now_ !== "throw") tellAir(); } else if (body.chute?.asked && body.chute.let > 0.5) { body.chute.asked = false; tellAir(); }      // what the toggles do, once they are his
      const wrong = body.chute?.fault; if (wrong && wrong !== tellAir.wrong && !wrong.over && body.chute.t > 2.6) { tellAir.wrong = wrong; say(body.chute.reserve && wrong.kind === "tow" ? "The reserve's pilot chute is out, but the reserve hasn't opened yet." : body.sky.kit === "sky" && !body.chute.reserve && (wrong.spins || ["foot", "tow", "over", "knot", "baglock"].includes(wrong.kind)) ? Faults.tells(wrong, coarse, true, body.sky.rsl) : Faults.tells(wrong, coarse)); } if (wrong?.kind === "horseshoe" && wrong.tries >= Faults.TRIES && !wrong.tug && !wrong.free && tellAir.shoe !== wrong) { tellAir.shoe = wrong; say(Faults.tells(wrong, coarse, true, body.sky.rsl)); } if (body.sky.lost?.on === "pouch" && tellAir.held_ !== body.sky.lost) { tellAir.held_ = body.sky.lost; say("The main has let go of your shoulders, but its pilot chute still holds it to you."); } if (body.chute?.stall > 0.6 && !tellAir.stall) { tellAir.stall = true; say("The canopy has stalled: it was too slow to fly. Let both " + (body.stowed ? "risers" : "toggles") + " up slowly and evenly. Fast, it dives; one side first, it spins."); } { const b = body.sky.both, s = b?.snag || body.chute?.snag, both_ = coarse ? "Pull the stick right down and let it up" : "Pull both toggles right down and let up", at = s ? s.wraps ? "wrapped" : s.cut ? "stuck" : "tangle" : !b ? "" : b.form === "down" ? "down" : b.t > 4 ? "two" : ""; if (at && at !== tellAir.two) { const cut = coarse ? "Cut away" : "C"; say(at === "tangle" ? `The reserve has tangled with the main. ${both_}, again and again, to get air into it. ${cut} lets the main go: soon, it will most likely pull free, but the longer you spin the tighter it winds, and then it may stay caught.` : at === "wrapped" ? `The main has wrapped round the reserve and shut it. ${both_}, again and again, to shake it open.` : at === "stuck" ? `The main is caught on the reserve. ${both_}, again and again, to shake it off.` : at === "down" ? `They have pulled apart and are diving at the ground. ${cut}, now: it lets the main go and the reserve swings back over you.` : `Two canopies out. Turn gently and don't flare, or they pull apart. ${cut} lets the main go.`); } tellAir.two = at; const torn = (b || body.chute)?.torn; if (torn?.length && body.chute && (b || body.chute).reserve && torn !== tellAir.torn && body.chute.t > 4) { tellAir.torn = torn; say("There is a hole in the reserve, melted by lines dragged across it. It comes down faster and pulls to that side."); }
        // a rip that tears on (4.6): heard as it goes, and said once for each time it gets worse
        const c_ = body.chute; if (c_ && torn?.length) { if (tellAir.rips?.of !== c_) tellAir.rips = { of: c_, seams: 0, tore: false, bad: 0 }; const R_ = tellAir.rips; if (c_.tears && ((c_.seams || 0) !== R_.seams || !R_.tore)) { sound.play("rip", c_.seams ? 1 : 0.6, { rate: c_.seams ? 0.8 : 1 }); R_.tore = true; R_.seams = c_.seams || 0; } const bad = c_.rag > 0.3 ? 3 : c_.seams ? 2 : c_.tears ? 1 : 0; if (!c_.reserve && c_.t > 3.6 && bad > R_.bad) { R_.bad = bad; say(bad > 2 ? "The parachute is coming apart." + (body.sky.kit === "sky" && !body.sky.let_.reserve ? ` Cut it away: ${coarse ? "Cut away" : "C"}.` : "") : bad > 1 ? "The rip has gone through a seam and burst a cell. Keep your turns gentle: speed tears it further." : "The rip has torn on as far as a seam. You'll come down faster, and it pulls to that side."); } } } if (body.grounded && body.spent?.fault?.kind === "weak" && !tellAir.weak) { tellAir.weak = true; say(Faults.tells(body.spent.fault, coarse)); } if ($("grab").hidden) $("grab").hidden = false; const cutting = body.flying ? body.sky.kit === "sky" : body.tied && body.pilot === "lying"; if (body.pilot !== tellAir.pilot || cutting !== tellAir.cutting) { tellAir.pilot = body.pilot; tellAir.cutting = cutting; const g = $("grab"); g.textContent = cutting ? "Cut away" : body.pilot === "out" ? "Grab" : body.pilot === "held" ? "Stow" : ["lying", "near", "packing"].includes(body.pilot) ? "Pack" : "Pilot"; const once = (k, t) => { if (!(tellAir.packs ||= new Set()).has(k)) { tellAir.packs.add(k); say(t); } }; if (body.pilot === "lying") once("lying", `Your parachute drags behind you by its lines, and can catch on things. Walk up to it and ${body.sky.kit === "sky" && !body.spent.reserve ? (coarse ? "tap Pack" : "press E") : coarse ? "hold Pack" : "hold E"} to pack it, or ${coarse ? "tap Cut away" : "press C"} to cut it away and leave it here.`); if (body.pilot === "near") once("near", `${byHand() ? (coarse ? "Tap Pack" : "Press E") : coarse ? "Hold Pack" : "Hold E"} to pack your parachute.`); if (body.pilot === "packed" && tellAir.packs?.has("near") && !tellAir.packs.has("done")) once("done", "Packed, and on your back."); if (body.pilot === "held" && !tellAir.held) { tellAir.held = true; say((coarse ? "It's in your hand. Jump, then tap Deploy to throw it. Stow" : "It's in your hand. Jump, then press Space to throw it. E") + " puts it back in the pack."); } } if ((looked += dt) > 0.2) { looked = 0; land.ahead = body.ahead(cam.yaw); ways(); } const at = body.eye(dt, cam.yaw, cam.pitch, innerWidth / innerHeight); cam.p = at.p; look = at.f; wide = at.fov || 1.05;
      $("track").hidden = body.doing !== "sky"; land.show(body);
    } else {
    $("line").hidden = $("roll").hidden = $("track").hidden = $("brakes").hidden = true;
    // slow near the ground, quick high up
    const pace = clamp((cam.p[1] - map.height(cam.p[0], cam.p[2])) * 0.9, 7, 2600) * (fast ? 4 : 1), ease = 1 - Math.exp(-dt * 6);
    for (let i = 0; i < 3; i++) { cam.v[i] += ((f[i] * go + r[i] * across + (i === 1 ? up : 0)) * pace - cam.v[i]) * ease; cam.p[i] += cam.v[i] * dt; }
    cam.p[0] = clamp(cam.p[0], -mw * 0.5, mw * 1.5); cam.p[2] = clamp(cam.p[2], -mh * 0.5, mh * 1.5); cam.p[1] = Math.min(cam.p[1], 30000);
    if (cam.p[1] < map.height(cam.p[0], cam.p[2]) + 60) cam.p[1] = land.clear(cam.p);      // rock is solid
    }
    if (day.going) { day.hour = (day.hour + dt * (land.sun[1] > -0.12 ? DAY : NIGHT)) % 24; setSun(); showTime(); }
    // Moved further than he can go in a frame: put down somewhere new. The curtain stays shut until what is in view there is made
    const went = lastAt ? Math.hypot(...cam.p.map((v, i) => v - lastAt[i])) : 1e9; if (went > 250 && went > 3 * Math.hypot(...(body.on ? body.v : cam.v)) * dt) { above = !lastAt && !back; shutIn = land.hold = true; heldAt = now; most = 0; last = [look, wide]; } lastAt = [...cam.p];
    // Where the camera will be shortly is made before it gets there. Under 8 m/s what is round it is enough; he has his own (body.js)
    if (!body.on && now - aheadAt > 400) { aheadAt = now; land.ahead = Math.hypot(...cam.v) > 8 ? [0.8, 1.8, 3.2].map((t) => cam.p.map((v, i) => v + cam.v[i] * t)) : []; }
    if (shutIn) { curtain(now); return; }
    senses(dt, now / 1000); land.camera(cam.p, look, wide); land.draw(now / 1000);
  }
  // The loading screen for a place (README, "Loading"): its name, an honest bar that never goes back, and something worth reading. It waits for the full ground shaders too, or the ground would change color as you stood on it
  const TIPS = coarse ? ["In the air, tap Deploy to throw your pilot chute.", "Hold Track to glide away from the cliff.", "Your parachute stays where you land. Pack it by hand before you jump again.", "Settings has lighter graphics if it ever feels slow."]
    : ["Space in the air throws your pilot chute.", "Hold Shift while falling to track away from the cliff.", "Under your parachute, A and D are your left and right toggles. Both together flare it.", "Hold A or D as your parachute opens to turn away from the cliff on the back risers. Let go and he takes the toggles.", "Caps Lock tucks you up. Hold W to go over into a front flip.", "Your parachute stays where you land. Pack it by hand before you jump again.", "P boards the jump plane from anywhere.", "At an edge, L ties a static line and R sets up a rollover.", "Settings has lighter graphics if it ever feels slow."];
  let spots = [], tip = Math.floor(Math.random() * TIPS.length); fetch("maps/moab/places.json").then((r) => r.json()).then((v) => { spots = v; }).catch(() => {});
  const placeName = () => { let best = null, far = 1200; for (const q of spots) { const d = Math.hypot(q.x - cam.p[0], q.z - cam.p[2]); if (d < far) { far = d; best = q.name; } } return best || "Moab"; };
  let last = null, lit = 0, filled = 0; const curtain = (now) => {
    land.camera(cam.p, ...last); land.draw(now / 1000); most = Math.max(most, land.lack); const here = most ? 1 - land.lack / most : 0, full = Math.max(paint.far(), 0.9 * (1 - Math.exp(-(now - heldAt) / 20000))), waits = !paint.full && !above; filled = Math.max(filled, Math.min(0.99, waits ? here * 0.4 + full * 0.55 : here * 0.95 + Math.min(1, lit / 24) * 0.05));
    if (now - heldAt > 250) { if ($("wait").hidden) { $("place").textContent = placeName(); $("tip").textContent = TIPS[tip++ % TIPS.length]; $("wait").hidden = false; } bar(filled); $("step").textContent = waits && here > 0.98 ? "Getting the graphics ready. Only the first time." : "Building the rock around you"; }
    if (land.lack || waits) lit = 0; else if (!lit++) land.fresh();      // all here: the shadows and the eye's brightness still need a few frames to catch up with it
    if (lit > 24 || (now - heldAt > 30000 && !waits) || now - heldAt > 120000) { lit = filled = 0; shutIn = land.hold = false; $("wait").hidden = true; before = now; }
  };
  // On a first visit you can look down on the map before the full shaders are made. When they take over, the last picture fades out over the new one
  paint.before = () => new Promise((on) => { if (shutIn) { on(); return; } requestAnimationFrame(() => { const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; land.draw(performance.now() / 1000); c.getContext("2d").drawImage(canvas, 0, 0); c.id = "was"; canvas.after(c); on(); setTimeout(() => { c.style.opacity = 0; setTimeout(() => c.remove(), 1700); }, 80); }); });
  let count = 0, since_ = 0, worst = 0; const tells = (real) => { if ($("fps").hidden) return; count++; since_ += real; worst = Math.max(worst, real); if (since_ >= 0.5) { $("fps").textContent = `${Math.round(count / since_)} fps`; count = since_ = worst = 0; } };
  await ready(); before = performance.now(); if (back) walkAt(...back); tellHow();
  $("wait").hidden = true; canvas.focus();
  requestAnimationFrame(frame);
  window.UNTITLED = { map, land, cam, day, setSun, body, walkAt, sound };                        // for the console
})();
