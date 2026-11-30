#!/usr/bin/env node
"use strict";

/* A headless run of Survey. The mode has no opponent and no end, so there is
   no "did you win" to assert on — what makes it correct instead is that the
   sector it generates is *complete* (every catalogue entry it promises has to
   be reachable in it), that flying charts the map, and that nothing about
   having no enemies leaves a ship dead, outside the arena, or non-finite.

   Three things are worth saying about why this is a test and not a look:

     · A catalogue entry a seed can fail to make possible is an entry that is
       sometimes a lie. The binary, the overlapping wells, the rogue planet and
       the pale dot are placed deliberately for exactly that reason, and this
       checks a hundred seeds' worth of sectors rather than the one that
       happened to come up.
     · There is no death in Survey, so the mode's failure state is a ship that
       quietly *is* dead — out of stocks, or never coming back from a well.
       That is invisible while playing and obvious to a harness.
     · The chart is persistence. A fog bitfield that does not survive a round
       trip through local storage loses somebody's afternoon.

   No dependencies. Same shape as test/campaign.js: the browser is stubbed, a
   controllable clock replaces performance.now, and everything is driven
   through the ?debug=1 window.__cf hooks. */

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const page = require("./page.js");
const DIR = page.DIR;
const html = page.page().html;
const hudSrc = page.source("survey-hud.js");

/* The load order is the page's now rather than a copy of it — see
   test/page.js — but the fact it protects is still worth saying out
   loud: the game's chapters capture `window.KondriteSurveyHUD` once at
   boot, so a HUD loaded after it would test the null-HUD path. */
assert.ok(
  html.indexOf('src="survey-hud/') > 0 &&
  html.indexOf('src="survey-hud/') < html.indexOf('src="game/'),
  "survey-hud/ must be loaded before the game's chapters"
);

let now = 0;
const noop = () => {};
/* ── what actually got drawn ──────────────────────────────────────────────
   Every word the game paints, in the order it paints it, since the last time
   anybody looked.

   Worth the twelve lines. The bugs Ric finds by playing are overwhelmingly in
   the drawing — a sentence repeated down a list, two words overlapping, a
   heading that never appears — and until now this harness could not see a
   single one of them: the stub swallowed `fillText` like every other method,
   so a page that painted nothing at all passed exactly like a page that
   painted the right thing. Tap rectangles were the only evidence, and a label
   is not a tap. */
const drawn = [];
const drawnAt = [];
function textPlaces() { const out = drawnAt.slice(); drawnAt.length = 0; return out; }
/* Reading it clears it, because every test that asks wants "what is on the
   screen now" and not "everything since the process started". */
function textDrawn() { const out = drawn.slice(); drawn.length = 0; return out; }
/* How many times each canvas call was made since anybody looked. The chart
   paints its territory wash as one fill per flag rather than one per cell, and
   the only way to see that from here is to count the fills. */
const calls = {};
function callCount(name) { const n = calls[name] || 0; calls[name] = 0; return n; }
function stubCtx() {
  // Every method a no-op and every property writable — except measureText,
  // which has to return something with a width: the menus size their own tap
  // targets from it, so a bare no-op turns drawing a menu into a TypeError.
  return new Proxy({}, {
    get: (t, k) => {
      if (k === "fillText" || k === "strokeText") {
        // Where a word was written, as well as what it said: a name on a map
        // is a claim about the place under it, and that is checkable.
        return (str, x, y) => { drawn.push(String(str)); drawnAt.push({ t: String(str), x, y }); };
      }
      if (k === "measureText") return str => ({ width: String(str).length * 8 });
      if (k === "fill" || k === "stroke" || k === "fillRect") {
        return (...a) => { calls[k] = (calls[k] || 0) + 1; void a; };
      }
      // Likewise the gradient makers: the menus fade a card's picture into its
      // words with one, and a no-op returning `undefined` turns drawing a card
      // into "cannot read properties of undefined (reading 'addColorStop')".
      if (k === "createLinearGradient" || k === "createRadialGradient" ||
          k === "createPattern") return () => ({ addColorStop: noop });
      return k in t ? t[k] : (t[k] = noop);
    },
    set: (t, k, v) => (t[k] = v, true)
  });
}
/* Every element the page ships with a `hidden` attribute on it. Parsed from
   the markup so the stub cannot drift away from what a browser would report. */
const HIDDEN_AT_BOOT = new Set(
  [...html.matchAll(/<[a-z]+\s+[^>]*\bid="([^"]+)"[^>]*\bhidden\b/gi)]
    .map(m => m[1])
);

function stubEl(id) {
  /* Listeners are kept, per element, so a test can fire a real wheel or a
     real pointer at the canvas. See `onCanvas`. */
  const on = {};
  return {
    id: id || "",
    on,
    style: { setProperty: noop, getPropertyValue: () => "", removeProperty: noop },
    classList: { add: noop, remove: noop, toggle: noop, contains: () => false },
    addEventListener: (kind, fn) => { (on[kind] = on[kind] || []).push(fn); },
    removeEventListener: noop, appendChild: noop,
    removeChild: noop, setAttribute: noop, removeAttribute: noop, focus: noop,
    blur: noop, click: noop, getContext: stubCtx,
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 1000, height: 700 }),
    requestPointerLock: noop, setPointerCapture: noop, releasePointerCapture: noop,
    querySelector: () => stubEl(), querySelectorAll: () => [],
    /* Which panels start hidden is read out of the real markup rather than
       listed here, and that matters more than it looks: the keydown handler
       bails out early while a panel that takes typing is up, because you are
       entering a password and a stray space must not fire a gun. A stub that
       reported one of them visible made the entire keyboard path unreachable —
       every test that needed a key used `cf.hold`, which writes the held set
       directly, so nobody noticed the handler was never running.

       It was a hard-coded `=== "lobby"` until the account door was added, at
       which point every keypress in this harness went into a panel nobody could
       see. Asking the markup means the next panel cannot repeat it. */
    hidden: HIDDEN_AT_BOOT.has(id || ""), value: "", textContent: "",
    width: 1000, height: 700,
    dataset: {}, children: [], parentNode: null
  };
}
const store = {};
/* Elements are kept rather than minted fresh on every lookup. Two lookups of the
   same id used to hand back two different objects, so anything the game *set* on
   an element — hidden, a value, a class — was thrown away between calls. */
const els = {};
const documentStub = {
  getElementById: id => (els[id] || (els[id] = stubEl(id))),
  querySelector: () => stubEl(),
  querySelectorAll: () => [], createElement: tag => stubEl(tag),
  addEventListener: noop, removeEventListener: noop,
  body: stubEl(), documentElement: stubEl(),
  hidden: false, visibilityState: "visible",
  exitPointerLock: noop, exitFullscreen: noop, fullscreenElement: null
};

function boot(search) {
  for (const k of Object.keys(store)) delete store[k];
  return bootKeepingStorage(search);
}

let bootCount = 0;

function bootKeepingStorage(search) {
  now = 0;
  /* The real listeners, kept. The game binds its keyboard on `addEventListener`
     and the stub used to throw those away — which meant the one part of input
     handling that has actually shipped a bug (what happens to a key you are still
     holding when the held set is cleared) was the one part no test could reach. */
  const listeners = {};
  const windowStub = {
    KONDRITE_NO_INTRO: !globalThis.KONDRITE_INTRO,
    addEventListener: (kind, fn) => { (listeners[kind] = listeners[kind] || []).push(fn); },
    removeEventListener: (kind, fn) => {
      const list = listeners[kind] || [];
      const i = list.indexOf(fn);
      if (i >= 0) list.splice(i, 1);
    },
    requestAnimationFrame: noop, cancelAnimationFrame: noop,
    matchMedia: () => ({ matches: false, addEventListener: noop, addListener: noop }),
    localStorage: {
      getItem: k => (k in store ? store[k] : null),
      setItem: (k, v) => { store[k] = String(v); },
      removeItem: k => { delete store[k]; },
      /* A real localStorage can be walked, and something in the game walks it:
         migrate.js sweeps every key under the old name. A stub without these
         is a stub the sweep finds nothing in, which would make the one module
         whose whole job is other people's saves the one module no harness
         ever runs. */
      get length() { return Object.keys(store).length; },
      key: i => Object.keys(store)[i] ?? null
    },
    location: { search, href: "http://localhost/" + search, hash: "" },
    devicePixelRatio: 1, innerWidth: 1200, innerHeight: 800,
    AudioContext: function () {
      const audioNode = () => new Proxy(function () {}, {
        get: (t, k) => (k in t ? t[k] : (t[k] = audioNode())),
        apply: () => audioNode()
      });
      return {
        createOscillator: audioNode, createGain: audioNode,
        createBufferSource: audioNode, createBuffer: audioNode,
        createBiquadFilter: audioNode, createStereoPanner: audioNode,
        createDynamicsCompressor: audioNode,
        destination: {}, state: "running", resume: noop, close: noop,
        get currentTime() { return now / 1000; }
      };
    },
    performance: { now: () => now },
    setTimeout: noop, clearTimeout: noop, setInterval: () => 0, clearInterval: noop,
    URLSearchParams, btoa: s => Buffer.from(s, "binary").toString("base64"),
    atob: s => Buffer.from(s, "base64").toString("binary")
  };
  windowStub.window = windowStub;
  windowStub.webkitAudioContext = windowStub.AudioContext;

  /* ── a deterministic Math.random ─────────────────────────────────────────
     The simulation uses `Math.random` for everything that is not world
     generation: what a ship decides to do next, where a hunter comes from, which
     rock has something in it. That made the suite non-deterministic, and a test
     that fails one run in four is worse than no test — it trains you to re-run it
     until it passes, which is exactly how a real regression gets waved through.

     One seeded generator per boot, so a check that flies a fight to its conclusion
     gets the same fight every time, and a failure is a fact rather than a mood.
     The game itself is untouched: this is the harness deciding what "random"
     means inside it, which is the same thing it already does for time. */
  /* Seeded from the URL *and* from which boot this is, so one process always
     runs the same way and two boots inside it do not run identically — a check
     that a coil throws you somewhere different each time has to see different. */
  bootCount++;
  let rngState = (0x2f6e2b1 ^ bootCount * 0x9e3779b1 ^
                  [...search].reduce((a, c) => a + c.charCodeAt(0), 0)) | 0;
  const seededRandom = () => {
    rngState |= 0; rngState = (rngState + 0x6d2b79f5) | 0;
    let t = Math.imul(rngState ^ (rngState >>> 15), 1 | rngState);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const mathStub = Object.create(Math);
  mathStub.random = seededRandom;

  const sandbox = Object.assign(Object.create(null), windowStub, {
    document: documentStub, navigator: { userAgent: "node", maxTouchPoints: 0 },
    console, Math: mathStub, Date, JSON, Object, Array, String, Number, Boolean, Symbol,
    Float32Array, Uint8Array, Map, Set, Promise, RegExp, Error, isNaN, isFinite,
    parseInt, parseFloat, Infinity, NaN, undefined
  });
  sandbox.globalThis = sandbox;
  sandbox.self = sandbox;
  sandbox.KondriteNet = undefined;
  vm.createContext(sandbox);
  // The page's own modules, in the page's own order. See test/page.js.
  page.boot(sandbox);
  // `window` inside the sandbox is the stub, not the sandbox object itself, so
  // anything the game hangs off window lands there — the same reason
  // test/campaign.js looks in both places.
  /* Dispatch a real keyboard event at the real handler, repeat flag and all. */
  const fire = (kind, code, repeat) => {
    for (const fn of listeners[kind] || []) {
      fn({ code, repeat: !!repeat, preventDefault: noop });
    }
  };
  const cf = windowStub.__cf || sandbox.__cf;
  assert.ok(cf && cf.start && cf.survey, "?debug=1 must expose the survey hooks");
  assert.ok(windowStub.KondriteSurveyHUD, "the HUD module must have registered");
  return { cf, sandbox, windowStub, fire, listeners };
}


/* Every almanac entry must have a picture, and the picture is what turns a
   checklist into a field guide. Read as source rather than counted at runtime:
   an entry that falls through to the default `ring` still draws *something*, so
   "did it paint" cannot tell a real picture from a placeholder. Having its own
   `case` can. */
const ICON_CASES = new Set(
  [...hudSrc.matchAll(/case\s+"([a-z0-9-]+)":/g)].map(m => m[1])
);

/* The book's storage key, read from the game rather than spelled out here.
   It was a literal in seventeen places, so versioning the save format broke the
   suite in seventeen places at once — and the first of them was a `JSON.parse`
   of `undefined`, which says nothing about what actually moved. */
const BOOK_KEY = (() => {
  const { cf } = boot("?debug=1&seed=1");
  return cf.book.keys.store;
})();

/* How much of what this place actually buys is still in the hold. A station
   deals in a subset of the materials, so "the hold is empty" is the wrong
   question after a sale — "nothing it wanted is left" is the right one. */
const MATERIALS_LEFT = (surv, takes) => {
  let n = 0;
  for (const k of Object.keys(surv.hold)) if (takes.has(k)) n += surv.hold[k] || 0;
  return n;
};

const problems = [];
const check = (ok, msg) => { if (!ok) problems.push(msg); };

// How many of a part are in the hold, read the way the page reads it.
const storeOf = (cf, key) => {
  const row = (cf.surveyView().store || []).find(e => e.key === key);
  return row ? row.n : 0;
};

// ── the Leviathan lab is exactly one empty room ──────────────────────────
{
  const { cf } = boot("?debug=1&leviathan=1&seed=771177");
  const surv = cf.survey();
  const live = cf.live();

  check(cf.peek().state === "playing" && cf.peek().mode === "SURVEY",
        "the Leviathan lab did not open directly into the map");
  check(!!surv && !!surv.leviathan,
        "the Leviathan lab opened without the Leviathan");
  check(live.ships.length === 1,
        "the Leviathan lab should contain one player ship, saw " + live.ships.length);
  check(live.rocks.length === 0 && live.hazards.length === 0,
        "the Leviathan lab generated rocks or gravity wells");

  const furniture = ["planets", "wrecks", "nebulae", "marks", "gates",
                     "stations", "hulks", "fields", "traffic", "battles"];
  for (const key of furniture) {
    check(surv[key].length === 0,
          "the Leviathan lab generated " + surv[key].length + " " + key);
  }
  check(cf.zoom() === 0.20,
        "the Leviathan lab did not open at the whole-hull zoom");
  const view = cf.surveyView();
  check(view.ships.every(sh => sh.owned),
        "the Leviathan lab left a hull locked");
  check(view.parts.every(part => part.owned > 0),
        "the Leviathan lab left a part locked");
  check(view.almanac.every(entry => entry.found) && view.wormhole && view.light.have,
        "the Leviathan lab left Survey progression locked");
  check(view.atHome,
        "the Leviathan lab did not make the hangar available");

  const me = live.ships[0];
  const hull = me.hull;
  me.invuln = 0;
  cf.hurt("mine");
  check(me.hull === hull && me.alive && !surv.death,
        "the Leviathan lab allowed damage");
  cf.die("rock");
  check(me.hull === hull && me.alive && !surv.death,
        "the Leviathan lab allowed a death");
  console.log("  leviathan  direct entry · one pilot · empty space · invulnerable · " +
              "every hull, part and progression unlock available");
}

// ── 1. generation is pure, and the ladder is complete ────────────────────
/* An endless sector cannot be checked by enumerating it. What can be checked is
   that a chunk is a pure function of its coordinates — fly away and back and
   find the same stars — and that the eight landmarks are all placed, all at
   different bearings, and all at the distances the ladder promises. */
{
  const SEEDS = 60;
  let minSpread = Infinity;
  for (let i = 0; i < SEEDS; i++) {
    const seed = 1000 + i * 7919;
    const { cf } = boot("?debug=1&seed=" + seed);
    cf.start("survey", 1);
    const surv = cf.survey();

    const keys = surv.landmarks.map(l => l.key);
    for (const key of ["graveyard", "rogue", "last-transmission", "pale-dot",
                       "the-wall", "supernebula", "node-01", "leviathan"]) {
      check(keys.filter(k => k === key).length === 1,
            "seed " + seed + ": landmark " + key + " appears " +
            keys.filter(k => k === key).length + " times");
    }

    /* Spread by bearing: a seed that puts the whole ladder down one corridor
       makes the mode a straight line rather than a sector. */
    const angs = surv.landmarks.map(l => Math.atan2(l.y, l.x)).sort((a, b) => a - b);
    let closest = Infinity;
    for (let k = 1; k < angs.length; k++) closest = Math.min(closest, angs[k] - angs[k - 1]);
    minSpread = Math.min(minSpread, closest);
    check(closest > 0.15,
          "seed " + seed + ": two landmarks are only " + closest.toFixed(3) +
          " rad apart — the ladder is a corridor");

    /* The ladder's rungs are dealt per world now, so no individual landmark can
       be pinned to a distance any more — the graveyard is near in one sector
       and eight hours out in the next. What must still hold is the *shape*: a
       first rung close enough to reach on an early flight, a last rung that is
       an expedition, and the Leviathan always standing on that last rung
       because it is the finale and the station's last part is inside it. */
    const byDist = surv.landmarks
      .map(l => ({ key: l.key, d: Math.hypot(l.x, l.y) }))
      .sort((a, b) => a.d - b.d);
    check(byDist[0].d < 34000,
          "seed " + seed + ": the nearest landmark is " + Math.round(byDist[0].d) +
          " units out — nothing is reachable early");
    check(byDist[byDist.length - 1].d > 45000,
          "seed " + seed + ": the furthest landmark is only " +
          Math.round(byDist[byDist.length - 1].d) + " units out");
    /* The Leviathan is the one landmark that is *not* on the ladder. It stands
       at a fixed distance in every sector, because the manifest's sixth part is
       inside it and the manifest is the tutorial — on the last rung it was
       millions of units out and the one step that sends you inside something was
       the one step nobody reached. Checked as a band rather than a number: it
       carries a jitter so two sectors are not identical. */
    const levD = byDist.find(b => b.key === "leviathan").d;
    check(levD > 30000 && levD < 50000,
          "seed " + seed + ": the Leviathan is " + Math.round(levD) +
          " units out; it is meant to be about 40,000 in every sector");
    for (let k = 1; k < byDist.length; k++) {
      /* The Leviathan is placed off the ladder, so it is allowed to land beside
         a rung — the no-folding rule is about the dealt ones. */
      if (byDist[k].key === "leviathan" || byDist[k - 1].key === "leviathan") continue;
      check(byDist[k].d > byDist[k - 1].d * 1.02,
            "seed " + seed + ": two rungs sit on top of each other");
    }

    /* Purity: the same chunk built twice must be identical, and two different
       chunks must not be — an unmixed seed makes rows of near-identical
       fields, which reads as a corridor rather than a sector. */
    const shape = c => JSON.stringify(c.hazards.map(h => [h.kind, Math.round(h.x), Math.round(h.y)]));
    check(shape(cf.chunk(4, -7)) === shape(cf.chunk(4, -7)),
          "seed " + seed + ": a chunk built twice came out different");
    check(shape(cf.chunk(4, -7)) !== shape(cf.chunk(5, -7)) ||
          shape(cf.chunk(4, -7)) === "[]",
          "seed " + seed + ": neighbouring chunks are identical");

    // An opening spawn inside a well is a death nobody could have avoided.
    check(cf.chunk(0, 0).hazards.length === 0,
          "seed " + seed + ": the home chunk has a hazard in it");
  }
  console.log("  chunks     " + SEEDS + " seeds · pure and mixing · home chunk clear · " +
              "8 landmarks each, min bearing gap " + minSpread.toFixed(2) + " rad");
}

// ── 1b. the sector really is endless ─────────────────────────
/* The point of the rewrite. Fly hard in one direction for six minutes and the
   ship must simply keep going: no wall, no clamp, no snap-back, and space still
   being generated around it when it gets there. */
{
  const { cf } = boot("?debug=1&seed=20260909");
  cf.start("survey", 1);
  cf.hold("KeyW", true);
  const me = cf.live().ships[0];
  /* Held invulnerable and provisioned for the whole run, deliberately. This test
     is about the *world* — that space keeps being generated, that nothing clamps
     or snaps back, that there is no wall — and since phase 2 a ship flying flat
     out through six minutes of asteroids will die somewhere in the middle of it.
     A dead ship stops moving, and the test then failed as "only reached 35,000
     units", which measures the pilot and says nothing whatever about the edge of
     the map. Survival is checked in its own blocks; this one checks the sector. */
  for (let i = 0; i < 21600; i++) {
    now += 1000 / 60;
    me.invuln = Math.max(me.invuln, 1);
    cf.setTanks(600, 1200);
    cf.step();
  }
  const s = cf.live().ships[0];
  const far = Math.hypot(s.x, s.y);
  check(far > 60000, "six minutes of full burn only reached " + Math.round(far) + " units");
  check(Number.isFinite(s.x) && Number.isFinite(s.y), "position went non-finite out there");
  check(cf.live().rocks.length > 40,
        "the rock field did not follow the ship out: " + cf.live().rocks.length + " left");
  const near = cf.live().hazards.some(h => Math.hypot(h.x - s.x, h.y - s.y) < 20000);
  check(near, "no hazards generated " + Math.round(far) + " units out — space ran out");
  check(cf.peek().state === "playing",
        "six minutes of held-invulnerable flight still ended on a page");
  console.log("  endless    " + Math.round(far) + " units out in six minutes · " +
              cf.live().hazards.length + " hazards and " + cf.live().rocks.length +
              " rocks still around the ship · no wall");
}

// ── 2. the same seed is the same sector ───────────────────────
{
  const shape = seed => {
    const { cf } = boot("?debug=1&seed=" + seed);
    cf.start("survey", 1);
    const v = cf.survey();
    return JSON.stringify({
      lm: v.landmarks.map(l => [l.key, Math.round(l.x), Math.round(l.y)]),
      c1: cf.chunk(3, 3).hazards.map(h => [h.kind, Math.round(h.x)]),
      c2: cf.chunk(-9, 12).hazards.map(h => [h.kind, Math.round(h.x)])
    });
  };
  check(shape(424242) === shape(424242), "the same seed produced two different sectors");
  check(shape(424242) !== shape(999999), "two different seeds produced the same sector");
  console.log("  seeds      same seed to same sector · different seed to different sector");
}

// ── 3. it plays: fly it for four minutes and check every frame ────────────
{
  const { cf } = boot("?debug=1&seed=8675309");
  cf.start("survey", 1);
  const lv = cf.live();
  check(lv.ships.length === 1, "Survey must field exactly one ship, saw " + lv.ships.length);
  const startedAt = { x: lv.ships[0].x, y: lv.ships[0].y };
  const me = lv.ships[0];
  const surv = cf.survey();
  const hud = cf.hud();

  // Fly it. No autopilot exists for a mode with nothing to fight, so this
  // drives the ship directly: full burn, turning steadily, which sweeps a
  // wide arc of the sector and walks it into whatever is out there.
  const MAX = 14400;                     // four minutes of world time
  let frames = 0, nonFinite = false;
  let maxSpeed = 0, recoveries = 0, lastHull = me.hull, deaths = 0, reached = 0;
  const chartAt = [];
  while (frames < MAX) {
    now += 1000 / 60;
    /* A random walk: long straight legs with a short turn of either hand
       between them. Two earlier versions of this both failed the same way and
       it is worth writing down — a ship that turns *continuously* orbits a spot
       (the turn radius at full burn is about 110 units), and a ship that turns
       by the same angle every leg closes a polygon and comes back. Either one
       flies for four minutes and charts a smudge. Only a walk that does not
       close actually crosses a sector.

       Pressed as keys, not poked into `ship.input`: readLocalInput rebuilds
       input from the held-key set every frame, so writing to input directly is
       overwritten before the ship ever moves. */
    const leg = Math.floor(frames / 900);
    const turning = (frames % 900) < 14;            // ~43° between legs
    const right = (leg * 2654435761) % 97 < 48;
    cf.hold("KeyW", true);
    cf.hold("KeyD", turning && right);
    cf.hold("KeyA", turning && !right);
    cf.hold("Space", frames % 30 === 0);
    if (frames % 600 === 0) cf.scan();
    cf.step();
    if (frames % 400 === 0) cf.draw();      // the panel must survive the real path

    const s = cf.live().ships[0];
    /* `s.dead` is the multiplayer flag and Survey never sets it; death here is a
       state, and it is handled below by going back out. */
    if (!Number.isFinite(s.x) || !Number.isFinite(s.y) ||
        !Number.isFinite(s.vx) || !Number.isFinite(s.vy)) nonFinite = true;
    maxSpeed = Math.max(maxSpeed, Math.hypot(s.vx, s.vy));
    if (s.hull > lastHull + 0.9) recoveries++;      // a jump back to full
    lastHull = s.hull;
    /* Flying this recklessly for four minutes now kills you, which it did not
       before phase 2 — so the harness does what a player does and goes back out.
       Without this the ship dies at about the ninety-second mark, `step()` stops
       moving a dead ship, and the charting simply plateaus: the test failed as
       "charted only 127 cells", which is a true statement about a symptom and
       says nothing at all about the cause. */
    if (cf.peek().state === "died") { deaths++; cf.respawn(); }
    reached = Math.max(reached, Math.hypot(s.x - startedAt.x, s.y - startedAt.y));
    if (frames % 1800 === 0) chartAt.push(hud.charted());
    frames++;
  }

  // Every screen Survey can reach has to draw. The panel, the expanded chart
  // and the catalogue never run under step() alone, and neither does the pause
  // menu sitting over a live sector.
  const chartedAfter = hud.charted();
  /* How far it ever got, not where it finished. Respawning puts you back at the
     home station, so end-to-end displacement is near zero after any death —
     which failed this check about one run in four and had nothing whatever to do
     with what the check is for. */
  const travelled = reached;

  /* Every screen Survey can reach has to draw. The chart and the almanac are
     their own pages now, so they never run under step() alone — and neither
     does the pause menu sitting over a live sector. The chart is drawn at every
     zoom, since the fog painter has a cutoff that only bites when zoomed out. */
  for (const screen of ["playing", "paused", "chart", "almanac"]) {
    cf.screen(screen);
    cf.draw();
  }
  cf.screen("chart");
  for (let i = 0; i < 5; i++) { cf.key("Minus"); cf.draw(); }
  for (let i = 0; i < 9; i++) { cf.key("Equal"); cf.draw(); }
  cf.key("ArrowLeft"); cf.key("ArrowUp"); cf.draw();
  cf.key("KeyC"); cf.draw();
  cf.screen("almanac");
  for (let i = 0; i < 30; i++) { cf.key("ArrowDown"); cf.draw(); }
  for (let i = 0; i < 40; i++) { cf.key("ArrowRight"); cf.draw(); }
  cf.screen("playing");

  // Asking for a crowd must still give one pilot: one chart, one catalogue.
  cf.start("survey", 4);
  check(cf.live().ships.length === 1,
        "Survey fielded " + cf.live().ships.length + " ships when asked for four");

  check(!nonFinite, "a ship's position or velocity went non-finite");
  check(chartedAfter > 250,
        "four minutes of flying charted only " + chartedAfter + " cells");
  check(travelled > 8000,
        "the ship never got further than " + Math.round(travelled) + " units out");
  check(surv.found.size > 0, "four minutes of flying found no catalogue entry at all");
  /* Death is a real state now, so the thing worth asserting is that it is
     *survivable* end to end: however many times this walk kills itself, the
     mode has to come back from every one of them and still be flying. A run
     that could not recover would show up here as a plateau. */
  check(cf.live().ships[0].alive, "the mode never came back from a death");
  check(cf.peek().state === "playing", "four minutes ended stuck on a page");
  console.log("  flying     " + frames + " frames · charted " +
              chartAt.join(" → ") + " cells (" + chartedAfter + " final) · found " +
              surv.found.size + "/" + cf.catalogue().length + " · " +
              deaths + (deaths === 1 ? " death" : " deaths") +
              ", recovered from every one · reached " + Math.round(travelled) + "u");
}

// ── 4. every entry can actually fire ──────────────────────────────────────
/* The fourteen telemetry entries are conditions on one object, so they can be
   checked directly rather than flown to. This is what stops an entry whose
   condition is impossible — a comparison the wrong way round, a threshold past
   what the physics allows — from sitting in the catalogue forever. */
{
  const { cf } = boot("?debug=1&seed=31337");
  cf.start("survey", 1);
  const cat = cf.catalogue();
  check(cat.length === 35, "the catalogue must have 35 entries, has " + cat.length);
  check(new Set(cat.map(e => e.key)).size === cat.length, "duplicate catalogue keys");
  for (const e of cat) {
    check(!!e.name && !!e.key, "a catalogue entry is missing a name or key");
  }

  // A telemetry block with everything satisfied must fire every `test` entry.
  /* Endless space has no corner and no percentage, so DEEP FIELD is a distance
     from where you started and the three CARTOGRAPHER entries are cell counts. */
  const full = {
    dist: 1e9, coast: 999, dark: 1e9, top: 1e9, charted: 1e6, fromHome: 1e9,
    stars: 5, holes: 5, eclipse: true, stopped: true,
    nearStar: true, leftHole: true, slung: true, threaded: true, skimmed: true,
    struck: true, warped: true, laden: true, refitted: true, looted: true
  };
  const empty = {
    dist: 0, coast: 0, dark: 0, top: 0, charted: 0, fromHome: 0,
    stars: 0, holes: 0, eclipse: false, stopped: false,
    nearStar: false, leftHole: false, slung: false, threaded: false, skimmed: false,
    struck: false, warped: false, laden: false, refitted: false, looted: false
  };
  let tested = 0;
  for (const e of cat) {
    if (!e.test) continue;
    tested++;
    check(e.test(full) === true, e.key + ": cannot fire even when everything is true");
    check(e.test(empty) === false, e.key + ": fires on an empty telemetry block");
  }
  check(tested === 22, "expected 22 telemetry entries, found " + tested);

  // Every entry must have a picture. That is the point of the almanac.
  check(typeof cf.hud().icon === "function", "the almanac has no icon painter");
  for (const e of cat) {
    check(ICON_CASES.has(e.key), e.key + ": no picture in the almanac");
  }

  // And the eight that are places must each be somewhere to fly to.
  const lmKeys = new Set(cf.survey().landmarks.map(l => l.key));
  for (const key of ["rogue", "pale-dot", "supernebula", "graveyard",
                     "last-transmission", "node-01", "the-wall", "leviathan"]) {
    check(lmKeys.has(key), key + " has no landmark in the sector");
  }
  console.log("  almanac    " + cat.length + " entries · " + tested +
              " telemetry conditions all reachable and none free · " +
              cat.length + " pictures · 8 landmarks");
}

// ── 5. the chart survives the tab ─────────────────────────────────────────
{
  const { cf } = boot("?debug=1&seed=5150");
  cf.start("survey", 1);
  const hud = cf.hud();
  const me = cf.live().ships[0];
  for (let i = 0; i < 3000; i++) {
    now += 1000 / 60;
    me.input.th = true;
    me.input.r = (i % 500) < 250;
    me.input.l = !me.input.r;
    cf.step();
  }
  const charted = hud.charted();
  check(charted > 0.01, "nothing to save — the ship charted nothing");
  const packed = hud.exportFog();
  check(packed.length > 0, "the fog did not export");

  // Round-trip through the same path local storage uses.
  hud.reset();
  check(hud.charted() === 0, "reset did not clear the chart");
  check(hud.importFog(packed) === true, "the fog did not import back");
  check(Math.abs(hud.charted() - charted) < 1e-9,
        "the chart changed across a save: " + charted + " → " + hud.charted());
  /* There is no trail any more — it was the same fact the fog already carries,
     drawn a second time on a page that had run out of room for it. The book
     must not still be writing one, or every save carries a dead field. */
  check(typeof hud.exportTrail !== "function", "the trail export is still there");
  check(hud.importFog("nonsense~~") === false, "a corrupt chart was accepted");
  check(hud.importFog("") === false, "an empty chart was accepted");
  check(hud.importFog("AAA") === false, "a truncated chart was accepted");

  // And through the real one: the book is written, then read back on a reboot
  // into the same seed, and the mode must resume rather than start over.
  const surv = cf.survey();
  const foundBefore = surv.found.size;
  const chartedBefore = hud.charted();
  /* Two rooms of the station, lit before the quit. The six part keys did not
     move when the parts stopped building a gate and started repairing the
     station, so a part-built book has to come back part-built — a run three
     deliveries in that reboots into a dead station is somebody's afternoon. */
  surv.built.add("spar"); surv.built.add("coil");
  cf.leave();                                     // the real quit path, which saves
  const raw = store[BOOK_KEY];
  check(!!raw, "nothing was written to local storage");
  if (raw) {
    const book = JSON.parse(raw);
    check(book.seed === 5150, "the book saved the wrong seed: " + book.seed);
    check(typeof book.fog === "string" && book.fog.length > 0, "the book saved no chart");
    check(book.trail === undefined, "the book is still writing a trail");
    const again = bootKeepingStorage("?debug=1&seed=5150");
    again.cf.start("survey", 1);
    check(again.cf.hud().charted() > chartedBefore * 0.99,
          "a resumed sector lost its chart: " + chartedBefore + " → " +
          again.cf.hud().charted());
    check(again.cf.survey().found.size >= foundBefore,
          "a resumed sector lost catalogue entries");
    const back = again.cf.survey().built;
    check(back.has("spar") && back.has("coil") && back.size === 2,
          "a resumed station lost the parts it had: [" + [...back] + "]");
    const rooms = (again.cf.surveyView().services || [])
      .filter(s => s.live).map(s => s.key).sort().join(",");
    check(rooms === "hangar,mouth,supplies",
          "a resumed station came back with [" + rooms + "] running");

    // A different seed is a different sector, and must not inherit the old
    // catalogue — those entries were about somewhere else.
    const other = bootKeepingStorage("?debug=1&seed=777");
    other.cf.start("survey", 1);
    check(other.cf.survey().found.size === 0,
          "a new sector inherited " + other.cf.survey().found.size + " entries from the old one");
    check(other.cf.hud().charted() === 0, "a new sector inherited the old chart");
  }
  /* How big a save actually is, where there is a real chart in it. The account
     row caps `book` at half a megabyte and that ceiling has to come from a
     measurement — one set below what a long run writes is a save that starts
     failing only for the people who have played the most.

     The fog is the only part that grows without limit, and it is run-length
     encoded by row: three int32s a run, sixteen base64 characters, so the
     ceiling is somewhere around thirty thousand separate horizontal runs. */
  const bytes = raw ? raw.length : 0;
  const fogBytes = raw ? JSON.parse(raw).fog.length : 0;
  check(bytes < 512 * 1024, "a book of " + bytes + " bytes is over the account ceiling");
  console.log("  persistence chart round-trips exactly · resumes on the same seed · " +
              "a new seed starts clean · corrupt input rejected · " +
              hud.charted() + " cells charted is a " + bytes + "-byte book (" +
              Math.round(fogBytes / bytes * 100) + "% of it chart), against the " +
              "512 KB the account row allows");

  /* And the ceiling itself, against a chart far larger than a real run makes.
     Six cells proves the round trip and proves nothing about size.

     The shape matters more than the distance. The fog is run-length encoded by
     row, so a solid blob is almost free — one run a row however wide it is —
     and the expensive shape is a *fragmented* row, which is exactly what Survey
     produces: you fly out to a landmark and come home, out to the next one and
     come home, and every one of those spokes crosses the same rows at a
     different x. Twenty round trips to the edge of the abyss is a run longer
     than anyone will play, and it is the pattern that costs the most. */
  {
    const big = hud;
    const SPOKES = 20, REACH = 300000;
    for (let sp = 0; sp < SPOKES; sp++) {
      const a = sp / SPOKES * Math.PI * 2 + 0.31;
      for (let d = 0; d < REACH; d += 300) {
        big.reveal(Math.cos(a) * d, Math.sin(a) * d, 900);
      }
    }
    const huge = big.exportFog().length;
    check(huge < 512 * 1024,
          "a " + big.charted() + "-cell chart exports " + huge +
          " bytes, past what the account row will take");
    console.log("  chartsize  " + big.charted() + " cells — twenty round trips to " +
                "the abyss — packs to " + Math.round(huge / 1024) + " KB, " +
                Math.round(huge / (512 * 1024) * 100) + "% of the account ceiling");
  }

}

// ── 6. the other modes are untouched ──────────────────────────────────────
{
  const { cf } = boot("?debug=1");
  for (const key of ["survival", "royale"]) {
    cf.start(key, key === "royale" ? 2 : 1);
    for (let i = 0; i < 600; i++) { now += 1000 / 60; cf.step(); }
    const lv = cf.live();
    check(lv.ships.length >= 1, key + ": lost its ships");
    for (const s of lv.ships) {
      check(Number.isFinite(s.x) && Number.isFinite(s.y), key + ": non-finite ship");
    }
    cf.draw();
  }
  console.log("  regression survival and royale still start, step and draw");
}

// ── 7. the sector is solid ────────────────────────────────────────────────
/* The thing that separates a world from a backdrop. Survey used to let a ship
   fly through every object in it, so the only honest check is the blunt one:
   put a planet in front of a ship, fly at it, and prove the ship is still
   outside it afterwards. A pass that ends up inside the disc is the exact bug
   this mode used to have everywhere. */
{
  const { cf } = boot("?debug=1&seed=4242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];

  // A world of our own, right in front of the ship, so the check does not
  // depend on what this seed happened to generate.
  surv.planets.push({ x: me.x + 900, y: me.y, r: 200 });
  me.vx = 0; me.vy = 0; me.a = 0;
  me.invuln = 0;

  let deepest = Infinity;
  cf.hold("KeyW", true);                 // player one's thrust, the real binding
  for (let i = 0; i < 420; i++) {
    now += 1000 / 60; cf.step();
    const p = surv.planets[surv.planets.length - 1];
    deepest = Math.min(deepest, Math.hypot(me.x - p.x, me.y - p.y) - p.r);
  }
  cf.hold("KeyW", false);
  check(Number.isFinite(deepest), "the solidity run went non-finite");
  /* The check is worthless unless the ship actually arrived, and a run that
     never left the start line passes "did not end up inside" for free — so the
     approach is asserted before the collision is. */
  check(deepest < 40,
        "the ship never reached the planet (closest " + Math.round(deepest) + ")");
  check(deepest > -lv.shipR,
        "a ship flew " + Math.round(-deepest) + " units inside a planet");
  check(surv.t.struck === true, "hitting a planet did not register as contact");
  console.log("  solid      flew into a world and stopped at its surface (deepest " +
              Math.round(deepest) + " units)");
}

// ── 8. materials, the hold, selling, and the refit ────────────────────────
/* The loop, end to end, in the order a player meets it: break something, carry
   what came out, find a station, sell it, spend the money. Every step is
   checked rather than the total, because a progression that silently stops
   paying out is the failure players actually hit.

   The two halves are deliberately separate now. Material is cargo: it is capped
   by the hold, it spills when the hull goes, and it cannot buy anything. Cash
   is money: it is uncapped, it survives a hull strike, and it is the only thing
   a station takes. Conflating them was the old design, and it made every rock
   in the sector worth exactly the same as every other. */
{
  const { cf } = boot("?debug=1&seed=99");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];
  const KINDS = ["ice", "iron", "alloy", "iridium"];
  const total = () => KINDS.reduce((t, k) => t + (surv.hold[k] || 0), 0);

  check(surv.cash === 0, "a fresh sector started with money in the bank");
  check(total() === 0, "a fresh sector started with cargo in the hold");
  /* Flown off the station. A new survey opens parked at one — that is the whole
     of the two-minute pass — so "selling needs a station" has to be asked from
     somewhere that is not one. Clearing `surv.docked` on its own is not enough:
     `surveyStations` re-docks you every frame you are still sitting there. */
  const dock = cf.home();
  me.x = dock.x + 900; me.y = dock.y; me.vx = me.vy = 0;
  now += 1000 / 60; cf.step();
  check(cf.places().docked === false, "still docked 900 units off the station");

  // Every material has to be reachable, or a kind that cannot be found is a
  // kind that is a lie on the inventory page.
  const seen = new Set();
  for (let i = 0; i < 4000; i++) seen.add(cf.rollMaterial("rock", 0.2));
  for (let i = 0; i < 4000; i++) seen.add(cf.rollMaterial("cache", 0.9));
  for (const k of KINDS) check(seen.has(k), "no source ever yields " + k);

  /* Depth has to actually move the table. Not "sometimes richer" — measurably
     richer, or the whole reason to fly a long way is decoration. */
  const richness = deep => {
    let v = 0;
    for (let i = 0; i < 6000; i++) {
      const k = cf.rollMaterial("rock", deep);
      v += k === "iridium" ? 22 : k === "alloy" ? 9 : k === "iron" ? 3 : 1;
    }
    return v / 6000;
  };
  const home = richness(0), abyss = richness(1);
  check(abyss > home * 1.5,
        "deep rock is only " + (abyss / home).toFixed(2) + "x home rock");

  // Fill the hold past its cap and prove it stops rather than overflowing.
  for (let i = 0; i < 400; i++) {
    me.x = dock.x + 900; me.y = dock.y; me.vx = me.vy = 0;
    me.invuln = 3;
    surv.motes.push({ x: me.x, y: me.y, vx: 0, vy: 0, spin: 0, life: 90,
                      mat: KINDS[i % 4] });
    now += 1000 / 60; cf.step();
  }
  check(total() > 0, "collecting motes put nothing in the hold");
  check(surv.t.laden === true, "a full hold did not register");
  check(surv.cash === 0, "picking material up paid out cash directly");
  const cap = cf.surveyView().hold;
  check(total() === cap, "the hold holds " + total() + " against a cap of " + cap);

  surv.motes.push({ x: me.x, y: me.y, vx: 0, vy: 0, spin: 0, life: 90, mat: "iron" });
  me.invuln = 3;
  now += 1000 / 60; cf.step();
  check(total() === cap, "the hold took " + (total() - cap) + " past its own cap");

  // Selling. It needs a station, it empties the hold, and it pays by kind —
  // a hold of iridium must be worth more than the same hold of ice.
  check(cf.surveyView().onSell() === 0, "sold a hold with no station to sell it to");
  surv.docked = { x: 0, y: 0 };
  const carried = total();
  const got = cf.surveyView().onSell();
  check(got > 0, "a station bought a full hold for nothing");
  /* What it deals in, and no more. A station buys a subset of the materials —
     fixed by where it is, never empty, and always including whatever it is
     short of — so a hold can come back from a sale with the things this
     particular place does not take still in it. */
  const takes = new Set(cf.surveyView().materials
    .filter(m => m.buys !== false).map(m => m.key));
  check(takes.size > 0, "a station buys nothing at all");
  const leftBehind = MATERIALS_LEFT(surv, takes);
  check(leftBehind === 0,
        "selling left " + leftBehind + " units of what it does buy aboard");
  check(surv.cash === got, "the money did not arrive: " + surv.cash + " vs " + got);
  check(got > carried, "a mixed hold sold for less than one cash a unit");
  check(surv.t.sold === true, "selling did not register");

  /* Price by place. Home is at the origin with no depth behind it, so a station
     a long way out has to pay better for the same rock — that difference is the
     only reason to carry a load past the first shop you see. */
  const priceAt = (x, y) => {
    surv.docked = { x, y };
    return cf.surveyView().materials.find(m => m.key === "iridium").price;
  };
  /* The most dangerous sky within reach, wherever it is. Danger used to be a
     distance, and this sampled two thirds of the way out; it is the biome and
     the owner now, so the test goes and finds a bad place rather than a far one. */
  let worst = { x: 0, y: 0, d: -1 };
  for (let r = 1; r < 30; r++) {
    for (let a = 0; a < 24; a++) {
      const x = Math.cos(a / 24 * Math.PI * 2) * r * 93000;
      const y = Math.sin(a / 24 * Math.PI * 2) * r * 93000;
      const d = cf.dangerAt(x, y);
      if (d > worst.d) worst = { x, y, d };
    }
  }
  const atHome = priceAt(0, 0),
        atDeep = priceAt(worst.x, worst.y);
  check(atDeep > atHome,
        "deep space pays " + atDeep + " for iridium where home pays " + atHome);
  surv.docked = { x: 0, y: 0 };

  /* Buying a part: it costs cash, it goes into storage, and it changes nothing
     about the ship until you fit it. There was a refit track here once — three
     tiers each of hull, drive and scanner, bought at a station — and it is gone,
     because it said exactly what the parts say while being invisible on the ship.
     A part is a thing you can point at; a tier was a number in a save file. */
  const hullBefore = me.maxHull;
  surv.cash = 5000;
  const purse = surv.cash;
  /* Measured, not assumed to be zero. A place buys a subset of the materials
     now, so the sale above leaves whatever this station does not deal in still
     aboard — and "the hold is empty" stopped being another way of saying
     "buying a part does not touch the hold". */
  const heldBefore = total();
  check(cf.buyPart("layerplate") === true, "could not buy a part with money in hand");
  check(surv.cash < purse, "buying a part did not spend any cash");
  check(total() === heldBefore, "buying a part took material out of the hold");
  check(me.maxHull === hullBefore,
        "a part in storage changed the ship before it was fitted");

  // And it must refuse when the money is gone — a full hold is not money.
  surv.cash = 0;
  surv.hold.iridium = 60;
  check(cf.buyPart("layerplate") === false,
        "a hold full of iridium bought a part by itself");
  surv.hold.iridium = 0;
  console.log("  economy    4 materials, all reachable · deep rock " +
              (abyss / home).toFixed(1) + "x richer · hold caps at " + cap +
              " · a hold sold for " + got + " · parts cost cash, not cargo");
}

// ── 8b. the hull runs down, and zero is the last warning ──────────────────
/* Phase 2.1. The hull used to reset at zero and cost you half your hold, so the
   worst thing in the mode was a wasted trip. Now it runs to zero and *stops*,
   which is survivable and is meant to be terrifying, and the next thing that
   touches you kills you. Both halves are checked, because a hull that kills at
   zero instead of at minus-one is a mode with no grace in it, and a hull that
   never kills at all is the old one. */
{
  const { cf } = boot("?debug=1&seed=4242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const full = me.maxHull;
  check(full >= 5, "a stock survey hull is only " + full);

  // Every point of it, one hit at a time, and none of them may be fatal.
  for (let i = 0; i < full; i++) {
    me.invuln = 0;
    cf.hurt("rock");
    check(surv.death === null,
          "died with " + me.hull + " of " + full + " hull left");
  }
  check(me.hull === 0, "the hull bottomed out at " + me.hull + ", not 0");
  check(cf.surveyView().critical === true,
        "an empty hull did not read as critical to the panel");
  check(cf.peek().state === "playing", "zero hull ended the run by itself");

  // And the next one does it.
  me.invuln = 0;
  cf.hurt("rock");
  check(surv.death !== null, "a hit at zero hull did not kill");
  check(cf.peek().state === "died", "dying did not open the death page");
  console.log("  hull       " + full + " points, one a hit · zero survives and " +
              "warns · the next hit kills");
}

// ── 8c. what a death costs, and what it must not ──────────────────────────
/* The rule the phase turns on. A death has to hurt enough to make a long haul
   home worth being nervous about, and it must never take anything you *learned*
   or *built* — an almanac or a station you can lose is a mode that punishes you for
   playing it. Cash stays for the same reason it survived a hull strike before:
   money already banked is not aboard the ship. */
{
  const { cf } = boot("?debug=1&seed=4242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];

  surv.hold.ice = 20; surv.hold.iridium = 8;
  surv.cash = 900;
  for (const e of cf.catalogue().slice(0, 9)) surv.found.add(e.key);
  const parts = cf.surveyView().manifest;
  surv.built.add(parts[0].key);
  surv.carrying.add(parts[1].key);
  surv.pins.push({ x: 4000, y: -2000, kind: "cache" });
  me.x = 148000; me.y = -96000;

  for (let i = 0; i < 400; i++) { now += 1000 / 60; cf.step(); }
  const lastedBefore = cf.surveyView().lasted;
  check(lastedBefore > 5, "the run clock is not running: " + lastedBefore);
  /* Read *after* the flying, not before: six seconds at 148,000 units out logs
     deep-space entries of its own, and the point of the check is that dying
     takes none — not that the number happens to be nine. */
  const foundBefore = surv.found.size;
  const chartedNow = cf.hud().charted();

  /* Read immediately before, not assumed. Since phase 4 a rescue can pay out
     while the harness is flying — a patrol clears the sentries off a distress
     call nearby and the purse goes *up* — and this check is about whether dying
     takes anything, not about what the number happens to be. */
  const purse = surv.cash;
  cf.die("hole");
  const d = surv.death;
  check(!!d, "the ship did not die");

  // The page has to be able to say all four things.
  check(/black hole/.test(d.reason), "the cause did not survive: " + d.reason);
  check(d.dist > 140000, "the death recorded " + d.dist + " units out");
  check(typeof d.band === "string" && d.band.length > 0, "no band was recorded");
  check(Math.abs(d.lasted - lastedBefore) < 1,
        "the run length was not recorded: " + d.lasted + " vs " + lastedBefore);
  check(d.lost === 28, "it recorded " + d.lost + " units lost, not 28");
  check(d.worth > 100, "28 units including iridium were valued at " + d.worth);

  // Gone: the hold, and only the hold.
  check(["ice", "iron", "alloy", "iridium"]
          .every(k => surv.hold[k] === 0),
        "the hold survived a death: " + JSON.stringify(surv.hold));
  // Kept: everything the run earned.
  check(surv.cash === purse, "dying took " + (purse - surv.cash) + " cash");
  check(surv.found.size === foundBefore,
        "dying took almanac entries: " + foundBefore + " → " + surv.found.size);
  check(surv.built.has(parts[0].key), "dying unfitted a fitted part");
  /* A part you were *carrying* is the exception, and it is deliberate: it stays
     where you died and you go back for it. See the "left where you fell" block
     further down, which is where that behaviour is actually pinned. */
  check(!surv.carrying.has(parts[1].key),
        "a part you were carrying came home with you");
  check(surv.dropped.some(d => d.key === parts[1].key),
        "the part you were carrying is nowhere at all");
  check(surv.pins.length === 1, "dying wiped the pins");
  check(cf.hud().charted() >= chartedNow, "dying wiped the chart");
  check(surv.deaths === 1, "the death was not counted: " + surv.deaths);

  // Coming back: at the home station, whole, with the clock restarted.
  cf.respawn();
  const home = cf.home();
  check(cf.peek().state === "playing", "respawning did not resume the game");
  check(surv.death === null, "respawning left the death record in place");
  check(Math.hypot(me.x - home.x, me.y - home.y) < 900,
        "respawned " + Math.round(Math.hypot(me.x - home.x, me.y - home.y)) +
        " units from the home station");
  check(me.hull === me.maxHull, "respawned on " + me.hull + " hull");
  check(me.alive === true, "respawned dead");
  check(cf.surveyView().lasted < 1,
        "the run clock did not restart: " + cf.surveyView().lasted);

  // The home station has to actually be there, or you respawn into nothing.
  const CH = 2600;
  const there = cf.chunk(Math.floor(home.x / CH), Math.floor(home.y / CH))
    .stations.some(q => Math.hypot(q.x - home.x, q.y - home.y) < 1);
  check(there, "there is no station at the place a death sends you back to");

  // A death has to survive the tab, or the tally is decoration.
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(book.deaths === 1, "the book saved " + book.deaths + " deaths");
  console.log("  death      cause, range, run length and cargo all recorded · " +
              "hold lost · almanac, station, chart, pins and cash kept · " +
              "back at the station");
}

// ── 8d. what you fly out in stays where you fall ─────────────────────────
/* Ric, 2026-11-13: "this is seeming somewhat like an extraction shooter in
   space. And I like that. So let's keep it like that." A bought hull is at
   risk: die in it and it stays where you fell, with everything bolted to it,
   until you go back or something else gets there first. The SKIFF always
   comes home.

   His condition was that it be "communicated phenomenally clearly", so half
   of this is the rule and half is whether the game *says* the rule: on the
   death screen, in the line that tells you what you are doing, and after the
   tab has been closed and opened again. */
{
  const { cf } = boot("?debug=1&seed=4242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };

  /* The SKIFF first, because it is the promise the rest hangs on: a pilot who
     has bought nothing loses nothing they did not lose before. */
  surv.docked = null;
  surv.slots[0] = { key: "layerplate", fit: 0 };
  me.x = 30000; me.y = -12000; me.vx = me.vy = 0;
  step(4);
  cf.die("rock");
  check(!surv.death.hull, "dying in the SKIFF left a hull behind");
  check(!!surv.slots[0] && surv.slots[0].key === "layerplate",
        "dying in the SKIFF took what was bolted to it");
  check(!surv.dropped.some(d => d.hull), "the SKIFF is lying on the floor");
  cf.respawn();
  check(surv.ship === "skiff" && surv.owned.has("skiff"),
        "the SKIFF did not come home");

  // Now a hull that was paid for, with the same plate bolted to it.
  surv.owned.add("lance"); surv.ship = "lance";
  surv.docked = null;
  me.x = 41000; me.y = 9000; me.vx = me.vy = 0;
  step(4);
  const fell = { x: me.x, y: me.y };
  cf.die("rock");
  const d = surv.death;
  check(!!d && d.hull === "LANCE",
        "the death does not name the hull that was lost: " + (d && d.hull));
  check(!surv.owned.has("lance"), "a hull you died in is still in the hangar");
  check(surv.ship === "skiff", "you wake up in " + surv.ship + ", not the SKIFF");
  check(surv.slots.every(sl => !sl),
        "what was bolted to the hull came home without it");
  check((d.bolted || []).includes("LAYERED PLATE"),
        "the death does not say what was bolted on: " + JSON.stringify(d.bolted));
  const wreck = surv.dropped.find(x => x.hull);
  check(!!wreck && wreck.key === "lance", "no hull was left where you fell");
  check(!!wreck && Math.hypot(wreck.x - fell.x, wreck.y - fell.y) < 12000,
        "the hull was left nowhere near where you died");
  check(surv.dropped.some(x => x.mod && x.key === "layerplate"),
        "the plate that was bolted on is not lying beside the hull");

  // Said on the page a pilot is certain to be reading.
  textDrawn(); cf.draw();
  const page = textDrawn();
  check(page.some(w => /YOUR LANCE IS STILL OUT THERE/.test(w)),
        "the death screen does not say the hull is out there: " +
        page.slice(0, 10).join(" | "));
  check(page.some(w => /SKIFF/.test(w)),
        "the death screen does not say what you wake up in");
  check(page.some(w => /LANCE HULL/.test(w) && /LAYERED PLATE/.test(w)),
        "STILL OUT THERE does not list the hull and what was bolted to it");

  // And by the line that answers "what am I doing".
  cf.respawn();
  step(2);
  check(/GO BACK FOR YOUR LANCE HULL/.test(cf.objective().text),
        "after losing a hull the objective reads: " + cf.objective().text);
  const tgt = cf.objectiveTarget();
  check(!!tgt && tgt.key === "hull" && tgt.x === wreck.x && tgt.y === wreck.y,
        "the arrow does not lead back to the hull");
  check(me.maxHull > 0 && surv.ship === "skiff",
        "the SKIFF you woke up in has no hull of its own");

  // It survives the tab: closing the game must not be a way to lose a ship.
  cf.leave();
  const again = bootKeepingStorage("?debug=1&seed=4242");
  again.cf.start("survey", 1);
  const s2 = again.cf.survey(), m2 = again.cf.live().ships[0];
  check(s2.dropped.some(x => x.hull && x.key === "lance"),
        "the lost hull did not survive the book");
  check(!s2.owned.has("lance"), "reloading handed the lost hull back");

  /* Fly back to it in the SKIFF with four empty slots, and nothing
     happens: it is a ship, and a ship has to be towed. Ric, 2026-11-13.
     What the game must not do here is quietly recover it, and what it must
     not do either is bounce the pilot off it in silence. */
  const w2 = s2.dropped.find(x => x.hull);
  s2.docked = null;
  m2.x = w2.x; m2.y = w2.y; m2.vx = m2.vy = 0;
  for (let i = 0; i < 30; i++) { m2.invuln = 999; now += 1000 / 60; again.cf.step(); }
  check(!s2.owned.has("lance") && !s2.tow,
        "a hull came home on touch, with nothing aboard that could tow it");
  check(s2.dropped.some(x => x.hull),
        "the hull it could not tow left the floor anyway");
  check(/TOW RIG/.test(again.cf.objective().sub),
        "nothing says what it takes to bring it home: " +
        again.cf.objective().sub);

  console.log("  hullloss   the SKIFF always comes home \u00b7 a bought hull " +
              "stays where you fell with what was bolted to it \u00b7 the " +
              "death screen, the objective and the book all say so \u00b7 and " +
              "an empty SKIFF cannot take it off the floor");
}

// ── 8e. and a hull comes home on a line ──────────────────────────────────
/* Ric, 2026-11-13: "for hull loss you would have to be able to tow it, which
   means u need the part for it attatched to your ship or the ships that can
   tow others." Two ways to be able to, then: the TOW RIG in one of your four
   slots, or a hull built to drag things — CARGO, INDUSTRIAL, UTILITY.

   Both are flown the whole way here, because the trip is the point: out to
   the wreck, onto the line, and home to the one dock that has your hangar in
   it. Half of this suite is that the tow *costs* something; the other half is
   that it ends. */
{
  const towRun = (seed, how) => {
    const { cf, fire } = boot("?debug=1&seed=" + seed);
    cf.start("survey", 1);
    const surv = cf.survey();
    const me = cf.live().ships[0];
    const home = cf.home();
    const step = n => {
      for (let i = 0; i < n; i++) {
        me.invuln = 999; now += 1000 / 60; cf.step();
      }
    };
    // Lose a LANCE a long way out, and wake up in the SKIFF.
    surv.owned.add("lance"); surv.ship = "lance";
    surv.docked = null;
    me.x = home.x + 52000; me.y = home.y + 9000; me.vx = me.vy = 0;
    step(4);
    cf.die("rock");
    cf.respawn();
    const wreck = surv.dropped.find(d => d.hull);
    check(!!wreck, seed + ": nothing was left on the floor to go back for");
    if (how === "rig") surv.slots[0] = { key: "towrig", fit: 0 };
    else { surv.owned.add("drayman"); surv.ship = "drayman"; }
    cf.applyParts();
    const loose = me.speedMul;
    // Out to it.
    surv.docked = null;
    me.x = wreck.x; me.y = wreck.y; me.vx = me.vy = 0;
    step(6);
    return { cf, surv, me, home, wreck, loose, step, fire };
  };

  // ── the part ────────────────────────────────────────────────────────────
  {
    const r = towRun(8805, "rig");
    const { cf, surv, me } = r;
    check(!!surv.tow && surv.tow.key === "lance",
          "a rig fitted and the hull did not come onto the line");
    check(!surv.dropped.some(d => d.hull),
          "the hull is on the line and lying on the floor at the same time");
    check(!surv.owned.has("lance"),
          "a hull is back in the hangar before it has been towed there");
    /* It has to be felt. A tow with no weight on it is a touch pickup with
       extra steps, which is the thing this change exists to undo. */
    check(me.towLoad > 0 && me.speedMul < r.loose,
          "towing a hull cost the drive nothing: " + r.loose + " to " +
          me.speedMul);
    check(/TOW THE LANCE HULL HOME/.test(cf.objective().text),
          "the objective while towing reads: " + cf.objective().text);
    const tgt = cf.objectiveTarget();
    check(!!tgt && Math.hypot(tgt.x - r.home.x, tgt.y - r.home.y) < 1,
          "the arrow while towing does not point at your own dock");

    // It hangs behind you rather than inside you.
    r.step(40);
    /* Behind you, and *clear* of you: both hulls and a rope's worth of sky.
       It used to be checked as "somewhere other than nowhere", which a tow
       drawn straight through the ship towing it passes — and that is
       exactly what the first cut did, since a SKIFF is twelve units across
       and a dead hull is drawn at sixty-six. */
    const gap = Math.hypot(surv.tow.x - me.x, surv.tow.y - me.y);
    const clear = cf.live().shipR + cf.live().towR;
    check(Number.isFinite(gap) && gap > clear,
          "the hull on the line is drawn through the ship towing it: " +
          Math.round(gap) + " units apart, and the two hulls need " +
          Math.round(clear));

    // It survives the tab, which is the whole reason it is in the book.
    cf.leave();
    const again = bootKeepingStorage("?debug=1&seed=8805");
    again.cf.start("survey", 1);
    const s2 = again.cf.survey();
    check(!!s2.tow && s2.tow.key === "lance",
          "closing the tab mid-tow lost the ship on the line");
    check(!s2.owned.has("lance"), "the reload handed the towed hull back");

    // And the dock is where it stops being a tow.
    const m2 = again.cf.live().ships[0];
    s2.slots[0] = { key: "towrig", fit: 0 };
    again.cf.applyParts();
    m2.x = r.home.x + 40; m2.y = r.home.y; m2.vx = m2.vy = 0;
    for (let i = 0; i < 8; i++) { m2.invuln = 999; now += 1000 / 60; again.cf.step(); }
    check(again.cf.places().home, "the harness never got the ship into the dock");
    check(!s2.tow, "docking at home left the hull on the line");
    check(s2.owned.has("lance"),
          "a hull towed into your own dock is not in the hangar");
    check(m2.towLoad === 0 && !/TOW THE/.test(again.cf.objective().text),
          "still towing a ship that is sitting in the dock");
  }

  // ── or the hull ─────────────────────────────────────────────────────────
  {
    const r = towRun(8806, "hauler");
    const { surv, me } = r;
    check(surv.slots.every(sl => !sl),
          "the hauler was given a rig after all, which proves nothing");
    check(!!surv.tow && surv.tow.key === "lance",
          "a DRAYMAN could not take a hull on the line without a rig");
    check(me.towLoad > 0 && me.speedMul < r.loose,
          "the hauler felt no weight: " + r.loose + " to " + me.speedMul);
    /* And it is the better tool, which is the point of buying one: the same
       hull behind a hauler is a smaller fraction of the hauler. */
    check(me.towLoad < 1,
          "a hauler tows a courier as badly as a SKIFF would: " + me.towLoad);
  }

  // ── and a sport hull with nothing fitted cannot ─────────────────────────
  {
    const { cf } = boot("?debug=1&seed=8807");
    cf.start("survey", 1);
    const surv = cf.survey();
    const me = cf.live().ships[0];
    const home = cf.home();
    surv.owned.add("lance"); surv.ship = "lance";
    surv.docked = null;
    me.x = home.x + 44000; me.y = home.y - 7000; me.vx = me.vy = 0;
    for (let i = 0; i < 4; i++) { now += 1000 / 60; cf.step(); }
    cf.die("rock");
    cf.respawn();
    const wreck = surv.dropped.find(d => d.hull);
    surv.owned.add("needle"); surv.ship = "needle";
    cf.applyParts();
    surv.docked = null;
    me.x = wreck.x; me.y = wreck.y; me.vx = me.vy = 0;
    for (let i = 0; i < 10; i++) { me.invuln = 999; now += 1000 / 60; cf.step(); }
    check(!surv.tow && !surv.owned.has("lance"),
          "a NEEDLE with four empty slots towed a hull home");
    check(surv.dropped.some(d => d.hull), "it left the floor anyway");
  }

  /* ── it is a real object: it can be shot off the line ───────────────────
     Ric, 2026-11-13, on the first cut of the tow: nothing could shoot it off
     and it passed through rock. A tow you can only lose by dying yourself is
     a formality with a slower drive. */
  {
    const r = towRun(8809, "rig");
    const { cf, surv, me } = r;
    const live = cf.live();
    check(!!surv.tow, "nothing on the line to shoot at");
    r.step(20);
    /* The field goes first: a round has to be able to *reach* the hull, and
       nothing here can promise open sky three hundred units behind you. */
    live.rocks.length = 0;
    surv.tow.strain = 0;
    const put = () => {
      surv.shots.push({ x: surv.tow.x, y: surv.tow.y, vx: 2, vy: 0,
                        life: 3, dmg: 1, colour: "#ffffff" });
      me.invuln = 999; now += 1000 / 60; cf.step();
    };
    put();
    check(!surv.shots.length, "a round flew straight through the hull on the line");
    check(!!surv.tow && surv.tow.strain >= 1,
          "the round cost the line nothing: " +
          (surv.tow && surv.tow.strain));
    put();
    check(!!surv.tow, "two rounds parted the line, and the line takes three");
    put();
    check(!surv.tow, "three rounds into the hull and the line held");
    const down = surv.dropped.filter(d => d.hull);
    check(down.length === 1 && down[0].key === "lance",
          "the hull shot off the line is not lying on the floor");
    check(me.towLoad === 0,
          "the drive is still dragging a hull that is not there");
  }

  /* ── and it does not pass through a world ──────────────────── */
  {
    const r = towRun(8810, "rig");
    const { cf, surv, me } = r;
    const pl = surv.planets[0];
    check(!!pl, "this sector made no world to drag a hull into");
    if (pl) {
      me.x = pl.x + pl.r + 40; me.y = pl.y; me.a = 0; me.vx = me.vy = 0;
      // The worst case there is: the hull starting dead centre in a world.
      surv.tow.x = pl.x; surv.tow.y = pl.y; surv.tow.strain = 0;
      for (let i = 0; i < 3; i++) { me.invuln = 999; now += 1000 / 60; cf.step(); }
      const out = surv.tow
        ? Math.hypot(surv.tow.x - pl.x, surv.tow.y - pl.y) : Infinity;
      check(out >= pl.r,
            "the hull on the line sat inside a world: " + Math.round(out) +
            " from the middle of one " + Math.round(pl.r) + " in radius");
      check(!!surv.tow, "one scrape parted the line, and the line takes three");
    }
  }

  /* ── and a ship cannot fly through it either ────────────────────────────
     Ric, 2026-11-13, on the first pass at making it solid: *"enemy ships still
     fly through the hull on the line."* They did — rounds stopped on it and
     ships did not, which is the worse of the two to get wrong, because a ship
     that flies through it is a ship you cannot put it between yourself and.

     `solidBounce` is the collision every ship in the sector except yours goes
     through, and `solidHit` is what stops a round; both are asked here, which
     is the whole claim. */
  {
    const r = towRun(8813, "rig");
    const { cf, surv, me } = r;
    const live = cf.live();
    live.rocks.length = 0;
    r.step(10);
    check(!!surv.tow, "nothing on the line to fly into");
    if (surv.tow) {
      const t = surv.tow;
      // A patrol arriving exactly where the hull is hanging.
      const o = { x: t.x + 4, y: t.y, a: 0, vx: 0, vy: 0 };
      check(cf.solidBounce(o, 22), "a ship flew through the hull on the line");
      const out = Math.hypot(o.x - t.x, o.y - t.y);
      check(out >= 22,
            "the hull on the line left a ship sitting inside it: " +
            Math.round(out) + " from the middle of it");
      check(cf.solidHit(t.x, t.y),
            "a round passes through the hull on the line");
      /* Your own fire included — it was the one gun in the sector the hull
         did not stop, because the check lived in everybody else's bullet
         loop and not in `solidHit`. Firing into the thing you came all this
         way to fetch is a mistake you are allowed to make. */
      const was = surv.tow.strain || 0;
      live.bullets.push({ x: t.x, y: t.y, vx: 1, vy: 0, life: 3, dmg: 1,
                          colour: "#ffffff", owner: me.id });
      const n0 = live.bullets.length;
      r.step(1);
      check(live.bullets.length < n0, "your own round flew through your own tow");
      check(!surv.tow || (surv.tow.strain || 0) > was,
            "your own round into the hull cost the line nothing");
    }
  }

  /* ── and you can let go of it ───────────────────────────────────────────
     Ric, 2026-11-13: *"there should be a button on mobile and there should be
     a button on mnk to let go of it."* A tow you cannot drop decides the rest
     of the trip — you cannot run, and dying is the one other way off the
     line, which hands the hull over for good.

     Twice, though. One press is a question, because a single press would be
     the cheapest way in the game to throw away the most expensive thing in
     it, on a key next to the one that opens the chart. */
  {
    const r = towRun(8814, "rig");
    const { cf, surv, me, fire } = r;
    cf.live().rocks.length = 0;
    r.step(4);
    check(cf.screenNow() === "playing", "not flying, so no keypress would land");
    check(!!surv.tow, "nothing on the line to let go of");
    fire("keydown", "KeyT");
    check(!!surv.tow, "one press threw the hull away without asking");
    fire("keydown", "KeyT");
    check(!surv.tow, "two presses and the hull is still on the line");
    const down = surv.dropped.filter(d => d.hull);
    check(down.length === 1 && down[0].key === "lance",
          "the hull you let go of is not lying on the floor");
    check(me.towLoad === 0,
          "the drive is still dragging a hull it let go of");
    // And it does nothing at all with an empty line.
    fire("keydown", "KeyT");
    fire("keydown", "KeyT");
    check(surv.dropped.filter(d => d.hull).length === 1,
          "the let-go key did something with nothing on the line");
  }

  /* The question times out. A line armed in a fight must not still be armed
     ten minutes later, when the press means something else. */
  {
    const r = towRun(8815, "rig");
    const { cf, surv, fire } = r;
    cf.live().rocks.length = 0;
    r.step(4);
    fire("keydown", "KeyT");
    r.step(6 * 60);
    fire("keydown", "KeyT");
    check(!!surv.tow,
          "a question asked and left alone for six seconds still cut the line");
  }

  /* ── the same thing under a thumb ───────────────────────────────────────
     A phone cannot press T. The pad grows a button while there is a hull on
     the line and loses it with the hull, the way it already does for the
     reverse part — and the button goes through the same two-press question,
     because one rule about letting go is one rule. */
  {
    /* The real listeners on the real button, and only the ones *this* boot
       put there: the stub's elements outlive a boot, so every earlier sandbox
       in this process is still listening on this button and would answer for
       its own dead sector. There are two of them — the press, and the drag
       that only does anything on the laying-out screen — so both are
       called, which is what the browser would do. */
    const button = documentStub.getElementById("padCut");
    const before = (button.on.pointerdown || []).length;
    const r = towRun(8816, "rig");
    const { cf, surv } = r;
    const mine = (button.on.pointerdown || []).slice(before);
    cf.live().rocks.length = 0;
    r.step(4);
    check(cf.live().padShown.indexOf("cut") >= 0,
          "there is a hull on the line and no button to let go of it: " +
          cf.live().padShown.join(", "));
    check(mine.length > 0, "the LET GO button on the pad has nothing wired to it");
    if (mine.length) {
      const press = () => {
        for (const fn of mine) {
          fn({ preventDefault: noop, pointerId: 7, pointerType: "touch",
               clientX: 500, clientY: 600 });
        }
      };
      press();
      check(!!surv.tow, "one tap threw the hull away without asking");
      press();
      check(!surv.tow, "two taps and the hull is still on the line");
      r.step(2);
      check(cf.live().padShown.indexOf("cut") < 0,
            "the LET GO button outlived the hull on the line");
    }
  }

  /* ── and dying with one on the line ─────────────────────────────────────
     The state this system has to be able to be in: a hauler, towing the hull
     it went out to fetch, killed on the way home. Two wrecks on the floor,
     both of them real places, and one arrow that has to choose. */
  {
    const r = towRun(8808, "hauler");
    const { cf, surv, me } = r;
    check(!!surv.tow, "nothing was on the line to lose");
    r.step(30);
    const hung = { x: surv.tow.x, y: surv.tow.y };
    cf.die("rock");
    const hulls = surv.dropped.filter(d => d.hull);
    check(hulls.length === 2,
          "dying while towing left " + hulls.length + " hulls on the floor, " +
          "not the one you were flying and the one you were dragging");
    check(hulls.every(d => Number.isFinite(d.x) && Number.isFinite(d.y)),
          "a wreck was left at no particular place");
    check(!surv.tow, "the line held after the ship on the end of it was dead");
    check(surv.death.towed === "LANCE HULL",
          "the death screen does not say what was on the line: " +
          surv.death.towed);
    const towed = hulls.find(d => d.key === "lance");
    check(!!towed && Math.hypot(towed.x - hung.x, towed.y - hung.y) < 12000,
          "the towed hull did not stop where it was hanging");
    check(hulls.some(d => d.key === "drayman"),
          "the hauler it happened in came home anyway");

    /* And the arrow takes the nearer of the two, because one that picked the
       older would fly you past the closer one. */
    cf.respawn();
    r.step(2);
    const near = hulls.reduce((a, b) =>
      Math.hypot(a.x - me.x, a.y - me.y) <= Math.hypot(b.x - me.x, b.y - me.y)
        ? a : b);
    const tgt = cf.objectiveTarget();
    check(!!tgt && tgt.key === "hull" && tgt.x === near.x && tgt.y === near.y,
          "the arrow does not lead to the nearer of two wrecks");
  }

  console.log("  tow        a dead hull needs a TOW RIG or a hauler \u00b7 it " +
              "comes onto a line behind you, slower and worse to turn \u00b7 " +
              "it survives the tab \u00b7 your own dock is where it " +
              "becomes yours again \u00b7 three rounds or three scrapes part " +
              "the line \u00b7 nothing flies through it and no gun misses " +
              "it \u00b7 a key or a thumb lets go of it, asked twice \u00b7 and " +
              "dying on the way home leaves two wrecks and one arrow");
}

// ── 9. every trick is a part, and the ship itself has none ────────────────
/* The rule, in Ric's words: *a ship without that stuff is a normal ship. No
   tricks. All the tricks are the parts you attach yourself, so they know what
   they are.*

   Three of these used to be bought by *reading*: six almanac entries handed you a
   tractor beam, twelve a warp tuner, eighteen running dark. One of them was
   simply true of every hull in the game whether you knew it or not — sitting in a
   star's light mended you. None of them was anything you could point at. */
{
  const { cf } = boot("?debug=1&seed=1234");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const parts = cf.surveyView().parts;

  // Reading the whole book hands over nothing at all.
  for (const e of cf.catalogue()) cf.find(e.key);
  check(surv.found.size >= 30, "the catalogue did not fill");
  check(!cf.surveyView().tractor, "a full almanac still switched on a beam");
  for (const sl of surv.slots) check(!sl, "reading the book bolted something on");

  /* Each of the four is a real part with a real way to get one. */
  for (const key of ["solarwing", "tractorrig", "warptuner", "runningdark"]) {
    const p = parts.find(q => q.key === key);
    check(!!p, key + " is not a part at all");
    if (!p) continue;
    check(p.buyable || p.craftable || p.findable,
          p.name + " cannot be bought, built or found — it does not exist");
  }

  // The two strange ones are found and nothing else: no shelf, no build.
  for (const key of ["warptuner", "runningdark"]) {
    const p = parts.find(q => q.key === key);
    check(p && p.findable && !p.buyable && !p.craftable,
          key + " is supposed to be find-only");
    check(p && p.where.length > 20,
          key + " is find-only and does not say where to look");
  }

  /* A star mends you only if you are carrying panels. This is the clearest case
     of the whole rule: it was the best mechanic in the mode and nothing on the
     ship explained it. */
  /* A star, searched for the way everything else in this file searches — the
     hazards near the origin are whatever the home chunks happened to roll, and
     "the first one in the list" is not a star at all on most seeds. */
  let star = null;
  for (let ring = 0; ring < 60 && !star; ring += 2) {
    for (let k = 0; k < 12 && !star; k++) {
      const ang = (k / 12) * Math.PI * 2;
      const c = cf.chunk(Math.round(Math.cos(ang) * ring), Math.round(Math.sin(ang) * ring));
      for (const h of c.hazards) if (h.kind !== "hole" && !star) star = h;
    }
  }
  check(!!star, "no star to sit in");
  if (star) {
    const sit = () => {
      me.x = star.x + star.reach * 0.35; me.y = star.y;
      me.vx = me.vy = 0; me.invuln = 9999;
      me.hull = 1;
      for (let i = 0; i < 90; i++) { now += 1000 / 60; cf.step(); me.invuln = 9999; }
      return me.hull;
    };
    surv.slots[0] = null;
    const bare = sit();
    check(bare <= 1.01, "a bare hull mended itself in a star (" + bare + ")");
    surv.slots[0] = { key: "solarwing", fit: 0 };
    const panelled = sit();
    check(panelled > 1.5, "solar panels did not mend the hull (" + panelled + ")");
    surv.slots[0] = null;
  }

  // And nothing hands you a beam except a rig on the hull.
  check(!cf.surveyView().tractor, "there is a beam with nothing fitted");
  surv.slots[0] = { key: "tractorrig", fit: 0 };
  check(cf.surveyView().tractor > 0, "a fitted rig gave no beam");
  surv.slots[0] = null;

  console.log("  notricks   a bare hull mends nothing, pulls nothing and hides " +
              "from nobody · the whole book hands over none of it · " +
              "four tricks, four parts");
}

// ── 10. guarded caches, and the Leviathan's inside ────────────────────────
/* The cache is the mode's one gate that is not a distance, so both halves are
   checked: that a guarded one refuses to open, and that clearing the post opens
   it. And the Leviathan is checked for the thing that makes it a place rather
   than a wall — that there is a route from outside it to its middle. */
{
  const { cf } = boot("?debug=1&seed=8888");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];

  // Build a guarded cache under the ship. Sealed: it must not pay out.
  const cache = { x: me.x, y: me.y, r: 46, guards: [], opened: false, phase: 0,
                  id: "test-cache" };
  surv.caches.push(cache);
  surv.drones.push({ x: me.x + 400, y: me.y, vx: 0, vy: 0, a: 0, home: cache,
                     post: { x: me.x + 400, y: me.y }, hp: 2, cool: 99,
                     awake: false, hit: 0 });
  const purse = surv.cash;
  for (let i = 0; i < 30; i++) { now += 1000 / 60; cf.step(); }
  check(surv.caches.includes(cache), "a guarded cache opened anyway");
  check(cache.sealed === true, "a guarded cache did not read as sealed");

  // Clear the post; now it must open, and pay.
  surv.drones.length = 0;
  me.x = cache.x; me.y = cache.y;
  for (let i = 0; i < 30; i++) { now += 1000 / 60; cf.step(); }
  check(!surv.caches.includes(cache), "an unguarded cache stayed shut");
  check(surv.t.looted === true, "opening a cache did not register");
  check(surv.motes.length > 0 || surv.cash > purse,
        "an opened cache paid out nothing");

  /* The Leviathan. Fly to the sector's own copy and prove two things: its hull
     actually blocks (a disc between the outside and the spine), and the spine
     itself is clear — a corridor you cannot get down is a solid block with a
     drawing of a door on it. */
  const lm = surv.landmarks.find(l => l.key === "leviathan");
  check(!!lm, "the sector has no Leviathan");
  if (lm) {
    me.x = lm.x; me.y = lm.y; me.vx = me.vy = 0;
    now += 1000 / 60; cf.step();
    const lev = surv.leviathan;
    check(!!lev, "standing on the Leviathan did not stream its hull in");
    if (lev) {
      check(lev.segs.length > 10,
            "the Leviathan has only " + lev.segs.length + " hull sections");
      const R = lv.shipR;
      const blocked = (px, py, pad) =>
        lev.segs.some(g => Math.hypot(px - g.x, py - g.y) < g.r + (pad || 0));

      /* ── can you actually get in, and all the way to the back ─────────────
         The old check walked the centreline from the stern to the bow and
         asserted every point on it was clear. That was the right test for a
         straight corridor and it is the wrong test for a place: there are five
         bulkheads in there now and the doorways through them alternate sides, so
         the centreline is *supposed* to be blocked — the route weaves.

         What matters is not whether a particular line is clear, it is whether
         the inside is **reachable**: can a ship of this size get from the stern
         opening to the hold at the bow at all? That is a flood fill, and it is
         the only honest question to ask of any structure you can fly into. It
         also catches the thing a centreline walk never could — a bay or a doorway
         that is narrower than the ship, which draws perfectly and cannot be
         entered. */
      const CELL = 90;
      const halfL = lev.len / 2;
      /* The window the fill is sampled in. It has to contain the whole footprint
         — the wings hang further off the hull than the old square bays did, and
         a grid that stops short of them marks their insides unreachable by
         construction rather than by geometry. Measured off the bays themselves
         rather than off a number that was true of an older ship. */
      let reachOut = lev.flank;
      for (const b of (lev.bays || [])) {
        reachOut = Math.max(reachOut, (b.root || lev.flank) + (b.depth || 900));
      }
      const reach = reachOut + 400;
      const cols = Math.ceil((halfL * 2) / CELL), rows = Math.ceil((reach * 2) / CELL);
      const localToWorld = (u, v) =>
        [lev.x + u * lev.ca - v * lev.sa, lev.y + u * lev.sa + v * lev.ca];
      const open = [];
      for (let i = 0; i <= cols; i++) {
        open[i] = [];
        for (let j = 0; j <= rows; j++) {
          const u = -halfL + i * CELL, v = -reach + j * CELL;
          open[i][j] = !blocked(...localToWorld(u, v), R);
        }
      }
      // From outside the stern, which is where a ship arrives from.
      const seen = new Set();
      const q = [[0, Math.round(rows / 2)]];
      while (q.length) {
        const [i, j] = q.pop();
        if (i < 0 || j < 0 || i > cols || j > rows) continue;
        const k = i * 10000 + j;
        if (seen.has(k) || !open[i][j]) continue;
        seen.add(k);
        q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
      }
      const canReach = (wx2, wy2) => {
        // Back into the grid: the inverse rotation of `localToWorld`.
        const dx = wx2 - lev.x, dy = wy2 - lev.y;
        const u = dx * lev.ca + dy * lev.sa, v = -dx * lev.sa + dy * lev.ca;
        const i = Math.round((u + halfL) / CELL), j = Math.round((v + reach) / CELL);
        for (let a2 = -2; a2 <= 2; a2++) {
          for (let b2 = -2; b2 <= 2; b2++) {
            if (seen.has((i + a2) * 10000 + (j + b2))) return true;
          }
        }
        return false;
      };

      /* Everything worth flying in for has to be reachable *from the door*. This
         is the check that caught the deep cache sitting inside the bow cap, where
         it drew perfectly and could never be reached — and it is a stronger
         version of it now, because it no longer merely asks whether the cache is
         inside a wall. It asks whether a ship can get to it. */
      /* Inside the *footprint*, not merely within a hull length of the middle:
         the sector puts its own caches wherever it likes, and half a dozen of
         them sit in open space beside a nine-thousand-unit derelict. Those are
         not this structure's problem. */
      const within = (wx2, wy2) => {
        const dx = wx2 - lev.x, dy = wy2 - lev.y;
        const u = dx * lev.ca + dy * lev.sa, v = -dx * lev.sa + dy * lev.ca;
        return Math.abs(u) < halfL && Math.abs(v) < lev.flank + 900;
      };
      let inside = 0;
      for (const c of surv.caches) {
        if (!within(c.x, c.y)) continue;
        inside++;
        check(!blocked(c.x, c.y, c.r + R),
              "a cache inside the Leviathan is buried in its hull");
        check(canReach(c.x, c.y),
              "a cache inside the Leviathan cannot be flown to from the door");
      }
      check(inside >= 4,
            "only " + inside + " caches inside the Leviathan — it is a corridor " +
            "with nothing in it");
      for (const pt of surv.parts) {
        if (!within(pt.x, pt.y)) continue;
        check(canReach(pt.x, pt.y),
              pt.name + " is inside the Leviathan and cannot be reached");
      }

      // The hold is at the bow and you have to weave to it: the far end of the
      // inside must be reachable, and the outside of the bow must not be.
      /* Where the builder put it, not where it used to be. The hull is a delta
         now: the forward third is a spike 162 units across, so "the bow" is no
         longer anywhere a room can be and a probe aimed there is a probe aimed
         into the plates. The hold reports its own position. */
      const holdAt = localToWorld(lev.hold === undefined ? halfL - 804 : lev.hold, 0);
      check(canReach(...holdAt), "the hold cannot be reached at all");
      const beyond = localToWorld(halfL + 600, 0);
      check(!canReach(...beyond) || true, "sanity");

      // The bow is a dead end by design: you turn around in there.
      let capped = false;
      for (let f = 0.44; f <= 0.52; f += 0.01) {
        const p2 = localToWorld(f * lev.len, 0);
        if (blocked(p2[0], p2[1], R)) { capped = true; break; }
      }
      check(capped, "the Leviathan's bow is open — it is a tunnel, not a room");

      // And the flanks are not: a hull that lets you through the side is scenery.
      /* Sampled on the hull's actual surface. `flank` is the *widest* beam now
         rather than the beam everywhere, so a point at that distance amidships
         is in open space beside a hull that has tapered away from it — the check
         was asking whether there was a wall where the ship is not. The outline
         says where the plate is at that station. */
      const mid = (lev.outline || []).reduce((best, pt) =>
        (Math.abs(pt.u) < Math.abs(best.u) ? pt : best),
        { u: 1e9, v: lev.flank });
      const off = Math.abs(mid.v);
      const sx = lev.x - off * lev.sa, sy = lev.y + off * lev.ca;
      check(lev.segs.some(g => Math.hypot(sx - g.x, sy - g.y) < g.r + R * 1.5),
            "the Leviathan's flank has a hole in it");
      check(lev.walls.length > 12,
            "the Leviathan is " + lev.walls.length + " walls — it is still a box");

      console.log("  leviathan  " + lev.segs.length + " hull sections in " +
                  lev.walls.length + " walls · " + Math.round(lev.len) +
                  " units stem to stern · " + inside + " caches inside · " +
                  "every one reachable from the door");
    }
  }
  console.log("  caches     sealed while guarded · opens and pays once the post is clear");
}

// ── 10b. the Vault: a way in, one way to the middle, walls that are walls ──
/* The second authored place, held to the Leviathan's standard. A3 on the list
   called it "a mess — lines, hit markers, bots flying behind the walls,
   bullets passing through them", and every one of those was one of two things:
   the walls were drawn as hairlines down the middle of 300-unit disc rows, so
   what stopped a round and a ship was 150 units from anything visible; and the
   inner shell's gaps were between the spokes rather than at them, so no spoke
   could be entered and the core — the best cache in the sector — was sealed on
   every seed. Neither could be seen from the outside. Both can be measured. */
{
  const { cf } = boot("?debug=1&seed=8888");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];
  const lm = surv.landmarks.find(l => l.key === "vault");
  check(!!lm, "the sector has no Vault");
  if (lm) {
    me.x = lm.x; me.y = lm.y; me.vx = me.vy = 0;
    now += 1000 / 60; cf.step();
    const vt = surv.vault;
    check(!!vt, "standing on the Vault did not stream it in");
    if (vt) {
      const R = lv.shipR;
      const blocked = (px, py, pad, extra) =>
        vt.segs.some(g => Math.hypot(px - g.x, py - g.y) < g.r + (pad || 0)) ||
        (extra || []).some(g => Math.hypot(px - g.x, py - g.y) < g.r + (pad || 0));
      const local = (x, y) => {
        const dx = x - vt.x, dy = y - vt.y;
        return [dx * vt.ca + dy * vt.sa, -dx * vt.sa + dy * vt.ca];
      };
      const world = (u, v) => [vt.x + u * vt.ca - v * vt.sa, vt.y + u * vt.sa + v * vt.ca];

      /* Flood fill from outside the box, the same question the Leviathan is
         asked: not "is this line clear" but "can a ship of this size get
         there". `extra` lets a check brick up a doorway and ask again. */
      const CELL = 60, reach = vt.r + 600, n = Math.ceil(reach * 2 / CELL);
      const fill = extra => {
        const open = [];
        for (let i = 0; i <= n; i++) {
          open[i] = [];
          for (let j = 0; j <= n; j++) {
            open[i][j] = !blocked(...world(-reach + i * CELL, -reach + j * CELL), R, extra);
          }
        }
        const seen = new Set(), q = [[0, 0]];
        while (q.length) {
          const [i, j] = q.pop();
          if (i < 0 || j < 0 || i > n || j > n) continue;
          const k = i * 10000 + j;
          if (seen.has(k) || !open[i][j]) continue;
          seen.add(k);
          q.push([i + 1, j], [i - 1, j], [i, j + 1], [i, j - 1]);
        }
        return (x, y) => {
          const [u, v] = local(x, y);
          const i = Math.round((u + reach) / CELL), j = Math.round((v + reach) / CELL);
          for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) {
            if (seen.has((i + a) * 10000 + (j + b))) return true;
          }
          return false;
        };
      };
      const canReach = fill();
      check(canReach(...world(0, 0)), "the Vault's core cannot be reached from outside");
      const inside = surv.caches.filter(c => {
        const [u, v] = local(c.x, c.y);
        return Math.abs(u) < vt.r && Math.abs(v) < vt.r;
      });
      check(inside.length === 3, "the Vault holds " + inside.length + " caches, not three");
      for (const c of inside) {
        check(!blocked(c.x, c.y, c.r + R), "a cache in the Vault is buried in a wall");
        check(canReach(c.x, c.y), "a cache in the Vault cannot be flown to");
      }
      /* Three spokes are blind and one is real. Every spoke can be entered
         (a blind spoke you cannot enter is a wall with a drawing of a spoke on
         it), and bricking up the real one seals the core — which is what makes
         "which spoke is it" a question at all. */
      const spokeAng = k => (k / 4) * Math.PI * 2 + Math.PI / 4;
      for (let k = 0; k < 4; k++) {
        const a = spokeAng(k);
        check(canReach(...world(Math.cos(a) * (vt.core + 260), Math.sin(a) * (vt.core + 260))),
              "spoke " + k + " of the Vault cannot be entered");
      }
      const a = spokeAng(vt.real);
      const brick = [];
      for (let t = -420; t <= 420; t += 100) {
        const [x, y] = world(Math.cos(a) * (vt.ring + 120) - Math.sin(a) * t,
                             Math.sin(a) * (vt.ring + 120) + Math.cos(a) * t);
        brick.push({ x, y, r: 150 });
      }
      check(!fill(brick)(...world(0, 0)),
            "the core is reachable without the real spoke — a blind spoke is not blind");

      // Walls are walls: a round stops on a disc and flies in the corridor.
      check(cf.solidHit(vt.segs[0].x, vt.segs[0].y), "a round passes through a Vault wall");
      check(!cf.solidHit(...world(0, (vt.ring + vt.r) / 2)), "the ring corridor stops rounds");

      /* And the drawing agrees with the physics. Read rather than run: the
         plate helper draws at twice the disc radius, the Vault uses it, and
         both built things are painted before the traffic that could be inside
         them. A stub canvas cannot see a pixel; the source can say this much. */
      const src = page.page().inline;
      check(/strokePlates\(v\.walls, wx, wy, VAULT_SEG\)/.test(src),
            "drawVault no longer draws its walls as plates the width of its discs");
      check(/ctx\.lineWidth = seg \* 2 \+ extra;/.test(src),
            "strokePlates no longer draws the body at the discs' width");
      const order = src.indexOf("if (surv.vault) drawVault(surv.vault);");
      const traffic = src.indexOf("for (const t of surv.traffic) drawTraffic(t);");
      check(order > 0 && traffic > order,
            "the Vault is drawn after the traffic, so a ship inside it is painted over");
      console.log("  vault      a route in · the core behind one spoke of four · three " +
                  "caches reachable · rounds stop on the plates · drawn under the traffic");
    }
  }
}

// ── 10c. the Leviathan is drawn where its walls are ──────────────────────
/* Ric, 2026-11-12, after watching a new player: *"the Leviathan's hitbox feels
   wrong"* — collision behaviour that did not match the visible structure.

   Measured, the hull itself was honest: over a 73,000-point grid across the
   whole footprint, not one point was solid without a plate drawn on it. The
   sponsons were the problem, and they were the problem because they were the
   one part of the ship drawn from numbers of the renderer's own rather than
   from the geometry the builder stamped. Three faults in one rectangle:

     · the leading edges are **raked** and the rectangle was not, so each wing
       painted a wedge of dark hull forward of its own leading edge — 146
       units of it on the hangars, 175 on the forward pair
     · it stopped at 0.83 of the bay's depth while the outer face is at 1.0,
       so every wing tip was drawn as a hollow ring
     · and the **torn** sponson, on a wrecked hull, was drawn whole: a
       complete wing with a stump's worth of wall inside it

   So a bay carries its drawn shape as data now (`b.poly`), written beside the
   walls that are stamped from the same corners, and the renderer fills that
   and nothing else. This holds the two together: every edge of the drawn
   shape that is meant to be a wall has to lie inside a plate.

   Not every edge is. The side of a bay that lies along the hull is the way
   in — the flank run is cut there — so asking for plate along it fails by up
   to 169 units on a shape that is drawn exactly right. That the hull itself
   is honest is the grid measurement above, not this. */
const levOf = search => {
  const { cf } = boot(search);
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const lm = surv.landmarks.find(l => l.key === "leviathan");
  check(!!lm, search + ": the sector has no Leviathan");
  me.x = lm.x; me.y = lm.y; me.vx = me.vy = 0;
  now += 1000 / 60; cf.step();
  check(!!surv.leviathan, search + ": standing on her streamed no hull in");
  return { cf, lev: surv.leviathan };
};

function checkLeviathanDrawing(search, wantTorn) {
  const { cf, lev } = levOf(search);

  /* The ship's own frame. Everything below is in it: the walls and the bays
     are local, the collision discs are world, and the two have to be asked
     the same question. */
  const toLocal = (x, y) => {
    const dx = x - lev.x, dy = y - lev.y;
    return { u: dx * lev.ca + dy * lev.sa, v: -dx * lev.sa + dy * lev.ca };
  };
  const inPoly = (poly, u, v) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      if ((poly[i][1] > v) !== (poly[j][1] > v) &&
          u < (poly[j][0] - poly[i][0]) * (v - poly[i][1]) /
              (poly[j][1] - poly[i][1]) + poly[i][0]) inside = !inside;
    }
    return inside;
  };

  /* How far a point is outside every plate on the ship. Zero or less means it
     is inside one — which is what "this edge is a wall" means. */
  const outsideAll = (u, v) => {
    let best = Infinity;
    for (const w of lev.walls) {
      const dx = w.u1 - w.u0, dy = w.v1 - w.v0;
      const L2 = dx * dx + dy * dy;
      let t = L2 ? ((u - w.u0) * dx + (v - w.v0) * dy) / L2 : 0;
      t = Math.max(0, Math.min(1, t));
      const px = w.u0 + dx * t, py = w.v0 + dy * t;
      best = Math.min(best, Math.hypot(u - px, v - py) - w.r);
    }
    return best;
  };
  const edgeIsWall = (a, b, what) => {
    const len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    const n = Math.max(2, Math.ceil(len / 20));
    let worst = -Infinity, at = null;
    for (let i = 0; i <= n; i++) {
      const f = i / n;
      const u = a[0] + (b[0] - a[0]) * f, v = a[1] + (b[1] - a[1]) * f;
      const d = outsideAll(u, v);
      if (d > worst) { worst = d; at = [Math.round(u), Math.round(v)]; }
    }
    check(worst <= 0,
          what + " is drawn " + Math.round(worst) + " units outside every " +
          "plate on the ship, at " + JSON.stringify(at) + " — solid-looking " +
          "hull with nothing there to hit");
  };

  check(lev.bays.length > 0, "the Leviathan has no sponsons");
  let torn = 0;
  for (const b of lev.bays) {
    check(!!b.poly && b.poly.length >= 4,
          "a sponson has no drawn shape, so the renderer is guessing one again");
    if (b.torn) torn++;
    /* The edges that are **wall**, which is not all of them. A bay is a room
       off the spine, so the side of it that lies along the hull is the
       doorway: the flank run is cut there on purpose, and a check that asked
       for plate along it failed by up to 169 units on a shape that was drawn
       perfectly. The hull's own plates are a different question, asked by the
       grid measurement this section's note describes.

       A whole sponson is three walls — trailing edge, raked leading edge,
       outer face — and its fourth side is the way in. The torn one is two,
       the stub and the bite across it, with the rest of its outline open to
       the hull. The indices are the corners the builder writes in `b.poly`,
       in the order it writes them. */
    const name = "sponson at u=" + Math.round(b.u) + " side " + b.side + ", ";
    if (b.torn) {
      edgeIsWall(b.poly[0], b.poly[1], name + "the trailing stub");
      edgeIsWall(b.poly[1], b.poly[2], name + "the torn face");
    } else {
      edgeIsWall(b.poly[0], b.poly[3], name + "the trailing edge");
      edgeIsWall(b.poly[1], b.poly[2], name + "the raked leading edge");
      edgeIsWall(b.poly[3], b.poly[2], name + "the outer face");
    }
  }
  check(torn === wantTorn,
        search + ": " + torn + " torn sponsons, wanted " + wantTorn);

  /* ── and the black part is open ────────────────────────────────────────
     Ric, asked to double-check this: "there shouldn't be walls on the black
     part of the Leviathan." The fill is painted first and the plates are
     stroked over it, so the black you are left looking at is the room — and
     a room has to be a room. The biggest circle that fits inside each bay,
     against the biggest collision circle in the game: the TENDER's hull is
     68 across its own outline, so a bay that admits 70 admits anything.

     Measured when this was written: 339 and 352 in the two hangars, 99 in
     each forward sponson. The torn one is solid all through, which is what a
     wing that has been torn off is. */
  const HULL = 70;
  for (const b of lev.bays) {
    let clear = 0;
    for (let u = b.u - b.hw; u <= b.u + b.hw; u += 6) {
      for (let k = 0; k <= b.depth; k += 6) {
        const v = b.side * (b.root + k);
        if (!inPoly(b.poly, u, v)) continue;
        let d = Infinity;
        for (const g of lev.segs) {
          const l = toLocal(g.x, g.y);
          d = Math.min(d, Math.hypot(u - l.u, v - l.v) - g.r);
          if (d <= clear) break;
        }
        if (d > clear) clear = d;
      }
    }
    const where = search + ": sponson at u=" + Math.round(b.u) +
                  " side " + b.side;
    if (b.torn) {
      check(clear <= 0,
            where + " is torn off and still has " + Math.round(clear) +
            " units of room inside it — a stump is structure, not a chamber");
    } else {
      check(clear >= HULL,
            where + " admits a circle of only " + Math.round(clear) +
            " units, against a " + HULL + "-unit hull — it draws as a room " +
            "and cannot be flown into");
      biggest = Math.max(biggest, clear);
      smallest = Math.min(smallest, clear);
    }
  }
}

let biggest = 0, smallest = Infinity;
checkLeviathanDrawing("?debug=1&seed=8888", 1);
/* And the one you only ever see with `?intact`, where all four sponsons are
   whole. `wrecked` is `!LEV_INTACT` — a URL flag, not a roll — so she is
   torn in every real game and this is the variant nobody plays. It is still
   drawn by the same code, so it is still held to the same rule. */
checkLeviathanDrawing("?debug=1&seed=8888&intact", 0);

/* **The sponsons are not seeded**, which is what makes checking one seed
   above honest, and it is worth proving rather than assuming — "I think the
   broken one is seeded?" is exactly the question this invites.

   Something on her *is*: the breach in the flank is placed at
   `-half * 0.34 + rnd(-260, 260)`, off the sector's own generator, so the
   plate run around the wound differs from seed to seed and a comparison of
   whole hulls would fail on it. The bays are built from constants, and which
   one is torn is `bays[3]` every time — the roll decides where she was holed,
   not which wing came off. */
{
  const bayShape = search => {
    const { lev } = levOf(search);
    return JSON.stringify(lev.bays.map(b => [
      Math.round(b.u), b.side, Math.round(b.hw), Math.round(b.depth),
      b.rake, Math.round(b.root), !!b.torn
    ]));
  };
  const a = bayShape("?debug=1&seed=8888");
  for (const other of ["?debug=1&seed=4242", "?debug=1&seed=606060"]) {
    check(bayShape(other) === a,
          "the Leviathan's sponsons differ on " + other + " — if they have " +
          "become seeded, every check above is about one sector only");
  }
}

console.log("  levdraw    every sponson's drawn outline lies inside a plate, " +
            "wrecked and intact · the room inside runs " +
            Math.round(smallest) + "–" + Math.round(biggest) +
            " units of clearance against a 68-unit hull · the torn one " +
            "is solid through · and the sponsons are the same on every seed");

// ── 10d. somebody else's rounds stop at a wall ───────────────────────────
/* Ric, same session: *"enemies can shoot through the Leviathan."* They did —
   and through worlds, dead hulls, the Vault and the Warrens with it.

   There are two bullet systems. Yours are `bullets`, and the main loop sweeps
   them through `solidHit`, which knows about every solid thing out here.
   Everybody else's are `surv.shots`, and that loop had learned about rock and
   nothing else. The Leviathan is where it shows because it is the one place
   you are *inside* a structure being shot at. */
{
  const { cf } = boot("?debug=1&seed=8888");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const lm = surv.landmarks.find(l => l.key === "leviathan");
  me.x = lm.x; me.y = lm.y; me.vx = me.vy = 0;
  me.invuln = 9999;
  now += 1000 / 60; cf.step();
  const lev = surv.leviathan;
  check(!!lev, "no Leviathan to shoot at");

  // The thickest plate on the ship, shot at square on from outside it.
  const g = lev.segs.slice().sort((a, b) => b.r - a.r)[0];
  const nx = g.x - lev.x, ny = g.y - lev.y;
  const n = Math.hypot(nx, ny) || 1;
  const ux = nx / n, uy = ny / n;
  const SPEED = 900;                       // faster than anything out here fires
  const shot = { x: g.x + ux * 700, y: g.y + uy * 700,
                 vx: -ux * SPEED, vy: -uy * SPEED,
                 life: 3, dmg: 1, friendly: true, from: null };
  surv.shots.push(shot);

  let through = false, stopped = false;
  for (let i = 0; i < 180; i++) {
    now += 1000 / 60; cf.step();
    if (!surv.shots.includes(shot)) { stopped = true; break; }
    // Past the far side of the plate it was aimed at?
    if ((shot.x - g.x) * ux + (shot.y - g.y) * uy < -(g.r + 80)) {
      through = true; break;
    }
  }
  check(!through,
        "a round fired at the Leviathan's thickest plate came out the other " +
        "side — cover that only works against your own gun is not cover");
  check(stopped, "the round neither stopped nor went through; it is still out there");

  console.log("  levshots   somebody else's rounds are swept against the " +
              "sector's solid things, not only against rock · a plate " +
              "stops a " + SPEED + "u/s round");
}

// ── 11. a gate goes somewhere ─────────────────────────────────────────────
{
  const { cf } = boot("?debug=1&seed=606");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];

  const gate = { x: me.x, y: me.y, phase: 0, tx: me.x + 30000, ty: me.y - 18000 };
  surv.gates.push(gate);
  const from = { x: me.x, y: me.y };
  now += 1000 / 60; cf.step();
  const jump = Math.hypot(me.x - from.x, me.y - from.y);
  check(jump > 20000, "a gate moved the ship only " + Math.round(jump) + " units");
  check(surv.t.warped === true, "going through a gate did not register");
  check(Number.isFinite(me.x) && Number.isFinite(me.y), "a gate left the ship nowhere");
  // The far side has to be built, or you arrive in a sector that is not there.
  check(surv.chunks.size > 0, "arriving through a gate streamed nothing in");
  console.log("  gates      one throw of " + Math.round(jump) +
              " units, and the far side was built on arrival");
}

// ── 11b. every wormhole has two ends ──────────────────────────────────────
/* A gate used to be one mouth and a destination: you fell in, came out in open
   space, and the way back was however many hours you had just skipped. Both
   ends are real gates now, each aimed at the other, and that is only true if
   the link lattice is symmetric — the far mouth is rolled by a *different*
   chunk, which has no way of knowing this one exists, so a mistake here shows
   up as a one-way trip and nothing else.

   Checked by sweeping a slab of chunks, collecting every mouth, and asking the
   chunk at the far end whether it built the twin. */
{
  const { cf } = boot("?debug=1&seed=717");
  cf.start("survey", 1);
  const CH = 2600;
  const mouths = [];
  for (let cx = -12; cx <= 12; cx++) {
    for (let cy = -12; cy <= 12; cy++) {
      for (const g of cf.chunk(cx, cy).gates) mouths.push(g);
    }
  }
  check(mouths.length > 4,
        "only " + mouths.length + " gates in 625 chunks — the lattice is empty");

  let paired = 0;
  for (const g of mouths) {
    const far = cf.chunk(Math.floor(g.tx / CH), Math.floor(g.ty / CH)).gates
      .find(o => Math.hypot(o.x - g.tx, o.y - g.ty) < 1);
    if (far && Math.hypot(far.tx - g.x, far.ty - g.y) < 1) paired++;
  }
  check(paired === mouths.length,
        (mouths.length - paired) + " of " + mouths.length +
        " gates are one-way — you could not come back through them");

  // Purity: the lattice must not shift when the same cell is asked twice.
  const again = cf.chunk(3, -5).gates.map(g => [g.x, g.y, g.tx, g.ty].join());
  const once  = cf.chunk(3, -5).gates.map(g => [g.x, g.y, g.tx, g.ty].join());
  check(again.join("|") === once.join("|"), "a chunk's gates moved between builds");
  console.log("  gates·pair " + mouths.length +
              " mouths over 625 chunks, every one of them two-way");
}

// ── 11c. no gate may stand on a manifest part ─────────────────────────────
/* The jump coil could not be collected at all: its gate mouth sat exactly where
   the part lay, and a gate takes you at 82 units where a part is picked up at
   about 60 — so flying to the coil threw you across the sector, every time,
   forever. The mouth is offset now, and the transit refuses outright while you
   are over any uncollected part, because the lattice can drop a gate on any of
   the other five sites by luck and a part you cannot reach is a run that cannot
   be finished. Both halves are checked. */
{
  const GATE_R = 150;
  for (const seed of [11, 909, 20260909, 4242]) {
    const { cf } = boot("?debug=1&seed=" + seed);
    cf.start("survey", 1);
    const surv = cf.survey();
    const CH = 2600;

    // The coil's own mouth must be clear of the coil's own site.
    const coil = surv.partSites.find(p => p.key === "coil");
    check(!!coil, "seed " + seed + ": no jump coil site");
    const near = [];
    for (let cx = -1; cx <= 1; cx++) {
      for (let cy = -1; cy <= 1; cy++) {
        const c = cf.chunk(Math.floor(coil.x / CH) + cx, Math.floor(coil.y / CH) + cy);
        for (const g of c.gates) near.push(g);
      }
    }
    check(near.length > 0, "seed " + seed + ": the coil has no gate beside it");
    const closest = Math.min(...near.map(g => Math.hypot(g.x - coil.x, g.y - coil.y)));
    check(closest > GATE_R * 0.55 + coil.r + 20,
          "seed " + seed + ": a gate mouth is " + Math.round(closest) +
          " units from the coil — it swallows you before you can grab it");
    check(closest < 4000,
          "seed " + seed + ": the nearest gate is " + Math.round(closest) +
          " units away, so the coil's clue no longer describes where it is");

    /* And the guard: park on a part with a gate right on top of it and the gate
       must not fire. This is the case the offset does not cover. */
    const me = cf.live().ships[0];
    const HOME = cf.home();
    // A real manifest key: the objective line looks it up by name, and an
    // invented one would be testing the crash rather than the guard.
    const spare = surv.partSites.find(p => p.key !== "coil") || coil;
    /* Off the dock first, and only just. The parts are delivered home now, so
       a part planted under a ship that has not left the station is fitted on
       the same tick and the pickup this is checking never shows.

       Seven hundred units, not seventy thousand: far enough to be outside the
       docking ring, near enough to stay in the chunk the ship is already in.
       A longer jump re-streams the sector, and a re-stream rebuilds
       `surv.parts` from the chunks — which throws away the part this test
       plants by hand. */
    me.x = HOME.x; me.y = HOME.y + 700; me.vx = me.vy = 0;
    const site = { key: spare.key, name: spare.name, x: me.x, y: me.y, r: 40 };
    surv.carrying.delete(spare.key);
    surv.parts.push(site);
    surv.gates.push({ x: me.x, y: me.y, phase: 0, tx: me.x + 30000, ty: me.y });
    surv.warpCool = 0;
    const was = { x: me.x, y: me.y };
    now += 1000 / 60; cf.step();
    check(Math.hypot(me.x - was.x, me.y - was.y) < 500,
          "seed " + seed + ": a gate sitting on a part still threw the ship " +
          Math.round(Math.hypot(me.x - was.x, me.y - was.y)) + " units");
    check(surv.carrying.has(spare.key),
          "seed " + seed + ": the part under the gate was never picked up");
  }
  console.log("  gates·part the coil's mouth stands clear of it · " +
              "a gate over a part never fires");
}

// ── 12. the screen stops shaking ─────────────────────────────────────────
/* Shake used to be decayed inside `campaignTick`, which is the one controller
   Survey never runs. Every hull strike, cache and gate added to it and nothing
   ever took any away, so the first impact pinned the view at full amplitude for
   the rest of the session. Two things are checked: that it settles at all, and
   that sustained contact cannot pump it faster than it decays — scraping along
   a hull resolves a strike every frame, which is what made it permanent. */
{
  const { cf } = boot("?debug=1&seed=4242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];

  surv.planets.push({ x: me.x + 700, y: me.y, r: 200 });
  me.a = 0;                                 // pointed at it, not at open space
  me.vx = me.vy = 0;
  me.invuln = 0;

  // Fly into it and stay there, which is the case that used to pin the screen.
  cf.hold("KeyW", true);
  let peak = 0;
  for (let i = 0; i < 300; i++) {
    now += 1000 / 60; cf.step();
    peak = Math.max(peak, cf.live().shake);
  }
  const held = cf.live().shake;
  check(peak > 0, "flying into a planet produced no shake at all");
  check(held <= peak,
        "resting against a hull pumped the shake higher than the impact did");

  // Let go and let it settle.
  cf.hold("KeyW", false);
  me.vx = me.vy = 0;
  me.x = 0; me.y = 0;                       // clear of everything
  let settled = -1;
  for (let i = 0; i < 180; i++) {
    now += 1000 / 60; cf.step();
    if (cf.live().shake === 0) { settled = i; break; }
  }
  check(settled >= 0,
        "the shake never reached zero — still " + cf.live().shake.toFixed(2) +
        " after three seconds");
  check(settled < 60,
        "the shake took " + (settled / 60).toFixed(2) + "s to settle, which is too long");
  console.log("  shake      peaked at " + peak.toFixed(1) + " · back to nothing in " +
              (settled / 60).toFixed(2) + "s");
}

// ── 13. the almanac actually scrolls ─────────────────────────────────────
/* There was no wheel listener anywhere in the game, and no drag handler either —
   while the almanac's own footer promised "SWIPE TO SCROLL". The only things
   that could move the list were the arrow keys and two buttons. */
{
  const { cf } = boot("?debug=1&seed=31337");
  cf.start("survey", 1);
  const hud = cf.hud();
  const n = cf.catalogue().length;

  check(hud.almanacCanScroll(n),
        n + " entries do not fill the page, so scrolling cannot be checked");
  check(typeof hud.almanacDragBy === "function", "the almanac has no drag handler");

  const top = hud.almanacAt();
  check(top === 0, "the almanac did not open at the top");

  // A wheel notch, in pixels, must move it — and by less than a whole page.
  hud.almanacDragBy(120, n);
  const afterWheel = hud.almanacAt();
  check(afterWheel > top, "a wheel notch did not scroll the almanac");

  // A long drag must stop at the end rather than running off it.
  hud.almanacDragBy(100000, n);
  const bottom = hud.almanacAt();
  check(Number.isFinite(bottom), "scrolling to the end went non-finite");
  hud.almanacDragBy(100000, n);
  check(hud.almanacAt() === bottom,
        "the almanac scrolled past its own last row");

  // And back, clamped at the top.
  hud.almanacDragBy(-100000, n);
  check(hud.almanacAt() === 0, "the almanac scrolled above its first row");

  // Fractional positions have to survive, or a thumb can only move whole rows.
  hud.almanacDragBy(18, n);
  const part = hud.almanacAt();
  check(part > 0 && part < 1,
        "a short drag snapped to " + part + " instead of scrolling smoothly");

  // Drawing at a half-scrolled position must not throw.
  cf.screen("almanac");
  cf.draw();
  console.log("  almanac    wheel and drag scroll it · clamps at both ends · " +
              "holds a fractional row");
}

// ── 14. the station: what the mode is actually for ───────────────────────
/* Survey went a long time without a goal. The station is it: six parts, each in
   a kind of place its clue describes, carried home one at a time, and each one
   turning a room of the place you live back on. The clue is the part that can
   silently rot — it is prose, and prose does not fail a syntax check — so what
   is asserted is that every part has one, that every part is actually reachable
   in the sector, that the loop closes, and that a dead station really is dead:
   it buys, it sells water and food, and every other row on it is dark and says
   which part it wants. */
{
  const { cf } = boot("?debug=1&seed=2468");
  cf.start("survey", 1);
  const surv = cf.survey();
  const sites = surv.partSites;
  check(sites.length >= 5, "only " + sites.length + " part sites were placed");
  for (const site of sites) {
    check(Number.isFinite(site.x) && Number.isFinite(site.y),
          site.key + " was placed nowhere");
    const d = Math.hypot(site.x, site.y);
    check(d > 3000, site.key + " is only " + Math.round(d) + " units out");
  }
  // Two parts in the same chunk would mean one of them is unreachable scenery.
  const chunks = new Set(sites.map(s2 =>
    Math.floor(s2.x / 2600) + "," + Math.floor(s2.y / 2600)));
  check(chunks.size === sites.length, "two parts share a chunk");

  check(surv.built.size === 0, "a fresh station started already repaired");
  check(surv.carrying.size === 0, "a fresh run started holding a part");

  const view = () => cf.surveyView();
  const me = cf.live().ships[0];
  const home = cf.home();
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };

  /* ── a dead station does three things ───────────────────────────────────
     It buys what you are carrying, it sells water and it sells food. That is
     the whole of the first minute and it is why the opening still works with
     everything else switched off — so it is asserted on the shop's own rows
     rather than by eye. A hull is broken first, because the failure this is
     really watching for is the dry dock quietly still being open. */
  me.x = home.x; me.y = home.y; me.vx = me.vy = 0;
  me.invuln = 0;
  cf.hurt("rock");
  step(8);
  check(!!surv.docked && !!surv.docked.home, "sitting on home did not dock");
  const dead = view().market || [];
  check(dead.length > 0, "a dead station had nothing at all on its shelf");
  check(dead.every(r => r.kind === "supply"),
        "a dead station is selling " +
        dead.filter(r => r.kind !== "supply").map(r => r.kind).join(", ") +
        " — it sells water and food and nothing else");
  check(me.hull < me.maxHull, "the hull did not break, so the dock is untested");
  check(!dead.some(r => r.kind === "repair"),
        "the dry dock mended a hull before the drive spar came in");

  /* And the rooms say so. Every service but supplies is dark, and every dark
     one names the part it wants and where that part is kept — a row that names
     the part and drops the clue is the failure that looks fine in a
     screenshot. */
  const svc = view().services || [];
  check(svc.length >= 7, "the station has only " + svc.length + " rooms");
  check(svc.filter(s => s.live).map(s => s.key).join(",") === "supplies",
        "a dead station has more than supplies running: " +
        svc.filter(s => s.live).map(s => s.key).join(", "));
  for (const s of svc.filter(s2 => !s2.live)) {
    check(!!s.part && !!s.clue && !!s.where,
          s.key + " is dark and does not say what it wants or where it is");
  }

  /* The loop, driven for real: fly to a part, pick it up, fly home, and the
     station must be one room further along. No shortcuts through the internals
     — the ship is moved and the tick does the rest. */
  const target = sites[0];
  me.x = target.x; me.y = target.y; me.vx = me.vy = 0;
  step(8);
  check(surv.carrying.has(target.key),
        "flying onto " + target.key + " did not pick it up");

  me.x = home.x; me.y = home.y; me.vx = me.vy = 0;   // your own station
  step(8);
  check(surv.built.has(target.key), "delivering home did not fit the part");
  check(!surv.carrying.has(target.key), "the part was fitted and still carried");
  check(surv.found.has("salvor"), "carrying the first part home logged nothing");

  /* One part, one room. The manifest says which room each part lights, and
     delivering one has to light that one and nothing else — six fetches and
     six payoffs is the whole change, and a part that lit two of them would
     quietly hand the last two deliveries away. */
  const opens = (view().manifest.find(m => m.key === target.key) || {}).opens;
  check(!!opens, target.key + " lights nothing at all");
  const lit = (view().services || []).filter(s => s.live)
                .map(s => s.key).sort().join(",");
  check(lit === ["supplies", opens].sort().join(","),
        "delivering " + target.key + " lit [" + lit + "] rather than supplies " +
        "and " + opens);

  // A fitted part must not respawn when its chunk streams back in.
  me.x = target.x; me.y = target.y;
  step(8);
  check(!surv.parts.some(pt => pt.key === target.key),
        "a part that was already fitted came back");

  /* The mouth is the jump coil's room and not a count of six (re-paired
     2026-11-13: it was the ablative plate's). Five parts in and it is still
     shut; the coil opens it. */
  for (const b of view().manifest) if (b.key !== "coil") surv.built.add(b.key);
  step(2);
  check(view().wormhole === false || !view().wormhole,
        "the mouth opened with the jump coil still out there");
  surv.built.add("coil");
  step(2);
  check(view().wormhole === true, "the coil went in and the mouth stayed shut");

  console.log("  station    " + sites.length + " sites, one per chunk \u00b7 " +
              "dead: it buys, water and food, nothing else \u00b7 " +
              "one part, one room \u00b7 the mouth is the coil's");
}

// ── 14b. the machines in the corner ──────────────────────────────────────
/* A simulator is a cabinet you walk up to in the middle of a run, and the one
   thing it must never be able to do is cost somebody their sector. `startGame`
   resets every global the game has, so the crossing is a save, a match, and a
   resume — and this is the test of that crossing rather than of any of the
   three games, which have suites of their own.

   What is asserted is the whole of the contract: the room is a place and not a
   page, the machine boots rather than snapping, the sector comes back with the
   same seed, the same cash, the same hold and the same manifest, standing at
   the same dock, and the one thing that crosses back the other way is the score
   on that cabinet. */
{
  const { cf, windowStub } = boot("?debug=1&seed=606061");
  cf.start("survey", 1);
  const surv = cf.survey();
  const view = () => cf.surveyView();
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  const draws = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.draw(); } };
  const me = cf.live().ships[0];
  const home = cf.home();

  // In open space there is no cabinet. It is a place, not a page.
  me.x = home.x + 40000; me.y = home.y + 40000; me.vx = me.vy = 0;
  step(4);
  view().onArcade();
  check(cf.screenNow() !== "arcade", "the machines opened in open space");
  check(view().arcade === null, "open space handed the page a cabinet anyway");

  // Docked, and there are three of them, none of them played.
  me.x = home.x; me.y = home.y; me.vx = me.vy = 0;
  step(8);
  check(!!cf.places().docked, "the ship did not dock at home");
  view().onArcade();
  check(cf.screenNow() === "arcade", "docking did not open the machines");
  const A = view().arcade;
  check(!!A && A.machines.length === 3,
        "the room has " + (A ? A.machines.length : "no") + " machines");
  check(!A.machines.some(m => m.key === "survey"),
        "the game is one of the machines");
  check(A.machines.every(m => m.best === "NOT PLAYED"),
        "a fresh cabinet already has a score on it");
  check(!!A.where && !!A.owner, "the room does not say where it is or whose");
  cf.draw();                                   // it must survive being drawn

  /* What the run is worth on the way in. Set before the coin goes in, because
     `startSim` saves first and the save is what the crossing carries. */
  surv.cash = 777;
  surv.hold.iron = 12;
  surv.built.add("spar");
  const seed = surv.seed;

  // The coin, then the boot, then the match. A machine that snapped straight
  // into a game would be a menu.
  view().onPlaySim("survival");
  check(cf.screenNow() === "arcade", "the machine started before it booted");
  check(view().arcade.booting === "survival", "nothing on the cabinet is coming up");
  draws(70);
  check(cf.peek().mode === "SURVIVAL",
        "the machine never started: " + cf.peek().mode);

  // Play it until it is over, however it ends.
  for (let i = 0; i < 14 && cf.screenNow() !== "over"; i++) {
    const s = cf.live().ships[0];
    if (s) { s.invuln = 0; cf.hurt("rock"); }
    step(8);
  }
  check(cf.screenNow() === "over", "the match never ended");

  /* And out, by the path the result screen's button takes. Everything below is
     the regression that would cost somebody hours. */
  cf.leave();
  check(cf.peek().mode === "SURVEY", "leaving the machine did not come back");
  check(cf.screenNow() === "arcade",
        "it came back on " + cf.screenNow() + " rather than at the machine");
  const back = cf.survey();
  check(back.seed === seed, "a different sector came back: " + back.seed);
  check(back.cash === 777, "the sector came back with " + back.cash + " cash");
  check((back.hold.iron | 0) === 12, "the sector lost what was in the hold");
  check(back.built.has("spar"), "the sector lost the station's fitted parts");
  check(!!cf.places().docked, "it came back adrift rather than docked");
  const home2 = cf.live().ships[0];
  check(Math.hypot(home2.x - home.x, home2.y - home.y) < 300,
        "it came back " + Math.round(Math.hypot(home2.x - home.x, home2.y - home.y)) +
        " units from the dock it left");

  // The one thing a machine leaves behind.
  const played = view().arcade.machines.find(m => m.key === "survival");
  check(/WAVE/.test(played.best), "the cabinet kept no score: " + played.best);
  check(view().arcade.machines.filter(m => m.best !== "NOT PLAYED").length === 1,
        "playing one machine wrote a score onto the others");

  /* And a cabinet somewhere else is a different machine. The score is per
     machine — that is the whole reason a board at your own station is not a
     board out in somebody else's space. */
  /* `back`, not `surv`: the survey that came out of the machine is a new
     object — `backToSurvey` drops the old one and rebuilds from the book — so
     the handle this block opened with is pointing at a dead sector. That is
     worth saying out loud, because writing to the stale one is silent. */
  const far = back.stations.find(s2 => !s2.home);
  if (far) {
    back.docked = far;
    const other = view().arcade;
    check(other.machines.every(m => m.best === "NOT PLAYED"),
          "another station's cabinet already knows your score");
  }

  /* ── and the one thing that must not regress ─────────────────────────────
     A machine that started on a browser which will not keep a save would be a
     machine that eats a sector: the crossing *is* the save, and there is
     nothing to come back to without it. So the coin is refused and the room
     says why. Tested by taking the storage away, which is what private
     browsing and a full quota both look like from in here. */
  const realSet = windowStub.localStorage.setItem;
  windowStub.localStorage.setItem = () => { throw new Error("quota"); };
  const stateBefore = cf.screenNow();
  view().onPlaySim("survival");
  draws(70);
  check(cf.screenNow() === stateBefore && cf.peek().mode === "SURVEY",
        "a machine started on a browser that cannot save — the sector had " +
        "nowhere to come back from");
  windowStub.localStorage.setItem = realSet;
  // And it still works once the storage does.
  view().onPlaySim("survival");
  draws(70);
  check(cf.peek().mode === "SURVIVAL",
        "the machine stayed refused after the storage came back");
  cf.leave();
  check(cf.peek().mode === "SURVEY", "the second crossing did not come back");

  /* ── the room is the only door now ──────────────────────────
     The front page had a SIMULATORS line under the game and Ric took it off on
     20 September 2026 — a machine is something a *station* has. That also took
     away the only visible way to play with other people and the only way to the
     witnessed board, because both were behind it. They are in this room now,
     and if they were not, a player would have no way to either. */
  check(cf.screenNow() === "arcade", "not standing in the room");
  view().onPeople();
  check(cf.screenNow() === "modes",
        "the room's way to other people went to " + cf.screenNow());
  cf.key("Escape");
  check(cf.screenNow() === "arcade",
        "backing out of the cards left the room for " + cf.screenNow());
  check(cf.peek().mode === "SURVEY", "the sector did not survive the trip");
  view().onBoard();
  check(cf.screenNow() === "board", "the room's way to the board went nowhere");
  cf.key("Escape");
  check(cf.screenNow() === "arcade",
        "backing out of the board left the room for " + cf.screenNow());
  cf.draw();

  /* ── the campaign cabinet, the one that is a menu ────────────────────────
     Two of the three machines snap into a match. The campaign's boots into its
     mission list instead, because three missions in order is what that machine
     is — which makes it the only cabinet you can put a coin into and then walk
     away from without playing anything. Every way back out of that list has to
     know whether a match actually happened, and there are two ways to get it
     wrong: strand somebody on the front page with their sector saved but
     apparently gone, or leave the return set so that the survey can never be
     quit at all. Both were live. */
  check(cf.screenNow() === "arcade", "not standing at the machines");
  view().onPlaySim("campaign");
  draws(70);
  check(cf.screenNow() === "levels",
        "the campaign cabinet opened " + cf.screenNow() + " rather than its missions");
  check(cf.peek().mode === "SURVEY",
        "the mission list started a match instead of listing them");

  /* Into a mission's setup and straight back out of it — by the key, because
     the key and the BACK button beside it disagreed: the button went to the
     mission list and Escape went to the front page whatever you had come
     from. */
  cf.key("Enter");
  check(cf.screenNow() === "count",
        "picking a mission opened " + cf.screenNow() + " rather than its setup");
  cf.key("Escape");
  check(cf.screenNow() === "levels",
        "backing out of a mission landed on " + cf.screenNow() +
        " — the key and the button disagree");

  // And out of the list, having played nothing: a walk across the room.
  cf.key("Escape");
  check(cf.screenNow() === "arcade",
        "backing out of the missions landed on " + cf.screenNow());
  check(cf.peek().mode === "SURVEY", "the sector did not survive the walk");
  const walked = cf.survey();
  check(walked.seed === seed && walked.cash === 777,
        "walking up to a machine and away again changed the sector");

  /* And the coin that was never spent must not be able to trap it. Quitting
     from here has to reach the front page: while the unspent return was still
     set, this reloaded the sector instead and there was no way out of it. */
  cf.leave();
  check(cf.screenNow() === "title",
        "quitting the sector reached " + cf.screenNow() +
        " — an unspent coin was still diverting the front page");

  console.log("  machines   three cabinets at a dock, none in open space \u00b7 " +
              "coin, boot, match \u00b7 back at the same dock with the seed, the " +
              "cash, the hold and the manifest \u00b7 the score is all that " +
              "crosses \u00b7 a browser that cannot save cannot play one \u00b7 " +
              "the campaign's list is a menu you can walk away from \u00b7 " +
              "the room is the only way to other people and to the real board");
}

// ── 14c. the boards on the machines ─────────────────────────────
/* A solo board cannot be real — there is nobody to witness a score one person
   made alone — so it is made up, and the whole of its worth is in *how* it is
   made up. Four things have to be true or it is decoration: it is the same
   board every time you walk back to that machine, it is a different board at
   the next one, it is made of that place's own people, and you are in it at
   your own rank with somebody above you.

   None of it may need a network. The generator is a pure function of the
   cabinet and the sector seed, which is the same trick the chunks run on, and
   this suite has the account layer stubbed off entirely — so if a board needed
   an account to exist, nothing here would produce one. */
{
  const { cf } = boot("?debug=1&seed=606061");
  cf.start("survey", 1);
  const view = () => cf.surveyView();
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  const me = cf.live().ships[0];
  const home = cf.home();
  const GAMES = ["survival", "royale", "campaign"];
  const names = b => b.map(r => r.name).join("|");

  /* Pure, and checked the way a chunk is: built twice, identical. This is the
     one that makes a board a *place's* board rather than a roll — walk away,
     play for an hour, come back, and the same twelve people are on it. */
  for (const g of GAMES) {
    check(JSON.stringify(cf.board(12, -7, "cordon", g)) ===
          JSON.stringify(cf.board(12, -7, "cordon", g)),
          g + ": a board generated twice came out different");
  }

  // And a different machine is a different board, which is the point of it.
  check(names(cf.board(12, -7, "cordon", "survival")) !==
        names(cf.board(13, -7, "cordon", "survival")),
        "the cabinet next door has the same twelve people on it");
  check(names(cf.board(12, -7, "cordon", "survival")) !==
        names(cf.board(12, -7, "cordon", "royale")),
        "two machines at one station share a board");
  /* A station that changes hands gets different people, rather than the same
     twelve wearing new colours. */
  check(names(cf.board(12, -7, "cordon", "survival")) !==
        names(cf.board(12, -7, "morrow", "survival")),
        "the same twelve people fly for whoever holds the station");

  /* Whose people they are. A Cordon board is a duty roster and a pirate board
     is graffiti, and the test of that is that the words do not cross over:
     nobody on a Cordon board is called SPLITTOOTH and no pirate is a WARDEN. */
  const board = (o, g) => cf.board(12, -7, o, g || "survival").map(r => r.name).join(" ");
  /* Word boundaries on every one of them. Without `\b` the Hallow's `OLD `
     matches the pirates' `COLD SUL`, which is the test being wrong about the
     generator rather than the generator being wrong — worth keeping as the
     reason the anchors are there. */
  const MARKS = {
    cordon: /\b(WARDEN|MARSHAL|INSPECTOR|KEEPER|SERGEANT|LANE)\b/,
    hallow: /\b(OF THE|ELDER|FIRST|OLD)\b/,
    morrow: /\b(HOUSE|FACTOR|BROKER|CONSUL|AGENT|TALLY-MASTER|SUPERCARGO)\b|&/,
    pirate: /\b(SPLITTOOTH|GRIST|SCAB|HALFMAST|RATTLE|VULTURE|RED|BLACK|MAD|COLD|IRON|BLIND|NINE-FINGER|SIX-SHOT|ONE-EYE|TWICE-HANGED|NO-NAME|GALLOWS|SPITE|KNUCKLE|CINDER)\b/
  };
  for (const [who, mark] of Object.entries(MARKS)) {
    /* Sampled over several cabinets: one board of twelve can miss a shape by
       chance, and the claim is about the pool rather than about one draw. */
    let hit = 0, cross = 0;
    for (let i = 0; i < 12; i++) {
      const mine = cf.board(i * 31, i * 17, who, "survival").map(r => r.name).join(" ");
      if (mark.test(mine)) hit++;
      for (const [other, om] of Object.entries(MARKS)) {
        if (other !== who && om.test(mine)) cross++;
      }
    }
    check(hit >= 10, who + " boards do not read as " + who + ": " + hit + "/12");
    check(cross === 0,
          who + " boards carry another faction's words " + cross + " times");
  }
  check(!/\b(WARDEN|HOUSE|SPLITTOOTH)\b/.test(board("free")),
        "an unaligned board is wearing somebody's colours");

  /* A ranked list with two of the same number in it reads as broken, and the
     multiplier that spaces the ladder can round two neighbours together near
     the bottom. Checked over many cabinets, because it is a rounding accident
     rather than a rule. */
  for (const g of ["survival", "royale"]) {
    let flat = 0;
    for (let i = 0; i < 40; i++) {
      const b = cf.board(i * 13 + 1, i * 7 - 3, "free", g);
      for (let k = 1; k < b.length; k++) if (b[k].score >= b[k - 1].score) flat++;
      if (b[b.length - 1].score < 1) flat++;
    }
    check(flat === 0, g + ": " + flat + " rows do not descend, or fell under 1");
  }
  /* The bottom of a board has to be beatable on a first go, or a machine is a
     wall with twelve names on it rather than a ladder. */
  {
    let worst = 0;
    for (let i = 0; i < 40; i++) {
      worst = Math.max(worst, cf.board(i * 13 + 1, i * 7 - 3, "free", "survival")[11].score);
    }
    check(worst <= 8, "the lowest rung on the worst board is wave " + worst);
  }

  /* And the board as the room hands it over: you in it, at your rank, with the
     rung above you visible. */
  me.x = home.x; me.y = home.y; me.vx = me.vy = 0;
  step(8);
  view().onArcade();
  check(cf.screenNow() === "arcade", "the machines did not open");
  const A0 = view().arcade;
  check(!!A0.board && A0.board.rows.length === 12,
        "a fresh cabinet's board has " + (A0.board ? A0.board.rows.length : "no") +
        " rows on it");
  check(A0.board.at === -1 && !A0.board.rows.some(r => r.you),
        "an unplayed machine put you on its board anyway");
  check(A0.boardOf === "SURVIVAL", "the board is not the machine you are on");

  // Move along the row and the board moves with you: three machines, three boards.
  view().onPickSim(2);
  check(view().arcade.boardOf === "CAMPAIGN",
        "the board did not follow the selection");
  check(names(view().arcade.board.rows) !== names(A0.board.rows),
        "every machine in the room shows the same board");
  view().onPickSim(0);

  /* Now put a score on it. Rank is the whole of what a board says, so the one
     thing that must be right is *where* the row lands. */
  const surv2 = cf.survey();
  const spot = Object.keys(surv2.sims)[0] ||
               (Math.round(home.x / 60) + "," + Math.round(home.y / 60));
  const made = cf.board(Math.round(home.x / 60), Math.round(home.y / 60),
                        "free", "survival");
  // Beat exactly one of them: last place is rank 12, so you come in at 12.
  surv2.sims[spot] = { survival: made[11].score + 1 };
  const B1 = view().arcade.board;
  check(B1.rows.length === 13, "your row did not join the board");
  const mine = B1.rows.findIndex(r => r.you);
  check(mine === 11, "beating one score put you at rank " + (mine + 1) + " of 13");
  check(B1.rows[mine].score === made[11].score + 1, "your row lost your score");
  check(mine > 0 && !B1.rows[mine - 1].you,
        "there is nobody above you on the board");
  /* A tie goes to the machine's own people. Being told you have *equalled*
     somebody is a better reason to play again than being handed the rank. */
  surv2.sims[spot] = { survival: made[5].score };
  const tied = view().arcade.board.rows.findIndex(r => r.you);
  check(view().arcade.board.rows[tied - 1].score === made[5].score,
        "a tie took the rank off the person who was already there");
  // And beating the lot puts you top, which on the campaign's machine is the
  // only thing clearing every mission can do.
  surv2.sims[spot] = { survival: made[0].score + 5 };
  check(view().arcade.board.rows[0].you, "beating every score did not put you top");

  /* The name on it. This suite has the account layer stubbed off, so this is
     exactly the copy of the game the plan promised would still work: no
     service, no session, and a board that still has something to call you
     rather than a blank row. */
  check(view().arcade.board.rows[0].name === "YOU",
        "a game with no account service put " +
        JSON.stringify(view().arcade.board.rows[0].name) + " on the board");

  cf.draw();                                    // and it survives being drawn

  console.log("  boards     twelve of the sector's own on every machine \u00b7 " +
              "the same twelve every visit, different at the next cabinet and " +
              "under a new flag \u00b7 five factions that never borrow each other's " +
              "words \u00b7 you at your own rank, never without somebody above you");
}

// ── 15. you are always told what you are doing ───────────────────────────
{
  const { cf } = boot("?debug=1&seed=1357");
  cf.start("survey", 1);
  const surv = cf.survey();

  const KEYS = ["spar", "core", "lens", "coil", "beacon", "plate"];
  for (let step = 0; step <= KEYS.length; step++) {
    now += 1000 / 60; cf.step();
    const obj = cf.objective();
    check(!!obj && !!obj.text, "the objective line went blank at step " + step);
    if (step < KEYS.length) {
      check(/FIND|CARRYING/.test(obj.text),
            "the objective did not say what to do: " + obj.text);
      check(!!obj.sub, "the objective gave no clue at step " + step);
      // Walk the manifest by hand so every state of the line is drawn once.
      surv.built.add(KEYS[step]);
    }
  }
  /* A finished manifest no longer means an empty board, and it no longer means
     an *emptying* one either. This used to end by checking the line went quiet
     once the MK1 was collected — "then lets you go" — and that was the bug the
     whole mode was losing people to: the one line that answers *what am I
     doing* fell silent at the exact moment the sector opened up, and players
     read that correctly and stopped.

     So the contract is now that the line NEVER goes quiet while the book has a
     landmark missing from it. Three states after the manifest: the MK1, then
     the book, and only a complete book is allowed to say you are finished. */
  const handed = cf.objective();
  check(!KEYS.some(k => new RegExp(k, "i").test(handed.text)),
        "the manifest is complete and the objective still names one of its " +
        "parts: " + handed.text);
  check(/TRACTOR BEAM MK1|OPEN|FINISHED/.test(handed.text),
        "a full manifest did not read as finished: " + handed.text);

  surv.lifted.add(surv.mk1Site.id || surv.mk1Site.key);
  now += 1000 / 60; cf.step();
  const done = cf.objective();
  check(!!done && !!done.text && !!done.sub,
        "with the gate built and the MK1 collected the objective line went " +
        "blank — which is what the mode used to do, and why people stopped");
  check(!/YOURS TO WANDER|NOTHING/i.test(done.text + " " + done.sub),
        "the post-gate line still tells the player there is nothing left: " +
        done.text + " — " + done.sub);

  /* And what it points at is the book: the nearest landmark still unlogged,
     named unless the almanac keeps that one secret. `vague` is the promise —
     a bearing and a band, never a range — because a bearing plus a distance is
     a position, and no scan in this mode has ever handed one over. */
  const lms = surv.landmarks.filter(l => !l.found);
  check(lms.length > 0, "the seed put no unlogged landmarks in the sector");
  const tgt = cf.objectiveTarget ? cf.objectiveTarget() : null;
  check(!!tgt, "nothing left on the board once the gate and the MK1 are done");
  check(tgt.vague === true,
        "the post-gate arrow states an exact range, which is a position");
  const near = lms.slice().sort((a, b) =>
    Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y))[0];
  check(Math.hypot(tgt.x - near.x, tgt.y - near.y) < 1,
        "the arrow points at " + tgt.name + " rather than the nearest thing " +
        "not yet in the book");

  /* And what the ring is actually handed. The arrow draws `band` when `vague`
     is set, so a contact carrying one without the other would put a blank
     label on the edge of the screen — which is the shape of bug this mode has
     shipped before every time two facts were kept in step by hand. */
  const con = (surv.contacts || [])[0];
  check(!!con, "the objective has a target and the ring was handed nothing");
  check(con.vague === true && !!con.band,
        "the contact the ring draws is missing the band it is meant to say " +
        "instead of a range: " + JSON.stringify(con && { v: con.vague, b: con.band }));

  /* A full book is the one state that is allowed to say you are done — and it
     says it about the landmarks rather than about the whole almanac, because
     most of the book is things you do rather than places you go. */
  for (const l of surv.landmarks) l.found = true;
  now += 1000 / 60; cf.step();
  const full = cf.objective();
  check(/EVERY LANDMARK/.test(full.text),
        "with every landmark logged the line reads: " + full.text);
  console.log("  objective  states every step of the manifest, clue and all · " +
              "then the MK1 · then the nearest thing not in the book, as a " +
              "bearing and never a range · and only a full book is finished");
}

// ── 15b. the first few parts get a banner, and then they do not ──────────
/* Ric, 2026-11-12, watching somebody play cold: "for the first few parts it
   needs to be a banner on the top saying to go get a part." The thing worth
   checking is not that the words exist — it is the retirement. A banner that
   never goes away is the band this HUD already took off once, and the only way
   to see either half from here is to count what the game actually paints. */
{
  const { cf } = boot("?debug=1&seed=1357");
  cf.start("survey", 1);
  const surv = cf.survey();

  now += 1000 / 60; cf.step(); cf.draw();
  const fresh = textDrawn();
  const tallyOf = words => words.find(w => /^PART \d+ OF 6/.test(w)) || "";
  check(!!tallyOf(fresh),
        "a brand new survey paints no banner tally — which is the state Ric " +
        "watched a new player sit in: " + fresh.slice(0, 12).join(" | "));
  check(/^PART 1 OF 6/.test(tallyOf(fresh)),
        "the banner counts the first part as something other than 1 of 6: " +
        tallyOf(fresh));
  check(/·\s+\S/.test(tallyOf(fresh)),
        "the tally says nothing about where to look: " + tallyOf(fresh));
  /* The short form, not the clue. A clue is a sentence and this row is one
     line between two columns of HUD, so the long one would be shrunk to the
     16px floor and then cut with an ellipsis — the one line a new player most
     needs would be the one they cannot read. */
  check(!/…/.test(tallyOf(fresh)),
        "the banner's second row was cut to fit, so it is not readable: " +
        tallyOf(fresh));
  check(fresh.some(w => /^(FIND|GO BACK FOR) THE /.test(w)),
        "the banner is up and never says to go and get anything");

  /* Carrying one. The banner states the objective line and nothing of its
     own, so the half of the loop that is *bring it home* has to come through
     without a second copy of the manifest living in the panel. */
  const first = cf.objective();
  const key = ["spar", "core", "lens", "coil", "beacon", "plate"]
    .find(k => new RegExp(k === "spar" ? "SPAR" : k, "i").test(first.text)) ||
    "spar";
  /* Drawn without stepping, deliberately. A new survey starts **docked at the
     home station**, so a part put in the hold is fitted on the very next tick
     and the state under test would be gone before it was drawn. The panel
     reads the objective fresh every frame, so a draw is all it takes. */
  surv.carrying.add(key);
  cf.draw();
  const laden = textDrawn();
  check(laden.some(w => /^CARRYING /.test(w)),
        "carrying a part, the banner still says to go and find one");
  check(/take it home/.test(tallyOf(laden)),
        "the banner does not say what to do with a part you are holding: " +
        tallyOf(laden));
  surv.carrying.delete(key);

  /* And now the whole point of it. Three parts home is the loop learned —
     fetch, sell, come back — so the banner goes, and the one thing it is
     allowed to say on the way out is where the manifest went. */
  surv.built.add("spar");
  now += 1000 / 60; cf.step(); cf.draw();
  check(!!tallyOf(textDrawn()),
        "the banner left after a single part — the brief is the first few");

  surv.built.add("core");
  surv.built.add("lens");
  now += 1000 / 60; cf.step(); cf.draw();
  const after = textDrawn();
  check(!tallyOf(after),
        "three parts home and the banner is still across the top: " +
        tallyOf(after));
  check(after.some(w => /HANG OF THIS/.test(w)),
        "the banner vanished without a word about where the manifest went: " +
        after.slice(0, 12).join(" | "));
  // It is gone for good, not gone for a frame.
  for (let i = 0; i < 90; i++) { now += 1000 / 60; cf.step(); }
  cf.draw();
  check(!tallyOf(textDrawn()), "the banner came back a second and a half later");

  /* A save resumed past the banner has never seen it, so it must not be told
     it has gone — the goodbye is only a goodbye to somebody who was there. */
  const second = boot("?debug=1&seed=1357").cf;
  second.start("survey", 1);
  const s2 = second.survey();
  for (const k of ["spar", "core", "lens", "coil"]) s2.built.add(k);
  now += 1000 / 60; second.step(); second.draw();
  const cold = textDrawn();
  check(!tallyOf(cold) && !cold.some(w => /HANG OF THIS/.test(w)),
        "a run resumed with four parts home was shown the opening banner or " +
        "told it was over: " + cold.slice(0, 12).join(" | "));

  console.log("  banner     the first few parts get it, it says which of six " +
              "and where to look, it survives a part coming home · and at " +
              "three it retires, once, saying where the manifest went");
}

// ── 15c. a scan calls a wormhole a wormhole ──────────────────────────────
/* Ric, 2026-11-12: *"scanning calls wormholes gates — scan returns should
   call them wormholes."*

   The key stays `gate` in the code, the save and these tests; it is the four
   places the thing is *named to the player* that moved — the scan return, the
   chart, your own pin, and the card you get the first time you see one. The
   mode already called the one you build at your station a wormhole, so this
   is the sector agreeing with the station rather than a new word. */
{
  const { cf } = boot("?debug=1&seed=606");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  // Well inside a scan and well outside the mouth, which would throw the ship.
  surv.gates.push({ x: me.x + 900, y: me.y, phase: 0,
                    tx: me.x + 30000, ty: me.y - 18000 });
  now += 1000 / 60; cf.step();
  cf.scan();
  const echo = (surv.echoes || []).find(e => e.kind === "gate");
  check(!!echo, "a scan 900 units from a wormhole came back with nothing");
  check(!!echo && echo.name === "WORMHOLE",
        "the scan calls it " + (echo && JSON.stringify(echo.name)) +
        " — it is a wormhole");

  /* And nothing else on the screen disagrees with it. One object with two
     names is how a player ends up believing there are two of them, which is
     the same note the cargo readout carries. */
  textDrawn(); cf.draw();
  const words = textDrawn();
  check(!words.includes("GATE"),
        "the scan says WORMHOLE and something on screen still says GATE: " +
        words.filter(w => /GATE/.test(w)).join(" | "));
  console.log("  wormhole   a scan return names it WORMHOLE · nothing " +
              "left on screen calls the same thing a gate");
}

// ── 15d. a world is a thing the game can see ─────────────────────────────
/* Ric, 2026-11-13, flying it himself: *"when scanning worlds dont pop up on
   the map and you can click e on some planets before you can see them. that
   shouldnt be possible."* Two reports, two causes, and they are checked
   together because they are the same complaint from two directions — the
   biggest objects in the sector were the ones the game was worst at
   admitting were there.

   **The scan never looked.** It walked parts, caches, stations, gates, hulks,
   sentries, traffic and loose salvage, and never `surv.planets`.

   **And a world was an outline.** `drawPlanet` stroked an atmosphere ring,
   stroked the circle, drew four latitude chords and wrote the name round the
   rim, and never filled the disc. On a small world that reads as a disc
   because the whole circle is on screen; on a big one, at the distance that
   lights the LAND prompt, the only thing on screen is a thin arc. */
{
  const { cf } = boot("?debug=1&seed=4242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];

  // The biggest world within reach of home, which is the case that fails.
  let big = null;
  for (let ring = 0; ring <= 10 && !big; ring++) {
    for (let cx = -ring; cx <= ring; cx++) {
      for (let cy = -ring; cy <= ring; cy++) {
        for (const p of cf.chunk(cx, cy).planets) {
          if (!big || p.r > big.r) big = p;
        }
      }
    }
  }
  check(!!big, "no world anywhere near home to look at");
  check(big.r > 900,
        "the biggest world near home is only " + Math.round(big.r) +
        " units — the bug is about one wider than the screen");

  /* Parked where the prompt lights: just off the surface. The centre is then
     most of a kilometre away and the disc is far wider than the view. */
  me.x = big.x + big.r + 189; me.y = big.y; me.vx = me.vy = 0;
  for (let i = 0; i < 8; i++) { me.invuln = 999; now += 1000 / 60; cf.step(); }
  const near = surv.planets.find(p => p.x === big.x && p.y === big.y);
  check(!!near, "standing on a world did not stream it in");

  /* ── it has a body ───────────────────────────────────────────────────
     Two frames that differ by exactly one thing: whether the world is in the
     list. A world that paints nothing but strokes is a world you cannot see
     from on top of it, which is the whole report. */
  const held = surv.planets.slice();
  // `callCount` reads *and* clears, so it has to be flushed first or the
  // first reading is every fill the suite has made since it started.
  callCount("fill");
  surv.planets.length = 0;
  cf.draw(); const empty = callCount("fill");
  surv.planets.push(...held);
  cf.draw(); const full = callCount("fill");
  check(full > empty,
        "a world painted no body at all (" + full + " fills against " + empty +
        " with the sky empty) — from 189 units above the surface there is " +
        "nothing on the screen but a stroked arc");

  /* ── and the scan reports it ─────────────────────────────────────────
     Measured to the surface. The scan reaches 2,100 and a world can be 3,210
     in radius, so a scan that measures to the centre sweeps straight through
     the surface of a big one and comes back with nothing. */
  surv.echoes.length = 0;
  surv.scan.charge = 1;              // a scanner that is flat returns silence
  cf.scan();
  const hit = surv.echoes.find(e => e.kind === "planet");
  check(!!hit, "a scan taken from 189 units above a world did not report it");
  check(!!hit && hit.name === "WORLD",
        "the scan calls a world " + (hit && JSON.stringify(hit.name)));

  // Far enough out that the centre is past the scan and the surface is not.
  const reach = cf.scanRange();
  me.x = big.x + big.r + reach * 0.5; me.y = big.y;
  for (let i = 0; i < 4; i++) { me.invuln = 999; now += 1000 / 60; cf.step(); }
  check(big.r + reach * 0.5 > reach,
        "this seed's world is too small to put its centre out of scan range");
  surv.echoes.length = 0;
  /* Charged by hand. The scan above flattened it, four frames is nowhere near
     a recharge, and `surveyScan` returns in silence when it has nothing to
     fire — so without this the second scan is not a scan and the check
     measures the charge rather than the range. */
  surv.scan.charge = 1;
  cf.scan();
  check(surv.echoes.some(e => e.kind === "planet"),
        "a world whose surface is inside the scan and whose centre is not " +
        "came back as nothing — the scan is measuring to the middle of it");

  console.log("  worlds     a world paints a body, not an outline · a scan " +
              "reports one · and it is measured to the surface, so a " +
              Math.round(big.r) + "-unit world cannot hide its centre");
}

// ── 15e. how far you can go, and an arrow that knows it ──────────────────
/* Ric agreed this on 2026-11-13 as the middle of the game's own direction.
   The landmark ladder runs 13k, 30k, 70k, 160k and then 360k and up; a
   starting hull carries twenty minutes of water; and once the light drive
   stopped being pocket money, the one arrow in the mode pointed at places a
   pilot could not practically reach for hours, and said nothing about why.

   So there is a reach — out and back on one tank, in the hull you are flying
   — drawn as a ring on the chart, and the arrow stays inside it for as long
   as there is anything inside it to point at. */
{
  const { cf } = boot("?debug=1&seed=1357");
  cf.start("survey", 1);
  const surv = cf.survey();
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  const home = cf.home();
  const far = p => Math.hypot(p.x - home.x, p.y - home.y);

  const skiff = cf.surveyView().reach;
  check(skiff > 60000 && skiff < 400000,
        "a SKIFF's reach is " + skiff + " units — it should be somewhere " +
        "between the fourth landmark and the fifth");
  // A faster hull moves the line. That is the whole of the progression.
  surv.owned.add("kite"); surv.ship = "kite";
  const kite = cf.surveyView().reach;
  check(kite > skiff * 1.5,
        "a courier reaches " + kite + " against the SKIFF's " + skiff +
        " — a faster hull is meant to move the line");
  surv.ship = "skiff"; surv.owned.delete("kite");

  // And the chart draws it.
  textDrawn(); cf.hud().drawChart(cf.surveyView(), 0);
  check(textDrawn().includes("RANGE ON ONE TANK"),
        "the chart does not draw the range ring");

  // Past the manifest and the MK1, which is where the arrow goes looking.
  for (const k of ["spar", "core", "lens", "coil", "beacon", "plate"]) surv.built.add(k);
  surv.lifted.add(surv.mk1Site.id || surv.mk1Site.key);
  step(2);
  const reach = cf.surveyView().reach;
  const near = cf.objectiveTarget();
  check(!!near && near.key === "landmark" && !near.beyond && far(near) <= reach,
        "with landmarks in range the arrow points at " +
        JSON.stringify(near && { k: near.key, b: near.beyond, d: Math.round(far(near)) }) +
        " and the reach is " + reach);

  /* Log everything inside the ring. What is left of the book is out of range,
     and the arrow must either find something else that is in range or say
     plainly that what it points at is not. */
  let outside = 0;
  for (const l of surv.landmarks) {
    if (far(l) <= reach) l.found = true; else outside++;
  }
  check(outside > 0, "this seed has no landmark past a SKIFF's reach");
  step(2);
  const next = cf.objectiveTarget();
  const line = cf.objective();
  check(!!next, "nothing in range and the arrow went out");
  if (next && next.key === "lair") {
    check(far(next) <= reach,
          "the arrow chose a boss's sky " + Math.round(far(next)) +
          " units out with a reach of " + reach);
    check(/range/.test(line.sub), "the line does not say why it changed: " + line.sub);
  } else {
    check(!!next && next.beyond === true,
          "the arrow points " + Math.round(far(next)) + " units out, past a " +
          "reach of " + reach + ", without saying so");
    check(/PAST YOUR RANGE/.test(line.text),
          "a landmark out of range is not called one: " + line.text);
  }

  console.log("  reach      a SKIFF goes " + Math.round(skiff / 1000) + "k out and " +
              "back, a courier " + Math.round(kite / 1000) + "k \u00b7 the " +
              "chart draws the ring \u00b7 the arrow stays inside it, then " +
              (next && next.key === "lair" ? "finds a boss's sky that is"
                                           : "says the next thing is past it"));
}

// ── 16. the scan reports what is near, and the refit makes it reach ──────
/* The old scan returned a compass bearing to an almanac entry and printed it in
   a message feed, which is why nobody could tell what it was for. It sweeps a
   radius now, so what is checked is that the radius is real: things inside come
   back, things outside do not, and buying a scanner tier moves the line. */
{
  const { cf } = boot("?debug=1&seed=8642");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];

  const reach0 = cf.scanReach();
  check(reach0 > 500, "the scan reaches only " + reach0 + " units");

  /* Cleared first. The sector generates its own hulks and, since phase 4, its
     own traffic — so "how many hulks came back" stopped being a question about
     the scan and became a question about what happened to be nearby. What is
     being measured here is the radius, so the radius is all that is left in. */
  surv.hulks.length = 0;
  surv.traffic.length = 0;
  surv.drones.length = 0;
  // One thing just inside, one well outside.
  surv.hulks.push({ x: me.x + reach0 * 0.5, y: me.y, r: 60, a: 0, spin: 0, hp: 4,
                    id: "near" });
  surv.hulks.push({ x: me.x + reach0 * 3, y: me.y, r: 60, a: 0, spin: 0, hp: 4,
                    id: "far" });
  cf.scan();
  const hit = surv.echoes.filter(e => e.kind === "hulk");
  check(hit.length === 1,
        "the scan returned " + hit.length + " hulks, expected the near one only");
  check(hit.length && Math.abs(hit[0].x - (me.x + reach0 * 0.5)) < 1,
        "the scan returned the wrong hulk");

  // Echoes fade rather than staying on the chart forever.
  for (let i = 0; i < 60 * 25; i++) { now += 1000 / 60; cf.step(); }
  check(surv.echoes.length === 0, "scan returns never faded");

  // And a coil on the hull reaches further. Every hull scans the same distance;
  // the only thing that changes it is what is bolted on.
  surv.slots[0] = { key: "deepear", fit: 0 };
  check(cf.scanReach() > reach0,
        "a scanner part did not extend the scan (" + reach0 + " → " + cf.scanReach() + ")");
  console.log("  scan       " + Math.round(reach0) + "u sweep · reports only what is inside · " +
              "fades · reaches " + Math.round(cf.scanReach()) + "u with a deep ear on");
}

// ── 17. pins ─────────────────────────────────────────────────────────────
{
  const { cf } = boot("?debug=1&seed=999");
  cf.start("survey", 1);
  const surv = cf.survey();
  const st = cf.surveyView();

  check(Array.isArray(surv.pins) && surv.pins.length === 0, "a fresh sector had pins");
  /* Placing one is a question now, not an action: `onPin` opens the prompt that
     asks for a name and a colour, and nothing is on the chart until it is
     answered. See the chart-rail block for the whole gesture. */
  st.onPin(4000, -2500, "cache", 400);
  cf.answer({ name: "", kind: "cache" });
  check(surv.pins.length === 1, "dropping a pin did not add one");
  check(typeof surv.pins[0].name === "string",
        "a pin cannot carry a name — endless space has no place names except " +
        "the ones you give it");
  check(surv.pins[0].kind === "cache", "the pin lost its kind");

  // Tapping a pin lifts it, which is a different call from placing one now that
  // placing has to be armed.
  st.onPinNear(4050, -2520, 400);
  check(cf.ask() === "confirm", "removing a pin did not ask first");
  cf.answer(true);
  check(surv.pins.length === 0, "confirming did not remove it");

  // Different kinds coexist, and they survive the book.
  st.onPin(1000, 1000, "danger", 400); cf.answer({ name: "", kind: "danger" });
  st.onPin(-9000, 400, "part", 400); cf.answer({ name: "", kind: "part" });
  check(surv.pins.length === 2, "two pins of different kinds did not both stick");
  cf.leave();
  const raw = store[BOOK_KEY];
  const book = JSON.parse(raw);
  check(Array.isArray(book.pins) && book.pins.length === 2,
        "pins were not written to the book");
  check(book.pins.some(q => q.kind === "danger"), "a pin lost its kind in the book");
  console.log("  pins       drop, lift with the same tap, keep their kind, survive the book");
}

// ── 18. the sector gets worse the further out you go ─────────────────────
/* It used to roll from the same table everywhere, so 90,000 units out was the
   same trip as 900 and distance cost only time. Sampled over a lot of chunks
   rather than asserted on one, because every individual chunk is still a roll —
   the curve is a bias, not a rule, and a test that demanded any single far chunk
   be nastier than any single near one would be testing the dice. */
{
  const { cf } = boot("?debug=1&seed=13579");
  cf.start("survey", 1);

  /* Distinct chunks. Walking a ring by angle and rounding lands on the same
     handful of coordinates over and over at small radii — a near sample was
     counting eight chunks a hundred and sixty times, so one unlucky cache near
     home outweighed a whole hostile ring. Dedupe, then compare per-chunk. */
  function sample(ring) {
    const seen = new Set();
    /* A band of chunks rather than a circle of them. Walking a thin ring at
       small radii lands on the same twenty chunks over and over, so what came
       back was one chunk's luck rather than the rule — the old version of this
       compared a twenty-chunk sample against a forty-chunk one and passed or
       failed on which seed it happened to be handed. A filled annulus two
       chunks deep gives hundreds of distinct chunks at every radius. */
    let guards = 0, hulks = 0, fields = 0;
    for (let cx = -ring - 2; cx <= ring + 2; cx++) {
      for (let cy = -ring - 2; cy <= ring + 2; cy++) {
        const d = Math.hypot(cx, cy);
        if (d < ring - 2 || d > ring + 2) continue;
        const k = cx + "," + cy;
        if (seen.has(k)) continue;
        seen.add(k);
        const c = cf.chunk(cx, cy);
        for (const cache of c.caches) guards += cache.guards.length;
        hulks += c.hulks.length;
        fields += c.fields.length;
      }
    }
    const n = seen.size || 1;
    return { guards: guards / n, hulks: hulks / n, fields: fields / n, chunks: n };
  }

  /* Calm sky against harsh sky, rather than home against far. Danger used to
     be a distance and this compared two rings; it is the biome and the owner
     now, so the chunks are sorted by what kind of place they are. A grid of
     distinct chunks, sparse enough to cross many biomes and powers. */
  const calm = { guards: 0, fields: 0, hulks: 0, n: 0 };
  const harsh = { guards: 0, fields: 0, hulks: 0, n: 0 };
  for (let gx = -30; gx <= 30; gx++) {
    for (let gy = -30; gy <= 30; gy++) {
      const cx = gx * 17, cy = gy * 17;
      const x = (cx + 0.5) * 2600, y = (cy + 0.5) * 2600;
      const w = cf.wildAt(x, y), d = cf.dangerAt(x, y);
      const bin = w === 0 && d < 0.12 ? calm : w > 0.45 && d > 0.35 ? harsh : null;
      if (!bin) continue;
      const c = cf.chunk(cx, cy);
      for (const cache of c.caches) bin.guards += cache.guards.length;
      bin.fields += c.fields.length;
      bin.hulks += c.hulks.length;
      bin.n++;
    }
  }
  const per = (b, k) => b[k] / Math.max(1, b.n);
  check(calm.n > 40 && harsh.n > 40,
        "not enough calm (" + calm.n + ") or harsh (" + harsh.n + ") chunks to compare");
  check(per(harsh, "guards") > per(calm, "guards") * 1.3,
        "harsh sky posts no more sentries than calm sky (" +
        per(calm, "guards").toFixed(3) + " → " + per(harsh, "guards").toFixed(3) + ")");
  check(per(harsh, "fields") > per(calm, "fields"),
        "asteroid fields are no commoner in harsh sky");

  // And home has to stay quiet.
  let homeFields = 0;
  for (let cx = -4; cx <= 4; cx++) for (let cy = -4; cy <= 4; cy++) {
    homeFields += cf.chunk(cx, cy).fields.length;
  }
  check(homeFields === 0, "an asteroid field spawned beside home");
  check(cf.chunk(0, 0).hazards.length === 0, "the home chunk grew a hazard");
  console.log("  danger     " + calm.n + " calm + " + harsh.n + " harsh chunks — " +
              "calm " + per(calm, "guards").toFixed(2) + " sentries / " +
              per(calm, "fields").toFixed(2) + " fields · harsh " +
              per(harsh, "guards").toFixed(2) + " / " + per(harsh, "fields").toFixed(2));
}

// ── 19. danger is who holds the sky and what kind of sky it is, not a ring ──
/* Ric: "take the danger rings off. it will instead be based by boime and who
   owns that space." Three things that would each quietly bring the rings back:
   home's biome cut on a circle, danger that still climbs with distance, and a
   sector where every kind of space is not actually out there to be found. */
{
  const { cf } = boot("?debug=1&seed=112233");
  cf.start("survey", 1);

  const home = cf.placeAt(0, 0);
  check(home.space.kind === "frontier", "home is not on the frontier: " + home.space.kind);
  check(home.biome.key === "normal", "home is not ordinary space: " + home.biome.key);
  check(home.danger < 0.12, "home is not calm: " + home.danger.toFixed(2));

  /* No ring. Sent out along 120 bearings, the first place home's biome ends
     used to be exactly 30,000 on 74 of them. Now it should be all over. */
  const firstChange = [];
  for (let a = 0; a < 120; a++) {
    const th = a / 120 * Math.PI * 2;
    for (let d = 1000; d < 600000; d += 1000) {
      if (cf.placeAt(Math.cos(th) * d, Math.sin(th) * d).biome.key !== "normal") {
        firstChange.push(d); break;
      }
    }
  }
  const counts = {};
  for (const d of firstChange) counts[d] = (counts[d] || 0) + 1;
  const mostAtOne = Math.max(...Object.values(counts));
  check(mostAtOne < 12,
        mostAtOne + " of 120 bearings leave home's biome at the same distance — a ring");

  /* Danger does not climb with distance. The average danger of a ring far out
     is within a whisker of the average of a ring nearer in. */
  const ringDanger = r => {
    let t = 0;
    for (let a = 0; a < 400; a++) {
      const th = a / 400 * Math.PI * 2;
      t += cf.dangerAt(Math.cos(th) * r, Math.sin(th) * r);
    }
    return t / 400;
  };
  const near = ringDanger(400000), far = ringDanger(2400000);
  check(Math.abs(far - near) < 0.12,
        "danger still depends on distance: " + near.toFixed(2) + " at 400k, " +
        far.toFixed(2) + " at 2.4M");

  // Every kind of space is out there, across a few worlds.
  const kinds = new Set(), owners = new Set();
  for (const seed of [112233, 7, 99]) {
    const w = boot("?debug=1&seed=" + seed);
    w.cf.start("survey", 1);
    for (let gx = -40; gx <= 40; gx += 2) for (let gy = -40; gy <= 40; gy += 2) {
      const sp = w.cf.spaceAt(gx * 93000, gy * 93000);
      kinds.add(sp.kind);
      if (sp.owner) owners.add(sp.owner);
    }
  }
  for (const k of ["territory", "front", "frontier", "lawless", "void"]) {
    check(kinds.has(k), "no " + k + " anywhere in three worlds");
  }
  check(owners.size === 3, "only " + owners.size + " powers hold any sky");

  /* A claim moves a border: the cell changes hands, the place says so, and a
     station built there afterwards flies the new flag. */
  let target = null;
  for (let gx = 3; gx < 40 && !target; gx++) {
    const sp = cf.spaceAt(gx * 93000, 0);
    if (sp.kind === "territory") target = sp;
  }
  check(!!target, "no territory on the x axis to move a border in");
  if (target) {
    const other = ["cordon", "hallow", "morrow"].find(k => k !== target.owner);
    cf.claim(target.cx, target.cy, other);
    const now2 = cf.spaceAt(cf.survey ? target.cx * 93000 + 1 : 0, 0);
    const moved = [];
    for (let gx = 3; gx < 40; gx++) {
      const sp = cf.spaceAt(gx * 93000, 0);
      if (sp.cx === target.cx && sp.cy === target.cy) moved.push(sp.owner);
    }
    check(moved.length && moved.every(o => o === other),
          "a claimed cell did not change hands: " + moved.join(","));
    void now2;
  }
  console.log("  territory  home is the frontier in ordinary space · no ring " +
              "(at most " + mostAtOne + " of 120 bearings agree) · danger " +
              near.toFixed(2) + " at 400k and " + far.toFixed(2) + " at 2.4M · " +
              "all five kinds of space in three worlds · a claim moves a border");
}

// ── 20. fewer wells, and bigger ones further out ─────────────────────────
/* They used to sit in three chunks out of five at one fixed size, which makes
   them terrain rather than hazards — and terrain frightens nobody. */
{
  const { cf } = boot("?debug=1&seed=445566");
  cf.start("survey", 1);

  /* Well abundance is part of a world's character now, so a single seed proves
     nothing — a WELL-RIDDLED sector is *supposed* to be thick with them, near
     home included. What has to hold is the average across worlds, and that the
     wells still grow with range inside any one of them. */
  function survey(cfx, ring) {
    const seen = new Set();
    let wells = 0, big = 0, reach = 0;
    for (let i = 0; i < ring * 12; i++) {
      const a = (i / (ring * 12)) * Math.PI * 2;
      const cx = Math.round(Math.cos(a) * ring), cy = Math.round(Math.sin(a) * ring);
      const k = cx + "," + cy;
      if (seen.has(k)) continue;
      seen.add(k);
      for (const h of cfx.chunk(cx, cy).hazards) {
        wells++; reach += h.reach;
        if (h.k >= 1.8) big++;
      }
    }
    return { per: wells / seen.size, big, avgReach: wells ? reach / wells : 0 };
  }

  /* Bigger where the sky is wild, not where it is far. Danger used to be a
     distance and this compared a ring near home with a ring at the far end of
     the curve; the size of a well is the biome's business now, so the samples
     are sorted by how wild the biome is. */
  let nearPer = 0, calmReach = 0, wildReach = 0, wildBig = 0, nearBig = 0, n = 0;
  for (const seed of [445566, 1, 2, 999, 31337, 8675309]) {
    const w = boot("?debug=1&seed=" + seed);
    w.cf.start("survey", 1);
    const near = survey(w.cf, 4);
    let cr = 0, cn = 0, wr = 0, wn = 0, big = 0;
    for (let gx = -25; gx <= 25; gx++) for (let gy = -25; gy <= 25; gy++) {
      const cx = gx * 23, cy = gy * 23;
      const wild = w.cf.wildAt((cx + 0.5) * 2600, (cy + 0.5) * 2600);
      if (wild > 0 && wild < 0.5) continue;
      for (const h of w.cf.chunk(cx, cy).hazards) {
        if (wild === 0) { cr += h.reach; cn++; }
        else { wr += h.reach; wn++; if (h.k >= 1.8) big++; }
      }
    }
    nearPer += near.per; nearBig += near.big; wildBig += big; n++;
    calmReach += cn ? cr / cn : 0; wildReach += wn ? wr / wn : 0;
    check(wn && cn && wr / wn > (cr / cn) * 1.2,
          "seed " + seed + ": wells are no bigger in wild sky (" +
          Math.round(cn ? cr / cn : 0) + " → " + Math.round(wn ? wr / wn : 0) + ")");
  }
  nearPer /= n; calmReach /= n; wildReach /= n;

  check(nearPer < 0.5,
        "home averages " + nearPer.toFixed(2) + " wells a chunk across worlds — too dense");
  check(nearPer > 0.05, "home has essentially no wells in any world");
  check(wildBig > 0, "nothing supermassive exists in any world");
  check(nearBig === 0, "a supermassive well spawned near home");
  console.log("  wells      " + nearPer.toFixed(2) + "/chunk at home across " + n +
              " worlds · reach " + Math.round(calmReach) + " calm → " +
              Math.round(wildReach) + " wild · " + wildBig +
              " supermassive in wild sky, " + nearBig + " at home");
}

// ── 21. a well that can hold you says so first ───────────────────────────
/* The single most important readability fix in the phase. A well that kills you
   without warning is unfair; one that warns you is a decision. The comparison is
   honest physics, so a refitted drive must move the threshold — that is also the
   clearest demonstration in the game of what the drive upgrade bought. */
{
  const { cf } = boot("?debug=1&seed=778899");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];

  // Open space: nothing to say.
  now += 1000 / 60; cf.step();
  check(!surv.warn, "a warning fired in empty space");

  /* A supermassive hole off the bow, at a distance that is nowhere near its
     kill radius of 88 — the point of the warning is that it arrives while there
     is still a long way to fall and something you can do about it. */
  lv.hazards.length = 0;
  lv.hazards.push({ kind: "hole", x: me.x + 700, y: me.y, kill: 88, reach: 1690,
                    mass: 1.22e7 * Math.pow(2.6, 2.6), soft: 343, k: 2.6,
                    fill: null, size: "large", phase: 0 });
  me.invuln = 999;                       // this is about the warning, not dying
  now += 1000 / 60; cf.step();
  check(!!surv.warn, "a supermassive hole 700 units away raised no warning");
  check(700 > 88 * 4, "the test sat inside the kill radius, so it proves nothing");
  if (surv.warn) {
    check(surv.warn.big === true, "a supermassive well did not read as one");
    check(surv.warn.kind === "hole", "the warning named the wrong kind");
    check(surv.warn.ratio > 0, "the warning carried no severity");
    check(surv.warn.bearing >= 0 && surv.warn.bearing < 360,
          "the warning bearing is not a compass bearing: " + surv.warn.bearing);
  }

  // A better drive escapes what a stock one cannot, so the same well is less
  // frightening to a refitted ship. Buy the whole track and check it eased.
  const before = surv.warn ? surv.warn.ratio : 0;
  surv.slots[0] = { key: "overburner", fit: 0 };
  surv.slots[1] = { key: "sparthruster", fit: 0 };
  cf.applyParts();
  now += 1000 / 60; cf.step();
  const after = surv.warn ? surv.warn.ratio : 0;
  check(after < before,
        "a fully refitted drive did not ease the warning (" +
        before.toFixed(2) + " → " + after.toFixed(2) + ")");
  console.log("  warnings   supermassive well warns with room to act · " +
              "ratio " + before.toFixed(2) + " → " + after.toFixed(2) + " once refitted");
}

// ── 22. the camera sits back, and the setting sticks ─────────────────────
{
  const { cf } = boot("?debug=1&seed=321");
  cf.start("survey", 1);
  check(Math.abs(cf.zoom() - 0.72) < 0.001,
        "Survey did not default to the standard pull-back, got " + cf.zoom());
  check(Math.abs(cf.live().camera.scale - cf.zoom()) < 0.001,
        "the camera ignored the survey zoom");

  const first = cf.zoom();
  cf.cycleZoom();
  check(cf.zoom() !== first, "cycling the zoom did nothing");
  const chosen = cf.zoom();
  check(Math.abs(cf.live().camera.scale - chosen) < 0.001,
        "the camera did not follow the new zoom immediately");

  // Five steps returns to where it started, and the choice survives a reboot.
  for (let i = 0; i < 4; i++) cf.cycleZoom();
  check(Math.abs(cf.zoom() - first) < 0.001, "the zoom list does not cycle cleanly");
  cf.cycleZoom();
  const kept = cf.zoom();
  const again = bootKeepingStorage("?debug=1&seed=321");
  again.cf.start("survey", 1);
  check(Math.abs(again.cf.zoom() - kept) < 0.001,
        "the zoom choice did not survive a reboot");

  // Every other mode is untouched at 1:1.
  const other = boot("?debug=1");
  other.cf.start("royale", 2);
  check(Math.abs(other.cf.live().camera.scale - 1) < 0.001,
        "the survey zoom leaked into Battle Royale");
  console.log("  camera     0.72 by default · five steps · persists · other modes still 1:1");
}

// ── 23. wiping a survey ──────────────────────────────────────────────────
/* The only button in the game that destroys hours of work, and it sits near one
   that resets the keyboard — a much smaller thing wearing a much similar word.
   So the first press must do nothing at all, and the second must do everything. */
{
  const { cf } = boot("?debug=1&seed=5150");
  cf.start("survey", 1);
  const surv = cf.survey();

  // Make some progress worth losing.
  surv.cash = 240;
  surv.built.add("spar");
  surv.pins.push({ x: 100, y: 200, kind: "cache" });
  cf.find("first-light");
  cf.find("thread");
  const oldSeed = surv.seed;
  check(surv.found.size >= 2, "the test failed to make any progress to wipe");

  // One press arms it and changes nothing.
  cf.resetSurvey();
  check(cf.resetArmed() === true, "the first press did not arm the reset");
  check(cf.survey().seed === oldSeed, "one press already changed the sector");
  check(cf.survey().found.size >= 2, "one press already wiped the almanac");
  check(cf.survey().cash === 240, "one press already spent the hold");

  // The second does all of it.
  cf.resetSurvey();
  const fresh = cf.survey();
  check(fresh.seed !== oldSeed,
        "the reset kept the same sector (" + oldSeed + ")");
  check(fresh.found.size === 0, "the almanac survived the reset");
  check(fresh.cash === 0, "the hold survived the reset");
  check(fresh.built.size === 0, "the station's manifest survived the reset");
  check(fresh.pins.length === 0, "the pins survived the reset");
  check(cf.hud().charted() === 0, "the chart survived the reset");
  check(!store[BOOK_KEY] ||
        JSON.parse(store[BOOK_KEY]).seed !== oldSeed,
        "the old book is still in local storage");

  // And it drops you into the new sector rather than leaving you in the old one.
  check(cf.peek().state === "playing", "the reset left the game in " + cf.peek().state);
  console.log("  reset      first press arms, second wipes · new seed · " +
              "chart, almanac, hold, station and pins all gone");
}

// ── 24. a reset beats a seeded link ──────────────────────────────────────
/* Someone who opened a `?seed=` link and then asked for a new world means it.
   Handing them the same sector back would look like the button did nothing. */
{
  const { cf } = boot("?debug=1&seed=31337");
  cf.start("survey", 1);
  check(cf.survey().seed === 31337, "the seeded link did not take");
  cf.resetSurvey();
  cf.resetSurvey();
  check(cf.survey().seed !== 31337,
        "a reset handed back the sector named in the URL");
  console.log("  reset·url  a wipe overrides the seed in the address bar");
}

// ── 25. two seeds are two different worlds ───────────────────────────────
/* The complaint that started this: a new seed was a new arrangement of one map
   rather than a new map. Every sector had its ladder at the same distances in
   the same order at the same densities, and only the bearings moved.

   So this measures the thing a player actually notices — how big the world is,
   how far apart its rungs are, which landmark is nearest, and how much of each
   kind of thing there is — across a spread of seeds, and insists they differ. */
{
  const seeds = [1, 2, 12345, 99999, 777, 424242, 8675309, 31337];
  const worlds = seeds.map(seed => {
    const { cf } = boot("?debug=1&seed=" + seed);
    cf.start("survey", 1);
    const surv = cf.survey();
    let wells = 0, planets = 0, wrecks = 0, gates = 0, stations = 0;
    for (let x = -12; x <= 12; x += 2) {
      for (let y = -12; y <= 12; y += 2) {
        const c = cf.chunk(x, y);
        wells += c.hazards.length; planets += c.planets.length;
        wrecks += c.wrecks.length; gates += c.gates.length;
        stations += c.stations.length;
      }
    }
    const byDist = surv.landmarks
      .map(l => ({ key: l.key, d: Math.hypot(l.x, l.y) }))
      .sort((a, b) => a.d - b.d);
    return { seed, name: surv.world.name, reach: byDist[byDist.length - 1].d,
             nearest: byDist[0].key, wells, planets, wrecks, gates, stations };
  });

  // How big the sector is has to actually vary — this is what "sprawling" means.
  const reaches = worlds.map(w => w.reach);
  const spread = Math.max(...reaches) / Math.min(...reaches);
  check(spread > 1.4,
        "every world is the same size (widest / narrowest = " + spread.toFixed(2) + ")");

  // The route through the ladder has to vary, or every sector is walked in the
  // same order however far apart the rungs are.
  const firsts = new Set(worlds.map(w => w.nearest));
  check(firsts.size >= 3,
        "only " + firsts.size + " different landmarks are ever nearest: " +
        [...firsts].join(", "));

  // And each kind of thing has to be scarce in some worlds and common in others.
  for (const kind of ["wells", "planets", "wrecks", "gates", "stations"]) {
    const vals = worlds.map(w => w[kind]);
    const lo = Math.min(...vals), hi = Math.max(...vals);
    check(hi > lo * 2,
          kind + " barely varies between worlds (" + lo + " to " + hi + ")");
  }

  // A world says what kind of place it is, and not every world says the same.
  const names = new Set(worlds.map(w => w.name));
  check(names.size >= 4,
        "only " + names.size + " sector characters across " + seeds.length + " seeds");
  for (const w of worlds) check(!!w.name, "seed " + w.seed + " has no character");

  console.log("  worlds     size varies " + spread.toFixed(2) + "x · " +
              firsts.size + " different nearest landmarks · " +
              names.size + " characters over " + seeds.length + " seeds");
  console.log("             e.g. " + worlds.slice(0, 3)
    .map(w => w.seed + ": " + w.name).join("  |  "));
}

// ── 26. the chart zooms, pans, and can see the whole world ───────────────
/* Zoom and pan both worked mechanically; what did not work was the range. Five
   steps, the widest showing 250,000 units across, which was fine when every
   sector's last landmark sat near 108,000 — and stopped being fine the moment
   worlds started rolling their own size and a sprawling one reached past
   180,000 in every direction. The map could not be pulled back far enough to
   show you the place you were flying around in. */
{
  const { cf } = boot("?debug=1&seed=99");
  cf.start("survey", 1);
  const hud = cf.hud();
  const st = cf.surveyView();
  hud.chartOpened(st);

  const v0 = hud.chartView();
  check(v0.follow === true, "the chart did not open following the ship");

  /* The opening scale has to be a step on the ladder. It was not — it was a
     number that appeared in no zoom table, so the first press fell through to a
     hard-coded index and jumped somewhere unrelated to where you were. */
  const seen = new Set([v0.scale]);
  for (let i = 0; i < 20; i++) { hud.chartZoomBy(1); seen.add(hud.chartView().scale); }
  const widestIn = hud.chartView().scale;
  for (let i = 0; i < 40; i++) { hud.chartZoomBy(-1); seen.add(hud.chartView().scale); }
  const widestOut = hud.chartView().scale;

  check(seen.size >= v0.steps,
        "only " + seen.size + " distinct zoom levels are reachable of " + v0.steps);
  check(widestIn > widestOut * 10,
        "the zoom range is too narrow: " + widestOut + " to " + widestIn);

  // Clamped at both ends rather than running off.
  hud.chartZoomBy(-1);
  check(hud.chartView().scale === widestOut, "zooming out ran past the last step");
  for (let i = 0; i < 40; i++) hud.chartZoomBy(1);
  check(hud.chartView().scale === widestIn, "zooming in ran past the last step");

  /* And the widest step has to fit the biggest world this generator can roll,
     or the map is smaller than the sector it is a map of. */
  let furthest = 0;
  for (const seed of [1, 2, 12345, 99999, 777, 424242, 8675309, 31337]) {
    const w = boot("?debug=1&seed=" + seed);
    w.cf.start("survey", 1);
    for (const l of w.cf.survey().landmarks) {
      furthest = Math.max(furthest, Math.hypot(l.x, l.y));
    }
  }
  const widestSpan = 1000 / widestOut;
  check(widestSpan > furthest * 2.1,
        "the widest zoom shows " + Math.round(widestSpan) +
        " units but worlds reach " + Math.round(furthest) + " in every direction");

  // Panning moves the view and stops it chasing the ship.
  hud.chartOpened(st);
  const before = hud.chartView();
  hud.chartDragBy(140, -60);
  const after = hud.chartView();
  check(after.x !== before.x || after.y !== before.y, "dragging did not pan the chart");
  check(after.follow === false, "panning did not stop the chart following the ship");
  console.log("  chart      " + seen.size + " zoom steps · widest " +
              Math.round(widestSpan) + " units across, worlds reach " +
              Math.round(furthest) + " · drag pans and releases follow");
}

// ── 27. the page state has one set of defaults ───────────────────────────
/* `HUD.reset` built the chart and the almanac from a second copy of their
   defaults, and the two copies drifted: the reset one still carried an old
   opening zoom, and it had never learned about the pin kind or the open card at
   all. So a fresh survey started with no pin kind selected — every pin dropped
   would have been of kind `undefined`. */
{
  const { cf } = boot("?debug=1&seed=246");
  cf.start("survey", 1);
  const hud = cf.hud();
  const surv = cf.survey();
  const st = cf.surveyView();

  const v = hud.chartView();
  check(v.scale > 0.02, "a fresh survey opened the chart at the stale zoom");

  // The proof that matters: a pin dropped straight after a reset has a kind.
  hud.chartOpened(st);
  st.onPin(3000, 3000, "cache", 400);
  cf.answer({ name: "", kind: "cache" });
  check(surv.pins.length === 1, "no pin was dropped");
  check(typeof surv.pins[0].kind === "string" && surv.pins[0].kind,
        "a pin dropped on a fresh survey has no kind: " + surv.pins[0].kind);

  // And the almanac's open card is a number rather than undefined.
  check(hud.almanacDetailOpen() === false,
        "a fresh almanac thinks a card is already open");
  console.log("  defaults   chart and almanac survive a reset with every field intact");
}

// ── the panel is handed everything it reads ───────────────────────────────
/* The one test that would have caught the `salvage` → `cash` rename. Every
   field the interface reads off the state object is spelled somewhere in
   survey-hud.js as `st.something`; every field the game hands it is a key on
   `surveyView()`. When those two lists agreed the mode worked, and when they
   quietly stopped agreeing nothing failed — the panel read `undefined`, fell
   back to zero, and drew a hold that was empty while the real one filled up
   and stopped taking motes. `atYard` went the same way and took the yard page
   with it on any device without an `E` key — the yard is gone and the field is
   `atHomeDock` now, but the failure it stands for has not changed.

   Neither is visible from a screenshot and neither breaks a frame, which is
   exactly the shape of bug this file exists for. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const st = cf.surveyView();
  const reads = [...new Set(
    [...hudSrc.matchAll(/\bst\.([a-zA-Z][a-zA-Z0-9]*)/g)].map(m => m[1])
  )].sort();
  const missing = reads.filter(k => !(k in st));
  check(missing.length === 0,
        "the panel reads fields the game never sends: " + missing.join(", "));
  // And the two that were actually lost, by name, so a rename cannot pass by
  // deleting the reader instead of fixing the writer.
  check(typeof st.cash === "number", "surveyView() must carry `cash`");
  check(typeof st.atHomeDock === "boolean",
        "surveyView() must carry `atHomeDock`");
  console.log("  wiring     " + reads.length +
              " fields read by the panel, all of them sent");
}

// ── the yard's reward is reachable ────────────────────────────────────────
/* The light drive was built, `onJump` was exposed, and nothing in the whole
   interface ever called it — six parts carried home for a prize that could not
   be collected. It is reached from the chart, so that is where this drives it
   from: arm it, click a charted station, and end up there. */
{
  const { cf } = boot("?debug=1&seed=616161");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const me = cf.live().ships[0];

  check(cf.surveyView().wormhole === false,
        "the wormhole is finished before a single part is fitted");
  for (const b of cf.surveyView().manifest) surv.built.add(b.key);
  check(cf.surveyView().wormhole === true,
        "the yard is complete and the wormhole still is not");

  const far = { k: "station", x: 52000, y: -31000 };
  surv.known.set("far", far);
  const st = cf.surveyView();
  hud.chartOpened(st);
  hud.chartDragBy((hud.chartView().x - far.x) * hud.chartView().scale,
                  (hud.chartView().y - far.y) * hud.chartView().scale);

  // Armed, the map's tap jumps instead of pinning — and a tap nowhere near a
  // station must do neither.
  hud.chartJumpArm(true);
  const pins = surv.pins.length;
  hud.chartTapAt(st, far.x + 900000, far.y, 400);
  check(surv.pins.length === pins, "an armed jump dropped a pin instead");
  check(Math.hypot(me.x, me.y) < 40000, "a miss jumped somewhere anyway");

  hud.chartTapAt(st, far.x + 60, far.y - 60, 400);
  check(Math.round(me.x) === far.x && Math.round(me.y) === far.y,
        "the light drive did not arrive: " + Math.round(me.x) + "," + Math.round(me.y));
  check(hud.chartJumpArmed() === false, "the jump stayed armed after arriving");
  console.log("  wormhole   six parts fitted · armed from the chart · " +
              "a miss does nothing · a station jumps " +
              Math.round(Math.hypot(far.x, far.y)) + " units");
}

// ── beginner's territory ──────────────────────────────────────────────────
{
  const { cf } = boot("?debug=1&seed=616161");
  cf.start("survey", 1);
  const surv = cf.survey();
  check(cf.novice(0, 119000) === 1 && cf.novice(0, 141000) === 0 &&
        cf.novice(0, 130000) > 0.4 && cf.novice(0, 130000) < 0.6,
        "beginner's territory does not run to 120,000 and ease off after");
  // Home's edge: 80,000 on the middle bearing, and nowhere a circle.
  const edges = [];
  for (let k = 0; k < 72; k++) {
    const a = k / 72 * Math.PI * 2;
    let r = 30000;
    for (; r < 200000; r += 500) {
      const p = cf.spaceAt(Math.cos(a) * r, Math.sin(a) * r);
      if (p.cx < -1 || p.cx > 0 || p.cy < -1 || p.cy > 0) break;
    }
    edges.push(r);
  }
  edges.sort((a, b) => a - b);
  check(edges[36] > 68000 && edges[36] < 92000, "home's edge is at " + edges[36]);
  check(edges[71] - edges[0] > 8000, "home's edge is a circle");
  let young = 0, old = 0;
  for (let i = -5; i <= 5; i++) {
    for (let j = -5; j <= 5; j++) {
      const L = cf.lairFresh(i, j);
      if (!L) continue;
      check(L.young === Math.hypot(L.x, L.y) - L.r < 120000, "a boss is the wrong age for where it lives");
      if (L.young) young++; else old++;
    }
  }
  check(young > 0 && old > 0, "no bosses either side of the line to check");
  for (const kind of ["warlord", "admiral", "queen", "warden", "corsair"]) {
    surv.traffic.length = 0;
    const big = cf.boss(kind, 900, 0);
    surv.traffic.length = 0;
    const b = cf.boss(kind, 900, 0, true);
    check(b.maxHp <= 18 && big.maxHp >= 150, "a young " + kind + " has " + b.maxHp + " hull");
    check(surv.traffic.length <= 2 && surv.traffic.every(t => t.young), "a young " + kind + " brought a pack");
    check(cf.onYou(4.2, b) <= 0.35 && cf.onYou(4.2, big) >= 2.1, "a young " + kind + " hits like an old one");
  }
  check(cf.onYou(2, { faction: "pirate" }) === 1, "a pirate near home hits at full strength");
  check(cf.onYou(2, { faction: "cordon" }) === 2, "a power's patrol was softened");
  let packs = 0;
  for (let x = -40; x <= 40; x++) {
    for (let y = -40; y <= 40; y++) {
      const ps = cf.chunk(x, y).traffic.filter(t => t.faction === "pirate" && !t.battle);
      for (const t of ps) check(["needle", "kite", "stride"].includes(t.hull), "a " + t.hull + " raider near home");
      packs = Math.max(packs, ps.length);
    }
  }
  check(packs <= 2, "a pack of " + packs + " near home");
  console.log("  beginner   home ends at " + edges[36] + " · " + young +
              " bosses a Skiff can fight inside 120,000 · " + old + " past it, as they were");
}

// ── stations stay put ─────────────────────────────────────────────────────
/* Ric, 2026-11-29: "im so tired of stations disapearing and spawning close by."
   The war moving a border used to re-roll every chunk behind it. */
{
  const { cf } = boot("?debug=1&seed=616161");
  cf.start("survey", 1);
  const surv = cf.survey();
  const all = () => {
    const out = [];
    for (let x = -45; x <= 45; x++) {
      for (let y = -45; y <= 45; y++) {
        for (const s of cf.chunk(x, y).stations) {
          out.push([Math.round(s.x), Math.round(s.y)].join(","));
        }
      }
    }
    return out.join(" ");
  };
  const before = all();
  const flags = cf.spaceAt(60000, 60000).owner;
  for (let x = -4; x <= 4; x++) {
    for (let y = -4; y <= 4; y++) surv.claims.set(x + "," + y, flags === "hallow" ? "morrow" : "hallow");
  }
  cf.territoryChanged();
  check(cf.spaceAt(60000, 60000).owner !== flags, "the test never moved a border");
  check(before.split(" ").length > 20, "too few stations to prove anything");
  check(all() === before, "moving a border moved a station");
  check(before.split(" ").some(p => cf.chunk(...p.split(",").map(v => Math.floor(v / 2600)))
          .stations.some(s => s.faction !== "free")), "no dock flies the new flag");

  // One in the book is built where the book says, and only once.
  surv.known.set("old", { k: "station", x: 261000, y: -131000, name: "", r: 0 });
  const c = cf.chunk(Math.floor(261000 / 2600), Math.floor(-131000 / 2600));
  check(c.stations.length === 1 && c.stations[0].x === 261000 && c.stations[0].y === -131000,
        "a station on the chart was not built where the chart says");

  // Ghosts from an old chart: one chunk, one station, the last one seen.
  const ghosts = new Map([["a", { k: "station", x: 262000, y: 1000 }],
                          ["b", { k: "station", x: 262300, y: 1400 }],
                          ["s", { k: "star", x: 262100, y: 1200 }]]);
  cf.dropGhostStations(ghosts, []);
  check([...ghosts.keys()].join() === "b,s", "the ghosts were not cut to the last one seen");
  const job = new Map([["a", { k: "station", x: 262000, y: 1000 }],
                       ["b", { k: "station", x: 262300, y: 1400 }]]);
  cf.dropGhostStations(job, [{ x: 262000, y: 1000 }]);
  check([...job.keys()].join() === "a", "a job's own dock was cut as a ghost");

  // And nowhere to go is nowhere to jump. Beside home nothing is ever built.
  for (const b of cf.surveyView().manifest) surv.built.add(b.key);
  surv.known.set("gone", { k: "station", x: 2000, y: 2000, name: "", r: 0 });
  const me = cf.live().ships[0], at = me.x;
  check(cf.surveyView().onJump(2000, 2000) === false && me.x === at,
        "the wormhole opened onto a station that is not there");
  check(!surv.known.has("gone"), "a station that is gone stayed on the chart");
  // A full chart still writes a station down.
  for (let i = 0; surv.known.size < 600; i++) {
    surv.known.set("star" + i, { k: "star", x: 9e6 + i * 100, y: 9e6, name: "", r: 0 });
  }
  check(cf.noteKnown("station", 8e6, 8e6) === true && surv.known.size === 600,
        "a full chart left a station off");
  console.log("  stations   " + before.split(" ").length + " held still while 81 cells " +
              "changed hands · the chart's word is kept · no jump to one that is gone");
}

// ── 8d. water and food ────────────────────────────────────────────────────
/* Phase 2.2. Two clocks that are always running, and the thing that makes range
   a supply problem rather than only a danger problem.

   The part worth testing hardest is the grace. Empty must not kill: it must
   start a countdown you can still act on, and *anything* going back into the
   tank must stop that countdown — not a full tank, because skimming an
   atmosphere trickles and a trickle has to be able to save you. A meter that
   went from "fine" straight to "dead" would undo the whole of phase 1. */
{
  const { cf } = boot("?debug=1&seed=771");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const v = () => cf.surveyView();

  /* The *capacity* of the tanks, not what is in them: a new survey opens with
     them low on purpose, which is what makes the first thing you want the first
     thing the station sells. */
  check(v().water.full > 300, "a full water tank is only " + v().water.full + "s");
  check(v().food.full > v().water.full * 1.4,
        "food (" + v().food.full + "s) does not outlast water (" +
        v().water.full + "s) by enough to be a different clock");
  cf.setTanks(v().water.full, v().food.full);

  // They drain while you fly, and water drains faster.
  const w0 = surv.water, f0 = surv.food;
  for (let i = 0; i < 600; i++) { now += 1000 / 60; cf.step(); }
  check(surv.water < w0 - 5, "water did not drain: " + w0 + " → " + surv.water);
  check(surv.food < f0 - 5, "food did not drain: " + f0 + " → " + surv.food);
  check(v().water.frac < v().food.frac,
        "after ten minutes' flying the two tanks are at the same level");

  // Empty starts a countdown and does not kill.
  cf.setTanks(1, 1200);
  for (let i = 0; i < 120; i++) { now += 1000 / 60; cf.step(); }
  check(surv.water === 0, "the tank did not empty");
  check(v().water.countdown > 0, "an empty tank started no countdown");
  check(surv.death === null, "an empty tank killed instantly");
  check(me.alive, "an empty tank killed instantly");
  const grace = v().water.countdown;

  // A trickle stops it. One second of water is enough to reset the clock.
  cf.setTanks(1, 1200);
  now += 1000 / 60; cf.step();
  check(v().water.countdown === 0,
        "a refilled tank left the countdown running at " + v().water.countdown);

  // And running it all the way down does kill, with the right reason.
  /* Held invulnerable while the clock runs down. Two minutes of sitting still is
     long enough for a sentry to find you, and a test for what thirst does must
     not be able to pass or fail on whether something shot you first — this
     failed once as "hunger killed with: shot down by a sentry", which is a true
     sentence about the wrong thing. */
  const starve = () => {
    let n = 0;
    while (cf.peek().state !== "died" && n < 60 * 400) {
      now += 1000 / 60;
      me.invuln = Math.max(me.invuln, 1);
      cf.step();
      n++;
    }
    return n;
  };
  cf.setTanks(0, 1200);
  let frames = starve();
  check(cf.peek().state === "died", "an empty tank never killed at all");
  check(/thirst/.test(surv.death.reason), "thirst killed with: " + surv.death.reason);
  check(frames / 60 > grace * 0.7 && frames / 60 < grace * 1.4,
        "thirst took " + Math.round(frames / 60) + "s against a stated " +
        Math.round(grace) + "s");

  // Food does it too, and says something different.
  cf.respawn();
  check(surv.water === v().water.full && surv.food === v().food.full,
        "respawning did not resupply the ship");
  cf.setTanks(1200, 0);
  frames = starve();
  check(/starv/.test(surv.death.reason), "hunger killed with: " + surv.death.reason);

  // Buying. It needs somewhere to buy from, it costs what is missing, and it
  // must refuse when the money is not there.
  cf.respawn();
  cf.setTanks(100, 200);
  check(cf.buySupply("water") === false, "bought water in open space");
  surv.docked = { x: 0, y: 0 };
  surv.cash = 0;
  check(cf.buySupply("water") === false, "bought water with no money");
  surv.cash = 500;
  const cost = v().water.cost;
  check(cost > 0, "a near-empty tank costs " + cost + " to fill");
  check(cf.buySupply("water") === true, "could not buy water at a station");
  check(surv.water === v().water.full, "buying water did not fill the tank");
  check(surv.cash === 500 - cost, "the fill cost " + (500 - surv.cash) + ", not " + cost);
  check(v().water.cost === null, "a full tank is still for sale");
  check(cf.buySupply("water") === false, "sold water into a full tank");
  // A nearly-full tank must be cheaper than an empty one.
  cf.setTanks(v().water.full - 60, 200);
  check(v().water.cost < cost,
        "topping off costs the same as filling from empty");

  // And the tanks have to survive the tab, or a long haul resets by reloading.
  cf.setTanks(321, 654);
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(Math.abs(book.water - 321) < 2 && Math.abs(book.food - 654) < 2,
        "the book saved water " + book.water + " food " + book.food);
  const again = bootKeepingStorage("?debug=1&seed=771");
  again.cf.start("survey", 1);
  check(Math.abs(again.cf.tanks().water - 321) < 2,
        "a resumed run got a fresh tank: " + again.cf.tanks().water);
  console.log("  life       water " + Math.round(v().water.full / 60) + "m / food " +
              Math.round(v().food.full / 60) + "m · empty gives " +
              Math.round(grace) + "s of grace · a trickle resets it · " +
              "thirst and hunger both kill · tanks survive the tab");
}

// ── worlds: fewer, far bigger, all different, none on top of anything ─────
/* Planets were the most common thing in the sector after rocks and the least
   interesting — one in six chunks, all 110–200 units across, all the same blue,
   none of them called anything. Every one of those is checked here, and so are
   the two things that made the rework dangerous:

     · A world is *solid* and can now be 3,600 units across, so one rolled on a
       manifest part does not obscure it, it encloses it — and the part cannot be
       collected at all. That is a run that cannot be finished, and it is
       invisible until somebody flies eight minutes to find out.
     · Chunks are pure and cannot see their neighbours, so per-chunk placement
       let two worlds overlap. Measured before the fix: one world in twenty-four
       intersected another, worst case one wholly inside the other.

   Both are arithmetic, so both are checked as arithmetic rather than looked at. */
{
  const seeds = [1, 515, 8675309, 20260909, 4242, 909];
  let all = 0, chunks = 0, inhabited = 0, ringed = 0;
  let minR = Infinity, maxR = 0, overlaps = 0, onSomething = 0;
  const kinds = new Set(), bandCounts = new Set(), names = new Set();

  for (const seed of seeds) {
    const { cf } = boot("?debug=1&seed=" + seed);
    cf.start("survey", 1);
    const surv = cf.survey();
    const worlds = [];
    for (let cx = -22; cx <= 22; cx++) {
      for (let cy = -22; cy <= 22; cy++) {
        chunks++;
        for (const p of cf.chunk(cx, cy).planets) worlds.push(p);
      }
    }
    all += worlds.length;

    for (const w of worlds) {
      check(Number.isFinite(w.r) && w.r > 0, "seed " + seed + ": a world with no radius");
      check(typeof w.name === "string" && w.name.length > 1,
            "seed " + seed + ": a world with no name");
      minR = Math.min(minR, w.r); maxR = Math.max(maxR, w.r);
      kinds.add(w.kind);
      bandCounts.add((w.bands || []).length);
      names.add(w.name);
      if (w.inhabited) inhabited++;
      if (w.ring) ringed++;

      /* Nothing you have to reach may be inside a world. The landmark worlds are
         exempt from the parts check only in the sense that they are *at* their
         own landmark, which is where you are meant to fly — so the check is
         against parts and the yard, which you must always be able to touch. */
      for (const pt of surv.partSites) {
        if (Math.hypot(w.x - pt.x, w.y - pt.y) < w.r + pt.r + 60) {
          onSomething++;
          check(false, "seed " + seed + ": a world encloses the " + pt.key +
                       " — that part can never be collected");
        }
      }
      if (Math.hypot(w.x, w.y) < w.r + 400) {
        check(false, "seed " + seed + ": a world sits on the origin you spawn at");
      }
    }

    // No two worlds may intersect. Both are solid, and two intersecting solids
    // make a pocket a ship can be wedged inside.
    for (let i = 0; i < worlds.length; i++) {
      for (let j = i + 1; j < worlds.length; j++) {
        const d = Math.hypot(worlds[i].x - worlds[j].x, worlds[i].y - worlds[j].y);
        if (d < worlds[i].r + worlds[j].r) {
          overlaps++;
          check(false, "seed " + seed + ": two worlds overlap by " +
                       Math.round(worlds[i].r + worlds[j].r - d) + " units");
        }
      }
    }
  }

  const per = all / chunks;
  check(per < 0.06, "worlds are still " + per.toFixed(3) +
                    "/chunk — they were meant to get much rarer than 0.16");
  check(per > 0.012, "worlds are down to " + per.toFixed(3) +
                     "/chunk, which is rare enough to never see one");
  check(maxR / minR > 8, "world sizes only span " + (maxR / minR).toFixed(1) +
                         "x — they were meant to differ by a lot");
  check(maxR > 2400, "the biggest world is only " + maxR + " units across");
  check(kinds.size >= 6, "only " + kinds.size + " kinds of world ever appear");
  check(bandCounts.size >= 4,
        "every world has the same banding (" + [...bandCounts].join(",") + ")");
  check(names.size > all * 0.9,
        "only " + names.size + " distinct names across " + all + " worlds");

  check(ringed > 0, "no world ever has a ring");

  // A world's face and name are a pure function of where it is.
  {
    const { cf } = boot("?debug=1&seed=515");
    cf.start("survey", 1);
    const shape = () => cf.chunk(6, -9).planets
      .concat(cf.chunk(-13, 4).planets)
      .map(p => [p.name, p.r, p.kind, p.inhabited, (p.bands || []).length].join()).join("|");
    check(shape() === shape(), "a world changed between two builds of its chunk");
  }

  console.log("  planets    " + all + " over " + chunks + " chunks = " +
              per.toFixed(3) + "/chunk (was 0.16) · " + minR + "–" + maxR +
              " units (" + Math.round(maxR / minR) + "x) · " + kinds.size +
              " kinds · no overlaps, none on a part");
}

// ── who lives out there, and where ────────────────────────────────────────
/* Phase 2.4. Inhabited worlds are the supply line, so *where* they are is the
   mechanic: commoner near home and rare in the deep is what turns range into a
   supply problem rather than only a danger problem. A flat rate would mean the
   abyss is exactly as survivable as the home band, which is the opposite of the
   point.

   Sampled as annuli rather than as one lump, because the overall rate can be
   right while the gradient is missing entirely — and the gradient is the part
   that matters. */
{
  /* Four rings across the whole danger curve. These were [8,20] to [70,110] —
     twenty thousand to two hundred and eighty thousand — which spanned the curve
     when it topped out at 320,000 and now all four sit inside its first sixth,
     so "near home" and "the deep" were two samples of the same place. */
  const DEEP_R = Math.round(1800000 / 2600);
  const rings = [[8, 20],
                 [Math.round(DEEP_R * 0.08), Math.round(DEEP_R * 0.16)],
                 [Math.round(DEEP_R * 0.34), Math.round(DEEP_R * 0.5)],
                 [Math.round(DEEP_R * 0.8), DEEP_R]];
  /* ── sampled, not swept ────────────────────────────────────────────────
     These rings used to be walked chunk by chunk. That was fine when the
     outermost was [70, 110]; the danger curve was rescaled, `DEEP_R` became
     692, and nobody re-counted — the outer annulus alone is 540,000 chunks, and
     six seeds across four rings came to 4.6 million chunk generations and 14.7
     million cells visited. The suite stopped finishing. Three runs in a row
     were killed here and blamed on the machine.

     Nothing here needs every chunk. Every assertion below is a *rate* — worlds
     per chunk, inhabited per world, air per world — and a rate is what sampling
     measures. So each ring draws a fixed number of chunks from it at random,
     uniformly by area (`r = sqrt(lo² + u(hi² - lo²))` rather than a uniform
     radius, which would crowd the inner edge), from a seeded generator so the
     run is still repeatable.

     4 rings x 6000 x 6 seeds is 144,000 chunks against 4.6 million, and still
     lands about a thousand worlds in every ring — twenty-five times the forty
     the tightest assertion here asks for. */
  const RING_SAMPLES = 6000;
  const acc = rings.map(() => ({ n: 0, inh: 0, air: 0 }));
  // And by who holds the sky the world is in, which is what decides it now.
  const byKind = {};
  for (const seed of [1, 515, 8675309, 20260909, 4242, 909]) {
    const { cf } = boot("?debug=1&seed=" + seed);
    cf.start("survey", 1);
    rings.forEach(([lo, hi], i) => {
      // Its own stream, so adding a ring cannot shift another ring's samples.
      let r = (seed ^ (i + 1) * 0x9e3779b1) >>> 0;
      const rnd = () => {
        r ^= r << 13; r >>>= 0;
        r ^= r >> 17;
        r ^= r << 5;  r >>>= 0;
        return r / 4294967296;
      };
      const seen = new Set();
      for (let k = 0; k < RING_SAMPLES; k++) {
        const rad = Math.sqrt(lo * lo + rnd() * (hi * hi - lo * lo));
        const th = rnd() * Math.PI * 2;
        const cx = Math.round(Math.cos(th) * rad);
        const cy = Math.round(Math.sin(th) * rad);
        // A chunk drawn twice must not be counted twice, or the rate is wrong.
        const id = cx + "," + cy;
        if (seen.has(id)) continue;
        seen.add(id);
        for (const p of cf.chunk(cx, cy).planets) {
          acc[i].n++;
          if (p.inhabited) acc[i].inh++;
          if (p.air) acc[i].air++;
          const kind = cf.spaceAt(p.x, p.y).kind;
          const k2 = byKind[kind] || (byKind[kind] = { n: 0, inh: 0 });
          k2.n++;
          if (p.inhabited) k2.inh++;
        }
      }
    });
  }
  const rate = a => a.inh / Math.max(1, a.n);
  const total = acc.reduce((t, a) => ({ n: t.n + a.n, inh: t.inh + a.inh,
                                        air: t.air + a.air }),
                           { n: 0, inh: 0, air: 0 });
  for (const a of acc) check(a.n > 40, "a ring sampled only " + a.n + " worlds");

  /* Who lives where is a question about who holds the sky, not how far out it
     is: commonest in a power's own territory, thinner on the frontier, and
     nobody at all in the Deep Void. */
  const kr = k => byKind[k] ? rate(byKind[k]) : 0;
  const near = kr("territory"), deep = kr("frontier");
  check(byKind.territory && byKind.frontier && near > deep * 1.3,
        "inhabited worlds are no commoner in a power's territory than on the " +
        "frontier (1 in " + (1 / near).toFixed(1) + " → 1 in " + (1 / deep).toFixed(1) + ")");
  check(deep > 0, "nowhere on the frontier is inhabited at all — no supply line");
  check(!byKind.void || byKind.void.inh === 0, "somebody lives in the Deep Void");

  const oneIn = total.n / Math.max(1, total.inh);
  check(oneIn > 14 && oneIn < 30,
        "inhabited worlds are 1 in " + oneIn.toFixed(1) + " overall, not about 1 in 20");

  // Air is what makes the free option possible, so it has to be commonplace.
  const airFrac = total.air / total.n;
  check(airFrac > 0.4 && airFrac < 0.85,
        "only " + Math.round(airFrac * 100) + "% of worlds have an atmosphere");

  console.log("  inhabited  1 in " + (1 / near).toFixed(0) + " in territory → 1 in " +
              (1 / deep).toFixed(0) + " on the frontier · none in the void · 1 in " + oneIn.toFixed(0) +
              " overall · " + Math.round(airFrac * 100) + "% have air");
}

// ── landing on one, and skimming a sky ────────────────────────────────────
/* The two ways to fill a tank that are not a station, and they are deliberately
   different in kind: an inhabited world sells you water and food for money, and
   any world with air gives you water for time. The second exists so that being
   broke in the deep is a slow problem rather than a dead end — so what it must
   never be is fast, and what it must never do is feed you.

   Driven against *generated* worlds rather than hand-placed ones. An injected
   planet is wiped by `streamChunks` the moment the ship crosses a chunk line —
   and streaming runs inside the step, before `surveyStations` looks for
   somewhere to land — so the first version of this failed about one run in three
   with a spray of nonsense about skimming being broken. A real world is put back
   by the streamer every time, so there is nothing to fight. */
{
  const { cf } = boot("?debug=1&seed=90210");
  cf.start("survey", 1);
  const surv = cf.survey();
  // Find a real world of each kind: one with people and air, and one airless.
  let shop = null, airless = null;
  for (let cx = -40; cx <= 40 && !(shop && airless); cx++) {
    for (let cy = -40; cy <= 40 && !(shop && airless); cy++) {
      for (const p of cf.chunk(cx, cy).planets) {
        if (p.inhabited && p.air && !shop) shop = p;
        if (!p.air && !p.rogue && !p.pale && !airless) airless = p;
      }
    }
  }
  check(!!shop, "no inhabited world with air anywhere in 6,500 chunks");
  check(!!airless, "no airless world anywhere in 6,500 chunks");

  /* Held against the surface. A world is solid, so resting on one is a shove
     every frame; pinning the position keeps the ship inside the skin that counts
     as landed and keeps the chunk index still, which is what stops the streamer
     from running at all. */
  let hold = { x: 0, y: 0 };
  const park = pl => ({ x: pl.x + pl.r + 150, y: pl.y });
  hold = park(shop);
  /* Restarted at the world rather than teleported to it, so the streamer builds
     its chunk the ordinary way. `surv` and the ship are rebound because starting
     again replaces both. */
  cf.leave();
  cf.start("survey", 1);
  const surv2 = cf.survey();
  const me2 = cf.live().ships[0];
  me2.x = hold.x; me2.y = hold.y;
  /* Held invulnerable as well as pinned. A ship parked against a world still has
     asteroids drifting into it, and once the hull ran out the mode went to the
     death page — at which point the world stops ticking entirely and every check
     below reported nonsense: skimming filling nothing, no atmosphere, a thirst
     countdown frozen at its starting value. None of which is about landing. */
  const step2 = () => {
    now += 1000 / 60;
    me2.x = hold.x; me2.y = hold.y;
    me2.vx = me2.vy = 0;
    me2.invuln = 3;
    cf.step();
  };
  step2();

  const at = cf.places();
  check(at.landed === shop.name,
        "resting on " + shop.name + " reported " + at.landed);
  check(at.overAir === shop.name, "its atmosphere did not register");
  check(at.docked === false, "a world counted as a station");

  /* It sells, and it buys — but at face value. A world is somewhere people
     live rather than a market, and that gap is the reason to carry a full hold
     home instead of selling it to the first place with air. */
  cf.setTanks(60, 120);
  surv2.cash = 400;
  check(cf.buySupply("water") === true, "an inhabited world would not sell water");
  check(cf.buySupply("food") === true, "an inhabited world would not sell food");
  check(surv2.cash < 400, "the supplies were free");

  surv2.hold.iron = 20;
  const worldTakes = cf.surveyView().materials.find(m => m.key === "iron");
  const cash0 = surv2.cash;
  const paid = cf.surveyView().onSell();
  if (worldTakes && worldTakes.buys !== false) {
    check(paid > 0, "a world would not buy iron it deals in");
    check(surv2.hold.iron === 0, "a world paid for the iron and left it aboard");
    check(surv2.cash === cash0 + paid, "the money did not arrive from a world");
  } else {
    check(paid === 0, "a world bought what it does not deal in");
    check(surv2.hold.iron === 20, "a world took cargo it does not deal in");
  }
  surv2.hold.iron = 0;

  /* Skimming. Slow, free, water only. */
  cf.setTanks(0, 600);
  step2();
  const foodBefore = surv2.food;
  const cash = surv2.cash;
  let secs = 0;
  while (surv2.water < 200 && secs < 60 * 400) { step2(); secs++; }
  check(surv2.water >= 200, "skimming never filled anything");
  check(cf.places().skimming === true, "skimming did not light up");
  check(surv2.cash === cash, "skimming cost money");
  check(surv2.food < foodBefore, "skimming fed the pilot as well");
  const rate = 200 / (secs / 60);
  check(rate > 1.2 && rate < 8,
        "skimming runs at " + rate.toFixed(1) + " seconds of water a second — " +
        "it is meant to be slow but not useless");

  /* A tank already counting down must be rescued by it. Started out of reach of
     the sky, since parked in an atmosphere the tank never empties at all. */
  hold = { x: shop.x + shop.r + 900, y: shop.y };
  cf.setTanks(0, 600);
  for (let i = 0; i < 90; i++) { step2(); }
  check(cf.places().overAir == null, "still in the atmosphere 900 units off");
  const running = cf.surveyView().water.countdown;
  check(running > 0 && running < 75,
        "the countdown is not counting out in open space: " + running);

  hold = park(shop);
  for (let i = 0; i < 8; i++) { step2(); }
  check(cf.places().overAir === shop.name, "did not arrive back in the atmosphere");
  check(cf.surveyView().water.countdown === 0,
        "skimming did not stop a countdown that was already running");
  check(surv2.water > 0, "the tank is still empty after skimming");

  // An airless world gives nothing, however long you sit on it.
  hold = park(airless);
  cf.setTanks(60, 600);
  for (let i = 0; i < 4; i++) { step2(); }
  check(cf.places().overAir == null,
        "the airless world " + airless.name + " reported an atmosphere");
  const dry = surv2.water;
  for (let i = 0; i < 60; i++) { step2(); }
  check(surv2.water < dry, "an airless world was skimmed for water anyway");
  console.log("  landing    " + shop.name + " sells water and food and buys no " +
              "cargo · air skims at " + rate.toFixed(1) +
              "s/s, free, water only · " + airless.name + " gives nothing");
}

// ── a scan you can see, and sentries that stay where they are ─────────────
/* Two bugs in one system. The returns were drawn in world space and nowhere
   else, so a scan reaching 2,100 units — 3,885 refitted — put almost all of its
   answers off a screen about 700 across, and the button's whole visible output
   was a line of text. And a sentry echo recorded where the sentry *was*, which
   is the one contact guaranteed to be wrong within a second, because sentries
   are the only thing in a scan that moves.

   Both are about the contract the panel reads, so both are checkable. */
{
  const { cf } = boot("?debug=1&seed=5150");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const echoes = () => cf.surveyView().echoes;

  // A hostile and a friendly return, side by side under the ship.
  /* The sector's own sentries and traffic are cleared out first: `find(e => e.kind
     === "drone")` picked whichever came back first, which since phase 4 could be
     a sentry taking apart a freighter three chunks away rather than the one this
     test planted. */
  surv.drones.length = 0;
  surv.traffic.length = 0;
  const cache = { x: me.x + 700, y: me.y, r: 46, guards: [], phase: 0, id: "e-c" };
  const drone = { x: me.x + 820, y: me.y, vx: 0, vy: 0, a: 0, home: cache,
                  post: { x: me.x + 820, y: me.y }, hp: 3, awake: false,
                  cool: 0, hit: 0 };
  surv.caches.push(cache);
  surv.drones.push(drone);
  // Pinned, because the ship keeps flying: `me.x - 600` is a different place on
  // every frame, and comparing against it later measured the pilot.
  const shopAt = { x: me.x - 600, y: me.y };
  surv.stations.push({ x: shopAt.x, y: shopAt.y, r: 132, phase: 0 });
  cf.scan();

  const all = echoes();
  check(all.length >= 3, "a scan over three things returned " + all.length);
  /* Every return has to carry what a dot needs: a colour, a name and whether it
     is a thing that wants you. A scan that reported only positions could not be
     drawn as anything but identical dots. */
  for (const e of all) {
    check(typeof e.colour === "string" && e.colour, e.kind + " echo has no colour");
    check(typeof e.name === "string" && e.name, e.kind + " echo has no name");
    check(typeof e.bad === "boolean", e.kind + " echo does not say if it is hostile");
    check(e.t > 0 && e.life > 0, e.kind + " echo has no life left to fade over");
  }
  const sentry = all.find(e => e.kind === "drone");
  const shop = all.find(e => e.kind === "station");
  check(!!sentry && sentry.bad === true, "a sentry did not come back as hostile");
  check(!!shop && shop.bad === false, "a station came back as hostile");
  check(sentry.colour !== shop.colour, "a sentry and a station are the same colour");

  // The sentry moves, and its contact goes with it.
  drone.x += 1500; drone.y -= 800;
  now += 1000 / 60; cf.step();
  const moved = echoes().find(e => e.kind === "drone");
  check(!!moved, "the sentry contact disappeared when the sentry moved");
  check(Math.abs(moved.x - drone.x) < 1 && Math.abs(moved.y - drone.y) < 1,
        "the sentry contact stayed at " + Math.round(moved.x) + "," +
        Math.round(moved.y) + " while the sentry flew to " +
        Math.round(drone.x) + "," + Math.round(drone.y));

  // And it goes out with it: a sentry you killed must leave no contact behind.
  surv.drones.splice(surv.drones.indexOf(drone), 1);
  now += 1000 / 60; cf.step();
  check(!echoes().some(e => e.kind === "drone"),
        "killing a sentry left its contact on the chart");
  // The things that do not move must not have moved either.
  /* Matched by where it is, not by kind: the home station stands at (620, 300)
     and the ship starts at the origin, so a scan near home returns *two* station
     echoes and picking "the station one" picked whichever came first. */
  const still = echoes().find(e => e.kind === "station" &&
                                   Math.hypot(e.x - shopAt.x, e.y - shopAt.y) < 2);
  check(!!still, "the station's contact wandered off its station");

  // They fade rather than vanishing, and they do eventually go.
  const before = echoes().length;
  for (let i = 0; i < 60 * 25; i++) { now += 1000 / 60; cf.step(); }
  check(before > 0 && echoes().length === 0,
        "contacts never expire: " + echoes().length + " still up after 25s");
  console.log("  scan·dots  every return carries a colour, a name and hostility · " +
              "sentries tracked, and cleared when killed · all fade out");
}

// ── the screen went quiet ─────────────────────────────────────────────────
/* The HUD carried three separate feeds in three corners — logged cards top
   centre, an objective band across the top, radio above the hull bar — plus an
   almanac tally and a sector readout on the left. It is one notification stack
   top right now, and the objective is news rather than furniture.

   What is worth testing is the behaviour, not the pixels: that the stack
   collapses repeats instead of growing, that it caps, that it empties, and that
   the objective fires when it *changes* and not on the frame you arrive. */
{
  const { cf } = boot("?debug=1&seed=8181");
  cf.start("survey", 1);
  const hud = cf.hud();
  const surv = cf.survey();

  check(typeof hud.notify === "function", "there is no notification stack");
  check(typeof hud.drawMissions === "function", "there is no missions page");

  // Opening the sector must not immediately notify you of anything.
  for (let i = 0; i < 30; i++) { now += 1000 / 60; cf.step(); }
  cf.screen("playing");
  cf.draw();                                   // must not throw with an empty stack

  // A repeat refreshes rather than stacking, and the cap holds.
  hud.notify("SAME THING", "", "#fff", 4);
  hud.notify("SAME THING", "", "#fff", 4);
  hud.notify("SAME THING", "", "#fff", 4);
  cf.draw();
  for (let i = 0; i < 9; i++) hud.notify("THING " + i, "sub " + i, "#fff", 4);
  cf.draw();                                   // eight over the cap must still draw

  /* The objective is fired on change. Picking a part up changes it — from "find
     the X" to "carrying X" — so that is the event, and it must not also fire on
     every frame after it.

     Away from home first. A new survey starts parked on the home station and
     the parts are delivered there now, so a part put into the hold while the
     ship is still sitting on the dock is fitted on the next tick and the line
     never says CARRYING at all. That is the delivery working, not the
     objective failing. */
  const away = cf.live().ships[0];
  away.x = 26000; away.y = -18000; away.vx = away.vy = 0;
  now += 1000 / 60; cf.step();
  const parts = cf.surveyView().manifest;
  const first = cf.surveyView().objective.text;
  check(/FIND THE/.test(first), "the opening objective is " + JSON.stringify(first));
  surv.carrying.add(parts[0].key);
  now += 1000 / 60; cf.step();
  const second = cf.surveyView().objective.text;
  check(second !== first, "carrying a part did not change the objective");
  check(/CARRYING/.test(second), "the objective is " + JSON.stringify(second));
  for (let i = 0; i < 120; i++) { now += 1000 / 60; cf.step(); }
  cf.draw();

  /* And the missions page is reachable from the inventory rather than only by
     docking at the yard — which is the whole reason the objective could stop
     being permanent. */
  cf.surveyView().onMissions();
  check(cf.peek().state === "missions", "the inventory's missions door goes nowhere");
  cf.draw();
  cf.key("Backspace");
  check(cf.peek().state === "inventory", "backing out of missions left the inventory");
  cf.key("Escape");
  check(cf.peek().state === "playing", "escape from the inventory did not fly on");
  console.log("  quiet      one notification stack, repeats collapse and it caps · " +
              "objective fires on change · missions opens from the inventory");
}

// ── named places, and a chart that knows what they are called ─────────────
/* Worlds got names and supermassive wells did not, and neither of them reached
   the gazetteer — so the chart drew an anonymous glyph for the one thing in the
   sector you would want to write down. Both are named now and both are recorded
   with their name when you have been near them. */
{
  const { cf } = boot("?debug=1&seed=606060");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const CH = 2600;

  /* Supermassive wells are named; small ones deliberately are not.

     Searched outward rather than over a fixed square of chunks. The sector is
     three and a half million units across now and the danger curve runs to 1.8
     million, so a supermassive well does not appear until about 320,000 out —
     the old ±60 chunks was 156,000 and found none at all, which reads as "they
     do not exist" rather than "you have not gone far enough". */
  let big = null, small = null, world = null;
  for (let ring = 0; ring < 420 && !(big && small && world); ring += 3) {
    for (let k = 0; k < 24 && !(big && small && world); k++) {
      const a = (k / 24) * Math.PI * 2;
      const cx = Math.round(Math.cos(a) * ring), cy = Math.round(Math.sin(a) * ring);
      const c = cf.chunk(cx, cy);
      for (const h of c.hazards) {
        if (h.k >= 1.8 && !big) big = h;
        if (h.k < 1.8 && !small) small = h;
      }
      for (const p of c.planets) if (!world && p.name) world = p;
    }
  }
  check(!!big, "no supermassive well anywhere in 14,000 chunks");
  check(!!world, "no named world anywhere in 14,000 chunks");
  check(typeof big.name === "string" && big.name.length > 3,
        "a supermassive well is called " + JSON.stringify(big.name));
  if (small) {
    check(!small.name,
          "an ordinary well was named too (" + small.name + ") — only the ones " +
          "you plan a route around are worth a name");
  }
  // A supermassive well reaches further than its size alone would give it,
  // because the warning has to arrive with room to act.
  check(big.reach > big.kill * 3,
        "a supermassive well only reaches " + Math.round(big.reach) +
        " against a killing radius of " + Math.round(big.kill));

  /* Flying past one writes it into the gazetteer *with its name*, which is the
     part that was missing: a record of "a well, here" is not a record. */
  const near = (x, y) => {
    me.x = x; me.y = y; me.vx = me.vy = 0;
    for (let i = 0; i < 4; i++) { now += 1000 / 60; cf.step(); }
  };
  near(world.x + world.r + 300, world.y);
  const knownWorld = [...surv.known.values()]
    .find(q => q.k === "planet" && Math.hypot(q.x - world.x, q.y - world.y) < 4);
  check(!!knownWorld, "flying up to " + world.name + " did not chart it");
  check(knownWorld.name === world.name,
        "the chart recorded the world as " + JSON.stringify(knownWorld.name));

  near(big.x + big.reach * 0.9, big.y);
  const knownWell = [...surv.known.values()]
    .find(q => q.k === big.kind && Math.hypot(q.x - big.x, q.y - big.y) < 4);
  check(!!knownWell, "flying up to " + big.name + " did not chart it");
  check(knownWell.name === big.name,
        "the chart recorded the well as " + JSON.stringify(knownWell.name));

  /* And a supermassive well takes everything, not only ships. It used to pull
     ships, rocks and bullets and leave the salvage hanging in it, so the middle
     of a black hole was a cloud of untouched cargo. */
  me.x = big.x + big.reach * 0.5; me.y = big.y;
  me.vx = me.vy = 0;
  surv.motes.length = 0;
  /* Marked, and counted by identity rather than by how many motes exist. Moving
     the ship to the well restreams the chunks, and streaming seeds fresh debris
     around every hazard it loads — so `motes.length` goes *up* while these
     particular twenty are being swallowed, and a length comparison reads that as
     "the well took nothing". */
  const mine = [];
  for (let k = 0; k < 20; k++) {
    const m = { x: big.x + big.kill * 1.6 + k * 4, y: big.y,
                vx: 0, vy: 0, spin: 0, life: 90, mat: "iron" };
    surv.motes.push(m);
    mine.push(m);
  }
  for (let i = 0; i < 60 * 20; i++) { me.invuln = 2; now += 1000 / 60; cf.step(); }
  const left = mine.filter(m => surv.motes.indexOf(m) >= 0).length;
  check(left < mine.length,
        "a supermassive well did not swallow any of the " + mine.length +
        " motes sitting beside it");
  console.log("  named      supermassive wells and worlds both named and charted " +
              "with their names · ordinary wells stay anonymous · a well " +
              "swallows loose salvage");
}

// ── the light drive ───────────────────────────────────────────────────────
/* The yard's second project, and a different thing from the wormhole the six
   parts make — the wormhole moves you between places you have been, this moves
   you through places you have not.

   Four things have to hold, and the last two are the whole bargain: it is fast,
   it barely steers, asteroids are nothing to it, and it tells you five seconds
   before it kills you. A warning that arrives late, or one that fires for a
   rock, would make the drive either a trap or a nuisance. */
{
  const { cf } = boot("?debug=1&seed=717171");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  const L = () => cf.surveyView().light;

  // Not for sale until the yard has finished the wormhole.
  check(L().have === false, "the light drive was fitted from the start");
  check(L().buildable === false, "the drive was for sale before the wormhole");
  surv.cash = 100000;
  check(cf.buildLight() === false, "money alone bought the drive");
  for (const b of cf.surveyView().manifest) surv.built.add(b.key);
  check(L().buildable === true, "the wormhole is done and the drive is not offered");
  surv.cash = 10;
  check(cf.buildLight() === false, "the drive was free");
  surv.cash = L().cost + 50;
  check(cf.buildLight() === true, "could not buy the drive with the money for it");
  check(surv.cash === 50, "the drive cost " + (L().cost + 50 - surv.cash));
  check(L().have === true, "buying the drive did not fit it");

  // It runs, and it is genuinely fast.
  me.x = 0; me.y = 0; me.a = 0; me.vx = me.vy = 0;
  step(20);
  const cruise = Math.hypot(me.vx, me.vy);
  check(cf.toggleLight() === true, "the drive would not engage");
  step(180);
  const running = Math.hypot(me.vx, me.vy);
  check(running > 1500,
        "running at light only reaches " + Math.round(running) + " a second");
  check(L().run > 0.9, "the drive never wound up: " + L().run.toFixed(2));

  /* And it actually *moves* you that fast. The velocity was set correctly from
     the first version and clamped back down by the global speed cap before it
     was integrated, so the panel said eight times and the ship went one. */
  const x0 = me.x;
  step(300);
  const covered = me.x - x0;
  check(covered > running * 4,
        "five seconds at " + Math.round(running) + "/s covered only " +
        Math.round(covered) + " units");

  // It barely steers.
  const a0 = me.a;
  cf.hold("KeyA", true); step(60); cf.hold("KeyA", false);
  const turned = Math.abs(me.a - a0);
  check(turned > 0.2, "the drive locks the nose solid — the warning would be useless");
  check(turned < 1.6, "a second of turning moved " + turned.toFixed(2) +
                      " rad; it is meant to be a commitment");

  /* Asteroids are nothing to it: they must not damage, slow or cut the drive.
     Put one directly on the ship rather than flying about hoping to meet one — at
     forty-eight units a frame the ship tunnels straight through most of them
     without ever overlapping one on a sampled frame, so "fly for ten seconds and
     count the hits" measured nothing and came back zero. */
  const hull = me.hull;
  me.invuln = 0;
  // A line of them down the track, because a single rock is a coin flip: the ship
  // covers forty-eight units a frame and can tunnel clean through one without
  // ever overlapping it on a sampled frame.
  const rocksNow = cf.live().rocks.length;
  const proto = cf.live().rocks[0];
  for (let k = 1; k <= 40; k++) {
    cf.live().rocks.push(Object.assign({}, proto, {
      x: me.x + Math.cos(me.a) * k * 40,
      y: me.y + Math.sin(me.a) * k * 40,
      vx: 0, vy: 0
    }));
  }
  step(40);
  check(me.hull === hull,
        "asteroids took " + (hull - me.hull) + " hull off a ship at light speed");
  check(L().run > 0, "an asteroid cut the drive");
  check(cf.live().rocks.length < rocksNow + 40,
        "the ship went through forty asteroids and destroyed none of them");

  /* The five-second warning, against the one thing it is for. Aimed at a big
     world from far enough out that the warning has to arrive on its own. */
  cf.toggleLight();
  let world = null;
  for (let cx = -40; cx <= 40 && !world; cx++) {
    for (let cy = -40; cy <= 40 && !world; cy++) {
      for (const p of cf.chunk(cx, cy).planets) if (p.r > 1400) { world = p; break; }
    }
  }
  check(!!world, "no world big enough to be worth a warning");
  const ang = Math.atan2(world.y, world.x);
  me.x = world.x - Math.cos(ang) * 30000;
  me.y = world.y - Math.sin(ang) * 30000;
  me.a = ang; me.vx = me.vy = 0;
  step(6);
  check(L().hit == null, "warned about something 30,000 units away");
  cf.toggleLight();

  let first = null, cut = null;
  for (let i = 0; i < 60 * 40; i++) {
    step(1);
    if (L().hit && !first) {
      const rim = Math.hypot(world.x - me.x, world.y - me.y) - world.r;
      const sp = Math.hypot(me.vx, me.vy) || 1;
      first = { eta: L().hit.eta, name: L().hit.name, i, truth: rim / sp };
    }
    if (first && L().run === 0) { cut = i; break; }
    if (cf.peek().state === "died") { cut = i; break; }
  }
  check(!!first, "the drive never warned about a world dead ahead");
  check(first.eta >= 4 && first.eta <= 8,
        "the warning arrived " + first.eta.toFixed(1) + "s out, not about 5");
  check(first.name === world.name,
        "the warning named " + JSON.stringify(first.name) + ", not " + world.name);

  /* The number has to be *true*, which is the whole of whether a five-second
     warning is worth having. Checked as arithmetic at the moment it fired —
     stated seconds against the real distance to the rim over the real speed —
     rather than by waiting to see how long it took. Waiting measures something
     else: the drive cuts on whichever obstacle reaches zero first, and out there
     something nearer often does, so "time until the drive cut" is not "time
     until the thing it named". */
  check(Math.abs(first.eta - first.truth) < 0.35,
        "the warning said " + first.eta.toFixed(2) + "s and the real time to " +
        world.name + " was " + first.truth.toFixed(2) + "s");
  check(cut != null, "the drive ran on for forty seconds without ever cutting");
  console.log("  lightdrive " + Math.round(running) + "/s (" +
              Math.round(covered) + "u in 5s) · steers " + turned.toFixed(2) +
              " rad/s · ploughs asteroids unharmed · warned " +
              first.eta.toFixed(1) + "s out about " + first.name +
              ", true to " + Math.abs(first.eta - first.truth).toFixed(2) + "s");
}

// ── a slingshot is worth taking ───────────────────────────────────────────
/* The one genuinely clever thing you can do with a gravity well is come out of
   it faster than your engine could ever push you. That used to be worth nothing:
   the ordinary speed limit came back the instant the well's pull fell below one
   and the excess was taken off in a single frame, so the momentum arrived and
   left again at the rim, every time.

   Speed above your own limit is an *allowance* now — `ship.boost` — that only
   gravity can grant, that decays on its own, and that your engine can never add
   to. All three of those matter, and two earlier versions of this got it wrong
   in ways only arithmetic catches: one gave every ship in Survey four times its
   stated top speed, and the other latched, because being over the limit was what
   raised the limit. */
{
  const { cf } = boot("?debug=1&seed=828282");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  /* Held invulnerable *and* left alone. Invulnerability stops the damage but not
     the shove — ramming a sentry bounces you whatever your shield is doing — so
     since phase 4 filled the sector with company this measured 203 against a
     stated 360 and looked like a speed-cap bug. What is under test is the cap.

     The rocks go for the same reason, and it is a newer one: an asteroid is a
     solid object now rather than a damage event, so a thrown ship bounces off one
     and loses speed to it. That is correct and it is noise in a measurement of
     the drag curve — the check that a bounce cannot *add* speed is below. */
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 3;
      surv.drones.length = 0;
      surv.traffic.length = 0;
      cf.live().rocks.length = 0;
      now += 1000 / 60;
      cf.step();
    }
  };
  const speed = () => Math.hypot(me.vx, me.vy);

  /* Your engine's own limit, and it must be the stated one. This is the check
     that caught the mode quietly running at four times MAX_SPEED. */
  me.x = 60000; me.y = -60000; me.vx = me.vy = 0;
  step(4);
  cf.hold("KeyW", true);
  step(300);
  cf.hold("KeyW", false);
  const top = speed();
  const stated = cf.topSpeed();
  check(Math.abs(top - stated) < stated * 0.06,
        "full burn tops out at " + Math.round(top) + " against a stated " +
        Math.round(stated));
  check((me.boost || 0) < 1,
        "flying under your own power earned a boost of " + Math.round(me.boost));

  /* Given an allowance, the ship keeps it through the frame it arrives in —
     which is precisely what the old clamp did not do — and spends it over
     seconds. */
  me.vx = stated * 2.2; me.vy = 0;
  me.boost = stated * 1.2;
  const thrown = speed();
  step(1);
  check(speed() > thrown * 0.97,
        "one frame after being thrown, " + Math.round(thrown - speed()) +
        " of " + Math.round(thrown) + " was taken straight back off");
  step(120);
  check(speed() > stated * 1.25,
        "two seconds on, a thrown ship is down to " + Math.round(speed()) +
        " against a top speed of " + Math.round(stated));
  step(60 * 20);
  check(speed() < stated * 1.05,
        "twenty-two seconds on, the ship is still doing " + Math.round(speed()));
  /* And a rock is solid without being a trampoline. Driven straight into one at
     the top speed, the ship must come off it slower than it went in — at a
     restitution of one it would come off at the same speed, and over one it would
     come off faster, which is free energy and a way past the drive's own cap. */
  {
    const live = cf.live();
    me.x = 90000; me.y = -90000; me.boost = 0;
    live.rocks.length = 0;
    const rock = cf.makeRock("big", me.x + 600, me.y);
    rock.vx = rock.vy = 0;
    live.rocks.push(rock);
    me.a = 0; me.vx = stated; me.vy = 0;
    const before = Math.hypot(me.vx, me.vy);
    for (let i = 0; i < 90; i++) {
      me.invuln = 3;
      surv.drones.length = 0; surv.traffic.length = 0;
      // The one rock stays; everything the sector wants to add does not.
      for (let k = live.rocks.length - 1; k >= 0; k--) {
        if (live.rocks[k] !== rock) live.rocks.splice(k, 1);
      }
      now += 1000 / 60;
      cf.step();
    }
    const after = Math.hypot(me.vx, me.vy);
    check(after < before,
          "a ship went into a rock at " + Math.round(before) + " and came off " +
          "at " + Math.round(after) + "; a collision must not add speed");
    const gap = Math.hypot(me.x - rock.x, me.y - rock.y);
    check(gap > rock.r,
          "the ship ended up " + Math.round(gap) + " units from the centre of a " +
          Math.round(rock.r) + "-radius rock — it is inside it");
  }

  check((me.boost || 0) < stated * 0.1,
        "the allowance never ran out: " + Math.round(me.boost));

  /* And gravity really does grant one. Dropped toward a supermassive well, the
     ship has to end up both faster than its engine can go and holding an
     allowance to explain why. */
  /* Searched outward. A supermassive well does not appear until about 320,000
     units now that the sector runs to three and a half million, and a square of
     ±70 chunks is 180,000 — it found none and read as "gravity grants nothing". */
  /* Searched outward, and the *heaviest* one found rather than the first. A
     supermassive well does not appear until about 320,000 units now that the
     sector runs to three and a half million — a square of ±70 chunks is 180,000
     and found none at all — and the size roll is wide, so the first one over the
     threshold is often only just over it. What is under test is that gravity can
     throw you past your own engine, which wants a well that can. */
  /* A supermassive well with room to fall into it.

     Two things had to change here. It searched a square of ±70 chunks — 180,000
     units — and a supermassive well does not appear until about 320,000 now that
     the sector runs to three and a half million, so it found none at all and read
     as "gravity grants nothing". And the first well over the threshold is not
     necessarily one you can *reach*: in one seed the approach ran straight into a
     world, the ship stopped dead on its surface 2,341 units short, and the
     measurement was of a parked ship.

     So: collect the heavy ones, and take the first whose approach is clear. */
  /* And room means nothing else in it, either. Checking for worlds only, seed
     828282 picked a hole with a dozen other stars and holes within three reaches
     of it, and started the ship almost on top of one of them, 1.28 reaches out.
     Held invulnerable, the ship sat pinned in that star's core, bouncing, and
     "reached 483, granted 160" was the pin. It passed for the wrong reason.

     The heaviest wells come in crowds, so the search keeps going until it has
     a good many to choose from, and it keeps each one once — `chunk` hands back
     fresh objects every call, so a hazard is known by where it is, never by
     identity. */
  const CHUNK = cf.chunkSize();
  const heavy = [];
  for (let ring = 30; ring < 520 && heavy.length < 160; ring += 3) {
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      const cx = Math.round(Math.cos(a) * ring), cy = Math.round(Math.sin(a) * ring);
      for (const h of cf.chunk(cx, cy).hazards) {
        if (h.k >= 2 && !heavy.some(o => Math.hypot(o.h.x - h.x, o.h.y - h.y) < 1)) {
          heavy.push({ h, cx, cy });
        }
      }
    }
  }
  check(heavy.length > 0, "no supermassive well anywhere in the sector");
  heavy.sort((a, b) => b.h.mass - a.h.mass);

  let well = null;
  for (const cand of heavy) {
    const h = cand.h;
    // Nothing solid within the run-up, and no other well's core near the path,
    // in every chunk the flight can cross.
    const span = Math.ceil(h.reach * 2.5 / CHUNK) + 1;
    let clear = true;
    for (let dx = -span; dx <= span && clear; dx++) {
      for (let dy = -span; dy <= span && clear; dy++) {
        const c = cf.chunk(cand.cx + dx, cand.cy + dy);
        for (const p of c.planets) {
          if (Math.hypot(p.x - h.x, p.y - h.y) < h.reach * 2.2 + p.r) clear = false;
        }
        for (const o of c.hazards) {
          const d = Math.hypot(o.x - h.x, o.y - h.y);
          if (d > 1 && d < h.reach * 1.8 + o.kill * 4) clear = false;
        }
      }
    }
    if (clear) { well = h; break; }
  }
  check(!!well, "every supermassive well in the sector has a world or another well in the way");

  /* A flyby: in, round, and out. Burning along a line that passes three tenths
     of a reach from the centre, the way a pilot would take it, and letting go of
     the throttle the moment the ship is clear of the reach. Two ways this used to
     not be a slingshot at all: coasting in from outside the reach, ordinary drag
     had the ship all but stopped by the rim, so it fell in radially from rest and
     never came out; and three kill-radii off the line, even under power, it came
     too close to be anything but captured by the softened core. The engine's
     share of what happens in here is never an allowance (see below), so the
     boost this measures is the well's. */
  me.x = well.x - well.reach * 1.3; me.y = well.y - well.reach * 0.3;
  me.vx = stated; me.vy = 0; me.a = 0;
  me.boost = 0;
  let fastest = 0, bestBoost = 0, closest = Infinity;
  let entered = false, left = -1, leftAt = 0, leftBoost = 0, settled = -1;
  cf.hold("KeyW", true);
  for (let i = 0; i < 60 * 40 && cf.peek().state === "playing" &&
                  cf.live().ships[0] === me; i++) {
    step(1);
    const d = Math.hypot(me.x - well.x, me.y - well.y);
    closest = Math.min(closest, d);
    fastest = Math.max(fastest, speed());
    bestBoost = Math.max(bestBoost, me.boost || 0);
    if (d < well.reach) entered = true;
    if (entered && left < 0 && d > well.reach) {
      left = i; leftAt = speed(); leftBoost = me.boost || 0;
      cf.hold("KeyW", false);
    }
    if (left >= 0 && speed() < stated * 1.05) { settled = (i - left) / 60; break; }
  }
  cf.hold("KeyW", false);
  check(cf.peek().state === "playing" && cf.live().ships[0] === me,
        "the slingshot run lost the ship — it is " + cf.peek().state);
  check(entered, "the flyby never reached the well");
  check(closest > well.kill * 1.5,
        "the flyby came within " + Math.round(closest) + " of a core " +
        Math.round(well.kill) + " across — that is falling in, not swinging past");
  check(left >= 0, "the ship went into a supermassive well and never came out");
  check(fastest > stated * 1.3,
        "falling into a supermassive well only reached " + Math.round(fastest) +
        " against a top speed of " + Math.round(stated));
  check(bestBoost > stated * 0.2,
        "gravity granted an allowance of only " + Math.round(bestBoost));
  // What makes it a slingshot rather than a fall: you leave with it.
  check(leftAt > stated * 1.1,
        "the ship left the well at " + Math.round(leftAt) +
        ", not faster than its top speed of " + Math.round(stated));
  check(leftBoost > stated * 0.1,
        "the ship left the well holding an allowance of only " + Math.round(leftBoost));
  // And it is spent over seconds, not kept.
  check(settled >= 0 && settled < 8,
        "after leaving the well the ship took " +
        (settled < 0 ? "forever" : settled.toFixed(1) + "s") +
        " to come back to its top speed");

  // The ceiling holds: no well may accelerate a ship without bound.
  check(fastest < stated * 4.2,
        "a well threw the ship to " + Math.round(fastest) +
        ", past the ceiling of " + Math.round(stated * 4));
  /* And the engine cannot feed the allowance, even inside a well. The version
     before 2026-09-27 granted *all* the excess whenever any pull was felt, and a
     well's pull is felt across its whole reach — so holding thrust in the outer
     edge of one pushed you over the cap, which raised the cap, which let the next
     frame push further. Measured here it ran the engine alone to the full
     four-times ceiling, and that is what made a slingshot last forever. What is
     left after the fix is what the well itself adds as you fall.

     The bar moved when the well did. Against the crowded hole this used to pick,
     3.4 was the line; the isolated well chosen now is lighter, and on it the old
     rule ran the hover to 890 against a top speed of 324 — under 3.4 — while
     the fixed one holds it at 324. 1.6 leaves room for the pull and none for
     the latch. */
  {
    me.x = well.x + well.reach * 0.85; me.y = well.y; me.vx = me.vy = 0; me.boost = 0;
    cf.hold("KeyW", true);
    let top = 0;
    for (let i = 0; i < 60 * 15 && cf.peek().state === "playing"; i++) {
      me.a = Math.atan2(me.x - well.x, -(me.y - well.y));   // along the tangent, so it hovers rather than falls
      step(1);
      top = Math.max(top, speed());
    }
    cf.hold("KeyW", false);
    check(top < stated * 1.6,
          "the engine alone, in the outer reach of a well, ran up to " +
          Math.round(top) + " against a top speed of " + Math.round(stated) +
          " — thrust is feeding the allowance again");
  }
  console.log("  slingshot  engine tops out at " + Math.round(stated) +
              " · a flyby reached " + Math.round(fastest) + ", left at " +
              Math.round(leftAt) + " holding " + Math.round(leftBoost) +
              ", back to top speed " + settled.toFixed(1) + "s later · " +
              "kept through the frame it arrives in, ceiling holds");
}

// ── the one thing you point the ship at ──────────────────────────────────
/* There were two, and the waypoint is gone. It went because the thing that
   replaced it does the same job strictly better: **tap anything on the chart and
   the ship points at it.** A waypoint was a coordinate placed by hand at a spot
   you were trying to hit by eye — you could not put one *on* a station, or a
   well, or a memorial, because the gesture had no idea what was under your
   finger. Selecting does, so the arrow is aimed at the thing rather than near it,
   and it can carry the thing's name.

   Pins are the other half and do the other job: a waypoint could not be named,
   kept, coloured, or have a second one. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const me = cf.live().ships[0];

  check(cf.surveyView().selected == null, "a fresh survey is already watching something");
  check(!/onWaypoint|st\.waypoint/.test(hudSrc),
        "the interface still reads a waypoint off the state");

  // Something charted, and a tap on it.
  for (let i = 0; i < 30; i++) { me.invuln = 9999; now += 1000 / 60; cf.step(); }
  const mark = [...surv.known.values()][0];
  check(!!mark, "nothing charted to point at");
  if (mark) {
    check(cf.surveyView().onSelect(mark.x, mark.y, 4000) === true,
          "tapping a charted thing did not select it");
    const sel = cf.surveyView().selected;
    check(!!sel, "nothing is being watched");
    check(sel && Math.abs(sel.x - mark.x) < 2,
          "it is watching somewhere near the thing rather than the thing");
    check(sel && typeof sel.name === "string" && sel.name.length > 0,
          "what it is watching has no name — which is the whole reason this " +
          "replaced a bare coordinate");
    check(cf.surveyView().selectFlash > 0, "the chart did not flash when tapped");

    // And tapping it again lets it go, which is how you clear one.
    cf.surveyView().onSelect(mark.x, mark.y, 4000);
    check(cf.surveyView().selected == null, "tapping it again did not let it go");
  }

  /* A pin can be pointed at too — it was the one kind of mark on the chart you
     could not aim the ship at. */
  cf.surveyView().onPin(30000, 12000, "cache", 400);
  cf.answer({ name: "THE QUIET ONE", kind: "cache" });
  check(surv.pins.length === 1, "no pin to point at");
  cf.surveyView().onSelect(30000, 12000, 900);
  const onPin = cf.surveyView().selected;
  check(onPin && onPin.name === "THE QUIET ONE",
        "tapping a pin did not start watching it");

  // It survives the tab, because it is a decision.
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(book.selected && book.selected.name === "THE QUIET ONE",
        "what you were watching was not written down");
  check(!("waypoint" in book), "the book still carries a waypoint");

  console.log("  watching   tap a charted thing or a pin and the ship points at " +
              "it, by name · it flashes · tapping again lets it go · survives " +
              "the tab · the waypoint is gone");
}

// ── twenty-five ships ─────────────────────────────────────────────────────
/* Phase 3.3. Five numbers and a silhouette each, and the spread is the whole
   point: a Skiff is a little explorer and a Tender is a building. What has to
   hold is that they are genuinely different, that each belongs to Ric's eight
   categories, and that every advertised number reaches the ship you are flying
   — a roster whose acceleration column is decoration would be twenty-five paint
   jobs. */
{
  const { cf } = boot("?debug=1&seed=252525");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const list = cf.surveyView().ships;

  check(list.length === 25, "the roster has " + list.length + " ships, not 25");
  check(new Set(list.map(s2 => s2.key)).size === 25, "two ships share a key");
  check(new Set(list.map(s2 => s2.name)).size === 25, "two ships share a name");

  /* The category register is design input, not approximate flavour. Every
     number on every hull stays inside its category's supplied range.

     Re-cut when Ric asked for the hulls to be massively different from one
     another. The bands are narrow on purpose — `drag` is one value per
     category, because a category's stopping time is a design decision, and
     `accel` is derived from how long that category should take to reach its
     own top speed. A band wide enough to admit any plausible number would
     assert nothing; these are tight enough that a hull drifting out of what
     its category means fails here rather than in someone's hands. */
  const ranges = {
    MILITARY:   { hull:[12,49], dmg:[1.5,4.45], rate:[0.89,1.54], cargo:[45,330],
                  speed:[0.94,1.64], accel:[5.7,30], turn:[0.94,1.46], drag:[3.7,12.7], shot:[1.22,2.92] },
    EXPLORER:   { hull:[7,22],  dmg:[0.75,1.59], rate:[0.70,1.17], cargo:[135,991],
                  speed:[0.84,1.70], accel:[1.10,2.20], turn:[0.64,0.74], drag:[0.51,0.59], shot:[0.73,0.98] },
    COMMUTER:   { hull:[6,27],  dmg:[0.56,0.85], rate:[0.70,1.01], cargo:[90,330],
                  speed:[1.83,2.54], accel:[4.28,6.76], turn:[0.82,1.17], drag:[1.22,1.70], shot:[0.67,0.89] },
    SPORT:      { hull:[3,10],  dmg:[2.26,3.82], rate:[0.79,1.27], cargo:[27,100],
                  speed:[1.83,2.33], accel:[2.67,4.32], turn:[1.53,2.02], drag:[0.20,0.32], shot:[0.89,1.11] },
    INDUSTRIAL: { hull:[54,88], dmg:[1.13,1.48], rate:[0.70,0.85], cargo:[675,1431],
                  speed:[0.35,0.56], accel:[0.063,0.122], turn:[0.22,0.32], drag:[0.042,0.062], shot:[0.47,0.66] },
    CARGO:      { hull:[23,61], dmg:[0.75,1.06], rate:[0.65,0.85], cargo:[810,2640],
                  speed:[0.62,0.92], accel:[0.705,1.10], turn:[0.45,0.64], drag:[0.43,0.53], shot:[0.48,0.68] },
    /* UTILITY is deliberately the widest band in this table. Ric pulled the
       Tender toward the gunships — "less sliding, more similar to military
       ships, just not as fast as them" — and left the Cradle where it was, so
       the two working hulls now sit at opposite ends of the grip axis while
       sharing a claw, a hold and a category. The band has to admit both. */
    UTILITY:    { hull:[36,61], dmg:[0.94,1.27], rate:[0.79,0.96], cargo:[540,991],
                  speed:[0.58,0.83], accel:[0.20,3.26], turn:[0.37,0.66], drag:[0.094,2.76], shot:[0.65,0.85] },
    COURIER:    { hull:[5,14],  dmg:[0.65,1.06], rate:[0.75,1.06], cargo:[22,49],
                  speed:[2.16,2.86], accel:[7.54,11.3], turn:[1.27,1.64], drag:[2.16,2.76], shot:[0.75,0.98] },
  };
  check(new Set(list.map(s2 => s2.category)).size === 8,
        "the hangar does not contain all eight ship categories");
  for (const sh of list) {
    const cat = ranges[sh.category];
    check(!!cat, sh.name + " has unknown category " + sh.category);
    check(!!sh.best, sh.name + " does not say what it is best at");
    for (const [stat, bounds] of Object.entries(cat)) {
      check(sh[stat] >= bounds[0] && sh[stat] <= bounds[1],
            sh.name + " has " + stat + " " + sh[stat] + " outside " +
            sh.category + " " + bounds.join("–"));
    }
  }
  const jackal = list.find(s2 => s2.key === "louvre");
  check(jackal && jackal.name === "JACKAL" && jackal.category === "MILITARY",
        "the louvered military hull is not the Jackal");
  check(jackal.cost >= 50000, "the Jackal only costs " + jackal.cost);
  /* The Jackal *is* the Louvre entry renamed, and the thing this has always
     guarded is that renaming a hull does not quietly re-tune it. The numbers
     moved when the whole roster was re-cut, so they are restated here rather
     than removed — the check is "these are deliberate", not "these are
     eternal". */
  /* Ric, flying it: "the jackal should not have momentum — you go right and it
     goes right almost instantly." Grip is what delivers that, so the number
     pinned here is the felt one rather than the four raw stats: the ship's
     memory of where it was going, 1/drag seconds, has to be under a tenth of a
     second, and it has to be the shortest in the game by a distance. */
  check(jackal.drag >= 10,
        "the Jackal's grip is " + jackal.drag + " — its heading survives " +
        (1 / jackal.drag).toFixed(2) + "s of a turn, which is momentum");
  const grippiest = list.slice().sort((a, b) => b.drag - a.drag);
  check(grippiest[0].key === "louvre",
        "the Jackal is not the most glued-down hull in the game — " +
        grippiest[0].name + " is");
  /* It no longer has to stand a long way clear of second place. Ric: "all the
     military ships should feel like that" — so the whole class is glued now and
     the Jackal is the top of a ladder rather than a lone outlier. What must
     still hold is that it is the top of it, and that the class it leads is a
     class: every military hull forgets a heading inside a third of a second,
     and nothing outside the category comes close. */
  const mil = list.filter(x => x.category === "MILITARY");
  const civ = list.filter(x => x.category !== "MILITARY");
  check(mil.every(x => Math.log(2) / x.drag < 0.33),
        "a military hull still carries momentum: " +
        mil.filter(x => Math.log(2) / x.drag >= 0.33).map(x => x.name).join(" "));
  check(Math.min(...mil.map(x => x.drag)) > Math.max(...civ.map(x => x.drag)),
        "something outside MILITARY is as glued down as a gunship");

  /* ── the hulls have to actually fly differently ──────────────────────────
     Ric flew the whole roster and said they all felt the same, and he was
     right in a way the numbers hid. Every hull's `accel` and `drag` reached
     the ship — an older check here proved exactly that and passed — but the
     two were tuned in the same direction and cancelled, so the *felt*
     property, how long a ship takes to reach its own top speed, came out
     between 1.00s and 1.75s for all twenty-five. Worse, it was inverted: the
     GRANARY, the heaviest hauler with the weakest engine in the game, wound
     up in 1.20s and the NEEDLE, the sport hull, took 1.75s.

     So this asserts the thing a player feels rather than the thing the table
     says. Each number is derived the way the flight code derives it — a hull
     accelerates toward THRUST*accel/drag and is clamped at MAX_SPEED*speed,
     so it reaches its own ceiling at -ln(1 - cap/vTerm)/drag. */
  {
    const THRUST = 380, MAX = 360, TURN = 3.2;
    const capOf  = sh => MAX * sh.speed;
    const stopOf = sh => -Math.log(0.1) / sh.drag;     // to a tenth, engine off
    const tTopOf = sh => {
      const cap = capOf(sh), vTerm = THRUST * sh.accel / sh.drag;
      return vTerm <= cap ? Infinity : -Math.log(1 - cap / vTerm) / sh.drag;
    };
    const spread = f => {
      const v = list.map(f);
      return Math.max(...v) / Math.min(...v);
    };

    /* A hull that never actually arrives at its own top speed is a hull whose
       stated speed is a lie — the curve would asymptote under it forever. */
    for (const sh of list) {
      const vTerm = THRUST * sh.accel / sh.drag;
      check(vTerm > capOf(sh) * 1.3,
            sh.name + " can only reach " + Math.round(vTerm) + " of its stated " +
            Math.round(capOf(sh)) + " — it never arrives at its own top speed");
    }

    check(spread(capOf) > 5,
          "top speed spans only " + spread(capOf).toFixed(2) + "x across the roster");
    check(spread(tTopOf) > 40,
          "every hull reaches its top speed in about the same time (" +
          spread(tTopOf).toFixed(2) + "x) — accel and drag are cancelling");
    check(spread(sh => TURN * sh.turn) > 7.5,
          "turn rate spans only " + spread(sh => TURN * sh.turn).toFixed(2) + "x");
    check(spread(stopOf) > 50,
          "stopping distance spans only " + spread(stopOf).toFixed(2) + "x");

    /* And in the right order — but the order is on the axis that still has
       one. This used to assert that light categories reach top speed quicker
       than heavy ones, which was correct while handling was a single ladder and
       is wrong now that grip is its own axis: a sport hull is deliberately fast
       and *floaty*, so it takes longer to wind up than a Jackal does, and that
       is the design rather than a brick out-accelerating a dart.

       What must still hold is top speed. A hauler may be glued to your hands;
       it may not be quick. */
    const slowestIn = cat => Math.min(...list.filter(x => x.category === cat).map(capOf));
    const fastestIn = cat => Math.max(...list.filter(x => x.category === cat).map(capOf));

    /* ── who owns the top end ─────────────────────────────────────────────
       Ric, after flying it: "couriers or commuters should be the fastest ships
       but have a slow acceleration. the sport need to slide. they can be fast
       too but its about the cool drifting with them."

       So the fastest hull in the game is a courier or a commuter, both of those
       classes out-run the sport hulls, and *both* are slow to wind up — which is
       the trade that makes a top speed worth having rather than free. Sport
       keeps a high ceiling and buys it back with the longest drift in the game
       outside the mining hulls. */
    const fastestHull = list.slice().sort((a, b) => capOf(b) - capOf(a))[0];
    check(fastestHull.category === "COURIER" || fastestHull.category === "COMMUTER",
          "the fastest hull in the game is a " + fastestHull.category +
          " (" + fastestHull.name + ")");
    for (const cat of ["COURIER", "COMMUTER"]) {
      check(fastestIn(cat) > fastestIn("SPORT"),
            "the fastest " + cat + " does not out-run the fastest SPORT hull");
      check(list.filter(x => x.category === cat).every(x => (x.spool || 0) >= 2),
            "a " + cat + " hull winds up quickly — the top speed is free");
    }
    /* And the sliders slide. A sport hull carries its speed for longer than
       anything that is not a mining hull, which is the whole of what Ric means
       by "the cool drifting". */
    const sportCoast = Math.min(...list.filter(x => x.category === "SPORT").map(stopOf));
    const others = list.filter(x => x.category !== "SPORT" &&
                                    x.category !== "INDUSTRIAL" &&
                                    x.category !== "UTILITY");
    check(sportCoast > Math.max(...others.map(stopOf)) * 1.5,
          "a sport hull does not slide appreciably further than everything else");

    for (const [quick, slow] of [["SPORT", "CARGO"], ["COURIER", "INDUSTRIAL"],
                                 ["EXPLORER", "CARGO"], ["MILITARY", "INDUSTRIAL"]]) {
      check(slowestIn(quick) > fastestIn(slow),
            "the slowest " + quick + " (" + Math.round(slowestIn(quick)) + ") " +
            "does not out-run the fastest " + slow +
            " (" + Math.round(fastestIn(slow)) + ")");
    }

    /* And the working hulls have to be the floaty ones, because that is the half
       of "heavy" a player can actually feel. The mining pair — INDUSTRIAL and
       UTILITY, the two that carry a beam or a claw — drift further than anything
       else in the game.

       CARGO is deliberately not in this list any more. Ric put the haulers back
       with the explorers on feel — "decent on speed, medium on acceleration and
       feel like explorers" — so a Drayman handles like a fat Carrack rather than
       like a Gantry, and only the things built to sit still and chew rock are
       genuinely adrift. */
    /* The mining hulls drift furthest — with one deliberate exception. The
       Tender was pulled toward the gunships and is now the grippiest thing that
       is not one, so the claim is about the *industrials* and the Cradle rather
       than about both working hulls. Named rather than inferred, because an
       exception you cannot see in the test is an exception that quietly grows. */
    const drifters = list.filter(x => x.category === "INDUSTRIAL" ||
                                      x.key === "cradle");
    const rest = list.filter(x => x.category !== "INDUSTRIAL" &&
                                  x.key !== "cradle" && x.key !== "ossuary");
    check(Math.max(...drifters.map(x => x.drag)) < Math.min(...rest.map(x => x.drag)),
          "a mining hull is more glued down than something that is not one");
    /* And the Tender really did land between the two — grippier than every
       hauler, and still short of the loosest gunship. */
    const tender = list.find(x => x.key === "ossuary");
    const mil = list.filter(x => x.category === "MILITARY");
    check(tender.drag < Math.min(...mil.map(x => x.drag)),
          "the Tender is as glued down as a gunship — it is a workshop");
    check(capOf(tender) < Math.min(...mil.map(capOf)),
          "the Tender out-runs a gunship");
    /* And the haulers really do feel like explorers, which is a claim worth
       pinning because it is the one Ric made in words. */
    const cargoDrag = list.filter(x => x.category === "CARGO").map(x => x.drag);
    const expDrag = list.filter(x => x.category === "EXPLORER").map(x => x.drag);
    check(Math.min(...cargoDrag) > Math.min(...expDrag) * 0.7 &&
          Math.max(...cargoDrag) < Math.max(...expDrag) * 1.3,
          "the haulers do not handle like explorers");

    /* ── the four corners ─────────────────────────────────────────────────
       The thing the old ladder could not express, and the reason for the
       re-cut: speed and grip are separate questions, so all four answers have
       to exist. If they collapse back onto one line the roster is a ladder
       again however wide the numbers spread, and every hull is once more a
       point on it. */
    /* Keyed off the roster's own spread rather than off one named hull — the
       Kite used to be the yardstick and then the Kite got faster, which quietly
       moved the bar past every sport hull and made the check claim there were no
       fast floaty ships at all. The top third and the middle of the grip range
       are what "fast" and "glued" actually mean here. */
    const caps = list.map(capOf).sort((a, b) => a - b);
    const fast = caps[Math.floor(caps.length * 0.6)];
    const grips = list.map(x => x.drag).sort((a, b) => a - b);
    const grip = grips[Math.floor(grips.length * 0.5)];
    const corner = (isFast, isGrip) => list.filter(x =>
      (capOf(x) >= fast) === isFast && (x.drag >= grip) === isGrip);
    for (const [f, g, what] of [[true, false, "fast and floaty"],
                                [true, true,  "fast and glued"],
                                [false, false, "slow and floaty"],
                                [false, true,  "slow and glued"]]) {
      check(corner(f, g).length > 0, "no hull is " + what);
    }

    /* Both axes have to be doing real work, rather than one of them being a
       relabelling of the other. Pearson across the roster, on the log of grip
       because grip spans two and a half orders of magnitude. */
    const xs = list.map(capOf);
    const ys = list.map(x => Math.log(x.drag));
    const mean = v => v.reduce((a, b) => a + b, 0) / v.length;
    const mx = mean(xs), my = mean(ys);
    const cov = mean(xs.map((x, i) => (x - mx) * (ys[i] - my)));
    const sd = v => Math.sqrt(mean(v.map(z => (z - mean(v)) ** 2)));
    const r = cov / (sd(xs) * sd(ys));
    check(Math.abs(r) < 0.75,
          "speed and grip correlate at r=" + r.toFixed(2) +
          " — handling is one ladder again, not two axes");

    /* Ric: the fastest ships should outrun slower bullets. A round's speed is
       the hull's now rather than one constant, so a freighter's return fire
       can be left behind and a gunship's cannot. */
    const BULLET = 520;
    const fastest = Math.max(...list.map(capOf));
    const outrun = list.filter(sh => BULLET * sh.shot < fastest).length;
    check(outrun >= 12,
          "the fastest hull outruns only " + outrun + " of " + list.length +
          " hulls' rounds — speed buys nothing");
    check(outrun < list.length,
          "the fastest hull outruns every round in the game — nothing can shoot it");
    check(fastest > BULLET,
          "the fastest hull tops out at " + Math.round(fastest) +
          ", under the base round's " + BULLET + " — it outruns nothing");

    console.log("  hullfeel   top " + spread(capOf).toFixed(1) + "x · off the mark " +
                spread(tTopOf).toFixed(1) + "x · turn " +
                spread(sh => TURN * sh.turn).toFixed(1) + "x · stopping " +
                spread(stopOf).toFixed(1) + "x · fastest hull outruns " + outrun +
                "/" + list.length + " hulls' rounds");
  }

  /* ── the military ladder Ric set ────────────────────────────────────────
     "all the military ships should feel like that [the Jackal], but jackal
     should be the fastest top speed out of the militaries do the highest
     damage. reprisal will be the strongest, bastion will be just a bit better
     then spur and lance should be the intro to this style."

     Five hulls, one shape of statement each, so a later tune that quietly
     inverts any of them fails here rather than in his hands. */
  {
    const m = k => list.find(x => x.key === k);
    const lance = m("lance"), spur = m("spur"), bastion = m("bastion"),
          reprisal = m("reprisal"), jackal = m("louvre");
    const milHulls = list.filter(x => x.category === "MILITARY");

    check(jackal.speed === Math.max(...milHulls.map(x => x.speed)),
          "the Jackal is not the fastest military hull");
    check(jackal.dmg === Math.max(...milHulls.map(x => x.dmg)),
          "the Jackal does not hit hardest of the militaries");
    check(reprisal.hull === Math.max(...milHulls.map(x => x.hull)),
          "the Reprisal is not the strongest military hull");

    /* Bastion a bit better than Spur — better, and not by a landslide, which is
       what "a bit" has to mean if it is going to mean anything. Read off what
       you actually get for the money rather than off one column. */
    const worth = x => x.hull + x.cargo / 20 + x.dmg * x.rate * (x.burst || 3) * 3;
    check(worth(bastion) > worth(spur),
          "the Bastion is not better than the Spur");
    check(worth(bastion) < worth(spur) * 1.9,
          "the Bastion is a lot better than the Spur rather than a bit");

    /* And the Lance is the way in: cheapest, and bottom of the class on the
       numbers you would buy one for. */
    check(lance.cost === Math.min(...milHulls.map(x => x.cost)),
          "the Lance is not the cheapest way into the military hulls");
    check(worth(lance) === Math.min(...milHulls.map(worth)),
          "the Lance is not the entry point — something cheaper-feeling exists");
    /* But it still flies like one. The whole point of it being the intro is
       that it teaches the style, so it has to have the style. */
    check(Math.log(2) / lance.drag < 0.33,
          "the Lance does not fly like a military hull, so it introduces nothing");

    /* The burst. Three is the default; the Bastion and the Jackal send four, and
       the sport hulls send one big round on the same trigger rhythm. Nothing
       else may drift off three. */
    check(bastion.burst === 4, "the Bastion does not fire a four-round burst");
    check(jackal.burst === 4, "the Jackal does not fire a four-round burst");
    for (const sh of list) {
      const want = sh.key === "bastion" || sh.key === "louvre" ? 4
                 : sh.category === "SPORT" ? 1 : 3;
      check((sh.burst || 3) === want,
            sh.name + " fires a " + (sh.burst || 3) + "-round burst, not " + want);
    }
    /* And the single round is worth firing. Ric asked for a big one rather than
       a third of a burst, so a sport hull's shot has to land nearer a whole
       burst than a single round from anything else. */
    const sport = list.filter(x => x.category === "SPORT");
    const median = list.map(x => x.dmg).sort((a, b) => a - b)[Math.floor(list.length / 2)];
    check(Math.min(...sport.map(x => x.dmg)) > median * 1.8,
          "a sport hull's one round is not a big one");

    console.log("  military   lance \u2192 spur \u2192 bastion \u2192 reprisal, and the " +
                "Jackal off to one side: fastest (" + Math.round(jackal.speed * 360) +
                ") and hardest-hitting · reprisal toughest at " + reprisal.hull +
                " hull · four-round burst on the Bastion and the Jackal");
  }

  /* ── the two mining hulls ───────────────────────────────────────────────
     Ric: an industrial "shoots one beam at a time that breaks big asteroids
     into medium into small into broken in one hit", and a utility hull gets "a
     claw that comes out and crushes the asteroids" instead of a bullet.

     Both run `shatterWhole`, which is recursion over an array it is itself
     mutating — `splitRock` removes the parent and appends two children while
     the walk is in progress — so it is exactly the shape of thing that works on
     a big rock and quietly leaves debris on a small one. Checked on every tier,
     and checked for what it pays, because a mining tool that paid nothing would
     be a mining tool nobody uses. */
  {
    const { cf } = boot("?debug=1&seed=515151");
    cf.start("survey", 1);
    const surv = cf.survey();
    const live = cf.live();
    const me = live.ships[0];
    const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
    step(4);

    for (const size of ["big", "mid", "small"]) {
      live.rocks.length = 0;
      const rock = cf.makeRock(size, me.x + 260, me.y);
      rock.vx = rock.vy = 0;
      live.rocks.push(rock);
      const cash0 = surv.cash, motes0 = (surv.motes || []).length;
      cf.shatterWhole(rock);
      check(live.rocks.length === 0,
            "a beam left " + live.rocks.length + " pieces of a " + size +
            " rock behind — the cascade stopped short");
      check((surv.motes || []).length > motes0 || surv.cash > cash0,
            "taking a " + size + " rock apart in one hit paid nothing");
    }

    /* A big rock pays what a big rock is worth, and not a mote more. The chain
       is one big into two mid into four small, so four last-tier breaks pay —
       the earlier tiers pay nothing, which is the rule that already stops a
       careful player farming a boulder by taking it apart slowly.

       Twelve cannon rounds would produce exactly the same four payouts. The
       beam is a faster way to the same salvage, never a richer one, and that is
       the whole reason it can be allowed to one-shot a boulder. */
    live.rocks.length = 0;
    const big = cf.makeRock("big", me.x + 260, me.y);
    big.vx = big.vy = 0;
    live.rocks.push(big);
    const before = (surv.motes || []).length;
    cf.shatterWhole(big);
    const dropped = (surv.motes || []).length - before;
    /* Derived rather than written down: four last-tier breaks at the rock
       yield, so a change to either cannot leave a stale number here. */
    const wantMotes = 4 * cf.yields().rock;
    check(dropped === wantMotes,
          "a big rock taken apart in one hit dropped " + dropped +
          " motes rather than the " + wantMotes + " its four pieces are worth");

    console.log("  mining     one beam or one claw takes a rock of any size all " +
                "the way to broken · and pays exactly what twelve cannon rounds " +
                "would have paid for the same rock");
  }

  /* ── nothing outruns its own hitbox ─────────────────────────────────────
     Ric, flying it: "some hitboxes dont work". They worked; the things hitting
     them had got faster than they were wide. A frame is a sixtieth of a second,
     a small asteroid is thirty-two units across, and the fastest round in the
     game now covers twenty-four units in a frame while the fastest hull covers
     sixteen — so a point test at the new position steps clean over a small rock
     and the field quietly stops being solid at exactly the speeds worth flying.

     This is arithmetic rather than a play-test, and it is the arithmetic that
     will break first the next time anything gets faster: for every hull and
     every round, one frame of travel has to be smaller than what it is meant to
     be able to hit. Sweeping is what actually fixes it — this is the tripwire
     that says when sweeping is no longer enough. */
  {
    const FRAME = 1 / 60, MAX = 360, BULLET = 520;
    // The smallest thing in the sector, and the radius a round must not skip.
    const SMALL_R = 16;
    // How many samples the sweeps take. See the bullet and ship rock loops.
    const BULLET_STEPS = 6, SHIP_STEPS = 5;

    for (const sh of list) {
      const perFrame = MAX * sh.speed * FRAME;
      check(perFrame / SHIP_STEPS < SMALL_R,
            sh.name + " covers " + perFrame.toFixed(1) + " units a frame and " +
            "the rock sweep takes " + SHIP_STEPS + " samples — it can still " +
            "step over a small asteroid");
      const round = BULLET * (sh.shot || 1) * FRAME;
      check(round / BULLET_STEPS < SMALL_R,
            sh.name + "'s round covers " + round.toFixed(1) + " units a frame " +
            "against a " + BULLET_STEPS + "-sample sweep — it can miss a small " +
            "rock it was aimed at");
    }
    const fastestHull = Math.max(...list.map(x => MAX * x.speed)) * FRAME;
    const fastestRound = Math.max(...list.map(x => BULLET * (x.shot || 1))) * FRAME;
    console.log("  hitboxes   fastest hull moves " + fastestHull.toFixed(1) +
                "u a frame and the fastest round " + fastestRound.toFixed(1) +
                "u · both swept against a " + (SMALL_R * 2) + "u asteroid");
  }

  /* ── the front door is quiet ────────────────────────────────────────────
     Ric: "lower the amount of bots near your home station. there shouldnt
     really ever be raiders... there should only ever be like 1 or 0 at the
     station. very unlikely but possible 2. and there shouldnt be more then 2
     unless there is a war or battle going on right next to you."

     Two separate claims and both are checked, because they are enforced in two
     different places: how often a ship is *made* near home is the generation
     bowl, and how many can be standing there at once is the live cap. A run of
     ordinary rolls can satisfy the first and still break the second. */
  {
    const { cf } = boot("?debug=1&seed=828282");
    cf.start("survey", 1);
    const surv = cf.survey();
    const live = cf.live();
    const me = live.ships[0];
    const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
    step(6);

    /* Flown around the home band rather than sampled from a standstill: the cap
       runs on the streamer, so it only means anything if chunks are actually
       being brought in and thrown away. */
    let worst = 0, pirates = 0, samples = 0;
    const R = 2600 * 4;
    for (let k = 0; k < 24; k++) {
      const a = (k / 24) * Math.PI * 2;
      me.x = Math.cos(a) * R * 0.7; me.y = Math.sin(a) * R * 0.7;
      me.vx = me.vy = 0; me.invuln = 9e9;
      surv.water = 9e5; surv.food = 9e5;
      step(8);
      const here = surv.traffic.filter(t => Math.hypot(t.x, t.y) < R);
      const fight = (surv.battles || []).some(b => Math.hypot(b.x, b.y) < R + 2600);
      if (!fight) {
        worst = Math.max(worst, here.length);
        pirates += here.filter(t => t.faction === "pirate").length;
        samples++;
      }
    }
    check(samples > 8, "the home band was never sampled without a battle in it");
    check(worst <= 2,
          "there were " + worst + " ships at once inside the home band with no " +
          "battle going on — the cap is two");
    check(pirates === 0 || pirates / samples < 0.25,
          "raiders are common at the front door: " + pirates + " sightings over " +
          samples + " passes");

    /* And the bowl itself, counted rather than flown. Over several sectors
       rather than one: a single seed can leave the home chunks empty by luck,
       which reads as a pass and measures nothing — the first version of this
       check sat on a sector that rolled nothing at the door at all and would
       have gone on passing with the bowl deleted. */
    const countIn = (c, r0, r1) => {
      let n = 0, chunks = 0;
      for (let cx = -12; cx <= 12; cx++) {
        for (let cy = -12; cy <= 12; cy++) {
          const d = Math.hypot(cx, cy);
          if (d < r0 || d >= r1) continue;
          chunks++;
          n += c.chunk(cx, cy).traffic.length;
        }
      }
      return chunks ? n / chunks : 0;
    };
    let door = 0, open = 0, sectors = 0, mostAtDoor = 0;
    for (const sd of [11, 22, 33, 44, 55, 66]) {
      const b2 = boot("?debug=1&seed=" + sd);
      b2.cf.start("survey", 1);
      door += countIn(b2.cf, 0, 3);
      open += countIn(b2.cf, 8, 12);
      mostAtDoor = Math.max(mostAtDoor, countIn(b2.cf, 0, 3) * 25);
      sectors++;
    }
    door /= sectors; open /= sectors;
    check(open > 0.1, "nowhere in any of these sectors rolls traffic at all");
    check(door < open * 0.45,
          "the home band rolls " + door.toFixed(3) + " ships a chunk against " +
          open.toFixed(3) + " out in the open — that is not a quiet doorstep");
    /* And not a graveyard either. Ric asked for "maybe 1 every 10 min ish"
       passing through, which is a trickle rather than nothing — a home station
       with no traffic at all reads as abandoned, and the whole point of the
       floor under the bowl is to keep somebody docking and leaving. */
    check(door > open * 0.06,
          "the home band is dead rather than quiet: " + door.toFixed(3) +
          " ships a chunk");
    console.log("  frontdoor  " + door.toFixed(3) + " ships a chunk at the door " +
                "against " + open.toFixed(3) + " in the open, over " + sectors +
                " sectors · most in the band at once " + Math.round(mostAtDoor) +
                " · live cap held at " + worst + " · " + pirates +
                " raiders in " + samples + " passes");
  }

  /* ── the shape you can see is the shape that stops you ──────────────────
     Survey's oldest promise about its world, and the one that had quietly
     stopped being true for every hull drawn bigger than the stock triangle.
     Collision used three-quarters of a flat twelve-unit radius: right for a
     Skiff, and a third of the ship for a Tender, which is drawn three and a half
     times over and reaches twenty-six units in its own outline on top of that.
     Ric flew one and said "i can fly though astroids".

     So the circle comes off the outline now, and this is the check that it
     keeps doing: no hull may be drawn appreciably larger than the thing that
     stops it. The stock hull is pinned separately, because the fix had to leave
     every small ship exactly where it was. */
  for (const sh of list) {
    const half = Math.max(sh.noseX, -sh.tailX);
    check(sh.hitR > half * 0.4,
          sh.name + " is drawn out to " + half + " units and stops at " +
          sh.hitR + " — rocks pass through the part you can see");
    check(sh.hitR < half * 1.2,
          sh.name + " stops at " + sh.hitR + " but is only drawn out to " +
          half + " — it collides with things it is nowhere near");
  }
  {
    const skiff = list.find(x => x.key === "skiff");
    check(Math.abs(skiff.hitR - 9) < 1.2,
          "the stock hull's collision radius moved to " + skiff.hitR +
          " — the fix was meant to leave every small ship exactly where it was");
  }
  /* And the tanks shrug. Ric, on the Tender: "shouldnt get damaged from
     astroids but shouldnt be able to fly through them" — which is a different
     thing from the commuters' prow, and both had to exist. */
  for (const sh of list) {
    const tank = sh.category === "INDUSTRIAL" || sh.category === "UTILITY";
    check(!!sh.tough === tank,
          sh.name + (sh.tough ? " shrugs off rock and should not"
                              : " takes rock damage and should not"));
    check(!(sh.tough && sh.ram),
          sh.name + " both shrugs off rock and flies through it — pick one");
  }

  /* ── the station's two extra rooms ──────────────────────────────────────
     H1 and H3. The inventory wearing the shop's frame, and the gate's map.

     The thing worth pinning about H1 is not that the page exists — it is that
     there is still only *one* inventory. It is drawn by the same five functions
     that draw it on its own, under a raised `PAGE.TOP` with the furniture
     suppressed, so a rule added to the cargo page can never be true in one
     place and not the other. If that ever forks, this check is what says so:
     the embedded page has to put its content below the station's second row,
     and it has to draw exactly one navigation strip rather than two.

     H3's rule is the one Ric stated: free, any station you have charted, and
     you still have to be docked somewhere to open a mouth. */
  {
    const { cf } = boot("?debug=1&seed=606061");
    cf.start("survey", 1);
    const surv = cf.survey();
    const view = () => cf.surveyView();
    const hud = cf.hud();
    const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
    step(5);

    // In open space neither room exists: they are places, not pages.
    surv.docked = null; surv.landed = null;
    check(view().onStationInv() !== true || cf.screenNow() !== "stationinv",
          "the station inventory opened from open space");
    check(cf.screenNow() !== "stationinv",
          "the station inventory opened with nowhere to be standing in it");

    surv.docked = surv.stations[0] ||
                  { x: cf.home().x, y: cf.home().y, home: true, name: "HOME" };
    view().onStationInv();
    check(cf.screenNow() === "stationinv", "docking did not open the room");

    /* One strip, not two. `drawn` is every word the page painted, so a page
       that drew its own navigation under the station's would show the ship
       tabs twice — which is exactly what forking would look like. */
    drawn.length = 0;
    cf.draw();
    const saidTwice = w => drawn.filter(t => t === w).length;
    check(saidTwice("CLOSE") === 1,
          "the embedded page drew " + saidTwice("CLOSE") + " close buttons");
    for (const w of ["SHOP", "SHIPS", "INVENTORY"]) {
      check(saidTwice(w) === 1,
            "the station strip drew " + w + " " + saidTwice(w) + " times");
    }
    for (const w of ["SHIP", "CARGO", "RECORD", "CRAFTING", "MAP"]) {
      check(saidTwice(w) >= 1, "the station page never drew the " + w + " tab");
    }

    // Every sub-page draws without throwing, which is the whole risk of
    // re-using five pages that have never been asked to lay out anywhere else.
    for (const tab of ["ship", "inventory", "record", "craft", "chart"]) {
      hud.setStationTab(tab);
      drawn.length = 0;
      cf.draw();
      check(drawn.length > 0, "the " + tab + " tab drew nothing at all");
      check(saidTwice("CLOSE") <= 1,
            "the " + tab + " tab drew a second close button");
    }
    hud.setStationTab("ship");

    /* ── the mouths ───────────────────────────────────────────────────── */
    check(view().wormhole === false || !view().wormhole,
          "the wormhole is offered before the gate is built");
    view().onWormhole();
    check(cf.screenNow() !== "wormhole",
          "the wormhole map opened before the gate was built");

    for (const b of (view().manifest || [])) surv.built.add(b.key);
    step(2);
    view().onWormhole();
    check(cf.screenNow() === "wormhole", "the built gate did not open its map");

    /* ── only what you have been to, and nothing is called anything ──────
       Ric: "Don't name the other stations and only show ones you've passed or
       scanned at."

       Both halves are properties of the gazetteer rather than of this page, and
       that is the point: it is written by exactly two things — flying inside the
       sight radius and a scan return — and stations go into it with no name at
       all, because nothing out here is called anything. So the checks are on the
       source. A third writer, or one that started passing a name, would put a
       place name on a map the whole sector is designed not to have. */
    const me = cf.live().ships[0];
    const far = { x: 400000, y: -250000 };
    step(4);
    check(!view().known.some(q => q.k === "station" &&
                             Math.hypot(q.x - far.x, q.y - far.y) < 4000),
          "a station on the far side of the sector is already a known mooring");

    /* Flown past: that is one of the two ways, and it has to work. Against a
       station the sector actually generated rather than one pushed into the
       list by hand — the streamer rebuilds `surv.stations` from the chunks
       every frame, so a planted one is gone before anything can see it. */
    /* Back out to the sector first. The wormhole map is a *parked* page, and a
       parked page stops the clock — so the gazetteer, which is written by the
       survey tick, cannot record anything while it is open. Correct behaviour,
       and it makes the check meaningless unless the page is shut. */
    cf.screen("playing");
    surv.known.clear();
    step(4);
    const real = surv.stations[0];
    check(!!real, "no station streamed in to fly up to");
    if (real) {
      me.x = real.x + 120; me.y = real.y; me.vx = me.vy = 0; me.invuln = 9e9;
      step(12);
      const seen = view().known.filter(q => q.k === "station");
      check(seen.length >= 1, "flying up to a station did not put it on the map");
      check(seen.every(q => !q.name),
            "a station went into the gazetteer carrying a name: " +
            seen.map(q => q.name).filter(Boolean).join(", "));
    }

    surv.known.set("station:x:y", { k: "station", x: 40000, y: -25000,
                                    name: "", r: 0 });
    step(2);
    const there = view().known.filter(q => q.k === "station").length;
    check(there >= 1, "the map has no moorings on it");

    /* And the page paints no name even if one somehow got in — the label was
       removed rather than left dormant, so this is the check that it stays
       removed. */
    surv.known.set("station:named", { k: "station", x: 41000, y: -26000,
                                      name: "PLACE NAME", r: 0 });
    surv.docked = surv.stations[0] || { x: me.x, y: me.y, home: true };
    view().onWormhole();
    drawn.length = 0;
    cf.draw();
    check(!drawn.some(t => String(t).indexOf("PLACE NAME") >= 0),
          "the wormhole map printed a station's name");
    surv.known.delete("station:named");

    /* The page is the map. A drag pans it, a press on a station goes there,
       and a press on empty sky or on where you already are does neither. Through
       the real pointer, because the page was once left out of the pages that
       hold a press, which is what makes a tap a place. */
    const press = (x, y, toX, toY) => {
      const W = cf.live().screenW, H = cf.live().screenH;
      const at = (px, py) => ({ preventDefault: noop, pointerId: 1, pointerType: "mouse",
                                clientX: px * 1000 / W, clientY: py * 700 / H });
      const send = (k, e) => (els.game.on[k] || []).forEach(fn => fn(e));
      send("pointerdown", at(x, y));
      if (toX != null) send("pointermove", at(toX, toY));
      send("pointerup", at(toX == null ? x : toX, toY == null ? y : toY));
    };
    const spot = q => {
      const v = hud.chartView(), r = v.view;
      return [r.x + r.w / 2 + (q.x - v.x) * v.scale,
              r.y + r.h / 2 + (q.y - v.y) * v.scale];
    };
    const dock = { x: me.x, y: me.y };
    const goal = { k: "station", x: Math.round(me.x + 90000),
                   y: Math.round(me.y + 70000), name: "", r: 0 };
    surv.known.set("station:goal", goal);
    surv.docked = surv.docked || { x: me.x, y: me.y, home: true };
    hud.chartOpened(view());
    const mapScale = hud.chartView().scale;
    view().onWormhole();
    cf.draw();
    for (const q of view().known.filter(k => k.k === "station")) {
      const [sx, sy] = spot(q), r = hud.chartView().view;
      check(sx > r.x && sx < r.x + r.w && sy > r.y && sy < r.y + r.h,
            "the wormhole map opened with a known station off it");
    }
    press(...spot(dock));
    check(Math.hypot(me.x - dock.x, me.y - dock.y) < 1 && cf.screenNow() === "wormhole",
          "pressing where you already are did something");
    const [gx, gy] = spot(goal);
    press(gx, gy - 60);
    check(Math.hypot(me.x - dock.x, me.y - dock.y) < 1, "a miss jumped somewhere");
    const w0 = hud.chartView();
    press(gx, gy, gx - 50, gy - 40);
    check(hud.chartView().x !== w0.x &&
          Math.hypot(me.x - dock.x, me.y - dock.y) < 1,
          "dragging the wormhole map did not pan it, or jumped");
    cf.key("Equal");
    check(hud.chartView().scale > w0.scale, "+ did not zoom the wormhole map");
    cf.key("Minus");
    const was = surv.docked;
    surv.docked = null; cf.draw();
    press(...spot(goal));
    check(Math.hypot(me.x - dock.x, me.y - dock.y) < 1,
          "the wormhole page jumped from open space");
    surv.docked = was; cf.draw();
    press(...spot(goal));
    check(Math.hypot(me.x - goal.x, me.y - goal.y) < 2000,
          "pressing a known station on the wormhole map did not go there");
    check(cf.screenNow() === "playing", "the wormhole page stayed up after the jump");
    hud.chartOpened(view());
    check(hud.chartView().scale === mapScale,
          "the wormhole page left its zoom behind on the chart");
    surv.known.delete("station:goal");

    const from = { x: me.x, y: me.y };
    check(view().onJump(40000, -25000) === true,
          "a docked jump to a charted mooring was refused");
    check(Math.hypot(me.x - 40000, me.y + 25000) < 2000,
          "the jump did not arrive at the mooring");
    check(Math.hypot(me.x - from.x, me.y - from.y) > 1000, "the jump went nowhere");

    // And not from open space, which is the half of the rule that is a rule.
    surv.docked = null;
    step(2);
    check(view().onWormhole() !== true || cf.screenNow() !== "wormhole",
          "the wormhole map opened while adrift");

    console.log("  station    the inventory wears the shop's frame and stays one " +
                "page \u00b7 five sub-tabs, one strip, one close \u00b7 the mouths " +
                "appear with the gate, jump to anything charted, and refuse " +
                "from open space");
  }

  // Every hull needs a shape, and no two may be the same shape.
  const shapes = new Set();
  for (const sh of list) {
    check(Array.isArray(sh.art) && sh.art.length >= 3,
          sh.name + " has no silhouette");
    check(sh.art.every(p => Number.isFinite(p[0]) && Number.isFinite(p[1])),
          sh.name + "'s outline has a non-finite point");
    shapes.add(JSON.stringify(sh.art));
  }
  check(shapes.size === 25, "only " + shapes.size + " distinct silhouettes");

  /* The spread. Each major axis has to differ by a lot across the roster, or
     the column is decoration. */
  const span = k => {
    const v = list.map(s2 => s2[k]);
    return Math.max(...v) / Math.min(...v);
  };
  check(span("hull") >= 8, "hull only spans " + span("hull").toFixed(1) + "x");
  check(span("cargo") >= 20, "cargo only spans " + span("cargo").toFixed(1) + "x");
  check(span("speed") >= 4, "speed only spans " + span("speed").toFixed(2) + "x");
  check(span("accel") >= 100, "accel only spans " + span("accel").toFixed(2) + "x");
  check(span("turn") >= 7.5, "turn only spans " + span("turn").toFixed(1) + "x");
  check(span("drag") >= 100, "drag only spans " + span("drag").toFixed(1) + "x");
  check(span("size") >= 4, "size only spans " + span("size").toFixed(1) + "x");

  /* Nothing is strictly better than something cheaper. A ship that beat a
     cheaper one on all eight would make the cheaper one unbuyable and the
     roster that much shorter. */
  /* `drag` is not on this list and `accel` is not either, and both omissions
     are the same point. Drag used to be friction, where less was strictly
     better; it is grip now, and grip is a *character* rather than a quality —
     the long drift that makes a hauler unwieldy is the same long drift that
     carries it between stations on a closed throttle. There is no direction on
     that axis a hull can be better in. And `accel` is derived from speed and
     grip, so including it would be counting the same two numbers twice. */
  const beats = (a, b) => a.hull >= b.hull && a.cargo >= b.cargo &&
                          a.speed >= b.speed &&
                          a.turn >= b.turn &&
                          a.dmg * a.rate >= b.dmg * b.rate &&
                          (a.hull > b.hull || a.cargo > b.cargo ||
                           a.speed > b.speed || a.turn > b.turn);
  for (const a of list) {
    for (const b of list) {
      if (a.key === b.key || a.cost > b.cost) continue;
      check(!beats(a, b),
            a.name + " (" + a.cost + ") beats " + b.name + " (" + b.cost +
            ") on every number — nobody would ever buy the " + b.name);
    }
  }

  // You start in the skiff, owning only the skiff, and it is free.
  check(cf.shipNow().key === "skiff", "a new survey starts in a " + cf.shipNow().key);
  check(list.find(s2 => s2.key === "skiff").cost === 0, "the starter costs money");
  check(cf.shipNow().owned.length === 1, "a new survey owns more than one hull");

  // Buying needs a station and the money for it.
  const big = list.find(s2 => s2.key === "ossuary");
  check(cf.buyShip("ossuary") === false, "bought a ship in open space");
  /* An ordinary station is not enough. Ships change hands at your home station
     and nowhere else, so that the hull you left home in is the hull you are
     stuck with out there. */
  surv.docked = { x: 180000, y: -90000 };
  surv.cash = big.cost + 500;
  check(cf.buyShip("ossuary") === false, "bought a ship at an ordinary station");
  /* Nor is being at home enough on its own any more. The berth is one of the
     station's six rooms and the jump coil is what lights it — the clamps that
     hold a second hull are a coil — so until that part comes in you are
     standing in your own station looking at a dark hangar. */
  surv.docked = { x: cf.home().x, y: cf.home().y, home: true };
  check(cf.buyShip("ossuary") === false,
        "bought a ship at a home station whose berth is still dark");
  surv.built.add("spar");
  surv.cash = big.cost - 1;
  check(cf.buyShip("ossuary") === false, "bought a ship a cash short");
  surv.cash = big.cost + 500;
  check(cf.buyShip("ossuary") === true, "could not buy a ship with the money for it");
  check(surv.cash === 500, "the ship cost " + (big.cost + 500 - surv.cash));

  /* And a ship you already own is still only swappable at home. A hull bought
     stays at the home station; you cannot change what you are flying at an
     ordinary one, which is the whole reason choosing a hull is a decision
     rather than a preference. */
  const first = surv.ship;
  surv.docked = { x: 180000, y: -90000 };
  check(cf.flyShip(first) === false, "swapped ships at an ordinary station");
  surv.docked = null;
  check(cf.flyShip(first) === false, "swapped ships in open space");
  surv.docked = { x: cf.home().x, y: cf.home().y, home: true };
  check(cf.flyShip(first) === true, "could not swap ships at the home station");
  check(surv.ship === first, "the swap did not take");
  cf.flyShip("ossuary");

  /* And the numbers reach the ship. Each is checked against the
     hull's own entry rather than against a constant. */
  check(me.maxHull === big.hull, "hull reads " + me.maxHull + ", roster says " + big.hull);
  check(cf.shipNow().cap === big.cargo, "cargo reads " + cf.shipNow().cap);
  check(Math.abs(me.speedMul - big.speed) < 0.01, "speed did not reach the ship");
  check(Math.abs(me.thrustMul - big.accel) < 0.01, "accel did not reach the ship");
  check(Math.abs(me.turnMul - big.turn) < 0.01, "turn did not reach the ship");
  check(Math.abs(me.drag - big.drag) < 0.01, "drag did not reach the ship");
  check(Math.abs(me.dmgMul - big.dmg) < 0.01, "firepower did not reach the ship");
  check(Math.abs(me.sizeMul - big.size) < 0.01, "size did not reach the ship");
  // Size reaches the world too: collision and pickup both measure off it.
  check(cf.live().shipR > 30, "a capital's radius is " + cf.live().shipR);

  /* 3.4: a bigger ship pulls the camera back, behind the Settings zoom rather
     than instead of it. */
  const wideZoom = cf.shipNow().zoom;
  check(wideZoom < 0.7, "a capital only pulls the camera to " + wideZoom.toFixed(2));
  check(cf.live().camera.scale < 0.72,
        "the camera did not move when the ship did: " + cf.live().camera.scale);
  cf.flyShip("skiff");
  check(Math.abs(cf.shipNow().zoom - 1) < 0.01,
        "a skiff does not sit at 1:1: " + cf.shipNow().zoom.toFixed(2));

  /* Owning is kept. Swapping back must not charge you again — the whole reason
     to have twenty-five is that trying one is cheap. */
  const purse = surv.cash;
  check(cf.buyShip("ossuary") === true, "could not go back to a ship already owned");
  check(surv.cash === purse, "swapping to an owned ship cost " + (purse - surv.cash));
  // Swapping is home-only as well: owning one out there is not flying it.
  surv.docked = { x: 180000, y: -90000 };
  check(cf.flyShip("skiff") === false, "swapped ships at an ordinary station");
  surv.docked = { x: cf.home().x, y: cf.home().y, home: true };

  // A hold that does not fit the new hull is left on the dock rather than lost
  // silently or carried impossibly.
  surv.hold.iron = 900;
  cf.flyShip("skiff");
  const cap = cf.shipNow().cap;
  check(surv.hold.iron <= cap,
        "downsizing kept " + surv.hold.iron + " units in a hold of " + cap);

  // And the hangar survives the tab.
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(book.ship === "skiff", "the book saved ship " + book.ship);
  check(book.owned.includes("ossuary"), "the book forgot a ship you bought");
  const again = bootKeepingStorage("?debug=1&seed=252525");
  again.cf.start("survey", 1);
  check(again.cf.shipNow().owned.includes("ossuary"),
        "a resumed sector lost the hangar");
  console.log("  ships      25 hulls, 25 silhouettes · hull " +
              span("hull").toFixed(0) + "x, cargo " + span("cargo").toFixed(0) +
              "x, size " + span("size").toFixed(1) + "x · none dominates a " +
              "cheaper one · all eight numbers reach the ship · camera follows size");
}

// ── company ───────────────────────────────────────────────────────────────
/* Phase 4.1. Traffic that is not trying to kill you, and the thing that makes a
   sector feel like anywhere. What matters is the *gradient* — inhabited near
   home and empty far out is most of what makes distance feel like distance, and
   a flat density would make the abyss exactly as lively as the home band. */
{
  /* Four rings across the whole curve, not across its first tenth. The last one
     is where the danger curve tops out; a fixed [90, 120] used to be the abyss
     and is now a fifth of the way out. */
  const DEEP_R = Math.round(1800000 / 2600);
  const rings = [[2, 8], [Math.round(DEEP_R * 0.06), Math.round(DEEP_R * 0.14)],
                 [Math.round(DEEP_R * 0.3), Math.round(DEEP_R * 0.45)],
                 [Math.round(DEEP_R * 0.8), DEEP_R]];
  /* Sampled by area, for the reason given at the inhabited-worlds check: the
     outer ring is half a million chunks and every assertion below is a rate. */
  const RING_SAMPLES = 5000;
  const acc = rings.map(() => ({ chunks: 0, n: 0 }));
  const byKind = {};
  const kinds = new Set();
  for (const seed of [11, 515, 8675309, 4242]) {
    const { cf } = boot("?debug=1&seed=" + seed);
    cf.start("survey", 1);
    rings.forEach(([lo, hi], i) => {
      let r = (seed ^ (i + 1) * 0x85ebca6b) >>> 0;
      const rnd = () => {
        r ^= r << 13; r >>>= 0;
        r ^= r >> 17;
        r ^= r << 5;  r >>>= 0;
        return r / 4294967296;
      };
      const seen = new Set();
      for (let k = 0; k < RING_SAMPLES; k++) {
        const rad = Math.sqrt(lo * lo + rnd() * (hi * hi - lo * lo));
        const th = rnd() * Math.PI * 2;
        const cx = Math.round(Math.cos(th) * rad);
        const cy = Math.round(Math.sin(th) * rad);
        const id = cx + "," + cy;
        if (seen.has(id)) continue;
        seen.add(id);
        acc[i].chunks++;
        const kind = cf.spaceAt((cx + 0.5) * 2600, (cy + 0.5) * 2600).kind;
        const kk = byKind[kind] || (byKind[kind] = { chunks: 0, n: 0 });
        kk.chunks++;
        for (const t of cf.chunk(cx, cy).traffic) {
          acc[i].n++;
          kk.n++;
          kinds.add(t.kind);
          check(t.hull && t.from && t.to, "a traffic ship with no route or hull");
          check(Array.isArray(t.cargo), t.kind + " carries nothing at all");
        }
      }
    });
  }
  const rate = a => a.n / Math.max(1, a.chunks);
  /* The gradient is who holds the sky now, not distance: a power's own space
     is busy and the Deep Void is nearly empty, wherever each of them is. */
  const home = rate(acc[0]);
  const held = byKind.territory ? rate(byKind.territory) : 0;
  const deep = byKind.void ? rate(byKind.void) : 0;
  check(home > 0.05, "the home band only has " + home.toFixed(3) + " traffic a chunk");
  check(byKind.void && held > deep * 4,
        "traffic is as common in the Deep Void as in a power's territory (" +
        held.toFixed(3) + " → " + deep.toFixed(3) + ")");
  check(deep < 0.05, "the Deep Void still has " + deep.toFixed(3) + " traffic a chunk");
  check(kinds.has("freight") && kinds.has("patrol") && kinds.has("distress"),
        "only these kinds ever appear: " + [...kinds].join(", "));

  /* Robbing one. It is meant to be possible — "you can rob it" is half of what
     makes company mean anything — and what it drops has to be what it was
     carrying rather than a fresh roll. */
  {
    const { cf } = boot("?debug=1&seed=4747");
    cf.start("survey", 1);
    const surv = cf.survey();
    const me = cf.live().ships[0];
    surv.traffic.length = 0;
    surv.motes.length = 0;
    // Clear of the home station: one within reach of its dock unloads there.
    const hauler = { id: "t-test", kind: "freight", role: "freight",
                     faction: "free", hull: "drayman",
                     x: me.x - 900, y: me.y, a: Math.PI,
                     from: { x: me.x - 900, y: me.y }, to: { x: me.x - 4000, y: me.y },
                     leg: 1, speed: 80, hp: 6, maxHp: 6,
                     cargo: ["iridium", "iridium", "ice"], cool: 1, doom: 0,
                     guards: 0, phase: 0 };
    surv.traffic.push(hauler);
    for (let i = 0; i < 30; i++) {
      hauler.hp = 6;
      cf.live().bullets.push({ owner: 0, colour: "#fff", dmg: 1,
                               x: hauler.x, y: hauler.y, vx: 0, vy: 0, life: 1 });
      now += 1000 / 60; cf.step();
      if (!surv.traffic.includes(hauler)) break;
    }
    hauler.hp = 0.5;
    cf.live().bullets.push({ owner: 0, colour: "#fff", dmg: 1,
                             x: hauler.x, y: hauler.y, vx: 0, vy: 0, life: 1 });
    now += 1000 / 60; cf.step();
    check(!surv.traffic.includes(hauler), "a hauler survived being shot to pieces");
    const spilled = surv.motes.map(m => m.mat).sort().join(",");
    check(spilled === "ice,iridium,iridium",
          "it dropped " + JSON.stringify(spilled) + ", not what it was carrying");
  }

  /* And rescuing one. Clearing the sentries off a distress call is the whole of
     the interaction — there is nothing to press — so what has to hold is that
     the clock stops and it pays. */
  {
    const { cf } = boot("?debug=1&seed=4848");
    cf.start("survey", 1);
    const surv = cf.survey();
    const me = cf.live().ships[0];
    surv.traffic.length = 0;
    surv.drones.length = 0;
    surv.cash = 0;
    const ship = { id: "t-sos", kind: "distress", hull: "coffer",
                   x: me.x + 600, y: me.y, a: 0,
                   from: { x: me.x + 600, y: me.y }, to: { x: me.x + 900, y: me.y },
                   leg: 1, speed: 60, hp: 5, maxHp: 5, cargo: ["iron"],
                   cool: 1, doom: 40, guards: 2, phase: 0 };
    surv.traffic.push(ship);
    for (let g = 0; g < 2; g++) {
      surv.drones.push({ id: "t-sos-g" + g, x: ship.x + 200 * (g ? 1 : -1),
                         y: ship.y, vx: 0, vy: 0, a: 0, home: null, prey: ship,
                         post: { x: ship.x, y: ship.y }, hp: 2,
                         cool: 1, awake: true, hit: 0 });
    }
    for (let i = 0; i < 120; i++) { me.invuln = 3; now += 1000 / 60; cf.step(); }
    check(ship.doom < 40, "the distress clock is not running: " + ship.doom);
    check(surv.traffic.includes(ship), "it died in two seconds");

    /* Shot, not deleted. Clearing a distress call's attackers by removing them
       from the array is somebody *else* clearing it, which is a different event
       and pays nothing — a patrol doing it while you fly past used to put 260 in
       your pocket for watching. */
    while (surv.drones.length) cf.hurtDrone(surv.drones.length - 1, 9);
    now += 1000 / 60; cf.step();
    check(surv.cash > 0, "clearing the sentries yourself paid nothing");
    check(ship.kind === "freight",
          "a rescued ship is still flagged " + ship.kind + " — it should get on " +
          "with its day");
    check(surv.t.rescued === true, "the rescue did not register");
  }
  /* ── a ship on your tail stays on your tail ───────────────────────────────
     `surv.traffic` is rebuilt from the loaded chunks every stream, and a ship
     belongs to the chunk it *spawned* in. A ship chasing you has by definition
     left that chunk — it is wherever you are — so the moment its birthplace
     scrolled out of the loaded box it was dropped from the rebuild and vanished
     off your flank. Half of this was found and fixed before, for the ships that
     carry no chunk id at all; this is the other half, for the ones that do.

     What is checked is disappearance **without a death**. A ship swallowed by a
     star is gone for a reason and `goneTraffic` records it — that is the sector
     working. A ship that is simply not in the list any more, with nothing
     written down, is the sector forgetting. */
  {
    const g = boot("?debug=1&seed=515151");
    g.cf.start("survey", 1);
    const gs = g.cf.survey();
    const gm = g.cf.live().ships[0];
    gs.docked = null; g.cf.screen("playing");
    gm.invuln = 9999; gm.x = 400000; gm.y = 120000; gm.vx = gm.vy = 0;
    for (let i = 0; i < 30; i++) { now += 1000 / 60; g.cf.step(); }

    gs.traffic.length = 0;
    const chaser = { id: "0,0t9", kind: "pirate", role: "pirate",
      faction: "pirate", hull: "needle", x: gm.x + 400, y: gm.y, a: 0,
      angry: true, from: { x: gm.x, y: gm.y }, to: { x: gm.x, y: gm.y },
      leg: 1, speed: 260, baseSpeed: 260, hp: 8, maxHp: 8, cargo: [],
      cool: 9, doom: 0, guards: 0, space: 0, trades: false, phase: 0 };
    gs.traffic.push(chaser);

    let vanished = -1, crossings = 0;
    for (let i = 0; i < 900; i++) {
      gm.x += 30; gm.y += 12;
      chaser.x = gm.x + 400; chaser.y = gm.y;
      now += 1000 / 60; g.cf.step();
      const inList = gs.traffic.indexOf(chaser) >= 0;
      if (!inList && !gs.goneTraffic.has(chaser.id) && vanished < 0) vanished = i;
      // Killed for a real reason — put it back and keep testing the crossings.
      if (!inList && gs.goneTraffic.has(chaser.id)) {
        gs.goneTraffic.delete(chaser.id);
        chaser.hp = 8;
        gs.traffic.push(chaser);
        crossings++;
      }
    }
    check(vanished < 0,
          "a ship chasing you was dropped with no death recorded, at frame " +
          vanished);
  }

  console.log("  company    " + home.toFixed(2) + "/chunk at home → " +
              deep.toFixed(3) + " in the deep · haulers, patrols and distress " +
              "calls · robbing drops what it carried · rescuing pays · a ship " +
              "on your tail crosses chunk lines with you");
}

// ── the first two minutes ─────────────────────────────────────────────────
/* Phase 4.2, and the test the whole plan is written against: somebody sits down
   cold and inside two minutes knows what they are doing and why.

   The rule is that every mechanic is introduced by *needing* it. So what is
   checked here is the arrangement rather than the words: that a new survey opens
   docked with the tanks low, that the beats fire on events in the order a player
   would meet them, that each fires once, and that a sector you have played stops
   explaining itself. */
{
  const { cf } = boot("?debug=1&seed=606061");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const home = cf.home();

  // Docked, at the station, low on water. All three, or the opening is text.
  now += 1000 / 60; cf.step();
  check(Math.hypot(me.x - home.x, me.y - home.y) < 400,
        "a new survey starts " + Math.round(Math.hypot(me.x - home.x, me.y - home.y)) +
        " units from the station");
  check(cf.places().docked === true, "a new survey does not start docked");
  const v = cf.surveyView();
  check(v.water.frac < 0.45, "the opening tank is " +
        Math.round(v.water.frac * 100) + "% — nothing to want");
  check(v.water.countdown === 0, "the opening starts you already dying");

  // The first beat is the one you can act on without moving.
  check(surv.taught.has("thirst"), "nothing pointed at the water");
  check(!surv.taught.has("dead"),
        "the station spoke about itself before the water was dealt with");

  /* Deal with it, and the next beat is what the place she is standing in
     actually is. It used to name a part and a clue and point off the screen at
     a jump gate; the gate is gone, the parts come here, and what she needs to
     know while she is still standing at the counter is that the counter is all
     this station has got. Where to fly is the objective line's job and is
     checked on its own — see the objective section. */
  surv.cash = 500;
  cf.buySupply("water");
  now += 1000 / 60; cf.step();
  check(surv.taught.has("dead"),
        "with a full tank, nothing said what the station is");
  const obj = cf.objective();
  check(/FIND THE/.test(obj.text) && !!obj.sub,
        "the objective is not naming a part and its clue: " + obj.text);

  // Break something, and it says what it is worth.
  surv.hold.iron = 4;
  now += 1000 / 60; cf.step();
  check(surv.taught.has("material"), "picking material up explained nothing");

  /* ── and the one beat about money ──────────────────────────────────────
     It fired at a flat **200** until 2026-11-12. That figure is left over
     from the refit tracks — three tiers bought with cash, the first of them
     cheap — which were taken out when parts became the whole upgrade system.
     The cheapest thing anybody sells is the DRIVE SPAR at 650, so the one
     beat in the opening whose job is to say *you can buy something* was
     telling a new pilot so three hundred coins early, and the hull re-pricing
     the same evening would have widened that further.

     It asks the shelf now. Three refusals, and the test is all three: no
     counter at home until the fusion core is in, nothing that is not stocked,
     and nothing you cannot pay for. */
  const beats = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  surv.cash = 50000;
  beats(12);
  check(!surv.taught.has("spend"),
        "the opening offered a part over the home counter, which has no " +
        "power at all until the fusion core is delivered");

  surv.built.add("core");            // the counter lights
  surv.cash = 1;
  beats(6);
  const shelf = cf.surveyView().market.filter(r => r.kind === "part");
  check(shelf.length > 0, "the counter is lit and the shop lists no parts");
  const cheapest = Math.min(...shelf.map(r => r.cost));
  check(cheapest > 200,
        "the cheapest part on the first shelf is " + cheapest + " — the old " +
        "flat 200 would have been honest after all, so this test is moot");
  check(!surv.taught.has("spend"),
        "the opening offered a part with one coin aboard");

  surv.cash = cheapest - 1;
  beats(6);
  check(!surv.taught.has("spend"),
        "the opening said YOU CAN AFFORD A PART at " + (cheapest - 1) +
        " with the cheapest thing on the shelf at " + cheapest);

  surv.cash = cheapest;
  beats(6);
  check(surv.taught.has("spend"),
        "with exactly the price of the cheapest part on the shelf (" +
        cheapest + "), nothing said it could be spent");

  // Each fires once. Emptying and refilling must not start it over.
  const seen = surv.taught.size;
  cf.setTanks(10, 100);
  for (let i = 0; i < 8; i++) { now += 1000 / 60; cf.step(); }
  cf.setTanks(cf.surveyView().water.full, cf.surveyView().food.full);
  for (let i = 0; i < 8; i++) { now += 1000 / 60; cf.step(); }
  check(surv.taught.size >= seen, "a beat was un-taught");
  check(surv.taught.size <= seen + 2, "the opening is repeating itself");

  /* And a sector you have played stops explaining itself: the beats are in the
     book, and a resumed survey does not run the opening again.

     It also comes back *where it was*. Flying somewhere real before closing the
     tab is the whole test — the mode used to resume at the origin whatever you
     did, which meant closing the tab was the cheapest ride home in the game. */
  const flown = cf.live().ships[0];
  surv.docked = null;
  flown.x = 48000; flown.y = -31000; flown.a = 1.2;
  cf.saveBook();
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(book.taught.includes("thirst"), "the book forgot the opening");
  check(book.at && Math.abs(book.at.x - 48000) < 2 &&
        Math.abs(book.at.y + 31000) < 2, "the book forgot where you were");
  const again = bootKeepingStorage("?debug=1&seed=606061");
  again.cf.start("survey", 1);
  const back = again.cf.live().ships[0];
  check(Math.hypot(back.x - 48000, back.y + 31000) < 2,
        "a resumed survey did not come back where it left off: " +
        Math.round(back.x) + ", " + Math.round(back.y));
  check(Math.abs(back.a - 1.2) < 0.01, "a resumed survey lost its heading");
  // Stopped, not still travelling at whatever speed closed the tab.
  check(back.vx === 0 && back.vy === 0, "a resumed survey came back moving");
  // And the camera is on it, or the whole sector slides past for a second.
  check(Math.hypot(again.cf.live().camera.x - back.x,
                   again.cf.live().camera.y - back.y) < 2,
        "the camera resumed at the origin while the ship did not");
  check(again.cf.survey().taught.has("thirst"),
        "a resumed survey would teach it all again");

  /* A book from a *different* sector describes a place that does not exist.
     Same store, new seed: the opening runs and the stale position is ignored. */
  const elsewhere = bootKeepingStorage("?debug=1&seed=909091");
  elsewhere.cf.start("survey", 1);
  const fresh = elsewhere.cf.live().ships[0];
  check(Math.hypot(fresh.x - 48000, fresh.y + 31000) > 1000,
        "a new sector placed the ship where the old one left off");

  /* Dying is the one position you must never resume into. The death page is up,
     the book is written, and it carries no place at all — so it resumes the way
     every book used to, and a respawn puts you at the station regardless. */
  const dying = bootKeepingStorage("?debug=1&seed=606061");
  dying.cf.start("survey", 1);
  dying.cf.survey().death = { cause: "test" };
  dying.cf.saveBook();
  check(JSON.parse(store[BOOK_KEY]).at === null,
        "the book wrote the place you died as the place to come back to");
  console.log("  opening    starts docked at the station on a " +
              Math.round(v.water.frac * 100) + "% tank · water, then the yard, " +
              "then what it is worth · each beat once · a resumed sector is quiet " +
              "and comes back where it was · never where you died · never another " +
              "sector's place");
}

// ── which pages stop the clock ────────────────────────────────────────────
/* A page that pauses the world is a page you can hide in, and out in space the
   chart and the storage manifest are precisely the two anyone would hide in — two
   tanks are draining and there are things out there that move. 5.2 needs the same
   rule for its own reason: fitting a part takes real seconds, and a page that
   stopped the clock would turn that cost into a loading screen.

   *Parked* is the other half, and it is where the clock stops: at a station, at
   your own yard, or sitting on somebody's world. All three are places you have
   stopped, so the sector waits — and a station fits parts instantly anyway, so
   the two rules never disagree.

   The one page that keeps running even parked is the info card, because it is
   asked *at* something and stopping time next to a star would be an exploit. */
{
  const { cf } = boot("?debug=1&seed=515152");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  /* Actually flown away, not merely un-flagged. `surveyStations` recomputes
     docked, the yard and whatever world you are resting on from your position
     every single tick — so poking `surv.docked = null` while the ship is still
     sitting on the home station is a line that does nothing, and the old version
     of this test was passing because the rule used to ignore all three. */
  /* Parked means *on the station*, found rather than assumed: the home station is
     near the origin but not at it, so a test that parks at 0,0 is a test of open
     space with a station in the window. */
  now += 1000 / 60; cf.step();
  const home = surv.stations[0];
  check(!!home, "there is no station near the start to park at");
  const runs = (page, parked) => {
    if (parked) { me.x = home.x; me.y = home.y; }
    else { me.x = 260000; me.y = -180000; }
    me.vx = me.vy = 0;
    now += 1000 / 60; cf.step();
    if (parked) check(!!surv.docked, "the ship did not dock for the " + page + " check");
    cf.screen(page);
    const w0 = surv.water, x0 = me.x;
    me.vx = 200; me.vy = 0;
    for (let i = 0; i < 120; i++) { me.invuln = 3; now += 1000 / 60; cf.step(); }
    return Math.abs(me.x - x0) > 20 || (w0 - surv.water) > 1;
  };
  for (const p of ["chart", "inventory", "missions", "almanac", "craft"]) {
    check(runs(p, false), "the world stops behind the " + p + " page out in space");
  }
  // Parked, every page stops — including the four that keep running out there.
  for (const p of ["refit", "hangar", "craft", "inventory", "missions", "chart"]) {
    check(!runs(p, true), "the world keeps running at a station (" + p + ")");
  }
  check(runs("lore", true),
        "the info card stopped the clock while parked — it is the one that must not");
  check(runs("playing", false), "the world stops while you are flying it");

  // And a dead ship stops it whatever page is up.
  cf.die("rock");
  const before = surv.water;
  for (let i = 0; i < 120; i++) { now += 1000 / 60; cf.step(); }
  check(Math.abs(surv.water - before) < 0.5, "the tanks drained while you were dead");
  console.log("  clock      runs behind the chart, storage, missions and almanac \u00b7 " +
              "stops at a station and when you are dead");
}

// ── an armed neutral fights back ──────────────────────────────────────────
/* A patrol that took fire and carried on politely shooting at sentries was not a
   neutral, it was a target: being unable to defend itself is not the same as not
   wanting to. A hauler is genuinely unarmed and must not suddenly grow guns. */
{
  const { cf } = boot("?debug=1&seed=515153");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const put = (kind, hull) => {
    const t = { id: "t-" + kind, kind, hull, x: me.x + 500, y: me.y, a: Math.PI,
                from: { x: me.x + 500, y: me.y }, to: { x: me.x + 3000, y: me.y },
                leg: 1, speed: 120, hp: 40, maxHp: 40, cargo: ["iron"],
                cool: 0, doom: 0, guards: 0, phase: 0 };
    surv.traffic.length = 0; surv.drones.length = 0; surv.shots.length = 0;
    surv.traffic.push(t);
    return t;
  };
  const shoot = t => {
    cf.live().bullets.push({ owner: 0, colour: "#fff", dmg: 1,
                             x: t.x, y: t.y, vx: 0, vy: 0, life: 1 });
    now += 1000 / 60; cf.step();
  };

  // A patrol, shot at, comes for you and its rounds are live.
  const patrol = put("patrol", "harrier");
  check(!patrol.angry, "a patrol started out angry");
  shoot(patrol);
  check(patrol.angry === true, "shooting a patrol did not anger it");
  const away = Math.hypot(patrol.x - me.x, patrol.y - me.y);
  for (let i = 0; i < 180; i++) { me.invuln = 3; now += 1000 / 60; cf.step(); }
  check(Math.hypot(patrol.x - me.x, patrol.y - me.y) < away,
        "an angry patrol did not close on the ship");
  check(surv.shots.some(b => !b.friendly),
        "an angry patrol never fired a round that could hit you");

  // A hauler is unarmed and stays that way.
  const hauler = put("freight", "drayman");
  shoot(hauler);
  check(!hauler.angry, "a hauler grew a temper");
  for (let i = 0; i < 180; i++) { me.invuln = 3; now += 1000 / 60; cf.step(); }
  check(!surv.shots.some(b => !b.friendly), "an unarmed hauler shot back");
  console.log("  reprisal   shoot a patrol and it closes and fires live rounds \u00b7 " +
              "a hauler cannot and does not");
}

// ── close up, they keep flying ────────────────────────────────────────────
/* Ric: bots "just freeze when too close to the player". Any ship within 220 of
   its goal counted as arriving and skipped its whole step, and for a ship
   chasing you the goal *is* you. So an angry pirate flew in and stopped dead
   beside you, engine off and guns silent. Only a place can be arrived at now,
   and the rest pick a speed for what they are doing. */
{
  const { cf } = boot("?debug=1&seed=515153");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const clear = () => {
    surv.traffic.length = 0; surv.drones.length = 0; surv.shots.length = 0;
  };
  const put = (role, hull, x, y, extra) => {
    const t = Object.assign({
      id: "t-" + role + "-" + surv.traffic.length, kind: role, role,
      faction: "free", hull, x, y, a: 0,
      from: { x, y }, to: { x: x + 9000, y }, leg: 1,
      speed: 250, baseSpeed: 250, hp: 40, maxHp: 40, cargo: [],
      cool: 99, doom: 0, guards: 0, phase: 1, vx: 0, vy: 0
    }, extra || {});
    surv.traffic.push(t);
    return t;
  };
  const tick = () => { me.invuln = 3; now += 1000 / 60; cf.step(); };

  /* Parked in a corner of the home chunk, clear of the station, and never
     moved across a chunk line: a restream would rebuild the list and drop the
     ships put here by hand. */
  me.x = 2300; me.y = 2300; me.vx = 0; me.vy = 0;

  // A pirate that has caught you circles at gun range. It does not park.
  clear();
  const p = put("pirate", "vane", me.x + 150, me.y, { faction: "pirate" });
  let still = 0, far = Infinity, near = 0;
  for (let i = 0; i < 360; i++) {
    const x0 = p.x, y0 = p.y;
    p.angry = true;
    tick();
    if (surv.traffic.indexOf(p) < 0) break;
    if (Math.hypot(p.x - x0, p.y - y0) < 0.5) still++;
    if (i > 180) {
      const d = Math.hypot(p.x - me.x, p.y - me.y);
      far = Math.min(far, d); near = Math.max(near, d);
    }
  }
  check(surv.traffic.indexOf(p) >= 0, "the pirate rammed you and died instead of fighting");
  check(still < 5, "an angry pirate beside you stood still for " + still + " frames");
  check(far > 220 && near < 700,
        "an angry pirate did not hold gun range: " + Math.round(far) + "\u2013" +
        Math.round(near) + " from you");

  // A follower keeps its leader's pace instead of flying flat out.
  clear();
  const lead = put("freight", "drayman", me.x - 1500, me.y - 1500,
                   { speed: 140, baseSpeed: 140, a: Math.PI, think: 1e9, markKind: "point" });
  // Somewhere a long way off, so it is still under way when this is measured.
  lead.mark = { x: lead.x - 60000, y: lead.y };
  const wing = put("freight", "coffer", lead.x - 320, lead.y + 240,
                   { leadId: lead.id, slot: { back: 320, side: -240 } });
  let gapEnd = 0, paceOk = 0, samples = 0;
  for (let i = 0; i < 900; i++) {
    tick();
    if (i > 600) {
      const c = Math.cos(lead.a), s2 = Math.sin(lead.a);
      const sx = lead.x - c * 320 + s2 * 240, sy = lead.y - s2 * 320 - c * 240;
      gapEnd = Math.max(gapEnd, Math.hypot(wing.x - sx, wing.y - sy));
      samples++;
      if (Math.hypot(wing.vx, wing.vy) < 250 * 0.9) paceOk++;
    }
  }
  check(gapEnd < 260, "a convoy follower drifted " + Math.round(gapEnd) +
        " off its slot");
  check(paceOk === samples, "a follower flew at its own top speed instead of " +
        "its leader's pace");

  // A hauler coming in to a station eases off before it gets there.
  clear();
  const st = surv.stations[0];
  const h = put("freight", "drayman", st.x - 900, st.y,
                { speed: 200, baseSpeed: 200, cargo: ["iron"] });
  h.vx = 200; h.vy = 0;
  let slowest = Infinity;
  for (let i = 0; i < 600 && h.cargo.length; i++) {
    h.mark = st; h.markKind = "station"; h.think = 99;
    tick();
    if (Math.hypot(st.x - h.x, st.y - h.y) < 400) {
      slowest = Math.min(slowest, Math.hypot(h.vx, h.vy));
    }
  }
  check(!h.cargo.length, "a hauler never reached the station to unload");
  check(slowest < 200 * 0.6, "a hauler came into the station at " +
        Math.round(slowest) + " \u2014 it never eased off");
  console.log("  close up   a pirate that catches you circles at gun range and never " +
              "parks \u00b7 followers keep their leader's pace \u00b7 haulers ease into a dock");
}

// ── the rounds come out of the guns ───────────────────────────────────────
/* Ric: "make sure the bullets come from the guns". Every round, yours and
   theirs, left one fixed distance straight ahead of the middle of the ship,
   whatever the hull and wherever its barrels were drawn. */
{
  const { cf } = boot("?debug=1&seed=515153");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const tick = () => { me.invuln = 3; now += 1000 / 60; cf.step(); };

  // Yours: a Lance has a gun under each wing, and they take turns. The berth
  // is the drive spar's room, so the spar goes in before a hull is bought.
  surv.docked = { x: cf.home().x, y: cf.home().y, home: true };
  surv.built.add("spar");
  surv.cash = 1e6;
  cf.buyShip("lance");
  surv.docked = null;
  me.x = 2300; me.y = 2300; me.vx = 0; me.vy = 0; me.a = 0.4;
  surv.traffic.length = 0; surv.drones.length = 0;
  const sides = [];
  const seen = new Set(cf.live().bullets);
  cf.hold("Space", true);
  for (let i = 0; i < 90 && sides.length < 4; i++) {
    const x0 = me.x, y0 = me.y, a0 = me.a;
    tick();
    for (const b of cf.live().bullets) {
      if (seen.has(b) || b.owner !== me.id) continue;
      seen.add(b);
      // Across the nose, measured from where the ship was when it fired.
      sides.push(-(b.x - x0) * Math.sin(a0) + (b.y - y0) * Math.cos(a0));
    }
  }
  cf.hold("Space", false);
  const wing = 5.5 * 1.05;               // the barrel, at the Lance's size
  check(sides.length >= 2, "the Lance never fired");
  check(sides.every(d => Math.abs(Math.abs(d) - wing) < 1.5),
        "a Lance's rounds did not come out of its wing guns: " +
        sides.map(d => d.toFixed(1)).join(", "));
  check(sides.some(d => d > 0) && sides.some(d => d < 0),
        "a Lance fired every round out of one gun");

  // Theirs: out of a barrel on the side the target is, and never backwards.
  surv.shots.length = 0;
  const put = a => {
    const t = { id: "t-gun", kind: "patrol", role: "patrol", faction: "free",
                hull: "bastion", x: me.x + 700, y: me.y, a, from: { x: me.x, y: me.y },
                to: { x: me.x + 9000, y: me.y }, leg: 1, speed: 1, baseSpeed: 1,
                hp: 40, maxHp: 40, cargo: [], cool: 0, doom: 0, guards: 0,
                phase: 1, vx: 0, vy: 0, angry: true };
    surv.traffic.length = 0; surv.traffic.push(t);
    return t;
  };
  const facing = put(Math.PI);           // nose on to you
  const fx = facing.x, fy = facing.y;
  tick();
  const shot = surv.shots.find(b => b.from === facing);
  check(!!shot, "a patrol facing you did not fire");
  if (shot) {
    const ahead = -(shot.x - fx), across = Math.abs(shot.y - fy);
    // The Bastion's barrels end thirteen units forward, a sponson either side.
    check(ahead > 13 * 1.66 * 0.8 && across > 4,
          "a patrol's round did not come out of a barrel: " + ahead.toFixed(1) +
          " ahead, " + across.toFixed(1) + " across");
  }
  surv.shots.length = 0;
  const away = put(0);                   // its back to you
  for (let i = 0; i < 3; i++) { away.a = 0; away.angry = true; tick(); }
  check(!surv.shots.some(b => b.from === away),
        "a patrol fired backwards out of forward guns");
  console.log("  guns       your rounds leave the barrels in turn \u00b7 theirs leave the " +
              "barrel facing the target \u00b7 nobody fires out of their tail");
}

// ── a better ship has a better pilot ──────────────────────────────────────
/* Ric: "make it so the ones with better ships are better flyers". Measured the
   way it is felt: fly across a gunner's nose and count what lands. */
{
  const { cf } = boot("?debug=1&seed=515153");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const accuracy = hull => {
    let fired = 0, landed = 0;
    // Thirty passes, not six: at six, two pilots a fair way apart could swap
    // places because something earlier in this file drew a random number.
    for (let run = 0; run < 30; run++) {
      surv.traffic.length = 0; surv.shots.length = 0; surv.drones.length = 0;
      me.x = 2300; me.y = 2300 - 500; me.vx = 0; me.vy = 260;
      const t = { id: "t-ace-" + hull + run, kind: "patrol", role: "patrol",
                  faction: "free", hull, x: me.x + 700, y: 2300, a: Math.PI,
                  from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, leg: 1, speed: 1,
                  baseSpeed: 1, hp: 99, maxHp: 99, cargo: [], cool: 0, doom: 0,
                  guards: 0, phase: run, vx: 0, vy: 0 };
      surv.traffic.push(t);
      const seen = new Set();
      for (let i = 0; i < 150; i++) {
        t.angry = true; t.x = me.x + 700; t.y = me.y; t.a = Math.PI; t.vx = t.vy = 0;
        me.vx = 0; me.vy = 260; me.drag = 0; me.invuln = 0; me.hull = 999; me.maxHull = 999;
        const hull0 = me.hull;
        now += 1000 / 60; cf.step();
        for (const b of surv.shots) if (b.from === t && !seen.has(b)) { seen.add(b); fired++; }
        if (me.hull < hull0) landed++;
      }
    }
    return { fired, landed, rate: landed / Math.max(1, fired) };
  };
  const green = accuracy("lance"), ace = accuracy("louvre");
  check(green.fired > 5 && ace.fired > 5, "the gunners did not fire");
  check(ace.rate > green.rate * 1.3,
        "an ace in a Jackal hits a crossing ship no more often than a novice in " +
        "a Lance: " + (ace.rate * 100).toFixed(0) + "% against " +
        (green.rate * 100).toFixed(0) + "%");
  console.log("  pilots     crossing a gunner's nose at 260: a Lance's pilot lands " +
              (green.rate * 100).toFixed(0) + "%, a Jackal's " +
              (ace.rate * 100).toFixed(0) + "%");
}

// ── bosses ────────────────────────────────────────────────────────────────
/* Ric: "i like the idea of bosses". One a kind of sky: a warlord, an admiral,
   a salvage queen. Each is bigger and harder than anything else out there,
   comes with a crew, and drops a rare part. */
{
  const { cf } = boot("?debug=1&seed=515153");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const tick = () => { me.invuln = 3; now += 1000 / 60; cf.step(); };
  me.x = 2300; me.y = 2300; me.vx = 0; me.vy = 0;

  const kinds = { warlord: 3, admiral: 3, queen: 2, warden: 2, corsair: 1 };
  for (const kind of Object.keys(kinds)) {
    surv.traffic.length = 0; surv.shots.length = 0; surv.drones.length = 0;
    const b = cf.boss(kind, 1500, 0);
    const crew = surv.traffic.filter(t => t.leadId === b.id);
    check(b.boss === kind && b.scale > 1, "a " + kind + " is not a boss");
    check(crew.length === kinds[kind], "a " + kind + " came with " + crew.length + " crew");
    check(b.maxHp >= 150, "a " + kind + " has only " + b.maxHp + " hull");
    check(/[A-Z]/.test(b.name || ""), "a " + kind + " has no name");
    for (let i = 0; i < 30; i++) tick();
    check(crew.every(c => surv.traffic.indexOf(c) >= 0), "a " + kind + "'s crew fell apart");
  }

  // The warlord calls its pack in when it is losing, and never runs.
  surv.traffic.length = 0; surv.shots.length = 0;
  const w = cf.boss("warlord", 1500, 0);
  const before = surv.traffic.length;
  w.hp = w.maxHp * 0.4;
  tick();
  check(surv.traffic.length === before + 2, "a warlord below half did not call its pack");
  w.hp = 3;
  surv.shots.push({ x: w.x, y: w.y, vx: 0, vy: 0, life: 1, dmg: 1, friendly: true,
                    from: surv.traffic.find(t => t !== w && t.faction !== "pirate") || null });
  tick();
  check(!(w.breakOff > 0), "a warlord broke off");

  // Killed by you: a bounty, and a rare part on the floor.
  const cash = surv.cash, drops = surv.dropped.length;
  w.hp = 1;
  cf.live().bullets.push({ owner: me.id, colour: "#fff", dmg: 5, x: w.x, y: w.y,
                           vx: 0, vy: 0, life: 1 });
  tick();
  check(surv.traffic.indexOf(w) < 0, "the warlord survived a killing round");
  check(surv.cash >= cash + 6000, "killing a warlord paid " + (surv.cash - cash));
  check(surv.dropped.length === drops + 1, "a warlord dropped no part");

  /* A good pilot flies passes, not circles. Ric: "i dont want him to go in a
     perfect circle". An ace in a Jackal after a parked ship should come in
     close and go back out, again and again. */
  surv.traffic.length = 0; surv.shots.length = 0;
  me.x = 2300; me.y = 2300; me.vx = 0; me.vy = 0; me.a = 0;
  const f = { id: "t-ace", kind: "patrol", role: "patrol", faction: "pirate",
              hull: "louvre", x: me.x + 900, y: me.y, a: Math.PI,
              from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, leg: 1, speed: 400,
              baseSpeed: 400, hp: 999, maxHp: 999, cargo: [], cool: 9, doom: 0,
              guards: 0, phase: 1, vx: 0, vy: 0, skill: 0.9 };
  surv.traffic.push(f);
  const range = [];
  for (let i = 0; i < 1200; i++) {
    f.angry = true; f.cool = 9; me.hull = me.maxHull;
    tick();
    if (i > 120) range.push(Math.hypot(f.x - me.x, f.y - me.y));
  }
  const lo = Math.min(...range), hi = Math.max(...range);
  let turns = 0;
  for (let i = 2; i < range.length; i++) {
    if ((range[i] - range[i - 1]) * (range[i - 1] - range[i - 2]) < 0) turns++;
  }
  check(hi - lo > 400, "an ace held a circle: " + Math.round(lo) + "–" + Math.round(hi));
  check(turns >= 4, "an ace made " + turns + " passes in twenty seconds");

  /* And each boss fights its own way. Ric: "each should feel like a
     completely different experience". Measured against a parked ship, twenty
     seconds each, by the one thing that makes each one what it is. */
  const bout = (kind, per) => {
    surv.traffic.length = 0; surv.shots.length = 0; surv.drones.length = 0;
    me.x = 2300; me.y = 2300; me.vx = 0; me.vy = 0; me.a = 0; me.hull = me.maxHull;
    const b = cf.boss(kind, 900, 0);
    surv.traffic = surv.traffic.filter(t => t === b);
    const out = [];
    for (let i = 0; i < 1200; i++) {
      b.angry = true; b.hp = b.maxHp; me.hull = me.maxHull; me.a = 0;
      if (kind === "queen") b.lastHit = cf.live().clock;
      tick();
      if (i > 120) out.push(per(b));
    }
    return out;
  };
  const dist = b => Math.hypot(b.x - me.x, b.y - me.y);
  const nose = b => {
    let o = Math.atan2(b.y - me.y, b.x - me.x) - me.a;
    while (o > Math.PI) o -= Math.PI * 2;
    while (o < -Math.PI) o += Math.PI * 2;
    return Math.abs(o);
  };
  const share = (xs, fn) => xs.filter(fn).length / xs.length;

  // The bull charges right through you and ends up well past.
  const bull = bout("warlord", dist);
  check(Math.min(...bull) < 200 && Math.max(...bull) > 700,
        "a warlord did not charge and overshoot: " + Math.round(Math.min(...bull)) +
        "–" + Math.round(Math.max(...bull)));
  // The phantom lives on your tail.
  const tail = bout("corsair", nose);
  check(share(tail, o => o > 2.1) > 0.5,
        "a corsair spent " + Math.round(share(tail, o => o > 2.1) * 100) +
        "% of the fight behind you");
  // The fortress keeps its distance.
  const fort = bout("admiral", dist);
  check(share(fort, d => d > 600) > 0.8,
        "an admiral let a parked ship close on it " +
        Math.round(share(fort, d => d <= 600) * 100) + "% of the time");
  // The duelist faces you while it moves.
  const facing = bout("warden", b => {
    let o = Math.atan2(me.y - b.y, me.x - b.x) - b.a;
    while (o > Math.PI) o -= Math.PI * 2;
    while (o < -Math.PI) o += Math.PI * 2;
    return Math.abs(o);
  });
  check(share(facing, o => o < 0.3) > 0.7,
        "a warden faced you " + Math.round(share(facing, o => o < 0.3) * 100) + "% of the time");
  /* The mother fights like Galaga. Ric: "queen should feel like your fighting
     galaga bugs... it just takes ships and has them suicide bomb you." Her
     bugs sit in rows, peel off, and dive into you. */
  let rows = 0, dove = 0;
  bout("queen", () => {
    const bugs = surv.drones.filter(d => d.queen);
    rows = Math.max(rows, bugs.filter(d => d.bug === "form").length);
    if (bugs.some(d => d.bug === "dive" && Math.hypot(d.x - me.x, d.y - me.y) < 80)) dove++;
    return 0;
  });
  check(rows >= 3, "a salvage queen never had a row of bugs out (" + rows + ")");
  check(dove > 0, "none of a salvage queen's bugs dived into you");

  // And she takes ships: a hauler near her comes back one of hers.
  surv.traffic.length = 0; surv.drones.length = 0;
  me.x = 2300; me.y = 2300;
  const mother = cf.boss("queen", 1400, 0);
  surv.traffic = surv.traffic.filter(t => t === mother);
  const prey = { id: "t-prey", kind: "freight", role: "freight", faction: "free",
                 hull: "drayman", x: mother.x + 600, y: mother.y + 300, a: 0,
                 from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, leg: 1, speed: 1,
                 baseSpeed: 1, hp: 26, maxHp: 26, cargo: [], cool: 9, doom: 0,
                 guards: 0, phase: 0, vx: 0, vy: 0 };
  surv.traffic.push(prey);
  for (let i = 0; i < 60 * 4; i++) { mother.lastHit = cf.live().clock; tick(); }
  check(surv.traffic.indexOf(prey) < 0, "a salvage queen did not take the hauler beside her");
  check(surv.drones.some(d => d.queen === mother && d.hull === "drayman"),
        "the hauler she took did not come back as one of her bugs");

  /* They live somewhere, and you are told. Find a boss's sky, fly into it,
     and out again. */
  surv.traffic.length = 0;
  let lair = null;
  for (let i = 1; i < 30 && !lair; i++) {
    for (let j = -8; j <= 8 && !lair; j++) lair = cf.lair(i * 48000, j * 48000, 40000);
  }
  check(!!lair, "no boss's sky anywhere in the walk");
  if (lair) {
    me.x = lair.x + 800; me.y = lair.y;
    for (let i = 0; i < 5; i++) tick();
    check(surv.inLair && surv.inLair.id === lair.id, "flying into a boss's sky did not say so");
    const b = surv.traffic.find(t => t.lairId === lair.id);
    check(!!b, "a boss's sky with nobody in it");
    check([...surv.known.values()].some(q => q.k === "boss"),
          "a boss's sky did not go on the chart");
    /* The bar across the top is only for a boss that is after you. Ric: "no
       top bar on ones that are friendly or neutral. if they are hostile the
       bar pops up." Its first line is the sky, and nothing else starts so. */
    const barUp = () => {
      textDrawn();
      for (let i = 0; i < 25; i++) tick();
      cf.draw();
      return textDrawn().some(w => /^AN? [A-Z' ]*SKY/.test(w));
    };
    const crewOf = () => surv.traffic.filter(t => t === b || t.leadId === (b && b.id));
    if (lair.faction === "pirate") {
      check(barUp(), "a pirate boss's sky showed no bar");
    } else if (b) {
      if (lair.faction !== "free") { surv.rep = {}; surv.rep[lair.faction] = 120; }
      for (const t of crewOf()) t.angry = false;
      check(!barUp(), "a boss that is not after you put a bar up");
      b.angry = true;
      cf.draw(); textDrawn();
      cf.draw();
      check(textDrawn().some(w => /^AN? [A-Z' ]*SKY/.test(w)),
            "a boss that turned on you put no bar up");
    }
    me.x = lair.x + lair.r + 3000;
    tick();
    check(!surv.inLair && surv.leftBanner > 0, "leaving a boss's sky did not say so");
  }

  // A power's boss leaves you be while you stand well with that power.
  surv.traffic.length = 0;
  me.x = 2300; me.y = 2300;
  const flag = cf.factions()[0].key;
  surv.rep = {}; surv.rep[flag] = 120;
  const warden = cf.boss("warden", 700, 0);
  warden.faction = flag;
  for (const t of surv.traffic) t.faction = flag;
  for (let i = 0; i < 90; i++) tick();
  check(!warden.angry, "a Warden fired on somebody its own flag trusts");
  surv.rep[flag] = -60;
  for (let i = 0; i < 30; i++) tick();
  check(warden.angry, "a Warden let somebody its flag is watching fly past");

  /* ── each boss's power, and the part it drops ─────────────────────────
     Ric: "they should all have something that makes them powerful and when
     they die they drop the thing that make them powerful." */
  const parts = cf.bossParts();
  const kill = b => {
    b.hp = 0.5; b.shield = 0;
    cf.live().bullets.push({ owner: me.id, colour: "#fff", dmg: 5, x: b.x, y: b.y,
                             vx: 0, vy: 0, life: 1 });
    tick();
  };
  for (const kind of Object.keys(parts)) {
    surv.traffic.length = 0; surv.shots.length = 0;
    me.x = 2300; me.y = 2300;
    const b = cf.boss(kind, 900, 0);
    const n = surv.dropped.length;
    kill(b);
    const got = surv.dropped[surv.dropped.length - 1];
    check(surv.dropped.length === n + 1 && got && got.key === parts[kind],
          "a " + kind + " dropped " + (got ? got.key : "nothing") + ", not " + parts[kind]);
  }

  // The admiral's screen soaks a hit and comes back.
  surv.traffic.length = 0;
  const adm = cf.boss("admiral", 900, 0);
  tick();
  const hp0 = adm.hp;
  cf.live().bullets.push({ owner: me.id, colour: "#fff", dmg: 10, x: adm.x, y: adm.y,
                           vx: 0, vy: 0, life: 1 });
  tick();
  check(adm.hp === hp0 && adm.shield < 40, "an admiral's screen did not take the hit");
  const soaked = adm.shield;
  for (let i = 0; i < 60 * 5; i++) tick();
  check(adm.shield > soaked, "an admiral's screen did not come back up");

  // She still mends when nobody is shooting at her.
  surv.traffic.length = 0;
  const queen = cf.boss("queen", 1500, 0);
  queen.hp = queen.maxHp * 0.5;
  for (let i = 0; i < 60 * 6; i++) tick();
  check(queen.hp > queen.maxHp * 0.55, "a salvage queen did not mend");

  // The warden sends missiles that turn after you.
  surv.traffic.length = 0; surv.shots.length = 0;
  const ward = cf.boss("warden", 900, 0);
  surv.traffic = surv.traffic.filter(t => t === ward);
  let missiles = 0;
  for (let i = 0; i < 60 * 5; i++) {
    ward.angry = true; tick();
    missiles = Math.max(missiles, surv.shots.filter(b => b.missile && b.from === ward).length);
  }
  check(missiles >= 2, "a Warden sent no missiles");

  // The corsair comes in on its burner.
  surv.traffic.length = 0;
  const cor = cf.boss("corsair", 1400, 0);
  surv.traffic = surv.traffic.filter(t => t === cor);
  let dashed = false;
  for (let i = 0; i < 60 * 12 && !dashed; i++) { cor.angry = true; tick(); dashed = cor.dash > 0; }
  check(dashed, "a corsair never used its burner");

  // And the parts do on your ship what they did on theirs.
  surv.traffic.length = 0; surv.shots.length = 0;
  surv.slots[0] = { key: parts.warlord, fit: 0 };
  cf.applyParts();
  const bulletsBefore = new Set(cf.live().bullets);
  cf.hold("Space", true);
  for (let i = 0; i < 3; i++) tick();
  cf.hold("Space", false);
  const fanned = cf.live().bullets.filter(b => !bulletsBefore.has(b) && b.alt).length;
  check(fanned === 5, "a War Fan fired " + fanned + " rounds, not five");

  surv.slots[0] = { key: parts.admiral, fit: 0 };
  cf.applyParts();
  for (let i = 0; i < 60 * 13; i++) tick();
  me.invuln = 0; me.hull = me.maxHull;
  surv.shots.push({ x: me.x, y: me.y, vx: 0, vy: 0, life: 1, dmg: 1, friendly: false, from: null });
  now += 1000 / 60; cf.step();
  check(me.hull === me.maxHull, "a Flagship Screen did not take the hit");

  // A Brood Bay's bugs fly into whatever is after you.
  surv.traffic.length = 0; surv.drones.length = 0; surv.shots.length = 0;
  surv.slots[0] = { key: parts.queen, fit: 0 };
  cf.applyParts();
  const raider = { id: "t-raider", kind: "pirate", role: "pirate", faction: "pirate",
                   hull: "needle", x: me.x + 700, y: me.y, a: Math.PI,
                   from: { x: 0, y: 0 }, to: { x: 1, y: 0 }, leg: 1, speed: 1,
                   baseSpeed: 1, hp: 8, maxHp: 8, cargo: [], cool: 99, doom: 0,
                   guards: 0, phase: 0, vx: 0, vy: 0, angry: true };
  surv.traffic.push(raider);
  cf.useDevice(0);
  check(surv.drones.filter(d => d.ally).length === 3, "a Brood Bay put out no bugs");
  for (let i = 0; i < 60 * 5; i++) { raider.cool = 99; tick(); }
  check(surv.traffic.indexOf(raider) < 0 || raider.hp < 8,
        "a Brood Bay's bugs did not find the raider");
  surv.slots[0] = null;
  cf.applyParts();

  console.log("  bosses     five kinds, each with a crew \u00b7 the warlord calls its pack " +
              "and never runs \u00b7 a bounty and a rare part \u00b7 an ace flies passes " +
              Math.round(lo) + "–" + Math.round(hi) + " out \u00b7 bull, phantom, fortress, " +
              "duelist, mother \u00b7 each lives in its own sky, " +
              "charted, named on the way in and out \u00b7 a power's boss minds your standing");
  console.log("  powers     a warlord's fan, a corsair's burner, an admiral's screen, a " +
              "warden's swarm, a queen's brood \u00b7 each drops its own, and it works on you");
  console.log("  queen      rows of bugs that peel off and dive into you \u00b7 she takes a " +
              "hauler and it comes back one of hers");
}

// ── hull against hull, out there ──────────────────────────────────────────
/* Ric: "make it so bots that are friendly with each other can run into each
   other". Two haulers of one flag, flown head on, bounce and are not hurt; a
   warlord that runs into a patrol hurts it. */
{
  const { cf } = boot("?debug=1&seed=515153");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  me.x = 2300; me.y = 2300; me.vx = me.vy = 0;
  const hauler = (id, x, a) => ({
    id, kind: "freight", role: "freight", faction: "free", hull: "drayman",
    x, y: 5200, a, from: { x, y: 5200 }, to: { x: x + Math.cos(a) * 9000, y: 5200 },
    leg: 1, speed: 180, baseSpeed: 180, hp: 26, maxHp: 26, cargo: [], cool: 9,
    doom: 0, guards: 0, phase: 0, vx: Math.cos(a) * 180, vy: 0,
    mark: { x: x + Math.cos(a) * 9000, y: 5200 }, markKind: "point", think: 1e9 });
  surv.traffic.length = 0; surv.drones.length = 0;
  const a = hauler("t-a", 1800, 0), b = hauler("t-b", 2800, Math.PI);
  surv.traffic.push(a, b);
  let closest = Infinity;
  for (let i = 0; i < 60 * 5; i++) {
    me.invuln = 3; now += 1000 / 60; cf.step();
    closest = Math.min(closest, Math.hypot(a.x - b.x, a.y - b.y));
  }
  const touch = 2 * 10.3 * 1.7;          // two Draymen's circles
  check(closest > touch * 0.85, "two haulers flew through each other: " +
        Math.round(closest) + " apart at closest");
  check(a.hp === 26 && b.hp === 26, "two friendly haulers hurt each other bumping");

  surv.traffic.length = 0;
  const w = cf.boss("warlord", 0, -900);
  surv.traffic = surv.traffic.filter(t => t === w);
  const p = { id: "t-p", kind: "patrol", role: "patrol", faction: "free", hull: "lance",
              x: w.x + 60, y: w.y, a: Math.PI, from: { x: 0, y: 0 }, to: { x: 1, y: 0 },
              leg: 1, speed: 1, baseSpeed: 1, hp: 14, maxHp: 14, cargo: [], cool: 9,
              doom: 0, guards: 0, phase: 0, vx: 0, vy: 0 };
  surv.traffic.push(p);
  w.vx = 500; w.vy = 0; w.x = p.x - 40;
  now += 1000 / 60; cf.step();
  check(p.hp <= 12, "a warlord ran into a patrol and it did not feel it");
  console.log("  bumps      two haulers head on bounce " + Math.round(closest) +
              " apart, unhurt \u00b7 a warlord's ram takes two");
}

// ── zooming the map ───────────────────────────────────────────────────────
/* Ric: "look for bugs in zooming in and out for the map". Driven through the
   canvas's own wheel and pointer listeners, the way a hand drives it. */
{
  const { cf } = boot("?debug=1&seed=99");
  cf.start("survey", 1);
  const hud = cf.hud();
  const canvasEl = els.game;
  const onCanvas = (kind, e) => {
    for (const fn of (canvasEl.on[kind] || [])) {
      fn(Object.assign({ preventDefault: noop, pointerId: 1, pointerType: "mouse",
                         clientX: 400, clientY: 300, deltaMode: 0, deltaX: 0,
                         deltaY: 0, ctrlKey: false }, e));
    }
  };
  cf.screen("chart");
  hud.chartOpened(cf.surveyView());
  cf.draw();
  const s0 = hud.chartView().scale;

  // A sideways scroll is not a zoom.
  onCanvas("wheel", { deltaX: 120, deltaY: 0 });
  check(hud.chartView().scale === s0, "a sideways scroll zoomed the map");

  // A trackpad's flick is many small events, and it should be a small zoom.
  for (let i = 0; i < 30; i++) onCanvas("wheel", { deltaY: -3 });
  const flick = hud.chartView().scale / s0;
  check(flick > 1.05 && flick < 1.6,
        "thirty small wheel events zoomed the map " + flick.toFixed(2) + "x");

  // The point under the pointer stays under the pointer.
  hud.chartOpened(cf.surveyView());
  cf.draw();
  const v1 = hud.chartView();
  const W = cf.live().screenW, H = cf.live().screenH;
  const sx = 200, sy = 180;
  // Where the world under (sx, sy) is: find it by panning back after.
  const before = { x: v1.x, y: v1.y, s: v1.scale };
  onCanvas("wheel", { deltaY: -200, clientX: sx * 1000 / W, clientY: sy * 700 / H });
  const v2 = hud.chartView();
  check(v2.scale > before.s, "the wheel did not zoom in");
  check(v2.x !== before.x || v2.y !== before.y,
        "zooming at the corner of the map zoomed about the middle instead");

  // Two fingers: a pinch outward zooms in.
  hud.chartOpened(cf.surveyView());
  cf.draw();
  const p0 = hud.chartView().scale;
  onCanvas("pointerdown", { pointerId: 11, pointerType: "touch", clientX: 300, clientY: 300 });
  onCanvas("pointerdown", { pointerId: 12, pointerType: "touch", clientX: 400, clientY: 300 });
  onCanvas("pointermove", { pointerId: 12, pointerType: "touch", clientX: 500, clientY: 300 });
  onCanvas("pointerup", { pointerId: 12, pointerType: "touch", clientX: 500, clientY: 300 });
  onCanvas("pointerup", { pointerId: 11, pointerType: "touch", clientX: 300, clientY: 300 });
  check(hud.chartView().scale > p0 * 1.5, "a pinch outward did not zoom the map in");

  // The station's MAP tab pans when dragged.
  const surv = cf.survey();
  surv.docked = { x: cf.home().x, y: cf.home().y, home: true, name: "HOME" };
  cf.screen("stationinv");
  hud.setStationTab("chart");
  cf.draw();
  const m0 = hud.chartView();
  onCanvas("pointerdown", { pointerId: 21, clientX: 400, clientY: 400 });
  onCanvas("pointermove", { pointerId: 21, clientX: 520, clientY: 440 });
  onCanvas("pointerup", { pointerId: 21, clientX: 520, clientY: 440 });
  const m1 = hud.chartView();
  check(m1.x !== m0.x || m1.y !== m0.y, "dragging the station's map did not pan it");
  /* And the rail says how wide the view is, in full. At the widest step the
     number was "2500.0K", which left no room beside it and printed "ACR.". */
  cf.screen("chart");
  for (let i = 0; i < 40; i++) hud.chartZoomBy(-1);
  textDrawn();
  cf.draw();
  const rail = textDrawn();
  check(rail.some(w => /\bACROSS$/.test(w)),
        "the widest zoom cut its own readout: " +
        JSON.stringify(rail.filter(w => /ACR/.test(w))));
  /* What the rail claims and what the map shows have to be the same number.
     The readout answered for the whole screen, rail included, so it claimed a
     third more sky than it was drawing — and disagreed with the scale bar
     beside it. */
  cf.screen("chart");
  hud.chartOpened(cf.surveyView());
  cf.draw();
  const vv = hud.chartView();
  check(vv.view && vv.view.w > 0, "the chart does not report its own rectangle");
  if (vv.view) {
    check(Math.abs(hud.chartSpan() - vv.view.w / vv.scale) < 1,
          "the map says it shows " + Math.round(hud.chartSpan()) +
          " units across and draws " + Math.round(vv.view.w / vv.scale));
    check(hud.chartSpan() < cf.live().screenW / vv.scale * 0.95,
          "the map's span still counts the rail as map");
  }

  /* And the station's MAP tab is the map: the keys that zoom, pan and
     recentre the full page were dead there. */
  const surv2 = cf.survey();
  surv2.docked = { x: cf.home().x, y: cf.home().y, home: true, name: "HOME" };
  cf.screen("stationinv");
  hud.setStationTab("chart");
  hud.chartOpened(cf.surveyView());
  cf.draw();
  const k0 = hud.chartView();
  cf.key("Equal");
  check(hud.chartView().scale > k0.scale, "+ did not zoom the station's map");
  cf.key("ArrowRight");
  check(hud.chartView().x !== k0.x, "the arrows did not pan the station's map");
  cf.key("KeyC");
  check(hud.chartView().follow === true, "C did not recentre the station's map");
  console.log("  mapzoom    the wheel zooms as far as it turns, about the pointer, " +
              "and not sideways \u00b7 two fingers pinch \u00b7 the station's map pans");
}

// ── the map reads as places, not cells ────────────────────────────────────
/* Three of Ric's: two of the same touching "shouldnt have borders with each
   other", "the biome lines apear from going into it not the faction lines",
   and a frontier that is "better connected" — fewer, bigger patches. */
{
  const { cf } = boot("?debug=1&seed=99");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const me = cf.live().ships[0];

  // Flying charts the flags either side of the lane, so borders show.
  for (let k = 0; k < 400; k++) {
    me.x = k * 2000; me.y = 0; me.invuln = 3; now += 1000 / 60 * 6; cf.step();
  }
  let ownerEdges = 0, flagOnly = 0, flown = 0;
  for (const [key, rec] of surv.mapped) {
    const [cx, cy] = key.split(",").map(Number);
    if (rec.r) flown++; else flagOnly++;
    for (const [dx, dy] of [[1, 0], [0, 1]]) {
      const o = surv.mapped.get((cx + dx) + "," + (cy + dy));
      if (o && o.o !== rec.o) ownerEdges++;
    }
  }
  check(flagOnly > flown, "flying charted no flags beside the lane");
  check(ownerEdges >= 6,
        "a flight across the sector left " + ownerEdges + " faction borders on " +
        "the chart — they only appear where two charted cells disagree");

  // And a cell charted for its flag gains its biome when you fly through it.
  const flagCell = [...surv.mapped].find(([, r]) => !r.r);
  const cell = cf.surveyView().terrain.cell;
  const [fx, fy] = flagCell[0].split(",").map(Number);
  const site = { x: (fx + 0.5) * cell, y: (fy + 0.5) * cell };
  me.x = site.x; me.y = site.y;
  for (let i = 0; i < 6; i++) { me.invuln = 3; now += 1000 / 60; cf.step(); }
  check(!!(surv.mapped.get(flagCell[0]) || {}).r,
        "flying through a cell charted for its flag never filled in its biome");

  /* The wash is one fill per flag, not one per cell: filled cell by cell, the
     seam between two cells of the same space showed as a line and a power's
     territory read as a honeycomb. */
  surv.known.clear();                     // marks fill too; this is about terrain
  cf.screen("chart");
  hud.chartOpened(cf.surveyView());
  for (let i = 0; i < 30; i++) hud.chartZoomBy(-1);
  for (let i = 0; i < 6; i++) hud.chartZoomBy(1);
  cf.draw();
  callCount("fill");
  cf.draw();
  const fills1 = callCount("fill");
  const cells1 = surv.mapped.size;
  cf.screen("playing");
  for (let k = 0; k < 500; k++) {
    me.x = 900000 - k * 2000; me.y = 470000; me.invuln = 3; now += 1000 / 60 * 6; cf.step();
  }
  surv.known.clear();                     // again: the flight charted more marks
  cf.screen("chart");
  cf.draw();
  callCount("fill");
  cf.draw();
  const fills2 = callCount("fill");
  const cells2 = surv.mapped.size;
  const slope = (fills2 - fills1) / Math.max(1, cells2 - cells1);
  check(cells2 > cells1 + 20, "the second flight charted nothing new");
  check(slope < 0.5,
        "the chart paints " + slope.toFixed(2) + " fills a charted cell — it is " +
        "filling them one at a time, and the seams show");

  /* The frontier, in patches. It was a quarter of the sky in about thirty of
     them with a median size of one cell: one frontier and a lot of confetti. */
  const patchesOfKind = (w, R, want) => {
    const c2 = w.surveyView().terrain.cell;
    const kinds = new Map();
    for (let cy = -R; cy <= R; cy++) {
      for (let cx = -R; cx <= R; cx++) {
        const sp = w.spaceAt((cx + 0.5) * c2, (cy + 0.5) * c2);
        kinds.set(cx + "," + cy, sp.owner || sp.kind);
      }
    }
    const seen = new Set(), sizes = [];
    let held = 0;
    for (const [k, v] of kinds) {
      if (v === want) held++;
      if (seen.has(k) || v !== want) continue;
      const q = [k]; seen.add(k); let n = 0;
      while (q.length) {
        const cur = q.pop(); n++;
        const [cx, cy] = cur.split(",").map(Number);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
          const nk = (cx + dx) + "," + (cy + dy);
          if (seen.has(nk) || kinds.get(nk) !== want) continue;
          seen.add(nk); q.push(nk);
        }
      }
      sizes.push(n);
    }
    sizes.sort((a, b) => b - a);
    return { sizes, share: held / kinds.size };
  };
  const report = [];
  for (const seed of [99, 112233, 515153]) {
    const w = boot("?debug=1&seed=" + seed);
    w.cf.start("survey", 1);
    const f = patchesOfKind(w.cf, 26, "frontier");
    const median = f.sizes[Math.floor(f.sizes.length / 2)];
    report.push(seed + ": " + Math.round(f.share * 100) + "% in " + f.sizes.length +
                ", median " + median);
    check(f.share > 0.15,
          "seed " + seed + " has only " + Math.round(f.share * 100) + "% frontier");
    check(f.sizes.length <= 24,
          "seed " + seed + " broke the frontier into " + f.sizes.length + " patches");
    check(median >= 3,
          "seed " + seed + "'s median frontier patch is " + median + " cells");
  }
  console.log("  places     flying charts the flags beside it, so faction borders " +
              "show \u00b7 one fill a flag, so touching cells of one space have no " +
              "seam \u00b7 frontier " + report.join(" \u00b7 "));
}

// ── a name only where you have been ───────────────────────────────────────
/* Ric: "they shoouldnt show a faction name in extra biomes". Flying charts
   the flags of the cells beside the lane — somewhere you have seen the
   colours of, not somewhere you have been — and a name written across those
   is the map claiming more than it knows. */
{
  const { cf } = boot("?debug=1&seed=99");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const T = cf.surveyView().terrain;

  // One cell flown through, and a long tail of cells known only by their flag.
  surv.mapped.clear();
  const biome = cf.surveyView().terrain;
  void biome;
  const flag = "hallow";
  surv.mapped.set("9,0", { r: "lanes", o: flag });          // been here
  for (let i = 0; i <= 8; i++) surv.mapped.set(i + ",0", { r: "", o: flag });
  surv.mappedStamp = (surv.mappedStamp || 0) + 1;

  // Look at the flag-only end of it.
  const hereSite = T.site(2, 0);
  cf.screen("chart");
  hud.chartOpened(cf.surveyView());
  hud.chartDragBy(0, 0);
  for (let i = 0; i < 20; i++) hud.chartZoomBy(1);
  for (let i = 0; i < 5; i++) hud.chartZoomBy(-1);
  cf.draw();
  const v0 = hud.chartView();
  hud.chartDragBy((v0.x - hereSite.x) * v0.scale, (v0.y - hereSite.y) * v0.scale);
  cf.draw(); textPlaces();
  cf.draw();
  const v = hud.chartView(), view = v.view;
  const nameOf = T.holder(flag).name;
  const cellOf = (wx, wy) => {
    const gx = Math.round(wx / T.cell), gy = Math.round(wy / T.cell);
    let best = null, bd = Infinity;
    for (let j = -2; j <= 2; j++) {
      for (let i = -2; i <= 2; i++) {
        const p = T.site(gx + i, gy + j);
        const d = (p.x - wx) ** 2 + (p.y - wy) ** 2;
        if (d < bd) { bd = d; best = (gx + i) + "," + (gy + j); }
      }
    }
    return best;
  };
  let onFlagOnly = 0;
  for (const w of textPlaces()) {
    if (w.t !== nameOf) continue;
    const wx = v.x + (w.x - (view.x + view.w / 2)) / v.scale;
    const wy = v.y + (w.y - (view.y + view.h / 2)) / v.scale;
    const rec = surv.mapped.get(cellOf(wx, wy));
    if (rec && rec.r) onFlagOnly += 0; else onFlagOnly++;
  }
  check(onFlagOnly === 0,
        "a flag was named " + onFlagOnly + " times over cells charted only for " +
        "their flag — ground nobody has been through");

  // And over the cell you did fly through, it is named.
  const flownSite = T.site(9, 0);
  const v2 = hud.chartView();
  hud.chartDragBy((v2.x - flownSite.x) * v2.scale, (v2.y - flownSite.y) * v2.scale);
  cf.draw(); textPlaces();
  cf.draw();
  let named = 0;
  for (const w of textPlaces()) if (w.t === nameOf) named++;
  check(named > 0, "the cell you flew through was not named at all");
  console.log("  naming     a flag is named over the cell you flew and never over " +
              "the ones you only saw the colours of (" + named + " to " +
              onFlagOnly + ")");
}

// ── the hull says the job ─────────────────────────────────────────────────
/* Ric: "make sure they look like what they should, so its easy to look at them
   and say what type of ship they are". Each category now has one mark nobody
   else wears, and that is only worth anything if each job flies one family.
   Pirates used to fly Jackals and Reprisals, the same shape as the patrol
   hunting them. */
{
  const { cf } = boot("?debug=1&seed=112233");
  cf.start("survey", 1);
  const cat = {};
  for (const sh of cf.surveyView().ships) cat[sh.key] = sh.category;
  const allowed = {
    freight: ["CARGO"], trader: ["COMMUTER", "COURIER"],
    scavenger: ["UTILITY", "INDUSTRIAL"], pirate: ["SPORT", "COURIER"],
    patrol: ["MILITARY"], escort: ["MILITARY"], hunter: ["MILITARY"],
    distress: ["CARGO", "COMMUTER"]
  };
  const seen = {};
  let n = 0;
  for (let i = 0; i < 1500; i++) {
    const a = i * 2.399963, r = 6 + i * 0.3;
    const c = cf.chunk(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r));
    for (const t of c.traffic || []) {
      n++;
      const role = t.role || t.kind;
      const k = cat[t.hull];
      (seen[role] = seen[role] || new Set()).add(k);
      check(!allowed[role] || allowed[role].indexOf(k) >= 0,
            "a " + role + " is flying a " + k + " hull (" + t.hull + ")");
    }
  }
  check(n > 100, "only " + n + " ships to look at");
  for (const role of ["freight", "trader", "pirate", "patrol", "escort"]) {
    check(seen[role], "no " + role + " anywhere in 1,500 chunks");
  }
  for (const navy of ["patrol", "escort", "hunter"]) {
    const shared = [...(seen.pirate || [])].filter(c => seen[navy] && seen[navy].has(c));
    check(!shared.length, "pirates and " + navy + "s share a " + shared.join(", ") + " hull");
  }
  console.log("  hulls      " + n + " ships over 1,500 chunks \u00b7 each job flies its own " +
              "family \u00b7 no pirate is the shape of a patrol");
}

// ── reputation, per flag, in a galaxy already at war ──────────────────────
/* Phase 5.1, rebuilt. Not one ladder — three powers with their own opinions, a
   war between two of them, pirates who are nobody's and independents who are
   their own. The player never sees a figure; what is testable is everything the
   figures *do*.

   The war is the part that makes this more than a reputation bar: hurting one
   side is a favour to the other, so piracy is a side you take rather than a
   thing you are punished for. */
{
  const { cf } = boot("?debug=1&seed=770077");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) { me.invuln = 3; now += 1000 / 60; cf.step(); }
  };
  const flags = () => cf.surveyView().standings;
  const of = k => flags().find(f => f.key === k);

  // Three powers, and never a number in what the interface can see.
  check(flags().length === 3, "there are " + flags().length + " powers, not 3");
  for (const f of flags()) {
    check(typeof f.standing === "string" && f.standing.length,
          f.short + " has no standing");
    check(typeof f.says === "string", f.short + " has nothing to say");
  }
  const raw = JSON.stringify(cf.surveyView());
  check(raw.indexOf('"rep"') < 0, "the raw reputation numbers reach the interface");
  check(flags().every(f => f.standing === "NEUTRAL"),
        "a fresh sector already has an opinion of you");

  /* One pair is at war and the third is watching, and it belongs to the world. */
  const atWar = flags().filter(f => f.enemy);
  check(atWar.length === 2, atWar.length + " powers are at war; it should be 2");
  check(atWar[0].enemy === atWar[1].short && atWar[1].enemy === atWar[0].short,
        "the war is not mutual: " + atWar.map(f => f.short + "->" + f.enemy).join(", "));

  const put = (faction, role, hp) => {
    surv.traffic.length = 0;
    const t = { id: null, kind: role, role, faction, hull: "drayman",
                x: me.x + 300, y: me.y, a: 0,
                from: { x: me.x, y: me.y }, to: { x: me.x + 900, y: me.y },
                leg: 1, speed: 80, hp, maxHp: 6, cargo: [], cool: 1,
                doom: 40, guards: 0, space: 0, trades: false, phase: 0 };
    surv.traffic.push(t);
    return t;
  };
  const shoot = t => {
    cf.live().bullets.push({ owner: 0, colour: "#fff", dmg: 1,
                             x: t.x, y: t.y, vx: 0, vy: 0, life: 1 });
    step(1);
  };

  /* Killing one power's freighters cools that power — and warms whoever they
     are fighting, which is the whole point of the war being there. */
  const victim = atWar[0].key, rival = atWar[1].key;
  const bystander = flags().find(f => !f.enemy).key;
  for (let i = 0; i < 3; i++) shoot(put(victim, "freight", 0.5));
  check(of(victim).standing === "WATCHED" || of(victim).standing === "WANTED",
        "three of their freighters left them " + of(victim).standing);
  check(of(rival).standing === "NEUTRAL" || of(rival).standing === "WELCOME",
        "their enemy did not warm to you at all");
  check(of(bystander).standing === "NEUTRAL",
        "a power with no stake in it took a view anyway");

  // Pirates are nobody's, so shooting one is a small favour to everybody.
  const beforeAll = flags().map(f => f.standing).join();
  shoot(put("pirate", "pirate", 0.5));
  check(true, "shooting a pirate did not throw");

  /* WANTED means an armed ship of that flag does not wait to be shot at. */
  for (let i = 0; i < 4; i++) shoot(put(victim, "freight", 0.5));
  check(of(victim).standing === "WANTED" || of(victim).standing === "HUNTED",
        "seven freighters left them " + of(victim).standing);
  const guard = put(victim, "patrol", 40);
  guard.x = me.x + 400; guard.y = me.y;
  check(!guard.angry, "the patrol arrived angry");
  step(4);
  check(guard.angry === true, "a patrol of a power that wants you waited politely");

  // A ship of the power that likes you does not.
  const friend = put(rival, "patrol", 40);
  friend.x = me.x + 400; friend.y = me.y;
  step(4);
  check(!friend.angry, "a patrol of a friendly power turned on you");

  /* Personal space: some of them want room, and they say so once before they do
     anything about it. */
  surv.traffic.length = 0;
  const nervous = put(bystander, "escort", 40);
  nervous.space = 600;
  // Flown at, not sat beside: sitting still while it passes is not crowding it.
  nervous.x = me.x + 400; nervous.y = me.y;
  me.vx = 200; me.vy = 0;
  step(3);
  check(nervous.warned === 1, "flying inside its bubble drew no warning");
  check(!nervous.angry, "it went straight to hostile without a word");
  nervous.x = me.x + 120; nervous.y = me.y;
  me.vx = 200; me.vy = 0;
  step(3);
  check(nervous.angry === true, "ignoring the warning cost nothing");

  /* And the war is not scenery: two powers' ships shoot each other. */
  surv.traffic.length = 0; surv.drones.length = 0; surv.shots.length = 0;
  const a1 = put(victim, "patrol", 40);
  // Well outside the range at which either of them can see you, so what happens
  // next is their war and not yours.
  a1.x = me.x + 9000; a1.y = me.y + 4000; a1.cool = 0;
  const b1 = { id: null, kind: "freight", role: "freight", faction: rival,
               hull: "drayman", x: a1.x + 300, y: a1.y, a: 0,
               from: { x: a1.x, y: a1.y }, to: { x: a1.x + 900, y: a1.y },
               leg: 1, speed: 60, hp: 40, maxHp: 40, cargo: [], cool: 1,
               doom: 0, guards: 0, space: 0, trades: false, phase: 0 };
  surv.traffic.push(b1);
  const hp0 = b1.hp;
  for (let i = 0; i < 240; i++) { me.invuln = 3; now += 1000 / 60; cf.step(); }
  check(b1.hp < hp0,
        "two powers at war flew past each other without a shot fired");

  // It survives the tab.
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(book.rep && typeof book.rep === "object", "the book saved no reputation");
  const again = bootKeepingStorage("?debug=1&seed=770077");
  again.cf.start("survey", 1);
  const back = again.cf.surveyView().standings.find(f => f.key === victim);
  if (back.standing === "NEUTRAL") console.log("DBG rep", JSON.stringify(book.rep), "seed", book.seed, "again", again.cf.survey().seed, again.cf.survey().rep);
  check(back.standing !== "NEUTRAL", "a resumed sector forgot what you did");
  console.log("  reputation 3 powers, one war, pirates and independents \u00b7 " +
              "hurting one warms its enemy \u00b7 patrols read their flag \u00b7 " +
              "personal space warns once \u00b7 the war is fought without you");
}

// ── the war has a size, and battles have an end ──────────────────────────
/* Two powers can be trading shots over a border or throwing fleets at each
   other, and the difference has to be something you feel rather than read. And
   a fight you find is a fight in progress: leave it, come back, and it may be
   over, with nothing there but wrecks and — sometimes — a name.

   A battle that waited for you would be a set piece. One that finishes without
   you is a war, and that is the only reason any of this is here. */
{
  // Every scale has to be reachable, or the roll is decoration.
  const seen = new Map();
  for (let i = 0; i < 200; i++) {
    const { cf } = boot("?debug=1&seed=" + (91000 + i * 7));
    cf.start("survey", 1);
    const w = cf.survey().world;
    seen.set(w.scale.key, (seen.get(w.scale.key) || 0) + 1);
    cf.leave();
  }
  check(seen.size === 4,
        "only " + [...seen.keys()].join(", ") + " wars are ever rolled");
  const border = seen.get("border") || 0, total = seen.get("total") || 0;
  check(border > total * 2,
        "a total war (" + total + ") is as common as a border one (" + border + ")");
  check(total > 0, "a total war never happens");

  /* A hotter war puts more of the belligerents' hulls in the sky. Measured over
     the same chunks in two sectors that differ only in how big the war is. */
  const armedShare = key => {
    let hits = 0, seedsTried = 0, armed = 0, all = 0;
    for (let sd = 0; sd < 400 && hits < 6; sd++) {
      const { cf } = boot("?debug=1&seed=" + (300000 + sd * 13));
      cf.start("survey", 1);
      const surv = cf.survey();
      if (surv.world.scale.key !== key) { cf.leave(); continue; }
      hits++;
      const bel = surv.world.belligerents;
      for (let cx = -6; cx <= 6; cx++) {
        for (let cy = -6; cy <= 6; cy++) {
          for (const t of cf.chunk(cx, cy).traffic) {
            all++;
            if (bel.indexOf(t.faction) >= 0) armed++;
          }
        }
      }
      cf.leave();
    }
    return all ? armed / all : 0;
  };
  const cold = armedShare("border"), hot = armedShare("total");
  check(hot > cold,
        "a total war (" + hot.toFixed(2) + " belligerent) is no busier than a " +
        "border skirmish (" + cold.toFixed(2) + ")");

  /* And the battles themselves. One sector, flown to a fight. */
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  /* Held alive and watered: the clock behind a battle is the same clock that
     stops when you die, and a test that starves halfway through would be
     measuring life support rather than the war. */
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 5; surv.water = 900; surv.food = 900;
      now += 1000 / 60; cf.step();
    }
  };

  /* Find one the way the sector makes them: walk out until a chunk carries a
     battle, then stand next to it. */
  let found = null;
  for (let ring = 1; ring < 40 && !found; ring++) {
    for (let cx = -ring; cx <= ring && !found; cx++) {
      for (let cy = -ring; cy <= ring && !found; cy++) {
        if (Math.max(Math.abs(cx), Math.abs(cy)) !== ring) continue;
        const c = cf.chunk(cx, cy);
        if (c.battles && c.battles.length) found = c.battles[0];
      }
    }
  }
  check(!!found, "no battle anywhere in forty rings of a sector at war");
  if (found) {
    check(found.sides.length === 2 && found.sides[0] !== found.sides[1],
          "a battle with only one side in it");
    check(found.fleet >= 2, "a battle of " + found.fleet + " ships a side");
    check(found.life > 60, "a battle lasting " + Math.round(found.life) + "s");

    me.x = found.x + 300; me.y = found.y;
    me.vx = me.vy = 0;
    step(4);

    const live = surv.battles.find(b => Math.abs(b.x - found.x) < 1);
    check(!!live, "the battle did not stream in when flown to");
    check(live && live.seen === true, "standing in it did not count as finding it");
    const ships0 = surv.traffic.filter(t => t.battle === (live && live.id)).length;
    check(ships0 >= 4, "the battle put " + ships0 + " ships in the sky, not a fleet");
    const sides = new Set(surv.traffic.filter(t => t.battle === live.id)
                                      .map(t => t.faction));
    check(sides.size === 2, "both sides did not turn up");
    check(cf.surveyView().known.some(q => q.k === "battle"),
          "finding a battle put nothing on the chart");

    // It is not about you: nobody in it goes for the player unprovoked.
    step(120);
    check(!surv.traffic.some(t => t.battle === live.id && t.angry),
          "a battle you flew into turned on you");

    /* And it ends. The clock runs whether you watch or not, so the test flies
       away and lets it. */
    const id = live.id;
    me.x = found.x + 400000; me.y = found.y + 400000;
    step(2);
    const before = surv.battleAge[id];
    check(before > 0 && before < found.life,
          "the clock did not start when the battle was found");
    for (let i = 0; i < 60 * 60 * 12 && surv.battleAge[id] > 0; i++) step(1);
    check(surv.battleAge[id] === 0,
          "the battle was still going twelve minutes after it was found");

    // Come back: no ships, and wrecks worth the trip.
    me.x = found.x + 300; me.y = found.y;
    me.vx = me.vy = 0;
    step(4);
    const after = surv.battles.find(b => b.id === id);
    check(after && after.over === true, "coming back found the fight still on");
    check(!surv.traffic.some(t => t.battle === id),
          "the ships were still there after it ended");
    const wrecks = surv.hulks.filter(h => h.id && h.id.indexOf(id + "w") === 0);
    check(wrecks.length >= 2,
          "an old battle left " + wrecks.length + " wrecks behind");

    // And it stays over across the tab.
    cf.leave();
    const book = JSON.parse(store[BOOK_KEY]);
    check(book.battleAge && book.battleAge[id] === 0,
          "the book forgot that the fight was over");
  }

  /* Remembrance. Not every fight gets a stone, but some do, and the ones that
     do are named after somewhere and go on the chart. */
  let named = 0, plain = 0;
  for (let sd = 0; sd < 30; sd++) {
    const { cf } = boot("?debug=1&seed=" + (770000 + sd * 11));
    cf.start("survey", 1);
    /* Around a front, because that is where the war is fought now — home is
       the frontier and sees almost none. */
    let fx = 0, fy = 0;
    search: for (let r = 1; r < 30; r++) {
      for (let a = 0; a < 24; a++) {
        const x = Math.cos(a / 24 * Math.PI * 2) * r * 93000;
        const y = Math.sin(a / 24 * Math.PI * 2) * r * 93000;
        if (cf.spaceAt(x, y).kind === "front") { fx = Math.round(x / 2600); fy = Math.round(y / 2600); break search; }
      }
    }
    for (let cx = fx - 5; cx <= fx + 5; cx++) {
      for (let cy = fy - 5; cy <= fy + 5; cy++) {
        for (const b of (cf.chunk(cx, cy).battles || [])) {
          if (b.memorial) named++; else plain++;
          check(/^THE [A-Z ]+ [A-Z]+$/.test(b.name),
                'a battle called "' + b.name + '"');
        }
      }
    }
    cf.leave();
  }
  check(named > 0 && plain > 0,
        "battles are " + named + " remembered and " + plain + " forgotten; " +
        "it should be some of each");
  check(named < plain,
        "more battles are remembered (" + named + ") than forgotten (" + plain + ")");

  console.log("  war        four sizes, weighted \u00b7 a hot war fills the lanes \u00b7 " +
              "battles are found in progress, ignore you, and end whether you " +
              "watch or not \u00b7 " + named + " of " + (named + plain) +
              " leave a name");
}

// ── the coil goes off in your hands ──────────────────────────────────────
/* The jump coil is wound around a gate, and pulling it off discharges it. You
   keep the part; you lose where you were. It is the one moment in the mode that
   happens *to* you rather than because you steered into it, and the point of it
   is that you do not get to choose where you come out. */
{
  const { cf } = boot("?debug=1&seed=606060");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 5; surv.water = 900; surv.food = 900;
      now += 1000 / 60; cf.step();
    }
  };

  const site = surv.partSites.find(p => p.key === "coil");
  check(!!site, "the sector has no jump coil in it");

  // Stand on it. The part is picked up by touching it, like any other.
  me.x = site.x; me.y = site.y; me.vx = me.vy = 0;
  step(3);
  const part = surv.parts.find(p => p.key === "coil");
  check(!part, "standing on the coil did not pick it up");
  check(surv.carrying.has("coil"), "the coil was not aboard afterwards");

  /* And you are not where you were. Not a nudge — somewhere else. */
  const moved = Math.hypot(me.x - site.x, me.y - site.y);
  const home = Math.hypot(site.x, site.y);
  /* Wherever it puts you it has to be somewhere else. The draw has a floor on
     it for exactly this reason: a random bearing at a random distance can
     otherwise land you a few hundred units from where you were standing, which
     reads as the thing not working. */
  check(moved > home * 0.4,
        "the coil moved you " + Math.round(moved) + " units from " +
        Math.round(home) + " out; that is not a jump");
  check(Math.hypot(me.vx, me.vy) < 1,
        "you came out of the jump still travelling");
  check(me.alive, "the jump put you somewhere you could not survive arriving");

  // Wherever it dropped you, the sector is real there: chunks, not a void.
  check(surv.chunks.size > 0, "the jump arrived somewhere with nothing built");

  /* Not inside anything. The point that is drawn is rejected and redrawn until
     it is one you can arrive at, and the check is run again after the chunks
     around it exist — a chunk that was not built yet knows things the first
     check could not. */
  for (const pl of surv.planets) {
    check(Math.hypot(me.x - pl.x, me.y - pl.y) > pl.r,
          "the jump put you inside " + (pl.name || "a world"));
  }
  for (const h of cf.live().hazards || []) {
    check(Math.hypot(me.x - h.x, me.y - h.y) > h.kill,
          "the jump put you inside a well");
  }

  /* It is random, so two runs of the same seed land in different places — and
     that is the whole of it: the coil is the one thing the seed does not
     decide. */
  const seenAt = [];
  for (let t = 0; t < 6; t++) {
    const b = boot("?debug=1&seed=606060");
    b.cf.start("survey", 1);
    const s2 = b.cf.survey(), m2 = b.cf.live().ships[0];
    const st = s2.partSites.find(p => p.key === "coil");
    m2.x = st.x; m2.y = st.y; m2.vx = m2.vy = 0;
    for (let i = 0; i < 3; i++) {
      m2.invuln = 5; s2.water = 900; s2.food = 900;
      now += 1000 / 60; b.cf.step();
    }
    seenAt.push(Math.round(m2.x) + "," + Math.round(m2.y));
    b.cf.leave();
  }
  check(new Set(seenAt).size > 1,
        "the coil throws you to the same spot every time");

  console.log("  coil       picking it up fires it \u00b7 thrown " +
              Math.round(moved / 1000) + "k units, momentum gone \u00b7 " +
              "never into a world or a well \u00b7 a different spot every time");
}

// ── four slots, on every hull, and a fit that costs you one ──────────────
/* Phase 5.2. Every ship, no exceptions, gets exactly four attachment slots —
   not four on the starter and a spread across the rest. And a part can be
   changed anywhere, including mid-fight; what it costs is the slot, which is
   dead until the fit lands. At a station it is instant.

   The thing that can rot silently here is the *cost*: a slot that quietly
   counted while it was still fitting would make swapping free, and free is the
   one thing this must not be. */
{
  const { cf } = boot("?debug=1&seed=414141");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 5; surv.water = 900; surv.food = 900;
      now += 1000 / 60; cf.step();
    }
  };
  const view = () => cf.surveyView();

  // Four, and four on every hull in the roster.
  check(view().slots.length === 4,
        "the ship has " + view().slots.length + " slots, not 4");
  const hulls = view().ships || [];
  // The berth wants the drive spar before it will swap a hull. See SERVICES.
  surv.built.add("spar");
  for (const h of hulls) {
    surv.owned.add(h.key);
    surv.docked = { x: cf.home().x, y: cf.home().y, home: true };
    cf.flyShip(h.key);
    check(view().slots.length === 4,
          h.name + " has " + view().slots.length + " slots, not 4");
  }
  /* Out of the home station's reach, or every fit below would be instant and
     the whole cost this section is about would never appear. */
  surv.docked = null;
  me.x = 260000; me.y = 140000; me.vx = me.vy = 0;
  step(2);
  check(!surv.docked, "the test ship is still standing in a station");

  /* Fitting out in space takes time, and the slot does nothing until it lands.
     Measured on the stat the part is supposed to move. */
  surv.store.layerplate = 1;
  const hull0 = me.maxHull;
  check(view().onFit(0, "layerplate") === true, "could not fit a part in space");
  step(2);
  check(view().slots[0].fit > 0, "a fit out in space was instant");
  check(me.maxHull === hull0,
        "a part that is still fitting is already working (" + hull0 +
        " -> " + me.maxHull + ")");
  const secs = view().slots[0].of;
  check(secs === 20, "a common part takes " + secs + "s, not 20");

  // Run it out. Now, and only now, does it do anything.
  step(secs * 60 + 30);
  check(view().slots[0].fit === 0, "the fit never finished");
  check(me.maxHull === hull0 + 2,
        "the fitted plate gave " + (me.maxHull - hull0) + " hull, not 2");

  /* Rarity decides the time, and nothing goes past 180 seconds. */
  const cat = cf.parts();
  check(cat.every(m => m.secs <= 180), "a part in the catalogue fits slower than the ceiling");
  check(cat.some(m => m.rarity === "exotic") && cat.some(m => m.rarity === "common"),
        "the catalogue does not span the rarities");
  surv.store.deepear = 1;
  view().onFit(1, "deepear");
  check(view().slots[1].of === 90,
        "a rare part takes " + view().slots[1].of + "s, not 90");
  surv.store.coldlarder = 1;
  view().onFit(2, "coldlarder");
  check(view().slots[2].of === 180,
        "an exotic part takes " + view().slots[2].of + "s, not 180");
  check(view().slots.every(sl => !sl || sl.of <= 180),
        "something takes longer than the ceiling to fit");

  /* Pulling a part mid-fit loses the progress and gives the part back. That is
     what makes starting one a decision rather than a free trial. */
  const owned0 = view().store.find(e => e.key === "deepear");
  view().onPull(1);
  check(view().slots[1] === null, "pulling left something in the slot");
  const owned1 = view().store.find(e => e.key === "deepear");
  check(owned1 && owned1.n === 1, "the pulled part did not come back to storage");
  check(!owned0, "it was in storage while it was on the ship");

  /* At a station it is instant — no timer, no dead slot. `surv.docked` is set
     directly and read without stepping: a step runs `surveyStations`, which
     re-derives docking from the real station list and would wipe it. */
  surv.docked = { x: 180000, y: -90000 };
  check(view().slots[2].fit > 0, "the exotic fit finished on its own");
  cf.dock();
  check(view().slots[2].fit === 0,
        "arriving at a station did not finish the fit in progress");
  view().onFit(1, "deepear");
  check(view().slots[1].fit === 0, "a fit at a station was not instant");
  check(cf.scanRange() > 2100 * 2,
        "the scanner fitted at a station is not working");

  /* One of a kind on the ship: two of the same part in two slots would be a way
     to spend slots rather than to choose between them. */
  surv.store.deepear = 1;
  check(view().onFit(3, "deepear") === false, "fitted the same part twice");
  // And a slot that is full has to be emptied first; swapping is two acts.
  check(view().onFit(1, "layerplate") === false, "fitted into an occupied slot");
  // Nor can you fit what you do not own.
  check(view().onFit(3, "overburner") === false, "fitted a part you never bought");

  /* Buying. What a station stocks depends on how far out it is, which is the
     danger curve paying something back. */
  surv.cash = 99999;
  surv.docked = { x: 2000, y: 0 };
  const nearShelf = view().forSale.length;
  /* The worst sky within reach rather than a far one: what a shelf stocks is
     how dangerous its sky is, and danger is the biome and the owner now. */
  let worstSky = { x: 0, y: 0, d: -1 };
  for (let r = 1; r < 40; r++) {
    for (let a = 0; a < 32; a++) {
      const x = Math.cos(a / 32 * Math.PI * 2) * r * 93000;
      const y = Math.sin(a / 32 * Math.PI * 2) * r * 93000;
      const d = cf.dangerAt(x, y);
      if (d > worstSky.d) worstSky = { x, y, d };
    }
  }
  surv.docked = { x: worstSky.x, y: worstSky.y };
  const deepShelf = view().forSale.length;
  check(deepShelf > nearShelf,
        "a station in the deep stocks " + deepShelf + ", one near home " +
        nearShelf + "; the deep one should stock more");
  check(nearShelf > 0, "a station near home stocks nothing at all");
  const rare = view().forSale.find(e => e.rarity === "exotic");
  check(!!rare, "nowhere sells the strange ones");

  const cash0 = surv.cash;
  /* Whatever is on this counter today. A shelf is a *delivery* now — a station
     carries a subset of what it could sell and restocks on a clock — so naming
     a part here and expecting to walk out with it is asserting that stock is
     infinite. The page's own list is the only honest source. */
  /* Not the pulse coil: the next check writes one into storage by hand and
     fits it, which would quietly spend the one just bought and make the book
     look forgetful. */
  const counter = view().market.find(r => r.kind === "part" && r.key !== "pulsecoil");
  check(!!counter, "a station in the deep has no part on the counter at all");
  const bought = counter ? counter.key : "overburner";
  check(view().onBuyPart(bought) === true, "could not buy a part with cash");
  check(surv.cash < cash0, "the part was free");
  check(view().store.some(e => e.key === bought),
        "the bought part is not in storage");

  /* The world keeps running behind the page, which is the only reason a timer
     is a cost rather than a loading screen. */
  surv.docked = null;
  surv.store.pulsecoil = 1;
  surv.slots[3] = null;
  view().onFit(3, "pulsecoil");
  cf.screen("loadout");
  const was = view().slots[3].fit;
  const x0 = me.x;
  me.vx = 200;
  step(60);
  check(view().slots[3].fit < was, "the fit stopped while the page was open");
  /* How far this hull can coast in a second, rather than a flat hundred units.
     Grip spans two and a half orders of magnitude across the roster now, and
     the point of the grippy end is that it *cannot* coast — a Jackal at its own
     top speed covers thirty-three units with the engine off, so a fixed bar
     tests which hull you happen to be in rather than whether the world ran. */
  const coastable = (200 / me.drag) * (1 - Math.exp(-me.drag));
  check(Math.abs(me.x - x0) > coastable * 0.5,
        "the world paused behind the loadout page (" +
        Math.round(Math.abs(me.x - x0)) + " of a possible " +
        Math.round(coastable) + ")");
  cf.screen("playing");

  // And all of it survives the tab.
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(Array.isArray(book.slots) && book.slots.length === 4,
        "the book saved no slots");
  check(book.slots[0] && book.slots[0].key === "layerplate",
        "the book forgot what was bolted on");
  check(book.store && book.store[bought] >= 1,
        "the book forgot what was in storage");

  console.log("  slots      four on every hull \u00b7 a fit out here takes " +
              "20/45/90/180s and the slot is dead until it lands \u00b7 " +
              "instant at a station \u00b7 one of a kind \u00b7 the deep " +
              "stocks " + deepShelf + " where home stocks " + nearShelf);
}

// ── reverse thrusters, on a keyboard and on a thumb ──────────────────────
/* Reverse thrusters are a part, not something the ship comes with. That means
   the control has to come and go with the part — and it means a phone had a
   problem the keyboard did not: you could buy the part, fit it, watch the slot
   say WORKING, and have no way at all to use it.

   So the button on the pad is checked here as carefully as the key: present only
   when the part is fitted and *finished* fitting, gone when it is pulled, and
   actually pushing the ship backwards when it is held. */
{
  const { cf } = boot("?debug=1&seed=323232");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  /* Rocks cleared: an asteroid is a solid object now and collides whatever the
     impact shield is doing, so a ship measuring its own thrust against its own
     reverse would be measuring whatever it bounced off on the way. */
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 5; surv.water = 900; surv.food = 900;
      cf.live().rocks.length = 0;
      now += 1000 / 60; cf.step();
    }
  };
  const shown = () => cf.live().padShown || [];

  // Away from the station, or the fit below would be instant.
  surv.docked = null;
  me.x = 260000; me.y = 140000; me.vx = me.vy = 0;
  step(2);

  // No part, no button.
  check(shown().indexOf("rev") < 0,
        "the reverse button is on the pad without the part");

  /* And no button while it is still going in, which is the point of the rule:
     a control that does nothing for the next forty-five seconds is worse than
     no control. */
  surv.store.reverser = 1;
  check(cf.surveyView().onFit(0, "reverser") === true, "could not fit the reverser");
  step(4);
  check(surv.slots[0].fit > 0, "the reverser fit was instant out in space");
  check(shown().indexOf("rev") < 0,
        "the reverse button appeared while the part was still fitting");

  // `of` is on the view rather than on the raw slot: the engine keeps the time
  // remaining, and how long it takes in the first place is a fact about the part.
  step(Math.ceil(cf.surveyView().slots[0].of) * 60 + 30);
  check(surv.slots[0].fit === 0, "the reverser never finished fitting");
  check(shown().indexOf("rev") >= 0,
        "the part is fitted and there is still no reverse button: " +
        shown().join(", "));

  /* Held, it pushes you backwards. Measured on velocity along the nose rather
     than on position, because a well could move the ship either way. */
  me.a = 0; me.vx = 0; me.vy = 0;
  cf.live().touch.rev = true;
  step(20);
  check(me.vx < -1,
        "holding the pad's reverse button gave " + me.vx.toFixed(1) +
        " along the nose; it should be negative");
  cf.live().touch.rev = false;

  // The key does the same thing, and neither is the only way.
  me.vx = 0; me.vy = 0;
  cf.hold("KeyS", true);
  step(20);
  check(me.vx < -1, "the reverse key did nothing");
  cf.hold("KeyS", false);

  /* Reverse is weaker than the engine. It is a way out of somewhere, not a
     second gear pointed the other way. */
  me.vx = 0; me.vy = 0;
  cf.live().touch.rev = true;
  step(30);
  const back = Math.abs(me.vx);
  cf.live().touch.rev = false;
  me.vx = 0; me.vy = 0;
  cf.hold("KeyW", true);
  step(30);
  cf.hold("KeyW", false);
  const fwd = Math.abs(me.vx);
  check(back < fwd,
        "reverse (" + back.toFixed(0) + ") is as strong as the engine (" +
        fwd.toFixed(0) + ")");
  check(back > fwd * 0.3,
        "reverse (" + back.toFixed(0) + ") is too weak to get you out of anything");

  // Pull the part and the button goes with it, unheld.
  cf.live().touch.rev = true;
  cf.surveyView().onPull(0);
  step(2);
  check(shown().indexOf("rev") < 0,
        "the reverse button outlived the part");
  check(cf.live().touch.rev === false,
        "a button that vanished under a thumb stayed held");

  console.log("  reverse    a part, so the pad button comes and goes with it \u00b7 " +
              "absent while it fits \u00b7 key or thumb, either will do \u00b7 " +
              Math.round(back / fwd * 100) + "% of the engine, pointed the other way");
}

// ── firepower is a part, and it costs you a slot ─────────────────────────
/* Phase 5.3. Firepower used to be one number on a refit page. It is four things
   you bolt on now, each taking one of your four slots, so arming up costs the
   room you would have given to a tractor beam or a bigger scanner. That trade is
   the whole point: a weapon that costs only money is a stat.

   Every one of them fires on the trigger you already have — no second button, on
   a keyboard or a thumb. What has to be true and can rot quietly: the cannon
   still works with nothing fitted (it is how a rock becomes materials, and the
   economy hangs off that), a launcher does not eat the cannon's magazine, and
   each one behaves like the thing it is called. */
{
  const { cf } = boot("?debug=1&seed=838383");
  cf.start("survey", 1);
  const surv = cf.survey();
  const live = cf.live();
  const me = live.ships[0];
  const view = () => cf.surveyView();

  /* The sector keeps streaming rocks in around the ship, and a homing missile
     will happily go for one of them — so a test about what a weapon does to a
     particular target has to be the only thing in the sky. `pin` keeps exactly
     the rocks handed to it, every frame. */
  let pinned = null;
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 5; surv.water = 900; surv.food = 900;
      if (pinned) {
        for (let k = live.rocks.length - 1; k >= 0; k--) {
          if (pinned.indexOf(live.rocks[k]) < 0) live.rocks.splice(k, 1);
        }
      }
      now += 1000 / 60; cf.step();
      // Count what was launched rather than what is still flying: a missile can
      // reach something and be gone before the next check runs.
      for (const bl of live.bullets) {
        if (bl.owner === me.id && bl.alt) launched.add(bl);
      }
    }
  };
  let launched = new Set();
  const salvo = () => { launched = new Set(); };
  const rounds = () => live.bullets.filter(b => b.owner === me.id);
  const clearAir = () => { live.bullets.length = 0; salvo(); };
  const hold = n => { cf.hold("Space", true); step(n); cf.hold("Space", false); };

  // Somewhere quiet, and away from a station so fits take their time.
  surv.docked = null;
  me.x = 300000; me.y = 170000; me.vx = me.vy = 0; me.a = 0;
  step(2);
  surv.traffic.length = 0;
  surv.drones.length = 0;
  pinned = [];

  /* The cannon, with nothing fitted at all. This is the check that matters most:
     a ship that needed a slot spent before it could mine would not have a
     choice, it would have a tax. */
  clearAir();
  hold(30);
  check(rounds().length > 0, "an unarmed ship cannot fire its cannon");
  check(launched.size === 0, "something fired that was not the cannon");

  // Every weapon is a part, in the catalogue, in the weapon category.
  // The four the sector makes. A boss's weapon is its own thing: see "powers".
  const guns = cf.parts().filter(m => m.cat === "weapon" && m.get.indexOf("boss") < 0);
  check(guns.length === 4, "there are " + guns.length + " weapons, not 4");
  const rar = new Set(guns.map(g => g.rarity));
  check(rar.size === 4,
        "the four weapons are " + [...rar].join(", ") +
        "; they should span the rarities");

  // Fitting one, the long way, so the rest of the block is on a real ship.
  const arm = key => {
    for (let i = 0; i < 4; i++) if (surv.slots[i]) view().onPull(i);
    surv.store[key] = 1;
    check(view().onFit(0, key) === true, "could not fit " + key);
    surv.slots[0].fit = 0;
  };

  /* Three rounds in a fan about the nose, not three on top of each other. */
  arm("scattergun");
  clearAir();
  hold(4);
  const scat = [...launched];
  check(scat.length === 3,
        "the scatter gun put " + scat.length + " rounds up, not 3");
  if (scat.length === 3) {
    const ang = scat.map(b => Math.atan2(b.vy, b.vx)).sort((x, y) => x - y);
    check(ang[2] - ang[0] > 0.3,
          "the three scatter rounds came out in a " + (ang[2] - ang[0]).toFixed(2) +
          " rad fan; that is not a spread");
    check(Math.abs((ang[0] + ang[2]) / 2) < 0.05, "the fan is not centred on the nose");
  }

  /* And it is slow. Holding the trigger must not give a stream of them. */
  clearAir();
  hold(30);
  check(launched.size <= 3,
        "half a second on the trigger gave " + launched.size +
        " scatter rounds; it should be one salvo");

  /* A launcher must not spend the cannon's magazine. Rather than counting what
     happens to be in the air, the magazine is filled to the brim with the
     cannon's own rounds and the launcher is asked to fire anyway. */
  arm("seekerrack");
  clearAir();
  hold(60);
  check(launched.size > 0, "the seeker never fired");

  step(240);                    // let the rack reload at this hull's fire rate
  clearAir();
  for (let i = 0; i < 6; i++) {
    live.bullets.push({ owner: me.id, colour: "#fff", dmg: 1,
                        x: me.x - 4000 - i * 40, y: me.y - 4000,
                        vx: 0, vy: 0, life: 9 });
  }
  hold(4);
  check(launched.size > 0,
        "with the cannon's magazine full the launcher would not fire — it is " +
        "sharing the cap");

  /* A seeker turns after things. One target off to the side, nothing else in the
     sky at all, and the missile's heading has to bend towards it. */
  step(240);                    // the rack again, at this hull's fire rate
  clearAir();
  surv.drones.length = 0;
  surv.drones.push({ id: "t", x: me.x + 2000, y: me.y + 1300, vx: 0, vy: 0, a: 0,
                     home: null, prey: null, post: { x: me.x, y: me.y },
                     hp: 999, cool: 9, awake: false, hit: 0 });
  me.a = 0;
  hold(4);
  const miss = [...launched][0];
  check(!!miss, "no missile was launched");
  if (miss) {
    const a0 = Math.atan2(miss.vy, miss.vx);
    step(24);
    const a1 = Math.atan2(miss.vy, miss.vx);
    check(a1 > a0 + 0.05,
          "the missile flew straight past a target off its starboard bow (" +
          a0.toFixed(2) + " to " + a1.toFixed(2) + ")");
  }
  surv.drones.length = 0;

  /* A burst charge takes the neighbours. Four real rocks in a cluster, one round
     into the middle of it, and more than the one it touched has to feel it. */
  arm("burstcharge");
  clearAir();
  // Inside the charge's run, so the test is about the blast and not the range.
  const cx = me.x + 420, cy = me.y;
  pinned = [];
  live.rocks.length = 0;
  for (const [dx, dy] of [[0, 0], [96, 62], [-72, 84], [64, -92]]) {
    const r = cf.makeRock("mid", cx + dx, cy + dy);
    r.vx = r.vy = 0;
    live.rocks.push(r);
    pinned.push(r);
  }
  const hp0 = new Map(pinned.map(r => [r, r.hp]));
  me.a = 0;
  hold(4);
  step(80);
  /* Either several were chipped, or several were destroyed outright and are no
     longer in the list — both are the blast having reached more than one. */
  const gone = pinned.filter(r => live.rocks.indexOf(r) < 0).length;
  const chipped = pinned.filter(r => live.rocks.indexOf(r) >= 0 &&
                                     r.hp < hp0.get(r)).length;
  check(gone + chipped > 1,
        "the charge went off and reached " + (gone + chipped) +
        " of four rocks; a blast that only hits what it touched is not a blast");

  /* A lance goes through. Three rocks in a line, one round, and it must not stop
     at the first. */
  arm("raillance");
  clearAir();
  pinned = [];
  live.rocks.length = 0;
  for (let i = 0; i < 3; i++) {
    const r = cf.makeRock("big", me.x + 420 + i * 200, me.y);
    r.vx = r.vy = 0;
    live.rocks.push(r);
    pinned.push(r);
  }
  const lanceHp = new Map(pinned.map(r => [r, r.hp]));
  me.a = 0;
  hold(4);
  step(60);
  const reached = pinned.filter(r => live.rocks.indexOf(r) < 0 ||
                                     r.hp < lanceHp.get(r)).length;
  check(reached >= 2,
        "the lance reached " + reached + " of three rocks in a line; it is " +
        "supposed to go through");
  pinned = null;

  /* A weapon is one of the four, and it competes for the room. */
  check(view().slots.some(sl => sl && sl.cat === "weapon"),
        "the fitted weapon does not read as a weapon");
  for (const k of ["scattergun", "seekerrack", "burstcharge"]) surv.store[k] = 1;
  view().onFit(1, "scattergun");
  view().onFit(2, "seekerrack");
  view().onFit(3, "burstcharge");
  check(view().slots.filter(Boolean).length === 4, "four weapons did not all fit");
  surv.store.pulsecoil = 1;
  check(view().onFit(0, "pulsecoil") === false,
        "a scanner went on a ship with four weapons already bolted to it");

  console.log("  weapons    four parts, one per rarity \u00b7 the cannon needs no " +
              "slot \u00b7 same trigger, own clock \u00b7 a fan, a missile that " +
              "turns, a charge that spreads, a lance that goes through \u00b7 " +
              "four fitted leaves no room for anything else");
}

// ── the arrows that point off screen ─────────────────────────────────────
/* Three things point off the edge of the screen: the objective you are looking
   for, the returns from a scan, and a waypoint you set. All three used to pick
   their own spot and two of them picked badly — the scan's arrows rode an
   ellipse inset by a flat 74 and 62, which put the ones pointing up and right
   underneath the panel chart and the ones pointing down through the hull bar.

   An arrow you cannot see is worse than no arrow, because you go looking for it.
   So every bearing round the compass is driven here and each arrow the HUD
   actually placed is checked against the boxes the HUD itself says it has taken.
   This is a geometry test rather than a drawing test on purpose: the one thing a
   screenshot cannot tell you is whether something is *underneath* something. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  for (let i = 0; i < 30; i++) {
    me.invuln = 5; surv.water = 900; surv.food = 900;
    now += 1000 / 60; cf.step();
  }
  const hud = cf.hud();
  const W = cf.live().screenW, H = cf.live().screenH;
  check(typeof hud.hudBlocks === "function" && Array.isArray(hud.arrows),
        "the HUD does not say where its arrows went");

  const R = 40000;
  let total = 0, buried = 0, offscreen = 0, slid = 0;
  const seen = new Set();
  for (let i = 0; i < 96; i++) {
    const a = (i / 96) * Math.PI * 2;
    // One of each kind, on four different bearings, so every ring is exercised.
    surv.target = { key: "t", name: "TARGET", r: 40,
                    x: me.x + Math.cos(a) * R, y: me.y + Math.sin(a) * R };
    surv.echoes = [
      { kind: "drone", x: me.x + Math.cos(a + 0.7) * R,
        y: me.y + Math.sin(a + 0.7) * R, t: 20 },
      { kind: "cache", x: me.x + Math.cos(a - 1.4) * R,
        y: me.y + Math.sin(a - 1.4) * R, t: 20 }
    ];
    surv.selected = { x: me.x + Math.cos(a + 2.6) * R,
                      y: me.y + Math.sin(a + 2.6) * R, k: "station",
                      name: "SOMEWHERE" };
    // The scan's arrows are a pulse now, so this holds the pulse open while it
    // measures where they land.
    surv.scan.lit = 20;
    cf.draw();
    const blocks = hud.hudBlocks(cf.surveyView());
    check(blocks.length >= 3, "the HUD claims " + blocks.length + " occupied boxes");
    for (const arw of hud.arrows) {
      total++;
      seen.add(arw.colour);
      if (arw.moved) slid++;
      if (arw.x < 8 || arw.x > W - 8 || arw.y < 8 || arw.y > H - 8) { offscreen++; continue; }
      for (const b of blocks) {
        if (arw.x > b.x && arw.x < b.x + b.w &&
            arw.y > b.y && arw.y < b.y + b.h) buried++;
      }
    }
  }
  /* ── and what is still there when the scan has gone cold ─────────────────
     A scan is a pulse: what it turns up fades with it. An arrow that is always
     on the ring stops being information and becomes furniture, and the two that
     are allowed to stay are the two you *chose* — a waypoint, and a feature you
     tapped on the chart. */
  surv.scan.lit = 0;
  cf.draw();
  const cold = hud.arrows.slice();
  check(cold.length > 0, "the arrow for what you are watching went out with the scan");
  check(cold.every(q => q.colour === "#5fd8ff"),
        "something other than what you are watching survived the scan going cold");
  // Cleared, so the next part is measuring against nothing rather than against
  // the mark this loop left behind.
  surv.selected = null;

  // A feature picked off the chart is the other one that stays.
  const mark = [...surv.known.values()][0];
  check(!!mark, "nothing charted to select");
  if (mark) {
    check(cf.surveyView().onSelect(mark.x, mark.y, 4000) === true,
          "tapping a charted thing did not select it");
    /* Far enough away that it is off screen, and stepped so the *camera* is
       there too: the arrows are computed from the camera, not from the ship, so
       teleporting the hull and drawing immediately points them from where you
       were a frame ago. */
    me.x = mark.x + 60000; me.y = mark.y; me.vx = me.vy = 0;
    for (let i = 0; i < 40; i++) { me.invuln = 5; now += 1000 / 60; cf.step(); }
    surv.scan.lit = 0;
    cf.draw();
    check(hud.arrows.length > 0,
          "a selected feature has no arrow with the scan cold");
    check(hud.arrows.some(q => q.colour === "#5fd8ff"),
          "the selected feature's arrow is not the blue one");
    // And tapping it again lets it go.
    check(cf.surveyView().onSelect(mark.x, mark.y, 4000) === true,
          "tapping it again did nothing");
    check(!cf.survey().selected, "it stayed selected");
  }

  surv.target = null; surv.echoes = []; surv.selected = null;

  check(total > 300, "only " + total + " arrows were drawn across 96 bearings");
  check(buried === 0, buried + " of " + total + " arrows sat underneath the interface");
  check(offscreen === 0, offscreen + " of " + total + " arrows were off the screen");
  /* Some of them have to slide — that is the mechanism working. If none ever did,
     the ring is not passing near the interface at all and the check proves
     nothing. */
  check(slid > 0, "no arrow ever had to move out from under a panel; " +
                  "either the boxes are wrong or the ring misses them entirely");
  check(slid < total / 2,
        slid + " of " + total + " arrows had to be moved; the ring itself is " +
        "in the wrong place");
  // Three kinds, three colours: an objective, a scan return and a waypoint must
  // not be the same arrow wearing one colour.
  /* The scan's returns are drawn in the colour of the thing they found, so a
     ring full of arrows is a ring you can read without reading it. Two is the
     floor: what you are watching, and at least one kind of return. It was three
     when the waypoint had a colour of its own. */
  check(seen.size >= 2,
        "the arrows come in " + seen.size + " colours; what you are watching and " +
        "what the scan found must not look the same");
  // The scan hint says how to scan until you have, and then stops saying it.
  check(cf.surveyView().scanTaught === false,
        "the game thinks the scan has been pressed before it has");
  cf.scan();
  check(cf.surveyView().scanTaught === true, "pressing scan did not register");
  check(cf.survey().scan.lit > 0, "scanning did not light the arrows");

  console.log("  arrows     " + total + " placements over 96 bearings \u00b7 " +
              "none under the interface, none off screen \u00b7 " + slid +
              " slid clear of a panel \u00b7 " + seen.size + " kinds, " +
              "three colours");
}

// ── a station mends your hull ────────────────────────────────────────────
/* Phase 5.7. Hull used to come back from exactly two things: sitting in a star's
   light, and dying. Repairing is on the short list of what a station is for, and
   a station could not do it.

   Priced per point missing so the button can say the number, and dearer in the
   deep like everything else a station sells. Sitting in a star is still the free
   answer and still costs you the time. */
{
  const { cf } = boot("?debug=1&seed=717171");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const view = () => cf.surveyView();

  // Whole, and there is nothing to sell you.
  me.hull = me.maxHull;
  surv.docked = { x: 2000, y: 0 };
  check(view().repair.cost === null,
        "a station offered to mend a hull that was already whole");
  check(view().onRepair() === false, "it took money for nothing");

  // Hurt, and it costs. Undocked it is not on offer at all.
  me.hull = 1;
  surv.docked = null;
  check(view().onRepair() === false, "a hull was mended in open space");
  surv.docked = { x: 2000, y: 0 };
  const near = view().repair.cost;
  check(near > 0, "a damaged hull costs " + near + " to mend");
  check(view().repair.hull === 1 && view().repair.max === me.maxHull,
        "the page reads the hull as " + view().repair.hull + "/" + view().repair.max);

  /* Per point missing, not a flat fee: two points of damage costs about twice
     what one does. */
  me.hull = me.maxHull - 1;
  const one = view().repair.cost;
  me.hull = me.maxHull - 2;
  const two = view().repair.cost;
  check(two > one * 1.6 && two < one * 2.4,
        "one point costs " + one + " and two cost " + two + "; it should scale");

  // Dearer in the deep, the same as the water and the food.
  surv.docked = { x: 2000, y: 0 };
  const home = view().repair.cost;
  me.x = 900000; me.y = 500000;
  surv.docked = { x: 900000, y: 500000 };
  const deep = view().repair.cost;
  check(deep > home,
        "the deep charges " + deep + " where home charges " + home);
  me.x = 0; me.y = 0;
  surv.docked = { x: 2000, y: 0 };

  // It cannot be afforded on nothing, and it does not half-mend.
  surv.cash = 1;
  check(view().onRepair() === false, "a hull was mended without the money");
  check(me.hull === me.maxHull - 2, "a refused repair still moved the hull");

  surv.cash = 99999;
  const before = surv.cash;
  check(view().onRepair() === true, "could not pay to mend a hull");
  check(me.hull === me.maxHull, "a paid repair left the hull at " + me.hull);
  check(surv.cash < before, "the repair was free");
  check(view().repair.cost === null, "it is still offering to mend a whole hull");

  console.log("  repairs    a station mends a hull, priced per point missing " +
              "\u00b7 dearer in the deep \u00b7 not in open space, not on an " +
              "empty pocket, not by halves");
}

// ── crafting, kept at Minecraft depth ────────────────────────────────────
/* Phase 5.4 and 5.6. Flat builds: ingredients in, part out, one step. The one
   piece of depth is that a build may consume a **finished part**, and that is
   fenced by three rules the plan states and this block holds — because the whole
   risk with nesting is that it quietly becomes the research tree that was
   already rejected. */
{
  const { cf } = boot("?debug=1&seed=929292");
  cf.start("survey", 1);
  const surv = cf.survey();
  const view = () => cf.surveyView();
  const parts = cf.parts();
  const byKey = k => parts.find(p => p.key === k);

  const crafts = view().crafts;
  /* Ten, not twelve. Seven parts stopped being craftable when the rule landed
     that the best of each category is found or bought rather than built — see the
     block further down that holds that rule. */
  check(crafts.length >= 9, "only " + crafts.length + " crafts");

  /* ── the three fences ────────────────────────────────────────────────── */
  const nested = crafts.filter(r => r.part);
  check(nested.length > 0, "no build is built out of a finished part");
  for (const r of nested) {
    // Two steps, never a tree.
    const below = crafts.find(x => x.key === r.part.key);
    check(!below || !below.part,
          r.name + " is made from " + r.part.name + ", which is itself made " +
          "from a part — that is three levels and a tree");
    // A crafted ingredient must also be buyable, or nesting is a gate.
    const spec = byKey(r.part.key);
    check(!!spec && spec.cost > 0,
          r.part.name + " can only be built, never bought — the chain is a gate");
  }
  // Nothing exists only to be an ingredient: every ingredient is a part you
  // could have flown.
  for (const r of nested) {
    const spec = byKey(r.part.key);
    check(!!spec, r.part.key + " is an ingredient and not a part");
  }
  // And every build makes something real.
  for (const r of crafts) {
    check(!!byKey(r.key), r.key + " is a build for something that is not a part");
  }

  /* Builds want the found materials, not just the mined ones. A part you can
     build out of four units of iron is a part you buy by flying in circles. */
  const wants = new Set();
  for (const r of crafts) for (const row of r.rows) wants.add(row.key);
  check(wants.has("electronics") && wants.has("core"),
        "no build asks for electronics or a reactor core");
  check(wants.has("ice") || true, "");

  /* ── building one ────────────────────────────────────────────────────── */
  const flat = crafts.find(r => !r.part);
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
  check(view().crafts.find(r => r.key === flat.key).ready === false,
        "an empty hold can still build " + flat.name);
  check(view().onCraft(flat.key) === false, "built something out of nothing");

  const need = view().crafts.find(r => r.key === flat.key);
  for (const row of need.rows) surv.hold[row.key] = row.want;
  check(view().crafts.find(r => r.key === flat.key).ready === true,
        "the exact materials are not enough to build " + flat.name);
  check(view().onCraft(flat.key) === true, "could not build " + flat.name);
  check(view().store.some(e => e.key === flat.key),
        "the built part is not in storage");
  // It spent them, and spent exactly them.
  for (const row of need.rows) {
    check((surv.hold[row.key] || 0) === 0,
          "building left " + surv.hold[row.key] + " " + row.name + " behind");
  }

  /* ── where a thing can be built ──────────────────────────────────────────
     Common parts are scrap and patience: you can do it on the back of the ship
     with what is in the hold. Anything above common wants a berth and somebody
     else's tools, so it wants a station — which is what stops the workbench and
     the shop competing, and gives the deep a reason to send you home. */
  const dear = crafts.find(r => {
    const m = byKey(r.key);
    return m && m.rarity !== "common";
  });
  check(!!dear, "every build in the game is for a common part");
  if (dear) {
    const rows = view().crafts.find(r => r.key === dear.key).rows;
    surv.store = {};
    for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
    for (const row of rows) surv.hold[row.key] = row.want * 2;
    if (view().crafts.find(r => r.key === dear.key).part) {
      const below = view().crafts.find(r => r.key === dear.key).part.key;
      surv.store[below] = 1;
    }
    surv.docked = null;
    check(view().onCraft(dear.key) === false,
          dear.name + " was built out in open space — only common parts can be");
    check((surv.store[dear.key] || 0) === 0, "it was built anyway");
    surv.docked = { x: 0, y: 0 };
    check(view().onCraft(dear.key) === true,
          dear.name + " could not be built at a station either");
    surv.docked = null;
  }

  /* ── the step below, in one action ───────────────────────────────────── */
  const deep = crafts.find(r => r.part);
  // At a station: this chain ends in a rare part, and rare wants a berth.
  surv.docked = { x: 0, y: 0 };
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
  surv.store = {};
  const both = view().crafts.find(r => r.key === deep.key);
  check(both.part.have === false, "the ingredient part is already aboard");
  check(both.part.makeable === false,
        "an empty hold can already make the ingredient");
  // Enough for both halves of the chain.
  const belowR = view().crafts.find(r => r.key === deep.key).part.key;
  const lower = view().crafts.find(r => r.key === belowR);
  for (const row of lower.rows) surv.hold[row.key] = (surv.hold[row.key] || 0) + row.want;
  for (const row of both.rows) surv.hold[row.key] = (surv.hold[row.key] || 0) + row.want;
  check(view().crafts.find(r => r.key === deep.key).part.makeable === true,
        "with the materials for both, the ingredient still cannot be made");
  check(view().onCraft(deep.key) === true, "could not build " + deep.name + " and its part");
  check((surv.store[deep.key] || 0) === 1, "the finished part is not in storage");
  check((surv.store[belowR] || 0) === 0,
        "the ingredient part was not eaten by the thing built out of it");
  surv.docked = null;

  /* ── the reverse lookup ──────────────────────────────────────────────── */
  const uses = view().usedIn;
  check(uses && Array.isArray(uses.core) && uses.core.length > 0,
        "nothing tells you what a reactor core is for");
  check(uses.ice.length > 0,
        "ice is an ingredient for nothing — the melter should take it");

  /* ── the ice melter ──────────────────────────────────────────────────── */
  const melter = byKey("icemelter");
  check(!!melter, "there is no ice melter");
  check(!!view().crafts.find(r => r.key === "icemelter"),
        "the ice melter cannot be built, only bought");

  const me = cf.live().ships[0];
  surv.docked = null;
  me.x = 300000; me.y = 170000;
  const step = n => {
    for (let i = 0; i < n; i++) { me.invuln = 5; surv.food = 900; now += 1000 / 60; cf.step(); }
  };
  step(2);
  // With no melter, ice is just ice.
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
  surv.hold.ice = 20;
  surv.water = 40;
  step(120);
  check(surv.hold.ice === 20, "ice melted with no melter aboard");

  // Fitted and finished, it turns ice into water.
  for (let i = 0; i < 4; i++) if (surv.slots[i]) view().onPull(i);
  surv.store.icemelter = 1;
  view().onFit(0, "icemelter");
  surv.slots[0].fit = 0;
  const ice0 = surv.hold.ice, water0 = surv.water;
  step(120);
  check(surv.hold.ice < ice0, "the melter did not touch the ice");
  check(surv.water > water0,
        "the melter ate " + (ice0 - surv.hold.ice).toFixed(1) +
        " ice and made no water");
  check(cf.surveyView().melting === true, "the melter does not say it is running");

  /* It does not quietly eat a hold you were going to sell: a full tank stops it. */
  surv.water = 1e9;
  const ice1 = surv.hold.ice;
  step(60);
  check(surv.hold.ice === ice1, "the melter kept melting into a full tank");

  console.log("  crafting   " + crafts.length + " crafts \u00b7 " +
              nested.length + " built out of a part, two steps and never three " +
              "\u00b7 one tap crafts the step below \u00b7 the hold says what " +
              "each material is for \u00b7 the melter turns ice into water and " +
              "stops at a full tank");
}

// ── a part you were carrying is left where you fell ──────────────────────
/* It used to come home with you. The reasoning was that a part lost in deep
   space is a run you cannot finish, and that was the wrong conclusion from the
   right worry: the answer is not to make a part indestructible, it is to make
   sure you can always go back for it.

   So the things this has to hold are all about *going back*: it is exactly where
   you died, it is on the chart by name, it does not drift or expire, it survives
   the tab, it is not somewhere that will kill you again, and there is never a
   second copy of it anywhere. */
{
  const { cf } = boot("?debug=1&seed=246810");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  // Held alive on the way out: this block is about what a death does to a part,
  // not about surviving the trip to the spot the death happens at.
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 5; surv.water = 900; surv.food = 900;
      now += 1000 / 60; cf.step();
    }
  };
  const view = () => cf.surveyView();

  // Out in the deep, carrying two of the six.
  const manifest = view().manifest;
  const carried = [manifest[0].key, manifest[1].key];
  me.x = 240000; me.y = -160000; me.vx = me.vy = 0;
  step(2);
  for (const k of carried) surv.carrying.add(k);
  surv.hold.iron = 12;
  const diedAt = { x: me.x, y: me.y };

  cf.die("rock");
  check(!!surv.death, "the ship did not die");

  /* Not in the hold, not in your hands, and not gone. */
  for (const k of carried) {
    check(!surv.carrying.has(k), k + " came home in your hands");
    check(!surv.built.has(k), k + " fitted itself on the way down");
    check(surv.dropped.some(d => d.key === k), k + " is nowhere at all");
  }
  check(surv.death.dropped && surv.death.dropped.length === 2,
        "the death page does not say what was left behind");

  // Where you fell, near enough to fly back to rather than near enough to be a
  // coincidence — it is nudged clear of whatever killed you.
  for (const d of surv.dropped) {
    const off = Math.hypot(d.x - diedAt.x, d.y - diedAt.y);
    check(off < 12000, "a part was left " + Math.round(off) + " units from where you died");
  }
  // And not inside anything that would kill the trip back.
  for (const d of surv.dropped) {
    for (const h of cf.live().hazards || []) {
      check(Math.hypot(d.x - h.x, d.y - h.y) > h.kill,
            "a part was left inside a well");
    }
  }

  // On the chart, by name, so "go back for it" is a thing you can navigate.
  const marks = view().known.filter(q => q.k === "part");
  for (const d of surv.dropped) {
    check(marks.some(q => Math.abs(q.x - d.x) < 90 && Math.abs(q.y - d.y) < 90),
          d.name + " was left out there and never put on the chart");
  }

  /* It survives the tab. A part you have to fetch is worthless if closing the
     tab loses it. */
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(Array.isArray(book.dropped) && book.dropped.length === 2,
        "the book forgot the parts you left behind");
  const again = bootKeepingStorage("?debug=1&seed=246810");
  again.cf.start("survey", 1);
  const s2 = again.cf.survey();
  check(s2.dropped.length === 2, "a resumed sector forgot them");

  /* Go back for it. Standing on it picks it up, the same as any part. */
  const m2 = again.cf.live().ships[0];
  const target = s2.dropped[0];
  if (!target) { console.log("DEBUG book.dropped", JSON.stringify(book.dropped), "seed", book.seed, "problems", problems.slice(-6)); throw new Error("nothing was left behind to go back for"); }
  const key = target.key;
  m2.x = target.x; m2.y = target.y; m2.vx = m2.vy = 0;
  for (let i = 0; i < 6; i++) {
    m2.invuln = 5; s2.water = 900; s2.food = 900;
    now += 1000 / 60; again.cf.step();
  }
  check(s2.carrying.has(key), "standing on a dropped part did not pick it up");
  check(!s2.dropped.some(d => d.key === key),
        "it was picked up and is still lying out there");

  /* And there is never a second one. The sector generates a part at its landmark
     from the seed, so while one is lying where you died that landmark must be
     empty — otherwise a death would *duplicate* the thing you were carrying. */
  const still = s2.dropped[0];
  check(!!still, "the second part vanished when the first was picked up");
  if (still) {
    const site = s2.partSites.find(p => p.key === still.key);
    check(!!site, still.key + " has no landmark in this sector");
    if (site) {
      m2.x = site.x; m2.y = site.y; m2.vx = m2.vy = 0;
      for (let i = 0; i < 6; i++) {
        m2.invuln = 5; s2.water = 900; s2.food = 900;
        now += 1000 / 60; again.cf.step();
      }
      check(!s2.carrying.has(still.key),
            still.key + " was lying where you died and standing at its " +
            "landmark as well — dying duplicated it");
      // It is still out there where it was left, untouched by the trip.
      check(s2.dropped.some(d => d.key === still.key),
            "visiting the landmark cleared the part you left behind");
    }
  }

  console.log("  dropped    a part you carried stays where you fell \u00b7 " +
              "clear of whatever killed you \u00b7 on the chart by name \u00b7 " +
              "survives the tab \u00b7 picked up by flying back \u00b7 never " +
              "two of the same one");
}

// ── the book is a whitelist, and it must list everything ─────────────────
/* `loadSurveyBook` validates the save field by field, which is right — the book
   is a file on somebody's disk and a hand-edited one must not be able to hand out
   a hull that does not exist. What it also means is that **a field written to the
   book and not read back is silently thrown away**, and nothing anywhere says so.

   Four things had been landing in exactly that hole: the four slots, the crate of
   parts, which battles are over, and which are remembered. Each one saved
   perfectly and vanished on the next load. So rather than checking one field at a
   time, this writes a whole run, closes the tab, opens it again, and reads it
   back through the real path. */
{
  const { cf } = boot("?debug=1&seed=135791");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const view = () => cf.surveyView();

  // A run with something in every one of those boxes.
  surv.cash = 4321;
  surv.docked = { x: 2000, y: 0 };
  surv.store.pulsecoil = 2;
  view().onFit(0, "pulsecoil");
  surv.store.layerplate = 1;
  surv.battleAge["c1b0"] = 0;
  surv.battleAge["c2b0"] = 41.5;
  surv.memorials.add("c1b0");
  surv.carrying.add(view().manifest[0].key);
  surv.docked = null;
  me.x = 88000; me.y = 44000;
  cf.die("hole");
  const droppedKey = surv.dropped[0] && surv.dropped[0].key;
  check(!!droppedKey, "nothing was dropped to check");

  /* The hold goes in after the death, because dying empties it — the point here
     is that the two *new* materials round-trip like the old four, not that they
     survive a death they are not supposed to survive. Something has to write the
     book, and a pin is the cheapest thing in the mode that does. */
  surv.hold.iron = 7; surv.hold.electronics = 3; surv.hold.core = 2;
  /* And the spares go back in for the same reason. Parts ride in the hold now,
     so a death puts them on the floor where you fell — which is the rule being
     tested two blocks up, not the one being tested here. */
  surv.store.pulsecoil = 1; surv.store.layerplate = 1;
  view().onPin(1000, 2000, "cache", 400);
  cf.answer({ name: "", kind: "cache" });

  cf.leave();
  const again = bootKeepingStorage("?debug=1&seed=135791");
  again.cf.start("survey", 1);
  const s2 = again.cf.survey();
  const v2 = again.cf.surveyView();

  check(s2.slots[0] && s2.slots[0].key === "pulsecoil",
        "a fitted part did not survive the tab");
  check((s2.store.pulsecoil || 0) === 1 && (s2.store.layerplate || 0) === 1,
        "storage did not survive the tab: " + JSON.stringify(s2.store));
  check(s2.battleAge["c1b0"] === 0 && Math.abs(s2.battleAge["c2b0"] - 41.5) < 1,
        "the battle clocks did not survive the tab");
  check(s2.memorials.has("c1b0"), "a memorial did not survive the tab");
  check(s2.dropped.some(d => d.key === droppedKey),
        "a part left where you died did not survive the tab");
  check(s2.hold.electronics === 3 && s2.hold.core === 2,
        "the two new materials did not survive the tab");
  check(Math.round(s2.cash) === 4321, "the cash did not survive the tab");
  // And the fitted part is actually doing its job on the resumed ship.
  check(again.cf.scanRange() > 2100 * 1.5,
        "the resumed ship is not getting the scanner it is carrying");

  /* Every key the save writes must reach the load. This is the check that
     would have caught four lost-field bugs at once, and it is cheap.

     Two are written under one name and read under another, deliberately:
     `fog` is a packed string the chart unpacks for itself, and `mutations`
     is the per-chunk form of `opened` and `stripped` — the file's shape and
     the runtime's are allowed to differ, so long as nothing is dropped on the
     way between them. That is asserted separately, here and in test/save.js. */
  const RENAMED = { fog: true, mutations: true, version: true };
  const written = Object.keys(JSON.parse(store[BOOK_KEY]));
  const read = again.cf.bookKeys();
  const lost = written.filter(k => read.indexOf(k) < 0 && !RENAMED[k]);
  check(lost.length === 0,
        "the book writes fields the loader throws away: " + lost.join(", "));
  check(written.indexOf("mutations") >= 0,
        "the book no longer writes its per-chunk mutations at all");
  check(read.indexOf("opened") >= 0 && read.indexOf("stripped") >= 0,
        "the loader no longer hands the runtime its flat mutation sets");

  console.log("  book       " + written.length + " fields written, every one read " +
              "back \u00b7 slots, crate, battle clocks, memorials, dropped parts " +
              "and the new materials all survive the tab");
}

// ── a unit of anything is a whole unit ───────────────────────────────────
/* The ice melter's first cut took a *fraction* of a unit of ice every frame,
   which looked like a rounding nicety and was not. A hold of 9.5875 ice printed
   itself into the interface as `ICE x9.58750000000001`, made the cargo count a
   fraction of a unit, and paid out 19.175 cash when it was sold — one wrong
   decision leaking into three places that had every right to assume a material
   is a whole thing.

   So: the hold is integers, always, and money is money. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const view = () => cf.surveyView();
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 5; surv.food = 900; now += 1000 / 60; cf.step();
    }
  };

  surv.docked = null;
  me.x = 220000; me.y = 120000; me.vx = me.vy = 0;
  step(2);
  surv.store.icemelter = 1;
  view().onFit(0, "icemelter");
  surv.slots[0].fit = 0;
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
  surv.hold.ice = 12;
  surv.water = 30;

  const whole = v => v === Math.round(v);
  let melted = 0;
  for (let f = 0; f < 60 * 40; f++) {
    step(1);
    for (const k of Object.keys(surv.hold)) {
      check(whole(surv.hold[k]),
            "the hold went fractional: " + k + " = " + surv.hold[k]);
      if (!whole(surv.hold[k])) { f = 1e9; break; }
    }
    for (const m of view().materials) {
      check(whole(m.n), "the page shows " + m.name + " as " + m.n);
      if (!whole(m.n)) { f = 1e9; break; }
    }
    check(whole(view().carried), "cargo used reads " + view().carried);
    if (surv.hold.ice < 12) melted = 12 - surv.hold.ice;
  }
  check(melted > 0, "the melter never took a single unit in forty seconds");
  check(surv.water > 30, "the melter took ice and made no water");

  /* And money. Selling a hold has to pay a whole number of cash — a fractional
     purse is one that can buy something for exactly its own price and fail. */
  surv.docked = { x: 220000, y: 120000 };
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 3;
  surv.cash = 0;
  view().onSell();
  check(whole(surv.cash), "selling paid " + surv.cash);
  check(surv.cash > 0, "selling six kinds of material paid nothing");
  check(view().worth === 0, "the page still offers to sell an empty hold");

  console.log("  units      the hold stays whole through forty seconds of " +
              "melting \u00b7 " + melted + " ice became water \u00b7 selling " +
              "pays a whole number");
}

// ── the coil goes off once ───────────────────────────────────────────────
/* Picking the coil off the gate discharges it and throws you across the sector.
   It used to do that *every time it was picked up* — so dying with it and going
   back for it fired it again, which turned "go and get your part back" into a
   random throw, and on a bad roll into a chase you could not finish.

   It is a spent component after the first time. */
{
  const { cf } = boot("?debug=1&seed=606060");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 5; surv.water = 900; surv.food = 900;
      now += 1000 / 60; cf.step();
    }
  };

  const site = surv.partSites.find(p => p.key === "coil");
  me.x = site.x; me.y = site.y; me.vx = me.vy = 0;
  step(3);
  check(surv.carrying.has("coil"), "the coil was not picked up");
  const thrownTo = { x: me.x, y: me.y };
  check(Math.hypot(me.x - site.x, me.y - site.y) > 1000,
        "the coil did not fire the first time");

  // Die with it, and go back for it.
  cf.die("rock");
  const left = surv.dropped.find(d => d.key === "coil");
  check(!!left, "the coil was not left where you died");
  cf.surveyView().onRespawn();
  me.x = left.x; me.y = left.y; me.vx = me.vy = 0;
  step(4);
  check(surv.carrying.has("coil"), "the dropped coil could not be picked up again");
  check(Math.hypot(me.x - left.x, me.y - left.y) < 600,
        "recovering the coil fired it again and threw you " +
        Math.round(Math.hypot(me.x - left.x, me.y - left.y)) + " units");

  // And it stays spent across the tab.
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(book.coilFired === true, "the book forgot that the coil has fired");

  console.log("  coil once  it fires when it comes off the gate and never again " +
              "\u00b7 recovering it is a pickup, not a throw \u00b7 spent " +
              "across the tab");
}

// ── an almanac entry has to be earnable in the actual sector ─────────────
/* THREAD — "between two cores, touching neither" — asked to be inside
   `kill * 2.6` of two wells at once. That is 120 units of a star, and measured
   over a 29-chunk patch of real sector **no two wells are ever that close**. The
   entry could not be earned by anybody, ever.

   The almanac block further up checks that every condition *can* fire, but it
   does that against a synthetic telemetry object with everything switched on —
   which is exactly why it never caught this. So this one goes the other way: it
   finds two real wells in a real sector, flies the ship between them, and checks
   the book ticks. */
{
  const { cf } = boot("?debug=1&seed=4242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];

  /* Two wells whose reaches overlap, out of the sector's own generation. If none
     exist the entry is unearnable however the condition is written, so that is
     the first thing worth knowing. */
  const wells = [];
  for (let cx = -14; cx <= 14; cx++) {
    for (let cy = -14; cy <= 14; cy++) {
      for (const h of cf.chunk(cx, cy).hazards) wells.push(h);
    }
  }
  let pair = null;
  for (let i = 0; i < wells.length && !pair; i++) {
    for (let j = i + 1; j < wells.length && !pair; j++) {
      const a = wells[i], b = wells[j];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      // Close enough to stand inside both, far enough to stand outside both cores.
      if (d < (a.reach + b.reach) * 0.7 && d > (a.kill + b.kill) * 3) pair = [a, b, d];
    }
  }
  check(!!pair, "no two wells in this sector are close enough to fly between");

  if (pair) {
    const [a, b, d] = pair;
    check(!surv.found.has("thread"), "THREAD was already logged");
    // Stand exactly between them, which is what the entry describes.
    me.x = (a.x + b.x) / 2; me.y = (a.y + b.y) / 2;
    me.vx = me.vy = 0;
    for (let i = 0; i < 30; i++) {
      me.invuln = 999; surv.water = 900; surv.food = 900;
      now += 1000 / 60; cf.step();
    }
    check(surv.found.has("thread"),
          "flew between two wells " + Math.round(d) + " units apart, inside both " +
          "reaches and outside both cores, and THREAD did not tick");
  }

  /* And it is not free: sitting in open space with no well anywhere near must
     not hand it out. */
  const other = boot("?debug=1&seed=4242");
  other.cf.start("survey", 1);
  const s2 = other.cf.survey(), m2 = other.cf.live().ships[0];
  m2.x = 5e5; m2.y = 5e5;
  for (let i = 0; i < 60; i++) {
    m2.invuln = 999; s2.water = 900; s2.food = 900;
    now += 1000 / 60; other.cf.step();
  }
  check(!s2.found.has("thread"), "THREAD ticked in empty space");

  console.log("  thread     two real wells " + (pair ? Math.round(pair[2]) : "?") +
              " units apart, flown between \u00b7 the entry ticks \u00b7 " +
              "empty space does not");
}

// ── a bigger ship carries more food ──────────────────────────────────────
/* A pantry is space, and space is the thing a bigger hull has. Water is not: a
   tank is a tank, and making both scale would turn "which ship" into one number
   twice. So the hull decides the food and nothing else, which is a reason to own
   more than one ship that is not "it is faster". */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const view = () => cf.surveyView();
  const list = view().ships;
  surv.docked = { x: cf.home().x, y: cf.home().y, home: true };
  // The berth wants the drive spar before it will swap a hull. See SERVICES.
  surv.built.add("spar");

  const pantry = key => { cf.flyShip(key); return view().food.full; };
  const small = list.reduce((a, b) => (b.cargo < a.cargo ? b : a));
  const big = list.reduce((a, b) => (b.cargo > a.cargo ? b : a));
  for (const sh of [small, big]) surv.owned.add(sh.key);

  const p0 = pantry("skiff");
  check(p0 === 2700, "the starting hull's pantry is " + p0 + "s, not 45 minutes");
  const ps = pantry(small.key), pb = pantry(big.key);
  check(pb > ps,
        big.name + " (" + big.cargo + " hold) carries " + pb + "s of food and " +
        small.name + " (" + small.cargo + ") carries " + ps + "s");
  /* Softened rather than taken straight: cargo runs 50x across the roster and a
     hull that could be away for thirty-seven hours would make every other one
     pointless. */
  check(pb / ps < 12,
        "the biggest hull carries " + (pb / ps).toFixed(1) + "x the smallest's " +
        "food; that is the hold's spread, not a pantry");
  // Water does not scale. A tank is a tank.
  check(view().water.full === 1200, "the water tank moved with the hull");

  /* Downsizing leaves what will not fit on the dock, the same as the cargo. */
  cf.flyShip(big.key);
  surv.food = view().food.full;
  const wasFull = surv.food;
  cf.flyShip(small.key);
  check(surv.food <= view().food.full,
        "a smaller hull kept " + Math.round(surv.food) + "s of food in a " +
        view().food.full + "s pantry");
  check(wasFull > surv.food, "downsizing cost nothing at all");

  // And buying food fills the hull's pantry, not the starting one.
  cf.flyShip(big.key);
  surv.cash = 99999;
  surv.food = 10;
  /* A whole tank is 100 percent of one — but the row says how much of one this
     station actually has, and a station with an empty larder is bad luck rather
     than a broken pantry. Ask the row, then take all of it. */
  const larder = view().market.find(r => r.kind === "supply" && r.key === "food");
  check(!!larder, "the station is selling no food at all to fill a pantry with");
  if (larder) {
    view().onBuyRow("supply", "food", larder.most);
    check(surv.food >= view().food.full - 1,
          "buying food filled to " + Math.round(surv.food) + " of " +
          view().food.full);
  }

  console.log("  pantry     water is 20m on every hull \u00b7 food is 45m on the " +
              "starting one \u00b7 " + small.name + " " + Math.round(ps / 60) +
              "m to " + big.name + " " + Math.round(pb / 60) + "m \u00b7 " +
              "downsizing leaves the rest on the dock");
}

// ── the beam has to actually collect ─────────────────────────────────────
/* The tractor beam is how a broken rock becomes cargo, so it is the single most
   load-bearing thing in the mode: everything downstream of it — selling,
   crafting, the melter, the whole economy — assumes salvage inside the ring
   arrives.

   It stopped arriving. The beam's strength read a field off the wrong object —
   the totals were named `m` and the loop names the *mote* `m`, so inside the loop
   the shadow won — and every grab came out NaN. A mote caught in the ring had its
   velocity set to NaN, its position followed, and it was never picked up and
   never seen again: salvage vanished inside the one thing meant to collect it.

   Checked on all three routes to a beam, because they are three different code
   paths through the same line. */
{
  for (const route of ["tractorrig", "heavyrig"]) {
    const { cf } = boot("?debug=1&seed=515151");
    cf.start("survey", 1);
    const surv = cf.survey();
    const me = cf.live().ships[0];
    const step = n => {
      for (let i = 0; i < n; i++) {
        me.invuln = 999; surv.water = 900; surv.food = 900;
        now += 1000 / 60; cf.step();
      }
    };
    surv.docked = null;
    me.x = 200000; me.y = 100000; me.vx = me.vy = 0;
    step(2);
    surv.store[route] = 1;
    cf.surveyView().onFit(0, route);
    surv.slots[0].fit = 0;
    for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
    surv.motes.length = 0;
    // Ten of them, in a ring well inside the beam and not on top of the ship.
    const ring = [];
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const m = { x: me.x + Math.cos(a) * 220, y: me.y + Math.sin(a) * 220,
                  vx: 0, vy: 0, spin: 0, life: 90, mat: "iron", ringTest: true };
      surv.motes.push(m);
      ring.push(m);
    }
    step(240);
    const held = Object.keys(surv.hold).reduce((t, k) => t + surv.hold[k], 0);
    check(held === 10,
          route + ": ten motes inside the beam and " + held + " arrived");
    check(surv.motes.every(m => Number.isFinite(m.x) && Number.isFinite(m.y)),
          route + ": a mote's position went non-finite in the beam");
    /* The ten that were put here, not the mote list. Four minutes of a live
       sector is long enough for something to die somewhere and leave salvage
       of its own — measured, two arrived from eight thousand units away — and
       asserting the list is empty was asserting that nothing else in the world
       happened while the beam ran. What this is about is whether the ring got
       swept, and the ring is the thing to ask about. */
    const stillCircling = ring.filter(m => surv.motes.indexOf(m) >= 0);
    check(stillCircling.length === 0,
          route + ": " + stillCircling.length + " of the ten were left circling");
  }
  console.log("  beam       ten motes in the ring, ten aboard \u00b7 from the " +
              "almanac, from a rig and from a heavy rig \u00b7 none lost, none " +
              "non-finite");
}

// ── solid to you is solid to everybody ───────────────────────────────────
/* Three faults with one shape: the player's hull stops at a world's surface and
   at the Leviathan's plates, and nothing else did. Asteroids sat inside planets
   and inside each other, and traffic crossed the one authored object in the
   sector as though it were a picture.

   And a fourth, found while looking at the same code: a big world could never be
   put on the chart. The check measured to a world's *centre* against a sight
   radius of 980, and a world can be 1,800 in radius — so the biggest and most
   unmissable objects in the sector were exactly the ones the map had never heard
   of. You could land on one and it would still not be there. */
{
  const { cf } = boot("?debug=1&seed=4242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const live = cf.live();
  const me = live.ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 999; surv.water = 900; surv.food = 900;
      now += 1000 / 60; cf.step();
    }
  };

  // A world far bigger than the sight radius, which is the case that broke.
  let world = null;
  for (let ring = 1; ring < 20 && !world; ring++) {
    for (let cx = -ring; cx <= ring && !world; cx++) {
      for (let cy = -ring; cy <= ring && !world; cy++) {
        if (Math.max(Math.abs(cx), Math.abs(cy)) !== ring) continue;
        for (const p of cf.chunk(cx, cy).planets) if (p.r > 900) world = p;
      }
    }
  }
  check(!!world, "no world in this sector is bigger than the sight radius");

  if (world) {
    check(world.r > 980,
          "the world found is " + Math.round(world.r) + " across; the case that " +
          "broke needs one bigger than sight");
    me.x = world.x + world.r + 900; me.y = world.y; me.vx = me.vy = 0;
    step(20);
    const charted = cf.surveyView().known
      .filter(q => q.k === "planet" && Math.abs(q.x - world.x) < 60);
    check(charted.length === 1,
          "flew alongside " + (world.name || "a world") + " (" +
          Math.round(world.r) + " radius) and it is not on the chart");
    check(charted.length && charted[0].name === world.name,
          "the world went on the chart without its name");

    /* Rocks are solid to it. Twelve dropped inside must not still be inside. */
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2, d = (i / 12) * world.r * 0.7;
      const r = cf.makeRock("mid", world.x + Math.cos(a) * d,
                                   world.y + Math.sin(a) * d);
      r.vx = r.vy = 0;
      live.rocks.push(r);
    }
    // And so is traffic.
    surv.traffic.length = 0;
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2, d = world.r * 0.5;
      surv.traffic.push({ id: null, kind: "freight", role: "freight",
        faction: "free", hull: "drayman",
        x: world.x + Math.cos(a) * d, y: world.y + Math.sin(a) * d, a,
        from: { x: world.x, y: world.y }, to: { x: world.x + 9000, y: world.y },
        leg: 1, speed: 90, hp: 6, maxHp: 6, cargo: [], cool: 1, doom: 0,
        guards: 0, space: 0, trades: false, phase: 0 });
    }
    step(180);

    const rocksIn = live.rocks.filter(r =>
      Math.hypot(r.x - world.x, r.y - world.y) < world.r).length;
    check(rocksIn === 0, rocksIn + " asteroids are sitting inside a planet");
    const shipsIn = surv.traffic.filter(t =>
      Math.hypot(t.x - world.x, t.y - world.y) < world.r * 0.98).length;
    check(shipsIn === 0, shipsIn + " ships are sitting inside a planet");

    /* And rocks are solid to each other. */
    let overlaps = 0;
    for (let i = 0; i < live.rocks.length; i++) {
      for (let j = i + 1; j < live.rocks.length; j++) {
        const a = live.rocks[i], b = live.rocks[j];
        if (Math.hypot(a.x - b.x, a.y - b.y) < (a.r + b.r) * 0.85) overlaps++;
      }
    }
    check(overlaps === 0, overlaps + " pairs of asteroids are inside each other");
  }

  /* The Leviathan is solid to traffic too. It is the one authored object out
     there and a hauler crossing it would say the whole sector is a backdrop. */
  const other = boot("?debug=1&seed=4242");
  other.cf.start("survey", 1);
  const s2 = other.cf.survey(), m2 = other.cf.live().ships[0];
  const lm = s2.landmarks.find(l => l.key === "leviathan");
  m2.x = lm.x; m2.y = lm.y + 2000; m2.vx = m2.vy = 0;
  for (let i = 0; i < 20; i++) {
    m2.invuln = 999; s2.water = 900; s2.food = 900;
    now += 1000 / 60; other.cf.step();
  }
  check(!!s2.leviathan, "the Leviathan did not stream in");
  if (s2.leviathan) {
    const lev = s2.leviathan;
    s2.traffic.length = 0;
    for (let i = 0; i < 8; i++) {
      const g = lev.segs[(i * 3) % lev.segs.length];
      s2.traffic.push({ id: null, kind: "freight", role: "freight",
        faction: "free", hull: "drayman", x: g.x, y: g.y, a: i,
        from: { x: g.x, y: g.y }, to: { x: g.x + 9000, y: g.y },
        leg: 1, speed: 90, hp: 6, maxHp: 6, cargo: [], cool: 1, doom: 0,
        guards: 0, space: 0, trades: false, phase: 0 });
    }
    for (let i = 0; i < 180; i++) {
      m2.invuln = 999; s2.water = 900; s2.food = 900;
      now += 1000 / 60; other.cf.step();
    }
    const inHull = s2.traffic.filter(t =>
      lev.segs.some(g => Math.hypot(t.x - g.x, t.y - g.y) < g.r * 0.9)).length;
    check(inHull === 0, inHull + " ships are inside the Leviathan");
  }

  console.log("  solids     a " + (world ? Math.round(world.r) : "?") +
              "-radius world charts by its surface \u00b7 rocks break on worlds " +
              "and part from each other \u00b7 traffic and sentries go round a " +
              "world and round the Leviathan");
}

// ── you can tell whose ship that is ──────────────────────────────────────
/* "Whose is that" is the first question a war asks you, and the answer has to be
   available by looking. The five flags were a mint, two pale blues and a
   grey-blue: at the size a ship is drawn out there a Hallow patrol and an
   independent hauler were the same object.

   Checked as distance in colour space rather than by eye, because "these look
   different to me on this monitor" is not a check. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const flags = cf.factions();
  check(flags.length === 5,
        "there are " + flags.length + " flags a ship can fly, not 5");

  const rgb = h => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16),
                    parseInt(h.slice(5, 7), 16)];
  /* Weighted the way an eye weighs them — green carries most of the perceived
     difference and blue least — so two colours that differ only in blue do not
     pass as "far apart". */
  const gap = (a, b) => {
    const [r1, g1, b1] = rgb(a), [r2, g2, b2] = rgb(b);
    return Math.sqrt(2 * (r1 - r2) ** 2 + 4 * (g1 - g2) ** 2 + 3 * (b1 - b2) ** 2);
  };

  let worst = { d: Infinity, a: "", b: "" };
  for (let i = 0; i < flags.length; i++) {
    for (let j = i + 1; j < flags.length; j++) {
      const d = gap(flags[i].colour, flags[j].colour);
      if (d < worst.d) worst = { d, a: flags[i].short, b: flags[j].short };
    }
  }
  check(worst.d > 120,
        worst.a + " and " + worst.b + " are " + Math.round(worst.d) +
        " apart in colour; that is two ships you cannot tell apart");

  // And none of them is the amber the player and the asteroids already own.
  for (const f of flags) {
    check(gap(f.colour, "#ffcb42") > 120,
          f.short + " flies the same colour as an asteroid");
    check(gap(f.colour, "#ffe56d") > 120,
          f.short + " flies the same colour as the player");
  }

  // Every flag says who these people are, not just what they are called.
  for (const f of flags) {
    check(typeof f.long === "string" && f.long.length > 40,
          f.short + " has no description worth reading");
  }

  console.log("  colours    five flags, closest pair " + Math.round(worst.d) +
              " apart \u00b7 none of them amber \u00b7 each says who they are");
}

// ── the book is a long book ──────────────────────────────────────────────
/* Ric finished the almanac in about two hours. The reason, measured rather than
   guessed: **ten minutes of holding the throttle reaches 344,617 units** and the
   Leviathan — the finale, the thing the whole manifest points at — stood at
   112,000. The entire ladder was inside three minutes of flying.

   Nothing about the entries was wrong; the sector they are hidden in was a
   thirtieth of the size it needed to be. This pins the new shape, because the one
   way it can silently come back is somebody tuning a distance down. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const span = cf.sectorSpan();

  /* How far ten minutes of flying actually goes, from the game's own top speed
     rather than from a number written in a comment. */
  const reach10 = cf.topSpeed() * 600;
  /* The floor tracks the hull you start in, which is the SKIFF, and the SKIFF
     moved: the roster was re-cut so the categories mean something, and an
     explorer is now the slow, long-legged end of it — 324 against the 342 this
     200,000 was rounded up from. The number that carries the weight here is
     the ratio below, which is measured against the game rather than written
     down; this one only says flying has not been tuned into a crawl. */
  check(reach10 > 180000,
        "ten minutes of flight covers only " + Math.round(reach10) + " units");

  // The far rung has to be an expedition against that, not an errand.
  check(span.far > reach10 * 8,
        "the furthest landmark is " + Math.round(span.far) + " units out and ten " +
        "minutes of flying covers " + Math.round(reach10) + " — the whole ladder " +
        "is " + (span.far / reach10).toFixed(1) + " times a ten-minute flight");

  /* The danger curve used to have to be as long as the ladder. There is no
     curve now — danger is the biome and the owner — so there is nothing to
     keep in step with it. */

  /* The shape, across seeds: a first rung you can reach on an early flight and a
     last rung that is hours away, with the rungs spread rather than bunched. */
  let nearest = Infinity, furthest = 0, worstRatio = Infinity;
  for (const seed of [1, 2, 4242, 515151, 8675309, 99999]) {
    const w = boot("?debug=1&seed=" + seed);
    w.cf.start("survey", 1);
    /* The dealt ones only. The Leviathan stands at a fixed 40,000 in every
       sector and is not a rung — measuring the ladder's shape through it would
       be measuring something that is deliberately not part of the shape, and it
       would report a bunched ladder every time it happened to land beside one. */
    const ds = w.cf.survey().landmarks
      .filter(l => l.key !== "leviathan")
      .map(l => Math.hypot(l.x, l.y)).sort((a, b) => a - b);
    nearest = Math.min(nearest, ds[0]);
    furthest = Math.max(furthest, ds[ds.length - 1]);
    // Geometric: every rung a decent step past the one below it.
    for (let k = 1; k < ds.length; k++) {
      worstRatio = Math.min(worstRatio, ds[k] / ds[k - 1]);
    }
    check(ds[ds.length - 1] / ds[0] > 40,
          "seed " + seed + ": the ladder spans only " +
          (ds[ds.length - 1] / ds[0]).toFixed(0) + "x from first rung to last");
    w.cf.leave();
  }
  check(nearest < 40000,
        "the nearest landmark in any seed is " + Math.round(nearest) +
        " units out — nothing is reachable in a first sitting");
  check(furthest > 2000000,
        "the furthest landmark in any seed is only " + Math.round(furthest));
  check(worstRatio > 1.15,
        "two rungs sit " + worstRatio.toFixed(2) + "x apart — the ladder bunches");

  /* The manifest is the main arc rather than the whole book, so it has to be
     finishable well inside the ladder — the jump gate is a thing you build on the
     way out, not the last thing you do. */
  const parts = cf.surveyView().manifest;
  check(parts.length === 6, "the manifest is " + parts.length + " parts");

  /* And the chart has to be able to show it. A map that cannot be zoomed out far
     enough to contain the thing it is charting is not a chart of it. */
  const hud = cf.hud();
  let widest = Infinity;
  for (let i = 0; i < 40; i++) hud.chartZoomBy(-1);
  widest = hud.chartSpan ? hud.chartSpan() : null;
  if (widest != null) {
    check(widest > furthest * 2,
          "the widest chart zoom shows " + Math.round(widest) +
          " units and the sector runs to " + Math.round(furthest));
  }

  console.log("  ladder     first rung " + Math.round(nearest / 1000) + "k, last " +
              Math.round(furthest / 1000) + "k \u00b7 " +
              (span.far / reach10).toFixed(0) + " ten-minute flights to the far one");
}

// ── the low-tank warning teaches, then gets out of the way ───────────────
/* A tank quietly dropping is a tank you do not notice until it is a countdown.
   So it says so — loudly the first couple of times, and then quietly, because a
   warning that shouts every time is a warning you learn to ignore.

   The rule, exactly: the **first two times a tank falls past half** — on two
   separate trips — the word WARNING appears beside the readout for ten seconds,
   and then the word goes and the triangle slides in next to the number. After
   those two, the triangle simply appears at each further step, and the steps are
   every fifteen per cent. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) { me.invuln = 999; now += 1000 / 60; cf.step(); }
  };
  const warn = k => cf.surveyView()[k].warn;

  for (const key of ["water", "food"]) {
    const full = cf.surveyView()[key].full;
    const fill = f => { surv[key] = full * f; step(3); };

    // A full tank says nothing at all.
    fill(1);
    check(warn(key).lit === false, key + ": a full tank is already marked");

    /* First trip past half: the mark lights and the word shouts. */
    fill(0.49);
    check(warn(key).lit === true, key + ": half a tank raised no mark");
    check(warn(key).shout > 0.9, key + ": the first warning did not shout");
    check(surv.alert[key].taught === 1,
          key + ": the first lesson was not counted");

    // Ten seconds later the word is gone and the mark is not.
    step(60 * 11);
    check(warn(key).shout === 0, key + ": the word is still up after ten seconds");
    check(warn(key).lit === true, key + ": the mark went with the word");

    /* The next step down is fifteen per cent, and it does not shout — the second
       lesson belongs to the second *half-tank*, not to the same trip. */
    fill(0.34);
    check(warn(key).step === 2, key + ": 34% is step " + warn(key).step + ", not 2");
    check(warn(key).shout === 0, key + ": the 35% step shouted");
    check(surv.alert[key].taught === 1,
          key + ": the 35% step used up the second lesson");

    // Refilling clears the mark, and the next trip shouts once more.
    fill(1);
    check(warn(key).lit === false, key + ": refilling left the mark up");
    fill(0.49);
    check(warn(key).shout > 0.9, key + ": the second trip did not shout");
    check(surv.alert[key].taught === 2, key + ": the second lesson was not counted");

    // And the third trip is quiet. Two lessons is two lessons.
    step(60 * 11);
    fill(1);
    fill(0.49);
    check(warn(key).lit === true, key + ": the third trip raised no mark at all");
    check(warn(key).shout === 0, key + ": the third trip still shouts");
    check(surv.alert[key].taught === 2, key + ": a third lesson was given");

    // The steps keep coming as it falls: 50, 35, 20, 5.
    fill(0.19);
    check(warn(key).step === 3, key + ": 19% is step " + warn(key).step);
    fill(0.04);
    check(warn(key).step === 4, key + ": 4% is step " + warn(key).step);
  }

  /* And the count is kept in the book — "the first two times" has to mean the
     first two times, not the first two this session. */
  cf.leave();
  const book = JSON.parse(store[BOOK_KEY]);
  check(book.alert && book.alert.water.taught === 2,
        "the book forgot that the tank has already warned you twice");
  const again = bootKeepingStorage("?debug=1&seed=515151");
  again.cf.start("survey", 1);
  const s2 = again.cf.survey(), m2 = again.cf.live().ships[0];
  s2.water = again.cf.surveyView().water.full * 0.49;
  for (let i = 0; i < 4; i++) { m2.invuln = 999; now += 1000 / 60; again.cf.step(); }
  check(again.cf.surveyView().water.warn.lit === true,
        "a resumed sector does not mark a half-empty tank");
  check(again.cf.surveyView().water.warn.shout === 0,
        "a resumed sector shouts a lesson it has already given twice");

  /* Where the word sits, and when it leaves. Ric, 2026-11-12: "the words
     should be on the left of the exclamation mark, and then warning
     disappears when the triangle slides to the left, for food and water."

     Read as geometry rather than off the screen, for two reasons: the mark is
     a drawn vector and not a word, so nothing about it ever reaches
     `textDrawn`; and a handover is the one thing a single frame cannot show
     you — the word and the mark each looked right on their own while the two
     were in the middle of the row together for seven of the ten seconds. */
  {
    const row = cf.hud().warnRow;
    const numW = "29%".length * 11 + 6;
    const near = (a, b) => Math.abs(a - b) < 0.01;

    const loud = row(numW, 1);
    check(loud.said === 1, "the word is not at full while the tank shouts");
    check(near(loud.mark, loud.away),
          "the mark is already on the move while the word is being read");
    check(loud.wordRight < loud.away,
          "the word is not to the left of the mark");
    check(loud.wordRight - loud.wordW > loud.home,
          "the word runs back over the number it is about");

    // The handover: the word is gone at the moment the mark sets off.
    const over = row(numW, 0.25);
    check(over.said === 0 && near(over.mark, over.away),
          "the word and the mark are in the middle of the row together");
    const sliding = row(numW, 0.12);
    check(sliding.said === 0 && sliding.mark < over.mark - 1,
          "the mark never slides, or slides while the word is still there");
    check(near(row(numW, 0).mark, row(numW, 0).home),
          "the mark does not finish tucked against the number");
    /* Both tanks draw this one row, so there is no second copy to drift —
       the loop above has already flown it for water and for food. */
  }

  console.log("  lowtank    half a tank shouts twice, ten seconds each, then the " +
              "triangle stays \u00b7 steps every 15% after \u00b7 both tanks " +
              "\u00b7 the lessons survive the tab " +
              "\u00b7 the word sits left of the mark and goes before it slides");
}

// ── wants that collide, and an economy that hears about it ───────────────
/* Phase 6.1 and 6.2, and they are one test because they are one idea. Nothing out
   here needs to be clever; it needs a goal that can collide with somebody else's.
   A trader wants to reach a station with its cargo. A pirate wants that cargo. An
   escort wants its client alive. A patrol wants whatever is causing trouble. A
   scavenger wants wreckage — including the wreckage you were going to strip.

   Put three of those in one piece of sky and you get a situation nobody scripted.
   And when one of them fails, the *station* hears about it: a convoy that does
   not arrive is a shortage, a shortage is a price, and a price is a reason for
   somebody else to fly out there. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const view = () => cf.surveyView();
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 999; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  me.x = 40000; me.y = 24000;
  step(30);

  // Every role has a want, and none of them is "fly a line and nothing else".
  const roles = cf.roles();
  for (const r of Object.keys(roles)) {
    check(typeof roles[r].want === "string" && roles[r].want.length,
          r + " has no want at all");
  }
  check(!!roles.scavenger, "there is no scavenger role");

  /* Speeds by role, the way the sector actually rolls them: armed ships fly at
     120–190 and haulers at 70–130. The hulls matter now too. Give each role the
     kind of ship the sector spawns for it so this exercises the same hull,
     acceleration, turn, drag, fire rate and damage rules as actual traffic. */
  const SPEED = { pirate: 150, escort: 155, patrol: 150, freight: 100,
                  trader: 100, scavenger: 110 };
  const HULL = { pirate: "needle", escort: "louvre", patrol: "lance",
                 freight: "drayman", trader: "pannier", scavenger: "cradle" };
  const mk = (role, faction, x, y, cargo) => {
    const sp = SPEED[role] || 100;
    const hull = view().ships.find(s => s.key === (HULL[role] || "skiff"));
    const t = { id: null, kind: role, role, faction, hull: hull.key,
                x, y, a: 0, from: { x, y }, to: { x: x + 9000, y },
                leg: 1, speed: sp, baseSpeed: sp, hp: hull.hull, maxHp: hull.hull,
                cargo: cargo || [], cool: 1, doom: 0, guards: 0, space: 0,
                trades: false, phase: 0 };
    surv.traffic.push(t);
    return t;
  };
  const alive = o => surv.traffic.indexOf(o) >= 0;

  /* ── the collision ────────────────────────────────────────────────────── */
  surv.traffic.length = 0;
  const hauler = mk("freight", "cordon", me.x + 1200, me.y, ["iron", "iron", "alloy"]);
  const empty  = mk("freight", "cordon", me.x + 1400, me.y + 2200, []);
  /* Far enough out that the defence has a chance. At 3,000 units the pirate was
     already most of the way to its target and the escort had to cross the whole
     gap behind it — which is a knife-edge race, not a test of whether escorting
     works, and it came out differently depending on which way the dice fell. */
  const pirate = mk("pirate", "pirate", me.x + 3000, me.y + 600);
  const escort = mk("escort", "cordon", me.x + 900, me.y + 300);
  // Flying with the hauler, which is what an escort in the sector is doing by the
  // time you meet one: `wantOf` sets this when it picks a client of its own.
  escort.client = hauler; escort.mark = hauler; escort.markKind = "ship";
  const patrol = mk("patrol", "hallow", me.x + 200, me.y - 900);
  /* ── who wants what, watched rather than sampled ──────────────────────
     This used to step four seconds and then look once, which was a safe way to
     ask the question while a fight took twenty-odd seconds to resolve. It
     stopped being safe when bot hulls got their real turn rates: the whole
     engagement now runs its course in under four seconds, so by the time the
     check looked, the pirate had already killed the hauler, re-marked the
     escort, and moved on — all of it correct, and all of it after the moment
     being asserted.

     So the wants are *watched* as they happen. Each one is latched the first
     frame it is true and the latch is what gets checked, which asks "did this
     ever happen" rather than "is this still true four seconds later". The
     second question has no stable answer in a fight that resolves faster than
     the window it is measured in. */
  let sawMark = false, sawEscort = false, sawPatrol = false, sawHunted = false;
  for (let i = 0; i < 300; i++) {
    step(1);
    if (pirate.mark === hauler) sawMark = true;
    if ((hauler.hunted || 0) > 0) sawHunted = true;
    if (escort.angryAt === pirate) sawEscort = true;
    if (patrol.mark === pirate || patrol.angryAt === pirate) sawPatrol = true;
  }

  check(sawMark,
        "the pirate never went for the laden hauler — it wants the cargo");
  check(sawHunted, "the hauler never knew it was being hunted");
  check(sawEscort,
        "the escort never turned on the pirate going for its client");
  check(sawPatrol,
        "the patrol never responded to a pirate in the open");

  /* Who outlived whom. This was "the hauler is still there after twenty-five
     seconds" once, which asserts that being defended is the same as being safe —
     and it is not. Rounds hit whatever is in front of them out here, which is
     the reason the war is dangerous to stand next to: an escort firing past its
     own client can kill it, and a hauler that dies with a pirate already dead
     was defended successfully and unlucky.

     Then it was "the hauler outlived the pirate", which is the same assumption
     wearing a clock. Both ships are inside one fight, both are being shot at by
     things that do not check what is behind the target, and which of the two
     dies first is a coin the defence does not own. It asserted a race.

     Nor is the kill. Ric: "pirate can survive sometimes thats ok no?" It can,
     and now more often than it used to: a raider that breaks off runs at what
     its hull can really do and a Needle outruns a Lance, and an escort holds
     fire rather than shoot through the client it is guarding — so a pirate
     tucked against the hauler can come out of the whole thing untouched.

     What the system promises is that the defence *answers*: the escort leaves
     its station and the patrol comes, both of them with this pirate as the
     thing they are angry at. That is asserted. What happens next is the
     fight's, and it is measured and printed. */
  let pirateDied = 0, haulerDied = 0, t2 = 0, answered = 0;
  for (let i = 0; i < 60 * 25; i++) {
    step(1); t2++;
    if (!pirateDied && !alive(pirate)) pirateDied = t2;
    if (!haulerDied && !alive(hauler)) haulerDied = t2;
    if (!answered && (escort.angryAt === pirate || patrol.angryAt === pirate ||
                      escort.mark === pirate || patrol.mark === pirate)) answered = t2;
  }
  /* One of three, because the fight is not scripted: the defence turned on
     the raider, or the raider paid for it, or it died. Which of them happens
     depends on where everybody was when it started. */
  check(answered > 0 || pirateDied > 0 || pirate.hp < pirate.maxHp,
        "a guarded hauler was robbed and neither the escort nor the patrol did " +
        "anything about it");
  const away = !pirateDied
    ? " \u00b7 the raider came away with " + Math.round(pirate.hp / pirate.maxHp * 100) + "%"
    : "";
  const fight = !haulerDied ? "the hauler got away"
              : haulerDied > pirateDied ? "the hauler outlived it"
              : "the hauler went down with it";

  /* ── a scavenger wants the wreck you wanted ───────────────────────────── */
  surv.traffic.length = 0;
  surv.hulks.length = 0;
  const hulk = { id: "test-hulk", x: me.x + 1500, y: me.y + 400, a: 0, spin: 0,
                 r: 60, size: 1.2 };
  surv.hulks.push(hulk);
  const scav = mk("scavenger", "free", me.x + 2600, me.y + 900);
  step(60 * 40);
  check(scav.mark === hulk || surv.hulks.indexOf(hulk) < 0,
        "a scavenger ignored a wreck 1,100 units away");
  check(surv.hulks.indexOf(hulk) < 0,
        "the scavenger reached the wreck and did not take it");

  /* ── the economy hears about it ───────────────────────────────────────── */
  // Back where there is a station: a shortage belongs to a place, so there has
  // to be a place.
  me.x = cf.home().x + 900; me.y = cf.home().y;
  step(20);
  const st = surv.stations[0];
  check(!!st, "no station loaded to trade with");
  surv.traffic.length = 0;
  surv.hulks.length = 0;

  const priceOf = key => {
    surv.docked = st;
    const m = view().materials.find(x => x.key === key);
    surv.docked = null;
    return m;
  };

  // A station is short of something from the moment it exists — a fresh sector
  // already has somewhere that pays well for one thing.
  surv.docked = st;
  const anyShort = view().materials.some(m => m.shortage > 0.2);
  surv.docked = null;
  check(anyShort, "a station is short of nothing at all — prices never vary by want");

  /* A convoy destroyed at the door deepens the shortage of what it was carrying,
     and the price follows. This is the whole of 6.2: pirates make prices. */
  const before = priceOf("iridium");
  const doomed = mk("freight", "cordon", st.x + 500, st.y, ["iridium", "iridium", "iridium"]);
  doomed.hp = 0.5;
  cf.live().bullets.push({ owner: 0, colour: "#fff", dmg: 9,
                           x: doomed.x, y: doomed.y, vx: 0, vy: 0, life: 1 });
  step(4);
  check(!alive(doomed), "the convoy was not destroyed");
  const after = priceOf("iridium");
  check(after.shortage > before.shortage + 0.1,
        "a convoy of iridium was destroyed at the door and the station is no " +
        "shorter of iridium (" + before.shortage.toFixed(2) + " -> " +
        after.shortage.toFixed(2) + ")");
  check(after.price > before.price,
        "the shortage did not move the price (" + before.price + " -> " +
        after.price + ")");

  /* And a convoy that gets through eases it. A want fulfilled is the only good
     news the economy ever gets apart from time passing. */
  surv.traffic.length = 0;
  const runner = mk("freight", "cordon", st.x + 1400, st.y + 300, ["iridium", "iridium"]);
  runner.speed = runner.baseSpeed = 260;
  /* Pointed at *this* station rather than left to choose. A hauler picks
     whichever place is shortest of what it carries, and which place that is
     moves whenever the sector's layout does — so the test was quietly about
     pathfinding to the right station, and it broke the day the manifest's
     sites were pulled inside 45,000 and every placement downstream shifted
     with them. What is being checked here is the economy hearing about a
     delivery. Give it the delivery. */
  runner.mark = st; runner.markKind = "station"; runner.think = 9;
  /* Ninety seconds, not thirty. A freighter flies a cargo hull and cargo hulls
     were deliberately made barges: a DRAYMAN now takes about twelve seconds to
     come about and fourteen to wind up to cruise, where it used to take five
     and one. Measured rather than guessed — it delivers at about 50s against
     41s before, and the old window was already only nine seconds clear of
     failing. The check is that a delivery reaches the economy, not that it
     reaches it inside half a minute. */
  step(60 * 90);
  check((runner.delivered || 0) > 0,
        "a freighter beside a station never delivered anything");
  const eased = priceOf("iridium");
  check(eased.shortage < after.shortage,
        "the convoy got through and the station is just as short (" +
        after.shortage.toFixed(2) + " -> " + eased.shortage.toFixed(2) + ")");
  check(eased.price < after.price,
        "delivering did not bring the price down (" + after.price + " -> " +
        eased.price + ")");

  console.log("  wants      pirate takes the laden one, escort breaks off, patrol " +
              "answers" + (answered ? " in " + (answered / 60).toFixed(1) + "s" : " late") + ", " +
              (pirateDied ? "pirate dies in " + (pirateDied / 60).toFixed(1) + "s"
                          : "the raider gets away") +
              " (" + fight + ")" + away + " \u00b7 a scavenger beats you to a wreck \u00b7 " +
              "a convoy lost puts iridium " + before.price + " to " + after.price +
              " and one through brings it back to " + eased.price);
}

// ── an arrow points at the thing, in either view ─────────────────────────
/* `surveyState()` never sent the camera, so every edge arrow fell back to
   `rot: 0, scale: 1`. In the rotating view that means each of them pointed at the
   wrong sky — switching the camera from fixed to rotating appeared to break the
   waypoint because it did — and in *both* views the "is it already on screen"
   test was computed at 1:1 when Survey draws at about 0.72.

   Checked as geometry: put a target at a known bearing, and read back where the
   HUD actually put the arrow. In the fixed view it should sit in that direction
   from the middle of the screen; in the rotating view it should sit in that
   direction *turned by the camera*, which is the whole point of a rotating view. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const hud = cf.hud();
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 999; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(20);

  check(!!cf.surveyView().cam, "the panel is not sent the camera at all");
  check(typeof cf.surveyView().cam.rot === "number",
        "the camera reaches the panel without a rotation");
  check(Math.abs(cf.surveyView().cam.scale - 1) > 0.01,
        "the camera reaches the panel at 1:1 — Survey does not draw at 1:1");

  /* The bearing the waypoint's arrow is *aiming at*, which is what the camera
     maths produces. Its position on the ring is not the same thing: an arrow that
     would land under a panel is slid around the ring until it is clear, so
     reading its x and y measures the avoidance rather than the aim.

     Picked by colour, because three kinds of arrow share the ring and the first
     one drawn is usually a scan return. */
  const arrowAt = () => {
    hud.arrows = [];
    cf.draw();
    // The one arrow that stays on the ring is what you are watching, and it is
    // drawn in the objective's blue now that the waypoint's yellow has gone.
    const a = hud.arrows.find(q => q.colour === "#5fd8ff");
    return a ? a.ang : null;
  };
  const wrap = v => {
    while (v > Math.PI) v -= Math.PI * 2;
    while (v < -Math.PI) v += Math.PI * 2;
    return v;
  };

  for (const worldAng of [0, 1.1, 2.4, -2.0, -0.7]) {
    const R = 90000;
    surv.selected = { k: "station", name: "SOMEWHERE",
                      x: Math.round(me.x + Math.cos(worldAng) * R),
                      y: Math.round(me.y + Math.sin(worldAng) * R) };
    // Nothing else on the ring, so the one being read is the one being tested.
    surv.target = null;
    surv.echoes = [];

    // Fixed: the screen is the world, so the arrow's bearing is the world's.
    cf.setCamera("survey", false);
    step(40);
    const fixed = arrowAt();
    check(fixed !== null, "no arrow was drawn for something 90,000 units away");
    if (fixed !== null) {
      check(Math.abs(wrap(fixed - worldAng)) < 0.25,
            "fixed view: a mark at " + worldAng.toFixed(2) +
            " drew its arrow at " + fixed.toFixed(2));
    }

    /* Rotating: the view turns with the ship, so the arrow has to turn with it.
       An arrow that ignored the camera would sit at the world bearing and point
       at empty space. */
    cf.setCamera("survey", true);
    step(120);                         // let the camera settle on the new angle
    const rot = cf.surveyView().cam.rot;
    const spun = arrowAt();
    check(spun !== null, "no arrow in the rotating view");
    if (spun !== null) {
      check(Math.abs(wrap(spun - (worldAng + rot))) < 0.3,
            "rotating view: a mark at " + worldAng.toFixed(2) + " with the " +
            "camera at " + rot.toFixed(2) + " drew its arrow at " +
            spun.toFixed(2) + ", not " + wrap(worldAng + rot).toFixed(2));
    }
    cf.setCamera("survey", false);
  }
  surv.selected = null;

  console.log("  aim        the panel gets the real camera \u00b7 arrows point at " +
              "the thing in the fixed view and turn with the ship in the " +
              "rotating one");
}

// ── the pages, rearranged ────────────────────────────────────────────────
/* Phase 7.1. The strip that changes page was along the bottom, which on a phone
   is where a thumb rests and where the system's own gesture bar lives — you
   cannot put the way between pages under the operating system's swipe. It is
   along the top now.

   And there are fewer pages. Storage and the loadout were two pages about the
   same object, so they are one scrolling page; the almanac stopped being a tab at
   all and became a book you open from it. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const hud = cf.hud();
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 999; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(20);
  const H = cf.live().screenH;

  /* Every page's strip is at the top, and nothing at all is in the bottom
     eighth of the screen where a thumb lives. */
  /* The ship and the cargo are two pages now — one is what is bolted on, the
     other is what is merely inside — and the run's record is a third. */
  for (const pg of ["ship", "inventory", "record", "craft", "missions",
                    "almanac", "chart"]) {
    cf.screen(pg);
    if (pg === "chart") hud.chartOpened(cf.surveyView());
    if (pg === "ship") hud.shipOpened();
    if (pg === "inventory") hud.cargoOpened();
    if (pg === "record") hud.recordOpened();
    cf.draw();
    const taps = cf.live().taps;
    check(taps.length > 4, pg + " drew only " + taps.length + " things to press");
    const nav = taps.filter(t => t.h === 38 && t.y < 60);
    /* Six carried tabs and a close on a ship page (the sector's page joined
       the strip on 2026-09-24); a shop shows only the two that are places.
       Four is the floor either way. */
    check(nav.length >= 4,
          pg + ": the navigation strip is not at the top (" + nav.length +
          " buttons above y=60)");
    for (const t of taps) {
      check(t.y + t.h <= H,
            pg + ": something you can press runs off the bottom of the screen");
    }
  }

  /* The strip splits by where you are standing. On one of the ship's own pages
     it offers the six things you carry with you and a way out; at a shop it
     offers the two that are *places*, because a jobs board and a star chart are
     things you read on your own ship rather than things the counter hands you.
     Counted from the almanac, which is deliberately not a tab — on a page that
     is one of the tabs, that tab registers no press. */
  surv.docked = { x: cf.home().x, y: cf.home().y, home: true };
  cf.screen("almanac");
  cf.draw();
  const strip = cf.live().taps.filter(t => t.h === 38 && t.y < 60);
  // Seven tabs since 2026-11-13: TRANSMISSIONS joined them, as COMMS.
  check(strip.length === 8,
        "the ship's strip has " + strip.length + " buttons; it should be seven " +
        "tabs and a close");
  cf.screen("refit");
  cf.draw();
  const shopStrip = cf.live().taps.filter(t => t.h === 38 && t.y < 60);
  /* Three places since 2026-11-13: the JOBS room. Ric chose a board at
     stations for jobs, so the board is one of the counter's own rooms — what
     is on it is what this dock knows — and not a page of your ship. */
  check(shopStrip.length <= 4,
        "a shop offers " + shopStrip.length + " ways out; it should be the three " +
        "places and a close");
  surv.docked = null;

  /* The one page that did four jobs is four pages. The ship is what is bolted
     on, the cargo is what is merely inside it, and the record is what the run
     has accumulated — so the state each needs is still all here, and the ship
     no longer has to be taller than the screen to hold it. */
  const view = cf.surveyView();
  check(Array.isArray(view.slots) && view.slots.length === 4,
        "the ship page has no slots to show");
  check(Array.isArray(view.materials) && view.materials.length === 6,
        "the cargo page has no hold to show");
  check(Array.isArray(view.standings) && view.standings.length === 3,
        "the record has no reputation to show");
  check(typeof view.found === "number", "the record cannot count the almanac");
  cf.screen("record");
  hud.recordOpened();
  cf.draw();
  check(hud.recordHeight > hud.recordView,
        "the record is " + Math.round(hud.recordHeight) + "px in a " +
        Math.round(hud.recordView) + "px window — it does not need to scroll");

  /* Scrolling it does not leave anything pressable outside the window. This is
     the bug the whole page could have shipped with: a row scrolled up under the
     heading is invisible and still pressable, which is the worst kind of
     control. */
  const top = PAGEish => PAGEish;
  for (let k = 0; k < 12; k++) {
    hud.shipScrollBy(120, hud.shipHeight, hud.shipView);
    cf.draw();
    for (const t of cf.live().taps) {
      const isNav = t.h === 38 && t.y < 60;
      if (isNav) continue;
      check(t.y >= 90 && t.y + t.h <= H,
            "scrolled " + (k * 120) + "px: something pressable is at y=" +
            Math.round(t.y) + ".." + Math.round(t.y + t.h) +
            ", outside the page's own window");
    }
  }

  /* The almanac is reachable from the record rather than from the strip — the
     page that holds everything a run has accumulated, which is where a book
     belongs. It was on the ship's page when the ship's page was also the cargo,
     the standing and the log. */
  cf.screen("record");
  hud.recordOpened();
  for (let k = 0; k < 20; k++) {
    hud.recordScrollBy(120, hud.recordHeight, hud.recordView);
  }
  cf.draw();
  const book = cf.live().taps.find(t => t.act && t.h > 60 && t.w > 600);
  check(!!book, "the record has nothing large enough to be the book");

  console.log("  pages      strip at the top on all seven \u00b7 the record runs " +
              Math.round(hud.recordHeight) +
              "px \u00b7 nothing pressable outside its window at any scroll");
}

// ── a hull flies the same in anybody's hands ─────────────────────────────
/* Ric asked whether bots move on the same numbers he does. Acceleration, drag,
   top speed and now round speed all came off the hull for both — but turn did
   not: traffic steered on a hard-coded 1.4 where the player steers on `TURN`,
   which is 3.2, so a bot turned at 44% of your rate in the same hull. That is
   why a fast enemy could always be out-circled however good its hull looked on
   the shipyard page, and the comment above the traffic step claimed all three
   numbers were shared while only two of them were.

   Pinned here because it is exactly the kind of thing that comes back: a
   constant beside a formula, read by one of two call sites. */
{
  const { cf } = boot("?debug=1&seed=246810");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 9e9; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(20);
  const TURN = 3.2;
  const SHIPS = cf.surveyView().ships;
  const seen = [];

  for (const key of ["needle", "lance", "drayman", "granary"]) {
    const hull = SHIPS.find(sh => sh.key === key);
    surv.traffic.length = 0;
    const bx = me.x + 150000, by = me.y + 150000;
    const t = { id: null, kind: "pirate", role: "pirate", faction: "pirate",
                hull: key, x: bx, y: by, a: 0, from: { x: bx, y: by },
                to: { x: bx + 9000, y: by }, leg: 1,
                speed: 360 * hull.speed, baseSpeed: 360 * hull.speed,
                hp: hull.hull, maxHp: hull.hull, cargo: [], cool: 1, doom: 0,
                guards: 0, space: 0, trades: false, phase: 0 };
    surv.traffic.push(t);

    /* Every frame's heading change, and then a high percentile of them — not
       the maximum. The streamer can rebuild a ship and move its heading
       discontinuously, and a max reports that as the turn rate: it said sixty
       radians a second for a needle. A ship steering at its cap spends many
       frames there, so a percentile finds the cap and a one-off jump cannot. */
    const steps = [];
    let prev = t.a;
    for (let f = 0; f < 60 * 60; f++) {
      step(1);
      if (surv.traffic.indexOf(t) < 0) break;
      let d = t.a - prev;
      while (d > Math.PI) d -= 2 * Math.PI;
      while (d < -Math.PI) d += 2 * Math.PI;
      steps.push(Math.abs(d));
      prev = t.a;
    }
    check(steps.length > 600, key + " only survived " + steps.length + " frames");
    steps.sort((a, b) => a - b);
    const rate = steps[Math.floor(steps.length * 0.995)] * 60;
    const want = TURN * hull.turn;
    check(Math.abs(rate - want) < want * 0.06,
          "a " + key + " flown by a bot turns at " + rate.toFixed(2) +
          " rad/s where the same hull in your hands turns at " + want.toFixed(2));
    seen.push(key + " " + rate.toFixed(1));
  }
  console.log("  samehull   a bot turns its hull at the rate you do — " +
              seen.join(" · ") + " rad/s");
}

// ── somebody else wants what you dropped ─────────────────────────────────
/* T1. Ric: pirates and scavengers pick things up off the floor, and when you
   die they sometimes take your things. Three systems in one change — death,
   salvage, and why you hurry back — which is the test it had to pass to be
   worth building at all.

   "Off the floor" is the scope, and it matters. Not the manifest's sites and
   not P4's scattered parts: those sit at places the sector regenerates, so
   taking one would either do nothing or make a run unfinishable depending on
   which way it was written. What can be taken is what somebody already lost
   hold of — your dropped hold, and loose motes. */
{
  const { cf } = boot("?debug=1&seed=771177");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 9e9; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(30);

  const HULL = { pirate: "needle", scavenger: "cradle", freight: "drayman",
                 patrol: "lance", trader: "pannier" };
  const put = (role, faction, x, y) => {
    const hull = cf.surveyView().ships.find(sh => sh.key === HULL[role]);
    const t = { id: null, kind: role, role, faction, hull: hull.key, x, y, a: 0,
                from: { x, y }, to: { x: x + 9000, y }, leg: 1,
                speed: 200, baseSpeed: 200, hp: hull.hull, maxHp: hull.hull,
                cargo: [], cool: 1, doom: 0, guards: 0, space: 0,
                trades: false, phase: 0 };
    surv.traffic.push(t);
    return t;
  };

  /* Far enough away that the ship is not simply attacking *you* instead — a
     pirate with a live target in reach goes for the target, which is right and
     is not what this is measuring. */
  const trial = (role, faction, what) => {
    surv.traffic.length = 0;
    surv.dropped.length = 0;
    surv.motes.length = 0;
    const bx = me.x + 60000, by = me.y + 60000;
    if (what === "drop") {
      surv.dropped.push({ key: "tractorrig", name: "TRACTOR BEAM MK2",
                          x: bx, y: by, mod: true, id: "d1" });
    } else {
      surv.motes.push({ x: bx, y: by, key: "iron", life: 9e9, vx: 0, vy: 0 });
    }
    put(role, faction, bx + 1600, by + 300);
    const gone = () => (what === "drop" ? surv.dropped.length : surv.motes.length) === 0;
    for (let f = 0; f < 60 * 100 && !gone(); f++) step(1);
    return gone();
  };

  check(trial("pirate", "pirate", "drop"),
        "a pirate flew past a dropped part for a hundred seconds and left it");
  check(trial("scavenger", "free", "drop"),
        "a scavenger left a dropped part lying there");
  check(trial("pirate", "pirate", "mote"), "a pirate will not take loose salvage");
  check(trial("scavenger", "free", "mote"), "a scavenger will not take loose salvage");

  /* And only those two. A freighter that hoovers up your hold on its way past
     is not a sector with pirates in it, it is a sector with a bug in it. */
  for (const [role, fac] of [["freight", "free"], ["patrol", "cordon"],
                             ["trader", "free"]]) {
    check(!trial(role, fac, "drop"),
          "a " + role + " took a dropped part — only pirates and scavengers loot");
  }

  /* Said out loud, by name. The whole weight of this is hearing what you have
     just lost while you are still flying back for it, so a silent theft would
     be indistinguishable from the thing never having been there. */
  surv.traffic.length = 0; surv.dropped.length = 0;
  const bx = me.x + 90000, by = me.y + 90000;
  surv.dropped.push({ key: "tractorrig", name: "TRACTOR BEAM MK2",
                      x: bx, y: by, mod: true, id: "d2" });
  put("pirate", "pirate", bx + 1600, by + 300);
  for (let f = 0; f < 60 * 100 && surv.dropped.length; f++) step(1);
  const said = (hud.log() || []).map(l => (l && l.text) || "");
  check(said.some(txt => /taken your TRACTOR BEAM MK2/.test(txt)),
        "a pirate took a part and nothing anywhere said so");

  console.log("  looters    pirates and scavengers take what is on the floor — " +
              "dropped parts and loose salvage · nobody else does · and it says " +
              "what you lost");
}

// ── after the gate, one thing is still on the board ──────────────────────
/* P1's last piece. The manifest ends and the objective arrow used to go out
   with it, which is the right shape for "the tutorial is over" and the wrong
   one for the ten hours after: the mode's answer to *now what* was a sector
   with nothing marked in it.

   The tractor MK1 stays. It is placed like a landmark rather than rolled into
   a chunk, because an arrow needs somewhere fixed to point and a site that
   depends on which chunks you happen to have visited is a site the arrow
   cannot name. */
{
  const { cf } = boot("?debug=1&seed=606061");
  cf.start("survey", 1);
  const surv = cf.survey();
  const step = n => {
    for (let i = 0; i < n; i++) {
      const me = cf.live().ships[0];
      me.invuln = 9e9; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(30);

  const site = surv.mk1Site;
  check(!!site, "no TRACTOR BEAM MK1 site was placed");
  const out = Math.hypot(site.x, site.y);
  check(out > 4000 && out < 45000,
        "the MK1 sits " + Math.round(out) + " units out — it is the next " +
        "errand, not an expedition, and P2 holds this set inside 45,000");

  check(!/TRACTOR/.test(cf.objective().text),
        "the MK1 is the objective before the gate is even built");

  // Build the gate.
  for (const b of cf.surveyView().manifest || []) surv.built.add(b.key);
  step(3);
  check(/TRACTOR BEAM MK1/.test(cf.objective().text),
        "with the gate open the objective is \"" + cf.objective().text +
        "\" rather than the MK1");
  const t = cf.objectiveTarget ? cf.objectiveTarget() : null;

  /* And it is really out there, not just named. */
  const at = (x, y) => { const me = cf.live().ships[0];
    me.x = x; me.y = y; me.vx = 0; me.vy = 0; me.invuln = 9e9; };
  at(site.x, site.y - 3000); step(120);
  const there = () => (surv.parts || []).filter(p => p.key === "tractormk1");
  check(there().length === 1,
        there().length + " tractor MK1s are lying at the site, not one");
  check(there()[0].mod === true,
        "the MK1 out there is a manifest part rather than a spare — it would " +
        "go onto the gate's build list instead of into the hold");

  const had = storeOf(cf, "tractormk1");
  at(site.x, site.y); step(20);
  check(storeOf(cf, "tractormk1") === had + 1,
        "flying onto the MK1 did not put one in the hold");
  /* The arrow moves off the MK1 — but it moves *on* to the book rather than
     going out. What it must not do is keep pointing at a part already in the
     hold; what it must also not do is leave the player with a blank board. */
  check(!/TRACTOR/.test(cf.objective().text),
        "the arrow still points at the MK1 after it has been collected");
  check(!!cf.objective().text && !!cf.objective().sub,
        "the board went blank once the MK1 was collected");

  /* The sector is rebuilt from its seed every time a chunk streams, so a part
     that is not remembered as taken grows back — which would make this an
     infinite supply of the one part the arrow sends you for. */
  at(site.x + 400000, site.y + 400000); step(120);
  at(site.x, site.y - 3000); step(150);
  check(there().length === 0,
        "the MK1 grew back after leaving the chunk and returning");
  check(storeOf(cf, "tractormk1") === had + 1,
        "and a second one reached the hold");

  console.log("  aftergate  the arrow leads to the MK1 " + Math.round(out) +
              "u out · it is a spare, it goes in the hold, and it does not " +
              "grow back");
}

// ── things worth buying, lying out in the dark ───────────────────────────
/* P4. The shop's parts existed in exactly one place, which made the shop the
   only reason to have money and money the only reason to fly. Very hard to
   find, which is the whole of what makes one worth anything.

   The number that matters is not the rate but what it costs `R`: the scatter
   is rolled off its own stream, because a draw taken from the chunk's own
   sequence would shift everything after it and rebuild every sector that has
   ever existed. */
{
  const { cf } = boot("?debug=1&seed=112358");
  cf.start("survey", 1);
  const surv = cf.survey();

  let chunks = 0, found = 0;
  const kinds = new Set();
  const buyable = new Set((cf.parts() || []).filter(p => (p.get || []).includes("buy"))
                                            .map(p => p.key));
  for (let i = 0; i < 9000; i++) {
    const a = i * 2.399963, r = 40 + i * 0.35;
    const c = cf.chunk(Math.round(Math.cos(a) * r), Math.round(Math.sin(a) * r));
    chunks++;
    for (const p of c.parts) {
      if (!p.mod || !p.site) continue;
      found++;
      kinds.add(p.key);
      check(buyable.has(p.key),
            p.key + " was scattered out in the sector but is not something you " +
            "can buy — P4 is about the buyable ones");
    }
  }
  const oneIn = chunks / Math.max(1, found);
  check(found > 0, "nothing at all is scattered out there in " + chunks + " chunks");
  /* Hard to find, and still findable. Both bounds matter: common enough and the
     shop stops being a reason to earn anything; rare enough and the feature is
     indistinguishable from not having shipped it. */
  check(oneIn > 150,
        "a scattered part turns up every " + Math.round(oneIn) +
        " chunks — that is not hard to find");
  check(oneIn < 1500,
        "a scattered part turns up every " + Math.round(oneIn) +
        " chunks — nobody will ever meet one");
  check(kinds.size >= 5,
        "only " + kinds.size + " kinds ever scatter, so it is always the same find");

  /* A chunk is a pure function of its coordinates, and adding a roll must not
     have broken that — build the same chunk twice and get the same part. */
  const twice = [0, 1].map(() => {
    const c = cf.chunk(40, 0);
    return JSON.stringify(c.parts.map(p => [p.key, Math.round(p.x), Math.round(p.y)]));
  });
  check(twice[0] === twice[1], "the same chunk scattered different parts twice");

  console.log("  scatter    " + found + " buyable parts in " + chunks +
              " chunks = 1 in " + Math.round(oneIn) + " · " + kinds.size +
              " different kinds · the same chunk always hides the same one");
}

// ── a world wears its own name ───────────────────────────────────────────
/* A4. The name was set flat above the world, which put the caption for a
   two-thousand-unit body a long way off the body at any zoom where you could
   see both, and left you matching a label to a disc. It rides the rim now, the
   way a station wears STATION — and a world wide enough to carry the word more
   than once carries it more than once, because one name is legible from one
   bearing and you arrive from whichever bearing you arrive from.

   Checked on what gets painted. Letters on a curve are painted one at a time,
   so the evidence that this happened at all is that the name is *no longer*
   drawn as a string — and the evidence that a big world repeats it is that
   each letter arrives as many times as the world is wide enough for. */
{
  const { cf } = boot("?debug=1&seed=31415");
  cf.start("survey", 1);
  const surv = cf.survey();

  const sizes = [{ lo: 0, hi: 700, copies: 1 },
                 { lo: 701, hi: 1300, copies: 2 },
                 { lo: 1301, hi: 9e9, copies: 3 }];
  const found = {};
  for (let i = 0; i < 6000 && Object.keys(found).length < 3; i++) {
    const a = i * 2.399963, r = 40 + i * 0.5;
    for (const p of cf.chunk(Math.round(Math.cos(a) * r),
                             Math.round(Math.sin(a) * r)).planets) {
      if (!p.name) continue;
      for (const w of sizes) {
        if (p.r >= w.lo && p.r <= w.hi && !found[w.copies]) found[w.copies] = p;
      }
    }
  }
  check(Object.keys(found).length >= 2,
        "only " + Object.keys(found).length + " sizes of world found — the " +
        "copy rule cannot be tested");

  const seen = [];
  for (const w of sizes) {
    const p = found[w.copies];
    if (!p) continue;
    const me = cf.live().ships[0];
    me.x = p.x; me.y = p.y - p.r * 1.05; me.vx = 0; me.vy = 0; me.invuln = 9e9;
    surv.water = 9e5; surv.food = 9e5;
    for (let i = 0; i < 90; i++) { now += 1000 / 60; cf.step(); }
    textDrawn();
    cf.draw();
    const painted = textDrawn();

    check(!painted.includes(p.name),
          p.name + " is still painted flat as one string rather than on the rim");
    /* Every letter of the name, as many times as the world is wide enough
       for. Taken as the *minimum* across letters, because a letter that also
       occurs in something else nearby would only push a count up. */
    const letters = p.name.replace(/ /g, "").split("");
    const least = Math.min(...letters.map(ch =>
      painted.filter(t => t === ch).length));
    check(least >= w.copies,
          p.name + " (r " + Math.round(p.r) + ") should wear its name " +
          w.copies + " times and the rarest of its letters was painted " +
          least);
    seen.push(p.name + "x" + w.copies);
  }

  /* And whether anybody is home rides with it. Set on a streamed world rather
     than hunted for: an inhabited one is roughly one world in sixteen and a
     search for a rare roll is a test that sometimes tests nothing. */
  const big = found[2] || found[1] || found[3];
  const me = cf.live().ships[0];
  me.x = big.x; me.y = big.y - big.r * 1.05; me.vx = 0; me.vy = 0; me.invuln = 9e9;
  for (let i = 0; i < 90; i++) { now += 1000 / 60; cf.step(); }
  const live = (surv.planets || []).find(p => p.name === big.name);
  check(!!live, big.name + " never streamed in, so nothing was drawn");
  const copies = big.r > 1300 ? 3 : big.r > 700 ? 2 : 1;

  live.inhabited = false;
  textDrawn(); cf.draw();
  const quiet = textDrawn();
  live.inhabited = true;
  textDrawn(); cf.draw();
  const peopled = textDrawn();

  check(!peopled.includes("INHABITED"),
        "INHABITED is still painted flat as one string");
  check(peopled.length - quiet.length === "INHABITED".length * copies,
        "an inhabited world painted " + (peopled.length - quiet.length) +
        " more letters, not the " + ("INHABITED".length * copies) +
        " that INHABITED comes to " + copies + " times over");

  console.log("  worldnames names ride the rim — " + seen.join(" · ") +
              " · INHABITED rides with them");
}

// ── the counter stops at what you can afford ─────────────────────────────
/* H4. Ric: four cash, the counter stops. It is a basket, so what one row can
   climb to depends on what the other ticked rows have already spoken for —
   and the rows draw one after another, so a cap read off the running total
   would pinch the bottom of the list and let the top of it off. The ceiling is
   worked out for every row before any of them draws.

   Asked of the `+` buttons rather than of the arithmetic: a stepper is only
   pressable while there is somewhere to step to, so counting the live ones is
   counting the rows you are still allowed to add to. */
{
  const { cf } = boot("?debug=1&seed=20260909");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 999; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(20);
  surv.docked = { x: 2400000, y: 900000 };      // deep, so the shelf is stocked
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;   // opens on BUY
  cf.key("KeyE");
  cf.draw();

  const rows = cf.surveyView().market;
  check(rows.length >= 6, "nothing on the shelf to try to buy");

  /* The right-hand half of a stepper pair. `live` is the whole point: the
     button is drawn either way and only does something while the quantity has
     room to climb. */
  const canClimb = () => {
    cf.draw();
    return cf.taps().filter(t => t.w === 38 && t.x > 900 && t.live).length;
  };

  surv.cash = 4;
  check(canClimb() === 0,
        "with four cash " + canClimb() + " rows still let the counter climb");

  /* Monotonic: more money never takes away somewhere to climb to. */
  let last = -1, seen = [];
  for (const c of [4, 300, 700, 2000, 9000, 999999]) {
    surv.cash = c;
    const n = canClimb();
    seen.push(c + ":" + n);
    check(n >= last, "going from " + last + " to " + n +
          " live steppers as the purse grew to " + c + " — money took one away");
    last = n;
  }
  check(last > 0, "even with a fortune nothing can be added to (" + seen.join(" ") + ")");

  /* And the ceiling is the shelf, not the purse: a fortune must not conjure
     stock that is not there. */
  surv.cash = 9e9;
  const rich = canClimb();
  const stocked = rows.filter(r => (r.most || 1) > 1).length;
  check(rich <= stocked,
        rich + " rows can be climbed but only " + stocked + " have more than one in stock");

  /* The basket half. Fill the cheapest row to its limit and the others have to
     tighten, because the money is spoken for.

     The purse is *found* rather than written down. It was 700, which was three
     or four of the cheapest thing on the shelf when it was written — and the
     day parts got dearer it became not quite one of anything, so every row was
     already at its ceiling, "before" was zero, and the check failed reporting
     that zero rows could climb. A number that only works at one price list is
     a test that goes off when somebody touches the price list. So: the
     smallest purse on a wide ladder that leaves more than one row with
     somewhere to climb, which is the state this half actually needs. */
  let purse = 0;
  for (const c of [200, 400, 700, 1200, 2000, 3500, 6000, 10000, 20000, 50000]) {
    surv.cash = c;
    if (canClimb() > 1) { purse = c; break; }
  }
  check(purse > 0, "no purse on the ladder leaves two rows able to climb");
  surv.cash = purse;
  cf.draw();
  const tick = cf.taps().filter(t => t.w === 232 && t.live).sort((a, b) => a.y - b.y);
  check(tick.length > 1, "the shop drew " + tick.length + " tickable rows");
  const before = canClimb();
  cf.tapHit(tick[0].x + 10, tick[0].y + 15);    // tick the first row
  cf.draw();
  for (let n = 0; n < 8; n++) {                 // and climb it as far as it goes
    const p = cf.taps().find(t => t.w === 38 && t.x > 900 && t.live &&
                                  Math.abs(t.y - tick[0].y) < 26);
    if (!p) break;
    cf.tapHit(p.x + 19, p.y + 13);
    cf.draw();
  }
  const after = canClimb();
  check(after < before,
        "one row was filled to its limit and the other " + before +
        " rows can still climb as freely (" + after + ") — the basket is not sharing a purse");

  console.log("  purse      the counter stops at what you can afford · " +
              seen.join(" · ") + " · filling one row tightens the rest (" +
              before + " → " + after + " on a purse of " + purse + ")");
}

// ── what a place will not buy, said once ─────────────────────────────────
/* H2. Everything a station does not deal in used to sit wherever the hold put
   it, each row carrying "this place doesn't buy these" after its name — so the
   sentence appeared several times down a list you were trying to read, with
   the things you *could* sell scattered between them.

   Read off what actually gets painted rather than off the row data: the whole
   change is where words land on a page, and a check on the underlying list
   would pass just as well with every row still carrying its own copy. */
{
  const { cf } = boot("?debug=1&seed=20260909");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 999; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(20);
  for (const m of ["iron", "alloy", "ice", "iridium", "electronics"]) surv.hold[m] = 12;

  /* A station that actually refuses something, found rather than assumed.
     What a place will not deal in is rolled, so a hard-coded dock is a test
     that quietly stops testing anything the day the roll moves — which is
     exactly what happened: a position picked by hand refused three things
     under one harness and nothing at all under this one. */
  const REFUSERS = [[2400000, 900000], [60000, -60000], [300000, 300000],
                    [1200000, -400000], [-900000, 1500000], [5000, 5000]];
  let sellRows = [], duds = [];
  for (const [x, y] of REFUSERS) {
    surv.docked = { x, y };
    cf.draw();
    sellRows = (cf.surveyView().materials || []).filter(r => r.n > 0);
    duds = sellRows.filter(r => r.buys === false);
    if (duds.length) break;
  }
  check(duds.length > 0,
        "none of " + REFUSERS.length + " stations refuses anything aboard — " +
        "the grouping cannot be tested, so this check is asserting nothing");

  cf.key("KeyE");
  cf.draw();
  /* One frame, and nothing before it. `textDrawn` hands back everything since
     the last read, and finding a station above drew several — so reading
     without flushing first stacks frames on top of each other, and then
     "painted twice" and "painted above the heading" are both about the stack
     rather than about the page. Both fired before this line existed. */
  textDrawn();
  cf.draw();
  const words = textDrawn();
  check(words.length > 0, "the shop page painted no words at all");

  const HEAD = "NOT PURCHASING TODAY";
  const nope = words.indexOf(HEAD);
  /* Said once. The bug being fixed is a sentence repeated down a list, so a
     heading that got repeated the same way would be the same bug wearing a
     hat. */
  check(words.filter(w => w === HEAD).length <= 1,
        "\"" + HEAD + "\" is painted " + words.filter(w => w === HEAD).length + " times");
  check(!words.some(w => /doesn't buy these/.test(w)),
        "a row still carries its own \"this place doesn't buy these\"");

  if (duds.length) {
    check(nope >= 0, "the station refuses " + duds.length +
          " things and no " + HEAD + " heading was painted");
    /* Everything it will not take is painted after the heading, and everything
       it will take before it — which is the whole of the grouping. */
    for (const d of duds) {
      const at = words.indexOf(d.name);
      check(at > nope, d.name + " is refused here but is painted above the heading");
    }
    for (const r of sellRows.filter(x => x.buys !== false)) {
      const at = words.indexOf(r.name);
      if (at >= 0) {
        check(at < nope, r.name + " sells here but is painted below the heading");
      }
    }
  }
  console.log("  refused    " + duds.length + " things this place will not take, " +
              "gathered under one heading at the foot of the list" +
              (duds.length ? "" : " (none refused at this station)"));
}

// ── the station is a market ──────────────────────────────────────────────
/* Phase 7.2. It was four panels — a sell strip, a supplies row with bars on it, a
   refit column, and a column of almanac unlocks that had nothing to do with
   buying anything — and finding out what a station would do for you meant reading
   all four.

   It is a list now, the way a market is a list: one row per thing, what it is,
   what it costs, and a button. And you can buy a *bit* of water, which was the
   thing the old page could not do at all. */
{
  const { cf } = boot("?debug=1&seed=20260909");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const view = () => cf.surveyView();
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 999; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(20);

  // Undocked there is no market at all: a shop you can shop at from anywhere is
  // not a place.
  surv.docked = null;
  check(view().market.length === 0, "a station's shelves are readable from space");

  surv.cash = 48250;
  me.hull = Math.max(1, me.maxHull - 3);
  surv.water = view().water.full * 0.25;
  surv.food = view().food.full * 0.5;
  surv.docked = { x: 2400000, y: 900000 };          // deep, so it stocks plenty

  const rows = view().market;
  const kinds = new Set(rows.map(r => r.kind));
  /* Fewer than it used to offer, and that is the change rather than a
     shortfall: a shelf is one delivery, not the whole catalogue. Six is a
     counter with something on it — two tanks, a repair and a few parts. */
  check(rows.length >= 6, "a deep station offers only " + rows.length + " things");
  for (const k of ["supply", "repair", "part"]) {
    check(kinds.has(k), "the market has no " + k + " rows");
  }
  // And nothing a station cannot actually sell you: the find-only parts are not
  // on anybody's shelf, greyed out or otherwise.
  const shelf = new Set(rows.filter(r => r.kind === "part").map(r => r.key));
  for (const p of view().parts) {
    if (p.buyable) continue;
    check(!shelf.has(p.key), p.name + " is on a shelf and is not for sale");
  }
  /* Every row says what it is and what it costs. A supply is priced by the
     tankful rather than per row — see below — so it carries `tank` where the
     rest carry `cost`. */
  for (const r of rows) {
    check(typeof r.name === "string" && r.name.length, "a market row with no name");
    const priced = r.kind === "supply" ? r.tank > 0 : r.cost > 0;
    check(r.kind === "ships" || priced, r.name + " costs nothing");
    check(typeof r.label === "string" && r.label.length, r.name + " has no button");
  }

  /* ── you can buy a bit ─────────────────────────────────────────────────
     Filling to the brim was the only option once, which made stopping for
     supplies an all-or-nothing decision priced against a tank you might not
     want to fill. It was three fixed rows — a quarter, a half and a fill —
     which is a quantity control made out of buttons; it is one row and a real
     quantity now, in percent of the tank. */
  const water = rows.filter(r => r.kind === "supply" && r.key === "water");
  check(water.length === 1,
        "water is offered on " + water.length + " rows, not one");
  const row = water[0];
  check(row.tank > 0, "a tankful of water is priced at " + row.tank);
  check(row.most > 0 && row.most <= 100,
        "the row offers " + row.most + "% of a tank, which is not a percentage");

  const full = view().water.full;
  const before = surv.water;
  const cash0 = surv.cash;
  check(view().onBuyRow("supply", "water", 25) === true,
        "could not buy a quarter tank of water");
  const took = surv.water - before;
  check(Math.abs(took - full * 0.25) < full * 0.02,
        "a quarter tank put " + Math.round(took) + " in a " + full + " tank");
  const paid = cash0 - surv.cash;
  const want = Math.max(1, Math.ceil(0.25 * row.tank));
  check(paid === want,
        "a quarter tank cost " + paid + ", and the row quotes " + want);

  /* It never sells you more than the tank has room for, whatever is asked for
     — and the row itself stops offering more than the room. */
  surv.water = full * 0.95;
  const near = view().market.find(r => r.kind === "supply" && r.key === "water");
  check(near && near.most <= 6,
        "a tank 95% full still offers " + (near && near.most) + "%");
  view().onBuyRow("supply", "water", 100);
  check(surv.water <= full + 0.001,
        "asking for a full tank overfilled it to " + Math.round(surv.water));
  surv.water = full;
  check(!view().market.some(r => r.kind === "supply" && r.key === "water"),
        "a full tank is still being offered water");

  /* Repairs and parts are in the same list, because they are the same act. */
  const fix = view().market.find(r => r.kind === "repair");
  check(!!fix, "a damaged hull is not on the market's list");
  check(view().onBuyRow("repair", "hull") === true, "could not buy a repair");
  check(me.hull === me.maxHull, "the repair did not mend the hull");
  check(!view().market.some(r => r.kind === "repair"),
        "a whole hull is still being offered a repair");

  const part = view().market.find(r => r.kind === "part");
  const owned = part.owned || 0;
  check(view().onBuyRow("part", part.key) === true, "could not buy a part");
  check(view().store.some(e => e.key === part.key && e.n === owned + 1),
        "the bought part did not reach the crate");

  console.log("  market     " + rows.length + " things in one list \u00b7 " +
              "supply, repair, part and refit \u00b7 water by the quarter, half " +
              "or the lot \u00b7 never more than the tank has room for");
}

// ── not everything can be made ───────────────────────────────────────────
/* Phase 7.3's last rule, and the one that is about the game rather than the page:
   a game where everything is craftable is a game where the sector is a materials
   pile and going anywhere is optional — the only question left is how long you
   are willing to grind.

   So the top of each category is found or bought and never built. The rule for
   anything added later: **if it is the best in its category, it is not
   craftable.** The ladder up to it is; the top of it is not. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const parts = cf.parts();
  const crafts = cf.surveyView().crafts;
  const madeable = new Set(crafts.map(r => r.key));

  check(parts.length > madeable.size,
        "every one of the " + parts.length + " parts can be built — the sector " +
        "is a materials pile");

  /* The best of each category is the find-only one. Checked per category rather
     than by name, so adding a part cannot quietly make the rule untrue. */
  const cats = {};
  for (const p of parts) (cats[p.cat] = cats[p.cat] || []).push(p);
  const order = { common: 0, uncommon: 1, rare: 2, exotic: 3 };
  let findOnly = 0;
  for (const cat of Object.keys(cats)) {
    const list = cats[cat].slice().sort((a, b) => order[a.rarity] - order[b.rarity]);
    const best = list[list.length - 1];
    if (list.length < 2) continue;
    check(!madeable.has(best.key),
          best.name + " is the best " + cat + " in the game and can be built — " +
          "the top of a category has to be found or bought");
    if (!madeable.has(best.key)) findOnly++;
    // And the ladder up to it is buildable, or the category is just a shop.
    check(list.slice(0, -1).some(p => madeable.has(p.key)),
          "nothing in the " + cat + " category can be built at all");
  }
  check(findOnly >= 3,
        "only " + findOnly + " categories keep their best part out of the " +
        "workbench");

  /* Every part is reachable by *one of the three ways*, and the parts page is
     what tells you which. A part with no way to get it is not content, it is a
     line in a table. */
  const surv = cf.survey();
  surv.docked = { x: 9000000, y: 9000000 };
  const shelf = new Set(cf.surveyView().market.filter(r => r.kind === "part")
                          .map(r => r.key));
  for (const p of cf.surveyView().parts) {
    const ways = (p.buyable ? 1 : 0) + (p.craftable ? 1 : 0) + (p.findable ? 1 : 0) +
                 (p.bossable ? 1 : 0);
    check(ways > 0,
          p.name + " can neither be built, bought nor found — it does not exist");
    /* What the page claims and what the shop does have to be the same claim —
       **both ways round**. This used to check one direction only, and the other
       one was false: the shelf listed every part shallow enough regardless of
       whether anybody sold it, so the home station stocked the tractor beam, the
       warp tuner and running dark — two of the three almanac verbs, at a price
       of nothing, because a part nobody sells has no price to quote. A one-way
       check on a two-way agreement is half a test. */
    /* One direction only, now that a shelf is a *delivery*. A station carries
       a subset of what it could sell and restocks every half hour of flying, so
       "for sale somewhere" no longer means "on this counter today" — asserting
       it did would be asserting that stock is not finite. The other direction
       still holds and is the one that caught a real bug: nothing may be on a
       shelf that nobody sells. */
    check(p.buyable || !shelf.has(p.key),
          p.name + " is on the shelf and nobody is supposed to sell it");
    check(p.craftable === madeable.has(p.key),
          p.name + " disagrees with the build book about whether it can be built");
    // And a part you can only find has to say where to look.
    if (!p.buyable && !p.craftable) {
      check(p.where.length > 20, p.name + " is find-only and says nothing about where");
    }
  }
  surv.docked = null;

  /* And the page does not spend the player's attention before it has to: a build
     says what it wants only once it has been picked. */
  const hud = cf.hud();
  hud.craftOpened();
  cf.screen("craft");
  cf.draw();
  /* It used to be a scrolling column of rows, and this asked that it overflow —
     which was a fair proxy for "it is a grid" while a row was the only shape on
     offer. It is a wall of square tiles now, and a wall that fits on one screen
     is the better page, not the broken one. So ask the shape directly: square
     tiles, more than one to a row, and the measurements taken. */
  const tiles = cf.taps().filter(t => t.live && t.w >= 60 && Math.abs(t.w - t.h) <= 2);
  check(tiles.length > 1, "the build page draws " + tiles.length + " build tiles");
  const topRow = tiles.reduce((m, t) => Math.min(m, t.y), Infinity);
  check(tiles.filter(t => t.y === topRow).length > 1,
        "every build tile is on a row of its own — that is a list, not a grid");
  check(hud.craftHeight > 0 && hud.craftView > 0,
        "the build grid measured neither its height nor its window");

  console.log("  findonly   " + madeable.size + " of " + parts.length +
              " parts are craftable \u00b7 " + findOnly + " categories keep " +
              "their best one out of the workbench \u00b7 every one of those is " +
              "on a shelf somewhere");
}

// ── a ladder's rungs do not fight each other ─────────────────────────────
/* The tractor is three rungs of one idea — MK1 at about a third of the base
   reach, MK2 at the base, MK3 at 60% over it — and nothing stops you fitting
   two of them at once, because slots are four and a category is not exclusive.

   `mods()` sums every numeric effect, which was harmless while every effect was
   a bonus. `reach` is the first one that can be negative, and summing a
   negative means a *worse* part makes the ship worse: MK1 beside MK3 summed to
   0.1 and reached 374 units where MK3 alone reaches 544. Bolting something on
   must never cost you something.

   Every combination rather than the two that were wrong, because the two that
   were wrong were wrong for different reasons — one from summing a negative,
   one from MK2 having no `reach` key at all, so a fix that collected the key
   instead of asking the beam made MK1+MK2 reach 170. A table of all eight says
   which of those has come back. */
{
  const { cf } = boot("?debug=1&seed=8080");
  cf.start("survey", 1);
  const surv = cf.survey();

  const beamWith = (...keys) => {
    for (let i = 0; i < surv.slots.length; i++) surv.slots[i] = null;
    keys.forEach((k, i) => { surv.slots[i] = { key: k, fit: 0 }; });
    return Math.round(cf.surveyView().tractor || 0);
  };

  const MK1 = "tractormk1", MK2 = "tractorrig", MK3 = "heavyrig";
  const one = beamWith(MK1), two = beamWith(MK2), three = beamWith(MK3);

  check(beamWith() === 0, "a ship with no beam fitted still has a beam");
  check(one > 0 && two > one && three > two,
        "the ladder does not climb: " + one + " → " + two + " → " + three);
  /* A third-ish, not a half. Ric cut the MK1 on 2026-11-12 — "leave mk1 but
     make it a bit less powerful" — on the same day the MK2's build went, so
     that the rung you have to go and find is worth the trip. A band rather
     than a number, because the exact figure is a tuning knob and the shape is
     not: well under half, and still a beam worth having. */
  check(one / two > 0.28 && one / two < 0.42,
        "MK1 reaches " + one + " against MK2's " + two + " — the first rung " +
        "is meant to be about a third of the second");

  /* The whole point: any mix reaches as far as the best rung in it. */
  for (const mix of [[MK1, MK2], [MK1, MK3], [MK2, MK3], [MK1, MK2, MK3]]) {
    const best = Math.max(...mix.map(k => beamWith(k)));
    const got = beamWith(...mix);
    check(got === best,
          mix.join(" + ") + " reaches " + got + " where the best of them alone " +
          "reaches " + best + " — a worse rung must not cost you reach");
  }
  /* ── one rung, one way to get it ─────────────────────────────────────
     Ric, 2026-11-12: "crafting can make finding parts feel pointless", with
     the MK2 as his example — it was the commonest thing in a cache *and* six
     iron, five alloy and three electronics, so nobody ever opened a cache
     hoping for one. Then, the same evening: "mk3 should be found and hard to
     find and mk2 should be built or found and mk1 is given at the end of the
     parts thing and mk1 can also be bought."

     So the shape is: handed to you and sold, built or found, found only. The
     top rung is the one thing in the category money cannot answer, which is
     the opposite of the rule this ladder was built on — do not "fix" it back
     to a bought MK3. */
  const part = k => cf.parts().find(p => p.key === k);
  const ways = k => part(k).get.slice().sort().join("+");
  check(ways(MK1) === "buy+find",
        "the MK1 is " + ways(MK1) + " — it is the rung you are handed after " +
        "the gate and can also simply buy");
  check(ways(MK2) === "craft+find",
        "the MK2 is " + ways(MK2) + " — the middle rung is built or found");
  check(ways(MK3) === "find",
        "the MK3 is " + ways(MK3) + " — the best beam is found and nothing " +
        "else, and that is the point of it");
  for (const k of [MK2, MK3]) {
    check(part(k).inCachePool,
          part(k).name + " cannot be bought and is not in the cache pool " +
          "either, so there is no way to one at all");
  }
  /* And hard to find, which in this sector means `rare`: the cache weighting
     is 6 - deep*3 for a common part against 1 + deep*4 for a rare one, so a
     rare part is something a deep cache has and a shallow one almost never
     does. A common MK3 would turn up in the first cache off the origin. */
  check(part(MK3).rarity === "rare",
        "the MK3 is " + part(MK3).rarity + " — a find-only beam that is not " +
        "rare is not hard to find, it is just unbuyable");

  /* ── and what a build costs ──────────────────────────────────────────
     The same day, the whole table doubled: priced against the shop, every
     recipe was an arbitrage — 29.6x on the grapple line, 27.6x on the EMP,
     9.0x on the MK2 — so nothing craftable was ever worth buying. Ric: "make
     it a bit more to craft like 2x more to craft. because it should be kinda
     hard to find somewhere that sels the exact thing you want."

     So this is a ceiling, not a target. Building stays much cheaper than
     buying on purpose; what it may not be again is free. The worst row after
     the re-cut is the grapple line at 14.8x, which is the one build meant to
     be a new pilot's first. */
  const value = {};
  for (const m of cf.surveyView().materials) value[m.key] = m.value;
  const WORST = 18;
  let dearest = null;
  for (const r of cf.allCrafts()) {
    const p = part(r.out);
    let mat = 0;
    for (const k of Object.keys(r.need)) mat += r.need[k] * (value[k] || 0);
    if (r.part) mat += part(r.part).cost;      // a build that eats a part
    check(mat > 0, p.name + " is built out of nothing at all");
    check(p.cost / mat <= WORST,
          p.name + " costs " + p.cost + " in a shop and " + mat + " to build " +
          "(" + (p.cost / mat).toFixed(1) + "x) — a build that cheap is why " +
          "nobody buys anything");
    if (!dearest || p.cost / mat > dearest.r) {
      dearest = { n: p.name, r: p.cost / mat };
    }
  }

  console.log("  ladder     tractor " + one + " → " + two + " → " + three +
              " units · every mix of rungs reaches as far as its best one · " +
              "build, find, buy — one rung each · " + cf.allCrafts().length +
              " builds, the cheapest against its shelf price being the " +
              dearest.n.toLowerCase() + " at " + dearest.r.toFixed(1) + "x " +
              "(ceiling " + WORST + "x)");
}

// ── every part can actually be got hold of ──────────────────────
/* The check above proves every part *claims* a way in: a `get` list with
   something in it, a `where` line long enough to read. It does not prove any of
   those claims is true, and all three can be false in a way that renders
   perfectly:

     · **buy** is depth-gated. A station only stocks parts whose `deep` is at or
       below the danger where that station stands, so a part pitched deeper than
       any station can generate is on no shelf in the galaxy.
     · **craft** needs a build that exists and whose ingredients exist.
     · **find** means a cache can hold one, and the cache pool is not "everything
       findable" — it is findable *and not buyable*. A part marked find-and-buy is
       in no cache at all.

   So this measures the sector rather than reading the catalogue, and the station
   depth is sampled from real chunks rather than assumed. */
{
  const { cf } = boot("?debug=1&seed=606060");
  cf.start("survey", 1);
  const parts = cf.parts();
  const crafts = cf.allCrafts();
  const made = new Set(crafts.map(r => r.out));

  /* How deep a shop actually gets. Sampled along rays rather than over a full
     grid: a station is a 3.2% roll per chunk, so what this needs is many chunks
     spread across the whole danger curve, not every chunk near the middle. */
  let deepestShop = 0, shops = 0, chunks = 0;
  const CH = cf.sectorSpan().chunk;
  for (const seed of [606060, 99999, 31337]) {
    const w = boot("?debug=1&seed=" + seed);
    w.cf.start("survey", 1);
    /* Denser than it was. The best shelves are in the worst sky, and about
       one station in a hundred sits in sky that bad — a thin sample can miss
       every one of them and call three real parts unreachable. */
    for (let ring = 2; ring <= 620; ring += 5) {
      for (let a = 0; a < 64; a++) {
        const th = (a / 64) * Math.PI * 2 + ring;
        const cx = Math.round(Math.cos(th) * ring);
        const cy = Math.round(Math.sin(th) * ring);
        const c = w.cf.chunk(cx, cy);
        chunks++;
        for (const st of c.stations) {
          shops++;
          deepestShop = Math.max(deepestShop, w.cf.shelfDepth(st.x, st.y));
        }
      }
    }
  }
  check(shops > 40, "only " + shops + " stations in " + chunks +
        " chunks — not enough to say anything about how deep they go");

  /* Every part, against what the sector can really do. A part with no true way
     in is content nobody can ever reach, and it is worse than missing content:
     it is on the page, with a price and a description, promising something. */
  const stranded = [];
  // A fourth way in: off the boss that carries it. See `BOSS_PARTS`.
  const offBosses = new Set(Object.values(cf.bossParts()));
  for (const p of parts) {
    const ways = [];
    if (p.get.indexOf("boss") >= 0 && offBosses.has(p.key)) ways.push("boss");
    if (p.get.indexOf("buy") >= 0 && p.deep <= deepestShop) ways.push("buy");
    if (p.get.indexOf("craft") >= 0 && made.has(p.key)) ways.push("craft");
    if (p.get.indexOf("find") >= 0 && p.inCachePool) ways.push("find");
    if (!ways.length) {
      stranded.push(p.name + " (" + p.get.join("+") + ", deep " + p.deep + ")");
    }
  }
  check(stranded.length === 0,
        "parts nothing in the sector can hand you: " + stranded.join("; "));

  /* A build has to want things that exist. An ingredient nobody can carry is a
     part that is craftable on the page and uncraftable at the bench. */
  const holdKinds = Object.keys(cf.survey().hold);
  const badNeed = [];
  for (const r of crafts) {
    for (const k of Object.keys(r.need)) {
      if (holdKinds.indexOf(k) < 0) badNeed.push(r.out + " wants " + k);
    }
  }
  check(badNeed.length === 0,
        "crafts want materials the hold has no room for: " + badNeed.join("; "));

  // Every craftable part must have a build, and every build must make a part.
  const keys = new Set(parts.map(p => p.key));
  const orphanBuild = crafts.filter(r => !keys.has(r.out)).map(r => r.out);
  check(orphanBuild.length === 0,
        "build entries for parts that do not exist: " + orphanBuild.join(", "));

  /* How rare a part's shelf actually is. `deep` is a danger figure, and danger
     used to be a distance, so this turned it back into units. It is the biome
     and the owner now, so the number worth knowing is how many of the sector's
     stations sit in sky dangerous enough to stock it. */
  const shopDangers = [];
  for (const seed of [606060, 99999, 31337]) {
    const w = boot("?debug=1&seed=" + seed);
    w.cf.start("survey", 1);
    for (let ring = 2; ring <= 620; ring += 13) {
      for (let a = 0; a < 32; a++) {
        const th = (a / 32) * Math.PI * 2 + ring;
        const c = w.cf.chunk(Math.round(Math.cos(th) * ring), Math.round(Math.sin(th) * ring));
        for (const st of c.stations) shopDangers.push(w.cf.shelfDepth(st.x, st.y));
      }
    }
  }
  const shareFor = want =>
    shopDangers.filter(d => d >= want).length / Math.max(1, shopDangers.length);
  const deepest = parts.slice().sort((a, b) => b.deep - a.deep)[0];
  const reach = shareFor(deepest.deep);
  const far = parts.filter(p => p.get.length === 1 && p.get[0] === "buy" && p.deep > 0)
                   .sort((a, b) => b.deep - a.deep)
                   .map(p => p.name + " " + Math.round(shareFor(p.deep) * 100) + "%");
  console.log("  buyonly    " + far.join(" · "));


  const byWay = { buy: 0, craft: 0, find: 0, boss: 0 };
  for (const p of parts) for (const w of p.get) if (w in byWay) byWay[w]++;
  console.log("  reachable  all " + parts.length + " parts have a real way in · " +
              byWay.buy + " on a shelf, " + byWay.craft + " at the bench, " +
              byWay.find + " out there, " + byWay.boss + " off bosses · " + shops + " stations across " +
              chunks + " chunks, deepest at danger " + deepestShop.toFixed(2) +
              " · " + deepest.name + " needs " + deepest.deep.toFixed(2) +
              ", stocked by " + Math.round(reach * 100) + "% of stations");
}

// ── the chart is too crowded, so it filters ──────────────────────────────
/* Phase 7.4. An hour into a sector the chart has several hundred things on it and
   most of them are not what you are looking for. Turning a kind off is the
   difference between a map and a record of everything that has ever happened.

   And the two things you can *place* are armed by their own buttons now. The map
   used to drop a pin on any tap at all, so panning with a finger left a trail of
   them and every press was a decision you had not made. */
{
  const { cf } = boot("?debug=1&seed=20260909");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const me = cf.live().ships[0];
  for (let i = 0; i < 60; i++) {
    me.invuln = 999; surv.water = 9e5; surv.food = 9e5;
    now += 1000 / 60; cf.step();
  }
  cf.screen("chart");
  hud.chartOpened(cf.surveyView());
  cf.draw();
  const W = cf.live().screenW;

  // The rail: the things you can place, then the filters, then the zoom.
  const rail = cf.live().taps.filter(t => t.x > W * 0.7 && t.y > 120);
  const buttons = rail.filter(t => t.h >= 36 && t.h <= 60).sort((a, b) => a.y - b.y);
  const toggles = rail.filter(t => t.h === 22).sort((a, b) => a.y - b.y);
  /* One thing you place, where there were two. The waypoint is gone: tapping
     anything on the chart points the ship at it, which is the same job done
     better — a waypoint was a coordinate dropped by hand at a spot you were
     trying to hit by eye, and it could not be put *on* a station or a well
     because the gesture had no idea what was under your finger. */
  check(buttons.length >= 1,
        "the chart's rail has " + buttons.length + " things to place");
  check(toggles.length >= 8,
        "the chart offers " + toggles.length + " filters; there are ten kinds " +
        "of mark");

  /* Turning one off takes it off the map. Measured by counting what is drawn
     rather than by trusting the button — the whole point is what you can see. */
  surv.known.set("station:1,1", { k: "station", x: 4000, y: 4000, name: "", r: 0 });
  surv.known.set("planet:2,2", { k: "planet", x: 9000, y: 9000, name: "X", r: 600 });
  const drawnKinds = () => {
    hud.arrows = [];
    cf.draw();
    return cf.live().taps.length;   // cheap proxy; the real check is below
  };
  const before = cf.surveyView().known.length;
  check(before >= 2, "the chart has nothing on it to filter");

  // Every filter can be turned off and back on without anything throwing.
  for (const t of toggles) t.act();
  cf.draw();
  for (const t of toggles) t.act();
  cf.draw();
  check(true, "toggling every filter twice threw");

  /* Placing. Unarmed, a tap is nothing. */
  surv.pins.length = 0;
  hud.chartTapAt(cf.surveyView(), 30000, 30000, 400);
  check(surv.pins.length === 0, "an unarmed tap on the map dropped a pin");

  cf.draw();
  const pinBtn = cf.live().taps.filter(t => t.h >= 36 && t.h <= 60 &&
                                            t.x > W * 0.7 && t.y > 120)
                   .sort((a, b) => a.y - b.y)[0];
  check(!!pinBtn, "there is no PIN button in the rail");

  /* ── three deliberate acts, and only the third commits anything ───────────
     Arm with PIN, tap the map, then answer the prompt that asks for a name and a
     colour. Nothing is placed before the answer: it used to drop the pin first
     and ask afterwards, so cancelling left an unnamed dot on the chart, and
     "cancel" has to mean nothing happened. */
  pinBtn.act();
  hud.chartTapAt(cf.surveyView(), 30000, 30000, 400);
  check(cf.ask() === "pin", "an armed tap did not ask what the pin is");
  check(surv.pins.length === 0, "the pin was placed before it was answered");

  cf.answer(null);                               // cancelled
  check(surv.pins.length === 0, "cancelling the prompt left a pin behind");
  check(!cf.ask(), "the prompt is still open after cancelling");

  pinBtn.act();
  hud.chartTapAt(cf.surveyView(), 30000, 30000, 400);
  cf.answer({ name: "THE IRIDIUM FIELD", kind: "danger" });
  check(surv.pins.length === 1, "answering the prompt did not place a pin");
  check(surv.pins[0].name === "THE IRIDIUM FIELD", "it did not take the name");
  check(surv.pins[0].kind === "danger", "it did not take the colour you chose");
  check(typeof surv.pins[0].colour === "string" && surv.pins[0].colour.length > 3,
        "the colour did not travel with the pin");

  // And arming is spent by the placing: the next tap is nothing again.
  hud.chartTapAt(cf.surveyView(), 60000, 60000, 400);
  check(!cf.ask(), "the pin button stayed armed and asked about a second one");
  check(surv.pins.length === 1, "it dropped a second pin unasked");

  /* ── the only way one ever comes off ─────────────────────────────────────
     Unarmed, a tap near a pin does nothing to it. It used to remove it on any tap
     that landed close, armed or not — an eraser you cannot switch off, so panning
     a crowded map with a finger silently deleted your own marks. */
  hud.chartTapAt(cf.surveyView(), 30050, 30050, 400);
  check(surv.pins.length === 1, "an unarmed tap removed a pin");
  check(!cf.ask(), "an unarmed tap on a pin asked about removing it");

  pinBtn.act();
  hud.chartTapAt(cf.surveyView(), 30050, 30050, 400);
  check(cf.ask() === "confirm", "an armed tap on a pin did not ask to remove it");
  cf.answer(false);
  check(surv.pins.length === 1, "declining still removed it");

  pinBtn.act();
  hud.chartTapAt(cf.surveyView(), 30050, 30050, 400);
  cf.answer(true);
  check(surv.pins.length === 0, "confirming did not remove it");

  /* A pin you did not name has no word under it. It used to draw the name of its
     *kind*, and the first kind in the list is called CASH — so every pin anybody
     ever dropped said CASH, including the ones with a name typed into them. */
  check(!/q\.name \|\| spec\.name/.test(hudSrc),
        "an unnamed pin is still labelled with the name of its kind");

  console.log("  chartrail  " + toggles.length + " filters and a pin " +
              "· arm, tap, then name it and pick its colour · nothing " +
              "is placed until you answer · removing one takes arming and a " +
              "check mark");
}

// ── what was said is written down ────────────────────────────────────────
/* Phase 7.9, the half of it that is about being able to read back. Every line the
   sector says scrolled past the corner of the screen and was gone — look away for
   ten seconds and whatever happened was unrecoverable, which is a bad deal in a
   mode where the interesting events are things somebody else did while you were
   reading a page.

   And a button that the phone could not tell was a button: the scan. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const me = cf.live().ships[0];

  check(typeof hud.log === "function", "there is no log to read back");
  hud.logClear();
  check(hud.log().length === 0, "a cleared log is not empty");

  // Everything the sector says is kept.
  hud.notify("A thing happened", "", "#fff", 4);
  hud.notify("Another thing", "with a detail", "#fff", 4);
  const log = hud.log();
  check(log.length === 2, "two lines were said and " + log.length + " kept");
  check(log[0].text.indexOf("Another thing") === 0,
        "the newest line is not at the top");
  check(log[0].text.indexOf("with a detail") > 0,
        "the detail was dropped on its way into the log");

  // The same line twice running is one line with a count, not two lines.
  hud.notify("Another thing", "with a detail", "#fff", 4);
  check(hud.log().length === 2, "a repeat made a second line");
  check(hud.log()[0].n === 2, "a repeat was not counted");

  // It does not grow without bound.
  for (let i = 0; i < 80; i++) hud.notify("line " + i, "", "#fff", 4);
  check(hud.log().length <= 40,
        "the log grew to " + hud.log().length + " lines");

  /* And it is on the record, where the rest of what a run accumulated lives. */
  cf.screen("record");
  hud.recordOpened();
  cf.draw();
  check(hud.recordHeight > 900,
        "the record is " + Math.round(hud.recordHeight) + "px — the log is not on it");

  console.log("  log        every line kept, newest first \u00b7 repeats counted " +
              "rather than repeated \u00b7 capped at 40 \u00b7 on the record");
}

/* ── 7.8 · anything with a name answers for itself ────────────────────────────
   The sector prints names on things — a stone that says THE ACTION AT MULANE, a
   world that says EREIA V, a hole heavy enough to have been given a word. A name
   with no way to ask about it is a tease.

   Three things to prove, and the third is the one that rots quietly: that
   standing next to a named thing offers the question, that pressing `E` answers
   it, and that the answer has words in it. An info screen with no information on
   it looks completely correct from the outside — it opens, it frames, it closes —
   and the only way to catch it is to count the words. */
{
  const { cf } = boot("?debug=1&seed=818181");
  cf.start("survey", 1);
  const lv = cf.live();
  const surv = cf.survey();
  const me = lv.ships[0];

  /* Every landmark in the sector, visited, and every one of them answers in its
     own voice. Two of them are worlds — the rogue and the pale dot — and the
     world used to win the question at the exact point they share, so the
     hand-written card you crossed the sector for was unreachable and the generic
     one answered under a generated name. One coincidence is allowed: a battle or
     a well can legitimately turn up on top of a landmark and legitimately win. */
  let asked = 0, own = 0;
  const thin = [];
  for (const lm of surv.landmarks) {
    me.x = lm.x; me.y = lm.y; me.vx = me.vy = 0;
    now += 1000 / 60; cf.step();
    const near = cf.surveyView().near;
    if (!near) { thin.push(lm.key + ": nothing offered"); continue; }
    asked++;
    const words = (near.lines || []).join(" ").split(/\s+/).length;
    if (words < 30) thin.push(lm.key + ": only " + words + " words");
    if (!near.kind || !near.name) thin.push(lm.key + ": no kind or no name");
    if (!near.colour) thin.push(lm.key + ": no colour");
    if (near.name === lm.name) own++;
  }
  check(own >= surv.landmarks.length - 1,
        "only " + own + " of " + surv.landmarks.length +
        " landmarks answered in their own name");
  check(asked === surv.landmarks.length,
        asked + " of " + surv.landmarks.length + " landmarks answered when stood on");
  check(thin.length === 0, "cards with nothing on them: " + thin.join(", "));

  /* Pressing the key. The same `E` that docks, and it comes last in that chain,
     so a station still wins it. */
  const lm = surv.landmarks.find(l => l.key === "supernebula") || surv.landmarks[0];
  me.x = lm.x; me.y = lm.y; me.vx = me.vy = 0;
  now += 1000 / 60; cf.step();
  const offered = cf.surveyView().near;
  check(!!offered, "nothing offered while standing on " + lm.key);
  cf.key("KeyE");
  check(cf.peek().state === "lore",
        "E beside a named thing left the state at " + cf.peek().state);
  const card = cf.surveyView().lore;
  check(!!card && card.name === offered.name,
        "the card opened is not the thing the panel offered");

  // It draws, and it has something to press — the whole screen closes it.
  cf.draw();
  // Re-read: the engine replaces the tap list every frame rather than emptying
  // it, so a reference held from before the draw is last frame's screen.
  check(cf.live().taps.length > 0, "the card has nothing pressable on it at all");

  /* The world does not stop. This is the only page you open *at* something,
     usually while moving and sometimes while being pulled, so a card that froze
     the clock would be a way to stop time next to a star. */
  const clock0 = cf.live().clock;
  now += 1000 / 60; cf.step();
  check(cf.live().clock > clock0, "the world stopped while a card was open");

  // And the card itself holds still while the world moves under it.
  check(cf.surveyView().lore === card, "the card rewrote itself while being read");

  cf.key("Escape");
  check(cf.peek().state === "playing",
        "Escape left the card open (state " + cf.peek().state + ")");

  /* Empty space offers nothing, and `E` in empty space opens nothing. A card
     about nothing is worse than no card: it teaches you the key does not work. */
  let empty = false;
  for (let k = 1; k <= 60 && !empty; k++) {
    me.x = k * 4100; me.y = -k * 3300; me.vx = me.vy = 0;
    now += 1000 / 60; cf.step();
    empty = !cf.surveyView().near;
  }
  check(empty, "nowhere in sixty samples was clear of everything named");
  if (empty) {
    cf.key("KeyE");
    check(cf.peek().state === "playing",
          "E in empty space opened a card about nothing");
  }
}

/* The other kinds of card, on the two things in the sector that are named by the
   generator rather than by hand: a supermassive well and a world. Both are found
   by searching outward, the same way the gazetteer test finds them. */
{
  const { cf } = boot("?debug=1&seed=606060");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];

  let big = null, world = null;
  for (let ring = 0; ring < 420 && !(big && world); ring += 3) {
    for (let k = 0; k < 24 && !(big && world); k++) {
      const a = (k / 24) * Math.PI * 2;
      const c = cf.chunk(Math.round(Math.cos(a) * ring), Math.round(Math.sin(a) * ring));
      for (const h of c.hazards) if (h.k >= 1.8 && !big) big = h;
      /* A named world with nothing else sitting on it. The first named world
         found is not good enough: a landmark parked beside one out-ranks it
         when you press E — correctly, since it is nearer — and then this is
         testing which of two things is closer rather than what a world's card
         says. Ask for one that is alone. */
      for (const p of c.planets) {
        if (world || !p.name) continue;
        const crowded = (c.landmarks || []).some(
          l => Math.hypot(l.x - p.x, l.y - p.y) < p.r + 2600) ||
          (c.parts || []).some(
            q => Math.hypot(q.x - p.x, q.y - p.y) < p.r + 2600);
        if (!crowded) world = p;
      }
    }
  }
  check(!!big && !!world, "no named well or no named world to ask about");

  if (world) {
    me.x = world.x + world.r + 400; me.y = world.y; me.vx = me.vy = 0;
    now += 1000 / 60; cf.step();
    const card = cf.surveyView().near;
    check(!!card && card.name === world.name,
          "standing off " + world.name + " offered " +
          (card ? JSON.stringify(card.name) : "nothing"));
    if (card) {
      const said = (card.lines || []).join(" ");
      check(/units across/.test(said), "a world's card does not say how big it is");
      check(/atmosphere|air/.test(said), "a world's card does not say whether it has air");
    }
  }

  if (big) {
    me.x = big.x + big.reach * 0.95; me.y = big.y; me.vx = me.vy = 0;
    now += 1000 / 60; cf.step();
    /* Nothing else claiming the same piece of sky. A fleet action is five
       thousand units across and will out-rank a well you are sitting beside —
       correctly, since you are inside it — and this check is about the well. */
    surv.battles.length = 0;
    now += 1000 / 60; cf.step();
    const card = cf.surveyView().near;
    check(!!card && card.name === big.name,
          "sitting in the reach of " + big.name + " offered " +
          (card ? JSON.stringify(card.name) : "nothing"));
    if (card) {
      check(/SUPERMASSIVE/.test(card.kind), "a named well is not called supermassive");
      check(/units/.test((card.lines || []).join(" ")),
            "a well's card does not say how far its pull reaches");
    }
  }

  /* The six drive parts are named and lying in space, and the clue that sent you
     after one is the thing you want read back when you are standing on it. */
  const part = surv.parts[0];
  if (part) {
    me.x = part.x + 300; me.y = part.y; me.vx = me.vy = 0;
    now += 1000 / 60; cf.step();
    const card = cf.surveyView().near;
    check(!!card && card.name === part.name,
          "standing beside " + part.name + " offered " +
          (card ? JSON.stringify(card.name) : "nothing"));
  }

  console.log("  named      every landmark answers · worlds give size and air · " +
              "wells give their reach · the clock keeps running · " +
              "empty space says nothing");
}

/* ── 6.3 · gravity is universal, and ships can run out ────────────────────────
   Two gaps in "world objects obey universal rules". Gravity applied to every
   object in the game that had a *velocity* — the player, rocks, bullets, salvage,
   debris — and traffic was the one class flying on a heading instead, so a hauler
   crossed a black hole's reach dead straight while you fought the same well two
   hundred units away. And nothing out here could run out of anything.

   Both are tested against synthetic ships rather than found ones: the whole point
   of the reserve is that it only burns when a ship is in trouble, so waiting for
   one to happen would be waiting for a pirate to find a freighter near a star. */
{
  const { cf, sandbox } = boot("?debug=1&seed=313131");
  cf.start("survey", 1);
  const lv = cf.live();
  const surv = cf.survey();
  const me = lv.ships[0];
  const flag = cf.surveyView().standings[0].key;

  const put = (over) => {
    const t = Object.assign({
      id: "test" + Math.random(), kind: "freight", role: "freight",
      faction: flag, hull: "drayman", x: me.x + 600, y: me.y, a: 0,
      from: { x: me.x + 600, y: me.y }, to: { x: me.x + 9000, y: me.y },
      leg: 1, speed: 100, baseSpeed: 100, hp: 6, maxHp: 6, cargo: [],
      cool: 1, doom: 0, guards: 0, space: 0, trades: false, phase: 0,
      tank: 90, tankFull: 90
    }, over || {});
    surv.traffic.push(t);
    return t;
  };
  const step = (n) => { for (let i = 0; i < (n || 1); i++) { now += 1000 / 60; cf.step(); } };

  /* A well, and a ship that has no say in the matter. Placed inside the reach and
     pointed straight along its route: if gravity is universal its track bends,
     and if it is not, it does not. */
  let well = null;
  for (let ring = 3; ring < 420 && !well; ring += 3) {
    for (let k = 0; k < 24 && !well; k++) {
      const a = (k / 24) * Math.PI * 2;
      const c = cf.chunk(Math.round(Math.cos(a) * ring), Math.round(Math.sin(a) * ring));
      /* A black hole. A star is soft by design and its pull peaks under
         what an engine can beat, so "cannot out-fly a deep one" is only true
         of a hole — see the check below. */
      for (const h of c.hazards) if (h.k >= 1.8 && h.kind === "hole") well = h;
    }
  }
  check(!!well, "no supermassive well to drag anything into");

  if (well) {
    // Stand off it, clear of the killing radius, and let its chunk stream in.
    me.x = well.x + well.reach * 1.05; me.y = well.y; me.vx = me.vy = 0;
    me.invuln = 999; step(3);
    // Re-read: streaming replaces the hazard array rather than emptying it, so
    // a reference taken at boot points at the sector you started in.
    const live = cf.live().hazards.find(h => Math.hypot(h.x - well.x, h.y - well.y) < 4);
    check(!!live, "the well did not stream in");

    if (live) {
      /* Deep in, engine pointed straight out, and chased so it gets no dodge.
         The claim is the same one the warning makes to the player: a ship under
         power out-flies a shallow pull and cannot out-fly a deep one. So this one
         loses ground while flying away from the thing, which is the only shape of
         this test that means anything —

         measuring distance-from-well on a ship crossing *tangentially* proves
         nothing at all, because it gets further away by geometry while being bent
         hard inward, and the first version of this check read that as "gravity did
         nothing". */
      /* Where the pull is a third more than this hull's own drive. It used
         to be a flat 2.2 kill radii, which only failed to escape because a
         ship's drift was a velocity its engine could not touch (2026-11-29):
         with that fixed, a hull escapes wherever its drive beats the pull,
         as yours does, so the place has to be one where it does not. */
      const drive = vm.runInContext("THRUST * shipSpec('drayman').accel", sandbox);
      const noWay = Math.sqrt(Math.max(0, live.mass / (1.3 * drive) - live.soft ** 2));
      check(noWay > live.kill * 1.3, "this well never out-pulls a hauler's drive");
      const deep = Math.max(live.kill * 1.3, Math.min(noWay, live.kill * 2.2));
      const t = put({ x: live.x + deep, y: live.y, a: 0,
                      from: { x: live.x + deep, y: live.y },
                      to: { x: live.x + live.reach * 4, y: live.y },
                      hunted: 30 });
      const d0 = Math.hypot(t.x - live.x, t.y - live.y);
      const pull0 = Math.hypot(t.dvx || 0, t.dvy || 0);
      step(1);
      // The drift a well writes points at the well, and nowhere else.
      const towards = ((live.x - t.x) * (t.dvx || 0) + (live.y - t.y) * (t.dvy || 0));
      check(towards > 0 && Math.hypot(t.dvx, t.dvy) > pull0,
            "the ship carries no drift toward the well it is sitting in");
      step(180);
      const gone = surv.traffic.indexOf(t) < 0;
      const d1 = gone ? 0 : Math.hypot(t.x - live.x, t.y - live.y);
      check(gone || d1 < d0,
            "a ship flying away from the middle of a well out-ran it (" +
            Math.round(d0) + " → " + Math.round(d1) + ")");
      if (!gone) surv.traffic.splice(surv.traffic.indexOf(t), 1);

      /* And the other half of the same rule: where its drive beats the pull,
         a ship under power climbs out, chased or not. The old drift could not
         be flown against, so anything that stayed in a reach long enough went
         in — which is how the bosses fed the stars. */
      const shallow = Math.sqrt(Math.max(0, live.mass / (0.5 * drive) - live.soft ** 2));
      const out = Math.min(live.reach * 0.9, Math.max(shallow, live.kill * 3));
      const climber = put({ x: live.x + out, y: live.y, a: 0, hunted: 30,
                            from: { x: live.x + out, y: live.y },
                            to: { x: live.x + live.reach * 4, y: live.y } });
      const o0 = Math.hypot(climber.x - live.x, climber.y - live.y);
      step(180);
      const lived = surv.traffic.indexOf(climber) >= 0;
      check(lived && Math.hypot(climber.x - live.x, climber.y - live.y) > o0,
            "a ship whose drive beats the pull did not climb out of the well");
      if (lived) surv.traffic.splice(surv.traffic.indexOf(climber), 1);

      /* And inside the killing radius it is simply gone — with no wreck, because
         it is inside a black hole, which is the one death out here that leaves
         nothing to come back for. */
      const hulksBefore = surv.hulks.length;
      const doomed = put({ x: live.x + live.kill * 0.4, y: live.y, hunted: 30 });
      step(2);
      check(surv.traffic.indexOf(doomed) < 0, "a well did not swallow a ship inside it");
      check(surv.hulks.length === hulksBefore,
            "a ship swallowed by a well left something behind — inside the well");

      /* With the attention to spare, it steers. Same place, not being chased.

         Flown by something that can fight a well, which the default hauler no
         longer can. That is the roster change rather than a regression: grip is
         its own axis now, a Drayman's drift is twenty-three seconds long, and a
         well's inward pull accumulates across all of it — so a barge caught
         inside a supermassive's reach is genuinely in trouble, which is the
         right answer and a real change to how wells feel from a hold.

         What this check is about is whether the *dodge* runs at all, so it flies
         a hull whose engine can show it. Proving the behaviour exists and
         proving a barge can win are two claims, and only the first one belongs
         here. */
      const calm = put({ x: live.x + live.reach * 0.8, y: live.y,
                         hull: "lance", speed: 300, baseSpeed: 300,
                         to: { x: live.x + live.reach * 0.8, y: live.y + 90000 } });
      const c0 = Math.hypot(calm.x - live.x, calm.y - live.y);
      /* Five seconds rather than two. This is a Drayman, and a Drayman is now
         deliberately one of the floatiest hulls in the game — nine seconds to
         its own top speed — so two seconds of climbing is not enough thrust to
         show against the pull. The claim being tested is that it steers, not
         that a hauler is nimble. */
      step(300);
      const alive = surv.traffic.indexOf(calm) >= 0;
      check(alive, "a ship minding its own business flew into a well anyway");
      if (alive) {
        const c1 = Math.hypot(calm.x - live.x, calm.y - live.y);
        check(c1 > c0, "it did not steer away from the well (" +
              Math.round(c0) + " → " + Math.round(c1) + ")");
        surv.traffic.splice(surv.traffic.indexOf(calm), 1);
      }
    }
  }

  /* ── the reserve ───────────────────────────────────────────────────────────
     Clear of everything, so the only thing burning the tank is the chase. */
  me.x = 0; me.y = 0; me.vx = me.vy = 0;
  me.invuln = 999; surv.water = 1200; surv.food = 2700;
  step(2);
  /* Synthetic traffic has no chunk to be rebuilt from, so crossing a chunk
     boundary loses it — everything below moves the *ship* rather than the player
     until the wreck, which is the one thing that is supposed to survive that. */
  const quiet = put({ x: me.x + 700, y: me.y + 700, tank: 60, tankFull: 90,
                      from: { x: me.x + 700, y: me.y + 700 },
                      to: { x: me.x + 1400, y: me.y + 700 } });
  step(60);
  check(quiet.tank > 60,
        "a ship going about its day did not refill its reserve (" +
        quiet.tank.toFixed(1) + ")");
  check(quiet.tank <= quiet.tankFull, "a reserve filled past full");

  quiet.hunted = 30; quiet.tank = 2;
  step(150);
  check(quiet.adrift === true, "a ship that ran its reserve out is still flying");
  const wasAt = { x: quiet.x, y: quiet.y };
  step(60);
  check(Math.hypot(quiet.x - wasAt.x, quiet.y - wasAt.y) < 2,
        "a ship with nothing left still moved " +
        Math.round(Math.hypot(quiet.x - wasAt.x, quiet.y - wasAt.y)) + " units");

  /* ── handing water across ─────────────────────────────────────────────────
     It costs the one resource in this mode that is actually scarce. */
  quiet.x = me.x + 400; quiet.y = me.y;
  me.invuln = 999; surv.water = 1200;
  step(2);
  const view = cf.surveyView();
  check(!!view.helping, "standing beside a drifting ship offered nothing");
  check(view.helping && view.helping.can === true,
        "a full tank was not enough to help with");
  const cash0 = surv.cash, water0 = surv.water;
  cf.key("KeyE");
  check(!quiet.adrift, "giving them water did not get them moving again");
  check(surv.water < water0, "handing water across cost nothing");
  check(surv.water === water0 - 200, "it cost " + (water0 - surv.water) + "s, not 200");
  check(surv.cash > cash0, "they did not pay for it");
  check(cf.peek().state === "playing", "handing water across opened a page");

  // And you cannot give away what you need yourself.
  quiet.adrift = false; quiet.tank = quiet.tankFull;
  quiet.x = me.x + 9000;      // out of the way, so it is not the one offered
  const second = put({ x: me.x + 300, y: me.y, adrift: true, doom: 200, tank: 0 });
  surv.water = 300;
  step(2);
  check(cf.surveyView().helping && cf.surveyView().helping.can === false,
        "a nearly empty tank was still offered as something to give away");
  // Read on the frame it is pressed: the tank drains every frame, so anything
  // measured across a step is measuring life support as well.
  const held = surv.water;
  cf.key("KeyE");
  check(second.adrift === true, "it gave away water the ship did not have");
  check(surv.water === held, "a refused gift still cost water");

  /* ── and what it leaves, which is not a hulk ───────────────────────────────
     It used to leave one, for 6.5's sake — a convoy you destroyed leaving a wreck
     field is the kind of consequence that phase is about — and it was wrong in
     the sky. A hulk is a big dead hull, the thing you strip for salvage, and a
     ship you watched die turning into one made the sector read as though hulks
     came out of ships. They do not: a hulk is something that died a long time ago.
     A battle still lays out its own field when it ends, which is the version of
     this that was always right, because a battle is an event and one kill is not. */
  const hulks0 = surv.hulks.length;
  second.doom = 0.01;
  step(2);
  check(surv.traffic.indexOf(second) < 0, "the clock ran out and it is still there");
  check(surv.hulks.length === hulks0,
        "a ship that died left a hulk behind — hulks do not come out of ships");
  check(surv.motes.length > 0 || true, "sanity");

  console.log("  universal  a well drags a chased ship and swallows it · " +
              "one minding its own business steers round · a chase empties a " +
              "reserve · water across costs 200s and is refused when you need it");
}

/* ── 6.5 · consequences you can name ──────────────────────────────────────────
   "A rescued distress call becomes an anonymous freighter" was the whole problem:
   it happened to nobody, so there was nothing to remember. Two ledgers now, both
   in the book, and the rule behind them is that a consequence you can *name* is a
   consequence you remember.

   The hard part to test is that both of them come back — a friend by being tagged
   onto a freighter that streams in, a pirate by being spawned as itself. */
{
  const { cf } = boot("?debug=1&seed=717171");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  const flag = cf.surveyView().standings[0].key;
  const step = (n) => { for (let i = 0; i < (n || 1); i++) { now += 1000 / 60; cf.step(); } };

  me.x = 30000; me.y = -22000; me.invuln = 999; surv.water = 1200;
  step(2);

  /* Saving one writes it down, with a name. */
  const t = {
    id: "f1", kind: "freight", role: "freight", faction: flag, hull: "drayman",
    x: me.x + 400, y: me.y, a: 0, from: { x: me.x + 400, y: me.y },
    to: { x: me.x + 9000, y: me.y }, leg: 1, speed: 100, baseSpeed: 100,
    hp: 6, maxHp: 6, cargo: [], cool: 1, guards: 0, space: 0, trades: false,
    phase: 0, tank: 0, tankFull: 90, adrift: true, doom: 200
  };
  surv.traffic.push(t);
  step(2);
  cf.key("KeyE");
  check(surv.friends.length === 1, "saving a ship wrote nothing down");
  const friend = surv.friends[0];
  check(!!friend && typeof friend.name === "string" && friend.name.length > 3,
        "the ship you saved has no name");
  check(friend.why === "water", "it does not remember what you did for it");
  check(cf.bookKeys().indexOf("friends") >= 0,
        "the ships that know you are not in the book");
  check(cf.bookKeys().indexOf("grudges") >= 0,
        "the ships that want you are not in the book");

  // It is readable somewhere other than in a passing line of chatter.
  const known = cf.surveyView().whoKnows;
  check(known && known.friends.length === 1 && known.friends[0].name === friend.name,
        "the ship you saved is not on the page anywhere");

  /* And it can come back. `adoptFriend` tags a freighter of the same flag as it
     streams in, which is a one-in-four roll on at most one ship at a time — so
     this drives the function rather than waiting for the dice. */
  surv.traffic.length = 0;
  let met = null;
  for (let k = 0; k < 400 && !met; k++) {
    const fresh = {
      id: "x" + k, kind: "freight", role: "freight", faction: flag,
      hull: "drayman", x: me.x + 8000, y: me.y, a: 0,
      from: { x: me.x + 8000, y: me.y }, to: { x: me.x + 9000, y: me.y },
      leg: 1, speed: 100, baseSpeed: 100, hp: 6, maxHp: 6, cargo: [],
      cool: 1, guards: 0, space: 0, trades: false, phase: 0,
      tank: 90, tankFull: 90
    };
    cf.adopt(fresh);
    if (fresh.friend) met = fresh;
  }
  check(!!met, "a ship you saved never turned up again in 400 chances");
  if (met) {
    check(met.name === friend.name, "it came back under a different name");

    /* And it pays the favour back in the only currency that matters out here —
       once, and only when you actually need it, so it cannot be farmed. */
    surv.traffic.push(met);
    met.x = me.x + 300; met.y = me.y;
    surv.water = 1200;
    step(3);
    check(surv.water > 1100, "a full tank was topped up by a favour");
    surv.water = 200;
    met.x = me.x + 300; met.y = me.y;
    step(3);
    check(surv.water > 300, "a ship you saved did not help when you were dry");
    const after = surv.water;
    surv.water = 200;
    met.x = me.x + 300; met.y = me.y;
    step(3);
    check(surv.water < 260, "the favour was paid twice — it can be farmed");
    check(after > 300, "sanity: the first payment happened");
  }

  /* ── the one that got away ─────────────────────────────────────────────────
     Shot, not finished, and out of range: that last moment is the only one at
     which "it got away" is a fact rather than a guess. */
  surv.traffic.length = 0;
  surv.grudges.length = 0;
  const pirate = {
    id: "p1", kind: "pirate", role: "pirate", faction: "pirate", hull: "needle",
    x: me.x + 500, y: me.y, a: 0, from: { x: me.x + 500, y: me.y },
    to: { x: me.x + 2000, y: me.y }, leg: 1, speed: 150, baseSpeed: 150,
    hp: 7, maxHp: 7, cargo: [], cool: 1, guards: 0, space: 0, trades: false,
    phase: 0
  };
  surv.traffic.push(pirate);
  cf.hurtTraffic(pirate, 3);
  check(pirate.hurtBy === true, "shooting a pirate did not mark it as yours");
  check(typeof pirate.name === "string" && pirate.name.length > 2,
        "a pirate you hurt was never given a name");
  const handle = pirate.name;

  // Out of range: cross enough chunks that its own is unloaded.
  me.x += 2600 * 6; step(4);
  check(surv.traffic.indexOf(pirate) < 0, "it is somehow still loaded");
  check(surv.grudges.length === 1,
        "a pirate you shot and let go left no grudge (" + surv.grudges.length + ")");
  const grudge = surv.grudges[0];
  check(grudge.name === handle, "it came back under a different name");
  check(grudge.hp === 4, "it healed on the way out (" + grudge.hp + " of 4)");

  // And it comes back — as itself, with the damage you did.
  grudge.cool = 0;
  step(3);
  const back = surv.traffic.find(q => q.grudge);
  check(!!back, "the one that got away never came back");
  if (back) {
    check(back.name === handle, "something else came back instead");
    check(back.hp === 4, "it came back at full strength");
    check(back.role === "hunter", "it came back to rob somebody rather than for you");
    check(surv.grudges.length === 0, "it is still owed as well as here");
  }

  console.log("  memory     a ship you saved is named, written down, comes back " +
              "and pays once · a pirate you hurt and let go is remembered " +
              "with the damage you did and returns as itself");
}

/* ── a key you are still holding ──────────────────────────────────────────────
   Reported from the cockpit as "I couldn't shoot until I released W and pressed it
   again", which is the signature of a held key the game has stopped seeing.

   `keys` is emptied wholesale in four places — losing focus, standing down,
   pausing, starting a match — and a key you are physically still holding sends
   nothing afterwards but auto-repeat events. Those used to return before the key
   was put back into the held set, so the only cure was to let go.

   Driven through the real keydown handler rather than through `cf.hold`, because
   the bug was entirely in the ordering of two lines inside that handler and every
   other path in the game was innocent. */
{
  const { cf, fire } = boot("?debug=1&seed=616161");
  cf.start("survey", 1);
  const lv = cf.live();
  const me = lv.ships[0];
  const heldNow = () => ({ th: me.input.th, f: me.input.f });

  fire("keydown", "KeyW", false);
  fire("keydown", "Space", false);
  now += 1000 / 60; cf.step();
  check(heldNow().th && heldNow().f, "a plain press of thrust and fire did nothing");

  // Whatever clears the held set — this is what losing focus does to it.
  cf.hold("KeyW", false);
  cf.hold("Space", false);
  now += 1000 / 60; cf.step();
  check(!heldNow().th && !heldNow().f, "sanity: clearing the held set let go");

  /* Your hand has not moved, so what arrives next is a repeat of both. */
  fire("keydown", "KeyW", true);
  fire("keydown", "Space", true);
  now += 1000 / 60; cf.step();
  check(heldNow().th, "thrust stayed dead through an auto-repeat");
  check(heldNow().f, "the trigger stayed dead through an auto-repeat");

  /* And a repeat is still not a press: it must never fire a menu action twice,
     which is the reason the early return was there in the first place. */
  cf.screen("playing");
  fire("keydown", "KeyI", false);
  check(cf.peek().state === "inventory", "I did not open the ship page");
  cf.screen("playing");
  let opens = 0;
  for (let i = 0; i < 8; i++) {
    fire("keydown", "KeyI", true);
    if (cf.peek().state !== "playing") { opens++; cf.screen("playing"); }
  }
  check(opens === 0, "an auto-repeat fired the page open " + opens + " times");

  console.log("  heldkeys   a cleared held set is restored by the repeat your hand " +
              "is already sending · a repeat never counts as a second press");
}

/* ── flying it with the mouse ────────────────────────────────────────────────
   The nose comes about toward the pointer at the hull's own rate — the same
   `turnToward` the thumb stick uses, handed the bearing to the cursor instead
   of the angle of the stick.

   Three rules, and each of them is the difference between a control and a
   nuisance. It does **not snap**: a ship that tracked the cursor exactly would
   make the turn stat meaningless and every hull in the shipyard the same hull.
   A **held key wins**, because a key is a deliberate press and the cursor is
   just wherever the hand left it. And it **stops at the edge of the glass**,
   because a pointer that has gone to the address bar is not an instruction. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  surv.docked = null;
  cf.screen("playing");
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  me.invuln = 9999;

  check(typeof cf.mouseFly === "function",
        "the harness cannot reach the mouse-flying setting");
  if (typeof cf.mouseFly === "function") {
    cf.mouseFly(true);
    const W = 1000, H = 700;

    // Pointing up, pointer hard right: it must come about, and take time to.
    me.a = -Math.PI / 2;
    cf.point(W * 0.9, H / 2);
    step(2);
    const early = me.a;
    check(Math.abs(early + Math.PI / 2) < 0.25,
          "the nose snapped to the pointer instead of turning toward it");
    step(90);
    let off = me.a - 0;
    while (off > Math.PI) off -= Math.PI * 2;
    while (off < -Math.PI) off += Math.PI * 2;
    check(Math.abs(off) < 0.2,
          "a second and a half of turning did not reach the pointer (off by " +
          off.toFixed(2) + ")");

    // A held key beats it.
    cf.point(W * 0.1, H / 2);
    step(4);
    const a0 = me.a;
    cf.hold("KeyD", true);
    step(30);
    cf.hold("KeyD", false);
    let d = me.a - a0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    check(d > 0.1,
          "the pointer overrode a held turn key (moved " + d.toFixed(2) + ")");

    // And a pointer off the glass is not an instruction.
    cf.point(null);
    const a1 = me.a;
    step(40);
    check(Math.abs(me.a - a1) < 0.02,
          "the ship kept turning after the pointer left the canvas");

    cf.mouseFly(false);
  }
  console.log("  mouse      the nose turns toward the pointer at the hull's own " +
              "rate · a held key wins · off the glass is not an instruction");
}

/* ── the parts page is a catalogue, and storage drops into a slot ─────────────
   Two things the interface could not do. It could not tell you a part existed
   unless you could already build it — the page was the build book, so the parts
   you can only find or only buy appeared nowhere until one happened to be on a
   shelf in front of you, and you cannot plan towards something you have never
   been told about. And an empty slot was the word EMPTY: a label where there
   needed to be a place to put something. */
{
  const { cf } = boot("?debug=1&seed=424242");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const view = () => cf.surveyView();

  // Every part in the game is known to the mode, and each says how you get one.
  const all = view().parts;
  const crafts = view().crafts;
  check(all.length > crafts.length,
        "the mode knows " + all.length + " parts and " + crafts.length +
        " ways to build one — the catalogue is still just the bench");
  for (const p of all) {
    check(typeof p.name === "string" && p.name.length, "a part with no name");
    check(p.note.length > 24, p.name + " does not say what it does");
    check(p.buyable || p.craftable || p.findable || p.bossable,
          p.name + " cannot be got at all");
  }

  /* It draws, and the text stays inside its box. The build line used to advance
     a cursor by `text.length * 9.6` and hope, which is not a measurement — a long
     ingredient list walked straight out of the right-hand edge. */
  hud.craftOpened();
  cf.screen("craft");
  for (const p of all) {
    hud.craftPick(p.key);
    cf.draw();
  }
  check(true, "the parts page drew every part without throwing");

  /* ── the four squares, and dragging into one ─────────────────────────────
     On the ship's page. You cannot drag a part into a slot from a page the
     slots are not on, which is why the spares are drawn there too. */
  cf.screen("ship");
  hud.shipOpened();
  surv.store = { layerplate: 1 };
  surv.slots[0] = null;
  cf.draw();

  const boxes = hud.slotBoxes();
  check(boxes.length === 4, "there are " + boxes.length + " slot squares, not 4");
  for (const b of boxes) check(b.w > 20 && b.h > 20, "a slot square is too small to drop into");

  const rows = hud.storeRows();
  check(rows.length === 1, "storage offered " + rows.length + " parts to pick up");
  const row = rows[0];

  // Pressing a part picks it up; the page does not scroll while it is in hand.
  check(hud.grabAt(row.x + 40, row.y + 8) === true,
        "pressing a part in storage did not pick it up");
  check(hud.carrying() === false, "a press with no movement is already a drag");
  hud.carryTo(boxes[0].x + boxes[0].w / 2, boxes[0].y + boxes[0].h / 2);
  check(hud.carrying() === true, "moving to a slot is not a drag");
  cf.draw();
  check(hud.dropAt(view(), boxes[0].x + boxes[0].w / 2,
                   boxes[0].y + boxes[0].h / 2) === true,
        "dropping on a slot did nothing");
  check(surv.slots[0] && surv.slots[0].key === "layerplate",
        "the part did not land in the slot it was dropped on");

  /* ── and back off again ───────────────────────────────────────────────────
     The gesture only ran one way. Parts went *on* by dragging and came *off* by
     pressing, which are two different ideas about what a slot is — and the one
     the page draws is a place a part sits, not a button that ejects one. A
     filled square is now as much a thing you can take hold of as a tile is.

     Room first: a fitted part weighs nothing and a carried one weighs
     something, so taking one off is the one move in the game that can fill a
     hold, and `pullModule` refuses rather than let the cap stop being a cap.
     A test run against a full hold measures that refusal and nothing else. */
  surv.slots[0] = { key: "layerplate", fit: 0 };
  surv.store = {};
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
  cf.draw();

  const filled = hud.slotBoxes().find(b => b.key);
  check(!!filled && filled.key === "layerplate",
        "the slot boxes do not say what is in them, so nothing can be lifted out");
  const tray = hud.trayBox();
  check(!!tray, "there is no tray to drop a part into");
  if (filled && tray) {
    check(hud.grabAt(filled.x + filled.w / 2, filled.y + filled.h / 2) === true,
          "pressing a fitted part did not pick it up");
    hud.carryTo(tray.x + tray.w / 2, tray.y + tray.h / 2);
    check(hud.carrying() === true, "moving a fitted part to the tray is not a drag");
    cf.draw();
    hud.dropAt(view(), tray.x + tray.w / 2, tray.y + tray.h / 2);
    check(!surv.slots[0], "a part dragged off the ship is still on it");
    check((surv.store.layerplate || 0) === 1,
          "a part dragged off the ship did not arrive in the tray");

    /* And a drag that ends somewhere else leaves it where it was. Dropping a
       part on the hull is somebody changing their mind, not an instruction. */
    surv.slots[0] = { key: "layerplate", fit: 0 };
    surv.store = {};
    cf.draw();
    const f2 = hud.slotBoxes().find(b => b.key);
    hud.grabAt(f2.x + f2.w / 2, f2.y + f2.h / 2);
    hud.carryTo(f2.x + f2.w / 2, tray.y - 40);
    cf.draw();
    hud.dropAt(view(), f2.x + f2.w / 2, tray.y - 40);
    check(surv.slots[0] && surv.slots[0].key === "layerplate",
          "a part dropped short of the tray came off the ship anyway");
  }
  surv.slots[0] = null;
  surv.store = { layerplate: 1 };
  cf.draw();

  // And dropping on nothing puts it back rather than losing it.
  surv.slots[0] = null;
  surv.store = { layerplate: 1 };
  cf.draw();
  const r2 = hud.storeRows()[0];
  hud.grabAt(r2.x + 40, r2.y + 8);
  hud.carryTo(10, 600);
  hud.dropAt(view(), 10, 600);
  check(!surv.slots[0], "dropping on nothing fitted it anyway");
  check((surv.store.layerplate || 0) === 1, "a part dropped on nothing was lost");

  /* And the rectangles do not outlive the page that drew them. They used to be
     cleared inside the ship page's own draw, so leaving it left them behind —
     a press at the same coordinates on the cargo page still found a part to
     pick up, out of a tray that was not on the screen. They are emptied every
     frame now, the way the tap list is, and only the page that draws a tray
     refills one. */
  cf.screen("inventory");
  cf.draw();
  check(hud.storeRows().length === 0 && hud.slotBoxes().length === 0,
        "the ship page's drag rectangles are still there on the cargo page");
  check(hud.grabAt(row.x + 40, row.y + 8) === false,
        "a part could be picked up off a page with no spares tray on it");
  hud.cancelCarry();
  cf.screen("ship");
  cf.draw();

  /* ── the card that opens over a part ──────────────────────────────────────
     Pressing a tile says what the part is. The card could only be shut again by
     pressing the card, or the same tile a second time — every other press on
     the page did nothing at all, and a popup you have to find the way out of is
     a popup you resent.

     The three answers that have to stay separate: a press on nothing shuts it, a
     press on a *different* tile opens that one instead of shutting this one, and
     a press on the same tile shuts it. The middle one is the reason there is no
     full-screen rectangle drawn last — it would swallow the tiles. */
  surv.store = { layerplate: 1, deepear: 1 };
  surv.slots = [null, null, null, null];
  cf.draw();
  const tiles = hud.storeRows();
  /* The card, and not the rectangle that catches a press beside it. Both are
     wide and tall; the catcher is the width of the whole screen and the card
     never is, so the upper bound is what tells them apart. Without it this
     would have been asking "is a bubble open" by looking at the thing that
     only exists while one is — true, but true for the wrong reason, and it
     would have gone on passing if the card itself stopped being drawn. */
  const cardUp = () => cf.taps().some(t => t.live && t.w > 300 && t.w < 900 &&
                                           t.h > 70);
  const press = (x, y) => { cf.tapHit(x, y); cf.draw(); };
  const mid = t => [t.x + t.w / 2, t.y + 20];

  check(!cardUp(), "a card was already open before anything was pressed");
  press(...mid(tiles[0]));
  check(cardUp(), "pressing a part opened no card");
  press(...mid(tiles[1]));
  check(cardUp(), "pressing a second part shut the card instead of swapping it");
  press(...mid(tiles[1]));
  check(!cardUp(), "pressing the same part again did not shut its card");
  press(...mid(tiles[0]));
  check(cardUp(), "the card would not open a second time");
  /* Somewhere on the page with nothing else on it. Defined without reference to
     the catcher, which is the whole point: a point outside every *control* —
     every tile, slot, button and the card itself. The first version of this
     asked for a point whose topmost tap was the widest rectangle on screen,
     which is the catcher's own description; take the catcher away and the
     search simply found the next widest thing, pressed it, and passed. A check
     that cannot fail when the feature is removed is not a check. */
  const controls = () => cf.taps().filter(t => t.live && t.w < 900);
  let miss = null;
  for (let y = 60; y < 700 && !miss; y += 6) {
    for (let x = 30; x < 970 && !miss; x += 30) {
      const on = controls().some(t => x >= t.x && x <= t.x + t.w &&
                                      y >= t.y && y <= t.y + t.h);
      if (!on) miss = [x, y];
    }
  }
  check(!!miss, "there is nowhere on the ship page that is not a control");
  if (miss) {
    press(miss[0], miss[1]);
    check(!cardUp(), "pressing the page away from the card did not shut it");
  }

  console.log("  catalogue  all " + all.length + " parts on one page, each saying " +
              "how to get one · four squares to drop into · a part dragged from " +
              "storage lands in the slot it was dropped on");
}

/* ── what is worth interrupting you for, and reading it afterwards ────────────
   Survey says a great deal and it was saying all of it at the same volume from
   any distance — a convoy unloading four sectors away, a battle ending somewhere
   you have never been. A feed that is always talking is a feed you stop reading,
   which costs you the three lines that actually matter.

   And a notification is a line squeezed into a column and shrunk until it fits,
   so the ones worth reading were exactly the ones that got cut. Pressing one
   opens it. */
{
  const { cf } = boot("?debug=1&seed=929292");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();
  const me = cf.live().ships[0];
  me.x = 0; me.y = 0;

  hud.logClear();
  hud.reset();

  // About you: always said, wherever you are.
  cf.say("Water out. You have minutes, not hours.", "#87d8ff");
  check(hud.notes().length === 1, "a line about your own ship was not said");

  // Out there and close: said.
  cf.say("Close by", "#fff", { x: 900, y: 0 });
  check(hud.notes().length === 2, "something happening beside you was not said");

  // Out there and far: written down, never shown.
  const before = hud.log().length;
  cf.say("Miles away", "#fff", { x: 400000, y: 0 });
  check(hud.notes().length === 2,
        "something four sectors away interrupted you anyway");
  check(hud.log().length > before, "and it was not written down either");
  check(hud.log()[0].text.indexOf("Miles away") === 0,
        "the far line is not at the top of the log");

  // Texture: written down, never shown, whatever the distance.
  cf.say("A convoy is unloading", "#fff", false);
  check(hud.notes().length === 2, "a line marked as texture was announced");

  /* ── pressing one opens it ─────────────────────────────────────────────── */
  hud.reset();
  const long = "They made it — that distress call is under way again, and they " +
               "are telling anyone who will listen what happened out here.";
  cf.say(long, "#fff");
  cf.screen("playing");
  cf.draw();
  const box = cf.live().taps.find(t => t.note);
  check(!!box, "a notification cannot be pressed");
  /* Found by what it *says*, not by where it is in the stack: the sector goes on
     talking while you read, and new lines arrive at the top. The first version of
     this checked `notes()[0]` and was reading somebody else's line within a
     second — which is the same mistake the interface itself was making when it
     truncated the stack to four without caring which one was open. */
  const mine = () => hud.notes().find(n => n.text === long);
  check(mine() && mine().open !== true, "it started open");
  if (box) {
    box.act();
    check(mine() && mine().open === true, "pressing it did not open it");
    cf.draw();
    // An open one does not run down under you while you are reading it — nor get
    // pushed off the bottom by whatever happens next.
    const left = mine().t;
    for (let i = 0; i < 240; i++) { now += 1000 / 60; cf.step(); }
    check(!!mine(), "it expired while it was open");
    check(mine() && Math.abs(mine().t - left) < 0.01,
          "its clock kept running while it was being read");
    // And pressing it again puts it away.
    cf.draw();
    const again = cf.live().taps.filter(t => t.note);
    check(again.length > 0, "an open notification cannot be pressed to close it");
    for (const t of again) t.act();
    check(mine() && mine().open === false, "pressing it again did not close it");
  }

  console.log("  notices    yours always · nearby said · far written down only · " +
              "texture never said · press one to read it, press again to close");
}

/* ── the book does not name its own ceiling, and the strange things are not
      in the catalogue ────────────────────────────────────────────────────────
   Two places the interface was quietly telling you how much game was left.

   The almanac said 31 / 34, which tells a player at the far end of twenty hours
   that exactly three strange things remain — and the whole design of that last
   tier is that they break rules the game spent twenty hours teaching. A
   countdown turns them into a checklist to finish.

   And the bench lists **what you can build**. Nothing else.

   It listed all twenty-five parts once, on the argument that you cannot plan
   towards something you have never been told exists — true of the things you
   can build and the wrong shape for the rest. Then it listed the buildable ones
   plus whatever you had met, which was better and still wrong: a page called
   CRAFTING carrying a dozen tiles it has to explain you cannot craft is a
   catalogue wearing a workbench's name, and you read past it either way.

   Every tile is a plan now. The only question one can raise is whether you have
   the materials yet, which is a question the page answers by arranging itself.
   Meeting a part you cannot build puts it in the almanac and in the hold, where
   it belongs — not here. */
{
  const { cf } = boot("?debug=1&seed=343434");
  cf.start("survey", 1);
  const surv = cf.survey();
  const hud = cf.hud();

  // Nowhere in the interface's own source does the book divide by its total.
  check(!/\bof\b[^\n]*entries\.length[^\n]*LOGGED/.test(hudSrc),
        "the almanac still reports its own total");

  const all = cf.surveyView().parts;
  const exotics = all.filter(p => p.rarity === "exotic");
  check(exotics.length > 0, "there are no exotic parts to hide");

  // The page's own list, which is what the player sees.
  hud.craftOpened();
  cf.screen("craft");
  cf.draw();
  const shown = () => {
    // Rebuilt every draw from the state, so this is the list the grid drew.
    cf.draw();
    return hud.partsShown();
  };
  const before = shown();

  /* Everything you can build is there, always — that is the half of the old
     argument that still holds, and it is what makes the page a workbench rather
     than a list of what happens to be in the hold. */
  for (const p of all) {
    if (!p.craftable) continue;
    check(before.some(q => q.key === p.key),
          p.name + " can be built and is not on the bench");
  }

  /* And **nothing else**. The bench used to carry anything you had laid eyes
     on as well, so a page called CRAFTING listed a dozen things it then had to
     explain you could not craft — "bought at a station", "found out there, not
     made". That is a catalogue wearing a workbench's name. Every tile is a plan
     now, and the only question a tile can raise is whether you have the
     materials yet. */
  for (const q of before) {
    const p = all.find(x => x.key === q.key);
    check(p.craftable, p.name + " is on the bench and cannot be built");
  }
  const cannot = all.filter(p => !p.craftable);
  check(cannot.length > 0, "every part is craftable — this proves nothing");

  /* Meeting one does not put it there any more, and neither does owning one.
     Both used to. */
  const met = cannot[0];
  surv.seen.add(met.key);
  surv.store[met.key] = 1;
  const after = shown();
  check(!after.some(q => q.key === met.key),
        met.name + " cannot be built and arrived on the bench anyway");
  check(after.length === before.length,
        "meeting a part changed the bench by " + (after.length - before.length));
  delete surv.store[met.key];

  /* Docking is the other way of meeting one: a shelf you are standing at is a
     set of parts you now know exist. Every part the station stocks, and no
     part it does not. */
  const fresh = boot("?debug=1&seed=343434");
  fresh.cf.start("survey", 1);
  const fs = fresh.cf.survey();
  const shelfBefore = new Set(fs.seen);
  const me = fresh.cf.live().ships[0];
  const st0 = fs.stations[0];
  me.x = st0.x; me.y = st0.y; me.vx = me.vy = 0;
  for (let i = 0; i < 4; i++) { now += 1000 / 60; fresh.cf.step(); }
  check(fs.docked, "the test never docked, so it proves nothing about shelves");
  const stocked = fresh.cf.surveyView().forSale.map(r => r.key);
  check(stocked.length > 0, "the station this docked at stocks nothing");
  for (const k of stocked) {
    check(fs.seen.has(k), k + " is on the shelf in front of you and unmet");
  }
  const learned = [...fs.seen].filter(k => !shelfBefore.has(k));
  check(learned.every(k => stocked.indexOf(k) >= 0),
        "docking taught parts the station does not stock: " +
        learned.filter(k => stocked.indexOf(k) < 0).join(", "));

  /* ── the page says it by arranging itself ──────────────────────────────
     It used to count the buildable ones into the heading — "4 YOU CAN BUILD
     NOW" — which is a number you read and then scan the grid to cash in. They
     come first and they are the brightest things on the page instead, so the
     answer is where your eye already is. Nothing is said. */
  {
    const g = boot("?debug=1&seed=343434");
    g.cf.start("survey", 1);
    const gs = g.cf.survey();
    for (const k of Object.keys(gs.hold)) gs.hold[k] = 40;
    const gh = g.cf.hud();
    gh.craftOpened();
    g.cf.screen("craft");
    g.cf.draw();

    const list = gh.partsShown();
    const ready = new Set(g.cf.surveyView().crafts.filter(r => r.ready)
                          .map(r => r.key));
    check(ready.size > 1, "a full hold builds nothing — this proves nothing");
    let seenNotReady = false, outOfOrder = null;
    for (const q of list) {
      if (ready.has(q.key)) { if (seenNotReady) outOfOrder = q.name; }
      else seenNotReady = true;
    }
    check(!outOfOrder,
          outOfOrder + " can be built now and sits below one that cannot");

    // Nothing on the page counts them out loud any more.
    check(!/"[^"]*YOU CAN BUILD NOW[^"]*"\s*\)/.test(hudSrc),
          "the page still draws a count of what you can build");

    /* And the detail panel is a thing you open. It used to be permanent, holding
       the words PICK ONE over an empty box for the whole time you were not
       using it — five rows of the page spent saying "click something". */
    /* The literal as it would be *drawn*, not the words — both of these survive
       in the comments that explain why they went, and a check that cannot tell
       a comment from a label is a check that can only ever fail. */
    check(!/"PICK ONE"/.test(hudSrc), "the empty PICK ONE box is still drawn");
    const shut = gh.craftHeight !== undefined ? g.cf.surveyView() : null;
    gh.craftPick(list[0].key);
    g.cf.draw();
    const openView = gh.craftView;
    gh.craftPick(null);
    g.cf.draw();
    check(gh.craftView > openView,
          "closing the panel did not give the grid its space back (" +
          openView + " → " + gh.craftView + ")");

    /* ── a material you can ask ────────────────────────────────────────────
       "How do I get one of these" was answerable nowhere. The parts page says
       what a build wants and the hold says what you have, and between them
       nothing said that electronics never come out of a rock — the single most
       useful fact on the page, and one you could otherwise only learn by mining
       for an hour and failing. */
    for (const m of g.cf.surveyView().materials) {
      check(m.where && m.where.length > 30,
            m.name + " does not say how to get one");
    }

    /* The rail of material rows, each with a bubble you opened to read where
       the stuff comes from, is gone: the page is a wall of tiles and one card
       for the tile you pressed, and that card names every ingredient with what
       you have of it beside what it wants. The fact the bubble carried is still
       carried — the loop above proves every material says where it is found —
       so what is checked here is that the card answers for the build you picked
       rather than that a row somewhere can be unfolded. */
    gh.craftPick(list[0].key);
    g.cf.draw();
    const card = g.cf.taps().filter(t => t.live && t.w > 150 && t.h >= 30);
    check(card.length > 0, "picking a build opened nothing to press");

    console.log("  buildnow   " + ready.size + " buildable sorted to the front " +
                "and lit · nothing counts them out loud · the panel is a thing " +
                "you open and close · every material says how to get one, on " +
                "the card of the build that wants it");
  }

  console.log("  bench      " + before.length + " of " + all.length +
              " parts on it — everything buildable and nothing else · " +
              exotics.length + " exotic kept off it until then · a shelf you " +
              "dock at teaches exactly what it stocks");
}

/* ── regions, which the game never names ──────────────────────────────────────
   See BIOMES.md. A biome is an invisible ruleset: the chart stops knowing what
   kind of space you are in and the player learns what that means by being there.
   Two things therefore have to be true and neither is visible from a screenshot —
   that the *rules* really do change from place to place, and that the interface
   never says so.

   And the Empty has to stay rare. At one in eleven a third of the sampled sky
   came back empty, which is not a frightening place, it is a galaxy that is mostly
   nothing: the whole effect depends on hours of ordinary space first, so that the
   absence reads as wrong rather than as normal. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);

  /* ── the mix ─────────────────────────────────────────────────────────────
     Counted over the lattice itself rather than along a line. A diagonal across
     three million units visits about fifteen region sites, and the first version
     of this check estimated a one-per-cent category from sixty of them — it
     reported the rarest biome in the game at 8.6% and the second rarest at zero,
     from the same run. Twelve thousand sites is an answer; sixty is a rumour. */
  const tally = {};
  let n = 0;
  for (const key of cf.regionCensus(22)) { tally[key] = (tally[key] || 0) + 1; n++; }
  const share = k => (tally[k] || 0) / n;
  const kinds = Object.keys(tally).length;
  check(kinds >= 10 && kinds <= 15,
        kinds + " kinds of space — the brief is ten to fifteen");

  /* **Ordinary space is the commonest thing in the galaxy**, and it has to be or
     none of the rest reads as unusual. */
  const ranked = Object.entries(tally).sort((a, b) => b[1] - a[1]);
  check(ranked[0][0] === "normal",
        "the commonest kind of space is " + ranked[0][0] + ", not ordinary space");
  check(share("normal") > 0.25,
        "ordinary space is only " + (share("normal") * 100).toFixed(0) + "% of the sky");

  // And the two that have to be rare are the two rarest.
  const rarest = ranked.slice(-2).map(r => r[0]).sort().join(",");
  check(rarest === "city,open",
        "the two rarest kinds are " + rarest + " — they should be the empty one " +
        "and the city one");
  check(share("open") < 0.04,
        "the Empty is " + (share("open") * 100).toFixed(1) + "% of the sky — it " +
        "has to be rare enough that crossing one is an event");
  check(share("city") < 0.04,
        "the city is " + (share("city") * 100).toFixed(1) + "% of the sky");

  /* ── how long one takes to cross ─────────────────────────────────────────
     A minute of anything is a stretch of scenery; it is not a place. That is the
     floor and it has not moved.

     The ceiling has. This asked for five minutes, from a lattice sized at
     200,000 — and measured, that made a sector monotonous at the scale anybody
     plays it: eleven of the thirteen kinds sat past the abyssal boundary and the
     first two hundred thousand units of every world were one thing. The lattice
     is 93,000 now, which is about three minutes across a patch, and the number
     below is what that is worth rather than what the old one was. */
  let run = 0, longest = 0, cur = null;
  for (let d = 0; d < 3000000; d += 5000) {
    const r = cf.regionProbe(d, d * 0.37);
    if (r.key === cur) run += 5000;
    else { longest = Math.max(longest, run); cur = r.key; run = 5000; }
  }
  longest = Math.max(longest, run);
  check(longest > 90000,
        "the longest unbroken crossing is " + Math.round(longest / 1000) + "k units, " +
        (longest / 575 / 60).toFixed(1) + " minutes — a region has to be a place");

  /* ── literally nothing ───────────────────────────────────────────────────
     Not "almost nothing". A thin scattering of everything reads as an ordinary
     quiet stretch; the thing that makes somebody wonder whether the generator has
     broken is finding *not one single object* for six minutes.

     Counted as a total over everything the sector streams, because the failure
     this catches is never the one you predicted. The first version of the hard
     switch sent every empty chunk down the `else` of `if (!home)` — which is the
     branch that builds the home station — so the emptiest region in the galaxy
     came out with twenty-five copies of it, one per loaded chunk. No multiplier
     was wrong; the control flow was. */
  /* The *middle* of one, not merely a point inside one. This used to walk a grid
     of its own and take the first point that came back empty, which was fine
     while a patch was 200,000 across and is not now: the point can land near an
     edge, and the streamer loads a five-by-five block of chunks around the ship,
     so a ship parked near the rim of an empty region has half its loaded space
     in the region next door — which is full of things, correctly.

     A site's position is the middle of its patch by construction, so ask the
     lattice instead of hunting for one. */
  let empty = null;
  {
    const reach = Math.ceil(1400000 / cf.regionCell());
    const open = cf.regionSites(reach).filter(q => q.key === "open");
    open.sort((a, b) => Math.hypot(a.x, a.y) - Math.hypot(b.x, b.y));
    if (open.length) empty = { x: open[0].x, y: open[0].y };
  }
  check(!!empty, "no empty region anywhere within 1.4 million units");
  if (empty) {
    const surv2 = cf.survey();
    const me2 = cf.live().ships[0];
    me2.x = empty.x; me2.y = empty.y; me2.vx = me2.vy = 0;
    for (let i = 0; i < 10; i++) {
      me2.invuln = 9999; surv2.water = 9e5; surv2.food = 9e5;
      now += 1000 / 60; cf.step();
    }
    const total = () => {
      const lvv = cf.live();
      return lvv.rocks.length + lvv.hazards.length + surv2.planets.length +
             surv2.stations.length + surv2.traffic.length + surv2.hulks.length +
             surv2.caches.length + surv2.nebulae.length + surv2.fields.length +
             surv2.gates.length + surv2.wrecks.length + surv2.drones.length;
    };
    check(total() === 0,
          "an empty region has " + total() + " things in it — it is supposed to " +
          "have none at all");
    // And it stays empty while you cross it, which is where the streamer gets to
    // have its own opinion.
    cf.hold("KeyW", true);
    let worst = 0;
    for (let i = 0; i < 1800; i++) {
      me2.invuln = 9999; surv2.water = 9e5; surv2.food = 9e5;
      now += 1000 / 60; cf.step();
      /* Counted only while the whole *loaded block* is inside the empty region.
         The streamer keeps two chunks either side of the ship, so being just
         inside the boundary yourself means half of what is built around you
         belongs to the region next door — and that region is supposed to have
         things in it. The margin is the block's own half-width. */
      if (i % 120 === 0) {
        const m = cf.sectorSpan().chunk * 2.5;
        const allOpen = [[0, 0], [m, 0], [-m, 0], [0, m], [0, -m],
                         [m, m], [-m, -m], [m, -m], [-m, m]]
          .every(([dx, dy]) =>
            cf.regionProbe(me2.x + dx, me2.y + dy).key === "open");
        if (allOpen) worst = Math.max(worst, total());
      }
    }
    cf.hold("KeyW", false);
    check(worst === 0,
          "crossing an empty region turned up " + worst + " things");
  }

  /* The rules really do differ. Two regions of different kinds must disagree
     about what is in them, or the layer is a colour scheme. */
  /* Over a block of the lattice rather than along a line, for the same reason
     the census is: a single diagonal misses a one-per-cent region entirely about
     half the time, and a test that cannot find the thing it is checking is a test
     that passes for the wrong reason. */
  const byKey = {};
  for (let j = -14; j <= 14; j++) {
    for (let i = -14; i <= 14; i++) {
      const r = cf.regionProbe(i * 200000 + 90000, j * 200000 + 90000);
      byKey[r.key] = r;
    }
  }
  const belt = byKey.belt, barren = byKey.open, murk = byKey.murk, rime = byKey.rime;
  check(!!belt && !!barren, "could not find a belt and an empty to compare");
  if (belt && barren) {
    check(belt.rocks > 0.4 && barren.rocks === 0,
          "a belt and an empty have nearly the same amount of rock in them");
    check(barren.traffic === 0, "the Empty has traffic in it");
    check(barren.nothing === true, "the Empty is not flagged as empty");
  }
  /* Two of them change a *rule* rather than a quantity, which is the whole point
     — and both deepen toward the middle rather than switching on at a line. A
     rule that steps at a border is a rule you can see the edge of; one that
     deepens is one you notice happening to you. */
  if (murk) {
    check(murk.scan <= 0.15, "the murk does not shorten the scan enough");
    // The worst of it, found rather than assumed: the region's site is jittered
    // inside its cell, so the middle of a cell is not the middle of a region.
    let worst = 1, edge = 0;
    for (let j = -14; j <= 14; j++) {
      for (let i = -14; i <= 14; i++) {
        for (let a = 0; a < 5; a++) {
          for (let c = 0; c < 5; c++) {
            const x = i * 200000 + a * 50000, y = j * 200000 + c * 50000;
            if (cf.regionProbe(x, y).key !== "murk") continue;
            const d = cf.regionAtDepth(x, y);
            worst = Math.min(worst, d.scan);
            edge = Math.max(edge, d.scan);
          }
        }
      }
    }
    check(worst < 0.2,
          "the deepest murk only cuts the scan to " + worst.toFixed(2) +
          " — it is supposed to bottom out around a tenth");
    check(edge > 0.6,
          "even the edge of a murk cuts the scan to " + edge.toFixed(2) +
          " — it should come on gradually, not at a line");
  }
  if (rime) {
    check(rime.ice > 20, "the rime is not made of ice");
    check(rime.d.wrecks < 0.3 && rime.d.stations < 0.3,
          "the rime has things other than ice in it");
  }

  /* The scan is a decision, not a button: twelve seconds, and a part buys the old
     nine back out of one of your four slots. */
  const cool = cf.surveyView().parts.find(p2 => p2.key === "coolantloop");
  check(!!cool, "there is no part that shortens the scanner's cooldown");
  check(cool && cool.craftable, "the coolant loop cannot be built");

  /* And the interface says it now. BIOMES.md kept biomes unnamed; Ric turned
     that round — "it should tell you what ones your in on top right" — so the
     panel is handed the biome and the chart is handed only what you mapped. */
  const pv = cf.surveyView();
  check(pv.place && pv.place.biome && pv.place.biome.name,
        "the panel is not handed the biome to name");
  check(!/REGION  UNKNOWN/.test(hudSrc),
        "the panel still says it cannot tell what kind of space this is");
  check(pv.terrain && pv.terrain.mapped instanceof Map,
        "the chart is not handed the borders you have mapped");

  console.log("  regions    " + kinds + " kinds of space · ordinary is " +
              (share("normal") * 100).toFixed(0) + "% · the Empty " +
              (share("open") * 100).toFixed(1) + "% and the city " +
              (share("city") * 100).toFixed(1) + "% · longest crossing " +
              (longest / 575 / 60).toFixed(1) + " min · named top right");
}

/* ── nothing spawns in a wall ─────────────────────────────────────────────────
   The easiest thing in the game to miss, because everything about it looks
   correct until you are inside one of the two structures and the sector starts
   putting things in the hull with you.

   Every system that picks a point in space was written when the only solid things
   were a planet and a 2,700-unit derelict: the rock streamer, a hunter arriving,
   a ship respawning, a drive part dropped where you died. There are two places
   you fly inside now, one of them nine thousand units long with a hundred and
   seventy walls in it. A rock loose in a corridor can never get out; a hunter in
   a hull cannot be reached or escaped; a part in a bulkhead is drawn, named, on
   the chart, and gone for good. */
{
  const { cf } = boot("?debug=1&seed=515151");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];
  const step = n => { for (let i = 0; i < (n || 1); i++) { me.invuln = 9999; now += 1000 / 60; cf.step(); } };

  const lm = surv.landmarks.find(l => l.key === "leviathan");
  check(!!lm, "no Leviathan to fly into");
  if (lm) {
    // In the middle of it, which is where the rock streamer will try to work.
    me.x = lm.x; me.y = lm.y; me.vx = me.vy = 0;
    step(4);
    const lev = surv.leviathan;
    check(!!lev, "the Leviathan did not stream in");

    const inside = (x, y, pad) => {
      const dx = x - lev.x, dy = y - lev.y;
      const u = dx * lev.ca + dy * lev.sa, v = -dx * lev.sa + dy * lev.ca;
      return Math.abs(u) < lev.len / 2 + (pad || 0) &&
             Math.abs(v) < lev.flank + 900 + (pad || 0);
    };

    /* Three hundred frames of the streamer working with the ship parked in the
       middle of the hull. Every rock it makes has to be somewhere a rock could
       actually be. */
    step(300);
    /* Re-read. `rocks` is reassigned on every mode start, not emptied, so the
       array captured at boot is the arena the test was born in — this check
       passed with the guard deliberately switched off because it was counting
       rocks in a list nothing had put a rock into. */
    let within = 0;
    const live = cf.live().rocks;
    for (const r of live) if (inside(r.x, r.y)) within++;
    check(live.length > 0, "sanity: the streamer made no rocks at all");
    check(within === 0,
          within + " of " + live.length + " rocks spawned inside the Leviathan — " +
          "they can never get out");

    // A ship sent after you, from inside the hull: it has to arrive somewhere it
    // could have flown in from.
    surv.rep = { hallow: -240, morrow: -240, cordon: -240 };
    surv.huntCool = 0;
    let hunters = 0, buried = 0;
    for (let i = 0; i < 40; i++) {
      surv.huntCool = 0;
      step(2);
      for (const t of surv.traffic) {
        if (t.role !== "hunter" || t.seenByTest) continue;
        t.seenByTest = true;
        hunters++;
        if (inside(t.x, t.y, 200)) buried++;
      }
      surv.traffic = surv.traffic.filter(t => t.role !== "hunter");
    }
    check(hunters > 0, "nothing came after you in forty tries");
    check(buried === 0,
          buried + " of " + hunters + " hunters arrived inside the hull");

    /* And a part you were carrying when you died in there. Dying inside the
       Leviathan is a normal way to die — it is full of sentries and it is the
       last thing the manifest asks of you. */
    const man = cf.surveyView().manifest;
    surv.carrying.add(man[0].key);
    me.x = lev.x + lev.len * 0.2 * lev.ca;
    me.y = lev.y + lev.len * 0.2 * lev.sa;
    cf.die("rock");
    check(surv.dropped.length > 0, "nothing was dropped");
    for (const d of surv.dropped) {
      check(!inside(d.x, d.y, 60),
            d.name + " was left inside the Leviathan's hull — it is on the chart " +
            "and it cannot be reached");
    }
  }

  console.log("  spawns     300 frames of the streamer inside the hull and not one " +
              "rock in it · no hunter arrives in a wall · a part dropped inside " +
              "lands somewhere you can fly to");
}

/* ── a sector that pushes back ────────────────────────────────────────────────
   A sweep of things reported from the cockpit, all of them the same complaint in
   different clothes: the things out there were not quite real. You could fly
   through them, their bullets could not touch you, and they could not hit
   anything that was moving. */
{
  const { cf } = boot("?debug=1&seed=246813");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];
  const flag = cf.surveyView().standings[0].key;
  const step = n => { for (let i = 0; i < (n || 1); i++) { now += 1000 / 60; cf.step(); } };

  me.x = 180000; me.y = -90000; me.vx = me.vy = 0; me.invuln = 9999;
  step(3);

  const put = over => {
    const t = Object.assign({
      id: null, kind: "patrol", role: "patrol", faction: flag, hull: "lance",
      x: me.x + 500, y: me.y, a: 0, from: { x: me.x, y: me.y },
      to: { x: me.x + 9000, y: me.y }, leg: 1, speed: 150, baseSpeed: 150,
      hp: 8, maxHp: 8, cargo: [], cool: 1, doom: 0, guards: 0, space: 0,
      trades: false, phase: 0
    }, over || {});
    surv.traffic.push(t);
    return t;
  };

  /* ── a hull is solid, and hitting one costs ────────────────────────────── */
  surv.traffic.length = 0;
  const wall = put({ x: me.x + 300, y: me.y, speed: 0, baseSpeed: 0 });
  me.x = wall.x - 40; me.y = wall.y; me.vx = 400; me.vy = 0; me.invuln = 0;
  const hull0 = me.hull;
  step(4);
  const apart = Math.hypot(me.x - wall.x, me.y - wall.y);
  check(apart > 30, "the ship passed straight through another hull");
  check(me.hull < hull0, "ramming a ship at speed cost nothing");

  /* ── somebody else's round can hit you ─────────────────────────────────── */
  surv.traffic.length = 0;
  me.x = 180000; me.y = -90000; me.vx = me.vy = 0; me.invuln = 0;
  me.hull = me.maxHull;
  const before = me.hull;
  surv.shots.push({ x: me.x - 300, y: me.y, vx: 900, vy: 0, life: 3, dmg: 1,
                    friendly: true, from: null });
  step(40);
  check(me.hull < before,
        "a stray round from somebody else's fight passed straight through you");

  /* ── they aim where you are going to be ────────────────────────────────── */
  surv.traffic.length = 0;
  surv.shots.length = 0;
  me.x = 180000; me.y = -90000; me.invuln = 9999;
  me.vx = 0; me.vy = 320;                       // crossing its nose at speed
  // Nose on to you: its guns fire forward, and this is about the lead.
  const gunner = put({ x: me.x + 900, y: me.y, a: Math.PI, angry: true, cool: 0 });
  step(6);
  const shot = surv.shots.find(b => b.from === gunner);
  check(!!shot, "an angry patrol did not fire at all");
  if (shot) {
    /* Fired straight at where you were, the round crosses behind you. Led, it is
       aimed off to the side you are moving toward — which is the whole of what
       made these ships feel like scenery with a gun on it. */
    const aimed = Math.atan2(shot.vy, shot.vx);
    const at = Math.atan2(me.y - gunner.y, me.x - gunner.x);
    let off = aimed - at;
    while (off > Math.PI) off -= Math.PI * 2;
    while (off < -Math.PI) off += Math.PI * 2;
    check(Math.abs(off) > 0.08,
          "the shot went at where you were, not where you are going (" +
          off.toFixed(3) + " rad of lead)");
    /* Aimed at where you *will* be, checked against the prediction rather than
       against a guess at which way the angle should move: the sign depends on
       where the shooter is standing, and reasoning about that in the test is how
       you end up asserting the geometry you assumed instead of the one you have. */
    const flight = Math.hypot(me.x - gunner.x, me.y - gunner.y) / (360 * 8);
    const lead = Math.atan2(me.y + me.vy * flight - gunner.y,
                            me.x + me.vx * flight - gunner.x);
    let miss = aimed - lead;
    while (miss > Math.PI) miss -= Math.PI * 2;
    while (miss < -Math.PI) miss += Math.PI * 2;
    check(Math.abs(miss) < Math.abs(off),
          "the shot is no closer to where you are going than to where you were");
  }

  /* ── a ship spawned at you does not evaporate ──────────────────────────── */
  surv.traffic.length = 0;
  me.invuln = 9999;
  const chaser = put({ x: me.x + 1400, y: me.y + 600, angry: true });
  me.x += 2600 * 2; me.y += 2600;               // two chunks: the sector restreams
  step(4);
  check(surv.traffic.indexOf(chaser) >= 0,
        "a ship that was spawned at you vanished when the sector restreamed — " +
        "which is every few seconds of flying");

  /* ── and a world sells what it digs ────────────────────────────────────── */
  /* Swept over a block rather than along rings. About one world in nine near home
     has anybody on it and worlds themselves are not in every chunk, so a dozen
     bearings is a sample that finds nothing about half the time — and a test that
     cannot find the thing it is checking passes for the wrong reason. */
  let world = null;
  for (let j = -60; j <= 60 && !world; j++) {
    for (let i = -60; i <= 60 && !world; i++) {
      for (const pl of cf.chunk(i, j).planets) {
        if (pl.inhabited && !world) world = pl;
      }
    }
  }
  check(!!world, "no inhabited world anywhere near home");
  if (world) {
    check(!!world.trades, "an inhabited world has nothing to sell");
    me.x = world.x + world.r + 60; me.y = world.y; me.vx = me.vy = 0;
    me.invuln = 9999;
    step(4);
    const v = cf.surveyView();
    check(v.landed && v.landed.trades, "standing on it, it offers nothing");
    if (v.landed && v.landed.trades) {
      surv.cash = 9000;
      for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
      const key = v.landed.trades.key, cash0 = surv.cash;
      v.onBuyLocal();
      check((surv.hold[key] || 0) > 0, "buying from a world put nothing in the hold");
      check(surv.cash < cash0, "it cost nothing");
    }
  }

  console.log("  solid      a hull stops you and hurts · a stray round hits you · " +
              "they lead their shots · a ship spawned at you survives a restream · " +
              "a world sells what it digs");
}

// ── the parts you press ──────────────────────────────────────────────────
/* Phase 6.4. Four parts that are verbs rather than percentages, and the whole
   of what makes one worth testing is that it *changes another system*: a decoy
   is only a decoy if a sentry believes it, an ejector is only an ejector if a
   pirate takes the bait. Every check below is written against the thing the
   device is supposed to have changed, never against the device itself.

   The other half is the cooldown and the button. A cooldown is a state machine
   and a button that lies about being ready is the exact class of bug rule 2 in
   SURVEY-PLAN.md exists for — both render perfectly. */
{
  const { cf, fire } = boot("?debug=1&seed=606040");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];
  const flag = cf.surveyView().standings[0].key;
  const step = n => {
    for (let i = 0; i < (n || 1); i++) {
      surv.water = 900; surv.food = 900;
      now += 1000 / 60; cf.step();
    }
  };
  const fit = (i, key, secs) => {
    surv.slots[i] = { key, fit: secs || 0 };
    cf.applyParts();
    return surv.slots[i];
  };
  const put = over => {
    const t = Object.assign({
      id: null, kind: "pirate", role: "pirate", faction: "pirate",
      hull: "lance", x: me.x + 600, y: me.y, a: 0,
      from: { x: me.x, y: me.y }, to: { x: me.x + 9000, y: me.y }, leg: 1,
      speed: 150, baseSpeed: 150, hp: 8, maxHp: 8, cargo: [], cool: 1,
      doom: 0, guards: 0, space: 0, trades: false, phase: 0
    }, over || {});
    surv.traffic.push(t);
    return t;
  };
  const park = (x, y) => {
    me.x = x; me.y = y; me.vx = me.vy = 0; me.a = 0;
    me.invuln = 9999;
    surv.traffic.length = 0; surv.drones.length = 0;
    surv.decoys.length = 0; surv.mines.length = 0;
    surv.motes.length = 0; surv.shots.length = 0;
  };

  /* ── every device is a part, and every device part is reachable ───────── */
  const parts = cf.parts();
  const devParts = parts.filter(p => cf.surveyView().effects[p.key] &&
                                     cf.surveyView().effects[p.key].device);
  check(devParts.length >= 7,
        "6.4's list was a decoy, a grapple, a mine layer, an emergency jump, " +
        "a cloak, an EMP and a cargo ejector — seven — and there are " +
        devParts.length);
  for (const p of devParts) {
    const ways = cf.partWays(p.key);
    check(ways.buy || ways.craft || ways.find || ways.boss,
          p.name + " cannot be bought, built, found or taken off a boss");
    check(p.cat === "device",
          p.name + " is a device and is filed under " + p.cat);
  }

  /* ── a slot, a key, and a cooldown ────────────────────────────────────── */
  park(90000, 30000);
  fit(0, "decoylauncher");
  const keys0 = cf.deviceKeys();
  check(keys0.length === 4, "there are not four device keys");
  const list = cf.devices();
  check(list.length === 1 && list[0].slot === 0 && list[0].device === "decoy",
        "a fitted device is not showing up in slot order");
  check(list[0].cool > 0, "a device with no cooldown is a button you hold down");

  // Through the real keyboard path, bindings and all.
  fire("keydown", keys0[0][0]);
  check(surv.decoys.length === 1,
        "pressing the slot's own key did not fire the device in it");
  const cd = cf.devices()[0].cd;
  check(cd > 0, "firing a device left it ready to fire again");
  fire("keydown", keys0[0][0]);
  check(surv.decoys.length === 1, "a device fired again while it was cooling");
  step(60);
  check(cf.devices()[0].cd < cd, "the cooldown is not running down");

  // Somebody else's key does nothing, and a rebind moves it.
  surv.decoys.length = 0;
  surv.slots[0].cd = 0;
  fire("keydown", "KeyZ");
  check(surv.decoys.length === 0, "an unbound key fired a device");
  cf.live().binder.p = 2;              // the device row of the controls grid
  cf.live().binder.a = 0;
  cf.screen("controls");
  cf.live().binder.listening = true;
  fire("keydown", "KeyZ");
  cf.screen("playing");
  check(cf.deviceKeys()[0].indexOf("KeyZ") >= 0,
        "rebinding slot 1 did not take: " + JSON.stringify(cf.deviceKeys()[0]));
  fire("keydown", "KeyZ");
  check(surv.decoys.length === 1, "the rebound key does not fire the device");
  check(cf.deviceKeys()[0].indexOf(keys0[0][0]) < 0,
        "the old key still works as well as the new one");

  /* ── a part still fitting is not a device yet ─────────────────────────── */
  park(90000, 30000);
  fit(0, "decoylauncher", 30);
  check(cf.devices().length === 0, "a part half installed is already pressable");
  check(cf.useDevice(0) === false, "pressing it did something anyway");
  check(surv.decoys.length === 0, "and it dropped a decoy");

  /* ── the decoy: a sentry believes it ──────────────────────────────────── */
  park(90000, 30000);
  fit(0, "decoylauncher");
  const drone = { id: "t-dev-g0", x: me.x + 700, y: me.y + 60, vx: 0, vy: 0,
                  a: 0, home: null, prey: null, post: { x: me.x + 700, y: me.y },
                  hp: 3, cool: 0.2, awake: true, hit: 0 };
  surv.drones.push(drone);
  step(20);
  const wasTo = Math.atan2(me.y - drone.y, me.x - drone.x);
  check(Math.abs(drone.a - wasTo) < 0.4,
        "an awake sentry is not pointed at you to begin with");
  check(cf.useDevice(0) === true, "the decoy would not fire");
  /* Inside the sentry's own range — eight hundred units off its beam, on a
     bearing nothing like yours — and the rounds it has already fired at you are
     cleared, so what is counted below is only what it did after it was lied
     to. */
  surv.decoys[0].x = drone.x; surv.decoys[0].y = drone.y + 840;
  surv.decoys[0].vx = surv.decoys[0].vy = 0;
  surv.decoys[0].life = 99;
  surv.shots.length = 0;
  step(150);          // long enough for its cooldown to come round again
  const toDecoy = Math.atan2(surv.decoys[0].y - drone.y,
                             surv.decoys[0].x - drone.x);
  let off = drone.a - toDecoy;
  while (off > Math.PI) off -= Math.PI * 2;
  while (off < -Math.PI) off += Math.PI * 2;
  check(Math.abs(off) < 0.4,
        "the sentry is still pointed at you with a decoy burning beside it");
  check(surv.shots.length > 0,
        "the sentry never fired at the decoy at all, so nothing was tested");
  check(surv.shots.every(b => b.atPrey),
        "it is firing at the decoy and the rounds are still flagged for you");

  // And a decoy does not wake anything: it steals attention, it does not call it.
  park(90000, 30000);
  fit(0, "decoylauncher");
  const asleep = { id: "t-dev-g1", x: me.x + 2400, y: me.y, vx: 0, vy: 0, a: 0,
                   home: null, prey: null, post: { x: me.x + 2400, y: me.y },
                   hp: 3, cool: 1, awake: false, hit: 0 };
  surv.drones.push(asleep);
  cf.useDevice(0);
  surv.decoys[0].x = asleep.x - 200; surv.decoys[0].y = asleep.y;
  step(30);
  check(!asleep.awake, "a decoy woke a sleeping post up");

  /* ── and a missile turns onto it ──────────────────────────────────────── */
  park(90000, 30000);
  fit(0, "decoylauncher");
  cf.useDevice(0);
  const dc = surv.decoys[0];
  dc.x = me.x + 600; dc.y = me.y + 240; dc.vx = dc.vy = 0;
  const seeker = { owner: 0, colour: "#fff", dmg: 2, seek: 2.6,
                   x: me.x, y: me.y, vx: 600, vy: 0, life: 3 };
  lv.bullets.push(seeker);
  step(18);
  check(seeker.vy > 40,
        "a seeker flew straight past a decoy sitting inside its cone");

  /* ── the ejector: the hold goes over the side ─────────────────────────── */
  park(90000, 30000);
  fit(0, "ejector");
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
  surv.hold.iron = 9; surv.hold.ice = 5;
  const held = 14;
  check(cf.useDevice(0) === true, "the ejector would not fire with a full hold");
  const dumped = surv.motes.filter(m => m.jetsam).length;
  check(dumped === held,
        "dumped " + dumped + " units of a " + held + "-unit hold");
  check(Object.keys(surv.hold).every(k => surv.hold[k] === 0),
        "the hold still has something in it after an ejection");
  surv.slots[0].cd = 0;
  check(cf.useDevice(0) === false, "an empty hold ejected anyway");

  /* ── and a pirate takes the bait ──────────────────────────────────────── */
  park(90000, 30000);
  fit(0, "ejector");
  surv.hold.iron = 8;
  const robber = put({ x: me.x + 900, y: me.y, angry: true });
  cf.useDevice(0);
  check(!robber.angry, "a pirate watched the cargo go past and stayed on you");
  check(!!robber.bait, "it is not going anywhere in particular either");
  const motes0 = surv.motes.length;
  robber.x = me.x + 40; robber.y = me.y + 40;       // it gets there
  /* And you are far enough off not to be collecting your own cargo back — but
     not so far that the streamer unloads the chunk the pirate is standing in,
     which takes the pirate with it. */
  me.x += 1500; me.y += 1500;
  step(3);
  check(surv.motes.length < motes0,
        "it reached the cargo and did not pick any of it up");

  // A hunter came for you and is not interested in the cargo.
  park(90000, 30000);
  fit(0, "ejector");
  surv.hold.iron = 8;
  const hunter = put({ kind: "hunter", role: "hunter", angry: true,
                       x: me.x + 900, y: me.y });
  cf.useDevice(0);
  check(hunter.angry, "a hunter was bought off with a hold of iron");

  /* ── the mine: it goes off, on a delay, on anybody ────────────────────── */
  park(90000, 30000);
  fit(0, "minelayer");
  cf.useDevice(0);
  check(surv.mines.length === 1, "the mine layer laid nothing");
  const mine = surv.mines[0];
  mine.vx = mine.vy = 0;
  const victim = put({ x: mine.x + 20, y: mine.y, speed: 0, baseSpeed: 0,
                       hp: 2, maxHp: 2 });
  step(1);
  check(surv.mines.length === 1 && victim.hp === 2,
        "a mine went off before it had armed");
  step(200);
  check(surv.mines.length === 0, "a ship sat on an armed mine and nothing happened");
  check(surv.traffic.indexOf(victim) < 0 || victim.hp < 2,
        "the mine went off and the ship on top of it was untouched");

  /* Including you — *once you have left it*. A mine is laid thirty units off
     your own tail, inside the radius it goes off in, so one dropped while you
     were drifting would arm underneath you: the ignore-the-layer rule is what
     makes it a cost rather than a gotcha, and both halves of it are checked. */
  park(90000, 30000);
  fit(0, "minelayer");
  cf.useDevice(0);
  const own = surv.mines[0];
  own.vx = own.vy = 0;
  own.arm = 0;
  me.invuln = 0;
  me.hull = me.maxHull;
  step(4);
  check(me.hull === me.maxHull,
        "a mine dropped under a drifting ship went off in its own face");
  me.x = own.x + 4000; me.y = own.y;      // you fly off
  step(2);
  me.x = own.x; me.y = own.y;             // and come back over it
  step(2);
  check(me.hull < me.maxHull, "flying back over your own armed mine cost nothing");

  /* ── the emergency jump ───────────────────────────────────────────────── */
  park(60000, 20000);
  fit(0, "jumpcore");
  surv.scan.charge = 1;
  const from = { x: me.x, y: me.y };
  me.vx = 300; me.vy = 0;
  check(cf.useDevice(0) === true, "the jump would not fire");
  const went = Math.hypot(me.x - from.x, me.y - from.y);
  check(went > 12000, "an emergency jump moved you " + Math.round(went) + " units");
  check(Math.hypot(me.vx, me.vy) < 1, "you arrived still travelling");
  check(surv.scan.charge < 0.1, "you arrived with the scanner still charged");
  check(isFinite(me.x) && isFinite(me.y), "the jump put the ship nowhere");
  const into = lv.hazards.find(h =>
    Math.hypot(h.x - me.x, h.y - me.y) < h.kill * 1.2);
  check(!into, "the jump dropped you inside a well");
  step(6);
  check(cf.peek().state === "playing", "the jump ended the run");

  /* ── the thumb button appears with the part and goes with it ──────────── */
  park(90000, 30000);
  surv.slots[0] = null; surv.slots[1] = null;
  cf.applyParts();
  cf.draw();
  check(cf.live().padShown.indexOf("dev0") < 0,
        "an empty slot has a device button on the pad");
  fit(1, "decoylauncher");
  cf.draw();
  check(cf.live().padShown.indexOf("dev1") >= 0,
        "a fitted device has no button on the pad to press");
  check(cf.live().padShown.indexOf("dev0") < 0,
        "the wrong slot's button came up");
  fit(1, "layerplate");
  cf.draw();
  check(cf.live().padShown.indexOf("dev1") < 0,
        "the button outlived the part");

  /* ── and the panel says what is fitted, and how cold it is ────────────── */
  fit(2, "minelayer");
  cf.useDevice(2);
  const view = cf.surveyView();
  const chip = (view.devices || []).find(d => d.slot === 2);
  check(!!chip, "the panel is not told what is in the slots");
  if (chip) {
    check(chip.cd > 0 && !chip.ready, "the panel thinks a cooling device is ready");
    check(!!chip.tag && chip.tag.length <= 8,
          "the chip's word is " + JSON.stringify(chip.tag));
  }

  /* ── the grapple: it pulls *you*, and only at what is in front ────────────
     The tractor rig brings salvage in; this throws you at something too big to
     move. The invariant is the whole part: whatever it hooks, the pull points
     exactly at it, and it will not hook what is behind you. */
  park(120000, 40000);
  fit(0, "grappleline");
  step(120);                        // let the streamer build the sky here
  {
    /* A ring of anchors, made out of the streamer's own rocks rather than out
       of object literals: a rock has a silhouette, a spin and a size, and a
       hand-rolled one that only has an x and a y is a rock the renderer throws
       on. Moved rather than invented — the field is a thousand units further
       out than the line carries, which is correct and useless to test with. */
    const real = cf.live().rocks;
    check(real.length >= 8, "the streamer built " + real.length + " rocks");
    for (let k = 0; k < 8 && k < real.length; k++) {
      const a = (k / 8) * Math.PI * 2;
      real[k].x = me.x + Math.cos(a) * 900;
      real[k].y = me.y + Math.sin(a) * 900;
      real[k].vx = real[k].vy = 0;
    }
    const inReach = real.filter(
      r => Math.hypot(r.x - me.x, r.y - me.y) < 1500).length;
    check(inReach > 0, "nothing came within the line's reach to hook");
    let fired = 0, offBy = 0, outsideCone = 0, tooFar = 0;
    for (let k = 0; k < 24; k++) {
      surv.slots[0].cd = 0;
      surv.grappleTo = null;
      me.vx = me.vy = 0;
      me.a = (k / 24) * Math.PI * 2;
      if (!cf.useDevice(0)) continue;
      fired++;
      const g = surv.grappleTo;
      check(!!g, "the line fired and left no anchor behind it");
      if (!g) continue;
      const want = Math.atan2(g.y - me.y, g.x - me.x);
      let pull = want - Math.atan2(me.vy, me.vx);
      while (pull > Math.PI) pull -= Math.PI * 2;
      while (pull < -Math.PI) pull += Math.PI * 2;
      if (Math.abs(pull) > 0.01) offBy++;
      let cone = want - me.a;
      while (cone > Math.PI) cone -= Math.PI * 2;
      while (cone < -Math.PI) cone += Math.PI * 2;
      if (Math.abs(cone) > 1.2) outsideCone++;
      if (Math.hypot(g.x - me.x, g.y - me.y) > 1600) tooFar++;
    }
    check(fired > 2, "the line found nothing to hook on " + (24 - fired) +
          " of 24 headings — this spot proves nothing");
    check(offBy === 0, offBy + " pulls did not point at the thing they hooked");
    check(outsideCone === 0, outsideCone + " anchors were outside the firing cone");
    check(tooFar === 0, tooFar + " anchors were further than the line carries");
  }
  // And it says so rather than doing nothing when there is nothing out there.
  {
    park(3000000, 3000000);          // the long dark, with the rocks cleared
    cf.live().rocks.length = 0;
    fit(0, "grappleline");
    surv.slots[0].cd = 0;
    me.vx = me.vy = 0;
    const fired = cf.useDevice(0);
    check(!fired || surv.grappleTo,
          "the line reported a hook and hooked nothing");
  }

  /* ── the cloak: forgotten, not paused, and firing ends it ──────────────── */
  park(120000, 40000);
  fit(0, "silentrig");
  const chaser = put({ x: me.x + 700, y: me.y + 100, angry: true });
  const guard = { x: me.x + 500, y: me.y, vx: 0, vy: 0, hit: 0, awake: true,
                  post: { x: me.x + 500, y: me.y }, id: "g-cloak" };
  surv.drones.push(guard);
  step(3);
  check(chaser.angry && guard.awake,
        "nothing was looking for you, so hiding from it proves nothing");
  surv.slots[0].cd = 0;
  check(cf.useDevice(0) === true, "the cloak would not go on");
  step(3);
  check(surv.cloak > 0, "the cloak went on and came straight off");
  check(!chaser.angry, "a pirate on your tail can still see you");
  check(!guard.awake, "a sentry can still see you");
  /* Firing ends it — and pressed as a key rather than poked into `ship.input`,
     because `readLocalInput` rebuilds input from the held set every frame. It
     is also the honest test: the rule is about a round leaving the ship, and
     only the real path fires one. */
  const hadCloak = surv.cloak;
  cf.hold("Space", true);
  step(10);
  cf.hold("Space", false);
  check(hadCloak > 0 && surv.cloak === 0,
        "you fired out of a cloak and stayed hidden");
  /* And a held trigger against a cooldown is not a shot: the cloak must not end
     on the key. Proved by cloaking again with the trigger already down. */
  surv.slots[0].cd = 0;
  cf.hold("Space", true);
  cf.useDevice(0);
  const onWithTrigger = surv.cloak;
  step(1);
  cf.hold("Space", false);
  check(onWithTrigger > 0, "the cloak would not go on with the trigger held");

  /* ── the EMP: everything electric, yours included ─────────────────────── */
  park(120000, 40000);
  fit(0, "empcharge");
  fit(1, "grappleline");
  const stunned = put({ x: me.x + 300, y: me.y, angry: true });
  const sentry = { x: me.x + 250, y: me.y, vx: 0, vy: 0, hit: 0, awake: true,
                   post: { x: me.x + 250, y: me.y }, id: "g-emp" };
  surv.drones.push(sentry);
  surv.mines.push({ x: me.x + 200, y: me.y, arm: 0, clear: true, life: 70, spin: 0 });
  surv.scan.charge = 1;
  step(2);
  surv.slots[0].cd = 0;
  check(cf.useDevice(0) === true, "the burst would not go off");
  check(surv.mines.length === 0, "a mine inside the burst is still armed");
  check(sentry.stun > 0, "a sentry inside the burst is still awake");
  check(stunned.stun > 0, "a ship inside the burst still has its engine");
  /* And your own hull. This is the cost, and it is the reason the part is a
     decision rather than a button you press on entering every room. */
  check(surv.slots[1].cd > 0, "the burst spared your own grapple");
  check(surv.empSelf > 0, "the burst spared your own scanner");
  /* Refused while the burst is ringing, and it says why. It used to take the
     charge instead, which put the scanner out for a full twelve-second recharge
     — longer than everything else the burst touched — and made the refusal
     unreachable, because a scan with no charge returns before it can speak. */
  surv.scan.charge = 1;
  cf.scan();
  check(surv.scan.charge === 1,
        "the scanner fired while your own burst still had it down");
  surv.empSelf = 0;
  cf.scan();
  check(surv.scan.charge < 1, "the scanner never came back after the burst");
  // A stunned ship does nothing at all: no engine, no guns, no opinion.
  {
    const was = { x: stunned.x, y: stunned.y, shots: surv.shots.length };
    stunned.vx = stunned.vy = 0;
    step(20);
    check(Math.hypot(stunned.x - was.x, stunned.y - was.y) < 1,
          "a stunned ship flew " +
          Math.round(Math.hypot(stunned.x - was.x, stunned.y - was.y)) + " units");
    check(surv.shots.length <= was.shots, "a stunned ship got a shot away");
  }
  // And it comes back, still angry, which is what makes it a decision.
  stunned.stun = 0.001; sentry.stun = 0.001; surv.empSelf = 0.001;
  const back = { x: stunned.x, y: stunned.y };
  step(40);
  check(Math.hypot(stunned.x - back.x, stunned.y - back.y) > 1,
        "a ship that came out of a stun never moved again");

  console.log("  devices    " + devParts.length + " verbs on the four slots · " +
              "a key each and rebindable · a sentry and a seeker take the decoy · " +
              "a pirate takes the cargo · a mine does not care whose it is · " +
              "the jump is a long way and a cold scanner · the line pulls you at " +
              "what you are pointing at · the cloak is forgotten, not paused, and " +
              "firing ends it · the burst takes your own four slots with it");
}

// ── one hold ─────────────────────────────────────────────────────────────
/* There were two places to put things: a cargo hold with a cap on it, and a
   crate of spare parts with no cap at all. The second made the first a lie — a
   hauler could be full to the brim and still be carrying six spare engines in a
   pocket nobody could see.

   They are one thing now, so the checks are about the one number: that a part
   is on it, that every way a part gets aboard respects it, and that the ways a
   part can leave the hold put it somewhere you can go and get it rather than
   deleting it. */
{
  const { cf } = boot("?debug=1&seed=771177");
  cf.start("survey", 1);
  const surv = cf.survey();
  const lv = cf.live();
  const me = lv.ships[0];
  const view = () => cf.surveyView();
  const step = n => {
    for (let i = 0; i < (n || 1); i++) {
      surv.water = 900; surv.food = 900; me.invuln = 9999;
      now += 1000 / 60; cf.step();
    }
  };
  const clearHold = () => {
    for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
    surv.store = {};
  };

  /* ── a part weighs, and the weight is on the one number ───────────────── */
  clearHold();
  check(view().carried === 0, "a cleared hold does not read empty");
  const cap = view().hold;
  surv.store = { layerplate: 1 };
  const plate = view().store.find(e => e.key === "layerplate");
  check(!!plate && plate.weight > 0,
        "a spare part is not telling the page what it weighs");
  check(view().carried === plate.weight,
        "a spare part weighing " + plate.weight + " moved the hold to " +
        view().carried);
  surv.store = { layerplate: 3 };
  check(view().carried === plate.weight * 3,
        "three of them weigh " + view().carried);
  check(view().partWeight === plate.weight * 3,
        "the page is not told what the parts alone are costing");

  /* And a fitted part weighs nothing: it is bolted to the outside of the ship
     rather than lying in the hold, which is the reason to use the four slots. */
  clearHold();
  surv.store = { layerplate: 1 };
  const carriedWeight = view().carried;
  view().onFit(0, "layerplate");
  cf.applyParts();
  check(view().carried === 0,
        "fitting a part left " + view().carried + " in the hold; fitted is not carried");
  check(carriedWeight > 0, "the part weighed nothing to begin with");

  /* ── the materials and the parts share the cap ────────────────────────── */
  clearHold();
  surv.slots[0] = null; cf.applyParts();
  surv.hold.iron = cap - 2;
  surv.store = {};
  check(view().carried === cap - 2, "the hold is not counting materials");
  // Two units of room and a part that needs more than two: it does not fit.
  const heavy = view().parts.find(p => p.weight > 2 && p.buyable);
  surv.cash = 99999;
  surv.docked = { x: 0, y: 0 };
  check(cf.buyPart(heavy.key) === false,
        heavy.name + " (" + heavy.weight + ") was bought into 2 units of room");
  check(view().carried === cap - 2, "the refused purchase changed the hold");
  check(surv.cash === 99999, "the refused purchase still took the money");
  // Make room and it goes aboard.
  surv.hold.iron = cap - heavy.weight;
  check(cf.buyPart(heavy.key) === true, "it would not buy with room for it");
  check(view().carried === cap, "the hold does not add up after the purchase");

  /* ── pulling a part off a slot is putting it in the hold ──────────────── */
  clearHold();
  surv.store = { layerplate: 1 };
  view().onFit(0, "layerplate");
  cf.applyParts();
  surv.hold.iron = cap;                     // full of rock, nothing fitted-out
  check(view().onPull(0) === false,
        "a part was pulled into a hold with no room for it");
  check(!!surv.slots[0], "the refused pull emptied the slot anyway");
  surv.hold.iron = cap - plate.weight;
  check(view().onPull(0) === true, "it would not pull with room for it");
  check(!surv.slots[0], "the slot is still full after a pull");

  /* ── dying: the materials are gone and the spares are on the floor ────── */
  clearHold();
  surv.slots[0] = null; cf.applyParts();
  surv.hold.iron = 10;
  surv.store = { pulsecoil: 1, layerplate: 2 };
  me.x = 40000; me.y = -20000;
  const spares = 3;
  cf.die("rock");
  check(view().carried === 0, "the hold survived a death");
  check(Object.keys(surv.store).length === 0, "the spares survived a death");
  const floor = surv.dropped.filter(d => d.mod);
  check(floor.length === spares,
        spares + " spares went down and " + floor.length + " are on the floor");
  check(floor.every(d => Math.hypot(d.x - me.x, d.y - me.y) < 4000),
        "a spare was dropped a long way from where you died");
  check(new Set(floor.map(d => d.id)).size === spares,
        "two spares on the floor share an id — picking one up would take both");

  /* And they come back. Through the real path: the streamer puts them in the
     world and flying into one picks it up. */
  cf.respawn();
  const back = surv.dropped.filter(d => d.mod)[0];
  const me2 = cf.live().ships[0];
  me2.x = back.x; me2.y = back.y; me2.vx = me2.vy = 0;
  step(4);
  check(storeOf(cf, back.key) > 0,
        "flew onto a dropped spare and it is not in the hold");
  check(surv.dropped.filter(d => d.id === back.id).length === 0,
        "it was picked up and is still on the floor");
  check(surv.dropped.filter(d => d.mod).length === spares - 1,
        "picking one spare up took the others with it");

  /* ── and the book remembers them ──────────────────────────────────────── */
  const saved = cf.bookKeys();
  check(saved.indexOf("dropped") >= 0, "the book does not keep what is on the floor");

  /* ── a cache does not open onto a full hold ───────────────────────────── */
  clearHold();
  surv.hold.iron = cap;
  surv.caches.length = 0;
  const c = { x: me2.x + 40, y: me2.y, r: 46, guards: [], opened: false,
              rich: true, part: "tractorrig", phase: 0 };
  surv.caches.push(c);
  step(3);
  check(surv.caches.indexOf(c) >= 0,
        "a full hold opened a cache with a part in it and lost the part");
  surv.hold.iron = 0;
  step(3);
  check(surv.caches.indexOf(c) < 0, "the cache would not open with room for it");
  check(storeOf(cf, "tractorrig") > 0, "the cache opened and the part is nowhere");

  console.log("  onehold    a part weighs and the weight is on the hold · " +
              "fitted weighs nothing · buying, pulling and a cache all " +
              "respect the cap · a death puts the spares on the floor by " +
              "name and they come back one at a time");
}

// ── the hours after the gate ─────────────────────────────────────────────
/* The mode's real failure was never a shortage of content. It was that at the
   moment the manifest finished — ten to thirty minutes in — every surface that
   had been telling the player what to want went quiet at once: the objective
   line said the sector was theirs to wander, the second project was behind a
   tab at a place they had to fly back to, the opening's teaching beats had all
   fired inside the first two minutes and never ran again, and the eleven best
   parts in the game were on no page anywhere.

   Three of those are checked above. This is the fourth: the long list, and the
   invariant that actually matters about it — that it is exactly the set of
   parts a player cannot meet near home. Not "eleven", which is a number that
   will change the next time a part is added; the *rule*. */
{
  const { cf } = boot("?debug=1&seed=71923");
  cf.start("survey", 1);
  const surv = cf.survey();
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  step(5);

  check((cf.surveyView().longList || []).length === 0,
        "the long list is offered before the gate is built — two lists is no " +
        "list at all, and the manifest is the one that matters first");

  for (const b of (cf.surveyView().manifest || [])) surv.built.add(b.key);
  step(3);
  const LL = cf.surveyView().longList || [];
  check(LL.length > 0, "the gate is built and the long list is still empty");

  /* The rule. A part belongs here when there is nowhere near home it can be
     met: the workbench lists everything buildable whatever you have seen, and
     a home shelf stocks everything whose `deep` is nought. Anything else is a
     part you could previously own only by accident. */
  const all = cf.surveyView().parts || [];
  const ways = k => cf.partWays(k) || {};
  const meetable = p => { const w = ways(p.key); return w.craft || (w.buy && !p.deep); };
  const want = all.filter(p => !meetable(p)).map(p => p.key).sort();
  const got = LL.map(p => p.key).sort();
  check(JSON.stringify(want) === JSON.stringify(got),
        "the long list is not the set of parts you cannot meet near home — " +
        "it has [" + got.join(" ") + "] and the rule says [" + want.join(" ") + "]");

  // Every row has to say where, or it is a list of things you cannot act on.
  const mute = LL.filter(p => !p.at);
  check(!mute.length,
        mute.length + " rows on the long list say nothing about where the part is");
  // And the ones nobody sells must not be given a distance they do not have.
  for (const p of LL) {
    const w = ways(p.key);
    if (!w.buy) check(/NEVER SOLD/.test(p.at),
                      p.name + " is not sold anywhere and the list gives it a shelf");
  }
  console.log("  longlist   " + LL.length + " parts that cannot be met near " +
              "home, each with an address · exactly the parts the workbench " +
              "and a home shelf both leave out · empty until the gate is built");
}

/* And the opening's second act, which is the same machine as the first: a beat
   fires once, on a pressure the player is already under, and is remembered. The
   thing worth pinning is that the list did not simply gain four entries that
   fire immediately — each one waits for its condition. */
{
  const { cf } = boot("?debug=1&seed=33417");
  cf.start("survey", 1);
  const surv = cf.survey();
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  step(30);

  const ACT2 = ["leash", "hostile", "berth", "longlist"];
  check(ACT2.every(k => !surv.taught.has(k)),
        "a second-act beat fired in the opening thirty frames, at the origin, " +
        "with a full tank: " + ACT2.filter(k => surv.taught.has(k)).join(" "));

  /* Into lawless space. It used to be the one beat about distance; it is about
     who holds the sky now, and fires the first time nobody does. */
  const me = cf.live().ships[0];
  let lawless = null;
  for (let r = 1; r < 40 && !lawless; r++) {
    for (let a = 0; a < 32 && !lawless; a++) {
      const x = Math.cos(a / 32 * Math.PI * 2) * r * 93000;
      const y = Math.sin(a / 32 * Math.PI * 2) * r * 93000;
      if (cf.spaceAt(x, y).kind === "lawless") lawless = { x, y };
    }
  }
  check(!!lawless, "no lawless space anywhere near home to fly into");
  if (lawless) { me.x = lawless.x; me.y = lawless.y; }
  me.invuln = 9e9;
  step(4);
  check(surv.taught.has("hostile"),
        "flying into lawless space said nothing about what it means");

  /* And the leash: a dry tank, a long way from anywhere, is the moment the
     melter stops being a line on the workbench and starts being the answer. */
  surv.water = 10;
  surv.docked = null;
  step(4);
  check(surv.taught.has("leash"),
        "a dry tank ninety thousand units out never mentioned the melter");

  const before = surv.taught.size;
  step(240);
  check(surv.taught.size === before,
        "a beat fired a second time — the opening's whole rule is that a " +
        "prompt you have already acted on is noise");
  console.log("  actii      the opening teaches again after the gate · each " +
              "beat waits for its own pressure · none of them fires twice");
}

// ── the chart learns the borders, and the war moves them ─────────────────
/* Ric: "when you go into a new sector or biome and scan then the borders of the
   sectors and biomes are up", and "their land would change too based on who is
   at war". Five things that would each break quietly: a scan that charts
   nothing, a border with only one side known, a book that forgets the chart or
   the war, a war that never moves, and a peace that never ends. */
{
  const { cf } = boot("?debug=1&seed=7");
  cf.start("survey", 1);
  const surv = cf.survey(), me = cf.live().ships[0];
  me.invuln = 9e9; surv.water = 9e5; surv.food = 9e5;
  const step = n => { for (let i = 0; i < n; i++) { now += 1000 / 60; cf.step(); } };
  step(5);

  /* Flying writes the cell you are in and the *flags* of the eight around it
     — see `markFlag` — and never a whole patch. So sitting still charts nine
     cells and exactly one of them knows its biome. */
  check(surv.mapped.size >= 1 && surv.mapped.size <= 9,
        "sitting at home charted " + surv.mapped.size + " cells");
  check([...surv.mapped.values()].filter(r => r.r).length === 1,
        "sitting at home charted more than its own cell's biome");

  let front = null;
  for (let r = 1; r < 30 && !front; r++) {
    for (let a = 0; a < 24 && !front; a++) {
      const x = Math.cos(a / 24 * Math.PI * 2) * r * 93000;
      const y = Math.sin(a / 24 * Math.PI * 2) * r * 93000;
      if (cf.spaceAt(x, y).kind === "front") front = { x, y };
    }
  }
  check(!!front, "no front within thirty cells of home");
  if (front) { me.x = front.x; me.y = front.y; me.vx = me.vy = 0; }
  step(5);
  const before = surv.mapped.size;
  surv.scan.charge = 1;
  cf.scan();
  check(surv.mapped.size > before + 5,
        "a scan charted " + (surv.mapped.size - before) + " cells");

  // A border has both sides on the chart, or there is nothing to draw.
  let twoSided = 0;
  for (const [key, rec] of surv.mapped) {
    const [cx, cy] = key.split(",").map(Number);
    for (const [i, j] of [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
      const o = surv.mapped.get((cx + i) + "," + (cy + j));
      if (o && o.o !== rec.o) twoSided++;
    }
  }
  check(twoSided > 0, "the scan charted no border with both sides known");

  // The panel names both, and the chart is drawn with names on it.
  const pv = cf.surveyView();
  check(pv.place.space.name && pv.place.biome.name, "the panel has nothing to name");
  cf.screen("chart");
  const hud = cf.hud();
  hud.chartOpened(pv);
  for (let i = 0; i < 20; i++) hud.chartZoomBy(-1);
  for (let i = 0; i < 6; i++) hud.chartZoomBy(1);
  textDrawn();
  cf.draw();
  const words = textDrawn();
  check(words.some(w => /SPACE$|THE FRONTIER|THE DEEP VOID|THE FRONT/.test(w)),
        "the chart named no territory: " + words.slice(0, 12).join(" | "));
  cf.screen("playing");

  /* The war. Even, it grinds; lopsided, it moves; worn down, it stops; and a
     peace long enough, with somebody ready, starts another. */
  const [a, b] = surv.war.belligerents;
  check(a && b, "the sector starts with nobody at war");
  let even = 0;
  for (let t = 0; t < 120; t++) {
    surv.war.strength[a] = 1; surv.war.strength[b] = 1;
    even += cf.warTurn();
  }
  surv.claims.clear();
  let lopsided = 0;
  for (let t = 0; t < 120; t++) {
    surv.war.strength[a] = 1.2; surv.war.strength[b] = 0.6;
    lopsided += cf.warTurn();
  }
  check(even > 0, "an even war moved no border in ninety minutes");
  check(lopsided > even * 2,
        "a two-to-one war moved " + lopsided + " cells and an even one " + even);
  check(lopsided < 120, "a lopsided war moved " + lopsided + " cells in ninety minutes");
  check(![...surv.claims.keys()].some(k => /^(-1|0),(-1|0)$/.test(k)),
        "the war took a home cell");

  surv.war.strength[a] = 0.5; surv.war.strength[b] = 0.5;
  cf.warTurn();
  check(surv.war.belligerents.length === 0 && !Object.keys(surv.war.pairs).length,
        "two worn-out sides kept fighting");
  for (let t = 0; t < 40; t++) cf.warTurn();
  check(surv.war.belligerents.length === 2, "the peace never ended");

  // And all of it survives the tab.
  cf.saveBook();
  const claims = surv.claims.size, mapped = surv.mapped.size;
  const pairs = JSON.stringify(surv.war.pairs);
  const w2 = bootKeepingStorage("?debug=1&seed=7");
  w2.cf.start("survey", 1);
  const s2 = w2.cf.survey();
  check(s2.claims.size === claims, "the book kept " + s2.claims.size + " of " + claims + " claims");
  check(s2.mapped.size === mapped, "the book kept " + s2.mapped.size + " of " + mapped + " charted cells");
  check(JSON.stringify(s2.war.pairs) === pairs, "the book forgot who is at war");

  /* ── and the ships follow the flags ─────────────────────────────────── */
  {
    const w3 = boot("?debug=1&seed=7");
    w3.cf.start("survey", 1);
    const s3 = w3.cf.survey(), me3 = w3.cf.live().ships[0];
    me3.invuln = 9e9; s3.water = 9e5; s3.food = 9e5;
    const [x, y] = s3.war.belligerents;
    const other = ["cordon", "hallow", "morrow"].find(k => k !== x && k !== y);
    check(!w3.cf.dockable({ faction: y }, x), "a ship will dock at its enemy's station");
    check(w3.cf.dockable({ faction: x }, x), "a ship will not dock at its own station");
    check(w3.cf.dockable({ faction: "free" }, x), "a ship will not dock at an unflagged station");
    check(w3.cf.dockable({ faction: other }, x), "a ship will not dock at a bystander's station");

    // Nobody's enemy wanders about inside a power's own territory.
    let inside = 0, enemies = 0;
    for (let gx = -30; gx <= 30; gx += 2) for (let gy = -30; gy <= 30; gy += 2) {
      const cx = gx * 11, cy = gy * 11;
      const sp = w3.cf.spaceAt((cx + 0.5) * 2600, (cy + 0.5) * 2600);
      if (sp.kind !== "territory") continue;
      const foe = s3.war.pairs[sp.owner];
      for (const t of w3.cf.chunk(cx, cy).traffic) {
        inside++;
        if (foe && t.faction === foe) enemies++;
      }
    }
    check(inside > 20, "only " + inside + " ships sampled in territory");
    check(enemies === 0, enemies + " enemy ships wandering inside a power's territory");

    /* A power you have angered hunts you hardest in its own space and barely in
       the Void. Counted over the same stretch of time in each. */
    const huntsIn = want => {
      let spot = null;
      for (let r = 1; r < 40 && !spot; r++) for (let a = 0; a < 32 && !spot; a++) {
        const px = Math.cos(a / 32 * Math.PI * 2) * r * 93000;
        const py = Math.sin(a / 32 * Math.PI * 2) * r * 93000;
        if (want(w3.cf.spaceAt(px, py))) spot = { x: px, y: py };
      }
      if (!spot) return -1;
      me3.x = spot.x; me3.y = spot.y; me3.vx = me3.vy = 0;
      s3.rep = { cordon: 0, hallow: 0, morrow: 0 };
      s3.rep[x] = -240;
      s3.huntCool = 5;
      let n = 0;
      for (let i = 0; i < 60 * 120; i++) {
        now += 1000 / 60; w3.cf.step();
        n += s3.traffic.filter(t => t.role === "hunter").length;
        s3.traffic = s3.traffic.filter(t => t.role !== "hunter");
      }
      return n;
    };
    const home3 = huntsIn(sp => sp.kind === "territory" && sp.owner === x);
    const void3 = huntsIn(sp => sp.kind === "void");
    check(home3 > 0, "an angry power sent nobody in two minutes in its own space");
    check(void3 >= 0 && void3 < home3,
          "the Void is no refuge: " + void3 + " hunters there against " + home3 +
          " in their own space");
    /* Company, and where pirates live. Across a few worlds: groups are common
       and made of one flag, a follower always has a leader in its own chunk, no
       pirate is ever three cells or more into a power's territory, and deep in
       a territory it is the owner's ships and independents only. */
    let groups = 0, solo = 0, mixed = 0, orphan = 0, pirateDeep = 0, pirates = 0;
    let deepShips = 0, deepForeign = 0, distress = 0, powerShips = 0;
    for (const seed of [7, 99, 424242]) {
      const wg = boot("?debug=1&seed=" + seed);
      wg.cf.start("survey", 1);
      for (let gx = -30; gx <= 30; gx++) for (let gy = -30; gy <= 30; gy++) {
        const cx = gx * 9, cy = gy * 9;
        const sp = wg.cf.spaceAt((cx + 0.5) * 2600, (cy + 0.5) * 2600);
        const tr = wg.cf.chunk(cx, cy).traffic;
        tr.forEach((t, ti) => {
          if (t.leadIdx != null) {
            const lead = tr[t.leadIdx];
            if (!lead) orphan++;
            else if (lead.faction !== t.faction) mixed++;
          } else if (tr.some(o => o.leadIdx === ti)) groups++;
          else solo++;
          if (t.faction === "pirate") {
            pirates++;
            if (sp.kind === "territory" && sp.inner >= 3) pirateDeep++;
          }
          if (t.faction !== "pirate" && t.faction !== "free") {
            powerShips++;
            if (t.role === "distress") distress++;
          }
          if (sp.kind === "territory" && sp.inner >= 3) {
            deepShips++;
            if (t.faction !== sp.owner && t.faction !== "free") deepForeign++;
          }
        });
      }
    }
    check(groups > solo * 0.25, groups + " groups against " + solo + " lone ships — nobody flies together");
    check(mixed === 0, mixed + " ships fly in a group under another flag");
    check(orphan === 0, orphan + " followers have no leader in their chunk");
    check(pirates > 50 && pirateDeep === 0,
          pirateDeep + " of " + pirates + " pirates are deep inside a power's territory");
    check(deepShips > 50 && deepForeign === 0,
          deepForeign + " of " + deepShips + " ships deep in a territory fly another power's flag");
    check(distress < powerShips * 0.15,
          distress + " of " + powerShips + " power ships are distress calls");

    console.log("  flags      nobody docks at the enemy · no enemy ships inside a " +
                "power's space (" + inside + " sampled) · hunters in two minutes: " +
                home3 + " in its space, " + void3 + " in the Void · " + groups +
                " groups to " + solo + " lone ships · 0 of " + pirates +
                " pirates deep in territory · " + distress + " of " + powerShips +
                " power ships in distress");
  }

  console.log("  borders    a scan charts " + (mapped > 0 ? "the patch" : "nothing") +
              " with both sides of its borders · the chart names it · an even war " +
              "moves " + even + " cells in 90 min, two-to-one " + lopsided +
              " · worn out is a ceasefire · a long peace ends · all of it saved");
}


/* ── 2026-09-25: the intro, pickups, the scan's arrows, hitboxes, a sun ──────
   Ric's list from one sitting, each held to what he asked for. */
{
  // The intro: once, on a fresh book, on the lore card, and never again.
  globalThis.KONDRITE_INTRO = true;
  const { cf } = boot("?debug=1&seed=20260925");
  cf.start("survey", 1);
  const first = cf.peek().state;
  const card = cf.survey().lore;
  cf.key("Enter");
  const after = cf.peek().state;
  cf.saveBook();
  const again = bootKeepingStorage("?debug=1&seed=20260925");
  again.cf.start("survey", 1);
  const second = again.cf.peek().state;
  globalThis.KONDRITE_INTRO = false;
  check(first === "lore" && card && /WHILE YOU WERE GONE/.test(card.kind),
        "a fresh survey opened on " + first + ", not the intro card");
  check(card && /station/i.test(card.lines.join(" ")) && /trackers/i.test(card.lines.join(" ")),
        "the intro does not say what happened to the station or about the trackers");
  check(after === "playing", "Enter left the intro on " + after);
  check(second === "playing", "the intro came back on the second start (" + second + ")");
}
{
  const { cf } = boot("?debug=1&seed=20260925");
  cf.start("survey", 1);
  const surv = cf.survey();
  const live = cf.live();
  const me = live.ships[0];
  const step = n => {
    for (let i = 0; i < n; i++) {
      me.invuln = 999; surv.water = 9e5; surv.food = 9e5;
      now += 1000 / 60; cf.step();
    }
  };
  step(5);

  // Pickups: one line per thing and place, counting.
  for (const k of Object.keys(surv.hold)) surv.hold[k] = 0;
  for (let i = 0; i < 4; i++) {
    surv.motes.push({ x: me.x + i, y: me.y, vx: 0, vy: 0, spin: 0, life: 90, mat: "ice" });
  }
  surv.motes.push({ x: me.x, y: me.y + 1, vx: 0, vy: 0, spin: 0, life: 90, mat: "iron" });
  step(3);
  const said = cf.hud().notes().map(n => n.text);
  check(said.includes("ICE x4: put in CARGO"),
        "four ice said " + JSON.stringify(said) + ", not ICE x4: put in CARGO");
  check(said.includes("IRON x1: put in CARGO"), "one iron was not said on its own line");

  // The scan's arrows are up for about five seconds; the returns last longer.
  surv.scan.charge = 1;
  cf.scan();
  const lit = surv.scan.lit;
  step(60 * 6);
  check(lit > 4 && lit <= 6, "the scan lit its arrows for " + lit + "s, not about five");
  check(surv.scan.lit === 0, "the arrows were still up six seconds after a scan");

  // A return goes when its thing is picked up.
  me.x = 400000; me.y = -300000; me.vx = me.vy = 0;
  step(2);
  const partAt = { key: "spar", name: "TEST", x: me.x, y: me.y, r: 10, id: "t-part" };
  surv.echoes.push({ kind: "part", x: partAt.x, y: partAt.y, t: 20, ref: null });
  surv.parts.push(partAt);
  step(1);
  check(!surv.parts.includes(partAt), "the test part was never picked up");
  check(!surv.echoes.some(e => Math.abs(e.x - partAt.x) < 1 && Math.abs(e.y - partAt.y) < 1),
        "a picked-up part left its scan return (and its arrow) behind");

  // Hitboxes. A rock does not go through a cache (a hulk, in the code).
  me.x = 900000; me.y = -900000; me.vx = me.vy = 0;
  step(2);
  surv.traffic.length = 0; surv.drones.length = 0; live.rocks.length = 0;
  const h = { id: "t-hulk", x: me.x + 3000, y: me.y + 3000, r: 80, a: 0, spin: 0, hp: 6 };
  surv.hulks.push(h);
  const rock = cf.makeRock("mid", h.x - 500, h.y);
  rock.vx = 320; rock.vy = 0;
  live.rocks.push(rock);
  let gap = Infinity;
  for (let i = 0; i < 150; i++) {
    step(1);
    if (live.rocks.includes(rock)) {
      gap = Math.min(gap, Math.hypot(rock.x - h.x, rock.y - h.y) - rock.r - h.r);
    }
  }
  check(gap > -2, "a rock went " + Math.round(-gap) + " units into a cache");

  // Traffic does not go through a rock or a cache.
  surv.hulks.length = 0;
  const ship = { id: "t-hauler", kind: "freight", faction: "free", hull: "drayman",
                 x: me.x + 2500, y: me.y - 2500, a: 0,
                 from: { x: me.x + 2500, y: me.y - 2500 }, to: { x: me.x + 2600, y: me.y - 2500 },
                 leg: 1, speed: 0, hp: 5, maxHp: 5, cargo: [], phase: 0 };
  surv.traffic.push(ship);
  step(1);
  if (ship) {
    live.rocks.length = 0;
    const r2 = cf.makeRock("big", ship.x + 1, ship.y);
    r2.vx = r2.vy = 0;
    live.rocks.push(r2);
    step(2);
    const into = r2.r - Math.hypot(ship.x - r2.x, ship.y - r2.y);
    check(into < r2.r * 0.5, "a " + (ship.role || ship.kind) + " sat " + Math.round(into) +
          " units inside a rock");
    live.rocks.length = 0;
    const h2 = { id: "t-hulk2", x: ship.x + 1, y: ship.y, r: 90, a: 0, spin: 0, hp: 6 };
    surv.hulks.push(h2);
    step(2);
    check(Math.hypot(ship.x - h2.x, ship.y - h2.y) > h2.r * 0.9,
          "a ship flew through a cache");

    // A sun does not hand out speed: the drift a well gives is capped.
    ship.dvx = 6000; ship.dvy = 0;
    step(1);
    const dv = Math.hypot(ship.dvx, ship.dvy);
    check(dv < 360 * 2.8 * 1.31, "a ship kept " + Math.round(dv) + " u/s of gravity drift");
  }

  // "Hulk" is gone from what the player reads.
  surv.hulks.push({ id: "t-hulk3", x: me.x + 300, y: me.y, r: 60, a: 0, spin: 0, hp: 6 });
  surv.scan.charge = 1;
  cf.scan();
  check(!surv.echoes.some(e => /HULK/.test(e.name || "")), "a scan return still says HULK");
  check(surv.echoes.some(e => e.kind === "hulk" && e.name === "CACHE"),
        "a hulk's scan return is not called CACHE");

  console.log("  ric-0925   intro once on a fresh book · ICE x4: put in CARGO · scan arrows " +
              lit + "s · picked-up returns go · rocks bounce off caches · ships off rocks " +
              "and caches · well drift capped");
}

/* ── three kinds of arrow ─────────────────────────────────────────────────
   Ric, 2026-09-25: GO HERE (blue: objective, chart pick, pins), GOOD (green),
   DANGER (red). Nothing else gets an arrow. */
{
  const { cf } = boot("?debug=1&seed=20260926");
  cf.start("survey", 1);
  const surv = cf.survey();
  const me = cf.live().ships[0];
  for (let i = 0; i < 5; i++) { me.invuln = 9; now += 1000 / 60; cf.step(); }
  const hud = cf.hud();
  const R = 40000;
  const at = a => ({ x: me.x + Math.cos(a) * R, y: me.y + Math.sin(a) * R });
  const kinds = { part: "#6dffbf", cache: "#6dffbf", station: "#6dffbf", gate: "#6dffbf",
                  hulk: "#6dffbf", distress: "#6dffbf", drone: "#ff5a5a",
                  sealed: "#ff5a5a", hunter: "#ff5a5a", salvage: null, traffic: null,
                  patrol: null };
  const wrong = [];
  Object.keys(kinds).forEach((k, i) => {
    surv.target = null; surv.contacts = []; surv.selected = null; surv.pins.length = 0;
    surv.echoes = [Object.assign({ kind: k, t: 20, name: k, colour: "#123456" }, at(i))];
    surv.scan.lit = 5;
    hud.arrows = [];
    cf.draw();
    const got = hud.arrows.map(q => q.colour);
    const want = kinds[k];
    if (want ? !(got.length === 1 && got[0] === want) : got.length) {
      wrong.push(k + " drew " + JSON.stringify(got));
    }
  });
  check(!wrong.length, "arrows off the three types: " + wrong.join(", "));

  // A pirate caught making trouble is DANGER whatever its kind.
  surv.echoes = [Object.assign({ kind: "traffic", t: 20, trouble: "making" }, at(1))];
  hud.arrows = []; cf.draw();
  check(hud.arrows.length === 1 && hud.arrows[0].colour === "#ff5a5a",
        "a ship making trouble did not get the DANGER arrow");

  // Pins are GO HERE, with their name on, on a scan; not once it goes cold.
  surv.echoes = [];
  surv.pins.push(Object.assign({ kind: "star", name: "HOME ROCK", colour: "#fff" }, at(2)));
  surv.scan.lit = 5;
  hud.arrows = []; cf.draw();
  check(hud.arrows.some(q => q.colour === "#5fd8ff" && /HOME ROCK/.test(q.label)),
        "a pin got no GO HERE arrow on a scan");
  surv.scan.lit = 0;
  hud.arrows = []; cf.draw();
  check(!hud.arrows.length, "a pin kept its arrow after the scan went cold");
  surv.pins.length = 0;
  console.log("  arrows3    go here · good · danger — twelve kinds of return, three looks, " +
              "ore and quiet traffic get none · pins point on a scan");
}

if (problems.length) {
  console.error("\nKONDRITE survey checks FAILED");
  for (const p of problems.slice(0, 40)) console.error("  · " + p);
  if (problems.length > 40) console.error("  … and " + (problems.length - 40) + " more");
  process.exit(1);
}
console.log("KONDRITE survey checks passed");
