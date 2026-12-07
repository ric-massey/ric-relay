# Rules for AI assistants: Climbing (climbing.html, projects/climbing/, the boards)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

- **Climbing Media is NOT a thin room** — checked 2026-11-12 against the Worker's
  `/media`: 8 items over 8 days, 5 send clips and 3 photographs, with route names. It
  stays listed. `val` (0 matches) and `workbench` (1 card and an "Empty slot") are the
  thin ones, and both are unlisted. Measure before hiding something.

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
- Boards is a tab in the Climbing section and still answers to `board` in the
  terminal. It has no sitewide room menu entry or sitewide "latest" items.
- Climbing home groups Kilter and Tension sessions by date in the climbing feed,
  including dates with an outdoor outing (Ric, 2026-12-07). It picks one clip
  from the hardest filmed problem across the two boards and lists the rest as
  links to their board entries. The clip uses the same near-viewport loading as
  outdoor clips.
- Signed-in owners can upload a video from a selected climb on Boards
  (Ric, 2026-12-07). The public video is keyed to the board, problem UUID,
  angle and mirror setting. The Worker stores it under `climb-board/` in R2,
  separate from the board log sync and the outdoor media index.
- Board grades are their own scale. Never merge them into the outdoor stats,
  pyramid or ledger — a board V6 and a Red River V6 are unrelated numbers. The
  training page shows board nights under the climbing session they answered, and
  keeps them on their own scale there too.
- The Stats page's Boards view charts Kilter and Tension separately. A session
  link uses `#board-name/YYYY-MM-DD` to open that day's board log (Ric, 2026-12-07).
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
