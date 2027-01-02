"use strict";
/* Kept outside editor.js/land.js: the person and climbing are being worked on separately.
   Attach only once the existing editor has loaded, preserving its normal controls and render state. */
(() => {
  function attach() {
    const game = window.UNTITLED;
    if (!game) { if (!document.getElementById("step")?.textContent.includes("didn't load")) requestAnimationFrame(attach); return; }
    const { body, land, map, cam } = game, plane = JumpPlane.flight(map.size, map.high), model = JumpPlane.renderer(land.gl);
    const state = { aboard: false, cabin: false, distance: 25, plane, model };
    const original = { step: body.step, eye: body.eye, back: body.back, settle: body.settle, show: land.show, draw: land.draw };
    const controls = document.createElement("div"); controls.id = "plane-controls"; controls.setAttribute("aria-label", "Jump plane");
    const button = document.createElement("button"), view = document.createElement("button"), hook = document.createElement("button"), note = document.createElement("span");
    for (const b of [button, view, hook]) b.type = "button";
    hook.hidden = true; view.hidden = true; note.hidden = true; note.setAttribute("role", "status"); controls.append(button, view, hook, note); document.body.append(controls);
    const style = document.createElement("style"); style.textContent = `
#plane-controls{position:fixed;left:12px;top:12px;display:flex;align-items:center;flex-wrap:wrap;gap:6px;max-width:calc(100vw - 330px)}
#plane-controls button{min-height:36px;color:var(--ink);background:var(--glass);border:1px solid #9b9086;border-radius:4px;padding:7px 11px;font:12px/1.4 system-ui,sans-serif;cursor:pointer}
#plane-controls button:focus-visible{outline:2px solid #f0a35e;outline-offset:3px}
#plane-controls span{flex-basis:100%;max-width:360px;padding:7px 10px;border-radius:4px;color:var(--ink);background:var(--glass);font:12px/1.5 system-ui,sans-serif}
@media(max-width:700px){#plane-controls{top:176px;max-width:calc(100vw - 24px)}#plane-controls span{max-width:300px}}
`; document.head.append(style);
    const touch = !!globalThis.matchMedia?.("(pointer:coarse)").matches, key = (k) => touch ? "" : " · " + k;      // a phone has no keys to be told of
    const labels = () => { button.textContent = state.aboard ? "Jump" + key("Space") : "Board plane" + key("P"); view.hidden = hook.hidden = !state.aboard; hook.textContent = (state.hooked ? "Unhook line" : "Static line") + key("L"); view.textContent = (state.cabin ? "Outside" : "Cabin") + key("V"); button.setAttribute("aria-label", state.aboard ? "Jump out of the plane" : "Board the jump plane"); };
    const lookAtDoor = () => { const d = plane.vector([-1, 0, 0]); cam.yaw = Math.atan2(d[0], -d[2]); cam.pitch = -.12; };
    function board() {
      // place() resets wounds, the previous canopy and the pose. Physics is held while aboard.
      body.place(plane.p[0], plane.p[2]); body.on = true; body.sky.kit = "sky";      // Ric, 2026-12-31: "when jumping from the plane have the skydiving rig". It stays on him until he is put down somewhere else
      body.p = plane.point([0, .08, 1.18]); body.origin = [...body.p]; body.v = plane.velocity();
      state.aboard = true; state.cabin = state.hooked = false; state.distance = 25; body.hook(null);
      cam.yaw = -plane.yaw + .78; cam.pitch = -.20; cam.v = [0, 0, 0];
      document.getElementById("walk").textContent = "Fly";
      note.hidden = false; note.textContent = touch ? "In the jump plane. Drag to look around. Cabin looks out from inside. Static line opens the main for you as you leave. Tap Jump to go." : "In the jump plane. Move the mouse to look around; scroll to move closer. V looks out from the cabin. L hooks up a static line, which opens the main for you. Space jumps.";
      const how = document.getElementById("say"); if (how) how.hidden = true;
      labels();
    }
    function jump() {
      if (!state.aboard) return;
      const exit = plane.exit(); state.aboard = false; body.p = exit.p; body.origin = [...exit.p]; body.v = exit.v; body.yaw = exit.yaw; body.grounded = false; body.doing = "air"; body.on = true;
      if (state.hooked) { body.hook(plane.point(Exits.ABOARD)); body.line.v = plane.velocity(); }  body.leaves();
      cam.yaw = exit.yaw; cam.pitch = -.18;
      note.hidden = false; note.textContent = "Out of the door. You carry the plane’s forward speed into freefall. " + (state.hooked ? "The static line opens the main." : touch ? "Tap Deploy to throw your pilot chute, which opens the main." : "Space throws your pilot chute, which opens the main.") + (touch ? body.sky.rsl ? " If it goes wrong, Cut away lets it go and pulls the reserve." : " If it goes wrong, tap Cut away, then Reserve." : body.sky.rsl ? " If it goes wrong, C cuts it away, and that pulls the reserve. Space twice opens both." : " If it goes wrong, C cuts it away and Space pulls the reserve. Space twice opens both.");
      clearTimeout(state.noteTimer); state.noteTimer = setTimeout(() => { note.hidden = true; }, 7000); labels();
    }
    function changeView() { if (!state.aboard) return; state.cabin = !state.cabin; if (state.cabin) lookAtDoor(); else { cam.yaw = -plane.yaw + .78; cam.pitch = -.20; } labels(); }
    function hooksUp() { if (!state.aboard) return; state.hooked = !state.hooked; note.hidden = false; note.textContent = state.hooked ? "Hooked up. The line pulls the main off your back as you leave, and keeps its bag." : `Unhooked. ${touch ? "Deploy" : "Space"} throws your pilot chute once you are out.`; labels(); }
    hook.onclick = () => { hooksUp(); document.getElementById("view").focus({ preventScroll: true }); };
    button.onclick = () => { state.aboard ? jump() : board(); document.getElementById("view").focus({ preventScroll: true }); };
    view.onclick = () => { changeView(); document.getElementById("view").focus({ preventScroll: true }); };
    addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || e.target.matches?.("input,textarea,select,[contenteditable=true]") || !document.getElementById("chart").hidden) return;
      if (e.code === "KeyP" || (state.aboard && e.code === "Space" && !e.target.matches?.("button,a"))) { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) state.aboard ? jump() : board(); }
      else if (state.aboard && e.code === "KeyL") { e.preventDefault(); e.stopImmediatePropagation(); if (!e.repeat) hooksUp(); }
      else if (state.aboard && e.code === "KeyV") { e.preventDefault(); if (!e.repeat) changeView(); }
    }, true);
    body.step = function (dt, ...args) {
      if (!state.aboard) { if (body.line?.kind === "plane") { body.line.at = plane.point(Exits.ABOARD); body.line.edge = plane.point(Exits.JAMB); body.line.v = plane.velocity(); } return original.step.call(body, dt, ...args); }
      const yaw = plane.yaw; plane.step(dt); cam.yaw -= plane.yaw - yaw;
      body.p = plane.point([0, .08, 1.18]); body.origin = [...body.p]; body.v = plane.velocity(); body.turned = 0;
    };
    body.eye = function (...args) {
      if (!state.aboard) return original.eye.apply(body, args);
      const f = [Math.sin(cam.yaw) * Math.cos(cam.pitch), Math.sin(cam.pitch), -Math.cos(cam.yaw) * Math.cos(cam.pitch)];
      const framing = Math.max(1, .9 * (window.innerHeight || 1000) / (window.innerWidth || 1000)); // keep both wings in a portrait view
      return { p: state.cabin ? plane.point([.55, .83, 1.18]) : plane.p.map((v, i) => v - f[i] * state.distance * framing + (i === 1 ? .65 : 0)), f, fov: state.cabin ? 1.17 : .85 };
    };
    body.back = function (scale) { if (state.aboard) { state.distance = Math.max(13, Math.min(65, state.distance * scale)); return; } return original.back.call(body, scale); };
    body.settle = function (...args) { state.aboard = false; note.hidden = true; labels(); return original.settle.apply(body, args); };
    land.show = function (b) { return original.show.call(land, state.aboard ? null : b); };
    let then = performance.now() / 1000;
    land.draw = function (time) {
      if (state.aboard && !body.on) { state.aboard = false; note.hidden = true; labels(); }
      if (!state.aboard) plane.step(Math.max(0, Math.min(.05, time - then))); then = time;
      original.draw.call(land, time); model.draw(land, plane, time);
    };
    labels(); game.plane = state; state.board = board; state.jump = jump; state.changeView = changeView; state.hookUp = hooksUp;
  }
  requestAnimationFrame(attach);
})();
