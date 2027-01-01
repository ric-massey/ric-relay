# The jump plane

Ric, 2026-12-30: "inside of untitled i need you to make a realistic plane that people would jump out of".

`plane.js` makes a reusable, Twin Otter-inspired model directly in metres. It is original geometry, with no model download,
library or build step. The reference is De Havilland's [DHC-6 specifications and dimension drawings](https://dehavilland.events/wp-content/uploads/2023/10/DHC_Twin_Otter_GUARDIAN_Spec_Sheet_v12.pdf):
15.77 m long, 19.81 m across the wings, fixed tricycle gear, twin turboprops, a high wing and a rising tail cone. The
cabin is proportioned around the published 1.75 m width and 1.50 m height. The model is an approximation, rather than a
licensed, surveyed replica. Door size, cockpit details, bench layout, paint, and the jump configuration are judged by eye.

## What is built

- Curved outer skin and a separate inward-facing cabin lining. The port rear jump doorway is cut through both.
- Cabin floor, two tie-down rails, padded longitudinal benches with legs and belts, two pilot seats, yokes, an instrument panel
  with individual dial faces, framed windscreen and side windows.
- Door jambs, metal sill, textured outside step, handrail, and a rolled-up door above the opening.
- Shaped airfoil wings and tailplane, control-surface seams, flap fairings, wing struts, swept fin and a separate coloured rudder.
- Two tapered nacelles with intakes, exhausts, cooling louvers, spinners, animated three-blade propellers and a faint blurred disc.
- Fixed main gear with braces, shiny oleos, tyres with rounded sidewalls, hubs, bolts and a separate nose wheel.
- White/cream paint, blue stripe, orange tips and rudder, panel seams and small rivets in the shader, reflective glazing,
  dark cabin materials and navigation-light lenses. It follows the map's sun and gets dark at night.

The mesh is generated once, uploaded once, and drawn in four batches. There are no new texture requests. Geometry stays
in aircraft coordinates; the shader moves it relative to the camera, avoiding shaking at large map positions. The renderer
restores the WebGL program, vertex array, depth range, depth mask, blend factors and capabilities it changes: `land.js`
caches its active program, so simply leaving another one bound would break the next frame's ground.

## In the map

`plane-page.js`, loaded after the editor, attaches when `window.UNTITLED` is ready. It wraps the editor's existing interfaces;
`land.js`, `editor.js`, the walking, parachute and climbing implementations are unchanged by this work.

- **P / Board plane** puts you aboard on an exterior view. Move the mouse to look around; scroll to move nearer or farther.
- **V / Cabin** switches to a first-person view inside, looking through the open jump door; V again returns outside.
- **L / Static line** hooks him up, or unhooks him: the main then opens by itself as he leaves (`RIG.md`, "Static lines and rollovers"). Now and then he rubs his pack on the door and it opens by itself (a horseshoe, `SKYRIG.md`).
- **Space / Jump** leaves the port rear door, behind the engines and propellers, with the plane's forward velocity plus a
  small outward push. The existing body physics then takes over: freefall, Space again for the existing parachute, and its normal controls.
- **F** leaves the ride for the flying editor. Picking a place on **M / Map** also ends the ride and uses normal ground placement.
- Touch users have Board plane, Cabin and Jump buttons. The exterior camera moves farther out in a portrait viewport
  to fit the wings. The existing Up button deploys their parachute in freefall.

It flies a level circular circuit inside the map at 45 m/s, 2,800 m above the map's highest point. The bank is worked out
from its speed and turn radius. Those are preview choices, not measured Twin Otter flight performance. It keeps flying
after the exit; P boards again for another look or jump. There is no aircraft piloting, takeoff, landing, boarding on foot,
multiplayer or collision against the airframe yet. The existing character still wears the existing BASE rig; a separate
two-parachute skydiving rig is put on him as he boards (`SKYRIG.md`). This is a game model, not a procedure for real jumping.

`window.UNTITLED.plane` exposes `plane`, `model`, `board()`, `jump()` and `changeView()` for inspection.

## Verification

`node untitled/tools/plane-test.mjs` checks the mesh's finite positions and normals, real scale, an empty jump opening,
flight direction versus displacement, constant speed and bank, and the actual person's transition from the plane into
freefall. It also exercises boarding, cabin view, exit, reboarding and leaving for the editor/map against the page adapter.
The test is registered in `.github/checks.mjs`.
