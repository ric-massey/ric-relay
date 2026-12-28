# Rules for AI assistants: People Sandbox (people-sandbox/)

The site's root `AGENTS.md` still applies in full. These are the rules for this project only.
The dates, Ric's words and the reasoning behind each one are in [`RULES-HISTORY.md`](RULES-HISTORY.md)
(frozen 2026-12-06); the README section named beside a rule has the design. Read the matching
paragraph there before arguing with a rule. Add new rules here, in the group they belong to.

## The project

- **Two projects since 2026-11-25:** the Physics Sandbox is `physics-sandbox/` (its own
  `AGENTS.md`), and the People Sandbox kept `people-sandbox/`. Ric chose the layout, the
  names and two Exploration cards. **Don't share a file between them** to save duplication; that is
  the coupling Ric asked to remove. Old addresses must keep working: `index.html#physics…` forwards
  before anything runs, and `lab.html` is a redirect. Terminal: `people` (or `worlds`) opens People;
  `physics-sandbox` (or `chemistry`, `lab`) opens Physics, since `physics` belongs to the universe.
- **It is its own code and shares nothing with KONDRITE.**
- **Linked from Exploration** (Ric, 2026-12-07). Keep the front-door
  feature preview on a running world: start with a wide map, then zoom into a village.
- **`TODO.md` is the order of work.** "Work on N" means item N done the whole way through its "How to
  do an item": research written into the file, Ric's questions asked, measured before and after, a
  bug hunt in the new code, docs, item ticked. **One item a session; never half-finish one.** Items
  check only what they change (`TODO.md`, "Running the sim only as much as needed").
- **`PEOPLE-VISION.md` is the master vision**, a living draft and not an instruction to build
  everything. Read it before planning milestones. Its last section ("the whole simulator, in Ric's
  words") has a "How to build it" part that is **proposed, not agreed**: ask before building from it.
- **It is not a pivot:** keep the engine, make it run smoothly, add what is missing. **Never rewrite
  it or drop a mechanism without asking.**
- **Ric decides tuning.** Don't tune blows, odds, deaths or spending shares toward a target number.
  Measure (`test/behaviour.mjs`, `test/soldierdead.mjs`, `test/villagedead.mjs`, `test/gini.mjs`)
  and report. Research not yet read is said so in the README, and its numbers are guesses.
- **Keep local checks to one worker** (`--jobs 1`) unless Ric asks otherwise. On 2026-12-15 he
  stopped an all-core run because it was making Apex lag. Reuse completed measurements; for a
  presentation-only change, check its observer/UI paths locally and leave broader unchanged-model
  coverage to CI. Never call an interrupted run green.

## The three founding rules (README)

1. **Every setting does something.** The page builds controls from the engine's `SCHEMA`, and a test
   fails on a control that changes nothing.
2. **Nothing is scripted.** No function starts a war, famine, breakaway, prophet, hunt or raid on a
   timer or places one. These come out of real conditions.
3. **What people say reports what happened, never causes it.** No AI model talks for them; the
   lines are templates over real exchanges. Conversation records surround the whole interaction:
   never infer an outcome from a dialogue type or move effects into the renderer.

## Same world, faster: the engine invariants

Every speed-up may only ever be faster. A world run with it must equal the world without it.

- `test/walking.test.mjs` and `test/dozing.test.mjs` hold the engine equal to
  `create(options, { plainWalking: true })` (the whole long way round). `{ audit: true }` names
  anybody changed while passed over, stale kept lists and false memories. `test/bench.mjs` is the
  speed measurement every item uses.
- **Anything that makes room for a walker** (removes, moves or makes a body passable) calls
  `madeRoom`; **anything that puts a body somewhere** calls `came(x, y)`. Add the case to the test.
- **Anything that changes another person mid-step calls `wakeUp(them)` first; anything that changes
  where somebody lives calls `changedHomes()`.** A new door into the engine from outside calls
  `openUp()` first, as `rule`, `order` and `set` do.
- **A person is at V8's edge.** New per-person state goes in `p.lf` (or its own object), never a new
  field on the person; any field there is declared in `newPerson`'s literal, never where first used.
- A failed route search is remembered only when walled in, or (out of tries) until anybody there moves.
- **When somebody next speaks is drawn once** (`nextTry`, `tryIn`): never go back to a roll a step.
- **Each one's own dice:** anything running a person's, village's or people's turn sets `ACT`
  (`as(p.dc)`, `as(v.dc)`); a loop over many people draws with `Rp(p)` (`test/dice.test.mjs`).
- **Watching never changes the world.** The page calls `advance(seconds, true)` (it changed nobody);
  anything that writes between steps leaves the `true` off, and after an untouched advance call
  `world.settle()` before reading `wait`, `stuck`, `routeRetry`, `talk`, `tryIn` or `sayT`.
  `mapLook` reads a people's kit as last worked out, never fresh. The log's reasons (`note()`'s
  seventh argument), `because` and `chainNote` only report: never read one in a decision
  (`test/why.test.mjs`).
- **A new part of the model is a setting with the old way kept**, off reproducing the old world
  exactly. An older test pins each new default off in its `LATER` list, and a new part adds its key
  there. A test built on a picked seed pins `crossing: "big"` and `lakes: "few"`.
- Changes that make every seed a new world (2b, 4a, 15.12a, layouts, water, 16c) were Ric's call.
  **Don't restore a bug or an old behaviour to match an old fingerprint.**

## The worker and the page

- The engine runs in a worker kept by `people-host.js`. **The page never reads a person or the
  world**; anything new it needs is added to what the keeper sends (`frame` or `pane`).
- **The keeper has no `setTimeout`, thread or DOM call** (`receive`, `run` are driven by the worker, the
  `?nothread` fallback and tests alike). It is **started from text**: both files must stay whole
  inside their one function (`factory`, `keeperText`); `test/keeper.test.mjs` writes them out and
  runs them. Don't take out the door that restores `urgency` after an outside read.
- **The keeper may remember but never write:** pins, firsts, run-until, the `chronicle` and the log of
  the visitor's changes live there. **`actions` is the one record of changes**; don't start a second.
  **Run-until cuts the time handed over, never skips or forces a step.** The stop-when-something-big-
  begins check stays in the keeper, not the page (`test/watching.test.mjs` sections 8 and 9).
- A frame says its cost and the page waits six times that before asking again; unchanged answers
  "same". Don't make the page ask every frame.
- **People has no top:** the slider's `max` is only its sweep; the setup line under "How many people"
  is advice from a real three-second run, never a block, a table of machines or a guess from
  `hardwareConcurrency`. The default speed is 16× (`STEADY`), and **a world opens at 16×**.

## The People page (README, "The People page, rebuilt", "The world under glass", TODO 21)

- **Faction colours are the page's** (`giveColours`, Okabe–Ito plus a letter). Never draw from
  `f.colour` or change `COLOURS` in `people.js` to suit the page.
- A setting's layer is in `ESSENTIAL`, `MODEL` and `FAITH_PARTS` in `index.html`; every new setting
  goes on one; links name settings by key.
- The map is the whole run screen; bar and panel float over it. **No Factions legend, no Inspector
  tab** (the panel becomes the Inspector on a tap). `fit()` covers what the glass leaves clear.
  Rules moves into World under 1,500 px. On a phone the panel is a three-stop `sheet`; `narrow()` and
  the CSS share one phone query. The layers have their own button, never back in ⋯.
- **Type is Alegreya and Alegreya Sans**, shipped in `assets/people/fonts/` with their OFL. No font
  CDN, no system sans.
- **If a stranger couldn't guess what a mark is, it isn't drawn.** No lines between talkers (a bubble
  over the speaker), no one-word stamps (the event's sentence, three at most), labels from one list
  so none overlap. Land is not coloured by holder except in "Who holds the land"; **borders are
  lines, off by default**, solid where settled and dotted where frontier. The page is sent
  `landCode`, not `owner`. Houses are drawn at true size (TODO 26); the engine keeps them apart.
- People are circles; the rest of the top-down symbol set (`docs/mockups/world-builder/symbols.html`,
  TODO 22) waits on Ric. **Never draw a weapon because somebody is a soldier**; draw what `gear` holds.
- **Explaining the world (2026-12-15, Ric: "Do all 3").** Time groups speed/run-until/automatic pauses; Map groups fitting/borders/units/key; World holds rules, headlines and sharing. Keep layer selection separate. The bar has two rows through 1,500 px so its date is never cut. A scale bar and zoom-specific reading key measure the map, not people's sizes.
- The inspector's **current pressures are not its last decision**. `watchDecision` retains only the selected person's next actual comparison, with its original scores and needs; it draws no dice and is never read by model decisions. Never explain an old action by re-running `choose`. Water belongs in the current-need summary too.
- The keeper copies daily samples into at most **forty seasonal accounts**, including peaceful seasons. These are measured changes, not causal claims or saved worlds. Global samples never appear as one faction's results. Preserve the story's first two everyday moments in the open.
- **Night is eased, never strobed** (`steadyLight`, 2026-12-18): its depth falls with the on-screen pace and fades over a third of a second. Don't draw `dayLight` raw.
- 21h (saving) waits on item 19.

## How people decide

- **By comparison, not job script.** `choose` scores every option against needs, walk cost, risk and
  skill. **Never add behaviour as a branch on `p.job`**: add a need, an option or a cost term.
  `chooseJob` and `choose` read the same `livelihood` figures. Run `test/behaviour.mjs` before and
  after touching decisions and quote its numbers.
- A walker is stuck when no closer than their *closest* so far. The land sets how long field work
  takes, not its yield. Don't tune moving house until a world churns. Sickness kills by `frailty`.
- Field work is done together along rows, and friends weigh more; never send farmers to lone random
  spots. Stalled walkers use bounded half-tile A*; local tasks may finish within 2.5 tiles after
  failed routes; **never finish distant travel at somebody's feet.**
- Traders may prospect another safe market with no cargo; buying requires reaching the source;
  shared-store carriers stay in their faction. Preserve decisions, homes and migration over fixed loops.

## Settings mean what they say (`test/settings-sense.test.mjs`)

Before adding a setting, decide which it is: a person's nature (per person, inherited); a leader's
decision (a starting value only, not live); a fact of bodies, minds or places (set at start, not
live). Only settings the engine reads as it goes may be marked `live`, and **a world nobody rules
stays byte for byte the same** (`test/rule.test.mjs`). A household is one purse and one pot. **The
year is settings** (latitude, winter, start, weather): never hard-code a date, day length or harvest
window. Measure a year before removing a food mechanism.

## Time and food (`test/time-food.test.mjs`)

A day at 1× is five minutes; a square is 250 m; walking 4.5 km/h; step timers go through `TK`.
`step(hours)` delegates to the same engine as `advance`. A food unit is an adult-day ration.
**Never restore the 200-tick year or the eight-actions experiment.** Routine runs are seven days per
preset; `--generations` work is not a claim of long-term balance.

## Land, water and places

- Land comes from the seed, stored at 250 m; finer detail is worked out from the seed for what's on
  screen, **never stored.** Nobody walks into water; journeys to other landmasses are refused.
- Village layouts come from land and custom (`layOut`), never dice; no "simpler" setting.
  **Every house and building is placed through `takePlace`/`siteFor`, and only where `clearAt` says**
  (TODO 26: no overlap, nothing on a street or in water); ways out and built roads are walks over the land
  (`walkTree`; roads along the trodden way), never straight lines; a laid street never moves. **A written
  or surveyed border moves only with a village** (an event), never drift by strength. Land stage is
  read from knowledge and rule, never era. **Fields move only through `moveField`**; a village's
  bounds never shrink while it stands.
- Rivers over ~15 m can't be waded (`riverW` is map only); `waterRoute` is quickest by time, eight ways, past fords and bridges; a boatload is `BOAT_LOADS` carts.
- Thirst, rain, fishing, crossing, towns, materials: each its own setting, "off" exactly as before.
- **Catastrophes (TODO 17) come only through `catastrophe()` (the visitor) or the `disasters` setting**, whose
  arrivals are rolled from seed hashes at Earth's rates, never the dice and never a bomb. Effects come from
  the published formulas in TODO 17 and 27, and what follows is left to the engine. **Rates are counts from
  the records, not tuning** (Ric, 2026-12-18: "fully realistic. with how often and how they work"): change one only for a better source. Nothing in the block runs
  while nothing is happening (`CATS`, `HFIRE`, `BURNING`, `FIREWATCH` empty, settings off). A new kind
  goes through the same record (`newCat`), with a cause of death that has its own counter.

## Coins and goods (`test/mint.test.mjs`, `test/orders.test.mjs`)

- **Every coin made or lost moves `count.minted`; otherwise coins only move hand to hand.**
- **Crafters make to order** (`asked(v)` = orders + `v.used` − shelf), never sell every batch into the store; goods are carried only where `canBuy` says. One order a person (`p.order`, `p.orderV`); a village's `wanted` is their sum.
- **Nothing is free:** wartime gear comes from `v.given`, the treasury (`arm`) or an order.
- Equipment is real goods in `gear`, helps only while suitable and unbroken, and harvest, production,
  cargo and damage use the same checks as inspection.
- A new technique goes at the end of `TECH`, only when its setting is on. War keys go in `WAR_TECH`
  (`WK`), never `TECH`. The era label (`eraNow`) never decides anything.

## War, risings and rule

- **`kitOf(f)` is the one place war reads weapons, armour, siege and season.** Never read `f.era`
  for war. Soldiers stand in units; a battle ends in a day; `giveBattle` decides once; armies rest after a battle (`restUntil`); walled places
  with food are invested. Blasts and leftovers come only from what a war did.
- **A raid** goes only where it outnumbers the holders, breaks off when met; `LEAVING` fight nobody;
  no bands on a timer. `v.held` is food; the garrison is `v.garrisonNow`.
- **A rising is answered** (`unrest`, `answerRising`): what holds a village is a garrison, never a
  calendar gate or cool-down; risings may come in waves; independence isn't instant
  (`test/risings.test.mjs`).
- Parole, deserters and the unfree live in `PAROLE`, `DESERTED`; their fate is the leader's call.
- **The marriage button is Ric's to command:** `declare(f, o, "wed", a, b)` never refuses.
- The watcher can rule a faction (tax, army, relief, war or peace).

## Faith, history and ruins

- A prophet or a hunt comes only from `hardTimes`. Faith's grievance against a ruler is taken off
  loyalty after the clamp (`against` in `reflect`). A movement founds a people only through `secede`.
- **The unit of decay is the building:** it wears only while nobody lives or works in it (`h.left`, `stageOf`; never upkeep hours on a lived-in place); what is there rots by `ROT_DAY`; **nothing
  is ever put in a ruin**; **scavengers never take stone**; a grudge over a ruin comes only from
  seeing or being told; a lived-in place's wall doesn't fall in peace.
- **`counted()` / `uncounted()`** tell `/admin`'s Games tab a world was run and for how long, never its seed or settings (`worker/README.md`, "Inside the games").
