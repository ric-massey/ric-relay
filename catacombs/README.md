# Catacombs

A player-hosted multiplayer game being built in the Paris catacombs. What is here:
one sheet of the real tunnels, life size, inside a quarry of four floors and about 100 km of
tunnel, with things standing in its rooms, writing on its walls, weapons lying in it, something in the
part that is not mapped, and an end at the bottom. Recorded sound for the playable cast and actions,
and the King's Crown treasure run. The earlier brother-rescue proposal is parked: the current game is
multiplayer only (Ric, 2026-12-04; see Playing together). Ric is particular about this
one: **ask before making**, and his word on 2026-11-30 was "focus on polish not on adding new features
except the ones i said".

- **What is left to do, and the bugs not fixed yet: [TODO.md](TODO.md)** (2026-12-02).
- **The earlier direction proposal: [docs/DIRECTION.md](docs/DIRECTION.md)** (2026-12-01): two proposed games
  (lead your brother out; a vault run), one fixed map that can be learned, distinct kinds of place on floor 2, maps
  that are found, and keeping what you bring out. Floors 2 and 4 have been built from it; the brother mode was
  subsequently parked when Ric made the game multiplayer only (2026-12-04).
- **The sound backlog and every source link: [docs/SOUND-CHECKLIST.md](docs/SOUND-CHECKLIST.md).**
- **The boy who learns the player: [docs/ADAPTIVE-BOY.md](docs/ADAPTIVE-BOY.md)** (2026-12-05): Ric's
  design brief for a boy who tests voices and learns from encounters with him and other mobs,
  using pursuit or retreat to lead a player toward a room of children. His memory lasts across
  games and ignoring him is the escape (decided the same day). Design only.
- **The cast, measured against the Borrowed: [docs/CAST-AND-FEAR.md](docs/CAST-AND-FEAR.md)** (2026-12-06):
  every monster scored on what makes the Borrowed frightening, what that shows, and ideas to make the
  game scarier for Ric to choose from. Design only.
- **The director, the third man and the Court of Miracles: [docs/HORROR-2.md](docs/HORROR-2.md)**
  (2026-12-06): research on directors, fear, the eerie and sound, and the plan for a director per player and the
  Crown's two new monsters (the third man on floor 2, the Court on floor 3), with when each sound plays. Built on
  2026-12-06: "HORROR-2" below. The director went on 2026-12-16 and the Court with it: "No director" below.

The Arcade links to Catacombs below KONDRITE. The 2026-12-07 feature on the front door goes to that entry.
The preview is the title screen's flashlight sweeping over the map, as Ric requested. `catacombs` and `catacomb` still
open the game, now through the terminal's project list. `catacombsdebug` opens it with `?debug`. Since 2026-12-10 the
game is findable (Ric: "I want it findable"): no `noindex`, listed in the sitemap, with a share card in `assets/og/`.

## Contents

- [Files](#files), [running the tests](#running-the-tests) and [working on the code](#working-on-the-code-2026-12-12): where to start on a change
- [How it plays: what Ric has settled](#how-it-plays-what-ric-has-settled-2026-11-30)
- [The world](#the-world): the whole quarry, districts, things to search, paint and prints, four floors, floors 2
  and 4 made again, the build order and the edges
- [Who is down there](#who-is-down-there): where they are and how often you meet them, every monster as Ric settled it, batches 1 to 6, the operator, the spiritists' table
- The prizes: [the King's Crown](#the-kings-crown-built-2026-12-03) and [the Mechanic's Cap](docs/MECHANIC.md)
- [Playing together](#playing-together-2026-12-01), and [saving a game](#saving-a-game-2026-12-16)
- [Settings and Controls](#settings-and-controls-2026-12-06): keys, mouse, touch and a controller, every one changeable
- [Sound](#sound)
- [The light on Windows](#the-light-on-windows-2026-12-22): why it took over a minute, and the three lights
- [The map](#the-map) and [why it is like this](#why-it-is-like-this)

## Files

Cleaned up into folders on 2026-12-02 (Ric: "organize the files make it all pretty and organized and delete the things
that arent needed anymore"). The page stays `index.html` at the top so its address never changes. Cleaned up again on
2026-12-12 (Ric: "Organize clean it up make it easier to work on and read"): the page's styles and script moved out
of `index.html` into `page/`, and every hand-written file was laid out by a formatter ("Working on the code" below).

```
index.html          the page's markup: entrance, menu, settings, the lobby, the pack's place; loads everything below
page/               the page's own script, in ten files by job, the loading page, and its styles (page/README.md)
README.md, TODO.md  this file, and Ric's list of what is left and the bugs
rules/              what happens. Node and browser, draws nothing
map/                the surveyed sheet. Generated, never edited
draw/               what is seen. Browser only, reads the world and changes nothing
closeups/           the close-ups' pictures. Generated
sounds/             playback, the recordings, their credits and the listening room
sound-sources/      the downloader and the index of every source recording (the recordings themselves are gitignored)
fonts/              Jacques Francois and UnifrakturMaguntia, with their licences
tools/              offline builders, run by hand
docs/               plans and the sound backlog
test/               the suites .github/checks.mjs runs
```

| File | What it is |
|---|---|
| `index.html` | the page's markup (entrance, menu, settings, the lobby, the screens' places) and the order its scripts load in |
| `page/*.js`, `page/page.css` | the page's own script and styles: controls, settings, the world and `act` (every action goes through it, `page/world.js`), servers, sign-in, play, the controller, input, and the frame loop. `page/README.md` says which file holds what |
| `rules/ground.js` | the ground in 12 m pieces, read off the sheet or made from the fixed ground number |
| `rules/core.js` | the rules: bodies, light, sight, ways in, wounds, batteries, the thing, `save`/`load` |
| `rules/mobs.js` | who else is down there: the ways people walk, the four's ground, the residents, the small things. Draws nothing |
| `rules/crown.js` | the King's Crown: who leads and who aids each prize, the answers drawn from the game number, every puzzle's check, the award. Draws nothing |
| `rules/works.js` | the Mechanic's Cap: the three machines, what a hand can do to each, and the current on floor 2 (`docs/MECHANIC.md`). Where the water reaches is **generated** into it by `tools/build-flood.mjs`. Draws nothing |
| `rules/multi.js` | playing together: the host's clock and order, a guest playing it, and the list. Lockstep part Node and browser |
| `rules/proof.js` | proving a prize's moments for a site account: the page's recorder and the checker's replay (`docs/ACCOUNTS.md`), and a save's check |
| `rules/keep.js` | a saved game: made from the world, opened into a fresh one on the rules of today, everybody but the host away until they come back |
| `account.js` | the site account, if you want one: settings kept on it, the fingerprint trail and the proofs, Garnier's word |
| `plays.js` | counts trips down for Ric's Games tab (`../worker/README.md`, "Inside the games"): looks at the world once a second, never writes to it. The page tells it of deaths, ways out and saves |
| `tools/check-claims.mjs` | the prize checker, run by the `catacombs-claims` Action when the game rings for it (`../worker/catacombs.mjs`): replays proofs, writes prizes, clears old trails |
| `rules/dmath.js` | sin, cos, atan2, exp, log, pow and hypot in + − × ÷ and √ only, so every device works a world out to the same bit; and `shuffle`. Every rules file starts `const Math = Dm.math` |
| `rules/digger.js` | browser only: digs the ground in a worker, round every player and round whoever is about to appear, so the game does not stop to dig |
| `map/floors.js` | floors 2 to 4 drawn small for the maps in the pack, and floor 1 last (in the survey sheet's own box). **Generated** by `tools/build-floors.mjs` (about two minutes), never edited; rerun it when the ground changes |
| `map/floor-1.png` to `floor-4.png` | the carried maps, baked at 2580 × 1860 into compact indexed PNGs by `tools/build-map-images.py`: the tunnels, title and key; the rings and street names are the page's. Generated from `floors.js`; never edit by hand |
| `map/names.js` | the street names on floors 1 and 2 and where each lies, placed by `tools/build-map-images.py` and drawn by the page (`marks` in `draw/papers.js`, 2026-12-14). Never edit by hand |
| `tools/build-map-images.py` | offline map painter; uses Pillow in a throwaway environment and the shipped Jacques Francois font. `--check` verifies reproducible output; the game has no new runtime dependency |
| `map/map-data.js`, `map/sheet.jpg` | the surveyed levels, and the paper. **Generated** from the plates outside the repo (see The map), never edited |
| `draw/view2d.js` | the top-down picture (WebGL). Reads the world, changes nothing |
| `draw/person2d.js` | the man, the cast, shafts, weapons and everything standing in rooms, on the pixel grid |
| `draw/house.js` | the tutorial's house: its furniture and doors, and the man before he has a pack (`docs/TUTORIAL.md`) |
| `draw/things2d.js` | everything that can be gone through, shut and opened, and its inside |
| `draw/skull-wall.webp` | the continuous front-facing ossuary wall: six skulls across and five down; the crypt's bone wall, and the skulls of the numbered one; built-in imagegen artwork, prompt below |
| `draw/skull-wall-13.webp` | the Innocents' wall under its 65 click targets: 13 by 5, the numbers on real human bones; baked by `tools/bake-skull-wall.py` |
| `draw/scraps.js` | the title's and the lobby's torn notebook scraps: the paper, its pencil ring and marks, and the shadows away from the light (2026-12-10) |
| `draw/crown.js` | the crown's screens: the letters, the skull wall, the niche, the plaque, Jacques's note, the pieces table, the award |
| `draw/works.js` | the mechanic's three machine screens, everybody's hands on them, and the machines and rushing water as the walking view shows them |
| `draw/directions.js` | the work order and the three sheets of directions; the notebook mockup runs it too |
| `draw/cap.js` | the mechanic's cap, from the front and on a head at any angle; the mockup `mechanic-hat.html` runs it too |
| `draw/skull-press.js`, `draw/skull-cuts.js` | a skull pressed in the Innocents' wall: into its socket, then home or shoved back out, on one canvas over the picture. The cuts (each skull's outline and jaw) are **generated** by `tools/bake-skull-wall.py` with the picture |
| `draw/route-map.js` | the summary's map out with the crown: everybody's way on the carried maps, a pencil each, played back (2026-12-20); the mockup `complete.html` runs it too |
| `draw/papers.js` | the backpack, its pictures, the folding map, choosing a way in, the books, searching |
| `draw/notebook.js` | the notebook opened flat: your notes, every paper taped in, index tabs, the ribbon, the page turn |
| `draw/guide.js` | the Cata Guide's monsters, opened flat like the notebook: a flash photograph of each (the game's own figures) and its printed entry, only those not switched off ("The Cata Guide, the monsters' half") |
| `draw/aged.js` | old paper: every paper drawn for its size, its own wear, and dirtier the longer you have been down ("Old paper, dirtier the longer you are down") |
| `draw/graffiti.js` | the writing on walls and the pictures on floors, drawn once into one texture |
| `draw/closeup.js` | plays a close-up full screen (Full, Still picture or Off) |
| `closeups/` | the close-ups' pictures and `meta.js`. **Generated** by `tools/make-closeups.mjs` from the mockup's `closeups.json`, never edited |
| `sounds/sounds.js` | playback: Web Audio, with native Audio on `file://` |
| `sounds/sound-scene.js` | the audible scene, read off the world without changing it |
| `sounds/voice.js` | proximity voice chat in a server: a WebRTC audio link per pair, placed by distance, floor and stone ("Voices", under "Playing together") |
| `sounds/*.wav`, `*.mp3`, `catalogue.js`, `edits.json`, `CREDITS.md` | the recording cuts, and what was cut from what. **Generated** by `tools/build-sounds.py` |
| `sounds/listen.html` | the listening room: every cue and clip, raw or as the game plays it, candidates and notes |
| `sounds/library.js`, `sounds/candidates/` | the listening room's list and its audition-only candidates. **Generated**; candidates are not game cues |
| `sound-sources/download.py`, `manifest.json`, `README.md` | the downloader, and every source's creator, licence, version and checksum |
| `tools/build-house-maps.cjs` | bakes the tutorial's two maps, `map/house-1.png` and `house-2.png`, from the plan in `page/tutorial.js`; run it after moving a wall or furniture there |
| `tools/check-lights.cjs` | draws the same spots by the small lights and the whole one and compares every pixel; run it after any change to the floor shader ("The light on Windows") |
| `tools/build-sounds.py` | cuts the recordings from the gitignored downloads (`--ffmpeg <path>`, `--only <cue>…`) |
| `tools/make-closeups.mjs` | copies the close-ups the game uses out of the mockup (`--check` says if they match) |
| `tools/pixelate-closeup.py` | turns a drawn or generated picture (Gemini) into a close-up draft in the game's pixels: fitted to the three close-up sizes, near-black made background, every pixel snapped to `closeups.js`'s ramps with its checker, clean-up and outlines, and `--compare N` beside close-up N as it is now. Offline, needs Pillow and numpy; the game gains nothing to load (`docs/CLOSEUPS.md`, 2026-12-18) |
| `tools/drawn-closeup.py` | makes a close-up's moving frames from a picture of Ric's (`docs/mockups/catacombs/drawn/<n>.webp`): cut into parts (head, jaw, hands, shovel, stones) that each move, bent where it is flesh. The buried man, the wall dead and the third man since 2026-12-19; then run `make-closeups.mjs` |
| `tools/third-trail.mjs` | finds the third man's trail from the plaque about 90 s across floor 2, and where he lies, to paste into `ground.js` (`TRAIL`, `BODY`); `--check` says the trail is still open ground. About 15 s |
| `tools/reader-rooms.mjs` | finds the man reading's small bare rooms on floor 2, to paste into `mobs.js` (`READS`); `--check` says whether they still are |
| `docs/DIRECTION.md` | the direction change under discussion |
| `docs/ADAPTIVE-BOY.md` | Ric's adaptive boy encounter: early learning, voice experiments, reactions to other mobs, and leading players toward a room of children. Design only, recorded 2026-12-05 |
| `docs/CAST-AND-FEAR.md` | every monster scored against what makes the Borrowed frightening, a way to use the floors, and ideas to make it scarier. Design only, 2026-12-06 |
| `docs/KINGS-CROWN.md` | the first prize worked all the way through, in the order a player meets it, and the rules every prize's puzzles follow. Built 2026-12-03; the skull wall's later three-mistake trap and the crown's design are recorded there too |
| `docs/HOLY-GRAIL.md` | the second prize, a story mode: Marcel's last message on a terminal, his camp, a headstone riddle, his body outside the Choir, the cross won at a rigged roulette table, the key. Design only |
| `docs/CLOSEUPS.md`, `docs/closeups-sheet.png` | every mob's full-screen close-up as it is now: who, when it fires, what it shows, which are on, and the mobs with none. A list to redraw them from (Ric, 2026-12-18) |
| `docs/SOUND-CHECKLIST.md` | the sound backlog, with a checked source beside each item |
| `docs/AI-SOUND-BRIEF.md` | the prompts and lengths for generating sounds with ElevenLabs (Ric, 2026-12-04: AI-generated, "not synth"), and how a generated take reaches the listening page as a candidate. Nothing generated is in gameplay |
| `docs/HORROR.md` | research on what makes horror work (Frictional, FAITH, Alien: Isolation, Aarhus), measured against the crypt; built 2026-12-04 |
| `docs/HORROR-2.md` | the second round of horror research (Left 4 Dead's and Alien: Isolation's directors, the NPU-threat test, the dark and startle, the eerie, the statue rule, sound studies) and the plan for a director per player, the third man and the Court of Miracles; a second pass (haunted-house and film studies, reviews) gives eleven changes, P1 to P11, which Ric took, and a third pass backs them with the papers, splits shared from solo, sets the director's numbers and lists the sounds (AI-SOUND-BRIEF.md batch I). Built 2026-12-06; its "As built" has the measurements |
| [`docs/RED-ONE-HANDOFF.md`](docs/RED-ONE-HANDOFF.md) | the illustrated red one preview, its reviewed art and animation direction, sound references, and the starting points for a later gameplay pass |
| `docs/MUSIC.md` | research on horror music and when to play it (Alien: Isolation, Dead Space, Resident Evil, Silent Hill, Lethal Company, the fear studies), measured against the game, with seven proposals, all built 2026-12-04 (its "As built") |

The mockups the game was drawn from are outside it, in `docs/mockups/catacombs/`: `characters.html` (the cast; its
cards are the spec), `ground.html` (the true ground of floors 2 and 4), `cataphiles.html` (their look since
2026-12-16), `tracing-check.html`, the parked first-person table (`table.js`, `bake-table.py`, `table-play.js`) and `notebook.html`
(the notebook opened flat with index tabs down its edge and the papers taped in, the letter torn across a spread;
Ric's idea of 2026-12-09, in the game the same day as `draw/notebook.js`; change it there first, then the game)) and `settings-styles.html`
(three ways to draw Settings side by side; Ric chose A, words on black, on 2026-12-09), and `guide.html` (the Cata
Guide's monsters; it holds no copy, it runs `draw/guide.js` with the game's rules, figures and paper).
The [illustrated red one](../docs/mockups/catacombs/red-one-preview.html) is an unlisted, offline-capable preview
of the hand and face at the pack; the game plays the same thing (`papers.redOne`).
The [crown drawing table](../docs/mockups/catacombs/crown.html) (2026-12-10) is reviewed locally: **serve on localhost
and publish only when Ric asks** (Ric: "no reason to publish to the main page everytime. just do a local host").
Open `/docs/mockups/catacombs/crown.html` on the local server. It compares the current crown with proposed
pixel-art redesigns: close-up, small inventory sprites, true overhead art,
the King in his real coffin and a rotating future wearer. The lying King wears the front projection above his
brow; the overhead projection is for upright wearers (Ric: "the skeliton wouldnt have the overhead crown").
Facing, lighting, a grid, optional survivor shimmer
and transparent PNG exports help review it at different sizes. It is unlisted and works offline; the proposed
art and wearing it are not implemented in the game. Ric supplied front and overhead pixel-art references after
the fleur and blade proposals: the default is now their ornate gold crown, with a purple velvet cap, jeweled
arches and coloured stones. It covers the head rather than leaving an open ring. The earlier blade and fleur
styles remain selectable across all views and exports. The two transparent PNGs and their imagegen prompts
are documented in [the mockup's asset notes](../docs/mockups/catacombs/crown/README.md). Its optional
`node docs/mockups/catacombs/crown/build-data.mjs` refresh embeds the source PNGs for canvas use from `file://`;
no app build is needed.
**Smooth crown** is a further local preview (Ric: "the small one was smoother in rotation ... used up the full
pixels"): a side-by-side comparison of the 14-pixel game-grid crown and the full overhead image rotating over
the same coarse character. Smooth mode uses the displayed size and device pixel density, with one-degree
Facing control, the eight directions and PNG exports following the selection. The lying King still wears the
front view. No game renderer or equipment rule is changed.
Follow mouse is on by default after Ric reported stutter: each live preview faces the cursor from its own
centre. Timed turning is optional and starts off; Facing selects a fixed angle. Static art is cached and
offscreen moving previews are skipped during mouse updates, while the eight-direction shelf remains fixed.
Ric then narrowed the design work to "just the tiny top view ... like maybe 28 pixels": `Tiny crown` now
compares a dedicated 28 × 28 wearable sprite with the original overhead art, at the same head size. The new
sprite has broad purple panels, two gold arches and a clear centre ruby. Both large references and the lying
King's front crown retain their art. Ric then supplied the exact tiny image to use: `tiny-supplied.png` is now
an option (the latest 1024-square "try this" image), copied unchanged, with its square frame and centre preserved through rotation. Its black backdrop
is keyed transparent when drawn over a character. The crown uses the same standing head pose as the character
painter so it stays attached as facing changes; the earlier 14/28-pixel drafts remain optional. `Save still
sprite PNG` exports the selected source as rendered with transparency. The supplied image is sampled directly
with nearest-neighbour filtering during rotation and attachment, preserving its sharp pixel art; no reduced
texture or blended colours are used for it (Ric: "this exact image ... the same exact pixel art").
The default is now `tiny-from-mockup.png`: the 20-square crown captured directly from the small character's
renderer (Ric: "pixel for pixel", clarified "from the mockup page"). Its existing pixels rotate as one image;
the screenshot is not used as an asset. The original supplied image remains selectable.
Ric: "make it higher quality while keeping it pixel art"
and "we need the crown from the top down view since characters will be able to wear it in the future."

### Running the tests

| Test | What it holds |
|---|---|
| `test/walk.test.mjs` | the rules: `node catacombs/test/walk.test.mjs`, about 23 minutes in the full parallel check run on Ric's desktop, measured 2026-12-03 (the older three-and-a-half-minute figure is superseded) |
| `test/save.test.mjs` | a saved world goes on exactly as the original, three people on the lower floors. About 40 s |
| `test/multi.test.mjs` | a host and two guests over a pretend wire: joining late, actions, leaving, drift put right. Seconds |
| `test/weak-line.test.mjs` | a pretend 5G line: steps played out evenly, missing ones asked for again, a slow phone drawing itself ahead. All on a pretend clock, so a busy computer cannot fail it (2026-12-25). Seconds |
| `test/crown-art.test.mjs` | the King's Crown is the ornate crown everywhere: the baked 144 and 48 px pictures are the crown mockup's own, close-ups take the big one. Seconds |
| `test/signin.test.mjs` | signing in, making a ricmassey.com account, a forgotten password and coming back from an email's link, against a stand-in account service. Seconds |
| `test/works.test.mjs` | the Mechanic's Cap: all three machines fixed alone, three hands at once, the current (on you and on monsters), the lamps, no Thing, the washerwoman from her first hum to letting go, floors 3 and 4 shut, a save in the middle, and a hand that is not one refused. Seconds |
| `test/lobby.test.mjs` | the lobby's servers and saves stay put when the list is heard again (`settle` in `page/servers.js`). Seconds |
| `test/bell.test.mjs` | a page with a crown or a save waiting asks for its check at once (`ring` in `account.js`), a few times and no more. Seconds |
| `test/wear.test.mjs` | only an account's crown is worn, on any browser; never one the browser says it has, signed in or out. Seconds |
| `test/keep.test.mjs` | a saved game opens into a fresh world where everybody stood, with what they had; an older save opens, a newer one is refused; coming back as who you were over a pretend wire; the checker's save checks. A minute |
| `test/claims-saves.test.mjs` | the checker against a stand-in for the account service: a forged save refused, a carried-on game confirmed, a crown carried out after a save kept once, under the first game. Seconds |
| `test/proof.test.mjs` | a crown carried out replays from its proof, and every made-up claim is refused (another account, an edited world or step, a missing fingerprint). Seconds |
| `test/page.test.mjs` | the page and the pack on stand-in elements, no browser: dying, giving up, the far light, the pack's lists and no dragging, every script parses, the close-ups match. Seconds |
| `test/sounds.test.mjs` | shipped clip integrity, cue routing and the playback lifecycle |
| `test/voice.test.mjs` | proximity voice between three people on a pretend wire: who hears whom how loud, who offers, voice off, the microphone, leaving, and never a write to the world. Seconds |
| `test/weapons.test.mjs` | every weapon: the same damage a second, no friendly fire, fists, the sledgehammer, guns, rounds before a gun. About a minute |
| `test/crown.test.mjs` | the complete crown run, walkable puzzle places, three wrong skulls releasing three real skeletons, saved/shared attempts, multiplayer chase parity and the actual screen markup |
| `test/meet.mjs` | a measurement, run by hand and not in the checks: how long a walker goes on each floor before meeting somebody who lives there (TODO "In order" 3). About four minutes |
| `test/playtest.mjs` | a playtest, run by hand and not in the checks (2026-12-05, Ric: "do a playtest yourself and follow the goals ... tell me how scary it is"): two players take the King's Crown on the real ground, the lead hearing through the game's own sound system and seeing what is in their lights, and it prints the timeline, deaths, close-ups, what was seen and heard, and a minute-by-minute table. `node test/playtest.mjs [game]`, about three minutes. The bot cannot work a squeeze, so it is carried 3 m past one and says so; it knows every answer and never gets lost, so real play is longer. It runs `sounds.js` on the game's clock, `setInterval` included, and hooks its `play`; if the hook's line in `sounds.js` changes it stops with an error rather than hearing nothing (both broke silently until 2026-12-15) |
| `test/arrivals.test.mjs` | the five-minute Borrowed on floor 2 and red ones on floor 3: exact boundaries, separate player clocks, returning, no repeats, and save/load parity. Seconds |
| `test/director.test.mjs` | what comes to you since the director went (2026-12-16): the Borrowed and the red one again after 10 to 15 minutes, the third man with the red candle and his scare when it burns out, the red candle's 4 minutes, the wisp and the Court off, the Borrowed's two lines, a save in the middle. About a minute |
| `test/reds.test.mjs` | the red ones: a visit for everybody, hit off, what they never take, the pack, the laughing, the crypt, the twenty or thirty on the way out, and saves in the middle. About ten seconds |
| `test/monsters.test.mjs` | the cast's health and what each leaves, the thing's 500, the priest, the red one, the Choir, the Borrowed's pranks, the Cata Guide, and a swing that reaches nothing changes nothing. Seconds |
| `test/guide.test.mjs` | the Cata Guide: a page for every line of GUIDE, none for a monster switched off (`off: true`), a photograph for every page with a line |
| `test/dmath.test.mjs` | the same maths on every device (`rules/dmath.js`): sin, cos, atan2, exp, log, pow and hypot within an ulp or so of the engine's, and no engine maths, `**` or sorting by dice left in the rules. Seconds |
| `test/digger.test.mjs` | the ground dug in a worker (`rules/digger.js`) is, to the bit, the ground the game digs; a piece dug while a gate moved is dropped; nothing in the world changes; a player running about another floor does not stop your game; five in five places are each dug for, nearest first. About a minute |

`test/page-source.mjs` is not a suite: it hands the tests above the page's files (`pageScript`, `pageText`) and `flat`, for a
test that looks for a piece of code as text.

All automated suites above run in `.github/checks.mjs` (`meet.mjs` and `playtest.mjs` are separate manual measurements). Serve the repo (`python -m http.server 8000 --bind 127.0.0.1`) and open
`/catacombs/` to play; Web Audio needs a server, `file://` falls back to native Audio.

### Working on the code (2026-12-12)

How the pieces talk, in one breath: the **rules** (`rules/`) make a world and change it; the **page** (`page/`) turns
keys, clicks, thumbs and controllers into named actions and hands every one to `act` (`page/world.js`), which runs it
at once alone or sends it to the server so it happens at the same step for everybody (`rules/multi.js`); each frame
(`page/loop.js`) steps the world, turns the rules' events into words, sounds and screens, and asks **draw** (`draw/`)
and **sounds** (`sounds/`) to show and play the world, which they read and never change. Anything the rules change is
in `save`/`load`; anything only this browser keeps (settings, controls, pencil marks) never goes through `act`.

Where to start on a change:

| To change… | Look in |
|---|---|
| what a monster, item, floor or puzzle does | `rules/mobs.js`, `rules/core.js`, `rules/ground.js`, `rules/crown.js` |
| how something looks in the cave | `draw/person2d.js` (people, props), `draw/things2d.js` (what opens), `draw/view2d.js` (the picture) |
| the pack, map, notebook, Cata Guide, crown screens | `draw/papers.js`, `draw/notebook.js`, `draw/guide.js`, `draw/crown.js` |
| a key, button or setting; the menus | `page/controls.js`, `page/world.js`; the markup is in `index.html`, the look in `page/page.css` |
| the lobby, servers, hosting, your name and looks | `page/servers.js`, with `rules/multi.js` |
| what the screen says when something happens | `page/loop.js` (the events), `page/world.js` and `page/play.js` (the words) |
| a sound | `sounds/sounds.js` (what plays), `sounds/sound-scene.js` (what is audible where) |

**The layout is Prettier's** (2026-12-12), so a file reads one statement to a line rather than several crammed
together. It is run by hand when a file has drifted, never as a build step, and nothing in the game needs it:

```
npx prettier@3 --print-width 120 --arrow-parens avoid --trailing-comma none --write catacombs/page/*.js catacombs/page/page.css \
  catacombs/rules/*.js catacombs/draw/*.js catacombs/sounds/sounds.js catacombs/sounds/sound-scene.js catacombs/sounds/voice.js catacombs/account.js catacombs/plays.js
```

Never run it over the generated files (`map/`, `closeups/meta.js`, `sounds/catalogue.js`, `sounds/library.js`): their
builders write them. The baked crown in `draw/papers.js` carries a `prettier-ignore`, so `tools/bake-crown.py --check`
still matches. A test that looks for code as text flattens it first (`flat` in `test/page-source.mjs`), so look for
the one-line form.

## How it plays: what Ric has settled (2026-11-30)

- **2D first, 3D after, one game.** 2D is straight top down and is what a phone gets; on a computer
  you will choose 2D or first person. So `core.js` (the rules) draws nothing and knows metres, and
  each view only reads it. Don't put a rule in a view.
- **Directed sight**: "you cant see super well except for where your looking". Clear ahead, gray and
  dark at the sides, nothing behind. Sight and light are separate things.
- **Pitch black without a light**: "you can still see your guy thats it", and "pitch black even on the
  tunnels youve gone through to make it more likely you get lost". So no map memory and no feeling
  your way. Both were built first and taken out; don't put either back. Clicking is the flashlight.
- **W walks toward the mouse** and S away from it. **A and D are his own left and right**, square to the
  way he faces (Ric, 2026-12-06: "make it so left is left to the character when in mouse mode ... and not to the
  screen", reversing his earlier "not to the character"). Left Shift runs.
- **A wall shows the moment the beam is on it**: "i dont like the walls slowly becoming available". The
  beam has a narrow edge, and a wall is never dimmed for being at a shallow angle.
- **The flashlight stops at 5 m**, always short of the edge of the screen. "you cant see as far as your
  screen." Change the zoom and check the two against each other. **The camera opens at its closest old setting, 10 m
  across the short side, and goes in to 5** (Settings → Camera; Ric, 2026-12-05: "i always have it at the closest. so it
  just needs to be initially zomed in to the clossest. with the ability to zoom way more in"). From 10 out the beam still
  stops short of the edge; closer than about 8.5 it runs off the top and bottom, and that is the player's own choice.
- **Too narrow means sideways**: "having to move sideways and not being able to look at where your
  going", and the flashlight "he has to put down".
- **The man** is pixel art, seen from straight above, with a backpack and a flashlight and no gun, in
  the spirit of a sprite sheet Ric showed and **not a copy of it** ("dont coppy but i like this look").
- **Real Paris, 1859, "bent for play"**: traced exactly from the survey, and tunnels may be joined
  where the real one dead-ends badly. Set **today**.
- **True scale**: a kilometre takes twelve minutes. Massive; 10+ hours to reach him.
- The tunnels are fixed; **what is in them changes** each game.
- **Several levels**, by wells and manholes you press a button to climb. Below the real ones:
  older quarries, a flooded level, a 20th-century level, and something that shouldn't exist.
- Invented connections are both: dug crawls on the real level, big crossings through the deep ones.

- **Multiplayer only, one world.** Everybody plays the same live map, so **nothing may pause it**: menus,
  the pack and the map all leave it running. There will be **an end** eventually. Since 2026-12-01 there is a
  network, KONDRITE's way: one world per server, which lives in its host's page (see "Playing together" below).
- **You enter from the top.** Going in, you choose one of six real shafts on the map; you can climb back
  out of any of them and go in at another; when you die you choose again. No camps, no beds, no waking
  up down there (built and taken out 2026-11-30: "you dont start sleepinbg there"), and not sealed in.
- **Everything is in the backpack** (B, or the Pack button on a phone), with a picture of each: the map,
  a notebook, a sketchbook, a **first aid kit**, chalk, and since 2026-12-01 **three sets of batteries and 25 matches**, no longer
  unlimited ("Lights", below). A weapon hangs from the loop.
  A set lasts ten minutes of light (seven until 2026-12-24, Ric: "make the flashlights last 10 min instead of 7") and takes 2.6 s in the dark to change. Going flat, the light does not
  flicker (Ric, 2026-11-30). **Since 2026-12-17 its brightness is the set's charge** (Ric: "the brightness of the
  flashlight directly coorispoinds with the percentage"): at 60% it is 60% as bright and its reach comes in with it
  (`power`, `reachOf` in `core.js`); it used to stay full until the last quarter. **Every set keeps its own charge**
  (`charge` on the thing, none = full): the pack shows it ("Batteries (63%)"), sets of the same whole percent stack in one
  place and others take a place each (`placeOf`); changing them puts in the set you tapped, or the fullest, and the set
  that came out goes into the pack at what it had left, flat ones too, or at your feet if the pack is full (`change`;
  `test/cells.test.mjs`).
- **The first aid kit** (Ric, 2026-11-30): everybody starts with one. It gives back what is missing, up to
  all of him, and is used up by that much: hit for a quarter, it mends the quarter and three quarters are
  left. It stops the bleeding too. It says roughly how much is left in words, never a number (`patch`).
- **Until the pack has been opened once, the game says how** (B, or Pack on a phone), a few seconds in and
  twice more 45 s apart. Remembered in this browser (`catacombs:packed`).
- **A phone gets Menu, Pack and Light on the screen** (Menu holds Settings and Controls; where they sit, how big
  they are and which hand walks are the player's since 2026-12-06, "Settings and Controls" below), and **the first finger to touch the
  screen decides it is a phone**, whatever the browser said at load (2026-12-03). Ric's phone said it had no touch
  screen, so his thumbs walked him and none of the buttons ever showed (Ric: "Mobile doesn't have a way to open
  maps or backpack or anything"). A mouse click goes back to the keys, for a laptop with a touch screen.
  On his iPhone the buttons still did not show while "Tap Pack" did, in Safari, Chrome and the home-screen app
  alike, and Chrome on a computer could not make it happen; so the buttons are looked at again four times a second,
  and `?debug` writes on the screen any error and why they are on or off (open, cause not yet known).
- The sketchbook's page is fitted inside its box, so a mark is placed against the page itself, not the box;
  measured against the box, a mark at the edge landed an inch toward the middle.
- **The map pulls out of the pack and is lit by the mouse.** It marks your place while you are on the
  sheet; off it, it says so and marks nothing. Nothing in the pack can be read without a light.
- **Health nobody can see.** Three blows kill. It shows as blood: on the ground, on his coat, running
  down the screen on the same pixel grid, and in a slower man. It clots and slowly mends.
- **When he walks, the arm goes with the opposite leg** ("easy mistake for an llm"), whichever way he
  is stepping.
- **The scary things are in the unmapped parts**; "mapped area should still have where you are".
- **Multiplayer eventually, and a map that grows**: so the rules take any number of players, and the
  ground is made in pieces. Don't write anything that needs `world.me` or the whole map at once.
- **The camera shows where the flashlight fades out**, and it fades "more like real life": a bright
  middle, spread round it, falling off as the square of the distance, gone by 5 m. 5 m is his number.
- The sheet first, then invented ground beyond it. The other 16 plates wait.

## The world

### The whole world (2026-11-30)

Ric: "if the world is done it should be 100+km of tunnels. it should have multiple levels. and weird
things that dont make sense. there should be graphiti statues. like the world need to be build
beautifully", and from the turn before, weapons and an end.

How many floors and how much tunnel there are is now "Four floors" below; what follows is still true.

- **The end** is a round hall with a ring of pillars on the bottom level, about 540 m from the sheet,
  with a pack like his and his flashlight still on. Walking into it ends the game: "His flashlight is
  still on." **That text is a placeholder**; the story is Ric's to write. The test walks the plan
  from the top to the end through shafts.
- **What stands in rooms is rock left standing** (or a thing brought down), so it is stone in the
  distance field: bodies go round it and it throws a shadow in the beam. 31 kinds: tomb figures,
  angels, a carved fortress, a quarryman, a face cut in the floor, barrels and a heart of bones,
  cairns, a table laid for ten, a ring of twelve chairs facing in, a piano, a door standing in its frame
  that light comes out from, a bath with a duck in it, a television showing static, a lamp plugged into
  nothing, a dress form, a grandfather clock on its back running backwards, steps down that stop in
  the floor, a bicycle, a telephone, bottles, candles somebody left burning, and
  pictures on floors (an eye, a spiral, a sun, a chalk outline, hopscotch, a compass rose, a sea, and
  a hole that is paint). Each level has its own mix (`SETS`). Nothing is placed on the surveyed sheet
  but its six chests (above): it is the real place.
- **Writing on the walls** (`graffiti.js`): 336 strips in a five-pixel font, because seen from above
  only about 20 cm of a wall shows. People's tags and directions, the quarry inspectors' street
  plaques (real streets: the inspectors cut real street names into the rock), the 1910 flood line, war
  shelter signs, and at the bottom things like "tu es déjà venu". The names are made up. Nothing is
  painted on bones except at the bottom.
- **Lights**: candles, lamps, a television and the end throw their own light, each its colour, four at
  a time, and a candle flickers on its own. Dust hangs in the beam (not with Steady light on).
- **Weapons** are a knife, a crowbar, an iron bar, a quarryman's pick and a sledgehammer, found by searching (below),
  never lying loose, and the baseball bat, only ever traded from a cataphile. E picks up one somebody dropped and it
  hangs from the loop on the pack; one at a time, and picking up another drops the first. Space or right click swings
  it (Swing on a phone, now always shown, since with nothing on the loop you swing your fists). It lands a moment after
  the swing starts, in an arc where he looks, and hurts anybody in it; a swing is heard (2 to 12 m). **The thing cannot
  be killed**: hit, it runs; hit for a whole person's worth, it goes for two to three and a half minutes. Dying drops
  what you carried. What lies where is this world's own dice (`game`), so the tunnels stay the same and what is in
  them changes, as Ric said.

### Every weapon (2026-12-02, TODO.md "In order" 1)

Ric's answers, built the same day ("build all of 1 please"); `test/weapons.test.mjs` holds all of it.

- **The longer the wind-up, the harder the hit, and every swung weapon does the same damage a second** (Ric: "all of
  them except for the gun need to have the same dps"; "if you cant dodge them then they cant do much damage", with a
  reaction time of about 0.25 s and the connection's delay on top). 40 a second; wind-up is damage × 0.0062 s.
  Knife 20, pick 65 at 0.4 s and sledgehammer 98 are Ric's numbers; the rest follow from the rule. Anything over 70
  winds up at least 0.5 s. You have 100.

  | | damage | wind-up | recovery | a swing every | reach | heard from |
  |---|---|---|---|---|---|---|
  | fists | 10 | 0.10 | 0.40 | 0.50 s | 0.6 m | 2 m |
  | knife | 20 | 0.12 | 0.38 | 0.50 s | 0.72 m | 4 m |
  | bat | 30 | 0.19 | 0.56 | 0.75 s | 1.05 m | 8 m |
  | crowbar | 35 | 0.22 | 0.66 | 0.88 s | 1.0 m | 9 m |
  | iron bar | 40 | 0.25 | 0.75 | 1.00 s | 1.08 m | 9 m |
  | pick | 65 | 0.40 | 1.23 | 1.63 s | 1.15 m | 10 m |
  | sledgehammer | 98 | 0.60 | 1.85 | 2.45 s | 1.25 m | 12 m |

- **Fists** do 10 (Ric) and are slower than the rest, 20 a second, so bare hands never match a weapon. A punch is the
  fist drawn back and thrown straight out.
- **No friendly fire** (Ric, 2026-12-08: "players can't damage other players"): swings pass through the other
  players and rounds go past them (`aim` skips players), so weapons only hurt the Thing and the mobs.
- **The sledgehammer knocks you down for 1.5 s** (Ric): flat on the floor, no moving or swinging, then up. Its
  recovery is longer than that, so one sledge cannot land twice before you are up. It goes further back before it
  comes over than the lighter ones.
- **Guns.** A round does 75 (Ric), the hooded men's included (theirs did 36, the blow every monster does). With a gun
  on the loop **a line runs from you to where the round would go**, the first body in the way or the wall, up to 60 m
  (Ric: "a line to as far as you can see of where the bullet will hit"). It is `aim` in `core.js`, the same function
  `fire` uses, so the line is the shot: no dice, no spread. Yours only. Each shot is **a second of raising the gun**
  (Ric: "a 1 sec animation of you raising the gun"), round by his left, out straight, a kick and a flash, held a moment
  and lowered. The tracer and the bang are the hooded men's own (`mobs.js` `shots`), and **a shot is heard 100 m off**
  (Ric suggested it; a pistol is about 160 dB and stone carries it further than open air): the sound's range, and the
  thing's hearing. An empty gun is loaded from the pack (2.2 s, as many as it holds), and clicks if there are none.
  Three guns, one kind of round:
  - the **pistol** (holds 8), only in floor 4's chests, one chest in four (Ric: "maybe only on level 4 in a few chests
    … 25% chance"), with 0 to 2 rounds in it. Floor 4 has about five chests, so a game has one or two.
  - the **bolt-action rifle** (holds 5), off a hooded man you kill, with 4 rounds in it (Ric: "if you kill a hooded guy
    you should be able to take his weapon"). Once a man: they come back after an hour, and six rifles an hour would
    make guns common.
  - the **revolver** (holds 6), won at the roulette table with 2 rounds. The table is not built, so nothing gives it
    yet. The pistol's floor and the hooded men are the two exceptions to "guns only on floor 4" (Ric).
- **Rounds** turn up loose, more often than guns, **at most 10 carried** (Ric), counted in one place in the pack like
  matches. Only where they fit (Ric: "they shouldnt be in every bin they should be in certain areas that fit the
  areas"): on the dead and in their bags (floors 2 to 4), more in the war's bunkers on floor 3, and in floor 4's chests
  and bags; never in skeletons, buckets, barrels or carts, never on the first floor. `RULES.ammo` is tuned so **about
  half of runs see rounds before they find a gun** (Ric: "a 50/50 chance on seeing beofre you get a gun"): the test
  walks twelve games forty times each, 18 things searched a floor and floor 4 until the gun, and gets 49%.
- **Same in single player and multiplayer**: one set of rules, through `act` like every other action.
- **Not done**: monsters have no health yet (decided with Ric in TODO.md "In order" 2 on 2026-12-02, not built), so against them any hit does what any
  hit did; no new sounds for loading, an empty click or the sledge (Ric chooses recordings); the revolver waits on the
  table.

### Districts, so you know roughly where you are (2026-11-30)

Ric: "Trash shouldn't be everywhere ... it should be essentially biomes so you can get an idea of where you
are sometimes." The first version cut every level into even 90 m cells; Ric: "It should be at random not
evenly split 90m area. You need to do research on the real catacombs."

- **Any size, any shape** (`district`, `centre` in `ground.js`): centres on a jittered lattice 55 m apart,
  each with a reach drawn so most are small and a few are huge, a spot belonging to the centre with the
  least d² − w² (a power diagram), measured from a spot pushed about by noise so no border runs straight.
  The test samples the top level: 91 districts, the smallest tenth under about 400 m², half under about
  6,800 m², the biggest about 47,000 m², and borders along one line 10 to 196 m apart.
- **What they hold comes from the real quarries.** What was read, and what each finding became:
  - Most of some 300 km of galleries is old stone few people reach; the inspectors (the IGC, from 1777)
    engraved dates and the street above on the walls of what they consolidated
    ([Mines of Paris](https://en.wikipedia.org/wiki/Mines_of_Paris)). So the commonest districts are
    **remote** (bare, nearly nothing on the floor, and the writing on the walls the old dates and street
    plaques rather than tags: `old`) and **trodden** (the ways cataphiles use: candle stubs, some tags).
  - Cataphiles have an unwritten rule against littering and hold clean-ups; the rubbish was seen in a heap
    by the hole used to get in ([Cataphile](https://en.wikipedia.org/wiki/Cataphile),
    [cafebabel](https://cafebabel.com/en/article/journey-to-the-centre-of-paris-an-evening-with-a-cataphile-5ae00b9cf723b35a145e7b1e/index.html),
    [The New World](https://www.thenewworld.co.uk/going-underground-the-catacombs-of-paris/)). So rubbish
    is in the **rooms** and **camps**, and on the surveyed sheet where people come in, not along the ways.
  - The rooms people meet in (La Plage with its sand and wave fresco, the Cinema, the Chateau, Salle Z,
    the Cellier) carry the paint, the candles and the parties
    ([Sortiraparis](https://sortiraparis.com/en/arts-culture/histoire-patrimoine/articles/213786-did-you-know-3-uncommon-stories-about-the-paris-catacombs),
    [nss magazine](https://www.nssmag.com/en/lifestyle/36838/the-hidden-side-of-the-catacombs)). So
    **rooms** districts: tags on nearly every wall, floor paintings, bottles, candles.
  - Only about 1.5 km of the tunnels hold bones ([Atlas Obscura](https://www.atlasobscura.com/articles/soaked-to-the-bone-a-not-strictly-legal-descent-into-the-secret-catacombs-of-paris)
    and others). So a **bones** district is rare and small (8 to 30 m of reach); on the top level of the
    test's seed there is none at all.
  - Water lies in patches, ankle then knee deep, in places to the neck; some galleries flood
    ([cafebabel](https://cafebabel.com/en/article/journey-to-the-centre-of-paris-an-evening-with-a-cataphile-5ae00b9cf723b35a145e7b1e/index.html),
    [Sortiraparis](https://www.sortiraparis.com/en/what-to-visit-in-paris/history-heritage/articles/349498-the-forbidden-catacombs-what-the-largest-underground-labyrinth-in-paris-is-really-hiding)). So **wet**
    districts: standing water on the floor (the same water as the flooded level), and you wade slower
    and louder there (`zone` in `core.js`).
  - Pillars left in the rock, pillars of stacked blocks, and from the 18th century dry-stone walls with
    rubble packed behind them (hagues et bourrages); collapses (fontis) leave bell-shaped holes
    ([Mines of Paris](https://en.wikipedia.org/wiki/Mines_of_Paris),
    [catacombes.paris.fr](https://www.catacombes.paris.fr/sites/default/files/2021-08/Dossier%20P%C3%A9dagogique.pdf)).
    So **work** districts: rubble, the quarrymen's tools, carts and ladders.
  - Shelters were fitted in the quarries for the war, with painted signs; one under the Lycee Montaigne
    still has German arrows and "no smoking" ([Sortiraparis](https://www.sortiraparis.com/en/what-to-visit-in-paris/history-heritage/guides/270177-world-war-ii-bunkers-buried-beneath-the-surface-of-paris)).
    So a rare **shelter** district on the top levels: benches, helmets, doors.
  - **camp** is kept, rare, for people who stay down for days (Ric asked for beds earlier). Not
    something the sources describe much; it is a guess, said so here.
- The picture reads districts too: an 8 × 8 grid of 4 m squares round him (`ZN` in `view2d.js`, filled
  from `world.zone`) says how much of each wall is painted, whether there is water, and how much of the
  writing is old inscription rather than tags.
- Tunnels have eight spots for something each, hall things lie in groups (a camp in a corner, crates by
  a wall), things on the floor take light the way the floor does, and bones are drawn bigger and paler.
  Those came from looking at the first pictures.

### More to look at, and things to search (2026-11-30)

Ric: "Add more random graphite I don't want anything to really feel like the same thing. Decorate areas
that you haven't decorated. Make sure in the areas you generated there is massive open areas. And add
chests beds trash look at what is in catacombs. And there needs to be stuff that you can search through.
Dead bodies skeletons on the floor. So you can find weapons. And they need to be hard to find."

- **Graffiti is made up, not listed.** 220 of the 336 strips are built from syllables, phrases, places,
  years and 30 spray colours; the rest are street plaques (26 real streets of the area, with years),
  flood marks, war signs and the bottom's lines. Where a tag is painted the picture turns its colours
  round the grey axis by a hash of the spot, sometimes paints it twice as wide, shifts and lifts it, and
  lays a second, shorter layer over the first, so writing lands on writing. 24 more floor pictures are
  made up too (arrows, footprints, splatters, words, mandalas, rugs, chalk circles, targets, a moon, a
  hand, noughts and crosses), recoloured the same way. Eight floor pictures show at once.
- **Massive open areas: halls** (`hall` in `ground.js`), on their own lattice 140 m apart: 25 to 60 m
  across, a ragged edge (square in the war level), pillars on a grid (dry stone, concrete in the war,
  bone at the bottom), heaps of fallen roof, and 6 to 26 things on the floor. 21 on the top level, 75
  in all. The test holds 17 of them over 36 m across on the top level with 97% of their middle open.
  A lattice room inside a hall leaves its things to the hall.
- **Everywhere else is decorated too.** Every tunnel has up to four things along it (`litter`): cans,
  bottles, paper, stones, candle stubs, rags, spray cans, rubbish bags, bones, skulls, rope, helmets,
  buckets, painted floors. About 110 a kilometre on the top level. The surveyed sheet gets
  only what people drop (cans, bottles, paper, stones, stubs), and nobody lies there. The one thing that stands
  there is six chests (Ric, 2026-12-02: "No first floor needs chests too"; until then floor 1 had none, floor 2 23,
  floor 3 7, floor 4 1). They are picked like the shafts down: open ground on the sheet with 1.5 m clear all round,
  so none closes a tunnel, as far from each other as they can be, kept 25 m off the ways in and 8 m off the shafts
  (`chests0` in `rules/ground.js`; how many is `SHEET_CHESTS`, chosen at about one a kilometre). Each is stamped into the
  sheet's floor as solid as a chest below, and searched like one. The sheet's walls are not touched.
- **What people leave and what the quarrymen left**: mattresses, sleeping bags, camps (a mattress,
  candles burning, cans, a stove), rubbish, crates, chests, barrels, buckets, rope, helmets, ladders,
  ore carts on rails, benches cut in the rock, stoves. Each draws a little differently (`s`).
- **Searching** (Ric, 2026-12-01: "it needs to be like a thing that pops up  you have to drag the stuff you want into
  your bag and the slots take a secound to fell each one at a time so that you cant grab everything in an instant").
  E on a body, a skeleton, a bag, a chest, a crate, or one of the containers below opens it beside the pack (`search` in `papers.js`). It has 3 to 6
  places (`RULES.slots`); each takes a second to turn over, two in the dark, one at a time (`rummage`), and fills as it
  does. What turns up is taken into the pack with a click (Enter, by the keyboard); it was dragged in until 2026-12-04, when
  Ric took dragging out of the pack both ways: "This mechanic has been finicky". A weapon goes in his hand and the one
  there into the pack (Ric, 2026-12-22, who took its going back in the chest for a bug); with the pack full it is left in the
  place, and anything else stays where it is. In the pack a weapon has **Hold**, and the one in his hand **Put in pack**
  (`wield` and `sheathe` in core.js); a gun keeps its rounds. Walking off, E, Esc or being hit ends it, and what was
  turned over stays so, for anybody; what is left in it can be taken later, by anybody. It is heard 5 m off while he is
  turning things over, and the world goes on. **Weapons are only in these, and as seldom as before**: a body 16%, a
  skeleton 7%, a chest 22%, a crate 13%, a bag 18% (`RULES.luck`, chosen). The rest is in `RULES.stuff` (chosen too):
  bones, skulls, tins, bottles, chalk, now and then a first aid kit partly used, and mostly nothing. Bones, skulls, tins
  and bottles can be carried and put down, and since step 4 can be thrown to make a noise, or laid as a trail. Nobody searchable lies in a squeeze.

- **What can be gone through is drawn in `things2d.js`** (Ric, 2026-12-01: "design the stuff a bit nicer  like the
  chest and the trash and anything you can search through   add polish"). On the floor: chest, crate, bag, skeleton, body,
  trash, barrel, bucket, cart, mattress, sleeping bag, helmet, bones and skull, shut and (where it can be) gone through,
  each a little different by its seed. `person2d.js` hands over its brushes (`tex` colours a pixel at a time: grain, weave,
  creases) and these replace its own drawings of the same names. Opened: each kind has its own inside (`panel`) and its
  own covers over the places (`cover`: cloth, straw, a buckled pocket, a coat's pocket, dust and stone), drawn back as
  each is turned over. A new kind of thing to search needs all three; `page.test.mjs` fails if one is missing.

### Paint on the walls, footprints, and the pack (2026-11-30)

Ric: "The graphite should mainly be on the walls. And also there should be footprints that fade after a while."

- **Floor pictures are rare now.** Every list, the level's own and each district's, weighs a picture on the
  floor at 12% of what it says (`FLOOR` in `ground.js`), and the walls carry more: the trodden ways, the rooms
  and the camps paint more of their walls (`tg`).
- **Walls are what the district is.** Bone walls had been laid by noise over about a quarter of every
  generated wall, and bone walls take no paint, so whole rooms districts came out bare. Now a wall is bone
  only in a bones district, dry stone with packed fill in the work districts, concrete or cut blocks in a war
  shelter, and plain cut rock elsewhere (the `kind` loop in `make`, `ground.js`).
- **Footprints** (`prints` in `core.js`, `steps` in `view2d.js`): every step leaves a boot print, sole and
  heel, left and right of the way he went, about 30 cm long. They darken the dust they are pressed into, so
  they are lit as the floor is, and they fade out over four minutes (`RULES.prints`, 240 s, chosen). None are
  left in standing water; for fourteen steps after coming out of it they are darker and wet
  (`RULES.wetSteps`). Everybody's prints are kept, so in a shared world you would see somebody else's trail.
  The test walks him and checks the prints alternate, point the way he went, are gone after 240 s and are
  never left in water.
- **The floor decides what a print is** (Ric, same day: "Footprints shouldn't work in water and work best in
  mud and don't show up on stone. Like real life"). `floorAt` in `core.js` says what is underfoot — water,
  mud, stone or dust — worked out with the same hash and noise the picture uses, so a print lands on what you
  can see. Mud (round every puddle, and the dry islands in standing water, now drawn dark with a dull shine)
  takes the deepest print and keeps it 10 minutes; dust a plain one for 4; bare stone (the quarrymen's slabs,
  the war level's concrete) takes nothing from a dry boot. Boots carry what they stood in: out of mud they
  print muddy for ten steps, even on stone; out of water they leave damp marks that dry in 45 s. To leave
  room for prints the slabs were made rarer (about 30% of the top level's open floor, from about 45%), and
  the district a spot is in is now read at the middle of the 4 m square the picture fills its water from, so
  the water you wade in is the water you see. All these lives are chosen, not measured.
- **How the ground looks** (2026-12-20, Ric: "i want to improve the floor designs ... How the ground looks", "do all 6").
  Floor 1's slabs break up and sink in the dust, and puddles have cracked mud round them and show the floor through the
  shallows. Floor 2 has a ground for each kind of place: silt in the tubes, bare beds in the canyons, paved cellars, dark earth and
  flags in the ossuary, a trodden path in the long-wall ways, old earth with a worn line in the ordinary tunnels; where two meet
  they break into each other. Laid flags follow the ways, in turned sections (Ric: "follow different directions not always go
  left to right"). The bunkers are cracked, rusted and drained; floor 4 has one set of rings to a room, and flattened bones
  and drag marks between. Ways down, the wall of the Innocents, the plaque, the gravediggers' way and the crypt have
  ground made for them (`SP` in `view2d.js`). Before and after are side by side in `docs/mockups/catacombs/floors.html`.
  `docs/mockups/catacombs/floors-lit.html` shows every kind of ground at once, and each whole floor to drag and zoom, lit all over with
  nobody there (Ric: "is there a way to look at the floors all at once"); floor 2 takes about a minute to fill in.
  **Six were drawn again and went in on 2026-12-23** (Ric: "push the floor changes they are great"), because things were spread
  evenly where on a real floor each lies where it is for a reason. The quarry's paving (floor 1, the galleries, the long-wall
  ways, floor 3's dry parts) is big stones and small, broken at its edge, some gone. Puddles run from clear water over stone to
  mud holes with boot prints. The canyons break in blocks and step down to a channel of cobbles, gravel and sand. The bunkers'
  cracks start at a bay's corners and their rust at its iron. Floor 4's bones lie in heaps and against the walls, and a path is
  worn round each room's pit in place of the rings. `floorAt` works the paving out stone by stone and the mud's edge as the
  shader does: 98 to 99 spots in 100 agree on floor 1 and in the galleries, the rest at a stone's edge. On Ric's Mac floor 1 takes
  2.8 ms to draw where it took 2.4. **How long Windows takes to build it has not been measured since** (the table under "The
  light on Windows" is from before). Before and after: `docs/mockups/catacombs/floors-again.html`. The wall of
  the Innocents and the plaque are paved from wall to wall in line with the wall, and puddles shrink back from both (`paved` and `dry` in
  `core.js`). The plaque's paving runs as far one way as the other, so it doesn't point to the way behind the wall.
- **The puddle you see is the puddle you step in** (fixed 2026-12-20). `floorAt` did the shader's hash in 64-bit numbers and a
  graphics card does it in 32, and the hash turns the smallest difference into another answer, so only about one spot in six
  of the water on the screen was water to the rules. It rounds as the card does now: 1,103 of 1,105 spots on floor 1 agree on
  Ric's Mac, the two others on a slab's edge. `floorAt` also knows the new laid and dug ground (`LAID`, `ground`).
- **A step in water sends out ripples** (Ric: "ripples in the water need to happen"): two rings from each
  step (`ripples` in `core.js`), spreading at 0.3 m/s, about what small waves on shallow water do, gone in
  2.2 s (chosen), seen only where light catches them.
- **What else is in the pack can be put down, and picked up by anybody** (Ric, 2026-11-30: "make it so you can
  put anything on the ground so someone else can find it and pick it up"). Besides the map, the books and the
  batteries, the pack holds a list (`bag` in `core.js`): the first aid kit, the chalk, and pages torn out of
  the sketchbook. Drop on its list puts one down at his feet (`putDown`; it was dragged off the pack until 2026-12-04);
  the weapon on its loop has the same list. E picks anything up, into the pack, drawing and all. Going in again from the
  street, he has a kit and chalk if he lost them. The map, notebook, sketchbook and batteries stay in the pack.
- **Tear out** in the sketchbook takes the page out, folded, into the pack as a thing of its own (Ric: "a button
  for tearing of a paper and puttin it in your backpack solo"); the sketchbook page is left blank. Tapped in the
  pack, a torn page is looked at, not drawn on.
- **Chalk**, in the colour of his coat (Ric: "the same color as your shirt"). Tap the chalk in the pack to pick
  a mark (arrow, cross, circle or tally; Ric chose picking in the pack), then Q (Chalk on a phone) puts it on
  the wall ahead within 1.3 m, or on the floor in front of him. Marks stay, for anybody, and are lit with the
  floor (`marks`, `chalked` in `view2d.js`). **A stick makes 50 marks** (Ric, 2026-12-16: "chalk runs out at 50";
  `RULES.chalkMarks`, counted on the stick as `used`, so a stub put down and picked up is the same stub): the most worn
  stick is used first, the pack says *worn down*, *a stub*, *nearly gone*, and at 50 "The chalk is worn down to
  nothing." (`chalkgone`). A new stick is found, or given going in again with none.
- **Looking in the pack, the light comes down** and lights only round him, as when he goes side on.
- **Going through the pack is a movement, not a pose** (2026-12-04, Ric: "make an animation for searching your
  backpack instead of the t pose"). Before, the pack came round in front and he stood over it, one hand flat on it and
  the flashlight held straight out, which is what everybody else saw while his pack was open. Now (`person2d.js`,
  `dig`) the flap is thrown forward, the light rests on the near edge pointing in, his head bows over it, and his left
  hand digs about, comes up with something (a paper, a tin, the first aid kit, batteries, in turn), holds it a moment
  and puts it back, every 2.4 s, shifted by where he stands so two people at their packs are not in step. Changing
  batteries brings the pack round too, so it plays then as well. Drawing only: the rules read none of it, and it works
  in whatever colours he chose. `test/page.test.mjs` holds that the open pack moves (about 110 pixels between two
  moments against 15 for breathing alone). **It did not play in a real game until 2026-12-05** (Ric: "it doesn't seem to work"): the
  rules turn him side on while the pack is open (`busy` sends `up` to 0, which brings the light down round him), and
  the dig only draws standing, so everybody saw him frozen side on with the pack behind him; the test had drawn him
  with `up: 1`. Now `person()` draws him standing while the pack is open (drawing only; `up` and the light are
  unchanged), and the test also draws him as the rules really have him.
- **Reading the map, he stands and holds it** (2026-12-04, Ric: "M can open the maps. Make an animation for them to
  stand with the map please"). With the map open (`p.paper === "map"`, already shared through `act("paper")`) his pack
  stays on his back, he faces front, and a sheet unfolds between his two hands, inked with lines and creased; his head
  tips down to it and drifts slowly side to side as if following a way along it (`person2d.js`, `rd`). `p.read` in
  `core.js` eases in and out so the sheet opens and folds rather than appearing. Your own figure is not drawn while
  your own map covers the screen; it is what the others see. Any other paper, or the open pack, does what it did.
  `test/crown.test.mjs` holds the rule: map open, `read` to 1 and the pack stays on; put away, back to 0.
- **Eight ways down from the top level's map** (Ric: "maybe like 8 and they need to look different then the exit
  ones. they need to say go down"): square stone-lined shafts with iron rungs (the ways out are round iron
  covers), chosen from the sheet's open ground with room round them, spread as far apart as they go (72 m at the
  least) and kept 25 m from the ways up (`downs` in `ground.js`). Each says "E: go down" and comes out on the
  lower level in invented ground; from 6 of the 8 a shaft further down can be walked to (the test checks).
- **Climbing looks like climbing**: hands on the rungs, and he grows as he comes up toward the eye and shrinks as
  he goes down away from it, at both ends of the climb (`size` in `view2d.js`). The middle of it is still dark.
- **Heaps of bones choke some tunnels, and he crawls through them** (Ric: "crawling should be used for areas that
  have bones piles up that you can crawl through to get to a different area"; he chose a heap with a low gap).
  Mostly in the bone pockets, 3% of tunnels in the far galleries below the top (`heaps`, `low` in `ground.js`).
  Nobody walks into one; pushing on into it he gets down (0.7 s), crawls at 0.32 m/s with the light held low
  ahead, and gets up on the far side. He cannot use, swing or search on his belly. The speed is chosen.
- The sketchbook's paper is exactly the page (it was wider, and its edges could not be drawn on).
- **The map unfolds like paper** (Ric, 2026-12-01: "make the unfolding of the map like its actually unfolding start
  with it in the middle and make the animation smooth and realistic"). The sheet is eight panels on hinges (`folds`
  in `papers.js`): folded in half, then in four like a fan, as a real map is. It appears as a packet in the middle of
  the screen, the fan opens a quarter at a time, each carried by the one before, then the lower half swings down
  toward you. It stays centred as it grows, panels turned from the light are darker, and the back of the paper
  shows past upright. 1.75 s, each hinge eased; with reduced motion it is simply open. The route names and the
  creases come in once it is flat. `papers.unfoldAt(t)` holds it at t seconds, for looking a frame at a time.
- **The type is Jacques Francois** (Ric, 2026-12-01: "make the texts cool fonts"). IM Fell English went in first
  and came out the same day ("this still reminds me of ai ... find another. one that feels french or foreign");
  he picked this from six French and European faces set side by side. It is Cyreal's revival of French book type
  of the 1600s. In `fonts/`, from Google Fonts' GitHub, with its SIL Open Font Licence (`fonts/OFL-JacquesFrancois.txt`); loaded
  from there, never from a font server. It has no italic, so the browser slants it where the page asks for one.
- **The title is blackletter**: UnifrakturMaguntia, Peter Wiegel's and j. 'mach' wust's German Fraktur (Ric: "i want
  the title to be almost caligraphy"; he picked it from ten scripts and hands). Only the word on the title screen;
  everything else stays Jacques Francois. Same source and licence (`fonts/OFL-UnifrakturMaguntia.txt`).
- **Bugs found looking (2026-11-30, Ric: "look for bugs")**: a thing put down beside a way out or a shaft could
  not be picked up, because the hole was always nearer (a thing at his feet now wins); after dragging something
  off the pack, the next click in the pack was swallowed; a touch the browser took for a scroll left the dragged
  picture on screen; the pack had no limit, so things past its eight places could not be seen or taken out (it
  held eight then, twelve places since step 4 below, and says when it is full; a page is not torn out into a full pack); a heap of bones could
  fall in a squeeze, where he can be neither side on nor on his belly (heaps are only in tunnels he can walk);
  and crawling left boot prints. Each has a test.
- **Six more (2026-12-01, Ric: "fix all six")**, each with a test: the far light going out sent the event that means
  somebody climbed out, so the page asked where to go back in (it sends `dark` now; `out` is only ever climbing out,
  dying or giving up); a used-up kit kept a new one from being given, and is now filled on going in again, while one
  with anything left is as he left it; a pack of eight pages became ten things, the kit and chalk out of sight, and
  now the newest pages that do not fit are left at the foot of the shaft (`restock`, `spill`); the end came once a
  page load (`found` is cleared going in); "It had you." stayed up after giving up while dying, and the dying could
  put the map back over the title; and being hit while dragging something off the pack put it down (`letGo`).

### Four floors (2026-12-01)

Ric: "there might be too much tunnels ... there should be 4 floors.. 4 th floor is the smallesr 2nd floor is the
biggest", then "keep the real map just make floor 4 a bit smaller then floor 1", then "do it please".

| Floor | `LEVELS` | What it is | Tunnel |
|---|---|---|---|
| 1 | 0 | the survey's upper sheet and nothing else (`bare`: the seed digs nothing there) | 5.4 km, measured |
| 2 | 1 | the lower quarry, and the **old workings** in big patches of it, in kinds of place since 2026-12-02 (below) | 64 km |
| 3 | 2 | **flooded**, and the **war's bunkers** in big patches of it, dry and concrete | 26 km |
| 4 | 3 | **underneath**, where the end is, laid out like floor 1 since 2026-12-02 (below) | 4.5 km |

- **Two places on one floor** (`mix`, `share`): `mixed(x, y)` goes slowly from one to the other. `setAt` says which a
  spot is, and its walls, floor and things follow that; which districts there are follows it at their middles. In the bunkers the ground
  is straightened (`square`), because they were poured and not dug. The floor's shader is told place by place
  (`ZN.w`), not once for the whole level, so nothing changes under him all at once.
- **Five ways down to floor 2, seven to floor 3, three to floor 4** (Ric, 2026-12-10: "Make it so there is 5 ways to get down to the 2nd floor.  7 ways to get down to the 3rd.  And 3 to get to the 4th.   And make it so the 1st tunnel is one that is removed please. Other then that try to spread them out well"). Floor 1 keeps the sloping descent and four of its nine shafts (`KEEP_DOWNS`: d0:0, d0:2, d0:3, d0:6): number 1, by the sheet's west edge (d0:5), is gone, and of every set of five without it these are spread the widest, no two nearer than 75 m. Ric's X under Rue Neuve (below) is one of the five that went. Floor 2 keeps seven of the twenty-two its lattice put down (`MID_WAYS`), the widest spread with the one up from the crown's tomb at 151, 342, none nearer than 150 m. Floor 3 already had three (`LAST`). The chests on floor 1 still keep clear of all nine old shafts (`sunk`), so none moved. The numbers run 1 to 5, 6 to 12 and 13 to 15.
- **The nine shafts were the only ones up to floor 1** before that (and the real descent on the sheet, which was always there).
  The 189 others came out in ground walled off from the map. One of the eight was itself shut off from every way in,
  in a pocket by the east edge; it has moved, and the other seven are where they were.
- **A shaft comes out where somebody can walk away** (`main`): at a crossing joined to the biggest piece of that
  floor, not counting tunnels the sheet's rock cuts, or the narrowest squeezes.
- **Three ways down to floor 4** (`lastWays`), all on the far side of it from the end.
- **A ninth shaft down (gone since 2026-12-10, see above)**, at sheet pixel 1515, 2370, where Ric put an X on the map. He asked for an entrance
  there first; then "take below rue neuve off the map please.  but leave it as a place you can enter the 2nd floor". So
  it is a shaft from floor 1 to floor 2 (the last of `downs`), and not one of the ways in you choose from. On 2026-12-03 Ric asked to mark every way into floor 2 with blue circles and dots, so it now appears with the other shafts on the carried map.
- The line said on first coming to a place is by the kind of place now (`FIRST` by `setAt`), since a floor holds two.
- `test/walk.test.mjs` walks every floor over its true ground and fails if a way in or a way on is cut off.

### Floors 2 and 4 made again, and the same in every game (2026-12-02)

Ric: "redesign 2 and 4 please like in my plan" (`docs/DIRECTION.md`), then "4 should take insperation from the 1st", and,
asked whether floor 4 should copy pieces of the sheet or be new in its style, "new, in floor 1's style".

- **The ground is the same in every game** (DIRECTION.md, "One map, always the same"). `ground.js` digs every floor
  from one fixed number, `GROUND = 1859`, whatever the game's seed; the seed still decides what is in things, who
  comes and when. It is still worked out when the game starts rather than written to a file; freezing it to a data
  file, so Ric can edit it by hand, is the next step DIRECTION.md lists.
- **Floor 2 is kinds of place, different in shape first** (`PLACES.lower`, `shapeAt`). Each district has one:
  - *old tunnels*: the bent net as before;
  - *quarry galleries*: open ground on square pillars in rows, some fallen;
  - *clumps of rooms*: tight rooms with few ways in;
  - *raw rock*: low, narrow and twisting, more heaps to crawl;
  - *cellars and crypts*: a spine every 16 m with cells off both sides through doorways, some of them big crypts,
    walled in dressed stone;
  - *ossuary* (where the district is bones): narrow corridors on a grid, walls of bone;
  - *the wrong part*: three or so small rounds of rings inside rings, one way through each ring, a room at the middle.
    Used sparingly, as DIRECTION.md asks: about 1% of the floor.
  - Then Ric, the same day, of the old tunnels: half the floor was "the same tunnel with these big ball openings ...
    fine for like 25%. But then you gotta change it up", from how real catacombs and caves look and curve. So five
    more, each read off a real form (cave forms after Palmer's classification of passages and cave patterns; the
    Paris working after the quarry inspectors' descriptions):
    - *long-wall corridors* (hagues et bourrages, the 18th-century working): narrow corridors side by side between
      dry-stone walls, jogging where one stretch of wall meets the next, cut through at least once every 13 m;
    - *water tubes* (phreatic): wide, round, smooth, in long easy bends, swelling where two meet;
    - *canyons* (vadose): narrow and tightly winding, a branchwork of side ways that mostly pinch out, one in three
      going through to the next canyon;
    - *braided maze* (anastomotic): curving ways that split and join again, the edges of a bent Voronoi pattern;
    - *crack maze* (network): straight narrow rifts along two sets of cracks, crossing like city blocks, unevenly
      spaced, some stretches never opened.

    Districts on this floor reach at most about 85 m now, not 160, so the share of each kind comes out near its
    weight instead of a few huge districts deciding it. Measured over the floor: old tunnels 23%, long-wall corridors
    13%, canyons 12%, galleries 12%, tubes 11%, raw rock 7%, crack maze 6%, braided maze 5%, cellars 4%, clumps 4%,
    ossuary 3%, the wrong part 1%.

    What keeps them joined up, found getting there (do not undo): two shaped districts side by side are joined by
    a dug tunnel, not a `ghost` link, since a sparse shape does not reach its edge everywhere; a way down that comes
    out on a shaped place's crossing goes on to open ground of that place that runs on at least 30 m (a canyon's
    side way whose canyon is in the next district joins nothing), and failing that straight on towards the
    district's middle; the canyons, braids and cracks are about a metre wide, since a passage that only just let a
    body through side on broke the walk test's count of what joins; and `district()` keeps the answer for the
    middle of each 2 m square, not for whichever spot in it was asked first, which had made the ground depend on
    the order it was dug in. Residents take only districts with real ground in them (six of the 9 m sample points),
    and which they take is the same in every game (`SEAT`).
    The big halls stand in the cave kinds too (a hall there is where the roof came down), but not in the laid-out
    ones (`BUILT`).
  - **Inspectors' passages** (`LEVELS[1].ways`) run dead straight across the floor through all of them, in dressed
    stone, to steer by.

  A shaped place is dug by its shape alone; the lattice's nodes inside it are kept only to join it up (`ghost`
  links, never dug), and a door is a tunnel into the shape.
- **Floor 4 is new, built the way the sheet is** (`LEVELS[3].streets`): long straight galleries that meet like
  streets, the first one doubled with a wall between (as the long one down the sheet's west side), workings on ragged
  pillars strung along them and running into each other, small rooms off them through doorways, two chapels, and
  solid rock between. Walls of bone, the wrong things in the rooms. Nothing on it matches floor 1. It grows from the
  end's hall, so the end is joined to everything.
- **The residents have places made for them** (`RES` in `mobs.js`): the man reading a cellar; the Ankou the
  galleries; La Voisin and the White Lady raw rock (the Seven too, until 2026-12-02) (her way runs at least 3.6 m each side, so a throw has room); the Choir one chapel on floor 4 and the priest the
  other (`chapel` in `RES`).
- `docs/mockups/catacombs/ground.html` draws the true ground of both floors, coloured by kind
  (`node docs/mockups/catacombs/build-ground.mjs`, about a minute).

### The build order, the edges, and fixes (2026-11-30 to 2026-12-02)

- **Ten more (2026-12-01, Ric: "Yes, fix them")**, each with a test. A weapon dropped by somebody killed under a heap
  or in a squeeze lies at the nearest place a person can stand (`outOf`), because nobody can pick a thing up in there;
  a heap is not made where it would bury something to search (`buries`). Searching is at speed 0. The page has an `end`
  state, so no key plays the game under it, and at the end he stands still and cannot be hurt (`found`). No E prompt in
  a crawl or a squeeze. "An iron bar." "That was the last of the kit" only when it was. Chalk does not mark water
  (`chalk` gives "water"). Boots are dry going in again. A drag belongs to one finger; a line cut off by a hit is
  saved, and so is anything waiting when the page closes; Tab goes from thing to thing in the open pack.
- **Step 2 of the build order: containers, spaced, refilling (2026-12-01).** The order Ric agreed was four floors (above),
  then everything in the storage list searchable at 2-3 minutes' spacing and refilling, then batteries and lights, then
  bones and things to carry (and the pack's size), then his brother's notes last. Ric's answers for this step:
  - **"Add containers"**: barrels, buckets, carts, rubbish heaps, mattresses and sleeping bags open with E too, besides
    the body, skeleton, bag, chest and crate. What is in them is `RULES.stuff` (a barrel of old bottles, a quarryman's
    bucket with his chalk, an ore cart with bones rolled into it, cans in the rubbish, something left under a mattress)
    and weapons stay stingy (`RULES.luck`: 0 to 8%). Each is drawn shut and gone through (the bucket tipped and spilt,
    the cart's stones thrown out, the rubbish torn open, the mattress slit, the sleeping bag unzipped), with an inside
    and covers of its own in `things2d.js`. A mattress, a heap or a sleeping bag too big for a narrow tunnel still gives
    way to rags there (`ALONG` in `ground.js`: only bodies, skeletons and bags lie along a tunnel).
  - **"One every 2-3 min"**: walking any way, something to search every two or three minutes. Each floor's tunnels weigh
    what can be searched by `find` in `LEVELS` (floor 2 1.15, floor 3 1.6, floor 4 .7, set again on 2026-12-02 for the new ground), and the surveyed sheet's rubbish has more
    heaps and dropped bags (`SETS.sheet`). Measured over the whole of each floor, counting things within 15 m of each
    other as one place to stop: floors 1 to 4 have one every 2.9, 2.3, 2.8 and 2.3 minutes (245, 194, 232 and 193 m at
    12 minutes a kilometre); before, 0, 4.7, 6.9 and 2.8. The test holds every floor between 2 and 3.
  - **"Slowly, once left"**: something anybody has started on fills again once nobody has been within 12 m of it for 20
    minutes (`RULES.refill`, `refillNear`, `refill()` in `core.js`), shut, with new dice. Somebody standing by it, or with
    it open, keeps it as it is. Both numbers are chosen.
- **Step 3 of the build order: lights (2026-12-01).** Ric's words, which `RULES` in `core.js` quotes beside the numbers:
  - **Batteries are found**: "Start with 3, find more". Each set is a thing in the pack (tap it, or the old key, to put it
    in); since 2026-12-06 only joining and going in again after a death below the first floor (`restock`) bring them back
    up to three, never an ordinary trip up and down. With none left, there is nothing to change them with. With no flashlight
    and no headlamp on, there is nothing to put them in, and the set stays in the pack (`change`, 2026-12-26).
  - **Matches**: "you should start with matches have like 25 of them". The same restock brings them back to 25. A candle or the
    lantern takes one each time it is lit.
  - **A candle** "last 15 min but is the most dim. you can set them down too": all round, 2.4 m, the dimmest light, and it
    flickers. Running puts it out (this part was my suggestion and Ric did not change it). Burnt down, it is gone.
  - **The headlamp**: "headlamps are the best they last 7 min handsfree and are a bit brighter then flashlights. but hardest
    to get and find". It runs on the same sets (ten minutes each since 2026-12-24), carries 5.6 m against the flashlight's 5 (still short
    of the screen's edge at the farthest camera), is 15% brighter, and stays on with his hands down: in squeezes, crawling,
    searching, looking in the pack. It keeps its own set, so the flashlight's is untouched while it is on.
  - **The lantern** burns oil ("Oil lantern", then "you can find oil a full oil lantern is 20 min of light brighter then a
    cndle softer then a flashlight can see more angles tho and it does flicker a bit"): all round, 4.6 m, between the candle
    and the beam in brightness, its own slower flicker and a yellower light (colour 4 in the shader). A flask of lamp oil
    fills it; with no oil it cannot be lit.
  - **One light in his hand at a time**: the flashlight, or whichever he took from the pack (`use`). Tapping a candle or the
    lantern lights it and puts it in his hand; tapping it again puts it out and away. The light switch (click, F, Light)
    turns a beam on or off, or puts a flame out and lights it again with a match. A candle or lantern put down goes on
    burning where it lies and lights round it, for anybody; picked up still burning, it goes in his hand if it is free.
    Nothing burns inside the pack.
  - The man is drawn with what he holds: the flashlight, a candle with its flame, the lantern's glowing globe, or empty
    hands and the lamp on his head.
  - **Directed sight is unchanged**: a candle or the lantern lights all round, but he still sees only ahead and to the
    sides, as Ric settled on 2026-11-30.
  - **What is found** (`RULES.stuff`): batteries in bodies, bags, rubbish and bedding; candles and matches nearly
    everywhere; oil in barrels, chests, crates and carts; the lantern in chests, crates and carts; the headlamp in bodies,
    bags, chests and sleeping bags, rarest of all. Measured over the whole quarry for two games, searching everything
    passed, when a set lasted seven minutes: about 1.2 minutes of light found for each minute walked, batteries every 25 minutes, a candle every 17, a
    lantern every 95 or so, a headlamp every 260 to 350. The test holds the ratio between 0.9 and 1.6 and the headlamp
    rarest. **Since 2026-12-03 candles and batteries come twice as often** (`RULES.moreLight`; Ric: "if you run out of
    light your just fucked", then "More common"): about 1.6 minutes of light a minute walked, held between 1.3 and 2.4. Going in with three sets is 30 minutes of beam (21 before 2026-12-24).
    **Since 2026-12-17 batteries are found half as often again** (`RULES.cellsFound` 0.5, the weight taken going to
    nothing; and cataphiles carry them half as often), for the Crown (Ric: "harder to find batteries for crown. like 50%
    less then there is now. and they should start with 4"). A Crown player already starts with four sets (three, and the
    Crown's one more, `EXTRA_CELLS`): a set is 10 minutes of beam (`RULES.charge` 600 s), so four and the one in the
    flashlight are 50 minutes.
  - **The pack was fuller**: going in, the kit, chalk, three sets and the matches took six of its eight places. Step 4
    (next) settled it.
- **Step 4 of the build order: the pack, and things to carry (2026-12-01).** Ric's choices:
  - **"Stack + 12 places"**: things of a kind share one place in the pack (`RULES.stack`: batteries, candles, matches, oil,
    bones, skulls, tins, bottles, chalk), and there are twelve places. Going in takes four (kit, chalk, batteries, matches),
    so eight are free. A first aid kit, the headlamp and the lantern each keep a place of their own, because each
    is different (pages and every other paper are in the notebook since 2026-12-04 and take no place). Found matches go
    into the box he has. A place shows its picture once with how many (`×3`); a click drops down Use / Drop / Inspect for
    the one shown (a tap used it until 2026-12-04), Drop on that list puts one down (nothing is dragged in or out since 2026-12-04). With twelve places taken, more of a kind he has still goes in; nothing
    new does. Going in again with the pack over twelve leaves a whole place at the foot of the shaft at a time: the newest
    page, then a kind that is only carried, then a second kit. Pictures in the pack are drawn at one scale now (a candle is
    narrower than a kit). Since 2026-12-05 the twelve are six elastic loops and six places on the floor of the bag ("A backpack, not an inventory", below).
  - **"Throw to make a noise"**: T (or tapping one in the pack) throws a bottle, tin, skull or bone where he is looking,
    the loudest he has unless he picked one: up to 8 m, or to the wall. It turns over in the air and lands with a noise
    heard 18 m off for a bottle (which smashes and is gone), 12 for a tin, 9 for a skull and 7 for a bone (`RULES.throw`,
    `hurl`, `noise` in `core.js`). The thing goes to a noise it hears, and for 8 s does not listen for him unless he is
    within 3 m. Not in a squeeze or crawling. All numbers chosen.
  - **"Lay a trail"**: G (or Drop on its list in the pack) lays a bone, skull, tin or bottle at his feet pointing the way he
    faces (`mark`), where anybody can pick it up or move it, which is what makes it different from chalk.
  - **"Keep for later"**: they are also simply kept; the story or the end may want them.
  - **Weight: "No"**. Nothing he carries slows him; the places are the only limit.
- **You can't walk off the top level's map; you go down to leave it** (Ric, 2026-11-30: "you cant leave the
  map unless the player ends up going down", then "Block until going down"). Where a tunnel on the top
  level's sheet runs on into invented ground, the first metre past the sheet is a dry-stone wall (`EDGE` in
  `ground.js`), the way the inspectors walled off what they closed. The way on is down the descent to the
  lower level, whose way off its map is open. That exit had been marked a little inside the sheet's rock and
  its tunnel stopped 0.6 m short, so the lower level was a dead end; the first two metres are now cut through.
  The test checks every top-level way off is walled, the lower one is open, and that 4 of the 6 shafts down
  within 160 m of it can be walked to. Somebody who climbs up a shaft into the top level's invented ground
  stays out there: the wall works both ways, so they go back down.
- **Below the top, the ground ends 20 m past each floor's box** (2026-12-02, Ric: "there is an edge of the map btw
  when you pass it it teliprts yo back"). Pieces of ground wholly more than 24 m out are never dug, but tunnels were
  laid out to 38 m; one that ran into a solid piece was open on one side of the seam and deep rock on the other, and
  walking over it threw you about 5 m back. Everything past 20 m is now rock in every piece, so a tunnel there ends
  against a wall; what carries a way between floors stays open. Walking out over every edge of floors 2 to 4 found
  4 to 5 m jumps on floor 2's south edge before, and none after.
- **Things on the ground are lit with the floor, a pixel at a time** (Ric, 2026-11-30: things on the ground
  "need to react to the light correctly", then "it's choosing to be lit up by the center and all parts of it
  light up at the same time. it needs to feel part of the world"). Everything that lies on the floor (things,
  weapons, footprints, blood, shafts) is painted at its own colour into a picture of its own (`alb` in
  `view2d.js`), handed to the floor's shader as `things`, and lit there like the stone under it, so half a
  mattress can be in the beam and half in the dark. Only what gives off its own light (candles, a lamp, a
  screen) and the ways out are drawn over it already lit.
- **The invented tunnels can be walked** (Ric: "the character needs to be able to move through smaller areas
  still"). Measured by walking a test body down them: on the top level only 4 of 25 middling tunnels and none
  of 25 of the narrowest could be got through, because bending the ground squeezes a tunnel dug in bent space
  by about 0.2 m a side, and a squeeze only counted where the precomputed `neck` said so. Now a lattice tunnel
  is dug `SLACK` (0.16 m) a side wider, the narrowest are 0.56 m before the bend (no pinch), and any gap
  narrower than his shoulders that he can get into side on is a squeeze. After: 25 of 25 middling and 23 of 25
  narrowest on the top level, 18 to 19 of 20 of each on the old workings. This changed every invented tunnel's
  shape a little. The test walks 8 of each.

## Who is down there

The spec is `docs/mockups/catacombs/characters.html`, a card each. The numbers in brackets are its cards.

### Drawn the way the mockup draws them (2026-12-08)

Ric: "The mockup is the visual source of truth. I do not want simplified interpretations of the characters." An audit
found the game had drawn its own shorter versions of nearly everybody: the wall dead with four straight ribs, no feet
and a small skull; the Mare without its head; the Seven's legs as spokes; most of the rest a coat and a head. Now `MK`
in `draw/person2d.js` carries the mockup's own drawing: its shapes (`at`, `cap`, `oval`, `box`, `cloth`) with its
outline and three-tone rules, its ramps, and its figures (`bones`, `mare`, `demon`, `hood`, `opr`, `wax`...), copied as
they are written there. Checked by drawing the same pose with the mockup page's code and with the game's: the same
pixels, at any angle. What the game adds is only the pose: each phase picks the card's state, the gait (metres walked)
stands in for the mockup's clock so feet keep to the ground, and the rules' own times run the animations (the wall
dead's second out of the wall, its heap pulling together in the last second of `down`, the lunge after a blow; the
Seven unfolding over `rise`, gripping the walls while it hunts; the wax man melting over his twelve seconds of light).
Two things are the game's own and stay so: the light (the mockup's `light` is the page's; what glows there, flame and
lamp, glows here, and the demon's cracks and eyes and the red one's smile keep glowing as they did), and the scenery
round each card. The ball keeps its sheen, so a light finds it on any floor. view2d.js draws the cast with a painter
of its own (`crew`, 96 pixels, 2.8 m), as the demon lying and the Seven's reach are wider than the man's 1.6 m, and
passes what the drawing needs: how far the Seven's walls are (`side`, from `dist`), how long since a skeleton struck
(`since`). The Mare's pieces at the edge of the light move as before, but each is a piece of the mockup's Mare.
Not part of this: the cataphiles (drawn as the man in a caving helmet, coveralls and a satchel since 2026-12-16) and the Borrowed (drawn as the man), the wisp turned
round, the Court of Miracles (no card), and the operator's phones and board (props). A change to anybody's look goes in
the mockup first, then into `MK`, the same.

### Where they are, and how often you meet them (2026-12-03, TODO.md "In order" 3)

Ric played and found it took "forever" to meet anything, and then at random. Measured (`node test/meet.mjs 40`, a
walker going at walking pace from the ways onto each floor): on floor 2, 22 of 40 walkers met nobody in an hour, and the
rest after a median of 21 minutes; floor 3 was worse and floor 4 met nothing. The four who come to you came on one
clock, the first 18 to 22 minutes after going down. Ric's answers, built the same day ("1,2 do both"):

- **The ways people walk** (`ways` in `mobs.js`): from each way onto a floor (the shafts from above and below, the foot
  of the long descent, the fourth floor's chapels and workings) the shortest way along the tunnels to its three nearest,
  on the ground's own plan of them (`plan` in `ground.js`), with the streets and the inspectors' passages. Points every
  3 m. It is read off the plan, never off the dug ground: asking the ground (`dist`) along all of it dug every floor at
  once and took a minute and a half. When the prizes and your brother have places they become ends of these routes
  too, multiplayer's to the prizes and single player's to him, in different places (Ric: "in the way of the directions
  your going", "they will be placed in different areas"). Not built: they have no places yet.
- **Residents stand on them** (Ric: "On the ways people walk"): a resident takes a district the ways run through where
  there is one big enough to live in (twelve 9 m points or more: the hooded men's ritual found no room in a scrap), a copy keeps the district it has; either keeps to the part within 12 m
  of them (`onTheWay`), looking over the whole district only when that part has no room for what it needs, and is
  seated nearest them.
  On floors 3 and 4, two Seven in three lie within 8 m of them; the rest anywhere, hiding. None on floor 2 since 2026-12-07.
- **The four have ground, not a clock** (Ric: "these need to have an area... not a clock"), and each its own way (Ric:
  "some are roaming some are in a specific room others are hiding"): about a district in three the ways run through,
  and one in eight of the rest, belongs to one of them (`haunts`), by the kind of place: **the thing** roams its ground
  (anywhere on floors 2 to 4); **the buried man** hides in its walls (the tight ways: raw rock, hagues, joints, canyons,
  braids, tubes, lattice); **the swallower** lies hidden on its floor (galleries, lattice, tubes, cellars, clumps); **the
  wax man** stands in its room, the roomiest place in it, and is there once you come within 30 m. Walk in and it comes;
  leave the buried man's ground before he is out and he stays in the rock. Once one has been, that district is quiet for
  you for 20 minutes. Which is whose is the same in every game and never saved.
- **Rub against the walls and the buried man comes sooner** (Ric: "if they rubbed against walls they would be more
  likely"): brushing along the wall he feels you three times as fast as walking by it, and in the middle of a wide
  gallery a quarter as fast (it was by the wall or nothing).
- **They come within 70 m, and running about does not stop the game** (2026-12-04; TODO Bugs, "The game freezes
  while running around"). Measured first: on the second floor a step took 0.1 ms, but every 20 to 60 s one took 1 to 5
  seconds, and going down a shaft one took most of a minute. All of it was the ground being dug: a 12 m piece takes
  about 160 ms there, and somebody about to appear tried 1,500 spots over the whole of their district (a hundred metres
  and more), each new piece dug on the spot; the Seven's nests were placed by trying ground all over the floor; and the
  page dug a piece a frame round you. Now: everybody looks first beside their seat (6, 16, 32, 48 m out) before the
  whole district (`spotIn`, `narrowIn`); the nests are placed from the ways and the quarry's own plan, digging nothing,
  and each finds its tight spot only when somebody first comes near (`nestAt`); everybody comes within 70 m (`COME`,
  `comes`) rather than 140 to 180, since nobody is stepped further than 60 m from a player and coming further off
  showed nothing; between 60 and 70 m each waits for its own half second in eight, so a shaft into a crowd does not
  make them all at once; and the page digs in a worker (`rules/digger.js`), seven pieces out round you, round the foot
  of a shaft you stand by, and round whoever is about to come. In the browser, running a minute on the second floor
  went from 16 stops over 0.3 s to 2 (0.13 and 0.4 s), and arriving from 11 s to about 1. Landing somewhere nothing
  was dug ahead (going down a shaft you did not stand beside) still costs a second or two. `rules/digger.js` changes
  nothing in the world: a piece made there is the piece the game would make, and two copies of a world can have dug
  different pieces and still agree.
  **Round every player, not only yours** (2026-12-19): every copy of a server steps all five, so the worker digs two pieces
  out round each of them before anything further off, then the shafts they stand by, the seats near them, the cataphiles,
  and the rest. Players in different places on a floor share about 250 pieces (`reach`), since a floor keeps 500: seven out
  round all five would push each other's out for ever. Before, one friend running about floor 2 stopped your game 21 times
  in 20 s, 1.3 s at the longest; now not once. It goes on while your map is open and while you are
  still up top, when the cave is not drawn. The first arrival on a floor, when its residents are placed, still costs
  about a second.
- **What is left of the clock is a rest**: none of the four in the first 45 to 90 s after going down, nor 1.5 to 4
  minutes after a real scare. The wisp, the Borrowed and the red one were brought by each player's director from 2026-12-06
  (below, "HORROR-2"); since 2026-12-16 the Borrowed and the red one come by their floor and a fixed gap, and the
  wisp is switched off (below, "No director").

Measured after (`node test/meet.mjs 40`; the walker goes side on through tight ways, as a player can, and the figures
before were taken again with that same walker): the median wait to the first meeting went from 9.2 to 2.8 minutes on
floor 2, 13.6 to 1.9 on floor 3, and 4.7 to 1.9 on floor 4, and "before" did not count the four, who then came 20
minutes in. About a walker in four still meets nobody in an hour, most of them shut in by the walker itself (some never
get out of the foot of a ladder: it covers 2 to 17 m²), so read that figure as the walker's, not the floor's. The four
were kept out of any district a way onto the floor comes out in: with them in, most walkers met one at the ladder's foot.

All the numbers are chosen. `test/walk.test.mjs` holds the four's ground; `test/meet.mjs` measures the rest. The fourth floor
is small (fourteen districts) and has one piece of ground of the four, the thing's.

Found on the way: the Mare's run at the end came from straight behind you even when your back was to a wall, so it
began inside you and your own light shattered it at once. It now comes from as near behind as has 2 m to run in. And in its last frame, a few centimetres off, which way it
lay meant nothing and it read as lit: a Mare already on you can no longer be shattered. Placing
the residents takes as long as it did (about 15 s for all four floors, mostly the Seven's nests asking the ground), and
that is likely part of the freezing in Bugs.

### Every monster (2026-12-02, TODO.md "In order" 2)

Ric went through the cast one at a time, then said "build the entire thing please". **Where a batch below says
otherwise, this wins.** Health is a share of 1, so the living have 100 (`hp: 1`) and a weapon's `harm` .2 is 20.
`mobs.struck(p, inArc, A)` is the one door for a hit: `A` is the weapon (`armOf`), and `aim`'s dry run passes an
`inArc` that is always false and no `A`, so **nothing in `struck` may change unless `inArc` said yes**
(`test/monsters.test.mjs` holds the whole world byte for byte across one).

- **The thing**: 500 (`RULES.thingLife`), **kept between fights** (`thing.wounds`). 100 in one fight (`bout`) drives it
  off; at 500 it is dead, and gone for good for whoever killed it and anybody within 30 m of it (`p.thingDead`): their
  scare clocks never bring it again. It drops nothing. `wound()` in `core.js` is where a blow, a round or a burn lands.
- **The Seven**: cannot be killed. **Three hits of anything and it runs, and hides as a ball** somewhere else; touch or
  hit the ball and it unfolds. **Many, not one**: up to `MOBS.seven.many` (26) a floor on floors 3 and 4, laid out the same in
  every game by `nests` (Ric: "they shouldnt have a soper general area"). It is no longer a district resident, has no
  `seat.seven` and is not copied. Its phases are sleep, rise, chase, relax (2 s), miss, run and hide. **Since 2026-12-05
  it is a ball until touched, and hunts by light alone**: see "Scarier", below. **Removed from floor 2 on 2026-12-07**
  (Ric: "Remove seven from floor 2"); existing saves discard its floor 2 actors and nests on load, while floors 3 and 4 keep theirs.
- **The wall dead, and the King**: 50 since 2026-12-20 (Ric: "make it so you can kill them", "give the skeleton like 50 health"; they were knocked down only).
  A hit still knocks one down for 4 s and it gets up with what it has left; at nothing it stays a heap where it fell
  (phase `dead`). Now and then a hit leaves a bone, or a skull. They chase at **half your top speed** (`walls.slower`),
  hit for 20 (`walls.harm`; 36 before) and are gone once nobody is within 20 m (`walls.lose`, Ric: "if you get far enough
  away from them they despawn"); a killed one stays. The King, lost that way, is back in his coffin.
- **Cataphiles**: 100. Hurt, they run, unless rough and above half. Killed, they drop what they carried, the ones with
  them run or come at you, and **that floor's cataphiles come at you when hit for ten minutes** (`grudge`, saved).
- **Acolytes (switched off for now)**: 100. Hit, one screams and runs. Heard while he listens, he screams and brings the thing **to him
  first** (`thing.first`), and that once **light burns it instead of driving it off** (`thing.brave`: 25 a second for
  `RULES.braveFor` s, then it is itself again). Killed, 1 to 3 candles and 2 to 10 matches, and his seat is empty an hour.
- **The hooded men**: 100 each, the rifle once each, as before.
- **The priest**: 100, and **a second one on the third floor**, in the bunkers (`priest2`). Killed, his demon goes down and
  he is back in two hours (the Mare came after you for it until 2026-12-24). **The demon cannot be hurt.**
- **The Ankou and La Voisin (both switched off for now), the wax man, the washerwoman**: cannot be hurt. Wax is light only, the washerwoman mash E only.
- **The buried man**: 300, **half your walking pace**, and more than 2.5 m off for half a second (or out of sight) he
  sinks back into the wall and comes out beside you again (Ric: "if we move 1 while walking he moves .5"). **His
  jumpscare hurts.** Friends can hit him while he has one of them; in the wall nothing reaches him.
- **The operator**: cannot be hurt. **A blade cuts his wire** (`blade: true` on the knife) and he walks back to his board
  and mends it (`mend`, 45 s). **One touch kills**, and he comes at 1.1 m/s, slower than you walk. The wire round your
  leg and the drag are gone.
- **La Voisin** (switched off since 2026-12-24, Ric: "remove the poison lady from the kings crown"; `MOBS.voisin.off`): come within 2 m and she holds the bottles out without being asked; the page goes to first person
  (`#bottles`), and 1, 2 or **turn back** (3) chooses. Turning back steps you away and she lets you be six seconds.
- **The White Lady**: a ghost. She cannot be hurt, does not stand in your way, asks nothing and sings lullabies. **E by
  her and she dances**: six arrows, 1.6 s each (the page sends them as `step`); a wrong one or none in time and she
  throws you 4 m for 50; all six and she gives you **a token** (Ric: "it will be for future stuff"; it does nothing
  yet). Once an hour. Try to hurt her and she screams, and the thing comes.
- **The Mare's haunting** (switched off since 2026-12-24, Ric: "make it so the mare desnt haunt you. i still want the guy in the circle"; `MOBS.mare.haunts`: she kills the man
  reading and is gone), from Ric's three ideas: **(1)** its pieces wait at the edge of your light, for friends to see too, and
  hide there (peek round and pull back, curl, slide off; `person2d.js` animates each by its age and side); a beam put
  on one and it is gone. **(2)** **It only hurts in the dark**: stand still three seconds with no light near and it
  rides you, the screen closes in (`#ride`), you cannot move, 5 a second; mashing E finds your switch, and a friend can
  hit it off you. **(3)** At the end it runs at you from behind: turn and light it in time and it shatters and it is
  over; miss and it takes 50 and the haunting starts again.
- **The swallower**: 25, **five seconds inside** (`#inside`), then the floor below and 10 more for the fall. It takes 1 to
  3 kinds of thing, **two of each at most** (`most`; Ric, 2026-12-16: "it cant take every battery it should take it in
  2s": two batteries of five, not all five; a counted box, matches or rounds, is one thing), the flashlight included (`p.torchless`, until you pick it up again), **never the map,
  the sketchbook, the notebook or the Cata Guide**, and what it took lies at its edge.
  **Cataphiles can be swallowed too** (built 2026-12-03): one who walks onto it feels it sag and freezes (`sunk`), three
  seconds later it shuts on him and is busy a minute, and 1 to 3 kinds of what he carried lie at its edge (`gulp`). He is
  not seen again. Nothing tells you: you hear it shut, and walk over to find his things (Ric, 2026-12-03: "it shouldnt
  tell you what happened you should hear it and then you should walk over to it and see the stuff").
- **The red ones**: hit one off your back and he drops what he took and runs (since 2026-12-24; "The red ones", below).
- **The Choir**: a hit on a singer is a touch, and they sing louder. Inside with the cross up you are left alone
  (`blessed`). A note on the floor of their hall, read with E: "They love Jesus, and they are thankful he died for our
  sins." The key and its prize wait on TODO 15.
- **The Borrowed**: cannot be hit; walk through him (or swing at him) and he is not there for 4 s. How he comes for you, and "I got you" ("I'm behind you" since 2026-12-16), since 2026-12-05: "The Borrowed comes for you". While your pack,
  map or notebook is open (`paper`, sent by the page), he draws on your map (`papers.scribble`) or writes in your
  notebook (`papers.scrawl`), at most eight drawings and five lines a game (`draws`, `writes`, counted in `p.uneasy`).
  **He takes nothing** (2026-12-11): he no longer snatches from a search or lays your batteries at your feet. **He latches
  onto half the server** (`latches`): see "The Borrowed takes nothing, and comes for half of you". He lasts 15 to 30 minutes, unless he gets you first: in a 90-minute run on floor 2 (2026-12-16, 4 games, one player)
  he came once a game, stayed 8 to 18 minutes and got the player every time, so he did not come again. His steps echo
  yours for the first 8 to 10 minutes only. Nothing keeps him away yet; `MOBS.borrowed.ward` is the place
  for it (Ric: "leave it open for when i get one").
- **The wisp and the one who hums**: as they were.
- **The Cata Guide**: `GUIDE` in `mobs.js`, a line for each of the cast; the Mare and the Borrowed have none yet.

### The Cata Guide, the monsters' half (2026-12-09, a mockup; not in the pack yet)

Ric: "i want to make the book for the mobs now. only the ones that are active there are a few i turned off. and i want
the book to look phenominallyy good can be kinda relatable to the notebook". `draw/guide.js`, seen in
`docs/mockups/catacombs/guide.html`, which runs the same file.

- **It starts shut** (Ric, same day: "remove the tags", "the front of the book should be seen too"): the front board
  alone, dark green cloth with THE CATA GUIDE stamped in worn gilt in a gilt frame. Clicked, the board swings over on its
  hinge and lands as the inside of the cover while the book slides across to lie open; the first page's corner (or the
  left arrow) shuts it again. No tabs: you turn, or use the contents. **A click anywhere on a page turns that way** (Ric,
  same day): the left page back, the right page on, a phone's page by the half you click; never on the notes, the name
  line or a contents link. **It turns as fast as you click** (Ric, 2026-12-22: "i want to be able to click it pretty
  fast"): a turn takes .38 s and a click in the middle of one puts that page down and turns the next, flat, not bent (one
  drawing, not ten). Every page is made once, the rest while you read, and kept till the book is put away; they used to be
  made again at both ends of every turn, so the pictures blinked. A page's whole outer edge turns it, since the lower half
  of a right-hand page is for writing on. On a small window the contents are set closer so all of them show.
- **The notebook's cousin**: opened flat with the fold and its thread, the same paper (`aged.js`, its own kind
  `guide`), the same five-strip leaf as it turns, the corners and arrow keys. But printed, not
  written in: a dark green cloth binding rubbed at the corners, a headband and ribbon, a marbled endpaper worked out a
  pixel at a time (no picture file), a title page with "This book belongs to", contents across a spread, and a spread
  for each of the cast in three parts: those who come to you, those who live there, those who come for one.
- **Each spread**: on the left a flash photograph from above, held in by four photo corners and set a little crooked,
  captioned with the cast's number as a plate (Pl. LIV); on most, half a metre chalked on the floor for scale, never in
  the same place twice. On the right the entry: the name, where it is met, its warning (GUIDE's line) in red, a printed
  account of any length or none, what earlier owners wrote, and ruled lines for your own notes (at least four).
- **No "Hurt" line, nothing that reads like a game** (Ric, same day: "i dont like the hurt tag", "backstorry for the
  ones we know", "dont make it seem lika game"): no numbers, rules or symbols.
- **Made to feel used, not generated** (Ric, 2026-12-10, asked what read as AI-made: "do them"). The accounts are
  uneven: the swallower's is one line, the Seven's four words, the Choir and the hooded men have none. **Every date in
  them is real** (the bones from 1786, La Voisin burned in 1680, Guibourg, the Resistance's telephone shelter under
  Denfert-Rochereau in August 1944, the Breton night washers); the book never invents one to look like history. **Three
  earlier owners** (`OWNERS`), each in a handwriting, never the book's type: pencil, who writes a lot on a few pages and
  names friends (Marc, Léa, Tom); blue-black ink, dates, tallies and "cf."; red ballpoint, who argues with the print.
  Three pages are crowded (the thing, the washerwoman, the operator), most have one note or none. Underlines, rings and
  arrows are drawn by hand (`rough`), not typed. The book's own history: a bookseller's pencilled "40 F", two earlier
  names crossed out above yours, "Third printing, with corrections", and an errata slip taped into the contents that the
  red owner also applied on the wax man's page. The plates vary: one taken out ("lent to Léa"), the White Lady's corner
  torn off, a second photo of the thing tucked in loose, close-up prints on three only. The cover's gilt is flat and
  worn off in patches (`wear`), worst where a thumb holds it.
- **Handwriting faces** (2026-12-10, Ric's yes to downloading them): Reenie Beanie for the pencil, Cedarville Cursive
  for the ink, Nothing You Could Do for the red, in `fonts/` from Google Fonts' GitHub with their SIL Open Font
  Licences (`fonts/OFL-ReenieBeanie.txt`, `OFL-CedarvilleCursive.txt`, `OFL-NothingYouCouldDo.txt`). `guide.js` loads
  them itself, from beside its own script (`HERE`, `FACES`), so the game and the mockup need no `@font-face` of their own.
- The Mare and the Borrowed stay Unknown, with only handwriting ("I had a photograph here.", "he looks like" crossed out).
- **Who is in it**: every line of `GUIDE` whose monster is not `off: true` (`listed`; the acolyte and the Ankou today).
  Turn one back on and its page comes back. Only `true` switches: the buried man's `off` is a distance (2.5 m) and
  once left him out. `test/guide.test.mjs` holds it.
- **The photographs are the game's figures** (`Painter`, the mockup's code): posed, laid on the floor they live on
  (stone, grit, the bone rooms, the bunkers' concrete, water) and lit by a flash from above, then printed with a white
  border, grain and the sheen of an old print. Nothing is redrawn. The swallower is its clean floor, the wisp a light
  down a tunnel, the Seven a ball ("Don't touch."); the one who hums has no photograph ("Heard, never seen."), and the
  Mare and the Borrowed, with no line, print **Unknown.** over an empty pair of photo corners.
- **Writing**: the accounts, localities and margin notes are Claude's drafts, waiting on Ric's words, as GUIDE's
  lines were. What you write (and your name on the title page) is the page's own, never acted or saved.
- **In the game** (Ric, 2026-12-10: "I like it you can add it to the game"): a fourth book in the pack's sleeve, to
  the right of the sketchbook with only its green cloth spine showing (`pics.guide` in `papers.js`; Ric, 2026-12-10: "to
  the right of the sketchbook and your seeing the spine of the book. And when you hover it it slides out a bit"). Pointed
  at, it slides a fifth of its height out of the sleeve (`.pp-thing.spine.up`), and its button is wider than the spine. It is shoved in 2 px from the sketchbook rather than spaced like the others
  (a bookmark slip out of its top was tried and taken out, 2026-12-10, Ric: "I don't like that little paper"). Clicked, it comes out shut,
  front first (`papers.js` makes it afresh each time); click the cover, then a page or the arrow keys to turn, Esc or
  "Back to the pack" to put it away. Like the notebook it counts as reading (`p.paper` is `"guide"`, through `act`, so
  the red one may go through your pack while you read). What you write in it is this browser's own, kept with the
  notebook's (`catacombs:notebook`, `guide`), never acted or saved. The dead keep it and the swallower never takes it
  (`RULES.kept`, `keep`), as the other books.
- **The red ones' page says nothing about hurting them** (Ric, 2026-12-10: "don't say anything about hurting the red
  one"), though a blow does send one off. Keep it so.
- **Not yet**: the items' half.

The new sounds (an acolyte crying, the wire cut, the Lady's scream and steps, the Mare riding and shattering, the
Choir louder, inside the swallower) are cues with no recording yet: their places are in `sounds/sounds.js`.

### Batch 1: what comes to you (2026-12-01)

Ric: "Can you add in all the mobs to the game now? Ask any questions you need". The cast is already designed:
`docs/mockups/catacombs/characters.html`, "Who is down there", the second draft with his changes of 1 December, a card
each with where they live, what they do, how to get past and what goes wrong. That page is the spec. His answers:
**"In batches, play each"**; **"Leave sound parts out"** (the initial creature-only batches; superseded for playable sound by the authorization above);
the close-ups **"Use them, with the setting"**; and his brother's notes **after all the mobs**, so they can point at
where the cast lives too.

Batch 1 is everything that comes to you, in `mobs.js`:

- *(Since 2026-12-03 the four have ground of their own and there is no clock: "Where they are", above. This is how it
  was.)* **The scare clock**, one per player: the first about 20 minutes after going down, then 15 to 30 minutes after the last
  real scare (one time in five 30 to 40). When it runs out, one of the four below comes, never the same one twice
  running, and only where it can be: no buried man or swallower in the bunkers' concrete, no swallower on the fourth
  floor, no wax man in the flooded part. A real scare is one of them noticing you, coming at you or touching you, your
  light finding it inside 5 m, or getting away from it. The clock waits while one is after you, and nothing comes on the
  first floor or on the surveyed sheets. Since 2026-12-02 it comes in residents' districts too: most of the second
  floor is somebody's now (below), and keeping it out would have all but ended it there.
- **The thing** (54): how it hunts, under "Why it is like this" at the end.
- **The buried man** (50): he feels your steps through the stone (not standing still, not in water, not in the middle of
  a wide gallery; careful steps take him twice as long), then the wall just ahead of you bulges and runs with grit for
  three seconds. Right beside it when he comes out, he has you: a blow and his close-up. Otherwise a hand feeling about
  for a second, then all of him after you on foot at 2.4 m/s. Out of sight for three seconds and he is back in the rock,
  getting ahead of you. He gives up after a minute, or once you are on concrete.
- **The swallower** (51): a round clean patch on a dirty floor, ahead of you where you are going, with nothing lying on
  it and room to go round by the wall. Step on it and it opens; you have three seconds to get off. If you are still on
  it, its close-up, and you wake a floor lower, wet, light out, some of your things gone (1 to 3 kinds, two of each at most: "Every monster" above). Throw something onto it
  (step 4's throwing) and it shuts on that and is busy for a minute.
- **The wax man** (52): at the far end of a gallery, lit by the five candles in his head. He never moves while anybody is
  looking at him; look away and he is about 6 m nearer, and walks on while nobody looks. Hold your light on him,
  unbroken and within 5 m, for twelve seconds and he melts. Look back when he is right there and he strikes: one blow,
  and your light is sealed at half for five minutes. Wax drops lie a step apart where he walked. He will not go through
  a squeeze.
- **The small things you can see** (57 and 59), one every few minutes, never the same twice in half an hour, never in
  the 90 s after a real scare or while anything has noticed you, on the first floor too since 2026-12-05 (`smallNow`): a light far off that goes
  out when you lift yours (the far light that was already in the game), a row of candles going out toward you, wet bare
  footprints that come off the wall and stop in the middle of the floor, a chalk arrow with the dust still falling, a
  breath across your beam, your own prints coming back beside you, your light dipping for a second. With the sounds
  left out there are seven of them, so the mockup's "one every 2 to 5 minutes" cannot be met yet (at most one about
  every four, and about one every nine measured); the chair, the skull and the wheel that moved are still to come.
  **The breath across your beam** (and the gasp that comes with it) **is never on the first floor, and at most once an
  hour below** (`breathRepeat`; Ric, 2026-12-10: "not the faint puff that was the one that was pissing me off so remove
  the faint puff on floor one ... and the faint puff should happen less on the other floors too").
- **The close-ups**: the mockup's own pictures, copied in by `tools/make-closeups.mjs` (only the ones the game uses; 1.5 MB for
  these four) and played by `closeup.js`: no fade, at once, shaking for about a second, then black. Settings has
  **Close-ups: Full, Still picture or Off**; a device that asks for less motion starts on Still picture. Each plays only
  at its card's moment: the thing when it kills you or hits you unseen, the buried man when you are beside his wall,
  the swallower when it shuts on you, the wax man when he kills you or strikes and you never saw him.

What waits for the next batches: the residents and the districts they own (so "never while you are in somebody's
area" has nothing to keep you out of yet), the one who hums, the cross and the totem, and anything that is only a
sound. The numbers are the mockup's; where something here is my own (how near a wall the buried man can feel you, how
far ahead the swallower lies), `mobs.js` says so.

### Batch 2: the second floor's residents (2026-12-01)

Ric: "Push everything. When your at 99% on tokens or you finish": so the batches go on without stopping to play each,
and are pushed as they are done. Batch 2 is the second floor's own scares, and the districts they live in:

- **Whose district is whose** (`claim`, `ownerAt` in `mobs.js`): the same in every game, as the ground is (`SEAT`;
  Ric, 2026-12-02: "Residents should claim the same spots each multiplayer game"), so it can be learned, told and
  marked. Where in the district each one stands is the same every game too. Every bone district on any floor below
  the first is the wall dead's. A district is kept with points that really lie in it, because the district map is
  warped by noise and its centre can be outside it. (The scare clock kept out of residents' districts until
  2026-12-02; see above.)
- **The second floor is mostly lived in** (`copies` in `mobs.js`; Ric, 2026-12-02: "the empty ground should be mostly
  full with like maybe 20% nothing", "Cuz your not always positively running into the mobs in areas that have them",
  and "Copies of everyone"). Past the one of each, about three districts in four get a copy (`seven~3`) of a
  resident their kind of place suits (`SUITS`): the two women (and the Seven, until it became many on 2026-12-02) where the ways are tight and turn hard
  (raw, the Hagues grid, cracks, the lattice; the braids and canyons for some), the man reading where there are rooms,
  the Ankou where it is wide (galleries, tubes), an acolyte anywhere in his part. The wrong part and a district in four
  are left to nobody. Measured: 19% of the floor's open ground is nobody's and not the hum's, the same in every game,
  and all 112 of them (the seven firsts and their copies) are there when somebody comes. Before, it was 69%, with
  places 236 m from anybody's ground. Each copy is a whole one: a Lady's leave and an Ankou who knows you are that
  copy's alone. Floors 3 and 4 are as they were.
- **The Seven** (45), as first built on floor 2 (**floors 3 and 4 only since 2026-12-07**; since 2026-12-05 it wakes only to a foot, a hand or a blow, gives you three to four
  seconds, and hunts by light alone: "Scarier", below): a black dot the size of a football in a tight tunnel of his district. Touch him and he unfolds,
  seven legs, and comes through anything at up to 5.4 m/s (twice your run), going at a light he can see from 17 m, else
  by sound (running 20 m, walking 11, careful 5, still never). He needs 4 m to get up to speed, and at speed he cannot
  take a hard turn: he goes 2 to 3 m past the opening and has to start again. A hit and he lies relaxed five seconds;
  three hits kill. Two minutes without finding anybody and he folds up where he is. His close-up when he kills you or
  hits you and was not in your light in the last 30 s.
- **The wall dead** (15): the walls of a bone district. Rubbing them awake was switched off for
  some hours on 2026-12-20 and is on again (`MOBS.walls.rub`, Ric: "Turn them back on"). Run with a shoulder against them for two seconds, all told in
  that district (walking counts a quarter as fast, careful not at all; ten seconds of not touching and it is forgotten):
  dust at one second, the skulls rattling at one and a half, then three or four brown skeletons come out of the wall,
  leaving holes the shape of where they were, and their close-up. They come after the nearest, stop at the district's
  edge, a blow each; a swing knocks one down for four seconds. When nobody has run in there for a minute they walk back
  and climb in. Being knocked back by them does not count as running (it did at first, and kept them out for ever).
- **The man reading** (13) **and the Mare** (47): an old man in a midnight-blue gown reading in a chalk circle with five
  candles. **His room is a small bare cell with one doorway** since 2026-12-24 (Ric: "his room is too big you cant see
  him when you walk in. he needs to be pretty much the only thing in the room"; ten of them, `READS`, found by
  `tools/reader-rooms.mjs`; it was the most open spot near his seat). Step into the room and he looks up and shakes
  his head, and the Mare is there, kills him and is gone; it does not touch you. **Since 2026-12-24 that is all of
  it**; with `MOBS.mare.haunts` on, for whoever was in the room, half an hour to an hour of pieces of it at
  the very edge of the light (three fingers, the edge of the skull, hair, an arm), never twice from the same side,
  further apart as it goes on and only while there is a light; go closer and there is nothing. At the end it runs at
  you from behind (its sprinting footsteps now approach from behind), its close-up, and it is over. It never hurts you.
  Nobody who did not see him die sees any of it. He is back in another room two hours later.
- The close-ups 45, 15 and 47 are copied in with the rest (`tools/make-closeups.mjs`).

Still to come: see the end of batch 6.

### Batch 3: cataphiles, acolytes and the Ankou (2026-12-01)

The rest of the second floor that needs no words:

- **Cataphiles** (1): alive, on the first floor and the second. Up to five about on each floor someone is on, coming
  from out of sight (25 to 60 m off, about every 15 s while there are fewer) and going home when nobody is near. They
  walk the tunnels, the surveyed sheet included, and sit for a while; their headlamps light them. Stand still by one,
  looking at him, for a second and he points a whole arm toward the nearest way up, right about two times in three,
  once while you stay. Swing at one and he runs.
  **2026-12-02** (Ric: "the cataphiles dont move they stay in one spot. add in trading. sometimes they will trade a
  bone for a bat sometimes they ignore you sometimes they are in groups sometimes they attack you. sometimes they have
  nothing"). They hardly moved because on the sheet they only walked straight lines a ray could see, and on the second
  floor the route they asked for would not cross surveyed ground (`route`'s `free` now lets the living), and one try
  at arriving every 20 s mostly landed in rock (measured: one cataphile in three minutes on the first floor, none on
  the second; after, five, each walking 15 to 40 m from where he was first seen). Now:
  - **Groups**: alone 55%, two 30%, three 15%. The others keep by the first, wait when close, sit when he sits.
  - **Mood**, one for the whole group: half trade, three in ten ignore you, one in five is **rough**, but only on the
    second floor (on the first nothing hurts you, so rough is read as ignore there). A rough group that sees you
    within 9 m comes at you, all of them, at 1.8 m/s, and strikes every 2 s: 0.1 of you bare-handed, 0.6 of his
    weapon's harm with one (a bat 0.18). Hit him and he runs; he gives up after 30 s or at 15 m, and leaves you be
    a minute and a half.
  - **You can always outrun one** (2026-12-02). Ric was beaten to death by a rough one he could not get away from
    ("make it so your a bit faster then them"): a hit slows you, and badly hurt your run is 1.7 m/s, under his 1.8, so
    each blow made the next one surer. Now he runs at 1.8 or at 85% of the fastest you can run right now
    (`slower`; core's `topSpeed`: hurt, wading, poison), whichever is less. Turn and run and you get away; back
    off watching him and you walk, as anybody does who goes where he is not looking.
  - **His voice** (2026-12-02, Ric: "Screaming if attacking wimpering if hiding"): a rough one screams as he comes
    at you and with every swing (the human yells), and runs, not walks, while he chases. Running off after you hit
    him he is to whimper; until Ric picks one of the three CC0 recordings in the listening room's candidates (S191–S193,
    downloaded 2026-12-02, Ric: "Yep") he is silent there (the yell that used to play is moved to
    the attack).
  - **His look, since 2026-12-16** (Ric: "go in the cataphile"): he was your body, pack and all, in another coat, and
    Ric took one for the Borrowed. Now he wears `docs/mockups/catacombs/cataphiles.html`'s caving helmet with the lamp on
    its brow, coveralls and a satchel at the hip, no pack (`other(..., "new")` in `person2d.js`, in the game and the Cata
    Guide). The Borrowed, an ordinary wanderer, keeps the old look.
  - **`?debug` on the address** (2026-12-02) numbers everyone the world holds near you, on the map and in a list in
    the bottom-left corner: you green, other players red, the Borrowed, wisps and cataphiles yellow. Ric saw, on his
    phone, on his first time in, a still figure in his own colours by the ladder that turned when he turned. Solo has
    no second player and none of the cast was there, and it would not happen again here. If he catches it with
    `?debug` on, a figure with no number is the drawing, not anybody in the world; a number says who it is.
    **Found 2026-12-03**: it was the drawing. Every figure was painted on one shared canvas and stamped onto the
    screen, the man last; a phone's browser that copies a stamp only when the frame is shown drew every figure as him,
    in his clothes, facing his way and never moving, while the cataphiles under them still traded and hit (Ric: "They
    still point the same way I do and dress the same way as me"). The painter now puts each picture on a canvas of
    its own from a ring of 256 (`stamp` in `person2d.js`); `test/page.test.mjs` holds it.
  - **What they carry**: three in ten nothing; the rest one or two of a bat, batteries, a candle, matches, chalk, a
    first aid kit, a bottle, lamp oil, a knife or (rarely) a headlamp. Each wants one thing, a bone most often.
  - **Trading**: E by one ("E: talk to him"). One who trades says what he would give and for what ("He'd give you a
    baseball bat for a bone"); E again inside 6 s with it in your pack and they change hands (a weapon onto your loop,
    the one there put down). One who ignores you looks past you; one with nothing shows empty hands; after one trade
    he is done. The **baseball bat** is only had from a cataphile: reach 1.05 m, harm 0.3.
  All numbers chosen. The earlier plan for spoken encounter gossip/directions is retired:
  Ric's later decision (2026-12-01) is that cataphiles mostly ignore you. The pointing gesture above
  describes the current implementation, not a new requirement for spoken directions.
- **The acolyte** (14), **switched off since 2026-12-07** (`MOBS.acolyte.off`; Ric: "remove the acolytes spawns for now")
  after a playtester ran into about four of them. Their districts stay reserved so other residents stay in place.
  Old saves drop their acolytes and let candles they already lit burn out. When enabled, one walks a district in
  each part of the second floor (`acolyte1` in the lower quarry,
  `acolyte2` in the old workings), in a brown habit with the hood a hole and a tray of candles, lighting a candle in a
  niche every 6 m. Each burns twenty minutes and shrinks, so the trail says how long ago he passed; it goes out
  behind. He hears at two thirds of the usual distances and his eyes are bandaged, so a light means nothing. Heard,
  he pinches out the candle and listens half a minute; heard again, he screams audibly, and what it does is
  kept: the thing comes. Kill one and there is one candle on him; another walks the district an hour later.
- **The Ankou** (22), **switched off since 2026-12-06** (`MOBS.ankou.off`; Ric: "remove his spawns from the game for now he is broken"): a district of the old workings. Very tall, black rags, a hat so wide it is most of him, a scythe
  with the blade the wrong way, and a two-wheeled cart with the dead on it in their own coats. He walks and kneels, and
  turns round 8 to 40 seconds apart, stopping half a second before (the creak and fiddle now stop too; the stopping is
  drawn). Rob the cart from behind: E, and it is searched like anything else (`RULES.stuff.ankou`: what the dead had,
  weapons one time in three). Seen stealing: his close-up, you are off the cart, and after a moment to turn he comes
  after you, no faster than you and never out of his galleries. He knows you after: if he ever sees you again, one cut.
  Stand in his way and he waits ten seconds for you to move. Dying near him putting your things on the cart is not
  built yet.

### Batch 4: the deeper floors (2026-12-01)

The deeper floors:

- **The washerwoman** (21): two districts of the flooded part of the third floor. Under the surface she is a paler
  patch with hair spreading round it, and rings on the water with nobody in them. She feels anything moving in the
  water by its ripples (wading 15 m, running 25, careful 5; nothing on dry ground), comes up near you and looks, goes
  under, then comes up beneath you and has your legs: her close-up, and she drags you toward deeper water. You cannot
  walk; E, again and again, struggles free (about four quick presses), and reaching dry ground ends it too. Five
  seconds held and you are pulled under. The page says "Something has your legs. E, again and again."
- **The hooded men** (8): one district of the bunkers. Six, in brown leather with crossed belts and black hoods, walking
  in twos and burning crosses as they go: charred on the floor, warm ash for a quarter of an hour, a glow for the first
  three minutes (it lights the ground round it). About once an hour all six meet round a burning cross and chant ten
  minutes (the chant now plays during the meeting), and walking into that room is all six shooting. **Single fire**
  (Ric, 2026-12-02: "they needs single fire weapons they need to only popup when they get close and you should see them
  first before they see you if your looking their way", and "a cooldown on the jumpscare"): old bolt-action rifles,
  one round then 3.5 s working the bolt; a round hits 85% of the time close, falling to 30% at 20 m, and a quarter less
  often somebody running; a miss cracks past ("A round cracks past you"). A pair hears you running at 12 m, walking at
  7, careful steps at 3, and sees a light in front of it from 8 m (was 20/11/5 and 12), and each carries a shaded
  lantern, so somebody looking their way sees them well before that. Aim 1.2 s first. The gunshot is now one round:
  the last of the MP5 recording, the only one that rings out alone (`tools/build-sounds.py`, 1.64 s for 0.65 s). They never
  follow you past their district. A round of theirs does 75 of your 100 (since 2026-12-02; "Every weapon", above). A
  swing kills one; he stays dead an hour, and the first time each falls he leaves his rifle with 4 rounds in it. Their close-up when they kill you, or when
  a round hits you within 8 m, at most once in five minutes (before, it came at every round if you had not seen them
  for 30 s). The arms room is not built yet.
- **The priest** (10) **and his demon** (46): one chapel on the fourth floor. A black vestment with a gold cross upside
  down on the back, white lace sleeves, a shaved crown, a black altar whose candles do not flicker, and a gold cup on it
  you can take (it does nothing; the pack calls it "A gold cup"). Come within 4 m of him, through the door, and he
  turns with his arms up: it is lying in the floor between you, a darker patch with orange eyes, and gets up in two and
  a half seconds. Then thirty seconds of it: a blow a hit, 2.4 m/s against your 2.7, never tiring, and it does not fit
  through a squeeze. Then it lies back down into the floor wherever it is, and he will not call again for twenty
  minutes, so somebody can go in after and take the cup. Its close-up if it kills you. The bell now sounds once on approaching the chapel.

### Batch 5: the ones who come to you alone (2026-12-01)

The ones who come to you alone, each seen by nobody else:

- **The one who hums** (53): many areas on every floor below the first (`humsAt`: about three districts in ten, lying
  over everybody else's). It does nothing until your light goes flat (the batteries, never switching it off yourself)
  with nobody alive within 12 m and no other light by you. Then you have three seconds to start putting a battery in;
  it waits while you do, and is gone. Any light saves you, and so does somebody near. Otherwise its close-up, and it
  has you. Its three recorded warning notes now sound a second apart: change batteries early and it never comes. It is outside the scare clock; being taken starts it
  again.
- **The looser clock** (until 2026-12-06): the wisp, the Borrowed and the red one came one at a time, every 20 to 40
  minutes, never the same one twice running (`tickUneasy`). Each player's director brought them from 2026-12-06 (below, "HORROR-2"); since 2026-12-16 the Borrowed and the
  red one come on a fixed gap and the wisp is switched off (below, "No director").
- **The red ones** (37; many since 2026-12-24, "The red ones", below): knee-high, red all over, big ears, two stubs of horn, yellow eyes, a thin tail. Remade
  2026-12-06 (below, "HORROR-2", the wisp and the red one): he opens your pack while you are busy.
- **The wisp** (27): remade 2026-12-06 as a friend's light that is not a friend (below, "HORROR-2"); switched off
  since 2026-12-16, kept for another prize's story (below, "No director"). Not to be confused
  with the far light that goes out, which is one of the small things.
- **The Borrowed** (34): an ordinary wanderer by the look of him, a stranger in an oilskin coat with a pack (`other()` in
  `person2d.js`, the cataphiles' old look, a coat picked when he comes). He was once to be you with your arm swinging with
  the leg on the same side; `same` in `person2d.js` can still draw that, but nothing sets it, and Ric kept him as he is
  (2026-12-16). He follows behind and comes closer in the dark (since
  2026-12-05; "The Borrowed comes for you" has how). Now and then he turns one of your chalk arrows round or puts your light out.
  The arrow he chalks himself is in your coat's colour (`p.colour`), as yours are. Until 2026-12-09 it took the colour
  of your last mark, so it was white before you had chalked. What he pencils on your open map is on the floor's sheet you
  were looking at, in this game only (`scribOn` in `papers.js`, one canvas a floor, kept for `world.game` like your own
  pencil). Until 2026-12-09 it was one canvas over all four sheets and the survey you choose a way in from, and it
  outlived the game. `test/page.test.mjs` and `test/monsters.test.mjs` hold both.
  Swing at him and he is not there. After twenty to thirty minutes he is gone. His whispering now plays only to his target.
- Their close-ups (53, 27) are copied in with the rest.

### Batch 6: the cross, the totem, and the women of the old workings (2026-12-01)

The ones you deal with, and what holds them off:

- **The cross and the totem** (the mockup's "The cross and the totem"). The cross, tapped in the pack, is held up ten
  seconds at a time, cracking each time, three uses; holding it you go at careful pace (it takes a hand). It keeps the
  White Lady, the washerwoman, the wisp and the Borrowed off you; nothing on the living or on demons. The totem turns
  one death into being knocked out for eight seconds, waking with full health, and breaks. In the mockup they are the
  prizes of the spiritists' table and the operator's switchboard; neither puzzle is built, so until then they turn up
  very seldom (`RULES.stuff`). A totem is only ever in a chest, never on a body, a skeleton, a bag or the Ankou's cart
  (Ric, 2026-12-01: "Totems won't show up on dead bodies cuz it would have been used").
- **La Voisin** (11; switched off since 2026-12-24): crimson velvet sewn with gold eagles, a white coif, two green bottles, walking up and down one
  narrow way of the old workings that you cannot get past her in. At 10 m a line of text: "Orange water, and smoke."
  Speak (E) and there are two bottles on the screen (or 1 and 2): one water, one poison, new each time. Either way she
  steps aside. Poison: 10 to 15 seconds and your hands go green and you slow, ten more and you cough blood, ten more and
  you are dead; the kit does nothing. Choose right three times in a row and she takes you instead (her close-up).
- **The White Lady** (20): a white gown with a long train, black hair, a little cold light of her own, in another narrow
  way of the old workings. At 8 m she asks you for one thing (the same thing each time for each person): something you
  carry, your light out, to be walked with (20 m), or one dance (stand with her five seconds). E agrees, and the way is
  open for you for about an hour. Push past without her leave and you are thrown 4 m, a blow. Hold the cross up and she
  lets you by without asking.
- **The Choir** (16): a hall on the fourth floor, seven in gray shifts with their heads tipped back, candles all round
  and a wooden cross on a stone at the far end. Their singing now plays and stops on entry. Step in and they are all looking at
  you; leave and nothing happens. Go on past the third row and the door shuts (nobody in there can get out), the cross
  turns over, they pray very fast four seconds, every light goes out, two seconds of black; then a faint red with
  nothing lit, all of them dead and one standing in the middle; five seconds; black again, four; her close-up, and you
  are dead. A totem wakes you outside the door. Afterward it is as it was, and your pack is in the middle of the floor.
- Their close-ups (16, 11, 20) are copied in.

Not built yet, from the mockup's cast: the spiritists' table (9), the operator's switchboard puzzle (see below), the
hooded men's arms room, the things that moved (59), and your things going onto the Ankou's cart when you die
in his galleries.

### The operator, after batch 6 (2026-12-01)

Ric: "build the operator. Don't worry about the sounds. Just make it so there is a place for the sounds."

- **Him** (48, `tickOperator` in `mobs.js`): one district of the bunkers on the third floor. A gray-green wool coat, a
  rubber mask with two round fogged eyes, a headset, and a black wire from it along the floor behind him all the way
  back to his switchboard on a wall (six red lamps over the jacks). He sits at the board, walks his corridors laying
  the wire where he goes and taking it up where he walks back over it, and goes back to the board every few minutes.
- **His phones**: ten on the walls round his area, 20 m apart, each with its own painted number and a name. "His area"
  is what his wire reaches, not the district's line: his district and the war ground beside it that no other resident
  keeps, within 55 m of the board. Most of his districts are about 30 m across, and inside the line only one to three
  phones fitted (measured 2026-12-01); now it is nine or ten in every world tried. Now and then one rings for twenty
  seconds, and about half the time it is him.
- **Answering** (E at a phone): a ringing one that is him gives breathing and nothing else, and from then on he comes
  at you on sight from 14 m in front of him until you leave the floor. One that is not him: nobody there. A phone that
  is not ringing: you wind the crank and a box asks for a number, typed (Ric: "it should be text and you type it"); a
  number on one of his phones rings that phone, and anything else is "Nobody answers that number." If you have never
  heard him breathe he walks straight past you.
- **The wire** is 70 m. He cannot go past it: at the end it goes taut and holds him. He comes at 2.2 m/s, slower than
  you run. If he reaches you the wire goes round your leg and he pulls you back along it toward the board, a blow
  every three seconds. A friend can pull you loose; alone, E again and again struggles free, until a friend-pull interaction is implemented. His close-up is 48.
- **Left out on purpose**: the switchboard puzzle of six callers (Ric deferred it: "Idk yet. Probably won't happen"),
  and the wire catching on pillars and corners, which for now is only its length. The sounds he asks for (bell,
  receiver, crank, breathing, line hum, steps, wire, board) are assigned in `sounds/sounds.js` and follow his state in `sounds/sound-scene.js`.
- `test/walk.test.mjs` holds all of it: the phones (how many, on walls, own numbers, 20 m apart), walking past somebody
  who never heard him, the crank and a typed number, the breathing, the grab, the drag and the blow, struggling free,
  the 70 m, and forgetting on leaving the floor.

### The spiritists' table, card 9 (2026-12-01)

Ric: "its random amount that you find there sometiumes none sometimes with blood all over. the ods should be real. and
also if you kill them the mare follows you."
- **What you find is different every time**: nobody; one to five waiting (each number as likely); or a game that is
  over, with blood all over the cloth and floor, the losers slumped and the winner gone. Each of the three comes up about
  a third of the time. That split was chosen, not given by Ric.
- **The odds are real** (Ric, after: "everytime you shoot its a 1-6 chance you die. also everyone else there. because
  you spin it"). One bullet in six chambers, and the cylinder is spun before every pull, so every pull, yours and each of
  theirs, is exactly 1 in 6. Nothing carries over between pulls. Never weight the gun, the spin or the order. What that
  adds up to, worked out exactly: with the spin picking who goes first, your chance of walking away is 1 in (others + 1).
- **When somebody dies, a bullet goes back in** (Ric: "whens omeone dies they put a bullet in it again probably need an
  animation for that too"). The gun goes over to the next one alive, who puts a bullet back in and passes it on, so
  there is always exactly one. On the card it is "A bullet back in", seen from as far back as the other pictures and
  kept simple (Ric: "dont overcomplicate it"): the gun slides to them, they fiddle with it, it slides to the next.
- **Kill them and the Mare (card 47) follows you**, as it follows whoever saw the reading man die: pieces round
  corners, then it running at you at the end.
- **Once you sit you cannot get up**: try, and they shoot you.
- Seen from above for now, like everything else. First person is the later direction below.

### Later: the spiritists' table in first person (parked 2026-12-01)

A future direction. Work started and stopped on 2026-12-01 (Ric: "we are gonna stop this for now but make notes about
this being a future direction"). Nothing of it is in the game yet. **Card 9 in `docs/mockups/catacombs/characters.html`
shows the table from above for now**, like every other card (Ric, same day: "card 9 for now make it so its the top down
view for now. with the 3d being a future mockup"). The first-person table is a mockup of its own, beside that page and
out of its build: `table.js` (the models), `bake-table.py` (bakes them into `table.json`) and `table-play.js` (the old
game code, loaded by nothing).

**What Ric asked for.** "for 9. i want it to go first person mode when you sit down." Then, after the first version:
- **No looking round.** The view is fixed from your chair. All five seats are in it without turning.
- **Click the gun to reach for it.** On your turn your hand goes to the gun on the cloth because you clicked the gun,
  not a button.
- **Once you sit you cannot leave.** If you try, they shoot you.
- **The flash and the blood happen** when somebody is shot.
- **The gun goes to the side of your head.** Then, on seeing it there (same day): "you dont need the gun when its on
  your temple. just bringing it up to your temple". So show the hand *bringing it up*, and let the last frame leave the
  gun out of view. Don't draw it resting at your temple.
- **The same moves for the other players**, "because you can play this with friends too". A friend at the table is a
  sitter in their own coat, so every sitter needs the full set: lifting it to their own temple, the flash, the hit, the
  slump, and aiming at somebody who gets up. The five dead already have this set; a friend's model needs it too. (The
  card's `online` text already says up to five players sit in the empty chairs.)
- **Better models** than the first version.

**Where it stands.**
- `docs/mockups/catacombs/table.js` has the new models: the room and table, five sitters (a veiled widow, a top hat,
  spectacles, a woman in a red coat, a moustache), your hands, the revolver, the prize. There are two views: wide (`L`,
  540 × 310) and a phone held upright (`P`, 250 × 420, the table a long oval so all five fit). Every sitter has frames
  for idle, lifting the gun (`up1`–`up3`), the flash, the hit (`hit1`–`hit3`, blood out of the far side of the head and
  onto the cloth), dead, aiming at you (`aim1`, `aim2`) and shooting.
- **Bake it in pieces.** One program holding all of it ran over seventeen minutes on the graphics card and never
  finished. Split up (the room, each sitter, your hands with the gun) it takes 4 to 60 seconds a piece.
  `bake-table.py` does that for both views, four jobs at a time, and keeps what it has baked in `table.json`, so a
  piece is only drawn again when it changes. Its last run was stopped part way and the models have changed since.
- **`table-play.js` is the old game** (look round with the mouse, buttons for "Pick it up" and "Get up and leave"). It
  reads the old one-view picture data, so it has to be rewritten for the two views before it can run again.
- The gun's frame for each chair, worked out from where the seats are (`gun0`–`gun15`, a sixteenth of a turn each):
  wide `[8.68, 6.25, 4.09, 1.89, 15.25, 11.84]`, upright `[6.88, 5.49, 4.04, 2.59, 1.19, 11.91]`, for seats 0–4 and then
  you. Round them.

**What is wrong in the pictures, still to fix.**
- **The candle is on the wrong side of the people.** It is part of the room picture, which goes under every sitter, so
  people behind it are drawn over it. Bake the candle and the things on the cloth as their own layer and put it on
  after the sitters behind it and before those in front.
- **Odd shapes from the chairs at the bottom left**, clearest in the upright view: the near empty chair, and a sitter's
  chair overlapping it. Each sitter layer brings its own chair while the room also has empty chairs.
- **The gun at the temple**: last tried at upright `(.25, .57, .36)` and wide `(.4, .5, .36)`, turned `.3`. That is now
  moot: end the lift with the gun going out of view.
- **Your resting hands** read as fists, because the fingers are short and seen end on. Their curl was lowered from .4
  to .15 and that has not been looked at yet.

**To do, in order.** Fix the candle layer and the chairs. Rebake with the split script. Rewrite `TABLE` in
`table-play.js`: pick the view by the screen's shape; no looking round; click the gun to reach; trying to get up
means being shot (a sitter's `aim` and `shoot` frames, then black); the flash and blood on every shot. Then give a
friend's model the same frames. Then put it back on card 9 (load `table.json` into the page the way
`bake-characters.py` loads the close-ups) and test it on a phone and a computer.

## The King's Crown (built 2026-12-03)

**Out with the crown (built 2026-12-11).** Three pages (`draw/crown.js` `award`, from
`docs/mockups/catacombs/complete.html`): Garnier's last letter; the crown on the dark in the title's blackletter, holy
light turning behind it for whoever earned it and never died; then the register, set like the Cata Guide's pages and
read by your light: who was near which lock, who died where, who left, and for whoever earned it, a photograph
of his Cataphile from above with the crown on, facing your pointer. Then the summary (2026-12-20, Ric: "like a strava
map almost lol. and with the different colors", "how many batteries and candles you went through"; `summary`): the
register's second leaf, everybody's way through the quarry on the carried maps in their own coloured pencil, played back
over the run's time (`draw/route-map.js`, which the mockup runs too), then a table of what each used up (sets of
batteries changed, candles lit, matches struck, chalk marks, things thrown, and km walked) and the run (time down, how
many floors deep anybody went, who died). It is the players' own record, `p.run` in `rules/core.js`: a point every 3 m
walked, straight runs kept as their two ends (about 30 KB a player for a long game), kept on the player so it is saved,
sent to late joiners and carried in a kept game. Pencils are given in the order people first came down and never handed
on. Nothing shows it before the crown is out. "End the game" leaves the server and goes to the
title. The crown goes to whoever was within 40 m, on the same floor, of any one lock when it opened and is still on the
server when it comes out (`rules/crown.js` `saw`, `test/earn.test.mjs`). It is worn from then on, the fourth number of
`dress` (`draw/person2d.js` `worn`, the crown mockup's `drawnCrown`), shimmering if he never died that game, and kept in
the browser as `catacombs:crown`. Once it is lifted nobody can join: the room service lists the server finished.

Ric: "Do. All 4 stages please", for [docs/KINGS-CROWN.md](docs/KINGS-CROWN.md), which is the spec. What was built, and
the calls Claude made where the spec left them open (each one Ric's to change):

- **`?test=pieces` skips to the map pieces** (2026-12-04, Ric: "Build test link", then "like open a local host on ur
  browser"). `index.html?test=pieces` starts a world of your own, never a server, with the crown led, the skull wall and
  the plaque opened and emptied and the third man found, and puts you in the gravediggers' cellar on floor 2 with the
  letter, the confession, the note, the scrap, the red candle and all three pieces in the notebook. It is for trying
  Puzzle 5 and the tomb without playing the crown through, served locally
  (`python3 -m http.server 8912 --bind 127.0.0.1`, then `localhost:8912/catacombs/index.html?test=pieces`; `?test=crypt` starts at the bone wall instead).
  It only does what playing up to there would have done; nothing on the title or in the terminal points at it.
- **The tomb is on floor 3, behind a wall of skulls, and the third man's skull opens it** (2026-12-04, Ric: "i want the
  kings crown to be on level three"; "instead of a normal skull it should be named after the guy whose skull it is. you
  will need it for getting into the kings room"; "Gap in the bone door"). The crypt (place 3) is off a passage of floor
  3's quarry, `CROWN.tomb` in `ground.js`, picked by walking floor 3 from the shaft up at 151, 342 for a passage with 15
  by 10 m of solid rock beside it. Place 4 is two metres of way into the rock, ending at the `bonedoor` prop; the crypt is
  a `gate` ("crypt") and rock until `use` takes the `gskull` from the pack (`st.door`, saved). The way in has no zone of
  its own and stops where the crypt's zone starts, because a zone walls everything in it that is not its own place: the
  first try overlapped and pinched the opened way to 0.22 m. His skull is its own thing, `gskull`, never one of the
  skulls (it does not stack with them or get thrown in their place), named for him in the pack (`crown.dead()`).
  The door's flag is `gone`, not `open`: the drawing sets `open` on every prop to mean "searched". The prop cache in
  `view2d.js` now keys on the coffin's lid and crown and on the door, or a lifted lid stayed drawn shut.
- **The crypt says nothing; it is all pictures and moving** (2026-12-04, Ric: "i want there to not be words explaining
  everything"; the whole of what he asked is in `docs/KINGS-CROWN.md`, Place 4). E at the bone wall returns `doorwall`
  and the page opens `bonewall` (`draw/crown.js`): the skull wall's art, 4 × 7, the gap a button that acts
  `setskull` (`crown.setSkull`). That opens the gate, stamps `st.doorAt` and sends `dust` with `shake` to everybody near
  (sand, `screens.dust`, and `body.rumble` shaking the view). The coffin answers only within 1.15 m: `lid` and `crown`
  stamp `st.lidAt` / `st.takenAt` and give the player `p.act` (`push` 1.8 s, `grab` 1.4 s), during which `core.js`
  holds him facing the coffin and `person2d.js` draws both hands shoving or the left hand taking the crown to the pack
  (`actU`, the share done, worked out by `view2d.js` from the world's clock, never written on the player, who is
  saved). The bone wall opening and the lid sliding are drawn from the same stamps (`anim` in `view2d.js`). Then
  `king` (**E: inspect the skeleton**): `st.king`, the jump scare, and `mobs.king` stands the King up alone beyond
  the coffin; taking the crown raises nobody now (Ric: "Only the King"). **Superseded 2026-12-04 by [HORROR.md](docs/HORROR.md), built** (Ric: "All of HORROR.md"): there is no E on the skeleton. Taking the crown puts the crypt's four torches out one at a time, farthest first (`doused`), and in the dark he is gone from the coffin, unseen and silent, with no jump scare; his first reach is the jump scare (close-up 45), once. He hunts the crown, not a player (`kingHunt`/`tickKing` in `mobs.js`). **Superseded again 2026-12-08** (below, "The King left lying"): the torches still die, but nothing rises; E on the skeleton is back as the only way he gets up. `?test=crypt` starts in front of the bone
  wall with the skull in the pack.
- **The crypt is lit, and the coffin lies flat** (same day, Ric: "the room should have torches in every coorner
  eluminating the entire thing"; "you need to see the other side of the coffin"; "flashlight should jkust make thigs
  brighter. not make shadows ... just shorten the coffin pretend its on the cground"). A torch stands in each corner
  facing in (`corners` in `ground.js`, light r 5.6, i 1.5): four is all the shader takes besides your own beam. The
  coffin is a new ground kind, **12, low**: solid to walk into, but `shade` in `view2d.js` passes over it and its rim
  without dimming anything, so it throws no shadow for your sight, your beam or a torch, and the view's own `sees`
  draws what is past it (the rules' `sees` still stops at it, so nothing that decides anything changed). Anything else
  given `k: 12` lies flat the same way. Its top is lit as floor, not as a wall face (`onlow`), the beam that reaches
  its edge lights the whole sprite (`shoneOn`), and the things picture is laid over the whole of it, not only its first
  20 cm (until then the middle of the lid showed the floor through it).
- **THE KING is cut in the lid** (same day, Ric: "the top of the coffin should read The King. in pixelated lettering",
  then "sideways is perfect just make it stylized better take up more room on it. make the coffin look good"): a lead lid
  in a dressed stone bed, a raised panel in an engraved border, studs round the edge, a little crown at his head and
  THE KING along the coffin in 5 × 7 pixel letters with a rule above and below, each cell one of the picture's own
  pixels, a dark cut with a bright lip (`lidTop`, `cut` in `person2d.js`). It turns round when the coffin faces left on
  screen, so it is never upside down, and it slides off with the lid.
- **The King is the catacombs' own skeleton, wearing the crown's own drawing** (same day, Ric: "the skeliton didnt match
  the rest of the game", "the kings crown has been designed already. use it please", "we have made skelitons already. why
  not use those? add the crown?"): in the coffin he is the `skeleton` prop turned head to the head end, on the rags of his
  robe, and the crown on his head and in the hand that takes it is `pics.crown` from `papers.js`, the same picture the prize
  card and the award show, made small (`crownAt`, `crownSmall` in `person2d.js`) and set upright on the screen. Don't draw
  a second skeleton or a second crown for him. Up and walking he is one of the wall dead (`bonewalker`).
- **You can run from the wall dead** (same day, Ric: "like 1 sec between hits probably. and rn your person gets stuck by
  the skeleton"): `MOBS.walls.gap` (1 s) between any two of their blows on one man (`p.boned`), `halt` (1 s) standing
  after a blow, never faster than half of `topSpeed` (85% until 2026-12-20), and the last step of a route that ends short goes straight at
  him. Stuck was `move` taking a knock into a wall for feeling for a gap and putting him side on in a squeeze; it no
  longer does while `p.hit > .3`.
- **One red line on each piece** (2026-12-04, Ric: "if you get the last one you dont need to find the others", then
  "one line each. but they need to kinda be randomly drawn lines and can meet in a weird spot not right on the corner").
  All three lines used to cross on whichever piece held the tomb, so that piece alone gave it away. Now each man drew
  his own line on his own piece only (`inkLines` in `draw/crown.js`, clipped to the piece's torn edge), at an angle from
  the game's number (`ink`), turned until it runs a third of the sheet across his piece; each wobbles like a hand's line,
  less near the crossing so the three still meet. The tomb falls 6 to 12 m from the sheet's middle (`spot`, crown.js
  `cut`), never on the corner where the pieces join.
- **The sheet's Turn button** was given the floor arrows' class by mistake, so it drew as a bare corner in the middle of
  the map and a click on it turned the page (2026-12-04, Ric: "a weird arrow in the middle of the map that is pointing to
  the right and when i click it it flips the page"). It is `.pp-rot` now, and a tap on the sheet or its button never turns
  the page.

- **Multiplayer only, for now.** None of the crown's places answer until somebody leads it, so a world on its own is
  exactly as it was. **Since 2026-12-10 a server is after one prize, chosen by whoever makes it** (Ric: "When making the
  server. They should choose which item they are chasing. And it should show on the server list which item"): the host
  leads it, everybody who joins aids it, and the prize menu below is no longer shown, its code deleted on 2026-12-12 (`prizeMenu` in
  page/world.js acts `prize` itself). This replaces "five lead the five prizes" on one server; see "The way in, on scraps" below.
- **The letter leads to the page it encloses** (Ric, 2026-12-03: "When you read the letter. It should take you to the
  next page the one he said he leaves with you. Otherwise you don't know where you should spawn"). Going in on the
  crown, the letter's button is "Read the page he enclosed", the confession's is "Choose where to go in", then the way
  in (`prizeMenu` in page/world.js; `show`'s fourth argument is the button's words).
- **Going in on the crown brings one more set of batteries** (Ric, 2026-12-04: "when you do the kings crown you get 3
  extra batteries", then 2026-12-05: "actually..... do just 1 not 3 more"). `ready` in `rules/crown.js` hands it over
  with the letter and the confession, to whoever leads or aids, once each: four sets in all instead of three, still one
  place in the pack. It runs on the surface after joining
  has filled the pack to three, and going down tops nothing up, so nothing is lost or doubled. `test/crown.test.mjs`.
  **The letter and the confession are each player's own, one of each a game** (fixed 2026-12-09): `ready` used to pack
  them through `pack`, which shares papers, so an aid going in handed the lead a second letter and confession with fresh
  ids. They go straight into the bag now, never shared, and only to somebody without one; `tidy` merges an old save's
  duplicate confessions into the first, keeping every line.
- **The opening letters use Ric's revision** (2026-12-04): "To the Explorer", the unchanged 1786 paragraph, the sacred coffin hidden by the gravediggers, Garnier's dying friend three months ago, the marked Innocents wall, and payment worth more than the crown. The second page begins with the seeded skull-count clue, then "Three of us, three pieces", the three marked names, and **the full letter-to-symbol cipher key from the start** (Ric: "instead of giving you the letter to symbol code when you solve the skulls give it to on this page in the beggining please"). It replaces the priest's faded confession story. The skull niche holds map piece 1 and Jacques's encoded note in two searchable slots; each loads through the ordinary timed search and is clicked into the pack, rather than automatically awarded. Search progress and remaining items are shared and saved, and never refill. Older saves whose walls were already open keep their previously awarded items without creating duplicates. It no longer reveals a carved key or opens the sketchbook. The page can still be read beside the pack and copied by hand if wanted. The key uses the same seeded alphabet as the encoded note; no puzzle answer changes.
- **Keep the original Innocents E interaction** (Ric, 2026-12-04: "i just want the e prompt back to what it was"). The prompt is **E: look at the wall**, before and after solving the skulls; the original interaction point, range and skull close-up stay intact. Only the solved wall's contents use the requested searchable slot. Do not replace the prompt with "look in the slot" or change the interaction range. The page test checks the prompt and E action in both states.
- **The prize page is slips of paper** (no longer shown since 2026-12-10, when the server's maker picks the prize; Ric, 2026-12-03: "needs prettied up. Like way nicer to see and use on
  mobile"): each prize a card of the letter's paper, its difficulty as one to three dots, a red seal on the one you
  lead or aid, the unbuilt ones greyed and shorter on a phone; Back and Go in sit in a bar that stays at the foot of
  the screen, so going in never needs a scroll.
- **Every map is in the pack from the start, and only the first shows where you are** (Ric, 2026-12-03). The floor
  sheets folded in with the first show the PNGs baked from `map/floors.js` (since 2026-12-04).
- **Floor 1 marks every way down to floor 2 with a plain blue ring**, like the lower-floor maps (Ric, 2026-12-03: "Give me the level 1 map with the entrances to level two marked. As blue circles with a dot in the middle"). The nine shafts come straight from `world.levels[0].downs`, plus the top of the long sloping descent from `world.ramp.top`: ten marks, including the ninth Rue Neuve connection that used to be unmarked. `papers.js` places an SVG overlay on the original survey in the same scale as the player marker; it moves and zooms with the paper, shows on the carried map and entrance-selection sheet, and hides on lower floors. A paper halo keeps the west-edge marker legible beyond the sheet crop. The centre dots from the original design were removed on 2026-12-04 at Ric's request; every map key now says "Red: up · Blue: down". No ground changed. `test/page.test.mjs` checks all ten positions, the symbols, floor switching and unchanged multiplayer state.
- **Answers come from the game number** (`Ground.h32`), kept in the crown's state so a save carries them: which skull
  (a count and a row), which man (and so which letter on the plaque), the cipher's key, which heap and which way the
  map turns.
- **The skull wall is one wall for the whole group** (Ric, 2026-12-24: "i want everyone to be looking at the same wall so if someone clicks something everyone sees it. when someone clicks the right one they see the skull sink in and it open"). `skull` in `rules/crown.js` sends a `skullpress` event to each player within 12 m, and `skullPressed` in `draw/crown.js` moves that skull on every open wall, the presser's included. After a right one the slot opens for everybody looking, and nothing more can be pressed while it does. Your own press still goes in at once, before the host has answered.
- **The skull wall has three attempts, shared by everybody**, instead of a minute's rest (Ric, 2026-12-03: "if you get it wrong 3 times in a row it does the skeleton jump scared and 3 skeletons jump out"). The first two mistakes rattle immediately; the third plays the existing skeleton close-up and releases exactly three wall dead on floor 1. Nearby players are taken out of the puzzle so they can react. The count then resets; a correct answer clears it and opens the niche. Closing the screen, changing players or saving does not clear mistakes. The skeletons can cross surveyed ground in the 12 m round the wall, then return after 15 s with nobody there. Old saves lose the obsolete wall timer. **The floor 2 plaque no longer jams either: a wrong letter rings a bell, and a second in a row brings the buried man out of the nearest wall with his jump scare and his blow, then after you as always (Ric, 2026-12-04: "It should be a danger if you get it wrong. Not just a minute wait", "If you get it wrong it plays a bell and nothing happens. Get it wrong twice the burried man does a jump scare", "Take the lock out"). The bell is the priest's one bell (`priest-bell`) until the game has one of its own.**
- **The puzzle is an actual wall of skulls and stacked long bones**, seen from in front (Ric, 2026-12-03: "I don’t like that image lol I’m saying that same quality I want it to actually look like a wall of skulls"). This replaces the separate skull-icon buttons. `draw/skull-wall.webp` is continuous, detailed ossuary art made with the built-in imagegen tool and redrawn as coarse pixel art in the existing skeleton scare's bone palette at Ric's next request ("Fit it to the game style. More pixelated"): six skulls across and five down, repeated sideways for five rows of exactly 13 (`ACROSS` in `rules/crown.js`; 24 until 2026-12-24, Ric: "should only be 13 wide and you shouldnt have to scroll shrimnk it if needed"). Transparent hit areas sit over those skulls. The count and carried confession stay readable; each skull's number is cut under its jaw in the long bones laid there: photographs of real human bones, made into the skulls' pixels and tones and baked with them into one picture, `draw/skull-wall-13.webp` ("The numbered wall's bones", below), always showing, and the rows carry no numbers (Ric, 2026-12-24: "under the skulls and look like they should be there"). The whole wall is on the screen at once on any device: a skull is up to 72 px wide and shrinks to fit (`--c` in `page.css`). The original bug was Ric's "it doesn’t tell you how many in the row. It draws a plank".
- **The crown is designed** (Ric, 2026-12-03: "The crown needs to be designed", then "Make the kings crown fit the rest of the game", then "Remodel it. Make it yours"): the king of the beggars' crown, so nobody made it for a king. It is pixel art drawn with the rest of the pack (`pics.crown` in `papers.js`, 96 × 53): an open gold circlet seen a little from above, with the inside of its back and the back points showing; five uneven fleurs-de-lis, the fourth bent and the last with a petal snapped off; and what was stolen, each in a setting of its own — a bishop's ruby still in its silver ring setting, a square sapphire set crooked, an emerald earring with its pearl drop hanging below the band, a row of pearls with one gone, a small garnet — and a split mended with lead solder, with coffin grime along the lower edge. The prize card, the crown held up and the award show that one drawing scaled up pixel for pixel (`CatacombsPapers.picture`). ChatGPT's smooth vector crown (`crown.svg`) and the first pixel crown both came out the same day. The coffin has the same circlet and unequal jewels from above. Survivors' awards shimmer; the others keep the still crown, respecting reduced motion.
- **The king is the King of Thunes**, to the design only: no paper names him, and Garnier's last letter is Ric's three lines (2026-12-10). The crown is carried like anything else and dropped where you die.
- **The crown's places are fixed ground**, made in `crownPlaces` (ground.js): two wall torches and the plaque at the real
  ossuary wall on floor 1 (the fire bowl stood in the middle of the floor until 2026-12-04, so the wall did not look lit by
  it; Ric chose "Two torches either side" of the E prompt), with none of the surveyed ground's scattered rubbish inside the
  place (`around` skips any spot in a crown place; Ric: "Rubbish and trash is in the way of the innocents wall"), and on floor 2 the Rue d'Enfer plaque, a way behind the wall that is rock until the plaque
  opens it (a level's `gate`), the gravediggers' cellar with five heaps; on floor 3, since 2026-12-04, the crypt behind its wall of skulls. A place's `zone` is forced to
  rock except where the place is open, and its things show on surveyed ground (`sheet`).
- **Every action the screens take goes through `act`** (prize, ready, skull, press, cipher, fit, unfit, line), so
  everybody's world agrees; the crown's state is in `save`/`load`.
- **The wall is pencilled on the floor 1 map** while you hold the letter and the wall is still shut: a cross and
  "Innocents, 1786" (`crownWall` in page/world.js, `.pp-inn` in papers.js). Ric, 2026-12-03: "I can't find that on the
  map I looked all over it". The whole sheet is the ossuary, so "the wall of the Innocents" alone named nowhere.
- Taking the crown raises nobody since 2026-12-04 (Ric: "Only the King"); looking at the King stands him up alone (`mobs.king`).
- **The King left lying (2026-12-08).** Ric played it through and didn't like the King hunting the carrier after the
  crown, nor his look: "the final challenge to be finding your way out of the catacombs, not surviving a persistent boss
  encounter", "an optional, frightening encounter that punishes curiosity". So:
  - Taking the crown keeps its animation and the torches dying one by one; the King stays lying in the coffin and
    nothing is spawned or sent after the crown. Every other monster goes on as before.
  - Then, once a crown, **E: inspect the skeleton** (`spots` offers `king` while `st.taken && !st.king`). Whoever looks
    gets the woken skull's close-up (15), every time, even if the wall dead showed it before (`p.faces` is passed over
    here only), then `mobs.king` stands him up as an ordinary wall dead (key `crypt`, no `king` flag): the wall dead's
    sprite (`bonewalker`), `out` climbing over the coffin's far side, its blows a second apart, its half speed, knocked
    down by a swing and killed like one since 2026-12-20 (his coffin then stays empty), and its sounds.
  - He chases whoever is nearest inside the crypt only (`sameDistrict` for `crypt` is `inCrypt`): run out past the bone
    door and he loses you at its edge. With nobody in the crypt for fifteen seconds he walks back and lies down; the
    coffin is drawn empty only while he is up (`up()` in `crown.js`, recomputed each step, never saved). He never knows
    who carries the crown, never follows a shaft, never comes back.
  - `kingHunt`, `tickKing`, `kingWalk`, `mobs.state.trail` and the crown's `carried`/`homeAgain` are gone: a crown
    dropped by a dead carrier now stays where it fell for anybody to pick up. A save from before loses a hunting King
    (`key` "king") on load. `sounds.js` still answers the old `king…` events and `sound-scene.js` the `king` flag; nothing
    raises them now.
  - `test/crown.test.mjs` holds it: ninety seconds in the dark with the crown and nothing comes; the inspection once;
    the scare; the wall dead's gap and half speed; a copy loaded mid-encounter steps the same; out of the crypt he goes home.
- **The scarier King's Crown, built 2026-12-04** (docs/HORROR.md, all of it; Ric: "lets do it", "All of HORROR.md").
  - *Each lock is answered from below* (`stir` in `crown.js`, event `kingstir`): the niche, a thud far down after four
    seconds of nothing, with grit; the plaque, three knocks in the rock; the third piece, **nothing** (the pattern broken).
  - *One-time scares*, saved in `state.once`, each once a crown: the second crawl under the bones (`crawlecho`, private),
    bones stacked from a dark way once you walk 9 m from the third man (`stacking`, private), a gold glint at the edge of
    the beam on floor 3 before the bone door (`glimpse2`, `state.glint`, private). Under the red candle, bare bony prints
    went the other way beside Fayet's until 2026-12-17, when Ric took them out ("remove the shovel mark next to the
    footprints"); his own prints now show only where the candle's light truly reaches, not past a wall or his mound
    ("if they are in the dark you can't see them"; `redSeen` in `view2d.js`), and only in your sight, fading as the floor's light does (`inSight`; Ric: "It should only be lighting up if it's in eyesight and the red candle").
  - *The crypt*: the torches crackle, the lid grinds, the crown clicks, the torches go one by one (`torchOut`, drawn dark
    and giving no light), and he is gone with no sound (`kingout`); seconds later the walls rattle away toward the door.
  - *The hunt* (`tickKing`, **removed 2026-12-08**, above): he came up behind the crown's carrier along the way they walked (`mobs.state.trail`, which
    is also how he follows up a shaft, `kingclimbs`, rungs below yours), stalks at .95 m/s, rushes only what he hears
    running within 18 m or sees within 9 m, at a flat 2 m/s (Ric, 2026-12-04: "make his a stagnant 2", only when
    rushing; a fresh sprint, 2.7, gets away, a winded one does not; water slows him by `RULES.wade` as it slows you, Ric: "however much water slows us is how much water should slow the king"), backs off after 24 s near
    (`menace`), or at once after landing one blow, and comes back 35 to 70 s later: a blow is 36%, so one visit
    never kills (Ric, 2026-12-04: "i dont want sydney to die too much"). Struck, he goes down a few seconds. If the carrier dies he goes to the
    crown and takes it home: twelve seconds later the lid grinds shut (`lidshut`), the torches are lit again, and the
    crown is back in the coffin.
  - *Sound* (`sounds.js` `or`, `sound-scene.js`): within 25 m of him the room tone, drips and music drop out, and when he
    goes the drips come back first; from the bone door into the crypt, total silence until the crown is lifted; no floor
    music while anybody carries the crown; the crown clinks only when its carrier is hurt. Each cue plays a generated
    take from AI-SOUND-BRIEF.md when one exists and the nearest recording until then.
  - *The letter* gained Garnier's line about what his friend said at the end ("Mind the locks … He hears every one."),
    drafted by Claude at Ric's word, his to change. **Taken out again on 2026-12-09**; the rest of the letter is as it was.
  - *Generated takes* (AI-SOUND-BRIEF.md, Ric: "Straight in" for the playtest): 69 ElevenLabs takes, one each, in
    `sounds/generated/`, listed in `GENERATED` in `sounds.js` apart from the recordings' `edits.json` (`RECORDED` is
    the build's list, which `sounds.test.mjs` holds to `edits.json`; each generated file is checked to be there).
    Five replace weak recordings (`body-fall`, `punch`, `swing`, `grit`, `hurt`). Each weapon hits with its own sound
    (`impact` by the striker's `arm`), each gun fires its own (a hooded man's is the rifle), the plaque's stones and
    the wall's skulls knock when pressed, the pack rustles while you walk, running water flows where the floor is
    water, a skeleton standing near clicks, and the hooded men's and White Lady's close-ups have stings. Not wired, by
    Ric's earlier call that crawling and squeezing share one drag: `crawl` and `coat-scrape` (made, in the gitignored
    downloads). The footsteps (all of batch E) and `skeleton-run` are made as listening-room candidates only
    (`CANDIDATES` in `sounds.js`, files in `sounds/generated/candidates/`, a Generated and a Now button each), so the
    feel of walking does not change until Ric picks. The listening room shows the generated cues with one "GEN"
    source (until 2026-12-04 evening a generated cue with no library row stopped the page loading). Not made: `chest-open` (the chest waits on his pick) and the exit music. Credited with prompts in
    `sounds/CREDITS.md`. Retakes are by Ric's ear.
  - *Later the same day*: the confession's lines turn sideways toward him ("Shut it behind you", "He swore the knocking
    was the water", "Take nothing from him"), the last letter asks whether the coffin was empty when you left, the third
    man lies whole and face down reaching for the way out with marks scraped past his hands (`reach` in `person2d.js`,
    his angle in `ground.js`), the King sees the crown 14 m off by your own light (9 m in the dark), and once a crown,
    climbing with it while he is near, you hear rungs below yours (`kingrungs`). All drafted by Claude, Ric's to change.

`test/crown.test.mjs` plays all of it through the rules and floods the open ground to prove the hidden way, the
cellar and the crypt can be walked into: on the day it was built the way stopped 0.4 m short of the cellar, and only a
walk found it.

**Played through on 2026-12-04, three fixes.** The two torches at the Innocents wall stood just inside the rock and
lit nothing, because a light only reaches what it can see; they stand 0.25–0.4 m off the face now, drawn a forearm long
with the flame where the light is. The Rue d'Enfer way opened in the rules but stayed drawn as rock until you walked
some 40 cells off: the view kept its picture of the ground and never looked at the floor's `version`, which a gate
bumps (`load` in `draw/view2d.js`). And the wall slot no longer says "That's everything" (Ric: "I don't [want] the
that's everything text"). `test/page.test.mjs` and `test/crown.test.mjs` hold all three.

**The plaque, made again (2026-12-04).** Ric: "The plaque needs designed a stone for each letter. So it looks like you
push them in. When you get it right. It needs to open something next to you it shouldn't say that it does. And it
leads to a room with a chest that has the next clue and the next map. Then you have to crawl out. When you get it right
and the letter gets put in there needs to be visible sand falling down the screen like the blood does. But have it be
sand and dust particles. Also. Make it so one of the names has II next to it. ... Under the plaque. It should say 'the
first letter of the 2nd'. Not the clue." Asked, he chose: any of the three men can be the II one, by game; the note
says only *Rue d'Enfer, one floor down.*; the crawl goes on to the cellar; the chest holds the map piece, the scrap
and the candle. So:
- **All three first names are drawn each game** from the plaque's letters (`draw` in `rules/crown.js`: `men`, `two`),
  and the one who is the second of his name is printed with **II** on the second page. His first letter is the answer
  (`a.man`, as before). **He is never the D** (same day, Ric: "Make it so the 2nd can never be the letter D. That's a
  cop out lol"): D for "the 2nd" is the guess anybody would make, so `two` is drawn only from the men whose letter is
  not D. A D can still be one of the other two. Every line that names them goes through `said(k)`, which fills `{0}`–`{2}` in `LINES`; the
  note's and papers' names read `men[0]`. A save from before has its answers drawn again on load.
- **The plaque is a row of stones** (`.cr-block` in page/page.css): pressing one pushes it in; a wrong one comes back
  out, the right one stays in. Under it, cut in the wall: **THE FIRST LETTER OF THE 2ND** (`UNDER`). The right
  stone says nothing at all; the close-up closes after 2.6 s and the open slab is beside you.
- **The plaque is the wall itself** (same day, Ric: "I want it to look like the wall.... like the picture I added but
  each stone gets a letter for the name. And you can click the stones and the wall fits the style of the game. Don't
  use this picture it was an example. The words underneath can go across a few stones or something. Don't put letters
  on any cracks tho"). `rubble()` in `draw/crown.js` draws a rough stone wall in the game's pixels (240 × 104, scaled
  up pixel for pixel, never a photograph): the cut stones are laid first, one per letter of RUE D'ENFER (the apostrophe
  on a narrow one of its own) and one per word of *THE FIRST LETTER OF THE 2ND*, each a quad with rough corners, and
  the rest of the wall is a Voronoi of rough stones round them, wider than they are tall, with pale mortar, lit along
  their tops and shadowed beneath, and the torch's light falling off to the edges. Each letter stone is its own button
  with its own picture over the dark hole it goes into, so pushing one shows the hole round it. On a phone the wall
  keeps 560 px and scrolls sideways. The layout is fixed, the same every game.
  Then (Ric: "Make the letter pixel art too and make it the same tan as the rest of the walls in the game please"):
  the stones take the built wall's four tans from `view2d.js` (a stone is one of four tones, a step lighter along its
  top and left, a step darker below), the joints its darkest; and the letters are cut in the picture's own pixels,
  RUE D'ENFER in a 7 × 9 face with serifs at two wall pixels to one, the words in a plain 5 × 7 (`BIG`, `SMALL`), each
  cut a dark groove with its lower lip catching the light. `test/crown.test.mjs` checks a stone for every letter, a
  stone for every word, and that every cut pixel, and a pixel round it, is on its own stone and never on a joint.
- **Sand and dust** run down the screen of everybody within 12 m (`dust` events, `dust()` in `draw/crown.js`): trickles
  of sand from a few cracks along the top, a first shower of grains, fine dust hanging in the air, on a grid four
  pixels a cell like the blood; six seconds, over the close-up and the game. Reduced motion shows only the dust, still.
- **Behind the slab**: two metres of way, a room about 4 × 3.4 m and a chest against its far wall (`1:crown:chest`).
  Its three things are fixed and saved in `plaque.box`, the way the wall's slot is, and never refill. Taking the scrap
  writes the chest's line. **Once found, the poem is the whole crown team's** (2026-12-09, after a playtester died,
  went back in and had no poem): `st.poem` holds its id, and `poemTo` gives a copy and the confession's chest line to
  everybody on the crown who has gone in, whether they died before it was found, died carrying it, or came to the prize
  after the chest was emptied. Only the paper is handed on: the chest is not refilled, and its piece and candles are not
  copied. The dead keep every paper (`KEEPS` in `crown.died`: the confession, the note, the poem, the pieces and the
  gravediggers' map; Ric, 2026-12-09: "notes and papers shouldnt drop because everyone gets them like its turning more
  into a team game"); only the third man's skull and the crown drop where they fall. **Somebody who takes the crown late is given every
  paper already found** (Ric, 2026-12-09: "give late joiners all the papers too"): `got` records the note, the pieces
  and the poem in `st.found` as they are first taken from a search, and `handOn` in `ready` gives the newcomer one of
  each, the note decoded if anybody has decoded it (blank until 2026-12-11, for his own cipher work) and the pieces left out if he already holds the gravediggers' map.
  Everybody already in the game had them shared at the time (`share`). No search is refilled. Their confession gets
  every line the team has earned too (`st.lines`, filled by `told`; Ric: "give them the confession lines too").
  **The Crown's papers cannot be dropped** (Ric, same day: "you shouldnt be able to drop those type of notes"):
  `RULES.fixed` in core.js (the letter, confession, note, poem, pieces and gravediggers' map) makes `putDown` refuse
  them and takes Drop off their list in the pack. A torn sketchbook page and the Borrowed's slip can still be put down.
  The Choir's ending, which empties a pack onto its floor, now leaves the papers an ordinary death keeps (`RULES.kept`).
  **Four fixes from a bug search on 2026-12-09** (Ric: "fix them"), each held by `test/crown.test.mjs`:
  the gravediggers' map is one paper for the whole game (`st.gmap`), and taken apart it gives back the pieces under the
  ids they were found with, to its holder only. Each fit and apart used to hand everybody else a new map or three new
  pieces, which they couldn't drop. **Only climbing out of the top carries the crown out**: a lost connection
  (`leave` in multi.js, now `"gone"`) used to count as climbing out and won the prize from floor 3, and a quit from the
  menu carried the crown to the surface and back down to floor 1. Both now leave the crown and the third man's skull
  where the player stood (`crown.out`, `STAY`), and since 2026-12-17 the red candle too, put out (Ric: "protect the red
  candle same way as skull and crown"). **His skull can't be lost to a refill**: his search, refilled after 20
  minutes alone, still holds whichever of his skull and piece nobody has taken (`filled`, `st.gskull`, the bone door
  counting as the skull taken). Before, a piece taken with the skull left behind refilled as plain bones, and the bone
  door could never open. Things picked up off the floor now tell the crown too (`take` calls `crown.got`).
  **Two more from a second search the same day** (Ric: "Fix"), also held by `test/crown.test.mjs`: **a teammate never
  holds two maps.** The pieces are shared, so a teammate handed the map still held all three, and fitting them packed
  the map a second time under its one id; now `fit` only puts the pieces away when he already holds the map. **The
  floor never loses the crown or his skull**: what lies on the floor is kept to 400 things (`FLOOR`, `trim` in
  core.js), the oldest going first, but never a crown, a `gskull` or, since 2026-12-17, the red candle (`KEEP`, `kept`). The wall dead drop bones as they are
  struck and every death lays a pack, so a long game used to push a dropped crown or skull off the end, and with the
  skull gone the bone door could never open. The way on out of the room is choked with bones (`heaps` on the crown place, added to the
  floor's own heaps by `withCrown` in ground.js only while its gate is open), so you crawl under them; past them the
  old way runs on to the cellar. `test/crown.test.mjs` walks it: in through the slab, across the room, down under the
  bones and up again on the way to the cellar.

  **The red candle** (2026-12-04, Ric, looking at the pictures of the cellar: "Remove this - The words in the wall";
  then "Put his skeleton farther away"; then, as he set it out: "In darkness everything is still black. The candle. We
  will call it a red candle. When you use the red candle it makes it so you can see his footprints from a long time
  ago. They should be a fluorescent green. The footsteps lead to his skeleton. Which it is green under the red candle.
  The red candle is a bit dimmer then a normal candle. Just a tiny bit. If your not holding the candle. The skeleton is
  almost invisible and doesn't have a prompt to search"). Nothing is cut in the end wall any more. Three ways lead on
  out of the cellar, each about eleven metres with a bend and a dead end (`DENS` in `ground.js`; the crown place's
  rock, `zone`, grew to hold them, which changed floor 2's map, so `map/floors.js` and the four map PNGs were made
  again). The third man lies at the end of one of them, a different one each game (`den` in `rules/crown.js`); the
  other two are empty. Beside it in the chest is an ordinary candle, whole (Ric, 2026-12-05: "make it so you
  get an extra candle in the chest with the red candle"); a chest opened before that date keeps the three things it had.
  The chest's candle is the red candle: a candle to the rules (`red: true` on it, its own place in
  the pack, its own picture and name in `papers.js`), lit and held like any, with a red light (`c` 5 in `view2d.js`)
  at `redDim` (0.9) of a candle's. Only while somebody holds it lit (`reds`, `prints`) do his footprints show,
  fluorescent green, a stride apart from among the heaps to where he lies, fading at the edge of its light, and he is
  drawn green; in any other light, or in the dark, he is drawn at a fraction of his strength and nothing marks him. The
  E to search him is there only for whoever is holding it lit (`sees`, read by `nearby` in `core.js`). Searched, he is
  a skull, a bone and Map piece 3 (since 2026-12-17 out on floor 2, below). Taking the piece writes nothing on the confession and says nothing (Ric: "Erase the
  three of three thing and the new line in confession that's stupid"); a saved confession with that line hides it.
  The scrap is Ric's riddle (2026-12-04, his words): *Clothe a flame in what the fallen spilled. / Seek the forest’s
  colour on the barren stone. / Follow the journey that outlived its traveller. / Stop where the traveller did.* It is
  `RIDDLE` in `rules/crown.js`. **Players see it as "The Poem"** (2026-12-09) in the chest, the Notebook and the reading
  view; its kind and ids stay `scrap`, so saves keep working. The scrap shows its four lines and the confession's chest line quotes them. Two prompt bugs were fixed on the same walk: the heaps and the
  Ankou's cart said *E: undefined* (their kinds had no line in `VERB` in `page/world.js`), and a box or a thing on the
  floor took the prompt line from words that could be read there; the words now show with its E on the line under
  them. `test/page.test.mjs` checks both, and `test/crown.test.mjs` the red candle, the footprints and the three ways.
  **His mound** (2026-12-17, Ric: "It's real for everyone", "1 per game One in front of candle holder or one behind. One
  behind is preferred", "in between the candle holder and who is behind them", "only happen if there is an area that is
  unseen by the candle holder and the people he is walking with", "if there is light on any area it can't have a mound
  apear", "do 3m", "I like the idea of a true wall", "it can be across his trail to the body", "It needs to look like dirt
  was recently piled up", "when the candle goes out the mound drops", "make it so if it gets to a certain point then it
  puts it in front and there is a pretty easy way around"). Once a game, while the red candle burns, the third man heaps
  fresh earth across a passage (`tickMound` in mobs.js, `MOBS.third.mound`). From 15 s after it is lit, once a second, it
  looks for a place on the way between the candle holder and a partner at least 10 m behind them along it: a passage no
  wider than 3 m, no light of any kind on it (`litAt` in core.js: every beam, candle and lantern, the ground's own
  lights, anything put down burning, the cast's), at least 3 m from everybody, on nothing (no search, way up or down or
  thing lying there), outside the crown's places and their 12 m, and closing the passage. Failing that, once 90 s of
  candle are left, it goes 5 to 12 m in front of them along the way they are walking, where the way round is at most
  30 m longer; and from 60 s left, wherever it closes the way. On floor 2 the way round is 80 m or more nearly everywhere
  along his trail (measured), so the front one in practice comes at 60 s left, across the trail. It is a true wall for
  everybody, feet, light and the cast's routes alike, and it may cross his trail; when the candle goes out, however it
  goes out, it drops and the passage is open again. It is drawn as earth just heaped (kind 13 in `draw/view2d.js`), dark
  and damp in loose clods with crumbs spilled at its foot. It lies over the ground rather than in it (`heap`, `mound`
  in ground.js): a piece of ground stays what `piece` makes, so the worker never hears of it, and core.js `tick` lays
  this world's mound again every step, because a guest's drawn-ahead copy shares the same ground (page/servers.js
  `shadow`). It is in the save (`state.mounds`, `small.mound`). Its sound (made 2026-12-17, three generated takes of each): as it
  comes up (`thirdmound`) a rumble through the floor (`tm-rumble`, with the little shake) and the earth heaping across
  (`tm-mound`, 150 ms after), and as it drops (`thirdmoundfall`) the earth slumping flat (`tm-mound-fall`). They are
  shared, heard by anybody on that floor within 20 m (Ric: "Anyone within 20m"; `far: 20` in sounds.js).
  The same day (Ric: "add a shovel on the ground next to the mound on both sides", "when the mound appears with a little
  screen shake. Little one tho"): a spade (Ric: "Make it look more like a spade shovel": D-grip, ash haft, flat square-shouldered blade) lies on the floor at each side of it, blade to the earth (`shovel` in
  person2d.js's `DROPS`, drawn by view2d.js from the mound's `a`, never an item anybody takes), and anybody within 20 m
  gets a shake of a couple of pixels for 0.6 s (`tremor`, page/loop.js and page.css; none with reduced motion). A rumble
  for it is in TODO.md. His digging in the wall while it burns is twice as loud as it was (`tm-dig-wall`, gain 1, heard
  to 8 m; Ric: "increase the digging sounds while carrying the candle").
  **Since 2026-12-17 the chest is in the cellar, and his prints lead back out to him** (Ric: "when they pick up the chest
  the green footsteps lead back out and you have to go back into the maze and follow the footsteps for a while. Untill
  you stumble on his body", then "About 1.5 minutes", "Move the chest back there in one of those ways. Instead of it
  being in the first room", "Same every game"). The chest stands at the end of the cellar's middle way (`DENS[1]`), so
  the room behind the slab is empty and the crawl comes first; the other two ways are empty, and nobody lies in any of
  them (what is said above about a different dead end each game is how it was). Lit, the red candle shows his prints
  from the chest back out: up the way, across the cellar, back under the bones, through the room and the plaque, then
  124 m across floor 2, about 90 s at a walk, to where he lies face down in a small room off the tunnel, beside some
  rubbish, about 90 m from the plaque's long straight way (`trail` on the crown place, crown place 5 for him). It is the
  same every game: every game digs the same ground, so the way was found once by `tools/third-trail.mjs` and written
  into `ground.js` as numbers (`TRAIL`, `BODY`); the rules never search the ground for it (`--check` says the trail is
  still open ground end to end and he lies on the floor; `test/crown.test.mjs` checks it too). Rerun the tool if floor
  2's ground changes near the plaque. The prints show only under the red candle, as before, and he is found as before:
  green under it, all but invisible to any other light, searched only by whoever holds it lit. The bones stacking when
  you walk away from him come from where he lies, behind you (they came from a dark way on out of the cellar).
  **If the red candle burns down in your hand**, the trail goes with its light, and a note, "The Red Candle" (`rednote`),
  is left at your feet with an X where he lies (Ric, 2026-12-17: "if the candle goes out there is a note that gets left
  called the red candle and it shoes an x on the map of where the guy is. if you have that note you can also open it";
  then, for the trail, "Note marks his body"), once a game (`noted`) and not once his skull and piece are both taken.
  **His body never moves** (Ric: "move his body to a different location then where it is now not make it so he is
  moving around"): for part of 2026-12-17 a candle burnt out moved him to a room about 90 s off (`st.moved`,
  `settleBody`); a save from then loads with him at the end of his trail and the note already left. Opened, the note is
  a scrap of floor 2's map with his X in red (`draw/crown.js`), drawn as the gravediggers' sheet is: its own old paper
  (`rednote` in `aged.js`, theirs torn off and folded once), the ground in their brown ink sunk into it, the X two
  strokes by hand in their red (2026-12-17, Ric: make it match the other notes; it had been the Borrowed's pencil slip
  with the map's picture pasted on); held, the same X on your own map's floor 2 (`redMark`, papers.js). It is the team's
  like every Crown paper. Holding it you can search him without the candle; he is drawn as faint as ever.

### The numbered wall's bones (2026-12-24)

Drawn in code three times, they never matched the skulls (Ric: "still arent as realistic as the skulls how can we improve
it?", then "Find bone photos"). They are photographs of real femurs, a tibia, a fibula and a humerus from the teaching
collection of Charles University, Prague, by MAKY.OREL on Wikimedia Commons, all CC0: "Femur - anterior view (sin, dex)",
"Femur - posterior view (sin, dex)", "Tibia, fibula (anterior)" and "Humerus - anterior". `tools/bake-skull-wall.py`
cuts each out, paints over the museum's labels, shrinks it to the art's pixels (4.5 of the picture's), sorts its tones
into the skulls' own, lights it from above and lays it between rows moved 7 of those pixels apart, with thinner and
snapped bones packed in behind. The art's thirty skulls are one skull with different teeth, so each of the 65 is given
its own proportions, lean, colour, cracks and sometimes no jaw, and stood on the bone below it (Ric, the same day:
"they shoudlnt all look the same", "it should all fit together"); the numbers are inked on last. The photographs stay out of the repo, in
`_photo-originals/catacombs-bones/`; it needs numpy, scipy and Pillow, and gives the same picture every run.

### Skull-wall artwork prompt (2026-12-03)

Made with the built-in imagegen tool, saved in `draw/skull-wall.webp` (864 × 1080 WebP, 230 KB, no EXIF; the generated 1122 × 1402 PNG was 2 MB and shown at 432 × 540, so it was cut to twice that for sharp phones on 2026-12-03). The generated picture was redrawn as coarse pixel art using the same tool, with `closeups/15-1.webp` as the actual game-style reference at Ric's request ("Fit it to the game style. More pixelated"); that final output is used directly. Its six-by-five layout was visually counted before integration. Generation prompt:

<details><summary>Generation prompt</summary>

Use case: stylized-concept. Asset type: finished production game environment texture, NOT a UI mockup. Create a detailed front-facing Paris catacombs ossuary WALL built physically from old human skulls and densely stacked femurs and long bones. It must read as one continuous wall of real aged bone, with volume, natural occlusion, chalky weathering, fine cracks, deep eye sockets, believable teeth, warm muted ivory and ochre bone, a little dark limestone visible deep behind it. First-person horror-game environmental art, high detail and material quality, restrained realistic painterly rendering. No cartoon icons, no flat SVG shapes, no black outlines, no cards, no buttons, no floating isolated skulls, no living creatures, no glowing eyes, no writing or numbers, no plaque. A warm flashlight lights the whole wall softly from above and a little left, enough detail to see and count each skull; dark recesses, no dramatic vignette obscuring edge skulls. CRITICAL PRODUCTION LAYOUT: portrait 4:5 image, ideally 1024 by 1280. Exactly SIX columns and FIVE rows of front-facing skulls, 30 skulls total. Each skull occupies the middle of its equal rectangular cell in a regular 6-column by 5-row layout; skull centers at x=1/12,3/12,5/12,7/12,9/12,11/12 of width, and y=1/10,3/10,5/10,7/10,9/10 of height. Skulls should fill about 80 percent of each cell's width and 70 percent of each cell's height. Minor individual asymmetry, staining and missing teeth, but every skull clear and countable, centered. Dense stacks of real long bones wedge between skulls and form horizontal layers below their jaws; they must sit in and be supported by that bone masonry. NO additional skulls anywhere between or behind these 30. Orthographic straight-on wall view, no floor, ceiling, border, side walls, perspective convergence or frames. Left and right edges must tile seamlessly to continue this wall horizontally: same material and brightness at both edges, no edge shadow or framing. This image will be repeated horizontally four times in an interactive puzzle to make exactly 24 skulls in each of five rows. The result must look like a single ossuary wall, not a grid of skull portraits.

Final edit prompt:

STYLE-TRANSFER EDIT. Image 1 is the target: preserve its continuous ossuary wall and EXACT six columns by five rows, 30 skulls total, with the same positions and interlocked long bones. Image 2 is the game's actual skeleton jump-scare sprite sheet: STYLE AND PALETTE REFERENCE ONLY, do not copy its tiled animation layout, eyes, reaching hands or foreground skeleton. The user rejected the previous wall as too photographic and asked 'Fit it to the game style. More pixelated'. REDRAW image 1 as authentic deliberately low-resolution horror-game PIXEL ART matching image 2, NOT a photo with a fine mosaic filter. Think an underlying 192 x 240 pixel canvas, then enlarged NEAREST NEIGHBOR so each logical pixel is a clearly visible approximately 6 x 6 square in a 1152 x 1440 output. Exactly six skulls across means about 32 logical pixels per skull cell. Broad sculpted pixel clusters, stepped contours, deep black sockets, simplified but recognizable teeth, strong shaded brows and cheekbones. RESTRICT palette to the game skeleton's muted ochre bone colors #766244, #ac9468, #d4c294, a pale highlight #e8d9aa, dark brown #3b3223 and near-black #15130e. Use these as discrete flat shading bands, NO smooth gradients, NO photographic speckles, NO soft anti-aliasing, NO blur and NO tiny multicolored mosaic fragments. Large purposeful pixels like the supplied game reference. Keep all skulls inert with empty black eye sockets, no eyeballs or glow. Preserve the five countable horizontal skull rows in a single physical wall of skulls and tightly stacked bones; seamless horizontal continuation, straight-on view, same portrait proportions. No text, UI, border, numbers, new objects, added skulls or removed skulls. This needs to look like an environment from the SAME pixel-art game as image 2.

</details>

## Playing together (2026-12-01)

Ric looked at an always-on server (one world on the Cloudflare Worker, which would have fit the free plan) and chose
KONDRITE's way instead, having just tried KONDRITE online: "do what kondrite does". He wanted it easy: "no accounts or
anything", "click create server ... other people can join it without a passcode. just click multiplayer then click
the server thats available". So:

- **Single player is hidden for now, and a server holds five** (Ric, 2026-12-03: "hide singleplayer on the main page of
  catacombs please just have multiplayer for now. also make it so its a max of 5 people to a map to prevent lag"). The
  title shows **Multiplayer** where **Go in after him** was; only the button is hidden (`#go`), single player itself is
  untouched, and the button comes back by itself if multiplayer cannot load. `MAX` in `rules/multi.js` is 5, the host
  included: the list shows a full server as full and its button greyed, and the host answers no more joins. The host
  counts only live connections, because KONDRITE's link list keeps the ones that have gone, and at five a few people
  leaving would otherwise have shut the server for good.
- **The button is Become a Cataphile, and it is there from the first paint** (Ric, 2026-12-04: "The multiplayer button
  takes longer than the rest of the page to load. I also want you to change it from multiplayer. To 'Become a
  Cataphile'"). It used to be hidden in the markup and shown only once every script had run and the world was built, so
  it came in after Settings and Controls. Now it is in the markup like them and is taken away only if a server cannot
  be made here (no `CatacombsMulti.page`, or `page` gives nothing), and then the title says that going in needs a
  server. The screen it opens carries the same name until you pick Join or Make.
- **There is no single player** (Ric, 2026-12-04: "Remove single player in its entirety. I planned it at a multiplayer
  only game. For now"). **Go in after him** is gone from the title, with nothing to bring it back. The rules still run a
  world on its own, because that is the world behind the title and the one a host's server starts from; only the way in
  is gone. `test/page.test.mjs` goes red if the button comes back, and enters a world through `CATACOMBS.choose`.
- **The way in, on scraps** (2026-12-10, Ric: "Impliment this stuff as the main stuff", after the mockups
  `docs/mockups/catacombs/front-scraps.html` and `servers-scraps.html`; it replaces the two bullets below). The title's
  three ways are torn notebook scraps (`draw/scraps.js`), Become a Cataphile the biggest, saying who is down there now.
  The lobby is the title's sheet in the dark, lit where the light is, with two pages. **The list**: the count and "Make a
  server" and "Go down with anyone →" (into the busiest open one without a password) in one bar; each server a scrap
  with its name in pencil, whose it is, its prize, "locked", tallies for how many are in, and a full one struck through.
  Past eight they line up in columns that scroll, with a find box, and the full ones fold into one scrap. **The page
  about you**: a locked server's password, your name, him with his torch, the three colours, and Go down; making a
  server adds its name, a password and the prize. Go down says "Joining…" or "Opening…" at once; a wrong password, a
  server that filled up and a connection lost each say so and offer the way on, keeping your name and look. Hover, tap
  and a controller's focus ring a scrap in pencil. A double-click on a server never lands on the page it opens, and a
  phone's keyboard does not open unasked. The room service lists each server's `prize` (`kondrite/server/rooms-core.mjs`).
  **The light is wherever you point, on every input** (2026-12-10, Ric: "When you click on mobile the guy doesn't turn
  to look he like resets weirdly. and the light doesn't always follow your clicks", then "look at controller input too"):
  a tap moves it there and it stays (taps were ignored, so it wandered and he turned after it); the controller's D-pad
  lights what it selects, its stick's cursor where it is, and a new page selects and lights its first way (`aimFocus`).
  `--x`/`--y` are screen positions on both pages; the title's map, 7% bigger each side, adds its own 7vw/7vh, so the
  glow and the scraps' shadows no longer sit 7% off the pointer.
- **The join and make screens, cleaned up** (superseded 2026-12-10 by the scraps above; 2026-12-04, Ric: "look at the page for changing what you look like and
  selecting a server and cleaning it up making everything easier to see and understand"). The first screen is two
  outlined choices, **Join a server** and **Make a server**, each with a line saying what it does. Then **You** sits on
  one side (him drawn big, your name with what it is for under it, and the shirt, backpack and head, each saying which
  colour is chosen) and on the other either **Servers open now** or **Your server** (its name, an optional password,
  and an outlined **Open the server**). Each server is a row with its name, who made it and how many are in it (*2 of
  5 in*), and on the right what a click does: **Join →**, **Password →** or **Full**. When the list cannot be reached or
  is empty it says so in a dashed box, and that it keeps trying. On a phone it is one column, You first, with the eight
  colours sized to fit one row. Nothing it does changed: the same ids, the same `act` calls, the same list service.
  (Served from `localhost`, the list service refuses the page, so the list says it cannot reach it; that is the
  service's rule, not a fault.)
- **He looks where you do** (2026-12-04, Ric: "when your moving your mouse around and selecting things your character
  turns and has a light that is shining behind the ui a bit"). On the join and make screens he turns to the pointer, or
  to whatever was just tapped or tabbed to, torch lit, and the torch throws a faint beam that way under the words, with
  a soft spot where it lands (`aimAt`, `lightScraps` in `page/servers.js`; `#multi::before` and `::after` in `page/page.css`). Before anything moves
  he looks across at the list. It is drawing only: no action, nothing saved, nothing sent. The beam was brightened the
  same day (Ric: "Brighten the beam"), about twice what it first was.
- **M opens the map** (2026-12-04, Ric: "when your in game. And you press M. It opens your map"). M opens it straight
  from the game, or from the open pack, and M again puts it away (`mapKey` in `page/play.js`; in Controls). The same rules
  as B: not while dead, on a ladder, out or changing what he holds, and not crawling or squeezing ("There's no room to
  open the map."). `test/page.test.mjs` holds it.
- **The King's Crown's papers are read by your light** (2026-12-04, Ric: "all the letters in the kings crown are bright
  including the two when you first start. Those need to be dark and you shine the light on them"). Every paper the
  prize shows (both opening letters, the confession, the note, the scrap, the last letter) lies in the dark, and a soft
  pool of light follows the pointer, or the last place a finger touched (`shine` in `page/world.js`, `.cr-paper::after`).
  The darkness takes no clicks, so the cipher's boxes still work; it is the page's alone, and nothing in
  `draw/crown.js` or the rules changed.
- **Become a Cataphile** (called Multiplayer until 2026-12-04) on the title page asks one thing: **Join one** or **Make one** (Ric, 2026-12-02: "it says join or
  make one"). **Make one** asks the server's name, your name, your colours and, if you want one, a password; empty,
  anybody can come in. **Join one** lists the servers open now, each with who made it, how many are in it and whether
  it is locked, with your name and colours above the list to change before you pick. Clicking an open one goes in; a
  locked one asks its password first, in the list, and the room service says whether it was right (wrong ones are
  told "That isn't its password", and too many in a minute are made to wait). The password goes to the room service
  only, which keeps it hashed, never in the game or its saves. **Make the server** makes this page the server, and it
  stays in everybody's list while the page is open, in a background tab too. **Close server**, or closing the page,
  ends it; everybody else is told and goes back to a world of their own. Back goes from either screen to the choice.
- **So "one world" now means one per server**, not one for everybody: a server's world lives in its host's page and
  ends with it. That was the price of not running a server, and it is KONDRITE's.
- **The connection and the list are KONDRITE's own**, unchanged: `../kondrite/net.js` (WebRTC straight between
  browsers, with the TURN relay when the room service offers one) and KONDRITE's room service, where these rooms are
  `mode: "catacombs"`. KONDRITE's lobby shows only rooms in one of its own modes, and this one only `catacombs`. Nothing
  was deployed for it. Like KONDRITE, two people on networks that refuse each other (a school, an office, some phone
  networks) may not connect, and are told so.
- **Everybody runs the same world; only what people did travels** (`multi.js`). The rules give exactly the same world
  from the same steps on any one JavaScript engine (`test/save.test.mjs`), so the host keeps the clock and the order,
  120 steps a second, and sends each step's movement and actions; every guest plays the same steps. Somebody joining a
  game that is going is first handed the world as it stands (`world.save()`, about 30 KB). Different browsers can
  disagree in the last bit of a sine, so every two seconds the host sends a fingerprint of its world, and a guest whose
  copy differs asks for the whole of it again. In the browser, a guest knocked 30 cm out of place asked once and matched.
- **Everything a person does goes through `act` in `page/world.js`**, by the names in `multi.js`'s `actions`. Alone it
  happens at once, exactly as before; in a server it happens at the next step for everybody, and what it came to is sent
  back to whoever did it. **A new action must be added there, not called on the world from the page**, or it will
  happen in one copy only. The chalk mark chosen in the pack is one of them, so `papers.js` no longer sets it.
- **`core.js` `save`/`load` must hold everything the rules change.** A new piece of state that is not in them makes a
  joined world come apart from the host's, and `test/save.test.mjs` goes red. The same goes for `mobs.js`'s.
- **Guests no longer lag behind the host** (2026-12-03, Ric: "we need to make the server higher quality for catacombs. its
  lagging for people who arent the server owner alot"). Two things did it, and only guests felt either:
  - Every step reached a guest on the reliable channel, which keeps order, so one lost packet held every step behind it
    until it was sent again (a fifth of a second to a second on wifi, often). Now the last few steps (`SPARE`, cut to
    about one packet, `ROOM`) also go on the fast channel with every frame, and a guest plays whichever copy comes first,
    in order, from `ahead`. A step missing on both for three seconds (`GAP`) is when it asks for the whole world again,
    not the moment one is out of order.
  - A guest's own walking and light waited for the trip to the host and back. Now its movements are numbered (`q`), the
    host says which one each step was played with (`a`), and the page draws the guest where it is about to be:
    `predict` plays the movements the host has not played yet, up to a quarter of a second (half since 2026-12-13), on a second copy of the
    world (`shadow`) that is never sent, and the page puts that pose (`POSE`) on its player only while drawing. The
    shared world is untouched, so lockstep, saves and fingerprints are exactly as before. Through a shaft, a squeeze, a
    crawl or a death the host's word is drawn instead of a guess; a copy that costs over 8 ms a frame stops for ten
    seconds and the old lag comes back rather than the frame rate going.
  - Still a round trip: swinging, searching and every other action, and everybody else's movement, which the guest
    sees as the host last said. `test/multi.test.mjs` holds a guest on a line whose reliable channel stalls for half a
    second at a time, and the walking ahead.
- **A weak line: 5G and the like** (2026-12-13, Ric: "my brother lags in catacombs because his internet is ok. he was
  lagging with 5g ... make it so the connection is easier to keep?", then "Build all four"). Four things, all in
  `rules/multi.js` but the first:
  - **The relay.** A phone on mobile data often cannot be reached directly, and changing masts can break a direct link.
    `kondrite/net.js` falls back to a TURN relay when the room service hands one out (`/ice`), and the service mints
    one from a Cloudflare TURN key. Until that key is set on the `kondrite-rooms` Worker (`TURN_KEY_ID` and `TURN_TOKEN`,
    both as secrets; `kondrite/README.md` has how), `/ice` gives an empty list and such a player cannot connect at all.
  - **Played out evenly.** Mobile data brings the host's steps in bursts; played as they came, everybody else stood
    still a frame and then jumped, on nearly half the frames on a pretend 5G line. A page's guest (`smooth`) now holds
    them back a little and plays them at the world's own pace: how long is measured from how unevenly they have been
    arriving over the last three seconds (`JITTER`, the slowest 5% let go, `LATE`), never past 300 ms (`HOLD`), held
    longer at once when the line gets worse and let go slowly. On an even line that is about a frame or two. Your own
    walking and light are still drawn ahead at once (below), so only everybody else is the hold later.
    **The host's pace is measured, not assumed** (same day, Ric: "when he was playing on his phone and i joined his
    wasnt bad but mine was"). A host on a phone drops the time of any frame past a tenth of a second
    (`page/loop.js`), so its world runs a little behind the clock: 114 steps a second in the test's phone, not 120.
    Played at a full 120 a second, the guest ran out of steps every few frames and stood still on twice as many of
    them. Now the slope of when the steps have been arriving over the last three seconds is the pace they are played
    at (`rate`, between half and 1.1 times the full pace).
  - **A missing step is asked for again on the fast channel** (`miss`, after `MISS` ms and every `MISS` after), from the
    last ten seconds the host keeps (`PAST`), rather than waiting on the reliable channel's resend behind a jam. The
    whole world is asked for only after five seconds of that (`GAP`); on a weak line it was a long freeze.
  - **Drawn ahead, for less.** `predict` made its copy afresh and played up to 30 steps of the whole world every frame;
    a phone that could not afford it gave up for ten seconds, and its own walking waited on the round trip again. Now
    the copy is made afresh (`anchor`) only when the host's word has moved on and `every` ms have passed, set from what
    it costs here (each frame on a computer, up to five times a second on a slow phone), and in between it is played
    on by the frame's own steps. The few centimetres a fresh copy can disagree with the last are let go over a tenth
    of a second (`err`) rather than shown as a jump. `AHEAD` is half a second now, for the round trip on mobile data
    plus the hold. It still stops for ten seconds if even the frames' own steps cost over 8 ms.
  - **Everybody else walks on through a stall** (same day, Ric: "is there anyway to improve it more?"). A frame that
    played none of the host's steps showed everybody else frozen. Now (`coast`, drawing only, like `predict`) they are
    drawn walking on the way they were really moving for up to 0.15 s (`COAST`), never more than 30 cm (`DRIFT`) and
    never into a wall; when the steps come again that is let go over a quarter of a second, by less than they really
    move each frame, so they slow a moment and never step back. With the test's phone host, a walking man was drawn
    standing still on 5 frames in 1800, against 94.
  - **`?net` on the address** shows the line in numbers, top right: the host's pace, how long steps are held back, the
    share of frames that stood still over the last ten seconds, the round trip (a movement beginning to the host saying
    it played it), how often the copy drawn ahead is made, and how many steps and whole worlds were asked for again.
    A host sees its own pace. Page only, never acted or saved.
  `test/weak-line.test.mjs` plays a host and guests over a pretend mobile line (40 ms and up, now and then a quarter of
  a second more, the fast channel losing some, the reliable one resending and, in one run, stuck 1.5 s in every 8) and
  holds all three, and every guest ending exactly as the host. One run has the host on a phone whose frames now and
  then run long, and holds that everybody else drawn on through its stalls never steps back.
- **A server made on a computer works on a phone** (2026-12-04, Ric: "is there anyway to make it so servers made by a pc
  work on mobile too?"). Everybody runs the world on their own device, so every device has to work it out to the same
  bit. + − × ÷ and √ come out the same everywhere; `Math.sin`, `cos`, `atan2`, `exp`, `pow`, `hypot` and `**` do not:
  Chrome (V8) and every browser on an iPhone (Safari's engine) round them differently in the last bit. A world hosted
  on a computer and joined from an iPhone came apart within seconds, and the guest was handed the whole world again
  every two seconds. The rules now use `rules/dmath.js` instead (fdlibm's methods, written in + − × ÷ and √ only), and
  the three places that shuffled with `sort(() => rnd() - .5)` use its `shuffle`, because how often a sort calls its
  comparer is each engine's own business, and every extra call took a die off the world's dice. **Anything new in
  `rules/` keeps to that: `Math.*` as usual (it is `dmath`'s there), never `**`, never a sort by dice**;
  `test/dmath.test.mjs` reads the rules for all three. Not yet tried on Ric's own phone against his computer: that is
  the check that settles it.
- A page that stops getting frames (a background tab, or a covered window that still says it is visible) keeps a
  server's or a guest's steps going on a worker's clock, as KONDRITE does.
- **You choose your colours before going in** (Ric, 2026-12-02: "before logging in you choose your colors. Shirt backpack
  and head"). The Multiplayer screen shows him and eight shirts, eight packs and eight caps; the first of each is what he
  always wore. The choice is kept in this browser (`catacombs:dress`) and put on with the `dress` action the moment you
  are in a server, as host or guest, so it is on the player (`p.dress`, three numbers) and travels and saves like
  everything else. The colours are `DRESS` in `person2d.js`; the rules only check the numbers (`RULES.looks`). None is a
  cataphile's mustard or red dry-bag. The wisp copies a player, so it wears the same; the Borrowed is drawn as a stranger
  ("Every monster", 34). Alone you wear the
  old colours; a host who closes the server keeps theirs.
- **Your name is over your head for everybody else** (same day). It is kept in this browser (`catacombs:name`), up to
  12 letters, numbers, spaces, `'` and `-`, and put on with the `rename` action as you join or make a server, so it is
  on the player (`p.name`), travels and saves. It shows only while they can see you by some light, never through
  stone, and fades with that light. It is page text laid over the canvas (`.tags`), not drawn on it: the canvas is a
  few pixels a metre blown up, and a name drawn there came out a smudge. You do not see your own.
- Not done: anything shown about who is in the server beyond names and a count.

To try it on one computer: run KONDRITE's room service (`node kondrite/server/rooms.js`, port 8787) and serve
the repo on port 8000 (the service only answers the site and localhost:8000), then open
`http://localhost:8000/projects/catacombs/?rooms=http://localhost:8787` in two tabs.

**Each player sees only their own prompt** (Ric, 2026-12-03: "whenever the server owner is running over a prompt everyone sees the prompt"). The `E: …` line came from `world.nearby()` with no player named, and the rules' default player (`me` in core.js) is `players[0]`, the host, so in a server everybody was shown what the host was standing by. The page now asks `world.nearby(p)` for its own player, and `test/page.test.mjs` fails if a page-side call leaves the player out of any rule that defaults to `me`.

**A cataphile's headlamp is a beam** (Ric, 2026-12-03: "cata guys in there, their headlamps surround them, it needs to be more like the flashlight"). It was a round light all round him; now it is drawn like a flashlight, a beam the way he faces (`dir`), with only a little spill round him. The rules still count it as the light it was (`lights()` in mobs.js gives it a `head` for drawing and nothing else), so nothing he does or that happens near him changed. The floor shader takes four beams now, players' and cataphiles' together, nearest first.

**Everybody sees everybody's flashlight** (Ric, 2026-12-03: "lights need to be seen by everyone in multiplayer. like my light needs to be seen by the other player"). Candles and lanterns were already shared (`lights()` in core.js lists every player's); the flashlight and headlamp beam was drawn only for your own. Now the floor shader (`draw/view2d.js`, `beam2`) draws the two nearest other players' beams as well, from where they stand and the way they look, at their own power and reach, stopped by the walls between them and the spot, and seen only where you can see. What is in their beam is lit for you too (`bright`), and somebody holding a light on is lit round them. It is drawing only: the rules, saves and lockstep are unchanged.

### A page from before a deploy is told to reload (2026-12-15)

Ric: "Make them refresh the page". Everybody on a server must run the same rules, and a browser can keep the old
scripts for a while after a deploy (they have no version in their names), so before this a stale page joined a newer
server, played a different world and re-synced over and over. Every file in `rules/` that the world steps through
keeps its own text (`.source`, as `ground.js` and `dmath.js` already did for the digger), and `build` in `multi.js`
makes one number of them. The host stamps it on the world it sends (`b` on the first piece of `w`); a guest whose own
differs loads nothing, closes the link and is shown, on the page about you, "This server is on a different version of
the game from your page. Reload the page to get the newest, then join again." with **Reload the page** and **← Servers**
(`stale` in `multi.js`, `mleft` in `page/servers.js`). The host sees him come and go, as anybody who leaves. A host or
page too old to say its build is not checked. If the host is the older one, the guest's reload does not help: the line
says only what a player can do. `test/multi.test.mjs` holds it.

### Saving a game (2026-12-16)

Ric: "saving needs to somehow be implimented", then "it should be a save button", "lets just do host only", "you
should only be able to see the worlds you saved.. it shoulod only be if you have an account", "doesnt save by itself
you can save 3 you come back where u stood with everything you had ... 90 dats seems more than enough", "have it ask",
"crown counts if you get it after a save. still had to go through it all", and of updates: "it just really needs to
know where you are what stuff you had and the mobs ... the saves should be able to load into an updated one too".
Mockup: `docs/mockups/catacombs/saving.html`.

- **Only the host saves, only when they press it, only signed in.** The host's menu has **Save the game** under Go on
  (signed out it says **Sign in to save** and opens the sign-in page), with "to your account · 12 minutes ago" under
  it. A guest's menu says who can save. Leaving as the host asks **Save before you go?** (Save and leave · Just leave ·
  Stay). Nothing saves by itself.
- **Three saves an account.** A fourth asks which to replace. They are listed above the servers, signed in only, only
  your own ("Your saved games"); **Throw away** asks once more. One nobody has carried on from for 90 days goes.
- **A save can be played the moment it is made** (Ric, 2026-12-24: "Make saves instant"). The checker looks behind it
  and only the crown waits for that. One it refuses says "couldn't be kept" and does not open. Until that day it said
  "being checked" and stayed shut, for hours when GitHub's timer was slow.
- **Draw the lobby's lists with `settle`, never `replaceChildren`** (`page/servers.js`): the list is heard every three
  seconds, and a scrap put back in plays its drop again. Ric, 2026-12-24: "they look like they are going away and coming
  back every few sec". Write its words with `reword`, which skips words that have not changed: rewriting the same line
  flashed too.
- **A save is what matters, by name, not the lockstep's world** (`rules/keep.js`): every player (where they stood,
  their health, their pack and papers), the floor and what was searched, the prize's progress and the cast, without
  what only lasts a moment (blood, prints, shots in the air, the director's timers). Opening one makes a fresh world on
  the rules of today and puts it all back over it: a player gets every field a new player has, then theirs, so an
  update that adds something starts it as for anybody; a monster an update takes out is left out; one it adds starts
  empty. A save from a newer version than the page is refused ("Reload the page, then open it"); an update that changes
  what a save means adds a step to `UP` in keep.js, which brings older saves up to date. **Ric won't publish a new
  prize until it can be saved.**
- **Carrying on** is picking a save in the list: the page about you says **Carry on**, with its name and no choice of
  prize, and **Open it →** hosts it from the step it was saved at (`create` with `from`). Everybody in it but the host
  is **away** (core.js `away`: gone, up top, the crown or the third man's skull left where they stood). Each person who
  comes in is asked **Who were you?** (`who`, `was` in multi.js): the account answers if they were signed in, else this
  browser remembers (`catacombs:was:<game>`), else they pick their name or **Somebody new**. Picked, they are given back
  where they stood with everything they had (`back`, a host-only action); somebody new comes in as a late joiner does
  today, with the team's papers. A name once taken is not offered again while its player is in. **Somebody given back who
  leaves again is offered again** (Ric, 2026-12-16: "offer them their old player"; `came`, set by `back`, makes the
  `leave` action leave them away, where they stood). The host waits two minutes for the answer.
- **The crown after a save still counts**, and only for somebody who went through it all: the checker
  (`tools/check-claims.mjs`) checks a save against the fingerprints the host sent while playing, writes on it which of
  the prize's moments were proven by then, confirms a game carried on from it began from it, and then counts those
  moments for the crown carried out of it. It is kept under the first game's name, so one save opened again and again
  gives nobody a second crown. `docs/ACCOUNTS.md`, "Saved games".

### Voices (2026-12-06)

Ric: "Proximity chat on Catacombs.... do it plz". In a server you talk, and the people near you hear you where you
stand. docs/MUSIC.md had already said why it belongs here: in multiplayer horror the players are the soundtrack, and a
friend's scream from the next tunnel does more than any track.

- **Who hears whom** (`hear` in `sounds/voice.js`): all of a voice within 2 m, falling off as the square to nothing at
  30 m; nobody on another floor; never the dead. Through stone (no straight line between you, asked of the ground's own
  `ray` the way the rules' `open` asks it, four times a second and only for somebody within 30 m on your floor) a voice
  is about half as loud and loses everything above 700 Hz. Left and right by where they stand on the screen, as the
  sounds are panned. Up top, everybody up top hears everybody else who is, at full: it is the one place with no stone,
  so it is where people talk before going in. **Since 2026-12-10 somebody up top also hears, and is heard by, everybody
  below**, at full and from the middle, like a radio (Ric: "make it so you can hear people before you choose a place to
  spawn in so you can comunicate about a gameplan"): somebody choosing where to go in can plan with a team already down,
  and a dead player choosing again can still talk to them. Below, two people still only hear each other by distance.
- **Who is talking, up top** (2026-12-10, Ric: "in the page on the left top their name will pop up with a sound symbol
  showing that they are talking"): while you are up top (the lobby, the letter, choosing where to go in), the names of
  whoever is talking stand top left, in handwriting, each beside a speaker whose waves breathe (`#talkers`,
  `talkers()` in `page/play.js`). Each incoming voice has a meter (`talkers()` in `voice.js`): loud enough (`SPOKE`) and
  the name goes up, staying `HOLD` ms between words. Below, no names: where a voice comes from is the voice's to tell.
  On a phone, the Talk button shows up top as well, bottom right, clear of the heading and the names.
- **Talking**: hold **V** (on a phone, hold **Talk**, top left beside Menu, bottom right up top; on a controller, press the right stick in),
  or set **Voice chat** in Settings to
  **Always on**, or **Off** to neither talk nor hear. **Voices** in Settings is how loud other people are (0 to 1.5).
  A small red mark at the top says **Talking** (or **Mic open**) while you can be heard. The microphone is asked for
  only the first time you talk, or when you choose Always on, and let go when you leave the server or turn voice off.
  Talk is an action like the others in **Controls** (merged with "Settings and Controls" below on 2026-12-07): its key,
  its controller button and, if you want, a mouse button can be changed there, Settings names whatever key it is, and
  the Talk button is dragged with the rest. It is held, not pressed, and works on every screen while you are in a
  server, the prize and menu screens included, but never while a box in Controls is waiting for a key.
- **How it travels**: every pair of people has its own WebRTC audio link, straight between their browsers (five
  people, ten links), with the same STUN and relay as the game's connection. The game's connection only reaches the
  host, so it carries the links' setting-up messages (`t: "v"`): a guest's go to the host, who passes them on by player
  number (`voiceIn` in `rules/multi.js`), and one for a player nobody is behind comes back `gone`. Of each pair, only
  the lower player number offers. A player with voice off answers `no` and is left alone until they say `hi` again.
- **What it never does**: it is the page's own, like the sounds. It reads the world and never writes it, never goes
  through `act`, is never saved and is never in the fingerprint, and **no monster hears a voice**: the rules cannot know
  what anybody said, because every copy of the world has to come out the same.
- Checked 2026-12-06 in two Chromium windows with fake microphones on the local room service: both links connected,
  the listener's track carried the talker's microphone while V was held and fell silent after it was let go, and
  leaving closed it. Not checked yet: Safari, a phone, or two different networks. Headphones stop your speakers being
  heard back through your own microphone better than the browser's echo cancelling does.

## Settings and Controls (2026-12-06)

TODO.md "In order" 8, built when Ric asked for it (2026-12-06: "Settings for controls and controls need to be updated
from catacombs. Most is built in Kondrite. So grab what you need from there. Make it look good for mobile and pc
please", then "Make sure to keep following the mouse and make it so the controls are editable"). All of it is in
`page/controls.js`, the page's own, kept in this browser (`catacombs:controls`; the old `catacombs:settings` is unchanged),
and none of it is the world, an action or saved: every key, click, thumb or button still calls the same functions,
which go through `act`.

**The menu screen.** On a computer the menu sits beside the page it opens, and the one showing is marked. On a phone,
or any screen under 760 px wide or 560 px tall (a phone on its side), the page replaces the menu, with **← Menu** (or
**← Back** from the title) above it, and Esc goes back the same way (`#pause.open`, `narrow()`, `tab`, `shut`). Before,
a phone showed the menu list and the settings far below it, and on its side barely any of them. The new choices are
the pills Ric picked on 2026-12-03 ("I don't really like the square boxes"): a dark track with the chosen one lit; a
key is a keycap; the checkbox and the dropdown match them.

**A phone held either way** (Ric, 2026-12-06: "make it work good on mobile ... horizontal and vertical"; the pass was
made on 6 December but never reached the game, and was redone on the current pack on 2026-12-13, measured at iPhone 13
and SE sizes upright and on their side). The way back to Ric's Terminal shows on the title screen only: on the menu,
Settings, Controls and the lobby it sat over their last line, and each has its own way back. On a phone the chalk hint
says "tap **Chalk**"; with keys or a controller it names the key Chalk is bound to (it said Q whatever the binding). On
its side (`orientation: landscape` and under 560 px tall, the last block of `page/page.css`): Put away goes to the
bottom right corner and the map's pencil to the bottom left, so neither sits on the sketchbook's tools or the map; the
notebook and sketchbook take the screen's height; a search puts the pack beside what is searched instead of losing it
(its width had come to `100vh - 400px`).

**Words on black since 2026-12-09.** Asked how much of the game looked AI-made, the dark web form (smooth sliders, the
browser's own dropdowns, glossy pills) was one answer. Ric first chose "Paper, like the notebook", and the same day, with
the notebook opened flat, changed his mind: "i like the paper for the notebook but i dont like it for te settings. i just
dont want the seetings to look ai". Of three ways mocked up in `docs/mockups/catacombs/settings-styles.html` (words on
black like the menu, chalk on the wall, the game's own pixels) he chose the first. Settings and Controls are now the
menu carried on: each label runs to its value along a dotted line; an amount is ten thin bars lit as far as it is set
(`barred` keeps the count, the slider itself still there and not drawn); a choice of a few is its words, the chosen one
in full ink with the menu's dash before it (`worded` turns the two dropdowns into words, the `<select>` kept hidden as
the one place the value lives; the Controls' pills and tabs the same); a switch says On or Off; a button is its word
with an arrow; a key is its name, dotted underneath. Under 620 px wide the words sit on their own line under the label.
The dimmest words (#9c917e) clear 4.5:1 even over the brightest lit cave behind the menu (4.89, measured). A letter read beside the notebook closes with **Put it away** (before,
it said "Back to the backpack" beside the notebook's own "Back to the pack").

**Controls has four tabs**, the ones KONDRITE's settings page has (`kondrite/game/controls.js`, `input.js`),
built in this page's type and dark rather than on a canvas. It opens on Touch on a touch screen and Keys elsewhere.

- **Keys.** Every action has two boxes. Click one (or press it with Enter or A), press the key you want: Esc leaves it,
  Backspace takes it off, and a key another action had is taken from that one and the page says so ("E was Use's. Use
  has no key now."). Keys are bound by where they are on the keyboard (`e.code`), so W A S D stay put on a French one.
  Ctrl, Alt and Cmd stay the browser's; Esc (menu) and 1 2 3 (La Voisin's bottles, listed only while she is switched on) cannot be moved. Pack keeps Tab as
  its second key, and inside the pack Tab still goes from thing to thing. The E prompts, "Press B" and "Press Q" name
  whatever key is bound now (`kn`, `withKey`), so "E: look at the wall" reads the same until somebody moves Use. Since
  2026-12-21 the key is drawn in a small box like one off a keyboard (Ric: "put a small box over the letter that you press"):
  `prompt1` and `keyed` in `page/world.js`; the prompts are still written with "E: " in front. Any other line
  that names a key writes it `[[Q]]`, and `say` draws it the same way (2026-12-22: the backpack hint and the chalk's).
- **Turn with the mouse, or the keys.** The mouse is the default and stays it. **Turn with the keys** is for a laptop
  with no mouse (Ric, 2026-12-02: "space or the up arrow to go forward and the arrows to turn"): Left and Right turn
  him at 2.6 rad/s, under the rules' own 3.5, and Forward walks the way he faces (`kA` in `frame` and `input`). **The
  mouse is still followed** in that mode: moved after the last key turn, it turns him to face it and the keys turn on
  from there (Ric: "Make sure to keep following the mouse").
- **Mouse.** Left, right and middle click each do what you pick: light, swing, use, pack, map, chalk, throw, lay down
  or nothing (`ctl.mouse`). Light and Swing are where they always were. Facing the mouse, A and D step to his own left
  and right, square to the way he faces, not the screen's (Ric, 2026-12-06). A key pressed after the controller puts the
  controller aside, as moving the mouse does (`keyAt` in `padActive`, 2026-12-08): before, A and D pressed after using a
  controller left it in charge, the mouse's aim was dropped, and he turned to face each step.
- **Touch.** Buttons on the screen: Automatic (the first finger, as before) or Always. Walking: **Anywhere** (the stick
  is wherever the thumb lands on its half, as before) or **In one place** (a stick that stays on the screen; put the
  thumb on it). Four sizes (`--u`, which every button's place grows with, so a bigger one never lands on its
  neighbour). Left-handed walks with the right thumb, looks with the left, and mirrors the buttons. **Move the
  buttons** puts the real buttons up over the dark at their real size, to be dragged anywhere (`arrange`); a dragged
  one keeps its place as a share of the screen, separately for the phone held upright and on its side, and an
  undragged one sits where the stylesheet puts it. Nothing is ever placed half off the screen. The walking stick now
  has a knob that follows the thumb. On a short screen Chalk sits beside Swing: on its side it used to cover Light.
- **Controller.** The left stick walks and the right stick looks by default, with a **Sticks** option to swap them.
  Hold **L3** (press the left stick in) to sprint (Ric, 2026-12-07). Full tilt walks, and small movements are careful.
  **The walking stick never turns him** (Ric, 2026-12-08: "left stick doesnt turn you just moves you left and right"):
  only the look stick does, and when it is let go he keeps the way he last faced (`padA` in `input`) and steps sideways
  or backwards.
  **RT** zooms in and **LT** zooms out in the cave and on the carried and entrance maps. On a map the look stick pans,
  and the carried map turns a floor with D-pad left or right. The on-screen button guide changes with the screen and
  shows the current bindings. In menus, on maps and in the pack, the movement stick moves a cursor (Ric, 2026-12-07).
  Point at an item, entrance, or setting and press **A**. You can also use the D-pad to move focus and **B** to go back.
  The look stick scrolls lists and papers when it isn't panning a map. A opens controller-selectable choices on
  dropdowns and sets sliders at the point you select.
  Other gameplay defaults are A use, RB swing, LB light, Y pack, X chalk, D-pad right throw, down lay, left carefully,
  up or View map, Start menu, and R3 talk. To change a button, press A on its Controls box, then press the button you want.
  Old defaults move to make room for zoom, and custom bindings take priority when they use the same buttons.
  The browser detects a controller after its first button press. Moving the mouse takes facing back from the controller.

`test/page.test.mjs` checks changed bindings, turning with the keys, L3 sprint, the trigger zoom ranges, controller
navigation on the carried map, and cursor clicks on the active interface.

## Sound

**How it got here.** Ric first asked for a backlog only ("Don't make the sounds yet"), then for source research with
links "next to the item they are covering", then "Download all of them please", then **"Start implementing the sound
please in catacombs"** (all 2026-12-01), then **"go for it"** to the rest of the playable cast and world. That history
is the order of these decisions, not a list of passes to keep.

### A sound that fails to download is tried again

The page asks for about two hundred sounds at once when sound comes on. On 2026-12-15 the browser refused one of them
(`net::ERR_NO_BUFFER_SPACE`), and until then a failed download was remembered as silence for the rest of the game.
Now one that fails on the way is forgotten and asked for again the next time it plays, no sooner than five seconds
after (`RETRY` in `sounds.js`); a file the site does not have (404) is never asked for again
(`test/sounds.test.mjs`, the last check).

### What plays now

**Since 2026-12-05 almost all of what is below plays as a generated take instead** ("Scarier", above): the recordings
are kept and listed so any one can go back.

- **221 recordings cut from 100 sources** (`sounds/edits.json`), about 38 MB: mono 22.05 kHz WAV effects and stereo
  MP3 songs. Licences: CC0 and public domain, CC-BY 3.0, CC-BY-SA 3.0/4.0, and Robinhood76's recorded male "Stop"
  (S190) under **CC-BY-NC 4.0**, fine for this noncommercial game. Kim Lightyear's Braindead (CC-BY-SA 3.0) and
  Wandering Door Games' Page Flips (S184, CC-BY-SA 4.0, with the artist's requested link) keep their share-alike
  terms. `sounds/CREDITS.md` credits every one, Alexandr Zhelanov's requested artist link included; keep it.
- **The rules never play audio.** They emit events; `sounds/sound-scene.js` reads positions, gait and phases without
  writing to the world, calling the lazy `mobs.seat()` or spending its seeded dice. Hearing and not hearing leave
  byte-identical saves and fingerprints, and the test holds that. Variant choice is audio-local randomness.
- **Playback** (`sounds/sounds.js`): one Web Audio context unlocked by a gesture, 32 voices with critical warnings
  protected, volume to zero at each cue's range, other floors silent, left/right by position and muffled through
  stone; native Audio on `file://` keeps distance and floor checks. It plays on behind menus and the pack, and stops on
  the surface, at death (a fatal tail may finish), at the ending and in a hidden tab. The Settings slider is saved and
  mutes at zero. Moving loops use their current position when a slow decode finishes.
- **Player footsteps** follow distance travelled, at recorded pitch. Ric asked twice for quieter ("too loud", then
  "quieter footsteps please", 2026-12-01): all human footfalls are at a quarter of the first mix, sprinting quieter
  still, for you and for others. Enemy hearing and creature levels did not change.
  - **Stone**: six single boot steps on concrete, random, no rare crunch: sturmankin's S036 walking, Joseph Sardin's
    S037 sprinting (both CC0). Ric, 2026-12-02, of the take before: "footsteps on the stone is the most annoying sound
    ever doesnt sound like footsteps at all".
  - **Dust**: spookymodem's [Footsteps](https://opengameart.org/content/footsteps) (S170, CC-BY 3.0; Ric: "i like these
    footsteps more then the thick loud thud"), with an uncommon crunch walking and one consistent contact running.
  - **Water**: S133's shoe splashes. **Mud**: its own recordings, random.
  - **Crawling and squeezing** share `crawl-drag` while moving, with no boots.
- **Water drops are single and sparse** (Ric, 2026-12-02: "im okay witha water drop the drips are just too fast ... it
  plays every 2 sec"): Blender Foundation's `amb_waterdrip_4.flac` (S180, CC-BY 3.0), never looped, 25-35 simulation
  seconds apart on water and floor-2 mud and 60-90 on dry ground; silence resets the gap and a time jump never bursts.
- **The cast**: footsteps of their own for the thing, buried man, Seven, wall dead, acolytes, hooded men, demon,
  Ankou, operator and red one. The Borrowed's whisper, the wax man's music box and the hum's three notes play only to
  their target. The reader whispers words you cannot understand (Ric, 2026-12-01) until he looks up. The Ankou's
  creak and fiddle stop with him, half a second before he turns. The priest sings forward at mass and backward
  calling the demon; the hooded men chant only at their burning cross and fire single rounds (one isolated 0.65 s
  shot). The Choir sings outside, stops when you enter, shuts its door, prays in seven overlapping layers sped up
  1.4 times, laughs in the red, and goes silent where the card says. Cataphiles scream as they attack (HaelDB's
  yells); a fleeing one is silent until Ric picks one of three whimpers (S191-S193) in the listening room. The
  operator's bells, receiver, crank, switch clicks, breathing, board, boots and wire follow the real phones.
- **Handling**: the pack is AntumDeluge's [Zipper](https://opengameart.org/content/zipper) (S171, CC0), closing its
  literal reversal; cloth is OwlishMedia's `Cloth_04`/`Cloth_05` (S172) and the Inventory recordings (S185); chalk
  sinny's two takes (S181/182); the map folds on its visual clock (.20/.50/.80/1.18 s) and books on their lift and
  page; also first aid, searching by material, pickups, throwing, combat, oil and lanterns. The chest keeps its cue
  until Ric picks from the 51 numbered door/key candidates.
- **Ambience**: quiet room tone, creature water movement and shaft air (climbing up only), leaving room for silence.
  Going down is the rungs and nothing else: no shaft air (2026-12-10) and no manhole cover dragged aside on the way in
  (2026-12-13, Ric: "remove it please"; the cue stays in the listening room). The final hall rings
  its bell once (RP1312's single strike, S187) and is silent after; nothing sounds for finding the pack.

### Music

Ric, 2026-12-02: "no song is okay silence can be good", songs "a bit at random", by "floors not to specific areas".

| Floor | Possible songs |
| --- | --- |
| 1 | Dark Cavern 1, Dark Cavern 2, Crypt |
| 2 | Horror Atmosphere, Dark Cavern 1, Dark Cavern 2, Ancient Caverns |
| 3 | Scary Ambient Wind, Ancient Caverns |
| 4 | Horror Atmosphere, Scary Ambient Wind, Braindead, Crypt |

The first waits 30-90 simulation seconds, then 60-180 s of silence between songs, no immediate repeat, eight-second
fades at gain `.15` (`.055` until 2026-12-04, when Ric said "music and abience is too quiet"; the same day room
tone, drips and shaft air went `.035` → `.1` and running water `.12` → `.2`). A change of floor, death, the surface or a prescribed silence cancels the song and starts a new
gap. Songs stream through native Audio, never decoded into Web Audio. Pools and durations come from `TRACKS` in
`tools/build-sounds.py`. **Levelled** (Ric: "Fix em", 2026-12-02): `MUSIC_FILTERS` brings each to about -18 LUFS with a
limiter 1.5 dB under full scale, Horror Atmosphere gently compressed first; no pitch, tempo or notes changed.
Re-measure with `ffmpeg -i <file> -af ebur128=peak=true -f null -`.

**Title music** is Insydnis's [Spelunker's Anthem](https://opengameart.org/content/spelunkers-anthem-cave-theme) (S186,
CC-BY 3.0, Ric's pick): after a sound-enabled click or key, looping through title, menu and choosing a way in, fading
out over three seconds on going in. Cut at 285.45 s so the loop has no gap. **Exit music is undecided**, and the ending is silent until you leave.

**Nothing starts or stops dead** (2026-12-10, Ric: crackling "with the headphones", and "one of the music sounds ends
abruptly make it slowly go out"). A sound cut mid-wave is a click, so in `sounds.js` every Web Audio voice ramps to
silence over 15 ms before it stops (`DECLICK`), and a loop, which picks up part way through its file, ramps in. Music
taken away while it plays (the title on going in, a floor song cut by the Seven, a carried crown or a silence, the exit
track when the award closes) goes out over three seconds (`MUSIC_FADE`). Ancient Caverns and Crypt end at full
loudness in the file, and the scene's eight-second fade runs on the world's clock, which can drift from the file, so
music is also faded over its own last six seconds read off the file's position (`TAIL`). Mute, a hidden tab, `stop()`
and the scripted silences (the Choir's blackouts, the final hall) still cut at once, on purpose. **Loud stacks no
longer clip**: no one voice goes past full scale (`gainAt`), and the output runs through a hard limiter and a soft
clipper. Not fixed in code: Bluetooth headphones drop to phone-call quality while voice chat holds the microphone,
which is Windows' doing, not the game's.

### Decided, and not to be invented

Ric, 2026-12-01: cataphiles mostly ignore you, so no conversation, gossip or spoken directions; La Voisin is silent
with text; the White Lady speaks in text; the operator asks in text and you type the number; named callers on the
switchboard are deferred and may never happen. These override older voice ideas on the character cards. Scenery and
props with no interaction get no invented sounds, and notebook keys no typewriter. Nobody has decided that
KONDRITE's recordings-only rule binds this game; don't invent that restriction either.

### Making and checking sounds

- **Sources**: `sound-sources/` indexes all 184 assigned sources (229.4 MiB in its gitignored `files/`, checksums and
  archive CRCs passed); `python catacombs/sound-sources/download.py` resumes them. Freesound files are public
  HQ MP3 previews and BigSoundBank's are player MP3s, **not original WAV/FLAC masters**; Commons and OpenGameArt
  files are originals. The checklist has 190 checked candidates in all, beside the item each covers.
- **Cutting**: `python catacombs/tools/build-sounds.py --ffmpeg <path>` rebuilds every clip offline;
  `--only stone-walk stone-run` rebuilds some and keeps the rest. It writes the catalogue, `edits.json`, the credits and
  the listening room's list; never edit those by hand. **Never cut at a round-number time** (Ric of the clips he had
  not picked: "the ones i didnt feel off"; 49 had been cut at 2 s, 4 s, 6 s): start about 10 ms before a detected onset
  and end in the decay with a `FADE_OUT` of its own. The test fails a clip that starts more than 80 ms early or holds
  boosted noise.
- **[The listening room](sounds/listen.html)** (Ric, 2026-12-02, after KONDRITE's): every cue and clip, the game's own
  mix or raw, footstep patterns, search and groups, its own volume, creator and licence links, and notes kept in this
  browser (`catacombs:listen:v1`) until copied. Settings opens it in a new tab; unlisted and `noindex`; works from
  `file://`. Candidates are kept apart from game cues.
- **Still provisional**: the Choir is a mixed ensemble, and the seven prayers are offsets of three performances; the hum
  is one real take at changed rates; the wax box, harpsichord and fiddle are excerpts; the hooded men's whisper-yell
  waits on a take Ric likes. Dedicated careful and concrete takes, exact material layers and final casting stay
  unchecked in the checklist. The choice of recordings is still Claude's until Ric's ear replaces one.

### The lamp, and things lying over each other (2026-12-03)

Ric: "the trash is in the way of the bones prompts for under the lamp and the lamp needs to look more like a lamp". Where two things to go through lie over each other, rubbish on a skeleton say, the prompt used to be whichever edge was nearest, so the rubbish could keep the skeleton from ever being offered. Now, of the searchable things within reach, the one he faces wins (`nearby` in core.js: up to half a metre of nearness counted against one behind him); turn toward the bones and it says "E: go through the bones". It still has to be nearer than anything else there, a way down or a thing at his feet, as before. The lamp (`ART.lamp` in person2d.js) was a lit circle with a cord, which from straight above is all a standing lamp is; it is now a table lamp knocked over and left on: an iron foot, a brass neck, a pleated cloth shade with a brass rim, and the bulb lit in its open end. Its light and the ground it stands on are unchanged.

### Your own pencil on the map (2026-12-03)

Ric: "Mobile and pc need an option to mark your map"; asked how, he chose a pencil drawn freely, kept "only for this
game". **Mark the map**, above Put away, puts the pencil out: one finger or the left button draws, two fingers or the
right button still move and zoom; Pencil, Red, Rub out (takes away a whole line it touches), Undo (the last line or
rubbing), Done. Each floor's map keeps its own lines, in the sheet's own measure so they move and zoom with it. They
are kept for the game you are in (`world.game`, a read-only getter on the world) and a new game or server starts
clean. They are the player's own pencil on their own paper, not the world's, so they go through no `act` and are not
in `save`. A line only just begun when a second finger lands is taken back: that finger was the start of a pinch.

On a phone the light over the papers stays in their middle and does not move (Ric, 2026-12-03: "make it so the light is always in the middle on mobile and doesn't move"), so a finger dragging the map or drawing on it does not pull the light away. On a computer it still follows the pointer. The carried maps were bound into an open book with page turns for a day and taken back the same day (Ric, 2026-12-03: "i dont like the map book turn it back i just dont like all the buttons"; he chose the sheet as it was): they are the unfolding sheet with its floor tabs again. Don't bring the book back unless he asks.

**Four sheets folded together** (Ric, 2026-12-03: "imagine 4 pieces of paper folded together and when you click the right side of the page it goes to the next one, the left side goes back, and get rid of the floor 1-2-3-4 buttons", then "put arrows, dont put a circle or square around it, just a sideways V right angle"). There are no floor buttons. The other three floors are sheets lying under this one: those still to come stick out on the right, those gone through on the left, each a little further and more crooked (`.pp-stack`, set in `showFloor`). A tap on the right half of the sheet turns to the next floor and on the left half back (`turn` in papers.js); only a tap, so a drag still moves the map, two fingers still zoom and the pencil still draws. Two plain right-angle arrows at the sides do the same, with no circle or box round them (`.pp-turn`; the game's general button style is undone for them on purpose), each gone where there is no floor that way. The next sheet comes in from the right, the one before from the left, with the page-turn sound; none of it touches the world or a save. The spawn map has no stack, no arrows and no turning.

**Floor 1 in ink, like the others** (Ric, 2026-12-03: "make it so the first map matches the other maps in the game not when spawning just in the game. design wise"). The map carried in play shows floor 1 the way floors 2 to 4 are drawn: the tunnels in ink on the same paper, "Floor 1" and the same key at the top, the ways in as red rings and the ways down as plain blue rings. It is read off the ground by `tools/build-floors.mjs` like the rest, and goes last in `map/floors.js` so `crown.js`'s `[0]` is still floor 2. Its box is the survey sheet's own, in metres, so the mark of where you are, the Innocents, the ways and your pencil lie exactly where they did on the survey. Since 2026-12-04, `inkFace` selects the baked `map/floor-1.png`, shared by the unfolding panels and the flat sheet. Choosing where to go in keeps the 1859 survey; don't put the survey back on the map in play.

**Turning back to Floor 1 from below** (2026-12-07): Ric reported the first sheet glitching when viewed from Floor 2. Reopening now clears the closing animation before selecting a sheet. Lower floors open flat and skip unfolding, so clearing the animation during unfolding alone let the first sheet slide down again when you turned back to it. `test/page.test.mjs` checks the close, reopen and turn sequence.

**Compact maps and less rendering work** (2026-12-04): Ric reported "the map super laggy", suggested small files for the drawings, then asked to "do both" compact map images and the rendering optimisation. `tools/build-map-images.py` bakes all four maps as indexed PNGs (under 0.5 MB each, roughly 0.8 MB total after adding the larger names) at the original 2× paper resolution. Opening a map or changing floors no longer rasterises the tunnel runs or encodes a data URL. The hinges still animate, then `.flat` hides all eight folding faces and shows one image; pencil marks, shafts, the current position and crown pieces remain independent overlays in the same paper coordinates. The fixed flashlight gradient moves using a compositor transform, and settled light coordinates stop writing CSS variables. While the map is open, the page (`page/loop.js`) reuses the last cave picture instead of calling `view.draw` every frame. World steps, networking, sounds and damage continue normally; damage still closes the map and resumes cave drawing immediately. `test/page.test.mjs` checks this, the source hashes in all four PNGs, floor switching, the survey entrance picker and unchanged world state. Its stand-in elements also now include the stamina bar's child, which the previous page harness was missing.

**Readable names on floors 1 and 2, creases on all four** (Ric, 2026-12-04: "2 needs to be a bit more readable and 1 needs to have the names on it. 3 and 4 dont need names for now", then "2,3,4 also need the creases from folding"). Floor 1's baked map carries the main names read from the shipped 1859 survey: Avenue d'Enfer, Rue de la Santé, Rue Neuve d'Orléans, Rue des Catacombes, Rue de la Tombe-Issoire and Port-Mahon. `FIRST_NAMES` in the image builder places them in survey-image pixels, not geographic coordinates. Floor 2 retains every inspector-passage name from `floors.js`, including Rue d'Enfer. Both use 22 px dark lettering (twice the former 11 px) with a pale paper halo; placement tries alternate positions along each passage to avoid other names, shaft symbols and the title. Floors 3 and 4 stay unnamed. The crease layer is now above all four floor images, outside floor 1's unfolding layer, so every sheet has the same three vertical folds and middle horizontal fold. The names were baked into the compact images until 2026-12-14; they are drawn live now (below). The page check verifies the names' floor assignments and shared crease placement. Ric also asked to "say red is up and blue is down" and "remove the center dot on the blue rings": every map, including the entrance picker, now says **Red: up · Blue: down**, and the blue rings have no centre dot.

**Every way down is numbered, inside its ring** (Ric, 2026-12-09: "The tunnels need numbered. So it's easier to find the tunnel your at when going to the 2nd floor", then "number the ways down and when you go to map 2 they are numbered the same. Every shaft all floors", "Inside the rings"; he chose one run through the quarry, west to east). Floors 1 and 2 share 1 to 5 (four shafts and the sloping descent), floors 2 and 3 share 6 to 12, floors 3 and 4 share 13 to 15 (since 2026-12-10; 1 to 10, 11 to 32 and 33 to 35 before), so a number is never on one sheet twice: go down blue 4 and you come out at red 4 on the next sheet. Each sheet numbers west to east by where the way leaves the floor above. The lower sheets' numbers come from `tools/build-floors.mjs` (`no`, a third figure on each shaft in `map/floors.js`) and are drawn by the page in a ring 20 px across with a paper middle (`marks`; painted into the pictures until 2026-12-14); floor 1's live rings are numbered by the same rule in papers.js (`shaftNo`). The sloping descent's red ring on floor 2, missing until now, sits where it turns into floor 2 (`ramp.at`). `test/page.test.mjs` holds floor 1's live numbers to floor 2's baked ones and each pair of sheets to each other. Rebuilding for this also took 42 quarter-metre cells off floor 1's baked map: edge pixels the ground had changed since the last bake.

**The rings keep their size on the screen as the map zooms** (Ric, 2026-12-14: the markers "block a bit of the map ... Can you have it change as you zoom out and in?"). Every floor's rings are drawn by the page, not the pictures: floor 1's in `.pp-downs` as before, floors 2 to 4 in `.pp-rings` (`marks`). **The street names too** (Ric, same day: "Do words as well please"): the image builder still places them, measuring each in the same 22 px Jacques Francois so they dodge each other, the title, the key and the shafts, but writes where they go to `map/names.js` (centre in paper pixels, angle in degrees) instead of painting them, and `marks` draws them in `.pp-rings` with the same paper halo. Floor 1's names show once its sheet lies flat, as its other marks do; choosing a way in keeps the 1859 survey's own engraved names. Each ring sits in a `.pp-ring-k` scaled by `--kr`, set with the zoom in `place`: `1 / zoom^0.8`, the same as the ways in and the X, but no more than 1.25, where floor 2's closest pair (25 px apart) would start to touch. Zoomed in, a ring covers less and less of the tunnels round it; zoomed out, it grows to stay readable. The rings sit in a `div`, because an `svg` element does not take `.hidden`. The image builder still keeps names clear of where the rings go.

When the ground changes, run `node catacombs/tools/build-floors.mjs`, then `python catacombs/tools/build-map-images.py` from an environment with Pillow installed. `python catacombs/tools/build-map-images.py --check` checks the baked output without replacing it. Pillow is only for this offline command (as with the site's share-card builder); it is not needed to play or to run the Node tests.

A letter (Garnier's, the confession, Jacques's note, the scrap) opens **beside the open pack** (Ric, 2026-12-03: "letters should open next to the backpack"). **Papers are tucked in the notebook since 2026-12-04** (Ric: "Any papers go in the notebook. They shouldn't take up space in your backpack anyway"), which supersedes the plain-text Papers choices above the backpack from earlier that day. The letters, the confession, Jacques's note, the scrap, the gravediggers' map, the map pieces and the pages torn out of the sketchbook (`RULES.tucked` in core.js) take none of the pack's twelve places and are not drawn in the pack; the Notebook says how many it holds ("Notebook (3 papers)"). **The notebook opens flat** (`draw/notebook.js`, Ric, 2026-12-09: "tabs on the side like index labels", "when you click one of the tabs it flips to the page that your note is on", "if its larger than a page then its ripped and put on both pages"; then "put it in the game"). Two pages of your own notes come first (both kept in this browser, `catacombs:notebook`'s `text` and `more`; the Borrowed still types on the first), then every paper taped in, one to a page, in a fixed order: Garnier's letter torn between two paragraphs across pages 3 and 4 (aged.js's `letterTop`/`letterFoot`), the confession, Jacques's note (its cipher typed straight onto the page, through `act` as before), the poem, the map (the pieces as they tear, with **Fit them together**, or the gravediggers' map with **Lay it over your map**), the Borrowed's note and the pages torn from the sketchbook. Each paper is drawn by crown.js's own `body` (`screens.paper`), so it reads the same as anywhere else. An index tab down the fore-edge for each turns the leaf to it (five hinged strips, so it bends; reduced motion and phones swap pages instead); the corners and the arrow keys turn one at a time. **Comparing**: tie the ribbon on a page, then pick another tab, and that paper comes to the facing page; untie it and the book stays on the last one brought. A narrow screen shows one page at a time and stacks the two held. The tab of a paper already showing drops down **Read · Drop · Inspect** as the old tabs did (no Drop for `RULES.fixed`); there, and with **Take it out** under each paper, Read takes the paper out to read it large beside the notebook, which stays open, as every paper was read before. The notebook opens where it was left, or at a paper read from the pack's list.

Before 2026-12-09: Opening the notebook (one click, no list) shows them as paper tabs sticking up from its top edge. A tab drops down **Read · Drop · Inspect** under it: Read opens it beside the notebook, which stays open (two papers at once still hide the rest, and one close puts both away); **putting a paper away, or both, opens the pack again** (2026-12-05: "Closing papers should go to the backpack first. Not close the backpack"), from the notebook as from the pack; Drop lays it at your feet for anybody to pick up, crown papers included (Ric: "Yes, any paper"); Inspect is below. **Visible browser scrollbars are hidden** on the reading panes (Ric, same day: "what is this scroll wheel"); mouse-wheel and touch scrolling still reach the full text. Opening a map, notebook, sketchbook or torn-out page also uses the second place, keeping the first note. **The map, notebook and sketchbook taken out of the pack go back into it** when put away; opened by a shortcut they close as before (`backTo` in papers.js). A torn-out page read from the notebook goes back to the notebook. The crown and torn map pieces open on their own. The map in a half-screen is placed and zoomed in the papers' own box, not the window. Jacques's cipher opens directly on its symbols and writing spaces; the descriptive sentence above it has been removed.

**What you can do with a thing drops down under it** (Ric, 2026-12-04: "almost like a dropdown", "Just use, drop, inspect", "No throwing tho"). One click on anything in the pack opens a short list in the game's plain lettering on the dark: **Use** (only where it has a use from the pack: the lights, batteries, matches, the kit, chalk, the cross, the crown), **Drop** (puts it down at your feet) and **Inspect**; a click elsewhere or Escape closes it. Bones, skulls, tins and bottles have no Use there: T still throws them. **Inspect** shows the thing up close over the backpack, in its own pixels scaled up, with its name, how much is left and a plain sentence about what it is (`DESC` in papers.js), which never says what it is for in a puzzle (Ric: "Your backpack is your inventory. If your inspecting something then it tells you a bit about it and shows it up close over ur backpack"). The pack's hover labels no longer catch the pointer, so a label over the row above cannot take its click. **No words show in the pack until you hover** (2026-12-04, Ric: "I hate the words make it so you have to hover to see what the words are in the backpack"): a touch screen no longer shows every name all the time; there a thing says its name only while its list is open (`.pp-it.on`), and the pack opening with B does not light the first name either. **The map is no bigger than the rest** (same day, Ric: "Make the map in the backpack smaller please. And give it a slot too"): it was drawn across a third of the pack's top; now it is at the scale of the things in its places, in a place of its own beside the notebook and sketchbook. It still takes none of the twelve places, as before. `test/page.test.mjs` holds both. **Nothing is dragged into or out of the pack** (Ric, 2026-12-04: "remove dragging to put items in backpack and make it so you can't drag them to drop them. This mechanic has been finicky"): a click takes what a search turned up, Drop on the list puts a thing down, and the weapon on its loop is a button with Drop and Inspect.

**The slot in the Innocents wall is a gap in the skulls** (2026-12-04; Ric: it "needs its own design not a chest design", "A gap in the skulls", "Don't say it's the slot in the wall lol. They know what it is", "have the background be the same wall that you click on"): its search screen has no title, and behind it is the skull wall's own art (`draw/skull-wall.webp`, at the wall puzzle's scale, from CSS in page/page.css), with the slots a dark hollow in it. Each place is covered by one skull cut from that art until it is searched (`COVER.niche` in things2d.js; pixel skulls stand in until the art has loaded, and in the tests). The search and its timing are unchanged.

During a search, the Papers bundle can be opened to read a clue. Since 2026-12-24 other gear opens a list when tapped: **Put in chest · Drop · Inspect** (Ric: "when your in a chest make it so you can click on stuff and drop it or put in chest"; "Put in crate" and so on, "Leave it here" for a body or a heap). It goes in the first place turned over and empty (`putIn` in core.js), for anybody to take, and that chest does not fill again while anything put in it is still there. The Crown's papers, the crown and the third man's skull cannot be put in. If damage interrupts reading, the backpack and every open letter close together so movement resumes (2026-12-04).

**A backpack, not an inventory** (2026-12-05). Ric: "I like the look sorta on the backpack but I think we can do better
and make it nicer cleaner and easier to use", and after a first mockup with a grid of pockets and buttons under the pack:
"I like the click and use buttons from before. Not your new ones … give a vertical slot for your notebook and map … make
it feel more like a backpack and less of an inventory". Drawn first in `docs/mockups/catacombs/backpack.html`, then built
when he said "Push it". Everything has the place a real pack would give it (`fill` in papers.js):

- **The sleeve at the back.** The map, notebook and sketchbook stand in it, their tops showing above its front; the
  notebook shows a corner of paper sticking out of its top while a paper in it is unread. A click opens them, as before.
- **Six elastic loops** hold small things upright, turned head up if they are long: chalk, batteries (Ric: "Batteries can
  go on a loop they are pretty important"), matches, candles, bones, a cross, tins, bottles, a cup, a totem, rounds, a
  knife, a spare flashlight (`SMALL`).
- **The floor of the bag** has six places for big things, lying down, a long thing on its side: the kit, a lantern, a
  skull, oil, a headlamp, a spare weapon, the crown. Ric asked for it "smaller and loops a bit bigger".
- Six and six are the **twelve places** the rules have always had (`RULES.bagSize`); a small thing takes a loop first and a
  big one the floor, and either takes the other's place when its own are full, so what the pack holds did not change.
- **Two or three of a kind** stand side by side in a loop (as many as fit) or lie in a little pile, with **how many** in a
  small number on it (Ric: "Pile can show number on it"); the name on hover still says it too.
- **The light you are using** stands in the side pocket (Ric, 2026-12-24: "when i light a candle it doesnt go on the left
  slot where the flashlight is"): the flashlight, or a candle, the red candle, the lantern or the headlamp. The flashlight
  then goes where that light was; with the twelve full the floor makes room for a seventh (`CROWDED`), never two lights in
  the pocket (Ric, same day: "they both are in the slot"). A lit candle has its flame there and in Inspect (Ric: "add the
  flame"; `lighted` in papers.js, still under reduced motion).
  Drawing only. **The weapon** hangs from its strap on the other side, its name on a hover. The flashlight and the weapon
  are none of the twelve.
- Kept as they were: the name on a hover, the plain list on a click (Use · Drop · Drop all · Inspect), right-click or a
  held finger to look, nothing dragged, papers tucked in the notebook.

How it is drawn: the pack is two pictures, 260 by 260 of its own pixels (`bag` behind, `bagfront` in front: the sleeve's
front, the elastic, the side pocket, the strap). Each thing's picture lies between them, at one scale (`K`), so a thing's
feet are hidden in its loop; its button lies over the front, so its name shows above everything. Pointing at a button
lifts its picture a little, as the old buttons did.

**Old paper, dirtier the longer you are down** (2026-12-05). Ric: "The papers. All of them. Like the leters and notes left
my people. I want to age them up make them look more like real paper", and on the mockup
(`docs/mockups/catacombs/papers.html`): "It would be cool if it aged the longer your in the catacombs. Fully dirty at
3hrs". So every paper is drawn, not filled with a flat colour (`draw/aged.js`):

- **Each paper is old in its own way** (`KINDS`): Garnier's letter is good paper folded in three for the envelope; the confession is cheaper paper folded in four for the notebook, copied in blue-black; Jacques's
  note and the gravediggers' map are the oldest things you carry, brown, damp at a corner, chipped; the scrap is torn
  on two sides with a pale rim of fibres along the tears; the Borrowed's note is pencil on a ruled page torn from a
  notebook; the prize cards are slips with a dog-ear; your notebook and sketchbook are new.
- **Each is its own stock, and ages from its edges in** (2026-12-09, Ric: "Fix all of it", after a look at what read as
  AI-made). Every paper had been one orange "treasure map" brown, cloudy across the middle, and the letter carried a
  coffee ring: the look an image generator gives "old paper". So each kind has the colour that paper goes with age
  (`brown`): Garnier's letter stays nearly white, the confession yellows, Jacques's damp note goes grey-green, the scrap
  grey, the 1786 map umber. The body is nearly even, and the browning sits at the edges. The clouds were a bug: the
  shadow that browns the edges was drawn with its frame's hole on the paper itself, so it covered the whole sheet, and
  the break-up meant for the edge made clouds of it (fixed the same day, with its offset and blur scaled for screens
  that draw more than one pixel to a point). No glass ring any more. A torn side wanders and jags rather than waving,
  with single fibres standing out of its pale rim, and the map pieces tear the same way (`walk` in `draw/crown.js`).
- **The catacombs make them dirtier** with the time you have been down (`dirtOf`: from `inAt`, 0 going in, 1 at
  three hours, 0 on the surface): more browning, grime smeared on, thumbprints where a paper is held, limestone dust
  and grit, a damp tide line, mud late on, nicks in the edge, the folds grubbier, the ink fading in patches. Garnier's
  last letter is clean (it came after you came up), and so are the prize cards on the surface.
- **Nothing moves as it gets dirtier.** Where every mark is comes only from the paper, its size and the game
  (`plan`); dirt only shows more of them, each mark appearing past a threshold of its own. A stain that is there at an
  hour is in the same place at three. `test/aged.test.mjs` holds it.
- **Drawn only when something changes**: as a paper is shown, and again when the dirt has moved a step (five minutes,
  `STEPS`); a check every 15 seconds catches a paper left open. A letter is about 25 ms to draw on this desktop.
- **The words are in the paper**: the ink multiplies into it and has browned, as iron-gall ink does. The light's dark is
  masked to the paper's own outline (`--shape`), so a chipped corner is not a dark box. The notebook's pages are
  its "book" paper and the papers taped in carry the dirt as they would anywhere (`papers.age()`, from `ageAll`).
- Canvas 2D only, no `filter` on a canvas (iPhone Safari ignores it). It reads the world and never writes it, and its
  randomness is its own, so multiplayer is untouched.
- Not aged: the carried floor maps (baked pictures, and Ric found the map laggy before) and the close-up pictures in the
  pack, which are pixel art.

**The pack and searching, polished** (2026-12-05; Ric chose these from a list, and said "The idea of keeping it clean and
minimal is important to me"). Nothing new is on screen until it has something to say:

- **A search's slots say how much is in them**, as the pack's names do: "Matches (7)", "A candle (half burnt)",
  "Rounds (3)" (`stateOf` in papers.js, the one function for both). A name that runs to two lines gives its picture room
  (`.pp-slot.two`).
- **A full pack is said in the search itself.** "The pack is full." used to go to the game's line at the foot of the
  screen, under the papers' dark overlay, where it could hardly be read; now it is the search's own line under its
  slots for a moment, and the slot that was tried shakes once (`full`, `tell` in papers.js; with reduced motion it is
  ringed in red instead). Anywhere else, the foot of the screen still says it.
- **A thing in a search can be looked at before it is taken**: a right-click, or a finger held on it, shows it up close
  as Inspect does in the pack. A held finger does not also take it.
- **A stack drops all at once**: a place holding more than one (bones ×3, batteries) drops down **Drop all** under Drop.
  A thing on its own, matches and rounds (one box, one count) do not.
- **Papers not read yet stand out**: the paper's index tab sticks out further from the notebook's edge with a dot of
  pen ink on it (2026-12-20, Ric: "the tab has a dot on the tab so you can tell its a new one"), and goes back
  in line, dot gone, once its page has been open (before 2026-12-09, the tab stood taller out of the top); the notebook in the pack shows a corner of paper sticking out of it while any paper in it is unread
  (Ric, 2026-12-09, in place of a red dot, which read as a phone's notification). It is the page's own memory
  and goes through no `act`; since 2026-12-20 this browser keeps it with your notes for the last six games (`data.seen`),
  so a saved game opened again marks nothing already read. The letter and the confession read before going in carry none.
- **A paper picked up says where it went**: "Tucked in your notebook." under a search's slots, or "You pick it up and
  tuck it in your notebook." off the floor, since papers are never drawn in the pack.
- B (or Tab from outside it) opens the pack and B closes it, as it already did; Tab inside the pack still moves from
  thing to thing.

`test/page.test.mjs` holds each of them.

### Polished (2026-12-03)

Ric: "I don't really like the square boxes. It all needs polished. Like way more polished"; asked which, he picked
the buttons and the prize cards. The buttons are pills: dark glass with a warm rim for the ordinary ones, candle brass
for the one that moves you on (Go in, Done); the floor tabs were a pill until the same day (see "Four sheets folded together"). All of it
is one block at the foot of page/page.css, "Polished".

## The map

Plate 18 (the ossuary inset) of Eugène de Fourcy's *Atlas souterrain de la ville de Paris*, 1859,
from BnF by way of Wikimedia Commons, public domain. The 17 plates (306 MB) and the tracing scripts
are beside the repo, in `C:\Claude Code Projects\catacombs-plates\` and its `tracing\`; the plates
never go in git. `docs/mockups/catacombs/tracing-check.html` is the tracing laid over the drawing.

- 15.62 px of the drawing is a metre, off plate 18's own scale bar. **The inset is at that scale too**,
  checked 2026-11-30 against today's streets (OpenStreetMap): the half-moon of houses on Rue Hallé is
  40.0 m across and 40.7 on the drawing, and Rue Hallé to Rue Rémy Dumoncel is 105.6 m on both. A map
  cell is 2 px, 12.8 cm. Passages here are mostly 1.3 to 2.3 m wide. (It was 15.53 at first, 0.6% off.)
- The bone passages were traced by hand. The quarry round them was read by colour and then cut by
  eye: the drawing inks the side of rock you can stand at and leaves undug rock soft-edged. Its
  edges are a metre or more loose in places.
- The long descent passes **under** the upper gallery. Both levels hold the whole slope around its
  middle (`ramp`), and you change level there, so nothing jumps.
- Every pocket the drawing leaves closed has a **dug hole** into it (31 above, 2 below, `export2.py`),
  the chamber walled off in 1859 included. The test holds that nothing is left closed.
- **Off the sheet** is the quarry in `ground.js`: crossings on a bent lattice, tunnels that wander, pinch
  and stop, rooms on pillars. It comes from the seed alone. 20 of the sheet's tunnels run off it; three
  of those open only into a small unmapped pocket the sheet encloses. Shafts go from each level to the one under it, on a lattice of their own (`shaftAt`); level 0's are
  where they were. None comes out under the surveyed sheet.
- A new sheet goes in as another entry in `levels`' surveyed ground; class 9 is "not surveyed".
- **Not known yet:** ceiling heights and floor depths. Nothing here should pretend to have them.
- Positions are pixels on a drawing, not coordinates.

## The light on Windows (2026-12-22)

Ric tried the game on a work PC as somebody new would, and it sat at "Getting the light ready" for longer than anybody would
wait. The light is the floor shader, and Chrome and Edge on Windows hand it to Direct3D's own compiler. Microsoft's compiler
was run here (its DLL under Wine, on the shader written out as HLSL the way the browser does it), in seconds of processor:

| | before 2026-12-20 | 2026-12-20 | 2026-12-22 |
|---|---|---|---|
| the whole floor (without the house since the evening of 2026-12-22) | 9 | 73 to 82 | about 21 |
| floor 1, and floor 2's ordinary tunnels (`FIRST`) | | | 8 to 12 |
| the tutorial's house (`FIRST` and `HOUSE`) | | | about 2 |

- **The jump was one loop.** The ground made for one place (the Innocents, the plaque, the crypt) was drawn inside a loop over
  the six places near him, and the compiler wrote all of it out six times. Now the loop only finds which place a spot is in.
- **Then the floor was split in three** (`LIGHTS` in `draw/view2d.js`), all from the one source. The house and floor 1 are built
  first and the title waits for those; the whole one is built after them, behind the title and the first floor. Each spot is
  drawn by a small one where that knows everything round him (`covers`), else by the whole one. If somebody is deep before
  the whole one is done, floor 1's draws it plainly until it is: the game never stops for it.
- **They look the same**: `tools/check-lights.cjs` draws spots by both and compares every pixel (none differed), and the old
  shader was compared with the new one the same way on all four floors.
- **Firefox** (Ric, 2026-12-22, a photo of it stuck at 64%: "Is it just loading for the computer?"). Firefox has no
  `KHR_parallel_shader_compile` on any computer, so it can't say when a build is done, and any question asked meanwhile stops
  the page. For its first hours the three lights were all waited for there in one go, with the page frozen and still showing
  the last thing it had been loading. Now a browser without the extension gets WebGL 2 and a fence behind each build
  (`built`), which can be looked at without stopping. Firefox also draws nothing while it builds, so there the whole light is
  begun only when somebody goes for the real game (`deep`: the list of servers, or going in) and is waited for on the
  going-in page, never in the middle of play. The tutorial never needs it. Tried in Firefox 162 on Linux.
- **Each one draws a single pixel on the game's canvas as it is finished** (`finish`, 2026-12-23). A graphics card leaves its last work
  on a light to the first time it draws, and the page stopped for it: over half a second on the tutorial's Start and a second at
  its ladder, measured in Chromium without a graphics card. Now 21 ms and 9. Drawing it off the screen did not help: the card
  gets ready for one canvas at a time. The pixel wipes the picture, so the cave is drawn again after, even under a map (`wiped`).

## Why it is like this

- Walls are a distance field, not squares. The body slides on it and the shader marches light
  through it, so what you see and what you bump into cannot disagree.
- Turning takes time (`turn`), or you would spin and see everything. Walking where you are not
  looking is slow.
- **Squeezes** (`necks` in `core.js`): ground under 0.56 m wide that a body side on (0.28 m, pack off
  his back) still fits, and that leads somewhere. He feels for the gap, lowers the flashlight, then
  shuffles at 0.34 m/s facing the wall; he cannot turn until he is out. The test walks a body through
  every one, both ways. "Has he gone in" is asked of the gap (`tight`), never of the room round him:
  asked of the room, he was turned straight back the moment he turned sideways.
- **Walking into a wall or a pillar is not a squeeze** (Ric, 2026-12-02: "when walking against normal walls sometimes
  you slide into the sideways position ... if you walk into a pole you move to the sideways position as well.
  sometimes cracks that seem like you can fit you cant fit even while sideways"). Pressed against stone, every spot is
  too narrow for shoulders, so that alone said "squeeze" (measured: 370 bumps of 400 on the first floor went side on,
  6 of them leading anywhere). Now, outside the precomputed necks, the ground round him is felt (`feel` in `core.js`,
  5 cm squares out to 2.4 m): a squeeze is a way a body side on can get from the gap to shoulder room that is not
  room he can already walk to, ahead of him, within 1.5 m. Slack along a wall, round a pillar or into a corner only
  comes back to his side. He turns side on along the gap's own line (it used to be the way he pushed, up to 50 degrees
  off it, which is why some cracks would not take him), and the gap is looked for within 25 degrees of where he pushes,
  not 50. After: 19, 17 and 8 bumps in 400 on the first three floors go side on, at real bending gaps. Felt at most
  five times a second.
- His shoulders are drawn 0.5 m across because that is what fits through a gap.
- **Anything drawn late in the frame is a copy** (`held` in `view2d.js`). The way out and the lit props are drawn over
  the lit floor after it, but were painted on canvases the painters share and repaint for everything after them, him
  last of all. Ric (2026-12-02): "you go into the first level and a guy apears right where you are and it doesnt move
  but it looks everywhere you do". That was most likely the way out at the entrance drawn as whatever its canvas held by
  then: him. Not reproduced here, so if a copy of him ever stands anywhere again, it was not this.
- **One grid of pixels** (29 mm) for the man, the walls, the floor and the light, so it is one picture.
  Courses of stone and bone run along each wall. Textures are pinned to the world, never the window.
  Anything thinner than about a pixel and a quarter (a rib, a rope, a rung, a can) is drawn solid, at
  least one pixel wide, with no dark outline (`thin` in `person2d.js`, props only). The outline is half a
  pixel each side, so such things used to come out nearly all outline: skeletons, bones, ladders and
  rope read as black scribbles on the floor until 2026-11-30. The man and the thing keep their outlines.
- Only 28 m of ground is ever on the graphics card, so the size of the map costs nothing.
- **The thing** cannot abide a light on it: it runs, and is gone. A beam that makes it retreat ends the encounter
  after five seconds, whether you turn away or it gets stuck in the light. It gives up after one minute of hunting
  from the moment it finds you, even if it still hears you (2026-12-07, Ric reported a hunt that kept going on floor 3).
  Since 2026-12-01 (the mockup's card 54, "Who is down
  there" above) it comes only in its own ground (since 2026-12-03; it was the scare clock), hunts by sound alone (running from 20 m, walking from 11,
  careful steps only within 1 m, standing still never; a light no longer brings it), keeps to 40 m round where it first
  heard you, and after a blow cannot strike again for 25 s. Somebody still and dark it loses, and can pass within a hand
  of (the test counts it). It never sets foot on surveyed ground. The far light is nobody; it goes out, now as one of the
  small things, and when you lift your own light toward it. Both use the world's own seeded dice.
- `world.players` is everybody; `out` is above ground. The page only ever drives `world.me`.
- **What stands somewhere is asked of the seed alone** (`thing(i, j)` in `quarry`), including whether
  it fits: the room's true edge is found along 16 directions through the warp, anything solid needs a
  metre and more all round it, and it keeps off the sheet's walls. So every piece of ground agrees
  about it and there is no seam. The test checks they are solid and can be walked round.
- A door standing alone is 30 cm thick: thinner, the walls' smoothing rubs it out and you walk through.
- The view keeps a drawn prop for each step of light it is seen in, since the light comes in steps.
- The ways in are `entrances` in the map data, at the foot of shafts drawn on the sheet (the exporter
  has them too). The test stands in each one and checks it joins the rest.
- No Mochi and no trip modes: the page stubs `RELAY_EFFECTS`. The way back to the terminal shows
  on the entrance and in the menu.
- **Online play is player-hosted** (2026-12-01). The host and guests run the same lockstep rules;
  see Playing together above. Audio observes that state independently on each device.
- The first sound pass uses recordings people made. No decision has been made that KONDRITE's
  recordings-only rule applies to every future Catacombs sound; do not invent that restriction.

## Scarier (2026-12-05)

Ric played two hours with his girlfriend and said "i just want it to be more scary and idk how", then asked for a
playtest. `test/playtest.mjs` found two or three spikes in half an hour and long empty stretches between them, the same
close-up shown again and again, and a quiet way out. He answered "do it... do all of it please", then asked for the
recordings to be generated again too, then for the Seven to be made again. What came of it:

- **The thing follows you before it hunts you** (`follow` and `shadowing` in `rules/core.js`, `tickFollow` in
  `rules/mobs.js`, `RULES.stalk`). It comes in behind whoever is furthest from the others, walks his way about 6.5 m
  back along where he has been, matches his speed, stops a beat after he stops, creeps closer while he stands with his
  back to it, and leaves its bare prints over his. Its steps keep time with his, one a sixth of a second after each of
  his (`sound-scene.js`), so the steps that are not yours are the first sign. A friend's light can show it. After 25 to
  45 s it either goes, or closes (`mode: "stalk"`, four seconds of knowing exactly where he is). The first time in a game
  is the lesson and always closes; later ones close or go at even odds. Twice a game at most, first 4 to 8 minutes after
  anybody goes below, never within a minute of a real scare. Ric's question was "how do you know these things are
  stalking you": this is the answer.
- **Each close-up once per player** (`face` in core.js, `closeup` in mobs.js, `p.faces`, saved). A face shown a second
  time is not a scare. Two exceptions: the King woken by inspecting him (since 2026-12-08; until then his first reach), and a Seven woken (Ric wants that one every time).
- **Signs on the way**: three more small things (`SMALL`): somebody screaming far off down a side way (`farscream`), a
  flashlight lying on the floor ahead still switched on, and fresh muddy boot prints crossing the way, wall to wall. One
  every 80 to 200 s below (`smallNow`), to whoever has gone longest without one, never the same twice in half an hour.
- **Floor 1 scares but does not kill**: the small things come on every floor now, on floor 1 from a minute after going
  in and on the surveyed ground too (`inside` in mobs.js; about seven in twenty minutes there). Nothing the cast does takes you below
  4 there (`blow` in mobs.js: the wall dead's, the woken King's among them); cataphiles and other players still can (Ric: "you
  can die to catacphiles and other people. its not like ur imortal").
- **The crown brings the thing back once**: taking it moves the next follow forward to 60 to 150 s, and that one always
  closes, so the way out is the peak. (The Seven stirring to footsteps after the crown was in this for an hour and came
  out with the Seven's remake: it hears nothing now.)
- **A flashlight left on, dropped, runs down and shines** where it lies (`tick` and `lights` in core.js).
- **The Seven, made again** (Ric: "the seven needs to allways be in a ball. the ball should make some noise so its easier
  to see. and you need to make sure you can see it in the water. and if a player steps on it or walks up to it and
  interacts with it then thats when it does the jumpscare. and then give them like 3-4 sec to run then it goes after
  you. in the last dierection it saw you go. i alsmost think it shouldnt be able to hear at all just see light. and you
  should be able to hear its footsteps and it needs music and sounds too"):
  - On floors 3 and 4 only since 2026-12-07 (Ric: "Remove seven from floor 2").
  - A ball until a foot is on it, a hand (**E: pick it up**: `nearby`/`use` in core.js, `balls`/`poke` in mobs.js) or a
    blow. Nothing else wakes it: not light, not running past.
  - Woken, its jump scare (close-up 45) every time, and its screech; then it gets up where it lay (`rise`) and gives
    you 3 to 4 s (`grace`), watching which way you go.
  - It hunts by light alone (`sight7`): a light it can see within 17 m on a clear line. Lose it and it goes to where it
    last saw you, then on along the way you were going (`onward`, up to 14 m), and after 60 s of finding nobody it
    folds up there. Dark, you can get away; lit, it is twice your run.
  - The ball breathes and clicks (`seven-ball`, heard within 9 m), has a sheen, rocks and rings the surface in water,
    and is drawn over the floor rather than into it, so standing water no longer hides it (`view2d.js`).
  - Its legs are louder and carry 22 m, and its own music plays from the moment one unfolds near you to a while after
    it stops hunting; a floor song gives way to it.
  - `test/monsters.test.mjs` plays it: asleep beside a lit player, E, the scare, the grace, the way it goes, folding up.
  - The playtest bot keeps its light on and does not avoid balls, so in a 30-minute game it woke four and was hit to
    nothing by them about thirty times: a lit player cannot outrun one, and that is the point to check by playing.
- **Every recording made again** (Ric: "tbh if you could change the souldns that arent generated too that woukd be
  awesome"): `REMADE` in `sounds/sounds.js`, 112 cues, each cut into as many pieces as it had steps or takes. Kept: the
  floor and title music, and the hooded man's spoken "Stop". The recordings are still listed in `RECORDED`, and the
  listening room plays both, so any cue can go back. Ric has not heard these yet.
- **"Best with headphones, in the dark."** on the title: half of what scares here is sound placed around you.
- **The camera** opens at 10 m and goes in to 5 (above, "the camera").
- **Going in again with a full pack** leaves the last thing packed at the shaft's foot when nothing else can go: since
  papers are tucked in the notebook, a pack of crosses went four places over (`restock`).

## The Borrowed comes for you (2026-12-05)

Ric: "we need to creeper him up a lot", with the rules below; the research is docs/HORROR.md, "The Borrowed". All of it
is in `tickBorrowed` in `rules/mobs.js`, the numbers in `MOBS.borrowed`.

- **He starts 14 m back** (`start`) and **closes in only while your light is not on him**: 0.1 m a second with your
  back to him (`creep`), 0.3 with no light at all (`dark`). Through the rest he keeps pace with you.
- **Your light on him and he stops and looks at you** (`m.lit`; the light has to reach him: a flashlight reaches 5 m, so
  far off he is only a shape coming to the edge of your beam). Since the bug hunt the same day, any player's light on
  him stops him, at the brightness the picture starts to draw him at, so he is never seen moving, even in a friend's beam.
- **Walk at him and he backs away, still facing you**, 1.2× as fast as you come (`flee`, `backAway`). You never get
  closer. With nowhere to back into, he is simply not there and is behind you again (`cornered`).
- **A friend walking through him and he is gone from your sight for 4 s**, then goes on haunting you (`friend`, the
  event `borrowedgone`; Ric: "he still haunts you just disappears from your screen for a moment").
- **His whisper grows as he comes**: the cue reaches 30 m and is cubed on top of the usual fall-off
  (`sound-scene.js`), so far off it is barely there and the last few metres do most of the rising.
- **If he reaches you** (within 0.8 m, unlit) a deep, gravelly man's voice says **"I got you"** in your ear
  (`borrowed-got`, generated, `sounds/CREDITS.md`), your light goes out for 1.3 s as he says it (`blind`, no face:
  docs/HORROR.md, "Jump scare, or the voice?"), and he is gone. He never came for you again that game (`p.uneasy.got`)
  until 2026-12-16; now he comes again 10 to 15 minutes later, and the line is "I'm behind you" ("No director", below).
  He still never hurts you.
- **He followed you between floors** until 2026-12-17 (Ric then: "He stays on floor 2"): now any way off floor 2, up or
  down, ends a visit, as do dying, getting out, or his time running out, and none of those stops a later one ("No
  director").
- His pranks (the map, the notebook, the pack, the chalk, your light) are as they were, so putting your light out is
  now also how he gets closer faster.

Then the five more Ric chose from docs/HORROR.md (same day: "Do it" to 1 to 3 and 6, the note for 4, no to 5, "Your
going kinda crazy", so his prints stay yours alone):

- **His steps are yours, a beat late, for the first 8 to 10 minutes of a visit** (Ric, 2026-12-16: "echo footsteps to
  8-10 min"; how long comes from when he came, `echoFor` in `sound-scene.js`): each of your steps comes again 0.17 s later
  from where he stands, on his ground,
  and one more after you stop; none while your light is on him or he is not there (`bor` in `sound-scene.js`; his own
  gait no longer makes a sound).
- **The whisper stops dead in your light**: he stares in silence, and when you look away it starts again, nearer.
- **Your light falters**: switch it on with him within 2 m (`flicker`) and it catches, stutters and holds over 0.9 s
  (`FLICK` and `p.flick` in `core.js`'s `power`; the event `flicker`). While it stutters it does not hold him.
- **Sometimes he is not there**: one time in four (`vanish`) that your light comes onto him, he is gone, and is behind
  you again, as close as he was; the whisper goes on.
- **Halfway through his time on you, his steps sprint at you, and nobody is there** (`ghost`; Ric: "the chance of his
  footsteps sprinting at you too", then "Isn't even there lol", then "halfway into him haunting you should be the run
  sound"). Once a visit, at the half of his 15 to 30 minutes: running steps come at you from 6 to 12 m off, past where
  he is (`further`), loud, at 4.5 m/s. When they reach you there is nothing. He is not there from the moment they start
  until six seconds after, then he is back where he was. Until the run he can come no nearer than a line falling from
  14 m to 7 m at the half (`rush.from` + 1), so "I got you" can only come after it.
- **He leaves a note**: when he gets you, a note saying "I got you." ("I'm behind you." since 2026-12-16) (`slip`) is tucked in your notebook with your
  papers, and after the voice you hear him put it there: the pack's zip, a paper, the zip again (`igotyou` in
  `sounds.js`). Ric: "Maybe it's a note that says I got you. With a sound of him putting it in your backpack", in place
  of the longer notes first written. Read, Drop and Inspect work on it as on any paper; the dead keep it.

## Hosting is leading, and what one does, everybody has (2026-12-11)

Ric: "Everyone who isn't host is aiding now since the host chooses the item. Whoever is host is leading. In reality
leading is a thing of the past it's just hosting and not hosting. When someone accomplishes something everyone's notes
get updated".

- **Whoever hosts leads.** The host already led the prize he chose and everybody else aided; the rules still keep `lead`
  and `aid` (saves and proofs read them), but `lead` is only ever the host now. A new `prize` move, `host`, makes a
  player the lead and the one who led an aid: the new host does it when he takes a server over (`H.resume`). A guest
  cannot ask for it (`H.receive` drops it).
- **An accomplishment is everybody's.** Every line on the confession goes to everybody on the prize, wherever they are
  (`told`); until now only those near the place got it, and only the one who did it for the note, the map and the
  chest. The note decoded by one is decoded in everybody's notebook (`solve`, `st.solved`), and late joiners get it
  decoded; the map lined by one is lined for everybody (`st.lined`). Old saves work it out from what the team carries.

## When the host goes, somebody else hosts it (2026-12-11)

Ric: "It's suppose to offer for someone else to host the game" (and 2026-12-02: "pause it immediately for everyone and
then ask who wants to be host"). In `rules/multi.js` ("taking over") and `page/servers.js` (`handover`). Nothing changed in
the room service, so nothing needs deploying.

- **The world stops.** When a guest's connection to the host goes (and the crown is not already out), the guest's page
  stops playing (`M.role` is `"orphan"`; `advance` does nothing and actions are dropped) and a scrap says "The host is
  gone." with **Host it** and **Leave**, and how long is left: 30 s (`ORPHAN`).
- **The first to choose Host it hosts it.** He claims the next server's name (`next`: `c1x2y3` goes on as `c1x2y3-1`,
  then `-2`), which the room service gives to whoever claims it first, and hosts his own copy of the world from the
  step it had reached (`host(..., start)`), with the same title, prize and password. The old host leaves the world as a
  lost connection does, and the new host takes the lead of the prize he led (`H.resume` queues `prize` `host`): whoever
  hosts leads.
- **Everybody else comes back as who they were.** Each page still waiting watches the list for that name and joins it,
  saying which player it was (`hi`); the new host gives that player back, standing where he was (`expect`). A link that
  says nothing for 3 s (`HELLO`) comes in as a new player. Anybody not back within 60 s (`WAIT`) is counted gone.
- **Nobody in 30 s** and it is over, as it always was: back to the list, saying so.
- **Steps run on unbroken**, and an account keeps its proof under the first server's name (`line`), so a crown carried
  out after a change of host is still proven (rules/proof.js, `tools/check-claims.mjs`).
- **A guest knows whose world it is**: the host's player number comes with `you` (`G.host`).
- Also fixed with it: **leaving from up top** (`leave` on a player who is `out`) used to do nothing, so somebody who
  went before going down still looked present, still led the prize and still counted towards the Borrowed's half; he
  is now marked gone and the crown is told.

`test/multi.test.mjs` takes a host and three guests through it (one hosts, one comes back, one never does, a stranger
comes in new); it was also played through in three browser tabs against `kondrite/server/rooms.js`.

## The Borrowed takes nothing, and comes for half of you (2026-12-11)

Ric: "Make it so the borrowed can't take anything and has a max of 5 things writing in the notebook and a max of 8
things drawn on the map", and "make it so borrowed only latches onto 50% of the people logged in". All in `rules/mobs.js`.

- **He takes nothing.** The search snatch and the batteries lifted out of the pack are gone (and core.js's `snatch` with
  them). With the pack, map or notebook open, or going through something, he writes or draws every 8 to 20 s (`busy`)
  while he has lines and drawings left; in between, his other pranks (turning an arrow, chalking one, your light out) can
  still come, on their own clock of 90 to 200 s (`prank`). Ric kept it so (2026-12-16).
- **Five lines and eight drawings a game**, per player (`MOBS.borrowed.writes`, `draws`; `p.uneasy.wrote`, `drew`, saved
  with the player). Past them, the notebook and the map are left alone.
- **Half the server** (`latches`): one player alone always has him. Otherwise half, rounded down, are certain to, half,
  rounded down, never will, and with an odd number the one left over is an even chance. Two: one and one. Three: one
  certain, one never, one even. Four: two and two. Five: two certain, two never, one even. Who is which is a hash of the
  game and the player's number, ranked by counting (no dice spent, no sort). Everybody on the server counts, up top or
  down; a player whose connection went (`p.gone`, set by `goUp(p, "gone")`) does not, so a late joiner or somebody
  leaving can change who is which for visits still to come. It governs his five-minute arrival and his later
  visits alike (the director's until 2026-12-16, the gap's since). `MOBS.borrowed.half` off brings him to everybody, for tests.
- **A lead whose connection goes hands the lead on** (`crown.out` calls `off`): the first who aids takes it, until
  somebody takes the server over and leads it as its host ("Hosting is leading", below).
- **The areas you have been keep their names through a save**: `p.been` is a record, not an array, so the first-time
  notices no longer repeat after rejoining. An old save's array loads as an empty record.

## The red ones (2026-12-24)

Ric: "you hear laughs from a distance when you first go down. here and there. everyone who goes to the third floor gets
one. but there are hundreds down there. they go in groups so when one person gets one everyone gets one they can be hit
off and they will run a way for a bit." This replaces the lone red one of HORROR-2 (below). Numbers are `MOBS.red`, the
rules are the red ones' part of `rules/mobs.js`, and `test/reds.test.mjs` holds all of it. Floor 3 only, but for the last lines.

- **Laughing** far off, the first 6 to 14 s after you come down, then every 40 to 110 s; now and then a few run across the end of your light.
- **A visit** is everybody's on the floor at once: five minutes in, then 10 to 15 minutes after the last (`gap`). Each runs
  in and climbs on a back, and takes up to two things (`takes`; never chalk, papers, the crown, the third man's skull or
  the red candle). Left alone he goes, with a milk tooth in your pack for it. A visit never hurts.
- **You never see the one on your own back**, only hear him; everybody else does, and can hit him off you (Ric, 2026-12-24).
- **Hit off**: any swing of yours, bare hands too, while he is on you. He drops what he took, bolts, and is back in 1 to 2 minutes, twice
  at most. Your light on him on his way in sends him off the same way.
- **In your pack with none near** (Ric: "sometimes they will apear in your backpack even when they arent close to you"): three
  openings in ten, at least a minute apart, show the hand or the face (`peek`, `papers.redOne`).
- **None in the crypt** (Ric: "when you go into the kings crown they dont follow you in"): one on your back lets go at its door.
- **The way out** (Ric: "when you are 20m away from going up you can hear a bunch of them running at you"): once the crown is
  lifted, 20 to 30 come up behind you within 20 m of a way to floor 2. They run along the ground you walked (`trail`), so
  they are never in the stone, and their eyes shine back past the end of your light. 5 a hit, at most one every 1.1 s from the
  whole crowd, and they grab from the pack. One or two climb after you and claw for up to 90 s on floor 2, until hit off.
- **The hand's bug** (Ric: "the hand sliding has a bug"): cut-off fingertips hung outside the pack for half a second after it let go.
  It now goes under the rim once its tips are within 6 px of it, in the game and the preview alike.

## No director: the Crown's own monsters, from their own places (2026-12-16)

Ric: "removing the director might be the good choice because the borrowed and red one are suppose to be the scary
monsters in the kings crown with the skelitons and the burried man being the jumpscares and then there is a shovel guy
who never made sense to me and its almost like he isnt there". It came with a pivot, still being talked through: the
monsters are made for specific prizes (docs/CAST-AND-FEAR.md, "stories, not floors"). All in `rules/mobs.js`
(`tickDirector`, which now only does this); `test/director.test.mjs` holds it.

- **The Borrowed and the red one come by place and a fixed gap.** The first visit is the arrival, as before: five
  minutes into floor 2 for the Borrowed, five into floor 3 for the red one. After a visit ends, the next is 10 to 15
  minutes away (`gap`, `p.haunt`; Ric: "On a fixed gap"), while you are on that floor. The red one's small bare feet
  (or the giggle) still come a few seconds before him. No cap on visits: the Borrowed comes again after he has got you,
  the red one after his second.
- **The third man comes with the red candle** (Ric: "if you use the red candle you are haunted by him and if the
  candle goes out by running out then he jump scares you"). Light it and he is with you, any floor below the first: his
  shovel and his grunts (below), but since 2026-12-17 no prints of his own (Ric: "Turn off his live prints for now except
  for the ones the run at you before the scare"; `walk: false` in `MOBS.third`). They used to walk beside yours, a beat
  late, now and then going on ahead to wait, mostly towards the way down, and on floor 2 that led off the old trail to
  his body; the code is kept for when they come back. Put it out, run so it blows out, or let go of it, and he is gone,
  even in its last seconds: only a candle that burns out in your hand brings him (`p.redOut`; Ric: "dropping in the last
  2 sec shouldn't count as burning out"; it was anything under about 4 s left). Let it burn down in your hand and in its last 2.2 s his green prints
  come running at you out of the dark in front, glowing on their own (Ric, 2026-12-17: "you see the green footprints
  running at you"; `rush`), and reach you as it goes out. Then he is there: your light goes
  for 1.3 s, and there is wet earth in your pack (`thirdscare`, `thirdend`). The first
  time, his full-screen close-up comes with it (Ric: "we will need a full screen draw up for him"): close-up 55 in
  `docs/mockups/catacombs/characters.html`, the earth-faced gravedigger under a slouch hat, his mouth packed with earth,
  his shovel raised, drawn 2026-12-16 and waiting on Ric's look; after that the dark and the earth. His shovel's scrape on the
  stone is gone (Ric, 2026-12-17: "Remove scrape sound"). No more
  digging in the wall, no signs on his ground, no ending on a timer.
- **The red candle burns 4 minutes** (Ric, 2026-12-17: "Bump the red candle to 4 min now since it blocks you", the mound
  costing a detour; `RULES.redBurn` 300, so the chest's 0.8 lasts 240 s). It was 3 minutes (2026-12-16), and 12 before that.
- **The wisp and the Court of Miracles are switched off** (Ric: "Switch both off"; `MOBS.wisp.off`, `MOBS.court.off`),
  kept for another prize's story; the group events (one set too many, the lookout) went with the director. The Cata
  Guide drops their pages, as for anybody switched off.
- **The Borrowed's lines** (Ric): "I'm behind you" instead of "I got you", and his note says it; "Don't go in there",
  whispered right as you step in through the Rue d'Enfer plaque to the gravediggers' way with him on you, once a visit:
  his steps run up behind you from 6 m off to its mouth, about 1.3 s, and stop there, and the words are at your ear (Ric:
  "do it right as you walk in. its the runnup sounds with the dont go in there"; it was the crypt until 2026-12-17, Ric:
  "It wasn't suppose to be the crypt. It's suppose to be the one with the chest. The rue room"). **He never goes in
  there** (Ric: "he doesnt follow them in there right?"): while you are in it his visit waits outside, its clock stopped,
  and if he was over the threshold behind you he is put back just outside the plaque; "Don't leave me", yelled from
  about 22 m off, not coming, as you start up or down any way off floor 2 (since 2026-12-24; it was within 12 m of one, so
  coming back up set it off and leaving did not)
  (`borrowedcall`; Ric, 2026-12-17: "This needs to be any exit", "He stays on floor 2"). Three takes of each
  were made the same day (docs/AI-SOUND-BRIEF.md, batch K; `borrowed-behind`, `borrowed-crypt`, `borrowed-leave`) and
  play at random; "I got you" (`borrowed-got`) stays only in the listening room.
- What the section below calls the director's pacing (quiet, build, intensity, signs, send-aways, `test/director.mjs`)
  is gone. Its dice (`die`) and `p.director`, as a record of endings, stay.

## HORROR-2: a director for each player, the third man and the Court (2026-12-06; the director, the Court and the wisp gone 2026-12-16, above)

Ric: "horror 2 in catacombs needs to be started and completed please". Everything in docs/HORROR-2.md, the third pass
winning where the passes differ. Its "As built" says what was measured and what is still open. The rules are in
`rules/mobs.js` (`tickDirector`, `tickThird`, `tickSlumps`, `tickCourt`, `tickGroups`), the numbers in `MOBS.director`,
`MOBS.third` and `MOBS.court`, each marked as Ric's, from a study, or chosen.

- **Each player has a director** (`p.director`, saved with the player). It goes quiet for 2 to 4 minutes after anything
  happens to you (Ric's numbers), then builds, and while it builds something may start: a chance every second, never a
  countdown (apart from the first arrivals below), more likely in the dark, hurt, or after a long wait, and much less likely with friends near (x0.45 for
  each within 15 m). Ordinary random starts are at least 8 minutes apart. It sends away whatever keeps you at the top for 24
  s, and lets the wisp and the red one stay at most 3 minutes. The Borrowed is never sent away: he is waited out. It
  replaced the slow clock for the wisp, the red one and the Borrowed. Its dice are hashes of the time and the player,
  so it never spends the world's. A test hold (`p.uneasy = { due: Infinity }`) still switches it off.
- **Five-minute first arrivals** (2026-12-07, Ric: "5 minutes into floor 2 you get the borrowed", "floor 3 5 min in you get the red one"). Each player's first five continuous minutes on floor 2 bring the Borrowed; their first five on floor 3 bring the red one. Their first visit cannot be picked randomly beforehand. Leaving a floor before five minutes resets its clock; once its arrival has happened, returning or dying never repeats that introduction in the same game. Later visits used the ordinary director and the monsters' existing limits; since 2026-12-16 they come on a fixed gap ("No director", above).
  `p.floorIntro` holds the current floor, arrival time and completed introductions, saved with the player, so joining late and loading a save preserve your own countdown. Old saves without it start the clock when first stepped by this version. The ordinary sign comes during the last six seconds where one is needed; if the passage has no room for placement, it retries instead of putting anybody in rock. These harmless first arrivals bypass the director's quiet, company and eight-minute spacing, and the red one arriving on floor 3 never sends away a Borrowed who followed you there. `test/arrivals.test.mjs` checks the boundary and saved-world parity.
- **Signs, then a start.** On the third man's ground (the plaque on floor 2) a shovel is heard far off through the rock;
  on the Court's (the galleries round the bone door on floor 3) begging, far down a gallery behind you. Signs are
  everybody's: anybody near hears them. About half lead to nothing. On a monster's ground every start comes a few
  seconds after a sign, and sometimes it is the wrong one: a shovel, and the Borrowed comes.
- **The third man** (`third`): the third gravedigger, never seen. While you move, digging in the wall beside you that
  stops a beat after you stop. Under the red candle the digging stops, and fresh green prints come beside yours a beat
  late; now and then they go on ahead a few metres and wait, mostly toward the way down, not always (Ric: "sometimes
  wrong"). His ending, the candle still lit: two
  prints toes to your toes, then one behind you, facing your back, and a handful of wet earth in your pack. He never
  hurts anybody. Only you see his prints.
- **The Court of Miracles** (`court`): slumped figures among the bones round the crypt, everybody's, placed a 6 m
  square at a time as somebody comes near (never by digging the floor for them). When they come for you, one stands and
  a crutch falls; they come on only while your light is off them, and a tin cup rattles nearer while it is. Close all
  round you, your light dies, the begging is at your ear, one small blow lands (12, never the last of you: Ric, "One
  small blow"), and when the light is back they are slumped where they were and a sou is in your pack. Only you see
  them stand. Not after the crown is taken.
- **Each visit is different**: one or two changes from that monster's list, never the same set twice in a game, and the
  digging moves to the side you turned to last time; the Court's first to stand is where you held your light last time.
- **Twice a game each**, counting only endings reached.
- **Two things happen only to a group** of two or more together in Build, once a game per server: *One set too many*
  (under the red candle, one more set of green prints than there are of you, a beat behind, then on ahead alone), and
  *the lookout* (the Court obeys anybody's light, so one of you has to hold it on them).
- **With the sound at zero** a sign is seen instead (P4): grit trickling from the wall for the shovel, coins on the floor
  for the begging or the cup. The page draws these; the world never knows.
- **`?director`** keeps a record of your own director in the page (`catacombsDirector` in the console), for reading
  after a game. Never in the rules, never saved. Since the director went (2026-12-16) it only ever reads "quiet".
- **The sounds** are AI-SOUND-BRIEF.md's batch I, generated (credits in `sounds/CREDITS.md`). The signs are placed by
  distance like any sound; what haunts you plays only for you.

- **The wisp and the red one, remade** (2b, built 2026-12-06; docs/HORROR-2.md's last section). *How the red one behaves was
  replaced on 2026-12-24 ("The red ones", above); his hand and face in the pack are still these.* Each comes after a sign
  of its own, shared: a flashlight clicked on ahead, or small bare feet behind (sometimes a giggle cut short).
  *The wisp* is a beam drawn as a player's, seen only by you, walking when you walk and away from you and your friends;
  its footsteps are your own step sound at the same instant (`sounds.js`, "step"). Follow it 45 s and it turns its light
  on you, goes dark, and your steps come at you in the dark even as you walk away; alone, it then stands round the next
  corner with its back to you, turns (no face, close-up 27), and the screen goes white (`#white`). Your own footprints go
  away from you where you never walked. No reward. *The red one* waits behind you until you read, look at the map or
  the pack, or search; then your pack is unzipped behind you (rummaged, on his second visit). Open the pack while he is
  there and he is already in it, as in Ric's preview (`papers.redOne`, `docs/RED-ONE-HANDOFF.md`): his hand curled over
  the rim at one of four edges, knuckles pulling the seam, or on the second visit his face peeking round the left or
  right edge, eyes glowing brighter the dimmer your light. He stays until your light finds him (65% over the face, 53%
  inside the rim for the hand), then the face slips away in 278 ms with a giggle, or the hand lets go and tucks under
  the rim over 1.77 s with a scrape. Still holds him until noticed, then cuts; Off plays only the sound.
  He takes one small thing you are not using (`MOBS.red.takes`: a bone, a can, a bottle, a sou or wet earth; never your
  chalk since 2026-12-16, Ric: "Stop taking chalk"), sets it down in the way ahead with his prints facing
  it, leaves a ring of prints round you and a milk tooth in your pack; the second time he is crouched at your feet, and
  your light on him is the only time he is seen before he bolts. Both: twice a game, never hurt you; the red one can't
  be hit. The sprites are `draw/red-face.png` and `draw/red-hand-poses.png` (the preview's); the game's pack with them
  in it can be tried in `docs/mockups/catacombs/red-one.html`. Sounds: batch J (`red-breath` was refused by
  ElevenLabs and is not made), and the preview's two edits, `red-face-gone` and `red-hand-gone`.
- **The scare clock under the director** (1d): nothing of the four comes while a private haunting is on you, and when a
  visitor goes the director goes quiet. The threat drone also reads the director's intensity (at most the low layer).

`node test/director.test.mjs` holds what replaced it (above). `test/director.mjs`, the measurement, was deleted with it.

## Stamina, dying, and the eraser (2026-12-03)

- **Stamina** (Ric: "add in stamina please", then "[2] sec to start refuling and 12 sec to fully come back", "if it has
  grey in it you can use the stamina", and "5 sec stamina"): five seconds of sprint from full. Only sprinting spends it (`p.wind`, `RULES.wind`,
  `windBack`, `windWait`); there is no lockout, so whatever has come back can be run on at once, and over its last 15% a
  sprint slows toward a walk. The cataphiles' 85% reads `topSpeed`, which follows it, so you can still always get away.
  It shows as a **small grey bar over your own head** while it is not full (Ric: "the stamana bar should be above your
  head. small grey bar"), and nothing else shows it: the breathing that went in with it came out the same day (Ric:
  "remove the breathing"). Ric first chose 15 s / 20 s with breathing only; his later numbers and the bar replace that. `test/walk.test.mjs` holds it.
- **Dying lets everything go** (Ric: "if you die the mare should not follow you anymore when you die any deamons chasing
  you reset and the timers as well"). `mobs.forget(p)` runs at the end of the step he dies in (never in the middle of a
  monster's loop): the Mare and her pieces, the demon, cataphiles, hooded men, the washerwoman, acolytes, the Ankou, the
  operator, the red ones, wisps, the Borrowed, the buried man, the swallower and the wax man all let him go; poison and
  unease end; the scare clock starts over. What a friend has going is left alone. Going in again calls it too.
  `test/monsters.test.mjs` holds it.
- **The death screen says what did it** (2026-12-05, Ric: "make it say something else like relatable to catacombs and
  say something that will let you know what you died by"). It was *It had you.* for everything. Now the heading is
  *You join the six million.*, the ossuary's own number, and under it one plain line naming what killed you: *The
  washerwoman held you under.*, *The Ankou cut you down.*, *A hooded man shot you.*, a player by his name. `hurt` in
  `core.js` takes a fourth argument, `by`, one word per thing that can kill, and puts it on the `killed` event only:
  it is never saved and nothing in the rules reads it, so saves and lockstep are untouched. The words are `KILLED` in
  `page/play.js`; with nothing named it says *Something down here had you.* **Anything new that can kill passes its own
  `by` and gets a line in `KILLED`**: `test/page.test.mjs` reads every `hurt` and `blow` in the rules and fails on one
  that names nothing or a name with no words.
- **The next descent starts with a clear screen** (2026-12-07, Ric reported blood staying through respawn).
  The renderer clears its blood and the last overlay frame at the surface and on entry. A fatal hit closes the map
  and pack, and the outfit preview always draws its own standing figure, so going back to change clothes cannot
  inherit the map or rummaging pose from the last life.
- **The dead leave what they carried where they fell** (Ric, 2026-12-05: "make it so the flashlight is an item so when
  someone diees they can go loot their stuff and take the flashlight from them"). `leaveAll` in `rules/core.js` lays
  everything in his pack on the floor where he dies, his flashlight with it, switched off with what its batteries had
  left; he keeps only his own papers (`RULES.kept`), the crown's things having gone down already in `crown.died`, the
  weapon in `drop`. Anybody may pick them up, himself included once he has gone in again. Going in, he is given a new
  flashlight, a kit, chalk, three sets of batteries and 25 matches (`restock`). Since 2026-12-06 that is the only
  time anything is topped up besides joining: going up to the surface and back keeps the pack as it was and refills
  nothing, and a death on the first floor drops nothing and keeps the pack, so neither can duplicate gear. Since
  2026-12-25 that is true of him as well (`goDown`): the flashlight has the charge it had, and alive he is as hurt and
  bleeding as when he left (both used to come back full). Only the dead start whole. Cut off while changing batteries (up,
  dead, or away), the new set goes back in his pack (`unswap`); a save starts the change again. Things on the floor that had
  no drawing now have one (`DROPS` in `draw/person2d.js`: the flashlight, headlamp, batteries, candle, matches,
  lantern, oil and rounds), so a body's things can be seen.
- **A flashlight is a thing you carry** (same day). His own is still kept on him (`charge`, `lamp`, `torchless`), and
  the pack shows it in a place of its own, top left beside the map, outside the twelve, as the weapon has its loop. It
  says whether it is in his hand, and drops down Use · Drop · Inspect: Use takes it back into his hand, or
  switches it when it is there already; Drop puts it on the floor. Another flashlight, picked up off the floor, goes
  into the pack as a thing of its own (one place); Use on it swaps it into his hand switched on, and his own goes into
  the pack switched off. Picked up with no flashlight of his own, it goes straight into his hand, as before.
- **Every beam has its own switch** (Ric, same day: "make it so the flashlights dont drain when clicked off. and they
  should drain when in the backpack"). `p.lamp` is his flashlight's switch, and a headlamp's or another flashlight's is
  `on`, on the thing. **Since 2026-12-24 a beam in the pack is off** and keeps its batteries (Ric: "flahslight should turn
  off if its put in ur pack"), in place of the draining half of that. Lighting a candle or the lantern, or putting the
  headlamp on, puts the flashlight in the pack; back in his hand, or when the candle burns out, it is as he had it, on or
  off. The flashlight also runs down now while it is held low to go side on or crawl, since
  it is switched on. `test/walk.test.mjs`, "every beam its own switch".
- **The sketchbook's eraser rubs out again**: each stroke sets its own ink (the eraser draws with `destination-out`), a
  line that had been lost, so every stroke drew in pencil.
- **Your own name is never over your head** (Ric: "you dont neerd ur name on your head"); the check is by id as well.

The game page loads `assets/visit.js` for the site’s visitor counter.
