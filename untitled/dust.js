"use strict";
/* The dust he raises. No page and no graphics in here: it watches him (body.js) and says when a foot came down, when he left the ground and when he hit it, and keeps the puffs
   that makes. land.js draws them, and sound.js makes a noise of the same events, so what is heard is what is seen. It only reads him: it changes nothing about how he moves.

   Ric, 2026-12-30: "Do dust and sounds", and then: "Make it realistic. Think most the time when running not too much dust actually gets thrown because we land and push unless we are
   using our toes". So a foot that only lands and pushes raises almost nothing, however fast he goes. What throws dirt is a foot that DIGS: setting off, stopping, cutting a turn, going
   uphill. `dig` is how hard it does, from the sideways push the ground has to give him (his change of speed, and his weight on a slope), and the dirt flies the other way. */
const Dust = (() => {
  const MOST = 320, SLIPS = [2, 9], G = 9.81, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t;

  /** Watches him. watch(b, dt) gives what happened since last time: { kind, at, hard, foot }. kind: "step" (a foot comes down), "push" (it leaves again), "jump", "land" (on his feet), "hit" (tumbling); hard: 0 to 1; foot: 0 left, 1 right; dig: 0 to 1, how hard the foot digs in; shove: [x, z], the way the dirt goes */
  function watcher() {
    let was = null, wait = 0, last = 0, acc = [0, 0]; const since = [9, 9];
    const next = (b) => ({ grounded: b.grounded, doing: b.doing, v: [...b.v], held: b.feet.map((f) => f.held) });
    return {
      forget() { was = null; acc = [0, 0]; },
      watch(b, dt) {
        const out = [], w = was; was = next(b); if (!w || dt <= 0) return out; wait -= dt; since[0] += dt; since[1] += dt;
        const at = [...b.p], say = (kind, hard, at_ = at, foot = 0, dig = 0, shove = [0, 0]) => out.push({ kind, at: at_, hard: clamp(hard, 0, 1), foot, dig, shove }), way = (x, z) => { const l = Math.hypot(x, z); return l > 0.3 ? [x / l, z / l] : [0, 0]; };
        if (b.doing === "fall") {                                            // a blow: he lost more speed than the air or his weight could change
          const lost = Math.hypot(b.v[0] - w.v[0], b.v[1] - w.v[1] + G * dt, b.v[2] - w.v[2]); if (w.doing === "fall" && lost > 1.6 && (wait <= 0 || lost > last * 1.6)) { wait = 0.09; last = lost; say("hit", lost / 12); } return out;      // his feet touch first and lightly: that must not hide the blow that follows
        }
        if (b.flying) return out;
        if (b.grounded && !w.grounded) { const down = Math.max(0, -w.v[1]); if (down > 1.2 || w.doing === "chute") { say("land", down / 7 + (w.doing === "chute" ? 0.25 : 0), at, 0, clamp(Math.hypot(w.v[0], w.v[2]) / 6, 0, 1), way(w.v[0], w.v[2])); acc = [0, 0]; since[0] = since[1] = 0; return out; } }
        if (!b.grounded) { if (w.grounded && b.v[1] > 1) say("jump", 0.4, at, 0, 0.35, way(-b.v[0], -b.v[2])); return out; }
        if (b.doing === "slide") return out;
        const soft = 1 - Math.exp(-dt * 12), up = b.up; for (const [k, i] of [[0, 0], [1, 2]]) acc[k] += (clamp((b.v[i] - w.v[i]) / dt, -30, 30) - acc[k]) * soft;
        const x = acc[0] - G * up[0], z = acc[1] - G * up[2], u = clamp((Math.hypot(x, z) - SLIPS[0]) / (SLIPS[1] - SLIPS[0]), 0, 1), dig = u * u * (3 - 2 * u), shove = way(-x, -z);      // what his foot has to push sideways with, metres a second each second. A steady run asks for hardly any
        b.feet.forEach((f, i) => {
          const at = [f.now[0], f.y ?? f.now[1], f.now[2]];
          if (f.held && !w.held[i] && since[i] > 0.12) { since[i] = 0; say("step", b.speed < 0.3 ? 0.08 : 0.16 + b.speed * 0.15, at, i, dig, shove); }
          else if (!f.held && w.held[i] && b.speed > 0.6) say("push", b.speed / 5, at, i, dig, dig > 0.02 ? shove : way(-b.v[0], -b.v[2]));
        });
        return out;
      },
    };
  }

  /** What is in the air: puffs of dust, and grit, the sand and small stones that fly in an arc, hop and lie still. add(event, how loose the ground is 0 to 1, his velocity, the ground's way
      up, its color); step(dt, wind); data: twelve numbers each, for land.js: where (3), how wide; the ground under it, how thick, which way it is turned, how old 0 to 1; its color (3), 1 for grit */
  function make(random = Math.random) {
    const all = [], data = new Float32Array(MOST * 12), r = (a, b) => a + (b - a) * random(), RED = [0.40, 0.225, 0.145];
    let g = [0, 0, 0], up = [0, 1, 0], tint = RED;                          // the ground of what is being added now: a plane through g
    const on = (q) => q.g[1] - (q.up[0] * (q.p[0] - q.g[0]) + q.up[2] * (q.p[2] - q.g[2])) / Math.max(0.3, q.up[1]);
    const put = (q) => { if (all.length >= MOST) all.shift(); all.push({ g, up, tint, age: 0, turn: r(0, 6.28), ...q }); };
    const puff = (p, v, wide, thick, long) => put({ p, v, wide, thick, long, grit: 0 });
    const ring = (at, n, out, rise, wide, thick, long, v) => { for (let i = 0; i < n; i++) { const a = (i + r(0, 0.9)) / n * 2 * Math.PI, s = out * r(0.4, 1.15); puff([at[0] + Math.cos(a) * 0.12, at[1] + r(0.01, 0.05), at[2] + Math.sin(a) * 0.12], [Math.cos(a) * s + v[0], rise * r(0.3, 1), Math.sin(a) * s + v[2]], wide * r(0.6, 1.35), thick * r(0.5, 1.15), long * r(0.6, 1.4)); } };
    /** Grit, thrown one way (a fan `fan` radians to each side) or, with no way, all round. Most of it is fine and goes low; a few bits are bigger and higher. */
    const grit = (at, n, way, fan, fast, high) => {
      const to = way[0] || way[1] ? Math.atan2(way[1], way[0]) : null; for (let i = 0; i < n + (random() < n % 1 ? 1 : 0) - n % 1; i++) {
        const a = to === null ? r(0, 6.28) : to + (r(-1, 1) + r(-1, 1)) * 0.5 * fan, k = r(0.25, 1) * r(0.5, 1), s = fast * k; put({ p: [at[0] + r(-0.05, 0.05), at[1] + 0.012, at[2] + r(-0.05, 0.05)], v: [Math.cos(a) * s, high * k * r(0.5, 1.2) - (up[0] * Math.cos(a) + up[2] * Math.sin(a)) * s, Math.sin(a) * s], wide: 0.0016 + 0.0052 * random() ** 3, thick: 1, long: r(0.9, 2.2), grit: 1, hops: 2 }); }
    };
    let owed = 0;
    return {
      data, get n() { return all.length; }, get grit() { return all.filter((q) => q.grit).length; }, clear() { all.length = 0; },
      add(e, loose = 1, v = [0, 0, 0], way_up = [0, 1, 0], color = RED) {
        g = [...e.at]; up = way_up; tint = color; const k = mix(0.08, 1, loose), h = e.hard, d = e.dig ?? 0, s = e.shove ?? [0, 0], with_ = (m) => [v[0] * m, 0, v[2] * m];
        if (e.kind === "step" || e.kind === "push") {
          const off = e.kind === "push", much = (off ? 1 : 0.7) * d;
          if (h > 0.5) { if (!off) ring(e.at, 2, 0.16, 0.10, 0.05, 0.045 * k, 0.7, [0, 0, 0]); grit(e.at, 2.2 * k, off ? s : [0, 0], 0.9, off ? 1.1 : 0.45, off ? 0.9 : 0.5); }      // a clean step at a run: a wisp and a few grains
          if (much > 0.02) {
            grit(e.at, 26 * much * k, s, 0.75, 1.3 + 2.4 * d, 0.9 + 1.7 * d);
            const n = Math.round(2 + 10 * much); for (let i = 0; i < n; i++) { const f = r(0.1, 1) * (0.8 + 2.4 * d), o = r(0, 0.22); puff([e.at[0] + s[0] * o + r(-0.05, 0.05), e.at[1] + 0.02, e.at[2] + s[1] * o + r(-0.05, 0.05)], [s[0] * f + r(-0.25, 0.25), r(0.1, 0.35) + 0.5 * d * random(), s[1] * f + r(-0.25, 0.25)], r(0.04, 0.10) + 0.05 * d, k * (0.04 + 0.13 * much) * r(0.5, 1.3), r(0.8, 1.6) + 1.2 * d); }
          }
        } else if (e.kind === "jump") { ring(e.at, 4, 0.35, 0.12, 0.08, 0.06 * k, 1, [0, 0, 0]); grit(e.at, 8 * k, s, 0.9, 1.3, 1.1); }
        else {
          ring(e.at, Math.round(6 + 16 * h), 0.9 + 2.9 * h, 0.15 + 0.5 * h, 0.10 + 0.15 * h, k * (0.04 + 0.13 * h * h), 1.3 + 1.6 * h, with_(0.22)); grit(e.at, (6 + 44 * h) * k, d > 0.3 ? s : [0, 0], 1.6, 0.8 + 2.6 * h, 0.8 + 2.2 * h);
          if (h > 0.5) for (let i = 0; i < 3; i++) puff([e.at[0] + r(-0.4, 0.4), e.at[1] + 0.05, e.at[2] + r(-0.4, 0.4)], [r(-0.5, 0.5), r(0.2, 0.5), r(-0.5, 0.5)], 0.32, 0.035 * h * k, r(4, 7));      // the finest of it hangs about
        }
      },
      /** Sliding or skidding along: a trail behind him, more the faster. */
      drag(at, speed, loose, v, dt, way_up = [0, 1, 0], color = RED) {
        g = [...at]; up = way_up; tint = color; const k = mix(0.08, 1, loose); owed += dt * clamp(speed - 0.6, 0, 6) * 7 * k;
        while (owed > 1) { owed--; puff([at[0] + r(-0.18, 0.18), at[1] + 0.03, at[2] + r(-0.18, 0.18)], [v[0] * 0.25 + r(-0.3, 0.3), r(0.1, 0.45), v[2] * 0.25 + r(-0.3, 0.3)], r(0.08, 0.17), 0.13 * mix(0.3, 1, loose), r(1.1, 2.2)); const l = Math.hypot(v[0], v[2]) || 1; grit(at, 2.5 * k, [v[0] / l, v[2] / l], 1.3, 0.5 + speed * 0.6, 0.6 + speed * 0.2); }
      },
      step(dt, wind = [0, 0, 0]) {
        for (let i = all.length - 1; i >= 0; i--) {
          const q = all[i]; q.age += dt; if (q.age >= q.long) { all.splice(i, 1); continue; }
          if (q.grit) {
            if (q.hops < 0) continue; const slow = Math.exp(-dt * 0.9); q.v[1] -= G * dt; for (let k = 0; k < 3; k++) q.p[k] += (q.v[k] *= slow) * dt;
            const y = on(q) + q.wide; if (q.p[1] < y) { q.p[1] = y; if (q.hops-- > 0 && q.v[1] < -0.5) { q.v[1] *= -0.28; q.v[0] *= 0.5; q.v[2] *= 0.5; } else { q.hops = -1; } } continue;      // two small hops at most, then it lies there
          }
          const y = on(q), slow = 1 - Math.exp(-dt * 3.4), over = q.p[1] - y, blown = clamp(0.12 + over * 0.5, 0, 0.6);      // the air takes hold of it; close to the ground there is hardly any wind
          q.v[0] += (wind[0] * blown - q.v[0]) * slow; q.v[1] += (0.03 - q.v[1]) * slow; q.v[2] += (wind[2] * blown - q.v[2]) * slow; for (let k = 0; k < 3; k++) q.p[k] += q.v[k] * dt; q.p[1] = Math.max(q.p[1], on(q));
        }
        all.forEach((q, i) => { const u = q.age / q.long; data.set(q.grit ? [...q.p, q.wide, on(q), Math.min(1, (1 - u) * 5), q.turn, u, ...q.tint, 1] : [...q.p, q.wide * (1 + 3.4 * Math.sqrt(u)), on(q), q.thick * Math.min(1, u * 14) * (1 - u) ** 1.6, q.turn + u * 0.7, u, ...q.tint, 0], i * 12); });
      },
    };
  }
  return { watcher, make, MOST };
})();
if (typeof module === "object") module.exports = Dust;
