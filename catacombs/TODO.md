# Catacombs — to do

Ric's list for the game (started 2026-12-02: "a todo list for catacombs. it will also have a bugs section"; then
"todo will be directions but more detailed"). [DIRECTION.md](docs/DIRECTION.md) is the *why*; this file is the *what next*.
On 2026-12-02 Ric played it and said everything he thought in one go; his words are quoted under each item, and
**where they differ from DIRECTION.md, these are the newer word and win.**

**Ask before making** still holds: an item is something to talk about, not permission to build it. Items marked
**Ask** need an answer from Ric first. When a piece is done, tick it and say in a line what was done and where.

How to add one: a short line in plain words, then anything Ric said about it in quotes, with the date.

## The Mechanic's Cap (2026-12-24)

- [x] **The second prize**: the city hires you to fix a generator, a pump and a floodgate. `docs/MECHANIC.md`. Open to everybody since 2026-12-25.
- [ ] **Ask: its monsters.** No Borrowed and no red ones; the rest of the cast is as it was (Ric: "dont worry about the mosnters yet").

## The red ones (2026-12-24)

- [x] **Many, not one** (Ric: "there are hundreds down there"): laughing on floor 3, one on everybody's back at once, hit off, a hand
  or face in the pack with none near, none in the crypt, and 20 to 30 after you at a way up with the crown. README, "The red ones".
- [x] **Bug: the hand sliding out of the pack** left its fingertips hanging outside. Fixed in the game and the preview.
- [ ] **Ric to play the way out**: how many get to you and how hard it is to outrun them is all in `MOBS.red.rush`.

## No director; the monsters are the prize's (2026-12-16)

Ric: "removing the director might be the good choice because the borrowed and red one are suppose to be the scary
monsters in the kings crown with the skelitons and the burried man being the jumpscares", and before it, "we do a bit
of a pivot the mobs are made for specific prizes". Built the same day: README, "No director".

- [x] **The director is out.** The Borrowed (floor 2) and the red one (floor 3) come by their five-minute arrival, then
  again 10 to 15 minutes after each visit ("On a fixed gap").
- [x] **The wisp and the Court of Miracles are switched off** ("Switch both off").
- [x] **The third man comes with the red candle**, and if it burns down in your hand he is there ("if the candle goes out
  by running out then he jump scares you"). **The red candle lasts 4 minutes** (3 until 2026-12-17: "Bump the red candle to 4 min now since it blocks you").
- [ ] **Ric to look at: the third man's full-screen close-up** (Ric: "we will need a full screen draw up for him"). Drawn
  2026-12-16 as close-up 55 in `docs/mockups/catacombs/characters.html` (his card, "Play the close-up") and in the game
  the first time the red candle burns down in your hand. Say what to change; it is changed in `closeups.js` first, then
  baked (`bake-characters.py --only 55`, which now runs on the Mac with Chrome) and copied (`make-closeups.mjs`).
- [x] **The Borrowed's lines are wired**: "I'm behind you" (his note says it), "Don't go in there" at the Rue d'Enfer plaque, "Don't
  leave me" by any way off floor 2 (both moved 2026-12-17).
- [x] **Their takes**: made 2026-12-16, three of each, playing at random (docs/AI-SOUND-BRIEF.md, batch K). Decided
  (Ric, 2026-12-17: "I thought were already decided"); nothing waits on them.
- [x] **The chest in the cellar, and his prints lead back out to him** (2026-12-17). Ric: "when they pick up the chest the
  green footsteps lead back out and you have to go back into the maze and follow the footsteps for a while. Untill you
  stumble on his body"; asked, "About 1.5 minutes", "Move the chest back there in one of those ways. Instead of it being
  in the first room", "Same every game", and if the candle dies first, "Note marks his body". His body never moves
  ("not make it so he is moving around"). README, "Since 2026-12-17 the chest is in the cellar".
- [ ] **Ric to try: the walk from the chest to him.** 124 m past the plaque, about 90 s, to a small room off the tunnel.
  Say if it is too long, too short, or ends in the wrong kind of place (`tools/third-trail.mjs` picks it).
- [x] **The sound of the third man's mound** (Ric, 2026-12-17: "A sound will need to be made as well", "add the sound to
  the todo"): earth heaped fast across a passage, heard by anybody within 20 m of it (Ric: "Anyone within 20m"), and its
  drop when the candle goes out. The rules already say `thirdmound` and `thirdmoundfall` with where; sounds.js plays
  nothing for them yet. A generated take with a long prompt, then the listening room. **Made 2026-12-17**: three takes
  each of `tm-mound` and `tm-mound-fall` (docs/AI-SOUND-BRIEF.md, batch L); Ric picked take 2 and take 3 the same day
  ("Clip 2 for mound", "Clip 3 for mound fall"), and the shovel scrape went ("Remove scrape sound").
- [x] **A rumble under the mound as it comes up** (Ric, 2026-12-17: "add in a rumble sound to be put in when the mound
  appears"): low, through the floor, with the little screen shake it already has (`tremor`, page/loop.js), on
  `thirdmound`. **Made 2026-12-17**: three takes of `tm-rumble`; Ric kept take 1 ("Clip 1 for
  rumble"), playing with the shake.
- [ ] **Ric to try: the third man's mound** (built 2026-12-17; README, "His mound"). Behind you with a partner 10 m back,
  else in front of you late in the candle. On floor 2 a way round in front is 80 m or more nearly everywhere along his
  trail, so the front one comes at 60 s left and blocks the trail until the candle goes out: say if that is too hard.
- [ ] **Ask: the pivot.** Which prize each monster belongs to (docs/CAST-AND-FEAR.md, "A first sort of the cast by story"),
  which stay everywhere, and whether another prize's monsters wait in their places before that prize is built.

## Saving a server's game (2026-12-16)

Ric: "saving needs to somehow be implimented", then "it should be a save button. i like the idea of continuing on a
save", and on who: "lets just do host only". **Built 2026-12-16** ("build all of them plz"; README, "Saving a game";
docs/ACCOUNTS.md, "Saved games"). Live once Ric runs `atlas/supabase/migrations/20261216120000_catacombs_saves.sql`
(below); until then Save says it didn't save.

- [x] **A Save button, the host's only.** Whoever is hosting right now can save, including somebody who took the server
  over when the host left; guests cannot. The save is the whole world (`world.save()`, about 65 KB gzipped ten minutes in).
- [x] **Carrying on from a save.** The host reopens it as a server, and its players come back as who they were, with their
  own packs and papers (each player's papers are in the world, so nothing extra is needed). Somebody new joins as a late
  joiner does today and is handed the team's papers (`handOn`), but cannot save, since only the host saves.
- [x] **Ask: how a page knows it is you.** Claude's suggestion: by account if you were signed in, else a ticket kept in
  the browser when the save was made, else picking your name from the save's players (only ones not already taken).
- [x] **A save is the host's own, on their account** (Ric, 2026-12-16: "you should only be able to see the worlds you
  saved.. it shoulod only be if you have an account"). Saving needs the host signed in; your saved games list shows only
  the ones you saved, and nobody else's. Someone who takes the server over and saves makes a save of their own (so a game can split in two). Kept with
  the site account (Supabase, a few hundred KB a game: free into the thousands, so an unplayed save is thrown away after a
  while, and a finished one goes). This replaces the same day's plan of one save per game on the room service.
- [x] **Settled** (Ric, 2026-12-16: "doesnt save by itself you can save 3 you come back where u stood with everything
  you had. im not sure 90 dats seems more than enough"): no saving by itself, only the button; three saves a host; you
  come back where you stood with everything you had; a save unplayed for 90 days is thrown away.
- [x] **Also settled** (Ric, 2026-12-16): with three saves already, Save asks which to replace. **The crown counts if
  it is got after carrying on** ("still had to go through it all").
- [x] **Saves must load into an updated game** (Ric: "it just really needs to know where you are what stuff you had and
  the mobs ... the saves should be able to load into an updated one too. i wont publish a new prize till its at the
  point it can be saved"; then "yes do it that way"). Save only what matters (each player's place, health and
  pack, what lies on the floor, the prize's progress, and each monster's kind, place and health), never the whole
  world, then make a fresh world on the new rules and put it all back. A monster the update removed is left out; a
  save the game can no longer read says so, and an update that changes what a save means brings a small converter.
- [x] **To build before it goes online** (Claude's list, 2026-12-16):
  1. The rules: write a save (players, floor, prize progress, monsters, with a version number) and load one into a fresh
     world; a test that a save comes back the same and that one missing a monster still loads.
  2. Hosting from a save: the host opens it as a server, its players come back as who they were (account, then this
     browser's note, then picking a name), late joiners as today.
  3. Keeping them: a table on the site account, each account seeing only its own, three at most, a size cap, and the
     90-day clean-up (the claims Action can do it). Ric runs the migration.
  4. The page: Save in the menu (signed out: Sign in to save), which to replace at three, leaving asks to save, your
     saved games in the list, "Who were you?", and what it says when a save fails or is too old.
  5. The crown check across a save: the checker has to trust the locks opened before it, so a save is checked like a
     prize moment (the world at the save is fingerprinted and replayed), or a page could make up a save.
  6. Docs and tests (README, AGENTS.md, ACCOUNTS.md).
- [x] **Mockup**: `docs/mockups/catacombs/saving.html` (2026-12-16), four pictures: the host's menu with Save the game
  (leaving asks to save first), a guest's menu, your own saved games above the server list, and "Who were you?". Built
  from it.
- [x] **Ric: run the saves migration** (done, Ric 2026-12-16) (`20261216120000_catacombs_saves.sql`, the ATLAS migrations Action, `check`
  then `apply`), after the accounts one.
- [x] **A player who leaves a carried-on game and comes back the same session is offered again** (Ric, 2026-12-16:
  "offer them their old player"; README, "Saving a game"; `test/keep.test.mjs`).

## Out with the crown: the complete screen (2026-12-10)

- [x] **Built into the game, all four (Ric, 2026-12-10/11)**: the three pages (`draw/crown.js` `award`), who earns it
  (`rules/crown.js` `saw`, `test/earn.test.mjs`), finished servers (`rules/multi.js` `over`, the room service's `done`,
  the lobby's `noRoom`), and wearing it (`draw/person2d.js` `worn`, the fourth number of `dress`), drawn as
  `docs/mockups/catacombs/crown.html`'s `drawnCrown` (Ric, 2026-12-11: "the one that claude just edited thats the crown i
  want to use for equiping it"). **Still open:** the room service's `done` needs `npx wrangler@latest deploy` before a live
  list shows "finished" (until then the host still turns joins away). The accounts work is on `main` (checked
  2026-12-11), so a crown is kept on the account and only an account's crown is worn.

- [x] **The complete screen** (Ric, 2026-12-10: "lets work on the rewards a complete screen when you get out with the
  crown"): three pages (Ric, same day: "the letter. then the crown almost all by itself. and then the list of all the
  stuff"): Garnier's last letter; the crown on the dark with its name (in the title's blackletter, Ric: "Use
  blackletter") and one line, holy light turning behind it for those who never died (Ric: "crasy holy light rotating from
  behind it"); then the register of who brought it
  out, the run, and wearing it, set like the Cata Guide's pages and read by the flashlight as every paper is (Ric: "the
  page also should look more like the other page assets in the game"). Closing it ends the game for everybody. Every way on and choice is a paper scrap
  (`draw/scraps.js`), not a button (Ric: "the button style is phasing out"). Mockup: `docs/mockups/catacombs/complete.html` (change it first, then the game).
- [x] **The summary page** (built 2026-12-20, Ric: "we need to put this in the game now"; Ric, 2026-12-20: "when its finnished everyone can see where everyone traveled. like a strava
  map almost lol. and with the different colors", then "i want it to match the final pages ... it should be like a
  summary. maybe even say how many batteries and candles you went through"): mocked up in
  `docs/mockups/catacombs/complete.html`, "The summary", for Ric to look at: the last page, after the list, with the
  route map and what each of you used (batteries changed, candles lit, matches struck, chalk marks, things thrown). To
  build: note every player's place and floor every couple of metres and count those five as they happen, give each
  player their pencil when they first come down (`INKS` in draw/route-map.js, twelve, then dashed), keep both in a
  save, and hand them to late joiners and anybody reconnecting; "3 floors down" should then be counted, since somebody
  may have gone to floor 4.
- [x] **Who earns the crown** (Ric: "when the crown leaves everyone gets rewarded ... we need to talk about ways to
  make it so someone cant jump in and do nothing to get it"; then "if they were in a certain decently large vecinity
  of a puzzle when it was accomplished just one they get the crown"): near any one lock when it opens (the skull wall,
  the plaque, the bone wall, the crown lifted), **40 m on the same floor**, past the voice chat's 30 m (Ric: "is 40m above
  the speaking range? if so i think 40 m is good"). **And still on the server when it comes out** (Ric: "they have to be
  in the lobby when the crown is leaving"): near a lock and then gone, nothing. Nobody near any: the letter and a
  "Present" stamp, no crown. Needs `rules/crown.js` to record who was near each, saved.
- [x] **Nobody joins once the crown is lifted** (built: `over` in multi.js, the room service's `done`, the lobby's `noRoom`; needs the deploy above) (Ric, 2026-12-10: "you cant join once the [crown] is lifted it should just
  say that it was already finished"): the server list shows it crossed out, "finished", like a full one
  (`docs/mockups/catacombs/servers-scraps.html`, `done`); the room service would need to carry it.
- [x] **Wear it** (built, and different from this line: it is `drawnCrown` from crown.html drawn at every angle, not the crown's picture made small; only an account's crown is worn, chosen under "Cosmetic items" on the page about you) (Ric, 2026-12-10: "if they get the crown in th reward screen then they get to wear it on them. it will
  be a new item they can wear in futire stuff"): on his head, the crown's own picture made small as the King wears it.
  **The shimmer**: "if they survived the entire time then the crown should always have a shimmer effect on even in
  game": never died that game, it shimmers everywhere; died once, still.
- [x] **Keeping it** (built: the award says "You received the crown as a cosmetic item!" and, signed out, offers Log in or make an account) (Ric, same day: "if they are not logged in it will say loggin or make an account to not loose your
  reward. (it should mention it saves ur data in browser and you doint need to make an account to enjoy the game.)") (then, the same day: "remove the dont need an account thing"):
  kept in the browser; signed in, on the site account, and then the screen says nothing about accounts (Ric: "if they
  are signed it it shouldnt say the whole login thing"). No wear-or-keep choice on the screen: it says "You received the
  crown as a cosmetic item!" Ties to "The award" further down (only kept signed in).

## The Cata Guide's monsters (2026-12-09)

- [x] **The book for the mobs, only the active ones, looking good and like the notebook** (Ric, 2026-12-09): a mockup
  running the game's own `draw/guide.js`, `docs/mockups/catacombs/guide.html`. README, "The Cata Guide, the monsters' half".
- [x] **In the game** (Ric, 2026-12-10: "you can add it to the game"): a fourth book in the pack's sleeve, spine out right of the sketchbook, sliding out on a hover.
- [x] **The Cata Guide is done** (Ric, 2026-12-11: "cata guide is done"). Was: a key of its own, the accounts and margin notes in Ric's words, and the items' half.

## The King left lying (2026-12-08)

- [x] **No King hunt after the crown; inspecting the skeleton is the optional scare** (Ric, 2026-12-08: "I want the final
  challenge to be finding your way out of the catacombs, not surviving a persistent boss encounter", "His sprite is also
  incorrect"): the torches still die and nothing rises; E: inspect the skeleton, once a crown, plays the skeleton's jump
  scare and stands him up as an ordinary wall dead that keeps to the crypt. `kingHunt` removed. README, "The King left lying".

## Encounter arrivals completed (2026-12-07)

- [x] **Five minutes into floor 2: the Borrowed; five into floor 3: the red one** (Ric). Personal, continuous floor timers; once per game, kept in saves, reset on leaving before the arrival. Later visits kept the ordinary director, until it went on 2026-12-16 ("No director", above): they come on a fixed gap now. README, "Five-minute first arrivals".

## Crown polish completed (2026-12-03)

- [x] **The pack and searching, polished** (2026-12-05, Ric: "The idea of keeping it clean and minimal is important to me"): a search's slots say how much (Matches (7)); a full pack is said under the slots and the slot shakes; right-click or hold a thing in a search to look at it first; Drop all for a stack; unread papers carry a red dot on their tab and the notebook; picking up a paper says it went in the notebook; putting papers away opens the pack again, from the notebook too. README, "The pack and searching, polished".
- [x] **The crypt without words, animated; only the King gets up; running from the wall dead** (2026-12-04, Ric: "i want there to not be words explaining everything", "Only the King", "you need to be able to run away from the skelitons. like 1 sec between hits probably. and rn your person gets stuck by the skeleton"). E: inspect wall opens the skull wall with a hole you click; rumble and sand; the wall opens on the map; E: push the top off and E: take the crown are animated; E: inspect the skeleton is the jump scare and the King. A torch in every corner lights the whole crypt, and the coffin throws no shadow (ground kind 12, low). `?test=crypt` starts at the bone wall. README, "The King's Crown".
- [x] **The tomb is on floor 3, behind a wall of skulls the third man's own skull opens; one red line on each map piece; the Turn button no longer turns the page** (2026-12-04, Ric: "i want the kings crown to be on level three", "instead of a normal skull it should be named after the guy whose skull it is. you will need it for getting into the kings room", "one line each ... can meet in a weird spot not right on the corner", "a weird arrow in the middle of the map"). README, "The King's Crown". `index.html?test=pieces` starts you in the cellar with all three pieces and his skull.
- [x] **Papers in the notebook, and Use / Drop / Inspect** (Ric, 2026-12-04): every paper is tucked in the notebook as a tab and takes no pack place; tabs drop down Read · Drop · Inspect, pack things drop down Use · Drop · Inspect (no Throw), and Inspect shows the thing up close over the pack. README, "Papers are tucked in the notebook".
- [x] **No dragging into or out of the pack** (Ric, 2026-12-04: "This mechanic has been finicky"): a click takes from a search; Drop on the list puts things down; the weapon loop has the list too.
- [x] **The Innocents slot is a gap in the skulls, not a chest; two wall torches; no rubbish at the wall** (Ric, 2026-12-04: "it needs its own design not a chest design", "Two torches either side", "Rubbish and trash is in the way of the innocents wall"). The slot shows no "That's everything" line (Ric: "I don't [want] the that's everything text"), and the torches stand just off the wall face with the flame where the light is: inside the rock they lit nothing.
- [x] **The plaque made again** (Ric, 2026-12-04): a stone for each letter, pushed in; *THE FIRST LETTER OF JR* under it (it said THE 2ND until 2026-12-08); the note only leads to the plaque; one of the three names (any, by game) has **Jr.** (was II) and his initial is the answer; the right stone says nothing, and sand and dust run down the screen; behind the slab a room with a chest (map piece 2, the scrap, the candle) and bones to crawl under on to the cellar. Not yet: a sound of its own for the sand.

- [x] **The plaque is the wall** (2026-12-04, Ric: "I want it to look like the wall ... each stone gets a letter for the name", "Don't put letters on any cracks"): a rubble wall in the game's pixels, a stone per letter to press, the words under it a word to a stone; then the letters cut in pixels and the stones the walls' own tan (Ric: "Make the letter pixel art too and make it the same tan as the rest of the walls"). README, "The plaque is the wall itself".

- [x] **The 2nd is never D** (2026-12-04, Ric: "Make it so the 2nd can never be the letter D. That's a cop out lol"): the man with Jr. (II until 2026-12-08) is drawn only from those whose letter is not D.

- [x] **Restore the original Innocents E prompt** (Ric, 2026-12-04): "E: look at the wall", original target, range and close-up; keep that wording after solving, with the requested searchable contents behind the solved wall.
- [x] **Crown skull slot and paired papers** (Ric, 2026-12-04): ordinary timed search with clickable map piece and note, shared saved contents without duplication; remove the cipher description. Plain text paper choices appear above the backpack; the first opens left of it, the second hides it and takes its right-hand place. One close puts both away and returns to the backpack. Keep at most two open items, Jacques Francois type and existing paper styling (Ric clarified the sequence the same day).
- [x] **Readable passage names and creases** (2026-12-04): names from the 1859 survey on floor 1; twice-size dark, paper-outlined lettering on floors 1 and 2, with labels kept apart. Floors 3 and 4 remain unnamed at Ric's request. All four now share the same fold creases (Ric: "2,3,4 also need the creases from folding").

- [x] **The pack's map is small, in a place of its own, and no names show until you hover** (2026-12-04, Ric: "Make the map in the backpack smaller please. And give it a slot too right. Also I hate the words make it so you have to hover"). README, "What you can do with a thing drops down under it".
- [x] **Going through the pack is animated, not a T pose** (2026-12-04, Ric: "make an animation for searching your backpack instead of the t pose"): flap open, light shining in, head bowed, the hand digging and coming up with something. README, "Going through the pack is a movement, not a pose".

- [x] **Standing with the map** (2026-12-04, Ric: "M can open the maps. Make an animation for them to stand with the map please"): pack stays on, the sheet unfolds in both hands, head bowed over it. Other players see it. README, "Reading the map, he stands and holds it".

- [x] **Use compact map images and cut map rendering overhead** (2026-12-04, Ric: "alright perfect do both"): four baked PNGs, one image after unfolding, a transformed light gradient and no cave redraw while reading the map. World time, multiplayer, damage and pencil marks continue. README, "Compact maps and less rendering work".

- [x] **Revise both opening letters and give the cipher key at the start** (2026-12-04): Ric's wording with spelling and punctuation corrected; the count clue, three pieces, names and seeded letter-to-symbol key share the second page. The skull niche gives its map piece and encoded note without opening the sketchbook. Ric: "instead of giving you the letter to symbol code when you solve the skulls give it to on this page in the beggining please".

- [x] **Design the multiplayer King's Crown** (replaced 2026-12-11 by Ric's ornate crown everywhere, `ornate-front.png` baked by `tools/bake-crown.py`; the fleurs-de-lis crown is gone): patched gold, five fleurs-de-lis and mismatched stolen jewels, shared by the prize card, pack, inspection and award; a matching coffin drawing. Ric: "The crown needs to be designed."
- [x] **Fix the skull row clue and the plank-like wall**: clearly state 24 per row, number the skulls and rows, and keep the carried confession visible. The continuous front-facing skull-and-long-bone wall replaces separate skull icons, with transparent tap targets over 24 skulls per row; it scrolls on a phone. Later clarification: "I want it to actually look like a wall of skulls", then "Fit it to the game style. More pixelated"; the integrated art uses the skeleton scare's palette and coarse pixel shading. Ric: "it doesn’t tell you how many in the row. It draws a plank", "as if it was first person like the skeleton scare".
- [x] **Replace the skull wall's minute rest**: three consecutive wrong guesses, shared and saved across players, play the skeleton scare and release three actual skeletons. The puzzle closes so nearby players can react. Correct guesses clear the count. Ric: "if you get it wrong 3 times in a row it does the skeleton jump scared and 3 skeletons jump out". README, "The King's Crown"; `test/crown.test.mjs` covers the trap and multiplayer/save parity.

- [x] **Mark floor 1's entrances into floor 2**, blue rings like floors 2–4 (Ric, 2026-12-03; since 2026-12-10 there are five ways down, not nine). All nine shafts and the long descent, read from the actual ground into the map overlay; `test/page.test.mjs` checks positions and floor switching. Updated 2026-12-04: the key says "Red: up · Blue: down" and all blue centre dots are removed, as Ric requested.

## Dead code, deleted (2026-12-12)

Found by the cleanup (Ric: "Organize clean it up make it easier to work on and read"), listed for Ric, and deleted the
same day (Ric: "Al the dead code can be deleted"). Searched by machine across the game, its tests, tools and mockups,
then checked by hand; none of it ran, so the game is unchanged.

- [x] **The prize screen**: `prizes()` and its click and repaint in `draw/crown.js` and `page/loop.js`, about fifty style
  rules (`.cr.prizes`, `.cr-card`, `.cr-cards`, `.cr-lv`, `.cr-soon`, `.cr-line`, `.cr-top`, `.cr-foot`, `.cr-seal`,
  `.cr-prize-art`, `.cr-who b`), and its two test lines. `draw/aged.js` keeps its `card` paper: the old-paper mockup
  (`docs/mockups/catacombs/papers.html`) still uses it.
- [x] `trim` in `draw/papers.js`, `nearTight` in `rules/ground.js`, `TWO52` in `rules/dmath.js`, `RUB` and `camp`'s
  `c2`/`s2` in `draw/person2d.js`.
- [x] `OWNERS` in `draw/guide.js`: its words moved into the note on `CAST` that explains the owners' `by` letters.
- [x] `.cr-clear`, `.cr-faded` and `.cr-stone` in `page/page.css`.
- Left as they are, because they are not dead: a few things each file hands out that are used only inside it
  (`mobs.unride`, `mobs.sendAway`, `multi.unpack`, `core.wrap`, `crown.torchOut`, the notebook's `redraw` and
  `turnBy`, the view's `cam`).

## Bugs

Found by a bug search on 2026-12-26, each reproduced against the rules. All three fixed the same day (`test/cells.test.mjs`,
`test/works.test.mjs`, `test/putin.test.mjs`):

- [x] **Changing batteries with no flashlight eats the set.** Drop the flashlight, use batteries: the set leaves the pack, and
  picking the flashlight up again puts its old charge back (`change` in `core.js` never checks `torchless`).
- [x] **Quitting while the washerwoman has you leaves the title black.** She keeps dragging a player who has left, so her black
  stays over the menu for five seconds, then her face comes up on it (`goUp` in `core.js` keeps `p.held`; the drag in
  `herStep`, `works.js`, never checks `p.out`). Seen in the page too. `docs/MECHANIC.md` says leaving ends it at once.
- [x] **A weapon swapped into a chest is lost when the chest refills.** With a full pack, taking a weapon leaves yours in the
  chest, but `grab` in `core.js` doesn't add it to `b.put` as `putIn` does, so `refill` clears it 20 minutes later.

Found by a bug search on 2026-12-25, each reproduced against the rules. All five fixed the same day (`test/cells.test.mjs`, `test/proof.test.mjs`):

- [x] **Opening the gravediggers' chest knocks guests out of step, and can cost an honest crown.** `crown.js` is handed the
  game's number once (`game` in `core.js`, where the mobs and the machines ask for it live), so a world loaded from another
  keeps its old one, and the chest's `s` comes out different. Each guest then reloads the whole world, and the prize checker
  refuses any proof with the chest's opening in it ("the replay came apart"): the third piece, if taken soon after the chest.
- [x] **Changing batteries and being cut off loses the new set.** Saving, giving up, dying or losing the connection in those
  2.6 s: the set is out of the pack and never goes in (`change`, `goUp`, `away` in `core.js`; `swap` in `keep.js`).
- [x] **Climbing out and back in fills the flashlight and heals you** (`goDown` sets `charge` and `hp` to 1), though the README
  says going up refills nothing.
- [x] **Dropping the headlamp while its batteries are being changed** is refused, but takes it off your head (`putDown`).
- [x] **A tampered page can make itself unkillable**: `patch` takes any item, and one that is not a kit makes his health not a
  number. The game's own buttons only send kits.
- [x] **A tampered page can put anything in its own pack**, the crown included: `stow` (`rules/multi.js`) only takes a "page",
  but what is sent with it can say it is something else (`fresh` lets it). Carried up, that crown ends the game for everybody.
  The account's prize looks safe, since the checker wants the earlier moments too (read, not tested). Fixed the
  same day: only the drawing is taken from what is sent (`test/cells.test.mjs`).

Found playing the tutorial mockup (now `catacombs/page/tutorial.js`; the fixes came with it) on 2026-12-22, all in the mockup, not the game. All fixed the same day
(`docs/TUTORIAL.md`, "What holds it together"):

- [x] **Freezing on the ladder locks the lesson.** If the batteries die mid-climb, or you press Use by the ladder while it
  is frozen (batteries or first aid), the climb never ends and the pack won't open. The menu is the only way out.
- [x] **Changing the batteries early locks it.** The old, nearly flat set goes back in the pack; put in when the light dies,
  it is under the 10% the `wait` step wants, so nothing more happens and no words show.
- [x] **A first aid kit too used up to heal you fully locks the "You're bleeding" step** (it only gives a new kit if you have none).
- [x] **Going back upstairs breaks the skeleton's part**: it is raised in the cellar while you are in the kitchen.
- [x] **The skeleton can appear behind you.** Facing a wall, `raise` turns you to it, but the mouse (or `kA`, turning with the
  keys) turns you straight back, so the one scare is not seen.
- [x] **The pack opens in the bedroom, before you have picked it up.**
- [x] **The menu does not hold it**: the skeleton hits you while you read Controls, which the lesson sends you to.
- [x] **Smaller:** the words keep saying "toward the mouse" after Turn with is changed to the keys; the scrap hides Menu on a
  phone on its side and covers the Guide's left page.
- [x] **`docs/TUTORIAL.md` says** the skeleton falls apart and the kit is offered again at the last of your health; neither was built.

Found by a bug search on 2026-12-09. Four were fixed the same day and moved to the README ("The King's Crown":
the map's pieces multiplying, a lost connection or a quit carrying the crown out, and the third man's skull lost to a
refill), and two of the Borrowed's (his pencil on every floor's map and into the next game, his chalk arrow white;
README, "Every monster"). Still open from it:

- [x] **A guest's crown can come out different from the host's after joining**: closed 2026-12-16, the path is gone.
  The one way it could happen was the Borrowed snatching the poem out of the chest, and since 2026-12-11 he takes
  nothing (README, "The Borrowed takes nothing"). The only way left out of a chest is `grab` in `core.js`, which calls
  `crown.got`, and that records `st.poem`. So `crown.load`'s fallback only matters for saves from before 2026-12-09.

Found by a second bug search on 2026-12-09. Two were fixed the same day and moved to the README ("The King's Crown":
a teammate fitting his shared pieces into a second map, and a dropped crown or skull pushed off the floor's 400).
Still open from it:

- [x] **A lead who leaves the server leads the prize forever**: fixed 2026-12-11, a lost connection now hands the lead
  to the first who aids (`crown.out` calls `off`; `test/crown.test.mjs`).
- [x] **Hosting is leading, and everybody's notes are updated** (Ric, 2026-12-11: "it's just hosting and not hosting.
  When someone accomplishes something everyone's notes get updated"): the new host leads after a takeover; confession
  lines, the decoded note and the lined map go to the whole team wherever they are. README, "Hosting is leading".
- [x] **When the host leaves, somebody else is offered the server** (built 2026-12-11; Ric: "It's suppose to offer for
  someone else to host the game"): the world stops, a scrap offers Host it for 30 s, the first takes it over and the
  rest come back as who they were. README, "When the host goes, somebody else hosts it".

- [x] **`test/walk.test.mjs`**: the crash, the stale pack checks and the Seven are fixed, and Ric fixed the poison check (2026-12-11: "Poison bug I fixed already").

- [x] **Area-entry notices repeat after loading a save**: fixed 2026-12-11, `p.been` is a record now (`test/save.test.mjs`). (Found 2026-12-07 while checking arrival saves): `p.been` is an array but area names such as `old` are stored as named properties; JSON drops those properties. The cosmetic `first` event can repeat after rejoining. The new arrival timers use a plain object and are saved correctly.

Found by a run-through on 2026-12-15 (two players on a local server, the bots' playtest on three games, every test).
Fixed the same day (Ric: "Fix the bugs please"): **a sound that failed to download stayed silent all game** (README,
"A sound that fails to download is tried again"); **`?test=pieces` lost its line** under "These tunnels aren't on the map";
and **`test/playtest.mjs` broke after 2.5 minutes and heard nothing** (README's "Files", `playtest.mjs`). Still open from it:

- [x] **A player on an older copy of the game could join a newer server** (found 2026-12-15): fixed the same day,
  Ric: "Make them refresh the page". A page on other rules is told to reload and let in no further (README, "A page
  from before a deploy is told to reload").

Looked over the Borrowed on 2026-12-16 (Ric: "are there any bugs with the borrower or things that are annoying not
scary?"). **His echo of your steps now stops 8 to 10 minutes into a visit** (Ric: "echo footsteps to 8-10 min the rest is
fine"). Two things that looked like bugs are kept as they are (Ric: "the bugs you said seem fine too"), and the README now
says so: his pranks go on between his writing and drawing while your pack is open, and he is drawn as a stranger, not you
with the wrong arm swing.

- [x] **Multiplayer can hitch when players split up** (found 2026-12-07, fixed 2026-12-19, Ric: "Fix the bug instead"): every browser steps every player, but the worker dug ground only round the one on its own screen, so a friend on fresh ground stopped your game for each new piece: 21 stops in 20 s of him running about floor 2, the longest 1.3 s. It digs round everybody now, what is nearest each of them first, and round the cataphiles (`rules/digger.js`): none in the same run. What is left: the first time anybody reaches a floor its residents are placed, which still costs about a second.

- [ ] **The Ankou is broken**: switched off (`MOBS.ankou.off`) on 2026-12-06 until he is fixed.

Found and not fixed yet. Say where it happened (floor, single or multiplayer, phone or computer) and what you did
just before. Fixed ones move to the README with the fix, and come off this list.

Fixed 2026-12-04 and moved to the README: **the game freezing while running around** (README, "They come within 70 m,
and running about does not stop the game"), **a server made on a computer coming apart on a phone** (README, "Playing
together"), and **mobs drawn as you**, which was already fixed on 2026-12-03 by the painter's ring of canvases
(`person2d.js`) and had stayed on this list.

Fixed 2026-12-06 (Ric: "the seven bugs fix them"): **sounds muffled by stone** (`open` is now in what `create`
returns, so `sounds.js` lowpasses a sound with no straight way to it); **the Seven unfurled without being touched**
(a ball woke when a body came within 0.38 m of it, which in a tight way is just walking past; now only a foot on the
ball itself, 0.26 m); **the nests: 18 on floor 4 is right**, the test now takes it; **a dead body stands** (a dead
player is drawn lying flat, `person2d.js`).

- [x] **Crackling on headphones, and music ending abruptly** (2026-12-10, Ric: "it creates weird sounds with teh
      headphones like crackling", "one of the music sounds ends abruptly make it slowly go out"): sounds started and
      stopped dead mid-wave, loud stacks clipped, and the title music, the exit track and any interrupted floor song
      were cut instead of faded. Fixed in `sounds.js`; README, "Music". Still open: Bluetooth headphones go to
      phone-call quality while voice chat holds the microphone; Ric to say whether that is what he hears.
- [ ] **The acolyte screams wrong** (acolytes are switched off since 2026-12-07, `MOBS.acolyte.off`, so this can't be heard until they're back) (2026-12-02: "a guy … putting candles down he never attacked me and begam screaming
      super weird … the sound is all fucked up"). That is the acolyte (candles, never attacks). Find which cue played
      as a scream and why; check it in the listening room.
- [ ] **The sound in general** (2026-12-02: "the sound needs alot of work", "sound is really pissing me off rn").
      The worst so far is **the stone footsteps** (Ric: "i think is the super annoying one"); he needs to hear more of
      the rest before saying which. A pass through `sounds/listen.html` with Ric, writing down each one that is wrong,
      is the way in.
- [ ] **Mobs are too rare and too random** (2026-12-02: "I have ran into 2 that worked the way intended. but it takes
      me forever to even get to the point that im running into them and even then its random"). Measure how long a
      player walks before meeting each one, and which of them never showed up properly. Ties in with placing them
      on purpose (single player, below). **Mostly fixed 2026-12-03** (In order 3): the four have ground instead of a
      20-minute clock and everybody stands on the ways people walk; the median wait is now 2 to 3 minutes. Left: placing
      them on the ways to the prizes and your brother, once those have places.

## What we still need to figure out, in order

Ric, 2026-12-02: "analyze the game and everything i said … make a list in order", then "order it in the order we
should do it". These are the decisions to make before the To do below can be built, read off the game as it stands
(README, `core.js`, `mobs.js`) against what Ric said, **in the order to work through them**. The reasoning for the
order: what needs no map comes first (weapons, monsters, items, how it plays), so nothing waits on the map Ric is
drawing; then the things only Ric can decide (the map, your brother); then what is placed on the map (found maps,
prizes, the table); the website last. One opinion that goes with it (Claude's, not a decision): get one whole single
player run playable early, even with placeholder notes, and play it, so the rest is built on something known to be fun.

### Already decided (2026-12-02)

- **Health**: you have **100**; a bullet does **75**.
- **Single player** is **solo only** (friends cannot play the brother story together), **can pause**, **saves only
  with an account** on ricmassey.com, and **when you die you start again with nothing and the map resets**.
- **Your brother** is at the round hall at the bottom, where the game ends today.
- **Multiplayer's prizes**: **five players** go for the five prizes and **anybody else aids**. On the prize menu each
  prize shows who has chosen it; to aid somebody you click the same prize and **your name is listed under theirs** (a
  group of friends would all pick one this way). **Anybody can steal what you carry.** The award goes to **everybody
  listed on the prize** if any of them gets it out, even those who died going back to help: those who **got out
  alive** get it **shimmering** (moving or flickering a little), the others a still picture. Ric's example: five go
  in, three die, two get it out, all five get the award.
- **The Cata Guide** (Ric's name for it, 2026-12-02): a book everybody has, listing every item and what it does and
  every monster and how to fight it. Some entries say **unknown**, and **you can write in it**. Always in the pack;
  **cannot be stolen** or swallowed.
- **The roulette table** is top down for now; first person waits on models made in Blender.
- **A run stays long and harsh on purpose** (Ric, 2026-12-02: "keep harsh on purpose"): probably **about 3 hours**
  to finish, not the 10+ first planned, and **the more you learn, the easier it is**. Dying in single player still
  resets everything.
- **A server holds about 25 players, about 5 to a prize** (Ric: "probably like idk 25 people, 5 people per item … we
  will have to do more research on that").
- **The drug's award is a vial of blood** where the others shimmer gold (Ric, 2026-12-02); how taking it is counted
  is settled with the prizes.
- **The writing** (the brother's notes, the clue papers, who hires you, the Cata Guide) is **a mix of Ric and
  Claude** (2026-12-02).
- **The first version friends play is multiplayer, with Ric** (2026-12-02: "ive told friends it will be multiplayer i
  want their first time to be with me"). Single player is not the thing to ship first.
- **The first few minutes** are taught by the Cata Guide and the prompts the game already gives; nothing more for now.
  **Being reconsidered 2026-12-20** (Ric: "what if. we made a full totorial"): built on the branch `catacombs-tutorial` and made ready for `main` 2026-12-22 (`docs/TUTORIAL.md`); "lets keep working on it".

### In order

1. ~~**Every weapon**~~ **done 2026-12-02** (Ric: "we probably should go through all the weapons"): the crowbar, pick, knife, bat and iron bar,
   and the guns (the hooded man's with 4 rounds, the roulette table's with 2). Each one's damage out of 100, reach,
   speed and noise; how rare guns and bullets are, and how far a shot is heard. First, because monsters are fought
   with them and the Cata Guide lists them.
   **Done (2026-12-02, Ric: "build all of 1 please")**: everything below is in the game; README, "Every weapon", has
   what was built and `test/weapons.test.mjs` holds it. Left: monster health (item 2), sounds for loading, an empty
   click and the sledge (Ric chooses recordings), and the revolver, which waits on the roulette table (item 16).
   **Ric's answers (2026-12-02):**
   - **The longer the wind-up, the harder the hit, and every swung weapon does the same damage a second** (Ric: "all
     of them except for the gun need to have the same dps"). A slow weapon hits hard but less often. **If you can't
     dodge it, it can't do much damage** (Ric): most people react in about 0.25 s, then the multiplayer connection
     adds its own delay on top, so a swing faster than that has to be weak.
   - **Knife 20. Quarryman's pick 65, 0.4 s wind-up. A new sledgehammer, 98**, which knocks you down; you take
     1.5 s to get up. Anything over 70 takes at least 0.5 s to wind up.
   - **Fists do 10.**
   - **Same in single player and multiplayer**, and each weapon drawn and animated properly, not just numbers.
   - Built from that (Claude's working; Ric said build it): 40 damage a second for every swung weapon, and
     wind-up = damage × 0.0062 s (that is what puts the pick at 0.4).

     | | damage | wind-up | recovery | one swing every | reach | heard from |
     |---|---|---|---|---|---|---|
     | fists | 10 | 0.10 | 0.40 | 0.50 s | 0.6 m | 2 m |
     | knife | 20 | 0.12 | 0.38 | 0.50 s | 0.72 m | 4 m |
     | bat | 30 | 0.19 | 0.56 | 0.75 s | 1.05 m | 8 m |
     | crowbar | 35 | 0.22 | 0.66 | 0.88 s | 1.0 m | 9 m |
     | iron bar | 40 | 0.25 | 0.75 | 1.00 s | 1.08 m | 9 m |
     | pick | 65 | 0.40 | 1.23 | 1.63 s | 1.15 m | 10 m |
     | sledgehammer | 98, knocks down 1.5 s | 0.60 | 1.85 | 2.45 s | 1.25 m | 12 m |

     Fists are left slower (20 a second) so bare hands never match a weapon; at 40 a second they would swing four
     times a second. The sledge's recovery (1.85 s) is longer than the 1.5 s on the ground, so one sledge can't hit
     you twice before you're up.
   - **Guns are redone completely.** With a gun out, a line runs from you as far as you can see to where the round
     would hit. Shooting plays a 1 s animation of raising the gun. A bullet does 75 (decided earlier).
   - **Loose rounds turn up in searches, more often than guns. You carry at most 10.**
   - **Guns are pretty rare**: only on floor 4, in a few chests, about a 25% chance each. The hooded man's gun (4 rounds)
     and the roulette pistol (2) are meant to be **massive** finds, and killing a hooded man a huge thing.
   - **How far a shot is heard**: Ric suggested 100 m. A pistol is about 160 dB at the muzzle and stone tunnels carry
     sound much further than open air, so that is if anything on the short side; 100 m to start, and measure it in play.
   - **Where rounds turn up** (Ric, 2026-12-02: "they shouldnt be in every bin they should be in certain areas that
     fit the areas and they should be something you have a 50/50 chance on seeing beofre you get a gun"): only in
     places where rounds make sense, and rare enough that about half of players have seen rounds by the time they
     find a gun. Proposed (Claude's, waiting on Ric): the war's concrete (the bunkers, the hooded men's ground) and the
     bodies and bags of the dead; never in skeletons, buckets or barrels. The 50/50 gets measured with a test that
     walks to the first gun over many seeds and counts how often rounds were found first.
   - **The roulette pistol and the hooded men's guns are the exceptions** to "guns only on floor 4" (Ric,
     2026-12-02): the pistol is won at the table wherever it is, and a hooded man's gun is taken off him on floor 3.
     Every other gun is found only in floor 4's chests.
2. ~~**Every monster, one at a time**~~ **done 2026-12-02** (gone through with Ric, then built: Ric, "build the entire thing please"; README, "Every monster"; `test/monsters.test.mjs`). The bosses' prizes and keys wait on 15: **First, do monsters have health?** (Ric, 2026-12-02: left for this pass.) Today
   any one hit kills a hooded man or an acolyte, sends a cataphile running and knocks the skeletons down, so a knife
   and a sledgehammer do the same to them. Only players and the thing count damage. With health, which weapon you
   carry matters against monsters too. what each does, how it attacks, which are **bosses** (and which prize each
   guards), which can be killed (the thing cannot be, today), what each drops, how each touches your brother's story
   and the prizes, and what its Cata Guide entry says. The swallower and the cataphiles are already decided (below).
   **Ric's answers, first round (2026-12-02):**
   - **Health depends on the monster** (Ric: "it depends on the monsters we will have to go through each one"): no
     rule for all of them; each one's health, or none, is settled in its own pass.
   - **The living have 100, the same as you**: cataphiles, acolytes and hooded men. So 5 knife hits, 2 of the pick,
     the sledge or a bullet.
   - **The thing can be killed, but very hard** (it is driven off at 100 today and cannot die). How hard, and what
     killing it does for the rest of the game, is in its own pass.
   - **The bosses** guard three of the five prizes:
     - **The Choir** (Ric: "that is genius"): **you need a totem and a key** for its prize.
     - **The hooded men.**
     - **The skeletons** (the wall dead), Ric thinks, for the third.
     - **Two prizes need no monster**, but one of those two is **the operator's phone puzzle** (the switchboard he
       had put off: "Probably won't happen", now back).
     Which prize goes with which is for the prize pass (15).
   **One at a time (2026-12-02):**
   - **The thing (54)**: **500 health, and it keeps its wounds** between fights. It is still driven off every 100, so
     killing it is five fights won, or one with a gun and friends. **Dead, it is gone for whoever killed it** and
     their group: their scare clocks never bring it again; everybody else's still can (there is one thing in the
     world today, brought by each player's clock, so this is a rule about whose clock may call it). **It drops
     nothing.** The Cata Guide starts with "It hates light. It hunts by sound. Stand still in the dark."; how to kill
     it is unknown, for you to write in.
   - **The Seven (45)**: **one of the most deadly, and it cannot be killed** (Ric: "this one is so dangerous because
     its easily avoidable. but you can use it to kill people around you if they dont know what it is"). **Three hits
     of anything** (fists to a bullet) and it runs off and hides as a ball; **touch, hit or shoot the ball and it comes
     at you again**. **Three modes, no wandering** (Ric: "they dont roam they have three modes sleep and chase/kill and
     hide"): asleep as a ball, chasing to kill, hiding as a ball. When it chases it moves like the Grievers in *The
     Maze Runner* ("swift fast but big and soemtimes you get lucky"). **Not tied to a district any more**: **many**
     of them, anywhere on **floors 3 and 4**. Removed from floor 2 on 2026-12-07 (Ric: "Remove seven from floor 2"),
     including its actors and nests in existing saves. It drops nothing. The Cata Guide's entry is **"Don't
     touch"** with a picture of the ball. (Replaces three-hits-kill, the districts and `SUITS` copies for the Seven.)
   - **The wall dead (15)**: **can be killed since 2026-12-20, 50 each** (Ric: "make it so you can kill them"); it was knock-down only. A hit breaks one apart, and it **may
     leave a bone behind by accident**, then the bones rattle and it rebuilds (Ric: "you can wrap around later to find
     them"). So a fight can pay a bone or a skull, now and then. **How they guard their prize is decided with the
     crown** (Ric: "that will be figured out when we go through the crown"), so the skeletons' prize is the King's
     Crown. The Cata Guide **tells all of it** from the start.
   - **Cataphiles (1)**: 100 health (above). **Hit, one runs, unless he is rough**: a rough one fights back until he
     is under half, then runs. **Killed, he drops what he carried**, his group runs or comes at you, and the
     cataphiles on that floor are rough with you for a while. The Cata Guide **tells all of it**: people like you, some
     trade, some ignore you, some on the second floor are rough, stand still and look and they may point the way up.
   - **The acolyte (14)**: 100 health. **You hear him crying**, and see his candles; that is how you know he is there.
     Blind, he hears you and **screams, and the thing comes, kills him, and goes for you**. **That thing does not run
     from your light the first time**: the light hurts it, then it goes back to its usual ways; or hit it and it runs
     (Ric: "this one will not go away by the light the first time it will get damage then switch to normal or if you
     hit it then it will run away"). **Hit him before he has heard you and he screams and runs, slowly.** **Killed, he
     drops 1 to 3 candles and 2 to 10 matches**, both at random. The Cata Guide: **a blind man who screams when he
     hears things, known for his candles and his crying.** (Ric's bug that his scream sounds wrong is still under
     Bugs; a crying sound is new and needs a recording.)
   - **The hooded men (8)**: a boss. 100 health each. **Their prize is kept in the arms room** (the card's room, not
     built yet), guarded by all six. The Cata Guide: **they carry rifles and will kill you on sight; sometimes seen
     burning crosses.**
   - **The priest (10) and his demon (46)**: **the priest has 100; the demon cannot be hurt.** **Kill the priest and
     the Mare haunts you**, as after the reading man and the roulette table. **He is on the third floor as well** as the
     fourth (Ric: "3rd floor lol"): a second chapel. The Cata Guide: **"Don't let him lift his arms."**
   - **The Choir (16)**: a boss. **Walk in holding a cross and they ignore you; then a key** for the prize (this
     replaces the totem: the cross gets you in, the key opens it). **Touch one and they sing louder; at the loudest you
     die the way they always kill.** There is **a note in the hall: they love Jesus and are thankful he died for our
     sins.** The Cata Guide: **"No one has left the room alive."**
   - **The Ankou (22)**: **cannot be hurt.** Rob him or keep away. The Cata Guide: **"Death with a cart. Never let him
     see you take from it."**
   - **The buried man (50)**, **reworked**: he comes out of the wall like the skeletons, but **300 health** and **very
     slow: half your walking pace while he chases** (Ric: "if we move 1 while walking he moves .5"). **Get a little way
     off and he goes back into the wall and comes out next to you again.** **His jumpscare does damage.** **Friends can
     hit him while he is scaring one of them.** Ric's way to beat him: keep him close, 1 to 2 m, so he does not go
     back in, and hurt him.
   - **The wax man (52)**: **light only**; weapons do nothing to wax.
   - **The washerwoman (21)**: **mashing E only**, as now; she cannot be hit.
   - **The operator (48)**: **a blade cuts his wire** and he goes back to the board to mend it; he cannot be hurt.
     **He kills in one hit**, so the way is to stay away, and **he is slow** (Ric: "if he isnt make him slow"; today
     he comes at 2.2 m/s, between your walk and your run, so slower than that). His phone puzzle is settled with its
     prize.
   - **La Voisin (11)** (switched off 2026-12-24, Ric: "remove the poison lady from the kings crown"): **cannot be hurt, and a hit does nothing.** **Come up to her to pass and it goes to first
     person**: she holds the two bottles and you choose, **with a button to turn back the other way** instead.
   - **The White Lady (20)**, **reworked**: **a ghost; she cannot be hurt.** She does not trouble you; **she sings
     lullabies.** **Dance with her and you follow her arrows** (a minigame). **Get it wrong and she is angry and throws
     you: 50 damage.** **Do it well and she gives you a token** (Ric: "its called a token. it will be for future stuff"; it does nothing yet). **Try to hurt her and she screams, and the thing comes
     out at you.** (Built without them: she asks nothing and the cross does nothing to her. Whether her old asks or the cross come back is still open.)
   - **The Mare (47)** (her haunting switched off 2026-12-24, Ric: "make it so the mare desnt haunt you. i still want the guy in the circle"): **it should hurt you**, and **your friends should see it too**: sneaking round you, just at
     the edge of your light. Ric: "we need to figure him out i dont have ideas … i want it so he can hurt you but idk
     how to make it work yet." **Then he took three ideas** (Ric: "yeah i like 1,2,3"; "i love that it only hurts you
     in the dark"; "he needs more animations for hiding on the edges of light"): **(1)** its pieces wait at the edge of
     the light, and friends see them too; they peek round and pull back, fingers curl and slide off, a skull leans in
     and ducks, and put your beam on one and it is gone. **(2)** **It only hurts in the dark**: stand still with no
     light and it rides you, the screen closes in, you cannot move, 5 a second, and mashing E finds your switch; a
     friend can hit it off you. **(3)** At the end it runs at you from behind: turn and light it in time and it
     shatters; miss and it takes 50 and the haunting starts again.
   - **The swallower (51)**: **swallowed costs 25 health**; **5 seconds inside**, then you land on the floor below and
     **fall for 10 more**. **It takes 1 to 3 kinds of thing, all of each** (all your kits, all your matches), anything
     including the flashlight, **but never the map, the sketchbook, the notebook or the Cata Guide**. **What it took
     lies at the edge of where it is**, so a friend who sees can get your things back. (This replaces "two things" and
     "put on the floor above".) **Changed 2026-12-16: two of each kind at most, not all of each** (Ric: "it cant take
     every battery it should take it in 2s"; `MOBS.swallower.most`).
   - **The red one (37)**: **a hit makes him drop what he took**, and he runs. He cannot be killed. **Changed by HORROR-2 (2026-12-06): he cannot be hit at all** (`mobs.js` `struck`), takes one thing you aren't using and leaves a milk tooth. **Changed again 2026-12-24: a crowd, and they can be hit off** (README, "The red ones").
   - **The wisp (27)**: **as it is.**
   - **The Borrowed (34)**, **reworked**: **he is you going crazy** (Ric: "he is there to mess with you lagh at you
     and make you feel like your not alone"). **He looks like another wanderer, a normal man, except that he follows
     you**, and only the one he is tied to sees him. **He cannot be hit; walk through him and he goes invisible and is
     back in a few seconds.** **He never hurts you.** For **15 to 30 minutes** he: **draws on your map while you have
     it open**; **goes through your pack while you are in it**, taking things out of bags before you can, and **lifting
     batteries out and setting them on the ground** so you see them go; **types notes in your notebook**; and still
     turns your chalk arrows and puts your light out. **For now nothing keeps him off you**; leave room for an item that will (Ric: "leave it open for when i get one"). Ric: "if you
     think of more ways for him to mess with you thats great do them." **Changed 2026-12-11** (Ric: "make it so the borrowed can't take anything"): he takes nothing, writes at most 5 lines and draws at most 8 times a game, and latches onto only half the server (README, "The Borrowed takes nothing, and comes for half of you").
   - **The one who hums (53)**: **as it is.**
   **The Cata Guide's lines** for the ones Ric did not word, drafted and taken with "build the entire thing"
   (2026-12-02): the buried man "He's in the walls. Keep moving, or keep him close."; the wax man "He moves only when
   no one is looking. Light melts wax."; the washerwoman "Never wade where the water is still."; the operator "If a
   phone rings, don't answer. One touch kills."; La Voisin "One bottle is water."; the White Lady "She sings. Dance
   well."; the man reading "Never step into his room."; the swallower "Never step on a clean floor."; the red one
   "Count your things."; the wisp "Don't follow lights."; the one who hums "Never let your light die alone."; the Mare
   and the Borrowed have none (nobody who met them wrote it down). They are `GUIDE` in `rules/mobs.js`; the book that
   shows them is item 4.
   **Still open after this pass**: the prizes the bosses guard (item 15), and whether the White Lady's old asks or the cross come back (built without them).
3. **Where the monsters are, and how often you meet them.** Single player places them to pull you off the notes'
   trail; is multiplayer placed the same way? How long should you walk before meeting something? The answer to "it
   takes me forever … and even then its random".
   **Measured (2026-12-03, `node test/meet.mjs 40`, a walker at walking pace from the ways in to each floor, "met" =
   within 12 m and in sight of where somebody lives):** floor 2, 22 of 40 met nobody in an hour, the rest after a median of
   21 minutes, and nearly always the Seven; floor 3, 26 of 40 nobody, the rest only the Seven (its five residents were never
   met); floor 4, nobody at all (its three ways in may be the walker's limit, not the floor's; check before trusting it).
   On top of that, the four who come to you (the thing, the buried man, the swallower, the wax man) come on one clock per
   player: the first 18 to 22 minutes after going down, then every 15 to 30, wherever you are.
   **Ric's answers (2026-12-03):**
   - **They should be in the way of where you are going** (Ric: "they need to kinda be in the way of the directions your
     going"): in multiplayer, on the way to whatever prize you are after; in single player, on the way to your brother.
     So this needs to know where the prizes and your brother are; what the prizes *are* can wait.
   - **Residents stand on the ways people walk**: the main passages, the ways in, the crossings, not the middle of a
     district off to one side.
   - **The four should have an area, not a clock** (Ric: "these need to have an area... not a clock"; he had not known
     it was a clock).
   - **Single player and multiplayer are placed in different areas** (Ric: "they will be placed in different areas").
   - Still open: how long you should walk before meeting something (asked, answered with the above instead).
   **Built (2026-12-03, Ric: "1,2 do both", and "they need to have different playstyles, some are roaming some are in a
   specific room others are hiding. also if they rubbed against walls they would be more likely")**: the four have ground
   of their own and no clock (the thing roams it, the buried man hides in its walls, the swallower on its floor, the wax
   man stands in its room); rubbing against the walls brings the buried man three times as fast; residents and two Seven
   in three stand on the ways people walk, worked out between the ways onto each floor. Median wait to the first
   meeting: floor 2, 9.2 to 2.8 minutes; floor 3, 13.6 to 1.9; floor 4, 4.7 to 1.9. README, "Where they are".
   **Left, waiting on the map**: the ways to the prizes (multiplayer) and to your brother (single player), each in
   their own places, as ends of the routes (`ways` in `mobs.js` has the place for them).
   **Next: a build-up before the confrontation** (planned 2026-12-03). **There is one now** (Ric, 2026-12-11: "there is kinda a buildup"): HORROR-2's director, quiet then building, with signs before a start (taken out 2026-12-16: "No director", above). The fuller plan below is not all built (shared area clocks, false signs, learning). Ric: "It should have like 10
   min to 15 min of buildup. You ran into an area. And now it has 15ish minutes till it actually confronts you." This
   replaces "walk in and it comes" for the four (the thing, the buried man, the swallower, the wax man). **The Seven do
   not count** (Ric: "The seven if you don't touch shouldn't count"): you only meet one if you touch it, so they are not
   part of this and the share of first meetings that are the Seven is no worry. Ric asked "how do you do that with
   multiplayer?", then for research on other horror games, then for it all written up. What it came to:
   - **The build-up and the multiplayer** (Ric's list one):
     1. **Keep the 15-minute build-up, but have something happen in it**: distant sounds, then closer ones, then a near
        miss where it comes and goes, then quiet, then the real confrontation.
     2. **Some signs are false**: a sound that leads to nothing.
     3. **Multiplayer works the Phasmophobia way**: one clock per area, shared by everybody. It wakes when the first
        person walks in and runs only while somebody is inside; leaving does not reset it, it cools slowly (about half
        the speed it rose), so stepping out for two minutes does not buy fifteen. Darkness and noise speed it up:
        running, light, noise and rubbing the walls faster, crouching in the dark slower, more people in the area a
        little faster. A careful group gets near the full 15 minutes, a loud one about 8. Each player hears and sees the
        stages from where they stand: near it you hear it close, a friend further off hears it faint. The clock is part
        of the world, saved with it and run from the same steps, so nothing new is sent between players.
     4. **Separation is where the danger is.** When it confronts, it picks from the people in its area: whoever is
        alone, furthest from the others, or loudest. Together is safer; splitting up is the risk.
     5. **A cap on how many monsters can be peaking at once**, like Lethal Company's budget, so several areas do not all
        come to a head at the same time.
     6. **Being caught does not mean replaying the same 15 minutes** (Amnesia's lesson). Ric: not an issue for us,
        because "the monsters move constantly so they are never in the same spot".
   - **Consistent enough, changed enough** (Ric: "how do we make the monsters consistent enough but changed enough to
     not be boring"). Fixed rules, changing moments: you can learn what each one is and how to live through it, never
     when, where or how it comes.
     - **The same every time**: one true tell for each (the buried man knocks inside the walls, the swallower is in the
       floor, the wax man waits in a room), so once you hear it you know what is coming; how it hunts (roams, in the
       walls, in a room); and what keeps you alive (the Mare cannot hurt you in the light; rubbing the walls draws the
       buried man). If that rule changed, dying would feel unfair.
     - **What changes** (Ric's list two):
       1. **Where.** They already move.
       2. **The build-up.** Each of the four has a pool of signs and draws a different few each time, in a different
          order. One time knocking, then a scrape, then silence; next time a scrape, silence, then the knocking right
          beside you. It always comes, never by the same route.
       3. **Whether the near miss happens.** Some build-ups have one, some go straight to the confrontation; if there
          were always one, players would learn to relax after it.
       4. **False signs.** Now and then a sign leads to nothing.
       5. **It learns you** (Alien: Isolation: the alien learned to look in lockers if you hid in them a lot). If you
          keep escaping the buried man by stepping away from walls, he starts coming out of corners; if you always hide
          in the same kind of place, they start looking there. The rule for surviving stays fair, but the same trick
          stops working for good. In multiplayer it learns from what the group does, off the world's dice, saved.
       6. **It gets bolder over a run.** Early it shows itself only briefly; later it comes closer, stays longer and
          hunts harder.
       7. *(Ric's seventh, not written yet.)*
   - **Still to settle with Ric**: what the roaming thing's "area" is, since it moves (proposed: the same clock, and if
     you leave it may follow you); the exact signs in each pool; how far the cooling and the speed-ups go.
   - **Proposed order** (ask before building): a pool of signs for each of the four and a build-up that draws from
     them; Ric plays it; then false signs and the near miss; then the cap; learning and getting bolder last.
   - **Where it came from** (read 2026-12-03, mostly developer write-ups and small studies, not settled science): Left 4
     Dead's director (build up, peak, relax; [Valve, GDC 2009](https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf));
     Alien: Isolation's menace gauge and the alien backing off at its peak
     ([Game Developer](https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation));
     Phasmophobia hunting from the sanity of the players inside, which darkness drains
     ([wiki](https://phasmophobia.fandom.com/wiki/Hunt)); Lethal Company's danger rising through the day under a budget
     ([mod notes](https://thunderstore.io/c/lethal-company/p/ButteryStancakes/SpawnCycleFixes/)); Cursed Companions,
     whose players died before they were scared when monsters came on nearness alone
     ([Game Developer](https://www.gamedeveloper.com/design/how-we-developed-the-co-op-horror-game-cursed-companions));
     Amnesia's near misses and its lesson about replaying
     ([Frictional](https://gamedeveloper.com/design/four-ways-to-design-for-horror-from-i-amnesia-i-dev-frictional-games));
     Mr. X's footsteps ([GamingBolt](https://gamingbolt.com/seven-years-later-mr-x-is-still-resident-evils-scariest-stalker));
     and approaching sounds raising fear more than still ones ([Leiden thesis](https://theses.liacs.nl/pdf/20152016-KockesenG.pdf)).
4. **The items, about thirty, each with a reason.** Today there are about twenty: the kit, chalk, batteries, candles,
   matches, oil, a lantern, the headlamp, bones, skulls, tins, bottles, the cross, the totem, sketchbook pages, the
   notebook, the map and the swung weapons. Which stay, what each is for (the cross and the totem have no use yet), and
   the new ones: bullets, keys, notes, clues, found maps, the necklace, what monsters drop. How many sticks of chalk
   you start with, now one is 50 marks. Then **the Cata Guide**: how it looks, what starts known and what starts
   unknown, how you write in it.
5. **Lights, and the rules for each** (Ric, 2026-12-02: "lights are a massive deal in this game and they work pretty
   well so far but light sources and the rules for the light sources need to be figured out"). Today: the
   **flashlight** (a beam, 5 m, a set of batteries lasts 10 minutes and takes 2.6 s to change in the dark, dims over its
   last quarter; you start with 3 sets), the **headlamp** (hands free, a bit brighter, same batteries, rarest thing
   there is), the **oil lantern** (all round, softer, flickers, 20 minutes of oil), the **candle** (dimmest, 15
   minutes, can be set down) and **matches** (25 to start). To settle: which light sources there are (keep these, add
   any?), and for each how far and how bright, beam or all round, how long, what it burns and how rare that is, whether
   it takes a hand, whether it can be set down and left, and what happens as it runs out. Then how light meets
   everything else: which monsters see your light first, which are drawn to it or kept off by it, whether being dark
   hides you, and what other players see of your light. Before holding things, because the light is what is in your
   other hand.
6. **Holding and using things.** What "in your hand" is: one hand or two, the light in the other, how a thing gets
   from the pack to the hand and back, and what each item does when used.
   **Decided (Ric, 2026-12-02): click an item in the pack and its choices come up along the bottom of the screen** —
   **Drop**, **Use**, **Consume**, **Put in hand** — so it works the same with a finger and a mouse. Only the choices
   that item has are shown. On a computer most of these will also have a key (Ric: "some of that is more of a mobile
   problem less of desktop since we can use keybinds"), so the bar matters most on a phone. Still to settle: what other choices there are (perhaps throw, lay down, give to another
   player, read, write in, light or put out, reload), and which items have which.
7. ~~**Stamina.**~~ Done 2026-12-03: 5 s of sprint, 2 s before it starts coming back, 12 s to fill, usable while it
   fills; a small grey bar over your head, no breathing (README, "Stamina, dying, and the eraser").
8. **Phone, computer, and the settings to change them.** **The controls page is built** (2026-12-06, Ric: "Settings
   for controls and controls need to be updated ... grab what you need from [KONDRITE]", "make it so the controls are
   editable"): Keys, Mouse, Touch and Controller tabs, every key, mouse button and controller button changeable,
   turning with the keys while the mouse is still followed, the touch buttons dragged where you want them, a stick in
   one place, sizes and left-handed, and Settings and Controls as a page of their own on a phone. README, "Settings and
   Controls". Still open below: going through every other screen on a phone, first person, and speed on a phone.
   The rest of the item as it was: Once moving, holding and stamina are settled: what each
   must do the same and what may differ, then going through every screen and action on a phone. Is first person a
   computer-only later step? **And a controls page** (Ric, 2026-12-02: "we need to be able to change settings too"):
   on a computer, keys you can change, and other ways to move for people on a laptop without a mouse (Ric's examples:
   space or the up arrow to go forward and the arrows to turn); on a phone, moving where the buttons are. **Borrow
   from KONDRITE** (Ric: "some of the settings can be stolen from kondrite"): its controls page in
   `kondrite/game/settings.js` and `controls.js` already has tabs for the mouse, keys, a controller and the
   touchscreen, keys bound by where they are on the keyboard (so WASD stays put on a French one), two touch layouts
   (a stick, or arrows) and dragging the touch pad where you want it. Decide which of that Catacombs takes.
   **And speed on a phone** (Ric: "that will all need checking when we get there"): the freezes were on a computer,
   so measure a long walk on a phone too, mobs loading in included.
9. **Sound.** The stone footsteps first; then the listening-room pass, writing down each sound that is wrong, the
   acolyte's scream among them. Exit music is still undecided.
10. **Signing in and saving.** *(Multiplayer accounts built 2026-12-10, `docs/ACCOUNTS.md`: prizes and settings kept on the site account, prizes written only by the checker. Single player's save is still to come.)* Single player saves only with an account, so this comes before the stories need it:
    the sign-in page, and what a save holds. **Awards are only really received with an account**; someone could make
    their page look as if they had one, so look for a way to protect them a bit — not super important (Ric,
    2026-12-02).
11. **Servers for many players.** *(Settled 2026-12-03: five to a server, host included, `MAX` in multi.js. The host leaving: built 2026-12-11, README "When the host goes".)* About 25 to a server (research the number: how many the host's page and the room
    service can carry in lockstep). **When the host leaves, the server moves** (Ric, 2026-12-02: "pause it immediately
    for everyone and then ask who wants to be host"): in lockstep every player's page already holds the whole world,
    so a guest can take it over; the world stops for everybody, somebody says they will host, and the rest join them.
    To work out: what happens to the last moments the host had and the others did not, and what if nobody offers.
    Also **joining late**: what a player who comes in after the start can pick or aid.
12. **The map — Ric's.** He is drawing it ("at some point in time ill work on this too"): each floor's size, whether
    floor 3 is redone in kinds of place, which kinds still come in, then freezing it. Everything after this is placed
    on it.
13. **Your brother — Ric's.** The notes and what they say, how he follows you and how he can die, which exits count,
    and what winning looks like, with him and with only his necklace ("im not sure ill need to work on the rest of
    this too").
14. **Maps in the hand.** Every floor's map is carried from the start (Ric, 2026-12-03; was: found on the floor above), so: how exact each lower map is and what it names. Which clues
    carry a piece of a map. How a pencil mark is made and how many a map takes; how a map is handed over; which marks
    your brother left, where.
15. **The five prizes, one at a time** (each its own story with its own monsters and feel, and almost every puzzle
    dangerous: Ric, 2026-12-06, `docs/CAST-AND-FEAR.md`, "Stories, not floors"): where each is, what its clue says, which need a key (and where the key is) or
    a boss, what each does while carried (the ledger's exits and safe rooms), who hired you for each and where you
    hand it over. The drug's field, cow and burning, and what the others in the room see.
    **Started 2026-12-03 with the King's Crown**, written out from the first click to the award in
    [docs/KINGS-CROWN.md](docs/KINGS-CROWN.md) (design only). Its first section holds the rules Ric set for every
    prize that day: difficulty is how many puzzles and how hard each is (easy 2–3, medium 4–5, hard 6–7+); every
    puzzle's answer is where to go next; the first clue sends you to the first place. Levels (Ric): the brother's
    notes medium, the Grail hard, the crown medium, the drug hard, the wallet medium, the ledger easy.
    **The crown is built** (2026-12-03, all four stages; README, "The King's Crown"; multiplayer only so far). **The Holy Grail is written up** in
    [docs/HOLY-GRAIL.md](docs/HOLY-GRAIL.md) (draft, waiting on Ric), from his idea: the Grail is behind the Choir, who need the
    cross, and the cross is only had by winning Russian roulette at the spiritists' table; the table can be rigged,
    and working out how to rig it, and that you need the cross, are puzzles. The Cata Guide's line that the Choir
    love that Jesus died for their sins is the first teaser. Rewritten the same day as a story mode from Ric's own
    story: a rich man (Laurent Vasseur) hired Marcel a year ago; Marcel's last message on a terminal gives his camp's
    PIN (floor 2); torn map scraps lead to a headstone riddle (floor 3), the riddle to the Choir and Marcel's body outside
    it (floor 4), the camp's card to the table, where the tally wall (13 wins) and his signature, oil and bullet teach
    the rig; take the cross, not the gun; through the Choir; the locked door sends you for the key. Marcel's friend Julien (Ric) is a
    one-off acolyte on floor 3, blind by his own hand, lighting candles: come too close and he screams, the Mare kills
    him and follows you, and his journal (with the seal that opens the key's panel) is what the Grail cannot be had
    without. **Build order** (Claude's view, 2026-12-03): the crown first, since it makes the pieces both share (prize
    menu, letters, the log, papers in the pack, a drawn map over a real one, the award); the Grail second.
    **The brother's notes** (Ric, same day): a word puzzle in themselves, "certain words are capitalized or
    something", thought out as carefully as murder-mystery box puzzles.
16. **The roulette table**: where it is.
17. **Awards, the necklace, the collection.** Where the awards show in the terminal, keeping the necklace (both
    colours) and the prizes, and whether anything else is kept between games.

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

- [x] **Choosing a prize** before loading in (built: whoever makes the server picks it; the letter and confession are the clue). You start with its clue: a piece of paper saying where it could be.
- [x] **Somebody hired you** to bring it out (Garnier, for the crown): that is why you are going after any of them (Ric, 2026-12-02). Getting
      out with it means taking it back to them.
- [ ] **The prizes**, always in the same spots:
  - [x] **The King's Crown** (built 2026-12-03) — worth millions; searched for and never found; said to be buried with him.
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
- [x] Getting out with the prize is the win; dying with it drops it where you fall (DIRECTION.md).
- [x] ~~**Each player picks their own prize, and no two the same**~~ Changed 2026-12-10: a server is after one prize; the host leads, everybody else aids. Was: (Ric, 2026-12-02): the menu tells you what the others
      are going for. If somebody is going for the crown you cannot, but you can choose to **aid** him in getting it.
- [x] **The award** (built 2026-12-10/11: kept on the account, shown on the page about you as a cosmetic; the terminal doesn't show awards yet): whoever gets a prize out, and anybody who aided him, gets the award, **but it is only kept if you
      are signed in** — probably as an award on Ric's website (the site account). Not signed in, the game still looks
      like it gave you the prize, but the browser does not save it. The awards are shown somewhere in the terminal
      (Ric, 2026-12-02). **Future project:** the sign-in page needs working out first (Ric: "i need to figure out the
      sign in page this is a future project maybe").

### 3. Maps, in both games

Ric, 2026-12-02: "the first map shows you where you are. you can find the 2nd map on the first floor. you can find the
3rd map on the 2nd floor and 4th map on the 3rd floor. sometimes clues have parts of maps." This replaces
DIRECTION.md's "no maps of the bottom floors in single player".

**Changed 2026-12-03** (Ric: "everyone will have access to all the maps off rip. but they only show entrences and
exits they do not show where you are except for on floor 1 … it make the puzzles worth it so the drawn map you have
to line up with the real one"). This replaces finding each floor's map on the floor above.

- [x] Floor 1's map shows where you are (as it does now).
- [x] **Every floor's map is in the pack from the start.** Floors 2 to 4 show their tunnels and the ways in and out,
      and never where you are. The inspectors' passages carry their street names (Ric, 2026-12-03: "i like the names").
- [x] ~~Floor 2's map is found somewhere on floor 1, floor 3's on floor 2, floor 4's on floor 3.~~ Replaced above.
- [x] **The lower maps (2 to 4) do not show where you are** (Ric, 2026-12-02).
- [x] Some clues carry a piece of a map (the crown's three pieces).
- [x] **Every way down is numbered inside its ring**, the same number on the sheet above and below, 1 to 35 west to east (Ric, 2026-12-09: "The tunnels need numbered"). README, "Every way down is numbered".
- [x] **Five ways down to floor 2, seven to floor 3, three to floor 4**, way number 1 removed, the rest spread out (Ric, 2026-12-10). Now numbered 1 to 15. README, "Five ways down to floor 2".
- ~~**Pencil marks handed over with a map**~~ Removed 2026-12-11 (Ric: "map is yours never anyone else's"). Your pencil marks are your own and never go to anybody else.

### 4. Items, weapons and what you get

- [ ] **About 30 items, each with a reason** (Ric: "almost every item needs a reason and more items probably need to
      be added, probably around 30 items"). List what there is now and what each is for; cut or give a use to any
      that has none; then propose the new ones to Ric before making them.
- [ ] **Weapons are hard to find, bullets harder** (guns and rounds done 2026-12-02, README "Every weapon"; the swung
      weapons' rates are still as before) (Ric: "weapons need to be sought after and bullets even more").
      Lower how often they turn up in searches; measure it.
- [x] **Take a hooded man's gun when you kill him** (built 2026-12-02, README "Every weapon") (Ric: "if you kill a hooded guy you should be able to take his
      weapon"), with **4 rounds** in it (Ric, 2026-12-02).
- [x] **Killing monsters gives you things with benefits** (built 2026-12-02: a cataphile drops what he carried, an acolyte 1 to 3 candles and 2 to 10 matches, a hooded man his rifle once; the bosses' prizes wait on item 15) (Ric: "you should get things for killing monsters that have
      benefits"). What each drops comes out of the monster pass below.
- [ ] **Polish holding things, moving them to your hand and using them** (Ric, 2026-12-02).
- [ ] **The Russian roulette table's winnings: the cross, and the gun with 2 bullets. A bullet does 75 damage.**
      (The table is the parked spiritists' table in README, "Later: the spiritists' table in first person".)
- [x] **Chalk: 50 marks per stick** (built 2026-12-16: README, "Chalk"; `test/walk.test.mjs`) (Ric: "chalk needs to have a draw limit of 50 shapes"; "50 per stick"). A
      stick is used up after 50.

### 5. Every monster, gone through one by one

Ric, 2026-12-02: "i need to go through all the monsters with an llm to figure out exactly everything they do and how
they effect the stories and what they can do how they attack everything. most are done but some need worked on."

- [x] **A session going through the whole cast with Ric** (done and built 2026-12-02; README, "Every monster"), one at a time: what each does, how it attacks, how it
      touches the two stories (your brother; the prizes), what it drops when killed. Start from `mobs.js`, the README's
      batches and `docs/mockups/catacombs/characters.html`, and write the answers into the README.
- [x] **The swallower steals something** (built 2026-12-02 as Ric changed it in the monster pass: 1 to 3 kinds, never the map or papers, and they lie at its edge, not on the floor above) (Ric's example): it takes something from you — **never your main map**, but
      other maps can go — and puts it on the floor **above** you, where you were swallowed.
- [x] **Cataphiles can be swallowed too** (built 2026-12-03: one who walks onto a swallower freezes as it sags, it shuts on him three seconds later, and 1 to 3 kinds of what he carried lie at its edge; he is not seen again; nothing tells you, you hear it and go and look) (Ric, 2026-12-02): they lose something themselves, and what they lose ends
      up on the floor next to the swallower.

### 6. Stamina

- [x] **A stamina meter** (built 2026-12-03; README, "Stamina, dying, and the eraser") (Ric: "there needs to be stamina"). Sprinting spends it; walking or standing gets it back.
      **Only sprinting spends it** (Ric, 2026-12-02). Keep the rule that you
      can always outrun a cataphile ("never faster than 85% of the fastest you can run right now" already reads
      your current speed, so it will follow stamina).

### 7. Phone and computer

- [ ] **Built for both** (Ric: "the game needs to be built for mobile and for pc"). Go through every screen and every
      action on a phone: moving, running, the pack, searching, chalk, the maps and their pencil, typing a number at
      a phone, multiplayer menus. Write down what cannot be done with a finger, then fix it.

### 8. Still from DIRECTION.md

- [x] ~~More kinds of place on floor 2~~ and ~~freezing the map~~: Ric, 2026-12-11: "Floors are also good."
- [ ] The collection and achievements, in the browser first, then with an account.

### Also open

- [x] **Cataphiles' new look** — in the game 2026-12-16 (Ric: "go in the cataphile"): helmet, coveralls, satchel,
  from `docs/mockups/catacombs/cataphiles.html`; the Borrowed keeps the old look.
- [x] **A backpack, not an inventory** — built 2026-12-05 (Ric: "I like it. Push it"; README, "A backpack, not an inventory"); the mockup is `docs/mockups/catacombs/backpack.html` (2026-12-05, Ric: "I like the look sorta on the backpack but I think we can do better and make it nicer cleaner and easier to use"; on the first try, a grid of pockets with buttons under the pack: "I like the click and use buttons from before. Not your new ones … give a vertical slot for your notebook and map … make it feel more like a backpack and less of an inventory"). The notebook, map and sketchbook stand in a sleeve at the back, six elastic loops hold small things upright, big things lie on the floor of the bag (six loops and six on the floor are the twelve places), the flashlight stands in a side pocket and the weapon hangs on the other side; two of a kind stand together or lie in a pile, with how many on it. The name on hover and the plain list on a click stay the game's. Ric's answers on it (same day): "Pile can show number on it", "Batteries can go on a loop they are pretty important", and the floor "smaller and loops a bit bigger"; the mockup has all three.
- [x] **Old paper, dirtier the longer you are down** — built 2026-12-05 (Ric: "The papers. All of them … I want to age them up make them look more like real paper", then on the mockup `docs/mockups/catacombs/papers.html`: "It would be cool if it aged the longer your in the catacombs. Fully dirty at 3hrs"; README, "Old paper, dirtier the longer you are down"). Every paper is drawn by `draw/aged.js`, each old in its own way, and gets dirtier with time down, fully dirty at three hours. The carried floor maps are not aged yet: ask before adding it (they were laggy once).
- [ ] **The spiritists' table in first person** (parked 2026-12-01): the candle layer, the chairs, the resting hands,
      then the rewrite of `TABLE` in `table-play.js` (README, "What is wrong in the pictures").
- [ ] Sound waiting on Ric: exit music; the chest cue (door/key candidates in `sounds/listen.html`); the fleeing
      cataphile's whimper (S191–S193); the whisper-yell take; the operator's named callers (maybe never).
