# The skydiving rig

Ric, 2026-12-30: "look at the untitled game look at the base jumping rig now make a skydiving rig make sure to do your research." A BASE rig has one parachute. This has two: the reserve above, the main below.

**It is on him when he jumps from the plane** (Ric, 2026-12-31: "when jumping from the plane have the skydiving rig. it should have two canopies and C should be the cutaway. make the animation for the pull. space is pull the secound chute."),
and stays on until he is put down somewhere else. Everywhere else he wears the BASE rig, unless the page is opened as `index.html?rig=sky`. **It is for a game: nobody should learn from it.**

## Using it (`cutaway.js`)

| Key | What happens |
|---|---|
| Space, falling | throws the main's pilot chute, as on the BASE rig, with the same things that can go wrong (`faults.js`) |
| C, once the main is thrown | cuts it away. His right hand goes to the red handle, peels it off and drives it down to his arm's full length (0.88 s in all), and the rings let go. Then he falls as he always does, both hands free (Ric, 2027-01-01). On touch screens the Pilot button reads Cut away |
| (by itself, after C) | the main, leaving, pulls the reserve's pin with the line on its riser, 0.12 s after the rings let go: **the reserve line (RSL)**, hooked up unless he unhooks it |
| R, in the plane, falling or under the main | unhooks that line, or hooks it up again. Also a button |
| Space, after C | with the line unhooked, or with a main that never left its pack: his left hand reaches for the silver handle and pulls it the same way, and the reserve opens 0.88 s after Space. Pressed early, it waits for the cutaway. With the line hooked up he makes no reach: the line is there first |
| L, in the plane | hooks up a static line (`RIG.md`, "Static lines and rollovers") |
| Space again, without C | pulls the reserve with the main still up: **two canopies out** (below) |
| C, with two out | lets the main go, and the reserve swings back over his head |

- The main folds up and drifts down on the wind, still in the world, at 3 m/s: slower than he comes down under a canopy, about 4 (Ric, 2027-01-01; it was 5.2). No measured figure was found. `EMPTY` in `body.js`; each handle stays in his hand a moment and then falls. The three rings part: the big one stays on the harness. His pack opens in two halves, main and reserve.
- **The reserve line.** Ric, 2026-12-31: "c always cuts away if thew line gets pulled then it should pull the secound chute. but if the line isnt hooked up then the secound chute has to be deployed". So C never does more than cut away; what pulls the reserve is the main going. A main still in its pack (a pilot chute in tow, or round his foot) goes nowhere and pulls nothing: that one is Space's. `rsl` and `fires()` in `cutaway.js`. Whether the reserve catches the main still just over him is worked out from where the two are (`follows`); in 300 tries of five kinds it never did. The 0.12 s is judged. [USPA on leaving it hooked up or not](https://www.uspa.org/Discover/News/safety-check-should-you-disconnect-your-rsl-or-mard).
- **The main's bag.** The main comes off his back in its bag; the lines pull out of the bands, the cloth comes out of it, and the empty bag rides on the pilot chute's line over the wing (`bagged()` in `land.js`).
- **Bag lock** (`baglock`): the lines are out and the bag stays shut, standing on them with the pilot chute above it. He hangs half upright and falls at about 43 m/s, worked out from the drag of him and the bag. It never clears: C, and the reserve comes.
- **The main once it is gone** (`crumples()` in `body.js`, 2027-01-01): with no weight on its lines its middle caves in within half a second while its ends still hold air (`cave` in `sail.js`, from a photograph Ric sent), and by three seconds it is a loose bundle. It tumbles about its own cloth and not the end of its lines, and comes down at 3 m/s. What held it at the cut (toggles, the other canopy's push, a tangle's dent) fades, so nothing jumps. The times and the tumbling are judged (`RESEARCH.md`, 1.4).
- **Horseshoe**: the pack opened by itself and the main is out, while its pilot chute is still in the pouch, so it is held to him at both ends and can't lift. Here it comes from rubbing the container on the door as he leaves the plane ([USPA](https://www.uspa.org/uspa-news/keep-an-eye-out-a-potential-horseshoe)). Space reaches back for the pilot chute, which works half the time, twice at most; then it is C. Cut away, half the time the main takes the pilot chute with it, and half the time the pouch holds it to him by that line until it works loose, with the reserve opening past it. At most two tries is USPA's ([SIM 4](https://uspa.org/SIM/4), search summary); every chance is judged.
- Space again with either of those leaves the main on his shoulders and opens the reserve into the same air. How deep it goes is the same sum as for two canopies out.
- **Two canopies out** (Ric, 2026-12-31: "if i click space. then click spce again it will open both chutes without dropping the first chute and i have two canopies out which is a real thing"; then, asked whether to make them push, tangle and shed the reserve's bag, "Yep build the 4"). `rig.both` is the reserve while the main flies; `cutaway.js` says how they sit (`pair`) and how they tangle (`wrestle`). `index.html?two=tangle`, `side`, `bi` or `wrap` makes it happen that way every time.
  - **They knock** (Ric, 2027-01-01: "they dont hit each other. and they dont act how real ones would act"). Each is a weight on a spring, in gusts of its own, and answers the toggles. Where they meet they squash, lose some air there, spring back and give him a nudge. What they do follows the Dual Square Report (`RESEARCH.md`, 1.3); how hard and how often they knock is judged.
  - *One behind the other*, about 9 times in 10, because the main is the taller and opens first. The reserve's nose is tucked under the main's tail. Steady, slow to turn, and sinks slower than one. In a flare the main drops back on to it.
  - *Side by side*, the other 1, or out of the first after 1.3 s of hard toggle or flare: they touch, end to end, and squash. Pushed there, they go back by themselves after 3 s of easy flying; opened there, they stay.
  - *Downplane*, from side by side after 1.2 s of turning the main away from the reserve: they pull apart, point at the ground and dive at about 23 m/s. Let up, and after 1.5 s they swing back and meet hard. With the main twisted they don't, and C does it.
  - *Tangle*: the reserve goes into the main's lines, wraps round one side of them and only half fills. He turns, at about 12 m/s down, which is a hard landing. Both toggles right down and up again pumps air into it: a handful gets him out, into side by side; every second he turns winds it tighter.
  - **Nothing in a tangle is an odds table** (Ric, 2026-12-31: "cutting away can be good ... there is a chance it wraps the other parachute also a chance maybe of a rip? When I say chance I lean if it actually would"). What is random is only the scatter in where the reserve goes and in what holds the loose end of the lines.
    *Does it tangle* (`into`): by where the air takes the reserve against where the main is. A main that flies has the air from in front, so the reserve goes out behind it. Still opening, stalled or turning, it has it from below. What comes out (`two-out-test.mjs` prints it): main flying straight, under 1 in 1,000; turning hard, 1 to 2 in 100; stalled, about half to two thirds; reserve pulled within 4 s of the main, about 1 in 7, and up to 4 in 10 at the worst moment, some 2.3 s after it.
    *C* (`parts`): friction of line wound round line. It holds e^(0.25 x radians wound) times what holds the loose end; the main pulls with its share of his weight, more if they spin. So it is mostly the right thing early and often not late: let go after 1 s, about 3 in 4 come clear; after 20 s, 1 in 3.
    *Wrapped* (`wraps`): held far too fast to slide, with the reserve still barely filled, the main comes down round it and shuts it. He falls at 24 to 28 m/s until pumping shakes it open. About 1 in 10 of those cut at 1 s, 4 in 10 at 20 s. A main let go of while the reserve is still opening beside it can catch it on the way past too (`trails`).
  - *Holes*: lines dragged across the reserve melt it (`burns`), when it goes into the main fast or the main slides out of a tight one; the air runs a hole on to the next seam if it is long enough for the load on it, and through the seam if it is longer still (`grows`; `RESEARCH.md`, 4.6). A hole costs lift and pulls to its side. Nothing bursts from speed alone below the 180 knots (92.6 m/s) reserves are tested to (`bursts`), and his fastest dive is about 82 m/s, so for now nothing bursts.
  - The reserve's pilot chute and bag come off it as its lines come tight and drift down by themselves, with the main up or without.
  - They never pass through each other: `two-out-test.mjs` puts every point of one's cloth against the other's. In a tangle the reserve's cloth is kept under the main's (`under`, the same sum in `sail.js`): the cloth then pushes the two apart where they still meet (`touch()` in `sail.js`), on a coarse mesh, so in the wrap fine cloth may still touch.
  - A main whose pack never opened leaves only the reserve. He can land under both; they then lie next to each other.
  - Sourced: the ways they sit, main in front, which is commonest, gentle steering, not flaring, and cutting the main away in a downplane ([USPA manual 4-1](https://www.uspa.org/sim/4-1); [Skydive Mag](https://www.skydivemag.com/new/2018-06-06-two-canopies-out) and [PIA TB-261](https://www.apf.com.au/ArticleDocuments/1406/PIA_TB-261.pdf.aspx?Embed=Y), read as search summaries). The same USPA page calls a tangle rare, with no one answer to it, and says to keep trying and pump the brakes or rear risers.
    A spinning main makes one likelier ([a patent for a reserve system](https://image-ppubs.uspto.gov/dirsearch-public/print/downloadPdf/7118073), search summary). The bag is not tied to the reserve, hence "freebag" ([USPA, Ask a Rigger](https://uspa.org/ask-a-rigger-reserves-part-2-knowing-your-gear), search summary).
  - **How often it really happens. Nobody publishes a percentage for two canopies tangling, nor for a cutaway clearing it.** What there is, all read as search summaries unless linked pages say otherwise:
    - [PIA TB-261](https://www.pia.com/wp-content/uploads/TB-261.pdf): one behind the other is what usually comes of pulling both at nearly the same time; pulled-apart ones are rare and tangles infrequent. Of about 10 of the Army's test jumps with two out, one tangled: the reserve went into the main as it opened. It judged that letting the main go had a chance of clearing it. **The 1 in 7 above was set near that one case. It is far too few to be a rate.**
    - USPA's non-fatal reports: in [2023](https://www.uspa.org/uspa-news/the-2023-non-fatal-incident-summarypart-two-non-landing-incidents), students side by side let the main go with its lanyard still joined to the reserve, and then tangled (ours stays hooked up too, but with both out the reserve has already gone, so it does nothing more); in [2024](https://www.uspa.org/uspa-news/the-2024-non-fatal-incident-summary-part-two-non-landing-incidents), 10 with two out from pulling low, none badly hurt, and one tangle that was. Those are shares of what was reported, not of jumps.
    - A tangle after letting go of the main has killed nine since 1999 ([USPA, 2023](https://www.uspa.org/a-widespread-improvementthe-2023-fatality-summary)). In 1969 to 1973 main and reserve tangled in 11 of 193 US deaths ([ParachuteHistory](http://www.parachutehistory.com/malfunctions/entanglements.html)).
  - Judged, for Ric's brother: how far astray a reserve goes, how deep it must go to catch, what holds the loose end, how much heat stays in one place, how fast he comes down, how much a pump shakes out. Worked out from outside figures: the friction law, the heat to melt nylon, the 5 lb tear strength (a catalogue's), the 180 knots.
- With the main on, C is the answer to a pilot chute round his foot too, which nothing saves him from on a BASE rig.
- On the ground the main he landed under drags behind him by its lines (`haul.js`), and C cuts it away there too. Until he has packed it Space throws nothing, the reserve included (Ric, 2026-12-31: "you cant deploy again you have to go get your chute and pack it"). A real skydiver would still have the reserve; that is his to say.
- The reserve cannot be cut away, and never goes wrong by chance: only if he packed it himself with a toggle not stowed or the container closed wrong. Landed under it, he packs it by hand, and the main comes back packed with it; a real reserve is packed by a rigger. Both are packed step by step: `PACKING.md`.
- **The main is its own nine-cell wing** (below), blue, with a slider. **The reserve is still the BASE wing's seven cells and flies on its numbers**, with a slider of its own, plain and pale, without vents: nearly all reserves are seven cells, but not that one.
- Sourced: cutting away and then pulling the reserve by hand straight after, even with a lanyard fitted ([USPA manual, chapter 4](https://uspa.org/SIM/4), read as a search summary). **Judged, for Ric's brother:** one hand to each handle, one after the other, where the two ways found in the search summaries are both hands on each in turn or a hand on each at once (`RESEARCH.md`, 3.2),
  the timing, where his arms end, how the empty main falls, and how the flaps hang.

## What is on it

| Part | What it does |
|---|---|
| Reserve container, top: side flaps, a last flap, one straight pin on the ripcord's cable | holds the second parachute |
| Red seal on the reserve pin, dark window beside it | show nobody has opened it since it was packed; the automatic opener's display |
| Reserve pin cover, blue; **opens** | hides the pin |
| Main container, below: bottom flap, middle flap with an arch, right side, left side last; one curved pin on the bridle | holds the main |
| Main pin cover, blue tongue; **opens** | hides that pin |
| Stretch pouch under the container, pilot chute, black leather handle at his right hand | what he throws for the main |
| Shoulder covers; **open** | hide the risers |
| Risers, three rings each, steering toggles | join the main to the harness, and let go of it |
| Red cutaway pillow, right main lift web, yellow cables in housings | lets the main go |
| Steel D handle, left main lift web, cable in a housing | opens the reserve |
| Red lanyard, shackle and yellow tab on his right riser (the RSL) | pulls the reserve pin when a cut-away main leaves |
| Lift webs, chest strap, leg straps, hip rings, buckles | the BASE rig's harness, without its hook knife |

It keeps his BASE rig's black, charcoal, midnight blue and desert dust. No maker's marks, and no maker's pictures are in the project.

## Where it comes from

- **The main's flaps, pin and pouch**: [UPT's main packing instructions](https://uptvector.com/wp-content/uploads/2020/02/INSTRUCT_017___Main_Canopy_Packing_Procedure___Tips_08_28_26.pdf). Bottom flap, top, right, left; one curved pin on
  the bridle; the grommets are not meant to line up; a closing loop of about 4.1 cm; at most 12 pounds to draw the pin; the pilot chute in a stretch pouch with only its handle showing.
- **The reserve, harness and handles**: [UPT's Vector 3 manual](https://uptvector.com/wp-content/uploads/2018/09/Manual_Vector_3_MAN-004.pdf), pages 3, 45, 46, 66 and 67, and [Skydive Mag's walk round a rig](https://www.skydivemag.com/new/your-rig-a-top-to-bottom-breakdown):
  cutaway on the right, reserve on the left, RSL on the right riser, a sealed pin under its own cover.
- **Its proportions**: read off the straight-on photograph on [UPT's Vector 3 page](https://uptvector.com/vector3/).
- **Its size**: about 8.2 litres for the main and 5.3 for the reserve. The V3.5 in [UPT's sizing chart](https://uptvector.com/wp-content/uploads/2018/09/V2_sizing.pdf) (the Vector 2's) holds 6.4 to 8.0 and 4.9 to 6.4, so the main is a shade over.
- **The three rings**: [how they let go](https://en.wikipedia.org/wiki/3-ring_release_system); their shape, sizes and spacing are off photographs (`RIG.md`, "The three rings").

**Judged, not sourced. Ask Ric's brother:** the outside size (52.7 cm tall, 32.4 wide, 10.2 deep: no maker's figure was found), the size of the handles and pouch, where each strap and housing runs, and how the seal and window sit.

## Making it

`tools/skyrig.py`; how to run it is at its top. It is sewn with `tools/pack.py`'s helpers and `tools/cordura.py`'s cloth, and nothing of the BASE rig's is changed. Keep its Blender files in a folder of their own, outside the repo.

- Each build says in `pack.log` whether every pin and loop is covered with its cover shut, how big it is, and how far the straps moved when it was hung on his skeleton. All pass.
- `<walking.blend>` is the dressed one the BASE rig was made on, **not `moves/walk/walk.blend`**: that has his chest twisted in mid-stride, and put both rigs 2 cm off to one side (2026-12-31).
- `light` writes `person/sky.bin`: 1.6 MB, in pieces (`PIECES`): the containers shut, main open, both open and reserve open (`emptied()`), the risers, each handle. About 44,000 triangles are drawn at once. What is under a cover or too fine to see is left out (`HID`).
  Under a canopy the three rings come from the end of the BASE rig's open pack in `guy.bin` (`hung`): it is the same harness. Since 2026-12-31 only this rig draws them: the BASE rig has only the big ring, with its riser sewn round it (`RIG.md`, "The risers").
- `Person.sky` refuses it if `guy.bin` has other bones or another scale: then run `light` again. `flight-test.mjs` checks the file, `cutaway-test.mjs` the whole sequence.
- His shirt is still pressed in for the BASE pack. Nothing was seen coming through standing, walking (in Blender) or falling.

## Its main: a nine-cell

Ric, 2026-12-31: "Build the nine-cell". `nine.js` lays it out in the browser when he first has this rig on, so there is nothing to download; until that is done (a few seconds) the main is the BASE wing in blue. `tools/nine-test.mjs` checks it.

**Measured from real ones**

- Size: a 190 sq ft nine-cell, a common size for his weight. Span 6.76 m, 2.72 m deep in the middle and 2.27 at the ends, 2.59 times as wide as deep ([a shop's copy of the maker's table](https://wingstore.aero/?p=6643)).
- Lines, from [the maker's trim chart](https://www.performancedesigns.com/_files/ugd/cc1125_bf42bdd2853e4646ac509e6bbf840fb2.pdf) (cm): A 354.9 in the middle to 354.4 at the ends; past that B 6.8 to 7.1, C 24.2 to 20.9, D 50.1 to 42.9; slider 31.8 by 89.4.
  Solved for each pair of ribs, they give how far apart the rows are and how far the ends are swept back. The solution fits to 4 mm; the wing as built is within 3.1 cm on every line, because its rows are at the same shares of the chord on every rib.
- Glide: 3 to 1, which [one safety adviser](http://www.skydive-safety.com/Articles-Basic-Aerodynamics.htm) gives for most canopies as trimmed. [A shop](http://scrisc.com/PD-Sabre2-skydiving-canopy) gives 2.58 for an older one of the same family.
- **The sliders** (Ric, 2026-12-31: "The skydiving rig needs the sliders"). The main had one, but a plain strip; the reserve had none. `nine.js` now draws both with the same code (`hang()`): ripstop with a sewn hem and a steel ring near each corner. All the lines of a link go through one ring, both halves of each where the ring is above the split (`bend()`).
  They are the canopy files' kind 8 (`PIECE.slider`); kind 5 is the reserve's bag. `reserve()` makes the reserve's openings from the BASE wing's, which have no slider (`RIG.md`). The main's size is the maker's; the reserve's being the same size, the rings' size and the colors are judged. On the ground they are not drawn.
- Order of an opening: lines tight, a slow part with the slider held up, then it fills and the slider comes down (the maker's flight notes). Most openings are 3 to 6 g.

**Worked out or judged. Ask Ric's brother**

- **Its speed: 11.1 m/s ahead and 3.7 down, hands up. No measurement was found.** It is worked out from its size and his weight, at the lift coefficient the BASE wing already flies at. (The BASE wing: 9.4 and 4.0.)
- How quickly it turns, how soon it stalls (the BASE wing's rule), how long it takes to open (about twice the BASE wing's inflation) and the 4.5 g its opening is held to.
- How thick it is (13% of its depth), the size of its stabilisers, its colors, and how the slider's cloth hangs. The size of its soft links, 26 mm (`RIG.md`, "Links").

**How it is made.** Every point goes through each opening with the point of the BASE wing that lies at the same share of the way across and back. So a new BASE opening needs nothing done here, but `nine.js` counts on the order `tools/wing.py` lays its points down in. It checks that, and leaves the main as the BASE wing if it has changed.
It opens as the BASE wing's cloth does: there is no bag, and its pilot chute stays full behind it, where a real one is mostly drawn shut.
