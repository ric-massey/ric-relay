# Untitled

Read `BRIEF.md` first, then `README.md`. The name is a placeholder. This work stays unlisted; do not add it to a room, sitemap, search or newest-additions shelf until Ric asks.

- `FLIGHT.md` is the current flight/evidence ledger (Ric, 2026-12-30: real numbers/data, and a small flight simulator). Distinguish sourced equations, measured performance of a particular system, mesh dimensions, and estimated parameters. Never claim the research papers' experimental validation applies to this implementation.
- The live editor enables `body.surfaceFlight`: twelve aerodynamic surfaces from the posed skeleton (`flight.js`). Keep momentum/quaternion integration. The old `Air.falls`/`flips` path is a comparison mode; older `body-test.mjs steer` assertions cover it, not the new model's accuracy. `body-test.mjs live` covers the fall as the game runs it: run it after any change to `flight.js` or `skydive()`.
- The canopy is the authored vented seven-cell BASE wing. A frame is not a new sport rig. Deep brakes do not guarantee a collapse on a timer; the current reduced polar and payload pendulum are not a full nine-DOF solver. Current controls and omissions are in `FLIGHT.md`.
- Changes to a Blender opening must reach **both** the body clip and the canopy. `tools/togame.py ... openings` takes both from each same GLB, keeps recorded walk/run, and writes source hashes. `Person.canopy` refuses mismatches. Run `tools/flight-test.mjs`; optionally set `UNTITLED_OPENINGS` to verify local source freshness. Never commit machine-specific source paths or full Blender scenes.
- Blender cloth caches and film lighting are not exported. Lightweight fabric/lines/pilot-chute motion lives in the runtime. Keep the status table in `FLIGHT.md` truthful; generated is not the same as integrated.
- The main map's climbing is still not connected; `climb.html` is its practice wall. Don't silently merge another session's climbing work. The plane hooks wrap existing interfaces (`PLANE.md`).
- Bump `index.html`'s script versions together after script/binary updates; `person.js` also uses that version on asset fetches.
- Keep local contact-sheet helpers `.spots.tmp.json` and `.t.tmp.js` out of publication. They are ignored, not deleted.
- No new build/runtime dependencies. The project uses its existing WebGL2 renderer. Python/Blender conversion dependencies are offline authoring tools.
