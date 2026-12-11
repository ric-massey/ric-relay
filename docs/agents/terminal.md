# Rules for AI assistants: the terminal: find, and its three command lists (terminal.html, assets/terminal/)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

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
- Film results open the library's detail dialog using the saved film ID in `#film=`.
  Keep the old `#q=` links as library filters for links already shared.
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

**A Catacombs crown on the wordmark** (Ric, 2026-12-11: "if ur signed in on the terminal then it shows the rewards
from catacombs. Like the crown will be on the terminal hanging on a letter or something"). `assets/terminal/crown.js`
reads the site account's session (supabase-js's own key, as `catacombs/account.js` does; `atlas/config.js` gives the
project), asks `catacombs_prizes` for what the account has kept, and if there is a King's Crown, gives the T of
`<h1 class="wordmark">` a box of its own (`.hook`) and sets the crown (`.trophy`) **hanging off the left arm of its bar** (below) (Ric, 2026-12-11: "have it hang on the T ... Like on the left side. Have it look like it's actually
sitting on the T", then, of a crown balanced on the bar's tip and rocking, "It doesn't look natural"). Don't balance it
on the tip, tilt it off the end, make it rock or wear it over the letter: all tried and turned down that day. **The bar
goes inside it** (Ric: "You can see the bottom back of the crown. It's hollow. So the bottom edge is the backside which
should be covered by the t. Then the t should be covered by the front edge"): the picture's last 20 of 226 rows are the
hollow underside, under the front band's outline. So it is drawn twice, placed alike: all of it behind the letter
(`.crown-back`, z-index -1 inside the heading's stacking context from `isolation`) and all but those rows in front
(`.trophy`, `clip-path: inset(0 0 8.85% 0)`; the row is noted in crown.js).
**It hangs off the left arm at 50 degrees** (Ric: "Right bottom side of crown is the most important it needs to stay
connected on the top of the T. The other part that is important is an unseen point that is the inside of the crown. The
bottom left can be in the air. The angle should be like 50 degrees"). Two points matter: **its bottom-right corner sits
on the bar's top**, and the bar's left end goes in at the open bottom and stops against the inside of the crown (`IN`:
30% of its width along the bottom from that corner, 16% up). They set its size and where along the bar it sits; it is
turned 50 degrees to the left about that corner, and the bottom left hangs in the air past the end of the bar. **Then it is slid right** along the bar by 45% of the bar's length,
keeping that corner on the bar's top and the same size and turn (Ric: "move it as far as you can to the right till the t
sticks out the top"): the arm's end just peeks out over the crown's upper left. Slid less (30%) the arm stays hidden,
more (55%) a lot of it shows (`SLIDE`). Earlier
tries that day, all turned down: tipped about 12 degrees on the bar, its bottom left against the stem at about 26
degrees, and turned 72 degrees over the whole arm. Measured from the letter in the visitor's own font (`bar` draws the
T and finds the bar's rows and ends; `place` sets both copies alike; `CORNER` is the corner in the picture), redone on resize and when fonts load. If the picture is remade, find the band's bottom row again. **Clicking it knocks it off** (`knock`): it
hops off the bar, turns away to the left (130 to 210 degrees a second, halved at Ric's ask) and falls out of the bottom of the window, and it stays gone until the page
is reloaded (Ric: "It won't come back unless you reload the page"), so nothing remembers it. It is a button, not a
link. The fall is worked out from the time since the click, not frame by frame, so a slow frame never slows it; with
reduced motion it fades instead. The crown is **Ric's ornate front view** (Ric, 2026-12-11: "That's not the real one", then "Ornate
front view" over the old fleur-de-lis `pics.crown`): `assets/terminal/crown-front.png`, a web copy of
`docs/mockups/catacombs/crown/ornate-front.png` cut to the crown, 256 by 226, 200 colours (20 KB against the original's
1 MB), fetched only for an account with a crown. If the original changes, remake it: PIL, crop to the alpha bounds,
Lanczos to 256 wide, `quantize(200, dither=NONE)`. While it has one the heading gets `.crowned`: a little room on top so
the crown clears the label, and the stacking context the back copy needs. Signed out, without a crown, before the accounts migration is run, or in the front door's hidden frame,
nothing is drawn. The heading still reads "Terminal". Because `place` measures the letter, a change to the wordmark's font or
size keeps the crown on the bar; check it anyway. A new reward that can be shown goes in `REWARDS` in crown.js.
