"use strict";
/* His arms and legs, worked out from where a hand or a foot is: the knee or the elbow goes where the joints on both sides of it allow, and comes round there and never jumps. Shared by topout.js and scramble.js, and taken
   out of topout.js as it was. No page and no graphics in here.

     const limbs = Limbs.make(guy, gap);      // gap(q, r): how far a ball of r metres at q is in the rock
     limbs.at(t); limbs.leg(s, side, { p, Q, air }, pole); limbs.arm(s, side, { p, Q }, pole, tips, still); limbs.on();      // once a picture, sixty a second */
const Limbs = (() => {
  const Fingers = typeof Hands === "object" ? Hands : require("./hands.js"), Joints = typeof Limits === "object" ? Limits : require("./limits.js"), { turn, conj, qmul, slerp } = typeof Person === "object" ? Person : require("./person.js");
  const add = (a, b) => a.map((v, i) => v + b[i]), sub = (a, b) => a.map((v, i) => v - b[i]), mul = (a, k) => a.map((v) => v * k), dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], long = (a) => Math.hypot(...a), unit = (a) => mul(a, 1 / (long(a) || 1)), cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mix = (a, b, t) => a + (b - a) * t, mixed = (a, b, t) => a.map((v, i) => mix(v, b[i], t)), smooth = (t) => { t = clamp(t, 0, 1); return t * t * t * (t * (t * 6 - 15) + 10); }, rad = Math.PI / 180, X = [1, 0, 0], Y = [0, 1, 0], Z = [0, 0, 1], T = Joints.TABLE;
  const about = (n, a) => { const s = Math.sin(a / 2); return [n[0] * s, n[1] * s, n[2] * s, Math.cos(a / 2)]; };
  const between = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b); if (w < 1e-6) return about(unit(cross(a, Math.abs(a[0]) < 0.9 ? X : Y)), Math.PI); const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; };
  const facing = (a, b, a2, b2) => { const q = between(a, a2), n = unit(a2), flat = (v) => unit(sub(v, mul(n, dot(v, n)))), u = flat(turn(q, b)), w = flat(b2); return qmul(about(n, Math.atan2(dot(cross(u, w), n), dot(u, w))), q); };

  /** A line through [when, what] that never overshoots a point and has no corner at one. */
  const through = (keys) => {
    const n = keys.length, t = keys.map((k) => k[0]), v = keys.map((k) => [].concat(k[1])), d = v[0].map((_, j) => v.slice(1).map((b, i) => (b[j] - v[i][j]) / (t[i + 1] - t[i]))), m = d.map((s) => t.map((_, i) => (i === 0 || i === n - 1 || s[i - 1] * s[i] <= 0 ? 0 : 2 * s[i - 1] * s[i] / (s[i - 1] + s[i]))));
    return (at) => { if (at <= t[0]) return v[0].slice(); if (at >= t[n - 1]) return v[n - 1].slice(); let i = 0; while (at > t[i + 1]) i++; const h = t[i + 1] - t[i], u = (at - t[i]) / h, a = u * u * (3 - 2 * u), b = u * (1 - u) * (1 - u) * h, c = -u * u * (1 - u) * h; return v[i].map((p, j) => mix(p, v[i + 1][j], a) + m[j][i] * b + m[j][i + 1] * c); };
  };

  function make(guy, gap) {
    const { id, offset, head } = guy, fist = Fingers.make(guy), hands = {}, H0 = (b) => head[id[b]]; let moment = 0;
    for (const s of ["_l", "_r"]) { const b = fist.built[s], arm = unit(sub(H0("lowerarm" + s), H0("upperarm" + s))), fore = unit(sub(H0("hand" + s), H0("lowerarm" + s))); hands[s] = { run: b.run, palm: b.palm, thumb: b.thumb, fore, elbow: unit(cross(arm, fore)) }; }
    const sideOf = (n) => (n.endsWith("_l") ? 1 : -1), excess = (v, r, k = 4) => Math.max(0, r[0] + k - v, v - r[3] + k), asin = (v) => Math.asin(clamp(v, -1, 1)) / rad, twist = (r, n) => ((2 * Math.atan2(dot(r, n), r[3]) / rad + 540) % 360) - 180, bends = {}, wrists = {}, heels = {};
    /** An arm or a leg, as climb.js bends one: the whole limb rolled so that the joint bends the way a joint does, and the elbow or knee toward pole, or as near to it as hip and ankle, shoulder and wrist allow. It comes round to there from where it was, never at once. end: how the foot or the hand lies. way: 1 a leg, -1 an arm. */
    function reach(s, n, to, pole, end) {
      const side = n.slice(-2), m = sideOf(n), way = n.startsWith("foot") ? 1 : -1, [a, b, c] = (way > 0 ? ["thigh", "calf", "foot"] : ["upperarm", "lowerarm", "hand"]).map((k) => id[k + side]), parent = s.Q[way > 0 ? id.pelvis : id.spine_03];
      const l1 = long(offset[b]), l2 = long(offset[c]), from = s.H[a], w = sub(to, from), far = clamp(long(w), Math.abs(l1 - l2) + (way > 0 ? 0.17 : 0.10), (l1 + l2) * 0.998), d = unit(w), x = (l1 * l1 + far * far - l2 * l2) / (2 * far), y = Math.sqrt(Math.max(0, l1 * l1 - x * x)), u0 = unit(offset[b]), w0 = unit(offset[c]), hinge = way < 0 ? unit(cross(u0, w0)) : unit(sub(X, mul(u0, u0[0]))), square = (v) => unit(sub(v, mul(d, dot(v, d))));
      const bent = (v) => { const upper = unit(add(mul(d, x), mul(v, y))), lower = unit(sub(mul(d, far), add(mul(d, x), mul(v, y)))), normal = unit(cross(upper, lower)); return { qa: facing(u0, hinge, upper, normal), qb: facing(w0, hinge, lower, normal) }; };
      const cost = (v) => {
        const { qa, qb } = bent(v), r = qmul(conj(parent), qa), j = turn(r, u0); let sum = 40 * (1 - dot(v, unit(pole)));
        if (way > 0) { const f = turn(qmul(conj(qb), end), [0, -1, 0]); for (const e of [2 * excess(twist(r, u0), T.hip.twist), excess(asin(m * j[0]), T.hip.out), excess(Math.atan2(-j[1], -j[2]) / rad, T.hip.forward), 0.2 * excess(Math.atan2(m * f[0], -f[1]) / rad, T.ankle.turn), 0.2 * excess(asin(m * turn(qmul(conj(qb), end), X)[2]), T.ankle.roll)]) sum += 2.5 * e * e; const up = unit(add(mul(d, x), mul(v, y))); for (const k of [0.6, 0.8, 1]) { const q = add(from, mul(up, l1 * k)), deep = gap(q, 0.085); if (deep > 0) sum += deep * deep * 90000; } }
        else { for (const e of [excess(twist(r, u0), T.shoulder.twist), excess(asin(-m * j[0]), T.shoulder.across), excess(asin(j[1]), T.shoulder.behind)]) sum += 0.6 * e * e; for (const [v_, lo, hi] of wristed(end, qb, side)) { const e = Math.max(0, lo - v_, v_ - hi) / rad; sum += 0.06 * Math.min(900, e * e); } }
        return sum;
      };
      // Looked for twice in a picture, and kept to after that
      const was = bends[n], again = was && was.at === moment ? was.times : 0; let go = again > 1 ? was.step : 0; const v0 = square(was ? was.v : pole), turned = (k) => turn(about(d, k * rad), v0);
      if (was && again < 2) { let lo = -14, hi = 14; for (let k = 0; k < 9; k++) { const g = (hi - lo) / 3; if (cost(turned(lo + g)) < cost(turned(hi - g))) hi -= g; else lo += g; } go = clamp((lo + hi) / 2 * 0.34, was.go - 1.3, was.go + 1.3); }
      const v = turned(go), { qa, qb } = bent(v); bends[n] = { ...(was || { v, go: 0 }), next: v, step: go, at: moment, times: again + 1 }; guy.swing(s, a, qmul(qa, conj(s.Q[a]))); guy.swing(s, b, qmul(qb, conj(s.Q[b]))); return long(w) - far;
    }
    /** How a wrist is bent on that forearm, and the forearm rolled: [radians, least, most] each, the same three ways limits.js measures them. */
    function wristed(Q, L, s) {
      const m = s === "_l" ? 1 : -1, h = hands[s], r = qmul(conj(L), Q), d = turn(conj(r), h.fore), flat = (v) => unit(sub(v, mul(h.fore, dot(v, h.fore)))), P = turn(r, h.palm), a = flat(mul(h.elbow, m)), p = flat(Math.abs(dot(P, h.fore)) > 0.94 ? turn(r, mul(h.run, -Math.sign(dot(P, h.fore)))) : P), B = T.wrist.bend, D = T.wrist.side, R = T.forearm.roll;
      return [[Math.atan2(-dot(d, h.palm), dot(d, h.run)), (B[0] + 8) * rad, (B[3] - 12) * rad], [Math.asin(clamp(-dot(d, h.thumb), -1, 1)), (D[0] + 7) * rad, (D[3] - 5) * rad], [-m * Math.atan2(dot(cross(a, p), h.fore), dot(a, p)), (R[0] + 5) * rad, (R[3] - 5) * rad]];
    }
    /** As near to Q as a wrist goes on that forearm. */
    function safeHand(Q, L, s) {
      const m = s === "_l" ? 1 : -1, h = hands[s], fore = turn(L, h.fore); for (let k = 0; k < 3; k++) {
        const [b, d, r] = wristed(Q, L, s), B = clamp(...b), D = clamp(...d), R = clamp(...r);
        if (B !== b[0] || D !== d[0]) Q = qmul(between(turn(Q, add(add(mul(h.run, Math.cos(D) * Math.cos(B)), mul(h.palm, -Math.cos(D) * Math.sin(B))), mul(h.thumb, -Math.sin(D)))), fore), Q); if (R !== r[0]) Q = qmul(about(fore, m * (r[0] - R)), Q);
      } return Q;
    }
    /** And as near to Q as an ankle goes on that shin, to the side and round. Up and down is the heel's business. */
    function safeShoe(Q, shin, m) {
      const t = T.ankle, r = qmul(conj(shin), Q), f = turn(r, [0, -1, 0]), pitch = Math.asin(clamp(f[2], -1, 1)), yaw_ = clamp(Math.atan2(f[0], -f[1]), (t.turn[0] + 4) * rad, (t.turn[3] - 4) * rad), F = [Math.sin(yaw_) * Math.cos(pitch), -Math.cos(yaw_) * Math.cos(pitch), Math.sin(pitch)], R = unit(cross(Z, F)), U = cross(F, R), wanted = turn(r, X), a = clamp(Math.atan2(dot(wanted, U), dot(wanted, R)), (t.roll[0] + 6) * rad, (t.roll[3] - 6) * rad);
      return qmul(shin, facing([0, -1, 0], X, F, add(mul(R, Math.cos(a)), mul(U, Math.sin(a)))));
    }
    /** How his toes may lie under that shin: an ankle turns and rolls only so far. The pitch is lift's business. */
    const upOf = (Qf, shin) => Math.asin(clamp(turn(qmul(conj(shin), Qf), [0, -1, 0])[2], -1, 1)) / rad;

    /** A foot: f.p the joint behind his toes, f.Q how his toes lie, f.air 0 on the ground to 1 half way through a step. */
    function leg(s, side, f, pole) {
      const F = id["foot" + side], K = id["calf" + side], ball = id["ball" + side], hip = s.H[id["thigh" + side]], all = (long(offset[K]) + long(offset[F])) * 0.985, lag = f.air * (f.b?.up ? 34 : 14);
      // The heel comes up when the leg is too short, or the ankle will fold no more. His toes stay down
      const ankleAt = (lift) => sub(f.p, turn(qmul(f.Q, about(X, lift * rad)), offset[ball])); let least = Math.max(lag, 0); for (let k = 0; k < 75 && long(sub(ankleAt(least), hip)) > all; k++) least += 1; let lift = Math.max(least, heels[side] ?? 0);
      for (let k = 0; k < 2; k++) { reach(s, "foot" + side, ankleAt(lift), pole, qmul(f.Q, about(X, lift * rad))); const past = upOf(qmul(f.Q, about(X, lift * rad)), s.Q[K]) - (T.ankle.up[3] - 6), was = heels[side] ?? lift; lift = Math.max(least, clamp(lift + past * 0.5, was - 2.5, was + (f.air ? 8 : 4))); } heels[side] = lift;
      let heel = qmul(f.Q, about(X, lift * rad)); for (let k = 0; k < 3; k++) { heel = safeShoe(heel, s.Q[K], sideOf("foot" + side)); reach(s, "foot" + side, sub(f.p, turn(heel, offset[ball])), pole, heel); } s.Q[F] = heel; s.Q[ball] = qmul(f.Q, about(X, (f.air ? lag * 0.8 : 0) * rad)); s.H[ball] = add(s.H[F], turn(heel, offset[ball]));
    }
    /** A hand: h.p where its finger ends are, h.Q how it lies, tips those ends from his wrist. still: it is on something. */
    function arm(s, side, h, pole, tips, still) {
      const i = id["hand" + side], shoulder = s.H[id["upperarm" + side]], need = long(sub(sub(h.p, turn(h.Q, tips)), shoulder)) / 0.554; const held = wrists[side] || (wrists[side] = { Q: h.Q }), most = (still ? 4 : 7) * rad; let q = held.Q;
      if (need > 0.9) { const ja = s.H[id["clavicle" + side]]; guy.swing(s, id["clavicle" + side], slerp([0, 0, 0, 1], between(unit(sub(shoulder, ja)), unit(sub(h.p, ja))), 0.6 * smooth((need - 0.9) / 0.3))); }
      for (let k = 0; k < 6; k++) { reach(s, "hand" + side, sub(h.p, turn(q, tips)), pole, h.Q); const to = safeHand(h.Q, s.Q[id["lowerarm" + side]], side), far = 2 * Math.acos(clamp(Math.abs(to[0] * held.Q[0] + to[1] * held.Q[1] + to[2] * held.Q[2] + to[3] * held.Q[3]), 0, 1)); q = slerp(held.Q, to, far > 1e-6 ? Math.min(0.45, 1, most / far) : 0); } held.next = q;      // there can be two ways to lay a hand within a wrist's reach: he goes from one to the other, and never flickers between them
      const fore = id["lowerarm" + side], axis = unit(offset[i]), r = qmul(conj(s.Q[fore]), q), tw = Math.atan2(dot(r, axis), r[3]) * 2, half = Math.atan2(Math.sin(tw), Math.cos(tw)) * 0.6; guy.swing(s, fore, about(turn(s.Q[fore], axis), half)); guy.swing(s, i, qmul(q, conj(s.Q[i])));
    }
    /** One picture on. */
    const on = () => { for (const e in wrists) if (wrists[e].next) wrists[e].Q = wrists[e].next; for (const n in bends) if (bends[n].next) bends[n] = { v: bends[n].next, go: bends[n].step, at: -1 }; };
    /** A hand or a foot that was somewhere else: how it was bent is forgotten. */
    const loose = (n) => { delete bends[n]; if (n.startsWith("hand")) delete wrists[n.slice(-2)]; else delete heels[n.slice(-2)]; };
    return { hands, fist, leg, arm, on, loose, at: (t) => { moment = t; } };
  }
  return { make, add, sub, mul, dot, long, unit, cross, clamp, mix, mixed, smooth, rad, X, Y, Z, about, between, facing, through };
})();
if (typeof module === "object") module.exports = Limbs;
