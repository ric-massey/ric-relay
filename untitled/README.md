# Untitled

A new game (Ric, 2026-12-29: "new game. idk what to call it yet. so put untitled as the name").
**Untitled is a placeholder**, not the name.

Open it by typing `untitled` in the terminal, or at `/untitled/`. Until it is ready it is unlisted:
`noindex`, and out of the Arcade, the terminal's `PROJECTS`, the sitemap and the site search.

[`BRIEF.md`](BRIEF.md) says what the game is; this file is the map and how it is made.

## What is here

The first map, and an editor view for flying round it. No game yet.

- `index.html`, `editor.js`: the page, the camera and the time of day. W A S D, E and Q, Shift for fast, click and move the mouse to look (Esc frees it), scroll to move
  in; a stick and two buttons on a phone.
- `land.js`: draws a map in 3D (WebGL2, no libraries): far ground, sky, sun, shadows, colors. It knows nothing about
  Moab: every map is a folder in `maps/`.
- `rock.js`: the rock near you as real shapes, built in workers. Also decides where stones and plants go.
- `things.js`: the shapes of the boulders, blocks, slabs, stones, junipers (two live, one dead), sage, blackbrush, Mormon
  tea, rabbitbrush and grass.
- `holds.js`: what a climber could hold, anywhere ("Holds").
- `textures/`: the close-up surfaces, made by `tools/textures.py`. Painted by code from scratch, not photographs,
  but for the night sky (`tools/sky.py`; "The light") and four scans of real rock (`tools/scans.py`; "Real rock").
- `maps/moab/`: made by `tools/stitch.py`, never edited by hand.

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

The ground: broken rock under the cliffs (`rubble`), dark living crust between the bushes (`soil`), red sand with chips
(`dirt`). Blackbrush is the commonest bush; sage and rabbitbrush gather where water does. Junipers have full, ragged crowns nearly to the ground,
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
out as a smooth horn. Where there is a cliff, what is near its top is lifted and what is near its foot let down, and each block loses its own
bit of the top; harder in Wingate and Cutler, which break sheer, than in Arches, which wears round. Three rules, each from a fault Ric saw
(2026-12-29: "the edge of the cliffline doesnt lineup correctly"):

- Top and foot are measured against a rubble slope (`rim`, `foot`), not the lowest point nearby, or a moat with a torn lip runs along every wall.
- The slope is measured from the finished shape, not by formula, or rims come out as teeth.
- Anything read per block must be blended between blocks or be the same from both sides, or a thin false skin stands off the wall. A
  straightened face may shift half a metre or so from the survey (`SHIFT`).

**Cracks** (Ric: "look at picture of climbers of the walls and look at the cracks that they have"), from photographs of
[climbers at Indian Creek](https://commons.wikimedia.org/w/index.php?search=Indian+Creek+Utah+crack+climbing&title=Special:MediaSearch&type=image):
close to straight, sides parallel, edges sharp, in a flat face or the corner between two; one width for a long way, then at a parting in the
layers it stops or changes width (`runs()`). None on slopes. Their widths and spacing are judged by eye.

**Real rock** (Ric, 2026-12-29: "when you are 15 ft camera behind a 6ft man it needs to be believable that he is climbing these walls").
Judge walls from there: a 6 ft figure on the wall, the camera 4.6 m behind. Drawn surfaces did not pass, so `face`, `broken`, `ledge` and `grit`
are scans of real cliffs from [Poly Haven](https://polyhaven.com/textures/rock) (CC0: free to use, no credit needed). None is from Moab: they
keep their pattern and lose their color (`tools/scans.py`), and `land.js` tints them.

- **Only Indian Creek has them so far**, as a trial Ric asked for (`real` in `groundAt()`). The rest of the map is still drawn.
- A scan is about 2 m wide, so it is laid in shifted patches (`cutAt()`), or it shows as tiles.
- Within 16 m the eye is followed down into its hollows (`cutAt()`), and in the finest rock near you the drawn depth goes down with it (`FINE_FS`), so a
  hand can lie in a hollow. Low and phones skip both (`DEEP`), and their cubes are 9 cm, so there a hand can be some centimetres off what is drawn.
- Varnish chips along the scan's own high and low places.
- Cracks and fallen slabs are cut out as true distances (`cut()`), with the edge rounded to what the cubes hold. Taken off as a
  steep step, edges were saw teeth and no crack was under 13 cm. The narrowest is now about 6 cm (12 on Low).

**Holds** (`holds.js`; `land.holds(p, dir)`, a promise): what a climber can use near any point on any wall, for the animations to pick from. It covers
1.8 m across and 2.4 m up and says jug, edge, crimp, sloper, side or crack, where, how deep and how wide, and how far the wall leans. The top of the file
lists it all. It takes about a tenth of a second, in a worker of its own. Nothing calls it yet and nothing is marked on the map.

- Low and High get the same holds: it always works at the finest size.
- **It repeats land.js's rules for the scans** (`cutAt()`, `real1()`): change both or neither. Checked 2026-12-29 at two Indian Creek walls: holds sat
  within a few millimetres of the drawn rock in the middle case, further off at the sides of cracks.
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

**Bare slickrock** (`slickAt()` in `rock.js`, and the same rule in `LIGHT_FS` in `land.js`: change both or neither): in Arches, ground that
slopes with no cliff above it is bare rock, with no loose stones and hardly a plant.

**Tears:** blocks are blended with every neighbour near an edge (`J.list`); with only the nearest, the mesh tore where three met. Two sizes
of rock still never meet exactly, so the back of a wall is painted as a dark crevice (`BACK` in `land.js`), not pale rock.
USGS also has heights every 1 m at the four spots checked on the west side (survey `UT_WestEast_B22`).

## The light

**The sun goes round** (Ric, 2026-12-29: "Can the sun change places can we get a day and night cycle?"). Daylight lasts about half an
hour and the dark about ten minutes. The map opens at 4:54 pm with the sun 9 degrees up. The clock in the corner can be dragged to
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

## Speed

**Low has to hold 60 frames a second** (Ric, 2026-12-29: "we are aiming for on low 60fps"), which is 16.7 ms a frame. The
button in the corner switches Low and High; it is remembered, and a phone starts on Low. On a Radeon RX 5500 XT at 1920 by
1080, by the card's own timer:

| | standing still, six places | flying low: middle, 95th, worst |
|---|---|---|
| Low | 5 to 12 ms | 8, 11, 15 ms |
| High | 9 to 22 ms | 13, 15, 31 ms |

Low has no edge smoothing, plainer texture filtering, fine rock reaching less far, and 9 cm cubes near you in place of 4.
It draws fewer pixels if it can't keep up (under about 51 frames a second on Low, 24 on High).

Measure with `EXT_disjoint_timer_query_webgl2`, not by reading a pixel back: that alone took 9 ms here, so the figures
written down before this were too high. Another tab showing the map also spoils a live frame count.

Time going costs about 0.3 ms a frame on Low, and about 2 ms on the frames that redraw a near shadow (2026-12-29).

**A correction.** This file used to say Low ran at only 44 frames a second on the Castle Valley mesa. That was measured in the app's
browser pane, which tops out at about 77 drawing nothing at all; the card needs about 10 ms there. Don't trust frame counts from the pane.

Far patches of plants and stones are joined and drawn as one (`JOIN`, `join()`): about 620 draws a frame there in place of 1,450.

**A phone** (`phone` in `land.js`, `coarse` in `editor.js`; Ric: "it lags on phone a bit") draws less even on High: no edge smoothing, at
most 1.75 dots to a point, the ground's fine sizes nearer, 9 cm cubes in place of 4, simpler plants and stones sooner, and near shadows
redrawn less often. It gives up sharpness below about 42 frames a second. Against the version before, at a phone's size but **on the PC's
card**: 23 to 30% less time a frame, sun moving, and 31 to 51% fewer triangles. Those times were taken by reading a pixel back, so only the
comparison means anything. Nobody has timed it on a real phone yet.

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

## When it gets a name

Rename the folder, then grep the repo for `untitled/`: the command in `terminal.html`,
`EASTER_EGGS.md`, the root `README.md`, and the `EXCLUDE` lists in `assets/build-sitemap.mjs` and
`assets/terminal/build-pages.mjs`. When it is ready to be seen, add it to `PROJECTS` and the
Arcade, take off `noindex`, and load `assets/plays.js` (`worker/README.md`, "Inside the games").
