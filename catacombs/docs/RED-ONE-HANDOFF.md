# The red one at the backpack

December 6, 2026. Ric asked to put the browser work on Ric Relay so Claude could find it. The
[playable preview](../../docs/mockups/catacombs/red-one-preview.html) is the latest hand and face
pass. Open it directly or serve the repository. Both sprites and both sound cues are embedded in
the editable HTML, so a saved copy works offline. The unlisted mockup has no visitor counter.

**In the game since December 6, 2026** (Ric: "i want the prievew and the preview edits put in how
they move how they react how they are in there. all of that"). `papers.redOne()` in
[papers.js](../draw/papers.js) is this preview ported whole, on the game's own pack and light. The
sprites are `draw/red-face.png` and `draw/red-hand-poses.png`, cut from the preview. The two audition
edits are the cues `red-face-gone` and `red-hand-gone`. The game's pack with him in it can be tried in
[red-one.html](../../docs/mockups/catacombs/red-one.html). Keep the preview and the game the same.

**Since December 24, 2026** the red ones are many (README, "The red ones"): the hand or the face can be in the pack on any opening on
floor 3, not by visit. The hand goes under the rim as its fingertips come within 6 px of it, which fixed them hanging outside.

## What Ric settled on

- **Face, second visit.** He is already peeking around the left or right edge when the pack opens.
  Sharp ears, oxblood skin, a steep open grin and the missing upper tooth tie him to the tooth he
  leaves. The deepest facial shadows stay even under a direct flashlight. The yellow glow follows
  the painted irises. It is strongest with the flashlight off and becomes a little dimmer as the
  flashlight gets brighter.
- **Face reaction.** The beam's average intensity across the visible part of the face must reach
  65% of full light (50% at first; Ric, December 6: "it needs a bit more light"). Aim, falloff and flashlight power all count. He then slips away in 278 ms,
  about 10% slower than the earlier 250 ms pass, with the mischievous giggle on his side.
- **Hand, first visit.** It is already curled over the rim when the pack opens. Any of the four
  edges can be used. The wrist stays behind the fabric and the knuckles pull the padded seam
  slightly. The four fingers curl together through seven poses. Keep the early reaction to the
  beam at about 53% local intensity. The light starts a fixed 1.77 s retreat. The fingertips clear
  the rim before the whole hand tucks under it, and the fabric hides the hand. Ric preferred that
  steady pace to a withdrawal that speeds up or pauses with the flashlight.
- **Preview controls.** Choose the encounter and edge, then open the pack. Move the pointer or tap
  to aim and use the slider to set the light output. The pack inventory buttons let you look away
  from him. With reduced motion, the encounter holds still until noticed, then cuts away.

## Artwork and sound

| Source | Use |
|---|---|
| [red-face.png](../../docs/mockups/catacombs/red-one-assets/red-face.png) | Transparent 840 × 640 face master, scaled to 84 × 64 for the preview. The shadow and iris glow are drawn in the preview code. |
| [red-hand.png](../../docs/mockups/catacombs/red-one-assets/red-hand.png) | Transparent 400 × 740 hand master for the anatomy, skin and resting grip. |
| [red-hand-poses.png](../../docs/mockups/catacombs/red-one-assets/red-hand-poses.png) | Transparent strip of seven 40 × 74 frames, from most curled to fully spread. The preview plays them in reverse on release, briefly blends between poses and aligns the leading fingertip. |
| [red-giggle-far-2.wav](../sounds/generated/red-giggle-far-2.wav) | Existing generated take for the face. The mockup embeds an MP3 audition edit with a short tail fade. |
| [red-hand-out-2.wav](../sounds/generated/red-hand-out-2.wav) | Existing generated take for the hand. The mockup embeds a slowed, low-passed MP3 audition edit for the canvas scrape. |

The sprites were generated for the mockup. The original sound credits and source descriptions are
in [CREDITS.md](../sounds/CREDITS.md#horror-2-2b-the-wisp-and-the-red-one-2026-12-06).
The illustration and cue audition edits are separate from the shipped game assets.

## Where to continue

The mockup has the placement, timing, beam tests, mask and draw order in readable inline
JavaScript. The face draws behind the pack, with each iris glow clipped by the pack. The hand
draws the wrist underneath and the fingers over the seam. It transfers the fingers to the layer
behind the pack once they clear the seam, then translates the full sprite under the pack.
The packed art and resting grip are cached and pointer movement schedules one draw per frame.

How the port is wired (kept for whoever changes it next): follow the existing `redhand` and `redface` events in
[the page](../page/loop.js) into `papers.redOne()` in [papers.js](../draw/papers.js).
Use the game's actual paper light and flashlight aim, starting with `world.lightOf(p)` and the
smoothed beam position in `papers.tick()`, in place of the preview's slider. Keep the encounter
visual and cue local to the player. Preserve the pack's inventory interactions, the world clock
and the Full, Still and Off close-up settings. HORROR-2's rules still decide when each event
occurs and what the red one leaves behind.
