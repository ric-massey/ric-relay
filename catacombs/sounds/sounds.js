/* Recorded sound (Ric, 2026-12-01: "Start implementing the sound please in catacombs", then "go for it").

   Every sound the game asks for has a name here. The rules never play anything: they say what happened (an event, or
   something going on, like a phone ringing), and the page (page/play.js, `Sounds` below) looks the name up here and plays
   the file if there is one. Unassigned cast cues remain silent. Credits and exact cuts: sounds/CREDITS.md.

   To add one: add its licensed source-time cut to build-sounds.py and rebuild.
   sounds/catalogue.js supplies FILES; never hand-edit the generated catalogue.
   Sources, licences and which recording is meant for which cue are in SOUND-CHECKLIST.md (and credit every one).

   CUES says what each name is for: `loop` for something that goes on while it is happening, `far` for how many metres
   off it can be heard (the volume falls off with distance, and nothing is heard from another floor), `own` for one only
   the player it happens to hears (the operator's breathing in the receiver, the one who hums). */
(function (root) {
  "use strict";
  const CUES = {
    // the operator (card 48) and his phones
    "phone-ring": { loop: true, far: 30, about: "an old telephone bell; the same bell for a friend's call and his" },
    "phone-pickup": { far: 6, about: "lifting the receiver" },
    "phone-hangup": { far: 6, about: "putting it back" },
    "phone-crank": { far: 8, about: "winding the crank to ask for a number" },
    "phone-connect": { far: 6, about: "the line connecting" },
    "phone-nobody": { own: true, about: "an open line with nobody on it" },
    "operator-breathing": { own: true, about: "his breathing through the receiver" },
    "operator-hum": { loop: true, far: 18, about: "a quiet line hum throughout his area; it stops when he stops" },
    "operator-steps": { loop: true, far: 14, about: "his boots on concrete" },
    "operator-run": { loop: true, far: 18, about: "faster, after you" },
    "wire-drag": { loop: true, far: 10, about: "the cable dragging behind him" },
    "wire-taut": { far: 12, about: "the cable coming taut, or catching" },
    "wire-leg": { far: 8, about: "the wire tightening round a leg" },
    dragged: { loop: true, far: 12, about: "being dragged back toward the board" },
    switchboard: { loop: true, far: 8, about: "the board at rest: relays, a lamp's tick" },
    // what the cast in batches 1 to 6 already does, for when it is wanted (mobs.js; the names match its events)
    "thing-step": { far: 11, about: "the thing's hands and feet" },
    grit: { far: 8, about: "grit running down a wall the buried man is in" },
    "swallower-shut": { far: 12, about: "the floor closing" },
    "wax-music-box": {
      own: true,
      loop: true,
      about: "a music box with the wax melting in it, while your back is to him"
    },
    "seven-legs": { loop: true, far: 15, about: "seven legs scratching, once he is touched" },
    "bones-rattle": { far: 10, about: "the skulls in the wall rattling" },
    "acolyte-scream": { far: 40, about: "the acolyte's scream" },
    scythe: { far: 6, about: "the Ankou's one cut" },
    "cart-creak": { loop: true, far: 60, about: "the Ankou's wheel" },
    "washer-grab": { far: 8, about: "her hands, and the water" },
    "hooded-callout": { far: 20, about: "a pair calling out" },
    gunshot: { far: 100, about: "a shot" },
    "priest-bell": { far: 20, about: "one bell" },
    "demon-rise": { far: 15, about: "it getting up" },
    "hum-notes": { own: true, about: "the three notes, one second apart" },
    "choir-door": { far: 20, about: "the Choir's door shutting" },
    "bottle-smash": { far: 18, about: "a thrown bottle" },
    "tin-land": { far: 12, about: "a thrown tin" },
    "bone-land": { far: 8, about: "a thrown bone or skull" },
    // TODO.md "In order" 2 (2026-12-02): places for sounds the monsters' new ways need; no recording chosen yet
    "acolyte-cry": { loop: true, far: 18, about: "the acolyte crying as he walks his round; how you know he is there" },
    "wire-cut": { far: 10, about: "a blade through the operator's wire" },
    "lady-scream": { far: 40, about: "the White Lady screaming when somebody tries to hurt her" },
    "lady-step": { own: true, about: "one beat of her dance, answered right" },
    "mare-ride": { own: true, loop: true, about: "breathing, close, while the Mare is on you in the dark" },
    "mare-shatter": { far: 15, about: "the Mare coming apart in a beam" },
    "choir-louder": { far: 30, about: "the Choir's song swelling when one is touched" },
    "swallowed-inside": { own: true, about: "inside the swallower: muffled, wet, closing" }
  };
  Object.assign(CUES, {
    "light-switch": { own: true, gain: 0.42 },
    "match-strike": { own: true, gain: 0.48 },
    "flame-out": { own: true, gain: 0.4 },
    "battery-open": { own: true, gain: 0.4 },
    "battery-close": { own: true, gain: 0.4 },
    "pack-open": { own: true, gain: 0.38 },
    "pack-close": { own: true, gain: 0.3 },
    cloth: { own: true, gain: 0.24 },
    rung: { own: true, gain: 0.48 }
  });
  const FILES = {},
    GENERATED = {};
  const files = (cue, count) => {
    FILES[cue] = Array.from({ length: count }, (_, i) => `${cue}-${i + 1}.wav`);
  };
  for (const surface of ["stone", "dust", "mud", "water"])
    for (const pace of ["walk", "run"]) {
      const cue = `${surface}-${pace}`;
      CUES[cue] = { far: pace === "run" ? 20 : 11, gain: 0.56 };
      files(cue, surface === "stone" || surface === "dust" ? 3 : 4);
    }
  for (const cue of [
    "light-switch",
    "match-strike",
    "flame-out",
    "battery-open",
    "battery-close",
    "bottle-smash",
    "bone-land",
    "pack-open",
    "pack-close"
  ])
    files(cue, 1);
  files("rung", 3);
  files("tin-land", 2);
  files("cloth", 2);
  /* Generated with ElevenLabs Sound Effects (docs/AI-SOUND-BRIEF.md, 2026-12-04, Ric: "Straight in" for the playtest):
     one take each, wired into play before Ric has picked; prompts in sounds/CREDITS.md and the gitignored log.json. */
  for (const cue of [
    "lid-push",
    "crown-take",
    "torch-crackle",
    "deep-thud",
    "rock-knocks",
    "bones-stacked",
    "wall-rattle",
    "king-breath",
    "crown-clink",
    "skeleton-scream",
    "skeleton-walk",
    "bone-door",
    "niche-open",
    "slab-open",
    "catches-turn",
    "crawl-bones",
    "skeleton-rise",
    "skeleton-attack",
    "skeleton-collapse",
    "jaw-clack",
    "torch-out",
    "acolyte-cry",
    "wire-cut",
    "lady-scream",
    "lady-step",
    "mare-ride",
    "mare-shatter",
    "choir-louder",
    "swallowed-inside",
    "thing-dies",
    "buried-dies",
    "cataphile-dies",
    "acolyte-dies",
    "priest-dies",
    "hooded-dies",
    "cataphile-hit",
    "reload",
    "throw",
    "mare-comes",
    "mare-off",
    "wisp-turns",
    "thing-flees",
    "operator-touch",
    "manhole",
    "king-step",
    "gun-empty",
    "knocked-down",
    "get-up",
    "lantern-lit",
    "hooded-sting",
    "lady-sting",
    "body-fall",
    "punch",
    "swing",
    "grit",
    "hurt",
    "squeeze-exhale",
    "pack-walk",
    "pack-run",
    "plaque-stone",
    "skull-tap",
    "pistol-shot",
    "rifle-shot",
    "revolver-shot",
    "hit-blade",
    "hit-blunt",
    "hit-sledge",
    "water-flow",
    "skeleton-idle",
    "borrowed-got"
  ])
    GENERATED[cue] = [`generated/${cue}-1.wav`];
  /* docs/MUSIC.md (2026-12-04, Ric: "i mean really do 1-7"): two more takes of every scare, so a second game does not
     sound like the first (6); the chase riser in three takes (3); the two layers of the threat drone (2); the crypt's
     swell under the torches (5); and the exit track, made with ElevenLabs Music (4). */
  for (const cue of [
    "skeleton-scream",
    "skeleton-rise",
    "skeleton-attack",
    "hooded-sting",
    "lady-sting",
    "wall-rattle",
    "rock-knocks",
    "deep-thud"
  ])
    GENERATED[cue].push(`generated/${cue}-2.wav`, `generated/${cue}-3.wav`);
  GENERATED["chase-riser"] = [1, 2, 3].map(n => `generated/chase-riser-${n}.wav`);
  for (const cue of ["menace-low", "menace-high", "crypt-swell"]) GENERATED[cue] = [`generated/${cue}-1.wav`];
  GENERATED["music-exit"] = ["generated/music-exit-1.mp3"];
  /* Every recorded sound made again (2026-12-05, Ric: "tbh if you could change the souldns that arent generated too that
     woukd be awesome"), except the floor and title music and the hooded man's spoken "Stop". The recordings stay in
     FILES' build list and in RECORDED, so the listening room can still play them and any cue can go back. The number is
     how many pieces each take was cut into; a step is one footfall a piece. Prompts in sounds/CREDITS.md. */
  const REMADE = {
    "acolyte-scream": 1,
    "acolyte-step": 4,
    "ankou-fiddle": 1,
    "ankou-step": 4,
    bandage: 1,
    "battery-close": 1,
    "battery-open": 1,
    "bone-land": 1,
    "bone-step": 2,
    "bones-rattle": 3,
    "book-close": 1,
    "book-open": 3,
    "borrowed-whisper": 1,
    "bottle-smash": 1,
    "buried-attack": 1,
    "buried-emerge": 1,
    "buried-step": 3,
    "cart-creak": 1,
    "cataphile-shout": 1,
    "chalk-draw": 2,
    "choir-door": 3,
    "choir-laugh": 1,
    "choir-prayer-1": 1,
    "choir-prayer-2": 1,
    "choir-prayer-3": 1,
    "choir-prayer-4": 1,
    "choir-prayer-5": 1,
    "choir-prayer-6": 1,
    "choir-prayer-7": 1,
    "choir-scream": 1,
    "choir-song": 1,
    cloth: 3,
    "crawl-drag": 1,
    "cross-turn": 1,
    "demon-attack": 1,
    "demon-rise": 1,
    "demon-step": 3,
    "door-open": 1,
    dragged: 1,
    drink: 1,
    "dust-run": 1,
    "dust-walk": 3,
    "far-scream": 1,
    "flame-out": 1,
    gasp: 1,
    gunshot: 1,
    "hall-bell": 1,
    "hooded-chant": 1,
    "hooded-step": 4,
    "hum-1": 1,
    "hum-2": 1,
    "hum-3": 1,
    "item-glass": 2,
    "item-metal": 2,
    "lady-hum": 1,
    "lantern-handle": 1,
    "light-switch": 1,
    "mare-step": 1,
    "match-strike": 1,
    "mud-run": 4,
    "mud-walk": 4,
    "oil-pour": 1,
    "operator-breathing": 1,
    "operator-hum": 1,
    "operator-run": 4,
    "operator-steps": 4,
    "pack-close": 1,
    "pack-open": 1,
    "page-turn": 3,
    "paper-fold": 4,
    "paper-tear": 1,
    pencil: 2,
    "phone-connect": 1,
    "phone-crank": 1,
    "phone-hangup": 1,
    "phone-nobody": 1,
    "phone-pickup": 1,
    "phone-ring": 1,
    "priest-bell": 1,
    "priest-reversed": 1,
    "priest-song": 1,
    "reader-whisper": 1,
    "red-step": 4,
    "room-tone": 1,
    rung: 3,
    scythe: 1,
    "search-bones": 1,
    "search-cloth": 2,
    "search-metal": 1,
    "search-trash": 1,
    "search-wood": 1,
    "seven-legs": 6,
    "shaft-air": 1,
    "stone-grind": 1,
    "stone-run": 6,
    "stone-walk": 5,
    "swallower-open": 1,
    "swallower-shut": 2,
    switchboard: 1,
    "thing-attack": 1,
    "thing-breath": 1,
    "thing-step": 3,
    "tin-land": 2,
    "voisin-music": 1,
    "washer-grab": 1,
    "washer-swim": 1,
    "water-drips": 1,
    "water-run": 2,
    "water-walk": 4,
    "wax-melt": 1,
    "wax-music-box": 1,
    "wax-step": 1,
    "wire-drag": 1,
    "wire-leg": 1,
    "wire-taut": 1,
    "wisp-step": 3
  };
  for (const cue of ["seven-ball", "seven-music"]) GENERATED[cue] = [`generated/${cue}-1.wav`];
  GENERATED["seven-screech"] = [1, 2, 3].map(n => `generated/seven-screech-${n}.wav`);
  for (const [cue, n] of Object.entries(REMADE))
    GENERATED[cue] = Array.from({ length: n }, (_, i) => `generated/${cue}-${i + 1}.wav`);
  // HORROR-2 (AI-SOUND-BRIEF.md batch I, 2026-12-06): the third man and the Court of Miracles. Three takes of every
  // quiet sign, played without repeating, because quiet signs wear off fastest (N26).
  for (const [cue, n] of Object.entries({
    "tm-shovel-far": 1, // take 3 of 3, Ric's pick (2026-12-17)
    "tm-dig-wall": 3,
    "tm-steps-extra": 2,
    "tm-earth-pack": 2,
    "tm-grunt": 3, // his grunts in the wall while the red candle is lit (2026-12-17)
    "tm-mound": 1, // take 2 of 3, Ric's pick (2026-12-17); his mound heaped across the passage, and its drop when the candle goes out (2026-12-17)
    "tm-mound-fall": 1, // take 3 of 3, Ric's pick
    "tm-rumble": 1, // take 1 of 3, Ric's pick; under the mound as it comes up, with the little shake (page/loop.js `tremor`)
    "court-beg-far": 3,
    "court-cup": 3,
    "court-crutch": 3,
    "court-beg-ear": 2,
    "court-blow": 2,
    "court-coin-pack": 2
  }))
    GENERATED[cue] = Array.from({ length: n }, (_, i) => `generated/${cue}-${i + 1}.wav`);
  // HORROR-2 2b (AI-SOUND-BRIEF.md batch J, 2026-12-06): the wisp and the red one remade. `red-breath` was refused by
  // ElevenLabs' moderation (a child breathing) and is not made; the rummaging plays alone.
  for (const [cue, n] of Object.entries({
    "wisp-click-far": 3,
    "wisp-turns": 3,
    "wisp-white": 2,
    "red-patter-far": 3,
    "red-giggle-far": 3,
    "red-unzip-slow": 2,
    "red-rummage": 2,
    "red-bolt": 3,
    "red-hand-out": 3,
    "red-face-pass": 3,
    "red-tooth": 2,
    "red-face-gone": 1,
    "red-hand-gone": 1
  }))
    GENERATED[cue] = Array.from({ length: n }, (_, i) => `generated/${cue}-${i + 1}.wav`);
  /* The Borrowed's three lines of 2026-12-16 (AI-SOUND-BRIEF.md, batch K): three takes each, played at random, in the
     voice "Catacombs - The Borrowed" saved to the ElevenLabs account that day. Drop a take Ric doesn't like from here. */
  for (const cue of ["borrowed-behind", "borrowed-crypt", "borrowed-leave"])
    GENERATED[cue] = [1, 2, 3].map(n => `generated/${cue}-${n}.wav`);
  /* The washerwoman on the mechanic's job (Ric, 2026-12-25: "her humming needs to be when she is around", "sweet old
     lady"): her hum, her five lines (rules/works.js `says` has how long each is), and what being taken sounds like. */
  for (const cue of ["washer-hum", "washer-dark", "washer-scream", "washer-glide"])
    GENERATED[cue] = [`generated/${cue}-1.wav`];
  for (let n = 1; n < 6; n++) GENERATED["washer-line-" + n] = [`generated/washer-line-${n}.wav`];
  // Asset names are generated from the source-time edit recipes, never hand copied.
  Object.assign(FILES, root.CatacombsSoundFiles || {});
  /* Generated takes to hear beside what plays now, not in the game (AI-SOUND-BRIEF.md batch E and the running
     skeleton): every footstep made again, because Ric said "alot of them bother me" without saying which. The listening
     room shows them as candidates; one goes into play only when Ric picks it. */
  const CANDIDATES = [
    "dust-walk",
    "dust-run",
    "dust-careful",
    "stone-walk",
    "stone-run",
    "stone-careful",
    "concrete-walk",
    "concrete-run",
    "concrete-careful",
    "mud-walk",
    "mud-run",
    "mud-careful",
    "mud-pull",
    "water-walk",
    "water-run",
    "water-careful",
    "water-in",
    "water-out",
    "wet-boots-stone",
    "run-stop",
    "thing-step",
    "buried-step",
    "wax-step",
    "acolyte-step",
    "hooded-step",
    "demon-step",
    "ankou-step",
    "operator-steps",
    "operator-run",
    "red-step",
    "mare-step",
    "wisp-step",
    "seven-legs",
    "skeleton-run"
  ].map(cue => ({ cue, file: `generated/candidates/${cue}-1.wav` }));
  // the recordings as the build made them, before a generated take replaces a weak one (body-fall, punch, swing, grit, hurt)
  const RECORDED = Object.fromEntries(Object.entries(FILES).map(([k, v]) => [k, v.slice()]));
  Object.assign(FILES, GENERATED);
  /* The pack opens and shuts on leather and cloth, not a zip (Ric, 2026-12-22: "i still get the grunt from getting hit as a
     sound"): one quick zip, generated or recorded, glides in pitch the way a man's grunt does. Both are S185, already here. */
  Object.assign(FILES, { "pack-open": ["cloth-4.wav"], "pack-close": ["cloth-3.wav"] });
  for (const name of Object.keys(FILES)) if (!CUES[name]) CUES[name] = { far: 12, gain: 0.45 };
  const configure = (names, config) =>
    names.split(" ").forEach(name => Object.assign(CUES[name] || (CUES[name] = {}), config));
  // Ric (2026-12-02): random stone/mud/doors/cloth; one consistent dust-run contact.
  // Stone (2026-12-02) is six even boot steps a pace, chosen at random without weights.
  // dust-walk weighted its third recorded take as a rare crunch; the remade dust steps are three even footfalls
  // Ric (2026-12-04): "music and abience is too quiet" — ambience .035 → .1, water .12 → .2, floor music .055 → .15.
  configure("room-tone water-drips shaft-air", { own: true, loop: true, gain: 0.1 });
  configure("water-drips", { loop: false }); // Isolated drops; the scene supplies sparse timing.
  configure("chase-riser", {
    own: true,
    critical: true,
    gain: 0.5,
    about: "A string swell when something starts to hunt you; never while it only waits (docs/MUSIC.md 3)."
  });
  configure("menace-low menace-high", {
    own: true,
    gain: 0.45,
    about:
      "The threat drone: two layers that follow how hunted you are, loosely, so they never point at anything (docs/MUSIC.md 2)."
  });
  configure("crypt-swell", {
    far: 30,
    gain: 0.7,
    about:
      "Rises as the crypt's torches die after the crown is lifted, and stops dead with the last one (docs/MUSIC.md 5)."
  });
  configure("music-exit", {
    own: true,
    title: true,
    stream: true,
    gain: 0.12,
    about:
      "Out with the crown: relief with something wrong under it, over the last letter and the award (docs/MUSIC.md 4)."
  });
  // his breath is placed in front of or behind you on headphones, not only left and right (docs/MUSIC.md 7)
  configure("king-breath", { hrtf: true });
  configure("music-title", {
    own: true,
    title: true,
    loop: true,
    stream: true,
    gain: 0.16,
    about: "Spelunker\'s Anthem on the title/menu screens, after a sound-enabled interaction."
  });
  configure("paper-fold page-turn book-open book-close", { own: true, ui: true, gain: 0.28 });
  /* The mechanic's three machines (rules/works.js, 2026-12-24): recordings already here, slowed down or sped up (`rate`), at
     the loudness their mockups had. Names of their own, so a switched-off monster's sound can still be a machine's. */
  for (const [cue, [file, gain, rate, loop]] of Object.entries({
    "works-g-pull": ["battery-open-1", 0.5, 1],
    "works-g-fit": ["item-metal-2", 0.7, 1],
    "works-g-clunk": ["item-metal-1", 0.5, 0.8],
    "works-g-drop": ["bottle-smash-1", 0.35, 1.5],
    "works-g-box": ["item-metal-2", 0.35, 1.3],
    "works-g-door": ["item-metal-1", 0.7, 0.6],
    "works-g-tick": ["light-switch-1", 0.3, 0.55],
    "works-g-switch": ["light-switch-1", 0.8, 0.45],
    "works-g-bang": ["gunshot-1", 0.55, 0.6],
    "works-g-cough": ["generated/hit-blunt-1", 0.5, 0.7],
    "works-p-take": ["item-metal-1", 0.35, 1.3],
    "works-p-tick": ["light-switch-1", 0.3, 0.7],
    "works-p-clunk": ["item-metal-2", 0.5, 0.55],
    "works-p-free": ["generated/hit-blunt-1", 0.7, 0.8],
    "works-p-lever": ["item-metal-1", 0.8, 0.45],
    "works-p-catch": ["item-metal-1", 1, 0.4],
    "works-f-turn": ["item-metal-1", 0.45, 1.25],
    "works-f-tick": ["light-switch-1", 0.3, 0.7],
    "works-f-tight": ["item-metal-2", 0.7, 0.75],
    "works-f-valve": ["item-metal-1", 0.7, 0.6],
    "works-f-pop": ["generated/hit-blunt-1", 0.6, 0.8],
    "works-f-clang": ["item-metal-1", 1, 0.4],
    "works-f-sink": ["generated/washer-grab-1", 0.5, 1.15],
    "works-hum": ["operator-hum-1", 0.5, 1, 18],
    "works-below": ["generated/water-flow-1", 0.12, 0.6, 8],
    "works-jet": ["generated/water-flow-1", 0.4, 1.7, 10],
    "works-pour": ["generated/oil-pour-1", 0.6, 1, 6],
    "works-squeal": ["generated/cart-creak-1", 0.35, 1.7, 14],
    "works-creak": ["generated/cart-creak-1", 0.4, 1, 12],
    "works-roar": ["generated/tm-rumble-1", 0.6, 1, 14],
    "works-rush": ["generated/water-flow-1", 0.5, 0.8, 45],
    "works-spray": ["generated/water-flow-1", 0.35, 1.7, 10],
    "works-grind": ["generated/stone-grind-1", 0.4, 0.8, 14]
  })) {
    FILES[cue] = [file + ".wav"];
    configure(cue, { gain, rate, loop: !!loop, far: loop || (cue === "works-g-bang" ? 40 : 16) });
  }
  configure("washer-hum", {
    loop: true,
    far: 45,
    gain: 0.75,
    critical: true,
    about: "The washerwoman humming in the floodgate's water: louder to whoever she has picked, and then it stops."
  });
  configure("washer-glide", { loop: true, far: 14, gain: 0.7, about: "The washerwoman swimming past you." });
  configure("washer-dark washer-scream", {
    own: true,
    critical: true,
    tail: true,
    gain: 0.95,
    about:
      "In the black, the washerwoman humming beside you and a drop of water a second; then she stops; then her scream."
  });
  configure("washer-line-1 washer-line-2 washer-line-3 washer-line-4 washer-line-5", {
    own: true,
    critical: true,
    gain: 0.95,
    about: "The washerwoman at your ear, sweet and wet, before she takes you. Only you hear it."
  });
  const floorMusic = root.CatacombsFloorMusic || [];
  // Full songs stream rather than retaining minutes of stereo PCM per track.
  for (const track of floorMusic)
    configure(track.cue, {
      own: true,
      loop: true,
      stream: true,
      gain: 0.15,
      about: "Occasional floor music, with silence between full tracks."
    });
  configure(
    "priest-song priest-reversed choir-song wax-music-box ankou-fiddle voisin-music lady-hum reader-whisper borrowed-whisper thing-breath choir-laugh washer-swim",
    { loop: true, gain: 0.24, far: 20 }
  );
  configure("phone-ring operator-hum switchboard wire-drag dragged cart-creak", { loop: true, gain: 0.3 });
  configure("cart-creak ankou-fiddle", { far: 60, critical: true });
  configure("choir-song priest-song priest-reversed", { far: 40 });
  configure("borrowed-whisper wax-music-box", { own: true });
  configure("borrowed-whisper", {
    far: 30,
    gain: 0.55,
    about: "The Borrowed whispering: barely there far off, at your ear when he reaches you (sound-scene.js)."
  });
  /* The Borrowed's lines of 2026-12-16 (Ric): "Don't go in there", whispered as his running steps reach you when the
     crypt has opened, and "Don't leave me", yelled from far off near a way up to the first floor
     (docs/AI-SOUND-BRIEF.md, batch K). */
  configure("borrowed-crypt", {
    own: true,
    far: 8,
    gain: 0.9,
    about: 'The Borrowed whispering "Don\'t go in there" at your ear, as his running steps reach you by the open crypt.'
  });
  configure("borrowed-leave", {
    own: true,
    far: 40,
    gain: 1,
    about: 'The Borrowed yelling "Don\'t leave me" from far off, as you start up or down a way off floor 2.'
  });
  configure("borrowed-behind", {
    own: true,
    critical: true,
    far: 8,
    gain: 0.9,
    tail: true,
    about: "The Borrowed reaching you: a deep, gravelly man's voice, close, saying \"I'm behind you\"."
  });
  // "I got you", his line until 2026-12-16 (Ric: "instead of i got you he should say - I'm behind you"); kept to hear
  configure("borrowed-got", {
    own: true,
    critical: true,
    far: 8,
    gain: 0.9,
    tail: true,
    about: 'The Borrowed reaching you: a deep, gravelly man\'s voice, close, saying "I got you".'
  });
  configure("reader-whisper", { far: 12, gain: 0.2, filter: 1500 });
  configure("operator-breathing phone-nobody", { own: true, filter: 1200 });
  configure("operator-hum", { gain: 0.055 });
  configure("switchboard", { gain: 0.1 });
  configure("hum-1 hum-2 hum-3", { own: true, gain: 0.8, critical: true });
  configure("battery-open battery-close", { critical: true });
  configure("hooded-callout", { gain: 0.3 });
  configure("phone-connect", { gain: 0.7, critical: true });
  configure("demon-attack", { gain: 0.65 });
  configure("hall-bell", { own: true, gain: 0.55, critical: true });
  configure("hurt body-fall choir-scream", { own: true, gain: 0.65, tail: true, critical: true });
  // HORROR-2: the signs are shared, heard by whoever is near (a shovel far off carries further than begging); what
  // haunts you is yours alone (`own`, sent only to you); the scrape sits at 2 to 5 kHz (N13) and is kept there.
  configure("tm-shovel-far", {
    far: 40,
    gain: 0.5,
    about: "The third man's sign: a shovel in earth, far off through rock. Shared."
  });
  configure("court-beg-far", {
    far: 30,
    gain: 0.45,
    about: "The Court's sign: begging, wordless, far down a gallery. Shared."
  });
  configure("tm-dig-wall", {
    own: true,
    far: 8,
    gain: 1, // 0.5 until 2026-12-17 (Ric: "increase the digging sounds while carrying the candle")
    about: "The third man digging in the wall beside you, keeping pace while you move."
  });
  configure("tm-grunt", {
    own: true,
    far: 6,
    gain: 0.6,
    about: "The third man grunting as he digs, in the wall beside you, every 40 s while the red candle is lit."
  });
  // his mound (Ric, 2026-12-17: "A sound will need to be made as well", heard by "Anyone within 20m"; "add in a rumble
  // sound to be put in when the mound appears"): shared, so everybody near hears it, not only the candle holder
  configure("tm-mound", {
    far: 20,
    gain: 0.9,
    about: "The third man's mound: earth heaped fast across the passage. Heard by anybody within 20 m."
  });
  configure("tm-rumble", {
    far: 20,
    gain: 0.9,
    about: "A rumble through the floor under the third man's mound as it comes up, with the little screen shake."
  });
  configure("tm-mound-fall", {
    far: 20,
    gain: 0.8,
    about: "The third man's mound dropping flat when the red candle goes out."
  });
  // the shovel scrape on stone (`tm-scrape`) is gone (Ric, 2026-12-17: "Remove scrape sound")
  configure("tm-steps-extra", { far: 8, gain: 0.4, about: "One set too many: a fourth set of steps among a group's." });
  configure("tm-earth-pack court-coin-pack", {
    own: true,
    gain: 0.6,
    about: "Something put in your pack: wet earth, or a sou."
  });
  configure("court-cup court-crutch", { own: true, far: 22, gain: 0.55 });
  // the wisp's and the red one's signs are shared; the rest is yours (2b). The hand and the face start on the picture's
  // first frame, so they are critical (never dropped for a busy mix).
  configure("wisp-click-far", {
    far: 30,
    gain: 0.5,
    about: "The wisp's sign: a flashlight clicked on somewhere ahead. Shared."
  });
  configure("red-patter-far red-giggle-far", {
    far: 26,
    gain: 0.45,
    about: "The red one's sign: small bare feet behind, or a giggle cut short. Shared."
  });
  configure("red-unzip-slow red-rummage", {
    own: true,
    critical: true,
    gain: 0.75,
    about: "Your own pack, opened behind you while you are busy."
  });
  configure("red-hand-out red-face-pass wisp-white", { own: true, critical: true, gain: 0.8, tail: true });
  configure("red-tooth", { own: true, gain: 0.55, about: "A milk tooth in your pack." });
  // the preview's two audition edits (RED-ONE-HANDOFF.md), played by the pack when your light finds him: the giggle as
  // the face slips away (red-giggle-far-2 with a short tail fade), the scrape as the hand lets go (red-hand-out-2,
  // slowed and low-passed). Its gains: .70 and .45.
  configure("red-face-gone", {
    own: true,
    critical: true,
    gain: 0.7,
    about: "His face slipping away from your light, with a giggle."
  });
  configure("red-hand-gone", {
    own: true,
    critical: true,
    gain: 0.45,
    about: "His hand letting go of the rim: a soft scrape of canvas."
  });
  configure("red-bolt", { far: 18, gain: 0.6 });
  configure("court-beg-ear", {
    own: true,
    critical: true,
    far: 3,
    gain: 0.85,
    hrtf: true,
    tail: true,
    about: "The Court close all round you in the dark, begging at your ear."
  });
  configure("court-blow", { own: true, critical: true, gain: 0.8, tail: true, about: "The Court's one small blow." });
  configure(
    "thing-attack buried-attack swallower-shut wax-melt bones-rattle scythe washer-grab demon-attack gasp punch",
    { tail: true }
  );
  configure("acolyte-scream", { far: 40, gain: 0.65, tail: true });
  // a shot is heard 100 m off (Ric, 2026-12-02, TODO.md 1: stone tunnels carry a pistol's 160 dB further than open air)
  configure("gunshot", { far: 100, gain: 0.65, tail: true });
  configure("seven-legs", { gain: 0.62, far: 22 });
  configure("thing-step demon-step", { gain: 0.6, far: 18 }); // the Seven's: Ric, 2026-12-05, "you should be able to hear its footsteps"
  configure(
    "choir-prayer-1 choir-prayer-2 choir-prayer-3 choir-prayer-4 choir-prayer-5 choir-prayer-6 choir-prayer-7",
    { loop: true, warm: true, gain: 0.18, far: 20, critical: true }
  );
  configure("torch-crackle king-breath crawl-bones", { loop: true, gain: 0.4, far: 12 });
  configure("lid-push bone-door slab-open niche-open", { far: 25, gain: 0.7, critical: true });
  configure("deep-thud rock-knocks wall-rattle bones-stacked", { far: 40, gain: 0.6, critical: true });
  configure("skeleton-scream", { far: 30, gain: 0.6, tail: true });
  configure("skeleton-rise skeleton-collapse torch-out", { far: 20, gain: 0.6 });
  configure("skeleton-attack jaw-clack", { far: 10, gain: 0.6, tail: true });
  configure("crown-clink crown-take", { far: 6, gain: 0.5 });
  // AI-SOUND-BRIEF.md batch D: events that had no sound (2026-12-04)
  configure("mare-comes mare-off operator-touch wisp-turns manhole reload throw", { own: true, gain: 0.55 });
  configure("thing-dies buried-dies priest-dies", { far: 30, gain: 0.65, tail: true });
  configure("cataphile-dies acolyte-dies hooded-dies cataphile-hit thing-flees", { far: 20, gain: 0.6, tail: true });
  configure("knocked-down get-up squeeze-exhale lantern-lit", { own: true, gain: 0.5 });
  configure("hooded-sting lady-sting", { own: true, gain: 0.6, critical: true });
  configure("pack-walk pack-run water-flow", { own: true, loop: true, gain: 0.12 });
  configure("water-flow", { gain: 0.2 });
  configure("skeleton-idle", { loop: true, far: 7, gain: 0.35 });
  configure("plaque-stone skull-tap", { far: 8, gain: 0.6 });
  configure("pistol-shot rifle-shot revolver-shot", { far: 100, gain: 0.65, tail: true });
  configure("hit-blade hit-blunt hit-sledge", { far: 12, gain: 0.6, tail: true });
  configure("king-step", { far: 18, gain: 0.7 });
  configure("gun-empty", { own: true, gain: 0.6 });
  /* Events the rules already send, and the cue each plays. */
  const EVENTS = {
    grit: "grit",
    shut: "swallower-shut",
    walls: "bones-rattle",
    scream: "acolyte-scream",
    cut: "scythe",
    held: "washer-grab",
    callout: "hooded-callout",
    called: "priest-bell",
    hum: "hum-notes",
    doorshuts: "choir-door",
    smash: "bottle-smash",
    unfolds: "seven-legs",
    wirecut: "wire-cut",
    ladyscreams: "lady-scream",
    danced: "lady-step",
    mareshatters: "mare-shatter",
    louder: "choir-louder",
    inside: "swallowed-inside",
    rattle: "bones-rattle",
    cataswallowed: "swallower-shut"
  };
  // only where a generated take exists (GENERATED); a name with no file plays nothing anyway
  Object.assign(EVENTS, {
    thingdies: "thing-dies",
    buriedies: "buried-dies",
    catadies: "cataphile-dies",
    acolytedies: "acolyte-dies",
    priestdies: "priest-dies",
    hooddies: "hooded-dies",
    catahit: "cataphile-hit",
    loading: "reload",
    threw: "throw",
    marecomes: "mare-comes",
    mareoff: "mare-off",
    mareran: "mare-off",
    wispturns: "wisp-turns",
    glimpse: "thing-flees",
    optouch: "operator-touch",
    // going `in` plays nothing: the manhole cover's 3 s scrape was the sliding sound on the way down (Ric, 2026-12-13:
    // "remove it please"); the rungs are the descent. `manhole` stays in the listening room.
    click: "gun-empty",
    felled: "knocked-down",
    up: "get-up"
  });
  // the small thing `scream` (mobs.js, 2026-12-05): somebody far off down a side way
  /* The Seven (Ric, 2026-12-05): a noise from the ball, a screech when it is woken, and music of its own while it hunts. */
  configure("seven-ball", {
    loop: true,
    far: 9,
    gain: 0.5,
    about: "a Seven asleep as a ball: a slow wet clicking breath, close to the floor"
  });
  configure("seven-screech", {
    far: 45,
    gain: 0.95,
    tail: true,
    about: "a Seven unfolding: a screech, scream and insect shriek at once"
  });
  configure("seven-music", { loop: true, own: true, gain: 0.3, about: "the Seven's music while one hunts near you" });
  EVENTS.farscream = "far-scream";
  configure("far-scream", {
    far: 50,
    gain: 0.6,
    tail: true,
    about: "Somebody screaming far off down a side way; a small thing, nobody you will find."
  });
  Object.assign(EVENTS, {
    match: "match-strike",
    fresh: "battery-close",
    changing: "battery-open",
    switched: "light-switch",
    extinguished: "flame-out",
    blown: "flame-out"
  });

  /* One AudioContext, unlocked in a real gesture. Decoded files are shared, voices
     are bounded, and late downloads never play a backlog of old footsteps. Native
     Audio is the file:// fallback, where fetch/decode is unavailable. No network
     service, timer in the rules, or audio random draw from the world's dice. */
  function create(options = {}) {
    const listener = options.listener || (() => null),
      base = options.base || "sounds/";
    const loops = new Map(),
      voices = new Set(),
      buffers = new Map(),
      variants = new Map();
    const random = options.random || Math.random;
    let titleOn = false,
      titleVoice = null;
    /* No sound starts or stops dead (Ric, 2026-12-10: crackling on headphones, and "one of the music sounds ends
       abruptly make it slowly go out"). A cut in the middle of a wave is a click, so every Web Audio voice ramps to
       silence over DECLICK seconds before it stops, and a loop that starts part way through its file ramps in. Music
       (`stream`, native Audio) taken away while it plays goes out over MUSIC_FADE seconds instead. Mute, a hidden tab,
       `stop()` and the scripted silences (`mix`) still stop everything at once, on purpose. */
    /* Two floor songs (Ancient Caverns, Crypt) end at full loudness in the file. The scene fades a song out on the
       world's clock, which can drift from where the file really is (a slow start, a stall), so music is also faded over
       its own last TAIL seconds, read off the file's position. */
    const TAIL = 6,
      tail = v => {
        const a = v.audio;
        if (!CUES[v.name].stream || !Number.isFinite(a.duration) || !a.duration) return 1;
        return Math.max(0, Math.min(1, (a.duration - a.currentTime) / TAIL));
      };
    const DECLICK = 0.015,
      MUSIC_FADE = options.musicFade == null ? 3 : options.musicFade,
      fading = new Set();
    let context = null,
      master = null,
      unlocked = false,
      enabled = true,
      generation = 0,
      volume = 0.7,
      quiet = false,
      duck = 1,
      observedWorld = null;
    const native = options.native === true || (typeof location !== "undefined" && location.protocol === "file:");
    // all that each scripted silence lets through
    const ONLY = { hall: ["hall-bell"], hers: ["washer-dark", "washer-scream", "washer-grab"] },
      through = name => (ONLY[quiet] || []).includes(name);
    const gainAt = (name, x, y, level, extra = 1) => {
      const p = listener(),
        cue = CUES[name] || {};
      if (
        !p ||
        !enabled ||
        !volume ||
        (titleOn && !cue.title && !cue.ui) ||
        (quiet && !through(name)) ||
        (p.out && !cue.title && !cue.ui) ||
        (p.dead && !cue.tail && !cue.title && !cue.ui) ||
        (level != null && level !== p.level)
      )
        return 0;
      const d = x == null ? 0 : Math.hypot(x - p.x, y - p.y),
        far = cue.far || 10;
      // never above full scale for one voice: a few cues are pushed past 1 (`extra`), which clipped (crackle) when stacked
      return Math.min(
        1,
        Math.max(0, 1 - d / far) * (cue.gain == null ? 0.6 : cue.gain) * extra * (cue.critical ? 1 : duck)
      );
    };
    /* A download that fails on the way (a dropped connection, or the browser refusing one of the two hundred it is asked
       for at once: found 2026-12-15, `mud-run-2` silent for a whole game) is tried again the next time the sound plays,
       no sooner than RETRY ms after. A file the site does not have (404) stays silent: asking again would not help. */
    const RETRY = 5000,
      failed = new Map();
    const warm = { done: 0, total: 0 }; // the first click's warming, counted (`unlock`, `warmth`)
    function load(file) {
      if (!buffers.has(file) && !(failed.get(file) > Date.now() - RETRY)) {
        failed.delete(file);
        buffers.set(
          file,
          fetch(base + file)
            .then(r => {
              if (!r.ok) {
                const e = new Error("Sound missing: " + file);
                e.missing = r.status === 404;
                throw e;
              }
              return r.arrayBuffer();
            })
            .then(b => context.decodeAudioData(b))
            .catch(e => {
              if (!(e && e.missing)) {
                buffers.delete(file);
                failed.set(file, Date.now());
              }
              return null;
            })
        );
      }
      return buffers.get(file) || Promise.resolve(null);
    }
    function unlock() {
      unlocked = true;
      if (!native && !context) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (AC) {
          try {
            context = new AC();
            master = context.createGain();
            master.gain.value = volume;
            /* A compressor alone lets peaks through past full scale, and those clip as crackle when many voices stack. So a
               hard-kneed limiter, then a soft clipper that is straight below .8 and bends anything louder under 1. */
            let end = master;
            if (context.createDynamicsCompressor) {
              const limiter = context.createDynamicsCompressor();
              limiter.threshold.value = -8;
              limiter.knee.value = 0;
              limiter.ratio.value = 20;
              limiter.attack.value = 0.001;
              limiter.release.value = 0.1;
              end.connect(limiter);
              end = limiter;
            }
            if (context.createWaveShaper) {
              const clip = context.createWaveShaper(),
                n = 2048,
                curve = new Float32Array(n);
              for (let i = 0; i < n; i++) {
                const x = (i / (n - 1)) * 2 - 1,
                  a = Math.abs(x);
                curve[i] = a <= 0.8 ? x : Math.sign(x) * (0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2));
              }
              clip.curve = curve;
              clip.oversample = "2x";
              end.connect(clip);
              end = clip;
            }
            end.connect(context.destination);
          } catch (_) {}
        }
      }
      if (context) {
        if (context.state === "suspended") context.resume().catch(() => {});
        /* Paper can move on the first click, before the world starts: the title's and the paper's small cuts are fetched
           at once. The other two hundred follow THREE at a time (2026-12-20, Ric: the lobby loaded slowly, "sounds not
           used actively in the game should not be downloaded"): asked for all together they took the connection and the
           processor from the lobby on the first click. A monster switched off in mobs.js (`off`) is never heard, so its
           cues are not fetched at all; one played anyway is fetched then, by `play`. */
        const MOBS = (root.CatacombsMobs && root.CatacombsMobs.MOBS) || {},
          OWNER = { scythe: "ankou", "cart-creak": "ankou" },
          off = name => {
            const m = MOBS[OWNER[name] || name.split("-")[0]];
            return !!(m && m.off);
          },
          first = [],
          rest = [];
        for (const [name, list] of Object.entries(FILES))
          if (!CUES[name].stream && (!CUES[name].loop || CUES[name].warm) && !off(name))
            (CUES[name].ui || CUES[name].title ? first : rest).push(...list);
        /* how far the warming has got, for the going-in page (`warmth`): a sound that failed counts as done, since
           waiting on it would never end; counted on the first click only, the rest find them already asked for */
        const count = !warm.total;
        if (count) warm.total = first.length + rest.length;
        const got = file => load(file).then(() => count && warm.done++);
        const THREE = 3,
          lane = () => (rest.length ? got(rest.shift()).then(lane) : null);
        const warming = [...first.map(got), ...Array.from({ length: THREE }, lane)];
        return Promise.all(warming); // The listening room waits so its first audition is not discarded as stale.
      }
      return Promise.resolve();
    }
    const unload = a => {
      a.pause();
      a.removeAttribute("src");
      a.load();
    };
    const unplug = v => {
      v.source.disconnect();
      v.gain.disconnect();
      if (v.pan) v.pan.disconnect();
      if (v.panner) v.panner.disconnect();
      if (v.filter) v.filter.disconnect();
    };
    // `now`: stop at once (mute, hidden tab, stop, the scripted silences); otherwise music fades out and the rest declicks
    function remove(v, now = false) {
      if (!voices.delete(v)) return;
      if (v === titleVoice) titleVoice = null;
      if (v.audio) {
        const a = v.audio,
          from = a.volume;
        if (now || a.ended || !CUES[v.name].stream || !MUSIC_FADE || !from) {
          unload(a);
          return;
        }
        const begun = Date.now(),
          f = {
            a,
            timer: setInterval(() => {
              const k = 1 - (Date.now() - begun) / (MUSIC_FADE * 1000);
              if (k <= 0) {
                clearInterval(f.timer);
                fading.delete(f);
                unload(a);
              } else a.volume = from * k * k; // eased, so the tail is long
            }, 50)
          };
        fading.add(f);
        return;
      }
      if (v.source) {
        const P = v.gain.gain,
          t = context.currentTime;
        if (v.ended)
          unplug(v); // it played to its end: nothing left to cut
        else if (P.linearRampToValueAtTime && P.cancelScheduledValues) {
          P.cancelScheduledValues(t);
          P.setValueAtTime(P.value, t);
          P.linearRampToValueAtTime(0, t + DECLICK);
          v.source.onended = () => unplug(v);
          try {
            v.source.stop(t + DECLICK + 0.005);
          } catch (_) {
            unplug(v);
          }
        } else {
          try {
            v.source.stop();
          } catch (_) {}
          unplug(v);
        }
      }
    }
    function stop() {
      generation++;
      for (const v of [...voices]) remove(v, true);
      for (const f of fading) {
        clearInterval(f.timer);
        unload(f.a);
      }
      fading.clear();
      loops.clear();
      if (scene) scene.reset();
    }
    function cancel(tag) {
      for (const v of [...voices]) if (v.tag === tag) remove(v);
    }
    function mix(silent, amount = 1) {
      quiet = silent;
      duck = amount;
      if (quiet) {
        for (const v of [...voices]) if (!through(v.name)) remove(v, true);
        loops.clear();
      }
    }
    function setVolume(n) {
      volume = Number.isFinite(+n) ? Math.max(0, Math.min(1, +n)) : 0.7;
      if (master) master.gain.value = volume;
      if (!volume) stop();
      for (const v of voices) if (v.audio) v.audio.volume = Math.min(1, v.level * volume * tail(v));
    }
    function active(on) {
      if (enabled !== on) {
        enabled = on;
        if (!on) stop();
      }
    }
    function play(name, x, y, level, extra = 1, loop = false, tag = null, offset = 0) {
      const g = gainAt(name, x, y, level, extra),
        list = FILES[name];
      if (!unlocked || !g || !list) return null;
      const previous = variants.get(name),
        weights = CUES[name].weights || list.map(() => 1);
      // With two takes allow up to two repeats; rejecting every repeat would force A/B order.
      const choices = list
        .map((_, i) => i)
        .filter(i => !previous || list.length === 1 || i !== previous.index || (list.length === 2 && previous.run < 2));
      let draw = random() * choices.reduce((sum, i) => sum + weights[i], 0),
        index = choices.at(-1);
      for (const i of choices) {
        draw -= weights[i];
        if (draw < 0) {
          index = i;
          break;
        }
      }
      variants.set(name, { index, run: previous && previous.index === index ? previous.run + 1 : 1 });
      const file = list[index],
        v = { name, x, y, floor: level, extra, level: g, loop, generation, born: Date.now(), tag, offset };
      if (voices.size >= 32) {
        const oldest =
          [...voices].find(v => !v.loop && !CUES[v.name].critical) ||
          (CUES[name].critical && [...voices].find(v => !CUES[v.name].critical));
        if (oldest) remove(oldest);
        else return null;
      }
      voices.add(v);
      const valid = () => voices.has(v) && v.generation === generation && gainAt(name, v.x, v.y, v.floor, v.extra) > 0;
      if (context && !CUES[name].stream)
        load(file).then(buffer => {
          if (!buffer || !valid() || (!loop && Date.now() - v.born > 350)) {
            remove(v);
            return;
          }
          const source = context.createBufferSource(),
            gain = context.createGain();
          v.source = source;
          v.gain = gain;
          source.buffer = buffer;
          source.loop = loop;
          if (CUES[name].rate && source.playbackRate) source.playbackRate.value = CUES[name].rate;
          source.connect(gain);
          // a loop picks up part way through its file, mid-wave: ramp it in rather than start with a click
          const G = gain.gain,
            t0 = context.currentTime;
          if (loop && G.linearRampToValueAtTime) {
            G.setValueAtTime(0, t0);
            G.linearRampToValueAtTime(v.level, t0 + DECLICK);
          } else G.value = v.level;
          let end = gain;
          if (context.createBiquadFilter && (x != null || CUES[name].filter)) {
            v.filter = context.createBiquadFilter();
            v.filter.type = "lowpass";
            v.filter.frequency.value = CUES[name].filter || 14000;
            end.connect(v.filter);
            end = v.filter;
          }
          if (CUES[name].hrtf && context.createPanner && v.x != null) {
            v.panner = context.createPanner();
            Object.assign(v.panner, {
              panningModel: "HRTF",
              distanceModel: "linear",
              refDistance: 1,
              maxDistance: 1e4,
              rolloffFactor: 0
            });
            place(v);
            end.connect(v.panner);
            end = v.panner;
          } else if (context.createStereoPanner && v.x != null) {
            v.pan = context.createStereoPanner();
            v.pan.pan.value = Math.max(-1, Math.min(1, (v.x - listener().x) / 6));
            end.connect(v.pan);
            end = v.pan;
          }
          end.connect(master);
          source.onended = () => {
            v.ended = true;
            remove(v);
          };
          source.start(0, loop && buffer.duration ? (v.offset || 0) % buffer.duration : 0);
        });
      else if (typeof root.Audio !== "undefined") {
        const a = new root.Audio(base + file);
        v.audio = a;
        a.loop = loop;
        a.volume = Math.min(1, g * volume);
        if (CUES[name].rate) {
          a.preservesPitch = false;
          a.playbackRate = CUES[name].rate;
        }
        if (loop && offset)
          a.onloadedmetadata = () => {
            if (Number.isFinite(a.duration) && a.duration > 0) a.currentTime = v.offset % a.duration;
          };
        a.onended = a.onerror = () => remove(v);
        const pending = a.play();
        if (pending) pending.catch(() => remove(v));
      } else remove(v);
      return v;
    }
    /* On headphones a stereo pan can only say left or right. For an `hrtf` cue the source is put where it is relative to
       the way you face (`look`), so a breath behind you sounds behind you. The rolloff is off: gainAt keeps the distance. */
    function place(v) {
      const p = listener();
      if (!p || !v.panner) return;
      const a = p.look == null ? p.body || 0 : p.look,
        dx = v.x - p.x,
        dy = v.y - p.y;
      const ahead = dx * Math.cos(a) + dy * Math.sin(a),
        right = -dx * Math.sin(a) + dy * Math.cos(a),
        n = Math.hypot(ahead, right) || 1;
      const t = context.currentTime,
        P = v.panner;
      if (P.positionX) {
        P.positionX.setTargetAtTime(right / n, t, 0.03);
        P.positionY.setTargetAtTime(0, t, 0.03);
        P.positionZ.setTargetAtTime(-ahead / n, t, 0.03);
      } else P.setPosition(right / n, 0, -ahead / n);
    }
    function keep(list) {
      const seen = new Set();
      for (const o of list) {
        if (!gainAt(o.name, o.x, o.y, o.level)) continue;
        seen.add(o.id);
        let v = loops.get(o.id);
        if (v && (!voices.has(v) || v.name !== o.name || v.floor !== o.level)) {
          remove(v);
          loops.delete(o.id);
          v = null;
        }
        if (!v) {
          v = play(o.name, o.x, o.y, o.level, o.gain == null ? 1 : o.gain, true, o.id, o.offset || 0);
          if (v) loops.set(o.id, v);
        }
        if (v) {
          v.x = o.x;
          v.y = o.y;
          v.extra = o.gain == null ? 1 : o.gain;
          v.offset = o.offset || 0;
        }
      }
      for (const [id, v] of loops)
        if (!seen.has(id)) {
          remove(v);
          loops.delete(id);
        }
    }
    function tick() {
      const p = listener();
      for (const v of [...voices]) {
        v.level = gainAt(v.name, v.x, v.y, v.floor, v.extra);
        if (!v.level) {
          remove(v);
          continue;
        }
        if (v.gain) v.gain.gain.setTargetAtTime(v.level, context.currentTime, 0.025);
        if (v.audio) v.audio.volume = Math.min(1, v.level * volume * tail(v));
        if (
          v.filter &&
          v.x != null &&
          observedWorld &&
          typeof observedWorld.open === "function" &&
          Date.now() > (v.checkAt || 0)
        ) {
          v.checkAt = Date.now() + 250;
          const open = observedWorld.open(p.level, p.x, p.y, v.x, v.y);
          v.filter.frequency.setTargetAtTime(open ? CUES[v.name].filter || 14000 : 800, context.currentTime, 0.08);
        }
        // World screen axes, matching the fixed top-down camera; private foley is centred.
        if (v.pan) v.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, (v.x - p.x) / 6)), context.currentTime, 0.025);
        if (v.panner) place(v);
      }
    }
    function event(e, world) {
      const p = listener(),
        cue = CUES[e.name] || {},
        // first, because the cues from here down use it: it was declared by the King's further down, so every use above
        // that (the third man's earth in the pack, the red one's tooth, the coin, the extra steps) threw (found 2026-12-17)
        later = (ms, f) => setTimeout(f, ms);
      if (!p) return;
      // the mechanic's machines: everybody near one hears what is done to it (rules/works.js)
      if (e.type === "work") {
        play(`works-${"gpf"[e.m]}-${e.s}`, e.x, e.y, e.level, e.k == null ? 1 : e.k);
        return;
      }
      // the washerwoman (rules/works.js, `her`): what she says and what it is like are his alone, the splash is everybody's
      if (e.type === "hersays") {
        if (e.who === p.id) play("washer-line-" + e.n);
        return;
      }
      if (e.type === "hertugs" || e.type === "herlets") {
        play("washer-grab", e.x, e.y, e.level, 1);
        if (e.type === "herlets" && e.who === p.id) play("gasp");
        return;
      }
      if (e.type === "hertakes") {
        if (e.who === p.id) {
          play("washer-dark", null, null, null, 1, false, "hers:dark");
        } else play("washer-grab", e.x, e.y, e.level, 1.6);
        return;
      }
      // "I'm behind you" (it was "I got you" until 2026-12-16), then the sound of him putting his note in your pack: the zip, the paper, the zip (Ric, 2026-12-05)
      if (e.type === "borrowedcall") {
        if (e.who === p.id) play(e.what === "leave" ? "borrowed-leave" : "borrowed-crypt", e.x, e.y, e.level); // "rue": the cue keeps its old name
        return;
      }
      if (e.type === "igotyou") {
        if (e.who !== p.id) return;
        play("borrowed-behind", p.x, p.y, p.level);
        const at = (ms, n, g) => setTimeout(() => play(n, e.x, e.y, e.level, g), ms);
        at(1500, "pack-open", 0.8);
        at(2100, "paper-fold", 0.9);
        at(2900, "pack-close", 0.8);
        return;
      }
      // HORROR-2: a sign is heard by all near it; the haunting's own sounds only by whoever it is on (`all` for a
      // lookout's court, which is on the whole group)
      if (e.type === "sign") {
        play(
          { shovel: "tm-shovel-far", click: "wisp-click-far", patter: "red-patter-far", giggle: "red-giggle-far" }[
            e.what
          ] || "court-beg-far",
          e.x,
          e.y,
          e.level
        );
        return;
      }
      if (e.type === "oneset") {
        [0, 520, 1040, 1560].forEach(t => later(t, () => play("tm-steps-extra", e.x, e.y, e.level)));
        return;
      }
      {
        const mine = e.who === p.id || (e.all && e.all.includes(p.id));
        if (e.type === "cup") {
          if (mine) play("court-cup", e.x, e.y, e.level);
          return;
        }
        if (e.type === "crutch") {
          if (mine) play("court-crutch", e.x, e.y, e.level);
          return;
        }
        if (e.type === "courtclose") {
          if (mine) play("court-beg-ear", p.x + 0.4, p.y, p.level);
          return;
        }
        if (e.type === "courtblow") {
          if (mine) play("court-blow", p.x, p.y, p.level);
          return;
        }
        if (e.type === "courtend") {
          if (e.who === p.id) later(1800, () => play("court-coin-pack", p.x, p.y, p.level));
          return;
        }
        // the red candle burnt down in your hand: his shovel on the stone right at you, under his close-up (55) the first time
        // the red candle lit: his shovel in the wall beside you every minute, and a grunt every 40 s (Ric, 2026-12-17)
        if (e.type === "thirddig") {
          if (mine) play("tm-dig-wall", e.x, e.y, e.level);
          return;
        }
        if (e.type === "thirdgrunt") {
          if (mine) play("tm-grunt", e.x, e.y, e.level);
          return;
        }
        // his mound coming up and dropping: heard by anybody on the floor within 20 m (the cue's `far`), not only you
        if (e.type === "thirdmound") {
          play("tm-rumble", e.x, e.y, e.level);
          later(150, () => play("tm-mound", e.x, e.y, e.level));
          return;
        }
        if (e.type === "thirdmoundfall") {
          play("tm-mound-fall", e.x, e.y, e.level);
          return;
        }
        // the scare is silent but for the earth in your pack (`thirdend`): the scrape is gone (Ric, 2026-12-17)
        if (e.type === "thirdscare") return;
        if (e.type === "thirdend") {
          if (mine) later(1200, () => play("tm-earth-pack", p.x, p.y, p.level));
          return;
        }
        // the red ones (2026-12-24): one landing on your back, laughing there, and the first of the many coming up the way
        if (e.type === "redon") {
          if (mine) play("red-rummage", p.x, p.y, p.level, 0.7);
          return;
        }
        if (e.type === "redlaugh") {
          play("red-face-gone", e.x, e.y, e.level, mine ? 0.8 : 0.5);
          return;
        }
        if (e.type === "redrush") {
          [0, 380, 900].forEach(t => later(t, () => play("red-giggle-far", e.x, e.y, e.level)));
          return;
        }
        // the red one at your pack: centred on you, which is how "behind you" sounds (N15); the hand and the face on
        // their first frame
        if (e.type === "redunzip" || e.type === "redrummage") {
          if (mine) play(e.type === "redunzip" ? "red-unzip-slow" : "red-rummage", p.x, p.y, p.level);
          return;
        }
        // the hand and the face are the pack's to play, when your light finds him (papers.js `redOne`)
        if (e.type === "redtooth") {
          if (mine) later(700, () => play("red-tooth", p.x, p.y, p.level));
          return;
        }
        if (e.type === "redbolt") {
          play("red-bolt", e.x, e.y, e.level);
          return;
        }
        if (e.type === "wispdark") {
          if (mine) play("light-switch", e.x, e.y, e.level, 0.6);
          return;
        }
        if (e.type === "wispwhite") {
          if (mine) play("wisp-white", p.x, p.y, p.level);
          return;
        }
      }
      if (e.type === "sound") {
        if (e.who == null ? !cue.own : e.who === p.id) play(e.name, e.x, e.y, e.level);
        return;
      }
      if (e.type === "step") {
        const actor = world.players.find(p => p.id === e.who);
        if (!actor || actor.out || actor.dead) return;
        const floor = e.floor || world.floorAt(world.levels[e.level], e.x, e.y);
        if (e.crawl || e.squeeze) return; // no ordinary boots while on hands and knees
        const running = e.pace === "hurry" && !e.squeeze;
        // Ric (2026-12-01): "quieter footsteps please" — halve every player gait again.
        // Apply at the event so creature cues that reuse these recordings keep their mix.
        const gain = 0.5 * (e.pace === "careful" || e.squeeze ? 0.28 : running ? 0.5 : 1);
        play(`${floor}-${running ? "run" : "walk"}`, e.x, e.y, e.level, gain);
        /* The wisp's footsteps are your own (HORROR-2 2b): the same step, on your own ground, at the same instant, from
           where it is, while its light walks ahead and while its steps come at you in the dark. */
        if (actor.id === p.id && world.mobs)
          for (const m of world.mobs.state.wisps || [])
            if (m.who === p.id && m.level === e.level && (m.phase === "light" || m.phase === "come"))
              play(`${floor}-${running ? "run" : "walk"}`, m.x, m.y, m.level, gain * 0.9);
        return;
      }
      if (e.type === "smash" || e.type === "landed") {
        play(e.type === "smash" ? "bottle-smash" : e.what === "can" ? "tin-land" : "bone-land", e.x, e.y, e.level);
        return;
      }
      if (e.type === "impact") {
        const by = world.players.find(q => q.id === e.who),
          arm = by && by.arm,
          hit = !arm
            ? "punch"
            : ["knife", "hatchet"].includes(arm)
              ? "hit-blade"
              : arm === "sledge"
                ? "hit-sledge"
                : "hit-blunt";
        play((e.targets || []).includes("bones") ? "bones-rattle" : FILES[hit] ? hit : "punch", e.x, e.y, e.level);
        if ((e.targets || []).includes("acolyte")) play("acolyte-scream", e.x, e.y, e.level, 0.65);
        return;
      }
      if (e.type === "readerdies") {
        play("punch", e.x, e.y, e.level);
        return;
      }
      // the King's Crown (crown.js): a wrong skull rattles the wall, the plaque's stone grinds, the slab and the lid move
      if (e.type === "rattle" && e.r) {
        play("skull-tap", e.x, e.y, e.level);
        later(250, () => play("bones-rattle", e.x, e.y, e.level));
        return;
      }
      // a wrong letter on the Rue d'Enfer plaque: one bell and nothing else; the second wrong is the stone grinding as he comes out
      if (e.type === "plaquebell") {
        play("plaque-stone", e.x, e.y, e.level);
        later(500, () => play("priest-bell", e.x, e.y, e.level, 0.8));
        return;
      }
      /* docs/HORROR.md (built 2026-12-04): the King. A generated take plays where there is one (AI-SOUND-BRIEF.md), the
         nearest recording we had until then where there is not (`or`). Every one-time cue here happens once a crown. */
      const or = (a, b) => (FILES[a] ? a : b);
      if (e.type === "lid") {
        play(or("lid-push", "stone-grind"), e.x, e.y, e.level, 1.2);
        return;
      }
      if (e.type === "niche") {
        play("skull-tap", e.x, e.y, e.level);
        later(300, () => play(or("niche-open", "stone-grind"), e.x, e.y, e.level));
        return;
      }
      if (e.type === "slab") {
        play("plaque-stone", null, null, e.level, 0.6);
        later(500, () => play(or("slab-open", "stone-grind"), e.x, e.y, e.level));
        return;
      }
      if (e.type === "catches") {
        play(or("catches-turn", "stone-grind"), e.x, e.y, e.level, 0.6);
        return;
      }
      if (e.type === "bonedoor") {
        play(or("bone-door", "bones-rattle"), e.x, e.y, e.level);
        return;
      }
      // each lock answered from below, closer and deeper: four seconds of nothing, then a thud far down; then three knocks
      // in the rock behind the slab; at the third, nothing at all (the pattern broken on purpose)
      // the wall dead coming out of the wall at you (Ric: "the skelitons need clacking and they need a scream")
      if (e.type === "walls") {
        if (e.who === p.id && FILES["skeleton-rise"]) {
          play("skeleton-rise", p.x, p.y, p.level, 0.9);
          later(900, () => play("skeleton-scream", p.x + 0.8, p.y, p.level, 0.8));
        }
        return;
      }
      if (e.type === "kingstir") {
        if (e.n === 1)
          later(4000, () => {
            play(or("deep-thud", "stone-grind"), null, null, p.level, FILES["deep-thud"] ? 0.9 : 0.25);
            play("grit", null, null, p.level, 0.6);
          });
        if (e.n === 2)
          later(5200, () => {
            if (FILES["rock-knocks"]) play("rock-knocks", e.x, e.y, e.level, 1);
            else [0, 900, 2300].forEach(t => later(t, () => play("bone-land", e.x, e.y, e.level, 0.55)));
          });
        return;
      }
      // a second crawl the other side of the heap, a beat behind yours, heard only by you
      if (e.type === "crawlecho") {
        if (e.who !== p.id) return;
        for (let i = 0; i < 4; i++)
          later(400 + i * 1100, () => play(or("crawl-bones", "crawl-drag"), p.x + 1.4, p.y - 0.6, p.level, 0.55));
        return;
      }
      // bones being stacked, slowly, one at a time, from a dark way you have not taken
      if (e.type === "stacking") {
        if (e.who !== p.id) return;
        if (FILES["bones-stacked"]) play("bones-stacked", e.x, e.y, e.level, 1.4);
        else [0, 2600, 4300, 7900, 9800].forEach(t => later(t, () => play("bone-land", e.x, e.y, e.level, 0.7)));
        return;
      }
      if (e.type === "glimpse2") {
        if (e.who === p.id) play(or("skeleton-walk", "bone-step"), e.x, e.y, e.level, 0.8);
        return;
      }
      if (e.type === "crowntaken") {
        play(or("crown-take", "item-metal"), e.x, e.y, e.level, 0.9);
        play("crypt-swell", e.x, e.y, e.level, 1, false, "crypt");
        return;
      }
      if (e.type === "torchout") {
        play(or("torch-out", "flame-out"), e.x, e.y, e.level, FILES["torch-out"] ? 1 : 2.2);
        // the swell stops dead with the last torch: the dark he gets up in is silent (docs/MUSIC.md 5)
        const C = world && world.crown;
        if (C && C.torches && C.torches().every(t => t.doused)) cancel("crypt");
        return;
      }
      // a blow lands clean: the riser is cut by it (docs/MUSIC.md 3)
      if (["hurt", "felled", "killed"].includes(e.type) && e.who === p.id) cancel("riser");
      // no sound when the coffin is found empty: the silence is the scare. A few seconds later the walls rattle away from you
      if (e.type === "kingout") {
        later(3500, () => play(or("wall-rattle", "bones-rattle"), e.tx, e.ty, e.level, 0.9));
        return;
      }
      if (e.type === "kingnear") {
        if (e.level === 0) play(or("wall-rattle", "bones-rattle"), e.x, e.y, e.level, 0.8);
        return;
      }
      // he followed you up a shaft: rungs below yours, out of step
      // once: climbing with the crown, rungs below yours, out of step with you
      if (e.type === "kingrungs") {
        if (e.who === p.id)
          [900, 1700, 2600, 3200, 4300].forEach(t => later(t, () => play("rung", p.x, p.y + 0.5, p.level, 0.7)));
        return;
      }
      if (e.type === "kingclimbs") {
        [0, 700, 1500, 2100].forEach(t => later(t, () => play("rung", e.x, e.y, e.level, 0.8)));
        return;
      }
      if (e.type === "unfolds") {
        play(or("seven-screech", "seven-legs"), e.x, e.y, e.level, 1);
        return;
      }
      if (e.type === "kingsees") {
        play(or("skeleton-scream", "bones-rattle"), e.x, e.y, e.level, 0.8);
        return;
      }
      // he took the crown home: wherever you are on floor 3, far off, the lid grinding shut
      if (e.type === "lidshut") {
        if (p.level === 2) play(or("lid-push", "stone-grind"), null, null, 2, 0.22);
        return;
      }
      const actor = world.players.find(q => q.id === e.who);
      // Broadcast spatial events such as acolyte screams have no `who`.
      if (EVENTS[e.type] && !["hum", "unfolds", "doorshuts", "grit", "walls", "called"].includes(e.type)) {
        const name = EVENTS[e.type],
          own = CUES[name].own;
        if (own ? e.who === p.id : e.who == null || actor)
          play(
            name,
            e.x == null ? (own ? null : actor && actor.x) : e.x,
            e.y == null ? actor && actor.y : e.y,
            e.level == null ? actor && actor.level : e.level
          );
      }
      if (e.who !== p.id) return;
      // Crawling and squeezing share the scene-owned movement loop; no overlapping entry hit.
      if (e.type === "squeeze" || e.type === "crawl") return;
      const actions = {
        hurt: "hurt",
        killed: "body-fall",
        patched: "bandage",
        chalked: "chalk-draw",
        swing: "swing",
        drank: "drink",
        swallowed: "gasp",
        sickblood: "gasp",
        totem: "cross-turn",
        sealed: "wax-melt"
      };
      if (actions[e.type]) play(actions[e.type]);
      if (e.type === "lit" && e.what === "lantern") play("lantern-lit");
      if (e.type === "squeeze" && e.on) play("squeeze-exhale");
      // HORROR.md: the crown is silent, and clinks only when it is jolted (a blow, a fall), never on a step
      if (["hurt", "felled"].includes(e.type) && (p.bag || []).some(t => t.what === "crown"))
        play(FILES["crown-clink"] ? "crown-clink" : "item-metal", null, null, null, 0.5);
      if (e.type === "searching")
        play(
          ["chest", "crate", "cabinet"].includes(e.what)
            ? "search-wood"
            : ["barrel", "bucket", "cart", "ankou"].includes(e.what)
              ? "search-metal"
              : e.what === "skeleton"
                ? "search-bones"
                : e.what === "trash"
                  ? "search-trash"
                  : "search-cloth"
        );
      if (["took", "got", "put", "putin"].includes(e.type))
        play(
          ["can", "cup", "bar", "pick", "knife", "hatchet", "crowbar"].includes(e.what)
            ? "item-metal"
            : e.what === "bottle"
              ? "item-glass"
              : "cloth"
        );
      if (e.type === "closeup") {
        const close = {
          8: "hooded-sting",
          20: "lady-sting",
          54: "thing-attack",
          50: "buried-attack",
          51: "swallower-shut",
          52: "wax-melt",
          45: "bones-rattle",
          15: "bones-rattle",
          22: "scythe",
          21: "washer-grab",
          46: "demon-attack",
          16: "choir-scream",
          47: "gasp",
          53: "punch"
        };
        if (close[e.n]) play(close[e.n]);
        if (e.n === 21) play("washer-scream"); // over the splash
      }
      if (e.type === "small" && e.what === "breath") play("gasp");
      if (e.type === "prank" && e.what === "light") play("light-switch");
    }
    const scene = root.CatacombsSoundScene
      ? root.CatacombsSoundScene({
          play,
          keep,
          mix,
          cancel,
          music: floorMusic,
          random,
          quiets: options.quiets !== false,
          mine: options.mine
        })
      : null;
    function title(on) {
      if (on && !titleOn) {
        stop();
        quiet = false;
        duck = 1;
      }
      titleOn = !!on;
      if (!titleOn && titleVoice) remove(titleVoice);
      if (titleOn && !titleVoice) titleVoice = play("music-title", null, null, null, 1, true);
    }
    /* Out with the crown, over Garnier's last letter and the award: the exit track, once (docs/MUSIC.md 4). */
    let awardVoice = null,
      awardPlayed = false;
    function award(on) {
      if (!on) {
        if (awardVoice) remove(awardVoice);
        awardVoice = null;
        awardPlayed = false;
        return;
      }
      if (!awardPlayed && FILES["music-exit"]) {
        awardVoice = play("music-exit");
        awardPlayed = !!awardVoice;
      }
    }
    function readScene(world, dt) {
      observedWorld = world;
      if (titleOn) {
        keep([]);
        return;
      }
      if (scene) scene.read(world, dt);
    }
    return {
      play,
      keep,
      tick,
      event,
      unlock,
      // how many of the sounds warmed on the first click have come: 0 of 0 before it, and where there is nothing to warm
      warmth: () => ({ done: warm.done, total: warm.total }),
      stop,
      active,
      setVolume,
      title,
      award,
      scene: readScene,
      S: { CUES, FILES, EVENTS }
    };
  }
  root.CatacombsSounds = { CUES, FILES, RECORDED, GENERATED, CANDIDATES, EVENTS, create };
})(typeof self !== "undefined" ? self : this);
