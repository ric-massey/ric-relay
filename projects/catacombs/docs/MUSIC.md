# Music, and how it makes the Catacombs scary

Research written up on 2026-12-04, after Ric asked: "do research on horror music and how to make it scary in game
when they should be played and stuff". **Nothing in this file is built yet.** It sets out what the games and studies
found, what this game already does, and a short list of proposals for Ric to say yes or no to. Ask before making any
of them. That is the game's rule.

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
| Release after a peak | No music plays on the surface. The ending is a bell in the final hall, then silence. **Exit music is still undecided.** |
| Proximity sound | Every source fades out at its own range and is panned left or right by its position on screen. Sounds on other floors are never heard. |
| Stingers kept rare | The King's jump scare is once per game, and the other one-time scares are saved in the crown's `once`. |
| Avoid repetition | Seven floor tracks, never the same one twice in a row. Generated takes have one variant each so far. |

## Where the game goes against the research

**The King's silence is a radar.** HORROR.md chose this on purpose: "they never stop for any other reason, so the
player learns to trust them". Within a few visits Sydney will know that *quiet = King within 25 m*. That is exactly
the giveaway Alien: Isolation's team designed against. It is still scary the first few times. After that it tells
her when she is safe. The proposals below each soften it a different way; only Ric can decide whether he wants the
honesty or the doubt.

## Proposals (none built; Ric decides)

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
