/* Catacombs, the page: A controller (KONDRITE's input.js `gpad`): read once a frame, the guide to its buttons, and the
   cursor and focus it moves through every menu and the pack.
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
if (!view) throw new Error("Catacombs needs WebGL"); // world.js found none and stopped the page
/* ---- a controller (KONDRITE's input.js `gpad`): polled once a frame. In play the sticks walk and look. On a screen
   the movement stick points at the same controls a mouse uses, while the D-pad moves keyboard focus. ---- */
const GPNAMES = {
  0: "A",
  1: "B",
  2: "X",
  3: "Y",
  4: "LB",
  5: "RB",
  6: "LT",
  7: "RT",
  8: "View",
  9: "Start",
  10: "L stick",
  11: "R stick",
  12: "Up",
  13: "Down",
  14: "Left",
  15: "Right"
};
const padGuide = $("padguide");
let lastGuide = "";
function paintPadGuide() {
  const active = padActive(),
    paper = papers.showing,
    map = paper === "map" || paper === "choose";
  const binding = (a, label) => [padName(a), label];
  const zoom = [binding("zoomIn", "Zoom in"), binding("zoomOut", "Zoom out")];
  const [walkStick, lookStick] = ctl.sticks === "left" ? ["Left stick", "Right stick"] : ["Right stick", "Left stick"];
  const select = [
    [walkStick, "Cursor"],
    ["D-pad", "Focus"],
    ["A", "Select"]
  ];
  const menu = [...select, [lookStick, "Scroll"], ["B", "Back"]];
  const playing = state === "play" && !world.me.dead && !world.me.out;
  let guide = [];
  if (active && !arranging && !listen) {
    if (map && !screens.showing) {
      guide = [[lookStick, "Pan"], ...zoom, ...select];
      if (paper === "map") guide.push(["← / →", "Floors"], ["B", "Put away"]);
      else guide.push(["B", "Back"]);
    } else if (layer()) {
      guide = (state === "title" || state === "end") && !screens.showing ? select : menu;
    } else if (playing && machine.showing) {
      guide = [
        [walkStick, "Your hand"],
        ["A", "Take hold"],
        ["B", "Step back"]
      ];
    } else if (playing) {
      guide = [
        binding("use", "Use"),
        binding("light", "Light"),
        binding("swing", world.RULES.arms[world.me.arm]?.gun ? "Fire" : "Swing"),
        binding("pack", "Pack"),
        binding("map", "Map"),
        binding("run", "Sprint"),
        ...zoom,
        [padName("menu") || "Start", "Menu"]
      ];
    }
  }
  const html = guide
    .filter(([button]) => button)
    .map(([button, label]) => `<span><kbd>${button}</kbd> ${label}</span>`)
    .join("");
  if (html !== lastGuide) {
    lastGuide = html;
    padGuide.innerHTML = html;
  }
  padGuide.hidden = !html || (playing && !layer() && !paper);
  padGuide.classList.toggle("paper-guide", !!paper && paper !== "choose" && !screens.showing);
  padGuide.classList.toggle("entrance-guide", paper === "choose" && !screens.showing);
  document.body.classList.toggle("pad-active", active);
}
function readPad(dt) {
  let g = null;
  try {
    if (typeof navigator !== "undefined" && navigator.getGamepads)
      for (const q of navigator.getGamepads() || [])
        if (q && q.connected !== false && q.buttons && q.axes) {
          g = q;
          break;
        }
  } catch (e) {}

  if (!g) {
    if (gp.on) {
      gp.on = false;
      gp.run = false;
      gp.n = 0;
      gp.look = null;
      gp.at = -1e9;
      gp.was = new Set();
      gp.held = [];
      if (gp.talk) {
        gp.talk = false;
        talkKey(false);
      }
    }
    return;
  }

  gp.on = true;
  gp.name =
    String(g.id || "")
      .replace(/\s*\(.*$/, "")
      .trim() || "A controller";

  const btn = i => {
    const b = g.buttons[i];
    return !!b && (b.pressed || b.value > 0.5);
  };

  const ax = i => {
    const v = g.axes[i];
    return typeof v === "number" && isFinite(v) ? v : 0;
  };

  const W = ctl.sticks === "left" ? 0 : 2;
  const Lk = 2 - W;
  const on = a => ctl.pad[a].some(b => b !== null && btn(b));

  let x = ax(W),
    y = ax(W + 1),
    n = Math.hypot(x, y);
  if (n < 0.24) x = y = n = 0;

  gp.mx = x;
  gp.my = y;
  gp.n = Math.min(1, n);

  const rx = ax(Lk),
    ry = ax(Lk + 1);
  gp.look = Math.hypot(rx, ry) > 0.4 ? Math.atan2(ry, rx) : null;
  gp.careful = on("careful");

  // Cancel sprint when stamina runs out.
  if (world.me.wind <= 0) gp.run = false;

  {
    const t = !listen && !arranging && on("talk");
    if (t !== !!gp.talk) {
      gp.talk = t;
      talkKey(t);
    }
  }

  const down = new Set();
  for (let i = 0; i < 16; i++) if (btn(i)) down.add(i);

  const d = y < -0.6 ? 0 : x > 0.6 ? 1 : y > 0.6 ? 2 : x < -0.6 ? 3 : -1;

  if (d >= 0) down.add("stick" + d);
  if (down.size || gp.n || gp.look != null) gp.at = performance.now();

  const was = gp.was;
  const edge = k => down.has(k) && !was.has(k);

  gp.was = down;
  gp.held = [...down].filter(k => typeof k === "number").map(k => GPNAMES[k]);

  if (listen && listen.dev === "pad") {
    for (let i = 0; i < 16; i++) if (edge(i)) return bind("pad", listen.a, listen.i, i);
    return;
  }

  if (listen || arranging) {
    gp.run = false;
    return;
  }

  const hit = a => ctl.pad[a].some(b => b !== null && edge(b));

  const moved = edge(12) ? 0 : edge(15) ? 1 : edge(13) ? 2 : edge(14) ? 3 : -1;
  const zoom = Number(on("zoomIn")) - Number(on("zoomOut"));

  const inGameplay =
    state === "play" &&
    !world.me.dead &&
    !world.me.out &&
    !screens.showing &&
    pick.hidden &&
    dialer.hidden &&
    !papers.showing &&
    !layer();

  // Cancel sprint outside normal gameplay.
  if (!inGameplay) gp.run = false;

  // at a machine the walking stick is the hand and A closes it
  if (machine.showing && !layer()) {
    if (edge(1) || hit("pack") || hit("map")) return machine.away();
    if (hit("menu") || (!padName("menu") && edge(9))) return go("pause");
    machine.pad(x, y, dt, down.has(0));
    return;
  }

  if (!screens.showing && (papers.showing === "map" || papers.showing === "choose")) {
    const pan = gp.look === null ? 0 : dt * 420;

    if (pan || zoom) papers.moveMap(rx * pan, ry * pan, Math.exp(zoom * dt * 1.6));

    if (papers.showing === "map") {
      if (edge(1) || hit("menu") || hit("pack") || hit("map")) return papers.away();

      if (moved === 1 || moved === 3) {
        hidePadCursor();
        papers.turn(moved === 1 ? 1 : -1);
        return;
      }

      padUI(moved, edge(0), x, y, 0, dt);
      return;
    }
  }

  if (
    state === "play" &&
    !world.me.dead &&
    !world.me.out &&
    !screens.showing &&
    pick.hidden &&
    dialer.hidden &&
    $("tutpage").hidden &&
    !papers.showing
  ) {
    // Click sprint once to enable it, again to disable it.
    if (inGameplay && hit("run")) {
      gp.run = !gp.run && world.me.wind > 0;
    }

    if (zoom) {
      set.across = Math.max(5, Math.min(17, set.across - zoom * dt * 8));
      $("across").value = set.across;
    }

    const dancing = myDance();
    const step = moved >= 0 ? moved : d >= 0 && edge("stick" + d) ? d : -1;

    if (dancing && step >= 0) act("step", [step]);

    const now = a => ctl.pad[a].some(b => b !== null && !(dancing && b >= 12) && edge(b));

    if (now("use")) use();
    if (now("swing")) swing();
    if (now("light")) lamp();
    if (now("chalk")) chalk();
    if (now("throw")) throwOne();
    if (now("lay")) layOne();
    if (now("pack")) pull();
    if (now("map")) mapKey();

    if (now("menu") || (!padName("menu") && edge(9))) back();

    return;
  }

  if (edge(9) || edge(1) || hit("menu")) return back();

  if (state === "play" && papers.showing && (hit("pack") || hit("map"))) return hit("pack") ? pull() : mapKey();

  padUI(moved, edge(0), x, y, papers.showing === "choose" ? 0 : ry, dt);
}
/* the screen on top, where the controller's focus moves */
function interfaceLayer() {
  if (!$("tutpage").hidden) return $("tutpage"); // the tutorial's first page, over everything: A could not press its Start (2026-12-23)
  if (screens.showing) return $("crown");
  if (papers.showing) return $("papers");
  if (!pick.hidden) return pick;
  if (!dialer.hidden) return dialer;
  if (!$("end").hidden) return $("end");
  for (const id of ["pause", "multi", "title"]) if (!$(id).hidden) return $(id);
  return null;
}
function layer() {
  return padSelect ? padOptions : interfaceLayer();
}
const reachable = root =>
  [...root.querySelectorAll("button,a[href],input,select,textarea,[tabindex]:not([tabindex='-1'])")].filter(
    el =>
      !el.disabled &&
      !(el.classList.contains("pp-way") && el.tabIndex < 0) &&
      el.getClientRects().length &&
      getComputedStyle(el).visibility !== "hidden"
  );
function nav(dir) {
  const root = layer();
  if (!root) return;
  const L = reachable(root);
  if (!L.length) return;
  const cur = document.activeElement;
  if (!L.includes(cur)) return L[0].focus();
  if ((dir === 1 || dir === 3) && cur.type === "range") {
    const s = +cur.step || 1;
    cur.value = Math.min(+cur.max, Math.max(+cur.min, +cur.value + (dir === 1 ? s : -s)));
    cur.dispatchEvent(new Event("input", { bubbles: true }));
    return;
  }
  if ((dir === 1 || dir === 3) && cur.tagName === "SELECT") {
    cur.selectedIndex = Math.min(cur.options.length - 1, Math.max(0, cur.selectedIndex + (dir === 1 ? 1 : -1)));
    cur.dispatchEvent(new Event("change", { bubbles: true }));
    return;
  }
  const r = cur.getBoundingClientRect(),
    cx = r.left + r.width / 2,
    cy = r.top + r.height / 2,
    [ux, uy] = [
      [0, -1],
      [1, 0],
      [0, 1],
      [-1, 0]
    ][dir];
  let best = null,
    bs = Infinity;
  for (const el of L) {
    if (el === cur) continue;
    const q = el.getBoundingClientRect(),
      dx = q.left + q.width / 2 - cx,
      dy = q.top + q.height / 2 - cy,
      along = dx * ux + dy * uy;
    if (along <= 4) continue;
    const s = along + Math.abs(dx * uy - dy * ux) * 2.5;
    if (s < bs) {
      bs = s;
      best = el;
    }
  }
  if (best) {
    best.focus();
    if (best.scrollIntoView) best.scrollIntoView({ block: "nearest" });
  }
}
function press() {
  const root = layer(),
    cur = document.activeElement;
  if (!root) return;
  if (!root.contains(cur) || cur === root) return nav(0);
  if (cur.tagName === "SELECT") return openPadOptions(cur);
  if (cur.tagName === "INPUT" && (cur.type === "text" || cur.type === "password" || cur.type === "number"))
    return cur.focus();
  cur.click();
}

const padCursor = $("padcursor"),
  padOptions = $("padoptions");
const cursor = { x: 0, y: 0, on: false, hover: null };
let padSelect = null;
function hidePadCursor() {
  cursor.on = false;
  padCursor.hidden = true;
  if (cursor.hover) cursor.hover.classList.remove("pad-hover");
  cursor.hover = null;
}
function pointed() {
  const root = layer(),
    hit = document.elementFromPoint(cursor.x, cursor.y);
  if (!root || !hit) return null;
  const besideLetter =
    root === $("crown") && papers.showing && document.body.classList.contains("reading") && $("papers").contains(hit);
  return root.contains(hit) || besideLetter ? hit : null;
}
function cursorControl(hit) {
  const el = hit?.closest("button,a[href],input,select,textarea") || hit?.closest("label")?.control;
  return el && !el.disabled ? el : null;
}
function paintPadCursor() {
  if (padSelect && (!padActive() || !interfaceLayer()?.contains(padSelect) || !padSelect.getClientRects().length))
    closePadOptions(false);
  if (!cursor.on || !padActive() || !layer() || listen || arranging) return hidePadCursor();
  const hit = cursorControl(pointed());
  if (hit !== cursor.hover) {
    if (cursor.hover) cursor.hover.classList.remove("pad-hover");
    if (hit) hit.classList.add("pad-hover");
    cursor.hover = hit;
  }
  padCursor.classList.toggle("on", !!hit);
  padCursor.style.transform = `translate(${Math.round(cursor.x)}px,${Math.round(cursor.y)}px)`;
  padCursor.hidden = false;
}
function padUI(dir, select, x, y, scroll, dt) {
  const root = layer();
  if (!root) return;
  if (dir >= 0) {
    hidePadCursor();
    nav(dir);
    aimFocus();
  } else if (x || y) {
    if (!cursor.on) {
      const focused = document.activeElement,
        r = focused && root.contains(focused) ? focused.getBoundingClientRect() : null;
      cursor.x = r && r.width ? r.left + r.width / 2 : innerWidth / 2;
      cursor.y = r && r.height ? r.top + r.height / 2 : innerHeight / 2;
      cursor.on = true;
    }
    const speed = 780 * Math.min(1, Math.hypot(x, y)) * dt;
    cursor.x = Math.max(0, Math.min(innerWidth - 1, cursor.x + x * speed));
    cursor.y = Math.max(0, Math.min(innerHeight - 1, cursor.y + y * speed));
    if (root === $("multi") || root === $("title")) aimAt(cursor.x, cursor.y);
  }
  if (Math.abs(scroll) > 0.24) {
    // Scroll the pane under the pointer first, so long settings lists and open notes stay reachable.
    const from = cursor.on ? pointed() : document.activeElement;
    for (let el = from && root.contains(from) ? from : root; el && root.contains(el); el = el.parentElement) {
      if (el.scrollHeight <= el.clientHeight || !/auto|scroll/.test(getComputedStyle(el).overflowY)) continue;
      const before = el.scrollTop;
      el.scrollTop += scroll * dt * 630;
      if (el.scrollTop !== before) break;
    }
  }
  if (select) {
    if (cursor.on) clickCursor();
    else press();
  }
}
function clickCursor() {
  const hit = pointed(),
    el = cursorControl(hit);
  if (!el) {
    hit?.click?.();
    return;
  }
  el.focus({ preventScroll: true });
  if (el.tagName === "SELECT") return openPadOptions(el);
  if (el.type === "range") {
    const r = el.getBoundingClientRect();
    if (cursor.x < r.left || cursor.x > r.right || cursor.y < r.top || cursor.y > r.bottom) return;
    const lo = +el.min,
      hi = +el.max,
      step = +el.step || 1,
      t = Math.max(0, Math.min(1, (cursor.x - r.left - 8) / Math.max(1, r.width - 16)));
    const before = el.value;
    el.value = Math.min(hi, lo + Math.round((t * (hi - lo)) / step) * step);
    if (el.value !== before) {
      el.dispatchEvent(new Event("input", { bubbles: true }));
      el.dispatchEvent(new Event("change", { bubbles: true }));
    }
    return;
  }
  el.click();
}
// Native select popups need a real pointer event. Give the controller the same options in a DOM list it can click.
function openPadOptions(el) {
  padSelect = el;
  padOptions.textContent = "";
  padOptions.setAttribute(
    "aria-label",
    el.getAttribute("aria-label") || el.labels?.[0]?.querySelector("span")?.textContent || "Choices"
  );
  let selected = null;
  for (const option of el.options) {
    const b = document.createElement("button");
    b.type = "button";
    b.textContent = option.text;
    b.disabled = option.disabled || option.parentElement?.disabled === true;
    b.setAttribute("aria-current", option.selected);
    if (option.selected && !b.disabled) selected = b;
    b.onclick = () => {
      const before = el.selectedIndex;
      el.selectedIndex = option.index;
      closePadOptions();
      if (el.selectedIndex !== before) el.dispatchEvent(new Event("change", { bubbles: true }));
    };
    padOptions.append(b);
  }
  const r = el.getBoundingClientRect(),
    width = Math.min(innerWidth - 16, Math.max(160, r.width));
  padOptions.style.width = width + "px";
  padOptions.style.left = Math.max(8, Math.min(innerWidth - width - 8, r.left)) + "px";
  padOptions.hidden = false;
  const h = padOptions.offsetHeight,
    below = r.bottom + 4;
  padOptions.style.top = (below + h <= innerHeight - 8 ? below : Math.max(8, r.top - h - 4)) + "px";
  (selected || padOptions.querySelector("button:not([disabled])"))?.focus({ preventScroll: true });
}
function closePadOptions(restore = true) {
  const el = padSelect;
  padSelect = null;
  padOptions.hidden = true;
  if (restore) el?.focus({ preventScroll: true });
}
addEventListener("pointermove", hidePadCursor);
addEventListener("pointerdown", e => {
  hidePadCursor();
  if (padSelect && !padOptions.contains(e.target)) closePadOptions(false);
});
addEventListener("resize", () => {
  hidePadCursor();
  if (padSelect) closePadOptions();
});
place();
