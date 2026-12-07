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
