# Notes for AI assistants working on Terminal

This file is for any LLM/agent asked to change this site. Read it before you touch
anything. `README.md` covers what the site is; this file covers **how to work on it
without breaking the concept or Ric's rules.**

## What this project is

Ric Massey's personal website for friends and family. The concept: **"it's literally
my own internet."** The home page (`index.html`) is **the front door** — a portal: quick stats, the
three newest clickable additions, Start here, and the main rooms by subject (see "The front
door" below); the terminal hub that used to be home is
`terminal.html` (moved 2026-10-17, Ric: "make the front door the main page"). Every other page is a **room** dressed up to look like the real app for that world (climbing → Mountain
Project, training → Strava, Orrin → a brain, etc.). Plain HTML/CSS/JS, **no build
step and no dependencies** — each page is a single self-contained `.html` file with its
CSS in a `<style>` tag and its JS in a `<script>` tag. Keep it that way unless Ric
explicitly asks to add tooling.

**The site is called RIC//NET. The terminal is a room in it called Ric's Terminal.**
Settled 2026-11-12, when the two were being used as if they were the same thing: the
front door said RIC//NET while all 429 pages' `og:site_name` said "Ric's Terminal", so
a link shared from any room announced a different site from the one it was on. So:
`og:site_name` is **RIC//NET** everywhere, and a `<title>` that ends in the site's name
ends in RIC//NET. **"Ric's Terminal" stays exactly where it means the terminal** —
`terminal.html`'s own `<title>`, the "RIC'S TERMINAL" brands, every "← Ric's Terminal"
control, the 404's way back — and `assets/og-terminal.png`'s `og:image:alt` still
describes the terminal, because that is what the picture is of. A room still keeps its
own themed `<title>` (Arcade, Psyche, /cs); it is the *site* name that is one name.
`projects/cs/cards.py` generates 415 of those pages — change it there too, or the next
sync writes the old name back.

Deploy = `git push` to `main` → GitHub Pages. So **a push is a publish.** Ric's
rule (2026-09-25): **push to `main` when a project's worth of work is done and
verified** — one push per finished piece of work, not one per commit and not
mid-task — unless he says otherwise. Other sessions (cloud and desktop) push to
`main` too: a SessionStart hook in `.claude/settings.json` pulls on startup, and
before a push, `git fetch` and fast-forward first.

## Update the documentation with the change

Ric (2026-10-22): documentation upkeep has been lacking. **A change is not finished
until the docs that describe it say what is now true.** In the same commit as the code:

- **This file, or the area's own rules file** — if you added, moved, renamed or removed
  a page, room, project, file, route, rule or command, fix every line that mentions it.
  A rule that the code no longer follows is worse than no rule: the next agent will
  "fix" the code back. **Rules about one project or room go in that area's file** (see
  "Read this before you touch…" below), never here: this file loads into every
  session, and at 226 KB it cost every task tens of thousands of tokens before it
  started (split 2026-12-06, Ric: "we need to make claude run more efficient").
  `.github/test/agents-size.mjs` fails if this file passes 32 KB.
- **`README.md`** — the room table and anything a visitor-facing description depends on.
  It is a short guide since 2026-12-13; detail goes in the project's own README, and
  `docs/README-HISTORY.md` is the frozen long version — don't add to it.
- **The nearest README** — most sections carry their own (`projects/<name>/README.md`,
  `worker/README.md`, `atlas/README.md`, `projects/weather/README.md`, …). Setup steps,
  data formats and "why it is this way" belong there.
- **`EASTER_EGGS.md`** for any egg or hidden command; **`.github/checks.mjs`** for any
  new test.
- **Code comments** next to anything whose reason isn't obvious from reading it.

Write down *why*, with the date and Ric's words where he made the call — that is what
stops the next session undoing it. If you find a doc that is already wrong, fix it while
you are there, or say so in your summary. Before you finish, grep the docs for the
names you touched.

## Where things live

```
index.html                  the front door — home
terminal.html, <room>.html  the terminal and the rooms — one self-contained page each
frontdoor.html              a redirect to index.html, where the front door was previewed
effects.js                  sitewide: visual modes, the mobile room menu, Mochi
latest.js, notes.js         the newest additions (the front door's three recent features, the terminal's `latest`) and the terminal's transmissions (hand-edited)
orrin-updates.js            the Orrin page's progress notes (written by orrin_v3's scripts/site_update.py, or by hand)
captures-data.js            the photo dates captures.html draws (made off-repo from the originals)
projects/photos/            upload-photos.py — the photographs' way into R2, and its README
systems.html, updates.html  redirects from old URLs — keep them, links out there still use them
robots.txt, sitemap.xml     what crawlers may read, and the map — sitemap.xml is generated (assets/build-sitemap.mjs)
assets/                     sitewide files at the top: owner.js, site-gate.js, training-plan.json, coffee.js / coffee2.js / coffee3.js (separate coffee eggs)
  cat/                      Mochi's sprite frames
  climbing/ training/ entertainment/   one room's own scripts, styles and generated JSON
  games/ posters/ backdrops/           art
  og/                        the share cards, one per game and explainer, and build-og.py
photos/                     web-optimised photos, EXIF stripped (hard rule 1) — served from R2 (projects/photos/AGENTS.md)
<game or explainer>/        each public game, explainer and sandbox at the top level: ricmassey.com/catacombs/ (moved out of projects/ 2026-12-10)
projects/<name>/            room data with a generator next to it, tools, and forwarding pages at the old game addresses
worker/                     the one Cloudflare Worker (deployed as training-log) — see its README
atlas/, account/            ATLAS and the site account — an app, not a page: see atlas/README.md
visitors/                   the private visitor counter; every page loads assets/visit.js (worker/README.md)
docs/                       notes, audits, mockups and plans about the site, not part of it
  agents/                   rules for top-level pages (front door, terminal, coffee…) — see the table below
.github/                    checks.mjs (every test) and the workflows
```

Two rules keep it that way. **Generated data lives beside the thing that generates it**
(`projects/apex/apex-data.js`, `projects/entertainment/entertainment-data.js`); data
edited by hand, or made by something outside the repo, lives beside the page that reads
it. **A file whose URL something outside this repo depends on does not move** —
`assets/training-plan.json` stays at the top of `assets/` because the deployed Worker
fetches it by its full ricmassey.com address, and the redirect pages exist because
moving a page breaks every link to it. When you move anything else, grep for the old
path across the whole repo (workflows, `.gitignore`, tests and the Python scripts
included) and run the checks.

## Read this before you touch…

Each area keeps its own rules beside its code, so a session only reads the rules for
the work it is doing. **Before changing anything in an area below, read its file** —
they hold the "don't undo this" rules that used to live here, word for word. A folder's
`AGENTS.md` loads on its own when you work in that folder (each has a `CLAUDE.md` that
imports it); the `docs/agents/` files cover top-level pages and must be opened by hand.
Where an area also has a `RULES-HISTORY.md` (universe, People Sandbox, Catacombs), that is the
frozen 2026-12-06 text with the dates and reasoning; its `AGENTS.md` holds the rules and wins.
Add new rules to `AGENTS.md`, short, with the why in a clause.

| You are touching | Read first |
|---|---|
| `untitled/` | `untitled/AGENTS.md` and its `FLIGHT.md` evidence ledger for flight |
| `catacombs/` | `catacombs/AGENTS.md` |
| `people-sandbox/` (People Sandbox) | `people-sandbox/AGENTS.md` |
| `physics-sandbox/` | `physics-sandbox/AGENTS.md` |
| `projects/universe/` | `projects/universe/AGENTS.md` |
| `kondrite/`, or OFFRAMP's simulations | `kondrite/AGENTS.md` |
| the nine Arcade games, `projects/arcade/` | `projects/arcade/AGENTS.md` |
| `climbing.html`, `projects/climbing/`, the boards | `projects/climbing/AGENTS.md` |
| `training.html`, Strava, Garmin, `worker/` | `worker/AGENTS.md` |
| `entertainment*.html`, `projects/entertainment/` | `projects/entertainment/AGENTS.md` |
| `cs.html`, `projects/cs/` | `projects/cs/AGENTS.md` |
| `val.html`, `projects/val/` | `projects/val/AGENTS.md` |
| `projects/apex/` (parked) | `projects/apex/AGENTS.md` |
| `weather.html`, `weather-pro.html`, `projects/weather/`, `assets/weather/` | `projects/weather/AGENTS.md` |
| `captures.html`, the album in R2, `projects/photos/` | `projects/photos/AGENTS.md` |
| `atlas/` | `atlas/AGENTS.md` |
| `projects/dads-race/` (HERMISCUS) | `projects/dads-race/AGENTS.md` (Victoria's) |
| `index.html` (the front door) | `docs/agents/frontdoor.md` |
| `terminal.html`'s shell or search, `assets/terminal/` | `docs/agents/terminal.md` |
| `assets/coffee*.js`, the coffee tests | `docs/agents/coffee.md` |
| `arcade.html`'s covers and clips, `assets/games/` | `docs/agents/gaming-art.md` |
| sitemap, `robots.txt`, `og:` tags, share cards, `about` | `docs/agents/sharing.md` |
| any room `<nav>`, `ROOMS`, `PROJECTS`, the section bars | `docs/agents/navs.md` |
| `orrin.html`, `orrin-updates.js`, `projects/orrin/` | `docs/agents/orrin.md` |

## Hard rules — do not break these

1. **No location DATA, ever — the app is fine, the coordinates are not.** As of
   2026-08-21 the private map lives in this repo at `atlas/` and is served from
   `ricmassey.com/atlas/`. That is deliberate: `atlas/` is only *code*, and it holds
   no places. Every pin, coordinate and photo lives in Supabase behind a real login,
   and row-level security — not the repo being private — is what guards it. So: never
   commit coordinates, addresses, GPS traces, or a hard-coded pin into this repo, and
   never put the Supabase **service_role** key here (it bypasses every policy; the
   publishable key in `atlas/config.js` is public by design and is fine).
   `map.html` stays as the themed door that links through to `atlas/` — don't
   "fix" it back into a dead placeholder.
   The chart drawn behind that door (2026-11-10) is **noise from a seed thrown away
   when the page closes** — contours, water and pins that exist nowhere, different
   on every visit, its pins' labels drawn as bars. Keep it that way: no real outline,
   no tile, no number on its ticks, and nothing read from ATLAS. The door also
   offers `account/?for=atlas#request`, the same link ATLAS's own sign-in does —
   it used to say a stranger would be asked for "a password you don't have", which
   stopped being true on 2026-09-23 when anybody could ask for an account.
   **This includes photo EXIF.** A phone photo carries the exact coordinates it was
   taken at, and six committed `climbing-*.jpg` were publishing crag and home-area
   positions to anyone who downloaded them (found and stripped 2026-07-31). **Strip
   metadata from every photo before committing it** and check with:
   ```
   python3 -c "from PIL import Image;import glob;print([f for f in glob.glob('photos/*.jpg') if (lambda g: g and 2 in g)(Image.open(f).getexif().get_ifd(0x8825))])"
   ```
   `sips -Z 1600` does **not** remove GPS. The strip must drop the APP1/APP2/APP13
   segments (lossless — no re-encode).
2. **Only one coding project is featured: Orrin.** Ric does not want his other GitHub
   repos listed or auto-pulled. `orrin.html` hits the GitHub API for
   `ric-massey/orrin_v3` only — don't broaden that.
3. **Every room is its own themed world.** Don't flatten the site into one shared
   template, shared stylesheet, or one generic nav bar. The visual variety is the point.
4. **Keep it dependency-free.** No frameworks, bundlers, CDNs, or external fonts/scripts
   unless asked. Everything must work as static files opened directly.

## The menu system

**Read `docs/agents/navs.md` before editing any `<nav>`, `ROOMS` or `PROJECTS`.** The short version:

- There is **no shared nav component**. Each room styles its own `<nav aria-label="Terminal rooms">`,
  but every room nav carries the **same links with the same labels**, matching the
  terminal's `#dir`:
  `terminal · orrin · psyche · climbing · training · cs · weather · exploration · arcade · entertainment`.
  The current room is a `<span class="here" aria-current="page">` in the same spot.
- `val`, `log`, `map`, `workbench` and `captures` are **deliberately unlisted** (still reachable by
  `ls`, `open`, URL). Listing or unlisting a room changes `ROOMS` and every room nav together.
- `terminal.html`'s **`ROOMS`** array is the one room list (`#dir`, `ls`, `tree`, `find`,
  `random`, completion); **`PROJECTS`** is the one project list. A shipped project
  missing from `PROJECTS` is invisible to the terminal.
- `effects.js` injects the mobile `.roomnav-toggle`; **each page must style it**, or
  it shows a bare grey button.
- **Climbing and training carry their own section bars** (`assets/climbing/nav.js`,
  `assets/training/nav.js`) with `↑ all rooms` instead of the room nav, on purpose.
- The room is **`psyche`** (`mind` is an alias), grouped with Exploration on the front door.

## Being found, and being shared

Sitemap, `robots.txt`, share cards, the first-visit shelf and `about`: read `docs/agents/sharing.md` before touching any of them or adding `og:` tags.
## Projects and photos

- **Clean addresses** (Ric, 2026-12-10: "I kinda want it to be like ricmassey.com/catacombs"): a public
  game, explainer or sandbox lives in its own top-level folder, never under `projects/`, which keeps
  room data, tools and the forwarding pages at the old addresses, as `piano-tiles/` does for Black Tiles (don't delete those: shared links use
  them). Room pages are addressed without `.html` (`/arcade`). After adding or moving a page run
  `node assets/build-sitemap.mjs && node assets/build-seo.mjs`; `.github/test/addresses.mjs` checks it.
  **Links in the code keep `.html`** so pages open as files; `assets/clean-address.js`, first in every page's
  `<head>`, takes it off in the browser (2026-12-23). Don't rewrite the links; why is in that file.
- **Sub-projects** live in their own folder (or a single `.html`) and are **linked
  from the room that fits them — from exactly one room.** Current: `spacetime`,
  `how-speed-affects-time`, `how-big-everything-is`, `physics-sandbox`, `people-sandbox`
  and `kondrite/leviathan.html` → Exploration;
  `autism-reflection.html`, `state-of-mind-line` and `psyche/studies.html` → Psyche; `siege-conductor` →
  Workbench; the nine browser games (listed below), `catacombs`, `farlight`, `offramp`, `kondrite`, `black-tiles`, and `starfield` → Arcade; `climbing`
  → Climbing (including the unlisted `climbing/board.html`); `training` is
  room data rather than a page (`apex` was too, until it was parked). Each is self-contained and may carry its own assets/fonts;
  the "no dependencies" rule is for the terminal's own room pages, not embedded projects.
  Keep their internal links relative.
- **Spacetime is four lessons, not four exhibits** (Ric, 2026-10-31: "I want it to be
  a tool used to teach and understand these things"). Each chapter is a long page of
  parts, a figure in each, ending in questions; they share `spacetime/lesson.css`
  and `lesson.js` within the project. Every number on them is computed on the page or
  sourced at its foot. Read `spacetime/README.md` before changing one.
- **Moving a project means removing the old card, not just adding the new one.** When
  the games moved to Gaming, `workbench.html` kept FARLIGHT, KONDRITE and Interstate 40
  as bench items and `exploration.html` kept Starfield as MODULE 004 for weeks, so four
  projects were advertised from two rooms each — and the Workbench copy for Interstate
  40 described a version of OFFRAMP that had not existed for months. Those cards came
  out on 2026-09-24; the Workbench is Siege Conductor and an empty slot, and Exploration
  is six modules and a berth, newest first since 2026-12-07. The Leviathan moved from the front door into Exploration.
- **World Builder split into two projects on 2026-11-25**: the Physics Sandbox (`physics-sandbox/`) and the People Sandbox (`people-sandbox/`). Each has its own `AGENTS.md`; read it before touching either.
- **Catacombs** (`catacombs/`) is a game being built. Its rules are in `catacombs/AGENTS.md`; read it first, and ask Ric before making anything there.
- **`projects/dads-race/` (HERMISCUS) has no room.** It is the
  crew app for Dad's race, mostly built by Ric's sister, and the only way in is the
  undocumented `hermiscus` terminal command — like the boards, don't promote it. **The
  website only ever runs its demo**: the real Supabase key lives in the git-ignored
  `shared/config.local.js`, loaded on localhost only, and with no key the app runs on the
  made-up `shared/demo-data.js`. Never commit the key, the project address, or real race
  data (lodging, addresses, notes) — its `tests/auth-security.test.cjs` goes red if you do.
  Read its `README.md` first.
- **Every standalone project HTML page needs a visible route back to the terminal.** Use
  `projects/relay-return.js` with the correct relative `src` and `data-home` paths so the
  fixed “← Ric's Terminal” control works from desktop and mobile. Black Tiles' goes to the Arcade (`data-to="arcade"`, Ric, 2026-12-25). The optional `data-egg`
  value may add a project-themed typed easter egg — but **the value has to exist in the
  `eggs` map inside `relay-return.js`**, or the page declares an egg that silently never
  fires. `offramp/index.html` declared `data-egg="offramp"` for months with no
  `offramp` entry; it has one now (`exit`). A typed egg on a game page must avoid the
  letters that drive it — no W, A, S or D on OFFRAMP. Every egg also belongs in
  `EASTER_EGGS.md`.
- **Photos** go in `photos/`, web-optimized (resize to ~1600px, convert HEIC→JPG). Do
  **not** commit full-res originals — they belong in `_photo-originals/`, which is
  gitignored. `captures.html` reads a `FRAMES` array; `climbing.html` rotates a few as
  a hero banner. If you add photos, optimize first (`sips -Z 1600 -s format jpeg …`).
- **The album is served from R2, and Captures opens on thirty chosen frames.** The rules are in `projects/photos/AGENTS.md`.
- **KONDRITE**: the games play without signing in; `kondrite/game/` is the game in chapters whose `<script>` order is the program. Rules in `kondrite/AGENTS.md`, including the simulation-numbers rule that OFFRAMP shares.
- **The nine Arcade games**: rules in `projects/arcade/AGENTS.md`.
- **Climbing Media is NOT a thin room** — see `projects/climbing/AGENTS.md`. Measure before hiding something.
- **Game cover art and clips are real gameplay**, recorded on the page's own clock: read `docs/agents/gaming-art.md` before touching `assets/games/` or recording a clip.
## Editing content

Each page has a loudly-commented editable block near its content. To add a
photo, an activity, a project, a log entry — copy the example block in that page and
edit it.

**Data-driven rooms carry their own rules.** Read the file for the room you touch:
`projects/climbing/AGENTS.md` (climbs, the phone log, the boards), `worker/AGENTS.md` (Strava runs, the training page, the login throttle, Garmin), `projects/entertainment/AGENTS.md`, `projects/apex/AGENTS.md` (Apex is parked, off the site — don't bring it back until Ric says), `projects/cs/AGENTS.md`, `projects/val/AGENTS.md`, `docs/agents/frontdoor.md` (the front door, `index.html`).
Homepage "transmissions" live in `notes.js`. Curated newest additions live
in `latest.js`. The front door shows three entries eligible for its public features, by `place` and then
newest, and the terminal's `latest` command opens the newest entry. The terminal
itself carries no banner and no welcome copy any more (Ric, 2026-10-17: "remove the
notifications") — it boots straight to the shell; don't put either back. Every room used to carry one in its own native style; they don't any
more, so an addition is not repeated eight times. The per-room support is still in
`latest.js` (`data-latest-room` for a room's own wording, `data-latest-skip-linked`
to pass over an item the page already links to outside its `<nav>`) — if a room
takes a banner back, use it. Give each entry the `room` it belongs to and **keep that
value right when a project moves** — KONDRITE, FARLIGHT and Starfield sat filed under
`workbench`/`exploration` for weeks after moving to Gaming, which was harmless only
because no room carried a banner; they say `arcade` now. `latest.js` is also the thing
that goes stale quietest: the Gaming room, the KONDRITE campaign and ATLAS all shipped
without an entry and the front door announced older things over them until 2026-09-24.
If you ship something family would care about, put it at the top of that list the same
day. `orrin.html` is self-updating, and its notes and status have rules of their own: read `docs/agents/orrin.md`. `systems.html` and `updates.html` are legacy redirects, not
rooms.

**Weather** (`weather.html`, `weather-pro.html`, `projects/weather/`, `assets/weather/`): read `projects/weather/AGENTS.md` first. It holds the rules for both pages, every external host the room uses, and its own hard rule 1 (no place in the repo, ever).
**One account for the whole site lives in ATLAS's Supabase project.** Since
2026-09-23 anybody may sign up at `account/` (terminal: `login`), the account
arrives as a request, and Ric approves it and ticks which pages it opens —
ATLAS, HERMISCUS and Studies' trial alerts today. An **open** page (`site_pages.open`) needs no approval: Catacombs,
since 2026-12-10, keeps settings and prizes on any account (`catacombs/docs/ACCOUNTS.md`), and Black Tiles its settings. The lock is `has_page_access()` in the database;
`assets/site-gate.js` is what a page asks. Read "The door" in `atlas/README.md`
before locking another page: a gate cannot hide content that is committed to
this public repo, only content kept in the database behind that function.
`account/` loads supabase-js from unpkg, as ATLAS does; that is the same
exception, not a new one.

**ATLAS (`atlas/`) plays by its own rules**: read `atlas/AGENTS.md` and `atlas/README.md` before touching it.
## House style

- Match the existing voice: playful, terminal/hacker flavor, easter eggs welcome
  (e.g. hidden terminal commands in `terminal.html`: `orrin`, `sudo`, `coffee`, `exit`).
- **The coffee eggs** (`coffee`, `coffee2`, `coffee3`): read `docs/agents/coffee.md` before touching `assets/coffee*.js` or their tests.
- Keep every easter egg discoverable in `EASTER_EGGS.md`. Sitewide visual modes belong
  in `effects.js`; preserve the reduced-motion fallback, room-to-room persistence,
  refresh-to-reset behavior, and the `sober` terminal command. Do not add a visible
  reset button or Escape-key exit unless Ric asks for one.
- **Mochi has three worlds and they are room-aware, not global.** Ordinary rooms get the
  walking resident. `climbing.html` swaps him onto the wall — he grabs the side edges of
  the page's own features, steps up them, turns, hops, plays and falls
  (`assets/cat/relay-cat-climb-*.png`). Starfield and KONDRITE put him in a bubble helmet in
  zero gravity (`data-mochi-world="space"` on the `<html>`). KONDRITE also carries
  `data-mochi-only`, which makes `effects.js` bring the cat and none of the trip modes,
  and its page makes him click-through while `body.flying`. Each set has its own sprite list in `CAT_FRAMES` and its own per-frame
  offset/scale tuning in `CAT_FRAME_X` / `CAT_FRAME_Y` / `CAT_FRAME_SCALE`, keyed by
  filename — a new frame with no entry silently renders at the wrong offset, so add its
  row when you add the art, and every referenced file must exist in `assets/cat/`.
- Keep pages responsive — test at ~375px wide; nothing may overflow sideways, and the
  room nav must collapse behind its `.roomnav-toggle` rather than wrapping into rows.
- Keep the palette and font already defined in each page's `:root` / `body`. **But every
  colour that carries words has to clear 4.5:1 against what's behind it**, and nothing
  sets type below **11px**. Several rooms have a "dim accent" variable tuned for this —
  read the comment above it before darkening one. Where a brand colour can't clear AA as
  text (Strava orange, the safelight red), the room keeps a second variable for the
  text version rather than dimming the type.
- Preserve `aria-current`, `aria-label`, `alt`, and `<title>`/`<meta name=description>`
  when you touch a page. `alt` is a sentence about what's in the photo — never the frame
  number, and `alt=""` if there's nothing to say (the caption covers it).
- Room pages are for visitors. Setup steps, filenames, API keys and "replace me" copy
  belong in `README.md`, not on a page family reads.

## Verifying a change

There is no build. There is a test runner, `.github/checks.mjs`, and CI runs all of it
on every push.

**Before a push, run `node .github/checks.mjs --changed`.** It runs the suites for the
areas that differ from `origin/main` (commits, edits and new files) plus the quick
sitewide ones, and finishes in about a minute for most work. `--list` prints what
would run without running it. A plain `node .github/checks.mjs` runs every quick suite,
one per core: about 23 minutes on 2026-12-03, nearly all of it the People Sandbox's
simulations. Run the full set when you changed something shared (`effects.js`, the
runner, a workflow; `--changed` does this itself for the runner and workflows) or
when Ric asks. `--slow` adds the games' simulations, the universe Lab and the People
Sandbox's presets; `--only <name>` runs suites by name; an unknown flag prints the
usage. `--changed` was added 2026-12-06 so a one-line room fix stops costing 23
minutes. A suite it misses is still caught by CI on the push.
Then serve the folder and open the pages you touched.

The runner (and `.github/workflows/checks.yml`, which runs it) was added on
2026-09-23 because there were 43 test files here and **nothing that ran them** —
they all passed, and three live bugs were still found by hand in code with tests
either side of the hole. Quick suites are a second; the two games' simulations
take minutes and need `--slow`. **Add a test, add it to that list**, or it joins
the pile that used to pass.

The first suite in it parses every inline `<script>` on every committed page
(`.github/test/inline-scripts.mjs`). It exists because on 2026-09-24 a single
line break written into a string literal stopped the terminal's page running at all,
with every other suite green — none of them loads the front door.

```sh
node .github/checks.mjs --changed  # the suites for what you touched
node .github/checks.mjs            # every quick suite; --slow adds the simulations
python3 -m http.server 8912 --bind 127.0.0.1
```

Or one suite at a time:

```sh
node kondrite/test/smoke.js      # syntax, transport, room service
node kondrite/test/campaign.js   # headless play-through of all three missions
node worker/test.mjs     # worker rules: auth, strava, media, todo, movies
node projects/climbing/test/parse-parity.js  # build-data.py and climb-parse.js agree
node projects/universe/lab-check.mjs      # the universe Lab: seam, books, seeds (~30s)
node people-sandbox/test/world-builder.test.mjs   # seven actual days per People preset
node people-sandbox/test/time-food.test.mjs       # daily rations and identical frame/hour/batch timelines
node physics-sandbox/test/physics.test.mjs       # physics settings, presets and conservation (seconds)
node physics-sandbox/test/breakup.test.mjs       # fracture/shedding: mass, momentum, energy and capacity (quick)
for t in offramp/test/*.test.js; do node "$t" || break; done
for t in atlas/test/*.test.mjs; do node "$t" || break; done
```

`offramp/test/motive.test.js` and `sim.test.js` take a couple of minutes each —
they are simulations, not unit tests. Let them finish.

Served from a plain static server, `/climb`, `/media`, `/log` and `/strava` all 404:
those are Cloudflare Worker endpoints, and on `localhost` the client asks the origin it
was loaded from first. Those 404s in the console are expected and are **not** the bug you
are looking for. **But a local preview is not sealed off from production.** The
climbing pages (`projects/climbing/climb-host.js`) and Entertainment (`room.js`) then
fall back to the live Worker on purpose, so a local page shows live data — and a
sign-in or a write made from it reaches the real Worker. The training pages do not fall
back; they show the committed history. (Corrected 2026-10-29, bug sweep D4-4.)

## Quick verification checklist before you finish

- [ ] All internal links resolve (files exist; current page marked `here`).
- [ ] The menu label set is identical across all room pages.
- [ ] A new page loads `assets/clean-address.js` in `<head>` and `assets/visit.js` (or is left out on purpose — see `worker/README.md`).
- [ ] A new game loads `assets/plays.js` and tells it of rounds (`worker/README.md`, "Inside the games").
- [ ] A new room is in `ROOMS`; a new project is in `PROJECTS` **and** linked from
      exactly one room **and** loads `relay-return.js`.
- [ ] Any `data-egg` you added has a matching entry in `relay-return.js` and a line in
      `EASTER_EGGS.md`.
- [ ] Page still opens as a static file — no console errors, no external requests
      beyond the GitHub API calls that already exist, the OpenStreetMap tiles in
      the training page's run detail, Studies' ClinicalTrials.gov fallback and the
      weather room's providers, NOAA's AWS buckets and its map servers (the
      backup mosaic, and NHC's tropics), ECMWF's open data
      (Google Cloud and AWS), Pro's map lines from Natural Earth on GitHub,
      Pro's terrain from the Terrain Tiles on AWS, the Met Office's UKMET
      on AWS and NSF NCAR's ERA5 on AWS among them (below).
- [ ] Looks right at mobile width.
- [ ] Didn't add location data, extra repos, or a build step.
- [ ] The relevant test suite above still passes.
- [ ] The docs say what is now true: this file, `README.md`, the nearest README and
      `EASTER_EGGS.md` are updated for anything you added, moved, renamed or removed.
