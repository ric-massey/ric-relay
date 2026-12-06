# Rules for AI assistants: Entertainment

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

**Entertainment is written from the page, and falls back to this browser.**
`entertainment.html` and `entertainment-library.html` read
`projects/entertainment/entertainment-data.js` — 363 titles, each `watched` or
`watchlist` — with the Worker's `/movies` and this browser's `localStorage` merged on top.
**Its full rules are in [`projects/entertainment/README.md`](projects/entertainment/README.md);
read them before touching the room, its data file, its puller or `/movies`.** The data
file has lost rows three separate times and every rule there came out of one. The ones
that must never break:

- The committed file always renders on its own; the two layers are merged at read time.
  Don't delete the local layer — it holds edits made with no signal.
- A write to `/movies` is a PATCH: the Worker applies only the keys it was sent and never
  invents a value. A removal is a tombstone (`{ removed: true }`), never a delete.
- `entertainment-data.js` is strict JSON, parsed and never pattern-matched, and
  `write_rows` refuses to write anything it cannot read back. Don't reintroduce a
  regex reader.
- `FIELDS` in `pull-entertainment.py` and in `assets/entertainment/room.js` must match.
- **Never alphabetise the watched block** — its order is the order he watched them, and
  the only record of it.
- Identity comes from an id, never a title. A hand-set `wd:` or `tmdb:` is never
  overwritten, and the titles he left as typed (`Curtis`, `Moments`, …) are not to be
  "fixed" without asking him.
- Posters are downloaded and committed, never hotlinked. The chooser's Wikipedia
  thumbnails are never committed. A title the lookup found that is NOT on the list
  shows its poster through the Worker's `/tmdb/img/`, never from TMDB's image host,
  and nothing from a lookup is committed.
- **Lookup, watch orders, the tick and the score** (Ric, 2026-10-31). The search
  also asks the Worker's `/tmdb` (`worker/tmdb.mjs`; the TMDB key is a Worker secret,
  never in a page). Where to watch is asked live when a sheet opens. Franchises whose
  story order differs from release order, or that have shows in them, are hand-kept in
  `assets/entertainment/watch-orders.js` in story order — release order is computed, never
  written. The tick is `status`; `mine` is Ric's 1–100, only on a ticked title, public by
  his call. `rating` stays TMDB's out of ten. The rules are in the room's README.
- **The finder** (Ric, 2026-11-02: "a website of all the movies and will help you find
  a movie to watch"). `assets/entertainment/finder.js` puts every film and show on the
  app page: trending, "because Ric liked …" from his top scores, and a picker (mood,
  genre, service, length, score, decade, sort) that becomes one `/tmdb/discover` query.
  The Worker accepts only the values in its own lists (`discoverParams` in
  `worker/tmdb.mjs`) and `projects/entertainment/test/finder.mjs` holds the page's lists
  to them — add a mood or a service in both. A mood is a set of genres the page says out
  loud; it filters TMDB, never Ric's own shelves. Any card opens the same sheet, so the
  tick is the same tick.
- The page never holds a GitHub credential; the doorbell is `POST /movies/_pull` on the
  Worker. Never set `cancel-in-progress` on the entertainment workflow and never add a
  second workflow that writes the data file.
