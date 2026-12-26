# Rules for AI assistants: the front door (index.html)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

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

On a phone the bottom bar opens Weather, Arcade, Climbing, Training and the full
Terminal in that order (Ric, 2026-12-07). The desktop bar keeps the embedded prompt.

**Front-door layout, 2026-12-07.** Ric asked for "the newest thing I added to the
website that is accessible from clicking", followed by the next two additions.

- **Three newest clickable additions.** Feature entries marked `frontDoor: true` in
  `latest.js`, newest date first, except that an entry with a `place` (1, 2 or 3) has that
  spot (Ric, 2026-12-23: Catacombs first, then the Arcade's update, then People Sandbox; 2026-12-26: Black Tiles in place of the Arcade).
  While all three are placed, a new addition shows only once a `place` is taken out. The URL must land on a room in the front-door
  directory or a section inside it. Unlisted rooms, hidden entries and terminal-only
  commands stay out. Climbing updates stay in Last climb (Ric, 2026-12-07).
  When two share a date their order in the file breaks the tie. Preview media
  uses the room art by default. Match lettering to the app shown with its local
  fonts and set a preview skin when the app differs from the destination room,
  as with Catacombs in the Arcade and People Sandbox in Exploration.
- **Start here** always shows Climbing, The Arcade and Exploration. **Every room**
  lists the main pages in fixed groups: Weather and Weather Pro; The Arcade and
  Counter-Strike Stats; Training, Climbing and The Boards; Entertainment and Siege
  Conductor; Exploration and Psyche; Terminal, Orrin and ATLAS. The desktop index
  uses those groups. The Arcade, Exploration and Psyche are the way to their own
  projects. Captures stays out of the directory and opens with `photos` in the terminal.
- **Quick stats** remain under the name: Last run, Last climb, Last CS game and
  Newest. Newest is the latest addition by date, so it can differ from the first feature.
  A board night counts as a climb, and the newest phone-logged crag day is compared
  with the files and board log. The CS match must have a timestamp. Calendar days
  are used after the first 24 hours, and names may wrap to fit.
- **Responsive layout.** Keep the existing feature style: media fills the card,
  with the title over the bottom. The first feature is larger. Desktop (≥1000px)
  keeps the grouped room index on the left. Featured previews and the
  Counter-Strike replay play muted while in view on desktop and phones (Ric,
  2026-12-07). Other clips wait for desktop hover. On phones the two follow-ups
  sit in a swipe row, and the directory uses compact rows. Keep still previews
  for reduced motion and preserve the project's metadata stripping rule.
- **Nothing that looks generated** (Ric: "i dont want it to look like an ai built it"): no
  pills with dots, glowing rules, numbered headings, letter-spaced capitals, soft glows,
  hover lifts, floating badges or tickers. The rooms bring the colour — their clips,
  drawings, posters and papers (`data-skin`, every one checked for 4.5:1). Plain words, few
  of them: each room says in two to four words what it is (`what` on its `POSTS` entry —
  "space game", "Star Wars watch-along"), because the names alone mean nothing to a
  stranger.
- **What a picture shows is the room working, never a screenshot**: the clips recorded by
  `assets/frontdoor/record.mjs` and the Arcade's, and the painters in `ART` drawing from
  the rooms' own data. Training's route and ATLAS's map are invented (hard rule 1).
  On 2026-12-07 Ric picked the Catacombs title screen's flashlight sweep over its existing
  historical map and People Sandbox's zoom from a large generated world to a running village.
  The Arcade card shows KONDRITE and Catacombs together. The Arcade's *feature* shows
  the cabinet itself, recorded by `assets/frontdoor/record-arcade.mjs`; record it again if the cabinet changes
  (off the front door since 2026-12-26, kept in case it comes back). Black Tiles' is a real race, by `record-tiles.mjs`.
- **A feature opens the thing itself** (Ric, 2026-12-10: "clicking the new catacombs brings you
  to the arcade first" — he wanted it to go straight in). An entry's `href` still names its room
  (that is what qualifies it), and its `play` is where the card and the Newest stat go:
  Catacombs and Black Tiles open the game, People Sandbox opens the sandbox. Without `play` the card uses `href`.
- **Directory checks.** `.github/test/frontdoor.mjs` verifies the group contents,
  that each directory item exists and has a plain link with scripts off, and that
  hidden rooms stay out. Make changes in `POSTS`, `SHELVES` and the fallback list
  together.
