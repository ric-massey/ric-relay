# The rig

His BASE rig: the container on his back, the harness that holds him in it, and the canopy. Ric, 2026-12-30: "make a realisic or find a extremely realistic
parachute. it will need all the features of a real one", then "the backpack first without the canopy". The canopy came after ("Start the canopy"). **It is in
the game** since 2026-12-30: he wears the pack, and Space in the air throws the pilot chute (`README.md`, "The person in it"). Free models were looked for first; none found was both good and clearly free to use, so it is made here.

It is a BASE rig, not a skydiving one: one parachute, no reserve. A skydiving rig is a different, two-parachute thing: [`SKYRIG.md`](SKYRIG.md).

## What is on it

| Part | What it does |
|---|---|
| Container: side flaps, top and bottom flaps, padded back | holds the packed canopy |
| Two curved pins, closing loops, grommets | keep it shut |
| Bridle | runs from the pilot chute to the pins and pulls them |
| Pin flap | covers both pins and the bridle: sewn along his left side flap, stiffened, tucked in on its other side and at both ends; **opens** |
| Stretch pouch along the bottom, pilot chute, black leather handle at his right hand | what he throws to open it |
| Shoulder covers | hide the risers; **open** |
| Risers, each through one ring on the harness and sewn back on itself, steering toggles, brake lines | under the covers, ready for the canopy |
| Lift webs, chest strap, lower band, hip rings, padded leg straps, buckles, keepers | the harness |
| Hook knife on his left | cuts a caught line |

"Open" is a shape on those parts, 0 to 1, that the game can move.

**The risers** (Ric, 2026-12-31: "On the base rig it doesn't need the three rings. It needs the built in integrated risers anyways"; then, of a first try with no metal at all: "It has the first ring. Then it's strapped to the ring").
So the big ring stays, folded into the lift web, and the riser goes through it and is sewn back on itself with a crossed box. No small rings, loop or cable: nothing to let go of, since nobody cuts away in the air on a BASE rig.
How far it is sewn back (26 mm of box) and how much the webbing is drawn in to pass the 34 mm hole are judged. `tools/integrated.py` does it to `guy.bin` (`togame.py` runs it on every new one).
`pack.py` and the Blender files still have all three rings, and so does the end of the open pack in `guy.bin`, from `hung` on: the skydiving rig needs them, and only it draws those. Don't put the small ones back on this one.

**Steel, webbing and thread in the game** (Ric, 2026-12-31, of the ring: "Anyway to make that look better?"). `land.js`: `steelLight()` lights every buckle, ring and link on both rigs by what it mirrors, sky above and ground below; lit like cloth, they were flat white.
`webbing()` draws the rows and ribs of the weave on every strap and riser, and fades them out before they are too fine to see. The ring is drawn again round (`forged()` in `tools/integrated.py`: `plate()`'s shape, 72 points about), as the thinned one had corners, and the box is two rows of single stitches. The weave's size (3.6 mm rows, 2.1 mm ribs) is judged.

**The three rings, now only on the skydiving rig** (Ric, 2026-12-30: "the rings for the skydinving and the base rig are kinda far away from each other get an actual real good look"). They were three plain hoops hung nearly end to end. Real ones lie close: each comes
up through the one below and folds back over it, covering nearly half of it, and the big one is not a hoop but a forged plate, a round hole over a flat wide foot that the harness is folded through. Read off
[Skydive Mag's close-ups](https://www.skydivemag.com/new/gear-wisdom-3-rings/), scaled by the webbing in them: 24 mm from the middle of the big hole to the middle of the second ring, 15 mm on to the third, about 75 mm from foot to top;
the big one 51 mm wide with a 34 mm hole, the others 34 and 21 mm across. So the sizes are good to a millimetre or two, not a maker's figures. They are made by
(`plate()` and `riser()` in `pack.py`). Three-ring risers are an option on a BASE rig, for getting rid of the canopy in water, not in the air ([Squirrel](https://squirrel.ws/learn/risers)).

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
| Risers, each sewn round one ring on the harness, four steel links | join lines to harness |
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
| `twists` | he is spun round under it and the lines wind up 1½ to 2½ times. The wing is held in and hunts about over him. No steering | packed lopsided, or spun by letting out of a stall unevenly; thrown leaning, diving or just rolled over adds up to 10 in 100 | it unwinds by itself in about 13 s, or 9 s if he kicks the right way (A or D) | 5 in 100 |
| `spinning` | **twists that spin** (Ric, 2026-12-31, said yes to them). The skydiving rig only: BASE wings are gentler, and there is no second parachute to go to. The wing goes over on its side and round about once in 2 s, he is flung out flat on a rope of lines, and it falls at about 24 m/s, some 45 m (150 ft) a turn | the same as `twists` | nothing but C, then Space for the reserve | 1 in 3 of that rig's twists (judged) |
| `turned` | **off-heading opening**: it opens facing 90 to 180 degrees off | packed lopsided | turn away from the rock | **1 in 100** (Ric's, 2026-12-31. He meant a bad pack to cause this; then he said the steps that could are to have no effect, so it stays by chance) |
| `brake` | one brake lets go as it opens, and it turns toward the side still held | the brake was set badly | take the toggles | 2 in 100 |
| `over` | a brake line lies over the front and ties the wing in two; it spins and drops fast | packed without care | Space again: he cuts the line with the hook knife. That toggle is dead from then on | 1.5 in 100 |
| `baglock` | the skydiving main only: the bag is out on its lines and never opens (`SKYRIG.md`) | too many turns on the rubber bands | nothing but C | 1 in 100 (judged) |
| `horseshoe` | the skydiving main only: the main is out and its pilot chute still in the pouch (`SKYRIG.md`) | the container rubbed on the plane's door | Space, twice at most; then C | 1.5 in 100 jumps from the plane (judged) |
| `knot` | the lines of one side catch in a knot; that side is held down and it keeps turning | worn or untidy lines | both toggles right down and up hard. Each try works 35 times in 100 | 1 in 100 |

**How to tell them apart by eye.** Ric, 2026-12-31: "Someone who looks at fails should be able to tell what went wrong by looking at the animations. Not too obvious. But realistic." So each one shows its own signs, and none is louder than the real thing (`wrong()` in `land.js`; judged from still photos and written accounts, not measured from footage):

- `over`: the cloth is pinched to a neck with folds in it, a small lobe hangs off outside it, and the brake line itself runs up to the nose, over the top of the neck and back to the tail.
- `knot`: some of one side's lines run up to one clump with loops hanging out, and fan out again above it. The cloth they hold is pulled down in a dent, worst at the tail. No line over the top: that is the difference from `over`.
- `brake`: the held side's tail is down and its line straight; the loose side's line bows out slack, and its toggle has run up to the ring and flaps.
- `turned`: one side fills and flies ahead while the other is still a bunch of cloth, and it swings round toward the late side. Nothing is left wrong with the wing once it is open.
- `twists`: the lines are wound in a rope over his head and the wing hunts about above him. `spinning`: the same rope, but the wing is on its side and he is flung out level with it, going round fast. Cut away, he falls from the way he hung and the lines he left whip straight.
- `tow`: on the BASE rig a full pilot chute pulls on his right leg strap, which its line was routed under. On the skydiving rig it was not cocked, so it trails half empty. `foot`: full, and pulling on his ankle.

**What is sourced and what is judged.** The list, the causes and the cures are from a BASE instructor's article ([Douggs MacDougall, "BASE Malfunctions"](https://www.skydivemag.com/new/2018-04-04-base-malfunctions/)). [An accident report from New Zealand](https://taic.org.nz/inquiry/ao-2018-001) puts line twists
down to an uneven pack as well. Of 45 BASE deaths put down to gear between 2007 and 2017, 11 were a tangled bridle and 6 a pilot chute in tow ([Bouchat and Brymer](https://journals.sagepub.com/doi/full/10.1016/j.wem.2019.07.001); only its search summary was read, not the paper). **No source gives odds.**
The foot's and the off-heading opening's are Ric's. All but the foot come to about 1 throw in 8; the rest are judged, and far more often than real so that they are met; so are the fall speeds, the turning, and how often a cure works. **Ask Ric's brother about all of them.** A BASE rig has no second parachute, so with the pack shut he falls to the ground.

### Packing mistakes (research)

He can make some of these since 2026-12-31 (`PACKING.md`): brakes not stowed, the pilot chute not cocked, and a container closed wrong. Ric wants no others to count ("no the 9 dont need consiquences").

Ric, 2026-12-31: "I think ima add actually packing the chute to the game and if you mess it up that happens", then "look into more errors for packing that cause problems. Or dust errors."

| Mistake | What it causes | Fault it could drive |
|---|---|---|
| Folded unevenly left to right | off-heading opening, line twists | `turned`, `twists` |
| Brake lines not held together (tailgate left off or too loose); tail rolled so far it traps the nose | line over | `over` |
| Lines or brake lines left twisted or untidy; old worn lines | tension knots | `knot` |
| Brakes not stowed properly, or unevenly | one lets go: it turns, and can spin into twists | `brake`, `twists` |
| Bridle routed wrong | pilot chute in tow, or round him | `tow`, `foot` |
| Pilot chute stuffed in badly | he can't find or pull it | none yet |
| Pilot chute not cocked (the collapsible kind, on the skydiving rig) | it doesn't pull: in tow | `tow` |
| Packed damp | slow, unpredictable opening; mildew later | none yet |
| Dust and sand | wears the lines, about 20% faster in one talk; no source ties it to a single bad opening. Worn lines knot more | raises `knot` slowly, over many jumps |

- **Body position beats packing** for twists and off-heading openings: the 2007 to 2017 fatality study is reported as putting most, up to 95%, down to it. Seen only as a search summary; the paper itself could not be opened.
- **How often twists come out: no source has a number.** On a calm, level canopy they can usually be fixed. Spinning, USPA calls them almost never recoverable. That a level canopy unwinds by itself is our reasoning (his weight hangs lower as the lines unwind), not sourced. The game's calm ones always come out in the end, and its `spinning` ones never do. USPA gives up to 300 ft lost a turn; ours lose about 150.
- Sources: [BASE malfunctions](https://www.skydivemag.com/new/2018-04-04-base-malfunctions/), [USPA on spinning twists](https://www.uspa.org/Discover/News/safety-check-spinning-line-twists), [USPA's 2022 incidents](https://www.uspa.org/the-2022-non-fatal-incident-summarypart-two-non-landing-incidents) (read); [the fatality study](https://journals.sagepub.com/doi/10.1016/j.wem.2019.07.001), [tailgates](https://www.blincmagazine.com/forum/wiki_index.php?title=Tailgate), [Parachutist on packing](https://parachutist.com/Article/your-pack-is-wack), [line wear](https://www.skydivemag.com/new/line-wear/), [PIA packer training](https://www.pia.com/wp-content/uploads/TS-138_PIA_MPP_DZO_Blueprint.pdf) (search summaries).

**How it is made.** `foot` and `tow` never open the pack: `tumble()` in `body.js`, with the pilot chute flown live on its line (`tows()`) from his ankle or from the pin, wherever he has got to. `foot` uses the `caught` body move from Blender, whose last 2 seconds (`LOOP`) go round and round. The rest open like
any other throw and are then bent in `land.js` (`wrong()`): the lines wound up below the cloth, the wing pinched in two, one side held down. How the legs-up drag looks was taken from film of people who lived
([1](https://www.youtube.com/watch?v=icWckdI-CIk), [2](https://www.youtube.com/watch?v=rWZfJGPPVvA), [3](https://www.youtube.com/watch?v=uMCTELceRKs)); nobody's film or picture is in the project.
The old `tangled` opening and the canopy jammed on his foot are gone from the game (their Blender files are kept). The `tangle` part of `body-test.mjs` checks all seven.

**The twists were made again** (Ric, 2026-12-31: "whats up with the psin tangle animation? that doesnt seem realistic at all"). He used to turn smoothly under a level wing with one neat rope over him. Now he is thrown round, runs past where the lines will let him and is pulled back, comes out in jerks as crossings slip, and swings past straight at the end. His left lines
and his right ones are two bundles going round each other, no two lines alike, his straps are pulled together over his head and push it down ([one jumper's account](https://medium.com/extreme-sports/locate-peel-pull-arch-2ab902c75d6e)), he leans out as he spins, and pedals his legs, harder when he kicks. How they look is from descriptions, not measured: **ask Ric's brother**.

**His hands on his back** (Ric, 2026-12-30: "fix the hands on the backfall"): his palms were turned up toward his head, his wrist was bent square at the handle, and his left arm flopped over his face. Now the palms face in and down, the
hand goes on in line with the forearm as far as it can (`lead()`), and the left arm stays out in the wind while the right one reaches.

**His fingers and wrists in the openings** (Ric, 2026-12-31: "Fix the backwards and wrists"). Two faults, found by `limits-test.mjs`. `h.hand()` bends each finger further from where it already is, and `at_()` in
`opening.py` called it four times without setting them back, so a fist of 62 degrees became 248, which is 112 backward. And `holding()` keeps his fists upright, so with the toggles pulled down his wrists took all the bend.
Both are put right in `opening.py`, and also in `mended()` in `togame.py`, for openings made before that: his fingers get the curl they were meant to have, and while he pulls the toggles his arms wait in the recording, because
`body.js` pulls them live. **Keep `mended()` until all five openings have been made again;** the fingers of a new one pass through it as they are. `togame.py ... bodies` rewrites only how he moves, from the same files as the canopies already in `person/`.

## In the game

The current physics, real sources, estimates, controls and export audit are in [`FLIGHT.md`](FLIGHT.md). Updated 2026-12-30 after Ric asked for real data and whether all generated work reached the game. The wing/body pendulum and freefall surface model are reduced models; neither is externally validated.

**No slider on the BASE rig in the game** (the skydiving rig's two have one: `SKYRIG.md`) (Ric, 2026-12-30: "Base rigs don't have sliders"). Real ones are jumped without it from low down, and with a mesh one after a longer fall. `tools/wing.py` leaves it out and lays the lines straight from riser to cloth, which had run through its rings. The Blender files and films still have it, and the opening keeps the timing it had with one.

Ric, 2026-12-30: "it should look like its actualy pulling the parachute the parachute itslef doesnt look like its falling through the air". Once an opening has played, nothing about the canopy is baked:

- **The game's wing is not Blender's** (2026-12-31): `tools/wing.py` lays it out again in rows and columns from the same measurements, with a higher, blunter front so the cells stand open, and more swell between the ribs, matched to photographs of a real one in the air ([Squirrel's OUTLAW](https://squirrel.ws/parachutes/base-jumping/outlaw)) and to [USPA's page on cells](https://www.uspa.org/about-uspa/uspa-news/foundations-of-flight-ram-air-parachute-anatomycells). Each new point moves with the Blender points it lies among, so an opening still has to be made in Blender. Risers, rings, toggles, bridle and pilot chute are Blender's own.
- `wing.py` marks each of its points with the part it belongs to (`PIECE` in `person.js`: cloth, line, brake line, toggle, slider, bridle, pilot chute). `BODY_VS` in `land.js` moves each its own way: the outer half of the tail, where
  the brake lines hold it, bends down on the side being pulled and no further than the toggle moved, the tail edge flutters, lines shiver, and the lot folds up on the ground after he lands. How it stalls, folds and is held by what has gone wrong is `shape()` in `sail.js`, and the cloth does the rest (below).
- **The cloth** (Ric, 2026-12-31: "Replace the artificial folding and excessive procedural wrinkles with a lightweight XPBD cloth simulation") is `sail.js`: both skins on a coarse mesh, two points to a cell, eleven front to back. It can't stretch, it bends freely, ribs and lines have a longest length and can't push, each half cell has its own air, and empty cloth is blown by the wind. It meets itself, and the other canopy when two are out (`touch()`).
  Each point is drawn back toward the shape the flight model asks for: at once when its cell is full, hardly at all when it is empty. That is what keeps the flying as it was. The detailed mesh goes with the coarse one through a picture the shader reads; seams, ribs and stitching stay where they were sewn. Wrinkles are drawn only where the cloth is slack, across or along, so a full canopy is smooth. On the ground `drape.js` takes over.
  The method is from [XPBD](https://matthias-research.github.io/pages/publications/XPBD.pdf) and [Small Steps](https://diglib.eg.org/items/322424d5-a24f-490a-a6bb-542233852032/full). **How strong the pressure and wind are, how loosely empty cloth is held and how it wrinkles are judged by eye.** Collision is point against triangle every other frame on the coarse mesh, so in a tight bundle fine cloth can still touch.
- **Links** (`links.js`, same day: "Replace the oversized carabiner-looking hardware"). BASE: a small steel Rapide on each riser with a cover, 5 mm wire and 49.5 mm long, which is [Péguet's 5 mm one](https://www.peguet.com/self-certified-maillon-rapide-quick-links/standard-maillon-rapide). [Apex](https://apexbase.com/product/hard-links/) sells a #5 for canopies and has it used with a cover. Skydiving main and reserve: cord soft links with a tab. **No maker's page gave a soft link's size: 26 mm is judged.** Each line has its own small loop on the link, and the link turns to the pull of its lines.
- **Twists** (`rope()` in `land.js`): all the lines go round one shared middle, packed at their own thickness, 2.6 mm. The wound part is about 15 mm across on the graphics card. A quarter of a metre a turn is judged.
- **A brake line ends on its toggle** because both are drawn from the same point, worked out once a frame (`uTop`, `joint()`). `tools/joint-look.js` reads both back from the card: the distance is the same with hands up, half down, right down, turning, flaring and in a twist.
- **His toggles** (Ric, 2026-12-30, with a photograph from squirrel.ws: "See something different with how far they are reaching for the handles?"): stowed at the top of the risers until he takes them. Then they come off and are only in
  his hands, arms nearly straight, up and out, and a full pull brings them to his hips, about 1.2 m. The brake line goes straight from the toggle to the tail, through no ring, as it is rigged without a slider (Apex's owner's manual, 14.2: from the toggle to the tail "without passing through anything else"). On the skydiving rig it always runs through the guide ring on the back riser. Heights are judged from the photograph.
  - **Where they are stowed** (Ric, 2027-01-01: "give an actual location for the toggles"): flat on the back of the back risers, as Blender's packed rig has them (`riser()` in `pack.py`): a stitched leather strip 30 mm wide, narrower at its line's end, under two elastic keepers sewn to the riser. They used to hang open in the air beside the riser.
    `stowage()` in `links.js` makes them and `stows()` says where. His hands wait on them, closed round riser and toggle together (`ONTO`, `ROUND` in `body.js`: palm in, thumb up, as one holds a rope overhead; searched for against `limits.js`, after the first grip bent his wrists right back), and the webbing bunches in his grip (`bunched()` in `land.js`). To steer with the riser he takes it above them, and the brake line goes up under his palm and out over his fist (`uOver`). As he takes them, inside his fist, the flat strip changes for the loop in 0.2 s and the keepers stay on the riser, empty.
    A pulled riser goes slack below his hand and bows out behind him, as long as it was, and the toggle bends with it (`bowed()` in `land.js` and `bows()` in `links.js` are one sum). *Judged:* how high on the riser they sit (31 to 41 cm over his rings), and the bow. *Simplified:* the top of a real one is tucked through an eye in its line, and ours is only joined to it.
  `TOGGLE` in `body.js` says where they are, and hands it to `BODY_VS` (`uHands`). The `wing` part of `body-test.mjs` checks his fists against the canopy files. Front-riser pulls reach a different grip, with an estimated 10 cm stroke.
- **It needs air** (Ric, 2026-12-30: "when you press space bar in the air your pulling out the pilot chute not deploying the chute", and in a hop "you will throw your pilot but the chute wont deploy"). As it leaves his hand `fly()` in `body.js` asks whether
  its pull, from his speed through the air and how thin that air is, will reach `PIN_HOLDS` (18 newtons) by the time the pin should go. That is about 10 m/s, a fall of a bit over 5 m. If not, it is `weak` in `faults.js` (not a fault, and not in the odds): the pack stays shut and
  the pilot chute is out on 2.9 m of line, drawn the way `tow` is. In the air that is `tumble()`; once he is on his feet, tumbling or skydiving it is `me.spent`, and `trailed()` moves it. Whenever the line is tight and the pull is enough, the opening goes on from the pin. In a hop he throws quicker, up to three
  times, to have it out before he lands. `fault.much` is how empty it is: a rag out of his hand, a bag once it has air, flat cloth on the ground. **18 N is judged, not sourced**, and so is its drag (`TOW` in `air.js`): for Ric's brother.
- **Picked up and held** (Ric, 2026-12-30: "build step 2, E picks up the pilot chute"). `me.grab()` starts a job: `reel` (turns to it, hand over hand, stoops, 1.9 s), `stow` or `take`. `works()` runs it, `carries()` puts his arms there, and `kept()` says where the pilot chute is while his hands move it; `tows()` then takes that instead of flying it. Held is `me.spent.hand = 1`: `trailed()` never lets it open, a tumble that hits something knocks it out of his hand, and `toss()` starts the throw at `HELD_AT`, with his arm already going out. For the shader `side` is how bunched up it is, `turn` how far its line goes by way of his hand, and `uFoot` is that hand.
  - `hinged()` turns his upper arm so that his elbow bends as a hinge; without it the new poses were 20 to 48 degrees past what an elbow does (`tools/limits-test.mjs`).
  - His right hand holding it, the times and where he carries it are judged by eye, not measured from anyone.
- **Packing it** (Ric, 2026-12-31). The canopy on the ground is `me.spent`, and `laid()` says it is there to be packed. `me.work` is the key held; `packs()` counts the steps in `packing.js`, `layOut()` picks the flattest line on the ground near him, `goesTo()` walks him to it, `kneels()` puts him on
  his knees and leans him as far as his hands need, and `puts()` moves a hand (3.2 m/s at most). `me.spent.packed` is how far he has got. The container off his back is `me.rig`, one stiff piece. `lay()` in `land.js`'s `BODY_VS` folds the cloth: the mesh is the flying one, and `uPkA` to `uPkD` say how far along each fold is.
  - **He drags it by its lines until then** (Ric, 2026-12-31: "You should be able to pull the parachute around"; README.md has the rules). `tied()` is the canopy that still has him. `haul.js` has the forces: `strains()` pulls him, `moves()` slides the canopy after him past `c.far` and rolls for what it catches on, and `body.js`'s `hauls()` runs it once a frame and throws him down (`floored()`) if it pulls him back faster than `DOWN`. `hauled()` in `land.js` gathers the cloth, and `uTear` cuts the rips (`me.torn`) out of it. Over an edge it comes off him. `lines()` works out his end of them (`c.tie`: where, which way, how slack), and `tied()` in
    `land.js`'s `BODY_VS` draws the risers and lines from his shoulders to the cloth. C on the ground is `unties()`, then `lets()`: on the skydiving rig's main he pulls the red handle, as in the air; on the BASE rig, and under a reserve, both hands go to his shoulders and undo the risers. Most real BASE rigs have no way to do that; the game has one because he asked for C.
  - **The order is a real one**, from [Apex BASE's owner's manual](https://apexbase.com/wp-content/uploads/2017/06/Apex_Owners_Manual_Sixth_Edition_7-14.pdf): rig off; canopy, lines and container in a straight line; cells flaked to both sides; each side folded in to the container's width; the air pressed out; lines
    S-folded into the tail pocket; canopy into the container in two folds; flaps and pins; pilot chute folded into its pouch; rig on.
  - **Left out or judged**: his knots, line checks, clamps, the pull-up cord and the slider question; every time, size and hand position is by eye, and it is much quicker than life. For Ric's brother. Since later the same day this animation is only the taking off and putting on: he packs the BASE rig step by step, and a toggle not stowed or flaps shut wrong is what the next opening does (`PACKING.md`).
- **The pilot chute is flown, not posed** (Ric, 2026-12-30: "the pilot chute is also not acting like a real one it is stagnant"). `pilot()` in `air.js` is a light bag of air on 3.5 m of line sewn to the top of the wing: it rides up behind
  because the wing is sinking, shakes and swings about 10 to 18 degrees off the wind, goes wide in a turn, comes overhead in a stall, hangs slack when nothing pulls it, and drops to the ground after he lands. Its weight, drag and shake
  are judged; drag uses air-relative velocity and transverse damping opposes motion. Where the line is sewn on is written twice, `SEWN` in `body.js` and in `BODY_VS`.
- How it flies is `air.js`, with a separately suspended payload; the source ledger and limits are in `FLIGHT.md`. Stall state is a separate shader input, never added to toggle travel.

### Static lines and rollovers

`exits.js`, and `me.tie`, `me.roll` and `somersault` in `body.js`. Ric asked for both on 2026-12-31. **Nothing here is instruction.** No lengths were found published, so every length, time and speed below is judged, for Ric's brother.

- **Static line from a cliff** (L near an edge, or the button): he ties 3 m of line to the rock. He jumps, and when he has fallen its length it opens his pack. It pulls until his lines are tight and then breaks away, and what is left hangs down the rock. L again unties it, and so does walking off. A real one is tied to the bridle with a cord meant to break, and if that breaks too soon he just opens lower ([Apex BASE](https://apexbase.com/?p=15807)); that is not made.
- **Static line from the plane** (L aboard): 4 m, hooked up inside. It takes the main out by its bag and keeps the bag, which trails from the door for 14 s until somebody pulls it in. So no pilot chute, and no bag, follow him down.
- On either, what comes of a pilot chute cannot happen (`NEVER`: in tow, round his foot, bag lock, horseshoe). What he packed wrong still counts.
- **Rollover** (R at an edge, or the button). Ric's description: canopy "Lowered below the exit point at full line stretch", body "Frontflip (dive) over the suspended canopy", wind "Dead calm / no wind (tailwind risks line-overs)", heading "Moderate; depends heavily on maintaining line tension". He walks to the nearest place he can stand, up to 2.4 m off and behind him too, takes it out of his pack (2.4 s), lets it down (5.6 s), and stands there holding the lines. R again pulls it back up (5 s) and it is packed. Space, and he somersaults over it: he falls past his canopy, which the air holds back, the lines go slack and come tight again about 14 m down, and it opens from there.
- **His hands do it** (Ric, 2026-12-31: "Animate his hands"; until then his arms hung and it came out by itself). His right hand goes round to the pack, which stays shut until it is there, and draws the cloth round to his front; his left meets it; then hand over hand down the lines, one always holding, and the same backwards to pull it up. The cloth is placed by his real hands (`handling()` and `slings()` in `body.js`). It is bundled small by the sum that makes a bag (`uBag` in `land.js`), but has no bag. Times, places and the length of each pull are judged, by eye. Tying a static line, his hands now reach the rock: they used to stop 60 cm short. `tools/exits-test.mjs hands` measures all this.
- A line-over is 5 in 100 for each m/s of wind behind him. The game has no wind, so for now it never happens. Heading is the usual 1 in 100: "moderate" was not turned into a number, for Ric to say.
- It is only offered where he can stand, the canopy hangs clear of the rock and he clears it himself (`brink()`). This rock mostly rounds over, so on a round rim it hangs further out (`TILTS`) and he jumps harder (`OFF`); both judged. Until 2026-12-31 it looked only ahead of him and for a steep hang, and right at the lip R did nothing (Ric: "i walk up to the edge and click r and he doesnt take it out of the pack"): at 34 real edges, walked up to until he could go no further, 4 or fewer had a place.
- R does the reserve line on the skydiving rig, in the air or aboard the plane. On the ground in that rig it only says that a rollover needs the BASE rig.
- TARDs were in the same table and were not asked for.

## What it was measured against

- Shape and layout: the [Apex BASE Summit](https://apexbase.com/product/the-summit/)'s photographs, from every side and close up. Those pictures are not in
  the project, the colors are ours, and there are no maker's marks: keep it so.
- 1000 denier Cordura is that page's; Type 8 harness webbing is from a [GLH Systems listing](http://www.basejumper.com/gear/Detailed/Harness_and_Container_Systems/GLH_Systems/ANDROGEN_GLH_Systems_BASE_Harness_Container_System_201.html).
- The container is 49 cm tall, 31 wide and 11 deep, about 12 litres. **Judged from the photographs and his size, not measured on a real one.** So are the ring
  sizes, the strap paths and where the pins sit. The webbing's 43.7 mm width is from general knowledge.
- **Ric's brother should look at it.** Ask him how the risers are sewn round the ring, how the pins are tied to the bridle and where its slack goes, the handle, and the leg straps.

## How it is made

`tools/pack.py` builds it from nothing each time, `tools/cordura.py` its cloth and metal; how to run them is at the top of `pack.py`. Its files are on Ric's PC in
Ric's `Blender\guy\rig\` folder: `pack.blend` (on him, walking), `pack.glb` (the packed rig alone, 14 MB, without the thread), `canopy.blend` (him flying), `canopy.glb` (canopy, lines, risers, 10 MB)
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
