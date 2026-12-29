# The Worker

One Cloudflare Worker, deployed as **`training-log`**, is the site's only
back end outside ATLAS. It started as the training log and grew, so the name
is historical — every room that writes anything writes here:

| Route | Room | What it holds |
|---|---|---|
| `/arcade/scores` | Arcade → browser games | public initials and scoreboards for the nine individual browser games; separate D1 tables, highest points or lowest time/guesses; `arcade.mjs` |
| `/arcade/rooms` | Arcade → Chess, Checkers | online games with a friend: a 4-letter code, two hashed seat tokens and the list of moves; `arcade.mjs` |
| `/log` | Training | notes by day, and the ticks made before the plan came off the site (2026-12-15) |
| `/strava` | Training | runs pushed by Strava's webhook |
| `/board` | Training / Climbing | board-night dates from `projects/climbing/board-tick.mjs`; ticks nothing while no plan is published |
| `/races` | Training | the races on the calendar: public to read, token to add, `remove: true` on `/races/:id` to delete (added 2026-12-15) |
| `/climb` | Climbing | days logged from `projects/climbing/add.html`, with `lastClimbAdded` for new climbs and repeats and `updated` for each save |
| `/media`, `/media/board` | Climbing | outdoor media and board videos in separate R2 prefixes |
| `/todo` | Climbing | the route to-do list |
| `/movies` | Entertainment | edits on top of `projects/entertainment/entertainment-data.js` — `mine` (Ric's 1–100) is clamped here |
| `/tmdb` | Entertainment | any film or show looked up through TMDB, where it streams today, franchises, posters and the finder's filters (`tmdb.mjs`, `/tmdb/discover` checks every value against its own lists): seven fixed read-only shapes, cut down, cached at the edge. Needs the `TMDB_KEY` secret, which **Deploy Worker** copies from the repo's Actions secret; without it every path answers 503 (`projects/entertainment/README.md`, "Lookup …") |
| `/garmin` | Training (owner bar) | Ric's Garmin export, token to read **and** write; `/garmin/_pull` starts the Actions job (`projects/training/garmin/`) |
| `/trials` | Psyche → Studies | `/trials/search` and `/trials/study/<NCT>` pass ClinicalTrials.gov API v2 through, cached five minutes. The watchlist is on the site account, not here (`projects/psyche/README.md`) |
| `/hit` | every page | page-view beacons from `assets/visit.js`, into D1 (`visitors.mjs`) |
| `/play` | every game | rounds played, from `assets/plays.js`, into D1 (`plays.mjs`, "Inside the games" below); read back at `/stats/games` |
| `/stats` | `visitors/`, `admin/` | the visitor numbers, owner only; `?full=1` adds everything the admin Analytics tab draws (with `path=`, `ref=`, `country=`… filters, the previous period, and `seen=` for "since you last looked"), `/stats/live` is only who is online, `/stats/visitor?id=` is one browser's history, `/stats/exclude` is "ignore this device" |
| `/popular` | Public ranking | the ORDER pages were used in over the last 30 days — people, not views, Ric's ignored devices left out, the front door and private tools never listed. Public, so order only: no counts, no visitors. Cached an hour (`visitors.mjs`, "Most used first" below) |
| `/wx` | Weather | the weather room's providers passed through and cached (`projects/weather/README.md`, "How a request travels") |
| `/cs` | Counter-Strike | `/cs/replay/<id>`: the match replays, in R2 (`projects/cs/README.md`) |
| `/photo` | Captures | `/photo/<name>`: the photographs, in R2 under `captures/` — public, immutable, `PUT` needs the site password (`projects/photos/README.md`). Named `/photo` and not `/photos` so it cannot shadow the repo's own `photos/` folder in `dev.mjs` |
| `/meso` | Weather Pro | the hourly mesoanalysis, in R2 for a day: `PUT /meso/<YYYYMMDDHH>` from `projects/weather/meso/build.mjs` (site password; only a mesoanalysis file for that hour is taken), `GET /meso/index` and `GET /meso/<hour>` public |
| `/rap` | Weather Pro | the RAP model's native-grid files passed through (NOAA's `noaa-rap-pds` sends no CORS header): only `rap.YYYYMMDD/rap.tHHz.wrfprsfNN.grib2` and its `.idx`, and the listing of one run; a single byte range passed on, the bytes streamed untouched, nothing stored; read-only |
| `/claims` | Catacombs | `POST /claims/ring` starts the prize check on GitHub (`catacombs.mjs`; not named `/catacombs`, which is the game's own folder in `dev.mjs`): only for a site account with a crown or a save waiting, asked of Supabase with the caller's own session. Needs `GH_TOKEN` (`catacombs/docs/ACCOUNTS.md`, "Starting the check") |
| `/auth` | all of them | Ric's sign-in (`assets/owner.js`) |

It lived in `projects/training/server/` until 2026-09-25. The deployed name
stays `training-log` because that name is in the live URL every page calls —
renaming it is a redeploy plus an edit to every client, not a tidy-up.

Or from a phone: Actions → **Deploy Worker** → Run workflow (`.github/workflows/worker-deploy.yml`, needs the `CLOUDFLARE_API_TOKEN` secret).

```sh
cd worker
npx wrangler@latest deploy          # from the Mac, straight to Cloudflare
node worker/test.mjs                # the rules: auth, strava, media, todo, movies
node worker/dev.mjs                 # serves the site and every route above locally
```

Secrets, the Strava wiring and the security rules are in
[`projects/training/README.md`](../projects/training/README.md) and at the top
of `worker.mjs` and `wrangler.jsonc`. **If you add a route, add it to the regex
in `dev.mjs` too**, or local testing quietly falls through to production.

## Board video

`GET /media/board` lists public videos by date. Owner uploads use
`POST /media/board/YYYY-MM-DD` and include `board`, the problem UUID as
`climb`, `angle`, and `mirror` (`0` or `1`). Board videos reuse the climbing
multipart upload and Range playback handlers. The `climb-board/` R2 prefix
keeps them out of `/media` and the outdoor gallery (Ric, 2026-12-07).

## Arcade scoreboards

Added 2026-11-13 for Ric's request for simple games with initials and scoreboards.
`arcade.mjs` handles `GET /arcade/scores?board=<key>` and `POST /arcade/scores`
with JSON `{id, board, initials, score}`. POST accepts 1–3 uppercase ASCII letters,
a 12–64 character alphanumeric/hyphen retry id, a known board and a positive integer
within that game's range. No account or owner token is needed. This is deliberately
a casual, browser-reported scoreboard, not a server-verified game replay, except for Black Tiles (below).

Boards: `tiles-{20,50,100,200}` (Black Tiles races, integer **milliseconds**, at least 50 a tile),
`tiles-endless` (the mode called Speed) and `tiles-calm` (the one called Endless; both in tiles, most first;
all added 2026-12-25), `solitaire`, `snake`, `tetris`, `sudoku-{easy,medium,hard}`,
`mines-{easy,medium,hard,expert}`, `wordle-practice`, `wordle-YYYY-MM-DD`,
`sudoku-daily-YYYY-MM-DD` and `solitaire-daily-YYYY-MM-DD` (UTC; expert and the two
daily deals added 2026-11-21).
Timed wins are integer seconds, Wordle is 1–6 guesses, Snake is multiples of ten,
and Tetris is points. Daily boards close to new submissions after two days; dates
must be real and within the past year. GET returns only `{scores:[{initials,score,at}]}`.
Higher wins for Snake/Tetris/`tiles-endless`/`tiles-calm`; lower wins elsewhere. Ties use oldest submission, then
id. The primary id makes a retry safe. **Every score is kept** (2026-12-26): boards used to be cut to
their best 100, so a hundred made-up scores deleted the real ones for good. Only daily entries over a year old are removed, on writes. Reads return ten with no cache.

The existing `STATS` D1 binding creates `arcade_scores` / `arcade_ranking` and
`arcade_rate` automatically. **No visitor table is read or written by this handler.**
Bodies are capped at 2 KiB, methods/routes are fixed, cross-site browser writes are
refused, and a D1 throttle allows ten writes a minute per client address (a whole IPv6 /64 counts as one). It keeps
only a minute-specific SHA-256 hash, removed after ten minutes; raw addresses and
analytics/browser ids are never stored in scores or returned. This limits casual
spam, not deliberate cheating. Missing storage/failures return 503; the page labels
its localStorage fallback as browser-only and does not silently upload it later. Black Tiles is the
exception (2026-12-26): it says the score will go up later, and sends it with its first id (`black-tiles/unsent.js`).

`node worker/arcade.test.mjs` runs against real in-memory SQLite and is in both
the quick checks and **Deploy Worker**. `dev.mjs` routes `/arcade` locally so a test
score never lands on production. Deploy the existing **Deploy Worker** workflow
after publishing; there is no new secret, binding or manual migration.

### Black Tiles runs are checked (2026-12-26)

`POST /arcade/runs` gives a device `{ticket}`. A run's id is `<ticket>-<n>`, which also lays out its tiles, and the score
is sent with `taps`: a column letter and base-36 milliseconds for each. `tiles.mjs` plays them again through
`black-tiles/rules.js` (so the deploy checks that file out too) and works out the score itself. It turns down a wrong column, a tile
that wasn't on the board at that moment, more than 20 taps in 0.9 s, gaps too even for a hand, and more playing time than the
ticket has existed. That takes well under a millisecond. Bodies with taps may be 600 KB; Speed is capped at 3,300 tiles.

What fails, or comes with no taps, is **held**: the answer has `held: true`, the board doesn't show it, and it waits in
`arcade_aside` for Ric. Held, not refused, because it may be honest: saved by an older page, or before the phone had a ticket.

`/arcade/admin` is Ric's (`x-admin-session`, as `/stats`): GET `?board=` lists ids, held and removed; POST
`{action: remove|restore|discard, id}`. Nothing is deleted, so each undoes. The page is `/admin`'s Scores tab.

## Arcade online rooms (Chess and Checkers)

Added 2026-11-21 (Ric: "multiplayer for chess and checkers needs to be in").
`POST /arcade/rooms {game:'chess'|'checkers', color:'w'|'b'}` starts a room and
returns `{code, token, seat:'h'}`; `POST /arcade/rooms/<CODE>/join {}` gives the
second seat once (`409` after); `GET /arcade/rooms/<CODE>?from=n` returns
`{game, hostColor, guest, n, events}`; `POST /arcade/rooms/<CODE>/events
{token, n, t, v?}` appends one event (`m` with a move, `resign`, `offer`, `accept`,
`decline`, `again`). `n` is the count the sender last saw, so a write against a room
that has moved on is refused with `409` and the page catches up and retries.

The Worker doesn't know the rules: both pages replay the same event list with
`engine.js`, so they agree, and a move that isn't legal there is skipped by both.
Seat tokens are random; only their SHA-256 is stored. No accounts, no lobby, nothing
listed publicly; a code is the only way in. Rooms idle for 14 days are deleted when a
new one starts; starting rooms is throttled to 30 per ten minutes per address (the
same hashed-address table as scores). Table: `arcade_rooms`, created automatically
in `STATS`. Tests are in `arcade.test.mjs`. Deploy with **Deploy Worker**; nothing
else to set up.

## The visitor counter

Every visitor-facing page loads `assets/visit.js`, which posts one beacon per
page view to `/hit` and a heartbeat a minute while the tab is in front. The
Worker writes them to a **D1** database bound as `STATS`, and
`ricmassey.com/visitors/` reads them back from `/stats` with the site password
(the same `LOG_TOKEN` sign-in as Training). `visitors.mjs` says exactly what a
row holds; the short version is a random browser id, a random session id, the
path, the referring site's hostname, the country / region / city, a browser /
OS / device word, the language, a screen-width class, a `?ref=` / `utm_` tag,
time on page and scroll depth, and the hostname of links clicked out. The
counter's database keeps no IP address, no coordinates, no raw user agent, no
other query strings and no cookies. That promise is the database's: the Worker
has Cloudflare's observability on (`wrangler.jsonc`), so Cloudflare keeps its
own invocation log of every request, `/hit` included, for its retention period
— turn `invocation_logs` off there if that should stop too (bug sweep A2b-7).

`assets/clean-address.js` takes `.html` off the address before the counter runs, so
`visit.js` reports `ARRIVED_PATH`, the path as the visitor arrived at it. That keeps a
page's history under the name it already had.

### Inside the games: `/play` and `/stats/games`

Ric, 2026-12-28: "The three metrics I'd prioritize above everything else: active playtime,
voluntary retries, and voluntary return rate." Every game page loads `assets/plays.js`; the
game says when a round really began and how it ended, and one round is one row in `plays`
(same database, same browser id). A round sends a beacon at 15 seconds, every five minutes,
when the page is put away and at the end, each holding the whole round so far, so a lost one
costs nothing. `/admin`'s **Games** tab reads `/stats/games` (owner only).

- **Active** is the page in front with a hand on it in the last minute.
- **Tried again** is another round in the same visit after one ended. A round the page was
  closed on is not asked.
- **Came back** is a later day within a week of the first round, over the last 13 weeks,
  asked only of people who have had that week.
- **Left out**: ignored devices (their past rounds too), `navigator.webdriver`, bots, files, frames.
- `GAMES` in `plays.mjs` lists every fact a game may send, with its range or its few words.
  Anything else is dropped, so no name, typed text or position can be stored. **A new fact
  goes there first**, then in the game, then in `admin/games.js`.
- Hooks: `projects/arcade/app.js` (the nine), `catacombs/plays.js`, `kondrite/plays.js`, and a
  few lines in Black Tiles, FARLIGHT, OFFRAMP and the two sandboxes. All are guarded, so a
  game plays the same without the file. FARLIGHT's rounds end
  as `died`, in the mode `smash`; those with no mode are the hills game it replaced on 2026-12-29, whose score was a distance.
  The sandboxes keep no saves, so "links copied" and "opened from a link" stand in for them.

`node worker/plays.test.mjs` holds the report, `node .github/test/plays.test.mjs` the recorder.

### Most used first: `/popular`

The front door used this ranking until Ric switched it to recent features and
fixed groups on 2026-12-07. `/popular` answers `{ order: ["/weather-pro", "/weather", "/cs", …], days:
30, at }`: every page path ranked by how many **different people** opened it
in the last 30 days (`POPULAR_DAYS`), so one visitor refreshing all afternoon
is still one and a page nobody has found yet can climb quickly. `/weather` and
`/weather.html` are one page. The devices in `ignored` (Ric's own) never
count. `POPULAR_HIDDEN` keeps the front door itself, `admin`, `visitors`,
`account`, HERMISCUS (`projects/dads-race`) and Climbing's Add page out of the
list entirely.

It is the one public window onto the counter, so it publishes the ranking and
nothing else — no counts, no ids, no countries; the test in
`visitors.test.mjs` fails if any of those appear. The answer is cached at the
edge for an hour, so a busy hour costs one query. A page that reads it should
keep the last answer and sort by that, so nothing moves while someone is
looking, and fall back to its own committed order when the service is down.

`/stats` opens to the site password **or** to a site-account session from
`ricmassey.com/admin` (header `x-admin-session`), which it checks by asking
Supabase `is_site_admin()` with it — `SITE_SUPABASE_URL` / `SITE_SUPABASE_KEY`
in the `vars` block of `wrangler.jsonc`, both public values. That path never
touches the password throttle.

The tables make themselves on the first beacon, so setting it up is:

```sh
cd worker
npx wrangler@latest d1 create visitors     # once; prints a database_id
# paste that id into the d1_databases block in wrangler.jsonc
npx wrangler@latest deploy
```

**D1's free plan reads five million rows a day, for everything in the account together**, and
refuses every query after that until midnight UTC. The counter's report is what costs: each
one reads the range fifteen times (about 25,000 rows in December 2026), forty with `full=1`.
On 2026-12-26 open dashboards used the day up and the Arcade's scoreboards went down with them.
Both pages now rerun it every 15 minutes, and ask `/stats/live` in between.
Ric moved the account to the paid Workers plan the same day, which lifts the daily limit; keep the
reports slow anyway, since the paid plan counts rows read too.
`npx wrangler@latest d1 insights visitors --timePeriod=1d --sort-by=reads` shows what is reading.

With no `STATS` binding the Worker runs as before: `/hit` answers 204 and
keeps nothing, and the dashboard says the database is missing.

`node worker/visitors.test.mjs` runs the rules against a real SQLite
(`d1-memory.mjs`), and `node worker/dev.mjs` serves the whole thing locally:
browse a few rooms, then open http://localhost:8799/visitors/?key=local-dev-token.

New pages need the tag too — `<script src="…/assets/visit.js" defer></script>`
before `</head>` — or they are invisible to it. Left out on purpose: the
redirect pages, ATLAS and the account page, HERMISCUS, KONDRITE's test and
tool pages, the visitors page itself, and the generated CS player cards
(`projects/cs/p/`, not yet).

Orrin's status service is a separate Worker in `projects/orrin/server/`.
