# KONDRITE's sound direction

What Survey should sound like, and in what order to get there. Read this
before choosing, making or wiring any music or sound. `README.md` beside it
says how files get into the game; this says what they should feel like.

## Ric's own calls (2026-11-29)

These came from Ric directly and outrank anything below.

- **Taste.** His 13 liked tracks on Epidemic Sound are 12 ambient, slow
  (50–120 BPM, most 65–100), tagged *Floating, Dreamy, Peaceful, Mysterious*,
  "Sci-Fi & Space". Curved Mirror three times. The outliers: *Particle
  Emission* (dark, strange), *Orbit* (drone), *Crossing That Bridge* (80s synth,
  suspense), *Travel To Centaurus* (ambient but driving). Fast game-style
  battle music is **not** it: the first two combat tracks were removed as "way
  too friendly". (Epidemic itself is not usable: his account is free and the
  licence does not cover a public web game. The likes are a taste guide only.)
- **Fighting music only for real danger**: "it should only play in wars and
  bosses. or when your getting close to death" (near death has since become an
  alarm over the music, below). See `boss`, `war`
  in `game/music.js`.
- **A ship's normal gun is one sound**: "gunshots from the ship if they are
  coming from the same ship and they are the normal shooting they should stay
  the same sound". See `SFX_STEADY` in `game/sound.js`.
- **Ships fit their size**: "not crazy different they should fit the ships".
  See `sizePitch`.
- **Biomes by how they feel to fly**: "it should feel claustrophobic when in
  the maze biome, it should feel sharp when in the spoke one, there should just
  be pure ambiance in the empty one". The maze is the Warrens. "The spoke one"
  is probably the Shard Field (not yet confirmed). The empty one is the Long
  Empty.
- **The title must feel like space**: the first pick (piano) did not.
  Ric then chose "Magic Space" by CodeManu (2026-11-29: "this i want
  on the main screen"). Don't swap it or add a second `title` file beside it.
- **Ric's own picks** (2026-11-29, seven from OpenGameArt): "there should be
  multiple songs for just flying around in normal space", each with "a slow
  start and not be too intense". So `flying` has several, and the ones that began
  at full level were given a fade in. "Space Walk" was first put on the war
  `front` as too much for `flying`; he moved it to `flying`. "Boarding Party"
  was picked by him for the Leviathan and "Spaceman Factory" for a boss.
- **Combat is "Constellation"** (later that day): he moved it off `flying`, and had
  "Battle Zero" and "Hard Boss Battle 1" removed. Don't bring either back.
- **Sounds come from people** (2026-11-29): "do not make sounds. make them come
  from people", and "make sure you add everyone in credits for music and sound
  effects". See README.md, "Other people's recordings".
- **2026-11-30.** Four of Joth's horror pieces removed (Leviathan's old one,
  Boneyard, Wells, Warrens). "Space Walk" and "Endless Void" to `flying`. "deep
  void needs no sound": silence. "continueing the sector also needs to have the
  lobby music". Code-made sounds replaced with recordings, "dont replace the
  normal gun". An industrial cutting rock is "a machine crushing".
- **"Out in Space" removed** (2026-11-30).
- **No station song**: "it should just stay whatever the flying song is. no need
  to change it." And the alarm "needs to go off when its the one more hit
  warning" (2026-11-30).
- **Music fades** (2026-11-29): "things should almost always fade in and out
  for music. unless its like a sneak attack".
- **Near death is an alarm**: "i think the music should continue and it should
  be an alarm", his pick, "fade out after about 10 sec".
- **His picks for places**: the three war tracks "at random", "Falling Organ"
  for pirate space ("make sure it fades in not just drops"), "A Cold Wind" for the
  Vault, "Endless Void" for the deep void ("make it pretty quiet"). The void
  "should feel like nothing". Pirate space is a queue, "your flying around end up
  in pirate space it ques the song", and "the void should work the same as pirate". Belt, Shard
  Field and Murk: "idk about #5 yet".

## The brief

Written with ChatGPT and given by Ric on 2026-11-29 ("this is from chat gpt
it should help"). Kept as given, apart from the notes in *italics* on what
has changed since. *Since it was written: `combat`'s two tracks were removed,
`war` and `danger` were added (30 cues), `click` was added (26 effect
families), and the routing points in its last section were acted on.*

Survey needs a soundtrack that can move between wonder, belonging,
uncertainty, danger, loss, and relief. Its strongest emotional thread is: you
leave somewhere that is becoming home, travel farther than feels comfortable,
find something worth risking your ship for, and try to bring it back.

### Overall musical identity

Instrumental science-fiction music for a small ship exploring an enormous
living galaxy. Spacious electronic textures, tactile machinery, restrained
melodies, and enough warmth to make inhabited places feel human. Exploration
should sustain curiosity over long journeys. Danger should emerge gradually
from that same musical world. Preserve room for solitude, ordinary work,
strange discoveries, frightening encounters, and the relief of getting home.
Music must remain comfortable through hours of repeated play.

### The music cues

| Cue | Emotional tone and musical direction |
|---|---|
| title | Invitation and possibility. A memorable, restrained theme: a galaxy waiting beyond the menu. |
| intro | Returning to a world that continued without you. Reflective, slightly unresolved, with a feeling of time passing. |
| flying | Curiosity and forward motion. The musical backbone: spacious, gently propulsive, comfortable for long flights. |
| idle | Suspension and solitude. Thin textures, long pauses, almost no beat. The world still exists while you watch. |
| station | Shelter, maintenance, and human presence. Warm, grounded, modest. Somewhere you can breathe and put things right. |
| combat | Immediate danger and maneuvering. Clear rhythmic momentum, sharp changes, controlled aggression. Leave weapon sounds intelligible. *(Ric: still moody, not "friendly"; see his taste above.)* |
| boss | A powerful presence controlling this sky. Weight, anticipation, and threat, with room to intensify once fighting begins. |
| *war* | *Added after the brief: inside a battle between the powers.* |
| leviathan | The remains of something enormous. Industrial mourning, deep metallic resonance, enclosed tension, traces of former purpose. |
| vault | Deliberate exclusion. Precise, cold, patterned suspense. Somebody built this place to keep you out; finding the way inward should feel consequential. |
| territory | An established order. Inhabited, organized, watchful. You are traveling through somebody's home and rules. |
| front | War nearby. Mobilization, uneasy waiting, interrupted stability. Sustain tension between actual battles. |
| frontier | Opportunity beyond dependable support. Open, dusty, independent, hopeful, with an exposed edge. |
| lawless | Predation and opportunism. Irregular pulses, rough textures, unstable harmony. Somebody might want what you carry. |
| void | Distance from civilization. Almost no warmth or reassurance; immense space and the awareness that help is far away. |
| ordinary | Everyday space. Neutral wonder, familiar flight, a stable baseline that lets unusual regions stand out. |
| reach | Civilization within reach. Gentler and more settled: traffic, stations, and places to recover. |
| belt | Productive concentration amid moving rock. Steady mechanical rhythm, weight, small tensions. Music for working and choosing your path. |
| shards | Sharpness and precision. Brittle textures, clipped rhythms, angular phrasing; careful movement through hazardous debris. |
| rounds | Rounded motion and hidden opportunity. Circular musical phrases, softer attacks, playful curiosity with underlying caution. |
| cloud | Beauty that conceals things. Hazy harmony, drifting layers, blurred pulses. The Violet Cloud is rich and difficult to see through. |
| murk | Unreliable information. Muffled textures, incomplete phrases, uncertain timing. Your instruments cannot give their usual reassurance. |
| boneyard | Aftermath and salvage. Worn machinery, absence, restraint, hints of lives and fights that ended here. |
| wells | Overwhelming physical forces. Slowly bending pitches, gravitational swells, tension and release; danger that can also become momentum. |
| rime | Cold isolation with useful abundance. Clear, crystalline sounds and spacious harmony. Ice can sustain a prepared explorer. |
| warrens | Confinement and navigation anxiety. Close textures, restrained pulses, limited musical space. Choosing passages and remembering the exit. *(Ric: "claustrophobic".)* |
| lanes | Travel and connection. Reliable forward rhythm, passing activity, a sense of routes used by other people. |
| works | Rare, concentrated civilization. Interlocking rhythms, machinery, commerce, many lives crossing. Greater density than an ordinary station. |
| empty | Absence that becomes unsettling. Extremely sparse, patient, potentially near-silent. Let the player feel how long nothing has appeared. *(Ric: "pure ambiance".)* |

### Moments beyond the cues

These would need routing of their own.

| Moment | Tone it needs | Best treatment |
|---|---|---|
| First departure from your broken station | Fragile independence; a small beginning | A stripped version of the main theme |
| Returning with valuable cargo | Vulnerability mixed with anticipation | Exploration music with a restrained tension pulse |
| Towing your lost ship home | Weight, exposure, determination | Slow, strained variation that resolves on recovery |
| Supplies becoming critical | Time narrowing; decisions getting harder | A subtle tension layer plus clear warning sounds |
| Drifting past guards while running dark | Held breath and careful restraint | Reduce rhythm and musical density |
| Light-drive travel | Release, speed, distance opening up | An expanded exploration variation |
| Escaping a fight | Adrenaline gradually releasing | A short transition back into travel music |
| Discovering a major landmark | Recognition, awe, or unanswered questions | A brief discovery phrase over the location's atmosphere |
| Restoring a station service | Practical achievement; home becoming functional | Related completion phrases that grow with progress |
| Completing the station | Belonging and earned possibility | A fuller statement of the home theme |
| Losing a ship | Shock, consequence, unfinished business | Brief loss phrase, then space to understand what happened |
| Recovering that ship | Relief and reclamation | A distinct recovery phrase |
| Receiving an unexplained reply or tracker lead | Personal mystery | A small recurring signal motif |

**Home deserves its own musical identity.** The six parts restore actual
station services, and the last part comes from inside the Leviathan. A home
theme could gain an instrument or harmonic layer as services return, so
progress is audible whenever you dock.

**Landmarks:** Graveyard: aftermath, an interrupted human story. Rogue world:
cold independence, a world without a sun. Last Transmission: a repeating
signal with no reassuring answer. Pale Dot: distant curiosity growing into
recognition and scale. The Wall: expectation that never quite resolves (the
wormhole failed to open). Supernebula: expansive, overwhelming beauty. NODE 01:
unfamiliar intelligence or purpose, a precise unresolved signature. Leviathan:
dead industrial grandeur. Vault: guarded intention and the tension of finding
a route inward.

**Factions, as related motifs:** Cordon: orderly rhythm, disciplined signals,
infrastructure and authority. Hallow Line: patient, older-sounding textures,
independence, long memory. Morrow Compact: polished motion, commerce,
confidence, underlying calculation. Unaligned traffic: plain, practical,
familiar working life. Pirates: rough, interrupted, opportunistic variations.

**Bosses share a theme and change its behavior:** Warlord, overwhelming
volleys. Corsair, fast attacks and sudden gaps. Admiral, mass and discipline.
Warden, persistent pursuit. Salvage Queen, industrial scale and swarming
activity.

### Sound effects

Music alone won't finish Survey. The ship needs to feel like a machine you
inhabit, and actions need sounds you can recognize without reading the screen.

| Family | Required sound character |
|---|---|
| laser | Compact cannon pulse; comfortable through constant firing |
| beam | A clearly different, industrial weapon report |
| scatter | A broad, clustered blast |
| seeker | A missile launching with propulsion behind it |
| lance | A powerful, precise discharge with weight |
| shot | Currently a shared activation sound; several uses need separation |
| hit | A hit on another object or ship |
| hurt | An unmistakable impact on your hull |
| shield | Energy absorbing a strike |
| hullzero | A clear warning that the next hit is lethal |
| rock | Short, satisfying mineral fracture |
| tink | A small projectile striking solid cover |
| boom | A localized detonation |
| explode | Major ship destruction, scaled to the hull |
| fizz | A small device expiring or shutting down |
| warp | Spatial transition |
| thrust | Currently used for the grapple's pull |
| pickup | Quiet material collection |
| alarm | An immediate threat notification |
| dock | Clamps engaging; physical arrival |
| message | A transmission addressed to you |
| click | Quiet interface response |
| start | Currently shared by purchases and several activations |
| win | Currently shared by many rewards and successes |
| lose | Currently shared by several failures and transitions |

**The larger problem is that different meanings share one effect.** A scanner
pulse, burner activation and drone launch can all use `shot`. EMP uses `hit`.
Purchases, cloaking and decoys can use `start`. Distinct feedback would make
those actions much clearer.

**Sound events to add or separate:**

| System | Sounds it needs |
|---|---|
| Normal flight | Engine ignition, thrust under load, release into coasting, subtle maneuvering thrusters, engine shutdown |
| Hull identity | Light craft with quick, higher mechanical voices; heavy ships with slower, deeper machinery |
| Light drive | Engagement, spool-up, sustained travel, manual disengagement, forced interruption |
| Gravity encounters | Increasing ship strain, dangerous proximity warning, release from a slingshot |
| Scanner | Outgoing pulse, restrained returning echoes, a distinctive important discovery |
| Tractor equipment | Engagement, active collection, release; individual pickups kept quiet |
| Grapple | Launch, successful attachment, loaded pull, release |
| Towing | Coupling, strain, damage to the connection, line breaking, deliberate release, successful recovery |
| Silent running | Systems powering down, cloak activation, cloak ending or being broken |
| EMP | Electrical discharge, affected systems cutting out, recovery |
| Decoy | Deployment and expiration |
| Mines | Deployment, arming, detonation, expiration |
| Brood bay | Bay opening or launch, small drone propulsion, impact, expiration |
| Corsair burner | A forceful propulsion kick with a short declining tail |
| Weapons | Distinct reports for the war fan, swarm, and burst charge where existing families do not convey them |
| Defenses | Shield recharge and armor damage clearly separated |
| Collisions | Light contact, scraping, hard collision; rock and metal should feel different |
| Salvage | Breaking rock, stripping wreckage, opening a cache, collecting an ordinary material, finding a rare part |
| Cargo | Hold reaching capacity, cargo ejection, physical unloading |
| Life support | Low water, low food, depleted supplies, restored supplies |
| Resource gathering | Ice collection, melter operating, atmospheric water collection |
| Stations and worlds | Docking, undocking, landing, takeoff, repair activity |
| Equipment | Purchase, installation starting, installation finishing, removal, crafting completion |
| Trade and jobs | Sale, job acceptance, delivery completion, job lapse |
| Chart and almanac | Pin placement/removal, destination selection, new entry, major unlock |
| Interface | Selection, confirmation, back/cancel, unavailable action, destructive-action arming |
| Communications | Direct-message arrival, lead arrival; general news should remain restrained |
| Death and return | Destruction, loss acknowledgement, respawn, recovered belongings or hull |

These don't all need unrelated recordings: a small set of coherent families
can make many variations. But purchase confirmation, hull damage and scanner
activation should be distinguishable. **Some silences are deliberate and
stay:** an empty equipment slot or a device still on cooldown makes no beep.
Constantly sounding every state would make a long Survey exhausting.

### Ambience

A quiet ambience layer beneath the music: the cockpit's faint power and
machinery; occupied stations (ventilation, generators, docking machinery);
the home station, with restored services joining the sound; trade lanes and
the Works reflecting visible traffic; the Leviathan's old systems and
structural resonance; the Vault's controlled machinery and repeating
signature; the Warrens' close resonance and contact sounds; interference in
the Murk; the Deep Void and Long Empty stripping it back to your own ship;
signals and wormholes with identities tied to their source and distance.
That needs sustained, changing sound; the current system plays short sounds,
so an engine recording dropped in will not make a responsive engine loop.

### Routing

*Both points here were acted on, 2026-11-29: the biome now comes before whose
sky it is, and a boss's sky without a fight is `lair`, not `boss`.*

Only one music cue plays at a time. Territory type took priority over biome,
so if every territory cue received a file, many biome tracks would be hidden
during normal flight. And boss began in a boss's territory, so an intense
battle track could start before combat does. For a finished soundtrack: give
the biome the main exploration identity, express faction ownership more
lightly, preserve landmark themes, and let combat intensity respond to actual
danger. Boss approach and boss combat deserve different intensity levels.

### Priority order

1. Make the ship, scanner, warnings and equipment readable by sound.
2. Strengthen the contrast between ordinary flight, home, danger and isolation.
3. Give the Leviathan, the Vault and the other discoveries recognizable identities.
4. Finish biome coverage and adjust the routing so it can actually be heard.
5. Add progression phrases, faction motifs and boss variations.
6. Audition everything in long sessions, especially mining, repeated firing,
   low supplies, towing, and transitions between regions.

The sound is finished when a player can hear what their ship is doing, what
kind of place they're in, what needs attention, and why getting home feels
different from leaving it.
