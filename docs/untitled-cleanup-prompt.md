# Prompt: organize Untitled, make it load faster, make it easier to work on

Paste everything below the line into a fresh session opened in the `ric-relay` folder. Use it only when
no other session is editing `untitled/`. The facts were read from the code and measured on 2026-12-31.

---

You are cleaning up **Untitled**, Ric's 3D Moab game in `untitled/`. He asked for it to be organized, nicer,
faster to load and more efficient. **The game must look, move and play the same when you finish**, except
where he approves a change. This is not a rewrite and adds no features.

## Before you change anything

1. Read the root `AGENTS.md`, then `untitled/AGENTS.md`, `BRIEF.md` and `README.md`. Read the other documents
   in `untitled/` only when you reach their area. They record why odd-looking code is that way.
2. Run `git status` and `git worktree list`. If `untitled/` has uncommitted changes, stop and ask Ric: other
   sessions work here, and moving files under them would lose or tangle their work. Never stash, commit, or
   discard work you did not write.
3. Work in a new worktree on its own branch, cut from `main` once their work is in it. Check for unmerged
   Untitled branches too (`untitled-parachute` has a worktree) and ask Ric about any that hold commits.
4. Check the facts below against the code as it is now. Function names are given because line numbers move.
5. Take the baseline (Phase 0), show Ric a short plan, and get his yes before Phase 2.

## Rules you may not break

- No framework, bundler, build step, CDN or new dependency. Plain scripts and the project's own WebGL2
  renderer. `BRIEF.md` still says Three.js; the game was not built on it. Do not port it. Ask Ric whether to
  correct that line.
- Changing a number in `deep()` in `rock.js` moves every hold on the map. Rock output must stay identical.
- Some rules are written twice on purpose, for the processor and for the graphics card. Change both or neither:
  `rock.js` / `land.js` (`slabAt`, `slickAt`), `holds.js` / `land.js` (`cutAt`, `real1`), `groundAt()` / `QUICK`,
  `cutaway.js` / `sail.js` (`pressed`, `under`, `shape`), and `jobFor()` in `land.js` / `tools/check-map.mjs`.
- Files in `person/`, `textures/` and `maps/` are generated. Change the generator, never the file. If the Blender
  sources are not on this computer, leave those files alone. `Person.canopy` refuses mismatched body and canopy files.
- Keep: credits on the page, `noindex` and being unlisted, broken bones switched off, off-heading openings at
  1 in 100, and climbing unconnected to the main map. Code that looks unused may be waiting for a feature
  (`holds.js`, `breaks`) or kept for comparison (`Air.falls`, `flips`). List it for Ric; do not delete it.
- No real coordinates in the repo. Do not rename the game.
- A push to `main` publishes the site. Do not push until Ric has tried the result and said yes.

## What is known

**Loading** (local server, High, Radeon RX 5500 XT, other sessions running, so treat times as rough)

- About 40 MB downloads before the map opens, and about 15.5 MB more straight after:

| What | Size | When |
|---|---|---|
| `maps/moab/heights.bin` | 15.9 MB | before opening |
| 12 `textures/*-shape.webp` | 15.2 MB | before opening |
| their 12 color pictures | 3.5 MB | before opening |
| `person/guy.bin`, `moves.bin`, 11 pictures | 3.6 MB | before opening |
| `leaves.webp`, stars, Milky Way | 0.7 MB | before opening |
| `open_belly`, `feet`, `dive`, `back` | 13.9 MB | right after, even if he only flies the camera |
| `person/sky.bin` | 1.6 MB | right after, same |

- With files coming from this computer, the first visit opened at about 18 s and a repeat at about 3.6 s. The files were
  in and unpacked within about 2.5 s on the first, so the rest was mostly making shaders. At 25 Mbit/s, 40 MB alone takes about 13 s.
- The page froze for 0.67 s and then 0.40 s as the first visit opened, and for about 0.3 s twice on the repeat.
- `editor.js` waits for `loadMap`, `loadSkins` and `Person.load` together. But the game opens 9,500 m up, flying, where
  neither the close-up textures nor the person can be seen, and `QUICK` already draws the ground without the scans.
- `person.js` adds the page's `?v=` number to every `.bin`. So each script bump makes people download up to 17.9 MB of
  unchanged files again. `textures/` and `maps/` mostly have no number, so they can be out of date instead.
- GitHub Pages sends everything with a 10 minute cache life. It compresses scripts (`land.js`: 196 KB to 71 KB) but not `.bin`.
- `makeNines()` in `editor.js` fetches and unpacks all four openings a second time. Each opening unpacks to
  about 10.5 MB for the graphics card (63 stages of 13,904 points).
- A phone and Low download the same files as High.
- `SIZE` in `editor.js` is a hand-kept total for the loading percentage.
- Already tested, skip it: stronger compression of the heights. Brotli at its highest saves only 8%.

**Code**

- 36 scripts sit loose beside the pages, and `index.html` loads 28 of them in a fixed order with 28 hand-raised `?v=`
  numbers. `climb.html` and `pack.html` have their own, different numbers, and `climb.html` loads `person.js` with none.
- `land.js` is 196 KB: file loading, every shader, tile streaming, shadows, camera effects, touch and drawing. `makeLand()`
  is most of it. `body.js` is 145 KB, mostly one `make()`. `climb.js` is 108 KB and `rock.js` 68 KB.
- Lines run past 1,000 characters (one in `editor.js` is 4,535), which makes edits and merges hard.
- `clamp` is defined in 19 files, `mix` in 13, and vector and quaternion helpers in many more. Same names do not always mean
  the same arguments or order: compare before merging any.
- `tools/` mixes Node tests, browser helpers and 26 Python and Blender scripts.

**Documents**

- 213 KB in ten files. `README.md` is 64 KB and every session is told to read it. Rules, history, measurements and
  instructions are mixed together.
- Some comments are out of date. `editor.js` says daylight lasts about half an hour (it is two hours); `land.js` says to raise
  "all four" version numbers. Look for more.

## The work, in this order

One phase per commit or small set of commits. Never mix moving code with changing it.

### Phase 0: baseline

- Run every `untitled:` suite in `.github/checks.mjs` and record which pass and how long each takes. Anything already failing
  is reported to Ric, not blamed on you later.
- Save hashes of `rock.js` output for a fixed set of tiles across all four areas, and a `tools/check-map.mjs` report.
- Save screenshots at fixed places, hours and sizes on High, Low and a phone size: high view, wall from 2 m, canyon floor,
  night, walking, freefall, under canopy. Stop the clock so pictures can be compared.
- Record bytes and time until the map opens, until it is sharp, and until he can walk; longest freeze; memory; frame time.
  Take first and repeat visits, three of each, with Blender and other sessions closed. Use the card's own timer
  (`README.md`, "Speed"), not frame counts from the app's browser pane, which are unreliable.

### Phase 1: load only what is needed (the biggest gain)

1. **Open without the close-up textures.** Draw with `QUICK` until both the full shaders and the textures are ready, then
   change over once, as it does now. On a repeat visit the full shaders can be ready first, so handle that order too.
2. **Open without the person.** Get him after the map opens, or at once if Walk, Map or the plane is used. `Body.make`
   needs `moves.bin` (0.25 MB), so that may stay early. Returning to a walking spot after changing detail must still work.
   Pressing Walk early must wait with a message, never fail.
3. **Canopies and the skydiving rig:** start them when he is first put on the ground or boards the plane, most likely opening
   first. He must never be able to jump and find no parachute where he would have had one before. Test a jump straight away on a slow connection.
4. **Fetch each opening once** and share it between the BASE wing, the nine-cell and the reserve. Check first that none of them
   changes the shared arrays, and let go of them afterwards.
5. **Number files by their own contents**, so only changed files download again. A small checked-in list written by a plain Node
   script is fine; a build step is not. Add a test that fails when the list is stale. Use the same list for the scripts on all three pages, and for `SIZE`.
6. Break up the freezes at opening, after profiling what causes them.
7. Show progress honestly, and if a later file fails, say so and let it be tried again.

**Aim:** under 20 MB before the map opens, from about 40. Report what you really get.

Then work these out and **ask Ric before doing them**, with sizes and side-by-side pictures:

- Heights in pieces: a coarse whole map first, exact pieces near the camera next. Final heights must be exactly the same, and no rock, collision
  or landing may be worked out from coarse ones. This is the only way to shrink the largest file, and the riskiest item here.
- Smaller textures for Low and phones, and recompressing the `-shape` pictures. They hold surface directions and depth, not photographs, so
  compression damage shows as wrong light on rock. Rock quality matters most to Ric: judge it from 2 m.
- Serving large files from R2 with a long cache life, as the photos are.

### Phase 2: documents

- `AGENTS.md`: rules, a map of the folder, and which document and tests go with which file. Under about 8 KB.
- `README.md`: what the game is, how to run it, controls, where things are. Under about 12 KB.
- Move the rest into `untitled/docs/` by subject (world, light, speed, person, flight, rigs, packing, climbing, plane, map making).
  Each opens with what is true now, and keeps history in a section at its end.
- Keep every quote from Ric with its date, every source and credit, every "change both or neither", and every "tried and no use".
  Shorten the wording, never lose a decision. Fix what is out of date.

### Phase 3: folders

Suggested, adjust if the code argues otherwise:

```
untitled/
  index.html  climb.html  pack.html  AGENTS.md  CLAUDE.md  README.md  BRIEF.md
  js/world/    land, rock, things, holds, chart
  js/person/   person, body, feet, hands, limits, ragdoll
  js/air/      air, flight, faults, sail, links, nine, cutaway, packing, packwork, packgame, drape, haul
  js/climb/    climb and its helpers
  js/plane/    plane, plane-page
  js/page/     editor, climb-page, pack-page, dust, sound, cues
  person/  textures/  maps/  sounds/      data, not moved
  docs/  test/  tools/                    tests apart from the authoring scripts
```

- Use `git mv`, in a commit that only moves files and fixes paths. Addresses of the three pages do not change.
- Paths to fix: script tags, `new Worker("rock.js")` and `holds.js` (found from the page's address), `importScripts` inside
  `holds.js`, every `require` between scripts and in tests, files read by name in tests, the Python tools, `.github/checks.mjs`,
  `.gitignore`, and the documents. Search the whole repo for each old path.
- Keep plain scripts that also load in Node. Do not switch to ES modules without asking.

### Phase 4: split the big files

- `land.js` first: shaders by subject, file loading, tile streaming, shadows, the person and canopy, touch and collision, camera effects.
  Then `body.js`: ground, falls, freefall, canopy, packing, camera. Split along lines that exist; pass shared state openly.
- Shader text must come out character for character the same, or every visitor makes shaders again. Prove it with a hash.
- Break very long lines in files you split. Share a math helper only where the versions match exactly and the speed holds.
- Leave `climb.js` and `rock.js` whole unless a split is clearly safe. Stop if a split makes things harder to follow: smaller is not the goal, easier is.
- More scripts means more requests. Measure it, and do not undo Phase 1.

### Phase 5: running speed

Profile first: standing, walking, freefall, under canopy, near a landed canopy. Change only what the profile shows. Places to look,
none of them proven: new arrays made every frame by the vector and bone math in `person.js` and `body.js`; the cloth in `sail.js`; canopy data kept
in memory after it reaches the card; decoded textures kept after upload. Keep a change only if it measures better and looks the same.
`README.md`, "Speed", lists what was already tried.

### Phase 6: small page tidying

The top buttons are placed by fixed distances, so they can collide when a label changes. Put them in one row that wraps, and check 375 px wide,
touch sizes and keyboard focus. Make the loading screen clear and calm. Show Ric before and after pictures. Anything beyond this is a suggestion to him, not work to do.

## Proving it

After each phase:

- All `untitled:` suites pass. Run independent ones side by side, but leave some cores free. Never loosen a test to get past it.
- Rock hashes match, and `check-map.mjs` finds the same faults at the same places.
- Pictures match the baseline. Explain any difference.
- By hand, with the console open and no errors: fly, walk, run, jump, fall, die and start again from the map, board and jump from the plane, throw, land,
  drag and pack, cut away and pull the reserve, `?rig=sky`, change detail while walking, `climb.html`, `pack.html`, and a phone size. Do one pass on a slowed connection
  and one with a file blocked.
- Then `node .github/checks.mjs --changed` from the repo root.

Update the documents in the same commit as the code they describe.

## Reporting to Ric

He has not made a 3D game before, so use plain words. After each phase give him a few lines: what is different, before and after numbers, what
he should try, and anything you are unsure of. Say plainly what you did not test. If a phase does not help, say so and leave it out.
Stop and ask whenever a choice would change how the game looks, feels or plays.
