# Training — the public feed

Public read, private write. Everyone sees the runs, the climbs and the races;
only Ric writes notes and adds races.

## There is no plan on the site (since 2026-12-15)

Ric: "Is there a way to stop the plan on training and make it just be a
calendar of all the days I run and climb?" … "All past stuff can stay. But no
more plan on the website so stop publishing it. Keep the plan somewhere and
I'll modify it if I wanna do it again. And for races. Make it so there is a way
to add in races that get put on the calendar and an easy way for me to remove
them. When logged in."

So, from that date:

- **A day on the calendar is what happened**: a run Strava pushed, a climbing
  day in the climbing log, a board night, a race, a note. Nothing is planned,
  nothing is owed, nothing ticks. The home page's week is miles run, runs and
  climbing days; its "Latest" card is the last day with a run or a climb.
- **The past stays.** Every session that had been ticked was frozen, with its
  title, into `assets/training/history.json` by `freeze-history.mjs` (run
  once; there is nothing left to tick). A past day shows it under "Ticked off".
  The morning-routine ticks are not in it: those sessions left the plan on
  2026-10-30 (Ric: "remove all the warmup morning stuff") and the page had not
  shown them since.
- **Races** live in the Worker's `/races` — anyone reads, the token writes. Add
  one signed in from any day on the calendar ("Add a race on this day") or from
  the Races tab (`trips.html`, which kept its address); each race has a Remove
  button for him and for nobody else.
- **The plan is kept, privately**: the planning app (`index.html`) and the
  exported files in `projects/training/plan/` are gitignored and live only on
  Ric's PC. `export.mjs` writes there now.
- **Workouts and Trips went with it.** `workouts.html` is a redirect to the
  calendar; Trips became Races (the trips were read out of the plan). The
  climbing room's "next day out" card and the add-a-climb page's "training that
  day" box read the plan too, and came out.
- **The Worker still knows how to tick**, dormant: it reads the plan from
  `ricmassey.com/assets/training-plan.json`, which is a 404 now, so runs and
  board nights match nothing. Putting a plan back at that address turns it on
  again with no Worker change.

### Bringing a plan back

1. `node projects/training/export.mjs` and copy `projects/training/plan/training-plan.json`
   to `assets/training-plan.json` (and `crag-plan.json` to `assets/training/`), or point
   `OUT` and `CRAG_OUT` in `export.mjs` back there.
2. Restore the plan-reading pages from git history — the commit that took the plan off
   names itself in its message; `git show <it>^:assets/training/core.js` and the same for
   `training.html`, `projects/training/calendar.html`, `workouts.html`, `trips.html`,
   `assets/training/nav.js`, `climbing.html` and `projects/climbing/add.html`.
3. Decide what races become: the old trips page read races from the plan's `race` protocol.

## The pieces

| what | where | public? |
|---|---|---|
| The planning app | `projects/training/index.html` | **no** — gitignored |
| Its rule harness | `projects/training/test/rules.js` | **no** — gitignored |
| The exporter | `projects/training/export.mjs` | yes (writes to the ignored `plan/`) |
| The plan, exported | `projects/training/plan/` | **no** — gitignored since 2026-12-15 |
| What was ticked, frozen | `assets/training/history.json` (`freeze-history.mjs`) | yes |
| The races | the Worker's `/races` | yes to read, token to write |
| The log service | `worker/` | yes (no secrets in it) |
| The Strava wiring | `worker/strava-setup.mjs` | yes (run once, keys in the Keychain) |
| The pages | `training.html`, `projects/training/calendar.html`, `trips.html` (Races) | yes |
| The Garmin export | `projects/training/garmin/` → the Worker's `/garmin` | **no** — token to read; see its README |

## Why it is split this way

GitHub Pages is static and this repo is public, so **there is no such thing as a
secret in the page**. Any "is this Ric" check written in JavaScript is
decoration — anyone can open devtools and flip it.

So the gate lives in the one place the public cannot read: a Cloudflare Worker
holding a token. The page is free to render whatever controls it likes. A write
without the token gets a 401 and nothing happens. That is why the client is
allowed to be naive, and why owner mode is a *rendering hint* rather than a
security boundary.

`index.html` stays off Pages entirely. Not because sessions are sensitive — they
are published — but because it holds the work rota, the free-hours table, the
sleep window and the Apex schedule, which together are a weekly timetable of
when the house is empty. That is a different thing from a training log.

The exporter is an **allowlist** (`PUBLIC_FIELDS`). A new field added to the
planning app is private until somebody deliberately publishes it, because the
planning app gets edited far more often than the exporter does. It also runs a
leak guard over its own output and refuses to write if anything private appears.

## Changing the plan

```bash
node projects/training/export.mjs
```

Regenerates `projects/training/plan/training-plan.json`, which nothing on the
site reads — see "Bringing a plan back" above to publish one again.

**There is no morning routine any more** (Ric, 2026-10-30: "remove all the
warmup morning stuff"). The Morning practice and Quick reset sessions came out
of the planner along with their protocols (`wristdaily`, `micro`, `mobility`,
`meditate`).

## Deploying the log service

Once:

```bash
cd worker
npx wrangler@latest secret put LOG_TOKEN
```

Pick something long and random. It never goes in this repo. Then:

```bash
npx wrangler@latest deploy
```

That prints `https://training-log.<subdomain>.workers.dev`. It is already wired
into `training.html` as `LOG_HOST`; change it there if the subdomain differs.

## Signing in

Type the password into the box at the bottom of `training.html`, or the one at
the bottom of `climbing.html`. Either one signs you in on both — they share the
same origin and the same stored key. (`projects/climbing/add.html` still carries
a box of its own, for landing there on a stale token at a crag.)

`POST /auth` checks it the moment you type, so a wrong password says so straight
away rather than failing silently on the first tick an hour later.

The one-tap link still works if typing on a phone is the friction you are trying
to avoid:

```
https://ricmassey.com/training.html?key=THE_TOKEN
```

The key is stored in `localStorage` and stripped from the address bar
immediately. It does pass through browser history on the way in, which is why
there is a sign-out button.

## Notes and races

Signed in, every day on the calendar has a notes box: type and hit Enter to
post publicly, or the **Private** button to keep one to yourself. Private notes
are visible to you when signed in and to nobody else, ever — there is a test
for it. Notes written with no signal wait on the device and send themselves.

Races: open the day and use **Add a race on this day**, or the form on the
Races tab, which takes a date. Name, distance, a note (a goal time), and a link
to the race page if you like. **Remove** on the race takes it off, after a
confirm. A race needs no signal-proofing: if the write fails the form says so
and nothing changes.

Ticking stopped on 2026-12-15 with the plan. The sections below describe how
runs and board nights used to tick sessions; the plumbing is still there
(dormant, see the top of this file) and the runs still arrive the same way.

## Board nights (they used to tick too)

Same outcome as runs, different plumbing, and the difference is worth knowing
because it changes what you can expect.

Strava pushes: a run is on the site seconds after the watch syncs, from
Cloudflare, whether or not any of Ric's machines are on. Kilter and Tension have
no webhooks at all, and their credentials are an account password rather than a
revocable token — that is not going into Cloudflare, so something has to poll.
Since 2026-11-02 that is `.github/workflows/boards.yml`, **hourly** on GitHub
Actions (it was a launchd job on the Mac, which stopped in October): it pulls
both logbooks, commits and pushes `board-data.js` when it changed, then runs
`board-tick.mjs`, which posts the dates it found to the Worker's `/board`. So:

- A board night ticks its climbing session **within the hour**, not instantly.
- No computer has to be on. GitHub's clock can run a few minutes late.
- It is safe to run as often as you like: the Worker refuses to tick a session
  that has already been decided, so a box you unticked on purpose stays
  unticked, and a re-run changes nothing.

Only **dates** are sent. What was climbed is already published in
`projects/climbing/board-data.js`, and the training page reads the detail from
there — a second copy inside the Worker would be the same logbook twice, free to
drift apart. The climbing session's dropdown shows each board separately, with
grade, angle and tries, on the board's own scale.

The climbing session's panel also draws the night's hardest route — sent or
not, ranked by the board's own difficulty — lit on the board, the way the Boards
page draws it, and the calendar marks a board night 🧗 like a day at the crag. Each board says how many attempts the night took in all, the route says
its own count, and a climb that did not go says "N tries, no send" (Ric,
2026-11-02).

The page also ticks the session by itself from `board-data.js`
(`tickBoardNights()` in `assets/training/core.js`, 2026-11-02): the day's first
climbing session, shown "via Kilter/Tension", only where you have not ticked or
unticked it — so the check mark needs no token at all. It is not saved; the
Worker's tick is the saved copy, and it needs the token.

Online that is the `LOG_TOKEN` Actions secret (optional — without it the run
leaves a notice and the page still ticks). On the Mac it reads the Keychain:

```bash
security add-generic-password -s training-log -a rmbuster82 -w
```

Without it the sync still works and the logbook still updates — only the ticking
is skipped, and the log says so. Check what it would do without sending
anything:

```bash
node projects/climbing/board-tick.mjs --dry-run
```

After changing the cadence, reinstall the agent or launchd keeps the old one:

```bash
launchctl bootout gui/$UID/com.ricmassey.board-sync && cp projects/climbing/board-sync.plist ~/Library/LaunchAgents/com.ricmassey.board-sync.plist && launchctl bootstrap gui/$UID ~/Library/LaunchAgents/com.ricmassey.board-sync.plist
```

## Runs arrive by themselves

A run finishes, the watch syncs to Strava, Strava POSTs the Worker, and the run
is on the calendar before you have taken your shoes off. Nobody opens the site.
(Until 2026-12-15 it also ticked the run session planned for that date.) The run also shows up on the day as a card —
distance, time, pace — linking to the activity on Strava.

The webhook body carries only `{aspect_type, object_id, owner_id}`: no date, no
sport, no distance. So every fact used is read back from the API afterwards with
Ric's own token, never from the body. That is what makes the endpoint safe to
leave open, which it has to be — Strava does not sign its events. A forged POST
can only choose which activity id gets looked up, and the token returns
activities belonging to the person who issued it.

### The rules it follows

- **Only runs tick anything.** `Run`, `TrailRun`, `VirtualRun`. A
  `WeightTraining` is not evidence a body session happened, and board
  sessions already have a real source on the climbing page — a watch ticking
  those too would double-count the one thing on this site that is properly
  pulled. Everything else is still recorded and shown; it just ticks nothing.
- **A run on a day with no run session ticks nothing** and appears as a card
  anyway. Unplanned is not the same as unrecorded.
- **A run lives inside the session it answered.** One chevron, on the session
  you tick, opening the workout you were meant to do and then the run you
  actually did: distance, elapsed, average and best pace, elevation, average and
  max heart rate, temperature, and the route on a map. A run the plan has no
  slot for — an unplanned one, or a ride — keeps a card of its own, because
  there is no session to fold it into.
- **Most of what Strava sends is stored but not drawn.** Splits, cadence,
  calories, relative effort, kudos, PRs, the watch model. Each is one line in
  `runDetail()` to put back, with no re-ingest and no Worker deploy — the page
  draws only the fields it asks for.
- **The week's mileage is what you ran**, summed from Strava and shown against
  the plan's target: "7 of 10 mi". Only runs count, so a ride does not flatter
  it. Signed in, private runs count too — see below.
- **Under 500 m ticks nothing.** Starting a watch by accident in a car park
  makes a 40-metre activity, and without a floor that would tick off the long run.
- **The route is published; nothing else about where is.** The encoded polyline
  is kept and drawn on a real map in the run detail — Ric's decision on
  2026-08-17, reversing what this file used to say. `start_latlng`, city,
  address and timezone are still refused, the leak guard still runs over the
  result, and the route comes in through one named field rather than by copying
  Strava's `map` object whole. Everything else is still rebuilt from
  `ACTIVITY_FIELDS`, the same direction as `PUBLIC_FIELDS` in `export.mjs`.
- **A visitor cannot see the route for five minutes.** Long enough that the map
  is never up while he is still standing at the trailhead, short enough to be
  invisible otherwise. Counted from when the Worker took the activity in, not
  from when the run started — `start_date_local` is a local time wearing a `Z`
  and a five minute hold cannot survive a timezone of error. Signed in, Ric
  sees his own route immediately.
- **The map is OpenStreetMap tiles, drawn by hand.** No Leaflet, no API key, no
  script from anywhere: the page does the Web Mercator arithmetic itself, places
  `<img>` tiles, and draws the route over them as SVG. This is the only external
  host the site talks to. If the tiles fail the route still draws.
- **Private on Strava stays private here — from visitors.** A run marked "Only
  You" or followers-only still ticks its session, but it is not republished, its
  name is not even written to storage, and no splits are kept for it. Signed in,
  Ric gets it back: the card appears labelled "only you", and its distance
  counts towards the week. Withholding it from its own author was the wrong
  reading of the rule — it made his own mileage wrong on his own page, with
  nothing on screen to explain the gap. The page asks with his token, and the
  reply on that path is `cache-control: private, no-store`, so nothing in the
  middle can hold his copy and hand it to somebody else.
- **A tick you touched is yours.** Ticks placed by Strava are marked `auto` and
  the page says "via Strava" on them. Touching that session clears the mark, and
  deleting the run on Strava then leaves your tick alone. Delete a run you never
  touched and its tick goes with it.
- **And it stays yours in both directions.** Strava fires a webhook again every
  time an activity is edited, so renaming a run hours later replays the whole
  path. If you unticked the session in between — the watch counted a warm-up as
  the workout, say — the replay leaves it unticked. Deciding it did not happen
  is a decision, and the rename is not an argument against it.

### Wiring it up, once

Make an API application at <https://www.strava.com/settings/api> with
**Authorization Callback Domain** set to exactly `localhost` — that is for the
one-time authorize below; the webhook callback is a different field and is not
checked against it. Then:

```bash
echo '{"client_id":"YOUR_ID"}' > worker/strava-account.json
```
```bash
security add-generic-password -s strava-api -a YOUR_ID -U -w
```

The second prompts for the client secret without echoing it. Never pass `-w` a
value on the command line — that puts the secret in your shell history.

```bash
node worker/strava-setup.mjs authorize
```

Opens a browser, catches the code on localhost, and prints the exact `wrangler
secret put` commands with the values filled in. Run those, then deploy, then:

```bash
node worker/strava-setup.mjs subscribe
```

Strava validates the callback during that request and expects an answer in two
seconds, so the Worker must already be deployed with `STRAVA_VERIFY_TOKEN` set.
`status` shows the current subscription; `unsubscribe` removes it. One
subscription per application — a second is an error, not a second feed.

The refresh token you paste into Cloudflare is a **seed**. Strava rotates it and
kills the old one immediately, so from the first refresh onward the live token
lives in the Worker's storage. Getting that wrong is the failure that breaks the
integration silently, weeks later, on a token that used to work.

### Seeing it work without a Strava account

`dev.mjs` fakes the Strava API, so the whole path — webhook, token refresh,
allowlist, match, tick — runs locally against an invented activity:

```bash
curl -s -X POST 'localhost:8799/strava?date=2026-08-17' -H 'content-type: application/json' -d '{"aspect_type":"create","object_type":"activity","object_id":900001,"owner_id":7}'
```

The invented activity carries coordinates and a polyline on purpose, so the
local page proves they never arrive.

## Logging a climbing day

`projects/climbing/add.html` — date, where, routes, done. No markdown, no build
step, no help required. It is live on both pages before you have driven home.

The training calendar shows the day as a climbing day, because the dates
match. Nothing to configure. (Until 2026-12-15 it also named the training
session planned for that date and ticked it off; the plan is off the site.)

`climbs.md` is still the archive and is still edited by hand. Days added here go
to the log service and are merged into the climbing page at render time, tagged
`source: "web"`. If a date exists in both, the markdown wins — it is the
considered record and the web entry was the note scribbled in a car park.

## Regenerating the static file

```bash
node projects/climbing/build-climb-days.mjs
```

Rebuilds the small date index the training calendar uses to spot a climbing
day. Run it after `build-data.py`.

## Tests

```bash
node worker/test.mjs
```

Asserts the part that actually matters: writes without the token change nothing,
private notes never reach a public read, the owner can still re-read his own
private notes, and two devices ticking the same day do not erase each other.

Races too: a visitor cannot add or remove one, the owner can, a bad date or a
missing name is refused, an edit stays on its id, and a link that is not http(s)
is dropped.

The Strava half is asserted there too, with a fake Strava and a fixture plan, so
none of it needs an account or a network: no coordinate reaches storage, a
forged webhook achieves nothing, a run only ticks a session that matches it, a
private run ticks without being republished, and the rotating refresh token is
kept rather than the seed.

`node projects/training/test/rules.js` runs the planning app's own rules, but
only if you have the private `index.html`.

## Local development

```bash
node worker/dev.mjs
```

Serves the site and the log API on one origin at `localhost:8799`, using the
real Worker class with an in-memory Map for storage. Owner mode with
`?key=local-dev-token`. Nothing persists; nothing touches Cloudflare.

## What is published, and the consequence

**Since 2026-12-15 no plan is published**, so nothing below about sessions and
venues is live — it is the record of what was decided while one was. What is
public now is what happened (runs, climbing days, what was ticked) and the races
Ric adds, which are a name on a date, never a place.

Sessions published **on their scheduled date, with venue names**, and notes are
**public by default**. Those were deliberate choices.

The consequence, recorded here rather than discovered later: the published file
is a forward-looking calendar of where this person will be. `2026-11-08` says
Obed, and it says so in advance. If that ever stops being the intent, the
switches are `PRIVATE_SESSION` and `PUBLIC_FIELDS` in `export.mjs`, and the
`publicView` filter in `worker/worker.mjs`.

**That intent narrowed on 2026-09-18, and this is the half that changed.** The home
crag no longer publishes by name. Ijams is five minutes from the house and turns up
most weeks; "Outside" is a day with no crag picked yet. Between them that was most of
the year, and naming the first of them was the part that made the file a standing list
of a specific place on a specific date. Both now publish as **`Rope Day`** or
**`Boulder Day`** — what the day IS, so you still know which rack to pack, without
saying where.

Named destinations still publish: the Red, Chattanooga, Looking Glass, the Obed. A trip
you book time off for is the one case where the place is the point, and there are four
of them in the year rather than forty.

The switch is `genericVenue()` in `export.mjs` and the `GENERIC` pattern above it —
widen that regex to hide another venue, empty it to go back to naming them all. It
rewrites three things, because naming a crag in one field and not the others fixes
nothing: the `venue`, the session `title`, and any segment of `meta` that was a place.
It also renames the `ijams` protocol, whose spec was a description of that crag — how
many routes, what the rock is, which way it faces — which identifies it to anyone local
far better than the word did.

`genericVenue()` recognises its own output, and has to: the rewrite replaces the title,
and the title is one of the things it reads to spot a home-crag day. Without that, a
second pass over rewritten data finds no "Ijams", decides the venue is a real one, falls
through to the prose parser and comes back with nothing — which the crag build's
placeless guard stops, loudly. That is the guard doing its job, not a bug in it.

**The climbing log is a separate decision and still names crags.** `climbs.md` is the
record of where he actually went, and that is the point of the climbing room. This
change is about the forward-looking plan only.

Runs from Strava publish **the route** — the actual line, on a map, five minutes
after the run lands here. Ric chose this on 2026-08-17 knowing what it means: the
routes he runs most, including the point he starts and finishes at, are readable
by anyone who opens the page. Strava's own privacy zones do not help, because
this is fetched with his token and Strava returns the real line to its owner. The
switches are `polyline` in the `LEAKY` guard and the `route` block in `trim()`;
turning them off stops new runs, and old ones keep their route until re-ingested.

They also publish **the name you gave the activity**, plus distance, time and
elevation. A title is free text, and "Sharp's Ridge repeats" is a place — though
next to a map of the place, that hardly matters now. Runs marked private on
Strava are exempt from all of it: they tick their session and publish nothing.

They also publish **heart rate** — average and max — along with cadence,
calories, temperature, relative effort and the watch model.
That is health data about a named person on a public page, and it is published
on purpose: Ric settled it on 2026-08-17, having been asked plainly. This site
is a training diary and the numbers are the diary. Nobody needs to raise it
again.

Should it ever need undoing, the switch is one line — drop `average_heartrate`
and `max_heartrate` from `ACTIVITY_FIELDS`, and `average_heartrate` from
`SPLIT_FIELDS`, in `worker/worker.mjs`. The cells disappear on their own,
because the page draws only the fields that arrive.
