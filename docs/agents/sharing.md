# Rules for AI assistants: being found and being shared: sitemap, robots, share cards, first visit, about

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.


Added 2026-11-12. The thing this site did not do was stand up away from itself:
**nobody shares a home page.** What gets passed around is one explainer, one game,
one match — and until that date every one of those pages had **no `og:` tags at all**,
so a link to KONDRITE unfurled as a bare URL, while twenty-one other pages all shared
the one terminal screenshot. There was no `robots.txt` and no sitemap either, so a page
nobody had linked was a page nobody could find.

- **No `.html` in the address bar** (Ric, 2026-12-23): `assets/clean-address.js`, in every page's
  `<head>` except `404.html` and pages that only forward, shows `/arcade` for `/arcade.html` and
  `/chess/` for `/chess/index.html`, and tidies links as they are pointed at. The links in the code
  stay as files so the pages still open from the folder. `.html` comes off only on ricmassey.com.
  An address written out in full (`og:url`, canonicals, the CS player cards and their copy link,
  `llms.txt`, the match write-ups) is written without `.html`; `addresses.mjs` checks both.
  Never put a page `x.html` beside a folder `x/` with its own index: `/x` could mean either.
- **`sitemap.xml` is generated** — `node assets/build-sitemap.mjs`, with `--check`.
  `lastmod` is each file's last commit date, which means **committing the sitemap changes
  the dates the sitemap reports**: it is one commit behind by construction. That is fine
  for a hint a crawler may ignore, and it is why there is no `--check` in
  `.github/checks.mjs` — wiring one in would go red on its own commit. Rerun it by hand
  when a page is added or removed. Its `EXCLUDE` list is deliberately *not* the same as
  `build-pages.mjs`'s: a sitemap answers a different question from the search box, and
  each difference carries its reason.
- **The thin rooms are out of the sitemap too.** Keeping `val` and `workbench` out of the
  navs and then handing them to Google would be advertising exactly the unfinished work
  the unlisted rule exists not to advertise.
- **`robots.txt` does not disallow `/projects/cs/p/`, on purpose.** Those pages already
  carry `noindex`, which is the right tool. `Disallow` would stop the fetch — and a link
  preview *is* a fetch — so it would break every unfurl **and** mean the `noindex` is
  never read. Crawlable and unindexed is what is wanted; `noindex` alone does it.
- **Share cards live in `assets/og/`**, one per game and explainer, 1200×630, written by
  `assets/og/build-og.py` from a manifest in that file. `python assets/og/build-og.py`
  draws them; `--tags` writes the `og:` block onto each page and is **idempotent** — a
  block it wrote is replaced whole, a page with og tags of its own (Weather Pro) keeps its
  words and only has its picture swapped. One manifest decides both, so a title cannot
  drift between the picture and the tag. It needs Pillow, which nothing else here does, so
  it runs from a throwaway venv and is not in the checks.
- **The Arcade's card, `assets/og/gaming.jpg`, is a photograph of its page** (2026-12-24), lights on,
  at 1200×630, not one of `build-og.py`'s. Take it again if the cabinet changes (last: 2026-12-23, curved screen and board sides).
- **Piano Tiles' card, `assets/og/piano-tiles.jpg`, is its own too** (2026-12-25): the game's lettering and tiles, 1200×630, not `build-og.py`'s.
- Where a piece has real art, that art is the card's background (the Arcade's covers are
  real in-game screenshots — see the rule below). Where it does not, the card is
  typographic: a screenshot of a page that is mostly prose is just small grey text. The
  scrim starts a third of the way down rather than at the top edge, because a flat
  darkening turned the game covers into black rectangles.
- **Start here** always offers Climbing, The Arcade and Exploration on the front door
  (Ric, 2026-12-07). The recent additions above them come from the public features in
  `latest.js`, and the room directory below lists the main rooms in fixed groups.
- **`about` is a command and a line in the front door's foot.** Every page assumed you
  already knew whose site this was. `CONTACT` in `terminal.html` is the one value to fill
  in; **while it is empty the contact line is left off entirely** rather than printing a
  placeholder. An address goes in that constant *and* in the front door's foot — keep the
  two the same. Ric asked to leave the build details out of the footer (2026-12-07).
  `about` is in `HELP`, `visibleCommands` and `COMMANDS`, as `terminal-shell.mjs` requires.
- **Clean addresses and search tags** (2026-12-10, Ric: "optimize what my projects are for search
  engines"). The sitemap lists every page by its clean address (`/arcade`, `/catacombs/`) and leaves
  out any page marked `noindex`. `node assets/build-seo.mjs` then writes each listed page's
  `<link rel="canonical">`, its `og:url`, and one `<script type="application/ld+json" data-seo>` block
  saying what the page is (VideoGame, LearningResource, WebApplication, CollectionPage, WebSite),
  taking the name and description from the page's own tags, so fix the words on the page, then rerun it.
  `.github/test/addresses.mjs` checks that the sitemap lists the right pages, **comparing addresses
  only, never `lastmod`** (see the first point above), and that every page's search tags are current.
  Tests that forbid inline scripts or outside addresses on a page (KONDRITE, both sandboxes) skip those two tags.
