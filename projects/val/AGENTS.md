# Rules for AI assistants: VALORANT (val.html, projects/val/)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

**VALORANT is read from Riot's own client, only while the game is open.** `val.html`
reads `projects/val/val-data.js` and `matches/<id>.js`; `projects/val/README.md` has
the rest. Rules:

- **Not an official API, by Ric's choice.** VALORANT has no personal keys, so
  `riot.py` uses the signed-in Riot Client's local endpoints: GETs only, for Ric's own
  matches, with a token that is never stored. No game memory is read (Riot blocks that
  from 2026-10-06). Don't add writes, don't call other players' histories, and don't
  persist the token.
- **The desktop shortcut is the trigger** (`VALORANT + Terminal`, made by
  `install.py`); the Riot Client has no launch-option wrapper. Nothing runs between
  sessions, and a missed session costs nothing because Riot's history is caught up on.
- **Other players are shown by agent, not Riot ID** — VALORANT stat sites only name
  players who opted in. `show_others_names` in `val-account.json` is the switch; it
  defaults off. `raw/` (every player's account id) stays gitignored.
- **Every position is stored three ways**: game `x, y`, minimap `u, v`, and the nearest
  Riot callout — the page draws on the real minimap, and `llm/maps/<map>.md` gives an
  AI the callout table and the transform. Keep all three in anything new.
- The archive only grows; `sync.py` commits the room's data only and pushes those
  commits as the CS sync does (2026-10-29, bug sweep B6-4); `"push": false` in
  `val-account.json` turns the push off. If its rebase fails only because GitHub
  rebuilt `llm/` (a changed `export-llm.py`), it rebuilds `llm/` on GitHub's main and
  pushes (`rebuild_on_github`, 2026-12-29, as CS does) — don't take that out.
