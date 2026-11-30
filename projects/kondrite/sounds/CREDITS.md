# Where the sounds came from

Every file in `sfx/` and `music/` gets a line here: where it came from and its
licence. `node scan.mjs` adds a line with question marks for each new file; fill
them in before pushing, because a push is a publish. CC0 needs no credit, but
write it down anyway so nobody has to wonder later. Nothing marked NC
(non-commercial) or ND (no derivatives).

Each source is written `"Title" by Maker, from URL, licence: X`, because
`node credits.mjs` reads them to write `credits.html`, the page that thanks
everybody. Run it after changing a line here; test/sound-files.js checks.

The five guns at the top of this folder (`laser-*.wav`) are made by
`make-lasers.py` and are the game's own.

- `music/boss-delta.mp3` — "DELTA" by tomcat, from https://opengameart.org/content/delta, licence: CC-BY 4.0 — credit required: "DELTA" by tomcat, CC BY 4.0, https://opengameart.org/content/delta (re-encoded to MP3, levelled)
- `music/cloud-the-surreal-truth.mp3` — "The Surreal Truth (Ambience Pack 1 — Sci Fi Horror)" by Joth, from https://opengameart.org/content/ambience-pack-1-sci-fi-horror, licence: CC0
- `music/empty-post-apocalyptic-wastelands.mp3` — "Post Apocalyptic Wastelands (Horror Atmosphere)" by Juhani Junkala / SubspaceAudio, from https://opengameart.org/content/horror-atmosphere, licence: CC0
- `music/flying-cosmic-navigation.mp3` — "Cosmic Navigation (loop)" by Synth-thetic, from https://opengameart.org/content/cosmic-navigation, licence: CC0
- `music/idle-ambient-relaxing-loop.mp3` — "Ambient Relaxing Loop" by isaiah658, from https://opengameart.org/content/ambient-relaxing-loop, licence: CC0
- `music/lanes-outer-space-loop.mp3` — "Outer Space Loop" by wipics, from https://opengameart.org/content/outer-space-loop, licence: CC0
- `music/rime-space-echo.mp3` — "Space Echo" by Centurion_of_war, from https://opengameart.org/content/space-echo, licence: CC0
- `music/station-synthwave-15k.mp3` — "Calm Ambient 2 (Synthwave 15k)" by The Cynic Project / cynicmusic, from https://opengameart.org/content/calm-ambient-2-synthwave-15k, licence: CC0
- `music/title-magic-space.mp3` — "Magic Space" by CodeManu, from https://opengameart.org/content/magic-space, licence: CC0. Ric's pick for the main screen (2026-11-29), in place of "Out There".
- `music/works-menu-chill.mp3` — "Menu Chill Music" by etrock, from https://opengameart.org/content/menu-chill-music, licence: CC0

All music was re-encoded to 128 kbps MP3 with silence trimmed and loudness levelled (2026-11-29).
- `sfx/alarm-1.wav` — "Interface Sounds" by Kenney, from https://kenney.nl/assets/interface-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/beam-1.wav` — "68 Workshop Sounds" by Bart Kelsey, from https://opengameart.org/content/68-workshop-sounds, licence: CC0; with "Steam release sounds" by Bart Kelsey, from https://opengameart.org/content/steam-release-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/beam-2.wav` — "68 Workshop Sounds" by Bart Kelsey, from https://opengameart.org/content/68-workshop-sounds, licence: CC0; with "Steam release sounds" by Bart Kelsey, from https://opengameart.org/content/steam-release-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/beam-3.wav` — "68 Workshop Sounds" by Bart Kelsey, from https://opengameart.org/content/68-workshop-sounds, licence: CC0; with "Steam release sounds" by Bart Kelsey, from https://opengameart.org/content/steam-release-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/boom-1.wav` — "25 CC0 bang / firework SFX" by rubberduck, from https://opengameart.org/content/25-cc0-bang-firework-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/boom-2.wav` — "25 CC0 bang / firework SFX" by rubberduck, from https://opengameart.org/content/25-cc0-bang-firework-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/click-1.wav` — "Interface Sounds" by Kenney, from https://kenney.nl/assets/interface-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/click-2.wav` — "Interface Sounds" by Kenney, from https://kenney.nl/assets/interface-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/dock-1.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0; with "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/dock-2.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0; with "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/explode-1.wav` — "Muffled Distant Explosion" by NenadSimic, from https://opengameart.org/content/muffled-distant-explosion, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/explode-2.wav` — "rock_breaking" by Blender Foundation (submitted by Lamoot), from https://opengameart.org/content/rockbreaking, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/hit-1.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/hit-2.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/hit-3.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/hurt-1.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/hurt-2.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/lance-1.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/lance-2.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/laser-1.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled). Pitched down about three semitones (Ric, 2026-11-29: "deepen the laser a bit").
- `sfx/laser-2.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled). Pitched down about three semitones (Ric, 2026-11-29: "deepen the laser a bit").
- `sfx/laser-3.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled). Pitched down about three semitones (Ric, 2026-11-29: "deepen the laser a bit").
- `sfx/message-1.wav` — "Interface Sounds" by Kenney, from https://kenney.nl/assets/interface-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/rock-1.wav` — "Breaking Rock" by themightyglider, from https://opengameart.org/content/breaking-rock, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/rock-2.wav` — "80 CC0 RPG SFX" by rubberduck, from https://opengameart.org/content/80-cc0-rpg-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/rock-3.wav` — "75 CC0 breaking / falling / hit sfx" by rubberduck, from https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/scatter-1.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/scatter-2.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/seeker-1.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/seeker-2.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/shield-1.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/shield-2.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/shot-1.wav` — "Interface Sounds" by Kenney, from https://kenney.nl/assets/interface-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/shot-2.wav` — "Interface Sounds" by Kenney, from https://kenney.nl/assets/interface-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/tink-1.wav` — "75 CC0 breaking / falling / hit sfx" by rubberduck, from https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx, licence: CC0; with "Fire Crackling" by AntumDeluge, from https://opengameart.org/content/fire-crackling, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/tink-2.wav` — "75 CC0 breaking / falling / hit sfx" by rubberduck, from https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx, licence: CC0; with "Fire Crackling" by AntumDeluge, from https://opengameart.org/content/fire-crackling, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/tink-3.wav` — "80 CC0 RPG SFX" by rubberduck, from https://opengameart.org/content/80-cc0-rpg-sfx, licence: CC0; with "Fire Crackling" by AntumDeluge, from https://opengameart.org/content/fire-crackling, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/warp-1.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/warp-2.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0 (changed here: cut and levelled).

The sound effects were trimmed, converted to mono WAV and peak-levelled (2026-11-29); which Kenney file each one came from is in the commit that added them.
- `sfx/undock-1.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0; with "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/undock-2.wav` — "Sci-fi Sounds" by Kenney, from https://kenney.nl/assets/sci-fi-sounds, licence: CC0; with "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/deny-1.wav` — "100 CC0 metal and wood SFX" by rubberduck, from https://opengameart.org/content/100-cc0-metal-and-wood-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/fizz-1.wav` — "Steam release sounds" by Bart Kelsey, from https://opengameart.org/content/steam-release-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/fizz-2.wav` — "Steam release sounds" by Bart Kelsey, from https://opengameart.org/content/steam-release-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/hullzero-1.wav` — "Gonk Gong" by dklon, from https://opengameart.org/content/gonk-gong, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/lose-1.wav` — "Wind Loop" by InspectorJ (www.jshaw.co.uk), looped by AntumDeluge, from https://opengameart.org/content/wind-loop, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/pickup-1.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/pickup-2.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/pickup-3.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/pickup-4.wav` — "Impact Sounds" by Kenney, from https://kenney.nl/assets/impact-sounds, licence: CC0 (changed here: cut and levelled).
- `sfx/start-1.wav` — "SFX - Circuit breaker" by Cleyton Kauffman, from https://opengameart.org/content/sfx-circuit-breaker, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/start-2.wav` — "SFX - Circuit breaker" by Cleyton Kauffman, from https://opengameart.org/content/sfx-circuit-breaker, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/thrust-1.wav` — "Chain winch sounds" by Bart Kelsey, from https://opengameart.org/content/chain-winch-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/thrust-2.wav` — "Chain winch sounds" by Bart Kelsey, from https://opengameart.org/content/chain-winch-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/win-1.wav` — "Glass Bell Sounds" by Hansjörg Malthaner (Varkalandar, http://opengameart.org/users/varkalandar), from https://opengameart.org/content/glass-bell-sounds, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/win-2.wav` — "Glass Bell Sounds" by Hansjörg Malthaner (Varkalandar, http://opengameart.org/users/varkalandar), from https://opengameart.org/content/glass-bell-sounds, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/fit-1.wav` — "Moving Boulder" by themightyglider, from https://opengameart.org/content/moving-boulder, licence: CC0; with "Metal Impact Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/metal-impact-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/fit-2.wav` — "75 CC0 breaking / falling / hit sfx" by rubberduck, from https://opengameart.org/content/75-cc0-breaking-falling-hit-sfx, licence: CC0; with "Metal Impact Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/metal-impact-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/wormhole-1.wav` — "Wind Loop" by InspectorJ (www.jshaw.co.uk), looped by AntumDeluge, from https://opengameart.org/content/wind-loop, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/); with "Muffled Distant Explosion" by NenadSimic, from https://opengameart.org/content/muffled-distant-explosion, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/wormhole-2.wav` — "Wind Loop" by InspectorJ (www.jshaw.co.uk), looped by AntumDeluge, from https://opengameart.org/content/wind-loop, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/); with "Muffled Distant Explosion" by NenadSimic, from https://opengameart.org/content/muffled-distant-explosion, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `music/flying-deep-space-flight.mp3` — "Deep Space Flight" by remaxim, from https://opengameart.org/content/deep-space-flight, licence: CC-BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/); this edited file is under the same licence — credit required (changed here: quieter, slow fade in, re-encoded to MP3)
- `music/flying-out-in-space.mp3` — "Out in Space" by Agecaf, from https://opengameart.org/content/out-in-space-0, licence: CC0 (changed here: louder, faded in and out, re-encoded to MP3)
- `music/flying-orbit.mp3` — "Orbit" by Jan125, from https://opengameart.org/content/orbit-0, licence: CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — credit required (changed here: faded in and out, re-encoded to MP3)
- `music/combat-constellation.mp3` — "Constellation" by Trevor Lentz, from https://opengameart.org/content/constellation, licence: CC-BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/); this edited file is under the same licence — credit required (changed here: quieter, silence trimmed, re-encoded to MP3)
- `music/flying-space-walk.mp3` — "Space Walk" by Arthur, from https://opengameart.org/content/space-walk, licence: CC-BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/); this edited file is under the same licence (also offered under GPL 2.0 / 3.0) — credit required (changed here: quieter, silence trimmed, re-encoded to MP3)
- `music/leviathan-boarding-party.mp3` — "Boarding Party" by Trevor Lentz, from https://opengameart.org/content/boarding-party, licence: CC-BY-SA 3.0 (https://creativecommons.org/licenses/by-sa/3.0/); this edited file is under the same licence — credit required (changed here: quieter, fade in, silence trimmed, re-encoded to MP3)
- `music/boss-spaceman-factory.mp3` — "Spaceman Factory" by Dan Knoflicek (Macro), from https://opengameart.org/content/spaceman-factory, licence: CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — credit required (changed here: quieter, silence trimmed, re-encoded to MP3)
- `music/war-electronic-2.mp3` — "Electronic War 2" by Alexandr Zhelanov (https://soundcloud.com/alexandr-zhelanov), from https://opengameart.org/content/electronic-war-more-music-inside, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) — credit required (changed here: quieter, fades, re-encoded to MP3)
- `music/war-electronic-4.mp3` — "Electronic War 4" by Alexandr Zhelanov (https://soundcloud.com/alexandr-zhelanov), from https://opengameart.org/content/electronic-war-more-music-inside, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) — credit required (changed here: quieter, fades, re-encoded to MP3)
- `music/war-electronic-6.mp3` — "Electronic War 6" by Alexandr Zhelanov (https://soundcloud.com/alexandr-zhelanov), from https://opengameart.org/content/electronic-war-more-music-inside, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) — credit required (changed here: quieter, fades, re-encoded to MP3)
- `music/lawless-falling-organ.mp3` — "Falling Organ" by vandalorum (Primal Light), from https://opengameart.org/content/space-fast-synth-epic-themes, licence: CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) — credit required (changed here: quieter, fades, re-encoded to MP3)
- `music/vault-a-cold-wind.mp3` — "A Cold Wind" by Umplix, from https://opengameart.org/content/a-cold-wind, licence: CC0
- `music/flying-endless-void.mp3` — "Endless Void" by Tsorthan Grove, from https://opengameart.org/content/endless-void, licence: CC0
- `sfx/neardeath-1.mp3` — "tx-alert" (alert normal) by Gumichan01, from https://opengameart.org/content/tx-alert, licence: CC-BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/); this edited file is under the same licence — credit required (changed here: repeated to ten seconds, faded out, re-encoded)
- `sfx/armwipe-1.wav` — "100 CC0 metal and wood SFX" by rubberduck, from https://opengameart.org/content/100-cc0-metal-and-wood-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/baited-1.wav` — "Steam release sounds" by Bart Kelsey, from https://opengameart.org/content/steam-release-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/bounce-1.wav` — "Metal Impact Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/metal-impact-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/bounce-2.wav` — "Metal Impact Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/metal-impact-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/cabinet-1.wav` — "stove switch" by TinyWorlds, from https://opengameart.org/content/stove-switch, licence: CC0; with "Mechanical Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/mechanical-sounds, licence: CC0; with "Electronic device loop" by qubodup, from https://opengameart.org/content/electronic-device-loop, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/coil-1.wav` — "Thunder, Very Close, Rain, 01" by InspectorJ (www.jshaw.co.uk), from https://opengameart.org/content/thunder-very-close-rain-01, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/decoyed-1.wav` — "Misc/menu sci-fi sounds." by Brandon Morris, from https://opengameart.org/content/miscmenu-sci-fi-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/engine-1.wav` — "Space Ship engine sounds" by Tuomo Untinen (Reemax), from https://opengameart.org/content/space-ship-engine-sounds, licence: CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/grapplemiss-1.wav` — "Mechanical Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/mechanical-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/hullstrain-1.wav` — "Background Rumble Noise" by gryc, from https://opengameart.org/content/background-rumble-noise, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/keyno-1.wav` — "Mechanical Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/mechanical-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/keyset-1.wav` — "Mechanical Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/mechanical-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/keytaken-1.wav` — "Mechanical Sounds" by BMacZero (Brian MacIntosh), from https://opengameart.org/content/mechanical-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/lowsupply-1.wav` — "Heartbeat (single sound)" by Independent.nu (submitted by qubodup), from https://opengameart.org/content/heartbeat-single-sound, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/manifest-1.wav` — "80 CC0 RPG SFX" by rubberduck, from https://opengameart.org/content/80-cc0-rpg-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/missile-1.wav` — "Thruster" by EZduzziteh, from https://opengameart.org/content/thruster, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/navupdate-1.wav` — "80 CC0 RPG SFX" by rubberduck, from https://opengameart.org/content/80-cc0-rpg-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/nearmiss-1.wav` — "100 CC0 SFX #2" by rubberduck, from https://opengameart.org/content/100-cc0-sfx-2, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/nearmiss-2.wav` — "100 CC0 SFX #2" by rubberduck, from https://opengameart.org/content/100-cc0-sfx-2, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/paid-1.wav` — "coin sounds" by syncopika, from https://opengameart.org/content/coin-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/partlift-1.wav` — "80 CC0 RPG SFX" by rubberduck, from https://opengameart.org/content/80-cc0-rpg-sfx, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/partset-1.wav` — "Metal Interactions" by qubodup, from https://opengameart.org/content/metal-interactions, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/prow-1.wav` — "Rock/Metal Slide" by Hansjörg Malthaner (Varkalandar, http://opengameart.org/users/varkalandar), from https://opengameart.org/content/rockmetal-slide, licence: CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/prow-2.wav` — "Rock/Metal Slide" by Hansjörg Malthaner (Varkalandar, http://opengameart.org/users/varkalandar), from https://opengameart.org/content/rockmetal-slide, licence: CC-BY 4.0 (https://creativecommons.org/licenses/by/4.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/radio-1.wav` — "Misc/menu sci-fi sounds." by Brandon Morris, from https://opengameart.org/content/miscmenu-sci-fi-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/radiowarn-1.wav` — "Misc/menu sci-fi sounds." by Brandon Morris, from https://opengameart.org/content/miscmenu-sci-fi-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/relief-1.wav` — "Breathing Tired" by mikeask, from https://opengameart.org/content/breathing-tired, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/retreat-1.wav` — "Jet Engine Takeoff" by dklon, from https://opengameart.org/content/jet-engine-takeoff, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/savefail-1.wav` — "Door Lock Sounds" by Cough-E, from https://opengameart.org/content/door-lock-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/scanstatic-1.wav` — "Radio Noise 1" by Kresiek The Furry, from https://opengameart.org/content/radio-noise-1, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/stolen-1.wav` — "Machine shutting down" by Cough-E, from https://opengameart.org/content/machine-shutting-down, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/towcreak-1.wav` — "Chain winch sounds" by Bart Kelsey, from https://opengameart.org/content/chain-winch-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/towcreak-2.wav` — "Chain winch sounds" by Bart Kelsey, from https://opengameart.org/content/chain-winch-sounds, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/unplugged-1.wav` — "SFX - Plug In, Plug Out" by Cleyton Kauffman, from https://opengameart.org/content/sfx-plug-in-plug-out, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/wake-1.wav` — "SFX - Circuit breaker" by Cleyton Kauffman, from https://opengameart.org/content/sfx-circuit-breaker, licence: CC0; with "Electronic device loop" by qubodup, from https://opengameart.org/content/electronic-device-loop, licence: CC0; with "100 CC0 SFX #2" by rubberduck, from https://opengameart.org/content/100-cc0-sfx-2, licence: CC0 (changed here: cut, pitched, filtered and levelled)
- `sfx/crush-1.wav` — "68 Workshop Sounds" by Bart Kelsey, from https://opengameart.org/content/68-workshop-sounds, licence: CC0; with "rock_breaking" by Blender Foundation (submitted by Lamoot), from https://opengameart.org/content/rockbreaking, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/); with "Falling Rock" by spookymodem, from https://opengameart.org/content/falling-rock, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/crush-2.wav` — "68 Workshop Sounds" by Bart Kelsey, from https://opengameart.org/content/68-workshop-sounds, licence: CC0; with "rock_breaking" by Blender Foundation (submitted by Lamoot), from https://opengameart.org/content/rockbreaking, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/); with "Falling Rock" by spookymodem, from https://opengameart.org/content/falling-rock, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/starhum-1.wav` — "Fire Loop" by qubodup, from https://opengameart.org/content/fire-loop, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/holehum-1.wav` — "Wind Loop" by InspectorJ (www.jshaw.co.uk), looped by AntumDeluge, from https://opengameart.org/content/wind-loop, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
- `sfx/gatehum-1.wav` — "Glass Bell Sounds" by Hansjörg Malthaner (Varkalandar, http://opengameart.org/users/varkalandar), from https://opengameart.org/content/glass-bell-sounds, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/); with "Wind Loop" by InspectorJ (www.jshaw.co.uk), looped by AntumDeluge, from https://opengameart.org/content/wind-loop, licence: CC-BY 3.0 (https://creativecommons.org/licenses/by/3.0/) (changed here: cut, pitched, filtered and levelled)
