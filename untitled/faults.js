"use strict";
/* What can go wrong with his parachute. No page and no graphics in here: body.js asks once a frame, and land.js draws what it says.

   Ric, 2026-12-30: "The caught on the foot one needs to be from the pilot chute. So the parachute doesn't open. And needs to have a 1-5 chance to happen the one where it twists needs to be an actual
   error for real parachutes had how they were packed. Also look at other errors that can happen to."

   The list is a BASE instructor's own (Douggs MacDougall, "BASE Malfunctions", skydivemag.com, 2018): off heading, brake off, line twists, line over, tension knots, pilot chute in tow, bridle wrap. What brings each on, what
   it does and what a jumper does about it are from there. Of 45 deaths put down to gear between 2007 and 2017, 11 were a tangled bridle and 6 a pilot chute in tow (Bouchat and Brymer, 2019). HOW OFTEN is not in
   any of it: Ric set the foot's 1 in 5, and the rest are judged, and far more often than real, so that they are met. Ric's to change, with his brother (RIG.md).

   foot    thrown from his back, the bridle goes round his ankle. The pilot chute pulls on his foot and never on the pin, so the pack stays shut. Nothing saves him
   tow     the bridle was routed wrong when it was packed (under his leg strap, where it comes out of; on the skydiving rig the pilot chute was not cocked instead, and hangs there limp): the pilot chute drags behind him and can't pull the pin. Throw again and he reaches back and pulls the bridle himself, which may free it
   twists  packed lopsided, thrown while he was turning (WHIRL), or spun up by letting out of a stall unevenly or by turning hard one way and at once the other (air.js, STALL and REVERSES): the canopy opens and turns, and winds the lines up under it. He can't steer until they are unwound. Kicking the right way does it faster
   spinning  twists too, on the skydiving rig only: wound up unevenly, one side of the wing is held down and it dives round in a spiral, faster than he can unwind. Kicking does nothing. USPA calls these almost never recoverable, so here they never are: he cuts it away. Once started it is `twists` with `spins` set. Ric, 2026-12-31, asked for it
   turned  an off-heading opening (Ric's name for it). Packed lopsided too: it opens facing another way, as much as straight back at the cliff. 1 in 100 until he can pack it badly himself
   brake   one brake was set badly and lets go as it opens: the wing turns toward the side still held, until he takes his toggles
   over    packed without care: a brake line comes over the front and ties the wing in two, a bow tie, and it spins. Throw again and he cuts the line with his hook knife; that toggle is dead from then on
   knot    worn or untidy lines catch in a knot: one side is held down and it keeps turning. Pull both toggles right down and let up hard, and it may shake out
   baglock on the skydiving rig, which is the one with a bag: the lines are jammed in their bands, so the main's bag comes out to the end of them and stays shut over his head. It never clears by itself (USPA): he cuts it away
   horseshoe  the skydiving rig too: the pin was knocked out, rubbing on the plane's door, and the main came out by itself with its pilot chute still in the pouch. So it is held at both ends, his shoulders and his back, and can't open. He has two tries at throwing the pilot chute, which is as many as USPA gives him,
           and then cuts it away; and may still have it on him by the pilot chute's line. Ric, 2026-12-31, asked for both, a "proper bag lock (it currently looks like a pilot chute in tow)"
   weak    not a fault: thrown with too little air going past, the pilot chute is out and can't pull the pin yet (body.js, PIN_HOLDS). Drawn like `tow`. `then` is what else is wrong with it, once it opens */
const Faults = (() => {
  const TAU = 2 * Math.PI, clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
  /* Turning round as he throws, he goes on round under the canopy as it opens and winds the lines up (Ric, 2027-01-01: "Twists mainly happen on deployment if your rotating"). from, all: radians a second he is going round where that begins, and where it is as likely as it gets; most: how likely that is. Judged: A or D held is about 1.8 */
  const WHIRL = { from: 0.8, all: 2.4, most: 0.75 }, whirled = (rate) => WHIRL.most * clamp((Math.abs(rate) - WHIRL.from) / (WHIRL.all - WHIRL.from), 0, 1);
  const FOOT = 0.2;                                                          // Ric: "1-5 chance". Only from his back: that is where his feet are above the pack
  const PACKED = { twists: 0.05, turned: 0.01, brake: 0.02, over: 0.015, tow: 0.015, knot: 0.01 };      // however he falls: these were made when it was packed. About 1 throw in 8 in all. turned: Ric, 2026-12-31, "keep it at 1-100 rn. Because I think ima add actually packing the chute to the game and if you mess it up that happens"
  const LOOSE = 0.10;                                                        // twists come more often if he throws while leaning, diving or just rolled over: this much more at the worst
  const SPIN = { steer: 3, sag: 0.05, slips: 0.65 };                         // how hard a spinning one turns, how much of its lift is gone, and how much less it holds him up, on its side and pointing down. Judged, to come to USPA's "up to 300 feet" a turn at the worst: about 150 feet
  const SPINS = 1 / 3;                                                       // of the twists on the skydiving rig, how many spin. Judged: USPA's 2022 report has over half of those that were cut away spinning, but nobody counts the ones that were kicked out
  const LOCKS = 0.01, BUMP = 0.015;                                          // bag locks, as often as a knot; and how often leaving the plane knocks the pin out. Judged, and far more often than real, like the rest
  const HELD = { baglock: 43, horseshoe: 38 };                               // how fast he falls with it over him, metres a second. A bag and a full pilot chute add about .28 m2 of drag to the .45 that has him at 55: that comes to 43. The rag of a horseshoe has more: judged
  const CLEARS = 0.5, TRIES = 2;                                             // how often a throw clears a horseshoe, judged; and how many he gets, USPA's
  const FREES = 0.45, SHAKES = 0.35, CUTS = 2.2, TUGS = 1.1;                 // how often a pull on the bridle frees it, and a hard pump shakes a knot out; seconds to cut a line, and to reach back
  const CODE = { foot: 1, tow: 2, weak: 2, twists: 3, spinning: 3, over: 4, knot: 5, turned: 6, brake: 7, baglock: 8, horseshoe: 9 }, KINDS = Object.keys(CODE).filter((k) => k !== "weak");

  /** Whether this throw goes wrong, and how: its name, or null. loose: 0 steady, 1 as bad as it gets. sky: the skydiving rig, whose twists can spin. */
  function draw(luck, onback, loose = 0, sky = false) {
    if (api.force) return api.force === "horseshoe" || api.force === "baglock" && !sky ? null : api.force === "spinning" && !sky ? "twists" : api.force; if (onback && luck() < FOOT) return "foot";
    let r = luck(); for (const k in PACKED) { r -= PACKED[k] + (k === "twists" ? LOOSE * loose : 0); if (r < 0) return k === "twists" && sky && luck() < SPINS ? "spinning" : k; } return sky && r < LOCKS ? "baglock" : null;
  }
  /** side: 1 his left, -1 his right. turn: how far he has been wound round under the wing, radians, to the right. much: how much of it there is, 0 to 1. shut: the pack never opened. */
  function start(kind, luck) {
    const spins = kind === "spinning"; if (spins) kind = "twists"; const f = { kind, spins, dives: 0, code: CODE[kind], side: luck() < 0.5 ? 1 : -1, shut: kind === "foot" || kind === "tow" || kind === "weak", turn: 0, spin: 0, much: 0, steer: 0, sag: 0, yaw: 0, set: [0, 0], hold: 0, pull: [0, 0], ask: false, cut: 0, tug: 0, clear: 0, free: false, over: false, armed: false, wound: false, beat: 0, kick: 0, tip: [0, 0], from: 0, clock: 0, tries: 0 };
    if (kind === "weak" || kind === "tow") f.side = 0; f.goal = kind === "twists" ? -f.side * (1.5 + luck()) * TAU : kind === "turned" ? -f.side * (0.5 + 0.5 * luck()) * Math.PI : 0; return f;
  }
  /** One frame under the canopy. q: seconds since the lines came tight; pull: his two toggles; has: how far the toggles are in his hands, 0 to 1. */
  function step(f, dt, q, pull, has, luck) {
    const open = ease((q - 0.5) / 0.8), was = f.yaw; f.pull = [...pull]; f.steer = f.sag = f.hold = 0; f.set = [0, 0]; f.yawed = 0;
    if (f.over) { if (f.kind === "over") f.pull[f.side > 0 ? 0 : 1] = 0; f.much = 0; f.tip = [0, 0]; f.ask = false; return f; }
    if (f.spins) {
      // Wound up as below, but the wing never settles: it takes hold of one side and goes round, and he comes round after it, always behind, so the lines stay wound and take up a little more. dives: how far into it, 0 to 1
      if (q > 0.3) { const goal = f.goal * (0.85 + 0.35 * f.dives); f.spin += (5.8 * (goal - f.turn) - 2.6 * f.spin) * dt; f.turn += f.spin * dt; }
      f.beat += dt; f.kick = pull[1] - pull[0]; f.dives = ease((q - 1.2) / 3.2); f.much = clamp(Math.abs(f.turn) / 2, 0, 1); f.hold = ease((q - 0.5) / 0.6) * f.much; f.steer = f.side * SPIN.steer * f.dives; f.sag = 0.14 * f.much + SPIN.sag * f.dives; f.set[f.side > 0 ? 1 : 0] = 0.6 * f.dives;
      f.tip = [0.05 * Math.sin(f.beat * 3.1) * f.dives, 0.06 * Math.sin(f.beat * 2.3 + 1) * f.dives]; if (f.much > 0.45) f.pull = [0, 0]; f.ask = false; return f;
    }
    if (f.kind === "twists") {
      // Thrown round by the opening, he winds up fast, runs past where the lines will let him and is pulled back; then it comes out in jerks, each time a crossing slips, and at the end he swings past straight and back
      // (Ric, 2026-12-31: "whats up with the psin tangle animation? that doesnt seem realistic at all"). Kicks come one after another, not as a steady push
      if (q < 0.3) f.spin = 0;
      else if (!f.wound) { f.spin += (5.8 * (0.85 * f.goal - f.turn) - 2.2 * f.spin) * dt; f.turn += f.spin * dt; if (f.spin * f.goal < 0) f.wound = true; }
      else { const far = Math.abs(f.turn), near = clamp(1 - far / 3, 0, 1), kick = pull[1] - pull[0]; f.beat += dt; f.spin += (-0.10 * f.turn * (1 + 0.85 * Math.sin(far * 3.3) * (1 - near)) - 3 * near * f.turn + 2.2 * kick * (1 + 0.9 * Math.sin(f.beat * 6.5)) * (1 - near) - (0.45 + 1.3 * near) * f.spin) * dt; f.turn += f.spin * dt; f.kick = kick; if (far < 0.12 && Math.abs(f.spin) < 0.3) { f.over = true; f.turn = 0; } }
      f.much = clamp(Math.abs(f.turn) / 2, 0, 1); f.hold = ease((q - 0.5) / 0.6) * clamp((Math.abs(f.turn) - 0.4) / 0.8, 0, 1); f.steer = f.much * (0.30 * Math.sin(f.turn * 0.9) - 0.18 * f.side); f.sag = 0.14 * f.much; f.tip = [-Math.min(0.42, 0.075 * Math.abs(f.spin)) + 0.10 * f.much * Math.sin(f.turn * 1.7), 0.12 * f.much * Math.cos(f.turn * 1.3)]; if (Math.abs(f.turn) > 0.9) f.pull = [0, 0];
    } else if (f.kind === "turned") { f.yaw = f.goal * ease((q - 0.3) / 0.9); f.yawed = f.yaw - was; f.much = ease(q / 0.25) * (1 - ease((q - 0.7) / 1.1)); f.tip = [-0.10 * f.much, 0.30 * f.side * f.much]; if (q > 1.8) f.over = true; }      // much: how far one side is behind the other in filling (land.js). It turns away from the side that took his weight first, and he is swung out by it
    else if (f.kind === "brake") {
      if (has > 0.3 && Math.max(...pull) > 0.2) f.clear += dt / 0.4; f.much = open * (1 - ease(f.clear)); f.steer = -0.5 * f.side * f.much; f.set[f.side > 0 ? 0 : 1] = 0.75 * f.much; if (f.clear >= 1) f.over = true;
    } else {
      if (f.kind === "over") { if (f.ask && q > 1.5 && !f.cut) f.cut = 1e-3; if (f.cut) { f.cut += dt; f.hold = ease(f.cut / 0.5) * (1 - ease((f.cut - CUTS - 0.2) / 0.5)); if (f.cut > CUTS) f.clear += dt / 0.7; } f.pull[f.side > 0 ? 0 : 1] = 0; }
      else { const low = Math.min(...pull); if (low > 0.85) f.armed = true; else if (f.armed && low < 0.3) { f.armed = false; if (luck() < SHAKES) f.clear = 1e-3; } if (f.clear) f.clear += dt / 0.5; }
      f.much = open * (1 - ease(f.clear)); f.steer = -f.side * (f.kind === "over" ? 2.2 : 0.42) * f.much; f.sag = (f.kind === "over" ? 0.35 : 0.12) * f.much; if (f.clear >= 1) f.over = true;
    }
    f.ask = false; return f;
  }
  /** One frame with the pack shut and the pilot chute out, or of a horseshoe. True once he has freed it. */
  function drag(f, dt, luck) {
    if (f.kind === "horseshoe") { if (f.ask && !f.tug && f.tries < TRIES) f.tug = 1e-3; if (f.tug) { const was = f.tug; f.tug += dt; if (was < 0.75 && f.tug >= 0.75) { f.tries++; if (luck() < CLEARS) f.free = true; } if (f.tug > TUGS) f.tug = 0; } f.ask = false; return f.free; }
    if (f.kind === "tow") { if (f.ask && !f.tug) f.tug = 1e-3; if (f.slow) { f.slow -= dt; if (f.slow <= 0) f.free = true; } if (f.tug) { const was = f.tug; f.tug += dt; if (was < 0.75 && f.tug >= 0.75 && luck() < FREES) f.free = true; if (f.tug > TUGS) f.tug = 0; } } f.ask = false; return f.free;
  }
  /** What he packed himself, packwork.js (Ric, 2026-12-31): one of packgame.js's own words, as a fault. baglock: the lines won't come out of their bands, so it never opens, a fault of its own (above).
      hesitation: the pilot chute wasn't cocked. Ric's brother, the same day: "It can do both it just depends on how loose your pull chord is [...] it will be a tow but then eventually pull it out". So it is a tow, and the limp pilot chute works the pin out in the end: at once if the pin sits loose, long after if it is tight, and sooner the further it was cocked (`cocked`, 0 to 1). How loose is luck, each time. The seconds are judged. `then` is whatever else is wrong */
  const LOOSE_PIN = 2, TIGHT_PIN = 14;
  function packed(kind, luck, then = null, side = 0, cocked = 0) { const f = start(kind === "hesitation" ? "tow" : kind, luck); f.made = kind; f.then = then; if (side) f.side = side; if (kind === "hesitation") f.slow = (LOOSE_PIN + (TIGHT_PIN - LOOSE_PIN) * luck() ** 1.5) * (1 - 0.6 * clamp(cocked, 0, 1)); return f; }
  /** What to tell him, for somebody who has never seen one. second: he has a reserve; line: and the main is hooked up to it (cutaway.js, rsl). A pack that never opened pulls nothing. */
  const tells = (f, touch, second = false, line = false) => second ? { twists: "Line twists, and it's spinning. You can't kick out of this one.", foot: "The pilot chute has caught his foot. It can't open the pack.", tow: "The pilot chute is out but the main hasn't opened.", over: "A line is over the canopy, and it's spinning.", knot: "The lines are caught in a knot, and it keeps turning.", baglock: "Bag lock: the main is out on its lines, but it's stuck in its bag. It won't clear.", horseshoe: "The horseshoe won't clear." }[f.kind] + (line && !f.shut ? (touch ? " Cut away: the main pulls the reserve as it goes." : " Press C to cut it away: it pulls the reserve as it goes.") : touch ? " Tap Cut away, then Reserve." : " Press C to cut it away, then Space for the reserve.") : ({
    foot: "The pilot chute has caught his foot. It can't open the pack.",
    tow: "The pilot chute is out but the pack won't open. " + (touch ? "Tap Pull" : "Press Space") + " to reach back and pull the line, and keep trying.",
    horseshoe: "Horseshoe: the main came out by itself, and its pilot chute is still in the pouch. " + (touch ? "Tap Throw" : "Press Space") + " to throw it. You get two tries.",
    weak: "Your pilot chute is out, but there wasn't enough air to pull the parachute open. Fall fast enough and it will. " + (touch ? "Tap Pilot" : "Press E") + " on the ground to pick it up.",
    twists: "Line twists: you can't steer. " + (touch ? "Push the stick " + (f.turn > 0 || f.goal > 0 ? "left" : "right") : "Hold " + (f.goal > 0 ? "A" : "D")) + " to kick out of them.",
    turned: "Off-heading opening: it opened facing another way. Turn away from the rock.",
    brake: "One brake came loose, and it's turning. Take the toggles.",
    over: "A line is over the canopy, and it's spinning. " + (touch ? "Tap Cut line" : "Press Space") + " to cut the line.",
    knot: "The lines are knotted on one side. Pull both toggles right down and let up hard to shake it out.",
  })[f.kind];
  const api = { draw, whirled, WHIRL, start, packed, step, drag, tells, KINDS, CODE, FOOT, PACKED, LOOSE, CUTS, SPIN, SPINS, LOCKS, BUMP, HELD, CLEARS, TRIES, force: null };      // force: every throw goes wrong this way. index.html?fault=twists sets it, to look at one
  return api;
})();
if (typeof module === "object") module.exports = Faults;
