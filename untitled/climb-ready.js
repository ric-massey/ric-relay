"use strict";
/* The climber made ready while he walks up to the rock, so that taking hold of it never stops the picture (Ric, 2027-01-01). Climb.make does in one go what settle(ms) does here a little at a time.
   No page and no graphics in here. tools/prepare-test.mjs holds it against Climb.make.

     const ready = ClimbReady.make(guy);
     ready.aim(wall, [x, z]);      // every picture while there is rock in front of him: where he would take hold. The same wall object for the same rock
     ready.work(2);                // every picture: at most about so many milliseconds
     ready.take([x, z])            // he takes hold: the climber, or null if there is none for that place yet
     ready.drop();                 // he has walked off

   He is made for one place. Walking on a little keeps him, and further starts again: NEAR is how far. The wall has to be there first; on the real map holds.js finds it in a worker. */
const ClimbReady = (() => {
  const C = typeof Climb === "object" ? Climb : require("./climb.js"), NEAR = 0.35;
  function make(guy) {
    let now = null; const close = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]) <= NEAR;
    return {
      aim(wall, start) { if (now && now.wall === wall && close(now.start, start)) return; now = { wall, start: start.slice(), climber: null, done: false }; },
      /** Making him and settling him are never in the same picture. */
      work(ms = 2) { if (!now || now.done) return !!now; if (!now.climber) now.climber = C.make(guy, now.wall, now.start, true); else now.done = now.climber.settle(ms); return now.done; },
      take(start) { if (!now?.done || !close(now.start, start)) return null; const c = now.climber; now = null; return c; },
      drop() { now = null; }, get done() { return !!now?.done; }
    };
  }
  return { make, NEAR };
})();
if (typeof module === "object") module.exports = ClimbReady;
