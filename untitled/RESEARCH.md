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
- **4.3 Flare, up, flare.**
  - **Ric is right that it dives.** Letting the toggles up quickly starts a "flight cycle": it surges ahead and dives. Getting over that takes **4 to 8 s**; letting up over 3 to 4 s avoids it ([USPA 5-9](https://www.uspa.org/sim/5-9), read).
  - **The stall is likely but not proved.** The same page says pulling too abruptly can stall a wing at speed, more suddenly than a slow stall, in turns and dives. No page read describes flaring again at once. Ask his brother.
  - Measured in the game, after a 1.5 s flare:

    | Hands up for | Most he sinks meanwhile | Least he sinks in the second flare | Half stalled after |
    |---|---|---|---|
    | 0.3 s | 2.5 m/s | 2.6 m/s (hardly a flare) | not within 2.5 s |
    | 0.7 s | 4.6 | 1.9 | 2.4 s |
    | 1.5 s | 6.9 | 0.6 | 2.2 s |
    | 4 s | 6.9 | 0.5 | 2.0 s |

    So it already dives, and flaring again at once already does little. What is missing is the quick stall.
- **4.4 Hard turn.** More toggle means a faster turn and more height lost; a hard spiral about doubles a big canopy's rate of descent, and his body swings out from under it ([USPA 5-9](https://www.uspa.org/sim/5-9), read; [Skydive Mag](https://www.skydivemag.com/new?p=16639), summary). Measured with one toggle right down for 5 s: the BASE wing leans 30 degrees and sinks 4.2 m/s where it was 4.0, so it hardly dives at all. The skydiving main: 44 degrees, 4.9. How far over a body really goes was not found in numbers: *needs pictures.*
- **4.5 Stall.** At first it feels like tipping back in a chair. Held 5 to 6 s, it folds to a bow tie and the air leaves it ([USPA E](https://www.uspa.org/skydiveschool/e), read). Stalled on the rear risers, the back takes a "hot dog bun" shape (USPA 5-9, read). So Ric's banana, still full, fits the first seconds, and the bow tie is what comes after if it is held. Keep both, in that order. *Needs pictures.*
- **4.6 Rips.** Measured: rips from dragging it change nothing in the air. The sum for it exists (`costs()` in `cutaway.js`) and works for holes made in the air, but a new jump's canopy is never given the old rips. USPA calls a hole big enough for your head, or any hole you can see sky through in the bottom skin, reason to cut away ([USPA videos](https://uspa.org/VRvideos), summary). No descent rates for ripped canopies were found.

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

## Cliff tops (2027-01-01)

From seven photographs Ric took or picked. Only looked at, nothing measured; sizes are guesses by the people and cars in them.

- The top is flat or nearly so right up to the edge, then breaks at once into a sheer wall. It does not slope over.
- A hard layer, about 1 to 3 m thick, stands out over softer rock worn back under it, in places by several metres. Often there is a second, shorter layer below.
- Broken edges are square: blocks have come away along the joints and left corners and steps.
- The rock at Arches is different: rounded domes with no such edge.

Built: `capOf()` and `crisp` in `rock.js`.

## Still to do before building

1. Look at videos and pictures for everything marked *needs pictures*.
2. Ask Ric's brother: flaring again at once (4.3), how far over he goes in a hard turn (4.4), how fast an empty main falls (1.5), what rips do (4.6).
