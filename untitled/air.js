"use strict";
/* Flight forces in SI units. Ric, 2026-12-30: "i want tit all backed by real numbers and real data and how parachutes really work."
   FLIGHT.md is the evidence ledger: equations and published measurements are distinguished from geometry and handling estimates.
   A vented seven-cell BASE wing, not a high-performance sport canopy or a paraglider: deep brakes are not a timer to collapse.
   Flight is relative to moving air; lift does no work, drag removes energy, and the payload has its own suspended motion.
   The reduced polar and collapse model still require canopy-specific flight data and Ric's brother's review. */
const Air = (() => {
  const G = 9.81, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), mix = (a, b, t) => a + (b - a) * t, ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));

  /** Something held by a spring: `x` goes to `to`, past it and back. hz: how quick; damp: 1 stops dead, less swings. Steady at any frame rate. */
  function spring(hz, damp, x = 0) {
    const s = { x, v: 0, to(goal, dt) { const w = hz * 2 * Math.PI, n = Math.max(1, Math.ceil(dt * w * 4)), h = dt / n; for (let i = 0; i < n; i++) { s.v += (w * w * (goal - s.x) - 2 * damp * w * s.v) * h; s.x += s.v * h; } return s.x; }, set(v) { s.x = v; s.v = 0; } }; return s;
  }
  /** Rough air: a wandering number from about -1 to 1, the same for the same `seed`. */
  const rough = (t, seed) => (Math.sin(t * 1.13 + seed * 7.1) + Math.sin(t * 2.17 + seed * 3.7) * 0.7 + Math.sin(t * 3.91 + seed * 5.3) * 0.42) / 2.12;
  /** Suspended payload, independent angular state. Pendulum equations with moving support; damping is an estimate, length is the mesh's suspension scale. Not a full nine-DOF parafoil. */
  function payload(length = 3.5) {
    const p = { angle:[0,0,0], omega:[0,0,0] };
    p.reset = () => { p.angle.fill(0); p.omega.fill(0); };
    p.step = (dt, force, yawRate=0) => {
      const n=Math.max(1,Math.ceil(dt*240)),h=dt/n, g=Math.max(0.1,force[2]), damp=2*.55*Math.sqrt(g/length);
      for(let k=0;k<n;k++) for(let i=0;i<3;i++) { const a=p.angle[i], input=i===0?-force[0]:i===1?force[1]:0, restoring=i===2?-a*.7:(input*Math.cos(a)-g*Math.sin(a))/length; p.omega[i]+=(restoring-damp*p.omega[i]-(i===2?yawRate*.7:0))*h; p.angle[i]+=p.omega[i]*h; }
      return p;
    };return p;
  }

  const TRIM = [9.4, 4.0];                                                   // metres a second ahead and down, hands up
  const V0 = Math.hypot(...TRIM), DRAG = TRIM[1] / TRIM[0];
  // SI units. Geometry is our mesh; mass, polar and handling are estimates, NOT measured FLiK flight data. FLIGHT.md records each source and limitation.
  const CANOPY = Object.freeze({ mass: 85, area: 240 * 0.09290304, rho: 1.225, aspect: 2, efficiency: 0.65, line: 3.5, radius: 10 });
  const CL0 = 2 * CANOPY.mass * G * Math.cos(Math.atan(DRAG)) / (CANOPY.rho * CANOPY.area * V0 ** 2), INDUCED = 1 / (Math.PI * CANOPY.aspect * CANOPY.efficiency), CD0 = CL0 * DRAG - INDUCED * CL0 ** 2;
  // NASA's troposphere curve fit (0–11 km), metres above sea level. This is standard atmosphere, not live weather.
  function density(height = 0) { const T = 15.04 - 0.00649 * clamp(height, 0, 11000), p = 101.29 * ((T + 273.1) / 288.08) ** 5.256; return p / (0.2869 * (T + 273.1)); }
  const LIFTS = 1.4;                                                         // both toggles right down: this much more lift than hands up. Drag is in step()
  const PULLS = 1.15, LETS = 1.5;                                            // how fast a toggle goes down and comes up: whole pulls a second. A flare takes about a second
  const STALL = { at: 0.9, comes: 1.8, goes: 1.1 };                           // estimated flow-separation and recovery time constants; onset uses dynamic pressure, never a timer

  /* Rough air and what it does to the wing (Ric, 2026-12-30: "Add collapses"). A canopy keeps its shape only by the air running into its front. Behind a cliff the wind breaks up, and now and then half of it
     folds (it turns and dives toward the folded half) or its whole front tucks under (it drops), and then it fills again. Read: wind is broken up for 10 to 20 heights behind a thing that stands in it
     (skydivemag.com, "What You Don't See Can Kill You"); a paraglider with half of it folded turns half round or more and loses 15 to 40 m, and a pull on the folded side helps it open (the DHV's tests, Nova's
     manual). Judged: how often, how deep, how long, and that his acts like those. */
  const FOLDS = { from: 0.35, often: 0.09, front: 0.3, shuts: 0.3, opens: 1.3, turns: 0.75, lift: 0.8, drag: 0.8, surge: 0.5 };      // how rough it must be; times a second at the worst; the share that take the front; seconds to fold and to fill; the turn, the lift lost, the drag; how often letting go of a deep stall all at once tucks the front
  const GUST = 3.2;                                                          // metres a second, each second: how hard the roughest air shoves him
  /** How rough the air is at p, 0 to 1. top: how high the land is anywhere; wind: which way it blows, [x, z], one long. Rough where land stands high upwind of him, the nearer and higher the rougher. */
  function behind(p, top, wind) {
    let worst = 0; for (const d of [18, 40, 80, 150, 270, 450]) worst = Math.max(worst, ease(((top(p[0] - wind[0] * d, p[2] - wind[1] * d) - p[1] + 6) / d - 0.08) / 0.5)); return worst;
  }

  function wing(options = {}) {
    const rig = { ...CANOPY, ...options }, pendulum = Math.sqrt(G / rig.line) / (2 * Math.PI);
    const w = { yaw: 0, pull: [0, 0], turn: spring(0.55, 0.85), roll: spring(0.65, 0.85), swing: spring(pendulum, 0.55), lag: spring(pendulum, 0.65), load: 1, rate: 0, speed: 0, t: 0, stall: 0, held: 0, fold: [0, 0, 0], tuck: null, calm: 0, deep: false, rig, force: [0, 0, 0], wind: [0, 0, 0], riser: [0, 0], power: 0 };      // fold: how far his left half, his right half and the front are folded
    /** yaw: the way he was falling; from then on the wing's own. */
    w.start = (yaw, seed = 0) => { w.yaw = yaw; w.pull = [0, 0]; w.riser = [0, 0]; for (const s of [w.turn, w.roll, w.swing, w.lag]) s.set(0); w.load = 1; w.rate = w.stall = w.held = w.calm = 0; w.fold = [0, 0, 0]; w.tuck = null; w.deep = false; w.t = seed; return w; };
    /** v: his speed, map's way, changed here. pull: [left, right], how far each toggle is wanted, 0 to 1. open: how much of the wing has filled. air: how rough it is, 0 to 1 (`behind`). luck: a number from 0 to 1 */
    w.step = (dt, v, pull, open, air = 0, luck = Math.random, environment = {}) => {
      if (!(dt > 0)) return w;
      const wind = environment.wind || [0, 0, 0], rho = environment.rho ?? rig.rho, risers = environment.risers || [0, 0], fault = environment.steer || 0, sag = environment.sag || 0; w.wind = [...wind];
      const relative = v.map((x, i) => x - wind[i]);
      w.t += dt; const was = [...v]; for (const i of [0, 1]) w.pull[i] += clamp(pull[i] - w.pull[i], -LETS * dt, PULLS * dt);
      w.folds(dt, open, air, luck); const F = w.fold, L = Math.max(F[0], F[2]), R = Math.max(F[1], F[2]), f = Math.min(1, (L + R) / 2 + sag);
      const bite = (k) => clamp((k - 0.08) / 0.92, 0, 1), l = bite(w.pull[0]), r = bite(w.pull[1]), one = r * (1 - R) - l * (1 - L) + (R - L) * FOLDS.turns, b = (l * (1 - L) + r * (1 - R)) / 2;      // the first few centimetres only take up the slack
      // A docile vented BASE wing can remain inflated in deep brakes (Apex FLiK II). No countdown to a guaranteed bow tie.
      const critical = Math.sqrt(2 * rig.mass * G / (rho * rig.area * CL0 * (1 + LIFTS))) * 0.68;
      const separating = Math.min(l, r) > STALL.at && Math.hypot(...relative) < critical;
      w.stall = clamp(w.stall + (separating ? dt / STALL.comes : -dt / STALL.goes), 0, 1); const st = ease(w.stall);
      const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n; for (let i = 0; i < n; i++) {
        // the pulled side drags and the wing turns first; then he is swung out by the turn, and that is the lean
        const rel = v.map((x, k) => x - wind[k]), s = Math.max(0.1, Math.hypot(...rel)), far = Math.hypot(rel[0], rel[2]);
        for (const k of [0, 1]) w.riser[k] += clamp(risers[k] - w.riser[k], -1.5*h, 1.15*h);
        const front = (w.riser[0]+w.riser[1])/2, steer = one + (w.riser[1]-w.riser[0])*0.65 + fault;
        // Bank first, then turn. Coordinated-turn relation r=g*tan(bank)/horizontal airspeed; radius is a disclosed handling estimate.
        const lean = w.roll.to((Math.atan(steer * far * far / (G * rig.radius)) + rough(w.t * 2.3, 54) * 0.10 * air) * open * (1-st), h);
        w.rate = G * Math.tan(lean) / Math.max(2, far); w.yaw += w.rate * h;
        // lift is square to the way it goes and leans with the wing; drag is straight back
        const q = 0.5 * rho * s * s * rig.area / rig.mass * open, slow = clamp((s - 2.5) / 2.5, 0, 1), cl = CL0 * (1 + LIFTS * b) * (1-0.32*front) * slow * (1 - 0.85 * st) * (1 - FOLDS.lift * f), cd = CD0 + INDUCED * cl * cl + CL0 * (0.10*b + 0.13*b*b + Math.abs(one)*0.10), up = q*cl, back = q*mix(mix(cd, 1.0, st), FOLDS.drag, f), d = rel.map((a) => a / s);
        const fx = Math.sin(w.yaw), fz = -Math.cos(w.yaw), rx = Math.cos(w.yaw), rz = Math.sin(w.yaw);
        let u = [-d[1] * d[0], 1 - d[1] * d[1], -d[1] * d[2]]; let ul = Math.hypot(...u); if (ul < 0.25) { const on = fx*d[0]+fz*d[2]; u = [fx-on*d[0], -on*d[1], fz-on*d[2]]; ul = Math.hypot(...u); } u = u.map((a) => a / (ul || 1));      // coming straight down, it starts forward the way it faces
        // Orthonormal lift basis: lift must do NO work on airspeed, including in a bank. The old heading-right vector was not perpendicular to velocity.
        const side0 = [u[1]*d[2]-u[2]*d[1], u[2]*d[0]-u[0]*d[2], u[0]*d[1]-u[1]*d[0]], sideLen = Math.hypot(...side0) || 1, right = side0.map(x=>-x/sideLen), c = Math.cos(lean), e = Math.sin(lean);
        const force = d.map((x,k)=>up*(u[k]*c+right[k]*e)-back*x); w.force = force.map(x=>x*rig.mass); w.power = force.reduce((a,x,k)=>a+x*rel[k]*rig.mass,0);
        for (let k=0;k<3;k++) v[k] += (force[k]-(k===1?G:0))*h;
      }
      if (air > 0) for (const i of [0, 1, 2]) v[i] += rough(w.t * [1.7, 2.1, 1.5][i], 51 + i) * GUST * air * open * dt;
      if (dt > 0) {                                                          // he hangs below: slowed, the wing is left behind him; speeding up, it runs on ahead
        const a = v.map((x, i) => (x - was[i]) / dt), on = a[0] * Math.sin(w.yaw) - a[2] * Math.cos(w.yaw); w.load = mix(w.load, Math.hypot(a[0], a[1] + G, a[2]) / G, 1 - Math.exp(-dt * 10));
        w.swing.to((clamp(-on / G, -0.3, 0.3) + st * 0.30 + rough(w.t, 2) * (0.018 + 0.09 * st) + rough(w.t * 1.9, 55) * 0.07 * air - F[2] * 0.22) * open, dt); w.lag.to(clamp(-w.rate * 0.16, -0.2, 0.2), dt);      // stalled, the wing lies back behind him and rocks
      }
      w.speed = Math.hypot(...v.map((x,i)=>x-wind[i])); return w;
    };
    /** Whether something folds now, and how far what is folded has come. One at a time, with a moment between. */
    w.folds = (dt, open, air, luck) => {
      const F = w.fold; w.calm = Math.max(0, w.calm - dt); if (w.stall > 0.9) w.deep = true;
      const surges = w.deep && w.stall > 0.4 && Math.max(...w.pull) < 0.25; if (w.stall < 0.3 || surges) w.deep = false;      // let up all at once out of a deep stall, it dives forward past itself
      if (!w.tuck && !w.calm && open > 0.95) {
        if (surges && luck() < FOLDS.surge) w.tuck = { k: 2, deep: 0.65, t: 0, holds: 0.4 };
        else if (air > FOLDS.from && w.stall < 0.1 && luck() < FOLDS.often * (air - FOLDS.from) / (1 - FOLDS.from) * dt) w.tuck = { k: luck() < FOLDS.front ? 2 : luck() < 0.5 ? 0 : 1, deep: 0.55 + 0.45 * luck(), t: 0, holds: 0.4 + 0.9 * luck() };
      }
      const c = w.tuck; if (c) c.t += dt; for (const j of [0, 1, 2]) { const on = c && c.k === j && c.t < c.holds + FOLDS.shuts, help = 1 + 0.8 * (j < 2 ? w.pull[j] : Math.min(...w.pull)); F[j] = on ? Math.min(c.deep, F[j] + dt / FOLDS.shuts) : Math.max(0, F[j] - dt / FOLDS.opens * help); }
      if (c && c.t > c.holds + FOLDS.shuts && F[c.k] === 0) { w.tuck = null; w.calm = 1.5; }
    };
    return w;
  }

  /** His pilot chute, towed behind the wing (Ric, 2026-12-30: "the pilot chute is also not acting like a real one it is stagnant"). A light bag of air on a line: the wind drags it straight back along
      the way the wing is really going, so it rides up behind a wing that sinks, swings wide in a turn and comes over the top in a stall. The air it spills throws it from side to side, quicker and
      harder the faster it goes, and the line only pulls: thrown toward the wing, it hangs slack until the wind takes it up again. Its weight and drag are judged, for one 65 cm across. */
  const TOW = { line: 3.5, heavy: 0.35, drag: 0.17, spill: 0.34, sinks: 3.5 };      // metres of line; kilograms, with the air in it; half the air's weight times its drag area; how hard the spilling throws it, a share of its drag; how it falls with no wind
  function pilot(line = TOW.line) {
    const o = { p: [0, 0, 0], v: [0, 0, 0], t: 0, tight: 1, nose: [0, 1, 0] };
    /** at: where its line is sewn to the wing; v: how fast that goes. */
    o.start = (at, v, seed = 0) => { const s = Math.hypot(...v) || 1; o.p = at.map((a, i) => a - v[i] / s * line); o.v = [...v]; o.t = seed; o.at = [...at]; o.tight = 1; return o; };
    o.step = (dt, at, ground = -1e9, wind = [0,0,0]) => {
      if (!(dt > 0)) return o; const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n, from = o.at, goes = at.map((a, i) => (a - from[i]) / dt); let pulls = 0;
      for (let k = 1; k <= n; k++) {
        const a = from.map((f, i) => mix(f, at[i], k / n)), rel = o.v.map((x,i)=>x-wind[i]), s = Math.max(0.01, Math.hypot(...rel)), d = rel.map((x) => x / s), D = TOW.drag * s * s / TOW.heavy; o.t += h * clamp(s / 9, 0.15, 1.8);
        // two ways square to the wind, and how hard the spilled air throws it each way: a slow swing about, and a quick shake
        let x = [d[2], 0, -d[0]]; const l = Math.hypot(...x); x = l > 0.05 ? x.map((q) => q / l) : [1, 0, 0]; const y = [d[1] * x[2] - d[2] * x[1], d[2] * x[0] - d[0] * x[2], d[0] * x[1] - d[1] * x[0]], T = o.t;
        const f = D * TOW.spill * (0.75 * rough(T * 2.6, 21) + 0.9 * Math.sin(T * 17 + 2 * rough(T, 5))), g = D * TOW.spill * (0.75 * rough(T * 2.3, 34) + 0.9 * Math.sin(T * 14.3 + 2 * rough(T, 8)));
        const slip = goes.map((q, i) => o.v[i] - q), on = slip[0] * d[0] + slip[1] * d[1] + slip[2] * d[2], eases = TOW.drag * s / TOW.heavy * 0.5;      // swinging, the air slows it about half as much as it would head on
        for (let i = 0; i < 3; i++) { o.v[i] += (-D * d[i] + x[i] * f + y[i] * g - (slip[i] - on * d[i]) * eases) * h; } o.v[1] -= G * h; for (let i = 0; i < 3; i++) o.p[i] += o.v[i] * h;
        const r = o.p.map((q, i) => q - a[i]), far = Math.hypot(...r); if (far > line) { const e = r.map((q) => q / far), out = e.reduce((q, c, i) => q + c * (o.v[i] - goes[i]), 0); for (let i = 0; i < 3; i++) { o.p[i] = a[i] + e[i] * line; if (out > 0) o.v[i] -= e[i] * out; } pulls++; }
        if (o.p[1] < ground) { o.p[1] = ground; o.v = o.v.map((q) => q * (1 - Math.min(1, 9 * h))); }
      }
      o.at = [...at]; o.tight += (pulls / n - o.tight) * (1 - Math.exp(-dt * 14));
      // it points between along its line and into the wind it feels, so it tips as it swings
      const r = o.p.map((q, i) => (q - at[i]) / line), s = Math.max(1, Math.hypot(...o.v)), m = r.map((q, i) => q - o.v[i] / s * 0.9), l = Math.hypot(...m) || 1; o.nose = m.map((q) => q / l); return o;
    };
    return o;
  }

  /* Freefall (Ric, 2026-12-30: "make the falling from sky feel good and right like look into how people move their bodies to move in the air"). Nothing pushes him but the air, and what it does
     depends on how he holds himself: HOLDS is what each way of lying on it settles at, metres a second [down, ahead, to his right]. Read: about 54 belly down and 72 or more head down; a good track 40 down and
     nearly as far ahead (Wikipedia, "Tracking (skydiving)" and "Freeflying"). Judged: the rest. He gets to those speeds the way a real one does, slowly, because the air has to do it: just off the edge there is
     hardly any, and he can't steer yet. */
  const HOLDS = { belly: [54, 0, 0], track: [42, 36, 0], dive: [78, 14, 0], back: [57, -3, 0], slow: [48, -8, 0], side: [55, 0, 10], tuck: [64, 0, 0] };
  /** How much air he has to work with: 0 standing still, 1 at full speed on his belly. */
  const bites = (v) => clamp((Math.hypot(...v) / 50) ** 2, 0, 1.25);
  /** One step of falling. v: his speed, map's way, changed here; yaw: the way his head points; holds: how much of each of HOLDS he is in, `side` from -1 to 1. */
  function falls(dt, v, yaw, holds) {
    let [down, on, over] = HOLDS.belly; for (const k in holds) { const w = holds[k], h = HOLDS[k]; down += Math.abs(w) * (h[0] - HOLDS.belly[0]); on += Math.abs(w) * h[1]; over += w * h[2]; }
    const fx = Math.sin(yaw), fz = -Math.cos(yaw), far = Math.hypot(on, over), s0 = Math.hypot(down, far), drag = G * down / s0 ** 3, lift = G * far / s0 ** 3, e = far > 0.01 ? [(fx * on - fz * over) / far, 0, (fz * on + fx * over) / far] : [0, 0, 0];
    const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n; for (let i = 0; i < n; i++) {
      const s = Math.hypot(...v), d = v.map((a) => a / (s || 1)), t = e[0] * d[0] + e[2] * d[2]; let u = e.map((a, k) => a - t * d[k]); const l = Math.hypot(...u) || 1; u = u.map((a) => a / l);      // lift is square to the way he is going, toward the way he leans on it
      for (let k = 0; k < 3; k++) v[k] += (-drag * s * s * d[k] + lift * s * s * u[k] * Math.min(1, l * 4) - (k === 1 ? G : 0)) * h;
    }
    return v;
  }

  /* Flips and spins (Ric, 2026-12-30: "when falling through the air people can do tucks right and flips and spins?"). He turns over as a thing turns in the air: what turning he has, he keeps, so curled up
     he goes round fast and opened out he slows by as much as his weight is further from the middle (ROUND: a straight body against a tucked one, flipping end over end and spinning about its length; judged from
     what divers and gymnasts are measured at, about 3 to 1 and 1.6 to 1). The air can push him round, and slows him; and when he opens out it brings him back belly down, which is what an arch is for.
     q: how far over he is, from lying belly down; w: how fast, radians a second [head first, to his left side down]. */
  function flips() {
    const ROUND = [3, 1.6], PUSH = [13, 15], SLOWS = 2.2, RIGHTS = 3.6, f = { q: [0, 0, 0, 1], w: [0, 0], tuck: 0 };
    const mul = (a, b) => [a[3] * b[0] + a[0] * b[3] + a[1] * b[2] - a[2] * b[1], a[3] * b[1] - a[0] * b[2] + a[1] * b[3] + a[2] * b[0], a[3] * b[2] + a[0] * b[1] - a[1] * b[0] + a[2] * b[3], a[3] * b[3] - a[0] * b[0] - a[1] * b[1] - a[2] * b[2]];
    f.start = () => { f.q = [0, 0, 0, 1]; f.w = [0, 0]; f.tuck = 0; return f; };
    /** How far off belly down, in radians. */
    f.off = () => 2 * Math.acos(Math.min(1, Math.abs(f.q[3])));
    /** Which way his back faces: 1 is up, as it lies belly down, -1 is under him. */
    f.up = () => 1 - 2 * (f.q[0] ** 2 + f.q[1] ** 2);
    /** ask: which way he throws himself, -1 to 1 each; tuck: how far curled up; bite: how much air there is; fresh: he has only just jumped, and has the push of his legs still. */
    f.step = (dt, ask, tuck, bite, fresh) => {
      const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n, was = f.tuck; f.tuck = tuck; const air = Math.min(1, bite), has = Math.max(air, fresh ? 0.8 : 0.12), open = 1 - tuck;
      for (let i = 0; i < 2; i++) f.w[i] *= (1 + (ROUND[i] - 1) * (1 - was)) / (1 + (ROUND[i] - 1) * (1 - tuck));      // opening out slows him, curling up speeds him
      for (let k = 0; k < n; k++) {
        const s = f.q[3] < 0 ? -1 : 1, half = Math.acos(Math.min(1, f.q[3] * s)), l = Math.sin(half), a = l > 1e-5 ? 2 * half * s / l : 2 * s, home = [f.q[0] * a, f.q[1] * a, f.q[2] * a], hold = RIGHTS * Math.sqrt(Math.max(0.3, air)) * open, w = [f.w[0], f.w[1], 0];
        for (let i = 0; i < 2; i++) { f.w[i] += (ask[i] * tuck * PUSH[i] * has - f.w[i] * (SLOWS * Math.max(0.06, air) + 1.9 * hold) - hold * hold * home[i]) * h; w[i] = f.w[i]; }
        w[2] = -hold * home[2];      // what is left over as a twist, after a flip and a spin together, comes out as he straightens
        const v = Math.hypot(...w) * h / 2, z = v > 1e-9 ? Math.sin(v) / v * h / 2 : h / 2; f.q = mul(f.q, [w[0] * z, w[1] * z, w[2] * z, Math.cos(v)]); const m = Math.hypot(...f.q); f.q = f.q.map((q) => q / m);
      }
      return f;
    };
    return f.start();
  }

  /** The canopy catching him, as how fast he would come down if it stayed as open as it is now. t: seconds since the lines came tight. It hits twice (RIG.md): the lines
      snapping straight, and a third of a second later the cloth filling. */
  const CATCH = [[0, 44], [0.06, 20], [0.2, 24], [0.33, 22], [0.5, 9.5], [0.95, 6.5], [1.6, 5]];
  const caught = (t) => { let i = 0; while (i < CATCH.length - 2 && t >= CATCH[i + 1][0]) i++; const [a, x] = CATCH[i], [b, y] = CATCH[i + 1]; return mix(x, y, clamp((t - a) / (b - a), 0, 1)); };
  const HARDEST = 6.5;                                                       // g: a firm opening. Real ones are usually 3 to 6 (RIG.md)

  return { behind, FOLDS, falls, bites, HOLDS, flips, wing, pilot, TOW, spring, rough, caught, clamp, mix, ease, wrap, TRIM, HARDEST, G, CANOPY, CL0, CD0, density, payload };
})();
if (typeof module === "object") module.exports = Air;
