"use strict";
/* The skydiving rig in use: its main can be let go of, and it has a second canopy. No page and no graphics: body.js asks, person.js brings the pieces, land.js draws them. SKYRIG.md is about the rig itself.

   Ric, 2026-12-31: "when jumping from the plane have the skydiving rig. it should have two canopies and C should be the cutaway. make the animation for the pull. space is pull the secound chute."

   Later that day: "if i click space. then click spce again it will open both chutes without dropping the first chute and i have two canopies out which is a real thing". So Space with the main still on him pulls the reserve beside it (`both`; pair() says how the two sit).

   So Space throws the main's pilot chute, as on the BASE rig. C: his right hand goes to the red handle and his left to the silver one, he peels the red one off and drives it down, the three rings let go and the main leaves. He falls again
   with his left hand still on the silver handle, and Space pulls that: the reserve. Real rigs mostly carry a lanyard from the main that pulls the reserve's pin by itself (SKYRIG.md); here it is left off, because Space is to do it.
   One hand to each handle is one of the ways it is really taught, both hands to each in turn is the other. The times below are judged. Nothing here is instruction. */
const Cutaway = (() => {
  // Seconds from asking. REACH: his hand is on the handle. PEEL: it is off its patch. OUT: his arm is at its full length and the cable is clear. DROPS: he lets the handle go
  const REACH = 0.42, PEEL = 0.58, OUT = 0.88, DROPS = 1.35, GONE = 4, G = 9.81;
  /* One for each side: the middle of the handle, where his fist is once it is peeled and once he has driven it down, and which way his elbow points. As he stands in his rest pose, metres: [left, back, up]. The first is where tools/skyrig.py sews them */
  const RED = { side: "_r", piece: "red", at: [-0.133, -0.186, 1.205], off: [-0.17, -0.27, 1.20], down: [-0.31, -0.24, 0.98], elbow: [-0.8, 0.55, -0.1] }, SILVER = { side: "_l", piece: "silver", at: [0.135, -0.176, 1.212], off: [0.17, -0.27, 1.21], down: [0.31, -0.24, 0.98], elbow: [0.8, 0.55, -0.1] };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  /* Two canopies on one man sit in one of three ways: "bi", one behind the other, the usual one; "side", next to each other; and "down", pulled apart and both diving at the ground, which only letting the main go gets him out of. SKYRIG.md has the sources.
     APART: how far each leans out from over his head, radians. FORE: how far the main sits ahead and the reserve behind. ROUGH: seconds of hard toggle or flare that push them on to the next. All judged. */
  const APART = { bi: 0, side: 0.40, down: 1.22 }, FORE = { bi: 0.30, side: 0.05, down: 0 }, ROUGH = { bi: 1.3, side: 1.2 }, BESIDE = 0.3, SINKS = 25;
  /** b: the reserve that is out beside the main. pull: his toggles. flying: are both full. */
  function pair(b, dt, pull, flying) {
    const hard = Math.abs(pull[0] - pull[1]) > 0.55 || Math.min(...pull) > 0.55; b.strain = flying && hard ? b.strain + dt : Math.max(0, b.strain - dt * 0.6);
    if (b.strain > ROUGH[b.form]) { b.form = b.form === "bi" ? "side" : "down"; b.strain = 0; }
    const k = 1 - Math.exp(-dt * 1.3); b.apart += (APART[b.form] - b.apart) * k; b.fore += (FORE[b.form] - b.fore) * k; b.dives = ease((b.apart - 0.5) / 0.6); return b;
  }

  function make(guy) {
    const { qmul, turn, conj, slerp } = guy.maths, fist = guy.at("open_belly", 1e4, false).q, chest = guy.id.spine_03;
    /* kit: "base" or "sky". let_: what has left the pack. shut: the main never came out of it. pulls: each handle he is about: t, seconds since he went for it; waits: he only holds it, and goes no further than REACH */
    const me = { kit: "base", let_: {}, pulls: [], lost: null, both: null, asked: false };
    me.fresh = () => { me.let_ = {}; me.pulls = []; me.lost = me.both = null; me.asked = false; };
    const pull = (h) => me.pulls.find((p) => p.h === h), goes = (h, waits) => { const p = pull(h); if (p) { if (!waits) p.waits = false; return p; } const q = { h, t: 0, waits, w: 0, done: false, free: null }; me.pulls.push(q); return q; };
    /** Is there a main to let go of? Only once it has been thrown. */
    me.canCut = () => me.kit === "sky" && !!me.let_.thrown && !me.let_.cut && (!me.let_.reserve || !!me.both) && !pull(RED);
    me.cut = () => { if (!me.canCut()) return false; goes(RED, false); if (!me.let_.reserve) goes(SILVER, true); return true; };
    me.canPull = () => me.kit === "sky" && !me.let_.reserve && !!me.let_.thrown;
    me.second = () => { if (!me.canPull()) return false; me.asked = true; return true; };
    /** Once a frame. Says what has just happened: "cut" as the rings let go, "reserve" as its pin comes out. */
    me.step = (dt) => {
      if (me.asked && (me.let_.cut || !pull(RED))) { me.asked = false; goes(SILVER, false); } const said = [];
      for (const p of me.pulls) {
        p.t += dt; if (p.waits) p.t = Math.min(p.t, REACH); if (!p.done && p.t >= OUT) { p.done = true; if (p.h === RED) { me.let_.cut = true; said.push("cut"); } else { me.let_.reserve = true; said.push("reserve"); } }
      }
      me.pulls = me.pulls.filter((p) => p.t < GONE); return said;
    };
    /** Puts his hands where they are wanted. s: how he stands, about `origin`; v: how fast he goes and wind: the air, both as he sees them. A handle he has dropped flies by itself. */
    me.arms = (s, dt, origin, v, hinged) => {
      const on = (q) => turn(s.Q[chest], q.map((x, i) => x - guy.head[chest][i])).map((x, i) => x + s.H[chest][i]);
      for (const p of me.pulls) {
        const { h, t } = p, sd = h.side; p.w = t < DROPS ? ease(t / (REACH * 0.8)) : 1 - ease((t - DROPS) / 0.45); if (p.w > 0) {
          const from = guy.grip(s, sd), to = t < REACH ? h.at : t < PEEL ? mix(h.at, h.off, ease((t - REACH) / (PEEL - REACH))) : mix(h.off, h.down, ease((t - PEEL) / (OUT - PEEL))), goal = on(to); if (t < REACH) { const out = 0.10 * Math.sin(Math.PI * p.w), k = turn(s.Q[chest], [h.elbow[0] * out, -out, 0]); for (let i = 0; i < 3; i++) goal[i] += k[i]; }      // round to it from in front, not through his ribs
          guy.arm(s, sd, mix(from, goal, p.w), turn(s.Q[chest], h.elbow)); hinged(s, sd, p.w); closes(s, sd, ease((t - REACH * 0.6) / (REACH * 0.4)) * p.w);
        }
        if (t >= REACH && t < DROPS && !p.waits) { const c = guy.id["hand" + sd]; p.rel ||= qmul(conj(s.Q[c]), s.Q[chest]); const Q = qmul(s.Q[c], p.rel), g = guy.grip(s, sd); p.held = { Q, X: turn(Q, h.at).map((x, i) => g[i] - x) }; p.free = null; }
        else if (t >= DROPS && p.held) {
          if (!p.free) p.free = { p: guy.grip(s, sd).map((x, i) => x + origin[i]), v: [...v], q: p.held.Q }; const f = p.free, sp = Math.hypot(...f.v), slow = Math.min(0.5, G * sp / 484 * dt); f.v = f.v.map((x) => x * (1 - slow)); f.v[2] -= G * dt; f.p = f.p.map((x, i) => x + f.v[i] * dt); f.q = qmul([0, Math.sin(dt * 4), 0, Math.cos(dt * 4)], f.q);      // 22 m/s: as fast as it falls. Judged
          p.held = { Q: f.q, X: turn(f.q, h.at).map((x, i) => f.p[i] - origin[i] - x) };
        }
      }
    };
    /** His fingers, round the handle. */
    function closes(s, sd, w) {
      if (w <= 0) return; for (const f of ["index", "middle", "ring", "pinky", "thumb"]) { let up = guy.id["hand" + sd]; for (const k of ["_01", "_02", "_03"]) { const i = guy.id[f + k + sd]; if (i === undefined) break; const open = s.Q[i], shut = qmul(s.Q[up], fist[i]); s.H[i] = turn(s.Q[up], guy.offset[i]).map((x, a) => x + s.H[up][a]); s.Q[i] = slerp(open, shut, w); up = i; } }
    }
    /** Which pieces of the rig are on him (tools/skyrig.py, PIECES). "hung" is not in its file: it is the rings under a canopy, off the BASE rig, whose harness this is. open: a canopy has come out of the pack. */
    me.pieces = (open) => {
      const l = me.let_, main = open && !l.shut, has = (h) => !me.pulls.some((p) => p.h === h && p.t >= REACH && !p.waits) && !(h === RED ? l.cut : l.reserve);
      return ["fixed", "box" + (l.reserve ? (main ? 2 : 3) : main ? 1 : 0), ...(l.cut ? ["big"] : main ? ["hung"] : ["risers", "big"]), ...(has(RED) ? ["red"] : []), ...(has(SILVER) ? ["silver"] : []), ...(l.thrown ? [] : ["pouched"])];
    };
    /** The handles that are off him, in his hand or falling. */
    me.loose = () => me.pulls.filter((p) => p.held).map((p) => ({ piece: p.h.piece, ...p.held }));
    return me;
  }
  return { make, pair, BESIDE, SINKS, REACH, PEEL, OUT, DROPS };
})();
if (typeof module === "object") module.exports = Cutaway;
