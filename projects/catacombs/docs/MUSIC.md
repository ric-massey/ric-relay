# Music, and how it makes the Catacombs scary

Research written up on 2026-12-04, after Ric asked: "do research on horror music and how to make it scary in game
when they should be played and stuff". It sets out what the games and studies found, what this game already does, and
seven proposals. **All seven were built the same day** (Ric: "i mean really do 1-7", and "the king is endgame what
about all of floor 2. and floor 3?"). "As built", at the end, says how each one works; the drone, the riser and the
false quiets answer to every hunting thing on every floor, not only the King.

## What the research found

### 1. Music is a warning system, and players learn it fast

Whatever the music does, players work out what it means within minutes. Then they play by it.

- **Alien: Isolation** drives its music from the alien's AI state, through parameters called *Threat*, *Stealth* and
  an obstructed-distance-to-alien value. Its tracks were written in vertical layers, so the system can raise suspense
  as the alien gets closer or notices you. Its sound team also **deliberately stopped the music from tracking the
  alien's exact distance**. Their reason: music that always answers to proximity "could harm the game-play by giving
  away his position too easily", so they kept changing how that parameter is controlled across the game. A short
  riser plays only while the alien charges, and lands when it reaches you. ([Audio Technology][at],
  [PC Gamer][pcg-ai])
- **Dead Space** hid invisible "fear emitters" in the levels and on each enemy. Each emitter carried up to four music
  layers, chosen by a "fear meter" whether or not real danger was close. Stingers played only when an enemy
  confronted you. The aim was that players never get used to a repeating cue. ([Wikipedia][ds-wiki],
  [Game Informer][ds-gi])

**The lesson.** A cue that always means "monster" is a radar. A cue that never means anything is wallpaper. The cue
that scares is one players believe *might* mean something.

### 2. Silence only works against sound

- Winifred Phillips's GDC 2017 talk on building suspense has a part on **semi-silence**. Her argument is that
  dropping to near-silence after uncertainty has built up adds intensity. ([Game Developer][wp])
- Silent Hill's Akira Yamaoka counts knowing when to use silence as part of the sound designer's job. Writers on
  Resident Evil 7 describe players learning to treat quiet as foreboding. ([PC Gamer][pcg-silence], [Vice][re7])
- Total, sterile silence reads as broken. Near-silence with a few chosen sounds in it reads as dread. ([Wayline][wl])

### 3. Tension needs release

The RE2 remake's director said constant dread wears players out, so the save rooms were built as a refuge where
nothing can hurt you. Their music is calm with an anxious edge underneath, a reminder that the rest won't last. The
rhythm of tension and release is what keeps the horror working. ([PC Gamer][pcg-safe], [Game Informer][gi-pom])

### 4. What the sound itself should be

- **Dissonance and the unexpected.** Dissonance builds tension. A 2023 study found that suspense comes from
  *unexpected* sounds more than from sustained loudness. ([Scientific American][sa])
- **Nonlinear sounds.** Screams, distress calls and distortion are rough, chaotic sounds that listeners react to
  strongly (Blumstein, UCLA, 2011). In unpleasantness rankings, mid-pitched sounds bothered people more than high ones
  (Oehler and Reuter, 2011). ([Atom Tickets][atom])
- **Very low sound.** Two small MacEwan University studies found that inaudible infrasound raised cortisol, a stress
  hormone, and made music feel sadder. They did *not* find that it raised fear. These are small samples, and
  headphones cannot play true infrasound below 20 Hz anyway. A 30 to 60 Hz rumble is the part that actually reaches
  the ear. ([Science News Explores][sne], [PsyPost][pp])
- **Aleatoric strings.** Dead Space's score gave players freedom inside a set of instructions, in the line of
  Penderecki's music in *The Shining*: clusters, scrapes and swells with no tune to hold onto. Amnesia's score is
  low drones and quiet strings. Silent Hill mixes ambient noise, chant and guitar and plays almost all the time,
  keeping players anxious rather than using music to flag danger. ([Wikipedia][ds-wiki], [Cubed3][amn],
  [NME][sh])

### 5. In multiplayer horror, the players are the soundtrack

Lethal Company has very little music. Its fear comes from proximity sound: you hear threats, and each other, only
nearby, and many creatures react to noise. ([Corrosion Hour][lc]) A friend's scream from the next tunnel does more than any
track.

## What the Catacombs already does

| Research says | The game today |
|---|---|
| Music must not lie about danger | Floor music is random, 30 to 90 s before the first song, then 60 to 180 s between songs, and only on the songs' own floors (Ric, 2026-12-02: "silence can be good"). It neither announces nor rules out danger. |
| Silence as a cue | Within 25 m of the King, the room tone, the drips and the music all stop. The tomb is silent until the crown is lifted. No floor music plays while anybody carries the crown. The drips come back first when he goes. |
| Release after a peak | No music plays on the surface. The ending is a bell in the final hall, then silence. **Exit music was undecided** (now As built 4). |
| Proximity sound | Every source fades out at its own range and is panned left or right by its position on screen. Sounds on other floors are never heard. |
| Stingers kept rare | The King's jump scare is once per game, and the other one-time scares are saved in the crown's `once`. |
| Avoid repetition | Seven floor tracks, never the same one twice in a row. Generated takes had one variant each (three a scare since: As built 6). |

## Where the game goes against the research

**The King's silence is a radar.** HORROR.md chose this on purpose: "they never stop for any other reason, so the
player learns to trust them". Within a few visits Sydney will know that *quiet = King within 25 m*. That is exactly
the giveaway Alien: Isolation's team designed against. It is still scary the first few times. After that it tells
her when she is safe. The proposals below each soften it a different way; only Ric can decide whether he wants the
honesty or the doubt.

## Proposals (all built 2026-12-04; see "As built")

1. **False quiets.** Now and then, with no King near, the room tone thins for 10 to 20 s and comes back. Silence
   stays a warning she can't fully trust. If HORROR.md's "trust" rule is to stay, leave this out.
2. **A menace drone instead of a cut.** One low layer at 30 to 60 Hz, no tune, swells with the King's existing
   `menace` gauge, not his distance. Layered like Isolation's Threat parameter, and loose for the same reason they
   loosened theirs.
3. **A riser only on the rush.** One short swell while the King is rushing (`b.hot`), landing on the reach. It plays
   while he rushes, never while he stalks, so it never gives away where he waits. This is Isolation's charge riser.
4. **Release after the crown.** When the crown leaves the catacombs, a calm track with something wrong under it,
   like a save-room theme, before the bell and the ending's silence. That fills the exit-music gap with the one
   piece the research says players need: relief that doesn't quite trust itself.
5. **Aleatoric strings for the crypt.** A string cluster that thickens as the torches go out, one layer per torch,
   ending in silence when the last one goes. It uses `torchout` events that already exist.
6. **Variants for the stingers.** Two or three takes of each one-time and repeated scare, so a second game doesn't
   sound like the first. Generated takes are cheap: about 2,500 of 131,000 credits have been used so far.
7. **Headphones: front and back.** The current panner only places sounds left and right. A Web Audio `PannerNode` with
   `panningModel: "HRTF"` can make something sound *behind* you on headphones. It would need care: the view is from
   above, so behind has to mean behind the way the player faces, while left and right still match the screen. Try
   it on one sound, the King's breath, before anything else.

Music made for this game would have to follow the game's rules for sounds. It comes from recordings or ElevenLabs
takes, never synthesised in the page, and it gets credited in `sounds/CREDITS.md`.

## As built (2026-12-04)

All of it is in `sounds/sound-scene.js` and `sounds/sounds.js`, which only read the world: they never write to it or
spend its dice, so multiplayer stays in step (`test/sounds.test.mjs` holds a real world byte-identical with and without
listening, and checks each of the seven). The new sounds are ElevenLabs takes, credited in `sounds/CREDITS.md`.

1. **False quiets.** Every 3 to 7 minutes below the first floor (5 to 10 on it), with nothing awake within 30 m and no
   song playing, the room tone, the drips and the music go for 10 to 20 s. Then the drips come back first, exactly
   as when the King leaves. HORROR.md's rule 2 ("the drips are honest") is changed by this: Ric asked for all seven.
   They draw this listener's own dice, so two players do not get the same quiet.
2. **The threat drone** (`menace-low`, `menace-high`). There's a "how hunted" figure from 0 to 1, worked out from
   every hostile thing on your floor:
   - something awake within 30 m counts a little;
   - something hunting within 40 m counts a lot;
   - near the King, his `menace` counts.

   The figure is shaken by a slow wobble that changes every 15 to 40 s, and anything under .12 counts as nothing.
   It rises over about 2.5 s and falls over about 7 s. The low layer follows the figure, and the high strings come in
   only above .45, which takes something hunting you.

   The low layer is the one sound that stays when the King's silence falls. That makes it near-silence with one
   chosen sound in it, not dead air. A cataphile counts only once he attacks.
3. **The chase riser** (`chase-riser`, three takes). It plays when something within 30 m *starts* hunting, which
   means going into chase, hunt, run, hand, aim, rush, a lunge, the wall dead's stalk, or the King's rush. It never
   plays for a hunt that was already on when you arrived, and never twice within 25 s. A blow that lands on you cuts it.
4. **The exit track** (`music-exit`, 75 s, ElevenLabs Music). It plays once over the archivist's last letter and the
   award, on an otherwise silent surface, and stops when the award closes (`Sounds.award` in `index.html`).
5. **The crypt's swell** (`crypt-swell`). It starts as the crown is lifted, rises while the torches die, and stops
   dead with the last one. The dark he gets up in is silent.
6. **Three takes of every scare**: skeleton scream, rise and attack; hooded and lady stings; wall rattle; rock knocks;
   deep thud.
7. **Behind you.** The King's breath (`hrtf` on its cue) goes through an HRTF `PannerNode`, placed relative to the
   way you face. On headphones, he breathes behind you when he is behind you. Every other sound keeps the screen's
   left and right.

## Sources

Each claim above links to its source. The links are kept here.

[at]: https://audiotechnology.com/?p=29542
[pcg-ai]: https://www.pcgamer.com/the-audio-of-alien-isolation/
[ds-wiki]: https://en.wikipedia.org/wiki/Music_of_the_Dead_Space_series
[ds-gi]: https://gameinformer.com/b/features/archive/2009/12/11/feature-noises-in-the-dark-exploring-the-sounds-of-dead-space.aspx
[wp]: https://gamedeveloper.com/audio/composing-video-game-music-to-build-suspense-part-5-semi-silence
[pcg-silence]: https://www.pcgamer.com/the-sound-of-silence/
[re7]: https://www.vice.com/en/article/the-scariest-thing-in-resident-evil-7-is-the-silence
[wl]: https://www.wayline.io/blog/silence-is-scary-sound-design-horror-games
[pcg-safe]: https://www.pcgamer.com/the-art-of-crafting-the-perfect-videogame-safe-room
[gi-pom]: https://www.gameinformer.com/b/features/archive/2013/03/22/sound-check-resident-evil-39-s-quot-peace-of-mind-quot.aspx
[sa]: https://www.scientificamerican.com/article/how-composers-make-horror-movie-music-sound-terrifying/
[atom]: https://atomtickets.com/movie-news/how-sound-is-used-in-horror-movies/
[sne]: https://www.snexplores.org/article/spooky-feelings-infrasound
[pp]: https://www.psypost.org/new-research-indicates-sounds-you-cant-hear-can-spike-your-cortisol-levels-offering-a-biological-reason-for-sudden-creepy-feelings/
[amn]: https://www.cubed3.com/features/music-review/amnesia-the-dark-descent
[sh]: https://www.nme.com/features/sounds-scary-why-horror-game-music-is-the-key-to-unlocking-true-fear-3079713
[lc]: https://www.corrosionhour.com/lethal-company-review/

The popular-science pieces (Atom Tickets, Science News Explores, PsyPost) report studies second-hand. Read the
papers themselves before leaning on any number from them.
