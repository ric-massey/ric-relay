# The tutorial (2026-12-20: a playable mockup; nothing in the game, waits on Ric's yes)

**The mockup** is `docs/mockups/catacombs/tutorial.html` (Ric: "Make the mockup"). It loads the real game page and lays
the house and cellar over it, so it plays with the game's own rules, pack, Guide and controls. `tutorial-pre.js` is the
daylight and the furniture, `tutorial.js` the ground, the skeleton and the steps. It saves nothing. `?at=house` starts in
the bedroom and `?at=cellar` at the foot of the ladder.

Ric: "what if. we made a full totorial. a non live world that is easy it starts in a home thats bright and you walk to a
square that looks like the downs and you go down into the basement and it has rummage and a chess and a skeliton. and it
freezes to tell you stuff you flashlight goes out in like 30 sec so you have to replace it. you go into the book to learn
about the skeliton. the skeliton hurts yoy so you have to heal", and "get and item quickly ina. chest and come back?"

This replaces "taught by the Cata Guide and the prompts, nothing more for now" (2026-12-02, TODO.md) if he says yes.

**It is a catacombs game with horror in it, not a horror game** (Ric, same day: "in reality this isnt a horror game its a
catacombs game that is puzzles. with horror", then "i say puzzle i didnt mean actual puzzle some wont really have
puzzles. but some will"). So the lesson is exploring, searching and staying alive. It has no puzzle: some prizes have
them and some won't. What every prize does have is something telling you where to go next, so it has one small one of
those, a note.

## The run: about four minutes

Your own house in Paris, and its cellar. Down with a reason, somewhere dark, trouble, something found, back up: the real
game, small.

| | Where | What happens | What you learn | Freeze? |
|---|---|---|---|---|
| 1 | Bedroom, bright | You turn all the way round, then walk to the kitchen. | you can't see behind you; your own controls, and that the menu changes them | no |
| 2 | Kitchen, bright | Your backpack is by the door, a note beside it: "There's a chest in the cellar, past the barrels." Take both; the note goes in the notebook. | the pack; papers go in the notebook by themselves; the sketchbook is for your own maps; each book says what it is when opened | **yes**, until the pack is open |
| 3 | Kitchen floor | A hatch drawn like the game's ways down. | Use, climbing | no |
| 4 | Cellar, black | Nothing but you until you click. Then you chalk a wall. | the flashlight; chalk marks stay | no |
| 5 | Cellar, a loop of passage | Rubbish and a crate to go through. One has batteries. | exploring, searching, taking | no |
| 6 | Same place | 30 s after the first thing you search (or 90 s if you search nothing), the light has faded and dies. | dim means low; changing batteries | **yes**, until you start the change |
| 7 | Same place | The light comes back, and a skeleton is standing in it. | the Cata Guide, open at its page | **yes**, until you shut the book |
| 8 | The loop | It hits you once. You are twice as fast, so you get away round the loop. | blood is your health; running | no |
| 9 | The loop | You are bleeding. | the first aid kit | **yes**, until you use it |
| 10 | Past the barrels | The chest the note told you about, with a crowbar in it. | following a paper pays | no |
| 11 | The way back | The skeleton is between you and the ladder. Two hits kill it, or go round it. | fighting is a choice | no |
| 12 | Up the hatch, then the title | You join a practice server and leave it, on the game's own screens: Become a Cataphile, pick the server, Go down, a way in, hold to talk, Menu, Give up and leave, Become a Cataphile again, Leave the server. | joining, talking and leaving; Give up and leave only goes to the title, you are still in the server | no |

## What was changed from the idea, and why

- **Servers are done, not read about** (Ric, 2026-12-22: "want them to know how to join a server", then "making you do it
  its not a last page its like taking you through the steps of joining and leaving servers"). The list holds one made-up
  server. `net` is swapped for a stand-in that never connects and `voice` for one that never asks for the microphone, so
  the lesson cannot reach a real server. The words follow the screen he is on, so a wrong turn still says something true.
  The prize's letter, which the real way in shows before the map, is left out. `?at=servers` starts here.
- **The skeleton comes before the chest, and the chest has the weapon.** Then the chest is a relief and the walk back
  means something. A crowbar does 35 and a skeleton has 50, so two hits; fists do 10, so five.
- **It opens on exploring, not a fight.** Players take whatever comes first as what the game is (the Silent Hill: Downpour
  piece).
- **Four freezes, each ended by doing the thing**, never by an OK button. Freezing neither helped nor clearly hurt in
  the one big experiment, so it is for the moments where somebody would otherwise be hit while reading.
- **The last stretch never freezes,** and says so once: "It doesn't stop for you from here." The real world never pauses,
  even in the pack. A tutorial that always froze would teach the opposite.
- **About eight words a line** (George Fan's limit). The Guide's entry is the one longer read.
- **You can't die in it.** At the last of your health the skeleton falls apart and the kit is offered again.
- **No close-up, no Borrowed, no red one, no third man.** They are kept for the real descent. The lesson never mentions
  the crown or its puzzles.
- **What the words cover** (Ric, 2026-12-20: "should we explain you cant see behind you, or the cata book, or that any
  papers you recieve go in the notebook? what about the sketchbook. there is lots of room on the page"). All four are in,
  a sentence or two each.
- **Controls, chalk and voice chat** came the same day through another session, as Ric's words there: "explaining
  controls(which need to match theirs and probably say that they are editable in settings). also need to mention
  proximity chat ... chalk explaing how chalk works would be smart". Every line names the player's own key, pad button or
  tap. Chalk had been left out of this plan, because a cellar is too small to be lost in.

## What holds it together

Fixed 2026-12-22 after playing it in the wrong order; keep these when it is built into the game:

- **Nothing can be used while it is frozen, and it never freezes on a ladder.** A climb begun then never ended.
- **The ladder is shut until the chest is done**, or the skeleton rises in the cellar while he is in the kitchen.
- **Batteries and the kit are made whole when the lesson asks for them**, so one used early cannot leave him stuck.
- **The skeleton waits until he faces some open space** ("Look around." after four seconds). Turning him to it does not
  last: the mouse or the keys turn him straight back.
- **Pack, light and chalk do nothing until he has the backpack.**
- **The menu waits in the lesson**, and says the real game doesn't.
- **At the last of his health** the skeleton falls apart for a few seconds and the kit is offered again, with no freeze.

## Getting to it

- **A button on the title, right under Become a Cataphile, that says Tutorial** (Ric, same day: "i think it should be
  under become a cataphile and say totorial. in case if people have played before but arent signed in"). Always there,
  for everybody. Nothing asks, nothing pops up and nothing is remembered, so it is never wrong about who is new.
- It is a scrap like the others, above Settings, Controls and Sign in. It is in the mockup.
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
| Its opening shows a danger, then hiding, then makes you use it. | Yomawari, Kotaku | See it, read it, get hit, beat it. |
| Players assume tutorials are safe, and it uses that to shock them. | same | The skeleton in the returning light is the one scare. |
| A guide who is in the world helped understanding (small study, nothing statistically significant). | Vacunauts thesis, HAW Hamburg 2025 | Lines could be a note on the fridge, not a floating voice. |
| Phasmophobia has a training map; players still said friends taught them more. | GameSpot and Steam posts, read as search summaries only | Teach the controls and leave the rest for playing with Ric. |

**Not settled by it:** no study found compares a separate tutorial with one woven into the game, and none is about horror
in particular. The order above is a judgment, so it needs watching: two or three people who have never played, saying
nothing to them, noting where each one stops.

## What it takes to build

Already in the game: the pack, the Guide and its skeleton page, searching, chests, the crowbar, changing batteries, the
kit, climbing, the skeleton (`wake` in `rules/mobs.js` already takes how many), your-own-world play (`?test=` does it).
Freezing is easy in a world of your own: the page stops calling `world.tick`. It must be impossible in a server.

New:
1. **The house**: bright floors, walls, a bed, a table, a window. Nothing in the game is drawn in daylight, so this is
   the biggest piece of drawing.
2. **A small made ground** for the house and cellar. The real floors are the survey or dug from a number; a hand-made
   one has to answer the same questions (`dist`, `ray`, `known`, `tight` and so on).
3. **The steps**: a list of what each waits for and says, in its own page file, with every line naming the player's own
   key, button or tap.
4. **A test** that plays it start to end, on keys and on touch, and proves none of it can run in a server.

Order: the mockup (done), then two or three people who have never played trying it, then the game.

**It is not single player coming back.** That button stays gone (AGENTS.md, "Multiplayer only"); this is one cellar with
an end, and it ends at the title.

The skeleton follows the real one (50 health, hits for 20, half your speed), but its walking is the mockup's own. Built
into the game, it should use `rules/mobs.js`.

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
