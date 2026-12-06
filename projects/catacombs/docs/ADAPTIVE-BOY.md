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

## Still to decide

- What happens in the children's room, what the children do, and what the encounter means.
- The boy's nature, appearance, name, vulnerability and response to attacks or being caught.
- Which floors he can visit, the room's location and how this relates to the treasure runs.
- How early the learning begins, how often he appears and how long he leaves players alone.
- Whether "different voices" means emotional deliveries, distinct identities, or both; exact
  lines and how those sounds are produced. Calling for his mom and laughing are established.
- Which observations matter most, how confidence changes and how quickly he adapts again.
- How long learned behavior persists: within a visit, across death or re-entry, in saved
  worlds, or across separate games. No persistence policy has been chosen.
- How he chooses a target or reacts when several players approach and retreat differently.
- Whether other mobs eventually adapt too. Ric requested learning from their encounters;
  changing those mobs' own behavior is a separate decision.

The next implementation should be designed from this brief with those choices made explicitly.
The request on 2026-12-05 was to record the idea in a file; no gameplay was changed for it.
