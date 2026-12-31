"use strict";
/* His body when it is falling. Fifteen solid parts, joined as a skeleton is, falling and hitting things, and muscles that fight the fall.

   Ric, 2026-12-30, of the limp one: "when people fall they dont do full ragdoll tho right?" So while he is awake each joint pulls toward a pose that
   suits the moment (think(), below), no harder than a strong man could: arms wheeling, legs down for the landing, hands out if he is going on to
   his face, chin in if on to his back, then curled up until he stops. A hard knock weakens him, and one on the head puts him out: then he is limp.

   Every part starts as it stands in his rest pose (tools/person.py: metres, Z up, he faces -Y, his left is +X), so a part's `q` and `x` say how far it
   has been turned and moved from there, and `bones()` hands the game exactly that for his skeleton. The world is one function, `touch(x, y, z, r)`: is a
   ball of radius r here in something? It gives null, or [nx, ny, nz, depth]. No page and no graphics in here: `node untitled/tools/ragdoll-test.mjs`.

   The method is position based (Müller and others, "Detailed Rigid Body Simulation with Extended Position Based Dynamics", 2020): each small step
   moves every part freely, then puts right whatever is wrong, joints first, and takes the speeds from where things ended up. It cannot blow up.

   Bones can break, but only if `breaks` is set, and the game does not set it: "im going to add in broken bones.. i just need it to be realistic so i didnt want to do it yet" (Ric, 2026-12-30). What there is so far: Ric, 2026-12-30: "there shoud be times if the force is high enough to go farther but it breaks those things. like what if you were skydiving and hit something on the way down
   and broke your foot?" So a joint stops where a real one does, until a limb is hit, squashed or bent harder than BREAKS says it can take. Then that limb is broken: its joint goes further than it should and
   its muscles are gone, for the rest of the fall and whatever comes after it, until start() is called without it. */
const Ragdoll = (() => {
  const add = (a, b, s = 1) => [a[0] + b[0] * s, a[1] + b[1] * s, a[2] + b[2] * s], sub = (a, b) => add(a, b, -1), mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
  const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], len = (a) => Math.sqrt(dot(a, a)), unit = (a) => mul(a, 1 / (len(a) || 1));
  const qmul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
  const conj = (q) => [-q[0], -q[1], -q[2], q[3]], turn = (q, v) => { const t = mul(cross(q, v), 2); return add(add(v, t, q[3]), cross(q, t)); }, back = (q, v) => turn(conj(q), v);
  const nudge = (q, w) => { const d = qmul([w[0], w[1], w[2], 0], q), r = [q[0] + d[0] / 2, q[1] + d[1] / 2, q[2] + d[2] / 2, q[3] + d[3] / 2], l = Math.hypot(...r); return r.map((v) => v / l); };
  const RAD = Math.PI / 180, WEIGHT = 82;                                  // kg. The shares are the usual ones for a grown man (de Leva, 1996)

  // name, bones it carries, share of his weight, from, to, thickness (radius), how many balls stand in for it, half width for the trunk
  const side = (s, m) => [
    ["upperarm" + s, ["clavicle" + s, "upperarm" + s], 0.027, [0.187 * m, -0.02, 1.472], [0.364 * m, -0.022, 1.27], 0.050, 3], ["lowerarm" + s, ["lowerarm" + s], 0.016, [0.364 * m, -0.022, 1.27], [0.508 * m, -0.227, 1.132], 0.040, 3],
    ["hand" + s, ["hand" + s], 0.006, [0.508 * m, -0.227, 1.132], [0.565 * m, -0.36, 1.06], 0.032, 2], ["thigh" + s, ["thigh" + s], 0.142, [0.113 * m, 0.002, 0.983], [0.156 * m, -0.031, 0.527], 0.078, 4],
    ["calf" + s, ["calf" + s], 0.043, [0.156 * m, -0.031, 0.527], [0.201 * m, -0.014, 0.075], 0.052, 4], ["foot" + s, ["foot" + s, "ball" + s], 0.014, [0.201 * m, 0.03, 0.02], [0.2 * m, -0.19, 0.012], 0.036, 3]];
  const PARTS = [["pelvis", ["pelvis"], 0.112, [0, 0.0, 0.94], [0, 0.01, 1.05], 0.10, 1, 0.075], ["belly", ["spine_01", "spine_02"], 0.163, [0, 0.0, 1.09], [0, 0.0, 1.22], 0.10, 1, 0.055],
    ["chest", ["spine_03"], 0.160, [0, 0.0, 1.27], [0, 0.0, 1.45], 0.105, 2, 0.085], ["head", ["neck_01", "head"], 0.069, [0, -0.035, 1.62], [0, -0.055, 1.76], 0.092, 2], ...side("_l", 1), ...side("_r", -1)];
  // parent, child, where, and how far it goes. A ball: the middle of its range, how far round that, how far it twists; shy: how near it may come to straight out sideways, which is less far than forward or back (limits.js). A hinge: its axis, and least and most bend
  const limbs = (s, m) => [{ a: "chest", b: "upperarm" + s, at: [0.187 * m, -0.02, 1.472], mid: [0.6 * m, -0.55, -0.3], cone: 105, twist: 80 }, { a: "upperarm" + s, b: "lowerarm" + s, at: [0.364 * m, -0.022, 1.27], hinge: 1, least: 2, most: 145 },
    { a: "lowerarm" + s, b: "hand" + s, at: [0.508 * m, -0.227, 1.132], cone: 55, twist: 50, shy: 48 }, { a: "pelvis", b: "thigh" + s, at: [0.113 * m, 0.002, 0.983], mid: [0.25 * m, -0.6, -0.75], cone: 66, twist: 30, shy: 27 },
    { a: "thigh" + s, b: "calf" + s, at: [0.156 * m, -0.031, 0.527], hinge: [1, 0, 0], least: 1, most: 145 }, { a: "calf" + s, b: "foot" + s, at: [0.201 * m, -0.014, 0.075], cone: 32, twist: 12 }];
  const JOINTS = [{ a: "pelvis", b: "belly", at: [0, 0.024, 1.08], mid: [0, -0.2, 1], cone: 22, twist: 14 }, { a: "belly", b: "chest", at: [0, 0.03, 1.214], mid: [0, -0.2, 1], cone: 24, twist: 18 }, { a: "chest", b: "head", at: [0, -0.015, 1.565], mid: [0, -0.15, 1], cone: 48, twist: 55 }, ...limbs("_l", 1), ...limbs("_r", -1)];
  const STEPS = 10, TONE = 5, FRICTION = 0.62, TERMINAL = 55, STILL = 0.12;     // small steps in 1/60 s; how firmly joints resist moving, as muscles do even limp; metres a second belly to earth

  // the most each joint can pull, in newton metres: about what a strong athlete can. Without these he would land like a statue
  const PULL = { belly: 260, chest: 240, head: 45, upperarm: 95, lowerarm: 75, hand: 12, thigh: 280, calf: 240, foot: 130 };
  const RIGHTING = 80;                                                      // the one push from outside him: a little help to stay head up in the air. People do this by wheeling their arms; these arms alone were not enough
  const PITCHED = 2.2;                                                     // metres a second along the ground with his chest ahead of his feet: past this his legs can't save him, and his hands go out
  const BRACE = 1.4;                                                       // giving way under a load a muscle holds more than it can lift, by about this much
  const TURNING = 2.5;                                                     // turning over at least this fast, in radians a second, he tucks and rolls with it; slower than that he is only sliding
  const REACT = 0.16, OUT_COLD = 7, HURT = 9;                              // seconds before he does anything; metres a second lost in one frame, by his head (out) or chest (weaker)
  /* What each limb takes before it breaks. hit: something strikes it; along: squashed from end to end, as legs are in a landing (both in kN); bent: forced past the end of its joint (newton metres);
     fast: met something hard at this many metres a second, however light the blow: a foot clipping a ledge on the way down is over too soon to push much, and breaks all the same.
     Forces are over SPELL, about as long as a hard knock lasts. The feet and hands are near what was measured: feet broke at 4.3 to 11.4 kN (Yoganandan 1996, https://saemobilus.sae.org/content/962426) and a wrist
     fallen on at about 2.5 (https://pmc.ncbi.nlm.nih.gov/articles/PMC4254763 and others). The rest are judged, and so is every `bent`, which is far over what a real ligament takes: these joints stop dead, where real ones give. */
  const BREAKS = { foot: { hit: 9.2, along: 9.5, bent: 1500, fast: 14 }, calf: { hit: 8.5, along: 9.6, bent: 3200, fast: 14 }, thigh: { hit: 9.5, along: 10, bent: 3200, fast: 17 }, hand: { hit: 2.8, along: 2.8, bent: 260, fast: 15 }, lowerarm: { hit: 3.5, along: 3.5, bent: 350, fast: 15 }, upperarm: { hit: 4.5, along: 4.5, bent: 600, fast: 16 } };
  const SPELL = 0.01, LOOSE = { cone: 32, twist: 45, bend: 32 };           // seconds; and how much further a broken one goes, in degrees
  const PALM = [-0.75, -0.013, -0.661];                                    // which way his left palm faces in the rest pose
  /* Poses. Arms and thighs: which way they point from the trunk, for his left side (x is out to the side, -y ahead, z up). fore: the same for the forearm. knee: how bent.
     back: how far he folds forward, chin: how far it is tucked, both in degrees; less than none is arched, or looking up. wrist: bent back,
     palm to what is coming. fist: how closed the hand is, for whoever draws the fingers (`me.fist`): they are too light to fall by themselves. */
  const POSES = {
    air: { arm: [0.9, -0.05, 0.12], fore: [0.62, -0.3, 0.72], wrist: 12, fist: 0.15, thigh: [0.16, -0.42, -0.88], knee: 50, foot: -5, back: 8, chin: 12, wheel: 0.55 },
    landing: { arm: [0.84, -0.15, -0.4], fore: [0.76, -0.55, 0.2], wrist: 20, fist: 0.2, thigh: [0.14, -0.36, -0.93], knee: 34, foot: 5, back: 10, chin: 10 },
    crouch: { arm: [0.5, -0.4, -0.77], fore: [0.38, -0.6, -0.7], wrist: 45, fist: 0.1, thigh: [0.18, -0.85, -0.45], knee: 95, foot: 15, back: 28, chin: 5 },
    face: { arm: [0.55, -0.78, 0.2], fore: [0.1, -0.95, 0.32], wrist: 55, fist: 0.05, thigh: [0.16, -0.2, -0.97], knee: 30, foot: -20, back: -4, chin: -30 },
    back: { arm: [0.66, 0.42, -0.62], fore: [0.45, 0.62, -0.64], wrist: 50, fist: 0.1, thigh: [0.18, -0.72, -0.66], knee: 70, foot: 0, back: 32, chin: 42 },
    curl: { arm: [0.3, -0.86, 0.3], fore: [-0.35, -0.15, 0.92], wrist: 0, fist: 0.7, thigh: [0.18, -0.86, -0.45], knee: 100, foot: 0, back: 34, chin: 38 },
    roll: { arm: [0.5, -0.8, 0.35], fore: [-0.25, -0.75, 0.6], wrist: 20, fist: 0.3, thigh: [0.16, -0.9, -0.35], knee: 105, foot: 0, back: 44, chin: 46 },
    prone: { arm: [0.72, -0.3, 0.35], fore: [0.1, -0.35, 0.9], wrist: 5, fist: 0.35, thigh: [0.2, 0.0, -0.98], knee: 6, foot: -35, back: 2, chin: -8 },
    lie: { arm: [0.62, -0.1, -0.78], fore: [0.4, -0.45, -0.8], wrist: 0, fist: 0.4, thigh: [0.2, -0.25, -0.94], knee: 24, foot: -15, back: 6, chin: 8 },
  };

  function make() {
    const parts = PARTS.map(([name, bones, share, a, b, r, n, wide = 0]) => {
      const m = share * WEIGHT, x0 = mul(add(a, b), 0.5), way = unit(sub(b, a)), L = len(sub(b, a)), balls = [];
      for (let i = 0; i < n; i++) for (const s of wide ? [-1, 1] : [0]) { const c = add(a, sub(b, a), n > 1 ? i / (n - 1) : 0.5); balls.push([...sub([c[0] + s * wide, c[1], c[2]], x0), r]); }
      // as a solid rod, a little fat so that a hand does not spin like a coin. Good enough for a tumble; kept the same round every axis but its length
      const long = m * ((L + r) ** 2 / 12 + r * r / 2 + wide * wide / 2), thin = m * (r * r * 0.7 + wide * wide * 0.6); return { name, bones, m, w: 1 / m, x0, way, il: 1 / long, it: 1 / Math.max(thin, long * 0.25), balls, x: x0, q: [0, 0, 0, 1], v: [0, 0, 0], o: [0, 0, 0], px: x0, pq: [0, 0, 0, 1] };
    });
    const by = Object.fromEntries(parts.map((p) => [p.name, p]));
    const joints = JOINTS.map((j) => {
      const a = by[j.a], b = by[j.b], k = { ...j, a, b, ra: sub(j.at, a.x0), rb: sub(j.at, b.x0), way: b.way };
      if (j.hinge) { k.axis = unit(j.hinge === 1 ? cross(a.way, b.way) : sub(j.hinge, mul(a.way, dot(j.hinge, a.way)))); if (dot(cross(a.way, b.way), k.axis) < 0) k.axis = mul(k.axis, -1); k.least *= RAD; k.most *= RAD; } else { k.mid = unit(j.mid || b.way); k.cone *= RAD; k.twist *= RAD; if (j.shy) { const m = j.b.endsWith("_r") ? -1 : 1, out = j.b.startsWith("hand") ? unit(cross([PALM[0] * m, PALM[1], PALM[2]], b.way)) : [m, 0, 0]; k.shy *= RAD; k.sides = j.b.startsWith("hand") ? [out, mul(out, -1)] : [out]; } }
      return k;
    });
    const joined = new Set(joints.flatMap((j) => [j.a.name + j.b.name, j.b.name + j.a.name])); for (const s of ["_l", "_r"]) for (const [a, b] of [["belly", "thigh"], ["chest", "lowerarm"]]) if (b === "thigh") joined.add(a + b + s).add(b + s + a);
    const pairs = []; parts.forEach((a, i) => parts.slice(i + 1).forEach((b) => { if (!joined.has(a.name + b.name) && !(a.name === "pelvis" && b.name === "chest")) pairs.push([a, b]); }));
    pairs.forEach((p) => { p.push(p[0].balls.reduce((m, c) => Math.max(m, len(c) + c[3]), 0) + p[1].balls.reduce((m, c) => Math.max(m, len(c) + c[3]), 0)); });

    const inv = (p, v) => { const w = turn(p.q, p.way), d = dot(v, w); return add(mul(v, p.il), w, d * (p.it - p.il)); };      // turned by a torque
    const give = (p, r, n) => { const c = cross(r, n); return p.w + dot(c, inv(p, c)); };
    function push(a, ra, b, rb, d) {                                       // moves point ra of a and rb of b toward each other by d
      const c = len(d); if (c < 1e-9) return 0; const n = mul(d, 1 / c), l = c / (give(a, ra, n) + (b ? give(b, rb, n) : 0)), p = mul(n, l); a.x = add(a.x, p, a.w); a.q = nudge(a.q, inv(a, cross(ra, p))); if (b) { b.x = add(b.x, p, -b.w); b.q = nudge(b.q, mul(inv(b, cross(rb, p)), -1)); } return l;
    }
    function twist(a, b, d) { const c = len(d); if (c < 1e-9) return 0; const n = mul(d, 1 / c), ia = inv(a, n), ib = inv(b, n), l = c / (dot(n, ia) + dot(n, ib)); a.q = nudge(a.q, mul(ia, l)); b.q = nudge(b.q, mul(ib, -l)); return l; }      // turns a by +d and b by -d, shared by how hard each is to turn
    function hold(j) {
      const { a, b } = j;
      if (j.hinge) {
        const n = turn(a.q, j.axis); twist(a, b, cross(n, turn(b.q, j.axis))); const u = turn(a.q, a.way), v = turn(b.q, b.way), m = turn(a.q, j.axis), f = Math.atan2(dot(cross(u, v), m), dot(u, v));
        if (f < j.least) j.stop += twist(a, b, mul(m, f - j.least)); else if (f > j.most) j.stop += twist(a, b, mul(m, f - j.most));
      } else {
        const c = turn(a.q, j.mid), v = turn(b.q, j.way), f = Math.acos(Math.max(-1, Math.min(1, dot(c, v)))); if (f > j.cone) j.stop += twist(a, b, mul(unit(cross(c, v)), f - j.cone));
        if (j.shy) for (const side of j.sides) { const own = j.sort === "hand", s = turn(own ? b.q : a.q, side), u = own ? turn(a.q, a.way) : v, e = Math.acos(Math.max(-1, Math.min(1, dot(s, u)))); if (e < j.shy) j.stop += twist(a, b, mul(unit(own ? cross(u, s) : cross(s, u)), e - j.shy)); }      // a wrist by the hand's own sides, however far the forearm is rolled
        const r = qmul(conj(a.q), b.q), t = 2 * Math.atan2(dot(r, j.way), r[3]), g = t > Math.PI ? t - 2 * Math.PI : t < -Math.PI ? t + 2 * Math.PI : t; if (Math.abs(g) > j.twist) j.stop += twist(a, b, mul(turn(b.q, j.way), g - Math.sign(g) * j.twist));
      }
      const ra = turn(a.q, j.ra), rb = turn(b.q, j.rb); const d = sub(add(b.x, rb), add(a.x, ra)), c = len(d); if (c > 1e-9) j.through = add(j.through, d, push(a, ra, b, rb, d) / c);
    }

    const between = (a, b) => { const c = cross(a, b), w = 1 + dot(a, b); if (w < 1e-6) return [1, 0, 0, 0]; const l = Math.hypot(...c, w); return [c[0] / l, c[1] / l, c[2] / l, w / l]; }, about = (n, a) => [...mul(n, Math.sin(a / 2)), Math.cos(a / 2)];
    const toward = (a, b, t) => { const s = dot(a, b) + a[3] * b[3] < 0 ? -1 : 1, q = a.map((v, i) => v + (b[i] * s - v) * t), l = Math.hypot(...q); return q.map((v) => v / l); };
    const kind = (j) => j.b.name.replace(/_[lr]$/, ""), FLAT = [1, 0, 0];      // a turn about +x tips the top of him forward (-y)
    for (const j of joints) { j.pull = PULL[kind(j)]; j.want = [0, 0, 0, 1]; j.sort = kind(j); j.m = j.b.name.endsWith("_r") ? -1 : 1; if (j.hinge) j.built = Math.acos(dot(j.a.way, j.b.way)); }
    for (const j of joints) if (j.sort === "upperarm") j.fore = by[j.b.name.replace("upper", "lower")].way;
    function armed(j, P, t) {                                              // upper arm and forearm, wheeling if the pose says so, his two arms out of step
      const f = t * 8.5 + (j.m > 0 ? 0 : 2.4), w = P.wheel || 0, go = (d, k) => unit([d[0] * j.m, d[1] + k * w * Math.cos(f), d[2] + k * w * Math.sin(f)]); return [go(P.arm, 1), go(P.fore, 0.6)];
    }
    function aimed(j, P, t) {                                              // how b should be turned from a, for a pose
      switch (j.sort) {
        case "belly": case "chest": return about(FLAT, P.back * RAD / 2); case "head": return about(FLAT, P.chin * RAD);
        case "upperarm": {                                                 // points the upper arm, then turns it in the shoulder until the elbow bends the way the forearm should go
          const [d, f] = armed(j, P, t), q = between(j.b.way, d), l = turn(q, j.fore), a = add(l, d, -dot(l, d)), b = add(f, d, -dot(f, d)); return len(b) < 0.05 ? q : qmul(about(d, Math.atan2(dot(cross(a, b), d), dot(a, b))), q);
        }
        case "lowerarm": { const [d, f] = armed(j, P, t); return about(j.axis, Math.acos(Math.max(-1, Math.min(1, dot(d, f)))) - j.built); } case "thigh": return between(j.b.way, unit([P.thigh[0] * j.m, P.thigh[1], P.thigh[2]])); case "calf": return about(j.axis, P.knee * RAD - j.built);
        case "foot": return about(FLAT, -P.foot * RAD); case "hand": return about(unit(cross([PALM[0] * j.m, PALM[1], PALM[2]], j.b.way)), P.wrist * RAD); default: return [0, 0, 0, 1];
      }
    }

    const rests = () => { for (const j of joints) { j.stop = 0; j.through = [0, 0, 0]; j.b.struck = j.b.fast = 0; } };      // stop, through, struck: how hard its limit, its joint and the world pushed on it, this small step
    const ends = joints.filter((j) => BREAKS[j.sort]); for (const j of joints) j.whole = { shy: j.shy, cone: j.cone, twist: j.twist, least: j.least, most: j.most, pull: j.pull };
    /** Breaks a limb, by its part's name. */
    const snap = (name) => { const j = joints.find((k) => k.b.name === name); if (!j || me.broken.has(name)) return; me.broken.add(name); j.pull = 0; if (j.hinge) { j.least -= LOOSE.bend * RAD; j.most += LOOSE.bend / 3 * RAD; } else { j.shy = 0; j.cone += LOOSE.cone * RAD; j.twist += LOOSE.twist * RAD; } };
    function strains(h) { if (!me.breaks) return;                                                    // how hard each limb is being used, and whether it holds
      const k = Math.exp(-h / SPELL); for (const j of ends) {
        const f = j.force, b = BREAKS[j.sort]; f.fast = j.b.fast; f.hit = f.hit * k + j.b.struck / h / SPELL / 1000; f.along = f.along * k + len(j.through) / h / SPELL / 1000; f.bent = f.bent * k + j.stop / h / SPELL;
        for (const how in b) if (f[how] > b[how] && !me.broken.has(j.b.name)) { snap(j.b.name); me.broke.push({ part: j.b.name, how, force: f[how] }); }
      }
    }

    const me = { parts, joints, by, breaks: false, broken: new Set(), broke: [], hits: 0, still: 0, awake: 1, doing: "limp", fist: 0.4 };
    let clock = 0, since = 9, legs = 0, was = {}, mood = "air", set = -1;
    /* What he does about it, once a frame. `soon` is how long until he hits something, found by feeling ahead along the way he is going. */
    function think(dt, touch, gravity) {
      clock += dt; if (me.hits) since = 0; else since += dt; const g = len(gravity) || 1, up = mul(gravity, -1 / g), c = me.middle(), v = parts.reduce((a, p) => add(a, p.v, p.m / WEIGHT), [0, 0, 0]);
      const spine = turn(by.chest.q, [0, 0, 1]), front = turn(by.chest.q, [0, -1, 0]), tall = dot(spine, up), down = -dot(front, up), fast = len(v), flat = add(v, up, -dot(v, up)), ahead = dot(flat, front) > 0 ? len(flat) : 0, over = len(add(add(by.chest.o, by.pelvis.o), up, -dot(add(by.chest.o, by.pelvis.o), up))) / 2, onSide = Math.abs(dot(turn(by.chest.q, [1, 0, 0]), up)); let soon = 9;
      if (touch && !me.hits) for (let t = 0.05; t < 0.75; t += 0.05) { const p = add(add(c, v, t), gravity, t * t / 2); if (touch(p[0], p[1], p[2], tall > 0.4 ? 0.85 : 0.45)) { soon = t; break; } }
      const feet = me.feet; legs = feet ? 0.35 : Math.max(0, legs - dt); let to;
      if (since > 0.12) to = soon > 0.42 ? "air" : tall > 0.45 && !(down < -0.45) ? "landing" : down > 0.25 ? "face" : "back";
      else if (tall > 0.6 && legs > 0 && !(ahead > PITCHED && dot(spine, unit(flat)) > 0.3)) to = "crouch"; else if (fast < (mood === "prone" || mood === "lie" ? 1.4 : 0.8)) to = down > 0.3 ? "prone" : "lie"; else to = over > TURNING && tall < 0.3 && fast > 2.4 ? "roll" : down > 0.3 ? (tall > 0.25 || over > TURNING ? "face" : "prone") : down < -0.15 && (tall > 0.25 || over < TURNING) ? "back" : "curl";      // hands go to the ground he is tipping toward, in front or behind
      if (to !== mood && clock - set > (to === "landing" || to === "crouch" ? 0.03 : 0.2)) { mood = to; set = clock; } to = mood;      // he makes up his mind for a moment, except about his feet
      me.tall = tall; me.doing = me.awake > 0 ? to : "limp"; me.braced = to === "face" || to === "crouch" ? BRACE : 1; let P = POSES[me.awake > 0 ? to : down > 0.3 ? "prone" : "lie"]; if (since < 0.12 && onSide > 0.4 && to !== "crouch") P = { ...P, thigh: [P.thigh[0] * (1 - onSide) - 0.12 * onSide, P.thigh[1], P.thigh[2]] }; const grounded = since < 0.12 && Math.abs(tall) < 0.5,      // on his side one leg lies on the other
        ease = 1 - Math.exp(-dt * 14), rise = Math.min(1, Math.max(0, clock - REACT) / 0.15);
      me.fist += ((me.awake > 0 ? P.fist : 0.45) - me.fist) * Math.min(1, dt * 7); me.effort = Math.max(me.awake, since < 0.12 && fast < 1.5 ? 0.08 : 0) * rise * (to === "lie" ? 0.1 : to === "prone" ? 0.16 : to === "air" ? 0.6 : grounded ? Math.max(0.15, Math.min(1, over / 4)) : 1);      // down and only sliding, he does not hold his legs up: he lets the ground have them
       for (const j of joints) j.want = toward(j.want, aimed(j, P, clock), ease);
      me.right = null; if (me.effort > 0 && since > 0.12 && tall > -0.2) { const a = cross(spine, up), o = add(by.chest.o, by.pelvis.o); me.right = mul(add(mul(a, 1.6), add(o, up, -dot(o, up)), -0.22), RIGHTING * me.awake); const l = len(me.right); if (l > RIGHTING) me.right = mul(me.right, RIGHTING / l); }
    }
    function pull(h) {                                                     // every muscle, for one small step
      if (!(me.effort > 0)) return; if (me.right) for (const p of [by.chest, by.belly, by.pelvis]) p.o = add(p.o, inv(p, me.right), h / 3);
      for (const j of joints) {
        const { a, b } = j; let e = qmul(qmul(a.q, j.want), conj(b.q)); if (e[3] < 0) e = e.map((v) => -v); const s = Math.hypot(e[0], e[1], e[2]), k = s > 1e-6 ? 2 * Math.atan2(s, e[3]) / s : 0;
        let go = mul(e, k * 13).slice(0, 3); const f = len(go); if (f > 14) go = mul(go, 14 / f); const d = sub(go, sub(b.o, a.o)), l = len(d); if (l < 1e-6) continue; const n = mul(d, 1 / l), p = Math.min(l / (dot(n, inv(a, n)) + dot(n, inv(b, n))), j.pull * me.effort * (me.braced || 1) * h); a.o = add(a.o, inv(a, n), -p); b.o = add(b.o, inv(b, n), p);
      }
    }
    /** `awake`: 1 and he fights the fall, 0 and he is limp. */
    me.start = (pose = {}, v = [0, 0, 0], spin = [0, 0, 0], awake = 1, broken = []) => {            // pose: for each part { x, q } as bones() gives; v, spin: how he was moving, all of him together; broken: what was already, by name
      me.broken.clear(); me.broke = []; for (const j of joints) { Object.assign(j, j.whole); j.force = { hit: 0, along: 0, bent: 0, fast: 0 }; } rests(); for (const n of broken) snap(n);
      let c = [0, 0, 0]; for (const p of parts) { const s = pose[p.name] || {}; p.q = (s.q || [0, 0, 0, 1]).slice(); p.x = add(turn(p.q, p.x0), s.x || [0, 0, 0]); }
      for (let k = 0; k < 40; k++) for (const j of joints) hold(j);            // an animation may shrug a shoulder further than these joints go: put right here, standing still, or it would come out as speed
      for (const p of parts) c = add(c, p.x, p.m / WEIGHT);
      for (const p of parts) { p.v = s3(pose, p, v, spin, c); p.o = spin.slice(); } me.still = 0; me.awake = awake; me.effort = 0; me.right = null; me.feet = false; me.hits = 0; clock = 0; since = 9; legs = 0; was = {}; mood = "air"; set = -1;
      for (const j of joints) j.want = qmul(conj(j.a.q), j.b.q); return me;      // he starts from holding what he was doing
    };
    const s3 = (pose, p, v, spin, c) => add(add(v, cross(spin, sub(p.x, c))), (pose[p.name] && pose[p.name].v) || [0, 0, 0]);
    me.step = (dt, touch, { gravity = [0, 0, -9.81], wind = [0, 0, 0] } = {}) => {
      const h = dt / STEPS, g = len(gravity); think(dt, touch, gravity); for (const n of ["head", "chest"]) was[n] = add(by[n].v, gravity, dt); me.hits = 0; me.feet = false; me.broke = []; const near = pairs.filter(([a, b, r]) => len(sub(a.x, b.x)) < r + 0.05);
      for (let n = 0; n < STEPS; n++) {
        rests();
        for (const p of parts) {
          p.px = p.x; p.pq = p.q; const air = sub(p.v, wind), s = len(air); p.v = add(add(p.v, gravity, h), air, -Math.min(0.5, h * g * s / TERMINAL ** 2)); p.x = add(p.x, p.v, h); p.q = nudge(p.q, mul(p.o, h));
        }
        for (let k = 0; k < 2; k++) for (const j of joints) hold(j);
        for (const [a, b] of near) for (const c of a.balls) for (const d of b.balls) { const ra = turn(a.q, c), rb = turn(b.q, d), e = sub(add(b.x, rb), add(a.x, ra)), l = len(e), deep = c[3] + d[3] - l; if (deep > 0 && l > 1e-6) push(a, add(ra, e, c[3] / l), b, add(rb, e, -d[3] / l), mul(e, -deep / l)); }
        const met = [];
        if (touch) for (const p of parts) for (const c of p.balls) {
          const r = turn(p.q, c), at = add(p.x, r), t = touch(at[0], at[1], at[2], c[3]); if (!t || t[3] <= 0) continue;
          const nn = [t[0], t[1], t[2]], q = add(r, nn, -c[3]), was = add(p.px, turn(p.pq, back(p.q, q))), l = push(p, q, null, null, mul(nn, t[3])), slid = sub(add(p.x, turn(p.q, back(p.q, q))), was), along = add(slid, nn, -dot(slid, nn)), s = len(along);
          if (s > 1e-9) push(p, q, null, null, mul(along, -Math.min(1, FRICTION * t[3] / s))); met.push([p, back(p.q, q), nn, l]); p.struck += l; p.fast = Math.max(p.fast, -dot(add(p.v, cross(p.o, r)), nn));
        }
        if (met.length) for (let k = 0; k < 2; k++) for (const j of joints) hold(j);      // again after a blow, or a hand that lands first bends the elbow backward
        for (const p of parts) { p.v = mul(sub(p.x, p.px), 1 / h); const d = qmul(p.q, conj(p.pq)); p.o = mul(d, (d[3] < 0 ? -2 : 2) / h).slice(0, 3); }
        for (const { a, b } of joints) { const d = sub(b.o, a.o), l = len(d); if (l < 1e-9) continue; const e = mul(d, 1 / l), f = Math.min(1, TONE * h) * l / (dot(e, inv(a, e)) + dot(e, inv(b, e))); a.o = add(a.o, inv(a, e), f); b.o = add(b.o, inv(b, e), -f); }
        for (const [p, , nn] of met) { const out = dot(p.v, nn); if (out > 0.4) p.v = add(p.v, nn, 0.4 - out); }      // a body thuds, it does not bounce
        strains(h); pull(h); me.hits += met.length; if (!me.feet) me.feet = met.some(([p]) => p.name.startsWith("foot"));
      }
      const knock = (n) => len(sub(by[n].v, was[n])); if (me.hits && me.awake > 0) { if (knock("head") > OUT_COLD) me.awake = 0; else if (knock("chest") > HURT) me.awake = Math.max(0, me.awake - 0.12 * (knock("chest") - HURT + 1)); if (me.awake < 0.1) me.awake = 0; }
      let quick = 0; for (const p of parts) quick = Math.max(quick, len(p.v)); me.still = quick < STILL && me.hits ? me.still + dt : 0; if (me.still > 0) for (const p of parts) { p.v = mul(p.v, 0.9); p.o = mul(p.o, 0.9); } return me;
    };
    me.bones = () => { const out = {}; for (const p of parts) for (const b of p.bones) out[b] = { q: p.q.slice(), x: sub(p.x, turn(p.q, p.x0)) }; return out; };      // turn a rest point by q, then add x
    me.pose = () => Object.fromEntries(parts.map((p) => [p.name, { q: p.q.slice(), x: sub(p.x, turn(p.q, p.x0)) }]));
    me.middle = () => parts.reduce((c, p) => add(c, p.x, p.m / WEIGHT), [0, 0, 0]);
    me.bend = (j) => { const u = turn(j.a.q, j.hinge ? j.a.way : j.mid), v = turn(j.b.q, j.b.way), c = Math.acos(Math.max(-1, Math.min(1, dot(u, v)))); return (j.hinge ? Math.atan2(dot(cross(u, v), turn(j.a.q, j.axis)), dot(u, v)) : c) / RAD; };
    me.gap = (j) => len(sub(add(j.a.x, turn(j.a.q, j.ra)), add(j.b.x, turn(j.b.q, j.rb))));
    return me;
  }
  return { make, PARTS, WEIGHT, BREAKS };
})();
if (typeof module !== "undefined") module.exports = Ragdoll;
