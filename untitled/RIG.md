# The rig

His BASE rig: the container on his back, the harness that holds him in it, and the canopy. Ric, 2026-12-30: "make a realisic or find a extremely realistic
parachute. it will need all the features of a real one", then "the backpack first without the canopy". The canopy came after ("Start the canopy"). **It is in
the game** since 2026-12-30: he wears the pack, and Space in the air throws the pilot chute (`README.md`, "The person in it"). Free models were looked for first; none found was both good and clearly free to use, so it is made here.

It is a BASE rig, not a skydiving one: one parachute, no reserve. A skydiving rig is a different, two-parachute thing and has not been started.

## What is on it

| Part | What it does |
|---|---|
| Container: side flaps, top and bottom flaps, padded back | holds the packed canopy |
| Two curved pins, closing loops, grommets | keep it shut |
| Bridle | runs from the pilot chute to the pins and pulls them |
| Pin flap | covers both pins and the bridle: sewn along his left side flap, stiffened, tucked in on its other side and at both ends; **opens** |
| Stretch pouch along the bottom, pilot chute, black leather handle at his right hand | what he throws to open it |
| Shoulder covers | hide the risers; **open** |
| Risers, three rings each, steering toggles, brake lines | under the covers, ready for the canopy |
| Lift webs, chest strap, lower band, hip rings, padded leg straps, buckles, keepers | the harness |
| Hook knife on his left | cuts a caught line |

"Open" is a shape on those parts, 0 to 1, that the game can move.

## The canopy

`tools/canopy.py` makes it open and flying, with him hanging under it, a toggle in each hand. In the pictures it is one still moment; in the game it flies, turns and lands ("In the game").

| Part | What it does |
|---|---|
| Seven cells, each split in two: top, bottom, and walls between with holes in them | the wing; air goes in at the open nose and spreads through the holes |
| Three vents underneath, in cells 2, 4 and 6 | let air in early, before the nose is open |
| 32 places for lines (A, B, C, D on eight ribs), joined in pairs on the way down | hold him up; dark gray |
| Brake lines from the outer tail, through the slider's back rings, then a ring on each back riser | steer and slow it; pale gray |
| Toggles, stitched black leather | what he pulls |
| Stabilisers, black, at both ends | keep it straight |
| Mesh slider just over the links, an open steel ring at each corner | slows the opening; all the lines of a link run through its ring and fan out above it |
| Risers with three rings, four steel links | join lines to harness |
| Bridle with both pins on it, pilot chute, tail pocket | what pulled it out, trailing behind |

The container is a second version of the packed one (`FLYING` in `pack.py`): flat, empty, flaps hanging open, two slack closing loops, pouch empty.

- **Its colors** (Ric, 2026-12-30: "make the parachoot look cooler keep it real but dark colors"): on top black, a thin charcoal stripe, a swept V of ash gray and midnight blue, charcoal, black tail.
  Underneath slate gray, the same V, black, slate: that side is always in shadow, and in black cloth the design disappeared. The blue is the one on his pack. The V was burnt orange for a few minutes: "remove the orange", so there is none on any of it. The V is cut from real panels
  with a taped seam at each cut (`ABOVE`, `UNDER` and `cuts()`), not painted, so another design is another set of cuts.
- **Leather and dust** (Ric, same day: "make the handles black and like a leather. remove the orange. dust it up a but this is a game."): toggles, throw handle and knife handle are pebbled black hide, a little brown where rubbed.
  Everything carries red desert dust: on the rig, straps and lines it is a tint on the points (`wear()`; black cloth cannot be lightened by a multiply, so `gain()` stores its picture too bright and the tint brings it down), thicker low
  down; on the wing it is painted once for the whole span, in patches, along seams and on the front and back edges, with pale creases from packing. Both are in the `.glb` files, not only in the pictures.
- **Where its shape comes from**: Apex BASE's [FLiK II page](https://apexbase.com/product/flik-ii-base-parachute/): the rib's outline, its holes and where the lines meet it are read off a drawing there;
  the cells, vents, tapes, links and toggles are from its photographs. The colors are ours, no maker's marks, and none of their pictures are in the project.
- **Judged, not sourced**: 240 square feet (6.67 m by 3.34 m) for his size, twice as wide as deep, lines of 2.8 to 3.6 m, its nose 7 degrees down, the 3.6 m bridle, the pilot chute's size, and the flap inside each vent.
  **Ask Ric's brother** about those, how the lines join, whether his brake lines go through the slider's rings, and where his hands belong.
- Every build with the canopy checks what touches what (`touching()`, the TOUCH lines in `pack.log`): skin, hair, risers, toggles, slider, links, lines and wing should all say 0, but for his skin on the toggles.
- The brake lines are pulled tight (`taut()`): straight between their rings, but resting on the back of the strap and link where those are in the way.
- His hands are fists round the toggles (`holding()`): the strap lies under the first bone of each finger and the arm is placed from that, not from the wrist. His thumb is aimed from his skin
  (`measure()`), because the skeleton's last bone does not end where the thumb does. The toggles' TOUCH line with his skin is not 0, since he is gripping them.
- His clothes are moved with his bones for the pose, not simulated.
- `canopy.glb` has its zero halfway between the big rings on his chest. Its cloth glows with the sun behind it only in Blender's pictures; the exported copy has plain cloth.

## The opening

Ric, 2026-12-30: "now make the opening, pilot chute throw to full canopy", then "create a few different animations for a few different ways its deployed depending on the position your in when falling."
`tools/opening.py` makes four, 6.6 seconds each; how to run it is at its top.

| Way | How he falls | What is different |
|---|---|---|
| `belly` | face down: the character's own freefall (`fall()` in `moves.py`), its cloth too | the canopy lifts straight off his back; he is snatched up and his feet go past; it opens nearly straight |
| `dive` | head low, arms swept back | he is flipped right over, and swings furthest; it opens crooked |
| `back` | face up | the pack is under him, so bridle and canopy come out round his right side; he is sat up; it opens the most crooked |
| `feet` | upright, arms blown up | the canopy goes up behind his head; he hardly swings; a little crooked |

- **The order**: right hand back to the handle; pull and throw; the pilot chute fills and its bridle comes tight; the flap opens and both pins go; the canopy leaves folded, lines paying out behind it; the lines come tight and
  pull him upright; the canopy is held half open by the slider; the slider comes down as the wing spreads, middle cells first; he takes the toggles, pulls them down to let the brakes off, and lets them up.
- **It hits twice, and hard** (Ric, 2026-12-30: "when the parachute catches air it should be kinda violent no?"; before, he swung up smoothly). First the lines snap tight: his chest is wrenched round and his head and legs come after it.
  A third of a second later (`HIT`) the canopy bites: he is yanked upright, chin down, legs thrown out in front, arms flung down, and the slider chatters. Don't smooth it out.
  In the pictures the camera is left behind by each hit (`JUMP`) and shakes. That is not in the game files: `body.js` slows his fall and moves its own camera.
- **Known from reading** (Ric, 2026-12-30: "can you do research on real parachutes plz"):
  - The order, and two stages with a slider: held bunched, then spreading as it comes down ([a report on parachutes with sliders](https://apps.dtic.mil/sti/pdfs/ADA386727.pdf)).
  - A BASE canopy with its slider up takes about 1 second from tight lines to an open wing, one without at speed about a quarter ([Skydive Mag](https://www.skydivemag.com/new/2017-10-19-3ring-risers-for-base/)). Ours: about 1 s to an open wing, 1.5 s until the slider is all the way down.
  - The wing is mostly full before the slider is a third to half of the way down ([a parachute patent](https://patents.google.com/patent/US20040016851A1/en)). Ours is.
  - Openings are usually 3 to 6 g, hard ones 9 to 12, in two parts: turned upright, then pulled straight up ([a study with sensors on skydivers](https://asma.kglmeridian.com/view/journals/amhp/88/2/article-p121.xml); only search results of it were read, the page would not open).
  - Thrown from an unstable or crooked position the lines load unevenly, and the canopy can turn off its heading or twist its lines ([Canadian Sport Parachuting Association](https://www.cspa.ca/sites/default/files/Equipment%20-%20Hard%20Openings%20in%20Skydiving.pdf)). That is `UNEVEN`. Twisted lines are not made.
  - The pilot chute pulls the pins and holds the canopy while he falls away from it, all the lines come out before the slider moves, and pulling the toggles down lets the brakes off ([Apex BASE's manual](https://apexbase.com/wp-content/uploads/2017/06/Apex_Owners_Manual_Sixth_Edition_7-14.pdf)).
- **Judged, for Ric's brother to check**: the time from the throw to tight lines (about 0.9 s: nothing found gives it), how far apart the two hits are, how his body is thrown, and how crooked each way opens. It is for a game: nobody should learn from it.
- **How it works**: the wing is carried by the 32 points its lines are tied to, and the slider alone places those. A line goes from its link through the slider's ring and then fans out, and never changes length. So the last frame is exactly
  the canopy above, and the game could work the same sum out live from one number, how far down the slider is.
- The canopy lifting off his back is that same bunched wing squeezed small, not cloth folded as it really is packed, and nothing stops cloth passing through cloth while it is bunched.
- Only `belly` has simulated clothes, from the freefall; in the other three they follow his bones and ripple. `sleeves()` and `under()` keep his skin and his shirt from coming through.
- `opening_<way>.glb` is for the game: his skeleton moving, and a light canopy (about 24,000 triangles) that changes shape in 60-odd stages in step with him, as one animation. Zero is halfway between the rings on his harness, which stay still:
  the game moves that point. It does not hold his body or the pack on his back, which are `pack.glb` until the pins go (1.6 s) and `pack_open.glb` after. `opening_<way>.mp4` are pictures of them, `opening_four.mp4` all four together.

## When it goes wrong

Ric, 2026-12-30: "The caught on the foot one needs to be from the pilot chute. So the parachute doesn't open. And needs to have a 1-5 chance to happen the one where it twists needs to be an actual error for real parachutes had how they were packed. Also look at other errors that can happen to."
`faults.js` has all of them: what each does, how often, and what he can do about it. `index.html?fault=twists` (or any name here) makes every throw go wrong that way.

| | What happens | What brings it on | What he can do | How often |
|---|---|---|---|---|
| `foot` | the pilot chute's line goes round his ankle and pulls on that, never on the pin. The pack stays shut and he is dragged feet up | thrown from his back | nothing | **1 in 5** (Ric's) |
| `tow` | the pilot chute drags over his back and can't pull the pin | the line was routed wrong when it was packed | Space again: he reaches back and pulls the line. Each pull works 45 times in 100 | 1.5 in 100 |
| `twists` | the canopy opens and turns, and the lines wind up 1½ to 2½ times. No steering | packed lopsided; thrown leaning, diving or just rolled over adds up to 10 in 100 | it unwinds by itself in about 13 s, or 9 s if he kicks the right way (A or D) | 5 in 100 |
| `turned` | it opens facing 90 to 180 degrees off | packed lopsided | turn away from the rock | 5 in 100 |
| `brake` | one brake lets go as it opens, and it turns toward the side still held | the brake was set badly | take the toggles | 2 in 100 |
| `over` | a brake line lies over the front and ties the wing in two; it spins and drops fast | packed without care | Space again: he cuts the line with the hook knife. That toggle is dead from then on | 1.5 in 100 |
| `knot` | the lines of one side catch in a knot; that side is held down and it keeps turning | worn or untidy lines | both toggles right down and up hard. Each try works 35 times in 100 | 1 in 100 |

**What is sourced and what is judged.** The list, the causes and the cures are from a BASE instructor's article ([Douggs MacDougall, "BASE Malfunctions"](https://www.skydivemag.com/new/2018-04-04-base-malfunctions/)). [An accident report from New Zealand](https://taic.org.nz/inquiry/ao-2018-001) puts line twists
down to an uneven pack as well. Of 45 BASE deaths put down to gear between 2007 and 2017, 11 were a tangled bridle and 6 a pilot chute in tow ([Bouchat and Brymer](https://journals.sagepub.com/doi/full/10.1016/j.wem.2019.07.001); only its search summary was read, not the paper). **No source gives odds.**
The foot's is Ric's. The rest, about 1 throw in 6 together, are judged, and far more often than real so that they are met; so are the fall speeds, the turning, and how often a cure works. **Ask Ric's brother about all of them.** A BASE rig has no second parachute, so with the pack shut he falls to the ground.

**How it is made.** `foot` and `tow` never open the pack: `tumble()` in `body.js`, with the pilot chute flown live on its line (`tows()`) from his ankle or from the pin, wherever he has got to. `foot` uses the `caught` body move from Blender, whose last 2 seconds (`LOOP`) go round and round. The rest open like
any other throw and are then bent in `land.js` (`wrong()`): the lines wound into a rope below the cloth with the slider stuck on top, the wing pinched in two, one side held down. How the legs-up drag looks was taken from film of people who lived
([1](https://www.youtube.com/watch?v=icWckdI-CIk), [2](https://www.youtube.com/watch?v=rWZfJGPPVvA), [3](https://www.youtube.com/watch?v=uMCTELceRKs)); nobody's film or picture is in the project.
The old `tangled` opening and the canopy jammed on his foot are gone from the game (their Blender files are kept). The `tangle` part of `body-test.mjs` checks all seven.

**His hands on his back** (Ric, 2026-12-30: "fix the hands on the backfall"): his palms were turned up toward his head, his wrist was bent square at the handle, and his left arm flopped over his face. Now the palms face in and down, the
hand goes on in line with the forearm as far as it can (`lead()`), and the left arm stays out in the wind while the right one reaches.

## In the game

The current physics, real sources, estimates, controls and export audit are in [`FLIGHT.md`](FLIGHT.md). Updated 2026-12-30 after Ric asked for real data and whether all generated work reached the game. The wing/body pendulum and freefall surface model are reduced models; neither is externally validated.

Ric, 2026-12-30: "it should look like its actualy pulling the parachute the parachute itslef doesnt look like its falling through the air". Once an opening has played, nothing about the canopy is baked:

- `Person.canopy` marks each of its points with the part it belongs to (`PIECE` in `person.js`: cloth, line, brake line, toggle, slider, bridle, pilot chute). `BODY_VS` in `land.js` moves each its own way: the outer half of the tail, where
  the brake lines hold it, bends down on the side being pulled and no further than the toggle moved, the ends fall back and in when it stalls, half of it or its front folds in rough air (README.md, "Rough air"), the cloth ripples, lines shiver, and the lot folds up on the ground after he lands.
- **How far a toggle travels is written twice**, `TOGGLE` in `body.js` (his hand) and in `BODY_VS` (the toggle): 58 cm, from his ears to his hips, almost straight down in front of him. Change both or his hand comes off it. The `wing` part of `body-test.mjs` measures his hand's half. Front-riser pulls now reach a different grip, with an estimated 10 cm stroke.
- **The pilot chute is flown, not posed** (Ric, 2026-12-30: "the pilot chute is also not acting like a real one it is stagnant"). `pilot()` in `air.js` is a light bag of air on 3.5 m of line sewn to the top of the wing: it rides up behind
  because the wing is sinking, shakes and swings about 10 to 18 degrees off the wind, goes wide in a turn, comes overhead in a stall, hangs slack when nothing pulls it, and drops to the ground after he lands. Its weight, drag and shake
  are judged; drag uses air-relative velocity and transverse damping opposes motion. Where the line is sewn on is written twice, `SEWN` in `body.js` and in `BODY_VS`.
- The wing's top and underside ripple together. Rippled apart, the pale underside poked through the top.
- How it flies is `air.js`, with a separately suspended payload; the source ledger and limits are in `FLIGHT.md`. Stall state is a separate shader input, never added to toggle travel.

## What it was measured against

- Shape and layout: the [Apex BASE Summit](https://apexbase.com/product/the-summit/)'s photographs, from every side and close up. Those pictures are not in
  the project, the colors are ours, and there are no maker's marks: keep it so.
- 1000 denier Cordura is that page's; Type 8 harness webbing is from a [GLH Systems listing](http://www.basejumper.com/gear/Detailed/Harness_and_Container_Systems/GLH_Systems/ANDROGEN_GLH_Systems_BASE_Harness_Container_System_201.html).
- The container is 49 cm tall, 31 wide and 11 deep, about 12 litres. **Judged from the photographs and his size, not measured on a real one.** So are the ring
  sizes, the strap paths and where the pins sit. The webbing's 43.7 mm width is from general knowledge.
- **Ric's brother should look at it.** Ask him about the three-ring's threading, how the pins are tied to the bridle and where its slack goes, the handle, and the leg straps.

## How it is made

`tools/pack.py` builds it from nothing each time, `tools/cordura.py` its cloth and metal; how to run them is at the top of `pack.py`. Its files are on Ric's PC in
`C:\Users\rmbus\Blender\guy\rig\`: `pack.blend` (on him, walking), `pack.glb` (the packed rig alone, 14 MB, without the thread), `canopy.blend` (him flying), `canopy.glb` (canopy, lines, risers, 10 MB)
`pack_open.glb` (the empty rig on his skeleton, 14 MB), and the openings, `opening_<way>.glb` and `.mp4`. Saving those does not update the browser: `togame.py ... openings` now exports the body and wing from each same GLB, with matching SHA-256 source identifiers; `flight-test.mjs` checks all six.

- **Every layer lies on one shared surface** (`container()`, `shoulders()`, `thigh()`), a few millimetres apart, so no flap cuts through another. Give a new piece an offset from that; don't place it by hand.
- **Metal never sinks into cloth** (Ric, 2026-12-30: "someof the pins and rings are inside the fabric"). Webbing goes round a ring or bar with `fold()`, and that is the only
  place metal may go behind cloth. Every build measures it (`sunk()`, the SUNK lines in `pack.log`): each should say 0%, or a percent or two where a cord goes into its hole. Cable under its keepers is meant.
- **The pins are always under a flap when it is closed** (Ric, 2026-12-30: "pins are generally covered by a flap i think"). He is right, on every rig checked: the Summit (the one ours follows, open and closed
  photographs), the [UC3 BaseR](https://www.theranchproshop.com/uc3-base) (its flap tucks into both side flaps, with a tab at the top), and the Morpheus Gargoyle Twin's and Perigee Pro's instructions. Every build
  measures it (the COVERED lines in `pack.log`): each should say 100%, with a few millimetres clear.
- Straps are pulled tight round him (`strap()`). That fails under his thighs, where the nearest cloth keeps changing: there the smooth `thigh()` is used.
- His clothes are pressed in under it (`press()`), frame by frame, for pictures only. The proper way is to run the cloth simulation again with the rig on.
- It hangs on `spine_03`, the pelvis and the thighs. Checked at two frames of the walk, not in the run, the fall or the climb.
- It is heavy for the game: 360,000 triangles with its thread, and 275,000 more for the canopy. The light versions, for the game, are made by `tools/light.py` (packs, 40,000 triangles each) and `opening.py export` (canopies, 24,000).
