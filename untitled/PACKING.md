# Packing by hand

Ric, 2026-12-31: thirteen steps, each a small game of its own that you can get wrong. "Any of the bolds are a mistake that could result in a malfunction. Or. Actually will. The game should not tell you if it was done correctly or not."

**Where it stands:** in the main game, for all three parachutes: the skydiving main, its reserve when he has landed under it, and the BASE rig (Ric, 2026-12-31, of the last two still being the animation: "put this in please"). Ric, the same day: "We need to use the actual models. So the camera will go from behind the character to above the actual parachute", and "the guy should walk over to do all those". The 31-second animation (`packing.js`) is still how he takes the rig off and puts it on; its middle is only used by tests (`me.byhand = false`). It is for a game: nobody should learn from it.

- **Press E at the canopy** (tap Pack on a phone). The camera goes from behind him to above the work. Press, drag and let go; Start over, Next step and Walk away are at the bottom. Walking off leaves it half done, and E goes back to the same step.
- **His hand does the work, not the pointer.** The pointer says where the hand is wanted. The hand follows the line you drew, at the speed a hand has, so a quick circle is still a circle. To lay it out he walks to the thing, picks it up and carries it.
- **He walks to each place**, turns to it, and kneels where the work is low.
- **He looks for a clear patch first**, up to about three steps away, so that no boulder is standing on the work.
- **What he did is what the next opening does, once.** `faults.js` still draws by chance for a pack he did not pack himself, as when he comes from the plane.

| File | What it is |
|---|---|
| `packgame.js` | the rules of the steps, which parachute has which (`KITS`), and `verdict()` |
| `packwork.js` | where each step is on the real thing, where he stands and the camera is, his hand, the shape of the cloth, and the small things drawn (toggles, bag, bands, pin) |
| `body.js` `packs()`, `goesTo()`, `kneels()`, `carries()`, `layOut()`, `eye()` | him doing it |
| `land.js` `work()` | the canopy in every state between lying there and in its bag |
| `tools/packgame-test.mjs` | the rules alone |
| `tools/packwork-test.mjs` (`good`, `bad`, `leave`, `quick`, `stones`, `jump`, `base`, `reserve`, `slope`, `shut`) | all of it through his body, and the jump after |
| `pack.html`, `pack-page.js` | the first try, flat from above. Not used by the game |

## The steps of the main

| Step | What you do | How it goes wrong | What that does (Ric's) |
|---|---|---|---|
| 1 Lay out | drag both into a straight line | crooked, bunched up | nothing (Ric) |
| 2 Stow toggles | draw the brake line down, push the toggle through at the ring | its loop is not at the ring, so the toggle is only beside it; or left out | **dives to one side on opening until both are unstowed, and likely line twists** |
| 3 Run lines | follow them up with your hand | wander off and they snag | nothing (Ric) |
| 4 Count cells | take nine from the nose | one slips and hangs | nothing (Ric) |
| 5 Separate lines | left A B C, then right A B C | wrong order, not far enough | nothing (Ric) |
| 6 Cocoon | tag to the front, wind, lay down | too few or too many turns | nothing (Ric) |
| 7 Cock pilot chute | draw the kill line right through | skipped or half done: the window is not green | **pilot chute in tow, which pulls the pack open in the end**. How long is luck (how loose the pin sits), and less the further it was cocked |
| 8 Tighten | sweep the air out slowly | rushed, air left in | nothing (Ric) |
| 9 S-fold, bag | two folds, bag over | folds too long or short | nothing (Ric) |
| 10 Rubber bands | line through each, circle to wind | **more than two turns on any band** | **bag lock** |
| 11 Into container | turn it, drop it in | lines at the wrong end | nothing (Ric) |
| 12 Close | flaps bottom, top, right, left, then the pin | any other order, or no pin | **pilot chute in tow** |
| 13 Stow pilot chute | fold twice, slide in | not folded, too far in, hanging out | nothing (Ric) |

A mistake is never announced, but it can be seen by looking, and a step can be redone until you leave it.

**The nine steps with no effect keep none.** Ric, 2026-12-31: "no the 9 dont need consiquences". Don't give them any. They are still noted (`untidy`), and nothing reads it.

## The other two

Each leaves out what that rig has not got. Steps not explained here are the main's. The ones in bold are the only ones that can go wrong in the air.

| | BASE rig, eleven steps | Reserve, twelve steps |
|---|---|---|
| | Lay out | Lay out |
| | **Toggles**: that brake comes loose | **Toggles**: that brake comes loose |
| | Run lines (no slider) | Run lines |
| | Count cells: seven | Count cells: seven |
| | Separate lines | Separate lines |
| | Fold the sides in: each edge to just past the middle | Cocoon |
| | Tighten | Tighten |
| | Lines in the pocket: six folds, edge to edge | S-fold, bag |
| | Fold it into the container: the lines' end first, the rest on top | Lines in the pocket: on its bag |
| | **Close**: bottom, top, right, left, then two pins. Wrong: pilot chute in tow | Into container: the top half |
| | Stow pilot chute | Press the spring pilot chute down |
| | | **Close**: right, left, pin; the cover follows. Wrong: it opens late |

- The BASE order is the one in `RIG.md`, "Packing it", from Apex's manual.
- **The reserve's order and its late opening are judged.** Closed wrong, it is slow (2 to 14 seconds) and never fails for good, as there is nothing after it. A real reserve is packed by a rigger.
- How he packed the reserve is kept (`me.spare`) until a reserve is pulled, over as many jumps as that takes. The main he cut away comes back packed, as before.
- **With main and reserve both out, how the reserve was packed is not counted.** Not made.

## What is sourced

- [Mirage G4 manual](https://miragesys.com/support/g4-owners-manual/), read as a summary: brakes set and spare line stowed; the kill line cocked before every jump, with a colored mark in a window by the pin (blue on theirs); the main's lines in three or four locking stows from the middle outward, then side to side, 12 to 15 inches left over; bag in with its lines down; flaps 1 to 4, the curved pin at the fourth; pilot chute folded in half and in half again, none of it showing.
- [Skydive Mag](https://www.skydivemag.com/new/gear-know-how-kill-line/), search summary: the window's mark is green, sometimes blue. [USPA](https://www.uspa.org/ask-a-riggerkill-line-pilot-chutes): a kill line that is too short keeps the pilot chute from filling, and is noticed as hesitation.
- Flaps bottom, top, right, left: `SKYRIG.md`, from UPT's instructions.

## For Ric's brother

- **Uncocked, answered (2026-12-31):** Ric's list says hesitation; USPA's manual, as summarised, says it can cause a pilot chute in tow. His brother: "It can do both it just depends on how loose your pull chord is from what I have heard it will be a tow but then eventually pull it out". So the game does both: a tow, then it opens. This is hearsay by his own words. "Pull chord" is read here as how tight the closing pin sits; if he meant the kill line, only the numbers in `packed()` (`faults.js`) change.
- **Two wraps or three:** jumpers disagree in what was found about whether even double wrapping risks a bag lock. No source gave "more than two".
- **Not found in a manual that could be opened:** how steps 3 to 6 look (Vector, Javelin, Infinity, Avalon and Firebird would not open). They are drawn from Ric's list and are judged. So are all the tolerances.

## Judged, or not made

- All sizes, speeds and tolerances of the work, and the seconds an uncocked pilot chute tows (2 to 14, down to 40% of that if nearly cocked), are judged and not measured.
- **Stones:** the spread canopy lies over them (`drape.js`). The packing shapes do not: he looks for a clear place to lay it out, and with none near, a stone could still show through.
- **An uncocked pilot chute is drawn as a pilot chute in tow.** A bag lock is its own thing since 2026-12-31: the bag up on the end of its lines (`SKYRIG.md`).
- **A toggle not stowed** opens with that brake loose, and dives to that side. The likely line twists are not added.
- From his list too: unstable when thrown, line twists; on his back, a horseshoe possible. `faults.js` has more twists when unstable, and a pilot chute round the ankle from his back. A horseshoe comes from the plane's door and not from his back (`SKYRIG.md`); packing never causes one.
- The BASE container's flaps and the reserve's were modelled open and shut but not between. `turning()` in `packwork.js` swings each one round a fitted line and lays it on the shut pack's outside.
