# The Arcade's cabinet

`arcade.html` is the page; this folder holds its pictures (`cabinet/`), its type
(`fonts/`) and Kondrite's clip. The tools that made them are in `docs/arcade-cabinet/`,
out of the sitemap and the terminal's search, which list every page under `assets/`. It went live on
2026-12-24 (Ric: "Yes, replace the live Arcade page with this one"). He had asked how to
make the page "more realistic and better looking and less ai looking".

- **It is ricmassey.com as an arcade.** The first version printed Kondrite's ships all
  over the box, and Ric turned it down: "I have so many other games it should be like
  Ricmassey.com. Not Kondrite", then "imagine Ricmassey.com if it was just an arcade.
  That's what the arcade is". So the box is the site's silver, black and pink, and no
  single game leads its art.
- **The screen is an old arcade's game-select menu** (Ric, 2026-12-23: "Inside the box
  needs to be arcade like I'm thinking how old arcade menus were for selecting the
  game"). It had been the front door with games for rooms. Now: every name in one list,
  Ric's five in white and the nine classics in amber, and a window showing the game you
  are on, drawn 320 dots across. Each row is a plain link. Until somebody touches the
  page, and again after twenty idle seconds, the menu steps through the games by itself;
  with reduced motion it holds still.
- The cabinet is a 3D scene rendered in Blender, with one camera,
  cut into pieces that each hold an edge of the window.
- **The lights flicker on** (Ric, 2026-12-23: "What if we made it so it was like a light
  turns on and it illuminates the surfaces?"; 2026-12-24: "make the lights flicker on
  please. make it feel like your in an arcade"). The scene is rendered once for each
  light, and `cut.py` adds them up into a dark picture and a lit one of every part. The
  sign has two tubes that stutter on out of step, each taking its own side of the box with
  it; then the three buttons come on one at a time, then the screen's glow. After that the
  buttons take turns to dim, and now and then the left tube dips. Lit is the ordinary
  state, so without JavaScript the box is simply on, and with reduced motion nothing on it
  moves. **No light may brighten more than three times in one second** (the seizure limit).
- **The arcade is behind you.** Two more renders, `*-hallp.webp` (pink, from the left) and
  `*-hallb.webp` (blue, from the right), hold only what a row of machines and some neon
  behind the visitor add: light on the box, and reflections in the tiles, bolts and glass.
  The page lays them over the box and moves them apart, in steps: a smooth fade redraws
  the whole box every frame and halved the frame rate. The reflections cross the words, so
  their strength in `cut.py` is set by contrast: the worst word must stay above 4.5:1 with
  both layers at full.
- The screen's own light (`*-glow.webp`, in white) is coloured with the average of the
  picture in the window. The nav is black because a white bar spoiled the dark room.
- **The sides are boards, not lit panels** (Ric, 2026-12-23: "the sides shouldnt be iliminated. those are
  normally boards. look at real arcade cabnets"). They had been glossy tiles that looked backlit. Now they are
  plywood in thin black paint with the games screen-printed flat on it, matt, with the grain showing. `cut.py`
  gives them little of the screen's light and the neon's; don't turn that up. Each of the fourteen
  games has the same square, plus the site's triangle.
- **The screen is a curved tube behind flat glass** (Ric, same day: "make the screen a bit curved make it look
  like those screens where they are sitting behind a glass"). One curve is used in three places and has to stay
  the same in all: `BOW` in `cabinet.py`'s bezel, `hole()` in `cut.py`, and `BOW` in the page's `bend()`. The
  page moves and tilts each line of words whole, so they stay sharp and a link is where it looks; the
  picture in the window is really bent, a strip at a time (`show()`). Words that scroll stay straight.
- **The tube is two inches behind the plexiglass, and has to look it** (Ric, 2026-12-23: "real ones are like a tv an
  inch or 2 behind plexiglass and you can tell"). Four things say so: you see the walls of the box round the
  tube (`DEEP`, `SX`, `SY` in `cabinet.py`, `hole()` in `cut.py`; `--edge` on the page, which is narrower on a phone;
  he asked for "a bit deeper" once already); the picture lights those walls
  (`bezel-glow-r/g/b.webp`, mixed to its colour); there are two sets of reflections, straight ones in the flat plexiglass (`pane-*.webp`) and curved ones
  in the tube (`glass*.webp`); and the two slide by different amounts as the mouse moves, with the picture
  sliding a little in its frame. On a phone only the reflections slide, with the scroll. `pane.webp` is the dust,
  hairlines and finger marks. The words cross all of this, so check their contrast (4.5:1) after any change.
- **The sides stand on the panel** (Ric: "where the side wall connects to the board looks flat how can we make that
  nicer?"). They used to stop dead at the panel's back edge. `side-*.webp` now reach 56 layout px down over it, cut to
  the sides' own outline (`foot` in `cabinet.py`), so the seam runs toward you with a black trim strip along it, the
  pink edging lands in a foot, and there is a soft shadow where they touch.
- **It is a tiny bit used** (Ric: "make it look a tiny bit used"): ink rubbed off the boards, a scuffed panel, dirt round
  the buttons. There was a cigarette burn too, until he asked for the black mark to go. All of it is drawn by `boards.py`; keep it light.
- **The buttons press and the stick moves** (Ric: "make it so you can press the buttons and when you move up and
  down on the page it moves the stick"). This reverses his "only the light changes" of earlier that day. PLAY opens the game you are on,
  RANDOM picks one, LIGHTS turns the box off and on, 1P and 2P go to the next game for one or for more. The stick
  leans when you point, scroll, use the wheel or press the arrow keys, not when the menu steps by itself, and it can be
  dragged. They are extras for a mouse or a finger: every game is still a plain link, so they are hidden from
  screen readers and the Tab key. **A press moves the cap and
  nothing else** (Ric: "I dont like the light or shadow around the buttons when i press them i want them to just move"):
  `deck-half*` and `deck-down*` are every layer of the panel with the caps lower, cut to each cap's own outline, with
  the same lights and the same timing, so never brighten or widen them. The stick is
  nine renders side by side. LIGHTS changes at most once a second, for the flash limit above.
- **The window always moves for ten of the fourteen.** Ric's five play their clips, each
  cropped to where its action is (`data-x`, `data-y`, `data-zoom`: Offramp's crash is at
  the foot of its clip). Tic-tac-toe, Chess, Checkers, Tetris and Snake are played live
  by small players in the page, on the rules in `projects/arcade/engine.js` and drawn by
  `projects/arcade/preview.js`. The other four are the real cover pictures.
- **Choosing**: a mouse points, the up and down keys move and Enter opens, and a phone,
  which can't point, chooses by scrolling. `#tetris` on the address starts on Tetris.
- The box is `position: fixed` as well as its parts, or the sitewide visual modes in
  `effects.js` (which put a transform on it) collapse it.
- The scan lines cover the picture only, because across the words they cost contrast.
- Catacombs is first (Ric, 2026-12-23: "Catacombs goes first").
  `projects/arcade/test/pages.test.cjs` holds the order.
- `kondrite.mp4` is Kondrite's own Survival mode from a late wave, all five ships
  flown by the game's bots, HUD hidden, recorded frame by frame on a made-up clock.
- The type on the screen is the site's own pixel font, `fonts/cabinet.woff2`,
  so its sizes stay multiples of 8. The nav is Inter (`fonts/OFL-inter.txt`).

## Making the pictures again

In `docs/arcade-cabinet/`, with `WORK` an empty folder, holding `art_b/` (empty) and `art/` (`art.html`, with `REPO` replaced by your checkout's path; `art-shots.cjs`; and `tunnels.png`: floor 1 cropped to
rows 150-1860 with everything but the pale tunnels made transparent):

1. `node $WORK/art/art-shots.cjs` draws the print art into `art_b/`, then `python boards.py $WORK <repo>/assets/gaming/cabinet`
   prints it on the boards, wears it, and draws the glass.
2. `python cabinet.py nostick 200 14 $WORK/m`, the same with `half` into `$WORK/h`,
   `down` into `$WORK/dn` (the buttons part and all the way in), `pane` into `$WORK/pn` (the plexiglass),
   `python cabinet.py foot 200 14 $WORK/ft room` (the sides' outline)
   and `python cabinet.py stick 200 24 $WORK/st` (nine positions; `pip install bpy`, Python 3.11) render the lights on the
   graphics card if there is one, about a quarter of an hour in all on an M1, into
   `.npy` files of plain light. A draft is `cabinet.py all 60 20 $WORK/d`, 90 seconds;
   `python mix.py $WORK/d $WORK/d` makes an off and an on picture of it to look at.
   After a change to the screen or the panel alone, `tube` into `$WORK/tb` and `deck` into `$WORK/dk` redo just those parts;
   delete both before the next full `nostick`, because they go over it.
3. `python cut.py $WORK <repo>/assets/gaming/cabinet` adds the lights up and cuts the pieces.
4. `WV=9 node record-kondrite.cjs 5 4 <folder> 300 1`, with the site on :8912, then ffmpeg. The clip
   starts at frame 186 and wraps round, so the loop has one cut in it.
