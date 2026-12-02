# Catacombs first batch sound sources

Checked 2026-12-01. Ric asked to "go online and look in free public sounds" for
good sounds he can download and use legally in the game.

**Earlier shortlist. The maintained source links are now beside the matching items
in [SOUND-CHECKLIST.md](SOUND-CHECKLIST.md)**, including the rest of the sound list
(Ric's follow-up on 2026-12-01). This file preserves the first movement pass.

This batch is step 1 of [SOUND-CHECKLIST.md](SOUND-CHECKLIST.md): material footsteps,
water, clothing and movement, including support for squeezes and ladders. The
creature implementation's separate "batch 1" is not the batch numbering here.

**All 18 shortlisted recordings are listed as CC0 on their individual source
pages.** CC0 permits copying, editing and distribution, including commercial use,
without required attribution. See the [Creative Commons CC0 terms](https://creativecommons.org/publicdomain/zero/1.0/).
These recommendations use the creators' recording descriptions and file metadata;
they have not had a listening audition, and are not yet final sound selections.

No audio was generated, downloaded, edited or implemented during this first research
pass. Ric subsequently authorized downloads; the current files and versions are in
[the local download index](sound-sources/README.md). Ric then authorized implementation
(2026-12-01: "Start implementing the sound please in catacombs"); selected first-pass
cuts are in [sounds/CREDITS.md](sounds/CREDITS.md), and the maintained checklist marks
what now plays. This historical source list covers recordings, not a
decision that synthesized or generated audio belongs in Catacombs.

## Download these first

The links below open the original sound pages with preview and download controls.
Freesound shows **Login to download**, so its original downloads require an account.
The two BigSoundBank pages say their downloads do not require an account. Choose
the original WAV or FLAC rather than a compressed preview when available.

| Game use | Original download page and creator | What the recording provides | Selection note |
|---|---|---|---|
| Walking on stone | [Rock walking in mountain boots](https://freesound.org/people/Nox_Sound/sounds/558472/) — Nox_Sound | 20 walking steps; mono WAV, 48 kHz, 24 bit | First candidate for exposed quarry stone. Cut individual steps later. |
| Running on stone | [Rock running in mountain boots](https://freesound.org/people/Nox_Sound/sounds/558471/) — Nox_Sound | Running on rock; mono WAV, 48 kHz, 24 bit | Companion to the walking recording, with the same named footwear. |
| Gravel and gritty floor | [Mountain boots on gravel](https://freesound.org/people/Nox_Sound/sounds/556002/) — Nox_Sound | 11 walking, 10 running, 5 jump/land, 8 scrape and 12 scuff actions; mono WAV, 48 kHz, 24 bit | Especially useful for stops, shuffles and gritty movement. Gravel is not the same as fine dust. |
| Mud | [Mountain boots in mud](https://freesound.org/people/Nox_Sound/sounds/548384/) — Nox_Sound | 5 walking, 5 running and 3 landing actions; mono WAV, 48 kHz, 16 bit | Covers separate walk and run performances rather than merely speeding a walk up. |
| Dusty ground and water | [Footsteps Walk](https://freesound.org/people/Nox_Sound/sounds/490951/) — Nox_Sound | 25 steps: five each on dirty ground, tile, barefoot water, average-depth water and snow; mono WAV, 48 kHz, 24 bit | Use dirty-ground and appropriate water sections. Skip snow; barefoot water is a splash layer, not the player's boot identity. |
| Concrete walking | [Boots walking on concrete](https://freesound.org/people/sturmankin/sounds/272253/) — sturmankin | 30.181 s; basement recording; mono WAV, 48 kHz, 16 bit | A literal concrete-and-boots match. Audition the baked-in basement reflections before adding game reverb. |
| Concrete running | [Fast Steps on Concrete number 1319](https://bigsoundbank.com/fast-steps-on-concrete-s1319.html) — Joseph SARDIN | 39 s of running; mono, 48 kHz, 24 bit; WAV download option | Recorded outdoors. Check for unwanted outdoor background before choosing excerpts. No account required according to the page. |
| Water walking and running | [Water walking running](https://freesound.org/people/obin/sounds/192414/) — obin | 35.345 s; stereo WAV, 48 kHz, 24 bit | A second source for wading and stronger running splashes; compare its perspective with the Nox water sections. |
| Coat and general clothing | [Jacket cloth movement](https://freesound.org/people/Nox_Sound/sounds/555307/) — Nox_Sound | 18.627 s; light/moderate throws and crumpling, short/long movement and pickup; stereo WAV, 96 kHz, 24 bit | First candidate for moving, crouching, squeezing and handling the coat. The free file has its own CC0 listing; the linked full commercial pack is separate. |

The uses and priorities in the last column are proposed fits for the game. Surface
names, counts and technical details come from the linked creators' pages.

## Supporting recordings and alternatives

| Game use | Original download page and creator | What the recording provides | Selection note |
|---|---|---|---|
| Hard-floor walk and run alternative | [Mountain boots on tile](https://freesound.org/people/Nox_Sound/sounds/555868/) — Nox_Sound | 9 walking, 13 running, 5 jump/land, 6 scrape and 5 scuff actions; mono WAV, 48 kHz, 24 bit | Good coverage, but tile is an approximation for bunker concrete. Useful for comparing scuffs and turn sounds. |
| Water alternative without an account | [Shoes in the Water number 690](https://bigsoundbank.com/shoes-in-the-water-s0690.html) — Joseph SARDIN | 53 s; mono, 48 kHz, 16 bit; WAV download option | Walking shoes in water. The page lists studio conditions; audition the perspective and splash size. |
| Walking clothes without footsteps | [Clothes movements walking foley](https://freesound.org/people/xkeril/sounds/788342/) — xkeril | 49.285 s; sweater, denim jacket and trousers; mono WAV, 48 kHz, 16 bit | Creator explicitly says no footstep noise. Later sections contain stronger zipper sounds resembling keys; choose quieter sections for ordinary walking. |
| Running clothes | [Heavy clothes while running](https://freesound.org/people/ValentinPetiteau/sounds/624478/) — ValentinPetiteau | 7.612 s; close recording of heavy trousers/clothes while running; mono WAV, 96 kHz, 24 bit | Candidate for a stronger running fabric layer, separate from footfalls. |
| Backpack movement and rummage | [Backpack rustling sounds](https://freesound.org/people/breadparticles/sounds/657832/) — breadparticles | 25.634 s of repeatedly removing items from a large backpack; mono FLAC, 44.1 kHz, 16 bit | Literal backpack recording. Movement snippets could support pack adjustment; fuller rummaging belongs to the next implementation step. |
| Straps and pack adjustment | [Harness handling](https://freesound.org/people/alec_mackay/sounds/463672/) — alec_mackay | 3:43.331 of harness handling; mono WAV, 44.1 kHz, 24 bit | A material source to audition for straps when taking the pack off or putting it back on. Not a recording of this game's backpack. |
| Small equipment clinks | [Metal buckles](https://freesound.org/people/alec_mackay/sounds/463655/) — alec_mackay | 1:51.037 of buckle handling; mono WAV, 44.1 kHz, 24 bit | Short sparse accents for equipment; avoid a constant jingle with every step. |
| Feet on iron ladder rungs | [Metal ladder rungs feet](https://freesound.org/people/alec_mackay/sounds/463658/) — alec_mackay | 1:13.926 of feet on metal ladder rungs; mono WAV, 44.1 kHz, 24 bit | Closest literal ladder-foot source found in this pass. Extract individual contacts to match climbing. |
| Ladder creaks and handling | [Metal ladder](https://freesound.org/people/alec_mackay/sounds/463649/) — alec_mackay | 1:45.612 of metal ladder foley; mono WAV, 44.1 kHz, 24 bit | Companion material to audition for stressed rungs, grips and creaks. Exact actions are not itemized on the source page. |

## Coverage and remaining gaps

| Checklist need | Candidates | What still needs deciding |
|---|---|---|
| Stone walking and running | Rock walk and rock run | Choose the best individual steps after listening. |
| Dust walking | Dirty-ground section of Footsteps Walk | Confirm that it reads as quarry dust rather than outdoor dirt. |
| Dust running | Gravel run plus dirty-ground candidates | No exact fine-dust boot-running source selected. |
| Concrete walking and running | sturmankin walk and SARDIN run; tile backup | Match perspective and room sound across the different recordings. |
| Mud walking and running | Nox mud | Dedicated boot suction/pulling free still needs an exact candidate or suitable excerpt. |
| Water walking and running | Nox water, obin, SARDIN water | Match water depth; choose entering and leaving splashes. |
| Wet and muddy boots on dry stone | Stone plus water/mud materials | No dedicated wet-sole or muddy-sole recording selected. |
| Careful steps | Quieter contacts within the surface recordings | These are not dedicated sneak performances. Lower gain alone may not capture careful movement. |
| Stopping, shuffling and sideways steps | Gravel and tile scrape/scuff actions | Check material and foot movement before assigning each excerpt. |
| Coat movement and squeezes | Nox jacket, xkeril clothes, heavy running clothes | No dedicated coat-on-stone scrape selected. |
| Pack off and back on | Backpack rustle, harness and buckle material | Exact synchronized takes still need selection. |
| Crawling and getting down/up | Cloth material plus suitable scuffs | No complete belly-crawl recording selected. Do not substitute ordinary boot steps. |
| Climbing | Ladder rung feet and ladder foley | Hand grips, timing and shaft acoustics still need a pass. |
| Bones shifting during crawls | None selected | Dedicated bone clatters remain open. |
| Controlled exhale and climb effort | None selected | Dedicated human breathing performances remain open. |

The acoustic transitions, reverberation and muffling in the checklist are playback
behaviour, not additional footstep downloads. Prefer source excerpts without heavy
existing echo so those behaviours can be applied consistently later.

## Licenses and credit records

All entries above were checked individually for **Creative Commons 0**. A pack,
creator or website can contain mixed licenses; the license of one sound does not
apply automatically to everything next to it. The free Nox jacket recording does
not grant a license to its separately advertised paid collection.

CC0 permits commercial distribution, modification and use in a browser game,
without required attribution. It does not itself clear unrelated third-party
rights in a recording, such as music someone recorded from a radio. These picks
are described as footsteps or foley rather than music captures. The primary
[CC0 deed](https://creativecommons.org/publicdomain/zero/1.0/) explains both the
permissions and the rights outside the dedication.

Optional credit format for any recording actually selected later:

> Sound title — Creator — Original source page — CC0 1.0. Edited by trimming,
> level adjustment and/or conversion, as applicable.

Keep a record alongside each eventual download of the original filename, creator,
source URL, license URL, download date and actual edits. This is a source shortlist,
not a statement that the game already uses or credits these recordings.

| Creator | Shortlisted recordings | License |
|---|---|---|
| Nox_Sound | Rock walk 558472; rock run 558471; gravel 556002; mud 548384; mixed footsteps 490951; jacket 555307; tile 555868 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| sturmankin | Concrete boots walk 272253 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| Joseph SARDIN | Concrete run 1319; shoes in water 690 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| obin | Water walking running 192414 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| xkeril | Walking clothes 788342 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| ValentinPetiteau | Heavy running clothes 624478 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| breadparticles | Backpack rustling 657832 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |
| alec_mackay | Harness 463672; buckles 463655; ladder rung feet 463658; ladder 463649 | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/) |

## Candidates left out

- [Nylon backpack handling by jerry.berumen](https://freesound.org/people/jerry.berumen/sounds/769417/)
  is **CC BY 4.0**, not CC0. It can be used commercially with the required credit,
  license link and indication of modifications; it is an optional alternative, not
  one of the 18 CC0 picks. See the [CC BY 4.0 terms](https://creativecommons.org/licenses/by/4.0/).
- [Climbing Ladder by Mountain852](https://soundspool.com/sounds/climbing-ladder)
  is labelled CC BY-NC by the directory. It was not selected: that is not permission
  for commercial use, and the original asset license was not verified in this pass.
- [SFXMint ladder sounds](https://sfxmint.com/sounds/ladder-climb) are offered as
  CC0 but the site identifies them as generated or synthesized. They were not
  selected for this recorded-foley shortlist.
- [FALL-E heavy cloth](https://freesound.org/people/FALL-E/sounds/702904/) is marked
  AI-generated on its source page and was not selected.
