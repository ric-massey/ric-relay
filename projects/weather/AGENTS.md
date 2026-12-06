# Rules for AI assistants: Weather and Weather Pro

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

**Weather is asked live, and the place is the visitor's.** `weather.html` reads
nothing committed: `projects/weather/wx.js` asks Open-Meteo, the NWS, SPC and Iowa State
(NEXRAD tiles, scan lists, weather balloons), through the Worker's `/wx` route first and directly if that fails — the
Studies pattern, and the second room to make external requests by design. **Read
[`projects/weather/README.md`](projects/weather/README.md) before touching it;
[`projects/weather/DESIGN.md`](projects/weather/DESIGN.md) is Ric's plan for the whole
room and the source of truth for what gets built next.** It went public on 2026-10-21
(Ric: "do all of it" — listed in `ROOMS`, in every room nav, a tier-0 post on the front
door drawn by the `radar` painter over invented ground, and top of `latest.js`). The
ones that must never break:

- **Two pages, one room** (Ric, 2026-10-21): **Weather** (`weather.html`) is what most
  people want — now, the next hours, ten days, a plain radar; **Weather Pro**
  (`weather-pro.html`) is the full map, soundings, models and the record. They are
  **two products with two looks** (Ric: "like two different products"): Weather is
  the sky, with a gold ★ Pro badge in its top bar; Pro is a dark, monospaced
  instrument with one blue accent (Ric, 2026-10-23 — amber fought the radar's
  own oranges; it now means only "late"), set in IBM Plex Sans and Plex Mono
  (Ric, 2026-10-23: "shipped with the site" — the woff2 files and their OFL
  licence are in `assets/weather/fonts/`, served from this repo, never a font
  CDN; only Pro names them, so Weather never downloads them) and ← Weather to
  go back. Don't bring back a shared tab switch
  or style Pro like Weather. Both load `assets/weather/app.js` and
  `assets/weather/weather.css`; each page holds only its own cards. **Warnings and
  storm mode stay on both** — never move them to Pro only. On Pro a warning may be **folded**
  to a red bar over the map (2026-10-24) — never hidden, never saved, and opened
  again by any upgrade; don't add a way to dismiss one. **Pro has one bar above
  the map** (2026-10-23): its place bar is moved into the site's bar, and its room
  nav is the menu button at every width — same rooms, same labels inside. Don't
  add a second row of controls back; fold new ones into the workspace menu or ⋯
  (`projects/weather/README.md`, "One bar, not three"). **Every corner in Pro is
  square** (Ric, 2026-10-23: "an instrument to use") — no rounded corners, soft
  shadows or gradients; don't add any back. Pro is a tab of the
  weather room, not a room: it is not in `ROOMS` or the room navs.
- **Pro's workstation** (`assets/weather/workstation.js`; `projects/weather/WORKSTATION.md`,
  built 2026-10-23): the maps beside the main one are Pro itself in a frame
  (`weather-pro.html?panel=1`), showing only its map, all on one shared place and
  time. A panel writes nothing to localStorage — the page owns the layout. A
  workspace holds layers, maps and cards and **never a place**; a share link adds
  the main map's view only when the visitor ticks it (`test/workstation.test.mjs`
  checks both). A workspace cannot hide a warning. `workstation.js` loads before
  `app.js`, because a shared link's layers must be in the address when the map
  starts. Only the visitor's own steps in time move the other maps (`userShow` in
  `app.js`) — never tell the bus from code that runs when something loads.
  A panel fetches nothing it can borrow: it asks its page through `fromPage`
  (`app.js`'s `SHARE` table, 2026-10-27), so a new fetch a panel makes goes
  into `SHARE` too, and on a phone the maps are one at a time behind tabs.
- **Weather speaks plainly, Pro technically** (2026-10-23, Ric: "1 and 2"). On
  Weather the source of every number is still said, in plain words —
  measured / forecast / worked out, a station by its name — and Pro keeps
  station / model and the codes. Don't drop the words on Weather (the room's
  rule: every number carries its source and age); change them only to plainer.
- **Weather's radar reads like Apple's, Pro's like the NWS's** (2026-10-23, Ric:
  "On my app it should be closer to the Apple one … just have to click it for it
  to go full screen … easy to see where it's raining"). On Weather the mosaic is
  redrawn from IEM's exact palette into one Light → Extreme ramp (`rainTile` in
  `app.js`), one zoom finer and softened into areas; the map is **rain only** —
  warnings (on by default), the outlook, temperatures and clouds are in its layers
  menu (`R.wl`), never switched on by the page. Turning Warnings off takes away
  the warnings *around* the place, never one in force *at* it — storm mode's own
  warning is always drawn (bug review, 2026-10-23). City temperatures are the one
  overlay on by default besides warnings; the timeline runs an hour past now on
  the room's own nowcast (rain only, labelled "forecast", the same `motion()` and
  `SETTINGS` the nightly grade holds — change one, the other follows); the place
  is an Apple-style "My Location" round; and a tap on the small map opens it
  full screen. Don't put the NWS colours, a filled or automatic outlook back on
  Weather, and don't bring the Apple ramp to Pro.
- **Pro's map comes first** (2026-10-23, Ric: "make it cleaner and easier to use
  for the professionals"). Above the map there is one row of kinds (with Replay,
  Overlays ▾ and Info) and at most the chosen kind's own row; overlays go in the
  Overlays menu, prose goes behind Info, the stamp is on the map. Don't add a row
  above the map — put a new control in the kind's own row or a menu. **Pro is a
  map app** (2026-10-23, Ric: "The map needs to cover the whole page … they all
  have the map covering the entire screen"): the map fills the window under the
  site's bar (`--tb`, measured) and one row of place and workspace controls that
  scrolls sideways, never wraps; the map's own toolbar floats on it (`--ctlh`);
  the readouts are a drawer (**Readouts**, or D) docked beside the map from
  1200 px and over it below, **closed until the visitor opens it** (2026-10-25,
  Ric: "still feels kinda crowded"), with the alerts counted on its button; the
  page's settings sit behind ⋯ at every width; storm
  warnings float over the map. The page never scrolls. Don't put a card back
  under or beside the map in the page's flow.
  The maps beside it, and the main one when they sit side by side, are
  map-first: their controls live behind each map's Layers button (2026-10-23,
  Ric: "Do all 11 plz"). Times can be UTC (`wx:utc`) — keep new times on `clk()`
  so the switch reaches them.
- **A failed alert check is never silent** (2026-10-23, after an outside check
  of Pro). If the NWS does not answer, the alerts card says so at the top and
  the storm warnings come from Iowa State's copy of the NWS's feed
  (`Wx.alertsBackup`), marked as such; an NWS outage is never "outside the US"
  and IEM's cells down is never "no storms". Radar age is the time inside the
  newest file, not its name. Don't hide the card on a failure or drop the backup.
- **Pro is both** (Ric, 2026-10-24, asked whether it should be the deepest
  meteorology workstation or a universal one for every kind of work: "the
  answer is both"). Build both ways inside the one app — Explore and the
  workspaces, not a separate app per job. `projects/weather/WORKSTATION.md`.
- **A visitor's files and watches stay in their browser.** A GPX, KML,
  GeoJSON or placefile opened on Pro is read there (`route.js`) and kept in
  localStorage; it is never sent, logged or committed (hard rule 1). Watches
  (`watches.js`) are checked only while the page is open, say so, and are
  never a warning service — official warnings stay the NWS's.
- **No go/no-go verdicts.** A ride outlook was built and removed the same day — Ric:
  "this should be information, not something that could make it unsafe." Don't add
  one for riding, driving, flying or anything else; `test/wx.test.mjs` checks.
  That includes **Weather's climbing card** (Settings → Show → Climbing,
  2026-10-25): Ric — "I don't want good or bad to go. Just the measurements
  climbers would care about." Numbers only; the test reads its code for verdict words.
- **Weather's scenes** (`assets/weather/scene.js`, 2026-10-25): a picture behind
  the page with the live weather drawn over it, chosen in Weather's settings
  sheet. Real photographs, not drawings and not AI images (Ric: "scenes as in real
  pictures"), committed with their credit and their metadata stripped (hard rule
  1), never hotlinked. The weather happens *in* the picture, not over it (Ric:
  "if its cloudy the picture should have it be cloudy … if its windy it should be
  kicking up dust"): cloud fills each photo's own sky through its `<id>-sky.png`
  mask (`assets/weather/scenes/scene-maps.py`: a segmentation model run
  offline, edges refined and decontaminated — never go back to a colour rule,
  it put sky over mountains), low cloud takes the tops, fog
  thins with distance by the measured visibility, wind blows what that ground
  gives up, a thunderstorm brings strokes down to the land. Day, twilight and
  night come from the sun's real height at the visitor's place, and the sun and
  moon (its real phase, lit side as seen from that latitude) are drawn where
  they are (`assets/weather/astro.js`, held by `test/astro.test.mjs`). The
  pictures live too: the sea and lakes move, the city's windows light floor by
  floor after dark and its towers blink red (maps from `scene-maps.py`). **The sky
  is real time-lapse footage** (`assets/weather/skies/`, made by `make-skies.py`
  from Commons clips, PD or CC BY, credited) — Ric: "i dont want people to be
  able to tell they are ai generated. and they have to move". Never swap it for
  generated imagery or video. Nothing in a scene may give itself away as made:
  photos and clips come from the original files, never Commons' recompressed
  copies, clips are never motion-interpolated or stretched past their source,
  and no sky is under 1920 × 560 (Ric, 2026-10-26: "make them higher quality
  remember no ai should be able to tell an ai did it"). Each photo also has a depth map and an overcast
  relight (`scene-maps.py`): haze and fog by real distance, cloud shadows and
  sunlit patches on the land, sun beams from a low sun (never on near land),
  the overcast photo faded in under grey skies. The footage plays at the
  wind's speed — 1/16 of its own up to a breeze (Ric, 2026-10-26: "5 mph and
  the clouds are moving a million miles per hour"); don't speed it back up. The photo is drawn by a
  WebGL layer (plants sway, depth parallax, water and swash, seasons, wet and
  snowy ground) from more maps; lightning, the Milky Way and the moon are real
  photographs (`make-night.py`). Don't go back to dimming
  the photo for cloud, or to a clock for the light. The weather drawn is only what the hero's reading says —
  `WxScene.preview()` is for looking from the console and the page never calls
  it; "Moving weather" off and reduced motion draw a still frame. Weather only —
  Pro keeps its instrument look. A Mochi scene waits on Ric.

- **No place in the repo, ever (hard rule 1).** The visitor's own location or search,
  kept in their localStorage, rounded to two decimals before anything is asked — the
  Worker refuses finer. No default location, no coordinates in tests (the live test
  finds places by name), and the personal weather station in DESIGN.md §19 waits on
  Ric's call because its position cannot be committed.
- **Every number carries its source and age**, observation versus model is labelled,
  and a feed past its `STALE_MS` says "delayed". Official alerts are shown as the NWS
  issued them, never rewritten.
- **`ROUTES` in `wx.js` and `wxUpstream` in the Worker must agree** —
  `test/wx.test.mjs` runs every request the page makes through the Worker.
- **Storm mode's distances and arrival times are the warning's own motion carried
  forward**, shown only beside the warning and always called an estimate. Never
  derive one from radar or let one stand in for the warning.
- **Clutter filtering never hides a strong echo** (2026-10-24). Pro's single
  radar can show reflectivity raw, filtered or with non-weather marked grey,
  judged by the radar's own CC — but a gate at 30 dBZ or more is always kept,
  because a tornado's debris has low CC too. Raw is Pro's default. Read the
  rule in `projects/weather/README.md` before touching `NX.CLUTTER`.
- **The sounding arithmetic (`sounding.js`) is held to MetPy** in
  `test/sounding.test.mjs`; change the physics and the pinned comparison together.
- **The scoreboard publishes no coordinates** — stations by airport id only, positions
  read at run time (`verify/score.mjs`; `test/verify.test.mjs` checks). The page uses
  its blend only where the nearest station's record shows it beating the standard
  forecast; never present the blend, or any accuracy figure, beyond what the record says.
- **The room's own predictions are graded before they are shown.** The blend,
  the learned forecast, or a model the page holds hourly (the NWS National
  Blend, HRRR, …) replace the standard temperatures only where the nearest
  station's record says so (`Wx.verdict`); a model it cannot draw (Pangu) is
  ranked, never shown; the learned forecast is
  scored only on days it had not learned from. The radar nowcast is rain timing
  only, never storm arrival, and `verify/nowcast.mjs` grades it with the same
  code and `SETTINGS` the page uses — change one, the other follows. Our AI run
  (`weather-ai.yml`, Pangu-Weather, non-commercial weights) commits nothing.
- **`weather-sw.js` is the site's only service worker**, scoped to `./weather`. Keep it
  network-first and same-origin only; never widen its scope to the rest of the site.
- **Pro reads NOAA's raw files in the browser** (Ric, 2026-10-22: "do the three",
  then "do it", then "do it" again for what the professional sites have). The
  radar's Level III products, full Level II volume and Level II archive, MRMS,
  GOES lightning and imagery, and HRRR / GFS / GEFS fields come from NOAA's public
  buckets on AWS (`unidata-nexrad-level3`, `unidata-nexrad-level2-chunks`,
  `unidata-nexrad-level2`, `noaa-mrms-pds`, `noaa-goes18/19`, `noaa-hrrr-bdp-pds`,
  `noaa-gfs-bdp-pds`, `noaa-gefs-pds`), and ECMWF's IFS and AIFS from ECMWF's
  open data on Google Cloud (`storage.googleapis.com/ecmwf-open-data`) with its
  AWS copy (`ecmwf-forecasts`) as the fallback — AWS's throttled with 503s that
  carry no CORS header, so don't swap the order back. They are decoded by
  `nexrad.js` + `bzip2.js`, `level2.js`, `mrms.js`, `glm.js`, `abi.js` and
  `grib2.js` (CCSDS and the RAP's rotated grid included) + `modelmaps.js` — written here, no library.
  bzip2 runs off the main thread: `bzip2.js` is its own Web Worker, and page
  code reads radar through `Nexrad.load` / `parseAsync` and `Level2.feedAsync` /
  `stream` — never the sync `parse` / `feed`, which froze Pro for seconds a
  volume (`docs/notes/weather-pro-audit-2026-10-27.md`).
  ECMWF's data is CC BY 4.0: the map's corner credits ECMWF whenever its fields
  are shown (`#eccredit`); keep it. The **mesoanalysis** map layer is the HRRR's
  analysis hour, not SPC's — never label it SPC's; SPC's own images are the
  separate card. **The server mesoanalysis** (`projects/weather/meso/`, Ric,
  2026-10-22: "Do it plz") is made SPC's way — the RAP's one-hour forecast,
  NOAA's RTMA at the ground, every column through `sounding.js` — by
  `.github/workflows/meso.yml` (or AWS Lambda) and PUT to the Worker's `/meso`
  with `LOG_TOKEN`; the Worker keeps a day in R2. It is still not SPC's: say
  "SPC's method", never "SPC's". Its files are never committed (hourly model
  output does not go in git), its workflow prints no value and never the
  token, and the page falls back to the browser's when the server has nothing
  from the last three hours. `meso/README.md` has the measured difference. Where a field approximates SPC's (effective shear from the
  standard levels, DCAPE on five levels, STP with the surface parcel's LCL) the
  label says so; keep that honesty if you change one.
  Each is held to MetPy, h5py, pyproj, ecCodes or Python's bz2 in `test/decoders.test.mjs`
  on real files in `test/fixtures/`; change a decoder and its expectations together
  (`fixtures/make-expected.py` regenerates them). Those buckets are the weather
  room's other external hosts. **Pro's map lines** (state, county, coast and
  border lines and town names, drawn over the data — `mapgeo.js`) are Natural
  Earth's files, fetched from its tagged release on `raw.githubusercontent.com`
  when the page runs and cut down in the browser; that is one more of the room's
  hosts. They are never committed: this room keeps real coordinates out of the
  repo even for public airports, and the map lines follow that. Not through the
  Worker either — it is on the free plan, and the 8 MB county file is far past
  the CPU a request gets there. **Pro's terrain** (Ric, 2026-10-24: "Geological
  and elevation layers?" then "Both") is the open Terrain Tiles on AWS
  (`s3.amazonaws.com/elevation-tiles-prod`, USGS 3DEP and SRTM), decoded and
  shaded in the browser by `terrain.js` — one more host, fetched while the page
  runs and never committed, for the same reason as the map lines. It is shadow
  and light only, never a colour that could be read as radar; its credit is in
  the map's corner while it shows. Geology was looked at and not built: little
  for a forecaster, and its sources could not be checked from here.
  **The UKMET** (2026-10-24) is the Met Office's open NetCDF on AWS
  (`met-office-atmospheric-model-data`, CC BY-SA 4.0 — `#ukcredit` in the map's
  corner whenever it is shown; keep it), read by `glm.js`'s HDF5 reader; one
  more of the room's hosts. ECMWF's ensemble products come from the same open
  data as the IFS. **ERA5** (2026-10-24, `reanalysis.js`, Models → ERA5) is
  NSF NCAR's copy of Copernicus's reanalysis on AWS (`nsf-ncar-era5`, CC BY
  4.0 — `#eracredit` in the map's corner whenever it is shown; keep it): any
  hour since 1940, read for the map's window only. It is always labelled an
  analysis, never a forecast, and its pressure levels (43 MB an hour) are
  drawn every 6 hours and never cached; one more of the room's hosts.
  **Colour tables and satellite recipes a visitor makes** (`colormaps.js`, GR
  `.pal` files; `abi.js` recipes) stay in their browser and are never sent or
  committed; a recipe rides in a share link only as its numbers. **The 3D
  radar** (`radar3d.js`) is WebGL, built into the browser — no library; keep
  it that way. **A workspace sets the whole main map** (2026-10-24): `apply()`
  runs `completeLayer()`, so a preset that leaves a key out gets the default,
  never what was there before; every preset keeps a true "Not here: …" note
  (`PRESET_NOTES`) — don't present a category as more complete than it is.
  Compare and Trend close the readouts and say the field once. Every fetch to a
  data host goes through `guarded()` (30 s to answer), and a GRIB2 message or
  HDF5 chunk shorter than it says is an error, never a drawn field.
  **Compare sets like beside like** (2026-10-24): a
  model joins only if its field shows the same thing (`MM.signature`) under the
  same name (`comparable()` — surface and most-unstable CAPE share colours, not
  meaning); a
  quantity a model does not publish is worked out from what it does and
  labelled so. Don't pair fields by id alone — the weather README has why. **Dealiasing is off by default and full volume only**, and
  the radar cross-section never fills the gaps between tilts — both rules
  are in the weather README.
  Lightning is GLM *flashes* — never call them strikes.
  Flash density, a cell's flash rate and the lightning jump (`glm.js`, Schultz et
  al.'s 2σ method) are worked out from those flashes in the browser; the jump is
  an indicator, shown as one, never a warning or a verdict.
  A storm report is shown as the office issued it and the card says it is a report,
  not a verified event. The severe composites are SPC's published formulas (the
  fixed-layer STP; the supercell composite is labelled an approximation because
  its layers are fixed, not effective), and the storm probabilities are a
  time-lagged HRRR ensemble — HREF is not openly available; don't call it HREF.
