# Generating sounds with ElevenLabs: the brief

Ric, 2026-12-04: AI-generated sounds may fill gaps in the catacombs' sound, **"not synth"**:
no oscillators or procedural audio, only sounds generated from a description. This file is the
work list for a Claude session with the ElevenLabs MCP server connected. It says what to make,
the prompt and length for each, and how the files reach the listening room.

**Everything generated here is a candidate.** Nothing goes into gameplay until Ric has heard it
on the listening page and picked a take. Batch A is for the King's Crown plan in
[HORROR.md](HORROR.md), which is a proposal and not yet agreed. Make those sounds so he can hear
them, not because the plan is settled.

## Setup (done 2026-12-04)

- The server is ElevenLabs' official `elevenlabs-mcp`, installed with `uv tool install`. It runs
  through `~/.local/bin/elevenlabs-mcp-keychain`, which reads the API key from the macOS Keychain
  (service `elevenlabs-api`). The key is never in a config file or this repo.
- It is registered as `elevenlabs` in Claude Code (user scope) and in the Claude desktop app.
- Files land in `projects/catacombs/sound-sources/files/elevenlabs/` (gitignored, like every
  downloaded source).

## Rules for the session doing this

1. **Use only `text_to_sound_effects`** (and `compose_music` for batch C), plus
   `check_subscription` to read the credit balance. The server can also clone voices, run voice
   agents and **make phone calls**. Never call those.
2. **Check the balance first, then make one sound, then check again.** That measures the real
   cost per sound. Stop and tell Ric before going past the credits he has.
3. **Three takes of every cue** (send the same prompt three times), so there is a choice.
   Name the files `<cue>-<take>.mp3`, for example `torch-crackle-2.mp3`. Rename them after
   saving if the tool names them itself.
4. **The tool's limit is 5 seconds.** For anything longer, make one 5-second piece with
   `loop: true`; the game can repeat it.
5. **Keep it dry**: close, no music, no added reverb, unless the prompt below asks for space.
   The game places sounds by distance and direction itself.
6. **Write down what was made**: in `files/elevenlabs/log.json`, one row per file with the cue,
   take, prompt, duration, loop, date and credits used. That log becomes the manifest entries
   and credits below.
7. **No voices speaking words.** The cast's lines are text by Ric's decision (SOUND-CHECKLIST.md,
   "Source status"). Breaths, rasps and whimpers are fine.

## Batch A: the King's Crown (HORROR.md, "New recordings to find")

| Cue | Length | Prompt |
|---|---|---|
| `torch-crackle` | 5 s, loop | Close wall torch of pitch-soaked rags burning in a stone crypt, warm steady crackle with small pops, no wind, no music |
| `slab-grind` | 5 s | A heavy lead coffin lid slowly dragged across a stone sarcophagus, deep grinding scrape, uneven, stopping and starting, very heavy |
| `crown-clink` | 1 s | A small gold crown with a hanging pearl jolted once inside a cloth pack, a single soft metallic clink and tiny rattle, close |
| `king-breath` | 3 s | Dry rasping breath forced through bare teeth and a ribcage with no throat, broken and irregular, a dry bony jaw clack, inhuman, no voice, no growl |
| `deep-thud` | 2 s | A single deep heavy stone block set down far below underground, felt more than heard, muffled through rock, low and short |
| `rock-knocks` | 4 s | Three slow knocks from inside solid rock, muffled bone on stone, the third knock late |
| `bones-stacked` | 5 s | Old dry bones being stacked slowly one at a time in a dark stone passage some distance away, long gaps between each bone |
| `coffin-air` | 2 s | A slow faint breath of stale air escaping a coffin opened after centuries, soft hiss, no voice |
| `torch-out` | 2 s | A torch flame sputtering and dying with a hiss, last flicker, in a quiet stone room |
| `wall-rattle` | 5 s | A wave of old bones rattling inside a wall of stacked skulls and bones, moving along the wall, dry and irregular |

## Batch B: gaps in what already plays

The game plays something for each of these today, but the checklist marks the recording as a
stand-in. Section names are from [SOUND-CHECKLIST.md](SOUND-CHECKLIST.md).

| Cue | Length | Prompt | Checklist section |
|---|---|---|---|
| `careful-dust` | 4 s | Slow careful footsteps in leather boots on dusty limestone grit in a quiet tunnel, light heel-to-toe, soft crunch | Footsteps on different ground |
| `careful-stone` | 4 s | Slow careful footsteps in leather boots on bare limestone floor, quiet soft contacts, tunnel | Footsteps on different ground |
| `careful-concrete` | 4 s | Slow careful footsteps in boots on a concrete bunker floor, quiet, slight hard reflection | Footsteps on different ground |
| `run-concrete` | 4 s | Running footsteps in boots on concrete in a narrow underground bunker corridor, sharp short echo | Footsteps on different ground |
| `mud-careful` | 4 s | Slow careful steps through thick sticky mud in boots, wet suction as each boot lifts | Footsteps on different ground |
| `mud-pull` | 2 s | A single boot pulled free of thick sucking mud, wet squelch and release | Footsteps on different ground |
| `wade-careful` | 4 s | Slow careful wading through shin-deep still water in boots in a stone tunnel, gentle sloshing | Footsteps on different ground |
| `water-in` | 2 s | Stepping from dry stone into shin-deep water in boots, one splash then a slosh | Footsteps on different ground |
| `water-out` | 2 s | Stepping out of shin-deep water onto dry stone in boots, dripping, wet squelch on stone | Footsteps on different ground |
| `wet-boots-stone` | 4 s | Wet squelching boots walking on dry stone after leaving water, water squeezing out of the soles | Footsteps on different ground |
| `run-stop` | 1.5 s | A runner in boots skidding to a stop on gritty stone, short scrape and scuff | Footsteps on different ground |
| `chest-open` | 2 s | An old wooden chest with iron fittings opened, stiff hinge creak and the lid knocking back, close | All eleven container types |
| `squeeze-exhale` | 2 s | One controlled exhale through the mouth by a man squeezing through a tight rock gap, strained, close, no voice | Squeezing and crawling |
| `coat-scrape` | 3 s | A heavy canvas coat scraping slowly along a rough limestone wall, close | Squeezing and crawling |
| `wall-grit` | 2 s | Small grit and sand trickling down a rock wall after being brushed, close and quiet | Squeezing and crawling |
| `pack-walk` | 4 s, loop | A canvas backpack with straps and buckles moving on someone's back while walking, soft rhythmic rustle | Clothing and carried equipment |
| `pack-run` | 4 s, loop | A canvas backpack bouncing on a runner's back, straps and buckles jostling, louder rhythmic rustle | Clothing and carried equipment |

## Batch C (optional): music for leaving

The exit music is the one sound decision Ric has left open (SOUND-CHECKLIST.md, "Source status").
Make it only if he asks. Use `compose_music`, instrumental only (`force_instrumental: true`), about
90 s, two or three different ideas, for example:

- Slow solo cello and distant piano, relief after fear, sparse, cold night air, minor turning to major at the end
- Quiet low strings and a single held organ note fading in, solemn, like walking out of a church at night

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
   whimpers) are added: mono, 22.05 kHz, `group` set to the cue name. Then run
   `python projects/catacombs/tools/build-sounds.py --ffmpeg /opt/homebrew/bin/ffmpeg`. It
   rewrites `sounds/library.js` and `sounds/candidates/edits.json`; never edit those by hand.
3. **Credit them** in `sounds/CREDITS.md` with the tool, prompt and date, so a generated sound
   is never passed off as a recording.
4. Run `node projects/catacombs/test/sounds.test.mjs`, open `projects/catacombs/sounds/listen.html`,
   and tell Ric which groups to listen to. He picks takes. Wiring a picked take into gameplay is
   a separate step after that, following "Making and checking sounds" in the game's README.
