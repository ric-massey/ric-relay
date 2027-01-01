"use strict";
/* Contact-led movement studies, 2026-12-31. These deliberately small problems let
   Ric inspect one technique from any angle. The same Climb solver moves him;
   none supplies a skeleton pose or changes the real map. Angles/timing are authored,
   not motion capture. What is still wrong: PERSON.md, "The core moves, reworked". */
const ClimbStudy = (() => {
  const C = typeof Climb === "object" ? Climb : require("./climb.js"), W = typeof ClimbWall === "object" ? ClimbWall : require("./climb-wall.js"), B = typeof ClimbBalance === "object" ? ClimbBalance : require("./climb-balance.js"), O = typeof TopOut === "object" ? TopOut : require("./topout.js"), S = typeof Scramble === "object" ? Scramble : require("./scramble.js");
  const choices = {
    wall: "Free climbing · cracks and edges", scramble: "Scrambling · a slab, 30 to 56 degrees", top: "Over the top · climb up, get over, stand", easy: "Free climbing · easy, big holds, leaning back", moderate: "Free climbing · moderate, vertical edges", hard: "Free climbing · hard, small holds, overhanging", red: "Free climbing · very steep, 45 degrees, big holds", gaston: "Gaston · opposing feet", cross: "Cross-through · hip turn",
    heel: "Heel hook · oppose a barn door", toe: "Toe hook · oppose a barn door", slab: "Slab · smear and rock over", steep: "Overhang · backstep and drop knee",
    tips: "Crack · fingertips, 1.6 cm", fingers: "Crack · fingers, 2.4 cm", ring: "Crack · ring locks, 3.3 cm", thin: "Crack · thin hands, 4.3 cm", hands: "Crack · hands, 6 cm", cups: "Crack · wide hands, 8 cm", fists: "Crack · fists, 10 cm", handstack: "Crack · stacked hands, 12.5 cm", fiststack: "Crack · hand and fist, 16.5 cm", offwidth: "Crack · offwidth, 23 cm", wing: "Crack · wide offwidth, 31 cm", squeeze: "Crack · squeeze chimney, 45 cm", chimney: "Crack · chimney", roofcrack: "Roof · hand crack"
  };
  const widths = { tips: 0.016, cups: 0.080, handstack: 0.125, fiststack: 0.165, wing: 0.31, squeeze: 0.45, fingers: 0.024, ring: 0.033, thin: 0.043, hands: 0.062, fists: 0.102, offwidth: 0.235, chimney: 0.75, roofcrack: 0.062 };
  /* Three walls to climb freely, the same ledges scattered over each: what changes is how far it leans (degrees, + is over him), how deep the ledges are and how many. How he climbs them is not chosen here:
     climb.js works that out from the lean and the depth (hardness()). */
  const grounds = { easy: { angle: -14, deep: [0.065, 0.045], wide: 0.17, keep: 0.95 }, moderate: { angle: 0, deep: [0.036, 0.018], wide: 0.11, keep: 0.80 }, hard: { angle: 28, deep: [0.022, 0.020], wide: 0.08, keep: 0.62 }, red: { angle: 45, deep: [0.055, 0.035], wide: 0.15, keep: 0.80 } };
  function ground(name) {
    const g = grounds[name], y = (x, z) => -0.36 + (W.y(x, z) + 0.36) * 0.30, holds = W.holds.filter((h) => W.hash(h.seed, 3, 17) < g.keep && !(name === "easy" && h.side)).map((h) => { const deep = g.deep[0] + g.deep[1] * W.hash(h.seed, 5, 19); return { ...h, deep, y: y(h.x, h.z) + deep * 0.55, wide: h.side ? 0.15 : g.wide * (0.7 + 0.6 * W.hash(h.seed, 7, 23)), tall: 0.025 + deep * 0.45 }; });
    return { name, angle: g.angle, start: [0, 0.4], wall: { ...W, y, holds, cracks: [], crack: () => null, into: (p, r) => Math.max(0, y(p[0], p[2]) + r - p[1]), angle: g.angle, near: (x, z, r) => holds.filter((h) => Math.abs(h.z - z) < r && Math.hypot(h.x - x, h.z - z) < r) } };
  }
  /* Three and a half metres of moderate wall with a flat top, and its edge to hold on to. The face goes on past the edge in y(), for climb.js; topout.js, the page and the test know where it ends by `top`. */
  function edge() {
    const g = ground("moderate"), top = 3.5, w = g.wall, holds = w.holds.filter((h) => h.z < top - 0.16); for (let i = -12; i <= 12; i++) { const x = i * 0.2, deep = 0.06; holds.push({ x, z: top, y: w.y(x, top) + 0.004, deep, wide: 0.2, tall: 0.02, tilt: 0, seed: 9000 + i, side: 0, lip: true }); }
    return { name: "top", top, angle: 0, start: [0, 0.4], wall: { ...w, holds, top, near: (x, z, r) => holds.filter((h) => Math.abs(h.z - z) < r && Math.hypot(h.x - x, h.z - z) < r) } };
  }
  /* A bare slab that starts at 30 degrees, steepens to 46 and then 56, and rolls over to a flat top. In from its foot by `d`, a little uneven. */
  const SLAB = (() => { const lean = [[-9, 30], [0.6, 30], [1.9, 46], [3.3, 46], [4.1, 56], [4.9, 56], [5.9, 12], [6.3, 2], [20, 2]], at = (d) => { let i = 0; while (i < lean.length - 2 && d > lean[i + 1][0]) i++; const [a, b] = [lean[i], lean[i + 1]], u = Math.max(0, Math.min(1, (d - a[0]) / (b[0] - a[0]))); return a[1] + (b[1] - a[1]) * u * u * (3 - 2 * u); }, D0 = -3, N = 1400, E = 0.01, z = [-3 * Math.tan(Math.PI / 6)]; for (let i = 1; i < N; i++) z.push(z[i - 1] + Math.tan(at(D0 + (i - 0.5) * E) * Math.PI / 180) * E); return (d) => { const u = Math.max(0, Math.min(N - 1.001, (d - D0) / E)), i = Math.floor(u); return z[i] + (z[i + 1] - z[i]) * (u - i); }; })();
  function slabs() {
    const rough = (x, d) => 0.012 * (W.noise(x * 1.3, d * 1.3, 41) + 0.6 * W.noise(x * 3.1, d * 3.1, 43)) * Math.max(0, Math.min(1, (5.6 - d) / 0.6)), z = (x, y) => SLAB(-y) + rough(x, -y), top = SLAB(6.2), y = (x, h) => { let a = -3, b = 8; for (let k = 0; k < 26; k++) { const m = (a + b) / 2; if (z(x, -m) < h) a = m; else b = m; } return -a; };
    return { name: "scramble", top, angle: 0, start: [0, 0], ground: { z }, wall: { ...W, TALL: top, y, top, holds: [], cracks: [], crack: null, near: () => [] } };
  }
  /** Up the slab to the top, a rest, and down again facing in. By hand he goes where he is told. */
  function scrambles(guy, scene) {
    let who = S.make(guy, scene.ground, scene.start), playing = false, way = 1, wait = 0, pose = who.pose();
    return { get climber() { return who; }, get middle() { return who.body.p; }, get playing() { return playing; }, set playing(v) { playing = !!v; }, get label() { const n = Object.values(who.hands).filter((h) => h.on).length; return `${Math.round(who.angle)} degrees, ${["no hands", "one hand", "both hands"][n]}`; },
      step(dt, want) { if (playing) { if (wait > 0) { wait -= dt; want = { x: 0, z: 0 }; } else { want = { x: 0, z: way }; if (way > 0 ? who.body.p[1] < -6.35 : who.body.p[1] > 0) { way = -way; wait = 2; } } } who.step(dt, want); return (pose = who.pose()); } };
  }
  function make(name = "wall") {
    if (!choices[name]) name = "wall";
    if (name === "wall") return { name, wall: W, angle: 0, start: [0, 0.4] };
    if (grounds[name]) return ground(name);
    if (name === "top") return edge();
    if (name === "scramble") return slabs();
    const angle = ({ heel: 55, toe: 90, slab: -30, steep: 40, roofcrack: 90 })[name] || 0, base = -0.36, y = () => base;
    if (widths[name]) {
      const c = { x: () => 0, wide: (z) => z > -0.5 && z < 16 ? widths[name] : 0, deep: widths[name] > 0.4 ? 1.5 : 0.9 }, crack = (x, z) => ({ c, off: Math.abs(x) - c.wide(z) / 2 });
      const holds = W.holds.filter((h) => Math.abs(h.x) > widths[name] / 2 + 0.18).map((h) => ({ ...h, y: base + h.deep * 0.55 }));
      return { name, angle, start: [widths[name] / 2 + 0.36, 0.5], wall: { ...W, y, holds, cracks: [c], crack, angle, ringlocks: true, near: (x, z, r) => holds.filter((h) => Math.hypot(h.x - x, h.z - z) < r) } };
    }
    const holds = [], put = (x, z, technique, foot = false) => {
      const deep = foot && !technique?.includes("hook") ? 0.045 : 0.10, h = { x, z, y: base + deep * 0.55, deep, wide: technique?.includes("hook") ? 0.34 : 0.17, tall: 0.065, tilt: 0, seed: holds.length * 7 + 3, technique, foot, side: technique === "gaston" ? 1 : 0 };
      // Toe rubber hooks the underside, heel rubber the top, of a projecting lip.
      if (technique === "toe hook") h.z -= 0.055;
      if (technique === "heel hook") h.y = base + 0.095;
      holds.push(h); return { h, p: C.contact({ ...h, z: h.z + (technique === "toe hook" ? 0.055 : 0) }, foot ? (x > 0 ? "foot_l" : "foot_r") : (x > 0 ? "hand_l" : "hand_r"), technique) };
    };
    const at = {}, add = (n, x, z, technique) => { const o = put(x, z, technique, n.startsWith("foot")); return C.contact({ ...o.h, z }, n, technique); };
    const slab = name === "slab", hip = [0, slab ? 0.13 : name === "toe" ? 0.18 : 0.10, 1.13], intent = { hip, pitch: slab ? -12 : name === "toe" ? -6 : 0, turn: 0 };
    at.hand_l = add("hand_l", 0.30, slab ? 1.77 : 2.01);
    at.hand_r = add("hand_r", -0.30, slab ? 1.72 : 1.96);
    at.foot_l = add("foot_l", 0.24, 0.45, slab ? "smear" : "inside edge");
    at.foot_r = add("foot_r", -0.24, 0.57, slab ? "smear" : "inside edge");
    if (name === "heel" || name === "toe") {
      const same = name === "heel" ? "r" : "l", free = name === "heel" ? "l" : "r", m = same === "l" ? 1 : -1;
      // Supporting hand and foot on the same side. The other leg is a flag, not
      // an invisible foothold. Releasing that side's hand needs an opposing hook.
      holds.splice(holds.indexOf(holds.find((h) => h.foot && Math.sign(h.x) === -m)), 1);
      const support = holds.find((h) => h.foot && Math.sign(h.x) === m); support.x = m * 0.50;
      at["foot_" + same] = C.contact(support, "foot_" + same, "inside edge");
      at["foot_" + free] = C.contact({ x: -m * 0.36, y: 0.14, z: 0.48 }, "foot_" + free, "inside edge");
      at["foot_" + free].how.fit = "flag"; at["foot_" + free].how.load = false;
    }
    const moves = [], move = (n, x, z, technique, state = {}) => { moves.push({ n, p: add(n, x, z, technique), intent: { ...intent, ...state }, label: technique || "reach" }); };
    if (name === "gaston") {
      move("foot_r", -0.38, 0.70, "inside edge", { hip: [-0.07, 0.09, 1.18] });
      move("hand_l", 0.07, 1.98, "gaston", { hip: [-0.10, 0.05, 1.20], turn: -12, seconds: 1.7 });
      move("hand_r", -0.41, 2.14, undefined, { hip: [-0.10, 0.04, 1.23], turn: -8 });
    } else if (name === "cross") {
      move("foot_r", -0.25, 0.68, "outside edge", { hip: [0.06, 0.06, 1.19], turn: 10 });
      move("hand_r", 0.36, 2.19, "cross", { hip: [0.26, 0.04, 1.22], turn: 30, seconds: 2.0 });
      move("foot_l", 0.48, 0.70, "inside edge", { hip: [0.20, 0.06, 1.24], turn: 18 });
    } else if (name === "heel") {
      move("foot_l", 0.67, 1.10, "heel hook", { hip: [0.02, 0.06, 1.12], turn: 0, seconds: 1.9 });
      // Keep both hands while drawing the hips to the heel. Only then reach with
      // the left hand; the right hand and right foot stay as the opposition.
      moves.push({ n: "foot_l", p: moves[0].p, intent: { ...intent, hip: [0.08, 0.00, 1.22], turn: 0, seconds: 1.5 }, label: "weight the left heel" });
      move("hand_l", 0.55, 2.13, undefined, { hip: [0.08, -0.01, 1.24], turn: 0, seconds: 1.8 });
      move("foot_l", 0.58, 0.98, "inside edge", { hip: [0.10, 0.01, 1.27], turn: 0, seconds: 1.6 });
    } else if (name === "toe") {
      move("foot_r", -0.48, 1.04, "toe hook", { hip: [-0.08, 0.17, 1.12], turn: 12, seconds: 1.9 });
      move("hand_r", -0.48, 2.17, undefined, { hip: [-0.02, 0.13, 1.19], turn: -10, seconds: 1.8 });
      move("foot_r", -0.40, 0.83, "inside edge", { hip: [-0.05, 0.15, 1.22], turn: -6 });
    } else if (slab) {
      move("foot_l", 0.25, 0.83, "smear", { hip: [-0.04, 0.15, 1.17], seconds: 1.8 });
      move("hand_l", 0.40, 1.93, undefined, { hip: [0.18, 0.15, 1.30], pitch: -12, seconds: 2.0 });
      move("foot_r", -0.12, 0.94, "smear", { hip: [0.15, 0.15, 1.35], seconds: 1.8 });
    } else {
      move("foot_r", -0.40, 0.72, "outside edge", { hip: [0.02, -0.01, 1.15], turn: 16, seconds: 1.7 });
      move("hand_r", -0.08, 2.14, undefined, { hip: [0.02, -0.03, 1.19], turn: 20, seconds: 1.8 });
      move("foot_l", 0.40, 0.81, "inside edge", { hip: [0.06, -0.02, 1.21], turn: 10 });
    }
    // Retrace contacts one at a time. There is no teleport or phase reset when a loop ends.
    const previous = { ...at }, back = []; let previousIntent = intent;
    for (const m of moves) { back.unshift({ n: m.n, p: previous[m.n], intent: { ...previousIntent, seconds: 1.7 }, label: "release and return" }); previous[m.n] = m.p; previousIntent = m.intent; }
    const near = (x, z, r) => holds.filter((h) => Math.hypot(h.x - x, h.z - z) < r);
    const pivot = name === "heel" ? { hand: "hand_r", foot: "foot_r", hook: "foot_l", release: "hand_l" } : name === "toe" ? { hand: "hand_l", foot: "foot_l", hook: "foot_r", release: "hand_r" } : null;
    return { name, angle, at, intent, moves: [...moves, ...back], pivot, wall: { ...W, y, holds, cracks: [], crack: null, near, angle }, start: [0, 0.5] };
  }
  /** Up the wall, over the edge, and on his feet: climb.js until his hands are on top, topout.js from there. Playing, he starts again at the bottom after he has stood a while; by hand, when he is told to go on up. */
  function over(guy, scene) {
    let climber = C.make(guy, scene.wall, scene.start), top = null, stood = 0, playing = false, pose = climber.pose();
    return { get climber() { return climber; }, get top() { return top; }, get middle() { return top ? top.body.p : climber.body.p; }, get playing() { return playing; }, set playing(v) { playing = !!v; }, get label() { return !top ? "climbing to the edge" : top.done ? "standing on top" : "over the top"; },
      step(dt, want) {
        if (playing) want = { x: 0, z: 1 }; else if (top && !top.done && want.z < -0.2) want = { x: 0, z: 0 };
        if (top?.done && (stood += dt) > 2.5 && want.z > 0.2) { climber = C.make(guy, scene.wall, scene.start); top = null; stood = 0; }
        if (!top && want.z > 0.2 && O.ready(climber, scene.wall)) top = O.make(guy, scene.wall, climber);
        if (top) top.step(dt); else climber.step(dt, want); return (pose = (top || climber).pose());
      } };
  }
  function player(guy, scene) {
    if (scene.ground) return scrambles(guy, scene);
    if (scene.top) return over(guy, scene);
    const climber = C.make(guy, scene.wall, scene.start); if (scene.at) climber.stance(scene.at, scene.intent);
    let which = 0, rest = 0.75, label = "settle", playing = false, pose = climber.pose(), releaseHook = false, balance = null, swing = 0, rate = 0;
    return { climber, get middle() { return climber.body.p; }, get label() { return label; }, get playing() { return playing; }, set playing(v) { playing = !!v; }, get balance() { return balance; }, get swing() { return swing; }, get releaseHook() { return releaseHook; }, set releaseHook(v) { releaseHook = !!v; },
      step(dt, want) {
        if (scene.moves) { if (!playing && want.z <= 0.2) return pose; if (!climber.busy) { rest -= dt; if (rest <= 0) { const m = scene.moves[which]; climber.move(m.n, m.p, m.intent); label = m.label; which = (which + 1) % scene.moves.length; rest = 0.65; } } climber.step(dt, { x: 0, z: 0 }); } else climber.step(dt, want);
        pose = climber.pose();
        if (scene.pivot) {
          const p = scene.pivot, limbs = climber.limb, hook = limbs[p.hook], actual = hook.fly === 1 && /hook/.test(hook.p.how?.fit), m = B.mass(guy, pose), releasing = limbs[p.release].fly < 1 && limbs[p.release].fly > 0.01;
          balance = B.solve({ hand: limbs[p.hand].p, foot: limbs[p.foot].p, hook: actual ? hook.p : scene.moves.find((q) => /hook/.test(q.p.how?.fit)).p, center: m.center, angle: scene.angle, available: actual && !releaseHook }); balance.releasing = releasing; balance.engaged = actual && !releaseHook;
          // Counterfactual only while that hand is off. The remaining hand/foot
          // axis stays fixed; this never pretends a flag is a planted foot.
          const I = 85 * m.samples.reduce((v, s) => { const r = s.p.map((x, i) => x - balance.origin[i]), along = r.reduce((a, x, i) => a + x * balance.axis[i], 0); return v + s.weight * (r.reduce((a, x) => a + x * x, 0) - along * along); }, 0) + 0.4;
          let left = Math.min(dt, 0.1); while (left > 1e-8) { const d = Math.min(left, 1 / 120); rate += ((releasing && releaseHook ? balance.residual / I : -25 * swing) - 7 * rate) * d; swing = Math.max(-0.9, Math.min(0.9, swing + rate * d)); left -= d; }
          if (Math.abs(swing) > 1e-5) pose = B.rotate(pose, balance.axis, balance.origin, swing);
        }
        return pose;
      }
    };
  }
  return { choices, make, player };
})();
if (typeof module === "object") module.exports = ClimbStudy;
