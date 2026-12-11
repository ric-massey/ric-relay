# The ornate crown references

2026-12-10. Ric supplied a front-view pixel-art crown ("why not something like this?") and then its matching
overhead view ("from the top"). The design is bright engraved gold, purple velvet, curved jeweled arches,
red, green and blue stones, and a central cross finial. These references replace the blade crown as the mockup's
default; the earlier proposals remain selectable. This is review art, not implemented game equipment.

- `ornate-front.png`: transparent front cutout, 1254 × 1254.
- `ornate-top.png`: transparent overhead cutout, 1254 × 1254. Its purple centre is opaque, covering the head.
- `ornate-data.js`: generated data URLs containing those PNGs' original bytes. A canvas reading an ordinary
  `file://` image is tainted in Chromium; a data URL lets the same mockup read pixels offline as well as on the site.
- `build-data.mjs`: dependency-free optional asset refresh. After replacing either PNG, run
  `node docs/mockups/catacombs/crown/build-data.mjs`. This is not a site build; open `../crown.html` directly.

The mockup preserves the source PNGs. Display renditions fit the visible alpha bounds without stretching,
with nearest-neighbour sampling on 144 × 128 (close-up), 48 × 44 (inventory), 48 × 48 (overhead), and 14 × 14
(wearable) grids. Overhead rotation inverse-samples each target pixel for upright wearers. The King is lying
face up: his 10-pixel crown is the front projection, set above his brow, not the overhead cap (Ric: "the skeliton
wouldnt have the overhead crown").
The PNG buttons export the selected display rendition with transparency. The generated source PNGs retain
their original detail here for later art work. A 14-pixel wearable necessarily loses most individual jewel detail.

## Preparation and provenance

Both source images were supplied by Ric in this chat. Built-in `image_gen` prepared transparent cutouts with
`transparent_background: true`, using each supplied view as its edit target. These are edited reference images,
not a claim of original hand-drawn artwork. The original generated outputs remain in Codex's generated-images
folder; the two selected PNGs were copied here for the project. No API/CLI fallback was used.

### Front cutout prompt

> Use case: background-extraction. Edit target: the supplied pixel-art royal crown image. Preserve the actual crown's design exactly: rich golden ornament, purple velvet cap, curved arches, blue green and red jewels, central gold-and-jewel cross finial, front viewing angle, and all of its sharp chunky pixel clusters. Remove only the black background and the floating speckled noise outside the crown. Deliver one clean game-art crown cutout with genuine transparent background, no text, no shadow outside the object, no extra objects. Frame the complete crown fairly tightly, with a small even transparent margin. Do not simplify it into a symbol or redraw it as smooth vector art. Do not soften or antialias the pixel clusters. The user supplied this particular image as the direction they want; keep the distinctive silhouette, richly decorated band and purple velvet.

### Overhead cutout prompt

> Use case: background-extraction. Edit target: the user's supplied TOP-DOWN pixel-art crown. Preserve this specific drawing of a royal crown from directly above: circular gold rim, eight gold jeweled radial arches over a solid purple velvet cap, central red and green jeweled gold cross ornament, small gold cross/lily finials around the perimeter, red green blue stones. Remove only the black background and floating noise outside the crown. Keep the whole crown and genuine transparent background outside it, tightly framed with a small even transparent margin. Do not introduce perspective tilt. Preserve the opaque purple velvet cap inside the crown: its centre is NOT a hollow hole. Keep the sharp chunky pixel clusters, gold highlights and design of the supplied image, with no soft vector redraw. No text, no extra objects, no shadow outside the crown. Intended as the overhead wearable projection matching the user's front-view gold and purple royal crown.
