# Mockup: the Arcade as a rendered cabinet

A proposal for `gaming.html`, which this does not change (Ric, 2026-12-23: he asked how
to make the page "more realistic and better looking and less ai looking", then "Yep do
it" to a mockup). Open `index.html` from a server at the repo's root.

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
- The cabinet is a 3D scene rendered in Blender, with one camera and one set of lights,
  cut into pieces that each hold an edge of the window. Nothing on it does anything.
- **The lights come on** (Ric, 2026-12-23: "What if we made it so it was like a light turns
  on and it illuminates the surfaces?"). The scene is rendered once for each light: the dim
  room, the sign's tubes, the button lamps, the screen. `cut.py` adds them up into a dark
  picture and a lit one of every part, and the page fades from one to the other when it
  opens: the tube catches, then the buttons, then the screen. The screen's light is a layer
  of its own (`*-glow.webp`, in white) that the page colours with the average of the picture
  in the window. Lit is the ordinary state, so without JavaScript or with reduced motion the
  box is simply on. The tube flickers once; keep it under three flashes a second.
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
  `effects.js` (which put a transform on it) collapse it. The live page has that bug.
- The scan lines cover the picture only, because across the words they cost contrast.
- Catacombs is first (Ric, 2026-12-23: "Catacombs goes first"). The live page and
  `pages.test.cjs` still put Kondrite first, so both change if this goes live.
- `img/kondrite.mp4` is Kondrite's own Survival mode from a late wave, all five ships
  flown by the game's bots, HUD hidden, recorded frame by frame on a made-up clock.
- The type on the screen is the site's own pixel font, `assets/gaming/fonts/cabinet.woff2`,
  so its sizes stay multiples of 8. The nav is Inter (`img/OFL-inter.txt`).

## Making the pictures again

With `WORK` an empty folder, holding `fonts/` (`Inter.ttf`, the variable font from
Google Fonts) and `art/` (`art.html`, with its Fraktur font path fixed to your checkout; `art-shots.cjs`; and `tunnels.png`: floor 1 cropped to
rows 150-1860 with everything but the pale tunnels made transparent):

1. `node $WORK/art/art-shots.cjs` draws the print art into `art_b/`.
2. `python cabinet.py nostick 200 24 $WORK/m` and `python cabinet.py stick 200 48 $WORK/st`
   (`pip install bpy`) render the four lights, about five minutes each on four cores, into
   `.npy` files of plain light. A draft is `cabinet.py all 60 20 $WORK/d`, 90 seconds;
   `python mix.py $WORK/d $WORK/d` makes an off and an on picture of it to look at.
3. `python cut.py $WORK docs/mockups/arcade/img` adds the lights up and cuts the pieces.
4. `WV=9 node record-kondrite.cjs 5 4 <folder> 300 1`, with the site on :8912, then ffmpeg. The clip
   starts at frame 186 and wraps round, so the loop has one cut in it.
