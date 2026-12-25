/* Sound note, 2026-12-01: the historical "sound, left out" notes below describe
   the initial creature-only batches. Current playback is in sound-scene.js,
   reading this state without modifying the rules or multiplayer fingerprints.
   Sound-only encounters not represented here remain future work.
   Who is down there, besides you: batch 1 of the cast in docs/mockups/catacombs/characters.html ("Who is down there",
   the second draft with Ric's changes of 2026-12-01). Ric, 2026-12-01: "add in all the mobs", then "In batches, play
   each", "Leave sound parts out", close-ups "Use them, with the setting", and his brother's notes after all of them.

   This batch: the scare clock, the four who come to you (the thing, already in core.js, and here the buried man, the
   swallower and the wax man), and the small things you can see. The mockup's cards are the spec; the numbers below
   are theirs unless a comment says otherwise. Nothing in here draws: view2d.js reads `state`.

   Left out for now, on purpose:
     - anything that is only a sound (Ric: "Leave sound parts out"): the things you hear, the buried man's grinding,
       the wax man's music box, the smell of a church;
     - the residents and the districts they own, which come with them in the next batches. Until then nobody owns
       anywhere, so "never while you are in somebody's area" has nothing to keep you out of;
     - what friends do for each other (pulling you off the swallower, two looking at the wax man): there is no
       network yet. The rules already take every player in `players`, so they work for two on one machine. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./dmath.js"));
  else (root.CatacombsMobs = factory(root.CatacombsMath)).source = String(factory); // its own text, for multi.js `build`
})(typeof self !== "undefined" ? self : this, function (Dm) {
  "use strict";
  const Math = Dm.math; // the same maths on every device: rules/dmath.js
  const MOBS = {
    /* The four who come to you have ground of their own, not a clock (Ric, 2026-12-03: "these need to have an area...
       not a clock"; until then the first came 18 to 22 minutes after going down wherever you were, then every 15 to 30,
       and a walker could go an hour meeting nothing). Each has districts (`haunts`), most of them on the ways people
       walk: `share.on` of the districts the ways run through, `share.off` of the rest. Walk into one and it comes, in its
       own way: the thing roams it, the buried man hides in its walls, the swallower lies on its floor, the wax man stands
       in its room. What is left of the old clock is a rest: not in the `first` s after going down, not in the `next` s
       after a real scare, and one district is `quiet` for you a while once its visitor has been. All chosen. */
    first: [45, 90],
    next: [90, 240],
    quiet: 20 * 60,
    share: { on: 0.35, off: 0.12 },
    /* Between the scares, something small, one every 2 to 5 minutes (the mockup: "a guess, to be tested by playing"),
       never the same one twice in half an hour, never in the 90 s after a real scare, never while anything has noticed
       you, never on the first floor. */
    small: [120, 300],
    smallRepeat: 30 * 60,
    smallAfter: 90,
    /* Since 2026-12-05 (Ric: "make it scary", then "do it" to the plan) the small things come every 80 to 200 s, to each
       player in turn, on the first floor too ("floor 1 i dont want people dieing. sure we can scare them"). Three more
       signs: a scream far off down a side way, a flashlight lying on the floor still on, and boot prints across the way. */
    smallNow: [80, 200],
    /* The faint breath across the beam (`breath`): never on the first floor, and at most once an hour below, not every
       half hour like the rest (Ric, 2026-12-10: "not the faint puff that was the one that was pissing me off so remove the
       faint puff on floor one ... and the faint puff should happen less on the other floors too"). */
    breathRepeat: 60 * 60,
    /* The thing follows somebody (2026-12-05): the first `first` s after anybody goes below, then again `again` s on, at
       most `most` times a game, and once more `crown` s after the crown is taken, on the way out. The first always ends
       with it coming for you (core.js `follow`, the lesson); later ones come or go, even odds; the one with the crown
       comes. Not within `after` s of a real scare. All chosen. */
    follow: { first: [240, 480], again: [420, 840], most: 2, crown: [60, 150], after: 60 },
    /* Reworked with Ric, 2026-12-02 (TODO 2): 300 health (`life`, in shares of yours), half your walking pace while he
       chases (`slow`), back into the wall once you are `off` m away, and out beside you again after `again` s of
       steps; his coming out hurts. Was speed 2.4 and only losing sight of you sent him back. */
    buried: {
      feel: 5,
      again: 3,
      bulge: 3,
      grab: 1.5,
      hand: 1,
      slow: 0.5,
      off: 2.5,
      sink: 0.8,
      lost: 3,
      gives: 90,
      fist: 3.2,
      life: 3
    },
    /* Ric, 2026-12-02: 25 to be swallowed, five seconds inside, a fall of 10 onto the floor below, and one to three kinds
       of thing gone, two of each at most (2026-12-16, `most`; it was all of each), left lying at its edge; never the papers
       (`keep`). Was two things, no harm. */
    swallower: {
      shut: 3,
      busy: 60,
      life: 180,
      lose: 2,
      harm: 0.25,
      inside: 5,
      fall: 0.1,
      kinds: [1, 3],
      // of each kind it takes, two at most (Ric, 2026-12-16: "it cant take every battery it should take it in 2s"); a
      // counted box (matches, rounds) is one thing
      most: 2,
      keep: [
        "map",
        "sketchbook",
        "notebook",
        "guide",
        "page",
        "letter",
        "confession",
        "note",
        "scrap",
        "piece",
        "gmap",
        "slip"
      ]
    },
    wax: { step: 6, walk: 1.2, melt: 12, meltAt: 5, strike: 1.4, seal: 300, life: 240, drops: 0.7 },
    /* Batch 2, originally the second floor: the Seven (45; now floors 3 and 4), wall dead (15), reader (13) and Mare (47). */
    /* Ric, 2026-12-02: it cannot be killed; three hits of anything (`hits`) and it runs (`run` s) and hides as a ball, and
       touched, hit or shot, a ball comes at you. Asleep, chasing, hiding; many of them (`many` a floor) anywhere on floors
       3 and 4, no districts (Ric, 2026-12-07: "Remove seven from floor 2"). `fold` s of finding nobody and it sleeps where it is.
       Ric, 2026-12-05: "the seven needs to allways be in a ball", and only a player stepping on it or walking up to it and
       interacting with it wakes it, with its jump scare; then "like 3-4 sec to run" (`grace`), and it goes "in the last
       dierection it saw you go". It hears nothing: "just see light". `ahead` m is how far on it goes along that way.
       `hear` is kept for the acolytes, who borrow it; the Seven itself no longer reads it. */
    seven: {
      top: 5.4,
      ramp: 4,
      light: 17,
      hear: { run: 20, walk: 11, careful: 5 },
      relax: 2,
      fold: 60,
      corner: 0.9,
      fast: 3.5,
      hits: 3,
      run: 4,
      many: 26,
      grace: [3, 4],
      ahead: 14,
      poke: 1.1
    },
    /* Every skeleton: the skull wall's, the King, and the walls' own. Since 2026-12-20 (Ric: "make them 50% of top speed",
       "make it so you can kill them") each has 50 (`life`; Ric, same day: "give the skeleton like 50 health"), and `slower` is its share of the most the
       man it is after can run right now. A hit that leaves it any breaks it apart; `bone` is how often
       it leaves a bone (or a skull, one in `skull`) and rebuilds without it */
    walls: {
      rub: true, // rubbing against their walls wakes them: off for some hours on 2026-12-20, then Ric: "Turn them back on", with the numbers below
      wake: 2,
      walkRate: 0.25,
      forget: 10,
      life: 0.5,
      harm: 0.2, // Ric, 2026-12-20: "make them hit for 20" (it was the 36 of `RULES.blow`)
      lose: 20, // m from everybody and it is gone, for good (Ric, same day: "if you get far enough away from them they despawn", "lets make it 20m")
      slower: 0.5,
      speed: 1.2, // walking back to its wall
      rest: 3.5,
      gap: 1,
      halt: 1,
      home: 60,
      down: 4,
      bone: 0.3,
      skull: 0.25
    },
    // `room`: in his doorway. The tunnel outside is 2.6 off, and going by must not set it off (2026-12-24)
    reader: {
      room: 1.9,
      look: 1.2,
      mare: 0.6,
      back: 2 * 3600,
      haunt: [30 * 60, 60 * 60],
      pieces: [5, 10],
      show: 1.4,
      run: 2.4
    },
    /* The Mare (Ric, 2026-12-02, his 1, 2 and 3): its pieces wait at the edge of the light (`show` s), seen by friends too,
       and go when a beam is put on them (`gone`: within that share of the beam's half-width); it only hurts in the dark:
       stood still `still` s with no light while haunted, it rides you, `ride` a second, mashing E `mash` each toward
       finding the switch; and the run at the end (`reader.run` s from behind) shatters if lit in time, else `miss`. */
    /* `haunts` (Ric, 2026-12-24: "make it so the mare desnt haunt you. i still want the guy in the circle"): false, and
       she only comes to kill the man reading, then is gone. Not `off`: she is still in the game. Kept for another story. */
    mare: { haunts: false, still: 3, ride: 0.05, mash: 0.2, gone: 0.6, miss: 0.5, again: 10 },
    /* Batch 3: the rest of the second floor that needs no words. */
    /* Ric, 2026-12-02: "the cataphiles dont move they stay in one spot. add in trading. sometimes they will trade a bone
       for a bat sometimes they ignore you sometimes they are in groups sometimes they attack you. sometimes they have
       nothing." `come` s between arrivals on average; `group` the odds of one, two or three together; `mood` the odds
       for a group (on the first floor nothing hurts you, so `rough` is read as `ignore` there); `deal` s an offer stands;
       a rough one comes at you from `sees` m, strikes every `rest` s (`blow` bare-handed, 0.6 of his weapon's harm if he
       has one: he means to hurt you, not to kill you), runs at `run` m/s but never faster than `slower` of the
       fastest you can run right now, so turning and running always gets you away, hurt or wading (Ric, 2026-12-02: he
       could not get away once he had been hit, because a hit slows you below 1.8), and gives up after `chase` s or at `lose` m, then leaves you be for `calm` s. `empty`
       is the share who carry nothing; `has` and `wants` are weights. All chosen, none measured. */
    cataphile: {
      n: 5,
      walk: 1.1,
      sit: [10, 35],
      point: 4,
      right: 2 / 3,
      flee: 3,
      home: 140,
      come: 15,
      group: [0.55, 0.3, 0.15],
      mood: { trade: 0.5, ignore: 0.3, rough: 0.2 },
      deal: 6,
      life: 1,
      under: 0.5,
      grudge: 10 * 60,
      sees: 9,
      rest: 2,
      blow: 0.1,
      run: 1.8,
      slower: 0.85,
      chase: 30,
      lose: 15,
      calm: 90,
      empty: 0.3,
      has: {
        bat: 2,
        knife: 0.5,
        cells: 1, // 2 until 2026-12-17: batteries half as easy to come by (Ric: "50% less")
        candle: 2,
        matches: 1.5,
        chalk: 1,
        kit: 1,
        bottle: 0.8,
        oil: 0.5,
        headlamp: 0.25
      },
      wants: { bone: 3, skull: 1.2, can: 1, bottle: 1, cells: 1, candle: 1, matches: 1, chalk: 0.6, kit: 0.5 }
    },
    /* 100 health (Ric, 2026-12-02); hit before he has heard you he screams and runs, slowly (`flee` m/s for `fled` s);
       his scream brings the thing, which goes to him first (`doomed` s at most); killed, 1 to 3 candles, 2 to 10 matches */
    acolyte: {
      off: true,
      walk: 0.9,
      every: 6,
      burn: 20 * 60,
      hear: 2 / 3,
      listen: 30,
      life: 1,
      flee: 0.7,
      fled: 8,
      doomed: 25,
      candles: [1, 3],
      matches: [2, 10]
    },
    /* `off` (Ric, 2026-12-06: "remove his spawns from the game for now he is broken"): he never comes, and one
       carried in from an old save is taken away. His seat stays, so every other resident keeps its district. */
    ankou: { off: true, walk: 0.8, cart: 1.3, turn: [8, 40], look: 3, sees: 10, wait: 10, chase: 2.2, kneel: [30, 60] },
    /* Batch 4: the deeper floors. The washerwoman (21), the hooded men (8), the priest (10) and his demon (46). */
    washer: {
      hear: { run: 25, walk: 15, careful: 5 },
      swim: 1.6,
      look: 2,
      under: 3,
      hold: 5,
      drag: 0.45,
      mash: 0.25,
      free: 1
    },
    /* Ric, 2026-12-02: "they needs single fire weapons they need to only popup when they get close and you should see them
       first before they see you if your looking their way ... needs to be a cooldown on the jumpscare for them". So: one
       aimed round, then `again` s working the bolt; a round hits at `hit` near, falling to `miss` at `far` m, and less
       often somebody running; they hear at shorter ranges and see a light at `light` m, and each carries a shaded lantern
       (in `lights`) that shows him from much further; their face comes up at most once in `face` s, and only within
       `close` m (or when they kill you). Was: hear 20/11/5, light 12, a shot every 2 s that always hit, the face whenever
       you had not seen one for 30 s. All chosen, but `harm`: a round does 75 of your 100 (Ric, 2026-12-02; it was the
       0.36 every blow did), and `rounds` is what is left in his rifle when he falls (TODO.md, 1). */
    hooded: {
      harm: 0.75,
      rounds: 4,
      pairs: 3,
      walk: 1,
      hear: { run: 12, walk: 7, careful: 3 },
      light: 8,
      aim: 1.2,
      again: 3.5,
      hit: 0.85,
      miss: 0.3,
      far: 20,
      face: 300,
      close: 8,
      ritual: [20 * 60, 60 * 60],
      every: 60 * 60,
      chant: 10 * 60,
      room: 4,
      dead: 3600,
      cross: 180
    },
    priest: { door: 4, rise: 2.5, loose: 30, speed: 2.4, rest: 1.2, again: 20 * 60, life: 1, back: 2 * 3600 },
    /* Batch 5: the ones who come to you alone. The wisp (27), the Borrowed (34) and the red one (37), once on a looser
       clock of their own (every 20 to 40 minutes), and since 2026-12-06 when each player's director says (HORROR-2, Ric:
       "Director right away"); and the one who hums (53), outside every clock, in many areas over the top of everybody
       else's. */
    /* HORROR-2's director, third pass, "The director, tuned for fear". `quiet` is Ric's (2 to 4 minutes); `hotFor` is the
       King's 24 s already in the game; `half` (intensity halves every 20 s) is Valve's shape with a chosen number; the
       rest is chosen, to be measured (test/director.mjs): `base` one in 300 a second (one in 600 measured
       too slow: a start every 30 minutes), so a lone player with a light waits about six minutes in Build; `cap` all
       multipliers together at most 3; `company` x0.45 for each friend within `near` m (x0.3 gave five together none, x0.6 and x0.55 under four times rarer); `wait` x0.5 for the first 3 minutes of Build and x1.5 after 15; `spacing` 20 minutes before the same one comes
       to you again; `sign` a sign every 60 to 180 s on a monster's ground, `extra` the chance of a false one even when
       fewer than half have led anywhere; `ready` s from a start being chosen to its sign, `after` s from the sign to the
       start; `ends` endings a game for each of the two (Ric: "Twice a game"); `most` s the wisp or the red one may stay on you; `gap` s at least between two starts (the third pass: never two within 8 minutes); `oneset` and `lookout` the group events'
       chance a second. */
    director: {
      quiet: [120, 240],
      build: 60,
      base: 1 / 300,
      cap: 3,
      calm: 0.3,
      half: 20,
      hot: 0.8,
      hotFor: 24,
      company: 0.45,
      near: 15,
      wait: [180, 900],
      spacing: 20 * 60,
      sign: [60, 180],
      extra: 0.25,
      ready: [3, 12],
      after: [2, 6],
      ends: 2,
      most: 180,
      gap: 8 * 60,
      oneset: 1 / 120,
      lookout: 1 / 300
    },
    introAfter: 5 * 60, // Ric, 2026-12-07: the Borrowed five minutes into floor 2; the red one five minutes into floor 3.
    /* The third man (floor 2): his ground `ground` m round the Rue d'Enfer plaque and the cellar's own; a visit `life` s;
       the digging `beside` m off in the wall; prints on ahead every `ahead` s, `toward` of them towards the way down,
       `go` m of them; the ending once the visit is `endAt` of its time and `endMin` s old, the candle lit; the scrape not
       before `scrape` of it; his prints `late` s behind yours; leave his ground `off` s and he is gone; the print behind
       you `behind` s after the two in front, and `done` s after that the end; "One set too many" lasts `extra` s. All
       chosen. */
    third: {
      ground: 30,
      beside: 2.5,
      ahead: [25, 50],
      toward: 0.7,
      go: 4.5,
      late: 0.17,
      off: 6, // the Court's, and `extra` one set too many's (both off since 2026-12-16; an old save may still hold one)
      extra: [60, 90],
      /* His prints beside yours, the early trail and the prints going on ahead are off for now (Ric, 2026-12-17: "Turn off
         his live prints for now except for the ones the run at you before the scare"): on floor 2 they led off the old
         trail to the chest's man. Only `rush` lays prints. */
      walk: false,
      /* His ending (Ric, 2026-12-17: "make it so his prints are apearing like they are running at you then it does the
         jump scare ... right as the candle goes out so you see the green footprints running at you"): in the red candle's
         last `secs` s, his prints come running at you from `from` m in front, one every `stride` m, glowing on their own
         so you see them come out of the dark, and reach you as it goes out. */
      rush: { secs: 2.2, from: [6, 9], stride: 0.85, life: 2.5 },
      // while it is lit: his shovel in the wall beside you every `dig` s, and a grunt every `grunt` s (Ric, 2026-12-17:
      // "every minute you here the shoveling in the walls. and you hear grunts. every 40 sec")
      dig: 60,
      grunt: 40,
      /* His mound (Ric, 2026-12-17; `tickMound`): once a game, fresh earth heaped across a passage, a true wall for
         everybody, gone when the red candle goes out. Behind the candle holder, between them and a partner at least
         `behind` m back along the way; failing that, once `front` s of candle are left, in front of them, `ahead` m on,
         only where the way round is at most `extra` m longer; once `late` s are left, wherever it closes the way
         (Ric: "If no good spot the one in front will always happen"). Floor 2 is a maze, and measured along his trail the
         way round is 80 m or more nearly everywhere, so in practice the front one comes late, and drops with the candle. Never in any light, never within `clear` m of anybody, never
         on anything, never in a passage wider than `wide` m. Tried every `every` s from `after` s after it is lit. */
      mound: { after: 15, every: 1, behind: 10, front: 90, ahead: [5, 12], extra: 30, late: 60, clear: 3, wide: 3 }
    },
    /* The Court of Miracles (floor 3): their ground `ground` m round the bone door; a figure slumped in about `share` of
       the `cell` m squares there; a visit takes `figs` of those within `reach` m, lasts `life` s, one more standing every
       `stand` s, walking `walk` m/s, stopping `close` m off; the end when `round` stand within `ring` m; the cup every
       `cup` s; the blow `harm` (12 of your 100, never the last of you; Ric: "One small blow") `blowAt` s into `blind` s of
       dark. All chosen. */
    court: {
      off: true, // switched off 2026-12-16 with the director (Ric: "Switch both off")
      ground: 45,
      cell: 6,
      share: 0.35,
      reach: 22,
      figs: [3, 5],
      life: [150, 240],
      stand: [6, 14],
      walk: 1.1,
      close: 1.3,
      ring: 2.2,
      round: 3,
      cup: [4, 8],
      harm: 0.12,
      blind: 2.6,
      blowAt: 1.4
    },
    hums: { share: 0.3, notes: 3, friend: 12 },
    /* The red ones (Ric, 2026-12-24: "there are hundreds down there.  they go in groups so when one person gets one everyone
       gets one they can be hit off and they will run a way for a bit"; README, "The red ones"). Until then there was one,
       who could not be hit, took nothing you needed and never hurt anybody. A visit: one runs in at `come` m/s and
       clings to your back; your light on him inside `look` m on the way sends him off for `shy` s; on you he takes one of
       `takes` every `steal` s, `carry` of them, and runs. Hit off, he drops it all and is back in `again` s, `times`
       times. `first` s after you come down the first laugh, then one every `laugh` s (`late` once the crown is lifted);
       every `runs` s some of a `pack` cross the edge of your light. Your pack opened on their floor has a hand or a face
       in it `peek` of the time, never twice inside `peekGap` s. */
    red: {
      come: 4.2,
      look: 4,
      shy: [20, 40],
      steal: [13, 20],
      carry: 2,
      bolt: 6.5,
      again: [60, 120],
      times: 2,
      // never your chalk (Ric, 2026-12-16: "Stop taking chalk"), a light, a weapon, a paper or anything of the crown's
      takes: ["bone", "skull", "can", "bottle", "sou", "earth", "cells", "candle", "matches", "oil", "rounds", "kit"],
      gap: [10 * 60, 15 * 60], // s from the end of a visit to the next, on floor 3 (Ric, 2026-12-16)
      first: [6, 14],
      laugh: [40, 110],
      late: [9, 22],
      runs: [70, 160],
      pack: [3, 6],
      peek: 0.3,
      peekGap: [60, 150],
      /* With the crown lifted, `near` m from a way up (and `walk` m on foot) `n` of them come running up the way you
         came, from `back` m behind (Ric: "when you are 20m away from going up you can hear a bunch of them running at you
         so you have to run"). `speed` is under your sprint (2.7) and well over your walk. `harm` is his 5, at most once every
         `every` s for each of you however many there are; `grab` of the hits take something too. `up` of them follow you up
         the way ("one or 2 will follow you") at `upSpeed`, for `stay` s or until hit off. */
      rush: {
        near: 20,
        walk: 30,
        n: [20, 30],
        speed: 2.2, // 2.6 until later the same day (Ric: "slow down the red ones hoard by like 15%")
        back: [11, 30],
        apart: 0.17,
        harm: 0.05,
        every: 1.1,
        grab: 0.3,
        life: 45,
        again: 120,
        up: [1, 2],
        upSpeed: 2.3,
        upEvery: 3,
        stay: 90
      }
    },
    wisp: {
      off: true, // switched off 2026-12-16 with the director (Ric: "Switch both off")
      show: [12, 16],
      close: 9,
      follow: 90,
      seen: 45,
      glare: 1.5,
      come: 1.15,
      back: [4, 8],
      white: 1.2,
      prints: 9,
      alone: 40,
      give: 60,
      life: 600
    },
    /* Reworked with Ric, 2026-12-02: 15 to 30 minutes; walked through, he is not there for `through` s; `ward` is the
       item that will keep him off, when there is one (Ric: "leave it open for when i get one"). `busy` s between his
       pranks while the pack, the map or the notebook is open. */
    borrowed: {
      life: [15 * 60, 30 * 60],
      start: 14,
      vanish: 0.25,
      flicker: 2,
      rush: { from: 6, speed: 4.5, after: 6 },
      // "Don't go in there" (2026-12-16): as you walk in through the Rue d'Enfer plaque (the crypt until 2026-12-17) his
      // steps run up to it from `back` m off, on his side (along the way when he is nearer than `least`), about 1.3 s,
      // and he whispers it as they get there
      rue: { back: 6, least: 4 },
      creep: 0.1,
      dark: 0.3,
      got: 0.8,
      flee: 1.2,
      cornered: 3,
      friend: 0.45,
      fast: 3,
      catch: 0.5,
      prank: [90, 200],
      busy: [8, 20],
      writes: 5,
      draws: 8,
      half: true,
      through: 4,
      blind: 1.3,
      ward: null,
      gap: [10 * 60, 15 * 60], // s from the end of a visit to the next, on floor 2 (Ric, 2026-12-16: "On a fixed gap")
      yell: 22 // m back he yells "Don't leave me" from, as you start up or down any way off his floor
    },
    /* Batch 6: the Choir (16), La Voisin (11), the White Lady (20); the cross and the totem are in core.js. */
    /* a cross held gets you in unharmed; touch one and they sing louder, `louder` each, and at the loudest the end */
    choir: { past: 2.2, turn: 1.5, pray: 4, black: 2, red: 5, black2: 4, reset: 3, louder: 0.34, quiet: 60 },
    /* `off` (Ric, 2026-12-24: "remove the poison lady from the kings crown"): she never comes, and one in an old save is
       taken away with her bottles and her poison. Kept for another prize's story; her seats stay so nobody else moves. */
    voisin: {
      off: true,
      walk: 0.6,
      reach: 5,
      speak: 2,
      tell: 10,
      green: [10, 15],
      blood: 10,
      dies: 10,
      streak: 3,
      forget: 3600,
      pass: 25
    },
    /* Reworked with Ric, 2026-12-02: a ghost who sings; E by her and she dances, `steps` arrows, `beat` s each to press
       it; a wrong one or none and she throws you `throw` m for `harm` (50); all right and a token; once an hour each. */
    lady: { near: 2.5, throw: 4, harm: 0.5, steps: 6, beat: 1.6, again: 3600 },
    /* The operator (48), after the batches (Ric, 2026-12-01: "build the operator. Don't worry about the sounds. Just make
       it so there is a place for the sounds"). */
    /* Ric, 2026-12-02: one touch kills, he is slow (`chase` was 2.2, past your walk), and a blade cuts his wire: then he
       goes back to the board and mends it (`mend` s). The wire round your leg came out with it. */
    operator: {
      phones: 10,
      apart: 20,
      area: 55,
      ring: [30, 90],
      rings: 20,
      his: 0.45,
      walk: 0.9,
      chase: 1.1,
      sees: 14,
      wire: 70,
      home: [150, 300],
      sit: 30,
      mend: 45
    },
    near: 60 // where nobody is within this many metres, the residents are not stepped (the mockup's "Online")
  };
  const VISITORS = ["thing", "buried", "swallower", "wax"];
  /* What the Cata Guide says of each (TODO.md "In order" 2 and 4; the book itself is not built). Ric's own words where he
     gave them (2026-12-02); the rest drafted and taken with "build the entire thing". `null`: nobody who met it wrote
     anything down. `how` on the thing is left for you to write in. */
  const GUIDE = {
    thing: "It hates light. It hunts by sound. Stand still in the dark.",
    seven: "Don't touch.",
    walldead:
      "They stand in the walls of the bone rooms. Rub against the bones and one steps out. Knock it down and it gets up again, until you have hit it enough.",
    cataphile:
      "People like you. Some trade, some ignore you, some on the second floor are rough. Stand still and look at one and he may point the way up.",
    acolyte: "A blind man who screams when he hears things. Known for his candles and his crying.",
    hooded: "They carry rifles and will kill you on sight. Sometimes seen burning crosses.",
    priest: "Don't let him lift his arms.",
    choir: "No one has left the room alive.",
    ankou: "Death with a cart. Never let him see you take from it.",
    buried: "He's in the walls. Keep moving, or keep him close.",
    wax: "He moves only when no one is looking. Light melts wax.",
    washer: "Never wade where the water is still.",
    operator: "If a phone rings, don't answer. One touch kills.",
    voisin: "One bottle is water.",
    lady: "She sings. Dance well.",
    reader: "Never step into his room.",
    swallower: "Never step on a clean floor.",
    red: "Check your pack.",
    wisp: "Don't follow lights.",
    hums: "Never let your light die alone.",
    mare: null,
    borrowed: null
  };
  const SMALL = [
    "farlight",
    "candles",
    "wetprints",
    "chalk",
    "breath",
    "myprints",
    "dip",
    "scream",
    "lamp",
    "crossing"
  ];

  function create(w) {
    const R = w.RULES,
      rnd = w.rnd,
      now = w.now,
      events = w.events;
    // Where everybody lives and where in it they stand is the same in every game, as the ground is (Ric, 2026-12-02:
    // "Residents should claim the same spots each multiplayer game"): those draws take this in place of the game.
    const SEAT = 1859;
    const state = {
      operator: [],
      phones: [],
      choir: [],
      voisin: [],
      lady: [],
      reds: [],
      wisps: [],
      borrowed: [],
      washer: [],
      hooded: [],
      crosses: [],
      shots: [],
      priest: [],
      demon: [],
      buried: [],
      swallower: [],
      wax: [],
      drops: [],
      candles: [],
      breath: [],
      chalk: [],
      seven: [],
      bones: [],
      holes: [],
      dust: [],
      reader: [],
      pieces: [],
      mares: [],
      cataphiles: [],
      acolytes: [],
      niches: [],
      ankou: [],
      third: [],
      mounds: [],
      court: [],
      slumps: [],
      oneset: []
    };
    const span = ([a, b]) => a + rnd() * (b - a);
    /* What a floor is made of here: the war's concrete, the flooded part, the old stone. `setAt` is ground.js's. */
    const kind = (level, x, y) => (level === 0 ? "top" : level === 3 ? "under" : w.setAt(level, x, y));
    const concrete = (level, x, y) => level === 2 && kind(level, x, y) === "war";
    const flooded = (level, x, y) => level === 2 && kind(level, x, y) !== "war";
    const can = (v, p) => {
      if (v === "thing") return !p.thingDead && !w.thing.dead; // killed, never again for those who killed it
      if (v === "buried") return (p.level === 1 || p.level === 2) && !concrete(p.level, p.x, p.y);
      if (v === "swallower") return (p.level === 1 || p.level === 2) && !concrete(p.level, p.x, p.y);
      if (v === "wax") return p.level >= 1 && !flooded(p.level, p.x, p.y);
      return false;
    };
    const below = p => !p.out && !p.dead && !p.climb && p.level >= 1 && p.off > 10;
    /* for the small things: below, as `below` is, or on the first floor a minute after coming in, on the surveyed ground
       too (Ric, 2026-12-05: on floor 1 "sure we can scare them"; most of floor 1 is the surveyed sheet) */
    const inside = p =>
      !p.out && !p.dead && !p.climb && (p.off > 10 || (p.level === 0 && now() - (p.inAt == null ? -1e9 : p.inAt) > 60));
    /* No monster kills on the first floor (Ric, 2026-12-05: "floor 1 i dont want people dieing … you can die to
       catacphiles and other people"): the wall dead and the King still hit you there, and leave you a sliver. */
    const blow = (q, harm, a, by) => w.hurt(q, q.level === 0 ? Math.min(harm, Math.max(0, q.hp - 0.04)) : harm, a, by);
    const clock = p => p.scare || (p.scare = { due: now() + span(MOBS.first), last: null, at: -1e9 });
    /* A real scare: one of them noticed you, came at you or touched you, your light found it inside 5 m, or you got
       away from it. The clock starts again from here. */
    function scared(p) {
      const c = clock(p);
      c.at = now();
      c.due = now() + span(MOBS.next);
      if (p.director) p.director.i = Math.min(1, p.director.i + 0.5);
    } // and to the director, half its scale (HORROR-2)
    /* Is anybody after this player now? */
    const after = p =>
      (w.thing.mode !== "gone" && w.thing.after === p.id) ||
      ["buried", "swallower", "wax"].some(k => state[k].some(m => m.who === p.id));
    /* Where he is going: the way he is moving, or the way he faces. */
    const heading = p => (p.speed > 0.2 ? Math.atan2(p.vy, p.vx) : p.look);
    const done = (k, m, got) => {
      state[k].splice(state[k].indexOf(m), 1);
      const p = w.players[m.who];
      if (got && p) {
        scared(p);
        events.push({ type: "away", who: p.id, from: k });
      }
      if (p && p.director && p.director.s !== "on") quiet(p.director);
    }; // HORROR-2 1d: quiet after a visitor
    // the first time only, for each player and each picture (2026-12-05; core.js `face`): after that it comes out of the dark
    const closeup = (p, n) => {
      const f = p.faces || (p.faces = []);
      if (f.includes(n)) return;
      f.push(n);
      events.push({ type: "closeup", who: p.id, n });
    };

    /* ---- the buried man (50) ---- */
    function buried(p, key) {
      if (state.buried.some(m => m.who === p.id)) return false;
      state.buried.push({
        who: p.id,
        key: key || null,
        level: p.level,
        phase: "seek",
        felt: 0,
        need: MOBS.buried.feel,
        born: now(),
        x: p.x,
        y: p.y,
        t: 0,
        rest: 0,
        unseen: 0,
        far: 0,
        path: [],
        think: 0,
        gait: 0,
        dir: 0,
        hp: MOBS.buried.life
      });
      return true;
    }
    /* The Rue d'Enfer plaque's trap (crown.js; Ric, 2026-12-04: "Get it wrong twice the burried man does a jump scare"; three times since 2026-12-06):
       he does not wait to feel your steps. He comes out of the nearest wall at once, with his close-up and his blow, the
       same as when he catches you by a wall (the bulge to hand step above), and then he is after you as always. If he is
       already after this player, that one stays; nothing doubles. */
    function burst(p) {
      if (state.buried.some(m => m.who === p.id)) return false;
      const B = MOBS.buried,
        l = w.levels[p.level];
      let best = null;
      for (let k = 0; k < 16; k++) {
        const a = (k * Math.PI) / 8,
          d = l.ray(p.x, p.y, a, 3);
        if (d < 2.9 && (!best || d < best.d)) best = { d, a };
      }
      if (!best) return buried(p);
      const wx = p.x + Math.cos(best.a) * best.d,
        wy = p.y + Math.sin(best.a) * best.d,
        nx = -Math.cos(best.a),
        ny = -Math.sin(best.a);
      state.buried.push({
        who: p.id,
        key: null,
        level: p.level,
        phase: "hand",
        felt: 0,
        need: B.feel,
        born: now(),
        x: wx + nx * 0.3,
        y: wy + ny * 0.3,
        t: 0,
        rest: B.fist,
        unseen: 0,
        far: 0,
        path: [],
        think: 0,
        gait: 0,
        dir: Math.atan2(ny, nx),
        hp: B.life,
        wx,
        wy,
        nx,
        ny
      });
      scared(p);
      events.push({ type: "grit", who: p.id });
      w.hurt(p, R.blow, Math.atan2(p.y - wy, p.x - wx), "buried");
      closeup(p, 50);
      return true;
    }
    /* A wall just ahead of where he is going: the point on its face, and the way out of it. */
    function wallAhead(p) {
      const l = w.levels[p.level],
        h = heading(p),
        far = Math.max(0.6, Math.min(2.6, l.ray(p.x, p.y, h, 3) - 0.4)),
        ax = p.x + Math.cos(h) * far,
        ay = p.y + Math.sin(h) * far;
      let best = null;
      for (const s of [-1, 1]) {
        const a = h + (s * Math.PI) / 2,
          d = l.ray(ax, ay, a, 4);
        if (d < 3.9 && (!best || d < best.d)) best = { d, a };
      }
      if (!best) return null;
      return {
        x: ax + Math.cos(best.a) * best.d,
        y: ay + Math.sin(best.a) * best.d,
        nx: -Math.cos(best.a),
        ny: -Math.sin(best.a)
      };
    }
    function tickBuried(m, dt) {
      const B = MOBS.buried,
        p = w.players[m.who],
        l = w.levels[m.level];
      if (!p || p.dead || p.out || p.level !== m.level || p.off <= 0 || concrete(p.level, p.x, p.y))
        return done("buried", m, p && !p.dead && m.phase !== "seek");
      if (now() - m.born > B.gives) return done("buried", m, true);
      m.rest = Math.max(0, m.rest - dt);
      m.t += dt;
      if (m.phase === "seek") {
        // he lives in the walls of his own ground: leave it before he has come out and he stays in the rock
        if (m.key) {
          const c = w.district(p.level, p.x, p.y);
          if (!c || dkey(p.level, c) !== m.key) return done("buried", m, false);
        }
        // he feels steps through the stone: not standing still, not in water, careful steps take him twice as long, and
        // the nearer the wall the sooner: brushing along it three times as fast as walking by it, the middle of a wide
        // gallery a quarter (Ric, 2026-12-03: "if they rubbed against walls they would be more likely"; it was by the
        // wall or nothing)
        const water = w.floorAt(l, p.x, p.y) === "water",
          f = l.dist(p.x, p.y),
          by = f < R.body + 0.12 ? 3 : f < 0.75 ? 1 : 0.25;
        if (p.speed > 0.25 && !water) m.felt += dt * by * (p.speed < 0.9 ? 0.5 : 1);
        if (m.felt >= m.need) {
          const a = wallAhead(p);
          if (a) {
            Object.assign(m, { phase: "bulge", t: 0, wx: a.x, wy: a.y, nx: a.nx, ny: a.ny });
            scared(p);
            events.push({ type: "grit", who: p.id });
          } else m.felt = m.need * 0.6;
        }
        return;
      }
      if (m.phase === "bulge") {
        if (m.t < B.bulge) return;
        // he comes out of the wall: right beside him, it hurts (Ric, 2026-12-02: "when he does his jumpscare it should
        // damage you"), and then he is out, after him, either way
        Object.assign(m, {
          phase: "hand",
          t: 0,
          x: m.wx + m.nx * 0.3,
          y: m.wy + m.ny * 0.3,
          dir: Math.atan2(m.ny, m.nx)
        });
        if (Math.hypot(p.x - m.wx, p.y - m.wy) < B.grab + R.body) {
          w.hurt(p, R.blow, Math.atan2(p.y - m.wy, p.x - m.wx), "buried");
          closeup(p, 50);
          m.rest = B.fist;
        }
        return;
      }
      if (m.phase === "hand") {
        if (m.t >= B.hand) Object.assign(m, { phase: "chase", t: 0, unseen: 0, far: 0 });
        return;
      }
      if (m.phase === "sink") {
        if (m.t >= B.sink) Object.assign(m, { phase: "seek", felt: 0, need: B.again });
        return;
      }
      // out of the wall, after him on foot, at half his walking pace. Get a little way off, or out of sight, and he is
      // back in the rock and comes out beside you again: so the way to beat him is to keep him close and hurt him
      const d = Math.hypot(p.x - m.x, p.y - m.y),
        sees = w.open(m.level, m.x, m.y, p.x, p.y) && d < 14;
      m.unseen = sees ? 0 : m.unseen + dt;
      m.far = d > B.off ? m.far + dt : 0;
      if (m.unseen > B.lost || m.far > 0.5) {
        Object.assign(m, { phase: "sink", t: 0 });
        events.push({ type: "sinks", who: p.id });
        return;
      }
      m.think -= dt;
      if (m.think <= 0) {
        m.think = 0.35;
        m.path = w.route(l, m.x, m.y, p.x, p.y, false);
      }
      walk(m, l, dt, R.walk * B.slow, p);
      if (d < 0.62 && !m.rest && !p.climb) {
        w.hurt(p, R.blow, Math.atan2(p.y - m.y, p.x - m.x), "buried");
        m.rest = B.fist;
        scared(p);
      }
    }
    /* Step along a path at v m/s. */
    function walk(m, l, dt, v, p) {
      let g = m.path[0];
      while (g && Math.hypot(g[0] - m.x, g[1] - m.y) < 0.3) {
        m.path.shift();
        g = m.path[0];
      }
      if (!g) return 0;
      const L = Math.hypot(g[0] - m.x, g[1] - m.y),
        s = Math.min(L, v * dt),
        q = w.settle(l, m.x + ((g[0] - m.x) / L) * s, m.y + ((g[1] - m.y) / L) * s, 0.2);
      if (!q) return 0;
      const went = Math.hypot(q[0] - m.x, q[1] - m.y);
      [m.x, m.y] = q;
      m.gait += went;
      m.dir = Math.atan2(p.y - m.y, p.x - m.x);
      return went;
    }

    /* ---- the swallower (51) ---- */
    function swallower(p) {
      if (state.swallower.some(m => m.who === p.id)) return false;
      // ahead of him, where he is going, and leaving room to go round by the wall (a body is 0.5 m across)
      const l = w.levels[p.level],
        h0 = heading(p);
      for (const h of [h0, h0 + 0.3, h0 - 0.3, h0 + 0.6, h0 - 0.6]) {
        const ahead = l.ray(p.x, p.y, h, 16);
        for (let d = Math.min(12, ahead - 1.2); d >= 4.5; d -= 0.5) {
          const x = p.x + Math.cos(h) * d,
            y = p.y + Math.sin(h) * d,
            room = l.dist(x, y),
            r = Math.min(0.8, room - 0.3);
          if (r < 0.35 || l.known(x, y) || w.floorAt(l, x, y) === "water" || concrete(p.level, x, y)) continue;
          state.swallower.push({ who: p.id, level: p.level, x, y, r, phase: "lie", t: 0, born: now(), near: false });
          return true;
        }
      }
      return false;
    }
    function tickSwallower(m, dt) {
      const S = MOBS.swallower,
        p = w.players[m.who];
      m.t += dt;
      if (!p || p.dead || p.out || p.level !== m.level) return done("swallower", m, false);
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (d < 8) m.near = true;
      if (m.phase === "busy") {
        if (m.t >= S.busy) done("swallower", m, true);
        return;
      }
      // a cataphile who walks onto it: it sags under him and he freezes, not knowing what it is, and three seconds later
      // it shuts on him (Ric, 2026-12-02: "cataphiles can be swallowed too")
      if (m.phase === "lie" || (m.phase === "open" && m.eats)) {
        const c = m.eats
          ? state.cataphiles.find(o => o.id === m.eats)
          : state.cataphiles.find(o => o.level === m.level && Math.hypot(o.x - m.x, o.y - m.y) < m.r);
        if (c && !m.eats) {
          Object.assign(m, { phase: "open", t: 0, eats: c.id });
          Object.assign(c, { phase: "sunk", t: 0, path: [] });
          events.push({ type: "sags", level: m.level, x: m.x, y: m.y, who: null });
          return;
        }
        if (c && m.eats) {
          if (m.t >= S.shut) {
            gulp(c, m);
            Object.assign(m, { phase: "busy", t: 0, eats: null });
          }
          return;
        }
        if (m.eats) {
          Object.assign(m, { phase: "lie", eats: null });
        }
      }
      if (m.phase === "lie") {
        if (d < m.r) {
          Object.assign(m, { phase: "open", t: 0 });
          scared(p);
          events.push({ type: "sags", who: p.id });
          return;
        }
        if (now() - m.born > S.life || d > 30) done("swallower", m, m.near);
        return;
      }
      // open: three seconds, and then it shuts on whoever is on it
      if (m.t < S.shut) return;
      if (d < m.r) {
        swallow(p, m);
        done("swallower", m, false);
        scared(p);
      } else done("swallower", m, true);
    }
    /* It has a cataphile: one to three kinds of what he carried, all of each, lie round its edge, and he is gone below
       (no cataphile lives on the floor under; he is not seen again).
       The ones with him are left to themselves. */
    function gulp(c, m) {
      const S = MOBS.swallower,
        kinds = [...new Set(c.has)],
        n = Math.min(kinds.length, Math.round(span(S.kinds))),
        lost = [];
      for (let k = 0; k < n; k++) {
        const what = kinds.splice(Math.floor(rnd() * kinds.length), 1)[0],
          a = rnd() * 6.283,
          r = m.r + 0.15 + rnd() * 0.2,
          xy = w.settle(w.levels[m.level], m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, 0.06) || [m.x, m.y];
        lost.push(what);
        w.drop1(
          m.level,
          xy[0],
          xy[1],
          what,
          what === "matches" ? { n: 4 } : what === "candle" ? { left: 0.7, lit: false } : {}
        );
      }
      state.cataphiles.splice(state.cataphiles.indexOf(c), 1);
      for (const o of state.cataphiles)
        if (o.lead === c.id || o.id === c.lead || (c.lead && o.lead === c.lead)) o.lead = null;
      events.push({ type: "cataswallowed", level: m.level, x: m.x, y: m.y, lost });
    }
    /* Inside it: five seconds, and then the floor below. */
    function tickInside(p) {
      const S = MOBS.swallower,
        h = p.held;
      if (!h || h.by !== "swallower" || now() < h.until) return;
      p.held = null;
      if (p.dead || p.out) return;
      // on the mechanic's job floors 3 and 4 are under water: it leaves him on the second (works.js)
      const L = Math.min(onTheJob() ? 1 : w.levels.length - 1, p.level + 1),
        l = w.levels[L],
        b = w.box(L);
      let at = null;
      const cx = Math.max(b[0] + 6, Math.min(b[2] - 6, p.x)),
        cy = Math.max(b[1] + 6, Math.min(b[3] - 6, p.y));
      for (let r = 0; r < 90 && !at; r += 1.5)
        for (let k = 0; k < 16 && !at; k++) {
          const a = (k / 16) * 6.283 + r,
            x = cx + Math.cos(a) * r,
            y = cy + Math.sin(a) * r;
          if (l.dist(x, y) > 0.45 && !l.known(x, y) && w.floorAt(l, x, y) !== "water") at = w.settle(l, x, y);
        }
      if (!at) return;
      p.level = L;
      [p.x, p.y] = at;
      p.look = p.body = rnd() * 6.283;
      p.wetFeet = R.wetSteps;
      events.push({ type: "swallowed", who: p.id });
      events.push({ type: "level", who: p.id, level: L });
      w.hurt(p, S.fall, p.look, "swallower");
    }
    /* Something thrown lands on it: it shuts on that and is busy for a minute. */
    function landed(level, x, y) {
      for (const m of state.swallower)
        if (m.level === level && m.phase !== "busy" && Math.hypot(x - m.x, y - m.y) < m.r + 0.1) {
          Object.assign(m, { phase: "busy", t: 0 });
          events.push({ type: "shut", level, x: m.x, y: m.y });
          return true;
        }
      return false;
    }
    /* It has him: 25, five seconds inside (`tickInside`), then he lands a floor down for 10 more. One to three kinds of
       his things, two of each at most (`most`), flashlight included and never the papers, lie round the edge where it was, for a friend
       to find. Nothing says where. */
    function swallow(p, m) {
      const S = MOBS.swallower;
      closeup(p, 51);
      w.putOut(p);
      w.beamOff(p);
      p.lamp = false;
      p.squeeze = false;
      p.crawl = false;
      p.vx = p.vy = p.speed = 0;
      p.into = null;
      const kinds = [...new Set(p.bag.filter(t => !S.keep.includes(t.what)).map(t => t.what))];
      if (!p.torchless && !kinds.includes("flashlight")) kinds.push("flashlight");
      const n = Math.min(kinds.length, Math.round(span(S.kinds))),
        lie = (t, i) => {
          const a = rnd() * 6.283,
            r = m.r + 0.15 + rnd() * 0.2,
            xy = w.settle(w.levels[m.level], m.x + Math.cos(a) * r, m.y + Math.sin(a) * r, 0.06) || [m.x, m.y];
          w.layAt(m.level, xy[0], xy[1], t);
        };
      const took = [];
      for (let k = 0; k < n; k++) {
        const what = kinds.splice(Math.floor(rnd() * kinds.length), 1)[0];
        took.push(what);
        if (what === "flashlight") {
          p.torchless = true;
          lie({ id: "f" + p.id + ":" + Math.floor(now()), what: "flashlight", charge: p.charge });
          continue;
        }
        const all = p.bag.filter(t => t.what === what),
          some = [];
        while (all.length && some.length < S.most) some.push(all.splice(Math.floor(rnd() * all.length), 1)[0]);
        for (const t of some) {
          if (t.id === p.use) p.use = null;
          if (t.lit) t.lit = false;
          p.bag.splice(p.bag.indexOf(t), 1);
          lie(t);
        }
      }
      p.held = { by: "swallower", until: now() + S.inside, struggle: 0 };
      events.push({ type: "inside", who: p.id, took });
      w.hurt(p, S.harm, p.look, "swallower");
    }

    /* ---- the wax man (52) ---- */
    function wax(p, h) {
      if (state.wax.some(m => m.who === p.id)) return false;
      const l = w.levels[p.level];
      let best = null;
      // his own room (Ric, 2026-12-03: "some are in a specific room"): he stands in the roomiest part of his ground, and
      // is there once you come within 30 m of it; facing the way in, so he has to be found
      if (h && h.spot) {
        if (Math.hypot(p.x - h.spot[0], p.y - h.spot[1]) > 30) return false;
        const q = w.settle(l, h.spot[0], h.spot[1]);
        if (!q || flooded(p.level, q[0], q[1])) return false;
        const [x, y] = q;
        state.wax.push({
          who: p.id,
          level: p.level,
          x,
          y,
          dir: Math.atan2(p.y - y, p.x - x),
          phase: "stand",
          born: now(),
          lit: 0,
          seen: -1e9,
          watched: false,
          close: 0,
          path: [],
          think: 0,
          gait: 0,
          drop: 0,
          t: 0,
          found: false,
          room: true
        });
        return true;
      }
      for (let k = 0; k < 24; k++) {
        const a = p.look + (k / 24 - 0.5) * 2.4,
          r = l.ray(p.x, p.y, a, 24);
        if (r >= 12 && (!best || r > best.r)) best = { a, r };
      }
      if (!best) return false;
      const d = Math.min(best.r - 0.6, 22),
        x = p.x + Math.cos(best.a) * d,
        y = p.y + Math.sin(best.a) * d;
      if (l.known(x, y) || l.dist(x, y) < 0.32 || flooded(p.level, x, y)) return false;
      state.wax.push({
        who: p.id,
        level: p.level,
        x,
        y,
        dir: best.a + Math.PI,
        phase: "stand",
        born: now(),
        lit: 0,
        seen: -1e9,
        watched: false,
        close: 0,
        path: [],
        think: 0,
        gait: 0,
        drop: 0,
        t: 0,
        found: false
      });
      return true;
    }
    const watching = m => w.players.some(q => q.level === m.level && !q.out && !q.dead && w.sees(m.x, m.y, q));
    function tickWax(m, dt) {
      const X = MOBS.wax,
        p = w.players[m.who],
        l = w.levels[m.level];
      m.t += dt;
      if (m.phase === "melt") {
        if (m.t > 3) done("wax", m, true);
        return;
      }
      if (!p || p.dead || p.out || p.level !== m.level) return done("wax", m, false);
      const d = Math.hypot(p.x - m.x, p.y - m.y);
      if (now() - m.born > X.life || d > 40) return done("wax", m, now() - m.seen < 60);
      const look = watching(m);
      if (look) m.seen = now();
      // a light held on him, unbroken and within 5 m, for twelve seconds: he softens, sinks and goes out
      const on = d < X.meltAt && w.shone(p, m.x, m.y) > 0.05;
      m.lit = on ? m.lit + dt : 0;
      if (on && !m.found) {
        m.found = true;
        scared(p);
      }
      if (m.lit >= X.melt) {
        Object.assign(m, { phase: "melt", t: 0 });
        events.push({ type: "melted", who: p.id });
        return;
      }
      if (look) {
        // you turn round and he is there
        if (d < X.strike + 0.3 && !m.watched) return strike(m, p);
        m.watched = true;
        m.close = 0;
        return;
      }
      // you looked away: he is one candle's length nearer, and goes on walking while nobody looks
      m.think -= dt;
      if (m.think <= 0 || m.watched) {
        m.think = 0.4;
        m.path = w.route(l, m.x, m.y, p.x, p.y, false, 0.32);
      }
      if (m.watched) {
        m.watched = false;
        let left = X.step;
        while (left > 0 && m.path.length && Math.hypot(p.x - m.x, p.y - m.y) > X.strike) {
          const g = m.path.shift(),
            s = Math.hypot(g[0] - m.x, g[1] - m.y);
          left -= s;
          m.drop += s;
          [m.x, m.y] = g;
          if (m.drop > X.drops) {
            m.drop = 0;
            drip(m);
          }
        }
      } else if (d > X.strike) {
        const went = walk(m, l, dt, X.walk, p);
        m.drop += went;
        if (m.drop > X.drops) {
          m.drop = 0;
          drip(m);
        }
      }
      m.dir = Math.atan2(p.y - m.y, p.x - m.x);
      // right behind him and still not looked at: he does not wait for ever
      if (d <= X.strike) {
        m.close += dt;
        if (m.close > 2.5) strike(m, p);
      } else m.close = 0;
    }
    function drip(m) {
      state.drops.push({ level: m.level, x: m.x + (rnd() - 0.5) * 0.2, y: m.y + (rnd() - 0.5) * 0.2, t: now() });
      if (state.drops.length > 400) state.drops.shift();
    }
    /* One blow, and his light is sealed with wax: at half for five minutes. The close-up only if he never knew. */
    function strike(m, p) {
      w.hurt(p, R.blow, Math.atan2(p.y - m.y, p.x - m.x), "wax");
      p.sealed = now() + MOBS.wax.seal;
      if (now() - m.seen > 30 || p.dead) closeup(p, 52);
      scared(p);
      events.push({ type: "sealed", who: p.id });
      done("wax", m, false);
    }

    /* ---- the small things (57, 59; 58 is sound only, left out) ---- */
    const small = { next: null, used: {} };
    function smallThing(p) {
      const l = w.levels[p.level],
        order = Dm.shuffle(SMALL.slice(), rnd);
      for (const k of order) {
        if (now() - (small.used[k] || -1e9) < (k === "breath" ? MOBS.breathRepeat : MOBS.smallRepeat)) continue;
        // where he is looking, or near it: a tunnel that turns is not a reason for nothing to happen
        for (const h of [p.look, p.look + 0.5, p.look - 0.5, p.look + 1, p.look - 1])
          if (doSmall(k, p, l, h)) {
            small.used[k] = now();
            events.push({ type: "small", who: p.id, what: k });
            return k;
          }
      }
      return null;
    }
    function doSmall(k, p, l, h) {
      if (k === "farlight") return w.farLight(p);
      if (k === "dip") {
        if (w.power(p) <= 0) return false;
        p.dip = now() + 1.1;
        return true;
      }
      if (k === "breath") {
        if (p.level === 0 || w.power(p) <= 0) return false;
        const r = Math.min(2.2, l.ray(p.x, p.y, h, 3) - 0.3);
        if (r < 1) return false;
        state.breath.push({
          level: p.level,
          x: p.x + Math.cos(h) * r,
          y: p.y + Math.sin(h) * r,
          a: h + (Math.PI / 2) * (rnd() < 0.5 ? 1 : -1),
          t: now()
        });
        return true;
      }
      if (k === "chalk") {
        const r = l.ray(p.x, p.y, h, 7);
        if (r < 2.5 || r > 6.5) return false;
        const x = p.x + Math.cos(h) * (r - 0.05),
          y = p.y + Math.sin(h) * (r - 0.05);
        w.marks.push({
          level: p.level,
          x,
          y,
          a: rnd() * 6.283,
          kind: "arrow",
          wall: true,
          by: -1,
          colour: null,
          t: now()
        });
        state.chalk.push({ level: p.level, x, y, t: now() });
        return true;
      }
      if (k === "candles") {
        const r = l.ray(p.x, p.y, h, 14);
        if (r < 9) return false;
        const n = 5,
          row = [];
        for (let i = 0; i < n; i++) {
          const d = 4.5 + i * 1.3,
            x = p.x + Math.cos(h) * d,
            y = p.y + Math.sin(h) * d;
          if (l.dist(x, y) < 0.25) return false;
          row.push({ level: p.level, x, y, out: now() + 2 + (n - 1 - i) * 0.9, gone: now() + 120 });
        }
        state.candles.push(...row);
        return true; // far ones go out first, the nearest last
      }
      if (k === "wetprints") {
        const r = l.ray(p.x, p.y, h, 9);
        if (r < 5) return false;
        const cx = p.x + Math.cos(h) * Math.min(6, r - 1),
          cy = p.y + Math.sin(h) * Math.min(6, r - 1);
        // from the side wall into the middle of the floor, and they stop there
        const s = rnd() < 0.5 ? 1 : -1,
          side = h + (s * Math.PI) / 2,
          wd = l.ray(cx, cy, side, 4),
          a = side + Math.PI;
        if (wd > 3.9) return false;
        for (let i = 0; i < 7; i++) {
          const t = i / 6,
            d = wd * (1 - t) * 0.95,
            x = cx + Math.cos(side) * d + Math.cos(h) * (t - 0.5) * 0.6,
            y = cy + Math.sin(side) * d + Math.sin(h) * (t - 0.5) * 0.6;
          w.prints.push({
            level: p.level,
            x,
            y,
            a,
            side: i % 2 ? 1 : -1,
            t: now() - (6 - i) * 0.5,
            life: 240,
            on: "dust",
            wet: true,
            mud: false,
            bare: true,
            s: i
          });
        }
        return true;
      }
      if (k === "scream") {
        // somebody, far off down a way to the side; you will not find them
        const a = h + (rnd() < 0.5 ? 1 : -1) * (1 + rnd() * 0.8),
          d = 22 + rnd() * 14;
        events.push({
          type: "farscream",
          who: p.id,
          level: p.level,
          x: p.x + Math.cos(a) * d,
          y: p.y + Math.sin(a) * d
        });
        return true;
      }
      if (k === "lamp") {
        // a flashlight on the floor ahead, still on, pointing wherever it fell; a little left in it, and it is yours
        const r = l.ray(p.x, p.y, h, 14);
        if (r < 8) return false;
        const d = 6.5 + rnd() * Math.min(5, r - 7.5),
          x = p.x + Math.cos(h) * d,
          y = p.y + Math.sin(h) * d;
        if (l.dist(x, y) < 0.3) return false;
        w.drop1(p.level, x, y, "flashlight", { charge: 0.1 + rnd() * 0.2, on: true });
        return true;
      }
      if (k === "crossing") {
        // muddy boot prints from wall to wall across the way ahead, just made
        const r = l.ray(p.x, p.y, h, 10);
        if (r < 6) return false;
        const cx = p.x + Math.cos(h) * Math.min(6.5, r - 1),
          cy = p.y + Math.sin(h) * Math.min(6.5, r - 1),
          s = h + Math.PI / 2;
        const a1 = l.ray(cx, cy, s, 4),
          a2 = l.ray(cx, cy, s + Math.PI, 4);
        if (a1 > 3.9 || a2 > 3.9 || a1 + a2 < 1.2) return false;
        const n = Math.max(3, Math.round((a1 + a2) / 0.55));
        for (let i = 0; i <= n; i++) {
          const t = i / n,
            x = cx + Math.cos(s) * (a1 - (a1 + a2) * t) * 0.9,
            y = cy + Math.sin(s) * (a1 - (a1 + a2) * t) * 0.9;
          w.prints.push({
            level: p.level,
            x,
            y,
            a: s + Math.PI,
            side: i % 2 ? 1 : -1,
            t: now() - (n - i) * 0.4,
            life: 300,
            on: "dust",
            wet: false,
            mud: 1,
            s: i
          });
        }
        return true;
      }
      if (k === "myprints") {
        const mine = w.prints
          .filter(f => f.level === p.level && !f.bare && now() - f.t < 90 && Math.hypot(f.x - p.x, f.y - p.y) < 14)
          .slice(-10);
        if (mine.length < 6) return false;
        for (const f of mine) {
          const o = f.a + Math.PI / 2;
          w.prints.push({
            ...f,
            x: f.x + Math.cos(o) * 0.32,
            y: f.y + Math.sin(o) * 0.32,
            a: f.a + Math.PI,
            side: -f.side,
            t: now()
          });
        }
        return true;
      }
      return false;
    }

    /* ---- whose district is whose (the mockup's "Areas") ----
       Drawn when the world starts and kept, so people can learn it: one district each for the Seven and the man
       reading on the second floor, and every bone district on any floor below the first is the wall dead's. Later
       batches add their own residents the same way, without moving these. */
    /* Since 2026-12-02 each has a kind of place made for them (DIRECTION.md: "The residents get places made for them"):
       the Seven and La Voisin and the White Lady the raw ways (not the canyons: their bends are smooth, and the Seven
       must meet a hard corner to overshoot it), the man reading the cellars, the Ankou the galleries,
       and on the fourth floor the Choir and the priest a chapel each (`chapel`, which of the two). */
    // (the Seven left the districts on 2026-12-02: `nests`)
    const RES = {
      reader: { level: 1, ok: c => c.place === "cellars" && c.kind !== "bones" },
      // batch 3: an acolyte walks a district in each part of the second floor; the Ankou the wide galleries of the old workings
      acolyte1: { level: 1, ok: c => c.set === "cata" && c.kind !== "bones" },
      acolyte2: { level: 1, ok: c => c.set === "old" && c.kind !== "bones" },
      ankou: { level: 1, ok: c => c.place === "galleries" && c.kind !== "bones" },
      // batch 4: the washerwoman in two districts of the flooded part, the hooded men in one of the bunkers, the priest
      // in one chapel on the fourth floor
      washer1: { level: 2, ok: c => c.set !== "war" && c.kind !== "bones" },
      washer2: { level: 2, ok: c => c.set !== "war" && c.kind !== "bones" },
      hooded: { level: 2, ok: c => c.set === "war" && c.kind !== "bones" },
      priest: { level: 3, chapel: 1 },
      // and a second priest in the bunkers of the third floor (Ric, 2026-12-02: "3rd floor lol"), with his own demon
      priest2: { level: 2, ok: c => c.set === "war" && c.kind !== "bones" },
      // batch 6: the Choir's hall on the fourth floor, La Voisin's and the White Lady's narrow ways in the old workings
      choir: { level: 3, chapel: 0 },
      operator: { level: 2, ok: c => c.set === "war" && c.kind !== "bones" },
      voisin: { level: 1, ok: c => c.place === "raw" && c.kind !== "bones" },
      lady: { level: 1, ok: c => c.place === "raw" && c.kind !== "bones" }
    };
    /* The man reading's rooms, one for each of his seats (Ric, 2026-12-24: "his room is too big you cant see him when you
       walk in.  he needs to be pretty much the only thing in the room"): he used to take the most open spot near his
       seat, which was often a wide crossing. Small closed rooms with nothing in them, found by tools/reader-rooms.mjs
       and never searched for while the game runs; its --check says whether they still are. Seats 1, 9 and 12 have no
       such room anywhere near, so he does not come there. */
    const READS = {
      reader: [-82.8, -56.6],
      "reader~2": [-116.3, -29.5],
      "reader~3": [-7.5, -135.5],
      "reader~4": [-41.9, -112.9],
      "reader~5": [2.4, 436.3],
      "reader~6": [67.0, 312.5],
      "reader~7": [124.2, -20.6],
      "reader~8": [209.0, -167.4],
      "reader~10": [338.1, 364.9],
      "reader~11": [379.9, 369.5]
    };
    const owned = new Map(),
      seat = {},
      claimed = {},
      grudge = {}; // grudge: floor → until when its cataphiles are rough with you
    const dkey = (L, c) => L + ":" + c.I + "," + c.J;
    function claim(L) {
      if (claimed[L]) return;
      claimed[L] = true;
      seatsKept = {};
      const b = w.box(L),
        seen = new Map();
      // a district is warped by noise round its centre, so each is kept with points that really are in it
      for (let x = b[0]; x < b[2]; x += 9)
        for (let y = b[1]; y < b[3]; y += 9) {
          const c = w.district(L, x, y);
          if (!c) continue;
          const k = dkey(L, c);
          if (!seen.has(k)) seen.set(k, { c, at: [] });
          seen.get(k).at.push([x, y]);
        }
      const all = [...seen.values()]
        .sort((a, b) => a.c.I - b.c.I || a.c.J - b.c.J)
        .map(o => Object.assign(Object.create(o.c), { at: o.at }));
      const Q = w.levels[L].Q,
        chapels = Q && Q.features ? Q.features().filter(f => f.kind === "chapel") : [];
      for (const name in RES) {
        if (RES[name].level !== L) continue;
        // a chapel's resident has the district the chapel is in, and keeps to the chapel itself
        if (RES[name].chapel != null) {
          const f = chapels[RES[name].chapel];
          if (!f) continue;
          const d = w.district(L, f.x, f.y),
            c = Object.assign(Object.create(d), {
              at: [
                [f.x, f.y],
                [f.x + Math.cos(f.a) * 6, f.y + Math.sin(f.a) * 6],
                [f.x - Math.cos(f.a) * 6, f.y - Math.sin(f.a) * 6]
              ]
            });
          owned.set(dkey(L, d), name);
          seat[name] = { level: L, c, key: dkey(L, d), x: f.x, y: f.y, chapel: true };
          continue;
        }
        // anywhere on the floor (it was within 300 m of the middle, so nobody ever met one: DIRECTION.md)
        // and not a sliver: since 2026-12-02 districts there are smaller, and an edge of one may hold no tunnel at all
        // and one the ways run through, where there is one (Ric, 2026-12-03: residents "On the ways people walk")
        const can0 = all.filter(c => RES[name].ok(c) && !owned.has(dkey(L, c)) && c.at.length >= 6),
          onw = can0.filter(c => c.at.length >= 12 && onWays(L, c).length >= 2),
          can = onw.length ? onw : can0; // and not a scrap of one: they need room to live in
        if (!can.length) continue; // (the game goes in h32's second place: in its third, one game's draw and the next's came out nearly alike)
        const c = can[Math.floor(w.h32(L, name.length * 31 + SEAT * 7919, 900) * can.length)];
        owned.set(dkey(L, c), name);
        // seated where the ground is the district's own kind (a district's edges can lie in the floor's other part)
        const good = c.at.filter(([x, y]) => Q.setAt(x, y) === c.set),
          mid = (good.length ? good : c.at)[(good.length ? good : c.at).length >> 1],
          on = onTheWay(L, c, good);
        seat[name] = on
          ? { level: L, c: on.c, key: dkey(L, c), x: on.x, y: on.y }
          : { level: L, c, key: dkey(L, c), x: mid[0], y: mid[1] };
      }
      if (L === 1) copies(L, all, Q);
      for (const id in READS) if (seat[id] && seat[id].level === L) [seat[id].x, seat[id].y] = READS[id];
      nests(L);
      seatsKept = {};
    }
    /* The second floor is mostly lived in (Ric, 2026-12-02: "the empty ground should be mostly full with like maybe 20%
       nothing", and "Copies of everyone"; you do not always meet who lives somewhere, so lived-in ground is not crowded).
       Past the one of each above, nearly every district is given to one of them as well, a copy with a seat of its own
       ("seven~3"), picked from those its kind of place suits: the Seven and the two women where the ways are tight and
       turn hard, the man reading where there are rooms, the Ankou where it is wide, an acolyte anywhere in his part.
       About a district in four is left to nobody (and the wrong part always is); the hum is in some of those. */
    const SUITS = {
        voisin: ["raw", "hagues", "joints", "canyons", "lattice"],
        lady: ["raw", "hagues", "joints", "canyons", "braids"],
        reader: ["cellars", "clumps", "lattice"],
        ankou: ["galleries", "tubes"]
      },
      EMPTY = 0.27;
    function copies(L, all, Q) {
      const n = {};
      for (const c of all) {
        const k = dkey(L, c);
        if (
          owned.has(k) ||
          c.kind === "bones" ||
          c.place === "wrong" ||
          c.at.length < 3 ||
          w.h32(c.I + 77, c.J + 91, SEAT + 1) < EMPTY
        )
          continue;
        const can = Object.keys(SUITS).filter(b => SUITS[b].includes(c.place));
        can.push(c.set === "old" ? "acolyte2" : "acolyte1");
        const b = can[Math.floor(w.h32(c.I + 13, c.J + 17, SEAT + 2) * can.length)],
          id = b + "~" + (n[b] = (n[b] || 0) + 1);
        owned.set(k, id);
        const good = c.at.filter(([x, y]) => Q.setAt(x, y) === c.set),
          at = good.length ? good : c.at,
          mid = at[at.length >> 1],
          on = onTheWay(L, c, good);
        seat[id] = on ? { level: L, c: on.c, key: k, x: on.x, y: on.y } : { level: L, c, key: k, x: mid[0], y: mid[1] };
      }
    }
    /* Each of them and their copies: the seats whose name is theirs. */
    // asked dozens of times a step, and the seats only change when a floor is claimed: kept, and dropped by `claim`
    let seatsKept = {};
    const seatsOf = base =>
      seatsKept[base] || (seatsKept[base] = Object.keys(seat).filter(k => k === base || k.startsWith(base + "~")));
    const kindOf = id => id.split("~")[0];
    function ownerAt(L, x, y) {
      if (L < 1) return null;
      const c = w.district(L, x, y);
      if (!c) return null;
      if (c.kind === "bones") return "walldead";
      claim(L);
      const o = owned.get(dkey(L, c));
      return o ? kindOf(o) : null;
    }
    const sameDistrict = (L, x, y, key) => {
      if (key === "cellar") return true; // the tutorial's own skeleton (page/tutorial.js), on ground that is in no district
      if (key === "crypt") return !!w.inCrypt && w.inCrypt(L, x, y);
      if (key === "crown-wall") return L === 0 && Math.hypot(x - 234, y - 179.3) < 12;
      const c = w.district(L, x, y);
      return !!c && dkey(L, c) === key;
    };
    /* A spot in a district: open by `lo` to `hi` metres, off the surveyed sheet, the best of a few tries. */
    function spotIn(L, key, c, lo, hi, salt, near) {
      const l = w.levels[L];
      let best = null;
      // near the seat first (it is on the ways): the whole district is a hundred metres and more, and trying spots all
      // over it dug every piece of it when somebody came within reach, a second or more at a time (2026-12-04, TODO Bugs)
      // widening out from it (6, 16, 32, 48 m) before the whole district, which the man reading needed most for his room
      if (near && near.x != null)
        for (const R of [6, 16, 32, 48]) {
          for (let n = 0; n < 400; n++) {
            const a = w.h32(n, salt + 5 + R, SEAT + 33) * 6.283,
              d = Math.sqrt(w.h32(salt + 5 + R, n, SEAT + 39)) * R,
              x = near.x + Math.cos(a) * d,
              y = near.y + Math.sin(a) * d,
              f = l.dist(x, y);
            if (f < lo || f > hi || l.known(x, y) || (key && !sameDistrict(L, x, y, key))) continue;
            if (!best || (hi > 5 ? f > best.f : true)) best = { x, y, f };
            if (hi < 5 && best) break;
          }
          if (best) return best;
        }
      for (let n = 0; n < 1500; n++) {
        const o = c.at[Math.floor(w.h32(n, salt + 3, SEAT + 29) * c.at.length)],
          a = w.h32(n, salt, SEAT + 31) * 6.283,
          d = Math.sqrt(w.h32(salt, n, SEAT + 37)) * 9,
          x = o[0] + Math.cos(a) * d,
          y = o[1] + Math.sin(a) * d,
          f = l.dist(x, y);
        if (f < lo || f > hi || l.known(x, y) || (key && !sameDistrict(L, x, y, key))) continue;
        if (!best || (hi > 5 ? f > best.f : true)) best = { x, y, f };
        if (hi < 5 && best) break;
      }
      // a resident kept to the ways (`onTheWay`) who finds no such room by them looks over the whole district
      const whole = Object.getPrototypeOf(c);
      if (!best && whole && Object.prototype.hasOwnProperty.call(whole, "at") && whole.at !== c.at)
        return spotIn(L, key, whole, lo, hi, salt);
      return best;
    }
    /* Whether somebody at seat `own` comes now a player is near (2026-12-04, TODO Bugs, "The game freezes while running
       around"). Each kind asks with its own reach (140 to 180 m), but nobody is stepped further than `MOBS.near` (60 m)
       from a player, so coming any further off showed nothing and only dug the ground round a seat nobody was near, a
       second or more at a time: now nobody comes further than 70 m off, inside the ground the page has dug ahead
       (rules/digger.js, seven pieces out). Between 60 and 70 m each seat waits for its own half second of every eight
       (by where it is, and the world's clock, so every copy of a world agrees), so that coming down a shaft among a
       dozen of them does not make them all, and dig round them all, in the same step. */
    const COME = 70;
    const comes = (own, r) =>
      nearAny(own.level, own.x, own.y, Math.min(r, COME)) &&
      (nearAny(own.level, own.x, own.y, MOBS.near) ||
        Math.floor(w.now() / 0.5) % 16 ===
          Math.floor(w.h32(Math.round(own.x * 10), Math.round(own.y * 10), SEAT + 77) * 16));
    /* Where somebody may soon appear near p: the seats on his floor within 110 m (they come at 70), nearest first; those already dug cost nothing to ask about. Only for digging their
       ground before they need it (rules/digger.js); it changes nothing. */
    function soon(p) {
      if (!p || p.out || p.dead || p.level < 1 || !claimed[p.level]) return [];
      const out = [];
      for (const id in seat) {
        const s = seat[id];
        if (!s || s.level !== p.level) continue;
        const d = Math.hypot(s.x - p.x, s.y - p.y);
        if (d < COME + 40) out.push([d, s.level, s.x, s.y]);
      }
      return out
        .sort((a, b) => a[0] - b[0])
        .slice(0, 24)
        .map(o => [o[1], o[2], o[3]]);
    }
    const nearAny = (L, x, y, r) =>
      w.players.some(q => !q.out && !q.dead && q.level === L && Math.hypot(q.x - x, q.y - y) < r);
    const noise = q => (q.speed > 2 ? "run" : q.speed > 0.9 ? "walk" : q.speed > 0.25 ? "careful" : null);

    /* ---- the ways people walk (TODO "In order" 3; Ric, 2026-12-03: "they need to kinda be in the way of the directions
       your going", and the residents "On the ways people walk") ----
       From each way onto a floor (the shafts from above and below, the foot of the long descent, the fourth floor's
       chapels and workings), the shortest way along the tunnels to its three nearest, on the quarry's own graph of them;
       and the streets and the inspectors' passages, which are walked for themselves. Points every 3 m along all of it.
       From the ground alone, so the same in every game, and never saved. When the prizes and your brother have places
       they become ends here too: multiplayer's routes to the prizes, single player's to him, and in different places
       (Ric: "for multiplayer it will be to whatever object your getting and for singlplayer it will be for your brother",
       "they will be placed in different areas"). Measured by test/meet.mjs. */
    const wayCache = {};
    function ways(L) {
      if (wayCache[L]) return wayCache[L];
      const l = w.levels[L],
        pl = w.plan(L),
        Q = pl.Q,
        pts = [],
        ends = [...(L > 0 ? w.plan(L - 1).shafts : []), ...pl.shafts].map(s => [s.x, s.y]);
      if (L === 1) ends.push(w.rampAt);
      const ins = ends.slice(); // the ways onto the floor, before the chapels and workings join them
      for (const f of Q && Q.features ? Q.features() : []) {
        if (f.kind === "chapel" || f.kind === "working") ends.push([f.x, f.y]);
        if (f.kind === "way")
          for (let t = 0; t <= f.L; t += 3)
            pts.push([f.x0 + ((f.x1 - f.x0) * t) / f.L, f.y0 + ((f.y1 - f.y0) * t) / f.L]);
      }
      if (pl.nodes.size && ends.length > 1) {
        // the graph is on the quarry's straight plan; `lies` puts a point of it where it really is
        const keys = [...pl.nodes.keys()],
          idx = new Map(keys.map((k, i) => [k, i])),
          real = keys.map(k => {
            const a = pl.nodes.get(k).a;
            return Q.lies(a.x, a.y);
          });
        const nearest = (x, y) => {
          let b = 0,
            bd = Infinity;
          for (let i = 0; i < keys.length; i++) {
            const d = Math.hypot(real[i][0] - x, real[i][1] - y);
            if (d < bd) {
              bd = d;
              b = i;
            }
          }
          return b;
        };
        const at = ends.map(e => nearest(e[0], e[1])),
          seg = new Set();
        for (let e = 0; e < ends.length; e++) {
          const from = new Int32Array(keys.length).fill(-2),
            q = [at[e]];
          from[at[e]] = -1;
          for (let n = 0; n < q.length; n++)
            for (const k of pl.nodes.get(keys[q[n]]).to) {
              const j = idx.get(k);
              if (j != null && from[j] === -2) {
                from[j] = q[n];
                q.push(j);
              }
            }
          const others = ends
            .map((o, i) => [i, Math.hypot(o[0] - ends[e][0], o[1] - ends[e][1])])
            .filter(o => o[0] !== e && at[o[0]] !== at[e] && from[at[o[0]]] !== -2)
            .sort((a, b) => a[1] - b[1])
            .slice(0, 3);
          for (const [o] of others)
            for (let j = at[o]; from[j] >= 0; j = from[j]) seg.add(Math.min(j, from[j]) * 1e6 + Math.max(j, from[j]));
        }
        for (const s of seg) {
          const A = pl.nodes.get(keys[Math.floor(s / 1e6)]).a,
            B = pl.nodes.get(keys[s % 1e6]).a,
            n = Math.max(1, Math.ceil(Math.hypot(B.x - A.x, B.y - A.y) / 3));
          for (let k = 0; k <= n; k++) pts.push(Q.lies(A.x + ((B.x - A.x) * k) / n, A.y + ((B.y - A.y) * k) / n));
        }
      }
      // kept on a 10 m grid for asking how far off the nearest is. Nothing here asks the ground itself (`dist`): that
      // digs the whole floor at once, and did, for a minute and a half
      const grid = new Map(),
        cell = (x, y) => Math.floor(x / 10) * 100003 + Math.floor(y / 10),
        kept = pts;
      for (const p of pts) {
        const k = cell(p[0], p[1]);
        (grid.get(k) || grid.set(k, []).get(k)).push(p);
      }
      // the roomiest places, for the wax man: the widest spots on the plan, and the fourth floor's rooms
      const rooms = [];
      for (const v of pl.nodes.values())
        if (v.a.on && v.to.length) rooms.push({ at: Q.lies(v.a.x, v.a.y), r: (v.a.r || 0) + (v.a.room ? 3 : 0) });
      for (const f of Q && Q.features ? Q.features() : [])
        if (f.kind !== "way") rooms.push({ at: [f.x, f.y], r: f.r || 3 });
      const far = (x, y, r = 12) => {
        let b = Infinity;
        const n = Math.ceil(r / 10),
          i0 = Math.floor(x / 10),
          j0 = Math.floor(y / 10);
        for (let j = -n; j <= n; j++)
          for (let i = -n; i <= n; i++)
            for (const p of grid.get((i0 + i) * 100003 + j0 + j) || []) b = Math.min(b, Math.hypot(p[0] - x, p[1] - y));
        return b;
      };
      return (wayCache[L] = { pts: kept, far, rooms, ends, ins });
    }
    /* A district's points that lie on the ways (within 12 m of one, where a body can stand). */
    const onWays = (L, c) => {
      const W = ways(L);
      return c.at.filter(([x, y]) => W.far(x, y) < 12);
    };
    /* Seated on the ways: the resident keeps to the part of its district they run through, and sits nearest them. */
    function onTheWay(L, c, at) {
      const on = onWays(L, c),
        W = ways(L);
      if (on.length < 2) return null;
      let best = on[0];
      for (const p of on) if (W.far(...p) < W.far(...best)) best = p;
      const good = at.length ? on.filter(p => at.includes(p)) : [];
      if (good.length) {
        best = good[0];
        for (const p of good) if (W.far(...p) < W.far(...best)) best = p;
      }
      return { c: Object.assign(Object.create(c), { at: on }), x: best[0], y: best[1] };
    }

    /* ---- the four's own ground (Ric, 2026-12-03: "these need to have an area... not a clock", and "they need to have
       different playstyles, some are roaming some are in a specific room others are hiding") ----
       A district each, most on the ways. The thing roams its ground, the buried man hides in its walls, the swallower
       lies hidden on its floor, the wax man stands in its room. Which suits where is by the kind of place, and which
       district is whose by the ground's own numbers: the same in every game, never saved. */
    const FITS = {
      thing: null,
      buried: ["raw", "hagues", "joints", "canyons", "braids", "tubes", "lattice"],
      swallower: ["galleries", "lattice", "tubes", "cellars", "clumps"],
      wax: ["cellars", "clumps", "lattice", "galleries"]
    };
    const fits = (v, L, c) =>
      (FITS[v] === null || !c.place || FITS[v].includes(c.place)) &&
      (v === "thing"
        ? L >= 1
        : v === "wax"
          ? L >= 1 && !(L === 2 && c.set !== "war")
          : (L === 1 || L === 2) && !(L === 2 && c.set === "war"));
    const hauntCache = {};
    function haunts(L) {
      if (hauntCache[L]) return hauntCache[L];
      const out = new Map(),
        l = w.levels[L],
        b = w.box(L),
        W = ways(L),
        seen = new Map();
      for (let x = b[0]; x < b[2]; x += 9)
        for (let y = b[1]; y < b[3]; y += 9) {
          const c = w.district(L, x, y);
          if (!c) continue;
          const k = dkey(L, c);
          if (!seen.has(k)) seen.set(k, { c, at: [], on: 0, room: null });
          const o = seen.get(k);
          if (!l.known(x, y)) {
            o.at.push([x, y]);
            if (W.far(x, y) < 12) o.on++;
          }
        }
      for (const r of W.rooms) {
        const c = w.district(L, r.at[0], r.at[1]),
          o = c && seen.get(dkey(L, c));
        if (o && !l.known(r.at[0], r.at[1]) && (!o.room || r.r - (W.far(...r.at, 20) < 20 ? 0 : 1) > o.room.s))
          o.room = { at: r.at, s: r.r - (W.far(...r.at, 20) < 20 ? 0 : 1) };
      }
      // never where a way onto the floor comes out: you would meet it at the foot of every ladder (measured: most walkers did)
      const ins = new Set(
        W.ins.map(e => {
          const c = w.district(L, e[0], e[1]);
          return c ? dkey(L, c) : null;
        })
      );
      for (const [k, o] of seen) {
        const c = o.c;
        if (c.kind === "bones" || o.at.length < 2 || ins.has(k)) continue;
        const fit = VISITORS.filter(v => fits(v, L, c));
        if (!fit.length || w.h32(c.I * 5 + L, c.J * 7, SEAT + 600) >= (o.on >= 2 ? MOBS.share.on : MOBS.share.off))
          continue;
        const kind = fit[Math.floor(w.h32(c.I + 3, c.J * 3 + L, SEAT + 601) * fit.length)];
        // the wax man's room: the roomiest place in the district, on the ways if it can be
        const spot = kind === "wax" ? (o.room ? o.room.at : o.at[o.at.length >> 1]) : null;
        if (kind === "wax" && !o.room) continue; // no room in it to stand in
        out.set(k, { kind, key: k, spot, at: o.at });
      }
      return (hauntCache[L] = out);
    }
    function hauntAt(L, x, y) {
      if (L < 1 || !w.levels[L]) return null;
      const c = w.district(L, x, y);
      return c ? haunts(L).get(dkey(L, c)) || null : null;
    }

    /* ---- the Seven (45): a black ball the size of a football in tight tunnels, asleep. Touch it, hit it or shoot it and
       it comes, through anything, at twice your running pace, but it carries its weight: 4 m to get up to speed, and at
       full speed it cannot take a corner, which is where you sometimes get lucky (Ric, 2026-12-02: "swift fast but big
       and soemtimes you get lucky", like the Grievers). It goes at a light it can see from 17 m, else by sound. It cannot
       be killed: three hits of anything and it runs and hides as a ball again, somewhere else. Two minutes without
       finding anybody and it folds up where it is. Since 2026-12-02 it is many, not in districts ("they shouldnt have a
       soper general area"); since 2026-12-07, floors 3 and 4 only: `nests` lays them out the same in every game. ---- */
    function nests(L) {
      if (L < 2 || L > 3 || !w.levels[L]) return;
      const S = MOBS.seven,
        W = ways(L),
        pl = w.plan(L),
        nodes = pl && pl.nodes ? [...pl.nodes.values()] : [];
      // two in three within 8 m of the ways people walk (Ric, 2026-12-03: "in the way of the directions your going"), the
      // rest anywhere: the Seven hide, and it is easily avoided only if you know what it is.
      // Only where each one is to be looked for is decided here, from the ways and the quarry's own plan, digging nothing;
      // the tight spot itself is found near it the first time anybody comes near (`nestAt`). Searching the whole floor's
      // ground for them dug all of it on the way down and froze the game for most of a minute (2026-12-04, TODO Bugs)
      for (let k = 0; k < S.many; k++) {
        const by = k % 3 < 2 && W.pts.length > 0,
          n = nodes.length ? nodes[Math.floor(w.h32(k, L * 11 + 45, SEAT + 450) * nodes.length)] : null;
        const o = by
          ? W.pts[Math.floor(w.h32(k, L * 11 + 46, SEAT + 452) * W.pts.length)]
          : n
            ? pl.Q.lies(n.a.x, n.a.y)
            : null;
        if (!o) continue;
        seat["seven~" + L + "~" + k] = { level: L, x: o[0], y: o[1], ball: true, loose: by ? 8 : 20, k };
      }
    }
    /* Where a nest really is: tight ground (.3 to .9 m to the walls) off the surveyed sheet, near where `nests` put it,
       or near one of a few more of the same kind of place if there is none there. A function of the nest alone, so it
       comes out the same whenever and on whichever copy of the world it is first asked. Gone if there is nowhere. */
    function nestAt(id) {
      const own = seat[id];
      if (!own || !own.loose) return own;
      const L = own.level,
        l = w.levels[L],
        W = ways(L),
        pl = w.plan(L),
        nodes = pl && pl.nodes ? [...pl.nodes.values()] : [];
      for (let t = 0; t < 6; t++) {
        let ox = own.x,
          oy = own.y;
        if (t) {
          const o =
            own.loose === 8
              ? W.pts[Math.floor(w.h32(own.k * 13 + t, L * 11 + 46, SEAT + 455) * W.pts.length)]
              : (n => (n ? pl.Q.lies(n.a.x, n.a.y) : null))(
                  nodes[Math.floor(w.h32(own.k * 13 + t, L * 11 + 45, SEAT + 456) * nodes.length)]
                );
          if (!o) continue;
          ox = o[0];
          oy = o[1];
        }
        for (let n = 0; n < 300; n++) {
          const a = w.h32(L * 7 + t, n + own.k * 1000, SEAT + 453) * 6.283,
            r = Math.sqrt(w.h32(n + own.k * 1000, L * 7 + t, SEAT + 454)) * own.loose,
            x = ox + Math.cos(a) * r,
            y = oy + Math.sin(a) * r,
            f = l.dist(x, y);
          if (f >= 0.3 && f <= 0.9 && !l.known(x, y)) {
            Object.assign(own, { x, y, loose: 0 });
            return own;
          }
        }
      }
      seat[id] = null;
      return null;
    }
    function tickSeven(dt) {
      for (const id of seatsOf("seven")) sevenOne(dt, id);
    }
    const ball = m => m.phase === "sleep" || m.phase === "hide";
    function sevenOne(dt, id) {
      const S = MOBS.seven;
      let own = seat[id];
      if (!own) return;
      let m = state.seven.find(o => o.id === id);
      if (!m) {
        if (!comes(own, 140) || !(own = nestAt(id))) return;
        m = {
          id,
          level: own.level,
          x: own.x,
          y: own.y,
          phase: "sleep",
          v: 0,
          dir: 0,
          t: 0,
          lost: 0,
          path: [],
          think: 0,
          gait: 0,
          left: 0,
          lit: {},
          hits: 0
        };
        state.seven.push(m);
      }
      if (!nearAny(m.level, m.x, m.y, MOBS.near)) return;
      m.t += dt;
      const l = w.levels[m.level];
      if (ball(m)) {
        // a ball wakes to nothing but a foot on it, a hand (`poke`) or a blow (`struck`)
        for (const q of w.players) {
          if (q.level !== m.level || q.out || q.dead || q.climb) continue;
          if (Math.hypot(q.x - m.x, q.y - m.y) < R.body + 0.01) {
            wake7(m, q);
            break;
          }
        } // a foot on the ball itself, not a body brushing past it (Ric, 2026-12-06: "unfurled and kills you without being touched")
        return;
      }
      // unfolding where it lay: it watches which way you go, and comes when the grace is up
      if (m.phase === "rise") {
        sight7(m);
        if (m.t > m.wait) Object.assign(m, { phase: "chase", t: 0, v: 0, think: 0, path: [], went: false });
        return;
      }
      if (m.phase === "relax") {
        if (m.t > S.relax) Object.assign(m, { phase: "chase", t: 0, v: 0 });
        return;
      }
      // hit three times: it runs from whoever hit it last, and curls up somewhere out of the way
      if (m.phase === "run") {
        const q = w.players[m.from];
        m.think -= dt;
        if (m.think <= 0 && q) {
          m.think = 0.4;
          m.path = w.route(l, m.x, m.y, q.x, q.y, true, 0.12);
        }
        m.v = S.top;
        step(m, l, dt, S.top);
        if (m.t > S.run) Object.assign(m, { phase: "hide", t: 0, v: 0, hits: 0, path: [] });
        return;
      }
      // what it goes for: a light it can see, and nothing else. Lost, it goes on the way it last saw you go
      if (sight7(m)) {
        m.lost = 0;
        m.went = false;
        m.tx = m.seen.x;
        m.ty = m.seen.y;
      } else {
        m.lost += dt;
        if (m.lost > S.fold) {
          Object.assign(m, { phase: "sleep", v: 0, hits: 0, path: [] });
          return;
        }
        if (m.tx == null && m.seen) {
          m.tx = m.seen.x;
          m.ty = m.seen.y;
        } // first to where it last saw you
        if (m.seen && !m.went && Math.hypot(m.seen.x - m.x, m.seen.y - m.y) < 0.8) {
          m.went = true;
          const o = onward(l, m.seen);
          m.tx = o[0];
          m.ty = o[1];
          m.think = 0;
        }
      }
      if (m.tx == null) return;
      if (m.phase === "miss") {
        const s = m.v * dt,
          q = w.settle(l, m.x + Math.cos(m.dir) * s, m.y + Math.sin(m.dir) * s, 0.12);
        m.v = Math.max(0, m.v - 7 * dt);
        m.left -= s;
        if (q && s > 0) {
          [m.x, m.y] = q;
          m.gait += s;
        }
        if (m.left <= 0 || m.v < 0.3 || !q) Object.assign(m, { phase: "chase", v: 0 });
        return;
      }
      m.think -= dt;
      if (m.think <= 0) {
        m.think = 0.3;
        m.path = w.route(l, m.x, m.y, m.tx, m.ty, false, 0.12);
      }
      let g = m.path[0];
      while (g && Math.hypot(g[0] - m.x, g[1] - m.y) < 0.3) {
        m.path.shift();
        g = m.path[0];
      }
      if (g) {
        // the way ahead turns hard at speed: it goes on past the opening
        const k = m.path[Math.min(3, m.path.length - 1)],
          want = Math.atan2(k[1] - m.y, k[0] - m.x),
          turn = Math.abs(Math.atan2(Math.sin(want - m.dir), Math.cos(want - m.dir)));
        if (m.v > S.fast && turn > S.corner) {
          const r = l.ray(m.x, m.y, m.dir, 3.2);
          Object.assign(m, {
            phase: "miss",
            left: Math.max(0.3, Math.min(2 + w.h32((m.x * 9) | 0, (m.y * 9) | 0, 5), r - 0.25))
          });
          return;
        }
        m.dir = Math.atan2(g[1] - m.y, g[0] - m.x);
        m.v = Math.min(S.top, m.v + ((S.top * S.top) / (2 * S.ramp)) * dt);
        const L = Math.hypot(g[0] - m.x, g[1] - m.y),
          s = Math.min(L, m.v * dt),
          q = w.settle(l, m.x + Math.cos(m.dir) * s, m.y + Math.sin(m.dir) * s, 0.12);
        if (q) {
          m.gait += Math.hypot(q[0] - m.x, q[1] - m.y);
          [m.x, m.y] = q;
        }
      } else m.v = 0;
      for (const q of w.players)
        if (q.level === m.level && !q.out && !q.dead && !q.climb && Math.hypot(q.x - m.x, q.y - m.y) < 0.6) {
          w.hurt(q, R.blow, Math.atan2(q.y - m.y, q.x - m.x), "seven");
          scared(q);
          Object.assign(m, { phase: "relax", t: 0, v: 0 });
          m.seen = { x: q.x, y: q.y, dir: m.seen ? m.seen.dir : q.look, at: now() };
          break;
        }
    }
    /* What a Seven sees: a light, and only a light (`light` m, a clear line), the nearest. It keeps where it last saw one
       and which way that one was going (`seen.dir`, from where it saw it before), which is where it goes when it loses it. */
    function sight7(m) {
      const S = MOBS.seven;
      let tgt = null,
        best = 1e9;
      for (const q of w.players) {
        if (q.level !== m.level || q.out || q.dead) continue;
        const d = Math.hypot(q.x - m.x, q.y - m.y);
        if (w.shone(q, m.x, m.y) > 0.05) m.lit[q.id] = now();
        if (w.power(q) > 0 && w.lifted(q) > 0.5 && d < S.light && d < best && w.open(m.level, m.x, m.y, q.x, q.y)) {
          best = d;
          tgt = q;
        }
      }
      if (!tgt) return false;
      const o = m.seen,
        mv = o ? Math.hypot(tgt.x - o.x, tgt.y - o.y) : 0;
      m.seen = {
        x: tgt.x,
        y: tgt.y,
        dir: o && mv > 0.3 ? Math.atan2(tgt.y - o.y, tgt.x - o.x) : o ? o.dir : tgt.look,
        at: now()
      };
      return true;
    }
    /* On along the way it saw you go: as far as the ground runs that way (up to `ahead` m), or the nearest way to it that runs. */
    function onward(l, s) {
      let ba = s.dir,
        br = 0;
      for (const off of [0, 0.4, -0.4, 0.8, -0.8, 1.2, -1.2]) {
        const r = l.ray(s.x, s.y, s.dir + off, MOBS.seven.ahead);
        if (r > 3) {
          ba = s.dir + off;
          br = r;
          break;
        }
        if (r > br) {
          br = r;
          ba = s.dir + off;
        }
      }
      const r = Math.max(0, br - 0.3);
      return [s.x + Math.cos(ba) * r, s.y + Math.sin(ba) * r];
    }
    /* A ball within reach to pick up (core.js `nearby` offers it, `use` calls `poke`). */
    const balls = L => state.seven.filter(m => m.level === L && ball(m));
    function poke(p, id) {
      const m = state.seven.find(o => o.id === id);
      if (!m || !ball(m) || m.level !== p.level || Math.hypot(m.x - p.x, m.y - p.y) > MOBS.seven.poke + 0.3)
        return false;
      wake7(m, p);
      return true;
    }
    /* A ball touched, hit or shot: it unfolds and comes. */
    /* Touched, hit or shot: its jump scare, every time (Ric: "thats when it does the jumpscare"), and its screech; it gets
       up where it lies and gives you `grace` s, watching. */
    function wake7(m, q) {
      const S = MOBS.seven;
      Object.assign(m, {
        phase: "rise",
        v: 0,
        t: 0,
        lost: 0,
        path: [],
        hits: 0,
        wait: S.grace[0] + w.rnd() * (S.grace[1] - S.grace[0]),
        tx: null,
        ty: null,
        went: false,
        dir: Math.atan2(q.y - m.y, q.x - m.x),
        seen: { x: q.x, y: q.y, dir: q.look, at: now() }
      });
      scared(q);
      events.push({ type: "closeup", who: q.id, n: 45 });
      events.push({ type: "unfolds", who: q.id, x: m.x, y: m.y, level: m.level });
    }

    /* ---- the wall dead (15): the walls of a bone district. Rubbing them awake is `MOBS.walls.rub`; the
       crown's skull wall (`rise`) and the King (`king`) stand them up without it. Two seconds of running with a shoulder against them, all told in one district (walking a quarter as fast, careful not at all; ten seconds of touching nothing and it is
       forgotten), and they come out: dust at one second, the skulls rattling at one and a half. They go for the nearest
       and stop at the district's edge; a blow each, five kill. A swing knocks one down, and enough of them kill it. When nobody has moved fast in
       there for a minute they walk back and climb in. ---- */
    const touch = new Map();
    /* The King's Crown's crypt (crown.js): taking the crown stands every skeleton in its walls up, and they follow only
       inside the crypt; with nobody left in it they climb back in after fifteen seconds. */
    function rise(p, key, n) {
      touch.set(key, { amount: 0, last: w.now(), fast: w.now(), home: 15 });
      wake(p, key, n);
    }
    /* The King of Thunes, out of his own coffin, and only for whoever chose to look at him (crown.js `use`, "king"). Since
       2026-12-08 (Ric: "an optional, frightening encounter that punishes curiosity, rather than a mandatory boss fight")
       he is a wall dead and nothing more: the same sprite (`bonewalker`), the same blows, rests and half speed, knocked
       down by a swing, and killed like one (2026-12-20). He climbs out over the far side of the coffin (the `out` phase), so the coffin is
       between you and the way out is open, goes for whoever is nearest inside the crypt (`sameDistrict`, key "crypt"),
       and stops at its edge: he never knows who has the crown, never follows a shaft, never comes back. With nobody in
       the crypt for fifteen seconds he walks back and lies down in it again (crown.js draws him there once he is gone
       from `state.bones`). The woken skull's close-up (15) is his every time, even for somebody the wall dead showed it
       to already: it is the price of looking. Until 2026-12-08 taking the crown raised him unseen to hunt its carrier
       across the floors (`kingHunt`, `tickKing`); that hunt is gone. */
    function king(p, x, y) {
      touch.set("crypt", { amount: 0, last: w.now(), fast: w.now(), home: 15 });
      const l = w.levels[p.level],
        a = Math.atan2(y - p.y, x - p.x);
      let q = null;
      for (const r of [0.95, 1.2, 0.75]) if ((q = w.settle(l, x + Math.cos(a) * r, y + Math.sin(a) * r, 0.28))) break;
      if (!q) q = [x + Math.cos(a) * 0.95, y + Math.sin(a) * 0.95];
      state.bones.push({
        level: p.level,
        key: "crypt",
        x: q[0],
        y: q[1],
        hx: q[0],
        hy: q[1],
        dir: a + Math.PI,
        phase: "out",
        t: 0,
        rest: 0,
        path: [],
        think: 0,
        gait: 0,
        s: w.rnd()
      });
      scared(p);
      const f = p.faces || (p.faces = []);
      if (!f.includes(15)) f.push(15);
      events.push({ type: "closeup", who: p.id, n: 15 });
      events.push({ type: "walls", who: p.id });
    }
    function stir(key) {
      const a = touch.get(key);
      if (a) a.fast = w.now();
    }
    function tickWalls(dt) {
      const W = MOBS.walls;
      for (const p of w.players) {
        if (p.out || p.dead || p.level < 1 || ownerAt(p.level, p.x, p.y) !== "walldead") continue;
        const l = w.levels[p.level],
          c = w.district(p.level, p.x, p.y),
          key = dkey(p.level, c);
        const a = touch.get(key) || { amount: 0, last: -1e9, fast: w.now() };
        touch.set(key, a);
        const n = p.hit > 0 ? null : noise(p);
        if (n === "run") a.fast = w.now(); // knocked back is not running
        const against = l.dist(p.x, p.y) < R.body + 0.07,
          rate = W.rub && against ? (n === "run" ? 1 : n === "walk" ? W.walkRate : 0) : 0;
        if (rate) {
          a.amount += rate * dt;
          a.last = w.now();
          if (a.amount > 1 && w.rnd() < dt * 12)
            state.dust.push({
              level: p.level,
              x: p.x + (w.rnd() - 0.5) * 0.6,
              y: p.y + (w.rnd() - 0.5) * 0.6,
              t: w.now(),
              rattle: a.amount > 1.5
            });
        }
        if (w.now() - a.last > W.forget) a.amount = 0;
        if (a.amount >= W.wake && !state.bones.some(b => b.key === key)) {
          a.amount = 0;
          wake(p, key);
        }
      }
      for (let i = state.dust.length; i--;) if (w.now() - state.dust[i].t > 1.5) state.dust.splice(i, 1);
      for (const b of state.bones.slice()) tickBone(b, dt);
    }
    function wake(p, key, many) {
      const l = w.levels[p.level],
        n = many || 3 + Math.floor(w.rnd() * 2),
        wall = key === "crown-wall",
        tries = wall ? 96 : 24;
      let made = 0;
      // The puzzle can face any way on the surveyed first floor: search the whole wall, not just behind the player.
      for (let k = 0; k < tries && made < n; k++) {
        const a = wall ? -Math.PI / 2 + (k / tries) * Math.PI * 2 : p.body + Math.PI + (k / 24 - 0.5) * 5.5,
          d = l.ray(p.x, p.y, a, 6);
        if (d > 5.9 || d < 0.55) continue;
        const hx = p.x + Math.cos(a) * d,
          hy = p.y + Math.sin(a) * d;
        let x = p.x + Math.cos(a) * (d - 0.3),
          y = p.y + Math.sin(a) * (d - 0.3);
        if (state.bones.some(b => b.level === p.level && Math.hypot(b.hx - hx, b.hy - hy) < 0.8)) continue;
        // At an oblique ray, 30 cm back along it may still be inside the wall's shoulder clearance.
        if (wall) {
          const q = w.settle(l, x, y, 0.28);
          if (!q || l.dist(...q) < 0.24) continue;
          [x, y] = q;
        }
        state.bones.push({
          level: p.level,
          key,
          x,
          y,
          hx,
          hy,
          dir: a + Math.PI,
          phase: "out",
          t: 0,
          rest: 0,
          path: [],
          think: 0,
          gait: 0,
          s: w.rnd()
        });
        state.holes.push({ level: p.level, x: hx, y: hy, t: w.now() });
        made++;
      }
      if (made) {
        scared(p);
        closeup(p, 15);
        events.push({ type: "walls", who: p.id });
      }
    }
    function unbone(b) {
      state.bones.splice(state.bones.indexOf(b), 1);
      const h = state.holes.find(o => o.x === b.hx && o.y === b.hy);
      if (h) state.holes.splice(state.holes.indexOf(h), 1);
    }
    function tickBone(b, dt) {
      const W = MOBS.walls,
        l = w.levels[b.level],
        a = touch.get(b.key);
      b.t += dt;
      b.rest = Math.max(0, b.rest - dt);
      if (b.phase === "dead") return; // a heap where it fell, for good
      // nobody alive within `lose` of it on its floor: it is gone, its hole with it (the King is back in his coffin)
      if (!w.players.some(q => !q.out && !q.dead && q.level === b.level && Math.hypot(q.x - b.x, q.y - b.y) <= W.lose))
        return unbone(b);
      if (b.phase === "out") {
        if (b.t > 1) Object.assign(b, { phase: "walk", t: 0 });
        return;
      }
      if (b.phase === "down") {
        if (b.t > W.down) Object.assign(b, { phase: "walk", t: 0 });
        return;
      }
      if (b.phase !== "back" && a && w.now() - a.fast > (a.home || W.home))
        Object.assign(b, { phase: "back", path: [] });
      let tgt = null,
        bd = 1e9;
      if (b.phase === "walk")
        for (const q of w.players) {
          if (q.level !== b.level || q.out || q.dead || !sameDistrict(q.level, q.x, q.y, b.key)) continue;
          const d = Math.hypot(q.x - b.x, q.y - b.y);
          if (d < bd) {
            bd = d;
            tgt = q;
          }
        }
      const gx = b.phase === "back" ? b.hx : tgt ? tgt.x : null,
        gy = b.phase === "back" ? b.hy : tgt ? tgt.y : null;
      if (gx == null) return;
      if (b.phase === "back" && Math.hypot(b.x - b.hx, b.y - b.hy) < 0.75) {
        return unbone(b);
      }
      b.think -= dt;
      if (b.think <= 0) {
        b.think = 0.4;
        b.path = w.route(l, b.x, b.y, gx, gy, false, b.key === "crown-wall" ? 0.2 : 0.24, b.key === "crown-wall");
      }
      let g = b.path[0];
      while (g && Math.hypot(g[0] - b.x, g[1] - b.y) < 0.3) {
        b.path.shift();
        g = b.path[0];
      }
      /* After a blow it stands a second, and it is never faster than half the most the man it is after can run right now
         (Ric, 2026-12-20: "50% of top speed"; it was the cataphiles' 85%), so a hurt man can still get away (Ric, 2026-12-04: "when you get damaged you need to be able
         to run away from the skelitons. like 1 sec between hits") */
      // the route ends a step short of a man who stands still by something: the last of it is straight at him
      if (!g && tgt && bd < 1.2) g = [tgt.x, tgt.y];
      if (b.halt > 0) {
        b.halt -= dt;
        g = null;
      }
      const fast = tgt ? W.slower * w.topSpeed(tgt) : W.speed;
      if (g) {
        const L = Math.hypot(g[0] - b.x, g[1] - b.y),
          s = Math.min(L, fast * dt),
          q = w.settle(l, b.x + ((g[0] - b.x) / L) * s, b.y + ((g[1] - b.y) / L) * s, 0.2);
        if (q) {
          b.gait += Math.hypot(q[0] - b.x, q[1] - b.y);
          b.dir = Math.atan2(g[1] - b.y, g[0] - b.x);
          [b.x, b.y] = q;
        }
      }
      if (tgt && bd < 0.6 && !b.rest && !tgt.climb && !(w.now() - (tgt.boned == null ? -1e9 : tgt.boned) < W.gap)) {
        blow(tgt, W.harm, Math.atan2(tgt.y - b.y, tgt.x - b.x), "walls");
        tgt.boned = w.now();
        b.rest = W.rest;
        b.halt = W.halt;
        scared(tgt);
      }
    }
    /* A swing, a round, or (from core.js `aim`) a dry run that only asks, with `inArc` saying no to everything and no
       weapon, so nothing here may change unless `inArc` said yes. `A` is the weapon: its harm takes health from those who
       have it (Ric, 2026-12-02: "the living have 100, same as you"). */
    const harmOf = A => (A ? A.harm : 0);
    function struck(p, inArc, A) {
      const hit = [],
        H = harmOf(A),
        now = w.now();
      // a skeleton: a hit takes its harm and breaks it apart, now and then leaving a bone behind, and it rebuilds with what
      // it has left; out of health, it stays the heap it fell in (the King too: his coffin stays empty, crown.js `up`)
      for (const b of state.bones)
        if (b.level === p.level && !["down", "off", "dead"].includes(b.phase) && inArc(b.x, b.y, 0.25)) {
          b.hp = (b.hp == null ? MOBS.walls.life : b.hp) - H;
          const dies = b.hp < 1e-9; // shares of 1 leave a crumb
          Object.assign(b, { phase: dies ? "dead" : "down", t: 0 });
          if (dies) events.push({ type: "bonesdie", who: p.id, level: b.level, x: b.x, y: b.y });
          hit.push("bones");
          if (w.rnd() < MOBS.walls.bone)
            w.drop1(
              b.level,
              b.x + (w.rnd() - 0.5) * 0.4,
              b.y + (w.rnd() - 0.5) * 0.4,
              w.rnd() < MOBS.walls.skull ? "skull" : "bone",
              {}
            );
          events.push({ type: "rattle", level: b.level, x: b.x, y: b.y });
        }
      // the Seven: three hits and it runs; a ball hit unfolds
      for (const m of state.seven)
        if (m.level === p.level && inArc(m.x, m.y, ball(m) ? 0.13 : 0.3)) {
          hit.push("seven");
          if (ball(m)) wake7(m, p);
          else if (m.phase !== "run" && ++m.hits >= MOBS.seven.hits) {
            Object.assign(m, { phase: "run", t: 0, from: p.id, path: [], think: 0 });
            events.push({ type: "sevenruns", who: p.id });
          }
        }
      // a cataphile: hurt, he runs, or a rough one fights on until he is under half; killed, he drops what he carried,
      // the ones with him run or come at you, and that floor's cataphiles are rough with you a while
      const K = MOBS.cataphile;
      for (const m of state.cataphiles.slice())
        if (m.level === p.level && inArc(m.x, m.y, 0.25)) {
          hit.push("cataphile");
          m.hp = (m.hp == null ? K.life : m.hp) - H;
          if (m.hp <= 0) {
            state.cataphiles.splice(state.cataphiles.indexOf(m), 1);
            for (const t of m.has)
              w.drop1(
                m.level,
                m.x + (w.rnd() - 0.5) * 0.5,
                m.y + (w.rnd() - 0.5) * 0.5,
                t,
                t === "matches" ? { n: 4 } : t === "candle" ? { left: 0.7, lit: false } : {}
              );
            grudge[m.level] = now + K.grudge;
            events.push({ type: "catadies", who: p.id, level: m.level, x: m.x, y: m.y });
            for (const o of group(m))
              if (o !== m)
                Object.assign(
                  o,
                  o.mood === "rough" || w.rnd() < 0.5
                    ? { phase: "chase", t: 0, at: p.id, path: [], go: 0 }
                    : { phase: "flee", t: 0, from: p.id }
                );
          } else if ((m.mood === "rough" || now < (grudge[m.level] || 0)) && m.hp > K.under) {
            for (const o of group(m))
              if (o.phase !== "flee") Object.assign(o, { phase: "chase", t: 0, at: p.id, path: [], go: 0 });
          } else Object.assign(m, { phase: "flee", t: 0, from: p.id });
        }
      // an acolyte: 100. Killed, his candles and matches; hit, he screams and runs, slowly
      const AC = MOBS.acolyte;
      for (const m of state.acolytes.slice())
        if (m.level === p.level && inArc(m.x, m.y, 0.25)) {
          hit.push("acolyte");
          m.hp = (m.hp == null ? AC.life : m.hp) - H;
          if (m.hp <= 0) killAcolyte(m, p.id);
          else {
            Object.assign(m, { phase: "flee", t: 0, from: p.id, path: [] });
            events.push({ type: "scream", level: m.level, x: m.x, y: m.y });
          }
        }
      // a hooded man: 100. Down dead for an hour, and the first time each is killed his rifle is left where he fell with 4
      // rounds in it (Ric, 2026-12-02: "killing a hooded guy is also suppose to be huge"; once each, or six men coming back
      // every hour would make guns common). Hurt and not dead, he and his partner turn on you.
      for (const m of state.hooded)
        if (!m.dead && m.level === p.level && inArc(m.x, m.y, 0.25)) {
          hit.push("hooded");
          m.hp = (m.hp == null ? 1 : m.hp) - H;
          if (m.hp <= 0) {
            m.dead = now + MOBS.hooded.dead;
            m.hp = 1;
            events.push({ type: "hooddies", who: p.id });
            if (!m.gave) {
              m.gave = true;
              w.drop1(m.level, m.x, m.y, "rifle", { loaded: MOBS.hooded.rounds });
              events.push({ type: "hoodedgun", who: p.id });
            }
          } else
            for (const o of state.hooded)
              if (!o.dead && o.pair === m.pair && o.phase !== "aim")
                Object.assign(o, { phase: "aim", aim: MOBS.hooded.aim, at: p.id });
        }
      // the priest: 100, and killing him sets the Mare on you (while she `haunts`); his demon cannot be hurt, and turns on whoever hits it
      for (const m of state.priest)
        if (m.phase !== "dead" && m.level === p.level && inArc(m.x, m.y, 0.25)) {
          hit.push("priest");
          m.hp = (m.hp == null ? MOBS.priest.life : m.hp) - H;
          if (m.hp <= 0) {
            Object.assign(m, { phase: "dead", t: 0, back: now + MOBS.priest.back });
            for (const d of state.demon)
              if (d.of === m.id && d.phase !== "down") Object.assign(d, { phase: "down", t: 0 });
            haunt(p);
            scared(p);
            events.push({ type: "priestdies", who: p.id });
          }
        }
      for (const d of state.demon)
        if (d.level === p.level && d.phase === "loose" && inArc(d.x, d.y, 0.4)) {
          d.prey = p.id;
          hit.push("demon");
        }
      // the buried man: 300, and friends can hit him while he has one of them
      for (const m of state.buried.slice())
        if (m.level === p.level && (m.phase === "hand" || m.phase === "chase") && inArc(m.x, m.y, 0.3)) {
          hit.push("buried");
          m.hp -= H;
          if (m.hp <= 0) {
            const q = w.players[m.who];
            done("buried", m, true);
            events.push({ type: "buriedies", who: p.id, level: m.level, x: m.x, y: m.y });
            if (q) scared(q);
          }
        }
      // the red ones: a hit knocks one off, and he drops what he took. The one on your own back is knocked off by any swing
      // of yours, wherever you look, but not by a gun; `A` is asked first, so a dry run never sees him in front of you
      for (const m of state.reds)
        if (
          m.level === p.level &&
          !["bolt", "climb"].includes(m.phase) &&
          (m.phase === "on" && m.who === p.id
            ? A && !A.gun && inArc(p.x + Math.cos(p.look) * 0.2, p.y + Math.sin(p.look) * 0.2, 0.1)
            : inArc(m.x, m.y, 0.2))
        ) {
          hit.push("red");
          redHit(m, p);
        }
      // the operator's wire: a blade cuts it, and he goes back to his board to mend it; nothing hurts him
      if (A && A.blade)
        for (const m of state.operator)
          if (m.level === p.level && !m.cut && m.wire.some(([x, y]) => inArc(x, y, 0.05))) {
            hit.push("wire");
            Object.assign(m, { cut: true, phase: "mend", t: 0, path: [] });
            sound("wire-cut", m.level, p.x, p.y);
            events.push({ type: "wirecut", who: p.id });
          }
      // the White Lady is a ghost: try to hurt her and she screams, and the thing comes out at you
      for (const m of state.lady)
        if (m.level === p.level && inArc(m.x, m.y, 0.25)) {
          hit.push("nothing");
          if (now > (m.screamed || 0)) {
            m.screamed = now + 30;
            events.push({ type: "ladyscreams", level: m.level, x: m.x, y: m.y, who: p.id });
            if (w.thing.mode === "gone" && w.place(p)) {
              w.thing.sx = p.x;
              w.thing.sy = p.y;
              w.thing.noticed = true;
            }
          }
        }
      // the Mare riding somebody: a friend can knock it off
      for (const o of state.mares)
        if (o.ride != null && o.ride !== p.id && o.level === p.level && inArc(o.x, o.y, 0.3)) {
          hit.push("mare");
          const q = w.players[o.ride];
          if (q) unride(q);
        }
      // the Choir: hit one and it is a touch, and they sing louder
      for (const m of state.choir)
        if (
          m.level === p.level &&
          (m.phase === "sing" || m.phase === "look") &&
          singers(m).some(([x, y]) => inArc(x, y, 0.2))
        ) {
          hit.push("choir");
          louder(m, p);
        }
      // the Borrowed cannot be hit: he is not there
      for (const m of state.borrowed)
        if (m.who === p.id && !(m.gone > now) && inArc(m.x, m.y, 0.25)) {
          m.gone = now + MOBS.borrowed.through;
          hit.push("nothing");
        }
      return hit;
    }

    /* ---- the man reading (13) and the Mare (47) ----
       He reads in a chalk circle with five candles, in a small bare room (`READS`). Step into the room and he looks up, has
       time to shake his head, and the Mare comes from nowhere, kills him and is gone; it does not touch you. That is all
       of it since 2026-12-24 (`MOBS.mare.haunts`). With haunting on, for
       half an hour to an hour, for whoever was in the room, pieces of it at the very edge of the light: three fingers,
       the edge of the skull, hair, an arm, never twice the same way and further apart as it goes on. At the end it runs
       at you from behind (the sprinting footsteps are sound, so left out), and is gone. He is back two hours later in
       another room. Only those who saw him die see any of it. ---- */
    function tickReader(dt) {
      for (const id of seatsOf("reader")) readerOne(dt, id);
    }
    function readerOne(dt, id) {
      const R2 = MOBS.reader,
        own = seat[id];
      if (!own) return;
      let m = state.reader.find(o => (o.id || "reader") === id);
      if (!m) {
        if (!comes(own, 140)) return;
        if (!READS[id]) {
          seat[id] = null;
          return;
        }
        m = {
          id,
          level: own.level,
          x: own.x,
          y: own.y,
          phase: "reading",
          t: 0,
          back: 0,
          dir: w.rnd() * 6.283,
          turn: 0
        };
        state.reader.push(m);
      }
      m.t += dt;
      if (m.phase === "dead") {
        if (w.now() > m.back) state.reader.splice(state.reader.indexOf(m), 1);
        return;
      }
      if (m.phase === "reading") {
        [m.x, m.y] = [own.x, own.y]; // one in an old save may still be out in a wide place
        for (const q of w.players)
          if (
            q.level === m.level &&
            !q.out &&
            !q.dead &&
            Math.hypot(q.x - m.x, q.y - m.y) < R2.room &&
            w.open(m.level, m.x, m.y, q.x, q.y)
          ) {
            Object.assign(m, { phase: "looks", t: 0, dir: Math.atan2(q.y - m.y, q.x - m.x) });
            break;
          }
        return;
      }
      if (m.phase === "looks") {
        m.turn = Math.sin(m.t * 14) * 0.5;
        if (m.t > R2.look) {
          Object.assign(m, { phase: "mare", t: 0 });
          state.mares.push({
            level: m.level,
            x: m.x - Math.cos(m.dir) * 0.6,
            y: m.y - Math.sin(m.dir) * 0.6,
            dir: m.dir,
            t: w.now(),
            kill: true
          });
        }
        return;
      }
      if (m.phase === "mare" && m.t > R2.mare) {
        Object.assign(m, { phase: "dead", t: 0, back: w.now() + R2.back });
        events.push({ type: "readerdies", level: m.level, x: m.x, y: m.y });
        for (const q of w.players)
          if (
            q.level === m.level &&
            !q.out &&
            !q.dead &&
            Math.hypot(q.x - m.x, q.y - m.y) < 12 &&
            w.open(m.level, m.x, m.y, q.x, q.y)
          ) {
            haunt(q);
            scared(q);
          }
      }
    }
    /* Haunted: pieces of it, then the run at the end. The reader's death, the priest's (`struck`), the table when that comes.
       Ric, 2026-12-02, three things: (1) the pieces wait at the very edge of the light, hiding there, and friends see them
       too: fingers round a corner that curl and slide off, the skull leaning in and ducking back, a face that peeks and
       pulls away, hair, an arm; a beam put square on one and it is gone. (2) "i love that it only hurts you in the dark":
       stand still with no light and it rides you (`ride`): you cannot move, it takes 5 a second, E again and again finds
       your switch, and a friend can hit it off you. (3) at the end it runs at you from behind: turn and light it in time
       and it shatters, and that is the end of it; too late, and it takes 50 and starts again. */
    const PIECES = ["fingers", "skull", "hair", "arm", "peek", "curl", "slide"];
    function haunt(q) {
      if (!MOBS.mare.haunts) return;
      const R2 = MOBS.reader,
        n = Math.round(span(R2.pieces)),
        until = w.now() + span(R2.haunt);
      q.mare = { until, left: n, next: w.now() + 40 + w.rnd() * 80, sides: [], still: 0, calm: 0 };
    }
    const offBeam = (q, x, y) => {
      const a = Math.atan2(y - q.y, x - q.x) - q.look;
      return Math.abs(Math.atan2(Math.sin(a), Math.cos(a)));
    };
    const litUp = (q, x, y) =>
      w.power(q) > 0 &&
      w.lifted(q) > 0.5 &&
      offBeam(q, x, y) < R.beamEdge * MOBS.mare.gone &&
      Math.hypot(x - q.x, y - q.y) < w.reachOf(q) + 0.5 &&
      w.open(q.level, q.x, q.y, x, y);
    function unride(q) {
      if (q.held && q.held.by === "mare") q.held = null;
      for (let i = state.mares.length; i--;) if (state.mares[i].ride === q.id) state.mares.splice(i, 1);
      if (q.mare) {
        q.mare.still = 0;
        q.mare.calm = w.now() + MOBS.mare.again;
      }
      events.push({ type: "mareoff", who: q.id });
    }
    function tickHaunts(dt) {
      const R2 = MOBS.reader,
        M = MOBS.mare;
      // switched off: whoever an old save has haunted is let go
      if (!M.haunts) {
        for (const q of w.players) {
          if (q.held && q.held.by === "mare") unride(q);
          if (q.mare) q.mare = null;
        }
        state.pieces.length = 0;
        for (let i = state.mares.length; i--;) if (!state.mares[i].kill) state.mares.splice(i, 1);
      }
      for (const q of w.players) {
        const h = q.mare;
        if (!h || q.out || q.dead) {
          if (q.held && q.held.by === "mare") unride(q);
          continue;
        }
        if (h.left > 0 && w.now() >= h.next && w.power(q) > 0 && w.lifted(q) > 0.5) {
          // at the very edge of the light, never twice from the same side; the gaps grow
          const side = [-1, 1].find(s => h.sides[h.sides.length - 1] !== s) || 1,
            a = q.look + side * R.beamEdge * (0.8 + 0.2 * w.rnd()),
            d = Math.min(w.reachOf(q) - 0.2, w.levels[q.level].ray(q.x, q.y, a, 6) - 0.15);
          if (d > 1.2) {
            state.pieces.push({
              who: q.id,
              level: q.level,
              x: q.x + Math.cos(a) * d,
              y: q.y + Math.sin(a) * d,
              a: a + Math.PI,
              side,
              kind: PIECES[Math.floor(w.rnd() * PIECES.length)],
              t: w.now()
            });
            h.sides.push(side);
            h.left--;
            const gap = (h.until - w.now()) / (h.left + 1);
            h.next = w.now() + gap * (0.7 + 0.6 * w.rnd());
            events.push({ type: "piece", who: q.id });
          } else h.next = w.now() + 5;
        }
        // (2) in the dark, standing still: it rides you
        const dark = w.lightOf(q) <= 0 && !w.lightsNear(q, 2.5);
        if (q.held && q.held.by === "mare") {
          const r = q.held;
          if (!dark) {
            unride(q);
            continue;
          }
          r.hurt = (r.hurt || 0) + dt;
          if (r.hurt >= 1) {
            r.hurt -= 1;
            w.hurt(q, M.ride, q.look + Math.PI, "mare");
            if (q.dead) {
              closeup(q, 47);
              unride(q);
              continue;
            }
            q.held = r;
          }
          r.struggle = Math.max(0, (r.struggle || 0) - dt * 0.15);
          if (r.struggle >= 1) {
            if (w.cellOf(q) > 0 && !(q.dark > w.now())) w.beamOn(q);
            events.push({ type: "foundswitch", who: q.id, lit: w.cellOf(q) > 0 });
            unride(q);
          }
          continue;
        }
        if (!h.ran && dark && q.speed < 0.2 && !q.held && w.now() > (h.calm || 0)) {
          h.still = (h.still || 0) + dt;
          if (h.still >= M.still) {
            q.held = { by: "mare", struggle: 0, hurt: 0 };
            q.vx = q.vy = 0;
            q.into = null;
            state.mares.push({
              level: q.level,
              x: q.x - Math.cos(q.look) * 0.25,
              y: q.y - Math.sin(q.look) * 0.25,
              dir: q.look,
              t: w.now(),
              ride: q.id
            });
            scared(q);
            events.push({ type: "mareride", who: q.id });
          }
        } else h.still = 0;
        // (3) the run, from behind
        if (h.left <= 0 && w.now() >= Math.min(h.next, h.until) && !h.ran && !q.held) {
          h.ran = true;
          // from behind, or as near behind as has room to run: with your back to a wall it began inside you, and your own
          // light shattered it at once (found 2026-12-03, when the man reading moved onto the ways)
          let a = q.look + Math.PI,
            d = Math.min(8, w.levels[q.level].ray(q.x, q.y, a, 9) - 0.3);
          for (let k = 1; k <= 6 && d < 2; k++)
            for (const s of [1, -1]) {
              const b = q.look + Math.PI + s * k * 0.35,
                e = Math.min(8, w.levels[q.level].ray(q.x, q.y, b, 9) - 0.3);
              if (e > d) {
                a = b;
                d = e;
              }
            }
          state.mares.push({
            level: q.level,
            x: q.x + Math.cos(a) * d,
            y: q.y + Math.sin(a) * d,
            dir: a + Math.PI,
            t: w.now(),
            run: q.id,
            from: [q.x + Math.cos(a) * d, q.y + Math.sin(a) * d]
          });
          events.push({ type: "marecomes", who: q.id });
        }
      }
      // a beam put square on a piece and it is gone; otherwise it waits, and goes
      for (let i = state.pieces.length; i--;) {
        const o = state.pieces[i],
          q = w.players[o.who];
        if (!q || q.level !== o.level || Math.hypot(q.x - o.x, q.y - o.y) < 2) {
          state.pieces.splice(i, 1);
          continue;
        }
        if (
          w.players.some(r => r.level === o.level && !r.out && !r.dead && litUp(r, o.x, o.y)) &&
          w.now() - o.t > 0.15
        ) {
          state.pieces.splice(i, 1);
          events.push({ type: "piecegone", who: q.id, level: o.level, x: o.x, y: o.y });
          continue;
        }
        if (w.now() - o.t > R2.show) state.pieces.splice(i, 1);
      }
      for (let i = state.mares.length; i--;) {
        const o = state.mares[i];
        if (o.ride != null) {
          const q = w.players[o.ride];
          if (!q || !q.held || q.held.by !== "mare") {
            state.mares.splice(i, 1);
            continue;
          }
          o.x = q.x - Math.cos(q.look) * 0.25;
          o.y = q.y - Math.sin(q.look) * 0.25;
          o.dir = q.look;
          continue;
        }
        if (o.run != null) {
          const q = w.players[o.run],
            u = Math.min(1, (w.now() - o.t) / R2.run);
          if (!q || q.dead || q.out || q.level !== o.level) {
            state.mares.splice(i, 1);
            continue;
          }
          o.x = o.from[0] + (q.x - o.from[0]) * u;
          o.y = o.from[1] + (q.y - o.from[1]) * u;
          o.dir = Math.atan2(q.y - o.y, q.x - o.x);
          // turned and lit in time: it shatters, and it is over
          // (not once it is on you: within half a metre which way it lies means nothing, and its last frame read as lit)
          if (
            u > 0.1 &&
            Math.hypot(q.x - o.x, q.y - o.y) > 0.5 &&
            w.players.some(r => r.level === o.level && !r.out && !r.dead && litUp(r, o.x, o.y))
          ) {
            q.mare = null;
            scared(q);
            events.push({ type: "mareshatters", who: q.id, level: o.level, x: o.x, y: o.y });
            state.mares.splice(i, 1);
            continue;
          }
          if (u >= 1) {
            closeup(q, 47);
            w.hurt(q, M.miss, o.dir, "mare");
            scared(q);
            events.push({ type: "mareran", who: q.id });
            state.mares.splice(i, 1);
            if (!q.dead) haunt(q);
            else q.mare = null;
          }
        } else if (w.now() - o.t > MOBS.reader.mare + 0.2) state.mares.splice(i, 1);
      }
    }

    /* ---- walking about, for those who keep to a district: a reachable open spot near by, in it ---- */
    function wander(m, l, key, far = 12) {
      for (let n = 0; n < 12; n++) {
        const a = w.rnd() * 6.283,
          d = 4 + w.rnd() * far,
          x = m.x + Math.cos(a) * d,
          y = m.y + Math.sin(a) * d;
        if (l.dist(x, y) < 0.5 || l.known(x, y) || (key && !sameDistrict(m.level, x, y, key))) continue;
        const path = w.route(l, m.x, m.y, x, y, false);
        if (path.length > 3) {
          m.path = path;
          return true;
        }
      }
      return false;
    }
    function step(m, l, dt, v) {
      let g = m.path[0];
      while (g && Math.hypot(g[0] - m.x, g[1] - m.y) < 0.25) {
        m.path.shift();
        g = m.path[0];
      }
      if (!g) return 0;
      const L = Math.hypot(g[0] - m.x, g[1] - m.y),
        s = Math.min(L, v * dt),
        q = w.settle(l, m.x + ((g[0] - m.x) / L) * s, m.y + ((g[1] - m.y) / L) * s, 0.2);
      if (!q) {
        m.path = [];
        return 0;
      }
      const went = Math.hypot(q[0] - m.x, q[1] - m.y);
      m.dir = Math.atan2(g[1] - m.y, g[0] - m.x);
      [m.x, m.y] = q;
      m.gait = (m.gait || 0) + went;
      return went;
    }

    /* ---- cataphiles (1): alive, on the first floor and in the lower quarry of the second. They come alone or two or
       three together, walk the tunnels (the surveyed sheet too), sit with candles and go home. Stand still by one,
       looking at him, and he points a whole arm toward the nearest way up, right about two times in three. Each group
       has a mood: some trade (E: what he would give and for what; E again and it changes hands), some ignore you, and on
       the second floor some are rough and come at you. Some carry nothing. Swing at one and he runs. Their talk is
       sound, so left out. Until 2026-12-02 they hardly moved: on the sheet they walked only straight lines a ray could
       see, on the second floor the route they asked for refused the surveyed ground they stood on, and one try at
       arriving every 20 s mostly landed in rock (measured: one in three minutes on the first floor, none on the second). */
    const pickW = T => {
      let all = 0;
      for (const k in T) all += T[k];
      let t = w.rnd() * all;
      for (const k in T) {
        t -= T[k];
        if (t < 0) return k;
      }
      return null;
    };
    function cataphile(L, x, y, a, mood, lead) {
      const K = MOBS.cataphile,
        has = [];
      if (w.rnd() >= K.empty) {
        const n = w.rnd() < 0.35 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const t = pickW(K.has);
          if (!has.includes(t)) has.push(t);
        }
      }
      let wants = pickW(K.wants);
      if (has.includes(wants)) wants = "bone";
      const m = {
        id: "c" + Math.floor(w.rnd() * 1e9),
        level: L,
        x,
        y,
        dir: a,
        phase: "walk",
        t: 0,
        path: [],
        gait: 0,
        s: w.rnd(),
        sit: 0,
        coat: Math.floor(w.rnd() * 4),
        next: 0,
        mood,
        lead,
        has,
        wants,
        arm: has.find(t => w.RULES.arms[t]) || null,
        swing: 0,
        rest: 0,
        calm: 0,
        offer: null,
        go: 0,
        at: null,
        watched: 0,
        pointed: 0
      };
      state.cataphiles.push(m);
      return m;
    }
    function tickCataphiles(dt) {
      const K = MOBS.cataphile,
        now = w.now();
      for (const L of [0, 1]) {
        const here = w.players.filter(q => q.level === L && !q.out && !q.dead);
        if (!here.length) continue;
        const l = w.levels[L];
        // now and then a few more, out of sight, somewhere they could have come from
        if (state.cataphiles.filter(m => m.level === L).length < K.n && w.rnd() < dt / K.come) {
          const q = here[Math.floor(w.rnd() * here.length)];
          for (let n = 0; n < 30; n++) {
            const a = w.rnd() * 6.283,
              d = 25 + w.rnd() * 35,
              x = q.x + Math.cos(a) * d,
              y = q.y + Math.sin(a) * d;
            if (
              l.dist(x, y) < 0.6 ||
              (L > 0 && concrete(L, x, y)) ||
              here.some(o => Math.hypot(o.x - x, o.y - y) < 25 || w.open(L, o.x, o.y, x, y))
            )
              continue;
            const g = w.rnd(),
              size = g < K.group[0] ? 1 : g < K.group[0] + K.group[1] ? 2 : 3;
            let mood = pickW(K.mood);
            if (mood === "rough" && L === 0) mood = "ignore";
            const head = cataphile(L, x, y, a, mood, null);
            for (let k = 1; k < size; k++) {
              const b = a + (w.rnd() - 0.5) * 3,
                at = w.settle(l, x - Math.cos(b) * (0.8 + k * 0.4), y - Math.sin(b) * (0.8 + k * 0.4), 0.22);
              if (at) cataphile(L, at[0], at[1], a, mood, head.id);
            }
            break;
          }
        }
      }
      for (const m of state.cataphiles.slice()) {
        const l = w.levels[m.level];
        m.t += dt;
        m.rest = Math.max(0, m.rest - dt);
        m.swing = Math.max(0, m.swing - dt);
        if (!nearAny(m.level, m.x, m.y, K.home)) {
          state.cataphiles.splice(state.cataphiles.indexOf(m), 1);
          continue;
        } // gone home
        if (m.phase === "sunk") {
          if (!state.swallower.some(o => o.eats === m.id)) Object.assign(m, { phase: "walk", t: 0 });
          continue;
        } // standing frozen on the swallower
        if (m.phase === "flee") {
          const q = w.players.find(o => o.id === m.from);
          if (q) {
            const a = Math.atan2(m.y - q.y, m.x - q.x),
              r = l.ray(m.x, m.y, a, 1),
              s = Math.min(r - 0.3, K.flee * dt);
            if (s > 0) {
              m.x += Math.cos(a) * s;
              m.y += Math.sin(a) * s;
              m.dir = a;
              m.gait += s;
            }
          }
          if (m.t > 6) state.cataphiles.splice(state.cataphiles.indexOf(m), 1);
          continue;
        }
        if (m.phase === "chase") {
          chase(m, l, dt);
          continue;
        }
        if (m.phase === "point") {
          if (m.t > K.point) Object.assign(m, { phase: "walk", t: 0, point: null });
          continue;
        }
        if (m.phase === "talk") {
          const q = m.offer && w.players.find(o => o.id === m.offer.who);
          if (q) m.dir = Math.atan2(q.y - m.y, q.x - m.x);
          if (!m.offer || now > m.offer.until) Object.assign(m, { phase: "walk", t: 0, offer: null });
          continue;
        }
        // a rough one who sees somebody near comes for him, and whoever he is with comes too
        if ((m.mood === "rough" || now < (grudge[m.level] || 0)) && now > m.calm) {
          const q = w.players.find(
            o =>
              o.level === m.level &&
              !o.out &&
              !o.dead &&
              !o.climb &&
              Math.hypot(o.x - m.x, o.y - m.y) < K.sees &&
              w.sees(m.x, m.y, o)
          );
          if (q) {
            for (const o of group(m))
              if (o.phase !== "flee") Object.assign(o, { phase: "chase", t: 0, at: q.id, path: [], go: 0 });
            events.push({ type: "cataangry", who: q.id });
            continue;
          }
        }
        // somebody stopped by him and looking at him: he points the way up, once while they stay (not the rough ones)
        const q =
          m.mood !== "rough" &&
          !(now < (grudge[m.level] || 0)) &&
          w.players.find(
            o =>
              o.level === m.level &&
              !o.out &&
              !o.dead &&
              o.speed < 0.2 &&
              Math.hypot(o.x - m.x, o.y - m.y) < 2.5 &&
              w.sees(m.x, m.y, o)
          );
        if (q) {
          m.watched += dt;
          if (m.watched > 1 && !m.pointed) {
            const up = w.wayUp(m.level, m.x, m.y),
              a = up && w.rnd() < K.right ? Math.atan2(up[1] - m.y, up[0] - m.x) : w.rnd() * 6.283;
            Object.assign(m, { phase: "point", t: 0, point: a, dir: a, watched: 0, pointed: 1 });
            events.push({ type: "points", who: q.id, a });
            continue;
          }
        } else {
          m.watched = 0;
          m.pointed = 0;
        }
        // one who came with somebody keeps by him: walks up behind when left, waits (or sits) when close
        const head = m.lead && state.cataphiles.find(o => o.id === m.lead && o.level === m.level && o.phase !== "flee");
        if (m.lead && !head) m.lead = null;
        if (head) {
          const d = Math.hypot(head.x - m.x, head.y - m.y);
          if (d > 2.2) {
            if (!m.path.length || now > m.go) {
              m.go = now + 1;
              m.path = w.route(l, m.x, m.y, head.x, head.y, false, 0.24, true);
            }
            if (m.phase !== "walk") Object.assign(m, { phase: "walk", t: 0 });
            step(m, l, dt, K.walk * 1.2);
          } else {
            m.path = [];
            const sit = head.phase === "sit";
            if (m.phase !== (sit ? "sit" : "wait")) Object.assign(m, { phase: sit ? "sit" : "wait", t: 0, sit: 1e9 });
            if (!sit) m.dir = head.dir;
          }
          continue;
        }
        if (m.phase === "sit") {
          if (m.t > m.sit) Object.assign(m, { phase: "walk", t: 0 });
          continue;
        }
        if (m.phase === "wait") Object.assign(m, { phase: "walk", t: 0 });
        if (!m.path.length) {
          if (m.t > 8 && w.rnd() < 0.3) {
            Object.assign(m, { phase: "sit", t: 0, sit: span(K.sit) });
            continue;
          }
          roam(m, l);
        }
        step(m, l, dt, K.walk);
      }
    }
    const group = m => {
      const h = m.lead || m.id;
      return state.cataphiles.filter(o => o.id === h || o.lead === h);
    };
    /* Walking about: on down the way he was going, as a rule, to somewhere he can get to a few metres to a dozen off. */
    function roam(m, l) {
      for (let n = 0; n < 12; n++) {
        const a = m.dir + (w.rnd() - 0.5) * (n < 6 ? 2.4 : 6.283),
          d = 5 + w.rnd() * 9,
          x = m.x + Math.cos(a) * d,
          y = m.y + Math.sin(a) * d;
        if (l.dist(x, y) < 0.5) continue;
        const path = w.route(l, m.x, m.y, x, y, false, 0.24, true);
        if (path.length > 6) {
          m.path = path;
          return true;
        }
      }
      return false;
    }
    /* A rough one after somebody: closes, strikes when near, gives up when it has gone on too long or he has lost him.
       Hit him and he runs (in `strike`). */
    function chase(m, l, dt) {
      const K = MOBS.cataphile,
        now = w.now(),
        q = w.players.find(o => o.id === m.at),
        d = q ? Math.hypot(q.x - m.x, q.y - m.y) : Infinity;
      if (!q || q.level !== m.level || q.out || q.dead || m.t > K.chase || d > K.lose) {
        for (const o of group(m))
          if (o.phase === "chase") Object.assign(o, { phase: "walk", t: 0, path: [], at: null, calm: now + K.calm });
        return;
      }
      m.dir = Math.atan2(q.y - m.y, q.x - m.x);
      if (d < 0.85) {
        if (!m.rest && !q.climb) {
          const A = m.arm && w.RULES.arms[m.arm];
          w.hurt(q, A ? A.harm * 0.6 : K.blow, Math.atan2(q.y - m.y, q.x - m.x), "cataphile");
          m.rest = K.rest;
          m.swing = A ? A.wind + A.rest : 0;
          events.push({ type: "catahit", who: q.id });
        }
        return;
      }
      if (!m.path.length || now > m.go) {
        m.go = now + 0.7;
        m.path = w.route(l, m.x, m.y, q.x, q.y, false, 0.24, true);
      }
      step(m, l, dt, Math.min(K.run, K.slower * w.topSpeed(q)));
    }
    /* E by a cataphile: what he says, and a second E while his offer stands takes it. */
    function bargain(p, m) {
      const K = MOBS.cataphile,
        now = w.now();
      if (m.mood !== "trade") {
        events.push({ type: "cataignore", who: p.id });
        return "ignored";
      }
      const give = m.has[0],
        want = m.wants,
        hasIt = !!want && p.bag.some(t => t.what === want && t.id !== p.use);
      if (!want) {
        events.push({ type: "catadone", who: p.id });
        return "nothing";
      }
      if (!give) {
        events.push({ type: "cataempty", who: p.id });
        return "nothing";
      }
      if (m.offer && m.offer.who === p.id && now <= m.offer.until && hasIt) {
        if (!w.trade(p, want, give)) {
          events.push({ type: "full", who: p.id });
          return "full";
        }
        m.has.shift();
        m.wants = null;
        m.arm = m.has.find(t => w.RULES.arms[t]) || null;
        Object.assign(m, { offer: null, phase: "walk", t: 0 });
        events.push({ type: "traded", who: p.id, gave: want, got: give });
        return "traded";
      }
      Object.assign(m, { phase: "talk", t: 0, path: [], offer: { who: p.id, until: now + K.deal } });
      events.push({ type: "cataoffer", who: p.id, give, want, can: hasIt });
      return "offer";
    }
    /* The cataphile E would speak to: the nearest within 2.5 m who can see him, not running and not after him. */
    function cataBy(p) {
      let b = null,
        bd = 2.5;
      for (const m of state.cataphiles) {
        if (m.level !== p.level || m.phase === "flee" || m.phase === "chase") continue;
        const d = Math.hypot(m.x - p.x, m.y - p.y);
        if (d < bd && w.sees(m.x, m.y, p)) {
          bd = d;
          b = m;
        }
      }
      return b;
    }

    /* ---- the acolyte (14): brown habit, the hood a hole, a tray of candles. Walks a long round of his district lighting
       candles in the niches, each burning twenty minutes, so the trail says how long ago he passed. Hears at two thirds
       of the usual distances, and his eyes are bandaged: a light means nothing. Heard once, he pinches out the candle
       and listens half a minute; heard again, he screams, and what is down there knows where you are (the scream is a
       sound, left out; what it does is not: the thing comes). Kill one and there is one candle on him. ---- */
    function tickAcolytes(dt) {
      const A = MOBS.acolyte,
        H = MOBS.seven.hear;
      // Keep their districts reserved and let any candles already placed in a saved run burn out.
      if (!A.off)
        for (const name of [...seatsOf("acolyte1"), ...seatsOf("acolyte2")]) {
          const own = seat[name];
          if (!own) continue;
          let m = state.acolytes.find(o => o.name === name);
          if (!m) {
            if (!comes(own, 160) || (own.dead && w.now() < own.dead)) continue;
            const at = spotIn(own.level, own.key, own.c, 0.6, 9, 14 + name.length, own);
            if (!at) {
              seat[name] = null;
              continue;
            }
            m = {
              name,
              level: own.level,
              key: own.key,
              x: at.x,
              y: at.y,
              dir: 0,
              phase: "round",
              t: 0,
              path: [],
              gait: 0,
              lit: 0,
              hp: A.life
            };
            state.acolytes.push(m);
          }
          if (!nearAny(m.level, m.x, m.y, MOBS.near)) continue;
          const l = w.levels[m.level];
          m.t += dt;
          let heard = null;
          for (const q of w.players) {
            if (q.level !== m.level || q.out || q.dead) continue;
            const n = noise(q);
            if (n && Math.hypot(q.x - m.x, q.y - m.y) < H[n] * A.hear) heard = q;
          }
          if (m.phase === "flee") {
            const q = w.players[m.from];
            if (q) {
              if (!m.path.length || m.t % 1 < dt) m.path = w.route(l, m.x, m.y, q.x, q.y, true);
              step(m, l, dt, A.flee);
            }
            if (m.t > A.fled) Object.assign(m, { phase: "round", t: 0, path: [] });
            continue;
          }
          // he screamed and it is coming: it goes to him first, and when it gets there he is dead
          if (m.phase === "doomed") {
            const T = w.thing;
            if (T.mode !== "gone" && T.level === m.level && Math.hypot(T.x - m.x, T.y - m.y) < 1.1) {
              killAcolyte(m, null);
              events.push({ type: "thingfeeds", level: m.level, x: m.x, y: m.y });
              continue;
            }
            if (T.mode === "gone" || m.t > A.doomed) {
              if (T.first && Math.hypot(T.first[0] - m.x, T.first[1] - m.y) < 0.1) T.first = null;
              Object.assign(m, { phase: "round", t: 0 });
            }
            continue;
          }
          if (m.phase === "round") {
            if (heard) {
              Object.assign(m, { phase: "listen", t: 0, by: heard.id });
              const c = state.niches
                .filter(o => o.level === m.level && !o.out)
                .sort((a, b) => Math.hypot(a.x - m.x, a.y - m.y) - Math.hypot(b.x - m.x, b.y - m.y))[0];
              if (c && Math.hypot(c.x - m.x, c.y - m.y) < 2) c.out = w.now();
              continue;
            }
            if (!m.path.length) wander(m, l, m.key, 14);
            m.lit += step(m, l, dt, A.walk);
            if (m.lit > A.every) {
              m.lit = 0;
              let best = null;
              for (let k = 0; k < 12; k++) {
                const a = (k / 12) * 6.283,
                  d = l.ray(m.x, m.y, a, 1.3);
                if (d < 1.25 && (!best || d < best.d)) best = { a, d };
              }
              if (best) {
                state.niches.push({
                  level: m.level,
                  x: m.x + Math.cos(best.a) * (best.d - 0.08),
                  y: m.y + Math.sin(best.a) * (best.d - 0.08),
                  t: w.now(),
                  out: 0
                });
                if (state.niches.length > 300) state.niches.shift();
              }
            }
          } else if (m.phase === "listen") {
            // heard again: he screams, and the thing comes, kills him, and goes for you; and the light does not send it off
            // the first time (Ric, 2026-12-02)
            if (heard && m.t > 1) {
              events.push({ type: "scream", level: m.level, x: m.x, y: m.y });
              if (w.thing.mode === "gone" && w.place(heard)) {
                Object.assign(w.thing, { first: [m.x, m.y], brave: true, burnt: 0, noticed: true });
                Object.assign(m, { phase: "doomed", t: 0 });
              } else Object.assign(m, { phase: "round", t: 0 });
              continue;
            }
            if (m.t > A.listen) Object.assign(m, { phase: "round", t: 0 });
          }
        }
      for (let i = state.niches.length; i--;) if (w.now() - state.niches[i].t > A.burn + 600) state.niches.splice(i, 1);
    }
    /* Dead (by you, or by the thing he called): 1 to 3 candles and 2 to 10 matches where he fell; another comes in an hour. */
    function killAcolyte(m, by) {
      const A = MOBS.acolyte;
      state.acolytes.splice(state.acolytes.indexOf(m), 1);
      if (seat[m.name]) seat[m.name].dead = w.now() + 3600;
      for (let n = Math.round(span(A.candles)); n > 0; n--)
        w.drop1(m.level, m.x + (w.rnd() - 0.5) * 0.5, m.y + (w.rnd() - 0.5) * 0.5, "candle", {
          left: 0.3 + 0.6 * w.rnd(),
          lit: false
        });
      w.drop1(m.level, m.x, m.y, "matches", { n: Math.round(span(A.matches)) });
      events.push({ type: "acolytedies", who: by, level: m.level, x: m.x, y: m.y });
    }

    /* ---- the Ankou (22): very tall, black rags, a hat so wide it is most of him from above, a scythe with the blade the
       wrong way round, and a two-wheeled cart with the dead on it in their own coats. He walks the wide galleries of the
       old workings, kneels at the dead and lays them on. Behind the cart he knows nothing until he turns round, 8 to 40
       seconds apart; he stops half a second before (the creak stopping is sound; the stopping is not). Rob the cart from
       behind (E: it is searched like anything else). Seen stealing: his face, and he comes after you, no faster than
       you and never out of his galleries, and he knows you now: if he ever sees you again he kills you, one cut. Stand
       in his way and he waits ten seconds for you to move. ---- */
    function tickAnkou(dt) {
      if (MOBS.ankou.off) {
        if (state.ankou.length) {
          for (const q of w.players)
            if (q.into && state.ankou.some(m => q.into.id === (m.id || "ankou"))) w.leaveOff(q);
          state.ankou.length = 0;
        }
        return;
      }
      for (const id of seatsOf("ankou")) ankouOne(dt, id);
    }
    function ankouOne(dt, id) {
      const K = MOBS.ankou,
        own = seat[id];
      if (!own) return;
      let m = state.ankou.find(o => (o.id || "ankou") === id);
      if (!m) {
        if (!comes(own, 160)) return;
        const at = spotIn(own.level, own.key, own.c, 1, 9, 22, own);
        if (!at) {
          seat[id] = null;
          return;
        }
        m = {
          id,
          level: own.level,
          key: own.key,
          x: at.x,
          y: at.y,
          dir: 0,
          cx: at.x,
          cy: at.y,
          phase: "walk",
          t: 0,
          path: [],
          gait: 0,
          turnAt: w.now() + span(K.turn),
          kneelAt: w.now() + span(K.kneel),
          wait: 0,
          knows: {}
        };
        state.ankou.push(m);
      }
      if (!nearAny(m.level, m.x, m.y, MOBS.near)) return;
      const l = w.levels[m.level];
      m.t += dt;
      const front = q => {
        const d = Math.hypot(q.x - m.x, q.y - m.y),
          off = Math.abs(
            Math.atan2(
              Math.sin(Math.atan2(q.y - m.y, q.x - m.x) - m.dir),
              Math.cos(Math.atan2(q.y - m.y, q.x - m.x) - m.dir)
            )
          );
        return d < K.sees && off < 1.2 && w.open(m.level, m.x, m.y, q.x, q.y);
      };
      // caught, you have a moment while he brings the scythe round: "You can get away, he isn't faster than you"
      const cut = q => {
        if (w.now() < (m.grace || 0)) return;
        w.hurt(q, 1, Math.atan2(q.y - m.y, q.x - m.x), "ankou");
        events.push({ type: "cut", who: q.id });
      };
      for (const q of w.players) {
        if (q.level !== m.level || q.out || q.dead) continue;
        if (front(q)) {
          if (m.knows[q.id]) {
            if (Math.hypot(q.x - m.x, q.y - m.y) < 1.6) cut(q);
            else {
              m.phase = "hunt";
              m.prey = q.id;
            }
          } else if (q.into && q.into.id === (m.id || "ankou")) {
            m.knows[q.id] = true;
            closeup(q, 22);
            scared(q);
            w.leaveOff(q);
            Object.assign(m, { phase: "hunt", prey: q.id, t: 0, grace: w.now() + 1.6 });
            events.push({ type: "caught", who: q.id });
          }
        }
      }
      if (m.phase === "hunt") {
        const q = w.players[m.prey];
        if (!q || q.dead || q.out || q.level !== m.level || !sameDistrict(m.level, q.x, q.y, m.key) || m.t > 40) {
          Object.assign(m, { phase: "walk", t: 0, path: [] });
        } else {
          m.think = (m.think || 0) - dt;
          if (m.think <= 0) {
            m.think = 0.4;
            m.path = w.route(l, m.x, m.y, q.x, q.y, false);
          }
          step(m, l, dt, K.chase);
          if (Math.hypot(q.x - m.x, q.y - m.y) < 1.2) cut(q);
        }
      } else if (m.phase === "turned") {
        m.dir = m.face + Math.PI;
        if (m.t > K.look) Object.assign(m, { phase: "walk", t: 0, dir: m.face, turnAt: w.now() + span(K.turn) });
      } else if (m.phase === "stop") {
        if (m.t > 0.5) Object.assign(m, { phase: "turned", t: 0, face: m.dir });
      } else if (m.phase === "kneel") {
        if (m.t > 6) Object.assign(m, { phase: "walk", t: 0, kneelAt: w.now() + span(K.kneel) });
      } else {
        if (w.now() > m.turnAt) {
          Object.assign(m, { phase: "stop", t: 0 });
        } else if (w.now() > m.kneelAt) {
          Object.assign(m, { phase: "kneel", t: 0 });
        } else {
          // somebody standing in his way: he waits ten seconds, then
          const blk = w.players.find(
            q => q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < 1.5 && front(q)
          );
          if (blk) {
            m.wait += dt;
            if (m.wait > K.wait) {
              cut(blk);
              m.wait = 0;
            }
          } else {
            m.wait = 0;
            if (!m.path.length) wander(m, l, m.key, 14);
            step(m, l, dt, K.walk);
          }
        }
      }
      // the cart comes behind him
      const bx = m.x - Math.cos(m.phase === "turned" ? m.face : m.dir) * K.cart,
        by = m.y - Math.sin(m.phase === "turned" ? m.face : m.dir) * K.cart;
      m.cx += (bx - m.cx) * Math.min(1, dt * 3);
      m.cy += (by - m.cy) * Math.min(1, dt * 3);
      // robbing a cart that has moved on stops
      for (const q of w.players)
        if (q.into && q.into.id === (m.id || "ankou") && Math.hypot(q.x - m.cx, q.y - m.cy) > 1.4) w.leaveOff(q);
    }
    /* What can be searched that is not lying in the ground: the Ankou's cart. */
    function searchables(L) {
      const o = [];
      for (const m of state.ankou)
        if (m.level === L)
          o.push({
            id: m.id || "ankou",
            kind: "cart",
            search: "ankou",
            x: m.cx,
            y: m.cy,
            k: 0,
            R: 0.7,
            level: L,
            s: 0.5
          });
      return o;
    }

    /* ---- the washerwoman (21): she lives in the water of the flooded part, under the surface: a paler patch with hair
       spreading round it. She feels anything standing or moving in the water by its ripples (wading 15 m, running 25,
       careful 5; nothing on dry ground), comes up near, looks, goes down, then comes up under you and takes your legs:
       her face, and she pulls you toward deep water. Five seconds: struggle (E, again and again) or reach dry ground and
       she lets go and watches. Pulled under is death. Rings on the water with nobody in them are the tell. ---- */
    const wet = (L, x, y) => w.floorAt(w.levels[L], x, y) === "water";
    function tickWasher(dt) {
      const W = MOBS.washer;
      for (const name of ["washer1", "washer2"]) {
        const own = seat[name];
        if (!own) continue;
        let m = state.washer.find(o => o.name === name);
        if (!m) {
          if (!comes(own, 140)) continue;
          let at = null;
          for (let n = 0; n < 2000 && !at; n++) {
            const o = own.c.at[Math.floor(w.h32(n, 21, SEAT) * own.c.at.length)],
              x = o[0] + (w.h32(21, n, SEAT) - 0.5) * 18,
              y = o[1] + (w.h32(n, 22, SEAT) - 0.5) * 18;
            if (w.levels[own.level].dist(x, y) > 0.4 && wet(own.level, x, y) && sameDistrict(own.level, x, y, own.key))
              at = [x, y];
          }
          if (!at) {
            seat[name] = null;
            continue;
          }
          m = {
            name,
            level: own.level,
            key: own.key,
            x: at[0],
            y: at[1],
            dir: 0,
            phase: "swim",
            t: 0,
            ring: 0,
            prey: null
          };
          state.washer.push(m);
        }
        if (!nearAny(m.level, m.x, m.y, MOBS.near)) continue;
        const l = w.levels[m.level];
        m.t += dt;
        // rings on the water with nobody in the middle of them
        m.ring -= dt;
        if (m.ring <= 0 && (m.phase === "swim" || m.phase === "under")) {
          m.ring = 1.4;
          w.ripples.push({ level: m.level, x: m.x, y: m.y, t: w.now(), s: w.rnd() * 9 });
        }
        if (m.phase === "hold") {
          const q = w.players[m.prey];
          if (!q || q.dead || q.out) {
            Object.assign(m, { phase: "swim", t: 0, prey: null });
            continue;
          }
          if (!wet(q.level, q.x, q.y)) {
            q.held = null;
            Object.assign(m, { phase: "watch", t: 0 });
            events.push({ type: "letgo", who: q.id });
            continue;
          }
          if ((q.held.struggle || 0) >= W.free) {
            q.held = null;
            Object.assign(m, { phase: "watch", t: 0 });
            events.push({ type: "letgo", who: q.id });
            continue;
          }
          q.held.struggle = Math.max(0, (q.held.struggle || 0) - dt * 0.3);
          // toward deep water: away from the nearest dry ground she can find
          let best = null;
          for (let k = 0; k < 12; k++) {
            const a = (k / 12) * 6.283,
              x = q.x + Math.cos(a) * 0.8,
              y = q.y + Math.sin(a) * 0.8;
            if (l.dist(x, y) > 0.3 && wet(q.level, x, y)) {
              let dry = 9;
              for (let j = 1; j < 6; j++)
                if (!wet(q.level, x + Math.cos(a) * j, y + Math.sin(a) * j)) {
                  dry = j;
                  break;
                }
              if (!best || dry > best.dry) best = { a, dry };
            }
          }
          if (best) {
            const s2 = W.drag * dt,
              xy = w.settle(l, q.x + Math.cos(best.a) * s2, q.y + Math.sin(best.a) * s2);
            if (xy) [q.x, q.y] = xy;
            m.x = q.x;
            m.y = q.y;
          }
          if (m.t > W.hold) {
            q.held = null;
            w.hurt(q, 1, 0, "washer");
            events.push({ type: "under", who: q.id });
            Object.assign(m, { phase: "swim", t: 0, prey: null });
          }
          continue;
        }
        if (m.phase === "watch") {
          if (m.t > 8) Object.assign(m, { phase: "swim", t: 0 });
          continue;
        }
        // who she can feel: somebody in the water, by their ripples; she takes the one furthest from the rest
        let tgt = null,
          bd = 1e9;
        for (const q of w.players) {
          if (q.level !== m.level || q.out || q.dead || !wet(q.level, q.x, q.y)) continue;
          const n = noise(q) || (q.speed > 0.05 ? "careful" : null),
            d = Math.hypot(q.x - m.x, q.y - m.y);
          if (n && d < W.hear[n] && d < bd) {
            bd = d;
            tgt = q;
          }
        }
        if (m.phase === "swim") {
          if (tgt) {
            m.prey = tgt.id;
            const go = Math.atan2(tgt.y - m.y, tgt.x - m.x),
              s2 = W.swim * dt,
              x = m.x + Math.cos(go) * s2,
              y = m.y + Math.sin(go) * s2;
            if (wet(m.level, x, y) && l.dist(x, y) > 0.2) {
              m.x = x;
              m.y = y;
              m.dir = go;
            }
            if (bd < 3) {
              Object.assign(m, { phase: "look", t: 0 });
              scared(tgt);
            }
          }
          continue;
        }
        if (m.phase === "look") {
          if (m.t > W.look) Object.assign(m, { phase: "under", t: 0 });
          continue;
        }
        if (m.phase === "under") {
          const q = w.players[m.prey];
          if (!q || !wet(q.level, q.x, q.y)) {
            Object.assign(m, { phase: "swim", t: 0 });
            continue;
          }
          const go = Math.atan2(q.y - m.y, q.x - m.x),
            d = Math.hypot(q.x - m.x, q.y - m.y),
            s2 = Math.min(d, W.swim * 1.3 * dt);
          m.x += Math.cos(go) * s2;
          m.y += Math.sin(go) * s2;
          if (q.cross > w.now()) {
            Object.assign(m, { phase: "watch", t: 0 });
            continue;
          } // the cross keeps her off
          if (m.t > W.under && d < 1.2) {
            q.held = { by: "washer", struggle: 0 };
            q.vx = q.vy = 0;
            Object.assign(m, { phase: "hold", t: 0 });
            closeup(q, 21);
            scared(q);
            events.push({ type: "held", who: q.id });
          } else if (m.t > W.under + 6) Object.assign(m, { phase: "swim", t: 0 });
        }
      }
    }
    /* E while held: struggle. */
    function struggle(p) {
      if (!p.held) return false;
      p.held.struggle = (p.held.struggle || 0) + (p.held.by === "mare" ? MOBS.mare.mash : MOBS.washer.mash);
      return true;
    }

    /* ---- the hooded men (8): the bunkers. Brown leather coats, crossed belts, black hoods with the point fallen back, old
       bolt-action rifles. Six of them, walking in twos, burning crosses as they go: charred on the floor, warm ash minutes
       old, a glow fresher still. About once an hour all six meet round a burning cross and chant ten minutes, and then
       nobody walks the district; walk in on it and all six shoot. A pair hears you at the usual distances and sees a
       light in front of them from 8 m: it aims 1.2 s, then fires one round, and a round that hits does 75 of your 100. They will not leave their
       district. Killed, they stay dead an hour, then two new ones come down. ---- */
    function tickHooded(dt) {
      const H = MOBS.hooded,
        own = seat.hooded;
      if (!own) return;
      const l = w.levels[own.level];
      if (!state.hooded.length) {
        if (!nearAny(own.level, own.x, own.y, 160)) return;
        own.ritualAt = own.ritualAt || w.now() + span(H.ritual);
        for (let k = 0; k < H.pairs; k++) {
          const at = spotIn(own.level, own.key, own.c, 0.7, 9, 80 + k * 7, own);
          if (!at) continue;
          for (const e of [-1, 1])
            state.hooded.push({
              level: own.level,
              key: own.key,
              pair: k,
              x: at.x + e * 0.4,
              y: at.y,
              dir: 0,
              phase: "walk",
              t: 0,
              path: [],
              gait: 0,
              aim: 0,
              burn: w.now() + w.rnd() * H.cross,
              dead: 0
            });
        }
      }
      if (!nearAny(own.level, own.x, own.y, 160)) return;
      // the ritual: all six round a burning cross for ten minutes
      if (!own.ritual && w.now() > own.ritualAt) {
        const at = spotIn(own.level, own.key, own.c, 2.5, 12, 88, own);
        if (at) {
          own.ritual = { x: at.x, y: at.y, until: w.now() + H.chant };
          state.crosses.push({ level: own.level, x: at.x, y: at.y, t: w.now() + H.chant, big: true });
        }
        own.ritualAt = w.now() + H.every;
      }
      if (own.ritual && w.now() > own.ritual.until) {
        own.ritual = null;
        events.push({ type: "chantstops", level: own.level });
      }
      for (const m of state.hooded) {
        if (m.dead) {
          if (w.now() > m.dead) m.dead = 0;
          else continue;
        }
        m.t += dt;
        if (own.ritual && m.phase !== "aim") {
          const i = state.hooded.indexOf(m),
            gx = own.ritual.x + Math.cos(i * 1.047) * 1.6,
            gy = own.ritual.y + Math.sin(i * 1.047) * 1.6;
          if (Math.hypot(gx - m.x, gy - m.y) > 0.4) {
            if (!m.path.length || m.t > 2) {
              m.t = 0;
              m.path = w.route(l, m.x, m.y, gx, gy, false);
            }
            step(m, l, dt, H.walk * 1.4);
          } else m.dir = Math.atan2(own.ritual.y - m.y, own.ritual.x - m.x);
          // somebody walks into the room: all six shoot
          for (const q of w.players)
            if (q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - own.ritual.x, q.y - own.ritual.y) < H.room)
              Object.assign(m, { phase: "aim", at: q.id, aim: 0.5 });
          if (m.phase !== "aim") continue;
        }
        // notice: noise, or a light in front from 12 m; never past the district's edge
        let tgt = null;
        if (!own.ritual)
          for (const q of w.players) {
            if (q.level !== m.level || q.out || q.dead || !sameDistrict(q.level, q.x, q.y, m.key)) continue;
            const d = Math.hypot(q.x - m.x, q.y - m.y),
              n = noise(q),
              off = Math.abs(
                Math.atan2(
                  Math.sin(Math.atan2(q.y - m.y, q.x - m.x) - m.dir),
                  Math.cos(Math.atan2(q.y - m.y, q.x - m.x) - m.dir)
                )
              );
            if (
              (n && d < H.hear[n]) ||
              (w.power(q) > 0 && w.lifted(q) > 0.5 && d < H.light && off < 1.3 && w.open(m.level, m.x, m.y, q.x, q.y))
            )
              tgt = q;
          }
        if (tgt && m.phase !== "aim") {
          Object.assign(m, { phase: "aim", aim: H.aim, at: tgt.id });
          scared(tgt);
          events.push({ type: "callout", level: m.level, x: m.x, y: m.y });
        }
        if (m.phase === "aim") {
          const q = w.players[m.at];
          if (!q || q.dead || q.out || !sameDistrict(q.level, q.x, q.y, m.key)) {
            Object.assign(m, { phase: "walk", t: 0 });
            continue;
          }
          m.dir = Math.atan2(q.y - m.y, q.x - m.x);
          m.aim -= dt;
          if (m.aim > 0) continue;
          m.aim = H.again;
          const d = Math.hypot(q.x - m.x, q.y - m.y);
          if (w.open(m.level, m.x, m.y, q.x, q.y) && d < 25) {
            const chance = Math.max(H.miss, H.hit - ((H.hit - H.miss) * d) / H.far) * (q.speed > 2 ? 0.75 : 1);
            if (w.rnd() < chance) {
              w.hurt(q, H.harm, m.dir, "hooded");
              state.shots.push({ level: m.level, x: m.x, y: m.y, tx: q.x, ty: q.y, t: w.now() });
              if (q.dead || (d < H.close && w.now() - (q.hoodedFace || -1e9) > H.face)) {
                q.hoodedFace = w.now();
                closeup(q, 8);
              }
            } else {
              const a = m.dir + (w.rnd() < 0.5 ? -1 : 1) * (0.06 + 0.1 * w.rnd());
              state.shots.push({
                level: m.level,
                x: m.x,
                y: m.y,
                tx: m.x + Math.cos(a) * (d + 3),
                ty: m.y + Math.sin(a) * (d + 3),
                t: w.now(),
                miss: true
              });
              events.push({ type: "missed", who: q.id });
            }
          }
          continue;
        }
        // walking, in twos: the second keeps by the first, and they burn a cross every few minutes
        const lead = state.hooded.find(o => o.pair === m.pair && o !== m && !o.dead);
        if (lead && state.hooded.indexOf(m) > state.hooded.indexOf(lead)) {
          m.path = Math.hypot(lead.x - m.x, lead.y - m.y) > 1.2 ? [[lead.x, lead.y]] : [];
          step(m, l, dt, H.walk * 1.2);
        } else {
          if (!m.path.length) wander(m, l, m.key, 14);
          step(m, l, dt, H.walk);
          if (w.now() > m.burn) {
            m.burn = w.now() + H.cross * (0.7 + 0.6 * w.rnd());
            state.crosses.push({ level: m.level, x: m.x, y: m.y, t: w.now() });
            if (state.crosses.length > 60) state.crosses.shift();
          }
        }
      }
      for (const q of w.players)
        if (
          state.hooded.some(
            m => !m.dead && m.level === q.level && w.sees(m.x, m.y, q) && Math.hypot(m.x - q.x, m.y - q.y) < 12
          )
        )
          q.sawHooded = w.now();
      for (let i = state.shots.length; i--;) if (w.now() - state.shots[i].t > 0.12) state.shots.splice(i, 1);
    }

    /* ---- the priest (10) and his demon (46): the fourth floor, one chapel. A black vestment with a gold cross upside down
       on the back, white lace sleeves, a shaved crown, a black altar with four candles and a gold cup. He says mass for as
       long as the world runs. Cross his threshold and he turns and raises his arms: it is lying in the floor between you
       and him, its full length, and opens its eyes; two and a half seconds to get up, then thirty seconds of it, a blow a
       hit, a little slower than you run and never tiring, and it does not fit in anything you go through sideways. Then
       it lies back down into the floor wherever it is. He will not call again for twenty minutes. ---- */
    function tickPriest(dt) {
      for (const id of ["priest", "priest2"]) priestOne(dt, id);
    }
    function priestOne(dt, id) {
      const P = MOBS.priest,
        own = seat[id];
      if (!own) return;
      let m = state.priest.find(o => (o.id || "priest") === id);
      if (!m) {
        if (!comes(own, 160)) return;
        const at = spotIn(own.level, own.key, own.c, 1.8, 12, 10, own);
        if (!at) {
          seat[id] = null;
          return;
        }
        const l = w.levels[own.level];
        let door = 0,
          far = 0;
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * 6.283,
            d = l.ray(at.x, at.y, a, 8);
          if (d > far) {
            far = d;
            door = a;
          }
        }
        m = {
          id,
          level: own.level,
          x: at.x,
          y: at.y,
          dir: door + Math.PI,
          door,
          phase: "mass",
          t: 0,
          calm: 0,
          hp: P.life
        };
        state.priest.push(m);
        if (!own.cup) {
          own.cup = true;
          w.drop1(own.level, at.x - Math.cos(door) * 0.55, at.y - Math.sin(door) * 0.55, "cup", {});
        }
      }
      m.t += dt;
      // killed, he is gone two hours, and then he is back at his altar saying mass
      if (m.phase === "dead") {
        if (w.now() > m.back) state.priest.splice(state.priest.indexOf(m), 1);
        return;
      }
      if (m.phase === "mass") {
        if (w.now() < m.calm) return;
        for (const q of w.players)
          if (
            q.level === m.level &&
            !q.out &&
            !q.dead &&
            Math.hypot(q.x - m.x, q.y - m.y) < P.door &&
            w.open(m.level, m.x, m.y, q.x, q.y)
          ) {
            const dx = m.x + Math.cos(m.door) * 2.2,
              dy = m.y + Math.sin(m.door) * 2.2;
            Object.assign(m, { phase: "called", t: 0, prey: q.id, dir: m.door });
            state.demon.push({
              of: m.id,
              level: m.level,
              x: dx,
              y: dy,
              dir: m.door + Math.PI,
              phase: "lying",
              t: 0,
              prey: q.id,
              path: [],
              gait: 0,
              rest: 0,
              think: 0
            });
            scared(q);
            events.push({ type: "called", who: q.id });
            break;
          }
        return;
      }
      if (m.phase === "called" && !state.demon.some(d => d.of === m.id))
        Object.assign(m, { phase: "mass", t: 0, calm: w.now() + P.again, dir: m.door + Math.PI });
    }
    function tickDemon(dt) {
      const P = MOBS.priest;
      for (const d of state.demon.slice()) {
        const l = w.levels[d.level];
        d.t += dt;
        d.rest = Math.max(0, d.rest - dt);
        if (d.phase === "lying") {
          if (d.t > P.rise) Object.assign(d, { phase: "loose", t: 0 });
          continue;
        }
        if (d.phase === "down") {
          if (d.t > 2) state.demon.splice(state.demon.indexOf(d), 1);
          continue;
        }
        if (d.t > P.loose) {
          Object.assign(d, { phase: "down", t: 0 });
          continue;
        }
        // it goes for whoever crossed first, and changes to anybody who hits it
        const q = w.players[d.prey];
        if (!q || q.dead || q.out || q.level !== d.level) {
          Object.assign(d, { phase: "down", t: 0 });
          continue;
        }
        d.think -= dt;
        if (d.think <= 0) {
          d.think = 0.3;
          d.path = w.route(l, d.x, d.y, q.x, q.y, false, 0.3);
        }
        step(d, l, dt, P.speed);
        d.dir = Math.atan2(q.y - d.y, q.x - d.x);
        if (Math.hypot(q.x - d.x, q.y - d.y) < 0.8 && !d.rest && !q.climb) {
          w.hurt(q, R.blow, d.dir, "demon");
          d.rest = P.rest;
          if (q.dead) closeup(q, 46);
        }
      }
    }

    /* ---- the one who hums (53): it stays just outside people's light anywhere in its areas and does nothing, until a
       light dies (the batteries going flat, never switching it off yourself) with nobody alive within 12 m. Then you
       have three seconds to start putting a battery in, and it waits while you do. Any light saves you: a candle, a lamp,
       your own. Otherwise it has you. Its three notes are the only warning in the mockup, and they are sound, so left
       out: the light going flat is all there is to go on. You only ever see it once. ---- */
    const humsAt = (L, x, y) => {
      if (L < 1) return false;
      const c = w.district(L, x, y);
      return !!c && w.h32(c.I * 7 + L, c.J * 13, SEAT + 530) < MOBS.hums.share;
    };
    function tickHums(dt) {
      for (const p of w.players) {
        if (p.out || p.dead || p.level < 1) {
          p.hum = null;
          continue;
        }
        const flat = w.flat(p),
          friend = w.players.some(
            q =>
              q !== p && !q.out && !q.dead && q.level === p.level && Math.hypot(q.x - p.x, q.y - p.y) < MOBS.hums.friend
          );
        const lit = w.lightOf(p) > 0 || w.lightsNear(p, 2.5);
        if (!p.hum) {
          if (flat && !p.flatWas && humsAt(p.level, p.x, p.y) && !friend && !lit) {
            p.hum = { t: 0 };
            events.push({ type: "hum", who: p.id });
          }
          p.flatWas = flat;
          continue;
        }
        p.flatWas = flat;
        if (friend || lit) {
          p.hum = null;
          continue;
        } // saved, and it is gone
        if (p.swap > 0) {
          p.hum.t = 0;
          continue;
        } // it has to wait while you change them
        p.hum.t += dt;
        if (p.hum.t >= MOBS.hums.notes) {
          p.hum = null;
          closeup(p, 53);
          w.hurt(p, 1, p.look + Math.PI, "hums");
          scared(p);
          events.push({ type: "hummed", who: p.id });
        }
      }
    }

    /* ==== docs/HORROR-2.md, built 2026-12-06 (Ric: "horror 2 in catacombs needs to be started and completed please"):
       a director for each player, the third man on floor 2 and the Court of Miracles on floor 3. The third pass of that
       file is the spec; where a number here is not Ric's or a study's, it is the third pass's "chosen" starting value,
       to be set by measuring the game (test/director.mjs), never by feel. ==== */

    /* ---- the director (HORROR-2, "The director"). One per player, kept on the player (`p.director`), so it is saved
       and played in step with everything else. It decides only whether something may start on you now and when
       something on you must go away. It never moves a monster, never tells one where you are and never hurts anybody.
       Four states: quiet (2 to 4 minutes after something ended on you; Ric), build (signs, things heard and not met),
       on (one private haunting on you), and sent away, which is only the moment it ends one and goes quiet.
       It took over the old slow clock that brought the red one, the wisp and the Borrowed every 20 to 40 minutes
       (Ric: "Director right away"). Its dice are hashes of the time and the player (`die`), not the world's stream, so
       a server's dice go on as they did for everything else. ---- */
    const wrapA = a => Math.atan2(Math.sin(a), Math.cos(a));
    const die = (p, k) => w.h32(Math.floor(now() * 120), p.id * 977 + k, SEAT + 90);
    const span2 = (p, k, [a, b]) => a + die(p, k) * (b - a);
    // the red candle held lit (crown.js `redIn`, the same test)
    const redLit = q => {
      const t = q.use && q.bag.find(x => x.id === q.use);
      return !!(t && t.red && t.lit && t.left > 0) && !q.out && !q.dead;
    };
    const crownAt = (L, n) => {
      const l = w.levels[L];
      return l && l.Q && l.Q.crown ? l.Q.crown().find(f => f.n === n) : null;
    };
    /* The third man's ground (floor 2): the Rue d'Enfer passage by the plaque, the plaque's room, the hidden way, the
       cellar and its three side ways. The Court's (floor 3): the way from where you come down to the crypt, and the
       bone galleries round it; not the crypt itself, which is the King's. Whoever walks into them can get them,
       whatever prize they chose (Ric: "if I ... stumble into the areas for these mobs I can get them too"). */
    function onThird(p) {
      if (p.level !== 1) return false;
      const a = crownAt(1, 1),
        b = crownAt(1, 2);
      return !!((a && Math.hypot(p.x - a.x, p.y - a.y) < MOBS.third.ground) || (b && b.zone && b.zone(p.x, p.y) < 2));
    }
    function onCourt(p) {
      if (p.level !== 2) return false;
      const d = crownAt(2, 4);
      return !!d && Math.hypot(p.x - d.x, p.y - d.y) < MOBS.court.ground && !(w.inCrypt && w.inCrypt(2, p.x, p.y));
    }
    const crownTaken = () => {
      const C = w.crown && w.crown();
      return !!(C && C.state && C.state.taken);
    };
    /* Something on you that can hurt you, now: what Left 4 Dead's director reads as being under attack. */
    const hunting = p =>
      !!p.held ||
      after(p) ||
      state.cataphiles.some(m => m.at === p.id && m.phase === "chase") ||
      state.hooded.some(m => m.at === p.id) ||
      [state.acolytes, state.ankou, state.operator, state.washer, state.demon].some(L =>
        L.some(m => m.prey === p.id)
      ) ||
      state.seven.some(
        m => m.level === p.level && ["rise", "chase", "miss"].includes(m.phase) && Math.hypot(m.x - p.x, m.y - p.y) < 20
      ) ||
      state.bones.some(
        b => b.level === p.level && !["off", "down", "dead"].includes(b.phase) && Math.hypot(b.x - p.x, b.y - p.y) < 12
      );
    /* every private haunting there is, and who it is on (the two group events are on every one of their members) */
    const onWho = (k, m) => (k === "court" && m.all ? m.all : k === "oneset" ? m.members : [m.who]);
    const PRIVATE = ["reds", "wisps", "borrowed", "third", "court", "oneset"];
    const mine = p => PRIVATE.some(k => state[k].some(m => onWho(k, m).includes(p.id)));
    // a test that holds the old slow clock off (`p.uneasy.due` Infinity) holds the director off too
    const holding = p => !!(p.uneasy && p.uneasy.due === Infinity);
    function quiet(d) {
      d.s = "quiet";
      d.at = now();
      d.until =
        now() +
        MOBS.director.quiet[0] +
        w.h32(Math.floor(now() * 120), d.n++, SEAT + 91) * (MOBS.director.quiet[1] - MOBS.director.quiet[0]);
      d.pend = null;
      d.hot = 0;
    }
    function directorOf(p) {
      let d = p.director;
      if (d) return d;
      d = p.director = {
        s: "quiet",
        at: now(),
        until: 0,
        i: 0,
        hp: p.hp,
        hot: 0,
        lk: 0,
        la: p.look || 0,
        L: p.level,
        n: p.id * 13,
        sign: null,
        signG: null,
        made: 0,
        led: 0,
        pend: null,
        ends: { third: 0, court: 0, red: 0, wisp: 0 },
        seen: {},
        last: null,
        vary: { third: [], court: [] },
        turned: null,
        held: null
      };
      quiet(d);
      return d;
    }
    /* A visit is ended by the director (sent away), by its own ending, or by its time: whichever, it is over. */
    function sendAway(p) {
      for (const m of state.reds.filter(m => m.who === p.id)) redGoes(m);
      // never the Borrowed: he is only ever waited out (Ric, 2026-12-05: "Only way to get rid of him is wait him out")
      for (let i = state.wisps.length; i--;) if (state.wisps[i].who === p.id) state.wisps.splice(i, 1);
      for (const m of state.third.filter(m => m.who === p.id)) endThird(m, false);
      for (const m of state.court.filter(m => m.who === p.id || (m.all && m.all.includes(p.id)))) endCourt(m, false);
      events.push({ type: "sentaway", who: p.id });
    }
    /* A sign (Build): heard, never met. Shared: everybody near enough hears it by the ordinary rules of distance, and a
       player with the sound off sees its silent twin (page/loop.js, P4). Where: the shovel in the rock somewhere round
       you, the begging always behind you. */
    function sign(p, g, k) {
      const l = w.levels[p.level];
      // the best of twelve tries if none is as far off as wanted, so a narrow passage never loses a sign (measured: one
      // chosen start in two was lost that way, and the director came every half hour instead of every quarter)
      let at = null,
        best = null,
        bd = 0;
      if (g === "third")
        for (let n = 0; n < 12 && !at; n++) {
          const a = die(p, k + n) * 6.283,
            r = l.ray(p.x, p.y, a, 18),
            q = [p.x + Math.cos(a) * (r + 0.05), p.y + Math.sin(a) * (r + 0.05)];
          if (r > 4 && r < 17.9) at = q;
          else if (r < 17.9 && r > bd) {
            bd = r;
            best = q;
          }
        }
      else if (g !== "wisp")
        for (let n = 0; n < 12 && !at; n++) {
          const a = p.look + Math.PI + (die(p, k + n) - 0.5) * 1.4,
            r = Math.min(14, l.ray(p.x, p.y, a, 16) - 0.4),
            q = [p.x + Math.cos(a) * r, p.y + Math.sin(a) * r];
          if (r > 4) at = q;
          else if (r > bd) {
            bd = r;
            best = q;
          }
        }
      /* the wisp's: a flashlight clicking on where its light will be; the red one's: small bare feet behind you, and
         sometimes a giggle cut short (HORROR-2, 2b) */
      if (g === "wisp") {
        const f = further(p, p.look, MOBS.wisp.show);
        if (!f) return false;
        directorOf(p).wat = f;
        events.push({ type: "sign", what: "click", by: p.id, level: p.level, x: f[0], y: f[1] });
        return true;
      }
      at = at || (bd > 1.2 ? best : null);
      if (!at) return false;
      events.push({
        type: "sign",
        what: g === "third" ? "shovel" : g === "red" ? (die(p, k + 30) < 0.35 ? "giggle" : "patter") : "beg",
        by: p.id,
        level: p.level,
        x: at[0],
        y: at[1]
      });
      return true;
    }
    /* Each visit different (P6): one or two changes from its monster's list, never the same set twice in a game. */
    const VARY = { third: ["front", "early", "first"], court: ["standing", "mute", "early"] };
    function vary(d, k) {
      const L = VARY[k],
        sets = [];
      for (let i = 0; i < L.length; i++) {
        sets.push([L[i]]);
        for (let j = i + 1; j < L.length; j++) sets.push([L[i], L[j]]);
      }
      const used = d.vary[k],
        left = sets.filter(s => !used.some(u => u.join() === s.join())),
        pick = left.length ? left[Math.floor(rnd() * left.length)] : [];
      used.push(pick);
      return pick;
    }
    function startOn(p, k, d) {
      if (!introReady(p, k)) return false;
      const ok =
        k === "third"
          ? third(p)
          : k === "court"
            ? court(p)
            : k === "red"
              ? red(p)
              : k === "wisp"
                ? wisp(p)
                : borrowed(p);
      if (!ok) return false;
      d.s = "on";
      d.at = now();
      d.started = now();
      d.last = k;
      d.seen[k] = now();
      d.hot = 0;
      events.push({ type: "uneasy", who: p.id, what: k });
      return true;
    }
    // the one chosen, or if it cannot come just now (the wisp needs somewhere to stand, the red one an edge of light) the
    // next that can: a chosen start is never quietly lost
    function startAny(p, k, can, d) {
      if (startOn(p, k, d)) return true;
      for (const o of can || []) if (o !== k && startOn(p, o, d)) return true;
      return false;
    }
    /* A first encounter per player, once a game, not a roll of the director (Ric, 2026-12-07).
       The floor's clock resets on leaving; completed introductions survive a death, as the player does in saves.
       These harmless arrivals may overlap another haunting. */
    function introReady(p, k) {
      if (k !== "borrowed" && k !== "red") return true;
      const a = p.floorIntro;
      return !!a && (!!a.done[k] || (p.level === (k === "borrowed" ? 1 : 2) && now() - a.at >= MOBS.introAfter - 1e-7));
    }
    function tickIntro(p) {
      const t = now(),
        a = p.floorIntro || (p.floorIntro = { L: -1, at: t, done: {}, signed: null });
      if (p.out || p.dead) {
        a.L = -1;
        return;
      }
      if (a.L !== p.level) {
        a.L = p.level;
        a.at = t;
        a.signed = null;
      }
      const k = p.level === 1 ? "borrowed" : p.level === 2 ? "red" : null;
      if (!k || a.done[k] || holding(p) || p.climb) return;
      if (k === "borrowed" && !latches(p)) return; // not one he latches onto (above `borrowed`)
      if (k === "borrowed" && redLit(p)) return; // never while the red candle is lit in your hand (2026-12-17)
      if (
        (k === "borrowed" && ((p.uneasy && p.uneasy.got) || state.borrowed.some(m => m.who === p.id))) ||
        (k === "red" && state.reds.some(m => m.who === p.id))
      ) {
        a.done[k] = true;
        return;
      }
      // Keep the ordinary warning before an arrival, without letting quiet time or company delay its five minutes.
      // the red one's sign before he comes; the third man and the Court have no arrival since 2026-12-16
      const g = k === "red" ? "red" : null;
      if (g && a.signed !== g && t - a.at >= MOBS.introAfter - MOBS.director.after[1]) {
        if (sign(p, g, 70)) {
          a.signed = g;
          directorOf(p).made++;
        }
      }
      if (t - a.at < MOBS.introAfter - 1e-7 || (g && a.signed !== g)) return;
      const d = directorOf(p);
      if (startOn(p, k, d)) {
        a.done[k] = true;
        d.pend = null;
        if (a.signed) d.led++;
      }
      // A wall immediately behind you can prevent the Borrowed's placement; retry until there is room, never in rock.
    }
    /* No director since 2026-12-16 (Ric: "removing the director might be the good choice because the borrowed and red
       one are suppose to be the scary monsters in the kings crown with the skelitons and the burried man being the
       jumpscares"). What comes to you comes from its own place and rule: the Borrowed five minutes into floor 2 and the
       red one five minutes into floor 3 (`tickIntro`), then each again 10 to 15 minutes after a visit ends while you are
       on its floor (`gap`, Ric: "On a fixed gap"); the third man while you hold the red candle lit (`third`). The wisp and
       the Court of Miracles are switched off (`off`). `p.director` is kept only as a record the cast still writes in
       (endings, the side he digs on). `p.haunt` holds when each may come again. */
    const onTheJob = () => {
      const C = w.crown && w.crown();
      return !!(C && C.job && C.job());
    };
    function tickDirector() {
      const t = now();
      // the Borrowed and the red ones are the King's Crown's only (Ric, 2026-12-24: "those are the kings crown only")
      if (onTheJob()) return;
      for (const p of w.players) {
        tickIntro(p);
        if (p.out || p.dead) continue;
        const h = p.haunt || (p.haunt = { borrowed: null, red: null, on: {}, sign: null });
        for (const k of ["borrowed", "red"]) {
          if (MOBS[k] && MOBS[k].off) continue;
          // (a red one hit off is still his visit until he has been back)
          const on =
            (k === "borrowed" ? state.borrowed : state.reds).some(m => m.who === p.id) || (k === "red" && !!h.again);
          if (on) {
            h.on[k] = true;
            continue;
          }
          const a = p.floorIntro;
          if (!(a && a.done[k])) continue; // the first visit is the arrival's
          // a visit just ended, or none is due yet (a save from before 2026-12-16): the next is a gap away
          if (h.on[k] || h[k] == null) {
            h.on[k] = false;
            h[k] = t + span2(p, k === "borrowed" ? 50 : 51, MOBS[k].gap);
            continue;
          }
          if (t < h[k] || p.level !== (k === "borrowed" ? 1 : 2) || p.climb || holding(p) || !below(p)) continue;
          if (k === "borrowed" && redLit(p)) continue; // the red candle keeps him off (2026-12-17); he comes once it is out
          // the red one comes after his sign, as on his first visit: small bare feet behind you, or a giggle
          if (k === "red") {
            if (h.sign == null) {
              h.sign = sign(p, "red", 80) ? t + span2(p, 52, MOBS.director.after) : null;
              if (h.sign == null) h.red = t + 5;
              continue;
            }
            if (t < h.sign) continue;
            h.sign = null;
          }
          if (startOn(p, k, directorOf(p))) h[k] = null;
          else h[k] = t + 5;
        }
        if (!state.third.some(m => m.who === p.id) && redLit(p) && below(p)) third(p);
      }
    }

    /* ---- the third man (HORROR-2, "The third man"; remade 2026-12-16). The third gravedigger, who died below on the
       way to the King. Ric: "if you use the red candle you are haunted by him and if the candle goes out by running out
       then he jump scares you". Light the red candle and he is with you: fresh green prints beside yours, in step, a beat
       late, and now and then going on ahead to wait (mostly towards the way down, the way he was going). Put it out, drop
       it, or run so it blows out, and he is gone. Let it burn down to nothing in your hand and he is there in the dark
       (`thirdscare`, his close-up 55 the first time), and a handful of wet earth is in your pack. He never hurts you. Any
       floor below the first: the candle goes where you go. ---- */
    function third(p) {
      if (state.third.some(m => m.who === p.id) || p.level < 1) return false;
      const d = directorOf(p),
        c = p.use && p.bag.find(x => x.id === p.use);
      state.third.push({
        who: p.id,
        level: p.level,
        born: now(),
        side: d.turned || (rnd() < 0.5 ? 1 : -1),
        vary: vary(d, "third"),
        wx: p.x,
        wy: p.y,
        prints: [],
        red: false,
        early: false,
        ahead: now() + span(MOBS.third.ahead),
        n: p.steps || 0,
        k: 0,
        la: p.look || 0,
        turn: 0,
        cid: c ? c.id : null,
        left: c ? c.left : 1
      });
      events.push({ type: "thirdcomes", who: p.id });
      return true;
    }
    function endThird(m, ended) {
      const i = state.third.indexOf(m);
      if (i < 0) return;
      state.third.splice(i, 1);
      const p = w.players[m.who];
      if (!p) return;
      const d = directorOf(p);
      d.turned = m.turn > 0 ? 1 : -1; // he walks next time on the side you turned to (P6)
      if (ended) {
        d.ends.third++;
        w.give(p, "earth");
        events.push({ type: "thirdend", who: p.id, x: p.x, y: p.y, level: p.level });
      }
    }
    const lay = (m, x, y, a, side, at, life) => {
      m.prints.push({ x, y, a, side, t: at, life });
      if (m.prints.length > 90) m.prints.shift();
    };
    function tickThird(dt) {
      const K = MOBS.third;
      // a mound stands only while its candle burns: his visit over (put out, burnt down, dropped, gone, dead), it drops
      for (const o of state.mounds.slice()) if (!state.third.some(m => m.who === o.who && m.level === o.level)) fall(o);
      for (const m of state.third.slice()) {
        const p = w.players[m.who],
          t = now();
        if (!p || p.dead || p.out || p.level !== m.level) {
          endThird(m, false);
          continue;
        }
        const l = w.levels[m.level];
        for (let i = m.prints.length; i--;) if (t - m.prints[i].t > m.prints[i].life) m.prints.splice(i, 1);
        const red = redLit(p);
        if (!red) {
          // burnt down to nothing in your hand (core.js takes a burnt candle out of the pack): he is there. Put out,
          // blown out or let go of, he is simply gone
          // only a candle that burnt out in the hand (core.js `p.redOut`); dropped near the end it is only gone
          // (Ric, 2026-12-17: "dropping in the last 2 sec shouldn't count as burning out")
          if (m.cid && p.redOut === m.cid) {
            p.dark = w.now() + MOBS.borrowed.blind; // your light gone a moment, as the Borrowed's is
            events.push({ type: "thirdscare", who: p.id, level: p.level, x: p.x, y: p.y });
            closeup(p, 55); // his face, the first time; after that the dark and the scrape (Ric: "a full screen draw up for him")
            const C = w.crown && w.crown();
            if (C && C.burnt) C.burnt(p); // and his body is somewhere else now, with a note left for it (crown.js)
            endThird(m, true);
          } else endThird(m, false);
          continue;
        }
        const c = p.bag.find(x => x.id === p.use);
        if (c) {
          m.cid = c.id;
          m.left = c.left;
        }
        // the last of the candle: his prints running at you (`rush`), homing on where you are, reaching you as it dies
        const sLeft = c ? c.left * w.RULES.redBurn : Infinity;
        if (!m.rush && sLeft < K.rush.secs) {
          const at = further(p, p.look || 0, K.rush.from);
          if (at) m.rush = { x: at[0], y: at[1], end: t + sLeft, gone: 0, k: 0 };
        }
        if (m.rush && m.rush.end > t) {
          const r = m.rush,
            d = Math.hypot(p.x - r.x, p.y - r.y),
            s = Math.min(d, (d / Math.max(dt, r.end - t)) * dt);
          if (d > 0.3) {
            const ux = (p.x - r.x) / d,
              uy = (p.y - r.y) / d;
            r.x += ux * s;
            r.y += uy * s;
            r.gone += s;
            while (r.gone >= K.rush.stride) {
              r.gone -= K.rush.stride;
              const side = ++r.k % 2 ? 1 : -1;
              lay(m, r.x - uy * side * 0.12, r.y + ux * side * 0.12, Math.atan2(uy, ux), side, t, K.rush.life);
              m.prints[m.prints.length - 1].run = true;
            }
          }
        }
        m.turn += wrapA((p.look || 0) - m.la);
        m.la = p.look || 0;
        // where the digging would be: in the wall beside you (the sound reads it while he is quiet)
        const a = m.vary.includes("front") ? p.look : p.look + (m.side * Math.PI) / 2,
          r = l.ray(p.x, p.y, a, K.beside);
        m.wx = p.x + Math.cos(a) * (r + 0.3);
        m.wy = p.y + Math.sin(a) * (r + 0.3);
        if (!m.red) {
          events.push({ type: "thirdhush", who: p.id });
          // `early` (off with `walk`): the prints already there when you light it, coming up behind you to where you stand
          if (K.walk && m.vary.includes("early") && !m.early) {
            m.early = true;
            const h = p.look + Math.PI;
            for (let k = 6; k >= 1; k--) {
              const s = k % 2 ? 1 : -1,
                o = h + Math.PI / 2;
              lay(
                m,
                p.x + Math.cos(h) * k * 0.36 + Math.cos(o) * s * 0.1,
                p.y + Math.sin(h) * k * 0.36 + Math.sin(o) * s * 0.1,
                p.look,
                s,
                t,
                90
              );
            }
          }
        }
        m.red = true;
        // beside yours, in step, a beat late (Blanke's delay): one fresh print for each of your steps
        if ((p.steps || 0) !== m.n) {
          m.n = p.steps || 0;
          if (K.walk) {
            const h = heading(p),
              s = ++m.k % 2 ? 1 : -1,
              o = h + (Math.PI / 2) * m.side;
            lay(m, p.x + Math.cos(o) * (0.38 + s * 0.09), p.y + Math.sin(o) * (0.38 + s * 0.09), h, s, t + K.late, 90);
          }
        }
        // his shovel in the wall beside you every minute, a grunt every 40 s, counted from when it was lit
        if (m.digAt == null) m.digAt = t + K.dig;
        if (m.gruntAt == null) m.gruntAt = t + K.grunt;
        if (t >= m.digAt) {
          m.digAt += K.dig;
          events.push({ type: "thirddig", who: p.id, level: m.level, x: m.wx, y: m.wy });
        }
        if (t >= m.gruntAt) {
          m.gruntAt += K.grunt;
          events.push({ type: "thirdgrunt", who: p.id, level: m.level, x: m.wx, y: m.wy });
        }
        // sometimes they go on ahead a few metres and wait: mostly towards the way down, sometimes not (Ric: "Sometimes wrong")
        if (t > m.ahead) {
          m.ahead = t + span(K.ahead);
          if (K.walk) ahead(m, p);
        }
        tickMound(m, p, c, t);
      }
    }
    /* ---- his mound (Ric, 2026-12-17: "It's real for everyone", "1 per game", "in between the candle holder and who is
       behind them", "only happen if there is an area that is unseen by the candle holder and the people he is walking
       with", "1 other time it's put in front", "if there is light on any area it can't", "a true wall", "it can be across
       his trail", "look like dirt was recently piled up", "when the candle goes out the mound drops"; "do 3m"; the way
       round in front "pretty easy"). Laid over the ground (ground.js `heap`), so it stops feet, light and routes alike;
       saved in `state.mounds`, once a game in `small.mound`. Its sounds are sounds.js `tm-rumble`, `tm-mound` and `tm-mound-fall`. ---- */
    function heaps() {
      for (const l of w.levels) if (l.heap) l.heap(state.mounds.filter(o => o.level === l.index));
    }
    function fall(o) {
      state.mounds.splice(state.mounds.indexOf(o), 1);
      heaps();
      events.push({ type: "thirdmoundfall", who: o.who, level: o.level, x: o.x, y: o.y });
    }
    // the cast standing where it would come up: not to be buried in it
    const castAt = (L, x, y, r) =>
      Object.values(state).some(list =>
        list.some(m => m && m.level === L && typeof m.x === "number" && Math.hypot(m.x - x, m.y - y) < r)
      );
    /* Can a mound go across the passage at the k-th point of a way somebody would walk (`path`, from `route`)? Returns it,
       or null. `front`: only with an easy way round it. */
    function heapAt(p, path, k, front, extra) {
      const K = MOBS.third.mound,
        l = w.levels[p.level],
        [x, y] = path[k],
        a = Math.atan2(path[k + 2][1] - path[k - 2][1], path[k + 2][0] - path[k - 2][0]),
        nx = -Math.sin(a),
        ny = Math.cos(a),
        r1 = l.ray(x, y, Math.atan2(ny, nx), K.wide),
        r2 = l.ray(x, y, Math.atan2(-ny, -nx), K.wide);
      if (r1 + r2 >= K.wide || r1 < 0.2 || r2 < 0.2) return null; // a passage, not a hall: something it can fill
      const cx = x + nx * (r1 - r2) * 0.5,
        cy = y + ny * (r1 - r2) * 0.5,
        r = (r1 + r2) * 0.5 + 0.35;
      if (l.dist(cx, cy) < 0.3) return null;
      // never within `clear` m of anybody, nor on any of the cast
      for (const q of w.players)
        if (!q.out && q.level === p.level && Math.hypot(q.x - cx, q.y - cy) < r + K.clear) return null;
      if (castAt(p.level, cx, cy, r + 1)) return null;
      // never on anything: the ground's things (a search, a way up or down, a light), nor anything lying on the floor
      if (l.around(cx, cy, r + 0.6).some(o => Math.hypot(o.x - cx, o.y - cy) < r + 0.6 + (o.R || 0))) return null;
      if (w.dropped().some(d => d.level === p.level && Math.hypot(d.x - cx, d.y - cy) < r + 0.6)) return null;
      // never in the crown's places (the plaque, the gravediggers' way and cellar, the crypt, his body)
      for (let n = 0; n <= 5; n++) {
        const f = crownAt(p.level, n);
        if (f && (Math.hypot(f.x - cx, f.y - cy) < 12 || (f.zone && f.zone(cx, cy) < 3))) return null;
      }
      if ((w.inRue && w.inRue(p.level, cx, cy)) || (w.inCrypt && w.inCrypt(p.level, cx, cy))) return null;
      // in no light at all, so nobody sees it come up
      for (let k = 0; k < 5; k++) {
        const u = k ? (k * Math.PI) / 2 : 0,
          d = k ? r : 0;
        if (w.litAt(p.level, cx + Math.cos(u) * d, cy + Math.sin(u) * d)) return null;
      }
      // a true wall: with it there, the way from one side to the other is gone or goes far round
      // its two sides: the first points of the way clear of it, back and on
      const o = {
          who: p.id,
          level: p.level,
          x: cx,
          y: cy,
          r,
          s: (w.h32(p.id, Math.floor(now()), SEAT + 91) * 6.28) % 6.28,
          a // which way the passage runs through it, for the shovels lying either side (draw/view2d.js)
        },
        e = r + 0.6,
        off = q => Math.hypot(q[0] - cx, q[1] - cy) > e && l.dist(q[0], q[1]) > 0.3;
      let i = k,
        j = k;
      while (i >= 0 && !off(path[i])) i--;
      while (j < path.length && !off(path[j])) j++;
      if (i < 0 || j >= path.length) return null;
      const [ax, ay] = path[i],
        [bx, by] = path[j],
        e2 = Math.hypot(bx - ax, by - ay) * 0.5;
      l.heap([...state.mounds.filter(m => m.level === p.level), o]);
      // three way-round searches a try (`tickMound`'s `budget`): they are the dear part. In front it looks 20 m each way for the
      // way round; behind it only has to see the passage closed
      if (budget-- <= 0) return null;
      const round = w.route(l, ax, ay, bx, by, false, 0.24, true, front ? 135 : 95),
        end = round.length ? round[round.length - 1] : [ax, ay],
        through = Math.hypot(end[0] - bx, end[1] - by) < 0.5,
        long = round.length * 0.3;
      heaps();
      if (through && long < 2 * e2 + 3) return null; // it would not close the passage
      if (front && extra != null && (!through || long > 2 * e2 + extra)) return null; // in front: an easy way round
      return o;
    }
    let budget = 0;
    function tickMound(m, p, c, t) {
      const K = MOBS.third.mound;
      if (small.mound || state.mounds.length || t - m.born < K.after) return;
      if (m.moundAt != null && t < m.moundAt) return;
      m.moundAt = t + K.every;
      budget = 3;
      const l = w.levels[p.level];
      let o = null;
      // behind: between the candle holder and a partner at least `behind` m back along the way
      for (const q of w.players) {
        if (o) break;
        if (q === p || q.out || q.dead || q.level !== p.level || Math.hypot(q.x - p.x, q.y - p.y) > 14) continue;
        const path = w.route(l, p.x, p.y, q.x, q.y, false, 0.24, true);
        if (path.length * 0.3 < K.behind) continue;
        const end = path[path.length - 1];
        if (!end || Math.hypot(end[0] - q.x, end[1] - q.y) > 1) continue;
        for (let k = 4; k + 4 < path.length && !o; k += 3) {
          o = heapAt(p, path, k, false);
          if (o) o.side = "behind";
        }
      }
      // in front, once the candle is half gone and nobody was behind
      const left = c ? c.left * w.RULES.redBurn : 0;
      if (!o && left <= K.front) {
        // the way on in front of them, as the passages run
        const h = heading(p),
          path = [
            [p.x, p.y],
            ...w.route(l, p.x, p.y, p.x + Math.cos(h) * 20, p.y + Math.sin(h) * 20, false, 0.24, true)
          ];
        for (let k = 2; k + 2 < path.length && !o; k++) {
          const d = Math.hypot(path[k][0] - p.x, path[k][1] - p.y);
          if (d < K.ahead[0] || d > K.ahead[1] || k % 3) continue;
          o = heapAt(p, path, k, true, left > K.late ? K.extra : null);
          if (o) o.side = "front";
        }
      }
      if (!o) return;
      small.mound = true;
      state.mounds.push(o);
      heaps();
      events.push({ type: "thirdmound", who: p.id, level: o.level, x: o.x, y: o.y, side: o.side });
    }
    /* His prints go on ahead and wait. Where: the way down to the crypt seven times in ten (the way he was going when he
       died), else somewhere the ground already leads, a dead end or wherever the passage runs on. Nothing is put there. */
    function ahead(m, p) {
      const l = w.levels[m.level];
      let to = null;
      if (rnd() < MOBS.third.toward) {
        let bd = 1e9;
        for (const o of l.around(p.x, p.y, 120))
          if (o.kind === "well" && o.down) {
            const dd = Math.hypot(o.x - p.x, o.y - p.y);
            if (dd < bd) {
              bd = dd;
              to = [o.x, o.y];
            }
          }
      }
      if (!to) to = further(p, p.look + (rnd() - 0.5) * 3, [6, 12]);
      if (!to) return;
      const path = w.route(l, p.x, p.y, to[0], to[1], false, 0.24, true) || [],
        pts = [[p.x, p.y], ...path];
      let gone = 0,
        n = 0;
      for (let k = 0; k + 1 < pts.length && gone < MOBS.third.go; k++) {
        const [x0, y0] = pts[k],
          [x1, y1] = pts[k + 1],
          L = Math.hypot(x1 - x0, y1 - y0) || 1,
          ux = (x1 - x0) / L,
          uy = (y1 - y0) / L;
        for (let s = 1; s < L && gone < MOBS.third.go; s += 0.36, gone += 0.36) {
          const side = n++ % 2 ? 1 : -1;
          lay(
            m,
            x0 + ux * s - uy * side * 0.1,
            y0 + uy * s + ux * side * 0.1,
            Math.atan2(uy, ux),
            side,
            now() + 0.2 + n * 0.05,
            70
          );
        }
      }
    }

    /* ---- the Court of Miracles (floor 3; HORROR-2, "The Court of Miracles"). The King of Thunes's subjects. Slumped
       figures among the bones of the galleries round the crypt, heads down; most are only bones. When they come for you,
       one has moved: they stand and come on only while your light is not on them (only yours: nobody can be your
       lookout), a crutch falls each time one is cured, the tin cup rattles nearer while your light is away. Close all
       round you, your light dies, the begging is at your ear, one small blow lands (Ric: "One small blow"; it never
       kills), and when the light comes back they are slumped where they were, and there is a sou in your pack. ---- */
    /* The slumped figures, public (bones are bones to everybody): placed from the fixed ground and the game's number, a
       cell at a time as somebody comes near it, never by digging the floor for them. */
    function tickSlumps() {
      const K = MOBS.court,
        seen = small.cells || (small.cells = {});
      for (const p of w.players) {
        if (p.out || p.dead || p.level !== 2) continue;
        const d = crownAt(2, 4);
        if (!d || Math.hypot(p.x - d.x, p.y - d.y) > K.ground + 12) continue;
        const l = w.levels[2],
          i0 = Math.floor((p.x - 14) / K.cell),
          i1 = Math.floor((p.x + 14) / K.cell),
          j0 = Math.floor((p.y - 14) / K.cell),
          j1 = Math.floor((p.y + 14) / K.cell);
        for (let j = j0; j <= j1; j++)
          for (let i = i0; i <= i1; i++) {
            const key = i + "," + j;
            if (seen[key]) continue;
            seen[key] = 1;
            if (w.h32(i, j, SEAT + 71 + w.game) > K.share) continue;
            for (let n = 0; n < 14; n++) {
              const x = (i + w.h32(i, n, SEAT + 72)) * K.cell,
                y = (j + w.h32(n, j, SEAT + 73)) * K.cell;
              if (Math.hypot(x - d.x, y - d.y) > K.ground || (w.inCrypt && w.inCrypt(2, x, y))) continue;
              const f = l.dist(x, y);
              if (f < 0.32 || f > 0.7) continue;
              // sitting against the wall, facing out into the passage
              let best = 0,
                a = 0;
              for (let k = 0; k < 12; k++) {
                const u = (k / 12) * 6.283,
                  r = l.ray(x, y, u, 3);
                if (r > best) {
                  best = r;
                  a = u;
                }
              }
              state.slumps.push({ id: key, level: 2, x, y, a });
              break;
            }
          }
      }
    }
    function court(p, members) {
      if (MOBS.court.off) return false;
      if (state.court.length || p.level !== 2 || crownTaken()) return false;
      const K = MOBS.court,
        d = directorOf(p),
        near = state.slumps.filter(
          s => s.level === 2 && Math.hypot(s.x - p.x, s.y - p.y) < K.reach && Math.hypot(s.x - p.x, s.y - p.y) > 2.5
        );
      if (near.length < K.figs[0]) return false;
      near.sort(
        (a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y) || (a.id < b.id ? -1 : 1)
      );
      const v = vary(d, "court"),
        n = Math.min(near.length, K.figs[0] + Math.floor(rnd() * (K.figs[1] - K.figs[0] + 1)));
      const figs = near.slice(0, n).map(s => ({
        s: s.id,
        x: s.x,
        y: s.y,
        home: [s.x, s.y],
        a: s.a,
        up: false,
        dir: s.a,
        path: [],
        gait: 0,
        think: 0
      }));
      const m = {
        who: p.id,
        all: members || null,
        level: 2,
        born: now(),
        until: now() + span(K.life),
        figs,
        next: now() + (v.includes("early") ? 1 : span(K.stand)),
        cup: now() + span(K.cup),
        end: null,
        vary: v,
        off: 0
      };
      // `standing`: one is already up when you come in, the one where you held your light last time if there is one (P6)
      if (v.includes("standing")) {
        const h = d.held,
          f = h
            ? figs.slice().sort((a, b) => Math.hypot(a.x - h[0], a.y - h[1]) - Math.hypot(b.x - h[0], b.y - h[1]))[0]
            : figs[figs.length - 1];
        f.up = true;
      }
      state.court.push(m);
      events.push({ type: "courtcomes", who: p.id, all: m.all });
      return true;
    }
    function endCourt(m, ended) {
      const i = state.court.indexOf(m);
      if (i < 0) return;
      state.court.splice(i, 1);
      if (!ended) return;
      const q = w.players[m.end.on];
      if (!q) return;
      directorOf(q).ends.court++;
      w.give(q, "sou");
      events.push({ type: "courtend", who: q.id, x: q.x, y: q.y, level: q.level });
    }
    function tickCourt(dt) {
      const K = MOBS.court;
      for (const m of state.court.slice()) {
        const t = now(),
          ids = m.all || [m.who],
          on = ids.map(i => w.players[i]).filter(q => q && !q.dead && !q.out && q.level === 2);
        if (m.end) {
          const q = w.players[m.end.on],
            e = t - m.end.at;
          if (q && !m.end.hit && e > K.blowAt) {
            m.end.hit = true;
            if (!q.dead) {
              const f = m.figs[0],
                a = Math.atan2(q.y - (f ? f.y : q.y + 1), q.x - (f ? f.x : q.x));
              w.hurt(q, Math.min(K.harm, Math.max(0, q.hp - 0.04)), a, "court");
              events.push({ type: "courtblow", who: q.id });
            }
          }
          if (e > K.blind + 0.2) {
            for (const f of m.figs) {
              f.up = false;
              f.x = f.home[0];
              f.y = f.home[1];
            }
            endCourt(m, true);
          }
          continue;
        }
        if (!on.length || crownTaken() || t > m.until) {
          endCourt(m, false);
          continue;
        }
        if (!on.some(onCourt)) {
          m.off += dt;
          if (m.off > MOBS.third.off) {
            endCourt(m, false);
            continue;
          }
        } else m.off = 0;
        // whose light holds them: only yours, alone; anybody's, in the group's version (the lookout: Coil-Head's rule, N10)
        const watch = m.all ? w.players.filter(q => !q.dead && !q.out && q.level === 2) : on;
        const lit = f => watch.some(q => w.litBy(q, f.x, f.y) > 0.03);
        const l = w.levels[2],
          v = on[0];
        for (const f of m.figs)
          if (lit(f) && f.up) {
            const d = directorOf(v);
            d.held = [f.x, f.y];
          }
        // one more stands, somewhere out of the light; each time, a crutch falls (the one hit: N14)
        if (t > m.next) {
          m.next = t + span(K.stand);
          const can = m.figs.filter(f => !f.up && !lit(f));
          if (can.length) {
            const f = can[Math.floor(rnd() * can.length)];
            f.up = true;
            events.push({ type: "crutch", who: m.who, all: m.all, level: 2, x: f.x, y: f.y });
          }
        }
        // the standing ones come on while no light is on them, and stop the moment one is
        let close = 0,
          near = null,
          nd = 1e9;
        for (const f of m.figs) {
          if (!f.up) continue;
          let tgt = on[0],
            td = 1e9;
          for (const q of on) {
            const dd = Math.hypot(q.x - f.x, q.y - f.y);
            if (dd < td) {
              td = dd;
              tgt = q;
            }
          }
          if (td < K.ring) close++;
          if (td < nd) {
            nd = td;
            near = f;
          }
          if (lit(f)) {
            f.dir = Math.atan2(tgt.y - f.y, tgt.x - f.x);
            continue;
          }
          if (td > K.close) {
            f.think -= dt;
            if (f.think <= 0) {
              f.think = 0.7;
              f.path = w.route(l, f.x, f.y, tgt.x, tgt.y, false, 0.22, true) || [];
            }
            step(f, l, dt, K.walk);
          }
        }
        // the tin cup, nearer each time, while your light is away from every one of them (not at all, one visit in a few)
        if (!m.vary.includes("mute") && near && t > m.cup && !m.figs.some(f => f.up && lit(f))) {
          m.cup = t + span(K.cup);
          events.push({ type: "cup", who: m.who, all: m.all, level: 2, x: near.x, y: near.y });
        }
        // close all round you: the end, on whichever of you is nearest them
        const ups = m.figs.filter(f => f.up).length;
        if (close >= Math.min(K.round, m.figs.length)) {
          let q = on[0],
            qd = 1e9;
          for (const o of on) {
            let s = 0;
            for (const f of m.figs) if (f.up) s += Math.hypot(o.x - f.x, o.y - f.y);
            if (s < qd) {
              qd = s;
              q = o;
            }
          }
          q.dark = t + K.blind;
          m.end = { at: t, on: q.id, hit: false };
          events.push({ type: "courtclose", who: q.id, all: m.all, level: 2, x: q.x, y: q.y });
        }
        void ups;
      }
    }

    /* ---- the two things that only happen to a group (HORROR-2's third pass, "What is shared, and what is yours alone").
       Each needs two or more living players within 15 m of each other on that monster's ground, all of them in Build,
       happens at most once a game per server, and afterwards all of them go quiet. ---- */
    function tickGroups(dt) {
      const K = MOBS.director,
        t = now();
      const groupOf = (p, onG) =>
        w.players.filter(
          q => !q.out && !q.dead && q.level === p.level && onG(q) && Math.hypot(q.x - p.x, q.y - p.y) < K.near
        );
      const ready = qs =>
        qs.length >= 2 &&
        qs.every(q => {
          const d = q.director;
          return d && d.s === "build" && !mine(q) && !hunting(q) && !holding(q) && below(q);
        });
      /* One set too many (the third man): while two or more of you walk together and somebody holds the red candle lit,
         one more set of fresh green prints than there are of you, a beat behind; then it goes on ahead alone towards the
         way down and fades. Shackleton, Worsley and Crean each felt one more walking with them. Nobody is hurt. */
      if (!small.oneset)
        for (const p of w.players) {
          if (p.out || p.dead || !onThird(p) || !redLit(p)) continue;
          const qs = groupOf(p, onThird);
          if (!ready(qs) || die(p, 20) >= K.oneset * dt) continue;
          small.oneset = true;
          const c = mid(qs);
          state.oneset.push({
            level: 1,
            members: qs.map(q => q.id),
            born: t,
            until: t + span(MOBS.third.extra),
            x: c[0],
            y: c[1],
            walked: 0,
            k: 0,
            prints: [],
            phase: "with",
            gait: 0
          });
          events.push({ type: "oneset", level: 1, x: c[0], y: c[1] });
          break;
        }
      for (const m of state.oneset.slice()) {
        const qs = m.members.map(i => w.players[i]).filter(q => q && !q.out && !q.dead && q.level === 1);
        for (let i = m.prints.length; i--;) if (t - m.prints[i].t > m.prints[i].life) m.prints.splice(i, 1);
        if (!qs.length || t > m.until + 25) {
          state.oneset.splice(state.oneset.indexOf(m), 1);
          continue;
        }
        if (m.phase === "with") {
          const c = mid(qs),
            dx = c[0] - m.x,
            dy = c[1] - m.y,
            dd = Math.hypot(dx, dy);
          if (dd > 0.36) {
            const h = Math.atan2(dy, dx),
              s = ++m.k % 2 ? 1 : -1,
              o = h + Math.PI / 2;
            m.x = c[0];
            m.y = c[1];
            m.gait += dd;
            m.prints.push({
              x: c[0] - Math.cos(h) * 1.1 + Math.cos(o) * s * 0.1,
              y: c[1] - Math.sin(h) * 1.1 + Math.sin(o) * s * 0.1,
              a: h,
              side: s,
              t: t + 0.17,
              life: 60
            });
            if (m.prints.length > 80) m.prints.shift();
          }
          if (t > m.until) {
            m.phase = "on";
            const l = w.levels[1];
            let to = null,
              bd = 1e9;
            for (const o of l.around(c[0], c[1], 120))
              if (o.kind === "well" && o.to > 1) {
                const d2 = Math.hypot(o.x - c[0], o.y - c[1]);
                if (d2 < bd) {
                  bd = d2;
                  to = [o.x, o.y];
                }
              }
            const path = to ? w.route(l, c[0], c[1], to[0], to[1], false, 0.24, true) || [] : [],
              pts = [c, ...path];
            let gone = 0,
              n = 0;
            for (let k = 0; k + 1 < pts.length && gone < 9; k++) {
              const [x0, y0] = pts[k],
                [x1, y1] = pts[k + 1],
                L = Math.hypot(x1 - x0, y1 - y0) || 1,
                ux = (x1 - x0) / L,
                uy = (y1 - y0) / L;
              for (let s = 1; s < L && gone < 9; s += 0.36, gone += 0.36) {
                const side = n++ % 2 ? 1 : -1;
                m.prints.push({
                  x: x0 + ux * s - uy * side * 0.1,
                  y: y0 + uy * s + ux * side * 0.1,
                  a: Math.atan2(uy, ux),
                  side,
                  t: t + n * 0.45,
                  life: 24
                });
              }
            }
          }
        }
      }
      /* The lookout (the Court): with the group together the Court obeys anybody's light, not only yours, so one of you
         has to keep a beam on them while the others pass. Alone, only your own light counts. */
      if (!small.lookout && !state.court.length && !crownTaken())
        for (const p of w.players) {
          if (p.out || p.dead || !onCourt(p)) continue;
          const qs = groupOf(p, onCourt);
          if (!ready(qs) || die(p, 21) >= K.lookout * dt) continue;
          if (
            court(
              p,
              qs.map(q => q.id)
            )
          ) {
            small.lookout = true;
            for (const q of qs) {
              const d = directorOf(q);
              d.s = "on";
              d.at = t;
            }
          }
          break;
        }
      for (const m of state.oneset)
        for (const i of m.members) {
          const q = w.players[i];
          if (q && q.director) {
            q.director.s = "on";
          }
        }
    }
    const mid = qs => {
      let x = 0,
        y = 0;
      for (const q of qs) {
        x += q.x;
        y += q.y;
      }
      return [x / qs.length, y / qs.length];
    };

    /* ---- the red ones (37), many of them (Ric, 2026-12-24; README, "The red ones"). Hundreds live on floor 3, and you
       know them by their laughing, now and then, from somewhere in the dark (`tickMany`), and by a few of them crossing
       the edge of your light. When one of you gets one, everybody on the floor does (`red`): he runs in from behind
       (`come`), gets on your back (`on`) and goes through your pack. Hit off (by you with any swing, or by a friend) he
       drops what he took, runs, and is back in a while. Open your pack down there and there may be a hand or a face in it
       whether or not one is near you (`peekAt`). None goes into the crypt. With the crown lifted, near a way up, twenty
       or thirty come up the way behind you (`rushAt`, `rush`): they follow your own trail, so they are always behind you
       and never in the stone. One or two follow you up. Real for everybody. All dice are hashes (`die`), never `rnd()`. ---- */
    const hauntOf = p => p.haunt || (p.haunt = { borrowed: null, red: null, on: {}, sign: null });
    const crypt = p => !!w.inCrypt && w.inCrypt(p.level, p.x, p.y);
    const RED_FLOOR = 2;
    // one for you, and one for everybody else on the floor who has none; true if yours is on his way
    function red(p) {
      if (!redCome(p, MOBS.red.times)) return false;
      for (const q of w.players)
        if (q !== p && below(q) && q.level === p.level && redCome(q, MOBS.red.times)) {
          const a = q.floorIntro;
          if (a && a.level === q.level && a.done) a.done.red = true;
        }
      return true;
    }
    function redCome(p, left) {
      if (state.reds.some(m => m.who === p.id)) return true;
      if (crypt(p)) return false;
      const l = w.levels[p.level];
      let best = null;
      for (let k = 0; k < 12; k++) {
        const a = p.look + Math.PI + (die(p, 300 + k) - 0.5) * 2,
          r = l.ray(p.x, p.y, a, 12) - 0.4;
        if (r > 1 && (!best || r > best.r)) best = { a, r };
      }
      if (!best) return false;
      hauntOf(p).again = null;
      state.reds.push({
        who: p.id,
        level: p.level,
        x: p.x + Math.cos(best.a) * best.r,
        y: p.y + Math.sin(best.a) * best.r,
        dir: best.a + Math.PI,
        phase: "come",
        t: w.now(),
        gait: 0,
        path: [],
        go: 0,
        has: [],
        took: 0,
        left
      });
      return true;
    }
    const redOff = m => {
      const i = state.reds.indexOf(m);
      if (i >= 0) state.reds.splice(i, 1);
    };
    // what he took, down where he is
    function redSpill(m) {
      for (const t of m.has || []) w.layAt(m.level, m.x, m.y, t);
      m.has = [];
    }
    function redGoes(m) {
      redSpill(m);
      redOff(m);
    }
    function redGrab(p, m, k) {
      const can = p.bag.filter(t => t.id !== p.use && MOBS.red.takes.includes(t.what) && !t.mine && !t.red);
      if (!can.length) return false;
      const t = can[Math.floor(die(p, 340 + k) * can.length)];
      p.bag.splice(p.bag.indexOf(t), 1);
      m.has.push(t);
      m.took++;
      events.push({ type: "redtook", who: p.id, what: t.what });
      return true;
    }
    function redBolt(m, from) {
      m.phase = "bolt";
      m.t = w.now();
      const away = from ? Math.atan2(m.y - from.y, m.x - from.x) : m.dir,
        f = further({ level: m.level, x: m.x, y: m.y }, away, [4, 14]);
      m.tx = f ? f[0] : m.x;
      m.ty = f ? f[1] : m.y;
    }
    const boltSound = m => events.push({ type: "redbolt", level: m.level, x: m.x, y: m.y });
    // off for a while, and then back, if he has any more goes in him
    function redLater(m, wait) {
      const p = w.players[m.who];
      if (p && m.left > 0) hauntOf(p).again = { at: w.now() + span2(p, 320, wait), left: m.left - 1 };
    }
    function redHit(m, p) {
      if (m.phase !== "rush" && m.who != null) redLater(m, MOBS.red.again);
      redSpill(m);
      redBolt(m, p);
      boltSound(m);
    }
    /* Where you have walked, for the ones behind you to run along: a point every half metre, each with how far along it
       is. Kept only once the crown is lifted, on the two floors they can be after you on. */
    const crownUp = () => {
      const C = w.crown && w.crown(),
        st = C && C.state;
      return !!(st && st.taken && !st.won);
    };
    const r2 = v => Math.round(v * 100) / 100;
    function redTrail(p, up) {
      const h = hauntOf(p);
      if (!up || p.out || p.dead || (p.level !== RED_FLOOR && p.level !== RED_FLOOR - 1)) {
        h.trail = null;
        return;
      }
      if (!h.trail || h.trail.level !== p.level) h.trail = { level: p.level, pts: [[r2(p.x), r2(p.y), 0]] };
      const P = h.trail.pts,
        e = P[P.length - 1],
        d = Math.hypot(p.x - e[0], p.y - e[1]);
      if (d >= 0.5) P.push([r2(p.x), r2(p.y), r2(e[2] + d)]);
      if (P.length > 90) P.shift();
    }
    const along = (T, p) => {
      const e = T.pts[T.pts.length - 1];
      return e[2] + Math.hypot(p.x - e[0], p.y - e[1]);
    };
    function trailAt(T, S, p) {
      const P = T.pts;
      let b = [p.x, p.y, along(T, p)];
      for (let i = P.length; i--;) {
        const a = P[i];
        if (S >= a[2]) {
          const u = Math.min(1, (S - a[2]) / Math.max(0.01, b[2] - a[2])),
            dx = b[0] - a[0],
            dy = b[1] - a[1];
          return [a[0] + dx * u, a[1] + dy * u, dx || dy ? Math.atan2(dy, dx) : p.look];
        }
        b = a;
      }
      const c = P[1] || [p.x, p.y];
      return [P[0][0], P[0][1], Math.atan2(c[1] - P[0][1], c[0] - P[0][0])];
    }
    /* Near a way up with the crown lifted. By the way he would walk, not through the stone; from somewhere behind him that
       is dark and out of everybody's reach. */
    function rushAt(p) {
      const R = MOBS.red.rush,
        h = hauntOf(p),
        t = w.now();
      if (p.level !== RED_FLOOR || !below(p) || crypt(p) || !h.trail || t < (h.rush || 0) || t < (h.look || 0)) return;
      h.look = t + 0.5;
      if (state.reds.some(m => m.phase === "rush" && m.level === p.level && Math.hypot(m.x - p.x, m.y - p.y) < 25))
        return;
      const l = w.levels[p.level],
        near = l
          .around(p.x, p.y, R.near)
          .filter(o => o.kind === "well" && o.to < p.level && Math.hypot(o.x - p.x, o.y - p.y) < R.near)
          .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))[0];
      if (!near) return;
      const way = w.route(l, p.x, p.y, near.x, near.y, false, 0.24, true, 145);
      let go = 0,
        at = [p.x, p.y];
      for (const q of way || []) {
        go += Math.hypot(q[0] - at[0], q[1] - at[1]);
        at = q;
      }
      if (go > R.walk || Math.hypot(at[0] - near.x, at[1] - near.y) > 1.2) return;
      const T = h.trail,
        S = along(T, p);
      let back = null;
      for (let b = R.back[0]; b <= R.back[1] && S - b >= T.pts[0][2]; b++) {
        const [x, y] = trailAt(T, S - b, p);
        if (w.inCrypt && w.inCrypt(p.level, x, y)) continue;
        if (w.players.some(q => !q.out && !q.dead && q.level === p.level && Math.hypot(q.x - x, q.y - y) < 7)) continue;
        if (w.litAt && w.litAt(p.level, x, y)) continue;
        // only on his way to it: just come down and walking off, they would come from the ladder's side
        if (Math.hypot(x - near.x, y - near.y) < Math.hypot(p.x - near.x, p.y - near.y) + 4) continue;
        back = b;
        break;
      }
      if (back == null) return;
      h.rush = t + R.again;
      const n = Math.round(R.n[0] + die(p, 400) * (R.n[1] - R.n[0]));
      for (let k = 0; k < n; k++) {
        const s = Math.max(T.pts[0][2], S - back - k * 0.2),
          [x, y, dir] = trailAt(T, s, p);
        state.reds.push({
          who: null,
          prey: p.id,
          level: p.level,
          x,
          y,
          dir,
          phase: "rush",
          t,
          until: t + R.life,
          S: s,
          k,
          side: r2((die(p, 410 + k) - 0.5) * 1.7),
          off: 0,
          gait: die(p, 450 + k) * 2,
          has: [],
          took: 0
        });
      }
      scared(p);
      const [x, y] = trailAt(T, S - back, p);
      events.push({ type: "redrush", who: p.id, level: p.level, x, y });
    }
    function redRush(m, dt) {
      const R = MOBS.red.rush,
        t = w.now(),
        q = w.players[m.prey],
        l = w.levels[m.level],
        T = q && q.haunt && q.haunt.trail;
      if (m.phase === "climb") {
        if (t < m.t) return;
        m.phase = "rush";
      }
      if (!q || q.out || q.dead || !T || q.level !== m.level || crypt(q) || t > m.until) {
        redBolt(m, q);
        return;
      }
      const goal = along(T, q) - 0.35 - m.k * R.apart - Math.abs(m.side) * 0.4,
        was = m.S;
      if (m.S < goal) m.S = Math.min(goal, Math.max(m.S, T.pts[0][2]) + (m.up ? R.upSpeed : R.speed) * dt);
      m.gait += Math.max(0, m.S - was);
      // as far to his own side of your trail as the way is wide, a little of it at a time so none jumps at a corner
      const [x, y, a] = trailAt(T, m.S, q);
      let wide = m.side * Math.min(1, Math.max(0, (along(T, q) - m.S - 0.3) / 1.6)); // the front ones close in on you
      for (let n = 0; n < 5 && l.dist(x - Math.sin(a) * wide, y + Math.cos(a) * wide) < 0.12; n++)
        wide = n < 4 ? wide * 0.6 : 0;
      m.off += Math.max(-1.5 * dt, Math.min(1.5 * dt, wide - m.off));
      if (l.dist(x - Math.sin(a) * m.off, y + Math.cos(a) * m.off) < 0.08) m.off = wide;
      m.x = x - Math.sin(a) * m.off;
      m.y = y + Math.cos(a) * m.off;
      m.dir = Math.hypot(q.x - m.x, q.y - m.y) < 1.5 ? Math.atan2(q.y - m.y, q.x - m.x) : a;
      for (const v of w.players) {
        if (v.out || v.dead || v.level !== m.level || (m.up && v.climb) || Math.hypot(v.x - m.x, v.y - m.y) > 0.6)
          continue;
        const h = hauntOf(v);
        if (t < (h.clawed || 0)) continue;
        h.clawed = t + (m.up ? R.upEvery : R.every);
        blow(v, R.harm, Math.atan2(v.y - m.y, v.x - m.x), "reds");
        if (!v.dead && die(v, 480 + m.k) < R.grab && redGrab(v, m, m.k)) {
          redBolt(m, v);
          boltSound(m);
        }
        return;
      }
    }
    // up the way after somebody: the nearest one or two of those behind him; the rest are left at the foot of it
    function redFollow(p) {
      const R = MOBS.red.rush,
        after = state.reds
          .filter(m => m.phase === "rush" && m.prey === p.id && m.level === RED_FLOOR)
          .sort((a, b) => a.k - b.k);
      if (!after.length) return;
      const n = die(p, 490) < 0.5 ? R.up[0] : R.up[1];
      for (const [i, m] of after.entries())
        if (i < n) {
          redSpill(m);
          Object.assign(m, {
            up: true,
            level: p.level,
            x: p.x,
            y: p.y,
            phase: "climb",
            t: w.now() + 1.5 + i * 1.2,
            until: w.now() + R.stay,
            S: 0,
            k: i
          });
        } else redBolt(m, null);
    }
    /* A hand or a face in your pack as it opens, with one of them near you or not (Ric: "sometimes they will apear in your
       backpack even when they arent close to you"). Always, if one is on you. The page draws it (papers.js `redOne`). */
    function peekAt(p) {
      const h = hauntOf(p),
        open = !!p.busy && p.paper === "pack" && !p.out && !p.dead;
      if (open === !!h.pk) return;
      h.pk = open;
      if (!open || !below(p) || crypt(p)) return;
      const t = w.now(),
        mine = state.reds.some(m => m.phase === "on" && m.who === p.id);
      if (!mine && (p.level !== RED_FLOOR || t < (h.peek || 0) || die(p, 500) >= MOBS.red.peek)) return;
      const n = h.peeks || 0;
      h.peeks = n + 1;
      h.peek = t + span2(p, 501, MOBS.red.peekGap);
      events.push({
        type: n === 0 || (n > 1 && die(p, 502) < 0.5) ? "redhand" : "redface",
        who: p.id,
        level: p.level,
        x: p.x,
        y: p.y
      });
    }
    // the rest of them: laughing in the dark, and a few of them crossing the edge of somebody's light
    function tickMany() {
      const K = MOBS.red,
        t = w.now(),
        R = small.reds || (small.reds = { laugh: null, echo: null, runs: null }),
        qs = w.players.filter(q => below(q) && q.level === RED_FLOOR && !crypt(q));
      if (!qs.length) {
        R.laugh = R.echo = R.runs = null;
        return;
      }
      const one = qs[Math.floor(die(qs[0], 520) * qs.length)];
      if (R.laugh == null) R.laugh = t + span2(one, 521, K.first);
      if (R.runs == null) R.runs = t + span2(one, 522, K.runs);
      const laugh = () => {
        const a = die(one, 523) * 6.283,
          d = 9 + die(one, 524) * 7;
        events.push({
          type: "sign",
          what: "giggle",
          by: one.id,
          level: one.level,
          x: one.x + Math.cos(a) * d,
          y: one.y + Math.sin(a) * d
        });
      };
      if (t >= R.laugh) {
        laugh();
        R.laugh = t + span2(one, 525, crownUp() ? K.late : K.laugh);
        if (die(one, 526) < 0.6) R.echo = t + 0.8 + die(one, 527) * 1.6; // and another of them answers
      }
      if (R.echo != null && t >= R.echo) {
        R.echo = null;
        laugh();
      }
      if (t >= R.runs) {
        const f = further(one, one.look, [5.5, 9]);
        if (!f || Math.hypot(f[0] - one.x, f[1] - one.y) < 3.8) {
          R.runs = t + 3;
          return;
        }
        R.runs = t + span2(one, 528, K.runs);
        const l = w.levels[one.level],
          n = Math.round(K.pack[0] + die(one, 529) * (K.pack[1] - K.pack[0]));
        for (let k = 0; k < n; k++) {
          const q =
              w.settle(l, f[0] + (die(one, 530 + k) - 0.5) * 1.2, f[1] + (die(one, 540 + k) - 0.5) * 1.2, 0.1) || f,
            m = { who: null, level: one.level, x: q[0], y: q[1], dir: one.look, gait: k, has: [], took: 0 };
          redBolt(m, one);
          state.reds.push(m);
          if (!k) boltSound(m);
        }
      }
    }
    function tickReds(dt) {
      const K = MOBS.red,
        t = w.now(),
        up = crownUp();
      for (const p of w.players) {
        const h = hauntOf(p),
          was = h.trail && h.trail.level;
        redTrail(p, up);
        if (was === RED_FLOOR && h.trail && h.trail.level === RED_FLOOR - 1) redFollow(p);
        if (up) rushAt(p);
        peekAt(p);
        if (h.again && (p.out || p.level !== RED_FLOOR)) h.again = null;
        if (h.again && t >= h.again.at && below(p) && !redCome(p, h.again.left)) h.again.at = t + 5;
      }
      tickMany();
      for (const m of state.reds.slice()) {
        const l = w.levels[m.level];
        if (m.phase === "bolt") {
          // off down the way, faster than anybody, and gone
          const gx = m.tx - m.x,
            gy = m.ty - m.y,
            go = Math.hypot(gx, gy),
            s2 = Math.min(go, K.bolt * dt);
          if (go > 0.05) {
            const q = w.settle(l, m.x + (gx / go) * s2, m.y + (gy / go) * s2, 0.1);
            if (q) [m.x, m.y] = q;
            m.dir = Math.atan2(gy, gx);
            m.gait += s2;
          }
          if (go < 0.2 || t - m.t > 2.2) redGoes(m);
          continue;
        }
        if (m.phase === "rush" || m.phase === "climb") {
          redRush(m, dt);
          continue;
        }
        const p = w.players[m.who];
        if (!p || p.dead || p.out || p.level !== m.level) {
          redGoes(m);
          continue;
        }
        if (crypt(p)) {
          // not in there
          redBolt(m, p);
          boltSound(m);
          continue;
        }
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        if (m.phase === "come") {
          if (d < K.look && d > 0.6 && !p.busy && w.shone(p, m.x, m.y) > 0.05) {
            redLater(m, K.shy);
            redBolt(m, p);
            boltSound(m);
            continue;
          }
          if (d < 0.45) {
            m.phase = "on";
            m.t = t;
            m.next = t + span2(p, 330, K.steal);
            m.laugh = t + 5 + die(p, 331) * 6;
            m.zip = false;
            events.push({ type: "redon", who: p.id, level: m.level, x: p.x, y: p.y });
            continue;
          }
          if (t - m.t > 40) {
            redLater(m, K.shy);
            redGoes(m);
            continue;
          }
          const a = Math.atan2(p.y - m.y, p.x - m.x);
          if (l.ray(m.x, m.y, a, d) >= d - 0.15) {
            const s2 = Math.min(d, K.come * dt),
              q = w.settle(l, m.x + Math.cos(a) * s2, m.y + Math.sin(a) * s2, 0.1);
            if (q) [m.x, m.y] = q;
            m.dir = a;
            m.gait += s2;
            m.path = [];
          } else {
            if (!m.path.length || t > m.go) {
              m.go = t + 0.7;
              m.path = w.route(l, m.x, m.y, p.x, p.y, false, 0.2, true);
            }
            step(m, l, dt, K.come);
          }
          continue;
        }
        // on your back, and in your pack
        m.x = p.x - Math.cos(p.look) * 0.2;
        m.y = p.y - Math.sin(p.look) * 0.2;
        m.dir = p.look;
        if (t >= m.laugh) {
          m.laugh = t + 9 + die(p, 332) * 9;
          events.push({ type: "redlaugh", who: p.id, level: m.level, x: m.x, y: m.y });
        }
        if (!m.zip && t >= m.next - 2.5) {
          m.zip = true;
          events.push({ type: m.took ? "redrummage" : "redunzip", who: p.id, level: m.level, x: p.x, y: p.y });
        }
        if (t >= m.next) {
          m.zip = false;
          m.next = t + span2(p, 333, K.steal);
          const got = redGrab(p, m, 0);
          if (!got || m.took >= K.carry) {
            // he has what he wants; a milk tooth for it
            w.give(p, "tooth");
            events.push({ type: "redtooth", who: p.id });
            redBolt(m, p);
            boltSound(m);
          }
        }
      }
    }

    /* ---- the wisp (27), remade (HORROR-2, "The wisp, remade: a friend's light", built 2026-12-06). A flashlight at the
       far end of a gallery is a friend: the wisp is a friend's light that is not a friend. After its sign (a flashlight
       clicking on ahead, heard by everybody near) only you see it: a beam drawn as a player's is, pointing away, walking
       when you walk and stopping when you stop, always away from you and your friends. Its footsteps are your own, in step
       with yours (sound-scene.js). Follow it `seen` s and it turns its light onto you and holds (`wisplooks`), then goes
       out, and its steps, your steps, start coming towards you (`come`), even when you walk away. Alone, round one more
       corner it stands with its back to you, in your clothes; it turns, no face (close-up 27), and holds its light in
       your eyes: the screen goes white (`wispwhite`). Then it is gone, and on the floor in front of you are your own
       footprints going away from you, where you have not walked; real for everybody. It never hurts you and there is
       nothing at the end of it. Stop following and in a minute it gives up, its steps walking off. The cross keeps it
       off. ---- */
    function wisp(p) {
      if (MOBS.wisp.off) return false;
      const d = directorOf(p);
      if ((d.ends.wisp || 0) >= MOBS.director.ends || p.cross > w.now()) return false;
      const at = d.wat || further(p, p.look, MOBS.wisp.show);
      d.wat = null;
      if (!at) return false;
      state.wisps.push({
        who: p.id,
        level: p.level,
        x: at[0],
        y: at[1],
        phase: "light",
        born: w.now(),
        follow: 0,
        idle: 0,
        dir: Math.atan2(at[1] - p.y, at[0] - p.x),
        gait: 0,
        tx: null,
        ty: null
      });
      return true;
    }
    function further(p, around, [lo, hi]) {
      const l = w.levels[p.level];
      let best = null;
      for (let k = 0; k < 20; k++) {
        const a = around + (k / 20 - 0.5) * 2.2,
          r = l.ray(p.x, p.y, a, hi);
        if (r >= lo * 0.7 && (!best || r > best.r)) best = { a, r };
      }
      if (!best) return null;
      const d = best.r - 0.5;
      return [p.x + Math.cos(best.a) * d, p.y + Math.sin(best.a) * d];
    }
    const wispOff = m => {
      const i = state.wisps.indexOf(m);
      if (i >= 0) state.wisps.splice(i, 1);
    };
    // the way away from you and from anybody else on the floor
    function awayFrom(m, p) {
      let x = m.x - p.x,
        y = m.y - p.y;
      const n = Math.hypot(x, y) || 1;
      x /= n;
      y /= n;
      for (const q of w.players)
        if (q !== p && !q.out && !q.dead && q.level === m.level) {
          const e = Math.hypot(m.x - q.x, m.y - q.y);
          if (e < 40 && e > 0.1) {
            x += ((m.x - q.x) / e) * 0.7;
            y += ((m.y - q.y) / e) * 0.7;
          }
        }
      return Math.atan2(y, x);
    }
    function wispStep(m, l, s, dir) {
      const q = w.settle(l, m.x + Math.cos(dir) * s, m.y + Math.sin(dir) * s, 0.15);
      if (q) {
        [m.x, m.y] = q;
        m.gait += s;
        return true;
      }
      return false;
    }
    function tickWisps(dt) {
      const K = MOBS.wisp,
        t = w.now();
      for (const m of state.wisps.slice()) {
        const p = w.players[m.who],
          l = w.levels[m.level];
        if (!p || p.dead || p.out || p.level !== m.level || t - m.born > K.life || p.cross > t) {
          wispOff(m);
          continue;
        }
        const d = Math.hypot(p.x - m.x, p.y - m.y),
          alone = !w.players.some(
            q => q !== p && !q.out && q.level === p.level && Math.hypot(q.x - p.x, q.y - p.y) < K.alone
          ),
          moving = p.speed > 0.3;
        const toward = moving && Math.cos(Math.atan2(m.y - p.y, m.x - p.x) - Math.atan2(p.vy, p.vx)) > 0.5;
        if (m.phase === "light") {
          if (toward) {
            m.follow += dt;
            m.idle = 0;
          } else m.idle += dt;
          if (m.idle > K.give) {
            events.push({ type: "wispoff", who: p.id, level: m.level, x: m.x, y: m.y });
            wispOff(m);
            continue;
          }
          // it walks when you walk, at your pace, away from you and your friends
          if (moving) {
            if (m.tx == null || Math.hypot(m.tx - m.x, m.ty - m.y) < 0.4) {
              const f = further({ ...p, x: m.x, y: m.y }, awayFrom(m, p), [5, 12]);
              if (f) {
                m.tx = f[0];
                m.ty = f[1];
              }
            }
            if (m.tx != null) {
              const go = Math.atan2(m.ty - m.y, m.tx - m.x);
              if (wispStep(m, l, Math.min(p.speed * dt, Math.hypot(m.tx - m.x, m.ty - m.y)), go)) m.dir = go;
              else m.tx = null;
            }
          }
          // too near: round the bend, its light goes, and it is further on
          if (d < K.close) {
            const at = further({ ...p, x: m.x, y: m.y }, awayFrom(m, p), K.show);
            if (at) {
              m.x = at[0];
              m.y = at[1];
              m.tx = null;
            } else {
              wispOff(m);
              continue;
            }
          }
          if (m.follow > K.seen && d < 20 && w.open(m.level, m.x, m.y, p.x, p.y)) {
            m.phase = "look";
            m.t = t;
            events.push({ type: "wisplooks", who: p.id, level: m.level, x: m.x, y: m.y });
          }
          continue;
        }
        if (m.phase === "look") {
          m.dir = Math.atan2(p.y - m.y, p.x - m.x);
          if (t - m.t > K.glare) {
            m.phase = "come";
            m.t = t;
            m.idle = 0;
            events.push({ type: "wispdark", who: p.id, level: m.level, x: m.x, y: m.y });
          }
          continue;
        }
        if (m.phase === "come") {
          // in the dark, your steps coming at you, in step with yours: they move only when you do
          if (moving) {
            m.idle = 0;
            const go = Math.atan2(p.y - m.y, p.x - m.x);
            if (!wispStep(m, l, p.speed * K.come * dt, go)) {
              const at = further({ ...p, x: m.x, y: m.y }, go, [1, 3]);
              if (at) {
                m.x = at[0];
                m.y = at[1];
              }
            }
            m.dir = go;
          } else if ((m.idle += dt) > K.give) {
            events.push({ type: "wispoff", who: p.id, level: m.level, x: m.x, y: m.y });
            wispOff(m);
            continue;
          }
          if (d < 5) {
            if (!alone || m.follow < K.follow) {
              events.push({ type: "wispoff", who: p.id, level: m.level, x: m.x, y: m.y });
              wispOff(m);
              continue;
            }
            const at = further(p, p.look, K.back);
            if (!at) continue;
            Object.assign(m, { phase: "back", x: at[0], y: at[1], dir: Math.atan2(at[1] - p.y, at[0] - p.x) });
          }
          if (toward) m.follow += dt;
          continue;
        }
        if (m.phase === "back" && d < 5 && w.sees(m.x, m.y, p)) {
          m.phase = "turned";
          m.t = t;
          m.dir = Math.atan2(m.y - p.y, m.x - p.x);
          closeup(p, 27);
          events.push({ type: "wispturns", who: p.id });
          continue;
        }
        if (m.phase === "turned" && t - m.t > K.white) {
          const D = directorOf(p);
          D.ends.wisp = (D.ends.wisp || 0) + 1;
          events.push({ type: "wispwhite", who: p.id, level: m.level, x: m.x, y: m.y });
          // your own footprints, going away from you, where you have not walked
          const a = Math.atan2(m.y - p.y, m.x - p.x);
          let x = p.x + Math.cos(a) * 0.8,
            y = p.y + Math.sin(a) * 0.8;
          for (let k = 0; k < K.prints; k++) {
            const s = k % 2 ? 1 : -1,
              ox = Math.cos(a + 1.57) * s * 0.12,
              oy = Math.sin(a + 1.57) * s * 0.12;
            if (l.dist(x + ox, y + oy) <= 0.05) break;
            w.prints.push({
              level: m.level,
              x: x + ox,
              y: y + oy,
              a,
              side: s,
              t,
              life: 300,
              on: "dust",
              wet: false,
              mud: false,
              s: 0
            });
            x += Math.cos(a) * 0.7;
            y += Math.sin(a) * 0.7;
          }
          wispOff(m);
        }
      }
    }

    /* ---- the Borrowed (34), reworked with Ric, 2026-12-02: "he is you going crazy". Another wanderer, a normal man by
       the look of him, except that he follows you, and only you see him. He cannot be hit. He never hurts you. For 15 to
       30 minutes he messes with you: while the map is open he draws on it (eight times a game at most); while the notebook is open he writes in it (five
       times at most). He takes nothing: since 2026-12-11 he no longer snatches from a search or lifts batteries out of the
       pack; and otherwise he turns your chalk arrows round, chalks one of
       his own in your colour, and puts your light out. Nothing keeps him off yet (`ward`, for when something does). The
       page does what he does to the map and the notebook, from the events; the rest is here.
       How he comes for you (2026-12-05, Ric: "we need to creeper him up a lot"; docs/HORROR.md, "The Borrowed"): he starts
       `start` m back and closes in only while your light is not on him, faster with no light at all (`creep`, `dark`).
       Your light on him and he stops and looks at you. Walk at him and he backs away from you, still facing you, a little
       faster than you come: you never get close; with nowhere to back into he is simply not there (`cornered`). A friend
       walking through him and he is gone from your sight a moment. If he reaches you (`got`) he says "I got you" in your ear (`igotyou`, his voice
       is a sound; "I'm behind you" since 2026-12-16) and is gone. He never came for you again that game (`p.uneasy.got`)
       until 2026-12-16; now he comes again after his gap (`tickDirector`). His whisper grows as he comes (sound-scene.js). ---- */
    const SCRAWL = [
      "you are not alone",
      "turn around",
      "it's me",
      "I was here first",
      "why are you still down here",
      "left. no. right.",
      "count your batteries",
      "you wrote this",
      "he can hear you",
      "don't look behind you",
      "ha ha ha ha ha",
      "I like your light",
      "you missed a turn",
      "we've been here before"
    ];
    /* The note he leaves in your pack when he has got you (2026-12-05, Ric: "Maybe it's a note that says I got you. With a
       sound of him putting it in your backpack"; the sound is sounds.js's, on `igotyou`). */
    /* He latches onto half the people on the server, never all of them (Ric, 2026-12-11: "make it so borrowed only latches
       onto 50% of the people logged in"). One alone always has him. Otherwise half (rounded down) are certain to, half
       (rounded down) never will, and with an odd number the one left over is a coin toss: two, one of each; three, one
       certain, one never, one even chance; four, two and two; five, two certain, two never, one even chance. Who is which
       comes from the game and the player's number alone (`h32`, no dice spent), ranked by counting rather than sorting
       (never sort by dice in rules/). Everybody on the server counts, up top or down below; somebody whose connection
       went (`p.gone`) does not. A late joiner can change who is which, for the visits still to come. */
    function latches(p) {
      const on = w.players.filter(q => q && !q.gone),
        n = on.length;
      if (!MOBS.borrowed.half || n <= 1) return true; // `half` off: everybody (tests)
      const v = q => w.h32(q.id + 1, w.game * 7 + 3, 9343),
        mine = v(p);
      const rank = on.filter(q => q !== p && (v(q) < mine || (v(q) === mine && q.id < p.id))).length,
        half = Math.floor(n / 2);
      if (rank < half) return true;
      if (rank >= n - half) return false;
      return w.h32(p.id + 1, w.game * 11 + 5, 9344) < 0.5;
    }
    function borrowed(p) {
      // he comes again after he has got you (2026-12-16, a visit every 10 to 15 minutes on floor 2: `gap`)
      if (!latches(p)) return false;
      const a = p.look + Math.PI,
        l = w.levels[p.level],
        d = Math.min(MOBS.borrowed.start, l.ray(p.x, p.y, a, MOBS.borrowed.start + 1) - 0.4);
      if (d < 2) return false;
      state.borrowed.push({
        who: p.id,
        level: p.level,
        x: p.x + Math.cos(a) * d,
        y: p.y + Math.sin(a) * d,
        keep: d,
        born: w.now(),
        until: w.now() + span(MOBS.borrowed.life),
        prank: w.now() + span(MOBS.borrowed.prank),
        busy: w.now() + span(MOBS.borrowed.busy),
        path: [],
        gait: 0,
        steps: 0,
        seen: true,
        dir: 0,
        gone: 0,
        coat: Math.floor(w.rnd() * 4)
      });
      return true;
    }
    const warded = p => !!MOBS.borrowed.ward && p.bag.some(t => t.what === MOBS.borrowed.ward);
    // a step straight back from somebody, or as near straight back as the walls allow; null when there is nowhere to go
    function backAway(m, l, from, s) {
      const a0 = Math.atan2(m.y - from.y, m.x - from.x);
      for (const da of [0, 0.5, -0.5, 1, -1, 1.5, -1.5]) {
        const a = a0 + da;
        if (l.ray(m.x, m.y, a, s + 0.35) < s + 0.3) continue;
        const q = w.settle(l, m.x + Math.cos(a) * s, m.y + Math.sin(a) * s, 0.2);
        if (q && Math.hypot(q[0] - from.x, q[1] - from.y) > Math.hypot(m.x - from.x, m.y - from.y)) return q;
      }
      return null;
    }
    function behind(m, p, l, r) {
      const a = p.look + Math.PI,
        d = Math.max(2, Math.min(r, l.ray(p.x, p.y, a, r + 1) - 0.4));
      m.x = p.x + Math.cos(a) * d;
      m.y = p.y + Math.sin(a) * d;
      m.path = [];
      m.keep = Math.max(m.keep, d);
    }
    // just outside the Rue d'Enfer plaque, in the passage: back out from its mouth until not in the gravediggers' way
    function rueMouth() {
      const f = crownAt(1, 2);
      if (!f || !f.A || !f.mouth || !w.inRue) return null;
      for (let k = 0.4; k <= 3; k += 0.2) {
        const x = f.mouth[0] - f.A.nx * k,
          y = f.mouth[1] - f.A.ny * k;
        if (!w.inRue(1, x, y)) return { x, y, A: f.A };
      }
      return null;
    }
    function tickBorrowed(dt) {
      const K = MOBS.borrowed;
      for (const m of state.borrowed.slice()) {
        const p = w.players[m.who];
        /* He stays on his floor (Ric, 2026-12-17: "I thought he couldn't go to the third floor", then "He stays on floor 2"):
           any way off it, up to the first floor or down to the third, ends his visit, and the next is his gap away. From
           2026-12-05 to then he followed you down to floors 3 and 4 and only the first floor ended him. */
        if (!p || p.dead || p.out || p.level !== m.level || w.now() > m.until || warded(p)) {
          state.borrowed.splice(state.borrowed.indexOf(m), 1);
          continue;
        }
        const l = w.levels[m.level];
        /* He does not go in behind the Rue d'Enfer plaque (Ric, 2026-12-16: "he doesnt follow them in there right?"; it was
           the crypt until 2026-12-17, Ric: "It wasn't suppose to be the crypt. It's suppose to be the one with the chest.
           The rue room"). While you are in the gravediggers' way his visit waits outside: his clocks stop and he stands
           where he was. If he was already over the threshold behind you, he is put back just outside it, out of sight a
           moment. As you walk in, the first time this visit, his steps run up behind you to the plaque and stop there, and
           he whispers "Don't go in there" at your ear (Ric, 2026-12-16: "do it right as you walk in. its the runnup sounds
           with the dont go in there"). Any other run of his steps at you stops where it is. */
        /* Nor does he haunt anybody holding the red candle lit (Ric, 2026-12-17: "whenever someone is holding the red candle
           they cant be haunted by the borrowed"): one haunting at a time, and that one is the third man's. His visit waits,
           out of sight, its clocks stopped, until it is out. */
        if (redLit(p)) {
          m.ghost = null;
          m.until += dt;
          m.prank += dt;
          m.busy += dt;
          m.gone = Math.max(m.gone || 0, w.now() + 1);
          m.speed = 0;
          m.lit = false;
          m.backing = false;
          continue;
        }
        if (w.inRue && w.inRue(p.level, p.x, p.y)) {
          if (!m.waiting) {
            m.waiting = true;
            const mouth = rueMouth();
            if (w.inRue(m.level, m.x, m.y) && mouth) {
              m.x = mouth.x;
              m.y = mouth.y;
              m.path = [];
            }
            m.ghost = null;
            m.gone = Math.max(m.gone || 0, w.now() + K.through);
            if (!m.rue && mouth) {
              m.rue = true;
              // from his side, or, close behind you, along the passage on the side he is on
              const md = Math.hypot(m.x - mouth.x, m.y - mouth.y),
                A = mouth.A,
                side = (m.x - mouth.x) * A.dx + (m.y - mouth.y) * A.dy < 0 ? -1 : 1,
                ux = md >= K.rue.least ? (m.x - mouth.x) / md : A.dx * side,
                uy = md >= K.rue.least ? (m.y - mouth.y) / md : A.dy * side,
                from = [mouth.x + ux * K.rue.back, mouth.y + uy * K.rue.back];
              m.ghost = { x: from[0], y: from[1], gait: 0, call: "rue", to: { x: mouth.x, y: mouth.y } };
              m.gone = w.now() + 1e6; // not Infinity: a save is JSON
            }
          }
          // the run up to the plaque, never past it: the whisper is at your ear, wherever inside you are
          if (m.ghost && m.ghost.to) {
            const g = m.ghost,
              gd = Math.hypot(g.to.x - g.x, g.to.y - g.y),
              s = Math.min(gd, K.rush.speed * dt);
            if (gd > 0.05) {
              g.x += ((g.to.x - g.x) / gd) * s;
              g.y += ((g.to.y - g.y) / gd) * s;
              g.gait += s;
            } else {
              events.push({ type: "borrowedcall", who: p.id, what: g.call, level: m.level, x: p.x, y: p.y });
              m.ghost = null;
              m.gone = w.now() + K.rush.after;
            }
          }
          m.until += dt;
          m.prank += dt;
          m.busy += dt;
          if (m.gone > w.now() && m.gone < w.now() + 1e5) m.gone += dt;
          m.speed = 0;
          m.lit = false;
          m.backing = false;
          continue;
        }
        m.waiting = false;
        // a friend walks through him: he is gone (Ric, 2026-12-05)
        // a friend walks through him: he is gone from your sight a moment, and goes on haunting you (Ric, 2026-12-05: "he still
        // haunts you just disappears from your screen for a moment")
        if (
          !(m.gone > w.now()) &&
          w.players.some(
            q => q !== p && !q.out && !q.dead && q.level === m.level && Math.hypot(q.x - m.x, q.y - m.y) < K.friend
          )
        ) {
          m.gone = w.now() + K.through;
          events.push({ type: "borrowedgone", who: p.id, x: m.x, y: m.y, level: m.level });
        }
        /* "Don't go in there" is said as you walk in through the plaque (above). As you start up or down any way off his floor
           (Ric, 2026-12-17: "This needs to be any exit"), he does not come, he yells "Don't leave me" from far off. Until
           2026-12-24 it was within 12 m of one, once a visit, so a visit starting as you came back up a ladder yelled there and
           then, and had nothing left for when you went (Ric: "plays when you come back up not when you go down and he is
           haunting you"). Both are sounds only (sounds.js `borrowedcall`). */
        if (!m.yelled && p.climb && p.climbTo !== m.level) {
          m.yelled = true;
          const a = Math.atan2(m.y - p.y, m.x - p.x),
            r = Math.max(4, Math.min(K.yell, l.ray(p.x, p.y, a, K.yell + 1) - 0.4));
          events.push({
            type: "borrowedcall",
            who: p.id,
            what: "leave",
            level: m.level,
            x: p.x + Math.cos(a) * r,
            y: p.y + Math.sin(a) * r
          });
        }
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        m.speed = 0;
        m.lit = false;
        m.backing = false;
        if (d < 0.45 && !(m.gone > w.now())) {
          m.gone = w.now() + K.through;
          events.push({ type: "through", who: p.id });
        }
        if (m.ghost) {
          const g = m.ghost,
            gd = Math.hypot(p.x - g.x, p.y - g.y),
            s = Math.min(gd, K.rush.speed * dt);
          if (gd > 0.5) {
            g.x += ((p.x - g.x) / gd) * s;
            g.y += ((p.y - g.y) / gd) * s;
            g.gait += s;
          } else {
            // running at you to say it: when they reach you, nobody, and his whisper at your ear
            if (g.call) events.push({ type: "borrowedcall", who: p.id, what: g.call, level: m.level, x: p.x, y: p.y });
            m.ghost = null;
            m.gone = w.now() + K.rush.after;
          }
        }
        if (d > 25) behind(m, p, l, K.start);
        else if (!(m.gone > w.now())) {
          // lit: by any light on him that you could see him in (a friend's too), at the brightness the picture starts to
          // draw him at (view2d.js), so he is never seen moving
          let shine = 0;
          for (const q of w.players)
            if (q.level === m.level && !q.out && !q.dead) shine = Math.max(shine, w.litBy(q, m.x, m.y));
          const lit = shine > 0.03,
            dark = w.lightOf(p) <= 0.05,
            toward = p.speed > 0.3 && Math.cos(Math.atan2(m.y - p.y, m.x - p.x) - Math.atan2(p.vy, p.vx)) > 0.5;
          if (lit && !m.wasLit && w.rnd() < K.vanish) {
            // sometimes, when you turn, he is not there (and the whisper goes on)
            m.wasLit = true;
            m.gone = w.now() + K.through;
            const a = p.look + Math.PI,
              r = Math.max(1.5, Math.min(m.keep, l.ray(p.x, p.y, a, m.keep + 1) - 0.4));
            m.x = p.x + Math.cos(a) * r;
            m.y = p.y + Math.sin(a) * r;
            m.path = [];
            continue;
          }
          m.wasLit = lit;
          if (toward) {
            // you come at him: he backs off, facing you, a little faster than you come
            const s = Math.max(0.6, p.speed * K.flee) * dt,
              q = backAway(m, l, p, s);
            if (q) {
              const went = Math.hypot(q[0] - m.x, q[1] - m.y);
              [m.x, m.y] = q;
              m.gait += went;
              m.speed = went / dt;
              m.backing = true;
              m.path = [];
            } else if (d < K.cornered) {
              m.gone = w.now() + K.through;
              behind(m, p, l, K.start);
              events.push({ type: "borrowedgone", who: p.id });
            }
            m.keep = Math.max(m.keep, Math.hypot(p.x - m.x, p.y - m.y));
          } else if (lit)
            m.keep = Math.max(m.keep, d); // in your light he stops and looks at you
          else {
            m.keep = Math.max(0, m.keep - (dark ? K.dark : K.creep) * dt); // in the dark he comes
            /* Halfway through his time on you, his footsteps sprint at you, once, and when they get to you nobody is there
               (2026-12-05, Ric: "the chance of his footsteps sprinting at you too", "Isn't even there lol", then "halfway into
               him haunting you should be the run sound"). Only the steps come (`m.ghost`, which sound-scene.js plays); he
               himself is gone from then until `after` s after they arrive, and is back where he was. Until then he can come
               no nearer than a line falling from `start` m to `from` + 1 m at the half, so "I got you" can only come after the
               run. */
            const half = (m.until - m.born) / 2,
              early = Math.max(0, 1 - (w.now() - m.born) / half);
            if (!m.rushed) m.keep = Math.max(m.keep, K.rush.from + 1 + (K.start - K.rush.from - 1) * early);
            // the steps start out past him, `from` to twice that off, wherever the passage lets them be heard coming from
            if (!m.rushed && !early) {
              const at = further(p, Math.atan2(m.y - p.y, m.x - p.x), [K.rush.from, K.rush.from * 2]) || [m.x, m.y];
              m.rushed = true;
              m.ghost = { x: at[0], y: at[1], gait: 0 };
              m.gone = w.now() + 1e6;
            } // (not Infinity: a save is JSON, where it would come back null)
            if (m.keep <= K.got && d < K.got + 0.3) {
              state.borrowed.splice(state.borrowed.indexOf(m), 1);
              p.uneasy = p.uneasy || {};
              p.uneasy.got = true;
              // your light goes out as he speaks, and is back a moment later with him gone (Ric, 2026-12-05: "I like your
              // additions"; docs/HORROR.md, "Jump scare, or the voice?"): no face, the dark is the scare
              p.dark = w.now() + K.blind;
              // and in your pack, tucked in the notebook with your papers, his note
              p.bag.push(w.fresh("slip", { text: "I'm behind you." })); // his words since 2026-12-16 (Ric)
              events.push({ type: "igotyou", who: p.id, x: m.x, y: m.y, level: m.level });
              continue;
            }
            if (d > m.keep) {
              m.think = (m.think || 0) - dt;
              if (m.think <= 0) {
                m.think = 0.5;
                m.path = w.route(l, m.x, m.y, p.x, p.y, false, 0.24, true);
              }
              const went = step(m, l, dt, Math.min(K.fast, (p.speed || 0) + K.catch));
              m.speed = went / dt;
            }
          }
          m.lit = lit;
          if (!m.speed || m.backing || lit) m.dir = Math.atan2(p.y - m.y, p.x - m.x);
          m.vx = Math.cos(m.dir);
          m.vy = Math.sin(m.dir);
        }
        // in the papers, or going through something: he is in there with you
        const paper = p.into ? "search" : p.busy ? p.paper : null;
        if (paper && w.now() > m.busy) {
          m.busy = w.now() + span(K.busy);
          /* He takes nothing (Ric, 2026-12-11: "make it so the borrowed can't take anything"): no snatching from a search,
             no batteries lifted out of the pack. What he does is write and draw, and only so much a game, kept with the
             player (`p.uneasy`, saved): five lines in the notebook (`writes`) and eight scribbles on the map (`draws`), Ric:
             "a max of 5 things writing in the notebook and a max of 8 things drawn on the map". */
          const u = p.uneasy || (p.uneasy = {});
          if (paper === "map" && (u.drew || 0) < K.draws) {
            u.drew = (u.drew || 0) + 1;
            events.push({ type: "prank", who: p.id, what: "draw", seed: Math.floor(w.rnd() * 1e9) });
          } else if (paper === "notes" && (u.wrote || 0) < K.writes) {
            u.wrote = (u.wrote || 0) + 1;
            events.push({ type: "prank", who: p.id, what: "notes", text: SCRAWL[Math.floor(w.rnd() * SCRAWL.length)] });
          }
          continue;
        }
        if (w.now() > m.prank) {
          m.prank = w.now() + span(K.prank);
          const r = w.rnd();
          const mine = w.marks.filter(
            o => o.by === p.id && o.level === p.level && Math.hypot(o.x - p.x, o.y - p.y) < 40 && o.kind === "arrow"
          );
          if (mine.length && r < 0.4) {
            const o = mine[Math.floor(w.rnd() * mine.length)];
            o.a += Math.PI;
            events.push({ type: "prank", who: p.id, what: "chalk" });
          } else if (r < 0.65) {
            // an arrow in your own chalk, on a wall near by, that you never drew
            const a = w.rnd() * 6.283,
              wd = l.ray(p.x, p.y, a, 4);
            if (wd < 3.9 && wd > 0.8) {
              w.marks.push({
                level: p.level,
                x: p.x + Math.cos(a) * (wd - 0.05),
                y: p.y + Math.sin(a) * (wd - 0.05),
                a: w.rnd() * 6.283,
                kind: "arrow",
                wall: true,
                by: p.id,
                colour: p.colour || null,
                t: w.now()
              });
              /* in your coat's colour, as `chalk` draws yours (2026-12-09: it took your last mark's, so white before you had chalked) */ events.push(
                { type: "prank", who: p.id, what: "mark" }
              );
            }
          } else if (w.power(p) > 0 && !p.swap) {
            w.beamOff(p);
            events.push({ type: "prank", who: p.id, what: "light" });
          }
        }
      }
    }

    /* ---- somebody in a narrow way you cannot get round: nobody passes within half a metre of her unless let by ---- */
    function bar(m, lets) {
      for (const q of w.players) {
        if (q.level !== m.level || q.out || q.dead || lets(q)) continue;
        const d = Math.hypot(q.x - m.x, q.y - m.y);
        if (d < 0.55 && d > 1e-3) {
          const xy = w.settle(w.levels[m.level], m.x + ((q.x - m.x) / d) * 0.55, m.y + ((q.y - m.y) / d) * 0.55);
          if (xy) [q.x, q.y] = xy;
          q.vx = q.vy = 0;
        }
      }
    }
    /* A narrow way in a district: tight, and long enough to walk up and down. */
    function narrowIn(own, salt, need = 3) {
      const l = w.levels[own.level];
      const try1 = (x, y) => {
        const f = l.dist(x, y);
        if (f < 0.42 || f > 0.7 || l.known(x, y) || !sameDistrict(own.level, x, y, own.key)) return null;
        let a = 0,
          far = 0;
        for (let k = 0; k < 16; k++) {
          const u = (k / 16) * 3.1416,
            r2 = Math.min(l.ray(x, y, u, 6), l.ray(x, y, u + Math.PI, 6));
          if (r2 > far) {
            far = r2;
            a = u;
          }
        }
        return far > need ? { x, y, a, reach: Math.min(MOBS.voisin.reach, far - 0.5) } : null;
      };
      // near the seat first, widening, as `spotIn` does: the whole district is a hundred metres and more of ground to dig
      if (own.x != null)
        for (const R of [6, 16, 32, 48])
          for (let n = 0; n < 600; n++) {
            const a = w.h32(n, salt + R, SEAT + 44) * 6.283,
              d = Math.sqrt(w.h32(salt + R, n, SEAT + 45)) * R,
              r = try1(own.x + Math.cos(a) * d, own.y + Math.sin(a) * d);
            if (r) return r;
          }
      for (let n = 0; n < 3000; n++) {
        const o = own.c.at[Math.floor(w.h32(n, salt, SEAT + 41) * own.c.at.length)],
          r = try1(o[0] + (w.h32(salt, n, SEAT + 43) - 0.5) * 18, o[1] + (w.h32(n, salt + 1, SEAT + 47) - 0.5) * 18);
        if (r) return r;
      }
      // a small district can hide its few narrow ways from three thousand guesses: then look everywhere in it, in order
      for (const o of own.c.at)
        for (let i = -9; i <= 9; i += 0.5)
          for (let j = -9; j <= 9; j += 0.5) {
            const r = try1(o[0] + i, o[1] + j);
            if (r) return r;
          }
      return null;
    }

    /* ---- the Choir (16): seven in gray shifts, shaved, heads tipped straight back, in a hall of candles with a wooden
       cross on a stone at the far end. Their singing is the music, so it is sound, left out. Step in and all seven are
       looking at you; leave now and nothing happens. Go on past the third row of flagstones and the door shuts, the
       cross turns over until it is upside down, they pray very fast for four seconds, and every candle and your light
       go out together. Two seconds of black. Then, in a faint red with nothing lit, they are all dead, blood everywhere,
       and one is standing in the middle, laughing; five seconds in there with that, the door will not open and your
       light will not come on. Black again, four seconds. Then her face, and you are dead. A totem wakes you outside the
       door. Afterward the candles are lit, the cross is the right way up, no blood, and your pack is in the middle of
       the floor. ---- */
    function tickChoir(dt) {
      const K = MOBS.choir,
        own = seat.choir;
      if (!own) return;
      let m = state.choir[0];
      if (!m) {
        if (!comes(own, 160)) return;
        // in the chapel itself, whichever district its edge lies in (a spot elsewhere in that district may be in another)
        const f0 = w.levels[own.level].dist(own.x, own.y),
          at =
            own.chapel && f0 >= 3
              ? { x: own.x, y: own.y, f: f0 }
              : spotIn(own.level, own.chapel ? null : own.key, own.c, 3, 20, 16, own);
        if (!at) {
          seat.choir = null;
          return;
        }
        const l = w.levels[own.level];
        let door = 0,
          far = 0;
        for (let k = 0; k < 24; k++) {
          const a = (k / 24) * 6.283,
            d = l.ray(at.x, at.y, a, 12);
          if (d > far) {
            far = d;
            door = a;
          }
        }
        m = {
          level: own.level,
          x: at.x,
          y: at.y,
          R: Math.min(at.f, 5),
          door,
          phase: "sing",
          t: 0,
          inside: [],
          cross: 0,
          loud: 0,
          blessed: {},
          touching: {}
        };
        state.choir.push(m);
      }
      m.t += dt;
      const l = w.levels[m.level],
        inn = q => q.level === m.level && !q.out && !q.dead && Math.hypot(q.x - m.x, q.y - m.y) < m.R;
      m.loud = Math.max(0, (m.loud || 0) - dt / K.quiet);
      m.blessed = m.blessed || {};
      m.touching = m.touching || {};
      if (m.phase === "sing" || m.phase === "look") {
        const here = w.players.filter(inn);
        m.phase = here.length ? "look" : "sing";
        // come in with the cross held up and they let you be for as long as you stay (Ric, 2026-12-02); out, and that is over
        for (const q of w.players) {
          if (!inn(q)) m.blessed[q.id] = false;
          else if (q.cross > w.now()) m.blessed[q.id] = true;
        }
        // touch one and they sing louder; at the loudest it ends the way it always ends, for everybody in there
        for (const q of here) {
          const on = singers(m).some(([x, y]) => Math.hypot(q.x - x, q.y - y) < R.body + 0.15);
          if (on && !m.touching[q.id]) louder(m, q);
          m.touching[q.id] = on;
        }
        const deep = here.filter(q => Math.hypot(q.x - m.x, q.y - m.y) < m.R - K.past && !m.blessed[q.id]);
        if (deep.length || m.loud >= 1) {
          Object.assign(m, { phase: "shut", t: 0, inside: here.map(q => q.id) });
          for (const q of here) {
            scared(q);
            events.push({ type: "doorshuts", who: q.id });
          }
        }
        return;
      }
      if (m.phase === "after") {
        if (m.t > K.reset) Object.assign(m, { phase: "sing", t: 0, inside: [], cross: 0, loud: 0, touching: {} });
        return;
      }
      const inside = m.inside.map(i => w.players[i]).filter(q => q && !q.out && q.level === m.level);
      // the door is shut: nobody in there gets out
      for (const q of inside) {
        const d = Math.hypot(q.x - m.x, q.y - m.y);
        if (d > m.R - 0.3) {
          const xy = w.settle(l, m.x + ((q.x - m.x) / d) * (m.R - 0.3), m.y + ((q.y - m.y) / d) * (m.R - 0.3));
          if (xy) [q.x, q.y] = xy;
          q.vx = q.vy = 0;
        }
      }
      const at = [
        K.turn,
        K.turn + K.pray,
        K.turn + K.pray + K.black,
        K.turn + K.pray + K.black + K.red,
        K.turn + K.pray + K.black + K.red + K.black2
      ];
      m.cross = Math.min(1, m.t / K.turn);
      m.phase =
        m.t < at[0]
          ? "shut"
          : m.t < at[1]
            ? "pray"
            : m.t < at[2]
              ? "black"
              : m.t < at[3]
                ? "red"
                : m.t < at[4]
                  ? "black2"
                  : m.phase;
      if (m.t >= at[1]) for (const q of inside) q.dark = w.now() + 1; // every light goes out, and will not come on
      if (m.t >= at[4] && m.phase !== "after") {
        m.phase = "after";
        m.t = 0;
        for (const q of inside) {
          if (q.dead) continue;
          closeup(q, 16);
          // his pack, flashlight and all, goes in the middle of the floor before he dies, or the dead would leave it where they fell (core.js leaveAll, 2026-12-05); a totem keeps him, and his pack
          // his papers (RULES.kept) stay with him, as with any death (2026-12-09)
          const L0 = m.level,
            mid = () => [m.x + (w.rnd() - 0.5) * 0.6, m.y + (w.rnd() - 0.5) * 0.6];
          if (!q.bag.some(t => t.what === "totem")) {
            const keep = q.bag.filter(t => R.kept.includes(t.what));
            for (const t of q.bag.splice(0)) if (!keep.includes(t)) w.drop1(L0, ...mid(), t.what, t);
            q.bag.push(...keep);
            if (!q.torchless) {
              w.drop1(L0, ...mid(), "flashlight", { charge: q.charge, on: false });
              q.torchless = true;
              q.lamp = false;
            }
          }
          w.hurt(q, 1, 0, "choir");
          if (q.ko > 0) {
            const xy = w.settle(l, m.x + Math.cos(m.door) * (m.R + 1.2), m.y + Math.sin(m.door) * (m.R + 1.2));
            if (xy) [q.x, q.y] = xy;
          }
          q.dark = 0;
        }
      }
    }

    /* Where the seven stand: two rows facing the door (view2d.js draws them from this too). */
    function singers(m) {
      const o = [];
      for (let n = 0; n < 7; n++) {
        const row = n < 4 ? 0 : 1,
          k = row ? n - 4 : n,
          side = (k - (row ? 1 : 1.5)) * 0.7,
          back = -0.6 - row * 0.8;
        o.push([
          m.x + Math.cos(m.door) * back - Math.sin(m.door) * side,
          m.y + Math.sin(m.door) * back + Math.cos(m.door) * side
        ]);
      }
      return o;
    }
    function louder(m, q) {
      m.loud = Math.min(1, (m.loud || 0) + MOBS.choir.louder);
      events.push({ type: "louder", who: q.id, loud: m.loud });
    }
    /* The note in the hall, on the stone under the cross (Ric, 2026-12-02). */
    const CHOIR_NOTE = "They love Jesus, and they are thankful he died for our sins.";
    const noteAt = m => [m.x - Math.cos(m.door) * (m.R - 0.7), m.y - Math.sin(m.door) * (m.R - 0.7)];

    /* ---- La Voisin (11): crimson velvet sewn with gold eagles, a white coif, the hem burnt, two bottles the same green.
       She walks up and down one narrow way you cannot get round her in. Come up to her and she waits for you to speak (E).
       Then the two bottles: one water, one poison. Whichever you drink, she steps aside and lets you by, and nothing tells
       you which it was. If it was poison: ten to fifteen seconds and it starts, green, and you slow; ten seconds more and
       it is blood; ten more and you are dead, and the kit does nothing. Choose right three times in a row and she does not
       step aside: she takes you. The tell is a line of text at 10 m: orange water and smoke. ---- */
    function tickVoisin(dt) {
      if (MOBS.voisin.off) {
        state.voisin.length = 0;
        for (const q of w.players) {
          if (q.poison) q.poison = null;
          if (q.asked && q.asked.who === "voisin") {
            q.asked = null;
            events.push({ type: "voisinback", who: q.id });
          }
        }
        return;
      }
      for (const id of seatsOf("voisin")) voisinOne(dt, id);
    }
    function voisinOne(dt, id) {
      const K = MOBS.voisin,
        own = seat[id];
      if (!own) return;
      let m = state.voisin.find(o => (o.id || "voisin") === id);
      if (!m) {
        if (!comes(own, 160)) return;
        const at = narrowIn(own, 11);
        if (!at) {
          seat[id] = null;
          return;
        }
        m = {
          id,
          level: own.level,
          x: at.x,
          y: at.y,
          x0: at.x,
          y0: at.y,
          a: at.a,
          reach: at.reach,
          s: 0,
          v: 1,
          dir: at.a,
          phase: "walk",
          let: {},
          told: {},
          t: 0
        };
        state.voisin.push(m);
      }
      const l = w.levels[m.level];
      m.t += dt;
      for (const q of w.players) {
        if (q.level !== m.level || q.out || q.dead) continue;
        const d = Math.hypot(q.x - m.x, q.y - m.y);
        if (d < K.tell && !m.told[q.id] && w.open(m.level, m.x, m.y, q.x, q.y)) {
          m.told[q.id] = true;
          events.push({ type: "voisintell", who: q.id });
        }
        if (d > K.tell * 2) m.told[q.id] = false;
      }
      const near = w.players.find(
        q =>
          q.level === m.level &&
          !q.out &&
          !q.dead &&
          Math.hypot(q.x - m.x, q.y - m.y) < K.speak &&
          !(m.let[q.id] > w.now())
      );
      // in her face, to pass: she holds up the two bottles (Ric, 2026-12-02: "it needs to go to first person"); the page
      // shows her, close, and you choose one or turn back (`choose` 0, 1 or 2)
      if (near && !near.asked && !(m.back && m.back[near.id] > w.now())) {
        near.asked = { who: "voisin", id: m.id || "voisin" };
        events.push({ type: "voisin", who: near.id });
      }
      for (const q of w.players)
        if (
          q.asked &&
          q.asked.who === "voisin" &&
          q.asked.id === (m.id || "voisin") &&
          (q.level !== m.level || q.dead || q.out || Math.hypot(q.x - m.x, q.y - m.y) > K.speak + 1.2)
        ) {
          q.asked = null;
          events.push({ type: "voisinback", who: q.id });
        }
      if (near) {
        m.phase = "wait";
        m.dir = Math.atan2(near.y - m.y, near.x - m.x);
      } else {
        m.phase = "walk";
        m.s += m.v * K.walk * dt;
        if (Math.abs(m.s) > m.reach) {
          m.s = Math.sign(m.s) * m.reach;
          m.v = -m.v;
        }
        const xy = w.settle(l, m.x0 + Math.cos(m.a) * m.s, m.y0 + Math.sin(m.a) * m.s, 0.2);
        if (xy) [m.x, m.y] = xy;
        m.dir = m.a + (m.v < 0 ? Math.PI : 0);
      }
      bar(m, q => m.let[q.id] > w.now());
    }
    function tickPoison() {
      for (const q of w.players) {
        const P = q.poison;
        if (!P || q.dead || q.out) continue;
        if (!P.saidGreen && w.now() > P.green) {
          P.saidGreen = true;
          events.push({ type: "sick", who: q.id });
        }
        if (!P.saidBlood && w.now() > P.blood) {
          P.saidBlood = true;
          q.bleed = 1;
          events.push({ type: "sickblood", who: q.id });
        }
        if (w.now() > P.dies) {
          q.poison = null;
          q.noTotem = false;
          w.hurt(q, 1, 0, "poison");
        }
      }
    }
    /* The bottle he chose: 0 or 1. Which one is poison is new each time, so nobody can copy anybody. */
    function choose(p, k) {
      const m = p.asked && state.voisin.find(o => (o.id || "voisin") === (p.asked.id || "voisin"));
      if (!m || !p.asked || p.asked.who !== "voisin") return null;
      p.asked = null;
      const K = MOBS.voisin;
      // the other way: you step back from her, and she lets you be a few seconds before she holds them up again
      if (k === 2) {
        (m.back || (m.back = {}))[p.id] = w.now() + 6;
        const a = Math.atan2(p.y - m.y, p.x - m.x),
          xy = w.settle(w.levels[p.level], m.x + Math.cos(a) * (K.speak + 0.6), m.y + Math.sin(a) * (K.speak + 0.6));
        if (xy) [p.x, p.y] = xy;
        p.vx = p.vy = 0;
        events.push({ type: "voisinback", who: p.id });
        return "back";
      }
      const poison = w.rnd() < 0.5;
      p.voisin = p.voisin && w.now() - p.voisin.at < K.forget ? p.voisin : { right: 0, at: 0 };
      p.voisin.at = w.now();
      if (poison) {
        p.voisin.right = 0;
        const g = w.now() + span(K.green);
        p.poison = { green: g, blood: g + K.blood, dies: g + K.blood + K.dies };
      } else if (++p.voisin.right >= K.streak) {
        p.voisin.right = 0;
        closeup(p, 11);
        w.hurt(p, 1, 0, "voisin");
        events.push({ type: "taken", who: p.id, by: "voisin" });
        return "taken";
      }
      m.let[p.id] = w.now() + K.pass;
      events.push({ type: "drank", who: p.id });
      return "drank";
    }

    /* ---- the White Lady (20), reworked with Ric, 2026-12-02: a white gown with a long train, black hair to the waist, a
       little cold light of her own, no shadow, no footprints. A ghost: she cannot be hurt, she does not stand in your way,
       and she sings lullabies. E by her and she dances with you: arrows, one at a time, `beat` s each to answer (the page
       sends them as `step`); a wrong one or none in time and she is angry and throws you 4 m for 50; all of them and she
       gives you a token (Ric: "it will be for future stuff"). Try to hurt her and she screams, and the thing comes
       (`struck`). Once an hour each. ---- */
    function tickLady(dt) {
      for (const id of seatsOf("lady")) ladyOne(dt, id);
    }
    function ladyOne(dt, id) {
      const K = MOBS.lady,
        own = seat[id];
      if (!own) return;
      let m = state.lady.find(o => (o.id || "lady") === id);
      if (!m) {
        if (!comes(own, 160)) return;
        const at = narrowIn(own, 20, 3.6) || narrowIn(own, 20);
        if (!at) {
          seat[id] = null;
          return;
        }
        m = { id, level: own.level, x: at.x, y: at.y, dir: at.a, dance: {}, danced: {} };
        state.lady.push(m);
      }
      m.dance = m.dance || {};
      m.danced = m.danced || {};
      for (const k in m.dance) {
        const d = m.dance[k],
          q = w.players[k];
        if (!d) continue;
        if (!q || q.dead || q.out || q.level !== m.level || Math.hypot(q.x - m.x, q.y - m.y) > K.near + 1.5) {
          m.dance[k] = null;
          continue;
        } // walked off: it just stops
        m.dir = Math.atan2(q.y - m.y, q.x - m.x);
        if (w.now() > d.until) misstep(m, q);
      }
    }
    function dance(p, k) {
      const m = state.lady.find(o => o.dance && o.dance[p.id]);
      if (!m) return null;
      const d = m.dance[p.id],
        K = MOBS.lady;
      if (+k !== d.seq[d.i]) {
        misstep(m, p);
        return "wrong";
      }
      events.push({ type: "danced", who: p.id, i: d.i });
      if (++d.i < d.seq.length) {
        d.until = w.now() + K.beat;
        return "right";
      }
      m.dance[p.id] = null;
      m.danced[p.id] = w.now() + K.again;
      w.give(p, "token");
      events.push({ type: "token", who: p.id });
      return "token";
    }
    function misstep(m, q) {
      const K = MOBS.lady,
        l = w.levels[m.level],
        a = Math.atan2(q.y - m.y, q.x - m.x),
        r = Math.max(0, Math.min(K.throw, l.ray(m.x, m.y, a, K.throw + 0.3) - 0.3)),
        xy = w.settle(l, m.x + Math.cos(a) * r, m.y + Math.sin(a) * r);
      m.dance[q.id] = null;
      m.danced[q.id] = w.now() + K.again;
      if (xy) [q.x, q.y] = xy;
      w.hurt(q, K.harm, a, "lady");
      if (q.dead) closeup(q, 20);
      events.push({ type: "thrown", who: q.id });
    }
    const nearest = (list, p) => {
      let b = null,
        bd = 1e9;
      for (const m of list) {
        if (m.level !== p.level) continue;
        const d = Math.hypot(p.x - m.x, p.y - m.y);
        if (d < bd) {
          bd = d;
          b = m;
        }
      }
      return b;
    };
    /* E by La Voisin or the White Lady: speak to her, or agree. */
    function speak(p) {
      if (phoneBy(p)) return answer(p);
      // the White Lady: a dance, if she has not danced with you this hour
      const m = nearest(state.lady, p);
      if (m && Math.hypot(p.x - m.x, p.y - m.y) < MOBS.lady.near && !(m.dance && m.dance[p.id])) {
        if ((m.danced || {})[p.id] > w.now()) {
          events.push({ type: "ladyno", who: p.id });
          return "no";
        }
        const K = MOBS.lady,
          seq = [];
        for (let n = 0; n < K.steps; n++) seq.push(Math.floor(w.rnd() * 4));
        (m.dance || (m.dance = {}))[p.id] = { seq, i: 0, until: w.now() + K.beat + 1 };
        events.push({ type: "dance", who: p.id });
        return "dance";
      }
      // the note in the Choir's hall
      for (const c of state.choir) {
        const [x, y] = noteAt(c);
        if (c.level === p.level && Math.hypot(p.x - x, p.y - y) < 1.2) {
          events.push({ type: "read", who: p.id, text: CHOIR_NOTE });
          return "read";
        }
      }
      const c = cataBy(p);
      if (c) return bargain(p, c);
      return null;
    }

    /* ---- the operator (48): the bunkers, one area. Dead and still at work: a gray-green wool coat, a rubber mask with two
       round fogged eyes, a headset, and a black wire from the headset along the floor behind him all the way back to his
       switchboard. Telephones on the walls round his area about every 25 m, each with a painted number and a name on a
       brass plate. Some ring, and some of the ones that ring are him. If you have never heard him breathe he walks
       straight past you. Answer one that is him and you hear breathing, and nothing else, and from then on he comes at you
       on sight from 14 m in front of him until you leave the floor. You can pick up any phone that is not ringing, wind
       the crank and ask for a number (typed, Ric: "it should be text and you type it"), and it rings at that phone. He
       comes at 2.2 m/s, slower than you run, and cannot leave his wire: 70 m of it along the way he walked. If he reaches
       you it goes round your leg and he pulls you back toward the board, a blow every three seconds; a friend can pull
       you loose, and alone you can struggle (E, again and again), which is this game's stand-in for the friend until
       there is a network. Left out on purpose: the switchboard puzzle of six callers, which Ric has deferred ("Idk yet.
       Probably won't happen"), and the wire catching on pillars, which is drawn as a length limit for now. ---- */
    const NAMES = [
      "GARNIER",
      "LEFEBVRE",
      "MOREAU",
      "ROUSSEL",
      "BLANCHARD",
      "DUVAL",
      "FAURE",
      "MERCIER",
      "LAMBERT",
      "BONNET",
      "GIRARD",
      "ROUSSEAU",
      "CHEVALIER",
      "BRUNET",
      "AUBERT"
    ];
    const sound = (name, level, x, y, who) => events.push({ type: "sound", name, level, x, y, who });
    function tickOperator(dt) {
      // leaving the floor forgets the breathing: first, because the rest is not stepped once nobody is near him
      for (const q of w.players) if (q.opHeard != null && q.level !== q.opHeard) q.opHeard = null;
      const K = MOBS.operator,
        own = seat.operator;
      if (!own) return;
      let m = state.operator[0];
      if (!m) {
        if (!comes(own, 180)) return;
        const l = w.levels[own.level];
        // the board on a wall, and the phones round the area on the walls, about 25 m apart
        const wallBy = (x, y) => {
          let best = null;
          for (let k = 0; k < 16; k++) {
            const a = (k / 16) * 6.283,
              d = l.ray(x, y, a, 1.6);
            if (d < 1.55 && (!best || d < best.d)) best = { a, d };
          }
          return (
            best && { x: x + Math.cos(best.a) * (best.d - 0.06), y: y + Math.sin(best.a) * (best.d - 0.06), a: best.a }
          );
        };
        const at = spotIn(own.level, own.key, own.c, 0.7, 6, 48, own);
        if (!at) {
          seat.operator = null;
          return;
        }
        const b = wallBy(at.x, at.y) || { x: at.x, y: at.y, a: 0 };
        const used = new Set(); // "his area" is what his wire reaches, not the district's line: his own district and the war ground next to it that
        // nobody else keeps, within 55 m of the board. Most of his districts are only 30 m across, and ten phones 20 m
        // apart do not fit in one (measured 2026-12-01: 1 to 3 of them did).
        for (let n = 0; n < 3000 && state.phones.length < K.phones; n++) {
          const a = w.h32(n, 48, SEAT + 61) * 6.283,
            r = Math.sqrt(w.h32(48, n, SEAT)) * K.area,
            x = b.x + Math.cos(a) * r,
            y = b.y + Math.sin(a) * r;
          if (
            l.dist(x, y) < 0.4 ||
            l.known(x, y) ||
            kind(own.level, x, y) !== "war" ||
            (!sameDistrict(own.level, x, y, own.key) && ownerAt(own.level, x, y))
          )
            continue;
          const wp = wallBy(x, y);
          if (
            !wp ||
            state.phones.some(q => Math.hypot(q.x - wp.x, q.y - wp.y) < K.apart) ||
            Math.hypot(wp.x - b.x, wp.y - b.y) < 8
          )
            continue;
          let num,
            k = 0;
          do {
            num = 10 + Math.floor(w.h32(n, k++, SEAT + 63) * 89);
          } while (used.has(num));
          used.add(num); // a new draw each time, or a repeat loops for ever
          state.phones.push({
            level: own.level,
            x: wp.x,
            y: wp.y,
            a: wp.a,
            num,
            name: NAMES[(num * 7) % NAMES.length],
            ring: 0,
            his: false
          });
        }
        m = {
          level: own.level,
          key: own.key,
          bx: b.x,
          by: b.y,
          ba: b.a,
          x: b.x - Math.cos(b.a) * 0.6,
          y: b.y - Math.sin(b.a) * 0.6,
          dir: b.a + Math.PI,
          phase: "sit",
          t: 0,
          path: [],
          gait: 0,
          wire: [[b.x, b.y]],
          len: 0,
          next: w.now() + span(K.ring),
          home: w.now() + span(K.home),
          rest: 0,
          seen: {}
        };
        state.operator.push(m);
      }
      if (!nearAny(m.level, m.x, m.y, MOBS.near)) return;
      const l = w.levels[m.level];
      m.t += dt;
      m.rest = Math.max(0, m.rest - dt);
      // the phones: now and then one rings for twenty seconds, and some of the time it is him
      if (w.now() > m.next) {
        m.next = w.now() + span(K.ring);
        const ph = state.phones[Math.floor(w.rnd() * state.phones.length)];
        if (ph && !ph.ring) {
          ph.ring = w.now() + K.rings;
          ph.his = w.rnd() < K.his;
        }
      }
      for (const ph of state.phones) if (ph.ring && w.now() > ph.ring) ph.ring = 0;
      // who he comes at: somebody who has heard him breathe, on sight, in front of him
      if (m.phase !== "mend")
        for (const q of w.players) {
          if (q.level !== m.level || q.out || q.dead || q.opHeard !== m.level || q.held) continue;
          const d = Math.hypot(q.x - m.x, q.y - m.y),
            off = Math.abs(
              Math.atan2(
                Math.sin(Math.atan2(q.y - m.y, q.x - m.x) - m.dir),
                Math.cos(Math.atan2(q.y - m.y, q.x - m.x) - m.dir)
              )
            );
          if (d < K.sees && off < 1.2 && w.open(m.level, m.x, m.y, q.x, q.y) && m.phase !== "hunt") {
            Object.assign(m, { phase: "hunt", prey: q.id, t: 0 });
            scared(q);
            if (!m.seen[q.id]) {
              m.seen[q.id] = true;
              closeup(q, 48);
            }
            events.push({ type: "operator", who: q.id });
          }
        }
      // his wire cut (a blade, `struck`): back to the board along what is left of it, and he sits mending it
      if (m.phase === "mend") {
        if (Math.hypot(m.x - m.bx, m.y - m.by) < 1) {
          m.dir = m.ba + Math.PI;
          if (m.t > K.mend) {
            Object.assign(m, { phase: "sit", t: 0, cut: false, wire: [[m.bx, m.by]], len: 0 });
            events.push({ type: "mended", level: m.level });
          }
          return;
        }
        m.t = 0;
        if (!m.path.length)
          m.path = w.route(l, m.x, m.y, m.bx - Math.cos(m.ba) * 0.6, m.by - Math.sin(m.ba) * 0.6, false);
        if (!step(m, l, dt, K.walk)) m.path = [];
        m.wire = [[m.bx, m.by]];
        m.len = 0;
        return;
      }
      if (m.phase === "hunt") {
        const q = w.players[m.prey];
        if (!q || q.dead || q.out || q.level !== m.level || q.opHeard !== m.level || m.t > 60) {
          Object.assign(m, { phase: "walk", t: 0, path: [] });
          return;
        }
        m.think = (m.think || 0) - dt;
        if (m.think <= 0) {
          m.think = 0.4;
          m.path = w.route(l, m.x, m.y, q.x, q.y, false);
        }
        walkWire(m, l, dt, K.chase);
        // he reaches you: one touch, and you are dead (Ric, 2026-12-02: "he will kill you in one hit so you just need to stay away")
        if (Math.hypot(q.x - m.x, q.y - m.y) < 0.7 && !m.rest && !q.climb) {
          w.hurt(q, 1, m.dir, "operator");
          closeup(q, 48);
          m.rest = 3;
          events.push({ type: "optouch", who: q.id });
          Object.assign(m, { phase: "home", path: [] });
        }
        return;
      }
      // back at his board every few minutes; otherwise walking his corridors
      if (m.phase === "sit") {
        m.dir = m.ba + Math.PI;
        if (m.t > K.sit) Object.assign(m, { phase: "walk", t: 0, path: [], home: w.now() + span(K.home) });
        return;
      }
      if (m.phase === "home") {
        if (Math.hypot(m.x - m.bx, m.y - m.by) < 1) {
          Object.assign(m, { phase: "sit", t: 0 });
          return;
        }
        if (!m.path.length)
          m.path = w.route(l, m.x, m.y, m.bx - Math.cos(m.ba) * 0.6, m.by - Math.sin(m.ba) * 0.6, false);
        walkWire(m, l, dt, K.walk);
        return;
      }
      if (w.now() > m.home) {
        Object.assign(m, { phase: "home", path: [] });
        return;
      }
      if (!m.path.length) wander(m, l, m.key, 14);
      walkWire(m, l, dt, K.walk);
    }
    const trail = m => {
      let s2 = 0;
      for (let i = 1; i < m.wire.length; i++)
        s2 += Math.hypot(m.wire[i][0] - m.wire[i - 1][0], m.wire[i][1] - m.wire[i - 1][1]);
      return s2 + Math.hypot(m.x - m.wire[m.wire.length - 1][0], m.y - m.wire[m.wire.length - 1][1]);
    };
    /* A step with the wire behind him: it is laid where he walks and taken up where he walks back over it, and he cannot
       go past 70 m of it. */
    function walkWire(m, l, dt, v) {
      const K = MOBS.operator,
        x0 = m.x,
        y0 = m.y,
        went = step(m, l, dt, v);
      if (!went) return;
      const last = m.wire[m.wire.length - 1],
        prev = m.wire[m.wire.length - 2];
      if (prev && Math.hypot(m.x - prev[0], m.y - prev[1]) < 0.4) m.wire.pop();
      else if (Math.hypot(m.x - last[0], m.y - last[1]) > 0.5) m.wire.push([m.x, m.y]);
      m.len = trail(m);
      if (m.len > K.wire) {
        m.x = x0;
        m.y = y0;
        m.wire.pop();
        m.len = trail(m);
        m.path = [];
        if (!m.taut) {
          m.taut = true;
          sound("wire-taut", m.level, m.x, m.y);
          events.push({ type: "taut", level: m.level });
        }
      } else m.taut = false;
    }
    /* E by a phone: answer it if it rings (and if it is him, you hear him breathe); otherwise wind the crank and ask for a
       number, which the page asks for in words and then calls `dial` with what was typed. */
    function phoneBy(p) {
      return state.phones.find(ph => ph.level === p.level && Math.hypot(ph.x - p.x, ph.y - p.y) < 1.2);
    }
    function answer(p) {
      const ph = phoneBy(p);
      if (!ph) return null;
      sound("phone-pickup", ph.level, ph.x, ph.y);
      if (ph.ring) {
        const his = ph.his;
        ph.ring = 0;
        if (his) {
          p.opHeard = p.level;
          sound("operator-breathing", ph.level, ph.x, ph.y, p.id);
          events.push({ type: "breathing", who: p.id });
          return "breathing";
        }
        sound("phone-nobody", ph.level, ph.x, ph.y, p.id);
        events.push({ type: "nobody", who: p.id });
        return "nobody";
      }
      sound("phone-crank", ph.level, ph.x, ph.y);
      p.asked = { who: "phone", from: ph.num };
      events.push({ type: "dial", who: p.id, num: ph.num, name: ph.name });
      return "dial";
    }
    function dial(p, typed) {
      if (!p.asked || p.asked.who !== "phone") return null;
      p.asked = null;
      const n = parseInt(String(typed).replace(/\D/g, ""), 10),
        ph = state.phones.find(q => q.num === n && q.level === p.level);
      if (!ph) {
        events.push({ type: "nonumber", who: p.id });
        return "none";
      }
      sound("phone-connect", p.level, p.x, p.y);
      ph.ring = w.now() + MOBS.operator.rings;
      ph.his = false;
      events.push({ type: "ringing", who: p.id, num: n });
      return "ringing";
    }
    /* What goes on, for the page to keep a sound going while it does: phones ringing, his line hum and steps, the wire. */
    function going(L) {
      const o = [];
      for (const ph of state.phones)
        if (ph.level === L && ph.ring) o.push({ id: "ring" + ph.num, name: "phone-ring", x: ph.x, y: ph.y });
      for (const m of state.operator)
        if (m.level === L) {
          o.push({ id: "op-hum", name: "operator-hum", x: m.x, y: m.y });
          o.push({ id: "board", name: "switchboard", x: m.bx, y: m.by });
          if (m.phase === "walk" || m.phase === "home") {
            o.push({ id: "op-steps", name: "operator-steps", x: m.x, y: m.y });
            o.push({ id: "op-wire", name: "wire-drag", x: m.x, y: m.y });
          }
          if (m.phase === "hunt") {
            o.push({ id: "op-run", name: "operator-run", x: m.x, y: m.y });
            o.push({ id: "op-wire", name: "wire-drag", x: m.x, y: m.y });
          }
          if (m.phase === "mend") o.push({ id: "op-steps", name: "operator-steps", x: m.x, y: m.y });
        }
      for (const m of state.ankou)
        if (m.level === L && m.phase === "walk")
          o.push({ id: "cart" + (m.id || ""), name: "cart-creak", x: m.cx, y: m.cy });
      return o;
    }

    /* ---- every step ---- */
    function tick(dt) {
      const t = now();
      for (const m of state.buried.slice()) tickBuried(m, dt);
      for (const m of state.swallower.slice()) tickSwallower(m, dt);
      for (const m of state.wax.slice()) tickWax(m, dt);
      for (let L = 1; L < w.levels.length; L++) if (w.players.some(q => q.level === L && !q.out)) claim(L);
      for (const p of w.players) tickInside(p);
      tickSeven(dt);
      tickWalls(dt);
      tickReader(dt);
      tickHaunts(dt);
      tickCataphiles(dt);
      tickAcolytes(dt);
      tickAnkou(dt);
      tickWasher(dt);
      tickHooded(dt);
      tickPriest(dt);
      tickDemon(dt);
      tickHums(dt);
      tickSlumps();
      tickDirector(dt);
      tickThird(dt);
      tickCourt(dt);
      tickReds(dt);
      tickWisps(dt);
      tickBorrowed(dt);
      tickChoir(dt);
      tickVoisin(dt);
      tickPoison();
      tickLady(dt);
      tickOperator(dt);
      for (let i = state.candles.length; i--;) if (t > state.candles[i].gone) state.candles.splice(i, 1);
      for (let i = state.breath.length; i--;) if (t - state.breath[i].t > 2) state.breath.splice(i, 1);
      for (let i = state.chalk.length; i--;) if (t - state.chalk[i].t > 6) state.chalk.splice(i, 1);
      for (let i = state.drops.length; i--;) if (t - state.drops[i].t > 600) state.drops.splice(i, 1);
      for (const p of w.players) {
        if (p.out || p.dead) continue;
        const c = clock(p);
        /* HORROR-2 1d (2026-12-06): the scare clock answers to the director. It keeps its own timing (the rest after a
           real scare is still `next`), but nothing of the four comes while a private haunting is on you, so two never
           stack, and when one of them has gone the director goes quiet (`free`) before anything private may start. */
        if (!below(p) || after(p) || t < c.due || mine(p)) continue; // somebody's district too (Ric, 2026-12-02, once most of the second floor was lived in)
        // in one of the four's own ground, and not just after it was here for you: it comes, in its own way
        const h = hauntAt(p.level, p.x, p.y);
        if (!h || !can(h.kind, p)) continue;
        c.quiet = c.quiet || {};
        if (c.quiet[h.key] > t) continue;
        const came =
          h.kind === "thing"
            ? w.thing.mode === "gone" && w.place(p)
            : h.kind === "buried"
              ? buried(p, h.key)
              : h.kind === "swallower"
                ? swallower(p)
                : wax(p, h);
        if (came) {
          c.last = h.kind;
          c.due = Infinity;
          c.quiet[h.key] = t + MOBS.quiet;
          events.push({ type: "visit", who: p.id, what: h.kind });
        } else c.due = t + 5;
      }
      tickFollow(t);
      // between the scares, something small for one of them, each in turn (the one who had one longest ago)
      if (small.next == null) small.next = t + span(MOBS.smallNow);
      if (t >= small.next) {
        const had = small.had || (small.had = {}),
          p = w.players
            .filter(q => inside(q) && !after(q) && t - clock(q).at > MOBS.smallAfter)
            .sort((a, b) => (had[a.id] || -1e9) - (had[b.id] || -1e9))[0];
        const did = p && smallThing(p);
        if (did) had[p.id] = t;
        small.next = t + (did ? span(MOBS.smallNow) : 15);
      }
    }
    /* The thing following somebody (MOBS.follow; core.js `follow`). `small.follow` is saved with the rest. */
    function tickFollow(t) {
      const F = MOBS.follow,
        f = small.follow || (small.follow = { next: null, n: 0, crown: false }),
        C = w.crown && w.crown(),
        taken = !!(C && C.state && C.state.taken);
      if (f.next == null) {
        if (w.players.some(below)) f.next = t + span(F.first);
        return;
      }
      if (taken && !f.crown && f.next > t + F.crown[1]) f.next = t + span(F.crown); // the way out
      if (t < f.next || w.thing.mode !== "gone" || w.thing.dead || (f.n >= F.most && (!taken || f.crown))) return;
      const ok = q =>
        below(q) && !after(q) && can("thing", q) && t - clock(q).at > F.after && !w.levels[q.level].known(q.x, q.y);
      const qs = w.players.filter(ok);
      if (!qs.length) {
        f.next = t + 5;
        return;
      }
      // alone is worse: the one furthest from anybody else on the floor
      const apart = q => {
        let m = 1e9;
        for (const o of w.players)
          if (o !== q && !o.out && !o.dead && o.level === q.level) m = Math.min(m, Math.hypot(o.x - q.x, o.y - q.y));
        return m;
      };
      const q = qs.sort((a, b) => apart(b) - apart(a) || a.id - b.id)[0],
        way = taken && !f.crown,
        lesson = f.n === 0;
      if (!w.follow(q, lesson, lesson || way ? "close" : rnd() < 0.5 ? "close" : "go")) {
        f.next = t + 5;
        return;
      }
      f.n++;
      if (way) f.crown = true;
      f.next = t + span(F.again);
    }
    /* The scare clock waits again once whoever came has gone. */
    function free(p) {
      const c = clock(p);
      if (c.due === Infinity && !after(p)) {
        c.due = now() + span(MOBS.next);
        if (p.director && p.director.s !== "on") quiet(p.director);
      }
    }
    /* Dead, everything that was after you lets you go (Ric, 2026-12-03: "if you die the mare should not follow you anymore
       when you die any deamons chasing you reset and the timers as well"). Called the moment he dies (core.js `hurt`) and
       again going back in. The Mare and its pieces, whatever came to you alone (the buried man, the swallower, the wax man,
       the red one, the wisp, the Borrowed), and every one hunting, chasing, aiming at or holding you goes back to what it
       does with nobody about; the Ankou forgets your face; the scare clock and the unease start over, as on a first way in;
       La Voisin's poison, the wax man's seal and the three notes are gone. What others in a server have going is left. */
    function forget(p) {
      const id = p.id,
        t = now();
      if (p.held && p.held.by === "mare") unride(p);
      p.mare = null;
      p.held = null;
      p.hum = null;
      p.poison = null;
      p.sealed = 0;
      p.asked = null;
      const cut = (k, f) => {
        for (let i = state[k].length; i--;) if (f(state[k][i])) state[k].splice(i, 1);
      };
      for (const m of state.reds) if (m.who === id) redSpill(m); // what he took stays where they died
      for (const k of ["pieces", "reds", "wisps", "borrowed", "buried", "swallower", "wax", "third"])
        cut(k, m => m.who === id);
      if (p.haunt) p.haunt.trail = p.haunt.again = null;
      cut("court", m => m.who === id || (m.all && m.all.includes(id)));
      for (const m of state.oneset) m.members = m.members.filter(i => i !== id);
      cut("mares", m => m.ride === id || m.run === id);
      for (const m of state.cataphiles)
        if (m.at === id && m.phase === "chase")
          Object.assign(m, { phase: "walk", t: 0, path: [], at: null, calm: t + MOBS.cataphile.calm });
      for (const m of state.cataphiles)
        if (m.from === id && m.phase === "flee") Object.assign(m, { phase: "walk", t: 0, path: [], from: null });
      for (const m of state.hooded) if (m.at === id) Object.assign(m, { phase: "walk", t: 0, at: null });
      for (const m of [...state.acolytes, ...state.ankou, ...state.operator]) {
        if (m.prey === id) Object.assign(m, { phase: "walk", t: 0, path: [], prey: null });
        if (m.knows) delete m.knows[id];
      }
      for (const m of state.washer) if (m.prey === id) Object.assign(m, { phase: "swim", t: 0, prey: null });
      for (const m of state.demon) if (m.prey === id) Object.assign(m, { phase: "down", t: 0, prey: null });
      p.uneasy = null;
      p.director = null;
      p.scare = { due: t + span(MOBS.first), last: p.scare ? p.scare.last : null, at: -1e9, quiet: {} };
    }
    /* Going in: a minute or so before any of the four can come. */
    function enter(p) {
      forget(p);
      p.scare = {
        due: now() + span(MOBS.first),
        last: p.scare ? p.scare.last : null,
        at: -1e9,
        quiet: (p.scare && p.scare.quiet) || {}
      };
      for (const k of ["buried", "swallower", "wax"])
        for (const m of state[k].filter(m => m.who === p.id)) state[k].splice(state[k].indexOf(m), 1);
    }
    /* Lights of their own: the five candles in the wax man's head, and the row of candles before they go out. */
    function lights(level) {
      const o = [];
      for (const m of state.wax)
        if (m.level === level && m.phase !== "melt") o.push({ x: m.x, y: m.y, r: 1.5, i: 0.38, c: 2, s: 0.41 });
      for (const c of state.candles)
        if (c.level === level && now() < c.out) o.push({ x: c.x, y: c.y, r: 1.3, i: 0.3, c: 2, s: (c.x * 3.1) % 1 });
      for (const m of state.reader)
        if (m.level === level && m.phase !== "dead") o.push({ x: m.x, y: m.y, r: 2.6, i: 0.5, c: 2, s: 0.77 });
      for (const m of state.lady) if (m.level === level) o.push({ x: m.x, y: m.y, r: 1.6, i: 0.35, c: 1, s: 0 });
      for (const m of state.hooded)
        if (m.level === level && !m.dead) o.push({ x: m.x, y: m.y, r: 1.8, i: 0.3, c: 2, s: 0.63 }); // a shaded lantern each, seen before they see you (Ric, 2026-12-02)   // a little cold light of her own
      for (const m of state.choir)
        if (
          m.level === level &&
          (m.phase === "sing" || m.phase === "look" || m.phase === "shut" || m.phase === "after")
        )
          o.push({ x: m.x, y: m.y, r: m.R + 1, i: 0.6, c: 2, s: 0.9 });
      for (const m of state.wisps)
        if (m.level === level && (m.phase === "light" || m.phase === "look"))
          o.push({ x: m.x, y: m.y, r: 1.1, i: 0.2, c: 0, s: 0.5, head: m.dir, only: m.who }); // a player's flashlight, drawn as one (a beam, `head`), seen only by whoever it is on (core.js `lights`)
      for (const m of state.priest)
        if (m.level === level)
          o.push({ x: m.x - Math.cos(m.door) * 0.5, y: m.y - Math.sin(m.door) * 0.5, r: 3, i: 0.55, c: 3, s: 0 }); // the altar's candles, with no flicker
      for (const c of state.crosses)
        if (c.level === level && now() < c.t + 180)
          o.push({
            x: c.x,
            y: c.y,
            r: c.big ? 3.5 : 1.6,
            i: c.big ? 0.7 : 0.35 * (1 - Math.max(0, now() - c.t) / 180),
            c: 0,
            s: 0.5
          });
      for (const m of state.cataphiles)
        if (m.level === level && m.phase !== "flee")
          o.push({ x: m.x, y: m.y, r: 2.6, i: 0.4, c: 3, s: m.s, head: m.dir }); // their headlamps (`head`, the way it points, is for drawing it as a beam: view2d.js)
      for (const c of state.niches)
        if (c.level === level && !c.out && now() - c.t < MOBS.acolyte.burn)
          o.push({
            x: c.x,
            y: c.y,
            r: 1.3,
            i: 0.3 * (1 - (0.5 * (now() - c.t)) / MOBS.acolyte.burn),
            c: 2,
            s: (c.x * 5.3) % 1
          });
      return o;
    }
    /* Everything above that changes as the world goes on, as plain data, and put back into the same objects (multiplayer,
       2026-12-01: somebody joining a game already going is handed the world as it stands; core.js `save`). The objects
       stay the ones the functions above hold, so only their contents are replaced. */
    const put = (o, v) => {
      for (const k of Object.keys(o)) delete o[k];
      Object.assign(o, v);
    };
    const save = () => ({ state, small, seat, claimed, grudge, owned: [...owned], touch: [...touch] });
    function load(s) {
      for (const k of Object.keys(state)) state[k].splice(0, state[k].length, ...(s.state[k] || []));
      if (MOBS.acolyte.off) state.acolytes.length = 0;
      // 2026-12-24: the red one of before then (behind you, at your pack, crouched) has no place in the new rules
      for (let i = state.reds.length; i--;) if (!state.reds[i].has) state.reds.splice(i, 1);
      put(small, s.small);
      put(seat, s.seat);
      put(claimed, s.claimed);
      put(grudge, s.grudge || {});
      heaps(); // the third man's mound, laid over the ground again
      // Ric, 2026-12-07: "Remove seven from floor 2". Old saves must lose its actors and nests there too.
      for (let i = state.seven.length; i--;) if (state.seven[i].level === 1) state.seven.splice(i, 1);
      // 2026-12-08: the King no longer hunts the crown. A save from before it loses him (`key` "king"); one woken by looking stays.
      for (let i = state.bones.length; i--;) if (state.bones[i].key === "king") state.bones.splice(i, 1);
      for (const id of Object.keys(seat))
        if (id.startsWith("seven~1~") || (kindOf(id) === "seven" && seat[id] && seat[id].level === 1)) delete seat[id];
      seatsKept = {};
      owned.clear();
      for (const [k, v] of s.owned) owned.set(k, v);
      touch.clear();
      for (const [k, v] of s.touch) touch.set(k, v);
    }
    /* The visitors that touch the ground for somebody walking: wax a man melted into, and the swallower's patch. */
    // the Borrowed within r of p and unlit: what makes p's light falter as it goes on (core.js `toggle`)
    const lurking = (p, r) =>
      state.borrowed.some(m => m.who === p.id && !(m.gone > w.now()) && Math.hypot(m.x - p.x, m.y - p.y) < r);
    return {
      latches,
      lurking,
      heaps,
      soon,
      forget,
      rise,
      king,
      burst,
      stir,
      GUIDE,
      dance,
      singers,
      noteAt,
      unride,
      save,
      load,
      dial,
      going,
      phoneBy,
      cataBy,
      speak,
      choose,
      humsAt,
      visitUneasy: (p, k) =>
        k === "red"
          ? red(p)
          : k === "wisp"
            ? wisp(p)
            : k === "third"
              ? third(p)
              : k === "court"
                ? court(p)
                : borrowed(p),
      directorOf,
      onThird,
      onCourt,
      sendAway,
      slumps: tickSlumps,
      struggle,
      MOBS,
      state,
      tick,
      bones: dt => state.bones.slice().forEach(b => tickBone(b, dt)), // the skeletons and nothing else of the cast: the tutorial's cellar
      scared,
      free,
      enter,
      landed,
      lights,
      after,
      can,
      clock,
      ownerAt,
      READS,
      hauntAt,
      haunts: L => [...haunts(L).values()],
      ways,
      searchables,
      seat: () => {
        for (let L = 1; L < w.levels.length; L++) claim(L);
        for (const id of seatsOf("seven")) nestAt(id);
        return seat;
      },
      struck,
      haunt,
      touch,
      balls,
      poke,
      visit: (p, v) =>
        v === "thing"
          ? w.place(p)
          : v === "buried"
            ? buried(p)
            : v === "swallower"
              ? swallower(p)
              : v === "wax"
                ? wax(p)
                : false,
      smallThing,
      doSmall: (k, p) => doSmall(k, p, w.levels[p.level], p.look)
    };
  }
  return { create, MOBS, VISITORS, SMALL, GUIDE };
});
