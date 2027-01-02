"use strict";
/* Flight forces in SI units. Ric, 2026-12-30: "i want tit all backed by real numbers and real data and how parachutes really work."
   FLIGHT.md is the evidence ledger: equations and published measurements are distinguished from geometry and handling estimates.
   A vented seven-cell BASE wing, not a high-performance sport canopy or a paraglider: deep brakes are not a timer to collapse, but both toggles right down slow it until it stalls (STALL).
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
  /** He, hanging in the harness: how far he is pitched, rolled and twisted, each with its own momentum. Not a full nine-DOF parafoil.
      lines: [pitch, roll] the taut lines lean at. force: what he weighs with the wing's pull counted, [right, ahead, up], m/s².
      Ric, 2026-12-31: "the wires will move and the person stays upright. and that isnt correct. te tension is on completely." He was a slow pendulum with nothing tying him to the lines, and leaned the wrong way as a turn began.
      The lines cannot stretch and hold him by both shoulders, so one side cannot rise without the wing tipping with it: he rolls with them, all but at once. He can still rock back and forth about the rings and be twisted under the wing,
      with less to stop him. HELD: how quickly each pulls him in line, radians a second, for a load of 1 g: pitch is his own weight half a metre under the rings, twist is two risers 0.4 m apart, the roll is judged. EASY: how soon it settles, judged. */
  const HELD = [3.3, 11, 4.5], EASY = [0.6, 0.8, 0.6];
  function payload() {
    const p = { angle:[0,0,0], omega:[0,0,0] }; let last = null, spun = null;
    p.reset = () => { p.angle.fill(0); p.omega.fill(0); last = spun = null; };
    p.step = (dt, force, yawRate=0, lines=[0,0]) => {
      const n=Math.max(1,Math.ceil(dt*240)),h=dt/n, taut=Math.sqrt(clamp(Math.hypot(...force)/G,0,2.5)), was=last||lines, goes=[(lines[0]-was[0])/dt,(lines[1]-was[1])/dt,0], turns=clamp((yawRate-(spun??yawRate))/dt,-12,12); last=[...lines]; spun=yawRate;
      for(let k=1;k<=n;k++) for(let i=0;i<3;i++) { const w=HELD[i]*taut, to=i===2?0:was[i]+(lines[i]-was[i])*k/n; p.omega[i]+=(w*w*(to-p.angle[i])-2*EASY[i]*w*(p.omega[i]-goes[i])-(i===2?turns:0))*h; p.angle[i]+=p.omega[i]*h; }
      return p;
    };return p;
  }

  const TRIM = [9.4, 4.0];                                                   // metres a second ahead and down, hands up
  const V0 = Math.hypot(...TRIM), DRAG = TRIM[1] / TRIM[0];
  // SI units. Geometry is our mesh; mass, polar and handling are estimates, NOT measured FLiK flight data. FLIGHT.md records each source and limitation.
  const CANOPY = Object.freeze({ mass: 85, area: 240 * 0.09290304, rho: 1.225, aspect: 2, efficiency: 0.65, line: 3.5, radius: 10, cells: 7, banks: 1.15, builds: 7.5, rears: 1 });      // banks: radians, one toggle all the way down (SPIRAL); rears: how well it answers a back riser (REAR). Judged
  const CL0 = 2 * CANOPY.mass * G * Math.cos(Math.atan(DRAG)) / (CANOPY.rho * CANOPY.area * V0 ** 2), INDUCED = 1 / (Math.PI * CANOPY.aspect * CANOPY.efficiency), CD0 = CL0 * DRAG - INDUCED * CL0 ** 2;
  /* The skydiving main (nine.js; Ric, 2026-12-31: "Build the nine-cell"). Its area and how wide it is for its depth are the maker's for a 190 (SKYRIG.md). Its glide, 3 to 1, is what one safety adviser gives for most canopies as they are trimmed; a shop gives 2.58 for an
     older one of the same family. NOT found: any measured speed. So its speed is worked out from its size and his weight, at the lift coefficient the BASE wing is already taken to fly at. radius: judged, so that it turns quicker than the BASE wing, as nine cells are said to.
     line: to the middle of him. sewn: where the pilot chute's line is on it (nine.js). opens: how fast the opening clip runs until the slider is down, so the opening takes about twice as long; hardest: g. Those two are judged, inside the 3 to 6 g of most openings (RIG.md) */
  const NINE = Object.freeze({ ...CANOPY, area: 190 * 0.09290304, aspect: 2.59, line: 3.9, radius: 9, cells: 9, banks: 1.36, rears: 1.22, glide: 3, sewn: [0, 0.251, 4.557], opens: 0.5, hardest: 4.5, builds: 13 });
  /** How a wing flies hands up, and what it drags, from its size, its load and its glide. */
  function polar(rig) {
    if (!rig.glide) return { trim: TRIM, cl0: CL0, induced: INDUCED, cd0: CD0 }; const g = Math.atan(1 / rig.glide), induced = 1 / (Math.PI * rig.aspect * rig.efficiency), v = Math.sqrt(2 * rig.mass * G * Math.cos(g) / (rig.rho * rig.area * CL0));
    return { trim: [v * Math.cos(g), v * Math.sin(g)], cl0: CL0, induced, cd0: CL0 / rig.glide - induced * CL0 ** 2 };
  }
  // NASA's troposphere curve fit (0–11 km), metres above sea level. This is standard atmosphere, not live weather.
  function density(height = 0) { const T = 15.04 - 0.00649 * clamp(height, 0, 11000), p = 101.29 * ((T + 273.1) / 288.08) ** 5.256; return p / (0.2869 * (T + 273.1)); }
  const LIFTS = 1.4;                                                         // both toggles right down: this much more lift than hands up. Drag is in step()
  const PULLS = 1.15, LETS = 1.5;                                            // how fast a toggle goes down and comes up: whole pulls a second. A flare takes about a second
  /* Stalling (Ric, 2026-12-31: "look into stalling and what it loks like and what happens to the canopy and the flight and add it into the game too"). Read: with both toggles right down the canopy slows until it
     lets go, and he feels himself rock over backward; held there 5 or 6 seconds it goes to a bow tie, the air leaves it and he comes down fast; let up slowly it fills and flies again, let up fast it dives on
     ahead, and unevenly it can spin him into line twists (USPA's manual, Category E). With the toggles right down the pilot chute comes round in front (the Blinc wiki). A BASE school has its jumpers stall theirs with
     the toggles from full flight, and warns that it dives to recover (Snake River BASE's drills). A paraglider held in one comes down at about 8 m/s nearly straight, rocking (Gin's Avid manual). Never by a timer:
     by how slowly it is going for its weight. NOT found for any BASE canopy: the speed, how far down the toggles are, the height lost. Those are judged here, and for Ric's brother.
     at: how far down a toggle must be; keeps: once stalled, it stays so until the toggle is above this; slow: below this share of the slowest speed at which the wing can carry him its speed is spent, and it begins to let go; builds (of each wing, CANOPY and NINE), pace: seconds for that, and how much quicker the slower he is: set so that a flare held right down
     from full flight stalls the BASE wing in about 3 s, as Squirrel have it, and the skydiving main in about 5, as USPA and Scott Miller do (RESEARCH.md 4.3). It builds while his hands stay down, and goes when they come up; comes, goes: seconds to let go once half gone, and to take hold again; empties, fills: seconds for the air to leave, and to come back: on film it is a ball some 0.6 s after it lets go; back, dive: how far behind him it drops and how far ahead it dives, radians; spin: radians a second with one half stalled */
  const SIDE = 1.6;      // how hard the air pushes on a wing going partly sideways, as a share of its area (wing(), below). Judged
  const STALL = { at: 0.9, keeps: 0.72, slow: 1.15, pace: 4, comes: 0.7, goes: 0.9, empties: 0.45, fills: 1.2, back: 0.62, dive: 0.85, spin: 2.6 };

  /* Flaring, letting up and flaring again (TODO.md 4.3) has no rule of its own. It had one, which stalled a second flare in a second, and it was wrong: RESEARCH.md 4.3 has a student filmed doing it, and Brian Germain on why. Let up, the wing
     dives because it has spent its speed; flared again before it has that back, it hardly flares; a second sharp pull stops the dive. All of that comes out of the sums below as they are. */
  /* One toggle past his chest (4.4; Ric: "a hard toggle pull dives it a bit", and all the way his body goes almost level with the ground). Held, he does one full turn and then goes faster and faster until he may be flat to the ground (Skydive Vibes, 1:24);
     swung out he weighs more, so it flies and falls faster, and it is fastest just after the toggle comes up (the British manual). One filmed from his own helmet took some 4.4 s for a turn, the wing just over the horizon. A big canopy about doubles its descent
     (USPA 5-9); over 13 m/s down can happen under a good one (Airtec). Steady, how far over he hangs and what he weighs are one thing, 1 / cos: 2 g at 60 degrees, 3 at 70. RESEARCH.md 4.4.
     from: how far down it begins, past an ordinary turn; first: how far over it goes at once, radians; winds, lets: seconds for it to wind in from there to the wing's own `banks`, and out (w.screw); tight: how much harder it banks; slips: how much of the brake's
     own lift is lost; clean: how much of the toggle's drag, wound in, or it could never get the speed for that weight; speed: how far the turn goes by his whole speed and not only the level part, or straight down it would spin like a top; side: SIDE, for a wing pressed that hard. Judged */
  const SPIRAL = { from: 0.6, first: 0.85, winds: 2.2, lets: 0.5, tight: 3, slips: 0.6, clean: 0.6, speed: 0.6, side: 8 };
  /* The back risers, for steering before the toggles are off (Ric, 2027-01-01: "a and d should do that. This is a realistic game"). RESEARCH.md, 4.1: 4 to 6 inches on one turns him, the quickest way just after opening and flatter than a toggle; 5 to 6 on both stalls it, more suddenly.
     stroke: metres, 6 inches; goes: whole pulls a second as he starts down, and heavy: the share of that gone by the bottom, for a riser is much heavier than a toggle (the British manual): 4 inches take him over half a second (Ric, 2027-01-01: "should be heavy"); ups: and let up; turn: against a whole toggle;
     flat: radians a second it is turned with no bank; brakes: how much more of that with the tail held right down, for a riser turns him more while the brakes are set (the British manual; until Ric asked, 2027-01-01, it was the other way round here); lifts: as so much toggle on both; stalls: how far down both must be; comes: seconds to let go. All but the stroke and the stall's depth are judged, turn, flat and each wing's `rears` set so that a key held on a riser turns him nine tenths as fast as the same key on a toggle (Ric, the same day: it "starts just as quick but is maybe 10% less aggressive", "than with the handles") */
  const REAR = { stroke: 0.15, goes: 1.8, heavy: 0.85, ups: 3, turn: 0.45, flat: 0.11, brakes: 3, lifts: 0.6, stalls: 0.85, comes: 1.1 };
  /* What a ripped wing loses for the share of its span that is open (4.6; Cut.costs), worked out from parafoils flown with slits cut in the top: 14% open took one from 3.2 ahead for 1 down to 2.5, 56% to 1.1 and a
     quarter off its speed (Gavrilovski 2012). lift: of that share; drag: in shares of its lift. Theirs come to 0.3, and 0.6 to 0.8; a 370 square foot jumper's canopy flown the same way, to nearer 0.5 (RESEARCH.md 4.6) */
  /* Line twists from turning hard one way and straight away hard the other (Ric, 2027-01-01: "full left and then immediately going full right you get like two twists"). USPA has jumpers practise turn reversals slowly first, because too fast and too deep loses the tension in the lines and winds them up (RESEARCH.md, 4.7).
     deep: how far down a toggle is for a hard turn; up: the other one, no lower than this; going: radians a second he must really be turning; within: seconds from the one to the other, of which the toggles take most of a second to travel. Judged */
  const REVERSES = { deep: 0.85, up: 0.3, going: 0.9, within: 1.2 };
  /** A thumb on the stick, as two toggles [left, right]. x: right, y: down, each -1 to 1. To the side is one toggle as far as a key pulls it (TURN), an ordinary turn; down is both; half way between is that side all the way, which dives, as S with A or D does.
      Until 2027-01-01 the side alone went all the way, so that every turn on a phone was a dive. */
  const TURN = 0.62;
  function stick(x, y) { const m = Math.min(1, Math.hypot(x, y)), a = Math.atan2(Math.max(0, y), Math.abs(x)) * 180 / Math.PI, near = mix(TURN, 1, ease((a - 30) / 12)) * (y < 0 ? Math.abs(x) : m), far = Math.max(0, y) * ease((a - 48) / 14); return x < 0 ? [near, far] : [far, near]; }
  const RIPPED = { lift: 0.3, drag: 0.65 };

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
    let rig = { ...CANOPY, ...options }, pendulum = Math.sqrt(G / rig.line) / (2 * Math.PI), flies = polar(rig);
    const w = { yaw: 0, pull: [0, 0], turn: spring(0.55, 0.85), roll: spring(0.45, 0.9), swing: spring(pendulum, 0.55), lag: spring(pendulum, 0.65), load: 1, rate: 0, speed: 0, t: 0, stall: 0, sep: [0, 0], limp: [0, 0], dive: 0, hung: 0, screw: 0, whirl: 0, wound: 0, hard: null, snaps: 0, held: 0, fold: [0, 0, 0], tuck: null, calm: 0, deep: false, rig, force: [0, 0, 0], wind: [0, 0, 0], riser: [0, 0], rear: [0, 0], power: 0 };      // fold: how far his left half, his right half and the front are folded
    /** Another wing over the same man: NINE, or nothing for the BASE one. Before start(). */
    w.trim = flies.trim; w.fit = (spec) => { rig = w.rig = { ...CANOPY, ...options, ...(spec || {}) }; pendulum = Math.sqrt(G / rig.line) / (2 * Math.PI); flies = polar(rig); w.trim = flies.trim; w.swing = spring(pendulum, 0.55); w.lag = spring(pendulum, 0.65); return w; };
    /** yaw: the way he was falling; from then on the wing's own. */
    w.start = (yaw, seed = 0) => { w.yaw = yaw; w.hard = null; w.snaps = 0; w.pull = [0, 0]; w.riser = [0, 0]; w.rear = [0, 0]; for (const s of [w.turn, w.roll, w.swing, w.lag]) s.set(0); w.load = 1; w.rate = w.stall = w.held = w.calm = w.dive = w.hung = w.screw = w.whirl = w.wound = 0; w.sep = [0, 0]; w.limp = [0, 0]; w.fold = [0, 0, 0]; w.tuck = null; w.deep = false; w.t = seed; return w; };
    /** v: his speed, map's way, changed here. pull: [left, right], how far each toggle is wanted, 0 to 1. open: how much of the wing has filled. air: how rough it is, 0 to 1 (`behind`). luck: a number from 0 to 1 */
    w.step = (dt, v, pull, open, air = 0, luck = Math.random, environment = {}) => {
      if (!(dt > 0)) return w;
      const wind = environment.wind || [0, 0, 0], rho = environment.rho ?? rig.rho, risers = environment.risers || [0, 0], fault = environment.steer || 0, sag = environment.sag || 0, grip = open * (1 - (environment.slips || 0)), rips = environment.rips || 0; w.wind = [...wind];
      const relative = v.map((x, i) => x - wind[i]);
      w.t += dt; const was = [...v]; for (const i of [0, 1]) w.pull[i] += clamp(pull[i] - w.pull[i], -(environment.lets || LETS) * dt, PULLS * dt);
      for (const k of [0, 1]) w.rear[k] += clamp((environment.rears?.[k] || 0) - w.rear[k], -REAR.ups * dt, REAR.goes * (1 - REAR.heavy * w.rear[k]) * dt); const back_ = Math.min(...w.rear) > REAR.stalls, down = w.pull.map((x) => back_ ? 1 : x), rears = (w.rear[0] + w.rear[1]) / 2;
      w.folds(dt, open, air, luck); const F = w.fold, L = Math.max(F[0], F[2]), R = Math.max(F[1], F[2]), f = Math.min(1, (L + R) / 2 + sag);
      const bite = (k) => clamp((k - 0.08) / 0.92, 0, 1), l = bite(w.pull[0]), r = bite(w.pull[1]), one = r * (1 - R) - l * (1 - L) + (R - L) * FOLDS.turns, b = Math.min(1.1, (l * (1 - L) + r * (1 - R)) / 2 + REAR.lifts * rears);      // the first few centimetres only take up the slack
      // Each half lets go by itself: too slow for its share of him, with its toggle right down. Turning, the inside half goes slower than the outside one, so that is the one that goes. Only with both toggles right down. It began with the other 0.35 down until 2027-01-01, when Ric found a turn on a phone "collapse and spin": a thumb pushed left and a little down did it
      const critical = Math.sqrt(2 * rig.mass * G / (rho * rig.area * CL0 * (1 + LIFTS))) * STALL.slow, air_ = Math.hypot(...relative), was_ = Math.max(...w.sep);
      for (const k of [0, 1]) {
        const lacks = 1 - (air_ - (k ? 1 : -1) * w.rate * 0.6) / critical, gone = w.sep[k] > 0.5, hands = down[k] > (gone ? STALL.keeps : STALL.at) && (gone || down[1 - k] > STALL.at && open > 0.95), held = hands && (gone || lacks > 0);      // sinking he gains a little speed back: that only stops it building, for his hands are still down
        w.sep[k] = clamp(w.sep[k] + (held ? dt / (back_ ? REAR.comes : gone ? STALL.comes : rig.builds / (1 + STALL.pace * lacks)) : hands ? 0 : -dt / STALL.goes), 0, 1); w.limp[k] = clamp(w.limp[k] + (held && w.sep[k] > 0.9 ? dt / STALL.empties : held ? 0 : -dt / STALL.fills), 0, 1);
      }
      w.stall = (w.sep[0] + w.sep[1]) / 2; const st = ease(w.stall), limp = ease((w.limp[0] + w.limp[1]) / 2); w.hung = mix(w.hung, limp, 1 - Math.exp(-dt / 0.9));
      // Taking hold again it runs on ahead of him, the more the emptier it was and the quicker he let up
      if (was_ > 0.5 && Math.max(...w.sep) <= 0.5) w.dive = STALL.dive * clamp(0.35 + limp, 0, 1) * (0.3 + 0.7 * clamp(1 - Math.max(...w.pull) / STALL.keeps, 0, 1));
      w.dive *= Math.exp(-dt / 0.7);
      // One half flying and the other not: it spins toward the one that isn't. wound: how far it has gone round so, for body.js to wind his lines up
      const apart = ease(w.sep[1]) - ease(w.sep[0]); w.whirl += (apart * STALL.spin - w.whirl) * (1 - Math.exp(-dt / 0.45)); w.wound = Math.abs(apart) > 0.3 ? w.wound + w.whirl * dt : w.wound * Math.exp(-dt / 0.6);
      // Hard one way and then at once the other. snaps: 1 if he has just been thrown over to the right, -1 to the left, for body.js to wind his lines up
      w.snaps = 0; const hard_ = [0, 1].findIndex((k) => w.pull[k] > REVERSES.deep && w.pull[1 - k] < REVERSES.up); if (hard_ >= 0 && open > 0.95) { const to = hard_ ? 1 : -1; if (w.hard && w.hard.to !== to && w.t - w.hard.t < REVERSES.within) { w.snaps = to; w.hard = null; } else if (w.rate * to > REVERSES.going) w.hard = { to, t: w.t }; }
      const n = Math.max(1, Math.ceil(dt / 0.01)), h = dt / n; for (let i = 0; i < n; i++) {
        // the pulled side drags and the wing turns first; then he is swung out by the turn, and that is the lean
        const rel = v.map((x, k) => x - wind[k]), s = Math.max(0.1, Math.hypot(...rel)), far = Math.hypot(rel[0], rel[2]);
        for (const k of [0, 1]) w.riser[k] += clamp(risers[k] - w.riser[k], -1.5*h, 1.15*h);
        const hard = ease((Math.abs(one) - SPIRAL.from) / (1 - SPIRAL.from)), deep = w.screw += (hard - w.screw) * (1 - Math.exp(-h / (hard > w.screw ? SPIRAL.winds : SPIRAL.lets))), most = mix(rig.banks, mix(SPIRAL.first, rig.banks, deep), hard), front = (w.riser[0]+w.riser[1])/2, steer = one + (w.riser[1]-w.riser[0])*0.65 + (w.rear[1]-w.rear[0])*REAR.turn*rig.rears + fault;
        // Bank first, then turn. Coordinated-turn relation r=g*tan(bank)/horizontal airspeed; radius is a disclosed handling estimate.
        const lean = w.roll.to((clamp(Math.atan(steer * (1 + SPIRAL.tight * hard) * mix(far * far, s * s, hard) / (G * rig.radius)), -most, most) + rough(w.t * 2.3, 54) * 0.10 * air) * open * (1-st), h);
        w.rate = G * Math.tan(lean) / Math.max(2, mix(far, s, hard * SPIRAL.speed)); w.rate += w.whirl + (w.rear[1]-w.rear[0])*REAR.flat*rig.rears*(1+REAR.brakes*(l+r)/2)*open*(1-st); w.yaw += w.rate * h;
        // lift is square to the way it goes and leans with the wing; drag is straight back
        const q = 0.5 * rho * s * s * rig.area / rig.mass * grip, slow = clamp((s - 2.5) / 2.5, 0, 1), cl = CL0 * (1 + LIFTS * b * (1 - SPIRAL.slips * hard)) * (1-0.32*front) * slow * (1 - 0.85 * st) * (1 - FOLDS.lift * f), cd = flies.cd0 + flies.induced * cl * cl + CL0 * ((0.10*b + 0.13*b*b + Math.abs(one)*0.10) * (1 - SPIRAL.clean * deep) + RIPPED.drag * rips), up = q*cl, back = q*mix(mix(mix(cd, 1.0, st), 0.62, limp), FOLDS.drag, f), d = rel.map((a) => a / s);
        const fx = Math.sin(w.yaw), fz = -Math.cos(w.yaw), rx = Math.cos(w.yaw), rz = Math.sin(w.yaw);
        let u = [-d[1] * d[0], 1 - d[1] * d[1], -d[1] * d[2]]; let ul = Math.hypot(...u); if (ul < 0.25) { const on = fx*d[0]+fz*d[2]; u = [fx-on*d[0], -on*d[1], fz-on*d[2]]; ul = Math.hypot(...u); } u = u.map((a) => a / (ul || 1));      // coming straight down, it starts forward the way it faces
        // Orthonormal lift basis: lift must do NO work on airspeed, including in a bank. The old heading-right vector was not perpendicular to velocity.
        const side0 = [u[1]*d[2]-u[2]*d[1], u[2]*d[0]-u[0]*d[2], u[0]*d[1]-u[1]*d[0]], sideLen = Math.hypot(...side0) || 1, right = side0.map(x=>-x/sideLen), c = Math.cos(lean), e = Math.sin(lean);
        const on_ = fx*d[0]+fz*d[2], away = q*0.13*limp; const force = d.map((x,k)=>up*(u[k]*c+right[k]*e)-back*x-away*((k===0?fx:k===2?fz:0)-on_*d[k]));      // with its tail pulled under its nose it slides a little backward
        w.force = force.map(x=>x*rig.mass); w.power = force.reduce((a,x,k)=>a+x*rel[k]*rig.mass,0);
        // Slipping, its sides and its ribs take the air and push him round to where it points (TODO.md 1.1; Ric, 2027-01-01: "you should always go where its pointed"). Until then nothing did, and after a hard turn he slid 29 degrees off for good. Square to the way he goes, so it takes no speed. Not while twists spin him (slips): there the lines turn the wing, not the air. SIDE is judged
        const slip = d[0]*rx + d[2]*rz, turns_ = mix(SIDE, SPIRAL.side, hard) * q * slip * (1 - st) * Math.max(0, 1 - (environment.slips || 0) * 10); for (let k=0;k<3;k++) force[k] -= turns_ * ((k===0?rx:k===2?rz:0) - slip*d[k]);
        for (let k=0;k<3;k++) v[k] += (force[k]-(k===1?G:0))*h;
      }
      if (air > 0) for (const i of [0, 1, 2]) v[i] += rough(w.t * [1.7, 2.1, 1.5][i], 51 + i) * GUST * air * open * dt;
      if (dt > 0) {                                                          // he hangs below: slowed, the wing is left behind him; speeding up, it runs on ahead
        const a = v.map((x, i) => (x - was[i]) / dt), on = a[0] * Math.sin(w.yaw) - a[2] * Math.cos(w.yaw); w.load = mix(w.load, Math.hypot(a[0], a[1] + G, a[2]) / G, 1 - Math.exp(-dt * 10));
        w.swing.to((clamp(-on / G, -0.3, 0.3) + st * (STALL.back * (1 - w.hung) + 0.12 * w.hung) - w.dive + rough(w.t, 2) * (0.018 + 0.10 * st) + Math.sin(w.t * 2.4) * 0.13 * limp + rough(w.t * 1.9, 55) * 0.07 * air - F[2] * 0.22) * open, dt); w.lag.to(clamp(-w.rate * 0.16, -0.2, 0.2), dt);      // stalled, the wing lies back behind him and rocks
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

  return { NINE, polar, behind, FOLDS, STALL, SPIRAL, REAR, REVERSES, TURN, stick, RIPPED, falls, bites, HOLDS, flips, wing, pilot, TOW, spring, rough, caught, clamp, mix, ease, wrap, TRIM, HARDEST, G, CANOPY, CL0, CD0, density, payload };
})();
if (typeof module === "object") module.exports = Air;
