# The room navs, `ROOMS` and `PROJECTS`

Moved out of the root `AGENTS.md` word for word on 2026-12-06, when the root was
trimmed so every session reads less (Ric: "we are improving my agents workflow and
agents.md"). The root keeps a summary; this is the whole of it. Read it before
editing any `<nav>`, the `ROOMS` or `PROJECTS` arrays in `terminal.html`, or the
climbing and training section bars.

## The menu system

There is intentionally **no shared nav component**. Each page has its own `<nav>` whose
*styling* is native to that room, but they all expose the **same rooms with the same
labels** so navigation stays predictable:

```
terminal · orrin · psyche · climbing · training · cs · weather · exploration · arcade · entertainment
```

**This set matches the terminal's `#dir` listing.** The front door has its own grouped
directory. The room navs used to
carry different sets in different places, so the site said two different things about
what it contains — a visitor landed on the terminal, saw one list, clicked into a room
and was offered another. `val`, `log`, `map`, `workbench` and `captures` are out of the nav for the same reason
they're out of `#dir`. Those pages still *carry* the nav (with no `.here` marked, since
they aren't in it) rather than dropping it like `map.html` does — losing the way out of
a room is worse than an unhighlighted bar.

**The mobile menu is shared behaviour, not shared styling.** `installRoomMenu()` in
`effects.js` finds `nav[aria-label="Terminal rooms"]`, injects a `.roomnav-toggle` button
before it, and toggles `.roomnav-open` on the nav. Each page styles `.roomnav-toggle`,
`nav[data-roomnav]` and `nav[data-roomnav].roomnav-open` in its own `<style>` — that's
where the room's look lives. **A page that doesn't style `.roomnav-toggle` gets a bare
grey browser button beside its nav on every screen size** — Entertainment and the
Library did until 2026-10-22, and it pushed `captures` off the edge of a laptop
screen. Hide it (`display: none`) at the widths where the whole nav fits. Tap targets in the open menu must be at least 44px tall.
With JS off nothing is injected and the nav renders exactly as it always did.

- `href` targets and link text are **identical on every page** — only the CSS differs.
- **Settled 2026-11-12: the room is `psyche`.** It answered to both for months — the
  front door and `ls` said `/mind` (its `name` in `ROOMS`) while the navs, the file and
  the page's own `<title>` said Psyche. `psyche` won because everything except that one
  array already said it; the `ROOMS` name changed and nothing else had to.
  `PAGE_ALIASES` maps `mind` to `psyche`, so both words still work. The front door
  groups Psyche with Exploration, and each room links to its own projects.
- A link that says **terminal** goes to `terminal.html` — every room nav's `terminal`
  entry, the "RIC'S TERMINAL" brands, the "← Ric's Terminal" controls, the 404's way
  back. A plain home link (the climbing and training bars' `↑ all rooms`) goes to
  `index.html`, the front door; `effects.js` normalizes those to the clean directory
  root when served over HTTP. `projects/relay-return.js` still reads a page's
  `data-home="…/index.html"` and turns it into the terminal.html beside it, so those
  attributes stay as they are. Do not hardcode
  a deployment subdirectory or domain.
- **The room is `arcade` since 2026-12-23** (Ric: "gaming needs to change to the arcade"). The page is
  `arcade.html`, `gaming.html` forwards to it with its `#game`, and `gaming` is a `PAGE_ALIASES` word.
  Its art folder is still `assets/gaming/` and its card `assets/og/gaming.jpg`: nobody sees those names.
- The current room is rendered as a `<span class="here" aria-current="page">` (not a
  link), positioned in the same spot in the list as its `<a>` on other pages.
- Each `<nav>` carries `aria-label="Terminal rooms"`.
- `map.html` is deliberately left out of the room menus entirely.

**`val`, `log`, `map` and `workbench` are deliberately unlisted** — in `#dir` *and* in
the room navs (the front door, `index.html`, is the one exception, by Ric's word on
2026-10-16: it shows ATLAS). They are the thin rooms and Ric does not want the front door advertising work
that isn't done. They are *not* removed: `ls`, `tree`, `find`, `open <room>`, typing
the room name and the plain URL all still reach them, and Tab completion offers all
of them. Don't "fix" this by putting them back.

**Captures is also unlisted** (Ric, 2026-12-07: "You can hide it for now"). The album
still opens by URL or from the terminal with `photos` or `captures`.

**The rule cuts both ways, and on 2026-11-12 it was applied in both directions.**
`cs` had been unlisted since it was thin, and had quietly become one of the deepest
rooms on the site — every match, a 2D replay of every round, a page per player — while
`workbench` was in every nav holding one item and a card reading "Empty slot". So the
nav was saying the opposite of the rule. `cs` is listed now and `workbench` is not.
That is the moment the paragraph above means by "if one gets built out properly":
**when you list or unlist a room, the `ROOMS` array and all thirteen room navs change
together**, or the site says two different things about what it contains again.

**There is one room list, in `terminal.html`.** The `ROOMS` array near the top of its script
is the single source for the `#dir` markup (rendered from it), `PAGES`, `ls`, `tree`,
`find`, `random` and Tab completion — these used to be five hand-maintained copies that
drifted (two typos lived in the page twice each). Add, rename or unlist a room by editing
`ROOMS` and nothing else in that file: `listed: true` puts it on the front door,
`locked: true` marks it `[LOCKED]` and keeps it out of `random` and completions.

`locked` means the room is a dead end. No room carries it today: `map` did, long after
ATLAS was live and `map.html` said `status: ONLINE`, so `ls` called it "being built",
`tree` printed `[LOCKED]` and Tab completion skipped it — all untrue, and cleared on
2026-09-24. Being *unlisted* is a separate flag and `map` keeps that one. Put `locked`
back only on a room that really answers nothing.

**There is a second list too: `PROJECTS`.** `ROOMS` covers the rooms; `PROJECTS`, right
below it, is what `projects`, `open <shortcut>`, `find` and the project branches of
`tree` read. Linking a project from its room is only half of shipping it — if it is not
in `PROJECTS`, the terminal cannot see it at all. (`how-big-everything-is/` was
live and linked from Exploration for weeks with no entry here, so `open scale`, `find`
and `projects` did not know it existed; that was a bug, fixed 2026-09-24.)
(The boards page is the one deliberate exception: it stays out of `PROJECTS`
and answers to its own `tension` / `kilter` / `boards` / `woodshed` commands instead.
It is called Boards now; `woodshed` still works because that is what the
easter-egg notes have told people to type for years.)
(`projects/universe/` is in `PROJECTS`, under `universe`, with no room card yet on purpose. Everything about it — the viewer, the Lab and the World, the standing world in `runs/eternal/` that must never be deleted — is in `projects/universe/AGENTS.md`. Read it before touching anything in there.)

**The terminal's search (`find`) and its three command lists** have rules of their own: read `docs/agents/terminal.md` before changing `terminal.html`'s shell or `assets/terminal/`.

Per-room nav treatments (class on the `<nav>`):

| Page | nav style | class |
|---|---|---|
| orrin | synaptic pill switcher | `nav.cortex` |
| psyche | psychological case-file tabs | `nav.case-tabs` |
| climbing | its own section bar — see below | `.climbtop` + `.climbnav` |
| training | its own section bar — see below | `.traintop` + `.trainnav` |
| cs | CS2 main-menu strip (white underline) | `nav.mainmenu` |
| val | VALORANT client tabs (red underline) | `nav.clienttabs` |
| weather | frosted-glass pills over the sky | `nav.glass` |
| exploration | star-chart waypoints | `nav.starchart` |
| arcade | plain links along the top edge of the cabinet | `nav.launcher` |
| workbench | blueprint sheet-index chips | `nav.sheets` |
| captures | darkroom film strip | `nav.filmstrip` |
| entertainment | cinema marquee tab strip (bulbs under the current room) | `nav.marquee` |
| log | newspaper section bar | `nav.sections` |
| index | terminal directory listing + `ls`/`open` commands | `#dir` |

**Two rooms have grown into sections and carry their own bar instead.** Climbing and
training are no longer one page each: climbing is seven pages under
`projects/climbing/`, training is three — home at the root, then calendar
and races (`trips.html`, its old address) under `projects/training/`; Workouts
went with the plan on 2026-12-15 and its page redirects to the calendar. Both replaced the
room nav with a two-strip bar of their own — a terminal line carrying the way back up
(`↑ all rooms`), and under it the section's own tabs. Climbing did this first; training
followed it deliberately on 2026-09-18, because two rooms in one house should not move
differently when you cross between them.

So the room-nav rules above do **not** apply to those two, and this is the one place the
"identical label set on every page" line is knowingly broken. What replaces it is the
`↑ all rooms` link: the way out of the room is still one tap, which is the thing that
rule exists to protect.

Each bar is built once and each page declares only which tab it is on:

```
<script src="assets/climbing/nav.js" data-nav="log"></script>
<script src="assets/training/nav.js" data-nav="calendar"></script>
```

Both read the site root off their own `src` rather than `location.pathname`, because the
dev server, a `file://` open and Pages disagree about the path and the script's own URL
is the one thing right in all three. Styling is `assets/climbing/nav.css` and
`assets/training/nav.css`; the sections' page styles are `assets/climbing/climbing.css` and
`assets/training/training.css`. That is a shared stylesheet **within one room**, which is what
hard rule 3 forbids doing **across** rooms — the two bars look different from each other
on purpose, and neither resembles any other room.

`effects.js` injects its mobile room menu wherever it finds `nav[aria-label="Terminal rooms"]`,
and those eleven pages carry none. Training's section bar scrolls sideways under 820px.
Climbing's section bar gives the tabs the full width on phones, with Home serving as the
section's home link. Keep Boards and the signed-in Add tab visible without swiping
(Ric, 2026-12-07, after Boards was clipped at 375px).

**If you add, remove, or rename a room:** edit `ROOMS` in `terminal.html` (that covers the
directory, `ls`, `tree`, `find` and completion in one place), then update the `<nav>` on
**every** room page, the table in `README.md`, and this file. Keep the label set in sync
everywhere — the navs must agree with each other *and* with the front door.
