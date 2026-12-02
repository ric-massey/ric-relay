# Catacombs

A game being built. Your brother went into the Paris catacombs and you go in after him. What is
here: one sheet of the real tunnels, life size, inside a quarry of four floors and about 100 km of
tunnel, with things standing in its rooms, writing on its walls, weapons lying in it, something in the
part that is not mapped, and an end at the bottom. Recorded sound for the playable cast and actions, no story yet:
single-player and player-hosted multiplayer use the same rules (see Playing together). Ric is particular about this
one: **ask before making**, and his word on 2026-11-30 was "focus on polish not on adding new features
except the ones i said".

**What is left to do, and the bugs not fixed yet: [TODO.md](TODO.md)** (2026-12-02).

**A change of direction is being talked through: [DIRECTION.md](DIRECTION.md)** (2026-12-01). It covers two
games (lead your brother out; a vault run), one fixed map that can be learned, distinct kinds of place on floor 2,
maps that are found, and keeping what you bring out. Nothing in it is built yet.

Unlisted: no room card, not in `PROJECTS`, not in the search, the sitemap or `latest.js`. Typing `catacombs` in the terminal (or the front door's prompt) opens it (Ric, 2026-12-01: "Make it so you type catacombs and it pops up"); it is in `COMMANDS` and `EASTER_EGGS.md`, not `help`.

The audio backlog is [SOUND-CHECKLIST.md](SOUND-CHECKLIST.md), covering actions,
surfaces, each character's footsteps, attacks and voice, the Choir's praying, doors,
lights and the full designed cast. Ric initially said "Don't make the sounds yet";
on 2026-12-01 he authorized implementation: "Start implementing the sound please in catacombs".

Ric subsequently authorized downloads (2026-12-01: "Download all of them please").
[sound-sources/README.md](sound-sources/README.md) indexes the local candidates and
[sound-sources/manifest.json](sound-sources/manifest.json) records sources, creators,
licenses, cue mappings, download versions, sizes and checksums.
All 184 currently assigned sources/packs are downloaded (229.4 MiB), including the
90-clip female voice pack; file checksums, audio structure and archive CRCs passed.
`sound-sources/download.py` resumes downloads from current checklist assignments;
`sound-sources/files/` is gitignored audition material. Freesound files are public
HQ MP3 previews and BigSoundBank files are public player MP3s; neither is the
original uploaded WAV/AIFF/FLAC. Commons recordings and the OpenGameArt voice-pack
ZIP are original downloads. Nine retired references are excluded. Files are not
all shipped: only the selected first-pass cuts are wired into `sounds.js` and committed
in `sounds/`. The remaining candidates stay local, for later selection.

Source research now lives **beside each matching item in that checklist** (Ric,
2026-12-01: "getting the links putting them next to the item they are covering").
It includes 190 checked download sources/packs: 180 CC0, six CC-BY 3.0,
one each CC-BY-SA 3.0, CC-BY-SA 4.0 and CC-BY-NC 4.0, and one performer-dedicated public-domain chant, including a bell candidate for entering
the final hall. A second pass at the unfinished items
added 24 sources and improved 49 entries, including sung plainsong, a full choir,
French voice material, warnings, female attack takes and more specific object and
movement recordings. Direct matches, incomplete references, playback rules and
open voice decisions stay distinguished. Earlier references retired by Ric's later
decisions remain marked as unassigned in the source index. These are
description-and-license-checked candidates; most still await selection and implementation.

Ric settled the former 13 unresolved entries on 2026-12-01: cataphiles mostly ignore
you, so no planned conversation, gossip or spoken directions; La Voisin is silent
with text; the White Lady's dialogue is text; the operator asks in text and the
player types the number. Named caller dialogue and its French/reset variations
belong to one deferred puzzle branch that may be omitted. The man reading whispers
words you cannot understand (Ric, 2026-12-01: "he is whispering words you can't
understand"); this replaces the earlier nine-word passage and needs no written
line. His whisper stops when somebody enters and he looks up. The checklist links
a CC0 gibberish/whisper recording for later audition. The ending gets a bell on
entering the final hall, no sound for finding the pack/light, silence during the
ending, and music when leaving, with that music undecided. These later decisions
override older voice/dialogue suggestions on the character cards. They are
recorded direction; the first sound pass below implements none of that deferred dialogue or ending music.

[SOUND-SOURCES-BATCH-1.md](SOUND-SOURCES-BATCH-1.md) keeps the earlier 18 CC0 recording
candidates for the first audio step: footsteps, water, clothing and movement,
including ladders. Ric requested source research later on 2026-12-01; the file has
original download links, individual license checks, proposed uses and remaining
gaps. The first implementation below draws from those movement sources.

## Recorded sound, first pass (2026-12-01)

This records the first 48-clip pass. The second pass below is the current playback.

Ric: "Start implementing the sound please in catacombs". `sounds.js` now plays 48
short, local recording cuts: walking/running on stone, dust, mud and water; quieter
walking for careful steps and squeezes; iron rung contacts during climbing; pack
opening/closing; cloth on squeeze/crawl transitions; flashlight clicks, matches,
extinguishing a flame, opening/closing the battery compartment; and bottles, tins
and bones landing. These follow actual rule events, with no changes to movement,
enemy hearing, resources or the world's seeded dice. Crawling does not play boots.
The first pass used gravel for dust; the cleanup below replaces it. Concrete uses the stone set. Dedicated
careful performances, wet-sole layers, crawling, creature sounds, ambience, room
acoustics and ending music remain on the checklist.

The Settings sound slider is saved in this browser; zero mutes immediately. A
gesture unlocks one Web Audio context and warms the short clips. Voices are capped
at 32, variants rotate, distance reduces volume, other floors are silent, and world
sounds pan left/right with the fixed top-down camera. Pending downloads cannot
replay old footsteps or survive leaving. Menus and the pack keep the live world's
audio; the surface, death, ending and hidden tabs stop it. Native Audio provides
the `file://` fallback (without stereo panning); the game also works without audio
support or with a failed clip. Use a local server for full Web Audio playback.

`sounds/CREDITS.md` credits the 15 CC0 source recordings. `sounds/edits.json`
records exact cuts, level changes and output checksums. They are cut from the
downloaded public HQ MP3 previews, **not original WAV/FLAC masters**. The builder
`python projects/catacombs/build-sounds.py --ffmpeg /path/to/ffmpeg` is an offline
asset tool using Python's standard library and FFmpeg; the game needs no build or
dependencies. The committed WAVs are mono 22.05 kHz PCM, about 1.5 MiB total.
The cuts and mix are a first pass for Ric to review in play, not a final listening approval.

`node projects/catacombs/test/sounds.test.mjs` checks the real clip manifest and
checksums, surface/pace routing, private cues, floors, distance, voice bounds,
loop cleanup, mute, decode cancellation and successful/failed rule actions. It runs
in `.github/checks.mjs` alongside the existing page and walk tests.

## The audible cast and world (2026-12-01)

Ric: "go for it", after the remaining creature footsteps, attacks, voices, ambience,
doors and music were identified. The game now uses **221 recordings from 100
sources**, about 36.7 MiB: mono PCM WAV effects and stereo MP3 songs. Sources include
CC0, public domain, CC-BY 3.0, CC-BY-SA 3.0/4.0 and the Stop warning
(CC-BY-NC 4.0, noncommercial use). Preserve each recording's terms and attribution
in the sound credits. `sounds/catalogue.js` is generated from
`build-sounds.py`; do not edit the file list by hand. `sounds/edits.json` records
source times, level, reversal, rate changes, loop seams and output checksums.

`sound-scene.js` reads actors' existing positions, gait and phases. It never starts
an encounter, writes an actor, calls the lazy district initializer `mobs.seat()`, or
spends the world's dice. Hearing it and not hearing it leave byte-identical saves
and multiplayer fingerprints. Footsteps follow actual travelled distance, with
different recordings for the thing, buried man, Seven, wall dead, acolytes, hooded
men, demon, Ankou, operator and red one. The Borrowed is private to its target;
the washerwoman swims and the White Lady has no invented boot sounds.

The timing that matters:

- The wax man's music box plays only to his target while looking away. The reader
  whispers unintelligibly until he looks up. Cataphiles have movement and a frightened
  shout, without the retired conversation/gossip/directions.
- The Ankou's cart and fiddle stop during the half-second pause before his turn.
  Other layers are reduced nearby to leave that warning readable.
- The priest sings normally during mass and backward while the demon is called.
  The hooded ritual chants only while its existing timed cross is active.
- The Choir sings outside, stops on entry, shuts its wooden door, prays in seven
  overlapping layers, laughs in the red interval and cuts to the prescribed silence.
  Both black intervals are unfilled; the final close-up follows the four-second silence.
- The closed-mouth hum warning uses the same three notes, on simulation seconds
  zero, one and two, growing nearer. Battery changes stop the notes; rescue cancels
  them. Other layers duck while the warning sounds. Nobody else hears it.
- Operator bells, receiver/crank/connection, filtered breathing, board ticks, boots,
  cable and dragging follow the actual phones and operator. Named caller dialogue
  remains deferred.
- Quiet room tone, sparse individual drops, creature water movement and shaft air leave room for silence.
  Entering the final hall rings its bell once; other sound there is suppressed.
  Exit music remains unassigned while its style/track is undecided.

There is also first aid, chalk, searching by container material, pickups, combat,
pouring oil, lantern handling, paper folding/turning/tearing and pencil strokes.
Notebook keystrokes do not acquire a typewriter sound. Static scenery doors and
props without interactions do not acquire invented opening events.

Spatial events are audible to nearby players on the same floor, including broadcasts
without a `who` field. Private warnings stay private. Web Audio applies left/right
position and low-pass muffling through stone; file playback retains distance and
floor checks without those filters. Longer songs and ambience decode near the
encounter; the initial gesture warms short actions and critical warnings. Voices
remain bounded at 32, with critical warnings protected from ordinary foley.
Death/attack tails can finish; the surface, hidden tab and ending stop playback.
Close-up sound follows the encounter even with its picture set to Off.

Ric's feedback on 2026-12-01: "the players sprinting feet noises are ok but too loud"
and "make it so it proximity sounds if ti isnt already". Player sprint footfalls now
use half their previous playback gain on every surface, for both the local player
and other players. Walking, creature balance and enemy hearing are unchanged.
Proximity was already active: volume fades to zero at each cue's range (20 m for
player sprints, 11 m for walking), with other floors silent. Active sounds follow
listener movement; moving loops also use their current distance and stereo position
when decoding finishes, rather than their old loading position.

Player-footstep cleanup (2026-12-01): Ric reported a sprint "squeak", gravel like
"minecraft breaking a box", and extra "air" around another contact. Dust now uses
S045's fine dirty-ground contacts instead of coarse gravel, water uses selected
S133 shoe splashes instead of the outdoor take, and all 32 player clips have tighter
lead-ins and tails. These keep their recorded pitch; sprint cadence comes from
movement, including where walking recordings supply the contacts. The quieter
sprint gain and proximity above remain unchanged. The asset tests require prompt,
short contacts and preserve these replacement sources. Listening approval remains Ric's.

To recut only selected cues offline, use
`python projects/catacombs/build-sounds.py --ffmpeg /path/to/ffmpeg --only stone-walk stone-run`.
Other recordings stay intact; the complete catalogue, edit record and credits regenerate.

Ric then asked "quieter footsteps please" (2026-12-01). All player footsteps now
play at half the level of the mix above: walking, sprinting, careful steps and
squeezes, locally and for other players. Sprint keeps its existing reduction relative
to walking. Proximity, creature levels and enemy hearing stay unchanged.

On 2026-12-02 Ric reported an intermittent "weird gummy sound", mostly near water
or mud, then clarified that a water drop is fine but "the drips are just too fast"
and "it plays every 2 sec". The initial S050 replacement was one 0.30-second contact. Ric then selected the
last [Ambient Water Drips](https://opengameart.org/content/ambient-water-drips) file,
Blender Foundation's `amb_waterdrip_4.flac` (S180, CC-BY 3.0), now a 1.34-second cut. It never loops: individual
drops play 25–35 simulation seconds apart on water/floor-2 mud and 60–90 seconds
apart on dry ground. Quiet room tone, footfalls and creature water cues continue.
The sound test checks the gaps, no repeated-frame/catch-up bursts, and the selected
recorded clip. This remains a listening revision for Ric to review in play.

Ric also chose [Footsteps by spookymodem](https://opengameart.org/content/footsteps)
on 2026-12-02 over the "thick loud thud". Dust walking and sprinting use
isolated contacts from that WAV. On stone it did not work: Ric, the same day, "footsteps on
the stone is the most annoying sound ever doesnt sound like footsteps at all". So stone
walking is now six single boot steps on concrete from sturmankin's `concrete_17a_boots_walk`
(S036, CC0) and sprinting six from Joseph Sardin's *Fast Steps on Concrete* (S037, CC0),
each chosen for silence before the heel and a short tail, played at random with no
immediate repeat and no rare crunch. The old thud (S110/S109) is not back. The initial ordered pattern was superseded by
his later randomization request below. Water/mud keep their own recordings. The quieter human gait mix and proximity remain. The source is CC-BY 3.0;
`sounds/CREDITS.md` records its creator, license and editing changes.

Ric selected AntumDeluge's [Zipper](https://opengameart.org/content/zipper) for the
backpack and OwlishMedia's [202 More Sound Effects](https://opengameart.org/content/202-more-sound-effects)
for cloth/chest sounds (2026-12-02; both CC0). Opening uses the zipper; closing is its literal PCM reversal.
Cloth actions use random cuts from `Cloth_04.wav` / `Cloth_05.wav` and the selected
Inventory Sound Effects cloth/leather recordings.
The pack's door/key members are only numbered; its 51 door/key and seven cloth
recordings are audition candidates until Ric identifies the chest replacement.

**[The listening room](sounds/listen.html)** is Ric's requested equivalent of
KONDRITE's sound page (2026-12-02). It lists every game cue and individual clip,
with game-mix playback using `sounds.js`, twelve-contact footstep previews, raw
clip buttons, search/group filters, a separate listening volume and stop-all.
Long game loops stop after eight seconds. All seven prayers have a simultaneous
scene-mix button. It also lists 64 candidates (58 door/cloth and six inventory),
clearly separated from game cues. Notes/ratings stay in `catacombs:listen:v1`
local storage until copied; nothing is sent. Sources, creators and licenses link
from each row. It works served and via `file://`, where the game engine uses its
native Audio fallback. Settings links to it in a new tab; it stays unlisted and
`noindex`. `sounds/library.js` and `sounds/candidates/edits.json` are generated by
`build-sounds.py`, alongside the catalogue and credits; do not hand edit them.

Ric then supplied six OpenGameArt music pages (2026-12-02), including both Dark
Cavern versions, and set the rule: "no song is okay silence can be good", songs
"a bit at random", assigned to "floors not to specific areas". Seven full tracks
now play quietly, chosen only from the current floor's pool:

| Floor | Possible songs |
| --- | --- |
| 1 | Dark Cavern 1, Dark Cavern 2, Crypt |
| 2 | Horror Atmosphere, Dark Cavern 1, Dark Cavern 2, Ancient Caverns |
| 3 | Scary Ambient Wind, Ancient Caverns |
| 4 | Horror Atmosphere, Scary Ambient Wind, Braindead, Crypt |

The first song waits 30–90 simulation seconds; completed songs leave 60–180 seconds
of silence. Eight-second fades and gain `.055` keep them under actions/warnings.
The next choice avoids an immediate repeat. These are initial timing/mix choices.
Playback randomness is local to audio, never the world's seeded dice. Changing
floors, dying, surfacing, or prescribed hall/Choir silence cancels the song; a fresh
gap follows. The floor songs do not choose by room, coordinates or encounter.
Long tracks stream through native Audio, retaining the game's mute/duck/floor
checks, instead of keeping minutes of stereo PCM decoded in Web Audio. The booth's
Music filter lists the seven floor tracks and the title track; Clip 1 plays a full song with a seek bar.
The catalogued floor pools and durations are generated from `TRACKS` in
`build-sounds.py`. Rebuild one with `--only music-crypt`, for example. Kim Lightyear's
Braindead and its MP3 conversion are CC-BY-SA 3.0; the credits list every creator,
license, changes and Alexandr Zhelanov's requested artist link. Ending music remains
undecided; the final hall keeps its prescribed silence.

## The music, levelled (2026-12-02)

Ric asked whether the music was right. The songs were the right files, credited and on
the right floors, but at one playback gain they came out up to 6 dB apart (Ancient
Caverns about twice as loud as Scary Ambient Wind), both Dark Cavern originals peak
2.5 dB over full scale, Horror Atmosphere ran 20 LU from quiet to loud so its quiet half
vanished at the game's level, and the title ended on 2.3 s of silence, which was a gap
every time the menu music looped. Ric: "Fix em".

So `MUSIC_FILTERS` in `build-sounds.py` gives each floor song a fixed gain, measured with
ffmpeg's `ebur128`, to about -18 LUFS (all seven now within 0.1 LU), then a limiter
1.5 dB under full scale (true peaks now -1.9 dB or lower). Horror Atmosphere is gently
compressed first (2.5:1 under -34 dB; range 20 to 11 LU, like the Dark Caverns). The
playback gain rose from `.045` to `.055` so the songs sit about as loud on average as
before. The title is cut at 285.45 s. No song's pitch, tempo or notes changed. To
re-measure: `ffmpeg -i <file> -af ebur128=peak=true -f null -`.

## The unpicked clips, re-cut (2026-12-02)

Ric: the sounds he had hand-picked were fine, but "the ones i didnt feel off". Measured,
most of those were cut at round-number source times (2 s, 4 s, 6 s …) rather than at
the sound: some began a quarter of a second to three seconds before it (the priest's
bell, the trunk, the growls, the crank), some held only near-silence that the level
step then raised twelve times into hiss (a thing step, an Ankou step, a pencil stroke),
and some stopped in the middle of the sound with a 25 ms chop. Forty-nine cues were
re-cut from the same recordings: each now starts about 10 ms before a detected onset and
ends in its decay, with a fade-out of natural length per cue (`FADE_OUT` in
`build-sounds.py`, recorded as `fade_out` in `sounds/edits.json`). Footstep cues gained
takes where the recording had good ones (217 clips, up from 197). `stone-grind` and
`crawl-drag` are played as loops by the scene and now have loop seams. `bone-step` uses
the bones-on-bones clatter (S016) instead of a near-silent slice of a fall. No
recording was swapped for a new one and nothing Ric picked (S170 onward) changed.
`test/sounds.test.mjs` fails if a re-cut clip starts more than 80 ms before its sound
or holds boosted noise rather than the event. This was measured, not heard: the
choice of recordings is still Claude's, and Ric's ear decides which to replace next.

## Listening revisions (2026-12-02)

Ric asked to randomize mud and stone rather than cycle in order, keep dust running
consistent, and use the same drag when crawling and squeezing. All variant selection
now uses audio-local weighted randomness. Sets of three or more avoid an immediate
repeat; two-take sets allow up to two repeats so they do not become a forced A/B
cycle. Stone has six even boot steps since 2026-12-02 (see above); dust walking
keeps an uncommon final crunch (weight .15 against 1 each). Dust running
uses one contact. Footfalls still follow distance travelled at recorded pitch,
with the quieter player mix and proximity. Crawling and squeezing share `crawl-drag`
only while moving; neither adds ordinary boots or a second transition rustle.

The voiced hall bell is replaced by RP1312's cleaned single strike (S187). Chalk
uses both sinny takes (S181/182). Eldritch Grim's The Messy Feast (S183) fits the
swallower's mouth closing. Cloth, leather, metal pickups and door variants also
choose randomly; the six Inventory Sound Effects recordings (S185) are on the
listening page, with cloth/leather/metal used in game. Coin/trade remain audition
choices rather than invented actions.

Page Flips by Wandering Door Games (S184) supplies eight page turns, four folding
variants and book handling. The map emits folds at .20/.50/.80/1.18 seconds of its
visual unfolding clock, cancels remaining beats when shut, and emits one immediate
rustle for reduced motion. Notebook/sketchbook opening and closing start their
sound on the same frame as the lift/down animation; turning a page sounds when
the visible page changes. Backpack zip sounds now come directly from its lift/down
hooks. Opening-page clips warm first to avoid arriving after the animation. These
private UI cues also work on the entry map above ground. The trimmed Page Flips
edits remain CC-BY-SA 4.0 and retain the artist's requested credit and link.

HaelDB's human yells replace the cataphile moan and supply a lowered, echoed Choir
scream. The demon attack uses a longer lowered AlienGrowl excerpt. Prayer cuts now
contain active speech, sped up 1.4 times, with all seven looping together at the
same entry time; the breathing-only baptizing excerpt is retired. The prescribed
Choir blackouts still cut every layer. Phone connection uses three actual switch
clicks at higher playback gain. Gunshot is one isolated .65-second round, not a
burst; this adds no new gun/ammunition rules.

The hooded warning now uses Robinhood76's recorded male Stop, at recorded pitch
with only low-cut EQ. **The exact whisper-yell delivery remains provisional**;
Ric could not find a preferred take. Source and edit are **CC-BY-NC 4.0**, suitable
for this noncommercial personal game; preserve the credit and restriction.

Ric chose Insydnis's [Spelunker's Anthem (Cave Theme)](https://opengameart.org/content/spelunkers-anthem-cave-theme)
(S186, CC-BY 3.0) for the title. It starts only after a sound-enabled click/key,
loops through title/menu/entry selection, and stops on entering play. Mute and
hidden tabs stop it too. Like floor songs, it streams without decoding minutes of
PCM; it is outside all floor pools. The offline conversion uses gain .65 for
headroom; playback gain is .16. It does not replace the undecided exit music.

These are playable arrangements for review, not final casting approval. The choir
recording is a mixed ensemble; seven prayer layers use different offsets of three
performances, rather than seven separately cast female voices. The hum motif changes
the rate of one real humming take. The wax box, harpsichord and fiddle use provisional
recording excerpts. Dedicated careful/concrete takes, exact material contact layers,
future sound-only encounters, unimplemented interactions and final music/casting
choices remain honestly unchecked in `SOUND-CHECKLIST.md`.

## What Ric has settled (2026-11-30)

- **2D first, 3D after, one game.** 2D is straight top down and is what a phone gets; on a computer
  you will choose 2D or first person. So `core.js` (the rules) draws nothing and knows metres, and
  each view only reads it. Don't put a rule in a view.
- **Directed sight**: "you cant see super well except for where your looking". Clear ahead, gray and
  dark at the sides, nothing behind. Sight and light are separate things.
- **Pitch black without a light**: "you can still see your guy thats it", and "pitch black even on the
  tunnels youve gone through to make it more likely you get lost". So no map memory and no feeling
  your way. Both were built first and taken out; don't put either back. Clicking is the flashlight.
- **W walks toward the mouse** and S away from it. **A and D are left and right on the screen**, "not to
  the character". Left Shift runs.
- **A wall shows the moment the beam is on it**: "i dont like the walls slowly becoming available". The
  beam has a narrow edge, and a wall is never dimmed for being at a shallow angle.
- **The flashlight stops at 5 m**, always short of the edge of the screen. "you cant see as far as your
  screen." Change the zoom and check the two against each other.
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
  A set lasts seven minutes of light and takes 2.6 s in the dark to change. Going flat, the light does not
  flicker (Ric, 2026-11-30: "it should not go as far slowly and get dimmer"): over the last quarter of a set
  it dims smoothly and its reach comes in from 5 m to about 2 (`power`, `reachOf` in `core.js`).
- **The first aid kit** (Ric, 2026-11-30): everybody starts with one. It gives back what is missing, up to
  all of him, and is used up by that much: hit for a quarter, it mends the quarter and three quarters are
  left. It stops the bleeding too. It says roughly how much is left in words, never a number (`patch`).
- **Until the pack has been opened once, the game says how** (B, or Pack on a phone), a few seconds in and
  twice more 45 s apart. Remembered in this browser (`catacombs:packed`).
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

### And then: paint on the walls, and footprints (2026-11-30)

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
- **A step in water sends out ripples** (Ric: "ripples in the water need to happen"): two rings from each
  step (`ripples` in `core.js`), spreading at 0.3 m/s, about what small waves on shallow water do, gone in
  2.2 s (chosen), seen only where light catches them.
- **What else is in the pack can be put down, and picked up by anybody** (Ric, 2026-11-30: "make it so you can
  put anything on the ground so someone else can find it and pick it up"). Besides the map, the books and the
  batteries, the pack holds a list (`bag` in `core.js`): the first aid kit, the chalk, and pages torn out of
  the sketchbook. Drag one off the pack (Ric chose this) and it lies at his feet (`putDown`); the weapon on its
  loop drags off the same way. E picks anything up, into the pack, drawing and all. Going in again from the
  street, he has a kit and chalk if he lost them. The map, notebook, sketchbook and batteries stay in the pack.
- **Tear out** in the sketchbook takes the page out, folded, into the pack as a thing of its own (Ric: "a button
  for tearing of a paper and puttin it in your backpack solo"); the sketchbook page is left blank. Tapped in the
  pack, a torn page is looked at, not drawn on.
- **Chalk**, in the colour of his coat (Ric: "the same color as your shirt"). Tap the chalk in the pack to pick
  a mark (arrow, cross, circle or tally; Ric chose picking in the pack), then Q (Chalk on a phone) puts it on
  the wall ahead within 1.3 m, or on the floor in front of him. Marks stay, for anybody, and are lit with the
  floor (`marks`, `chalked` in `view2d.js`).
- **Looking in the pack, the light comes down** and lights only round him, as when he goes side on.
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
### Who is down there: batch 1 (2026-12-01)

Ric: "Can you add in all the mobs to the game now? Ask any questions you need". The cast is already designed:
`docs/mockups/catacombs/characters.html`, "Who is down there", the second draft with his changes of 1 December, a card
each with where they live, what they do, how to get past and what goes wrong. That page is the spec. His answers:
**"In batches, play each"**; **"Leave sound parts out"** (the initial creature-only batches; superseded for playable sound by the authorization above);
the close-ups **"Use them, with the setting"**; and his brother's notes **after all the mobs**, so they can point at
where the cast lives too.

Batch 1 is everything that comes to you, in `mobs.js`:

- **The scare clock**, one per player: the first about 20 minutes after going down, then 15 to 30 minutes after the last
  real scare (one time in five 30 to 40). When it runs out, one of the four below comes, never the same one twice
  running, and only where it can be: no buried man or swallower in the bunkers' concrete, no swallower on the fourth
  floor, no wax man in the flooded part. A real scare is one of them noticing you, coming at you or touching you, your
  light finding it inside 5 m, or getting away from it. The clock waits while one is after you, and nothing comes on the
  first floor or on the surveyed sheets. Since 2026-12-02 it comes in residents' districts too: most of the second
  floor is somebody's now (below), and keeping it out would have all but ended it there.
- **The thing** (54): the changes above, under "Why it is like this".
- **The buried man** (50): he feels your steps through the stone (not standing still, not in water, not in the middle of
  a wide gallery; careful steps take him twice as long), then the wall just ahead of you bulges and runs with grit for
  three seconds. Right beside it when he comes out, he has you: a blow and his close-up. Otherwise a hand feeling about
  for a second, then all of him after you on foot at 2.4 m/s. Out of sight for three seconds and he is back in the rock,
  getting ahead of you. He gives up after a minute, or once you are on concrete.
- **The swallower** (51): a round clean patch on a dirty floor, ahead of you where you are going, with nothing lying on
  it and room to go round by the wall. Step on it and it opens; you have three seconds to get off. If you are still on
  it, its close-up, and you wake a floor lower, wet, light out, two of your things gone. Throw something onto it
  (step 4's throwing) and it shuts on that and is busy for a minute.
- **The wax man** (52): at the far end of a gallery, lit by the five candles in his head. He never moves while anybody is
  looking at him; look away and he is about 6 m nearer, and walks on while nobody looks. Hold your light on him,
  unbroken and within 5 m, for twelve seconds and he melts. Look back when he is right there and he strikes: one blow,
  and your light is sealed at half for five minutes. Wax drops lie a step apart where he walked. He will not go through
  a squeeze.
- **The small things you can see** (57 and 59), one every few minutes, never the same twice in half an hour, never in
  the 90 s after a real scare or while anything has noticed you, never on the first floor: a light far off that goes
  out when you lift yours (the far light that was already in the game), a row of candles going out toward you, wet bare
  footprints that come off the wall and stop in the middle of the floor, a chalk arrow with the dust still falling, a
  breath across your beam, your own prints coming back beside you, your light dipping for a second. With the sounds
  left out there are seven of them, so the mockup's "one every 2 to 5 minutes" cannot be met yet (at most one about
  every four, and about one every nine measured); the chair, the skull and the wheel that moved are still to come.
- **The close-ups**: the mockup's own pictures, copied in by `make-closeups.mjs` (only the ones the game uses; 1.5 MB for
  these four) and played by `closeup.js`: no fade, at once, shaking for about a second, then black. Settings has
  **Close-ups: Full, Still picture or Off**; a device that asks for less motion starts on Still picture. Each plays only
  at its card's moment: the thing when it kills you or hits you unseen, the buried man when you are beside his wall,
  the swallower when it shuts on you, the wax man when he kills you or strikes and you never saw him.

What waits for the next batches: the residents and the districts they own (so "never while you are in somebody's
area" has nothing to keep you out of yet), the one who hums, the cross and the totem, and anything that is only a
sound. The numbers are the mockup's; where something here is my own (how near a wall the buried man can feel you, how
far ahead the swallower lies), `mobs.js` says so.

### The operator (2026-12-01)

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
  receiver, crank, breathing, line hum, steps, wire, board) are assigned in `sounds.js` and follow his state in `sound-scene.js`.
- `test/walk.test.mjs` holds all of it: the phones (how many, on walls, own numbers, 20 m apart), walking past somebody
  who never heard him, the crank and a typed number, the breathing, the grab, the drag and the blow, struggling free,
  the 70 m, and forgetting on leaving the floor.

### Who is down there: batch 6 (2026-12-01)

The ones you deal with, and what holds them off:

- **The cross and the totem** (the mockup's "The cross and the totem"). The cross, tapped in the pack, is held up ten
  seconds at a time, cracking each time, three uses; holding it you go at careful pace (it takes a hand). It keeps the
  White Lady, the washerwoman, the wisp and the Borrowed off you; nothing on the living or on demons. The totem turns
  one death into being knocked out for eight seconds, waking with full health, and breaks. In the mockup they are the
  prizes of the spiritists' table and the operator's switchboard; neither puzzle is built, so until then they turn up
  very seldom (`RULES.stuff`). A totem is only ever in a chest, never on a body, a skeleton, a bag or the Ankou's cart
  (Ric, 2026-12-01: "Totems won't show up on dead bodies cuz it would have been used").
- **La Voisin** (11): crimson velvet sewn with gold eagles, a white coif, two green bottles, walking up and down one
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

### Who is down there: batch 5 (2026-12-01)

The ones who come to you alone, each seen by nobody else:

- **The one who hums** (53): many areas on every floor below the first (`humsAt`: about three districts in ten, lying
  over everybody else's). It does nothing until your light goes flat (the batteries, never switching it off yourself)
  with nobody alive within 12 m and no other light by you. Then you have three seconds to start putting a battery in;
  it waits while you do, and is gone. Any light saves you, and so does somebody near. Otherwise its close-up, and it
  has you. Its three recorded warning notes now sound a second apart: change batteries early and it never comes. It is outside the scare clock; being taken starts it
  again.
- **The looser clock**: the wisp, the Borrowed and the red one come one at a time, every 20 to 40 minutes, never the same
  one twice running and never within five minutes of a real scare (`tickUneasy`).
- **The red one** (37): knee-high, red all over, big ears, two stubs of horn, yellow eyes, a thin tail. He keeps just
  behind you, out of the beam, leaving tiny bare footprints beside yours. When you are not looking he takes something
  from the pack (never the light in your hand) and hides it within 30 m in something you can search (`hide` in
  `core.js`), where it turns up when that is gone through. Two things and he leaves you. Get him in your light within
  4 m and he puts something down for you and goes, or just runs. He cannot be caught.
- **The wisp** (27): a flashlight at the edge of what you can see, down a gallery or round a bend; come within 9 m and it
  is further on. Follow it for two minutes with nobody within 40 m and it stops going on: it stands with its back to you
  and, when you are close, turns round: you, the same coat and pack, a hole where the face is. Its close-up; you are
  unhurt, a long way from anybody, and two times in five there is something good there. Stop following and in a minute
  it gives up. Not to be confused with the far light that goes out, which is one of the small things.
- **The Borrowed** (34): you (alone, the one you know is you), but his arm swings with the leg on the same side, which is
  how to tell (`same` in `person2d.js` flips the arms' swing). He follows a few metres behind, stops when you stop, and
  is there to see about half the time. Now and then he turns one of your chalk arrows round or puts your light out.
  Swing at him and he is not there. After twenty to thirty minutes he is gone. His whispering now plays only to his target.
- Their close-ups (53, 27) are copied in with the rest.

### Who is down there: batch 4 (2026-12-01)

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
  the last of the MP5 recording, the only one that rings out alone (`build-sounds.py`, 1.64 s for 0.65 s). They never
  follow you past their district. A swing kills one; he stays dead an hour. Their close-up when they kill you, or when
  a round hits you within 8 m, at most once in five minutes (before, it came at every round if you had not seen them
  for 30 s). The arms room is not built yet.
- **The priest** (10) **and his demon** (46): one chapel on the fourth floor. A black vestment with a gold cross upside
  down on the back, white lace sleeves, a shaved crown, a black altar whose candles do not flicker, and a gold cup on it
  you can take (it does nothing; the pack calls it "A gold cup"). Come within 4 m of him, through the door, and he
  turns with his arms up: it is lying in the floor between you, a darker patch with orange eyes, and gets up in two and
  a half seconds. Then thirty seconds of it: a blow a hit, 2.4 m/s against your 2.7, never tiring, and it does not fit
  through a squeeze. Then it lies back down into the floor wherever it is, and he will not call again for twenty
  minutes, so somebody can go in after and take the cup. Its close-up if it kills you. The bell now sounds once on approaching the chapel.
- The operator (48) came later, after batch 6: see "The operator" above it.

### Who is down there: batch 3 (2026-12-01)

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
  - **His look is being redrawn**: he was your body, pack and all, in another coat, and Ric took one for the
    Borrowed. `docs/mockups/catacombs/cataphiles.html` shows a caving helmet, coveralls and a satchel at the hip
    (`other(..., "new")` in `person2d.js`); the game draws the old look until Ric picks.
  - **`?debug` on the address** (2026-12-02) numbers everyone the world holds near you, on the map and in a list in
    the bottom-left corner: you green, other players red, the Borrowed, wisps and cataphiles yellow. Ric saw, on his
    phone, on his first time in, a still figure in his own colours by the ladder that turned when he turned. Solo has
    no second player and none of the cast was there, and it would not happen again here. If he catches it with
    `?debug` on, a figure with no number is the drawing, not anybody in the world; a number says who it is.
  - **What they carry**: three in ten nothing; the rest one or two of a bat, batteries, a candle, matches, chalk, a
    first aid kit, a bottle, lamp oil, a knife or (rarely) a headlamp. Each wants one thing, a bone most often.
  - **Trading**: E by one ("E: talk to him"). One who trades says what he would give and for what ("He'd give you a
    baseball bat for a bone"); E again inside 6 s with it in your pack and they change hands (a weapon onto your loop,
    the one there put down). One who ignores you looks past you; one with nothing shows empty hands; after one trade
    he is done. The **baseball bat** is only had from a cataphile: reach 1.05 m, harm 0.3.
  All numbers chosen. The earlier plan for spoken encounter gossip/directions is retired:
  Ric's later decision (2026-12-01) is that cataphiles mostly ignore you. The pointing gesture above
  describes the current implementation, not a new requirement for spoken directions.
- **The acolyte** (14): one walks a district in each part of the second floor (`acolyte1` in the lower quarry,
  `acolyte2` in the old workings), in a brown habit with the hood a hole and a tray of candles, lighting a candle in a
  niche every 6 m. Each burns twenty minutes and shrinks, so the trail says how long ago he passed; it goes out
  behind. He hears at two thirds of the usual distances and his eyes are bandaged, so a light means nothing. Heard,
  he pinches out the candle and listens half a minute; heard again, he screams audibly, and what it does is
  kept: the thing comes. Kill one and there is one candle on him; another walks the district an hour later.
- **The Ankou** (22): a district of the old workings. Very tall, black rags, a hat so wide it is most of him, a scythe
  with the blade the wrong way, and a two-wheeled cart with the dead on it in their own coats. He walks and kneels, and
  turns round 8 to 40 seconds apart, stopping half a second before (the creak and fiddle now stop too; the stopping is
  drawn). Rob the cart from behind: E, and it is searched like anything else (`RULES.stuff.ankou`: what the dead had,
  weapons one time in three). Seen stealing: his close-up, you are off the cart, and after a moment to turn he comes
  after you, no faster than you and never out of his galleries. He knows you after: if he ever sees you again, one cut.
  Stand in his way and he waits ten seconds for you to move. Dying near him putting your things on the cart is not
  built yet.

### Who is down there: batch 2 (2026-12-01)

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
  resident their kind of place suits (`SUITS`): the Seven and the two women where the ways are tight and turn hard
  (raw, the Hagues grid, cracks, the lattice; the braids and canyons for some), the man reading where there are rooms,
  the Ankou where it is wide (galleries, tubes), an acolyte anywhere in his part. The wrong part and a district in four
  are left to nobody. Measured: 19% of the floor's open ground is nobody's and not the hum's, the same in every game,
  and all 112 of them (the seven firsts and their copies) are there when somebody comes. Before, it was 69%, with
  places 236 m from anybody's ground. Each copy is a whole one: a Lady's leave and an Ankou who knows you are that
  copy's alone. Floors 3 and 4 are as they were.
- **The Seven** (45): a black dot the size of a football in a tight tunnel of his district. Touch him and he unfolds,
  seven legs, and comes through anything at up to 5.4 m/s (twice your run), going at a light he can see from 17 m, else
  by sound (running 20 m, walking 11, careful 5, still never). He needs 4 m to get up to speed, and at speed he cannot
  take a hard turn: he goes 2 to 3 m past the opening and has to start again. A hit and he lies relaxed five seconds;
  three hits kill. Two minutes without finding anybody and he folds up where he is. His close-up when he kills you or
  hits you and was not in your light in the last 30 s.
- **The wall dead** (15): the walls of a bone district. Run with a shoulder against them for two seconds, all told in
  that district (walking counts a quarter as fast, careful not at all; ten seconds of not touching and it is forgotten):
  dust at one second, the skulls rattling at one and a half, then three or four brown skeletons come out of the wall,
  leaving holes the shape of where they were, and their close-up. They come after the nearest, stop at the district's
  edge, a blow each; a swing knocks one down for four seconds. When nobody has run in there for a minute they walk back
  and climb in. Being knocked back by them does not count as running (it did at first, and kept them out for ever).
- **The man reading** (13) **and the Mare** (47): an old man in a midnight-blue gown reading in a chalk circle with five
  candles, in a room of his district. Step into the room and he looks up and shakes his head, and the Mare is there,
  kills him and is gone; it does not touch you. For whoever was in the room, half an hour to an hour of pieces of it at
  the very edge of the light (three fingers, the edge of the skull, hair, an arm), never twice from the same side,
  further apart as it goes on and only while there is a light; go closer and there is nothing. At the end it runs at
  you from behind (its sprinting footsteps now approach from behind), its close-up, and it is over. It never hurts you.
  Nobody who did not see him die sees any of it. He is back in another room two hours later.
- The close-ups 45, 15 and 47 are copied in with the rest (`make-closeups.mjs`).

Still to come: see the end of batch 6.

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
- **The nine shafts are the only ones up to floor 1** (and the real descent on the sheet, which was always there).
  The 189 others came out in ground walled off from the map. One of the eight was itself shut off from every way in,
  in a pocket by the east edge; it has moved, and the other seven are where they were.
- **A shaft comes out where somebody can walk away** (`main`): at a crossing joined to the biggest piece of that
  floor, not counting tunnels the sheet's rock cuts, or the narrowest squeezes.
- **Three ways down to floor 4** (`lastWays`), all on the far side of it from the end.
- **A ninth shaft down, unmarked**, at sheet pixel 1515, 2370, where Ric put an X on the map. He asked for an entrance
  there first; then "take below rue neuve off the map please.  but leave it as a place you can enter the 2nd floor". So
  it is a shaft from floor 1 to floor 2 (the last of `downs`), and not one of the ways in you choose from.
- The line said on first coming to a place is by the kind of place now (`FIRST` by `setAt`), since a floor holds two.
- `test/walk.test.mjs` walks every floor over its true ground and fails if a way in or a way on is cut off.

### Floors 2 and 4 made again, and the same in every game (2026-12-02)

Ric: "redesign 2 and 4 please like in my plan" (`DIRECTION.md`), then "4 should take insperation from the 1st", and,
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
  galleries; the Seven, La Voisin and the White Lady raw rock (her way runs at least 3.6 m each side, so a throw has room); the Choir one chapel on floor 4 and the priest the
  other (`chapel` in `RES`).
- `docs/mockups/catacombs/ground.html` draws the true ground of both floors, coloured by kind
  (`node docs/mockups/catacombs/build-ground.mjs`, about a minute). `world-map.html` beside it still draws the old
  lattice.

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
    in); going in again from the street tops them back up to three. With none left, there is nothing to change them with.
  - **Matches**: "you should start with matches have like 25 of them". Going in again tops them up to 25. A candle or the
    lantern takes one each time it is lit.
  - **A candle** "last 15 min but is the most dim. you can set them down too": all round, 2.4 m, the dimmest light, and it
    flickers. Running puts it out (this part was my suggestion and Ric did not change it). Burnt down, it is gone.
  - **The headlamp**: "headlamps are the best they last 7 min handsfree and are a bit brighter then flashlights. but hardest
    to get and find". It runs on the same sets (seven minutes each), carries 5.6 m against the flashlight's 5 (still short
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
    passed: about 1.2 minutes of light found for each minute walked, batteries every 25 minutes, a candle every 17, a
    lantern every 95 or so, a headlamp every 260 to 350. The test holds the ratio between 0.9 and 1.6 and the headlamp
    rarest. Going in with three sets is 21 minutes of beam.
  - **The pack was fuller**: going in, the kit, chalk, three sets and the matches took six of its eight places. Step 4
    (next) settled it.
- **Step 4 of the build order: the pack, and things to carry (2026-12-01).** Ric's choices:
  - **"Stack + 12 places"**: things of a kind share one place in the pack (`RULES.stack`: batteries, candles, matches, oil,
    bones, skulls, tins, bottles, chalk), and there are twelve places. Going in takes four (kit, chalk, batteries, matches),
    so eight are free. A first aid kit, a page, the headlamp and the lantern each keep a place of their own, because each
    is different. Found matches go into the box he has. A place shows its picture once with how many (`×3`); a tap uses
    the one shown, dragging it off puts one down. With twelve places taken, more of a kind he has still goes in; nothing
    new does. Going in again with the pack over twelve leaves a whole place at the foot of the shaft at a time: the newest
    page, then a kind that is only carried, then a second kit. Pictures in the pack are drawn at one scale now (a candle is
    narrower than a kit), and the twelve sit in three rows in the front pocket.
  - **"Throw to make a noise"**: T (or tapping one in the pack) throws a bottle, tin, skull or bone where he is looking,
    the loudest he has unless he picked one: up to 8 m, or to the wall. It turns over in the air and lands with a noise
    heard 18 m off for a bottle (which smashes and is gone), 12 for a tin, 9 for a skull and 7 for a bone (`RULES.throw`,
    `hurl`, `noise` in `core.js`). The thing goes to a noise it hears, and for 8 s does not listen for him unless he is
    within 3 m. Not in a squeeze or crawling. All numbers chosen.
  - **"Lay a trail"**: G (or dragging one off the pack) lays a bone, skull, tin or bottle at his feet pointing the way he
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

### And then: districts, so you know roughly where you are (2026-11-30)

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

### And then: more to look at, and things to search (2026-11-30)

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
  buckets, shoes, painted floors. About 110 a kilometre on the top level. The surveyed sheet gets
  only what people drop (cans, bottles, paper, stones, stubs): nothing stands there and nobody lies there.
- **What people leave and what the quarrymen left**: mattresses, sleeping bags, camps (a mattress,
  candles burning, cans, a stove), rubbish, crates, chests, barrels, buckets, rope, helmets, ladders,
  ore carts on rails, benches cut in the rock, stoves. Each draws a little differently (`s`).
- **Searching** (Ric, 2026-12-01: "it needs to be like a thing that pops up  you have to drag the stuff you want into
  your bag and the slots take a secound to fell each one at a time so that you cant grab everything in an instant").
  E on a body, a skeleton, a bag, a chest, a crate, or one of the containers below opens it beside the pack (`search` in `papers.js`). It has 3 to 6
  places (`RULES.slots`); each takes a second to turn over, two in the dark, one at a time (`rummage`), and fills as it
  does. What turns up is dragged into the pack (Enter takes it, by the keyboard). A weapon goes on the loop and the one
  there goes back in its place; with the pack full it stays. Walking off, E, Esc or being hit ends it, and what was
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

### Settled later on 2026-11-30: the whole world

Ric: "if the world is done it should be 100+km of tunnels. it should have multiple levels. and weird
things that dont make sense. there should be graphiti statues. like the world need to be build
beautifully", and from the turn before, weapons and an end.

> **Superseded 2026-12-01 by "Four floors" above.** What follows is how the six levels were; the places in it are
> still there, on fewer floors.

- **The quarry has an edge now, and is 347 km.** Each level is a rectangle (`box` in `LEVELS`,
  `ground.js`); past it there is rock. `survey()` adds the tunnels up from the seed without digging
  anything: 108, 87, 73, 47, 18 and 14 km, top to bottom. About what really runs under Paris (the
  usual figure is near 300 km). The test fails under 100.
- **Six levels**, each dug by somebody else: the two of the sheet and the quarry round them; **old
  workings** (hand dug, rooms full of pillars, carved figures); **flooded** (standing water over the
  floor, wading at 0.72 of the pace, and splashing carries 1.4 times as far); **war** (straight
  concrete corridors with a pale line painted along the foot of the walls, stencilled signs); and
  **underneath**, walled in bone and black stone, its dust laid in rings, the writing on it wrong. The
  first time down each one, one plain line says what you notice. Shafts join each level to the next,
  fewer the deeper you go (246, 58, 33, 18, 5).
- **The end** is a round hall with a ring of pillars on the bottom level, about 540 m from the sheet,
  with a pack like his and his flashlight still on. Walking into it ends the game: "His flashlight is
  still on." **That text is a placeholder**; the story is Ric's to write. The test walks the plan
  from the top to the end through shafts.
- **What stands in rooms is rock left standing** (or a thing brought down), so it is stone in the
  distance field: bodies go round it and it throws a shadow in the beam. 32 kinds: tomb figures,
  angels, a carved fortress, a quarryman, a face cut in the floor, barrels and a heart of bones,
  cairns, a table laid for ten, a ring of twelve chairs facing in, a piano, a door standing in its frame
  that light comes out from, a bath with a duck in it, a television showing static, a lamp plugged into
  nothing, a dress form, a grandfather clock on its back running backwards, steps down that stop in
  the floor, shoes lined up, a bicycle, a telephone, bottles, candles somebody left burning, and
  pictures on floors (an eye, a spiral, a sun, a chalk outline, hopscotch, a compass rose, a sea, and
  a hole that is paint). Each level has its own mix (`SETS`). Nothing is placed on the surveyed sheet:
  it is the real place.
- **Writing on the walls** (`graffiti.js`): 336 strips in a five-pixel font, because seen from above
  only about 20 cm of a wall shows. People's tags and directions, the quarry inspectors' street
  plaques (real streets: the inspectors cut real street names into the rock), the 1910 flood line, war
  shelter signs, and at the bottom things like "tu es déjà venu". The names are made up. Nothing is
  painted on bones except at the bottom.
- **Lights**: candles, lamps, a television and the end throw their own light, each its colour, four at
  a time, and a candle flickers on its own. Dust hangs in the beam (not with Steady light on).
- **Weapons** are a crowbar, a quarryman's pick, a knife and an iron bar. They are found by searching
  (below), never lying loose. E picks up one somebody dropped and it hangs from the loop on the pack; one at a time, and
  picking up another drops the first. Space or right click swings it (Swing on a phone, shown only
  while carrying). It lands a moment after the swing starts, in an arc where he looks, and hurts
  anybody in it; a swing is heard (4 to 10 m). **The thing cannot be killed**: hit, it runs; hit for a
  whole person's worth, it goes for two to three and a half minutes. Dying drops what you carried.
  What lies where is this world's own dice (`game`), so the tunnels stay the same and what is in
  them changes, as Ric said. Reach, arc, timing and harm are `RULES.arms`, chosen, not measured.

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

## Playing together (2026-12-01)

Ric looked at an always-on server (one world on the Cloudflare Worker, which would have fit the free plan) and chose
KONDRITE's way instead, having just tried KONDRITE online: "do what kondrite does". He wanted it easy: "no accounts or
anything", "click create server ... other people can join it without a passcode. just click multiplayer then click
the server thats available". So:

- **Multiplayer** on the title page asks one thing: **Join one** or **Make one** (Ric, 2026-12-02: "it says join or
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
- **Everything a person does goes through `act` in `index.html`**, by the names in `multi.js`'s `actions`. Alone it
  happens at once, exactly as before; in a server it happens at the next step for everybody, and what it came to is sent
  back to whoever did it. **A new action must be added there, not called on the world from the page**, or it will
  happen in one copy only. The chalk mark chosen in the pack is one of them, so `papers.js` no longer sets it.
- **`core.js` `save`/`load` must hold everything the rules change.** A new piece of state that is not in them makes a
  joined world come apart from the host's, and `test/save.test.mjs` goes red. The same goes for `mobs.js`'s.
- A guest's own movement takes the trip to the host and back before it shows, as a KONDRITE guest's shooting does.
- A page that stops getting frames (a background tab, or a covered window that still says it is visible) keeps a
  server's or a guest's steps going on a worker's clock, as KONDRITE does.
- **You choose your colours before going in** (Ric, 2026-12-02: "before logging in you choose your colors. Shirt backpack
  and head"). The Multiplayer screen shows him and eight shirts, eight packs and eight caps; the first of each is what he
  always wore. The choice is kept in this browser (`catacombs:dress`) and put on with the `dress` action the moment you
  are in a server, as host or guest, so it is on the player (`p.dress`, three numbers) and travels and saves like
  everything else. The colours are `DRESS` in `person2d.js`; the rules only check the numbers (`RULES.looks`). None is a
  cataphile's mustard or red dry-bag. The wisp and the Borrowed copy a player, so they wear the same. Alone you wear the
  old colours; a host who closes the server keeps theirs.
- **Your name is over your head for everybody else** (same day). It is kept in this browser (`catacombs:name`), up to
  12 letters, numbers, spaces, `'` and `-`, and put on with the `rename` action as you join or make a server, so it is
  on the player (`p.name`), travels and saves. It shows only while they can see you by some light, never through
  stone, and fades with that light. It is page text laid over the canvas (`.tags`), not drawn on it: the canvas is a
  few pixels a metre blown up, and a name drawn there came out a smudge. You do not see your own.
- Not done: anything shown about who is in the server beyond names and a count.

To try it on one computer: run KONDRITE's room service (`node projects/kondrite/server/rooms.js`, port 8787) and serve
the repo on port 8000 (the service only answers the site and localhost:8000), then open
`http://localhost:8000/projects/catacombs/?rooms=http://localhost:8787` in two tabs.

## Files

| File | What it is |
|---|---|
| `ground.js` | the ground in 12 m pieces, read off the sheet or made from the seed. Node and browser |
| `core.js` | the rules: bodies, light, sight, ways in, wounds, batteries, the thing. Node and browser |
| `map-data.js`, `sheet.jpg` | the surveyed levels, and the paper. **Generated**, never edited |
| `view2d.js` | the top-down picture (WebGL). Reads the world, changes nothing |
| `person2d.js` | the man, the thing, shafts, weapons and everything standing in rooms, on the pixel grid |
| `papers.js` | the backpack, its pictures, the folding map, choosing a way in, the books |
| `mobs.js` | who else is down there: the scare clock, the ones who come to you, the small things. Node and browser; draws nothing |
| `closeup.js` | plays a close-up full screen (Full, Still picture or Off), browser only |
| `closeups/` | the close-ups' pictures and `meta.js`. **Generated** by `make-closeups.mjs` from the mockup's `closeups.json`, never edited |
| `graffiti.js` | the writing on walls and the pictures on floors, drawn once into one texture |
| `index.html` | entrance, controls, menu, settings, the Multiplayer screen; every action goes through its `act` |
| `multi.js` | playing together: the host's clock and order, a guest playing it, and the list. Lockstep part Node and browser |
| `sounds.js`, `sound-scene.js`, `sounds/` | playback, read-only audible scene, recording cuts, generated catalogue, credits and edit record |
| `build-sounds.py` | offline cuts from the gitignored local sources; no runtime dependency |
| `sounds/listen.html` | sound review, raw/game playback, chest/cloth candidates and local copyable notes |
| `sounds/library.js`, `sounds/candidates/` | generated review metadata and CC0 source-pack previews; candidates are not game cues |
| `test/sounds.test.mjs` | shipped clip integrity and playback lifecycle |
| `test/walk.test.mjs` | the rules: `node projects/catacombs/test/walk.test.mjs`, about three and a half minutes on Ric's desktop |
| `test/save.test.mjs` | a saved world goes on exactly as the original, three people on the lower floors. About 40 s |
| `test/multi.test.mjs` | a host and two guests over a pretend wire: joining late, actions, leaving, drift put right. Seconds |
| `test/page.test.mjs` | the page and the pack on stand-in elements, no browser: dying, giving up, the far light, dragging. Seconds |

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
- **The thing** cannot abide a light on it: it runs, and is gone. Since 2026-12-01 (the mockup's card 54, "Who is down
  there" below) it comes only when the scare clock brings it, hunts by sound alone (running from 20 m, walking from 11,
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

The page leaves out `assets/visit.js` on purpose while it is unlisted.
