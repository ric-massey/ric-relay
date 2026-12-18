# Generating sounds with ElevenLabs: the brief

Ric, 2026-12-04: AI-generated sounds may fill gaps in the catacombs' sound, **"not synth"**:
no oscillators or procedural audio, only sounds generated from a description. This file is the
work list for a Claude session with the ElevenLabs MCP server connected. It says what to make,
the prompt and length for each, and how the files reach the listening room.

What prompted the full list (Ric, same day): "most footsteps are fine but alot of them bother me
and im sure some can be better and the skelitons need clacking and they need a scream and the push
of the coffin top needs a sound … i dont want any sounds missed". So this covers three things,
found by reading the code (`rules/` events, `sounds/sounds.js` cues, `sounds/sound-scene.js`):

- **Sounds the game already asks for that have no recording.** They are wired but play nothing.
- **Things that happen with no sound at all.**
- **Sounds that play but are weak**: too short, or one clip reused for very different things.

**Everything generated here is a candidate.** Nothing goes into gameplay until Ric has heard it
on the listening page and picked a take. A new cue for a silent event also needs one line wiring
it in `sounds/sounds.js`. The **Hangs on** column says which event or phase to wire it to.

## Status (2026-12-05)

Everything recorded is now generated too (Ric: "tbh if you could change the souldns that arent generated too that woukd
be awesome"), batch E's footsteps included, now in play: `REMADE` in `sounds/sounds.js`, 112 cues, credited with their
prompts in `sounds/CREDITS.md`. Kept as they were: the floor and title music and the spoken "Stop". The Seven has three
new sounds (`seven-ball`, `seven-screech` in three takes, `seven-music`) and new legs. **Prompts from here on are long
and detailed** (Ric: "make sure all the sounds you generate have a pretty deep prompt please"): the material, the
space, what makes it, what to leave out, up to the model's 450-character limit. Ric has not heard any of these yet; the
listening room plays them beside the recordings.

## Status (2026-12-04, evening)

Generated through the API directly (the MCP server did not connect that session), and wired straight into play for a
playtest at Ric's word: batches A (but `skeleton-walk` as a multi-step take only on the glimpse, and no `skeleton-run`),
B, C, D, F (not `chest-open`), G (`crawl` and `coat-scrape` made but not wired: crawling and squeezing share one drag by
Ric's earlier call), and G2. Batch E (footsteps) and `skeleton-run` are made as listening-room candidates, not in play. Not made: H (exit music). The README's "The scarier King's Crown"
lists where each is wired.

## Setup (done 2026-12-04)

- The server is ElevenLabs' official `elevenlabs-mcp`, installed with `uv tool install`. It runs
  through `~/.local/bin/elevenlabs-mcp-keychain`, which reads the API key from the macOS Keychain
  (service `elevenlabs-api`). The key is never in a config file or this repo.
- It is registered as `elevenlabs` in Claude Code (user scope) and in the Claude desktop app.
- Files land in `catacombs/sound-sources/files/elevenlabs/` (gitignored, like every
  downloaded source).

## Rules for the session doing this

1. **Use only `text_to_sound_effects`** (and `compose_music` for batch H), plus
   `check_subscription` to read the credit balance. The server can also clone voices, run voice
   agents and **make phone calls**. Never call those.
2. **Check the balance first, then make one sound, then check again.** That measures the real
   cost per sound. There are 107 cues here. One take each is roughly 9,000 to 21,000 credits, so the free
   plan may not cover it: **work through the batches in order** and stop to tell Ric before running
   out. Batches A to D come first.
3. **One take of every cue first** (Ric, 2026-12-04: "what if we just do 1. and ill go back
   through … for the ones i dont like"). He listens, then names the cues he doesn't like, and only
   those get one or two more takes with the same or a reworded prompt. Name the files
   `<cue>-<take>.mp3`, for example `skeleton-scream-1.mp3`, then `-2`, `-3` for retakes. Rename
   them after saving if the tool names them itself.
4. **The tool's lengths are 0.5 to 5 seconds.** For a loop, make one 5-second piece with
   `loop: true`.
5. **Footsteps are made as a run of steps, not one step.** Ask for 4 to 6 steps in 3 to 4
   seconds. The build cuts single contacts out on detected onsets ("Making and checking sounds"
   in the README), which gives several variants per take.
6. **Keep it dry**: close, no music, no added reverb, unless the prompt asks for space. The game
   places sounds by distance and direction itself.
7. **Write down what was made**: in `files/elevenlabs/log.json`, one row per file with the cue,
   take, prompt, duration, loop, date and credits used. That log becomes the manifest entries
   and credits below.
8. **No voices speaking words.** The cast's lines are text by Ric's decision (SOUND-CHECKLIST.md,
   "Source status"). Screams, breaths, rasps and whimpers are fine.

## Batch A: skeletons (Ric asked by name)

Every skeleton is the `bones` kind in `rules/mobs.js`: the wall dead, the skull-wall trap's three,
and the King (`king: true`). Today they have one 0.3 s `bone-step`, a 1.2 s `bones-rattle` when they
hit, and no voice.

| Cue | Length | Prompt | Hangs on |
|---|---|---|---|
| `skeleton-walk` | 4 s | A walking human skeleton, dry bones clacking and knocking together with every step, bony feet on stone, loose joints rattling, 5 steps | `bones` footsteps (replaces `bone-step`) |
| `skeleton-run` | 3 s | A skeleton running fast on stone, rapid frantic bone clatter, clacking joints, 6 quick steps | `bones` footsteps while chasing |
| `skeleton-idle` | 3 s, loop | A standing skeleton swaying, faint irregular clicks of loose bones and a jaw chattering, close | while a `bones` stands near the player |
| `skeleton-scream` | 2 s | An inhuman scream from a skeleton with no throat, dry airless rattling shriek, harsh and broken, bone teeth clattering, horror | `bones` turning to chase, and its close-ups 15 and 45 |
| `skeleton-attack` | 1 s | A skeleton lunging and striking, sharp bony swipe and clack of bone on flesh | `bones` attack (beside `bones-rattle`) |
| `skeleton-rise` | 3 s | A skeleton pulling itself out of a wall of stacked skulls and bones, bones sliding and dropping, grinding, clattering | the wall dead coming out (`walls`, `skulltrap`) |
| `skeleton-collapse` | 2 s | A skeleton struck down and collapsing in a heap on a stone floor, bones scattering and clattering, skull rolling | a `bones` killed |
| `jaw-clack` | 1 s | A skull's jaw snapping shut twice, dry hard bone click, close | small accent, any skeleton near |

## Batch B: the King's Crown, as it is built

These happen in the game today (`rules/crown.js`). Right now all four stone moments (the niche,
the catches, the plaque slab and the coffin lid) play the same 2.9 s `stone-grind`, and taking the
crown, the bone door and the King getting up play nothing.

| Cue | Length | Prompt | Hangs on |
|---|---|---|---|
| `lid-push` | 5 s | A man pushing a heavy lead coffin lid off a stone sarcophagus, slow grinding scrape building, then the lid tipping and crashing down onto the stone floor | `lid` (lasts the push, `T.push` 1.8 s, then the fall) |
| `niche-open` | 3 s | A carved stone block sliding back into a wall of skulls, dry stone scrape, then dust and small bones trickling | `niche` |
| `slab-open` | 4 s | A large stone slab in a rubble wall grinding inward and dropping into a hidden room, heavy thud, sand pouring | `slab` |
| `catches-turn` | 2 s | A hidden stone mechanism clicking and grinding inside a wall, old iron catch giving way | `catches` |
| `bone-door` | 4 s | A wall of stacked skulls and bones splitting open, bones sliding and tumbling to the floor, dust | `bonedoor` |
| `crown-take` | 1.5 s | Lifting a gold crown from a skeleton's skull in a coffin, soft metallic scrape, a pearl drop clicking, then cloth as it goes into a bag | `crowntaken` |
| `king-rise` | 4 s | A dead king's skeleton sitting up in a stone coffin, bones creaking and grinding, rotten cloth tearing, a skull turning | the King getting up |
| `torch-crackle` | 5 s, loop | Close wall torch of pitch-soaked rags burning in a stone crypt, warm steady crackle with small pops, no wind, no music | the crypt's four torches |

## Batch C: wired but silent (the game already asks for these)

Each is a cue in `sounds/sounds.js` with no recording, so it plays nothing today. Once a take is
picked it only needs its file; no wiring.

| Cue | Length | Prompt |
|---|---|---|
| `acolyte-cry` | 5 s, loop | A young man quietly sobbing as he walks in a stone tunnel, broken breaths and sniffs, no words, some distance away |
| `wire-cut` | 1 s | A blade cutting through a taut old telephone cable, sharp snap and the wire whipping loose |
| `lady-scream` | 3 s | A woman's ghostly scream echoing through stone tunnels, high and anguished, fading, no words |
| `lady-step` | 1 s | One light soft step of a dancer's slipper on stone, with a faint rustle of a long dress |
| `mare-ride` | 5 s, loop | Close heavy breathing of a man pinned down in the dark, strained, panicked, a weight on his chest, no words |
| `mare-shatter` | 2 s | Something made of shadow and glass shattering apart in a beam of light, brittle crack and a rush of air fading |
| `choir-louder` | 4 s | A choir of voices swelling suddenly louder and harsher in a stone chamber, dissonant, no words |
| `swallowed-inside` | 5 s, loop | Inside something wet and closing, muffled heartbeat-like squeezing, wet flesh pressing, dull and claustrophobic |

## Batch D: things that happen with no sound

| Cue | Length | Prompt | Hangs on |
|---|---|---|---|
| `thing-dies` | 3 s | A large inhuman creature dying, a ragged wet screech collapsing into a heavy body falling on stone | `thingdies` |
| `buried-dies` | 3 s | A man made of mud and stone collapsing, rock and wet earth crumbling and sliding down | `buriedies` |
| `cataphile-dies` | 2 s | A man hit hard and falling dead on a stone floor, a short gasp and a heavy body fall | `catadies` |
| `acolyte-dies` | 2 s | A young man's last cry cut short, body falling on stone | `acolytedies` |
| `priest-dies` | 3 s | An old priest falling, a hand bell dropping and rolling on stone, a last breath | `priestdies` |
| `hooded-dies` | 2 s | A man in heavy robes falling, a rifle clattering on stone | `hooddies` |
| `cataphile-hit` | 1 s | A man punched hard, grunt of pain, no words | `catahit` |
| `reload` | 2 s | Loading single rounds into an old revolver, brass clicks, cylinder turning | `loading` |
| `lantern-lit` | 2 s | An oil lantern lit from a match, small whoomph of the wick catching and the glass chimney clicking shut | `lit` |
| `throw` | 1 s | Throwing a small object hard, quick whoosh of an arm and cloth | `threw` / `thrown` |
| `knocked-down` | 1.5 s | A man knocked off his feet onto a stone floor, heavy fall, breath knocked out, gear rattling | `struck` |
| `get-up` | 2 s | A man getting up off a stone floor, grunt, boots scraping, gear settling | `up` |
| `manhole` | 3 s | A heavy cast-iron manhole cover dragged aside on a street at night, iron grinding on stone | not played since 2026-12-13 (Ric: the sliding sound going in; the rungs are the descent); kept for the listening room |
| `mare-comes` | 3 s | Something unseen settling in the dark, a low creak and a slow exhale very close, no voice | `marecomes` |
| `mare-off` | 2 s | A weight lifting off, a sharp gasp for air, no words | `mareoff` / `mareran` |
| `wisp-turns` | 2 s | A faint floating light turning toward you, a soft rising airy whisper and a glassy shimmer, eerie | `wispturns` |
| `thing-flees` | 2 s | A large creature scrambling away fast on stone, claws scraping, hiss | `glimpse` |
| `operator-touch` | 2 s | A telephone line crackling with a loud electric snap and a burst of static, jolting | `optouch`, close-up 48 |
| `hooded-sting` | 1.5 s | A sudden low drone and muffled chant swell, horror sting, no words | close-up 8 (the hooded men) |
| `lady-sting` | 2 s | A cold breath of air and a soft distant female wail rising, ghostly sting, no words | close-up 20 (the White Lady) |

## Batch E: footsteps, all of them again

Ric: "most footsteps are fine but alot of them bother me". He hasn't said which, so make a fresh set
of every one, to hear side by side with what plays now on the listening page. The players' steps
are cut from `<floor>-walk` / `<floor>-run`; careful steps today are the walking cuts played
quieter.

| Cue | Length | Prompt |
|---|---|---|
| `dust-walk` | 4 s | Footsteps in leather boots walking on dusty limestone grit in a quiet tunnel, soft crunch, 5 steps |
| `dust-run` | 3 s | Running footsteps in boots on dusty limestone grit, quick crunches, 6 steps |
| `dust-careful` | 4 s | Slow careful footsteps in leather boots on dusty limestone grit, light heel-to-toe, 4 steps |
| `stone-walk` | 4 s | Footsteps in leather boots walking on bare limestone floor in a quiet tunnel, solid soft contacts, 5 steps |
| `stone-run` | 3 s | Running footsteps in boots on a limestone tunnel floor, sharp contacts, 6 steps |
| `stone-careful` | 4 s | Slow careful footsteps in leather boots on bare limestone, quiet, 4 steps |
| `concrete-walk` | 4 s | Footsteps in boots on a concrete bunker floor, hard with a slight reflection, 5 steps |
| `concrete-run` | 3 s | Running in boots on concrete in a narrow bunker corridor, sharp short echo, 6 steps |
| `concrete-careful` | 4 s | Slow careful footsteps in boots on a concrete bunker floor, quiet, 4 steps |
| `mud-walk` | 4 s | Walking in boots through thick sticky mud, wet suction as each boot lifts, 4 steps |
| `mud-run` | 3 s | Running in boots through thick mud, heavy wet slaps and squelches, 5 steps |
| `mud-careful` | 4 s | Slow careful steps through thick sticky mud in boots, wet suction, 3 steps |
| `mud-pull` | 2 s | A single boot pulled free of thick sucking mud, wet squelch and release |
| `water-walk` | 4 s | Wading in boots through shin-deep water in a stone tunnel, sloshing, 4 steps |
| `water-run` | 3 s | Running through shin-deep water in boots, big splashes, 5 steps |
| `water-careful` | 4 s | Slow careful wading through shin-deep still water, gentle sloshing, 3 steps |
| `water-in` | 2 s | Stepping from dry stone into shin-deep water in boots, one splash then a slosh |
| `water-out` | 2 s | Stepping out of shin-deep water onto dry stone in boots, dripping, wet squelch |
| `wet-boots-stone` | 4 s | Wet squelching boots walking on dry stone after leaving water, 5 steps |
| `run-stop` | 1.5 s | A runner in boots skidding to a stop on gritty stone, short scrape and scuff |

The cast's footsteps:

| Cue | Length | Prompt |
|---|---|---|
| `thing-step` | 4 s | A large unseen creature moving on all fours on stone, heavy hands and clawed feet, uneven, 5 steps |
| `buried-step` | 4 s | A man made of mud and stone walking, heavy wet crumbling footfalls, grit falling, 4 steps |
| `wax-step` | 4 s | A wax figure walking stiffly on stone, soft heavy waxy thuds, slight squeak, 4 steps |
| `acolyte-step` | 4 s | Bare feet walking on cold stone, soft slaps, 5 steps |
| `hooded-step` | 4 s | A man in heavy robes and boots walking slowly on stone, robe swishing, 4 steps |
| `demon-step` | 4 s | Something huge with hooves walking on stone, heavy hard clops and scrapes, 4 steps |
| `ankou-step` | 4 s | An old man in wooden clogs walking slowly on stone, hollow knocks, 4 steps |
| `operator-steps` | 4 s | Work boots walking on a concrete floor, steady, 5 steps |
| `operator-run` | 3 s | Work boots running on concrete, fast and heavy, 6 steps |
| `red-step` | 3 s | Small quick bare footsteps of a child running on stone, light patter, 8 steps |
| `mare-step` | 3 s | Hooves galloping on stone in a tunnel, close, fast, 6 beats |
| `wisp-step` | 3 s | Light soft footsteps on dust that seem to follow you, faint, 5 steps |
| `seven-legs` | 3 s, loop | Many thin spindly legs scratching and skittering fast on stone, like a huge insect |

## Batch F: weak sounds that play now

| Cue | Length | Prompt | Why |
|---|---|---|---|
| `flame-out` | 2 s | A candle or torch flame sputtering and going out with a soft hiss | today's clip is 0.14 s |
| `body-fall` | 2 s | A man's body falling onto a stone floor, heavy thud, gear and a backpack hitting stone | the player dying; make a second choice |
| `hurt` | 1 s | A man grunting in sudden pain, sharp, no words | the player hurt; 0.3 s today |
| `punch` | 1 s | A hard punch landing on a body, dull meaty thud | |
| `swing` | 1 s | A heavy weapon swung hard through the air, deep whoosh | |
| `grit` | 2 s | Small grit and sand trickling down a rock wall, close and quiet | |
| `chest-open` | 2 s | An old wooden chest with iron fittings opened, stiff hinge creak and the lid knocking back, close | the chest still has no chosen sound (SOUND-CHECKLIST.md) |

## Batch G: the squeeze, the pack, and the scarier crown (proposal)

| Cue | Length | Prompt |
|---|---|---|
| `squeeze-exhale` | 2 s | One controlled exhale by a man squeezing through a tight rock gap, strained, close, no voice |
| `coat-scrape` | 3 s | A heavy canvas coat scraping slowly along a rough limestone wall, close |
| `crawl` | 4 s, loop | A man crawling on hands and knees over gritty stone, cloth dragging, pack scraping |
| `crawl-bones` | 4 s, loop | Crawling on hands and knees under a heap of old bones, bones clicking and shifting |
| `pack-walk` | 4 s, loop | A canvas backpack with straps and buckles moving on someone's back while walking, soft rustle |
| `pack-run` | 4 s, loop | A canvas backpack bouncing on a runner's back, straps and buckles jostling |

The rest of this batch is for [HORROR.md](HORROR.md)'s scarier King's Crown. It is a proposal and
not yet agreed; make these only so Ric can hear the idea.

| Cue | Length | Prompt |
|---|---|---|
| `crown-clink` | 1 s | A small gold crown with a hanging pearl jolted inside a cloth pack, a single soft metallic clink |
| `king-breath` | 3 s | Dry rasping breath forced through bare teeth and a ribcage with no throat, broken and irregular, a bony jaw clack, inhuman, no voice |
| `deep-thud` | 2 s | A single deep heavy stone block set down far below underground, muffled through rock, low and short |
| `rock-knocks` | 4 s | Three slow knocks from inside solid rock, muffled bone on stone, the third knock late |
| `bones-stacked` | 5 s | Old dry bones being stacked slowly one at a time in a dark passage some distance away, long gaps |
| `coffin-air` | 2 s | A slow faint breath of stale air escaping a coffin opened after centuries, soft hiss, no voice |
| `wall-rattle` | 5 s | A wave of old bones rattling inside a wall of stacked skulls, moving along the wall, dry and irregular |

## Batch G2: found on a second look

The puzzle screens (`draw/crown.js`) play nothing when you use them, every weapon lands with the
same `punch`, all three guns share one `gunshot`, and an empty gun's click is only words on screen.

| Cue | Length | Prompt | Hangs on |
|---|---|---|---|
| `plaque-stone` | 1.5 s | A carved stone letter block pushed into a rubble wall, heavy stone sliding in and settling with a dull knock | each stone pressed on the plaque (the right one stays silent past its press, Ric: "it shouldn't say that it does") |
| `skull-tap` | 1 s | Fingers pressing a skull set in a wall of skulls, dry hollow bone knock, a little grit | each skull chosen on the skull wall |
| `gun-empty` | 1 s | Pulling the trigger on an empty old revolver, dry metallic click, close | `click` |
| `pistol-shot` | 2 s | A single shot from an old pistol in a stone tunnel, sharp crack with a short echo | the pistol (today all guns share `gunshot`) |
| `rifle-shot` | 2 s | A single shot from an old bolt-action rifle in a stone tunnel, louder deep crack and long echo | the rifle |
| `revolver-shot` | 2 s | A single shot from an old revolver in a stone tunnel, heavy crack, short echo | the revolver |
| `hit-blade` | 1 s | A knife or hatchet slashing into a body, quick wet cut | knife, hatchet hits |
| `hit-blunt` | 1 s | A wooden bat or iron crowbar hitting a body hard, heavy thud with a crack | bat, crowbar hits |
| `hit-sledge` | 1.5 s | A sledgehammer smashing into a body, huge heavy impact, the man thrown to the floor | sledgehammer hits |
| `water-flow` | 5 s, loop | Water running steadily along a channel in a stone tunnel, quiet trickle and gurgle, some distance away | near running water (the drips are the only water sound today) |

## Batch I: HORROR-2's third man and Court of Miracles (generated and in the game, 2026-12-06)

For [HORROR-2.md](HORROR-2.md)'s third pass (2026-12-06; Ric: "good sound which will need to be generated"). Nothing
of these two monsters was built when this was written; on 2026-12-06 (Ric: "horror 2 in catacombs needs to be started
and completed please") every cue was generated, two or three takes each, and wired in (`sounds/sounds.js`,
`sounds/sound-scene.js`; credits in `sounds/CREDITS.md`). They are in the game for the playtest, and any take can still
be swapped from the listening room. Written to the studies in
that file: rough and irregular for anything that should frighten (N30), the scrape in the 2 to 5 kHz band (N13),
instant onsets for the hits (N14), three takes of every quiet sign because quiet signs wear off fastest (N26), and
dry with no added room, because the game places every sound and makes "behind you" itself (N15). Rule 8 holds: the
begging is murmured, never words that can be made out.

| Cue | Length | Prompt | Hangs on |
|---|---|---|---|
| `tm-shovel-far` | 5 s, 3 takes | A lone man digging with an old iron spade in loose gravel and limestone rubble, heard far away through solid rock deep underground: four or five uneven strokes, the blade biting grit, gravel sliding off the spade, a long pause, two more strokes. Heavily muffled and dull, as if through metres of stone. No voice, no breathing, no music, no wind, no room echo. Irregular rhythm, never even. | the third man's sign in Build, shared by everybody near (third pass) |
| `tm-dig-wall` | 5 s, 3 takes | Someone digging inside the stone wall right beside the listener, as if tunnelling through the rock a hand's width away: short scraping spade strokes into packed earth and grit, small stones trickling down inside the wall, muffled by limestone but close and intimate. Uneven strokes that stop and start. No voice, no breathing, no music, no room echo. | the digging that keeps pace with you, only for the player he is on |
| `tm-scrape` | 1.5 s, 3 takes | One slow scrape of a rusted iron shovel blade dragged across a limestone floor right behind the listener: harsh grating metal on stone, piercing in the upper mids around 2 to 5 kilohertz, with a dry gritty edge. Starts instantly with no fade in and stops dead. Very close and dry, no room echo, no voice, no music. | once a visit, behind you, only in the dark (N13, N14) |
| `tm-steps-extra` | 4 s, 2 takes | Heavy old leather work boots walking slowly on gritty stone, five steps, each a fraction of a second late as if following someone, and now and then the faint drag of an iron spade held low touching the floor. Quiet and close, slightly muffled. No voice, no breathing, no music, no room echo. | "One set too many", the group event |
| `tm-earth-pack` | 1 s, 2 takes | A handful of wet earth and grit dropped into a canvas backpack: a soft heavy pat, then a trickle of fine gravel sliding down inside the fabric. Close, quiet and dry. No voice, no music. | the third man's ending, the earth left in your pack (P7) |
| `court-beg-far` | 5 s, 3 takes | Several old beggars murmuring under their breath somewhere far off along a stone ossuary gallery: low pleading mumbles too faint to make out a single word, cracked old voices overlapping, a dry cough, a wet sniff, a sigh, all dulled by distance and stone. No clear speech, no music, no wind. | the Court's sign in Build, shared, always from behind |
| `court-cup` | 2 s, 3 takes | A few old copper coins rattled in a dented tin cup held out by a shaking hand: three short uneven shakes, a thin metallic jingle and the cup's hollow clank, in a dry stone passage some distance behind the listener. No voice, no music, no room echo. | while they are on you and your light is away, nearer each time |
| `court-crutch` | 1.5 s, 3 takes | A heavy old wooden crutch dropped and falling flat onto a stone floor in an empty underground gallery: one sudden hard crack of wood on stone with no fade in, a small bounce and a short clattering roll, then silence. Dry and sharp. No voice, no music. | each time one of the Court stands (N14) |
| `court-beg-ear` | 3 s, 2 takes | Many cracked old voices begging in harsh rasping whispers right at the listener's ear from every side at once: rough and grating, like screams held in the throat, overlapping, desperate and greedy, breath hitting the microphone, no words that can be made out. Very close and dry, ending abruptly. No music, no room echo. | the Court's ending, in the dark, before the blow (N30: rough) |
| `court-blow` | 1 s, 2 takes | One dull heavy blow of a wooden crutch striking a man's shoulder in the dark: a thick padded thud with a crack of wood, and the short breath knocked out of him, no words. Sudden, close and dry. No music, no room echo. | the Court's one blow |
| `court-coin-pack` | 1 s, 2 takes | A single small old copper coin dropping into a canvas backpack and clinking once against something metal inside, with a tiny rustle of the fabric. Close and quiet. No voice, no music. | the sou in your pack after the Court |

## Batch J: the wisp and the red one, remade (generated and in the game, 2026-12-06)

`red-breath` was refused by ElevenLabs' moderation (a child breathing) and is not made; the rummaging plays alone.
The rest went in as batch I did (`sounds/generated/`, `sounds.js`).

For [HORROR-2.md](HORROR-2.md), "The wisp and the red one, made frightening" (2026-12-06; Ric: "sounds built for
them"). Same rules as batch I. The wisp's footsteps are **not** generated: they are the player's own footstep sounds
played in step with them, which is the point. `wisp-turns` replaces today's take. The giggle is a child's laugh, no
words (rule 8). The hand and the face are pictures first: their sounds start on the picture's first frame (HORROR-2,
"Made well").

| Cue | Length | Prompt | Hangs on |
|---|---|---|---|
| `wisp-click-far` | 1 s, 3 takes | The click of an old metal flashlight being switched on somewhere ahead in a pitch-dark stone tunnel, some distance away: one small dry mechanical click of a thumb switch and the faint tick of the bulb's filament, nothing else. Slightly muffled by distance, short, no room echo added. No voice, no music, no hum. | the wisp's sign, shared by everybody near |
| `wisp-turns` | 2 s, 3 takes | A person close in front of the listener turning round slowly on a gritty stone floor: the slow scuff of boots pivoting, the rustle of a heavy canvas coat and the creak of pack straps, then one soft wet click where a mouth should be, as if lips with no face parted. Very close, dry, intimate. No voice, no breathing, no music. | the double turning round (replaces today's take) |
| `wisp-white` | 2 s, 2 takes | A sudden blinding flash heard as sound: an instant harsh high ringing like tinnitus after a bang, rough and buzzing, piercing in the upper mids, starting with no fade in at full strength and slowly thinning away to nothing over two seconds. No explosion, no voice, no music. | the white, when it holds its light in your eyes (N14) |
| `red-patter-far` | 3 s, 3 takes | Small bare feet pattering quickly over gritty stone somewhere behind the listener in a dark tunnel, a few fast light steps like a small child running on tiptoe, then stopping dead. Soft skin slaps and tiny grit crunches, uneven and hurried. Some distance away, slightly muffled. No voice, no breathing, no music. | the red one's sign, shared by everybody near |
| `red-giggle-far` | 2 s, 3 takes | A small child's single breathy giggle far away down a stone tunnel, quiet and short, cut off abruptly in the middle as if a hand covered the mouth. Thin, slightly rough and airy, heavily dulled by distance and stone. No words, no music, no other voices. | the red one's sign, sometimes (N38) |
| `red-unzip-slow` | 4 s, 2 takes | A canvas backpack being unzipped very slowly and carefully by small fingers, right behind the listener: the coarse metal zip teeth parting one by one in a long uneven pull, stopping, then a little more. Very close, dry and intimate, the fabric creaking under the pull. No voice, no breathing, no music, no room echo. | your pack opened behind you while you are busy |
| `red-rummage` | 4 s, 2 takes | Small hands rummaging inside an open canvas backpack right behind the listener: things inside shifted and knocking softly, a tin, a candle stub, cloth, paper rustling, quick and nervous, stopping and starting. Very close and dry, at waist height. No voice, no music, no room echo. | the second visit, the end |
| `red-breath` | 3 s, 2 takes | Quick shallow breathing of a small child very close behind the listener at waist height, through the mouth, excited and secretive, a faint wet catch in the throat, uneven. Intimate and dry. No words, no giggle, no music, no room echo. | the second visit, with the rummaging |
| `red-bolt` | 2 s, 3 takes | Small bare feet sprinting away impossibly fast over gritty stone from right beside the listener into a long tunnel: a burst of rapid slapping steps that starts instantly at full speed and races off into the distance, fading within two seconds. Dry, no voice, no music. | the one look, as it runs |
| `red-hand-out` | 1 s, 3 takes | A small hand snatching something and whipping up out of the mouth of an open canvas backpack right in front of the listener: the tiny knock of an object in the pack, then one fast dry rasp of skin and fingernails dragged over coarse canvas and the flick of the flap, starting instantly and over in a fraction of a second, then nothing. Very close and dry. No voice, no squeak, no music, no room echo. | his hand whipping out as you open your pack (Ric's idea; the picture and the sound start on the same frame) |
| `red-face-pass` | 1.5 s, 3 takes | Something small crouched behind an open canvas backpack darting past it from one side to the other: a quick scuff of bare feet and knees on gritty stone, a brush of skin against the canvas, and one held breath let out through the nose through a smile, like a giggle kept in, then small bare feet running off fast. Very close, dry and intimate. No words, no music, no room echo. | his face sliding past behind your pack, the second visit (Ric's idea) |
| `red-tooth` | 1 s, 2 takes | A single small milk tooth dropped into a canvas backpack and clicking once against a tin inside, a tiny hard bony tick, with the faintest rustle of fabric. Very close and quiet. No voice, no music. | the tooth found in your pack |

## Batch K: the Borrowed's three lines (asked for and made 2026-12-16)

Ric: "if he is haunting you and you open the crypt before you go in you hear running footsteps and his whispering
'dont go in there' / when you get close to exits he doesnt run up he yells from far away - 'Dont leave me' / instead of
i got you he should say - 'I'm behind you'". The same designed voice as `borrowed-got` (sounds/CREDITS.md, "The
Borrowed's voice": reuse that voice id if it is still in the ElevenLabs account, else design it again from the same
description). Three takes each, to the listening room first; Ric picks. Cut, mono 22.05 kHz, faded, -16 LUFS, the words
checked back with speech-to-text, as `borrowed-got` was.

| Cue | Line | How |
|---|---|---|
| `borrowed-behind` | "I'm behind you." | at your ear, slow and pleased, the same closeness as "I got you"; replaces `borrowed-got` where he reaches you (sounds.js `igotyou`) |
| `borrowed-crypt` | "Don't go in there." | a whisper, urgent and breathless after a run, close; plays as his running steps reach you at the Rue d'Enfer plaque (`borrowedcall` crypt; the file name is from when it was the crypt) |
| `borrowed-leave` | "Don't leave me." | yelled from far off down a tunnel, raw and pleading, not menacing; dry, the game adds the distance (`borrowedcall` leave) |

Made the same day: three takes of each in the voice saved as "Catacombs - The Borrowed" (its prompts and tags are in
sounds/CREDITS.md), all three in play at random (`GENERATED` in `sounds.js`); `igotyou` plays `borrowed-behind` now.
Ric said to finish it, so they went in rather than waiting as candidates; drop a take he doesn't like from that list.

## Batch L: the third man's mound (asked for and made 2026-12-17)

Ric: "A sound will need to be made as well", heard by "Anyone within 20m", and "add in a rumble sound to be put in when
the mound appears". Three takes each, 2.5 to 3 s, prompts in sounds/CREDITS.md; cut to the onset, mono 22.05 kHz, a
0.4 s fade out, about -20 LUFS (a touch over the digging, -22 to -24). Ric picked one of each the
same day (take 1 of the rumble, 2 of the mound, 3 of its fall), now each cue's only take, `-1`; the rest were dropped.
He kept take 3 of `tm-shovel-far` too, and `tm-scrape` was taken out ("Remove scrape sound").

| Cue | Hangs on |
|---|---|
| `tm-rumble` | `thirdmound`, at once, with the `tremor` shake |
| `tm-mound` | `thirdmound`, 150 ms after the rumble |
| `tm-mound-fall` | `thirdmoundfall` (the candle out, however) |

## Batch H (only if Ric asks): music for leaving

The exit music is the one sound decision Ric has left open (SOUND-CHECKLIST.md, "Source status").
Use `compose_music`, instrumental only (`force_instrumental: true`), about 90 s, two or three ideas:

- Slow solo cello and distant piano, relief after fear, sparse, cold night air, minor turning to major at the end
- Quiet low strings and a single held organ note fading in, solemn, like walking out of a church at night

## Deliberately silent: don't fill these

- **La Voisin** (close-up 11) is silent with text, and **the ending** is silent after the hall
  bell (Ric, 2026-12-01).
- **Cataphiles don't talk** (they mostly ignore you), and nobody speaks words.
- **Menu and paper events** (`read`, `confession`, `decoded`, `piece`, `points`, `traded`, `full`,
  and the like) already have the paper, pack and page sounds, or are only messages.

## Getting them onto the listening page

The build reads only sources listed in `sound-sources/manifest.json`, checked by SHA-256. To add
the files:

1. **A manifest entry per cue**, starting at **S194** (S193 is the last today). Copy the shape of
   S191. Set `creator` to "ElevenLabs Sound Effects (generated)", `source_url` to the
   ElevenLabs Sound Effects page, `license` to the terms of the plan Ric is on (his account
   plan decides whether he may publish them), and add a `generated` block holding the prompt,
   duration, loop, model and date from `log.json`. Under `file`, give each take's path and its
   `sha256`.
2. **Add them as candidates, not cues**, in `tools/build-sounds.py`, the way S191 to S193 (the
   whimpers) are added: mono, 22.05 kHz, `group` set to the cue name, so a generated take sits
   beside the clip that plays now. Then run
   `python catacombs/tools/build-sounds.py --ffmpeg /opt/homebrew/bin/ffmpeg`. It
   rewrites `sounds/library.js` and `sounds/candidates/edits.json`; never edit those by hand.
3. **Credit them** in `sounds/CREDITS.md` with the tool, prompt and date, so a generated sound
   is never passed off as a recording.
4. Run `node catacombs/test/sounds.test.mjs`, open `catacombs/sounds/listen.html`,
   and tell Ric which groups to listen to. He picks takes. Wiring a picked take into gameplay is
   a separate step after that, following "Making and checking sounds" in the game's README. The
   rules only report what happened; the sound never changes the world (`sounds/sound-scene.js`).
