# Rules for AI assistants working on Universe

Read this and [`README.md`](README.md) before touching anything in `projects/universe/`. The README
is the spec and the work list; [`THE-LAWS.md`](THE-LAWS.md) states and justifies each law;
[`HOW-WE-DECIDED.md`](HOW-WE-DECIDED.md) records how each decision was made;
[`TWO-RUNS.md`](TWO-RUNS.md) is why the project runs twice. The dates, Ric's words and the
arguments behind each rule below are in [`RULES-HISTORY.md`](RULES-HISTORY.md) (frozen 2026-12-06);
read the matching section there before arguing with a rule.

The site's root `AGENTS.md` still applies in full: no build step, no dependencies, docs updated in
the same commit as the code, and a push to `main` is a publish.

**A standing world may be running.** `runs/eternal/` (gitignored, started by `run-world.cmd`, or with Windows by `autostart.ps1`; `World.checkpoint` / `restore` are exact and must stay so) is
the only copy of a run that may be days old: **never delete, overwrite or commit it.** Editing
`world.mjs` or `constants.mjs` changes the physics under it from its next start, so **tell Ric
before editing the engine.**

---

## 1. Credit everything

Ric's rule, 2026-11-03. Every borrowed idea, algorithm, result or technique goes in `SOURCES.md`
(author, year, title, link, one line on what we took) **before you use it.** If you can't find who
originated an idea, say so in the entry.

## 2. Never store what should emerge

No stored melting point, phase, density, `is_alive`, `species`, `organism`, `fitness`, cluster id
or temperature field: these are computed for display or observed, never held as state (README,
*What is never written*). Wanting one means a wrong turn, or a finding to write down.

## 3. No borrowed names

Nothing named after our universe (`water`, `carbon`, `cell` in the biological sense, `membrane`,
`atom`, `molecule`). Primitives are numbered; clusters are named by what they're made of. Prefer
`site` or `hexagon` to `cell`.

## 4. No enumerated tables

No list of materials or reactions, no table of what combines with what. A table the Lab measures
is a dictionary for reading the World, never an input. Law 2's form comes from a small fixed
grammar of integer operations (sum, difference, parity, gcd, divisibility, remainder), never a
table of cases: **the law must be shorter than the table it produces.**
Law 2 is `B(k₁, k₂) = 8 − |v(k₁) + v(k₂) − 8|`, `v(k) = k mod 8`, no distance term. Any
replacement goes through `screen.mjs` first (rule 12).

## 5. Integers for anything conserved

Matter, energy and momentum are integers, never floats.

- **Matter** is the sum of kinds, not the count of primitives (or fusion is forbidden).
- **Momentum** is an integer vector in cube coordinates, two signed components at **±63**.
- **Stepping is `"track"`** (`SETTLED.STEPPING`): each primitive keeps its true position inside its
  hexagon (`w.ox`, `w.oy`) and steps into the hexagon its straight path enters next. Never go back
  to rounding to six directions. `lab-check.mjs` Check 13 must show every heading travelling true.
  A tie is a coin, never a fixed pick.
- **Speed:** `matterSpeed(Q, k)` in `lab.mjs` is `|p| / √(k² + |p|²)` of the causal limit. Matter
  never reaches the limit, only radiation does (Check 12). Not `min(1, |p|/k)`, not "move `p/k`
  hexagons".
- **Collisions** resolve in three-hexagon Margolus blocks, conserve momentum by construction, and
  draw their outcome at random from the legal ones.
- **Kinetic energy** is `floor(S · Q(p) / 2k)`, derived, never stored; `S = 4`.

**A width is physics.** Changing a field width, or keeping one that constrains the physics, is a
physics decision. **Any operation that would exceed a field fails loudly**: never clamp, saturate
or widen quietly (kind stops at 255, energy at 65535).

**The word is eight bytes: kind 8, bonds 6, energy 16, momentum 14.** The 20 spare bits are
reserved: nothing goes in them without an entry in `THE-LAWS.md`, and never anything from rule 2.
The only state beside the word is the in-hexagon position. **`constants.mjs` is what the engine
runs on; a document that disagrees with it is the bug.**

## 6. Assert conservation on every run

Totals are checked every run. **A drift of 1 is a bug, not rounding.** Fail loudly, print the step
it first went wrong, never add a tolerance. The forms asserted are:

- `heat + kinetic + in flight + bond potential + radiated away − received = constant`
- `world momentum + wall momentum = constant`

Count everything not on the lattice: energy in flight (walk the direction bits of every empty
hexagon), a standing bond holding −`B`, the heat from equalizing momentum along a bond, light
received through a lit edge, momentum given to the wall (`World.bounce`). Radiated-away is the
only term allowed to grow (plus `received` in a lit run). In the Lab (a torus) world momentum is
exactly constant and radiated-away is 0: assert that too, and test the seam on its own
(`lab-check.mjs` Checks 1–5).

**Every pair interaction is computed once and applied to both sides, all-or-nothing**, through the
World's `exchange` seam (`shareMomentum`, `tryThermalKick`, `pushAlongBond`).

**An accounting hole disguises itself as a discovery.** Something exploiting a leak looks like
emergent propulsion or metabolism. Check for spurious conservation too: we conserve exactly what we
think and nothing else.

## 7. Five laws; adding one needs a written reason

Five laws and five structural facts; four of the laws run. Gravity is written down and implemented
nowhere (one hexagon is one atom). To add a law, write in `THE-LAWS.md` what it buys and **why it
could not have emerged instead**, after reading *Rules that came off the list* in
`HOW-WE-DECIDED.md`. **Prefer removing.** A structural fact is not a way around this rule. New
machinery costs a named constant, stated out loud.

## 8. Every physics constant in one place

Constants live in `constants.mjs`, named, with units and ranges. **No magic numbers inline.**
Searched constants are `null` until a caller supplies them, and the engine refuses to run without
them. The engine asserts **the clock never clips** (`floor + c · T_max ≤ 1`; any floor is sound).
Don't assert the older "scale × hottest temperature < 1". `GRAVITY_EPS` and `GRAVITY_FALLOFF` stay
`null` on purpose. Never loosen a filter to get a run going.

## 9. Locality is absolute

Nothing reads past a site's immediate neighbours, with no exceptions left. If you need one,
**raise it with Ric rather than adding it.** Instruments (`wave.mjs`, the viewer, `census.mjs`,
`collide.mjs`) may read the whole world; rule 9 binds the laws.

## 10. Write down what didn't work

A run that died, plateaued, produced nothing or produced a grid artifact is recorded with its
constants. A mechanism taken out of the engine goes in `rejected/` with the numbers that removed it.

## 11. Don't trust a pretty picture

Before calling structure emergent, check: not aligned with the lattice axes; not periodic with the
update scheme (survives the Lab's event-driven time); survives a change of seed; survives a small
change of constants; balances the books over its own region, edge counters included (suspect any
wall first); not just a crystal. Then name the README acceptance-ladder rung it reaches. **A count
from one run is not a finding**, and a number quoted across changed conditions must say which
width, reading and harness it came from. Do all this before telling Ric something happened.
`journal.mjs` entries are not findings either.

## 12. Screen before you simulate

A candidate form goes through `screen.mjs` before the Lab. **Add a candidate to its table before
running a universe with it**; it can show a form cannot work, never that one does.

- **Two engines.** The Lab: `lab.mjs`, `constants.mjs`, `lab-check.mjs` (thirteen checks, ~30 s,
  slow lane and `simulations.yml`). The World: `world.mjs`, `constants.mjs`, `world-check.mjs`
  (seventeen checks, ~12 s), run by `world-run.mjs` into `runs/`. **A law settled in one engine is
  not in the other until someone carries it across**: port the whole method, then count the thing
  it is for (Check 9 exists because this was missed).
- **Screening tools, not engine:** `screen.mjs`, `radiate.mjs`, `budget.mjs` (its eight-byte section
  is current), `momentum.mjs` (two of its checks are labelled wrong; read the note above check 5),
  `orbit.mjs` (four harness bugs so far; read its comments before quoting a number).
- **Instruments:** `wave.mjs`, `snapshot.mjs`, `census.mjs`, `collide.mjs`; the last two share the
  cluster walk in `clusters.mjs`.

Lessons: run the control; if a run reports zero of the thing you measure, the run is wrong;
check a legal outcome still exists; check what a measurement assumed; print any derived constant in
its real unit beside its limit; count the thing a claim is about; on a torus a distance is a path,
so sum unwrapped steps sampled often enough.

---

## Working notes

- **Browser-native**, no build step; WebGL2 is fine. **The phone views; the PC computes**: don't add
  a mobile compute constraint without saying so. The World's size is a time budget (about 98 ns per
  cell per tick), not a memory one.
- **The Lab before the World** was the plan and was not followed (Ric asked for the World on
  2026-11-07); README item 5 is still the central question.
- **The two time schemes are a test**: run the same small configuration in both and compare.
- **The viewer is instrumentation.** `node snapshot.mjs` writes `runs/current.*` and rotates to
  `runs/last.*`; the `.bin` is raw arrays only. The page still reads the older `torus` flag, not
  `space` (open work). Regenerate both runs whenever the engine changes.
- **Fail fast and cheap**: keep the Lab small.

## On the site

`projects/universe/` is in `PROJECTS` under `universe`, with `relay-return.js`. **It has no room
card yet, on purpose** (Ric, 2026-11-05): the terminal is the only way in, and that is not a bug.
The page, `viewer.html`, is an instrument: it reads frozen runs and opens any hexagon field by field.
Never describe it as a running simulation. Its Live World tab is served by `world-stream.mjs` on the
wifi or through the Worker's `/universe` route (`STREAMING.md`). `lab-check.mjs` runs in
`node .github/checks.mjs --only universe --slow` and in `simulations.yml`.
