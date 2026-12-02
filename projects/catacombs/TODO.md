# Catacombs — to do

Ric's list for the game (started 2026-12-02: "a todo list for catacombs. it will also have a bugs section"; then
"todo will be directions but more detailed"). [DIRECTION.md](DIRECTION.md) is the *why*; this file is the *what next*.
On 2026-12-02 Ric played it and said everything he thought in one go; his words are quoted under each item, and
**where they differ from DIRECTION.md, these are the newer word and win.**

**Ask before making** still holds: an item is something to talk about, not permission to build it. Items marked
**Ask** need an answer from Ric first. When a piece is done, tick it and say in a line what was done and where.

How to add one: a short line in plain words, then anything Ric said about it in quotes, with the date.

## Bugs

Found and not fixed yet. Say where it happened (floor, single or multiplayer, phone or computer) and what you did
just before. Fixed ones move to the README with the fix, and come off this list.

- [ ] **The game freezes while running around** (2026-12-02: "running around a bunch the game did keep freezing and
      that i thin was it loading in mobs"). Likely the residents being seated or spawned when you come near
      (`claim`, `spotIn`, `nearAny` in `mobs.js` search thousands of spots at once). Measure first: time each tick
      while walking a long route, find the spikes, then spread or precompute the work.
- [ ] **The acolyte screams wrong** (2026-12-02: "a guy … putting candles down he never attacked me and begam screaming
      super weird … the sound is all fucked up"). That is the acolyte (candles, never attacks). Find which cue played
      as a scream and why; check it in the listening room.
- [ ] **The sound in general** (2026-12-02: "the sound needs alot of work", "sound is really pissing me off rn").
      The worst so far is **the stone footsteps** (Ric: "i think is the super annoying one"); he needs to hear more of
      the rest before saying which. A pass through `sounds/listen.html` with Ric, writing down each one that is wrong,
      is the way in.
- [ ] **Mobs are too rare and too random** (2026-12-02: "I have ran into 2 that worked the way intended. but it takes
      me forever to even get to the point that im running into them and even then its random"). Measure how long a
      player walks before meeting each one, and which of them never showed up properly. Ties in with placing them
      on purpose (single player, below).

## What we still need to figure out, in order

Ric, 2026-12-02: "analyze the game and everything i said … make a list in order and you can order it". These are the
decisions that have to be made before the To do below can be built, read off the game as it stands (README, `core.js`,
`mobs.js`) against what Ric said. Ordered so that each one's answer is there for the ones after it: the shape of the
two games first, then the map everything is placed on, then what is placed on it, then how it feels, then the website.

1. **One rule for health.** Today he has no number: he is a whole (1), a crowbar takes a third, "three blows kill", and
   nobody sees it except as blood. Ric gave a bullet **75 damage**. Is that 75 out of 100 (a bullet leaves you a
   quarter, so one shot does not kill and two do)? And do the hooded men's rounds do the same 75 to you?
2. **What single player is, next to multiplayer.** The game was built as "multiplayer only, one world, nothing may
   pause it". Now single player has its own story. Is single player a world of one that can pause? Can friends play
   the brother story together? Reaching him was planned at "10+ hours"; does single player save and carry on later,
   and how long should a whole game take? What happens when you die in single player: go in again from the top with
   the world as you left it (as now), or start over?
3. **The map's size and the floors that are left.** Everything below (your brother, the notes, the five prizes, the
   keys, the found maps) is placed on fixed spots, so the map has to be settled first: how big each floor is (smaller,
   to be learned?), whether floor 3 is redone in kinds of place, which kinds still come in (wells, sewer, cataphile
   rooms, collapses), and then freezing it.
4. **Your brother, all of it.** Where he is (always the same place). Is that the round hall at the bottom that ends the
   game today ("His flashlight is still on" is a placeholder)? How many notes, on which floors, and what they say
   (the story is Ric's to write). How he follows you, how fast, what he does when something comes, and how he can die.
   Which exits count as getting out: any of the six shafts? What the win looks like with him, and with only his
   necklace.
5. **The five prizes, one at a time** (Ric: "we will have to go through each individually"): where each is, what its
   clue paper says, which need a key (and where the key is) or a boss, and what each does while carried (the ledger's
   exits and safe rooms). Who hired you for each, and where you hand it over. The drug's field, cow and burning, and
   what the others in the room see.
6. **Multiplayer's rules round the prizes.** Five prizes and no two players the same: is a server five players at
   most, or can the rest only aid? How you say you are aiding somebody, and what counts as "getting it with him" for
   the award. If the one carrying it dies and an aider picks it up, who gets it? Can somebody not aiding steal it?
7. **Every monster, one at a time** (Ric's pass): what each does, how it attacks, which are **bosses** (and which prize
   each guards), which can be killed (the thing cannot be, today), what each drops, and how each touches the brother
   story and the prizes. The swallower and the cataphiles are already decided (below).
8. **Where the monsters are, and how often you meet them.** Single player places them to pull you off the notes'
   trail; is multiplayer placed the same way, or left as it is? How long should you walk before meeting something?
   This is the answer to "it takes me forever … and even then its random".
9. **The items, about thirty, each with a reason.** Today there are about twenty: the kit, chalk, batteries, candles,
   matches, oil, a lantern, the headlamp, bones, skulls, tins, bottles, the cross, the totem, sketchbook pages, the
   notebook, the map and five swung weapons. Which stay, what each is for (the cross and the totem have no use yet),
   and the new ones: guns, bullets, keys, notes, clues, found maps, the necklace, monster drops. How rare guns and
   bullets are, whether any gun can be found or only taken (the hooded man's, with 4) or won (the roulette table's,
   with 2), and how far a shot is heard. How many sticks of chalk you start with, now one is 50 marks.
10. **The roulette table.** It is parked as a first-person scene. Does it come back in the top-down game first, and
    where is it?
11. **Maps in the hand.** Where maps 2, 3 and 4 lie on the floor above theirs, and how exact each is. Which clues carry
    a piece of a map, and of what. How a pencil mark is made and how many a map takes; how a map is handed over; and
    which marks your brother left, where.
12. **Stamina.** How long a sprint lasts and how fast it comes back, and how you know it is running out, since health
    shows only as blood (breathing, his pace, a bar?).
13. **Holding and using things.** What "in your hand" is: one hand or two, the light in the other, how a thing gets
    from the pack to the hand and back, and what each item does when used.
14. **Phone and computer.** What each must do the same and what may differ, then going through every screen and
    action on a phone. First person stays a computer-only later step?
15. **Sound.** The stone footsteps first; then the listening-room pass, writing down each sound that is wrong, the
    acolyte's scream among them. Exit music is still undecided.
16. **Signed in: awards, the necklace, the collection.** The future project: the sign-in page, where the awards show
    in the terminal, keeping the necklace (both colours) and the prizes. Is anything else kept between games
    (DIRECTION.md's "what you bring out")?

## To do

### Already done (2026-12-02)

- [x] One ground for every game: `ground.js` digs from `GROUND` whatever the seed.
- [x] Floor 2 in kinds of place; floor 4 made new in floor 1's style. README, "Floors 2 and 4 made again".
- [x] The residents in places made for them, the same districts every game (`SEAT`).
- [x] The scare clock comes in residents' districts too; residents are no longer seated only near the middle.

### 1. Single player: notes lead you to your brother, mobs pull you away

Ric, 2026-12-02: "singleplayer has all the same mobs and sounds but it has notes to find your brother and when you find
him you have to lead him to an exit and you win. the mobs should be placed carefully to take you away from your
brother but the notes bring you to him. just pieces of paper you leave."

- [ ] **Notes from your brother**: pieces of paper he left, each pointing on toward him. A trail through the floors.
- [ ] **Choose where he is** on the fixed map, and lay the trail of notes down to him.
- [ ] **Mobs placed on purpose**, not at random: set so they draw you off the trail and away from him.
- [ ] **Leading him out**: once found he follows you to an exit. Reach an exit with him and you win.
- [ ] **If he dies, you still have to get out, and take his necklace with you** (Ric, 2026-12-02).
- [ ] **Getting out with only the necklace is a win** (Ric, 2026-12-02), and you can wear the necklace in the game;
      signed in, you keep it.
- [ ] **If you both get out, he gives you his necklace too, in a different colour** (Ric, 2026-12-02).
- [ ] **He is always in the same place** (Ric, 2026-12-02), like the prizes.
- [ ] Everything new goes through `act` and `save`/`load`, as the rules already do.

### 2. Multiplayer: pick a prize, take its clue, get it, get out

Ric, 2026-12-02: "your going in for a goal … you choose one before you load into the game. and that paper is with you.
they will always be in the same spots. some you may need keys to get to or have to get through certain bosses."

- [ ] **Choosing a prize** before loading in. You start with its clue: a piece of paper saying where it could be.
- [ ] **Somebody hired you** to bring it out: that is why you are going after any of them (Ric, 2026-12-02). Getting
      out with it means taking it back to them.
- [ ] **The prizes**, always in the same spots:
  - [ ] **The King's Crown** — worth millions; searched for and never found; said to be buried with him.
  - [ ] **The Holy Grail** — "something that needs no definition".
  - [ ] **The Smuggler's Ledger** — a waterproof logbook hidden by 18th-century bootleggers; it shows secret exits,
        safe rooms, or corrupt city officials. (Whether it shows them in the game is decided in the prize-by-prize pass below.)
  - [ ] **The encrypted hardware wallet in a case** — worth millions, lost when the cartel chased a man into the
        catacombs.
  - [ ] **The drug** — lost in WW2, said to give pure euphoria with no side effects. Two ways it ends (Ric,
        2026-12-02):
    - [ ] **Take it and you die.** You are in a nice field, maybe with a cow; then everything starts to die, catches
          fire, and the screen gets very bright. Anybody else in the room sees you standing there, then catching fire
          and burning.
    - [ ] **Or carry it out** to the person who hired you, like any prize.
- [ ] **Keys** for the prizes behind locked ways, and **bosses** that guard some.
- [ ] **A pass through each prize with Ric, one at a time** (Ric: "we will have to go through each individually"):
      where it is, its clue, whether it needs a key or a boss, and what it does when carried (the ledger's exits and
      safe rooms, for one).
- [ ] Getting out with the prize is the win; dying with it drops it where you fall (DIRECTION.md).
- [ ] **Each player picks their own prize, and no two the same** (Ric, 2026-12-02): the menu tells you what the others
      are going for. If somebody is going for the crown you cannot, but you can choose to **aid** him in getting it.
- [ ] **The award**: whoever gets a prize out, and anybody who aided him, gets the award, **but it is only kept if you
      are signed in** — probably as an award on Ric's website (the site account). Not signed in, the game still looks
      like it gave you the prize, but the browser does not save it. The awards are shown somewhere in the terminal
      (Ric, 2026-12-02). **Future project:** the sign-in page needs working out first (Ric: "i need to figure out the
      sign in page this is a future project maybe").

### 3. Maps, in both games

Ric, 2026-12-02: "the first map shows you where you are. you can find the 2nd map on the first floor. you can find the
3rd map on the 2nd floor and 4th map on the 3rd floor. sometimes clues have parts of maps." This replaces
DIRECTION.md's "no maps of the bottom floors in single player".

- [ ] Floor 1's map shows where you are (as it does now).
- [ ] Floor 2's map is found somewhere on floor 1, floor 3's on floor 2, floor 4's on floor 3.
- [ ] **The found maps (2 to 4) do not show where you are** (Ric, 2026-12-02). But a map can already carry marks:
      in multiplayer, from other players who used it; in single player, marks left by your brother.
- [ ] Some clues carry a piece of a map.
- [ ] **Pencil marks on maps**, and they stay on the map: "if you die or give your map to someone else they need to
      see it". So a map can be handed over and dropped, marks and all, and marks are the same for every player
      (through `act`).

### 4. Items, weapons and what you get

- [ ] **About 30 items, each with a reason** (Ric: "almost every item needs a reason and more items probably need to
      be added, probably around 30 items"). List what there is now and what each is for; cut or give a use to any
      that has none; then propose the new ones to Ric before making them.
- [ ] **Weapons are hard to find, bullets harder** (Ric: "weapons need to be sought after and bullets even more").
      Lower how often they turn up in searches; measure it.
- [ ] **Take a hooded man's gun when you kill him** (Ric: "if you kill a hooded guy you should be able to take his
      weapon"), with **4 rounds** in it (Ric, 2026-12-02).
- [ ] **Killing monsters gives you things with benefits** (Ric: "you should get things for killing monsters that have
      benefits"). What each drops comes out of the monster pass below.
- [ ] **Polish holding things, moving them to your hand and using them** (Ric, 2026-12-02).
- [ ] **The Russian roulette table's winnings: the cross, and the gun with 2 bullets. A bullet does 75 damage.**
      (The table is the parked spiritists' table in README, "Later: the spiritists' table in first person".)
- [ ] **Chalk: 50 marks per stick** (Ric: "chalk needs to have a draw limit of 50 shapes"; "50 per stick"). A
      stick is used up after 50.

### 5. Every monster, gone through one by one

Ric, 2026-12-02: "i need to go through all the monsters with an llm to figure out exactly everything they do and how
they effect the stories and what they can do how they attack everything. most are done but some need worked on."

- [ ] **A session going through the whole cast with Ric**, one at a time: what each does, how it attacks, how it
      touches the two stories (your brother; the prizes), what it drops when killed. Start from `mobs.js`, the README's
      batches and `docs/mockups/catacombs/characters.html`, and write the answers into the README.
- [ ] **The swallower steals something** (Ric's example): it takes something from you — **never your main map**, but
      other maps can go — and puts it on the floor **above** you, where you were swallowed.
- [ ] **Cataphiles can be swallowed too** (Ric, 2026-12-02): they lose something themselves, and what they lose ends
      up on the floor next to the swallower.

### 6. Stamina

- [ ] **A stamina meter** (Ric: "there needs to be stamina"). Sprinting spends it; walking or standing gets it back.
      **Only sprinting spends it** (Ric, 2026-12-02). Keep the rule that you
      can always outrun a cataphile ("never faster than 85% of the fastest you can run right now" already reads
      your current speed, so it will follow stamina).

### 7. Phone and computer

- [ ] **Built for both** (Ric: "the game needs to be built for mobile and for pc"). Go through every screen and every
      action on a phone: moving, running, the pack, searching, chalk, the maps and their pencil, typing a number at
      a phone, multiplayer menus. Write down what cannot be done with a finger, then fix it.

### 8. Still from DIRECTION.md

- [ ] More kinds of place on floor 2: wells and the footbath, sewer and aqueduct, cataphile rooms, collapses.
- [ ] Freeze the map: write floor 2 down as data and edit it by hand (today `ground.js` digs it from `GROUND`).
- [ ] The collection and achievements, in the browser first, then with an account.

### Also open

- [ ] **Cataphiles' new look** — waits on Ric: `docs/mockups/catacombs/cataphiles.html`.
- [ ] **The spiritists' table in first person** (parked 2026-12-01): the candle layer, the chairs, the resting hands,
      then the rewrite of `TABLE` in `table-play.js` (README, "What is wrong in the pictures").
- [ ] Sound waiting on Ric: exit music; the chest cue (door/key candidates in `sounds/listen.html`); the fleeing
      cataphile's whimper (S191–S193); the whisper-yell take; the operator's named callers (maybe never).
