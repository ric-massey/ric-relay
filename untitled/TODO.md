# To do next

Ric's list, 2027-01-01, sorted by area. **Everything here is his ask**; lines marked *Now* or *Note* are from the
project's documents and code, added to help whoever builds it. A ticked box is built and tested; Ric still has to say it looks right.

## The rule: research first, every time

**Do the research before you start any item on this list** (Ric, 2027-01-01: "before working on a todo research will need to be done").

1. Read what [`RESEARCH.md`](RESEARCH.md) already has for that item's number. It also says what is still missing.
2. Find out the rest. For something real: videos, photographs, manuals. For a bug: its cause, shown by running it.
3. Write it in `RESEARCH.md`, with the source, **before changing any code**. An item marked *needs pictures* there is not ready to build.
4. Then build it.

Tick a box when it works in the game and its test passes, and update the document that describes it in the same change.
Ric says when it looks right. Real behavior gets looked up (videos, photographs, manuals), not guessed; `FLIGHT.md` has the rules for evidence.

## Ask Ric first

- [x] **Q1. Front flip or skydiving jump?** *Ric, 2027-01-01:* how long W is held. None: he falls "pretty vertical". A tiny bit: belly flop position. A lot: flips. *Asked:* He asked for both from holding W as you jump: a front flip (2.3) and "a skydiving jump" off a ledge (2.5). Which is it, or what tells them apart (running or standing, a short or long press)?
- [x] **Q2. A or S for backward?** *Ric, 2027-01-01:* "S is backwards." *Asked:* He wrote A for the backflip and the gainer. Now S is backward and A turns left. If A becomes backward, what turns him left?
- [x] **Q3. Is Ctrl all right for the tuck?** *Ric, 2027-01-01:* "Caps lock works for tuck." *Asked:* Ctrl+W closes the browser tab, and a page can't reliably stop that. Tucking while holding W would quit the game. Another key would avoid it.
- [ ] **Q4. What should "you need to be able to move" cover?** Walking about with the canopy out, moving in the air, or both? *Note:* a TARD-over is a real jump, a front flip over the canopy held in his hands. The game's rollover (R) is a different one. 5.3 and 5.4 are read as adding the TARD-over; say if the rollover was meant. (5.3, 5.4)

Q1 to Q3 are answered. Q4 holds up only 5.3 and 5.4.

## 1. Bugs

- [x] **1.1 He sometimes flies the wrong way in the air.** He should always go where he is pointed. *Fixed 2027-01-01:* under canopy he now goes where he points.
- [x] **1.2 The parachute sometimes disappears** if it was out and he hits something. *Fixed 2027-01-01:* it folds up and comes down with him. Not done: whether it should slow his fall, which needs research.
- [x] **1.3 Second parachute out at the same time as the first is buggy.** Ric, 2027-01-01: "they dont hit each other. and they dont act how real ones would act". *Fixed 2027-01-01:* they touch, squash and knock, and they move from one way of sitting to another and back as the Dual Square Report says. `index.html?two=tangle`, `side`, `bi` and `wrap` force each case.
- [x] **1.4 Twist, second parachute out, then cut away: the parachute let go of is laggy.** *Fixed 2027-01-01:* it was not the frame rate. It stayed spread out as if he still flew it, swinging slowly round the end of its lines. Now its middle caves in within half a second, as in the photograph Ric sent, and by three seconds it is loose cloth tumbling down.
  - [x] There must also be a chance that it turns out okay. *Checked 2027-01-01:* in 100 tries with nothing forced, 97 came clear and 3 stayed caught on the reserve.
- [x] **1.5 A cut-away parachute should fall slower than a person under a parachute.** *Fixed 2027-01-01:* 3 m/s, where he comes down at about 4.
- [x] **1.6 He should be able to stand on Delicate Arch.** *Fixed 2027-01-01:* starting there from the map puts him on top, and landing on it works.

## 2. Freefall and jump controls

The same keys for BASE and skydiving. Ric's model is the controls at BASE jump.online; look at it first.

- [x] **2.1 Shift tracks.** *Built 2027-01-01.* Looking straight down with it dives.
- [x] **2.2 W is forward, then goes into a front flip. Backward goes into a backflip** (Q2). *Built 2027-01-01.* The flips' angles come from the USPA's words, not pictures.
- [x] **2.3 Held as he jumps:** W goes into a front flip, backward into a gainer (Q1, Q2). *Built 2027-01-01.*
- [x] **2.4 Caps Lock tucks** (Q3; it was Ctrl). *Built 2027-01-01.*
- [x] **2.5 Holding W and jumping off a ledge goes into a skydiving jump** (Q1). *Built 2027-01-01:* a short hold.
- [x] **2.6 BASE and skydiving match.** Change the on-screen help and the phone buttons with them. *Built 2027-01-01:* phones have a Track button.

## 3. Opening, cutaway and reserve

- [ ] **3.1 He deploys in the position he is in.** *Now:* he sits up when he deploys.
- [x] **3.2 After a cutaway he falls normally**, not holding the reserve handle. *Done 2027-01-01:* C only uses his right hand now.
- [x] **3.3 He reaches for the reserve handle and pulls it** when the reserve is pulled. *Done 2027-01-01:* his left hand does it, on Space. Ric offered to explain; ask if anything is unclear. *Note:* with the reserve line hooked up, the main pulls the reserve by itself, so the reach belongs to the pull he makes himself.
- [ ] **3.4 The skydiving pilot chute collapses once the parachute opens**, and the collapse looks real. *Now:* it stays full behind the wing (`SKYRIG.md`).
- [ ] **3.5 Malfunctions.** For later (Ric, 2027-01-01: "We will come back to it").
  - **Line twists:** [the video Ric sent](https://www.facebook.com/share/r/1AVTtBVCKv/?mibextid=wwXIfr). *Not watched yet.*

## 4. Flying the parachute

- [x] **4.1 Unstowing the toggles is an action** the player does. *Built 2027-01-01, and again the same day after a proper study (`RESEARCH.md`, 4.1).* *Changed the same day, as Ric settled it:* he takes them by himself once the wing is full, or about a second after you stop steering with the back risers; E, or the button on a phone, is sooner. He pulls both down past where the brakes were set, and only then can the tail come up. The brakes are set deep on the BASE rig and shallower on the skydiving rig.
- [x] **4.2 The toggles work immediately after that.** *Note:* his line ends at "after"; read here as after unstowing. *Built 2027-01-01:* taking them off is a pull of 0.3 s, and then they fly him. Steering as they come off turns him as soon as the same pull does in full flight; holding both down, he doesn't surge; a full flare straight after doesn't stall it. Asked for while the wing is still filling, it waits. Until they are off, A and D pull the back risers, as real jumpers do (Ric, the same day: "a and d should do that").
- [x] **4.3 Flare, let up, flare again straight away.** Ric thinks it dives a bit when let up, and that a second flare right then stalls it. Look up what really happens, then build that. *Built 2027-01-01, and again the same day after a proper study (`RESEARCH.md`, 4.3).* It dives, as he thought: a student was filmed doing this, and the game matches the clip. The second flare right then does not stall it, in the clip or by Brian Germain: it hardly flares, and he drops. Held right down, any flare stalls: the BASE wing in about 3 s, as Squirrel say, the skydiving main in about 5, as USPA say. A sharp pull as it starts to dive checks the dive.
- [x] **4.4 A hard toggle pull dives it a bit**, and pulled all the way his body goes almost level with the ground. *Built 2027-01-01*, after a proper study: S with A or D, or the stick down and to one side. A full turn takes about 4.5 s, and held on it winds in faster: the skydiving main to 13 degrees from level at 13.6 m/s down, the bigger BASE wing to 24 at 8.8. `RESEARCH.md`, 4.4.
- [x] **4.7 On a phone: deploying, and turns that collapsed and spun** (Ric, 2027-01-01: "There is no way to deploy", "when turning left it shouldn't collapse and spen"). *Built the same day:* the button said Up, and now says what it does (Jump, Deploy, Reserve, Cut line, Pull, Throw). A turn can no longer stall one half of the wing. Hard one way and at once hard the other winds him up twice, and throwing while he turns often does too. `RESEARCH.md`, 4.7. *Not tried on a real phone.*
- [x] **4.5 The stall folds more like a banana.** It is still full of air, so less waving. Look at videos and pictures first. *Built 2027-01-01*, to the pink wing Ric picked: still full, its tail dents and its ends sweep back; then it lets go, and the ends swing round behind till they nearly meet, in about 0.6 s. On the back risers its middle folds from nose to tail first. `RESEARCH.md`, 4.5.
- [x] **4.6 Rips change how fast he falls**, and how he falls, realistically. *Built 2027-01-01:* a ripped one comes down faster, glides worse, flies slower and turns toward the rip. *Studied and rebuilt the same day* from parafoils flown with slits cut in them: a rip across the wing costs far more than one along it, and more the nearer the front. *The same day again,* when Ric asked for better looking rips of different types that can tear further: a small hole, a cornered one with a flap, a long slit, and a burst cell with its rags streaming. One a hand goes in costs nothing; one a head goes in tears on to a seam in a firm opening; one a body goes through bursts cells and can take the parachute apart. How hard it opens decides it, not luck. Waits for Ric to judge. `RESEARCH.md`, 4.6. This answers the question left open in `README.md` and `BRIEF.md`; whether he can mend one is still open.

## 5. On the ground and at the edge

- [ ] **5.1 Walking: forward, sideways, backward and diagonal.** Ric, 2027-01-01: "Walking sideways and backwards are imprtant too and diagonal. All those are a bit different. And the walk itself. Need fixed. Research needs to be done into them". *Now:* there is one walk, forward. Whichever way he is sent, he turns to face it and walks that way (`walk()` in `body.js`), so he never steps sideways or backward. **Research each one by itself first** (videos and recordings of real people, into `RESEARCH.md`), because each is a different movement and not the forward walk turned or played in reverse:
  - [ ] **The walk itself.** It needs fixing too. *Now:* a recording of a real person, `35_01` (`PERSON.md`, "Walking and running, from real people"). *Ask Ric* what looks wrong to him, and look at it close up from several sides.
  - [ ] **Sideways**, left and right.
  - [ ] **Backward.**
  - [ ] **Diagonal**, forward and backward, to both sides.
  - [ ] **Changing from one to another**, and starting and stopping in each. *To find out:* when a real person steps sideways or backward, and when they just turn and walk.
- [ ] **5.2 E after landing:** E takes off the pack; E again at the pack starts packing.
- [ ] **5.3 With the parachute out after landing, he can still jump and deploy it**, so from a ledge he can do a tard over (Q4). *Note:* this changes his 2026-12-31 rule that he can't deploy again until he has packed. Update `AGENTS.md`, `README.md` and `SKYRIG.md` with it.
- [ ] **5.4 Better tard over animation, and he can move** (Q4).
- [ ] **5.5 What the parachute does when he lands.** *Now:* the same scripted fall every time (`settling()` in `body.js`): it tips straight back like a board and lies about 4 m behind him after 2.6 s. How fast he lands, the toggles and the wind change nothing, and it never pulls on him as it comes down. In real life:
  - [ ] It falls by how he lands. *Note:* in calm air it can probably fly on over him and fall in front or to one side if he stops quickly, and sink behind him if he holds the flare and takes a few steps. No source found yet: *needs landing videos.*
  - [ ] It loses its air bit by bit, often one side first, and does not tip over in one piece. *Also needs videos.*
  - [ ] The toggles still work once he is down: one pulled all the way in collapses it ([USPA](https://www.uspa.org/skydiveschool/e)).
  - [ ] In strong wind it drags him and can fill again, until he collapses it or cuts it away ([USPA](https://www.uspa.org/skydiveschool/e), [paraglider pilots](https://flybubble.com/blogs/blog/strong-wind-landings-killing-your-paraglider)). *Note:* wind has been off since 2026-12-30 because Ric asked, so ask him before building this one.

## 6. The skydiving rig

- [ ] **6.1 The rings can be seen.** Look at more real rigs for how they sit.
- [ ] **6.2 The rig sticks out more.** It holds two parachutes. *Now:* 10.2 cm deep, which was judged, not sourced.
- [ ] **6.3 An altimeter for skydiving.**
- [ ] **6.4 Skydiving packing is different from BASE packing.** *Now:* they have their own step lists (`PACKING.md`), but share many steps. Ask Ric what still looks the same to him.

## 7. Looks and speed

Ric, 2027-01-01. Built and tested the same day; he still has to say it looks right. `README.md`: "Speed", "The world keeps its shape", "Loading", "The distant ground".

- [x] **7.1 Display settings**, from an old laptop to a strong PC.
- [x] **7.2 The world keeps its shape** as it loads; only the detail gets better, little by little.
- [x] **7.3 No tan first frame.**
- [x] **7.4 Green at every distance, in the same places**, and not in a grid.
- [x] **7.5 A loading bar**, and nothing half made behind it.
- [x] **7.6 Frames a second, top right.**

## Suggested order (not Ric's)

1. **Section 1**, because bugs get in the way of judging everything else.
2. **Section 2** (built 2027-01-01).
3. **3.1 to 3.3, then section 4**: 4.3 to 4.5 all touch the stall and dive, so do them together.
4. **Section 5**, with 5.3 and 5.4 together.
5. **Section 6 with 3.4**: 6.1 and 6.2 mean building the rig again in Blender.
