# Notes for AI assistants working on Terminal

This file is for any LLM/agent asked to change this site. Read it before you touch
anything. `README.md` covers what the site is; this file covers **how to work on it
without breaking the concept or Ric's rules.**

## What this project is

Ric Massey's personal website for friends and family. The concept: **"it's literally
my own internet."** The home page (`index.html`) is **the front door** — a portal: quick stats, the
room people use most, and every room by subject, most used first (see "The front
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
  `.github/test/agents-size.mjs` fails if this file passes 45 KB.
- **`README.md`** — the room table and anything a visitor-facing description depends on.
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
latest.js, notes.js         the newest additions (the front door's "Newest", the terminal's `latest`) and the terminal's transmissions (hand-edited)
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
projects/<name>/            sub-projects, and room data that has a generator next to it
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

| You are touching | Read first |
|---|---|
| `projects/catacombs/` | `projects/catacombs/AGENTS.md` |
| `projects/world-builder/` (People Sandbox) | `projects/world-builder/AGENTS.md` |
| `projects/physics-sandbox/` | `projects/physics-sandbox/AGENTS.md` |
| `projects/universe/` | `projects/universe/AGENTS.md` |
| `projects/kondrite/`, or OFFRAMP's simulations | `projects/kondrite/AGENTS.md` |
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
| `gaming.html`'s covers and clips, `assets/games/` | `docs/agents/gaming-art.md` |
| sitemap, `robots.txt`, `og:` tags, share cards, `about` | `docs/agents/sharing.md` |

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

## The menu system (read this before editing any nav)

There is intentionally **no shared nav component**. Each page has its own `<nav>` whose
*styling* is native to that room, but they all expose the **same rooms with the same
labels** so navigation stays predictable:

```
terminal · orrin · psyche · climbing · training · cs · weather · exploration · gaming · captures · entertainment
```

**This set matches the home page's `#dir` listing on purpose.** The room navs used to
carry different sets in different places, so the site said two different things about
what it contains — a visitor landed on the terminal, saw one list, clicked into a room
and was offered another. `cs`, `val`, `log` and `map` are out of the nav for the same reason
they're out of `#dir`. Those pages still *carry* the nav (with no `.here` marked, since
they aren't in it) rather than dropping it like `map.html` does — losing the way out of
a room is worse than an unhighlighted bar.

**The mobile menu is shared behaviour, not shared styling.** `installRoomMenu()` in
`effects.js` finds `nav[aria-label="Terminal rooms"]`, injects a `.roomnav-toggle` button
before it, and toggles `.roomnav-open` on the nav. Each page styles `.roomnav-toggle`,
`nav[data-roomnav]` and `nav[data-roomnav].roomnav-open` in its own `<style>` — that's
where the room's look lives. **A page that doesn't style `.roomnav-toggle` gets a bare
grey browser button beside its nav on every screen size** — Entertainment and the
Library did until 2026-10-22, and it pushed `captures` off the edge of a laptop
screen. Hide it (`display: none`) at the widths where the whole nav fits. Tap targets in the open menu must be at least 44px tall.
With JS off nothing is injected and the nav renders exactly as it always did.

- `href` targets and link text are **identical on every page** — only the CSS differs.
- **Settled 2026-11-12: the room is `psyche`.** It answered to both for months — the
  front door and `ls` said `/mind` (its `name` in `ROOMS`) while the navs, the file and
  the page's own `<title>` said Psyche. `psyche` won because everything except that one
  array already said it; the `ROOMS` name changed and nothing else had to.
  `PAGE_ALIASES` now maps `mind` → `psyche`, so both words still work. **`Mind` is still
  a shelf on the front door** — a category holding Psyche, Studies, State of Mind and
  the criteria reflection — and that is a different thing from the room; don't
  "fix" it to match.
- A link that says **terminal** goes to `terminal.html` — every room nav's `terminal`
  entry, the "RIC'S TERMINAL" brands, the "← Ric's Terminal" controls, the 404's way
  back. A plain home link (the climbing and training bars' `↑ all rooms`) goes to
  `index.html`, the front door; `effects.js` normalizes those to the clean directory
  root when served over HTTP. `projects/relay-return.js` still reads a page's
  `data-home="…/index.html"` and turns it into the terminal.html beside it, so those
  attributes stay as they are. Do not hardcode
  a deployment subdirectory or domain.
- The current room is rendered as a `<span class="here" aria-current="page">` (not a
  link), positioned in the same spot in the list as its `<a>` on other pages.
- Each `<nav>` carries `aria-label="Terminal rooms"`.
- `map.html` is deliberately left out of the room menus entirely.

**`val`, `log`, `map` and `workbench` are deliberately unlisted** — in `#dir` *and* in
the room navs (the front door, `index.html`, is the one exception, by Ric's word on
2026-10-16: it shows ATLAS). They are the thin rooms and Ric does not want the front door advertising work
that isn't done. They are *not* removed: `ls`, `tree`, `find`, `open <room>`, typing
the room name and the plain URL all still reach them, and Tab completion offers all
of them. Don't "fix" this by putting them back.

**The rule cuts both ways, and on 2026-11-12 it was applied in both directions.**
`cs` had been unlisted since it was thin, and had quietly become one of the deepest
rooms on the site — every match, a 2D replay of every round, a page per player — while
`workbench` was in every nav holding one item and a card reading "Empty slot". So the
nav was saying the opposite of the rule. `cs` is listed now and `workbench` is not.
That is the moment the paragraph above means by "if one gets built out properly":
**when you list or unlist a room, the `ROOMS` array and all thirteen room navs change
together**, or the site says two different things about what it contains again.

**There is one room list, in `terminal.html`.** The `ROOMS` array near the top of its script
is the single source for the `#dir` markup (rendered from it), `PAGES`, `ls`, `tree`,
`find`, `random` and Tab completion — these used to be five hand-maintained copies that
drifted (two typos lived in the page twice each). Add, rename or unlist a room by editing
`ROOMS` and nothing else in that file: `listed: true` puts it on the front door,
`locked: true` marks it `[LOCKED]` and keeps it out of `random` and completions.

`locked` means the room is a dead end. No room carries it today: `map` did, long after
ATLAS was live and `map.html` said `status: ONLINE`, so `ls` called it "being built",
`tree` printed `[LOCKED]` and Tab completion skipped it — all untrue, and cleared on
2026-09-24. Being *unlisted* is a separate flag and `map` keeps that one. Put `locked`
back only on a room that really answers nothing.

**There is a second list too: `PROJECTS`.** `ROOMS` covers the rooms; `PROJECTS`, right
below it, is what `projects`, `open <shortcut>`, `find` and the project branches of
`tree` read. Linking a project from its room is only half of shipping it — if it is not
in `PROJECTS`, the terminal cannot see it at all. (`projects/how-big-everything-is/` was
live and linked from Exploration for weeks with no entry here, so `open scale`, `find`
and `projects` did not know it existed; that was a bug, fixed 2026-09-24.)
(The boards page is the one deliberate exception: it stays out of `PROJECTS`
and answers to its own `tension` / `kilter` / `boards` / `woodshed` commands instead.
It is called Boards now; `woodshed` still works because that is what the
easter-egg notes have told people to type for years.)
(`projects/universe/` is in `PROJECTS`, under `universe`, with no room card yet on purpose. Everything about it — the viewer, the Lab and the World, the standing world in `runs/eternal/` that must never be deleted — is in `projects/universe/AGENTS.md`. Read it before touching anything in there.)

**The terminal's search (`find`) and its three command lists** have rules of their own: read `docs/agents/terminal.md` before changing `terminal.html`'s shell or `assets/terminal/`.

Per-room nav treatments (class on the `<nav>`):

| Page | nav style | class |
|---|---|---|
| orrin | synaptic pill switcher | `nav.cortex` |
| psyche | psychological case-file tabs | `nav.case-tabs` |
| climbing | its own section bar — see below | `.climbtop` + `.climbnav` |
| training | its own section bar — see below | `.traintop` + `.trainnav` |
| cs | CS2 main-menu strip (white underline) | `nav.mainmenu` |
| val | VALORANT client tabs (red underline) | `nav.clienttabs` |
| weather | frosted-glass pills over the sky | `nav.glass` |
| exploration | star-chart waypoints | `nav.starchart` |
| gaming | understated top-bar text links | `nav.launcher` |
| workbench | blueprint sheet-index chips | `nav.sheets` |
| captures | darkroom film strip | `nav.filmstrip` |
| entertainment | cinema marquee tab strip (bulbs under the current room) | `nav.marquee` |
| log | newspaper section bar | `nav.sections` |
| index | terminal directory listing + `ls`/`open` commands | `#dir` |

**Two rooms have grown into sections and carry their own bar instead.** Climbing and
training are no longer one page each: climbing is seven pages under
`projects/climbing/`, training is four — home at the root, then calendar,
workouts and trips under `projects/training/`. Both replaced the
room nav with a two-strip bar of their own — a terminal line carrying the way back up
(`↑ all rooms`), and under it the section's own tabs. Climbing did this first; training
followed it deliberately on 2026-09-18, because two rooms in one house should not move
differently when you cross between them.

So the room-nav rules above do **not** apply to those two, and this is the one place the
"identical label set on every page" line is knowingly broken. What replaces it is the
`↑ all rooms` link: the way out of the room is still one tap, which is the thing that
rule exists to protect.

Each bar is built once and each page declares only which tab it is on:

```
<script src="assets/climbing/nav.js" data-nav="log"></script>
<script src="assets/training/nav.js" data-nav="calendar"></script>
```

Both read the site root off their own `src` rather than `location.pathname`, because the
dev server, a `file://` open and Pages disagree about the path and the script's own URL
is the one thing right in all three. Styling is `assets/climbing/nav.css` and
`assets/training/nav.css`; the sections' page styles are `assets/climbing/climbing.css` and
`assets/training/training.css`. That is a shared stylesheet **within one room**, which is what
hard rule 3 forbids doing **across** rooms — the two bars look different from each other
on purpose, and neither resembles any other room.

`effects.js` injects its mobile room menu wherever it finds `nav[aria-label="Terminal rooms"]`,
and those eleven pages carry none, so it quietly does nothing there. That is correct: both section bars scroll
sideways under 820px instead.

**If you add, remove, or rename a room:** edit `ROOMS` in `terminal.html` (that covers the
directory, `ls`, `tree`, `find` and completion in one place), then update the `<nav>` on
**every** room page, the table in `README.md`, and this file. Keep the label set in sync
everywhere — the navs must agree with each other *and* with the front door.

## Being found, and being shared

Sitemap, `robots.txt`, share cards, the first-visit shelf and `about`: read `docs/agents/sharing.md` before touching any of them or adding `og:` tags.
## Projects and photos

- **Sub-projects** live in `projects/<name>/` (or a single `.html`) and are **linked
  from the room that fits them — from exactly one room.** Current: `spacetime`,
  `how-speed-affects-time`, `how-big-everything-is`, `physics-sandbox` and `world-builder` → Exploration;
  `autism-reflection.html`, `state-of-mind-line` and `psyche/studies.html` → Psyche; `siege-conductor` →
  Workbench; the nine browser games (listed below), `farlight`, `offramp`, `kondrite`, and `starfield` → Gaming; `climbing`
  → Climbing (including the unlisted `climbing/board.html`); `training` is
  room data rather than a page (`apex` was too, until it was parked). Each is self-contained and may carry its own assets/fonts;
  the "no dependencies" rule is for the terminal's own room pages, not embedded projects.
  Keep their internal links relative.
- **Spacetime is four lessons, not four exhibits** (Ric, 2026-10-31: "I want it to be
  a tool used to teach and understand these things"). Each chapter is a long page of
  parts, a figure in each, ending in questions; they share `projects/spacetime/lesson.css`
  and `lesson.js` within the project. Every number on them is computed on the page or
  sourced at its foot. Read `projects/spacetime/README.md` before changing one.
- **Moving a project means removing the old card, not just adding the new one.** When
  the games moved to Gaming, `workbench.html` kept FARLIGHT, KONDRITE and Interstate 40
  as bench items and `exploration.html` kept Starfield as MODULE 004 for weeks, so four
  projects were advertised from two rooms each — and the Workbench copy for Interstate
  40 described a version of OFFRAMP that had not existed for months. Those cards came
  out on 2026-09-24; the Workbench is Siege Conductor and an empty slot, and Exploration
  is five modules and a berth (World Builder took the fourth on 2026-11-12; when it
  split on 2026-11-25 the Physics Sandbox became the fourth and the People Sandbox the fifth).
- **World Builder split into two projects on 2026-11-25**: the Physics Sandbox (`projects/physics-sandbox/`) and the People Sandbox (`projects/world-builder/`). Each has its own `AGENTS.md`; read it before touching either.
- **Catacombs** (`projects/catacombs/`) is a game being built and is unlisted. Its rules are in `projects/catacombs/AGENTS.md`; read it first, and ask Ric before making anything there.
- **`projects/dads-race/` (HERMISCUS) is the other project with no room.** It is the
  crew app for Dad's race, mostly built by Ric's sister, and the only way in is the
  undocumented `hermiscus` terminal command — like the boards, don't promote it. **The
  website only ever runs its demo**: the real Supabase key lives in the git-ignored
  `shared/config.local.js`, loaded on localhost only, and with no key the app runs on the
  made-up `shared/demo-data.js`. Never commit the key, the project address, or real race
  data (lodging, addresses, notes) — its `tests/auth-security.test.cjs` goes red if you do.
  Read its `README.md` first.
- **Every standalone project HTML page needs a visible route back to the terminal.** Use
  `projects/relay-return.js` with the correct relative `src` and `data-home` paths so the
  fixed “← Ric's Terminal” control works from desktop and mobile. The optional `data-egg`
  value may add a project-themed typed easter egg — but **the value has to exist in the
  `eggs` map inside `relay-return.js`**, or the page declares an egg that silently never
  fires. `projects/offramp/index.html` declared `data-egg="offramp"` for months with no
  `offramp` entry; it has one now (`exit`). A typed egg on a game page must avoid the
  letters that drive it — no W, A, S or D on OFFRAMP. Every egg also belongs in
  `EASTER_EGGS.md`.
- **Photos** go in `photos/`, web-optimized (resize to ~1600px, convert HEIC→JPG). Do
  **not** commit full-res originals — they belong in `_photo-originals/`, which is
  gitignored. `captures.html` reads a `FRAMES` array; `climbing.html` rotates a few as
  a hero banner. If you add photos, optimize first (`sips -Z 1600 -s format jpeg …`).
- **The album is served from R2, and Captures opens on thirty chosen frames.** The rules are in `projects/photos/AGENTS.md`.
- **KONDRITE**: the games play without signing in; `projects/kondrite/game/` is the game in chapters whose `<script>` order is the program. Rules in `projects/kondrite/AGENTS.md`, including the simulation-numbers rule that OFFRAMP shares.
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
in `latest.js` and are announced in exactly one place: "Newest" in the front door's quick
stats (`index.html`), and the terminal's `latest` command opens the newest. The terminal
itself carries no banner and no welcome copy any more (Ric, 2026-10-17: "remove the
notifications") — it boots straight to the shell; don't put either back. Every room used to carry one in its own native style; they don't any
more, so an addition is not repeated eight times. The per-room support is still in
`latest.js` (`data-latest-room` for a room's own wording, `data-latest-skip-linked`
to pass over an item the page already links to outside its `<nav>`) — if a room
takes a banner back, use it. Give each entry the `room` it belongs to and **keep that
value right when a project moves** — KONDRITE, FARLIGHT and Starfield sat filed under
`workbench`/`exploration` for weeks after moving to Gaming, which was harmless only
because no room carried a banner; they say `gaming` now. `latest.js` is also the thing
that goes stale quietest: the Gaming room, the KONDRITE campaign and ATLAS all shipped
without an entry and the front door announced older things over them until 2026-09-24.
If you ship something family would care about, put it at the top of that list the same
day. `orrin.html` is self-updating — leave its GitHub data logic
alone unless fixing a bug. Its "HEADS UP — this page is generated by an LLM" banner came
off on 2026-10-22: Ric read the page through ("I have looked into it"). Don't put it back;
if a later rewrite needs checking, ask him rather than warning visitors. Its PROGRESS NOTES region is the one written part: `orrin-updates.js`, newest
first, plain English, appended after each Orrin run or build by
`scripts/site_update.py --publish` in the orrin_v3 repo. That script pushes only
its own note (a commit on top of `origin/main` in a throwaway worktree), so it is
the one thing allowed to publish without waiting for the rest of the checkout.
`.github/test/orrin-updates.mjs` checks the shape; `href` must stay inside
`ric-massey/orrin_v3` (hard rule 2).
Its IS ORRIN RUNNING? region reads the `orrin-status` Worker (`projects/orrin/server/`,
deployed 2026-10-06). The producer that feeds it is `projects/orrin/producer/push_status.py`:
it runs on the Orrin machine, reads his state files read-only and pushes once a minute
with the token in `~/.config/orrin-status/token` (never in this repo). It needs a named
User-Agent (Cloudflare bans `Python-urllib`, error 1010) and a CA bundle (python.org
builds ship none) — both handled in the script. `systems.html` and `updates.html` are legacy redirects, not
rooms.

**Weather** (`weather.html`, `weather-pro.html`, `projects/weather/`, `assets/weather/`): read `projects/weather/AGENTS.md` first. It holds the rules for both pages, every external host the room uses, and its own hard rule 1 (no place in the repo, ever).
**One account for the whole site lives in ATLAS's Supabase project.** Since
2026-09-23 anybody may sign up at `account/` (terminal: `login`), the account
arrives as a request, and Ric approves it and ticks which pages it opens —
ATLAS, HERMISCUS and Studies' trial alerts today. The lock is `has_page_access()` in the database;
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

There is no build. There is a test runner — `node .github/checks.mjs` runs every quick
suite in the repo, side by side, one per core (the 2026-12-03 run took about 23 minutes here,
with Catacombs' full walk the longest; the nine-minute timing from 2026-11-23 is superseded; `--jobs 1` runs them in
turn, and an unknown flag prints the usage instead of running anything) and `--slow` adds the two games' simulations, the
universe Lab's pre-flight and the People Sandbox's presets —
and CI runs it on every push. So verification is: run that, serve the folder, and open
the pages you touched.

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
node .github/checks.mjs            # every quick suite; --slow adds the simulations
python3 -m http.server 8912 --bind 127.0.0.1
```

Or one suite at a time:

```sh
node projects/kondrite/test/smoke.js      # syntax, transport, room service
node projects/kondrite/test/campaign.js   # headless play-through of all three missions
node worker/test.mjs     # worker rules: auth, strava, media, todo, movies
node projects/climbing/test/parse-parity.js  # build-data.py and climb-parse.js agree
node projects/universe/lab-check.mjs      # the universe Lab: seam, books, seeds (~30s)
node projects/world-builder/test/world-builder.test.mjs   # seven actual days per People preset
node projects/world-builder/test/time-food.test.mjs       # daily rations and identical frame/hour/batch timelines
node projects/physics-sandbox/test/physics.test.mjs       # physics settings, presets and conservation (seconds)
node projects/physics-sandbox/test/breakup.test.mjs       # fracture/shedding: mass, momentum, energy and capacity (quick)
for t in projects/offramp/test/*.test.js; do node "$t" || break; done
for t in atlas/test/*.test.mjs; do node "$t" || break; done
```

`projects/offramp/test/motive.test.js` and `sim.test.js` take a couple of minutes each —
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
- [ ] A new page loads `assets/visit.js` (or is left out on purpose — see `worker/README.md`).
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
