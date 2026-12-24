# Horror 2: the director, the third man and the Court of Miracles

> **Since 2026-12-16 the director is gone, the Court and the wisp are switched off, and the third man is the red
> candle's** (Ric: "removing the director might be the good choice"). What is built now is in the README, "No
> director"; this file is the research and the plan as they were. **Since 2026-12-24 the red one
> is a crowd that can be hit off** (README, "The red ones").

Research and plan, 2026-12-06. Ric: "Court of mericals on the third floor. And then build out the director plan please
for both. Call it horror two make sure to stud the best way to impliment it to be scary. When sounds should play look
up eeriness and fear and look at studies make sure to find the best things to show when to show them and how the
director works please. And dig deep research and make sure the plan is very good."

This follows [HORROR.md](HORROR.md), whose findings F1 to F12 still stand; the new ones here are N1 to N15, and a
second pass the same day adds N16 to N23 and eleven changes (P1 to P11), which Ric took. A third pass backs each with
studies, splits what is shared from what is yours alone, sets the director's numbers and lists the sounds to generate.
The last part of the file remakes **the wisp and the red one** so they frighten; what is settled about them is in
*Decided*, just below.
**Built 2026-12-06**, including the third pass and 2b (see the README and the "As built" notes below). The research and earlier proposals remain as written.
**Updated 2026-12-07:** Ric requested the Borrowed five minutes into floor 2 and the red one five minutes into floor 3. These per-player, once-per-game introductions override the random timing and eight-minute gap below; later visits still use the director. Leaving early resets the floor's timer. The first red one waits for floor 3's introduction rather than appearing randomly on floor 2. The README's "Five-minute first arrivals" records the saved timing and placement rules.
Ric is particular about this game, so ask before building further proposals. Where it fits in the whole cast is
[CAST-AND-FEAR.md](CAST-AND-FEAR.md), "The Crown's cast".

## Decided (Ric, 2026-12-06)

- **The third man and the Court of Miracles are in the King's Crown**, each with sound of its own ("They need sound
  involved I like the ideas").
- **They belong to ground, not to a prize.** Whoever walks into their part of the catacombs can get them, whatever
  prize they chose: "if I click on some another adventure and I stumble into the areas for these mobs I can get them
  too."
- **A director per person** ("Obviously need a director per person").
- **The third man is on floor 2; the Court of Miracles is on floor 3.**
- **The Borrowed starts on floor 2 and follows you down**, as he does today.
- "The idea stays the same": the two monsters as written in CAST-AND-FEAR.md, worked out here, not replaced.

**And his answers to this plan's questions, the same day:**

- **The Court can land one small blow** when it closes round you. It never kills.
- **Each of the two can reach its ending on a player twice a game**, not once.
- **The third man's prints are sometimes wrong** when they go on ahead: mostly towards the crypt, sometimes not.
- **No mercy.** Being hurt or low on light makes a haunting *more* likely, not less.
- **The director takes over the slow clock straight away**: the wisp, the Borrowed and the red one come when it says,
  from the day it is built.
- **The quiet after a haunting is 2 to 4 minutes.**

**And to the second pass (P1 to P11), the same day:** "i like all of them. but i think they need to be surley backed up
by good studdies and good sound which will need to be generated i think some stuff being a group thing is important
and some being solo is important and the director needs to be highly tuned for fear." So all eleven are in, and the
third pass works out those four conditions.

**The wisp and the red one, the same day** (Ric: "the wisp and the red one need modified to actually be scary"; the
full plan, the research and the sounds are in "The wisp and the red one, made frightening", at the end):

- **The wisp is a friend's light that is not a friend.** In a five-player game a flashlight far off is normally a
  friend, and you walk towards it.
  1. Everyone nearby hears a flashlight click on somewhere ahead: the shared sign.
  2. Only you see the light. Its footsteps are your own, in step with you, stopping exactly when you stop.
  3. It leads you away from your friends, to nothing. It never pays.
  4. Once, its beam swings round onto you and goes out, and its steps start coming towards you.
  5. It ends with your double in your own clothes, with no face. It shines its light in your eyes and the screen goes
     white, not dark.
  6. Your own footprints are left on the floor going away, where you never walked, and friends can see them.
- **The red one is something in your pack.** The fear is not the loss; it is that something was close enough to open
  the bag on your back.
  1. Everyone nearby hears small bare feet pattering behind them, sometimes a giggle cut short: the shared sign (the
     giggle is a film technique, not a finding).
  2. It comes only while you are reading a paper, looking at the map or searching. You hear your own pack unzip slowly
     behind you.
  3. Turn your light round: nothing, only tiny red prints in a ring round where you stood. **Open your pack instead and
     his small red hand whips out of it and is gone** in a fifth of a second (Ric's idea, and his choice of the hand
     over the tail: "make sure the hand needs to have very good polish and look like it belings there").
  4. It takes nothing you need, sets what it took down in plain sight ahead of you, and leaves a milk tooth in your
     pack.
  5. The second time, the end: small hands rummaging inside your pack and quick breathing at waist height. Turn and you
     see him once, crouched at your feet, smiling, before he bolts. **Open the pack instead and his face slides past
     behind it**, smiling, eyes on you, one milk tooth missing from the smile (Ric: "his face should be creepy and
     smiling all polished and looks very good and very creepy").
- **Both are made to a bar** ("Made well", at the end): drawn in the game's own pixels, lit by its light, animated frame
  by frame, their sounds chosen by Ric, and mocked up for him before anything is built.
- **And their sounds** (Ric: "with sounds dont forget the sounds"). Every moment above has its own, written as prompts in
  [AI-SOUND-BRIEF.md](AI-SOUND-BRIEF.md), batch J, to be generated, played to Ric in the listening room and only wired
  once he picks a take:

  | Moment | Sound | Who hears it |
  |---|---|---|
  | The wisp's sign | `wisp-click-far`: a flashlight switched on, far ahead | everybody near |
  | Its steps | **your own footsteps**, on your own ground, in step with you: not generated, and today's `wisp-step` goes | you |
  | Its steps coming towards you | your own footsteps again, getting nearer | you |
  | The double turning | `wisp-turns` (replaces today's take): boots pivoting, a coat, a soft wet click where a mouth should be | you |
  | The light in your eyes | `wisp-white`: a sudden ringing, thinning over two seconds | you |
  | The red one's sign | `red-patter-far`: small bare feet, then nothing; sometimes `red-giggle-far`, cut short | everybody near |
  | Your pack opened behind you | `red-unzip-slow`: your own pack's zip, pulled slowly by small fingers | you, and anybody beside you |
  | His hand out of your pack | `red-hand-out`: a snatch and a rasp of fingernails on canvas, starting on the picture's first frame | you |
  | What he leaves | `red-tooth`: one small bony tick in your pack | you |
  | The second time | `red-rummage` and `red-breath`: hands in your pack, quick breathing at your waist | you, and anybody beside you |
  | His face behind the pack | `red-face-pass`: a scuff, a brush on canvas, a giggle held in through the nose, feet running off | you |
  | Seen once, and gone | `red-bolt`: bare feet sprinting off, gone in two seconds | everybody near |

  The rules for them are the third pass's: rough and irregular where something should frighten, instant onsets for the
  sudden hits, three takes of every quiet sign so none is learned, dry and close. Today's `red-step` stays for his feet
  when he is seen running.

## Sources

Read through search summaries, not in full, unless said otherwise. Two primary sources could not be fetched from this
session (Michael Booth's Valve slides on Left 4 Dead, and Tommy Thompson's Alien: Isolation articles on Game
Developer, whose hosts the network refused); what is said about them comes from summaries and from Valve's own
developer wiki, and is marked.

**Directors and pacing**
- Michael Booth (Valve), *The AI Systems of Left 4 Dead*, 2009 (not fetched; summaries).
  https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf
- Valve Developer Community, *Left 4 Dead 2 Director Scripts* (the pacing states and `RelaxMinInterval` 30,
  `RelaxMaxInterval` 45). https://developer.valvesoftware.com/wiki/Left_4_Dead_2/Scripting/Director_Scripts
- AiGameDev, *11 Secrets about Left 4 Dead's AI Director* (sustain peak 3 to 5 s).
  https://www.cs.drexel.edu/~so367/teaching/2012/CS680/papers/11%20Secrets%20about%20LEFT%204%20DEAD%e2%80%99s%20AI%20Director%20and%20its%20Procedural%20Zombie%20Population%20%7c%20AiGameDev.com.pdf
- Tommy Thompson, *The Perfect Organism: The AI of Alien: Isolation* and *Revisiting the AI of Alien: Isolation*
  (not fetched; summaries). https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation ·
  https://www.gamedeveloper.com/design/revisiting-the-ai-of-alien-isolation
- Lethal Company's hidden insanity and the Ghost Girl, from player guides (no developer write-up exists).
  https://dotesports.com/indies/news/lethal-company-sanity-level-explained ·
  https://primagames.com/tips/who-is-the-ghost-girl-in-lethal-company
- Phasmophobia's sanity and hunts, from guides. https://www.ginx.tv/en/ghost-hunt-sanity-thresholds ·
  https://www.gamewatcher.com/news/phasmophobia-sanity
- Nogueira, Torres, Rodrigues, Oliveira and Nacke, *Vanish* (2016), a procedural horror game that adapts to the
  body; and *Closing the Loop*, a 2025 systematic review of experience-driven adaptation.
  https://uwaterloo.ca/scholar/lnacke/node/1524 · https://arxiv.org/html/2505.01351v1

**Fear, anxiety and the eerie**
- Grillon and Schmitz's NPU-threat test: predictable and unpredictable threat.
  https://pmc.ncbi.nlm.nih.gov/articles/PMC3446242 · https://pmc.ncbi.nlm.nih.gov/articles/PMC2711770
- Grupe and Nitschke, *Uncertainty and anticipation in anxiety*, Nature Reviews Neuroscience 2013.
  https://pmc.ncbi.nlm.nih.gov/articles/PMC4276319/
- Grillon, Pellowski, Merikangas and Davis, *Darkness facilitates the acoustic startle reflex in humans*, Biological
  Psychiatry 1997. https://pmc.ncbi.nlm.nih.gov/articles/PMC2093988 · https://sciencedaily.com/releases/2007/10/071023090104.htm
- Maffei and colleagues (Padua), startle with a partner or a stranger present.
  https://www.ncbi.nlm.nih.gov/pmc/articles/PMC12888949/ · https://pmc.ncbi.nlm.nih.gov/articles/PMC8697704
- Marak, Markocki and Siuda (HICSS 2024), fear in cooperative horror. https://aisel.aisnet.org/hicss-57/dsm/games_and_gaming/6
- Mark Fisher, *The Weird and the Eerie* (2016): the eerie as "a failure of absence or a failure of presence".
  https://muse.jhu.edu/article/674423 · https://conversations.e-flux.com/t/eugene-thacker-on-mark-fishers-the-weird-and-the-eerie/6743
- Papini, Dunsmoor and Smits (2021): ongoing threat lowers the threshold for seeing a threat.
  https://sites.utexas.edu/dunsmoorlab/wp-content/uploads/sites/4333/2022/06/Papini-et-al.-2021-The-impact-of-prior-and-ongoing-threat-on-the-fals.pdf
- The peak-end bias in anxiety (a horror film cut at its peak or after; 64 students), and a VR study that found the
  rule does not always hold. https://pmc.ncbi.nlm.nih.gov/articles/PMC6582762 · https://www.frontiersin.org/articles/10.3389/fpsyg.2019.01272
- The statue rule: SCP-173, the Weeping Angels, and Lethal Company's Coil-Head.
  https://en.wikipedia.org/wiki/SCP-173 · https://sportskeeda.com/esports/best-ways-avoid-coil-heads-lethal-company

**Sound**
- Kumar, von Kriegstein, Friston and Griffiths, *Features versus Feelings*, Journal of Neuroscience 2012: the most
  unpleasant sounds sit at about 2,000 to 5,000 Hz. https://pmc.ncbi.nlm.nih.gov/articles/PMC3505833
- Götz and Janik, BMC Neuroscience 2011: a sound with a sudden onset (5 ms) sensitises; the same sound with a slow
  onset is got used to. https://www.biomedcentral.com/1471-2202/12/30
- Front and back are hard to tell apart without the outer ear's high-frequency cues; sound from behind loses treble.
  https://pmc.ncbi.nlm.nih.gov/articles/PMC2814998
- Silent Hill's radio: static that warns of a monster before it is seen, and never says where.
  https://deepwavegame.github.io/news/sound-of-silent-hill-akira-yamaoka-industrial-dread ·
  https://automaton-media.com/en/tips/the-importance-of-silent-hill-2-remake-radio-and-how-to-get-the-radio-silence-achievement/
- Dead Space's fear emitters: layers of music that grow as you get nearer to the thing.
  https://gameinformer.com/b/features/archive/2009/12/11/feature-noises-in-the-dark-exploring-the-sounds-of-dead-space

## What the research says (N1 to N15)

**How directors work**

- **N1. Pressure is a cycle, not a level.** Left 4 Dead's director keeps an *intensity* for each survivor that rises
  when they are hurt, knocked down or fighting close, and drains away when they are not. It cycles Build Up → Sustain
  Peak (3 to 5 s) → Peak Fade → Relax (30 to 45 s by Valve's defaults, or until the survivors have moved on) → Build Up.
  At the peak it stops adding anything, so the peak ends by itself. A community analysis says the pace follows the
  *most* stressed survivor, not the average (not confirmed against Valve).
- **N2. Two brains.** In Alien: Isolation the director always knows where you are, and the alien does not: the
  director only decides *roughly where the alien is sent*, and the alien must find you with its own senses. Its
  *menace gauge* rises with how near the alien is, whether it can see you and how fast it could reach you, more slowly
  for a noise in another room. When it peaks, the alien is sent away into the vents. This is why it seems to be in the
  right place without ever cheating.
- **N3. One player, one haunting.** Lethal Company keeps a hidden insanity for each player, which rises when they are
  alone, in the dark, looking around a lot, or carrying loot, and its Ghost Girl comes for one player only, seen by
  nobody else; her signs are giggling or breathing, lights that flicker and hearing that goes wrong. Phasmophobia
  starts most hunts on the team's average sanity, but its Banshee chooses one player and reads only theirs, and the
  less sane are chosen more. Neither shows the number. (Both from guides, not the developers.)
- **N4. Adapting to the player works, and horror has barely tried it.** Vanish, which changed its events from the
  player's body, rated higher for tension and immersion than the same game without; a 2025 review of adaptive games
  finds most adapt difficulty and very few adapt fear. This game has no sensors, so it reads behaviour instead.

**What fear and anxiety are**

- **N5. Unpredictable timing makes anxiety; predictable timing makes a short fear.** In the NPU-threat test, a threat
  that may come at any moment raises startle for the whole wait, and a threat on a cue raises it only at the cue.
  Grupe and Nitschke put uncertainty about a threat at the centre of anxiety. So the director must never run on a clock
  a player could learn, and "when" should be a chance at every moment, not a countdown.
- **N6. The dark makes every sound worse.** Startle to a noise is larger in the dark, and stays larger for as long as
  the dark lasts (Grillon 1997); stress makes it larger again (2007). The same sound is worth more with the light off.
- **N7. Company calms; being apart frightens.** Startle under stress is lower with somebody beside you, even a
  stranger (Maffei), and people in larger groups report less fear. Against that, co-op players also feel fear on their
  partner's behalf (Marak). A haunting that only you can see turns company back into being alone.
- **N8. The eerie is something there that should not be, or nothing where something should be** (Fisher). It asks
  *who is doing this?* and never answers. Fresh footprints with nobody in them are the first kind; a sound that has
  been with you for minutes and suddenly stops is the second.
- **N9. Threat makes you see threats.** Under threat the line for "that is a person" drops (Papini 2021), and we see
  figures in shapes because a false alarm costs less than a miss. A gallery of bones is the best place in the world
  to be unsure whether a shape is a person.
- **N10. The statue rule is strong, and wears out.** A thing that moves only when unwatched is frightening in its
  build-up ("Blink"), and its later appearances were not ("the Angels aren't scary; Blink is"). In Lethal Company the
  Coil-Head stops when *any* player looks at it, so a group answers it by posting a lookout, and alone it is far
  worse. If only your own light counts, nobody can be your lookout.
- **N11. End on the peak.** A horror clip cut at its most frightening moment was remembered as more frightening than
  the same clip with a calmer ending, though it was shorter (peak-end bias in anxiety; small sample, and a VR study
  found the rule does not always hold). A haunting should end at its sharpest moment, not fizzle out.

**What sounds do**

- **N12. A warning that never says where.** Silent Hill's radio warns before a monster is seen, and its static never
  gives the direction, so the player must turn and look; the warning becomes the dread. A sound that tells you
  *something is with you* but not *where* is the instrument here.
- **N13. 2,000 to 5,000 Hz is where sound hurts.** The most unpleasant of 74 sounds (knife on a bottle, fork on a
  glass, chalk on a board) were scrapes with their energy in that band, and they reached the amygdala (Kumar 2012). A
  shovel on stone is that sound. It is unpleasant as well as frightening, so it is used rarely, at the moment it counts.
- **N14. A sudden onset does not wear off; a slow one does.** Repeated sounds with a 5 ms onset made seals avoid the
  place more each time; the same loudness rising slowly was soon ignored (Götz and Janik 2011). So the one hit of each
  monster starts instantly (a dropped crutch), and its background sounds fade in and change take each time, because
  those will be got used to.
- **N15. "Behind you" has to be built, not panned.** Without the outer ear's high-frequency cues, front and back
  sound the same, and stereo speakers and most headphones give only left and right; a sound behind you is duller in
  the treble. So a "right behind you" sound is centred, closer (louder, drier) and cut above about 5 kHz, as the
  King's breath already is (MUSIC.md 7).

## The director

### What it is

**One per player**, inside the rules (`rules/`), saved with the player and played in step like everything else, so it
goes through `save`/`load` and the fingerprint. It decides only two things: **whether something may start on you now**,
and **when something on you must go away**. The monsters keep their own senses and their own rules (N2): the director
never moves one, never tells one where you are, never hurts anybody. The sound reads it and never writes to it.

Today the haunts each keep their own clock: the scare clock (`p.scare`, `MOBS.first`/`next`, `scared()`), the slow
clock for the wisp, the Borrowed and the red one (`p.uneasy`, `MOBS.uneasy` 20 to 40 minutes, `apart` 5 minutes),
the thing's follow, the King's own `menace`. The sound already works out a "how hunted" figure (`sound-scene.js`), but
the sound can only read the world, never change it. The director is that figure moved into the rules, with the
clocks hung off it.

### What it reads (behaviour, since there are no sensors)

Worked out every step from what the rules already know, for each player:

- **Threat**: what is near and what it is doing, as the sound's figure does today (something awake within 30 m a
  little, something hunting within 40 m a lot, the King's `menace`), plus a hit taken, a close-up shown or a real
  scare (`scared`).
- **Dark**: your light off, a dying battery, only a candle (N6).
- **Hurt**: how much health is gone. No mercy (Ric): a hurt player is more likely to be haunted, not less.
- **Alone**: how far the nearest living player is, and for how long you have been apart (N7).
- **Running**: sprinting away, the fleeing that Left 4 Dead reads as stress.
- **Looking back**: how often you turn round (Lethal Company's "looking around"); a player who keeps checking behind
  is already afraid.
- **Quiet**: how long since the last real scare.

### The cycle (N1, N2, N11)

Each player's director is in one of four states. The names are for the code; the player never sees them.

1. **Quiet.** After something has ended on you. Nothing private may start; the ground is only itself (drips, the
   small things that are always there). It lasts a chance-drawn 2 to 4 minutes, longer than Left 4 Dead's 30 to 45 s
   because this game is slower and a haunting is longer than a horde (Ric chose 2 to 4 minutes), and it ends early
   only if you go somewhere new (a floor, a place of a story).
2. **Build.** The director lets signs happen: things heard and not met. A shovel far off behind a wall, a tin cup
   somewhere back the way you came, begging under the drips. Nothing is on you yet. This is where most of the game
   should be, because fear lives in anticipation (F1).
3. **On you.** Something has started: the Borrowed, the third man, the Court. Only one private haunting at a time on
   one player.
4. **Sent away.** If the pressure stays near the top too long (as the King's `menace` does today at 24 s), the
   director ends it: the third man's prints stop, the Court sits back down, the Borrowed's visit runs out. If a
   haunting reaches its own ending first, that *is* its peak, and the director goes straight to Quiet (N11): no
   tail, no fade.

### When something may start (N5, N6, N7)

A haunting can start on a player only when all of these hold:

- the director is in **Build**, and has been for at least a minute;
- the player is **on that monster's ground** (the third man's floor-2 ground, the Court's floor-3 ground, the
  Borrowed's floor 2), whatever prize they chose;
- **nothing else private is on them**, and nothing is hunting them (the thing, the buried man, the King);
- they have been **apart from every other living player** (no one within about 15 m) for some seconds;
- it is not floor 1, and they are not in a fight.

Then, at each second, a small chance. **Never a countdown** (N5): a chance per second means the wait has no shape a
player can learn, and the anxiety lasts the whole wait. The chance rises with the dark, with a dying light, with being
hurt (no mercy: Ric), with being alone longer, and with time spent in Build, so it is likely in the end but never due. A player who keeps looking back gets it a little
sooner, because they are ready for it (Lethal Company), and a player with a friend beside them almost never.

### Five players, five directors

Every player has their own state, their own chances and their own quiet. One player's haunting never starts or ends
another's, and a group walking together mostly stays in Build, hearing things, until somebody wanders off. That is
the lesson of Lethal Company and of Phasmophobia's Banshee: the frightening moment in a group game is the one where
you are alone.

### What it never does

- Show a meter, a number or a word (N3; HORROR.md's A Quiet Place lesson: a meter becomes a chore).
- Start anything on a clock you could time (N5).
- Put two private hauntings on one player at once, or keep one on past its peak.
- Tell a monster where you are, move one, or let one hurt you that could not by its own rules (N2).
- Touch floor 1, where nothing private comes.
- Change anything for anybody else.

### How it takes over (straight away: Ric)

The slow clock goes the day the director comes in (Ric: "Director right away"). The wisp, the Borrowed and the red one
become haunts like the two new ones: each has its ground (the Borrowed's is floor 2; the wisp's and the red one's are
floors 2 to 4, where they come today), and each starts only when the director says, by the rules above, with the same
rule the slow clock kept that the same one never comes twice running. `p.uneasy` keeps only what it must remember for
the rest of the game (the Borrowed's `got`); its `due` goes. The scare clock's `scared()` feeds the director. The
adaptive boy, when he comes back, reads the same record.

## The third man (floor 2)

**Who he is.** The third gravedigger, the one who died below on the way to the King, whose old green footprints the
red candle shows from the cellar to where he lies. He is a *sensed presence*: the feeling that somebody is walking
with you, which Blanke's lab made in ordinary people with a delay between their own movement and its echo
(HORROR.md, The Borrowed). He is never seen. He is footprints and a shovel.

**His ground.** The Rue d'Enfer passage, the plaque's room, the hidden way, the cellar and its three side ways.
Anybody on it can get him; a Crown player who has taken his map piece off his body is the likeliest.

**What happens, in order**

1. **Build: a shovel, far off.** Somewhere behind the rock, a spade going into gravel, a few strokes, a pause, more.
   Irregular, never a loop (HORROR.md: rough sounds don't wear off). It comes from no direction you can point at
   (N12). It might be nothing; the catacombs have workers in them.
2. **He starts: the digging keeps pace with you.** It is in the wall beside you now, and it moves when you move. Stop,
   and it stops a beat later (Blanke's delay). Walk, and a beat after your first step it starts again. Your friends do
   not hear it.
3. **Light the red candle: the digging stops dead.** That silence is the scare (N8, the failure of presence): the
   sound you have been following for minutes is gone, which means he is not in the wall any more. Look down. Beside
   your own prints, fresh green ones, in step with yours, where nobody is walking (N8, the failure of absence). They
   are only there while the red candle burns, so you choose when to look, and every time you look it costs you the
   candle's wax. Without the red candle you only ever hear him.
4. **Sometimes they go on ahead, and sometimes they are wrong** (Ric: "Sometimes wrong"). Now and then the green
   prints leave yours and go on a few metres and wait. Mostly they go towards the way down to the crypt, the way he was
   going when he died. Sometimes they go into a dead end, or towards something that is already there and should not
   be walked into (the swallower's floor; the Seven's nests ceased to be an option on 2026-12-07 when Ric removed it from floor 2). He chooses from what the ground already has; nothing is
   put there for him. You never know whether he is showing you the way or taking you somewhere.
5. **Close.** Without the candle, at his nearest: one scrape of a shovel blade on stone, right behind you, centred,
   dull in the treble (N13, N15). Only once a visit.
6. **The end, on the peak (N11).** The last time you light the candle, the prints are in front of you, turned round,
   toes to your toes. Then the next print is behind you, facing your back, and nothing else happens; the candle stays
   lit (changed by P3: the dark must not come to mean it is over). Then Quiet, and a handful of wet earth is in your
   pack (P7).

**His rules.** He never hurts you himself and there is nothing to do about him: wait him out or leave his ground (he
does not follow you off floor 2). **He can end on you twice a game** (Ric); after that he comes back only as the
far-off shovel, which is the worst thing about him once you know. If he is on you, the director keeps the Borrowed off
you.

**Who sees what in a group.** The red candle shows his *old* prints to whoever holds it, as it does today; the *fresh*
prints and the digging are only for the player he is on. A friend holding the red candle beside you sees an empty
floor where you are pointing. (The third pass adds the far shovel as a shared sign, and "One set too many", which a
group sees together.)

## The Court of Miracles (floor 3)

**Who they are.** The King of Thunes's subjects. The Court of Miracles were the quarters of Paris where beggars who
were blind or lame by day were "miraculously" cured when they came home at night. They are his, and he is below them.

**Their ground.** The way on floor 3 from where you come down to the crypt, and the bone galleries around it. Anybody
on it can get them; a Crown player on the way to the crypt is the likeliest, and once the crown is taken the King has
it, and the Court keeps away (one thing on you at a time).

**What happens, in order**

1. **Build: begging under the drips.** A murmur, too low to make out, then a word ("la charité…", "pour l'amour de
   Dieu…") from somewhere back the way you came; the rattle of a few coins in a tin cup. Never from in front.
2. **The bones.** The galleries are lined with bones, and among them, slumped figures, heads down, that are bones too.
   Most of them really are (N9). The scare is not knowing which.
3. **They start: one has moved.** You turn round and one of the slumped figures you passed is standing. You never see
   one move. They move only while **your** light is not on them; a friend's light does nothing, because only you see
   them (N10: nobody can be your lookout).
4. **The crutch.** Each time one stands, somewhere out of your light, a crutch falls and clatters on the stone: one
   more has been cured. Instant onset, every time (N14). The tin cup rattles nearer while your light is away and
   stops when it finds them.
5. **Turn round, and there are more.** Each look back, one more standing and a little nearer. Hold your light on one
   and the others are not in it. Your beam is narrow; you cannot hold them all.
6. **The end, on the peak (N11).** When they are close all round you, your light dies. In the dark, the begging is at
   your ear from every side at once, **one blow lands** out of the dark (Ric: "One small blow"), and then nothing. When
   the light comes back they are slumped where they first were, far back along the gallery, and there is a coin in
   your pack: a sou, alms the wrong way round. Then Quiet.

**Their rules.** They can land **one small blow** at the end of a visit and no more. It never kills: it is taken as
the King's is, and like his it never leaves a man in a squeeze (`p.hit`). Who did it is never seen. Leaving their
ground ends them. **They can end on you twice a game** (Ric); after that the begging and the cup can still come, which
is worse. The coin is a real thing in your pack, an ordinary item that does nothing, so it is still there when you
look later.

## When each sound plays (the rules)

| Sound | When | Why |
|---|---|---|
| Shovel in gravel, far | Build, on the third man's ground; irregular, minutes apart | warning without a where (N12); dread lives in waiting (F1) |
| Shovel keeping pace, in the wall | while he is on you; stops a beat after you stop | sensed presence from a delay (Blanke) |
| The digging stopping | the instant the red candle is lit while he is on you | silence as the hit; the eerie as a failure of presence (N8) |
| One shovel scrape on stone | once a visit, right behind you, only in the dark | 2 to 5 kHz scrape (N13), dark makes it worse (N6), behind = centred and dull (N15) |
| (nothing: the candle stays lit) | the end, once | end on the peak (N11); not in the dark (P3) |
| Begging, far | Build, on the Court's ground, always from behind you | fear of the unseen; the statue rule's build-up (N10) |
| Tin cup | while they are on you and your light is away from them; nearer each time | the menace you can hear rising (Dead Space's emitters, Alien's gauge) |
| Crutch clatter | each time one stands; sharp onset | the one hit; sudden onsets don't wear off (N14) |
| Begging at your ear from every side, then the blow | the end, in the dark, then cut | end on the peak (N11); the blow lands in the dark (N6) |

And for every sound of both:

- **Only the player it is on hears it**, like the Borrowed's whisper.
- **The background sounds change take every time** and come at no steady rhythm; only the one hit is sudden.
- **Quiet first.** A sign is only played when nothing else is loud, and the director's Quiet is truly quiet, because
  the room after a silence is the loudest (HORROR.md, Dead Space).
- **Nothing in a fight.** While anything is hunting you, the signs stop; they belong to the waiting.
- **Generated with long, detailed prompts** (`docs/AI-SOUND-BRIEF.md`; Ric: "make sure all the sounds you generate have
  a pretty deep prompt"), as candidates for Ric to pick in the listening room.

## What to show, and when (the rules)

- **Show less than you hear.** The third man is never seen at all; the Court are never seen moving. Every sight is the
  result of something that happened out of sight (F4: keep it vague).
- **Show it when the player chose to look.** The prints only under a candle you lit; the Court only when you turned
  round. The player brings the scare on themselves, which makes it theirs (F11).
- **The thing you rely on is the price.** The red candle burns while you look; your light is what holds the Court
  still, and it dies at the end (F6).
- **No close-up and no jump scare for either.** Both are presences, like the Borrowed (HORROR.md, "Jump scare, or the
  voice?"); the close-ups belong to things that come at you. The Court's blow lands in the dark, with no face.
- **Something stays after.** The coin; for the third man, a handful of wet earth (P7). Proof it happened, found later
  (as the Borrowed's note), and a friend can see it.

## How it would be built (each step asked for first)

1. **The director, in four steps, each proved before the next.** Ric (2026-12-06), asked what worried him about the
   director: that it **won't feel scary** and that it **breaks the game**. Those two pull against each other (tuning
   for fear means changing things; not breaking the game means changing as little as possible), so they are taken one
   at a time:
   - **1a. It only watches.** `p.director` (state, how long in it, intensity, the figures it reads) is worked out every
     step, saved and loaded, and changes nothing: it spends no dice and starts nothing. A dev-only overlay (behind a
     test link, never shown to an ordinary player) shows each player's state, intensity and chance live, and the page
     keeps a dev-only record of each game's curves (never in the rules, never saved). *Test:* a long bot walk with the
     director watching gives exactly the same world as without it, apart from `p.director` itself; save and load in
     every state; the multiplayer fingerprint; the dice rules (`Dm`, no `**`). Then Ric plays a few games and looks at
     the curves: does it read the game the way it felt?
   - **1b. It takes over the slow clock, at today's timing.** From here the director is what starts the wisp, the
     Borrowed and the red one (Ric: "Director right away"), but by the slow clock's own rule: 20 to 40 minutes,
     5 minutes clear of a scare, never the same one twice running. *Test:* on the same seeds and the same inputs, they
     start at the same moments as before, over long bot walks. Nothing feels different yet; that is the point.
   - **1c. Tuned for fear, one change at a time.** In this order: Quiet and Build; a chance each second instead of a
     due time; dark, hurt and company; the cap, the intensity gate and each monster's spacing (third pass, "The
     director, tuned for fear"). Each change has before-and-after numbers from the bot walk against the targets in the
     third pass, and while tuning goes on the old timing stays one test link away, so a playtest can compare the two
     on the same floor. Ric plays each change and keeps it or throws it out. Signs come with the third man and the
     Court, who make them.
   - **1d. The scare clock comes under it**, last and on its own, because it touches the thing, the buried man, the
     swallower and the wax man: then the director answers for all of the fear on a floor, not only the private part.
     Same rule: first at today's timing, proved equal, then tuned.
2. **The third man.** His ground in `ground.js` (no `l.dist` across the floor; his places are the Crown's fixed
   ground), his visit in `mobs.js`, the fresh prints beside the red candle's old ones, the sounds read by
   `sound-scene.js`. Tests as the Borrowed's.
2b. **The wisp and the red one remade** ("The wisp and the red one, made frightening", at the end of this file).
    The hand, the face, the wisp's turn and its white are mocked up first and shown to Ric, and nothing of them is
    built until he says the mockup is right ("Made well").
3. **The Court of Miracles.** Their ground on floor 3, the slumped figures among the bone heaps (placed from the fixed
   ground and the seed, never by digging the floor), the statue rule read from your own beam only, the coin.
4. **The sounds**, generated and put in the listening room for Ric.

## Ric's answers (2026-12-06)

Asked at the end of the first draft, and answered the same day; each is written into the plan above.

1. Can the Court hurt you? **One small blow**, at the end of a visit, never killing.
2. Once a game for each ending, or more? **Twice a game.**
3. Should the third man's prints going on ahead lead somewhere true? **Sometimes wrong.**
4. Should the director hold a haunting back from a player having a bad run? **No mercy**: hurt and low light make one
   more likely.
5. The red one, the wisp and the Borrowed: slow clock or director? **The director, straight away.**
6. The quiet after a haunting? **2 to 4 minutes.**

Still open: none of this plan is built, and each build step is asked for first. The second pass below (P1 to P11) is
taken; the third pass that works it out is not yet written.

## Second pass: what could be better (2026-12-06)

Ric, the same day: "do a deep study of horror games and movies and how people respond and look deep into horror2 and
see if there is anything that needs to be inproved". The new findings are N16 to N23. These were proposals; **Ric took
all eleven** ("i like all of them"). When the third pass gives them numbers or changes them, the third pass will be the
newer.

### Sources (second pass)

Read through search summaries, not in full.

- Andersen, Schjoedt, Price, Rosas, Scrivner and Clasen, *Playing With Fear: A Field Study in Recreational Horror*,
  Psychological Science 2020 (110 visitors to a haunted house, heart rate and video). https://pmc.ncbi.nlm.nih.gov/articles/PMC7734554 ·
  https://www.bps.org.uk/research-digest/not-too-scary-not-too-tame
- Hudson, Nummenmaa and colleagues (Turku), *Dissociable neural systems for unconditioned acute and sustained fear*,
  NeuroImage 2020 (37 people watching whole horror films in fMRI, and a
  replication). https://pubmed.ncbi.nlm.nih.gov/31926280/
- Lynch and Martins, *Nothing to Fear? An Analysis of College Students' Fear Experiences With Video Games*, Journal of
  Broadcasting & Electronic Media 2015 (269 students). https://www.sciencedaily.com/releases/2015/06/150629124506.htm
- Jih-Hsuan Tammy Lin, 2017: 145 students playing a survival horror zombie game in VR, and how they coped, as reviewed in
  *Decoding Fear*. https://arxiv.org/html/2312.15582v1
- Reviews of Alien: Isolation: "Loses the fear. Badly overstays its welcome"; "the death of horror is repetition";
  games that "never changed nor escalated enough for the fear factor to remain fresh". Critics' opinions, not
  measurements. https://www.pcgamesn.com/alien-isolation/runtime · https://gamrconnect.vgchartz.com/thread/191167/alien-isolation-review-ign-59-10/ ·
  https://www.pcgamer.com/addressing-criticisms-of-alien-isolation
- Hitchcock to Truffaut, the bomb under the table: surprise is fifteen seconds, suspense is fifteen minutes.
  https://nofilmschool.com/alfred-hitchcock-and-francois-truffaut-explain-surprise-vs-suspense ·
  https://www.davidbordwell.net/blog/2013/11/29/hitchcock-lessing-and-the-bomb-under-the-table/
- Carleton, *Fear of the unknown: One fear to rule them all?*, Journal of Anxiety Disorders 2016, and a later study of
  373 people. https://pubmed.ncbi.nlm.nih.gov/27067453/ · https://research.rug.nl/en/publications/a-preliminary-comparison-of-fundamental-fears-related-to-anxiety/
- Co-op horror and laughter: reviews of Lethal Company, and Marak and Markocki on social presence in cooperative horror.
  https://dreadcentral.com/editorials/472467/the-chaos-and-complexity-of-cooperative-horror ·
  https://sg.news.yahoo.com/lethal-companys-co-op-horror-182857583.html
- Thomas Grip (Frictional) on Amnesia's monsters, which come to your hiding place and back off rather than hunt you
  out. https://www.usgamer.net/articles/monster-of-the-week-water-lurker-kaernk-amnesia-the-dark-descent-frictional-games-interview
- Extinction and the partial-reinforcement extinction effect are textbook learning theory, not from a search this
  session.

### What the research adds (N16 to N23)

- **N16. Fear and enjoyment are an inverted U.** At the haunted house, enjoyment rose with fear up to about 6 on a 0 to
  9 scale and fell after it; enjoyment went with small, quick rises and falls of the heart rate, fear with large,
  lasting ones (Andersen 2020). The aim is not as much fear as possible, but many rises and falls near the top.
- **N17. Dread is not filler.** Long, sustained fear raised activity in the senses, and the sudden scare runs on a
  different system in the brain; the dread before a scare made people's responses to it more alike (Hudson 2020). The
  long Build is what makes the hit land.
- **N18. What players say scared them is being hunted and helpless, and that they were the ones doing it.**
  Interactivity was the cause named most; then feeling vulnerable, helpless, hunted, overwhelmed (Lynch and Martins
  2015).
- **N19. Frightened players cut the sound.** Taking headphones off, looking away and closing your eyes are ordinary
  ways of coping (Lin 2017). A player with the sound down is not rare, and a phone's own speaker has no bass and no
  front and back at all (that last is how speakers work, not a study).
- **N20. Repetition is what kills horror games.** Alien: Isolation is the most praised horror AI there is, and the
  complaint about it is that it stops being frightening: the same thing, too often, without changing. Its own fix,
  where it had one, was to unlock new behaviours as the game went on (N2). Blink and the Angels say the same (N10).
- **N21. Suspense needs a warning; without one you only get surprise.** Hitchcock's bomb: the audience who knows the
  bomb is under the table has fifteen minutes of suspense; the one who does not has fifteen seconds of surprise. The
  Build signs are the bomb under the table.
- **N22. The unknown may be the fear under all the others** (Carleton 2016; in the later study it predicted anxiety more
  than the fear of death or pain). Every explanation the game gives costs fear.
- **N23. A warning that never leads to anything stops working; one that leads to something only sometimes keeps
  working far longer.** That is extinction, and the partial-reinforcement extinction effect. A sign that always means
  the same thing is a clock in disguise, and once the thing behind it is used up, the sign is empty.
- **And in a group, the laugh is part of it.** Co-op horror's players laugh and scream at once, "depending on whether
  you're the punchline" (Lethal Company's reviews), and they fear for each other (Marak, N7). The laugh afterwards is
  not a failure of the fear; it comes from it.

### What could be better (P1 to P11, proposals)

**P1. There is no number for how often.** The plan says when a haunting *may* start, but not how often one *should*.
Today one of the red one, the wisp and the Borrowed comes every 20 to 40 minutes. With the director, a player alone on
haunted ground could be in Quiet for 2 to 4 minutes, in Build for one, and then start: a haunting every five minutes,
now shared among five haunts instead of three. That would be the Alien: Isolation problem (N20), and it would push
players off the top of the U (N16). *Proposal:* choose a target, say one private haunting every 12 to 18 minutes for a
player who is alone on haunted ground, and set the chance per second so the bot walk measures that, rather than
setting it by feel. Ric's 2 to 4 minute Quiet stays as it is; it is the floor, not the average.

**P2. A group would lose what it has today.** The slow clock does not ask whether you are alone (`tickUneasy` in
`rules/mobs.js` never looks); the plan's "no one within about 15 m" rule would mean five friends who keep together
never get the red one, the wisp or the Borrowed again. *Proposal:* company makes a start rarer, not impossible: the
chance shrinks with each friend near, as Lethal Company's insanity rises more slowly in a group, so somebody who
wanders off is still the likeliest. Or keep the 15 m rule only for the two new ones, and let the three old ones keep
coming as they do today.

**P3. Three of the endings put your light out.** The Borrowed's "I got you" blinds you for 1.3 s (built), the Court's
end kills your light, and the third man's end blows the candle out. Players would learn that the dark means it is
over, and the dark would turn into relief, against N6. *Proposal:* keep it for the Court, whose whole mechanic is your
beam, and change the third man's: the candle stays lit, the prints stand toes to your toes, then the next print is
*behind* you, facing your back, and there is nothing else. The light never helps you and never ends it.

**P4. A silent twin for every sign.** Build is all sound, and a player with the sound down (N19), or on a phone's
speaker, hears none of it, so every haunting starts on them as a surprise with no suspense (N21). *Proposal:* a sign
becomes a rules event ("a shovel, about there"), and the page shows it as a sound when the sound is on and as a small
picture when it is off: grit trickling out of the wall where the digging is (the plaque's `dust` already draws this),
a few coins on the floor where the cup was, one slumped head lifted a little. The rules decide that a sign happens and
where; only the page decides how, so the world and the multiplayer fingerprint do not change.

**P5. Not every sign leads somewhere, from the start** (N23). If the far shovel always means the third man is coming,
players will learn it, and after his two endings it means nothing. The plan says the sign alone is "worse" after that;
learning theory says it is worse once or twice and then empty. *Proposal:* about half of all Build signs come to
nothing, from the first one; a sign may also lead to a different haunt (a shovel heard, and it is the Borrowed who
comes); and once both endings are used, the signs come more rarely, not as often.

**P6. The second visit is not the first** (N20). Twice a game through the same six steps gets learned the first time.
*Proposal:* each visit draws its changes from a short list, never the same twice. The third man: the digging starts in
front of you, not beside you; the prints are already there when you light the candle; the scrape behind you comes
early instead of last. The Court: one is already standing when you come in; the cup says nothing at all; the crutch
falls before you have turned round.

**P7. The third man leaves nothing.** The Borrowed leaves his note and the Court a coin, but the third man's "something
stays" is prints that are gone, which is an absence you cannot show to anyone. *Proposal:* a handful of wet earth in
your pack, an ordinary thing that does nothing, like the coin. He digs; it is his.

**P8. Friends see what it did, never what did it.** In a group the frightening moment is being alone (N7), but the
moment after is shared: your friends see your light die and your health go with nothing there, and fear for you, and
laugh afterwards (the laugh, above). Most of this is already true, because the light and the blow are in the rules.
*Proposal:* write it down as a rule so nobody hides it later: **the cause of a private haunting is private; what it
does to you is public.** The coin and the earth are real things a friend can see in your pack.

**P9. Looking back.** The plan makes a player who keeps looking back get a haunting a little sooner, because they are
ready for it. But a player who keeps looking back is already high up the U (N16), and more pushes them over the top.
Ric's "no mercy" is about a bad *run* (hurt, low light), and stays; this is about an already frightened *person*.
*Proposal:* looking back brings more Build signs (cheap, and they feed the fear the player already has), and no longer
brings the start sooner.

**P10. "Twice a game" needs a meaning.** If the director sends a visit away before its ending (the "Sent away" state),
does that use one of the two? *Proposal:* only an ending counts; a visit that was sent away does not, so a player who
keeps moving off his ground can still meet his ending later.

**P11. Measure it before tuning it.** The haunted-house study measured fear (N16); this game cannot, but it can count.
*Proposal:* (a) the bot walk in build step 1 reports, for one player alone and for five together: the average minutes
between hauntings, the share of time in each state, and how many signs led to nothing; (b) for real games, a dev-only
record kept by the page (never in the rules, never saved, never in the fingerprint) of each player's director over the
game, so Ric can see afterwards where it went quiet too long or piled up; (c) after a test game, two questions for
whoever played: what was the most frightening moment, and did anything happen so often it stopped being frightening?

### Checked and left as they are

- **The long Build** is right (N17, N21): it is what makes the hit land, and it is where the game should spend most of
  its time.
- **No close-ups and nothing explained** (N22): neither monster says who it is in the game; their history stays in
  this file.
- **No mercy** (Ric) fits N18: being hunted while hurt and in the dark is what players name as fear. P9 is the only
  place it touches, and it leaves Ric's rule alone.
- **The statue rule on your own light only** (N10) stays: it is the one thing in the plan that is most frightening
  alone, which is the point of a private haunting.

## Third pass: backed by studies, shared or alone, tuned for fear (2026-12-06)

Ric took all eleven changes, with four conditions: "they need to be surley backed up by good studdies and good sound
which will need to be generated i think some stuff being a group thing is important and some being solo is important
and the director needs to be highly tuned for fear." Then "now you can do research btw", once the network let the
paper sites through. **Where this pass differs from anything above, this pass is the newer.** Nothing here is built.

Every number below is marked as one of two kinds. *From a study* means the study measured it. *Chosen* means it is a
starting value for the game, picked from what the studies show, to be set by measuring the game (P11), never by feel.

### What was read this time

**In full:** Valve's own slides on Left 4 Dead's director (Booth 2009); Tommy Thompson's two Alien: Isolation articles;
Andersen et al. 2020 (the haunted house); de Berker et al. 2016 (uncertainty and stress); Rankin et al. 2009 (the
rules of habituation). **Abstracts** (Europe PMC): Arnal 2015, Kumar 2012, Berns 2006, Boothby 2014, Coan 2006,
Grillon 1997, Götz and Janik 2011, Grady 2016, Laing and Harrison 2021, Olsson 2007. **Only summaries:** the surveys of
muted play, the Japanese paper on deaf players and horror, Lin 2017, and the third man factor (an anecdote from
explorers, not a study).

- Booth, *The AI Systems of Left 4 Dead*, Valve 2009. https://cdn.fastly.steamstatic.com/apps/valve/2009/ai_systems_of_l4d_mike_booth.pdf
- Thompson, *The Perfect Organism* and *Revisiting the AI of Alien: Isolation*. https://www.gamedeveloper.com/design/the-perfect-organism-the-ai-of-alien-isolation ·
  https://www.gamedeveloper.com/design/revisiting-the-ai-of-alien-isolation
- de Berker, Rutledge, Mathys, Marshall, Cross, Dolan and Bestmann, *Computations of uncertainty mediate acute stress
  responses in humans*, Nature Communications 2016 (45 people). https://pmc.ncbi.nlm.nih.gov/articles/PMC4820542 ·
  https://www.ucl.ac.uk/news/2016/mar/uncertainty-can-cause-more-stress-inevitable-pain
- Berns et al., *Neurobiological substrates of dread*, Science 2006 (32 people). https://pubmed.ncbi.nlm.nih.gov/16675703/
- Rankin et al., *Habituation revisited*, Neurobiology of Learning and Memory 2009, updating Thompson and Spencer 1966.
  https://pmc.ncbi.nlm.nih.gov/articles/PMC2754195
- Grady et al., *Effect of continuous and partial reinforcement on the acquisition and extinction of human conditioned
  fear*, Behavioral Neuroscience 2016. https://pubmed.ncbi.nlm.nih.gov/26692449/
- Laing and Harrison, *Safety learning and the Pavlovian conditioned inhibition of fear in humans*, Neuroscience and
  Biobehavioral Reviews 2021. https://pubmed.ncbi.nlm.nih.gov/34023357/
- Coan, Schaefer and Davidson, *Lending a hand*, Psychological Science 2006 (16 people). https://pubmed.ncbi.nlm.nih.gov/17201784/
- Boothby, Clark and Bargh, *Shared experiences are amplified*, Psychological Science 2014. https://pubmed.ncbi.nlm.nih.gov/25274583/
- Olsson, Nearing and Phelps, *Learning fears by observing others*, Social Cognitive and Affective Neuroscience 2007.
  https://pubmed.ncbi.nlm.nih.gov/18985115/
- Arnal, Flinker, Kleinschmidt, Giraud and Poeppel, *Human screams occupy a privileged niche in the communication
  soundscape*, Current Biology 2015. https://pubmed.ncbi.nlm.nih.gov/26190070/
- Grillon et al. 1997, *Darkness facilitates the acoustic startle reflex in humans* (two studies of 25). https://pubmed.ncbi.nlm.nih.gov/9285081/
- Deaf and hard-of-hearing players in horror: a proposal paper, IPSJ DICOMO 2022 (summary only), and a Wichita State
  student study of visual cues in a shooter. https://ipsj.ixsq.nii.ac.jp/record/219632/files/IPSJ-DICOMO2022058.pdf ·
  https://soar.wichita.edu/entities/publication/11939f28-9839-4d34-902b-950c5afedbaf
- How many play muted: surveys disagree, from about a quarter of phone players (Appington, about 2013) to over 90%
  (TapResearch). https://destructoid.com/73-of-mobile-gamers-play-with-the-volume-on ·
  https://blog.tapresearch.com/how-sound-preferences-impact-player-engagement
- The third man factor (Shackleton, Worsley and Crean each sensed one more companion on the South Georgia crossing).
  https://en.wikipedia.org/wiki/Third_man_factor

### Corrections, now the sources are read

- **N1 is confirmed by Valve itself.** The slides say: "Estimate the 'emotional intensity' of each Survivor", "Track the
  max intensity of all 4 Survivors", "If intensity is too high, remove major threats for awhile". Intensity rises "when
  injured by the Infected, proportional to damage taken", when knocked down, and when something dies near you (more the
  nearer); it decays toward zero, but **not** while something is still engaging you. Relax lasts 30 to 45 s "or until
  Survivors have traveled far enough toward the next safe room".
- **N2, the alien learns, or seems to.** Thompson: behaviours such as searching lockers and crawling into smaller vents
  were "only activated after the player has repeatedly escaped its clutches using these methods several times, thus
  providing the illusion that the creature is learning." The menace gauge rises "at different rates depending on
  whether the creature is nearby and whether the player can hear it moving or actually see it". This is the source
  for P6.
- **N16, the sweet spot was found in groups.** Andersen's 110 visitors (92 analysed, aged 12 to 57) went through the
  haunted house in groups of three to six, as ordinary visitors do. The paper reports the inverted U as "an optimal fear
  level—a sweet spot"; the "about 6 of 9" figure is the BPS summary's reading, not a number from the abstract.

### New findings (N24 to N31)

- **N24. Not knowing is worse than knowing it will hurt** (de Berker 2016, read in full). 45 people turned over rocks
  that might hide a snake, and a snake meant a shock. Their stress, their pupils and their sweat all followed
  *irreducible uncertainty*, which the paper says "is highest when [the chances] are both equal to 0.5, that is, the
  sequence of outcomes is totally unpredictable." The lead author: "it's much worse not knowing you are going to get a
  shock than knowing you definitely will or won't". So a sign that leads to something **half** the time is the most
  stressful sign there is. This is the strongest single source for P5.
- **N25. The wait itself hurts, and grows** (Berns 2006). 27 of 32 people chose to get a shock sooner rather than wait,
  and some took a stronger shock to avoid waiting; dread rose through the wait. The Build is where the fear is earned.
  And some people dread far more than others, which is the inverted U again (N16, P9).
- **N26. How people get used to things** (Thompson and Spencer 1966, revised by Rankin 2009, read in full). "More
  frequent stimulation results in more rapid and/or more pronounced response decrement"; a response comes back when the
  thing is withheld (spontaneous recovery); "if repeated series of habituation training and spontaneous recovery are
  given, habituation becomes successively more rapid"; "the less intense the stimulus, the more rapid" the getting used
  to it, and an intense one may not wear off at all; something different restores the response. So: space a monster's
  visits out (P1), make each visit different (P6), keep the hits rare and strong (N14), and make the quiet signs vary
  most, because they wear off fastest.
- **N27. Half-and-half pairing has mixed evidence, and its order matters** (Grady 2016). Pairing a cue with a shock only
  part of the time *weakened* the fear it taught; partial pairing **followed by** reliable pairing taught a strong fear
  that lasted after the pairing stopped, while reliable pairing alone faded quickly. So the honest reading for the game:
  signs that lead to something only sometimes, and an ending that is always announced.
- **N28. A sign of safety switches fear off** (Laing and Harrison 2021, a review): a cue that comes to mean "no threat"
  holds fear down. Human studies are few, but the idea is old and sound. If the dark always means a haunting is over,
  the dark becomes that cue (P3). The same goes for Quiet: nothing reliable may mark it.
- **N29. Company does two things, and watching teaches.** Holding a hand under threat of shock damped the brain's
  threat response, a stranger's hand less than a husband's (Coan 2006, 16 women). But attending to the same thing at
  the same moment as somebody else, without a word, made the experience *stronger*, pleasant or unpleasant (Boothby
  2014). And watching somebody else go through something bad, knowing it waits for you, teaches the fear as firsthand
  experience does (Olsson 2007). So company makes it less likely to be on *you*, a shared sign is louder for being
  shared, and a friend seen being hurt by nothing teaches everybody to fear that place.
- **N30. Screams are rough** (Arnal 2015). Screams sit in their own band of fast loudness changes, about 30 to 150 per
  second, which the ear hears as roughness and which speech avoids; roughness makes a sound easier to notice and reaches
  the brain's danger centres; artificial alarms use it too. The Court's begging at your ear should be rough.
- **N31. Without sound, horror is easier and less frightening** (IPSJ 2022, a proposal paper, summary only), and visual
  stand-ins for sounds neither helped nor hurt hearing players in a shooter (a student study). How many people play
  with the sound down is not known: surveys run from about a quarter to over nine in ten on phones. The evidence is
  thin, but the cost of P4 is low and its failure (a muted player who only ever gets surprises) is certain.

### How well each change is backed

| Change | Backed by | How strong |
|---|---|---|
| P1 how often | N26 (frequent stimulation wears off faster, and faster each round), N20 (Alien's reviews), N16 | Strong that less often is better; the number itself is chosen and measured |
| P2 groups keep their hauntings | N29 (company damps threat, does not remove it), N3 (Lethal Company, Phasmophobia) | Moderate |
| P3 not every ending in the dark | N28, N6 | Moderate: sound theory, few human studies |
| P4 silent twins | N31, N21 | Weak to moderate; cheap, and the failure without it is certain |
| P5 half the signs lead nowhere | N24 (read in full), N5, N27 | Strong |
| P6 each visit different | N26, N2 (Alien's unlocking) | Strong |
| P7 the third man leaves earth | N11 (peak-end), the Borrowed's note | Weak: a design choice, not studied |
| P8 effects are public | N29, N7 | Moderate |
| P9 looking back brings signs, not starts | N16, N25 | Moderate |
| P10 only an ending counts | none needed: a rule | — |
| P11 measure it | Andersen's method (N16), Valve's intensity | Method |

### What is shared, and what is yours alone

Ric: "some stuff being a group thing is important and some being solo is important." The studies split it cleanly
(N29, N3, N7): **the waiting is shared, the haunting is yours, and what it does to you is shared again.**

1. **Shared: the signs.** On a monster's ground, the far shovel, the begging, the tin cup are heard by everybody near
   enough to hear them, by the ordinary rules of distance. Five people hearing the same shovel at the same moment is
   Boothby's shared attention: it is louder for being shared, and "did you hear that?" is the best line in a co-op
   horror game. The silent twins (P4) are shown to everybody near, too.
2. **Alone: the haunting.** When something starts, it starts on one player only, and only they see and hear what is on
   them. Who it chooses: the one the director's chance fires for, which favours whoever is furthest from the others
   (P2, Phasmophobia's Banshee). So the group hears a sign together, and one of them, later, finds out it was for them.
3. **Shared again: what it did.** A friend sees your light die, sees you take the Court's blow from nothing, sees the
   coin or the earth in your pack (P8). The cause stays yours. This is Olsson's watching-teaches-fear, and the laugh
   afterwards.
4. **Two things that only happen to a group**, one for each monster. Each needs two or more living players within
   about 15 m of each other on that monster's ground, happens at most once a game per server, and goes through every
   present player's director: it may start only while all of them are in Build, and afterwards all of them go to Quiet.
   - **One set too many** (the third man, floor 2). While two or more of you walk together and somebody holds the red
     candle lit, everybody near the candle sees one more set of fresh green prints among yours than there are of you.
     They keep a beat behind the group (the sensed presence's delay), stop a beat after you stop, and after a while
     go on ahead alone towards the way down and fade. Nothing else happens; nobody is hurt. It is named for what it
     is: Shackleton, Worsley and Crean each felt one more walking with them, and none said so until afterwards. Count
     them yourselves.
   - **The lookout** (the Court, floor 3). With the group together, the Court obeys **anybody's** light, not only yours:
     the Coil-Head rule (N10). One of you has to keep a beam on them while the others pass, and the moment no beam is
     on them, they move. Alone, only your own light counts, as written above. The group version is a job to share;
     the alone version is helplessness. If they close on the group, it ends as the alone one does, on whichever of you
     is nearest them: the others see that light die and that friend hit.
5. **A group that never splits** still hears the signs, still gets the two group events, and still gets a private
   haunting now and then, more rarely (P2). Somebody who wanders off is the likeliest of all.

### The director, tuned for fear

Ric: "the director needs to be highly tuned for fear." Fear, here, means the top of the inverted U (N16): as much
dread as possible in the waiting (N17, N25), hits that land because they were waited for (N21), and never so much at
once that it tips into numbness or giving up. These are the numbers to start from. Each says whether a study gave it.

**Intensity, every second, for each player** (Valve's model, N1):
- rises with the sound's "how hunted" figure (something awake within 30 m a little, something hunting within 40 m a
  lot, the King's `menace`);
- jumps by the share of health lost when hit (*Valve: "proportional to damage taken"*), and by half when `scared()`
  fires or a close-up is shown (*chosen*);
- decays towards zero by half every 20 s (*chosen*), and **does not decay while anything is hunting you** (*Valve*).

**The four states** (above): Quiet 2 to 4 minutes (*Ric*), Build, On you, Sent away. Sent away: when intensity stays
above 0.8 for 24 s while something is on you (*the King's figure, already in the game*), or a visit's own time runs
out.

**When something starts: a chance each second, never a countdown** (N5). The chance is
`base × dark × hurt × company × wait`, and these are its parts:
- `base`: one in 600 per second, so a lone, unhurt player with a light on waits about **ten minutes** in Build on
  average (*chosen*). With Quiet and a visit's length, that is about one haunting every **15 minutes** alone, inside
  P1's 12 to 18.
- `dark` (N6): light off ×2, a candle only ×1.5, a battery under a fifth ×1.3. *Grillon showed the dark makes startle
  larger; the multipliers are chosen.*
- `hurt` (no mercy, Ric): ×(1 + share of health lost), so at most ×2. *Chosen.*
- `company` (P2, N29): ×0.3 for each other living player within 15 m. One friend makes it about three times rarer, two
  about eleven times; never zero. *Chosen.*
- `wait` (N25): ×0.5 for the first three minutes of Build, ×1 after, ×1.5 after fifteen minutes, so it is likely in
  the end and never due. *Chosen.*
- **Cap:** all of these together at most ×3, so the average wait never drops under about three minutes of Build.
  *Chosen*, because N26 says that more often means sooner numb.
- **No start while intensity is over 0.3**: never on top of something still settling (N16). *Chosen.*

**Spacing for each monster** (N26): the same one never twice running (kept from the slow clock), and never on the same
player within 20 minutes of its last visit to them, so a response has time to come back (spontaneous recovery).
*Chosen.*

**Signs during Build** (P5, N24, N27):
- a sign on a monster's ground every 60 to 180 s at random (*chosen*), heard by everybody near (shared, above);
- **every start is announced**: when the chance fires, the start waits until a sign of that monster has played, so
  nothing private begins without its bomb under the table (N21). That is the reliable part of N27;
- **about half of all signs lead to nothing**: false signs are played to keep the share near one in two (N24, the most
  stressful share there is). That is the partial part;
- looking back a lot makes signs up to 1.5 times as frequent, and does not bring a start sooner (P9);
- once a monster's two endings are used, its signs come a third as often, and half of those are followed by a
  *different* haunt (P5).

**Each visit different** (P6, N2, N26): each visit draws one or two changes from its monster's list (the lists in P6),
never the same set twice in a game; and, as the alien learned lockers, a visit can answer what you did last time:
the third man's digging moves to the side you turned to last time; the Court's first standing figure is where you
held your light last time.

**What the tuning is aiming at** (P11's bot walk measures each; adjust the *chosen* numbers until these hold):

| Measure | Target |
|---|---|
| A lone player on haunted ground: average time between starts | 12 to 18 minutes |
| Share of time in Build, alone | at least 60% |
| Share of time with something on you, alone | at most 20% |
| Two starts on one player within 8 minutes | never |
| Five together, an hour on haunted ground | private starts at least four times rarer than alone, but more than none |
| Signs followed by a start | close to half |
| Each start preceded by a sign within 2 minutes | always |

Then real games, with the dev-only record (P11): where each player's director went quiet too long, piled up or never
reached Build. And the two questions afterwards: what was the most frightening moment, and did anything stop being
frightening?

### The sounds

Ric: "good sound which will need to be generated". The prompts are in [AI-SOUND-BRIEF.md](AI-SOUND-BRIEF.md), **batch
I**, written to the studies:

- **Rough and broken, never clean or looped** (N30, and HORROR.md's Blumstein): roughness is what the danger centres
  answer to, and an irregular sound is slower to get used to.
- **The scrape sits at 2,000 to 5,000 Hz** (N13): the most unpleasant band there is.
- **The hits start instantly** (N14): the crutch, the scrape, the blow. Sudden onsets do not wear off.
- **The quiet signs come in three takes each**, played without repeating, because quiet signs wear off fastest (N26).
- **Dry, close, no music, no added room**: the game places every sound itself, and makes "behind you" itself (N15).

They are not made yet. Generating them needs the ElevenLabs server, whose key is in the Keychain on Ric's Mac; this
cloud session has none. Every take is a candidate for the listening room until Ric picks it.

### The plan above, as changed

- The third man's ending (step 6): the candle **stays lit**; the prints stand toes to your toes, then the next print is
  behind you, facing your back, and nothing else happens (P3). There is no breath and no candle going out.
- The third man leaves **a handful of wet earth** in your pack (P7), and a friend can see it there.
- The Court's ending keeps the light dying and the one blow; theirs is the only ending in the dark besides the
  Borrowed's 1.3 s, which is already built (P3).
- A haunting starts only after a sign, by the rules above; half the signs lead nowhere (P5).
- Who sees what: the signs are shared, the haunting is private, the effects are shared (above).
- "Twice a game" counts only endings reached (P10).

## As built (2026-12-06)

Ric: "horror 2 in catacombs needs to be started and completed please". Everything above is built, the third pass
winning where the passes differ. README, "HORROR-2", says how it plays; this says what was measured and what changed
from the plan while building it.

**Measured** with `node test/director.mjs 60 4` (a bot walking the third man's ground with its light on, kept alive;
four games of an hour each, alone and then five together):

| Measure | Target | Measured |
|---|---|---|
| A lone player on haunted ground: average time between starts | 12 to 18 minutes | 16.0 |
| Share of time in Build, alone | at least 60% | 57% |
| Share of time with something on you, alone | at most 20% | 17% |
| Two starts on one player within 8 minutes | never | never |
| Five together: private starts | at least four times rarer, more than none | one every 60 minutes (3.75 times rarer) |
| Signs followed by a start | close to half | 38% |
| Each start preceded by a sign within 2 minutes | always | always |

Build sits a little under 60% because the quiet is Ric's 2 to 4 minutes and the start rate is held to the table: with
a start every 16 minutes, three of them are quiet. The two cannot both move without breaking one of Ric's numbers or the
start rate, so Build is left a few points short and said so here.

**What measuring changed** (each chosen number's comment in `MOBS.director` says what it was):

- `base` one in 600 a second gave a start every 30 minutes; one in 300 now.
- A chosen start was lost one time in two, because a sign could not find a spot in a narrow passage. The sign now takes
  the best place it found, and a start that cannot come (the wisp with nowhere to stand) passes to the next that can.
- On a monster's ground every start now waits for a sign, the old three included (the plan had half): the table says
  "always".
- The wisp stayed on a player nine minutes. The director now sends the wisp and the red one away after 3 minutes
  (`most`), which is its job by the plan ("when one must go"). The Borrowed is never sent away, by the director or by
  intensity: Ric's "only way to get rid of him is wait him out" wins.
- `company` x0.3 a friend gave five together nothing in three hours; x0.6 three times rarer; x0.55 2.5 times; x0.45
  now, 3.75 times (one start an hour against one every 16 minutes alone: within the noise of four games).
- The third man's visit is 2 to 4 minutes and the Court's 2.5 to 4, shorter than first written, for the 20% on-you.
- Never two starts within 8 minutes is a rule now (`gap`), not a hope.

**Not done, and why:** the sound scene's own "how hunted" figure (the threat drone) still reads the monsters as before
rather than the director's intensity; it is a mix, not a decision, and changing it changes every floor's music, so it
waits for a playtest. The two questions after a real game (P11c) are Ric's to ask. The taken sounds are in the game and
any can be swapped from the listening room.

**Two sessions, one file** (merged 2026-12-06). This build and the plan for the wisp and the red one were written the
same day in parallel, so "How it would be built" carries a step the build did not take. **The director went in whole,
tuned for fear, not in the four proved steps 1a to 1d**: there was no watch-only stage and no proof that it matched the
old slow clock at the old timing; its numbers were measured as in the table above instead. **1d is not done**: the
scare clock (`p.scare`, the thing, the buried man, the swallower and the wax man) still keeps its own time, and only
tells the director (`scared()` raises its intensity). **2b, the wisp and the red one remade, is a plan and none of it
is built**: today's red one still hides what he takes in boxes and today's wisp still leads somewhere, and the hand,
the face and batch J's sounds wait for the mockup and Ric's yes ("Made well", below).

## The wisp and the red one, made frightening (2026-12-06)

Ric: "the wisp and the red one need modified to actually be scary so add that into horror 2 if they are going to be
used. they need actuall stuff backing why they are scary adn how. and sounds built for them". Earlier the same day he
called the red one "annoying" and the wisp "may be scary. But very weak" (CAST-AND-FEAR.md). Both come from the
director (from build step 1b), so if they stay in the game they have to clear the same bar as the Borrowed. **This is a
plan, nothing is built, and whether they stay at all is Ric's call.** Every choice below says what backs it.

### Why they do not frighten now

- **The wisp is a treasure hunt.** Two times in five it leads to something good. That is the Finnish will-o'-the-wisp,
  which points to treasure; the frightening one, in most of Europe, leads travellers off the safe way at night (N37).
  A lure that pays turns dread into curiosity. And all its fear is in one moment, the turn, after two minutes of
  following a dot of light that does not look like anything.
- **The red one is a nuisance.** Its whole threat is known: it takes your things, and you have to search 30 m to get
  them back. A known threat is not creepy (N32); losing a battery is a cost, not a fear; and a thing you can see often,
  as "a red something", and can chase but never catch, is a chore. It also holds things out and puts them down, which
  reads as sweet or funny.

### What the research says (N32 to N38)

Read through abstracts and summaries this time, not in full, except where it says so.

- **N32. Creepiness is not knowing whether there is a threat** (McAndrew and Koehnke 2016, 1,341 people online,
  exploratory): "anxiety aroused by the ambiguity of whether there is something to fear or not and/or by the ambiguity
  of the precise nature of the threat"; unpredictable and unusual behaviour were what people named. A creature whose
  purpose you know, even a bad one, is less creepy than one whose purpose you cannot read. https://scottbarrykaufman.com/wp-content/uploads/2016/04/McAndrew-Koehnke-2016.pdf
- **N33. The space round your body is guarded** (Sambo and Iannetti, Journal of Neuroscience 2013, and the same
  group's later work on the hand-blink reflex, from summaries): the defensive space round the face has a sharp edge 20
  to 40 cm out (15 people), is larger in more anxious people, is turned up when people expect a threat, and the defence
  grows as a threat comes *towards* you, not as it goes away. Something that reaches into the pack on your back is
  inside that space. https://openaccess.city.ac.uk/id/eprint/4567/
- **N34. A presence copies you** (Arzy, Seeck, Ortigue, Spinelli and Blanke, Nature 2006; one patient): stimulating one
  spot of the brain made a "shadow person" behind her that took up her own posture, sitting when she sat. Copying is
  the core of a presence, the same way the Borrowed's beat-late steps are. https://pubmed.ncbi.nlm.nih.gov/16988702/
- **N35. The double** (Brugger 2006, a review of fourteen cases of heautoscopy; Freud 1919, after Rank 1914): meeting
  your double, which may copy you or act on its own, is among the most distressing things the brain can produce (in
  epilepsy it has been tied to suicide risk); Freud, after Rank, calls the double "the uncanny harbinger of death", and
  the uncanny "that form of terror that leads back to something long known to us, once very familiar".
  https://infoscience.epfl.ch/record/154879 · https://www.gutenberg.org/ebooks/34222
- **N36. What is wrong in a face is what makes it eerie** (Seyama and Nagayama 2007, and MacDorman's follow-ups; the
  replications are mixed): realism alone did not make faces unpleasant; realism with something wrong, the eyes above
  all, did. The wisp's double already has a hole where its face should be (close-up 27), which is that finding at its
  strongest. https://pmc.ncbi.nlm.nih.gov/articles/PMC4264966
- **N37. The will-o'-the-wisp leads people off the safe way** (folklore, across Europe, as ghosts, fairies or the
  souls of the unbaptised; only in Finland does it lead to treasure). https://en.wikipedia.org/wiki/Will-o%27-the-wisp
- **N38. A child's sound where no child should be is film practice, not a finding.** Children singing in a frightening
  scene is an old technique (PBS on The Exorcist and after), and Lethal Company's Ghost Girl giggles; no experiment
  testing it was found. So the red one's giggle is marked a design choice. https://www.pbs.org/video/how-the-exorcist-changed-the-sound-of-horror-vyetzk

And two from before: company means safety (N29), and the dark must not mean it is over (P3, N28).

### The wisp, remade: a friend's light

**The idea.** In a game of five, a flashlight at the far end of a gallery is a friend: that is what everybody walks
towards, because company is safety (N29). The wisp is a friend's light that is not a friend. It is drawn exactly as a
player's beam is, at a distance where the game shows no name (names show only on a player your own light reaches), and
it moves like a person walking, the beam swinging a little with each step. Alone in a server, it is still a person's
light where there is no person. It never pays: there is nothing at the end of it (N37).

**What happens, in order**

1. **Sign, shared: a flashlight clicks on** somewhere ahead in the dark, heard by everybody near (third pass: the signs
   are shared). Somebody's light just came on. Whose? (N32: is there anything to fear?)
2. **The light.** Only you see it: a beam at the edge of what you can see, pointing away from you, walking. Its
   footsteps are **your own**, on your own ground's sound, **in step with you, at the same instant**: when you stop, it
   stops; when you walk, it walks (N34, a presence that copies you; deliberately not the Borrowed's beat-late steps, so
   the two are never mistaken for each other). Ask the others and nobody else sees a light; the old tell stays.
3. **It leads away.** Round bends, always further from your friends (kept from today), into long quiet ways and dead
   ends. It is never a way to anything good. Following it is the cost: alone and far off, you are also the likeliest
   player for whatever the director sends next (P2), which is true, not a trick.
4. **It turns its light on you.** Once, while you follow, the far beam swings round onto you and holds: you have been
   seen. Then it goes out. Its footsteps, your footsteps, start **coming towards you**, still in step with yours, even
   when you walk away (N33: the defence grows as a threat comes *towards* you). Stop following now and it gives up in a
   minute, its steps walking off, as today.
5. **The turn, the end (N11).** Round one more corner it stands with its back to you, in your own clothes, your pack,
   your cap (the double: N35; the game already draws it in your clothes). It turns: no face (N36). It raises its light
   into your eyes, and the screen goes **white**, not dark (P3), for a moment. When the white goes, it has gone, and so
   have its steps. You are a long way from anybody.
6. **What stays:** on the floor in front of you, your own footprints, going away from you, where you have not walked
   (N8, the eerie: a presence where there was none). Footprints are real for everybody, so a friend who comes can see
   them, and follow them, and find nothing at the end (P8, shared effects).

**Its rules.** It never hurts you. Only you see the light and hear its steps; the click is shared. The white is the one
sudden hit (N14). Ends on you twice a game at most, like the two new ones; after that only the click. The cross keeps
it off, as today.

### The red one, remade: something in your pack

**The idea.** The fear is not losing things; it is that something was close enough to open the pack on your back
(N33), and that you cannot tell what it wants (N32). So it takes nothing you need, it is almost never seen, and it
comes when your attention is somewhere else.

**What happens, in order**

1. **Sign, shared: small bare feet**, a quick patter somewhere behind, in the gaps between your own steps, heard by
   everybody near; sometimes a child's giggle far off, cut short (N38, a design choice).
2. **It comes when you are busy.** Only while you are reading a paper, looking at the map, searching something or
   working a puzzle: the moments when a player's eyes are off the world, which go on in the world all the same.
   Behind you, **your own pack is unzipped, slowly**: the game's own zip, the sound you know best, made strange
   (N35, Freud: the familiar made strange), centred and dull, which is how "behind you" sounds (N15).
3. **Turn your light round: nothing.** Tiny bare red prints in a ring round where you stood: it walked round you while
   you read. They go off into the dark. At most a red smear at the very edge of your beam, gone as you look.
   **Or open your pack** (Ric, 2026-12-06: "what if when you open your pack for the red one you see his hand ot rail or
   something move really fast out of your pack"). Hearing your own pack unzipped, the first thing a player does is
   open it to look. If he is still in it, then as the pack opens on the screen, **his small red hand whips out of the
   pack, over its far lip, and is gone**, in about a fifth of a second, with a quick rasp of canvas. So fast you are
   not sure what you saw. **The hand, not the tail** (Ric, 2026-12-06: "make sure the hand needs to have very good
   polish and look like it belings there"). Why it works:
   - **The player brought it on themselves** ("show it when the player chose to look", above): the zip asks a question
     and opening the pack answers it, a moment too late.
   - **It breaks a safe place.** The pack screen is where a player stops watching the world, the one place nothing has
     ever happened to them; HORROR.md's lesson is to let a place be trusted and then break it. After this, opening the
     pack is never quite safe again for the rest of the game, without anything more having to happen.
   - **A part, not the whole** (N22, F4: keep it vague): a hand is enough for the mind to fill in the rest, and it is
     the part that was touching your things. A hand is also the most human part of him, which is what makes it worse:
     it is a child's size and nearly a child's shape, and it is red (N36: what is wrong is what makes it eerie).
   - **The one sudden hit** of this step (N14), and it lands on the body's guarded space: your own pack, on your back
     (N33).
   - **It works with the sound off** (P4): a muted player sees what a listening player heard.
   It is drawn only by the page, from what the rules already know (that he is at your pack, and until when), so it
   changes nothing in the world and nothing in the multiplayer sync. It shows once a visit at most, and only if you
   open the pack while he is there. How it must look is in "Made well", below.
4. **What it took, and what it left.** It takes one small thing you are not using, never a light, a battery, a match,
   a weapon, a crown piece or a paper, and it does not hide it in a box: it sets it down in the middle of the way
   ahead of you, neatly, where your light will find it, with its tiny prints facing it. And something has been put
   *into* your pack: a child's milk tooth, an ordinary thing that does nothing (the coin's and the earth's kind). Did
   it take, or give? (N32.) Nothing to search for, so nothing to be annoyed by.
5. **The second time, the end (N11).** You are busy again, and the zip goes again, and this time it does not stop:
   small hands **inside** your pack, rummaging, right behind you, and quick shallow breathing at the height of your
   waist. Then one of two things, whichever the player does:
   - **Turn**, and your light catches him, the first and only time in the world: something small and red, crouched at
     your feet, its face turned up to you, smiling. It bolts at four times your speed (kept) with a patter of bare feet,
     and is gone.
   - **Or open your pack** (Ric, 2026-12-06: "even maybe at somepoint seeing his face move quickly behind your
     backpack. his face should be creepy and smiling"). This time it is not a hand. As the pack opens, **his face slides
     past behind it**, from one side to the other in about a third of a second, low, only the top of the head, the
     yellow eyes and the smile showing over the pack's far edge, the eyes on you the whole way across. Then the patter
     of bare feet running off. Visit one showed a part; visit two shows the face. That is the order on purpose: hold
     back what he is, and show it once, at the end, on the peak (N11, N22).
   The tooth is in your pack. Then Quiet.

   **The smile.** Wide, closed at first and then open, too many small teeth, and **one gap where a milk tooth is
   missing**, the one in your pack (so a player who looks closely learns whose tooth it was, and nobody is told). The
   eyes do not smile with the mouth: wide open, round, unblinking, the yellow catching your light. A friendly face with
   the eyes wrong is the uncanny at its plainest (N36: what is wrong in a face, the eyes above all), and a smile leaves
   you not knowing what he wants (N32). It is a design choice built on those two, not a tested one.

**Its rules.** It never hurts you and cannot be caught or hit (kept). It is real for everybody (kept), so a friend
watching you read may see a small red thing at your back, if they are quick (P8). The holding-out and putting-down,
and the hiding in boxes, go. Ends twice a game, like the others. It comes only from the director, on its ground of
floors 2 to 4, as today.

### Made well: the bar for how they look and sound

Ric (2026-12-06): "make sure the hand needs to have very good polish and look like it belings there … his face should
be creepy and smiling all polished and looks very good and very creepy", and the same for the rest of the wisp and the
red one. A scare that looks cheap is not a scare: a player who sees a clumsy drawing laughs, and the laugh is the end of
it. That is a judgement, not a finding, and no study is claimed for it. So every part of these two that is seen or heard has to meet this bar before it goes into a game.

**It belongs to the game's own pictures.**
- **The hand and the face are drawn in the pack's pixels**, on the pack's own grid (`pics.bag` in `draw/papers.js` is
  190 by 150 pixels, shown with `image-rendering: pixelated`), never smooth vector art and never a different pixel size
  laid over it. Same rule the crown follows ("keep it in the game's pixels").
- **His colours are the mockup's**, the reds of `characters.html` (n 37: red all over, big ears, horn stubs, yellow
  eyes), shaded with the pack's dark-to-light steps, so he looks made by the same hand as the pack he is in.
- **He is lit like the pack is lit.** The pack's dark falls on him: in a dim light he is mostly shadow, and what shows
  is what light would catch first, the yellow of the eyes, the wet of the teeth, the knuckles on the lip. With your
  light off (the pack's `unlit` look) only the eyes show. Nothing about him glows.
- **The pack is drawn over him where he is behind it** and under him where he is in it: his fingers go over the lip,
  the face goes behind the far edge, so he is in the pack's space, not pasted on top of it.

**It moves like a living thing.**
- **Animated frame by frame, at the game's pixel size, drawn once ahead of time** like the close-ups (`draw/closeup.js`
  plays sheets made by `make-closeups.mjs`), so a slow phone shows it as smoothly as a fast computer and it never
  waits for a frame to be drawn.
- **The hand**: about six frames over a fifth of a second. Fingers splayed on something in the pack, a snatch that
  closes them, the wrist pulling up and over the far lip with the canvas dragged a pixel by it, the last fingertips
  catching on the lip for one frame and slipping off. Fast out, never fast in: it is leaving, you did not see it come.
  Fingers a little too long for a child's, thin, with dark nails.
- **The face**: about ten frames over a third of a second, the head moving on a curve (lower at the ends, as if he is
  crouching and running), the eyes fixed on the player while the head moves, so they turn in their sockets. The mouth
  opens in the middle of the pass. The last frame is the empty edge of the pack.
- **The flap and the things in the pack answer him**: they shift a pixel as the hand leaves and are still afterwards.
  What he touched is what moved.

**It is timed with its sound.** The hand's rasp and the face's patter start on the first frame of the picture, not
after it (N14: an instant onset), and are cut with the picture, not left ringing.

**It obeys the close-up setting.** Full plays it; Still picture holds the one frame that shows the most (the hand on
the lip; the face in the middle with the mouth open); Off shows nothing but the sound still plays. A device that asks
for less motion starts on Still, as with the close-ups.

**Everything else in these two, to the same bar:**
- The wisp's beam is **drawn by the same code as a player's beam**, or it gives itself away. Its walk sways the beam
  the way a real player's does.
- The double is **`paint.faceless` in your own clothes, pack and cap**, already the game's; where its face should be is
  dark, and its own light is what turns the screen white.
- The footprints, the wisp's and the red one's, are **the game's own footprint marks**, the size of the feet that made
  them, fading as other prints fade.
- **Every sound is chosen by Ric in the listening room**, from batch J's takes, levelled with the game's own sounds,
  before it is wired.

**How it gets made, and checked.** First a mockup page, `docs/mockups/catacombs/red-one.html`, that plays the hand and
the face over the real pack picture, at the three screen shapes, lit and dim and unlit, at full speed and slowed down,
with Still and Off. Ric looks at it and says yes or what is wrong, as the close-ups were made. Only then is it baked
into sheets and built. The wisp's turn and white get the same mockup treatment.

### How well this is backed

| Choice | Backed by | How strong |
|---|---|---|
| The wisp as a friend's light | N29 (company is safety), N32 (is it a threat?) | Moderate: reasoned from two findings, not tested as such |
| Steps in step with yours | N34 (one patient), the sensed-presence work in HORROR.md | Moderate |
| Steps coming towards you | N33 | Moderate to strong for the defence; its use here is reasoned |
| The double with no face | N35, N36 | Moderate: strong idea, mixed replications for faces |
| No reward at the end | N37 (folklore), N26 (a lure that pays is a different feeling) | Reasoned |
| The red one in your pack, behind you | N33, N15 | Moderate |
| Coming when you are busy | N25 (dread is attention to what is coming), N32 | Reasoned |
| Taking nothing you need | Ric ("annoying"), N32 | Ric's own report |
| The hand out of your pack (Ric's idea) | the player chose to look, HORROR.md's broken trusted place, N22, N14, N33, N36, P4 | Moderate: each part is backed, the whole is untested |
| His face passing behind the pack, smiling (Ric's idea) | N11 (end on the peak), N22 (show it once, late), N32, N36 | Moderate for the timing; the smile is a design choice |
| The polish bar | no study; a clumsy picture invites a laugh | Ric's call |
| The giggle | N38 | Weak: practice, not a study |

### Sounds

In [AI-SOUND-BRIEF.md](AI-SOUND-BRIEF.md), **batch J**, written to the same rules as batch I: rough and irregular for
what should frighten (N30), instant onsets for the hits (N14), three takes of every quiet sign (N26), dry and close.
The wisp's footsteps are not generated: they are the player's own footstep sounds on their own ground, played in step,
which is the point. The pack's zip is generated as its own slow take, so it is recognisably *your* pack and not
quite the sound of you opening it.

### Where it goes in the build

After the third man (step 2) and before the Court (step 3): **2b, the wisp and the red one remade**, each behind the
director, each tested as the Borrowed is, each played by Ric before it stays. If Ric decides either should go instead,
the director simply never picks it.

### Built (2026-12-06, the second session)

Ric: "the red one, wisp, and horror 2 all need to be finished ... all of it 100% done". Everything in this section is
built, and so is 1d. README, "HORROR-2", says how they play; `test/director.test.mjs` plays both to their endings and
through a save. What differs from the plan, and why:

- **The hand and the face are Ric's illustrated preview** ([mockup](../../docs/mockups/catacombs/red-one-preview.html),
  [handoff](RED-ONE-HANDOFF.md)), which replaced the first drawn-in-code pass the same day. Ric: "i want the prievew
  and the preview edits put in how they move how they react how they are in there. all of that". So the hand is
  already curled over the rim and the face already peeking when the pack opens, and he goes when your light finds
  him, not on a timer. This changes the plan's "whips out ... in about a fifth of a second" and "slides past in a third
  of a second": Ric's preview wins. The port (`papers.redOne`) keeps the preview's numbers and draw order and takes
  the game's own light (`world.lightOf`, the papers' smoothed beam) in place of its slider and pointer. The rules no
  longer make the face bolt: everything after the pack opens is the page's. Its sounds play when he goes.
- **The wisp's beam** is a light with a heading, drawn by the same code as a fallen or a cataphile's flashlight (`head`
  in `core.js`'s lights), shown only to its player (`only`).
- **The red one's second visit has no breathing**: ElevenLabs refused the prompt (a child breathing) on moderation.
- **`MOBS.wisp.follow` is 90 s, not 120**, so the whole of the wisp fits inside the director's `most` (3 minutes).
- **1d is done the plain way**: the scare clock keeps its timing (proved by the old tests, unchanged), and answers to
  the director in two places: none of the four comes while a private haunting is on you, and when one of them goes the
  director goes quiet. The threat drone now also reads the director's intensity, capped at the low layer.
- `test/director.mjs` was not run again: none of its numbers moved (the wisp and the red one keep their place in the
  draw; off a monster's ground they now wait a few seconds for their own sign, which the table's "a sign before every
  start" only makes truer).
