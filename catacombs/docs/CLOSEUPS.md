# The close-ups: every mob's pop-up screen, as it is now

Made 2026-12-18 for Ric, who is drawing new ones ("a list of all the visuals we know of the mobs, for the popup
screens. im going to make new ones"). This is a list to redraw from. **Redrawn so far, from Ric's own
pictures (2026-12-19): 50 the buried man, 15 the wall dead, 55 the third man**; the sheet below shows their old ones.

![Every close-up at its still frame](closeups-sheet.png)

`closeups-sheet.png` is the frame at about 0.13 s of each, the computer's shape, with its number in the corner.

## How a close-up works today

- **What it is:** the whole screen, no border, black to the edge. The monster is coming *out of the phone*: most of them
  have their hands (four fingers each) over the screen's edges and the mouth open. Pixel art, about 200 pixels across,
  each material drawn from its own ramp of eight colours (dead skin, cloth, bone, mouth, eye white, wool, black-and-wet,
  wax, metal, fire, rock, drowned skin). Things in front get a dark outline.
- **How it moves:** no build-up. At 0 it is already most of the way out, fills the screen in 0.05 s, shakes and presses
  closer for about a second (0.9 to 1.5 s, by monster), then cuts to black. Nothing flashes.
- **Three shapes** of every one: a phone upright (190×404), a computer (320×190), a phone on its side (410×190).
- **Settings:** Close-ups Full, Still picture or Off; a device asking for less motion starts on Still picture.

## Where they live (so new art can go in)

| File | What it is |
|---|---|
| `docs/mockups/catacombs/closeups.js` | **the source.** `SCARES` draws each one (a 3D shape turned into pixel art); `key` is how each comes in |
| `docs/mockups/catacombs/characters.html` | the cast's cards; each card with a close-up has a "Play the close-up, full screen" button |
| `docs/mockups/catacombs/bake-characters.py` | draws every frame once in a browser into `closeups.json` |
| `catacombs/tools/make-closeups.mjs` | copies the ones the game uses (`USED`) into `catacombs/closeups/` |
| `catacombs/closeups/<n>-0/1/2.webp`, `meta.js` | what the game opens: sheets of frames for the three shapes, and their timings |
| `catacombs/draw/closeup.js` | plays one |
| `catacombs/rules/mobs.js` | `closeup(p, n)` is where each is fired |

The rule (AGENTS.md): **change `closeups.js` first, then bake and copy**, except the drawn ones (50, 15, 55, 21), which come from their
pictures ("Making new ones", 5). Drafts for them go through
`catacombs/tools/pixelate-closeup.py` ("Making new ones", below).

## Making new ones (2026-12-18)

Ric is making new close-ups with Gemini and wants them in the game's own style, not looking generated. The way:

1. **Draw the pose yourself first**, even roughly, and give it to Gemini as the reference ("follow this composition
   exactly"), so the design is yours and Gemini only adds detail. One written style, the same every time.
2. **Generate, pick one, and treat it as a draft.**
3. **Put it through `tools/pixelate-closeup.py`**, which does to it what `closeups.js` does to every close-up now:
   shrinks it to the real pixel size of each of the three shapes, makes near-black the background, snaps every pixel to
   the game's colour ramps (the ones that fit it best, or the ones you name), cleans up lone pixels and adds the dark
   lines. Every colour that comes out is one of the ramps'.

   ```
   python3 catacombs/tools/pixelate-closeup.py gemini.png --compare 50
   python3 catacombs/tools/pixelate-closeup.py gemini.png --ramps 3,12,4 --shape desktop --compare 15
   python3 catacombs/tools/pixelate-closeup.py --ramps list
   ```

   It writes `<picture>-pixel/` beside the picture: `desktop.png`, `phone.png`, `side.png` at true size, each blown up
   three times to look at, and `compare-<shape>.png` beside the close-up it replaces. `--fit cover` fills the screen and
   cuts what spills (the default keeps all of it with black round it); `--smooth 0` keeps the grain; `--fire` lets it
   use the fire ramp for flames; `--no-outline` leaves the lines out.
4. **Finish the eyes, teeth and fingers by hand** (Aseprite, Piskel). That is where people look.

5. **Into the game, moving** (2026-12-19, Ric: "its not just a picture of them its full on movement"). Save the picture
   as `docs/mockups/catacombs/drawn/<n>.webp`. In `tools/drawn-closeup.py` write its `cut` (outlines of the parts that
   move on their own) and its `play` (what they do, second by second), and add it to `CAST`; add its number to `DRAWN`
   in `tools/make-closeups.mjs`. Then:

   ```
   python3 catacombs/tools/drawn-closeup.py --look 50        a sheet of its frames, to look at (delete it after)
   python3 catacombs/tools/drawn-closeup.py
   node catacombs/tools/make-closeups.mjs
   python3 docs/mockups/catacombs/bake-characters.py
   ```

   Start from the original picture, not the pixelate tool's draft: every frame is pixelated by itself. One wide
   picture does all three shapes. There at once, strongest by 0.3 s ("Still picture" shows that moment). **Each has
   its own performance and its own end**, never the same one twice: the buried man crunches the stone in his mouth,
   spits it at you and swallows the screen; the wall dead's wall rattles, his teeth chatter, his eyes go out, he cocks
   his head and bites; the third man's head goes in jerks, his mouth opens further than it should, then he looks at
   the shovel, lets go of the edge, takes hold of it, raises it and hits you in the face with it. His arm is
   from a **second picture, `drawn/55-arm.webp`** (Ric: "the hand you have just grabbing doesnt look good"): the same man to
   the pixel, holding the shovel. **A hand that has to do something needs a picture of it doing it**; never turn or
   invent one. Gemini will redraw a man in the same place if you attach him and ask for the one change.

   **Smooth** (Ric, the same day: "its pretty choopy all of them are"): 60 frames a second, every movement one flowing
   curve (`at`), shakes that wander (`wander`) and never jump frame to frame, and no second shake from the player
   (`own` in `meta.js`).

   **The washerwoman came from a video** (21, 2026-12-25). Ric liked her in it and said it "looks ai", "like the motion": she slid up at one
   speed and then stood in one pose for eight seconds. So **only a frame is used, never the video's movement**: `drawn/21.webp` is one
   frame, with the top of her cap from an earlier one (the frame cuts it off) and the drops that hung still in the air painted out. The
   puppet does the rest: she overshoots and settles, her hair is late to everything, her hands come one after the other, and it cuts to black
   as she reaches you. She had a second half, her mouth shut to a grin and then a lunge; Ric took it out ("just remove the mouth", and one lunge is enough). All the water (`drops`, `flood`) is drawn by the tool, not hers. Every place that moves is in `W21`.

**Gemini's first answer is the one to use** (Ric, 2026-12-19): asked to fix the hands, it made them worse. Change the
prompt and start again rather than correcting a picture.

### The style: an 18th-century engraving, in pixels

So it looks like nobody's generated pixel art, the style has a root in the game's own world: the catacombs were
made in 1780s Paris, and the papers, Garnier's letters and the notebook are old paper. The close-ups are drawn like
a period copperplate engraving or anatomical plate, turned into pixels: **shading done with crosshatch and
ordered-dither patterns, never smooth gradients**, ink-black shadows, bone and lamplit tones. Run these through the
tool with **`--smooth 0 --no-outline`**: the grain filter rubs the hatching out, and an engraving already has its own
lines, so the tool's on top turn the skin to black specks (seen on Ric's first buried man, 2026-12-19, which came out
best with `--fit cover --ramps 1,12,4,5`).

The style block, the same in every prompt:

> Pixel art jump-scare close-up for a dark 2D horror game set in the Paris catacombs in the 1780s. Drawn in the style
> of an 18th-century copperplate engraving or an anatomical plate from an old medical book, translated into true
> low-resolution pixel art. All shading is crosshatching and ordered-dither patterns made of single hard pixels, like
> engraved lines: parallel hatch lines that follow the form, cross-hatched in the shadows, sparse dots in the half
> light. No smooth gradients, no soft airbrush, no painterly brushwork, no glow, no lens effects, no anti-aliasing,
> no blur. Ink-black shadows. A limited palette of about 8 shades per material, shadows leaning cold and highlights
> leaning warm, like aged ink on bone-coloured paper lit by a lamp. A single hard light from one side. A dark
> 1-pixel engraved outline round each shape where it overlaps another. About 200 pixels across, scaled up with hard
> square pixels. The background is pure solid black (#000000) right to the edges: no wall, no vignette, no
> gradient, no fog, no border, no frame, no paper texture in the background. The monster fills the screen as if
> bursting out through the glass of a phone toward the viewer, its face very close and slightly off-centre, its
> mouth open; its hands come in from the left and right edges, four fingers each, gripping the edges of the screen.
> Grim and grounded, not cartoonish, not cute, not symmetrical. No text, no caption, no plate number, no signature,
> no watermark.

Then one of these after it:

- **15, the wall dead (and the King):** A brown, old human skull lunges straight at the viewer out of a wall of
  stacked skulls and the ends of long bones, which are hatched into shadow round it. Dark eye sockets with a tiny cold
  glint deep in each; the jaw hangs open on worn, uneven teeth. Its neck drags out of a ragged hole where it pulled
  free, with dust and bone chips falling, drawn as stippled dots. Two skeletal hands of brown bone grip the edges of the
  screen. Bone shades: #1a120e #38281c #60482e #8c7048 #b39a68 #d3c08c #ebdfb4 #fbf6da. Light from the upper right.
- **50, the buried man:** A quarryman buried in a collapse in 1774, half turned to rock, bursts out of a stone wall at
  the viewer. His head is cracked grey-brown limestone fused with dead skin, the cracks engraved as hard dark lines.
  One wide bloodshot eye stares; the other is a crushed dark socket. His jaw is wrenched open and packed with rubble
  and broken stone blocks, chunks of rock flying off. Two hands, half stone and half dead skin, with broken nails,
  grip the edges of the screen. Rock: #100e0c #221d18 #3a3128 #574a3a #78674f #9b8868 #bfac88 #e2d3b0. Dead skin:
  #0c0a10 #1c141c #352430 #5a3d42 #875f57 #b08a74 #d3b598 #efe0c2. Mouth: #270a10 #661c20 #b04a3c. Light from the
  lower left.
- **55, the third man:** The ghost of an 18th-century gravedigger who died underground on his way to the King lunges
  out of the dark. A battered, wide slouch hat; a face gone to wet earth, dark green-grey like drowned skin and mud,
  small sunken pale eyes; his mouth stretched open and full of dirt, a few crooked teeth; clods of earth flying off him,
  stippled. His old wooden shovel cuts diagonally across the frame, its iron blade dirty. One earth-stained hand grips
  the edge of the screen. Faint red candlelight on one side of him. Drowned skin: #080c10 #101c22 #1c3036 #2e4a4c
  #486864 #688a80 #94b2a0 #c8dcc4; earth and hat in dark browns and near-blacks. Light from the upper right.

**21 and 54, asked for 2026-12-25** (Ric: "keep somewhat of a similar style ... there are differences between the other ones we made
like that that are really updated"). Attach `docs/mockups/catacombs/drawn/50.webp`, `15.webp` and `55.webp` to each. These carry
their own style block, written from how those three came out. The hands are whole and clear of the face because
`drawn-closeup.py` cuts them out to move them. For 21, make the calm portrait first and attach it to the second.

(Ric had made a video of her by then, and 21 is made from it; her prompts are kept in case.)

21, the washerwoman, calm (what she looks like; her face at the edge of the floodgate's screen is now a frame of the video, `drawn/21-peek.webp`, `tools/washer-peek.py`):

> Pixel art portrait for a dark 2D horror game set in the Paris catacombs in the 1780s. Match the three attached pictures exactly in style: same pixel size, same amount of detail, same shading. Richly detailed, realistic, grim pixel art, like an 18th-century engraving turned into pixels: small hard square pixels, about 320 pixels across, shading in hatching and dithered dots, never smooth gradients. About 8 shades per material, cold ink-black shadows, warm lamplit highlights, one hard light from one side. No glow, no blur, no airbrush, not 3D, not plastic, not cartoonish, not cute, not perfectly symmetrical. Real wrinkled skin with pores, veins and cracks. The background is flat solid black (#000000) right to the edges: no wall, no fog, no border, no paper. Wide picture, 16:9. No text, no signature, no watermark.
>
> Subject: the Washerwoman, the ghost of a very old Breton washerwoman who drowned, seen calm. Head and shoulders, close, her head tilted a little to one side. She looks like somebody's sweet grandmother, and that is what is wrong with her: a small, kind, closed-mouth smile and soft wrinkles, but her skin is drowned grey-green, swollen and waterlogged, sagging off the cheekbones. Wide, round, pale eyes with tiny pinprick pupils stare straight at the viewer without blinking. Long, thin, soaking black hair with a purple tint hangs in strands past her chest and over part of her face, with bits of green river weed in it. A torn, soaked linen washing cap has slipped back on her head, and a wet grey linen shift clings to her shoulders. Water drips from her chin and hair. One long, thin hand with wrinkled fingertips and long pale nails is raised beside her face, whole and separate from it. Mouth closed, no teeth, no blood. Skin: #0d1716 #21403f #3d625e #56807a #7ba096 #a9c7b6. Hair: #0d0b12 #231f2c #3f384c. Light from the upper left.

21, the washerwoman's jump scare:

> Pixel art jump-scare close-up for a dark 2D horror game set in the Paris catacombs in the 1780s. Match the three attached pictures exactly in style: same pixel size, same amount of detail, same shading. Richly detailed, realistic, grim pixel art, like an 18th-century engraving turned into pixels: small hard square pixels, about 320 pixels across, shading in hatching and dithered dots, never smooth gradients. About 8 shades per material, cold ink-black shadows, warm lamplit highlights, one hard light from one side. No glow, no blur, no airbrush, not 3D, not plastic, not cartoonish, not cute, not perfectly symmetrical. Real wrinkled skin with pores, veins and cracks. The background is flat solid black (#000000) right to the edges: no wall, no fog, no border, no paper. Wide picture, 16:9. No text, no signature, no watermark.
>
> Subject: the Washerwoman, the same drowned old woman as in the attached portrait, at the moment she bursts up out of black water at the viewer. Same face, eyes, hair, cap and skin colours. The sweet smile has torn open far too wide, into a huge screaming mouth: long, thin, uneven yellowed teeth like needles, a black tongue, dirty water pouring out over her bottom teeth and down her chin. The kind wrinkles are now stretched tight. Both round pale eyes are wide open with pinprick pupils, one half hidden behind wet hair. Her long black hair whips outward in heavy wet strands with river weed in it, throwing water drops. Her face is very close and slightly off-centre and fills most of the height. Both hands reach toward the viewer, one near the left edge and one near the right: long bony drowned fingers with wrinkled fingertips and long broken nails, four fingers and a thumb each. Both hands are completely inside the picture, with clear black space between each hand and the face. Skin: #0d1716 #21403f #3d625e #56807a #7ba096 #a9c7b6. Hair: #0d0b12 #231f2c #3f384c. Teeth: #60482e #b39a68 #ebdfb4. Light from the upper left.

54, the thing:

> Pixel art jump-scare close-up for a dark 2D horror game set in the Paris catacombs in the 1780s. Match the three attached pictures exactly in style: same pixel size, same amount of detail, same shading. Richly detailed, realistic, grim pixel art, like an 18th-century engraving turned into pixels: small hard square pixels, about 320 pixels across, shading in hatching and dithered dots, never smooth gradients. About 8 shades per material, cold ink-black shadows, warm lamplit highlights, one hard light from one side. No glow, no blur, no airbrush, not 3D, not plastic, not cartoonish, not cute, not perfectly symmetrical. Real wrinkled skin with pores, veins and cracks. The background is flat solid black (#000000) right to the edges: no wall, no fog, no border, no paper. Wide picture, 16:9. No text, no signature, no watermark.
>
> Subject: the Thing, a pale creature that has lived in the dark tunnels so long that it has stopped being a person. It lunges straight at the viewer. A long, narrow, completely bald head that is too small for its hands, with thin, almost see-through skin stretched tight over the skull: blue veins, old scars, cracked dry patches, bone showing through at the brow. Where its eyes should be are two huge, deep, black pits, with a tiny cold point of light far down in each. No eyelids, no eyebrows, almost no nose, only two slits. No lips and no normal jaw: its mouth is a stretched round hole ringed with crooked, thin, inward-pointing teeth, with wet dark red flesh inside and strings of spit across it. The skin round the mouth is pulled into tight folds. Its face is very close and slightly off-centre and fills most of the height, with a long thin neck and sharp shoulder bones behind it going into black. Both hands reach past its face toward the viewer, one near the left edge and one near the right: very long, thin fingers with too many joints, swollen knuckles, and dirty split nails worn down from climbing stone, four fingers and a thumb each. Both hands are completely inside the picture, with clear black space between each hand and the face. No hair, no clothes, no blood, nothing below the shoulders. Skin: #120c12 #2e2028 #5a3d42 #875f57 #b08a74 #d3b598 #efe0c2. Mouth: #270a10 #661c20. Teeth: #60482e #b39a68 #ebdfb4. Light from the lower left.

If it comes back smooth, say: "Redo it as an engraving in pixels: every shadow made of hatch lines and dither
patterns of single square pixels, no gradients, about 200 pixels wide." If it comes back on old paper, say: "The
background must be flat #000000, no paper."

## The eighteen close-ups

"On" means the monster is in the game today. Off ones are kept for a later prize's story.

| # | Mob | In game | When it pops up | What the close-up shows now |
|---|---|---|---|---|
| 50 | **The buried man** | On (King's Crown cast) | Only if you are right beside the wall he comes out of; otherwise it is the hand and the chase. **It hurts.** | **Ric's own picture since 2026-12-19**: a quarryman half turned to stone, engraved in pixels; one staring eye, the other socket caved in to rubble, jaw wrenched open on broken stone, rocks flying off; whole hands (thumbs too) at both edges, over the jaw on a phone. |
| 51 | **The swallower** | On | When it shuts on you. | No face: the whole screen is a mouth seen from inside, pink-purple flesh with rings of long bone-coloured teeth pointing in toward a dark red throat. Lit from above. |
| 52 | **The wax man** | On | When he kills you, or strikes and you never saw him (not seen in the last 30 s). | A man poured out of old candles: yellow-gold wax head, the face run and dripping, two round staring eyes, little teeth, wax runs down off the chin, five candles burning in the top of his head. No hands. |
| 54 | **The thing** | On | When it kills you, or hits you and you never heard it coming. | Pale, bald, small long head, two huge black eye-pits and a round hole of a mouth ringed with teeth; long pale arms and hands on both edges. |
| 45 | **The Seven** | On (floors 3 and 4) | The moment you touch him (every time he is woken). | No head, no face: a black knot in the middle and seven long jointed black legs, thorned, reaching out to grip the screen's edges. Wet blue-black. |
| 15 | **The wall dead** | On (King's Crown cast) | When they come out of the wall at you; not when they hit or kill you. **Also the King**, every time you inspect him after taking the crown. | **Ric's own picture since 2026-12-19**: a big brown skull with a loose jaw and a point of light in each eye, in front of a wall of skulls and bones; two whole bone hands. |
| 47 | **The Mare** | On (with the man reading, floor 2) | Never since 2026-12-24 (her haunting is switched off); was when it reached you at the end of it. | A long bare horse's skull on a too-long neck, bone-yellow, small pale eyes, long teeth; a dark hairy body; dark three-fingered hands. |
| 21 | **The washerwoman** | On (flooded part of floor 3) | When she grabs you to pull you under; on the mechanic's job, when she takes one of you from the floodgate (floor 2). | **From Ric's own video since 2026-12-25**: an old drowned woman in a torn washing cap, grey-green, staring pale eyes, screaming; both hands held out at you. Up through the water in one scream, right up to you (0.85 s; at the floodgate it comes out of 5 s of black). |
| 8 | **The hooded men** | On (bunkers, floor 3) | When they kill you, or shoot you and you never knew they were there. | A black hood with the point fallen back, two eye-holes with real eyes in them, a submachine gun's muzzle pointed at you, a brown coat at the bottom. No hands on the edges. |
| 46 | **The demon** | On (the priest's, floor 4) | If it catches you. | Ash-grey, cracked all over with glowing yellow-orange cracks, forward horns, orange eyes, a fanged mouth; long grey arms with big hands on the edges. |
| 53 | **The one who hums** | On (floors 2 to 4) | When it has you. You only ever see it once. | Grey-teal, bald, too thin; two huge round eyes with bright rims; the mouth sewn shut with red stitches, straining open behind them; long thin arms and hands on the edges. |
| 16 | **The Choir** | On (one hall, floor 4) | Four seconds into the second blackout, when the laughing stops; everybody in the room sees it at once. | A shaved head, face tipped toward you, wide pale eyes, a huge grin of long teeth over a red mouth; grey shift; hands on the edges. |
| 11 | **La Voisin** | Off since 2026-12-24 (was one narrow way, floor 2) | Only when you have chosen right three times in a row; never for the poison. | A white coif framing the face, half her face burnt dark, one white eye, a wide grin of teeth; crimson velvet with gold at the bottom; a bottle held up in one hand. |
| 20 | **The White Lady** | On (floor 2) | If she throws you and it kills you, or you never saw her. | Pale ghost face in long straight black hair, dark hollow eyes, a long black screaming mouth; pale arms reaching in from the sides. |
| 48 | **The operator** | On (bunkers, floor 3) | When he attacks you on sight the first time, and if he kills you. | A grey-green rubber gas mask: two round fogged eye-glasses, one cracked, a round filter, black headset wires running everywhere; wool coat; pale hands. |
| 55 | **The third man** | On (King's Crown, red candle) | When the red candle burns down in your hand, the first time only. | **Ric's own picture since 2026-12-19**: a slouch hat, a grey-green face with blank white eyes, a huge open mouth full of dirt, a muddy shovel over his shoulder, one hand on the bottom edge. |
| 22 | **The Ankou** | **Off** since 2026-12-06 ("he is broken") | The moment he catches you stealing from his cart. | A skull with glowing eyes under an enormous black hat, long grey-white hair, his scythe's blade across the bottom; bony hand on the edge. |
| 27 | **The wisp** | **Off** since 2026-12-16 | When it turns round, only if you followed it a long way alone. | Looks like you: red cap, your coat, but no face, just a round hole full of teeth with the flashlight shining from the back of it. |

## Mobs with no close-up

These have no pop-up screen today. If any of the new ones are for them, they are new, not replacements.

- **The Borrowed** (King's Crown cast): **never a face**, by rule (AGENTS.md). His moment is the light going out 1.3 s
  and "I'm behind you". Giving him a close-up needs Ric to change that rule first.
- **The red one**: no full-screen close-up. His pop-up is **inside your pack**: his hand reaching in (seven poses,
  `draw/red-hand-poses.png`), or his smiling face (`draw/red-face.png`); reacts to the
  flashlight. Ric's approved preview is `docs/mockups/catacombs/red-one-preview.html`, and the game must match it
  (`papers.redOne`); change the preview first. Handoff: `docs/RED-ONE-HANDOFF.md`.
- **Cataphiles**: their card says "if they kill you, or shoot you unseen", but none was ever drawn and none is fired.
- **The priest**, **the man reading**, **the spiritists**, **the King** (he borrows 15, the wall dead's), and
  switched off: **the acolytes** and **the Court of Miracles**.
- **The small things** (things you see, hear, or that moved): never a close-up; they are not scares on their own.
