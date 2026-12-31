# Terminal

Ric Massey's personal website — a terminal for family and friends to
follow what he's up to (Orrin, climbing, training, the arcade, photos, write-ups) without having
to ask.

**Live:** https://ricmassey.com/
**Stack:** hand-written HTML/CSS/JS. No build step, no framework, no dependencies.
**Deploy:** edit a file, `git push` to `main`, GitHub Pages redeploys automatically.

> **Working on this repo with an AI assistant?** Read [`AGENTS.md`](AGENTS.md) first —
> it captures the conventions and the hard rules (no location data, one project only,
> keep each room's menu native to its theme).

This is the short guide. The long version — every project described in full, and the
reasoning behind the navs, the terminal, Entertainment's art pipeline and the Catacombs
checks — is frozen in [`docs/README-HISTORY.md`](docs/README-HISTORY.md) (split
2026-12-13). Current detail lives in each project's own README.

## The idea

*"Imagine it's literally my own internet."* The home page is the front door — quick
stats, three clickable recent additions, Start here, and the main rooms by subject. The
terminal hub is a click (or a typed command) away at `terminal.html`. Every other page is
a **room** styled like the real app for that world — climbing looks like Mountain
Project, training looks like Strava — and each is its own self-contained `.html` file.

## Pages

| File | Room | What it is |
|---|---|---|
| `index.html` | — | The front door: stats, the three newest additions, Start here, the rooms by subject |
| `terminal.html` | Terminal | The terminal — a working command line (try `help`); `home` goes back to the front door |
| `orrin.html` | Orrin | Plain-language tour of Orrin, progress notes (`orrin-updates.js`), live GitHub activity |
| `psyche.html` | Psyche | Human-systems field notebook — mood, criteria, and evidence |
| `climbing.html` | Climbing | Mountain-Project-style route ledger, board sessions and clips |
| `training.html` | Training | Strava-style feed — a calendar of every run (from Strava) and climb, notes, and the races Ric adds; no plan since 2026-12-15 |
| `arcade.html` | Arcade | The Arcade — fifteen browser games on an old arcade machine's select menu, Catacombs first, with buttons that press and a stick that follows you (`assets/gaming/README.md`) |
| `cs.html` | CS | Counter-Strike 2 — every match, round by round, with 2D replays |
| `val.html` | VAL | VALORANT — every match and fight on the real minimap · *unlisted* |
| `weather.html`, `weather-pro.html` | Weather | The everyday weather app and its in-depth twin |
| `exploration.html` | Exploration | Space deck — six modules and the Spacetime lessons |
| `entertainment.html` | Entertainment | Films and shows: a finder over TMDB, then Ric's own list |
| `entertainment-library.html` | — | The whole catalogue as DVD spines on shelves |
| `workbench.html` | Workbench | Half-finished projects · *unlisted* |
| `captures.html` | Captures | Darkroom contact sheet for photos · *unlisted; type `photos`* |
| `log.html` | Log | Long-form write-ups and trip reports · *unlisted* |
| `map.html` | Map | The themed door into ATLAS, the private crew map · *unlisted; type `map`* |
| `404.html` | — | On-brand "signal lost" page |
| `frontdoor.html`, `updates.html`, `systems.html` | — | Redirects from old URLs — keep them |

And the files and folders around them:

| Path | What it is |
|---|---|
| `<game>/` | Each game, explainer and sandbox at the top level, so its address is short (`ricmassey.com/catacombs/`) |
| `projects/` | Room data with its generators, tools, and forwarding pages from the old `/projects/<name>/` addresses |
| `atlas/`, `account/` | ATLAS and the site account — an app; code only, the places live in Supabase ([`atlas/README.md`](atlas/README.md)) |
| `worker/` | The one Cloudflare Worker behind every room that writes anything ([`worker/README.md`](worker/README.md)) |
| `assets/` | Everything that isn't a photograph; `assets/og/` holds the share cards |
| `photos/` | Web-optimised images, EXIF stripped; the album itself is served from R2 ([`projects/photos/`](projects/photos/)) |
| `notes.js`, `latest.js` | The terminal's transmissions, and the newest additions the front door shows |
| `effects.js` | Visual modes, the mobile room menu, and Mochi the cat |
| `robots.txt`, `sitemap.xml` | What crawlers may read; the sitemap is generated (`node assets/build-sitemap.mjs`) |
| `docs/` | Notes, audits, mockups and plans about the site, not part of it |
| `EASTER_EGGS.md` | Every hidden command and typed surprise |

## Projects

Each lives in its own top-level folder, is linked from exactly one room, and has its own
README with the detail.

| Project | Room | What it is |
|---|---|---|
| `kondrite/` | Arcade | Vector-space combat for 1–5 ships: Survival, Battle Royale and a three-mission Campaign; online via a small Worker ([README](kondrite/README.md)) |
| `catacombs/` | Arcade | Multiplayer horror in the Paris catacombs, up to five players after the King's Crown, or fixing three machines for the city |
| `untitled/` | none yet | A new open world game with no name yet, set first in the canyon country near Moab; so far a 3D map to fly around, or to walk, run and parachute through, with a jump plane, body-surface flight physics and a canopy to fly from deployment or an already open start; unlisted, opened by `untitled` in the terminal ([README](untitled/README.md)) |
| `offramp/` | Arcade | All 2,551 miles of Interstate 40 as an arcade cabinet, built from OpenStreetMap (`offramp/PLAN.md`) |
| `farlight/` | Arcade | One button: smash towers, worms and moons, and miss once ([README](farlight/README.md)) |
| `black-tiles/` | Arcade | Tap the black tiles, never the white: races of 20, 50, 100 and 200, Speed, and a relaxing Endless; made for phones ([README](black-tiles/README.md)) |
| `starfield/` | Arcade | Relativistic rocket flight through the real solar neighbourhood |
| `solitaire/` `tictactoe/` `chess/` `wordle/` `sudoku/` `minesweeper/` `tetris/` `checkers/` `snake/` | Arcade | The nine classics; shared rules in [`projects/arcade/README.md`](projects/arcade/README.md) |
| `spacetime/` | Exploration | "The Geometry of Spacetime" — four interactive lessons |
| `how-speed-affects-time/` | Exploration | Two clocks and a real-sky special-relativity exhibit |
| `how-big-everything-is/` | Exploration | A 45-decade scale ladder, electron to observable universe |
| `physics-sandbox/` | Exploration | A world of hexagons with 50 physics settings, and a Lab ([README](physics-sandbox/README.md)) |
| `people-sandbox/` | Exploration | People living by rules you choose, with guided observation, recorded decisions and seasonal stories ([README](people-sandbox/README.md)) |
| `kondrite/leviathan.html` | Exploration | KONDRITE's derelict ship as an interactive plan |
| `projects/autism-reflection.html` | Psyche | A long-form reflection on the DSM-5 autism criteria |
| `state-of-mind-line/` | Psyche | Animated mood-pattern visualization |
| `projects/psyche/` | Psyche | "Studies" — a search engine over ClinicalTrials.gov ([README](projects/psyche/README.md)) |
| `projects/climbing/` | Climbing | The climbing pipeline, log, gallery and the Boards page ([README](projects/climbing/readme.md)) |
| `siege-conductor/` | Workbench | A Star Wars viewing-companion PWA |
| `projects/universe/` | — | A from-scratch physics on a hex lattice; `universe` in the terminal ([README](projects/universe/README.md)) |
| `projects/training/`, `entertainment/`, `cs/`, `val/`, `weather/` | — | Room data and tooling, not pages — see each README |
| `projects/apex/` | — | Parked, off the site; its README says how to bring it back |

The "no dependencies" rule is for the room pages; a project may carry its own assets and fonts.

## Updating content

Each page keeps its editable content in a loudly-commented block near the top — copy the
example block, edit, done.

- **Post a note:** edit `notes.js`.
- **Announce something new:** add it to the top of `latest.js` (`frontDoor: true` to show it on the front door; give it a `room`).
- **Add or rename a room:** edit `ROOMS` in `terminal.html`, then the `<nav>` on every room page ([`docs/agents/navs.md`](docs/agents/navs.md)).
- **Add a project:** its own top-level folder, linked from one room, `projects/relay-return.js` for the way back, and an entry in `PROJECTS` in `terminal.html`.
- **Add a climb:** edit `projects/climbing/climbs.md` and run `python3 projects/climbing/build-data.py`.
- **Add a film:** sign in at the foot of `entertainment.html` and use the form ([`projects/entertainment/`](projects/entertainment/)).
- **Never** commit location data — coordinates, addresses, GPS traces, or the EXIF inside a phone photo.

## Checking your work

There is no build. There is a test runner, and CI runs it on every push.

```bash
node .github/checks.mjs --changed   # the suites for what you touched, about a minute
node .github/checks.mjs             # every quick suite; --slow adds the simulations
python3 -m http.server 8912 --bind 127.0.0.1
```

Served locally, the Worker endpoints (`/climb`, `/media`, `/log`, `/strava`) 404 first.
Training then shows the committed history; Climbing and Entertainment fall back to the
**live** Worker, so a sign-in or write from a local preview reaches production.

## Easter eggs

Type `lsd` or `shrooms` into the terminal for the big ones; `sober` turns them off. The
full, spoiler-filled list is [`EASTER_EGGS.md`](EASTER_EGGS.md).
