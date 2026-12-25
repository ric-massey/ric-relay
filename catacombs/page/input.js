/* Catacombs, the page: The keyboard, the mouse and the thumbs: Esc and B going back, keys down and up, the pointer, the
   walking stick, and the title's wandering light.
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
if (!view) throw new Error("Catacombs needs WebGL"); // world.js found none and stopped the page
/* Esc, or B or Start on a controller: put away what is open, or go one screen back */
function back() {
  if (padSelect) return closePadOptions();
  if (arranging) return arrange(false);
  if (screens.showing) screens.away();
  else if (machine.showing && state === "play" && !papers.showing) machine.away();
  else if (papers.showing) papers.away();
  else if (!pick.hidden) drink(2);
  else if (!dialer.hidden) asked(false);
  else if (state === "play") go("pause");
  else if (state === "pause" || state === "menu") {
    if ($("pause").classList.contains("open") && narrow()) return shut();
    if (state === "pause") go("play");
    else go("title");
  } else if (state === "multi") multiBack();
}
addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  const typing = e.target.tagName === "TEXTAREA" || e.target.tagName === "INPUT";
  if (e.code === "Escape") {
    if (e.repeat) return;
    back();
    e.preventDefault();
    return;
  }
  if (state !== "play" || typing || screens.showing) return;
  keyAt = performance.now();
  // dancing with the White Lady: the arrows (and W A S D) are her steps, not walking
  const a = actOf(e.code); // what the key is bound to (Controls → Keys)
  if (myDance() && !papers.showing) {
    const k = { fwd: 0, right: 1, back: 2, left: 3 }[a];
    if (k != null) {
      e.preventDefault();
      if (!e.repeat) act("step", [k]);
      return;
    }
  }
  // at a machine: walking off, or Use again, steps back from it, and the pack stays on his back
  if (machine.showing && !papers.showing) {
    if (!a) return;
    e.preventDefault();
    if (!e.repeat && ["use", "fwd", "back", "left", "right", "pack", "map"].includes(a)) machine.away();
    return;
  }
  if (!e.repeat) {
    if (a === "pack") {
      if (e.code === "Tab" && papers.showing) return;
      e.preventDefault();
      return pull();
    } /* in the pack, Tab goes from thing to thing */
    if (a === "map") {
      e.preventDefault();
      return mapKey();
    }
    if (!papers.showing) {
      if (a === "light") lamp();
      if (a === "use") use();
      if (a === "chalk") chalk();
      if (a === "throw") throwOne();
      if (!pick.hidden && (e.code === "Digit1" || e.code === "Digit2" || e.code === "Digit3"))
        drink(e.code === "Digit1" ? 0 : e.code === "Digit2" ? 1 : 2);
      if (a === "lay") layOne();
      if (a === "swing") {
        e.preventDefault();
        swing();
      }
    }
  }
  // walking off, or Use again, leaves what he is going through
  if (papers.showing === "search" && ["use", "fwd", "back", "left", "right"].includes(a) && !e.repeat) {
    papers.open(null);
    if (a === "use") return;
  }
  if (papers.showing) return;
  keys.add(e.code);
  if (a || /^(Arrow|Space)/.test(e.code)) e.preventDefault();
});
addEventListener("keyup", e => keys.delete(e.code));
addEventListener("blur", () => {
  keys.clear();
});
addEventListener("pointermove", e => {
  if (e.pointerType === "mouse" || state === "title" || state === "multi") {
    mouse.x = e.clientX;
    mouse.y = e.clientY;
    mouse.used = true;
    mouse.at = performance.now();
  }
});
/* On a phone a tap is the pointer: the light goes where you tapped and stays, and he turns to it, rather than the light
   wandering on its own and him turning after it (Ric, 2026-12-10: "When you click on mobile the guy doesn't turn to look
   he like resets weirdly. and the light doesn't always follow your clicks") */
addEventListener(
  "pointerdown",
  e => {
    if (state === "title" || state === "multi") {
      aimF = null;
      mouse.x = e.clientX;
      mouse.y = e.clientY;
      mouse.used = true;
      mouse.at = performance.now();
    }
  },
  true
);
addEventListener("contextmenu", e => {
  if (state === "play" && !papers.showing) e.preventDefault();
});
const c = $("c");
c.addEventListener("pointerdown", e => {
  if (state !== "play" || papers.showing) return;
  if (e.pointerType === "mouse") {
    const a = ctl.mouse[e.button];
    if (a && a !== "none") {
      if (e.button === 1) e.preventDefault();
      if (a === "talk") return talkKey(true);
      ({ light: lamp, swing, use, pack: pull, map: mapKey, chalk, throw: () => throwOne(), lay: layOne })[a]();
    }
    return;
  } // what each button does is Controls → Mouse e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (_) {}
  // the walking thumb: anywhere on its half of the screen, or on the stick where it was put (Controls → Touch)
  const fixed = ctl.walk === "fixed",
    [sx, sy] = fixed ? stickAt() : [0, 0],
    walks = fixed
      ? Math.hypot(e.clientX - sx, e.clientY - sy) < 80 * ctl.size
      : ctl.lefty
        ? e.clientX > innerWidth / 2
        : e.clientX < innerWidth / 2;
  if (walks && L.id === null) {
    L.id = e.pointerId;
    L.x = fixed ? sx : e.clientX;
    L.y = fixed ? sy : e.clientY;
    L.dx = L.dy = 0;
    const p = $("pad");
    p.hidden = false;
    if (!fixed) {
      p.style.left = L.x + "px";
      p.style.top = L.y + "px";
    }
    knob(e);
  } else if (Rr.id === null) {
    Rr.id = e.pointerId;
    Rr.x = e.clientX;
    Rr.y = e.clientY;
  }
});
/* how far the thumb is from where it went down, in sticks; the knob shows it, out to the ring */
function knob(e) {
  const u = 55 * ctl.size,
    x = e.clientX - L.x,
    y = e.clientY - L.y,
    n = Math.hypot(x, y),
    k = n > u ? u / n : 1;
  L.dx = x / u;
  L.dy = y / u;
  const i = $("pad").querySelector("i");
  if (i) i.style.transform = `translate(${(x * k).toFixed(0)}px,${(y * k).toFixed(0)}px)`;
}
c.addEventListener("pointermove", e => {
  if (e.pointerId === L.id) knob(e);
  else if (e.pointerId === Rr.id) {
    const x = e.clientX - Rr.x,
      y = e.clientY - Rr.y;
    if (Math.hypot(x, y) > 14) Rr.a = Math.atan2(y, x);
  }
});
const up = e => {
  if (e.pointerId === L.id) {
    L.id = null;
    L.dx = L.dy = 0;
    $("pad").hidden = ctl.walk !== "fixed";
    const i = $("pad").querySelector("i");
    if (i) i.style.transform = "";
  }
  if (e.pointerId === Rr.id) {
    Rr.id = null;
    Rr.a = null;
  }
};
c.addEventListener("pointerup", up);
c.addEventListener("pointercancel", up);
function input() {
  if (state !== "play" || papers.showing || goingUp || machine.showing) return { mx: 0, my: 0, look: null }; // still going in (loop.js)
  const k = a => (held(a) ? 1 : 0),
    fwd = k("fwd") - k("back"),
    side = k("right") - k("left");
  let mx = 0,
    my = 0,
    pace = k("run") ? "hurry" : k("careful") ? "careful" : "walk",
    look = null;
  if (ctl.steer === "keys") {
    // turning with the keys: Left and Right turn him (frame, `kA`), Forward walks the way he faces
    /* and the mouse does not turn him: it used to (2026-12-06, "keep following the mouse"), and later the same day Ric
       found it a bug ("when switching controls to keyboard the mouse keeps working") */
    look = kA;
    if (fwd) {
      mx = Math.cos(kA) * fwd;
      my = Math.sin(kA) * fwd;
    }
  } else {
    // the way to the mouse, whichever way he is able to face
    if (mouse.used && !touch && at) {
      const x = mouse.x - at.sx,
        y = mouse.y - at.sy;
      if (Math.hypot(x, y) > 16) mouse.a = Math.atan2(y, x);
      look = mouse.a;
    }
    /* Left and Right are his own, square to the way he faces (Ric, 2026-12-06: "left is left to the character ... and not to
       the screen"), replacing the screen's left and right; the screen's y points down, so his right is facing + 90° */
    if (fwd || side) {
      const a = mouse.a;
      mx = Math.cos(a) * fwd - Math.sin(a) * side;
      my = Math.sin(a) * fwd + Math.cos(a) * side;
      const n = Math.hypot(mx, my);
      if (n > 1) {
        mx /= n;
        my /= n;
      }
    }
  }
  /* a controller: the left stick as the walking thumb, the right as the looking one, and the mouse put aside while it is in use.
     The walking stick only walks (Ric, 2026-12-08: "left stick doesnt turn you just moves you left and right"): with the look
     stick let go he keeps the way he last faced (`padA`) and steps sideways or back, instead of turning to face his walk. */
  if (padActive()) {
    if (gp.n) {
      mx = gp.mx / gp.n;
      my = gp.my / gp.n;
      pace = gp.careful ? "careful" : gp.run ? "hurry" : gp.n < 0.45 ? "careful" : "walk";
    }
    if (gp.look != null) padA = gp.look;
    else if (padA == null) padA = world.me.look || 0;
    look = ctl.steer === "keys" && gp.look == null ? look : padA;
  } else padA = null;
  if (L.id !== null) {
    const n = Math.hypot(L.dx, L.dy);
    if (n > 0.15) {
      mx = L.dx / n;
      my = L.dy / n;
      pace = n > 1.35 ? "hurry" : n < 0.5 ? "careful" : "walk";
    }
  }
  if (Rr.a !== null) look = Rr.a;
  return { mx, my, look, pace };
}
let gx = innerWidth * 0.68,
  gy = innerHeight * 0.44;
function titleLight(dt, t) {
  // on the title page the flashlight follows the mouse, and wanders by itself until there is one
  const pointer = cursor.on ? cursor : aimF ? { x: aimF[0], y: aimF[1] } : mouse.used ? mouse : null;
  const tx = pointer ? pointer.x : innerWidth * (0.66 + 0.14 * Math.sin(t * 0.31)),
    ty = pointer ? pointer.y : innerHeight * (0.42 + 0.2 * Math.sin(t * 0.23 + 1)),
    k = 1 - Math.exp(-dt * 5);
  gx += (tx - gx) * k;
  gy += (ty - gy) * k;
  /* --x/--y are where the light is on the screen, on both pages; the title's map, which is 7% bigger on every side, adds
     its own 7vw/7vh (the glow and the scraps' shadows used to sit 7% off the pointer) */
  const root = state === "multi" ? $("multi") : $("title"),
    x = gx,
    y = gy;
  /* only on the three layers that draw the light (the map's mask, the lobby's, the shade): set on the whole page it had
     every element's style looked at again every frame, which froze a phone while the light wandered (Ric, 2026-12-11:
     "I think it has to do with the moving light") */
  const L = root._lights || (root._lights = root.querySelectorAll(":scope > .map, :scope > .shade, .bg .lit"));
  const X = Math.round(x) + "px",
    Y = Math.round(y) + "px";
  if (root._lx !== X || root._ly !== Y) {
    root._lx = X;
    root._ly = Y;
    for (const e of L) {
      e.style.setProperty("--x", X);
      e.style.setProperty("--y", Y);
    }
  }
  lightScraps(x, y, root); // the scraps' shadows fall away from it
}
