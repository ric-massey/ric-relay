# Terminal easter-egg field guide

This is the deliberately unhidden map of every hidden joke and odd little interaction
in Ric's Terminal. If a new easter egg is added to the site, add it here too.

## Terminal (`terminal.html`)

Type these at the `$` prompt. They are intentionally omitted from `help` and tab
completion.

| Type | What happens |
|---|---|
| `diagnose orrin` | Prints a classified-looking Orrin status record. |
| `vod` | Pretends to retrieve the Apex VOD archive, then points at the Log. |
| `apex` | Says the Apex room is offline, and why — it came off the site on 2026-10-30. |
| `search` / `grep` / `google` / `s` / `?` | All the same as `find`: search the whole site. `find` is the one `help` lists. Typing anything that isn't a command searches for it too. |
| `sudo` | Politely denies administrative access. |
| `tension` / `kilter` / `boards` / `woodshed` | Open the climbing boards page (`projects/climbing/board.html`), on that board for the first two. `woodshed` is the page's old name and still works. |
| `photos` / `captures` | Opens the unlisted Captures album. |
| `unlock` | Asks for crew authentication without revealing the private map. |
| `hermiscus` | Opens the crew sign-in for Dad's race (`projects/dads-race/login.html`). The lock is the login and the database rules behind it, not the command being secret. |
| `login` / `account` | Opens the site account page (`account/`): one sign-in for ATLAS and HERMISCUS, and a form to ask Ric for access. Admins get a link to `admin/`. |
| `listen` | Opens KONDRITE's listening booth (`kondrite/sounds/listen.html`): everything the game has a sound for, what it is for and a play button (effects, stars and holes, music, real-timing scenes), with notes you can copy out. |
| `catacombsdebug` | Opens the catacombs game with `?debug` on, which numbers everyone the world holds near you, to tell a drawing glitch from something really there (Ric, 2026-12-02). |
| `catmockups` | Opens every Catacombs mockup on one page (`docs/mockups/catacombs/index.html`). Hidden, not locked: nothing else links to it, and `docs/` is kept out of the sitemap and the search (Ric, 2026-12-10). |
| `cattutorial` | Opens Catacombs' tutorial at its first room (`catacombs/?test=tutorial`), past the title screen (Ric, 2026-12-22). |
| `untitled` | Opens the new game that has no name yet (`untitled/`). Unlisted while it is being built (Ric, 2026-12-29). |
| `visitors` | Opens the private visitor counter (`visitors/`). Anybody can type it; the numbers stay behind the site password. |
| `admin` / `accounts` | Opens Ric's admin site (`admin/`): every site account and KONDRITE pilot — access, invites, emails, password resets, bans, deletes. Anybody can type it; anyone but an admin gets "No access". |
| `front door` | Opens the front door, the home page (`frontdoor` and `front-door` work too; so does `home`, which is also a listed command and a box in the terminal's corner). On the front door, `/` focuses the desktop prompt or opens the terminal on a phone. |
| `coffee2` | The second cup: the original 2D simulation drawn with a shallow 3D top surface and coffee lighting (stages 1 and 2). `assets/coffee2.js`; the stages are in `docs/coffee-egg-plan.md`. Add `?coffeedebug` to the address for diagnostics. |
| `coffee3` | Live 3D coffee behind the screen: after a three-second wait a slow-starting, gravity-fed pour joins a shallow GPU liquid volume seen exactly straight on, with curved surfaces, fine reflected detail, detached drops and dark coffee absorption. Small entrained bubbles rise and pop. Once the coffee lands, a smaller creamer splash plunges and exchanges concentration with the same liquid. Glass friction slows the slosh; compression damping lets it settle. The background page pauses while the cup is active and resumes afterward. Drag gently to stir; Alt-drag to tip on a computer. On a phone it accepts tilt and motion after sensor permission. The top is open, so tipping spills it. A computer drains five seconds after the last creamer parcel lands; a phone holds forty minutes. The floor gate opens fully, leaving no stranded side pools. Reduced motion shows a still cup. Requires WebGPU; unsupported browsers get a brief notice. No video or library. Loaded only on this command, from the terminal or front door; `coffee` and `coffee2` remain separate. Implementation, limitations and credits: `docs/coffee-egg-plan.md`, `assets/coffee3.js`, `assets/coffee3-LICENSE.txt`. |
| `coffee` | Pours a cup: a few drips first, then a glossy stream comes straight down from above the screen, a little right of centre like a Keurig, swells to full and drops in, taking in a few fine bubbles where it lands, thins and drips to a stop, and fills the page to about three quarters with dark coffee that steams while it is hot. A second after it is full a splash of creamer is poured in; heavier than the coffee, it plunges, curls and settles on the bottom. It is one real liquid simulation (particles and a pressure solve), so it splashes, sloshes and comes to rest by itself, and the fill takes as long as that stream would really take. On a phone the liquid feels the phone: tilt it and it tips, shake it and it sloshes and throws drops; drag a finger through it and it swirls, stirring the creamer up; tip it until the coffee reaches the top edge and it runs out there, and upside down it all falls out. It stays forty minutes on a phone; anywhere else, five seconds after it is full it drains through the floor. Then `coffee` can pour another. Clicks and typing go through it. Works from the front door's prompt too. Reduced motion shows the full cup at once and takes it away when the drain would have come. The liquid is `assets/coffee.js`; the Mochi version (he knocks a mug over) is still a plan: `docs/coffee-egg-plan.md`. |
| `exit` | Explains the architectural problem with leaving the Terminal. |
| `404` | Deliberately loses the signal and opens a special version of the Terminal's 404 page. |
| `mochi` | Wakes Mochi, a fluffy long-haired site cat, for the rest of that browser tab's session. The website is his home: he occupies real document positions, settles onto card and section edges with a contact shadow, and scrolls away with the page instead of sticking to the screen. His expanded animation set includes horizontal and diagonal walking with distinct passing and stride poses, matched turning frames, a five-step settle, sitting, loafing, grooming, looking back, peeking, stretching, an overhead return, a low click-to-run acceleration, and a complete look-up/rise/swat/recover sequence for the occasional slow-drifting feather. Every next frame is decoded while hidden and then replaces the old one instantly, so pose changes show neither a blank nor two cats; visible-body scale and grounding are calibrated across the differently posed artwork. His movement and idle loops use a more relaxed pace. He keeps ordinary wandering inside the visible page, walks to features before hiding behind them, sometimes studies or paws at links, buttons, and headings, and occasionally strolls fully off the page before returning later. When a room loads, he usually either pokes his head out from behind a feature or page edge, or walks to the clearest available place and settles; on packed pages he may sit over ordinary words, and clicking him exposes them. If scrolling leaves him behind, he walks into the newly visible part of the document after you stop and finds another place to settle. Click him and he bolts off the nearest edge before cautiously returning; there is no hover prompt. In the space pages — Exploration, Starfield (both pages), KONDRITE, How Big Everything Is, How Speed Affects Time and Spacetime — he wears a bubble helmet and replaces every grounded action with four slow zero-gravity pose loops (three frames each); clicking sends him tumbling through space. Type `clear` or `/clear` at the Terminal to send him home. (`cat notes` still reads transmissions.) |
| `lsd` | Turns on the fast, prismatic sitewide visual mode. It follows you into every room and project, except the full-screen canvas games — KONDRITE, OFFRAMP, FARLIGHT and Starfield's flight page — where a filter over the canvas is a second renderer (they still bring Mochi). |
| `shrooms` | Turns on the slower, breathing sitewide visual mode. It follows you too. |
| `sober` | Clears either visual mode and returns the site to normal. |

The psychedelic modes follow normal links between rooms in the current tab. Refreshing
any page clears the mode. Otherwise, return to the Terminal and type `sober`. There is no
button or keyboard escape hatch. Visitors who prefer reduced motion get the color and
static distortion treatment without the movement (the SVG ripples are taken out
for them, since 2026-10-29 — before that they kept moving).

**The kitchen knife.** In Catacombs' tutorial the kitchen cabinet opens, and there is a knife in it. Nothing in the lesson
says so (Ric, 2026-12-22: "the knife is an easter egg").

**The crown on the T.** Signed in with a King's Crown won in Catacombs, the terminal's wordmark has Ric's ornate crown
hung at an angle off the left arm of the T. Click it and it hops off, spins away and falls off the bottom of the screen. It
stays gone until the page is reloaded (Ric, 2026-12-11). Only an account that has won the crown sees it
(`assets/terminal/crown.js`, `docs/agents/terminal.md`).

## Psyche (`psyche.html`)

- Click the inkblot repeatedly. It cycles through four increasingly unreliable
  interpretations.
- Type `normal` anywhere on the page to reveal: **NORMAL IS A STATISTICAL
  NEIGHBORHOOD, NOT AN ADDRESS.**

## The map door (`map.html`)

- The chart behind the plate is dark until a light crosses it. Move the pointer (or
  drag a finger) and the contours come up under it; leave it alone and the lamp
  wanders by itself. The ground is invented and redrawn on every visit.
- Put the light right on a pin and it answers — `sign in.`, `nice try.`,
  `still redacted.`, `ask Ric.`, `not from out here.` — and its label stays a bar.

## Climbing (`climbing.html`)

- Type `send` anywhere outside a form field for a brief **SEND!** and chalk-cloud
  celebration. Reduced-motion visitors get the message without flying particles.
- Type `board`, `boards` or `woodshed` to go straight to **Boards** (`projects/climbing/board.html`),
  the Kilter and Tension board log. It is kept out of every menu on purpose —
  board climbing is a thing you do in a garage, not a thing you announce. The only
  visible way in is the `the woodshed` button under the Climbing footer.

## Weather Pro (`weather-pro.html`)

- Grab the left edge of the open **Readouts** drawer (1200 px and wider) and drag
  it to size the drawer; the map takes the rest. The width is remembered in this
  browser; double-click the edge to go back to the standard width. There is no
  handle, label or hint on purpose (Ric, 2026-10-25: "just a hidden feature. so if
  someone tries it works"). Code: `.drawergrip` in `assets/weather/app.js`.

## Project typing codes

On these project pages, type the word or number anywhere that is not an input field.
No prompt is required.

| Project | Type | Response |
|---|---|---|
| State of Mind Line | `mood` | `SIGNAL RECEIVED // WEATHER IS NOT CLIMATE` |
| DSM-5 autism reflection | `spectrum` | `HUMANS: STILL MORE COMPLICATED THAN CHECKBOXES` |
| Studies (Psyche) | `placebo` | `CONTROL GROUP DETECTED // YOU FEEL BETTER ANYWAY` |
| Geometry of Spacetime / How Speed Affects Time | `now` | `NOW LOST // TRY ANOTHER REFERENCE FRAME` |
| Siege Conductor | `66` | `COMMAND REJECTED // NICE TRY, PALPATINE` |
| Starfield (the text page) | `warp` | `NAV COMPUTER: THE SCENIC ROUTE IS FASTER` |
| Starfield (flying) | `tycho` | `TYCHO MAPPED THE SKY BY EYE // YOU HAVE A SHIP` — not `warp`, whose letters fly the ship |
| Physics Sandbox and People Sandbox (the old World Builder) | `genesis` | `DAY ONE // NO REFUNDS ON WORLDS YOU MADE YOURSELF` |
| How Big Everything Is | `googol` | `THAT IS A 1 WITH A HUNDRED ZEROES // STILL NOT ON THE LADDER` |
| Boards (board log) | `beta` | `BETA RECEIVED // PULL HARDER` |
| Interstate 40 (OFFRAMP) | `exit` | `EXIT NOT FOUND // THE ROAD JUST KEEPS GOING` |

## Playful controls that are not hidden

These are visible, but they belong in the same field guide:

- The Climbing banner label pauses and resumes the rotating field-photo reel.
- Starfield's throttle is proper acceleration in gravities — hold click, `W` or
  `Space` for 1 g, add `Shift` for 3 g, `S` to burn retrograde. Everything after that
  is the rocket equations: hold one gravity long enough and the sky crushes into a
  cone ahead of you, the microwave background heats from 2.7 K toward the surface
  temperature of the Sun, and the ship's clock falls behind the one at home. Two
  things are worth finding on purpose:
  - `L` opens **where we cheat**, a ledger of every place the game is not honest,
    with the arithmetic. It is generated from the same constants the simulation
    runs on, so it cannot go stale.
  - `B` engages an **Alcubierre bubble** — the old `10,000,000 c` warp, kept as
    fiction but now labelled as one. Inside it the ship is locally at rest, which is
    the only reason it is allowed to switch the relativistic effects off.
  Also: the green prograde marker drifts away from the reticle as γ climbs, because
  transverse acceleration is suppressed by γ and you genuinely cannot turn at speed.
  An awakened Mochi appears in a helmet and floats instead of walking. He slowly
  rolls all the way upside down, drifts backward as often as forward, and does not
  steer with the player.
- The Terminal supports command history with `↑`/`↓` and completion with
  `Tab`. `Tab` fills in as far as every match agrees before listing them, the
  way a real shell does. No room is `[LOCKED]` any more, so every room
  completes — `map` included, since 2026-09-24. Since 2026-11-10 `Tab` also
  completes the word after `open` or `cd` (`open cl` → `open climbing`), `↑`
  gives back a half-typed line when you come back down, history survives a
  visit to a room and back (it lasts the tab's session), `Esc` empties the line
  and `Ctrl+L` wipes the screen without sending Mochi home.
- The names in `ls`, `tree`, `projects` and `help` are links: tap one to go
  there, or to run that command. So are `/help` and `/ls` in the hints.
- Typing a room name works even with a trailing word (`mind whatever` still
  enters `/mind`), and typing the first character during the boot animation
  skips the boot *and* lands that character in the prompt.
