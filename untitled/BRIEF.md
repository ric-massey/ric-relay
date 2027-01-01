# The brief

What this game is, for any person or LLM starting work on it. Read this first, then `README.md`, which holds the
map: where it is, what is measured, how it is made. Written 2026-12-29 from a conversation with Ric.

**"Decided" is Ric's. "Suggested" came from an LLM and he has not agreed to it.** Keep the two apart. When he
settles something, move it up with the date.

## The game in short

Moab's adventure sports, in 3D, in a browser, looking as good as we can make it. It is a game about four sports
in a real landscape, not an open world with sports sprinkled on. Ric: "its a skydiving, climbing, slackline,
highline, basejumping game. thats why moab was chosen its the adventure extreme sports."

## Decided

**Four sports, each with its own mechanics:**

| Sport | What Ric said |
|---|---|
| Skydiving | "needs to feel real (we have my brother for that)" |
| BASE jumping | "youll need to pack your chute" |
| Slackline and highline | "all the highlining youll have to rig" |
| Climbing | "youll need to put peices in": the player places their own gear |

- Hiking, biking and probably driving are in too (`README.md`). They are how you get around, not the four sports.
- **The map is a big deal**, and there will be several. Moab is the first. Climbing, places to rig highlines, and
  arches matter most in it.
- **The 3D models and animations "need to be on point."** Quality is of the most importance.
- **It plays on Ric's website, with nothing to install, using Three.js** ("i think three.js will be the way to do it").
- **Third person** (2026-12-29: "it will be third person so I will need a person model"). The person is "a normal 6 ft guy or a
  5 8 girl". Other models, such as gear, wait until he asks: the parachute rig is the first (2026-12-30, `RIG.md`).
- **Day and night** (2026-12-29: "can we get a day and night cycle?"), with the real night sky over Moab. `README.md`, "The light".
- **The quality bar** is a screenshot he sent of a first-person shooter he says was made in Three.js: a hangar with
  sun through tall windows, soft shadows, haze, dust in the air, a glossy reflecting floor, and detailed hands and
  gun, at 144 FPS. Most of its look is light. Ask Ric for the picture; it is someone else's game, so it is not in the repo.

- **Flight uses forces, not just clips** (2026-12-30): Ric requested aerodynamic torso/limb surfaces, retained angular momentum, an independently suspended canopy payload, brake and riser controls, wind and flares, and a start already under canopy. `FLIGHT.md` distinguishes the implemented reduced models from the cited research models and lists every numerical assumption. This later request adds front-riser inputs to the earlier two-toggle interface. Real data must be attributed; guessed parameters must stay labelled.

- **Space throws the pilot chute. It does not open the parachute; the pilot chute does** (2026-12-30: "when you press space bar in the air your pulling out the pilot chute not deploying the chute ... and the
  pilot shute pulls it"). Say "pilot chute" in the game's words and in code. Where this is going, in his words: "later in the game we will add static lines and rollovers and stuff like that"; and "it will be a very
  deep game".
  - **Built 2026-12-30:** the pilot chute has to have air to pull the pin. Thrown in a hop on the flat (Space twice), it comes out but the canopy stays packed: "you will throw your pilot but the chute wont
    deploy". It drags after him, and if he then falls fast enough it opens by itself. `RIG.md`, "It needs air". E picks it up (below).
  - **E picks it up, holds it and puts it away: built 2026-12-31.** "i think e will be interact and youll be able to pick up your pilot and hold it or sdomething", then "build step 2, E picks up the pilot chute". On the ground only; in the air E still rolls him. Whether E is "interact" for other things too is not settled.
  - **He packs it himself, by holding E: built 2026-12-31.** "make it so you have to walk up to the chute after you land and hold e to put it up there should be an animation of him packing it. realistically." Since later that day it is step by step with your own hand, on all three parachutes, and some mistakes cause
    trouble in the next opening: `PACKING.md`.
  - **He can pull it around, and it snags, rips or pulls him back: built 2026-12-31.** "You should be able to pull the parachute around. It just can snag on stuff and rip or pull you back if you have momentum." A ripped canopy flies worse (Ric, 2027-01-01). Open, and his to say: how is it mended?
  - **Until he packs it he is tied to it: built 2026-12-31.** "you should get stuck unless you cuttaway C but then your chute stays there and you cant deploy again you have to go get your chute and pack it."
  - Static lines and rollovers are built (2026-12-31; `RIG.md`). His brother has not been asked about them yet.

## Open, and Ric's to answer

- **How to make climbing fun.** "im not sure how to make it all fun yet specifically the climbing."
- What the goal is, if there is one. What failing costs. What a great ten minutes looks like.
- Alone or with friends.
- Whether it has to work on phones.
- The map's layout and edges (`README.md` has the current proposal).
- The name.

## Suggested, not agreed

**What ties the sports together: you set up your own safety, then trust your life to it.** Pack the chute, rig the
line, place the gear, then find out whether you did it right. A mistake should be yours and make sense afterwards.

**Climbing is decisions, not holding a button:**
- Read the rock and pick the piece that fits the crack. A good one feels solid; a bad one might hold.
- Stopping to place gear costs strength. Skipping it means a longer fall.
- Falls play out: the rope catches, or a piece rips and you drop to the next.
- The top is where you jump or rig a line, so climbing leads into the other sports.

**Computers first,** phones later if they can take it.

**Prove one sport at one cliff before finishing the whole map.** Rough shapes until it is fun, then make that place
beautiful, then grow. The sports will tell the map what it needs.

## Suggested first job: the cliff test

One real cliff at sunset, with the canyon running off behind it. No sports. You can:

1. walk to the edge and look down;
2. look out across miles of canyon;
3. put your face against the rock, and it still looks like rock.

It tests what the screenshot does not. That is a closed room with a flat floor; this game is miles of open land, and
rock seen from a foot away. **It is done when Ric looks at it and says it is good enough**, at a steady 60 frames a
second on his computer. If it is not, that is worth knowing before more map is built.

## Building it: what to know

- **Ric has not made a 3D game before.** Explain choices in plain words, and show him pictures or something to try.
- **Heights alone will not make the cliffs.** A height map cannot hold an overhang, an arch or a sheer face well.
  Those are what this game is played on, so they need real models.
- **Light first.** Sun on still rock can be worked out ahead and saved. Haze makes far land look huge for little detail.
- **Spend detail near the player:** hands, gear, the rock in reach. Load land as they move.
- **Keep the first load small;** about 50 MB before playing is a suggested limit. Big files can be served from R2, as
  the photos are, instead of the repo.
- Serve Three.js from this site, not a CDN, and add no build step without asking Ric.
- **Do not guess how real gear, rigging, packing or flying works.** Ask Ric about climbing and his brother about
  skydiving. This is a game: nothing in it should read as real instruction.
- The site's own rules are in the root `AGENTS.md`. Above all: named public landmarks only, never a place of Ric's.
- More than one LLM may be in this folder. Run `git status` first, and do not edit files another is working on.
