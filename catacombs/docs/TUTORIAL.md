# The tutorial (built on the branch `catacombs-tutorial`, 2026-12-20; not on `main`)

Ric played with a mockup first, then: "put it in a branch to add it. but lets keep working on it im sure there is lots of
room to improve". So it is in the game on that branch only, and goes to `main` when he says so.

| Piece | Where |
|---|---|
| The button, right under Become a Cataphile | `index.html` `#ttut`; hidden while you are in a server (`go` in `page/world.js`) |
| The lesson: the ground it digs, the steps, the words, the freezing, the end | `page/tutorial.js` |
| The house's furniture and doors, the man with no pack yet | `draw/house.js` |
| Daylight, and each room's floor and wallpaper | the floor shader in `draw/view2d.js`, while `home` is 1. It tells the rooms by the plan's own numbers, so **move a wall in one and move it in the other** |
| The locked door | ground like a wall till the key is used, then `unlock` works it out again without it (`redrawn` in `rules/ground.js`) |
| Keys drawn as keys | `keyed` and `prompt1` in `page/world.js`: `[[E]]` in a line is drawn as a key |
| The skeleton | the game's own (`mobs.bones` ticks it and nothing else of the cast; its key is `cellar`) |
| No cave air, drips or songs in the house | `world.daylight` in `sounds/sound-scene.js` |
| A start-to-end test | `test/page.test.mjs`, "the tutorial" |

- **Nothing runs until the button is pressed, and leaving loads the page again**, so none of it can be left in a real game.
- **Never in a real server**: it stops the world, which one page may not do to the others. The one at the end is made up.
- **Settings, controls and the notebook are his own**, so a key changed in the lesson stays changed. Nothing else is kept.
- **Somebody 40 seconds into a step is told where to go** (`late` in a step).
- Test links: `?test=tutorial` starts in the bedroom, `?test=cellar` at the foot of the ladder, `?test=servers` at the
  practice server.

Ric: "what if. we made a full totorial. a non live world that is easy it starts in a home thats bright and you walk to a
square that looks like the downs and you go down into the basement and it has rummage and a chess and a skeliton. and it
freezes to tell you stuff you flashlight goes out in like 30 sec so you have to replace it. you go into the book to learn
about the skeliton. the skeliton hurts yoy so you have to heal", and "get and item quickly ina. chest and come back?"

This replaces "taught by the Cata Guide and the prompts, nothing more for now" (2026-12-02, TODO.md) once it is on `main`.

**It is a catacombs game with horror in it, not a horror game** (Ric, same day: "in reality this isnt a horror game its a
catacombs game that is puzzles. with horror", then "i say puzzle i didnt mean actual puzzle some wont really have
puzzles. but some will"). So the lesson is exploring, searching and staying alive. It has no puzzle: some prizes have
them and some won't. What every prize does have is something telling you where to go next, so it has one small one of
those, a note.

## How it is written (Ric, 2026-12-21, after playing it)

"it just needs to be clear and consise", "it also needs to be more about telling you what to do. like. go pick up your
bakcpack", and "i dont want the computer to think your and idiot". So:

- **The big line is the next thing to do**: "Get your backpack." Under it, where it is or which key. Nothing else.
- **No explaining what anybody can see for themselves.** "Turn all the way round" and "you can't see behind you" came out.
- **Keys look like keys**, everywhere in the game, not only here ("put a small box over the letter that you press").
- **"Press E to interact"** at everything in the lesson ("interact with e is a very used anfd good term"). The real game
  still says what each thing is ("E pick up the batteries"), and stays that way (Ric, same day: "Keep naming things").

## The run: about four minutes

Your own house in Paris, and its cellar. Down with a reason, somewhere dark, trouble, something found, back up: the real
game, small.

The house is a hall with the bedroom, kitchen and bathroom on one side, the living room and a locked storeroom on the other.
**The backpack and the way down are in different rooms, and the key is in the backpack** (Ric: "when i see the down im going
to run stright there without getting a backpack", "maybe your backpack has a key to another room").

| | Where | What happens | Freeze? |
|---|---|---|---|
| 1 | A black page | What the game is, in three lines, and Start. | **yes** |
| 2 | Bedroom, bright | Get your backpack: up the hall, in the living room. Your own controls are on the card. | no |
| 3 | Living room | Open the backpack: the cellar key, batteries, chalk, kit. A note is already in the notebook. Each book says what it is when opened. | **yes**, until the pack is shut |
| 4 | Hall | Unlock the cellar door. Without the key it says where the key is. The key cannot be dropped. | no |
| 5 | Storeroom | The hatch, drawn like the game's ways down. Climb down. | no |
| 6 | Cellar, black | Turn on the flashlight. Mark a wall with chalk. Then, by itself, what the mark is for. | no |
| 7 | Cellar, a loop of passage | Rubbish and a crate to search. About 30 s after the first thing he searches (or 90 s if he searches nothing), the light fades and dies. | no |
| 8 | Same place | Change the batteries. | **yes**, until you start the change |
| 9 | Same place | The light comes back and a skeleton is standing in it. It walks up and hits you. Nothing opens and nothing is said. | no |
| 10 | The loop | Run. Then stop the bleeding with the kit. | **yes**, for the kit |
| 11 | Past the barrels | The chest, with a crowbar in it. | no |
| 12 | The way back | The skeleton is between you and the ladder. Two hits kill it, or go round it. | no |
| 13 | Up in the storeroom | The Cata Guide, open at the skeleton. | **yes**, until you shut it |
| 14 | The title and the lobby | Joins a practice server, goes down, tries talking, leaves the game, then leaves the server. Back is the title. | no |

**The Guide is last** (Ric, 2026-12-21: "the whole looking in your catabook needs to be at the end not as you see the
skeliton"). It used to open the moment the skeleton appeared.

## Servers are done, not read about (Ric, 2026-12-22)

"its not a last page its like taking you through the steps of joining and leaving servers". So the black page at the end is
gone. After the Guide he is on the game's own title with one made-up server in the list, and a scrap says the next thing
on whichever screen he is on. Giving up only leaves the tunnels; Leave the server is the second half, and it is taught.

- `net` is swapped for a stand-in that never connects and `voice` for one that never asks for the microphone.
- The real way in shows the prize's letter before the map. The lesson skips it: it never mentions a prize.
- "Leave the tutorial" stands where Tutorial was on the title.

## What holds it together (bugs found and fixed 2026-12-22)

- **Nothing freezes on a ladder**, and Use does nothing while it is frozen: a climb begun then never ended.
- **The way up is shut until the chest is done**, and his things are no use before he has the backpack.
- **Batteries changed early, or a kit used up, cannot strand him**: both are made good when their step comes.
- **The skeleton stands up where he is already looking**, and waits for room if he faces a wall.
- **The menu stops the lesson**, unlike the real game, and says so.
- **At the last of his health it falls apart** for a few seconds and the kit is offered again.

## What was changed from the idea, and why

- **The skeleton comes before the chest, and the chest has the weapon.** Then the chest is a relief and the walk back
  means something. A crowbar does 35 and a skeleton has 50, so two hits; fists do 10, so five.
- **It opens on exploring, not a fight.** Players take whatever comes first as what the game is (the Silent Hill: Downpour
  piece).
- **Each freeze ends by doing the thing**, never by an OK button. Freezing neither helped nor clearly hurt in the one big
  experiment, so it is kept for the pack, the batteries and the kit.
- **About eight words a line** (George Fan's limit). The Guide's entry is the one longer read.
- **You can't die in it.** The last of your health is given back as fast as it is taken (`watch` in `page/tutorial.js`).
- **No close-up, no Borrowed, no red one, no third man.** They are kept for the real descent. The lesson never mentions
  the crown or its puzzles.
- **What the words cover** (Ric, 2026-12-20: "should we explain you cant see behind you, or the cata book, or that any
  papers you recieve go in the notebook? what about the sketchbook. there is lots of room on the page"). The books are in, a
  sentence each. Not seeing behind you came out the next day (above).
- **Controls, chalk and voice chat** came the same day through another session, as Ric's words there: "explaining
  controls(which need to match theirs and probably say that they are editable in settings). also need to mention
  proximity chat ... chalk explaing how chalk works would be smart". Every line names the player's own key, pad button or
  tap. Chalk had been left out of this plan, because a cellar is too small to be lost in.

## Getting to it

- **A button on the title, right under Become a Cataphile, that says Tutorial** (Ric, same day: "i think it should be
  under become a cataphile and say totorial. in case if people have played before but arent signed in"). Always there,
  for everybody. Nothing asks, nothing pops up and nothing is remembered, so it is never wrong about who is new.
- It is a scrap like the others, above Settings, Controls and Sign in.
- It can be left at any moment from the Menu, back to the title.
- Nothing is carried into the real game: not the crowbar, not health, not batteries.

## What the research says

| Finding | Source | What it means here |
|---|---|---|
| Over 45,000 players, three games: teaching at the moment of need gave 29% more play time and 75% more levels, but **only in the strange, complex game**. The two simple ones gained nothing. | Andersen and others, CHI 2012 | Catacombs is a strange one (W walks to the mouse, light that dies, hidden health). Worth teaching. Walking and clicking need one line, not a lesson. |
| In that game, lessons at the moment they mattered beat the same lessons out of place: 40% more levels. | same | The battery lesson happens when the light dies. |
| Stopping the player had no clear effect in any of the three. | same | Freeze rarely. |
| A help button was no use in one game and made another worse (15% less play). | same | Don't lean on a help page. |
| Do it, don't read it; once is often enough; about eight words; don't call it a tutorial. | George Fan, GDC 2012 | One go at each thing. The button says Tutorial all the same (Ric): it is one you choose, so it has to say what it is. |
| "Some people will read your text, but most won't." | Luca Redwood, PC Gamer | Every step must work with the words ignored. |
| Written lessons were "disappointingly ineffective"; small places to experiment worked. | Zach Barth, same piece | The cellar is a place, not a slide show. |
| Its opening shows a danger, then hiding, then makes you use it. | Yomawari, Kotaku | See it, get hit, beat it, then read about it. |
| Players assume tutorials are safe, and it uses that to shock them. | same | The skeleton in the returning light is the one scare. |
| A guide who is in the world helped understanding (small study, nothing statistically significant). | Vacunauts thesis, HAW Hamburg 2025 | Lines could be a note on the fridge, not a floating voice. |
| Phasmophobia has a training map; players still said friends taught them more. | GameSpot and Steam posts, read as search summaries only | Teach the controls and leave the rest for playing with Ric. |

**Not settled by it:** no study found compares a separate tutorial with one woven into the game, and none is about horror
in particular. The order above is a judgment, so it needs watching: two or three people who have never played, saying
nothing to them, noting where each one stops.

## Still to do

1. Two or three people who have never played, saying nothing to them, noting where each one stops.
2. A play through on a real phone, with thumbs.
3. Ric's answers below.

**It is not single player coming back.** That button stays gone (AGENTS.md, "Multiplayer only"); this is one cellar with
an end, and it ends at the title.

## Ric's to decide

1. Does the crowbar really stay behind?
2. The game's own description still calls it "a browser horror game" (`index.html`, what search and shared links show).
   Something like "Explore the Paris catacombs by flashlight" without the word would match what he says it is.

## Sources

Read in full or in the part used, unless marked in the table:
- Andersen and others, *The Impact of Tutorials on Games of Varying Complexity*, CHI 2012.
  https://grail.cs.washington.edu/projects/game-abtesting/chi2012/chi2012.pdf
- *10 tutorial tips from Plants vs. Zombies creator George Fan*, GDC 2012.
  https://www.gamedeveloper.com/design/gdc-2012-10-tutorial-tips-from-i-plants-vs-zombies-i-creator-george-fan
- *How developers build the tutorials you skip*, PC Gamer.
  https://www.pcgamer.com/au/how-developers-build-the-tutorials-you-skip/
- *Yomawari Shows How to Make a Tutorial Meaningful and Shocking*, Kotaku.
  https://kotaku.com/yomawari-shows-how-to-make-a-tutorial-meaningful-and-sh-1742090620
- *False Starts: Why Silent Hill Downpour's Opening Is a Poor Tutorial*.
  https://www.gamedeveloper.com/business/false-starts-why-silent-hill-downpour-s-opening-is-a-poor-tutorial
- *Inside: Teaching through Level Design*. https://www.gamedeveloper.com/design/inside-teaching-through-level-design
- *Onboarding in Cooperative Multiplayer Games*, HAW Hamburg master's thesis, 2025.
  https://reposit.haw-hamburg.de/bitstream/20.500.12738/19699/3/MA_Onboarding_in_cooperative_multiplayer_games.pdf
- Phasmophobia's training, from https://www.gamespot.com/articles/how-to-use-every-item-in-phasmophobia/1100-6483618/ and
  https://steamcommunity.com/app/739630/discussions/0/2998794978540905419
