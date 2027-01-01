"use strict";
/* The skydiving rig in use: its main can be let go of, and it has a second canopy. No page and no graphics: body.js asks, person.js brings the pieces, land.js draws them. SKYRIG.md is about the rig itself.

   Ric, 2026-12-31: "when jumping from the plane have the skydiving rig. it should have two canopies and C should be the cutaway. make the animation for the pull. space is pull the secound chute."

   Later that day: "if i click space. then click spce again it will open both chutes without dropping the first chute and i have two canopies out which is a real thing". So Space with the main still on him pulls the reserve beside it (`both`; pair() says how the two sit).

   So Space throws the main's pilot chute, as on the BASE rig. C: his right hand goes to the red handle, he peels it off and drives it down, the three rings let go and the main leaves. He falls again
   with both hands free, and on Space his left goes to the silver handle and pulls that: the reserve. (Ric, 2027-01-01: after a cutaway he falls normally, not holding the reserve handle. It used to wait there from the moment of C.)
   Later still: "c always cuts away if thew line gets pulled then it should pull the secound chute. but if the line isnt hooked up then the secound chute has to be deployed". So there is the line real rigs carry, from the main's riser to the reserve's pin (an RSL; `rsl`). Hooked up, and it is until he undoes it, the main pulls it as it goes.
   A main that never left the pack takes no riser away with it, so nothing pulls the line: then it is Space.
   One hand to each, one after the other, is judged: RESEARCH.md, 3.2. The times below are judged. Nothing here is instruction. */
const Cutaway = (() => {
  // Seconds from asking. REACH: his hand is on the handle. PEEL: it is off its patch. OUT: his arm is at its full length and the cable is clear. DROPS: he lets the handle go
  const REACH = 0.42, PEEL = 0.58, OUT = 0.88, DROPS = 1.35, GONE = 4, G = 9.81;
  /* One for each side: the middle of the handle, where his fist is once it is peeled and once he has driven it down, and which way his elbow points. As he stands in his rest pose, metres: [left, back, up]. The first is where tools/skyrig.py sews them */
  const RED = { side: "_r", piece: "red", at: [-0.133, -0.186, 1.205], off: [-0.17, -0.27, 1.20], down: [-0.31, -0.24, 0.98], elbow: [-0.8, 0.55, -0.1] }, SILVER = { side: "_l", piece: "silver", at: [0.135, -0.176, 1.212], off: [0.17, -0.27, 1.21], down: [0.31, -0.24, 0.98], elbow: [0.8, 0.55, -0.1] };
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); }, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

  /* Two canopies on one man sit in one of three ways: "bi", one behind the other, the usual one; "side", next to each other; and "down", pulled apart and both diving at the ground, which only letting the main go gets him out of. SKYRIG.md has the sources.
     APART: how far each leans out from over his head, radians. FORE: how far the main sits ahead and the reserve behind: at TOUCH the reserve's nose is against the main's tail, tucked just under it, and any less would put one through the other (cutaway-test.mjs measures it).
     Side by side they lean on each other, and their inner ends are squashed up (pressed). ROUGH: seconds of hard toggle or flare that push them on to the next. All judged. */
  const APART = { bi: 0, side: 0.47, down: 1.22 }, FORE = 0.26, TOUCH = 0.26, ROUGH = { bi: 1.3, side: 1.2 }, BESIDE = 0.12, SINKS = 25, SOFT = 0.30;
  /* Or they tangle: the reserve comes up through the main's lines, wraps round one side of them and only half fills. Nobody publishes how often (SKYRIG.md), so there are no odds here. Ric, 2026-12-31: "When I say chance I lean if it actually would". It goes by where the air takes the reserve and where the main is then (into);
     by friction of line wound round line, which holds e^(GRIPS x how far round) times what holds its loose end, and by how hard the main pulls, once he lets it go (parts); by the heat of nylon dragged across nylon, which melts a hole (burns); and by how hard the air stretches the cloth round that hole (runs).
     SPREAD: how far astray a reserve goes on its way up, radians, and how much more for each radian a second he spins. LOOSE: newtons that hold the loose end, the middle of the spread. LEANS: metres a second he comes down in a tangle, and with the main wrapped round the reserve. DRAGS: square metres of drag of a main streaming from it. GOES_IN: it has to go this far into the main's lines to catch there; short of it, it brushes past the cloth and opens beside it. Those six are judged: with them about 1 in 7 of the reserves pulled within four seconds of the main tangles, and PIA's test jumps had 1 in about 10.
     GRIPS: nylon on nylon. MELTS: joules for a metre of hole 3 mm wide, worked out from the cloth's weight; SHARE: how much of the heat stays in one place, judged. TEARS: newtons that tear the cloth on, its 5 lb. TESTED: 180 knots, which a reserve is proved to; nothing here opens apart below it. SEAM: half of what lies between two seams, metres */
  const RISES = 4.6, NARROW = 0.5;      // metres the reserve goes up before its lines are tight, and how near the main it has to pass to go into it: half of two bunches of cloth and line. Judged
  const SPREAD = [0.22, 0.25], LOOSE = [110, 0.7], LEANS = [13, 28], DRAGS = 1.0, GRIPS = 0.25, MELTS = 69, SHARE = 0.005, GOES_IN = 0.5, TEARS = 22, TESTED = 92.6, SEAM = 0.5, MASS = 85, RHO = 1.225;
  const strays = (luck) => { const u = clamp(luck(), 0.002, 0.998); return Math.log(u / (1 - u)) / 1.7; };      // near enough the bell curve
  /* b: the reserve that is out beside the main. pull: his toggles, which are the main's: the reserve's brakes stay stowed. flying: are both full. twisted: is the main wound up.
     Ric, 2027-01-01: "they dont hit each other. and they dont act how real ones would act". Each is a weight on a spring now, in gusts of its own, and answers the toggles; where they meet they knock, spring back and dent (b.dent; sail.js). What they do is the Dual Square Report's (RESEARCH.md, 1.3): one behind the other is where they belong, and only a steady pull keeps
     them out of it, unless they opened side by side (born); side by side they touch, end to end; and a downplane soon comes back by itself, unless the main is twisted. Turned away from the reserve they part, turned toward it the main runs into it, and in a flare it drops back on to the reserve's nose.
     MEET: how far each leans when their ends touch. CALM: seconds of easy flying before they go back. How hard and how often they knock is judged */
  const MEET = 0.42, CALM = { side: 3, down: 1.5 }, KNOCK = 0.06;
  function pair(b, dt, pull, flying, twisted = false) {
    const away = (pull[0] - pull[1]) * b.side, slow = Math.min(...pull), hard = Math.abs(away) > 0.55 || slow > 0.55, parts_ = b.form !== "side" || away > 0.55; b.born ??= b.form; b.strain = flying && hard && parts_ ? b.strain + dt : Math.max(0, b.strain - dt * 0.6); b.calm = hard || !flying ? 0 : (b.calm || 0) + dt;
    const to = (form) => { b.form = form; b.strain = b.calm = 0; b.clear = false; };
    if (b.strain > ROUGH[b.form]) to(b.form === "bi" ? "side" : "down"); else if (b.form === "down" && !twisted && b.calm > CALM.down) to("side"); else if (b.form === "side" && b.born !== "side" && (b.calm > CALM.side || away < -0.55 && b.clear)) to("bi");
    // full: how open the reserve is. It comes up behind the main, and pushes it forward as it fills
    b.clock = (b.clock || 0) + dt; const t = b.clock, full = b.full ?? 1, on = b.form !== "bi" && full >= 0.7, gust = full * 0.27 * (Math.sin(t * 0.83 + 1) + 0.6 * Math.sin(t * 2.13 + 2.3)), blow = full * 0.52 * (Math.sin(t * 1.07 + 0.5) + 0.7 * Math.sin(t * 2.71)); let hit = 0;
    const goal = !on ? 0 : b.form === "down" ? APART.down : b.clear ? MEET - 0.03 : APART.side + 0.06; b.va = (b.va || 0) + ((goal - b.apart) * (b.form === "down" ? 2.2 : 3.4) - (b.va || 0) * 1.5 + gust * (on ? 1 : 0.5) + full * 0.7 * clamp(away, -1, 1) + (b.clear && b.apart < MEET ? (MEET - b.apart) * 55 - b.va * 5 : 0)) * dt; const was = b.apart; b.apart = Math.max(-0.25, b.apart + b.va * dt);
    if (b.form === "side" && b.apart > MEET) b.clear = true; if (b.form === "side" && b.clear && b.apart < MEET && was >= MEET) hit = -b.va;      // end to end: they squash into each other and spring back
    const ahead = 1 - ease((Math.abs(b.apart) - 0.30) / 0.14), rest = full * (TOUCH - 0.01) * ahead; b.vf = (b.vf || 0) + ((rest - b.fore) * 5 - (b.vf || 0) * 1.7 + blow * ahead - full * 1.6 * slow * ahead) * dt; b.fore += b.vf * dt;
    if (full > 0.95 && ahead > 0.95 && b.fore < TOUCH) { hit = Math.max(hit, b.bi ? -b.vf : 0); b.bi = b.bi || b.fore > TOUCH - 0.03; b.fore = b.bi ? TOUCH : Math.min(TOUCH, b.fore + dt * 0.25); b.vf = Math.abs(b.vf) * 0.4; } else if (ahead < 0.5) b.bi = false;      // the reserve's nose is on the main's tail
    b.hit = hit > KNOCK ? hit : 0; b.knock = Math.max((b.knock || 0) * Math.exp(-dt * 3.2), Math.min(1, b.hit * 2.6), full * 0.55 * (b.form === "side" ? (b.clear ? clamp(-away, 0, 1) : 0) : b.bi && b.fore < TOUCH + 0.03 ? slow : 0)); b.dent = (b.dent || 0) + (b.knock - (b.dent || 0)) * (1 - Math.exp(-dt * 16));
    b.lag = 0.62 * (1 - full); b.press = full * ease((b.apart - 0.18) / 0.12) * (1 - ease((b.apart - 0.85) / 0.15));      // squashed before they slide past each other, never after
    b.tuck = full * ahead;      // one behind the other, the top of the reserve's nose is below the main's tail (under)
    b.dives = ease((b.apart - 0.7) / 0.45); return b;
  }
  /** Where a point of a wing that leans `apart` out from the other goes, so that it stops at the plane half way between them. a: how far round the point is, radians, toward the other wing; r: how far from his rings. The same sum as squashed() in land.js. */
  const pressed = (a, r, apart) => { const from = apart + 0.5 * Math.sin(apart) / Math.max(r, 1) + 0.02 - SOFT;      // they lean about his rings and are measured from half a metre above those, so without the sine there was a gap between two that touch (Ric, 2027-01-01)
    if (a <= from) return [a, r]; const to = from + SOFT * (1 - Math.exp(-(a - from) / SOFT)); return [to, r + 0.9 * (a - to)]; };
  /** Does the reserve go into the main as its lines come tight? air: the way the air goes past him, in the main's own frame [left, back, up]; open: how far the main is spread, 0 to 1; spin: radians a second he turns. 0 is no, and up to 1 is right into the middle of it.
      A main that flies has the air coming from in front, so the reserve goes out behind under its tail. One that is still opening, stalled or going round has it from below, and the reserve goes straight up into it */
  function into(air, open, spin, luck) {
    const s = Math.hypot(SPREAD[0], SPREAD[1] * spin), back = Math.atan2(air[1], air[2]) + 0.10 + s * strays(luck), side = Math.atan2(air[0], Math.max(air[2], 0.01)) + s * strays(luck), hi = 0.16 + 0.49 * open, lo = -0.10 - 0.15 * open, wide = 0.10 + 0.80 * open;
    const deep = Math.min(1, 2 * (hi - back) / (hi - lo), 2 * (back - lo) / (hi - lo), 1.5 * (wide - Math.abs(side)) / wide); return deep > GOES_IN ? (deep - GOES_IN) / (1 - GOES_IN) : api.force === "tangle" ? 0.5 : 0;
  }
  /** Does the reserve go up into a main he has let go of? along: how far off it is the way the reserve goes, metres; off: how far to one side of that, [x, y] */
  const follows = (along, off, spin, luck) => { const s = Math.hypot(SPREAD[0], SPREAD[1] * spin) * Math.max(along, 1); return along > -0.5 && along < RISES && Math.hypot(off[0] - s * strays(luck), off[1] - s * strays(luck)) < NARROW; };
  /** A tangle. wound: how far line goes round line, radians; hold: newtons at the loose end of it. k: how far into it they are; fill: how much of the reserve has air in it, and at 1 it is out; side: which of the main's sides it is round; choke: how far the main has shut the reserve by wrapping round it. */
  const tangle = (deep, spin, luck) => { const wound = 2 + 3 * deep + Math.min(3, 0.8 * spin); return { k: 0, fill: 0, side: luck() < 0.5 ? 1 : -1, armed: false, pumped: 0, clock: 0, turn: 0, wound, most: wound, hold: LOOSE[0] * Math.exp(LOOSE[1] * strays(luck)), choke: 0, wraps: false, cut: false }; };
  const holds = (s) => s.hold * Math.exp(GRIPS * s.wound);
  /** One frame of it. pull: his toggles, as far as he has them in his hands; spin: radians a second; speed: metres a second. Turning winds it up, a pump of both toggles shakes some of it out. True once it is out. */
  function wrestle(s, dt, pull, luck, spin = 0, speed = 0) {
    s.clock += dt; s.k = Math.min(1, s.k + dt / 0.7); s.pumped = Math.max(0, s.pumped - dt / 0.8); if (!s.cut) s.wound = Math.min(10, s.wound + (0.04 + 0.12 * Math.min(spin, 4)) * dt);
    const low = Math.min(...pull); if (low > 0.8) s.armed = true; else if (s.armed && low < 0.35) { s.armed = false; s.pumped = 1; s.wound = Math.max(0, s.wound - 0.5 - 1.6 * luck()); }
    s.most = Math.max(s.most, s.wound); if (s.wraps && s.wound < 4) s.wraps = false; s.choke = clamp(s.choke + (s.wraps ? dt / 1.5 : -dt / 0.8), 0, 1); s.fill = (1 - s.wound / s.most) * (1 - s.choke); s.turn = s.side * (3.6 + 0.5 * Math.sin(s.clock * 1.7)) * s.k * (1 - 0.6 * s.fill);
    s.slides = s.cut && 0.5 * RHO * speed * speed * DRAGS > holds(s) ? (s.slides || 0) + dt : 0; return s.wound < 0.35 || s.slides > 0.5;      // let go of, the main still pulls by its own drag, and may draw itself off
  }
  /** He lets the main go out of a tangle. open: how full the main is; spin. It pulls away with its share of his weight, and more if they were going round, against the friction. "clear", "caught", or "wrapped": held far too fast to slide, it comes down round the reserve and shuts it.
      heat: joules rubbed into the reserve's cloth as its lines ran out across it */
  function parts(s, open, spin) {
    const pull = 0.6 * MASS * Math.hypot(G, 3.5 * Math.min(spin, 4) ** 2) * open, held = holds(s), how = pull > held ? "clear" : held > 1.6 * pull && s.fill < 0.3 ? "wrapped" : "caught"; s.cut = true;
    if (how === "wrapped") { s.wraps = true; s.wound = Math.min(12, s.wound + 4); s.most = s.wound; } return { how, heat: how === "clear" ? (held - s.hold) * 4 : 0 };
  }
  /** He lets a main go that was not tangled. It is off along its own lines in a quarter of a second, but its risers go past the reserve's edge: does one catch? Not once both are full and apart; it can while the reserve is still opening. b: the reserve */
  const trails = (b, spin, luck) => api.force === "wrap" || Math.max(b.apart, (b.fore + Math.max(b.fore, b.lag || 0)) / 2) < Math.hypot(0.10, 0.12 * spin) * Math.abs(strays(luck));
  /** Metres of hole, half its length, that so much heat melts. Under 3 cm it is a scorch */
  const burns = (heat) => { const half = heat * SHARE / MELTS / 2; return half > 0.03 ? Math.min(SEAM, half) : 0; };
  /** The heat of a reserve dragged up through the main's lines as fast as this. */
  const rubbed = (s, speed) => 0.5 * RHO * speed * speed * 0.3 * (Math.exp(GRIPS * s.wound) - 1) * 2;
  /* RIPS (TODO.md 4.6; Ric, 2027-01-01: "make different types of rips. If you can stick your head in it ... and if you can put your body through it isn't there a chance it rips more and it could fall apart").
     One is a list: [across the wing 0 to 1, 1 his left; how far back 0 to 1; half its length, metres; which way it runs, 1.57 front to back; its KIND; which skin, 1 top, 2 bottom, 3 both; half how wide, metres, of a panel; a number of its own, for its looks; how far the next seam has gone]. With only the first four it is a slit through both.
     KIND: hole, a small puncture; corner, what a thorn leaves, two cuts at right angles with a flap between them; slit, a long straight one; panel, a cell's cloth gone from seam to seam.
     It is not luck that decides whether one runs on, but the air. The pull on the cloth at the end of a rip goes up with the pressure and with how long it is (the same sum the holes in a reserve had). Over TEARS the cloth goes, as far as the next seam. Over SEWN the seam goes too: then it is a panel, and then the cell beside it.
     So one a hand goes in never runs; one a head goes in runs to a seam on a firm opening; and one a body goes through can take the canopy apart. TEARS is the cloth's own 5 lb. SEWN, that a taped seam holds six times as much, is judged */
  const HOLE = 0, CORNER = 1, SLIT = 2, PANEL = 3, SEWN = 130, size = (rig) => { const span = Math.sqrt(rig.area * rig.aspect); return [span, span / rig.aspect, span / rig.cells]; };
  /** Pascals on the cloth: the air he flies through, or as he opens, what holds so many g of him up spread over the whole wing. */
  const presses = (speed, g, open, rho, rig) => Math.max(0.5 * rho * speed * speed * open, Math.min(g, 9) * MASS * 9.81 / rig.area);
  /** It becomes a panel: all of the cell it is in, on that skin. */
  const blows = (t, rig) => { const [, chord, cell] = size(rig), i = clamp(Math.floor(t[0] * rig.cells), 0, rig.cells - 1), half = clamp(Math.max(t[2], 0.3 * chord), 0, 0.43 * chord); t[5] = t[5] ?? 3; t[7] = t[7] ?? 0.5; t[0] = (i + 0.5) / rig.cells; t[1] = clamp(t[1], 0.05 + half / chord, 0.96 - half / chord); t[2] = half; t[3] = 1.5708; t[4] = PANEL; t[6] = cell / 2; t[8] = 0; return t; };
  /** A rip under so much air for so long. Changes it, and says what went: "" nothing, "runs" the cloth, "seam" a seam. */
  function grows(t, pascals, dt, rig) {
    const pull = 0.75 * pascals * Math.max(t[2], t[6] || 0); if (pull <= TEARS) return ""; const [, chord, cell] = size(rig);
    if (t[4] !== PANEL) { const seam = SEAM * Math.max(1, Math.ceil(t[2] / SEAM - 0.01)); if (t[2] < seam - 1e-6) { t[2] = Math.min(seam, t[2] + dt * 4); if (t[2] > 0.2) t[4] = SLIT; return "runs"; } if (pull <= SEWN) return ""; blows(t, rig); return "seam"; }
    if (pull <= SEWN) return ""; if (t[2] < 0.43 * chord) { t[2] = Math.min(0.43 * chord, t[2] + dt * 4); t[1] = clamp(t[1], 0.05 + t[2] / chord, 0.96 - t[2] / chord); }
    const lo = Math.round(t[0] * rig.cells - t[6] / cell), hi = Math.round(t[0] * rig.cells + t[6] / cell); if (hi - lo >= rig.cells) return ""; t[8] = (t[8] || 0) + dt * 4 / cell; if (t[8] < 1) return "runs"; t[8] = 0;
    const up = lo <= 0 || hi < rig.cells && rig.cells - hi >= lo; t[0] += (up ? 0.5 : -0.5) / rig.cells; t[6] += cell / 2; return "seam";      // the next cell, on the side with more of them left
  }
  /** How empty each cell is for its holes, 0 to 1, his right first. What comes in at a cell's mouth goes out again through the hole, faster through the top, where the air outside sucks, than through the bottom: the plain sum for two openings one after the other. MOUTHS: how high a mouth is, metres (judged from the mesh).
      SUCKS: the pressure outside against that of the air he meets, top and bottom. Judged */
  const MOUTHS = 0.30, SUCKS = [-1, 0.2], empties = (list, rig) => {
    const [span, , cell] = size(rig), out = new Array(rig.cells).fill(0), by = new Array(rig.cells).fill(0); for (const t of list || []) {
      const k = t[4] ?? SLIT, skin = t[5] ?? 3, wide = k === PANEL ? t[6] : k === SLIT ? Math.max(0.05, t[2] * Math.abs(Math.cos(t[3]))) : t[2], area = k === PANEL ? 4 * t[2] * t[6] : k === SLIT ? 1.33 * t[2] * 2 * gapes(t[2]) : 1.4 * t[2] * t[2], x = t[0] * span;
      for (let i = 0; i < rig.cells; i++) { const a = area * Math.max(0, Math.min((i + 1) * cell, x + wide) - Math.max(i * cell, x - wide)) / (2 * wide); if (skin & 1) { out[i] += a; by[i] += a * (1 - SUCKS[0]); } if (skin & 2) { out[i] += a; by[i] += a * (1 - SUCKS[1]); } } }
    return out.map((q, i) => q ? Math.min(1, q * by[i] / ((cell * MOUTHS) ** 2 + q * q)) : 0); };
  /** The same for each half cell, and for the whole of it once it has come apart: what sail.js draws. */
  const leaks = (list, rig) => { const all = 0.75 * fails(costs(list, rig)[0]); return empties(list, rig).flatMap((e) => [Math.max(all, e), Math.max(all, e)]); };
  /** Half how wide a slit gapes, metres, in the middle of it. land.js draws the same */
  const gapes = (half) => 1.3 * (0.03 + 0.14 * half);
  /** A hole somewhere on that side of it, along the way the lines run. */
  const hole = (half, side, luck) => [clamp(0.5 + side * (0.08 + 0.30 * luck()), 0.06, 0.94), 0.25 + 0.45 * luck(), half, 1.5708 + 0.5 * (luck() - 0.5), SLIT, 3, 0, luck(), 0];
  /** Holes from opening faster than it was proved for: none at all below TESTED. */
  const bursts = (speed, luck) => speed <= TESTED ? [] : Array.from({ length: Math.min(3, 1 + Math.floor((speed - TESTED) / 6)) }, (_, i) => hole(SEAM, i % 2 ? -1 : 1, luck));
  /** What holes cost (TODO.md 4.6): the share of his wing's span that is spoilt, and to which side of it, 1 his left. rig: whose size it is (air.js).
      Real parafoils have been flown with slits cut in the top, some at one side only, and the glide and turn measured (Gavrilovski 2012, Scheuermann 2015; RESEARCH.md 4.6): what counts is how much of the span
      is open and how far forward, so a rip from front to back costs less than one as long from side to side. How wide it gapes is land.js's. AFT: what one costs by where its front end is, nose to tail, a third
      of the way back being 1: the order is measured, the numbers between are judged */
  const AFT = [1.3, 1.1, 1, 0.8, 0.65, 0.5, 0.35, 0.22, 0.1], aft = (x) => { const k = clamp(x, 0, 1) * 8, i = Math.min(7, Math.floor(k)); return AFT[i] + (AFT[i + 1] - AFT[i]) * (k - i); };
  /* A hole as wide as it is long spoils a little more than its width (1.5, judged). UNDER: what one in the bottom skin alone costs against one in the top: the tests cut only the top, and a tear of 5 to 6 ft in the bottom of a middle cell is said to have flown well. Judged. A cell that has lost its air through a hole is lost as well, for as much of the span as it is */
  const UNDER = 0.4, costs = (list, rig) => { const [span, chord] = size(rig); let gone = 0, side = 0; for (const t of list || []) { const kind = t[4] ?? SLIT, k = (kind === PANEL ? 2 * t[6] : kind === SLIT ? 2 * t[2] * Math.abs(Math.cos(t[3])) + 1.7 * (0.05 + 0.17 * t[2]) : 3 * t[2]) / span * aft(t[1] - t[2] * Math.abs(Math.sin(t[3])) / chord) * (t[5] !== 2 ? 1 : kind === PANEL ? 0.8 : UNDER); gone += k; side += k * (t[0] - 0.5) * 2; } empties((list || []).filter((t) => t[4] !== PANEL), rig).forEach((e, i) => { const k = e / rig.cells; gone += k; side += k * ((i + 0.5) / rig.cells - 0.5) * 2; }); const most = Math.min(1, 1 / (gone || 1)); return [gone * most, side * most]; };
  /** With about this much of it gone it isn't a wing any more, but cloth on lines. RAG: metres a second he comes down under that; WHIRLS: how fast the side that is left turns him, radians a second. All judged: a skydiver whose two cells burst wrote that it spun too hard to look up (RESEARCH.md 4.6), and slits over 56 in 100 of the span were still flown, straight */
  const RAG = 21, WHIRLS = 3.4, fails = (gone) => { const k = clamp((gone - 0.40) / 0.32, 0, 1); return k * k * (3 - 2 * k); };
  /** Metres a second he comes down in it. */
  const sinks = (s) => LEANS[0] + (LEANS[1] - LEANS[0]) * s.choke;
  /** The reserve's cloth in a tangle stays under the main's. q: a point from the main's rings, [left, back, up], in the main's frame; k: how much. The same sum as under() in land.js: the main's lower side is 3.54 + .176 y from the rings, less where the knot pulls it down */
  function under(q, k, side) {
    const x = q[0], y = q[1], z = q[2], r = Math.hypot(x, z), a = Math.atan2(x, z), st = (u, v, w) => ease((w - u) / (v - u)), w = k * st(1.25, 0.98, Math.abs(a)) * st(-1.15, -0.80, y) * st(2.75, 2.35, y); if (w <= 0) return q;
    const dent = st(0.16, 0.34, a * side) * (1 - st(0.66, 0.90, a * side)) * (0.07 + 0.17 * st(-0.4, 2.1, y)) * 0.9, top = (3.54 + 0.176 * y) * (1 - dent) - 0.14, from = top - 0.55; if (r <= from) return q; const to = r + (from + 0.55 * (1 - Math.exp(-(r - from) / 0.55)) - r) * w; return [x * to / r, y, z * to / r];
  }
  /** What a tangle does to how he flies, 0 to 1. */
  const drags = (s) => s ? s.k * (1 - 0.6 * s.fill) : 0;

  /** The reserve's bag, sewn on to the end of a canopy file's points (Person.canopy) as kind 5: and the main's. land.js draws it while there is one. The reserve's is not tied to the canopy, which is why it is called a freebag; the main's stays on its pilot chute's line. Its size is judged. */
  function bag(c) {
    const [W, L, D] = [0.17, 0.21, 0.07], n = 6, P = [], N = [], T = []; for (let f = 0; f < 6; f++) { const ax = f >> 1, sg = f & 1 ? 1 : -1, at = P.length; for (let i = 0; i <= n; i++) for (let j = 0; j <= n; j++) { const q = [0, 0, 0]; q[ax] = sg; q[(ax + 1) % 3] = i / n * 2 - 1; q[(ax + 2) % 3] = j / n * 2 - 1; const l = Math.hypot(...q), soft = q.map((x) => x * 0.72 + x / l * 0.42), wave = 1 + 0.07 * Math.sin(q[0] * 5 + q[1] * 7) * Math.sin(q[2] * 4 + q[1] * 3); P.push([soft[0] * W * wave, soft[1] * L, soft[2] * D * wave]); N.push(q.map((x) => x / l)); if (i && j) { const k = at + i * (n + 1) + j, t = [[k - n - 2, k - 1, k], [k - n - 2, k, k - n - 1]]; for (const v of t) T.push(...(sg > 0 ? v : [v[0], v[2], v[1]])); } } }
    const more = P.length, m = c.n + more, p = new Int16Array(c.stages * m * 4), w = new Int8Array(c.stages * m * 4), col = new Uint8Array(m * 4), e = new Uint16Array(m * 2); col.set(c.c); e.set(c.e); P.forEach((_, i) => { const edge = Math.abs(P[i][1]) > L * 0.86 ? 0.6 : 1; col.set([66 * edge, 70 * edge, 78 * edge, 5], (c.n + i) * 4); });
    for (let s = 0; s < c.stages; s++) { p.set(c.p.subarray(s * c.n * 4, (s + 1) * c.n * 4), s * m * 4); w.set(c.m.subarray(s * c.n * 4, (s + 1) * c.n * 4), s * m * 4); P.forEach((q, i) => { for (let k = 0; k < 3; k++) { p[(s * m + c.n + i) * 4 + k] = Math.round(q[k] / c.span * 32767); w[(s * m + c.n + i) * 4 + k] = Math.round(N[i][k] * 127); } }); }
    const tri = new c.tri.constructor(c.tri.length + T.length); tri.set(c.tri); tri.set(T.map((i) => i + c.n), c.tri.length); return { ...c, n: m, p, m: w, c: col, e, tri };
  }

  function make(guy) {
    const { qmul, turn, conj, slerp } = guy.maths, fist = guy.at("open_belly", 1e4, false).q, chest = guy.id.spine_03;
    /* kit: "base" or "sky". let_: what has left the pack. shut: the main never came out of it. pulls: each handle he is about: t, seconds since he went for it */
    const me = { kit: "base", let_: {}, pulls: [], lost: null, both: null, asked: false, rsl: true, auto: 0 };      // auto: seconds until the line has the reserve's pin out. let_.auto: it was the line that did it, so the silver handle is still on him
    me.fresh = () => { me.let_ = {}; me.pulls = []; me.lost = me.both = null; me.asked = false; me.auto = 0; };
    const pull = (h) => me.pulls.find((p) => p.h === h), goes = (h) => { if (!pull(h)) me.pulls.push({ h, t: 0, w: 0, done: false, free: null }); };
    /** Is there a main to let go of? Only once it has been thrown. */
    me.canCut = () => me.kit === "sky" && !!me.let_.thrown && !me.let_.cut && (!me.let_.reserve || !!me.both || !!me.lost?.on) && !pull(RED);      // lost.on: a main that never opened, still on him with the reserve out
    me.cut = () => { if (!me.canCut()) return false; goes(RED); return true; };
    me.canPull = () => me.kit === "sky" && !me.let_.reserve && !!me.let_.thrown;
    /** The main has pulled the line: nothing is left for his hand to do. */
    me.fires = () => { me.auto = 0; me.asked = false; me.let_.auto = true; };
    me.second = () => { if (!me.canPull()) return false; me.asked = true; return true; };
    /** Once a frame. Says what has just happened: "cut" as the rings let go, "reserve" as its pin comes out. */
    me.step = (dt) => {
      if (me.asked && !(me.auto > 0) && (me.let_.cut || !pull(RED))) { me.asked = false; goes(SILVER); } const said = [];      // auto: the line has it out before he could get there, and a reach broken off would snap his arm back
      for (const p of me.pulls) {
        p.t += dt; if (!p.done && p.t >= OUT) { p.done = true; if (p.h === RED) { me.let_.cut = true; said.push("cut"); } else { me.let_.reserve = true; said.push("reserve"); } }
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
        if (t >= REACH && t < DROPS) { const c = guy.id["hand" + sd]; p.rel ||= qmul(conj(s.Q[c]), s.Q[chest]); const Q = qmul(s.Q[c], p.rel), g = guy.grip(s, sd); p.held = { Q, X: turn(Q, h.at).map((x, i) => g[i] - x) }; p.free = null; }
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
      const l = me.let_, main = open && !l.shut, has = (h) => !me.pulls.some((p) => p.h === h && p.t >= REACH) && !(h === RED ? l.cut : l.reserve && !l.auto);
      return ["fixed", "box" + (l.reserve ? (main ? 2 : 3) : main ? 1 : 0), ...(l.cut ? ["big"] : main ? ["hung"] : ["risers", "big"]), ...(has(RED) ? ["red"] : []), ...(has(SILVER) ? ["silver"] : []), ...(l.thrown && !l.pouch ? [] : ["pouched"])];      // pouch: the main is out and its pilot chute isn't (faults.js, horseshoe)
    };
    /** The handles that are off him, in his hand or falling. */
    me.loose = () => me.pulls.filter((p) => p.held).map((p) => ({ piece: p.h.piece, ...p.held }));
    return me;
  }
  const api = { make, pair, pressed, under, into, follows, tangle, holds, wrestle, parts, trails, burns, rubbed, grows, presses, blows, leaks, gapes, fails, RAG, WHIRLS, PANEL, hole, bursts, costs, sinks, drags, bag, APART, FORE, TOUCH, MEET, TESTED, SEAM, BESIDE, SINKS, REACH, PEEL, OUT, DROPS, force: null };      // force: "tangle", "side", "bi" or "wrap" (the main catches the reserve as it leaves), every time two are out. index.html?two=tangle sets it, to look at one
  return api;
})();
if (typeof module === "object") module.exports = Cutaway;
