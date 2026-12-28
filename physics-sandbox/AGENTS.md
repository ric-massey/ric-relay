# Rules for AI assistants: Physics Sandbox (physics-sandbox/)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

- **The Physics Sandbox (`physics-sandbox/`)** is **its own code** — it shares
  nothing with KONDRITE or `projects/universe/`, and it must not: the Universe project
  forbids a constant anybody can turn, and this page is nothing but. Two rules, in its
  `README.md`: **every setting does something** (the page builds its controls from
  `SCHEMA`, and `test/physics.test.mjs` walks the list and fails on a control that changes
  nothing) and **nothing is scripted** (no rule makes or rewards a copier).
  **The physics world can be built by hand and can react**
  (Ric, 2026-11-13: "how do we make it so emergence is something thats possible? and i
  need a way to place them … and modify hexigons"): a tool row places, throws, erases,
  heats, cools and pins hexagons, and the `shift` setting makes a bond change what a
  hexagon bonds with next, so things react instead of only stick. The README's "Making
  emergence possible" says what was added and — as important — what must not be claimed
  for it. **Self-replication remains an untested possibility** (Ric, 2026-11-13): the
  README and the running world's World tab both say it is neither claimed nor ruled out.
  Don't write that nothing copies itself — that is what the README said until that date,
  and it was a claim nobody had measured — and don't advertise that something does.
  **Shape and a readable sequence make a copier possible** (2026-11-14, Ric: "give each
  hexagon a facing so bonds hold an angle, and let affinity see one neighbour-of-neighbour
  … i doint need things replicating constantly i just want it possible"). Three settings,
  **all off by default**, and a world with them off is byte for byte the world it was —
  `test/shape.test.mjs` holds that: `angles` (a hexagon faces a way, its six slots are 60°
  apart, one slot holds one bond, a straightening spring turns each end), `align` (how
  closely two slots must point at each other for a bond to form — tight means a bond
  needs something else to hold the pair still, which is what makes a template possible
  without anything being called one) and `look` (what a hexagon bonds as depends on the
  KIND it already holds, so a chain carries a sequence). The census now reads a chain or
  a ring along itself (`1-2-3`, `1○2○3`), so counts of "different things" are not
  comparable with any taken before that date. **Nothing has replicated**:
  `physics-sandbox/replication-probe.mjs` is the measurement — the seeded-versus-
  unseeded control from Virgo et al. (2011), run by hand — and at its defaults it reports
  no difference. Keep it that way: don't script a copier, don't reward copying, and don't
  tune the constants until one appears. The straightening spring's sideways lean on the
  pair is load-bearing (without it a bonded world runs 560% hot), and the three papers the
  work was read from are credited in the README — JohnnyVon's splitting signal is
  deliberately NOT copied, because it scripts the outcome.
  **Chemistry with depth** (2026-11-14, Ric: "its chemical context is shallow still"): three
  more settings, all off by default and byte-identical off — `bondsPer` (valence 1-2-3-4-3-2-1
  and pull along rows of seven, Pauling's square-of-the-gap bond strength; all arithmetic on
  the kind's number, never a table), `barrier` (climbed both ways, lower for slots already
  lined up, which is the only catalysis there is and nothing names it) and `settle` (forming
  and breaking as one Metropolis step and its reverse, paid from a pool of about 60 mass).
  `chemistry-probe.mjs` is the measurement, run by hand: van 't Hoff slope 102% of the bond
  energy, mass action within 10%, a barrier moving the balance by about 6%. Two rules that
  are load-bearing and look optional: a settling step and its reverse are judged at ONE
  temperature (the pool's with the bond absent) — judging at the moment's temperature gave
  91% and let a barrier move the balance by a quarter — and the heat comes from the pool,
  not the pair (the pair alone gave 1.8 where the answer was 4). Re-run the probe after
  touching any of it. A moving bonded world drifts upward in energy through the integrator
  and the collision push-apart; that predates all of this and is written up in the README,
  not hidden. A fourth, `charge` (Ric: "a structure's arrangement changing how it
  attracts"): bonds move charge to the harder puller, unbonded charges feel a smoothly cut-off
  Coulomb pull out to three hexagons, and every bond event pays for the charge it moves (pool
  when settling, so detailed balance holds). Measured honestly: wiring matters (lopsided 1-7
  pairs stick 3x more than 1-1 + 7-7), bend alone barely does (straight and bent 1-6-1 equal).
  Do not tune constants until bend matters; that would be scripting the answer.
  Five more (Ric: "do all 5"), same rules: `shapeBy` (VSEPR on six slots — kind 6 comes out
  straight in 2D, on purpose), `stick` (dispersion, flat inside touching so it never touches
  bond books), `ions` (whole charges as energies of a state, so jumps balance), `swap` and
  `order` (settling only; judged at the halfway temperature so each balances its reverse) and
  `fuel` (deliberately unbalanced — the drive). Fuel does nothing without a barrier: measured,
  the energy only warms the world. Do not "fix" that by making fuel stronger; the barrier is
  the physics. Every new step is in the all-on books test to 1e-9.
  **Motion and heat** (same day, "do it" to fixing the foundation): velocity Verlet with the
  step run whole before collisions and bonds see it, dampers that count what they take,
  collisions that pay for their push (heldAround), and Langevin on every hexagon plus the
  matching kick on every damper, so heat and motion are one temperature. This changed every
  world. Load-bearing and easy to undo by accident: the matching kicks (without them
  van 't Hoff reads 117%), and running the whole Verlet step before touch() (with collisions in
  the middle, drift was 100x worse). van 't Hoff should read B - T/2, not B; the old 102% of B
  was two errors cancelling. `matter-probe.mjs` holds Arrhenius (96-99%) and boiling against
  Clausius-Clapeyron (97%). Re-run both probes after touching motion or heat.
  **Form** (same day): shape now follows bond order (shapeMask(c, pi): pi bonds take a direction
  away; order changes only if both ends' bonds fit the old AND new shape, which keeps balance).
  Occupied space, orientation by charge and saturation needed no new rule and are measured in
  chemistry.test.mjs; do not add a "steric" rule — collisions already are one.
  **The Lab** (`lab.html`, `lab.js`, `lab-core.js`; Ric: "a hexagon grid pops
  up … test each individual property"): build a setup exactly, type kinds in (`kindsDef` in
  physics.js — the one place kinds are looked up, on purpose), run it, or run it as an
  experiment against a loose control with each rule off in turn. lab-core.js is the only place
  a setup becomes a world; keep the page and tests going through it. Experiments run on
  the grid where they can be watched, not in a hidden worker (Ric asked for that). Without
  `kindsDef` the engine must stay byte-identical (lab.test.mjs holds it).
  **Physics numbers are typed as well as slid** (Ric, 2026-11-12: "you can type one",
  after pushing a particle above a billion). Sliders keep their convenient sweeps; actual
  numeric limits live on `SCHEMA.inputMin` / `inputMax` and `clean()` uses those for typed
  values and shared links. Do not clamp custom experiments back to the slider limits or
  round decimal entries to slider steps. Place/Throw take a typed mass multiplier; the
  inspector accepts mass, temperature and both velocity components. Keep these ordinary
  controls without promotional copy (Ric: "dont say this is a feature its intuitive").
  **Bodies can fracture and shed material** (2026-11-12, Ric: "yeah add it in please make sure
  it matches with the look of everytrhing else"). `breaking`, `toughness`, `fragmentMass` and
  `meltTemp` live in the existing Collisions/Heat groups. Size alone never causes breakup;
  impacts and excess heat must pay for both fracture work and fragment motion. Fragments
  use the same hexagon renderer and share spare capacity with hand placements. The nearest
  README records the accounting and limits; `physics-sandbox/test/breakup.test.mjs`
  checks mass, momentum, energy, bonds and capacity in the quick lane. Do not replace this
  with disappearing bodies or free explosions. The World's existing energy bar includes
  **spent breaking**, the cumulative irreversible work of fracture.
  **It is not on the front door or in `latest.js` yet** — it has an Exploration card and
  the terminal's `physics-sandbox`; the front door waits on Ric having looked at it.
- **`counted()` / `uncounted()`** tell `/admin`'s Games tab a world was run and for how long, never its seed or settings (`worker/README.md`, "Inside the games").
