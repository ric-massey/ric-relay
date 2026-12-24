# The tutorial (built on the branch `catacombs-tutorial`, 2026-12-20; made ready for `main` 2026-12-22)

Ric played with a mockup first, then: "put it in a branch to add it. but lets keep working on it im sure there is lots of
room to improve". On 2026-12-22: "Let's make it ready for main", and `cattutorial` in the terminal opens it
(`?test=tutorial`, past the title). The title has its own button to it.

| Piece | Where |
|---|---|
| The button, right under Become a Cataphile, lettered the same as Settings, Controls and Sign in (Ric, 2026-12-23) | `index.html` `#ttut`; hidden while you are in a server (`go` in `page/world.js`) |
| The lesson: the ground it digs, the steps, the words, the freezing, the end | `page/tutorial.js` |
| The house's furniture and doors, the man with no pack yet | `draw/house.js` |
| Daylight, and each room's floor and wallpaper | the floor shader in `draw/view2d.js`, while `home` is 1. It tells the rooms by the plan's own numbers, so **move a wall in one and move it in the other** |
| The locked door | ground like a wall till the key is used, then `unlock` works it out again without it (`redrawn` in `rules/ground.js`) |
| Keys drawn as keys | `keyed` and `prompt1` in `page/world.js`: `[[E]]` in a line is drawn as a key |
| The skeleton | the game's own (`mobs.bones` ticks it and nothing else of the cast; its key is `cellar`) |
| No cave air, drips or songs in the house | `world.daylight` in `sounds/sound-scene.js` |
| A start-to-end test | `test/page.test.mjs`, "the tutorial" |

- **Nothing runs until the button is pressed, and leaving loads the page again**, so none of it can be left in a real game.
- **Never in a real server**: it stops the world, which one page may not do to the others.
- **Settings, controls and the notebook are his own**, so a key changed in the lesson stays changed. Nothing else is kept.
- **Every instruction is top left**, whatever is open (Ric, 2026-12-22: "all the instructions need to be top left"). The game's own line (E: open the cabinet, "It's locked") stays at the foot,
  as in the real game (Ric, same day, after it was moved up too: "It's suppose to be a simulation of the real game"). A page with something there makes room (page.css).
- **Somebody 40 seconds into a step is told where to go** (`late` in a step).
- Test links: `?test=tutorial` starts in the bedroom and `?test=cellar` at the foot of the ladder.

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

- **The big line is the next thing to do**: "Find your backpack.", in red on every card (Ric,
  2026-12-22). Under it, which key or where to go. Nothing else.
- **No explaining what anybody can see for themselves.** "Turn all the way round" and "you can't see behind you" came out.
- **Keys look like keys**, everywhere in the game, not only here ("put a small box over the letter that you press").
- **Every prompt names the thing, as the real game's do**: "E look in the bucket", "E open the cabinet" (Ric, 2026-12-22:
  "it says e to interact. not e to look in the bucket like it says in the game"; it was "Press E to interact" for a day).
- **What is in the backpack is explained by clicking it**, one thing a card (Ric, same day: "it should explain the stuff in
  your backpack. like make you click the stuff"). The thing asked for says its name.

## The run: about four minutes

Your own house in Paris, and its cellar. Down with a reason, somewhere dark, trouble, something found, back up: the real
game, small.

The house is a hall with the bedroom, kitchen and bathroom on one side, the living room and a locked storeroom on the other.
**The backpack and the way down are in different rooms, and the key is in the backpack** (Ric: "when i see the down im going
to run stright there without getting a backpack", "maybe your backpack has a key to another room").

| | Where | What happens | Freeze? |
|---|---|---|---|
| 1 | A black page | What the game is, in three lines, and Start. | **yes** |
| 2 | Bedroom, bright | Find your backpack. It is in the living room, and the card does not say so (Ric, 2026-12-22). Your own controls are on it. | no |
| 3 | The backpack | The red notebook, then the tab with a dot, which means a note he has not read (Ric, 2026-12-22): people say a skeleton walks in the cellar, and the chest is at its far end. **The notebook is first, then the map** (Ric, 2026-12-23). The kit is shown when he is hit, the chalk in the cellar. The sketchbook had a card until later on 2026-12-22 (Ric: "Remove sketchbook and add flashlight"). | no |
| 3a | The backpack | "Click the map.", and nothing more till it is open. Then what it is (a sheet for each floor, the X is you), and he turns to the cellar himself, by the arrow, which moves, and sees the chest, its name in red (Ric, 2026-12-23: "it should say click the map. then you click it then it eplains it and it has you navigate in the maps to the celar to see where the chest is"). Put away before he has turned to the cellar, it is asked for again. | no |
| 3b | The backpack | Find skeletons in the Cata Guide. He opens it, finds the contents and picks the page himself. | no |
| 3c | Bedroom | Get your flashlight: it is in the nightstand, which opens as the kitchen cabinet does. It goes in his hand, empty, and cannot be dropped. **The backpack, then this, then down** (Ric, 2026-12-23: "It should go backpack. Then flashlight in the nightstand. Then the tunnel"; it was first, on the floor, for a day). | no |
| 3d | Anywhere | Put batteries in the flashlight; the cellar door stays shut till he has. Then, by itself, that they run out, the light dims as they do, and they are changed the same way. The lesson switches it off again, so turning it on is still his to do in the cellar. | no |
| 4 | Hall | Unlock the cellar door (the key was in the backpack). The card names the map's key. Without the key the door says where it is. The key cannot be dropped. | no |
| 5 | Storeroom | The hatch, drawn like the game's ways down. Climb down. | no |
| 6 | Cellar, black | Turn on the flashlight. Press the key to chalk the floor or a wall, wherever he stands (Ric, 2026-12-22). Then, by itself, what the mark is for. | no |
| 7 | Cellar, a loop of passage | Rubbish and a crate to search: one thing, or 90 s without finding any. **The light never runs out down here** (Ric, 2026-12-22: "Make it so the batteries don't run out when your downstairs. We show them how to do it"); it used to die here and be changed in the dark. | no |
| 8 | Past the barrels | The chest, with a crowbar in it. It shuts itself when the crowbar is taken. | no |
| 9 | By the chest | Swing the crowbar once. | no |
| 10 | The way back | "Get to the ladder." A few metres on, a skeleton is standing in his light. It always gets one hit in (Ric: "Always one hit"): knocked down first, it comes back up through any more blows till it has. | no |
| 11 | Same place | The moment it hits him: stop the bleeding with the kit. It rests, and stands still while the pack is open; killed first, he heals after. | no |
| 12 | Same place | Kill it. Two hits with the crowbar. The ladder is shut till it is dead. Then up. | no |
| 13 | A black page | Up the ladder: "You finished the tutorial." and one button, Back to the title. | **yes** |

**The order is Ric's** (2026-12-22): "the crow bar when you pick it up should show you how to hit and then it says get to the
ladder. then the skeliton pops up and you should get hit by it. so you have to heal. after you kill it then you can leave."
**The Guide never opens by itself** (same day: "it shouldnt open the cataguide", "since the note says skeliton make them
research the skeliton page"). It was the last thing, and before that it opened as the skeleton appeared.

**The knife in the kitchen cabinet is an easter egg** (Ric, same day): no card, note or prompt mentions it. `EASTER_EGGS.md`.

## The map, the skeleton and the hit sound (Ric, 2026-12-22)

- **M shows this house and its cellar**, two sheets, not Paris ("it should be a map of the house and the secound floor").
  **Each opens whole, edge to edge** (`frame` in `papers.js`; Ric, 2026-12-23: "Make the maps zoomed out like this and make them
  look better.  Rn they start zoomed in"). They are drawn as an old survey: hatched walls and rock,
  the furniture outlined, a title, a key, a scale and a compass. It reads the plan the ground is dug from and the
  same list of furniture, so a moved wall or bed moves on the map; `sheets` in `page/tutorial.js` has the names and how large each is.
  The backpack is not on it: he has to find it.
  **They are pictures, `map/house-1.png` and `house-2.png`, baked by `tools/build-house-maps.cjs`**, as the quarry's are (Ric,
  2026-12-23: "The maps are laggy in the tutorial.   Man. I had this issue with the other maps"). The page used to draw them as
  the lesson began and hand them to a style as half a megabyte of text, read again by every folding panel each frame. Run the
  tool after moving a wall or a piece of furniture; the page test says when it is due.
  `papers.maps` lays them in place of the quarry's. Where he is shows in
  the house only, as the real map shows it on floor 1 only. In the house papers are read by daylight.
- **The skeleton is whiter than the real game's** (Ric, 2026-12-22: "more white so he is easier to see"): `white` on it in
  `raise`, `WHITE` in `draw/person2d.js`. The real ones and the Guide's photograph keep the mockup's bone.
- **The skeleton** stands 2 s before it comes (`T.hold`), rests 8 s after a hit (the real ones 3.5) and stands still while he
  has anything open ("the skeleton attacks too fast. dont let it attack yet").
- **"the guy getting hit sound keeps playing when i open things"** was the backpack's zip, opening and shutting, all over the
  game: one quick zip glides in pitch as a grunt does. The pack is leather and cloth now (`sounds/sounds.js`). First blamed on
  the skeleton hitting him while he searched, which was wrong; the page's own log of what it plays settled it.

## It ends at the top of the ladder (Ric, 2026-12-23)

"when you go up it doesn't show how to join a server. I feel like that doesn't need explained." So the lesson is over
there: a black page says "You finished the tutorial.", with one button back to the game's title (`finished` in `page/tutorial.js`).
The page came later the same day; until then it faded straight to the title and nothing said he was done (Ric: "just have it so you know
you finished it lol. like im fine with it going back to the title screen"). It has no score and no reward, on purpose. From 2026-12-22 until then he joined a made-up practice server, tried talking, and left it
again. **Nothing teaches Talk now**; its key is under Controls.

## What holds it together (bugs found and fixed 2026-12-22)

- **Nothing freezes on a ladder**, and Use does nothing while it is frozen: a climb begun then never ended.
- **The way up is shut until the skeleton is dead**, and his things are no use before he has the backpack.
- **A kit used up cannot strand him**: it is made good when its step comes. Batteries dropped before theirs are back in the pack.
- **The skeleton stands up where he is already looking**, and waits for room if he faces a wall.
- **The menu stops the lesson**, unlike the real game, and says so.
- **At the last of his health it falls apart** for a few seconds and the kit is offered again.

## Played through on a phone and with a controller (2026-12-23)

Ric: "go through and make sure it runs smoothly and effectively- Test for the tutorial for being good with controller too and for
phone." Played start to end in Chromium three ways: an emulated phone upright, one held sideways, and a made-up controller. The
walking between places was skipped, and nobody has held a real phone or pad for it. What was wrong, and is not now:

- **The game stopped the first time each light was used**, over half a second on Start and a second at the ladder (measured
  without a graphics card). Each light now draws one pixel as it is finished, behind the loading page ("The light
  on Windows" in the README). This is the real game's fix too.
- **Start could not be pressed with a controller**, nor with Enter: its page is hidden at first, so it never took the focus.
- **On a phone the search lay under the lesson's words**, with the flashlight, batteries and crowbar to take. Every page makes
  room for the words now, upright and sideways (the end of `page/page.css`).
- **Sideways**, the list under the batteries went off the top of the screen with Use on it, the pack was too small to tap, the
  words lay over his head, over the map's back arrow and over Become a Cataphile, and Talk lay over Put away.
- **"Tap Map"** named a button phones don't have. It says the map is in the backpack.

**Use on a phone says what it does** (same day: "Should look more like the games e for interact thing. It should tell you what your
doing"): the key and the words of the E line, "Use open the nightstand", at the bottom in the middle, all over the game.

## What was changed from the idea, and why

- **The skeleton comes after the chest** (Ric, 2026-12-22), so he has the crowbar and has swung it. A skeleton has 50 and the
  crowbar does 35: two hits.
- **It opens on exploring, not a fight.** Players take whatever comes first as what the game is (the Silent Hill: Downpour
  piece).
- **Each freeze ends by doing the thing**, never by an OK button. Freezing neither helped nor clearly hurt in the one big
  experiment. Only the first page and the last freeze now: the batteries' came out on 2026-12-22 and the kit's on 2026-12-23 (Ric: "you
  dont have the game paused to do the medkit").
- **About eight words a line** (George Fan's limit). The Guide's entry is the one longer read.
- **You can't die in it.** The last of your health is given back as fast as it is taken (`watch` in `page/tutorial.js`).
- **No close-up, no Borrowed, no red one, no third man.** They are kept for the real descent. The lesson never mentions
  the crown or its puzzles.
- **What the words cover** (Ric, 2026-12-20: "should we explain you cant see behind you, or the cata book, or that any
  papers you recieve go in the notebook? what about the sketchbook. there is lots of room on the page"). The books are in, a
  sentence each (the sketchbook came out on 2026-12-22). Not seeing behind you came out the next day (above).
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
| In that game, lessons at the moment they mattered beat the same lessons out of place: 40% more levels. | same | The batteries went against this on 2026-12-22, at Ric's word: they are put in once, by daylight, and the light never dies. |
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
