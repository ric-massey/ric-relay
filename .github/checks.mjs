/* EVERY CHECK IN THE REPO, IN ONE COMMAND
   ────────────────────────────────────────────────────────────────────────────
   There were 43 test files in here and nothing that ran them. That is not a
   test suite, it is a collection of scripts that used to pass — and on
   2026-09-23 three live bugs in the entertainment write path were found by
   hand, in code that had tests either side of the hole.

       node .github/checks.mjs            the quick ones — seconds
       node .github/checks.mjs --slow     and the simulations — about ten minutes
       node .github/checks.mjs --only movie
       node .github/checks.mjs --jobs 1   one suite at a time, as it was

   Suites run side by side, one per core the machine offers (2026-11-23, Ric:
   "we cant speed up those tests at all?"): one at a time, the quick lane had
   grown to about 45 minutes, nearly all of it World Builder's simulations,
   each using one core while the rest sat idle. Every suite is its own
   process, so they cannot share memory; what is printed is still in this
   file's order, each suite as soon as it and everything above it is done.
   A suite that only fails beside others is a real bug in that suite (a shared
   file, a port, a clock), not a reason to go back to --jobs 1.

   Everything here runs with nothing installed: plain node, plus python3 for
   the halves of things that are written in Python. The one test left out is
   kondrite's browser.js, which drives a real Chromium through Playwright; it
   is run from its own directory (npm run setup, then npm run browser).

   .github/workflows/checks.yml runs this on every push. If you add a test,
   add it here, or it joins the pile that used to pass. */

import { spawn, execSync } from 'node:child_process';
import { availableParallelism } from 'node:os';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { readdirSync } from 'node:fs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const glob = (dir, ends) => readdirSync(join(ROOT, dir))
  .filter(f => f.endsWith(ends)).sort().map(f => join(dir, f));

/* `slow` is measured, not guessed: the traffic simulation alone is seven
   minutes, because what it asserts — a lane gradient, a lorry share — cannot
   be observed in less. Worth running, not worth waiting for on every save.

   They are also the only ones here that are deterministic on one machine and
   not across two: an arm64 Mac and an x86_64 runner fly kondrite's front page
   identically for two minutes and differently by the ninetieth, because a
   one-ulp difference in a transcendental compounds over 300,000 frames. A
   threshold with a few percent of headroom will go red on the other machine
   eventually, and the answer to that is slack in the thing being measured, not
   a constant nudged until it passes. See .github/workflows/simulations.yml. */
const SUITES = [
  /* First, because a page that does not parse is the one failure that takes
     a whole room down and that no other suite here would ever see. */
  ['every inline script parses', ['.github/test/inline-scripts.mjs']],
  ['the front door lists every room, and only real ones', ['.github/test/frontdoor.mjs']],
  /* The root AGENTS.md loads into every session: it stays under 32 KB and its
     index of per-area rules files points at files that exist. */
  ['the root AGENTS.md stays small, and its rules files exist', ['.github/test/agents-size.mjs']],
  /* The terminal's search: ranking on the real data, every result's link,
     and pages.js current with the pages it lists. */
  ['the terminal search', ['.github/test/terminal-search.mjs']],
  /* The terminal's shell: `help`, Tab completion and the command table are
     three hand-kept lists, held to each other here; and the phone and
     front-door fixes of 2026-11-10 stay in. */
  ['the terminal shell', ['.github/test/terminal-shell.mjs']],
  /* The `coffee` egg: fills to three quarters in the time its stream pours,
     drains five seconds later; the terminal and the front door both pour it. */
  ['the coffee egg', ['.github/test/coffee.mjs']],
  ['coffee3 physical units and command wiring', ['.github/test/coffee3.mjs']],
  /* The Physics Sandbox was World Builder's physics half until 2026-11-25. Its
     settings, presets and conservation checks are seconds, so they run here. */
  ['physics-sandbox settings, presets and conservation', ['projects/physics-sandbox/test/physics.test.mjs']],
  ['catacombs: nobody walks through stone, four floors, the end can be reached', ['projects/catacombs/test/walk.test.mjs']],
  ['catacombs page: dying, searchable Crown slot, papers in the notebook, the pack Use / Drop / Inspect list, the pack and searching polish, the pack drawn as a pack, cached named maps, and changed controls', ['projects/catacombs/test/page.test.mjs']],
  ['catacombs recorded sound, listening room and playback lifecycle', ['projects/catacombs/test/sounds.test.mjs']],
  ['catacombs voices: who hears whom how loud, who offers, voice off, the microphone, and never a write to the world', ['projects/catacombs/test/voice.test.mjs']],
  ['catacombs: old paper, clean going in and fully dirty at three hours down, marks only ever added', ['projects/catacombs/test/aged.test.mjs']],
  ['catacombs: the Cata Guide has a page for every line of GUIDE but the monsters switched off', ['projects/catacombs/test/guide.test.mjs']],
  ['catacombs multiplayer: a saved world goes on exactly as the original', ['projects/catacombs/test/save.test.mjs']],
  ['catacombs multiplayer: the same maths on a computer and a phone (no engine trig, no **, no sorting by dice)', ['projects/catacombs/test/dmath.test.mjs']],
  ['catacombs: the ground dug in a worker is the ground the game digs, and changes nothing', ['projects/catacombs/test/digger.test.mjs']],
  ['catacombs multiplayer: a host and two guests keep one world', ['projects/catacombs/test/multi.test.mjs']],
  ['catacombs weapons: the same damage a second, fists, the sledgehammer, guns, and rounds before a gun', ['projects/catacombs/test/weapons.test.mjs']],
  ['catacombs monsters: who can be hurt, how much each takes, and what the rest do instead', ['projects/catacombs/test/monsters.test.mjs']],
  ['catacombs HORROR-2: a director for each player, the third man and the Court of Miracles, to their endings and through a save', ['projects/catacombs/test/director.test.mjs']],
  ['catacombs floor arrivals: five-minute Borrowed and red one, personal timers and saved games', ['projects/catacombs/test/arrivals.test.mjs']],
  ["catacombs: the King's Crown: manual slot loot, two open items, cipher key, the plaque's stones, II and chest room, the crawl to the cellar, puzzles and shared saves", ['projects/catacombs/test/crown.test.mjs']],
  ['physics-sandbox breakup keeps its books', ['projects/physics-sandbox/test/breakup.test.mjs']],
  ['physics-sandbox shape and sequence', ['projects/physics-sandbox/test/shape.test.mjs']],
  ['physics-sandbox chemistry', ['projects/physics-sandbox/test/chemistry.test.mjs']],
  ['physics-sandbox lab', ['projects/physics-sandbox/test/lab.test.mjs']],
  ['the entertainment write path', ['projects/entertainment/test/write-path.mjs']],
  /* The finder's filters against the Worker's /tmdb/discover whitelist. */
  ['the entertainment finder', ['projects/entertainment/test/finder.mjs']],
  ['the worker (training-log)', ['worker/test.mjs']],
  ['the arcade game rules', ['projects/arcade/test/engine.test.cjs', 'projects/arcade/test/pages.test.cjs']],
  ['the arcade shared scoreboards', ['worker/arcade.test.mjs']],
  ['the media location scrub', ['.github/test/scrub-media.mjs']],
  ['nothing tracked is ignored', ['.github/test/tracked-ignored.mjs']],
  ['the visitor counter', ['worker/visitors.test.mjs']],
  /* Not live.mjs: that one asks the real ClinicalTrials.gov, so it runs in
     its own lane (.github/workflows/studies-live.yml), not here. */
  ['the psyche studies client', ['projects/psyche/test/trials.test.mjs', 'projects/psyche/test/watch-policy.test.mjs']],
  /* Not live.mjs: that asks the real NWS and Open-Meteo, in its own lane
     (.github/workflows/weather-live.yml). wx.test.mjs also holds the
     Worker's /wx route to every request the page makes. */
  ['the weather client', ['projects/weather/test/wx.test.mjs', 'projects/weather/test/astro.test.mjs', 'projects/weather/test/sounding.test.mjs', 'projects/weather/test/verify.test.mjs', 'projects/weather/test/nowcast.test.mjs', 'projects/weather/test/decoders.test.mjs', 'projects/weather/test/workstation.test.mjs', 'projects/weather/test/palettes.test.mjs', 'projects/weather/test/terrain.test.mjs', 'projects/weather/test/route.test.mjs', 'projects/weather/test/watches.test.mjs', 'projects/weather/test/reanalysis.test.mjs', 'projects/weather/test/colormaps.test.mjs', 'projects/weather/test/radar3d.test.mjs', 'projects/weather/test/operational.test.mjs']],
  ['the garmin puller', ['projects/training/garmin/test.mjs']],
  ["orrin's server", ['projects/orrin/server/test.mjs']],
  ["orrin's progress notes", ['.github/test/orrin-updates.mjs']],
  /* Quick, and here rather than in the slow lane below because it is what
     parses game.js: the game moved out of index.html on 2026-09-24, so the
     inline-scripts suite above no longer sees it, and a game that does not
     parse should not wait for the nightly simulations to be found. */
  ['kondrite parses and is wired up', ['projects/kondrite/test/smoke.js']],
  /* Sounds and music are files dropped into a folder and listed by a script;
     a file dropped in without running it would never play. */
  ['kondrite sound files are listed', ['projects/kondrite/test/sound-files.js']],
  ['the two climbing parsers agree', ['projects/climbing/test/parse-parity.js']],
  /* The bomb timer and the packed replay tracks are each written twice, in
     cs.html and in Python; this replays every committed match through both. */
  ['the CS page and its scripts agree', ['projects/cs/test/parity.mjs']],
  /* The live feed's last round arrives as game over with no winner named. */
  ['the CS live feed keeps every round', ['projects/cs/test/gsi.mjs']],
  ['atlas', glob('atlas/test', '.test.mjs')],
  /* ricmassey.com/admin: the site-admin function holds the service key, and
     KONDRITE's admin.sql reads every player's email, so this holds both to
     their admin checks and runs the page against hostile names. */
  ['the admin site', ['admin/test/admin.test.mjs']],
  /* auth-security is also what keeps the real database key off the website. */
  ['hermiscus (dads-race)', glob('projects/dads-race/tests', '.test.cjs')],
  ['kondrite', glob('projects/kondrite/test', '.js')
    /* browser.js is the Playwright one; smoke.js ran above; page.js is the
       harnesses' shared loader, not a test. */
    /* traffic-trace.js is a tool, not a suite: it prints hashes to compare
       before and after a refactor and asserts nothing, so running it here
       would be four minutes of proving nothing. */
    .filter(f => !/(browser|smoke|page|traffic-trace|sound-files)\.js$/.test(f)), 'slow'],
  /* corridor.js is the only check of the whole I-40 corridor and set a failing
     exit code that nothing read (bug sweep A6-3). harness.js, i40.js and map.js
     in the same folder are helpers, not suites. */
  ['offramp', [...glob('projects/offramp/test', '.test.js'), 'projects/offramp/test/corridor.js'], 'slow'],
  /* The universe Lab's pre-flight: the torus seam, the books asserted through
     a run, five seeds and five constant changes. About 30 seconds, so slow
     lane (Ric, 2026-11-06: "Sure").

     world-check.mjs is the World's, seventeen checks (eleven until
     2026-11-09, when the World got its collisions, its wall, an exact resume
     and a lit edge, and Checks 12 to 17 with them). Law 1's two exchanges move
     momentum between neighbours without anything travelling, which is the
     operation that can conserve momentum perfectly while quietly creating or
     destroying energy — that failure cost 34,864 units in the Lab (README item
     28) with no error and nothing visibly wrong. Check 11 watches the World's
     EDGE, added 2026-11-08: light leaves through it and matter does not, and
     "it radiated away" has to be distinguishable from "it vanished", which is
     the same class of bug one level out. */
  ['universe', ['projects/universe/lab-check.mjs', 'projects/universe/world-check.mjs'], 'slow'],
  /* One clock through frames/hours/batches, plus daily food and lifecycle boundaries. */
  ['world-builder time and food', ['projects/world-builder/test/time-food.test.mjs']],
  ['world-builder equipment', ['projects/world-builder/test/equipment.test.mjs']],
  ['world-builder travel', ['projects/world-builder/test/travel.test.mjs']],
  /* Actual effects and a held transcript that survives rolling history. */
  ['world-builder conversations', ['projects/world-builder/test/conversations.test.mjs']],
  /* A setting has to be something you can feel. The hash check in the slow lane
     only proves a setting changed *something*; this one measures how much of an
     adult's day it moves, and pins the shape of a day that made it possible. */
  ['world-builder decisions', ['projects/world-builder/test/decisions.test.mjs']],
  // Ruling a faction, live settings and grain trade: decisions do what they say, are felt, conserve coins.
  ['world-builder rule and grain', ['projects/world-builder/test/rule.test.mjs']],
  ['world-builder risings', ['projects/world-builder/test/risings.test.mjs']],   // 2026-11-28, about a minute
  // War has to be fed: rations, resupply at home, slow raising, the wounded go home.
  ['world-builder war', ['projects/world-builder/test/war.test.mjs']],
  // Settings mean what they say: coins, inherited natures, land-fed villages, leaders' armies, revolutions.
  ['world-builder settings sense', ['projects/world-builder/test/settings-sense.test.mjs']],
  /* The walking short cuts (a blocked step remembered, a failed way round
     remembered, a crowd placed with a finer map) may only be faster: the same
     engine with them switched off has to give the identical world. Run both
     ways on this machine rather than against a stored answer, because a
     simulation's numbers are one machine's. */
  ['world-builder walking is the same world', ['projects/world-builder/test/walking.test.mjs']],
  /* Land from the seed (TODO 4a): the seed's alone, water downhill to the sea,
     a lake or the edge, settings that mean what they say, nobody in the water. */
  ['world-builder land from the seed', ['projects/world-builder/test/land.test.mjs']],
  /* Houses as buildings and people at their real size (TODO 7a). */
  ['world-builder houses', ['projects/world-builder/test/houses.test.mjs']],
  ['world-builder village layouts', ['projects/world-builder/test/layout.test.mjs']],   // TODO 23
  ['world-builder how land is held', ['projects/world-builder/test/landheld.test.mjs']],   // TODO 24
  /* Water to drink (TODO 6a): off is off, fetching, wells, three days without. */
  ['world-builder water', ['projects/world-builder/test/water.test.mjs']],
  ['world-builder rain and fishing', ['projects/world-builder/test/rain.test.mjs']],
  ['world-builder crossing', ['projects/world-builder/test/crossing.test.mjs']],
  ['world-builder fields', ['projects/world-builder/test/fields.test.mjs']],
  ['world-builder roads', ['projects/world-builder/test/roads.test.mjs']],
  ['world-builder towns', ['projects/world-builder/test/towns.test.mjs']],
  ['world-builder materials', ['projects/world-builder/test/materials.test.mjs']],
  ['world-builder traits', ['projects/world-builder/test/traits.test.mjs']],
  ['world-builder mind', ['projects/world-builder/test/mind.test.mjs']],
  ['world-builder talk', ['projects/world-builder/test/talk.test.mjs']],
  // About a minute: three worlds of 80 to 210 days, acting on news of sickness and famine (TODO 12b).
  ['world-builder heard', ['projects/world-builder/test/heard.test.mjs'], 'slow'],
  ['world-builder treaties', ['projects/world-builder/test/treaties.test.mjs']],   // TODO 14d
  ['world-builder ways', ['projects/world-builder/test/ways.test.mjs']],   // TODO 15a
  ['world-builder land updates', ['projects/world-builder/test/land-updates.test.mjs']],   // TODO 15.25
  ['world-builder made to order', ['projects/world-builder/test/orders.test.mjs']],   // TODO 15.5a
  ['world-builder wartime gear and the marriage button', ['projects/world-builder/test/wartime.test.mjs']],   // TODO 15.5h
  ['world-builder rivers and boats', ['projects/world-builder/test/rivers.test.mjs']],   // TODO 15.5b1
  ['world-builder grain', ['projects/world-builder/test/grain.test.mjs']],   // TODO 15.5b2, about a minute
  ['world-builder treasury', ['projects/world-builder/test/treasury.test.mjs']],   // TODO 15.5t, about a minute
  ['world-builder food riots', ['projects/world-builder/test/riots.test.mjs']],   // TODO 15.5b3, under a minute
  ['world-builder bandits', ['projects/world-builder/test/bandits.test.mjs']],   // TODO 15.5b4, under a minute
  ['world-builder dirt in towns', ['projects/world-builder/test/dirt.test.mjs']],   // TODO 15.5r, under a minute and a half
  ['world-builder wounds and old age', ['projects/world-builder/test/health.test.mjs']],   // TODO 15.5e, about two minutes
  ['world-builder men and women', ['projects/world-builder/test/sexes.test.mjs']],   // TODO 15.5l, about two minutes
  ['world-builder babies and mothers', ['projects/world-builder/test/infancy.test.mjs']],   // TODO 15.5k, about two minutes
  ['world-builder children working', ['projects/world-builder/test/childwork.test.mjs']],   // TODO 15.5m, about a minute
  ['world-builder work in the house', ['projects/world-builder/test/housework.test.mjs']],   // TODO 15.5n, about two minutes
  ['world-builder land that changes', ['projects/world-builder/test/landchange.test.mjs']],   // TODO 15.5d, about two minutes
  ['world-builder animals that work', ['projects/world-builder/test/beasts.test.mjs']],   // TODO 15.5o, under a minute
  ['world-builder irrigation', ['projects/world-builder/test/irrigation.test.mjs']],   // TODO 15.5p, about two minutes
  ['world-builder climate', ['projects/world-builder/test/climate.test.mjs']],   // TODO 15.5q, seconds
  ['world-builder sleep', ['projects/world-builder/test/sleep.test.mjs']],   // TODO 15.5s, seconds
  ['world-builder household firewood', ['projects/world-builder/test/hearth.test.mjs']],   // TODO 15.5f, under a minute
  ['world-builder news of plenty', ['projects/world-builder/test/plenty.test.mjs']],   // TODO 15.5g, under a minute
  ['world-builder small land and its edge', ['projects/world-builder/test/smallland.test.mjs']],   // TODO 15.5c, under a minute
  ['world-builder government', ['projects/world-builder/test/government.test.mjs']],   // TODO 15c, under a minute
  ['world-builder faith', ['projects/world-builder/test/faith.test.mjs']],   // TODO 15g, under a minute
  ['world-builder marriage', ['projects/world-builder/test/marriage.test.mjs']],   // TODO 15b, under a minute
  ['world-builder know-how', ['projects/world-builder/test/knowhow.test.mjs']],   // TODO 15e, under a minute
  ['world-builder work and workplaces', ['projects/world-builder/test/works.test.mjs']],   // TODO 15f, under a minute
  ['world-builder armies', ['projects/world-builder/test/armies.test.mjs']],   // TODO 15h, about a minute
  ['world-builder people on the road and in camps', ['projects/world-builder/test/roaming.test.mjs']],   // TODO 15i, under a minute
  ['world-builder eras', ['projects/world-builder/test/eras.test.mjs']],   // TODO 15d, under a minute
  ['world-builder soldiers on campaign', ['projects/world-builder/test/campaign.test.mjs']],   // TODO 15j, under a minute
  ['world-builder caravans', ['projects/world-builder/test/caravans.test.mjs']],   // TODO 15l
  ['world-builder sickness in armies', ['projects/world-builder/test/armysick.test.mjs']],   // TODO 15m
  ['world-builder bows, armour and chariots', ['projects/world-builder/test/oldarms.test.mjs']],   // TODO 15n
  ['world-builder generals', ['projects/world-builder/test/generals.test.mjs']],   // TODO 15o
  ['world-builder siegecraft and service', ['projects/world-builder/test/siege.test.mjs']],   // TODO 15p
  ['world-builder prisoners, mutiny and war loans', ['projects/world-builder/test/spoils.test.mjs']],   // TODO 15q
  ['world-builder wounds, small wars and the sea', ['projects/world-builder/test/smallwar.test.mjs']],   // TODO 15r
  ['world-builder working harder at war', ['projects/world-builder/test/homefront.test.mjs']],   // TODO 15.5i1
  ['world-builder quarrels between villages', ['projects/world-builder/test/feuds.test.mjs']],   // TODO 15.5i2
  ['world-builder roads built on purpose', ['projects/world-builder/test/roadwork.test.mjs']],   // TODO 15.5i3
  ['world-builder fishing boats and road bridges', ['projects/world-builder/test/waterwork.test.mjs']],   // TODO 15.5i4
  ['world-builder armies that meet', ['projects/world-builder/test/meeting.test.mjs']],   // 2026-11-22
  ['world-builder armies spread out', ['projects/world-builder/test/dispersion.test.mjs']],   // 2026-11-22
  ['world-builder parole, deserters and the books', ['projects/world-builder/test/warbooks.test.mjs']],   // TODO 15.5u
  ['world-builder war by what a people knows', ['projects/world-builder/test/warknow.test.mjs']],   // TODO 15.6
  ['world-builder where soldiers stand', ['projects/world-builder/test/formations.test.mjs']],   // TODO 15.6b, about a minute
  ['world-builder tanks and aircraft', ['projects/world-builder/test/machines.test.mjs']],   // TODO 15.6c
  ['world-builder raids', ['projects/world-builder/test/raids.test.mjs']],   // TODO 15.6d
  ['world-builder battle by choice', ['projects/world-builder/test/battle.test.mjs']],   // TODO 15.6e, about a minute
  ['world-builder land as property', ['projects/world-builder/test/property.test.mjs']],   // TODO 15.7, under a minute
  ['world-builder leave to cross', ['projects/world-builder/test/passage.test.mjs']],   // TODO 15.6f, under a minute
  ['world-builder taking a place', ['projects/world-builder/test/taking.test.mjs']],   // TODO 15.6g, under a minute
  ['world-builder where money comes from', ['projects/world-builder/test/mint.test.mjs']],   // TODO 15.8, under a minute
  ['world-builder how technology moves', ['projects/world-builder/test/tech.test.mjs']],   // TODO 15.9, under a minute
  ['world-builder chasing an enemy home', ['projects/world-builder/test/pursuit.test.mjs']],   // TODO 15.6h, under a minute
  ['world-builder coming to a place', ['projects/world-builder/test/column.test.mjs']],   // TODO 15.6i, under a minute
  ['world-builder where coins go', ['projects/world-builder/test/coins.test.mjs']],   // TODO 15.10, about two minutes
  ['world-builder why things happen', ['projects/world-builder/test/why.test.mjs']],   // the log's reasons, about a minute
  ['world-builder what faith does', ['projects/world-builder/test/faithdoes.test.mjs']],   // TODO 15.11i to m, under a minute
  ['world-builder own dice', ['projects/world-builder/test/dice.test.mjs']],   // TODO 15.12a, seconds
  ['world-builder faith, deeper', ['projects/world-builder/test/faithdeep.test.mjs']],   // TODO 15.11b to z, a few minutes
  ['world-builder lives with a history', ['projects/world-builder/test/lives.test.mjs']],   // TODO 15.12b to e, a few minutes
  ['world-builder ruins and scavenging', ['projects/world-builder/test/ruins.test.mjs']],   // TODO 16, under a minute
  ['world-builder births', ['projects/world-builder/test/births.test.mjs'], 'slow'],   // TODO 15.25
  // About eight minutes: forced wars through a harvest, a siege with and without a wall (TODO 14e).
  ['world-builder walls', ['projects/world-builder/test/walls.test.mjs'], 'slow'],
  // About seven minutes: twelve worlds, a year and a half each, to tell hot leaders from patient ones.
  ['world-builder dealings', ['projects/world-builder/test/dealings.test.mjs'], 'slow'],
  /* TODO.md item 2 (2026-11-15): people with nothing to do are passed over
     until their wait is up or somebody makes room beside them, and the lists
     of who stands where and who lives where are kept up, not made again. The
     engine run the long way round has to give the identical world, hour by
     hour, and the short cuts check themselves on every step (`audit`). */
  ['world-builder passing people over is the same world', ['projects/world-builder/test/dozing.test.mjs']],
  /* TODO.md item 3 (2026-11-15): the People engine runs in a worker, kept by
     people-host.js, and the page is sent only what it draws. A world run
     through the keeper — any speed, time in any pieces, frames and panels
     read all the while — has to be the engine's own world; a frame has to
     say what the world says; the two files have to come out whole when
     written out again as a worker's text (how the page starts one, and why
     it still works opened as a file); and people has no top. */
  ['world-builder keeper, worker text and no top on people', ['projects/world-builder/test/keeper.test.mjs']],
  ['world-builder watching a world: layers, run until, pins, taps, setup layers', ['projects/world-builder/test/watching.test.mjs']],   // TODO 21, about a minute
  /* Seven actual days per People preset (the physics half is
     physics-sandbox's own suite above, since 2026-11-25). The shared daily clock superseded the compressed headless century in
     2026-11-12. Generation-scale experiments remain explicit --generations
     work, not routine CI; time/food parity and lifecycle boundaries run above. */
  ['world-builder', ['projects/world-builder/test/world-builder.test.mjs'], 'slow']
];

const args = process.argv.slice(2);
/* An unknown flag stops here rather than running everything: `--help` once
   started a full 45-minute run by accident (2026-11-23). */
const KNOWN = new Set(['--slow', '--all', '--only', '--jobs', '--changed', '--list']);
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--only' || args[i] === '--jobs') { i++; continue; }
  if (!KNOWN.has(args[i])) {
    console.log('node .github/checks.mjs [--slow] [--changed] [--only <name>] [--jobs <n>]\n' +
      '  --slow       add the simulations\n  --changed    only the suites for areas changed since origin/main\n' +
      '  --only <s>   suites whose name contains s\n  --list       print which suites would run, and run none\n' +
      '  --jobs <n>   how many at once (default: one per core, ' + availableParallelism() + ' here)');
    process.exit(args[i] === '--help' || args[i] === '-h' ? 0 : 2);
  }
}
const slow = args.includes('--slow') || args.includes('--all');
const only = args.includes('--only') ? args[args.indexOf('--only') + 1] : null;
const jobs = args.includes('--jobs') ? Math.max(1, Number(args[args.indexOf('--jobs') + 1]) || 1) : availableParallelism();

let ran = 0, failed = [], skipped = [];
const started = Date.now();

/* --changed: the suites for what you touched, not all of them (2026-12-06,
   Ric: improving the agents' workflow). The full quick lane had grown to
   about 23 minutes, nearly all of it the People Sandbox's simulations, and
   every session ran all of it to verify a one-line change to a room page.

   "What you touched" is everything that differs from origin/main: commits
   not pushed yet, staged and unstaged edits, and new files. Each suite has an
   area, the folder its first file lives in (projects/<name>/, worker/,
   atlas/, admin/); a suite runs when a changed file is in its area, or is a
   top-level page or asset folder of the same name (weather.html and
   assets/weather/ wake projects/weather/). EXTRA names the suites that test
   something outside their own folder. The sitewide suites in .github/test/
   always run, bar the coffee pour: they are quick and they see every page.
   A change to the runner, a workflow or package files runs everything.

   This is for an agent's verification before a push. CI still runs the
   whole lane on every push, so a suite this misses is caught there. */
const EXTRA = {
  'worker/arcade.test.mjs': ['projects/arcade'],
  'worker/visitors.test.mjs': ['visitors', 'assets/visit.js'],
  'worker/test.mjs': ['projects/entertainment', 'projects/climbing', 'projects/training', 'training.html', 'entertainment'],
  'projects/weather/test/wx.test.mjs': ['worker'],
  'projects/entertainment/test/write-path.mjs': ['worker', 'room.js'],
  'projects/training/garmin/test.mjs': ['worker'],
  'projects/orrin/server/test.mjs': ['orrin.html'],
  'projects/physics-sandbox/test/physics.test.mjs': ['projects/world-builder'],
  'admin/test/admin.test.mjs': ['projects/kondrite/supabase', 'atlas/supabase'],
  /* Sitewide, but nearly three minutes of pouring in real time, so it waits
     for something it pours through to change. */
  '.github/test/coffee.mjs': ['assets/coffee', 'terminal.html', 'index.html', 'effects.js'],
};
const git = cmd => { try { return execSync(cmd, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).split('\n').filter(Boolean); } catch { return null; } };
let changed = null;
if (args.includes('--changed') && process.env.CHECKS_CHANGED) {
  // For testing the selection itself: CHECKS_CHANGED="a.html,projects/x/y.js"
  changed = process.env.CHECKS_CHANGED.split(',').filter(Boolean);
} else if (args.includes('--changed')) {
  const base = git('git merge-base HEAD origin/main')?.[0];
  const lists = [base ? git(`git diff --name-only ${base}`) : null, git('git ls-files --others --exclude-standard')];
  if (lists.some(l => l === null) || !base) {
    console.log('--changed: could not read git state against origin/main, so running everything.');
  } else {
    changed = [...new Set(lists.flat())];
    console.log(`--changed: ${changed.length} file(s) differ from origin/main.`);
    if (changed.some(f => /^(\.github\/(checks\.mjs|workflows\/)|package(-lock)?\.json$)/.test(f))) {
      console.log('--changed: the runner or a workflow changed, so running everything.');
      changed = null;
    }
  }
}
const areaOf = file => {
  const parts = file.split('/');
  if (parts[0] === '.github') return null;            // sitewide
  return parts[0] === 'projects' ? parts.slice(0, 2).join('/') : parts[0];
};
const touches = (files) => {
  if (!changed) return true;
  for (const file of files) {
    const area = areaOf(file);
    if (area === null && !EXTRA[file]) return true;
    if (area === null) {
      if (changed.some(c => EXTRA[file].some(w => c === w || c.startsWith(w)))) return true;
      continue;
    }
    const name = area.split('/').pop();
    const watched = [area, ...(EXTRA[file] || [])];
    for (const c of changed) {
      if (watched.some(w => c === w || c.startsWith(w + '/') || c.startsWith(w + '.') )) return true;
      // a top-level page or asset folder of the same name: weather.html, weather-pro.html, assets/weather/
      if (c.startsWith(name + '.') || c.startsWith(name + '-') || c.startsWith(`assets/${name}/`)) return true;
    }
  }
  return false;
};

/* A node:test file that skipped everything exits 0, and "ok" is the wrong
   word for it. atlas/test/site-accounts.test.mjs is the one suite that runs
   the row-level-security policies against a real Postgres, and with no local
   Supabase — which is every CI run — it reports `# pass 0 # skipped 1` and
   used to print here as green. A suite that proved nothing is said so. */
/* Node 23 and later print the `spec` report even into a pipe — `ℹ pass 0`
   rather than `# pass 0` — so both spellings are read, and every suite is run
   with --test-reporter=tap besides (bug sweep A6-1). */
const counts = out => {
  const n = word => { const m = out.match(new RegExp(`^(?:#|ℹ) ${word} (\\d+)`, 'm')); return m ? Number(m[1]) : null; };
  return { pass: n('pass'), skip: n('skipped') };
};
const provedNothing = out => {
  const { pass, skip } = counts(out);
  if (pass === 0 && skip > 0) return 'every test in it skipped';
  /* The hand-rolled suites say it in words: kondrite's sounds.js and browser.js
     print "SKIPPED — playwright is not installed" and exit 0. */
  const said = out.match(/^.*\bSKIPPED\b.*$/m);
  return said ? said[0].trim() : '';
};

/* What will be printed, in order: a heading, then one entry per file that
   fills in when its run ends. */
const plan = [];
for (const [name, files, speed] of SUITES) {
  if (!touches(files)) continue;
  if (speed === 'slow' && !slow) {
    plan.push({ text: `\n── ${name} — skipped (--slow runs it)` });
    continue;
  }
  if (only && !name.includes(only)) continue;
  plan.push({ text: `\n── ${name}` });
  for (const file of files) plan.push({ file, lines: null });
}

if (args.includes('--list')) {
  for (const p of plan) if (p.text) console.log(p.text.trim());
  process.exit(0);
}

/* One file's run, with its output kept rather than streamed. */
const run = file => new Promise(done => {
  const t0 = Date.now();
  const child = spawn('node', ['--test-reporter=tap', join(ROOT, file)], { cwd: ROOT });
  let stdout = '', stderr = '';
  child.stdout.on('data', d => { stdout += d; });
  child.stderr.on('data', d => { stderr += d; });
  child.on('error', e => { stderr += String(e); });
  child.on('close', status => done({ status, stdout, stderr, secs: ((Date.now() - t0) / 1000).toFixed(1) }));
});
const report = (file, r) => {
  ran++;
  const why = r.status === 0 ? provedNothing(r.stdout) : '';
  if (why) {
    skipped.push(file);
    return [`   skip  ${file}  (${r.secs}s) — ${why}`];
  }
  if (r.status === 0) {
    /* Green, but a suite that skipped some of its tests says how many. */
    const { skip } = counts(r.stdout);
    return [`   ok    ${file}  (${r.secs}s)${skip ? ` — ${skip} skipped` : ''}`];
  }
  failed.push(file);
  /* The tail, because these suites print a line per assertion and the
     answer is at the bottom. Enough to see what broke without opening it. */
  const out = (r.stdout + r.stderr).trimEnd().split('\n');
  return [`   FAIL  ${file}  (${r.secs}s)`, ...out.slice(-14).map(line => '         │ ' + line)];
};

let printed = 0;
const flush = () => {
  while (printed < plan.length && (plan[printed].text !== undefined || plan[printed].lines)) {
    const e = plan[printed++];
    if (e.text !== undefined) console.log(e.text); else for (const l of e.lines) console.log(l);
  }
};
const queue = plan.filter(e => e.file);
let next = 0;
const worker = async () => {
  while (next < queue.length) {
    const e = queue[next++];
    e.lines = report(e.file, await run(e.file));
    flush();
  }
};
flush();
await Promise.all(Array.from({ length: Math.min(jobs, queue.length || 1) }, worker));
flush();

const mins = ((Date.now() - started) / 1000).toFixed(0);
console.log(`\n${ran} suite${ran === 1 ? '' : 's'} in ${mins}s — ` +
  (failed.length ? `${failed.length} FAILED:\n  ` + failed.join('\n  ') : 'all green') +
  (skipped.length ? `\n${skipped.length} proved nothing (skipped throughout):\n  ` + skipped.join('\n  ') : ''));
if (!slow && !only) console.log('(--slow adds the simulations, which take about ten minutes)');
process.exit(failed.length ? 1 : 0);
