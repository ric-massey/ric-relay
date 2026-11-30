"use strict";

/* KONDRITE — FIELD SOUNDS
   ─────────────────────────────────────────────────────────────────────────────
   The sounds that are held rather than played: your hull straining against a
   well, the scanner breaking up, a missile coming after you, and the engines
   of ships going by. And the one check nothing else makes: a job's cargo all
   aboard.

   Ric, 2026-11-29, handing over a list of everything with no sound: "do not
   make sounds. make them come from people". So every one of these is a
   recording somebody made (sounds/CREDITS.md), looped, and there is no
   synthesised voice underneath: with no file there is no sound. The stars' and
   holes' own hum (game/music.js) is older and is made in code.

   Nothing here changes anything in the world or takes a number from
   Math.random. It only listens.

   One chapter of the game. The chapters share the page's global scope and run
   in the order index.html lists them — see README.md, "Where it lives". */

const FIELD_LEVEL = { hullstrain: 0.16, scanstatic: 0.045, missile: 0.11, engine: 0.05 };
const FIELD_ENGINES = 3;                  // how many ships are heard at once
const FIELD_ENGINE_REACH = 1100, FIELD_MISSILE_REACH = 1800;   // in U
const fieldHeld = new Map();              // a key → { src, out, pan, level, quiet }

// One held loop. Asked for every frame it should sound; `level` 0 to 1.
function fieldHold(key, kind, level, rate, pan) {
  const take = recorded[kind] && recorded[kind][0];
  let v = fieldHeld.get(key);
  if (!v) {
    if (!take || level <= 0.001) return;
    const src = audioCtx.createBufferSource(), out = audioCtx.createGain();
    src.buffer = take.buf; src.loop = true;
    out.gain.value = 0;
    src.connect(out);
    v = { src, out, pan: null, kind };
    if (typeof audioCtx.createStereoPanner === "function") {
      v.pan = audioCtx.createStereoPanner();
      out.connect(v.pan); v.pan.connect(audioMaster);
    } else out.connect(audioMaster);
    src.start();
    v.scale = take.scale;
    fieldHeld.set(key, v);
  }
  const now = audioCtx.currentTime;
  const dial = audioVol[SFX_CHANNEL[kind]];
  v.out.gain.setTargetAtTime(level * FIELD_LEVEL[kind] * v.scale * dial, now, 0.12);
  v.src.playbackRate.setTargetAtTime(Math.max(0.4, Math.min(2, rate || 1)), now, 0.15);
  if (v.pan) v.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, pan || 0)), now, 0.08);
  v.quiet = level > 0.001 ? 0 : v.quiet || now;
  v.asked = now;
}

// Whatever was not asked for this frame fades, and is taken down a second later.
function fieldSweep() {
  const now = audioCtx.currentTime;
  for (const [key, v] of fieldHeld) {
    if (v.asked !== now) {
      v.out.gain.setTargetAtTime(0, now, 0.15);
      if (!v.quiet) v.quiet = now;
    }
    if (v.quiet && now - v.quiet > 1.2) {
      try { v.src.stop(); } catch (_) {}
      try { v.out.disconnect(); if (v.pan) v.pan.disconnect(); } catch (_) {}
      fieldHeld.delete(key);
    }
  }
}

const fieldEngineIds = new WeakMap();
let fieldEngineNext = 0;
function fieldKey(t) {
  if (!fieldEngineIds.has(t)) fieldEngineIds.set(t, "engine" + (++fieldEngineNext));
  return fieldEngineIds.get(t);
}

// Once a frame, from musicTick.
function fieldTick() {
  if (!audioCtx || !audioMaster) return;
  const me = ships[0];
  const inSurvey = typeof surv !== "undefined" && surv && mode && mode.survey;
  if (inSurvey && soundEnabled && !music.hidden && state === "playing" && me && me.alive &&
      Number.isFinite(me.x)) {
    /* Your hull against a well. `surv.warn.ratio` is the pull over your drive,
       so this is about whether you can get out, where the well's own hum is
       about how near it is: nothing at GRAVITY AHEAD, all of it at CANNOT
       ESCAPE. */
    const pull = surv.warn ? Math.max(0, Math.min(1, (surv.warn.ratio - 0.35) / 0.75)) : 0;
    fieldHold("strain", "hullstrain", pull * pull, 0.85 + 0.35 * pull, 0);

    // The scanner, as far gone as this sky makes it (a tenth left is nearly all static).
    const lost = 1 - regionScan(me.x, me.y);
    fieldHold("static", "scanstatic", Math.max(0, Math.min(1, (lost - 0.12) / 0.75)), 1, 0);

    // The nearest missile that is after you.
    let near = null, nd = Infinity;
    for (const b of surv.shots) {
      if (!b.seek || b.target !== me || b.fooled) continue;
      const d = Math.hypot(b.x - me.x, b.y - me.y);
      if (d < nd) { nd = d; near = b; }
    }
    if (near && nd < FIELD_MISSILE_REACH * U) {
      const k = 1 - nd / (FIELD_MISSILE_REACH * U);
      fieldHold("missile", "missile", 0.12 + 0.88 * k * k, 0.9 + 0.3 * k, soundPan(near.x));
    }

    /* Ships going by: the nearest few that are under way, seen or just out of
       sight, louder the nearer and the faster, deeper the bigger. A cloaked or
       drifting ship has its engine off. */
    const by = [];
    for (const t of surv.traffic || []) {
      if (t.adrift || (t.speed || 0) <= 0) continue;
      const d = Math.hypot(t.x - me.x, t.y - me.y);
      if (d < FIELD_ENGINE_REACH * U) by.push([d, t]);
    }
    by.sort((a, b) => a[0] - b[0]);
    for (const [d, t] of by.slice(0, FIELD_ENGINES)) {
      const k = 1 - d / (FIELD_ENGINE_REACH * U);
      const going = Math.min(1, Math.hypot(t.vx || 0, t.vy || 0) / (MAX_SPEED * U * 0.8));
      const size = (specOf(t).size || 1) * (t.scale || 1);
      fieldHold(fieldKey(t), "engine", k * k * (0.25 + 0.75 * going),
                sizePitch(size) * (0.85 + 0.3 * going), soundPan(t.x));
    }
  }
  if (inSurvey) fieldJobs();
  fieldSweep();
}

/* The moment a job's cargo is all aboard: once per job until it is short again.
   Seen here rather than where cargo is taken on, because there are a dozen
   places that is. */
let fieldReady = { surv: null, ids: new Set() };
function fieldJobs() {
  const first = fieldReady.surv !== surv;
  if (first) fieldReady = { surv, ids: new Set() };
  const taken = surv.jobs ? surv.jobs.taken : [];
  const now = new Set(taken.filter(j => (surv.hold[j.key] || 0) >= j.left).map(j => j.id));
  if (!first && state === "playing") {
    for (const id of now) if (!fieldReady.ids.has(id)) { playSfx("manifest", 0, false); break; }
  }
  if (first || state === "playing") fieldReady.ids = now;
}
