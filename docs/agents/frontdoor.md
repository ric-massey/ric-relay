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
