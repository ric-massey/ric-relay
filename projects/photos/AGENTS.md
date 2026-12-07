# Rules for AI assistants: the photo album in R2 and the Captures room

The Captures album is unlisted in the room menus since 2026-12-07. Type `photos`
or `captures` in the terminal to open it.

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

- **The album is served from R2, not from Pages** (2026-11-12). The 1,287
  `website-NNNN.jpg` are 417 MB of the repo's 432 MB of photographs — most of the
  gigabyte GitHub Pages allows, with the rest of the site at ~310 MB and the album still
  growing, which is the same wall the CS replays hit in October. **The 38
  `climbing-NN.jpg` stay in git**: they are 15 MB and they are page furniture rather
  than album — `climbing.html` paints two of them as its hero and its band, the front
  door deals them into two of its moving tiles, and `projects/climbing/photos-data.js`
  is a generated index of all 38. Moving those would buy 15 MB and put four more pages
  behind a network hop, so `upload-photos.py` only ever touches `website-*`. `GET /photo/<name>` on the Worker is public and **immutable** (a name here
  never points at different bytes), `PUT` needs the site password, and the objects sit
  under `captures/` in the `photos` bucket, where no `/media` or `/cs` path can build a
  key. `projects/photos/upload-photos.py` sends them; read `projects/photos/README.md`
  before touching any of it — **the order matters, and `--move` is last.**
  The route is `/photo/` and **not** `/photos/` on purpose: `worker/dev.mjs` serves the
  repo and the Worker on one origin, so a route named after a folder in the repo shadows
  that folder — and `photos/` is exactly the folder the page falls back to.
  `captures.html` asks R2 first and falls back to the repo's copy on an `error`, so the
  page is right whether or not `photos/` is still tracked. **Keep that fallback**: it is
  what lets the upload and the untracking be different days, and it is the only thing
  standing between a bad deploy and a room full of broken frames.
- **Captures opens on thirty chosen frames, not on the newest one.** (2026-11-12, Ric:
  "Captures is an archive, not a gallery.") It used to render all 1,163 newest-first —
  about 303,000 pixels of scroll on a phone — so whatever was shot last was the front of
  the room, and for a while that was six near-identical photographs of one mushroom. The
  `SELECTED` array at the top of `captures.html`'s script is the front page and the only
  thing that decides it; **Everything** and **Unassorted** are the archive behind it and
  still hold every frame. Swap a file name to change a pick — order is the order they
  appear. Keep it under about forty or the front page becomes the archive again. An
  emptied `SELECTED` hides its own tab and opens on the archive rather than on nothing.
