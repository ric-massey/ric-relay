"use strict";
/* Getting over the top of a wall and standing up on it: a mantel. climb.js climbs the face; this takes him from his last holds under the edge until he stands, and ends in the pose he stands in, for the walk to go on from.
   What it is made after: RESEARCH.md, "Getting over the top". The order and the times are authored from stills of real climbers, not motion capture. Nothing in it is a stored pose: his hands and feet go from
   place to place, his hips and back follow a line between, and every arm and leg is worked out from those and kept within limits.js. No page and no graphics in here. tools/topout-test.mjs tests it; climb.html?study=top shows it.

     if (TopOut.ready(climber, wall)) { const top = TopOut.make(guy, wall, climber); ... top.step(dt); const s = top.pose(); if (top.done) ... top.feet }

   Metres, z up, the rock toward -y and his left +x, as in climb.js. The wall needs `top`, how high its edge is. It may have over(x, y), how high the ground on top is at a place; without it the top is flat. */
const TopOut = (() => {
  const C = typeof Climb === "object" ? Climb : require("./climb.js"), L = typeof Limbs === "object" ? Limbs : require("./limbs.js"), { turn, conj, qmul, slerp } = typeof Person === "object" ? Person : require("./person.js");
  const { add, sub, mul, dot, long, unit, cross, clamp, mix, mixed, smooth, rad, X, Y, Z, about, between, facing, through } = L;
  const NAMES = ["hand_l", "hand_r", "foot_l", "foot_r"], sideOf = (n) => (n.endsWith("_l") ? 1 : -1);

  const SOLE = 0.033, REACH = 0.62, HIPS = 1.02;                                                        // SOLE: from the joint behind his toes down to what he stands on. REACH: how far under the edge his lower hand may still be when he starts, HIPS: and his hips, or the edge is out of that hand's reach
  /** Whether he can go for it from here: one hand on the edge, or as good as, the other not far below, and nothing on its way anywhere. */
  function ready(climber, wall) { if (wall.top === undefined || climber.busy || wall.top - climber.body.p[2] > HIPS) return false; const a = ["hand_l", "hand_r"].map((n) => wall.top - climber.limb[n].p[2]); return Math.min(...a) < 0.10 && Math.max(...a) < REACH && !NAMES.some((n) => climber.limb[n].p.how?.hip); }

  function make(guy, wall, climber) {
    const { id } = guy, top = wall.top, limbs = L.make(guy, (q, r) => Math.min(wall.y(q[0], q[2]) + r - q[1], over(q[0], q[1]) + r - q[2])), { hands, fist } = limbs;
    const first = climber.pose(), began = guy.posed(first, [0, 0, 0, 1]), H = (b) => first.H[id[b]].slice(), Q = (b) => first.Q[id[b]].slice();
    const mid = clamp((climber.limb.hand_l.p[0] + climber.limb.hand_r.p[0]) / 2, H("pelvis")[0] - 0.25, H("pelvis")[0] + 0.25), face = Math.max(...[-0.3, -0.15, 0, 0.15, 0.3].map((x) => wall.y(mid + x, top - 0.05))), over = wall.over || (() => top);
    let bulge = 0; for (const x of [-0.3, -0.15, 0, 0.15, 0.3]) for (let z = 0.1; z < 1; z += 0.1) bulge = Math.max(bulge, Math.min(0.15, wall.y(mid + x, top - z) - face));      // rock that sticks out under the edge, for his knees
    /** A place on top: so far to his left, so far in from the edge. */
    const on = (x, d, up = 0) => { const p = [mid + x, face - d, 0]; p[2] = over(p[0], p[1]) + up; return p; }, at = (x, d, z) => [mid + x, face - d, top + z];

    // --- where each hand and foot is, and when it goes where. A hand is where its finger ends are; a foot is the joint behind his toes, and Q how his toes lie
    const limb = {}, tipsAt = (shape, s) => fist.reach(shape, s);
    for (const n of NAMES) { const s = n.slice(-2), l = climber.limb[n]; limb[n] = n.startsWith("hand") ? [{ p: first.H[id[n]].map((v, i) => v + turn(Q(n), tipsAt(l.p.how?.shape || l.p.shape || "jug", s))[i]), Q: Q(n), shape: l.p.how?.shape || l.p.shape || "jug", to: 0 }] : [{ p: H("ball" + s), Q: Q("ball" + s), lift: 0, to: 0, free: false }]; }
    const go = (n, t, long_, place) => limb[n].push({ from: t, to: t + long_, ...place });
    const lip = (n) => { const s = n.slice(-2), m = sideOf(n), x = clamp(climber.limb[n].p[0], mid + (m > 0 ? 0.16 : -0.34), mid + (m > 0 ? 0.34 : -0.16)); return { p: [x, face - 0.045, over(x, face - 0.03) + 0.004], Q: facing(hands[s].run, hands[s].palm, unit([0, -0.72, 0.30]), [0, -0.55, -0.85]), shape: "jug" }; };
    /** A palm flat on top. out: degrees its fingers turn outward; with his elbow up and out they have to turn in, or his wrist is wrung and the elbow drops. */
    const palm = (n, x, d, out) => { const s = n.slice(-2), m = sideOf(n); return { p: on(m * x, d, 0.004), Q: facing(hands[s].run, hands[s].palm, [m * Math.sin(out * rad), -Math.cos(out * rad), 0], [0, 0, -1]), shape: "flat" }; };
    /** A foot on the face: on the nearest thing there is to stand on, or else the sole against bare rock. */
    const step = (n, x, z) => { const m = sideOf(n), g = [mid + m * x, top + z], h = wall.near(g[0], g[1], 0.16).filter((h) => !h.side && h.z < top - 0.25).sort((a, b) => Math.hypot(a.x - g[0], a.z - g[1]) - Math.hypot(b.x - g[0], b.z - g[1]))[0], c = h ? C.contact(h, n, "inside edge") : C.contact({ x: g[0], y: wall.y(...g) + 0.006, z: g[1] }, n, "smear"); const Q_ = about(Z, m * 14 * rad); return { p: sub([c[0], c[1], c[2]], turn(Q_, [0, -0.070, -0.033])), Q: Q_, wall: true }; };
    const flat = (n, x, d, out) => ({ p: on(sideOf(n) * x, d, SOLE), Q: about(Z, sideOf(n) * out * rad), up: true });

    let t = 0.15; for (const n of ["hand_l", "hand_r"].sort((a, b) => climber.limb[b].p[2] - climber.limb[a].p[2])) if (top - climber.limb[n].p[2] > 0.10) { go(n, t, 0.85, lip(n)); t += 0.95; } else limb[n][0].eased = lip(n).Q;      // both hands on the edge, and one that is there already comes round to the way he holds an edge
    // His feet walk up under him, the lower one each time, until they are as high as he can have them before he pulls: no step higher than his hips leave room for, and his hips no higher than the other leg is long
    const t0 = t, foot = { foot_l: climber.limb.foot_l.p[2] - top, foot_r: climber.limb.foot_r.p[2] - top }, lower = () => (foot.foot_l < foot.foot_r ? "foot_l" : "foot_r"), other = (n) => (n === "foot_l" ? "foot_r" : "foot_l"), risen = []; let a = t, hz = H("pelvis")[2] - top; const grow = clamp(Math.min(foot.foot_l, foot.foot_r) + 0.82 - hz, 0, t > 0.5 ? 0.08 : 0.02); hz += grow;
    for (let k = 0; k < 7 && Math.min(foot.foot_l, foot.foot_r) < -0.95; k++) { const n = lower(), to = (hz = Math.max(hz, Math.min(-0.42, hz + 0.28, foot[other(n)] + 0.80)), Math.max(foot[n], Math.min(-0.86, hz - 0.50))); go(n, a, 0.66, step(n, 0.18, to)); foot[n] = to; risen.push([a + 0.5, n, hz]); a += 0.64; }
    const low = lower(), lead = other(low), A = sideOf(lead), leadHand = A > 0 ? "hand_l" : "hand_r", lastHand = A > 0 ? "hand_r" : "hand_l";      // lead: the foot that comes up on top first, the one that is higher already
    const b = a + 0.45; go(leadHand, b + 0.40, 0.74, palm(leadHand, 0.25, 0.23, -15)); go(lead, b + 1.10, 0.70, step(lead, 0.20, -0.62)); go(lastHand, b + 1.70, 0.74, palm(lastHand, 0.26, 0.25, -15)); go(low, b + 2.40, 0.70, step(low, 0.15, -0.50));      // a hand turned over, a foot up, the other hand, the other foot
    const c = b + 3.15; go(lastHand, c, 0.45, palm(lastHand, 0.25, 0.37, 0)); go(leadHand, c + 0.42, 0.45, palm(leadHand, 0.27, 0.39, 0)); go(lead, c + 0.70, 1.1, flat(lead, 0.13, 0.25, 12));
    const d = c + 2.15; go(low, d, 1.0, flat(low, 0.11, 0.375, 9));
    const e = d + 0.95, end = e + 1.75;      // e: both feet under him, and his hands come up last

    // --- his body: hips, how far they tip, how far his back bends, a lean to the side, and where his head looks
    const h0 = H("pelvis"), x = (k) => k * A, up = (z) => Math.max(z, h0[2] - top + 0.02), out = clamp(h0[1] - face, 0.40, 0.50), hips = through([[0, h0], [t0, at(0, -Math.min(out, h0[2] - top < -0.75 ? 0.40 : 0.5), h0[2] - top + grow)], ...risen.map(([when, n, z]) => [when, at(-0.05 * sideOf(n), -out, z)]), [b + 0.2, at(x(-0.05), -0.46, Math.max(hz, -0.40))], [b + 0.8, at(x(-0.06), -0.43, up(-0.26))], [b + 1.5, at(x(-0.05), -0.41, -0.17)], [b + 2.1, at(x(0.06), -0.39, -0.07)], [b + 2.75, at(x(0.05), -0.39, 0.05)], [c + 0.1, at(x(0.03), -0.34, 0.15)], [c + 0.85, at(x(-0.06), -0.29, 0.34)], [c + 1.45, at(x(-0.06), -0.24, 0.45)], [d - 0.1, at(x(-0.02), -0.14, 0.46)], [d + 0.35, at(x(0.07), 0.05, 0.49)], [e, at(x(0.06), 0.15, 0.55)], [e + 0.75, at(x(0.03), 0.165, 0.77)], [end, at(x(0.01), 0.17, 0)]].map((k, i, all) => (i === all.length - 1 ? [k[0], add(on(x(0.01), 0.17), [0, 0, 1.008])] : k)));
    const tip = through([[a, 4], [b, 2], [b + 0.75, 14], [b + 2.1, 24], [b + 2.75, 32], [c + 0.1, 36], [c + 0.85, 25], [d - 0.3, 28], [d + 0.3, 50], [e, 48], [e + 0.75, 26], [end, 0]]), bend = through([[a, 4], [b, 8], [b + 0.75, 18], [b + 2.1, 26], [b + 2.75, 24], [c + 0.1, 22], [c + 0.85, 46], [d - 0.3, 50], [d + 0.3, 42], [e, 42], [e + 0.75, 26], [end, 0]]);
    const roll = through([[a, 0], [b + 0.3, 0], [b + 0.8, 5 * A], [b + 2.1, -5 * A], [b + 2.8, 0], [c + 0.2, -3 * A], [c + 1.3, 6 * A], [d + 0.4, -4 * A], [e, 0]]), yaw = through([[a, 0], [b + 0.4, 0], [b + 0.9, -7 * A], [b + 2.1, 6 * A], [b + 2.8, 0], [c + 1.3, -8 * A], [d + 0.5, 6 * A], [e, 2 * A], [end, 0]]), look = through([[a, -0.25], [b, -0.35], [b + 2.1, 0.15], [c, 0.05], [d, 0.05], [e, -0.05], [end, 0]]);
    /** Which way each elbow and knee goes, from where it is as he starts. */
    const poleOf = (n) => { const s = n.slice(-2), [i, j, k] = n.startsWith("hand") ? ["upperarm", "lowerarm", "hand"] : ["thigh", "calf", "foot"], A_ = H(i + s), w = unit(sub(H(k + s), A_)), v = sub(H(j + s), A_); return unit(sub(v, mul(w, dot(v, w)))); };
    const poles = {}; for (const n of ["hand_l", "hand_r"]) { const m = sideOf(n), t_ = n === leadHand ? b + 0.45 : b + 1.75; poles[n] = through([[0, poleOf(n)], [b, unit([m * 0.55, 0.55, -0.6])], [t_ + 0.45, unit([m * 0.75, 0.50, 0.55])], [b + 2.7, unit([m * 0.75, 0.65, 0.35])], [c + 1, unit([m * 0.75, 0.75, 0])], [end, unit([m * 0.7, 0.8, 0])]]); }
    for (const n of ["foot_l", "foot_r"]) { const m = sideOf(n); poles[n] = through([[0, poleOf(n)], [b, unit([m * 0.6, -0.6, 0.6])], [c + 0.2, unit([m * 0.5, -0.8, 0.4])], [c + 1.3, unit([m * 0.55, -0.75, 0.45])], [e, unit([m * 0.32, -0.95, 0.2])], [end, unit([m * 0.10, -1, 0])]]); }

    let clock = 0;
    /** Where a hand or a foot is at a moment: on something, or on its way from one thing to the next. */
    function where(n, t) {
      const list = limb[n], foot = n.startsWith("foot"), m = sideOf(n); let i = 0; while (i + 1 < list.length && t >= list[i + 1].from) i++; const to = list[i]; const lies = (l) => (l.eased ? slerp(l.Q, l.eased, smooth(t / 1.1)) : l.Q); if (!i || t >= to.to) return { p: to.p, Q: lies(to), air: 0, a: to, b: to, w: 1 };
      const was = list[i - 1], w = (t - to.from) / (to.to - to.from), k = smooth(w), P = was.p, R = to.p; let p1, p2;
      if (foot && to.up && was.wall !== undefined) { p1 = add(P, [m * 0.12, 0.30, 0.34]); p2 = add(R, [m * 0.12, 0.30, 0.26]); } else if (foot) { p1 = add(P, [m * 0.03, 0.13, 0.05]); p2 = add(R, [m * 0.03, 0.13, 0.06]); } else { const up = 0.07 + 0.25 * long(sub(R, P)); p1 = add(P, [m * 0.24, P[2] < top - 0.1 ? 0.19 : 0.03, up]); p2 = add(R, [m * 0.10, P[2] < top - 0.1 ? 0.12 : 0.02, up]); }
      const u = 1 - k, p = [0, 1, 2].map((j) => u * u * u * P[j] + 3 * u * u * k * p1[j] + 3 * u * k * k * p2[j] + k * k * k * R[j]); return { p, Q: slerp(lies(was), to.Q, smooth(foot ? (w - 0.1) / 0.8 : (w - 0.22) / 0.66)), air: Math.sin(Math.PI * w), a: was, b: to, w };
    }
    let shown = null, shownAt = -1, tick = -1, older = null, newer = null;
    /** Worked out sixty times a second whatever the screen does, and between two of those a mix of them: how his arms and legs come round goes by what they did before, and would differ from screen to screen. */
    function pose() {
      if (shownAt === clock) return shown; const k = clock * 60, i = Math.floor(k + 1e-4), f = k - i, part = f > 1e-3; while (tick < i + (part ? 1 : 0)) { older = newer; newer = picture(++tick / 60); }
      shownAt = clock; return (shown = guy.solve(part && older ? guy.blend(older, newer, f) : newer));
    }
    function picture(t) {
      limbs.at(t); const now = guy.going(guy.gait(0), 0, Math.max(0, t - end)), P = tip(t)[0], B_ = bend(t)[0], L = look(t)[0], rise = smooth((t - e) / (end - e)), more = { spine_01: [0.45 * B_ * rad, 0, 0], spine_02: [0.33 * B_ * rad, 0, 0], spine_03: [0.22 * B_ * rad, 0, 0], neck_01: [-0.35 * (P + B_) * rad * 0.6 + L * 0.4, 0, 0], head: [-0.25 * (P + B_) * rad * 0.6 + L * 0.5, 0, 0] };
      const p = guy.bent(now, more), rests = p.q.map((q) => q), spots = {}; for (const n of NAMES) spots[n] = where(n, t);
      for (const s of ["_l", "_r"]) { const h = spots["hand" + s], k = h.w; if (h.a === h.b) fist.set(p, s, h.b.shape); else { fist.set(p, s, h.a.shape); fist.set(p, s, "reach", () => smooth((k - 0.06) / 0.4)); fist.set(p, s, h.b.shape, () => smooth((k - 0.5) / 0.5)); } }
      const whole = qmul(about(Z, yaw(t)[0] * rad), qmul(about(Y, roll(t)[0] * rad), about(X, P * rad))), s = guy.solve(p, whole); const hip_ = hips(t); hip_[1] += bulge * smooth((top + 0.25 - hip_[2]) / 0.3) * smooth(t / 0.8); guy.move(s, sub(hip_, s.H[id.pelvis]));
      for (const side of ["_l", "_r"]) {
        limbs.leg(s, side, spots["foot" + side], poles["foot" + side](t)); const h = spots["hand" + side]; limbs.arm(s, side, h, poles["hand" + side](t), mixed(tipsAt(h.a.shape, side), tipsAt(h.b.shape, side), smooth(h.w)), h.a === h.b);
      }
      limbs.on();
      let out = guy.posed(s, [0, 0, 0, 1]);
      if (t > e - 0.35) for (const side of ["_l", "_r"]) { const w = smooth((t - e + 0.35 - ("hand" + side === leadHand ? 0.16 : 0)) / 1.35); for (let i = 0; i < guy.N; i++) if (ARM.test(names[i]) && names[i].endsWith(side)) out.q[i] = slerp(out.q[i], now.q[i], w); }      // his hands leave last, and come up to his sides as he stands
      if (t < 0.7) out = guy.blend(began, out, smooth(t / 0.7)); return out;
    }
    const ARM = /^(clavicle|upperarm|lowerarm|hand|index|middle|ring|pinky|thumb)/, names = []; for (const k in id) names[id[k]] = k;
    return { step(dt) { clock = Math.min(end + 60, clock + dt); }, pose, limb, seconds: end, get clock() { return clock; }, get done() { return clock >= end; }, get body() { return { p: hips(clock) }; }, where: (n) => where(n, clock), tip: (s, side) => add(s.H[id["hand" + side]], turn(s.Q[id["hand" + side]], tipsAt(where("hand" + side, clock).b.shape, side))), marks: { a, b, c, d, e, end }, lead, feet: () => ["foot_l", "foot_r"].map((n) => limb[n].at(-1).p.slice()) };
  }
  return { make, ready };
})();
if (typeof module === "object") module.exports = TopOut;
