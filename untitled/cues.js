"use strict";
/* What his parachute sounds like, and when. No sound in here: watch() looks at body.js once a frame and gives back [name, loud 0 to 1, rate], and editor.js hands those to sound.js, which plays the recording of that
   name if there is one. The recordings are ElevenLabs' (Ric, 2026-12-30: "Sounds get from eleven labs"), and tools/sounds.mjs makes them. */
const Cues = (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function watcher() {
    let was = null, flap = 0, drag = 0, creak = 0, two = false;
    return { watch(body, dt) {
      const out = [], c = body.on && !body.dead ? body.chute : null, f = c && c.fault, tight = c && !c.bad && body.times[c.way][1];
      if (!c) { if (was && was.open && body.on) out.push(["chute-land", 0.6, 1]); was = null; return out; }
      const now = { c, t: c.t, tight: !!tight && c.t > tight, open: !!tight && c.t > tight + 1, bad: !!c.bad, low: Math.min(...(c.fly || [0, 0]).slice(0, 2)), fold: c.fold ? Math.abs(c.fold[0]) : 0, stall: c.stall || 0, cut: f ? f.cut : 0, tug: f ? f.tug : 0, over: f ? f.over : false, caught: !!(c.live && c.bad && f.kind !== "weak") };
      const old = was && was.c === c ? was : { t: now.t > 2.6 ? now.t : 0, tight: now.tight, open: now.open, low: now.low, fold: now.fold, stall: now.stall, cut: 0, tug: 0, over: now.over, caught: false };
      if (old.t <= 0.9 && now.t > 0.9) out.push(["chute-throw", 0.6, 1]);
      if (!old.tight && now.tight) out.push(["chute-open", 1, 1]);
      { const b = body.sky?.both, is = !!b && b.t > body.times[b.way][1]; if (is && !two) out.push(["chute-open", 0.9, 1.06]); two = is; }      // the reserve, beside a main that is still on him
      if (!old.caught && now.caught) out.push(["chute-caught", 0.8, 1]);
      if (now.tug && !old.tug) out.push(["chute-tug", 0.6, 1]);
      if (now.cut && !old.cut) out.push(["chute-cut", 0.6, 1]);
      if (now.over && !old.over && f.kind !== "brake" && f.kind !== "turned") out.push(["chute-clear", 0.8, 1]);
      if (now.fold > 0.25 && old.fold <= 0.25) out.push(["chute-fold", clamp(0.4 + now.fold * 0.5, 0, 1), 1]); if (now.fold < 0.1 && old.fold >= 0.1) out.push(["chute-clear", 0.6, 1]);
      if (now.stall > 0.55 && old.stall <= 0.55) out.push(["chute-fold", 0.9, 0.8]); if (now.stall < 0.35 && old.stall >= 0.35) out.push(["chute-clear", 0.8, 0.95]);      // it lets go of the air with a slump, and fills again with a thump
      if (now.low > 0.6 && old.low <= 0.6) out.push(["chute-flare", 0.5, 1]);
      // the cloth in the wind: a take of about four seconds that comes up and dies away, and the next begins before it is gone
      if (now.open && (flap -= dt) <= 0) { const k = clamp((body.speed - 5) / 14, 0, 1); flap = 2.8; out.push(["chute-fly", 0.16 + 0.34 * k + (f && !f.over ? 0.2 : 0), 0.92 + 0.2 * k]); }
      if (now.caught && (drag -= dt) <= 0) { drag = 2.4; out.push(["chute-drag", 0.55, 1]); }
      if (f && f.kind === "twists" && now.open && Math.abs(f.turn) > 1.5 && (creak -= dt) <= 0) { creak = 2; out.push(["chute-twist", 0.35, 1]); }
      was = now; return out;
    } };
  }
  const NAMES = ["chute-throw", "chute-open", "chute-caught", "chute-tug", "chute-cut", "chute-clear", "chute-fold", "chute-flare", "chute-fly", "chute-drag", "chute-twist", "chute-land"];
  return { watcher, NAMES };
})();
if (typeof module === "object") module.exports = Cues;
