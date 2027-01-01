"use strict";
/* Pulling his landed parachute along the ground by its lines. Ric, 2026-12-31: "You should be able to pull the parachute around. It just can snag on stuff and rip or pull you back if you have momentum."
   No page and no graphics in here. body.js asks it twice a step: strains() before he moves, for what the lines do to him, and moves() after, for what he does to the canopy. land.js draws `bunch` (one number; `heap` is exits.js's and is four, and sharing the name froze the game once he dragged it: Ric, 2026-12-31), `pull`, `snag` and the tears.

   A canopy and its lines weigh about 4 kg, so what holds him is rubbing, and at a run the air it catches; neither is much against a man. A snag is: then he is on a rope with 85 kg of his own momentum. The rope gives a little (the
   lines, the cloth, the harness, his body), so a walk into the end of it is a tug of about 1,100 newtons and a run 3,500 or more. Every snag holds only so much: under that it stops him or throws him back, over it it lets go, usually by the cloth
   ripping. The weights are worked out; how often it catches, and how much each snag holds, are judged by feel and Ric's to change. */
const Haul = (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const HIM = 85, CLOTH = 4, RUBS = 0.55, CATCHES = 1.3;                     // kg, kg, how hard cloth rubs on sand and rock, newtons for each (m/s)² of the air it catches
  const PUSH = 240, STIFF = 6000, DAMPS = 260;                               // newtons: how much load it takes to stop him walking; how hard the taut lines spring, a metre, and for each m/s
  const HOLDS = { bush: [500, 3200], rock: [900, 4200], ground: [350, 1500] };      // newtons a snag takes before it goes, least and most
  const CATCH = { bush: 0.34, rock: 0.26, ground: 0.0012 };                  // the chance that a piece of it that comes across one catches there
  const RIPS = { bush: 0.55, rock: 0.85, ground: 0.6 };                      // and that when it goes, it is the cloth that goes and not the twig
  const LOOKS = 0.3, FREE = 1.6, UNHOOK = 1.1, TEARS = 4, DOWN = 3.4;        // metres between looks for something to catch on; metres it slides before it can catch again; how near he lifts it off; tears at most (land.js has as many); the speed that takes him off his feet
  const ang = (x, z) => Math.atan2(x, -z);

  function make({ floor, brush, luck }) {
    const across = (c) => [Math.cos(ang(...c.pull)), Math.sin(ang(...c.pull))];
    /** What there is for it to catch on at a place: null for bare ground. */
    function what(c, x, z) {
      const y = c.mid[1] + (c.falls ? c.falls[0] * (x - c.mid[0]) + c.falls[1] * (z - c.mid[2]) : 0); if (brush && brush(x, y + 0.2, z) > 0.1) return { kind: "bush", at: [x, y + 0.15, z] };
      const h = floor(x, z, y + 1.4, y - 0.6); return h !== null && h - y > 0.17 ? { kind: "rock", at: [x, h, z] } : h === null && floor(x, z, y + 4, y + 1.4) !== null ? { kind: "rock", at: [x, y + 0.3, z] } : { kind: "ground", at: [x, y, z] };
    }
    function catches(c, s) {
      const hold = HOLDS[s.kind], k = luck(); c.snag = { ...s, holds: hold[0] + (hold[1] - hold[0]) * k ** 1.3, way: [...c.pull], work: 0, load: 0, hit: 0, age: 0, off: [s.at[0] - c.mid[0], s.at[2] - c.mid[2]] }; c.told = { what: "snag", kind: s.kind, n: (c.told?.n || 0) + 1 }; }
    /** It comes away: with a rip, or only off the twig. force: newtons it went at. */
    function goes(c, force, rip) {
      const s = c.snag; c.snag = null; c.slip = 0; c.told = { what: rip ? "rip" : "free", kind: s.kind, n: (c.told?.n || 0) + 1 }; if (!rip) return; const list = c.torn ||= [], w = across(c), a = s.off[0] * w[0] + s.off[1] * w[1];
      // What it caught on makes the rip (KIND in cutaway.js): a stone under it a small hole; a thorn two cuts at right angles and a flap; an edge of rock a long slit. Woven cloth tears along its threads, so front to back or side to side, and hardly ever both skins at once. The sizes are judged
      const [kind, long] = s.kind === "bush" ? [1, clamp(0.05 + force / 14000, 0.07, 0.28)] : s.kind === "ground" ? [0, clamp(0.03 + force / 20000, 0.04, 0.12)] : [2, clamp(0.16 + force / 9000, 0.18, 0.7)];
      // where on the wing: across it by how far to the side it caught, and somewhere from its front to its back. A tear runs on from one that is near
      const at = [clamp(0.5 + a / 4.4, 0.06, 0.94), 0.2 + 0.65 * luck()], by = list.find((t) => Math.hypot((t[0] - at[0]) * 6, (t[1] - at[1]) * 3.3) < 0.8) || (list.length >= TEARS ? list[Math.floor(luck() * TEARS) % TEARS] : null);
      if (by) { by[2] = Math.min(1.1, by[2] + long * 0.6); if (by[2] > 0.2 && by[4] < 2) by[4] = 2; } else { const way = luck(), skin = luck(); list.push([...at, long, (way < 0.65 ? 1.57 : 0) + (way - 0.5) * 0.14, kind, skin < 0.45 ? 1 : skin < 0.85 ? 2 : 3, 0, luck(), 0]); }
    }
    /** Before he moves. want: which way he wants to go, and how fast. Gives back what of it he can, and leaves in c: load, newtons in the lines; lean, 0 to 1, how hard he pulls. */
    function strains(c, want, v, p, dt) {
      const d = [p[0] - c.mid[0], p[2] - c.mid[2]], l = Math.hypot(...d) || 1, n = d.map((x) => x / l), x = l - c.far, w = want[0] * n[0] + want[1] * n[1], out = v[0] * n[0] + v[2] * n[1], s = c.snag; c.yank = 0; c.lean = 0; c.load = 0;
      if (!s) { if (x < -0.12 || w <= 0) return want; c.load = CLOTH * 9.81 * RUBS + CATCHES * out * out; const slow = clamp((CLOTH * 9.81 * RUBS + CATCHES * w * w) / PUSH, 0, 0.6); c.lean = c.load / PUSH; return [want[0] - n[0] * w * slow, want[1] - n[1] * w * slow]; }
      s.age += dt; s.pulls = (s.pulls || 0) + ((x > -0.06 && w > 0 ? Math.min(1, 0.35 + STIFF * Math.max(0, x) / 2500) : 0) - (s.pulls || 0)) * (1 - Math.exp(-dt * 14)); if (Math.hypot(p[0] - s.at[0], p[2] - s.at[2]) < UNHOOK) { goes(c, 0, false); return want; }      // he is there: he lifts it off
      if (x < -0.8) s.taut = false; if (x <= 0) { s.hit = Math.max(0, out); if (!s.taut || w <= 0) return want; if (x > -0.06) c.lean = Math.min(1.4, w / 1.4); const most = 0.05 - x * 3; if (w > most) { s.work += c.lean * dt; if (s.work > 0.8 + s.holds / 620) goes(c, 700, luck() < RIPS[s.kind] * 0.6); return want.map((q, i) => q - n[i] * (w - most)); } return want; }
      if (!s.taut) s.hit = Math.max(s.hit, out); s.taut = true;
      if (n[0] * s.way[0] + n[1] * s.way[1] < 0.25) { goes(c, 0, false); return want; }      // pulled the other way it slips off
      const f = Math.max(0, STIFF * x + DAMPS * out); c.load = f; s.load = Math.max(s.load, f); if (f > s.holds) { goes(c, f, luck() < RIPS[s.kind]); return want; }
      for (const [i, k] of [[0, 0], [2, 1]]) v[i] -= n[k] * f / HIM * dt;
      // all his way is gone, and it throws him back
      if (s.hit > 0.9 && out - f / HIM * dt <= 0.05) { c.yank = s.hit; s.hit = 0; const back = Math.min(1.6, c.yank * 0.32); for (const [i, k] of [[0, 0], [2, 1]]) v[i] = v[i] - n[k] * (v[0] * n[0] + v[2] * n[1]) - n[k] * back; c.reel = 0.45; }
      if (s.hit > 0.9) return want;      // still coming: his legs are running, not braking

      if (w <= 0) return want; const e = Math.min(1.4, w / 1.4); c.lean = e; s.work += e * dt; if (s.work > 0.8 + s.holds / 620) goes(c, 700, luck() < RIPS[s.kind] * 0.6);      // hauling on it works it loose in the end
      const to = want.map((q, i) => q - n[i] * w), left = Math.hypot(...to), all = Math.hypot(...want) || 1; return left > 0.07 ? to : want.map((q) => q / all * 0.07);      // the last of it only turns him
    }
    /** After he has moved: it comes along after him. beds: how the ground lies under it. Gives how far it went. */
    function moves(c, p, dt) {
      if (c.reel) c.reel = Math.max(0, c.reel - dt); c.bunch ||= 0; c.run ||= 0; c.quick = (c.quick || 0) * Math.exp(-dt * 6); const d = [p[0] - c.mid[0], p[2] - c.mid[2]], l = Math.hypot(...d) || 1, n = d.map((x) => x / l), x = l - c.far; c.pull ||= [...n];
      if (c.snag) { if (x > 1.1) goes(c, c.snag.holds, true); else return 0; } if (x <= 0) return 0;
      c.mid[0] += n[0] * x; c.mid[2] += n[1] * x; c.p[0] += n[0] * x; c.p[2] += n[1] * x; const k = 1 - Math.exp(-x * 1.5), to = [c.pull[0] + (n[0] - c.pull[0]) * k, c.pull[1] + (n[1] - c.pull[1]) * k], m = Math.hypot(...to); if (m > 0.05) c.pull = to.map((v) => v / m);
      const o = [c.p[0] - c.mid[0], c.p[2] - c.mid[2]], err = wrap(ang(...n) - ang(...o)), a = err * (1 - Math.exp(-x * 0.9)), cs = Math.cos(a), sn = Math.sin(a); c.p[0] = c.mid[0] + o[0] * cs - o[1] * sn; c.p[2] = c.mid[2] + o[0] * sn + o[1] * cs; c.yaw = wrap(c.yaw + a); c.round = a;      // it swings round behind him
      c.bunch += (1 - c.bunch) * (1 - Math.exp(-x * 0.55)); c.run += x; c.quick += (Math.min(1, x / Math.max(dt, 1e-3) / 4) - c.quick) * (1 - Math.exp(-dt * 12)); c.slip = (c.slip ?? 0) + x; c.since = (c.since || 0) + x;
      if (c.since > LOOKS) { c.since = 0; if (c.slip > FREE) { const w = across(c), wide = 2.7 * (1 - 0.55 * c.bunch); for (let i = 0; i < 3 && !c.snag; i++) { const r = (luck() * 2 - 1) * wide, f = (luck() * 2 - 1) * 0.8, s = what(c, c.mid[0] + w[0] * r + c.pull[0] * f, c.mid[2] + w[1] * r + c.pull[1] * f); if (luck() < CATCH[s.kind]) catches(c, s); } } }
      return x;
    }
    return { strains, moves, goes, catches, what };
  }
  return { make, DOWN, HOLDS };
})();
if (typeof module === "object") module.exports = Haul;
