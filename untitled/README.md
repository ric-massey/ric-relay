# Untitled

A new game (Ric, 2026-12-29: "new game. idk what to call it yet. so put untitled as the name").
**Untitled is a placeholder**, not the name.

Open it by typing `untitled` in the terminal, or at `/untitled/`. Until it is ready it is unlisted:
`noindex`, and out of the Arcade, the terminal's `PROJECTS`, the sitemap and the site search.

[`BRIEF.md`](BRIEF.md) says what the game is; this file is the map and how it is made.

## What is here

The first map, and an editor view for flying round it. No game yet.

- `index.html`, `editor.js`: the page and the camera. W A S D, E and Q, Shift for fast, click and move the mouse to look (Esc frees it), scroll to move
  in; a stick and two buttons on a phone.
- `land.js`: draws a map in 3D (WebGL2, no libraries): far ground, sky, sun, shadows, colors. It knows nothing about
  Moab: every map is a folder in `maps/`.
- `rock.js`: the rock near you as real shapes, built in workers. Also decides where stones and plants go.
- `things.js`: the shapes of the boulders, blocks, slabs, stones, junipers (two live, one dead), sage, blackbrush, Mormon
  tea, rabbitbrush and grass.
- `textures/`: the close-up surfaces, made by `tools/textures.py`. Painted by code from scratch, not photographs.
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
(`dirt`). Blackbrush is the commonest bush; sage and rabbitbrush gather where water does. Junipers are open and twisted,
with bare grey trunks, not round balls; about one in ten is dead.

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

The arches are still solid fins: the survey has no holes. `deep()` could hold a real one, cut by hand; nobody has asked yet.
USGS also has heights every 1 m at the four spots checked on the west side (survey `UT_WestEast_B22`).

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

What bought the speed: the noise is added up once into `uFbm`, and each block's middle once into `uSeeds`, in place of at
every pixel. A first visit downloads about 30 MB. Jump straight to a big wall and the plain survey shape shows first; the
rock is finished 5 to 15 seconds later. Not tried on a real phone.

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
