# world-builder: the rules as they stood on 2026-12-06, with their history

This is the full text of `AGENTS.md` from the day it was cut down to the rules alone (Ric, 2026-12-06: "we are improving my agents workflow and agents.md"). Every rule is still in `AGENTS.md`, in fewer words. This copy keeps the dates, Ric's words and the arguments behind them. **It is not maintained:** when the two differ, `AGENTS.md` wins. Add new rules there, not here.

---

# Rules for AI assistants: People Sandbox (projects/world-builder/)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

- **World Builder was two sandboxes behind one page, and since 2026-11-25 it is two
  projects** (Ric: "I need you to separate physics sim and people sim into two separate
  projects"). It began as one page with two doors (Ric, 2026-11-12: "One page. It opens. It
  gives two options. Physics sandbox. People sandbox. … You then can choose options for the
  worlds. … Like tons of settings. Then you hit run it opens the world."). The engines never
  shared code, so the split moved files and cut the page in two: **the Physics Sandbox is
  `projects/physics-sandbox/`** (`physics.js`, the Lab, the three probes and their tests),
  and **the People Sandbox kept `projects/world-builder/`** because its TODO, vision, hundred
  tests and most of this file already pointed there. Ric chose that layout, the names
  "Physics Sandbox" / "People Sandbox" and two Exploration cards. Each page opens on its own
  settings, with no chooser. The old addresses still work and must keep working:
  `world-builder/index.html#physics…` is sent on to the Physics Sandbox before anything else
  runs, and `world-builder/lab.html` is a redirect page. In the terminal, `people` (and the
  old `worlds`) opens People, and `physics-sandbox` (or `chemistry`, `lab`) opens Physics,
  because `physics` already belongs to the universe project. The two pages began as one
  page's code and are free to drift apart now; don't share a file between them to "save
  duplication" — that is the coupling Ric asked to remove.

- **The People Sandbox (`projects/world-builder/`)** is **its own code** — Ric: "this is
  not going to open Kondrite. Those were just the already written code that you could look
  at to get an idea of what I wanted" — so it shares nothing with KONDRITE. Three rules, all
  in its `README.md`: **every setting does something** (the page builds its controls from
  the engine's `SCHEMA`, and the test walks the list and fails on a control that changes
  nothing); **nothing is scripted** (no function starts a war, a famine or a breakaway on a
  timer — KONDRITE's rule, "nothing forced or faked", carried over); and **what people say
  reports what just happened between them, never causes it**. No AI model talks for them
  and none should be wired in: the lines are templates over real exchanges, which is why
  hundreds can talk at once for free.
  **It is not on the front door or in `latest.js` yet** — it has
  an Exploration card and the terminal's `people` (or `worlds`), and the front door waits on Ric
  having looked at it (it needs a `POSTS` entry, a shelf and a picture when it goes).
  **The People UI was rebuilt on 2026-11-25** (Ric, 2026-11-24: "it needs a complete revamp"; then
  "Do all of Number 21"): TODO 21b to 21g, Ric's answers written into item 21, the README's "The
  People page, rebuilt". `UI-REVAMP.md` is the analysis it came from and section 6 (21a) is what each
  screen shows first. Rules it leaves: **faction colours are the page's** (`giveColours`, Okabe–Ito
  with a letter per faction) — never read `f.colour` for drawing and never change `COLOURS` in
  people.js to suit the page; **the keeper may remember but never write** — pins, their rows, firsts,
  run-until and the log of the visitor's changes live in `people-host.js`, and
  `test/watching.test.mjs` holds a world watched that way equal to the world unwatched; **run-until
  cuts the time handed to the engine, it never skips or forces a step**; **the log of changes
  (`actions`) is the one record of them**, which item 19 and 21h save — do not start a second;
  **a setting's layer (Start, Customise, Model) is in `ESSENTIAL`, `MODEL` and `FAITH_PARTS` in
  `index.html`**, the test holds every "as before" setting to a list, and a new setting goes on one
  of them; **a link names settings by key**, so moving a control between layers changes no link.
  21h (saving) waits on item 19. Read the README section and TODO 21 before changing the People page.
  **An edit pass on 2026-11-26** (README, "The world under glass"; Ric chose editing what is there
  over a new look): on a laptop the map is the whole run screen and the bar and panel float over it,
  with the land fitted to what they leave clear; Factions has no legend; the Inspector is not a tab
  but what the panel becomes on a tap. Don't put the legend or an Inspector tab back.
  **The land fills the screen, and a phone has its own run screen** (2026-11-29; README, "The land
  fills the screen, and a phone of its own"; Ric: "make a ui for phone specifically"): `fit()` covers
  what the glass leaves clear (`fit(true)` is "Whole world"); Rules moves into ⋯ under 1,500 px so
  the date is never cut; on a phone the map is the whole screen and the panel is a sheet with three
  resting places (`sheet`). `narrow()` and the CSS share one phone query; keep them the same. The
  layers have their own button, never back in ⋯ (a pill with a sideways row on a phone); a finger's
  tap reaches 24 px far out; and **a world opens at 16×** (the Clock's default), not 1×.
  **Its type is Alegreya and Alegreya Sans** (2026-11-29, Ric: the old one looked "like an ai made it"),
  shipped in `assets/people/fonts/` with their OFL — never a font CDN, and don't go back to the
  system's own sans. README, "Alegreya".
  **The Story tab, and stopping when something big begins (2026-11-28;** README, "The Story tab"; Ric:
  "Speed it up. Try to pause it in a war. Miss it … send it to an llm and ask it what happened", then
  "I want the ui to be able to show the story"): the keeper keeps its own copy of what is worth telling
  (`chronicle` in `people-host.js`, to 6,000, past the engine's 400) and sends the page only what is new;
  it pauses or slows to 1× at the event itself when something big begins (⋯ menu, pause by default).
  Both only read — `test/watching.test.mjs` sections 8 and 9 hold the world equal. Don't move the stop
  to the page: at Max the page sees a frame only every so often and would run past the war again.
  **The map was cleaned up on 2026-11-27** (README, "The People map, cleaned up"; Ric: "weird lines in
  between people we dont know what they mean"): no lines between people talking (a bubble over the
  speaker), no one-word event stamps (the event's sentence, three at most), labels by name, and every
  word on the map placed from one list so none overlaps. The rule: if a stranger could not guess what a
  mark is, it is not drawn like that. The engine still places houses overlapping on a 19 m plot; the
  page draws them no longer than 17 m, and the engine fix waits on Ric because it changes every seed.
  **The People sandbox's master vision is `projects/world-builder/PEOPLE-VISION.md`**
  (2026-11-12, Ric: "all the ideas we were talking about not ust the last ones"). It covers
  individual lives and civilization growth, production, learning, relationships, communication,
  clarity, finding and following people, taking control and visible equipment. It is a living
  design draft, with stated goals distinguished from proposed mechanics, not a list of shipped
  features or an instruction to implement everything at once. Its current-state table records
  the shipped readability pass and searchable People browser with living-family navigation;
  the held conversation inspector and its before/after receipts have also shipped, followed by
  the first equipment set. Specialist production and multi-step agreements remain future work;
  the shared daily clock and food foundation now follow the equipment milestone.
  **Since 2026-11-13 people decide by comparison, not by job script** (Ric: "what you change
  doesn't change a lot for the people day to day"). `work` carries out a task; `choose` picks the
  next one by scoring every option against needs (food, rest, company, fear), the cost of the walk
  and the risk, and what the person is good at. **Do not add behaviour as a new branch on
  `p.job`** — that is the thing that was removed, and it is why eleven settings did nothing. Add a
  need, an option or a term in a cost. `chooseJob` and `choose` must keep reading the same
  `livelihood` figures, or an occupation and a life drift apart again. `test/behaviour.mjs`
  measures what share of an adult's hours a setting actually moves, with rerolling the seed as the
  null; run it before and after touching how people decide, and quote its numbers rather than
  asserting a setting "works". **Two things from 2026-11-14 not to undo:** a walker counts as
  stuck when they get no closer than the *closest* they have been (measured against the last
  step, a person sliding round a neighbour never counted, and a fifth of a default world starved
  beside full stores), and the land sets how *long* a day in the fields takes, not how much it
  brings. Moving house is an option in `choose`; a fed world almost never takes it, and that is
  right — don't tune it until one churns. Sickness kills by `frailty` (young, old, hungry), about
  3% of fed adults; it killed 22% of everybody until that date and shrank every world.
  **The year is settings, not constants** (Ric, 2026-11-14: "the variables should all be editable"):
  latitude, winter, start and year-to-year weather, with day length from the real sunrise
  equation and each year's weather hashed from the seed. Don't hard-code a date, a day length or
  a harvest window back in. Every mechanism it brought (harvest, putting by, asking a neighbour,
  carers, famine migration) was added because a year-long run starved without it — measure a
  year before removing one.
  **A breakaway is a rising, and it is answered** (2026-11-28, Ric: "the four-year gate bunches
  breakaways together, and independence happens immediately before the parent faction responds";
  README, "Risings, answered"). A village rises after its loyalty has stayed under the line for weeks,
  and stays its people's until they let it go, win it back or go to war over it (`unrest`,
  `answerRising`). Ric's rule for the fix: it has to make the world more realistic, not less. So
  what holds a village back is real — a garrison in it — never a calendar: don't put back a gate
  counted from the world's start (it sent every breakaway on day 1460) or a cool-down, and don't make
  risings wait their turn. They may come in waves, because a rising that comes out free emboldens the
  rest. And don't make independence happen the day loyalty crosses the line. `test/risings.test.mjs` holds it; `test/breakaways.mjs` measures bunching.
  **The watcher can rule a faction** (Ric, 2026-11-14): tax, army, relief and war or peace on that
  people's page in the Inspector (the Factions tab until TODO 21), a tax and relief per village, and
  the `live` settings changed mid-run in the Rules drawer (the World tab until TODO 21). Only settings the engine reads as it goes may be marked live; a world nobody rules must stay
  byte for byte the same (`test/rule.test.mjs`). Ric's next list — military reach, production
  chains, what people know, relationships, households and politics — is at the end of
  `projects/world-builder/PEOPLE-VISION.md`, in the agreed order.
  **A setting must mean what its label says** (Ric's pass over the setup page, 2026-11-14): a
  number that is really a person's nature is per person and inherited (stubbornness, with "How
  much they differ"); a number that is really a leader's decision is only the starting value
  (soldiers, tax), and is not offered as live; a village can be "as many as its land can feed";
  a household is one purse and one pot, so a child never holds money or food while a parent
  starves; how bodies, minds and places are (starvation, memory, latitude) is set at the start
  and is not live; a regime of chiefs or the rich can fall to its own people. Before adding
  a setting, ask which of those it is. `test/settings-sense.test.mjs` holds them.
  Conversation records surround
  the entire interaction, since several branches change state after speaking; do not infer an
  outcome from a dialogue type or move those effects into the renderer. The quick checks are in
  `projects/world-builder/test/conversations.test.mjs` and `.github/checks.mjs`. Read the vision before planning further milestones.
  **The whole simulator, in Ric's words, is that file's last section** (2026-11-14, "put it on paper
  in clear words"): land from 2 km² to a state, everyone always a real person, people limited only
  by the computer, eras, catastrophes dropped mid-run, and the measurements taken that day. Its
  "How to build it" part is proposed, NOT agreed (Ric: "im not sure") — ask before building from it.
  **It is not a pivot** (Ric: "existing engine is good it just needs to be cleaned … its the things
  that this is missing"): keep the engine, make it run smoothly, add what is missing; never rewrite
  it or drop a mechanism without asking.
  **`projects/world-builder/TODO.md` is the order of work** (Ric, 2026-11-14: "anytime i want to
  work on it i can say work on 1 … then i can hand it to another llm to say work on2"). "Work on
  N" means item N of that file, done the whole way through its "How to do an item": research
  first and written into the file, Ric's questions asked, measured before and after, a bug hunt
  in the new code, docs, then the item ticked. One item a session; do not half-finish one.
  **Item 1 is done (2026-11-15): walking remembers what it already worked out.** A blocked step
  and a failed way round are not tried again until room is made nearby (`move`, `quiet`, `noWay`
  in `people.js`), and a crowd is placed with a finer map. These may only ever be faster:
  `test/walking.test.mjs` runs the engine with them off (`create(options, { plainWalking: true })`)
  and holds the two worlds equal. **Anything new that makes room for a walker — removes a body,
  moves one, makes one passable — must call `madeRoom`, or people stand blocked beside an empty
  space**; add the case to that test. `test/bench.mjs` is the speed measurement every item uses.
  **Item 2 is done (2026-11-15): people with nothing to do are not visited.** Somebody asleep, at a
  day's work or jammed in a crowd is passed over until their wait is up or room is made beside
  them (`wake`, `jammed`, `tell` in `people.js`); the lists of who is on each square and who lives
  in each village are kept up, not made again; and every person has every field from birth, which
  alone halved a day (a person had come in 21 layouts, and the engine was looking fields up by
  name). These may only ever be faster: `test/dozing.test.mjs` holds the world equal to
  `{ plainWalking: true }` — which now means the whole long way round, everybody visited every
  step — and runs with `{ audit: true }`, which names anybody changed while passed over and any
  kept list that is out of date. Four rules it leaves: **anything new that changes *another*
  person in the middle of a step calls `wakeUp(them)` first; anything that changes where somebody
  lives calls `changedHomes()`; a new field of a person goes in the literal in `newPerson`, never
  where it is first used; and a failed search for a way round is remembered only when it was
  walled in — or, where it ran out of tries, only until anybody on that ground moves at all (next
  paragraph).** The speed figures for item 2 are a cloud machine's, not the M1's; the M1 row in
  the speed log is waiting on a run of the bench there.
  **2b is done too (2026-11-15, Ric: "do 2b finish 2 all the way"), and it made every seed a
  different world.** When somebody next tries to speak is drawn once (`nextTry`, `tryIn`) instead
  of rolled on every step: every wait is exactly as likely as it was, but different numbers come
  off the dice, so a world from a seed is not the world that seed gave before this date. A year
  of the default world both ways over twelve seeds is in the README ("When somebody next speaks")
  — don't go back to a roll a step; it is what lets the idle, and two people in conversation, be
  passed over. Three more rules: **anything that puts a body somewhere calls `came(x, y)`** as
  well as `madeRoom` for where it left (a search out of tries is remembered until anybody there
  moves, and that is how it hears); **the page calls `advance(seconds, true)`**, its word that it
  changed nobody and reads nobody's counts — anything that writes to people between steps must
  leave the `true` off, and after an untouched advance `world.settle()` comes before reading
  `wait`, `stuck`, `routeRetry`, `talk`, `tryIn` or `sayT`; **a new door into the engine from
  outside calls `openUp()` first**, as `rule`, `order` and `set` do. `{ audit: true }` now checks
  what each memory claims (every body where it was) and searches again whatever is remembered.
  Two things 2b could not do are written into items 7 and 11 of `TODO.md`.
  **Item 3 is done (2026-11-15): the People engine is not on the page.** It runs in a worker,
  kept by `projects/world-builder/people-host.js`, and the page is sent only what it draws: a
  frame (who is in view, as typed arrays handed across), the panel being shown, who is under a
  tap, and the answer to a decision. Six rules it leaves. **The page never reads a person or the
  world** — `world` in `index.html`'s People half is only the land as it was made; anything new
  the page needs is added to what the keeper sends (`frame` or `pane` in `people-host.js`), not
  read off the engine, or it works on the page's thread and breaks in the worker. **The keeper has
  no timer and no thread of its own** (`receive`, `run`): the worker's loop, the page's fallback
  (no worker, or `?nothread`) and the tests all drive the same two doors, so do not put a
  `setTimeout` or a DOM call in it. **The worker is started from text**, the two files written
  out again from the functions they keep (`factory`; `keeperText` in the page), because a page
  opened from a folder may not load a worker from a file — so both files must stay whole inside
  their one function, with nothing they need outside it, and `test/keeper.test.mjs` writes them
  out and runs the result. **The keeper only reads, and hands time over as
  `advance(seconds, true)`**; the same test holds a world run through it, and read all the while,
  equal to the engine alone — it is how a read that left a mark was found (`urgency` from outside
  used to fix a village's hourly put-by figure early; the door puts it back — do not take that
  out). **A frame says what it cost and the page waits six times that before asking again**, and a
  frame asked for with nothing changed is answered "same": reading 20,000 people is 10 ms of the
  worker's time, so do not make the page ask every frame regardless. **People has no top**: the
  slider's `max` is only its sweep, `inputMax` (none) is the limit `clean()` uses, and the setup
  page's line under "How many people" is the world as set, made out of sight and run for three
  seconds — advice, never a block, and it says "at first" because a world's cost drifts two to
  five times over its first ten days (measured; README, "What this computer can run"). Do not
  replace it with a table of machines or a guess from `navigator.hardwareConcurrency`. The land is
  painted a pixel a square with the faction borders drawn over it as a list of edges; the old
  painter, a square at a time, was 60–280 ms a frame and is what kept a big world from being
  smooth once the engine had moved. Item 3b of `TODO.md` (2026-11-15) made a
  big world start 4 to 7 times sooner as the same world (100,000 people 102.6 → about 14 s), and
  a world run on Max is remembered in the browser so the line then says what it really held.
  World Builder items check only what they change (`TODO.md`, "Running the sim only as much as
  needed"). The speed its second sentence means is 16× (`STEADY`),
  which Ric chose ("Keep 16×") over a year an hour and over keeping up at 1×.
  **Where houses stand and how land is held, 2026-11-27** (TODO 23 and 24; README, "Where houses stand" and
  "How land is held"): a village is laid out as a street, along water, round a green, a cluster, scattered farms
  or a grid (a ring of huts for a band), read off its land and its people's custom (`layOut`), never off dice;
  a village's land is a walk over the real ground, not a disc, and a people's land outside its villages
  (`realm`) goes by stage: a range, reach with a frontier, written, surveyed (`landStage`, from what it knows and
  how it rules, never its era). Ric chose to keep neither the spiral nor the circles, so there is no "simpler"
  setting and every seed is a new world from that date. Rules it leaves: **a written or surveyed border moves
  only with a village** (taken, ceded, married, broken away) — never add drift by strength to it (Ric: "Only by
  an event"); **the page is sent `landCode`, not `owner`** (a village's id, or −(2 + people × 8 + kind)), and
  since 2026-11-28 the map does not colour land by who holds it (only the "Who holds the land" layer does), and
  borders are lines, off until switched on in the ⋯ menu — solid where settled (a village's, written or surveyed
  land), dotted where only a frontier or a range (Ric: "they shouldn't be highlights. They should be lines.
  Similar to maps"). Don't put the wash back on the plain map or turn the borders on by default.
  **Field work is done together, and friends count** (same day; README, "Working together, and friends"; Ric:
  "They are perfectly spaced apart. Why", then "They like being around friends more too"): a farmer joins a
  housemate's, a friend's or a neighbour's line and works along a row, and a friend weighs more in who somebody
  talks to, visits (to 2 km, beside them) and spends free time with. Don't send farmers back to a lone random
  spot in each square — that was the lattice.
  **Water, 2026-11-27** (README, "What the engine has, on the map"): rivers are drawn as lines as wide as
  they are (`riverW`, map only), a river over about 15 m (56 km² drained) cannot be waded ("Crossing
  water: big" is the old 300 km² line), and lakes form in 3 m hollows in wet country with ponds in wet
  ground (`pond`, fresh water to drink; "Lakes and ponds: few" is the old land). Both made every seed
  a new land; a test built on a picked seed pins `crossing: "big"` and `lakes: "few"` in its LATER list.
  **The land comes from the seed** (TODO 4a, 2026-11-15): height in metres, sea, lakes, rivers
  that run downhill, eleven kinds of ground (Ric added snow and ice), fertility and ore from the
  kind, settings for sea, rivers, forest and hills, land up to 1,000 km. Stored at 250 m a square;
  Ric wants to zoom down to a house, so finer detail is to be worked out from the seed for the
  part on screen (item 5), never stored. Since 4b (2026-11-16) nobody walks into the sea or a
  lake, rough ground is slower outside village land, a way round water is planned over the
  squares, and a journey to another piece of land is refused. **The land is drawn to be read**
  (TODO 5, 2026-11-16): Ric chose "Map colours"; each kind its own colour and marks, relief
  shading, three ranges of zoom, blocks kept and one new block a frame; houses drawn round
  villages are symbols until item 7. Since 7a (2026-11-16) people are half a metre wide by
  default (Ric: "Real size by default"), a house is a building with a real size by wealth, a
  family sleeps inside it, and the page zooms to 16,384 pixels a square (64 a metre; 4,096 until 2026-11-27) to see one house.
  **Item 7 done** (2026-11-16): houses built by the family or a paid builder; each faction's own
  land rule (families, the village, the leader; Ric: "a setting for each tribe"); paths and roads
  worn in by walking; carts owned by traders; goods by boat; boats lost.
  **Towns and cities** (TODO 8, 2026-11-17): a size a place grows into by the food brought into it;
  a setting for how settled the land starts; far out a town is one block (Ric: "Houses, then a block").
  **Materials and livings** (TODO 9, 2026-11-17): wood, stone, ore, wool, hides; cutting, quarrying,
  mining, herding, hunting weighed like fishing; firewood in the cold (settings "Materials", "Firewood").
  **Thirst** (TODO 6a, 2026-11-16, Ric: "Real, on by default"): households keep and fetch
  water, wells are dug where fresh water is over a kilometre off; "off" is exactly as before.
  **Rain, fishing, crossing** (TODO 6b to 6d, 2026-11-16): a year's rain by place, dry years,
  river flats spared; villages by water fish; big rivers only at fords and bridges, villages
  build bridges and boats, armies are stopped by water. Each its own setting; off is as before.
  **Crafters make to order** (TODO 15.5a, 2026-11-21; Ric: crafters make to order "yes", households
  using goods up "no"): a crafter sells only what villagers have ordered plus about a season's
  stock (`asked(v)`: orders + `v.used` − the shelf), the bench is worth only that, and goods are
  carried only where `canBuy` says they are asked for and can be paid. Don't go back to selling
  every batch into the store — a default year made 30,000 goods and used under 3,000, and the
  crafters burned the wood the fires needed. A person holds one order (`p.order`, `p.orderV`);
  `test/orders.test.mjs` checks a village's `wanted` is their sum.
  **Wartime gear is paid for or given** (TODO 15.5h, 2026-11-21; Ric: "Nothings free"): a soldier
  at war is armed from `v.given`, then by the treasury (`arm`), then by an order; never hand gear
  out free. **The marriage button is Ric's to command** ("I should have ultimate power"):
  `declare(f, o, "wed", a, b)` takes any grown-up of each people and the other side does not refuse
  — don't add a refusal to it; 14d's own marriages still ask. `test/wartime.test.mjs`.
  **Rivers run one way** (TODO 15.5b1, 2026-11-21): `waterRoute` is the quickest way by time, not
  squares — with the current, across it, against it — and moves eight ways, past fords and bridges
  (four ways and fords as walls made rivers impassable to boats). A boatload is `BOAT_LOADS` carts.
  `test/rivers.test.mjs`.
  **War follows what a people knows, not its era** (TODO 15.6, 2026-11-23; Ric: "technology and weaponry
  should be coorilated"): `kitOf(f)`, once a day, is the one place war reads weapons, armour, service,
  siege days, walls and the season; do not read `f.era` for war again ("By era label" keeps the old
  engine). War know-how is a second list (`WAR_TECH`) held in `WK` beside the people, because the first
  list's 32 bits are full — don't add war keys to `TECH`. **Soldiers stand in units** (15.6b): an army in
  the field is units with real officers, each soldier holding a place, only the striking ranks striking;
  a battle ends in a day. **Blasts and what is left in the ground** (`blast`, `LEFT`) only come from
  what a war did; nothing places one. **Battle is given by choice** (TODO 15.6e, 2026-11-23; Ric: "Battle by
  choice"): `giveBattle` weighs the odds once when armies meet, armies rest after a battle (`restUntil`), and
  a walled place with food is invested, not stormed. Measure soldiers, not only the people
  (`test/soldierdead.mjs`), and don't tune blows or odds toward a target — Ric decides.
  **Item 15 is finished (2026-11-23, Ric: "finish 15 … write all of them")**: 15.6f to 15.9 went in together, his
  "Ric decides" questions answered in his absence with the recommended choice and each new part a setting with
  the old way kept and fingerprinted — Land as property, Crossing another people's land, Taking a place, Where
  coins come from, How know-how moves. Rules they leave: **every coin made or lost moves `count.minted`** (silver,
  debasement, wear, hoards never dug up — `test/mint.test.mjs` adds it all up); **a new technique goes at the
  end of `TECH`, and only when its setting is on** (`coining`, `telephone`), so every other bit and every old
  world stays where it was; **fields move only through `moveField`**, which keeps `held` and the pledges in
  step; a village's bounds never shrink while it stands (`boundOf`); and the era label is read off what a
  people knows (`eraNow`) and never decides anything itself. An older test pins each new default off in its
  `LATER` list; a new part adds its key there. **15.6h and 15.10 closed item 15 the same day**: who dies at
  villages was measured (`test/villagedead.mjs`, counting only) and a lone soldier no longer chases an enemy into
  its own fields ("Chasing an enemy home"); it did not lower the deaths. 15.6i ("Coming to a place") makes an
  army camp outside a place and go in together; an army marches like that only about once a world-year, so it
  hardly moved them either — most soldiers who reach an enemy place come with a raid. **Don't tune either to
  make the number fall.** Coins no longer pile up with soldiers ("Soldiers' pay", "The village store", "The
  penniless"): what the army feeds a soldier is stopped from the pay, soldiers spend at their own village's till,
  the hungry get alms and loans. **Every coin still moves only from hand to hand** — a loan, alms, a stoppage or a
  drink adds and removes nothing, so `test/mint.test.mjs`'s sum still holds; keep it so. The spending shares are
  guesses, written as such in the README; measure over decades (`test/gini.mjs`) before changing one.
  **The log says why** (Ric, 2026-11-23): `note()` takes a seventh argument, the numbers a decision was made on,
  shown under it on the News tab. Write it from the values the decision actually used, where it is made, and
  never read it back: it reports, and `test/why.test.mjs` holds the world unchanged by it.
  **What faith does** (TODO 15.11i to m, 2026-11-23; Ric: "do 15.11 the stars"): heaven's favour, prophets,
  blaming a neighbour, faith and children, trust in trade — five settings under Minds, each off the old world
  exactly (`test/faithdoes.test.mjs`; their keys are in every older test's `LATER` list). Rules they leave: **a
  prophet and a hunt come only out of `hardTimes`** (a place's `trouble`, a real famine, sickness or drought) —
  never place one or put one on a timer; **what faith holds against a ruler is taken off loyalty after the clamp**
  (`against` in `reflect`), or a content life hides it; a movement founds a people only through the breakaway
  that exists (`secede`), never by a rule of its own; and the research behind them was not read this session —
  the README says so, and the numbers are guesses to be checked, not tuned toward anything.
  **Each one's own dice** (TODO 15.12a, 2026-11-24; Ric chose "New only", so every seed is a new world from that
  date): a draw is a hash of the seed, who decides (`ACT`), the step and the draw's place, not the next number off one
  stream. **Anything new that runs a person's, village's or people's turn sets `ACT` (`as(p.dc)`, `as(v.dc)`); a loop
  over many people draws each with `Rp(p)`**, or one person's extra draw moves strangers' dice again
  (`test/dice.test.mjs`). **A person is at V8's edge**: four more fields made every step 70% slower. New per-person
  state goes in `p.lf` (or an object of its own), never as a new field of the person.
  **Item 15 is done, all of it** (2026-11-24, Ric: "finnish all of 15"): 15.11a to h and n to z (faith, deeper) and
  15.12b to e (lives with a history), each a setting on by default and off the old world exactly; their keys are in
  every older test's `LATER` list, and a new part adds its own there. The links of why things happened (`because`,
  `chainNote`) only report — never read one in a decision. The research for 15.11 and 15.12 was not read that
  session; the README says so, and reading it is item 15.13, with what was left out.
  **Item 16 is done: ruins, scavenging, grinding and baking** (2026-11-24, Ric: "finnish all of 16"). Rules it
  leaves: **the unit is the building** (Ric) — a building wears only while nobody lives or works in it (`h.left`,
  `stageOf`), so never add upkeep hours to a lived-in place; **nothing is ever put in a ruin** — what is there is what
  was, less what rotted (`ROT_DAY`) and what was taken, and the test fails if a ruin's worth ever rises; **no stone
  robbing** (Ric: "no") — scavengers never take stone; **a grudge over a ruin comes only from seeing or being told**
  (`lootedFrom`, the news kind `scavenged`), never from the taking itself; and **a wall no longer falls in peace**
  while its place is lived in. Four settings, each off the old world exactly; their keys are in every older test's
  `LATER` list. What was left is TODO 16b.
  **Item 16c's five bug fixes (2026-11-24)**: caravans resolve water landings to dry ground before
  `jump`; a new village's empty counter starts at zero and waits for living home assignments or
  returning refugees (founders' `home` changes before they walk, and the census counts that);
  bread tolls charge once per dwelling; battle choice receives the enemy centre divided only once;
  and ritual deaths have an initialized `sacrifice` counter. `test/ruins.test.mjs --bugs` exercises
  all five, alongside that suite's ordinary checks. These fixes can change a seed's world; do not
  restore the bugs to match an old fingerprint.
  **A raid takes and goes** (TODO 15.6d, 2026-11-23; Ric: "whatever is realsistiic"): a band goes only where
  it outnumbers what holds a place, breaks off when met, and its people going home (`LEAVING`) fight
  nobody; don't send bands on a timer again or let them stand at a village. `v.held` is the food the
  village's people hold — the garrison count is `v.garrisonNow`; reusing `held` changed every world.
  **Parole, deserters and the unfree are kept beside the people** (`PAROLE`, `DESERTED`; 15.5u), and
  what happens to a deserter or an unfree person is the leader's call, not a fixed rule.
  **People equipment uses real goods** (2026-11-12 continuation): work tools, trade packs,
  weapons and shields live in each person's `gear`. Village outfitting buys/consumes goods,
  repairs pay for worn material, and gear helps only while suitable and unbroken. The renderer
  reads that ownership; never draw a weapon solely because somebody is a soldier. Harvest,
  production, cargo capacity and damage use the same equipped-state checks as inspection.
  `projects/world-builder/test/equipment.test.mjs` runs in the quick checks. The nearest README
  records costs, effects, wear and salvage; detailed production chains remain future work.
  **A day at 1× is five minutes since 2026-11-14** (Ric: "generations take hours even at
  1500x … what if instead of 20 minute day it was a 5 minute day"); a square of the map is 250 m
  and people walk 4.5 km/h. Step-counted timers are converted by `TK` in `people.js`, and long
  strides are taken in checked pieces. What follows is the history of the twenty-minute day.
  **People playback changed on 2026-11-12:** Ric: "1x should be a 20 minute day", "the
  people should move slower", and "they shouldnt" walk inside each other. `advance(seconds)`
  uses five activity ticks per second at 1×, with hourly needs/aging updates and 365 days per
  year. `step(hours)` delegates to that same engine, not a shortened annual economy. A food unit
  is an adult-day ration; child needs grow with age and households share food. This followed
  Ric's "closer to how food works in real life" on 2026-11-12. The README records the simplified
  nutrition, sixty-day crop-stock replenishment and all cadences. Never restore the old 200-tick
  year or eight-actions-per-demographic-update experiment: its numbers do not describe this
  economy. `test/time-food.test.mjs` checks same-world parity through frames, hours and batches,
  plus food/age/store/household behavior. Routine simulations run seven actual days per preset;
  old generation-scale experiments remain explicit `--generations` work and are not a claim of
  validated long-term balance. Plain role/activity labels, harvesting patches and conversation
  links explain what is happening; a spatial hash keeps bodies 0.42 tiles apart.
  **People use boxes** (2026-11-14, Ric: "people can be boxes"), including the miniature;
  children stay smaller, and gear, colour views and leader rings remain. **That is changing to
  circles** (2026-11-26, Ric: "the people let's change to circles"), with the whole close-in
  symbol set — buildings, animals, carts, cars, planes, the land — redrawn straight from above
  (Ric: "Straight top down"). The draft and its rules are `docs/mockups/world-builder/symbols.html`;
  people are drawn as circles since 2026-11-27, and the rest of the set waits on Ric approving it
  (TODO 22). Everything the engine has a place for is on the map (README, "What the engine has, on
  the map"); what a person carries is read through `mapLook`, which reads a people's kit as last
  worked out and never works it out fresh — keep it that way, or watching changes the world. Ric also found people
  "get stuck at vilages": stalled walkers now use bounded half-tile A* routes around bodies.
  Local tasks retain nearby arrival within 2.5 tiles after repeated failed routes; eating and
  outfitting also require proximity to home. Never finish distant travel at somebody’s feet;
  an enclosed courier still needs a real opening.
  Fed traders can choose to check another safe market without cargo when prices offer no
  profitable load. This competes with needs in `choose()`; preserve the newer decisions, homes,
  work durations and migration rather than restoring the fixed job loops. Prospecting creates
  no cargo or profit. Buying a load requires reaching its source; shared-store carriers remain
  within their faction, and hostile/abandoned markets are excluded. The README records limits;
  `projects/world-builder/test/travel.test.mjs` runs in the quick checks. Destination names are
  grouped into stable categories by `test/day.mjs` so names do not distort day measurements.
