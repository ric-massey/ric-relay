# The Mechanic's Cap

The second prize, built 2026-12-24 (Ric: "your a mechanical worker and you need to go fix some machines in there", then
"build it into the game"). `rules/works.js` holds its rules, `draw/works.js` its three screens and the machines seen from above,
`draw/directions.js` its papers, `draw/cap.js` the cap. Who is on it and who earns it is `rules/crown.js`, as for the crown.

## The job

The City of Paris hires you: a plain work order, January 1920, 500 francs. **It is only a job** (Ric: "its just a work
order"): no twist, no Garnier. Three machines hold the water back and have stopped:

| | Where | The fix |
|---|---|---|
| 1. Generator | floor 1, dry | pull the burnt fuses, fit good ones of the right size, wind the wheel to the green, throw the switch before it runs down |
| 2. Pump | floor 1, dry; its pipe goes down to floor 2 | oil the stuck gears and work them loose, start it, keep them oiled and let the pressure off until the water is down |
| 3. Floodgate | floor 2, flooded | join the pipes from the main to the gate, tighten every bolt, open the valve, pull out what is jammed, wind it down |

They are fixed in that order: each needs the one before it running. Then climb out. **The first to climb out with all three
fixed ends it for the whole team**, as with the crown.

- **The water:** floor 2 is flooded within 28 m of the floodgate, and the current is harder to walk against the nearer you are
  (`WATER`; less once the pump runs). **It never drowns anybody or carries them off** (Ric), but **stop walking and it slides you back a bit** before you find your
  feet (Ric, 2026-12-25; `drift`): about half a metre near the gate, a hand's breadth at the edge, nothing within reach of the gate. It drains once the gate is down.
  Floors 3 and 4 are under water and shut.
- **The running water is the floor's own water moving** (Ric, 2026-12-25: "not just pixels over the normal water"): `runs` in the
  floor shader (`draw/view2d.js`), steered by a small picture of the current (`flow` in `draw/works.js`). Never lay streaks over it again.
  It comes out of the gate's own opening, between the two stone piers (`mouth`), and so does the close-up's (Ric, same day).
- **Where the pump is:** right over the floodgate, between the names on the map you go in by. It was under "Tombe-Issoire, south"
  until 2026-12-25 (Ric). Move a machine and look at that map as well as the folded one.
- **The monsters are in the current too** (Ric, 2026-12-25: "also mobs should be pushed back"): slower against it and slid back on
  stopping, by the same numbers as you (`ON_FOOT`, `wading`, `wash`). The washerwoman and what floats are not.
- **Nobody else:** no Borrowed and no red ones, "those are the kings crown only", and **no Thing** (Ric, 2026-12-25; `place` in `core.js`). The rest of the cast is as it was; **the washerwoman is this
  prize's horror** (Ric, 2026-12-25: "the washerwoman is going to be the horror of this one. we will need to work on her"). Not built:
  she lives on floor 3, which is shut on this job, so today she is never met on it. Design her with Ric first.
- **The bag:** three spare fuses, lantern oil, four batteries. No toolbox. The one wrench hangs on the floodgate's wall.
- **Alone or as a team:** no step needs two people; more hands are faster. Everybody at a machine sees everybody's
  hand, each its own colour, yours in a circle. All of it goes through one action (`fix`), and the hands are in the save.
- **The pump's lamps:** red until it is finished, green once it runs without you (Ric). Red stays on while you are still keeping it going.
- **The floodgate's lamps:** POWER and PUMP, each red until that machine runs and then green; both green, it can be worked (Ric, 2026-12-25).
- **The lamps are on the machines in the tunnels too, and light the ground round them with no flashlight** (Ric, same day; `lamps` in
  `rules/works.js`, colours 6 and 7 of the shader's lights). Only the drawing knows of them: no monster minds their light.
- **A gear that breaks loose stays in your hand** (Ric: "it should keep ahold and start spinning not let go"). It gives as far as the
  next stuck one lets it; with none stuck the whole train spins with your hand and runs on a little after it.
- **Fixed machines are marked on the papers** (Ric): scratched off the work order in pencil, and a green check in a box stamped on their
  directions (`draw/directions.js`, `inside(what, done)`; the mockup shows it at `notebook.html?job&done`).
- **Its papers fit the notebook without scrolling** (Ric): the order is torn under its list and taped across a spread, as Garnier's letter is;
  any other paper is made smaller till it fits, words never under 11 px; on a sideways phone a direction's drawings go beside its steps.
- **No prompts at a machine** (Ric): the screen has the machine, the hands and Step back, the same button as everywhere else.
- **Papers:** the order and three sheets of directions (generators, pumps, floodgates of any make). The map has each machine
  marked with an X, its number and its name, in pencil on the paper itself, so they fold open with the map.

## The cap

A mechanic's ball cap, worn on every run like the crown, instead of it, chosen under Cosmetic items. **Blue and gold, and it
shimmers, if you never died on the job; blue with a black edge if you did** (Ric). Your own deaths count, not the team's. You earn
it by being within 40 m of a machine when it was fixed and still on the server at the end. The account keeps it as prize
`mechanic`; the colour is this browser's (`catacombs:mechanic`, 1 black, 2 gold), as the crown's shimmer is.

## The password

The prize is behind a password (Ric, 2026-12-24), asked when you make a server after it or join one, then remembered by that
browser (`LOCKS` in `page/servers.js`). The site's code is public, so it keeps out people who don't look, no more. While it is
locked the lobby says "coming soon" next to it (Ric, same day). Take its line out of `LOCKS` to open the prize to everybody. On the site the `?test=` links below wait for it too.

## Changing it

- The mockups are where each was made with Ric: `generator.html`, `pump.html`, `floodgate.html`, `mechanic-hat.html` and
  `notebook.html` in `docs/mockups/catacombs/`. The cap and the papers are one file for both. The machines' drawing was copied
  into the game, so change both.
- Where the water reaches is worked out offline: run `node tools/build-flood.mjs` when floor 2's ground changes (`--check`).
- `?test=generator`, `?test=pump` and `?test=floodgate` stand you at that machine with the ones before it fixed.
- `test/works.test.mjs` plays the whole job alone, and three hands at once.
