# The Arcade's cabinet

`gaming.html` is the page; this folder holds its pictures (`cabinet/`), its type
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
  cut into pieces that each hold an edge of the window. Nothing on it does anything.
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
- The buttons, stick and bolts still do nothing; only the light changes.
- The side art gives each of the fourteen games the same square, plus the site's triangle.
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

In `docs/arcade-cabinet/`, with `WORK` an empty folder, holding `fonts/` (`Inter.ttf`, the variable font from
Google Fonts) and `art/` (`art.html`, with its Fraktur font path fixed to your checkout; `art-shots.cjs`; and `tunnels.png`: floor 1 cropped to
rows 150-1860 with everything but the pale tunnels made transparent):

1. `node $WORK/art/art-shots.cjs` draws the print art into `art_b/`.
2. `python cabinet.py nostick 200 24 $WORK/m` and `python cabinet.py stick 200 48 $WORK/st`
   (`pip install bpy`) render the six lights, about four minutes each on four cores, into
   `.npy` files of plain light. A draft is `cabinet.py all 60 20 $WORK/d`, 90 seconds;
   `python mix.py $WORK/d $WORK/d` makes an off and an on picture of it to look at.
3. `python cut.py $WORK <repo>/assets/gaming/cabinet` adds the lights up and cuts the pieces.
4. `WV=9 node record-kondrite.cjs 5 4 <folder> 300 1`, with the site on :8912, then ffmpeg. The clip
   starts at frame 186 and wraps round, so the loop has one cut in it.
