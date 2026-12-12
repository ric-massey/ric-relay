# Catacombs sound checklist

Created 2026-12-01. This is the sound backlog for the game's actions, environments,
interface and full designed cast. Each unchecked item is a cue to consider, record,
source and eventually wire to the corresponding action. One recording may cover
several cues; repeated sounds will need variations.

Ric specifically called out "different characters footsteps attacks screams", "the
nuns praying", "the doors closing", "footsteps on different grounds" and "a lantern
turning on". The praying nuns are covered under the Choir, card 16. Their exact
character design remains the one on that card.

**Implementation authorized 2026-12-01: "Start implementing the sound please in catacombs".** Ric initially said "Don't make the sounds yet", then
requested online source research, then asked for links beside the items throughout
this checklist: "getting the links putting them next to the item they are covering".
The download candidates now live beside their matching items below. The earlier
The first-batch shortlist that came before it was folded in and removed (2026-12-02). Ric later authorized **downloading** the current
candidates: "Download all of them please" (2026-12-01). The local files and their
versions are listed in [sound-sources/README.md](../sound-sources/README.md), with
source/license/checksum records in [the download manifest](../sound-sources/manifest.json).
This list includes
existing gameplay and future encounters; a listed sound does not mean its action is
already playable. Character implementations are being added in batches, so check
the current code before wiring any cue. Optional treatments and actions that need
additional gameplay are identified beside their entries.

The character cards prescribe some music, warning sounds and silences. Ric's later
audio decisions recorded below take precedence over earlier dialogue suggestions
on those cards. Other sound treatments below are proposals, not new settled game rules. KONDRITE's rule of
recorded rather than synthesized sounds does not carry over as written: on 2026-12-04 Ric
chose AI-generated sounds for gaps here, and said "not synth" — no procedural/oscillator
synthesis. Each generated file gets a manifest entry and a credit (tool, date, prompt) like
any recording. What to generate, and how, is [AI-SOUND-BRIEF.md](AI-SOUND-BRIEF.md).

## Source status

Links beside the individual items are the primary download/preview pages. The original candidates were individually license-checked on **2026-12-01**:
CC0 except S144, an explicit public-domain dedication. Later additions were checked
on **2026-12-02** and include CC-BY 3.0, CC-BY-SA 3.0/4.0 and the performed Stop
warning under **CC-BY-NC 4.0** (noncommercial use with credit). Preserve each
source's terms; the recording's permission matters separately from the composition. [CC0 terms](https://creativecommons.org/publicdomain/zero/1.0/);
[S144 dedication](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg#Licensing).
Freesound requires an account to download originals. The linked itch.io pack is
free with optional payment; OpenGameArt and Commons provide file links. These links
are candidates based on creator descriptions and license checks, not
listening-approved final assets.

- **Candidate** means the source describes the action or a close alternative.
- **Layer material** means recordings that could be combined or adapted later;
  the link does not supply the finished creature or exact action.
- **Source still needed** identifies an unresolved performance, sometimes beside
  a useful but incomplete reference.
- **Design open** marks a sourced option whose final voice/treatment is not settled.
- **Decision pending** leaves a concept undecided; **deferred** parks a possible
  feature. Neither is a request to invent dialogue or select music now.
- **Not needed** and **text only** retire the associated audio requirement.
- **Playback behaviour** and **intentional silence** do not need a new download.

Multiple links can be alternatives or material for different phases of an action;
they are not instructions to play all the recordings together. The pass covers all
805 original checklist entries, including retired proposals preserved as decisions.
The original research pass linked 710 entries using 163 sources/packs; the full index
now retains 190 sources (180 CC0, six CC-BY 3.0, one each CC-BY-SA 3.0/4.0 and
CC-BY-NC 4.0, and one public-domain recording), including
nine earlier references that are no longer assigned to a cue. Other entries record
playback, silence, text-only interactions, removed requirements or pending decisions.
A link does not mean the cue is finished; casting and arrangement limitations beside
other candidates still apply.

The second research pass added 24 sources, including full sung plainsong, a full
choral performance, original French voice material, warning lines, female attack
takes, crawling, real fabric tears, barrel handling and a literal flashlight drop.
Ric's subsequent decisions replace the former list of 13 unresolved entries:

- Cataphile conversation, gossip and spoken directions are **not needed**; they
  should mostly ignore the player.
- La Voisin is **silent with text**. The White Lady's dialogue is **text**. The
  operator's number request is **text with a typed response**.
- The man reading **whispers words you cannot understand** (Ric, 2026-12-01).
  This replaces the earlier nine-word passage: no written line or exact word count.
  [S169](https://freesound.org/people/frosthardr/sounds/346638/) is a CC0 gibberish/whisper candidate.
- Named callers and extra French caller variations are **deferred and may be
  omitted**. Both entries refer to the same proposed switchboard dialogue branch.
- Entering the final hall gets a **bell**: the initial S168 candidate was replaced
  by [S187](https://freesound.org/people/RP1312/sounds/350616/) after Ric heard voices. Discovering the pack/light needs **no sound**; the ending
  itself is **silent**. Leaving gets **music, with the track/style undecided**.

These decisions are Ric's, 2026-12-01, following the numbered unresolved list.
There is now **one undecided audio concept** from that list (exit music), plus
**two deferred caller checklist entries for one optional
puzzle branch**. The earlier 13-entry missing-performance count no longer applies.
Dialogue and ending source references retired by these decisions stay in the index
for traceability, not as instructions to bring those sounds back.

All **181 currently assigned sources/packs have been downloaded** under Ric's
later authorization, totaling 229.2 MiB. Checksums, MP3 frames, Ogg pages and the
voice-pack archive CRCs were verified; the pack contains 90 audio clips.
Freesound downloads are its public high-quality MP3 previews, and the two
BigSoundBank downloads are public player MP3s; these are compressed copies, not the
original uploaded files. Commons provides the original chant/choir recordings and
OpenGameArt the original voice-pack ZIP and S170 footstep WAV (selected by Ric, 2026-12-02). The local index distinguishes each version.
Nine retired references are excluded. The original implementation shipped 48 recording
cuts: surface/pace footsteps, climbing contacts, pack/cloth handling, light/battery
actions and thrown-object impacts. [Credits and cuts](../sounds/CREDITS.md) and the
[first-pass scope](../README.md#sound) record what plays.
Checked items below mean a first playable implementation, not final mix approval.
Ric subsequently said **"go for it"** to the remaining playable sound categories.
The current pass ships **221 clips from 100 sources**, with the cast, operator,
Choir sequence, three-note warning, music excerpts, ambience, doors and handling
wired to current actions. See [the audible cast and world](../README.md#what-plays-now)
and [credits/arrangement limits](../sounds/CREDITS.md). The sound scene reads existing
world state; it does not add new encounters or interactions. Seven prayer layers
are arranged from three recorded performances; the choir is a mixed ensemble.
Dedicated casting, careful/concrete takes, future interactions and exit music
remain open. Unchecked micro-actions are not a promise that they are playable.
Source IDs below link to the actual sound pages; the
[download source index](#download-sources) records creators and known limitations.
A matching source for one movement does not provide a character's entire voice or
footstep set. Radio captures and live choir performances without clear rights to
the underlying music were not selected. Sources with contradictory extra reuse
restrictions were also excluded despite their CC0 labels.

S171 is selected for backpack opening/closing; S172 supplies the new cloth cuts.
The numbered door/key recordings need a choice in [the listening booth](../sounds/listen.html)
before assigning one to chests.

- [ ] Choose a chest opening from the numbered door/key candidates. — [S172](https://opengameart.org/content/202-more-sound-effects) (CC0).

## Listening review revisions (2026-12-02)

Ric requested the last water-drop file, chalk/page/inventory replacements, natural
voices, a dark scream and attack, and urgent overlapping prayers. Stone/mud now
choose random variants with repeat control; dust running uses one contact. Crawl
and squeeze share one movement bed. Backpack closing reverses opening exactly.
Map/book/page sounds follow their visual animation hooks; reduced motion gives
one immediate fold. The listening room includes an All seven prayer mix and six
inventory candidates. Title music starts after interaction, stops for play, and
never enters a floor-music pool. The warning voice
remains a listening choice: its new performed male Stop is unpitched, not a synthetic voice.

- [x] Ambient Water Drips 4, selected revision material. — [S180](https://opengameart.org/content/ambient-water-drips) (Blender Foundation; CC-BY 3.0).
- [x] Drawing with chalk 1, selected revision material. — [S181](https://opengameart.org/content/drawing-with-chalk) (sinny; CC0).
- [x] Drawing with chalk 2, selected revision material. — [S182](https://opengameart.org/content/drawing-with-chalk) (sinny; CC0).
- [x] The Messy Feast, selected revision material. — [S183](https://opengameart.org/content/the-messy-feast) (Eldritch Grim; CC0).
- [x] Page Flips, selected revision material. — [S184](https://opengameart.org/content/page-flips) (Wandering Door Games; CC-BY-SA 4.0).
- [x] Inventory Sound Effects, selected revision material. — [S185](https://opengameart.org/content/inventory-sound-effects) (artisticdude; CC-BY 3.0).
- [x] Spelunker's Anthem (Cave Theme), selected revision material. — [S186](https://opengameart.org/content/spelunkers-anthem-cave-theme) (Insydnis; CC-BY 3.0).
- [ ] Zombie Skeleton Monster Voice Effects, downloaded alternative; no shipped take selected. — [S188](https://opengameart.org/content/zombie-skeleton-monster-voice-effects) (ArcadeParty; CC0).
- [x] Male Grunt Yelling Sounds, selected revision material. — [S189](https://opengameart.org/content/male-gruntyelling-sounds) (HaelDB; CC0).
- [x] Clean single hall bell. — [S187](https://freesound.org/people/RP1312/sounds/350616/) (RP1312; CC0).
- [x] Performed male Stop warning. — [S190](https://freesound.org/people/Robinhood76/sounds/60521/) (Robinhood76; CC-BY-NC 4.0; noncommercial personal-game use).

## Core movement

### Footsteps on different ground

Cleanup, 2026-12-01: Ric reported a sprint squeak, gravel like "minecraft breaking a box",
and extra "air". All player clips now use tighter contact cuts at recorded pitch;
S045 dirt replaces S060 gravel and selected S133 shoe splashes replace S135 water.
The quieter sprint gain and proximity remain. Ric subsequently selected S170 for dry feet (2026-12-02), superseding S045 dirt and S109/S110 player contacts; creature-specific cuts keep their sources. Walking-recorded contacts supply the
faster movement cadence where noted; dedicated careful performances remain pending.

- [x] Normal boots on dusty quarry floor. — [S170](https://opengameart.org/content/footsteps) (spookymodem; CC-BY 3.0). Ric's selected lighter cave footsteps; random contacts with repeat control; final crunch uncommon.
- [ ] Careful steps on dust. — [S170](https://opengameart.org/content/footsteps) (spookymodem; CC-BY 3.0). Quieter walking cuts are wired; a dedicated careful performance remains pending.
- [x] Running on dust. — [S170](https://opengameart.org/content/footsteps) (spookymodem; CC-BY 3.0). One consistent contact at sprint cadence.
- [x] Normal boots on exposed stone. — [S036](https://freesound.org/people/sturmankin/sounds/272253/) (sturmankin; CC0). Six single boot steps on concrete, random with repeat control (2026-12-02; Ric found S170 on stone "doesnt sound like footsteps at all").
- [ ] Careful steps on stone. — [S170](https://opengameart.org/content/footsteps) (spookymodem; CC-BY 3.0). Quieter walking cuts are wired; a dedicated careful performance remains pending.
- [x] Running on stone. — [S037](https://bigsoundbank.com/fast-steps-on-concrete-s1319.html) (Joseph SARDIN; CC0). Six short single steps at sprint cadence, random with repeat control (2026-12-02).
- [ ] Normal boots on bunker concrete. — [S036](https://freesound.org/people/sturmankin/sounds/272253/) (CC0; candidate). Recorded basement boots; choose quieter contacts for careful pace.
- [ ] Careful steps on concrete. — [S036](https://freesound.org/people/sturmankin/sounds/272253/) (CC0; candidate). Recorded basement boots; choose quieter contacts for careful pace.
- [ ] Running on concrete, with sharper reflections. — [S037](https://bigsoundbank.com/fast-steps-on-concrete-s1319.html) (CC0; candidate). Recorded concrete run outdoors.
- [x] Walking through mud. — [S088](https://freesound.org/people/Nox_Sound/sounds/548384/) (CC0; candidate). Four contacts choose randomly with no immediate repeat; careful performance remains reviewable.
- [ ] Pulling a boot free of mud. — [S088](https://freesound.org/people/Nox_Sound/sounds/548384/) (CC0; candidate). Four contacts choose randomly with no immediate repeat; careful performance remains reviewable.
- [ ] Careful movement through mud. — [S088](https://freesound.org/people/Nox_Sound/sounds/548384/) (CC0; candidate). Four contacts choose randomly with no immediate repeat; careful performance remains reviewable.
- [x] Running through mud. — [S088](https://freesound.org/people/Nox_Sound/sounds/548384/) (CC0; candidate). Four contacts choose randomly with no immediate repeat; careful performance remains reviewable.
- [x] Walking through standing water. — [S133](https://bigsoundbank.com/shoes-in-the-water-s0690.html) (CC0; selected shoe-splash contacts).
- [ ] Careful wading. — [S135](https://freesound.org/people/obin/sounds/192414/) + [S045](https://freesound.org/people/Nox_Sound/sounds/490951/) + [S133](https://bigsoundbank.com/shoes-in-the-water-s0690.html) (CC0; candidate). Choose the correct depth and gait; excerpt splash transitions.
- [x] Running through water with larger splashes. — [S133](https://bigsoundbank.com/shoes-in-the-water-s0690.html) (CC0; shorter shoe splashes at sprint cadence; dedicated running performance still reviewable).
- [ ] Entering water from dry ground. — [S135](https://freesound.org/people/obin/sounds/192414/) + [S045](https://freesound.org/people/Nox_Sound/sounds/490951/) + [S133](https://bigsoundbank.com/shoes-in-the-water-s0690.html) (CC0; candidate). Choose the correct depth and gait; excerpt splash transitions.
- [ ] Stepping out of water. — [S135](https://freesound.org/people/obin/sounds/192414/) + [S045](https://freesound.org/people/Nox_Sound/sounds/490951/) + [S133](https://bigsoundbank.com/shoes-in-the-water-s0690.html) (CC0; candidate). Choose the correct depth and gait; excerpt splash transitions.
- [ ] Wet boots continuing onto dry stone. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) + [S008](https://freesound.org/people/SpliceSound/sounds/338106/) (CC0; layer material). Wet-sole layer; barefoot wet tile is a material substitute.
- [ ] Muddy boots continuing onto stone. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) + [S088](https://freesound.org/people/Nox_Sound/sounds/548384/) (CC0; layer material). Combine contacts; muddy soles on stone are not a dedicated take.
- [ ] Loose gravel shifting underfoot where that ground exists. — [S060](https://freesound.org/people/Nox_Sound/sounds/556002/) (CC0; candidate). Use scrape/scuff sections for stops and turns.
- [ ] A stopping step after running. — [S060](https://freesound.org/people/Nox_Sound/sounds/556002/) + [S128](https://freesound.org/people/Nox_Sound/sounds/555868/) (CC0; candidate). Use scrape/scuff sections matching the actual floor; these are alternatives.
- [ ] Small boot adjustments when turning in place, if movement warrants it. — [S060](https://freesound.org/people/Nox_Sound/sounds/556002/) + [S128](https://freesound.org/people/Nox_Sound/sounds/555868/) (CC0; candidate). Use scrape/scuff sections matching the actual floor; these are alternatives.
- [x] Material transitions without restarting or doubling a footstep. — Playback behaviour; no separate audio download.

Use multiple performances per surface and pace. Match footfalls to actual movement
and gait; no walking sounds while stationary or ordinary boot steps during a crawl.

### Clothing and carried equipment

- [ ] Backpack fabric and straps moving while walking. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S034](https://freesound.org/people/xkeril/sounds/788342/) (CC0; layer material). Select matching cloth/pack snippets.
- [ ] Stronger backpack movement while running. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S113](https://freesound.org/people/ValentinPetiteau/sounds/624478/) (CC0; layer material). Select matching cloth/pack snippets.
- [ ] Loose equipment lightly knocking together. — [S020](https://freesound.org/people/alec_mackay/sounds/463655/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Sparse equipment layer.
- [ ] Clothing moving on turns and direction changes. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S034](https://freesound.org/people/xkeril/sounds/788342/) (CC0; layer material). Select matching cloth/pack snippets.
- [ ] Quieter clothing movement at careful pace. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S034](https://freesound.org/people/xkeril/sounds/788342/) (CC0; layer material). Select matching cloth/pack snippets.
- [ ] Wet clothing movement after leaving water. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; candidate).
- [ ] Equipment settling after stopping. — [S020](https://freesound.org/people/alec_mackay/sounds/463655/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Sparse equipment layer.

### Squeezing and crawling

- [ ] Moving the pack off the shoulders for a squeeze. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Pack adjustment layers.
- [ ] Lowering the flashlight. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Handling layer; lowering/raising is not a switch click.
- [ ] Turning sideways against rock. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S035](https://freesound.org/people/sdavega/sounds/881570/) (CC0; layer material). Posture/crawl material; no complete belly-crawl take selected.
- [ ] Coat scraping the wall. — [S035](https://freesound.org/people/sdavega/sounds/881570/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Window-frame cloth and stone texture are substitutes for coat-on-rock.
- [ ] Pack scraping through beside the player. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Pack adjustment layers.
- [ ] Sideways boot shuffles. — [S060](https://freesound.org/people/Nox_Sound/sounds/556002/) (CC0; candidate). Scrape/scuff excerpts, not a walking loop.
- [ ] A controlled exhale at the tightest point. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Grit falling from contact with the wall. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) (CC0; candidate).
- [ ] Clearing the squeeze. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S035](https://freesound.org/people/sdavega/sounds/881570/) (CC0; layer material). Posture/crawl material; no complete belly-crawl take selected.
- [ ] Putting the pack back into position. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Pack adjustment layers.
- [ ] Raising the flashlight again. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Handling layer; lowering/raising is not a switch click.
- [ ] Getting onto hands and knees. — [S071](https://freesound.org/people/josecruz98/sounds/393021/) + [S156](https://freesound.org/people/heavenly-roads/sounds/510214/) (CC0; layer material). Existing kneel take plus a crawl alternative; choose the matching transition rather than playing both by default.
- [ ] Lowering onto the belly. — [S071](https://freesound.org/people/josecruz98/sounds/393021/) + [S159](https://freesound.org/people/dynamique/sounds/554561/) + [S156](https://freesound.org/people/heavenly-roads/sounds/510214/) (CC0; layer material). Kneel, fabric and crawl material; the belly transition is still a later construction, not a finished recording.
- [ ] Forearms and clothing dragging over the floor. — [S156](https://freesound.org/people/heavenly-roads/sounds/510214/) + [S159](https://freesound.org/people/dynamique/sounds/554561/) + [S035](https://freesound.org/people/sdavega/sounds/881570/) (CC0; layer material). Crawl and fabric recordings to audition together; the crawl source does not document belly posture or floor material.
- [ ] Knees and boots pushing against the floor. — [S060](https://freesound.org/people/Nox_Sound/sounds/556002/) (CC0; candidate). Scrape/scuff excerpts, not a walking loop.
- [ ] Bones shifting while crawling beneath a heap. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone/stick material; time to the actual crawl.
- [ ] Individual bones clicking together. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone/stick material; time to the actual crawl.
- [ ] A heavier bone settling behind the player. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone/stick material; time to the actual crawl.
- [ ] Crawling out of the heap. — [S156](https://freesound.org/people/heavenly-roads/sounds/510214/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material). Crawl plus bone-contact material; match the exit movement and surface rather than looping blindly.
- [ ] Standing up and readjusting equipment. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S035](https://freesound.org/people/sdavega/sounds/881570/) (CC0; layer material). Posture/crawl material; no complete belly-crawl take selected.

### Shafts and ladders

- [ ] Grabbing an iron rung. — [S077](https://freesound.org/people/alec_mackay/sounds/463658/) + [S076](https://freesound.org/people/alec_mackay/sounds/463649/) (CC0; layer material). Select individual rung/grip/creak contacts.
- [x] Boots landing on successive rungs. — [S077](https://freesound.org/people/alec_mackay/sounds/463658/) + [S076](https://freesound.org/people/alec_mackay/sounds/463649/) (CC0; layer material). Select individual rung/grip/creak contacts.
- [ ] Alternating hand grips. — [S077](https://freesound.org/people/alec_mackay/sounds/463658/) + [S076](https://freesound.org/people/alec_mackay/sounds/463649/) (CC0; layer material). Select individual rung/grip/creak contacts.
- [ ] Ladder or rung creaks. — [S077](https://freesound.org/people/alec_mackay/sounds/463658/) + [S076](https://freesound.org/people/alec_mackay/sounds/463649/) (CC0; layer material). Select individual rung/grip/creak contacts.
- [ ] Pack brushing the shaft wall. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S035](https://freesound.org/people/sdavega/sounds/881570/) (CC0; layer material).
- [ ] Debris falling down the shaft. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; candidate).
- [ ] Breathing during a climb. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Stepping off the ladder onto a floor. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [ ] Starting the descent from the surface. — [S077](https://freesound.org/people/alec_mackay/sounds/463658/) + [S076](https://freesound.org/people/alec_mackay/sounds/463649/) (CC0; layer material). Select individual rung/grip/creak contacts.
- [ ] Surface sound becoming muffled during descent. — Mix and filtering transition; no separate sound download.
- [ ] Changing shaft echo with depth. — Mix and filtering transition; no separate sound download.
- [ ] Climbing back toward the surface. — [S077](https://freesound.org/people/alec_mackay/sounds/463658/) + [S076](https://freesound.org/people/alec_mackay/sounds/463649/) (CC0; layer material). Select individual rung/grip/creak contacts.
- [ ] Surface ambience returning near the exit. — Mix and filtering transition; no separate sound download.
- [ ] Final footstep and equipment movement on getting out. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [ ] Acoustic transition on the mapped descent between levels. — Mix and filtering transition; no separate sound download.

Manhole cover lifting, scraping and slamming need cues only if opening and closing
covers become actual actions. They are not currently animated interactions.

## The player

### Breathing and injury

- [ ] Quiet resting breathing, if used. — [S018](https://freesound.org/people/zogmachine/sounds/202606/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Breathing while walking. — [S018](https://freesound.org/people/zogmachine/sounds/202606/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Heavier breathing while running. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Breathing settling after running. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Effort sounds in a squeeze. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Restrained pain grunts with several performances. — [S063](https://freesound.org/people/Kodack/sounds/256603/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; candidate). Voice pool; cast and select separate performances.
- [ ] A stronger reaction to a lethal blow. — [S063](https://freesound.org/people/Kodack/sounds/256603/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; candidate). Voice pool; cast and select separate performances.
- [ ] Injured breathing. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Clothing and equipment jolting when struck. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S020](https://freesound.org/people/alec_mackay/sounds/463655/) (CC0; layer material).
- [ ] The body hitting the ground on death. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) (CC0; layer material). Carpeted body fall needs a stone-contact layer.
- [ ] The carried weapon dropping on death. — [S043](https://freesound.org/people/Starvolt/sounds/189216/) + [S006](https://freesound.org/people/kyles/sounds/453329/) (CC0; layer material). Select by carried weapon; metal-drop materials.
- [ ] A final breath. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Restrained blood drips where they would be audible. — [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Water-drop substitute; very quiet blood texture only.

There is no stamina system in the audited rules. Breathing should follow movement
and injury without implying a stamina meter.

### First aid

- [ ] Opening the first aid kit. — [S001](https://freesound.org/people/SpliceSound/sounds/188189/) + [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) (CC0; layer material). Packet and kit handling material.
- [ ] Moving supplies inside it. — [S001](https://freesound.org/people/SpliceSound/sounds/188189/) + [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) (CC0; layer material). Packet and kit handling material.
- [ ] Opening a dressing or packet. — [S001](https://freesound.org/people/SpliceSound/sounds/188189/) + [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) (CC0; layer material). Packet and kit handling material.
- [ ] Cleaning a wound. — [S005](https://freesound.org/people/toefur/sounds/288924/) + [S001](https://freesound.org/people/SpliceSound/sounds/188189/) (CC0; layer material). Cleaning remains a layer proposal, not a dedicated wound-cleaning take.
- [ ] Unrolling a bandage. — [S005](https://freesound.org/people/toefur/sounds/288924/) + [S001](https://freesound.org/people/SpliceSound/sounds/188189/) (CC0; layer material). Cleaning remains a layer proposal, not a dedicated wound-cleaning take.
- [ ] Tightening the bandage. — [S005](https://freesound.org/people/toefur/sounds/288924/) + [S001](https://freesound.org/people/SpliceSound/sounds/188189/) (CC0; layer material). Cleaning remains a layer proposal, not a dedicated wound-cleaning take.
- [ ] Closing the kit. — [S001](https://freesound.org/people/SpliceSound/sounds/188189/) + [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) (CC0; layer material). Packet and kit handling material.
- [ ] Putting the kit away. — [S001](https://freesound.org/people/SpliceSound/sounds/188189/) + [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) (CC0; layer material). Packet and kit handling material.

## Lights and fuel

### Flashlight and headlamp

- [x] Flashlight switch on. — [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; candidate). Switch action only; no electronic failure beep.
- [x] Flashlight switch off. — [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; candidate). Switch action only; no electronic failure beep.
- [ ] Handling the flashlight. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Handling/strap layer; no switch sound unless actually pressed.
- [ ] Lowering it for the pack, searching, crawling or squeezing. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Handling/strap layer; no switch sound unless actually pressed.
- [ ] Raising it again. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Handling/strap layer; no switch sound unless actually pressed.
- [x] Opening the battery compartment. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) + [S010](https://freesound.org/people/loganzsound/sounds/871541/) (CC0; layer material). Calculator cells and controller-cover substitutes.
- [ ] Removing depleted batteries. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) + [S010](https://freesound.org/people/loganzsound/sounds/871541/) (CC0; layer material). Calculator cells and controller-cover substitutes.
- [ ] Batteries knocking together in the hand. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) + [S010](https://freesound.org/people/loganzsound/sounds/871541/) (CC0; layer material). Calculator cells and controller-cover substitutes.
- [ ] Inserting replacements. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) + [S010](https://freesound.org/people/loganzsound/sounds/871541/) (CC0; layer material). Calculator cells and controller-cover substitutes.
- [x] Closing the compartment. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) + [S010](https://freesound.org/people/loganzsound/sounds/871541/) (CC0; layer material). Calculator cells and controller-cover substitutes.
- [ ] The switch or contact as light returns. — [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; candidate). Switch action only; no electronic failure beep.
- [ ] An unsuccessful switch attempt with dead batteries. — [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; candidate). Switch action only; no electronic failure beep.
- [ ] Handling or putting on the headlamp. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Handling/strap layer; no switch sound unless actually pressed.
- [x] Headlamp switch on. — [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; candidate). Switch action only; no electronic failure beep.
- [x] Headlamp switch off. — [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; candidate). Switch action only; no electronic failure beep.
- [ ] Replacing the headlamp batteries. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) + [S010](https://freesound.org/people/loganzsound/sounds/871541/) (CC0; layer material). Calculator cells and controller-cover substitutes.
- [ ] Putting the headlamp away. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Handling/strap layer; no switch sound unless actually pressed.

Normal flashlight depletion is smooth. Do not add flickering, electrical crackling
or warning beeps that contradict that behaviour. Battery replacement lasts 2.6 s;
handling should fit that interval.

### Matches and candles

- [ ] Opening the matchbox. — [S085](https://freesound.org/people/ken788/sounds/386771/) + [S084](https://freesound.org/people/JarredGibb/sounds/248238/) (CC0; candidate).
- [ ] Matches shifting inside. — [S084](https://freesound.org/people/JarredGibb/sounds/248238/) (CC0; candidate).
- [ ] Taking out a match. — [S084](https://freesound.org/people/JarredGibb/sounds/248238/) (CC0; candidate).
- [x] Striking a match. — [S083](https://freesound.org/people/JarredGibb/sounds/248236/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; layer material). Isolate the match/wick portion.
- [ ] The match catching. — [S083](https://freesound.org/people/JarredGibb/sounds/248236/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; layer material). Isolate the match/wick portion.
- [ ] Its brief close flame. — [S083](https://freesound.org/people/JarredGibb/sounds/248236/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; layer material). Isolate the match/wick portion.
- [ ] Lighting a candle. — [S083](https://freesound.org/people/JarredGibb/sounds/248236/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; layer material). Wick source includes a gas lighter; omit that part.
- [x] Blowing or snuffing a candle out. — [S119](https://freesound.org/people/Krokulator/sounds/653911/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; candidate). Choose a tiny close excerpt; do not exaggerate candles.
- [x] Running extinguishing a candle. — [S119](https://freesound.org/people/Krokulator/sounds/653911/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; candidate). Choose a tiny close excerpt; do not exaggerate candles.
- [ ] Setting a burning candle down. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Small handling and wick layers.
- [ ] Picking a burning candle up. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Small handling and wick layers.
- [ ] A tiny wick sputter as a candle finishes, if used. — [S119](https://freesound.org/people/Krokulator/sounds/653911/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; candidate). Choose a tiny close excerpt; do not exaggerate candles.

Ordinary candles should be almost inaudible, including when many are in a room.

### Oil lantern

- [ ] Handling the metal lantern body. — [S079](https://freesound.org/people/ImAFoley/sounds/516739/) + [S078](https://freesound.org/people/ImAFoley/sounds/516740/) (CC0; candidate).
- [ ] Its handle moving and rattling. — [S079](https://freesound.org/people/ImAFoley/sounds/516739/) + [S078](https://freesound.org/people/ImAFoley/sounds/516740/) (CC0; candidate).
- [ ] Opening the oil flask. — [S091](https://freesound.org/people/PhilllChabbb/sounds/264455/) (CC0; candidate). Canister-to-bottle oil recording; choose handling or pour excerpt.
- [ ] Pouring oil into the lantern. — [S091](https://freesound.org/people/PhilllChabbb/sounds/264455/) (CC0; candidate). Canister-to-bottle oil recording; choose handling or pour excerpt.
- [ ] Closing the flask. — [S091](https://freesound.org/people/PhilllChabbb/sounds/264455/) (CC0; candidate). Canister-to-bottle oil recording; choose handling or pour excerpt.
- [ ] Accessing or adjusting the wick as part of lighting. — [S078](https://freesound.org/people/ImAFoley/sounds/516740/) (CC0; candidate).
- [ ] Striking the match to light the lantern. — [S083](https://freesound.org/people/JarredGibb/sounds/248236/) (CC0; candidate).
- [ ] The wick catching and the lantern turning on. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; layer material). Wick/flame material; not a large fire loop.
- [ ] Closing or settling the lantern after lighting, if shown. — [S078](https://freesound.org/people/ImAFoley/sounds/516740/) (CC0; candidate).
- [ ] A restrained flame sound at close range. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; layer material). Wick/flame material; not a large fire loop.
- [ ] Extinguishing the lantern. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; layer material). Wick/flame material; not a large fire loop.
- [ ] The flame faltering as oil runs out. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; layer material). Wick/flame material; not a large fire loop.
- [ ] Setting the lantern down. — [S079](https://freesound.org/people/ImAFoley/sounds/516739/) + [S078](https://freesound.org/people/ImAFoley/sounds/516740/) (CC0; candidate).
- [ ] Picking it up again. — [S079](https://freesound.org/people/ImAFoley/sounds/516739/) + [S078](https://freesound.org/people/ImAFoley/sounds/516740/) (CC0; candidate).

### Occasional floor music (2026-12-02)

Ric supplied these tracks and said "no song is okay silence can be good"; play
them "a bit at random", fitting floors rather than specific areas. The two Dark
Cavern variants are separate choices. Playback starts after 30–90 seconds, uses
quiet full tracks with eight-second fades, then leaves 60–180 seconds of silence.
Floor changes and prescribed silences cancel the song and restart the quiet gap.

- [x] Horror Atmosphere, occasional floor song. — [S173](https://opengameart.org/content/horror-atmosphere) (Juhani Junkala (SubspaceAudio); CC0).
- [x] Scary Ambient Wind, occasional floor song. — [S174](https://opengameart.org/content/scary-ambient-wind) (Alexandr Zhelanov; CC-BY 3.0).
- [x] Dark Cavern Ambient 1, occasional floor song. — [S175](https://opengameart.org/content/dark-cavern-ambient) (Paul Wortmann; CC0).
- [x] Dark Cavern Ambient 2, occasional floor song. — [S176](https://opengameart.org/content/dark-cavern-ambient) (Paul Wortmann; CC0).
- [x] Braindead, occasional floor song. — [S177](https://opengameart.org/content/braindead) (Kim Lightyear (KLY); CC-BY-SA 3.0).
- [x] Ancient Caverns Horror Ambient Loop, occasional floor song. — [S178](https://opengameart.org/content/ancient-caverns-horror-ambient-loop) (congusbongus; CC0).
- [x] Crypt, occasional floor song. — [S179](https://opengameart.org/content/crypt) (Machine; CC-BY 3.0).

## Backpack and papers

### Pack and item handling

- [ ] Pulling the pack around. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Choose opening, closing, movement or item-transfer portion.
- [x] Opening it. — [S171](https://opengameart.org/content/zipper) (AntumDeluge; CC0). Ric's selected backpack zipper, 2026-12-02.
- [ ] Searching its pockets. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Choose opening, closing, movement or item-transfer portion.
- [x] Closing it. — [S171](https://opengameart.org/content/zipper) (AntumDeluge; CC0). Ric's selected backpack zipper, 2026-12-02.
- [ ] Putting it back on. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Choose opening, closing, movement or item-transfer portion.
- [ ] Lifting an item from a pocket. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Choose opening, closing, movement or item-transfer portion.
- [ ] Returning an item. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Choose opening, closing, movement or item-transfer portion.
- [ ] Transferring found loot into the pack. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Choose opening, closing, movement or item-transfer portion.
- [ ] Adding an item to an existing stack. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Choose opening, closing, movement or item-transfer portion.
- [ ] Battery handling. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) (CC0; candidate).
- [ ] Glass bottle handling. — [S059](https://freesound.org/people/giddster/sounds/805573/) + [S039](https://freesound.org/people/mitchanary/sounds/506142/) (CC0; candidate).
- [ ] Tin can handling. — [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; candidate).
- [ ] Bone handling. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone material; skull-specific handling is not a literal take.
- [ ] Skull handling. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone material; skull-specific handling is not a literal take.
- [ ] Chalk handling. — [S028](https://freesound.org/people/digitale.de/sounds/178433/) (CC0; candidate).
- [ ] Oil flask handling. — [S091](https://freesound.org/people/PhilllChabbb/sounds/264455/) + [S039](https://freesound.org/people/mitchanary/sounds/506142/) (CC0; layer material).
- [ ] Matchbox handling. — [S084](https://freesound.org/people/JarredGibb/sounds/248238/) (CC0; candidate).
- [ ] Hanging a weapon from the pack loop. — [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S043](https://freesound.org/people/Starvolt/sounds/189216/) (CC0; layer material). Loop movement plus metal contact; select for the actual weapon.
- [ ] Removing a weapon from the loop. — [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S043](https://freesound.org/people/Starvolt/sounds/189216/) (CC0; layer material). Loop movement plus metal contact; select for the actual weapon.
- [ ] Swapping weapons. — [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S043](https://freesound.org/people/Starvolt/sounds/189216/) (CC0; layer material). Loop movement plus metal contact; select for the actual weapon.
- [ ] Setting a first aid kit on the floor. — [S001](https://freesound.org/people/SpliceSound/sounds/188189/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material).
- [ ] Setting a bottle down without breaking it. — [S059](https://freesound.org/people/giddster/sounds/805573/) + [S039](https://freesound.org/people/mitchanary/sounds/506142/) (CC0; candidate).
- [ ] Setting a tin down. — [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; candidate).
- [ ] Setting a bone or skull down. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone material; skull-specific handling is not a literal take.
- [ ] Setting batteries and other small supplies down. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) (CC0; candidate).
- [ ] Picking each material back up. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Choose opening, closing, movement or item-transfer portion.
- [ ] Restrained full-pack feedback, if needed. — Optional interface feedback; text can remain silent.
- [ ] An item returning after an unsuccessful drag, if feedback is needed. — Interface return; use existing handling only if needed.

### Map

- [ ] Pulling out the folded map. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate). Select folds to follow the map animation.
- [ ] Opening its first fold. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate). Select folds to follow the map animation.
- [ ] The successive fan folds. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate). Select folds to follow the map animation.
- [ ] Opening the lower half. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate). Select folds to follow the map animation.
- [ ] Paper settling flat. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate). Select folds to follow the map animation.
- [ ] Handling or repositioning the sheet. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate). Select folds to follow the map animation.
- [ ] Folding it away. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate). Select folds to follow the map animation.
- [ ] Returning it to the pack. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate). Select folds to follow the map animation.

The unfolding sounds should follow the 1.75 s animation and its individual folds.
Map zoom and panning do not inherently need electronic interface sounds.

### Notebook and sketchbook

- [x] Opening the notebook. — [S184](https://opengameart.org/content/page-flips) (Wandering Door Games; CC-BY-SA 4.0). Random page movement on the matching lift/down/page-selection visual hook.
- [x] Closing the notebook. — [S184](https://opengameart.org/content/page-flips) (Wandering Door Games; CC-BY-SA 4.0). Random page movement on the matching lift/down/page-selection visual hook.
- [x] Opening the sketchbook. — [S184](https://opengameart.org/content/page-flips) (Wandering Door Games; CC-BY-SA 4.0). Random page movement on the matching lift/down/page-selection visual hook.
- [x] Closing the sketchbook. — [S184](https://opengameart.org/content/page-flips) (Wandering Door Games; CC-BY-SA 4.0). Random page movement on the matching lift/down/page-selection visual hook.
- [x] Turning a page forward. — [S184](https://opengameart.org/content/page-flips) (Wandering Door Games; CC-BY-SA 4.0). Random page movement on the matching lift/down/page-selection visual hook.
- [x] Turning a page backward. — [S184](https://opengameart.org/content/page-flips) (Wandering Door Games; CC-BY-SA 4.0). Random page movement on the matching lift/down/page-selection visual hook.
- [ ] Pencil touching paper. — [S098](https://freesound.org/people/GeorgeHopkins/sounds/650994/) (CC0; candidate). Same writing material; distinguish red tool only if justified.
- [ ] Pencil strokes following actual drawing. — [S098](https://freesound.org/people/GeorgeHopkins/sounds/650994/) (CC0; candidate). Same writing material; distinguish red tool only if justified.
- [ ] A different texture for the red tool, if appropriate. — [S098](https://freesound.org/people/GeorgeHopkins/sounds/650994/) (CC0; candidate). Same writing material; distinguish red tool only if justified.
- [ ] Erasing. — [S054](https://freesound.org/people/Vrymaa/sounds/753279/) (CC0; candidate).
- [ ] Tearing a page out. — [S096](https://freesound.org/people/Valerie-Vivegnis/sounds/759323/) (CC0; candidate).
- [ ] Folding the torn page. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate).
- [ ] Putting it into the pack. — [S017](https://freesound.org/people/launemax/sounds/250017/) + [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate).
- [ ] Unfolding a loose or found page. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate).
- [ ] Putting the loose page away. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate).

Undo does not inherently need a separate sound. Do not add a typewriter sound to
every notebook keystroke unless the writing interaction is deliberately changed.

### Chalk

- [ ] Chalk first touching a wall. — [S028](https://freesound.org/people/digitale.de/sounds/178433/) (CC0; candidate). Both chalk sources are blackboard recordings; stone/concrete needs audition.
- [ ] Drawing an arrow. — [S028](https://freesound.org/people/digitale.de/sounds/178433/) (CC0; candidate). Both chalk sources are blackboard recordings; stone/concrete needs audition.
- [ ] Drawing a cross. — [S028](https://freesound.org/people/digitale.de/sounds/178433/) (CC0; candidate). Both chalk sources are blackboard recordings; stone/concrete needs audition.
- [ ] Drawing a circle. — [S028](https://freesound.org/people/digitale.de/sounds/178433/) (CC0; candidate). Both chalk sources are blackboard recordings; stone/concrete needs audition.
- [ ] Drawing a tally. — [S028](https://freesound.org/people/digitale.de/sounds/178433/) (CC0; candidate). Both chalk sources are blackboard recordings; stone/concrete needs audition.
- [ ] Chalk dragging across rough stone. — [S029](https://freesound.org/people/delabril/sounds/350307/) (CC0; candidate). Both chalk sources are blackboard recordings; stone/concrete needs audition.
- [ ] Chalk dragging across concrete. — [S029](https://freesound.org/people/delabril/sounds/350307/) (CC0; candidate). Both chalk sources are blackboard recordings; stone/concrete needs audition.
- [ ] Chalk marking the floor. — [S029](https://freesound.org/people/delabril/sounds/350307/) (CC0; candidate). Both chalk sources are blackboard recordings; stone/concrete needs audition.
- [ ] Chalk fragments or dust falling. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) (CC0; layer material). Substitute texture; no literal falling chalk recording selected.

## Searching

### All eleven container types

- [ ] Body: coat and pocket rummaging. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) (CC0; layer material). Clothing and pocket layers.
- [ ] Body: moving heavier clothing or equipment. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) (CC0; layer material). Clothing and pocket layers.
- [ ] Skeleton: dry bones shifting. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry-bone material; skull action still needs selection.
- [ ] Skeleton: lifting or rolling a skull. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry-bone material; skull action still needs selection.
- [ ] Bag: fabric opening. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate).
- [ ] Bag: rummaging through contents. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate).
- [ ] Chest: latch movement. — [S031](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) (CC0; candidate).
- [ ] Chest: wooden lid creak. — [S031](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) (CC0; candidate).
- [ ] Chest: searching inside. — [S031](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) (CC0; candidate).
- [ ] Crate: shifting boards or cover. — [S013](https://freesound.org/people/LampEight/sounds/400652/) + [S031](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) (CC0; layer material). Board/trunk substitutes; not a crate destruction sound.
- [ ] Crate: contents scraping against wood. — [S013](https://freesound.org/people/LampEight/sounds/400652/) + [S031](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) (CC0; layer material). Board/trunk substitutes; not a crate destruction sound.
- [ ] Barrel: lid or rim handling. — [S157](https://freesound.org/people/Vrymaa/sounds/779177/) (CC0; candidate). Actual barrel movement/closing; isolate a suitable lid or rim contact, and confirm its material.
- [ ] Barrel: bottles clinking inside. — [S160](https://freesound.org/people/jmayoff/sounds/253337/) + [S059](https://freesound.org/people/giddster/sounds/805573/) (CC0; layer material). Actual bottle clinks; concrete-floor and loose-glass takes are alternatives. Container resonance still needs fitting.
- [ ] Bucket: metal scrape. — [S019](https://freesound.org/people/melle_teich/sounds/565968/) + [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; layer material). Bucket handle plus small metal contents material.
- [ ] Bucket: tipping and spilling contents. — [S019](https://freesound.org/people/melle_teich/sounds/565968/) + [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; layer material). Bucket handle plus small metal contents material.
- [ ] Ore cart: heavy contents shifting. — [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S161](https://freesound.org/people/martian/sounds/216605/) + [S025](https://freesound.org/people/Sonicquinn/sounds/518790/) (CC0; layer material). Stone contents with metal-cart resonance as an alternative to the earlier wooden-cart layer; no literal ore-search take.
- [ ] Ore cart: metal resonance. — [S161](https://freesound.org/people/martian/sounds/216605/) (CC0; layer material). Heavy metal trolley rumble; select short resonances for a stationary ore cart, not continuous travel.
- [ ] Rubbish: paper and plastic rustling. — [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) + [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) + [S059](https://freesound.org/people/giddster/sounds/805573/) (CC0; layer material).
- [ ] Rubbish: cans and bottles moving. — [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) + [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) + [S059](https://freesound.org/people/giddster/sounds/805573/) (CC0; layer material).
- [ ] Mattress: fabric being pulled aside. — [S159](https://freesound.org/people/dynamique/sounds/554561/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Soft fabric handling. Do not use a tear when simply lifting intact fabric.
- [ ] Mattress: disturbing a slit or stuffing. — [S159](https://freesound.org/people/dynamique/sounds/554561/) + [S158](https://freesound.org/people/ValentinPetiteau/sounds/627626/) (CC0; layer material). Real fabric handling and bedsheet rip; use a short tear only if the action actually tears cloth. No paper substitute.
- [ ] Sleeping bag: zipper opening. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material).
- [ ] Sleeping bag: insulated fabric movement. — [S004](https://freesound.org/people/The_Runner_01/sounds/554445/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material).

### Search progress

- [ ] Searching each successive slot. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) (CC0; candidate). Use material appropriate to the container; interrupt/stop in playback.
- [ ] Searching by feel in darkness. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) (CC0; candidate). Use material appropriate to the container; interrupt/stop in playback.
- [ ] Finding and lifting an item. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) (CC0; candidate). Use material appropriate to the container; interrupt/stop in playback.
- [ ] An empty compartment's final rummage. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) (CC0; candidate). Use material appropriate to the container; interrupt/stop in playback.
- [ ] Finishing a search. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) (CC0; candidate). Use material appropriate to the container; interrupt/stop in playback.
- [ ] Abandoning a search. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) (CC0; candidate). Use material appropriate to the container; interrupt/stop in playback.
- [ ] Handling interrupted by a hit. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S129](https://freesound.org/people/bodallasfan888/sounds/682459/) (CC0; candidate). Use material appropriate to the container; interrupt/stop in playback.

Each slot takes one second in light or two in darkness. Match the rummaging to that
progress instead of playing one short cue for the entire container.

## Throwing and trails

- [ ] Taking a throwable out. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate).
- [ ] The throwing arm moving. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S121](https://freesound.org/people/Nightflame/sounds/422513/) (CC0; layer material). Arm/cloth motion; keep whoosh restrained.
- [ ] Releasing the object. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S121](https://freesound.org/people/Nightflame/sounds/422513/) (CC0; layer material). Arm/cloth motion; keep whoosh restrained.
- [x] Bottle impact and glass breaking. — [S058](https://freesound.org/people/dasebr/sounds/212698/) (CC0; candidate).
- [x] Glass fragments scattering and settling. — [S058](https://freesound.org/people/dasebr/sounds/212698/) (CC0; candidate).
- [x] Tin can impact. — [S022](https://freesound.org/people/IENBA/sounds/658475/) (CC0; candidate).
- [x] Tin bouncing. — [S022](https://freesound.org/people/IENBA/sounds/658475/) (CC0; candidate).
- [ ] Tin rolling and rattling to a stop. — [S024](https://freesound.org/people/21100375/sounds/593129/) (CC0; candidate).
- [x] Skull impact. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone material; no literal skull roll selected.
- [ ] Skull bouncing or rolling. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone material; no literal skull roll selected.
- [x] Bone impact. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone material; no literal skull roll selected.
- [ ] Bone skittering and settling. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone material; no literal skull roll selected.
- [ ] Close-wall impact versions. — Reuse the actual material impact with distance and room processing.
- [ ] Distant landing versions. — Reuse the actual material impact with distance and room processing.
- [ ] Landing in mud. — [S088](https://freesound.org/people/Nox_Sound/sounds/548384/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Mud-contact material; object-specific impact needs layering.
- [ ] Landing in water. — [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S134](https://freesound.org/people/vjoe1985/sounds/233975/) (CC0; candidate).
- [ ] Water splash and settling after impact. — [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S134](https://freesound.org/people/vjoe1985/sounds/233975/) (CC0; candidate).
- [ ] Gently placing each trail object. — [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) + [S059](https://freesound.org/people/giddster/sounds/805573/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; candidate). Select the material of the actual trail object.
- [ ] Picking a trail object back up. — [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) + [S059](https://freesound.org/people/giddster/sounds/805573/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; candidate). Select the material of the actual trail object.

Keep the distraction strengths legible: bottle 18 m, tin 12 m, skull 9 m, bone 7 m.
The sound comes from the landing point, with its floor and level, rather than the
player's position.

## Weapons and combat

- [ ] Crowbar grip or draw. — [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S043](https://freesound.org/people/Starvolt/sounds/189216/) (CC0; layer material). Pocket-knife/loop/metal handling material; choose the actual action.
- [ ] Crowbar swing through air. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S127](https://freesound.org/people/deleted_user_3656686/sounds/215160/) (CC0; candidate). Recorded staff/breath whooshes; select light or heavy performance.
- [ ] Crowbar hitting a person. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) (CC0; layer material). Recorded hit layers; knife-on-apple source is already distorted.
- [ ] Crowbar hitting the thing. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) (CC0; layer material). Recorded hit layers; knife-on-apple source is already distorted.
- [ ] Crowbar recovery movement. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S127](https://freesound.org/people/deleted_user_3656686/sounds/215160/) (CC0; candidate). Recorded staff/breath whooshes; select light or heavy performance.
- [ ] Quarryman's pick draw. — [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S043](https://freesound.org/people/Starvolt/sounds/189216/) (CC0; layer material). Pocket-knife/loop/metal handling material; choose the actual action.
- [ ] Pick swing, slower and heavier. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S127](https://freesound.org/people/deleted_user_3656686/sounds/215160/) (CC0; candidate). Recorded staff/breath whooshes; select light or heavy performance.
- [ ] Pick hitting a person. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) (CC0; layer material). Recorded hit layers; knife-on-apple source is already distorted.
- [ ] Pick hitting the thing. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) (CC0; layer material). Recorded hit layers; knife-on-apple source is already distorted.
- [ ] Pick recovery. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S127](https://freesound.org/people/deleted_user_3656686/sounds/215160/) (CC0; candidate). Recorded staff/breath whooshes; select light or heavy performance.
- [ ] Knife draw. — [S072](https://freesound.org/people/loganzsound/sounds/873758/) + [S073](https://freesound.org/people/zavok/sounds/189209/) (CC0; layer material). Pocket-knife/loop/metal handling material; choose the actual action.
- [ ] Knife slash through air. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S127](https://freesound.org/people/deleted_user_3656686/sounds/215160/) (CC0; candidate). Recorded staff/breath whooshes; select light or heavy performance.
- [ ] Knife hitting a person. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) (CC0; layer material). Recorded hit layers; knife-on-apple source is already distorted.
- [ ] Knife hitting the thing. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) (CC0; layer material). Recorded hit layers; knife-on-apple source is already distorted.
- [ ] Knife recovery. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S127](https://freesound.org/people/deleted_user_3656686/sounds/215160/) (CC0; candidate). Recorded staff/breath whooshes; select light or heavy performance.
- [ ] Iron bar draw. — [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S043](https://freesound.org/people/Starvolt/sounds/189216/) (CC0; layer material). Pocket-knife/loop/metal handling material; choose the actual action.
- [ ] Iron bar swing. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S127](https://freesound.org/people/deleted_user_3656686/sounds/215160/) (CC0; candidate). Recorded staff/breath whooshes; select light or heavy performance.
- [ ] Iron bar hitting a person. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) (CC0; layer material). Recorded hit layers; knife-on-apple source is already distorted.
- [ ] Iron bar hitting the thing. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) (CC0; layer material). Recorded hit layers; knife-on-apple source is already distorted.
- [ ] Iron bar recovery. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S127](https://freesound.org/people/deleted_user_3656686/sounds/215160/) (CC0; candidate). Recorded staff/breath whooshes; select light or heavy performance.
- [ ] Each weapon dropping onto the floor. — [S043](https://freesound.org/people/Starvolt/sounds/189216/) + [S006](https://freesound.org/people/kyles/sounds/453329/) (CC0; candidate). Match the weapon and floor; these are metal-drop materials.
- [ ] Target-specific impacts for additional creatures as combat supports them. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Choose a target material; this is not one impact for all creatures.
- [ ] Another player's pain reaction, for eventual multiplayer. — [S063](https://freesound.org/people/Kodack/sounds/256603/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; candidate).

Impacts belong at the delayed strike moment, not the beginning of the swing. The
weapon noise ranges differ: crowbar 9 m, pick 10 m, knife 4 m, iron bar 9 m. Metal
striking walls needs its own sounds only if wall impacts become a combat outcome.

## Character sound identities

Each character below needs an individual sound identity. Sharing recordings within
a material family is fine, but footsteps, attacks and voices should let a listener
distinguish a person, a skeleton, a crawling thing and a heavy stone body. Quiet or
silent characters must retain that identity too.

### The thing card 54

- [ ] Four-limbed movement. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Slow movement while searching or listening. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Faster approach. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Close pursuit. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Abrupt stop to listen. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Restrained close breath or mouth texture, if chosen. — [S062](https://freesound.org/people/jackieAZ/sounds/262431/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Optional human-voice material; character voice decision remains open.
- [ ] Attack movement. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S062](https://freesound.org/people/jackieAZ/sounds/262431/) (CC0; layer material). Hit/voice layers; not a death sound.
- [ ] Its blow landing. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S062](https://freesound.org/people/jackieAZ/sounds/262431/) (CC0; layer material). Hit/voice layers; not a death sound.
- [ ] Reaction to the flashlight. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Scrabbling flight from the beam. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Reaction to each weapon impact. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S062](https://freesound.org/people/jackieAZ/sounds/262431/) (CC0; layer material). Hit/voice layers; not a death sound.
- [ ] A pain vocalization or scream only if its voice direction calls for one. — [S062](https://freesound.org/people/jackieAZ/sounds/262431/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Optional human-voice material; character voice decision remains open.
- [ ] Retreat after a hit. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Retreat after being driven off. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.
- [ ] Close-up sound. — [S062](https://freesound.org/people/jackieAZ/sounds/262431/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Close-up layers, not a prebuilt scare.
- [ ] Retreating movement disappearing around bends. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Build a four-contact gait from selected material; no exact creature walk.

It cannot be killed. Do not give being driven off a death scream. Its approach
needs a warning identity beyond a generic close-up sting.

### The buried man card 50

- [ ] Very low grinding inside stone. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Moving-stone material; time and locate with the wall.
- [x] Grinding moving along the wall. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Moving-stone material; time and locate with the wall.
- [ ] Grinding crossing behind the player. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Moving-stone material; time and locate with the wall.
- [ ] The wall beginning to bulge. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Moving-stone material; time and locate with the wall.
- [x] Grit trickling during the three-second warning. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; candidate).
- [ ] Larger fragments breaking free. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; candidate).
- [ ] A hand pushing through. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S114](https://freesound.org/people/aerror/sounds/196037/) + [S061](https://freesound.org/people/Sheyvan/sounds/569746/) (CC0; layer material). Emergence/hand material; sequence still needs design.
- [ ] Fingers feeling or scraping along stone. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S114](https://freesound.org/people/aerror/sounds/196037/) + [S061](https://freesound.org/people/Sheyvan/sounds/569746/) (CC0; layer material). Emergence/hand material; sequence still needs design.
- [ ] His body forcing its way out. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S114](https://freesound.org/people/aerror/sounds/196037/) + [S061](https://freesound.org/people/Sheyvan/sounds/569746/) (CC0; layer material). Emergence/hand material; sequence still needs design.
- [ ] Rock fragments falling from him. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; candidate).
- [x] Heavy uneven pursuit footsteps. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Human boot and falling-stone material; not a finished quarryman gait.
- [ ] Attack movement. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Impact/stone/effort layers; mouth remains rubble-filled.
- [x] The blow connecting. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Impact/stone/effort layers; mouth remains rubble-filled.
- [ ] Weapon-hit reactions as supported by combat. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Impact/stone/effort layers; mouth remains rubble-filled.
- [ ] A rubble-choked effort or pain sound, if voiced. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Impact/stone/effort layers; mouth remains rubble-filled.
- [ ] Close-up sound. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Impact/stone/effort layers; mouth remains rubble-filled.
- [ ] Re-entering the wall after losing sight of the player. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Moving-stone material; time and locate with the wall.
- [ ] Stone closing behind him. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Moving-stone material; time and locate with the wall.
- [ ] Grinding moving ahead to intercept again. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Moving-stone material; time and locate with the wall.

His mouth is packed with rubble. Any vocal treatment should respect that instead
of assuming an ordinary monster roar.

### The swallower card 51

- [x] Floor beginning to sag. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] Soil or stone stretching and separating. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [x] Mouth opening. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] Teeth or internal structures shifting. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] Close air movement from the opening. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] The three-second open interval. — Timing of the open-mouth layers; no standalone warning beep.
- [x] Mouth shutting. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] Catching a thrown object. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] Crushing or swallowing the object. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] Subdued busy or digesting texture, if wanted. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] Its close-up. — [S087](https://freesound.org/people/qubodup/sounds/200279/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Mouth/food/stone material for a designed creature; not a finished effect.
- [ ] Surrounding sound becoming enclosed or cutting away when swallowed. — Duck/cut or restore the current environment; no new download.
- [ ] Wet clothing moving on waking below. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; candidate).
- [x] A gasp or first breath on waking. — [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; candidate).
- [ ] The new floor's ambience returning. — Duck/cut or restore the current environment; no new download.

No footsteps: it lies in the floor and cannot follow. Do not use a travel sound
that explains where the player was transported.

### The wax man card 52

- [ ] His damaged music box. — [S089](https://freesound.org/people/Garuda1982/sounds/416384/) + [S090](https://freesound.org/people/Anthousai/sounds/336609/) (CC0; layer material). Mechanical box recording; warp/start/stop later. Final character tune undecided.
- [x] Music box starting only while the player looks away. — [S089](https://freesound.org/people/Garuda1982/sounds/416384/) + [S090](https://freesound.org/people/Anthousai/sounds/336609/) (CC0; layer material). Mechanical box recording; warp/start/stop later. Final character tune undecided.
- [x] Music box stopping when watched. — [S089](https://freesound.org/people/Garuda1982/sounds/416384/) + [S090](https://freesound.org/people/Anthousai/sounds/336609/) (CC0; layer material). Mechanical box recording; warp/start/stop later. Final character tune undecided.
- [ ] Slowing or warping character in the music box. — [S089](https://freesound.org/people/Garuda1982/sounds/416384/) + [S090](https://freesound.org/people/Anthousai/sounds/336609/) (CC0; layer material). Mechanical box recording; warp/start/stop later. Final character tune undecided.
- [x] Soft wax footfalls while unobserved. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) (CC0; layer material). Sticky/melting material substitute; no literal moving wax body.
- [ ] Wax drops landing along his path. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) (CC0; layer material). Sticky/melting material substitute; no literal moving wax body.
- [ ] His candles at very close range. — [S119](https://freesound.org/people/Krokulator/sounds/653911/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; candidate).
- [ ] Attack movement. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Impact/sticky material; optional voice remains undecided.
- [ ] Strike landing. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Impact/sticky material; optional voice remains undecided.
- [ ] Wax hitting and coating the light. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) (CC0; layer material). Sticky/melting material substitute; no literal moving wax body.
- [ ] Weapon-hit reactions if combat supports them. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Impact/sticky material; optional voice remains undecided.
- [ ] A voice, scream or deliberately voiceless treatment to decide. — [S162](https://freesound.org/people/eurekaliza94/sounds/370165/) + [S163](https://freesound.org/people/shelbyshark/sounds/467461/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) (CC0; layer material). Optional performed rough-voice/breath alternatives, or the existing sticky contact for a nonvocal version. **Design open:** choose whether he has a voice; these do not settle a wax-man scream.
- [ ] Close-up sound. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Impact/sticky material; optional voice remains undecided.
- [x] Wax softening under sustained light. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) (CC0; layer material). Sticky/melting material substitute; no literal moving wax body.
- [ ] Body beginning to slump. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) (CC0; layer material). Sticky/melting material substitute; no literal moving wax body.
- [x] Melting wax settling onto the floor. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S137](https://freesound.org/people/marlonnnnnn/sounds/837964/) (CC0; layer material). Sticky/melting material substitute; no literal moving wax body.
- [ ] Five flames extinguishing. — [S119](https://freesound.org/people/Krokulator/sounds/653911/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; candidate).
- [ ] Music box winding down or stopping as he melts. — [S089](https://freesound.org/people/Garuda1982/sounds/416384/) + [S090](https://freesound.org/people/Anthousai/sounds/336609/) (CC0; layer material). Mechanical box recording; warp/start/stop later. Final character tune undecided.

His music box is prescribed in the character design. It was deferred with sound.

### Cataphiles card 1

- [x] Individual walking footsteps. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) (CC0; candidate).
- [x] Running footsteps when frightened. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate).
- [ ] Packs and equipment moving. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [ ] Sitting down and standing up. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [ ] Quiet conversation between two or three people. — **Not needed** (Ric, 2026-12-01): cataphiles mostly ignore the player. Remove this planned conversation cue from active audio sourcing; retain the entry only as a record of the decision.
- [ ] Gossip about actual encounters on that floor. — **Not needed** (Ric, 2026-12-01): no encounter-gossip dialogue. Cataphiles mostly ignore the player.
- [ ] Giving directions. — **Not needed** (Ric, 2026-12-01): no spoken directions. Cataphiles mostly ignore the player; this is no longer an audio gap.
- [ ] Drinking and bottle handling. — [S049](https://freesound.org/people/Breviceps/sounds/445970/) + [S059](https://freesound.org/people/giddster/sounds/805573/) (CC0; layer material).
- [ ] Clothing and headlamp handling. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [ ] Pain reactions if attacked. — [S063](https://freesound.org/people/Kodack/sounds/256603/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; candidate).
- [x] Frightened shouts or screams when attacked. — [S116](https://freesound.org/people/marc3122/sounds/556976/) (CC0; candidate). Nonverbal voice pool; named words need original lines.
- [ ] Whimpering while running off after being hit. — [S191](https://freesound.org/people/Drkvixn91/sounds/318077/) + [S192](https://freesound.org/people/SnowFightStudios/sounds/643669/) + [S193](https://freesound.org/people/Reitanna/sounds/344039/) (CC0; candidates, 2026-12-02). Ric: "Screaming if attacking wimpering if hiding". Downloaded for him to pick in the listening room; until he picks, a fleeing cataphile is silent.
- [ ] Calling out while running away. — [S116](https://freesound.org/people/marc3122/sounds/556976/) (CC0; candidate). Nonverbal voice pool; named words need original lines.
- [ ] Distant cheap radio playing something French. — [S154](https://freesound.org/people/Sadiquecat/sounds/879589/) (CC0; candidate). Original bilingual French mini-lesson is a possible programme, with no captured broadcast or music-rights gap. A French lesson is a content option to audition, not an approved station; cheap-speaker filtering and distance are later playback work.
- [ ] Radio becoming clearer on approach. — [S154](https://freesound.org/people/Sadiquecat/sounds/879589/) (CC0; candidate). Original bilingual French mini-lesson is a possible programme, with no captured broadcast or music-rights gap. A French lesson is a content option to audition, not an approved station; cheap-speaker filtering and distance are later playback work.

### The hooded men card 8

- [x] Two sets of patrolling boots. — [S036](https://freesound.org/people/sturmankin/sounds/272253/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Choose distinct takes for the pair.
- [ ] Faster boots during pursuit or repositioning. — [S036](https://freesound.org/people/sturmankin/sounds/272253/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Choose distinct takes for the pair.
- [ ] Leather coats and equipment belts. — [S081](https://freesound.org/people/unreadpages/sounds/338213/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S020](https://freesound.org/people/alec_mackay/sounds/463655/) (CC0; layer material).
- [ ] Weapon handling. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Handling substitute only; not an SMG-specific manipulation take.
- [ ] One shouted warning. — [S190](https://freesound.org/people/Robinhood76/sounds/60521/) (Robinhood76; CC-BY-NC 4.0). Real male Stop now plays at recorded pitch. Exact hushed whisper-yell casting remains provisional.
- [ ] Raising and aiming guns. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Handling substitute only; not an SMG-specific manipulation take.
- [x] Single gunshot per firing event (Ric, 2026-12-02: "single fire weapons"). — [S118](https://freesound.org/people/Franki-01234/sounds/201672/) (CC0). Isolated .65-second final round from the recording replaces the multi-shot excerpt. Ric wants future limited-ammunition single-fire guns; future rules are not implemented here.
- [ ] Bullet impacts. — [S118](https://freesound.org/people/Franki-01234/sounds/201672/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Recorded blank-firing MP5 is distant, with street echo; impacts need their own layers.
- [ ] Pain reactions and screams when hit. — [S116](https://freesound.org/people/marc3122/sounds/556976/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material).
- [ ] Death reactions. — [S116](https://freesound.org/people/marc3122/sounds/556976/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material).
- [ ] Bodies falling. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material).
- [ ] Cross burning. — [S124](https://freesound.org/people/FunWithSound/sounds/367754/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; layer material). Flame material only; a burning wooden cross needs wood/fire layers.
- [ ] Fire settling into embers. — [S124](https://freesound.org/people/FunWithSound/sounds/367754/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; layer material). Flame material only; a burning wooden cross needs wood/fire layers.
- [ ] All six chanting at the ritual. — [S030](https://freesound.org/people/cycro/sounds/146143/) (CC0; candidate). Performed pseudo-Latin voice; six-man ritual requires casting/layering.
- [ ] Chant ending. — [S030](https://freesound.org/people/cycro/sounds/146143/) (CC0; candidate). Performed pseudo-Latin voice; six-man ritual requires casting/layering.
- [ ] Low drums falling into step with their boots. — [S051](https://freesound.org/people/johnnydekk/sounds/581467/) (CC0; candidate). Acoustic tom material; compose and synchronize the pattern later.
- [ ] Close-up cue. — [S116](https://freesound.org/people/marc3122/sounds/556976/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material).

Keep the warning and 1.2-second aiming interval readable.

### The spiritists card 9

- [ ] Three slow raps on wood. — [S143](https://freesound.org/people/TRP/sounds/573835/) (CC0; candidate). Arrange three slow knocks later.
- [ ] The click afterward. — [S052](https://freesound.org/people/AugustSandberg/sounds/508745/) (CC0; candidate).
- [ ] Their music box. — [S089](https://freesound.org/people/Garuda1982/sounds/416384/) + [S090](https://freesound.org/people/Anthousai/sounds/336609/) (CC0; candidate). Music recording plus winding; stops are playback behaviour.
- [ ] Chair movement as somebody sits. — [S027](https://freesound.org/people/kyles/sounds/455673/) (CC0; candidate).
- [ ] Individual old clothing movements at the table. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S143](https://freesound.org/people/TRP/sounds/573835/) (CC0; layer material). Quiet contact material; no cracking while an intact prize is handled.
- [ ] Placing the revolver on the cloth. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Gun/table/cloth handling material; select the matching action.
- [ ] Spinning the revolver to choose the first player. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) (CC0; layer material). Handling/table-contact substitute; cylinder spin is a different action.
- [ ] Revolver slowing and settling. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) (CC0; layer material). Handling/table-contact substitute; cylinder spin is a different action.
- [ ] Sliding or passing the gun. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Gun/table/cloth handling material; select the matching action.
- [ ] Picking it up. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Gun/table/cloth handling material; select the matching action.
- [ ] Bringing it toward the head. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Gun/table/cloth handling material; select the matching action.
- [ ] Spinning the cylinder before every pull. — [S044](https://freesound.org/people/craigsmith/sounds/675633/) (CC0; candidate). Match the chosen gun; do not reveal loaded state.
- [ ] Revolver mechanism consistent with the chosen gun. — [S052](https://freesound.org/people/AugustSandberg/sounds/508745/) + [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S002](https://freesound.org/people/Nox_Sound/sounds/490309/) (CC0; layer material). Mechanism/ammo layers; reload choreography must match the model.
- [ ] Empty-chamber trigger click. — [S052](https://freesound.org/people/AugustSandberg/sounds/508745/) (CC0; candidate).
- [ ] Live shot. — [S117](https://freesound.org/people/Nox_Sound/sounds/541818/) (CC0; candidate). Recorded revolver shots with short concrete-wall reflections.
- [ ] Gunshot echo and tail. — [S117](https://freesound.org/people/Nox_Sound/sounds/541818/) (CC0; candidate). Recorded revolver shots with short concrete-wall reflections.
- [ ] Being struck. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) (CC0; layer material). Cast individual reactions; preserve the instantaneous shot timing.
- [ ] Individual hit vocalizations if appropriate; preserve instant death timing. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) (CC0; layer material). Cast individual reactions; preserve the instantaneous shot timing.
- [ ] Slumping onto the table. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Carpet body drop is only a body/cloth layer for a table slump.
- [ ] Gun dropping or being recovered. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Gun/table/cloth handling material; select the matching action.
- [ ] Opening the gun after a death. — [S052](https://freesound.org/people/AugustSandberg/sounds/508745/) + [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S002](https://freesound.org/people/Nox_Sound/sounds/490309/) (CC0; layer material). Mechanism/ammo layers; reload choreography must match the model.
- [ ] Putting a bullet back in. — [S052](https://freesound.org/people/AugustSandberg/sounds/508745/) + [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S002](https://freesound.org/people/Nox_Sound/sounds/490309/) (CC0; layer material). Mechanism/ammo layers; reload choreography must match the model.
- [ ] Closing the gun. — [S052](https://freesound.org/people/AugustSandberg/sounds/508745/) + [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S002](https://freesound.org/people/Nox_Sound/sounds/490309/) (CC0; layer material). Mechanism/ammo layers; reload choreography must match the model.
- [ ] Passing it to the next person. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Gun/table/cloth handling material; select the matching action.
- [ ] Music box stopping during a trigger pull. — [S089](https://freesound.org/people/Garuda1982/sounds/416384/) + [S090](https://freesound.org/people/Anthousai/sounds/336609/) (CC0; candidate). Music recording plus winding; stops are playback behaviour.
- [ ] Music box resuming afterward. — [S089](https://freesound.org/people/Garuda1982/sounds/416384/) + [S090](https://freesound.org/people/Anthousai/sounds/336609/) (CC0; candidate). Music recording plus winding; stops are playback behaviour.
- [ ] Chair movement when somebody tries to leave. — [S027](https://freesound.org/people/kyles/sounds/455673/) (CC0; candidate).
- [ ] A sitter aiming at the person leaving. — [S107](https://freesound.org/people/moneybags-anon/sounds/620933/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Gun/table/cloth handling material; select the matching action.
- [ ] Punishment shot. — [S117](https://freesound.org/people/Nox_Sound/sounds/541818/) (CC0; candidate). Recorded revolver shots with short concrete-wall reflections.
- [ ] Being attacked with a carried weapon. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) (CC0; layer material). Cast individual reactions; preserve the instantaneous shot timing.
- [ ] Distinct hit, pain and collapse reactions for sitters where appropriate. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) (CC0; layer material). Cast individual reactions; preserve the instantaneous shot timing.
- [ ] Cross and totem prize handling. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) + [S143](https://freesound.org/people/TRP/sounds/573835/) (CC0; layer material). Quiet contact material; no cracking while an intact prize is handled.

No sound reveals whether the next pull is loaded. Every pull is a fresh one-in-six
chance. The first-person table is parked; these cues also apply from above. The
sitters do not get up, so they do not need wandering footsteps.

### The priest and demon cards 10 and 46

- [x] One distant bell. — [S011](https://freesound.org/people/donStevo/sounds/553299/) (CC0; candidate).
- [x] Priest's plainsong. — [S144](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg) (Public domain; candidate). A full sung Gregorian chant released by its performer into the public domain. Reversal, level, stopping and resuming are later arrangement/playback work.
- [ ] Vestments moving as he turns. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; candidate).
- [ ] Raising his arms. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; candidate).
- [ ] Priest movement or footsteps only where his actions require them. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) + [S042](https://freesound.org/people/lori.mortimer/sounds/744789/) (CC0; layer material). Boot/contact-vibration material for a heavier gait.
- [ ] Demon separating from the floor. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Floor/body emergence layers; not a completed demon effect.
- [ ] Body unfolding during its 2.5-second rise. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Floor/body emergence layers; not a completed demon effect.
- [ ] First hands and feet contacting the floor. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) + [S042](https://freesound.org/people/lori.mortimer/sounds/744789/) (CC0; layer material). Boot/contact-vibration material for a heavier gait.
- [x] Heavy demon pursuit footsteps. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) + [S042](https://freesound.org/people/lori.mortimer/sounds/744789/) (CC0; layer material). Boot/contact-vibration material for a heavier gait.
- [x] Demon attack movements. — [S162](https://freesound.org/people/eurekaliza94/sounds/370165/) (CC0). Longer lowered AlienGrowl excerpt replaces the small growl.
- [ ] Blows connecting. — [S062](https://freesound.org/people/jackieAZ/sounds/262431/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Human-performed voice and impact layers; cast the demon separately.
- [ ] Demon effort, attack or scream identity, if voiced. — [S062](https://freesound.org/people/jackieAZ/sounds/262431/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Human-performed voice and impact layers; cast the demon separately.
- [ ] Priest and demon hit reactions if combat supports them. — [S062](https://freesound.org/people/jackieAZ/sounds/262431/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Human-performed voice and impact layers; cast the demon separately.
- [ ] Demon close-up. — [S062](https://freesound.org/people/jackieAZ/sounds/262431/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Human-performed voice and impact layers; cast the demon separately.
- [x] Plainsong reversing and becoming loud. — [S144](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg) (Public domain; candidate). A full sung Gregorian chant released by its performer into the public domain. Reversal, level, stopping and resuming are later arrangement/playback work.
- [ ] Demon returning to the floor after the chase. — [S108](https://freesound.org/people/NahuelMartinez/sounds/844329/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Floor/body emergence layers; not a completed demon effect.
- [x] Reversed song ending. — [S144](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg) (Public domain; candidate). A full sung Gregorian chant released by its performer into the public domain. Reversal, level, stopping and resuming are later arrangement/playback work.
- [x] Normal plainsong continuing. — [S144](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg) (Public domain; candidate). A full sung Gregorian chant released by its performer into the public domain. Reversal, level, stopping and resuming are later arrangement/playback work.
- [ ] Gold cup handling if taken. — [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; layer material). Small-metal handling substitute; no exact cup take.

### La Voisin card 11

- [ ] Her slow footsteps. — [S082](https://freesound.org/people/ragamuffin/sounds/118985/) (CC0; candidate). Marble hall reflections are already present.
- [ ] Velvet and burnt hem moving. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Fabric substitute; not a velvet-specific recording.
- [ ] Speaking or presenting the choice. — **Text only; silent dialogue** (Ric, 2026-12-01): La Voisin presents the choice in text. No voice performance needed. Her separately listed harpsichord remains an audio candidate.
- [ ] Two bottles touching. — [S039](https://freesound.org/people/mitchanary/sounds/506142/) + [S059](https://freesound.org/people/giddster/sounds/805573/) (CC0; candidate).
- [ ] Removing a stopper. — [S039](https://freesound.org/people/mitchanary/sounds/506142/) + [S059](https://freesound.org/people/giddster/sounds/805573/) (CC0; candidate).
- [ ] Lifting a bottle. — [S039](https://freesound.org/people/mitchanary/sounds/506142/) + [S059](https://freesound.org/people/giddster/sounds/805573/) (CC0; candidate).
- [ ] Drinking and swallowing. — [S049](https://freesound.org/people/Breviceps/sounds/445970/) (CC0; candidate).
- [ ] Returning the bottle. — [S039](https://freesound.org/people/mitchanary/sounds/506142/) + [S059](https://freesound.org/people/giddster/sounds/805573/) (CC0; candidate).
- [ ] Her stepping aside. — [S082](https://freesound.org/people/ragamuffin/sounds/118985/) (CC0; candidate). Marble hall reflections are already present.
- [ ] Slightly detuned harpsichord. — [S166](https://freesound.org/people/redz_410/sounds/627307/) + [S066](https://freesound.org/people/pjcohen/sounds/381515/) (CC0; candidate). Broken harpsichord chords, with the isolated note as an alternative. Original tune/selection still open.
- [ ] Harpsichord slowing while the player chooses. — [S166](https://freesound.org/people/redz_410/sounds/627307/) + [S066](https://freesound.org/people/pjcohen/sounds/381515/) (CC0; candidate). Reuse the chosen harpsichord material; slowdown follows the interaction and is not another download.
- [ ] Player's delayed sickness. — [S132](https://freesound.org/people/rothgarblue/sounds/504660/) + [S040](https://freesound.org/people/qubodup/sounds/125745/) (CC0; layer material). Performed gag/sick voice; select non-dialogue portions.
- [ ] Retching. — [S132](https://freesound.org/people/rothgarblue/sounds/504660/) + [S040](https://freesound.org/people/qubodup/sounds/125745/) (CC0; layer material). Performed gag/sick voice; select non-dialogue portions.
- [ ] Vomiting. — [S132](https://freesound.org/people/rothgarblue/sounds/504660/) + [S040](https://freesound.org/people/qubodup/sounds/125745/) (CC0; layer material). Performed gag/sick voice; select non-dialogue portions.
- [ ] Coughing or vomiting blood later. — [S132](https://freesound.org/people/rothgarblue/sounds/504660/) + [S040](https://freesound.org/people/qubodup/sounds/125745/) (CC0; layer material). Performed gag/sick voice; select non-dialogue portions.
- [ ] Weakening breathing. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Collapse and death. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material).
- [ ] Her attack after three consecutive correct choices. — [S080](https://freesound.org/people/Me_Is_Chaos/sounds/275652/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Optional attack voice/impact pool; character direction still open.
- [ ] Her attack vocalization or deliberately quiet treatment to decide. — [S080](https://freesound.org/people/Me_Is_Chaos/sounds/275652/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Optional attack voice/impact pool; character direction still open.
- [ ] That encounter's close-up. — [S080](https://freesound.org/people/Me_Is_Chaos/sounds/275652/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Optional attack voice/impact pool; character direction still open.

Water and poison must have identical immediate handling sounds. Do not reveal the
choice before the delayed symptoms.

### The man reading card 13

- [x] Unintelligible whispered words while reading. — [S169](https://freesound.org/people/frosthardr/sounds/346638/) (CC0; candidate). Ric, 2026-12-01: "he is whispering words you can't understand". Quiet human whisper with no intelligible passage or nine-word requirement. Select indistinct whispered takes after audition; no text needs writing. The second pass uses an excerpt as the filtered reader loop; final casting remains provisional.
- [ ] Breath and pauses within the whispering. — [S169](https://freesound.org/people/frosthardr/sounds/346638/) + [S018](https://freesound.org/people/zogmachine/sounds/202606/) (CC0; candidate). Prefer the whisper performance's natural breaths and pauses; a separate breath take is only an alternative.
- [ ] Small book or page movements. — [S017](https://freesound.org/people/launemax/sounds/250017/) + [S094](https://freesound.org/people/Aurelon/sounds/677133/) (CC0; candidate).
- [ ] Whispering breaking off when somebody enters. — Playback behaviour: stop his whispering at the entrance event as he looks up. No separate download or spoken reply.
- [ ] His reaction on looking up. — Intentional silence is a candidate: the character card prescribes looking up and shaking his head, without a spoken reply. No extra gasp or word is prescribed; any later vocal reaction needs a casting decision.
- [ ] Mare arriving. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; layer material). Mare attack/death layers; no incidental sting for every motion.
- [ ] Killing impact. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; layer material). Mare attack/death layers; no incidental sting for every motion.
- [ ] His death reaction, if used. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; layer material). Mare attack/death layers; no incidental sting for every motion.
- [ ] Body falling. — [S014](https://freesound.org/people/jmdh/sounds/181177/) (CC0; candidate).
- [ ] Book falling. — [S017](https://freesound.org/people/launemax/sounds/250017/) + [S094](https://freesound.org/people/Aurelon/sounds/677133/) (CC0; candidate).
- [ ] Candles disturbed or extinguished where shown. — [S119](https://freesound.org/people/Krokulator/sounds/653911/) + [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; candidate).
- [ ] Picking up the book. — [S017](https://freesound.org/people/launemax/sounds/250017/) + [S094](https://freesound.org/people/Aurelon/sounds/677133/) (CC0; candidate).
- [ ] Silence left when his voice stops. — Intentional silence; no audio file.

He reads in place; wandering footsteps are not part of his design.

### The acolyte card 14

- [ ] Slow robed footsteps. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) (CC0; candidate).
- [ ] Habit and rope belt moving. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S112](https://freesound.org/people/MPierluissi/sounds/527422/) (CC0; layer material).
- [ ] Candles shifting on the tray. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Quiet tray handling material; no glass clatter on wax candles.
- [ ] Lighting a candle in a niche. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; candidate). Wick material; dropped wax contact still needs selection.
- [ ] Pinching out the carried candle. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; candidate). Wick material; dropped wax contact still needs selection.
- [ ] Stopping to listen. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S112](https://freesound.org/people/MPierluissi/sounds/527422/) (CC0; layer material).
- [ ] Alarm scream. — [S116](https://freesound.org/people/marc3122/sounds/556976/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; candidate). Alarm needs a clear distinct performance from pain/death.
- [ ] Nearby creatures reacting to the scream. — Trigger each resident response; no universal reaction recording.
- [ ] Very quiet held organ note. — [S092](https://freesound.org/people/Olichite/sounds/244711/) (CC0; candidate). Recorded Hammond flute C; an organ timbre alternative, not pipe organ.
- [ ] Pain reaction when struck. — [S116](https://freesound.org/people/marc3122/sounds/556976/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; candidate). Alarm needs a clear distinct performance from pain/death.
- [ ] Death reaction and falling. — [S116](https://freesound.org/people/marc3122/sounds/556976/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; candidate). Alarm needs a clear distinct performance from pain/death.
- [ ] Remaining candle dropping. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) + [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; candidate). Wick material; dropped wax contact still needs selection.

The listening stop must read differently from the alarm scream. That scream alerts
the district; it is not simply atmosphere.

### The wall dead card 15

- [ ] Shoulder brushing stacked bones. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material).
- [ ] Dust beginning to fall. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) (CC0; candidate).
- [ ] Warning skull rattle. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Dry rattling following along the wall beside the player. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Several skeletons dislodging. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Bones dropping into the passage. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Skeletons pulling themselves free. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Uneven skeletal footsteps. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Reaching and striking. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material). Impact and dry bones as separate layers.
- [ ] Their blows connecting. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material). Impact and dry bones as separate layers.
- [ ] Being struck by different weapons. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material). Impact and dry bones as separate layers.
- [ ] A nonvocal attack or scream identity to decide; do not assume living voices. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick-contact option for the nonvocal attack identity. **Design open:** do not add a living scream unless the character direction changes.
- [ ] Collapsing into loose bones. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Loose bones settling. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Reassembling or withdrawing where shown. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Climbing back into the wall. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Bones locking into the stack. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.
- [ ] Emergence close-up. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry bone/stick layers; time each contact and collapse.

Dust begins around one second of accumulated contact and rattling around one and a
half seconds in the design. Preserve those warnings.

### The Choir card 16

Ric's "nuns praying" belongs here: seven separate voices, the song, the frantic
prayers, the door and the laugh, with the card's exact timing.

- [ ] Beautiful seven-voice song. — [S145](https://commons.wikimedia.org/wiki/File:Byrd_-_Ave_Verum_Corpus_%28Stile_Antico%29.ogg) (CC0; candidate). Full Byrd choral performance, replacing the texture-only match. Mixed ensemble rather than seven separate female voices; casting and timing remain open.
- [ ] Distant song carrying through galleries. — [S145](https://commons.wikimedia.org/wiki/File:Byrd_-_Ave_Verum_Corpus_%28Stile_Antico%29.ogg) (CC0; candidate). Full Byrd choral performance, replacing the texture-only match. Mixed ensemble rather than seven separate female voices; casting and timing remain open.
- [x] Song stopping instantly at the first step inside. — [S145](https://commons.wikimedia.org/wiki/File:Byrd_-_Ave_Verum_Corpus_%28Stile_Antico%29.ogg) (CC0; candidate). Full Byrd choral performance, replacing the texture-only match. Mixed ensemble rather than seven separate female voices; casting and timing remain open.
- [ ] Small synchronized head or clothing movement in the sudden quiet. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; candidate).
- [x] Singing restarting if the player backs out. — [S145](https://commons.wikimedia.org/wiki/File:Byrd_-_Ave_Verum_Corpus_%28Stile_Antico%29.ogg) + [S032](https://freesound.org/people/xSylviaMoonx/sounds/147881/) (CC0; candidate). Full choral performance or the earlier short layered-vocal texture as alternatives. Neither supplies seven isolated female parts; sequence timing remains to implement.
- [x] Heavy wooden door swinging shut. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Heavy wooden door/latch; timing and outside muffling in playback.
- [x] Door closing and fastening. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Heavy wooden door/latch; timing and outside muffling in playback.
- [x] Wooden cross turning over. — [S142](https://freesound.org/people/utsuru/sounds/183453/) + [S013](https://freesound.org/people/LampEight/sounds/400652/) (CC0; layer material). Wood contact/creak material, not a breaking cross.
- [ ] Seven overlapping prayers, each with different words. — [S103](https://freesound.org/people/Roses1401/sounds/570605/) + [S105](https://freesound.org/people/NyxLurvig/sounds/499653/) + [S104](https://freesound.org/people/cormi/sounds/128513/) (CC0; layer material). Spoken German/Spanish/Latin prayer material only; not a seven-person female ensemble. Exact voices, words and four-second overlap still needed.
- [x] Four-second frantic prayer sequence. — [S103](https://freesound.org/people/Roses1401/sounds/570605/) + [S105](https://freesound.org/people/NyxLurvig/sounds/499653/) + [S030](https://freesound.org/people/cycro/sounds/146143/) (CC0). Seven active-speech cuts at 1.4 times tempo, layered simultaneously; breath-only S104 retired from playback. Exact separately cast female voices remain open.
- [ ] Every candle extinguishing together. — [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; candidate). Synchronize the flame extinguishing; no extra switch click.
- [ ] Player's light dying with them. — Automatic blackout: stop the active light treatment; no switch click is implied.
- [ ] First two-second blackout's intended sound treatment. — Sound treatment undecided; do not fill the specified black interval automatically.
- [x] Lone survivor's laugh. — [S080](https://freesound.org/people/Me_Is_Chaos/sounds/275652/) (CC0; candidate). Select a matching five-second passage; outside muffling is playback.
- [ ] Player footsteps during the five seconds in the red room. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) (CC0; candidate). Player footsteps; no invented wandering choir footsteps.
- [ ] Player movement and clothing in that interval. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; candidate).
- [ ] Trying the locked door. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Heavy wooden door/latch; timing and outside muffling in playback.
- [ ] Trying the dead flashlight. — [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; candidate). A physical failed switch attempt, without an electronic beep.
- [x] Laugh cutting off. — Preserve the card's exact silence/stop; no extra sting.
- [x] Four seconds of complete silence. — Preserve the card's exact silence/stop; no extra sting.
- [x] Final close-up cue. — [S189](https://opengameart.org/content/male-gruntyelling-sounds) (HaelDB; CC0). Lowered, echoed dark scream after the exact four-second silence.
- [x] Door reopening for people outside. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Heavy wooden door/latch; timing and outside muffling in playback.
- [x] Ordinary song returning afterward. — [S145](https://commons.wikimedia.org/wiki/File:Byrd_-_Ave_Verum_Corpus_%28Stile_Antico%29.ogg) (CC0; candidate). Full Byrd choral performance, replacing the texture-only match. Mixed ensemble rather than seven separate female voices; casting and timing remain open.
- [ ] Muffled prayer heard outside the closed door. — [S103](https://freesound.org/people/Roses1401/sounds/570605/) + [S105](https://freesound.org/people/NyxLurvig/sounds/499653/) + [S104](https://freesound.org/people/cormi/sounds/128513/) (CC0; layer material). Spoken German/Spanish/Latin prayer material only; not a seven-person female ensemble. Exact voices, words and four-second overlap still needed.
- [ ] Muffled laugh heard outside the closed door. — [S080](https://freesound.org/people/Me_Is_Chaos/sounds/275652/) (CC0; candidate). Select a matching five-second passage; outside muffling is playback.
- [ ] Choir foot or body movement only where the actual sequence shows it. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; candidate).

Treat this as one timed sequence. Do not fill its prescribed silence with drones,
extra screams or interface noise. Everybody trapped inside receives the same timing.

### The White Lady card 20

- [x] Woman humming independently of surrounding rhythm. — [S068](https://freesound.org/people/drotzruhn/sounds/439504/) (CC0; candidate). Dry female notes; rhythm/tune still to arrange.
- [ ] Her request. — **Text only** (Ric, 2026-12-01): the White Lady's requests are shown as text. No spoken request recordings needed; her separately prescribed humming is unaffected.
- [ ] Response when accepted. — **Text only / no spoken reply** (Ric's White Lady dialogue decision, 2026-12-01). Any acceptance response belongs with her text interaction, without a voice clip.
- [ ] Handling an offered object. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) (CC0; candidate). Select the requested object's own material later.
- [ ] Movement for the walk or dance she requests. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Optional fabric movement; do not invent footfalls for her.
- [ ] Gown and train movement if given physical fabric sound. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Fabric substitute; she may remain silent.
- [ ] Reaction to the raised cross. — [S068](https://freesound.org/people/drotzruhn/sounds/439504/) (CC0; candidate). Optional vocal withdrawal; no impact sound for simply letting the player pass.
- [ ] Rejection or attack movement. — [S068](https://freesound.org/people/drotzruhn/sounds/439504/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Optional spirit voice/attack layers; do not add ordinary footsteps.
- [ ] Attack voice or scream only if chosen for her character. — [S068](https://freesound.org/people/drotzruhn/sounds/439504/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Optional spirit voice/attack layers; do not add ordinary footsteps.
- [ ] Player being thrown. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material).
- [ ] Player landing four metres away. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material).
- [ ] Her close-up when applicable. — [S068](https://freesound.org/people/drotzruhn/sounds/439504/) + [S115](https://freesound.org/people/CalGre/sounds/467126/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Optional spirit voice/attack layers; do not add ordinary footsteps.

She has no footprints. Decide whether her movement is silent; do not automatically
assign ordinary human footsteps.

### The washerwoman card 21

- [ ] Distant rhythmic drips. — [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; candidate). Change intervals in playback, not by searching for a second ambience.
- [ ] Drips getting closer together as she approaches. — [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; candidate). Change intervals in playback, not by searching for a second ambience.
- [ ] Movement beneath water. — [S126](https://freesound.org/people/swordofkings128/sounds/398042/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Water/cloth layers; synchronize grabs and submersion.
- [ ] Water parting as she surfaces. — [S126](https://freesound.org/people/swordofkings128/sounds/398042/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Water/cloth layers; synchronize grabs and submersion.
- [ ] Water running off hair and clothes. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S134](https://freesound.org/people/vjoe1985/sounds/233975/) (CC0; layer material).
- [ ] Submerging again. — [S126](https://freesound.org/people/swordofkings128/sounds/398042/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Water/cloth layers; synchronize grabs and submersion.
- [ ] Approach beneath the player. — [S126](https://freesound.org/people/swordofkings128/sounds/398042/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Water/cloth layers; synchronize grabs and submersion.
- [ ] Grabbing the legs. — [S126](https://freesound.org/people/swordofkings128/sounds/398042/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Water/cloth layers; synchronize grabs and submersion.
- [ ] Her attack voice or deliberately voiceless treatment to decide. — [S146](https://opengameart.org/content/female-rpg-voice-starter-pack) (CC0; layer material). Three female voice styles with nonverbal attack/damage takes. **Design open:** optional vocal material only; keep the water/drip identity and choose silence if that fits better.
- [ ] Player's startled reaction. — [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Dragging through water. — [S126](https://freesound.org/people/swordofkings128/sounds/398042/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Water/cloth layers; synchronize grabs and submersion.
- [ ] Struggling splashes and cries. — [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Friend reaching and taking a hand. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material).
- [ ] Pulling the player onto dry ground. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material).
- [ ] Releasing the player. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material).
- [ ] Final submersion. — [S126](https://freesound.org/people/swordofkings128/sounds/398042/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Water/cloth layers; synchronize grabs and submersion.
- [ ] Muffled underwater sound. — [S040](https://freesound.org/people/qubodup/sounds/125745/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Human effort material; filtered underwater treatment still required.
- [ ] Drowning. — [S040](https://freesound.org/people/qubodup/sounds/125745/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Human effort material; filtered underwater treatment still required.
- [ ] Grab close-up. — [S126](https://freesound.org/people/swordofkings128/sounds/398042/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) + [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) (CC0; layer material). Water/cloth layers; synchronize grabs and submersion.

Her movement is swimming and surfacing, not footsteps on dry ground.

### The Ankou card 22

- [x] Cart wheel creaking. — [S093](https://freesound.org/people/craigsmith/sounds/437078/) + [S138](https://freesound.org/people/Nox_Sound/sounds/559470/) (CC0; layer material). Wooden-cart and wheel-mechanism material; distance handled in playback.
- [x] Distant creak heard before he is visible. — [S093](https://freesound.org/people/craigsmith/sounds/437078/) + [S138](https://freesound.org/people/Nox_Sound/sounds/559470/) (CC0; layer material). Wooden-cart and wheel-mechanism material; distance handled in playback.
- [ ] Axle and wooden cart movement. — [S093](https://freesound.org/people/craigsmith/sounds/437078/) + [S138](https://freesound.org/people/Nox_Sound/sounds/559470/) (CC0; layer material). Wooden ox-cart recording plus edited coffee-grinder mechanism; layer proposal.
- [ ] Wheels rolling over stone. — [S093](https://freesound.org/people/craigsmith/sounds/437078/) + [S138](https://freesound.org/people/Nox_Sound/sounds/559470/) (CC0; layer material). Wooden ox-cart recording plus edited coffee-grinder mechanism; layer proposal.
- [ ] Bodies and possessions shifting in the cart. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Body/cloth handling layers; no exact corpse-lift sequence.
- [x] His individual footsteps. — [S082](https://freesound.org/people/ragamuffin/sounds/118985/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Distinct walk/run takes needed; marble hall echo in leather source.
- [ ] Pursuit footsteps. — [S082](https://freesound.org/people/ragamuffin/sounds/118985/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Distinct walk/run takes needed; marble hall echo in leather source.
- [ ] Black clothing moving. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [ ] Kneeling beside a body. — [S071](https://freesound.org/people/josecruz98/sounds/393021/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Human kneeling material; cast the Ankou contact separately.
- [ ] Lifting a body. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Body/cloth handling layers; no exact corpse-lift sequence.
- [ ] Carrying it. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Body/cloth handling layers; no exact corpse-lift sequence.
- [ ] Placing it on the cart. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Body/cloth handling layers; no exact corpse-lift sequence.
- [ ] Taking an item off the cart. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [ ] Stolen item entering the player's pack. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [x] Creak stopping half a second before he turns. — Stop the active wheel/fiddle source at the warning moment.
- [ ] His turn. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material).
- [ ] Being caught stealing. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; layer material). Capture/close-up layers; theft should not receive a warning voice.
- [ ] Close-up. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; layer material). Capture/close-up layers; theft should not receive a warning voice.
- [ ] Pursuit movement. — [S082](https://freesound.org/people/ragamuffin/sounds/118985/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Distinct walk/run takes needed; marble hall echo in leather source.
- [ ] Scythe movement. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Long swing and impact/voice material, not a literal scythe strike.
- [ ] Killing cut and victim reaction. — [S121](https://freesound.org/people/Nightflame/sounds/422513/) + [S074](https://freesound.org/people/wgwgsa/sounds/755342/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material). Long swing and impact/voice material, not a literal scythe strike.
- [ ] His voice or deliberate silence to decide; no generic roar by default. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S081](https://freesound.org/people/unreadpages/sounds/338213/) (CC0; layer material). Nonvocal bone/rag contact option. **Design open:** retain silence around the cart/fiddle identity unless an actual voice is chosen; these links are body material, not speech.
- [x] Slow fiddle synchronized with the wheel. — [S131](https://freesound.org/people/cottager/sounds/90061/) (CC0; candidate). Self-performed mournful violin, with added echo; wheel-synchronized tune remains to arrange.
- [x] Fiddle stopping before the turn too. — [S131](https://freesound.org/people/cottager/sounds/90061/) (CC0; candidate). Self-performed mournful violin, with added echo; wheel-synchronized tune remains to arrange.

The stopping creak is a survival cue. Other audio cannot bury it. The design places
the distant creak about 60 m away.

### The wisp card 27

- [ ] Footsteps ahead keeping pace with yours. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Match the player's gait and stop/start privately in playback.
- [ ] Those footsteps stopping when you stop. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Match the player's gait and stop/start privately in playback.
- [ ] Footsteps continuing around a bend. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Match the player's gait and stop/start privately in playback.
- [ ] Footsteps appearing farther ahead again. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Match the player's gait and stop/start privately in playback.
- [ ] Handling of its false flashlight if audible. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Optional handling only; avoid a switch unless an action supports it.
- [ ] Final turn toward the player. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) (CC0; layer material). Optional cloth turn; no added laugh.
- [ ] Close-up. — [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; candidate). Close-up voice decision still open; no invented music cue.
- [ ] Abrupt disappearance. — Stop its private sources; no departure confirmation required.

The design says no music, only footsteps. Its sight and sound are private to the
player being led away. Do not add a laugh or scream simply because an older pose
had a different name.

### The Borrowed card 34

- [ ] Copies of the player's own footsteps. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) (CC0; candidate). Reuse the player's selected steps; delay one beat in playback.
- [ ] Footsteps arriving one beat late. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) (CC0; candidate). Reuse the player's selected steps; delay one beat in playback.
- [ ] Stopping behind the player. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) (CC0; candidate). Reuse the player's selected steps; delay one beat in playback.
- [ ] Whispering behind and on one side. — [S139](https://freesound.org/people/geoneo0/sounds/193811/) (CC0; candidate). Four-layer own-voice recording; single-sided private mix still needed.
- [ ] Several almost-understandable whisper performances. — [S139](https://freesound.org/people/geoneo0/sounds/193811/) (CC0; candidate). Four-layer own-voice recording; single-sided private mix still needed.
- [ ] Clothing resembling another player's. — [S034](https://freesound.org/people/xkeril/sounds/788342/) (CC0; candidate).
- [ ] Paper being dropped. — [S095](https://freesound.org/people/lawrencefish/sounds/704523/) (CC0; candidate).
- [ ] Chalk mark being disturbed. — [S028](https://freesound.org/people/digitale.de/sounds/178433/) (CC0; candidate).
- [ ] Player's light being switched off. — [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; candidate).
- [ ] Whispering stopping when the cross is raised. — [S139](https://freesound.org/people/geoneo0/sounds/193811/) (CC0; candidate). Four-layer own-voice recording; single-sided private mix still needed.
- [ ] Departure treatment, potentially with no confirmation sound. — No confirmation cue; stop private sources.

Friends do not hear its private voice or footsteps. It is not a conventional combat
enemy and needs no invented attack scream or death sound.

### The red one card 37

- [ ] Tiny bare footsteps. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) (CC0; layer material). Barefoot tile scuffs are material only; no tiny creature run take.
- [ ] Quick scurrying. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) (CC0; layer material). Barefoot tile scuffs are material only; no tiny creature run take.
- [ ] Extremely fast retreating steps. — [S007](https://freesound.org/people/SpliceSound/sounds/197404/) (CC0; layer material). Barefoot tile scuffs are material only; no tiny creature run take.
- [ ] Pack fabric during a theft. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; layer material). Select the actual stolen/gift object's material; keep theft subtle.
- [ ] Handling stolen items. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; layer material). Select the actual stolen/gift object's material; keep theft subtle.
- [ ] Hiding an item in a searchable container. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; layer material). Select the actual stolen/gift object's material; keep theft subtle.
- [ ] Setting a gift on the floor. — [S003](https://freesound.org/people/breadparticles/sounds/657832/) + [S023](https://freesound.org/people/ValentinPetiteau/sounds/624490/) (CC0; layer material). Select the actual stolen/gift object's material; keep theft subtle.
- [ ] Quick plucked strings. — [S101](https://freesound.org/people/giddster/sounds/805618/) (CC0; candidate). Recorded broken-violin string; arrange a short motif and stop in playback.
- [ ] Strings stopping when the player turns round. — [S101](https://freesound.org/people/giddster/sounds/805618/) (CC0; candidate). Recorded broken-violin string; arrange a short motif and stop in playback.

He cannot be hit or killed and never hurts the player. No attack or death scream.
The theft cue should be subtle enough that he can still steal unnoticed.

### The Seven card 45

- [ ] Unfolding instantly from the small shape. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Seven legs extending. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] First grips against both tunnel walls. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Dry scratching in pursuit. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Rapid rhythm distinct from human footsteps. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Wall grips changing sides. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Acceleration along a straight. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Legs dragging as it overshoots a turn. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Scraping while hauling itself back. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Movement through a squeeze. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Movement through a bone heap. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material).
- [ ] Attack movement. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material).
- [ ] Its hit connecting. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material).
- [ ] Releasing its grip after a hit. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Five-second relaxed interval. — Pause the active movement sources for five seconds.
- [ ] Taking hold again. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Folding back into the small shape. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S053](https://freesound.org/people/TRP/sounds/616957/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Dry wall-scratch/contact layers; design seven-leg rhythm later.
- [ ] Touch-triggered close-up. — [S114](https://freesound.org/people/aerror/sounds/196037/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) (CC0; layer material). Abrupt contact layers; no generic monster roar required.
- [ ] Nonvocal attack identity or voice decision; preserve its scratching signature. — [S053](https://freesound.org/people/TRP/sounds/616957/) + [S114](https://freesound.org/people/aerror/sounds/196037/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Scratching and dry contact support a nonvocal attack. **Design open:** seven-contact rhythm/attack construction still pending; no generic voice replaces the scratch signature.

Strong left and right direction matters. No music before activation.

### The Mare card 47

- [ ] One low bowed-string note when a piece appears. — [S026](https://freesound.org/people/speedyrce/sounds/329777/) (CC0; candidate). A recorded single bowed note; choose and time one per glimpse.
- [ ] Variations that still belong to the same creature. — [S026](https://freesound.org/people/speedyrce/sounds/329777/) (CC0; candidate). Variants of the selected bowed note, not a second approach sound.
- [ ] Attack on the reading man. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material).
- [ ] Distant sprinting behind the haunted player. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Private approach; build the four-second rise with distance, not a music bed.
- [ ] Footsteps rapidly approaching over about four seconds. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate). Private approach; build the four-second rise with distance, not a music bed.
- [ ] Final rush into the close-up. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) + [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; layer material). Rush/close-up layers; this ending does not kill the player.
- [ ] Close-up. — [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) + [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; layer material). Rush/close-up layers; this ending does not kill the player.
- [ ] Immediate stop afterward. — Stop private footsteps and close-up sound at the end.

Nothing underneath the final footsteps. Other players cannot hear the private rush.
The final haunting does not injure the player; do not make its ending a death cue.

### The operator card 48

- [x] Old telephone bells. — [S099](https://freesound.org/people/meisterleise/sounds/332073/) (CC0; candidate). Same bell for friendly and operator calls.
- [x] Distant ringing through two tunnels. — [S099](https://freesound.org/people/meisterleise/sounds/332073/) (CC0; candidate). Same bell for friendly and operator calls.
- [x] Close ringing beside a phone. — [S099](https://freesound.org/people/meisterleise/sounds/332073/) (CC0; candidate). Same bell for friendly and operator calls.
- [ ] Picking up a receiver. — [S100](https://freesound.org/people/odilonmarcenaro/sounds/555550/) (CC0; candidate).
- [ ] Hanging up. — [S100](https://freesound.org/people/odilonmarcenaro/sounds/555550/) (CC0; candidate).
- [ ] Turning the crank. — [S041](https://freesound.org/people/craigsmith/sounds/675943/) (CC0; candidate).
- [ ] Asking for a number. — **Text prompt and typed response** (Ric, 2026-12-01: "it should be text and you type it"). No recorded number-request line or live voice input needed for this exchange.
- [x] Line connection sounds. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0). Three audible isolated switch clicks, randomized at increased gain.
- [ ] Voice filtered through the receiver. — Filter the actual voice-chat or scripted line; no new recording.
- [ ] His breathing through the receiver. — [S100](https://freesound.org/people/odilonmarcenaro/sounds/555550/) (CC0; candidate).
- [ ] Quiet line hum throughout his area. — [S067](https://freesound.org/people/kyles/sounds/453445/) (CC0; candidate). Electrical transformer recording is a substitute; filter and stop with him.
- [x] Line hum stopping when he stops. — [S067](https://freesound.org/people/kyles/sounds/453445/) (CC0; candidate). Electrical transformer recording is a substitute; filter and stop with him.
- [ ] His boots on concrete. — [S036](https://freesound.org/people/sturmankin/sounds/272253/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate).
- [ ] Faster pursuit footsteps. — [S036](https://freesound.org/people/sturmankin/sounds/272253/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate).
- [ ] Wool coat and mask movement. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Cloth/close-breath material; no wool-specific take.
- [x] Cable dragging behind him. — [S038](https://freesound.org/people/swiftoid/sounds/184305/) + [S112](https://freesound.org/people/MPierluissi/sounds/527422/) (CC0; layer material). Vacuum cable/rope-contact substitutes; floor dragging and tension need layering.
- [ ] Cable scraping around corners. — [S038](https://freesound.org/people/swiftoid/sounds/184305/) + [S112](https://freesound.org/people/MPierluissi/sounds/527422/) (CC0; layer material). Vacuum cable/rope-contact substitutes; floor dragging and tension need layering.
- [ ] Cable becoming taut. — [S038](https://freesound.org/people/swiftoid/sounds/184305/) + [S112](https://freesound.org/people/MPierluissi/sounds/527422/) (CC0; layer material). Vacuum cable/rope-contact substitutes; floor dragging and tension need layering.
- [ ] Cable catching on a pillar. — [S038](https://freesound.org/people/swiftoid/sounds/184305/) + [S112](https://freesound.org/people/MPierluissi/sounds/527422/) (CC0; layer material). Vacuum cable/rope-contact substitutes; floor dragging and tension need layering.
- [ ] Movement stopped by a snag. — [S038](https://freesound.org/people/swiftoid/sounds/184305/) + [S112](https://freesound.org/people/MPierluissi/sounds/527422/) (CC0; layer material). Vacuum cable/rope-contact substitutes; floor dragging and tension need layering.
- [x] Wire tightening around a player's leg. — [S038](https://freesound.org/people/swiftoid/sounds/184305/) + [S112](https://freesound.org/people/MPierluissi/sounds/527422/) (CC0; layer material). Vacuum cable/rope-contact substitutes; floor dragging and tension need layering.
- [ ] Attack or capture movement. — [S035](https://freesound.org/people/sdavega/sounds/881570/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) + [S038](https://freesound.org/people/swiftoid/sounds/184305/) (CC0; layer material).
- [ ] Player being dragged. — [S035](https://freesound.org/people/sdavega/sounds/881570/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) + [S038](https://freesound.org/people/swiftoid/sounds/184305/) (CC0; layer material).
- [ ] Victim cries and repeated injury impacts while dragged. — [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; layer material).
- [ ] Friend pulling the victim loose. — [S035](https://freesound.org/people/sdavega/sounds/881570/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) + [S038](https://freesound.org/people/swiftoid/sounds/184305/) (CC0; layer material).
- [ ] His voice or scream treatment, if any, distinct from receiver breathing. — [S164](https://freesound.org/people/niittymaa/sounds/354160/) (CC0; layer material). Rough human breath/laugh reference, separate from his receiver-breath recording. **Design open:** not a scream or dialogue performance; audible speech and a scream remain optional.
- [ ] First-attack close-up. — [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; layer material).
- [ ] Lethal close-up. — [S064](https://freesound.org/people/MrFossy/sounds/547209/) + [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; layer material).

A friend's call and his call must have the same ringing sound. Hearing his breathing
is a per-player trigger, while the phones themselves are shared.

### The operator switchboard puzzle

- [ ] Lifting a cord. — [S102](https://freesound.org/people/Soundscape_Leuphana/sounds/210313/) + [S038](https://freesound.org/people/swiftoid/sounds/184305/) (CC0; layer material). Modern contact/cable material; not an actual switchboard.
- [ ] Each caller asking for somebody. — **Deferred; may be omitted** (Ric, 2026-12-01: "Idk yet. Probably won't happen"). Do not source or implement named caller dialogue unless Ric chooses to keep this puzzle branch.
- [ ] Multiple French caller performances or named requests. — **Deferred with the caller dialogue above.** This meant extra voices/named requests for repeat rounds of that same switchboard puzzle, not a separate encounter. Ric has not chosen to keep it; no current voice-sourcing requirement.
- [ ] Inserting a plug. — [S102](https://freesound.org/people/Soundscape_Leuphana/sounds/210313/) + [S038](https://freesound.org/people/swiftoid/sounds/184305/) (CC0; layer material). Modern contact/cable material; not an actual switchboard.
- [ ] Removing a plug. — [S102](https://freesound.org/people/Soundscape_Leuphana/sounds/210313/) + [S038](https://freesound.org/people/swiftoid/sounds/184305/) (CC0; layer material). Modern contact/cable material; not an actual switchboard.
- [ ] Correct connection feedback. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional physical connection feedback; lamps need not beep.
- [ ] Wrong-connection buzz. — [S067](https://freesound.org/people/kyles/sounds/453445/) (CC0; layer material). Electrical hum excerpt is a placeholder material; design a distinct wrong-plug buzz later.
- [ ] His reaction and return toward the board. — [S036](https://freesound.org/people/sturmankin/sounds/272253/) + [S109](https://freesound.org/people/Nox_Sound/sounds/558471/) (CC0; candidate).
- [ ] All six cords releasing after three mistakes. — [S102](https://freesound.org/people/Soundscape_Leuphana/sounds/210313/) + [S038](https://freesound.org/people/swiftoid/sounds/184305/) (CC0; layer material). Modern contact/cable material; not an actual switchboard.
- [ ] Completed board's mechanical response. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional physical connection feedback; lamps need not beep.
- [ ] Drawer unlatching. — [S048](https://freesound.org/people/nvalbuena22/sounds/559749/) + [S031](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) (CC0; layer material). Drawer plus latch material.
- [ ] Drawer sliding open. — [S048](https://freesound.org/people/nvalbuena22/sounds/559749/) + [S031](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) (CC0; layer material). Drawer plus latch material.
- [ ] Taking the totem. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S013](https://freesound.org/people/LampEight/sounds/400652/) (CC0; layer material). Small cloth/wood handling material.
- [ ] Drawer closing if that action exists. — [S048](https://freesound.org/people/nvalbuena22/sounds/559749/) + [S031](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) (CC0; layer material). Drawer plus latch material.

The named-caller dialogue and its reset variations are deferred and may be omitted
(Ric, 2026-12-01). The mechanical puzzle candidates above remain conditional on
keeping that puzzle; their presence does not authorize building it. The operator's
number prompt is text with typed input, separately from any possible caller puzzle.

### The one who hums card 53

- [ ] Single distant humming note while the light works. — [S069](https://freesound.org/people/mahakush/sounds/368817/) (CC0; candidate). Raw male hum only; exact three-note motif and one-second spacing need a dedicated performance.
- [x] Recognizable three-note warning motif. — [S069](https://freesound.org/people/mahakush/sounds/368817/) (CC0; candidate). Raw male hum only; exact three-note motif and one-second spacing need a dedicated performance.
- [x] First note from behind. — [S069](https://freesound.org/people/mahakush/sounds/368817/) (CC0; candidate). Raw male hum only; exact three-note motif and one-second spacing need a dedicated performance.
- [x] Second note one second later and nearer. — [S069](https://freesound.org/people/mahakush/sounds/368817/) (CC0; candidate). Raw male hum only; exact three-note motif and one-second spacing need a dedicated performance.
- [x] Third note another second later and nearer again. — [S069](https://freesound.org/people/mahakush/sounds/368817/) (CC0; candidate). Raw male hum only; exact three-note motif and one-second spacing need a dedicated performance.
- [x] Competing sounds dropping away beneath the notes. — Duck or restore the active mix; no separate download.
- [ ] Battery handling staying readable during the warning. — [S009](https://freesound.org/people/nodzSound/sounds/506536/) + [S010](https://freesound.org/people/loganzsound/sounds/871541/) (CC0; candidate).
- [x] Reaction to restored light. — Stop the private hum/threat when saved; no reward sting prescribed.
- [ ] Attack after the third note. — [S106](https://freesound.org/people/joe_anderson22/sounds/439747/) + [S069](https://freesound.org/people/mahakush/sounds/368817/) (CC0; layer material). Attack contact plus optional closed-mouth vocal material; the warning hum alone is not an impact. Exact attack/close-up treatment still open.
- [ ] Close-up. — [S069](https://freesound.org/people/mahakush/sounds/368817/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) + [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) (CC0; layer material). Closed-mouth voice/attack material; no open-mouth scream.
- [ ] Player's death. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) + [S069](https://freesound.org/people/mahakush/sounds/368817/) (CC0; layer material). Body/closed-mouth voice material; no open-mouth scream.
- [ ] Dropped flashlight landing. — [S155](https://freesound.org/people/haynze/sounds/423750/) (CC0; candidate). Actual flashlight drop/roll; hardwood recording, so stone-floor resonance still needs audition.
- [x] Normal ambience returning when the threat is averted. — Duck or restore the active mix; no separate download.

The same three notes return every time. They are the warning. Its mouth is sewn
shut, so its voice is humming, not an invented open-mouth scream. Only the targeted
player hears it. There should be no ordinary approach footsteps replacing the hum.

## Small scares

### Things already represented visually card 57

- [ ] Individual candles snuffing out, farthest first. — [S119](https://freesound.org/people/Krokulator/sounds/653911/) (CC0; candidate). Sequence from farthest to nearest in playback.
- [ ] Breath passing through the beam. — [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate). Private breath material; keep distinct from the player.
- [ ] Chalk dust finishing its fall. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) (CC0; layer material). Falling-grit substitute for chalk dust.
- [ ] Mysterious distant light going out, with a contact sound only if wanted. — Optional light-event treatment; silence remains valid and no new sound is prescribed.
- [ ] Special light dip treatment, which can be silence. — Optional light-event treatment; silence remains valid and no new sound is prescribed.

Discovered wet footprints and returning prints should not automatically produce
fresh invisible footsteps. Decide whether that particular event is meant to be heard.

### Things you hear card 58

- [ ] One extra footstep after the player stops. — [S110](https://freesound.org/people/Nox_Sound/sounds/558472/) (CC0; candidate). Reuse the player's surface-matched step, once after stopping.
- [ ] Heavy door far away. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate).
- [ ] Three knocks from inside solid rock. — [S075](https://freesound.org/people/mateozugi19/sounds/446846/) (CC0; candidate). Arrange three and place inside rock in playback.
- [ ] Pebble rolling nearby. — [S097](https://freesound.org/people/bbrocer/sounds/398694/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Almond-jar foley and rolling stones; material layers, not a literal single pebble.
- [ ] Pebble bouncing and settling. — [S097](https://freesound.org/people/bbrocer/sounds/398694/) + [S122](https://freesound.org/people/iwanPlays/sounds/567251/) (CC0; layer material). Almond-jar foley and rolling stones; material layers, not a literal single pebble.
- [ ] Something heavy set down above the ceiling. — [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S061](https://freesound.org/people/Sheyvan/sounds/569746/) + [S042](https://freesound.org/people/lori.mortimer/sounds/744789/) (CC0; layer material). Overhead weight/debris layers; not a complete ceiling event.
- [ ] Grit responding to the overhead weight, if wanted. — [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S061](https://freesound.org/people/Sheyvan/sounds/569746/) + [S042](https://freesound.org/people/lori.mortimer/sounds/744789/) (CC0; layer material). Overhead weight/debris layers; not a complete ceiling event.
- [ ] Versions associated with a real nearby resident. — Reuse the event's selected recording with the appropriate source and audience.
- [ ] Versions with no real source. — Reuse the event's selected recording with the appropriate source and audience.
- [ ] Extra step private to the last player in the group. — Reuse the event's selected recording with the appropriate source and audience.
- [ ] Shared door, knock, pebble and overhead cues within hearing range. — Reuse the event's selected recording with the appropriate source and audience.

These remain sounds without a creature drawn to explain them. The design's small
events are one per group, not one per player, and avoid the immediate aftermath of
a real scare.

### Things that moved card 59

- [ ] Chair settling after turning. — [S027](https://freesound.org/people/kyles/sounds/455673/) (CC0; candidate).
- [ ] Skull finishing a scrape or roll. — [S015](https://freesound.org/people/spookymodem/sounds/202091/) + [S016](https://freesound.org/people/Wigglesworth/sounds/837032/) (CC0; layer material). Bone/stick material; no dedicated skull turn.
- [ ] Bicycle wheel spinning. — [S012](https://freesound.org/people/yurkobb/sounds/274343/) (CC0; candidate). Use the relevant spin, freewheel or slowing section.
- [ ] Freewheel clicking. — [S012](https://freesound.org/people/yurkobb/sounds/274343/) (CC0; candidate). Use the relevant spin, freewheel or slowing section.
- [ ] Rotation slowing. — [S012](https://freesound.org/people/yurkobb/sounds/274343/) (CC0; candidate). Use the relevant spin, freewheel or slowing section.
- [ ] Small frame or spoke creak. — [S012](https://freesound.org/people/yurkobb/sounds/274343/) (CC0; candidate). Use the relevant spin, freewheel or slowing section.
- [ ] Light dip treatment. — Optional treatment; silence is valid.

If the movement happens unnoticed, consider the object still settling when found
rather than a loud announcement of its movement.

## Future player actions

### Cross and totem

- [ ] Taking the cross out. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Hand/body handling material; no magic hum assumed.
- [ ] Raising it. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Hand/body handling material; no magic hum assumed.
- [ ] Hands and clothing while holding it. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Hand/body handling material; no magic hum assumed.
- [ ] Cross cracking on each use. — [S142](https://freesound.org/people/utsuru/sounds/183453/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material). Wood/bone break materials; choose the actual object material.
- [ ] Final break. — [S142](https://freesound.org/people/utsuru/sounds/183453/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material). Wood/bone break materials; choose the actual object material.
- [ ] Spirit withdrawing from it, with character-specific reactions. — Use that spirit's own selected material; no universal spirit sound.
- [ ] Handling the totem. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Hand/body handling material; no magic hum assumed.
- [ ] Totem breaking on death. — [S142](https://freesound.org/people/utsuru/sounds/183453/) + [S015](https://freesound.org/people/spookymodem/sounds/202091/) (CC0; layer material). Wood/bone break materials; choose the actual object material.
- [ ] Body falling unconscious. — [S014](https://freesound.org/people/jmdh/sounds/181177/) (CC0; candidate).
- [ ] Eight-second unconscious interval's chosen sound treatment. — Mix treatment for eight seconds; no standalone cue prescribed.
- [ ] Waking with a breath. — [S057](https://freesound.org/people/ckvoiceover/sounds/401333/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; candidate).
- [ ] Getting up. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S065](https://freesound.org/people/alec_mackay/sounds/463672/) (CC0; layer material). Hand/body handling material; no magic hum assumed.

### Rescue and struggle

- [ ] Grabbing a friend's hand. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Hand/clothing/effort layers; coordinate with the actual rescue.
- [ ] Bracing to pull. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Hand/clothing/effort layers; coordinate with the actual rescue.
- [ ] Effort grunts while pulling. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Hand/clothing/effort layers; coordinate with the actual rescue.
- [ ] Pulling somebody free. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Hand/clothing/effort layers; coordinate with the actual rescue.
- [ ] Held player struggling. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Hand/clothing/effort layers; coordinate with the actual rescue.
- [ ] Releasing a rescued player. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S055](https://freesound.org/people/gtrempe/sounds/444726/) (CC0; layer material). Hand/clothing/effort layers; coordinate with the actual rescue.
- [ ] Wet rescue clothing and splashes. — [S136](https://freesound.org/people/gokalp_gonen/sounds/640594/) + [S120](https://freesound.org/people/swordofkings128/sounds/398039/) (CC0; layer material).
- [ ] Poisoned movement and sickness. — [S132](https://freesound.org/people/rothgarblue/sounds/504660/) + [S040](https://freesound.org/people/qubodup/sounds/125745/) (CC0; candidate).
- [ ] Another player dying nearby. — [S014](https://freesound.org/people/jmdh/sounds/181177/) + [S064](https://freesound.org/people/MrFossy/sounds/547209/) (CC0; layer material).

## Environments and objects

### Floor and room ambience

- [ ] Quiet surface entrance ambience. — [S125](https://freesound.org/people/kyles/sounds/413949/) (CC0; candidate). Generic night street, with distant people/traffic/dog. Choose a clean excerpt; not a Paris entrance recording.
- [ ] Surveyed upper galleries on floor one. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Remote quarry on floor two. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Old hand-dug workings. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Large pillar halls. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Narrow passages. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Dead ends with little returning sound. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Long straight corridors. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Tall shafts. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Flooded galleries on floor three. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) + [S134](https://freesound.org/people/vjoe1985/sounds/233975/) (CC0; layer material). Quiet room/water layers; no finished flooded-gallery ambience.
- [ ] Dry concrete bunkers on floor three. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; layer material). Cabin room tone plus sparse water; substitute bed, not an actual quarry field recording.
- [ ] Unfamiliar atmosphere on floor four. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S026](https://freesound.org/people/speedyrce/sounds/329777/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Optional scene texture; final ambience and story direction undecided.
- [ ] Final hall. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) + [S026](https://freesound.org/people/speedyrce/sounds/329777/) + [S114](https://freesound.org/people/aerror/sounds/196037/) (CC0; layer material). Optional scene texture; final ambience and story direction undecided.
- [ ] Transitions between acoustic spaces. — Blend current layers and change room acoustics; no new download.
- [x] Distant water drips. — [S180](https://opengameart.org/content/ambient-water-drips) (Blender Foundation; CC-BY 3.0). Last file, amb_waterdrip_4.flac, cut to 1.34 seconds. Sparse events every 60–90 seconds on dry ground, never looped.
- [x] Nearby water drips. — [S180](https://opengameart.org/content/ambient-water-drips) (Blender Foundation; CC-BY 3.0). Same selected clip every 25–35 seconds on water/floor-2 mud; no catch-up burst.
- [ ] Drips striking stone. — [S123](https://freesound.org/people/MPierluissi/sounds/473802/) (CC0; candidate). Stone-drop source is finger-on-rock foley.
- [ ] Drips striking standing water. — [S050](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) (CC0; candidate).
- [ ] Small water movement in flooded passages. — [S134](https://freesound.org/people/vjoe1985/sounds/233975/) + [S126](https://freesound.org/people/swordofkings128/sounds/398042/) (CC0; layer material). General flooded-room movement is still pending; the existing swimming cue belongs to the washerwoman, not the ambient bed.
- [ ] Occasional settling grit. — [S061](https://freesound.org/people/Sheyvan/sounds/569746/) (CC0; candidate).
- [ ] Rare stone ticks or shifts. — [S122](https://freesound.org/people/iwanPlays/sounds/567251/) + [S075](https://freesound.org/people/mateozugi19/sounds/446846/) (CC0; layer material). Very sparse settling texture.
- [x] Air movement where a shaft or connection justifies it. — [S141](https://freesound.org/people/launemax/sounds/250036/) (CC0; candidate). Window/door wind with added reverb; use only where airflow is justified.

These are proposed layers. Leave room for silence and avoid a constant loud horror
drone. Concrete, rough stone, flooded passages and broad halls should sound different.

### Doors

- [ ] Choir door hinge creak while closing. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Choose the hinge, impact, latch or handling excerpt.
- [x] Choir door's heavy wooden impact. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Choose the hinge, impact, latch or handling excerpt.
- [x] Choir latch or fastening. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Choose the hinge, impact, latch or handling excerpt.
- [ ] Trying the shut Choir door. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Choose the hinge, impact, latch or handling excerpt.
- [x] Choir door reopening. — [S046](https://freesound.org/people/kyles/sounds/406192/) + [S047](https://freesound.org/people/MadMaxSFX/sounds/352330/) (CC0; candidate). Choose the hinge, impact, latch or handling excerpt.
- [ ] Sound becoming muffled as that door shuts. — Reuse selected door recording with position, distance and filtering.
- [ ] Distant heavy door used in sound-only scares. — Reuse selected door recording with position, distance and filtering.
- [ ] Bunker metal door opening or closing if implemented as an action. — [S086](https://freesound.org/people/giddster/sounds/336660/) (CC0; candidate).
- [ ] Standing illuminated door handling only if it gains an interaction or event. — [S165](https://freesound.org/people/Sadiquecat/sounds/801839/) (CC0; candidate). Wooden door with metal handle, several takes. **Conditional:** use only if a handling interaction is later designed; door material must match.
- [ ] Alternate nearby and distant door impacts, with appropriate echoes. — Reuse selected door recording with position, distance and filtering.

### Existing props

- [ ] Television static localized to the television. — [S130](https://freesound.org/people/TRP/sounds/616850/) (CC0; candidate).
- [ ] Backwards grandfather clock ticking. — [S033](https://freesound.org/people/fauxpress/sounds/42139/) (CC0; candidate). Tick/clock material; backward timing is a playback decision.
- [ ] Clock mechanism creaks. — [S033](https://freesound.org/people/fauxpress/sounds/42139/) (CC0; candidate). Tick/clock material; backward timing is a playback decision.
- [ ] Isolated lamp's faint electrical buzz, if wanted. — [S067](https://freesound.org/people/kyles/sounds/453445/) (CC0; layer material). Transformer hum substitute; keep extremely quiet.
- [ ] Burning candles only at close range. — [S140](https://freesound.org/people/Vrymaa/sounds/734665/) (CC0; candidate). Very close wick excerpt only.
- [ ] Camp stove if it is actually operating. — [S124](https://freesound.org/people/FunWithSound/sounds/367754/) (CC0; candidate).
- [ ] Final flashlight handling only if the ending gains that action. — [S070](https://freesound.org/people/Nox_Sound/sounds/555307/) + [S056](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) (CC0; layer material). Conditional handling action; no switch sound unless pressed.

The piano, static telephone, bicycle and artworks do not all need permanent loops.
Leave them silent until a designed interaction or event calls for sound. The
operator's phones and the moving bicycle scare have their own entries above.

## Interface and ending

- [ ] Quiet title-screen atmosphere. — [S111](https://freesound.org/people/callmethefoo/sounds/744447/) (CC0; candidate). Proposed quiet title bed; not an approved music theme.
- [ ] Starting a game. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Selecting an entrance. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Opening the menu. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Closing the menu. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Opening settings or controls. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Restrained selection or confirmation cue. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Checkbox changes. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Dropdown selection. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Giving up and leaving. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [ ] Returning to entrance selection after death. — [S021](https://freesound.org/people/adamdavidsmith/sounds/877181/) (CC0; candidate). Optional restrained physical UI contact; not a required electronic beep.
- [x] Entering the final hall. — [S187](https://freesound.org/people/RP1312/sounds/350616/) (RP1312; CC0). Clean isolated bell replaces S168 because Ric heard voices. Once per entry, no continuing bed.
- [ ] Discovering the pack and still-lit flashlight. — **No sound needed** (Ric, 2026-12-01). No discovery sting or new audio cue.
- [ ] Ending atmosphere or deliberate silence. — **Intentional silence** (Ric, 2026-12-01: "Silence lol"). No ending ambience, drone or music bed. The hall-entry bell is a separate event, not a continuing background.
- [ ] Leaving the ending. — **Decision pending: music** (Ric, 2026-12-01: "Music that's not decided"). Music belongs on leaving, with track/style still undecided. Do not select a replacement room-tone bed or generate music.

The story at the end is still a placeholder. Ric has settled the audio outline:
a bell on entering the final hall, no discovery cue, silence during the ending,
and music when leaving. The exit track is still undecided. Avoid noisy hover sounds and repeated interface ticks that mask
what is happening in the live world.

## Audio behaviour and verification

### Space and repetition

- [ ] Sound follows tunnel connections enough that solid rock does not sound open. — Playback behaviour; no separate audio download.
- [ ] Footsteps follow material, pace, distance and wetness. — Playback behaviour; no separate audio download.
- [ ] Creature sources move with their bodies. — Playback behaviour; no separate audio download.
- [ ] Left and right remain useful for locating threats. — Playback behaviour; no separate audio download.
- [ ] Shafts provide convincing above and below cues. — Playback behaviour; no separate audio download.
- [ ] Other floors do not sound like the same open room. — Playback behaviour; no separate audio download.
- [ ] Halls have different reflections from narrow tunnels. — Playback behaviour; no separate audio download.
- [ ] Concrete differs from rough stone. — Playback behaviour; no separate audio download.
- [ ] Distant sources use suitable filtering. — Playback behaviour; no separate audio download.
- [ ] Warning sounds remain audible over ambience and music. — Playback behaviour; no separate audio download.
- [ ] Multiple nearby sources have sensible limits. — Playback behaviour; no separate audio download.
- [ ] Repeated sounds use alternate performances and sensible spacing. — Playback behaviour; no separate audio download.
- [x] Footsteps stop when movement stops. — Playback behaviour; no separate audio download.
- [ ] Short actions do not start duplicate overlapping loops. — Playback behaviour; no separate audio download.
- [ ] Loops stop when their source is gone or its action ends. — Playback behaviour; no separate audio download.
- [ ] Audio starts promptly enough to match impacts and close-ups. — Playback behaviour; no separate audio download.

### Encounter rules and multiplayer

- [ ] Music changes when entering or leaving residents' districts. — Playback behaviour; no separate audio download.
- [ ] Encounter-specific music stops are preserved. — Playback behaviour; no separate audio download.
- [ ] Prescribed silence stays silent. — Playback behaviour; no separate audio download.
- [ ] Private hauntings remain private. — Playback behaviour; no separate audio download.
- [ ] Shared events use common timing in eventual multiplayer. — Playback behaviour; no separate audio download.
- [ ] Group scares do not multiply with player count. — Playback behaviour; no separate audio download.
- [ ] A listener hears world events near them even if another player caused them. — Playback behaviour; no separate audio download.
- [ ] World sounds continue behind the map, backpack and menu. — Playback behaviour; no separate audio download.
- [ ] The heard-it-coming rule recognizes actual audible warnings when implemented. — Playback behaviour; no separate audio download.
- [ ] No gun sound reveals a future loaded chamber. — Playback behaviour; no separate audio download.
- [ ] No bottle sound reveals water versus poison before symptoms. — Playback behaviour; no separate audio download.
- [ ] No generic scream overrides a character's deliberate silence or special voice. — Playback behaviour; no separate audio download.

### Controls and accessibility

- [ ] Master volume. — Playback behaviour; no separate audio download.
- [ ] Effects volume. — Playback behaviour; no separate audio download.
- [ ] Ambience volume. — Playback behaviour; no separate audio download.
- [ ] Music volume. — Playback behaviour; no separate audio download.
- [ ] Voice volume. — Playback behaviour; no separate audio download.
- [ ] Clear mute control. — Playback behaviour; no separate audio download.
- [ ] Close-up audio behaviour defined alongside Full, Still picture and Off. — Playback behaviour; no separate audio download.
- [ ] Optional readable alternatives for important sound-only information. — Playback behaviour; no separate audio download.
- [ ] Reliable audio startup after the first user interaction. — Playback behaviour; no separate audio download.
- [ ] Recovery after a browser or device interruption. — Playback behaviour; no separate audio download.
- [ ] Appropriate behaviour when the tab is hidden and restored. — Playback behaviour; no separate audio download.
- [ ] Useful warning balance on phone speakers as well as headphones. — Playback behaviour; no separate audio download.
- [ ] Distinctive cues remain understandable without stereo headphones. — Playback behaviour; no separate audio download.

## Suggested implementation order

1. Material footsteps, water, clothing and movement.
2. Backpack, map, lights, battery replacement and first aid.
3. Searching, loot handling, throwable impacts and weapons.
4. Individual footsteps, attacks, reactions and close-ups for playable creatures.
5. Sound-only scares and the one who hums.
6. Remaining cast voices, music and interactions as those encounters become playable.
7. Dedicated timing passes for the Choir, Ankou, spiritists and operator.
8. Acoustic transitions, mixing, accessibility and eventual shared-world audio.

## Source files

- [README.md](../README.md): settled game decisions and current implementation notes.
- [core.js](../rules/core.js): movement, surfaces, lights, searching, weapons and event timing.
- [mobs.js](../rules/mobs.js): creature rules and scare scheduling.
- [papers.js](../draw/papers.js): backpack, map, notebook, drawing, searching and dragging.
- [index.html](../index.html) and [page/](../page/): controls, settings, menus, transitions and ending.
- [closeup.js](../draw/closeup.js): close-up playback and its settings.
- [ground.js](../rules/ground.js): floors, districts, passages and props.
- [Character designs](../../docs/mockups/catacombs/characters.html): cast behaviour,
  music, warning cues, shared or private events and exact encounter sequences.


## Download sources

Each row is an asset description/download page, with its listed license or
public-domain dedication checked on 2026-12-01. Creator names are retained for optional
credits. S145 also links its original performance and recorded license review. Titles are identifiers,
not a claim that every title literally describes the resulting game effect.

| ID | Original recording | Creator | License | Fit and limitations |
|---|---|---|---|---|
| S001 | [Band aids, opening box and unwrapping.wav](https://freesound.org/people/SpliceSound/sounds/188189/) | SpliceSound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S002 | [Foley_Ammo_Bullet_Shell_Concrete_Drop_Sequence_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/490309/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S003 | [backpack rustling sounds](https://freesound.org/people/breadparticles/sounds/657832/) | breadparticles | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S004 | [Bag Sounds, Movement, Searching, Zipper,.wav](https://freesound.org/people/The_Runner_01/sounds/554445/) | The_Runner_01 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S005 | [bandaging.aif](https://freesound.org/people/toefur/sounds/288924/) | toefur | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S006 | [metal bar drop on pile.flac](https://freesound.org/people/kyles/sounds/453329/) | kyles | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S007 | [01-14 Footsteps, Tile, Male Barefoot, Scuffs.wav](https://freesound.org/people/SpliceSound/sounds/197404/) | SpliceSound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S008 | [Footsteps, barefoot on wet tile.wav](https://freesound.org/people/SpliceSound/sounds/338106/) | SpliceSound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S009 | [Calculator_Remove_Batteries_01.wav](https://freesound.org/people/nodzSound/sounds/506536/) | nodzSound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S010 | [Xbox One S Controller Battery Cover Manipulation 01](https://freesound.org/people/loganzsound/sounds/871541/) | loganzsound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S011 | [Death Knell - Totenglocke](https://freesound.org/people/donStevo/sounds/553299/) | donStevo | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S012 | [Bicycle wheel spinning](https://freesound.org/people/yurkobb/sounds/274343/) | yurkobb | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S013 | [Wood panel board debris pull scrape](https://freesound.org/people/LampEight/sounds/400652/) | LampEight | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S014 | [Body falling to floor.wav](https://freesound.org/people/jmdh/sounds/181177/) | jmdh | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Recorded falling onto carpet, not quarry stone; add matching floor contact if used. |
| S015 | [Falling Bones.wav](https://freesound.org/people/spookymodem/sounds/202091/) | spookymodem | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S016 | [Clatter of sticks on sticks or bones on bones](https://freesound.org/people/Wigglesworth/sounds/837032/) | Wigglesworth | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Claves and a wooden flute imitate dry bones; explicitly a layer source. |
| S017 | [book handling](https://freesound.org/people/launemax/sounds/250017/) | launemax | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S018 | [Male breathing](https://freesound.org/people/zogmachine/sounds/202606/) | zogmachine | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S019 | [Small metal bucket being picked up](https://freesound.org/people/melle_teich/sounds/565968/) | melle_teich | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S020 | [metal buckles.wav](https://freesound.org/people/alec_mackay/sounds/463655/) | alec_mackay | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S021 | [Switch Click](https://freesound.org/people/adamdavidsmith/sounds/877181/) | adamdavidsmith | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S022 | [Drop Can](https://freesound.org/people/IENBA/sounds/658475/) | IENBA | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S023 | [Tin can - small - handle - tap - finge - metallic.wav](https://freesound.org/people/ValentinPetiteau/sounds/624490/) | ValentinPetiteau | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S024 | [Can Rolling Over Floor.wav](https://freesound.org/people/21100375/sounds/593129/) | 21100375 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S025 | [Foley_Elements_Wood_Small-Wooden-Wheeled-Cart-Rolling-On-Wooden-Surface_Mono_192000.wav](https://freesound.org/people/Sonicquinn/sounds/518790/) | Sonicquinn | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Small wooden cart rolling on wood, not an ore cart on stone. |
| S026 | [Cello_mono.wav](https://freesound.org/people/speedyrce/sounds/329777/) | speedyrce | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S027 | [chair wood old push slide across concrete floor scrape.flac](https://freesound.org/people/kyles/sounds/455673/) | kyles | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S028 | [Writing with Chalk / Chalkboard](https://freesound.org/people/digitale.de/sounds/178433/) | digitale.de | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S029 | [Chalk on sidewalk](https://freesound.org/people/delabril/sounds/350307/) | delabril | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Despite the sidewalk title, creator says it was produced on a blackboard. |
| S030 | [Demon Chant (Latin)](https://freesound.org/people/cycro/sounds/146143/) | cycro | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Self-performed pseudo-Latin speech/whisper layers with pitch and reverb; not genuine sung plainsong. |
| S031 | [Opening Antique Trunk - Latches and Opening.wav](https://freesound.org/people/OverlookHotelRecords/sounds/271378/) | OverlookHotelRecords | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S032 | [Spooky Singing Choir](https://freesound.org/people/xSylviaMoonx/sounds/147881/) | xSylviaMoonx | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | One singer recorded random notes and layered them. Short vocal texture, not the full seven-voice song. |
| S033 | [Old Scots Clock - Ticking.wav](https://freesound.org/people/fauxpress/sounds/42139/) | fauxpress | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S034 | [Clothes movements (walking foley)](https://freesound.org/people/xkeril/sounds/788342/) | xkeril | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | No footsteps; stronger zipper/key-like sounds later in the file. |
| S035 | [Rustle Clothing Scraping Against Window Frame](https://freesound.org/people/sdavega/sounds/881570/) | sdavega | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Clothing scraping a window frame, not stone. |
| S036 | [concrete_17a_boots_walk.wav](https://freesound.org/people/sturmankin/sounds/272253/) | sturmankin | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Boots recorded in a basement; existing room reflections. |
| S037 | [Fast Steps on Concrete](https://bigsoundbank.com/fast-steps-on-concrete-s1319.html) | Joseph SARDIN | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Recorded outdoors, with running shoes; check background and match footwear. BigSoundBank says no account is required. |
| S038 | [Vacuum Chord Being Pulled Out 01](https://freesound.org/people/swiftoid/sounds/184305/) | swiftoid | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Vacuum-cleaner cable being pulled out; not cable dragging over the quarry floor. |
| S039 | [Liquor Bottle Cork Open](https://freesound.org/people/mitchanary/sounds/506142/) | mitchanary | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S040 | [sick_to_the_throat_and_evil_or_dying.flac](https://freesound.org/people/qubodup/sounds/125745/) | qubodup | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Performed sick voice includes spoken lines; use only suitable non-dialogue portions. |
| S041 | [S34-35 Old fashioned wall phone crank and ring.wav](https://freesound.org/people/craigsmith/sounds/675943/) | craigsmith | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S042 | [Monster footsteps](https://freesound.org/people/lori.mortimer/sounds/744789/) | lori.mortimer | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Contact-mic vibrations from a rowing machine, not a creature recording. |
| S043 | [Crowbar Drop 1 Front.wav](https://freesound.org/people/Starvolt/sounds/189216/) | Starvolt | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A heavy metal object used to imitate a crowbar drop; recorded outdoors. |
| S044 | [S25-12 Spinning the cylinder of a pistol for Russian Roulette.wav](https://freesound.org/people/craigsmith/sounds/675633/) | craigsmith | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S045 | [Footsteps_Walk.wav](https://freesound.org/people/Nox_Sound/sounds/490951/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Separate dirt, tile, water and snow groups; use the appropriate group and skip snow. |
| S046 | [Heavy wooden door opening and closing](https://freesound.org/people/kyles/sounds/406192/) | kyles | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S047 | [Wood Door Close with Metal Latch 01](https://freesound.org/people/MadMaxSFX/sounds/352330/) | MadMaxSFX | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S048 | [Drawer.m4a](https://freesound.org/people/nvalbuena22/sounds/559749/) | nvalbuena22 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S049 | [Drink / Drinking liquid](https://freesound.org/people/Breviceps/sounds/445970/) | Breviceps | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S050 | [03_Dripping_Water.wav](https://freesound.org/people/15GPanskaSupsakPatrik/sounds/461211/) | 15GPanskaSupsakPatrik | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S051 | [Fractanimal_Acoustic_Drum_Kit_Low_Tom_1.wav](https://freesound.org/people/johnnydekk/sounds/581467/) | johnnydekk | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S052 | [Revolver Dryfire](https://freesound.org/people/AugustSandberg/sounds/508745/) | AugustSandberg | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S053 | [210426 engraving scratching.wav](https://freesound.org/people/TRP/sounds/616957/) | TRP | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S054 | [Paper - Eraser](https://freesound.org/people/Vrymaa/sounds/753279/) | Vrymaa | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S055 | [Male Breathing Exhale Grunts.wav](https://freesound.org/people/gtrempe/sounds/444726/) | gtrempe | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S056 | [Small_Flashlight_Click_on_03.wav](https://freesound.org/people/Rudmer_Rotteveel/sounds/457462/) | Rudmer_Rotteveel | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S057 | [Man gasp of breath](https://freesound.org/people/ckvoiceover/sounds/401333/) | ckvoiceover | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S058 | [Breaking a glass bottle](https://freesound.org/people/dasebr/sounds/212698/) | dasebr | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S059 | [Glass bottle set down on marble floor 3](https://freesound.org/people/giddster/sounds/805573/) | giddster | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S060 | [Footsteps_Mountain_Boots_Gravel_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/556002/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S061 | [Gravel Stone Dirt Debris Falling Small 1 13](https://freesound.org/people/Sheyvan/sounds/569746/) | Sheyvan | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S062 | [Monster Growl 1.wav](https://freesound.org/people/jackieAZ/sounds/262431/) | jackieAZ | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S063 | [Male Grunts](https://freesound.org/people/Kodack/sounds/256603/) | Kodack | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S064 | [Voice_AdultMale_PainGrunts_09.wav](https://freesound.org/people/MrFossy/sounds/547209/) | MrFossy | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S065 | [harness handling.wav](https://freesound.org/people/alec_mackay/sounds/463672/) | alec_mackay | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S066 | [Harpsichord_E2.wav](https://freesound.org/people/pjcohen/sounds/381515/) | pjcohen | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | One recorded E2 note; a complete character theme still requires composition. |
| S067 | [hum electric transformer in large room2.flac](https://freesound.org/people/kyles/sounds/453445/) | kyles | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S068 | [Humming C D A for alexggqs](https://freesound.org/people/drotzruhn/sounds/439504/) | drotzruhn | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Female C/D/A notes, dry then processed; choose the dry portion for later mixing. |
| S069 | [male_hum.wav](https://freesound.org/people/mahakush/sounds/368817/) | mahakush | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Single male humming recording; exact three-note warning motif is not supplied. |
| S070 | [Foley_Cloth_Movement_Jacket_96khz.wav](https://freesound.org/people/Nox_Sound/sounds/555307/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S071 | [Personaje se arrodilla.wav](https://freesound.org/people/josecruz98/sounds/393021/) | josecruz98 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Soldier kneeling foley; choose contacts appropriate to the player. |
| S072 | [Knife Block Unsheath Kitchen Knife](https://freesound.org/people/loganzsound/sounds/873758/) | loganzsound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Kitchen knife drawn from a knife block; handling material, not a sheath recording. |
| S073 | [lock_blade_knife_open_03.wav](https://freesound.org/people/zavok/sounds/189209/) | zavok | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Folding pocket-knife action; not a fixed-blade knife being unsheathed. |
| S074 | [knife hitting apple manipulated](https://freesound.org/people/wgwgsa/sounds/755342/) | wgwgsa | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A real knife hitting an apple, already distorted. |
| S075 | [rock knock](https://freesound.org/people/mateozugi19/sounds/446846/) | mateozugi19 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S076 | [metal ladder.wav](https://freesound.org/people/alec_mackay/sounds/463649/) | alec_mackay | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S077 | [metal ladder rungs feet.wav](https://freesound.org/people/alec_mackay/sounds/463658/) | alec_mackay | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S078 | [Oil Lantern Open and Close](https://freesound.org/people/ImAFoley/sounds/516740/) | ImAFoley | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S079 | [Oil Lantern Rattle](https://freesound.org/people/ImAFoley/sounds/516739/) | ImAFoley | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S080 | [female evil laughter.wav](https://freesound.org/people/Me_Is_Chaos/sounds/275652/) | Me_Is_Chaos | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S081 | [leather creaking 2.wav](https://freesound.org/people/unreadpages/sounds/338213/) | unreadpages | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S082 | [male-foot-walk-marble-stereo.aif](https://freesound.org/people/ragamuffin/sounds/118985/) | ragamuffin | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Leather-soled shoes recorded in a large marble hall; existing room reflections. |
| S083 | [Match - Strike and Light 02.wav](https://freesound.org/people/JarredGibb/sounds/248236/) | JarredGibb | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S084 | [MatchBox - Handling 02.wav](https://freesound.org/people/JarredGibb/sounds/248238/) | JarredGibb | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S085 | [Open_Matchbox.wav](https://freesound.org/people/ken788/sounds/386771/) | ken788 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S086 | [Door, metal, opening and closing](https://freesound.org/people/giddster/sounds/336660/) | giddster | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S087 | [Icky Worm Slime Monster](https://freesound.org/people/qubodup/sounds/200279/) | qubodup | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Performer made slime-creature sounds with their own mouth. |
| S088 | [Footsteps_Mountain_Boots_Mud_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/548384/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S089 | [Field recording Brahms lullaby music box](https://freesound.org/people/Garuda1982/sounds/416384/) | Garuda1982 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Recorded Brahms lullaby on a music box; a recognizable existing tune, not an original character motif. |
| S090 | [music box - wind up 06.wav](https://freesound.org/people/Anthousai/sounds/336609/) | Anthousai | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Mechanical winding only, no melody clearance needed for that action. |
| S091 | [Oil Canister Pouring Out into Glass Bottle](https://freesound.org/people/PhilllChabbb/sounds/264455/) | PhilllChabbb | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S092 | [FX_HAMMOND_M100_FLUTE_C.wav](https://freesound.org/people/Olichite/sounds/244711/) | Olichite | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A real recorded Hammond M100 flute C, not a pipe-organ recording. |
| S093 | [G52-05-Ox Cart.wav](https://freesound.org/people/craigsmith/sounds/437078/) | craigsmith | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Wooden-wheel cart rumble/squeak; isolate suitable contacts. |
| S094 | [Paging through book](https://freesound.org/people/Aurelon/sounds/677133/) | Aurelon | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S095 | [paper folding and unfolding.wav](https://freesound.org/people/lawrencefish/sounds/704523/) | lawrencefish | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S096 | [Tearing paper - 6](https://freesound.org/people/Valerie-Vivegnis/sounds/759323/) | Valerie-Vivegnis | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S097 | [Shake, Pepples, Short Roll - Scurry.wav](https://freesound.org/people/bbrocer/sounds/398694/) | bbrocer | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Almonds shaken in a plastic jar imitate scurrying/pebbles; not a literal pebble roll. |
| S098 | [Pencil - drawing lines](https://freesound.org/people/GeorgeHopkins/sounds/650994/) | GeorgeHopkins | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S099 | [Telephone Ring (old German W48)](https://freesound.org/people/meisterleise/sounds/332073/) | meisterleise | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S100 | [rotary phone dial and hang up](https://freesound.org/people/odilonmarcenaro/sounds/555550/) | odilonmarcenaro | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S101 | [Plucking broken violin string 12 (tuning)](https://freesound.org/people/giddster/sounds/805618/) | giddster | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S102 | [Cable plug being pulled out](https://freesound.org/people/Soundscape_Leuphana/sounds/210313/) | Soundscape_Leuphana | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Modern cable unplugging; not a historical switchboard recording. |
| S103 | [Personal prayer in German](https://freesound.org/people/Roses1401/sounds/570605/) | Roses1401 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Personal prayer in German; not an ensemble, and voice/cast fit has not been auditioned. |
| S104 | [formula_baptizandi.wav](https://freesound.org/people/cormi/sounds/128513/) | cormi | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Historical baptism formula; spoken material, not seven different female prayers. |
| S105 | [Padrenuestro (Our Father prayer in Spanish)](https://freesound.org/people/NyxLurvig/sounds/499653/) | NyxLurvig | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Spoken Our Father in Spanish; a prayer layer, not seven different urgent voices. |
| S106 | [Punch Hit 1.wav](https://freesound.org/people/joe_anderson22/sounds/439747/) | joe_anderson22 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S107 | [Starr Revolver (handling)](https://freesound.org/people/moneybags-anon/sounds/620933/) | moneybags-anon | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S108 | [Stone Slab Door Grinding - Heavy Rock Scrape (Mono)](https://freesound.org/people/NahuelMartinez/sounds/844329/) | NahuelMartinez | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Heavy stone-slide effect; production details are sparse, audition before treating as a dry field recording. |
| S109 | [Footsteps_Mountain_Boots_Rock_Run_Sequence_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/558471/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S110 | [Footsteps_Mountain_Boots_Rock_Walk_Sequence_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/558472/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S111 | [Soft Room Tone](https://freesound.org/people/callmethefoo/sounds/744447/) | callmethefoo | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Quiet cabin room tone; not a field recording of the Paris quarry. |
| S112 | [ROPEMvmt_Rope Zip Slow_MP_8.wav](https://freesound.org/people/MPierluissi/sounds/527422/) | MPierluissi | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Rope-on-rope contact; only a substitute for cable tension/friction. |
| S113 | [Cloth - heavy - shake - run - trouser.wav](https://freesound.org/people/ValentinPetiteau/sounds/624478/) | ValentinPetiteau | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S114 | [stoned surface.wav](https://freesound.org/people/aerror/sounds/196037/) | aerror | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S115 | [Female Scream.wav](https://freesound.org/people/CalGre/sounds/467126/) | CalGre | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S116 | [Male Screams [1]](https://freesound.org/people/marc3122/sounds/556976/) | marc3122 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S117 | [Weapon_Revolver_Shots_Stereo.wav](https://freesound.org/people/Nox_Sound/sounds/541818/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Seven recorded revolver shots about 2 m away with short concrete-wall reflections. |
| S118 | [MP5 submachine gun down the block.aif](https://freesound.org/people/Franki-01234/sounds/201672/) | Franki-01234 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Blank-firing MP5 recorded for a film, distant with street reflections. Not a close dry gunshot. |
| S119 | [candle-extinguish.wav](https://freesound.org/people/Krokulator/sounds/653911/) | Krokulator | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S120 | [water splash 2](https://freesound.org/people/swordofkings128/sounds/398039/) | swordofkings128 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Pool splash recording layered into artificial stereo. |
| S121 | [Swinging staff whoosh (strong) 04.wav](https://freesound.org/people/Nightflame/sounds/422513/) | Nightflame | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Actual bamboo stick swung through air; useful physical whoosh material. |
| S122 | [Stones Falling](https://freesound.org/people/iwanPlays/sounds/567251/) | iwanPlays | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S123 | [ROCKMisc_RAIN DROP ON ROCK_MP.wav](https://freesound.org/people/MPierluissi/sounds/473802/) | MPierluissi | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Finger tapping a rock imitates water drips on stone. |
| S124 | [Gas Stove Fire Light.MP3](https://freesound.org/people/FunWithSound/sounds/367754/) | FunWithSound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S125 | [Quiet night street with distant traffic](https://freesound.org/people/kyles/sounds/413949/) | kyles | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Quiet night street with distant voices, traffic and a dog; audition for clean excerpts. |
| S126 | [water swimming 3](https://freesound.org/people/swordofkings128/sounds/398042/) | swordofkings128 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Swimming splashes layered into artificial stereo. |
| S127 | [Melee Weapon Swings](https://freesound.org/people/deleted_user_3656686/sounds/215160/) | deleted_user_3656686 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Recorded breaths heavily edited into three weapon whooshes. |
| S128 | [Footsteps_Mountain_Boots_Tile_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/555868/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S129 | [Rummage through trash; angry.wav](https://freesound.org/people/bodallasfan888/sounds/682459/) | bodallasfan888 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S130 | [TV, CRT, turning on off, static, click (2012).wav](https://freesound.org/people/TRP/sounds/616850/) | TRP | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S131 | [mournful violin2.aif](https://freesound.org/people/cottager/sounds/90061/) | cottager | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Self-performed violin passage already includes echo. |
| S132 | [gag reflex](https://freesound.org/people/rothgarblue/sounds/504660/) | rothgarblue | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S133 | [Shoes in the Water](https://bigsoundbank.com/shoes-in-the-water-s0690.html) | Joseph SARDIN | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Walking shoes in water; BigSoundBank says no account is required. |
| S134 | [Water plopping in pulling out small object.wav](https://freesound.org/people/vjoe1985/sounds/233975/) | vjoe1985 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S135 | [water walking running.wav](https://freesound.org/people/obin/sounds/192414/) | obin | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S136 | [Thick_Foamy_Wet_Cloth_Movement.wav](https://freesound.org/people/gokalp_gonen/sounds/640594/) | gokalp_gonen | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S137 | [Wet Sourdough Starter Kneading](https://freesound.org/people/marlonnnnnn/sounds/837964/) | marlonnnnnn | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Wet sourdough starter, with occasional metal-bowl contacts to avoid. |
| S138 | [Foley_Mechanism_Wheel_Moderate_Rusty_Loop_Mono.wav](https://freesound.org/people/Nox_Sound/sounds/559470/) | Nox_Sound | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Edited old coffee-grinder recording used as a rusty wheel-mechanism texture. |
| S139 | [Four_Voices_Whispering_2.wav](https://freesound.org/people/geoneo0/sounds/193811/) | geoneo0 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S140 | [Candle & oil lamps - Lighting](https://freesound.org/people/Vrymaa/sounds/734665/) | Vrymaa | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S141 | [mystic wind howling](https://freesound.org/people/launemax/sounds/250036/) | launemax | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Real window/door wind with added reverberation. |
| S142 | [Wood Crack 1](https://freesound.org/people/utsuru/sounds/183453/) | utsuru | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S143 | [Door knocks wood close 77mel 191026.wav](https://freesound.org/people/TRP/sounds/573835/) | TRP | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Audition and choose the appropriate take or excerpt. |
| S144 | [Dies irae - Gregorian chant](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg) | Membeth | [Public domain](https://commons.wikimedia.org/wiki/File:Dies.irae.ogg#Licensing) | Own sung recording, 7:14. Performer dedicates it worldwide to the public domain with a fallback unrestricted-use grant. Traditional chant; not a spoken Latin substitute. Looping, reversing and loudness remain future work. |
| S145 | [Ave verum corpus - William Byrd](https://commons.wikimedia.org/wiki/File:Byrd_-_Ave_Verum_Corpus_%28Stile_Antico%29.ogg) | Stile Antico; recording published by StPaulsIndy | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Full 4:18 choral performance of a public-domain composition. The recording page lists CC0; its linked original video has a recorded CC0 license review. Mixed choir, not seven isolated female singers. [Original video and license history](https://commons.wikimedia.org/wiki/File:William_Byrd_-_Ave_Verum_Corpus_-_Stile_Antico.webm). |
| S146 | [Female RPG Voice Starter Pack](https://opengameart.org/content/female-rpg-voice-starter-pack) | Cici Fyre | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Three performed female voice styles, each with attack, damage and movement takes plus spell words. Use nonverbal takes for audition; no monster identity or spoken spell is prescribed by this checklist. |
| S147 | [Free Voice Clips Pack (Mature Female)](https://cicifyre.itch.io/free-voice-clips-pack-mature-female) | Cici Fyre | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | 57 WAV clips: greetings, short replies, questions and gasps. Creator explicitly permits commercial use and lists CC0. Free/name-your-own-price download; optional payment. English stock phrases, not the four White Lady requests or La Voisin script. **Not currently assigned:** Earlier voice reference; not assigned after Ric chose text dialogue. |
| S148 | [Go Away.wav](https://freesound.org/people/pyro13djt/sounds/331908/) | pyro13djt | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Creator performs Go away in varied moods and volumes. Select a forceful warning take; it does not provide original game-specific dialogue. |
| S149 | [stop.wav](https://freesound.org/people/awchacon/sounds/591282/) | awchacon | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A man saying Stop. Dry warning alternative; whether the delivery is loud enough needs audition. |
| S150 | [Brouhaha bistrot français / Hubbub French bar.wav](https://freesound.org/people/kernoklepirate/sounds/322120/) | kernoklepirate | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | French conversations and laughter performed by about ten actors, rather than an actual bar crowd. Background speech material; not two or three quiet cataphiles or event-aware dialogue. **Not currently assigned:** Earlier cataphile conversation reference; retired after Ric removed the planned dialogue. |
| S151 | [VA FR - Mom - Generic lines - Bonjour 2 - NT5](https://freesound.org/people/Sadiquecat/sounds/874371/) | Sadiquecat | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Original mature female French greeting, performed by the uploader's mother. Voice reference or greeting only; no telephone request or puzzle name. **Not currently assigned:** Earlier caller voice reference; parked with the deferred named-caller puzzle. |
| S152 | [VA FR - Mom - Generic lines - Merci beaucoup - NT5](https://freesound.org/people/Sadiquecat/sounds/874404/) | Sadiquecat | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Original mature female French thank-you line, same performer as S151/S153. Acceptance-response option, not a decision about the game's dialogue language. **Not currently assigned:** Earlier White Lady response reference; retired after Ric chose text dialogue. |
| S153 | [VA FR - Mom - Generic lines - he tu veux quoi - NT5](https://freesound.org/people/Sadiquecat/sounds/874425/) | Sadiquecat | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Original mature female French What do you want prompt. A possible interaction opener; no two-bottle choice explanation. **Not currently assigned:** Earlier La Voisin prompt reference; retired after Ric chose silent text. |
| S154 | [Micro French basics lessons EN to FR 2](https://freesound.org/people/Sadiquecat/sounds/879589/) | Sadiquecat | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Creator performs a short bilingual English/French lesson using basic greetings, requests and questions. Original programme material for a possible radio language lesson; no captured broadcast, song, or named puzzle callers. Radio filtering/looping are future work. |
| S155 | [FLASHLIGHT_ROLL.wav](https://freesound.org/people/haynze/sounds/423750/) | haynze | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Actual flashlight dropped and rolling on hardwood. Stronger object match than a can, but floor resonance must fit stone in the game. |
| S156 | [Crawling 1](https://freesound.org/people/heavenly-roads/sounds/510214/) | heavenly-roads | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Recording titled Crawling 1. Description does not identify posture or surface; audition for hand/knee contacts versus belly dragging before selection. |
| S157 | [Barrel - Move and close](https://freesound.org/people/Vrymaa/sounds/779177/) | Vrymaa | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | An empty barrel moved and closed, recorded close with little room sound. Material and lid fit still need audition; bottles require their own layer. |
| S158 | [Clothes - fabric - tear - rip - bedsheet - close.wav](https://freesound.org/people/ValentinPetiteau/sounds/627626/) | ValentinPetiteau | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A bedsheet torn near the microphone. Real cloth tearing rather than paper; use only if a slit actually catches or tears, not for routine searching. |
| S159 | [fabric rubbing / pulling](https://freesound.org/people/dynamique/sounds/554561/) | dynamique | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A hand rubbing fabric and moving onto trousers. Soft handling material for bedding/clothes; not a complete body being dragged over rock. |
| S160 | [Wine bottles clinking on a concrete floor](https://freesound.org/people/jmayoff/sounds/253337/) | jmayoff | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Several wine bottles clinking on concrete. Bottle handling alternative; isolate suitable close contacts and fit the container/floor. |
| S161 | [heavy metal trolley rolling rumbling](https://freesound.org/people/martian/sounds/216605/) | martian | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Heavy metal trolley rolling and rumbling. Metal-cart resonance material; does not supply ore shifting or a stationary cart being searched. |
| S162 | [AlienGrowl.wav](https://freesound.org/people/eurekaliza94/sounds/370165/) | eurekaliza94 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A friend performed vocal noises for an alien character. Optional rough human voice material, not an established wax-man voice or a finished wet creature. |
| S163 | [CreatureGrowlBreath.mp3](https://freesound.org/people/shelbyshark/sounds/467461/) | shelbyshark | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Creature breathing/growling described as werewolf-like. Optional breath/voice reference; audition against the cast identity before choosing it. |
| S164 | [Flu Breath and Laught](https://freesound.org/people/niittymaa/sounds/354160/) | niittymaa | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Human breathing and laughter recorded with flu. Rough breath reference for a possible operator voice; not dialogue, not a scream, and distinct from his prescribed receiver breath source. |
| S165 | [Interrior wooden door metal handle opening and closing (multi-take)](https://freesound.org/people/Sadiquecat/sounds/801839/) | Sadiquecat | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Several takes of operating a metal handle on an interior wooden door. Conditional handling candidate only; does not authorize making the illuminated door interactive. |
| S166 | [Half Alive Harpsichord .wav](https://freesound.org/people/redz_410/sounds/627307/) | redz_410 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Chords played on a broken harpsichord. More complete detuned-instrument material than one sampled note, but not an approved character tune; slowdown remains playback work. |
| S167 | [Dungeon Air](https://freesound.org/people/Flamiffer/sounds/530161/) | Flamiffer | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | An empty-room recording stretched, reverberated and bass-enhanced for a large interior. Optional quiet hall bed, not a field recording of catacombs or a settled ending score. **Not currently assigned:** Earlier ending room-tone reference; retired after Ric chose silence. |
| S168 | [BELL.wav](https://freesound.org/people/kgeshev/sounds/378799/) | kgeshev | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Former hall bell, retired from playback because Ric heard background voices; replaced by S187. |
| S169 | [gibberish mumbling and whispering.aif](https://freesound.org/people/frosthardr/sounds/346638/) | frosthardr | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Mono recorded made-up/indistinct utterances, about 44.6 seconds, including mumbling and whispering. Candidate for the man reading: audition quiet whispered passages and confirm they remain unintelligible; do not use voiced/louder takes by default. Individual page and CC0 checked 2026-12-01. The second pass uses a filtered excerpt for the reader; final casting remains provisional. |
| S170 | [Footsteps](https://opengameart.org/content/footsteps) | spookymodem | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Ric selected this cave-footstep WAV on 2026-12-02 instead of the thick thud. Dust walking chooses random contacts with an uncommon final crunch (stone moved to S036/S037 on 2026-12-02); dust running uses one consistent contact. Shipped edits credit the creator, license and changes in `sounds/CREDITS.md`. |
| S171 | [Zipper](https://opengameart.org/content/zipper) | AntumDeluge | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Ric selected this zipper for the backpack on 2026-12-02. Original WAV, trimmed for opening and closing. |
| S172 | [202 More Sound Effects](https://opengameart.org/content/202-more-sound-effects) | OwlishMedia | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Ric selected this pack for chest/cloth sounds on 2026-12-02. Cloth 04/05 are wired; 58 cloth and numbered door/key candidates are on the listening page. Numbered door/key files need Ric's selection before replacing the chest cue. |
| S173 | [Horror Atmosphere](https://opengameart.org/content/horror-atmosphere) | Juhani Junkala (SubspaceAudio) | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Ric selected this floor music on 2026-12-02. Random local playback with silence, never selected by an area. Full stereo MP3 conversion; attribution and editing details in `sounds/CREDITS.md`. |
| S174 | [Scary Ambient Wind](https://opengameart.org/content/scary-ambient-wind) | Alexandr Zhelanov | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Ric selected this floor music on 2026-12-02. Random local playback with silence, never selected by an area. Full stereo MP3 conversion; attribution and editing details in `sounds/CREDITS.md`. |
| S175 | [Dark Cavern Ambient 1](https://opengameart.org/content/dark-cavern-ambient) | Paul Wortmann | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Ric selected this floor music on 2026-12-02. Random local playback with silence, never selected by an area. Full stereo MP3 conversion; attribution and editing details in `sounds/CREDITS.md`. |
| S176 | [Dark Cavern Ambient 2](https://opengameart.org/content/dark-cavern-ambient) | Paul Wortmann | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Ric selected this floor music on 2026-12-02. Random local playback with silence, never selected by an area. Full stereo MP3 conversion; attribution and editing details in `sounds/CREDITS.md`. |
| S177 | [Braindead](https://opengameart.org/content/braindead) | Kim Lightyear (KLY) | [CC-BY-SA 3.0](https://creativecommons.org/licenses/by-sa/3.0/) | Ric selected this floor music on 2026-12-02. Random local playback with silence, never selected by an area. Full stereo MP3 conversion; attribution and editing details in `sounds/CREDITS.md`. |
| S178 | [Ancient Caverns Horror Ambient Loop](https://opengameart.org/content/ancient-caverns-horror-ambient-loop) | congusbongus | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Ric selected this floor music on 2026-12-02. Random local playback with silence, never selected by an area. Full stereo MP3 conversion; attribution and editing details in `sounds/CREDITS.md`. |
| S179 | [Crypt](https://opengameart.org/content/crypt) | Machine | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Ric selected this floor music on 2026-12-02. Random local playback with silence, never selected by an area. Full stereo MP3 conversion; attribution and editing details in `sounds/CREDITS.md`. |
| S180 | [Ambient Water Drips 4](https://opengameart.org/content/ambient-water-drips) | Blender Foundation | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S181 | [Drawing with chalk 1](https://opengameart.org/content/drawing-with-chalk) | sinny | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S182 | [Drawing with chalk 2](https://opengameart.org/content/drawing-with-chalk) | sinny | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S183 | [The Messy Feast](https://opengameart.org/content/the-messy-feast) | Eldritch Grim | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S184 | [Page Flips](https://opengameart.org/content/page-flips) | Wandering Door Games | [CC-BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S185 | [Inventory Sound Effects](https://opengameart.org/content/inventory-sound-effects) | artisticdude | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S186 | [Spelunker's Anthem (Cave Theme)](https://opengameart.org/content/spelunkers-anthem-cave-theme) | Insydnis | [CC-BY 3.0](https://creativecommons.org/licenses/by/3.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S188 | [Zombie Skeleton Monster Voice Effects](https://opengameart.org/content/zombie-skeleton-monster-voice-effects) | ArcadeParty | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S189 | [Male Grunt Yelling Sounds](https://opengameart.org/content/male-gruntyelling-sounds) | HaelDB | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Selected during Ric's 2026-12-02 listening review; exact cuts and any archive members are in `sounds/edits.json`. |
| S187 | [2016.07.22 Bell Single 01.wav](https://freesound.org/people/RP1312/sounds/350616/) | RP1312 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | One cleaned isolated metal bell, replacing the voice-contaminated hall recording. |
| S190 | [00363 voice shouting stop.wav](https://freesound.org/people/Robinhood76/sounds/60521/) | Robinhood76 | [CC-BY-NC 4.0](https://creativecommons.org/licenses/by-nc/4.0/) | A real man saying Stop; isolated and kept at recorded pitch. Licensed for this noncommercial personal game; preserve the NC license and credit. Exact whisper-yell casting remains provisional. |
| S191 | [Whimper_Gasp_1_Male](https://freesound.org/people/Drkvixn91/sounds/318077/) | Drkvixn91 | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A short male whimper and gasp, about 1 s. Candidate for a fleeing cataphile. |
| S192 | [Man sobbing, crying, or whimpering.mp3](https://freesound.org/people/SnowFightStudios/sounds/643669/) | SnowFightStudios | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | A man whimpering and sobbing, about 6 s. Candidate for a fleeing cataphile. |
| S193 | [whimpering oh god.wav](https://freesound.org/people/Reitanna/sounds/344039/) | Reitanna | [CC0](https://creativecommons.org/publicdomain/zero/1.0/) | Whimpering with the words "oh god", about 3 s. Candidate for a fleeing cataphile. |
