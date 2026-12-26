# ATLAS

A private map for three people. Pins carry a name, a description, photos, a
running log of notes, and who dropped them and when.
Any of them can add one; all of them can find it again, which is the whole
point — you can go to a cave your brother found without your brother.

The app lives in the public site repo and is served from `/atlas`, but the only
thing committed here is code. Every coordinate, note and photo lives in Supabase
behind row-level security, and nothing that identifies a place is ever in git.

---

## Setup (once)

### 1. Run the migrations

```bash
supabase link --project-ref ljnwclgjfctotkmqdlqh
supabase db push
```

**Away from the computer** (2026-12-11): Actions tab → **ATLAS migrations** → Run workflow
(`.github/workflows/atlas-migrate.yml`). `check` lists what the live database has not had yet and changes
nothing; `apply`, with the word `apply` typed in the confirm box, runs it. It needs the repository secret
`SUPABASE_DB_PASSWORD` (no access token since 2026-12-24: that one expired and stopped it). The CLI is pinned at 3.x there, which targets the local
database unless given `--remote`; on the computer, newer CLIs need `supabase db push --remote` too.

Schema changes are migrations in `supabase/migrations/`, not copy-paste.
There is deliberately no `schema.sql` to paste into the SQL editor any more.
There used to be one — a copy of the first migration, marked "safe to re-run" —
and re-running it on a migrated database would have recreated the original
`crew reads pins` policy with `using (true)`, over the top of the private-pin
policy of the same name from `personal_pins.sql`. That is every personal pin
shown to every approved account. Removed 2026-09-24; the migrations are the
only schema.

### 2. Custom SMTP

Nothing goes out until this is done, and that is the trap: Supabase's built-in
sender does **2 messages an hour** and delivers only to addresses belonging to
the project's own organisation — which is to say, to you. Invite your brother
without SMTP and the invitation goes nowhere and says nothing about it.

Resend is free at this scale (100 a day) and takes ten minutes.

**Verify a subdomain, not the domain.** `ricmassey.com` already has MX records
pointing at Namecheap's email forwarding; aiming those somewhere else would
quietly stop mail to `ric@ricmassey.com`. Resend's default —
`send.ricmassey.com` — puts its MX on a subdomain and leaves the forwarder
alone. Take the default.

1. resend.com → **Domains → Add Domain** → `send.ricmassey.com`.
2. It hands back three records — MX, SPF (TXT), DKIM (TXT). Add them at
   Namecheap under **Advanced DNS**, putting in the *host* field exactly what
   Resend gives (`send`, `resend._domainkey.send`, …) and not the full name;
   Namecheap appends the domain itself, and a host of `send.ricmassey.com`
   becomes `send.ricmassey.com.ricmassey.com`. Verification takes minutes.
3. **API Keys → Create**, sending permission only. It is shown once.
4. Supabase → Authentication → **Emails → SMTP Settings**:

   | Field | Value |
   |---|---|
   | Host | `smtp.resend.com` |
   | Port | `465` |
   | Username | `resend` |
   | Password | the API key |
   | Sender email | `atlas@send.ricmassey.com` |
   | Sender name | `ATLAS` |

   The sender has to be on the verified domain. It does not have to be a mailbox
   that exists — nobody replies to an invitation.
5. Authentication → **Rate Limits** → emails per hour: **2 → 30**. Turning SMTP
   on does not raise it for you.

The API key lives in the dashboard and nowhere else. `supabase config push`
overwrites live auth settings wholesale, so `[auth.email.smtp]` in `config.toml`
reads the key back out of `env(RESEND_API_KEY)`:

```bash
RESEND_API_KEY=re_... supabase config push
```

Push without it and SMTP is cleared — no error, just invitations that stop
arriving.

### 3. The door: sign-up is open, and your approval is the lock

Since 2026-09-23 this project is **one account for the whole site**: ATLAS,
HERMISCUS, Studies' trial alerts (`projects/psyche/README.md`), and any page added later. Anybody may make an account at
`ricmassey.com/account/` (or type `login` at the terminal). A new account opens
**nothing** until you approve it and tick which pages it gets — at
`ricmassey.com/admin/` (terminal: `admin`) since 2026-10-16, which also invites,
edits, emails, bans and deletes. Its server half is
`supabase/functions/site-admin/`; setup is in [`admin/README.md`](../admin/README.md).

Authentication → Sign In / Providers → Email:

| Setting | Value | Why |
|---|---|---|
| Allow new users to sign up | **ON** | Accounts arrive as requests. The lock is below, not this switch. |
| Confirm email | **ON** | Since 2026-10-17. Off, a sign-up never proved its address (anyone could ask in someone else's name) and an unaccepted invite could be claimed by signing up with its address. SMTP is live, so the mail arrives. |

Site URL and Redirect URLs must include both `https://ricmassey.com/atlas/` and
`https://ricmassey.com/account/`.

**How the lock works** (migration `20260923200000_site_accounts.sql`):

- `site_pages` lists the pages; `site_access` says who may open which;
  `access_requests` holds each account's request and your decision;
  `site_admins` is you.
- `has_page_access('atlas')` is a **restrictive** policy on every ATLAS table and
  on the photo and avatar buckets. Restrictive policies are ANDed with the
  permissive ones already there, so every older rule still applies — only now to
  somebody you let in. The three DEFINER functions that read past policies
  (`lookup_username`, `people_i_can_draw`, `set_username`) check it themselves.
- An account you **invite** from the dashboard is approved for ATLAS on the spot,
  as before. An account that signs itself up waits.
- `test/site-accounts.test.mjs` runs all of this against a real local database:
  `supabase start && supabase db reset --local`, then run the file. Without the
  local stack it skips. With it, a stranger is shown to get nothing, asking,
  approving, per-page access and denying are all walked through, and removing
  one lock makes it fail.

**An open page needs no approval** (2026-12-10, migration `20261210120000_catacombs_accounts.sql`). A
`site_pages` row with `open = true` is any account's: `has_page_access` answers yes to anybody signed in and not
banned, asking for it (`account/?for=catacombs`) files no request and sends you no email, and the account page lists
it as already theirs. There are two: Black Tiles, for its settings (2026-12-25, `black-tiles/README.md`), and Catacombs,
for its settings and prizes (`catacombs/docs/ACCOUNTS.md`); its prizes are written only by the `catacombs-claims` Action with the service role, as the repository secret
`CATACOMBS_SERVICE_KEY`. ATLAS, HERMISCUS and Studies stay closed.

**Adding a page later** is one row: `insert into site_pages (key, label, blurb,
path, sort) values (...)`, then the page asks `SiteGate.check('<key>')`
(`assets/site-gate.js`). Remember what that can and cannot do: it decides what a
page *shows*. A page whose content is committed to this public repo is only
curtained. Real privacy needs the content in this database, behind
`has_page_access('<key>')`.

**Signing up asks for the page they found.** A locked page's "no account?" link
carries it (`account/?for=atlas`), and the sign-up form asks for that page only —
no list to tick, no note. Arriving with no `for` (the terminal's `login`) just
makes the account, and they ask from the page itself later. A new page's own
"no account?" link needs its `?for=<key>`.

**Asking for more.** There is no "ask for more" list anywhere — Ric wanted people
to ask only for a page they have actually gone to. A signed-in account that opens
a locked page it lacks gets a **request permission** button on that page's
waiting screen (ATLAS's own, and `SiteGate.requestAccess(page)` for the rest).
Their request goes back to pending; they keep what they have while you decide,
and approving from the card adds the new page.

**Email when somebody asks** (migration `20260924010000_ask_for_more_and_tell_ric.sql`).
Every request that reaches the queue sends you an email through Resend, at most
one per account per ten minutes. It stays silent until two secrets exist in
Supabase Vault. Put them in with the SQL editor, never in this repo:

```sql
select vault.create_secret('re_...your Resend API key...', 'resend_api_key');
select vault.create_secret('you@example.com',            'admin_notify_email');
```

The sender is Resend's `onboarding@resend.dev`, which needs no domain setup and
can only deliver to the email address the Resend account was made with — so
use that same address for `admin_notify_email`. To change either later,
`select vault.update_secret(id, 'new value') from vault.secrets where name = '...';`

**If the admin panel does not appear for you**, the migration looked for the
username `rmbuster82` and did not find it. In the SQL editor:
`insert into site_admins select id from auth.users where email = '<your email>';`

### 4. Invite the others

Authentication → Users → **Add user → Send invitation**, with their real email.

They get an email, click it, land on ATLAS, and **choose their own password**.
You never pick or text anyone a password. That flow doubles as the reset path —
"forgot my password" on the sign-in screen sends the same kind of link.

Straight after the password they get the **first run** (below): what to call
them, what they look like, whether ATLAS may ask the phone where they are, and
the town the map should open on. Nothing on it is compulsory and all of it is
in settings afterwards.

To add a fourth person later, that's the whole process: one invitation.

---

## Running it

From anywhere in the terminal:

```bash
atlas
```

`map` does the same thing. It starts a server if one isn't already up and opens
the app; `atlas live` opens the deployed one at ricmassey.com instead, `atlas
stop` shuts the local server down, `atlas log` follows it.

The function is `atlas.zsh` in this directory, sourced from `~/.zshrc`. It
serves the **whole site repo** on 8912 rather than this folder on its own,
which matters more than it looks: in production the app is at `/atlas/`, and
`http://localhost:8912/atlas/` is the one local address in Supabase's redirect
allowlist. Serve this folder as a site root on some other port and every invite
and password-reset link bounces — which is exactly the flow you most want to
test locally.

Geolocation needs a **secure context** — `localhost` counts, a bare IP on your
LAN does not. That is why the server binds to 127.0.0.1 and doesn't offer
itself to the network: pointing a phone at your laptop's LAN address would only
produce an app that can never find you. Test on a phone against the live site.

---

## Using it

The **home button** at the top left, beside **layers**, returns to the main
RIC//NET front door (`../index.html`). Added 2026-11-27 at Ric's request:
"there needs to be a button to go back to my main website". It is a normal
link, so it works when ATLAS was opened directly or installed on a phone.

A pin's sheet takes the bottom half of the screen and the map keeps the top
half, with the pin centred in the part you can still see — so the ground is in
front of you while you write about it. The sheet scrolls inside itself and
**save** is stuck to the floor of it, so filling one in is something you go down
through rather than something that buries the map.

**Take the grip at the top of the sheet and it moves.** Up goes to full height,
which is what you want at home with a keyboard and eleven things to type; down
goes back to half, which is what you want standing at the gate; further down
closes it. It lands on one of those three, never between them.

Getting that right is a camera setting rather than an offset: the map is given
bottom padding equal to the sheet, which moves the map's own idea of its centre
up into the visible half. The crosshair, the eased flight, and anything later
that asks the map where the middle is all follow from that one number instead of
each carrying its own correction — and since the sheet now moves, that number is
one custom property, `--sheet-frac`, that the drag writes and the rest reads.

Inside, it is groups rather than a list: **photos**, **whose land**, **notes**.
Every button sits under the heading that says what it is for, because the
question in the field is rarely "what does this button do" — it is "which of
these do I want", and that gets answered by what a button is *near*.

- **Press and hold the map** — the only way a pin is made, and there is no
  button for one, because a button would be a slower way of saying the same
  thing. Hold without dragging; drag and it is a pan, which is the whole
  distinction. 12px of drift is still a press, because nobody holds a phone
  still. Name and description are optional — drop it now, fill it in at home.
  While the map has nothing on it, it says so on screen: a gesture leaves no
  trace, so it gets told to you once, when you have nothing else to look at.
- **the crosshair button**, bottom left — centres on you, and its ring turns
  accent once the app has a fix. Press and hold your own dot to pin where you
  stand. It is only there while **use my location** is on.
- **use my location**, under **settings → my location** — off and ATLAS never asks
  the phone where you are: no blue dot, no crosshair button, no distances in the
  list, and no call made on boot or on a tap. This is a different switch from
  the browser's permission, and both of them exist for a reason: the permission
  answers "may this site ask", and this one answers "does ATLAS want to know".
  Having only the first is what makes people deny location forever rather than
  dig through Safari's settings to take it back.
- **what kind of place it is** — cliffs, caves, trails, tunnels, abandoned
  buildings, mountains, towers, other. Chosen on the pin, and it is what the
  pin's **colour** means: nine colours, each measured to stand clear of the
  halo drawn around it in both themes and to be unmistakable for any of the
  other seven at 28px on satellite imagery. `test/contrast.test.mjs` holds both
  of those.

  Colour used to say whose pin it was. It says what the place is now, because
  only one thing can be encoded in a colour and still be read at a glance, and
  on a shared map of finds the kind is what you are scanning for — who dropped
  it is written on the pin's own sheet and on every row of the list. Yellow
  still outranks everything: a pin that has not synced yet is not a place
  anyone else can go to.

  The `kind` column has been on the pins table since the first migration and
  nothing ever wrote to it, so this needed no migration. Deliberately **not** a
  check constraint: an unrecognised kind falls back to "other" in the app and
  still draws, lists and filters, where a constraint would turn a future rename
  into a write that fails on a phone in a canyon.
- **filtering** — the kind chips in the foot of the search screen turn kinds on
  and off, and they filter the map as well as the list. Turning the last one off
  turns them all back on rather than leaving you a blank map with no way to read
  why. While a filter is on, the search bar carries a dot — a filtered-out pin
  should never look like a lost one.
- **your monogram** — opens settings. It used to sign you out on a single tap,
  which is a destructive action on the smallest target on screen behind a
  tooltip nobody reads on a phone.
- **the search bar**, along the bottom next to the crosshair — the way into
  everything the app can list. There is no separate list button any more,
  because the list of places and the results of an empty search are the same
  list. It is a button rather than a live field: a text box sitting on the map
  is a keyboard waiting to cover the map, and there is nothing to type into
  until you have said you want to search.

  Pressing it does not take you to a screen. The field moves to the top with a
  back arrow beside it, and the answers come up as a sheet from the bottom with
  the **map still live in between** — searching is nearly always about ground
  you can already see, so covering that ground in order to ask about it was
  backwards.

  The sheet takes the same grip as a pin's, and lands on the same kind of
  stops: **full** for reading a long list, **half** to start, and **peek** —
  pushed down out of the way, which is what you want the moment a result makes
  you look at the map. Taking hold of the grip also puts the keyboard away,
  because a push downwards is a request to see the ground and answering half of
  it is worse than not answering. Shove it well past peek and the search closes
  altogether; the arrow in the corner does the same thing on purpose rather
  than by accident.

  With nothing typed it is the old feed, and it is built for the question it
  actually gets asked: somebody has handed you a place, do you want to go. So a
  row is a photo of it, one line of what it is, who found it, how many notes it
  has picked up since, and how far it is from you — rather than a name and a
  pair of coordinates. Nobody ever decided to drive somewhere because of its
  longitude. Sorted by the last thing that *happened*, not the day it was
  dropped: a note left on a two-year-old pin means somebody just went there, and
  that is news.

  Type, and it is **two questions in one box**, kept apart on purpose. Your own
  pins are already on the phone, so they are searched on every keystroke, for
  free, in a canyon: name, description, kind, who dropped it, and the words in
  every note. A name match outranks a note match at every grade, every word you
  type has to land somewhere (two words narrow, they never widen), and when a
  note is the only reason a pin is in the list, that note is quoted back — or a
  search for "locked" returns a list of names with nothing to do with it.

  Everywhere else — towns, creeks, peaks, forest roads, wilderness areas — is
  **Nominatim**, the same OpenStreetMap data the street base map and the trail
  overlay are drawn from, so a road you find is a road you can see underneath.
  It costs a request over cell data, so it waits for you to stop typing and for
  there to be a real word to ask about, one request a second at most, and the
  request in flight is aborted the moment the query moves on. Every state says
  which it is: "no signal", "could not reach the index" and "nothing by that
  name" are three different answers that all look like an empty list.

  **A coordinate is a third thing, and it comes before both.** Type
  `39.50417, -111.20833` — or `39°30'15"N 111°12'30"W`, or `N39.5 W111.2`, with
  the marks or without them, and in whichever order the hemisphere letters say
  — and the list stops being a ranking. There is one place that means, so there
  is one row, and pressing it jumps there and **starts a pin on the spot**.

  That is what typing a coordinate is usually for. Somebody reads you a number
  over the radio, or a forum post gives a trailhead as six decimal places, and
  what you want is not to look at it — it is to write down what it is while you
  still have the words. The pin opens with an empty name and nothing is written
  anywhere until you save it, so it is also just a way to go and see.

  Nominatim is never asked for one, which is a request saved and, more to the
  point, the reason a number read out over the radio still finds its ground in a
  canyon with no signal. What the parser must never do is match something that
  is not a coordinate: `5 W` is a forest road and `39` is somebody still typing,
  and a false positive here would not show a bad result — it would replace the
  whole list with one wrong place. Latitude comes first, as every map on earth
  writes it, unless the first number is past the pole — then it was pasted
  longitude-first and is put back the right way round.

  **Where you are asking** is three chips under *areas & roads*, because the
  three questions are genuinely different and nothing in the words you type
  tells them apart:

  - **near me** fences the search to a 160 km box around you. This is the
    default and it is what makes a brand name work at all: unbounded, `rei`
    comes back as a town in Brazil, one in Catalonia and a peak in Japan —
    every one of them a better "place named Rei" than a shop. Fenced, there
    are no such towns to beat the shops, so the shops are the answer. If it
    finds nothing it asks the world instead, and says so.
  - **in this view** fences it to the piece of ground on screen. Pan over a
    canyon, search "spring", get the springs in that canyon. Nothing there is
    nothing there — this one does not widen, or the control would be doing
    nothing.
  - **anywhere** is the whole index, for the trip you have not taken yet.

  Results are ranked by importance *plus* how close they are, capped so a
  national park still outranks a hardware store in the next town but two shops
  of equal standing are decided by distance — which is the case where distance
  is the whole question. The same object listed three times by the index (a
  building, its entrance, its address point) is listed once. An area is flown to
  as a box and a point as a point: a wilderness area framed as a point drops you
  in the middle of it at street zoom with no idea how big it is.

  What the map found stands on it with its name beside it until you look for
  something else or tap it away. Deliberately not a pin — a pin is somewhere the
  one of you has been and written up.

  Distances appear once the app knows where to measure from, which is your own
  position, or your home town, or failing both the middle of the map. The near
  chip is named after whichever it got — "near me" is a promise the app cannot
  keep with location switched off. `test/search.test.mjs` holds the ranking and
  the bounding-box conversion, which are the two things in here that go wrong
  without throwing.
- **save maps for offline** — at the bottom of **layers** (below).
- **settings** — you, my location, home, colour, light and glass. Reachable
  from the sliders button or by tapping your own monogram.
  - **the first run** — the first time a phone signs in, settings *is* the
    screen: it opens itself, wearing the word **welcome**, with everything but
    what is worth setting at the start hidden and no close button — there is
    nothing to escape from, and the button on the floor is the way on.

    It is this panel rather than a wizard of its own for three reasons. Every
    control on it is one you will want to change later, and the room you will
    have to find to change it is this one, so you have already been. A wizard
    would be a second name field and a second avatar picker that can drift out
    of step with the real ones. And a wizard has to be *finished*, where this
    can be walked out of at any point with nothing set.

    What it is really for is the location question. ATLAS asks the phone where
    you are unless told not to, and the honest moment to say that it is
    optional — and to make saying no one tap — is *before* the browser's own
    permission box appears, not after. So while this screen is up the map does
    not call for a fix and the opening camera waits; the button at the bottom
    releases it, which means the map immediately opens the way the choice just
    made says it should. That is the shortest possible proof it took.

    Nobody reads a paragraph standing up with a car door open, so the screen
    is a five-second read: a heading and a control at a time — your face and
    your name, location, home town, accent colour — and one line saying
    location is optional. Settings keeps its full prose — the first run hides
    those hints and shows a short version, which is why the copy only exists
    once. The save button under the name is hidden too, because walking out of
    the door saves it, and if it cannot be saved the door stays shut with the
    reason on screen.

    Shown once per phone, and only to a phone that has never been used: a
    device with a last map position on it has been here before, whatever the
    flag says, and nobody who has been dropping pins for a month should be
    handed a welcome screen.
  - **you** — your picture and the name everybody else sees, which together are the
    byline on every pin you drop and every note you leave.

    A face turns up in five places: your own button in the top bar, the corner
    of the picture of the place on every row of **places**, the line that says
    who dropped a pin, and the top of every note. Anyone who has not set one
    gets their initial on the accent colour, and so does everybody, offline,
    before a face has been downloaded — the monogram is the answer, not a grey
    circle waiting for something.

    Pictures are **square, cropped from the middle** rather than letterboxed,
    because they are drawn in a circle everywhere and a 16:9 photo fitted into a
    circle is a horizontal slice of somebody's chin. 256px, re-encoded on the
    phone like every other photo here, which strips the EXIF and lands at about
    7 KB. All three are pulled down at sign-in so the bylines still have faces
    in a canyon.

    Stored in a second private bucket, `avatars`, the same shape as pin photos
    and for the same reasons — the object name `{user_id}/{avatar_id}.jpg` *is*
    the permission model, read by the storage policies through
    `public.uuid_segment()`. The one difference is who may look: a face is not
    filed under a pin, so anybody signed in reads any avatar. That is
    the point of it.

    The avatar id is minted fresh for every picture rather than the object being
    written over, which makes the path its own cache key — a phone holding the
    old face cannot draw it under the new name, and there is no version number
    for anything to get wrong. The cost of that is old objects, so setting or
    removing a picture deletes the one it replaces, and every phone drops cached
    faces nobody wears any more on the next sign-in.

    Faces are looked up **by id at the moment of drawing**, from one mirrored
    copy of `profiles`, rather than joined into `pins_with_author` and
    `pin_notes_with_author` and every view added after them. That is not just
    less plumbing, it is the right answer: a name belongs to the row it was
    written with — a note says who wrote it, that day, and stays true if they
    are renamed — but a face is whoever that person is *right now*.

    Neither the name nor the picture is queued for later the way a pin is: both
    change what everybody else sees, so they either reach the server or they
    have not happened. The app says "this one needs signal" rather than
    pretending. Until now it was whatever the invite trigger made
    of your email address, title-cased, with no way to change it. Your sign-in
    address and username are shown but not editable: the username is derived
    from the address and other rows point at it. Signing out is a labelled
    button here rather than a hidden consequence of tapping your own name.
  - **home** — one town, named once, doing two jobs. It is where the map opens
    when the phone will not say where you are: off on the sofa, off indoors, off
    before the fix comes in, off for anybody who would rather not be asked. A
    map that opens on the middle of the country is a map you fly out of every
    morning. And it is what "near me" measures from with location off, which is
    the difference between a brand-name search working and returning a town in
    Brazil.

    Your own position always wins when there is one, so naming a town costs you
    nothing. The order is a confidence ranking rather than a preference: being
    told where you are beats a town you typed in once, which beats wherever the
    map happens to be pointing — that could be somewhere you were only looking
    at. Everything that shows a distance says which of the three it measured
    from, because a list in distance order is a lie if it does not say distance
    from what.

    Looked up in the same index as everything else, and it is the one search in
    the app that is *not* biased by where you are standing — you might be
    setting it from a hotel three states away, and "which Springfield" is
    exactly the question the index's own ranking answers. A town is opened as a
    town: its bounding box, capped so a county-sized boundary cannot pull you
    out to nothing and a single node cannot drop you into four blocks of it.
    Picking one deliberately does not fly the map there — you could be standing
    at a gate with a live fix, and a settings screen that throws the map three
    counties away while you are using it is a setting you would not touch twice.
  - **light** — day and night. Day is the default and it is not a preference:
    outdoors in bright sun a dark UI is a mirror, so everything is opaque
    white, near-black and heavy-weight. Night is for caves and dusk.
  - **colour** — five accents: ember, signal, moss, sky, plum. Each one is a
    hand-picked pair, one for day and one for night, rather than one hex with a
    "darker" computed off it at runtime — that is how a palette ends up with a
    pressed state nobody can see. All five are measured by
    `test/contrast.test.mjs`, in both themes.
  - **glass** — frosted panels, the map showing through the sheet and the
    buttons. **Off by default, and that is not timidity.** This is read at
    arm's length in direct sun, where a translucent panel washes out and takes
    its text with it, which is why every surface in here is opaque. The setting
    says as much in the app. It is pinned at 72% opacity, which is the level
    that keeps body text past 7:1 even over black satellite imagery at night —
    the test holds that number, and a device that cannot blur falls back to
    solid rather than to see-through.
- **add photo** — camera or library, one or several. Photos are shrunk to
  1600px on the phone before they go anywhere, which is small enough for cell
  data and still reads a rock face. Re-encoding strips EXIF on the way through,
  so the camera's embedded GPS never leaves the phone — the pin already knows
  where the place is, under a rule the database enforces. Tap a photo for full
  size. You can delete your own, and anything on a pin of yours.
- **notes** — the description is what the place *is*, written by whoever found
  it. A note is what happened when someone went: gate locked, wash dry, second
  entrance easier. Anyone can leave one on any pin, including someone else's.
  That is the point — the map gets better every time one of you goes out.
  Tap **edit** on one of yours to reword it. The note keeps the day it was
  written and says "edited" separately, because on a log of "gate was locked in
  March" the date is half the meaning.
- **a photo on a note** — **add photo** next to the note box attaches to what
  you are writing; **photo** on one of your existing notes adds to that one.
  They draw smaller than the pin's, under the line they belong to, and the
  difference is the whole point: a photo on the *pin* is what the place is —
  the entrance, the crack, the thing you are looking for. A photo on a *note*
  is what it looked like the day someone went, under a line that is dated and
  signed. A new lock on the gate belongs to that Tuesday. It is not a truth
  about the place, and filing it as one is how a map starts lying to you. A
  note's photos are the note author's, and they go when the note goes.
- **check who owns this land** — see below.
- **directions to this place** — hands the pin to Apple Maps or Google Maps.
- A pin's **colour is what kind of place it is** — nine kinds, nine measured
  colours. Yellow outranks all of them and means not synced yet. A hollow pin
  is one of yours that nobody else can see yet. The pin whose sheet is open stands up out of the others
  with a ring under it.

**Only the person who dropped a pin can change it.** The name, the description,
the kind, the privacy switch, the parking spot and the photos of the place are
all theirs — the database says so and the sheet stops offering them. What
everyone else can do is **leave notes**, with their own photos on them, signed
and dated. That split is the whole social contract of the thing: the pin is one
person's find, and the log under it is everybody's account of going there.

  The one subtlety is photos. A photo with no note on it speaks in the pin's
  voice — "this is what the place looks like" — so it belongs to the finder. A
  photo on your note belongs to your note. Same table, different `note_id`, and
  the policy splits on exactly that.

**"Other" can say what it is.** Eight of the nine kinds name themselves; the
ninth is the honest answer often enough — a quarry, a spring house, an adit, a
hole nobody has a word for — but it is also the least useful thing a row can
tell you. So picking *other* opens one optional line for the finder's own word,
and that word is what the list row prints and what the search index holds: a pin
called a quarry is found by typing "quarry", with nothing new taught to the
scorer. Leaving it blank is normal and just says "other".

What you type is kept even if you change the kind away from other and back, so
changing your mind twice does not lose it.

**Bridges** was added on 2026-08-25, and it is the last easy one. Nine colours
now have to be distinguishable from each other at 28px on satellite imagery, and
the space is nearly used up: a sweep of every hue found that only a properly
saturated red still clears the floor, and that the pleasant soft corals all land
inside `cliffs`. Day is `#a5121b`, night `#f53838` — 163 and 168 from their
nearest neighbour, against a floor of 116 and 102. A tenth will have to argue
for itself against those numbers, in `test/contrast.test.mjs`.

Two ways a new kind fails quietly, both now under test. Without its colour,
`--pin` falls back to the accent and the pin renders as a slightly-off `cliffs`.
And the colours are only half of it: this stylesheet keeps **four** hand-written
lists of kinds — the map marker, the dot on the sheet head, the dot on a chip,
and the list-row thumbnail — and adding `bridges` updated one of them on the
first pass. Nothing failed; the chip dot just fell back to the `other` grey, and
it was caught by looking at a screenshot. `test/contrast.test.mjs` now reads
`KINDS` out of `app.js` and checks all four lists against it.

### Parking

A pull-off is a place, not two numbers. It has a name — "the wide bit past the
second cattle guard" — it earns a photo of the gate, and it earns notes, because
"washed out in March" is exactly what you need to know about one.

So a parking spot is **a pin inside a pin**: a real row with `parent_id` set,
which means it gets row-level security, the offline queue, notes and photos for
free without anything new being taught how to be careful. It draws as a road
sign rather than a teardrop — deliberately not a ninth pin colour, because the
nine kinds have used the colour space up and shape separates further than any
colour left in it does — with a dashed thread to the pin it serves, drawn only
for the pin you have open.

**It is offered while you are still making the pin**, not only afterwards.
Standing at the pull-off and being told to save the pin, reopen it and only then
say where you parked is three steps for one thing you already knew on the way in.
The sheet is hidden rather than closed while you aim the crosshair, so the name
half typed into it is still there when you come back, and the spot rides on the
draft until the pin it hangs off exists — a parking row whose parent has not been
written is a row the database refuses and a queue entry that jams everything
behind it.

**It is not on the map until you open the pin it belongs to.** It used to stand
there permanently, which made it behave like a find: a P in the woods a hundred
metres from its pin, competing with that pin at exactly the zoom where you are
trying to tell which of the two you walk to. It now appears with the dashed
thread, on the same rule and for the same reason, and goes when the sheet goes.

The database enforces what the client must not be trusted with: one level deep,
same owner, and **seen exactly when its pin is**. A parking spot carries no
grants of its own; the pins policy resolves it through `parent_id` at read time,
so the two cannot disagree and no trigger has to keep them in step.

### Directions

Google Maps, Apple Maps or Waze — asked once, remembered on your account, and
changeable in settings. It used to guess Apple from the user agent, which is
wrong for exactly the people who care: Waze on an iPhone is an ordinary
preference, not a contradiction.

**Directions go to the parking spot** whenever the pin has one, and the button
says so, because the first time it silently opens a pull-off half a mile away it
reads as a bug rather than a feature.

**Settings follow the person, not the phone.** The base map, the overlays, the
theme and accent, the kind filter, the search scope and your home town live on
your profile row in `prefs`, and the server's copy wins the moment it lands —
change the base map on the laptop and the phone has it next time it opens.
Local storage still gets written first and is what the app reads on the way up,
so none of this needs signal. What stays on the device is what is true of the
device: whether it may ask for your location, where it last had the map, and
what it has downloaded.

The same column pair is why **the first-run setup happens once per person, not
once per phone**. `setup_done` is on the profile. Sign in on a second device and
you get the map you already set up, not a welcome screen.

**On a phone the tiles are fetched a level deeper than the map is showing.** A
tile is 256 pixels of picture; handed to MapLibre as 256 CSS pixels it is
stretched across two or three device pixels, which is why the imagery looked like
it had been painted with a thumb on the one screen it is actually read on.
Declared as 128 instead, the same tile comes from the level below and is drawn at
half size — identical data, at the density the screen has, nothing invented and
nothing upscaled. It costs four tiles where there was one, which is why it is not
only a display setting: the offline download reads the same function for its
depth, or a phone would ask for a level it never saved and find the canyon blank.
`tiles.js` owns that one rule and `test/tiles.test.mjs` holds it against
MapLibre's, written out a second way. Volunteer-run and draw-to-order layers
(contour topo, the Census boundaries) stay at 256 on purpose — quadrupling what
we ask of them is the rudeness `noBulk` exists to prevent everywhere else.

Deeper than this there is nothing to be had. Esri's imagery genuinely stops at
z19 — above it the server answers 200 with a 2 KB "no data" placeholder rather
than a sharper tile — and USGS topo stops at 16, which is a fact about their
cache and not a setting here.

Base maps under **layers**: satellite (Esri), satellite + topo, USGS topo,
contour topo (OpenTopoMap), and street. Over the top of those, fourteen overlays
in five groups — place names, roads, trails, railways; steep ground, likely
spots and rock types; terrain shading and water; state and county lines;
public land and property lines — plus 3D terrain, contour lines and which way
it faces. All free, no keys, nationwide.

### Reading the ground

Three layers for finding the places worth pinning before anybody has been
there. The maths is all in `terrain.js`; `terrain-worker.js` runs the heavy
part off the main thread; `test/terrain.test.mjs` holds it, on made-up ground.

- **steep ground** colours every slope over 27° in avalanche-chart bands —
  27 steep, 35 scramble, 45 climb, 60 wall. It is worked out on the phone from
  AWS's open Terrain Tiles (USGS 3DEP in the US, ~10 m): the `slope://`
  protocol fetches the elevation tile, takes Horn's slope of every pixel and
  hands MapLibre a picture. It highlights everything and decides nothing.
- **likely spots** reads the elevation under the screen at z14 (from map zoom
  12 in) and marks the best fifteen of each: the **lip** of the biggest drops
  (≥50° with ≥15 m between top and bottom) and closed **hollows** that water
  drains into and not out of (filled to their spill point, ≥2 m deep, under
  800 m across, roughly round). Then it asks Macrostrat what the rock is under
  each. A hollow in limestone, dolomite or gypsum is a *likely sinkhole* and a
  hollow in basalt a possible lava-tube collapse; in till or alluvium it is
  probably a pond, and is drawn smaller and grey. A drop in loose ground is a
  *steep bank*, in shale a *drop*, in anything solid a *cliff edge*. Tap one
  for the numbers and the rock, and **pin it** starts a pin there with the
  kind and a line of description filled in.
- **rock types** is Macrostrat's geologic map, coloured by age like a paper
  one. Tap anywhere with it on to be told the unit, its rock and its age. An
  open pin's sheet says what it stands on whichever layers are on.

The thresholds were measured against real ground, not guessed: a sandstone
gorge (drops of 30–100 m at 60–70°), a granite big wall (800 m at 85°), the
Kentucky sinkhole plain (500+ hollows in five square miles), Florida karst, and
Kansas farmland as the control (no drops, a handful of shallow playas). At 45°
it lit every steep hollow in the Appalachians; at 50 with 15 m of relief it
keeps the walls. None of those places is written into this repo — the tests use
synthetic grids and the calibration was run from a scratch script.

### Terrain: 3D, contours, heights and measuring

All four read the same elevation tiles, through `dem.js` — one fetch-and-decode
with a cache of the last 48 tiles, so the contour tiles, the height on a pin and
the measure tool's profile share one copy. Offline, each works wherever the
elevation was saved.

- **3D terrain** (layers → terrain, or the **3D** button above the zoom
  buttons) is MapLibre's own terrain on a `raster-dem` source, exaggerated 1.4×
  because true-scale relief reads flatter than it is, with a sky at the horizon.
  Turning it on tilts the map; turning it off lays it flat. Restoring it from a
  saved setting on boot puts the ground up without swinging the camera.
- **contour lines** are drawn on the phone (`contour://`, marching squares in
  `terrain.js`) and labelled in feet: 200 ft with a 1,000 ft index at z12, 100
  at z13, 40 at z14, 20 at z15–16 and 10 past that, index every fifth. Past
  z15 — where the elevation stops — they are interpolated from the z15 tile, so
  satellite gets contours at z19, which no free service offered (see "How far
  in it is worth zooming" below). Tiles sample their exact edges, so a line
  meets itself across the seam; labels cut a gap in their own line.
- **which way it faces** (reading the ground) colours ground over 35° by the
  quarter it faces: north shade, east morning sun, south sun all day, west
  afternoon sun.
- **heights**: a pin's sheet shows its height beside its coordinates, and a tap
  on empty map opens a card with the spot's height, its coordinates, the rock
  (with rock types on), **pin here** and **measure**. A second tap anywhere puts
  the card away rather than opening another. Searching a coordinate now lands
  there with that card instead of opening a new pin.
- **measure** (the ruler, top right) — tap points for distance, climb, descent
  and a profile; drag along the profile and a dot runs along the line on the
  map. Climb counts a change only once it has held 3 m, or survey noise adds
  hundreds of feet to a flat field (`profileStats`). Long lines are read at a
  coarser zoom, and only the tiles under the line are fetched. A long-press
  while measuring is a point, not a pin. Nothing is saved.

**The spots are never stored.** They are recomputed every time the map stops
and forgotten when it moves; they never reach the database or the repo. They
are a reading of public elevation data, not places — a place is what you make
when you press *pin it*.

Offline: the elevation tiles (`s3.amazonaws.com`) are tiles to the service
worker, so a saved area with steep ground or likely spots on takes the
elevation along (`bulkUrls` in `OVERLAYS` — the slope picture itself is made on
the phone, so the thing worth saving is the elevation under it), and both work
with no signal. The rock lookup and the rock map do not: Macrostrat is a
university's server rendering on demand, so it is `noBulk` like the Census
lines, and a spot found offline says so rather than guessing at its rock.

**State and county lines** are two switches off one Census service, which
publishes each boundary at half a dozen generalisations and picks the right one
for the scale — a clean line at state zoom, the real jagged river up close.

They are the one pair that cannot be *saved ahead* for offline. The service has
no tile cache, so instead of asking for a tile it is handed the bounding box of
the screen and asked to draw it, and the bulk downloader has nothing to put in
a box. It does still cache like anything else once you have looked at it — the
bounding box is worked out from the tile, so the same tile always produces the
same URL — which is also why `tigerweb.geo.census.gov` has to be in the service
worker's TILE_HOSTS. Left out of that list it falls through to the app-shell
cache and gets answered from there until the next deploy.

**The overlays only add.** Four of the five base maps have roads and place names
painted into their own tiles — everything except satellite — so turning *roads*
off while you are on the topo map does nothing you can see, and the switch
spends the rest of the day looking broken. It isn't: it owns one layer and that
layer is off. Satellite is the only base map that is bare ground. The switches
say which one you are on rather than leaving you to work it out on a mountain.

**How far in it is worth zooming.** Satellite + topo goes soft three zoom
levels before plain satellite does, and that is not imagination: it is a
different USGS product that fuses the contours into the imagery and stops the
whole thing at z16, 404ing above it.

It was briefly made to fade out past 16 and let plain satellite through. That
fixed the sharpness by deleting the map — at the zoom you actually use it,
"satellite + topo" became satellite. The two base maps mean opposite things:
one is bare ground and one has the information drawn on, and a map that quietly
turns into the other one is worse than a soft map. It stays itself now and
stops where its tiles stop; the card says so, and says what to do instead —
satellite, with whichever overlays you actually wanted. Every free transparent
contour service was checked for a deeper one and none of them goes past 16
either, so there is no third option to find — to fetch. There is one to
make: **contour lines** (layers → terrain) are drawn on the phone from the
elevation and carry on over plain satellite to z19. Satellite with contours on
is what "satellite + topo" wanted to be up close.

Everywhere else, Esri's imagery is the deepest free nationwide picture there is
and it stops at z19 — past that the map is
enlarging the last real tile it has, which is why it goes soft. Asking Esri for
z20 over the Ozarks does not return a sharper picture; it returns a grey square
reading "Map data not yet available", which is why the cap is where it is. The
USGS maps stop harder still, at z16, and 404 above it. Those numbers are
measured against the live services, not copied off a wiki.

---

## Who owns it

The property-lines overlay draws the boundary. **check who owns this land** on a
pin answers
the question the boundary raises. Three sources, all free, all keyless, all
nationwide:

| | from | what it tells you |
|---|---|---|
| surface management | BLM's national SMA layer | BLM, forest, park, state, tribal, military, private |
| the legal description | BLM's PLSS cadastral survey | `NE¼NW¼ Sec. 23 T19N R44E`, and the meridian |
| county and state | US Census TIGERweb | which office to ask |

For most places worth pinning the first row **is** the answer — it is the one
that decides whether you can walk in. The second is the string every rural
assessor's office searches on, so it turns "who owns it" from a dead end into a
lookup you can actually do; there's a button to copy it. PLSS states only: Texas,
Hawai'i and the original colonies were never surveyed into a township grid, and
ATLAS says nothing there rather than inventing a description.

An answer is kept on the phone once you have asked for it, so a spot you looked
up at home still answers in the canyon.

### Putting a name to a private parcel

There is no free nationwide source for an owner's **name**. That has been checked
more than once and it is still true — names live with county assessors, and every
county publishes differently. Most of them publish through ArcGIS, though, so one
generic adapter covers a lot of them.

**look up the owner's name** does that for you, and it is the button to reach
for. It appears under the answer whenever ATLAS knows which county you are in
and has no adapter for it. It searches the public ArcGIS catalogue for that
county and for its state, then *asks each candidate about the point this pin is
on* — that last part is what makes it honest rather than clever. Nothing is
accepted on the strength of its name. A service is only offered once it has
answered about your ground.

It shows you what it found before it changes anything: which service, how many
parcels are in it, and what it just read off the ground under the pin. **yes,
use this** saves it, and from that moment the county answers instantly,
for everyone, and offline afterwards. **no, skip it** falls back to the form.

Two things it is deliberately careful about:

- **Statewide layers.** A dozen states run one parcel service better maintained
  than any of their counties', and a search naming the county will never find
  it. So the state is searched too.
- **Partial layers.** The nastiest wrong answer available is a real parcel layer
  from the right county, with a beautiful `OWNERNAME` column, that only contains
  the ninety-five lots the county itself owns — everywhere else it answers
  "nothing here", which reads exactly like the truth. So candidates are counted:
  a county's real parcel fabric has tens of thousands of rows, and coverage
  outranks having an owner column at all.

**layers → counties with owner names** is the same thing by hand, for a
county nothing is published for. A layer URL and the names of the fields holding
the owner, the parcel number, the address and the acreage. Find it by searching
"*&lt;county&gt; GIS REST services parcels*"; you want a single layer, so the URL
ends in a number. Optionally give it the county's parcel page with `{apn}` where
the number goes, and the answer gets a link straight through to it.

With no adapter at all the lookup still works — it just stops one step short, at
the legal description and a link to find that county's assessor.

**Those adapters live in the database, not in this repo, and that is deliberate.**
The repo is public. Which counties get parcels looked up in is location data,
and rule 1 says location data does not go in git. Same split as everything else
here: the code is the mechanism, the database holds the places.

PAD-US was tried for richer unit names and **rejected**: the public ArcGIS
service runs on a shared 60-requests-per-minute quota that other people have
already exhausted, so it answers `429` more often than not. A source that fails
most of the time is worse than one you never call.

---

## How it looks

Day is the default and it is not a preference. Outdoors in bright light a dark UI
is a mirror, thin type disappears and translucent panels wash out — so: opaque
white, near-black text, heavy weights, hard borders, big targets. Night mode is
for caves and dusk and is a deliberate choice.

That constraint rules out the usual route to looking current (dark, glassy,
hairline, low contrast) — every one of those is a legibility budget being spent
on a screenshot. So `styles.css` gets there the way an instrument does:
**nothing arbitrary**. Every size comes off one seven-step type scale, every gap
off one four-pixel rhythm, and radius, border weight and elevation are short
lists with names. What reads as amateur in an interface is almost never the
colours — it is fourteen text sizes between 11px and 17px, each one picked on the
day it was needed.

What does the rest of the work is the other four:

- **Icons.** One sprite at the top of `index.html`, one 24px grid, one stroke
  weight, all in `currentColor`, so an icon inherits the colour and the state of
  whatever it sits in. Markup built in JS goes through `icon()` in `app.js` and
  draws from the same set. The single loudest amateur tell in an interface is
  `☰ ⚙ ◎ ✕` borrowed out of the system font: four weights, four sizes, four
  vertical alignments, none of them yours — and none of them themeable.
- **Motion.** Two curves and three durations and that is the whole vocabulary:
  `--ease` for surfaces arriving and leaving, `--spring` — which overshoots
  slightly — only ever for something you touched, so the overshoot reads as the
  thing answering rather than as the layout being loose. Panels animate out as
  well as in, which is why they close through `closePanel()` rather than by
  having `hidden` set on them. One `prefers-reduced-motion` block at the end of
  the stylesheet switches all of it off.
- **Controls that are the shape of what they do.** A thing with two states is a
  switch. A choice of one out of three is a segmented control. A choice of a map
  is a picture of that map. All of them are still the same `<input>` underneath
  — the label still toggles it, the keyboard still finds it, and the JS still
  reads `.checked` — so nothing about the wiring changed.
- **Shape.** Radii off one list with a top end on it, and a four-step elevation
  ladder tinted with the ink rather than pure black, each step a tight contact
  shadow plus a wide soft one. A single blurred black `box-shadow` is what depth
  looks like when the answer to it was one number.

The rest:

- **A phone layout is not a desktop layout.** From 900px wide, the pin sheet,
  the search results and every panel dock to the left as one 400px column with
  the map live beside it, the way every desktop map works — before that, a
  laptop got the phone sheet stretched 1,400px wide and the layers panel over
  the whole screen. The map's padding and the crosshair follow the column
  (`DOCKED` and `sheetPadding()` in `app.js`); the bottom bar steps out while
  it is open rather than sticking out from under it. Under 900px nothing
  changed.
- **A scale bar** sits bottom left, in feet and miles, and the layers button
  carries a count of the overlays that are on, so a map that looks odd says
  why from the corner.
- **Pins carry a mark** for their kind inside the head — a drop, an arch, a
  path, a portal, a bridge, a house, a peak, a mast — because the colours are
  nearly spent and colour alone says nothing to anyone who does not see it. At
  state zoom, where a pin is a tick, the mark gives way to the plain dot.
- **Pins that would overlap become a count** below z15, in the colour most of
  them are; tap it and the map opens onto them. Only pins that actually touch
  are grouped, so the shape of where things are survives the shrinking that
  "how big a pin is drawn" in `app.js` already does. The open pin is never in a
  bubble.
- **The layers panel folds.** Base maps stay open; the five groups under them
  fold, each saying how many of its layers are on, and open by themselves when
  something in them is on. **on now** at the top lists every layer that is on,
  each a tap from off.
- **The map's own buttons are ours** — MapLibre's zoom and compass in the app's
  panel, edge and radius at 44px, with the 3D button above them — and a thin
  bar runs along the top while tiles are loading, so a slow connection reads as
  "coming" rather than a grey screen.
- **A box means you can press it.** That one rule decides every container in the
  file. Information gets type and a hairline, never a box. Before it, the pin
  sheet had a grey well holding white buttons beside an outlined card beside
  grey note cards — all at the same level, all saying "I am a thing" equally
  loudly, which is why it read as busy even after every label was fixed. Notes
  became a log separated by hairlines, and the ownership answer lost its box
  entirely. The one exception earns it: a discovered county is a
  proposal with two buttons in it, so it gets a wash and an accent edge.
- **A fill alone cannot mark a control here.** `--panel-2` on white is 1.05:1 —
  indoors it reads as a subtle grouping, in glare it is simply not there. So
  the pressable things keep a real border, and that is also why removing the
  boxes from everything else costs nothing outdoors.
- **Three line weights by meaning, not thickness.** `--edge` is where a surface
  meets the map and has to survive glare; `--rule` divides things inside a
  surface; `--hair` is a whisper.
- **Three inks.** Two of them stay past 7:1 on every surface. The third is for
  detail — a timestamp, a hostname — and never carries a value or a warning.
- **Words, not glyphs**, on anything you have to find in a hurry — and that
  survived getting a drawn icon set: a note's controls still read
  `photo · edit · ✕`, because a pencil is not obvious at arm's length in the sun.
  Closing is the one pictogram everybody already knows.
- **One focus ring**, keyboard-only, on everything.
- **44px minimum on anything you have to hit outdoors.**

- **No `<fieldset>`.** A `<legend>` is rendered into the box's own border, so it
  cuts a hole in any rule drawn there and cannot be moved off it without a float
  — and a float pushes the grid rows under it sideways off the screen. The
  groups are plain sections with a heading; the three that are a choice of one
  carry `role="radiogroup"`, which is what the fieldset was really for.

`node test/contrast.test.mjs` enforces the floors.

---

## Offline

The places worth pinning have no signal, so none of this depends on having any.

**Before you go**, open **save maps for offline** at the bottom of **layers**,
move the map over the ground you want, and save it. There is nothing to set.

There used to be: rough, good or max, and a tile count to read before deciding.
That is a question about tile arithmetic wearing the clothes of a question about
the ground, and the honest answer to it depends entirely on how big the box on
screen is — the same "good" is four hundred tiles over a crag and forty thousand
over a county, and only one of those is a download anybody wanted. So the box
decides: as deep as the budget allows and no deeper. A crag comes down at full
detail, a county comes down usably, and the line under the field says what you
will be able to see — *close enough for individual trees*, *trails and
clearings*, *roads and ridgelines* — rather than a number. Past about 60 MB even
at the roughest setting it refuses, says the figure, and tells you to zoom in.

**A saved area is a thing with a name on it.** It is something you did on purpose
for a particular trip, so it goes on a list with its size and the day you took
it, the map flies back to it when you press it, and it can be thrown away on its
own. The name is filled in for you from the nearest pin, or your home town, or
failing both the coordinates — and it follows the map until you type over it,
after which it is yours. Deleting one works out what every area that is *staying*
still needs before it removes anything, because a tile inside two saved areas
belongs to both and trimming one should not punch a hole through the middle of
another.

Tiles land in a cache that survives app updates — shipping a new version does not
wipe your canyon. The blunt "delete every downloaded tile" is still there, and it
is still worth having: the cache holds every tile you have ever *looked* at as
well as every tile you saved on purpose, and only that gets rid of those.

**Out there**, with no signal:

- The app opens. The shell is cached.
- Downloaded areas draw. Anything you never downloaded shows as blank tiles
  rather than errors.
- Every pin there was last time you were online is still on the map, and so
  is every note on it — both are mirrored into IndexedDB.
- Photos you have opened are still there; photos you never opened are not. Tap
  **download all photos** in offline maps before you leave and it pulls the rest.
- **Finding yourself still works.** GPS is a radio receiver; it needs no network. New
  pins, notes, photos and edits all queue up and show yellow. A photo taken with
  no signal is written to the phone before anything else is attempted, so the
  only copy is never the one in flight.
- A badge counts what hasn't synced. Tap it to force a sync attempt.

**Back on signal**, the queue replays itself in order. Pin ids and timestamps are
generated on the phone, so a pin dropped Tuesday still says Tuesday when it syncs
on Thursday, and replaying twice cannot duplicate it.

The one thing that needs signal is the **first** sign-in. After that the session
persists.

### Installing it

Open the site on the phone and Add to Home Screen. It runs full-screen with no
browser chrome. On iOS that's Share → Add to Home Screen.

### Tests

```bash
node test/tiles.test.mjs
node test/photos.test.mjs
node test/owners.test.mjs
node test/contrast.test.mjs
node test/search.test.mjs
node test/terrain.test.mjs
```

The tile maths — which square of the planet gets downloaded. Worth having tested,
because the wrong answer only shows up somewhere with no signal. It also holds
the two rules the offline download depends on: that counting tiles and building
them give the same number, since the estimate counts and the download builds and
the whole country at street detail is nine figures either way; and that the level
MapLibre asks for is the level that gets saved. Take one level less than the map
asks for and nothing throws, nothing warns, and the ground is simply not there.

And the ownership string-work, for the same reason: a legal description is
checked in a canyon, where nobody can tell a wrong one from a right one, and
pasting the wrong forty into an assessor's search returns somebody else's name
with no hint that it happened. Those tests also hold the line that private land
is never described as open, and that a source URL which isn't `https` is refused.

`owners.test.mjs` also covers going and finding a county: that a county's own
service outranks a republished national one, that the county-owned and
tax-delinquent layers get pushed below the full one they are named like, that
`OWNER_ADDRESS` is never read as an owner's name, and that the whole search runs
against a stubbed catalogue and picks the layer which answered about the pin
itself. No real county appears in that file — a fixture is still a list of the
places we look.

`contrast.test.mjs` guards the one rule the whole look is built on. It reads the
real tokens out of `styles.css` — not a copy of them — and measures every text
colour against every surface it can land on. Body and "dim" text must clear
**7:1**; the one tertiary tone allowed below that must still clear 4.5:1, and it
is only ever used for detail nobody has to read in the field. This is here
because that rule does not die in a redesign, it dies when somebody nudges a
grey one step lighter because it looked nicer on a desk at night. Nothing on
screen complains; the person checking a note at a gate in July finds out. One
token moved by that much fails the test with the number attached.

`search.test.mjs` covers the two things in the search that go wrong quietly and
never throw. A ranking that puts the wrong pin first just looks like search not
working, and there is no way to tell by looking whether it is the scorer or the
data — so the weights are held to the rule they exist for: a name match at any
grade beats a note match at every grade. And Nominatim hands a bounding box back
as `[south, north, west, east]` while MapLibre wants `[[west, south], [east,
north]]` — the same four numbers in a different order with the pairs swapped,
which is exactly the kind of thing that survives a glance and then flies the map
somewhere confidently wrong. It holds the coordinate reader from both ends —
every way a reading gets written landing on the same ground, and the far more
important half, that a road called `5 W` and a half-typed `39` are not
coordinates. And it holds that the near box is square on the
ground rather than square in degrees, that each scope says which question it is
asking in the URL it builds, and that a home saved from a row with a missing
latitude comes back as *no home* rather than as 0,0 in the Gulf of Guinea.

And the photo paths, which are not cosmetic: a photo's object name is
`{pin_id}/{uploader_id}/{photo_id}.jpg`, and the storage policies read the
permissions straight out of that shape. A path built wrong is either a photo the
database refuses or, worse, one it shouldn't have accepted.

---

## Security

`config.js` holds the publishable key, and that is correct — it's designed to sit
in public JavaScript. The actual lock is **row-level security** in Postgres: with
no valid session the database returns nothing to anyone.

The **service_role** key must never appear in this repo. It bypasses every
policy.

**Who sees a pin** is enforced in the pins SELECT policy, not in the interface —
a pin nobody was granted is never sent to anyone else, whatever they type into a
network tab. Notes and photos inherit that same rule through
`public.can_see_pin()`, which is now nothing but "does the pins policy return
this row", which is why they gate on a function rather than each reimplementing
the check. That function must stay SECURITY INVOKER — and must never be the
gate *inside* a DEFINER function, where RLS is off and it would answer yes for
every pin. `test/security.test.mjs` checks both.

The **pin-photos** bucket is private. Photos are read through short-lived signed
URLs, and an object's own name carries its permissions — the policies read the
pin and the uploader out of `{pin_id}/{uploader_id}/{photo_id}.jpg` rather than
out of `storage.objects.owner`, which has been renamed across storage releases.
A policy that silently stops matching is a policy that silently stops
protecting.

### The 2026-10-17 bug sweep

A review of the whole of ATLAS (findings A3a-1…10, A3b-1…8 and the ATLAS half of
C4-1) fixed the following. The database half is one migration,
`20261017150000_atlas_bug_sweep.sql`, and `test/site-accounts.test.mjs` now
checks each of these against a real database (it still needs the local stack).

- **County sources** are asked only about pins in their own county, a personal
  pin only goes to sources its owner added, and a source somebody adds is theirs
  alone until Ric approves it in **owner names by county** (an approve button
  appears for him). Sources from before sign-ups opened are approved as they
  stand. Changing where a source points takes its approval away.
- **"look up the owner's name"** only asks government and ArcGIS Online hosts,
  proves them with the Census's own point inside the county — never the pin —
  and searches for "Lander County", not "Lander County County".
- **Profiles**: another member's row is a name and a face and nothing else; your
  own settings come through `my_profile()`. The avatars bucket can no longer be
  listed as a roster, and being put in somebody's group no longer tells you who
  did it.
- **Deleted accounts** keep their usernames off the market, and their photos and
  picture are removed by /admin and unreadable even if that fails (a photo is
  readable only while its row exists; a row's path must be its own).
- **Sizes** are bounded on profiles, pins, notes, sources and group names, and
  both buckets take JPEGs only, 8 MB and 1 MB.
- **Parking**: a pin with a parking spot cannot itself become one, and privacy
  always cascades.
- **Grants** are in the migrations; `seed.sql` grants nothing.
- **Sign-out** clears everything ATLAS kept on the browser, offline maps
  included. A different account signing in clears the last one's copy, and
  unsynced writes are stamped with their owner and only ever replayed by them.
  Losing ATLAS access clears the copy too, and photos you can no longer see are
  dropped from the phone.
- **Clearing your home town** sticks. **"near me"** sends the geocoder a point
  rounded to ~10 km. **maplibre-gl and supabase-js** are pinned with integrity
  hashes. The note controls are 44px targets. The service worker deletes only
  its own old caches.
- `config.toml`: reset and confirmation emails at most once a minute per
  address; the comment points at /admin/.

To make the database half live, from `atlas/`:

```bash
supabase db push
supabase functions deploy site-admin
```

and, for the email interval, either `supabase config push` (read the warning at
the top of `config.toml` first — it overwrites live auth settings) or set
Authentication → Rate Limits → "minimum interval between emails" to 60 seconds
in the dashboard. The app works before and after the migration lands.

---

### Connections and who sees a pin (2026-10-22)

`20261022120000_connections_and_audiences.sql`, the first half of
[`docs/audiences.md`](docs/audiences.md). ATLAS stops being "the crew sees
everything unless it is personal":

- **A pin is seen by its finder and whoever they granted it to** — groups of
  theirs, or people by name. No grant means nobody, and that is the default for
  every new pin. There is no "everyone on ATLAS", and running the site does not
  let Ric read anybody's pins either.
- **You can only grant to, or group, somebody you are connected to.** A
  connection is asked for by exact username (people & groups, or tap somebody's
  name) and accepted by them. Ending one, from either side, takes both people
  out of each other's groups and individual grants at once.
- **The pin sheet shows who it reaches** — the deduped headcount and faces
  before you save, and on somebody else's pin the same list, read-only. Never
  which group anybody came from.
- **`pins.is_private` is gone.** An old cached app that still writes it fails
  instead of believing it made a pin personal.
- **The backfill keeps today exactly**: every approved account is connected to
  every other, everyone gets a group called "the crew" holding everyone else,
  and every pin that was shared is granted to its finder's crew. Somebody
  approved after this sees nothing until people connect with them and share.

**Run the migration before the app goes out**, from `atlas/`:

```bash
supabase db push
```

The other order is the dangerous one: the new app on the old database would
drop pins that say "only you" while the old policy still showed them to
everybody. The old app on the new database just fails to save until the
service worker hands it the new version (`SHELL_VERSION` moved to v49).

`test/site-accounts.test.mjs` runs all of it against the local stack; the
backfill was checked by hand against a database holding shared, personal and
parked pins and an owner who had since lost ATLAS.

---

## Not built yet

- **Chat** — threads between connected people, and the forwarding rule that
  keeps it from undoing everything above. Designed in
  [`docs/audiences.md`](docs/audiences.md), not built. So are leaving somebody
  else's group and invite links that create an account and a connection at
  once.
- Owner **name** in a county that publishes no parcel service at all, or
  publishes one without names on it. Some counties genuinely do not put owner
  names online, and no amount of searching invents one — that is a shape of the
  problem, not a missing feature. What ATLAS can do is find whatever *is*
  published, in one tap, and say plainly what it got.
- A county's own parcel page (`{apn}` deep link) still has to be typed in by
  hand. The search finds the data service; it cannot find the public web page
  that goes with it.

Ruled out, on evidence, so they don't get re-proposed: Strava's heatmap (503s to
anyone unauthenticated, and their terms forbid republishing), AllTrails (no
public tiles at all), and real 3DEP lidar hillshade (no tile cache, only
per-request rendering, so it can never be saved for offline).
