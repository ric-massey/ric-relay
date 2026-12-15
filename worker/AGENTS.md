# Rules for AI assistants: the Worker, Strava runs, the training page and Garmin

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

**There is no plan on the site (Ric, 2026-12-15: "no more plan on the website").** The
training pages are a calendar of what happened — runs, climbing days, board nights, races
and notes — and nothing ticks. The past ticks are frozen in `assets/training/history.json`.
The plan is kept privately in `projects/training/plan/` (gitignored); do not publish it,
and do not add anything that reads it, unless Ric asks — "Bringing a plan back" in
`projects/training/README.md` is how. The Worker's matcher is left in place but dormant:
the plan URL it reads is a 404.

**Races are Ric's to add and remove, signed in** (Ric, 2026-12-15: "a way to add in races
that get put on the calendar and an easy way for me to remove them. When logged in").
They live in the Worker's `/races`: a name, a date, a distance, a note, a link — no place
field, ever. The Remove button is drawn only for him; the token is what refuses it.

**Runs are pushed, not written.** `training.html` shows runs that Strava POSTs to the
Worker the moment a watch syncs. `projects/training/README.md` has the full rules; the
ones that constrain edits:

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
- **Only runs tick, and only sessions that match them** — while a plan is published,
  which since 2026-12-15 it is not. Board sessions are already pulled properly onto the
  climbing page — a watch ticking climbing too would double-count the site's one real
  source.

**Garmin is pulled from a button, and none of it is public.** "pull Garmin" on the training
page (signed in) asks the Worker to start `.github/workflows/garmin.yml`, which pulls sleep, HRV,
resting HR, readiness and every activity and POSTs them to the Worker's `/garmin`, one of
the three routes that need a token to *read* — with `/garmin/session` (Garmin's parked
login) and `/stats` (the visitor counter). A new route is public to read only on purpose. The Actions log is public, so that job commits nothing, caches
nothing and prints no values. A Claude session reads it with
`GARMIN_READ_TOKEN` (the `garmin` skill). Never write that export, or anything derived from it,
into this repo. Its README has the rest.
