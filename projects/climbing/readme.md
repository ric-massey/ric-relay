# Climbing

The climbing section of the site. `climbing.html` at the site root is the front
door; the deep log lives in here.

## The files you write

- **`climbs.md`** — all of my trips, by date. Some days and climbs have been
  missed, but this is the record. Keep writing it the way you always have.
- **`todo.md`** — climbs I want to do. A `⭑` means I've since done it.
- **`photos.md`** — one line per photo or video: `file | date | route | caption`.
  New files get a line added automatically; you fill in the route and caption.
- **`photos/`** — drop photos and videos here.

## The files that get generated

Don't hand-edit these — they're overwritten.

- `climbs-data.js` — from `climbs.md` + `todo.md`
- `photos-data.js` — from `photos.md` + the files in `photos/`
- `climb-vocab.js` — the alias tables and patterns `build-data.py` parses with,
  written out so the browser can parse a day the same way. See below.

## After you edit anything

```bash
python3 projects/climbing/build-data.py
python3 projects/climbing/import-photos.py
```

`build-data.py` also prints anything it couldn't read — usually a route line
missing its grade, or a typo'd crag name. Fixing those in `climbs.md` is the only
maintenance this needs.

The Climbing home and full log show **Updated** using the most recent addition
to the archive or phone log, in Eastern time (Ric, 2026-12-07). It is the day the
climb was added, so logging an older outing can advance it. The builder keeps
`lastClimbAdded` in the generated file across rebuilds and advances it when a
climb or repeat is added. Leave the existing `climbs-data.js` in place when
rebuilding so the builder can compare it. The initial archive stamp comes from
the commit that added `climbs.md`.

`import-photos.py` converts HEIC to JPG, shrinks anything over 1600px, keeps the
untouched original in `_photo-originals/climbing/` (gitignored), and reads the
EXIF date so a photo can find its own trip.

## The pages

| Page | What it is |
|---|---|
| `../../climbing.html` | The room. The featured day followed by a scroll through the outdoor log, newest first. |
| `index.html` | The full log, with expandable days and search by route, crag, partner, date or grade. |
| `list.html` | The outdoor to-do, grouped by crag with search and filters for climbing style and progress. |
| `stats.html` | Rope and outdoor bouldering stats, plus separate Kilter and Tension summaries under Boards. |
| `gallery.html` | Photos and video **that are attached to a climb** — a route named in `photos.md`, or a date that lands on a day in the log. Anything else is behind the *Not tied to a climb* chip, which is the worklist for `photos.md`. |
| `add.html` | Logging a day from a phone, and putting a route on the to-do. Password-gated and `noindex`. Its tab appears in the climbing bar, beside Boards, once you are signed in — signing in is the box at the foot of `../../climbing.html`. |
| `board.html` | Boards — Kilter and Tension logbooks, dressed as the app. In the climbing nav; still answers to `woodshed` in the terminal. |

Climbing home adds older days in batches as you scroll (Ric, 2026-12-07).
The oldest dated day is followed by any undated outings. **Older days** also
works from the keyboard, and the update date jumps straight to the footer and
sign-in. Each day links to the matching full-log entry, even when two outings
share a date.

Climbing home groups Kilter and Tension by date in the same feed as outdoor
outings (Ric, 2026-12-07). Each board night shows one clip of the hardest
problem with a video filmed that day. The other problems appear below as text
links that select the problem, angle and mirror setting on Boards.

Uploaded clips play inline under their outing, including on older days
(Ric, 2026-12-07). The video gets its source only when it nears the viewport
and prepares its controls with metadata. Playback starts on a tap or keypress.
When the metadata arrives, the player takes the clip's own shape so the full
picture fills the frame.

Rope, Bouldering, and Boards each open their own Stats view (Ric, 2026-12-07).
The yearly bars show the strongest graded send and link to the log. The
busiest-day bars count logged routes or problems on each date. Most climbed
counts logged goes outdoors and distinct sessions on a problem indoors.
The yearly charts use the original full-width columns, grade scale and labels
above the bars at phone and desktop widths. Each board shows its own pyramid of
sends by grade and a monthly session chart.
Short board histories show one tick per session in Most climbed.
Board date links such as `board.html#kilter/2026-11-30` open that day's entries
in the board log, with a control to show all dates.

Stats counts a mixed outdoor outing once in each discipline it contains.
Undated entries can count toward climbs and sends. The annual charts and dated
outing counts use only outings with dates. Sends without a rope or boulder
classification stay in the outdoor total. Board counts and grades come from each
board's own log and stay separate from the outdoor stats (Ric, 2026-12-07).

## Logging a day without opening the file

`add.html` is for the car park: type the day on a phone and it is live before
you have driven home. It does not touch `climbs.md` — a browser can't commit to
git — so it writes to the log service instead, and the pages merge the two.

The thing that makes it worth using is that a day added there is not a lesser
day. It used to be: no styles, no repeats, no sector, and `gradeRank: 0`, so a
5.12 typed at the crag could never place in "hardest", and a route already
sent twenty times started a second row in most-climbed instead of joining its
own. That gap is closed, and the
way it is closed is worth knowing about, because it is the reason there are two
parsers in here:

- The form composes **the markdown block you would have written by hand** —
  `# 08/25/26`, `## Red River Gorge`, `#### The Shire`, route lines with their
  tags, a `### NOTES` section. None of that is on screen: the markdown is how
  the day gets read, not something to be read. The page is a date, a crag, a
  row per route and a save button, and the only thing it says back is when a
  grade you typed isn't one the log can read.
- `climb-parse.js` reads that block with `build-data.py`'s rules. It is a port,
  not a lookalike: every table and every regular expression comes out of
  `climb-vocab.js`, which the Python writes from the constants it parses with.
  Fix a crag's spelling in `AREA_ALIASES` and both readers get it at once.
- What's stored is the markdown **and** the parsed routes. The markdown is the
  record; the routes are a convenience for readers that only want a count.
  The Worker preserves `lastClimbAdded` when a day is edited without adding a
  climb. Older phone records use their existing save timestamp as an estimate.
- `web-trips.js` merges those days into `window.CLIMBING_DATA` — trips, most
  climbed, the people and area lists, the headline counters. A day already in
  `climbs.md` wins, because the markdown is the record of intent and the web
  entry is the rough note that preceded it.

A route line the form writes says what a climber would say: `onsight`, `flash`,
`redpoint`, `attempts` — and `x2` for two of them, which on a send means laps
and on a project means goes. Both land in the data as `repeats`, which is what
`x2` has always meant in the file. Sector, style, star and a note are behind the
`⋯` on the row; region, pitches and boulders are behind one toggle at the
bottom. A normal day needs none of them and shouldn't have to look at them.

The script tags carry `?v=N`. Pages serves these with `max-age=600`, and a
stale `climb-parse.js` doesn't look stale — it looks like the tally is wrong,
which is ten minutes of trusting a number that has already been fixed. **Bump
the `v` of any changed script across its callers.** Update the vocabulary and
parser together when you change the parsing rules.

The two parsers agreeing is a test, not a hope:

```bash
node projects/climbing/test/parse-parity.js
```

It parses the real `climbs.md` with the JavaScript and compares every trip,
every route and every field against what the Python wrote — then checks that a
day composed by the form and read back is the day that went in. **Run it after
changing `build-data.py`.** The vocabulary regenerates itself, but the control
flow in `parse()` and `route()` is hand-ported, and this is what catches drift.

The write end is `/climb/:date` on the training Worker: public to read, token to
write, with the route fields clamped rather than computed — working out whether
a line was a flash is the parser's job, done once, on the client that has the
vocabulary. `node worker/test.mjs` covers that.

## The boards

The Kilter and Tension apps already know every session; `pull-boards.py` asks
them and writes `board-data.js`.

To add a video, sign in at the foot of Climbing home, open Boards and select a
climb. The upload uses the logged session date, or a date you can choose for an
unlogged catalogue climb. Visitors can play the video under that problem at
the recorded angle and mirror setting. The clips live in R2 and the next board
sync leaves them in place.

```bash
projects/climbing/.board-venv/bin/python projects/climbing/pull-boards.py
```

Or just ask Claude to sync the boards — there's a `board-sync` skill for it.
**Online, every hour:** `.github/workflows/boards.yml` runs it on GitHub
Actions, commits `board-data.js` and pushes it when the logbook changed, then
posts the dates to the Worker (`board-tick.mjs`), which ticks nothing since the
plan came off the site on 2026-12-15. No computer has to be on (Ric,
2026-11-02). Its Actions secrets: `BOARD_ACCOUNTS` (the contents of
`board-accounts.json`), `TENSION_PASSWORD`, `KILTER_PASSWORD`; a board with no
password is skipped. `LOG_TOKEN` is optional — the training calendar shows a
board night straight from `board-data.js`. When a pull fails, the reason is in the run's annotations.
If Tension rejects the login online, run `board-login-check.py` on the PC: it
tries the same login with the password typed in (never stored) and prints a
fingerprint of each value that the workflow's run summary prints too, so a
secret that differs can be found without anyone seeing it. Run it now from the Actions tab → Boards →
Run workflow.

The Mac's launchd timer (`board-sync.plist` → `board-sync-weekly.sh`) is the
old way and still works if that Mac is on; it commits locally and never pushes.
It stopped in October 2026, which is why the workflow exists.

**Tension** goes through boardlib and Aurora. **Kilter** no longer can: it left
the Aurora platform in 2026 (the old `kilterboardapp.com` is dead) and stood up
its own stack at **kiltergrips.com**, which boardlib doesn't speak yet (see
[BoardLib #78](https://github.com/lemeryfertitta/BoardLib/issues/78)). So Kilter
has its own module, `kilter_v2.py`, and `pull-boards.py` routes the `kilter`
board to it. Both boards end up in the same `board-data.js` and the page can't
tell them apart.

The new Kilter stack is three services, and `kilter_v2.py` speaks all three:

- **Keycloak** (`idp.kiltergrips.com`) — logs in via the public `kilter` client's
  password grant. The new Kilter signs in with an **email**, not the old handle,
  so `board-accounts.json` carries a `login` field for it (`username` stays the
  display handle). The password is still Keychain-only.
- **PowerSync** (`sync1.kiltergrips.com`) — replicates the board's geometry
  (hold coordinates, colours, layouts, grade table) and Ric's own logs to the
  client. `kilter_v2.py` drains every bucket in one shot and rebuilds the tables
  in memory — no local database, unlike the Aurora path.
- **REST API** (`portal.kiltergrips.com/api`) — `/logs` for the logbook (with
  climb name and grade), `/climbs?name=…` for a climb's holds (`climbConcat`),
  setter and community stats, `/users/<uuid>` for the profile.

A climb's holds come back as `climbConcat`, a run of `h<mounting_hole>p<type>`:
the number after `h` is a mounting-hole id that PowerSync's `mounting_holes` turns
into an (x, y); the number after `p` is a placement-type `short_ref` that
`placement_types` turns into a role and colour. That's the render.

Two caveats. There's **no "All climbs" library** for Kilter yet — that view is
built from the Aurora SQLite database, which Kilter doesn't have; its catalogue
would have to come from the REST search instead. And the geometry has no
benchmark or mirror flags, so Kilter entries never show those chips.

The venv pins **pandas below 3.0**: boardlib groups the logbook by
climb/angle/mirror and reads those columns back, and pandas 3 drops grouping
columns from `groupby().apply()`, killing the download with a `KeyError`.

The logbook itself comes from boardlib's Python API rather than its CLI, because
the CLI strips the climb UUID out of its CSV — and without the UUID there's no
reliable way to tell which climb a row is, so no holds to draw.

The data comes out of [boardlib](https://github.com/lemeryfertitta/BoardLib),
which is unofficial. When Aurora changes their API it breaks, loudly, and the
fix is usually a newer boardlib:

```bash
projects/climbing/board-upgrade.sh            # what's installed vs what's out
projects/climbing/board-upgrade.sh --install  # take the newer one
```

The hourly job does that upgrade-and-retry on its own, but only when the failure
could plausibly be boardlib's fault — a missing password just gets reported.

**Credentials never live in this repo.** Usernames go in `board-accounts.json`
(gitignored, copy the `.example` one); passwords go in the macOS Keychain:

```bash
security add-generic-password -s board-sync-kilter -a <username> -w
```

The page has two views. **Mine** is the logbook — `board-data.js`, a few hundred
KB, always loaded. **All climbs** is the board's own library: every climb that
fits Ric's wall with at least 30 ascents, about 9,200 on Kilter and 1,500 on
Tension. That lives in `board-catalogue-<board>.js` (~2.4 MB total) and is only
fetched when someone opens that view. Ones he's already done are ticked as he
browses.

The library is deliberately **not** rebuilt on a normal sync:

```bash
projects/climbing/.board-venv/bin/python projects/climbing/pull-boards.py --catalogue-only
```

Shipping every climb on the board isn't an option — Kilter alone has 252,000, and
even filtered to Ric's board size that's a 43 MB file regenerated into git every
week. Thirty ascents is the line where the library stops being one-offs nobody
has repeated. `CATALOGUE_MIN_ASCENTS` in `pull-boards.py` moves it.

The page opens on a profile row — handle, display name, first session, and a
button through to the board's own app. Note that **neither board has a public
profile page**: every `/users/<id>` route wants a session, so that button opens
the app (or its web version, which will ask Ric to log in). It isn't a link
strangers can follow to his profile, because no such link exists. The avatar is
baked into `board-data.js` as a data URI rather than hotlinked, so the page still
makes no outside requests.

The board render is real: hold positions, board size and the exact hold colours
come out of the boards' own public databases, so a climb on the page is lit the
way it is lit on the wall. Board grades are kept in their own pages and their
own stats — they are not the outdoor grades and don't convert.

## How the log reads climbs.md

Headings nest as area → region → wall, and the depth varies (`## Red River Gorge`
→ `### PMRP` → `#### The Gallery`, but also just `## Dierkies Lake` → `### Roman
Wall`). The parser works both out.

A route line is `Name - Grade (whatever else)`. It picks up repeats (`x2`), style
(`onsight`, `flash`, `redpoint`, `trad`, `top rope`, `free solo`), and whether it
went clean.

**A route only counts as a send if it went clean.** An explicit onsight, flash,
redpoint or "sent it" counts, and so does a bare line with nothing else on it. A
note mentioning falls, takes or bailing at a clip does not — that's a project,
not a tick. If a line reads as a send but wasn't, add `(attempt)` to it.

`⭑` marks a favourite or a project — the climbs that mattered, sent or not.
