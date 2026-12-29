# Rules for AI assistants: CS (cs.html, projects/cs/)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

**CS is pulled from Valve, and only while the game is open.** `cs.html` reads
`projects/cs/cs-data.js` plus `projects/cs/matches/<id>.js` replays. Rules
(`projects/cs/README.md` has the rest):

- **Replays go to R2, not git** (2026-10-17). Ric expects thousands of games;
  at 0.3-0.9 MB each they would pass Pages' 1 GB in a few hundred. The page
  loads `/cs/replay/<id>` from the Worker first and the repo copy second;
  `upload-replays.py` (sync step 7) sends and verifies them, and `--move`
  untracks `matches/` once R2 has every one. Never commit a replay after that,
  and never let the Worker's PUT take anything but the replay file's shape.
- **The win chance is shown only as finely as it has earned.** `winprob.check()`
  scores it on held-out games and sets `wp.step` (5% until it's within 2 points
  on 2,000+ moments). Don't print a chance with more precision than `step`, and
  don't add an input the held-out check doesn't keep. The death labels say what
  was measured; "Lost the duel" is "none of the others found", never "fair".
- **Nothing runs between sessions.** `cs-session.pyw` is CS2's Steam launch-option
  wrapper: it starts the game first, listens for Game State Integration on
  `127.0.0.1:3010`, runs `sync.py` every 30 minutes until `cs2.exe` closes, syncs once
  more and exits. Don't turn it into a login task or a service — Ric asked for exactly
  this.
- **The archive only grows.** Valve deletes demos after a few weeks; `cs-data.js` is the
  permanent record and no script removes a match from it. Sources merge on Valve's
  match id, else on map + score + Ric's K/D.
- **A player can ask for their page to go** (2026-11-12). The `p/<slug>.html` previews
  are a sharing loop aimed at somebody else — the person in the card is the one who
  passes it around, and they never asked to have a page — so there has to be a way off
  that survives a sync. `projects/cs/opt-out.txt` is it: in-game names, one per line,
  matched case-insensitively (the only thing the room records about another player).
  `cards.py` writes no page and no picture for them, and `main()`'s existing cleanup
  unlinks the ones already there. **Slugs are worked out before the removal, over every
  name**, because `slugs()` only adds its hash suffix where two base names collide —
  working them out afterwards would turn the survivor of a collided pair from
  `gg-1a2b3c` back into `gg` and rename a page a third party had already shared.
  It does **not** change how they appear in a scoreboard; that is the next rule and a
  separate decision. Requests come to the address on the front door.
- **Other players are shown by in-game name** — Ric decided this on 2026-10-13,
  since Leetify and the public stats sites already show them. Steam ids and share
  codes still never reach the committed files (a share code downloads the whole
  demo). This is CS only.
- Raw demos, the venv, `cs-account.json`, `.cs-state.json` and the GSI spool are
  gitignored. Steam Web API secrets live in Windows Credential Manager.
- `sync.py` commits the room's data only, on `main`, and **pushes those commits**
  (Ric's call, 2026-10-14: a session should reach the site by itself). It pushes
  nothing if any unpushed commit touches other files, and `"push": false` in
  `cs-account.json` turns it off. VALORANT's sync pushes the same way since
  2026-10-29 (Ric: "VAL pushes like CS") — its unpushed commits used to switch
  this one off. If its rebase fails only because GitHub rebuilt `llm/`, `p/` or
  `stats.js` (a changed `cards.py`/`export-llm.py`), it rebuilds them on GitHub's
  main and pushes (`rebuild_on_github`, 2026-12-29) — don't take that out, or one
  script change upstream stops every CS push again. A failed
  step, commit or push — or a push held back — raises a Windows toast
  (`notify.py`); the log is otherwise the only place it shows.
- **The radar is the game's own.** `extract-radars.py` unpacks CS2's radar images and
  overview calibration from the local game files with Source 2 Viewer's CLI (in
  `projects/cs/tools/`, gitignored) into `projects/cs/radar/`. Rerun it after a map
  update. Two-floor maps (Nuke, Train, Vertigo) keep height in the tracks and pick the
  radar floor by the game's own altitude split; the replay's floor setting defaults to
  Auto, following whoever the camera follows (else Ric), and everyone on the other
  floor is drawn at 45%. The old "footsteps" floor plan (drawn from where players stood)
  is a setting, off by default — Ric asked for it that way.
- **The replay follows someone.** Its ⋮ menu (all the replay's settings live there)
  picks Bomb or Player, the player from a dropdown. The default is the page you came
  from: a player's page follows them, the Overview follows Ric, anything else the bomb.
- **Kill snapshots** are every kill and death of Ric's, drawn from the same fight data:
  positions and facing on the radar, everyone's HP / armor / weapon, smokes and fires
  in the air, who was flashed, the bomb. Anything added to them belongs in the text
  export too (`in the air:` / `everyone at that moment:` lines).
- **The bomb** is a per-round timeline from Valve's own events (`bomb.timeline`:
  pickup, drop, plant start, planted, defuse start with kit or not, defused,
  exploded). `bombAt()` on the page and `bomb_at()` in the export replay it to any
  moment with the same rules (3.2 s plant, 40 s fuse, 5 / 10 s defuse); keep the two
  in step.
- **A held map always fills its frame**: the view is clamped to the radar, so zooming
  out near an edge slides back over the map rather than opening empty space.
- **Stats are sliced in the browser from `stats.js`**, which `stats.py` writes from
  the replays on every sync (called by `export-llm.py`; `sync.py` commits it). Its
  breakdown also lands in `llm/index.md`. Career numbers on the page count ranked
  games only — a custom Rush or casual lobby stays in the match list but not in
  the averages.
- **LLMs read the plain-text copy.** `export-llm.py` writes `projects/cs/llm/*.md`
  from the same data on every sync, and `/llms.txt` points at it. Anything new the
  page shows should also land in that export, or machines only get half the room.

**CS2 demos download themselves through a bot account.** `projects/cs/fetcher/`
signs a second Steam account into Valve's game coordinator to turn share codes into
demo links. Never point it at Ric's own account (it would kick him from his game),
and never store the bot's password: `login.mjs` keeps only Steam's login token, in
Windows Credential Manager.
