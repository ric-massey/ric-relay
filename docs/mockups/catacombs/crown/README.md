# The ornate crown references

2026-12-10. Ric supplied a front-view pixel-art crown ("why not something like this?") and then its matching
overhead view ("from the top"). The design is bright engraved gold, purple velvet, curved jeweled arches,
red, green and blue stones, and a central cross finial. These references replace the blade crown as the mockup's
default; the earlier proposals remain selectable. **Since 2026-12-11 the front is the game's crown everywhere but on a
head** (Ric: "The higher quality one is the one that should be used everywhere else"): `catacombs/tools/bake-crown.py`
bakes `ornate-front.png` onto this mockup's 144 x 128 and 48 x 44 grids into `catacombs/draw/papers.js`. Replace the
PNG, then bake again. The overhead and smooth renditions are still review art.

**Preview on localhost; publish only when Ric asks.** Ric, same day: "no reason to publish to the main page
everytime. just do a local host." This overrides the repository's usual push-on-completion rule for crown
mockup iterations. From the repository root, `python -m http.server 8914 --bind 127.0.0.1` serves the drawing
table at `http://127.0.0.1:8914/docs/mockups/catacombs/crown.html`. Editing it only needs a browser refresh.

- `ornate-front.png`: transparent front cutout, 1254 × 1254.
- `ornate-top.png`: transparent overhead cutout, 1254 × 1254. Its purple centre is opaque, covering the head.
- `tiny-supplied.png`: Ric's latest exact 1024 × 1024 tiny-crown image ("try this"), imported without changes.
- `tiny-from-mockup.png`: the default 20 × 20 crown captured directly from the mockup's renderer, not cropped
  from Ric's screenshot. Ric: "the tiny one on the small guy ... pixel for pixel", then "from the mockup page".
  It is the north-facing crown at the small shelf character's 81-pixel canvas size: `round(14 * 81 / 56)`.
  Its pixels and transparent frame are frozen once, then rotated with nearest-neighbour sampling around the
  same fixed head anchor. The larger supplied image remains selectable. Save still sprite PNG exports this
  exact 20-square asset when selected. No image generation is involved.
- `ornate-data.js`: generated data URLs containing those PNGs' original bytes. A canvas reading an ordinary
  `file://` image is tainted in Chromium; a data URL lets the same mockup read pixels offline as well as on the site.
- `build-data.mjs`: dependency-free optional asset refresh. After replacing either PNG, run
  `node docs/mockups/catacombs/crown/build-data.mjs`. It embeds all four images. This is not a site build;
  open `../crown.html` directly.

The mockup preserves the source PNGs. Coarse renditions fit the visible alpha bounds without stretching,
with nearest-neighbour sampling on 144 × 128 (close-up), 48 × 44 (inventory), 48 × 48 (overhead), and 14 × 14
(wearable) grids. Overhead rotation inverse-samples each target pixel for upright wearers. The King is lying
face up: his 10-pixel crown is the front projection, set above his brow, not the overhead cap (Ric: "the skeliton
wouldnt have the overhead crown").
**Smooth crown** (Ric: "the small one was smoother in rotation ... used up the full pixels") keeps a 1024-pixel
rendition of the full overhead artwork and rotates it as one image, with high-quality canvas sampling. It is
composited **after** the coarse 56-pixel character is enlarged to the preview's screen pixels, including device
pixel density up to 2×. The same crown remains 14 game pixels wide physically; more display pixels carry its
detail. The body is still enlarged with nearest-neighbour sampling. Facing can move by one degree, while slow
turning uses a continuous angle; reduced motion still stops automatic rotation and shimmer. A fixed comparison
shows both coarse and smooth renderings, including enlarged crown details. The Smooth crown checkbox controls
the main wearer, overhead views and eight directions. The lying King continues to use the front view.

**Follow mouse** is the default aim mode (Ric: "stutters ... make it so they fallow my mouse"). Each live
character faces the cursor from its own centre; its enlarged crown detail shares that heading. Pointer input
is applied on the next animation frame without a turn-speed limit. Turn slowly is off initially, and enabling
it switches mouse following off; moving Facing selects a fixed angle instead. The eight-direction shelf stays
fixed for comparison. Static large art and the King are cached, and offscreen moving views are skipped during
aim updates. Scrolling or resizing refreshes visible previews. The actual game's character painter is reused.

The PNG buttons export the selected rendition with transparency: smooth overhead/wearable exports are
512 × 512; coarse exports remain 48 × 48 and 14 × 14. The source PNGs retain their original detail here for
later art work. None of these previews changes the actual game renderer.

**28-pixel tiny design, same day:** Ric clarified "just the tiny top view needs to change ... like maybe 28
pixels". `tinyCrown28()` in `../crown.html` is a new, deliberately drawn 28 × 28 overhead sprite: four broad
purple velvet panels, two crossing gold arches, a compact ruby and two side stones, with short rim mounts.
It is code-drawn pixel art, separate from the generated reference PNGs. Its `Tiny crown` selector switches
between this design and the original overhead artwork for the live wearers, enlarged tiny samples and eight
directions. The large front and overhead references and the lying King's front crown keep their original art.
The 28-pixel source still fits the same 14-game-pixel physical head size. Smooth rotation uses the 28-pixel
sprite as one image; the coarse comparison samples it down onto the 14-pixel game grid. `Save still sprite PNG`
exports the source drawing with transparency. Other crown styles keep their own art.

**Keep the 14-pixel still, same day:** Ric asked for sharp, box-like edges and clarified that the "fourteen
pixels across" version "looks good as a still picture". The default is now **14 px · crisp still**; the 28-pixel
draft remains an option. Both are fixed north-facing pixel sprites. Smooth rendering first enlarges those
square pixels with nearest-neighbour sampling, then rotates that enlarged image at display resolution.
Direct interpolation of the tiny source had softened its edges. The same pixel layout now turns as one piece,
while the coarse comparison still re-samples onto the game grid at each angle. `Save still sprite PNG` exports
the selected native, unrotated 14- or 28-pixel sprite. Large reference artwork is unchanged.

**Supplied image and head attachment, same day:** Ric first supplied a 512-square image with "use this", then asked
for it to be "locked ont his head" and the frames lined up. This image is now the default. The copy on disk
is byte-for-byte identical to the latest supplied 1024-square "try this" file (SHA-256
`1b2947d06b342392d7cc313cc492de5ad91bdf3e6e2ea7f37cab24e1f1278666`). It is an RGB PNG with a black backdrop;
only exact RGB 0,0,0 is made transparent when compositing in the mockup. Every non-black pixel is kept. No
image generation or redesign was applied to this supplied tiny image. Ric reattached the identical file and
reiterated "this exact image ... the same exact pixel art". The supplied source now bypasses texture reduction
and uses nearest-neighbour sampling for both rotation and head attachment. This keeps its pixel clusters sharp
without changing the continuous mouse-facing angle. The smooth filtering described above applies to the large
overhead reference, not this exact tiny source.

The full square frame is preserved, without angle-dependent trimming or recentering, so its image centre
is one stable rotation pivot. `standingHead()` matches the actual character painter's 7.5-degree standing
head pose and its .02 m head offset. The crown is placed on that pose's head centre, not on a separate
continuous mouse-angle position. Its image can still turn smoothly. The main wearer, both comparison
characters and the eight directions use the same attachment rule. `Save still sprite PNG` exports the
selected rendering source (1024 × 1024 for the latest supplied image), with the render-time transparent backdrop;
the original source PNG remains unchanged. The older 14/28-pixel drawings are alternate options.

## Preparation and provenance

The front and large-overhead reference images were supplied by Ric in this chat. Built-in `image_gen` prepared transparent cutouts with
`transparent_background: true`, using each supplied view as its edit target. These are edited reference images,
not a claim of original hand-drawn artwork. The original generated outputs remain in Codex's generated-images
folder; the two selected PNGs were copied here for the project. No API/CLI fallback was used.

### Front cutout prompt

> Use case: background-extraction. Edit target: the supplied pixel-art royal crown image. Preserve the actual crown's design exactly: rich golden ornament, purple velvet cap, curved arches, blue green and red jewels, central gold-and-jewel cross finial, front viewing angle, and all of its sharp chunky pixel clusters. Remove only the black background and the floating speckled noise outside the crown. Deliver one clean game-art crown cutout with genuine transparent background, no text, no shadow outside the object, no extra objects. Frame the complete crown fairly tightly, with a small even transparent margin. Do not simplify it into a symbol or redraw it as smooth vector art. Do not soften or antialias the pixel clusters. The user supplied this particular image as the direction they want; keep the distinctive silhouette, richly decorated band and purple velvet.

### Overhead cutout prompt

> Use case: background-extraction. Edit target: the user's supplied TOP-DOWN pixel-art crown. Preserve this specific drawing of a royal crown from directly above: circular gold rim, eight gold jeweled radial arches over a solid purple velvet cap, central red and green jeweled gold cross ornament, small gold cross/lily finials around the perimeter, red green blue stones. Remove only the black background and floating noise outside the crown. Keep the whole crown and genuine transparent background outside it, tightly framed with a small even transparent margin. Do not introduce perspective tilt. Preserve the opaque purple velvet cap inside the crown: its centre is NOT a hollow hole. Keep the sharp chunky pixel clusters, gold highlights and design of the supplied image, with no soft vector redraw. No text, no extra objects, no shadow outside the crown. Intended as the overhead wearable projection matching the user's front-view gold and purple royal crown.

**Drawn at every angle, 2026-12-11:** Ric: "everything except the top view ... is so close", meaning the large
overhead reads and every small crown on the character did not. Every small version so far was the picture
shrunk, then turned: shrinking blends away the dark outlines the large view depends on, and turning a 20-pixel
picture breaks its straight lines into a different blob at each angle. `drawnCrown(size, angle)` in
`../crown.html` is never a picture. It draws the crown fresh on the grid at each angle from the top view's plan:
a one-pixel dark outline, a round gold rim, four gold arches over purple velvet, and the red stone; the thinner
diagonal arches, red rim stones and points appear from 18 px, blue rim stones from 24 px. The rim stays round and
only the arches turn. Its light is fixed in screen space, top left, so it stays put while he turns. It is the
default `Tiny crown` (**Drawn at every angle · 14 px**); the game grid draws it at 14 px, and Smooth crown draws
it at 28 px and enlarges those pixels square. The earlier tiny options remain selectable, and the large views
are unchanged.

**Points and lamplight, same day:** Ric agreed to two changes after the first pass. From above, the ring of points
is what says crown rather than shield, so each arch now ends in a point that stands past the rim and narrows to its
tip (the small diagonal points only from 18 px). To leave room for them inside the same 14-pixel square, the body
is about 10 pixels across at 14 px, so a little of the hood shows around it. The first pass's near-white gold looked
pasted on beside the lamplit body, so the gold and the purple are both deeper (`drawnInk`).
