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

- **This file** — if you added, moved, renamed or removed a page, room, project, file,
  route, rule or command, fix every line here that mentions it. A rule here that the
  code no longer follows is worse than no rule: the next agent will "fix" the code back.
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
photos/                     web-optimised photos, EXIF stripped (hard rule 1) — served from R2, see below
projects/<name>/            sub-projects, and room data that has a generator next to it
worker/                     the one Cloudflare Worker (deployed as training-log) — see its README
atlas/, account/            ATLAS and the site account — an app, not a page: see atlas/README.md
visitors/                   the private visitor counter; every page loads assets/visit.js (worker/README.md)
docs/                       notes, audits, mockups and plans about the site, not part of it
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
(`projects/universe/` is **in `PROJECTS` as of 2026-11-05**, under `universe`, with
`relay-return.js` — this paragraph said to add it "in the same change that ships its first page,
not before", and that is the change. The page is **`projects/universe/viewer.html`**, a lattice
inspector, and it is an **instrument rather than a world**: it reads frozen runs of the Lab (or seeds
a lattice of its own) and lets you open any hexagon field by field, and **nothing on it steps
forward in time.** Do not describe it as a running simulation — the project's own rule 11 is "don't
trust a pretty picture", and the page says this on its face. **It has no room card yet** (Ric,
2026-11-05: "don't have to make a place on the main page yet"), so the terminal is the only way
in. That is deliberate, and it is not the how-big-everything-is bug repeating — there the project
was unreachable because nobody had listed it; here it is reachable by name and the room card is
pending on purpose. **There is an engine now** (2026-11-05): `lab.mjs` is the Lab — four of the
five laws, no gravity, on a 258 × 258 hexagonal torus in event-driven time, asserting every
conservation total — with `constants.mjs` (every physics constant; it refuses to run on an unchosen
one) and `lab-check.mjs` (`node lab-check.mjs`, thirteen checks, about 30 seconds). `snapshot.mjs`
freezes a Lab run into `runs/` for the viewer, `wave.mjs` is a measurement harness over copies of
the engine, and `rejected/` keeps the mechanisms that came out, with the numbers that removed them (one, the momentum wave, has since come back). Law 1 steps by a tracked position inside each hexagon since 2026-11-06, so matter travels at its real heading.
**There is a second engine now, the World** (2026-11-07): `world.mjs`, with `world-check.mjs`
(`node world-check.mjs`, seventeen checks, about 12 seconds) and `world-run.mjs`, which runs it and
reads chemistry, cooling and a skin-to-core temperature gradient off the run. It is the same four
laws in **ticked** time on a **bounded sheet** — not a torus — and a quantum of radiation that steps
off an edge is gone and counted, which is the World's only energy sink. **Gravity is in neither
engine as of 2026-11-08**, and that is a decision rather than a gap: Ric settled that one hexagon is
one atom ("think about how much DNA gets affected by gravity. And how many atoms are in DNA"), and at
that scale a whole sheet's self-gravity is about 10⁻²⁴ of one of its own bonds. `world-stream.mjs`
serves a run that is still happening to the viewer's Live World tab, on the wifi or through the
Worker's `/universe` route (`projects/universe/STREAMING.md`); the relay needs the **Deploy Worker**
workflow run once, because that route is newer than the deployed Worker. `census.mjs` and
`collide.mjs` measure the Lab's clusters and what they do when two of them meet.
**A World can be left running since 2026-11-09** (Ric: "i wanted to start a world and let it run and
check in on it every once in a while with the chance of something crazy happening"):
`projects/universe/run-world.cmd` starts one that lives in `projects/universe/runs/eternal/` — a
folder that is **gitignored, is the only copy of a run that may be days old, and must not be deleted
or committed** — saves it every five minutes, picks it up at the same tick, keeps a journal of what
happened (`journal.mjs`) and shows it on the viewer's Live World tab. `autostart.ps1` starts it with
Windows. That work also found the World had never had law 1's collisions, so every World number
before that date is superseded; `projects/universe/HOW-WE-DECIDED.md`, *A world that is left
running*, has all of it. Editing `world.mjs` or `constants.mjs` changes the physics under a standing
world from its next start, so say so to Ric first.
Around that: docs — a spec and work list (`README.md`), agent rules, a per-law statement
(`THE-LAWS.md`), the record of how each law was decided (`HOW-WE-DECIDED.md`), a design note on
the two runs, a sources file — and **five screening tools**, each run by hand: `screen.mjs`
(`node screen.mjs`) scores candidate forms for the bonding law over all 65,025 pairs of kinds,
`radiate.mjs` checks that radiation across vacuum obeys the second law and that energy accounting
closes exactly, `momentum.mjs` enumerates collision outcomes to settle how momentum is stored,
`budget.mjs` enumerates every field allocation that fits in the hexagon's word, and `orbit.mjs`
answers whether anything orbits, how strong gravity may be, where a pull smaller than one unit
is kept and how a step on the lattice should be chosen. `lab-check.mjs` runs in the slow lane of `.github/checks.mjs` (`--only universe --slow`) and in
`simulations.yml` whenever `projects/universe/` changes. Read `projects/universe/AGENTS.md` before touching anything in there; it has rules
of its own that are the whole point of the project, and Ric set the first one himself:
everything borrowed gets credited in `projects/universe/SOURCES.md`.)

**`find` is a search engine over the whole site** (Ric, 2026-10-30: "make the search
engine in terminal phenominal"). `assets/terminal/search.js` is the engine (UMD, so
`.github/test/terminal-search.mjs` runs it on the real data); `terminal.html` feeds it
`ROOMS`, `PROJECTS`, `assets/terminal/pages.js`, `latest.js` and `notes.js` at once, and
the climbing log, board data, film list and CS matches the first time the prompt is
touched (at once in the front door's hidden frame). Rules that keep it honest:

- **`pages.js` is generated, never edited.** `node assets/terminal/build-pages.mjs`
  reads every tracked page's own `<title>`, description and headings; every page is in
  unless its `EXCLUDE` list says why not (Ric's tools, HERMISCUS, redirects, the CS
  player pages). Add a page, rerun it — the test runs `--check` and goes red otherwise.
- **A new data source is an adapter in `TerminalSearch.from`** plus a row in `DEEP` in
  `terminal.html`, and a kind in the test's "every data source contributes" list. Every
  result's `href` must be a file in this repo; the test checks each one.
- **The ranking cases in the test are promises** (`climing` finds the climbing room,
  `crossfire` finds KONDRITE, `mood` finds the mood model over `moon`). If a data change
  turns one red, find out what took its place before touching the case.
- **Nothing private goes in.** It indexes only files the site already serves publicly;
  don't feed it the Worker's signed-in data, the Garmin export or anything behind a gate.
- Typing something that isn't a command searches for it, after a one-edit near miss of a
  real command (`lss` → `ls`) has been offered instead. Numbers open results.

**The terminal's shell has three lists of commands, and a test that holds them together.**
`HELP` (what `help` prints), `visibleCommands` (what Tab completes) and the `COMMANDS`
table (what answers) are kept by hand in `terminal.html`; `.github/test/terminal-shell.mjs`
fails if one names a command the others do not know, or if a command takes the name of a
room or project (rooms and projects are matched first, so it would never run). An
undocumented command goes in `COMMANDS` and `EASTER_EGGS.md` only. What else that
cleanup (2026-11-10) settled, so nobody undoes it:

- **`#output` is sized to the screen** (`--vvh`, the visual viewport, so a phone's
  keyboard is counted). It was `14em` — eight lines for a 25-line `help` and a search
  that prints sixteen. Don't cap it back down.
- **Lines that list things are printed with `printRow` / `printRich`, not as one string
  with `\n` in it.** A row's name is a link (a room, a project) or a command that runs
  when tapped (`run`), and its words wrap under the words, by a hanging indent (`--in`) —
  not flex columns, which put a line break inside every copied line. On a phone the words
  go under the name (`.stack`).
- **The same lines are drawn by the front door's panel.** `linesFrom()` sends each line's
  segments and its `indent`; `index.html` draws them. The front door also has a `.res`
  class of its own (the film card's badge), so `.term-out a.res` there has to undo it —
  the test checks that it still does. A new class on a segment means nothing on the front
  door unless its `span()` passes it (today: `hl` and `dim`).
- **`#cmd` keeps `autocapitalize="none"`, `autocorrect="off"` and 16px on a phone.**
  Without them a phone types `Is` for `ls` and zooms the page when the prompt is tapped.
- **History is in `sessionStorage`** (`terminal:history`) so it survives `open <room>`
  and Back; never when embedded, where the front door's prompt keeps its own.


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

Added 2026-11-12. The thing this site did not do was stand up away from itself:
**nobody shares a home page.** What gets passed around is one explainer, one game,
one match — and until that date every one of those pages had **no `og:` tags at all**,
so a link to KONDRITE unfurled as a bare URL, while twenty-one other pages all shared
the one terminal screenshot. There was no `robots.txt` and no sitemap either, so a page
nobody had linked was a page nobody could find.

- **`sitemap.xml` is generated** — `node assets/build-sitemap.mjs`, with `--check`.
  `lastmod` is each file's last commit date, which means **committing the sitemap changes
  the dates the sitemap reports**: it is one commit behind by construction. That is fine
  for a hint a crawler may ignore, and it is why there is no `--check` in
  `.github/checks.mjs` — wiring one in would go red on its own commit. Rerun it by hand
  when a page is added or removed. Its `EXCLUDE` list is deliberately *not* the same as
  `build-pages.mjs`'s: a sitemap answers a different question from the search box, and
  each difference carries its reason.
- **The thin rooms are out of the sitemap too.** Keeping `val` and `workbench` out of the
  navs and then handing them to Google would be advertising exactly the unfinished work
  the unlisted rule exists not to advertise.
- **`robots.txt` does not disallow `/projects/cs/p/`, on purpose.** Those pages already
  carry `noindex`, which is the right tool. `Disallow` would stop the fetch — and a link
  preview *is* a fetch — so it would break every unfurl **and** mean the `noindex` is
  never read. Crawlable and unindexed is what is wanted; `noindex` alone does it.
- **Share cards live in `assets/og/`**, one per game and explainer, 1200×630, written by
  `assets/og/build-og.py` from a manifest in that file. `python assets/og/build-og.py`
  draws them; `--tags` writes the `og:` block onto each page and is **idempotent** — a
  block it wrote is replaced whole, a page with og tags of its own (Weather Pro) keeps its
  words and only has its picture swapped. One manifest decides both, so a title cannot
  drift between the picture and the tag. It needs Pillow, which nothing else here does, so
  it runs from a throwaway venv and is not in the checks.
- Where a piece has real art, that art is the card's background (the Arcade's covers are
  real in-game screenshots — see the rule below). Where it does not, the card is
  typographic: a screenshot of a page that is mostly prose is just small grey text. The
  scrim starts a third of the way down rather than at the top edge, because a flat
  darkening turned the game covers into black rectangles.
- **A first visit does not get the family's ranking.** `/popular` is the order *this
  browser* last saw, and a stranger has none — so the front door used to fall back to the
  order measured off Ric's family, which opens a stranger on a forecast for a place the
  site does not know. With no saved order the feed now opens on a **Start here** shelf of
  three: an explainer, a game and Weather (`FIRST_VISIT` in `index.html`). It lasts one
  page load, because the `/popular` fetch saves its answer as soon as it lands. The three
  still appear in their own shelves below, and the shelf is **excluded from `RANKED`** —
  including it put Weather in the phone bar twice and asked `ICON` for a `start` icon
  that does not exist.
- **`about` is a command and a line in the front door's foot.** Every page assumed you
  already knew whose site this was. `CONTACT` in `terminal.html` is the one value to fill
  in; **while it is empty the contact line is left off entirely** rather than printing a
  placeholder. An address goes in that constant *and* in the front door's foot — keep the
  two the same. `about` is in `HELP`, `visibleCommands` and `COMMANDS`, as
  `terminal-shell.mjs` requires.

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
- **World Builder was two sandboxes behind one page, and since 2026-11-25 it is two
  projects** (Ric: "I need you to separate physics sim and people sim into two separate
  projects"). It began as one page with two doors (Ric, 2026-11-12: "One page. It opens. It
  gives two options. Physics sandbox. People sandbox. … You then can choose options for the
  worlds. … Like tons of settings. Then you hit run it opens the world."). The engines never
  shared code, so the split moved files and cut the page in two: **the Physics Sandbox is
  `projects/physics-sandbox/`** (`physics.js`, the Lab, the three probes and their tests),
  and **the People Sandbox kept `projects/world-builder/`** because its TODO, vision, hundred
  tests and most of this file already pointed there. Ric chose that layout, the names
  "Physics Sandbox" / "People Sandbox" and two Exploration cards. Each page opens on its own
  settings, with no chooser. The old addresses still work and must keep working:
  `world-builder/index.html#physics…` is sent on to the Physics Sandbox before anything else
  runs, and `world-builder/lab.html` is a redirect page. In the terminal, `people` (and the
  old `worlds`) opens People, and `physics-sandbox` (or `chemistry`, `lab`) opens Physics,
  because `physics` already belongs to the universe project. The two pages began as one
  page's code and are free to drift apart now; don't share a file between them to "save
  duplication" — that is the coupling Ric asked to remove.
- **The Physics Sandbox (`projects/physics-sandbox/`)** is **its own code** — it shares
  nothing with KONDRITE or `projects/universe/`, and it must not: the Universe project
  forbids a constant anybody can turn, and this page is nothing but. Two rules, in its
  `README.md`: **every setting does something** (the page builds its controls from
  `SCHEMA`, and `test/physics.test.mjs` walks the list and fails on a control that changes
  nothing) and **nothing is scripted** (no rule makes or rewards a copier).
  **The physics world can be built by hand and can react**
  (Ric, 2026-11-13: "how do we make it so emergence is something thats possible? and i
  need a way to place them … and modify hexigons"): a tool row places, throws, erases,
  heats, cools and pins hexagons, and the `shift` setting makes a bond change what a
  hexagon bonds with next, so things react instead of only stick. The README's "Making
  emergence possible" says what was added and — as important — what must not be claimed
  for it. **Self-replication remains an untested possibility** (Ric, 2026-11-13): the
  README and the running world's World tab both say it is neither claimed nor ruled out.
  Don't write that nothing copies itself — that is what the README said until that date,
  and it was a claim nobody had measured — and don't advertise that something does.
  **Shape and a readable sequence make a copier possible** (2026-11-14, Ric: "give each
  hexagon a facing so bonds hold an angle, and let affinity see one neighbour-of-neighbour
  … i doint need things replicating constantly i just want it possible"). Three settings,
  **all off by default**, and a world with them off is byte for byte the world it was —
  `test/shape.test.mjs` holds that: `angles` (a hexagon faces a way, its six slots are 60°
  apart, one slot holds one bond, a straightening spring turns each end), `align` (how
  closely two slots must point at each other for a bond to form — tight means a bond
  needs something else to hold the pair still, which is what makes a template possible
  without anything being called one) and `look` (what a hexagon bonds as depends on the
  KIND it already holds, so a chain carries a sequence). The census now reads a chain or
  a ring along itself (`1-2-3`, `1○2○3`), so counts of "different things" are not
  comparable with any taken before that date. **Nothing has replicated**:
  `projects/physics-sandbox/replication-probe.mjs` is the measurement — the seeded-versus-
  unseeded control from Virgo et al. (2011), run by hand — and at its defaults it reports
  no difference. Keep it that way: don't script a copier, don't reward copying, and don't
  tune the constants until one appears. The straightening spring's sideways lean on the
  pair is load-bearing (without it a bonded world runs 560% hot), and the three papers the
  work was read from are credited in the README — JohnnyVon's splitting signal is
  deliberately NOT copied, because it scripts the outcome.
  **Chemistry with depth** (2026-11-14, Ric: "its chemical context is shallow still"): three
  more settings, all off by default and byte-identical off — `bondsPer` (valence 1-2-3-4-3-2-1
  and pull along rows of seven, Pauling's square-of-the-gap bond strength; all arithmetic on
  the kind's number, never a table), `barrier` (climbed both ways, lower for slots already
  lined up, which is the only catalysis there is and nothing names it) and `settle` (forming
  and breaking as one Metropolis step and its reverse, paid from a pool of about 60 mass).
  `chemistry-probe.mjs` is the measurement, run by hand: van 't Hoff slope 102% of the bond
  energy, mass action within 10%, a barrier moving the balance by about 6%. Two rules that
  are load-bearing and look optional: a settling step and its reverse are judged at ONE
  temperature (the pool's with the bond absent) — judging at the moment's temperature gave
  91% and let a barrier move the balance by a quarter — and the heat comes from the pool,
  not the pair (the pair alone gave 1.8 where the answer was 4). Re-run the probe after
  touching any of it. A moving bonded world drifts upward in energy through the integrator
  and the collision push-apart; that predates all of this and is written up in the README,
  not hidden. A fourth, `charge` (Ric: "a structure's arrangement changing how it
  attracts"): bonds move charge to the harder puller, unbonded charges feel a smoothly cut-off
  Coulomb pull out to three hexagons, and every bond event pays for the charge it moves (pool
  when settling, so detailed balance holds). Measured honestly: wiring matters (lopsided 1-7
  pairs stick 3x more than 1-1 + 7-7), bend alone barely does (straight and bent 1-6-1 equal).
  Do not tune constants until bend matters; that would be scripting the answer.
  Five more (Ric: "do all 5"), same rules: `shapeBy` (VSEPR on six slots — kind 6 comes out
  straight in 2D, on purpose), `stick` (dispersion, flat inside touching so it never touches
  bond books), `ions` (whole charges as energies of a state, so jumps balance), `swap` and
  `order` (settling only; judged at the halfway temperature so each balances its reverse) and
  `fuel` (deliberately unbalanced — the drive). Fuel does nothing without a barrier: measured,
  the energy only warms the world. Do not "fix" that by making fuel stronger; the barrier is
  the physics. Every new step is in the all-on books test to 1e-9.
  **Motion and heat** (same day, "do it" to fixing the foundation): velocity Verlet with the
  step run whole before collisions and bonds see it, dampers that count what they take,
  collisions that pay for their push (heldAround), and Langevin on every hexagon plus the
  matching kick on every damper, so heat and motion are one temperature. This changed every
  world. Load-bearing and easy to undo by accident: the matching kicks (without them
  van 't Hoff reads 117%), and running the whole Verlet step before touch() (with collisions in
  the middle, drift was 100x worse). van 't Hoff should read B - T/2, not B; the old 102% of B
  was two errors cancelling. `matter-probe.mjs` holds Arrhenius (96-99%) and boiling against
  Clausius-Clapeyron (97%). Re-run both probes after touching motion or heat.
  **Form** (same day): shape now follows bond order (shapeMask(c, pi): pi bonds take a direction
  away; order changes only if both ends' bonds fit the old AND new shape, which keeps balance).
  Occupied space, orientation by charge and saturation needed no new rule and are measured in
  chemistry.test.mjs; do not add a "steric" rule — collisions already are one.
  **The Lab** (`lab.html`, `lab.js`, `lab-core.js`; Ric: "a hexagon grid pops
  up … test each individual property"): build a setup exactly, type kinds in (`kindsDef` in
  physics.js — the one place kinds are looked up, on purpose), run it, or run it as an
  experiment against a loose control with each rule off in turn. lab-core.js is the only place
  a setup becomes a world; keep the page and tests going through it. Experiments run on
  the grid where they can be watched, not in a hidden worker (Ric asked for that). Without
  `kindsDef` the engine must stay byte-identical (lab.test.mjs holds it).
  **Physics numbers are typed as well as slid** (Ric, 2026-11-12: "you can type one",
  after pushing a particle above a billion). Sliders keep their convenient sweeps; actual
  numeric limits live on `SCHEMA.inputMin` / `inputMax` and `clean()` uses those for typed
  values and shared links. Do not clamp custom experiments back to the slider limits or
  round decimal entries to slider steps. Place/Throw take a typed mass multiplier; the
  inspector accepts mass, temperature and both velocity components. Keep these ordinary
  controls without promotional copy (Ric: "dont say this is a feature its intuitive").
  **Bodies can fracture and shed material** (2026-11-12, Ric: "yeah add it in please make sure
  it matches with the look of everytrhing else"). `breaking`, `toughness`, `fragmentMass` and
  `meltTemp` live in the existing Collisions/Heat groups. Size alone never causes breakup;
  impacts and excess heat must pay for both fracture work and fragment motion. Fragments
  use the same hexagon renderer and share spare capacity with hand placements. The nearest
  README records the accounting and limits; `projects/physics-sandbox/test/breakup.test.mjs`
  checks mass, momentum, energy, bonds and capacity in the quick lane. Do not replace this
  with disappearing bodies or free explosions. The World's existing energy bar includes
  **spent breaking**, the cumulative irreversible work of fracture.
  **It is not on the front door or in `latest.js` yet** — it has an Exploration card and
  the terminal's `physics-sandbox`; the front door waits on Ric having looked at it.
- **The People Sandbox (`projects/world-builder/`)** is **its own code** — Ric: "this is
  not going to open Kondrite. Those were just the already written code that you could look
  at to get an idea of what I wanted" — so it shares nothing with KONDRITE. Three rules, all
  in its `README.md`: **every setting does something** (the page builds its controls from
  the engine's `SCHEMA`, and the test walks the list and fails on a control that changes
  nothing); **nothing is scripted** (no function starts a war, a famine or a breakaway on a
  timer — KONDRITE's rule, "nothing forced or faked", carried over); and **what people say
  reports what just happened between them, never causes it**. No AI model talks for them
  and none should be wired in: the lines are templates over real exchanges, which is why
  hundreds can talk at once for free.
  **It is not on the front door or in `latest.js` yet** — it has
  an Exploration card and the terminal's `people` (or `worlds`), and the front door waits on Ric
  having looked at it (it needs a `POSTS` entry, a shelf and a picture when it goes).
  **The People UI was rebuilt on 2026-11-25** (Ric, 2026-11-24: "it needs a complete revamp"; then
  "Do all of Number 21"): TODO 21b to 21g, Ric's answers written into item 21, the README's "The
  People page, rebuilt". `UI-REVAMP.md` is the analysis it came from and section 6 (21a) is what each
  screen shows first. Rules it leaves: **faction colours are the page's** (`giveColours`, Okabe–Ito
  with a letter per faction) — never read `f.colour` for drawing and never change `COLOURS` in
  people.js to suit the page; **the keeper may remember but never write** — pins, their rows, firsts,
  run-until and the log of the visitor's changes live in `people-host.js`, and
  `test/watching.test.mjs` holds a world watched that way equal to the world unwatched; **run-until
  cuts the time handed to the engine, it never skips or forces a step**; **the log of changes
  (`actions`) is the one record of them**, which item 19 and 21h save — do not start a second;
  **a setting's layer (Start, Customise, Model) is in `ESSENTIAL`, `MODEL` and `FAITH_PARTS` in
  `index.html`**, the test holds every "as before" setting to a list, and a new setting goes on one
  of them; **a link names settings by key**, so moving a control between layers changes no link.
  21h (saving) waits on item 19. Read the README section and TODO 21 before changing the People page.
  **An edit pass on 2026-11-26** (README, "The world under glass"; Ric chose editing what is there
  over a new look): on a laptop the map is the whole run screen and the bar and panel float over it,
  with the land fitted to what they leave clear; Factions has no legend; the Inspector is not a tab
  but what the panel becomes on a tap. Don't put the legend or an Inspector tab back.
  **The land fills the screen, and a phone has its own run screen** (2026-11-29; README, "The land
  fills the screen, and a phone of its own"; Ric: "make a ui for phone specifically"): `fit()` covers
  what the glass leaves clear (`fit(true)` is "Whole world"); Rules moves into ⋯ under 1,500 px so
  the date is never cut; on a phone the map is the whole screen and the panel is a sheet with three
  resting places (`sheet`). `narrow()` and the CSS share one phone query; keep them the same. The
  layers have their own button, never back in ⋯ (a pill with a sideways row on a phone); a finger's
  tap reaches 24 px far out; and **a world opens at 16×** (the Clock's default), not 1×.
  **Its type is Alegreya and Alegreya Sans** (2026-11-29, Ric: the old one looked "like an ai made it"),
  shipped in `assets/people/fonts/` with their OFL — never a font CDN, and don't go back to the
  system's own sans. README, "Alegreya".
  **The Story tab, and stopping when something big begins (2026-11-28;** README, "The Story tab"; Ric:
  "Speed it up. Try to pause it in a war. Miss it … send it to an llm and ask it what happened", then
  "I want the ui to be able to show the story"): the keeper keeps its own copy of what is worth telling
  (`chronicle` in `people-host.js`, to 6,000, past the engine's 400) and sends the page only what is new;
  it pauses or slows to 1× at the event itself when something big begins (⋯ menu, pause by default).
  Both only read — `test/watching.test.mjs` sections 8 and 9 hold the world equal. Don't move the stop
  to the page: at Max the page sees a frame only every so often and would run past the war again.
  **The map was cleaned up on 2026-11-27** (README, "The People map, cleaned up"; Ric: "weird lines in
  between people we dont know what they mean"): no lines between people talking (a bubble over the
  speaker), no one-word event stamps (the event's sentence, three at most), labels by name, and every
  word on the map placed from one list so none overlaps. The rule: if a stranger could not guess what a
  mark is, it is not drawn like that. The engine still places houses overlapping on a 19 m plot; the
  page draws them no longer than 17 m, and the engine fix waits on Ric because it changes every seed.
  **The People sandbox's master vision is `projects/world-builder/PEOPLE-VISION.md`**
  (2026-11-12, Ric: "all the ideas we were talking about not ust the last ones"). It covers
  individual lives and civilization growth, production, learning, relationships, communication,
  clarity, finding and following people, taking control and visible equipment. It is a living
  design draft, with stated goals distinguished from proposed mechanics, not a list of shipped
  features or an instruction to implement everything at once. Its current-state table records
  the shipped readability pass and searchable People browser with living-family navigation;
  the held conversation inspector and its before/after receipts have also shipped, followed by
  the first equipment set. Specialist production and multi-step agreements remain future work;
  the shared daily clock and food foundation now follow the equipment milestone.
  **Since 2026-11-13 people decide by comparison, not by job script** (Ric: "what you change
  doesn't change a lot for the people day to day"). `work` carries out a task; `choose` picks the
  next one by scoring every option against needs (food, rest, company, fear), the cost of the walk
  and the risk, and what the person is good at. **Do not add behaviour as a new branch on
  `p.job`** — that is the thing that was removed, and it is why eleven settings did nothing. Add a
  need, an option or a term in a cost. `chooseJob` and `choose` must keep reading the same
  `livelihood` figures, or an occupation and a life drift apart again. `test/behaviour.mjs`
  measures what share of an adult's hours a setting actually moves, with rerolling the seed as the
  null; run it before and after touching how people decide, and quote its numbers rather than
  asserting a setting "works". **Two things from 2026-11-14 not to undo:** a walker counts as
  stuck when they get no closer than the *closest* they have been (measured against the last
  step, a person sliding round a neighbour never counted, and a fifth of a default world starved
  beside full stores), and the land sets how *long* a day in the fields takes, not how much it
  brings. Moving house is an option in `choose`; a fed world almost never takes it, and that is
  right — don't tune it until one churns. Sickness kills by `frailty` (young, old, hungry), about
  3% of fed adults; it killed 22% of everybody until that date and shrank every world.
  **The year is settings, not constants** (Ric, 2026-11-14: "the variables should all be editable"):
  latitude, winter, start and year-to-year weather, with day length from the real sunrise
  equation and each year's weather hashed from the seed. Don't hard-code a date, a day length or
  a harvest window back in. Every mechanism it brought (harvest, putting by, asking a neighbour,
  carers, famine migration) was added because a year-long run starved without it — measure a
  year before removing one.
  **A breakaway is a rising, and it is answered** (2026-11-28, Ric: "the four-year gate bunches
  breakaways together, and independence happens immediately before the parent faction responds";
  README, "Risings, answered"). A village rises after its loyalty has stayed under the line for weeks,
  and stays its people's until they let it go, win it back or go to war over it (`unrest`,
  `answerRising`). Ric's rule for the fix: it has to make the world more realistic, not less. So
  what holds a village back is real — a garrison in it — never a calendar: don't put back a gate
  counted from the world's start (it sent every breakaway on day 1460) or a cool-down, and don't make
  risings wait their turn. They may come in waves, because a rising that comes out free emboldens the
  rest. And don't make independence happen the day loyalty crosses the line. `test/risings.test.mjs` holds it; `test/breakaways.mjs` measures bunching.
  **The watcher can rule a faction** (Ric, 2026-11-14): tax, army, relief and war or peace on that
  people's page in the Inspector (the Factions tab until TODO 21), a tax and relief per village, and
  the `live` settings changed mid-run in the Rules drawer (the World tab until TODO 21). Only settings the engine reads as it goes may be marked live; a world nobody rules must stay
  byte for byte the same (`test/rule.test.mjs`). Ric's next list — military reach, production
  chains, what people know, relationships, households and politics — is at the end of
  `projects/world-builder/PEOPLE-VISION.md`, in the agreed order.
  **A setting must mean what its label says** (Ric's pass over the setup page, 2026-11-14): a
  number that is really a person's nature is per person and inherited (stubbornness, with "How
  much they differ"); a number that is really a leader's decision is only the starting value
  (soldiers, tax), and is not offered as live; a village can be "as many as its land can feed";
  a household is one purse and one pot, so a child never holds money or food while a parent
  starves; how bodies, minds and places are (starvation, memory, latitude) is set at the start
  and is not live; a regime of chiefs or the rich can fall to its own people. Before adding
  a setting, ask which of those it is. `test/settings-sense.test.mjs` holds them.
  Conversation records surround
  the entire interaction, since several branches change state after speaking; do not infer an
  outcome from a dialogue type or move those effects into the renderer. The quick checks are in
  `projects/world-builder/test/conversations.test.mjs` and `.github/checks.mjs`. Read the vision before planning further milestones.
  **The whole simulator, in Ric's words, is that file's last section** (2026-11-14, "put it on paper
  in clear words"): land from 2 km² to a state, everyone always a real person, people limited only
  by the computer, eras, catastrophes dropped mid-run, and the measurements taken that day. Its
  "How to build it" part is proposed, NOT agreed (Ric: "im not sure") — ask before building from it.
  **It is not a pivot** (Ric: "existing engine is good it just needs to be cleaned … its the things
  that this is missing"): keep the engine, make it run smoothly, add what is missing; never rewrite
  it or drop a mechanism without asking.
  **`projects/world-builder/TODO.md` is the order of work** (Ric, 2026-11-14: "anytime i want to
  work on it i can say work on 1 … then i can hand it to another llm to say work on2"). "Work on
  N" means item N of that file, done the whole way through its "How to do an item": research
  first and written into the file, Ric's questions asked, measured before and after, a bug hunt
  in the new code, docs, then the item ticked. One item a session; do not half-finish one.
  **Item 1 is done (2026-11-15): walking remembers what it already worked out.** A blocked step
  and a failed way round are not tried again until room is made nearby (`move`, `quiet`, `noWay`
  in `people.js`), and a crowd is placed with a finer map. These may only ever be faster:
  `test/walking.test.mjs` runs the engine with them off (`create(options, { plainWalking: true })`)
  and holds the two worlds equal. **Anything new that makes room for a walker — removes a body,
  moves one, makes one passable — must call `madeRoom`, or people stand blocked beside an empty
  space**; add the case to that test. `test/bench.mjs` is the speed measurement every item uses.
  **Item 2 is done (2026-11-15): people with nothing to do are not visited.** Somebody asleep, at a
  day's work or jammed in a crowd is passed over until their wait is up or room is made beside
  them (`wake`, `jammed`, `tell` in `people.js`); the lists of who is on each square and who lives
  in each village are kept up, not made again; and every person has every field from birth, which
  alone halved a day (a person had come in 21 layouts, and the engine was looking fields up by
  name). These may only ever be faster: `test/dozing.test.mjs` holds the world equal to
  `{ plainWalking: true }` — which now means the whole long way round, everybody visited every
  step — and runs with `{ audit: true }`, which names anybody changed while passed over and any
  kept list that is out of date. Four rules it leaves: **anything new that changes *another*
  person in the middle of a step calls `wakeUp(them)` first; anything that changes where somebody
  lives calls `changedHomes()`; a new field of a person goes in the literal in `newPerson`, never
  where it is first used; and a failed search for a way round is remembered only when it was
  walled in — or, where it ran out of tries, only until anybody on that ground moves at all (next
  paragraph).** The speed figures for item 2 are a cloud machine's, not the M1's; the M1 row in
  the speed log is waiting on a run of the bench there.
  **2b is done too (2026-11-15, Ric: "do 2b finish 2 all the way"), and it made every seed a
  different world.** When somebody next tries to speak is drawn once (`nextTry`, `tryIn`) instead
  of rolled on every step: every wait is exactly as likely as it was, but different numbers come
  off the dice, so a world from a seed is not the world that seed gave before this date. A year
  of the default world both ways over twelve seeds is in the README ("When somebody next speaks")
  — don't go back to a roll a step; it is what lets the idle, and two people in conversation, be
  passed over. Three more rules: **anything that puts a body somewhere calls `came(x, y)`** as
  well as `madeRoom` for where it left (a search out of tries is remembered until anybody there
  moves, and that is how it hears); **the page calls `advance(seconds, true)`**, its word that it
  changed nobody and reads nobody's counts — anything that writes to people between steps must
  leave the `true` off, and after an untouched advance `world.settle()` comes before reading
  `wait`, `stuck`, `routeRetry`, `talk`, `tryIn` or `sayT`; **a new door into the engine from
  outside calls `openUp()` first**, as `rule`, `order` and `set` do. `{ audit: true }` now checks
  what each memory claims (every body where it was) and searches again whatever is remembered.
  Two things 2b could not do are written into items 7 and 11 of `TODO.md`.
  **Item 3 is done (2026-11-15): the People engine is not on the page.** It runs in a worker,
  kept by `projects/world-builder/people-host.js`, and the page is sent only what it draws: a
  frame (who is in view, as typed arrays handed across), the panel being shown, who is under a
  tap, and the answer to a decision. Six rules it leaves. **The page never reads a person or the
  world** — `world` in `index.html`'s People half is only the land as it was made; anything new
  the page needs is added to what the keeper sends (`frame` or `pane` in `people-host.js`), not
  read off the engine, or it works on the page's thread and breaks in the worker. **The keeper has
  no timer and no thread of its own** (`receive`, `run`): the worker's loop, the page's fallback
  (no worker, or `?nothread`) and the tests all drive the same two doors, so do not put a
  `setTimeout` or a DOM call in it. **The worker is started from text**, the two files written
  out again from the functions they keep (`factory`; `keeperText` in the page), because a page
  opened from a folder may not load a worker from a file — so both files must stay whole inside
  their one function, with nothing they need outside it, and `test/keeper.test.mjs` writes them
  out and runs the result. **The keeper only reads, and hands time over as
  `advance(seconds, true)`**; the same test holds a world run through it, and read all the while,
  equal to the engine alone — it is how a read that left a mark was found (`urgency` from outside
  used to fix a village's hourly put-by figure early; the door puts it back — do not take that
  out). **A frame says what it cost and the page waits six times that before asking again**, and a
  frame asked for with nothing changed is answered "same": reading 20,000 people is 10 ms of the
  worker's time, so do not make the page ask every frame regardless. **People has no top**: the
  slider's `max` is only its sweep, `inputMax` (none) is the limit `clean()` uses, and the setup
  page's line under "How many people" is the world as set, made out of sight and run for three
  seconds — advice, never a block, and it says "at first" because a world's cost drifts two to
  five times over its first ten days (measured; README, "What this computer can run"). Do not
  replace it with a table of machines or a guess from `navigator.hardwareConcurrency`. The land is
  painted a pixel a square with the faction borders drawn over it as a list of edges; the old
  painter, a square at a time, was 60–280 ms a frame and is what kept a big world from being
  smooth once the engine had moved. Item 3b of `TODO.md` (2026-11-15) made a
  big world start 4 to 7 times sooner as the same world (100,000 people 102.6 → about 14 s), and
  a world run on Max is remembered in the browser so the line then says what it really held.
  World Builder items check only what they change (`TODO.md`, "Running the sim only as much as
  needed"). The speed its second sentence means is 16× (`STEADY`),
  which Ric chose ("Keep 16×") over a year an hour and over keeping up at 1×.
  **Where houses stand and how land is held, 2026-11-27** (TODO 23 and 24; README, "Where houses stand" and
  "How land is held"): a village is laid out as a street, along water, round a green, a cluster, scattered farms
  or a grid (a ring of huts for a band), read off its land and its people's custom (`layOut`), never off dice;
  a village's land is a walk over the real ground, not a disc, and a people's land outside its villages
  (`realm`) goes by stage: a range, reach with a frontier, written, surveyed (`landStage`, from what it knows and
  how it rules, never its era). Ric chose to keep neither the spiral nor the circles, so there is no "simpler"
  setting and every seed is a new world from that date. Rules it leaves: **a written or surveyed border moves
  only with a village** (taken, ceded, married, broken away) — never add drift by strength to it (Ric: "Only by
  an event"); **the page is sent `landCode`, not `owner`** (a village's id, or −(2 + people × 8 + kind)), and
  since 2026-11-28 the map does not colour land by who holds it (only the "Who holds the land" layer does), and
  borders are lines, off until switched on in the ⋯ menu — solid where settled (a village's, written or surveyed
  land), dotted where only a frontier or a range (Ric: "they shouldn't be highlights. They should be lines.
  Similar to maps"). Don't put the wash back on the plain map or turn the borders on by default.
  **Field work is done together, and friends count** (same day; README, "Working together, and friends"; Ric:
  "They are perfectly spaced apart. Why", then "They like being around friends more too"): a farmer joins a
  housemate's, a friend's or a neighbour's line and works along a row, and a friend weighs more in who somebody
  talks to, visits (to 2 km, beside them) and spends free time with. Don't send farmers back to a lone random
  spot in each square — that was the lattice.
  **Water, 2026-11-27** (README, "What the engine has, on the map"): rivers are drawn as lines as wide as
  they are (`riverW`, map only), a river over about 15 m (56 km² drained) cannot be waded ("Crossing
  water: big" is the old 300 km² line), and lakes form in 3 m hollows in wet country with ponds in wet
  ground (`pond`, fresh water to drink; "Lakes and ponds: few" is the old land). Both made every seed
  a new land; a test built on a picked seed pins `crossing: "big"` and `lakes: "few"` in its LATER list.
  **The land comes from the seed** (TODO 4a, 2026-11-15): height in metres, sea, lakes, rivers
  that run downhill, eleven kinds of ground (Ric added snow and ice), fertility and ore from the
  kind, settings for sea, rivers, forest and hills, land up to 1,000 km. Stored at 250 m a square;
  Ric wants to zoom down to a house, so finer detail is to be worked out from the seed for the
  part on screen (item 5), never stored. Since 4b (2026-11-16) nobody walks into the sea or a
  lake, rough ground is slower outside village land, a way round water is planned over the
  squares, and a journey to another piece of land is refused. **The land is drawn to be read**
  (TODO 5, 2026-11-16): Ric chose "Map colours"; each kind its own colour and marks, relief
  shading, three ranges of zoom, blocks kept and one new block a frame; houses drawn round
  villages are symbols until item 7. Since 7a (2026-11-16) people are half a metre wide by
  default (Ric: "Real size by default"), a house is a building with a real size by wealth, a
  family sleeps inside it, and the page zooms to 16,384 pixels a square (64 a metre; 4,096 until 2026-11-27) to see one house.
  **Item 7 done** (2026-11-16): houses built by the family or a paid builder; each faction's own
  land rule (families, the village, the leader; Ric: "a setting for each tribe"); paths and roads
  worn in by walking; carts owned by traders; goods by boat; boats lost.
  **Towns and cities** (TODO 8, 2026-11-17): a size a place grows into by the food brought into it;
  a setting for how settled the land starts; far out a town is one block (Ric: "Houses, then a block").
  **Materials and livings** (TODO 9, 2026-11-17): wood, stone, ore, wool, hides; cutting, quarrying,
  mining, herding, hunting weighed like fishing; firewood in the cold (settings "Materials", "Firewood").
  **Thirst** (TODO 6a, 2026-11-16, Ric: "Real, on by default"): households keep and fetch
  water, wells are dug where fresh water is over a kilometre off; "off" is exactly as before.
  **Rain, fishing, crossing** (TODO 6b to 6d, 2026-11-16): a year's rain by place, dry years,
  river flats spared; villages by water fish; big rivers only at fords and bridges, villages
  build bridges and boats, armies are stopped by water. Each its own setting; off is as before.
  **Crafters make to order** (TODO 15.5a, 2026-11-21; Ric: crafters make to order "yes", households
  using goods up "no"): a crafter sells only what villagers have ordered plus about a season's
  stock (`asked(v)`: orders + `v.used` − the shelf), the bench is worth only that, and goods are
  carried only where `canBuy` says they are asked for and can be paid. Don't go back to selling
  every batch into the store — a default year made 30,000 goods and used under 3,000, and the
  crafters burned the wood the fires needed. A person holds one order (`p.order`, `p.orderV`);
  `test/orders.test.mjs` checks a village's `wanted` is their sum.
  **Wartime gear is paid for or given** (TODO 15.5h, 2026-11-21; Ric: "Nothings free"): a soldier
  at war is armed from `v.given`, then by the treasury (`arm`), then by an order; never hand gear
  out free. **The marriage button is Ric's to command** ("I should have ultimate power"):
  `declare(f, o, "wed", a, b)` takes any grown-up of each people and the other side does not refuse
  — don't add a refusal to it; 14d's own marriages still ask. `test/wartime.test.mjs`.
  **Rivers run one way** (TODO 15.5b1, 2026-11-21): `waterRoute` is the quickest way by time, not
  squares — with the current, across it, against it — and moves eight ways, past fords and bridges
  (four ways and fords as walls made rivers impassable to boats). A boatload is `BOAT_LOADS` carts.
  `test/rivers.test.mjs`.
  **War follows what a people knows, not its era** (TODO 15.6, 2026-11-23; Ric: "technology and weaponry
  should be coorilated"): `kitOf(f)`, once a day, is the one place war reads weapons, armour, service,
  siege days, walls and the season; do not read `f.era` for war again ("By era label" keeps the old
  engine). War know-how is a second list (`WAR_TECH`) held in `WK` beside the people, because the first
  list's 32 bits are full — don't add war keys to `TECH`. **Soldiers stand in units** (15.6b): an army in
  the field is units with real officers, each soldier holding a place, only the striking ranks striking;
  a battle ends in a day. **Blasts and what is left in the ground** (`blast`, `LEFT`) only come from
  what a war did; nothing places one. **Battle is given by choice** (TODO 15.6e, 2026-11-23; Ric: "Battle by
  choice"): `giveBattle` weighs the odds once when armies meet, armies rest after a battle (`restUntil`), and
  a walled place with food is invested, not stormed. Measure soldiers, not only the people
  (`test/soldierdead.mjs`), and don't tune blows or odds toward a target — Ric decides.
  **Item 15 is finished (2026-11-23, Ric: "finish 15 … write all of them")**: 15.6f to 15.9 went in together, his
  "Ric decides" questions answered in his absence with the recommended choice and each new part a setting with
  the old way kept and fingerprinted — Land as property, Crossing another people's land, Taking a place, Where
  coins come from, How know-how moves. Rules they leave: **every coin made or lost moves `count.minted`** (silver,
  debasement, wear, hoards never dug up — `test/mint.test.mjs` adds it all up); **a new technique goes at the
  end of `TECH`, and only when its setting is on** (`coining`, `telephone`), so every other bit and every old
  world stays where it was; **fields move only through `moveField`**, which keeps `held` and the pledges in
  step; a village's bounds never shrink while it stands (`boundOf`); and the era label is read off what a
  people knows (`eraNow`) and never decides anything itself. An older test pins each new default off in its
  `LATER` list; a new part adds its key there. **15.6h and 15.10 closed item 15 the same day**: who dies at
  villages was measured (`test/villagedead.mjs`, counting only) and a lone soldier no longer chases an enemy into
  its own fields ("Chasing an enemy home"); it did not lower the deaths. 15.6i ("Coming to a place") makes an
  army camp outside a place and go in together; an army marches like that only about once a world-year, so it
  hardly moved them either — most soldiers who reach an enemy place come with a raid. **Don't tune either to
  make the number fall.** Coins no longer pile up with soldiers ("Soldiers' pay", "The village store", "The
  penniless"): what the army feeds a soldier is stopped from the pay, soldiers spend at their own village's till,
  the hungry get alms and loans. **Every coin still moves only from hand to hand** — a loan, alms, a stoppage or a
  drink adds and removes nothing, so `test/mint.test.mjs`'s sum still holds; keep it so. The spending shares are
  guesses, written as such in the README; measure over decades (`test/gini.mjs`) before changing one.
  **The log says why** (Ric, 2026-11-23): `note()` takes a seventh argument, the numbers a decision was made on,
  shown under it on the News tab. Write it from the values the decision actually used, where it is made, and
  never read it back: it reports, and `test/why.test.mjs` holds the world unchanged by it.
  **What faith does** (TODO 15.11i to m, 2026-11-23; Ric: "do 15.11 the stars"): heaven's favour, prophets,
  blaming a neighbour, faith and children, trust in trade — five settings under Minds, each off the old world
  exactly (`test/faithdoes.test.mjs`; their keys are in every older test's `LATER` list). Rules they leave: **a
  prophet and a hunt come only out of `hardTimes`** (a place's `trouble`, a real famine, sickness or drought) —
  never place one or put one on a timer; **what faith holds against a ruler is taken off loyalty after the clamp**
  (`against` in `reflect`), or a content life hides it; a movement founds a people only through the breakaway
  that exists (`secede`), never by a rule of its own; and the research behind them was not read this session —
  the README says so, and the numbers are guesses to be checked, not tuned toward anything.
  **Each one's own dice** (TODO 15.12a, 2026-11-24; Ric chose "New only", so every seed is a new world from that
  date): a draw is a hash of the seed, who decides (`ACT`), the step and the draw's place, not the next number off one
  stream. **Anything new that runs a person's, village's or people's turn sets `ACT` (`as(p.dc)`, `as(v.dc)`); a loop
  over many people draws each with `Rp(p)`**, or one person's extra draw moves strangers' dice again
  (`test/dice.test.mjs`). **A person is at V8's edge**: four more fields made every step 70% slower. New per-person
  state goes in `p.lf` (or an object of its own), never as a new field of the person.
  **Item 15 is done, all of it** (2026-11-24, Ric: "finnish all of 15"): 15.11a to h and n to z (faith, deeper) and
  15.12b to e (lives with a history), each a setting on by default and off the old world exactly; their keys are in
  every older test's `LATER` list, and a new part adds its own there. The links of why things happened (`because`,
  `chainNote`) only report — never read one in a decision. The research for 15.11 and 15.12 was not read that
  session; the README says so, and reading it is item 15.13, with what was left out.
  **Item 16 is done: ruins, scavenging, grinding and baking** (2026-11-24, Ric: "finnish all of 16"). Rules it
  leaves: **the unit is the building** (Ric) — a building wears only while nobody lives or works in it (`h.left`,
  `stageOf`), so never add upkeep hours to a lived-in place; **nothing is ever put in a ruin** — what is there is what
  was, less what rotted (`ROT_DAY`) and what was taken, and the test fails if a ruin's worth ever rises; **no stone
  robbing** (Ric: "no") — scavengers never take stone; **a grudge over a ruin comes only from seeing or being told**
  (`lootedFrom`, the news kind `scavenged`), never from the taking itself; and **a wall no longer falls in peace**
  while its place is lived in. Four settings, each off the old world exactly; their keys are in every older test's
  `LATER` list. What was left is TODO 16b.
  **Item 16c's five bug fixes (2026-11-24)**: caravans resolve water landings to dry ground before
  `jump`; a new village's empty counter starts at zero and waits for living home assignments or
  returning refugees (founders' `home` changes before they walk, and the census counts that);
  bread tolls charge once per dwelling; battle choice receives the enemy centre divided only once;
  and ritual deaths have an initialized `sacrifice` counter. `test/ruins.test.mjs --bugs` exercises
  all five, alongside that suite's ordinary checks. These fixes can change a seed's world; do not
  restore the bugs to match an old fingerprint.
  **A raid takes and goes** (TODO 15.6d, 2026-11-23; Ric: "whatever is realsistiic"): a band goes only where
  it outnumbers what holds a place, breaks off when met, and its people going home (`LEAVING`) fight
  nobody; don't send bands on a timer again or let them stand at a village. `v.held` is the food the
  village's people hold — the garrison count is `v.garrisonNow`; reusing `held` changed every world.
  **Parole, deserters and the unfree are kept beside the people** (`PAROLE`, `DESERTED`; 15.5u), and
  what happens to a deserter or an unfree person is the leader's call, not a fixed rule.
  **People equipment uses real goods** (2026-11-12 continuation): work tools, trade packs,
  weapons and shields live in each person's `gear`. Village outfitting buys/consumes goods,
  repairs pay for worn material, and gear helps only while suitable and unbroken. The renderer
  reads that ownership; never draw a weapon solely because somebody is a soldier. Harvest,
  production, cargo capacity and damage use the same equipped-state checks as inspection.
  `projects/world-builder/test/equipment.test.mjs` runs in the quick checks. The nearest README
  records costs, effects, wear and salvage; detailed production chains remain future work.
  **A day at 1× is five minutes since 2026-11-14** (Ric: "generations take hours even at
  1500x … what if instead of 20 minute day it was a 5 minute day"); a square of the map is 250 m
  and people walk 4.5 km/h. Step-counted timers are converted by `TK` in `people.js`, and long
  strides are taken in checked pieces. What follows is the history of the twenty-minute day.
  **People playback changed on 2026-11-12:** Ric: "1x should be a 20 minute day", "the
  people should move slower", and "they shouldnt" walk inside each other. `advance(seconds)`
  uses five activity ticks per second at 1×, with hourly needs/aging updates and 365 days per
  year. `step(hours)` delegates to that same engine, not a shortened annual economy. A food unit
  is an adult-day ration; child needs grow with age and households share food. This followed
  Ric's "closer to how food works in real life" on 2026-11-12. The README records the simplified
  nutrition, sixty-day crop-stock replenishment and all cadences. Never restore the old 200-tick
  year or eight-actions-per-demographic-update experiment: its numbers do not describe this
  economy. `test/time-food.test.mjs` checks same-world parity through frames, hours and batches,
  plus food/age/store/household behavior. Routine simulations run seven actual days per preset;
  old generation-scale experiments remain explicit `--generations` work and are not a claim of
  validated long-term balance. Plain role/activity labels, harvesting patches and conversation
  links explain what is happening; a spatial hash keeps bodies 0.42 tiles apart.
  **People use boxes** (2026-11-14, Ric: "people can be boxes"), including the miniature;
  children stay smaller, and gear, colour views and leader rings remain. **That is changing to
  circles** (2026-11-26, Ric: "the people let's change to circles"), with the whole close-in
  symbol set — buildings, animals, carts, cars, planes, the land — redrawn straight from above
  (Ric: "Straight top down"). The draft and its rules are `docs/mockups/world-builder/symbols.html`;
  people are drawn as circles since 2026-11-27, and the rest of the set waits on Ric approving it
  (TODO 22). Everything the engine has a place for is on the map (README, "What the engine has, on
  the map"); what a person carries is read through `mapLook`, which reads a people's kit as last
  worked out and never works it out fresh — keep it that way, or watching changes the world. Ric also found people
  "get stuck at vilages": stalled walkers now use bounded half-tile A* routes around bodies.
  Local tasks retain nearby arrival within 2.5 tiles after repeated failed routes; eating and
  outfitting also require proximity to home. Never finish distant travel at somebody’s feet;
  an enclosed courier still needs a real opening.
  Fed traders can choose to check another safe market without cargo when prices offer no
  profitable load. This competes with needs in `choose()`; preserve the newer decisions, homes,
  work durations and migration rather than restoring the fixed job loops. Prospecting creates
  no cargo or profit. Buying a load requires reaching its source; shared-store carriers remain
  within their faction, and hostile/abandoned markets are excluded. The README records limits;
  `projects/world-builder/test/travel.test.mjs` runs in the quick checks. Destination names are
  grouped into stable categories by `test/day.mjs` so names do not distort day measurements.
  
- **`projects/catacombs/docs/ADAPTIVE-BOY.md` records Ric's adaptive boy design** (2026-12-05,
  "Make a file of what I want it to do"): a laughing boy calling for his mom learns from each
  player's reactions to him, his voices and other mobs, then uses pursuit or retreat to lead
  them toward a room of children. Design only. Decided the same day: his memory lasts across games
  (follow him once, and running from him next time still ends in the room), the steering should
  go unnoticed, and ignoring him is the one real escape. The room's outcome is undecided. Keep the requested behavior distinct from the brief's implementation suggestions.
- **`projects/catacombs/docs/CAST-AND-FEAR.md` measures the whole cast against the Borrowed** (2026-12-06,
  Ric: "I kinda want it the most scary and idk what the best way to do that is … I really like" the
  Borrowed). A note to choose from, not a plan: no monster changes until Ric picks from it. One thing in it
  is decided (2026-12-06): **monsters belong to a prize's story, not to a floor** — each prize is its own
  experience with its own cast, every story's places are in the world at once so a player can stray into
  another's, almost every puzzle is dangerous, and the Choir is the Holy Grail's, not floor 4's general scare.
  Also decided there (2026-12-06): the King's Crown's cast is the King, the wall dead, the buried man, **the
  Borrowed** (starts on floor 2, still follows you down), and two new ones, **the third man** (floor 2) and **the
  Court of Miracles** (floor 3). The bar for the Crown's cast is how frightening the Borrowed is (the red one, the
  Ankou, the wisp and the man reading were turned down; the reader and the Mare belong to a place, not a story).
- **`projects/catacombs/docs/HORROR-2.md` is the plan for a director per player and the Crown's two new monsters**
  (2026-12-06, Ric: "build out the director plan please for both. Call it horror two"). Research N1 to N15 (directors,
  fear, the eerie, sound) after HORROR.md's F1 to F12. Decided by Ric: those monsters belong to ground, not a prize
  ("if I click on some another adventure and I stumble into the areas for these mobs I can get them too"), each has
  sound, and each player has their own director. Nothing in it is built; ask before each step. The director goes in
  the rules with `save`/`load`, decides only whether a haunting may start and when one must go, never moves or aims a
  monster, and never runs on a clock a player could learn. Ric's answers to it (same day): the Court can land one
  small blow that never kills, each new monster can end on a player twice a game, the third man's prints are
  sometimes wrong, no mercy (hurt or low light makes a haunting more likely), the director replaces the slow clock
  for the wisp, the Borrowed and the red one straight away, and the quiet after a haunting is 2 to 4 minutes.
  A second pass the same day (Ric: "look deep into horror2 and see if there is anything that needs to be inproved")
  adds N16 to N23 and eleven changes, P1 to P11, and **Ric took all of them**, asking that they be "surley backed up by
  good studdies and good sound", that some things be shared and some solo, and that the director be "highly tuned for
  fear". The third pass at the end of HORROR-2 does that and is the newest where they differ: N24 to N31 read from the
  papers themselves, a table of how strong the evidence is for each change, **the signs are shared, the haunting is
  yours alone, what it does is shared again**, two group-only events ("One set too many", "The lookout"), the director's
  starting numbers (each marked as from a study or chosen, to be set by measuring, never by feel), and the sounds as
  AI-SOUND-BRIEF.md's batch I. Still nothing built; ask before each step.
- **`projects/catacombs/` is a game being built, and it is unlisted** (2026-11-30): no room card, not in
  `PROJECTS`, the search, the sitemap or `latest.js`; typing `catacombs` in the terminal opens it (Ric, 2026-12-01: "Make it so you type catacombs and it pops up"), an undocumented command like `hermiscus`. One sheet of the real Paris catacombs, life size,
  walkable, inside a quarry of four floors and about 100 km of tunnel (Ric, 2026-12-01: "there should be 4 floors"). Ric is particular
  about it: **ask before making**. **Its files are in folders by job since 2026-12-02** (Ric: "organize the files"): `rules/` (ground, core, mobs, multi: Node and browser, draw nothing), `map/` (the generated sheet), `draw/` (the views, papers, close-ups), `sounds/` (playback and the recordings), `tools/` (the offline builders), `docs/` (DIRECTION and the sound checklist), with `index.html`, `README.md` and `TODO.md` at the top; the README's "Files" maps every one. **`projects/catacombs/TODO.md` is his to-do list for the game, with a Bugs section** (2026-12-02); add found bugs there. **`projects/catacombs/docs/DIRECTION.md` is a direction change under discussion**
  (2026-12-01): single player becomes finding your brother and leading him out, multiplayer becomes a vault run,
  and one fixed map with distinct kinds of place replaces the seeded quarry on floors 2 and 3. Floors 2 and 4 have been built from it; the brother mode was parked when Ric made the game multiplayer only (2026-12-04).
  Read it before changing the ground or the game's goals; further changes wait on Ric. **`projects/catacombs/docs/KINGS-CROWN.md` is the first prize written from the first click to the award** (2026-12-03), **and it is built** (same day, Ric: "Do. All 4 stages please"; README, "The King's Crown"): `rules/crown.js` holds its rules and draws nothing, `draw/crown.js` its screens; it is multiplayer only, and nothing of it answers until somebody leads it, so single player is unchanged; its places are fixed ground from `crownPlaces` in `ground.js`, the hidden way a level `gate` that is rock until opened; **since 2026-12-04 the tomb is on floor 3** behind a wall of skulls (another `gate`, "crypt") that only the third man's named skull (`gskull`, never one of the ordinary skulls) opens, each map piece carries one hand-drawn red line so no piece alone shows the crossing, and `index.html?test=pieces` is a test link that starts in the cellar holding all three pieces (README, "The King's Crown"); every screen's action goes through `act` and its state is in `save`/`load`; going in on it brings one more set of batteries, once (`ready`; Ric, 2026-12-05: "do just 1 not 3 more"), and the plaque's chest holds an ordinary candle beside the red one (Ric, same day: "an extra candle in the chest with the red candle"); **The opening letters changed on 2026-12-04** (Ric supplied the text): Garnier addresses the Explorer, keeps the first 1786 paragraph, says the coffin was sacred and his dying friend told him of a note three months ago, marks the Innocents wall and promises riches. The second page starts with the seeded skull clue, then "Three of us, three pieces", the marked names and **the letter-to-symbol cipher key from the beginning** (Ric: "instead of giving you the letter to symbol code when you solve the skulls give it to on this page in the beggining please"). This replaces the priest's faded-page story and the carved key in the skull niche; that niche now holds the map piece and encoded note in two timed searchable slots, clicked into the backpack through the ordinary container UI, with no automatic sketchbook. Its remaining contents and search progress are shared and saved outside ordinary boxes' refill cycle; old opened-wall saves do not duplicate their already-awarded items. The carried page still uses the `confession` item and grows its log; the pencil on the pack's maps (2026-12-03, Ric: "Mobile and pc need an option to mark your map") is the player's own and the one thing that is not: it is kept by the page for that `world.game` only, never acted or saved; `map/floors.js` (floors 2 to 4 for the pack's maps, and floor 1 last: since 2026-12-03 the map in play draws floor 1 in the same ink, Ric: "make it so the first map matches the other maps in the game not when spawning"; the spawn picker keeps the 1859 survey) is generated by `tools/build-floors.mjs` and must be rerun when the ground changes, followed by `python projects/catacombs/tools/build-map-images.py` (Pillow in a throwaway environment; `--check` verifies output). **Since 2026-12-04, all four carried maps are compact baked PNGs** (`map/floor-1.png` through `floor-4.png`, from that builder), at 2580 × 1860 in the same paper coordinates. Ric reported map lag, suggested small drawings and asked to "do both" images and rendering optimisation: the eight folding faces only draw while unfolding, then one image replaces them; the flashlight moves a fixed gradient with a compositor transform; `index.html` skips `view.draw` while the map is open, but **world time, networking, sound and damage continue**, and damage closes the map as before. Keep the survey for choosing an entrance, the first-floor position, shafts, pencil marks and crown-piece overlays. **Names are on floors 1 and 2 only for now** (Ric, 2026-12-04: "2 needs to be a bit more readable and 1 needs to have the names on it. 3 and 4 dont need names for now"): `FIRST_NAMES` in the image builder reads the main names from the shipped survey, positioned in its image pixels, while floor 2 keeps its inspector-passage names. Both use larger 22 px dark lettering with a paper halo and positions chosen to avoid other labels and shafts. **Every floor has the same fold creases** (Ric: "2,3,4 also need the creases from folding"): `.pp-crease` is above the floor images, outside the first-floor-only `.pp-rise`. `test/page.test.mjs` checks this, name assignments and PNG source hashes; the King of Thunes's crown is pixel art in `papers.js` (`pics.crown`), and its prize card, inspection and award show that one drawing scaled up (Ric, 2026-12-03: "Make the kings crown fit the rest of the game") (then "Remodel it. Make it yours") — keep it in the game's pixels, not smooth vector art. The skull puzzle is a continuous front-facing ossuary wall (`draw/skull-wall.webp`: built-in imagegen artwork, coarse pixel art matching the skeleton scare at Ric's request, six skulls across and five down repeated four times, prompt in the README), with 24 transparent, large skull targets per row, five labelled rows and the carried confession above it; scroll the wall sideways on a phone. Ric clarified on 2026-12-03: "I want it to actually look like a wall of skulls", so never turn it back into separate skull icons. **The wall no longer locks for a minute** (Ric, 2026-12-03: "if you get it wrong 3 times in a row it does the skeleton jump scared and 3 skeletons jump out"): `wall.wrong` is shared and saved, the third mistake resets it and calls `mobs.rise(p, "crown-wall", 3)` with the existing skeleton close-up; those three wall dead can cross surveyed ground within 12 m of the wall. The right answer clears the count. The floor 2 plaque has no lock either (Ric, 2026-12-04: "Take the lock out"): its first wrong letter rings a bell and nothing else, the second brings the buried man out of the wall with his jump scare (`mobs.burst`), shared and saved in `plaque.wrong`. **The plaque was made again the same day** (README, "The plaque, made again"): each letter a stone you push in, set in a rubble wall drawn in the game's pixels, in the walls' own tan, the letters cut in pixels too, with the words under it cut a word to a stone and never a letter on a joint (`rubble`; Ric: "I want it to look like the wall", "Don't put letters on any cracks", "Make the letter pixel art too"), *THE FIRST LETTER OF THE 2ND* cut under it, and Jacques's note says only *Rue d'Enfer, one floor down.* (Ric: "The clue should be leading you to the plaque"); all three gravediggers' first names are drawn each game from R U E D N F and one carries **II**, whose initial is the answer (Ric: "Any of the three, by game"), and never D (Ric: "That's a cop out lol"), so every line naming them goes through `said`; the right stone says nothing (Ric: "it shouldn't say that it does") and runs sand and dust down the screen of everybody near (`dust`); behind the slab is a room with a chest holding map piece 2, the scrap and the candle (`plaque.box`, never refilled), and the way on to the cellar is choked with bones you crawl under (`heaps` on the place, added only while the gate is open). Don't put text back on the right stone or the press-which-letter words back in the note. **The cellar has no words in its wall since 2026-12-04** (Ric: "Remove this - The words in the wall"): the chest's candle is a red candle (`red: true`, a little dimmer), and only while somebody holds it lit do the third man's footprints show in fluorescent green, leading to his skeleton at the end of one of three side ways, green under it; without it he is almost invisible and has no E. Searching him gives a skull, a bone and map piece 3, with no line on the confession. Don't make him glow in the dark or show him to any other light (README, "The red candle"). **The crypt on floor 3 says nothing and moves** (2026-12-04, Ric: "i want there to not be words explaining everything"): E: inspect wall opens the bone wall's close-up and the gap is clicked; E: push the top off, E: take the crown and E: inspect the skeleton are animations (`p.act`, held in `core.js`, drawn from the world's clock in `view2d.js`, never written on the saved player), and **only the King** gets up, and since 2026-12-04 (docs/HORROR.md, built: Ric, "All of HORROR.md") he does it unseen, in the dark, once taking the crown has put the four torches out one by one: no E on the skeleton and no jump scare on rising; his first reach is the jump scare, once. He hunts the crown along its carrier's trail (`tickKing`), follows up shafts, lands one blow at most and backs off, then comes back (Ric: "i dont want sydney to die too much"; a blow is 36%, so a visit never kills), rushes at a flat 2 m/s rather than the 85% rule (Ric: "make his a stagnant 2"), slowed by water exactly as the living are, and takes a dropped crown home. Every lock solved is answered from below (`kingstir`), and the one-time scares are saved in the crown's `once`. No wall dead hits one man twice in a second or outruns 85% of him, and a blow into a wall must never put him in a squeeze (`p.hit`). The crypt has a torch in every corner, and the coffin is ground kind 12, low: solid underfoot but it throws no shadow (Ric: "pretend its on the cground"), README, "The King's Crown". **Keep the original Innocents E interaction** (Ric, 2026-12-04: "i just want the e prompt back to what it was"): the original target, range and skull close-up, with **E: look at the wall** before and after solving. Only the solved wall's contents become searchable. Do not relabel E as "look in the slot" or change its reach. `test/crown.test.mjs` plays it through, checks the trap, save/chase parity and the rendered row/count, and walks into every place, with the rules for every prize's puzzles at its top (difficulty is how many puzzles and how hard each is; every answer is where to go next; the first clue is an address); the other four prizes are to be written in its shape, one file each (`docs/HOLY-GRAIL.md` is the second, a draft written as a story mode from Ric's own story of Marcel; its rig at the spiritists' table would change the README's "never weight the gun" rule, and waits on Ric's yes). **Stamina and dying (2026-12-03; README, "Stamina, dying, and the eraser")**: only sprinting spends `p.wind` (5 s, 2 s pause, 12 s back, usable while it fills, no lockout — Ric's numbers), shown only as a small grey bar over your own head (no breathing: Ric took it out); `topSpeed` follows it so the cataphiles' 85% still holds. **The dead leave what they carried where they fell, flashlight included** (2026-12-05, Ric: "when someone diees they can go loot their stuff and take the flashlight from them"; `leaveAll` in `core.js`, keeping only `RULES.kept`), and **every beam has its own switch**: `p.lamp` is his flashlight's wherever it is, a headlamp's or another flashlight's is `on` on the thing, and a beam left on runs down in the pack (Ric: "dont drain when clicked off. and they should drain when in the backpack"), so lighting a candle no longer clicks the flashlight off; don't put that back. His own flashlight shows in the pack in a place of its own outside the twelve (`torch` in `papers.js`, id `"torch"` to `light` and `putDown`). A death calls `mobs.forget(p)` at the end of the step (a `fallen` queue in `core.js`, never mid-loop): everything chasing him lets go and his timers start over; anything new that follows a player must be let go there too. **Made scarier on 2026-12-05** (Ric: "i just want it to be more scary", then "do it... do all of it please"; README, "Scarier"): the thing follows you before it hunts (`follow`/`shadowing` in `core.js`, `tickFollow` in `mobs.js`), its steps a beat after yours; each close-up shows once per player (`p.faces`) except the King's first reach and a Seven woken; three more small things, on every floor; nothing in the cast kills on floor 1 (`blow` in `mobs.js`), though cataphiles and players still can; and **the Seven is a ball until a foot, a hand (E: pick it up) or a blow wakes it**, with its jump scare every time, 3 to 4 s of grace, then it hunts by light alone and goes on the way it last saw you go (Ric: "i alsmost think it shouldnt be able to hear at all just see light"). Don't give it hearing back. **The Borrowed comes for you** (2026-12-05, Ric: "creeper him up a lot"; README, "The Borrowed comes for you"; docs/HORROR.md, "The Borrowed"): closer only while your light is not on him, still and looking at you in it, backing away facing you as you come so you never get close, hidden a moment when a friend walks through him, his whisper rising steeply as he comes, and on reaching you a generated voice says "I got you", he puts a note saying "I got you." in your pack (`slip`), and you hear him do it, and he never comes for that player again that game (`p.uneasy.got`); as he says it the player's light goes out for 1.3 s, never a face. He follows you up and down between floors 2 to 4; only floor 1 or his time running out ends a visit (Ric: "Only way to get rid of him is wait him out"). Also: his steps are yours a beat late, the whisper stops in your light, your light stutters if switched on with him within 2 m, and one time in four he is not there when you turn. Halfway through his time on you his steps sprint at you, and when they arrive nobody is there (`ghost`); "I got you" can only come after that. A friend walking through him hides him for 4 s and he goes on haunting you. Only you see him, prints included (Ric: "Your going kinda crazy"). He still never hurts anybody. **Almost every recording is a generated take now** (`REMADE` in `sounds/sounds.js`; the music and the spoken "Stop" kept; the recordings still in `RECORDED`), and new generated sounds get long, detailed prompts (Ric: "make sure all the sounds you generate have a pretty deep prompt please"). **Floors 2 and 4 were built from DIRECTION.md on 2026-12-02** (Ric: "redesign 2 and 4 please like in my plan", "4 should take insperation from the 1st"): every game digs the same ground (`GROUND` in `ground.js`, whatever the seed); floor 2 is kinds of place, different in shape first (`PLACES`, `shapeAt`), the old bent tunnels kept to about a quarter and five more read off real workings and caves (Ric: "fine for like 25%. But then you gotta change it up"), with the wrong part kept to about 1%; floor 4 is new, laid out like the sheet (`LEVELS[3].streets`), sharing nothing with floor 1; the residents live in places made for them (`RES` in `mobs.js`), the same districts in every game (`SEAT`; Ric: "the same spots each multiplayer game"), and on floor 2 about three districts in four hold a copy of one of them (`copies`; Ric: "maybe 20% nothing", "Copies of everyone"), so the scare clock now comes in residents' districts too. Not frozen to a data file yet. README, "Floors 2 and 4 made again"; `docs/mockups/catacombs/ground.html` draws it. **Bug fixes of 2026-12-02** (README has each, with Ric's words): walking into a wall or a pillar no longer turns him side on (`feel` in `core.js` decides whether a gap leads anywhere; don't go back to "too narrow for shoulders" alone, which said squeeze at nine bumps in ten); cataphiles walk (`route`'s `free` lets the living cross surveyed ground), come in groups, and trade, ignore you, carry nothing or, on the second floor only, attack (the bat is only had from them) — never faster than 85% of the fastest you can run right now, so you can always get away, screaming as they come (README, "You can always outrun one"; their new look waits on Ric in `docs/mockups/catacombs/cataphiles.html`); and the hooded men fire single rounds that can miss, notice you closer, carry lanterns you see first, and show their face at most once in five minutes. **Every weapon was settled and built on 2026-12-02** (TODO "In order" 1; README, "Every weapon"): every swung weapon does the same damage a second (Ric: "all of them except for the gun need to have the same dps"), so a harder hit means a longer wind-up — change a weapon's harm and its wind and rest go with it, or `test/weapons.test.mjs` goes red; fists (10) and the sledgehammer (98, knocks you down 1.5 s) are in; guns fire down the line drawn in front of you, which is `aim`, the same function `fire` uses, so never add spread or dice to a shot; the pistol is only in floor 4's chests, the rifle only off a hooded man (once each), the revolver only from the roulette table; and loose rounds are tuned so about half of runs see rounds before a gun. **Every monster was settled and built the same day** (TODO "In order" 2; README, "Every monster", which wins over the batch sections where they differ): health is a share of 1 (the living 100, the buried man 300, the thing 500 kept between fights and gone for good for whoever kills it, `thingDead`); **every hit goes through `mobs.struck(p, inArc, A)`, and `aim`'s dry run calls it with an `inArc` that is always false, so nothing in `struck` may change the world or spend a die unless `inArc` says yes** (`test/monsters.test.mjs` holds it); the Seven are many on floors 2 to 4 (`nests`), no longer a district resident or a copy; the White Lady asks nothing and dances; the Mare only hurts in the dark; nothing keeps the Borrowed away yet (`MOBS.borrowed.ward` is the place for it); the token does nothing yet; `GUIDE` in `mobs.js` is the Cata Guide. **Where they are was settled on 2026-12-03** (TODO "In order" 3; README, "Where they are"): the thing, the buried man, the swallower and the wax man have ground of their own (`haunts`), not a scare clock (Ric: "these need to have an area... not a clock"), each its own way (roaming, in the walls, on the floor, in a room); residents and most of the Seven stand on the ways people walk (`ways`, routes between the ways onto each floor, read off `Ground.plan`). **Never ask the ground (`l.dist`) across a whole floor to place anything**: it digs every floor at once (it took 92 s); `test/meet.mjs` measures how long a walker goes before meeting something. Its `README.md` has what he settled; the rules (`core.js`) never draw,
  because a first-person view will share them. `projects/catacombs/docs/MUSIC.md` is research on horror music and when it should play (2026-12-04, Ric: "do research on horror music"), and its seven proposals, all built the same day (Ric: "i mean really do 1-7"; "what about all of floor 2. and floor 3?"): a threat drone and a chase riser that answer to every hunting thing on every floor, false quiets, the crypt's swell, an exit track over the award, three takes of every scare, and the King's breath placed behind you on headphones. All in `sounds/`, reading the world and never writing it; its "As built" says how. `projects/catacombs/docs/AI-SOUND-BRIEF.md` is the work list for generating sounds with ElevenLabs (2026-12-04, Ric: AI-generated sounds are allowed here, "not synth"; its MCP server reads the key from the Keychain, and generated takes are listening-room candidates, credited as generated, until Ric picks one). `projects/catacombs/docs/SOUND-CHECKLIST.md` is the audio backlog (2026-12-01): core actions and the full designed cast, including individual footsteps, attacks, screams, the Choir's praying, doors and lights. It began as a checklist only (Ric: "Don't make the sounds yet"); his later implementation authorization and the first pass are recorded below. `test/walk.test.mjs` measures the length, the halls and the searching (something to search every 2–3 minutes' walk on every floor, refilling once left 20 minutes), the lights (batteries found, not endless; candle, headlamp, oil lantern, matches), the pack (12 places, things of a kind sharing one) and throwing things to draw the thing off, the cast (`mobs.js`: the scare clock, the thing, the buried man, the swallower, the wax man and the small things in batch 1; whose district is whose, the Seven, the wall dead, the man reading and the Mare in batch 2; cataphiles, the acolytes and the Ankou in batch 3; the washerwoman, the hooded men, the priest and his demon in batch 4; the one who hums, the red one, the wisp and the Borrowed in batch 5; the Choir, La Voisin, the White Lady, the cross and the totem in batch 6; then the operator, his ten phones round what his 70 m wire reaches, a typed number at a silent phone (the wire round your leg came out on 2026-12-02: a blade cuts his wire, one touch of him kills); from the mockup `docs/mockups/catacombs/characters.html`, which is their spec; Ric: "In batches, play each", "Leave sound parts out"), and walks the
  top to the end through shafts: a change to `LEVELS` in `ground.js` that breaks either goes red.
  **It has multiplayer, KONDRITE's way** (2026-12-01, Ric: "do what kondrite does", no accounts); **since 2026-12-03 the title offers only multiplayer, and since 2026-12-04 single player's button is gone, not hidden** (Ric: "Remove single player in its entirety. I planned it at a multiplayer only game. For now"; don't bring Go in after him back as a fallback), **behind a button called Become a Cataphile, shown from the first paint** (2026-12-04; Ric: it "takes longer than the rest of the page to load", and change it "To 'Become a Cataphile'") **and a server holds five, host included** (`MAX` in `rules/multi.js`; Ric: "to prevent lag"): Multiplayer asks
  Join one or Make one (2026-12-02); making one takes a server name, your name and colours and an optional password,
  joining lists the servers with your name and colours above, and a locked one asks its password. Names show over
  other players' heads (`rename`, `p.name`). It reuses `projects/kondrite/net.js`
  and KONDRITE's room service as they are, with `mode: "catacombs"` (KONDRITE's lobby lists only its own modes), and
  nothing was deployed. Everybody runs the same world from the same steps (`multi.js`, lockstep with a fingerprint
  every two seconds; since 2026-12-03 the steps also go on the fast channel and a guest draws itself ahead on a copy of the world, `predict`, because guests lagged — never move a guest's real world from the prediction), so **every action the page takes goes through `act` in `index.html`** (choosing your shirt, pack and cap before going in is one: `dress`, 2026-12-02) and **everything the
  rules change must be in `core.js`/`mobs.js` `save`/`load`**: `test/save.test.mjs` and `test/multi.test.mjs` hold
  both. The README's "Playing together" has the rest.
  **The rules use the same maths on every device** (2026-12-04, Ric: "is there anyway to make it so servers made by a pc
  work on mobile too?"): Chrome and an iPhone round `Math.sin`, `cos`, `atan2`, `exp`, `pow`, `hypot` and `**` differently,
  so a computer's server came apart on a phone. Every file in `rules/` starts `const Math = Dm.math` (`rules/dmath.js`,
  fdlibm in + − × ÷ and √ only): **never write `**` or sort by dice (`sort(() => rnd() - .5)`) in `rules/`**; use
  `Math.pow` and `Dm.shuffle`. `test/dmath.test.mjs` reads the rules for both.
  **The ground is dug in a worker** (`rules/digger.js`, same day, TODO Bugs "The game freezes while running around"): a
  12 m piece of floor 2 is 160 ms to dig, and digging it in the middle of a step froze the game. So: a resident looks
  beside its seat before its whole district (`spotIn`, `narrowIn`), the Seven's nests dig nothing until somebody is near
  (`nestAt`), and **nobody comes further than 70 m off** (`COME`, `comes` in `mobs.js`; nobody is stepped past 60 m
  anyway). **Never ask the ground (`l.dist`) far from every player in a step**, and never let the world depend on which
  pieces happen to be dug: `put` only takes a piece identical to the one `piece` makes. README, "Where they are".
  **The carried map is four sheets folded together, with no floor buttons** (2026-12-03, Ric: "get rid of the floor 1-2-3-4 buttons"; "just a sideways V right angle"): a tap on the right half turns to the next floor, the left half back, and two bare chevrons at the sides do the same, never in a circle or a box (README, "Four sheets folded together"). Don't put floor tabs back.
  **A letter opens beside the open pack, and the map, notebook and sketchbook go back into the pack they were taken from** (2026-12-03, Ric: "letters should open next to the backpack", "when exiting map or scratchpaper it should go to the backpack first"): `body.reading` in index.html and `backTo` in papers.js; README, "Your own pencil on the map". Don't close the pack to show a letter again, and putting papers away opens the pack again, from the notebook too (2026-12-05: "Closing papers should go to the backpack first"). **The pack and searching were polished on 2026-12-05** (README, "The pack and searching, polished"; Ric: "keeping it clean and minimal is important to me"): slots say how much, a full pack is said in the search, right-click or hold looks before taking, Drop all for a stack, an unread paper's tab and the notebook carry a red dot (the page's own memory per `world.game`, never acted or saved). **Since the same day the pack is drawn as a pack** (README, "A backpack, not an inventory"; Ric: "make it feel more like a backpack and less of an inventory"): the books stand in a sleeve at the back, the twelve places are six elastic loops for small things (batteries included) and six on the floor for big ones, piles carry a small number, the flashlight is in a side pocket and the weapon on a strap; the hover names and the click list are the game's as before (Ric: "I like the click and use buttons from before"), so don't replace them with buttons under the pack. **Since 2026-12-04 every paper is tucked in the notebook** (Ric: "Any papers go in the notebook. They shouldn't take up space in your backpack anyway"): `RULES.tucked` (letters, notes, the gravediggers' map, map pieces, torn-out pages) takes none of the pack's twelve places and is not drawn in the pack; the notebook opens with one click and shows them as tabs, each dropping down Read · Drop · Inspect, and any paper can be dropped. This supersedes the plain-text Papers choices above the backpack. **Everything in the pack drops down Use · Drop · Inspect on a click** (Ric: "Just use, drop, inspect", "No throwing tho"; Use only where it has one); Inspect shows it up close over the pack with a plain sentence that never gives a puzzle away. Don't put the papers back into the pack's places or bring back a Throw option there. **Since 2026-12-05 every paper is old paper, and dirtier the longer you have been down** (README, "Old paper, dirtier the longer you are down"; Ric: "Fully dirty at 3hrs"): `draw/aged.js` draws each paper for its size, `dirtOf` is the time since `inAt` over three hours, and where every mark is comes from the paper and the game alone (`plan`), so dirt only shows more marks and never moves one — keep it that way (`test/aged.test.mjs`); a new paper gets a `data-paper` kind, and the page dresses it. **Nothing is dragged into or out of the pack** (Ric, same day: "This mechanic has been finicky"): a click takes from a search, Drop on the list puts a thing down, and the weapon loop has the same list; don't bring dragging back. Keep the game's Jacques Francois type and paper styling. A map or book also uses the second place; maximum two open items. Paired cipher inputs address their own item ID. **The Innocents wall is lit by two wall torches either side of its E prompt and has no rubbish on it** (Ric, 2026-12-04), and its searchable slot is searched in front of the skull wall's own art with no title, never a chest (README, "The slot in the Innocents wall").
  **Floor 1 marks its ways into floor 2 on the map too** (2026-12-03, Ric: "Give me the level 1 map with the entrances to level two marked. As blue circles with a dot in the middle"). `papers.js` reads all nine shafts from `world.levels[0].downs`, plus the long descent's top from `world.ramp.top`, into `.pp-downs`, an SVG overlay in the survey's own coordinates. The previously unmarked ninth shaft is included. **Updated 2026-12-04** (Ric: "say red is up and blue is down" and "remove the center dot on the blue rings"): every floor and the entrance picker now say **Red: up · Blue: down**, and every blue ring is plain, with no centre dot. This supersedes the dot in the earlier request. It shows on the carried and entrance-selection maps and hides on lower floors; never bake these marks into the surveyed picture or maintain a second list of positions. `test/page.test.mjs` checks the positions and floor switching.
  The first 18-source shortlist for footsteps, water, clothing and movement (Ric requested online source research,
  2026-12-01) was folded into the checklist and its file removed on 2026-12-02.
  Ric then asked for links beside the matching items throughout `SOUND-CHECKLIST.md`, so that
  checklist is now the maintained source list. A second pass at unfinished items brings it to
  179 checked download sources/packs (174 CC0, one performer-dedicated public-domain
  chant, three CC-BY 3.0 and one CC-BY-SA 3.0), including a hall-entry bell, with candidates, partial references and retired assignments
  distinguished. Ric resolved the former 13-entry gap list on 2026-12-01: no cataphile dialogue
  (they mostly ignore you), silent text for La Voisin and text for the White Lady, a text number
  prompt with typed input for the operator, and named caller dialogue deferred and possibly
  omitted. The man reading whispers unintelligible words (Ric, 2026-12-01), replacing the old
  nine-word passage; the checklist links a CC0 candidate. Only exit music remains undecided
  from that gap list. The ending is a bell on entering
  the final hall, no discovery cue, silence during the ending, then music on leaving. These later
  decisions override older audio suggestions on the character cards; the checklist and nearest
  README record them. The separate first-batch file is background. That source research initially
  authorized documentation and links only; Ric later authorized implementation, below.
  Ric then authorized downloading the current candidates (2026-12-01: "Download all of them
  please"). `projects/catacombs/sound-sources/README.md` is the local file index;
  `manifest.json` beside it records sources, licenses, cue mappings, versions and checksums,
  and `download.py` resumes the downloads using Python's standard library. Its `files/` folder
  is gitignored source/audition material, not shipped game audio. Freesound uses public HQ MP3
  previews, BigSoundBank public player MP3s, and Commons/OpenGameArt original recordings/packs;
  do not describe previews as original WAV/AIFF/FLAC downloads. Nine retired sources are excluded.
  All 184 current sources/packs are downloaded locally (229.4 MiB), including 90 voice clips
  in the pack; checksums, audio structure and archive CRCs passed.
  Download authorization initially assigned no sounds. Ric then said **"Start implementing the sound please in catacombs"**
  (2026-12-01), superseding the earlier "Don't make the sounds yet" restriction for this work.
  The first pass in `sounds/sounds.js` played 48 short recording cuts in `sounds/`: surface/pace footsteps, rung contacts,
  pack/cloth handling, light/battery actions and thrown-object impacts at their landing positions.
  Its `sounds/CREDITS.md` and `sounds/edits.json` credited 15 CC0 sources, their preview versions and exact cuts;
  `tools/build-sounds.py --ffmpeg <path>` rebuilds them offline from the gitignored downloads. No runtime dependencies.
  The first pass used gravel for dust; the player-footstep cleanup below replaces it. Concrete uses stone and careful steps use quieter walking takes;
  crawling has no ordinary boot sounds. Ric then said **"go for it"** (2026-12-01) to the remaining playable
  sound categories: the current pass has **221 clips from 100 sources** (CC0/public domain, CC-BY 3.0, CC-BY-SA 3.0/4.0,
  and the noncommercial Stop warning under CC-BY-NC 4.0), with updated credits and exact edits. The unpicked clips were re-cut onto their sounds on 2026-12-02 (Ric: "the ones i didnt feel off"):
  never cut at a round-number time again; start on a detected onset and set a `FADE_OUT` (README, "Making and checking sounds"). `sounds/catalogue.js` is generated by `tools/build-sounds.py`, never
  hand edited. `sounds/sound-scene.js` reads positions, gait and phases without writing to the world or calling the lazy
  `mobs.seat()` initializer; the sound tests hold the entire save/fingerprint byte-identical with and without it.
  Cast footsteps/contacts/attacks, private Borrowed/wax/three-note warnings, operator phones and wire, reader whispers,
  priest's forward/reversed chant, Choir song/prayers/laugh/blackout silence, Ankou creak/fiddle stop-before-turn,
  ambient room/water/shaft layers, Choir doors and playable handling/combat are wired. The final hall gets one entry
  bell and then silence; exit music remains undecided. Static scenery and future interactions remain silent.
  Recordings are provisional arrangements: the Choir is mixed voices, seven prayer layers use three performances,
  the closed-mouth hum is rate-shifted from a recording, and detailed material/casting/music choices remain open.
  The saved Sound slider mutes at zero. Playback uses one gesture-unlocked Web Audio context, bounded voices,
  distance/floor checks and stereo position, with native Audio on `file://`; it keeps playing behind menus,
  but stops the ongoing scene on the surface, death, ending and hidden tabs (the fatal impact tail may finish).
  The rules emit events and never play audio or
  spend their seeded dice on variants. `test/sounds.test.mjs` runs in `.github/checks.mjs`.
  **Player sprint feet are quieter** (2026-12-01, Ric: "ok but too loud", and "proximity sounds if ti isnt already"):
  human `step` events use half the previous sprint gain, locally and for other players, without changing walking,
  creature mix or enemy hearing. Proximity already fades each source to zero at its cue range and excludes other
  floors. Moving loops use their current coordinates even when a pending decode finishes; do not restore the
  captured loading position. The sound test holds local/remote sprint balance and near/middle/far attenuation.
  **Player contacts were recut** (2026-12-01, Ric: a "squeak", gravel "breaking a box", and extra "air"):
  dust now uses S045's finer dirt, water uses selected S133 shoe splashes, and all 32 player clips have shorter
  lead-ins/tails at their recorded pitch. Walk-recorded contacts can supply sprint cadence through movement.
  The half-gain sprint mix and proximity remain. `tools/build-sounds.py --ffmpeg <path> --only stone-walk stone-run`
  rebuilds selected cues while retaining other clips; it still regenerates the complete catalogue, edits and credits.
  Ric then asked **"quieter footsteps please"** (2026-12-01): all human footfalls (walking, sprinting, careful
  and squeezing) now use half that mix again, for local and remote players. This multiplier belongs on player
  events: creature cues reuse the recordings. Distance/floor rules and enemy hearing stay unchanged.
  **Water drops are isolated and sparse** (2026-12-02): Ric heard a "weird gummy sound" near water/mud,
  then clarified "im okay witha water drop the drips are just too fast ... it plays every 2 sec". The initial S050
  single contact was superseded by his selected last Ambient Water Drips file, S180 `amb_waterdrip_4.flac` (1.34 s).
  `water-drips` no longer loops: `sounds/sound-scene.js` spaces drops 25–35 simulation seconds apart on water/floor-2
  mud and 60–90 seconds on dry ground, without spending world dice. Silence resets the gap; time jumps never
  catch up with a burst. Quiet room tone, footfalls and creature water cues remain.
  **Dry footsteps use Ric's selected [Footsteps](https://opengameart.org/content/footsteps) by spookymodem**
  (2026-12-02, "i like these footsteps more then the thick loud thud rn"). S170 is the original WAV, CC-BY 3.0:
  credit the creator, license and mono/trim/fade/level changes in `sounds/CREDITS.md`. Stone/dust walk/run have
  audio-local weighted random contacts, superseding the initial ordered twelve-step cycle at Ric's later request.
  Dust running uses one consistent contact. **Stone left S170 the same day** (Ric: "doesnt sound like footsteps at all"): six single boot steps on concrete (S036 walking, S037 sprinting, both CC0), random, no rare crunch. The quieter gait mix and proximity remain; wet feet keep their sources.
  **`projects/catacombs/sounds/listen.html` is the listening room** (Ric, 2026-12-02: "i want the same sort of
  page for this game" as KONDRITE's). Every game cue/clip, actual `sounds/sounds.js` game-mix playback, raw clips,
  footstep patterns, search/groups, volume/stop, creator/license links and browser-local copyable notes. Settings
  links to it in a new tab; it stays unlisted and noindex, with file playback supported. `sounds/library.js` and
  `sounds/candidates/edits.json` are generated by `tools/build-sounds.py`, never hand edited. Candidate WAVs are
  51 numbered door/key and seven cloth files from OwlishMedia's CC0 pack (S172), plus six inventory files (S185) and three whimpers for a fleeing cataphile (S191–S193, CC0, for Ric to pick); keep them distinct from
  gameplay cues. Ric also chose AntumDeluge's CC0 Zipper (S171) for opening/closing the backpack. Cloth uses
  S172 members 04/05 and S185 cloth/leather; its variants and door variants choose randomly. Door/key filenames do not identify chest actions: await Ric's choice on the listening page
  before changing the chest cue. `sound-sources/download.py` supports original OGA WAVs/ZIPs and CC-BY 3.0
  provenance; its generated index describes current integration rather than resetting to the old download-only text.
  **Floor music is intermittent, never tied to an area** (Ric, 2026-12-02: "no song is okay silence can be good",
  "a bit at random", "floors not to specific areas"). S173–S179 are seven full tracks from his six music pages,
  including both Dark Cavern versions. `TRACKS` in `tools/build-sounds.py` assigns floors and generates durations/pools
  in `sounds/catalogue.js`. Audio-local random selection waits 30–90 simulation seconds initially, then 60–180
  seconds between songs, with eight-second fades and gain .15 (.055 until 2026-12-04, Ric: "music and abience is too quiet"; room tone/drips/shaft air .035 → .1, running water .12 → .2) (each song levelled to about -18 LUFS, 2026-12-02). No immediate repeats; changing floors or prescribed
  silence cancels the song and starts a new quiet gap. Full MP3s stream via native Audio, never the Web Audio decode
  cache, and keep mute/duck/floor cleanup. The listening room has a Floor music filter and full-clip seek bar.
  Braindead by Kim Lightyear (KLY) and its conversion remain CC-BY-SA 3.0; preserve that license and all credits,
  including Alexandr Zhelanov's artist link. This does not select the still-undecided exit music.
  **Listening revisions, 2026-12-02:** Ric asked for random mud/stone, consistent dust running, shared
  crawl/squeeze drag, reversed closing zipper and paper sounds timed to visuals. Variant choice avoids immediate
  repeats for 3+ takes; two takes allow up to two repeats to avoid forced A/B. No ordinary boots while squeezing.
  `papers.js` emits zip/book cues on lift/down and page turns on visible selection; map unfolding emits four
  sounds on its visual clock (.20/.50/.80/1.18 s), canceled on close, or one sound with reduced motion.
  S181/182 supply chalk; S183 Messy Feast supplies swallower mouth closing; S184 Page Flips edits retain
  CC-BY-SA 4.0 and Wandering Door Games' requested attribution/link. S187 is the isolated hall bell, without
  the old voices. Human yells replace the cataphile moan, the Choir scream is lowered/echoed, demon attack
  longer/lower, and all seven faster active-speech prayers overlap (All seven preview in the listening room).
  Phone connections use audible switch clicks. Gunshot is one isolated round; no future gun rules added.
  S190 is Robinhood76's recorded male Stop, unpitched, **CC-BY-NC 4.0** for this noncommercial game;
  preserve the restriction and credit. Exact whisper-yell delivery remains provisional; Ric could not find a take.
  **Title music:** Ric chose S186 Spelunker's Anthem by Insydnis (CC-BY 3.0). Starts after interaction,
  loops across title/menu/entry selection, stops for play/mute/hidden tab. Streams native Audio, gain .16,
  outside all floor pools. Offline conversion gain .65 leaves headroom. Ending music is still undecided.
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
- **The album is served from R2, not from Pages** (2026-11-12). The 1,287
  `website-NNNN.jpg` are 417 MB of the repo's 432 MB of photographs — most of the
  gigabyte GitHub Pages allows, with the rest of the site at ~310 MB and the album still
  growing, which is the same wall the CS replays hit in October. **The 38
  `climbing-NN.jpg` stay in git**: they are 15 MB and they are page furniture rather
  than album — `climbing.html` paints two of them as its hero and its band, the front
  door deals them into two of its moving tiles, and `projects/climbing/photos-data.js`
  is a generated index of all 38. Moving those would buy 15 MB and put four more pages
  behind a network hop, so `upload-photos.py` only ever touches `website-*`. `GET /photo/<name>` on the Worker is public and **immutable** (a name here
  never points at different bytes), `PUT` needs the site password, and the objects sit
  under `captures/` in the `photos` bucket, where no `/media` or `/cs` path can build a
  key. `projects/photos/upload-photos.py` sends them; read `projects/photos/README.md`
  before touching any of it — **the order matters, and `--move` is last.**
  The route is `/photo/` and **not** `/photos/` on purpose: `worker/dev.mjs` serves the
  repo and the Worker on one origin, so a route named after a folder in the repo shadows
  that folder — and `photos/` is exactly the folder the page falls back to.
  `captures.html` asks R2 first and falls back to the repo's copy on an `error`, so the
  page is right whether or not `photos/` is still tracked. **Keep that fallback**: it is
  what lets the upload and the untracking be different days, and it is the only thing
  standing between a bad deploy and a room full of broken frames.
- **Captures opens on thirty chosen frames, not on the newest one.** (2026-11-12, Ric:
  "Captures is an archive, not a gallery.") It used to render all 1,163 newest-first —
  about 303,000 pixels of scroll on a phone — so whatever was shot last was the front of
  the room, and for a while that was six near-identical photographs of one mushroom. The
  `SELECTED` array at the top of `captures.html`'s script is the front page and the only
  thing that decides it; **Everything** and **Unassorted** are the archive behind it and
  still hold every frame. Swap a file name to change a pick — order is the order they
  appear. Keep it under about forty or the front page becomes the archive again. An
  emptied `SELECTED` hides its own tab and opens on the archive rather than on nothing.
- **The games play without signing in** (2026-11-12). KONDRITE's door used to stand in
  front of Survey and the machines, on the plan's argument that "every board needs a name
  to put on it" (`archive/SIMULATIONS.md`, step 3). That is true of the **witnessed**
  board and of nothing else — single player's boards are the made-up ones, generated per
  station, and a guest has those like anybody else. What the door actually did was make a
  stranger's first click an email box, in a game nobody has heard of, reached from a link
  somebody shared. `playSurvey()` goes straight in now; **`openLobby` keeps the door**,
  because that is where the real board is. `test/door.js` section 3 holds both halves and
  says so — the two checks are each other's control. The Arcade's copy promised "no
  sign-in" three times while the game it leads with asked for one; that promise is now
  true, and it is made in the hero where it is needed rather than only in the beta
  section, where it read as a contrast with KONDRITE.
- **The nine browser games each have their own page in the Arcade** (2026-11-13,
  Ric: “I don’t like it being the classics put each having its own page on the arcade”).
  `projects/solitaire/`, `tictactoe/`, `chess/`, `wordle/`, `sudoku/`, `minesweeper/`,
  `tetris/`, `checkers/` and `snake/` are separate, directly playable pages, each with
  its own themed inline CSS and **three saved visual styles**. They are nine entries
  in Gaming, the front door and `PROJECTS`, not a branded collection or another room.
  The shared mechanics, layout primitives, preview drawing and offline word list live
  in `projects/arcade/`; read its README. Sharing rules inside the Gaming section is
  fine; styling every game as the same table is not what Ric asked for. Changing a
  style must preserve the board, clock, score, notes and mode; canvas colors change too.
  The old `projects/classics/index.html` and its game fragments remain redirects so
  published links keep working. Keep the old `classics:` localStorage prefix solely
  for saved daily words, initials and local scores; it is not a visitor-facing name.
  Scored wins/runs ask for 1–3 letter initials: Snake/Tetris rank by points,
  Solitaire/Sudoku/Minesweeper by completion time, Wordle by guesses. Difficulties and
  daily/practice words have separate boards. `/arcade/scores` (`worker/arcade.mjs`)
  already serves them from separate tables in the existing D1 binding, never visitor
  records. These are casual, browser-reported scores; offline saves stay in this
  browser and say so. The page split keeps the same board keys and requires no new
  Worker route, database, migration or deploy. `words.js` is generated by
  `projects/arcade/build-words.py` from a credited Unlicense dictionary and an original
  answer selection; never silently reorder answers, because that changes daily words.
  Each game's cover and phone thumbnail is real gameplay, not a menu or mockup.
  **Games in progress save in the browser** (2026-11-21, Ric: "like saving your game"),
  under `classics:save:<game>`, with per-game stats, options and last mode beside it;
  Minesweeper always shows its clock, Solitaire and Sudoku only on Show timer (Ric:
  "solitare and sudoku dont need one"). The running list of game improvements is
  `projects/arcade/TODO.md`; read it before changing a game.
  Front-door previews use the same rule engine through `projects/arcade/preview.js`.
  The quick checks include `projects/arcade/test/engine.test.cjs`,
  `projects/arcade/test/pages.test.cjs` and `worker/arcade.test.mjs`.
  **On the Arcade they come after Ric's own games** (2026-11-14, Ric: "I want those
  games but I want it in arcade. Next to the games that I have made."). They had
  gone in as a plain grid above everything, which pushed KONDRITE's hero down the
  page and made the storefront look like two sites. The order is KONDRITE's hero
  (still the page's `<h1>`), the three betas, then the nine as a shelf in
  `gaming.html`'s own language — eyebrow, rule, lead, numbered cards (04–12, after
  the betas' 01–03) — with no collection name. `pages.test.cjs` holds that order.
  **Typing a game's name in the terminal opens it**, one word or two: `run()` tries
  the whole line as a project name as well as its first word, so `tic tac toe`
  and `mine sweeper` work, and `arcade`, `games` and `classics` (the old link's
  name) are `PAGE_ALIASES` for the gaming room. On a phone the
  "← Ric's Terminal" control sits at the end of a game page instead of floating
  over the bottom-left corner, which is where Snake's arrows, Tetris's buttons and
  Wordle's keyboard are (`projects/arcade/style.css`). No typed egg on these pages:
  Wordle is typing, and the action games are driven by letters.
- **Climbing Media is NOT a thin room** — checked 2026-11-12 against the Worker's
  `/media`: 8 items over 8 days, 5 send clips and 3 photographs, with route names. It
  stays listed. `val` (0 matches) and `workbench` (1 card and an "Empty slot") are the
  thin ones, and both are unlisted. Measure before hiding something.
- **Game cover art** for `gaming.html` lives in `assets/games/<game>.jpg` and is **real
  in-game screenshots**, not mockups, gradients, or menu grabs — the room is a storefront
  and lives or dies on real art. The games are canvas-rendered. A plain headless
  `--screenshot` only catches the title/menu; to capture actual GAMEPLAY you must feed the
  canvas *trusted* input, which a JS-synthesized `KeyboardEvent` is not. Drive it over the
  Chrome DevTools Protocol instead: launch with `--remote-debugging-port`, attach, and use
  `Input.dispatchMouseEvent` / `Input.dispatchKeyEvent` to click "start" and play a few
  seconds, then `Page.captureScreenshot`. Crop the bottom ~8% (control hints + the
  "← Ric's Terminal" button) and optimise with `sips -s format jpeg -s formatOptions 82`
  (or PIL). Starfield's real visual is in `fly.html`, not its text `index.html`; its FTL
  gears throw a milestone banner, so shoot it in the default thruster gear. Don't replace
  this art with CSS gradients or menu screenshots.
- **Game clips.** Each cover also has a looping `assets/games/<game>.webm` — the featured
  game autoplays it (muted, looping), the others play on hover; both fall back to the `.jpg`
  poster and neither autoplays under `prefers-reduced-motion` (small inline script at the
  foot of `gaming.html`). These clips were recorded **in the browser**
  by driving the game over CDP (as above), then `canvas.captureStream(30)` →
  `MediaRecorder('video/webm')`, collecting the blob and pulling it out as base64 (chunk it
  — a multi-MB `returnByValue` comes back `undefined`). The `.jpg` poster for each is a
  frame *from* its clip so the two line up with no hover-jump: draw the `<video>` to a
  canvas and `toDataURL`, but a `file://` video **taints** the canvas — serve the folder
  over HTTP (`python3 -m http.server --bind 127.0.0.1`) and load video + wrapper from the same origin so the
  export is allowed. Keep clips a few seconds and reasonably compressed; webm needs a
  static-poster fallback for older Safari/iOS, which the `<video poster>` already gives.
  **Never record a canvas in real time again.** A headless browser can't keep a game at
  30 fps, so a live recording repeats frames, and the clip stutters for good. On
  2026-10-30, Ric said the front page's videos were laggy. Half of KONDRITE's front door
  frames and over half of How Big Everything Is's were repeats, and Starfield opened on a
  0.6 s freeze. `assets/frontdoor/record.mjs` now runs the page on its own clock: rAF,
  `performance.now` and `Date.now` belong to the script, each frame advances exactly
  1/30 s, and each frame is copied out as a PNG. ffmpeg (`pip install imageio-ffmpeg`)
  encodes the PNGs. Re-record a clip that way, and check it before committing:
  `ffmpeg -i clip.mp4 -vf mpdecimate -f null -` should keep nearly every frame.
- **A simulation's numbers are one machine's.** kondrite's front page and
  offramp's traffic fly identically on an arm64 Mac and an x86_64 runner for the
  first two minutes — same events, same tally — and have diverged by the
  ninetieth, because a one-ulp difference in a transcendental compounds over
  300,000 frames. Ric's Mac said the front page's longest silence was 11.5s
  against a 12s limit; a runner flying the same code said 14.3s. Both were true.
  So those suites live in `simulations.yml`, run when their game changes rather
  than on every push, and **a threshold that goes red on the other machine is
  fixed by putting slack in the game or flying several seeds — never by nudging
  the constant until it passes**, which throws the finding away. That rule was
  written and then not followed for a while: the nightly job stayed red until
  2026-09-24, when the 14.3s turned out to be a stale brawl the tally could not
  see and a pilot thrashing at its brake threshold on every slingshot approach.
  `attract.js` now has a dead-air clock (`DEAD_AIR`) that reads the same counters
  the test does, and the test flies three seeds and judges the worst; the 12 did
  not move. **`projects/kondrite/game/` is the game, in forty-five chapters.** It was the
  inline script at the foot of `index.html` — twenty-eight thousand lines in one
  HTML file — and came out the same day, first as one file byte for byte and then
  cut along its section markers. The chapters are classic scripts sharing the
  page's global scope, so **the `<script>` order in `index.html` is the program**:
  a function called at load time must be declared in the same chapter or an
  earlier one, because hoisting stops at the file. Read "Where it lives" in
  `projects/kondrite/README.md` before adding one. `test/smoke.js` refuses any
  inline script on that page, holds the folder to the page and the page to the
  order, and runs in the quick lane so a chapter that does not parse is caught on
  the push, not the nightly. **Its recorded sounds and music are files
  dropped into `sounds/sfx/` and `sounds/music/`** (Ric, 2026-11-29: "build it so
  i can drop files in"), listed into `sounds/sounds.js` by
  `node projects/kondrite/sounds/scan.mjs` — never edit that list by hand, and
  `test/sound-files.js` goes red if a file was dropped in without it. Each file
  gets a source and licence in `sounds/CREDITS.md` before it is pushed;
  `sounds/README.md` has the names, and **`sounds/DIRECTION.md` is what it should sound like** — Ric's own calls first (fight music only for war, bosses and being hunted; near death is an alarm; new sounds are recordings people made, never synthesised, and everybody is in `credits.html`; one sound per ship's gun), then the sound brief he gave — so read it before choosing or wiring any sound. **The living world (`game/living.js`) is the
  political simulation over the war** — LIVING-WORLD.md's first version, and the
  rule Ric set for it is that the player-facing side is visual: a wordless strip
  in flight, bars and a triangle on its own SECTOR page, glyphs on the chart, one
  headline on docking. Don't add a page of prose to it; add a mark. **Big news
  and messages go to the TRANSMISSIONS page** (the COMMS tab, `game/comms.js`;
  Ric, 2026-11-13: "you have to go to that page to see the information") — never
  onto the flight screen, which shows only a count that something is waiting.
  **Jobs are at some stations, never at home** (`game/jobs.js`; Ric, 2026-11-30:
  "those are all really good jobs. but you cant get them everywhere"): each board
  deals in one of seven kinds and shows one or two. Every job is something really
  there — never invent one to have something to show — and none leads to another
  ("i dont want a main story"). README, "Jobs" and "Transmissions".
  **There is no crafting, home sells no parts, and other stations sell about two**
  (same day, "remove crafting.. please"). What is on a shelf is `stationParts`, a
  function of where the station is; the TOW RIG is on all but home's. The MK2 is
  found past 160,000 units (`from`), and nothing findable is nearer. Don't put
  the bench, a home shelf or a near MK2 back. README, "Find and buy".
  **Each station part also teaches its room** (2026-11-13): the spar lights
  the hangar, the coil the mouth, and the plate the dock; `LESSONS` in
  `game/factions.js` keeps one first-use errand per part on MISSIONS until
  the action completes. `test/lessons.js` runs through the Kondrite test glob
  in `.github/checks.mjs`'s slow lane.
  **Two leads are picked up during the opening** (`game/leads.js`, Ric
  2026-11-14): each points at a landmark that already exists and is shown only
  as a bearing from home — never give a lead a distance or a position, and
  never make a place for one to point at.
  **A ship you saved keeps a record** (2026-11-14, README "Encounters that
  continue"): where it trades and whether it was lost are read off the real
  freighter — never schedule a friend's death, invent its errand, or add a
  count of meetings to WHO KNOWS YOU.
  The news reports the record and never creates an event.
  **Every pilot reads the wells in every state, a fight included** (2026-11-29,
  Ric: bosses flew "into suns and black holes too easily"): `wellSense` in
  `game/pilots.js`, and a ship's drive can now take off its gravity drift. Don't
  put back the old rule that an angry or fleeing ship gets no dodge — that is
  what fed the bosses to the stars. Under SILENT RUNNING ships fly as if you are
  not there and your hull is dim yellow (README, "Pilots read the wells"). §28 is in too — leaders who
  face an election every forty-five turns and fall when a power collapses, three
  laws that each change something the player can feel (letters of marque put
  raiders in a power's heartland, a closed border is a tariff at its stations,
  conscription grows the fleet and eats the calm), and a price on any raider that
  gets away from you in held sky, paid on the kill. **Civil war is never
  scripted** — Ric: "it needs to be able to happen through the collectives of
  the people. Nothing forced or faked." Provinces have a loyalty moved only by
  what happens to them; under the line with no guns over them they stop paying;
  neighbours that stop together are a cause; a cause nobody brings back holds
  its own sky as a fourth flag. Don't add a function that starts a civil war,
  and don't tune the numbers until one shows up: measured over twenty seeds and
  twenty hours of play each, one sector seceded, and that is the point. Every threshold in it was measured, not guessed:
  the comments say what the number was before and what it did. `test/living.js`
  runs it without a player for four hundred turns.

## Editing content

Each page has a loudly-commented editable block near its content. To add a
photo, an activity, a project, a log entry — copy the example block in that page and
edit it.

**Climbing is the exception: it is data-driven, not hand-edited.** `climbing.html`,
`projects/climbing/index.html` and `projects/climbing/gallery.html` all read
generated files. To add a climb, edit `projects/climbing/climbs.md` and run
`python3 projects/climbing/build-data.py`. See `projects/climbing/readme.md`.
That script also writes `projects/climbing/latest-climb.js`, which the front door's "Last
climb" reads — with the days logged from a phone, which only the log service has, so it
is right between builds too.

**A day can also be logged from a phone at the crag.** `projects/climbing/add.html`
takes either a day out or a route for the to-do. You get to it by signing in at the
foot of `climbing.html` — that is the only password box in the section, and the Add
tab appears in the climbing bar beside Boards the moment it takes (`assets/climbing/nav.js`,
`ClimbNav.refresh()`). The page
writes the markdown block it *would* have written into `climbs.md` to the Worker;
`web-trips.js` is the one place that fetches those days and folds them into the archive's
shape using `climb-parse.js`, the browser port of the parser `build-data.py` uses. Both
parsers are held to each other by `projects/climbing/test/parse-parity.js`. Any page that
loads `web-trips.js` must load `climb-vocab.js` and `climb-parse.js` first, in that
order. When the service is down it merges nothing and the committed history stands —
a page showing real history is right, and an error page is not.

**The board log is pulled, not written.** `projects/climbing/board.html` — the
woodshed — reads `board-data.js`, which `pull-boards.py` generates from the Kilter
and Tension apps. Rules for it:

- Credentials are never in this repo. Usernames live in `board-accounts.json`
  (gitignored); passwords live in the macOS Keychain. Never ask Ric to paste a
  password into a chat, a file, or a command, and never write one anywhere.
- `board-data.js` and `board-catalogue-*.js` are committed; `.board-venv/` and
  `.board-cache/` are not. The catalogues are megabytes and rebuild only on
  `--catalogue`, deliberately — don't wire them into the weekly sync.
- It is **deliberately hidden** from the room menus: no room menu entry, no `.jump` link
  (the front door lists it under Climbing, by Ric's word on 2026-10-16). The way in
  is the "the woodshed" button under the Climbing footer, or typing `board` on
  `climbing.html`. Don't "fix" this by promoting it into the nav.
- Board sessions stay out of the sitewide "latest" banner for the same reason.
- Board grades are their own scale. Never merge them into the outdoor stats,
  pyramid or ledger — a board V6 and a Red River V6 are unrelated numbers. The
  training page shows board nights under the climbing session they answered, and
  keeps them on their own scale there too.
- **A board night ticks its climbing session, but nothing pushes.** Kilter and
  Tension have no webhooks and their credentials are an account password, which
  does not go near Cloudflare — so a clock polls them. That clock is
  `.github/workflows/boards.yml`, hourly on GitHub Actions (Ric, 2026-11-02:
  the sync should not need a computer — the Mac's launchd job,
  `board-sync.plist`, had stopped and nothing pulled after 2026-10-04). It runs
  `pull-boards.py` with the passwords as Actions secrets, commits
  `board-data.js` **and pushes it** when the logbook itself changed (crowd
  counts drifting alone are not a commit), then `board-tick.mjs` posts the
  DATES to the Worker's `/board`, which matches them to the plan and ticks.
  Dates only: what was climbed is already in `board-data.js` and the training
  page reads it from there rather than keeping a second copy that could drift.
  boardlib is pinned in that workflow — it is handed the password, so a new
  version is a deliberate bump, never the timer's.
  **The training page also ticks a board night itself** (`tickBoardNights()` in
  `assets/training/core.js`, Ric 2026-11-02: no `LOG_TOKEN` setup needed): same
  rule as the Worker, in memory only, and only where that session's `done` has
  no entry — an untick is `false` and stays. The Worker's tick, when the token
  is there, is the saved record of the same thing.
- The training day draws the night's **hardest route** — sent or not — lit on
  the board (`hardestRoute()` in `assets/training/core.js`, drawn like
  `board.html`'s `drawBoard`), and the calendar marks a board night 🧗 like a
  crag day.
- `auto` in the training log holds WHICH source placed a tick — `strava`,
  `kilter`, `tension` — not just `true`. Ticks written before boards existed
  hold `true` and are read as Strava.

**Runs are pushed, not written.** `training.html` shows runs that Strava POSTs to the
Worker the moment a watch syncs, and the run session planned for that date ticks itself
off. `projects/training/README.md` has the full rules; the three that constrain edits:

- **The route is published; everything else about "where" is not.** Ric decided this on
  2026-08-17 and it reverses what this file said before, so read it carefully: the
  encoded polyline IS stored and drawn on a real map in the run detail. `start_latlng`,
  city, address and timezone are all still refused, the leak guard still runs over the
  result, and the route still arrives through one named field rather than by waving
  Strava's whole `map` object through. Widening `ACTIVITY_FIELDS` past that is a fresh
  decision, not a continuation of this one.
- **A route is held back from visitors for five minutes.** His line was "I don't want
  them to see my location when I'm training" — a map appearing the instant a watch syncs
  says where he is *now*. Timestamps publish as normal; only the route waits, only for
  visitors, and only briefly. Signed in he sees it at once. The constant is
  `ROUTE_HOLD_MS` in `worker/worker.mjs`, counted from `at` — the moment the Worker took
  the activity in, not `start_date_local`, which is a local time wearing a `Z` and can
  be a timezone out in either direction. `at` survives re-ingest so a rename does not
  send an old map back behind the hold.
- **The run detail loads map tiles from openstreetmap.org.** It was the first external
  host on the site, and it is not the only one now: unpkg (account/, admin/, ATLAS,
  HERMISCUS), Google Fonts (some rooms), jsDelivr (HERMISCUS), the GitHub API
  (orrin.html), the orrin-status Worker, ClinicalTrials.gov when the Worker fails, and
  the weather room's providers — each has its own note in this file and is listed in the
  checklist below.
  Images only — no map library, no API key, no script. If tiles fail the route still
  draws on the background colour. Attribution is required and is in the corner of the
  map; do not remove it.
- **The webhook body is never believed — deletes included.** It carries only an activity
  id; the date, sport and distance are read back from the API with Ric's token. The
  endpoint is public and unauthenticated because Strava does not sign its events, and
  that is only safe as long as nothing trusts the payload. Keep it that way. The delete
  branch was the one place that did trust it: until 2026-09-24 `{aspect_type: 'delete'}`
  with Ric's athlete id (in his profile URL) and an activity id (in the public `/strava`
  feed) wiped a run and un-ticked its session with no API call, from anyone. A delete is
  now honoured only when the API answers 404 for the activity; "still there" is a forgery
  and "could not ask" keeps the run.
- **The login throttle refuses the right password too.** Ten misses in five minutes and
  the Worker answers 429 to every credential it is shown — a wrong bearer, the correct
  bearer, the correct password on `/auth` — without examining it. The first version let
  the correct one through so the owner could never be locked out, and that made the
  throttle decorative: a guesser got 429 for a miss and 200 for the hit, at full speed.
  Anybody can now keep Ric out for five minutes by hammering `/auth`; that is the
  accepted price. A request with no credential is never throttled, and a lockout is a
  429 that says so, never a 200 with the private notes stripped. `assets/owner.js` tells
  him "wait five minutes" rather than "that is not it".
- **Only runs tick, and only sessions that match them.** Board sessions are already
  pulled properly onto the climbing page — a watch ticking climbing too would
  double-count the site's one real source.

**Garmin is pulled from a button, and none of it is public.** "pull Garmin" on the training
page (signed in) asks the Worker to start `.github/workflows/garmin.yml`, which pulls sleep, HRV,
resting HR, readiness and every activity and POSTs them to the Worker's `/garmin`, one of
the three routes that need a token to *read* — with `/garmin/session` (Garmin's parked
login) and `/stats` (the visitor counter). A new route is public to read only on purpose. The Actions log is public, so that job commits nothing, caches
nothing and prints no values. A Claude session reads it with
`GARMIN_READ_TOKEN` (the `garmin` skill). Never write that export, or anything derived from it,
into this repo. Its README has the rest.

**Entertainment is written from the page, and falls back to this browser.**
`entertainment.html` and `entertainment-library.html` read
`projects/entertainment/entertainment-data.js` — 363 titles, each `watched` or
`watchlist` — with the Worker's `/movies` and this browser's `localStorage` merged on top.
**Its full rules are in [`projects/entertainment/README.md`](projects/entertainment/README.md);
read them before touching the room, its data file, its puller or `/movies`.** The data
file has lost rows three separate times and every rule there came out of one. The ones
that must never break:

- The committed file always renders on its own; the two layers are merged at read time.
  Don't delete the local layer — it holds edits made with no signal.
- A write to `/movies` is a PATCH: the Worker applies only the keys it was sent and never
  invents a value. A removal is a tombstone (`{ removed: true }`), never a delete.
- `entertainment-data.js` is strict JSON, parsed and never pattern-matched, and
  `write_rows` refuses to write anything it cannot read back. Don't reintroduce a
  regex reader.
- `FIELDS` in `pull-entertainment.py` and in `assets/entertainment/room.js` must match.
- **Never alphabetise the watched block** — its order is the order he watched them, and
  the only record of it.
- Identity comes from an id, never a title. A hand-set `wd:` or `tmdb:` is never
  overwritten, and the titles he left as typed (`Curtis`, `Moments`, …) are not to be
  "fixed" without asking him.
- Posters are downloaded and committed, never hotlinked. The chooser's Wikipedia
  thumbnails are never committed. A title the lookup found that is NOT on the list
  shows its poster through the Worker's `/tmdb/img/`, never from TMDB's image host,
  and nothing from a lookup is committed.
- **Lookup, watch orders, the tick and the score** (Ric, 2026-10-31). The search
  also asks the Worker's `/tmdb` (`worker/tmdb.mjs`; the TMDB key is a Worker secret,
  never in a page). Where to watch is asked live when a sheet opens. Franchises whose
  story order differs from release order, or that have shows in them, are hand-kept in
  `assets/entertainment/watch-orders.js` in story order — release order is computed, never
  written. The tick is `status`; `mine` is Ric's 1–100, only on a ticked title, public by
  his call. `rating` stays TMDB's out of ten. The rules are in the room's README.
- **The finder** (Ric, 2026-11-02: "a website of all the movies and will help you find
  a movie to watch"). `assets/entertainment/finder.js` puts every film and show on the
  app page: trending, "because Ric liked …" from his top scores, and a picker (mood,
  genre, service, length, score, decade, sort) that becomes one `/tmdb/discover` query.
  The Worker accepts only the values in its own lists (`discoverParams` in
  `worker/tmdb.mjs`) and `projects/entertainment/test/finder.mjs` holds the page's lists
  to them — add a mood or a service in both. A mood is a set of genres the page says out
  loud; it filters TMDB, never Ric's own shelves. Any card opens the same sheet, so the
  tick is the same tick.
- The page never holds a GitHub credential; the doorbell is `POST /movies/_pull` on the
  Worker. Never set `cancel-in-progress` on the entertainment workflow and never add a
  second workflow that writes the data file.

**Apex is parked, off the site** (Ric, 2026-10-30: "not enough info to be public, will work on if respawn releases api or an easier way is found to track info.").
`apex.html` is gone, and so are its front-door post and painter, its `ROOMS` entry, its
nav-table row, its `effects.js` scene and its `llms.txt` line. Typing `apex` in the
terminal prints that sentence. The room as it last stood (LiveAPI matches through
`projects/apex/watcher/` to the `apex-live` Worker in `projects/apex/server/`, trackers from
the daily ALS pull, career totals off the screen) is commit `74d3b48`, tagged
`apex-parked`: `git checkout apex-parked -- apex.html` brings the page back. The code and
`apex-data.js` (the accumulator's only history) stay in `projects/apex/`, where
`projects/apex/README.md` says the same. Don't put Apex back on any page until Ric
says the data is there. If it comes back, the rules it ran under are in the tagged
commit's copy of this file: the API key in the Keychain, other players' LiveAPI
data never leaving the machine, and no match ever dropped from the spool.

**CS is pulled from Valve, and only while the game is open.** `cs.html` reads
`projects/cs/cs-data.js` plus `projects/cs/matches/<id>.js` replays. Rules
(`projects/cs/README.md` has the rest):

- **Replays go to R2, not git** (2026-10-17). Ric expects thousands of games;
  at 0.3-0.9 MB each they would pass Pages' 1 GB in a few hundred. The page
  loads `/cs/replay/<id>` from the Worker first and the repo copy second;
  `upload-replays.py` (sync step 7) sends and verifies them, and `--move`
  untracks `matches/` once R2 has every one. Never commit a replay after that,
  and never let the Worker's PUT take anything but the replay file's shape.
- **The win chance is shown only as finely as it has earned.** `winprob.check()`
  scores it on held-out games and sets `wp.step` (5% until it's within 2 points
  on 2,000+ moments). Don't print a chance with more precision than `step`, and
  don't add an input the held-out check doesn't keep. The death labels say what
  was measured; "Lost the duel" is "none of the others found", never "fair".
- **Nothing runs between sessions.** `cs-session.pyw` is CS2's Steam launch-option
  wrapper: it starts the game first, listens for Game State Integration on
  `127.0.0.1:3010`, runs `sync.py` every 30 minutes until `cs2.exe` closes, syncs once
  more and exits. Don't turn it into a login task or a service — Ric asked for exactly
  this.
- **The archive only grows.** Valve deletes demos after a few weeks; `cs-data.js` is the
  permanent record and no script removes a match from it. Sources merge on Valve's
  match id, else on map + score + Ric's K/D.
- **A player can ask for their page to go** (2026-11-12). The `p/<slug>.html` previews
  are a sharing loop aimed at somebody else — the person in the card is the one who
  passes it around, and they never asked to have a page — so there has to be a way off
  that survives a sync. `projects/cs/opt-out.txt` is it: in-game names, one per line,
  matched case-insensitively (the only thing the room records about another player).
  `cards.py` writes no page and no picture for them, and `main()`'s existing cleanup
  unlinks the ones already there. **Slugs are worked out before the removal, over every
  name**, because `slugs()` only adds its hash suffix where two base names collide —
  working them out afterwards would turn the survivor of a collided pair from
  `gg-1a2b3c` back into `gg` and rename a page a third party had already shared.
  It does **not** change how they appear in a scoreboard; that is the next rule and a
  separate decision. Requests come to the address on the front door.
- **Other players are shown by in-game name** — Ric decided this on 2026-10-13,
  since Leetify and the public stats sites already show them. Steam ids and share
  codes still never reach the committed files (a share code downloads the whole
  demo). This is CS only.
- Raw demos, the venv, `cs-account.json`, `.cs-state.json` and the GSI spool are
  gitignored. Steam Web API secrets live in Windows Credential Manager.
- `sync.py` commits the room's data only, on `main`, and **pushes those commits**
  (Ric's call, 2026-10-14: a session should reach the site by itself). It pushes
  nothing if any unpushed commit touches other files, and `"push": false` in
  `cs-account.json` turns it off. VALORANT's sync pushes the same way since
  2026-10-29 (Ric: "VAL pushes like CS") — its unpushed commits used to switch
  this one off. A failed
  step, commit or push — or a push held back — raises a Windows toast
  (`notify.py`); the log is otherwise the only place it shows.
- **The radar is the game's own.** `extract-radars.py` unpacks CS2's radar images and
  overview calibration from the local game files with Source 2 Viewer's CLI (in
  `projects/cs/tools/`, gitignored) into `projects/cs/radar/`. Rerun it after a map
  update. Two-floor maps (Nuke, Train, Vertigo) keep height in the tracks and pick the
  radar floor by the game's own altitude split; the replay's floor setting defaults to
  Auto, following whoever the camera follows (else Ric), and everyone on the other
  floor is drawn at 45%. The old "footsteps" floor plan (drawn from where players stood)
  is a setting, off by default — Ric asked for it that way.
- **The replay follows someone.** Its ⋮ menu (all the replay's settings live there)
  picks Bomb or Player, the player from a dropdown. The default is the page you came
  from: a player's page follows them, the Overview follows Ric, anything else the bomb.
- **Kill snapshots** are every kill and death of Ric's, drawn from the same fight data:
  positions and facing on the radar, everyone's HP / armor / weapon, smokes and fires
  in the air, who was flashed, the bomb. Anything added to them belongs in the text
  export too (`in the air:` / `everyone at that moment:` lines).
- **The bomb** is a per-round timeline from Valve's own events (`bomb.timeline`:
  pickup, drop, plant start, planted, defuse start with kit or not, defused,
  exploded). `bombAt()` on the page and `bomb_at()` in the export replay it to any
  moment with the same rules (3.2 s plant, 40 s fuse, 5 / 10 s defuse); keep the two
  in step.
- **A held map always fills its frame**: the view is clamped to the radar, so zooming
  out near an edge slides back over the map rather than opening empty space.
- **Stats are sliced in the browser from `stats.js`**, which `stats.py` writes from
  the replays on every sync (called by `export-llm.py`; `sync.py` commits it). Its
  breakdown also lands in `llm/index.md`. Career numbers on the page count ranked
  games only — a custom Rush or casual lobby stays in the match list but not in
  the averages.
- **LLMs read the plain-text copy.** `export-llm.py` writes `projects/cs/llm/*.md`
  from the same data on every sync, and `/llms.txt` points at it. Anything new the
  page shows should also land in that export, or machines only get half the room.

**CS2 demos download themselves through a bot account.** `projects/cs/fetcher/`
signs a second Steam account into Valve's game coordinator to turn share codes into
demo links. Never point it at Ric's own account (it would kick him from his game),
and never store the bot's password: `login.mjs` keeps only Steam's login token, in
Windows Credential Manager.

**VALORANT is read from Riot's own client, only while the game is open.** `val.html`
reads `projects/val/val-data.js` and `matches/<id>.js`; `projects/val/README.md` has
the rest. Rules:

- **Not an official API, by Ric's choice.** VALORANT has no personal keys, so
  `riot.py` uses the signed-in Riot Client's local endpoints: GETs only, for Ric's own
  matches, with a token that is never stored. No game memory is read (Riot blocks that
  from 2026-10-06). Don't add writes, don't call other players' histories, and don't
  persist the token.
- **The desktop shortcut is the trigger** (`VALORANT + Terminal`, made by
  `install.py`); the Riot Client has no launch-option wrapper. Nothing runs between
  sessions, and a missed session costs nothing because Riot's history is caught up on.
- **Other players are shown by agent, not Riot ID** — VALORANT stat sites only name
  players who opted in. `show_others_names` in `val-account.json` is the switch; it
  defaults off. `raw/` (every player's account id) stays gitignored.
- **Every position is stored three ways**: game `x, y`, minimap `u, v`, and the nearest
  Riot callout — the page draws on the real minimap, and `llm/maps/<map>.md` gives an
  AI the callout table and the transform. Keep all three in anything new.
- The archive only grows; `sync.py` commits the room's data only and pushes those
  commits as the CS sync does (2026-10-29, bug sweep B6-4); `"push": false` in
  `val-account.json` turns the push off.

**The front door (home since 2026-10-17).** It went live as `index.html` on 2026-10-16,
was moved back out to `frontdoor.html` the same day while it was worked on, and became
home for good on 2026-10-17 (Ric: "make the front door the main page"). The terminal
moved to `terminal.html`; `frontdoor.html` is now only a redirect home. From the terminal,
`front door` / `home` or the **[ HOME ]** box in the corner of its frame come back here. It does not run the terminal, it hands it commands: on a desktop the bar carries a
piece of the terminal's own screen (black glass, amber `#ffb000`, scanlines) — a `~$`
prompt and a **TERMINAL** key (Ric, 2026-10-17). What is typed there **runs right
there** (Ric, 2026-10-17: "it shouldn't move you to the terminal first. Like mochi"): the
terminal sits in a hidden frame (`terminal.html?embed=1`, loaded the first time the prompt
is touched) and answers in a panel under the bar. In that mode `terminal.html` does nothing
itself — every way it leaves the page goes through `goTo()` / `reloadPage()` / `goBack()`,
and `RELAY_CATS` / `RELAY_EFFECTS` are stand-ins defined before `effects.js` (which then
stands down) — all of it is posted up to the front door, which navigates, wakes Mochi or
sets the trip mode on itself. Messages are checked for origin and source both ways, and
`assets/visit.js` never counts a framed page. **Navigate in the terminal only through
`goTo()`**, or that command will move the hidden frame instead of the visitor. A post's
name goes straight to its page; Enter on nothing opens the terminal; `/` focuses the
prompt. If the frame never answers, or with JS off, the command goes to the terminal as
`terminal.html?run=<command>` (run once, as if typed, address cleaned). Don't put it in `ROOMS`, `PROJECTS` or
`latest.js`.

On a phone the terminal waits behind the last tab of the bottom bar and rises above it
when tapped; what it answers opens above that.

**A portal since 2026-10-30.** The torn-paper feed of every room (2026-10-16 to -29) was
replaced after a long round of mockups (`docs/mockups/`, kept for the record): Ric found the
scroll too long ("the scroll thing just takes too long"), wanted people to find what they
want "when they dont even know what they are looking for", and set the rules below. Read
them before changing anything on this page.

- **Most used first, always, measured.** Ric: "the most used page always is on top … if a
  new page gets more popular it automatically goes to the top". The Worker's `/popular`
  (worker/README.md, "Most used first") is the order pages were used in over 30 days —
  people, not views, his own devices out — and the page sorts by it: the subject shelves,
  the rooms in each, the desktop index, the big feature (whichever room is first; Weather
  gets its own version with the visitor's sky and a Pro link) and the phone's bottom bar
  (the top four rooms, then Terminal). It sorts by the order saved on the **last** visit
  (`fd:popular` in localStorage), so nothing moves while someone is looking, and fetches a
  fresh one for next time. With no saved order, the order in `SHELVES` stands — measured
  from the visitor counter on 2026-10-29; the counts are in the comment above it. Don't
  hand-order the page by feel.
- **The quick stats under the title** (Ric: "simple info like the weather, my last run, my
  last cs game and latest update … at the top easy to see", then "too many words … under
  the title", then "i dont like the boxes"): Last run (Strava), Last climb (the newer of
  `latest-climb.js`, the days logged from a phone through the log service — never a
  "Home" day — and the newest board night from `board-data.js`, which links to the Boards
  page (Ric, 2026-11-02: a board session counts) — `latest-climb.js` alone stops at the
  last build, and once said "3 months" when the last climb was three days ago), Last CS game, Newest (the top of `latest.js`).
  A run or a climb counts as an update (Ric: "if strava or climbing get updated that counts
  as an update"): whichever of the three is newest wears a small "new" by its label, so
  nothing is listed twice. One quiet line on a desktop, a 2×2 on a phone; no boxes.
  Three things about them were wrong until 2026-11-09 (Ric: "they almost all have bugs"),
  so keep them right: **the last CS game is the newest match that has a time** — one read
  from a demo alone has `at: null`, and it sat on top for good, dated "692mo" (1970);
  **an age is hours under a day and calendar days after**, and a thing with a day but no
  time (a climb, an addition) says "today", never "now" or "21h" (`short(t, dated)`);
  and **a long name takes a second or third line, never an ellipsis** — "Find something
  to watch" read "Find somethin…", and a narrow window cut the CS score itself.
- **Right now:** the most used room as the big feature, then today's game to play, tonight's
  film from the watchlist (the same pick all day), and something to explore — each a piece
  of its own room (the cinema's bulbs, the game running) — plus a crag day or Orrin only
  while fresh (three weeks; running). Play and Explore never repeat the feature. The film
  list is the Entertainment room's whole file, so it is fetched after the page is up.
- **Phones and desktops are laid out separately, in one style** (Ric: "optimized for phones
  and desktop separately but still the same style"). Desktop (≥1000px): every room down
  the left from the very top, staying put, in words (NN/g: visible, left, most important
  first); the name beside the stats, their last lines measured onto one line; a grid with no
  holes; up to 1,720px wide on a big monitor; a card's clip plays after the pointer settles
  for 0.3s, only the big card on a shelf plays by itself. Phone (≤760px): a bottom bar under
  the thumb; the right-now modules in one swipe row (three items, inside the 3–4 swipes
  people give one); every room as one list row with a still thumbnail — never a clip or a
  1600px photograph for an 88px picture (`assets/frontdoor/thumbs/`, stripped like every
  photo, hard rule 1).
- **Nothing that looks generated** (Ric: "i dont want it to look like an ai built it"): no
  pills with dots, glowing rules, numbered headings, letter-spaced capitals, soft glows,
  hover lifts, floating badges or tickers. The rooms bring the colour — their clips,
  drawings, posters and papers (`data-skin`, every one checked for 4.5:1). Plain words, few
  of them: each room says in two to four words what it is (`what` on its `POSTS` entry —
  "space game", "Star Wars watch-along"), because the names alone mean nothing to a
  stranger.
- **What a picture shows is the room working, never a screenshot**: the clips recorded by
  `assets/frontdoor/record.mjs` and the Arcade's, and the painters in `ART` drawing from
  the rooms' own data. **No real place is ever drawn** — Training's route and ATLAS's map
  are invented (hard rule 1).
- **Which rooms**: every room and the sub-pages that stand on their own, on exactly one
  shelf. The Log is off (Ric, 2026-10-29: "the log shouldnt be on there"). HERMISCUS, the
  private tools (admin, visitors, account), Climbing's Add page and the KONDRITE listening
  booth stay off — and `/popular` never lists them either. Mochi, the 404 page and the trip
  modes stay off. `.github/test/frontdoor.mjs` fails if a room is on no shelf or two, has
  no words, points at a page or picture that isn't there, is missing from the `<noscript>`
  list, or if the Log comes back. When something new ships, give it a `POSTS` entry with
  its `what`, put it on a shelf in `SHELVES` and in the `<noscript>` list — `/popular`
  moves it up as people find it.
- **Measure it.** What visitors open next from the front door is the test of this page.
  Baseline, the old feed, 90 days to 2026-10-29: left without opening anything 29, reloaded
  23, Weather 14, the terminal 9, CS 5, Training 3. The query to rerun is in the comment
  above `SHELVES`.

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

**One account for the whole site lives in ATLAS's Supabase project.** Since
2026-09-23 anybody may sign up at `account/` (terminal: `login`), the account
arrives as a request, and Ric approves it and ticks which pages it opens —
ATLAS, HERMISCUS and Studies' trial alerts today. The lock is `has_page_access()` in the database;
`assets/site-gate.js` is what a page asks. Read "The door" in `atlas/README.md`
before locking another page: a gate cannot hide content that is committed to
this public repo, only content kept in the database behind that function.
`account/` loads supabase-js from unpkg, as ATLAS does; that is the same
exception, not a new one.

**ATLAS (`atlas/`) plays by its own rules and has its own README.** It is the one part
of this repo that is an application rather than a page: Supabase, a real login,
row-level security, migrations in `atlas/supabase/migrations/`, and a test suite in
`atlas/test/`. Read [`atlas/README.md`](atlas/README.md) before touching it, and
remember hard rule 1: code here, places there. `map.html` is only the door. Two things
about its tests: `site-accounts.test.mjs` is the only suite that runs the policies
against a real Postgres and it skips without a local Supabase, which is every CI run —
`checks.mjs` prints it as `skip`, not `ok`, so nobody reads that line as proof. The
static `security.test.mjs` therefore also reads the migrations as Postgres would apply
them and fails if any table that holds places loses its restrictive
`has_page_access('atlas')` policy — deleting the one on `pins` used to leave every
suite green. And there is no `atlas/schema.sql` any more: it was a copy of the first
migration marked "safe to re-run", and re-running it would have put the original
`crew reads pins … using (true)` policy back over the private-pin one.

## House style

- Match the existing voice: playful, terminal/hacker flavor, easter eggs welcome
  (e.g. hidden terminal commands in `terminal.html`: `orrin`, `sudo`, `coffee`, `exit`).
- **`coffee` fills the screen with coffee** (Ric, 2026-11-26). `assets/coffee.js` is
  fetched the first time it is typed rather than living in `effects.js`, because it is a
  one-off on the page it was typed on, not a mode that follows you between rooms, and
  nobody else should download the liquid. Embedded, the terminal posts `{ term: "coffee" }`
  and the front door pours it. It drains five seconds after it is full (Ric, same day: "make
  it drain after 5 sec"), and **the fill time is never set by hand**: it is the volume over
  what the stream carries, width × speed (Ric: "it has to seem like it would fill it in the
  right amount of time do real math"). Make the stream thicker and it fills faster. The plan,
  including the Mochi version still to build, is `docs/coffee-egg-plan.md`;
  `.github/test/coffee.mjs` holds the level, the volume, the fill time and the drain.
  **It is one liquid simulation** (Ric, same day: "the waves don't work like liquid because
  there is no splashes … it doesn't move when I shake it"): FLIP (Zhu & Bridson 2005), the
  standard method for splashing liquids — about 13,000 to 25,000 particles carrying velocity and
  creamer share, a staggered grid of about 8,000 cells (none under 1.5 mm — Ric: "can't we do
  more pixels"; 1.3 mm cost a phone 40% more), pressure solved to
  convergence by MIC(0)-preconditioned conjugate gradients with the ghost-fluid condition at the
  surface. The pour's splash, droplets, waves, slosh, the creamer's plunge and settling, the
  drain and running out over the top edge are all that one thing. It replaced a wave model plus
  a separate creamer solver, which could not splash and could not feel a shake: **don't split
  it into parts again.** Things that look optional and are not:
  - **Friction goes on before gravity** (`eddies` before `forces`). After it, gravity's push was
    shaved unevenly, the pressure could not hold it up, and the cup circulated at 4 cm/s for ever.
  - **The spreading step (`relax`) moves positions, never velocities.** FLIP's particles pack
    together under gravity; this undoes it from a second Poisson solve. Done with velocities, it
    exploded.
  - **An empty cell with liquid above and around it is liquid** (`fillHoles`), not air at zero
    pressure, or the liquid collapses into the gaps.
  - **A stream in the air is drawn, not simulated**: its fall is exact, and it joins the liquid
    where it lands with its own speed and width. A 5 mm stream is thinner than the grid and broke
    into blobs. It is drawn as **one smooth body, nested opaque ribbons from top to bottom**,
    never as short pieces with their own gradients (Ric, 2026-11-27: "pause the pour and you'll
    see what I mean"): overlapped translucent pieces banded it at every seam, and it stopped on a
    rounded tip above the liquid. It now runs just under the *drawn* surface (the lowest point
    across its width, so a crater it digs does not leave it short) with a small fillet where it
    goes in; any deeper and it ghosts through the coffee.
  - **A pour drips, swells, thins and drips** (Ric, 2026-11-27: "start by dripping. Slowly
    going to full fill. Then slowly stopping with some drips too"). The coffee's flow is a
    schedule (`plan` / `flowOf` / `sentBy`): two seconds of drops, a thin stream swelling over a
    second, full flow for exactly as long as the cup needs, 1.2 s thinning, then drips. The fill
    is still volume over flow — don't set a time by hand; change the schedule. The first drops are
    counted into `emitted` only when they land, so the books close for `coffee2` too. The stream
    is as wide at each height as the flow was when that water left the spout.
  - **It drops in; it is not shoved in** (Ric, 2026-11-27: "is it really a plunging jet? Normally
    it's dropping in", then "there should be a crater. Just not a massive one"). The sheet pours
    about six times a real 5 mm stream's volume per millimetre of cup depth (that is what fills it
    in time), so at full speed it dug a hole half the cup deep, and at the real stream's push
    (π/4 × 5/25 = 0.16) it made no dent. The coffee and its drips land at `IMPACT` = 0.6 of their
    speed, chosen by eye for a dimple a few stream-widths across, with all their volume. The creamer keeps its full push: it is meant to plunge and curl. A few fine bubbles (`stepPlunge`, drawn only) rise
    straight back where it lands; a deep pale plume, tried first, made it look shoved.
  - **The spout is at the screen's top edge and the coffee leaves it at 0.27 m/s** (a Keurig's:
    237 ml in 45 s through 5 mm), then speeds up and narrows as it falls (Ric: "the liquid at the
    top shouldn't be really moving and it should be accelerating"). It is drawn as a round jet —
    the nozzle's width, going as 1/√speed — not as the sheet the physics pours. The sheet's volume
    (`Q`) is kept from the old 1.24 m/s spout (`vWas`) so the fill time did not change.
  - **Everything on the stream falls with the water** (same day: "the stream itself is
    stagnant"): ripples, wobble, streaks and glints are functions of when that water left the
    spout, never of `t` and `y` separately — the old ripples crawled at 6 cm/s on water falling at
    1.5 m/s. Keep features long enough that a frame moves them a quarter of their length or less,
    or they flicker in place like a wagon wheel instead of falling.
  - **No surface drawn behind the front one** (Ric, 2026-11-27). Two tries at showing the coffee's
    top across the cup's depth came out the same day — a strip seen from above (always showing),
    then a far surface made from the near one, shown only where it stood above it. Made from the
    near surface rather than simulated, it came apart from the front on a tipped phone and drew a
    striped slab across the screen ("the back part doesn't stick to the front right … maybe take
    it out"). Don't add one back unless the physics has a third dimension to draw it from.
  - **A finger stirs it on a phone** (`s.stir`, same day: "so it will mix the creamer"): the pad
    sets the speed of what it passes through — 15% past the finger's own, up to 1.5 m/s (Ric:
    "make it so the finger moves the liquid 15% more") — and nothing else, so the books close; the
    touches are passive listeners and must stay so, or the page under stops scrolling.
    `RELAY_COFFEE.sim()` returns the running simulation for tests and the console.
  - **Turbulence the grid cannot hold is modelled from measured constants**: Smagorinsky's eddy
    viscosity (Cs = 0.17) brakes a plunging jet within centimetres; swirls lose energy at
    Taylor's rate, 0.5·|ω|/2 (a flat flow keeps big swirls for ever where a cup's die). Waves are
    irrotational and keep going: the slosh period matches ω² = g·k·tanh(k·h) within 2% (the
    test holds 8%). Creamer mixes at the eddy diffusivity, ν_t/0.7.

  **On a phone it moves with the phone and stays forty minutes** (Ric: "make it rotate based on
  angle of the phone … leaves after 40 min"). What the liquid feels is `devicemotion`'s
  `accelerationIncludingGravity` turned to screen axes (`deviceorientation` is the fallback): a
  tilt tips it and **a shake throws it about** — the test flicks it at 2.5 g and checks that the
  liquid and the settled creamer move. **iPhones read that sensor the other way round** from the
  standard and Android: read the standard way, gravity pointed up the screen and the coffee
  flew out of the top (Ric: "I have to hold my phone upside down"). So the sign is checked
  against `deviceorientation`, which every platform reports alike, and an iPhone is assumed
  inverted until it has been; don't drop either half. The reading is smoothed over 60 ms
  (taps and jolts are faster than coffee can answer). Gravity stays real (Ric asked for "a bit
  more gravity so it doesn't fling" — the fling was the flipped sign; raise g only if he asks
  again after this). An iPhone reports neither until
  `DeviceMotionEvent.requestPermission()` and `DeviceOrientationEvent.requestPermission()` are
  called from a keypress or tap, so `brewCoffee()` in the terminal and the front door's submit
  handler ask inside the gesture — don't move those calls into `coffee.js`, which loads too
  late. The liquid sleeps once its average speed is under 1.5 mm/s for two seconds, and the page
  stops drawing (steam aside) until a tilt, a shake or the drain; forty minutes of a redrawn
  canvas is a battery.
  **Tipped so the coffee reaches the top edge, it runs out there** (Ric: "if the top left or
  right it drains from there as if someone is drinking it"; "it needs to be smooth … use actual
  math"): the top edge is open and particles that cross it are gone — a trickle past a corner,
  a pour on its side, a dump upside down, all the same physics. **No gulps, no caps, no rule
  that finishes a cup.**
  **Gravity is real** (Ric: "do it real gravity. Otherwise it looks funny. Use the real wave
  formula"): 9.81 m/s² at the screen's real size (a CSS pixel is 0.2646 mm; a phone's is
  estimated from a 68 mm short side). A laptop fills in about 11 s. A phone, a far smaller cup,
  filled in 1.5 from the same 5 mm Keurig stream until Ric said "it pours too fast on mobile"
  (2026-11-27): the stream now scales with the cup's width (5 mm at 340 mm and wider, about
  1 mm on a phone, the creamer's jug likewise), and a phone fills in about 6 s. Don't slow
  gravity to change a fill time, and don't set one by hand — change the stream. A thin stream
  is coloured as if at least 3.5 mm thick, or against the dark page it reads as milk. The drain is a hole in the floor: half the
  cup goes in about a second and the rest as Torricelli's slowing trickle, a film under 4 mm
  removed at the end.
  **It has to look like coffee, not soda** (Ric's girlfriend, 2026-11-26: "it looks more like
  soda"), and realistic, not fake (Ric): seen from the side the light crosses the cup's whole
  depth, so the body is all but black — a deep red-brown that darkens over a few centimetres
  of depth — and only thin things (a sheet, a drop, the lip of a splash) show amber, by
  Beer–Lambert over their thickness. **No glowing amber rim along every edge**: that was the
  2D distance standing in for the cup's depth, and it looked fake. Air the liquid swallows
  (under the stream, under a splash) is **froth** — pale, bubbly coffee with a soft edge, found
  by flooding the open air from the top and sides — never a hole through to the page. Plus a
  glossy edge where the surface faces up, a few clear bubbles, no fizz in the stream, and steam
  while it is hot (Newton's cooling, about fifteen minutes). The
  liquid is drawn from a field the particles are splatted into and smoothed (two box blurs, close
  to a Gaussian), but **its edge is an outline, not the field's pixels** (Ric: "it's not high
  quality tho. See how it's like pixelated"): marching squares traces where the density crosses
  one half, and the browser fills that path at the screen's own resolution, anti-aliased; the
  smooth low-resolution colour is clipped to it. Don't go back to stretching the field's image
  up with a threshold, and don't use the canvas `filter` (iPhone Safari ignores it). Single
  flying drops are drawn as the drops they are.
  **A second after it is full, a splash of creamer** (Ric: "little bit of creamer about a second
  after full"). To the physics it is **just a second liquid, 4% denser** (Ric: "think of it as
  just a liquid and another liquid mixing … high quality and clean looking"): the same
  particles with a creamer share, heavier by 4%·c (Boussinesq). It plunges, curls and settles
  on the bottom (Ric: "it should settle realistically. Like settle on the bottom") — on a phone
  about 87% in the bottom quarter, then the cup sleeps. Chosen, not measured: the density
  difference, the amount (2%), the jug, the hand's sway, the colour ramp, the nozzle (a
  Keurig's 5 mm leaving at 0.27 m/s, the drips and swelling, the landing's push), the drain's hole, bubbles and steam.
  It costs about 6 ms a step on a phone-sized screen and 12 on a laptop's, drawing included (on
  this desktop).
  **`coffee2` is its successor, being built in stages** to Ric's brief (2026-11-26, the
  "Interactive Coffee — Build Brief"; the stages are in `docs/coffee-egg-plan.md`).
  `assets/coffee2.js` draws the same simulation (`RELAY_COFFEE.createSim`) as a real, shallow
  cup in WebGL2: the screen is its front glass, it is 10–25 mm deep (a fifth of the screen's
  short side), seen from an eye 15% of the height above the screen's top and 300 mm (phone)
  or 500 mm (computer) in front, so the top of the coffee shows as a strip receding into the
  cup. No library; without WebGL2 it pours `coffee`. It steps at a fixed 1/60 s (at most three
  a frame, so a slow device loses time, not stability), stops while the page is hidden, and
  survives a lost WebGL context. `?coffeedebug` (or `localStorage.coffeedebug = "1"`) shows
  the step and draw cost and the books: poured, in the cup, out the top, drained. **The order
  is Ric's** ("get it to work without my phone and the rotation stuff. Then add in the
  rotation"): computer first, plain shading (stage 1, done), then the look (stage 2, done:
  Fresnel reflections off the top of a soft light behind the cup, an opaque nearly black body,
  thin pieces amber by their own thickness — `docs/coffee-egg-plan.md` has the numbers), then detail
  (creamer, bubbles, foam; the mouse and a finger stir it like a spoon, Ric's idea), then
  tipping with the mouse, then the phone. Why the physics stays 2D: in a cup a centimetre or
  two deep, liquid moves almost entirely in the screen's plane; a 3D CPU solver four cells
  deep would need about 137,000 particles on a laptop's screen (over 100 ms a frame). It
  replaces `coffee` only when Ric says so; until then `coffee2` is undocumented (`COMMANDS`
  and `EASTER_EGGS.md`).
  `.github/test/coffee.mjs` (about 90 s) holds the books (poured = in the cup + out the top +
  drained, to the particle, through a whole run), the fill time, the level, the volume, the drain,
  coming to rest, the slosh period, tipping, the creamer's amount, sinking and settling, and
  the shake.
- **`coffee3` is a separate live 3D experiment** (2026-11-27, Ric: "a horizontal view ...
  so it should be simpler", then "make it as coffee3"). `assets/coffee3.js` has its own
  WebGPU MLS-MPM simulation in a shallow volume and traces a cubic-filtered 3D density
  surface, rather than extruding the first coffee's 2D wave or playing a video. Its
  camera is exactly straight on, at zero elevation (Ric, 2026-11-27: "straight on.
  Not at an angle"); volume rays and droplet projection share it. It is lazy
  loaded from both terminal and front door; iPhone permission is asked inside the original
  gesture in both places. It has mouse stirring, Alt-drag tipping, phone motion input, an
  open top, a floor drain, hidden-page suspension and a still reduced-motion cup. It needs
  WebGPU and says so if unavailable; never silently present an older renderer as coffee3.
  The original commands stay separate. Its nozzle is cylindrical, so the flow is
  **πr² × speed** (not coffee's 2D width × speed); hold starts when the last creamer parcel lands.
  **Air is analytical free fall**, not an oversized particle column; the measured landing
  surface receives those same parcels with their actual impact speed and narrowed radius.
  The books include liquid in flight. Arrivals activate at their own time within a frame;
  a cubic iso-surface probe and blended density join avoid a buried batch or a hard collar.
  Molecular viscosity uses real units; unresolved shear
  uses Smagorinsky, not uniform syrup-like drag. Tangential glass friction dissipates
  spin, and bulk compression damping suppresses pressure ringing (Ric, 2026-11-27:
  "There is no friction slowdown. It just keeps spinning"). Cream carries a conserved
  concentration, with local grid exchange as well as advection so stirring actually blends it.
  Tiny capillary normals affect reflections
  only, and detached particles retain their own round surfaces instead of being blurred away.
  **The pour waits three seconds, then starts slowly** (Ric, 2026-11-27: "Wait 3 seconds,
  then start slowly"). The valve opens over the next three seconds; the spout's maximum
  speed comes from a chosen two-cell gravity head, and each parcel accelerates under
  9.81 m/s², retaining its own birth speed. The drawn stream uses those same birth times.
  After the coffee has all landed, a 0.65 s pause precedes a 6% dose of creamer: real
  advected particles, a concentration volume for its scattering, and a chosen 3% density
  excess. Hold starts after the cream lands. Entrained-air tracers follow the liquid,
  rise and pop; they are bounded visual tracers, not extra liquid or a two-phase solver.
  **The page freezes for coffee3** (Ric, 2026-11-27: "What if we froze the main page while
  there is coffee on the screen"). Save/restore background interaction, scrolling,
  animations and playing media; the front door stops its media drawing loop on
  `coffee3:freeze`. The cup owns touch/mouse gestures until it drains or stops. This
  supersedes coffee3's old click-through behaviour, not the original coffee's.
  Stirring targets a bounded local velocity, not an accumulating force; phone shakes
  are softened around the real orientation gravity vector. To reduce lag, parcels carry
  two mass units (half as many, with mass in both flux and pressure force), substeps
  share a compute pass, hidden parcels are culled before drop drawing, and routine
  diagnostics read compact GPU totals. Keep the full-particle audit for verification.
  The grid, gravity, physical cup volume and flow must not change as a shortcut.
  Steps are 0.05 simulation units during impacts, input and drainage, 0.10 for an upright
  held pool; up to 50 ms of wall time is caught up per frame,
  addressing the earlier clock slowdown that made gravity look weak. Keep stability,
  settling, material conservation and clock pace in the actual GPU regression.
  **The floor gate opens across the full width in 0.4 s** (Ric, 2026-11-27: "coffee gets
  left there ... it looks like sludge"): the narrow centre hole stranded two pools. Never
  replace the complete-drain browser assertion with "some liquid left" again: it must reach
  zero particles, zero in flight, remove the overlay, and allow another pour.
  It is weakly compressible and uses a fixed shallow depth and bounded
  GPU substeps: no claim of stock-video fidelity, exact incompressibility or measured
  iPhone performance. Credit and the MIT notice are in `assets/coffee3-LICENSE.txt`.
  `.github/test/coffee3.mjs` checks units/flow/entry points in the quick lane;
  `.github/test/coffee3-browser.html` compiles and runs the actual shaders, reads particles
  back and tests delayed emission, impact bubbles, coffee-before-cream ordering, both doses,
  settling after a controlled slosh, concentration exchange/conservation, clock pace,
  tipping, spilling, re-pouring and draining. The manual GPU suite stays
  outside the Node runner, whose environment has no browser GPU. Details and outstanding
  device checks are in `docs/coffee-egg-plan.md`.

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
