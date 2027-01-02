# Untitled

A new game (Ric, 2026-12-29: "new game. idk what to call it yet. so put untitled as the name").
**Untitled is a placeholder**, not the name.

Open it by typing `untitled` in the terminal, or at `/untitled/`. Until it is ready it is unlisted:
`noindex`, and out of the Arcade, the terminal's `PROJECTS`, the sitemap and the site search.

[`BRIEF.md`](BRIEF.md) says what the game is; [`TODO.md`](TODO.md) is what Ric wants next; this file is the map and how it is made.

## What is here

The first map, an editor view for flying round it, a person to walk, run, jump, fall, skydive and parachute through it, and a jump plane. No game yet.

- `index.html`, `editor.js`: the page, the camera and the time of day. W A S D, E and Q, Shift for fast, click and move the mouse to look (Esc frees it), scroll to move
  in; a stick and two buttons on a phone.
- `land.js`: draws a map in 3D (WebGL2, no libraries): far ground, sky, sun, shadows, colors. It knows nothing about
  Moab: every map is a folder in `maps/`.
- `rock.js`: the rock near you as real shapes, built in workers. Also decides where stones and plants go.
- `things.js`: the shapes of the boulders, blocks, slabs, stones, junipers (two live, one dead), sage, blackbrush, Mormon
  tea, rabbitbrush and grass.
- `plane.js`, `plane-page.js`: the Twin Otter-inspired jump plane, its cabin and the way out into freefall. **P** boards, **V** looks out from the cabin, **Space** jumps. Its model, references and limits are in [`PLANE.md`](PLANE.md) (Ric, 2026-12-30: "make a realistic plane that people would jump out of").
- `body.js`: what the person does (walks, runs, jumps, falls, skydives, flies his canopy), and the camera behind him; `packing.js`: the steps of packing his parachute, how long each takes, and where the canopy and his hands are; `haul.js`: his landed parachute dragged by its lines, what it catches on, and its rips; `air.js`: wing forces and the suspended payload; `flight.js`: body-segment aerodynamics; `feet.js`: where each foot is on the ground; `person.js`: his bones and moves; `ragdoll.js`: his body in a fall ("The person in it").
- `person/`: him, his moves, his packs, the four openings and the two that go wrong, light enough for the game. Made by `tools/light.py`, `tools/togame.py` and `tools/mocap.py`, never edited by hand ("Him, from Blender to here").
- `chart.js`: the map from above, for picking where to start, with real places named on it.
- `holds.js`: what a climber could hold, anywhere ("Holds").
- `textures/`: the close-up surfaces, made by `tools/textures.py`. Painted by code from scratch, not photographs,
  but for the night sky (`tools/sky.py`; "The light") and four scans of real rock (`tools/scans.py`; "Real rock").
- `maps/moab/`: made by `tools/stitch.py` (`places.json` by `tools/places.py`), never edited by hand.
- [`RIG.md`](RIG.md): his parachute rig, its canopy four ways it opens and two ways it goes wrong, made by `tools/pack.py`, `tools/canopy.py`, `tools/opening.py` and `tools/cordura.py`. He wears it and flies it here.
- [`SKYRIG.md`](SKYRIG.md): his skydiving rig, made by `tools/skyrig.py`; `cutaway.js` is letting the main go and pulling the reserve, `exits.js` is static lines and rollovers (`RIG.md`), and `nine.js` is its nine-cell main. `links.js` (links, line ends, toggles) and `sail.js` (cloth) serve every canopy: `RIG.md`. It is on him when he jumps from the plane; `index.html?rig=sky` puts it on him everywhere.

## What Ric has decided (2026-12-29)

- An open world game, in 3D. "Quality is of the most importance."
- Moab is the first map and there will be others.
- It is the canyon country, not the town: "town shouldnt be in just the actual lands".
- What you do there: explore, climb, skydive, BASE jump, highline, slackline, hike, bike, and probably drive cars.
- "The climbing the places to put highlines and the arches are all phenominally important to this game."
- "Stitch it together": real places joined into one map, not one unbroken piece of land.
- "Build a way for my to fly around the map in like an editor mode."
- "Even higher quality": "the closer you gert the worse it gewts", "add vegitation rtocks big rocks small rocks. add
  features to the walls make it seem like sandstone", "it will be a climbing game. so rock climberts need to
  appriciate the quality of the rock." So: judge every change from two metres off the wall, not from the air.
- **"Dont mark climbs or highlines dont do anything you werent told to do."** Place names, pins, a highline tool and
  bushes were built and taken out the same day. Don't add things to the map or the editor that he has not asked for.
  **Since then he has asked for the names** (2026-12-31: "can we add tags for real places on the maps? places that people base jump, climb,
  hike that locals would know?"). They are on the map from above only ("Place names", below); the land itself still has no marks.

**Not decided:** the map's final edges, what the goal is (if any), the name.

## The Moab map

25.3 by 24.3 km (616 km²), a height every 5.5 m. Each place is true size; it is only moved, and raised or lowered
(by up to about 160 m, spread over kilometres) so the pieces meet. North is up in all of them.

| Where | Place |
|---|---|
| Northwest | Canyonlands' west side: Mineral Canyon and the Fruit Bowl, the Green River, Moses and Zeus, Upheaval Dome |
| Northeast | Arches National Park |
| Southwest | Indian Creek |
| Southeast | Castle Valley and the Fisher Towers |

The colors are painted by `land.js` from height, steepness and which rock it is, not photographed. Past the white line the
ground is the map's own mirror image, only so the horizon is not a cliff. Roads stop where their piece stops.

## The rock

The survey gives the big shape and the true place of every cliff. **Everything smaller than about 5 m is made up**, by
rules that follow how sandstone breaks: it is not the real crack on the real wall. `deep()` in `rock.js` says how far
inside the rock a point is, so walls can overhang:

- upright joints split walls into blocks about 17 m across. Each block's face is drawn out **flat** (`facing()`), because the
  survey's ripples made walls look like corduroy; the blocks stand a little in or out of each other, which makes the corners.
- only some joints are open cracks. Long blank faces between a few good cracks is what Wingate looks like. Smaller cracks and
  edges come in patches (`busy`).
- about one slab in five has fallen, leaving a **scar**: set back, pale, under an arched roof, fading out at its foot.
- one stack of beds runs through the whole map, so a ledge carries on round a corner; on clean faces it hardly shows.
- pockets, bulges and grain on top, mostly in Arches and in the broken patches.
- **top edges break, they don't slope** (Ric, 2027-01-01, from photographs). On hard rock the last 4 m or so under a rim is drawn out nearly level and then
  drops, whatever the height of the wall (`crisp` in `lay()`). On broad rims the cap runs on past the edge as flat slabs, up to about 3 m, with a shorter layer under it, cut off square by the joints (`capOf()`). There is none where the ground a few metres back falls away, as on a narrow ridge: there it was a lump on a stick. It starts a little under the ground (level with it left a ragged step), and the thin cracks of the wall it covers are not drawn on it (`seam()`): they showed as dark holes. Arches is left round on purpose.

The box is `close()` in `rock.js` and `box()` in `land.js`. It adds what fingers find: flaked edges, thin layers, pits,
cracks from finger to fist width, and only in places, so a clean wall stays clean. The coarser rock is cut away inside it.

Traps, all found the hard way (they drew as a black comb across the wall): height *and* steepness must both be blended
where two blocks meet; `close()`'s first look must use the same sharp corners as its second; a step between two blocks must take a few
cubes to turn the corner, and only joints that cut *into* a face may open (`cuts()`), never one running along behind it.

`groundAt()` in `land.js` paints **desert varnish**: near-black skin in broad sheets that run on across the cracks, black
stripes where water runs, and none on a scar. It is matte: Ric took the shine off it. `slabAt()` there repeats rock.js's block and scar sums so the
color lines up with the shape: **change both or neither.**

**Not every wall is smooth, and not every wall is rough** (Ric, 2026-12-29: "some real rock looks smooth some doesnt you need to
look at all of thast"). From photographs of climbers at Indian Creek, one wall has three surfaces: old varnish, very smooth;
a fresh scar, smooth and softly scooped; and patches where only the skin has flaked off (`worn`), rough and pocked with a
chipped edge. Crack lips are worn round, not knife-cut.

The ground: broken rock under the cliffs (`talus`), dark living crust between the bushes (`soil`), red dirt with chips
(`gravel`). `talus` and `gravel` are scans of real ground; the drawn ones before them did not pass (Ric, 2026-12-29: "it looks ai generated. make it look more like ground"): every
stone had the same ragged outline and dark rim. They are laid at their true size, in shifted patches (`lay()`), and never drawn enlarged near you. Blackbrush is the commonest bush; sage and rabbitbrush gather where water does. Junipers have full, ragged crowns nearly to the ground,
with grey trunks showing in the gaps; about one in ten is dead. Grass grows in drifts, not evenly.

Ric (2026-12-29): "lets enhance the rock quality. including how it looks froma distance" and "i need you to do research as well
of how it looks. in those areas." What each place is built from:

| Place | What it looks like | From |
|---|---|---|
| Canyons, Indian Creek | Wingate: sheer, its joints far plainer than its layers, slabby, varnished; scars bounded by joints; thin ledges on top, rubble below | [Moab Happenings](https://www.moabhappenings.com/Archives/Geology202402-WingateSandstone.htm), [NPS](https://www.nps.gov/cany/learn/nature/wingate.htm) |
| Castle Valley | brown-red Wingate towers on maroon banded cones | photographs on Wikimedia Commons |
| Fisher Towers | red-brown to maroon Cutler, thin beds crossed by upright mud flutes | [Utah Geological Survey](https://geology.utah.gov/map-pub/survey-notes/geosights/fisher-towers/) and Commons |
| Arches | smooth orange Slick Rock on wavy chocolate Dewey Bridge, a pale cap | [NPS](https://www.nps.gov/arch/learn/nature/rock-strata.htm) |
| Plants | juniper and pinyon on rocky ground, thinner lower down; blackbrush, Mormon tea | [NPS](https://www.nps.gov/cany/learn/nature/treesandshrubs.htm) and Commons |
| Varnish | clay, iron and manganese; blacker with more manganese; forms where water runs down | [NPS](https://www.nps.gov/articles/desertvarnish.htm) |

The heights where one rock changes to the next are judged by eye, not surveyed.

It is the same every time and on every machine, so a climb could rely on it. **Changing a number in `deep()` moves every
hold on the map.** Cubes are 4 cm (9 on Low) in a box of about 16 m
round you, 17 cm to about 20 m, then double with distance; past about 1.5 km it is the survey
alone, still painted with the same slabs. A fin a few metres through is left mostly whole, and rock may not grow above its rim (both used to make crumbs).

**Fins, rims and feet** (`lay()` and `ground()` in `rock.js`): the survey has a height every 5.5 m, so a fin two or three heights wide came
out as a smooth horn. On a cliff each point borrows its height from up to 3 m along the slope, uphill near the top and downhill near the foot,
and each block loses up to a metre or so of its top. The rules, each from a fault Ric saw (2026-12-29: "the edge of the cliffline doesnt lineup
correctly", "the tops and bottoms of cliffs still have issues"):

- Borrow a height, never work out a new one: that made humps, trenches and shards on any wall wider than one survey step or running aslant.
- Top and foot (`rim`, `foot`) are the whole wall's, followed point to point up and down while it is too steep for rubble.
- The curve between the survey's points (`curve()`) must not swing past them, or there is a lip above every rim and a ditch at every foot. Do not
  cure that by cutting it off at the highest and lowest of the four corners: neighbouring squares then disagree, and square trenches appear.
- The ground beside a wall keeps the survey's height; only the wall moves. Nothing is cut in below a wall's foot (`c.low`), or there is a ditch along it.
- Near a rim the ground turns over from flat to sheer, and a block pushed half a metre sideways drops or rises several. So blocks step in and out less and
  less over the last 4 m, may not stand higher than the ground just behind them (a lip, with a trench behind), and lose their tops only where the land is steep.
- Look at it on screen as well as measuring. Two versions measured better and looked worse.
- **A shelf between two cliffs is not the middle of one tall wall** (Ric, 2026-12-31: "Fix ditches and lips"). Sharpening it as one raised a ridge along the lower rim and dug a trench under the upper wall: nearly every
  lip and ditch on the map. `job.one` in `column()` says whether neighbouring heights share a wall, and `lay()` moves no point further than 1.4 m along the slope would take it. On 124 bad tiles, 115 lips and ditches became 13; on 140 others, 6 became 0.
  Moving points less than that mends a few more, but walls lose their steepness.
- **Thin sheets had two causes** (Ric, 2026-12-31: "Fix the thin sheets"), found by switching off one rule at a time at 21 of them. Cracks sliced off corners: one now opens only where the ground either side of it is level. And blocks near a rim
  stood up past it as blades: they now flatten out by how far from the rim they are as well as how far below it, because on a steep wall 9 m down is only a step out. On the cliffs checked, 15 became 5. It closed about a fifth of the big cracks.
- **The Fisher Towers have layers of their own** (Ric, 2026-12-31, from a drone photo: stacked knobs, narrow necks, lumpy caps, made by rules and not by hand). `mudOut` is a stack of round bellies 1.4 to 14 m high with washed-back necks between them; in `shaped()` it is made
  uneven round the tower, with lumps, upright grooves, and a neck a few metres under the top of a spire. It applies within `MUD` (about 2.5 km round the towers, fading out by 3.3) and below layer 1860 to 1910. The place has to be given: the Titan's top is as high as Castleton's foot, so height does not tell the two rocks apart.
  Outside that circle nothing changed. The survey still sets each tower's outline, so a spire it saw as a point is still pointed, and Ancient Art's corkscrew is not there.
- **Castle Valley and Indian Creek break into square blocks under flat tops** (Ric, 2026-12-31). `blocky` in `rock.js` says where: Indian Creek's rock, and Castle Valley's outside `MUD`. Canyon walls that are partly Indian Creek's rock get some of it. Three parts:
  `lay()` makes the wall steeper and fills it out to a flat rim (`job.brow`); `block()` steps square blocks in and out, about 13 m and 5 m wide; and the last 11 m under a rim (`cap`) break into ledges.
  A point is never raised past the ground 3 m uphill of it, which halved the lips and ditches it first made, and the blocks are only on sheer rock (`c.sheer`): on gentler walls they dug ditches. On 223 steep tiles there the checker finds 7 faults (0 before), and a tile there takes up to
  a third longer to build. How far the blocks stand out is judged by eye. The survey still sets where each cliff is, so a rim it saw as a slope is still a slope.
- The slope is measured from the finished shape, not by formula, or rims come out as teeth.
- **Nothing hangs in the air** (Ric, 2026-12-30: "there is a blob suspending and a random rock"). Two causes, both general and not one spot. A point's distance from the wall came from the
  slope right under it, so where a wall leans back, air 4 m out passed for 1 m and a bulge or ledge formed there on its own: `awayFrom()` in `rock.js` now asks how far off the ground really gets that high. And a stone
  on the edge of a drop was sunk to its low side, so a slab stuck out of the cliff like a beam: `scatter()` leaves those out. A few small pieces may be left; no check covers it.
- Anything read per block must be blended between blocks or be the same from both sides, or a thin false skin stands off the wall. A
  straightened face may shift half a metre or so from the survey (`SHIFT`).

**Cracks** (Ric: "look at picture of climbers of the walls and look at the cracks that they have"), from photographs of
[climbers at Indian Creek](https://commons.wikimedia.org/w/index.php?search=Indian+Creek+Utah+crack+climbing&title=Special:MediaSearch&type=image):
close to straight, sides parallel, edges sharp, in a flat face or the corner between two; one width for a long way, then at a parting in the
layers it stops or changes width (`runs()`). None on slopes. Their widths and spacing are judged by eye.

**Real rock** (Ric, 2026-12-29: "when you are 15 ft camera behind a 6ft man it needs to be believable that he is climbing these walls").
Judge walls from there: a 6 ft figure on the wall, the camera 4.6 m behind. Drawn surfaces did not pass, so `face`, `broken`, `ledge` and `grit`
are scans of real cliffs, and `talus` and `gravel` of real ground, from [Poly Haven](https://polyhaven.com/textures/rock) (CC0: free to use, no credit needed). None is from Moab: they
keep their pattern and lose their color (`tools/scans.py`), and `land.js` tints them.

- They are on the whole map (`real` in `groundAt()`), tried at Indian Creek first. The Fishers' mudstone gets more ledges and rubble (`mud`), Arches is
  smoother and shallower (`worn1`). From further off they are toned down (`plain`), or the eye picks out the same hollow over and over.
- A scan is about 2 m wide, so it is laid in shifted patches (`cutAt()`), or it shows as tiles.
- Within 16 m the eye is followed down into its hollows (`cutAt()`), and in the finest rock near you the drawn depth goes down with it (`FINE_FS`), so a
  hand can lie in a hollow. Low and phones skip both (`DEEP`), and their cubes are 9 cm, so there a hand can be some centimetres off what is drawn.
- Varnish chips along the scan's own high and low places.
- Cracks and fallen slabs are cut out as true distances (`cut()`), with the edge rounded to what the cubes hold. Taken off as a
  steep step, edges were saw teeth and no crack was under 13 cm. The narrowest that can be cut is about 6 cm (12 on Low).
- **Thinner cracks are drawn, not cut** (`seam()` in `rock.js`, `crackAt()` in `land.js`), so a finger crack has its true width at any distance and on
  Low too. Each corner of the mesh carries how far it is from the middle of the nearest crack and how wide that crack is. A corner must keep its
  place even where the crack has closed, or the crack comes out in dashes. Indian Creek has a second, closer and thinner set of them.
- Where one layer meets the next, `level()` places the edge exactly; without it, any layer that tilts has a row of teeth for an edge.

**Holds** (`holds.js`; `land.holds(p, dir)`, a promise): what a climber can use near any point on any wall, for the animations to pick from. It covers
1.8 m across and 2.4 m up and says jug, edge, crimp, sloper, side or crack, where, how deep and how wide, and how far the wall leans. The top of the file
lists it all. It takes about a tenth of a second, in a worker of its own. Nothing calls it yet and nothing is marked on the map.

- Low and High get the same holds: it always works at the finest size.
- **It repeats land.js's rules for the scans** (`cutAt()`, `real1()`): change both or neither. Checked 2026-12-29 at walls in each kind of
  rock: jugs, edges, crimps and slopers sat within 1 cm of the drawn rock in the middle case; the sides of cracks were further off.
- The sizes that split a jug from an edge from a crimp, and a hand crack from a fist, are chosen, not measured from climbers.

**Arches** (`formed()` in `rock.js`; the list is `forms` in `map.json`, which `tools/stitch.py` keeps as it is): Delicate, Landscape, North
and South Window, Turret, both of Double, and Balanced Rock. Each is an outline traced by eye from photographs on Wikimedia Commons, with its
openings, thickness and partings, placed from [USGS aerial photographs](https://imagery.nationalmap.gov/arcgis/rest/services/USGSNAIPPlus/ImageServer)
and the survey. None of those photographs is in the project. Sizes: Delicate, Landscape and Double
([NPS](https://www.nps.gov/articles/arch-quick-facts.htm)), the Windows
([USGS Bulletin 1393](https://nps.gov/parkhistory/online_books/geology/publications/bul/1393/sec10c.htm)), Turret
([Wikipedia](https://en.wikipedia.org/wiki/Turret_Arch)), Balanced Rock ([Wikipedia](https://en.wikipedia.org/wiki/Balanced_Rock)).
**Read off pictures, not measured:** the fine outlines, the exact middles of the Windows, and where Double's small span stands. Other arches
are still solid fins.

Picked on the map, or pointed at from above, **Delicate Arch puts him on its top** (Ric, 2027-01-01: "You should be able to stand on delicate arch"), because it is marked `stand` in `map.json`. The other arches still put him on the ground below. `onTop()` in `editor.js`.

**Bare slickrock** (`slickAt()` in `rock.js`, and the same rule in `LIGHT_FS` in `land.js`: change both or neither): in Arches, ground that
slopes with no cliff above it is bare rock, with no loose stones and hardly a plant.

**Tears:** blocks are blended with every neighbour near an edge (`J.list`); with only the nearest, the mesh tore where three met. Two sizes
of rock still never meet exactly, so the back of a wall is painted as a dark crevice (`BACK` in `land.js`), not pale rock.
USGS also has heights every 1 m at the four spots checked on the west side (survey `UT_WestEast_B22`).

## The light

**The sun goes round** (Ric, 2026-12-29: "Can the sun change places can we get a day and night cycle?"). Daylight lasts two
hours and the dark half an hour (Ric, 2026-12-30: "day 2hrs night should be 30 min"; `DAY` and `NIGHT` in `editor.js`). The map opens at 4:54 pm with the sun 9 degrees up. The clock in the corner can be dragged to
any time, or stopped. `editor.js` works out where everything is; `land.js` only draws it.

- **The sun** goes over as it does at Moab's latitude in early October. It is the same day every time.
- **The night sky is the real one**, from How Speed Affects Time (Ric: "Can we use the sky I have for how speed effects time? Can you
  just make it more accurate to the area?"): its 9,096 stars and its Milky Way photograph, turned to that latitude, date and hour. The
  North Star stands 38.5 degrees up in the north; at 8 pm the middle of the Milky Way is low in the southwest. `tools/sky.py`
  makes `textures/stars.bin` and `textures/milkyway.webp` from that project. **The ESO/S. Brunier credit on the page has to stay** (CC BY 4.0).
- **Not real:** the moon is full every night, straight across from the sun, so there is light to see by. A real full moon would hide
  most of the Milky Way. There are no planets.
- `sky()` in `land.js` has four skies: day, evening, dusk and night. Keep them apart: mixing the day's blue with orange made grey.
- `uSun` is where the sun is, even under the ground. `uLit` is whatever casts the shadows. They swap over in `beam()` and in `draw()`,
  at the same height (-.03), when both are dark: **change both or neither.**
- Shadows are always being made again as the light moves. Near ones are redrawn one map at a time, a few times a second. The whole
  map's are made in 60 strips, one a frame, into a spare picture that is swapped in when full (`farShade`).

### Color and light by day

Ric (2026-12-30): "how do we make the map look more real ... are the colors on point?" Set against ten photographs of canyon overlooks on Wikimedia Commons, sunset held up and midday did not: the darkest
twentieth of the ground read 114 of 255 where the photographs read 3 to 31, and nearly all of it was one orange. So:

- **Shade is dark by day** (`high` in `lightUp()`): lit half as much as before, with cracks and undersides darker still. It fades out as the sun gets low, so the light of sunset and night is as it was. The high sun is brighter and whiter than it was, or the lit side came out too dim.
- **The ground is many colors** (`varied()`): tan sand, grey-brown crust and maroon clay in patches, pale and dark beds by height, and all of it a little less strong. Half as much at Arches, which really is orange.
  Loose stones have it too. The patches are made up, not surveyed.
- The near rock's extra sky light fades out by 900 m. It used to stop where the near rock stops, and with darker shade that showed as a straight line across the far slope.

### The distant ground

Ric (2026-12-30): "Do the distant ground". Real bushes and small stones are drawn to 420 m, trees and boulders to about 2 km, and a canyon floor past that was smooth sand. Drawing more of them would cost too much, so
`farGround()` in `land.js` paints them: blackbrush, junipers, loose blocks and their shadows, and broken ledges by height.

- **A painted bush, tree or block is a real one, in its own place** (Ric, 2027-01-01: "keep all the green in the same place even at long distances"). `lot()` works out place, size and kind by the same
  chance numbers as `scatter()` in `rock.js`: **change one and change the other.** Each is painted in at the distance where that same one fades out (`THING_VS`). Before, they were made up, one to a square, and stood in rows.
  They stand up toward you, and aren't flat discs, or they vanish at a low angle. Not exact: rubble under a cliff is thinner painted than real, since the shader can't look for the cliff above.
- To check: `land.grown = 0.02` paints everything, `2.5` draws everything for real. The two pictures should match. On 2027-01-01 their average colors were within 2 of 255 in both views measured.
- Anything smaller than a dot of the screen goes to its average color, or the far country sparkles as you move. Measured turning by a third of a dot at a time: 1.8 of 255 before, 1.9 with it.
- Ledges of one height and one width read as the lines on a contour map. Wandering lines read as worms. So each breaks into blocks some 8 m long, higher or lower, thick or thin, some missing.

### Clouds

Ric (2026-12-30): "Do the clouds". Fair-weather heaps, their flat undersides 4,300 m above the sea, drifting on a light wind (`CLOUD` and `CLOUD_FS` in `land.js`).

- **One map, `heap()`, says where they are**, and the sky, the shadows and the stars all read it. So a shadow lies under its cloud and stars don't shine through one. Change it in one place, never a copy.
- Shadows go through `shade()`, so the land, stones, plants and him all darken together. They are fainter by a low sun, which would drag them over the whole sunset.
- **Above 3,500 m they fade, sky and shadows both, and are gone by 4,200**: they are only drawn from below, and the game opens at 9,500 m, looking down on a clear map.
- They are drawn on their own at half the screen's width and height (with half the steps on Low), smoothed, and laid on the sky. A third of the size looked blocky. At full size they took 6 ms of a frame.
- They are made up: no weather is fetched.

### The camera

Ric (2026-12-30): "Do the camera effects". Two of them, in `LENS_FS`, `look()` and `lay()` in `land.js`.

- **Glow:** the finished frame is copied, what is very bright in it (the sun, the moon, lit cloud edges) is spread through six smaller and smaller pictures, and laid back over the frame. `land.glow` is how strong it is. Sunlit rock is below the threshold on purpose: a glow on everything looks like fog.
- **The eye:** those small pictures also say how bright the view is, the middle counting most, and `uExpose` in `tone()` opens or closes to suit: about half a second to close, a second to open.
- **It rests at the brightness each hour was given.** `USUAL` holds how bright open views measured by the height of the sun, so noon, sunset and night look as they were tuned, and only a view darker or brighter than its hour moves the eye. It never goes below 0.80 or above 1.45. If the daylight or the night is retuned, measure `land.lens.sees` in a few open views and set `USUAL` again.
- The brightness is read back a frame or two late, so the page never waits for the graphics card.
- `land.lens.on = false` turns both off, as they are on a phone and on Lowest, Low and Medium, where they took 3 ms of a 17 ms frame (1.3 ms on High, both at 1920 by 1080).

### Dust and sounds

Ric (2026-12-30): "Do dust and sounds". `dust.js` watches him and `sound.js` plays; `senses()` in `editor.js` joins them. Neither changes anything about how he moves: they only read `body`.

- **One list of events makes both**, so what is heard is what is seen: a step is a foot in `feet.js` going from not held to held; a landing, a jump and a blow while tumbling come from his speed. Sliding makes a trail and a scuffing sound.
- **The ground decides** (`land.looseAt()`): loose dirt gives dust and a crunch, bare rock a dull tap and hardly any dust. It follows the painting rules in `groundAt()` closely enough; change them together.
- **Dirt flies when a foot digs in, not when it lands.** Ric (2026-12-30): "most the time when running not too much dust actually gets thrown because we land and push unless we are using our toes". So a steady run, however fast, raises a wisp and a few grains. `dig` (0 to 1) is how hard a foot has to push the ground sideways: his change of speed, and his weight on a slope. Nothing below `SLIPS[0]` metres a second each second, everything by `SLIPS[1]`. Setting off, stopping, cutting a turn and running uphill dig in, and the dirt goes the other way: back, forward, outward, downhill.
- **Two things fly.** Grit is grains of 2 to 7 mm that arc, hop at most twice and lie still. Dust is low, wide puffs along the way it was thrown; after a hard landing the finest hangs about for up to 7 seconds. Never more than 320 of both.
- Both take the color of the dirt there (`land.tintAt()`, the same patches as `varied()`; change them together), and the light or shadow of where they are, and dust drifts with `body.wind`.
- The amounts were set by eye, not measured from film.
- **Every sound is made in the page from noise** once it is first clicked or a key is pressed; browsers allow none before that. Ric (2026-12-30): "Sounds get from eleven labs", so these are the stand-ins: `FILES` in `sound.js` lists recordings in `sounds/` by name. One listed as `dirt`, `rock` or `thud` (blows), or `breeze`, `rush` or `scuff` (loops), takes the place of the made one; if its file doesn't come, the made one plays. Any other name plays with `sound.play(name, loud)`. `FILES` is empty until there are recordings.
- The wind is a light breeze with gusts on the ground, stronger high up, and a roar in freefall, by the speed of the air past him. Everything goes dull as he blacks out.
- **Sound: on / off** is a button, remembered as `untitled.sound`. It rests while the page is out of sight.
- The jump plane has no engine sound.
- **Recordings from ElevenLabs** (Ric, 2026-12-30: "Sounds get from eleven labs"). `tools/sounds.mjs` holds the words for all of them, and `make` turns them into `sounds/` and `sounds/made.js`; it reads the key from `ELEVENLABS_API_KEY` and never keeps it. 38 takes, about 3,600 credits. **None is made yet**: until then steps, falls and wind are the noise-made ones
  and the parachute is silent. `cues.js` says when each parachute sound comes: the throw, the crack of it opening, the cloth in the wind, a fold, a flare, and each thing that goes wrong.
- `node untitled/tools/dust-test.mjs` checks the events and that every made sound is clean.

## Speed

**Settings** (Ric, 2027-01-01: "I want to be able to play this game on a bad pc as well as a great one"). Five levels, in `QUALITY` in `land.js`; the panel at the top right picks one, and the page comes back
where you were. Until someone picks, `guess()` in `editor.js` goes by the graphics card's name. **The land is the same on all of them**: only how finely it is drawn changes, and what he stands on never does.
**Low has to hold 60 frames a second** (Ric, 2026-12-29: "we are aiming for on low 60fps"), which is 16.7 ms a frame.

On a Radeon RX 5500 XT at 1920 by 1080, 2027-01-01, the card's own timer, standing still, in ms:

| | Castleton | foot of the Titan | Indian Creek |
|---|---|---|---|
| Lowest (at full size; it really draws 3/4 as many dots each way) | 6 | 9 | 9 |
| Low | 11 | 15 | 13 |
| Medium | 12 | 19 | 16 |
| High | 15 | 22 | 21 |
| Ultra | 23 | 33 | 32 |
| High before this | 18 | 30 | 28 |

Only High was timed again after the painted bushes were changed (it took 1.5 to 2.5 ms more), and "High before this" is this build with the card's own edge smoothing, which earlier runs put level with the old one.
**By the clock, frames come slower than the timer says**: 13, 19 and 16 ms on Low, and 16 and 26 on High at the first two (not taken at the third; the version before: 21, 43, 39), in a hidden browser pane. Nobody has timed it in a window in front.

- **Edges are smoothed over the finished picture** (`SOFT_FS`), on all but Lowest and Ultra. The card's own way (`antialias`) took up to half as long again: the rock is millions of small triangles. This takes 0.1 to 0.8 ms.
- **Keep the card busy while timing** (several frames queued at once). With a pause between frames it slows itself down, and the same frame read 10.7 or 19.2 ms.
- It draws fewer dots when it can't keep up (`late`, `early`, `floor`), and says so once if it still can't.
- `mid` is how far the 2.75 m rock reaches. It is what a far tower's outline is made of: shorter on Lowest, Castleton had another shape.

Measure with `EXT_disjoint_timer_query_webgl2`, not by reading a pixel back: that alone took 9 ms here, so the figures
written down before this were too high. Another tab showing the map also spoils a live frame count.

Time going costs about 0.3 ms a frame on Low, and about 2 ms on the frames that redraw a near shadow (2026-12-29).

**Faster again, the same picture** (Ric, 2026-12-29: "make it so the map runs way faster without loosing quality"). Old and new shaders were run turn about, frame by frame, on the
same rock: Low takes about 45% less of the card's time, High 12 to 34% less. The two pictures differ by under 0.05 of 255 on average. The table above is from before this.
What did it, so it is not undone:

- **Shaders are made while the map downloads (`openLand()`), handed over one at a time, and none is asked after until all are.** Asked after one by one, they
  held the page still for over a minute on a first visit. Handed over all at once, they kept the card's queue shut for about ten seconds, and the browser with it (Ric,
  2026-12-30: "sometimes my browser frezes at 54%"); now the longest hold is about a second. Making them all, on a first visit or after any change to a shader, takes about
  33 seconds on this PC (22 on Low, longer if the PC is busy), on a later visit about 3; the map no longer waits for the longest (`QUICK`, below). Of the loading number, 45 is the files, 45 the shaders and 10 him and his canopies.
- **The map opens before its four big shaders are made** (Ric, 2026-12-30: "anyway to make the loading and lag better?"). Those that paint the ground take the card over half a minute the first time. So each has a short
  stand-in (`QUICK` in `land.js`: the same colors, light and shadows, without varnish, scans or cracks), and all four change to the full ones at once when they are made. On a first visit the map opened after 7 s and the
  full ones came at 40; with the computer very busy, 30 and 66. On a later visit the full ones are there from the start (about 4 s in all). Change the ground's colors in `groundAt()` and change them in `QUICK` too.
  The short ones must be looked over (`checked()`) before the full ones replace them, or every second visit fails to load.
- **He and his canopies are made, and drawn once, behind the loading screen** (Ric, 2026-12-31: "make it load the person and the chute in the loading screen so it stops freezing when i jump of go to person mode for the
  first time"). On a first visit, going to person mode held the page still for 19.5 s and the first canopy for 13.8. Two causes, two mends:
  - His points were sent to the card with plain whole numbers in them, and Windows makes the whole shader again for that, at the first drawing (28.7 s alone; 1.9 without). So in `bodyMesh()` every number is sent
    as a share of its greatest, and the shader multiplies it back. Don't add a whole number sent any other way.
  - The rest (2 to 3 s each for him and a canopy) is the card finishing a shader when it is first drawn with. `ready()` in `editor.js` makes all twelve canopies (four openings each of the BASE wing, the
    skydiving main and the reserve) and draws a second body once with each. Anything new he wears or flies belongs in there.
  After it, a made-from-nothing first visit had no stop over 0.15 s at walking, jumping or throwing. The map opens about 11 s later on a first visit, and at about 8 s, not 4, on a later one.
- `flatN()` reads one dot holding all four corners, not four dots. `slabAt()` reads four blocks at a time and is written out, not looped.
- **Slopes (`dFdx`) are worked out once at the top of `groundAt()` and handed down.** Inside an `if`, Windows may run both sides of it, so nothing is saved.
  `skin()`, `over()`, `crackAt()` and `raise()` take `dx, dy`: pass them, never work them out inside.
- Where the scans cover a pixel wholly (`real` is 1), what they would cover is not painted first.
- Stones are kept in three lots by size, and small ones drawn plainer (`SMALL`); near patches behind you are skipped.

`rock.js` takes about 12% less time again since 2026-12-30: far from the surface it goes up a column sixteen steps at a time. Not bit for bit this time: 6 of 24 test tiles moved, by at most 0.3 mm. A rock worker whose
file doesn't come is started again (`hire()`); before, what it had been given never came.

**Blender spoils all of this.** With four Blender jobs running, they had about 80% of the card: the page needed 4 ms a frame, and its frames still came 35 ms apart, with stops of up to 2 seconds. Close it before judging lag.

Tried and no use: drawing depth first, so nothing hidden is painted (hardly anything is); remembering the blocks in `rock.js`.

**Smoother, and sharp sooner** (Ric, 2026-12-30: "everything takes a bit to load and its a bit laggy how do we make it run smoother?"). The page needed only 3 to 4 ms a
frame, but its frames came late because nine workers crowded it out. Measured on High, on a 12-thread computer that Blender was also using:
frames over 25 ms while flying went from 17 to 33% down to 2 to 5%, and what is in view was all there in about 7 seconds, not 12. What did it:

- **Five workers while you move or look round, nine once you are still** (`FEW`, in `land.js`). Five built 95% as much as nine did.
- **What is in view is made first**, plants and stones too, and the 72 finest tiles after the rock in view. None of the 72 can be shown until all are made,
  and made first they held everything else up for three seconds.
- No finest tiles are asked for above 36 m a second. It used to count metres a frame, so the answer changed with the screen.
- `rock.js` gives the same numbers, bit for bit, in about 15% less time for rock and 45% less for plants: `solid()` keeps its last two planes, and `scatter()`
  looks for a cliff above only where the ground is steep enough to be one.

Measure with nothing else running, and never pace a test with messages from a worker: the rock workers' own then waited up to 14 seconds to be read. The
game's own loop reads them in under a millisecond. Measured again without that, on a quiet computer: 11.9 seconds before, 6.1 now.

**Rock dissolves from one level of detail to the next** (Ric, 2026-12-30: "when your base jumping you dont want the walls changing shape as your flying past
them"). It used to swap in one frame. Now both are drawn for 0.4 seconds (`FADE`), each through its own share of a pattern of dots in the stencil (`dotted()`,
`share()`, `mask()`), and the two shares fit together exactly, so nothing shows through. No rock shader knows of it.

- `nodes` remembers which squares are split into finer ones, and since when. A square just come into view does not dissolve: there is nothing to dissolve from.
- A square splits at one distance and joins again 6% farther off, or hovering at the edge it would change back and forth.
- The box of 4 cm rock dissolves too, and waits while rock that touches it is dissolving: a pixel can only be shared out once. New plants and stones fade in.
- Switching the level of everything in view changed 3.7% of the picture in one frame before, and 0.4 to 1.7% now. With some 60 squares dissolving at once the
  card needs about 10% longer on High and 33% on Low (12.2 to 16.2 ms at 1920 by 1080, with Blender on the card too).
- Not done: shadows still change in steps, and a plant or stone still swaps to a plainer shape at once.

**A run and a jump, tested**: 60 m at a run and a fall of about 160 m, on High, at two cliffs. The frames kept up, but rock within 25 m was still unfinished in 25 to 31% of the
frames on the way down. Nothing builds the wall ahead of a jump yet.

**A correction.** This file used to say Low ran at only 44 frames a second on the Castle Valley mesa. That was measured in the app's
browser pane, which tops out at about 77 drawing nothing at all; the card needs about 10 ms there. Don't trust frame counts from the pane.

Far patches of plants and stones are joined and drawn as one (`JOIN`, `join()`): about 620 draws a frame there in place of 1,450.

### The world keeps its shape

Ric (2027-01-01): "I want it so the world itself doesn't change the map doesn't change the edges don't change. But the textures get better", and "More like people's eyes".

- **Each size of rock slides into the next** (`slides()` in `rock.js`, `aM` in `ROCK_VS`). Every point knows the way to the coarser rock's surface and how that is lit. By the distance where the coarser one takes over it has
  gone all the way there, so there is nothing left to jump. Off by, for 99 of 100 points, in metres, before and after: 5.5 m rock 4.88 and 0.002, 2.75 m 3.19 and 1.29, 1.4 m 1.52 and 0.65, 0.17 m 0.16 and 0.06.
  What is left is where the fine rock has a feature the coarse one hasn't.
- Rock that comes late starts in the coarse shape and eases into its own over 0.9 s (`SETTLE`).
- The stand-in ground shader (`QUICK`) was paler than the full one; its colors now match within about 7% at Castleton (12% at worst, far up a wall).
- Not shown by pictures: comparing frames while moving in came out too noisy to say how much smoother it looks.

### Loading

Ric (2027-01-01): "Can you add in a bar? And can you look into the best way to do a loading screen". Sources are in `RESEARCH.md`.

- **After any jump of more than 250 m a curtain stays shut** (`curtain()` in `editor.js`, `land.hold`) until everything in view is made, the full shaders are in and the shadows have caught up: 5 to 9 s on this PC. On a first
  visit, or after a change to a shader, it also waits for the card, which can take a minute. It opens by itself after 30 s if only rock is missing, and after two minutes whatever happens.
- The bar counts real work and never goes back. Over it is the place's name, under it a tip.
- A script that never comes makes the page load again once, and then say so. It used to stand at 90% for good.

**A phone** (`phone` in `land.js`, `coarse` in `editor.js`; Ric: "it lags on phone a bit") draws less even on High: no edge smoothing, at
most 1.75 dots to a point, the ground's fine sizes nearer, 9 cm cubes in place of 4, simpler plants and stones sooner, and near shadows
redrawn less often. It gives up sharpness below about 42 frames a second. Against the version before, at a phone's size but **on the PC's
card**: 23 to 30% less time a frame, sun moving, and 31 to 51% fewer triangles. Those times were taken by reading a pixel back, so only the
comparison means anything. Nobody has timed it on a real phone yet.

**After changing any script, raise every `?v=` in `index.html`** (the workers take the same number): browsers kept old copies, and Ric was looking at a version hours old.
The number does not keep an old *page* from getting new scripts, because GitHub Pages ignores it. On 2027-01-01 that stopped the game on Ric's phone (`$("bar")` was null). When loading
fails, `outdated()` in `editor.js` fetches the page afresh and, if its version is another one, loads it again once.

## The person in it

Ric, 2026-12-30: "can you add in a person? like get ready for that?" **F, or the Walk button**, puts someone on the ground in the middle of the view, at the
nearest place that can be stood on; F again flies from there. W A S D walks (1.4 m/s), Shift runs (5.4, a five minute mile), Space jumps, the wheel moves the camera. On a phone the
stick walks, and runs pushed all the way.

**He is the real guy** (`PERSON.md`) since 2026-12-30, in a lighter version; before that a stand-in made of plain shapes was. Ric, the same day, on what to put in: "i think climbing is the only thing i want
you to hold off on", and "climbing is being build by another llm". So the freefall and parachute made in Blender and a walk and run recorded from real people (`PERSON.md`) are played here, and **there is no climbing**: walls still stop him. The place for it is
a new `doing` in `body.js` beside `sky` and `chute`, with its poses from `guy.at("climb", ...)`: add its name to the list of moves in `tools/light.py` (and see how `tools/togame.py` packs them), run both, and it is in `moves.bin`. `guy.leg()` puts a foot on an exact point; hands need the same.

- **The walk and run go by the distance covered**, never the clock, or his feet slide. Slower than those, his steps get shorter and fewer (`gait()` in `person.js`), and between about
  1.9 and 2.5 m/s he breaks into a run: nobody does half of each.
- **A foot that lands stays where it landed** (`feet.js`). Ric, 2026-12-30: "pay attention to his feet and animations on the ground please i want it to seem lie an actual human". The hand-made moves were exact
  only at their own speed on flat ground; starting, stopping, turning and on hills his feet slid, at up to 2 m/s. Now the move says when a foot is down and how it rolls, and the foot is held at one spot
  and heading in the world until the move lifts it. In the air it goes from where it was to where it will land. Standing, a foot left somewhere awkward takes a small step of its own, so he stops and
  turns with real steps. The hips come down for a foot that can't reach. His soles sit on the ground, never in it.
- **He has weight** (`STARTS`, `STOPS`, `CORNERS` and `SPINS` in `body.js`): he takes about half a second to walking pace and a second to a full run. Running, he leans into it and sinks as he drives off, and sits back into his knees to stop (as measured from recordings of runners). At a walk he
  hardly tips, and nothing on his feet ever swings past and comes back: `body_`'s springs stay at a damping of about 1 (Ric, 2026-12-30, of the walk: "he leans forward and sways back i need it to be realistic not arcadey or swingiy"). He brakes before turning right round, curves
  through turns leaning in, looks where he is about to go, and steps shorter on a hill. Set by feel, a bit quicker than people really are so he does as he is told, and Ric's to change.
- **Standing, the jump, landing and getting up are worked out in `body.js`**, not made in Blender: joints bent by hand from the poses there are. He shifts from leg to leg and looks about; dips and swings his arms before a jump; leaps with one leg out in front on the run; gathers his legs under him to get up. Animations made for them would be better.
- **Flight is a simulation** (Ric, 2026-12-30: "i want tit all backed by real numbers and real data and how parachutes really work"). The evidence ledger, numerical assumptions, limitations and generated-asset inventory are in [`FLIGHT.md`](FLIGHT.md). `flight.js` sums forces and moments on twelve surfaces from the posed skeleton and integrates angular momentum. The live editor enables this model; `Air.falls`/`flips` remain a comparison path for older tests.
- **Freefall**, the same for BASE and skydiving: the keys are Ric's (2026-12-30: "a is rotate to the left d is rotate to the right ... Q is roll to the left and e is roll to the right. Rolls are like straightening your arm"; 2027-01-01: "If you want to move your chest forward in rotation you hold w. S is backwards"). A/D turn him and the view goes round with him (`twist` and `me.turned` in `body.js`), **W and S turn him over** (`leansTo()` in `body.js`): off an edge with no W he falls upright and stays so; a tap of W and he leans on to his front; held, he front flips and goes on flipping. Let go, he carries on to the next place he can lie. S is the same backward: his back, then backflips, or a gainer when held as he jumps. From the plane, or after a cutaway, he starts on his front. Q/E roll him about his length, one arm punched across and then the other (PERSON.md, "Rolling"), X is a seated posture, and he still turns to where the mouse looks. **Shift held tracks**, and looking steeply down with it is a dive; with S he backs up. It counts only if pressed in the air, because he may have run off the edge with it down. **Caps Lock held tucks**, and flips and rolls go faster (not Ctrl: Ctrl+W closes the tab). A Mac reports Caps Lock as on or off and not as held, so there it may be one press to tuck and one to open out; not tried. On a phone the stick is W, S, A and D, **Track** is Shift (stick all the way forward with it dives) and Down tucks (`PadTrack`, `PadDown`). Limb positions affect the physics; letting go cannot instantly reset a spin. He balances himself (`pilot` in `flight.js`, `means()` in `body.js`): without it the forces alone tumbled him and looking didn't turn him. `body-test.mjs live` tests this path, `steer` the older one. This is not a reproduction of the cited research simulator's validated performance.
- **E on the ground is for his pilot chute** (Pilot, Grab or Stow on a phone). Ric, 2026-12-30: "i think e will be interact and youll be able to pick up your pilot and hold it". Lying out after a hop, he pulls it in by its line and has it in his right hand; in his hand, E puts it back in its pouch; packed, E takes it out to hold. Space then throws it from his hand, about 0.2 s sooner than from the pouch. In his hand it opens nothing. E used to jump as well as Space and no longer does; in freefall it still rolls him. `me.grab` and `me.pilot` in `body.js`; how it is made is in `RIG.md`, "Picked up and held".
- **Space throws the pilot chute, which pulls the canopy out, any time he is in the air** (on touch screens the button that said Jump, which then says Deploy, and after that whatever it will do next: `does()` in `editor.js`; C still works too, except on the skydiving rig, where it cuts the main away: `SKYRIG.md`). Ric, 2026-12-30: "Make it so you can always deploy the parachute when falling." So from any height and out of a tumble; asked for too soon, it is remembered. The pilot chute needs air to pull the canopy out: thrown in a hop it only trails on its line with the pack shut, and opens later if he falls fast enough (`RIG.md`, "It needs air"). It can't be thrown when he is knocked out or dead, or when it is already out, where Space reaches for a stuck pilot chute or cuts a line instead. Thrown too low it opens too late to save him. There are four normal openings and nine things that can go wrong (`faults.js`, `RIG.md`); the hand/body and canopy tracks now come from the same source GLB. Deployment still uses the existing Blender clip plus an approximate inflation force curve, not a cloth/flow solver. Malfunction probabilities remain game estimates (`RIG.md`).
- **Static line and rollover** (Ric, 2026-12-31): near the edge of something high, L ties a line that opens his parachute as he falls, and R lets the parachute down over the edge first, for Space to somersault over. Each has a button that shows when he could. In the plane L hooks up too. On the skydiving rig R unhooks the line by which a cut-away main pulls the reserve. `RIG.md`, "Static lines and rollovers", and `SKYRIG.md`.
- **Canopy / O** starts in an already inflated wing above the current view. A/D pull toggles, both flare; Shift+A/D pull front risers. The hand reaches the riser and its front suspension moves. On touch screens the stick operates the toggles. Until he has his toggles A/D pull the back risers. No harness controls yet.
- **The wing flies relative to air** (`air.js`): 85 kg assumed mass and a 240 ft² mesh, with explicit density, lift, profile/induced drag and estimated brake/riser response. Lift stays perpendicular to airflow. The wing banks before turning, and a flare trades speed for a brief reduction in sink. Exact coefficients remain estimates.
- **Hit something under a good canopy and it stays with him** (Ric, 2027-01-01: "the chute disappears"). It folds up and streams out above him as he tumbles, then lies where he comes down, on a cliff too steep to lie on as well. It does not slow his fall, and how much it should is not researched. On the BASE rig there is nothing left to throw; on the skydiving rig C cuts it away and the reserve can open. Knocked out in the air, he can pull again once he comes round. `comesDown()` in `body.js`.
- **He takes his toggles by himself, unless you are steering** (Ric, 2027-01-01). Nobody steering as it opens, he takes them as soon as the wing is full. With A or D held he goes to the back risers instead, and takes the toggles about a second after you let go; E, or the button, takes them sooner. With two canopies out he waits for E, and in line twists until they are out. `body.takes` turns this on, beside `body.unstows`. Until then the stowed brakes hold the tail part way down (`SET` in `body.js`: deep on the BASE rig, shallow on the skydiving rig), he flies slower, and A and D pull the **back risers**: a quicker, flatter turn, more so while the brakes are set. S pulls both 4 inches, which only slows him; A and D together go on to 6 and stall it (`REAR` in `air.js`; a stick pulled down stops at 4). His hand opens, leaves the toggle, turns palm in and closes round the riser, above the stowed toggle, before it can pull (`grabs`, `HOLDS_ON` in `body.js`), and his body leans into it. He pulls both down past that to let them off, and then they are his: let up, it surges ahead; held down, it doesn't. `body.unstows` turns this on, and `editor.js` sets it; without it (most tests) they come off by themselves.
- **One toggle all the way dives** (the same day): S with A or D, or the stick down and to one side, half way between. The stick straight to the side is only an ordinary turn (`stick` in `air.js`). One full turn takes about 4.5 s, and held on it winds in: on the skydiving main he ends 13 degrees from level, coming down at 13.6 m/s; on the bigger BASE wing 24, at 8.8. Let up, he is fastest as he swings back under it (`RESEARCH.md`, 4.4). A or D alone is still an ordinary turn.
- **Flare, let up, flare again** (the same day, and again after a proper study): let up it dives; flared again at once it hardly flares and he drops; a few seconds later it does flare. Any flare held right down stalls, the BASE wing in about 3 s and the skydiving main in about 5. No rule of its own, and it matches a filmed one (`RESEARCH.md`, 4.3). `SPIRAL` and `STALL` in `air.js`; `body-test.mjs toggles` covers all of these.
- **It stalls** (Ric, 2026-12-31: "look into stalling and what it loks like and what happens to the canopy and the flight and add it into the game too please"). Hold both toggles right down for about three seconds (five on the skydiving main) and it gets too slow to fly: its tail dents and its ends sweep back, then it lets go, he swings out in front, the wing drops up to 45 degrees behind him, and within a second its ends have swung round behind and nearly meet (`RESEARCH.md`, 4.5), coming down at nearly 10 m/s with the pilot chute overhead or in front. Let up slowly it fills and flies; let up all at once it dives about 35 degrees ahead and loses some 25 m; one side first, it spins toward the side still held and after about a turn and a half winds his lines into twists. Deep brakes short of right down never stall, and one toggle alone from full flight only turns him. `STALL` in `air.js`, `shape()` in `sail.js`; what is sourced is in `FLIGHT.md`. `body-test.mjs stall` checks it.
- **The canopy** (Ric, 2026-12-31: "lets make the parachute itself better and more realistic please") is a clean mesh from `tools/wing.py`, not Blender's thinned one: seven cells standing open to the wind as pairs of dark, taped mouths, cloth swelling between the ribs, stabilisers, and every line. It goes through Blender's opening stages, so how it opens is unchanged. `BODY_FS` works out panels, seams, vents, tape, ripstop, wear and sunlight coming through from where each point is on the wing, so edges stay sharp at any distance. No pictures, so nothing more to download. **Full of air the cloth is still** (Ric: "dont real canopies have no wind ripples?"): only the last of the tail and the loose end panels flutter, and all of it while opening, stalling or folding. Lines are flat strips turned to the eye and never thinner than about a pixel, so they don't break into dots. The pilot chute has taped gores and a skirt of net you can see the sky through.
- **The person hangs on taut lines** (Ric, 2026-12-31): he leans with the wing in a turn, and only rocks back and forth and twists a little by himself (`FLIGHT.md`, "Suspended body"). This is a reduced suspended-body model, not the research poster's full nine-DOF solver. His hands stay at the toggles/risers, and fabric, suspension lines and pilot chute each move separately. The canopy's cloth is a small live simulation (`sail.js`; `RIG.md`, "The cloth"), not one of the air.
- **Wind and density**: no wind moves him, in freefall or under the canopy, and there is no rough air (Ric, 2026-12-30: "It shouldn't have the wind effects"). `air.js` can still do both; the game leaves them off. Map elevation feeds NASA's standard-atmosphere fit.
- **Line twists** (Ric, 2027-01-01) come from packing, from throwing while he is turning (about half the time with A or D held: `WHIRL` in `faults.js`), and from pulling one toggle all the way and at once the other (two turns: `REVERSES` in `air.js`). Turning one way only never does it. One half of the wing stalls by itself only out of a stall of both.
- **After landing he packs it himself** (Ric, 2026-12-31: "make it so you have to walk up to the chute after you land and hold e to put it up there should be an animation of him packing it. realistically."). The canopy settles over six seconds and then lies there. Walk to it, press E once (Pack on a phone) and pack it with your own hand: thirteen steps for the skydiving main, twelve for its reserve, eleven for the BASE rig. Walk away and it stays as far as you had got. Some mistakes are what the next opening does (`PACKING.md`).
- **On the ground the canopy lies over the stones** (`drape.js`; Ric, 2026-12-31: "The chute should lay over the rocks."). Heights are looked up on a 25 cm grid round it, some each frame, and the cloth hangs from the tops like a tent; its lines rise with it. `land.js` reads them as `uDrop`, in picture place 20: only the vertex shader uses it, so it is not one of the 16. How steep it hangs is judged. Bushes, and stones under 20 cm, are not in it. `tools/drape-test.mjs`.
- **Until it is packed he pulls it around by its lines** (`haul.js`). Ric, 2026-12-31: "You should be able to pull the parachute around. It just can snag on stuff and rip or pull you back if you have momentum." It gathers up and trails behind him, and slows him a little: a run is about 4 m/s instead of 5.4.
  - **It catches** on bushes and stones, more the faster it goes, and hardly ever on bare ground. Walking, he is stopped and leans into his harness. Running, it jerks him back, and a strong enough catch puts him on his back; that hurts him little.
  - **It comes off** if he walks back to it (whole), or if he keeps pulling, which can rip it. A hard pull rips it more, up to four rips, 1.1 m long at most each side of the middle.
  - **A rip stays**, packed and flown again, until he is put down somewhere new or takes the plane. It flies worse for it (Ric, 2027-01-01): faster down, a poorer glide, slower ahead, and a turn toward the rip. How much comes from parafoils flown with slits cut in them: one across the wing costs far more than one along it, and more the nearer the front (`costs()` in `cutaway.js`; `RESEARCH.md`, 4.6). What it caught on makes the kind of rip, and a big one tears on as it opens, or in a dive, until the parachute comes apart (`grows()`); `flaps()` in `sail.js` is the loose cloth, and `land.js` cuts the same shapes out of the wing: change them together. Whether he can mend it is Ric's to say.
  - He can jump and go down a ledge with it, but a drop of more than about 2.4 m stops him. C (Cut away on a phone) lets go of it; it stays where it is and Space throws nothing until he has come back and packed it. This replaces lines that simply held him in place, from earlier the same day. Being put down somewhere new from the map, or leaving in the plane, still gives him a packed one.
  - How easily it catches and how much each catch holds were set by feel, not measured.
- A hard landing hands him to the ragdoll, and his canopy still lies there. A wall in the air does too, but then the game takes the canopy away and gives him a fresh pack. These remain game rules, not real procedures.

### Him, from Blender to here

- `tools/light.py` runs in Blender on the parachute's `opening.blend` and writes him, the shut pack and the open one with fewer triangles (58,000, 40,000 and 40,000), and every bone in every move. `tools/togame.py` packs
  that into `person/`: `guy.bin` 1.9 MB, `moves.bin` 0.2 MB, eleven pictures, 1.2 MB, and `open_<way>.bin` from the `opening_<way>.glb` files. How to run each is at its top. **Rebuild after any source changes.** `togame.py . . <rig-folder> untitled/person openings` updates the four canopy files and five body clips (`caught` is only how he moves) together, preserving the recorded walk/run; matching source hashes prevent mixing old/new halves (`FLIGHT.md`). `togame.py` leaves the recorded walk and run from `tools/mocap.py` in `moves.bin` (`handmade` puts the old ones back).
- His clothes bend with his bones here, and ripple in the wind by how fast it is (in `BODY_VS`, worked out live). The folds and swing simulated in Blender are not in the game.
- `land.js` draws him with one shader for him, pack and canopy (`BODY_VS`). All 16 places for pictures are full, so his are put where the close-up rock's go while he is drawn, and theirs put back.
  He has his own light (`bodyLight()`): softer on skin, a shine on hair and leather, and less red thrown up from the ground. About one pants triangle in seven was turned inside out by thinning him, which showed as black rips, so clothes are lit by their smooth direction. A small notch at the knee seam is still there.

### How the world and his body behave

- **`land.depth(x, y, z)` is how the world is felt**: how many metres into rock a point is. It uses the same sums as the drawn rock, so he stands on what you see,
  overhangs and arches included. Its 8.6 cm grid leaves out detail finer than that.
- **Boulders, stones and juniper trunks are solid** (Ric, 2026-12-30). A stone is felt by the flat cuts it was made with (`cuts` in `things.js`), typically within 1.3 cm of what is
  drawn and 11 cm at a worn corner; a trunk as a row of round lengths (`trunks`). Stones under 20 cm he just treads on. Bushes slow him to about half; leaves and grass do nothing.
  The flying camera is kept out of stones and trunks too (`land.clear()`). Checked 2026-12-30: 64 runs at eight boulders of 1 to 8 m, from every side, never put his body inside one.
- `body.js` holds the walking, jumping, falling and the camera, with no graphics. Past 5.5 m/s downward (a drop of about 1.5 m) `ragdoll.js` has him, unless there is room to skydive; when he has stopped he gets up (`gathers()`, about 2.3 s, slower if he is hurt): off his front by hands and knees and then one foot; off his back by sitting up onto one hip and that hand, over onto its knee, and up off the other foot. If he lands on his feet and is balanced he only straightens up.
- **How he goes down** (Ric, 2026-12-31: "look at more actual falls and get ups some of these are not realistic at all") is `think()` in `ragdoll.js`. Going too fast for his legs his hands go out, and he skids. He tucks and rolls only when he is really turning over (`TURNING`); only sliding, he lets the ground have his legs, or they stay up in the air. Falling back he keeps his chin in. On his side one leg lies on the other. `FRICTION` is .62: he skids a few metres on the flat and still tumbles down a 33 degree slope.
- **Broken bones are begun, and switched off** (Ric, 2026-12-30: "there shoud be times if the force is high enough to go farther but it breaks those things", then "im going to add in broken bones.. i just need it to be
  realistic so i didnt want to do it yet"). Don't switch them on until he says: `breaks` in `body.js` does it. `BREAKS` in `ragdoll.js` says what each limb takes, mostly judged. Switched on, over 16 falls on to flat rock none break anything
  up to 4 m, 4 do at 6 m, all at 8 m, nearly always a shin; a ledge that catches a foot at 20 m/s breaks it; the game says which, and he limps and can't run or jump until put down somewhere new. Not done: broken arms do nothing after the fall, nothing heals.
- **Falls kill, or knock him out, and for now never break a bone.** Ric, 2026-12-30: "falls are realistic in the death. but not broken bones. also heads being knocked out will be
  important." It goes by how hard his head and trunk are really hit (`KILLS` in `body.js`), so the landing matters, not only the height. On to flat rock, 16 falls from each height: at 4 m
  4 knocked out; 6 m, 11; 8 m, 15; 10 m, 6 dead; 12 m, 4 dead; 14 m, 15 dead; 16 m and up, all. The aim was half dead at four or five storeys, the figure usually given for people (from general knowledge, not looked up).
  He is out for 5 to 16 s by the size of the knock, then unsteady, and can't run or jump for 12 s. Those times are suggestions.
- **The screen goes black by how hard his head is hit** (Ric, 2026-12-30: "it should depend on how hard you hit your head. death should blackout as well"; `hurt()` in `editor.js`). A
  bump at 4 m/s dims it by a third for half a second, one at nearly 7 by most of it for three; from there he is out, and it is all black until he wakes.
- **Dead**, it goes all black, says "You died", then opens the map to pick where to start again ("after you die it says you died and shows the map to respawn"). That map can't be closed without picking.
- **M, or the Map button, opens the map from above** (`chart.js`; "you can spawn wherever for now"): click a place and he starts there, or at the nearest spot he can stand. Scroll or pinch to zoom, drag to move.
  It is drawn from the heights themselves, with roads, water, an arrow for where you are and the names of real places (below). Click a name and he starts there.
- He steps up 42 cm, slides on anything steeper than about 52 degrees, and can't stand past about 66. Those, and the 43 cm jump, were set by feel and are Ric's to change.
- His shadow has its own small map, drawn every frame, as a fourth layer beside the land's three. Those are only redrawn now and then, and his would have jerked.
- Cost, measured 2026-12-30: about 0.1 ms a frame to walk and about 10 ms at worst in a fall (both with the stand-in). Drawing the real him made no difference that could be measured on High: 29 to 30 frames a second with him and without, with Blender running too. Tried on six cliffs (drops of 60 to 200 m) and
  six slopes: he never went into the rock, and nor did the camera. `node untitled/tools/body-test.mjs` checks the rules on made-up ground; a name after it (`feet1`, `wing`: the list is in the file) runs one part, and `checks.mjs` runs its parts; `tools/flight-test.mjs` checks the new live segment/wing models and matched exports.
- **The wall is ready before he falls past it.** With an edge up to 36 m in front, or once he is falling, `ahead()` in `body.js` works out the way down and `land.ahead` has the rock along it and the landing
  made first, two places a frame (0.3 ms each). The same 128 m jump, rock within 25 m: something missing in 97 of 266 frames before, none of 264 after. Tumbling on down a slope he can still outrun it a little (under 2% of the rock).
  It looks where he is heading, so a jump sideways off a rim gets less warning.

## The checker

Ric (2026-12-30): "there is lots of errors in the maps right now and i dont want to have to go over every cliff that would take forever". `tools/check-map.mjs` looks for faults on its own, on the triangles `rock.js` really makes.
It changes nothing. Every small shape comes from a rule, so mend the rule behind a fault, never the one cliff, then run it again.

- `node untitled/tools/check-map.mjs`: a minute of cliffs from all over the map, in a shuffled order that is the same every time, so wherever it stops is a fair sample. `--minutes 5` for more. `--all` is every cliff, about two hours with the computer busy; it has not been run.
- `--needles`: every free-standing summit on the whole map, in under a minute. `--at x,z,metres`: everything round one place. `--out file.json` keeps the list. `--test` plants faults and sees that each is found.
- **It finds:** needle points, lips along rims, ditches at the foot of walls, thin sheets and bars standing off a wall, pieces joined to nothing, holes, tiles that do not meet, ragged patches, loose boulders in the air. It also says how much shape the walls have in each kind of rock.
- **It misses:** anything about color or light, faults smaller than its 69 cm cubes (`--cell 0.171875` looks finer), small stones and plants, and rock that measures well and looks wrong. Look at pictures too.
- **Not every report is a fault.** Drawn under plain light, sheets, lips and ditches were mostly real, but some pieces joined to nothing are hidden inside a crack. A hollow the survey has too is a gully, and is left out. A sheet has a gap behind it running up and down; the notch behind a ledge is short, and is left out too. How bad a thing must be to count (`LIMIT`) was chosen by eye.
- To compare two versions of the rules, set `UNTITLED_ROCK` to another copy of `rock.js` and run it again: the same cliffs come up in the same order.
- `jobFor()` in it is land.js's: change both or neither.

## Making the map

`python untitled/tools/stitch.py <folder> [preview.png]` (numpy, Pillow). `<folder>` holds these downloads, kept out of
the repo. All are public land.

- Heights, from the USGS 3DEPElevation ImageServer (`exportImage`, EPSG 26912, F32 TIFF, public domain), at 5.5 m, saved as
  numpy float arrays, north row first. Ask in blocks of 1000 or less, or it times out:
  `dem11.npy` 586000,4247000,612000,4269000 at 4728 by 4000; `arches.npy` 616000,4276000,633996,4295998 at 3272 by 3636;
  `castle.npy` 637000,4273000,650992,4290996 at 2544 by 3272; `creek.npy` 620000,4202000,633992,4217994 at 2544 by 2908.
- Roads and water, from OpenStreetMap through Overpass (`out geom`): `osm-lines.json`, `osm-arches.json`,
  `osm-castle.json`, `osm-creek.json`. **The credit on the page has to stay** (ODbL).

`PIECES` says where each piece lands and `OWN` which piece has which ground. It prints NO GROUND if a piece is asked for
land it does not have.

## Place names

50 real places, each marked for what people do there: BASE jump, climb, highline or hike. `python untitled/tools/places.py <folder>` writes `maps/moab/places.json`; its `LIST` is what to edit,
and `--fetch` gets the positions from OpenStreetMap first. Mary's Gash is the end of a GPS track instead: save the one linked from [Moab BASE Access](https://moab.baseaccess.org/exitpoints) as `marys-gash.gpx` in `<folder>`. Run it again if `stitch.py`'s pieces move. `node untitled/tools/places-test.mjs` checks them.

- **What is saved is metres on the game's own map, never a real coordinate**, because the site's first rule is no location data in the repo. Public, well-known places only.
- Towers are moved to the highest ground near their pin, so he starts on top.
- **BASE** is only where a published source says people jump: the Sweet Spot, Mary's Gash, Mineral Bottom (the ground below the cliffs, not an exit), Parriott Mesa, Castleton, Ancient Art, the Titan (sources in `LIST`). It is banned in Arches and Canyonlands, so nothing there has the mark. The climbs and hikes were picked from general knowledge of the area and nobody local has checked them.
- **Not on it, because the map does not reach them:** Tombstone, the G-Spot and the rest of Kane Creek and the River Road, Washer Woman, Dead Horse Point, Newspaper Rock.
- **Not on it, because no position was found:** Battle of the Bulge, the Bridger Jack towers.
- **Left out on purpose:** False Kiva and rock art, which are fragile.
- The Fruit Bowl is marked for highlining only: Moab BASE Access asks people not to jump there, for the wildlife.

## When it gets a name

Rename the folder, then grep the repo for `untitled/`: the command in `terminal.html`,
`EASTER_EGGS.md`, the root `README.md`, and the `EXCLUDE` lists in `assets/build-sitemap.mjs` and
`assets/terminal/build-pages.mjs`. When it is ready to be seen, add it to `PROJECTS` and the
Arcade, take off `noindex`, and load `assets/plays.js` (`worker/README.md`, "Inside the games").
