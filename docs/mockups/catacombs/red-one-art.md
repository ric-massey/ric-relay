# The red one's hand and face: prompts for the pictures

For HORROR-2's "Made well" (Ric, 2026-12-06: "if writing out a prompt so i can have something else generate the face
and hand i can do that"). These are the original prompts. The game now plays the preview's art and motion (`redOne` in
`projects/catacombs/draw/papers.js`), which can be tried in `red-one.html` beside this file. The later [illustrated preview](red-one-preview.html)
and [handoff](../../../projects/catacombs/docs/RED-ONE-HANDOFF.md) have the finished mockup and its source art.

**What to send back:** two PNGs with a **transparent background**, nothing else in the picture.

- `red-hand.png`: tall, **40 × 74 shape** (e.g. 400 × 740 or 800 × 1480). It is scaled down to 40 × 74 pack pixels.
- `red-face.png`: wide, **84 × 64 shape** (e.g. 840 × 640 or 1260 × 960). Scaled down to 84 × 64 pack pixels.

Both are taken down to the game's coarse pixel grid, so big simple shapes and strong dark outlines survive; fine detail
and soft gradients turn to mush. Ask for low-resolution pixel art if the tool allows it.

## The hand

> Pixel art sprite, transparent background, a single creepy small hand and forearm seen from directly above, pointing
> straight down: the forearm enters from the top edge of the image and the hand hangs at the bottom with the fingers
> pointing downward. It is the hand of a small red imp-like creature, the size of a young child's hand but wrong: the
> four fingers are too long and too thin, bony, with knuckles that show, and short dark almost black pointed nails. The
> fingers are slightly spread, as if resting on something. Skin is a deep blood red to brick red, with three flat
> shading tones only (dark #3d0f0c, mid #6e1e17, light #a2382a), lit from the upper left, with a one-pixel very dark
> outline (#160504) all round. A faint ridge of knuckles along the back of the forearm. No glow, no highlights, no
> sparkle, no blood, no claws longer than the nails, no background, no shadow on the ground. Retro 16-bit style, very
> low resolution, about 40 pixels wide and 74 pixels tall, crisp hard pixel edges, no anti-aliasing, matching a dark
> muted leather-and-canvas backpack drawn in the same style. Tall portrait image.

## The face

> Pixel art sprite, transparent background, the head of a small red imp-like creature seen straight on, peeking up,
> looking directly at the viewer. Red all over (three flat tones only: dark #3d0f0c, mid #6e1e17, light #a2382a, lit
> from the upper left, one-pixel very dark outline #160504). Big pointed ears sticking out sideways, two short stubby
> horn stumps on top of the head, darker brown-red. Large perfectly round yellow eyes (#e2c21c with a lighter rim),
> wide open and unblinking, with small black pupils staring straight at the viewer: the eyes do NOT smile. A smile that
> is far too wide, stretching almost ear to ear, mouth slightly open, showing a row of many small, even, off-white
> teeth top and bottom, with ONE tooth missing near the middle of the top row, a clear dark gap. The expression is
> friendly in the mouth and dead in the eyes: unsettling, not cartoonish, not goofy, not monstrous-angry. The chin
> and neck fade off at the bottom edge (they will be hidden behind the backpack). No glow, no blood, no tongue, no
> drool, no background. Retro 16-bit style, very low resolution, about 84 pixels wide and 64 pixels tall, crisp hard
> pixel edges, no anti-aliasing. Wide landscape image.

## If the tool gives you choices

- Pick the take whose silhouette reads at a glance when shrunk to a thumbnail: that is how big it is in the game.
- For the face, pick the one with the emptiest eyes. For the hand, the thinnest fingers.
- Send two or three takes of each if you can't decide; they can be compared in `red-one.html`.
