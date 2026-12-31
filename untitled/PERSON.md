# The person

**Flight update, 2026-12-30:** the main game now uses `flight.js` aerodynamic body segments and a separate suspended-payload response. `FLIGHT.md` is authoritative for current flight controls, physics, evidence and exported-asset status. Blender clips supply poses; they no longer determine freefall velocity. Historical freefall notes below describe animation sources/reference behaviour where they differ.

You play Untitled in third person (`BRIEF.md`), as "a normal 6 ft guy or a 5 8 girl". This is how they are made. Ric chose
MakeHuman on 2026-12-29 ("makehuman i guess"), after asking for "full control over the character animations".

**So far:** the guy, second version: lean and muscular, in olive climbing pants, a T-shirt and black approach shoes, with four
loops that his clothes fold and swing with (walk, run, freefall, a simple climb) and a ragdoll. He is **in the game**
since 2026-12-30, in a lighter version with the walk, run, freefall and his parachute, but not the climb ("The person in it" and "Him, from Blender to here" in `README.md`). The girl is not started; she should use the same skeleton, so
every animation is made once.

**Who he is** (Ric, 2026-12-29): "i want his muscles to be defined. your playing a absolute beast of a man in the game. he can climb base jump
trad climb run for miles like the peak of human fitness". And, of a first try: "lats too big shoulders too wide research human
anatomy to make it look correct". So: strong and lean, but a real person's size. The pose is from a photograph Ric sent, which is
someone else's and not in the repo; the face is not that climber's, and should not become a real person's.

## His clothes

Ric, 2026-12-29: "give him pants and short sleve shirt make sure they are high quality and move like fabric. dont forget shoes as well. black vans
or aproach shoes work well", so that "it could be a climber, hiker, or base jumper". Then: "go look at real pants. use real gear as the mark",
and "make the fabrick thicker a bit". Of the first set: "clothes do not fit well in my opinioon. you didnt spoend enough time on the clothes
themsleves on the details". That set was his own skin puffed out with the details painted on, and it clung like a leotard. This is the second.

| Piece | The real thing it is measured against | Ours |
|---|---|---|
| Olive climbing pants | Rupe Pirenei, size M: hem 39 cm round. La Sportiva Roots' photographs: curved patch pocket, slanting knee seam, gusset, taper | hem 38.8, calf 46, knee 51, thigh 70 cm round |
| Slate T-shirt | a men's medium is 20 to 21 in across and 28 to 29 long; his chest is 102 cm round | 21 in across (106 cm round), 72 cm long |
| Black approach shoes | 29 mm under the heel, 21 under the ball (La Sportiva TX4 Evo), laced to the toe, rubber rand | 24 mm all through |

- **Cut** (`tools/tailor.py`): the shirt is a flat front and a flat back sewn at the edges, as a real one is. The pants are an even net over a tailored
  form, cut 3 cm long so they break over the shoe.
- **Hung** (also `tailor.py`): Blender's cloth simulation drops them on to him and walks him in them. The pants rest on his shoes and the shirt rests on
  the pants. Hems and waistband are stiffer because they are double.
- **Sewn** (`tools/sewing.py`): waistband, belt loops, fly, pockets, felled seams, knee darts, ribbed collar and about 6,600 stitches are real geometry,
  written as places on the pattern, so they fold with the cloth.
- **Colored** (`tools/fabric.py`): fading, chalk where he wipes his hands, red dust on cuffs and knees, puckers beside the seams.
- No maker's marks, and no downloaded garment: the free ones were too crude.
- **It is heavy, and on a walk it does not swing.** Ric, 2026-12-30: "fabric is heavier then that", then "it really shouldnt be swinging thats the
  problem for walking it kinda stays still just moves with the body". `settle()` in `tailor.py` measures the simulated cloth from the body under it
  and keeps the hang and the folds at the joints, but only a share of the rest: `swing` in `person.py`, .12 for the walk, .25 running, .6 climbing. Only
  the freefall is left alone, because the wind really does shake it.
- With his arms up the simulation let the sleeves slide to his shoulders, and the T-shirt looked like a vest. `sleeves()` in `tailor.py` lets them down again (the
  freefall and the climb use it). Set `CLOTH=<cloth.npz>` to rebuild a move from cloth already simulated: four minutes, not twelve.
- Measure him before sizing anything. At 100 cm round the shirt was smaller than he is, and its sleeves rode up in a crumple.
- Every new movement needs its own simulation: ten minutes or more for loops this long.
- The shirt does not touch the pants themselves but a smooth line drawn round them at each height (`wrapped()`), worked out as if his hips were
  upright, so it still holds when he lies on the wind or lifts a knee. Touching the real folds left dents above the hem.
- For the freefall the air blows up at him (`WIND` in `person.py`), which presses the clothes to his front and shakes them behind. Their weight
  is taken off: at full speed the air carries him, and with weight on, his pants slid down his raised shins to the knee.
- **The game cannot run this as it is.** It has about 260,000 points and a full copy of them for every frame. The game needs a light version: the folds baked on
  to a coarse garment, and the sewing baked into its bump map. That is not started.

## Walking and running, from real people

Since 2026-12-30 the walk and the run in the game are recordings of real people, not curves. Ric: "the animations and walking and everything lok like a 2005 game", then "yes do it" to using recordings.

- **Where they are from:** Carnegie Mellon's motion capture library, mocap.cs.cmu.edu. Their site was down that day, so with Ric's yes 12 files came from a public copy, github.com/una-dinosauria/cmu-mocap,
  which Bruce Hahne converted in 2010. Its `READMEFIRST.txt` quotes Carnegie Mellon: "This data is free for use in research and commercial projects worldwide." They ask for a credit, which is on the page: keep it there.
  The files are on Ric's PC in the `Blender\guy\mocap\` folder, not in the project.
- **`tools/mocap.py`** fits them to him and puts them in `person/moves.bin`; its top says how. The walk is `35_01` (3.03 m a loop, 1.35 m/s), and the run was `09_01` (5.81 m, 3.83 m/s) until 2026-12-31. That runner carries one arm much higher,
  so his two sides are made mostly alike (`EVEN`). `143_01` is a sprint, if one is wanted. To try another: `walk=07_01` or `run=143_01` after the output's name.
- **The push-off was being cut short, and is not now** (2026-12-31). `ground()` lifted his foot early whenever his leg came up short: down for 22% of a stride where the runner's was down for 30%. Running, his heel now peels up and the shoe rolls over its toes instead (`PEEL`), 29%. `node tools/run-look.mjs [speed] [moves.bin]` prints the clip beside what the game shows after `feet.js`.
- **The run is a real runner's, made for a five minute mile** (Ric, 2026-12-31: "I'd use real motion as the starting point", "push it closer to a 5 min mile"). P006 of the University of Bath's fifty runners: a man of 23, 180.6 cm, on a treadmill, 70 markers at 250 a second (Carter and others, 2024, doi.org/10.15125/BATH-01341, CC BY 4.0: the credit on the page has to stay). `tools/runner.py` reads him.
  - **Recorded:** 3.83, 4.25 and 4.68 m/s (5:44 a mile), the fastest anybody in that set ran. **Not recorded:** the last of it, 4.68 to 5.36. It is what he himself changed as he sped up, over 14 loops at three speeds, carried on (`faster()`); no joint is moved more than 11 degrees by it. **Also not recorded: his head**, which had no markers. It is kept nearly level.
  - 7.25 m a loop, 178 steps a minute, a foot down for 25% of a stride, knee 25 degrees as he lands, 49 with his weight on it, 15 as he leaves. His two sides are not evened up, and his lean is his own.
  - The files are the first 3 MB of three trials and the standing one, in `Blender\guy\mocap\bath\parts\` on Ric's PC (a trial unpacks from the front, and that is 7.7 s of it). The old run is `run=09_01` after the output's name.
  - `RUN` in `body.js` and `PACE` in `mocap.py` are the same number: change both, and remake.
  - On his toes the ball of his foot goes on while the tip stays, so `body-test.mjs` watches whichever part of the shoe moves least. `feet.js` minds the sides of his shoes too (`HALF`): leaning into a turn at this speed they went into the ground.
- `togame.py` keeps them when it remakes `moves.bin` (since 2026-12-30; before, this had to be run again each time). `body-test.mjs` says so if the hand-made ones are ever back.
- How far a loop goes, its speed and how long a foot is down travel inside `moves.bin` (`gait`), and `person.js` and `feet.js` read them there, so they can't disagree. The numbers in `person.js` are for the hand-made moves.
- A recording's feet slide, so his are put right after: heel, flat, then rolling off the ball, held to a millimetre.
- **Setting off and stopping** are not played from recordings, because the game has to answer the keys at any moment. They were measured (`104_53`, `143_03`, `143_02`, `16_57`, `16_33`): setting off, the back tips 20 to 28 degrees and
  the hips sink about 5 cm more than in a steady run; stopping hard, people sit back nearly upright and drop about 6 cm into the knees. His springs (`body_` in `body.js`) are set to that.
- His hands and fingers are still the hand-made ones: the recordings have none worth using.

## The hand-made walk

In Blender, and in the game only until `mocap.py` has been run.


Made 2026-12-29 and loosened 2026-12-30, not from motion capture but from the standard clinical curves for thigh, knee and foot angle through a stride (written in from
general knowledge of them, not copied from one published table). `tools/gait.py` is the walk as plain numbers and prints its own checks;
`stride()` in `tools/person.py` puts it on him. Run with `walk`, or `walk film` for every frame.

- **Not a robot.** Ric, 2026-12-30, of the first version: "te walking animation he looks like a robot lol". Every joint had been one even wave, with left the
  mirror of right. `loose()` in `gait.py` is the cure: each joint further from the hips moves a little later, his shoulders give as a foot lands,
  the hand trails the arm, the head looks about slightly, his two sides differ, and the loop is two strides that are not the same.
- 1.40 m/s, 1.46 m a stride (two steps), two strides in 64 frames, loops exactly. He walks on the spot: **the game must move him 2.92 m per loop**, so play it by
  distance covered, not by the clock, or his feet will slide.
- A foot on the ground is pinned: heel, flat, ball, toe tip. The hips ride over it, and their height is solved so the knee follows the curve.
- **Feet.** Ric, 2026-12-30: "pay attention to his feet on all of those". They had pushed off like planks. Now the heel peels up while the toes stay flat, the shoe bends
  at the ball, and the toe tips up (`TIP`) and leaves last. In the air a foot hangs a little on its outer edge.
- **Look at the feet close up, from the side, at push-off,** in every move. From across the room a plank passes for a foot.
- Checked on the real shoe mesh: at most 3 mm of slide a frame, and never into the ground. The checkered ground in the pictures is there to show slides.
- The action is called `walk`, in `walk.blend`.

## Running, falling, climbing

Ric, 2026-12-29: "you will also need a freefalling like skydive animation and a simple climbing animation for now and ragdoll."
Each is a function that stands him as he is at any moment of the loop (`MOVES` in `tools/person.py`), so its length and speed are numbers to change.
Run the script with `run`, `fall` or `climbing`; add `film` for every frame. (`climb` is the old unapproved still pose.)

- **Run** (`tools/running.py`, the walk's method with a runner's curves): 4.5 m/s, 3.3 m a stride, two strides in 44 frames, 164 steps a minute, both feet
  off the ground for nearly half the time. **The game must move him 6.6 m per loop.** A planted shoe slides at most 3 mm a frame.
  Third version. Ric, 2026-12-30, of the first: "more focus on the hands in therunning animation i think he kina has bad running form lol" (it landed out in front on its
  heel, hands flung forward). Of the second: "something is wrong with the running too". That one was a fast walk: knees low, feet skimming, back upright, the front foot
  hanging there waiting to land. **What makes it a run:** the heel folds up under him, the knee drives through high, the foot is already swinging back as it lands, he leans from
  the ankles, and he really leaves the ground. Elbows stay bent and drive back; hands go between hip and lower chest and never past the middle of him.
- **Freefall** (`fall()` in `tools/moves.py`): the box position skydivers are taught, belly to earth, hips lowest, chin up, arms and shins out in the wind.
  72 frames. The hands and feet each correct in their own time, so it never looks like a statue being shaken.
  Each foot is aimed from its own shin: sole to the sky, toes trailing back, about 38 degrees of point. Ric, 2026-12-30: "i think his feet are sideways on the skydive".
  They were: the sole had been given nearly the same direction as the toes, so nothing said which way the foot was rolled. Check a foot from behind and above, not only the side.
  His hands lie flat on the wind: palms down, wrists bent back a little, fingers long and barely curled, thumbs out level. Ric, 2026-12-30: "fix the hands in the freefall"; they had hung
  off his wrists like claws.
- **Moving in the air** (`HELD` and `skydive()` in `body.js`; worked out live, not recorded). Ric, 2026-12-30: "look into how people move their bodies to move in the air." What was read: a turn is one arm pressed down a few inches,
  a small one because a big one spins you, stopped by going back past level; legs straight goes forward, arms out in front with the heels up goes back; tracking is legs straight, arms swept back by the sides, the arch let out, about 40 m/s down
  and at best nearly as far ahead (Wikipedia, "Tracking (skydiving)"; Skydive Monroe and Skydive Carolina's pages on body control); in a model of a skydiver (Clarke and Gutman, arXiv 2202.10233) pitch is hardly damped, so people rock. The
  papers' joint angles were not found, so how far each joint goes is judged by eye. `track` and `slow` are made from the box position by aiming his limbs; head down and on his back are the openings' own first poses, so a throw from them starts
  where he is. Between head down and his back he goes by way of upright, or the shortest turn flips over halfway and he flicks.
- **Rolling** (`HELD.punch`, `side`, `over` and `ROLL` in `body.js`; Ric, 2026-12-30: "Rolls are like straightening your arm", then "look at pictures of people doing it. Find anything that teaches people how to do it"). The pose goes by how far round he is, not by time:
  the arm on that side is driven down and across his chest, the other lifted and that knee dropped across (48 degrees); narrow, side on (92); on his back the wind lifts his arms and legs up and wide, and he slows (180); then he changes arms and the other one brings him round (262); and he opens into his arch. A whole one takes about 2 seconds, as in the films.
  From: the USPA manual ([Category E](https://www.uspa.org/skydiveschool/e): narrow, punch one arm across the chest, scissor arms and legs), [Skydive Fundamentals](https://www.skydivefundamentals.com/cat-e) (switch arms halfway), the [IBA](https://tunnelflight.com/skills/back-flying/belly-to-back-barrel-roll) (the knee on that side crosses first), and, frame by frame, the IBA's ["Full Barrel Roll"](https://www.youtube.com/watch?v=RzErf8BcMaU) and [a student's first rolls in freefall](https://www.youtube.com/watch?v=9IBRiLy7TBs). The angles are read off by eye.
  Elbows (Ric, 2026-12-30: "He isn't bending his elbow for the spins"): bent all through a roll and a turn, never a straight arm in the middle of either.
- **Turning flat, and his hands in the air** (`HELD.turn`, `handed()` and `AIR` in `body.js`; Ric, 2026-12-30: "something weird for the hands go look at real videoes again and go frame by frame ... also look at pros not beginers"). They were spread like a starfish, cocked back at the wrist, and palm to the camera, because aiming an arm says nothing of which way it is rolled.
  Coaches and tunnel instructors all hold them alike: fingers together and a little curved, thumb beside them, the hand straight on from the forearm, palm on the wind. `handed()` makes the elbow a hinge, turns the palm only as far as a forearm goes, and shares that turn between forearm and wrist (there are no twisting bones: more than half in either pinches the skin). `hands.js` works out the fingers.
  A turn is the coaches' too: elbows out level, forearms folded in front of his face, one hand up by his head, the other down, and **he turns toward the high hand**. The student's way, which it replaced, banks the arms and turns toward the low one.
  From, frame by frame: Rhythm Skydiving's ["Arm Turns"](https://www.youtube.com/watch?v=_kIDy8bVlEg), AXIS Flight School's ["Advanced Belly Neutral Position"](https://www.youtube.com/watch?v=aq1oUZVgeYA), and the IBA's rolls ([full](https://www.youtube.com/watch?v=RzErf8BcMaU), [belly to back](https://www.youtube.com/watch?v=qXftXn6KMq8)). The high hand is also in the [USPA's article](https://uspa.org/about-uspa/uspa-news/sit-fly-turns-arm-mechanics). Angles by eye.
- **Tucked** (`HELD.tuck` in `body.js`; Ric, 2026-12-30, asked for tucks, flips and spins): back rounded, chin in, knees to his chest, heels under him, fists on his shins. How much faster he turns tucked (3 times end over end, 1.6 about his length) is judged,
  not measured on him.
- **Clothes in the wind** (`tools/ripple.py`). Ric, 2026-12-30: "make the clothes ripple in the wind based on how fast the wind is." One rule for every speed, in metres a second of air
  past him: `size()` is how far the cloth moves (by the square of the speed, then levelling off) and `beat()` how fast the ripples run. Nothing at a walk, a shiver at 15, hard flapping at 55,
  which is a skydiver at full speed. Cloth pressed on to him stays put; the lee side and the hems go most. In less wind the simulation's own shaking is calmed too. Set `AIR=<m/s>` to build the
  freefall at another speed. **The game should work the same sum out live** from how fast the air is going past him, whether he is falling, running or in a gust.
- **Folds travel in the wind** (`travel()` in `tools/ripple.py`). Ric, 2026-12-30: "ripples are good bit thw wrinkles are to stagnant." The simulation keeps one set of folds, so a ripple on top only pushed the
  same creases in and out. Now they are lifted off the cloth and slid along it: each swells, runs 13 cm toward the hem and flattens while the next swells elsewhere, faster in more wind. It prints how alike
  the folds are a third of a loop apart: 0.91 and 0.96 as simulated, 0.16 and 0.22 now (1 is frozen).
- **Climb** (`climb()` in `tools/moves.py`): up a plain upright wall as if it were a ladder, 36 frames (1.2 s), a step with each side. **The game must move him up .92 m per loop**, .77 m/s, at a steady
  speed: the surge is already in his hips. Fifth version. The first "looks like a spyder"; the second was "so straight up"; the third swung slowly like a boulderer; the fourth was a 2.3 m/s sprint after
  Ric asked for Olympic speed climbing and ladders. Then, 2026-12-30: "the climb needs to be slowed down hes legs need to propel him a but more like he is does a super strict latter. like look at the
  legend of zelda game for the climbing a bit". **What Link does** (Tears of the Kingdom footage, frame by frame, looked at and not copied): about a second a loop; opposite hand and foot together; and he
  goes up in surges, a push and then a beat. So `push()` puts 80% of the climbing in the pushes (`DRIVE`), and each leg goes from 118 degrees of bend in the knee to 25 while the other knee and the far
  hand go up. The trailing foot must let go **before** the next push, or it is that foot's leaving that straightens the leg and not the push. Hips square, each hand and foot in its own straight line,
  knees up the wall and not out to the sides: that is what made it a spider. It does not know where real holds are: the live climb below does.
- **Clothes on fast legs** (`slow` and `taut()` in `tools/tailor.py`). In the sprint his feet went 6 m/s and his legs came straight out through his pants, so `slow=3` hangs the cloth on him moving three
  times slower and plays it at full speed; nothing uses it now, but a sprint would. Cloth bunched behind a bent knee also stayed as a bubble when the leg straightened: `taut` draws it in.
- **The shirt rides up on the climb** (`hem()` in `tools/tailor.py`): 17 cm on average as simulated, which left an empty gap at his waist, since the skin under his clothes is left out. It is brought back to
  just below the belt, a little higher in front so a raised thigh does not come through it. All the way back down looked like a tunic.
- **Watch footage of the real thing before making a move,** not after Ric says it looks wrong.

**Hands and arms.** Ric, 2026-12-30: "why are his arms out like that lol phocus on hands and arms too lol". Fingers all bent alike and spread apart look like
a claw. A resting hand curls more toward the little finger, with the fingers together (`RELAXED`, and `fan` and `close` in `hand()`). On the wall the
wrist is straight above a hanging forearm and the fingers hook at the middle joint. Look at hands up close before calling any move done.

## Climbing, worked out live

Ric, 2026-12-30: "generate a procedural animation using spring physics/sine waves to do climbing animations. would this work better?" Then: "Build it". `climb.js` plays nothing back: it picks real holds,
moves his hands and feet to them, and works out the rest. **Try it:** open `climb.html`, a practice wall with uneven holds (W A S D, Shift to hurry; a stick on a phone). Nothing links to it. Ric: "okay thats pretty good." It has five cracks, from his left: fingers, one that widens from fingers to fists, hands, offwidth, chimney.

- **What is designed and what is worked out.** The timing is the climb above, on purpose: opposite hand and foot together, 80% of the rise in the push (`DRIVE`), a beat, the next pair. Springs alone
  give a body that wobbles, not one that climbs. Springs carry his hips, lean, twist, sway, knees and head, so they lag and settle; a shoe on bare rock sometimes slips a little.
- **A step is about .46 m up in .6 s** (.77 m/s), .40 s hurrying, .27 m sideways. `pick()` finds the holds near where each hand and foot would like to go. If a pair would pull him two ways, it tries
  others, then smaller steps, then one hand or foot at a time. Feet may stand on bare rock when there is no ledge; hands may not. With nowhere to go he hangs, and `stuck` is true.
- **For the game:** `const c = Climb.make(guy, wall, [x, z])`, then every frame `c.step(seconds, { x, z, fast })` (x to his left, z up, each -1 to 1) and `c.pose()`, which goes to `guy.lists()`. The wall is
  `{ y(x, z), near(x, z, r) }` in metres: how far out the rock is, and the holds within r, each `{ x, y, z }`, the point on top that his fingers go to. Z is up and the rock is toward -Y, so turn him to face
  the real wall. `c.now` says which hand and foot are moving, for sound and dust. About half a millisecond a frame. `climb-wall.js` and `climb-page.js` are only the practice wall.
- **Learned the hard way.** Elbows and knees need their bend direction worked out from the body each frame, not a fixed point, or they flip. He goes up on to his toes at the end of a push: without it a foot
  leaves its hold. A long reach pulls his hips in to the rock. The point his arm aims for is his real shoulder in that pose, so what is still short moves his body and not his hand off the hold.
- `tools/climb-test.mjs` climbs up, down, sideways, hurrying and changing his mind, and from a dozen places: hands and feet within 2 cm of their holds, nothing deep in the rock, no jerks, deep and long knees. One of the dozen starts still leaves a hand 3.6 cm short for a moment; the test allows one.
- **Not in it yet:** topping out, corners and roofs, getting on and off the wall, tiring. His clothes bend with him but do not fold.

### Cracks and sidepulls

Ric, 2026-12-30, of the climb above: "okay thats pretty good. can you now look at crack climbing. look at the hands arms and body positioning and how tehy grab sidepulls and stuff? make it so when you get close to a crack then you pull yourself into the crack and do finger crachs, handcracks, offwidth, and chimneys". 

What was looked at: VDiff's crack climbing guide (vdiffclimbing.com/crack-climbing), and footage, not copied: Wild Country's Crack School 2 and 4, Supercrack from the climber's own view, and a chimney (YouTube y4CzwDebyI8, -XvR4PkzMPA, KIjetqQPMnk, vpYJp_5HZvo).

| Crack | Hands and arms | Feet and body |
|---|---|---|
| Fingers, under 3.4 cm | in to the knuckles, thumb down, elbow dropped to twist them tight | only the toes of the shoe go in, turned on edge |
| Hands, to 8.6 cm | in to the wrist, thumb up and tucked into the palm, arms long, one over the other | foot in sideways with the knee dropped out, then rolled up to lock |
| Fists, to 13 cm | knuckles across the crack | the same |
| Offwidth, to 38 cm | inside arm straight across as a bar, outside hand pulling on the edge | side-on with one leg in; the outside foot heel to one wall and toe to the other. Inches at a time |
| Chimney, to 1.15 m | palms pushing down on the wall behind him, one in front where it is tight | back on one wall, one foot in front and one under him, taking turns |
| Sidepull (an upright edge) | fingers behind it, thumb up | hips lean away from it |

- **Getting in and out.** Within about half a metre of a crack, and not on his way past, he goes in by himself (`seek()`). Up and down climb it. Holding sideways for about a second takes him out. A chimney he enters
  by its mouth, a hand and a foot on each side, and then he turns in. The one he just left does not pull him back until he has gone away from it.
- **How it is done.** A place for a hand or foot carries `how`: which way the hand or shoe is turned, how shut the fingers are, where the elbow or knee goes, and where it wants his hips and which way he should face. **His body goes where his four limbs
  say between them,** so he goes from face to crack a limb at a time and there is no switch from one animation to another.
- **For the game:** the wall also gives `crack(x, z)`, the nearest one as `{ c, off }`: `c` is `{ x(z), wide(z), deep }` and must be the same object every time, and `off` is metres from its edge (less than 0 inside). `y(x, z)` keeps giving the face as if there
  were no crack. A hold with `side` 1 or -1 is an upright edge. A wall without `crack` climbs as before. `c.doing` says what each hand and foot is doing ("hand", "arm bar", "palm behind"), for sound and for chalk. `holds.js` already
  measures the rock's cracks.
- **Learned the hard way.** Hands that go straight from one jam to the next pass through his own shoulder, and the elbow flips: they go round it (`around()`), and neither the elbow (`steady()`) nor the arm (`aimed()`) may swing faster than
  an arm can. Elbows held out to the side in a hand crack looked like a chicken; they hang.
- `tools/crack-test.mjs` puts him beside every crack at a dozen heights and from both sides: in, up, down and out, the right technique for the width, holds kept, nothing sudden. His hips, head and shins are checked against the rock in the two wide ones only; **forearms and shins do brush through a crack's edge as he goes in and out.**
- **Second version.** Ric, 2026-12-30, of the first: "there is lots of issues with these pay close attentions to his hands and feet." Measured against the footage: wrists bent up to 104 degrees, elbows never past 125, shoes half
  inside the rock beside the crack. Now he hangs back off long arms (elbows open to about 160) in shorter steps, hands point up into the crack in line with the forearm, soles are flat to the crack's side, he leans out of the offwidth off a longer
  arm bar, and his palms are flat in the chimney. `tools/crack-test.mjs` checks wrists and elbows, and that his fingertips are in the crack.
- **Third version: his fingers.** Ric, 2026-12-30: "Put more look into the actual fingers and hands and the feet. The point is making it looking realistic". Looked at with the rock hidden, the fingers in the finger crack were not in it at all, the
  hand jam was flat, and the fist was a claw: one number shut every finger by the same amount. `hands.js` gives each knuckle its own angle and says where the thumb's three bones point: `crimp` on a small ledge and `jug` on a deep one, `hook` round an
  upright edge, `slot`, `cup`, `fist` and `flat`. The middle joints are what [motion capture of climbers](https://pmc.ncbi.nlm.nih.gov/articles/PMC11048272/) measured. A hand jam is worked out from the crack's width (`cup()` in `climb.js`):
  knuckles on one wall, fingertips on the other, and the thumb across the palm, [which is what makes it wide](https://www.vdiffclimbing.com/crack-climbing/). Fingers leave and arrive one after another, go into a crack flat, and swell once in. Two ledges never get
  quite the same hand. The wrist aims for the shape the hand will have on the hold, not the one it has, or opening his fingers throws his arm back.
- **Feet.** In a chimney the shoe folds at the ball: the front of it flat on the wall, the heel off it. On the practice wall the ledges' tops are now where his soles are (they were up to a centimetre lower). `practice.cam.bare = true` hides the rock.
  He has not seen this version yet.
- Skin under his clothes is painted as if 4.5 cm further off (`uUnder`, in `land.js` and `climb-page.js`), so it does not show through a stretched shirt (Ric said yes to fixing both, 2026-12-30). Four seams inside his thighs hung loose between his legs: `unhung()` in `tools/togame.py` leaves them out of `guy.bin`, so a rebuild does too.
- His pants were two halves that only lay side by side, and a tuck pulled them 15 cm apart at the seat (fixed 2026-12-30). `sewn()` in `tools/togame.py` closes the middle seam and most of the inside legs, and evens out how the seat follows his bones (`SEAT`).
- **Not in it yet:** laybacks, two hands stacked in an offwidth, roof cracks, corners.

## Ragdoll

`ragdoll.js`, for the game, with no graphics in it. Fifteen solid parts with a real man's share of weight in each, joined with limits: elbows and knees
only bend one way, his back goes further forward than backward. The top of the file says how it works and how to call it.

- **He fights the fall.** Ric, 2026-12-30, of a limp one: "when people fall they dont do full ragdoll tho right?" and "Add the muscles". While awake, each
  joint pulls toward a pose for the moment (`POSES`, chosen in `think()`), no harder than a strong man could: arms wide and wheeling in the air, legs
  down as the ground comes, a squat to take the landing, hands out if he is going on to his face, hands behind him and chin in if on to his back; then tucked if he is really turning over, or let lie if he is only sliding (README, "How he goes down").
  Each pose aims the forearms as well as the upper arms: with only the upper arms, the elbows folded forward and he fell like a zombie.
- **Hits count.** `awake` runs from 1 to 0. A hard knock to the chest weakens him, one to the head puts him out, and at 0 he is limp. The game can
  read `awake` for injury, `doing` for what he is trying, and `fist` for how closed to draw his fingers.
- Over six 3 m falls he lands feet first every time, and his head takes about a third of the knock it does limp; 20 m puts him out every time. One push is
  not honest physics: `RIGHTING`, a little help to stay head up, because the arms alone were not enough.
- `Ragdoll.make().start(pose, speed, spin, awake)` takes over from any animation as he is moving; `step(dt, touch)` once a frame; `bones()` gives back where
  every bone went. `touch(x, y, z, r)` is the only thing it asks of the world, and `deep()` in `rock.js` should be able to answer it.
- `node untitled/tools/ragdoll-test.mjs` drops him 4 m, off a ledge, down a slope, for 25 s of free fall (he settles at 55 m/s, as skydivers do) and into
  the ground at 40 m/s: joints stay together and within limits, and he comes to rest. It costs 1 to 3 ms a frame here.
- An animation can shrug his shoulder further than the ragdoll's joints go. `start()` puts that right before he moves; without it, it came out as speed.
- **It can break bones, and does not yet** (README.md, "Broken bones are begun"): `breaks` switches it on. `broken` is what is broken and `broke` what went this frame; `start()` takes what was broken already.
- Not done: getting back up, and his clothes, which need the game's light version to follow him (`follow()` in `tailor.py` says how each bit of cloth goes with his bones).

## How far his joints go

Ric, 2026-12-30: "would it be a good idea to do % for each knuckle and limb and hips for how far they are allowed to move. that way when we do animations they cant do anything completely unrealistic?"

- `limits.js` has the table: every joint from his neck to his toes and each knuckle, in degrees, with what is usual and what he can never pass. Its top says which numbers are clinical and which are judged. `share()` gives the %.
- `node untitled/tools/limits-test.mjs` runs him through everything as the game shows him (`canopy`, `climb` or another name after it runs one part; `--all` lists all that is over) and names the joint, the move and the moment. **Run it after any change to how he moves.**
- It only checks: nothing in the game holds a move back yet, but for the ragdoll, which has its own limits.
- **What was over when it was written is in `KNOWN`, to be mended, not allowed.** Numbers there only go down. Walking, running and all nine hand shapes were in range. The worst:
  - uphill, his ankle bends 20 degrees too far;
  - a knee "sideways" in a tucked flip (and, until 2026-12-31, elbows and knees in climbing) is mostly the upper arm or thigh rolled wrongly in its socket: the limb points where it should, and the skin is wrung.
- **Mended 2026-12-31** (Ric: "Fix the backwards and wrists"): his right fingers bent 97 degrees backward as he took the pilot chute's handle, and his wrists 57 too far as he pulled the toggles. Why, and where the mend is: `RIG.md`, "His fingers and wrists in the openings".
- **His elbows, mended 2026-12-31** (Ric: "fix the elbows too"): in the skydive, the openings and under his canopy they were wrung 40 to 70 degrees sideways, and read as folded flat. His arms were aimed there but never rolled in the shoulder. `elbow()` in
  `body.js` rolls each upper arm until the elbow bends as a hinge does, with his hand and forearm left where they are, and no faster than a shoulder goes: as an arm passes through straight the hinge changes ends at once, and his sleeve span. Climbing was mended apart ("The core moves, reworked").
- A pose with every joint in range can still be wrong, and nothing here sees an arm go through his chest.

## Posing him on rock

**The climbing pose is not approved.** Ric, 2026-12-29, after the hip was sunk: "that pose is so wrong lol but whatever we are gonna focus on
walking now." Do not build climbing animations on it. What was learned on the way:

The first climbing pose looked "awkward" (Ric's word, 2026-12-29): he was placed against the wall, not hanging off it. What helped, though not enough
(`climb()` in `tools/person.py`):

- **Hips first.** They turn in to the wall, and the chest twists back out of it. That twist is what lets a foot come up beside the hand.
- **Then hang him:** move the whole body until the holding arm is stretched straight, with the shoulder pulled up toward the ear.
- **Place hands and feet by their tips,** and work back to the wrist and ankle. The two feet never do the same thing.
- **Sink the hip on the side of the high foot.** Ric, 2026-12-29: "you need to sink the right hip is the issue." It was hitched up, 54 cm below the
  hand; it is 72 cm below now, level with the other one, so he sits into that leg and the knee falls below his arm.
- **Distances, not outlines.** Ric: "distances are very important." A pose matched to a photo from one angle had the knee 10 cm off the rock and
  the foot 60 cm along the wall. `distances()` logs every joint's distance off the rock and from the hand; look from above, in front and outside
  too. `shoe_gap()` presses the shoes on to the rock, and `fingers()` bends each finger until it touches.
- A free hand follows the line of the forearm. The thumb lies along the first finger (`tuck()`).
- Compare with a photograph of a real climber from the same angle before calling it done.

## His proportions

Measured, not judged by eye. The climbers are the international men in Draga et al. 2025 (speed climbers, PMC12611891; boulderers, PMC12198683),
scaled up to 6 ft. The girths in `SHAPE` in `tools/person.py` were solved to match. In cm:

| | First try | Now | Climbers at 6 ft |
|---|---|---|---|
| Chest | 99.3 | 94.0 | 90 to 97, breathing out and in |
| Waist | 73.5 | 79.0 | 79 to 80 |
| Neck | 42.4 | 38.5 | 38 |
| Upper arm, relaxed | 31.4 | 32.6 | 31 to 33 |
| Forearm | 27.0 | 29.9 | 30 |
| Thigh | 54.9 | 55.8 | 52 to 56 |
| Calf | 41.0 | 38.0 | 36 to 38 |
| Across the shoulders, arms down | 59.2 | 53.6 | not measured in those studies |

Before making anything on him bigger, look at this table.

## Making him

`tools/person.py` builds him from nothing each time, so change the script, not the Blender file. How to run it is at its top.
It needs Blender (5.3.1 here, from the Microsoft Store) and MPFB 2.0.18, the MakeHuman add-on
(github.com/makehumancommunity/mpfb2). On Ric's PC the add-on, its parts and `guy.blend` are in his `Blender\` folder, not in the repo.

- **Every part is CC0**: free to use, no credit needed. Some MakeHuman packs are CC-BY; do not use one without putting its credit on the page.
- The skeleton is MPFB's `game_engine` one: 53 bones, all the fingers, no face bones.
- **Muscles are mostly a surface map** (`muscle.png`, from the CC0 skin `mindfront_aksel_skin`), so they cost the game no triangles. That skin's
  face is an old man's, so the map is faded out above the neck.
- His clothes and shoes are made here, not MakeHuman's (`tools/clothes.py`, `tools/shoes.py`).
- `reach()` puts a hand or foot on an exact point and works out the elbow or knee. The game needs the same sum for climbing.
- MakeHuman's mesh points are an average person; his shape is in sliders on top. Use `shape()` to ask where his skin is.
- Only one Blender should draw pictures at a time: two at once take four times as long. Two or three simulating is fine, since that is the processor.
- No climbing harness or rope: Ric has not asked for them. His parachute rig is in `RIG.md` (2026-12-30).

## Still to do

1. Ric looks at him. Known weak spots: the hair is a cap close up, and the face has no bones (his parted lips are one of MakeHuman's shape sliders).
   How the baked cloth gets into the game is not settled (above): there his clothes bend with his bones and ripple in the wind, worked out live, but have none of the simulated folds.
2. Stand, and starting, stopping, turning, jumping, landing and getting up: the game makes do with joints bent by hand (`pose()` in `body.js`) and feet that step for themselves (`feet.js`). Springs make his arms and body follow through (`air.js`, 2026-12-30, after Ric: "the animations and walking and everything lok like a 2005 game"). The walk and run are now recorded from real people; a jump, a landing and getting up are what is left. Ric has not passed the walk, run, freefall or climb yet.
3. Climbing into the game: another session is on it (Ric, 2026-12-30). `climb.js` is ready for it; it needs the game's rock and `holds.js` turned into the `wall` above, its cracks too. `deep()` in `rock.js` knows where the rock is.
   Everything else he does is in.
