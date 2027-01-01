# Putting the climbing in the game

Written 2027-01-01 for whoever does the work. **None of it is in the game.** Two pieces are
built and wait to be connected: the top-out (`topout.js`) and the climber made ahead (`climb-ready.js`). Ric asked for what is needed and how best to
connect it. Each statement is one of three kinds:

- **Read**: taken from the code on that day. Line numbers will move, so search for the names.
- **Measured**: from a throwaway test on the real map ("What was measured").
- **Advice**: a recommendation. Nobody has tried it.

## The short version

- The climber (`climb.js`) works, but only on the practice wall, `climb.html`. In the game walls still stop him.
- It already has a clean interface. It needs a wall object, and the game can already find holds (`land.holds()`), so
  one new file between the two, `climb-rock.js`, is the heart of the job.
- **The main problem is blank rock.** Connected as they are, he gets stuck on most real walls: ledges come in bands,
  with 2 to 6 m of nothing between. Ric has decided (below): the walls themselves get more real holds and cracks, so **the rock comes first**.
- Getting on and letting go do not exist. Topping out does, on the practice page (`climb.html?study=top`).

## Ask Ric first

1. **What does he hold where the rock is blank?** *Answered.* Ric, 2027-01-01: "the cliff walls need to be looked at more I want him to
   do only real holds and cracks but they need to look realistic and he needs to be able to climb anywhere sometimes tiny edges can be
   used as well". Read as:
   - He only holds what is really in the rock and can be seen. No invisible holds.
   - Every wall can be climbed, so the walls need enough holds and cracks, and those must look like real sandstone.
   - Tiny edges are allowed sometimes, and are part of the rock like the rest. They are not the filler for every gap.
2. **How does he get on?** Advice: walk into a steep wall and keep W held for a moment. E is already used for picking up,
   packing and, in the `untitled-flying` branch, the toggles.
3. **How does he let go?** Advice: Space pushes off backward, so he can climb up and BASE jump; C just lets go.
4. **Can he tire or slip off?** Nothing does that now. Advice: leave it out at first.
5. **Can he climb with the parachute pack on?** Advice: yes. His arms and back were never checked against the pack.

Ric's standing rule still holds: "Dont mark climbs or highlines dont do anything you werent told to do."

## Before starting

1. **Commit the climbing work.** On 2027-01-01 it was uncommitted in the `climbing` worktree (branch `untitled-climbing`).
2. **Bring in main.** It had one newer commit, `c932b0a2` (cliff tops). `RESEARCH.md` was the only file both had changed.
3. **Settle the order with `untitled-flying`.** It has uncommitted changes in `body.js`, `editor.js`, `land.js` and `index.html`,
   which this work also changes. Advice: merge flying first and start from that. Merge either only when Ric says so.
4. Research each step before building it, and put it in `RESEARCH.md`. That is the rule in `TODO.md`.

## What was measured

2027-01-01, in Node. Main's `rock.js`, `holds.js` and map, with this worktree's uncommitted `climb.js`. At each place marked "climb" in
`places.json` it took the steepest spot nearby, read a patch of wall 7.5 m wide and 8.4 m high, and had him climb up.

**Ledges on real walls** (jugs, edges and crimps):

| Place | Ledges per m² | Tallest blank stretch |
|---|---|---|
| Castleton Tower | 0.0 | 8.0 m, all of it |
| Zeus | 1.2 | 3.3 m |
| Moses | 1.3 | 4.3 m |
| Donnelly Canyon | 2.2 | 6.4 m |
| Supercrack Buttress | 2.5 | 2.1 m |
| The Rectory | 2.6 | 2.3 m |
| Sheep Rock | 4.1 | 2.8 m |
| The Titan | 6.5 | 2.9 m |
| The Priest | 10.1 | 1.4 m |
| Owl Rock | 13.9 | 0.9 m |

"Blank stretch" is the tallest gap with no ledge in a strip 1.2 m wide.

**How much there is matters less than how it is spread.** On the practice wall, thinned out evenly, he was never stuck at 3.1 per m²
and was stuck 10% of the time at 2.0. The Titan has 6.5 and he was stuck 70% of the time.

**Time stuck, in 8 s of climbing up, from two starts:**

| Place | Real ledges and side edges only | Thin crimps added in the gaps |
|---|---|---|
| Castleton Tower | 70% | 0% |
| The Titan | 70% | 0% |
| Sheep Rock | 74% | 0% |
| Moses | 62% | 0% |
| Donnelly Canyon | 43% | 0% |
| The Rectory | 40% | 2% |
| Supercrack Buttress | 37% | 0% |
| Zeus | 35% | 0% |
| The Priest | 5% | 0% |
| Owl Rock | 39% | 50% |

Owl Rock was not explained. Check where he starts there first. Smoothing the rock's surface and letting him use slopers did not
fix the other walls.

**Speed:**

- One `holds.js` patch (1.8 by 2.4 m): about 125 ms, 336 ms at the slow end, and up to twice that with four tests running at once. It is a
  worker, so the page does not wait, but the answer comes late.
- `Climb.make()`: 35 to 310 ms. **That is a visible freeze** if it runs when he grabs the wall, so use `climb-ready.js` ("Getting on").
- Each frame: 0.6 ms climbing well, 3 to 15 ms when stuck. The test's own hold lookup was slow, so part of that is the test.

**What the test does not show:** cracks were left out, which matters most at Indian Creek; only one spot at each place was
tried; nobody looked at him; and tower walls with roofs (Echo Tower, Tower of Babel) did not work at all, because the
test kept one depth for each point of the wall.

## How the pieces should connect

```
land.holds(p, dir)  ->  climb-rock.js  ->  Climb.make(guy, wall, start)  ->  body.js "climb"  ->  land.js
rock, holds, cracks     makes the wall     moves him (no change)            state, map place     draws him
```

**Keep `climb.js` ignorant of the map.** Everything about the real rock goes in `climb-rock.js`. Then the practice wall and its tests keep
working, and work on the moves can go on separately.

### 0. The walls themselves (`rock.js`), before the rest

Advice, except where Ric is quoted. The thin crimps in "What was measured" were only a test of what was wrong. They are not the plan.

1. **Look first.** Photographs of the real walls, by kind of rock: Wingate at Indian Creek and Castleton, Entrada in Arches, the Fisher Towers. For
   each: how far apart the cracks are, how long they run, how wide, and what the face between them has. Write it in `RESEARCH.md`. Compare
   with the game's walls from the same distance, and from 5 m, where he will be climbing.
2. **Find out what is missing and what is only not found.** The test left out cracks. Count again with them, and look at the places where
   `holds.js` finds nothing: if an edge is drawn there, mend `holds.js`; if the rock is bare, it is `rock.js`.
3. **Cracks carry the blank walls.** On real Wingate a smooth wall is climbed by its cracks. So give long blank faces long, connected
   cracks of climbable widths, near enough together to reach one from most places, before adding any ledges.
4. **Then ledges and edges where that kind of rock has them:** broken beds, flakes, the lips of partings. Tiny edges last, in short stretches
   between better holds. Never an even scatter, which looks like a climbing gym.
5. **They have to be in the shape or the relief he touches**, so that what is drawn and what `holds.js` finds are the same thing.

Real walls do have blank faces, so "looks real" and "climb anywhere" pull against each other. Where they do, show Ric that wall and ask.
Traversing to a crack counts as climbable; being stuck with nowhere to go does not.

**Care:** another session has been working on `rock.js`; agree who changes it. A number changed in `deep()` moves every ledge. Mend the rule and
never one cliff by hand. Run `tools/check-map.mjs` before and after, and check the frame rate.

### 1. `holds.js`: also return the surface

`find()` already works out how deep the rock is every 2.5 cm (`D`, 72 by 96) and throws it away. Return it, with the smooth
version (`flat0`), as transferred buffers. Without it `climb-rock.js` would have to work the same rock out a second time, and his hands
would not sit on what is drawn.

Crack points also need their depth in the wall (`lip`), which is now deleted before the answer is sent.

### 2. `climb-rock.js` (new): the real rock as a climbing wall

`climb.js` needs this (read from the code):

| The wall gives | Meaning |
|---|---|
| `y(x, z)` | how far out the rock's face is, as if cracks were not there |
| `near(x, z, r)` | holds within `r`: `{ x, y, z, deep, wide, tall, tilt, seed, side }` |
| `crack(x, z)` | nearest crack: `{ c: { x(z), wide(z), deep }, off }`. `c` must be the **same object every time** |
| `angle` | degrees the wall leans; more than 0 is over him |
| `grade` | optional, 0 to 1: sets how hard it is outright |

**Directions.** The climber's wall has X to his left, Z up, and the rock toward -Y. Choose an anchor point `O` on the rock and a
level direction `dir` into it. `holds.js` measures `s` to the **right** as you look at the wall, and `t` going **in**:

- `x = -s`, `z = height - O.height`, `y = -0.36 - t`. The -0.36 is the practice wall's usual face.
- `side = -to`. Worked out from the comments in both files; check it by eye, because the test did not settle it.
- `angle = -slope`. The two files use opposite signs.
- A ledge's `y` is the face behind it plus about half its depth. The practice wall uses `deep * 0.55`.
- His yaw faces `dir`: `dir = [sin yaw, -cos yaw]`, as elsewhere in `body.js`.

**Patches.** Ask for 1.8 by 2.4 m pieces that overlap by about 0.3 m, each centered on the rock its neighbor found, and join them. Drop
a hold within 10 cm of one already there. Keep a ring of them ready round him, and ask for the next ones the way he is going.
At 0.2 to 0.3 m/s there is plenty of time. Forget far ones.

- **A hold he is using must never move or vanish** when a new patch arrives. Keep the first one found.
- Look holds up by square, as `climb-wall.js` does with `cells`. Do not search the whole list.
- Where there is no answer yet, treat the rock as not climbable. He waits; he must not reach into nothing.

**Blank rock.** `climb-rock.js` never makes a hold up: it only passes on what `holds.js` found. Gaps are mended in the rock ("The walls
themselves").

**Cracks.** `holds.js` gives separate crack points; the climber wants one line. Join points that are above each other, have a similar width and move
sideways little. Smooth `x(z)` and `wide(z)`, and keep the object as the crack grows into new patches. `holds.js` gives 0.3 m as the depth of
every thin crack, and its widest kind stops at about a third of a metre, so **chimneys will not be found** without more work.

**Steep walls.** The practice page tilts the whole wall and keeps the climber's own frame flat. Do the same: choose the tilt when he gets on and
turn the frame by it. First version: upright walls and leans up to about 20 degrees, with `angle` 0 and the lean left in `y`.

**Corners and roofs.** One direction can only describe one face. Stop him at the edge at first. Going round a corner needs a new anchor
without making a new climber, because `Climb.make()` is slow and resets him.

### 3. `body.js`: a new `doing`, "climb"

Model it on `sky` and `chute`. `README.md` suggests playing a made move with `guy.at("climb")`. **Ignore that**: it was written before the
live climber, which is better.

- `Body.make()` gets its world as `{ depth, top, brush }`. Pass the wall finder in the same way, so the tests can give it a made-up wall.
- Every frame: `c.step(dt, { x, z, fast })`, then `const s = c.pose()`.
- `s` is in the wall's frame. Turn it into the body's: `H` (places) and `Q` (turns) by the tilt and then `facing()`, then move it so that it is
  measured from `me.origin`. Then set `stood`, `me.skin = guy.lists(s)` and `me.bones = guy.parts(s)`, as `show()` does. The bones
  matter, because the ragdoll starts from them when he falls.
- Set `me.origin` and `me.p` to where his feet would be, about 1 m under his hips. The camera and drawing expect that.
- Set `me.v` from how he really moved, so that letting go starts a proper fall.
- Check everything that reads `me.grounded`, `me.flying` or `me.doing`: the packing, the static line, the rollover, dust, sound and the
  camera. On the wall he is neither grounded nor flying. Space and C in `editor.js` throw the parachute whenever he is not grounded, so
  the wall has to be handled before those lines.

**Getting on.** Near a steep wall he faces, ask for the patches early and build the climber before he touches it. `climb-ready.js` does this: `aim(wall, [x, z])`
when he comes near, `work(2)` every frame, `take([x, z])` when he grabs, and `drop()` when he walks off. If `take` gives nothing he was not ready or
grabbed more than 0.35 m away: aim again there and let him stand a moment, never make one on the spot. It has only been tested on practice walls; time it on
real rock, where making one took up to 310 ms. Then blend from standing into `c.pose()` over about 0.3 s, moving his
hands and feet to their first holds and not through the rock.

**Letting go.** Set `shown = guy.posed(s, facing())` and `me.doing = "air"` with a small push away from the wall. The falling, parachute and ragdoll code
should then take over. Test that he clears the wall, because `inRock()` drops him into the ragdoll when he is too close.

**Scrambling.** A slab, up, down and across, is made: `scramble.js`, described in `PERSON.md`. It needs only the height of the ground, `ground.z(x, y)`. Still to do before it is connected: blocks, the ways down, and the change from walking to it and from it to climbing. `body.js` slides him from about 52 degrees (`SLIDES`), and scrambling goes to 60 on clean rock, so that has to give way there.

**Topping out.** The movement is made: `topout.js`, described in `PERSON.md`. To connect it, `climb-rock.js` has to add two things to the wall, in its own frame:
`top`, the height of the edge, and `over(x, y)`, the height of the ground behind it. Set `top` only where the surface ends above his hands and `floor()` finds
ground he can stand on, level enough and with about 0.7 m of room. Then, each frame on the wall: if `TopOut.ready(c, wall)`, make one with `TopOut.make(guy, wall, c)` and
use its `step(dt)` and `pose()` in place of the climber's, which give the same kind of answer. At `done`, hand over to `walk` with his feet at `feet()`.
It was made for a straight, level edge, so **look at it on real cliff tops first**: they are rounded, sloping and broken, and that is not built. While he goes over he
does not listen to the keys; letting go half way needs deciding.

**Climbing down** to the ground: when a foot is close to ground he can stand on, step off.

### 4. `editor.js`: keys, camera and help

- `go` and `across` are already worked out. On the wall W and S are up and down, and **D must send `x` negative**, because X is his left.
- They must follow the wall and not the camera, or he changes direction when you look round.
- Shift hurries (`fast`). Phones: the stick climbs, and letting go needs a button.
- The camera already backs away from rock. Keep it out behind him and a little to one side, and test it in chimneys.
- Update the help text and the phone buttons with it.

### 5. `land.js`: hands and shoes that give in cracks

`climb-page.js` squeezes whatever is in a crack to its width (`uJam`, `uLean`, `uPart`, from `c.shod()`). The game's shader has nothing like
it, so hands would go through the rock. Copy the rule, but note that the practice page does it in the **wall's** frame, before the tilt. In the game
his points are already turned, so send the wall's directions too. Leave this until cracks go in.

### 6. Loading

- Add to `index.html`, after `person.js` and `hands.js` and before `body.js`: `limits.js`, `climb-load.js`, `climb.js`, `climb-ready.js`, `limbs.js`, `topout.js`, `climb-rock.js`. The practice
  files (`climb-wall.js`, `climb-study.js`, `climb-balance.js`, `climb-page.js`) stay out.
- Raise every `?v=` together. The workers use the same number.
- Draw him once on a wall behind the loading screen (`ready()` in `editor.js`) if the shader changes.

## Order to build it

Each step can be looked at by itself. Show Ric at the steps marked with a star.

0. **★ The walls** ("The walls themselves"). *Done when* Ric says they look real, and no place tested has a blank stretch he cannot climb or go round,
   counting cracks.

1. **The wall, with no game.** `holds.js` returns the surface, and `climb-rock.js` turns it into a wall. Test it in Node on the places above.
   Cracks have to be
   joined up here already, because the walls depend on them. *Done when* he climbs 4 m at all ten places on real holds and cracks only.
2. **★ On a real wall in the game**, put there by a console command. *Done when* fingers and shoes sit on the drawn rock, close up, from several sides.
3. **Keys and camera.**
4. **★ Getting on and letting go**, including falling, the ragdoll and throwing the parachute from the wall.
5. **★ Topping out and stepping off at the bottom.** This is the first version worth playing.
6. **★ Cracks up close**, with the shader change. It may have to come sooner: on many walls a crack is the only way up. Start at Supercrack Buttress and Donnelly Canyon.
7. **Steeper walls, then corners, then roofs and chimneys.**
8. **Extras:** sound and chalk (`c.doing` and `c.now` say what each hand does), then the drop knees, flags and other moves Ric wants to talk about.

## Tests

- New `tools/climb-rock-test.mjs`: the real map in Node. `tools/check-map.mjs` has the map loading (`load()`, `mapOf()`). The scans' heights are in the bottom quarter of
  `textures/{face,broken,ledge,grit}-shape.webp`, which Node cannot read without help. The throwaway test used Python's Pillow.
  Check: time stuck, hands and feet on their holds, nothing in the rock, no jerks, no NaN, the same wall twice, and time per frame.
- `tools/body-test.mjs`: add getting on, letting go, falling, throwing the parachute and topping out, on a made-up wall.
- After any change to `climb.js`, its six: `climb-test`, `crack-test`, `crack-sizes-test`, `climb-study-test`, `climb-load-test` and
  `limits-test.mjs climb crack`, and then `topout-test` and `prepare-test`. After `holds.js`, compare its answers before and after: the holds must not change.
- On Ric's computer, watch for a hitch when he grabs the wall and when new patches arrive.

## Known faults to expect

- About one steep move in five has a hand and foot that lunge, and his shins touch at the start of the 45 degree wall.
- `PERSON.md` lists corners, roofs, tiring, and getting on and off as not built. His clothes do not fold as he climbs.
- `holds.js` copies `land.js`'s rules for the rock's relief. Change both or neither, or his hands will float.
- Loose stones are felt by `land.depth()`, but `holds.js` does not know about them.

## When it is done

Update `README.md` ("Holds", "The person in it"), `PERSON.md` ("For the game"), `AGENTS.md` (it says climbing is not connected) and
`TODO.md`. Then cut this file down to what is still missing, or delete it.
