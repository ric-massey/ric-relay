# Rules for AI assistants: KONDRITE (and the simulation-numbers rule OFFRAMP shares)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

- **The games play without signing in** (2026-11-12). KONDRITE's door used to stand in
  front of Survey and the machines, on the plan's argument that "every board needs a name
  to put on it" (`archive/SIMULATIONS.md`, step 3). That is true of the **witnessed**
  board and of nothing else — single player's boards are the made-up ones, generated per
  station, and a guest has those like anybody else. What the door actually did was make a
  stranger's first click an email box, in a game nobody has heard of, reached from a link
  somebody shared. `playSurvey()` goes straight in now; **`openLobby` keeps the door**,
  because that is where the real board is. `test/door.js` section 3 holds both halves and
  says so — the two checks are each other's control. The Arcade's copy promised "no
  sign-in" three times while the game it leads with asked for one; that promise is now
  true, and it is made in the hero where it is needed rather than only in the beta
  section, where it read as a contrast with KONDRITE.

- **`plays.js` only looks.** It counts flights and matches for `/admin`'s Games tab from the globals the
  chapters share (`worker/README.md`, "Inside the games"). It is not a chapter and writes to none of them.

- **A simulation's numbers are one machine's.** kondrite's front page and
  offramp's traffic fly identically on an arm64 Mac and an x86_64 runner for the
  first two minutes — same events, same tally — and have diverged by the
  ninetieth, because a one-ulp difference in a transcendental compounds over
  300,000 frames. Ric's Mac said the front page's longest silence was 11.5s
  against a 12s limit; a runner flying the same code said 14.3s. Both were true.
  So those suites live in `simulations.yml`, run when their game changes rather
  than on every push, and **a threshold that goes red on the other machine is
  fixed by putting slack in the game or flying several seeds — never by nudging
  the constant until it passes**, which throws the finding away. That rule was
  written and then not followed for a while: the nightly job stayed red until
  2026-09-24, when the 14.3s turned out to be a stale brawl the tally could not
  see and a pilot thrashing at its brake threshold on every slingshot approach.
  `attract.js` now has a dead-air clock (`DEAD_AIR`) that reads the same counters
  the test does, and the test flies three seeds and judges the worst; the 12 did
  not move. **`kondrite/game/` is the game, in forty-five chapters.** It was the
  inline script at the foot of `index.html` — twenty-eight thousand lines in one
  HTML file — and came out the same day, first as one file byte for byte and then
  cut along its section markers. The chapters are classic scripts sharing the
  page's global scope, so **the `<script>` order in `index.html` is the program**:
  a function called at load time must be declared in the same chapter or an
  earlier one, because hoisting stops at the file. Read "Where it lives" in
  `kondrite/README.md` before adding one. `test/smoke.js` refuses any
  inline script on that page, holds the folder to the page and the page to the
  order, and runs in the quick lane so a chapter that does not parse is caught on
  the push, not the nightly. **Its recorded sounds and music are files
  dropped into `sounds/sfx/` and `sounds/music/`** (Ric, 2026-11-29: "build it so
  i can drop files in"), listed into `sounds/sounds.js` by
  `node kondrite/sounds/scan.mjs` — never edit that list by hand, and
  `test/sound-files.js` goes red if a file was dropped in without it. Each file
  gets a source and licence in `sounds/CREDITS.md` before it is pushed;
  `sounds/README.md` has the names, and **`sounds/DIRECTION.md` is what it should sound like** — Ric's own calls first (fight music only for war, bosses and being hunted; near death is an alarm; new sounds are recordings people made, never synthesised, and everybody is in `credits.html`; one sound per ship's gun), then the sound brief he gave — so read it before choosing or wiring any sound. **The living world (`game/living.js`) is the
  political simulation over the war** — LIVING-WORLD.md's first version, and the
  rule Ric set for it is that the player-facing side is visual: a wordless strip
  in flight, bars and a triangle on its own SECTOR page, glyphs on the chart, one
  headline on docking. Don't add a page of prose to it; add a mark. **Big news
  and messages go to the TRANSMISSIONS page** (the COMMS tab, `game/comms.js`;
  Ric, 2026-11-13: "you have to go to that page to see the information") — never
  onto the flight screen, which shows only a count that something is waiting.
  **Jobs are at some stations, never at home** (`game/jobs.js`; Ric, 2026-11-30:
  "those are all really good jobs. but you cant get them everywhere"): each board
  deals in one of seven kinds and shows one or two. Every job is something really
  there — never invent one to have something to show — and none leads to another
  ("i dont want a main story"). README, "Jobs" and "Transmissions".
  **There is no crafting, home sells no parts, and other stations sell about two**
  (same day, "remove crafting.. please"). What is on a shelf is `stationParts`, a
  function of where the station is; the TOW RIG is on all but home's. The MK2 is
  found past 160,000 units (`from`), and nothing findable is nearer. Don't put
  the bench, a home shelf or a near MK2 back. README, "Find and buy".
  **Each station part also teaches its room** (2026-11-13): the spar lights
  the hangar, the coil the mouth, and the plate the dock; `LESSONS` in
  `game/factions.js` keeps one first-use errand per part on MISSIONS until
  the action completes. `test/lessons.js` runs through the Kondrite test glob
  in `.github/checks.mjs`'s slow lane.
  **Two leads are picked up during the opening** (`game/leads.js`, Ric
  2026-11-14): each points at a landmark that already exists and is shown only
  as a bearing from home — never give a lead a distance or a position, and
  never make a place for one to point at.
  **A ship you saved keeps a record** (2026-11-14, README "Encounters that
  continue"): where it trades and whether it was lost are read off the real
  freighter — never schedule a friend's death, invent its errand, or add a
  count of meetings to WHO KNOWS YOU.
  The news reports the record and never creates an event.
  **Every pilot reads the wells in every state, a fight included** (2026-11-29,
  Ric: bosses flew "into suns and black holes too easily"): `wellSense` in
  `game/pilots.js`, and a ship's drive can now take off its gravity drift. Don't
  put back the old rule that an angry or fleeing ship gets no dodge — that is
  what fed the bosses to the stars. Under SILENT RUNNING ships fly as if you are
  not there and your hull is dim yellow (README, "Pilots read the wells"). §28 is in too — leaders who
  face an election every forty-five turns and fall when a power collapses, three
  laws that each change something the player can feel (letters of marque put
  raiders in a power's heartland, a closed border is a tariff at its stations,
  conscription grows the fleet and eats the calm), and a price on any raider that
  gets away from you in held sky, paid on the kill. **Civil war is never
  scripted** — Ric: "it needs to be able to happen through the collectives of
  the people. Nothing forced or faked." Provinces have a loyalty moved only by
  what happens to them; under the line with no guns over them they stop paying;
  neighbours that stop together are a cause; a cause nobody brings back holds
  its own sky as a fourth flag. Don't add a function that starts a civil war,
  and don't tune the numbers until one shows up: measured over twenty seeds and
  twenty hours of play each, one sector seceded, and that is the point. Every threshold in it was measured, not guessed:
  the comments say what the number was before and what it did. `test/living.js`
  runs it without a player for four hundred turns.
