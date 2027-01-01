# Flight: evidence, implementation and limits

Ric, 2026-12-30: "i want tit all backed by real numbers and real data and how parachutes really work", and "all the stuff that is generated is it all inthe game?"
He then requested a small flight simulator: aerodynamic body segments, retained angular momentum, a wing with a separately suspended person, brakes, risers, wind, flares, and a start under an inflated canopy.

This is a **reduced research-informed game model, not a validated recreation of either research simulator**. A published equation is not measured performance for this particular canopy. No source found supplies a complete FLiK II flight polar, brake/riser derivatives, inflation force curve, or malfunction probabilities. Those gaps remain estimates and need flight data and Ric's brother's review. Do not describe all these parameters as measured.

## Evidence ledger

| Source | What it supports | What it does not establish here |
|---|---|---|
| [Clarke & Gutman, 2022](https://arxiv.org/html/2202.10233v1), §§3.5–3.6, 4.5, 7 | Sum forces and moments for posed segments; local relative airflow; quaternion and momentum integration; sinusoidal aerodynamic coefficients; conscious aerodynamic moments for advanced manoeuvres. Their tuned coefficients in eq. 28 are Cd=1.2, Cl=1.8, Cm=3.5 and damping [3, 0.5, 6]. | Their validation belongs to their implementation, participants and measured postures. Our segment geometry, shielding, control derivatives and local moment model differ; their validation cannot be transferred to this game. |
| [Alperin & Clarke, 2025 poster](https://iaac.technion.ac.il/workshops/2025/iaac3/Alperin.pdf) | Distinguishes a rigid combined canopy/pilot from a model with independent payload rotations. | Our moving-support pendulum is **not** their coupled nine-DOF mass-matrix solver. The poster also identifies further validation and parameter refinement as future work. |
| [NASA lift](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/lift-equation-2/), [drag](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/drag-equation/), [induced drag](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/induced-drag-coefficient/) | L=½ρV²SCl, D=½ρV²SCd, Cdi=Cl²/(πeAR). | Coefficients must come from measurements or a stated approximation. NASA's equations do not supply a BASE canopy polar. |
| [NASA atmosphere](https://www1.grc.nasa.gov/beginners-guide-to-aeronautics/earth-atmosphere-equation-metric/) | Troposphere temperature/pressure/density curve fits with altitude in metres. | This is a standard atmosphere, not actual weather. The function clamps to 0–11 km. |
| [Apex FLiK II](https://apexbase.com/product/flik-ii-base-parachute/), [canopy manual](https://apexbase.com/wp-content/uploads/2018/12/Apex-BASE-Canopy-User-Manual.pdf) | Seven-cell vented BASE family; 240 ft² is an offered size; low-speed/deep-brake stability; toggle settings differ with slider configuration. | No numerical flight polar or universal stall countdown. The old automatic bow tie on a timer contradicted the described low-speed behaviour. |
| [USPA Category E](https://www.uspa.org/skydiveschool/e) | With the toggles fully down the canopy stalls, felt as rocking over backward; held 5 to 6 seconds it goes to a bow tie, the air leaves and he descends fast. Raising them too fast makes it surge, dive or spin into line twists. | Student sport canopies; some do not stall at all. No sink rate or height lost is given. |
| [Snake River BASE drills](https://tarantula-plantain-2kj3.squarespace.com/s/Drills.pdf) | BASE jumpers practise stalling theirs with toggles from full flight, and it dives to recover. | No numbers. |
| [Gin Avid manual](https://www.manualslib.com/manual/2617649/Gin-Avid.html?page=75) | A paraglider in a full stall comes down nearly straight at about 8 m/s, rocking. | A paraglider, **not** this wing. |
| [Blinc wiki](https://www.blincmagazine.com/forum/wiki_index.php?title=Skydiving&s=34009e9caed39e24b5290989c41a25b5) | In a deep stall the pilot chute comes round in front of the canopy. | Read only as a search summary. |
| [Guardian MC-4 specifications](https://www.fxcguardian.com/product/mc-4-parachute-system/) | A comparison canopy: 370 ft², maximum suspended weight 360 lb; stated full-flight descent 14–16 ft/s, half brakes 6–10 ft/s, touchdown 0–4 ft/s. | These figures are **not** a measured FLiK II polar. The maximum weight is not identified as the test weight for every listed speed; do not derive a precise BASE speed by scaling it. |
| [USPA canopy principles](https://www.uspa.org/skydiveschool/a), [2026 instructor manual](https://www.uspa.org/LinkClick.aspx?fileticket=u1DfUYhLlE8%3D&portalid=0) | Toggle asymmetry turns, symmetric input flares; wind changes ground travel; stall response varies by canopy, and deep brakes need not collapse a docile wing. | Exact turn rates, recovery arcs, or stall thresholds for our mesh. |

## What the game computes

- **Freefall (`flight.js`, enabled by `editor.js`)**: twelve surfaces from the actual posed skeleton: torso, head, two upper arms, two forearms, two thighs, two calves, two feet. Their normals, locations, exposure and local rotational velocity determine lift, drag and torque. A changing inertia tensor and world angular momentum determine rotation; releasing a key never assigns zero angular velocity. Tucked flip/roll requests also supply estimated dimensionless aerodynamic input moments, following the distinction in the paper. There is no fixed terminal-speed table in this live path.
- **Lift and exposure** (changed 2026-12-30): the lift coefficient is .62, not the paper's 1.8. With our areas 1.8 drove a level body along its own surface, and doing nothing he ended up skating sideways and falling at 33 m/s. Tracking raises it to 1.05 (`CUPPED`), **fitted** so he glides at about 41 m/s down and 37 ahead; exposure .85, **fitted** to 54–55 m/s belly down. So those speeds are matched to published figures, not predicted.
- **Balance** (`env.pilot`): he holds the attitude he means to, or throws himself round, by a moment never larger than `REACH` × ½ρV²SL plus a few N·m. The paper also closes the loop with a controller; `REACH` and its firmness are judged.
- **Posture controls**: W/S turn him over forward and back: about 190 degrees a second opened out, 310 tucked, both asked for and **judged** (`LOOPS`, `THROWS`); just off an edge, before there is air to push on, he may push harder (`means()`), also judged. Falling upright he goes about 63 m/s, on his front 50 (ours, in `body-test.mjs live` conditions; not checked against a source). Shift tracks, with S backs up; A/D turn him (up to about 115 degrees a second, judged), Q/E roll him in about 2 seconds, slower over his back, timed from films (PERSON.md, "Rolling"), he turns to where you look; Shift looking down selects a diving posture, X a seated posture; Caps Lock tucks, and W/S and Q/E then go faster. Sit stability still needs calibration. The old `Air.falls`/`flips` model remains available through `body.surfaceFlight=false` for comparison; `body-test.mjs steer` tests that reference path, not the new model's validity.
- **Canopy (`air.js`)**: explicit mass, area, density, lift and drag coefficients; positive induced drag; orthogonal lift and dissipative drag. The canopy banks before the heading responds. Braking trades speed for a temporary reduction in sink; sustained brakes settle into slow flight. Each half separates by itself when its toggle is right down **and** it is going slower than the lift can carry him; there is no fixed countdown. Speed at the stall (0.97 of the slowest it could carry him), how fast it lets go, empties and fills, the 9.8 m/s sink, how far it drops back and dives, the spin and the height lost are **judged**, set so that the bow tie comes when USPA says it does. This is still a reduced polar, not a resolved airfoil/angle-of-attack simulation.
- **It goes where it points** (2027-01-01; Ric: "you should always go where its pointed"). Heading and path were two sums with nothing between them, and after a hard turn he slid 29 degrees off for good. Now a wing going partly sideways is pushed round by the air on its sides, square to its path so it costs no speed: 5 to 7 degrees off at most in a full turn, none after it. How hard (`SIDE` in `air.js`) is **judged**. It is off while twists spin him. `body-test.mjs struck`.
- **Suspended body** (changed 2026-12-31; Ric: "when i turn ... the wires will move and the person stays upright. and that isnt correct. te tension is on completely"): his pitch, roll and twist each have their own momentum, but the taut lines hold him. They cannot stretch and hold him by both shoulders, so he **rolls with the wing**, within about a degree in a full turn. He was a free 3.5 m pendulum before, and in the first second of a turn leaned the other way from the wing, up to 24 degrees off it. He still rocks back and forth about the rings and is twisted a little under the wing. The firmness (`HELD`, `EASY` in `air.js`) is judged, not measured. The wing also comes into its lean more slowly, 0.45 Hz where it was 0.65, since it has him to swing: about 1.3 seconds to a full bank, judged. This omits canopy added mass and the full coupled reaction-force solution.
- **Wind**: off since 2026-12-30 (Ric: "It shouldn't have the wind effects"). `editor.js` sets `body.wind = null`, so he, his canopy and the pilot chute fly in still air, with no rough air behind cliffs and no folds from it. The model still takes a wind and `body-test.mjs folds` still covers it; drag uses air-relative velocity. Letting go all at once out of a deep stall can still tuck the front. The breeze heard on the ground, and the drift of the dust, are only for show. Map heights feed standard-atmosphere density.
- **Brakes and risers**: A/D pull toggles (both flare); Shift+A/D pull front risers. The hand reaches the riser and the front suspension deforms. A front-riser input reduces the reduced polar's lift coefficient, steepening/speeding flight. No rear-riser or harness-control model yet. On touch screens the existing stick operates toggles; risers currently require a keyboard.
- **How fast he falls, checked** (Ric, 2026-12-31: "can you do a check and see if he falls at the correct speed?"), from 3,000 m in the game's own thinner air: belly down 40 m/s after 5 s, 54 after 10 and 56 after 12, having fallen 354 m by 10 s and 465 by 12. Published: about 55 m/s, about 1,000 ft (305 m) in the first 10 s by a rule of thumb, and about 450 m by 12 s.
  Head down 82 to 85 m/s, a little over the 67 to 80 (240 to 290 km/h) the FAI gives for a steady one. Tracking 41 to 43 down and 39 ahead; on his back about 52; curled up about 58. No measured figures were found for those three. (Published figures read in search summaries, not on the pages: [Free fall](https://en.wikipedia.org/wiki/Free_fall), [Terminal velocity](https://en.wikipedia.org/wiki/Terminal_velocity), [the FAI](https://fai.org/node/24646).) Hands up at about 2,300 m: BASE 4.5 down and 10.6 ahead, skydiving main 4.1 and 12.4, where the tables at sea level say 4.0 and 9.4, 3.7 and 11.1.
- **Direct canopy start**: **Canopy / O** starts above the current view in full flight, with the pack open and the inflation clip finished. C still deploys from freefall on the BASE rig; on the skydiving rig it cuts away. The direct start is a game spawn, not a second reserve or a rigging procedure.
- **Opening**: the existing slider-up six-way Blender deployment and approximate inflation/deceleration curve still govern the transition. They are not a flow/cloth inflation simulation. No new claim of measured opening times or g-load validation is made.

## Numerical assumptions

| Parameter | Current value | Status |
|---|---:|---|
| Suspended mass with gear | 85 kg | Character assumption |
| Flat canopy area | 240 ft² = 22.2967296 m² | Matches the authored mesh; size exists in Apex's range |
| Aspect ratio | 2 | Authored geometry approximation |
| Sea-level reference density | 1.225 kg/m³ | Reference convention; live density uses NASA's fit |
| Calm reference trim | 9.4 m/s forward, 4 m/s down | Retained baseline estimate; **not measured** |
| Cl at reference trim | Derived from force balance | Calibrates to the assumed trim, not independent validation |
| Span efficiency | 0.65 | Estimated; must be fitted |
| Full brake lift multiplier | 2.4 × trim | Estimated reduced-polar response |
| Suspension length | 3.5 m | Representative of the mesh, not measured line trim |
| Nominal full-input turn radius | 10 m | Handling estimate; not a flight-test figure |
| Toggle travel / front riser stroke | 0.58 m / 0.10 m | Animation/handling estimates |
| Integrator substeps | ≤1/240 s for body and payload; ≤0.01 s for wing | Numerical choice, tested across render steps |

Body segment mass fractions, areas, 0.68 shielding factor, characteristic widths, local moment coefficient 0.12, and active pitch/roll derivatives 0.12/0.015 are estimates. The paper's Cm=3.5 is **not** substituted unchanged into our different local moment approximation. Fabric ripples, pilot-chute shedding, collapse odds and malfunction odds are also estimates. Full toggle travel does not certify that a real canopy can or cannot stall.

## Is everything generated actually in the game?

| Generated material | Runtime status |
|---|---|
| Person, clothing, shoes, closed/open packs | Lighter meshes and textures in `person/guy.bin` and eleven WebP files; loaded by `Person.load` |
| Skydiving rig, cutaway and reserve | On him when he leaves the plane, and with `?rig=sky` (`cutaway.js`, `person/sky.bin`). The main is a nine-cell (next row). The reserve is the BASE wing's shape and **flies on the BASE wing's numbers**, in other cloth and without vents. The main's bag and a lanyard to the reserve are **not made** (`SKYRIG.md`) |
| Main and reserve both out | In the game (`cutaway.js`): they push each other, pull apart into a downplane, or tangle, and the reserve's bag comes off. Whether they tangle, whether C clears it, whether the main then wraps the reserve and whether cloth melts or rips follow from the air, the turning and rope friction, not from set odds. **Not a cloth or airflow simulation, and no published rate exists to check it against: several of its constants are judged** (`SKYRIG.md`) |
| Static lines, rollover, bag lock, horseshoe, reserve line | In the game (`exits.js`, `faults.js`, `cutaway.js`), worked out live and not from Blender. Order of events from written accounts and Ric; **lengths, times, odds and drag are judged** (`RIG.md`, `SKYRIG.md`) |
| Nine-cell skydiving main | In the game (`nine.js`, `NINE` in `air.js`), with a slider. Shape and lines from a maker's chart; glide from a published rule of thumb. **Its airspeed, turn, stall and opening are worked out or judged, not measured** (`SKYRIG.md`) |
| Recorded walk/run | In `person/moves.bin`; re-export preserves both motion-capture clips |
| Four normal openings | All four `person/open_*.bin` files load with the map, behind the loading screen (`ready()` in `editor.js`); corresponding body clips are in `moves.bin` |
| Malfunctions | `faults.js`, drawn live by `land.js`; only the `caught` body clip is from Blender. Causes and cures sourced, odds and rates estimated (`RIG.md`) |
| Blender's `tangled` opening, and the canopy of `caught` | **Not** in the game since 2026-12-30: the pack stays shut when his foot is caught |
| ElevenLabs sounds | **Not made yet**; `tools/sounds.mjs` has the words |
| Latest local opening GLBs | Re-exported 2026-12-30; body and canopy now derive from the **same** GLB with matching SHA-256 source identifiers |
| Canopy mesh | Rebuilt by `tools/wing.py` (about 14,000 points) and carried through the Blender opening stages; shape judged from photographs, **not** measured or simulated inflation |
| Canopy cloth | Simulated live, small (`sail.js`): XPBD on 638 or 814 points, which bend the detailed mesh. It is held to the shape the flight model gives, tightly when full and loosely when empty, so **it follows the flight and does not feed back into it**. Pressure, wind and how loosely it is held are judged; it is not an airflow simulation and has not been checked against measurements (`RIG.md`, "The cloth") |
| Live lines, toggles, links, pilot chute | Worked out in `links.js` and `land.js`, rather than simulated in Blender |
| Blender cloth caches, rendered films, high-resolution geometry, lighting/material graphs | **Not** loaded by the browser; deliberate runtime reductions, not missing file links |
| Climbing work | `climb.html` is a separate practice wall; not integrated into the main map's body controller |
| Jump plane | `plane.js`/`plane-page.js` load on the main page; procedural game mesh, not a Blender movie |

The source GLBs are on this PC under the rig folder documented in `RIG.md`. An older game export can exist beside a newer Blender file: saving Blender does not update the site. Rebuild all openings together:

```powershell
python untitled/tools/togame.py . . <folder-with-the-opening-GLBs> untitled/person openings
node untitled/tools/flight-test.mjs
# Optional local freshness check, without committing local paths:
$env:UNTITLED_OPENINGS = '<folder-with-the-opening-GLBs>'
node untitled/tools/flight-test.mjs
```

This conversion needs numpy and Pillow, not a new browser dependency. Rebuilding `openings` also updates the body tracks directly from each GLB; it no longer trusts a separately cached `light_moves.npz` for them. Runtime refuses to combine source identifiers that differ. Bump the page's script version when publishing new binaries, since `person.js` applies it to asset requests too. `shape`/ordinary `moves` regeneration still uses the two-stage Blender pipeline documented in `README.md`.

`node untitled/tools/flight-test.mjs` checks force/work signs, uniform-wind invariance, square-root mass/density scaling, front-riser response, time-step agreement, pendulum response, angular momentum in vacuum, four matched exports, actual segment-model use in `Body`, and direct canopy starts. These tests establish internal consistency and wiring, **not external flight-data validation**.
