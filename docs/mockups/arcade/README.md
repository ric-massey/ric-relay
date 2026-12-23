# Mockup: the Arcade as a rendered cabinet

A proposal for `gaming.html`, which this does not change (Ric, 2026-12-23: he asked how
to make the page "more realistic and better looking and less ai looking", then "Yep do
it" to a mockup). Open `index.html` from a server at the repo's root.

- **It is ricmassey.com as an arcade.** The first version printed Kondrite's ships all
  over the box, and Ric turned it down: "I have so many other games it should be like
  Ricmassey.com. Not Kondrite", then "imagine Ricmassey.com if it was just an arcade.
  That's what the arcade is". So the page on the screen is the front door with games for
  rooms (its silver, tight black type and pink dot, each card in its game's own
  lettering), and no single game leads the cabinet's art.
- The cabinet is a 3D scene rendered in Blender, with one camera and one set of lights,
  cut into pieces that each hold an edge of the window. Nothing on it does anything.
- The side art gives each of the fourteen games the same square, plus the site's triangle.
- Catacombs has the large card here. The live page and `pages.test.cjs` put Kondrite
  first (Ric, 2026-11-14), so that order has to change with it if this goes live.
- `img/kondrite.mp4` is Kondrite's own Survival mode from a late wave, all five ships
  flown by the game's bots, HUD hidden, recorded frame by frame on a made-up clock.
- The type on the screen is Inter (`img/OFL-inter.txt`).

## Making the pictures again

With `WORK` an empty folder, holding `fonts/` (`Inter.ttf`, the variable font from
Google Fonts) and `art/` (`art.html`, with its Fraktur font path fixed to your checkout; `art-shots.cjs`; and `tunnels.png`: floor 1 cropped to
rows 150-1860 with everything but the pale tunnels made transparent):

1. `node $WORK/art/art-shots.cjs` draws the print art into `art_b/`.
2. `python cabinet.py <mode> 200 40 <out.png>` (`pip install bpy`) renders:
   `nostick` to `main.png` and `stick` to `st.png`.
   A draft is `all 60 16 draft.png`, about 20 seconds.
3. `python cut.py $WORK docs/mockups/arcade/img` cuts them up.
4. `WV=9 node record-kondrite.cjs 5 4 <folder> 300 1`, with the site on :8912, then ffmpeg. The clip
   starts at frame 186 and wraps round, so the loop has one cut in it.
