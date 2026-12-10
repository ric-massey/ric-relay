# The boy who learns the player

Design brief, 2026-12-05. Recorded at Ric's request: "Make a file of what I want it to do".
This records the intended behavior; it is not an implementation or a claim that the feature exists.

## The idea

A little boy is somewhere in the catacombs. He laughs and calls for his mom. If a player runs
toward him, he runs away laughing, leading them toward a room with a bunch of children.

He learns how that particular player behaves. If they keep running away from him, he changes
where he appears so that their retreat turns them toward the same room. Following him and
avoiding him can both serve his purpose.

The learning starts early and continues in the background. It includes the player's reactions
to other mobs, so the boy can already have some understanding of them before their encounters
with him develop. He also tries different voices or vocal deliveries to discover what gets a
response from that person.

Ric's starting point was the eerie: something present that should not be there, or something
expected that is missing. Spirits, cataphiles and dead bodies already belong to this setting.
The child is the chosen presence that feels out of place. The encounter must work in the
game's top-down 2D view, through a recognizable figure, movement, positioning and sound.

## What Ric wants

- **A little boy:** laughter and calling for his mom are part of the encounter.
- **A destination:** he leads the player to a room containing a group of children.
- **Chasing leads toward the room:** when approached at a run, he flees laughing along a route
  toward it.
- **Fleeing can also lead toward the room:** when a player repeatedly avoids him, he appears
  in places that encourage them to turn or retreat toward it instead.
- **Learning specific to the player:** his tactics change with their demonstrated behavior.
- **An early, gradual beginning:** start with a few encounters or cues and build knowledge as
  the player engages or disengages. Exact timing and frequency are not chosen.
- **Learning beyond the boy:** notice how the player treats other mobs, including running
  past them or stopping out of curiosity.
- **Testing voices:** try different voices or deliveries, observe the response and use that
  information in later encounters. The voice range and production method are not chosen.
- **Continuing adaptation:** a player who changes their behavior should give the system new
  information, rather than being assigned one permanent playstyle at the beginning.

Ric: "What if the game learned your playstyle specifically."

Ric: "What if he was built to even make certain voices to see how you responded."

Ric: "Even other mobs and how you reacted to those. If you ran past them. If you stopped and
were curious."

## How it should feel

The boy's behavior should develop across encounters. A player may first approach because he
sounds lost, chase because he runs, or flee because his presence frightens them. Over time he
gets better at using the response that moves that person toward his destination.

The intended discovery is that the encounter has been responding to the player's habits.
Different players should be able to describe different experiences with the same boy.
The background learning should produce observable changes in play, rather than merely storing
statistics that never affect him.

## Suggested observations and responses

These are ways to develop the requested behavior, not additional decisions made by Ric.

| Observation | What the boy could try next |
|---|---|
| Runs toward him | Flee along a reachable route toward the children's room |
| Runs away from him | Appear on the side of a junction that encourages retreat toward the room |
| Stops and watches | Wait at a distance, then withdraw when the player commits to approaching |
| Investigates a voice | Use another call farther along the route |
| Ignores laughter but approaches a distressed call | Favor the distressed delivery in later encounters |
| Runs past other mobs | Try sound or a different position instead of relying on a figure in the path |
| Stops to investigate unfamiliar mobs | Give them an opportunity to observe or approach the boy |
| Stops responding to a previously effective tactic | Try another tactic and update what seems to work |

Observe the actual result: whether the player turned toward the cue, stopped, approached,
followed, retreated, or progressed toward the room. A voice attracting attention and a voice
successfully leading someone are different outcomes.

An illustrative sequence: a player ignores early laughter but stops when the boy calls for
his mom. Later he uses that call more often. When the player begins avoiding him, he changes
his position at suitable junctions so their chosen escape route leads closer to the children.
This is an example of the desired adaptation, not a required script or encounter count.

## Suggested implementation principles

The discussion established that this is feasible with a small local behavior system. A
possible implementation is a record of observations and confidence per player, plus a set of
authored tactics whose selection changes according to their results. An external AI service
or live speech generation is not required. The exact algorithm remains to be designed.

- Learn from repeated evidence and allow uncertainty. One retreat does not establish a
  permanent trait, and a player's response to one mob need not predict their response to all.
- Account for context: injury, another pursuer, blocked routes and other immediate goals can
  explain running or stopping. Do not automatically treat every action as a reaction to him.
- Only count an encounter as an opportunity to respond when the player could see or hear the
  relevant cue. A call they could not hear provides no evidence that they ignored it.
- Use real, reachable routes through the fixed map. Choose suitable junctions and approaches;
  wait when the geography offers no useful way to steer someone.
- Preserve the player's ability to refuse, stop, change direction or escape. The boy's
  attempts can fail. Repeated unavoidable steering would make the adaptation feel forced.
- Keep the work lightweight. The existing project rules prohibit digging a whole floor to
  find placements. Any implementation must respect the rules/view split and multiplayer's
  deterministic world, saves and shared physical actors.
- Multiplayer needs individual learning records, while players still share one world.
  Target selection and conflicting reactions need a design before implementation.

## Decided later the same day

Ric, in conversation on 2026-12-05. These settle part of "Still to decide" below.

- **Why he adapts at all.** Ric: "if you follow him. You get brought to a horrific room. So the
  next time you play. If you don't follow and instead run away you still end up in the horrific
  room." The adaptation exists to beat what the player learned from the last game, so **his
  memory of a player lasts across games**, not only within one.
- **The steering should go unnoticed.** Ric: "I almost don't want them to notice. I just want
  them to be directed to a certain location the room." The boy himself is seen; that his
  appearances are aimed should not be. Any realisation comes afterwards, in the room.
- **Ignoring him is the escape.** Ric: "Ignored or rusher would be how you don't get caught by
  his trap." Running away is a reaction, and he uses it. Only a player who keeps their own course
  and pace through his cues stays out. That escape must stay real: a player who gives him nothing
  loses his interest, and he never switches to something that cannot be avoided.

- **He is on floor 3.** Ric: "I'm thinking he should be on floor 3. Floor 2 should have the
  borrowed and skeletons and stuff." So the children's room, and the trap area round it, are on
  floor 3's fixed quarry, which `plan()` in `ground.js` can read without digging. The same
  message proposed that each floor has a main boss with a few others; whether the boy is floor
  3's boss, and how that sits with the King, is not decided.

The ladder this makes across games: follow him and be led in; run from him and be driven in
anyway; ignore him and walk free.

### What follows from those (proposed, not decided)

- **Where the memory lives.** In the player's browser, entering the world when they join as an
  action through `act`, like their name and clothes, so every machine runs the same boy and
  multiplayer stays in lockstep. A different browser, or cleared storage, meets a boy who knows
  nothing. No accounts, by the game's rule.
- **A trap, not a chase.** Leading a follower is close to certain: they walk his path. Driving a
  runner is weaker, because they choose each turn. So the room sits off the main ways, at the end
  of an area whose ways drain into it, like a fish trap. For a player expected to run, he waits
  until they are inside its mouth and appears behind them, so running carries them deeper; at the
  junctions after that he shows himself down the branches that lead away. A follower can be led
  from farther off. A true ignorer walks through the mouth and out again.
- **Voices are how he gets past someone ignoring him**: laughing first, then crying, then calling
  for his mom. A hesitation at any of them is a reaction, and a way in.
- **Measured before it is tuned**, with bot players on the real ground, the way `test/meet.mjs`
  measures walkers: a follower, a runner, a freezer, a true ignorer and a half-ignorer who slows for
  crying. The first three should mostly reach the room, the true ignorer almost never, the
  half-ignorer some of the time. Each result is the others' control: an ignorer caught means he is
  unfair, a follower missed means he is broken. The runner's rate is the open question: it depends
  most on how well the trap area is chosen.

Still open from that conversation: whether anything in the game hints that ignoring works (a
scrawl like "don't answer him"), and in multiplayer whether he leads away the one who reacts and
splits the group.

## Still to decide

- What happens in the children's room, what the children do, and what the encounter means.
- The boy's nature, appearance, name, vulnerability and response to attacks or being caught.
- Where on floor 3 the room is, whether he ever leaves floor 3, and how this relates to the
  treasure runs.
- How early the learning begins, how often he appears and how long he leaves players alone.
- Whether "different voices" means emotional deliveries, distinct identities, or both; exact
  lines and how those sounds are produced. Calling for his mom and laughing are established.
- Which observations matter most, how confidence changes and how quickly he adapts again.
- Persistence across games is decided (above); how long it lasts, and whether he ever forgets a
  player, is not.
- How he chooses a target or reacts when several players approach and retreat differently.
- Whether he replaces the wisp, which already leads players off and is beaten by not following
  (`docs/CAST-AND-FEAR.md`, point 4), or how the two are kept clearly different.
- Whether other mobs eventually adapt too. Ric requested learning from their encounters;
  changing those mobs' own behavior is a separate decision.

**Parked until the King's Crown is completely finished** (Ric, 2026-12-06: "I'm not saying the boy is what
I want to do rn. … I'm just trying to completely finish the kings crown first").

The next implementation should be designed from this brief with those choices made explicitly.
The request on 2026-12-05 was to record the idea in a file; no gameplay was changed for it, or
for the decisions recorded later that day.
