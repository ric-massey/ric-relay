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
- **Upright, and flips opened out** (`HELD.stands` and `loops` in `skydive()`, 2027-01-01): falling on his feet he is long, arms wide and a little up. In a front flip he bends at the waist with his head toward his knees; in a backflip his knees come up as if sitting and his head goes back. Both from the USPA's words ([Category E](https://www.uspa.org/skydiveschool/e)). No film or photograph was looked at, so the angles are judged.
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

**Pace, steps and joints were reworked on 2026-12-31: "The core moves, reworked" below.**

- **What is designed and what is worked out.** The timing is the climb above, on purpose: opposite hand and foot together, 80% of the rise in the push (`DRIVE`), a beat, the next pair. Springs alone
  give a body that wobbles, not one that climbs. Springs carry his hips, lean, twist, sway, knees and head, so they lag and settle; a shoe on bare rock sometimes slips a little.
- `pick()` finds the holds near where each hand and foot would like to go. If a pair would pull him two ways, it tries
  others, then smaller steps, then one hand or foot at a time. Feet may stand on bare rock when there is no ledge; hands may not. With nowhere to go he hangs, and `stuck` is true.
- **For the game:** `const c = Climb.make(guy, wall, [x, z])`, then every frame `c.step(seconds, { x, z, fast })` (x to his left, z up, each -1 to 1) and `c.pose()`, which goes to `guy.lists()`. The wall is
  `{ y(x, z), near(x, z, r) }` in metres: how far out the rock is, and the holds within r, each `{ x, y, z }`, the point on top that his fingers go to. Z is up and the rock is toward -Y, so turn him to face
  the real wall. `c.now` says which hand and foot are moving, for sound and dust. About half a millisecond a frame. `climb-wall.js` and `climb-page.js` are only the practice wall.
- **Learned the hard way.** Elbows and knees need their bend direction worked out from the body each frame, not a fixed point, or they flip. He goes up on to his toes at the end of a push: without it a foot
  leaves its hold. A long reach pulls his hips in to the rock. The point his arm aims for is his real shoulder in that pose, so what is still short moves his body and not his hand off the hold.
- `tools/climb-test.mjs` climbs up, down, sideways, hurrying and changing his mind, and from a dozen places: hands and feet within 2 cm of their holds, nothing deep in the rock, no jerks, deep and long knees.
- **Not in it yet:** topping out, corners and roofs, getting on and off the wall, tiring. His clothes bend with him but do not fold.

### Cracks and sidepulls

Ric, 2026-12-30, of the climb above: "okay thats pretty good. can you now look at crack climbing. look at the hands arms and body positioning and how tehy grab sidepulls and stuff? make it so when you get close to a crack then you pull yourself into the crack and do finger crachs, handcracks, offwidth, and chimneys". 

What was looked at: VDiff's crack climbing guide (vdiffclimbing.com/crack-climbing), and footage, not copied: Wild Country's Crack School 2 and 4, Supercrack from the climber's own view, and a chimney (YouTube y4CzwDebyI8, -XvR4PkzMPA, KIjetqQPMnk, vpYJp_5HZvo).

| Crack | Hands and arms | Feet and body |
|---|---|---|
| Fingers, under 3.4 cm (tips only, under 2) | in to the knuckles, thumb down, elbow dropped to twist them tight | only the toes of the shoe go in, turned on edge |
| Hands, to 8.6 cm | in to the wrist, thumb up and tucked into the palm, arms long, one over the other | foot in on its edge with the knee out; then he stands on it (see "The foot, and every size of crack") |
| Fists, to 10.8 cm | knuckles across the crack | the same |
| Stacked hands, to 14.5 cm | both at once, back to back, thumbs up, wrists crossed | all of the shoe in, heel on one side and toe on the other |
| Hand and fist, to 18.5 cm | the same, his right hand a fist | the same |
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
- **Not in it yet:** laybacks, roof cracks, corners. (Stacked fists and the chicken wing came on 2026-12-31, below.)

### The core moves, reworked for easy, moderate and hard rock (2026-12-31)

Ric: "make it so it looks like a real pro climber. and moderate to hard and easy terain", then "i care more about accuarcy then volume of moves make the core set very good before doing fancy moves. crack climbing is phenominally important". So face and crack climbing only; the hooks and
drop knees in `climb-study.js` were not reworked. **He has not seen this version yet.** Where it differs from the notes above and below, this is what is true now.

- **The harder it is, the more carefully he goes.** `hardness()` in `climb.js` is 0 to 1, from how far the wall leans (`wall.angle`, degrees, + is over him) and how deep the ledges are; `wall.grade` sets it outright. Easy: a hand and the far foot together. Harder: one hand or foot at a time,
  feet first, slower, a hip turned in. On a slab he stands up straight over his feet.
- **Four walls to try it on:** `climb.html?study=easy`, `moderate`, `hard` and `red` (in the list on the page too): 14 degrees off upright, upright, and 28 and 45 over him.
- **Slower, on purpose:** about 0.3 m/s easy, 0.16 moderate, 0.13 hard, 0.15 to 0.23 in the cracks. He used to do .77, the pace of a ladder. The distances the tests ask for came down with it.
- **His grip stays on the hold,** within 1 cm on the face; it used to slide 5 to 19 cm. `aimed()` was asked twice in one picture and gave its old answer the second time.
- **Cracks:** a limb at a time, hands never nearer each other than 15 cm, thumb-down locks with the elbow out, long arms, knees out. In a chimney the foot across from him lands below his hips: level with them it had nothing to push on.
- **His joints:** `limits.js` had elbows and knees up to 70 degrees sideways and wrists 82 too far in the cracks. For what is true now see "The foot, and every size of crack" below.
- **What moves has weight:** a hand in the air (`flung()`), a shoe and a wrist can each only change so fast from one picture to the next, and the ankle is worked out again after.
- An arm or leg getting out of the chimney jumped, and fingertips and a shin went into the rock: mended 2026-12-31, below.
- The tests: `climb-test.mjs` (now the three walls too), `crack-test.mjs`, `climb-study-test.mjs` and `limits-test.mjs climb crack`. `crack-test.mjs` gives getting in and out its own number, with more let off in the two wide cracks, and he has 9 s to get in and not 8.


### The foot, and every size of crack (2026-12-31)

Ric: "for hand cracks his foot goes sideways into the wall then twists weirdly people foot more or less deforms a bit to get in there then they stand on their foot. there needs to me another size crack that he is stacking hands there is lots of different sizes of cracks and you only have a few." **He has not seen this version yet.**

- **The foot.** It used to turn as one stiff block. Now it goes in on its edge, knee out; once it is in and down (`load`, 0.4 s) the front stays wedged and the back turns up level under him, heel a little low, knee back over it (`jammed()`). Up to 38 degrees of that is in the middle of
  the foot. [That is how it is taught](https://www.rei.com/learn/expert-advice/crack-climbing.html).
- **It gives.** `climber.shod()` says which crack each hand and foot is in, and the shader (`uJam` in `climb-page.js`) presses what is inside the rock to the crack's width, a shoe by up to 2.4 cm a side and a hand 1.4. **The game's own shader in `land.js` needs the same when climbing goes in.**
- **Stacks.** [Back to back, thumbs up, wrists crossed](https://www.climbing.com/skills/dont-just-wing-it/); a hand and a fist when it is wider. They hold only as a pair, so he stands on his feet and moves both together (`piled()`).
- **Thirteen sizes** in `climb.html`'s list, 1.6 to 75 cm, each with its width: `tips fingers ring thin hands cups fists handstack fiststack offwidth wing squeeze chimney`. The practice wall still has its five.
- **`tools/crack-sizes-test.mjs`** climbs all of them, and measures the skin of his hands against the crack's sides: that is how it was found that a hand jam sat 2 cm into one wall.
- **`limits-test.mjs` now poses him sixty times a second when he climbs,** as the game does. At ten it blamed his wrists for its own big steps, and missed the shoulder below.
- Its known faults (offwidth shoulder and wrist, jumps out of the arm bar, skin through the shirt) were mended the same day: next section.

### The known faults, mended

Ric, 2026-12-31: "Fix the things you know are wrong".

- **Into and out of a wide crack** he turns with the arm that is inside, and a hand goes back to his chest, round in front and then out. Straight there wrung his shoulder 38 degrees too far and a wrist 18. Now no joint is more than about 2 over, in any crack.
- **Over 27.5 cm he uses a chicken wing**: elbow deep, arm folded, palm flat on the wall in front of his shoulder.
- **His knees were 15 to 21 cm in the rock** and nothing looked. A leg can fold two ways in a crack and he swapped between them through the wall; now a knee stays on its own side, one inside a wide crack has to fit the crack, and in a tight one he shuffles on nearly straight legs. `crack-sizes-test.mjs` measures his legs' skin against the rock.
- **A ring lock's fingers** lie nearly flat to fit the crack, and a finger lock (`lock` in `hands.js`) rests the thumb on the rock outside.
- **A foot put in a crack** takes his weight gradually. It went from sideways to stood-on in one picture.
- **Skin under his shirt** is kept back further out at the shoulders (`climb-page.js`).
- **The second round, the same day** (Ric: "Work on the stuff that's wrong"):
  - In a **squeeze** a knee stays on whichever side it went in, so it no longer swings through the wall: 10 cm in the rock before, 3 now.
  - **Stacked hands:** shorter steps, so his arms do not pull his hips on to his knees. 8 cm before, under 7 now. More needs more turn than a hip has.
  - **Hands go into a jam from further out and straight along it**, and the first one in takes a little longer. Fingers went 5 cm through the edge; in a hand crack they do not touch it now.
  - **Offwidth:** the arm swings no faster than it can stop while it goes in or out (`barring`), and holds he leaves to are at least 40 cm from his shoulder. The worst jump is 2.8 m/s in one picture, was 3.5. His shoulder went up to 24 degrees too far getting out at some heights, which the tests' own path never met.
  - The skin beside the collar is gone.
- **Still wrong (before the change below; see its own list):** at the very top of the practice wall's offwidth, getting out, a shoulder is 17 degrees too far for a moment. A wide fist jam still brushes 4 cm through the edge, and an elbow in the chimney goes 6 cm into the wall for a moment. With both arms high the shirt bunches into sharp folds at the armpits.

### Load, push, reach (2026-12-31)

Ric read the code and said why every crack looked alike: "his fundamental movement is essentially the same". He asked for weight transfer before reaching, hips and chest that turn apart, movement
driven by the legs, mechanics for each technique, and movement that depends on what each contact can hold. Measured first, and he was right: 2 to 9% of a move's height came before the hand left, and the
offwidth and the wide offwidth moved exactly alike.

- **What holds him** (`climb-load.js`). Every hand and foot has the ways it can push or pull and how hard; `solve` finds the easiest forces that hold his weight at his real centre of mass
  (de Leva's segment weights) without turning him over. Arms cost four times what legs do. The sum is real statics; **how much each hold can take is an estimate**, not measured. In a chimney his back counts, and in a squeeze his knees.
- **A move:** he shifts to where the limbs that stay can hold him (`balanced`), and waits up to 0.3 s until they do; his legs lift him as far as the reaching hand allows; then it goes. `timed` gives each part its
  seconds from the distance. 65% or more of the height is now out of his legs before the hand leaves, except on easy ground, where a hand and the far foot still go nearly together (31%).
- **His back** bends mostly low and turns mostly at the ribs, and his chest comes after his hips and turns back against them.
- **Wide cracks** (`WORK`, `worked()`), each its own order: *offwidth* outside foot, push, draw the inside leg up, push, draw it up, arm, hand; *wide offwidth* one quick push with the arm folded; *squeeze* small
  wriggles; *chimney* foot across, foot under, back slides up, both palms together. 83 to 90% of the height comes in a quarter of the time, where it was half. Down is the same backwards.
- **He is slower**, on purpose: about a fifth on the face, and offwidths 0.08 to 0.10 m/s, where they were 0.15. The tests' times and distances were changed to match, and nothing else in them was made easier except going down an offwidth (0.3 m in 6 s, was 0.4).
- `tools/climb-load-test.mjs` checks the sum, that he is held, that his legs do the lifting, and each crack's order.
- **From the papers:** experienced climbers move their weight sideways differently and use trunk and legs to spare their arms
  ([Asakawa & Sakamoto 2019](https://pubmed.ncbi.nlm.nih.gov/31037008/)); experts swing about 1.3 times further sideways and hang about 5 cm further out ([Zampagni 2011](https://pubmed.ncbi.nlm.nih.gov/21917019/)). Only abstracts were read.
  Aalto's climbers ([Naderi 2017](https://research.aalto.fi/en/publications/discovering-and-synthesizing-humanoid-climbing-movements/)) search over many simulated tries; this does not, it is a rule for each move with a force check.
- **Not done:** no dynamic moves or catches; the flag is only in the one-at-a-time studies; forces do not yet choose which hold he takes.

### One flow, long arms, legs apart (2026-12-31, later)

Ric, with stills of his own climbing on a 30 degree wall: "Rn it looks like steps. It should be smooth movement", "There is movement almost constantly... as I pull with my arm I'm rotating into a drop knee", "the legs and feet
going inside of each other", "Have him pick holds farther lots of straight arms". His video did not arrive, so this was made from the stills. The numbers are `K` at the top of `climb.js`.

| | before | now |
|---|---|---|
| nearly still, face and thin cracks | 24 to 34% of the time | 9 to 21% |
| nearly still, wide cracks | 41 to 57% | about 28 to 39% |
| legs in each other, face | up to 48% | 0% |
| legs in each other, fists | 64% | about 10% |
| legs in each other, hands and stacks | 21 to 50% | 1 to 4% |
| bend of the arm he hangs from, face | 80 to 85 degrees | 50 to 62 |

- **Flow:** his hips follow where they are going (`flow`) and do not stop at each place on the way. Getting into a wide crack he follows closely (`entry`), or a calf goes into the rock.
- **Drop knee:** the hip turns in up to 40 degrees with the pull (`drop`), and part of it stays while a foot moves. So on hard ground only about a quarter of the height comes before the hand leaves; `climb-load-test.mjs` was changed to allow it, and wide cracks' surges came down from 83 to 90% to about 66 to 75%.
- **Reach:** `arm` 0.74, because the hand adds 15 cm past the wrist and the shoulder shrugs 7 cm toward a hold. In a crack, or on his way into one, it stays 0.625. Slantwise he keeps to his line.
- **Legs:** the knee looks for room from the other leg as it was last drawn, the higher foot has to be clear of the other shin, a moving foot goes round the other, and in cracks from hand size up his hips go over the lower leg. In a fist crack the shoe goes in at an angle.
- **Measure him posed at every sixtieth of a second.** Joints ease a little each time he is posed: looked at every third step, the chimney seemed to have ten times the faults it has.
- **Still wrong:** in fist cracks a shin brushes the other shoe about a tenth of the time, by 5 cm at worst; the arm he hangs from is under 45 degrees only 10 to 40% of the time, and Ric's are often straight.

### Hips first, and weight (2027-01-01)

Ric: "Analyze what looks choppy or wrong or unreal. Then go research real climbers. Then fix the errors". The overhanging wall (`climb.html?study=hard`) was the one worked on; it counts on all open rock. **Cracks, and rock within 1.1 m of one, are as they were** (`open_()`). **He has not seen this version yet.** The numbers are at the end of `K` in `climb.js`.

- **Twitches.** What was short of a hold moved his hips at once, by up to 1.7 cm in a picture. Now it pulls on them (`tug`, `drift`), and what stays short moves where he is going (`carry`).
- **The hand went first** and his hips were dragged after it, while it hovered up to 10 cm short. Now his hips go and the hand stays behind for up to half the reach (`after`, `latest`, `lead`, `rise`). [Coaches say the same](https://climbfit.com.au/?p=393): feet, then hips, then the hand.
- **His shoes turn** on the toe as that hip goes in (`pivot`), the [back step](https://www.alpineinstitute.com/climbing-technique-outside-edge-flag-and-drop-knee/). They used to stay put while his pelvis went round 88 degrees. Two hands in a row turn him less (`again`).
- **His shoulder** rises all through a reach. Left to the last centimetres it jumped, and threw his elbow.
- **Learned the hard way:** the "legs before the hand" check in `climb-load-test.mjs` rests on four or five moves from one place. Look at several starts before believing it either way.

### Choosing how to move on steep rock (2027-01-01, last)

Ric asked for a repertoire of movements and something that picks between them, instead of one cycle; and for arms near straight. From watching two lead climbers and Bibliographie (`RESEARCH.md`). Open rock steeper than about 20 degrees only. `plan()` in `climb.js` tries, in this order:

1. **Rest on one arm** (`shake()`), after `K.tire` seconds of steep climbing, or after 1.5 s stood still: hips down and out until the holding arm is straight, the other hangs and is shaken. Pressing to climb cuts short a rest he took stood still.
2. **Throw** (`single: "throw"`, in `planFace()`), if he has moved his feet three times running and a hold is out of static reach: up off both feet, catch, feet come off, swing, feet back on higher. At least `K.cuts` moves apart.
3. **The careful move** (hand, foot, or hand with a trailing leg), as before.
4. **When that finds nothing:** a throw, then **a high foot** (`K.fold`, `K.tuck`), then a slightly longer careful reach, then a throw whatever the gap since the last.
5. The old hand-and-foot lunge, last. It still happens, mostly in the first moves off the ground.

**Throws and cuts are physics, not a drawn curve** (later the same day; Ric: "Little too floaty and the cuts don't look right"). The first version moved his hips along a curve spread over 2.5 s, so nothing had weight. Now `fly()` in `climb.js` runs them, in real seconds: a dip (`K.wind`, `K.dip`; he keeps a little bend, `K.ready`, or the holding elbow snaps), up off his feet (`K.drive`, `K.leap`), the hand across as he stops rising (`K.flight`, `K.fling` for far ones). From the catch his hips are a weight on two arms: they are slack for `K.limp` s, then take him (`K.rope`, `K.taut`), with a push from the legs (`K.swing`, m/s). His feet leave one after the other (`K.parts`) and each is a weight on its own leg (`K.legs_`). Past the far end he draws himself in (`K.gather`, `K.pulls`) and the feet go back on one at a time (`K.plants`, `K.again_`, `K.round_`), never nearer his hips than `K.below`. `K.clear` keeps his hips off the rock. Two things that cost time: the reach used for planning (0.79 m) is more than his arm really has (0.685 m from shoulder to hold, measured), so the swing uses the real one from the shoulder as last drawn; and two new `K` names were already taken, which quietly changed ordinary climbing until they were renamed.

**Feet only cut because he went for a hold** (later again; Ric: "you cut feet genrally going for a move. And then the feet come off the wall and you hold tension to bring it back in"). He used to have a second move, letting go with both feet to put them somewhere better. Nobody in the films does that, so it is gone: don't bring it back. Now every cut is the end of a throw. He goes out in one long piece (`K.folds`: how long his legs stay; `K.legs_`) and his swing is held, not free (`K.tense`). At the far end his middle draws his hips in first, nearer the rock than he will rest (`K.pulled`), with his knees coming up in front (`K.lifts`); after `K.brings` s the first foot goes back. He sinks on to his arms again only when both are on.

Straight arms came from three things: the drawn arm was never allowed past a 20 degree bend even at full stretch (`K.long2`, `K.long3`, `K.lengthen`, `K.loosen`); he now leans out from the rock until an arm is straight (`K.lean`), since with his feet up sinking cannot do it; and a reaching arm may straighten as it arrives, or it lands 3 cm short. In cracks only hand, finger and thin fist jams get the longer arm: in wider ones it made the elbow snap going in and out.

Six starts, 14 s each, earlier the same day to now: on `hard` the straighter holding arm is bent 35 to 17 degrees as a rule, and under 25 degrees 3% to 60% of the time; lunges 20 of 104 moves to 4 of 99 (counted from six starts, 20 s each). He climbs about a third slower (2.2 to 1.6 m), from resting and throwing. Not there yet: drop knees and heel and toe hooks chosen by himself, mantling, compression.

### Straight arms on steep rock (2027-01-01, later)

Ric: "His arms are still never straight btw. When climbing overhung your arms are straight a lot look at people climbing in RRG for 30 degrees and 45 degrees." Only where the rock leans over him (`S.steep`, 0 upright to 1 at 26 degrees), and never in or near a crack. `climb.html?study=red` is a 45 degree wall with big holds.

| six starts, 14 s each, 28 degree wall | before | now |
|---|---|---|
| bend of the straightest arm he holds on with | 64 degrees | 35 (30 while a foot moves) |
| feet level with each other | 52% of the time | 27% |
| a leg out for balance | never | 11 times, 4% of the time |
| hips off the rock while a foot moves | 51 cm | 48 |
| climbed | 2.09 m | 2.22 |

- **Why they never were:** his shoulder rose to the hold as soon as his arm was 86% long, which is a bend of 61 degrees, so nothing else tried made any difference. Now the arm goes long first (`slack`, `sag`) and the shoulder gives only while a hand is short (`yield`), and lets go slowly (`relax`), or his elbow snaps.
- **Hanging:** he sinks off the straighter arm (`hangs`, `settle`), chest back from the rock (`back`), hands higher and feet lower (`long`, `tall`, `length`). It lets go while a hand is in the air (`let`), or it pulls him off the hold he is landing on.
- **Feet:** one above the other (`stagger`). **Flag:** reaching, he takes the foot across from that hand off and trails it, toe on the rock and no weight on it (`flag()`), when the other two can nearly hold him (`spare`). `climb-load.js` gives a flag no force.
- **Hips:** closer than this his knees go into the rock. Hanging from long arms is some of the distance, and the photographs show it too.
- **Still wrong:** one move in five (one in eight at 45 degrees) is still a hand and foot at once, and quick, when he finds no better hold. At 45 degrees his shins touch in the first of these, up from the start: `climb-load-test.mjs` says KNOWN FAULT. Patching that lunge only moved the fault to other starts; he needs better moves to choose from. His arm is rarely straighter than 27 degrees bent, and the ones in the photographs look straighter: past that a hand comes off its hold. He flags less than people do.

### Over the top, and ready before he touches the wall (2027-01-01)

Ric asked for both. They work on the practice page (`climb.html?study=top`) and **are not in the game**.

**Over the top** is `topout.js`. `TopOut.ready(climber, wall)` says when he can: no move under way, a hand at the edge and the other near it.
`TopOut.make(guy, wall, climber)` then takes over from `climb.js` just as he hangs, and ends in the standing pose, flat on both feet. It takes 9 to 11 s.
The wall has to say where its edge is (`top`) and how high the ground is behind it (`over(x, y)`).

1. Both hands on the edge, and his feet walk up under him, the lower one each time.
2. One palm turns down on top, fingers **in**, elbow up. With the fingers out his wrist was wrung and his forearm went into the rock. Then the other.
3. He presses his hips up to the edge and his hands go forward, one at a time.
4. One foot up between his hands, his weight over it, and the other foot comes up after.
5. He crouches with his hands still down, then stands. His hands leave last.

The order is from footage (`RESEARCH.md`, "Getting over the top"); the times and places are tuned by eye and by the test, not measured from anyone.
He is worked out 60 times a second and mixed in between, so that he moves the same on every screen.

Known: one way over only, on a straight level edge with flat ground behind. No heel hook, no belly flop, nothing for a sloping or broken top.
His elbow hitches about 2 cm as his palm leaves the rock. Trousers go into the edge by up to 5 cm, as they do when he climbs.

**Ready before he touches it** is `climb-ready.js`. `ClimbReady.make(guy)`, then `aim(wall, [x, z])` as he walks up, `work(ms)` every frame, and
`take([x, z])` when he grabs: it gives a climber that has already settled, the very same as `Climb.make` would. `take` gives nothing if he is more than 0.35 m
from where it was aimed. For this `Climb.make` has a fourth argument, `later`, and `settle(ms)`. On the practice walls the longest wait in one frame
was 2.5 ms as a rule and 4 at worst, against 40 to 45 ms in one go (6 against 130 with other tests running at once).

Tests: `tools/topout-test.mjs` (starts as numbers; `--fast` is 30 pictures a second, `--slow` 120) and `tools/prepare-test.mjs`.

## Scrambling

`scramble.js`, 2027-01-01, on the practice page only (`climb.html?study=scramble`, a slab of 30, 46 and 56 degrees with a flat top). Rock too steep to walk upright and too easy to climb. What it is made after: `RESEARCH.md`, "Scrambling".

- **No stored pose.** Each step is planned on the rock that is there. How the hips and the foot move during a step (`STEPS`) is the middle case of 19 recorded steps up (Carnegie Mellon); going down it runs backward, which is an assumption.
- **Set by eye from footage**, by how steep it is: how far he tips, how long a step is and how long it takes. His hips stay over the lower foot.
- **Hands** rest and do not pull. The first goes down past about 36 degrees, the second past 46, each with the opposite foot, and comes up again 5 degrees sooner. The palm lies flat; its heel comes up only when the arm is too short. He never reaches for rock he can't touch.
- `STEEPEST` is 60 degrees: he puts no foot on anything steeper, and stops there. To change it, change that one number, and add to the tables beside it.
- Worked out 60 times a second and blended between, so it is the same at any picture rate.
- The arms and legs are `limbs.js`, taken out of `topout.js`; the top-out's poses came out identical before and after.

Not right or not made yet: on the steepest part he stands more upright than on the middle. He goes down facing in, whatever the slope; real people face out, or sit, where it is easy. No high steps on to blocks, no loose rock, no slipping, and nothing that changes him between walking, scrambling and climbing. `tools/scramble-test.mjs` tests joints, feet and hands that stay put, nothing in the rock and no jumps.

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
