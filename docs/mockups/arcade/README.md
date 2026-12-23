# Mockup: the Arcade as a rendered cabinet

A proposal for `gaming.html`, which this does not change (Ric, 2026-12-23: he asked how
to make the page "more realistic and better looking and less ai looking", then "Yep do
it" to a mockup). Open `index.html` from a server at the repo's root.

- The cabinet is a 3D scene rendered in Blender, with one camera and one set of lights,
  cut into pieces that each hold an edge of the window. As on the live page, nothing on
  it does anything but sit there.
- The printed art is the site's own games, stacked: Kondrite's ships and rocks, a
  Farlight wave, Interstate 40, and the Catacombs' real floor 1 (`catacombs/map/floor-1.png`).
- **Last Quarter**, **Massey's** and **The Relay** are suggestions for the sign. The
  buttons in the corner that switch them are only for the mockup.
- `img/kondrite.mp4` is Kondrite's own Survival mode from wave 10, all five ships flown by
  the game's bots, HUD hidden, recorded frame by frame on a made-up clock.
- The type on the screen is VT323 (`img/OFL-vt323.txt`).

## Making the pictures again

With `WORK` an empty folder, holding `fonts/` (Shrikhand and Bowlby One from Google
Fonts) and `art/` (`art.html`, `art-shots.cjs`, and `tunnels.png`: floor 1 cropped to
rows 150-1860 with everything but the pale tunnels made transparent):

1. `node $WORK/art/art-shots.cjs` draws the print art.
2. `python cabinet.py <mode> 200 40 <out.png> [s1|s2|s3]` (`pip install bpy`) renders:
   `nostick` to `main.png`, `deck` to `dk.png`, `stick` to `st.png`, `sign` to `s1.png`, `s2.png`, `s3.png`.
   A draft is `all 60 16 draft.png`, about 20 seconds.
3. `python cut.py $WORK docs/mockups/arcade/img` cuts them up.
4. `WV=9 node record-kondrite.cjs 5 4 <folder> 300 1`, with the site on :8912, then ffmpeg. The clip
   starts at frame 186 and wraps round, so the loop has one cut in it.
