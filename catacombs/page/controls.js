/* Catacombs, the page: Controls: the bindings (ctl, kept as "catacombs:controls"), key and button names, the Controls pages,
   whether this is a touch screen, and where the touch buttons sit.
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
/* ---- Controls (TODO.md 8, 2026-12-06; Ric: "Settings for controls and controls need to be updated ... Most is built in
   Kondrite. So grab what you need from there. Make it look good for mobile and pc"). Taken from KONDRITE's controls
   page (kondrite/game/controls.js, input.js), in this page's own type and dark rather than its canvas:
   - keys are bound by where they are on the keyboard (`e.code`), so W A S D stay put on a French one; two to an action;
   - turning with the keys, for a laptop with no mouse (Ric, 2026-12-02: "space or the up arrow to go forward and the
     arrows to turn"): Left and Right turn you and Forward walks the way you face;
   - the mouse's three buttons each do what you pick (2026-12-06, Ric: "keep following the mouse and make it so the
     controls are editable"): facing the mouse stays the way to turn unless Turn with says the keys;
   - on a touch screen: the stick wherever your thumb lands (as it always was) or in one place, four sizes, left-handed,
     and every button dragged where you want it (KONDRITE's "drag the touch pad where you want it"), kept per way up;
   - a controller, on the W3C standard layout: unlike KONDRITE's, every button can be changed (same day, "make it so the
     controls are editable"), and the sticks swapped; in every menu and the pack it moves as the arrow keys and Enter
     would, and there its D-pad, A and B stay put, so nobody can bind their way out of a menu.
   All of it is this browser's (localStorage "catacombs:controls"), none of it is the world, an action or saved. Every
   thing a key, a click, a thumb or a controller does still goes through the same functions, and so through `act`. */
const gp = {
  on: false,
  name: "",
  held: [],
  was: new Set(),
  n: 0,
  mx: 0,
  my: 0,
  look: null,
  careful: false,
  run: false,
  at: -1e9
}; // the controller, as readPad last saw it
const KEYS0 = {
  fwd: ["KeyW", "ArrowUp"],
  back: ["KeyS", "ArrowDown"],
  left: ["KeyA", "ArrowLeft"],
  right: ["KeyD", "ArrowRight"],
  run: ["ShiftLeft", "ShiftRight"],
  careful: ["KeyC", null],
  light: ["KeyF", null],
  use: ["KeyE", null],
  swing: ["Space", null],
  pack: ["KeyB", "Tab"],
  map: ["KeyM", null],
  chalk: ["KeyQ", null],
  throw: ["KeyT", null],
  lay: ["KeyG", null],
  talk: ["KeyV", null]
};
/* the controller's buttons by their number on the standard layout: 0 A, 1 B, 2 X, 3 Y, 4 LB, 5 RB, 6 LT, 7 RT, 8 View,
   9 Start, 10 left stick pressed in (L3), 11 right (R3), 12-15 the D-pad up, down, left, right */
const PAD0 = {
  careful: [14, null],
  run: [10, null],
  light: [4, null],
  use: [0, null],
  swing: [5, null],
  pack: [3, null],
  map: [12, 8],
  chalk: [2, null],
  throw: [15, null],
  lay: [13, null],
  menu: [9, null],
  talk: [11, null],
  zoomOut: [6, null],
  zoomIn: [7, null]
};
const MOUSE0 = { 0: "light", 1: "none", 2: "swing" },
  MOUSEDO = ["light", "swing", "use", "pack", "map", "chalk", "throw", "lay", "talk", "none"];
const SIZES = [
  [0.85, "Small"],
  [1, "Medium"],
  [1.2, "Large"],
  [1.45, "Huge"]
];
const ctl = {
  keys: JSON.parse(JSON.stringify(KEYS0)),
  pad: JSON.parse(JSON.stringify(PAD0)),
  mouse: { ...MOUSE0 },
  sticks: "left",
  steer: "mouse",
  screen: "auto",
  walk: "free",
  size: 1,
  lefty: false,
  pos: { tall: {}, wide: {} }
};
const PADS = ["tp", "tm", "tl", "tu", "th", "tq", "tv", "pad"],
  okCode = c => typeof c === "string" && /^[A-Za-z0-9]{1,24}$/.test(c) && c !== "Escape";
try {
  const s = JSON.parse(localStorage.getItem("catacombs:controls"));
  if (s && typeof s === "object") {
    if (s.keys && typeof s.keys === "object")
      for (const a in KEYS0) {
        const k = s.keys[a];
        if (Array.isArray(k) && k.length === 2 && k.every(c => c === null || okCode(c))) ctl.keys[a] = k.slice();
      }
    if (s.pad && typeof s.pad === "object") {
      // Make room for trigger zoom when loading the old layout, keeping explicitly changed bindings.
      const old = { careful: 4, light: 6, swing: 7, throw: 5 },
        changed = new Set(),
        taken = new Set();
      const legacy = !Object.hasOwn(s.pad, "zoomIn") && !Object.hasOwn(s.pad, "zoomOut");
      for (const a in PAD0) {
        const k = s.pad[a];
        if (
          !Array.isArray(k) ||
          k.length !== 2 ||
          !k.every(c => c === null || (Number.isInteger(c) && c >= 0 && c < 16))
        )
          continue;
        if (legacy && k[0] === old[a] && k[1] === null) continue;
        ctl.pad[a] = k.slice();
        changed.add(a);
        for (const b of k) if (b !== null) taken.add(b);
      }
      for (const a in PAD0) if (!changed.has(a)) ctl.pad[a] = ctl.pad[a].map(b => (taken.has(b) ? null : b));
    }
    if (s.mouse && typeof s.mouse === "object")
      for (const b in MOUSE0) if (MOUSEDO.includes(s.mouse[b])) ctl.mouse[b] = s.mouse[b];
    if (s.sticks === "right") ctl.sticks = "right";
    if (["mouse", "keys"].includes(s.steer)) ctl.steer = s.steer;
    if (["auto", "on"].includes(s.screen)) ctl.screen = s.screen;
    if (["free", "fixed"].includes(s.walk)) ctl.walk = s.walk;
    if (SIZES.some(z => z[0] === s.size)) ctl.size = s.size;
    ctl.lefty = s.lefty === true;
    const frac = v => typeof v === "number" && v >= 0 && v <= 1; // a place that is not two shares of the screen is a button nobody could reach
    if (s.pos)
      for (const o of ["tall", "wide"])
        for (const id of PADS) {
          const q = s.pos[o] && s.pos[o][id];
          if (Array.isArray(q) && frac(q[0]) && frac(q[1])) ctl.pos[o][id] = [q[0], q[1]];
        }
  }
} catch (e) {}
const saveCtl = () => {
  try {
    localStorage.setItem("catacombs:controls", JSON.stringify(ctl));
  } catch (e) {}
};
/* `e.code` reads badly ("KeyW", "ShiftLeft"), so everything shown goes through here */
const KEYNAME = {
  Space: "Space",
  Enter: "Enter",
  NumpadEnter: "Num Enter",
  Tab: "Tab",
  ArrowUp: "↑",
  ArrowDown: "↓",
  ArrowLeft: "←",
  ArrowRight: "→",
  ShiftLeft: "L Shift",
  ShiftRight: "R Shift",
  Backspace: "Backspace",
  CapsLock: "Caps Lock",
  Minus: "−",
  Equal: "=",
  BracketLeft: "[",
  BracketRight: "]",
  Backslash: "\\",
  Semicolon: ";",
  Quote: "'",
  Backquote: "`",
  Comma: ",",
  Period: ".",
  Slash: "/",
  IntlBackslash: "\\",
  Delete: "Delete",
  Insert: "Insert",
  Home: "Home",
  End: "End",
  PageUp: "Page Up",
  PageDown: "Page Down"
};
const keyName = c =>
  KEYNAME[c] ||
  (/^Key([A-Z])$/.exec(c) || [])[1] ||
  (/^Digit(\d)$/.exec(c) || [])[1] ||
  (/^Numpad(\d)$/.exec(c) ? "Num " + c.slice(6) : c);
const kn = a => {
  const k = ctl.keys[a].find(Boolean);
  return k ? keyName(k) : "—";
}; // an action's first key, for what the page says
const withKey = s => s && s.replace(/(^|\n)E: /g, "$1" + (padActive() ? padName("use") || "—" : kn("use")) + ": "); // the prompts were written with E in them
const actOf = c => {
  for (const a in ctl.keys) if (ctl.keys[a].includes(c)) return a;
  return null;
};
const PADNAME = [
  "A",
  "B",
  "X",
  "Y",
  "LB",
  "RB",
  "LT",
  "RT",
  "View",
  "Start",
  "L3",
  "R3",
  "D-pad \u2191",
  "D-pad \u2193",
  "D-pad \u2190",
  "D-pad \u2192"
];
const padName = a =>
  ctl.pad[a]
    .filter(b => b !== null)
    .map(b => PADNAME[b])
    .join(" / ");
/* the controller is in charge until the mouse moves or a key is pressed (`keyAt`, 2026-12-08: A and D pressed after the
   controller used to leave it in charge, so the mouse's aim was dropped and he turned to face every step) */
let keyAt = 0;
const padActive = () => gp.on && gp.at > Math.max(mouse.at || 0, keyAt);
/* the two kinds of binding, read and shown the same way: two to an action, a box each */
const BIND = {
  key: { map: () => ctl.keys, name: keyName, first: "key", wait: "press a key" },
  pad: { map: () => ctl.pad, name: c => PADNAME[c], first: "button", wait: "press a button" }
};
const held = a => ctl.keys[a].some(c => c && keys.has(c));
/* what each key does, worded for the way you turn */
function doing(a) {
  const m = ctl.steer === "mouse";
  return {
    fwd: ["Forward", m ? "toward the mouse" : "the way you face"],
    back: ["Back", m ? "away from the mouse" : "backing away"],
    left: m ? ["Left", "his own left"] : ["Turn left", ""],
    right: m ? ["Right", "his own right"] : ["Turn right", ""],
    run: ["Run", "hold it"],
    careful: ["Carefully", "hold it: slower, and quiet"],
    light: ["Light", "off or on, or a candle or lantern lit again"],
    use: ["Use", "climb a shaft, back out, pick something up, search, or talk"],
    swing: ["Swing", "whatever you carry, or your fists; a gun is raised and fires down the line ahead"],
    pack: ["Pack", "your map, notebook, the Cata Guide, sketchbook, matches, kit, chalk and lights"],
    map: ["Map", "open it, or put it away"],
    chalk: ["Chalk", "the mark you picked in the pack, on the wall ahead or the floor"],
    throw: ["Throw", "a bottle, tin, skull or bone where you look, to make a noise there"],
    lay: ["Lay down", "a bone, skull, tin or bottle at your feet, pointing the way you face"],
    talk: ["Talk", "hold it, in a server: the people near you hear you (Settings: Voice chat)"],
    menu: ["Menu", "and back out of it"],
    zoomIn: ["Zoom in", "hold it to bring the cave or map closer"],
    zoomOut: ["Zoom out", "hold it to see more of the cave or map"],
    none: ["Nothing", ""]
  }[a];
}
const KGROUPS = [
  ["Moving", ["fwd", "back", "left", "right", "run", "careful"]],
  ["Doing", ["light", "use", "swing", "pack", "map", "chalk", "throw", "lay"]],
  ["Voice", ["talk"]]
];
const PGROUPS = [
  ["Moving", ["run", "careful"]],
  ["Doing", ["light", "use", "swing", "pack", "map", "chalk", "throw", "lay", "menu"]],
  ["Zoom", ["zoomIn", "zoomOut"]],
  ["Voice", ["talk"]]
];
/* a binding page's rows: an action, and its two boxes */
const binds = (dev, groups) =>
  groups
    .map(
      ([g, L]) =>
        `<h4 class="kgroup">${g}</h4>` +
        L.map(a => {
          const [n, d] = doing(a);
          return `<div class="krow"><span>${n}${d ? `<small>${d}</small>` : ""}</span>${box(dev, a, 0, n)}${box(dev, a, 1, n)}</div>`;
        }).join("")
    )
    .join("");
function box(dev, a, i, n) {
  const B = BIND[dev],
    c = B.map()[a][i],
    w = listen && listen.dev === dev && listen.a === a && listen.i === i,
    has = c !== null && c !== undefined;
  return `<button class="kbox${w ? " wait" : has ? "" : " none"}" data-dev="${dev}" data-key="${a}" data-i="${i}" data-f="${dev}-${a}-${i}" aria-label="${n}, ${i ? "second" : "first"} ${B.first}: ${w ? B.wait : has ? esc(B.name(c)) : "none"}">${w ? B.wait : has ? esc(B.name(c)) : "\u2014"}</button>`;
}
/* a binding taken: from whichever action had it, which is said; null takes it off */
function bind(dev, a, i, c) {
  const B = BIND[dev],
    M = B.map();
  kmsg = "";
  if (c === null) {
    M[a][i] = null;
    kmsg = `${doing(a)[0]} ${M[a].some(x => x !== null) ? `has one ${B.first} now.` : `has no ${B.first} now.`}`;
  } else {
    for (const b in M)
      for (let j = 0; j < 2; j++)
        if (M[b][j] === c && !(b === a && j === i)) {
          M[b][j] = null;
          if (b !== a)
            kmsg = `${B.name(c)} was ${doing(b)[0]}'s. ${doing(b)[0]} ${M[b].some(x => x !== null) ? `keeps its other ${B.first}.` : `has no ${B.first} now.`}`;
        }
    M[a][i] = c;
  }
  listen = null;
  saveCtl();
  paintCtl();
  talkName();
}
let ctab = null,
  listen = null,
  kmsg = "";
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const seg = (k, opts, v) =>
  `<div class="seg" role="group">${opts.map(([val, name]) => `<button data-set="${k}" data-v="${val}" data-f="${k}-${val}" aria-pressed="${val === v}">${name}</button>`).join("")}</div>`;
const rowOf = (name, note, ctrl) =>
  `<div class="row"><span>${name}${note ? `<small>${note}</small>` : ""}</span>${ctrl}</div>`;
const dl = L => `<dl>${L.map(([a, b]) => `<dt>${a}</dt><dd>${b}</dd>`).join("")}</dl>`;
function paintCtl() {
  const el = $("cpane");
  if (!ctab) ctab = touch ? "touch" : "keys";
  const f = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.f;
  for (const b of $("sctl").querySelectorAll(".ctabs button")) {
    const on = b.dataset.tab === ctab;
    b.setAttribute("aria-selected", on);
    b.tabIndex = on ? 0 : -1;
  }
  const lefty = ctl.lefty;
  el.innerHTML =
    ctab === "keys"
      ? rowOf(
          "Turn with",
          ctl.steer === "keys" ? "← and → turn you; a mouse, moved, still turns you to face it" : "you face the mouse",
          seg(
            "steer",
            [
              ["mouse", "The mouse"],
              ["keys", "The keys"]
            ],
            ctl.steer
          )
        ) +
        `<p class="khint${kmsg ? " said" : ""}" role="status">${esc(kmsg || "Click a key, then press the one you want. Esc leaves it as it was; Backspace takes it off.")}</p>` +
        binds("key", KGROUPS) +
        `<h4 class="kgroup">Always</h4><div class="krow"><span>Menu<small>or put away what is open</small></span><span class="kfix">Esc</span></div>${self.CatacombsMobs && !self.CatacombsMobs.MOBS.voisin.off ? `<div class="krow"><span>La Voisin's bottles<small>the left, the right, or turn back</small></span><span class="kfix">1 · 2 · 3</span></div>` : ""}` +
        `<div class="kfoot"><button id="kreset" data-f="kreset">Put every key back</button></div>`
      : ctab === "mouse"
        ? rowOf(
            "Moving it",
            ctl.steer === "mouse"
              ? "you face it, and walk toward it"
              : "you face it when it moves; the keys turn you from there",
            seg(
              "steer",
              [
                ["mouse", "Face the mouse"],
                ["keys", "Turn with keys"]
              ],
              ctl.steer
            )
          ) +
          [
            [0, "Left click"],
            [2, "Right click"],
            [1, "Middle click"]
          ]
            .map(([b, n]) =>
              rowOf(
                n,
                b === 1 ? "the wheel, pressed" : "",
                `<select data-mouse="${b}" data-f="mouse-${b}" aria-label="${n}">${MOUSEDO.map(a => `<option value="${a}"${ctl.mouse[b] === a ? " selected" : ""}>${doing(a)[0]}</option>`).join("")}</select>`
              )
            )
            .join("") +
          `<div class="kfoot"><button id="mreset" data-f="mreset">Put the mouse back</button></div>` +
          dl([
            [
              "In the pack",
              "click a thing for Use \u00b7 Drop \u00b7 Inspect; right-click or hold one in a search to look at it first"
            ],
            ["On the map", "drag it about; the wheel goes closer"]
          ])
        : ctab === "touch"
          ? rowOf(
              "Buttons on the screen",
              ctl.screen === "on" ? "always, even with a mouse" : "once a finger touches the screen",
              seg(
                "screen",
                [
                  ["auto", "Automatic"],
                  ["on", "Always"]
                ],
                ctl.screen
              )
            ) +
            rowOf(
              "Walking",
              ctl.walk === "fixed"
                ? "a stick in one place: put your thumb on it"
                : "the stick is wherever your thumb lands",
              seg(
                "walk",
                [
                  ["free", "Anywhere"],
                  ["fixed", "In one place"]
                ],
                ctl.walk
              )
            ) +
            rowOf(
              "Button size",
              "",
              seg(
                "size",
                SIZES.map(([v, n]) => [String(v), n]),
                String(ctl.size)
              )
            ) +
            rowOf(
              "Left-handed",
              lefty ? "walk with the right thumb, look with the left" : "walk with the left thumb, look with the right",
              seg(
                "lefty",
                [
                  ["0", "No"],
                  ["1", "Yes"]
                ],
                lefty ? "1" : "0"
              )
            ) +
            rowOf(
              "Where they are",
              Object.keys(ctl.pos.tall).length + Object.keys(ctl.pos.wide).length
                ? "moved; kept for each way you hold the phone"
                : "drag them where your thumbs want them",
              `<button id="tarrange" data-f="tarrange">Move the buttons</button>`
            ) +
            `<div class="kfoot"><button id="treset" data-f="treset">Put the buttons back</button></div>` +
            dl([
              [
                lefty ? "Right thumb" : "Left thumb",
                ctl.walk === "fixed" ? "on the stick: walk; push far to run" : "walk; push far to run"
              ],
              [lefty ? "Left thumb" : "Right thumb", "look; let go to face where you walk"],
              ["Light", "your light off or on, or a candle or lantern lit again"],
              [
                "Pack",
                "your map, notebook, the Cata Guide, sketchbook, batteries, matches, first aid kit and chalk; tap one to use, drop or inspect it"
              ],
              ["Chalk", "chalk the mark you picked in the pack"],
              ["Use", "climb a shaft, back out, pick something up, or search"],
              ["Swing", "whatever you are carrying"],
              ["Talk", "hold it, in a server: the people near you hear you"],
              ["Menu", "this"]
            ])
          : `<div class="gpstat" id="gpstat"></div>` +
            rowOf(
              "Sticks",
              ctl.sticks === "left"
                ? "walk with the left, look with the right"
                : "walk with the right, look with the left",
              seg(
                "sticks",
                [
                  ["left", "Walk left"],
                  ["right", "Walk right"]
                ],
                ctl.sticks
              )
            ) +
            `<p class="khint${kmsg ? " said" : ""}" role="status">${esc(kmsg || "Choose a box, then press the button you want on the controller. Esc leaves it as it was; Backspace takes it off.")}</p>` +
            binds("pad", PGROUPS) +
            `<h4 class="kgroup">Always</h4><div class="krow"><span>In a menu or the pack<small>D-pad moves focus, A selects, B goes back</small></span><span class="kfix">D-pad \u00b7 A \u00b7 B</span></div><div class="krow"><span>Walk<small>or move the cursor in menus and on maps</small></span><span class="kfix">${ctl.sticks === "left" ? "Left" : "Right"} stick</span></div><div class="krow"><span>Look<small>or pan a map or scroll a menu</small></span><span class="kfix">${ctl.sticks === "left" ? "Right" : "Left"} stick</span></div>` +
            `<div class="kfoot"><button id="preset" data-f="preset">Put every button back</button></div>`;
  padStatus(true);
  if (f) {
    const b = el.querySelector(`[data-f="${f}"]`) || $("sctl").querySelector(`[data-f="${f}"]`);
    if (b && b.focus) b.focus();
  }
}
let gpSaid = "";
function padStatus(force) {
  const g = $("gpstat");
  if (!g || $("sctl").hidden || ctab !== "pad") return;
  const s = gp.on
    ? `<b>${esc(gp.name)}</b>${gp.held.length ? "pressing " + gp.held.join(" · ") : "ready"}`
    : "<b>Nothing plugged in</b>Plug a controller in and press any button on it. The browser shows none until one has been touched.";
  if (force || s !== gpSaid) {
    gpSaid = s;
    g.innerHTML = s;
    g.classList.toggle("on", gp.on);
  }
}
/* a key box waits for the next key: Esc leaves it, Backspace or Delete takes it off, and a key another action had is
   taken from that one, which is said. Ctrl, Alt and Cmd are the browser's. Registered first, in the capture, so the
   key it takes never reaches the menu (Esc would shut it) or the game. */
addEventListener(
  "keydown",
  e => {
    if (!listen) return;
    e.preventDefault();
    if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    if (e.repeat) return;
    const { dev, a, i } = listen,
      c = e.code;
    if (c === "Escape") {
      listen = null;
      kmsg = "";
      return paintCtl();
    }
    if (c === "Backspace" || c === "Delete") return bind(dev, a, i, null);
    if (dev !== "key") return; // a controller's box waits for the controller
    if (/^(Control|Alt|Meta|OS)/.test(c)) {
      kmsg = "Ctrl, Alt and Cmd are the browser's. Pick another.";
      return paintCtl();
    }
    if (okCode(c)) bind(dev, a, i, c);
  },
  true
);
addEventListener(
  "pointerdown",
  e => {
    if (listen && !(e.target && e.target.closest && e.target.closest(".kbox.wait"))) {
      listen = null;
      kmsg = "";
      paintCtl();
    }
  },
  true
);
$("sctl").onclick = e => {
  const b = e.target.closest && e.target.closest("button");
  if (!b) return;
  if (b.dataset.tab) {
    ctab = b.dataset.tab;
    listen = null;
    kmsg = "";
    return paintCtl();
  }
  if (b.dataset.key) {
    listen = { dev: b.dataset.dev, a: b.dataset.key, i: +b.dataset.i };
    kmsg = "";
    return paintCtl();
  }
  const k = b.dataset.set,
    v = b.dataset.v;
  if (k === "steer") ctl.steer = v;
  else if (k === "sticks") ctl.sticks = v;
  else if (k === "walk") ctl.walk = v;
  else if (k === "size") ctl.size = +v;
  else if (k === "screen") {
    ctl.screen = v;
    toTouch(v === "on" ? true : matchMedia("(pointer:coarse)").matches);
  } else if (k === "lefty") {
    if ((v === "1") !== ctl.lefty) {
      ctl.lefty = v === "1";
      for (const o in ctl.pos) for (const id in ctl.pos[o]) ctl.pos[o][id][0] = 1 - ctl.pos[o][id][0];
    }
  } // the mirror of where they were, as KONDRITE's left-handed is
  else if (b.id === "kreset") {
    ctl.keys = JSON.parse(JSON.stringify(KEYS0));
    kmsg = "Every key is back where it started.";
  } else if (b.id === "mreset") {
    ctl.mouse = { ...MOUSE0 };
    ctl.steer = "mouse";
  } else if (b.id === "preset") {
    ctl.pad = JSON.parse(JSON.stringify(PAD0));
    ctl.sticks = "left";
    kmsg = "Every button is back where it started.";
  } else if (b.id === "treset") {
    ctl.pos = { tall: {}, wide: {} };
    ctl.size = 1;
    ctl.walk = "free";
  } else if (b.id === "tarrange") return arrange(true);
  else return;
  saveCtl();
  place();
  paintCtl();
};
$("sctl").onchange = e => {
  const m = e.target.dataset && e.target.dataset.mouse;
  if (m == null || !MOUSEDO.includes(e.target.value)) return;
  ctl.mouse[m] = e.target.value;
  saveCtl();
  paintCtl();
};
/* the tabs, as tabs: the arrow keys go along them */
$("sctl").addEventListener("keydown", e => {
  const b = e.target;
  if (!b.dataset || !b.dataset.tab || (e.key !== "ArrowRight" && e.key !== "ArrowLeft")) return;
  const T = ["keys", "mouse", "touch", "pad"],
    n = T.indexOf(b.dataset.tab) + (e.key === "ArrowRight" ? 1 : -1);
  ctab = T[(n + 4) % 4];
  e.preventDefault();
  paintCtl();
  const t = $("sctl").querySelector(`[data-tab="${ctab}"]`);
  if (t && t.focus) t.focus();
});

/* Is this a touch screen? Asked once at load, and answered again whenever a finger or a mouse lands:
   on Ric's phone (2026-12-03) "(pointer:coarse)" alone said no, so the thumbs walked him but Menu, Pack and Light never
   showed (Ric: "Mobile doesn't have a way to open maps or backpack or anything"). */
let touch =
  ctl.screen === "on" || matchMedia("(pointer:coarse)").matches || new URLSearchParams(location.search).has("touch");
function controls() {
  document.body.classList.toggle("touch", touch);
  talkName();
  if (!$("sctl").hidden) paintCtl();
}
/* Settings → Voice chat names whatever Talk is bound to */
function talkName() {
  const o = $("vmode").options;
  if (o && o[0])
    o[0].textContent = touch
      ? "Hold Talk to talk"
      : kn("talk") === "\u2014"
        ? "Hold Talk (no key set)"
        : `Hold ${kn("talk")} to talk`;
  worded();
}
/* Settings is words on black, like the menu (Ric, 2026-12-09, choosing "A" over paper and over the dark web form it
   was): a choice of a few is its words in a row with the menu's dash before the chosen one, not a dropdown. The
   <select> stays, hidden, as the one place the value is kept, so everything that reads or sets it is unchanged; the
   words are drawn again from its options (talkName renames one) and say which is chosen. */
function worded() {
  const all = document.querySelectorAll ? document.querySelectorAll("#pause select.worded") : []; // (the page test's stand-in has none)
  for (const sel of all) {
    let w = sel.nextElementSibling;
    if (!w || !w.classList.contains("words")) {
      w = document.createElement("span");
      w.className = "words";
      w.setAttribute("role", "group");
      w.setAttribute("aria-label", sel.getAttribute("aria-label") || "");
      sel.after(w);
    }
    w.textContent = "";
    for (const o of sel.options) {
      const b = document.createElement("button");
      b.type = "button";
      b.textContent = o.textContent;
      b.setAttribute("aria-pressed", o.value === sel.value);
      b.onclick = () => {
        if (sel.value === o.value) return;
        sel.value = o.value;
        sel.dispatchEvent(new Event("change"));
        worded();
      };
      w.append(b);
    }
  }
}
/* how many of an amount's ten bars are lit: drawn again when Settings opens and whenever an amount moves */
function barred() {
  for (const r of document.querySelectorAll ? document.querySelectorAll("#pause input[type=range]") : []) {
    const lo = +r.min || 0,
      hi = +r.max || 1;
    r.style.setProperty("--n", Math.round(((+r.value - lo) / (hi - lo)) * 10));
  }
}
$("pause").addEventListener("input", e => {
  if (e.target && e.target.type === "range") barred();
});
controls();
let fingerAt = -1e9; // a finger: some phones send its tap as a "mouse" pointer as well, so a mouse only counts when no finger came first
const toTouch = on => {
  if (ctl.screen === "on") on = true;
  if (on !== touch) {
    touch = on;
    controls();
    buttons();
  }
};
addEventListener(
  "touchstart",
  () => {
    fingerAt = performance.now();
    toTouch(true);
  },
  { capture: true, passive: true }
);
addEventListener(
  "pointerdown",
  e => {
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      fingerAt = performance.now();
      toTouch(true);
    } else if (e.pointerType === "mouse" && performance.now() - fingerAt > 1500) toTouch(false);
  },
  true
); // a laptop with a touch screen goes back to the keys on a mouse click
/* where the touch buttons are: dragged ones carry a share of the screen, kept for each way up ("tall", "wide"); the
   rest sit where the stylesheet puts them, mirrored for left hands */
const orient = () => (innerHeight > innerWidth ? "tall" : "wide");
function stickAt() {
  const u = ctl.size,
    q = ctl.pos[orient()].pad,
    r = 55 * u + 14;
  return q ? [q[0] * innerWidth, q[1] * innerHeight] : [ctl.lefty ? innerWidth - r - 26 : r + 26, innerHeight - r - 64];
}
function place() {
  const B = document.body;
  B.style.setProperty("--u", ctl.size);
  B.classList.toggle("lefty", ctl.lefty);
  B.classList.toggle("fixedstick", ctl.walk === "fixed");
  const P = ctl.pos[orient()];
  for (const id of PADS) {
    if (id === "pad") continue;
    const el = $(id),
      q = P[id],
      st = el.style;
    if (!q) {
      st.left = st.top = st.right = st.bottom = st.margin = st.transform = "";
      continue;
    }
    const r = el.getBoundingClientRect(),
      hw = (r.width || 60 * ctl.size) / 2 + 6,
      hh = (r.height || 60 * ctl.size) / 2 + 6; // never half off the screen, whatever turned it
    st.left = Math.min(Math.max(q[0] * innerWidth, hw), innerWidth - hw) + "px";
    st.top = Math.min(Math.max(q[1] * innerHeight, hh), innerHeight - hh) + "px";
    st.right = st.bottom = "auto";
    st.margin = "0";
    st.transform = "translate(-50%,-50%)";
  }
  if (ctl.walk === "fixed" || arranging) {
    const [x, y] = stickAt(),
      m = 55 * ctl.size + 6,
      p = $("pad").style;
    p.left = Math.min(Math.max(x, m), innerWidth - m) + "px";
    p.top = Math.min(Math.max(y, m), innerHeight - m) + "px";
  }
}
addEventListener("resize", () => place());
