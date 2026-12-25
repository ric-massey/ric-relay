# Catacombs sound credits

First implementation, 2026-12-01 (Ric: "Start implementing the sound please in catacombs").

Most sources are downloaded public MP3 previews/player copies, not original WAV/FLAC uploads. S133 is the BigSoundBank player MP3; S170 is the original OpenGameArt WAV. The source manifest distinguishes every version.
Second implementation authorized 2026-12-01: Ric, ‘go for it’ to the remaining playable sound categories.
Licenses are recorded per source: CC0, performer-dedicated public domain, CC-BY 3.0, CC-BY-SA 3.0/4.0 and, for the performed Stop warning, CC-BY-NC 4.0. This personal game is noncommercial; preserve the Stop recording's NC restriction and credit. Selected music is credited below. The game generates no audio; the music may use electronic/composed instrumentation.
Player-footstep cleanup, 2026-12-01: Ric rejected a squeak, gravel sounding like ‘breaking a box’, and extra ‘air’. Dust initially used fine dirty-ground contacts (S045), superseded by the selected S170 footsteps below, water uses selected shoe splashes (S133), and all player cuts are short single contacts without rate changes. Sprint cadence comes from movement, including where walk-recorded contacts are reused. The half-gain player sprint mix and proximity remain unchanged.
Careful steps use quieter walking cuts. The Choir recording is a mixed ensemble; its seven prayer layers use offset excerpts of three performances, not seven separately cast female voices.
Initial water-drop cleanup, 2026-12-02 (superseded by S180 below): one small S050 contact replaced the dense repeating sequence and its louder wet tail. The scene plays isolated drops 25–35 seconds apart on wet ground and 60–90 seconds apart on dry ground, never as a loop.
Ric selected [Footsteps](https://opengameart.org/content/footsteps) by **spookymodem**, licensed [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/), on 2026-12-02. Changes: separated contacts, mono/22.05 kHz conversion, level adjustment and fades; no pitch change. These replace dust walking and running; stone left them for boot steps on concrete (S036/S037) on 2026-12-02, when Ric said they did not sound like footsteps on stone. The initial two-take alternation and once-per-twelve final crunch were superseded by the randomized revision below. The reduced player mix and proximity remain.
Ric also selected AntumDeluge's CC0 Zipper (S171) for backpack opening/closing and OwlishMedia's CC0 202 More Sound Effects (S172) for cloth/chest audition on 2026-12-02. Cloth uses members 04/05. The booth's 58 numbered door/key and cloth candidates are mono/22.05 kHz conversions, not extra gameplay cues; their archive member names and checksums are in candidates/edits.json.
Floor music, 2026-12-02: Ric supplied six OpenGameArt pages (including both Dark Cavern variants) and asked for songs sometimes at random, with silence allowed, assigned only by floor. Full tracks are converted to stereo 44.1 kHz/128 kbps MP3 with metadata removed; no pitch, tempo or composition changes. Each is levelled to about -18 LUFS with a fixed gain and a limiter 1.5 dB under full scale (2026-12-02); Horror Atmosphere is also gently compressed (2.5:1 under -34 dB) to narrow its 20 LU range. Exact chains are in edits.json. Playback supplies quiet gain and fades. Braindead by Kim Lightyear (KLY), and this converted version, are licensed CC-BY-SA 3.0. Scary Ambient Wind by Alexandr Zhelanov: https://soundcloud.com/alexandr-zhelanov . Other creator/license/source links follow in the table.
Listening revisions, 2026-12-02: Ric rejected fixed footstep order, weak/airy voices and mismatched handling. Dust running now uses one contact; stone/mud, doors, cloth, pages and pickups use audio-local random variation with repeat control. Dust walking's final crunch stays uncommon; stone is six even boot steps on concrete since 2026-12-02. Crawling and squeezing share the same movement bed. Backpack closing is the literal reversal of the rendered zipper opening. The hall bell is one cleaned isolated strike by RP1312; water is Blender Foundation's amb_waterdrip_4.flac, the last file Ric chose. Chalk uses sinny's recordings on stone. The Messy Feast by Eldritch Grim supplies the swallower's mouth closing.
Page Flips by Wandering Door Games is licensed under [CC-BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): https://wanderingdoorgames.obviousgain.ca/ . Its trimmed, mono, faded edits remain under that license. Flips/folds follow paper animation beats; the six Inventory Sound Effects by artisticdude are CC-BY 3.0 and are also available as audition clips.
HaelDB's recorded human yells replace the cataphile moan and supply a lowered, echoed dark Choir scream. The demon attack uses a longer lowered AlienGrowl performance. Seven prayer cuts start in active speech, run faster, and overlap simultaneously; breath-only baptizing excerpts are retired. These are recorded performances, with exact rate/filter changes in edits.json. Robinhood76's real male Stop replaces the electronic voice, at recorded pitch with only low-cut EQ; exact whisper-yell casting remains provisional. Its source and shipped edit are CC-BY-NC 4.0, for noncommercial use with attribution.
Insydnis's Spelunker's Anthem (Cave Theme), CC-BY 3.0, is the title/menu music, converted with 0.65 gain to leave headroom for the source's hot peaks, and ends at 285.45 s, cutting the 2.3 s of trailing silence so the menu loop has no gap (2026-12-02). It starts only after a sound-enabled interaction, stops on entering play, and streams rather than decoding into a long-lived PCM buffer.
The three-note motif changes the rate of one recorded closed-mouth hum. Creature material layers, music excerpts and the mix remain reviewable first arrangements. Exit music is unchosen and unassigned.

[edits.json](edits.json) records every source-time cut, level and output checksum.
The source [manifest](../sound-sources/manifest.json) keeps the downloaded version and checksum.
Rebuild offline with `python catacombs/tools/build-sounds.py --ffmpeg /path/to/ffmpeg`.

| Source | Recording / creator | License |
|---|---|---|
| S005 | [bandaging.aif](https://freesound.org/people/toefur/sounds/288924/) — toefur | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S007 | [01-14 Footsteps, Tile, Male Barefoot, Scuffs.wav](https://freesound.org/people/SpliceSound/sounds/197404/) — SpliceSound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S008 | [Footsteps, barefoot on wet tile.wav](https://freesound.org/people/SpliceSound/sounds/338106/) — SpliceSound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S010 | [Xbox One S Controller Battery Cover Manipulation 01](https://freesound.org/people/loganzsound/sounds/871541/) — loganzsound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S011 | [Death Knell - Totenglocke](https://freesound.org/people/donStevo/sounds/553299/) — donStevo | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S013 | [Wood panel board debris pull scrape](https://freesound.org/people/LampEight/sounds/400652/) — LampEight | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S014 | [Body falling to floor.wav](https://freesound.org/people/jmdh/sounds/181177/) — jmdh | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S015 | [Falling Bones.wav](https://freesound.org/people/spookymodem/sounds/202091/) — spookymodem | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S016 | [Clatter of sticks on sticks or bones on bones](https://freesound.org/people/Wigglesworth/sounds/837032/) — Wigglesworth | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S018 | [Male breathing](https://freesound.org/people/zogmachine/sounds/202606/) — zogmachine | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S021 | [Switch Click](https://freesound.org/people/adamdavidsmith/sounds/877181/) — adamdavidsmith | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S022 | [Drop Can](https://freesound.org/people/IENBA/sounds/658475/) — IENBA | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S030 | [Demon Chant (Latin)](https://freesound.org/people/cycro/sounds/146143/) — cycro | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S031 | [Opening Antique Trunk - Latches and Opening.wav](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) — OverlookHotelRecords | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S033 | [Old Scots Clock - Ticking.wav](https://freesound.org/people/fauxpress/sounds/42139/) — fauxpress | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S036 | [concrete_17a_boots_walk.wav](https://freesound.org/people/sturmankin/sounds/272253/) — sturmankin | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S037 | [Fast Steps on Concrete](https://bigsoundbank.com/fast-steps-on-concrete-s1319.html) — Joseph SARDIN | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S038 | [Vacuum Chord Being Pulled Out 01](https://freesound.org/people/swiftoid/sounds/184305/) — swiftoid | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S041 | [S34-35 Old fashioned wall phone crank and ring.wav](https://freesound.org/people/craigsmith/sounds/675943/) — craigsmith | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S042 | [Monster footsteps](https://freesound.org/people/lori.mortimer/sounds/744789/) — lori.mortimer | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S046 | [Heavy wooden door opening and closing](https://freesound.org/people/kyles/sounds/406192/) — kyles | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S047 | [Wood Door Close with Metal Latch 01](https://freesound.org/people/MadMaxSFX/sounds/352330/) — MadMaxSFX | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S049 | [Drink / Drinking liquid](https://freesound.org/people/Breviceps/sounds/445970/) — Breviceps | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S053 | [210426 engraving scratching.wav](https://freesound.org/people/TRP/sounds/616957/) — TRP | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S056 | [Small_Flashlight_Click_on_03.wav](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) — Rudmer_Rotteveel | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S057 | [Man gasp of breath](https://freesound.org/people/ckvoiceover/sounds/401333/) — ckvoiceover | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S058 | [Breaking a glass bottle](https://freesound.org/people/dasebr/sounds/212698/) — dasebr | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S061 | [Gravel Stone Dirt Debris Falling Small 1 13](https://freesound.org/people/Sheyvan/sounds/569746/) — Sheyvan | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S064 | [Voice_AdultMale_PainGrunts_09.wav](https://freesound.org/people/MrFossy/sounds/547209/) — MrFossy | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S067 | [hum electric transformer in large room2.flac](https://freesound.org/people/kyles/sounds/453445/) — kyles | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S068 | [Humming C D A for alexggqs](https://freesound.org/people/drotzruhn/sounds/439504/) — drotzruhn | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S069 | [male_hum.wav](https://freesound.org/people/mahakush/sounds/368817/) — mahakush | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S077 | [metal ladder rungs feet.wav](https://freesound.org/people/alec_mackay/sounds/463658/) — alec_mackay | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S078 | [Oil Lantern Open and Close](https://freesound.org/people/ImAFoley/sounds/516740/) — ImAFoley | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S080 | [female evil laughter.wav](https://freesound.org/people/Me_Is_Chaos/sounds/275652/) — Me_Is_Chaos | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S082 | [male-foot-walk-marble-stereo.aif](https://freesound.org/people/ragamuffin/sounds/118985/) — ragamuffin | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S083 | [Match - Strike and Light 02.wav](https://freesound.org/people/JarredGibb/sounds/248236/) — JarredGibb | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S087 | [Icky Worm Slime Monster](https://freesound.org/people/qubodup/sounds/200279/) — qubodup | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S088 | [Footsteps_Mountain_Boots_Mud_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/548384/) — Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S089 | [Field recording Brahms lullaby music box](https://freesound.org/people/Garuda1982/sounds/416384/) — Garuda1982 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S091 | [Oil Canister Pouring Out into Glass Bottle](https://freesound.org/people/PhilllChabbb/sounds/264455/) — PhilllChabbb | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S096 | [Tearing paper - 6](https://freesound.org/people/Valerie-Vivegnis/sounds/759323/) — Valerie-Vivegnis | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S098 | [Pencil - drawing lines](https://freesound.org/people/GeorgeHopkins/sounds/650994/) — GeorgeHopkins | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S099 | [Telephone Ring (old German W48)](https://freesound.org/people/meisterleise/sounds/332073/) — meisterleise | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S100 | [rotary phone dial and hang up](https://freesound.org/people/odilonmarcenaro/sounds/555550/) — odilonmarcenaro | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S102 | [Cable plug being pulled out](https://freesound.org/people/Soundscape_Leuphana/sounds/210313/) — Soundscape_Leuphana | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S103 | [Personal prayer in German](https://freesound.org/people/Roses1401/sounds/570605/) — Roses1401 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S105 | [Padrenuestro (Our Father prayer in Spanish)](https://freesound.org/people/NyxLurvig/sounds/499653/) — NyxLurvig | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S106 | [Punch Hit 1.wav](https://freesound.org/people/joe_anderson22/sounds/439747/) — joe_anderson22 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S108 | [Stone Slab Door Grinding - Heavy Rock Scrape (Mono)](https://freesound.org/people/NahuelMartinez/sounds/844329/) — NahuelMartinez | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S109 | [Footsteps_Mountain_Boots_Rock_Run_Sequence_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/558471/) — Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S110 | [Footsteps_Mountain_Boots_Rock_Walk_Sequence_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/558472/) — Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S111 | [Soft Room Tone](https://freesound.org/people/callmethefoo/sounds/744447/) — callmethefoo | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S112 | [ROPEMvmt_Rope Zip Slow_MP_8.wav](https://freesound.org/people/MPierluissi/sounds/527422/) — MPierluissi | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S116 | [Male Screams [1]](https://freesound.org/people/marc3122/sounds/556976/) — marc3122 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S118 | [MP5 submachine gun down the block.aif](https://freesound.org/people/Franki-01234/sounds/201672/) — Franki-01234 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S119 | [candle-extinguish.wav](https://freesound.org/people/Krokulator/sounds/653911/) — Krokulator | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S120 | [water splash 2](https://freesound.org/people/swordofkings128/sounds/398039/) — swordofkings128 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S121 | [Swinging staff whoosh (strong) 04.wav](https://freesound.org/people/Nightflame/sounds/422513/) — Nightflame | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S122 | [Stones Falling](https://freesound.org/people/iwanPlays/sounds/567251/) — iwanPlays | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S126 | [water swimming 3](https://freesound.org/people/swordofkings128/sounds/398042/) — swordofkings128 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S127 | [Melee Weapon Swings](https://freesound.org/people/deleted_user_3656686/sounds/215160/) — deleted_user_3656686 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S129 | [Rummage through trash; angry.wav](https://freesound.org/people/bodallasfan888/sounds/682459/) — bodallasfan888 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S131 | [mournful violin2.aif](https://freesound.org/people/cottager/sounds/90061/) — cottager | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S133 | [Shoes in the Water](https://bigsoundbank.com/shoes-in-the-water-s0690.html) — Joseph SARDIN | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S136 | [Thick_Foamy_Wet_Cloth_Movement.wav](https://freesound.org/people/gokalp_gonen/sounds/640594/) — gokalp_gonen | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S137 | [Wet Sourdough Starter Kneading](https://freesound.org/people/marlonnnnnn/sounds/837964/) — marlonnnnnn | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S138 | [Foley_Mechanism_Wheel_Moderate_Rusty_Loop_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/559470/) — Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S139 | [Four_Voices_Whispering_2.wav](https://freesound.org/people/geoneo0/sounds/193811/) — geoneo0 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S141 | [mystic wind howling](https://freesound.org/people/launemax/sounds/250036/) — launemax | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S144 | [Dies irae - Gregorian chant](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg) — Membeth | [Public domain](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg#Licensing) |
| S145 | [Ave verum corpus - William Byrd](https://commons.wikimedia.org/wiki/File:Byrd_-_Ave_Verum_Corpus_%28Stile_Antico%29.ogg) — Stile Antico; recording published by StPaulsIndy | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S156 | [Crawling 1](https://freesound.org/people/heavenly-roads/sounds/510214/) — heavenly-roads | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S157 | [Barrel - Move and close](https://freesound.org/people/Vrymaa/sounds/779177/) — Vrymaa | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S159 | [fabric rubbing / pulling](https://freesound.org/people/dynamique/sounds/554561/) — dynamique | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S160 | [Wine bottles clinking on a concrete floor](https://freesound.org/people/jmayoff/sounds/253337/) — jmayoff | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S162 | [AlienGrowl.wav](https://freesound.org/people/eurekaliza94/sounds/370165/) — eurekaliza94 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S163 | [CreatureGrowlBreath.mp3](https://freesound.org/people/shelbyshark/sounds/467461/) — shelbyshark | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S166 | [Half Alive Harpsichord .wav](https://freesound.org/people/redz_410/sounds/627307/) — redz_410 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S169 | [gibberish mumbling and whispering.aif](https://freesound.org/people/frosthardr/sounds/346638/) — frosthardr | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S170 | [Footsteps](https://opengameart.org/content/footsteps) — spookymodem | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| S171 | [Zipper](https://opengameart.org/content/zipper) — AntumDeluge | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S172 | [202 More Sound Effects](https://opengameart.org/content/202-more-sound-effects) — OwlishMedia | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S173 | [Horror Atmosphere](https://opengameart.org/content/horror-atmosphere) — Juhani Junkala (SubspaceAudio) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S174 | [Scary Ambient Wind](https://opengameart.org/content/scary-ambient-wind) — Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| S175 | [Dark Cavern Ambient 1](https://opengameart.org/content/dark-cavern-ambient) — Paul Wortmann | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S176 | [Dark Cavern Ambient 2](https://opengameart.org/content/dark-cavern-ambient) — Paul Wortmann | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S177 | [Braindead](https://opengameart.org/content/braindead) — Kim Lightyear (KLY) | [CC-BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) |
| S178 | [Ancient Caverns Horror Ambient Loop](https://opengameart.org/content/ancient-caverns-horror-ambient-loop) — congusbongus | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S179 | [Crypt](https://opengameart.org/content/crypt) — Machine | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| S180 | [Ambient Water Drips 4](https://opengameart.org/content/ambient-water-drips) — Blender Foundation | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| S181 | [Drawing with chalk 1](https://opengameart.org/content/drawing-with-chalk) — sinny | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S182 | [Drawing with chalk 2](https://opengameart.org/content/drawing-with-chalk) — sinny | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S183 | [The Messy Feast](https://opengameart.org/content/the-messy-feast) — Eldritch Grim | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S184 | [Page Flips](https://opengameart.org/content/page-flips) — Wandering Door Games | [CC-BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) |
| S185 | [Inventory Sound Effects](https://opengameart.org/content/inventory-sound-effects) — artisticdude | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| S186 | [Spelunker's Anthem (Cave Theme)](https://opengameart.org/content/spelunkers-anthem-cave-theme) — Insydnis | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) |
| S187 | [2016.07.22 Bell Single 01.wav](https://freesound.org/people/RP1312/sounds/350616/) — RP1312 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S189 | [Male Grunt Yelling Sounds](https://opengameart.org/content/male-gruntyelling-sounds) — HaelDB | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) |
| S190 | [00363 voice shouting stop.wav](https://freesound.org/people/Robinhood76/sounds/60521/) — Robinhood76 | [CC-BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) |


## Generated with ElevenLabs Sound Effects (2026-12-04)

Not recordings: each was generated from the text prompt below with ElevenLabs' Sound Effects model on Ric's Creator plan, one take each, kept in `sounds/generated/`, converted to mono 22.05 kHz WAV with no other edit (docs/AI-SOUND-BRIEF.md). Ric allowed AI-generated sound here, "not synth" (2026-12-04), and asked for them straight into the game for a playtest.

| File | Length | Prompt |
|---|---|---|
| `lid-push-1.wav` | 5 s | A man pushing a heavy lead coffin lid off a stone sarcophagus, slow grinding scrape building, then the lid tipping and crashing down onto the stone floor |
| `crown-take-1.wav` | 1.5 s | Lifting a gold crown from a skeleton's skull in a coffin, soft metallic scrape, a pearl drop clicking, then cloth as it goes into a bag |
| `torch-crackle-1.wav` | 5 s loop | Close wall torch of pitch-soaked rags burning in a stone crypt, warm steady crackle with small pops, no wind, no music |
| `deep-thud-1.wav` | 2 s | A single deep heavy stone block set down far below underground, muffled through rock, low and short |
| `rock-knocks-1.wav` | 4 s | Three slow knocks from inside solid rock, muffled bone on stone, the third knock late |
| `bones-stacked-1.wav` | 5 s | Old dry bones being stacked slowly one at a time in a dark passage some distance away, long gaps |
| `wall-rattle-1.wav` | 5 s | A wave of old bones rattling inside a wall of stacked skulls, moving along the wall, dry and irregular |
| `king-breath-1.wav` | 3 s loop | Dry rasping breath forced through bare teeth and a ribcage with no throat, broken and irregular, a bony jaw clack, inhuman, no voice |
| `crown-clink-1.wav` | 1 s | A small gold crown with a hanging pearl jolted inside a cloth pack, a single soft metallic clink |
| `skeleton-scream-1.wav` | 2 s | An inhuman scream from a skeleton with no throat, dry airless rattling shriek, harsh and broken, bone teeth clattering, horror |
| `skeleton-walk-1.wav` | 4 s | A walking human skeleton, dry bones clacking and knocking together with every step, bony feet on stone, loose joints rattling, 5 steps |
| `bone-door-1.wav` | 4 s | A wall of stacked skulls and bones splitting open, bones sliding and tumbling to the floor, dust |
| `niche-open-1.wav` | 3 s | A carved stone block sliding back into a wall of skulls, dry stone scrape, then dust and small bones trickling |
| `slab-open-1.wav` | 4 s | A large stone slab in a rubble wall grinding inward and dropping into a hidden room, heavy thud, sand pouring |
| `catches-turn-1.wav` | 2 s | A hidden stone mechanism clicking and grinding inside a wall, old iron catch giving way |
| `crawl-bones-1.wav` | 4 s loop | Crawling on hands and knees under a heap of old bones, bones clicking and shifting |
| `skeleton-rise-1.wav` | 3 s | A skeleton pulling itself out of a wall of stacked skulls and bones, bones sliding and dropping, grinding, clattering |
| `skeleton-attack-1.wav` | 1 s | A skeleton lunging and striking, sharp bony swipe and clack of bone on flesh |
| `skeleton-collapse-1.wav` | 2 s | A skeleton struck down and collapsing in a heap on a stone floor, bones scattering and clattering, skull rolling |
| `jaw-clack-1.wav` | 1 s | A skull's jaw snapping shut twice, dry hard bone click, close |
| `torch-out-1.wav` | 2 s | A burning wall torch sputtering and going out with a hiss and a last crackle, smoke |
| `acolyte-cry-1.wav` | 5 s loop | A young man quietly sobbing as he walks in a stone tunnel, broken breaths and sniffs, no words, some distance away |
| `wire-cut-1.wav` | 1 s | A blade cutting through a taut old telephone cable, sharp snap and the wire whipping loose |
| `lady-scream-1.wav` | 3 s | A woman's ghostly scream echoing through stone tunnels, high and anguished, fading, no words |
| `lady-step-1.wav` | 1 s | One light soft step of a dancer's slipper on stone, with a faint rustle of a long dress |
| `mare-ride-1.wav` | 5 s loop | Close heavy breathing of a man pinned down in the dark, strained, panicked, a weight on his chest, no words |
| `mare-shatter-1.wav` | 2 s | Something made of shadow and glass shattering apart in a beam of light, brittle crack and a rush of air fading |
| `choir-louder-1.wav` | 4 s | A choir of voices swelling suddenly louder and harsher in a stone chamber, dissonant, no words |
| `swallowed-inside-1.wav` | 5 s loop | Inside something wet and closing, muffled heartbeat-like squeezing, wet flesh pressing, dull and claustrophobic |
| `thing-dies-1.wav` | 3 s | A large inhuman creature dying, a ragged wet screech collapsing into a heavy body falling on stone |
| `buried-dies-1.wav` | 3 s | A man made of mud and stone collapsing, rock and wet earth crumbling and sliding down |
| `cataphile-dies-1.wav` | 2 s | A man hit hard and falling dead on a stone floor, a short gasp and a heavy body fall |
| `acolyte-dies-1.wav` | 2 s | A young man's last cry cut short, body falling on stone |
| `priest-dies-1.wav` | 3 s | An old priest falling, a hand bell dropping and rolling on stone, a last breath |
| `hooded-dies-1.wav` | 2 s | A man in heavy robes falling, a rifle clattering on stone |
| `cataphile-hit-1.wav` | 1 s | A man punched hard, grunt of pain, no words |
| `reload-1.wav` | 2 s | Loading single rounds into an old revolver, brass clicks, cylinder turning |
| `throw-1.wav` | 1 s | Throwing a small object hard, quick whoosh of an arm and cloth |
| `mare-comes-1.wav` | 3 s | Something unseen settling in the dark, a low creak and a slow exhale very close, no voice |
| `mare-off-1.wav` | 2 s | A weight lifting off, a sharp gasp for air, no words |
| `wisp-turns-1.wav` | 2 s | A faint floating light turning toward you, a soft rising airy whisper and a glassy shimmer, eerie |
| `thing-flees-1.wav` | 2 s | A large creature scrambling away fast on stone, claws scraping, hiss |
| `operator-touch-1.wav` | 2 s | A telephone line crackling with a loud electric snap and a burst of static, jolting |
| `manhole-1.wav` | 3 s | A heavy cast-iron manhole cover dragged aside on a street at night, iron grinding on stone |
| `king-step-1.wav` | 2 s | One slow footstep of a skeleton on a stone floor, a dry bone foot set down, then rotten cloth and a bony foot dragging behind it, close, no voice |
| `gun-empty-1.wav` | 1 s | Pulling the trigger on an empty old revolver, dry metallic click, close |
| `hurt-1.wav` | 1 s | A man grunting in sudden pain, sharp, no words |
| `knocked-down-1.wav` | 1.5 s | A man knocked off his feet onto a stone floor, heavy fall, breath knocked out, gear rattling |
| `get-up-1.wav` | 2 s | A man getting up off a stone floor, grunt, boots scraping, gear settling |
| `lantern-lit-1.wav` | 2 s | An oil lantern lit from a match, small whoomph of the wick catching and the glass chimney clicking shut |
| `hooded-sting-1.wav` | 1.5 s | A sudden low drone and muffled chant swell, horror sting, no words |
| `lady-sting-1.wav` | 2 s | A cold breath of air and a soft distant female wail rising, ghostly sting, no words |
| `body-fall-1.wav` | 2 s | A man's body falling onto a stone floor, heavy thud, gear and a backpack hitting stone |
| `punch-1.wav` | 1 s | A hard punch landing on a body, dull meaty thud |
| `swing-1.wav` | 1 s | A heavy weapon swung hard through the air, deep whoosh |
| `grit-1.wav` | 2 s | Small grit and sand trickling down a rock wall, close and quiet |
| `squeeze-exhale-1.wav` | 2 s | One controlled exhale by a man squeezing through a tight rock gap, strained, close, no voice |
| `pack-walk-1.wav` | 4 s loop | A canvas backpack with straps and buckles moving on someone's back while walking, soft rustle |
| `pack-run-1.wav` | 4 s loop | A canvas backpack bouncing on a runner's back, straps and buckles jostling |
| `plaque-stone-1.wav` | 1.5 s | A carved stone letter block pushed into a rubble wall, heavy stone sliding in and settling with a dull knock |
| `skull-tap-1.wav` | 1 s | Fingers pressing a skull set in a wall of skulls, dry hollow bone knock, a little grit |
| `pistol-shot-1.wav` | 2 s | A single shot from an old pistol in a stone tunnel, sharp crack with a short echo |
| `rifle-shot-1.wav` | 2 s | A single shot from an old bolt-action rifle in a stone tunnel, louder deep crack and long echo |
| `revolver-shot-1.wav` | 2 s | A single shot from an old revolver in a stone tunnel, heavy crack, short echo |
| `hit-blade-1.wav` | 1 s | A knife or hatchet slashing into a body, quick wet cut |
| `hit-blunt-1.wav` | 1 s | A wooden bat or iron crowbar hitting a body hard, heavy thud with a crack |
| `hit-sledge-1.wav` | 1.5 s | A sledgehammer smashing into a body, huge heavy impact, the man thrown to the floor |
| `water-flow-1.wav` | 5 s loop | Water running steadily along a channel in a stone tunnel, quiet trickle and gurgle, some distance away |
| `skeleton-idle-1.wav` | 3 s loop | A standing skeleton swaying, faint irregular clicks of loose bones and a jaw chattering, close |

### Added for docs/MUSIC.md (2026-12-04)

Ric: "i mean really do 1-7". Generated the same way: the chase riser, the two layers of the threat drone (made as loops), the crypt's swell, and a second and third take of each scare, from the first take's own prompt.

| File | Length | Prompt |
|---|---|---|
| `chase-riser-1.wav` | 5 s | Horror film riser: a dissonant string orchestra cluster swelling from near silence to a shrieking crescendo, bows scraping, getting faster and higher, no drums, no hit at the end |
| `chase-riser-2.wav` | 5 s | Horror chase riser: low brass and strings in a tone cluster rising in pitch and volume to a screaming peak, tremolo, no percussion |
| `chase-riser-3.wav` | 5 s | Tense horror swell: high violins glissando upward in a dissonant cluster with a deep rumble growing under it, louder and louder, no hit |
| `menace-low-1.wav` | 20 s | Very deep dark sub-bass drone, a 40 Hz rumble with slow uneasy beating, like distant machinery inside rock, no melody, steady, quiet |
| `menace-high-1.wav` | 20 s | Quiet tense high string harmonics, sul ponticello tremolo in a dissonant cluster, unsettling and thin, no melody, steady |
| `crypt-swell-1.wav` | 6 s | A low choir and strings swelling into a thick dissonant cluster over six seconds, growing darker and louder and closer, no words, no hit |
| `skeleton-scream-2.wav` | 2 s | An inhuman scream from a skeleton with no throat, dry airless rattling shriek, harsh and broken, bone teeth clattering, horror |
| `skeleton-scream-3.wav` | 2 s | An inhuman scream from a skeleton with no throat, dry airless rattling shriek, harsh and broken, bone teeth clattering, horror |
| `skeleton-rise-2.wav` | 3 s | A skeleton pulling itself out of a wall of stacked skulls and bones, bones sliding and dropping, grinding, clattering |
| `skeleton-rise-3.wav` | 3 s | A skeleton pulling itself out of a wall of stacked skulls and bones, bones sliding and dropping, grinding, clattering |
| `skeleton-attack-2.wav` | 1 s | A skeleton lunging and striking, sharp bony swipe and clack of bone on flesh |
| `skeleton-attack-3.wav` | 1 s | A skeleton lunging and striking, sharp bony swipe and clack of bone on flesh |
| `hooded-sting-2.wav` | 1.5 s | A sudden low drone and muffled chant swell, horror sting, no words |
| `hooded-sting-3.wav` | 1.5 s | A sudden low drone and muffled chant swell, horror sting, no words |
| `lady-sting-2.wav` | 2 s | A cold breath of air and a soft distant female wail rising, ghostly sting, no words |
| `lady-sting-3.wav` | 2 s | A cold breath of air and a soft distant female wail rising, ghostly sting, no words |
| `wall-rattle-2.wav` | 5 s | A wave of old bones rattling inside a wall of stacked skulls, moving along the wall, dry and irregular |
| `wall-rattle-3.wav` | 5 s | A wave of old bones rattling inside a wall of stacked skulls, moving along the wall, dry and irregular |
| `rock-knocks-2.wav` | 4 s | Three slow knocks from inside solid rock, muffled bone on stone, the third knock late |
| `rock-knocks-3.wav` | 4 s | Three slow knocks from inside solid rock, muffled bone on stone, the third knock late |
| `deep-thud-2.wav` | 2 s | A single deep heavy stone block set down far below underground, muffled through rock, low and short |
| `deep-thud-3.wav` | 2 s | A single deep heavy stone block set down far below underground, muffled through rock, low and short |

### Every recording made again, and the Seven's own (2026-12-05)

Ric: "tbh if you could change the souldns that arent generated too that woukd be awesome", then, for the Seven, "make sure all the sounds you generate have a pretty deep prompt please". The same model and plan; each take converted to mono 22.05 kHz WAV, peaks to .70 with short fades, and where a take holds several steps or knocks it is cut at their onsets into that many files. `hum-2`, `hum-3`, `priest-reversed` and `pack-close` are made from other takes, as the recordings were. Not replaced: the floor and title music, and the hooded man's spoken "Stop". The recordings these stand in for are still credited above and still in the build (`RECORDED`), so any cue can go back. The prompts for the Seven's four are the longer ones; the rest were written before Ric asked for that.

| Files | Length | Prompt |
|---|---|---|
| `acolyte-scream-1.wav` | 2.5 s | A young man screaming in terror in a stone tunnel, a raw ragged scream that breaks, no words |
| `acolyte-step-1` to `-4.wav` | 4.0 s | Bare feet walking on cold stone, soft slaps, 5 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `ankou-fiddle-1.wav` | 12 s loop | A lone violin playing a slow mournful folk tune, old and slightly out of tune, played by someone walking slowly, no other instruments |
| `ankou-step-1` to `-4.wav` | 4.0 s | An old man in wooden clogs walking slowly on stone, hollow knocks, 4 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `bandage-1.wav` | 2 s | Tearing a cloth bandage and wrapping it tightly around an arm, fabric rustle and pull, close, dry |
| `battery-close-1.wav` | 1 s | Snapping a small plastic battery cover shut on a flashlight, one click, very close, dry |
| `battery-open-1.wav` | 1 s | Sliding open a small plastic battery cover on a flashlight, batteries rattling out into a hand, very close, dry |
| `bone-land-1.wav` | 2 s | A few dry human bones dropped onto a stone floor, clattering and bouncing, then settling |
| `bone-step-1` to `-2.wav` | 3 s | Three separate single bony footsteps of a skeleton on stone, dry knock and clack of bone, silence between each step |
| `bones-rattle-1` to `-3.wav` | 4 s | Three short separate bursts of dry human bones rattling and clattering together, a clear pause between each |
| `book-close-1.wav` | 1 s | A small leather notebook snapped shut, soft paper thump, very close, dry |
| `book-open-1` to `-3.wav` | 3 s | Opening a small leather notebook, cover flap and pages falling open, three times with pauses between, close, dry |
| `borrowed-whisper-1.wav` | 8 s loop | Several overlapping voices whispering urgently right at your ear, unintelligible, breathy, no clear words |
| `bottle-smash-1.wav` | 2 s | A glass bottle thrown and smashing on a stone floor, shards scattering |
| `buried-attack-1.wav` | 1 s | A man grunting hard with effort as he strikes, a short guttural grunt muffled as if through earth, no words |
| `buried-emerge-1.wav` | 2.5 s | A man pulling himself out of a wall of packed earth and stones, rocks and soil crumbling and falling |
| `buried-step-1` to `-3.wav` | 4.0 s | A man made of mud and stone walking, heavy wet crumbling footfalls, grit falling, 4 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `cart-creak-1.wav` | 10 s loop | A wooden handcart with a rusty iron wheel pushed slowly over stone, rhythmic creak and squeal of the axle |
| `cataphile-shout-1.wav` | 3 s | Two separate angry wordless shouts of a man in a tunnel, a pause between them |
| `chalk-draw-1` to `-2.wav` | 2 s | Two quick separate strokes of chalk on a rough stone wall, scratchy, close, dry |
| `choir-door-1` to `-3.wav` | 7 s | A heavy old wooden door slammed shut with an iron latch, three separate slams with pauses between |
| `choir-laugh-1.wav` | 3 s | A woman laughing cruelly, low and slow, in a stone room, no words |
| `choir-prayer-1-1.wav` | 5 s loop | An old woman praying fast under her breath, unintelligible murmured words, close |
| `choir-prayer-2-1.wav` | 5 s loop | A man murmuring a rapid prayer, unintelligible, breathy, close |
| `choir-prayer-3-1.wav` | 5 s loop | A young woman whispering a frantic prayer, unintelligible words, close |
| `choir-prayer-4-1.wav` | 5 s loop | A deep male voice muttering a dark chant, monotone, unintelligible words |
| `choir-prayer-5-1.wav` | 5 s loop | An old man praying quickly in a hoarse voice, unintelligible words |
| `choir-prayer-6-1.wav` | 5 s loop | A girl praying in a trembling whisper, unintelligible words, close |
| `choir-prayer-7-1.wav` | 5 s loop | A woman chanting a low incantation in a monotone, unintelligible words |
| `choir-scream-1.wav` | 3.5 s | A crowd of voices screaming together in a stone chamber, ragged and terrible, no words |
| `choir-song-1.wav` | 15 s loop | A small choir of women singing a slow sacred hymn in a stone chapel, wordless, beautiful but slightly dissonant and wrong |
| `cloth-1` to `-3.wav` | 3.5 s | Four short separate rustles of a heavy canvas jacket as someone moves, pauses between, close, dry |
| `crawl-drag-1.wav` | 4 s loop | A person crawling on hands and knees over a gritty stone floor, cloth dragging and scraping, steady, close |
| `cross-turn-1.wav` | 1.5 s | A small wooden cross turned over in a hand, wood creaking and scraping softly, close |
| `demon-attack-1.wav` | 3 s | A monstrous demon lunging, a deep guttural growl rising to a snarl |
| `demon-rise-1.wav` | 3 s | Something huge rising out of a stone floor, slabs grinding and cracking, deep rumble |
| `demon-step-1` to `-3.wav` | 4.0 s | Something huge with hooves walking on stone, heavy hard clops and scrapes, 4 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `door-open-1.wav` | 5 s | A heavy wooden door creaking open, then later creaking shut, a pause between |
| `dragged-1.wav` | 3 s loop | A body dragged across a stone floor, cloth and boots scraping, steady |
| `drink-1.wav` | 1 s | A man taking one gulp of water from a metal flask, swallow, very close, dry |
| `dust-run-1.wav` | 3.0 s | Running footsteps in boots on dusty limestone grit, quick crunches, 6 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `dust-walk-1` to `-3.wav` | 4.0 s | Footsteps in leather boots walking on dusty limestone grit in a quiet tunnel, soft crunch, 5 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `far-scream-1.wav` | 3 s | A person screaming in terror far away down a long stone tunnel, distant, echoing, cut short, no words |
| `flame-out-1.wav` | 0.6 s | A candle flame snuffed out, a tiny puff, very close, dry |
| `gasp-1.wav` | 1 s | A man gasping for breath in fright, one sharp intake of air, no words, close |
| `gunshot-1.wav` | 1.2 s | A single gunshot in a stone tunnel, a sharp crack with a short tail |
| `hall-bell-1.wav` | 4 s | A single large church bell struck once, deep and resonant, ringing out and fading |
| `hooded-chant-1.wav` | 15 s loop | Several men chanting low in unison in a stone chamber, a slow dark monotone, unintelligible words |
| `hooded-step-1` to `-4.wav` | 4.0 s | A man in heavy robes and boots walking slowly on stone, robe swishing, 4 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `hum-1-1.wav` | 1.2 s | A man humming one low steady note with his mouth closed, close, dry, no melody |
| `hum-2-1.wav` | | `hum-1` pitched up two semitones |
| `hum-3-1.wav` | | `hum-1` pitched down three semitones |
| `item-glass-1` to `-2.wav` | 2 s | Two separate clinks of a glass bottle set down on a stone floor, pause between |
| `item-metal-1` to `-2.wav` | 2 s | Two separate small metal clanks of a tin set down on stone, pause between |
| `lady-hum-1.wav` | 8 s loop | A woman softly humming a slow sad waltz melody, no words, close, eerie |
| `lantern-handle-1.wav` | 1 s | The wire handle of an old oil lantern creaking and clinking as it is lifted, close |
| `light-switch-1.wav` | 0.5 s | A flashlight push button clicked once, one sharp small plastic click, very close, dry |
| `mare-step-1.wav` | 3.0 s | Hooves galloping on stone in a tunnel, close, fast, 6 beats (the footstep candidate of 2026-12-04, cut into steps) |
| `match-strike-1.wav` | 2 s | A wooden match struck on the box and flaring into flame, close, dry |
| `mud-run-1` to `-4.wav` | 3.0 s | Running in boots through thick mud, heavy wet slaps and squelches, 5 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `mud-walk-1` to `-4.wav` | 4.0 s | Walking in boots through thick sticky mud, wet suction as each boot lifts, 4 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `oil-pour-1.wav` | 2.5 s | Lamp oil glugging out of a small metal can into an oil lantern, close |
| `operator-breathing-1.wav` | 5 s loop | A man breathing slowly and heavily through his mouth very close, wet and patient, no words |
| `operator-hum-1.wav` | 8 s loop | A low electrical transformer hum in a large underground room, a steady buzz |
| `operator-run-1` to `-4.wav` | 3.0 s | Work boots running on concrete, fast and heavy, 6 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `operator-steps-1` to `-4.wav` | 4.0 s | Work boots walking on a concrete floor, steady, 5 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `pack-close-1.wav` | | `pack-open` played backwards (neither plays since 2026-12-22: they sounded like a grunt; the pack uses S185's `cloth-4.wav` and `cloth-3.wav`) |
| `pack-open-1.wav` | 1 s | A zipper on a canvas backpack pulled open in one quick pull, close, dry |
| `page-turn-1` to `-3.wav` | 6 s | Eight separate page turns of an old paper notebook, a pause between each, close, dry |
| `paper-fold-1` to `-4.wav` | 3 s | Four quick separate folds of a sheet of stiff paper, pauses between, close, dry |
| `paper-tear-1.wav` | 1.5 s | A page torn out of a notebook, one slow paper rip, close, dry |
| `pencil-1` to `-2.wav` | 2 s | Two short separate pencil strokes on paper, scratchy, very close, dry |
| `phone-connect-1.wav` | 2 s | Three separate loud clicks of an old telephone switchboard plug going in, pauses between |
| `phone-crank-1.wav` | 2.5 s | An old wall telephone hand crank turned, ratcheting, then a short bell ring |
| `phone-hangup-1.wav` | 1 s | An old heavy telephone handset put down on its cradle, a clunk and a faint ding |
| `phone-nobody-1.wav` | 4 s loop | An open telephone line with nobody there, faint hiss, electrical hum and crackle |
| `phone-pickup-1.wav` | 1 s | An old heavy telephone handset lifted off its cradle, a clunk |
| `phone-ring-1.wav` | 5 s loop | An old 1940s telephone bell ringing, a double ring then a pause, metallic |
| `priest-bell-1.wav` | 4 s | A small hand bell rung slowly three times, a death knell, in a stone chapel |
| `priest-reversed-1.wav` | | `priest-song` played backwards |
| `priest-song-1.wav` | 15 s loop | An old man's voice chanting a slow Gregorian chant alone in a stone chapel, unintelligible Latin, reverberant |
| `reader-whisper-1.wav` | 8 s loop | An old man reading aloud in a rapid whisper, unintelligible mumbling, close, no clear language |
| `red-step-1` to `-4.wav` | 3.0 s | Small quick bare footsteps of a child running on stone, light patter, 8 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `room-tone-1.wav` | 12 s loop | Quiet room tone of a deep underground stone tunnel, faint still air, a very distant low rumble, no wind, no drips, no music |
| `rung-1` to `-3.wav` | 4 s | A man's boots climbing an iron ladder, three separate metal rung clangs |
| `scythe-1.wav` | 0.8 s | A long scythe swung hard through the air, one heavy whoosh |
| `search-bones-1.wav` | 2.5 s | Hands rummaging through a pile of old dry bones, clattering and shifting, close |
| `search-cloth-1` to `-2.wav` | 2 s | Hands rummaging in a cloth bag, two short separate rustles, close |
| `search-metal-1.wav` | 2.5 s | Opening a rusty metal box and rummaging inside, metal scrape and clank |
| `search-trash-1.wav` | 2.5 s | Rummaging through a pile of rubbish, paper, plastic and tins shifting |
| `search-wood-1.wav` | 3 s | Opening an old wooden crate, the lid creaking up, hands searching inside |
| `seven-ball-1.wav` | 6 s loop | Close-miked horror creature: a black leathery ball the size of a football curled up asleep on wet stone in a pitch-black catacomb. Slow wet rattling breaths through something that is not a mouth, each ending in a soft cluster of chitinous clicks like folded insect legs twitching, a faint glistening squelch of shifting skin, low gurgle underneath. One breath every two seconds. Dry, close, no music, seamless loop. |
| `seven-legs-1` to `-4.wav` | 3.5 s | Fast heavy many-legged creature footsteps in a narrow limestone catacomb: seven long jointed legs with hard pointed tips striking and scraping gritty stone floor and walls in rapid uneven bursts, like an enormous spider sprinting. Distinct sharp taps and scrapes, clicking joints, grit kicked loose, a wet body dragging between them. Close, dry, no music, no voices. |
| `seven-music-1.wav` | 22 s loop | Dark horror chase music loop, a creature hunting you through catacombs: relentless low detuned cello ostinato in a minor key at 140 bpm, harsh col legno string clicks like skittering insect legs, dissonant high violin clusters screeching in swells, sub-bass booms on the downbeat, metallic scrapes, tense ticking. Frantic, claustrophobic, no melody, no vocals, cinematic. Seamless loop. |
| `seven-screech-1` to `-3.wav` (three takes) | 2.6 s | Horror jump-scare creature scream: a many-legged thing violently unfolding from a tight ball in a narrow stone tunnel. A sharp wet crack and a burst of chitin legs snapping open, then a piercing ragged screech, half human scream, half insect shriek, tearing like metal on glass, a deep guttural roar under it and a rattling clicking tremolo through the cry. Very loud, close, distorted at the peak, short stone echo. |
| `shaft-air-1.wav` | 10 s loop | Cold air moving down a deep vertical stone shaft, a low hollow moan, faint and steady |
| `stone-grind-1.wav` | 3 s | A heavy stone slab grinding against stone, one slow scrape |
| `stone-run-1` to `-6.wav` | 3.0 s | Running footsteps in boots on a limestone tunnel floor, sharp contacts, 6 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `stone-walk-1` to `-5.wav` | 4.0 s | Footsteps in leather boots walking on bare limestone floor in a quiet tunnel, solid soft contacts, 5 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `swallower-open-1.wav` | 2.5 s | A huge wet mouth slowly opening, slime stretching and squelching |
| `swallower-shut-1` to `-2.wav` | 3 s | A huge wet mouth snapping shut with a wet chomp, twice with a pause between |
| `switchboard-1.wav` | 8 s loop | An old telephone exchange room, faint relay clicks and a slow mechanical tick |
| `thing-attack-1.wav` | 2 s | An inhuman creature lunging and slashing, a ragged hissing shriek, wet |
| `thing-breath-1.wav` | 5 s loop | A large unseen creature breathing slowly in the dark, wet and rasping, close, no voice |
| `thing-step-1` to `-3.wav` | 4.0 s | A large unseen creature moving on all fours on stone, heavy hands and clawed feet, uneven, 5 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `tin-land-1` to `-2.wav` | 3 s | An empty tin can thrown and bouncing on a stone floor, two separate throws |
| `voisin-music-1.wav` | 15 s loop | An old harpsichord playing a slow dark baroque melody, slightly out of tune, in an empty room |
| `washer-grab-1.wav` | 2 s | Something grabbing a person from under dark water, a sudden splash and struggle |
| `washer-swim-1.wav` | 4 s loop | Something swimming slowly just under the surface of dark water, gentle sloshing |
| `water-drips-1.wav` | 1.5 s | A single water drop falling into a still pool in a stone cave, one clear plip |
| `water-run-1` to `-2.wav` | 3.0 s | Running through shin-deep water in boots, big splashes, 5 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `water-walk-1` to `-4.wav` | 4.0 s | Wading in boots through shin-deep water in a stone tunnel, sloshing, 4 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `wax-melt-1.wav` | 3 s | Thick wax melting and dripping, a soft wet squelch and sizzle |
| `wax-music-box-1.wav` | 15 s loop | An old music box playing a slow lullaby, slightly out of tune |
| `wax-step-1.wav` | 4.0 s | A wax figure walking stiffly on stone, soft heavy waxy thuds, slight squeak, 4 steps (the footstep candidate of 2026-12-04, cut into steps) |
| `wire-drag-1.wav` | 2 s | A long telephone wire dragged along a stone floor, rubbery scrape |
| `wire-leg-1.wav` | 0.6 s | A wire snapping taut around a leg, one quick twang |
| `wire-taut-1.wav` | 1.5 s | A wire pulled taut and straining, creaking tension |
| `wisp-step-1` to `-3.wav` | 3.0 s | Light soft footsteps on dust that seem to follow you, faint, 5 steps (the footstep candidate of 2026-12-04, cut into steps) |

### Exit track, generated with ElevenLabs Music (2026-12-04)

`music-exit-1.mp3`, 75 s, made with ElevenLabs' Music model (`/v1/music`) on the same plan, then levelled to -18 LUFS. Not a recording and not anybody's composition. Prompt: Slow, quiet, melancholy instrumental for the end of a horror game after escaping the catacombs into dawn: solo cello and soft felt piano, a feeling of relief and exhaustion, but with a low uneasy dissonant drone underneath that never resolves. Sparse, dark ambient, no drums, no vocals.

### The Borrowed's voice, generated with ElevenLabs Voice Design (2026-12-05)

`borrowed-got-1.wav`: the words "I got you", for when the Borrowed reaches you (Ric: "a guy deep gravelly voice that says
'I got you'. Creepy scary voice"). Not a recording of anybody and not a clone: a voice designed from a description with
ElevenLabs' voice design (`text_to_voice`), three previews, each speaking a longer line that opens "I got you. I got you...".
The second "I got you" of the first preview (the slow, trailing one) was cut out, made mono 22.05 kHz, faded and
levelled to -16 LUFS; the words were checked back with speech-to-text. The other takes are kept, uncommitted, in
`sound-sources/files/elevenlabs/borrowed/`. Voice description: A very deep, old, gravelly male voice, low bass register,
rough and cracked like a throat full of grit and dust, slow and breathy, speaking very close to the listener's ear in a
hushed, menacing, almost-whisper. Sinister and quietly pleased with itself, a man who has been following someone in the
dark for a long time. Dry, intimate, no reverb, no theatrical villain growl, no accent.

### The Borrowed's three lines, batch K (2026-12-16)

`borrowed-behind-1` to `-3.wav` ("I'm behind you", replacing "I got you" where he reaches you), `borrowed-crypt-1` to
`-3.wav` ("Don't go in there", whispered at the Rue d'Enfer plaque, the crypt when made) and `borrowed-leave-1` to `-3.wav` ("Don't leave me", yelled
from far off by a way off floor 2), for docs/AI-SOUND-BRIEF.md's batch K. The 2026-12-05 voice was never saved to the account, so
it was designed again from the same description with Voice Design (`text_to_voice`) and the first preview saved as
"Catacombs - The Borrowed" (voice id `rLiM5Pom5ftzqlP8eDZR`), so later lines can match it. Each take was spoken by that
voice with Eleven v3 (`text_to_speech`), led by an audio tag for the delivery: `[slowly, pleased]`, `[whispers]`,
`[menacing, close]`; `[breathing heavily] [whispers urgently]`, `[panting] [whispers]`, `[out of breath] [whispering]`;
`[shouting, desperate]`, `[yelling, pleading]`, `[screaming, raw]`. Trimmed to the voice, made mono 22.05 kHz, levelled
to -16 LUFS, faded in 10 ms and out 60 ms; every take's words checked back with speech-to-text. The game plays the three
of each at random. The source MP3s and the three voice previews are kept, uncommitted, in
`sound-sources/files/elevenlabs/borrowed/k/`.

### The washerwoman on the mechanic's job (2026-12-25)

`washer-line-1` to `-5.wav`, her five lines (docs/MECHANIC.md "The washerwoman"), in a voice made with Voice Design and saved as
"Catacombs - The Washerwoman" (voice id `d8ASXE6gX29ZFCbwfMif`), spoken with Eleven v3 behind a tag each (`[softly, sweetly]`,
`[whispers sweetly, slowly]`, `[kindly, coaxing, slowly]`, `[pleased, low, tender]`, `[delighted, whispering slowly]`). Under each, quietly, the
same take about six semitones lower and shaken at 46 Hz, for the growl. Mono 22.05 kHz, -16 LUFS, the words checked back with speech-to-text.
Voice description: A very old, sweet, tender grandmother, in her late eighties, speaking softly and slowly, right at the
listener's ear. Thin, kind, crooning and quietly pleased, but her throat is full of water: a low wet gurgle and a faint gravelly
growl sit under the sweet words. Gentle, intimate, never shouting, no witch cackle, no theatrical villain.

The rest are Sound Effects: `washer-hum-1` (11 s, one 5 s take twice, the second time a little lower and slower: a creepy ghost woman
humming a haunting childlike lullaby very slowly, thin high frail voice, slightly out of tune, notes sliding down eerily, hollow stone
tunnel echo; Ric picked it, and threw out the first hum, a sweet slow lullaby, and three other takes, two of them in her speaking voice), `washer-scream-1`
(2.6 s, two takes laid over each other: an old woman bursting up out of deep water, an explosive splash and at the same instant her long hoarse
scream; and a very old woman's ragged screech cracking into a deep growl), `washer-dark-1` (5 s: a very old woman humming a slow broken nursery lullaby in a minor key right beside your ear, long low notes sagging flat,
her throat rattling and wet, also picked by Ric; it stops dead at 4 s, under five drops a second apart, laid out from one take of a single hollow plink into deep still water in a stone tunnel) and `washer-glide-1` (3.1 s: a long body gliding
through waist-deep water close past you). The hums, the drops and the
scream have a cavern's echo laid on (a few hard early echoes, then a dark tail; Ric: "give it a echo ... we are in caverns"). The sources are kept, uncommitted, in `sound-sources/files/elevenlabs/washer/`.

### HORROR-2: the third man and the Court of Miracles (2026-12-06)

docs/AI-SOUND-BRIEF.md's batch I, for docs/HORROR-2.md (Ric: "good sound which will need to be generated"). The same
Sound Effects model and plan; each take converted to mono 22.05 kHz WAV, levelled to -18 LUFS with a short fade at the
end, and the hits (the scrape, the crutch, the blow) trimmed to start on their first sound (N14). Three takes of every
quiet sign, two of the rest, played without repeating. The begging was checked back with speech-to-text: no words
(Rule 8). The source MP3s are kept, uncommitted, in `sound-sources/files/elevenlabs/horror2/`.

| Files | Length | Prompt |
|---|---|---|
| `tm-shovel-far-1.wav` | 5 s | Take 3 of 3, Ric's pick 2026-12-17 (the other two dropped). A lone man digging with an old iron spade in loose gravel and limestone rubble, heard far away through solid rock deep underground: four or five uneven strokes, the blade biting grit, gravel sliding off the spade, a long pause, two more strokes. Heavily muffled and dull, as if through metres of stone. No voice, no breathing, no music, no wind, no room echo. Irregular rhythm, never even. |
| `tm-dig-wall-1` to `-3.wav` | 5 s | Someone digging inside the stone wall right beside the listener, as if tunnelling through the rock a hand's width away: short scraping spade strokes into packed earth and grit, small stones trickling down inside the wall, muffled by limestone but close and intimate. Uneven strokes that stop and start. No voice, no breathing, no music, no room echo. |
| `tm-steps-extra-1` to `-2.wav` | 4 s | Heavy old leather work boots walking slowly on gritty stone, five steps, each a fraction of a second late as if following someone, and now and then the faint drag of an iron spade held low touching the floor. Quiet and close, slightly muffled. No voice, no breathing, no music, no room echo. |
| `tm-earth-pack-1` to `-2.wav` | 1 s | A handful of wet earth and grit dropped into a canvas backpack: a soft heavy pat, then a trickle of fine gravel sliding down inside the fabric. Close, quiet and dry. No voice, no music. |
| `tm-grunt-1` to `-3.wav` | 1.1–1.4 s | ElevenLabs sound effects, 2026-12-17: an old gravedigger's grunt of effort heaving a shovelful of wet earth, heard muffled through the limestone wall right beside you; three prompts, no words (checked by transcription). Played every 40 s while the red candle is lit. |
| `tm-mound-1.wav` | 2.1 s | Take 2 of 3, Ric's pick 2026-12-17. ElevenLabs sound effects, 2026-12-17: fresh earth piling up out of nowhere to block a stone passage underground, a deep whoosh of soil rising and spilling over itself, wet clods thudding, pebbles rattling down the new heap; no tools, no voice. Played as the third man's mound comes up, for anybody within 20 m. |
| `tm-mound-fall-1.wav` | 2.2 s | Take 3 of 3, Ric's pick 2026-12-17. ElevenLabs sound effects, 2026-12-17: a tall heap of damp earth blocking a tunnel slumping flat all at once, clods spreading over stone, a dull settling thud and a trickle of grit; three prompts. Played as the mound drops when the red candle goes out. |
| `tm-rumble-1.wav` | 2.5 s | Take 1 of 3, Ric's pick 2026-12-17. ElevenLabs sound effects, 2026-12-17: a deep low rumble up through solid rock underfoot, earth and stone shifting, limestone grinding and grit trembling loose, then fading under the floor; not an explosion or thunder; three prompts. Played with the mound's little screen shake as it comes up. |
| `court-beg-far-1` to `-3.wav` | 5 s | Several old beggars murmuring under their breath somewhere far off along a stone ossuary gallery: low pleading mumbles too faint to make out a single word, cracked old voices overlapping, a dry cough, a wet sniff, a sigh, all dulled by distance and stone. No clear speech, no music, no wind. |
| `court-cup-1` to `-3.wav` | 2 s | A few old copper coins rattled in a dented tin cup held out by a shaking hand: three short uneven shakes, a thin metallic jingle and the cup's hollow clank, in a dry stone passage some distance behind the listener. No voice, no music, no room echo. |
| `court-crutch-1` to `-3.wav` | 1.5 s | A heavy old wooden crutch dropped and falling flat onto a stone floor in an empty underground gallery: one sudden hard crack of wood on stone with no fade in, a small bounce and a short clattering roll, then silence. Dry and sharp. No voice, no music. |
| `court-beg-ear-1` to `-2.wav` | 3 s | Many cracked old voices begging in harsh rasping whispers right at the listener's ear from every side at once: rough and grating, like screams held in the throat, overlapping, desperate and greedy, breath hitting the microphone, no words that can be made out. Very close and dry, ending abruptly. No music, no room echo. |
| `court-blow-1` to `-2.wav` | 1 s | One dull heavy blow of a wooden crutch striking a man's shoulder in the dark: a thick padded thud with a crack of wood, and the short breath knocked out of him, no words. Sudden, close and dry. No music, no room echo. |
| `court-coin-pack-1` to `-2.wav` | 1 s | A single small old copper coin dropping into a canvas backpack and clinking once against something metal inside, with a tiny rustle of the fabric. Close and quiet. No voice, no music. |

### Candidates, not in the game (in `sounds/generated/candidates/`, for the listening room)

| File | Length | Prompt |
|---|---|---|
| `candidates/dust-walk-1.wav` | 4.0 s | Footsteps in leather boots walking on dusty limestone grit in a quiet tunnel, soft crunch, 5 steps |
| `candidates/dust-run-1.wav` | 3.0 s | Running footsteps in boots on dusty limestone grit, quick crunches, 6 steps |
| `candidates/dust-careful-1.wav` | 4.0 s | Slow careful footsteps in leather boots on dusty limestone grit, light heel-to-toe, 4 steps |
| `candidates/stone-walk-1.wav` | 4.0 s | Footsteps in leather boots walking on bare limestone floor in a quiet tunnel, solid soft contacts, 5 steps |
| `candidates/stone-run-1.wav` | 3.0 s | Running footsteps in boots on a limestone tunnel floor, sharp contacts, 6 steps |
| `candidates/stone-careful-1.wav` | 4.0 s | Slow careful footsteps in leather boots on bare limestone, quiet, 4 steps |
| `candidates/concrete-walk-1.wav` | 4.0 s | Footsteps in boots on a concrete bunker floor, hard with a slight reflection, 5 steps |
| `candidates/concrete-run-1.wav` | 3.0 s | Running in boots on concrete in a narrow bunker corridor, sharp short echo, 6 steps |
| `candidates/concrete-careful-1.wav` | 4.0 s | Slow careful footsteps in boots on a concrete bunker floor, quiet, 4 steps |
| `candidates/mud-walk-1.wav` | 4.0 s | Walking in boots through thick sticky mud, wet suction as each boot lifts, 4 steps |
| `candidates/mud-run-1.wav` | 3.0 s | Running in boots through thick mud, heavy wet slaps and squelches, 5 steps |
| `candidates/mud-careful-1.wav` | 4.0 s | Slow careful steps through thick sticky mud in boots, wet suction, 3 steps |
| `candidates/mud-pull-1.wav` | 2.0 s | A single boot pulled free of thick sucking mud, wet squelch and release |
| `candidates/water-walk-1.wav` | 4.0 s | Wading in boots through shin-deep water in a stone tunnel, sloshing, 4 steps |
| `candidates/water-run-1.wav` | 3.0 s | Running through shin-deep water in boots, big splashes, 5 steps |
| `candidates/water-careful-1.wav` | 4.0 s | Slow careful wading through shin-deep still water, gentle sloshing, 3 steps |
| `candidates/water-in-1.wav` | 2.0 s | Stepping from dry stone into shin-deep water in boots, one splash then a slosh |
| `candidates/water-out-1.wav` | 2.0 s | Stepping out of shin-deep water onto dry stone in boots, dripping, wet squelch |
| `candidates/wet-boots-stone-1.wav` | 4.0 s | Wet squelching boots walking on dry stone after leaving water, 5 steps |
| `candidates/run-stop-1.wav` | 1.5 s | A runner in boots skidding to a stop on gritty stone, short scrape and scuff |
| `candidates/thing-step-1.wav` | 4.0 s | A large unseen creature moving on all fours on stone, heavy hands and clawed feet, uneven, 5 steps |
| `candidates/buried-step-1.wav` | 4.0 s | A man made of mud and stone walking, heavy wet crumbling footfalls, grit falling, 4 steps |
| `candidates/wax-step-1.wav` | 4.0 s | A wax figure walking stiffly on stone, soft heavy waxy thuds, slight squeak, 4 steps |
| `candidates/acolyte-step-1.wav` | 4.0 s | Bare feet walking on cold stone, soft slaps, 5 steps |
| `candidates/hooded-step-1.wav` | 4.0 s | A man in heavy robes and boots walking slowly on stone, robe swishing, 4 steps |
| `candidates/demon-step-1.wav` | 4.0 s | Something huge with hooves walking on stone, heavy hard clops and scrapes, 4 steps |
| `candidates/ankou-step-1.wav` | 4.0 s | An old man in wooden clogs walking slowly on stone, hollow knocks, 4 steps |
| `candidates/operator-steps-1.wav` | 4.0 s | Work boots walking on a concrete floor, steady, 5 steps |
| `candidates/operator-run-1.wav` | 3.0 s | Work boots running on concrete, fast and heavy, 6 steps |
| `candidates/red-step-1.wav` | 3.0 s | Small quick bare footsteps of a child running on stone, light patter, 8 steps |
| `candidates/mare-step-1.wav` | 3.0 s | Hooves galloping on stone in a tunnel, close, fast, 6 beats |
| `candidates/wisp-step-1.wav` | 3.0 s | Light soft footsteps on dust that seem to follow you, faint, 5 steps |
| `candidates/seven-legs-1.wav` | 3.0 s | Many thin spindly legs scratching and skittering fast on stone, like a huge insect |
| `candidates/skeleton-run-1.wav` | 3.0 s | A skeleton running fast on stone, rapid frantic bone clatter, clacking joints, 6 quick steps |

### HORROR-2 2b: the wisp and the red one (2026-12-06)

docs/AI-SOUND-BRIEF.md's batch J, made and converted as batch I was (mono 22.05 kHz WAV, -18 LUFS, a short fade, the
hits trimmed to their first sound). `red-breath` was refused by the service and is not made.

| Files | Length | Prompt |
|---|---|---|
| `wisp-click-far-1` to `-3.wav` | 1 s | The click of an old metal flashlight being switched on somewhere ahead in a pitch-dark stone tunnel, some distance away: one small dry mechanical click of a thumb switch and the faint tick of the bulb's filament, nothing else. Slightly muffled by distance, short, no room echo added. No voice, no music, no hum. |
| `wisp-turns-1` to `-3.wav` | 2 s | A person close in front of the listener turning round slowly on a gritty stone floor: the slow scuff of boots pivoting, the rustle of a heavy canvas coat and the creak of pack straps, then one soft wet click where a mouth should be, as if lips with no face parted. Very close, dry, intimate. No voice, no breathing, no music. |
| `wisp-white-1` to `-2.wav` | 2 s | A sudden blinding flash heard as sound: an instant harsh high ringing like tinnitus after a bang, rough and buzzing, piercing in the upper mids, starting with no fade in at full strength and slowly thinning away to nothing over two seconds. No explosion, no voice, no music. |
| `red-patter-far-1` to `-3.wav` | 3 s | Small bare feet pattering quickly over gritty stone somewhere behind the listener in a dark tunnel, a few fast light steps like a small child running on tiptoe, then stopping dead. Soft skin slaps and tiny grit crunches, uneven and hurried. Some distance away, slightly muffled. No voice, no breathing, no music. |
| `red-giggle-far-1` to `-3.wav` | 2 s | A small child's single breathy giggle far away down a stone tunnel, quiet and short, cut off abruptly in the middle as if a hand covered the mouth. Thin, slightly rough and airy, heavily dulled by distance and stone. No words, no music, no other voices. |
| `red-unzip-slow-1` to `-2.wav` | 4 s | A canvas backpack being unzipped very slowly and carefully by small fingers, right behind the listener: the coarse metal zip teeth parting one by one in a long uneven pull, stopping, then a little more. Very close, dry and intimate, the fabric creaking under the pull. No voice, no breathing, no music, no room echo. |
| `red-rummage-1` to `-2.wav` | 4 s | Small hands rummaging inside an open canvas backpack right behind the listener: things inside shifted and knocking softly, a tin, a candle stub, cloth, paper rustling, quick and nervous, stopping and starting. Very close and dry, at waist height. No voice, no music, no room echo. |
| `red-bolt-1` to `-3.wav` | 2 s | Small bare feet sprinting away impossibly fast over gritty stone from right beside the listener into a long tunnel: a burst of rapid slapping steps that starts instantly at full speed and races off into the distance, fading within two seconds. Dry, no voice, no music. |
| `red-hand-out-1` to `-3.wav` | 1 s | A small hand snatching something and whipping up out of the mouth of an open canvas backpack right in front of the listener: the tiny knock of an object in the pack, then one fast dry rasp of skin and fingernails dragged over coarse canvas and the flick of the flap, starting instantly and over in a fraction of a second, then nothing. Very close and dry. No voice, no squeak, no music, no room echo. |
| `red-face-pass-1` to `-3.wav` | 1.5 s | Something small crouched behind an open canvas backpack darting past it from one side to the other: a quick scuff of bare feet and knees on gritty stone, a brush of skin against the canvas, and one held breath let out through the nose through a smile, like a giggle kept in, then small bare feet running off fast. Very close, dry and intimate. No words, no music, no room echo. |
| `red-tooth-1` to `-2.wav` | 1 s | A single small milk tooth dropped into a canvas backpack and clicking once against a tin inside, a tiny hard bony tick, with the faintest rustle of fabric. Very close and quiet. No voice, no music. |
| `red-face-gone-1.wav` | 1.8 s | Ric's preview's audition edit of `red-giggle-far-2` with a short tail fade, for his face slipping away (RED-ONE-HANDOFF.md) |
| `red-hand-gone-1.wav` | 1.4 s | Ric's preview's audition edit of `red-hand-out-2`, slowed and low-passed, for his hand letting go of the rim |
