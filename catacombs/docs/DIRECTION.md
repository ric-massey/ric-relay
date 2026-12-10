# Catacombs: a new direction

A design draft from 2026-12-01. Nothing in it is built yet. Ric: "dont impliment just talk first", then "Write the
doc". Lines marked **Settled** are Ric's calls, in his words where he gave them. Everything else is **proposed**: it
is open for him to change, and nobody should build from it until he has.

## Why

Ric's brother played the second floor for almost an hour. All the walls and areas felt the same. He found four
things to search, and no bad guys or anything scary. Ric: "the game loop isnt strong."

What was measured afterwards, on the game as it stood (`01439e02`):

- **Floor 2 is one even net of tunnels.** On the old world map (`docs/mockups/catacombs/world-map.html`, removed 2026-12-02), floor 2 was
  crossings about every 13 m from edge to edge, with the same wobble on every tunnel and round halls on a 140 m grid.
  A district changes the colour and what lies on the floor, never the shape. Floor 1, the real 1859 sheet, has long
  straight galleries under the streets, tight clumps of rooms and pillars, and big stretches of solid rock. Ric:
  "look at it the whole map looks the same".
- **Remote districts, bare by design, are 38% of floor 2.** Rooms with paint and parties are about 11%, and bones
  0.5%.
- **The mobs are all in, but easy to miss or switched off.** In simulated hours on floor 2, the scare clock brought
  one to three visitors and about 15 small things. Most of them are brief: a bulge in a wall, a breath, a light
  dipping. The clock also skips anybody standing in a resident's district, even when that resident is nowhere near.
  In one run the whole hour was spent in such a district, and nothing came at all.
- **Residents live near the middle.** Each of floor 2's seven residents holds one of about 65 districts, all
  within 300 m of the floor's middle. No simulated hour met one.
- **Searchable things cluster.** There are about 425 on floor 2, one per 120 m of tunnel. But they sit in rooms and
  halls, and along a tunnel only bodies, skeletons and bags lie, so walking corridors finds far fewer.

New mobs and more things to search would not fix this. The game gives you no reason to be anywhere.

## The two games

### Single player: find your brother and lead him out

**Settled** (Ric: "single player is find your brother and lead him out. which is pretty much done").

Proposed:

- **Finding him is the exploring. Getting him out is the game.** The way back should be the hardest stretch, not
  a walk back.
- He is slower than you. He may be hurt, frightened, or noisy, and he may stop or bolt.
- What came for you on the way in has had time to notice you both.
- Ground you have learned on the way in is what you use to choose a way out.
- **Open:** is he always in the same place, or in one of several? Does he follow you, or do you have to hold on to
  him? What happens if he dies?

### Multiplayer: a vault, then out

**Settled** (Ric: "multiplayer is choose a vault that has riches, lost ancient texts, and other ones and go try to
get those things and get out").

Proposed:

- You choose a vault before going down. Each holds a kind of prize: riches, lost ancient texts, or other kinds still
  to name.
- **Getting out is what counts.** A prize you are carrying when you die is dropped where you fall, and anybody can
  pick it up, a friend or anybody else in the game. That makes the walk out dangerous and makes the others matter.
- **Open:**
  - Do all the players go for one vault, or can each pick their own?
  - Is the vault itself guarded by something, or is getting there the guard?
  - How many vaults are there, and is each prize one of a kind or found again?

## One map, always the same

**Settled** (Ric: "i want the maps to be the same always so someone can learn areas to go"). Learning the quarry
is the progression. A new player is lost; somebody who has played knows the bunker runs through to the chapel.

So the seeded quarry that grows from `ground.js`'s lattice goes. A seed may still decide what changes from game to
game (below), and multiplayer still needs every player's world to come out the same, which a fixed map already
gives.

Proposed, for how it gets made:

- **Generate once, then freeze.** Nobody can draw 51 km by hand. The area types below make floors 2 and 3 once. The
  result is written to a data file, the way the surveyed sheet is in `map-data.js`, and edited by hand where Ric wants
  something placed. After that it never changes.
- **Possibly smaller.** A map meant to be learned is better at a size a person can learn. Floor 2 at 51 km is
  bigger than the real quarries anybody walks. Size it to the game, not to the number.

What still changes from one game to the next, so a map you know stays dangerous:

- what is in each container and each vault;
- when and where the visitors come (the scare clock and the small things);
- **open:** where your brother is, which vault holds the prize this time, and which doors and ways through are
  open.

## Different kinds of place

**Settled** (Ric: "imagine a bunch of different types of areas. think manmade demon made like we dont just make
random tunels that good for one area but not the entirety of level 2").

The rule: **a kind of place is different in its shape first**, then in its light, floor, sound and who lives
there. A colour and some rubbish are not enough. That is what the districts do now, and it is why everything feels
the same.

Proposed kinds:

| Kind | Shape | What makes it its own |
|---|---|---|
| Quarry galleries | straight, pillars of stone on a grid, wide rooms | the commonest old ground; open, you can see a way off |
| Inspectors' passages | long, dead straight, walls of dressed stone | street plaques and dates; the highways and landmarks you steer by |
| Ossuary | narrow, very ordered, bone walls stacked in patterns | the stillest place; skulls in lines |
| Cellars and crypts | vaulted spine with small rooms off it | doors, niches, old steps |
| Wells and the quarrymen's footbath | a stair down to still water | fresh water, carved stone |
| War bunkers | square, concrete, doors that close | painted signs and arrows; already on floor 3 |
| Sewer and aqueduct | a channel down the middle, ledges either side | running water, echo |
| Cataphile rooms | clusters of rooms off one entrance | paint, candles, rubbish, people's camps |
| Collapse (fontis) | a bell-shaped hole, slopes of rubble | a way up or down, loose ground |
| Raw rock | low, crawling, uneven | slow, close, no light but yours |
| Flooded | sunk ground, standing water | wading slow and loud; already on floor 3 |
| The wrong part (demon-made) | too round, too smooth, ribbed; a passage that comes back on itself, rooms that repeat, a spiral down | nothing here was dug by a person |

The wrong part is used sparingly: it is frightening only because everything round it makes sense.

**The residents get places made for them.** The Choir gets a real chapel, the operator the bunker, the reader a
cellar, La Voisin and the White Lady their narrow ways, the Ankou his galleries. Somebody who learns the map learns
where *they* are too, which is the good kind of dread. It also ends the problem of never meeting one.

### Built so far (2026-12-02)

Ric: "redesign 2 and 4 please like in my plan", and "4 should take insperation from the 1st". Built:

- **One ground for every game**: `ground.js` digs from a fixed number (`GROUND`) whatever the seed. It is not yet
  frozen to a data file; that is still step 2 below.
- **Floor 2 in kinds of place**: old tunnels, quarry galleries, clumps of rooms, raw rock, cellars and crypts,
  ossuary and a little of the wrong part, with inspectors' passages straight across; then (Ric: the old tunnels
  "fine for like 25%. But then you gotta change it up") long-wall corridors, water tubes, canyons, a braided maze
  and a crack maze, read off real workings and caves, with the old tunnels cut to about a quarter. Not yet: wells and the
  footbath, sewer and aqueduct, cataphile rooms, collapses.
- **Floor 4 made new in floor 1's style**: streets, workings on ragged pillars, rooms, two chapels, bone walls.
- **The residents in their places**: the reader in a cellar, the Ankou in galleries, the Seven, La Voisin and the White Lady in raw rock, the Choir and the priest each in a chapel. The operator keeps the bunkers on floor 3. The Seven no longer lives on floor 2: since 2026-12-07 it has nests only on floors 3 and 4 (Ric: "Remove seven from floor 2").
- The project README, "Floors 2 and 4 made again", has the detail; `docs/mockups/catacombs/ground.html` shows it.

## Maps you find

**Settled** (Ric: "if its solo i like the idea of having no maps for the bottom floors but im thinking its okay
to have maps if they are findable and you cant see where you are", and "its also cool if maybe we can mark the
map").

Proposed:

- **No "you are here", ever.** You find yourself on a map by what you can see: a plaque, a pillar, a kind of place.
  The kinds of place above are what make that possible.
- **Maps come in pieces of different worth:**
  - an 1859 survey sheet, accurate but showing only what was dug by 1859;
  - a cataphile's sketch in biro, wrong in places;
  - a bunker plan, exact for its own concrete and blank everywhere else.
- **The bottom floors have none** in single player. There is no map of floors 3 and 4.
- **You can mark a map** with a pencil, the way chalk marks a wall. The marks are yours and go wherever the map goes.
- **Open:** in multiplayer, can you hand a map to somebody else? Is a map kept after you get out, or is it found
  again every game?

## What you bring out, and achievements

**Settled:**

- **Multiplayer works without accounts**, the way KONDRITE does (Ric: "kondrite shouldwork without accounts").
  Create a server, join from the list, play. That stays as it is.
- **What you bring out, and your achievements, are yours, whichever server you were on** (Ric: "you dont have to
  be in the same server to kee the stuff you bring out with you or your achievments").

Proposed, for how it is kept:

- **No account:** your collection and achievements are saved in your own browser. Nothing to sign up for. They are
  lost if the browser is cleared or you play on another device.
- **Signed in, if you choose:** the same collection is saved to the site's one account (the ATLAS login), so it
  follows you to any device. Signing in is never needed to play.
- **Known weakness:** the game runs on everybody's own page with no referee, so somebody who edits their page can
  give themselves a prize. Among friends and family that is accepted. Nothing that looks like a public leaderboard
  should be built on it.

## What this keeps and what it undoes

**Kept:**

- floor 1, the real sheet;
- the man and his light;
- the pack;
- searching;
- the cast and what each of them does;
- multiplayer's lockstep;
- the sound work.

**Undone or redone:**

- floors 2 and 3 as `ground.js` grows them;
- the districts as they are;
- `walk.test.mjs`'s one-thing-to-search-every-2-to-3-minutes rule (it holds the seeded quarry, and is measured
  again on the new one);
- the four-floor layout's numbers;
- the world map mockup, which is rebuilt from the new ground.

**Two fixes stand whatever happens**, because they are wrong now:

- The scare clock is skipped in a resident's district even when the resident is not near (`ownerAt` in `mobs.js`'s
  tick).
- Residents are seated only within 300 m of the floor's middle (`claim`).

## Order of work (proposed)

1. **The kinds of place, on floor 2.** Both games need them, and nothing else works without them. Build two or
   three kinds first and walk them before making the rest.
2. **Freeze the map.** Generate floor 2 from the kinds, write it down, then edit it by hand.
3. **Single player's loop.** Find him, then lead him out, on the fixed map.
4. **Maps you find**, and marking them.
5. **Vaults**, and getting out with what you carry.
6. **The collection and achievements**, in the browser first, then with an account.

Each step is asked about before it is started (Ric: **ask before making**).

These steps are broken into pieces, with the questions for each, in [TODO.md](../TODO.md) (2026-12-02); tick them there.
Ric's word after playing on 2026-12-02 is also there, and it is newer than this file: single player is notes from
your brother leading you to him with mobs placed to pull you away; multiplayer is five named prizes with a clue each;
and every floor's map is found on the floor above (which replaces "no maps of the bottom floors" above). That too was
replaced on 2026-12-03: everybody carries every floor's map from the start, and only floor 1's shows where you are
(TODO, "3. Maps").
