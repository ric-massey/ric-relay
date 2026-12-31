"use strict";
/* His feet on the ground. No page and no graphics in here; body.js asks, once a frame, for the pose to be put on the ground that is really there.

   Ric, 2026-12-30: "pay attention to his feet and animations on the ground please i want it to seem lie an actual human". The walk and the run made in Blender are exact at their own
   speed on flat ground, and nowhere else: speeding up, stopping, turning and on a hill the feet slid. So the move says when a foot is down and how it rolls, and this says where:
   a foot that lands is HELD at that spot and that heading, in the world, until the move lifts it; one in the air is eased from where it left to where the move will land it. With no
   move playing (standing), a foot left somewhere awkward takes a small step of its own, one at a time. The knees and hips are then whatever joins them.

   What is held is the ball of the foot, because that is what the made moves hold: the heel lands and lifts round it. */
const Feet = (() => {
  const P = typeof Person === "object" ? Person : require("./person.js");
  const HALF = 0.03;                                                        // from the middle of a shoe to where its side meets the ground, metres
  const REST = 0.0323;                                                      // the ball joint above the sole, metres
  const STEP = 0.25, LIFT = 0.055, OFFBY = 0.11, TWIST = 0.4;                // a step taken standing: seconds, metres up; and how far off a foot must be to take one, metres and radians
  const REACH = 0.992, SPUN = 0.85, WIDE = 0.2;                                         // how straight a leg may get; the most a held foot is left behind by a turn, radians, and out to the side, metres
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = P.ease, wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const out = (v) => [-v[0], v[2], v[1]];                                    // his frame to the map's, and back

  function make(guy, floor) {
    const DOWN = guy.DOWN;                                                   // the share of a stride a foot is down, walking and running: it comes with the moves
    const id = guy.id, feet = ["_l", "_r"].map((s, i) => ({ s, i, ball: id["ball" + s], foot: id["foot" + s], thigh: id["thigh" + s], calf: id["calf" + s], held: true, spot: [0, 0, 0], yaw: 0, now: [0, 0, 0], way: 0, d: [0, 0, 0], dy: 0, from: 0, q: 0, y: 0, step: null, u: 0 }));
    // the bottom of each shoe where it can touch: heel, waist, ball and tip, each with the bone it goes with
    for (const f of feet) { const a = guy.head[f.foot], b = guy.head[f.ball], l = Math.hypot(b[0] - a[0], b[1] - a[1]), x = (b[0] - a[0]) / l, y = (b[1] - a[1]) / l, sole = (h, u, z) => [a[0] + x * u - h[0], a[1] + y * u - h[1], z - h[2]]; f.sole = [[0, sole(a, -0.055, -0.0236)], [0, sole(a, 0.1, -0.0236)], [1, sole(b, l, -0.0236)], [1, sole(b, l + 0.085, -0.0179)]]; f.edge = [-HALF, HALF].flatMap((w) => [[0, sole(a, 0.1, -0.0236)], [1, sole(b, l, -0.0236)], [1, sole(b, l + 0.05, -0.0179)]].map(([j, v]) => [j, [v[0] - y * w, v[1] + x * w, v[2]]])); }      // and its two sides, for when he leans into a turn and it tips
    let loose = true, low = 0, tip = [0, 0, 0, 1], moving = false;

    /* How the ball of each foot moves over the ground while it is down, in the made moves themselves: nothing, but for a little as the heel lands and as the toe leaves. Read once. */
    const COUNT = 128, rolls = {}; for (const [k, far] of [["walk", guy.WALKS], ["run", guy.RUNS]]) {
      const c = guy.clips[k], at = []; for (let n = 0; n < COUNT; n++) { const s = guy.solve(guy.at(k, n / COUNT * c.n)); at.push(feet.map((f) => [s.H[f.ball][0], s.H[f.ball][1]])); }
      const mid = k === "walk" ? 0.25 : 0.12; rolls[k] = feet.map((f) => at.map((_, n) => { const all = share(f, n / COUNT), q = Math.min(all, DOWN[k === "walk" ? 0 : 1]), when = (to) => ((n + Math.round((to - all) * COUNT / 2)) % COUNT + COUNT) % COUNT, a = at[when(q)][f.i], b = at[when(mid)][f.i]; return [a[0] - b[0], a[1] - b[1] - far * (q - mid) / 2]; }));
    }
    /** How far through its own stride a foot is: 0 as its heel lands. A loop of a move is two strides, and starts with the right. */
    function share(f, phase) { return (phase * 2 + (f.i ? 0 : 0.5)) % 1; }
    const roll = (f, phase, g) => { const x = phase * COUNT, n = Math.floor(x) % COUNT, m = (n + 1) % COUNT, w = x - Math.floor(x), of = (k, j) => (m === 0 || share(f, m / COUNT) < share(f, n / COUNT) ? rolls[k][f.i][n][j] : mix(rolls[k][f.i][n][j], rolls[k][f.i][m][j], w)); return [0, 1].map((j) => mix(of("walk", j), of("run", j), g.run) * g.size); };

    /** In the air, or not his own: where his feet are is remembered, for when he lands. */
    function free(s, origin, yaw) { for (const f of feet) { f.now = out(s.H[f.ball]).map((v, k) => v + origin[k]); f.way = yaw; f.step = f.was = null; } loose = true; low = 0; tip = [0, 0, 0, 1]; }

    /** Which foot goes first from standing, as the moment of the move to start it at: the one left behind, or the one on the side he turns to. */
    function first(yaw, turning) { const ahead = feet.map((f) => f.now[0] * Math.sin(yaw) - f.now[2] * Math.cos(yaw)), left = Math.abs(ahead[0] - ahead[1]) > 0.06 ? ahead[0] < ahead[1] : turning < 0; return left ? 0.11 : 0.36; }
    /** And landing on the run: the foot in front takes him. */
    function catches(yaw) { const ahead = feet.map((f) => f.now[0] * Math.sin(yaw) - f.now[2] * Math.cos(yaw)); return ahead[0] > ahead[1] ? 0.26 : 0.01; }

    /** Puts the pose `s` on the ground. o: { dt, origin (map), p (his place), yaw, v, speed, phase, gait ({ run, size, loop }), moves: is he going anywhere, slides: nothing holds, up: the ground's way up, crouch: metres his hips are lowered } */
    function ground(s, o) {
      const { dt, origin, yaw } = o, g = o.gait, down = mix(DOWN[0], DOWN[1], g.run) / Math.max(1, g.size) ** 2, sy = Math.sin(yaw), cy = Math.cos(yaw), soft = dt ? 1 - Math.exp(-dt * 14) : 1;
      const under = (x, z, y) => floor(x, z, o.p[1] + 0.5, o.p[1] - 0.55) ?? y, n = out(o.up), level = Math.hypot(n[0], n[1]);
      tip = P.slerp(tip, level > 1e-3 ? P.about([-n[1], n[0], 0], Math.min(0.6, Math.atan2(level, n[2]))) : [0, 0, 0, 1], soft);
      const hold = (f, at, way) => { f.held = true; f.step = null; f.spot = [at[0], 0, at[2]]; f.yaw = way; f.y = under(at[0], at[2], o.p[1]); }, let_go = (f, q, B, up = B[1] - origin[1]) => { f.held = false; f.step = null; f.from = q; f.d = [f.now[0] - B[0], 0, f.now[2] - B[2]]; f.dy = wrap(f.way - yaw); f.rise = f.now[1] - f.y - up; f.left = f.y; };
      const turned = (r, way) => { const a = Math.sin(way), c = Math.cos(way), side = -r[0], on = -r[1]; return [c * side + a * on, a * side - c * on]; };      // his frame's x, y at a heading, in the map's x, z

      for (const f of feet) {
        const q = share(f, o.phase), B = out(s.H[f.ball]).map((v, k) => v + origin[k]); f.B = B;
        if (loose) { f.y = under(f.now[0], f.now[2], o.p[1]); if (dt === 0) { f.now = [...B]; f.way = yaw; } if (o.moves && q > down) let_go(f, q, B); else { const r = o.moves ? turned(roll(f, o.phase, g), f.way) : [0, 0]; hold(f, [f.now[0] - r[0], 0, f.now[2] - r[1]], f.way); } }
        else if (o.moves) {
          if (f.step) let_go(f, q > down ? q : 0.7, B);                      // going again before that step was down
          if (!f.held && q < f.q - 0.3) { const r = turned(roll(f, o.phase, g), yaw); hold(f, [f.now[0] - r[0], 0, f.now[2] - r[1]], f.way); }
          else if (f.held && (q > down || Math.abs(wrap(f.yaw - yaw)) > SPUN || Math.abs((f.now[0] - B[0]) * cy + (f.now[2] - B[2]) * sy) > WIDE)) let_go(f, q, f.was || B, f.was?.[3]);      // where it was beside where the move had it then, not now: leaving, it rises 4 cm a frame, and a frame's difference held his knee straight and then let it snap
        } else if (moving && !f.held) { f.step = { t: 0, at: [...f.now], way: f.way, y: f.y, high: Math.max(0, f.now[1] - f.y - REST) }; }      // caught in the air as he stopped: put down
        f.q = q;
      }
      if (!o.moves && !o.slides && feet.every((f) => f.held)) {               // standing: is a foot somewhere nobody would leave it?
        const off = feet.map((f) => Math.max(Math.hypot(f.B[0] - f.spot[0], f.B[2] - f.spot[2]) / OFFBY, Math.abs(wrap(f.yaw - yaw)) / TWIST)), f = feet[off[0] > off[1] ? 0 : 1]; if (Math.max(...off) > 1) { f.held = false; f.step = { t: 0, at: [...f.now], way: f.way, y: f.y, high: 0 }; }
      }
      loose = false; moving = o.moves; if (o.slides) { loose = true; }

      for (const f of feet) {
        const q = f.q, B = f.B, clip = B[1] - origin[1]; let at, high, way, flat = 1, here = null;
        if (o.slides) { f.y = mix(f.y, under(B[0], B[2], o.p[1]), soft); at = B; high = f.y + clip; way = yaw; }
        else if (f.step) {
          const t = f.step; t.t += dt; const u = Math.min(1, t.t / STEP), w = ease(u); at = [mix(t.at[0], B[0], w), 0, mix(t.at[2], B[2], w)]; way = t.way + wrap(yaw - t.way) * w; f.y = mix(t.y, under(B[0], B[2], t.y), w);
          high = f.y + clip + t.high * (1 - w) + LIFT * Math.sin(Math.PI * u) * (t.high > 0.04 ? 0.3 : 1); if (u >= 1) hold(f, at, way);
        } else if (f.held) {
          const r = o.moves ? turned(roll(f, o.phase, g), f.yaw) : [0, 0]; at = [f.spot[0] + r[0], 0, f.spot[2] + r[1]]; way = f.yaw; f.y = mix(f.y, under(f.spot[0], f.spot[2], f.y), soft); high = f.y + clip;
        } else {
          const u = clamp((q - f.from) / (0.94 - f.from), 0, 1), w = 1 - ease(u * 1.45), left = (1 - q) * g.loop / 2 / Math.max(o.speed, 0.3), far = 0.31 * g.size + 0.13;      // seconds until it lands, and about how far ahead of him
          const Y = under(o.p[0] + o.v[0] * left + sy * far, o.p[2] + o.v[2] * left - cy * far, f.y); at = [B[0] + f.d[0] * w, 0, B[2] + f.d[2] * w]; way = yaw + f.dy * w; here = under(at[0], at[2], f.y); f.y = Y < f.left ? mix(f.y, Math.min(f.left, here), soft) : mix(f.left, Y, ease(u * 1.25)); high = f.y + clip + f.rise * w + LIFT * Math.sin(Math.PI * u) * (1 - g.size * 0.9);
          high = Math.max(high, here + REST + 0.012 * Math.sin(Math.PI * u)); flat = 1 - 0.7 * Math.sin(Math.PI * u);      // clear of what it passes over; not tipped to the hill while it is in the air
        }
        f.now = [at[0], high, at[2]]; f.way = way; f.turn = P.qmul(P.slerp([0, 0, 0, 1], tip, flat), P.about([0, 0, 1], -wrap(way - yaw)));
        const ball = out([at[0] - origin[0], high - origin[1], at[2] - origin[2]]), arm = P.turn(P.qmul(f.turn, s.Q[f.foot]), guy.offset[f.ball]); f.to = ball.map((v, k) => v - arm[k]);
        // the shoe, as it is tipped and bent now, sits on the ground and not in it or over it
        const q1 = P.qmul(f.turn, s.Q[f.foot]), q2 = P.qmul(f.turn, s.Q[f.ball]), g0 = out([(f.held ? f.spot[0] : at[0]) - origin[0], (here ?? f.y) - origin[1], (f.held ? f.spot[2] : at[2]) - origin[2]]); let least = 9; for (const [j, v] of [...f.sole, ...f.edge]) { const r = P.turn(j ? q2 : q1, v), c = j ? ball : f.to; least = Math.min(least, c[2] + r[2] - g0[2] + (n[0] * (c[0] + r[0] - g0[0]) + n[1] * (c[1] + r[1] - g0[1])) / Math.max(0.5, n[2])); }
        f.to[2] -= f.held && !o.slides ? clamp(least, -0.12, 0.04) : Math.min(0, least);
      }

      // his hips come down for whichever foot is furthest off, and by how far he crouches
      let need = 0; for (const f of feet) if (f.held || f.step) { const h = s.H[f.thigh], l = REACH * guy.legs, r = Math.hypot(h[0] - f.to[0], h[1] - f.to[1]); need = Math.max(need, h[2] - f.to[2] - Math.sqrt(Math.max(0.01, l * l - r * r))); }
      low = mix(low, clamp(need, 0, 0.3), dt ? 1 - Math.exp(-dt * (need > low ? 26 : 9)) : 1); guy.move(s, [0, 0, -Math.max(low, 0) - o.crouch]);
      for (const f of feet) { guy.leg(s, f.s, f.to, f.turn, -wrap(f.way - yaw) * 0.5); f.now = out(s.H[f.ball]).map((v, k) => v + origin[k]); f.was = o.moves ? [...f.B, f.B[1] - origin[1]] : null; }      // where it really got to, and where the move would have had it
    }
    return { ground, free, first, catches, feet, get busy() { return feet.some((f) => f.step); } };
  }
  return { make };
})();
if (typeof module === "object") module.exports = Feet;
