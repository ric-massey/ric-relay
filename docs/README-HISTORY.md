# README history — the long README, frozen 2026-12-13

This is the whole root `README.md` as it stood on 2026-12-13, before it was cut down to a
short guide. It keeps the long descriptions and the dated reasoning (why the navs are the
way they are, how Entertainment pulls its art, what the Catacombs checks cover, and so on).
It is **frozen**: nothing here is kept up to date. Where it and [`README.md`](../README.md)
disagree, `README.md` wins — the same arrangement as the `RULES-HISTORY.md` files beside
the big projects. Current detail belongs in the nearest project README, not here.

Relative links below were written from the repo root; read them from there.

---

# Terminal

Ric Massey's personal website — a terminal for family and friends to
follow what he's up to (Orrin, climbing, training, gaming, photos, write-ups) without having
to ask.

**Live:** https://ricmassey.com/
**Stack:** hand-written HTML/CSS/JS. No build step, no framework, no dependencies.
**Deploy:** edit a file, `git push` to `main`, GitHub Pages redeploys automatically.

> **Working on this repo with an AI assistant?** Read [`AGENTS.md`](AGENTS.md) first —
> it captures the conventions and the hard rules (no location data, one project only,
> keep each room's menu native to its theme).

## The idea

This is not a normal blog. The pitch is: *"imagine it's literally my own internet."*
The home page is the front door — quick stats, three clickable recent additions, Start here, and the main rooms by subject — with the terminal hub a
click (or a typed command) away at `terminal.html`; every other page is a **room** styled to look like
the real app for that world — climbing looks like Mountain Project, training looks like
Strava, and so on. Each room is its own self-contained `.html` file.

## Pages

| File | Room | What it is |
|---|---|---|
| `index.html` | — | Quick stats, the three newest clickable additions, Start here, and the main rooms in fixed groups. Phone shortcuts open Weather, Arcade, Climbing, Training and Terminal |
| `terminal.html` | Terminal | The terminal — boot sequence + working command line (try `help`); `home` or its [ HOME ] box goes back to the front door |
| `frontdoor.html` | — | Redirect to `index.html`, where the front door was previewed |
| `orrin.html` | Orrin | Plain-language tour of Orrin, progress notes after each run (`orrin-updates.js`), plus live public project activity from GitHub |
| `psyche.html` | Psyche | Human-systems field notebook — mood, criteria, and evidence |
| `climbing.html` | Climbing | Mountain-Project-style route ledger with outdoor outings, Kilter and Tension sessions by date, and inline clips |
| `training.html` | Training | Strava-style feed — the generated plan, ticks and notes from a Worker, and runs pushed in by Strava as they finish |
| `gaming.html` | Gaming | The Arcade — fourteen browser games. KONDRITE leads, followed by Catacombs, three other originals and the nine classics |
| `cs.html` | CS | Counter-Strike 2 — every match, round by round, scoreboards and a 2D replay per round (data from Valve's demos and live feed, Leetify for the gaps; see `projects/cs/README.md`) |
| `val.html` | VAL | VALORANT — every match, every round, every fight on the real minimap with all ten players' positions and facing (Riot's match data, read from the running client; see `projects/val/README.md`) · *unlisted on the home directory* |
| `weather.html`, `weather-pro.html` | Weather, Weather Pro | Two pages, one tap apart. **Weather** is the everyday app and **Weather Pro** the depth. Between them — now (a real station's observation when there is one), when the rain starts in 15-minute steps, hourly, ten days with the forecast office's own words, NWS alerts and animated NEXRAD radar, each saying where it came from and how old it is; with no place, every storm warning in the country and SPC's outlook; inside a warning, storm mode (where the storm is and roughly when it could arrive, from the warning's own motion); single-site reflectivity and velocity; and a Skew-T, hodograph and storm ingredients from four models or the nearest weather balloon (which can be laid over the model at its launch site); on Pro's map, one radar's own dual-pol products (CC, ZDR, KDP, hydrometeor class, echo tops, VIL) at four tilts or its full Level II volume at every tilt, MRMS rotation tracks and hail swaths, GOES imagery straight from NOAA (all sixteen bands, the RGB composites, the 1-minute mesoscale sectors), a mesoanalysis on the map made SPC's way every hour on a server (with an in-browser fallback), HRRR, NAM, RAP, GFS, ECMWF and AIFS model maps hour by hour with the severe composites (STP, supercell composite) and time-lagged HRRR storm probabilities, the GEFS ensemble's mean, spread, spaghetti and chances, the National Blend's own chances, GOES lightning with flash density and each storm's flash rate and lightning jump, the NWS's storm reports, GOES satellite tiles, HRRR future radar, replays of past storms (the mosaic, or one radar's full volume from the Level II archive, with that moment's satellite, airport readings and model runs), airport, road, farm and gauge stations, storm-relative velocity at every tilt, cross-sections and state, county and town lines over it all, and any model field charted hour by hour at a point against the run before; and a workstation — more maps beside the main one on one shared place and time, each saying what it shows and when, saved and shared as workspaces, with Forecast Analysis and Severe Weather presets — the radar, satellite, lightning and model files read straight from NOAA and ECMWF in the visitor's browser. On Weather, a settings sheet picks Everyday or Climbing (humidity, dew point, rain in the last three days, cloud, wind and daylight, hour by hour — measurements only) and a background scene with the live weather happening in it. There is no ride outlook, by Ric's word: information, never a go/no-go verdict. The visitor picks the place; nothing about it is stored on the site (see `projects/weather/README.md`; the plan is `projects/weather/DESIGN.md`) |
| `exploration.html` | Exploration | Space deck — six modules, newest first, with all four Spacetime lessons under one course |
| `workbench.html` | Workbench | Blueprint board of random / half-finished projects · *unlisted on the home directory* |
| `captures.html` | Captures | Darkroom contact sheet for photos — opens on thirty chosen frames (`SELECTED`), with the full archive behind them. Unlisted since 2026-12-07; type `photos` in the terminal |
| `entertainment.html` | Entertainment | The films-and-shows app — a billboard, then **Find something to watch**: every film and show on TMDB, trending, "because Ric liked …", and a picker by mood, genre, streaming service, length, score and decade (`assets/entertainment/finder.js`). Under it his own list: a row of services and shelves of poster tiles (starred first, then most recently watched). Every tile opens a detail sheet with a way through to whichever service it is on. The search also looks up any film or show on TMDB; a title shows where it streams today, the franchise it belongs to in story and release order (`assets/entertainment/watch-orders.js`), a seen tick and Ric's own score out of 100. Ric can add a title or move one between the lists from the page itself |
| `entertainment-library.html` | — | The whole catalogue as stacked DVD spines on shelves, and the catalog half of the same room: every title, filterable by service, genre, decade and state, as posters or as a dense list · *linked from `entertainment.html`, not a room of its own* |
| `log.html` | Log | Long-form write-ups, trip reports, Apex VOD reviews · *unlisted on the home directory* |
| `updates.html` | — | Legacy redirect to the homepage's latest-signal banner |
| `systems.html` | — | Legacy redirect from the former Orrin URL to `orrin.html` |
| `map.html` | Map | The themed door into ATLAS — the private crew map, with both ways in: sign in, or ask Ric for an account. Behind the plate is a chart of ground that does not exist, made up again on every visit and lit by a lamp that follows the pointer. The door is public; everything behind it needs a login · *unlisted everywhere; reachable by typing `map`* |
| `404.html` | — | On-brand "signal lost" page for mistyped URLs |
| `atlas/` | — | ATLAS, the private crew map — a whole app in this repo, served from `ricmassey.com/atlas/`, with a home button back to the main site. Code only: every pin, coordinate and photo lives in Supabase behind a login. See [`atlas/README.md`](atlas/README.md) |
| `worker/` | — | The one Cloudflare Worker behind every room that writes anything — training, climbing and entertainment. See [`worker/README.md`](worker/README.md) |
| `docs/` | — | Notes, audits, design mockups and plans that are about the site rather than part of it |
| `<game>/` | — | Each game, explainer and sandbox at the top level, so its address is short: `ricmassey.com/catacombs/` (see below) |
| `projects/` | — | Room data, tools, and forwarding pages from the old `/projects/<name>/` addresses |
| `robots.txt`, `sitemap.xml` | — | What crawlers may read, and the map of every public page. `sitemap.xml` is generated — `node assets/build-sitemap.mjs`, then `node assets/build-seo.mjs` writes each listed page's canonical address and structured data (what kind of thing it is: a game, an explainer, a tool). `robots.txt` deliberately does **not** disallow the CS player pages: they carry `noindex`, and a link preview is a crawler fetch |
| `assets/og/` | — | A share card per game and explainer, 1200×630, written by `build-og.py` from one manifest that also writes each page's `og:` tags |
| `photos/` | — | Web-optimized images (originals stay out of git in `_photo-originals/`). The album — 1,287 `website-*.jpg`, 417 MB — is **served from Cloudflare R2** via the Worker's `/photo/<name>` rather than from Pages; the 38 `climbing-*.jpg` stay in git because four other pages read them by path. See [`projects/photos/README.md`](projects/photos/README.md) |
| `captures-data.js` | — | Generated `[filename, date]` pairs for the 1,300+ photos `captures.html` draws |
| `assets/` | — | Everything that isn't a photograph. Sitewide files sit at the top (`owner.js`, `site-gate.js`, the share image, and `training-plan.json`, which stays there because the deployed Worker fetches it by its full URL). Everything else has a folder: `cat/` (Mochi's sprite frames), `climbing/`, `training/` and `entertainment/` (each room's own styles, scripts and generated JSON), `games/` (covers and clips), `posters/` and `backdrops/` |
| `notes.js` | — | Homepage "transmissions" — the one file you edit by hand to post a note |
| `latest.js` | — | Curated additions for the front door’s three latest features and the terminal’s `latest` command |
| `effects.js` | — | Persistent visual modes, the shared mobile room-menu behaviour (`installRoomMenu()`), and Mochi — the reduced-motion-aware resident cat with progressively loaded, decoded instant frame swaps; calibrated visible-body scale; collision-safe placements; relaxed multi-angle movement; feature entrances and stretching; element interactions; occasional walk-offs; page-aware returns; a wall-climbing mode on the Climbing room; and a helmeted zero-gravity mode used only by compatible games |
| `EASTER_EGGS.md` | — | Complete field guide to every hidden command and typed surprise |

The hidden `coffee3` command is the live 3D coffee experiment (2026-11-27): a
shallow GPU liquid volume seen exactly straight on, with a narrow free-falling pour, curved surfaces,
reflected detail and detached drops. It waits three seconds, starts gently under gravity,
entrains bubbles, then adds a small creamer splash that blends into the liquid.
Glass friction slows the slosh, and compression damping lets the pool settle.
Its floor opens fully so it leaves no stranded pools. The page pauses behind the cup;
stirring and phone shakes are gentler, and the GPU work uses fewer parcels for the same volume.
Drag gently to stir, Alt-drag to tip, or allow phone motion. It loads only when typed
in the terminal or front door and requires WebGPU; reduced motion shows a still cup.
It runs beside `coffee` and `coffee2`. See [`docs/coffee-egg-plan.md`](docs/coffee-egg-plan.md)
for the approximation, credits, validation and remaining phone verification.

## Projects

Standalone builds live in their own top-level folder and are surfaced from the room that fits them:

| Project | Linked from | What it is |
|---|---|---|
| `solitaire/` | Gaming | Solitaire — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `tictactoe/` | Gaming | Tic-tac-toe — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `chess/` | Gaming | Chess — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `wordle/` | Gaming | Wordle — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `sudoku/` | Gaming | Sudoku — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `minesweeper/` | Gaming | Minesweeper — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `tetris/` | Gaming | Tetris — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `checkers/` | Gaming | Checkers — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `snake/` | Gaming | Snake — its own page and three saved visual styles; shared scoreboards where scored. Rules and shared mechanics: `projects/arcade/README.md`. |
| `catacombs/` | Gaming | Multiplayer horror in the Paris catacombs. Host or join a server for up to five players and follow the clues to the King's Crown. |
| `projects/arcade/` | — (shared code, not another game) | Dependency-free rules, layout primitives, standalone preview renderer and offline word list for the nine browser games |
| `classics/index.html` | — | Compatibility redirect: old game fragments go to their individual pages; the old collection link goes to the Arcade |
| `spacetime/` | Exploration | "The Geometry of Spacetime" — four interactive lessons (light cones, time dilation, simultaneity, expansion), six or seven figures each |
| `farlight/` | Gaming | "FARLIGHT" — playable momentum and landing-feel prototype |
| `starfield/` | Gaming | "Starfield" — relativistic rocket flight through the real solar neighbourhood |
| `kondrite/leviathan.html` | Exploration | The Leviathan — KONDRITE’s derelict ship as an interactive plan |
| `how-speed-affects-time/` | Exploration | "How Speed Affects Time" — two clocks and a real-sky special-relativity exhibit |
| `physics-sandbox/` | Exploration | "Physics Sandbox" — a world of hexagons: set gravity, chemistry, heat and collisions (50 settings) and run it, placing, throwing, heating and pinning hexagons by hand; and the Lab (`lab.html`), which builds one setup exactly and runs it against a control. It was the physics half of World Builder until 2026-11-25. See [`physics-sandbox/README.md`](physics-sandbox/README.md) |
| `people-sandbox/` | Exploration | "People Sandbox" (the folder kept World Builder's name when the physics moved out on 2026-11-25) — set how a few hundred people live (157 settings) and run it. People are boxes, with five-minute days at 1×, visible activities and conversation partners, routes around crowds and traders who can seek other markets, and a searchable People list with living-family links, conversations you can inspect with recorded effects, and visible equipment that affects work, trade and combat, and daily food needs/reserve estimates on one shared clock; land that is held, inherited and pledged, coins mined and lost, and know-how found by need. The [People master vision](people-sandbox/PEOPLE-VISION.md) records the future direction being refined. |
| `how-big-everything-is/` | Exploration | "How Big Everything Is" — a 45-decade scale ladder you zoom out through, from an electron to the observable universe |
| `projects/universe/` | — (no room card yet; `universe` in the terminal) | **Universe**, a from-scratch physics: five local laws on a hex lattice, run twice — the Lab, small and deep, which measures what matter *is* in it, then the World, large, to live in. Its one page is [`projects/universe/viewer.html`](projects/universe/viewer.html), a lattice inspector that reads frozen Lab runs: state, not dynamics. The engine so far is the Lab — `lab.mjs` (four of the five laws, no gravity, on a 258 × 258 hexagonal torus, every conservation total asserted), `constants.mjs` (every physics constant, refusing to run on an unchosen one) and `lab-check.mjs` (`node lab-check.mjs`, its thirteen-check pre-flight). `snapshot.mjs` freezes a run into `runs/` for the viewer, `wave.mjs` measures variants of the engine, `rejected/` keeps mechanisms that came out with the numbers that removed them, and five screening tools (`screen.mjs`, `radiate.mjs`, `momentum.mjs`, `budget.mjs`, `orbit.mjs`) settle questions without running a world. The spec and work list is [`projects/universe/README.md`](projects/universe/README.md); each law is stated and justified in `THE-LAWS.md`, the record of how each was decided (fourteen corrections, five retractions) is `HOW-WE-DECIDED.md`, the two-run structure is `TWO-RUNS.md`, agents' rules are `AGENTS.md`, and every borrowed idea is credited in `SOURCES.md` |
| `projects/apex/` | Apex (parked) | Not a page — the sync tooling and `apex-data.js` for an Apex room that is off the site; see its README |
| `projects/entertainment/` | Entertainment (room data) | Not a page — the room's committed list, `entertainment-data.js`, and `pull-entertainment.py`, which fills it with years, runtimes, genres, directors and synopses from Wikidata (no key needed), then downloads the poster art from TMDB into `assets/posters/` |
| `projects/cs/` | CS (room data) | Not a page — the session watcher, demo parser and generated `cs-data.js` / `matches/` that `cs.html` reads |
| `projects/val/` | VAL (room data) | Not a page — the session watcher, Riot client reader and generated `val-data.js` / `matches/` / `llm/` / `maps/` that `val.html` reads |
| `projects/weather/` | Weather (room code) | Not a page — `wx.js`, the client every forecast, observation, alert and radar frame comes through; Pro's decoders for NOAA's and ECMWF's raw files (`nexrad.js`, `level2.js`, `glm.js`, `abi.js`, `grib2.js`, `modelmaps.js`, `mrms.js`, `mesogrid.js`) and `meso/`, the hourly mesoanalysis builder; their tests; and `DESIGN.md`, the plan for the whole room |
| `siege-conductor/` | Workbench | Star Wars viewing-companion PWA (add-to-home-screen app) |
| `offramp/` | Gaming | "OFFRAMP" — Interstate 40 as an arcade cabinet. The real corridor, all 2,551 miles Barstow→Wilmington, extracted from OpenStreetMap: true geometry and curves, 1,201 real exits at their real mile markers, real lane counts (85% of I-40 is two lanes each way), and mile posts that reset at each state line the way the real ones do. Only a 20-mile window of road is built at a time and slides as you drive, because the whole thing is 2.9M stations. Built into that window: the 350 surveyed interchanges as they were walked, 234 real rest areas and truck stops, a generated diamond for every other signed exit, a cross road bridged over each one with the ramp meeting it at a signalised junction, and the I-40/I-75 wye west of Knoxville as a two-lane left exit — signed, open, and closed for construction two thirds of the way down. The generated exits are not invented: their depth and their whole lateral profile are drawn from the 349 ramps the survey walked, so an interchange reaches a median 512 px off the freeway rather than the same 268 px every time, and the travel centres that a diamond crowds out are signed on the blue panel under its guide sign, which is where a real one is advertised. Every ramp puts you back on I-40; that rule is the whole design and it is asserted, not assumed. Crashes go through one SI impulse-momentum solver (`src/impact.js`, `test/impact.test.js`, checked against published crash figures); `test/corridor.js` sweeps every window of the route for two roads sharing tarmac. `data/osm/` holds the extractor and the raw OSM; `data/i40.js` is the generated corridor. See `offramp/PLAN.md` and `offramp/CRASH-MODEL.md` |
| `kondrite/` | Gaming | "KONDRITE" — bright vector-space combat for 1–5 ships in three modes: cooperative Survival with optional friendly fire, a no-time-limit Battle Royale with three lives, two-hit hulls, a following camera, minimap, closing wall, stationary suns and black holes and randomized moving asteroids, and a three-mission **Campaign** — escort a convoy, raid a fleeing enemy, break a mothership — fought in sides rather than a free-for-all, with an allied fleet, squad orders, salvage, named aces, three difficulties, and veterans and fleet strength carried between missions. Local keyboard play, bots, synthesized sound, fullscreen, configurable phone controls and peer-to-peer online play. Online needs the room service in `kondrite/server/` — a Cloudflare Worker. See [`kondrite/README.md`](kondrite/README.md) |
| `projects/autism-reflection.html` | Psyche | Long-form personal reflection on the DSM-5 autism criteria |
| `state-of-mind-line/` | Psyche | Animated bipolar mood-pattern visualization |
| `projects/psyche/` | Psyche | "Studies" — a search engine over ClinicalTrials.gov (API v2): status, phase and country filters, a detail sheet, and Ric's private trial alerts. See [`projects/psyche/README.md`](projects/psyche/README.md) |
| `projects/climbing/` | Climbing | The climbing data pipeline and full log, the photo-and-video gallery, phone logging, and separate Rope, Bouldering, and Boards stats with yearly grades and busiest-day charts. See [`projects/climbing/readme.md`](projects/climbing/readme.md) |
| `projects/climbing/board.html` | Climbing | "Boards" — Kilter and Tension board logbook, pulled from the apps and drawn on the board itself |
| `projects/training/` | Training (room data) | Not a page — the plan exporter, the Cloudflare Worker that holds ticks, notes, runs and board ticks, and the Strava wiring. The planning app itself (`projects/training/index.html`) is **gitignored and never published**. See [`projects/training/README.md`](projects/training/README.md) |

The Physics Sandbox's settings have editable numbers beside their sliders, including masses
above a billion. The running world also accepts exact particle mass, temperature and velocity.
Hard impacts can fracture bodies, and high temperatures can shed pieces, controlled by material
strength, minimum fragment mass and a heat threshold; the energy bar accounts for the work.

These are self-contained and may carry their own assets/fonts — that's fine; the
"no dependencies" rule applies to the terminal's own room pages, not embedded projects.

### KONDRITE

`kondrite/` is a finished, dependency-free canvas game with three modes. Co-op
**Survival** has optional friendly fire and a shared pile of lives. **Battle Royale** runs
until one ship is left, with three-life two-hit-hull elimination, a following camera,
minimap, closing wall, randomized colliding asteroids, stationary gravity hazards,
spectator following, and complete winner-screen statistics. It supports one or two
players at a keyboard, configurable phone controls, bots, and up to five peer-to-peer
online screens, with synthesized sound and fullscreen controls.

The third mode is the **Campaign**: three scripted missions — Convoy, Raid, Mothership —
played local, one or two pilots. It reuses the Battle Royale engine and adds the two
ideas the free-for-all modes don't have: a ship has a *side* (friendly fire is off, so a
shot only ever bites the other side) and a *kind* (most are fighters; a transport, a
turret and a mothership are not). You never fly alone — an allied fleet flies with you,
both sides refill downed fighters from a reserve so a fifty-ship roster stays a
thirty-ship battle, and the pilots draw respawns from one shared pile. Each mission is a
run of phases with a shifting objective, `1`/`2`/`3` order the allied wing, salvage
canisters patch your hull or load better rounds, named aces drop into the harder fights,
and a difficulty (Easy / Hard / Impossible) sets both hull strength and whether the
trigger streams or bursts. The three missions are one war: wingmates who live carry
forward by name as veterans, and a strong showing banks fleet strength and reserve lives
for the next mission. Survival and Battle Royale never build that ledger.

Online play is host-authoritative WebRTC, and joining is a list of open lobbies rather
than a code anybody copies. That list needs a room service, so online is the one part of
the site that is not just static files: `kondrite/server/` holds it, deployed
as a Cloudflare Worker with a single Durable Object, and the same code runs on a laptop
with `node server/rooms.js` for local work. With no service configured the panel says so
instead of offering a list. The host page can run in the background, transient
disconnects get a recovery window, and fully disconnected seats leave the match without
changing kill or environmental death statistics.

Gameplay rules, controls, architecture, local setup, room-service configuration and the
dependency-free verification commands are maintained in
[`kondrite/README.md`](kondrite/README.md).

## Starfield

`starfield/` is a flight game built on real physics rather than space-looking
effects. The throttle is **proper acceleration in gravities**, and the relativistic
rocket equations (β = tanh aτ/c, γ = cosh aτ/c) drive everything else. Two clocks run
side by side — ship time and home time — and the gap between them is the point of the
game. Hold one gravity and you cross the Milky Way in about twelve years of your own
life, which is the real published result, not a game balance decision.

The consequences are computed, not drawn:

- **Star colour** comes from Planck's law integrated against the CIE colour-matching
  functions, in a lookup table built at load. **Which** stars appear comes from the real
  main-sequence distribution, so 76% of them are dim red M dwarfs and a blue-white star
  is a genuine event.
- **Aberration** crushes the sky forward — at β = 0.999 half of it fits in a 2.6° cone —
  and **Doppler** shifts each star's blackbody temperature through the same table, so the
  starbow emerges from the colour maths rather than being painted on.
- **The microwave background** is a 2.72548 K blackbody that heats to T′ = 2γ·T ahead of
  you. At γ = 1,059 the forward sky is as hot as the surface of the Sun; that arrives at
  7.4 ship-years of burn and is the game's difficulty curve.
- **The interstellar medium** is the other wall, and the Local Bubble — a real 300 ly
  cavity around the Sun, twenty times thinner than the galactic average — makes the first
  stretch genuinely safer.
- **Systems** orbit by Kepler's third law and are built around the frost line, so M-dwarf
  systems come out compact the way TRAPPIST-1 really is. **Galaxies** use Sérsic profiles
  and logarithmic spiral arms, and resolve into individual stars at ~4,000 ly. **Black
  holes** lens the background stars and beam their disks by D⁴.
- The opening of every run is seeded with the **actual solar neighbourhood** from
  `data/stars-near.js` — real RA, Dec, parallax and spectral types you can check against
  a star chart.

Where it cheats — inflated object sizes, compressed time, systems dropped near the flight
path — is listed in-game under `L` (**where we cheat**), generated from the same constants
the simulation uses so the two cannot drift apart. Space is empty enough that the honest
version is unlosable: you would fly about 24 quadrillion light-years before hitting a star.

Structure is `index.html` + `starfield.css` + `data/` (hand-editable catalogues) + `src/`
(one module per concern). No build step, no dependencies, plain deferred classic scripts
so it still works opened straight off disk.

If Mochi is awake when Starfield opens, he swaps his walking behavior for a dedicated
helmeted zero-gravity set: four floating poses with three aligned animation frames
each. He drifts slowly around the viewport and tumbles away when clicked. Starfield
is currently the only game that opts into this space-specific mode. His motion is
deliberately loose: he coasts in shallow arcs, slowly rolls, and sometimes faces
backward because he has very little control in zero gravity. Some drift segments keep
the same pose while rotating through a full turn, including upside down.

Climbing gets the same treatment from the other direction. On `climbing.html` Mochi
stops walking the page and **climbs** it: he grabs the side edges of the page's own
features, works up them hand-over-hand in alternating step frames, turns, hops between
holds, plays around on them, and sometimes falls and recovers — a separate sprite set
again (`assets/cat/relay-cat-climb-*.png`). Clicking him there makes him fall rather than
bolt, and scrolling past him puts him back on the wall in the part of the page you can
now see.

## ATLAS

`atlas/` is the private crew map, and since 2026-08-21 it lives **in this repo** and is
served from `ricmassey.com/atlas/`. That is deliberate and it is not a hole in the "no
location data" rule: the only thing committed here is *code*. Every pin, coordinate,
note and photo lives in Supabase behind a real login, and row-level security is what
guards them — not the repo being private. `map.html` is the themed door that links
through to it.

The app is a MapLibre PWA on Supabase at $0: sign-up is open and every account waits for
Ric's approval before it opens anything (the lock is `has_page_access()`), pins that
carry who dropped them and when, everybody's notes on one person's pin, child pins for
parking, a layers panel, per-person settings that sync last-change-wins, and offline
tiles. It has its own test suite (`atlas/test/*.test.mjs`) and its own long README —
[`atlas/README.md`](atlas/README.md) — which is the authority on schema, RLS and setup.

## Gaming

`gaming.html` is a storefront, so it lives or dies on real art. Each game has a cover in
`assets/games/<game>.jpg` and a looping clip in `assets/games/<game>.webm`: the featured
game autoplays its clip muted, the others play on hover, both fall back to the poster,
and neither autoplays under `prefers-reduced-motion`. The covers are **real in-game
screenshots of actual gameplay**, not mockups, gradients or menu grabs, and each poster
is a frame lifted from its own clip so hovering doesn't jump. `AGENTS.md` has the capture
recipe — it is fiddlier than it sounds, because a canvas game will not respond to
synthesized key events and has to be driven over the Chrome DevTools Protocol.

## Navigation

There is **no shared nav bar**. Every room has its own menu, styled to match that
room's theme (MP tabs on climbing, a Strava underline bar on training, a synaptic
pill switcher in Orrin, case-file tabs in Psyche, a film strip on captures, and so on). They all link to the
**same set of rooms with the same labels** — only the styling differs. If you add or
rename a room, update the menu on **every** page (see `AGENTS.md`).

That set is `terminal · orrin · psyche · climbing · training · cs · weather · exploration · gaming · entertainment`
— the rooms the home directory lists, plus `terminal` for the way home, so the
site says one thing about what it contains. The unlisted rooms (`val`, `log`, `map`,
`workbench`) are still reachable by URL and from the terminal's `ls` / `tree` / `find` /
`open`. **CS came into the set and Workbench went out on 2026-11-12**: CS had grown into
one of the deepest rooms on the site while it was still hidden, and Workbench was in
every nav holding one project and a card reading "Empty slot".

That label was out of step until 2026-11-12: the front door and `ls` called the Psyche
room **`/mind`** while every room nav said **`psyche`**. It is `psyche` everywhere now —
the file, the page title and nine navs already said so, and only the `ROOMS` array
disagreed. Typing `mind` still works (`PAGE_ALIASES` in `terminal.html` maps it through).
On the front door, Psyche shares a group with Exploration. Both rooms list their own projects.

On a phone the menu collapses behind a single button with full-size tap targets. The
behaviour is shared (`installRoomMenu()` in `effects.js`, so there aren't nine copies of
it); the button's appearance is styled per room, like everything else in the nav.

Links that say *terminal* go to `terminal.html`. Plain home links go to `index.html`, the
front door, and normalize to the clean site root when served on the web; the
`index.html` markup remains so the pages still work when opened directly from disk.

## Terminal

Type `help` for the current command list. Useful shortcuts include `/clear`, `tree`,
`projects`, `find <words>`, `open <target>`, `latest`, `random`, `uptime`, and `reboot`.
Commands accept a leading slash, project shortcuts are searchable, and `↑`/`↓` plus
`Tab` provide history and completion.

**The shell** (cleaned up 2026-11-10). The window that answers is as tall as the screen
allows — it was eight lines, so `help` showed a third of itself. `ls`, `tree`, `projects`
and `help` print rows whose names are links: tap a room or project to go there, tap a
command in `help` (or `/help` and `/ls` in the hints under the prompt) to run it, which
is what makes the terminal usable on a phone. `Tab` completes after a verb (`open cl` →
`open climbing`); `↑` keeps the half-typed line and history lasts the tab's session, so
it is still there after a trip into a room; `Esc` empties the line and `Ctrl+L` wipes the
screen. `help` (the `HELP` array), Tab completion (`visibleCommands`) and the `COMMANDS`
table are held to each other by `.github/test/terminal-shell.mjs` — document a command
in all three or the test goes red.

**`find` searches the whole site** (since 2026-10-30, Ric: "make the search engine in
terminal phenominal"): every room, project and public page, the climbing log (every day,
route and to-do), the board sends, every film on the Entertainment list, every CS match
and the notes. It forgives typos, folds plurals, takes `in:<room>`, `type:<kind>`,
`"phrases"` and `-words`, numbers its results (type the number to open one, `more` for
the next page) and shows the best five under the prompt as you type. Anything typed that
is not a command is searched for too, and it answers the same way from the front door's
prompt. The engine is `assets/terminal/search.js`; the page list is
`assets/terminal/pages.js`, generated from the pages' own titles, descriptions and
headings by `node assets/terminal/build-pages.mjs` — rerun it when a page is added,
renamed or retitled (`.github/test/terminal-search.mjs` goes red until you do).

Two arrays near the top of `terminal.html`'s script drive all of it: **`ROOMS`** (the
directory, `ls`, `tree`, `find`, `random`, completion) and **`PROJECTS`** (the `projects`
list, `open <shortcut>`, `find`, and the project branches under `tree`). A project that
isn't in `PROJECTS` is invisible to every one of those commands even though its room
links to it — so adding a project means adding it here too, not just linking it.

`EASTER_EGGS.md` documents the commands that are deliberately left out of `help`.

## Updating content

Each page keeps its editable content in a loudly-commented block near the top of the
file — copy the example block, edit, done.

- **Post a homepage note:** edit `notes.js`.
- **Add or rename a room:** edit the `ROOMS` array in `terminal.html` — it is the one list
  the directory, `ls`, `tree`, `find` and Tab completion all render from — then update
  the `<nav>` on every room page.
- **Add a project:** put it in `projects/<name>/`, link it from the one room it belongs
  to, give it `projects/relay-return.js` so there's a way back, and add it to the
  `PROJECTS` array in `terminal.html` so the terminal can find it.
- **Add a climb:** don't hand-edit the climbing pages. Edit `projects/climbing/climbs.md`
  and run `python3 projects/climbing/build-data.py`. See
  [`projects/climbing/readme.md`](projects/climbing/readme.md).
- **Add a film or move one to watched:** you don't have to edit anything. Sign in at the
  foot of `entertainment.html` and use the form and the buttons on the cards. Editing
  `projects/entertainment/entertainment-data.js` by hand still works and is what a bulk change should do.
- **Change the newest clickable features:** edit `latest.js`. Set `frontDoor: true`
  for a public addition visitors can reach from a room or a section inside it.
  Climbing updates stay in the home page's Last climb stat.
  Give each entry a `room` for the terminal search.
- **`orrin.html` explains the architecture in plain language** and pulls public code
  activity from the GitHub API, for `ric-massey/orrin_v3` only. Its IS ORRIN RUNNING?
  region shows the live run his own machine pushes to the `orrin-status` Worker
  (`projects/orrin/producer/push_status.py`) — what is running, not his private thoughts.
- **Never** commit real location data anywhere in this repo — coordinates, addresses,
  GPS traces, or the EXIF still sitting inside a phone photo. `atlas/` being here is not
  an exception: it is code, and the places live in Supabase.

### Wiring up the rooms that talk to something outside

These notes used to be printed on the live pages, where family could read them. They
belong here.

- **Apex is parked, off the site** (2026-10-30): "not enough info to be public, will work on if respawn releases api or an easier way is found to track info." The page, its front-door
  post and its terminal room are gone; the last live state is the git tag
  `apex-parked`, and `projects/apex/README.md` has how to bring it back.
- **Training** (`training.html`) is live: the plan is generated, ticks and notes are
  stored in a Cloudflare Worker, and runs push themselves in from Strava the moment a
  watch syncs — the run session planned for that date ticks itself off. The route is
  published and drawn on a real map, held back from visitors for five minutes;
  everything else about "where" is refused at the Worker. Full rules in
  [`projects/training/README.md`](projects/training/README.md). The planning app that
  generates the plan is **not** on Pages — it holds a weekly timetable of when the house
  is empty, so it stays gitignored and only its allowlisted export ships.
  The page still bills itself as "runs, workouts and health telemetry" in its meta
  description and there is no health data anywhere — either find a source for it or stop
  claiming it.
- **The boards** (`projects/climbing/board.html`, "Boards", once "the woodshed") are pulled, not
  written. `pull-boards.py` reads the Kilter and Tension apps and writes `board-data.js`;
  usernames live in `board-accounts.json` (gitignored) and passwords in the macOS
  Keychain (or Actions secrets), never in this repo. `.github/workflows/boards.yml` pulls
  hourly online, pushes the new sessions, and `board-tick.mjs` posts the dates to the
  Worker so a board night ticks its climbing session; the training day draws the
  night's hardest route on the board. Board grades
  stay on their own scale and never merge into the outdoor ledger.
- **Entertainment** (`entertainment.html`) is live and works with nothing deployed.
  `projects/entertainment/entertainment-data.js` is the committed list and renders on its own; edits made on the
  page are layered on top of it at read time, from whichever of two places answers:

  1. the Worker's `/movies`, if it is deployed. Then an edit is real — it follows Ric
     between phone and laptop, and visitors see it.
  2. this browser's `localStorage`, if it is not. The edit shows up immediately, is
     marked **not committed** on the card, and stays in that browser.

  `/movies` is **deployed** (2026-09-22), so route 1 is the live one: add a title on the
  page and it is real immediately — it follows Ric between phone and laptop and visitors
  see it. No export, no commit, no push.

  Route 2 is the fallback for when there is no signal. The page marks those edits **not
  committed** on their own card, and the owner panel's **Export** button prints a
  replacement `entertainment-data.js` with them folded in; paste it over the file and
  commit to fold them into the committed list for good.

  One thing a new title does NOT get on its own is its artwork and facts — those come
  from `projects/entertainment/pull-entertainment.py`. A GitHub job runs it every three
  hours and fills in the facts; posters need the TMDB key, so until it is added as the
  `TMDB_KEY` repository secret they arrive when the script is run on the Mac. Until then a
  newly added film shows as a typographic plate with just its name, which is a designed
  state rather than a broken one.

  **The facts and the art are pulled in two stages**, by
  `projects/entertainment/pull-entertainment.py`, and only the second one needs anything
  from you.

  ```
  python3 projects/entertainment/pull-entertainment.py --facts   # no key needed
  ```

  Stage 1 asks Wikipedia for the article and Wikidata for the answers: year, runtime,
  director, genre, IMDb id — and the TMDB id, which is the part that matters. Wikidata
  is CC0, so there is nothing to sign up for and nothing to be careful about.

  ```
  # free key, 2 minutes, no card: https://www.themoviedb.org/settings/api
  security add-generic-password -s tmdb -a ricmassey -U -w
  python3 projects/entertainment/pull-entertainment.py --art
  ```

  Stage 2 fetches the posters. Because stage 1 already found the exact TMDB id, it never
  searches by title — so it cannot put the wrong film's poster on a row. Images are
  **downloaded into `assets/posters/`**, not hotlinked: the live room makes no external
  request and works opened straight off disk, which is what hard rule 4 actually asks
  for.

  **Adding a title asks you which film you mean.** Type the name in the owner panel and
  the page searches Wikipedia, shows you the candidates with their posters, years and
  first lines, and lets you pick — or keep the name exactly as you typed it. Picking
  fills in the id, so the poster that arrives later is the right film's. Anything already
  on the list can be corrected the same way: open it and use **Not the right film?**.
  That is the fix for the handful the script had to guess at — *The Italian Job* resolved
  to the 1969 one, for instance.

  **Check the matches with `--audit`.** It asks TMDB for a second opinion on every
  title and prints the ones worth a look — a film whose real name is not what you wrote,
  or a much better-known film of the same name (which is how remakes sneak in). Add
  `--fix` to take its suggestions:

  ```
  python3 projects/entertainment/pull-entertainment.py --audit
  python3 projects/entertainment/pull-entertainment.py --audit --fix
  python3 projects/entertainment/pull-entertainment.py --art --where
  ```

  Anything you have confirmed yourself on the page is never questioned by it.

  Both stages skip what is already filled in and write as they go, so a re-run is cheap
  and stopping one halfway costs nothing. A title it cannot settle is **left alone and
  reported** rather than guessed at — put the right `wd: "Q42047"` on the row and re-run;
  a hand-set id is never overwritten. Until stage 2 has run, tiles fall back to a
  typographic plate; that is a designed state, not a broken one.

  Titles are Ric's list, lightly corrected for spelling and casing. A few were left
  exactly as typed because correcting them would have been a guess — `Curtis`,
  `Moments`, `The Sound`, `Greater good`, `RIP`, `Code 3`, `Mercy` and `Obsession` are
  all ambiguous enough that the wrong film could end up on the page. Fix them when he
  says which ones they are.
- **ATLAS** (`atlas/`) talks to Supabase. The publishable key in `atlas/config.js` is
  public by design; the **service_role** key must never be in this repo — it bypasses
  every row-level-security policy.

## Checking your work

There is no build. There is a test runner: `node .github/checks.mjs` runs every quick
suite in the repo in parallel (about 23 minutes; the simulations dominate), `--slow` adds the longer simulations, and
`.github/workflows/checks.yml` runs it on every push. `--changed` runs only the suites
for the areas that differ from `origin/main`, usually in about a minute, and `--list`
shows what would run. So: run `--changed`, serve the folder, and open the pages you touched.

```bash
node .github/checks.mjs --changed
node .github/checks.mjs
python3 -m http.server 8912 --bind 127.0.0.1
```

Or one suite at a time:

```bash
node kondrite/test/smoke.js
node kondrite/test/campaign.js
node catacombs/test/sounds.test.mjs
node worker/test.mjs
node projects/climbing/test/parse-parity.js
for t in offramp/test/*.test.js; do node "$t" || break; done
for t in atlas/test/*.test.mjs; do node "$t" || break; done
```

The Catacombs crown check (`catacombs/test/crown.test.mjs`) plays the multiplayer prize through, checks its skull wall's five rows of 24 and the shared three-mistake skeleton trap, and verifies saved worlds chase identically. The designed crown appears on its prize card, in the pack and as the award (2026-12-03). The opening letters use Ric's revised wording, and the second page carries the cipher key before the skull puzzle (2026-12-04). The skull slot uses timed searching and manual pickup, preserving shared contents without refill or duplicate rewards. The page checks cover plain text paper choices, the first paper beside the pack, the second replacing it, and closing both back to the pack; Crown checks cover the two-item limit and cipher input targeting. The page also verifies the original Innocents E prompt before and after solving the skulls.

Catacombs' carried maps use compact baked PNGs and stop redrawing the cave while open; the world keeps running. Floors 1 and 2 carry readable passage names; all four sheets have fold creases and a red-up, blue-down key with plain rings. The page check verifies image freshness, map switching and drawing resuming after damage (2026-12-04; its README has the offline image-building command). It also checks that turning back to Floor 1 after reopening the map below keeps the sheet in place (2026-12-07).

Catacombs clears screen blood between descents and draws the outfit preview in a standing pose. On a controller, hold L3 to sprint and use RT or LT to zoom. In menus, the pack and maps, move the cursor with the walking stick and press A to select (2026-12-07).

Catacombs' wandering acolytes are switched off for now after the Crown playtest turned up repeated encounters with them (2026-12-07).

The Thing gives up within one minute of finding a player. A flashlight retreat ends even in a passage it cannot get out of (2026-12-07).

The [Catacombs crown drawing table](docs/mockups/catacombs/crown.html) compares the current crown with a proposed
pixel-art redesign, from close-up and inventory size to the front view on the lying King and an overhead view
on a future upright wearer
(2026-12-10). The ornate gold and purple crown follows Ric's supplied front and overhead references; a style
selector also retains the earlier blade and fleur-de-lis proposals. Facing, lighting controls and PNG exports
apply to each. The proposed art is not yet in the game.

The [Catacombs red one handoff](catacombs/docs/RED-ONE-HANDOFF.md) links to the unlisted backpack mockup,
its art and the flashlight settings Ric reviewed (2026-12-06).

The Catacombs sound check also holds its [listening room](catacombs/sounds/listen.html)
to the shipped recordings and credited handling candidates. The page plays each
clip, previews the game mix (including all seven urgent prayers together), offers
the selected title/floor songs, and keeps copyable review notes in the browser.

Served locally, the pages that talk to the Cloudflare Worker (`/climb`, `/media`, `/log`,
`/strava`) get a 404 from a plain static server first. That is expected. The training
pages then render the committed history; the climbing pages and Entertainment fall back
to the **live** Worker, so a local preview of those shows live data, and a sign-in or a
write made from one reaches production.

## Easter eggs

The Terminal has hidden commands, typed project codes, and a few strange visual
interactions. The complete, intentionally spoiler-filled registry lives in
[`EASTER_EGGS.md`](EASTER_EGGS.md).

For the biggest ones, type `lsd` or `shrooms` into the homepage terminal. The chosen
visual mode persists as you move through rooms and projects. Refresh any page or return
to the Terminal and type `sober` to turn it off. Motion is automatically disabled when the
visitor has requested reduced motion.
