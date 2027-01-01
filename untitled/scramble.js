"use strict";
/* Going up, down and across rock too steep to walk on upright and too easy to climb: a scramble. He stands on his feet, hips over them, back tipped forward, and his hands only rest on the rock in front of him.
   RESEARCH.md, "Scrambling", says what it is made after. STEPS below is measured from recordings of real people; how far he leans, how long his steps are and when a hand goes down follow footage, by eye.
   He is not played from a recording: each step is planned on the rock that is there. No page and no graphics in here. tools/scramble-test.mjs tests it; climb.html?study=scramble shows it.

     const c = Scramble.make(guy, ground, [x, y]); c.step(dt, { x, z, fast }); const s = c.pose();      // x to his left, z up the slope, each -1 to 1

   Metres, z up, up the slope toward -y and his left +x, as in climb.js. ground.z(x, y) is how high the rock is. */
const Scramble = (() => {
  const L = typeof Limbs === "object" ? Limbs : require("./limbs.js"), { turn, conj, qmul, slerp } = typeof Person === "object" ? Person : require("./person.js");
  const { add, sub, mul, dot, long, unit, cross, clamp, mix, mixed, smooth, rad, X, Z, about, facing, through } = L;

  /* How a step up goes, in twelfths of the time his foot is in the air. The middle case of steps up of 0.25 to 0.5 m in Carnegie Mellon's recordings 36_04, 36_13, 36_20, 36_28, 13_35 and 14_21: 19 steps
     (RESEARCH.md). rise, fore: how much of their way up and forward his hips have come. foot: how much of its way along the foot has. clear: how high it is over a straight line from where it was to where it lands, 1 at its highest.
     The hips go first: half way up before the foot is a fifth of the way along. Going down is the same backward. */
  const STEPS = { rise: [0, 0.11, 0.26, 0.47, 0.53, 0.68, 0.84, 0.95, 1, 1, 1, 1, 1], fore: [0, 0.09, 0.22, 0.38, 0.50, 0.56, 0.66, 0.75, 0.81, 0.88, 0.91, 0.97, 1], foot: [0, 0.02, 0.07, 0.13, 0.17, 0.23, 0.31, 0.44, 0.59, 0.74, 0.89, 0.98, 1], clear: [0, 0.04, 0.08, 0.24, 0.50, 0.76, 0.97, 1, 0.85, 0.58, 0.28, 0.10, 0] };
  const curve = Object.fromEntries(Object.entries(STEPS).map(([k, v]) => { const f = through(v.map((q, i) => [i / 12, q])); return [k, (u) => f(u)[0]]; }));
  /* By how steep it is, in degrees. far: metres forward a step, seen from above. time: seconds a step. turnout: degrees his toes point out, which an ankle needs on steep rock. tip: degrees his back tips when no hand is down. */
  const by = (keys) => { const f = through(keys); return (a) => f(a)[0]; };
  const FAR = by([[0, 0.50], [20, 0.42], [32, 0.33], [45, 0.24], [60, 0.16]]), TIME = by([[0, 0.60], [20, 0.66], [32, 0.74], [45, 0.84], [60, 1.0]]), TURNOUT = by([[0, 8], [30, 12], [45, 20], [60, 26]]), TIP = by([[0, 4], [15, 8], [30, 17], [42, 28], [60, 32]]);
  const STEEPEST = 60, SOLE = 0.033, WIDE = 0.20, REACH = 1.02, MOST = 48, DOWN = [36, 46], LIFTS = 5;      // STEEPEST: he will not put a foot on anything steeper. REACH: how near straight his arms are with his palms flat on the rock; MOST: degrees he tips to get there. DOWN: a hand goes down past so many degrees, the first and the second; LIFTS: and comes up again that much sooner
  const ARM = /^(clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/, SIDES = ["_l", "_r"], sideOf = (s) => (s === "_l" ? 1 : -1), other = (s) => (s === "_l" ? "_r" : "_l");

  function make(guy, ground, start = [0, 0]) {
    const { id } = guy, names = []; for (const k in id) names[id[k]] = k;
    const slope = (x, y, e = 0.10) => unit([ground.z(x - e, y) - ground.z(x + e, y), ground.z(x, y - e) - ground.z(x, y + e), 2 * e]), steep = (n) => Math.acos(clamp(n[2], -1, 1)) / rad;
    const limbs = L.make(guy, (q, r) => { const n = slope(q[0], q[1]); return (ground.z(q[0], q[1]) - q[2]) * n[2] + r; }), { hands, fist } = limbs, tips = Object.fromEntries(SIDES.map((s) => [s, fist.reach("flat", s)]));
    const heel = turn(about(X, 32 * rad), mul(guy.offset[id.ball_l], -1)), LEG = guy.legs * 0.985, ARMS = (long(guy.offset[id.lowerarm_l]) + long(guy.offset[id.hand_l])) * 0.975, still = guy.solve(guy.going(guy.gait(0), 0, 0)), TALL = still.H[id.pelvis][2] - still.H[id.ball_l][2] + SOLE, chest = long(sub(mixed(still.H[id.upperarm_l], still.H[id.upperarm_r], 0.5), still.H[id.pelvis]));      // TALL: his hips over the ground, standing

    const spot = (s, x, y, out) => { const n = slope(x, y, 0.06), w = (sideOf(s) * out) * rad, d = [Math.sin(w) * 1, -Math.cos(w), 0], f = unit(sub(d, mul(n, dot(d, n)))); return { p: add([x, y, ground.z(x, y)], mul(n, SOLE)), Q: facing([0, -1, 0], Z, f, n), at: [x, y], a: steep(n) }; };
    /** A palm on the rock by his shoulder: `ahead` metres up the slope of square below it. */
    const palm = (s, S, ahead) => { let q = S.slice(); for (let k = 0; k < 4; k++) { const n = slope(q[0], q[1]), d = (q[2] - ground.z(q[0], q[1])) * n[2]; q = sub(q, mul(n, d)); } let n = slope(q[0], q[1]); const up = unit(sub(Z, mul(n, n[2]))), x = q[0] + sideOf(s) * 0.05 + up[0] * ahead, y = q[1] + up[1] * ahead; n = slope(x, y); const w = sideOf(s) * 6 * rad, run = unit(sub([Math.sin(w), -Math.cos(w), 0], mul(n, dot([Math.sin(w), -Math.cos(w), 0], n)))); return { p: add([x, y, ground.z(x, y)], mul(n, 0.011)), run, n }; };
    /** How that hand lies for a shoulder at S: flat on the rock, and its heel up only as far as his arm is too short for that. It turns about his finger ends, which stay. */
    const lain = (s, q, a) => { const c = Math.cos(a), d = Math.sin(a); return facing(hands[s].run, hands[s].palm, sub(mul(q.run, c), mul(q.n, d)), sub(mul(q.n, -c), mul(q.run, d))); }, off = (s, q, a, S) => long(sub(sub(q.p, turn(lain(s, q, a), tips[s])), S));
    const lies = (s, q, S) => { let lo = 0, hi = 50 * rad; if (off(s, q, 0, S) < ARMS) return lain(s, q, 0); for (let k = 0; k < 9; k++) { const a = (lo + hi) / 2; if (off(s, q, a, S) > ARMS) lo = a; else hi = a; } return lain(s, q, hi); };

    let clock = 0, tick = 0, center = start.slice(), step = null, rest = 0, was = null, lean = 8, goal = 8, go = [0, 0], stuck = false, steps = 0, last = "_r", shown = null, older = null, newer = null; const hang = { _l: 0, _r: 0 };
    const a0 = steep(slope(...start)), feet = Object.fromEntries(SIDES.map((s) => [s, spot(s, start[0] + sideOf(s) * WIDE / 2, start[1], TURNOUT(a0))])), arms = Object.fromEntries(SIDES.map((s) => [s, { on: false, w: 0, p: null, at: null, move: null }]));
    /** Where his hips belong over two feet: nearly straight on the lower one and a third of the way to the other. */
    const over = (a, b) => { const low = a.p[2] <= b.p[2] ? a : b, high = low === a ? b : a, k = mix(0.5, 0.36, smooth((high.p[2] - low.p[2]) / 0.08)), wide = Math.hypot(high.at[0] - low.at[0], high.at[1] - low.at[1]) * k; return [mix(a.at[0], b.at[0], 0.5), mix(low.at[1], high.at[1], k), low.p[2] - SOLE + Math.sqrt(Math.max(0.3, (TALL - 0.025) ** 2 - wide * wide))]; };
    let hip = over(feet._l, feet._r), hipV = [0, 0, 0], angle = a0;

    /** The next step, or null: the foot left behind goes, unless there is only rock too steep for it. */
    function plan(want) {
      const k = Math.hypot(want.x, want.z), going = k > 0.2, D = going ? [want.x / k, -want.z / k] : [0, 0], apart = Math.hypot(feet._l.at[1] - feet._r.at[1], feet._l.at[0] - feet._r.at[0] - WIDE); if (!going && apart < 0.07) return null;
      const along = (s) => feet[s].at[0] * D[0] + feet[s].at[1] * D[1], gap = along("_l") - along("_r") - WIDE * D[0]; const s = going ? (Math.abs(gap) < 0.05 ? other(last) : gap < 0 ? "_l" : "_r") : other(last), stand = feet[other(s)];
      for (const size of going ? [1, 0.6, 0.35] : [1]) {
        const a = Math.max(angle, steep(slope(center[0] + D[0] * 0.3, center[1] + D[1] * 0.3))), far = (Math.abs(D[0]) > 0.7 ? 0.17 : FAR(a)) * size * (want.fast ? 1.15 : 1) * (want.z < -0.2 ? 0.85 : 1) * Math.min(1, 0.6 + 0.4 * k), c = going ? [center[0] + D[0] * far, center[1] + D[1] * far] : [stand.at[0] + sideOf(s) * WIDE / 2, stand.at[1]];
        const to = spot(s, c[0] + D[0] * far / 2 + sideOf(s) * WIDE / 2, c[1] + D[1] * far / 2, TURNOUT(a)); if (going && to.a > STEEPEST) continue;
        center = c; last = s; const end = over(to, stand), T = TIME(a) / (want.fast ? 1.3 : 1) * (going ? 1 : 0.8), from = feet[s], drop = to.p[2] - from.p[2]; steps++;
        return { s, from, to, h0: hip.slice(), h1: end, t: 0, T, down: end[2] < hip[2] - 0.02, high: 0.075 + 0.12 * Math.abs(drop), D, a };
      }
      stuck = true; return null;
    }

    function advance(dt, want) {
      go = [mix(go[0], want.x, 0.25), mix(go[1], want.z, 0.25)]; stuck = false;
      if (!step) { step = plan({ x: Math.abs(go[0]) < 0.05 ? 0 : go[0], z: go[1], fast: want.fast }); if (step) reaches(step); }
      let aim = over(feet._l, feet._r);
      if (step) {
        step.t += dt; const u = clamp(step.t / step.T, 0, 1), up = step.down ? 1 - curve.rise(1 - u) : curve.rise(u), fore = step.down ? 1 - curve.fore(1 - u) : curve.fore(u); aim = [mix(step.h0[0], step.h1[0], smooth(u)) - sideOf(step.s) * 0.028 * Math.sin(Math.PI * u), mix(step.h0[1], step.h1[1], fore), mix(step.h0[2], step.h1[2], up)];      // and over the foot that stands
        for (const e of SIDES) { const most = tall(e === step.s ? flying(0.09) : feet[e], e, aim), d = (most - aim[2]) / 0.02; if (d < 20) aim[2] = most - 0.02 * Math.log1p(Math.exp(d)); }      // neither leg is ever too short for where its foot is: his hips come down for it first
        if (u >= 1) { feet[step.s] = step.to; step = null; }
      }
      // A spring to follow it, so that one step runs into the next
      for (let i = 0; i < 3; i++) { const w = 17; hipV[i] += ((aim[i] - hip[i]) * w * w - 2 * w * hipV[i]) * dt; hip[i] += hipV[i] * dt; }
      const n = slope(hip[0], hip[1] - 0.15, 0.25); angle += (steep(n) - angle) * (1 - Math.exp(-dt * 4));
      // How far he tips: as far as his hands need to rest on the rock with long arms, once they are down
      let need = TIP(angle); const hand = clamp((angle - DOWN[0] + 3) / 6, 0, 1); if (hand > 0) { let best = need; for (let a = 10; a <= MOST; a += 1) { const S = shoulder(a); best = a; if (off("_l", palm("_l", S, 0.10), 0, S) <= ARMS * REACH) break; } need = mix(need, best, smooth(hand)); } if (step) need += 2.5 * Math.sin(Math.PI * clamp(step.t / step.T, 0, 1)) - 1; goal = need; lean += (need - lean) * (1 - Math.exp(-dt * 3.5));
      for (const s of SIDES) { const h = arms[s]; if (h.move) { h.move.t += dt; if (h.move.t >= h.move.T) { h.at = h.move.to; h.p = h.at.p; h.move = null; } } if (h.on && !h.move) { const S = shoulder(lean, s); const far = long(sub(h.p, S)); if (far > 0.74 || angle < DOWN[s === "_l" ? 0 : 1] - LIFTS) h.on = false; else if (far > 0.70 && !arms[other(s)].move) sends(s, 0.06, 0.4); } if (!h.on) { h.move = null; h.w = Math.max(0, h.w - dt / 0.5); } }
    }
    const shoulder = (a, s, h = hip) => [h[0] + (s ? sideOf(s) * 0.17 : 0), h[1] - Math.sin(a * rad) * chest, h[2] + Math.cos(a * rad) * chest];
    const sends = (s, ahead, T, h) => { const a = arms[s], S = shoulder(mix(lean, goal, 0.5), s, h); if (long(sub(palm(s, S, ahead).p, S)) > 0.70) { a.on = false; return; } a.left = null; a.begun = a.w; a.move = { t: 0, T, from: a.on && !a.move && a.at ? { p: a.p, at: a.at } : a.now ? { p: sub(a.now.p, hip), Q: a.now.Q, his: true } : null, to: palm(s, shoulder(mix(lean, goal, 0.7), s, h), ahead) }; a.on = true; };
    /** With a foot goes the hand on the other side, if it is steep enough for hands. */
    function reaches(q) { const s = other(q.s), a = arms[s], first = s === "_l" ? 0 : 1, least = DOWN[first] - (a.on ? LIFTS : 0), steepness = Math.max(angle, q.a); if (steepness < least) { a.on = false; return; } sends(s, q.down ? -0.10 : 0.12, Math.max(q.T * 0.72, a.w > 0 ? 0 : 0.70), q.h1); }

    /** The foot that is in the air, `soon` seconds from now. */
    function flying(soon = 0) {
      const g = clamp(((step.t + soon) / step.T - 0.12) / 0.86, 0, 1), d = step.down, w = d ? 1 - curve.foot(1 - g) : curve.foot(g), c = d ? curve.clear(1 - g) : curve.clear(g), q = mixed(step.from.p, step.to.p, w), n = slope(q[0], q[1]); q[2] = Math.max(q[2], ground.z(q[0], q[1]) + SOLE / n[2]);
      return { p: add(q, mul(unit(add(n, [0, 0, 0.6])), step.high * c)), Q: slerp(step.from.Q, step.to.Q, smooth(g)), air: Math.sin(Math.PI * g) };
    }
    /** How high his hips can be over a foot before that leg is straight. */
    const tall = (f, s, h) => { const k = add(f.p, turn(f.Q, heel)), x = k[0] - h[0] - sideOf(s) * 0.113, y = k[1] - h[1]; return k[2] + Math.sqrt(Math.max(0.05, LEG * LEG - x * x - y * y)) + 0.013; };      // heel: with it up off the rock as far as it comes easily

    /** A point kept at least so far off the rock, easing into it. less: taken off again, so that it can touch. */
    const clear = (p, least, less) => { const n = slope(p[0], p[1]), d = (p[2] - ground.z(p[0], p[1])) * n[2], k = (d - least) / 0.03; return add(p, mul(n, least + 0.03 * (k > 20 ? k : Math.log1p(Math.exp(k))) - d - less)); };

    function picture() {
      limbs.at(tick); const t = tick / 60, base = guy.going(guy.gait(0), 0, t), B = lean * 0.42, P = lean * 0.62, moving = step ? Math.sin(Math.PI * clamp(step.t / step.T, 0, 1)) : 0, side = step ? sideOf(step.s) : 0;
      const p = guy.bent(base, { spine_01: [0.40 * B * rad, 0, 0], spine_02: [0.34 * B * rad, 0, 0], spine_03: [0.26 * B * rad, 0, side * moving * 3 * rad], neck_01: [-0.18 * lean * rad, 0, 0], head: [-0.16 * lean * rad, 0, 0] }), free = p.q.slice();
      for (const s of SIDES) { fist.set(p, s, "flat", () => smooth(arms[s].w)); }
      const s = guy.solve(p, qmul(about(Z, -side * moving * 4 * rad), qmul(about([0, 1, 0], side * moving * 2.5 * rad), about(X, P * rad)))); guy.move(s, sub(hip, s.H[id.pelvis]));
      for (const e of SIDES) {
        let f = { ...feet[e], air: 0 }; if (step?.s === e) f = flying();
        const m = sideOf(e); limbs.leg(s, e, f, unit([m * mix(0.16, 0.42, smooth(angle / 50)), -1, 0.35]));
        const h = arms[e]; if (h.on || h.w > 0) {
          const i = id["hand" + e], S = s.H[id["upperarm" + e]], now = { p: add(s.H[i], turn(s.Q[i], tips[e])), Q: s.Q[i] }; let to = h.at ? { p: h.p, Q: lies(e, h.at, S) } : now, fixed = !h.move;
          if (h.move) { const M = h.move, u = smooth(M.t / M.T); if (!M.from) { M.from = { p: sub(now.p, hip), Q: now.Q, his: true }; limbs.loose("hand" + e); } const from = M.from.his ? add(M.from.p, hip) : M.from.p, n = slope(M.to.p[0], M.to.p[1]), high = 0.05 + 0.10 * long(sub(M.to.p, from)); const va = sub(from, S), vb = sub(M.to.p, S), ang = Math.acos(clamp(dot(unit(va), unit(vb)), -1, 1)), round = ang < 0.02 ? mixed(va, vb, u) : mul(unit(add(mul(unit(va), Math.sin((1 - u) * ang)), mul(unit(vb), Math.sin(u * ang)))), mix(long(va), long(vb), u)); to = { p: M.from.his ? add(S, round) : add(mixed(from, M.to.p, u), mul(n, high * Math.sin(Math.PI * u))), Q: slerp(M.from.his ? M.from.Q : lies(e, M.from.at, S), lies(e, M.to, S), u) }; 
            if (M.from.his) to.p = clear(to.p, 0.006 + 0.10 * Math.sin(Math.PI * u), 0.03 * Math.LN2 * u ** 6);      // never through the rock on the way
            if (M.from.his) h.w = Math.max(h.w, mix(h.begun, 1, smooth(M.t / M.T * 1.6))); }
          else if (!h.on) { h.left ||= { p: sub((h.now || h).p, hip), Q: h.now.Q }; to = { p: add(add(h.left.p, hip), mul(slope(h.left.p[0] + hip[0], h.left.p[1] + hip[1]), (1 - h.w) * 0.10)), Q: h.left.Q }; to.p = clear(to.p, 0.006 + 0.10 * smooth((1 - h.w) * 2.5), 0.03 * Math.LN2 * h.w ** 6); fixed = false; }
          h.now = to; limbs.arm(s, e, to, unit([m * 0.6, 0.5, -0.3]), tips[e], fixed);
        } else if (h.now) { h.p = h.at = h.left = h.now = null; limbs.loose("hand" + e); }
      }
      limbs.on(); const out = guy.posed(s, [0, 0, 0, 1]);
      // An arm with nothing to hold hangs from his shoulder, a little out and forward for balance
      const loose = { q: free, t: out.t }; for (const e of SIDES) { const m = sideOf(e), i = id["upperarm" + e], k = id["lowerarm" + e]; loose.q[i] = qmul(about(X, -lean * 0.72 * rad), qmul(about([0, 1, 0], -m * (0.06 + 0.10 * moving)), loose.q[i])); loose.q[k] = qmul(about(X, -(0.10 + lean * 0.006)), loose.q[k]); const w = smooth(arms[e].w);
        const mine = (j) => ARM.test(names[j]) && names[j].endsWith(e), hung = loose.q[i]; loose.q[i] = qmul(about(X, hang[e]), hung);
        if (w < 1) { const g = guy.solve({ q: out.q.map((q, j) => (mine(j) ? loose.q[j] : q)), t: out.t }), d = Math.min(...["index_03", "pinky_03", "thumb_03"].map((b) => { const q = g.H[id[b + e]]; return (q[2] - ground.z(q[0], q[1])) * slope(q[0], q[1])[2]; })); hang[e] = Math.max(0, hang[e] + (0.08 - d) * 0.45); }      // and never in the rock: it swings back as far as it has to
        if (w < 1) for (let j = 0; j < guy.N; j++) if (mine(j)) out.q[j] = slerp(loose.q[j], out.q[j], w); }
      return out;
    }
    newer = older = picture();
    return {
      step(dt, want = { x: 0, z: 0 }) { clock += Math.min(dt, 0.1); shown = null; while (tick / 60 < clock - 1e-6) { tick++; advance(1 / 60, want); older = newer; newer = picture(); } },
      pose() { if (!shown) { const f = clamp(1 - (tick / 60 - clock) * 60, 0, 1); shown = guy.solve(f > 0.999 ? newer : guy.blend(older, newer, f)); } return shown; },
      get body() { return { p: hip, v: hipV }; }, get feet() { return feet; }, get moving() { return step; }, get hands() { return arms; }, get lean() { return lean; }, get angle() { return angle; }, get stuck() { return stuck; }, get steps() { return steps; }, tip: (s, e) => add(s.H[id["hand" + e]], turn(s.Q[id["hand" + e]], tips[e])), shod: () => [null, null, null, null], slope, STEPS
    };
  }
  return { make, STEPS, STEEPEST };
})();
if (typeof module === "object") module.exports = Scramble;
