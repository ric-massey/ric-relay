# Rules for AI assistants: the coffee eggs (assets/coffee.js, coffee2.js, coffee3.js)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

- **`coffee` fills the screen with coffee** (Ric, 2026-11-26). `assets/coffee.js` is
  fetched the first time it is typed rather than living in `effects.js`, because it is a
  one-off on the page it was typed on, not a mode that follows you between rooms, and
  nobody else should download the liquid. Embedded, the terminal posts `{ term: "coffee" }`
  and the front door pours it. It drains five seconds after it is full (Ric, same day: "make
  it drain after 5 sec"), and **the fill time is never set by hand**: it is the volume over
  what the stream carries, width × speed (Ric: "it has to seem like it would fill it in the
  right amount of time do real math"). Make the stream thicker and it fills faster. The plan,
  including the Mochi version still to build, is `docs/coffee-egg-plan.md`;
  `.github/test/coffee.mjs` holds the level, the volume, the fill time and the drain.
  **It is one liquid simulation** (Ric, same day: "the waves don't work like liquid because
  there is no splashes … it doesn't move when I shake it"): FLIP (Zhu & Bridson 2005), the
  standard method for splashing liquids — about 13,000 to 25,000 particles carrying velocity and
  creamer share, a staggered grid of about 8,000 cells (none under 1.5 mm — Ric: "can't we do
  more pixels"; 1.3 mm cost a phone 40% more), pressure solved to
  convergence by MIC(0)-preconditioned conjugate gradients with the ghost-fluid condition at the
  surface. The pour's splash, droplets, waves, slosh, the creamer's plunge and settling, the
  drain and running out over the top edge are all that one thing. It replaced a wave model plus
  a separate creamer solver, which could not splash and could not feel a shake: **don't split
  it into parts again.** Things that look optional and are not:
  - **Friction goes on before gravity** (`eddies` before `forces`). After it, gravity's push was
    shaved unevenly, the pressure could not hold it up, and the cup circulated at 4 cm/s for ever.
  - **The spreading step (`relax`) moves positions, never velocities.** FLIP's particles pack
    together under gravity; this undoes it from a second Poisson solve. Done with velocities, it
    exploded.
  - **An empty cell with liquid above and around it is liquid** (`fillHoles`), not air at zero
    pressure, or the liquid collapses into the gaps.
  - **A stream in the air is drawn, not simulated**: its fall is exact, and it joins the liquid
    where it lands with its own speed and width. A 5 mm stream is thinner than the grid and broke
    into blobs. It is drawn as **one smooth body, nested opaque ribbons from top to bottom**,
    never as short pieces with their own gradients (Ric, 2026-11-27: "pause the pour and you'll
    see what I mean"): overlapped translucent pieces banded it at every seam, and it stopped on a
    rounded tip above the liquid. It now runs just under the *drawn* surface (the lowest point
    across its width, so a crater it digs does not leave it short) with a small fillet where it
    goes in; any deeper and it ghosts through the coffee.
  - **A pour drips, swells, thins and drips** (Ric, 2026-11-27: "start by dripping. Slowly
    going to full fill. Then slowly stopping with some drips too"). The coffee's flow is a
    schedule (`plan` / `flowOf` / `sentBy`): two seconds of drops, a thin stream swelling over a
    second, full flow for exactly as long as the cup needs, 1.2 s thinning, then drips. The fill
    is still volume over flow — don't set a time by hand; change the schedule. The first drops are
    counted into `emitted` only when they land, so the books close for `coffee2` too. The stream
    is as wide at each height as the flow was when that water left the spout.
  - **It drops in; it is not shoved in** (Ric, 2026-11-27: "is it really a plunging jet? Normally
    it's dropping in", then "there should be a crater. Just not a massive one"). The sheet pours
    about six times a real 5 mm stream's volume per millimetre of cup depth (that is what fills it
    in time), so at full speed it dug a hole half the cup deep, and at the real stream's push
    (π/4 × 5/25 = 0.16) it made no dent. The coffee and its drips land at `IMPACT` = 0.6 of their
    speed, chosen by eye for a dimple a few stream-widths across, with all their volume. The creamer keeps its full push: it is meant to plunge and curl. A few fine bubbles (`stepPlunge`, drawn only) rise
    straight back where it lands; a deep pale plume, tried first, made it look shoved.
  - **The spout is at the screen's top edge and the coffee leaves it at 0.27 m/s** (a Keurig's:
    237 ml in 45 s through 5 mm), then speeds up and narrows as it falls (Ric: "the liquid at the
    top shouldn't be really moving and it should be accelerating"). It is drawn as a round jet —
    the nozzle's width, going as 1/√speed — not as the sheet the physics pours. The sheet's volume
    (`Q`) is kept from the old 1.24 m/s spout (`vWas`) so the fill time did not change.
  - **Everything on the stream falls with the water** (same day: "the stream itself is
    stagnant"): ripples, wobble, streaks and glints are functions of when that water left the
    spout, never of `t` and `y` separately — the old ripples crawled at 6 cm/s on water falling at
    1.5 m/s. Keep features long enough that a frame moves them a quarter of their length or less,
    or they flicker in place like a wagon wheel instead of falling.
  - **No surface drawn behind the front one** (Ric, 2026-11-27). Two tries at showing the coffee's
    top across the cup's depth came out the same day — a strip seen from above (always showing),
    then a far surface made from the near one, shown only where it stood above it. Made from the
    near surface rather than simulated, it came apart from the front on a tipped phone and drew a
    striped slab across the screen ("the back part doesn't stick to the front right … maybe take
    it out"). Don't add one back unless the physics has a third dimension to draw it from.
  - **A finger stirs it on a phone** (`s.stir`, same day: "so it will mix the creamer"): the pad
    sets the speed of what it passes through — 15% past the finger's own, up to 1.5 m/s (Ric:
    "make it so the finger moves the liquid 15% more") — and nothing else, so the books close; the
    touches are passive listeners and must stay so, or the page under stops scrolling.
    `RELAY_COFFEE.sim()` returns the running simulation for tests and the console.
  - **Turbulence the grid cannot hold is modelled from measured constants**: Smagorinsky's eddy
    viscosity (Cs = 0.17) brakes a plunging jet within centimetres; swirls lose energy at
    Taylor's rate, 0.5·|ω|/2 (a flat flow keeps big swirls for ever where a cup's die). Waves are
    irrotational and keep going: the slosh period matches ω² = g·k·tanh(k·h) within 2% (the
    test holds 8%). Creamer mixes at the eddy diffusivity, ν_t/0.7.

  **On a phone it moves with the phone and stays forty minutes** (Ric: "make it rotate based on
  angle of the phone … leaves after 40 min"). What the liquid feels is `devicemotion`'s
  `accelerationIncludingGravity` turned to screen axes (`deviceorientation` is the fallback): a
  tilt tips it and **a shake throws it about** — the test flicks it at 2.5 g and checks that the
  liquid and the settled creamer move. **iPhones read that sensor the other way round** from the
  standard and Android: read the standard way, gravity pointed up the screen and the coffee
  flew out of the top (Ric: "I have to hold my phone upside down"). So the sign is checked
  against `deviceorientation`, which every platform reports alike, and an iPhone is assumed
  inverted until it has been; don't drop either half. The reading is smoothed over 60 ms
  (taps and jolts are faster than coffee can answer). Gravity stays real (Ric asked for "a bit
  more gravity so it doesn't fling" — the fling was the flipped sign; raise g only if he asks
  again after this). An iPhone reports neither until
  `DeviceMotionEvent.requestPermission()` and `DeviceOrientationEvent.requestPermission()` are
  called from a keypress or tap, so `brewCoffee()` in the terminal and the front door's submit
  handler ask inside the gesture — don't move those calls into `coffee.js`, which loads too
  late. The liquid sleeps once its average speed is under 1.5 mm/s for two seconds, and the page
  stops drawing (steam aside) until a tilt, a shake or the drain; forty minutes of a redrawn
  canvas is a battery.
  **Tipped so the coffee reaches the top edge, it runs out there** (Ric: "if the top left or
  right it drains from there as if someone is drinking it"; "it needs to be smooth … use actual
  math"): the top edge is open and particles that cross it are gone — a trickle past a corner,
  a pour on its side, a dump upside down, all the same physics. **No gulps, no caps, no rule
  that finishes a cup.**
  **Gravity is real** (Ric: "do it real gravity. Otherwise it looks funny. Use the real wave
  formula"): 9.81 m/s² at the screen's real size (a CSS pixel is 0.2646 mm; a phone's is
  estimated from a 68 mm short side). A laptop fills in about 11 s. A phone, a far smaller cup,
  filled in 1.5 from the same 5 mm Keurig stream until Ric said "it pours too fast on mobile"
  (2026-11-27): the stream now scales with the cup's width (5 mm at 340 mm and wider, about
  1 mm on a phone, the creamer's jug likewise), and a phone fills in about 6 s. Don't slow
  gravity to change a fill time, and don't set one by hand — change the stream. A thin stream
  is coloured as if at least 3.5 mm thick, or against the dark page it reads as milk. The drain is a hole in the floor: half the
  cup goes in about a second and the rest as Torricelli's slowing trickle, a film under 4 mm
  removed at the end.
  **It has to look like coffee, not soda** (Ric's girlfriend, 2026-11-26: "it looks more like
  soda"), and realistic, not fake (Ric): seen from the side the light crosses the cup's whole
  depth, so the body is all but black — a deep red-brown that darkens over a few centimetres
  of depth — and only thin things (a sheet, a drop, the lip of a splash) show amber, by
  Beer–Lambert over their thickness. **No glowing amber rim along every edge**: that was the
  2D distance standing in for the cup's depth, and it looked fake. Air the liquid swallows
  (under the stream, under a splash) is **froth** — pale, bubbly coffee with a soft edge, found
  by flooding the open air from the top and sides — never a hole through to the page. Plus a
  glossy edge where the surface faces up, a few clear bubbles, no fizz in the stream, and steam
  while it is hot (Newton's cooling, about fifteen minutes). The
  liquid is drawn from a field the particles are splatted into and smoothed (two box blurs, close
  to a Gaussian), but **its edge is an outline, not the field's pixels** (Ric: "it's not high
  quality tho. See how it's like pixelated"): marching squares traces where the density crosses
  one half, and the browser fills that path at the screen's own resolution, anti-aliased; the
  smooth low-resolution colour is clipped to it. Don't go back to stretching the field's image
  up with a threshold, and don't use the canvas `filter` (iPhone Safari ignores it). Single
  flying drops are drawn as the drops they are.
  **A second after it is full, a splash of creamer** (Ric: "little bit of creamer about a second
  after full"). To the physics it is **just a second liquid, 4% denser** (Ric: "think of it as
  just a liquid and another liquid mixing … high quality and clean looking"): the same
  particles with a creamer share, heavier by 4%·c (Boussinesq). It plunges, curls and settles
  on the bottom (Ric: "it should settle realistically. Like settle on the bottom") — on a phone
  about 87% in the bottom quarter, then the cup sleeps. Chosen, not measured: the density
  difference, the amount (2%), the jug, the hand's sway, the colour ramp, the nozzle (a
  Keurig's 5 mm leaving at 0.27 m/s, the drips and swelling, the landing's push), the drain's hole, bubbles and steam.
  It costs about 6 ms a step on a phone-sized screen and 12 on a laptop's, drawing included (on
  this desktop).
  **`coffee2` is its successor, being built in stages** to Ric's brief (2026-11-26, the
  "Interactive Coffee — Build Brief"; the stages are in `docs/coffee-egg-plan.md`).
  `assets/coffee2.js` draws the same simulation (`RELAY_COFFEE.createSim`) as a real, shallow
  cup in WebGL2: the screen is its front glass, it is 10–25 mm deep (a fifth of the screen's
  short side), seen from an eye 15% of the height above the screen's top and 300 mm (phone)
  or 500 mm (computer) in front, so the top of the coffee shows as a strip receding into the
  cup. No library; without WebGL2 it pours `coffee`. It steps at a fixed 1/60 s (at most three
  a frame, so a slow device loses time, not stability), stops while the page is hidden, and
  survives a lost WebGL context. `?coffeedebug` (or `localStorage.coffeedebug = "1"`) shows
  the step and draw cost and the books: poured, in the cup, out the top, drained. **The order
  is Ric's** ("get it to work without my phone and the rotation stuff. Then add in the
  rotation"): computer first, plain shading (stage 1, done), then the look (stage 2, done:
  Fresnel reflections off the top of a soft light behind the cup, an opaque nearly black body,
  thin pieces amber by their own thickness — `docs/coffee-egg-plan.md` has the numbers), then detail
  (creamer, bubbles, foam; the mouse and a finger stir it like a spoon, Ric's idea), then
  tipping with the mouse, then the phone. Why the physics stays 2D: in a cup a centimetre or
  two deep, liquid moves almost entirely in the screen's plane; a 3D CPU solver four cells
  deep would need about 137,000 particles on a laptop's screen (over 100 ms a frame). It
  replaces `coffee` only when Ric says so; until then `coffee2` is undocumented (`COMMANDS`
  and `EASTER_EGGS.md`).
  `.github/test/coffee.mjs` (about 90 s) holds the books (poured = in the cup + out the top +
  drained, to the particle, through a whole run), the fill time, the level, the volume, the drain,
  coming to rest, the slosh period, tipping, the creamer's amount, sinking and settling, and
  the shake.
- **`coffee3` is a separate live 3D experiment** (2026-11-27, Ric: "a horizontal view ...
  so it should be simpler", then "make it as coffee3"). `assets/coffee3.js` has its own
  WebGPU MLS-MPM simulation in a shallow volume and traces a cubic-filtered 3D density
  surface, rather than extruding the first coffee's 2D wave or playing a video. Its
  camera is exactly straight on, at zero elevation (Ric, 2026-11-27: "straight on.
  Not at an angle"); volume rays and droplet projection share it. It is lazy
  loaded from both terminal and front door; iPhone permission is asked inside the original
  gesture in both places. It has mouse stirring, Alt-drag tipping, phone motion input, an
  open top, a floor drain, hidden-page suspension and a still reduced-motion cup. It needs
  WebGPU and says so if unavailable; never silently present an older renderer as coffee3.
  The original commands stay separate. Its nozzle is cylindrical, so the flow is
  **πr² × speed** (not coffee's 2D width × speed); hold starts when the last creamer parcel lands.
  **Air is analytical free fall**, not an oversized particle column; the measured landing
  surface receives those same parcels with their actual impact speed and narrowed radius.
  The books include liquid in flight. Arrivals activate at their own time within a frame;
  a cubic iso-surface probe and blended density join avoid a buried batch or a hard collar.
  Molecular viscosity uses real units; unresolved shear
  uses Smagorinsky, not uniform syrup-like drag. Tangential glass friction dissipates
  spin, and bulk compression damping suppresses pressure ringing (Ric, 2026-11-27:
  "There is no friction slowdown. It just keeps spinning"). Cream carries a conserved
  concentration, with local grid exchange as well as advection so stirring actually blends it.
  Tiny capillary normals affect reflections
  only, and detached particles retain their own round surfaces instead of being blurred away.
  **The pour waits three seconds, then starts slowly** (Ric, 2026-11-27: "Wait 3 seconds,
  then start slowly"). The valve opens over the next three seconds; the spout's maximum
  speed comes from a chosen two-cell gravity head, and each parcel accelerates under
  9.81 m/s², retaining its own birth speed. The drawn stream uses those same birth times.
  After the coffee has all landed, a 0.65 s pause precedes a 6% dose of creamer: real
  advected particles, a concentration volume for its scattering, and a chosen 3% density
  excess. Hold starts after the cream lands. Entrained-air tracers follow the liquid,
  rise and pop; they are bounded visual tracers, not extra liquid or a two-phase solver.
  **The page freezes for coffee3** (Ric, 2026-11-27: "What if we froze the main page while
  there is coffee on the screen"). Save/restore background interaction, scrolling,
  animations and playing media; the front door stops its media drawing loop on
  `coffee3:freeze`. The cup owns touch/mouse gestures until it drains or stops. This
  supersedes coffee3's old click-through behaviour, not the original coffee's.
  Stirring targets a bounded local velocity, not an accumulating force; phone shakes
  are softened around the real orientation gravity vector. To reduce lag, parcels carry
  two mass units (half as many, with mass in both flux and pressure force), substeps
  share a compute pass, hidden parcels are culled before drop drawing, and routine
  diagnostics read compact GPU totals. Keep the full-particle audit for verification.
  The grid, gravity, physical cup volume and flow must not change as a shortcut.
  Steps are 0.05 simulation units during impacts, input and drainage, 0.10 for an upright
  held pool; up to 50 ms of wall time is caught up per frame,
  addressing the earlier clock slowdown that made gravity look weak. Keep stability,
  settling, material conservation and clock pace in the actual GPU regression.
  **The floor gate opens across the full width in 0.4 s** (Ric, 2026-11-27: "coffee gets
  left there ... it looks like sludge"): the narrow centre hole stranded two pools. Never
  replace the complete-drain browser assertion with "some liquid left" again: it must reach
  zero particles, zero in flight, remove the overlay, and allow another pour.
  It is weakly compressible and uses a fixed shallow depth and bounded
  GPU substeps: no claim of stock-video fidelity, exact incompressibility or measured
  iPhone performance. Credit and the MIT notice are in `assets/coffee3-LICENSE.txt`.
  `.github/test/coffee3.mjs` checks units/flow/entry points in the quick lane;
  `.github/test/coffee3-browser.html` compiles and runs the actual shaders, reads particles
  back and tests delayed emission, impact bubbles, coffee-before-cream ordering, both doses,
  settling after a controlled slosh, concentration exchange/conservation, clock pace,
  tipping, spilling, re-pouring and draining. The manual GPU suite stays
  outside the Node runner, whose environment has no browser GPU. Details and outstanding
  device checks are in `docs/coffee-egg-plan.md`.
