/* Catacombs, the page: What happens in play, by the page: the death words, the light, Use, the map key, the pack hint, La
   Voisin's bottles, the cast on the screen, the operator's phones, sound, voices, throwing and chalk, and moving the
   touch buttons.
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
if (!view) throw new Error("Catacombs needs WebGL"); // world.js found none and stopped the page
/* What the death screen says did it (2026-12-05, Ric: "make it say something else like relatable to catacombs and say
   something that will let you know what you died by"). The heading is the ossuary's: about six million people lie in
   it. `by` comes on the rules' `killed` event (core.js `hurt`), one word per thing that can kill. */
const KILLED = {
  thing: "The thing in the dark found you.",
  buried: "The buried man caught you.",
  court: "The Court of Miracles.",
  swallower: "The swallower took you.",
  wax: "The wax man sealed you in.",
  seven: "One of the Seven caught you.",
  king: "The King of Thunes wanted his crown back.",
  walls: "The dead in the walls reached you.",
  mare: "The Mare rode you in the dark.",
  cataphile: "A cataphile beat you to death.",
  ankou: "The Ankou cut you down.",
  washer: "The washerwoman held you under.",
  hooded: "A hooded man shot you.",
  demon: "The priest's demon caught you.",
  hums: "You let the humming finish.",
  choir: "The Choir had you in the dark.",
  poison: "La Voisin's poison reached your heart.",
  voisin: "La Voisin took you.",
  lady: "The White Lady threw you.",
  operator: "The operator touched you.",
  reds: "The red ones pulled you down."
};
function killedBy(by) {
  if (by && by.startsWith("player:")) {
    const q = world.players.find(o => String(o.id) === by.slice(7));
    return `${(q && q.name) || "Another cataphile"} killed you.`;
  }
  return KILLED[by] || "Something down here had you.";
}
const lamp = () =>
  act("toggle", [], r => {
    if (r === "dead") say("The batteries are dead.", 2.5);
    else if (r === "nomatch") say("You have no matches.", 2.5);
    else if (r === "dry") say("The lantern is out of oil.", 2.5);
    else if (r === "lit") say("You strike a match.", 2);
  });
/* M opens the map straight away and puts it away again (Ric, 2026-12-04: "when your in game. And you press M. It opens
   your map"). The same rule as the pack: not dead, on a ladder, out, changing what he holds, or with no room to open it.
   Opened from the pack it still goes back to the pack; opened with M it just closes. */
const mapKey = () => {
  const p = world.me;
  if (papers.showing === "map") return papers.away();
  if (papers.showing && papers.showing !== "pack") return;
  if (p.dead || p.climb || p.out || p.swap) return;
  if (p.squeeze || p.crawl) return say("There's no room to open the map.", 2.5);
  hush();
  papers.open("map");
  buttons();
};
const pull = () => {
  const p = world.me;
  if (papers.showing) return papers.away();
  if (p.dead || p.climb || p.out || p.swap) return;
  if (p.squeeze || p.crawl) return say("There's no room to open the pack.", 2.5);
  hush();
  papers.open("pack");
  buttons();
  if (!packed) {
    packed = true;
    try {
      localStorage.setItem("catacombs:packed", "1");
    } catch (e) {}
  }
};
/* Until somebody has opened the pack once, they are told how, a few seconds in and twice more if they still have not
   (Ric, 2026-11-30: "needs to have a prompt for beginers to open your backpack"). Remembered in this browser. */
let packed = false,
  packAsk = 0,
  played = 0;
try {
  packed = localStorage.getItem("catacombs:packed") === "1";
} catch (e) {}
function use() {
  act("use", [], d => {
    if (d === "wall" || d === "niche" || d === "plaque") return screens.show(d);
    if (d === "doorwall") return screens.show("bonewall");
    if (d === "crown") return buttons();
    /* the crypt says nothing (Ric, 2026-12-04: "i want there to not be words explaining everything") */ if (
      d === "down"
    )
      say("You climb down.", 2.6);
    else if (d === "up") say("You climb up.", 2.6);
    else if (d === "leave") say("You climb back up.", 2.6);
    else if (d === "shaft") say("Rungs, going up into the dark. The top is shut.");
    else if (d === "stairs") say("Steps, going up. They end in stone.");
  });
}
/* La Voisin's two bottles (mobs.js, batch 6): one water, one poison, the same green. A choice on the screen, or 1 and 2. */
const pick = $("bottles");
pick.onclick = e => {
  const b = e.target.closest && e.target.closest("button");
  if (b) drink(+b.dataset.b);
};
/* Up to her, it is her face and the two bottles, close (Ric, 2026-12-02: "it needs to go to first person and she is
   holding the two bottles and you have to choose. with a button to go the other way too"). */
function bottles(on) {
  pick.hidden = !on;
  if (on) {
    voisinFace(pick.querySelector("canvas"));
    say(
      touch
        ? "She holds out two bottles, the same green."
        : "She holds out two bottles, the same green. 1: the left. 2: the right. 3: turn back.",
      8
    );
  }
}
function drink(k) {
  if (pick.hidden) return;
  bottles(false);
  act("choose", [k]);
}
function voisinFace(cv) {
  const g = cv.getContext("2d"),
    r = (x, y, w, h, c) => {
      g.fillStyle = c;
      g.fillRect(x, y, w, h);
    };
  g.clearRect(0, 0, 160, 100);
  // crimson velvet sewn with gold eagles, a white coif, her face in shadow under it, two bottles the same green held out
  for (let y = 40; y < 100; y++) {
    const half = 26 + (y - 40) * 0.55;
    r(80 - half, y, half * 2, 1, y % 7 ? "#6e1220" : "#5a0e1a");
  }
  for (const [x, y] of [
    [62, 62],
    [94, 58],
    [72, 82],
    [100, 86],
    [56, 92]
  ]) {
    r(x, y, 5, 1, "#c8a040");
    r(x + 1, y - 1, 3, 1, "#e0bc58");
    r(x + 2, y + 1, 1, 2, "#c8a040");
  }
  r(66, 8, 28, 34, "#e8e2d6");
  r(64, 14, 32, 30, "#d8d0c0");
  r(70, 16, 20, 24, "#2a1c16");
  r(72, 18, 16, 20, "#3a2820");
  r(75, 25, 3, 2, "#cfc6b0");
  r(83, 25, 3, 2, "#cfc6b0");
  r(77, 33, 6, 1, "#1a100c");
  for (const s of [-1, 1]) {
    const x = 80 + s * 44;
    r(x - 9, 62, 18, 10, "#d6c4a8");
    r(x - 6, 30, 12, 34, "#1f5a2a");
    r(x - 4, 32, 4, 28, "#3a8a48");
    r(x - 3, 22, 6, 9, "#1f5a2a");
    r(x - 3, 19, 6, 3, "#8a6a40");
    for (let k = 0; k < 6; k++) r(x + s * (-12 - k * 3), 64 + k * 2, 4, 4, "#6e1220");
  }
}
/* What the cast does to the screen (TODO.md 2): the dance's arrow, inside the swallower, the Mare on you in the dark, and
   which of the papers is open (the Borrowed goes through them with you). */
const ARROW = ["\u2191", "\u2192", "\u2193", "\u2190"],
  danceEl = $("dance"),
  insideEl = $("inside"),
  rideEl = $("ride");
let paperWas = "";
const myDance = () => {
  const M = world.mobs;
  if (!M) return null;
  for (const m of M.state.lady) if (m.dance && m.dance[world.me.id]) return m.dance[world.me.id];
  return null;
};
danceEl.querySelector(".pads").onclick = e => {
  const b = e.target.closest("button");
  if (b) act("step", [+b.dataset.k]);
};
function monsters() {
  const me = world.me,
    d = state === "play" ? myDance() : null;
  danceEl.hidden = !d;
  if (d) {
    const b = danceEl.querySelector("b"),
      k = ARROW[d.seq[d.i]];
    if (b.textContent !== k + "") b.textContent = k;
    danceEl.querySelector("i span").style.width =
      Math.max(0, Math.min(1, (d.until - world.time) / world.mobs.MOBS.lady.beat)) * 100 + "%";
    danceEl.querySelector(".pads").hidden = !touch;
  }
  insideEl.classList.toggle("on", !!(me.held && me.held.by === "swallower"));
  const ride = me.held && me.held.by === "mare";
  rideEl.style.opacity = ride ? 1 : 0;
  if (ride) {
    const s = Math.max(0, Math.min(1, me.held.struggle || 0)),
      o = 18 + 22 * s + 4 * Math.sin(world.time * 2.2);
    rideEl.style.background = `radial-gradient(circle at 50% 50%,rgba(0,0,0,0) ${o}%,rgba(0,0,0,.97) ${o + 16}%)`;
  }
  const pv = papers.showing && ["pack", "map", "notes", "draw", "guide"].includes(papers.showing) ? papers.showing : "";
  if (pv !== paperWas && state === "play") {
    paperWas = pv;
    act("paper", [pv]);
  }
}
/* The operator's phones (mobs.js): wind the crank and type the number you want (Ric: "it should be text and you type it"). */
const dialer = $("dialer"),
  dialnum = $("dialnum");
function asked(on) {
  if (!on && !dialer.hidden) Sounds.play("phone-hangup");
  dialer.hidden = !on;
  if (on) {
    dialnum.value = "";
    setTimeout(() => dialnum.focus && dialnum.focus(), 0);
  }
}
function ask() {
  if (dialer.hidden) return;
  const v = dialnum.value;
  asked(false);
  if (dialnum.blur) dialnum.blur();
  act("dial", [v]);
}
$("dialgo").onclick = ask;
dialnum.onkeydown = e => {
  if (e.key === "Enter") ask();
  if (e.key === "Escape") asked(false);
};
/* Playback reads the rules' events; it never changes the world or consumes its dice. */
const Sounds = self.CatacombsSounds
  ? self.CatacombsSounds.create({ listener: () => world.me })
  : {
      play() {},
      keep() {},
      tick() {},
      event() {},
      scene() {},
      unlock() {},
      stop() {},
      active() {},
      setVolume() {},
      title() {}
    };
Sounds.setVolume(set.volume);
$("volume").value = set.volume;
$("volume").oninput = e => {
  set.volume = +e.target.value;
  Sounds.setVolume(set.volume);
  saveSet();
};
const enableSound = () => {
  Sounds.unlock();
  Sounds.title(["title", "menu", "multi", "choose", "prize"].includes(state));
};
addEventListener("pointerdown", enableSound);
addEventListener("keydown", enableSound);
/* The music plays as the game opens (Ric, 2026-12-06). Where the browser blocks sound until a click or key, the context
   starts suspended and the first pointerdown/keydown above resumes it. */
try {
  enableSound();
} catch (_) {}
document.addEventListener("visibilitychange", () => {
  Sounds.active(!document.hidden && ["play", "pause", "title", "menu", "multi", "choose", "prize"].includes(state));
});
addEventListener("pagehide", () => Sounds.stop());
/* Voices (sounds/voice.js, 2026-12-06, Ric: "Proximity chat on Catacombs.... do it plz"): in a server, the people near
   you hear you, quieter with distance and through stone, and nobody on another floor; up top, everybody up top. The
   page's own, like the sounds: it reads the world, never writes it and never goes through `act`. Hold V (Talk on a
   phone), or Always on in Settings; the microphone is asked for the first time you talk. */
if (net && self.CatacombsVoice)
  voice = CatacombsVoice.create({
    send: (to, d) => net.voice(to, d),
    me: () => net.me(),
    live: () => !!net.role,
    peers: () => world.players.map(q => q.id),
    ice: () => net.ice(),
    world: () => world,
    mode: () => set.voice,
    volume: () => set.voices,
    told: what => {
      if (what === "asking") say("Your browser asks to use your microphone.", 4);
      else if (what === "denied") say("No microphone, so nobody can hear you. You can still hear them.", 5);
    }
  });
const talkMark = () => {
  $("talk").textContent = set.voice === "open" ? "Mic open" : "Talking";
};
$("vmode").value = set.voice;
$("vvol").value = set.voices;
talkMark();
$("vmode").onchange = e => {
  set.voice = e.target.value;
  saveSet();
  talkMark();
  if (voice) voice.wake();
  buttons();
};
$("vvol").oninput = e => {
  set.voices = +e.target.value;
  saveSet();
};
/* Up top (choosing where to go in, the letter, the lobby), the names of whoever is talking, each with a speaker. Below,
   no names: where a voice comes from is the voice's to tell. */
const SPEAKER =
  '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 9h4l5-4v14l-5-4H3z" fill="#e6dccb"/><path class="w" d="M15.5 8.5a5 5 0 0 1 0 7" fill="none" stroke="#e6dccb" stroke-width="2" stroke-linecap="round"/><path class="w" d="M18.5 5.5a9 9 0 0 1 0 13" fill="none" stroke="#e6dccb" stroke-width="2" stroke-linecap="round"/></svg>';
let talkersWere = "";
function talkers() {
  const box = $("talkers"),
    up = !!(voice && net && net.role && world.me.out && state !== "title");
  const list = up
    ? voice
        .talkers()
        .map(id => world.players.find(q => q.id === id))
        .filter(Boolean)
    : [];
  const key = list.map(q => q.id + ":" + (q.name || "")).join("|");
  if (key === talkersWere) return;
  talkersWere = key;
  box.textContent = "";
  box.hidden = !list.length;
  for (const q of list) {
    const d = document.createElement("div");
    d.innerHTML = SPEAKER;
    const n = document.createElement("span");
    n.textContent = q.name || "A cataphile";
    d.append(n);
    box.append(d);
  }
}
const talkKey = on => {
  on = !!on && !!(net && net.role);
  if (voice) voice.talk(on);
  $("tv").classList.toggle("on", on && !!voice);
};
/* Talk (Controls → Keys, V unless changed) works on any screen while you are in a server, not only walking about */
addEventListener("keydown", e => {
  if (
    listen ||
    e.repeat ||
    e.ctrlKey ||
    e.metaKey ||
    e.altKey ||
    e.target.tagName === "TEXTAREA" ||
    e.target.tagName === "INPUT" ||
    !(net && net.role) ||
    actOf(e.code) !== "talk"
  )
    return;
  talkKey(true);
});
addEventListener("keyup", e => {
  if (actOf(e.code) === "talk") talkKey(false);
});
addEventListener("pointerup", e => {
  if (e.pointerType === "mouse" && ctl.mouse[e.button] === "talk") talkKey(false);
});
addEventListener("blur", () => talkKey(false));
$("tv").addEventListener("pointerdown", e => {
  if (arranging) return;
  e.preventDefault();
  try {
    $("tv").setPointerCapture(e.pointerId);
  } catch (_) {}
  talkKey(true);
});
for (const ev of ["pointerup", "pointercancel", "lostpointercapture"])
  $("tv").addEventListener(ev, () => talkKey(false));
let rungTime = 0;
/* Throwing, and laying a trail (step 4, 2026-12-01). */
const throwOne = id => {
  if (state !== "play") return;
  act("hurl", [id], w => {
    if (!w) say(world.me.squeeze || world.me.crawl ? "There's no room to throw." : "You have nothing to throw.", 2.5);
  });
};
const layOne = () => {
  if (state !== "play" || papers.showing) return;
  act("mark", [], w => {
    if (!w) say("You have nothing to lay down.", 2.5);
    buttons();
  });
}; // the "put" event says where it lies
const swing = () => {
  if (state === "play" && !papers.showing) act("swing");
};
const NAMES = {
    kit: "first aid kit",
    chalk: "chalk",
    page: "torn-out page",
    bone: "bone",
    skull: "skull",
    can: "tin can",
    bottle: "bottle",
    cup: "gold cup",
    sou: "sou",
    tooth: "milk tooth",
    earth: "handful of wet earth",
    doorkey: "cellar key",
    cells: "batteries",
    matches: "matches",
    cross: "cross",
    totem: "totem",
    candle: "candle",
    fuses: "fuses",
    oil: "lantern oil",
    lantern: "oil lantern",
    headlamp: "headlamp",
    rounds: "rounds",
    token: "token",
    flashlight: "flashlight",
    rednote: "note" // the only paper left lying on the floor: "The Red Candle" a burnt-out red candle leaves (it said "rednote")
  },
  named = w => (world.RULES.arms[w] ? world.RULES.arms[w].name : NAMES[w] || w),
  an = s => (/^[aeiou]/.test(s) ? "an " : "a ") + s,
  one = w =>
    ({
      cells: "some batteries",
      matches: "a box of matches",
      fuses: "some fuses",
      oil: "some lantern oil",
      chalk: "a stick of chalk",
      rounds: "some rounds"
    })[w] || an(named(w));
const MARK = { arrow: "an arrow", cross: "a cross", circle: "a circle", tally: "a tally" };
const chalk = () => {
  if (state !== "play" || papers.showing) return;
  act("chalk", [], r => {
    if (r === "none") say("You have no chalk.", 2.5);
    else if (r === "water") say("The floor's under water. Chalk won't mark it.", 2.5);
  });
};
$("tp").onclick = () => go("pause");
$("tl").onclick = lamp;
$("tu").onclick = use;
$("tm").onclick = pull;
$("th").onclick = swing;
$("tq").onclick = () => chalk();
/* Move the buttons: the menu goes, the real buttons come up at their real size over the dark, and each is dragged where
   a thumb wants it. A tap here moves nothing and presses nothing. */
let arranging = false,
  dragging = null;
function arrange(on) {
  arranging = on;
  document.body.classList.toggle("arranging", on);
  $("arrange").hidden = !on;
  $("pause").hidden = on || (state !== "pause" && state !== "menu");
  if (on) {
    for (const id of ["tp", "tm", "tl", "tu", "th", "tq", "tv"]) $(id).hidden = false;
    $("th").textContent = "Swing";
    useSays("open the crate"); // the size it is in play
    $("pad").hidden = ctl.walk !== "fixed";
    place();
    $("adone").focus();
  } else {
    place();
    buttons();
    paintCtl();
    const t = $("tarrange");
    if (t && t.focus) t.focus();
  }
}
$("adone").onclick = () => arrange(false);
$("areset").onclick = () => {
  ctl.pos[orient()] = {};
  saveCtl();
  place();
};
addEventListener(
  "pointerdown",
  e => {
    if (!arranging) return;
    const el = e.target && e.target.closest && e.target.closest(".t,#pad");
    if (!el) return;
    e.preventDefault();
    dragging = { id: el.id, pid: e.pointerId };
    try {
      el.setPointerCapture(e.pointerId);
    } catch (_) {}
  },
  true
);
addEventListener("pointermove", e => {
  if (!dragging || e.pointerId !== dragging.pid) return;
  ctl.pos[orient()][dragging.id] = [
    Math.min(1, Math.max(0, e.clientX / innerWidth)),
    Math.min(1, Math.max(0, e.clientY / innerHeight))
  ];
  place();
});
const dropIt = e => {
  if (dragging && e.pointerId === dragging.pid) {
    dragging = null;
    saveCtl();
  }
};
addEventListener("pointerup", dropIt);
addEventListener("pointercancel", dropIt);
addEventListener(
  "click",
  e => {
    if (arranging && e.target && e.target.closest && e.target.closest(".t")) {
      e.preventDefault();
      if (e.stopImmediatePropagation) e.stopImmediatePropagation();
    }
  },
  true
);
