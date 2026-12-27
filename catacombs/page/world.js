/* Catacombs, the page: Settings ("catacombs:settings"), the world and `act` (every action goes through it), the crown's
   screens, old paper, the pack's taps, the words for first places and empty searches, and moving between screens (`go`).
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
/* settings, kept in this browser */
const set = {
  volume: 0.7,
  voice: "push",
  voices: 1,
  gain: 1,
  across: 10,
  steady: matchMedia("(prefers-reduced-motion:reduce)").matches,
  cups: matchMedia("(prefers-reduced-motion:reduce)").matches ? "still" : "full"
};
try {
  const s = JSON.parse(localStorage.getItem("catacombs:settings"));
  if (s) {
    if (typeof s.volume === "number" && s.volume >= 0 && s.volume <= 1) set.volume = s.volume;
    if (s.gain >= 0.7 && s.gain <= 1.8) set.gain = s.gain;
    if (s.across >= 5 && s.across <= 17) set.across = s.across;
    if (typeof s.steady === "boolean") set.steady = s.steady;
    if (["full", "still", "off"].includes(s.cups)) set.cups = s.cups;
    if (["push", "open", "off"].includes(s.voice)) set.voice = s.voice;
    if (s.voices >= 0 && s.voices <= 1.5) set.voices = s.voices;
  }
} catch (e) {}
const saveSet = () => {
  try {
    localStorage.setItem("catacombs:settings", JSON.stringify(set));
  } catch (e) {}
};
$("gain").value = set.gain;
$("across").value = set.across;
$("steady").checked = set.steady;
$("cups").value = set.cups;
$("cups").onchange = e => {
  set.cups = e.target.value;
  saveSet();
};
/* The close-ups (closeup.js): the mockup's pictures, Full, Still picture or Off. */
const closeups = self.CatacombsCloseups
  ? self.CatacombsCloseups("closeups/", () => set.cups)
  : { play() {}, load() {} };
$("gain").oninput = e => {
  set.gain = +e.target.value;
  saveSet();
};
$("across").oninput = e => {
  set.across = +e.target.value;
  saveSet();
};
$("steady").onchange = e => {
  set.steady = e.target.checked;
  saveSet();
};
const root = document.documentElement;
if (!root.requestFullscreen) $("full").parentNode.hidden = true;
$("full").onclick = () => {
  (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {});
};
document.addEventListener("fullscreenchange", () => {
  $("full").textContent = document.fullscreenElement ? "Leave full screen" : "Full screen";
});

let world,
  view = null,
  papers;
const M = CATACOMBS_MAP;
function fresh() {
  world = Catacombs.create(M, { above: true, game: Math.floor(Math.random() * 1e9) });
  world.scale = M.scale;
}
fresh();
const DO = self.CatacombsMulti.actions(world);
let net = null,
  voice = null;
/* Everything a person does to the world goes through here, by name (multi.js `actions`): alone it happens at once, as it
   always did; in a server it is sent and happens at the same step for everybody, and `done` hears what it came to. */
function act(name, args = [], done) {
  if (net && net.role) return net.act(name, args, done);
  const r = DO[name](world.me, ...args);
  if (done) done(r);
  return r;
}
/* the ground dug off this thread, round him and round whoever is about to appear (rules/digger.js), so running about
   does not stop the game for a piece of ground at a time (2026-12-04) */
try {
  const digger = self.CatacombsDigger && CatacombsDigger(M, Catacombs.RULES);
  if (digger) self.catacombsDig = (w, p, extra) => digger.frame(w, p, extra);
} catch (e) {
  console.error(e);
}
try {
  view = CatacombsView2D($("c"), $("o"), world, () => set);
} catch (e) {
  console.error(e);
}
if (!view) {
  document.querySelector(".lead").textContent = "This needs WebGL, and this browser does not have it.";
  $("tmp").hidden = true;
  throw new Error("Catacombs needs WebGL");
} // the page stops here: every file after this one checks `view` first
papers = CatacombsPapers($("papers"), world, M.sheet, {
  cups: () => set.cups,
  sound: name => Sounds.play(name),
  opened: what => {
    /* the chalk hint names the key Chalk is bound to (the bindings rule), or says "tap Chalk" on a phone (page.css .pp-tap) */
    const ck = document.querySelector(".pp-marks .pp-key kbd");
    if (ck) ck.textContent = padActive() ? padName("chalk") || "—" : kn("chalk");
    if (["map", "notes", "draw", "guide"].includes(what)) screens.limit(1);
    if (what && screens.showing === "reading") {
      document.body.classList.add("reading");
      document.body.classList.toggle("comparing", screens.count > 1);
    }
  },
  closed: () => {
    if (screens.showing === "reading") screens.away();
    document.body.classList.remove("reading", "comparing");
    act("leaveOff");
    keys.clear();
    buttons();
  },
  grab: k => act("grab", [k]),
  title: w => TITLE[w] || "",
  none: b => {
    const L = NONE[b.what] || NONE.bag;
    return L[Math.floor(b.s * L.length)];
  },
  back: () =>
    cut(() => {
      papers.open(null);
      go("title");
    }),
  cells: () => {
    papers.open(null);
    act("change", [], r => {
      if (r === true) say("You change the batteries.", 3);
      else if (r === "none") say("You have no batteries left.", 3);
      else if (r === "nolight") say("You have no flashlight to put them in.", 3);
    });
  },
  use: t => {
    if (crownThing(t)) return;
    if (LIGHTS[t.what]) return lit(t);
    // a weapon out of the pack into his hand, or the one in his hand put away
    if (world.RULES.arms[t.what]) {
      act("wield", [t.id === "arm" ? null : t.id], r => {
        if (!r && t.id === "arm") say("Your pack is full.", 2.5);
        buttons();
      });
      return;
    }
    if (world.RULES.throw.loud[t.what]) {
      papers.open(null);
      throwOne(t.id);
      return;
    }
    if (t.what !== "kit") return;
    papers.open(null);
    act("patch", [t.id], ([r, k]) => {
      if (r === "whole") say("You're not hurt.", 2.5);
      else if (r === "empty") say("The first aid kit is empty.", 3);
      else if (r != null) {
        say(
          `You clean the wound and bind it. ${k > 0.9 ? "The kit is still nearly full." : k > 0.6 ? "Most of the kit is left." : k > 0.35 ? "About half the kit is left." : k > 0.005 ? "There isn't much left in the kit." : "That was the last of the kit."}`,
          4
        );
      }
    });
  },
  drop: id => {
    act("drop", [id], r => {
      if (!r) return;
      buttons();
      // a guest hears back a moment later, so the pack is laid out again then; beside a search it is said there
      if (papers.showing === "pack" || papers.showing === "search") papers.fill();
      if (papers.showing === "search") papers.tell("You put it down.");
    });
  },
  // into the chest, or whatever he is going through (Ric, 2026-12-24)
  putIn: id => {
    act("putIn", [id], r => {
      if (!r) return;
      buttons();
      if (papers.showing === "search") papers.fill();
    });
  },
  /* In a server the page is torn out before the pack is known to have room, so a full pack loses it, and says so. */
  tear: pic => {
    const alone = !(net && net.role);
    let got;
    act("stow", ["page", { pic }], r => {
      got = r;
      if (!alone && !r) say("The pack is full. The page is lost.", 3);
    });
    if (alone && !got) {
      say("The pack is full.", 2.5);
      return false;
    }
    say("You tear the page out, fold it and tuck it in the notebook.", 3.5);
    return true;
  },
  marked: m => (
    act("setMark", [m]),
    say(
      touch
        ? `Chalk: ${MARK[m]}. Tap [[Chalk]] facing a wall or the floor.`
        : `Chalk: ${MARK[m]}. Press [[${(padActive() && padName("chalk")) || kn("chalk")}]] facing a wall or the floor.`,
      4
    )
  ),
  say: s => say(s, 2.5),
  // the King's Crown's map over floor 3 (draw/papers.js): the gravediggers' map, if you have it put together
  crownWall: () => {
    const c = world.crown,
      s =
        c &&
        !c.state.wall.open &&
        world.me.bag.some(q => q.what === "letter") &&
        c.spots({ level: 0, out: false }).find(o => o.what === "wall");
    return s ? [s.x, s.y] : null;
  },
  crownMap: () => {
    const t = world.me.bag.find(q => q.what === "gmap");
    return t && world.crown ? { id: t.id, lined: !!t.lined, cut: world.crown.cut() } : null;
  },
  crownSheet: px => screens.sheet(px),
  // the mechanic's work order: the three machines, ringed on the map while you hold it
  jobs: () => {
    const w = world.works;
    if (!w || !w.live() || !world.me.bag.some(q => q.what === "order")) return [];
    return w.PLACES.map((q, i) => ({
      n: i + 1,
      name: ["Generator", "Pump", "Floodgate"][i],
      level: q.level,
      x: q.x,
      y: q.y,
      done: w.running(i)
    }));
  },
  // "The Red Candle" in your notebook: where the third man lies, an X on floor 2 (crown.js `burnt`, Ric 2026-12-17)
  redMark: () => {
    const b = world.crown && world.crown.bodyAt && world.crown.bodyAt();
    return b && world.me.bag.some(q => q.what === "rednote") ? b : null;
  },
  /* the notebook opened flat (draw/notebook.js): each paper as crown.js draws it, the pieces as they tear, the cipher
     through `act`; Take it out reads a paper large through `use`, the way every paper was read before */
  paper: t => screens.paper(t),
  fixed: () => (world.works ? world.works.state.fixed.map(t => (t ? 1 : 0)).join("") : ""),
  piece: n => screens.piece(n),
  cipher: (id, cell, v, done) => act("cipher", [id, cell, v], done),
  fit: () => {
    papers.open(null);
    screens.show("pieces");
  },
  toMap: () => {
    papers.open("map");
    papers.floor(2);
  },
  crownLine: (id, x, y, q, done) => act("line", [id, x, y, q], done),
  enter: id => {
    if (busy) return;
    cut(() => {
      papers.open(null);
      act("down", [id]);
      go("play");
      view.snap();
      wasOff = false;
      say("You climb down. It's a long way.", 3.5);
    });
  }
});
/* The King's Crown's screens (draw/crown.js). `afterCrown` is what happens when the one showing is put away. */
let afterCrown = null,
  awarded = false,
  ending = false;
/* Out with the crown, the award's last page ends the game (Ric, 2026-12-10: "End the game"; "Back to the title, for
   everybody"): out of the server (a host closes it), a world of your own again, and the title. A server that went while
   you were reading the award (`left`) waited for this. */
function endGame() {
  ending = true;
  try {
    if (net && net.role === "host") net.close();
    else if (net && (net.role === "guest" || net.role === "orphan")) net.leave();
  } finally {
    ending = false;
  }
  const f = Catacombs.create(M, { above: true, game: Math.floor(Math.random() * 1e9) });
  world.load(f.save());
  world.me = world.players[0];
  awarded = false;
  papers.open(null);
  $("over").classList.remove("on");
  $("end").hidden = true;
  go("title");
}
/* where your light is on the crown's papers: the pointer, or the last place a finger touched, put on every paper there
   is each time it moves, the screen scrolls or a paper is drawn again (the screens redraw by innerHTML) */
let shineAt = null,
  shineRaf = 0;
function shine() {
  shineRaf = 0;
  for (const el of $("crown").querySelectorAll(".cr-paper")) {
    if (!shineAt) {
      el.style.removeProperty("--px");
      el.style.removeProperty("--py");
      continue;
    }
    const b = el.getBoundingClientRect(),
      z = b.width / el.offsetWidth || 1; // a page made smaller to fit the screen (`fit` in draw/crown.js)
    el.style.setProperty("--px", ((shineAt[0] - b.left) / z).toFixed(0) + "px");
    el.style.setProperty("--py", ((shineAt[1] - b.top) / z).toFixed(0) + "px");
  }
}
const shineSoon = () => {
  if (!shineRaf) shineRaf = requestAnimationFrame(shine);
};
/* Old paper (draw/aged.js): every paper the crown's screens show, the notebook's page and the sketchbook's, dressed as
   it is shown and again each time the dirt moves on a step (five minutes down; fully dirty at three hours, Ric,
   2026-12-05). The dirt is the time this player has been down (`inAt`); it reads the world and never writes it. A
   paper that came after you came up (Garnier's last letter) and the prize cards on the surface are clean. */
const Aged = self.CatacombsAged;
let ageRaf = 0;
function ageAll() {
  ageRaf = 0;
  const p = world && world.me;
  if (!Aged || !p) return;
  const dirt = Aged.dirtOf(world, p),
    g = world.game;
  for (const el of $("crown").querySelectorAll("[data-paper]"))
    Aged.dress(
      el,
      el.dataset.paper,
      Aged.hash(g + ":" + el.dataset.paper + ":" + (el.dataset.id || "")),
      el.dataset.fresh ? 0 : dirt
    );
  if (papers.age) papers.age(); // the notebook's pages and the papers taped in (draw/notebook.js dresses them)
  const cv = $("papers").querySelector(".pp-draw canvas");
  if (cv && cv.offsetWidth) Aged.backdrop(cv, "book", Aged.hash(g + ":sketch:" + p.id), dirt);
}
const ageSoon = () => {
  if (!ageRaf) ageRaf = requestAnimationFrame(ageAll);
};
(function every() {
  setTimeout(() => {
    ageSoon();
    every();
  }, 15000);
})(); // a paper left open gets dirtier too; nothing is drawn unless the step has moved
for (const t of ["pointermove", "pointerdown"])
  $("crown").addEventListener(t, e => {
    shineAt = [e.clientX, e.clientY];
    shineSoon();
  });
$("crown").addEventListener("scroll", shineSoon, { capture: true, passive: true });
addEventListener("resize", () => {
  shineSoon();
  ageSoon();
  if (papers.resized) papers.resized();
});
if (typeof MutationObserver === "function") {
  new MutationObserver(() => {
    shineSoon();
    ageSoon();
  }).observe($("crown"), { childList: true, subtree: true });
  new MutationObserver(ageSoon).observe($("papers"), {
    attributes: true,
    attributeFilter: ["hidden"],
    childList: true,
    subtree: true
  });
}
const screens = CatacombsCrownScreens($("crown"), {
  world: () => world,
  act,
  say: (t, n) => say(t, n),
  sound: n => Sounds.play(n),
  niche: () => use(),
  reading: n => {
    document.body.classList.toggle("reading", n > 0);
    document.body.classList.toggle("comparing", n > 1);
  },
  map: () => gmapOpen(),
  closed: back => {
    document.body.classList.remove("reading", "comparing");
    const f = afterCrown;
    afterCrown = null;
    // Closing a letter, or both, returns to the pack, from the notebook too (2026-12-05: "Closing papers should go to the
    // backpack first. Not close the backpack"). If a hit already closed the pack, both stay put away.
    if (back && papers.showing && !f && state === "play" && !world.me.dead) {
      act("leaveOff");
      papers.open("pack");
    }
    if (f) f();
    buttons();
  }
});
/* The mechanic's machines, close up (draw/works.js): up for as long as he is at one. */
const machine = CatacombsWorksScreen($("works"), {
  world: () => world,
  act,
  still: matchMedia("(prefers-reduced-motion: reduce)").matches
});
/* The gravediggers' map opens floor 3's, which it is of, with the sheet over it, and says it moves (Ric, 2026-12-10: "see
   that you can move it to find out where it is"). */
function gmapOpen() {
  papers.open("map");
  papers.floor(2);
  const t = world.me.bag.find(q => q.what === "gmap");
  if (t && !t.lined)
    say("Drag the gravediggers' map over floor 3 until its tunnels sit on the real ones. Turn it if they won't.", 6);
}
/* A paper, a piece or the crown tapped in the pack. */
function crownThing(t) {
  const P = world.RULES.papers;
  if (!P.includes(t.what) && t.what !== "piece" && t.what !== "crown") return false;
  if (t.what === "crown") {
    papers.open(null);
    screens.show("crown", t);
    return true;
  }
  if (t.what === "piece") {
    papers.open(null);
    screens.show("pieces");
    return true;
  }
  if (t.what === "gmap") {
    gmapOpen();
    return true;
  }
  /* a letter is read beside the open pack, so the notebook and sketchbook can still be taken out to work on it (Ric,
     2026-12-03: "letters should open next to the backpack") */
  document.body.classList.add("reading");
  screens.read(t);
  return true;
}
/* In a server, before going in. The server is after one prize, chosen by whoever made it (Ric, 2026-12-10: "When making
   the server. They should choose which item they are chasing"): its host leads it and everybody else aids, so there is no
   prize screen (its last code went on 2026-12-12). On the crown for the first time, Garnier's letter
   (the mechanic: the city's work order), then the way in (Screen 3); Back is the server's page again. */
function prizeMenu(ask) {
  go("prize");
  afterCrown = () => {
    go("multi");
    paintMulti();
  };
  const want = serverPrize(),
    then = () => choose(ask || "Choose where to go in.");
  const letters = () => {
    afterCrown = () => {
      go("multi");
      paintMulti();
    };
    const c = world.crown;
    if (c && c.on(world.me) === "mechanic" && !world.works.state.given.includes(world.me.id))
      act("ready", [], () => {
        // the city's work order, then the way in; the directions are in the notebook for when he is at a machine
        const t = world.me.bag.find(q => q.what === "order");
        if (t) papers.saw(t.id);
        afterCrown = then;
        screens.show("order", null, null, "Choose where to go in");
      });
    else if (c && c.on(world.me) === "crown" && !c.state.given.includes(world.me.id))
      act("ready", [], () => {
        /* the letter, then the page it says is enclosed, then the way in (Ric, 2026-12-03: "When you read the letter. It should take you
           to the next page the one he said he leaves with you. Otherwise you don't know where you should spawn") */
        // these two are read here, before going in, so their tabs carry no unread mark
        const had = w => {
          const t = world.me.bag.find(q => q.what === w);
          if (t) papers.saw(t.id);
          return t;
        };
        afterCrown = () => {
          afterCrown = then;
          screens.show("confession", had("confession"), null, "Choose where to go in");
        };
        had("letter");
        screens.show("letter", null, null, "Read the page he enclosed");
      });
    else {
      afterCrown = null;
      then();
    }
  };
  /* A guest hears its action was taken a moment before its own copy of the world has taken it: wait for the world to say so
     (three seconds at most), or the letter would be skipped */
  const settled = (n = 0) => {
    const c = world.crown;
    if (state !== "prize") return;
    if (!c || c.on(world.me) === want || n > 60) letters();
    else setTimeout(() => settled(n + 1), 50);
  };
  const c = world.crown;
  if (c && want && c.state.prizes[want] && c.on(world.me) !== want)
    act("prize", [want, c.state.prizes[want].lead == null ? "lead" : "aid"], () => settled());
  else letters();
}
/* Tapping a light in the pack (step 3, 2026-12-01): what world.light did, in words. The pack closes for what you would
   want to see by at once. */
const LIGHTS = { cells: 1, matches: 1, candle: 1, oil: 1, lantern: 1, headlamp: 1, flashlight: 1, cross: 1 };
function lit(t) {
  act("light", [t.id], r => lit2(t, r));
}
function lit2(t, r) {
  if (r === "filled") Sounds.play("oil-pour");
  if (["headon", "headflat", "headoff"].includes(r)) Sounds.play("cloth");
  if (r === "lit" && t.what === "lantern") Sounds.play("lantern-handle");
  const w = t.what === "lantern" ? "the lantern" : "the candle";
  const SAY = {
    changing: "You change the batteries.",
    none: "You have no batteries left.",
    nolight: "You have no flashlight to put them in.",
    matches: `${t.n} ${t.n === 1 ? "match" : "matches"}.`,
    headon: "You put the headlamp on.",
    headflat: "You put the headlamp on. Its batteries are dead.",
    headoff: "You take the headlamp off.",
    torchback: "You take your flashlight out.",
    torchswap: "You take the other flashlight. Yours goes in the pack.",
    on: "You switch the flashlight on.",
    off: "You switch the flashlight off.",
    dead: "Its batteries are dead.",
    cross: "You hold the cross up.",
    held: "You are holding it up.",
    nolantern: "You have nothing to pour it into.",
    full: "The lantern is full.",
    filled: "You fill the lantern.",
    away: `You put ${w} out and away.`,
    dry: "The lantern is out of oil.",
    nomatch: "You have no matches.",
    lit: `You strike a match and light ${w}.`
  };
  if (r && SAY[r]) say(SAY[r], 3);
  if (
    r === "changing" ||
    r === "headon" ||
    r === "headflat" ||
    r === "headoff" ||
    r === "lit" ||
    r === "away" ||
    r === "cross" ||
    r === "torchback" ||
    r === "torchswap" ||
    r === "on"
  )
    papers.open(null);
  else if (papers.showing === "pack") papers.fill();
  buttons();
}
/* The first time in each kind of place below. Short, and only what you would notice. */
const FIRST = {
  old: "Older workings. Somebody dug these by hand, a long time before the map.",
  wet: "Water. It's over your boots.",
  war: "Concrete. Somebody built this.",
  wrong: "This shouldn't be here."
};
/* What it is he is going through, and what there is to say when there was nothing in it. */
const NONE = {
    niche: ["The slot is empty."],
    body: ["The pockets are empty.", "Keys to somewhere, and nothing else.", "There's nothing on them."],
    skeleton: ["Rags, and nothing else.", "Nothing but dust.", "A button. That's all."],
    chest: ["Rotten cloth.", "Empty.", "Somebody got here first."],
    crate: ["Straw, and nothing in it.", "Splinters.", "Empty."],
    bag: ["Wet clothes.", "A map of the metro.", "Empty."],
    barrel: ["Black water, and nothing in it.", "Rust.", "Empty."],
    bucket: ["Dried mortar.", "Nothing.", "Rainwater, gone green."],
    cart: ["Stone, only stone.", "Rubble.", "Nothing but grit."],
    trash: ["Wrappers.", "Rotten food. Nothing else.", "Nothing worth keeping."],
    mattress: ["Stuffing, and nothing in it.", "Damp, and nothing under it.", "Nothing."],
    sleepingbag: ["Damp, and empty.", "A sock.", "Nothing inside."]
  },
  TITLE = {
    body: "The body",
    skeleton: "The bones",
    chest: "The chest",
    crate: "The crate",
    bag: "The bag",
    barrel: "The barrel",
    bucket: "The bucket",
    cart: "The cart",
    trash: "The rubbish",
    mattress: "The mattress",
    sleepingbag: "The sleeping bag"
  };
const VERB = {
  body: "search the body",
  skeleton: "go through the bones",
  chest: "open the chest",
  crate: "open the crate",
  bag: "look in the bag",
  barrel: "look in the barrel",
  bucket: "look in the bucket",
  cart: "go through the cart",
  trash: "go through the rubbish",
  mattress: "look under the mattress",
  sleepingbag: "look in the sleeping bag",
  heap: "go through the bones",
  ankou: "go through his cart"
}; // the cellar's heaps and the Ankou's cart said "E: undefined" until 2026-12-04
/* The game is not played under the end: no key reaches it. The button takes the keyboard once the words are up, not
   before, or a Space meant for a swing would press it. */
function theEnd() {
  const e = $("end");
  go("end");
  e.hidden = false;
  requestAnimationFrame(() => e.classList.add("on"));
  setTimeout(() => {
    if (state === "end") $("endb").focus();
  }, 3000);
}
$("endb").onclick = () => {
  const e = $("end");
  if (state !== "end" || !e.classList.contains("on")) return;
  e.classList.remove("on");
  $("endb").blur();
  setTimeout(() => {
    e.hidden = true;
  }, 600);
  act("up", ["end"]);
};
let state = "title",
  at = null,
  t0 = 0,
  clock = 0,
  sayT = 0,
  acc = 0,
  wasOff = false,
  busy = false;
const keys = new Set(),
  mouse = { x: innerWidth * 0.68, y: innerHeight * 0.44, used: false, a: world.me.look },
  L = { id: null, x: 0, y: 0, dx: 0, dy: 0 },
  Rr = { id: null, x: 0, y: 0, a: null };
let kA = world.me.look || 0,
  kAt = 0,
  padA = null; // padA: where he faces with a controller while the look stick is let go   // where he faces when turning with the keys (Controls → Keys → Turn with); the page's, never the world's
/* Words with keys in them, [[E]], put in `el` with each key drawn as one off a keyboard (Ric, 2026-12-21: "put a small box
   over the letter that you press so it looks a bit more like a key on a keyboard") */
const keyed = (el, s) => {
  if (!el.replaceChildren) return void (el.textContent = s.replace(/\[\[(.+?)\]\]/g, "$1"));
  el.replaceChildren(
    ...s
      .split(/\[\[(.+?)\]\]/)
      .map((t, i) => (i % 2 ? Object.assign(document.createElement("kbd"), { textContent: t }) : t))
  );
};
let prompted = null; // what the line at the bottom is showing, so it is not built again every frame
const prompt1 = line => {
  if (line !== prompted) {
    const k = withKey("E: "); // Use, as it is bound now
    if ($("say").replaceChildren)
      keyed(
        $("say"),
        line
          .split("\n")
          .map(l => (l.startsWith(k) ? `[[${k.slice(0, -2)}]] ${l.slice(k.length)}` : l))
          .join("\n")
      );
    else $("say").textContent = line.replace(/\[\[|\]\]/g, "");
    prompted = line;
  }
  $("say").classList.add("on");
};
let usesFor = null; // the words on the Use button
const useSays = what => {
  if (what === usesFor) return;
  keyed($("tu"), `[[Use]] ${(usesFor = what)}`);
  if (ctl.pos[orient()].tu) place(); // moved to an edge by hand: still all on the screen, however long the words
};
const say = (s, n = 4) => {
  prompted = null;
  keyed($("say"), s); // [[Q]] as a key here too (Ric, 2026-12-22)
  $("say").classList.add("on");
  sayT = n;
};
function buttons() {
  if (arranging) return;
  const on = touch && state === "play" && !papers.showing && !machine.showing && !world.me.out && !world.me.dead;
  if (ctl.walk === "fixed") {
    const p = $("pad");
    if (p.hidden === on) {
      p.hidden = !on;
      if (on) place();
    }
  } else if (L.id === null) $("pad").hidden = true;
  for (const i of ["tp", "tl", "tm"]) $(i).hidden = !on;
  $("th").hidden = !on;
  $("th").textContent =
    world.me.arm && world.RULES.arms[world.me.arm] && world.RULES.arms[world.me.arm].gun ? "Fire" : "Swing";
  $("tq").hidden = !(on && world.me.bag.some(t => t.what === "chalk"));
  const before = touch && world.me.out && ["choose", "prize", "multi"].includes(state); // up top, to plan before going in
  $("tv").hidden = !((on || before) && voice && net && net.role && set.voice === "push");
  document.body.classList.toggle("uptalk", before && !on);
  if (!on) {
    $("tu").hidden = true;
    $("pad").hidden = true;
  }
}
/* a phone, or a screen turned on its side too short for both: the menu, or the page it opens, one at a time */
const narrow = () => innerWidth <= 760 || innerHeight <= 560;
const hush = () => {
  sayT = 0;
  $("say").classList.remove("on");
};
function go(s) {
  hush();
  state = s;
  try {
    if (Sounds.title) Sounds.title(["title", "menu", "multi", "choose", "prize"].includes(s));
  } catch (e) {
    oops(e);
  }
  /* the music never stops a screen changing */ if (s !== "play" && s !== "pause")
    $("over").classList.remove("on"); /* given up while dying: it does not follow him into the next game */
  if (s === "title" || s === "multi") view.clearBlood();
  if (s === "multi") wantDeep(); // begun while he is still choosing (loop.js)
  if (s === "title" && net && net.peek) net.peek(); // who is down there, for the title
  /* a new page forgets where the light was on the last one; with a controller its first way is selected and lit */
  if (s === "title" || s === "multi") {
    aimF = null;
    if (padActive())
      setTimeout(() => {
        const r = $(s);
        if (state !== s || r.contains(document.activeElement)) return aimFocus();
        const L = reachable(r);
        if (L[0]) {
          L[0].focus({ preventScroll: true });
          aimFocus();
        }
      }, 0);
  }
  $("title").hidden = s !== "title";
  $("ttut").hidden = !!(net && net.role); // the tutorial stops the world, so never with somebody in it (tutorial.js)
  $("multi").hidden = s !== "multi";
  $("pause").hidden = s !== "pause" && s !== "menu";
  document.body.classList.toggle("in", s === "play");
  keys.clear();
  L.id = Rr.id = null;
  L.dx = L.dy = 0;
  Rr.a = null;
  if (s !== "play" && s !== "choose" && papers.showing) papers.open(null);
  if (s !== "prize" && s !== "play" && s !== "choose" && screens.showing) {
    afterCrown = null;
    screens.away();
  }
  if (arranging) arrange(false);
  if (s !== "pause" && s !== "menu") shut();
  else if (!$("pause").classList.contains("open")) shut();
  if (s === "play") kA = world.me.look || 0;
  $("ptitle").textContent = s === "menu" ? "Before you go in" : "Menu";
  $("pnote").hidden = s === "menu";
  $("res").textContent = s === "menu" ? "Back" : "Go on";
  $("quit").hidden = s === "menu";
  if (typeof paintSave === "function" && (s === "pause" || s === "menu")) paintSave(); // servers.js, loaded after
  if (s === "pause" || s === "menu") {
    $("res").focus();
    worded();
    requestAnimationFrame(barred);
  } else if (s === "play") document.activeElement && document.activeElement.blur();
  t0 = 0;
  buttons();
}
/* Settings or Controls opened beside the menu, or on its own on a phone (#pause.open), with a way back to the menu */
function tab(c) {
  $("sset").hidden = c;
  $("sctl").hidden = !c;
  $("pause").classList.add("open");
  $("pset").setAttribute("aria-current", !c);
  $("pctl").setAttribute("aria-current", c);
  listen = null;
  kmsg = "";
  if (c) paintCtl();
  worded();
  requestAnimationFrame(barred);
}
function shut() {
  $("pause").classList.remove("open");
  listen = null;
  const c = !$("sctl").hidden;
  $("pset").setAttribute("aria-current", !c);
  $("pctl").setAttribute("aria-current", c);
  /* beside the menu (a computer) the page still showing is marked */ if (state === "pause" || state === "menu") {
    const b = $("res");
    if (b.focus) b.focus();
  }
}
$("pback").onclick = () => {
  if (state === "menu") go("title");
  else shut();
};
const cut = f => {
  if (busy) return;
  busy = true;
  $("fade").classList.add("on");
  setTimeout(() => {
    f();
    busy = false;
    $("fade").classList.remove("on");
  }, 900);
};
function choose(ask) {
  go("choose");
  papers.open("choose", ask);
}
/* There is no single player (Ric, 2026-12-04: "Remove single player in its entirety. I planned it at a multiplayer only
   game. For now"). It was hidden from 2026-12-03 and came back as Go in after him wherever a server could not be made;
   now the title has one way in, Become a Cataphile, shown from the first paint (Ric, same day: it "takes longer than the
   rest of the page to load", and change it "To 'Become a Cataphile'"). Where a server cannot be made, the title says so.
   The rules still run a world on its own (`act` with no server, `choose`): that is the world shown behind the title and
   the one a host's server starts from, so only the way in is gone. */
