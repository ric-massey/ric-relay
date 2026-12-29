# FARLIGHT

One button. A tap throws the little light through whatever is lit up in front of it. Miss, and it smashes you.

Until 2026-12-29 this was a "feel prototype" about hills and landing angles. Holding Space and doing nothing else
went 30% further than playing it well, and a run never ended. Ric: "i want it more fun less based on physics", and
from three ideas, "Smash run". **Don't bring slopes, landings or tilt back.**

## The rules (the `<script id="rules">` block in `index.html`)

- **In reach** (the thing gets a white edge), a tap smashes it, however high it is, and gives all three sparks back.
  **Out of reach**, it costs a spark and the chain; a spark grows back in 0.85 s. No sparks, no dash.
- **Close**: tapped less than 0.17 s before it would have hit you, a smash is worth double.
- **The multiplier** is one more for every 5 in the chain, up to 20.
- **Towers, drones, vaults** (2 or 3 hits) **and worms** kill. **Lamps** never do; they are only points.
- **A giant** ends each world after 26 s: the moon, a whale, a skull, an eye, a sun. You go in, and keep tapping to
  keep your light until you come out of the far side. Then the next world, faster. After the sun it goes round again.
- Patterns are spaced in **seconds**, not distance, so a faster world keeps its rhythm. The first world is spaced wider.

Nothing in that block draws or reads a clock, so `node farlight/test/smash.test.mjs --show` plays it headless with
people of different skill and with mashing. When tuning, look at that table first. On 2026-12-29 the middle run was 23 s for a first-timer,
52 s for an ordinary player, 84 s for a good one, and no more than 4 s for mashing.

## The page

- Everything is drawn and every sound is made in the page. Sound starts on; M or the button turns it off, and it is remembered.
- During a run the terminal button and the sound button are hidden and Mochi lets clicks through, because a tap anywhere is a dash.
- Leaving the window pauses it. Reduced motion takes out the shake.
- The best score is kept in this browser (`farlight.smash.v1`; the old key held a distance, so it is not read).
- `node farlight/record.mjs` makes the Arcade's clip and cover again (site served on :8912, Chrome and ffmpeg installed).
