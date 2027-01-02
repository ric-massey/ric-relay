# Research for the to-do list

What was found before building anything in `TODO.md` (Ric, 2027-01-01: "you need to do research before working on any of these").
Numbers match that list. Done 2027-01-01. It is for a game: nobody should learn from it.

- **Read** means the page was opened. **Summary** means only a search engine's summary was seen: check it before leaning on it.
- **Measured** means the game's own code (`body.js`, with `surfaceFlight` on) was run outside the browser, in still air, on a made-up 1,500 m cliff. No game file was changed.
- **No video or photograph has been looked at yet.** Items marked *needs pictures* are not ready to build.

## Bugs

**1.1, 1.2, 1.5 and 1.6 were fixed on 2027-01-01.** The table says how they were before.

| Item | What was found | Cause |
|---|---|---|
| 1.1 Flies the wrong way | **Measured, and it is there.** Under the BASE canopy, one toggle right down for 4 s and then hands up: he travels 29 degrees off the way he points, and is still 29 off 10 s later. Half a toggle held for 6 s: 12 degrees. In freefall it corrects itself: 84 degrees off one second after turning a quarter round with W held, 16 after five | `wing.step()` in `air.js` turns his heading and his path by separate sums, and no force brings them back together. Nothing pushes sideways on a wing that is slipping |
| 1.2 Parachute disappears | **Measured, and it is there.** Flown into a wall with a good open canopy, it is gone the next moment | `drop()` in `body.js` keeps a canopy only if it was still opening or had gone wrong. A good one is thrown away. Hitting the ground too hard is handled; a wall is not |
| 1.3 Two out is buggy | Ric, 2027-01-01: "they dont hit each other. and they dont act how real ones would act". **True.** Each canopy was drawn at a fixed spacing that rocked by about 2 degrees, and the one thing that could knock was a limit it seldom reached. See below for what real ones do | `pair()` in `cutaway.js` moved them between three set poses and never back |
| 1.4 Cut-away parachute is laggy | **Found, and it is not the frame rate.** In the page a frame took about 38 ms before the cut and 38 to 43 after it, and freefall alone took 37. The cloth sums took 1.4 to 1.8 ms, and nothing jumped. But 8 s after the cut the main was still spread to its full flying width, its lines drawn tight to an empty point, swinging slowly round where his shoulders had been. That is what looks slow | `drifts()` in `body.js` kept the fully open stage of the opening for good, so 85% of the air had gone and the cloth still lay within 2 cm of the flying shape. It also turned the wing about the end of its lines, not about the cloth. And his toggles, the other canopy's push and a tangle's dent were dropped in one frame at the cut |
| 1.5 Cut-away falls too fast | **Measured, and it is there.** Cut away it sinks at 5.2 m/s. A person under the BASE canopy sinks at 4.0, the skydiving main 4.1, the reserve 4.0 | The 5.2 is a fixed number in `drifts()` in `body.js`, and judged. No published figure was found for an empty main. Anything under about 3.5 does what Ric asked |
| 1.6 Stand on Delicate Arch | **Put on top, he stands and walks.** The top is at 1,614 m and 3.6 to 4.2 m wide. But starting there from the map puts him underneath, at 1,594 m | `place()` and `settle()` look down from 9 m above the survey, which knows nothing of the arch. Landing on it by parachute already worked, along it and across it |

**What two canopies out really do (1.3).** From the [Dual Square Report, PIA TB-261](https://www.pia.com/wp-content/uploads/TB-261.pdf), **read in full**: about 30 Army and volunteer test jumps in 1992 and 1993, and Performance Designs' after them. All large, slow canopies.

| | In the report | In the game before |
|---|---|---|
| One behind the other | The usual result, the taller main in front. Stable. It happens when the top of the rear one's nose is below the front one's tail | The same, but their noses and tails stood in a V, hardly touching |
| Side by side | They usually touch, end cell to end cell, or the shorter one's end rests on the taller one's outside lines. It comes of the taller one opening second | At a fixed spacing. 3 in 10, though the main, the taller, always opens first |
| Pushed from the first to the second | It takes a steady pull to keep them there; they always want to go back. On the way they try to foul each other, and sometimes do | Stayed there for good |
| Downplane | Rare. It always came with line twists in a main that opened second. Most soon turned into side by side with no help. Flaring each one's outside toggle makes one | Never ended except by cutting away |
| Flaring | The front one pitches, and it comes down hardly slower. All four toggles at once: they turned nose to nose and fought | A flare pushed them on to the next pose |
| Cut away from one behind the other | In all 11 tries the main could have caught the reserve, and in 1 it did | Under 2 in 100. **Not changed: ask Ric** |

Not in it, so judged: how often and how hard they knock, and what the cloth does where they meet.

**What a cut-away main really looks like (1.4): no source was found.** Searched 2027-01-01; Skydive Mag's two cutaway articles and Wikipedia were read and say nothing of it, and two Dropzone threads would not open. What is built goes by how the wing works: it keeps its shape only with weight on its lines and air driven into its nose, and a cut ends both. How fast it crumples and how it tumbles are judged.

**One photograph, from Ric, 2027-01-01** (looked at; whose it is isn't known, so it isn't kept here): a main just cut away, still joined to the reserve's bag and pulling it out. It is still wide. Its middle has caved in, its ends curl under and still hold some air, and its lines are slack and bowed. So it goes limp before it gets small, and that is now built (`cave` in `sail.js`). It shows one moment, with the bag still pulling on the main: the seconds after are still judged.

## Controls (2.1 to 2.6)

BASE Jump Online's [controls page](https://basejump.online/controls) (read):

| In the air | There | Ric's list |
|---|---|---|
| W A S D | flip and turn | W forward and front flip, "a" backward |
| Shift | dive | track |
| Space | tuck, spins faster | Ctrl tucks |
| Q, E | roll | not mentioned; now rolls |
| Left click or F | opens the parachute | not mentioned; now Space |

- It tucks on Space, which here throws the pilot chute. So Ctrl can't simply be swapped for its key.
- It says it was inspired by an older game, BASE Jumping by D3. If Ric meant that one, its keys were not looked up.
- **Gainer**: a backflip that still travels forward (summary, Wikipedia). [Johnny Utah](https://www.johnnyutah.com/trainingforagainer.html) (read): look back at the exit point before turning over; the best moment to throw is after passing head-down, at about 45 degrees, because he goes on turning while the pack opens; thrown unstable it can tangle the bridle, open off heading or twist.
- Front flip: the [page found](https://www.skydivemag.com/new/front-flips-with-sean-chuma/) is only a video, not watched. *Still needs pictures:* what is built comes from the USPA's words below, and its angles are judged.
- **Front loop** ([USPA Category E](https://www.uspa.org/skydiveschool/e), read): bend hard at the waist, throw the head toward the knees and tuck the legs in; hold it until the wind is in the face again; then throw the knees back out to neutral.
- **Back loop** (same page): knees up as if sitting, arms out to the sides, legs wide; then push the legs out and look back; head back until the horizon comes round; then neutral. Both are to be recovered within 5 s. No turning speeds are given: ours are judged.
- **Falling upright off an edge**: most instructors teach a head-high exit, eyes up and chest forward, for short delays and a stable vertical fall ([BASE Book](https://base-book.com/thoughts-on-wingsuit-exits), search summary). Before he has airspeed, how he left decides how he turns (search summary of a chapter on BASE injuries).
- **Ric's answer, 2027-01-01**: no W, he falls "pretty vertical"; W "for a tiny bit" and he leans on to his belly, chest to the earth; "if you hold w a lot then it goes into flips"; "If you want to move your chest forward in rotation you hold w. S is backwards. Caps lock works for tuck".
- **How other games do it** (looked up 2027-01-01, *after* W and S were built, when Ric asked):
  - BASE Jump Online (controls page, read again): W A S D "flip and turn", Q/E roll, Space "tuck: spins faster", Shift dives. Ours is the same shape, with track on Shift. The page doesn't say what letting go does.
  - [Core movement in 3D](https://gamedeveloper.com/design/analyzing-core-character-movement-in-3d) (read in part): players mostly like quick response; keeping some momentum feels more natural than a dead stop where precision isn't needed.
  - [Platformer controls](https://gamedeveloper.com/design/platformer-controls-how-to-avoid-limpness-and-rigidity-feelings) (read in part): an input should show a result at once, and one pressed a moment early should still count.
  - *Just Cause 3* ([GDC 2015 talk](https://gamedeveloper.com/design/video-realizing-responsive-high-fidelity-character-movement-in-i-just-cause-3-i-), summary only, not watched): quick response pulls against animation that needs time to show weight.
  - *Not found:* how Skydive Sim, Steep or Skate handle a flip and letting go of it. No game was played.
- **Built 2027-01-01**: see README, "Freefall". Judged, not sourced: how long a tap may be before it becomes a flip (about 0.6 s of W from the edge still ends on his front, 1 s goes round), the turning speeds, and that letting go carries him on to the next place he can lie.

## Opening, cutaway and reserve

- **3.1 Sitting up.** Measured: thrown within 0.6 s of leaving the edge, he always uses the feet-first opening, whatever position he is in (`skydive()` in `body.js`). After that it is the belly one, tracking included. There are only four recorded openings: belly, head down, back, feet.
- **3.2 and 3.3 Cutaway.** Taught with an arch, eyes on the handles, and the handle peeled and then pushed to a full arm ([USPA](https://uspa.org/SIM/4) and [Dropzone](https://www.dropzone.com/articles/safety/canopy-emergencies-breakaway-r811), summaries). Both ways of using the hands are taught: one on each handle, or both on each in turn. Ric's "grab the reserve and pull it" fits the second.
  - **Built 2027-01-01.** The cause, from the code: `cut()` in `cutaway.js` sent his left hand to the silver handle at the moment of C and held it there until something pulled the reserve.
  - [USPA chapter 4](https://uspa.org/SIM/4), **its text searched, not read through**: he must pull the reserve by hand straight after a cutaway and never rely on the line to do it. It says nothing of which hand goes where. Using one hand for each, in turn, is judged.
  - What it costs: the whole reach now comes after Space, so the reserve is out 0.88 s after it and not 0.46.
- **3.4 Pilot chute.** A line inside the bridle pulls its top down and collapses it as the canopy leaves the bag, to cut drag ([USPA](https://www.uspa.org/Discover/News/ask-a-riggerkill-line-pilot-chutes), read). So it is flat early in the opening, not after landing under it. BASE pilot chutes were not looked up. What the collapsed one looks like behind the wing: *needs pictures.*

## Flying the parachute

- **4.1 and 4.2 Toggles.** Released once the canopy is fully open, then a check that it turns and flares. Released while it is still filling, it can surge (summaries: Dropzone forums). So they should work at once when unstowed, but not before it is open.
  - **First try, 2027-01-01**, was built on one article ([Squirrel's, in Skydive Mag](https://www.skydivemag.com/new?p=42587), read). Ric asked for much deeper study, so this is the second. Each line says whether it was *read*, *seen* (film, looked at frame by frame) or *judged*.
  - **What holds them.** The brake line has a small loop in it, the cat's eye. Without a slider a loop on the riser goes through the cat's eye and the guide ring, and the stiff top of the toggle goes through that loop into an elastic keeper; its back is on Velcro (read: [Apex's owner's manual](https://apexbase.com/wp-content/uploads/2017/06/Apex_Owners_Manual_Sixth_Edition_7-14.pdf), 12.3 and 14.3; [Matt Gerdes](https://www.skydivemag.com/new/stowing-brakes-for-base/); seen: [Squirrel's film](https://www.youtube.com/watch?v=cb5aufxXtEo), 4:01 and 4:17). Pulling the toggle down draws its top out and frees the line (Apex 14).
  - **After that the line runs straight from his hand to the tail, through nothing**, when rigged without a slider (Apex 14.2, read). `RIG.md` had this as not sourced. It is now.
  - **So until he has pulled it down as far as the brakes were set, the tail can't come up.** Stowed or held there, the wing flies the same. It surges only when he lets the toggles up past that. [Johnny Utah](https://www.johnnyutah.com/risersortoggles.html), a BASE instructor (read): keep pulling during and after the release and there is no surge; to turn, take both past the release point, then carry on with one and push the other right up, and it can come round 180 degrees in under a second while still filling.
  - **How far down they are set.**
    - Skydiving: [Flight Concepts' seven-cell manual](http://www.skydive-safety.com/Parachute-Manuals/Flight-Concepts-Main-Canopies.pdf) (read) gives the Startrac's tail line as 32.8 in hands up and 17.0 in with the brakes set: **40 cm** (36 and 38 cm on two others). Of our toggle's 0.95 m, about **0.4**. The British [canopy handling manual](https://axis.center/pdf/references/BPA_CanopyHandlingManual.pdf) (read) calls it "half brakes".
    - BASE without a slider: deeper. [Consolidated Rigging's manual](https://www.crmojo.com/adobepdf/ra_manual_online.pdf) (read): as a rule half way between the shallow setting and where it stalls, so that it opens "with very little forward speed". Ours stalls from 0.9, so **0.65**. That sum is ours, not a maker's figure for a FLiK. Too deep is far worse than too shallow. Our BASE rig has no slider, so it gets the deep one; the skydiving main and the reserve the shallow one.
  - **What his hands do.** Both together, pulled down **sharply** (Flight Concepts). In from the outside, four fingers through, thumbs up, palms toward him, and on down in one movement (Utah). Seen, slowed down, in [a jump from the Chief at Squamish](https://www.youtube.com/watch?v=V6jS70U5Myw), 0:42 to 0:51: open hands reach up, close on the loops, peel them off the risers toward him, and go down out of the picture. Then, with the wall beside him, one stays down and the other goes up, as Utah says.
  - **How long.** In that film about 4 to 5 s on screen from a closed hand to both hands low. It looks slowed about 8 times (he says his delay was 1 to 1.5 s, and it takes about 20 s on screen with the opening), so **about half a second**. Our estimate, from one film.
  - **When.** BASE: at once; what he does about the wall has to start within a second of opening (Utah). Skydiving: look up first, then release (Flight Concepts; USPA's [Gimme a Brake](https://www.uspa.org/uspa-news/gimme-a-brake), read), and not before line twists are out ([USPA A](https://www.uspa.org/skydiveschool/a), summary of a reading).
  - **A full flare straight after is normal**, twice over, to check that it flies (summaries of readings: USPA A, [a Spanish drop zone](https://saltamos.es/en/standard-procedure-under-canopy)). So the quick stall of 4.3 must not count the letting up that ends a release.
  - **One side only.** It turns toward the side still set, hard: [a jumper whose toggle stuck](https://www.skydivemag.com/new/2018-08-17-release-me/) (read) stopped it with the other rear riser. Our `brake` fault is this.
  - **Before they are released he steers with the back risers** (Ric, 2027-01-01: "And a and d should do that. This is a realistic game"). Read before building:
    - Reach up, take the riser just above the stowed toggle, and pull it down **4 to 6 in** ([USPA D](https://www.uspa.org/skydiveschool/d)). It is the quickest way to turn right after opening, and flatter, so it saves height ([USPA 5-9](https://www.uspa.org/sim/5-9)). It turns more for the same pull while the brakes are set (the British manual).
    - It is much heavier to pull than a toggle (the British manual).
    - **Both, 5 to 6 in, stall it**, more suddenly than toggles, and it recovers more easily; the back of the wing bends like a hot dog bun (USPA 5-9 and [E](https://www.uspa.org/skydiveschool/e)).
    - Against that, a BASE instructor says risers sink him a lot more than toggles ([Douggs MacDougall](https://www.skydivemag.com/new/2018-04-04-base-malfunctions/)). USPA's is built for a turn on one; pulled far on both, it sinks.
    - Seen in Squirrel's film, 5:40.8 to 5:42: both hands are on the back risers, just under the toggles, before the wing has finished filling.
    - *Not found:* how fast it turns, in degrees a second, or how hard the pull is. Judged.
    - **Where the toggle is** (Ric, 2027-01-01: "give an actual location for the toggles"). Flat against the back riser: its stiff top goes through a loop into an elastic keeper, and its back is on Velcro (Apex's manual, 12.3 and 14.3). Blender's packed rig already had that, and the flying one did not. USPA's hand goes *above* it, Squirrel's film shows hands *just under*; ours goes above (Ric, the same day, asked which is right: "above or on"). How the hand is turned is not from a source: it is the turn that keeps his wrist, forearm and elbow easiest.
    - **Built** (`REAR` in `air.js`), and mended the same day, when Ric asked: the brakes being set had made it turn him *less* (37 degrees a second against 44), the other way round from the British manual. Then 60 against 49, 39 of them in the first second, and 4 inches in 0.45 s. Asked how that felt, Ric said the turn "starts just as quick but is maybe 10% less aggressive not much", and the pull "should be heavy": less than "with the handles", that is, than a toggle turn. It had been twice a toggle turn. Now, with the same key held, 24 degrees a second on the BASE wing (27 by toggle) and 31 on the nine-cell (36), 13 and 14 of them in the first second (7 and 8), leaning 7 and 17 degrees (20 and 31); with the brakes up 20 and 30. Four inches take 0.58 s. USPA's "quickest way to turn right after opening" is then its quicker start, and the time he would spend taking the toggles.
    - A key held is 10.5 cm, A and D together 15. A quarter turn on the BASE wing takes 4.5 s and 14 m, the reach included, against 4.2 s and 15 m by toggle. Six inches on both stalls it in under a second from four. The speeds follow from judged numbers; the strokes are USPA's.
  - *Not found:* how big the surge is or how long it lasts, in numbers; any maker's depth for a FLiK. Three jumping forums and squirrel.ws would not open.
- **4.3 Flare, up, flare.** Studied again 2027-01-01, before changing the code a second time. The first build stalled the wing by a rule of its own (`AGAIN`, now gone); what follows says that was wrong.
  - **It dives when let up: Ric is right.** Every flare is followed by a surge, a second or two after it, unless the hands keep coming down ([Brian Germain, "Flaring Too High"](https://www.youtube.com/watch?v=IIN4WylwLGo), his own words, 4:57 to 6:28; he designs and tests canopies). The wing runs ahead of him, he weighs less and the lines go light ([Precision's manual](https://paraorg.dfv.aero/uploads/precision_flight_manual_v5.pdf), "Angle of Attack", read). Back to full flight in 4 to 8 s ([USPA 5-9](https://www.uspa.org/sim/5-9), read).
  - **Flared again while it dives, it mostly fails to flare.** "Parachutes don't flare when they're in front of you" (Germain, 0:32). A flight cycle during a flare greatly weakens it ([USPA B](https://www.uspa.org/skydiveschool/b), read). Precision: a fast descent is not quickly stopped while the lines are light. After a hard first flare the airspeed is already gone ([Germain, "Ram-Air Flight"](http://www.skydive-safety.com/Articles-Ram-Air-Flight.htm), read).
  - **Hands sharply down as it starts to dive stops the dive.** Germain teaches it (2:03 and 3:27). So a quick second pull must not stall it by itself.
  - **How long a full flare lasts.** Held right down, 5 to 6 s before it stalls, and the bow tie comes after that (USPA 5-9 and E, both checked word for word); "sometimes five or six seconds, maybe even more", and some canopies never do ([Scott Miller](https://www.skydivemag.com/new/2014-06-05-better-nil-wind-landings/), read). Pulled slowly and held, it also stalls: that is how the British manual has you find the stall point.
  - **Seen and measured.** [A student who does just this](https://www.youtube.com/watch?v=gcwtSa0M6n4), from the side, 43 to 52.6 s, a frame every 0.2 s. Heights are by the horizon and the distance from him to his wing, taken as 5 m (judged, so the speeds are good to perhaps a fifth). What his hands did is worked out from the wing; they can't be seen.

    | | Clip | The game's own sums, no stall rule |
    |---|---|---|
    | First flare, then let up at about 45.5 s | nearly level | nearly level |
    | Fastest he falls in the dive | about 6 m/s | 6.5 |
    | Wing ahead of him at most | 17 degrees | 17 |
    | Flared again about 3.5 s after letting up: wing behind him | 18 degrees | 16 to 18 |
    | How long that holds him level | 1.6 s | about 1 |
    | After that | sinks faster and faster, about 4 m/s at the ground | the same: 4.1 |
    | Stalled? | **No.** Full of air all the way, more than 3 s | no |

  - The pitch swing of a parafoil and its load takes 4.5 to 5.6 s and dies quickly (damping 0.44 to 0.47; worked out from table 3.5 of [Fréchette's thesis](https://publications.polymtl.ca/59423/1/2024_OlivierFrechette.pdf), for a much smaller system). Ours comes to 4.6 s from its speed alone. So the dive was right already.
  - **What was wrong:** the rule stalled a second flare in 1.2 s; and a first flare, from full flight, stalled in 2.1 s where it should be 5 or 6.
  - **Built:** the stall builds while both toggles stay right down and his speed is spent, quicker the slower he is, and goes when they come up (`STALL` in `air.js`; `builds` and `pace` are set to give USPA's time). How long it takes is each wing's own: see the next point but one. A slow pull held down stalls too; before, it never did.
  - **Ric's stall:** not an early stall, by what was found first (but see the next point). What he describes is there and feels like one: a second flare at once stops hardly any of the fall, and then the wing drops him. USPA's high-speed stall is from hard pulls in turns and dives; nobody read or seen ties it to this, so it is not in.
  - **Looked for what conflicts** (2027-01-01, when Ric asked; he then said to build the first two, and both are in):
    - **The BASE wing stalled too late.** Squirrel, who make BASE canopies, say a new one should stall at full arm extension within three seconds, and that the toggles are set too long if it does not ([their film](https://www.youtube.com/watch?v=xutsAbVVz1Q), 8:54 to 9:21, transcript read). Ours took 4.9. The 5 to 6 s is USPA's, for skydiving canopies. Now each wing has its own (`builds` on `CANOPY` and `NINE`): 2.9 s and 4.95. A second flare on the BASE wing lets go after 2.8 to 3.3 s.
    - **It folded too slowly, on both.** Seen: [a Sabre2 150 stalled on the brakes](https://www.youtube.com/watch?v=r3mRW78gcC8), twice, folds 4 s or so after the tail starts to curve (13.0 to 17.3; 26.5 to 30.6), and is a ball within about 0.6 s of letting go. [British Skydiving's](https://www.youtube.com/watch?v=Cw88H9fuTnY) is the same: 14.2 to 18.2. His hands can't be seen in any of them, and the clips may start with some brake on. Ours took some 3 s from letting go to empty; now 0.7.
    - **A second flare while the wing is still behind him: not settled.** Two paraglider schools say never to brake then, for it stalls suddenly ([one](https://www.mebayluon.com/en/blog/bay-chu-dong-phan-4-ky-thuat-spiral), [two](http://sivmaster.com/manual.html), read). That is only the first moment after letting up, and another kind of wing. The student in our clip waited about 3.5 s, so the clip does not test it. No parachute source found says either way.
    - **The clip is weaker evidence than it looked.** Student canopies are often trimmed so that they can hardly stall ([a student course](https://skydivetraining.org/topic/canopy-control-basics/), read). It still shows the dive and the weak flare; that *his* wing did not stall says less about a BASE one.
    - **A hard pull can stall early.** USPA: too much, too abruptly, at speed. The same student course: a very quick flare. Germain: straight from fast flight to full brakes is a violent stall ([on stalls](https://www.youtube.com/watch?v=G-MMe1qJtSk), 3:49 to 4:14, transcript read). None gives a time.
    - Nothing found goes against the dive, or the weak flare while the wing is in front.
  - *Not found:* any instrument record of a flare, let up and flared again. Dropzone's old threads no longer open.
- **4.4 Hard turn.** Studied properly 2027-01-01. Each line says whether it was *read*, *heard* (a film's own words), *seen* (frame by frame) or *judged*.
  - **Almost level with the ground: Ric is right.** Catherine Bernier of Skydive Vibes says the same of a toggle held down: a full turn first, then faster and faster, and "your body may end up being flat to the ground" ([her exercises](https://www.youtube.com/watch?v=IvFDzaGXLz0), 1:24 to 1:49, heard).
  - **Seen:** [a jumper with a level-keeping camera on his helmet](https://www.youtube.com/watch?v=E9ztQce11qY). The land stays still in the picture and the wing goes round him. It tips further over from 5 to 9 s, then sits just above the horizon from 10 to 15 s, one turn in about 4.4 s. Limits: it looks like a small fast wing, which inputs he used is not clear, the film may have been sped up or slowed, and the angle is by eye.
  - **Why it builds.** Swung out, he weighs more, so it flies and falls faster; he is fastest just after the toggle comes back up, as he swings in under it (the British [canopy handling manual](https://axis.center/pdf/references/BPA_CanopyHandlingManual.pdf), page 5, read).
  - **How fast down.** A big student canopy about doubles its descent in a hard spiral ([USPA 5-9](https://www.uspa.org/sim/5-9), read). Over 13 m/s is possible under a fully open canopy ([CYPRES 2 guide](https://www.cypres.aero/wp-content/uploads/2016/02/CYPRES_2_users_guide_English_2017-01.pdf), 2.3, read; it does not say in what). A front riser spiral loses far more height than a toggle one ([Performance Designs' seminar](http://www.skydive-safety.com/Articles-Flying-High-Performance-Parachutes.htm), read).
  - **Worked out:** in a steady spiral his lines have to hold him up as well as round, so how far over he hangs fixes what he weighs: 2 g at 60 degrees, 2.9 at 70, 3.9 at 75. Really flat can't be held, only passed through.
  - **What was wrong with ours.** It was all there in 3 s and then never changed, and the main lay at 71 degrees on 2.3 g, which is a pull for 64.
  - **Built** (`SPIRAL` and `w.screw` in `air.js`), one toggle held right down:

    | | BASE wing | Skydiving main |
    |---|---|---|
    | First full turn | 4.9 s | 4.6 s |
    | In the end, from level | 24 degrees | 13 degrees |
    | He weighs | 2.0 g | 3.1 g |
    | Down | 8.8 m/s, from 4.0 | 13.6 m/s, from 3.7 |
    | Fastest, held and then let up | 12.0, 12.5 m/s | 16.1, 16.9 m/s |

    The two wings differ because the BASE one is bigger for his weight. How long it takes to wind in and how far each goes are *judged*, held to the above. The lean and the weight still differ by 6 degrees.
  - **Not built:** line twists from letting up too fast, which Bernier warns of (1:56). Worked out, his body lags the wing by only 6 to 9 degrees when ours stops turning, so it would not wind him up; a small fast wing might.
  - *Not found:* any measured angle, or any film of a BASE canopy in a spiral. Parachutist's "Canopy Turns, Spirals and Spins" and the Australian canopy guide would not open.
- **4.5 Stall.** At first it feels like tipping back in a chair. Held on after that, it folds to a bow tie and the air leaves it ([USPA E](https://www.uspa.org/skydiveschool/e), read). Stalled on the rear risers, the back takes a "hot dog bun" shape (USPA 5-9, read). Looked again 2027-01-01: no page describes the tail, middle and ends before the bow tie; three Dropzone threads on it no longer open. So Ric's banana, still full, fits the first seconds, and the bow tie is what comes after if it is held. Keep both, in that order. **Pictures found** 2027-01-01, from below the wing: [a Sabre2 stalled on the brakes and on the back risers](https://www.youtube.com/watch?v=r3mRW78gcC8) (brakes 13 to 18 s and 26 to 32 s, risers 0 to 6 s). The tail is at the top of the picture: the pilot chute's line runs off it. (It was first written down here the wrong way round.) Still full, the tail is pulled in on both sides of the middle, which is left standing out, and the ends begin to sweep back. Then it lets go: the nose stays forward in the middle, and the ends swing round behind till they all but meet. Brian Germain calls that a fortune cookie, where the brake lines meet behind the parachute ([on stalls](https://www.youtube.com/watch?v=G-MMe1qJtSk), 2:12 to 2:28). Held, it opens and closes. On the back risers the middle folds from nose to tail first, and the ends stay wide. **Ric, 2027-01-01: "a great example", "from the bottom".** This is the one to match. **Built** (`STALLS` and `shape()` in `sail.js`): the wing is bent along its length round its nose, so that nothing stretches (under 1.15). Compared with the film by eye, from his head, moment by moment; the bends are judged, not measured. Ours swings back behind him later than the film's, about 1.4 s after it lets go.
- **4.7 Line twists in flight, and from turning as he throws.** 2027-01-01, from search summaries; none of these pages was read through.
  - USPA's Canopy Task Force has jumpers practise turn reversals slowly first, learning how fast and how deep a toggle can go and still keep the lines tight, and high enough up in case they twist ([Parachutist](https://parachutist.com/Article/donors-889)). That agrees with Ric: "full left and then immediately going full right you get like two twists".
  - Lying unlevel or uneven as it opens is given as a common cause of twists ([skydivemag.com](https://www.skydivemag.com/new/2017-10-05-line-twists-nuisance-or-malfunction/), and others). That they "mainly happen on deployment if your rotating" is Ric's.
  - *Judged:* how deep, how quick and how close together the two pulls must be (`REVERSES` in `air.js`), and how likely twists are for how fast he is turning (`WHIRL` in `faults.js`). Two turns is Ric's number.
- **4.6 Rips.** Studied properly 2027-01-01. *Read* means the paper itself; *summary* means only what a search said of a page.
  - **Measured, and the best there is:** parafoils flown with slits cut across their top skins on purpose, to steer them ([Gavrilovski, Ward and Costello 2012](https://guidedparafoils.org/wp-content/uploads/2019/10/1.c031685.pdf), read). A slit across 14% of the span, pulled open, took the glide from 3.2 to 2.5; across 56%, to 1.1, and a quarter off its speed. So a torn wing comes down faster and flies *slower*. One open at one side turns hard: two cells of sixteen were enough for a spiral. That wing is small (2.7 square metres) and light.
  - **On a jumper's canopy:** a 370 square foot MC-4/5 under 376 lb, with five slits open at one side, turned 18 degrees a second, and its glide went from 2.3 to 1.6 ([Scheuermann and others 2015](https://guidedparafoils.org/wp-content/uploads/2019/10/Scheuermann-2015.pdf), read). What share of the span that is, it does not say; we take it as about a third.
  - **Where it is matters.** Half way back needs to open much further than a third of the way back for the same loss. At 15%, slits that only leaked kept the wing from climbing at all, and pulled open they folded the whole front (2012, read). [Another test](https://www.researchgate.net/publication/268581388_Flight_Test_Results_for_Glide_Slope_Control_of_Parafoil_Canopies_of_Various_Aspect_Ratios) had it strongest at 10%, weaker at 30, 50 and 70 (summary).
  - **Top or bottom:** a tandem canopy ripped on its *top* skin was flown down, landed hard, and both were hurt ([CSPA 2020](https://www.cspa.ca/sites/default/files/2020%20-%20Info_0.pdf), read). A jumper with a 5 to 6 foot tear in the *bottom* skin of the middle cell said it flew and landed as if nothing was wrong (Dropzone forum, summary; the forum is gone). It fits: the air is sucked out at the top, and hardly at the bottom. USPA still calls a hole you could put your head through, or any you see sky through in the bottom skin, reason to cut away ([videos](https://www.uspa.org/vrvideos), summary).
  - **What was wrong with ours.** Only a rip's length counted, not which way it ran or where. A torn wing flew faster, not slower. And the BASE wing's seven cells were counted as nine.
  - **Built** (`costs()` in `cutaway.js`, `RIPPED` in `air.js`): how much of the span is open, and how far forward. Against the tests:

    | | Flown | Ours |
    |---|---|---|
    | 14% open, glide | 78% of whole | 79% |
    | 56% open, glide | 34% of whole (to 1.1) | 48% (to 1.4) |
    | 56% open, speed ahead | 25% less | about 13% less |
    | A third open, one side | 18 degrees a second, glide 1.6 | 17, and 1.5 (BASE wing) |

    The far end is gentler than theirs.
  - **Big rips, looked at again the same day** (Ric: "If you can stick your head in it it won'slow you right and if you can put your body through it isn't there a chance it rips more and it could fall apart"). He is right, and the first build, whose rips never grew and where three big ones could still be landed, was wrong: it stretched tests of small neat slits too far.
    - **Seen:** [a main that ripped on a hard opening](https://www.youtube.com/watch?v=1rVUS-QPSf0) (Marc, a Pilot 168, 2014). He could not see it from below, flew it down with it turning to one side, and lifts the torn cloth up on the floor after. It is dark and blurred: how long the tear is, and how many cells, can't be told. He blames a packing mistake, blacked out, and hurt for four weeks.
    - **Read, not seen:** [a Velocity 103 whose two cells burst as it opened](https://www.youtube.com/watch?v=WcH5J91t0oU) (2025), lines torn off as well. By its owner's own words it spun too hard to look up, and he cut it away. The film shows the spin and then the reserve, never the torn wing.
    - So the same thing, a hard opening, has ended both ways. No count of either was found, and no report of a death from a ripped canopy, which may only mean it is filed under something else.
  - **Rips now** (`cutaway.js`, RIPS), no luck in any of it: the pull at the end of a rip is the pressure on the cloth times its length. Over the cloth's 5 lb it tears on to the next seam; over what a seam holds it bursts the cell, then the one beside it. So it goes by how hard the opening is, and by how fast he dives after. On the BASE wing, by what was thrown after 2.5 s:

    | Half its length to begin with | What becomes of it | Down | Turns |
    |---|---|---|---|
    | none | | 4.0 m/s | |
    | 6 cm, a hand | stays | 4.1 m/s | 1 degree a second |
    | 14 cm, a head | runs to a seam, a metre long | 4.6 m/s | 5 |
    | 60 cm, his body | bursts two cells | 5.7 m/s | 11 |
    | the same, after 5 s | three cells, and it starts to come apart | 8.5 m/s | 34 |
    | two of them | four cells: cloth on lines | 15 m/s | |

    Thrown at once, softly, the one for his head stays as it was and the one for his body bursts one cell. Flared, the first three land well; the one for his body gets to 3.4 m/s, where a whole one got 2.4 flared from the same height; four cells gone, a flare does nothing.
  - **The air in a cell:** what comes in at its mouth goes out again through the hole, more through the top, where the air outside sucks. An emptied cell is lost as well (`empties`), and hangs slack.
  - **How they look:** a small hole from a stone; two cuts and a three-cornered flap from a thorn; a long slit from an edge of rock; a whole cell burst from seam to seam, its cloth streaming off the tail in rags. Mostly one skin only. Edges follow the threads, with ends hanging out. Made from how woven cloth tears; no close film or photo of a torn canopy in flight was found, so the shapes and how the flaps move are *judged*.
  - *Judged:* what a seam holds (six times the cloth); what a slit from front to back costs, for none was tested; what the bottom skin costs against the top; the pressure outside a cell, and how high its mouth is; the sizes each thing leaves; from how many lost cells it stops being a wing, how fast it falls and spins then. No ripped canopy's own fall rate was found.
  - *Not built:* lines torn off with a burst cell, and a front edge that folds in from a rip near the nose.

## The tard over (5.3 and 5.4)

**It is a real jump, and not the one the game has.**

- **TARD**: he holds the open canopy in his hands, throws it up and drops off under it, with no repacking between jumps (summary of a 2006 forum thread). Done badly, it can turn inside out.
- **TARD-over**: a front flip over the canopy he is holding. From [Sean Chuma's guide](https://www.skydivemag.com/new?p=27515) (read): no wind or a little headwind. Tail pinched, canopy over the rail first. One hand holds on all the time, the canopy held down and a little in front. Shoulders square, eyes on a point 45 degrees down. He dives over it and pushes hard, lets go as his feet pass over the top, and brings his hands out to the sides. Poor at opening straight, so it is for bridges: from a ledge, expect it to turn toward the wall sometimes.
- **Rollover**, which the game has (R at an edge): the canopy hangs below him on its full lines first (`RIG.md`).

So landing on a ledge with the canopy out, gathering it up and going again is a TARD or a TARD-over. How he gathers it is in another video: *needs pictures.*

## The skydiving rig

- **6.1 Rings.** On the harness at the front of each shoulder, where the risers join (summaries). *Needs pictures* for how much the covers hide.
- **6.2 Depth.** No maker's figure was found, again. *Needs pictures* from the side.
- **6.3 Altimeter.** A dial like a clock, 0 to 12,000 ft, with 12,000 back at the zero. Yellow marks where to open, red where to decide on the reserve. One jumper's had yellow from 3,000 to 2,000 and red below; a common model's colors start at 3,000. Looked at about every 5 s or 1,000 ft ([Skydive Monroe](https://skydivemonroe.com/blog/skydiving-altimeters/), [USPA](https://uspa.org/safety-check-too-much-of-a-good-thing), [Chuting Star](https://www.chutingstar.com/alti-2-altimaster-galaxy-altimeter), summaries). Which wrist was not found.
- **6.4 Packing.** Nothing new was found. `PACKING.md` already has what is sourced: the BASE rig has no bag and no slider, and two pins.

## Loading, smooth detail and distant green (2027-01-01)

All *summary*: only search results were seen, none of these was opened.

- **Detail without jumps.** Slide each point to the coarser shape by distance, so the change is done before the swap: [CDLOD](https://github.com/tschie/terrain-cdlod), [Hoppe, Microsoft](https://www.microsoft.com/en-us/research/?p=151102). Built.
- **Plants far off** are painted into the ground: [Serious Sam 4](https://gpuopen.com/gdc-presentations/2019/gdc-2019-agtd2-4-million-acres-serious-sam-4.pdf), [Activision](https://advances.realtimerendering.com/s2023/Etienne%28ATVI%29-Large%20Scale%20Terrain%20Rendering%20with%20notes%20%28Advances%202023%29.pdf). Built, with the real ones' places.
- **Shaders are made while loading**, not in play: [Unreal](https://www.unrealengine.com/en-US/tech-blog/game-engines-and-shader-stuttering-unreal-engines-solution-to-the-problem), [Godot](https://docs.godotengine.org/en/stable/tutorials/performance/pipeline_compilations.html). Built.
- **Loading bars.** Studies disagree on tricks with the bar's speed, so ours is honest and steady, with something to read: [arXiv 2211.13909](https://arxiv.org/pdf/2211.13909), [Utrecht](https://dspace.library.uu.nl/bitstream/handle/1874/431886/3552327.3552329.pdf?sequence=1). Built.

## Two lead climbers, looked at frame by frame (2027-01-01)

Ric sent [Janja Garnbret and Ai Mori, lead final, Innsbruck 2024](https://youtu.be/qFMgFHFs2JQ), both on the same route side by side. Looked at as stills every 0.4 to 6 s, not as running video; arm angles are by eye from one camera, not measured. The wall's own painted angles: 15, 20, 21 and 35 degrees low down, 42 and 47 in the middle, 19 to 25 at the top. Times are the video's.

- **Holding arm straight, or so near that no bend shows**, whenever they rest, chalk, or move a foot: Garnbret 0:53, 2:19, 2:23; Mori 2:25, 4:02, 4:30, 6:00. Ric, the same day: straightest arms "should be close to 0 no", cracks too. Bent when pulling, and when locked off close to a hold (Garnbret 4:12 to 4:17, both arms).
- **One arm does the holding.** The other hangs, shakes or chalks. The body hangs off to one side of that arm, not square under both.
- **The trunk goes where the feet pull it**, often near level on the steep part (Mori 4:02, 6:00), and once with the feet above the head (Garnbret 2:43, both feet up by the hands).
- **Feet are rarely a pair:** one high and one low, a full split (Mori 4:06 to 4:14), a heel or toe up by the hands (Garnbret 0:52, 3:45), a leg out with nothing under it (Garnbret 1:23, 4:15).
- **Cutting feet:** both, on the last move. Mori latches 6:04, both feet are off by 6:05 and swing out behind; Garnbret 6:21, off by 6:22, then brings her legs back up in front. Mori's feet also come off one after the other at 3:59 and 4:04, and go straight back on.
- **Time is uneven:** stays of 20 s and more in one place, then several holds in a few seconds (Mori 3:46 to 3:54).

### The same on real rock: Bibliographie (2027-01-01)

Ric sent [Janja Garnbret on Bibliographie, 9b+, Ceuse](https://youtu.be/LCRSnXZjwY8) ("tons of footage in there of climbing outside"). The climb that succeeded is 24:30 to 28:30. Stills every 1 to 2 s there, every 8 to 13 s elsewhere, by eye; the lean of the rock was not measured.

- **Steep part: trunk near level, hanging under long arms,** feet out to the side on the rock (25:02 to 25:11, 26:33 to 26:39). Arms long between moves, bent in the pull, long again on the next hold.
- **Rest on one straight arm**, the other down to shake or chalk, hips turned (26:02 to 26:06, 27:08 to 27:09, 13:52 to 13:54).
- **A foot up by the hands** on the hard moves (25:49 to 25:54, 26:14 to 26:24), the other leg out the far side.
- **Knees turned in and out**, one hip to the rock, more often than square on to it (26:09 to 26:20).
- **Where it eases off, she climbs differently:** upright, more on her feet, a leg stepped out wide to hip height or above (27:32 to 27:36, 21:18 to 21:22).
- **Feet stayed on** in every still of that climb: cutting feet is for a move that needs it, not a habit.

## Getting over the top (2027-01-01)

For the top-out, before any of it was built. **Looked at as stills, by eye, not as running video; no sound was heard.** Times are the videos' own.

- **[Boulder Lab, topping out](https://youtu.be/FJcU_IKL6t4)**, one climber, three goes (stills every 0.8 to 1.1 s). A gym boulder with a sloping top, so not our square edges:
  - Head over the edge with the arms still bent, forearms nearly flat on the top (0:39 to 0:41, 1:14 to 1:17).
  - **One hand turns over to a palm first, the other still holding the edge** (1:18 to 1:21, 1:45 to 1:47). The elbow of the turned hand sticks up and out while she is low.
  - Chest goes forward over the hands, head well past them, and only then do the arms straighten (0:42 to 0:45, 1:47 to 1:48).
  - Hands go further in, one at a time; a foot comes up beside and behind them, body folded small, back near level (0:45 to 0:47, 1:22, 1:49).
  - Second leg follows, hands still down; hands leave last, and she rises through a stoop, back unfolding after the legs (0:48 to 0:49, 1:50 to 1:52).
  - From head over the edge to standing: about 10 s, 9 s and 9 s.
- **[Chris Schulte at Fontainebleau](https://youtu.be/oKrATkvFOck)**, real sandstone, 6:02 to 6:32, filmed from far off: a slow shuffle up to the edge, then bent double over it (6:27), hands and feet both on top (6:29), upright by 6:32. Once he goes, about 5 s.
- **[How To Mantle](https://youtu.be/dSbNqltm6Nk)**: a high foot first, other leg straight below as the counterweight (0:30 to 0:56).
- **Read:** feet as high as possible first, because feet lead the hips; on a flat ledge it is like getting out of the deep end of a pool, chest over the hands, arms straight, then a toe up to the edge, and stand up slowly ([La Fabrique Verticale](https://lafabriqueverticale.com/en/climbing-techniques-how-to-mantel/)).
- **Summary only:** keep off the knee; move a hand to make room for the foot ([UKC](https://www.ukclimbing.com/articles/page.php?id=6849), whose page would not give its text, [Climbing House](https://climbinghouse.com/how-to-mantle-technique/), [REI](https://www.rei.com/learn/expert-advice/climbing-techniques.html)).

### Cutting feet, timed (2027-01-01)

Ric, of the first throws and cuts: "Little too floaty and the cuts don't look right". Stepped through at 10 to 14 pictures a second: a tutorial filmed square from the side on a steep board (youtube SUtyz4H-QEg, three cuts), a coach cutting loose under a roof (xjhuDG7oS2g, two), and a boulderer on an overhang (71sOWdAwViM, two). Times read by eye off the frames, good to about 0.1 s.

- The hand is in the air about 0.2 to 0.25 s, and lands as the body stops rising.
- The feet are still on at the catch. They leave after it, one and then the other, 0.1 to 0.4 s later.
- From the last foot leaving to hanging straight down: about 0.35 s. The far end of the swing comes about 0.35 s after that.
- Past the bottom the legs run on behind the hips and the knees fold, heels up behind.
- Near the far end one knee drives up and that foot goes on, 1.1 to 1.5 s after the feet left; the other follows 0.3 to 0.5 s later. Never both together.
- Arms, chest and hips make one line from the hands while he swings.

Also looked at: Moonboard case studies (0ZL8elIP9uo) and campusing (HPJnUCg_JOs), too small or without feet to time.

## Scrambling (2027-01-01)

Ric: "What about scrambling?" and "The movement needs to be realistic." The slab is built; blocks, sitting and the ways down are not. Looked at as stills, by eye, without sound. Slopes are judged from the picture, not measured.

**What the game does now** (read, `body.js`): he walks upright, never using his hands, until the ground is about 52 degrees steep (`SLIDES`), slides from there to about 66 (`WALL`), and past that it is a wall.

**Straight up a smooth slab.** [Glenmore Lodge, smearing](https://youtu.be/MtFwOJieF28), an instructor with a pack on a slab of about 45 degrees, side on (1:24 to 1:34, 2:00 to 2:13, a still each half second):
- **His legs stay upright and his hips stay over his feet.** He does not lie in against the rock as a climber does. His back tips forward from the hips, about 30 to 45 degrees, more as he sets off.
- **His hands are only out in front of him**, arms nearly straight, palms or fingertips on the rock at about hip to chest height. Often only one is down and the other is free. They seem to steady him and not to pull.
- Small steps, feet pointing up the slope, heels low, a foot seldom far past the other. Very roughly a step each 0.5 to 1 s. He looks at the rock just ahead of his hands.

**Blocks, sitting and going down.** [Chase Mountains, scrambling basics](https://youtu.be/CLFSD3U1wAU):
- High step (6:57 to 7:04): hands on the rock in front at chest to head height, one foot straight up to about hip height, knee up by his chest, the other leg straight. Then his weight goes over the high foot and he stands on it.
- Going down, easy: facing out, knees well bent, sitting low, one hand back or to the side on the rock, one foot at a time (9:16 to 9:20, 9:38 to 9:47).
- Going down, steeper: he **sits and lowers himself** on his seat and feet (8:11 to 8:18).
- Going down, steeper again: he turns side on or faces in, both hands on the rock above, and reaches down with a nearly straight leg (8:28 to 8:37).
- On the gentler crest he walks down upright with no hands (9:08 to 9:12).

**Recordings of real people.** Carnegie Mellon's library, where his walk came from (`PERSON.md`), has nothing called scrambling. Eleven of the nearest were opened (Ric said yes, 2027-01-01), drawn as stick figures, and every step in them found by where a foot stands still and measured, scaled to his legs:
- 36_04, 36_13, 36_20, 36_28 (blocks) and 13_35, 14_21 (three steps): upright, arms hanging, **no hands**. 19 steps up of 0.25 to 0.5 m: 0.67 s in the air, 0.38 m up and 0.66 m on. **The hips go first**: they have done half their rise before the foot is a fifth of the way along, and all of it by two thirds. The foot goes nearly straight up, is highest a little past half way, and comes down on to the step. Back tipped 10 to 17 degrees.
- 13_33, 14_33 (a ladder): hands in front at waist to chest height, in turn with the feet; back tipped 18 to 25 degrees.
- 01_02 (climbing on a playground): the nearest to the slab. 14 steps of more than half a metre up, back tipped 31 to 36 degrees, hips 0.1 to 0.2 m behind the foot he stands on as he starts.
- 01_06, 01_08: playground too, with sitting, hanging and lowering. Not measured for those yet.
None is on a slope of bare rock, so lean, step length and the hands on a slab are from the footage above. CIMI4D and AscendMotion ([paper](https://arxiv.org/abs/2503.21268v1)) are climbing on walls, so not this; their terms were not found.

**What was built from it:** `scramble.js`, straight up, down and across a slab. `PERSON.md`, "Scrambling".

### Why feet cut, and how they come back (2027-01-01)

Ric, of the cuts above: "you cut feet genrally going for a move. And then the feet come off the wall and you hold tension to bring it back in". Looked again with that in mind, at 8 to 10 pictures a second where there was a cut:

- "Cutting Feet is Bad Technique" (youtube qDRsm19CAWk), a 45-degree-looking board square from the side, three cuts (96.7, 116.7 and 122.4 s). Every one begins with a drive for a hold. The feet come off as the hand gets there, within about 0.1 to 0.2 s. He goes out as one long piece, legs nearly straight and together; the far end is 0.7 to 1.0 s after the feet leave. In the one shown whole (116.7 s) he comes back in, and only as his hips near the wall do his knees come up and a foot go on, about 1.7 s after they left.
- Aidan Roberts on the 50-degree Schoolroom board (WlIBLWwzhxQ, 644 to 649 s): hardly any swing. He stays tight and lifts his legs back.
- A coach on a steep Kilter board (bex5jR5BORQ, 257 and 599 s) and a tutorial on body tension (MfOMBr4wB30): long reaches with the feet kept on, for comparison.

In none of them did anyone let go with both feet only to move them. Times by eye, good to about 0.1 s. "Swinging Off?" (FhCtFLxkl64) and two uncut Red River Gorge climbs were skimmed or filmed from too far off to time.

## Climbing the overhang (2027-01-01)

What was changed because of it is in `PERSON.md`, "Hips first, and weight". **Read as articles and search summaries, and photographs of two routes; no footage was watched.**

- Set the feet, move from the hips, and the hand comes last. Arms stay long between moves ([Climbfit](https://climbfit.com.au/?p=393), [REI](https://www.rei.com/learn/expert-advice/climbing-techniques)).
- On steep rock a hip turns in to the wall and that shoe pivots on to its outside edge ([Alpine Institute](https://www.alpineinstitute.com/climbing-technique-outside-edge-flag-and-drop-knee/)).
- A foot with no hold is flagged out to the side for balance ([Gripped](https://gripped.com/?p=31309)). He does, a little, since later that day.
- **Red River Gorge, looked at in photographs** of [BOHICA](https://www.mountainproject.com/route/106575756/bohica) and Flower Power, at Ric's word; the angles of the walls in them were not measured: the upper arm is one straight line from hold to shoulder, the shoulders hang well below the hands, the hips are low with the knees bent, and only the arm that pulls is bent. A coach's rule is [nearly straight, a few degrees of bend](https://www.ukclimbing.com/articles/page.php?id=12297), shoulders working (from a search summary).
- Studies judge fluency by how jerky the hips are and how long a climber stands still ([jerk](https://www.researchgate.net/publication/263816970_Climbing_Skill_and_Complexity_of_Climbing_Wall_Design_Assessment_of_Jerk_as_a_Novel_Indicator_of_Performance_Fluency), [review](https://www.frontiersin.org/journals/psychology/articles/10.3389/fpsyg.2017.01744/full)). Only summaries of these two were read.

## Still to do before building

1. Look at videos and pictures for everything marked *needs pictures*.
2. Ask Ric's brother: flaring again at once (4.3), how far over he goes in a hard turn (4.4), how fast an empty main falls (1.5), what rips do (4.6).
