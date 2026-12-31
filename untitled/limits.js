"use strict";
/* How far each of his joints goes, and how far each is bent in any pose. No page and no graphics in here. tools/limits-test.mjs holds every move he has against it; the game does not load it.

   Ric, 2026-12-30: "would it be a good idea to do % for each knuckle and limb and hips for how far they are allowed to move. that way when we do animations they cant do anything completely unrealistic?"
   It is in degrees, because that is how joints are measured, and share() turns one into the % he asked for: 100 is as far as that joint goes.

   Each way a joint goes has four numbers: [never past, usually past, usually up to, never past]. Between the inner two is what most people do without trying; from there to the outer two is a stretch, or a push from outside.
   The inner ones are the usual clinical figures (hip, knee, elbow, shoulder and ankle as in the CDC's study, https://archive.cdc.gov/www_cdc_gov/ncbddd/jointrom/index.html; neck and back as in
   https://clik.dva.gov.au/revocation-garp-4/medical-impairment/part-system-specific-assessment/chapter-3-impairment-spine-and-limbs/part-35-ranges-joint-movement/table-351-average-ranges-joint-movements;
   wrist and fingers as in the AAOS tables), rounded. The outer ones are judged, for a fit and limber man. Those are for one joint at a time: a pose with every joint in range can still be wrong. */
const Limits = (() => {
  const { turn, conj, qmul } = typeof Person === "object" ? Person : require("./person.js"), Fingers = typeof Hands === "object" ? Hands : require("./hands.js");
  const sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], unit = (a) => mul(a, 1 / (Math.hypot(...a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const deg = 180 / Math.PI, asin = (v) => Math.asin(Math.max(-1, Math.min(1, v))) * deg, atan = (y, x) => Math.atan2(y, x) * deg, wrap = (a) => ((a + 540) % 360) - 180;

  const TABLE = {
    neck: { forward: [-80, -45, 45, 70], side: [-55, -45, 45, 55], twist: [-90, -80, 80, 90] },                      // his head from his chest
    back: { forward: [-45, -30, 90, 100], side: [-45, -30, 30, 45], twist: [-55, -35, 35, 55] },                     // his chest from his hips
    shoulder: { behind: [-91, -90, 60, 70], across: [-91, -90, 45, 60], twist: [-110, -90, 90, 110] },               // the upper arm from his chest. across: past straight ahead, over his chest. twist: from how it hangs
    elbow: { bend: [-10, 0, 145, 158], sideways: [-15, -10, 10, 15] },
    forearm: { roll: [-95, -80, 80, 95] },                                                                           // 0 is thumb up; more is palm up, less is palm down
    wrist: { bend: [-90, -70, 80, 90], side: [-45, -30, 20, 30] },                                                   // bend: more is toward the palm. side: more is toward the thumb
    hip: { forward: [-35, -18, 125, 140], out: [-40, -25, 45, 65], twist: [-60, -45, 45, 60] },
    knee: { bend: [-10, 0, 142, 160], sideways: [-15, -8, 8, 15] },
    ankle: { up: [-65, -50, 20, 38], roll: [-40, -30, 30, 40], turn: [-35, -20, 20, 35] },                           // up: toes toward the shin; less is pointed
    toes: { up: [-50, -40, 70, 90] },
    knuckle: { bend: [-45, -20, 92, 100], apart: [-30, -20, 20, 30] }, middle: { bend: [-10, -2, 110, 120] }, end: { bend: [-30, -10, 75, 90] },
    thumb: { middle: [-15, -10, 60, 75], end: [0, 0, 80, 95] }
  };

  function make(guy) {
    const { id, head } = guy, hands = Fingers.make(guy).built, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], way = (a, b) => unit(sub(head[id[b]], head[id[a]])), built = {};
    for (const [s, m] of [["_l", 1], ["_r", -1]]) {
      const arm = way("upperarm" + s, "lowerarm" + s), fore = way("lowerarm" + s, "hand" + s), thigh = way("thigh" + s, "calf" + s), shin = way("calf" + s, "foot" + s);
      built[s] = { m, arm, fore, thigh, shin, elbow: unit(cross(arm, fore)), knee: unit(sub(X, mul(thigh, dot(X, thigh)))) };
    }
    const twist = (r, d) => wrap(2 * atan(dot(r, d), r[3])), rel = (s, a, b) => qmul(conj(s.Q[id[a]]), s.Q[id[b]]);      // how b is turned from a, and how much of a turn goes round a line
    const hinge = (r, u, v, n) => { const w = turn(r, v); return { bend: atan(dot(cross(u, w), n), dot(u, w)), sideways: asin(dot(w, n)) - asin(dot(v, n)) }; };
    const trunk = (r) => { const u = turn(r, Z); return { forward: atan(-u[1], u[2]), side: asin(u[0]), twist: twist(r, Z) }; };

    /** Every joint of a pose from guy.solve(), as { "wrist_l bend": degrees }. */
    function read(s) {
      const o = {}, put = (joint, all) => { for (const k in all) o[joint + " " + k] = all[k]; };
      put("neck", trunk(rel(s, "spine_03", "head"))); put("back", trunk(rel(s, "pelvis", "spine_03")));
      for (const e of ["_l", "_r"]) {
        const b = built[e], { m } = b, h = hands[e];
        { const r = rel(s, "spine_03", "upperarm" + e), d = turn(r, b.arm); put("shoulder" + e, { behind: asin(d[1]), across: asin(-m * d[0]) }); if (dot(d, b.arm) > -0.75) { const t = twist(r, b.arm); o[`shoulder${e} twist`] = t; } }      // nearly opposite to how it hangs, twist means nothing
        put("elbow" + e, hinge(rel(s, "upperarm" + e, "lowerarm" + e), b.arm, b.fore, b.elbow));
        { const r = rel(s, "lowerarm" + e, "hand" + e), palm = turn(r, h.palm), d = turn(conj(r), b.fore), f = b.fore, flat = (v) => unit(sub(v, mul(f, dot(v, f)))), a = flat(mul(b.elbow, m)), p = flat(Math.abs(dot(palm, f)) > 0.94 ? turn(r, mul(h.run, -Math.sign(dot(palm, f)))) : palm);
          o[`forearm${e} roll`] = -m * atan(dot(cross(a, p), f), dot(a, p)); put("wrist" + e, { bend: atan(-dot(d, h.palm), dot(d, h.run)), side: asin(-dot(d, h.thumb)) }); }
        { const r = rel(s, "pelvis", "thigh" + e), d = turn(r, b.thigh); put("hip" + e, { forward: atan(-d[1], -d[2]), out: asin(m * d[0]), twist: twist(r, b.thigh) }); if (Math.hypot(d[1], d[2]) < 0.3) delete o[`hip${e} forward`]; }
        put("knee" + e, hinge(rel(s, "thigh" + e, "calf" + e), b.thigh, b.shin, b.knee));
        { const r = rel(s, "calf" + e, "foot" + e), f = turn(r, [0, -1, 0]); put("ankle" + e, { up: asin(f[2]), roll: asin(m * turn(r, X)[2]), turn: Math.abs(f[2]) > 0.94 ? 0 : atan(m * f[0], -f[1]) }); o[`toes${e} up`] = asin(turn(rel(s, "foot" + e, "ball" + e), [0, -1, 0])[2]); }
        for (const n of Fingers.FINGERS) {
          const f = h.f[n], a = turn(rel(s, "hand" + e, n + "_01" + e), way(n + "_01" + e, n + "_02" + e)), q = rel(s, n + "_02" + e, n + "_03" + e), v = turn(rel(s, n + "_01" + e, n + "_02" + e), way(n + "_02" + e, n + "_03" + e)), u = way(n + "_01" + e, n + "_02" + e), up = (w) => atan(dot(w, h.palm), dot(w, unit(cross(h.palm, f.hinge))));
          put(`${n} knuckle${e}`, { bend: atan(dot(a, h.palm), Math.hypot(dot(a, h.run), dot(a, h.thumb)) * (dot(a, h.run) < 0 ? -1 : 1)), apart: Math.abs(dot(a, h.palm)) > 0.8 ? 0 : asin(dot(a, h.thumb)) }); o[`${n} middle${e} bend`] = wrap(up(v) - up(u)); o[`${n} end${e} bend`] = twist(q, f.hinge) + 6;
        }
        const t = (n) => way(`thumb_0${n}${e}`, `thumb_0${n + 1}${e}`); o[`thumb${e} middle`] = Math.acos(Math.min(1, dot(t(1), turn(rel(s, "thumb_01" + e, "thumb_02" + e), t(2))))) * deg; const r = rel(s, "thumb_02" + e, "thumb_03" + e); o[`thumb${e} end`] = 2 * Math.acos(Math.min(1, Math.abs(r[3]))) * deg;
      }
      return o;
    }
    return { read, over: (s) => { const o = read(s), bad = []; for (const k in o) { const p = past(k, o[k]); if (p > 0) bad.push({ what: k, at: o[k], past: p }); } return bad; } };
  }
  const range = (what) => { const [a, b, c] = what.split(" "), joint = (c ? b : a).replace(/_[lr]$/, ""); return TABLE[joint][c || b]; };
  /** Degrees past the furthest it can go; 0 or less is in range. */
  const past = (what, at) => { const [lo, , , hi] = range(what); return Math.max(lo - at, at - hi); };
  /** How much of its way a joint has gone, in %: 100 is as far as it goes. */
  const share = (what, at) => { const [lo, , , hi] = range(what); return at < 0 && lo < 0 ? at / lo * 100 : at / hi * 100; };
  return { TABLE, make, range, past, share };
})();
if (typeof module === "object") module.exports = Limits;
