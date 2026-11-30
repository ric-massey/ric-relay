# KONDRITE's sounds

Every sound in the game is made in code until you give it a real recording. To
use a recording, or to add music, drop the file in a folder and run one command.

## Adding a file

1. Put it in `sfx/` (a sound effect) or `music/` (music), **named for what it
   is** (see the lists below). Anything after a dash, underscore or space is
   yours: `explode.mp3`, `explode-big.wav` and `explode 2.ogg` are all
   explosions.
2. From the site's folder run:

   ```
   node projects/kondrite/sounds/scan.mjs
   ```

   It writes `sounds.js` (the list the game reads; a web page cannot look
   inside a folder on its own) and adds a line to `CREDITS.md` for each new
   file.
3. Fill in where each file came from in `CREDITS.md`.
4. Listen: open the game, or the listening booth (`listen.html`, served),
   which marks the sounds that are recordings.

The checks go red if a file is in a folder but not in `sounds.js`, so a file
that was dropped in but never scanned is caught before it ships silent.

## Music names

Music works in layers. At every moment the game makes a list of names, the
most specific first, and plays **the first one you have files for**. Start with
one `flying` track and the whole game has music. Add a `boss` track and boss
fights get their own. Add a `belt` track and the Belt does. Anything you haven't
made yet borrows from the next name down the list.

**Screens**

| Name | Plays | If there's no file, falls back to |
|---|---|---|
| `title` | the front page and the menus, and nowhere else, except that continuing a sector lets it play on to its end as you fly off (Ric, 2026-11-30) | silence |
| `intro` | the "while you were gone" card a new survey opens on | `flying` |
| `station` | on a station's own screens (you've docked, or landed on a world). Flying up to one doesn't change the music | where you are, then `flying` |

**What's going on**

| Name | Plays | If there's no file, falls back to |
|---|---|---|
| `boss` | a boss fighting you: from when it turns on you until 8 seconds after it stops (killed, or you got away) | `combat`, where you are, `flying` |
| `lair` | inside a boss's sky with no fight yet | where you are, `flying` |
| `war` | inside a battle between the powers | `combat`, where you are, `flying` |
| `combat` | an armed ship coming for you (from the moment it turns on you, before it fires; holds 10 seconds after the last one stops), and what `boss` and `war` fall back to. In the arena modes it's any fight (two hits within 6 seconds) | `flying` |
| `idle` | no hands on the controls for 30 seconds and barely moving | where you are, `flying` |

**Where you are** (these change only after you've been somewhere for 5 seconds, so a border doesn't flick back and forth). The made places come first, then the **biome**, then whose sky it is: the biome is what a place is to fly, so it wins.

| Name | Where |
|---|---|
| `leviathan` | at or inside the Leviathan. Its music keeps playing through fights there |
| `vault` | at the Vault. Same |
| `front` | a war front (the area between battles; inside a battle is `war`) |
| `frontier` | the frontier |
| `lawless` | lawless (pirate) space, **queued**: it never interrupts, and is the next song when the one you are on ends, in any biome |
| `void` | nothing: the deep void queues **silence**. When the song you are on ends, nothing follows until you leave |
| `territory` | somebody's settled space |
| `ordinary` | biome: Ordinary Space |
| `reach` | biome: the Settled Reach |
| `belt` | biome: the Belt |
| `shards` | biome: the Shard Field |
| `rounds` | biome: the Rounds |
| `cloud` | biome: the Violet Cloud |
| `murk` | biome: the Murk |
| `boneyard` | biome: the Boneyard |
| `wells` | biome: the Wells |
| `rime` | biome: the Rime |
| `warrens` | biome: the Warrens |
| `lanes` | biome: the Lanes |
| `works` | biome: the Works |
| `empty` | biome: the Long Empty |
| `flying` | anywhere, when nothing above has a file |

The biome names come before the area names: on a war front in the Belt, `belt`
plays if it exists, otherwise `front`, otherwise `flying`.

Several files for one name play one after another in a shuffled order, and one
file loops. Tracks cross-fade **slowly**, over about 9 seconds, so you can hear
one become the next. **Every 4½ to 6 minutes the music moves on** to another
track that still fits (the same name's other files first, then the names it falls
back to, then the calm ones), so a long stay somewhere never loops one piece. After a borrowed track it comes back to
the place's own, and each place remembers which track it was on.
Danger only moves on to other danger. **Music always fades in and out, except an
ambush** (Ric, 2026-11-29): armed ships coming for you out of calm sky cut in, in
about a second. A boss fight or a war rises over four, and the way back down is
slow. A track also fades over three seconds at its own start and end, so one that
comes round again does not drop in (not tracks under 40 seconds, where it would pulse).
There is no near-death music: the music carries on and the `neardeath` alarm plays. A track you left (say, flying music when a
fight started) picks up where it stopped when you go back to it. The MUSIC dial
is in SETTINGS → AUDIO. There is no loading screen in the game (it doesn't load
anything), so `intro` is the closest thing to one.

## Sound effect names

| Name | What it is |
|---|---|
| `laser` | the cannon, every ship's main gun |
| `beam` | an industrial ship's gun: a heavy press coming down |
| `crush` | an industrial or a claw taking a whole rock apart: a machine crushing it. One sound for all of it |
| `scatter` | scatter gun and war fan |
| `seeker` | a missile leaving the rack |
| `lance` | the rail lance |
| `shot` | gadget blip: mine drop, boost, scanner, drone launch |
| `hit` | a round landing on a ship |
| `rock` | a round landing on a rock |
| `tink` | your laser on rock without breaking it (a chip off a big rock, a cave wall, a world) or a round reaching the edge. A dead ship's hull plays `hit` instead, because it is metal |
| `pickup` | ore going into the hold |
| `fizz` | a mine, decoy or drone running out |
| `boom` | a small explosion |
| `explode` | a big explosion: your ship, a boss. Both explosions are deep and muffled on purpose, felt through the hull rather than arcade blasts |
| `thrust` | the grapple pulling you |
| `warp` | an emergency or light jump |
| `wormhole` | going through a wormhole: a rising pull, a deep whump, a shimmer on the far side |
| `alarm` | a boss's sky, or something that got away finding you |
| `hurt` | a round on **your** hull (`hit` is you hitting someone else) |
| `shield` | the Flagship Screen taking a hit for you |
| `hullzero` | your hull hitting zero: the next hit kills you |
| `neardeath` | your hull down to a quarter: an alarm for ten seconds that fades out, over whatever music is on. Once, until you have mended past 35% |
| `dock` | docking: opening a station's screens from flight |
| `undock` | leaving a station's screens back into flight |
| `fit` | a part you brought home locking onto your station: a thick, heavy thud |
| `nearmiss` | a round going past you, close |
| `missile` | held: a missile after you |
| `decoyed` | a missile turning after your decoy |
| `retreat` | a damaged ship running |
| `baited` | pirates turning for dumped cargo |
| `radio` | a warning-off, or an escort breaking away |
| `radiowarn` | the warning becoming an attack |
| `bounce` | an armored hull off an asteroid, scaled to how hard |
| `prow` | a commuter pushing rock aside |
| `grapplemiss` | the grapple finding nothing |
| `towcreak` | a tow line taking a hit |
| `coil` | the loose jump coil firing |
| `hullstrain` | held: the pull against your drive |
| `scanstatic` | held: the scanner lost to the Murk or the Cloud |
| `engine` | held: ships going by |
| `lowsupply` | a heartbeat through the last thirty seconds without supplies |
| `relief` | supplies back in time |
| `wake` | respawning |
| `stolen` | what you lost being taken for good |
| `paid` | a bounty paid |
| `manifest` | a job's cargo all aboard |
| `navupdate` | a charted place has changed hands |
| `cabinet` | a simulator cabinet starting |
| `partlift` | a part dragged |
| `partset` | a part let go over nothing |
| `savefail` | a save failing |
| `unplugged` | the controller going |
| `keyset` | a key accepted |
| `keytaken` | a key accepted and taken off something else |
| `keyno` | a key refused |
| `armwipe` | the wipe armed |
| `message` | a transmission addressed to you |
| `click` | any button pressed, on any page, and any page opened, closed or switched by a key (`I`, `M`, a tab key, Escape) |
| `deny` | a menu saying no: can't afford it, can't build it |
| `start` | a round starting, buying something |
| `win` | winning, a delivery |
| `lose` | losing a round |

Several files for one name, and the game picks one at random each time. That is
the best way to keep a sound from getting old.

**Every ship sounds like itself.** The same recording is pitched to the size of
the ship that made it: a Skiff's cannon is a little higher, a Tender's a
little deeper, and a boss going up is deep. So one `laser` file gives every
ship its own voice. Your own guns follow whichever hull you fly.

**A ship's normal gun sounds the same every shot.** The cannon (`laser`) and the
beam don't wobble from shot to shot, and each ship keeps one of the files for
its whole life, so with three `laser` files a fight sounds like three different
guns. Everything else (special weapons, hits, explosions) still varies.

## Other people's recordings

The sounds from `nearmiss` to `armwipe` came off the audit of what had no sound.
Ric, 2026-11-29: **"do not make sounds. make them come from people."** So each is a
recording somebody made and shared, from before AI audio tools (none newer than
2022), cut, pitched and levelled here but never synthesised, and there is no
built-in voice under them (`RECORDED_ONLY` in `../game/sound.js`): no file, no sound.
Hold new sounds to the same. The held ones live in `../game/field-sounds.js`.

**Everybody is credited.** `CREDITS.md` has a line for every file, and
`node projects/kondrite/sounds/credits.mjs` writes `credits.html` from it: the page
SETTINGS → AUDIO → CREDITS opens, linked from the Arcade too.

On 2026-11-30 he had the older code-made ones replaced the same way (the fizzle,
rock, laser on rock, refusal, hull-gone, grapple, part fitted, wormhole, explosions,
rewards and losses, and the sky's hums), but **not the normal gun**, `laser`.

## Stars, black holes and wormholes

These hum as you fly into their pull, louder the closer you get. A wormhole's
mouth shimmers and swirls (and the dead one at The Wall sputters). They're
recordings too, looped (`starhum`, `holehum`, `gatehum`): a fire, wind, and glass
bells. A black hole's drone sinks in pitch the deeper you go. They're on the SHIP & SPACE dial. They live in `../game/music.js`,
"the sky's own sounds".

## No arcade sounds

Nothing in the game should sound like an arcade game (Ric, 2026-11-29). So no
beeps, no little tunes, and no falling "pew" tones: rewards and failures are
soft swells, buying is a mechanical click, ore is a small knock, explosions are
muffled blasts felt through the hull, and hull-gone is a heartbeat. Hold any new
sound to that. (The built-in sounds the game falls back on with no files, such as
when it's opened straight off disk, are still the old simple ones.)

## What the game does to them

- **Loudness is matched.** Every recording is scaled so its loudest moment sits
  where the built-in sound did, so a file recorded loud and one recorded quiet
  come out alike. If one is still too loud or too quiet, the level is
  `REC_GAIN` in `../game/sound.js`.
- **Sounds that play several times a second are cut short** (`REC_MAX`, about
  0.2s, with a short fade), so a long recording cannot stack into a drone.
  Other sounds are cut at 4s. The win, lose and start jingles play out whole.
- **Each play is nudged** up to 5% in pitch and 15% in level, as the built-in
  sounds are.
- **The built-in sound stays underneath.** It plays until a file has loaded,
  and always if one never does. Opened straight off disk (`file://`), a page
  cannot load the files, so you hear the built-in sounds and no music.

## Which files

- **Format:** `.mp3` plays everywhere. `.ogg` and `.wav` work too, but older
  iPhones don't play `.ogg`. `.wav` is fine for short effects and too big for
  music.
- **Size:** keep music around 128–160 kbps (3–5 MB a track). The scanner warns
  over 8 MB. The whole site has to fit in about a gigabyte on GitHub Pages.
- **Licences:** CC0 or "free for games" is easiest. CC-BY and CC-BY-SA are fine with the
  credit in `CREDITS.md`. Never NC (non-commercial) or ND (no derivatives).
- **Places to look:** Kenney.nl (CC0 game packs), the Sonniss GDC bundles
  (royalty-free), Freesound.org (filter to CC0), Pixabay Music, OpenGameArt,
  Incompetech (CC-BY). Or record your own: a phone is enough.

## Also in this folder

- `laser-*.wav` and `make-lasers.py`: the five built-in gun sounds. A recording
  in `sfx/` with the same name (`laser`, `beam`, …) replaces them.
- `listen.html`: the listening booth, a hidden page (type `listen` in the
  terminal). Everything there is a sound for, what it's for, and a PLAY button:
  effects (each recording on its own button, and ship sizes), the stars and
  holes, every music track with a bar to skip through it, nine scenes at the
  game's real timing, and which music names have no file yet.
  NO SOUND lists what happens in the game with no sound of its own and what it
  could be (`SILENT`: move a row out when it gets one). It also explains
  what each biome and place is, and at the bottom the bosses, powers and gear
  (`ABOUT` and `GUIDE`: keep them true when the game changes). Each row has notes
  to open and COPY NOTES to paste them.
- `scan.mjs`: the scanner above.
