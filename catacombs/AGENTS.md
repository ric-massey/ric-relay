# Rules for AI assistants: Catacombs (catacombs/)

The site's root `AGENTS.md` still applies in full. These are the rules for this project only.
The dates, Ric's words and the reasoning behind each are in [`RULES-HISTORY.md`](RULES-HISTORY.md)
(frozen 2026-12-06); the README section named beside a rule has the design. Read the matching
paragraph there before arguing with a rule. Add new rules here, in the group they belong to.

## The project

- **A game being built:** linked from the Arcade, with `catacombs`
  and `catacomb` in the terminal's `PROJECTS` (Ric, 2026-12-07). It is findable by search engines
  since 2026-12-10 (Ric: "I want it findable"): no `noindex`, in the sitemap, with a share card. One sheet of the real Paris catacombs, life size, in a quarry of four floors and about 100 km of tunnel.
- **Ric is particular about it: ask before making.**
- **`TODO.md` is his to-do list, with a Bugs section**: add found bugs there.
- Folders by job: `rules/` (Node and browser, draw nothing), `map/` (generated), `draw/`, `page/` (the page's own
  script and styles), `sounds/`, `tools/` (offline builders), `docs/`; the README's "Files" maps every one. **The rules
  (`core.js`) never draw**, because a first-person view will share them.
- **`index.html` is markup; its script is `page/*.js`, ten plain scripts sharing one scope** (2026-12-12, Ric: "make it
  easier to work on and read"; `page/README.md`), after `page/loading.js`, which shares nothing with them. Never give two of them the same top-level name, never make set-up code
  use a name from a later file, and start any file after `world.js` with its `if (!view) throw` line.
- **The code is laid out by Prettier**, run by hand with the README's command ("Working on the code"), never on the
  generated files. A test that looks for code as text uses `flat` (`test/page-source.mjs`).
- **Design docs and their status:**
  - `docs/DIRECTION.md`: a direction under discussion. Floors 2 and 4 are built from it; the brother
    mode is parked. Read it before changing the ground or the goals; further changes wait on Ric.
  - `docs/KINGS-CROWN.md`: the first prize, built. `test/crown.test.mjs` holds the rules for every
    prize's puzzles at its top (difficulty is how many and how hard; every answer is where to go
    next; the first clue is an address). The other four prizes are written in its shape, one file each.
  - `docs/MECHANIC.md`: the second prize, built 2026-12-24. See "The Mechanic's Cap" below.
  - `docs/HOLY-GRAIL.md`: a draft story mode. Its rig would change the README's "never weight the
    gun" rule, and **waits on Ric's yes.**
  - `docs/CAST-AND-FEAR.md`: a note to choose from. **No monster changes until Ric picks.** Decided:
    monsters belong to a prize's story, not a floor; every story's places exist at once; almost every
    puzzle is dangerous; the Choir is the Holy Grail's. The Crown's cast is the King, the wall dead,
    the buried man, the Borrowed and the third man (the red candle's since 2026-12-16); the Court of Miracles is
    switched off, waiting for a story ("There is no director", below).
  - `docs/HORROR.md` and `docs/HORROR-2.md`: built, all of it (2b and 1d on 2026-12-06). HORROR-2's
    third pass is newest where they differ; its director is gone and the wisp and the Court are switched off since
    2026-12-16 ("There is no director", below). The wisp is a friend's light, your own steps in step with
    you, no reward, ending in white; the red one is now many ("The red ones", below); opening the pack shows his hand (Ric chose the hand over the tail)
    or his smiling face. **"Made well" is the bar.** The hand and face in the pack are
    Ric's approved preview, ported whole into `papers.redOne` (2026-12-06, Ric: "i want the prievew ...
    put in how they move how they react"): his sprites, edges, timings, beam thresholds and layering.
    Change them in the preview first, and keep the two the same.
  - [`docs/RED-ONE-HANDOFF.md`](docs/RED-ONE-HANDOFF.md): the illustrated red one, seven hand poses,
    and flashlight reactions. Ric asked for the [unlisted preview](../docs/mockups/catacombs/red-one-preview.html)
    in Ric Relay on 2026-12-06 so Claude could find the work. Since the same day the game plays it (`papers.redOne`).
  - **The mockups** live in `../docs/mockups/catacombs/`, and its `index.html` lists every one (the terminal's
    unlisted `catmockups` opens it; Ric, 2026-12-10). Add a new mockup to that list or
    `.github/test/catmockups.mjs` goes red.
  - `docs/ADAPTIVE-BOY.md`: design only. His memory lasts across games, the steering goes unnoticed,
    ignoring him is the one escape; the room's outcome is undecided. Keep requested behaviour apart
    from the brief's implementation suggestions.
  - `docs/TUTORIAL.md`: the lesson behind the title's Tutorial button (`page/tutorial.js`, `draw/house.js`), built 2026-12-20. **Never in a
    server; leaving it loads the page again.** Keep its words true when a control, the pack or the skeleton changes.
    Its maps are baked: run `tools/build-house-maps.cjs` after moving a wall or furniture. No card may cover a thing to tap.
  - `docs/ACCOUNTS.md`: built 2026-12-10, live once Ric runs the migration and sets the Action's secret. Optional site
    accounts keeping settings and prizes; see "Accounts" below.
  - `docs/MUSIC.md` (built), `docs/AI-SOUND-BRIEF.md` (generated-sound work list),
    `docs/SOUND-CHECKLIST.md` (the audio backlog and the maintained source list).

## Multiplayer and determinism

- **Multiplayer only.** Single player's button is gone, not hidden; don't bring "Go in after him"
  back as a fallback. The button is **Become a Cataphile**, shown from the first paint. A server holds
  five, host included (`MAX` in `rules/multi.js`). It reuses `kondrite/net.js` and KONDRITE's
  room service as they are, with `mode: "catacombs"` (and, since 2026-12-10, a `prize` label the service only
  carries). Accounts are optional and never needed to play (below).
- **The way in is on scraps, and a server is after one prize** (Ric, 2026-12-10: "Impliment this stuff as the main stuff",
  from `docs/mockups/catacombs/front-scraps.html` and `servers-scraps.html`: change them first, then the game). The
  title's three ways and the whole lobby are torn notebook scraps (`draw/scraps.js`, drawing only) over the title's own
  sheet; the lobby is two pages, the list and the page about you. **Whoever makes a server picks its prize** (only built
  prizes offered, the rest never named (Ric, 2026-12-24: "hide the not ready yet options"); while only one is built it is a fixed line, not a button, Ric:
  "when they click the button to choose it does nothing since there is only one prize"); the room service lists it (`prize`, a label like `mode`); in the
  world the host leads it and everybody else aids (`prizeMenu`, `serverPrize`). **There is no prize screen**
  (its code was deleted 2026-12-12, Ric: "Al the dead code can be deleted"; don't bring it back). A guest waits for its own world to show the prize before the letter (`settled`),
  or the letter is skipped. Handwriting only for what a player wrote (a server's name, your name); print for the rest.
- **No pencil ring on hover or a click; tape sits on the torn edge** (Ric, 2026-12-20: "the pencil marks surounding the
  boxes when you go over them can be removed", "the tape doesnt line up right"). The ring stays for keyboard and controller
  focus and the server picked, or they cannot see where they are. `tape` in `draw/scraps.js` reads the drawn edge; the two
  scrap mockups carry the same.
- **A line at the bottom of the title, only when the browser is in the way** (2026-12-20, Ric: "i would put it at the bottom
  a bit hid", "make the notification a bit bigger", then "put the going in page and warning into the game"; mockup
  `docs/mockups/catacombs/browser-warning.html`, change it first). `bwarn` in `page/basics.js`: only what a page can find (no
  graphics card, players blocked, the server list not loading, which `servers.js` reports), worst first, one line. It opens
  to directions for each browser, yours first. The players check asks the game's own STUN servers, or Safari, which hides
  this computer's own addresses, would always be told it was blocking players.
- **The going-in page, only after Go down while something is still on its way** (same day; mockup
  `docs/mockups/catacombs/going-in.html`). `goingIn` in `page/loop.js`: the light (`view.ready`) 40, the sounds (`warmth` in
  sounds.js) 60 by count, a pencil line along a scrap's rule. The tutorial waits for it, stopped and its words hidden
  (`body.going-up`; Ric, 2026-12-22). The world goes on under it and he stands still (`goingUp` in
  `input()`); it steps aside for the menu and up top.
- **The title waits for everything but the sounds** (Ric, 2026-12-22: "I want the game to load everything before it shows",
  "a loading screen for the computers that are taking a sec", "if it's not loading show the reason why"). `page/loading.js`
  hides the page until the scripts, title and map pictures, lettering and light are here; its page shows after 0.6 s, and
  a failure says which it was (offline, blocked, missing, no WebGL, crashed, light not built). It must stay on the page
  before `page.css` with its styles inline, or nothing shows while that loads. Going on says what it costs (`COST`; Ric: "It doesn't
  tell me what would be loosing by going on?"), and the light gets no Try again: a reload starts it over. Adding a script changes `data-scripts`
  (`test/loading.test.mjs`). The sounds stay out: 22 MB, and the browser wants a click first; the going-in page has them.
- **Hosting is leading; an accomplishment is the team's** (Ric, 2026-12-11): `lead` is only ever the host (`prize`
  `host`, which guests cannot send). A confession line, a decoded note and a lined map reach everybody on the prize,
  wherever they are; don't bring back "near the place" for them.
- **When the host goes, somebody else hosts it** (Ric, 2026-12-11; README, "When the host goes"): guests stop
  (`"orphan"`), a scrap offers **Host it**, the first claims `next(id)` and hosts from the step reached (`host(..., start)`,
  `H.resume`), the rest rejoin as the players they were (`hi`, `expect`). Keep the step count running on and the account
  under `line(id)`, or a crown proven after a change of host stops verifying. Leaving from up top marks a player gone.
- **Lockstep:** everybody runs the same world from the same steps, with a fingerprint every two
  seconds. **Every action the page takes goes through `act` in `page/world.js`** (dressing included),
  and **everything the rules change must be in `core.js`/`mobs.js` `save`/`load`**
  (`test/save.test.mjs`, `test/multi.test.mjs`). A guest's `predict` copy is drawn ahead; **never move
  a guest's real world from the prediction.**
- **A weak line** (2026-12-13, Ric's brother on 5G; README, "A weak line"): a page's guest plays the host's steps out
  evenly (`smooth`, held up to `HOLD`, at the host's measured pace `rate`, since a phone host runs behind the clock), asks for a missing one again on the fast channel (`miss`) before the whole world,
  and makes its drawn-ahead copy afresh only as often as this device can afford (`every`). Through a stall everybody
  else is drawn walking on (`coast`, drawing only, put back after the draw like `predict`); `?net` shows the line's numbers, and it or `?fps` the frames: how long each takes on this computer and its graphics card (2026-12-20, to measure a slow PC rather than guess). Tests' guests play steps at
  once unless they ask for `smooth`. The relay needs the TURN key on the `kondrite-rooms` Worker; without it `/ice` is empty.
- **Accounts are optional, and no browser writes a prize** (Ric, 2026-12-10; `docs/ACCOUNTS.md`). The site account,
  signed into on the game's own page (the title's fourth scrap "Sign in", or your name; Settings' Account row opens it too;
  `docs/ACCOUNTS.md` "Signing in", Ric 2026-12-11), no approval. **Every page of it says it is a ricmassey.com account**
  (Ric: "make sure they know it makes an account for Ricmassey.com"; `test/signin.test.mjs`). `account.js` keeps the
  `catacombs:*` settings on it and, in a server, records steps (`rules/proof.js`), sends the fingerprints as they are
  made, and sends a proof at each of a prize's moments; `tools/check-claims.mjs` (the `catacombs-claims` Action)
  replays them and alone writes `catacombs_prizes`. **Never give a browser a way to write a prize**, and
  keep a new prize's moments in `Proof.PRIZES` (`test/proof.test.mjs`). A player's account is `p.acct`, set only by
  the `sign` action. **The page rings for the
  check** (`ring` in `account.js` → `worker/catacombs.mjs`, 2026-12-23, Ric: "Fix the crown delay"): GitHub runs the
  Action's 15-minute timer only every three to eight hours, so never count on the timer. While the crown is checked the game says Ric's line, "The crown may take a few minutes to appear on your account"; the kept and refused lines are word from "the man who hired you" (never by name), Claude's draft.
- **A page on other rules is told to reload, never let in** (Ric, 2026-12-15: "Make them refresh the page"): `build` in
  `multi.js` is every rules file's own text (`.source`); the host stamps it on the world it sends and a guest of another
  build loads nothing (`stale`). A new file in `rules/` that the world steps through keeps its `.source` and joins `build`.
- **Saving is the host's, by hand, on their account** (Ric, 2026-12-16: "lets just do host only", "you can save 3";
  README, "Saving a game"; mockup `docs/mockups/catacombs/saving.html`). No autosave; three saves, a fourth asks which to
  replace; 90 days unplayed and it goes. A save is `rules/keep.js`'s, kept by name, never the lockstep's world: **a save
  must open into an updated game** (Ric: "the saves should be able to load into an updated one too"; he won't publish
  a new prize until it can be saved). A player's new fields and a new monster's list carry over by themselves; a new
  part of the world's own save (core.js `save`) that matters across a save joins `WORLD` in `keep.js`, and a change to
  what a save means adds a step to `UP`. Coming back is as who you were (`away`,
  `back`, `who`/`was`). **A save opens at once** (Ric, 2026-12-24: "Make saves instant"); never make playing
  wait on the checker. The checker alone says a save and a game carried on from it are real; the crown after a save
  counts, kept under the line's first game.
- **A world's number can change after it is made** (`load`): hand `game` to a rules file as a getter, never as a value, or its
  copies come out different (the gravediggers' chest did, 2026-12-25; `test/proof.test.mjs`).
- **Same maths on every device:** every file in `rules/` starts `const Math = Dm.math`. **Never write
  `**` or sort by dice in `rules/`**; use `Math.pow` and `Dm.shuffle` (`test/dmath.test.mjs`).
- **Voices** (`sounds/voice.js`, README "Voices"): proximity voice chat, the page's own like the sounds. Its setting-up
  rides the game's connection (`t: "v"`, passed on by the host), but it is never acted, saved or fingerprinted, and
  **nothing in the rules hears a voice** (every copy of the world must come out the same). Of each pair only the lower
  player number offers; the microphone is asked for only when you first talk or choose Always on (`test/voice.test.mjs`).
  **Up top talks to everybody** (Ric, 2026-12-10, to plan before going in), and up top only, the talkers' names show top
  left (`#talkers`); never show names below.
- **The page's own memory is never acted or saved:** map pencil marks, which papers are unread (their tabs sticking out), the silent
  twins and the `?director` record (since the director went, it only ever reads "quiet"), per `world.game`.
- **The ground is dug in a worker** (`rules/digger.js`), round every player, not only the one drawn: every copy steps them all. **Never ask the ground (`l.dist`) far from
  every player in a step, or across a whole floor to place anything.** Never let the world depend on
  which pieces happen to be dug: `put` only takes a piece identical to what `piece` makes. Nobody
  comes further than 70 m off (`COME`, `comes`). `test/meet.mjs` measures time to an encounter.
- **Sound reads the world and never writes it**: `sounds/sound-scene.js` never calls the lazy
  `mobs.seat()`, and the rules emit events but never play audio or spend seeded dice on variants
  (the sound tests hold saves byte-identical with and without sound).

## The ground

- Every game digs the same ground (`GROUND` in `ground.js`, whatever the seed). Floor 2 is kinds of
  place (`PLACES`, `shapeAt`), the old bent tunnels about a quarter, the wrong part about 1%. Floor 4
  is laid out like the sheet (`LEVELS[3].streets`). Residents sit in the same districts every game
  (`RES`, `SEAT`, `copies`). README, "Floors 2 and 4 made again".
- **Five ways down to floor 2, seven to floor 3, three to floor 4** (Ric, 2026-12-10; `KEEP_DOWNS`, `MID_WAYS`, `LAST` in
  `ground.js`). Way number 1 by the sheet's west edge is gone and stays gone; the rest are spread as wide as they go.
- **The floor is built as three lights** (2026-12-22, Ric: "I want their first experience to be good almost not matter what",
  "look and work the same way"; README, "The light on Windows"): the house's and floor 1's are built first, small, and the
  whole one behind the title (in Firefox, only once somebody goes for the real game: `deep`). They must match pixel for pixel:
  after any change to the floor shader run `tools/check-lights.cjs`.
  Never put a heavy block inside a shader `for`: Windows' compiler writes it out once a turn. Find in the loop, draw after it.
- **The page never waits for the shader to compile** (2026-12-20, the page froze on load on some PCs once the floor shader
  doubled to 34 KB): `view2d.js` starts the compile and `ready()` asks about it with `KHR_parallel_shader_compile`,
  or in Firefox, which has none, with a WebGL 2 fence; the loop
  draws nothing until it is done. Never read `COMPILE_STATUS` or `LINK_STATUS` straight after compiling, and keep the shader's
  loops few: Windows hands it to Direct3D's compiler, which is far slower on loops than a Mac.
- **Only water and mud shine** (2026-12-20, Ric: "walls looking like water"): wall kind 7, the patches in bone walls on
  floors 2 and 4, is drawn as smoke-darkened bone in `view2d.js`. It was smooth black with sliding glints, which read as a pool.
- **The floor on the screen is the floor in the rules** (2026-12-20): `floorAt` in `core.js` and the shader in `view2d.js` work
  out water, mud, stone and dust from the same noise, rounded to 32 bits at every step (`f32`) as a graphics card does.
  Never take the rounding out, and change a threshold in both (`test/walk.test.mjs` holds spots read off a card).
- **Each place has ground of its own** (2026-12-20, Ric: "i want to improve the floor designs", "do all 6"; README, "How the
  ground looks"): floor 2's by kind of place (`KIND`, `grounds`), and ways down, the Innocents, the plaque, the gravediggers' way
  and the crypt (`SP`). **The plaque's ground must not hint at the way behind it, and the third man's spot is not marked.**
  Laid flags turn with the ways, never all left to right (Ric). Before and after: `docs/mockups/catacombs/floors.html`; every
  floor lit, with nobody there: `floors-lit.html` (`litUp` in `floor-places.js` cuts the light out of the shader in `view2d.js` and stops if that moves).
- **Six of them were drawn again** (in the game 2026-12-23, Ric: "push the floor changes they are great"; he had asked if they looked
  AI-made): the paving, puddles, canyons, bunkers, floor 4's workings and big rooms. **Nothing on a floor is spread evenly: each thing lies
  where it is for a reason** (bones in heaps, cracks from corners, rust from iron). Before and after: `floors-again.html`.
  The paving is known stone by stone in the rules too (`flag`, `slab`, `rim` in `core.js`, the shader's own sums): change both.
- **No rows of shoes** (2026-12-20, Ric: "lmao remove them"): `off` in `PROPS` leaves a thing out in `around`. Don't take it out of the
  `SETS` or `DISTRICTS` lists instead: that re-deals everything else lying in the quarry.
- **The Innocents is paved wall to wall, in line with its wall, with a kerb at each end, and stays dry** (2026-12-20, Ric saw it
  in the lit view: it was a skewed, ragged patch with water on it). **So is the plaque, the same length both ways from it** and on past
  the hidden way's mouth: a kerb or a gap at the mouth would give it away. `paved` and `dry` in `core.js` are the shader's too: change both.
- `test/walk.test.mjs` measures length, halls, searching (something every 2–3 minutes' walk,
  refilling after 20), lights, the pack and the cast, and walks top to end through shafts: a `LEVELS`
  change that breaks either goes red.
- `map/floors.js` is generated by `tools/build-floors.mjs`; rerun it when the ground changes, then
  `tools/build-map-images.py` (`--check` verifies). The four carried maps are baked PNGs.

## Monsters and the cast (README, "Every monster", which wins over the batch sections)

- **Every hit goes through `mobs.struck(p, inArc, A)`; nothing in `struck` may change the world or
  spend a die unless `inArc` is true** (`aim`'s dry run). `test/monsters.test.mjs` holds it.
- Health is a share of 1 (living 100, buried man 300, the thing 500, `thingDead` per killer).
- The thing, buried man, swallower and wax man appear on their own ground (`haunts`). Residents and
  most of the Seven stand on the ways people walk (`ways`). The Seven are many (`nests`), on floors 3 and 4 only (Ric, 2026-12-07: "Remove seven from floor 2").
  Existing saves discard its floor 2 actors and nests on load.
- **Nothing in the cast kills on floor 1** (`blow`). No wall dead hits one man twice a second or
  goes faster than half of his top speed, and each has 50, can be killed, hits for 20 and is gone with nobody within 20 m (`MOBS.walls`; Ric, 2026-12-20); a blow into a wall never puts him in a squeeze (`p.hit`).
- **Cataphiles are never faster than 85% of your fastest run right now**: you can always get away.
  They wear the helmet, coveralls and satchel of `docs/mockups/catacombs/cataphiles.html` since 2026-12-16 (Ric: "go in
  the cataphile"), `other(..., "new")`; the Borrowed keeps the old look on purpose; the cast's spec is `docs/mockups/catacombs/characters.html`. Hooded men fire single rounds that can miss.
- **The cast is drawn with the mockup's own code** (`MK` in `draw/person2d.js`, Ric 2026-12-08: "I do not want
  simplified interpretations"): its shapes, ramps and figures copied as written, the game adding only the pose (phase,
  gait, the rules' timers). Don't simplify a figure or redraw one by hand; change the mockup first, then `MK` to match.
- **The washerwoman's close-up (21) is one frame of Ric's own video**, moved by the same tool, never by the video (he said its motion looks AI, 2026-12-25).
- **The close-ups of the buried man (50), the wall dead (15) and the third man (55) are Ric's own pictures, moving**
  (2026-12-19: "full on movement"), not `closeups.js`'s: remake them with `tools/drawn-closeup.py`, never by the mockup's
  tracing. 60 frames a second and flowing ("pretty choopy" at 24), with no shake added by
  `closeup.js` (`own`). The third man takes hold of his shovel and hits you with it. Each moves and ends in its own way; more are coming (`docs/CLOSEUPS.md`, "Making new ones").
- **The Seven is a ball until woken** (foot, hand, blow), jump scare every time, then hunts by light
  alone. **Don't give it hearing.**
- **The Borrowed:** closer only while your light is off him; only you see him; he never hurts
  anybody; "I'm behind you" (it was "I got you" until 2026-12-16) only after his sprinting steps arrive to nobody
  (`ghost`), then a note (`slip`); the light goes out 1.3 s, **never a face**. He comes again 10 to 15 minutes after a
  visit ends, on floor 2 (`gap`; no more "once a game" since 2026-12-16). **He stays on floor 2** (Ric, 2026-12-17): any
  way off it, up or down, ends his visit, and he yells "Don't leave me" from far off as you start to climb, never as you arrive (Ric:
  "This needs to be any exit"). As you step in through the Rue d'Enfer plaque to the gravediggers' way his steps run up
  behind you to its mouth and he whispers "Don't go in there" (Ric, 2026-12-16: "right as you walk in. its the runnup
  sounds with the dont go in there"; 2026-12-17, it was the crypt: "It's suppose to be the one with the chest. The rue
  room"; `rue` in `MOBS.borrowed`, `w.inRue`), once a visit each (`borrowedcall`). **He never goes in there**: while you
  are in it his visit waits outside, clocks stopped (`m.waiting`, `rueMouth`), and likewise while you hold the red
  candle lit (below). **He is never
  sent away** (`sendAway` skips him). `MOBS.borrowed.ward` is the place for anything that keeps him off.
  **He takes nothing** (Ric, 2026-12-11): no snatching, no batteries out of the pack; he writes in the notebook at most
  five times and draws on the map at most eight a game (`writes`, `draws`, in `p.uneasy`). **He latches onto half the
  server** (`latches`): alone, always; otherwise half certain, half never, an odd one out an even chance, by hash of the
  game and player, never dice. Players gone from the server (`p.gone`) don't count.
- The thing follows before it hunts (`tickFollow`). A hunt ends within one minute of finding the player, and a retreat
  caused by light ends even when the beam moves or the Thing cannot get out of it (2026-12-07, Ric reported a hunt that kept going on floor 3).
  Each close-up shows once per player (`p.faces`)
  except the King woken by inspecting him and a Seven woken.
- A death drops everything where they fell (`leaveAll`, keeping `RULES.kept`) and calls
  `mobs.forget(p)` from the `fallen` queue at the end of the step, never mid-loop. **Anything new
  that follows a player is let go there too.**
- **There is no director** (taken out 2026-12-16, Ric: "removing the director might be the good choice because the
  borrowed and red one are suppose to be the scary monsters in the kings crown with the skelitons and the burried man
  being the jumpscares"). `tickDirector` now only runs the arrivals and the fixed gaps: the Borrowed on floor 2 and the
  red one on floor 3 (after his sign), each again 10 to 15 minutes after a visit (`gap`, `p.haunt`); the third man while
  you hold the red candle lit. Don't bring back a director's pacing (quiet, build, intensity, send-aways) without Ric.
  **The wisp and the Court of Miracles are switched off** (`off`), kept for another prize's story; so are the group
  events. `p.director` stays as a record the cast writes in. The gap's dice are hashes (`die`), never `rnd()`.
- **The third man comes with the red candle** (2026-12-16, Ric: "if you use the red candle you are haunted by him and if
  the candle goes out by running out then he jump scares you"): with you while it is lit, on any floor below the first, but
  **laying no prints of his own** (Ric, 2026-12-17: "Turn off his live prints for now except for the ones the run at you
  before the scare"; `walk: false` in `MOBS.third`); put out, blown out or dropped, he is gone, **dropped in its last
  seconds included** (only `p.redOut`, a burn-out in the hand, counts; Ric: "dropping in the last 2 sec shouldn't count"); burnt down in your hand, his prints run at you out of the dark in its last 2.2 s (`rush`, glowing on their own; Ric,
  2026-12-17) and he is there (`thirdscare`: the
  dark and wet earth in your pack; no shovel scrape since 2026-12-17, Ric: "Remove scrape sound"). His close-up is 55, the first time only (Ric's own picture since 2026-12-19). **The red candle
  burns 4 minutes** (`RULES.redBurn`; 3 until 2026-12-17, Ric: "Bump the red candle to 4 min now since it blocks you"). While it is lit his shovel sounds in the wall beside you every minute and he grunts
  every 40 s (`thirddig`, `thirdgrunt`, `dig`/`grunt` in `MOBS.third`; Ric, 2026-12-17), and **the Borrowed cannot haunt
  you**: no visit starts, and one under way waits out of sight with its clocks stopped until it is out. **The chest is at the end of the cellar's middle way,
  and his prints lead from it back out, through the plaque and about 90 s across floor 2, to where he lies, the same
  every game** (Ric, 2026-12-17: "the green footsteps lead back out and you have to go back into the maze and follow the
  footsteps for a while. Untill you stumble on his body"; `trail`, crown place 5, `TRAIL` and `BODY` in ground.js, written
  by `tools/third-trail.mjs`: **never search the ground for them while the game runs**; rerun the tool if the ground near
  the plaque changes). **His body never moves** (Ric: "not make it so he is moving around"). Burnt down in your hand, the
  candle leaves a note, **"The Red Candle"** (`rednote`, a team paper, once a game, `noted`), at your feet: a scrap of
  floor 2's map with his X, and the same X on your map's floor 2 while you hold it. Whoever holds it can search him,
  candle or none; he stays all but invisible.
  **His mound** (Ric, 2026-12-17; `tickMound`, `MOBS.third.mound`): **once a game**, fresh earth heaped across a passage,
  **a true wall, real for everybody**, behind the candle holder between them and a partner 10 m or more back (preferred),
  else in front of them once 90 s of candle are left: with a way round at most 30 m longer, and from 60 s left wherever it
  closes the way ("If no good spot the one in front will always happen"; floor 2's ways round are mostly 80 m or more).
  **Never in any light** (`litAt` in core.js), never within 3 m of anybody, never on anything, never in the crown's places;
  it may cross his trail. **It drops when the candle goes out**, however it goes out. It is laid over the ground
  (`heap`/`mound` in ground.js, kind 13 in the view), never dug into a piece, so the worker and `put` never know of it;
  core.js `tick` lays this world's own again each step, because a guest's drawn-ahead copy shares the ground. Its sound
  (2026-12-17): `thirdmound` plays `tm-rumble` and `tm-mound`, `thirdmoundfall` plays `tm-mound-fall`, shared, heard
  within 20 m. A spade lies at each side of it (drawing
  only, `DROPS.shovel`, the mound's `a`) and anybody within 20 m gets a little shake (`tremor`). His prints show only
  where the red candle's light truly falls and you can see it (`redSeen`, `inSight`: the shader's own candle falloff and
  field of view; Ric, 2026-12-17: "It should only be lighting up if it's in eyesight and the red candle"); the bony
  prints beside them are gone (Ric, 2026-12-17).
- **The red ones** (2026-12-24, Ric: "there are hundreds down there. they go in groups so when one person gets one everyone gets
  one"; README, "The red ones"; `test/reds.test.mjs`): floor 3, everybody on it at once, one on each back. **His own is never drawn to the one
  he is on; the others see him and can hit him off** (Ric, same day). Hit off, he drops what he took
  and is gone a minute or two. **They never take chalk, papers, the crown, the third man's skull or the red candle, and never
  go in the crypt.** A visit never hurts; only the 20 to 30 at a way up once the crown is lifted do, 5 a hit, and one or two
  follow to floor 2. They run on your own trail (`p.haunt.trail`): never search the ground for them.
- **First arrivals are timed** (Ric, 2026-12-07): the Borrowed five continuous minutes into floor 2,
  the red ones five into floor 3, per player and once per game (`p.floorIntro`, saved). Leaving early
  resets that floor's timer; completed arrivals survive death. After the first, each comes again only by its gap.
  They do not dismiss an existing Borrowed. Tight ground may delay placement until there is room.

## Weapons (`test/weapons.test.mjs`)

Every swung weapon does the same damage a second: change harm and its wind-up and rest go with it.
**Taking up a weapon puts the one in his hand in the pack** (`sheathe`; Ric, 2026-12-22), never back in the chest, unless the
pack is full. Hold and Put in pack are in the pack's list (`wield`).
Guns fire down `aim`, the same line `fire` uses: **never add spread or dice to a shot.** Pistol only in
floor 4's chests, rifle only off a hooded man, revolver only from the roulette table.

## The King's Crown (README, "The King's Crown")

- `rules/crown.js` holds its rules and draws nothing; `draw/crown.js` its screens. Every screen's
  action goes through `act`, state in `save`/`load`. Places are fixed (`crownPlaces`); hidden ways are
  `gate`s. `index.html?test=pieces` starts in the cellar with all three pieces.
- The opening letters (Ric's text) give the cipher key at the start. The Innocents niche holds the
  map piece and encoded note in two timed searchable slots, through the ordinary container UI.
- **Keep the original Innocents E interaction** (target, range, close-up, **E: look at the wall**);
  don't relabel it or change its reach. The wall has two torches and no rubbish; its slot is searched
  in front of the wall's art, never a chest.
- **The skull wall is one continuous wall of skulls**; never separate icons.
  **13 to a row, all on the screen at once: shrink it, never scroll it** (Ric, 2026-12-24; `ACROSS`, `--c`).
  The wall is one picture, `draw/skull-wall-13.webp`, baked by `tools/bake-skull-wall.py`: its numbers are on photographed
  human bones made into the skulls' pixels (same day, Ric: "still arent as realistic as the skulls", "Find bone photos").
  **No two skulls alike, and it is packed**: skulls stand on the bones, no neat rows of copies (Ric: "it should all fit together").
  Never draw the bones in code again; no row numbers. The rows' `--h` in page.css follow the picture. The crypt keeps `skull-wall.webp`.
  **A pressed skull moves itself, never a box or a tint** (`draw/skull-press.js`; same day, Ric: "a good animation when you press
  it"): in at once, then home or back out with its jaw clacking and the rattle through the rest. `draw/skull-cuts.js` comes from
  the same bake as the picture; ship both together.
  **The wall is the group's** (Ric, 2026-12-24: "everyone to be looking at the same wall so if someone clicks something everyone
  sees it"): every right or wrong press is a `skullpress` event to everybody within 12 m, and `skullPressed` in `draw/crown.js` draws it
  for the presser and the rest alike, never from the press's own answer. One right skull opens the slot for all who are looking.
  Three wrong in a row raises three wall dead (`wall.wrong`); no lockout.
- **The plaque:** no lock; first two wrong letters say "Incorrect." and nothing happens, the third brings the buried man (2026-12-06) (`plaque.wrong`). Stones
  drawn in pixels, never a letter on a joint (`rubble`). The answer is the first initial of the man printed with **Jr.** (Ric, 2026-12-08; the plaque reads THE FIRST LETTER OF JR; it was II and THE 2ND), never D, and every
  line naming the gravediggers goes through `said`. **No text on the right stone, no
  press-which-letter words in the note.** `plaque.box` is never refilled.
- **The cellar:** no words in the wall; the gravediggers' chest at the end of its middle way (since 2026-12-17). The third
  man's prints show only under a lit red candle; **don't make him glow or show to any other light.**
- **The crypt says nothing and moves:** actions are animations (`p.act`), never saved on the player.
  **Taking the crown wakes nobody** (Ric, 2026-12-08: "the final challenge to be finding your way out of the catacombs, not
  surviving a persistent boss encounter"): the torches still die one by one and the King stays lying in the coffin; no
  hunt, no spawn. After it, **E: inspect the skeleton** is offered once a crown: the woken skull's close-up (15, every time),
  then he climbs out as an ordinary wall dead (`mobs.king`, key `crypt`: its sprite, blows, half speed and 50 health), chases only
  inside the crypt, never knows the carrier or follows a floor, and lies back down once nobody is in it. Don't bring
  back `kingHunt`/`tickKing`. Every lock solved is answered from below (`kingstir`). One-time scares are in the crown's `once`. The crypt's bone wall opens only to the third man's named skull (`gskull`), never an ordinary one.
- **Only climbing out of the top (`"left"`) carries the crown out** (2026-12-09): a quit or a lost connection
  (`"gone"`) leaves the crown, the third man's skull and the red candle where the player stood (`crown.out`). Otherwise disconnecting
  won the prize and a quit skipped the way out.
- **A paper made by the rules keeps one id a game** (`st.gmap`, pieces from `st.found`): `w.pack` shares papers with
  everybody, so a fresh id each time multiplies everybody's copies. Teammates keep their shared pieces once the map is
  shared, so `fit` never packs a second map for somebody already holding it. His search refills with whatever of his skull and
  piece is still untaken (`filled`), never plain bones while the bone door needs the skull.
- **The floor never loses a crown, the third man's skull or the red candle** (2026-12-09; the candle 2026-12-17, Ric:
  "protect the red candle same way as skull and crown"): what lies on the floor is kept to 400 things, oldest first,
  through `trim` in core.js (`FLOOR`, `KEEP`, `kept`), and a quit or a lost connection leaves all three where the player
  stood, the candle put out (`STAY`, `stays` in crown.js). A red candle left burning on the floor burns away: that is
  how a team loses it (Ric: "That's how you mess up the game"). Every new way of putting something on the floor calls `trim`,
  never its own `shift`.
- The crown is pixel art everywhere; keep it in the game's pixels. **Since 2026-12-11 it is Ric's ornate crown everywhere**
  (Ric: "The higher quality one is the one that should be used everywhere else"): `docs/mockups/catacombs/crown/ornate-front.png`
  baked by `tools/bake-crown.py` onto the mockup's grids, 48 px in the pack (`pics.crown`) and 144 px for every close-up
  (`CLOSE`: Inspect, the crown's screens, the King, a crown in a hand or on the floor). Never redraw it in code; change the
  PNG and bake again (`test/crown-art.test.mjs`). Worn on a head it is still `worn` (below).
- **Garnier's last letter is Ric's, all of it** (`lastLetter`, 2026-12-10: "this thats it"): three lines and his thanks. The
  story is the first letter and the confession; don't add the king's history or a twist back, and no player-facing text names him.
- **Out with the crown is four pages** (`award` in `draw/crown.js`, mockup `docs/mockups/catacombs/complete.html`:
  change it first): the letter, the crown on the dark, the register, the summary. Their ways on are scraps; the last ends the game
  (`endGame`), and a server lost while it is up waits for it (`left`). **The crown is earned within 40 m, on the same
  floor, of any one lock when it opened, by whoever is still on the server when it comes out** (`saw` at each lock,
  `st.near`, `st.left`, `won.earned`; `test/earn.test.mjs`). 40 m is past the voices' 30 on purpose (Ric).
- **The summary is the last page** (Ric, 2026-12-20: "like a strava map almost lol. and with the different
  colors", then "match the final pages ... like a summary ... how many batteries and candles you went through"; "we need
  to put this in the game now", built the same day): the register's second leaf, after the list (`summary` in
  `draw/crown.js`): everybody's way on the floor maps in their own ink (`draw/route-map.js`, **one file for the game and
  the mockup**, whose journeys are made up by `build-routes.mjs`), then what each used up. It ends the game. **The record
  is the player's own, `p.run` in core.js** (`trace`, `used`, `ended`; `test/summary.test.mjs`): kept on the player so it
  is saved and sent with him, and **nothing in the rules reads it**. A new thing to count adds a sixth number to `n` and
  a column in `HEADS`; never count with dice, never by the page. It shows only
  once the crown is out: no map memory while you play. Drawn in the game's own hand (Ric: "make sure the style matches"):
  the lines are the carried map's coloured pencil, the time is Settings' ten bars, the tools are the map's plain words.
  **Twelve pencils, in the order people came down, never handed on** (Ric: "more colors in case ... one leaves and
  another joins"); a thirteenth draws them again dashed. No graphite or brown: they read as the map's walls zoomed in.
  No crown drawn where it was lifted (Ric: "we dont need the crown on there").
- **Nothing at the end scrolls, nor does the work order** (Ric, 2026-12-24: "im not a fan of scrolling"): `fit` in `draw/crown.js` makes
  the page smaller until it fits, words never under 11 px; the summary is two columns on a wide screen, and turns a page on a small one.
  The lobby's page about you fits the same way (`fitForm` in page/servers.js), and so do the notebook's papers, all but the note with its cipher (`dress` in draw/notebook.js; the work order is torn over two pages, as Garnier's letter is); only a long server list scrolls (Ric: "if there are 40 servers").
- **Nobody joins once the crown is lifted**: the host stops answering and says `done` to the room service, which turns
  joins away and lists it finished (`over` in multi.js; the lobby's `noRoom`). Needs the service deployed to show.
- **The crown is worn** (Ric, 2026-12-10), the fourth number of `dress` (1 still, 2 shimmering: never died that game),
  drawing only. It is `drawnCrown` from crown.html (Ric, 2026-12-11), ported to `worn` in person2d.js: drawn on the grid
  at every angle, never a picture shrunk and turned. **Only an account's crown is worn** (Ric, 2026-12-11: "Yes only an
  account"; `wornReward` in page/servers.js, `CatacombsAccount.kept`): a crown on the account is worn in every game on any
  device, shimmering if this browser kept a 2 (`catacombs:crown`, now only for the shimmer); signed out or without one,
  none. Never wear a crown on the browser's word again (`test/wear.test.mjs`). **Wearing it is your choice**: the page
  about you has a **Cosmetic items** row under Head (labelled so at Ric's ask, "It should say \"cosmetic items\"") (Ric, 2026-12-11: "option to add it. To put the kings crown on", then "It
  should say any reward not just crown"): none, or any reward in `REWARDS` the account has kept, kept as
  `catacombs:reward` and synced with the account; rewards you lack are faded and the row says how to get one. A new
  wearable prize adds its line to `REWARDS` and its drawing; never a row of its own.
- **Garnier is a rich old man, not an archivist** (Ric, 2026-12-10: "this is a rich guy"): his letters come from the
  Avenue Foch, never the Archives nationales, and his paper is "Garnier's letter".
- **Crown redesign is a mockup first** (Ric, 2026-12-10: "higher quality while keeping it pixel art").
  **Crown mockup iterations stay on localhost; publish only when Ric asks** (same day: "no reason to publish
  to the main page everytime. just do a local host"). This overrides the root's default push rule for this work.
  `../docs/mockups/catacombs/crown.html` compares current art with proposed close-up, small and true overhead
  sprites, on the King and a future wearer. Its default ornate crown follows Ric's supplied front and overhead
  references: gold, purple velvet and jeweled arches over a closed cap; earlier blade and fleur proposals remain
  selectable. The mockup's `crown/README.md` records its source PNGs and offline data refresh. In the game: its tiny
  **Drawn at every angle** crown (`drawnCrown`), as the crown worn, and since 2026-12-11 its ornate front (`ornate-front.png`)
  everywhere else (above); the overhead and smooth renditions are review art. The lying King wears the front view above his brow; overhead is only
  for upright wearers (Ric: "the skeliton wouldnt have the overhead crown").
  **Smooth crown is a local comparison** (Ric: "the small one was smoother in rotation ... used up the full pixels"):
  composite the full overhead art after enlarging the coarse character, not into its 14-pixel crown grid first.
  **Only the tiny overhead crown is being refined**, preserving both large references and the lying King's
  front crown. The default is `tiny-from-mockup.png`, the actual 20-square crown rendered on the small shelf
  character, captured directly from the mockup (Ric: "pixel for pixel ... from the mockup page"). Keep its pixels
  fixed as it turns. Ric's supplied `tiny-supplied.png` ("try this", 1024 square) remains selectable, unchanged with
  its square image frame as the rotation pivot. Black is a transparent colour key only when compositing it.
  Draw that supplied image with nearest-neighbour sampling from its native source, without a reduced texture
  or blended pixel colours (Ric: "this exact image ... the same exact pixel art").
  Position it from the painter's actual standing head pose, not a separate mouse-angle centre (Ric: "locked
  ont his head ... frames ... lined up"). Earlier 14/28-pixel drafts stay selectable. This is local review art.

## The Mechanic's Cap (`docs/MECHANIC.md`; `test/works.test.mjs`)

- Rules in `rules/works.js`, screens in `draw/works.js`; every hand goes through the one action `fix`. **No step may need two people.**
- **Open to everybody since 2026-12-25** (Ric: "open it to everyone"). `LOCKS` in page/servers.js, empty now, holds a prize back behind
  a password with "coming soon" by it in the lobby; it is public code, so it only keeps out people who don't look.
- Generator, pump, floodgate, in that order. **Floor 1 is dry, floor 2 floods round the gate, floors 3 and 4 are shut.** The current
  slows you, slides you back a bit when you stop (Ric, 2026-12-25) and never drowns you or carries you off. **It is drawn by the
  floor shader as the water itself moving, never as marks over still water**, and comes out of the gate's opening (Ric, same day).
- **The pump and floodgate have red and green lamps that light the tunnel without a flashlight** (Ric, 2026-12-25): the gate's are
  POWER and PUMP, both green when it can be worked. Keep a machine's mark clear of the names on the map you go in by.
- **No Borrowed, no red ones and no Thing on this job** (Ric: "those are the kings crown only"; the Thing 2026-12-25). Monsters on foot are held and slid back by the current as you are. **The washerwoman is its horror** (Ric, 2026-12-25; `docs/MECHANIC.md` "The washerwoman"): one build-up set off by what the team does, one of them taken 10 m, nobody hurt, no set pipe touched (her hand drags down loose ones only: Ric, of turning set ones, "that would just be annoying").
- It is a plain work order, 1920, all in English: no twist, no Garnier. No toolbox; the one wrench hangs on the gate's wall.
- **Blue and gold (shimmering) if you never died on the job, blue with a black edge if you did**; the brim stays blue (Ric).
  `dress`'s fourth number: 1 and 2 the crown, 3 and 4 the cap. The next wearable takes 5 and 6.
- **The machines say nothing** (Ric, 2026-12-24: "i dont want there to be prompts of what to do every time"): how to fix them is on the three
  directions that come with the work order. Step back is `.cr-close`, as at the skull wall: use what the game already has, never a new version.
- **The map's machine marks are on the paper**: drawn on the folding panels (`.m` in papers.js), so they open with the sheet, never over it (Ric).
- Run `tools/build-flood.mjs --check` after floor 2's ground changes. `?test=generator`, `pump` and `floodgate` start at each.

## The pack, papers and map

- **Papers are the group's** (`share` in `core.js`, Ric 2026-12-06): one found by anybody is copied into everybody's notebook, same id; never the Borrowed's slip. The dead keep their papers (`RULES.kept`).
- **Every prize's papers work the way the Crown's do** (Ric, 2026-12-09: "how the crowns papers works is how all the other missions would work"; KINGS-CROWN.md Part 1, "A prize's papers are the team's"). A new prize reuses this, not a variant of its own: its found papers in `st.found`, earned lines in `st.lines`, undroppable kinds in `RULES.fixed` and `RULES.kept`. The Crown's, as built:
- **The Crown's starting letter and confession are each player's own**, one of each a game, put in the bag by `ready` and never shared (2026-12-09: sharing them handed the lead duplicates). **The dead keep every paper** (`KEEPS` in `crown.died`: confession, note, poem, pieces, gravediggers' map; Ric, 2026-12-09: "notes and papers shouldnt drop because everyone gets them"); only the skull and the crown drop.
- **The poem (kind `scrap`, shown as "The Poem") is the crown team's once found** (`st.poem`, `poemTo`): every crown player who has gone in gets a copy and the chest line, late or dead or not. Never refill the chest or copy its candles for it.
- **Late joiners get every paper the team found** (`st.found`, `handOn` in `ready`; Ric, 2026-12-09: "give late joiners all the papers too"): the note (blank, for their own cipher), the map pieces (not if they hold the gravediggers' map) and the poem, once, and every confession line the team has earned (`st.lines`). Only papers: no search is refilled, no skull, candle or crown.
- **The Ankou is switched off** (`MOBS.ankou.off`, 2026-12-06: "he is broken"); his seat stays so other districts don't move.
- **Rubbing against a bone wall wakes the wall dead** (`MOBS.walls.rub`; off and on again on 2026-12-20, Ric: "Turn them back on"). To switch only that off, use `rub`, never `MOBS.walls.off`: the skull wall (`rise`) and the King use them too.
- **The Mare does not haunt anybody** (`MOBS.mare.haunts`, 2026-12-24, Ric: "make it so the mare desnt haunt you. i still want the guy in the circle"): she still kills the man reading in his circle and is gone; no pieces, riding or run after, from him or the priest. Don't use `off`, she is still in the game; the haunting is kept for another story.
- **The man reading's rooms are chosen, not searched for** (`READS` in `mobs.js`, 2026-12-24, Ric: "his room is too big you cant see him when you walk in. he needs to be pretty much the only thing in the room"): ten small cells with one doorway and nothing else in them, from `tools/reader-rooms.mjs` (`--check` after floor 2's ground changes). He looks up when you are in the doorway (`room`, 1.9 m), never from the tunnel going by. Seats 1, 9 and 12 have no such room near, so he does not come there.
- **La Voisin is switched off** (`MOBS.voisin.off`, 2026-12-24, Ric: "remove the poison lady from the kings crown"); kept for another prize's story, and her seats stay so other districts don't move.
- **Acolyte spawns are switched off** (`MOBS.acolyte.off`, 2026-12-07: "remove the acolytes spawns for now"); keep all their district seats so other residents stay where they are.
- **Nothing is dragged.** A click takes from a search; everything drops down **Use · Drop · Inspect**
  (no Throw there), **except the Crown's papers, which have no Drop and cannot be put down** (`RULES.fixed`, `putDown`; Ric, 2026-12-09: "you shouldnt be able to drop those type of notes"); Inspect never gives a puzzle away. Don't replace the click list with buttons.
- **Beside a search the list is Put in chest · Drop · Inspect** (`putIn`; Ric, 2026-12-24). What is put in is never lost: `refill`
  skips a box holding any of it (`b.put`), and so for a weapon left there by a swap with a full pack (`keepIn`). `RULES.fixed` and `RULES.unboxed` (the crown, the third man's skull) don't go in.
- **Papers are tucked in the notebook** (`RULES.tucked`), not in the twelve places. **The notebook opens flat**
  (`draw/notebook.js`, Ric, 2026-12-09; mockup `docs/mockups/catacombs/notebook.html`, change it first): your notes, then
  each paper taped in as crown.js draws it, index tabs down the edge, the ribbon to compare two. Its tabs and pages are
  the page's own; the cipher typed on its page still goes through `act`. Read on a paper showing (or Take it out) reads
  it beside the open pack; closing papers goes back to the pack (`body.reading`, `backTo`). Two open items at most.
- **The Cata Guide's monsters** (`draw/guide.js`, mockup `docs/mockups/catacombs/guide.html` runs the same file; Ric,
  2026-12-09: "only the ones that are active"): a page for every line of `GUIDE` whose monster is not `off: true`; never a
  second list of who is switched off. The wall dead's page is called **Skeletons** (Ric, 2026-12-22, who did not like "The wall dead"). Its photographs are `Painter`'s figures, never redrawn. In the pack since 2026-12-10, a
  fourth book in the sleeve, spine out, right of the sketchbook, sliding out on a hover (`papers.js`, `open === "guide"`); its notes are the page's own, never acted. **It flips as fast as he
  clicks** (Ric, 2026-12-22): a click while a page is turning lands it and turns the next, pages are made once and kept, and
  clicks are read where they end (`press`), never on the page's own elements. Every date in its
  accounts is real, and the red ones' page never says they can be hurt (Ric, 2026-12-10), though they can.
- The pack is drawn as a pack (loops, floor, sleeve, side pocket for the light in use, strap for the
  weapon). A candle, lantern or headlamp in use takes the pocket and the flashlight goes in the pack (Ric, 2026-12-24;
  `inHand`), but the flashlight is still outside the twelve (`torch`): never let it make the pack full.
  One light in the pocket, never two.
- **Every beam has its own switch** (`p.lamp`, `on`); **a beam in the pack is off** and drains
  nothing (Ric, 2026-12-24: "flahslight should turn off if its put in ur pack", over 2026-12-05's "should drain when in the
  backpack"). Back in his hand the flashlight is as he had it: `p.lamp` is kept, so don't clear it when a candle is lit.
- **Old paper:** `draw/aged.js`; marks come from the paper and game alone (`plan`), so dirt only adds
  marks and never moves one (`test/aged.test.mjs`). A new paper gets a `data-paper` kind.
- Keep the Jacques Francois type and paper styling.
- **The map:** four sheets folded, **no floor buttons**: halves and two bare chevrons turn pages.
  Same fold creases on every floor. Names on floors 1 and 2 only, drawn by the page from `map/names.js` (`marks`), never painted into the picture. Shafts are read live from
  `world.levels[0].downs` and `world.ramp.top`, the lower floors' from `map/floors.js` (`marks`); **Red: up · Blue: down**,
  plain blue rings; **never bake them into the picture or keep a second list.** **Rings and names keep their size on the screen
  as the map zooms** (`--kr`, at most 1.25; Ric, 2026-12-14, they were blocking the map). **Every ring holds its way's number** (Ric, 2026-12-09): one run
  through the quarry, west to east, 1–10 floors 1–2 (the descent included), 11–32 floors 2–3, 33–35 floors 3–4, the same
  number on the sheet above and below (`no` in `build-floors.mjs`, `shaftNo` in papers.js, held together by the page test). `test/page.test.mjs` checks marks, creases, names and PNG hashes. Opening the map skips drawing, but **world time,
  networking, sound and damage go on.**
- Stamina: only sprinting spends `p.wind`, and `topSpeed` follows it so the 85% rule holds; a small grey bar over your own head; no breathing.

## Settings and Controls (README, "Settings and Controls")

- **Every key, click, thumb and controller button goes through the bindings** (`ctl` in `page/controls.js`, saved as
  `catacombs:controls`) **and then the same functions** (`lamp`, `use`, `swing`, `pull`…), so through `act`. Never test
  a raw `e.code` or button number for a game action again; the page's prompts name the bound key (`kn`, `withKey`).
- **Facing the mouse is the default, and the mouse is followed even when turning with the keys** (Ric, 2026-12-06:
  "Make sure to keep following the mouse"): don't make a mode that stops it.
- **A phone's Use button says what it would do** (`useSays`, Ric, 2026-12-23), in the same words as the E line (`doing` in loop.js).
- Esc, the bottles' 1 2 3, and a controller's D-pad, A and B in menus are fixed, so nobody binds their way out of a menu.
- **The movement stick points a cursor at the active interface** (Ric, 2026-12-07). A clicks the control under it,
  D-pad moves focus, and B goes back. The look stick scrolls menus or pans maps. Use the existing interface actions.
- **Controller sprint requires holding the sprint binding** (L3 by default, 2026-12-07). The stick at full tilt walks.
  RT zooms in and LT zooms out by default, both in the cave and on the paper map. The controller guide shows the active bindings.
- **Empty hands swing** (Ric, 2026-12-22): with nothing in a hand it hangs and goes with the other leg, and standing with both
  empty he rubs them (`eL`, `eR` in person2d.js, drawing only). In the tutorial he has no flashlight till he takes it out of the nightstand.
- **The walking stick never turns him; only the look stick does** (Ric, 2026-12-08). With the look stick let go he keeps his
  last facing (`padA`). **Facing the mouse, A and D are his own left and right**, and a key press puts the controller aside
  as a mouse move does (`keyAt`), or the mouse's aim is dropped and he turns to face each step.
- **Blood streaks end with the descent, and the appearance preview uses a standing pose of its own** (2026-12-07).
  The cave stops drawing at the surface, so clear the streaks when leaving and entering. Keep the preview independent of the last player's pose.
- On a screen under 760 px wide or 560 px tall, Settings and Controls replace the menu (`#pause.open`); keep that.
- **The way back to Ric's Terminal shows on the title screen only** (2026-12-06 phone pass, redone 2026-12-13): every page
  past the title has its own way back, and the button sat over their last line. A phone on its side keeps Put away in the
  bottom right corner (README, "A phone held either way").
- **Settings and Controls are words on black, like the menu** (Ric, 2026-12-09, "A" of three in
  `docs/mockups/catacombs/settings-styles.html`, after paper: "i like the paper for the notebook but i dont like it for te
  settings. i just dont want the seetings to look ai"): a dotted line from label to value, amounts as ten bars (`barred`),
  choices as words with the menu's dash on the chosen one (`worded`), On/Off in words, a key as its name. No paper, pills,
  keycaps, boxes, gradients or glows. The dimmest words (#9c917e) clear 4.5:1 over the lit cave: measure before dimming.
  **The title's ways to them are scraps**, like Become a Cataphile (Ric, 2026-12-10: "I like the mockup look best"); only the
  way to them, never the pages.

## Sound (README, "Making and checking sounds")

- AI-generated sounds are allowed here, "not synth", with **long, detailed prompts.** Generated takes
  are listening-room candidates, credited as generated, until Ric picks. `REMADE` lists the generated
  takes; `RECORDED` the recordings kept.
- `sounds/catalogue.js`, `sounds/library.js` and `sounds/candidates/edits.json` are generated by
  `tools/build-sounds.py`; **never hand edit them.** Never cut at a round-number time: start on a
  detected onset and set a `FADE_OUT`.
- **Preserve every licence and credit** in `sounds/CREDITS.md`, including CC-BY-SA tracks and the
  **CC-BY-NC** "Stop" (S190). `sound-sources/files/` is gitignored audition material; never describe
  previews as original WAV/FLAC downloads.
- Player footfalls are quiet (a multiplier on player events only; creature cues and enemy hearing
  unchanged). Moving loops use current coordinates. Drips are sparse (25–35 s on water, 60–90 dry),
  never catching up in a burst.
- **Floor music is intermittent, never tied to an area**; streamed via native Audio, never the Web
  Audio decode cache. Title music is S186. **Exit music is undecided.** The final hall: one bell, then
  silence, music on leaving.
- **The pack opens and shuts on leather and cloth, never a zip** (2026-12-22, Ric: "i still get the grunt from getting hit"):
  a quick zip glides in pitch like a man's grunt.
- **No sound starts or stops dead** (2026-12-10, crackling on headphones): stop voices through `remove`, never
  `source.stop()` or `audio.pause()` directly; `remove(v, true)` only for mute, a hidden tab and the scripted silences.
  Music goes out over `MUSIC_FADE`. No voice past full scale; keep the limiter and soft clipper on the output.
- Door/key filenames don't identify chest actions: wait for Ric's pick before changing the chest cue.
- **The first click fetches the title's and paper's cuts, then the rest three at a time; a switched-off monster's sounds are
  never fetched** (2026-12-20, Ric: the lobby loaded slowly; "sounds not used actively in the game should not be
  downloaded"). `off` in `MOBS` is the one list: a cue is its monster's by the name before its first dash (`OWNER` for the
  rest). Never warm all two hundred together again.
- `sounds/listen.html` is the listening room: unlisted, noindex, opened from Settings.
