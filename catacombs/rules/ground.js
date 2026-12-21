/* The ground: every level as square pieces, made when somebody comes near and
   never all at once. A piece is read off the surveyed sheet where there is one,
   and worked out from the seed where there is not. The same seed gives the same
   quarry to everybody.

   The quarry has an edge. Each level is a rectangle of worked ground, and past
   it there is only rock; `survey` adds up how many kilometres of tunnel are in
   it (Ric, 2026-11-30: "if the world is done it should be 100+km of tunnels").
   Four floors, each dug by somebody else: the 1859 sheet, the quarry under it
   with older workings in it, a flooded floor with concrete from the war in it,
   and at the bottom one that should not be there. Shafts join
   each level to the next.

   What stands in the rooms (statues, furniture, things that make no sense) is
   part of the ground too: a statue is rock that was left when the rest was
   dug out, so it is stone in the distance field, and bodies, light and shadow
   all go round it without being told. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./dmath.js"));
  else (root.CatacombsGround = factory(root.CatacombsMath)).source = String(factory); // its own text, for rules/digger.js's worker
})(typeof self !== "undefined" ? self : this, function (Dm) {
  "use strict";
  const Math = Dm.math; // the same maths on every device: rules/dmath.js
  const C = 96,
    PAD = 36,
    N = C + PAD * 2,
    FAR = 4; // cells to a piece, the margin it is worked out with
  const UNKNOWN = 9;
  const SG = 13; // the lattice shafts are dug on, on every level

  /* Each level: how its lattice is laid out (G metres apart), how often a
     crossing is a room and how big, how often neighbours are joined, how bent
     the ground is, what its walls and floor are, how many shafts go down from
     it, and the rectangle it fills (metres; the sheet is about 19..294 east and
     17..215 south). `look` is the floor the picture draws: 0 dust,
     1 standing water, 2 concrete, 3 something else. */
  /* Four floors (Ric, 2026-12-01: "there should be 4 floors.. 4 th floor is the smallesr 2nd floor is the biggest", then
     "keep the real map just make floor 4 a bit smaller then floor 1"). The first is only the sheet (`bare`: the
     seed digs nothing there), 5.4 km of it. `mix` is a second place on the same floor, in big patches: the old
     workings in the lower quarry, the war's bunkers in the flooded level (see `mixed`). */
  const LEVELS = [
    {
      name: "upper",
      bare: true,
      km: 5.4,
      G: 13,
      room: 0,
      roomR: [2.6, 3.2],
      pillars: 3,
      link: [0, 0, 0],
      warp: 1,
      walls: "quarry",
      look: 0,
      down: 0,
      box: [19, 17, 294, 215],
      props: "cata",
      small: 0,
      tags: 0.34,
      hall: 0,
      litter: 0
    },
    {
      name: "lower",
      mix: "old",
      share: 0.45,
      G: 13,
      room: 0.13,
      roomR: [2.6, 3.2],
      pillars: 2.6,
      link: [0.7, 0.7, 0.2],
      warp: 1,
      walls: "quarry",
      look: 0,
      down: 0.016,
      box: [-235, -195, 549, 429],
      props: "cata",
      small: 0.04,
      tags: 0.26,
      hall: 0.5,
      litter: 0.3,
      find: 1.3
    },
    {
      name: "flooded",
      mix: "war",
      share: 0.36,
      G: 14,
      room: 0.13,
      roomR: [2.6, 2.6],
      pillars: 3.2,
      link: [0.68, 0.68, 0.14],
      warp: 1.1,
      walls: "wet",
      look: 0,
      down: 0,
      box: [-30, -45, 552, 455],
      props: "wet",
      small: 0.03,
      tags: 0.16,
      hall: 0.42,
      litter: 0.22,
      find: 1.6
    },
    {
      name: "underneath",
      G: 18,
      room: 0,
      roomR: [2.8, 2.6],
      pillars: 0,
      link: [0, 0, 0],
      warp: 0.35,
      walls: "bone",
      look: 3,
      down: 0,
      box: [235, 125, 525, 405],
      props: "wrong",
      small: 0.1,
      tags: 0.14,
      hall: 0,
      litter: 0.25,
      find: 0.7,
      // floor 1's way of being laid out, dug by nobody (Ric, 2026-12-02: "4 should take insperation from the 1st", and
      // chose new ground in its style over a copy of it): see `features`
      streets: {
        margin: 10,
        min: 16,
        gap: 14,
        len: [30, 140],
        target: 2250,
        main: 0.95,
        mains: 1,
        half: [0.6, 1.1],
        skew: 0.7,
        rock: 0.4,
        workings: 20,
        rooms: 12,
        chapels: 2
      }
    }
  ];
  /* The inspectors' passages on the second floor: a few long, dead straight galleries right across it, the way the
     inspectors cut them under the streets, to steer by (DIRECTION.md, "Different kinds of place"). */
  LEVELS[1].ways = {
    margin: 20,
    min: 80,
    gap: 45,
    len: [150, 420],
    target: 3200,
    main: 0.85,
    mains: 2,
    half: [0.75, 0.85],
    skew: 0.25
  };
  /* The streets the inspectors' passages run under, in the order the passages are laid out, written on floor 2's map
     (KINGS-CROWN.md; Ric, 2026-12-03: "i like the names"). The first two are one line, split where it starts. The
     ninth is Rue d'Enfer, where the crown's second place is (`CROWN`). */
  LEVELS[1].ways.names = [
    "RUE ST JACQUES",
    "RUE ST JACQUES",
    "BD ST MICHEL",
    "RUE DE LA SANTÉ",
    "AV. DU MAINE",
    "R. DE LA TOMBE ISSOIRE",
    "RUE DAREAU",
    "RUE HALLÉ",
    "RUE D'ENFER",
    "RUE CASSINI",
    "BD ARAGO",
    "RUE DE VAUGIRARD",
    "RUE D'ALÉSIA"
  ];
  /* The end of it: the far side of the bottom level. Three ways down to it and no more, all on the near side. */
  const END = { level: 3, x: 484, y: 366, r: 9.5 },
    LAST = 3;
  /* How many ways down each floor has (Ric, 2026-12-10): five to floor 2, seven to floor 3, three to floor 4 (LAST).
     Floor 1's are its sheet shafts by id (`downs` in create); floor 2's are seven of the twenty-two its lattice put
     down, by lattice cell, chosen as far from each other as they go (none nearer than 150 m), keeping the one up
     from the crown's tomb at 151, 342. The ground is the same every game, so they are written down. */
  const KEEP_DOWNS = ["d0:0", "d0:2", "d0:3", "d0:6"];
  const MID_WAYS = ["11,26", "9,-1", "0,7", "11,12", "26,13", "40,17", "25,25"];
  LEVELS[3].streets.start = [END.x, END.y];
  /* Where the King's Crown's places hang off the second floor's inspectors' passages: which passage (its number in the
     order they are laid out), how far along it in metres. Picked 2026-12-03 where the rock beside them is near enough
     solid (way 8 at 98 m: 1% open in 32 by 12 m). The crypt moved to the third floor on 2026-12-04 (Ric: "i want the
     kings crown to be on level three"): `tomb` is a passage of floor 3's quarry 35 m from the shaft up at 151, 342, where
     the rock east of it was 97% solid for 15 by 10 m (measured by walking the floor from that shaft), `a` the way into
     the rock and `wall` how far off the passage's wall is. */
  const CROWN = { enfer: { way: 8, s: 98 }, tomb: { x: 117, y: 332, a: 0, wall: 1.4 } };
  /* The third man's trail out across floor 2 and where it ends (crown place 5), written by tools/third-trail.mjs from
     the ground (every game's is the same), never searched for while the game runs; `--check` says it is still open */
  // 124 m from the plaque, 89 s at a walk; beside trash 1:-1,30, 92 m off the plaque's way
  // prettier-ignore
  const TRAIL = [[-32.1,309],[-24.4,305.9],[-23.4,306.6],[-26.2,309.7],[-26.2,311.1],[-22.3,314.6],[-22,316.7],[-24.1,319.2],[-23.7,320.6],[-21.3,323.4],[-20.9,325.1],[-23.7,328.6],[-23.7,330.4],[-20.9,333.5],[-22.3,336],[-24.1,337.7],[-23.7,339.8],[-21.6,342.3],[-21.6,343.7],[-25.1,347.2],[-26.9,353.5],[-26.9,359.8],[-25.5,360.8],[-20.9,363.6],[-19.2,365.4],[-18.8,365.7],[-15,366.1],[-13.6,367.5],[-9.7,368.5],[-9.4,368.9],[-7.6,375.5],[-7.3,386.4],[-8.3,387.4],[-8.7,392.3],[-8.3,398.6]];
  const BODY = [-8.3, 398.6, 1.51];

  const smooth = (a, b, v) => {
    const t = Math.max(0, Math.min(1, (v - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  const WALLS = { cata: "quarry", old: "old", wet: "wet", war: "concrete", wrong: "bone" };

  /* Things that stand in the rooms. `k` is what they are made of in the ground
     (0: nothing, you walk over it; 5 bones; 3 dry stone; 10 carved rock; 11 a
     made thing), `f` their footprint (metres, x along their facing), `R` how far
     they reach, `light` what light they give. */
  const len = Math.hypot,
    sq = (x, y, a, b, r = 0) => {
      const u = Math.abs(x) - a + r,
        v = Math.abs(y) - b + r;
      return len(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
    };
  const PROPS = {
    gisant: { k: 10, f: (x, y) => sq(x, y, 1.02, 0.44, 0.06), R: 1.12 }, // a figure lying on a tomb
    angel: { k: 10, f: (x, y) => Math.min(len(x, y) - 0.3, sq(x + 0.08, y, 0.16, 0.6, 0.08)), R: 0.64 },
    castle: { k: 10, f: (x, y) => sq(x, y, 0.86, 0.66, 0.04), R: 1.1 }, // a fortress carved small, as the quarrymen did
    quarryman: { k: 10, f: (x, y) => len(x, y) - 0.34, R: 0.42 },
    face: { k: 10, f: (x, y) => len(x, y) - 0.52, R: 0.56 }, // a pillar left standing, with a face cut in it
    skulls: { k: 5, f: (x, y) => len(x, y) - 0.56, R: 0.58 }, // a barrel of bones
    heart: {
      k: 5,
      f: (x, y) => {
        x = -x * 0.9;
        const a = Math.abs(y);
        return Math.min(
          len(x + 0.12, a - 0.28) - 0.36,
          sq(x - 0.28, 0, 0.32, 0.001) + Math.abs(y) * 0.9 - 0.32 + x * 0.2
        );
      },
      R: 0.9
    },
    cairn: { k: 3, f: (x, y) => len(x, y) - 0.5, R: 0.52 },
    table: { k: 11, f: (x, y) => sq(x, y, 1.32, 0.4, 0.03), R: 1.95 },
    piano: { k: 11, f: (x, y) => sq(x, y, 0.74, 0.36, 0.04), R: 0.86 },
    door: { k: 11, f: (x, y) => sq(x, y, 0.15, 0.6, 0.01), R: 0.64 }, // as thick as its frame, or the walls' smoothing would rub it out               // a door, in its frame, standing by itself
    bath: { k: 11, f: (x, y) => sq(x, y, 0.82, 0.38, 0.2), R: 0.9 },
    tv: { k: 11, f: (x, y) => sq(x, y, 0.22, 0.26, 0.02), R: 0.36, light: { r: 3.4, i: 0.62, c: 1 } },
    lamp: { k: 11, f: (x, y) => len(x, y) - 0.17, R: 0.26, light: { r: 4.4, i: 0.9, c: 0 } },
    mannequin: { k: 11, f: (x, y) => len(x, y) - 0.2, R: 0.3 },
    clock: { k: 11, f: (x, y) => sq(x, y, 0.22, 0.3, 0.02), R: 0.36 }, // a grandfather clock
    chairs: { k: 0, R: 1.9 }, // a ring of chairs, facing in
    candles: { k: 0, R: 0.45, light: { r: 2.6, i: 0.72, c: 2 } },
    // a row of shoes: taken out of the game 2026-12-20 (Ric: "lmao remove them"; they read as a striped log). `off` leaves them
    // out at the last step (`around`), because taking them out of the lists below would re-deal everything else that lies down here
    shoes: { k: 0, R: 0.5, off: true },
    bottles: { k: 0, R: 0.4 },
    bike: { k: 0, R: 0.95 },
    phone: { k: 0, R: 0.3 },
    chair: { k: 0, R: 0.36 },
    steps: { k: 0, R: 0.9 }, // steps down into the floor, and the floor under them
    // pictures on the floor; `d` is which one, in the picture's paint box
    eye: { d: 0, R: 1.9 },
    spiral: { d: 1, R: 1.9 },
    sun: { d: 2, R: 1.9 },
    chalk: { d: 3, R: 1.9 },
    hopscotch: { d: 4, R: 1.9 },
    rose: { d: 5, R: 1.9 },
    wave: { d: 6, R: 1.9 },
    hole: { d: 7, R: 1.9 },
    end: { k: 0, R: 1, light: { r: 6, i: 1, c: 3 } },
    // the King's Crown's places (KINGS-CROWN.md; `CROWN` below): the ossuary's fire bowl, lit; a stone plaque on a wall;
    // the lead coffin on its stone
    firebowl: { k: 0, R: 0.34, light: { r: 4.6, i: 0.85, c: 2 } },
    plaque: { k: 0, R: 0.45 },
    // a torch in an iron bracket on a wall; two of them light the Innocents wall in place of the bowl (Ric, 2026-12-04)
    torch: { k: 0, R: 0.14, light: { r: 3.8, i: 0.72, c: 2 } },
    // k 12: solid underfoot but low, so sight and light go over it and it throws only a short shadow (view2d.js `shade`;
    // Ric, 2026-12-04: "you need to see the other side of the coffin ... i dont want it to cast a crazy big shado")
    coffin: { k: 12, f: (x, y) => sq(x, y, 1.0, 0.42, 0.05), R: 1.1 },
    // the wall of skulls across the way into the crypt, one gone from the middle (crown.js `use`); opened (`gone`), they lie heaped aside
    bonedoor: { k: 0, R: 0.9 },
    // what people leave down here, and what the quarrymen did (Ric, 2026-11-30: "chests beds trash
    // look at what is in catacombs"): mattresses and camps where people sleep the night, rubbish,
    // tools and carts of the old workings, benches cut in the rock
    mattress: { k: 0, R: 1.05, search: "mattress" },
    sleepingbag: { k: 0, R: 1, search: "sleepingbag" },
    camp: { k: 0, R: 1.7, light: { r: 2.8, i: 0.62, c: 2 } },
    trash: { k: 0, R: 0.75, search: "trash" },
    cans: { k: 0, R: 0.4 },
    paper: { k: 0, R: 0.4 },
    rags: { k: 0, R: 0.4 },
    rubble: { k: 0, R: 0.55 },
    bones: { k: 0, R: 0.8 },
    skull: { k: 0, R: 0.16 },
    spray: { k: 0, R: 0.14 },
    stub: { k: 0, R: 0.2 },
    barrel: { k: 11, f: (x, y) => len(x, y) - 0.3, R: 0.32, search: "barrel" },
    bucket: { k: 0, R: 0.2, search: "bucket" },
    rope: { k: 0, R: 0.4 },
    helmet: { k: 0, R: 0.18 },
    ladder: { k: 0, R: 1.4 },
    stove: { k: 0, R: 0.25 },
    cart: { k: 11, f: (x, y) => sq(x, y, 0.62, 0.38, 0.04), R: 0.95, search: "cart" },
    bench: { k: 10, f: (x, y) => sq(x, y, 0.95, 0.22, 0.03), R: 1 },
    // what can be searched through, and so the only places a weapon can be found. Barrels, buckets, carts,
    // rubbish, mattresses and sleeping bags joined the five on 2026-12-01 (Ric chose "add containers": things
    // something could really be kept in or under)
    crate: { k: 11, f: (x, y) => sq(x, y, 0.32, 0.32, 0.02), R: 0.46, search: "crate" },
    chest: { k: 11, f: (x, y) => sq(x, y, 0.45, 0.28, 0.03), R: 0.55, search: "chest" },
    body: { k: 0, R: 1, search: "body" },
    skeleton: { k: 0, R: 1, search: "skeleton" },
    bag: { k: 0, R: 0.36, search: "bag" },
    paint: { d: -1, R: 1.9 } // a picture on the floor, any of them
  };
  /* What each kind of level puts in its rooms, by weight, and at its crossings. */
  /* `room` for rooms at crossings, `small` for plain crossings, `hall` for the big halls, `litter`
     for what lies along every tunnel. Searchable things are rare in all of them, on purpose. */
  const SETS = {
    cata: {
      room: {
        gisant: 2,
        angel: 2,
        castle: 1,
        skulls: 2,
        face: 1,
        table: 2,
        chairs: 1,
        candles: 3,
        bottles: 2,
        eye: 1,
        spiral: 1,
        sun: 1,
        wave: 1,
        rose: 1,
        tv: 1,
        lamp: 1,
        chest: 0.6,
        crate: 0.8,
        mattress: 2,
        camp: 2,
        trash: 1.5,
        bench: 1.5,
        skeleton: 0.5,
        body: 0.25,
        paint: 3
      },
      small: { candles: 4, bottles: 3, shoes: 1, chair: 1, cans: 3, trash: 1, stub: 2, paint: 1.5, rubble: 1 },
      hall: {
        camp: 4,
        mattress: 3,
        sleepingbag: 2,
        trash: 4,
        cans: 3,
        bottles: 3,
        chest: 1,
        crate: 1.5,
        barrel: 2,
        bench: 3,
        gisant: 1,
        angel: 1,
        castle: 1,
        skulls: 2,
        table: 1.5,
        chairs: 1,
        candles: 3,
        skeleton: 0.8,
        body: 0.4,
        bag: 0.6,
        cart: 1,
        paint: 5,
        eye: 1,
        sun: 1,
        wave: 1,
        spray: 2,
        helmet: 1,
        rope: 1,
        ladder: 1,
        bucket: 1,
        stove: 1,
        rubble: 2,
        bones: 2,
        face: 1
      },
      litter: {
        cans: 2,
        bottles: 2,
        paper: 3,
        rubble: 6,
        stub: 3,
        rags: 1.5,
        spray: 1,
        trash: 0.4,
        bones: 1.5,
        skull: 0.6,
        rope: 0.6,
        helmet: 0.3,
        bucket: 0.4,
        skeleton: 0.2,
        body: 0.06,
        bag: 0.15,
        paint: 0.9,
        shoes: 0.3
      }
    },
    old: {
      room: {
        quarryman: 3,
        cairn: 3,
        face: 2,
        skulls: 2,
        gisant: 1,
        candles: 1,
        steps: 1,
        rose: 1,
        cart: 1,
        ladder: 1,
        bucket: 1,
        helmet: 1,
        skeleton: 0.6,
        chest: 0.4,
        crate: 0.4,
        paint: 1,
        bench: 1
      },
      small: { candles: 1, bottles: 1, rubble: 3, bones: 1, helmet: 0.5, bucket: 0.5 },
      hall: {
        quarryman: 3,
        cairn: 3,
        face: 2,
        skulls: 2,
        gisant: 1,
        cart: 3,
        ladder: 2,
        bucket: 2,
        rope: 2,
        helmet: 2,
        crate: 1.5,
        chest: 0.8,
        bench: 2,
        skeleton: 1.2,
        bones: 3,
        rubble: 4,
        candles: 1,
        steps: 1,
        rose: 1,
        bag: 0.4,
        paint: 1
      },
      litter: {
        rubble: 8,
        bones: 3,
        skull: 1,
        helmet: 0.6,
        bucket: 0.4,
        rope: 0.6,
        stub: 1,
        rags: 0.5,
        skeleton: 0.3,
        bag: 0.08,
        paper: 0.4,
        paint: 0.3
      }
    },
    wet: {
      room: {
        bath: 2,
        piano: 2,
        door: 2,
        chairs: 1,
        lamp: 2,
        mannequin: 1,
        clock: 1,
        crate: 0.8,
        barrel: 2,
        chest: 0.4,
        trash: 1,
        body: 0.4,
        paint: 0.5
      },
      small: { shoes: 1, bottles: 1, chair: 1, barrel: 0, rags: 1, cans: 1 },
      hall: {
        bath: 2,
        piano: 2,
        door: 2,
        chairs: 1,
        lamp: 2,
        mannequin: 2,
        clock: 1,
        barrel: 3,
        crate: 1.5,
        trash: 3,
        bottles: 2,
        chest: 0.7,
        body: 0.5,
        skeleton: 0.5,
        shoes: 2,
        bag: 0.4,
        bench: 1
      },
      litter: {
        bottles: 3,
        paper: 1,
        rubble: 3,
        cans: 2,
        rags: 2,
        trash: 1,
        shoes: 0.6,
        body: 0.08,
        skeleton: 0.15,
        bag: 0.1
      }
    },
    war: {
      room: {
        table: 3,
        door: 1,
        bike: 2,
        phone: 2,
        chairs: 1,
        tv: 1,
        lamp: 1,
        clock: 1,
        crate: 1.5,
        chest: 0.6,
        barrel: 1,
        mattress: 1,
        helmet: 1,
        stove: 1,
        skeleton: 0.3,
        paint: 0.5
      },
      small: { phone: 1, chair: 2, bottles: 1, paper: 2, helmet: 1 },
      hall: {
        table: 3,
        chairs: 2,
        bike: 3,
        phone: 2,
        tv: 1,
        lamp: 2,
        clock: 1,
        crate: 3,
        chest: 1.2,
        barrel: 3,
        mattress: 3,
        helmet: 3,
        stove: 2,
        bucket: 2,
        rope: 1,
        trash: 2,
        skeleton: 0.8,
        body: 0.3,
        bag: 0.4,
        door: 1
      },
      litter: {
        paper: 4,
        helmet: 1,
        cans: 2,
        rubble: 2,
        bucket: 0.5,
        rope: 0.5,
        rags: 1,
        skeleton: 0.2,
        bag: 0.1,
        bottles: 1
      }
    },
    wrong: {
      room: {
        heart: 2,
        chairs: 3,
        door: 3,
        mannequin: 2,
        piano: 1,
        lamp: 2,
        tv: 2,
        phone: 1,
        clock: 2,
        hopscotch: 2,
        chalk: 2,
        hole: 2,
        steps: 2,
        bath: 1,
        shoes: 1,
        candles: 1,
        mattress: 1,
        skeleton: 0.7,
        body: 0.3,
        paint: 2,
        sleepingbag: 1
      },
      small: { shoes: 3, chair: 2, phone: 1, candles: 1, bones: 1, skull: 1 },
      hall: {
        heart: 2,
        chairs: 3,
        door: 3,
        mannequin: 3,
        piano: 2,
        lamp: 2,
        tv: 2,
        phone: 2,
        clock: 2,
        hopscotch: 1,
        chalk: 2,
        hole: 2,
        steps: 2,
        bath: 1,
        shoes: 3,
        candles: 1,
        mattress: 2,
        skeleton: 1.4,
        bones: 2,
        paint: 3,
        bag: 0.5,
        chest: 0.7
      },
      litter: {
        shoes: 2,
        bones: 2,
        skull: 1,
        paper: 1,
        phone: 0.4,
        chair: 0.6,
        rags: 1,
        skeleton: 0.3,
        bag: 0.12,
        paint: 1,
        stub: 1
      }
    },
    // on the surveyed sheet: only what people drop. Nothing stands there, and nobody lies there
    sheet: { cans: 4, bottles: 4, paper: 3, rubble: 5, stub: 3, rags: 1, spray: 1, bones: 1, trash: 6, bag: 3.5 }
  };
  /* ---- districts ----
     Ric, 2026-11-30: "Trash shouldn't be everywhere ... it should be essentially biomes so you can get an idea of
     where you are sometimes", then "It should be at random not evenly split 90m area. You need to do research on
     the real catacombs". So a district is any size and any shape: centres on a jittered lattice CG apart, each
     with a reach `w` drawn so most are small and a few are huge, a spot belonging to the centre with the least
     d² − w² (a power diagram: a big reach swallows its neighbours), measured from a spot pushed about by noise
     so no border runs straight. What each kind holds is from what is really down there (the README has the
     sources):
       - most of the network is old galleries hardly anybody goes down: bare stone, and on the walls the
         quarry inspectors' dates and street names rather than tags (`old`);
       - cataphiles mostly don't litter (it is one of their unwritten rules) and clean up after others; the
         rubbish is in heaps by the holes they come in by, and in the rooms they meet in;
       - the rooms (La Plage, the Cinema, the Chateau, Salle Z, the Cellier) are where the paint is: frescoes
         and tags on everything, candles, bottles, sand and sculptures;
       - bones fill about 1.5 km of some 300 km: an ossuary pocket is rare, and small;
       - water lies in patches, ankle deep, then knee, in places to the neck (`wet`);
       - consolidation galleries: dry-stone walls with rubble packed behind them (hagues et bourrages), the
         quarrymen's tools, heaps where a fontis came down;
       - shelters dug for the war in 1938-39: painted signs and arrows, benches.
     Each sets what lies along its tunnels and how much (`n`, times the level's own `litter`, over eight spots a
     tunnel), what stands in its halls, how often a plain crossing has something (`small`), how much of its walls
     are painted (`tg`), how much of that is old inscription (`old`), and whether there is water (`wet`). A
     district's `litter` and `hall` replace the level's own; one without them keeps the level's. Every litter list
     keeps a little of what can be searched, so weapons are still everywhere to be found, and still seldom. */
  const CG = 55;
  const EDGE = 1.0; // m of dry-stone wall where a tunnel on the top level's map runs off it (see `make`)
  const SLACK = 0.16; // m added to each side of a lattice tunnel (see `dig`)
  const SEARCH = { skeleton: 0.2, body: 0.05, bag: 0.12 };
  const SHEET_CHESTS = 6; // chests on the top level, which is the surveyed sheet (see `chests0` in `create`)
  // what lies along a tunnel, so fits in a narrow one: anything else too big for it is swapped for something small
  const ALONG = { skeleton: 1, body: 1, bag: 1 };
  const DISTRICTS = {
    // the ways cataphiles take between rooms: some tags, candle stubs, the odd bottle. Not much rubbish
    trodden: {
      n: 1,
      tg: 1.5,
      old: 0.25,
      litter: { stub: 5, rubble: 4, bottles: 2, paper: 2, cans: 1.5, spray: 1, paint: 1, ...SEARCH }
    },
    // where they meet: frescoes and tags on everything, candles, bottles, and rubbish nobody has cleared yet
    rooms: {
      n: 2.6,
      tg: 3.4,
      old: 0,
      small: 2,
      litter: { bottles: 6, stub: 5, spray: 3, cans: 4, trash: 2, paint: 4, paper: 2, ...SEARCH },
      hall: {
        candles: 6,
        bottles: 4,
        paint: 8,
        spray: 3,
        chairs: 2,
        table: 2,
        bench: 4,
        trash: 2,
        cans: 2,
        eye: 1,
        sun: 1,
        wave: 1,
        rose: 1,
        spiral: 1,
        angel: 1,
        face: 1,
        castle: 1,
        tv: 1,
        lamp: 1,
        crate: 1,
        chest: 0.5,
        skeleton: 0.3,
        bag: 0.5
      }
    },
    // the far galleries nobody comes to: bare stone, and only the inspectors' dates on the walls
    remote: {
      n: 0.12,
      tg: 0.45,
      old: 1,
      small: 0.15,
      litter: { rubble: 5, bones: 0.5, stub: 0.5, ...SEARCH },
      hall: { rubble: 4, cairn: 1, bench: 0.5, skeleton: 0.6, chest: 0.3 }
    },
    // a pocket of bones somebody walled up and somebody else opened
    bones: {
      n: 2.4,
      tg: 0.2,
      old: 0.8,
      small: 0.5,
      litter: { bones: 8, skull: 3, stub: 0.6, skeleton: 0.5, body: 0.03, bag: 0.05 },
      hall: { bones: 6, skulls: 5, gisant: 2, skeleton: 2, candles: 1, cairn: 1, angel: 1, chest: 0.5, bag: 0.3 }
    },
    // standing water: what it carried and left on the dry places
    wet: {
      n: 0.9,
      tg: 0.5,
      old: 0.6,
      wet: 1,
      litter: { bottles: 3, rags: 3, shoes: 2, paper: 1, cans: 1, trash: 0.8, ...SEARCH },
      hall: { barrel: 3, bottles: 3, shoes: 2, rags: 2, crate: 1, chest: 0.4, body: 0.4, bag: 0.4 }
    },
    // consolidation work: walls of dry stone, rubble, the quarrymen's tools, heaps where the roof came down
    work: {
      n: 1.4,
      tg: 0.4,
      old: 0.9,
      litter: { rubble: 8, helmet: 2, bucket: 1.2, rope: 2, stub: 1, ...SEARCH },
      hall: {
        cart: 4,
        ladder: 3,
        bucket: 3,
        rope: 3,
        helmet: 3,
        rubble: 6,
        crate: 2,
        chest: 0.8,
        quarryman: 2,
        bench: 1,
        skeleton: 0.8,
        bag: 0.3
      }
    },
    // people who stay down for days: mattresses, sleeping bags, a stove, and the rubbish of staying
    camp: {
      n: 2.2,
      tg: 1.8,
      old: 0.2,
      litter: {
        cans: 5,
        bottles: 3,
        trash: 3,
        rags: 2,
        paper: 2,
        stub: 2,
        mattress: 1,
        sleepingbag: 1,
        shoes: 0.5,
        bag: 0.3,
        body: 0.08,
        skeleton: 0.05
      },
      hall: {
        camp: 6,
        mattress: 5,
        sleepingbag: 4,
        trash: 5,
        cans: 4,
        bottles: 3,
        stove: 2,
        crate: 1.5,
        chest: 0.6,
        bag: 0.8,
        barrel: 1,
        chairs: 1,
        table: 1,
        candles: 2,
        paint: 2,
        body: 0.3,
        skeleton: 0.3
      }
    },
    // a shelter dug for the war: benches, helmets, the doors that were never shut
    shelter: {
      n: 0.9,
      tg: 0.6,
      old: 0.5,
      litter: { paper: 3, helmet: 2, bottles: 1, bucket: 1, chalk: 0.6, ...SEARCH },
      hall: {
        bench: 6,
        table: 2,
        chairs: 2,
        helmet: 3,
        door: 2,
        lamp: 1,
        phone: 1,
        clock: 1,
        crate: 1,
        chest: 0.5,
        skeleton: 0.5,
        bag: 0.4
      }
    },
    // the war level's own
    office: {
      n: 1,
      tg: 0.7,
      old: 0.3,
      litter: { paper: 7, phone: 1, helmet: 1, chair: 1, bottles: 0.6, trash: 0.5, ...SEARCH },
      hall: {
        table: 5,
        chairs: 4,
        phone: 3,
        lamp: 2,
        clock: 2,
        tv: 1,
        bike: 2,
        crate: 1,
        chest: 0.8,
        skeleton: 0.5,
        bag: 0.4
      }
    },
    store: {
      n: 0.8,
      tg: 0.5,
      old: 0.3,
      litter: { rubble: 2, paper: 2, rope: 2, bucket: 2, helmet: 1, ...SEARCH },
      hall: {
        crate: 6,
        barrel: 6,
        chest: 2,
        mattress: 2,
        stove: 2,
        helmet: 2,
        bucket: 2,
        rope: 1,
        bike: 1,
        skeleton: 0.5,
        bag: 0.5
      }
    },
    // the bottom: whole districts of one wrong thing
    shoes: {
      n: 3.5,
      tg: 0.4,
      old: 0,
      litter: { shoes: 10, ...SEARCH },
      hall: { shoes: 10, chairs: 1, mannequin: 1, skeleton: 1, bag: 0.5, chest: 0.5 }
    },
    chairs: {
      n: 2,
      tg: 0.3,
      old: 0,
      litter: { chair: 6, phone: 1, ...SEARCH },
      hall: { chairs: 8, chair: 4, table: 2, piano: 1, clock: 1, skeleton: 1, chest: 0.5 }
    },
    doors: {
      n: 1,
      tg: 0.6,
      old: 0,
      litter: { paper: 2, chalk: 1, stub: 1, ...SEARCH },
      hall: { door: 8, steps: 3, hole: 2, hopscotch: 1, chalk: 2, skeleton: 1, chest: 0.5 }
    }
  };
  // which districts each kind of level has, by weight
  /* The painting is on the walls (Ric, 2026-11-30: "The graphite should mainly be on the walls"). A picture on the
     floor (anything with a `d`) is kept but rare: every list, the level's own and each district's, weighs it at
     FLOOR of what it says. */
  const FLOOR = 0.12;
  for (const set of [
    ...Object.values(SETS).flatMap(v => ("room" in v ? Object.values(v) : [v])),
    ...Object.values(DISTRICTS).flatMap(D => [D.litter, D.hall])
  ])
    if (set && typeof set === "object") for (const k in set) if (PROPS[k] && PROPS[k].d != null) set[k] *= FLOOR;
  const KINDS = {
    cata: { remote: 4, trodden: 4, work: 2, rooms: 1.4, wet: 1, camp: 0.5, shelter: 0.4, bones: 0.35 },
    old: { remote: 5, work: 4, trodden: 1, wet: 1, bones: 0.5 },
    wet: { remote: 3, trodden: 1, work: 1, bones: 0.3 },
    war: { office: 3, store: 2, remote: 2, trodden: 1 },
    wrong: { remote: 2, shoes: 1.5, chairs: 1.5, doors: 1.5, bones: 1 }
  };
  /* ---- kinds of place ----
     Ric, 2026-12-01: "imagine a bunch of different types of areas. think manmade demon made like we dont just make
     random tunels that good for one area but not the entirety of level 2", then 2026-12-02: "redesign 2 and 4 please
     like in my plan". DIRECTION.md's rule: a kind of place is different in its shape first. So on the second floor
     every district is also one of these, and it decides how the ground there is dug:
       - `lattice`: the bent net of tunnels with rooms, as before;
       - `galleries`: the quarry's own galleries, open ground left standing on square pillars in rows;
       - `clumps`: tight clusters of rooms, few ways in;
       - `raw`: low, narrow, twisting ways nobody squared off, nothing standing in them, heaps to crawl;
       - `cellars`: a vaulted spine with small cells off both sides through doorways, now and then a crypt;
       - `ossuary`: every bone district, narrow corridors in an exact grid between walls of bones;
       - `wrong`: rare and small. Rings inside rings, too round and ribbed, each joined to the next by one way only.
     Then Ric, the same day: the bent net "with these big ball openings" was half the floor, "fine for like 25%. But
     then you gotta change it up", from how real catacombs and caves look. So five more, each read off a real form
     (cave forms after Palmer's classification of passage and cave patterns; the Paris workings after the IGC):
       - `hagues`: the 18th-century long-wall working, narrow corridors side by side between dry-stone walls;
       - `tubes`: phreatic tubes, wide, round and smooth in long easy bends, swelling where they meet;
       - `canyons`: vadose canyons, narrow and tightly winding, a branchwork of side ways that mostly pinch out;
       - `braids`: an anastomotic maze, curving ways that split and join again on one bedding plane;
       - `joints`: a network maze, straight narrow rifts along two sets of cracks, crossing like city blocks.
     A shaped kind (SHAPED) is dug by its own shape (`shapeAt`), not by the lattice; the lattice's crossings inside it
     stay, joined by ways nobody digs, so everything that asks how the floor joins up still can. Weights chosen. */
  const PLACES = {
    lower: {
      cata: {
        lattice: 1.7,
        galleries: 0.9,
        clumps: 0.7,
        raw: 0.35,
        cellars: 1,
        hagues: 0.5,
        tubes: 0.7,
        canyons: 0.9,
        braids: 0.9,
        joints: 0.6,
        wrong: 0.12
      },
      old: {
        lattice: 1.2,
        galleries: 1.2,
        raw: 0.4,
        cellars: 0.8,
        hagues: 1,
        tubes: 0.6,
        canyons: 0.9,
        braids: 0.8,
        joints: 0.7,
        wrong: 0.1
      }
    }
  };
  const SHAPED = {
    galleries: 1,
    ossuary: 1,
    cellars: 1,
    wrong: 1,
    hagues: 1,
    tubes: 1,
    canyons: 1,
    braids: 1,
    joints: 1
  };
  // the shaped places that were laid out by hand and keep no big hall; in the caves a hall is where the roof came down
  const BUILT = { galleries: 1, ossuary: 1, cellars: 1, wrong: 1, hagues: 1 };
  /* A shaped district's ground at x, y: positive in stone, negative in the open, about metres. */
  function shapeAt(c, x, y) {
    const ca = Math.cos(c.ang),
      sa = Math.sin(c.ang),
      X = x - c.x,
      Y = y - c.y,
      u = X * ca + Y * sa,
      v = -X * sa + Y * ca;
    if (c.place === "galleries") {
      // pillars 3 to 4.6 m square, ways 1.9 to 2.4 m between them; one in eight was never left, or taken since
      const P = 5 + 1.6 * c.s1,
        ph = P / 2 - 1.05 - 0.25 * c.s2,
        i = Math.round(u / P),
        j = Math.round(v / P);
      return h32(i, j, c.salt) < 0.13 ? -1 : ph - Math.max(Math.abs(u - i * P), Math.abs(v - j * P));
    }
    if (c.place === "ossuary") {
      const dv = Math.abs(v - Math.round(v / 4) * 4),
        du = Math.abs(u - Math.round(u / 9) * 9);
      return Math.min(dv - 0.6, du - 0.55);
    }
    if (c.place === "cellars") {
      const S = 16,
        B = 3.6,
        j = Math.round(v / S),
        w = v - j * S;
      let o = Math.min(Math.abs(w) - 1, Math.abs(u - Math.round(u / 20) * 20) - 0.8);
      for (let k = Math.round(u / B) - 1; k <= Math.round(u / B) + 1; k++)
        for (const side of [-1, 1]) {
          if (h32(k * 2 + (side > 0), j, c.salt) < 0.22) continue;
          const big = h32(k, j * 2 + (side > 0), c.salt + 1) < 0.16,
            hw = big ? 2.4 : 1.2,
            hd = big ? 2.3 : 1.1,
            du = u - k * B,
            cy = side * (1.5 + hd);
          o = Math.min(
            o,
            Math.max(Math.abs(du) - hw, Math.abs(w - cy) - hd),
            Math.max(Math.abs(du) - 0.45, Math.abs(w - side * 1.25) - 0.32)
          );
        }
      return o;
    }
    if (c.place === "wrong") {
      const r = Math.hypot(u, v),
        a = Math.atan2(v, u),
        m = Math.floor(r / 6),
        s = r * a,
        rib = Math.pow(Math.max(0, Math.cos((s / 1.6) * 6.2832)), 6);
      const ring = Math.abs(r - Math.round(r / 6) * 6) - (0.95 - 0.3 * rib),
        am = c.s2 * 6.2832 + m * 2.4,
        spoke = Math.cos(a - am) > 0 ? r * Math.abs(Math.sin(a - am)) - 0.75 : 9;
      return Math.max(Math.min(ring, spoke, r - 3.2), r - c.w);
    }
    if (c.place === "hagues") {
      /* The long-wall working of the 18th century (hagues et bourrages): the stone taken out in one sweep and the
         space packed with rubble behind dry-stone walls, leaving narrow corridors side by side. Each corridor jogs a
         little where one stretch of wall ends and the next begins, and between two corridors there is at least one
         cut through in every 13 m. */
      const S = 5.5 + 1.5 * c.s1,
        j = Math.round(v / S),
        K = 13,
        k = Math.floor(u / K),
        sh = (k2, j2) => (h32(k2, j2, c.salt) - 0.5) * 0.4;
      let o = Math.abs(v - j * S - sh(k, j)) - 0.55;
      const jb = Math.floor(v / S),
        w = v - jb * S;
      for (let kk = k - 1; kk <= k + 1; kk++)
        for (let n = 0; n < 2; n++) {
          if (n && h32(kk, jb, c.salt + 2) > 0.4) continue;
          const cu = kk * K + 1.5 + 10 * h32(kk * 2 + n, jb, c.salt + 1);
          o = Math.min(o, Math.max(Math.abs(u - cu) - 0.55, Math.abs(w - S / 2) - S / 2));
        }
      return o;
    }
    if (c.place === "tubes") {
      /* Phreatic tubes: dissolved while the rock was full of water, so round and smooth, wide, curving in long easy
         bends (a meander's wavelength is some ten to fifteen times its width), here and there swelling where two
         meet. They run side by side T apart, and a tube crosses from one to the next in every 30 m. */
      const T = 16 + 6 * c.s1,
        A = 2.5 + 1.5 * c.s2,
        lam = 22 + 12 * c.s1,
        kw = 6.2832 / lam;
      const vc = (j, x) => j * T + A * Math.sin(x * kw + j * 2.3) + (noise(x * 0.045, j * 3.7, c.salt + 3) - 0.5) * 6,
        hw = (j, x) => 0.8 + 0.65 * noise(x * 0.06, j * 3.1, c.salt + 2);
      const jb = Math.floor(v / T);
      let o = 9;
      for (let j = jb - 1; j <= jb + 2; j++) {
        const d = v - vc(j, u),
          s = vc(j, u + 0.5) - vc(j, u - 0.5);
        o = Math.min(o, Math.abs(d) / Math.sqrt(1 + s * s) - hw(j, u));
      }
      const K = 30,
        k = Math.floor(u / K);
      for (let kk = k - 1; kk <= k + 1; kk++)
        for (let j = jb - 1; j <= jb; j++) {
          const cu = kk * K + 4 + 22 * h32(kk, j, c.salt + 4),
            a = vc(j, cu),
            b = vc(j + 1, cu),
            uc = cu + 1.6 * Math.sin((v - a) * 0.45 + kk);
          o = Math.min(
            o,
            Math.max(Math.abs(u - uc) - 0.75, Math.abs(v - (a + b) / 2) - (b - a) / 2),
            len(u - cu, v - a) - 1.8 - 0.8 * h32(kk, j, c.salt + 5)
          );
        }
      return o;
    }
    if (c.place === "canyons") {
      /* Vadose canyons: cut down by a stream with air above it, so narrow and tall, winding tightly, with side
         passages that came in as tributaries and mostly pinch out. A branchwork: trunks T apart, a side way off
         one now and then, and one in three blocks that goes all the way through to the next trunk. */
      const T = 22 + 6 * c.s1,
        A = 1.6 + 0.8 * c.s2,
        kw = 6.2832 / (7 + 3 * c.s1);
      const vc = (j, x) => j * T + A * Math.sin(x * kw + j * 1.7) + (noise(x * 0.07, j * 2.9, c.salt + 6) - 0.5) * 4;
      const jb = Math.floor(v / T);
      let o = 9;
      for (let j = jb - 1; j <= jb + 2; j++) {
        const d = v - vc(j, u),
          s = vc(j, u + 0.5) - vc(j, u - 0.5);
        o = Math.min(o, Math.abs(d) / Math.sqrt(1 + s * s) - 0.52 - 0.15 * noise(u * 0.2, j, c.salt + 7));
      }
      const K = 9,
        k = Math.floor(u / K);
      for (let kk = k - 2; kk <= k + 2; kk++)
        for (let j = jb - 1; j <= jb + 1; j++)
          for (const dir of [1, -1]) {
            // (only those that can reach this spot: a side way keeps within about 4 m of its own line and runs one way)
            if (
              Math.abs(u - kk * K - 4.5) > 8 ||
              (dir > 0 ? v < j * T - 6 || v > (j + 1) * T + 8 : v > j * T + 6 || v < j * T - T * 0.55 - 9)
            )
              continue;
            const t = h32(kk * 2 + (dir > 0), j, c.salt + 8),
              through = dir > 0 && ((kk % 3) + 3) % 3 === Math.floor(h32(Math.floor(kk / 3), j, c.salt + 9) * 3);
            if (!through && t > 0.55) continue;
            const cu = kk * K + 1 + 7 * h32(kk, j * 2 + (dir > 0), c.salt + 11),
              v0 = vc(j, cu),
              Lt = through ? vc(j + 1, cu) - v0 + 1.5 : 3 + (T * 0.55 * t) / 0.55;
            const dv = (v - v0) * dir,
              q = Math.max(0, Math.min(Lt, dv)),
              ut = cu + (through ? 0 : 0.3 * q * (h32(kk, j, c.salt + 12) - 0.5)) + 0.7 * Math.sin(q * 0.8 + kk),
              hw = through ? 0.52 : 0.55 - (0.17 * q) / Lt;
            o = Math.min(o, len(u - ut, dv - q) - hw);
          }
      return o;
    }
    if (c.place === "braids") {
      /* An anastomotic maze: on one bedding plane the water found many ways at once, so the passages split and join
         again in curving loops, all of a height and few of a width. The edges between cells of a bent Voronoi
         pattern, which always join up. */
      const P = 7 + 2.5 * c.s1,
        U = u + (noise(u * 0.1, v * 0.1, c.salt + 13) - 0.5) * 4,
        V = v + (noise(u * 0.1, v * 0.1, c.salt + 14) - 0.5) * 4;
      const I = Math.floor(U / P),
        J = Math.floor(V / P),
        pt = (i, j) => [(i + 0.15 + 0.7 * h32(i, j, c.salt + 15)) * P, (j + 0.15 + 0.7 * h32(i, j, c.salt + 16)) * P];
      let best = 1e9,
        bi = 0,
        bj = 0;
      for (let j = J - 1; j <= J + 1; j++)
        for (let i = I - 1; i <= I + 1; i++) {
          const p = pt(i, j),
            d = Math.pow(U - p[0], 2) + Math.pow(V - p[1], 2);
          if (d < best) {
            best = d;
            bi = i;
            bj = j;
          }
        }
      const p1 = pt(bi, bj);
      let e = 1e9;
      for (let j = bj - 2; j <= bj + 2; j++)
        for (let i = bi - 2; i <= bi + 2; i++) {
          if (i === bi && j === bj) continue;
          const p = pt(i, j),
            dx = p[0] - p1[0],
            dy = p[1] - p1[1],
            L = Math.hypot(dx, dy) || 1e-6;
          e = Math.min(e, (((p[0] + p1[0]) / 2 - U) * dx) / L + (((p[1] + p1[1]) / 2 - V) * dy) / L);
        }
      return Math.abs(e) - 0.52 - 0.35 * noise(U * 0.18, V * 0.18, c.salt + 17);
    }
    if (c.place === "joints") {
      /* A network maze: the rock cracked along two sets of joints, and water opened them into straight narrow rifts
         that cross like city blocks, not square, not evenly spaced, some stretches never opened. */
      let o = 9;
      const P = 4.5 + 2 * c.s1;
      for (const [ang, set] of [
        [0, 0],
        [1.13 + 0.3 * c.s2, 1]
      ]) {
        const ca = Math.cos(ang),
          sa = Math.sin(ang),
          a = u * ca + v * sa,
          b = -u * sa + v * ca,
          n0 = Math.round(b / P);
        for (let n = n0 - 1; n <= n0 + 1; n++) {
          const at = n * P + (h32(n, set, c.salt + 18) - 0.5) * P * 0.5,
            m = Math.floor(a / 6);
          if (h32(n * 2 + set, m, c.salt + 19) < 0.14) continue;
          o = Math.min(
            o,
            Math.abs(b - at) - 0.48 - 0.2 * h32(n, set, c.salt + 20) - 0.1 * noise(a * 0.3, n, c.salt + 21)
          );
        }
      }
      return o;
    }
    return 9;
  }
  const segX = (ax, ay, bx, by, cx, cy, dx, dy) => {
    const rx = bx - ax,
      ry = by - ay,
      sx = dx - cx,
      sy = dy - cy,
      d = rx * sy - ry * sx;
    if (Math.abs(d) < 1e-9) return null;
    const t = ((cx - ax) * sy - (cy - ay) * sx) / d,
      u = ((cx - ax) * ry - (cy - ay) * rx) / d;
    return t >= 0 && t <= 1 && u >= 0 && u <= 1 ? t : null;
  };
  const segD = (x, y, s) => {
    const dx = s.x1 - s.x0,
      dy = s.y1 - s.y0,
      t = Math.max(0, Math.min(1, ((x - s.x0) * dx + (y - s.y0) * dy) / (dx * dx + dy * dy || 1)));
    return Math.hypot(x - s.x0 - dx * t, y - s.y0 - dy * t);
  };
  const HG = 140; // the lattice the big halls are on

  function bytes(b64) {
    if (typeof atob === "function") {
      const s = atob(b64),
        a = new Uint8Array(s.length);
      for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
      return a;
    }
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  function unpack(src) {
    const kind = new Uint8Array(src.w * src.h),
      raw = bytes(src.rle || "");
    for (let i = 0, p = 0; p < raw.length;) {
      const k = raw[p++];
      let n = 0,
        s = 0,
        b;
      do {
        b = raw[p++];
        n |= (b & 127) << s;
        s += 7;
      } while (b & 128);
      kind.fill(k, i, i + n);
      i += n;
    }
    return kind;
  }
  /* Distance, in cells, from every cell to the nearest one that `is` true. */
  function chamfer(is, w, h, cap) {
    const d = new Float32Array(w * h),
      D = Math.SQRT2;
    for (let i = 0; i < d.length; i++) d[i] = is(i) ? 0 : cap;
    for (let y = 0; y < h; y++)
      for (let x = 0; x < w; x++) {
        const i = y * w + x;
        let v = d[i];
        if (!v) continue;
        if (x) v = Math.min(v, d[i - 1] + 1);
        if (y) {
          v = Math.min(v, d[i - w] + 1);
          if (x) v = Math.min(v, d[i - w - 1] + D);
          if (x < w - 1) v = Math.min(v, d[i - w + 1] + D);
        }
        d[i] = v;
      }
    for (let y = h - 1; y >= 0; y--)
      for (let x = w - 1; x >= 0; x--) {
        const i = y * w + x;
        let v = d[i];
        if (!v) continue;
        if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
        if (y < h - 1) {
          v = Math.min(v, d[i + w] + 1);
          if (x < w - 1) v = Math.min(v, d[i + w + 1] + D);
          if (x) v = Math.min(v, d[i + w - 1] + D);
        }
        d[i] = v;
      }
    return d;
  }
  /* The squeezes: ground too narrow for shoulders (0.5 m and a little) that a
     body side on (0.28 m) still passes, and that leads somewhere. The slack
     beside a wall and the points of sharp corners are not squeezes. */
  function necks(f, w, h, cell, R) {
    const B = R.roomy,
      T = R.thin,
      out = new Uint8Array(w * h);
    const far = chamfer(i => f[i] >= B, w, h, 40),
      seen = new Uint8Array(w * h),
      slack = (B - T) / cell + 0.6;
    const is = i => f[i] >= T && f[i] < B && far[i] > slack,
      N8 = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1],
      inn = i => i > w && i < w * h - w && i % w > 0 && i % w < w - 1;
    for (let s = w + 1; s < w * h - w - 1; s++) {
      if (seen[s] || !inn(s) || !is(s)) continue;
      const q = [s],
        all = new Set([s]);
      seen[s] = 1;
      for (let n = 0; n < q.length; n++)
        for (const d of N8) {
          const i = q[n] + d;
          if (inn(i) && !seen[i] && is(i)) {
            seen[i] = 1;
            q.push(i);
            all.add(i);
          }
        }
      let ring = q.slice();
      const core = q.length;
      for (let k = 0; k < Math.ceil(slack) + 1; k++) {
        const nx = [];
        for (const c of ring)
          for (const d of N8) {
            const i = c + d;
            if (inn(i) && f[i] >= T && f[i] < B && !all.has(i)) {
              all.add(i);
              nx.push(i);
            }
          }
        ring = nx;
      }
      const mouth = new Set();
      for (const c of all) for (const d of N8) if (f[c + d] >= B) mouth.add(c + d);
      let ways = 0;
      const left = new Set(mouth);
      while (left.size) {
        ways++;
        const st = [left.values().next().value];
        left.delete(st[0]);
        while (st.length) {
          const c = st.pop();
          for (let dy = -2; dy <= 2; dy++)
            for (let dx = -2; dx <= 2; dx++) {
              const i = c + dy * w + dx;
              if (left.has(i)) {
                left.delete(i);
                st.push(i);
              }
            }
        }
      }
      if (ways >= 2 || (ways === 1 && core * cell * cell > 0.25)) for (const c of all) out[c] = 1;
    }
    return out;
  }

  const h32 = (a, b, c) => {
    let h = (a * 374761393 + b * 668265263 + c * 2147483647 + 1013904223) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    h = Math.imul(h ^ (h >>> 16), 1911520717);
    return ((h ^ (h >>> 15)) >>> 0) / 4294967296;
  };
  function noise(x, y, s) {
    const i = Math.floor(x),
      j = Math.floor(y);
    let u = x - i,
      v = y - j;
    u = u * u * (3 - 2 * u);
    v = v * v * (3 - 2 * v);
    return (
      (h32(i, j, s) * (1 - u) + h32(i + 1, j, s) * u) * (1 - v) +
      (h32(i, j + 1, s) * (1 - u) + h32(i + 1, j + 1, s) * u) * v
    );
  }
  const pick = (set, t) => {
    let all = 0;
    for (const k in set) all += set[k];
    let x = t * all;
    for (const k in set) {
      x -= set[k];
      if (x < 0) return k;
    }
    return null;
  };
  const inBox = (L, x, y, m = 0) => {
    const b = LEVELS[L].box;
    return x >= b[0] - m && y >= b[1] - m && x <= b[2] + m && y <= b[3] + m;
  };

  /* Where a shaft goes from level n down to n+1: on its own lattice, the same
     place on both. Level 0's are where they always were. */
  function shaftAt(seed, n, i, j) {
    if (n < 0 || n >= LEVELS.length - 1) return null;
    if (n === END.level - 1) return lastWays(seed).find(s => s.i === i && s.j === j) || null;
    const s = seed * 7 + 50 + (n ? 1000 + n * 10 : 0);
    if (h32(i, j, s) >= LEVELS[n].down) return null;
    if (n === 1 && !MID_WAYS.includes(i + "," + j)) return null;
    const x = (i + 0.3 + 0.4 * h32(i, j, s + 1)) * SG,
      y = (j + 0.3 + 0.4 * h32(i, j, s + 2)) * SG;
    return inBox(n, x, y, -8) && inBox(n + 1, x, y, -25) ? { x, y, n, id: `w${n}:${i},${j}` } : null;
  }

  /* The crossings of a level that join up: its biggest piece, as keys. A shaft comes out at one of them, never in
     a pocket nobody can walk out of. */
  const mains = new Map();
  function main(seed, level, Q) {
    const key = seed + ":" + level + (Q.sheet ? "s" : "");
    if (mains.has(key)) return mains.get(key);
    const b = LEVELS[level].box,
      G = Q.G,
      at = new Map(),
      rock = (x, y) => Q.sheet && Q.sheet(x, y),
      K = (i, j) => i * 100003 + j,
      to = new Map(),
      join = (a, c) => {
        (to.get(a) || to.set(a, []).get(a)).push(c);
        (to.get(c) || to.set(c, []).get(c)).push(a);
      };
    for (let j = Math.floor(b[1] / G) - 1; j <= Math.ceil(b[3] / G); j++)
      for (let i = Math.floor(b[0] / G) - 1; i <= Math.ceil(b[2] / G); i++) {
        const a = Q.node(i, j);
        if (a.on && !rock(...Q.lies(a.x, a.y))) at.set(K(i, j), a);
      }
    // and not by a tunnel the surveyed sheet cuts through
    const cut = (a, c) => {
      if (!Q.sheet) return false;
      for (let t = 0.1; t < 1; t += 0.1) if (rock(...Q.lies(a.x + (c.x - a.x) * t, a.y + (c.y - a.y) * t))) return true;
      return false;
    };
    for (const [k, a] of at)
      for (const [n, di, dj] of [
        [0, 1, 0],
        [1, 0, 1],
        [2, 1, 1]
      ]) {
        const c = at.get(K(a.i + di, a.j + dj));
        const l = c && Q.link(a, c, n);
        if (l && l.half > 0.3 && !cut(a, c)) join(k, K(c.i, c.j));
      }
    let best = new Set();
    const seen = new Set();
    for (const s of at.keys()) {
      if (seen.has(s)) continue;
      const q = [s];
      seen.add(s);
      for (let n = 0; n < q.length; n++)
        for (const t of to.get(q[n]) || [])
          if (!seen.has(t)) {
            seen.add(t);
            q.push(t);
          }
      if (q.length > best.size) best = new Set(q);
    }
    mains.set(key, best);
    return best;
  }
  /* The ways down to the last floor: LAST of them, far from the end and from each other. */
  const lasts = new Map();
  function lastWays(seed) {
    if (lasts.has(seed)) return lasts.get(seed);
    const n = END.level - 1,
      s = seed * 7 + 50 + 1000 + n * 10,
      b = LEVELS[END.level].box,
      all = [],
      out = [];
    for (let j = Math.floor(b[1] / SG); j <= b[3] / SG; j++)
      for (let i = Math.floor(b[0] / SG); i <= b[2] / SG; i++) {
        const x = (i + 0.3 + 0.4 * h32(i, j, s + 1)) * SG,
          y = (j + 0.3 + 0.4 * h32(i, j, s + 2)) * SG;
        if (inBox(n, x, y, -12) && inBox(n + 1, x, y, -12))
          all.push({ x, y, n, i, j, id: `w${n}:${i},${j}`, far: len(x - END.x, y - END.y), t: h32(i, j, s + 5) });
      }
    const min = Math.max(...all.map(a => a.far)) * 0.62,
      c = all.filter(a => a.far > min).sort((p, q) => p.t - q.t);
    while (out.length < LAST && c.length) {
      let k = 0;
      if (out.length) {
        let bd = -1;
        c.forEach((a, m) => {
          const d = Math.min(...out.map(o => len(o.x - a.x, o.y - a.y)));
          if (d > bd) {
            bd = d;
            k = m;
          }
        });
      }
      out.push(...c.splice(k, 1));
    }
    lasts.set(seed, out);
    return out;
  }

  /* The quarry of one level. Crossings on a bent lattice, joined by tunnels
     that wander, pinch and stop, some opened out into rooms on pillars. */
  function quarry(seed, level) {
    const st = LEVELS[level],
      G = st.G,
      S = seed * 7 + level * 101,
      W = st.warp;
    /* How much of the floor's second place a spot is, 0 to 1, slowly from one to the other; and, for the bunkers,
       how far the ground is straightened there, since they were poured and not dug. */
    const mixed = st.mix
      ? (x, y) =>
          smooth(
            0.4,
            0.6,
            noise(x * 0.009, y * 0.009, S + 400) * 0.8 +
              noise(x * 0.024, y * 0.024, S + 401) * 0.2 +
              (st.share - 0.5) * 0.5
          )
      : () => 0;
    const square = st.mix === "war" ? mixed : () => 0,
      setAt = (x, y) => (mixed(x, y) > 0.5 ? st.mix : st.props);
    const PL = PLACES[st.name],
      nodes = new Map();
    const node0 = (i, j) => {
      const X = (i + 0.5) * G,
        Y = (j + 0.5) * G,
        sq = square(X, Y) > 0.5,
        x = sq ? X : (i + 0.15 + 0.7 * h32(i, j, S + 1)) * G,
        y = sq ? Y : (j + 0.15 + 0.7 * h32(i, j, S + 2)) * G,
        t = h32(i, j, S + 3),
        on = !st.bare && !st.streets && inBox(level, x, y);
      // what kind of place the crossing is in (see PLACES); in a shaped one it is only a mark for how the floor joins up
      const pc = PL && on ? district(X, Y) : null,
        place = pc ? pc.place : "lattice",
        inside = pc && SHAPED[place] ? pc : null;
      return {
        i,
        j,
        x,
        y,
        on,
        sq,
        place,
        inside,
        room:
          on &&
          !inside &&
          place !== "raw" &&
          t < (place === "clumps" ? 0.5 : st.mix === "old" && mixed(X, Y) > 0.5 ? 0.34 : st.room)
            ? st.roomR[0] + st.roomR[1] * h32(i, j, S + 4)
            : 0,
        r: sq ? 0.85 : 0.8 + 0.7 * h32(i, j, S + 5)
      };
    };
    const node = (i, j) => {
      const key = i * 100003 + j;
      let o = nodes.get(key);
      if (!o) {
        o = node0(i, j);
        nodes.set(key, o);
        if (nodes.size > 40000) nodes.delete(nodes.keys().next().value);
      }
      return o;
    };
    const link = (a, b, k) => {
      if (!a.on || !b.on) return null;
      if (a.sq && b.sq && k === 2) return null;
      // inside a shaped place: a way nobody digs, since the place's own shape is the way
      // (only within one district: two places side by side are joined by a dug tunnel, since a sparse shape such as
      // the canyons does not reach its edge everywhere, and two of them met across solid rock)
      if (a.inside && b.inside && a.inside.I === b.inside.I && a.inside.J === b.inside.J)
        return k === 2 ? null : { a, b, half: 1, bend: 0, ghost: true };
      const t = h32(a.i * 2 + k, a.j, S + 6);
      if (t > st.link[k] * (a.place === "clumps" && b.place === "clumps" ? 0.7 : 1)) return null;
      const u = h32(a.i, a.j * 2 + k, S + 7);
      if (a.place === "raw" || b.place === "raw")
        return {
          a,
          b,
          half: u < 0.3 ? 0.3 : 0.42 + 0.14 * h32(a.i, a.j, S + 8 + k),
          bend: (h32(a.i, a.j, S + 12 + k) - 0.5) * 5
        };
      if (a.sq && b.sq) return { a, b, half: u < 0.25 ? 0.46 : 0.7, bend: 0 };
      return {
        a,
        b,
        half: u < 0.12 ? 0.28 : u < 0.3 ? 0.42 : 0.55 + 0.55 * h32(a.i, a.j, S + 8 + k),
        bend: (h32(a.i, a.j, S + 12 + k) - 0.5) * 5
      };
    };
    /* Which district a true spot is in (see DISTRICTS): the centre with the least d² − w², from a spot pushed
       about by noise. Kept for each 2 m square asked about, since litter, halls and the picture ask a lot. */
    const centres = new Map(),
      cache = new Map();
    const centre = (I, J) => {
      const key = I * 100003 + J;
      let c = centres.get(key);
      if (!c) {
        const x = (I + 0.1 + 0.8 * h32(I, J, S + 300)) * CG,
          y = (J + 0.1 + 0.8 * h32(I, J, S + 301)) * CG,
          set = setAt(x, y),
          kind = pick(KINDS[set], h32(I, J, S + 302)),
          D = DISTRICTS[kind];
        const place =
          kind === "bones" ? (PL ? "ossuary" : "lattice") : PL ? pick(PL[set], h32(I, J, S + 304)) : "lattice";
        c = {
          I,
          J,
          x,
          y,
          set,
          kind,
          D,
          place,
          ang: (h32(I, J, S + 305) * Math.PI) / 2,
          s1: h32(I, J, S + 306),
          s2: h32(I, J, S + 307),
          salt: S + 500 + I * 7 + J * 13,
          w:
            kind === "bones"
              ? 8 + 22 * h32(I, J, S + 303)
              : place === "wrong"
                ? 15 + 9 * h32(I, J, S + 303)
                : place === "galleries"
                  ? 10 + 80 * Math.pow(h32(I, J, S + 303), 3)
                  : PL
                    ? 10 + 75 * Math.pow(h32(I, J, S + 303), 3)
                    : 10 + 150 * Math.pow(h32(I, J, S + 303), 3)
        };
        centres.set(key, c);
        if (centres.size > 4000) centres.delete(centres.keys().next().value);
      }
      return c;
    };
    function district(x, y) {
      const ck = Math.floor(x / 2) * 100003 + Math.floor(y / 2);
      let got = cache.get(ck);
      if (got) return got;
      got = exact(Math.floor(x / 2) * 2 + 1, Math.floor(y / 2) * 2 + 1);
      cache.set(ck, got);
      if (cache.size > 60000) cache.delete(cache.keys().next().value);
      return got; // the square's middle, so the answer never depends on which spot in it was asked first
    }
    /* The same, asked of the spot itself rather than its 2 m square: for the edges of the shaped places, which are
       walls, and came out in 2 m stair steps. */
    function exact(x, y) {
      let got = null;
      const qx = x + (noise(x * 0.02, y * 0.02, S + 310) - 0.5) * 44 + (noise(x * 0.08, y * 0.08, S + 311) - 0.5) * 10,
        qy = y + (noise(x * 0.02, y * 0.02, S + 312) - 0.5) * 44 + (noise(x * 0.08, y * 0.08, S + 313) - 0.5) * 10;
      const I0 = Math.floor(qx / CG),
        J0 = Math.floor(qy / CG);
      let bd = 1e18;
      // a wrong place is a perfect circle cut out of whatever was there, not a district with a ragged edge like the rest
      let odd = null;
      for (let J = J0 - 3; J <= J0 + 3; J++)
        for (let I = I0 - 3; I <= I0 + 3; I++) {
          const c = centre(I, J);
          if (c.place === "wrong") {
            if (len(c.x - x, c.y - y) < c.w + 1.5) odd = c;
            continue;
          }
          const d = Math.pow(c.x - qx, 2) + Math.pow(c.y - qy, 2) - c.w * c.w;
          if (d < bd) {
            bd = d;
            got = c;
          }
        }
      if (odd) got = odd;
      return got;
    }
    /* The ground is bent before anything is dug in it; nothing is straight. */
    const warp = W
      ? (x, y) => {
          const U = W * (1 - square(x, y));
          return [
            x +
              ((noise(x * 0.055, y * 0.055, S + 24) - 0.5) * 13 +
                (noise(x * 0.17, y * 0.17, S + 20) - 0.5) * 3.4 +
                (noise(x * 0.8, y * 0.8, S + 21) - 0.5) * 0.7) *
                U,
            y +
              ((noise(x * 0.055, y * 0.055, S + 25) - 0.5) * 13 +
                (noise(x * 0.17, y * 0.17, S + 22) - 0.5) * 3.4 +
                (noise(x * 0.8, y * 0.8, S + 23) - 0.5) * 0.7) *
                U
          ];
        }
      : (x, y) => [x, y];
    // where a spot on the straight plan came to lie
    const lies = W
      ? (x, y) => {
          let a = x,
            b = y;
          for (let n = 0; n < 14; n++) {
            const w = warp(a, b);
            a += (x - w[0]) * 0.7;
            b += (y - w[1]) * 0.7;
          }
          return [a, b];
        }
      : (x, y) => [x, y];
    /* What stands at a crossing, if anything, and where it truly lies. Asked of
       the seed alone, so every piece of ground agrees about it. */
    /* The most open spot within a few metres of x, y in a shaped place, and how far it is from stone there. */
    function roomy(x, y) {
      let best = null;
      for (let r = 0; r <= 2.4; r += 0.8)
        for (let d = 0; d < (r ? 8 : 1); d++) {
          const px = x + Math.cos(d * 0.785) * r,
            py = y + Math.sin(d * 0.785) * r,
            c = district(px, py);
          if (!SHAPED[c.place]) continue;
          const f = -shapeAt(c, px, py);
          if (!best || f > best[2]) best = [px, py, f];
        }
      return best;
    }
    const things = new Map();
    function thing(i, j) {
      const key = i * 100003 + j;
      if (things.has(key)) return things.get(key);
      const a = node(i, j);
      let o = null;
      if (a.on) {
        const here = district(...lies(a.x, a.y)),
          set = SETS[setAt(...lies(a.x, a.y))],
          t = h32(i, j, S + 70),
          what =
            a.room || (a.inside && t < 0.35)
              ? t < 0.62
                ? pick(set.room, h32(i, j, S + 71))
                : null
              : t < st.small * ((here.D || {}).small ?? 1)
                ? pick(set.small, h32(i, j, S + 72))
                : null;
        if (what && PROPS[what]) {
          const P = PROPS[what];
          let c = lies(a.x, a.y),
            free = a.room || a.r;
          // in a shaped place it stands on the most open spot near the crossing, measured by the place's own shape
          if (a.inside) {
            const q = roomy(c[0], c[1]);
            if (!q) {
              things.set(key, null);
              return null;
            }
            c = [q[0], q[1]];
            free = q[2];
          }
          // a big hall has things of its own; a crossing inside one leaves it to them
          let inside = false;
          for (let J = Math.floor(c[1] / HG) - 1; J <= Math.floor(c[1] / HG) + 1; J++)
            for (let I = Math.floor(c[0] / HG) - 1; I <= Math.floor(c[0] / HG) + 1; I++) {
              const H = hall(I, J);
              if (H && H.edge(c[0] - H.x, c[1] - H.y) < 3) inside = true;
            }
          if (inside) {
            things.set(key, null);
            return null;
          }
          if (W && !a.inside) {
            free = 9;
            for (let d = 0; d < 16; d++) {
              const ca = Math.cos(d * 0.3927),
                sa = Math.sin(d * 0.3927);
              let s = 0;
              while (s < 9) {
                s += 0.12;
                const w = warp(c[0] + ca * s, c[1] + sa * s);
                if (len(w[0] - a.x, w[1] - a.y) > (a.room || a.r)) break;
              }
              free = Math.min(free, s);
            }
          }
          const ang = a.sq ? (Math.floor(h32(i, j, S + 73) * 4) * Math.PI) / 2 : h32(i, j, S + 73) * 6.2832;
          // anything that stands must leave a good way round it; a picture on the floor must fit on the floor
          const need = P.k ? P.R + 1.15 : P.d != null ? P.R * 0.8 : P.R * 0.6;
          // nor stand against the walls of the surveyed sheet, which the seed knows nothing about
          let clear = true;
          if (me.sheet)
            for (let d = 0; d < 16 && clear; d++)
              if (me.sheet(c[0] + Math.cos(d * 0.3927) * (need + 0.3), c[1] + Math.sin(d * 0.3927) * (need + 0.3)))
                clear = false;
          if (free >= need && clear) o = make1(what, c[0], c[1], ang, `${level}:${i},${j}`, h32(i, j, S + 74));
        }
      }
      things.set(key, o);
      if (things.size > 6000) things.delete(things.keys().next().value);
      return o;
    }
    /* Something lying at x, y (on the straight plan), as a prop: shared by halls and litter. */
    const make1 = (what, x, y, a, id, s1) => {
      const P = PROPS[what];
      return {
        what,
        x,
        y,
        a,
        k: P.k || 0,
        R: P.R,
        d: P.d === -1 ? Math.floor(s1 * 32) : P.d,
        light: P.light,
        search: P.search,
        id,
        level,
        s: s1
      };
    };
    /* ---- the big halls ----
       Somewhere in every few hundred metres the quarrymen took everything and
       left pillars (Ric, 2026-11-30: "massive open areas"): 25 to 60 m across, a
       ragged edge, pillars on a grid, heaps where the roof came down, and people's
       things all over the floor. Asked of the seed alone, like everything else. */
    const halls = new Map();
    function hall(I, J) {
      const key = I * 100003 + J;
      if (halls.has(key)) return halls.get(key);
      let o = null;
      const t = h32(I, J, S + 80);
      if (st.hall && t < st.hall) {
        const R0 = 12 + 18 * h32(I, J, S + 81),
          x = (I + 0.25 + 0.5 * h32(I, J, S + 82)) * HG,
          y = (J + 0.25 + 0.5 * h32(I, J, S + 83)) * HG,
          sqr = square(x, y) > 0.5,
          wide = sqr ? 0.55 + 0.45 * h32(I, J, S + 84) : 1;
        const edge = sqr
          ? (X, Y) => Math.max(Math.abs(X) - R0, Math.abs(Y) - R0 * wide)
          : (X, Y) => {
              const d = len(X, Y) || 1e-6,
                c = X / d,
                s2 = Y / d;
              return (
                d -
                R0 *
                  (0.74 +
                    0.42 * noise(c * 1.6 + I * 5.1 + 9, s2 * 1.6 + J * 3.7 + 9, S + 85) +
                    0.1 * noise(c * 5 + 3, s2 * 5 + 3, S + 86))
              );
            };
        let ok =
          !BUILT[district(x, y).place] &&
          inBox(level, x - R0 - 6, y - R0 - 6) &&
          inBox(level, x + R0 + 6, y + R0 + 6) &&
          !(level === END.level && len(x - END.x, y - END.y) < R0 + 25);
        if (ok && me.sheet)
          for (let d = 0; d < 24 && ok; d++)
            if (me.sheet(x + Math.cos(d * 0.2618) * (R0 * 1.25 + 4), y + Math.sin(d * 0.2618) * (R0 * 1.25 + 4)))
              ok = false;
        if (ok) {
          const at = district(x, y),
            Dh = at.D,
            set = Dh && Dh.hall ? Dh.hall : SETS[setAt(x, y)].hall,
            walls = WALLS[setAt(x, y)],
            spots = [];
          // things are left in groups, the way people leave them (a camp in a corner, crates stacked by a wall), not
          // sprinkled evenly: evenly, a 5 m light found one thing at a time on an empty floor. A few lie on their own
          const groups = [];
          for (let g = 0; g < 2 + Math.floor(R0 / 7); g++) {
            const a = h32(I * 3 + g, J, S + 110) * 6.2832,
              r = Math.sqrt(h32(I, J * 3 + g, S + 111)) * R0 * 0.7;
            groups.push([Math.cos(a) * r, Math.sin(a) * r]);
          }
          for (let n = 0, tries = 0; tries < 220 && spots.length < 8 + (R0 * R0) / 16; tries++) {
            const lone = h32(tries, I - J, S + 112) < 0.2,
              gc = groups[Math.floor(h32(I + tries, J, S + 113) * groups.length)],
              a = h32(I * 7 + tries, J, S + 87) * 6.2832,
              r = lone
                ? Math.sqrt(h32(I, J * 7 + tries, S + 88)) * R0 * 0.85
                : Math.sqrt(h32(I, J * 7 + tries, S + 88)) * 4.5,
              X = (lone ? 0 : gc[0]) + Math.cos(a) * r,
              Y = (lone ? 0 : gc[1]) + Math.sin(a) * r,
              what = pick(set, h32(I + tries, J - tries, S + 89)),
              P = PROPS[what];
            const need = P.k ? P.R + 1.3 : P.R + 0.3;
            if (edge(X, Y) > -need - 0.4) continue;
            if (spots.some(q => len(q.X - X, q.Y - Y) < q.R + P.R + (P.k || PROPS[q.o.what].k ? 1.4 : 0.25))) continue;
            spots.push({
              X,
              Y,
              R: P.R,
              o: make1(
                what,
                x + X,
                y + Y,
                sqr ? (Math.floor(h32(tries, I, S + 90) * 4) * Math.PI) / 2 : h32(tries, J, S + 90) * 6.2832,
                `${level}:h${I},${J}:${n++}`,
                h32(I, tries, S + 91)
              )
            });
          }
          // pillars on a grid, kept off whatever stands on the floor, and heaps of fallen roof
          const P = walls === "old" ? 3.4 : sqr ? 5.2 : 4.4,
            pillars = new Map(),
            heaps = [];
          for (let k = 0; k < (sqr || st.walls === "bone" ? 0 : Math.floor(h32(I, J, S + 92) * 4)); k++) {
            const a = h32(k, I, S + 93) * 6.2832,
              r = Math.sqrt(h32(k, J, S + 94)) * R0 * 0.7,
              hx = Math.cos(a) * r,
              hy = Math.sin(a) * r,
              hr = 1.1 + 1.7 * h32(k, I + J, S + 95);
            if (spots.every(q => len(q.X - hx, q.Y - hy) > q.R + hr + 1.2) && edge(hx, hy) < -hr - 1)
              heaps.push({ X: hx, Y: hy, r: hr });
          }
          for (let j = -Math.ceil(R0 / P); j <= Math.ceil(R0 / P); j++)
            for (let i = -Math.ceil(R0 / P); i <= Math.ceil(R0 / P); i++) {
              const X = i * P,
                Y = j * P;
              if (edge(X, Y) > -1.6 || h32(I * 61 + i, J * 67 + j, S + 96) > (st.walls === "bone" ? 0.3 : 0.55))
                continue;
              const r = sqr ? 0.45 : 0.42 + 0.4 * h32(i, j, S + 97);
              if (
                spots.some(q => len(q.X - X, q.Y - Y) < q.R + r + 1.3) ||
                heaps.some(q => len(q.X - X, q.Y - Y) < q.r + r + 1)
              )
                continue;
              pillars.set(i * 1000 + j, r);
            }
          o = { I, J, x, y, R: R0, edge, walls, sqr, P, pillars, heaps, things: spots.map(q => q.o) };
        }
      }
      halls.set(key, o);
      if (halls.size > 400) halls.delete(halls.keys().next().value);
      return o;
    }
    /* The hall's own shape, in metres from its middle: negative inside. */
    function hallAt(H, X, Y) {
      let v = H.edge(X, Y);
      const i = Math.round(X / H.P),
        j = Math.round(Y / H.P),
        r = H.pillars.get(i * 1000 + j);
      if (r)
        v = Math.max(
          v,
          H.sqr ? r - Math.max(Math.abs(X - i * H.P), Math.abs(Y - j * H.P)) : r - len(X - i * H.P, Y - j * H.P)
        );
      for (const q of H.heaps) v = Math.max(v, q.r - len(X - q.X, Y - q.Y));
      return v;
    }
    /* ---- what lies along the tunnels ----  cans, paper, stones, bones, now and then somebody */
    const dropped = new Map();
    /* Something to search every two or three minutes' walk (Ric, 2026-12-01, step 2 of the build order: one every 2-3
       minutes, "One every 2-3 min"). Each floor's tunnels weigh what can be searched by its `find`, measured so that
       spots with something to search (things within 15 m counted once) come about 210 m apart over the floor's tunnel
       length: 12 minutes a kilometre makes that 2.5 minutes. The halls are left as they are. */
    const tilted = new Map(),
      tilt = set => {
        if (!st.find || st.find === 1) return set;
        let c = tilted.get(set);
        if (!c) {
          c = {};
          for (const k in set) c[k] = set[k] * (PROPS[k].search ? st.find : 1);
          tilted.set(set, c);
        }
        return c;
      };
    function litter(i, j) {
      const key = i * 100003 + j;
      if (dropped.has(key)) return dropped.get(key);
      const o = [],
        a = node(i, j);
      if (a.on && st.litter)
        for (const [k, b] of [
          [0, node(i + 1, j)],
          [1, node(i, j + 1)],
          [2, node(i + 1, j + 1)]
        ]) {
          const l = link(a, b, k);
          if (!l) continue;
          const dx = b.x - a.x,
            dy = b.y - a.y,
            L = len(dx, dy) || 1;
          for (let q = 0; q < 8; q++) {
            const t = 0.15 + 0.7 * h32(i * 8 + q, j * 3 + k, S + 101),
              mid = lies(a.x + dx * t, a.y + dy * t),
              D = district(mid[0], mid[1]).D;
            if (h32(i * 8 + q, j * 3 + k, S + 100) >= Math.min(0.95, st.litter * 0.5 * (D ? D.n : 1))) continue;
            const side = (h32(i * 8 + q, j * 3 + k, S + 102) - 0.5) * Math.max(0, l.half - 0.25) * 1.5,
              off = l.bend * Math.sin(t * Math.PI) + side;
            let what = pick(tilt(D ? D.litter : SETS[setAt(...mid)].litter), h32(i * 8 + q, j * 3 + k, S + 103));
            let c = lies(
              a.x + dx * t - (dy / L) * (l.bend * Math.sin(t * Math.PI) + (PROPS[what].search ? 0 : side)),
              a.y + dy * t + (dx / L) * (l.bend * Math.sin(t * Math.PI) + (PROPS[what].search ? 0 : side))
            );
            // nobody lies in a squeeze to be searched: there is no room to kneel by them
            if (PROPS[what].search && l.half < 0.5) what = "bones";
            // a mattress or a heap of rubbish does not fit in a narrow tunnel; something small lies there instead
            if (PROPS[what].d == null && !ALONG[what] && PROPS[what].R > Math.max(0.45, l.half * 1.25))
              what = st.props === "wrong" ? "shoes" : "rags";
            if (me.sheet && me.sheet(c[0], c[1])) continue;
            // along a way nobody dug, it lies in the open of the place's own shape, or not at all
            if (l.ghost) {
              const r = roomy(c[0], c[1]);
              if (
                !r ||
                r[2] < PROPS[what].R * 0.6 + 0.15 ||
                district(r[0], r[1]).kind !== district(mid[0], mid[1]).kind
              )
                continue;
              c = [r[0], r[1]];
            } // and still in the district it was chosen for
            o.push(
              make1(
                what,
                c[0],
                c[1],
                h32(i * 8 + q, j * 3 + k, S + 104) * 6.2832,
                `${level}:l${i},${j},${k},${q}`,
                h32(i * 8 + q, j * 3 + k, S + 105)
              )
            );
          }
        }
      dropped.set(key, o);
      if (dropped.size > 6000) dropped.delete(dropped.keys().next().value);
      return o;
    }
    /* Heaps of bones choking a tunnel, with a gap along the floor to crawl through (Ric, 2026-11-30: "crawling
       should be used for areas that have bones piles up that you can crawl through to get to a different area").
       Mostly in the bone pockets, now and then elsewhere below the top. Each lies across a stretch of one tunnel,
       a capsule from `a` to `b` as wide as the tunnel and a little more; nobody walks through it, anybody crawls. */
    const heaped = new Map();
    function heaps(i, j) {
      const key = i * 100003 + j;
      if (heaped.has(key)) return withCrown(heaped.get(key), i, j);
      const o = [],
        a = node(i, j);
      if (a.on && !a.sq)
        for (const [k, b] of [
          [0, node(i + 1, j)],
          [1, node(i, j + 1)],
          [2, node(i + 1, j + 1)]
        ]) {
          const l = link(a, b, k);
          if (!l || l.half < 0.42 || l.ghost) continue;
          const dx = b.x - a.x,
            dy = b.y - a.y,
            L = len(dx, dy) || 1;
          if (L < 6) continue; // not in a squeeze: nobody can crawl side on
          const pt = t =>
            lies(
              a.x + dx * t - (dy / L) * l.bend * Math.sin(t * Math.PI),
              a.y + dy * t + (dx / L) * l.bend * Math.sin(t * Math.PI)
            );
          const mid = pt(0.5),
            D = district(mid[0], mid[1]),
            chance =
              D.kind === "bones"
                ? 0.4
                : a.place === "raw" || b.place === "raw"
                  ? 0.1
                  : level > 0 && D.kind === "remote"
                    ? 0.03
                    : 0;
          if (h32(i * 3 + k, j, S + 120) >= chance || (me.sheet && me.sheet(mid[0], mid[1]))) continue;
          const run = (1.4 + 1.6 * h32(i * 3 + k, j, S + 121)) / L / 2,
            t0 = 0.5 - run,
            t1 = 0.5 + run,
            A = pt(t0),
            B = pt(t1);
          o.push({
            x0: A[0],
            y0: A[1],
            x1: B[0],
            y1: B[1],
            r: l.half + SLACK + 0.35,
            s: h32(i * 3 + k, j, S + 122),
            id: `${level}:h${i},${j},${k}`
          });
          if (buries(o[o.length - 1], i, j)) o.pop();
        }
      heaped.set(key, o);
      if (heaped.size > 6000) heaped.delete(heaped.keys().next().value);
      return withCrown(o, i, j);
    }
    /* The heap the gravediggers left across the way out of their chest room (`crownPlaces`), in the lattice square its
       middle is in, while its gate is open: shut, it is in the rock and is neither crawled under nor drawn. */
    function withCrown(o, i, j) {
      if (!features().some(f => f.heaps)) return o;
      const add = [];
      for (const f of features())
        if (f.heaps && !(f.gate && me.shut && me.shut.has(f.gate)))
          for (const h of f.heaps)
            if (Math.floor((h.x0 + h.x1) / 2 / G) === i && Math.floor((h.y0 + h.y1) / 2 / G) === j) add.push(h);
      return add.length ? o.concat(add) : o;
    }
    /* A heap does not lie on anything there is to search: nobody could ever reach it. */
    const under = (h, x, y) => {
      const dx = h.x1 - h.x0,
        dy = h.y1 - h.y0,
        t = Math.max(0, Math.min(1, ((x - h.x0) * dx + (y - h.y0) * dy) / (dx * dx + dy * dy || 1)));
      return len(x - h.x0 - dx * t, y - h.y0 - dy * t) < h.r;
    };
    function buries(h, i, j) {
      const on = t => t && t.search && under(h, t.x, t.y);
      for (let b = j - 2; b <= j + 2; b++)
        for (let a = i - 2; a <= i + 2; a++) if (on(thing(a, b)) || litter(a, b).some(on)) return true;
      const x = (h.x0 + h.x1) / 2,
        y = (h.y0 + h.y1) / 2;
      for (let J = Math.floor((y - 70) / HG); J <= Math.floor((y + 70) / HG); J++)
        for (let I = Math.floor((x - 70) / HG); I <= Math.floor((x + 70) / HG); I++) {
          const H = hall(I, J);
          if (H && H.things.some(on)) return true;
        }
      return false;
    }
    /* Is this spot under a heap? */
    function low(x, y) {
      const i0 = Math.floor(x / G),
        j0 = Math.floor(y / G);
      for (let j = j0 - 2; j <= j0 + 1; j++)
        for (let i = i0 - 2; i <= i0 + 1; i++) for (const h of heaps(i, j)) if (under(h, x, y)) return h;
      return null;
    }
    /* ---- what is laid out by line rather than by lattice ----
       The inspectors' passages on the second floor, and the whole of the fourth (Ric, 2026-12-02: "4 should take
       insperation from the 1st"). Floor 1, the real sheet, is long straight galleries that meet the way streets do,
       tight clumps of rooms and pillars off them, and big stretches of solid rock between. So the fourth floor is
       grown that way: streets, each starting on one already there and running straight until it meets another or the
       edge, none alongside another, none starting where the rock is solid (`rock`, by noise); then clumps of pillars
       across the streets, rooms off them through doorways, and two chapels. Each piece is a shape (`sdf`, positive in
       stone) and what stands and lies in it. Asked of the seed alone, once. Every number chosen. */
    let feats = null;
    function features(x0, y0, x1, y1) {
      if (!feats) {
        feats = plot();
        feats.push(...crownPlaces(level, feats));
      }
      return x0 == null ? feats : feats.filter(f => f.b[0] < x1 && f.b[2] > x0 && f.b[1] < y1 && f.b[3] > y0);
    }
    function plot() {
      const out = [],
        P = st.streets || st.ways;
      if (!P) return out;
      const b = st.box,
        m = P.margin,
        R = (k, q) => h32(k, q, S + 700),
        segs = [];
      const inside = (x, y, e = m) => x > b[0] + e && x < b[2] - e && y > b[1] + e && y < b[3] - e;
      const add = (x, y, a, L, half, from) => {
        const c = Math.cos(a),
          s = Math.sin(a);
        let t = 1;
        for (let k = 1; k <= 60; k++)
          if (!inside(x + (c * L * k) / 60, y + (s * L * k) / 60)) {
            t = (k - 1) / 60;
            break;
          }
        let X = x + c * L * t,
          Y = y + s * L * t,
          end = null;
        // it stops where it meets a street, a little way into it
        for (const q of segs) {
          if (q === from) continue;
          const r = segX(x + c * 2, y + s * 2, X, Y, q.x0, q.y0, q.x1, q.y1);
          if (r == null) continue;
          X = x + c * 2 + (X - x - c * 2) * r + c * 0.5;
          Y = y + s * 2 + (Y - y - s * 2) * r + s * 0.5;
          end = q;
        }
        const L2 = len(X - x, Y - y);
        if (L2 < P.min) return null;
        for (let k = 1; k < 4; k++) {
          const px = x + ((X - x) * k) / 4,
            py = y + ((Y - y) * k) / 4;
          for (const q of segs) if (q !== from && q !== end && segD(px, py, q) < P.gap) return null;
        }
        const o = { x0: x, y0: y, x1: X, y1: Y, a, half, L: L2 };
        segs.push(o);
        return o;
      };
      const s0 = P.start || [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2],
        a0 = R(1, 1) * Math.PI,
        first = add(s0[0], s0[1], a0, 2000, P.main, null);
      add(s0[0], s0[1], a0 + Math.PI, 2000, P.main, first);
      let total = segs.reduce((a, q) => a + q.L, 0);
      for (let k = 0; k < 6000 && total < P.target; k++) {
        let r = R(k, 2) * total,
          f = segs[segs.length - 1];
        for (const q of segs) {
          r -= q.L;
          if (r < 0) {
            f = q;
            break;
          }
        }
        const t = 0.06 + 0.88 * R(k, 3),
          px = f.x0 + (f.x1 - f.x0) * t,
          py = f.y0 + (f.y1 - f.y0) * t;
        if (P.rock && noise(px * 0.011, py * 0.011, S + 710) < P.rock) continue;
        const turn = (R(k, 4) < 0.5 ? 1 : -1) * (Math.PI / 2 + (R(k, 5) - 0.5) * P.skew),
          L = P.len[0] + (P.len[1] - P.len[0]) * Math.pow(R(k, 6), 1.5);
        const o = add(
          px,
          py,
          f.a + turn,
          L,
          segs.length < P.mains ? P.main : P.half[0] + (P.half[1] - P.half[0]) * R(k, 7),
          f
        );
        if (o) total += o.L;
      }
      /* A street of the fourth floor: walls as uneven as the sheet's; and the first, like the long one down the sheet's
         west side, is two galleries side by side with a wall between, opened through every 12 m. */
      function street(q, n) {
        const dx = (q.x1 - q.x0) / q.L,
          dy = (q.y1 - q.y0) / q.L,
          wob = (x, y) =>
            (noise(x * 0.55, y * 0.55, S + 730) - 0.5) * 0.45 + (noise(x * 2, y * 2, S + 731) - 0.5) * 0.12;
        if (n) return (x, y) => segD(x, y, q) - q.half + wob(x, y);
        return (x, y) => {
          const X = x - q.x0,
            Y = y - q.y0,
            a = X * dx + Y * dy,
            e = X * -dy + Y * dx,
            t = Math.max(0, Math.min(q.L, a)),
            o = len(a - t, 0);
          const g = Math.min(len(o, e - 1.3), len(o, e + 1.3)) - 0.6,
            c = Math.max(Math.abs(a - Math.round(a / 12) * 12) - 0.55, Math.abs(e) - 1.3, o);
          return Math.min(g, c) + wob(x, y);
        };
      }
      segs.forEach((q, n) =>
        out.push({
          kind: "way",
          n,
          ...q,
          x: (q.x0 + q.x1) / 2,
          y: (q.y0 + q.y1) / 2,
          r: 0,
          metres: q.L,
          things: [],
          b: [
            Math.min(q.x0, q.x1) - q.half - 1,
            Math.min(q.y0, q.y1) - q.half - 1,
            Math.max(q.x0, q.x1) + q.half + 1,
            Math.max(q.y0, q.y1) + q.half + 1
          ],
          sdf: st.streets ? street(q, n) : (x, y) => segD(x, y, q) - q.half
        })
      );
      if (st.streets) {
        // a place beside a street, clear of every other street and piece
        const spot = (k, rad, off, tries, loose) => {
          for (let n = 0; n < tries; n++) {
            const z = k * 131 + n;
            let r = R(z, 20) * total,
              f = segs[0];
            for (const q of segs) {
              r -= q.L;
              if (r < 0) {
                f = q;
                break;
              }
            }
            const t = 0.15 + 0.7 * R(z, 21),
              px = f.x0 + (f.x1 - f.x0) * t,
              py = f.y0 + (f.y1 - f.y0) * t,
              side = R(z, 22) < 0.5 ? 1 : -1,
              nx = -Math.sin(f.a) * side,
              ny = Math.cos(f.a) * side,
              o2 = off(f),
              cx = px + nx * o2,
              cy = py + ny * o2;
            if (!inside(cx, cy, rad + 3)) continue;
            // workings may run into other streets and into each other, as on the sheet; nothing else may
            if (loose) {
              if (out.some(g => g.r && g.kind !== "working" && len(g.x - cx, g.y - cy) < g.r + rad + 3)) continue;
            } else if (
              segs.some(q => q !== f && segD(cx, cy, q) < rad + 3) ||
              out.some(g => g.r && len(g.x - cx, g.y - cy) < g.r + rad + 3)
            )
              continue;
            if (level === END.level && len(cx - END.x, cy - END.y) < rad + END.r + 8) continue;
            return { f, px, py, cx, cy, nx, ny, a: f.a };
          }
          return null;
        };
        const local = (o, x, y) => {
          const X = x - o.cx,
            Y = y - o.cy;
          return [X * Math.cos(o.a) + Y * Math.sin(o.a), X * o.nx + Y * o.ny];
        };
        const at = (o, u, v) => [o.cx + Math.cos(o.a) * u + o.nx * v, o.cy + Math.sin(o.a) * u + o.ny * v];
        const door = (o, half) => (x, y) => segD(x, y, { x0: o.px, y0: o.py, x1: o.cx, y1: o.cy }) - half;
        const scatter = (f, set, count, rad, z) => {
          for (let n = 0, tries = 0; tries < 90 && f.things.length < count; tries++) {
            const q = z * 7 + tries,
              a = R(q, 40) * 6.2832,
              r = Math.sqrt(R(q, 41)) * rad,
              x = f.x + Math.cos(a) * r,
              y = f.y + Math.sin(a) * r,
              what = pick(tilt(set), R(q, 42)),
              Pq = PROPS[what],
              need = Pq.k ? Pq.R + 1.15 : Pq.R * 0.6 + 0.1;
            if (
              -f.sdf(x, y) < need ||
              f.things.some(t => len(t.x - x, t.y - y) < t.R + Pq.R + (Pq.k || t.k ? 1.4 : 0.25))
            )
              continue;
            f.things.push(make1(what, x, y, R(q, 43) * 6.2832, `${level}:f${z}:${n++}`, R(q, 44)));
          }
        };
        /* Two chapels: a nave 24 by 14 m on two rows of pillars, an apse at the far end, pews down both sides of the
           aisle, a figure in the apse, and a door from the street. The Choir has one, the priest the other. */
        for (let k = 0; k < P.chapels; k++) {
          const hw = 12,
            hd = 7,
            o = spot(1000 + k, 20, f => f.half + 2 + hd, 800);
          if (!o) continue;
          const dr = door(o, 0.8);
          const sdf = (x, y) => {
            const [u, v] = local(o, x, y);
            let open = Math.min(Math.max(Math.abs(u) - hw, Math.abs(v) - hd), len(u - hw, v) - hd);
            if (Math.abs(u) < hw - 1) {
              const pu = Math.round(u / 4) * 4;
              open = Math.max(open, 0.5 - Math.min(len(u - pu, v - 4.5), len(u - pu, v + 4.5)));
            }
            return Math.min(open, dr(x, y));
          };
          const f = {
            kind: "chapel",
            n: k,
            x: o.cx,
            y: o.cy,
            r: 20,
            a: o.a,
            b: [o.cx - 21, o.cy - 21, o.cx + 21, o.cy + 21],
            sdf,
            metres: 4 * hw + 20,
            things: []
          };
          let n = 0;
          const put = (what, u, v, a) => {
            const p = at(o, u, v);
            f.things.push(make1(what, p[0], p[1], a, `${level}:c${k}:${n++}`, h32(k, n, S + 721)));
          };
          for (let u = -9; u < 8; u += 2.2)
            for (const v of [-2.5, 2.5]) if (!(v < 0 && Math.abs(u) < 1.3)) put("bench", u, v, Math.atan2(o.ny, o.nx));
          for (const [what, u, v] of [
            ["angel", hw + 3.5, 0],
            ["candles", hw + 1, -2.5],
            ["candles", hw + 1, 2.5],
            ["candles", -hw + 1, -5.6],
            ["candles", -hw + 1, 5.6],
            ["chest", hw + 2.5, 3.8],
            ["skulls", -10, 0]
          ])
            put(what, u, v, o.a + Math.PI);
          out.push(f);
        }
        /* Workings: where the stone was taken out wide and left standing on pillars of whatever size and shape the
           rock allowed, ragged at the edge, often running into each other and over a street. The sheet is mostly
           these, strung along its galleries. */
        for (let k = 0; k < P.workings; k++) {
          const Rr = 8 + 10 * Math.pow(R(k, 30), 1.3),
            el = 1 + 0.9 * R(k, 34),
            o = spot(2000 + k, Rr * 1.2 * el, f => f.half + Rr * (0.3 + 0.4 * R(k, 33)), 400, true);
          if (!o) continue;
          const Pp = 5 + 2 * R(k, 31),
            sal = S + 740 + k;
          const sdf = (x, y) => {
            const [u, v] = local(o, x, y),
              d = len(u / el, v) || 1e-6;
            let e =
              d -
              Rr *
                (0.62 +
                  0.55 * noise((u / el / d) * 1.3 + k * 5, (v / d) * 1.3 + 9, sal) +
                  0.2 * noise((u / el / d) * 4 + 3, (v / d) * 4 + k, sal + 1));
            e += (noise(x * 0.5, y * 0.5, sal + 2) - 0.5) * 0.5;
            const i0 = Math.round(u / Pp),
              j0 = Math.round(v / Pp);
            for (let j = j0 - 1; j <= j0 + 1; j++)
              for (let i = i0 - 1; i <= i0 + 1; i++) {
                if (h32(i, j, sal) < 0.3) continue;
                const px = i * Pp + (h32(i, j, sal + 3) - 0.5) * 2.2,
                  py = j * Pp + (h32(i, j, sal + 4) - 0.5) * 2.2,
                  rr = 0.7 + 1.5 * Math.pow(h32(i, j, sal + 5), 2),
                  dd = len(u - px, v - py) || 1e-6;
                e = Math.max(
                  e,
                  rr * (1 + 0.45 * (noise(((u - px) / dd) * 1.2 + i, ((v - py) / dd) * 1.2 + j, sal + 6) - 0.5)) - dd
                );
              }
            return e;
          };
          const f = {
            kind: "working",
            n: k,
            x: o.cx,
            y: o.cy,
            r: Rr * 1.2 * el,
            b: [o.cx - Rr * 1.3 * el, o.cy - Rr * 1.3 * el, o.cx + Rr * 1.3 * el, o.cy + Rr * 1.3 * el],
            sdf,
            metres: ((Math.PI * Rr * Rr * 2) / Pp) * 0.6,
            things: []
          };
          const D = district(o.cx, o.cy).D;
          scatter(f, D && D.hall ? D.hall : SETS[st.props].hall, 3 + (Rr * Rr) / 45, Rr * 0.8, 2000 + k);
          out.push(f);
        }
        /* Rooms off the streets, each through its own doorway. */
        for (let k = 0; k < P.rooms; k++) {
          const hw = 1.5 + 1.7 * R(k, 50),
            hd = 1.4 + 1.2 * R(k, 51),
            rad = len(hw, hd),
            o = spot(3000 + k, rad, f => f.half + 1 + hd, 300);
          if (!o) continue;
          const dr = door(o, 0.6);
          const sdf = (x, y) => {
            const [u, v] = local(o, x, y);
            return Math.min(Math.max(Math.abs(u) - hw, Math.abs(v) - hd), dr(x, y));
          };
          const f = {
            kind: "room",
            n: k,
            x: o.cx,
            y: o.cy,
            r: rad,
            b: [o.cx - rad - 1, o.cy - rad - 1, o.cx + rad + 1, o.cy + rad + 1],
            sdf,
            metres: 2 * hw + 1,
            things: []
          };
          scatter(f, SETS[st.props].room, 1 + (R(k, 52) < 0.4), Math.min(hw, hd), 3000 + k);
          out.push(f);
        }
      }
      // what lies along a street, as along a tunnel of the lattice
      for (const f of out)
        if (f.kind === "way" && st.litter) {
          const n0 = Math.floor(f.L / 6);
          for (let q = 0; q < n0; q++) {
            const z = f.n * 997 + q,
              t = (q + 0.2 + 0.6 * R(z, 60)) / n0,
              x = f.x0 + (f.x1 - f.x0) * t,
              y = f.y0 + (f.y1 - f.y0) * t,
              D = district(x, y).D;
            if (R(z, 61) >= Math.min(0.95, (st.litter * 0.5 * (D ? D.n : 1) * 48) / G)) continue;
            let what = pick(tilt(D ? D.litter : SETS[setAt(x, y)].litter), R(z, 62));
            if (PROPS[what].d == null && !ALONG[what] && PROPS[what].R > Math.max(0.45, f.half * 1.25))
              what = st.props === "wrong" ? "shoes" : "rags";
            const side = PROPS[what].search ? 0 : (R(z, 63) - 0.5) * (f.half - 0.25) * 1.5,
              px = x - Math.sin(f.a) * side,
              py = y + Math.cos(f.a) * side;
            f.things.push(make1(what, px, py, R(z, 64) * 6.2832, `${level}:w${f.n},${q}`, R(z, 65)));
          }
        }
      return out;
    }
    /* The King's Crown's places (KINGS-CROWN.md, built 2026-12-03). Ric: "Do. All 4 stages please". The ground is one
       map in every game (GROUND), so each place is written down here where it is. Floor 1 is the surveyed sheet and
       nothing is dug on it: the fire bowl and the plaque only stand against the real bone wall at 234, 178.3 (a
       straight run of it, picked off the sheet 2026-12-03). On floor 2 they hang off the inspectors' passage named
       Rue d'Enfer (way 8): the hidden way and the gravediggers' cellar behind its plaque. The crypt is on floor 3 since
       2026-12-04, behind a wall of skulls (`CROWN.tomb`, below). Each is cut out of rock of its own (`zone`: inside it, nothing of the lattice is
       left but the place itself), so the hidden way is not found from the other side. The hidden way and the cellar
       are one piece behind a gate (`gate`): shut, it is rock; opened (core.js through crown.js), the pieces of ground
       it touches are dug again. Every number chosen. */
    function crownPlaces(L, out) {
      const o = [];
      const make = (what, x, y, a, id, extra) => ({
        ...make1(what, x, y, a, `${L}:crown:${id}`, 0.5),
        sheet: true,
        ...extra
      });
      // local ground: u out from the passage's wall, v along it
      const W = (o2, u, v) => [o2.x + o2.nx * u + o2.dx * v, o2.y + o2.ny * u + o2.dy * v],
        UV = (o2, x, y) => {
          const X = x - o2.x,
            Y = y - o2.y;
          return [X * o2.nx + Y * o2.ny, X * o2.dx + Y * o2.dy];
        };
      const cap = (u, v, a, b, c, d, h) => {
        const ex = c - a,
          ey = d - b,
          t = Math.max(0, Math.min(1, ((u - a) * ex + (v - b) * ey) / (ex * ex + ey * ey)));
        return len(u - a - ex * t, v - b - ey * t) - h;
      };
      const boxd = (u, v, cu, cv, hu, hv) => sq(u - cu, v - cv, hu, hv, 0.15);
      const bb = (o2, u0, v0, u1, v1) => {
        const p = [W(o2, u0, v0), W(o2, u1, v0), W(o2, u0, v1), W(o2, u1, v1)];
        return [
          Math.min(...p.map(q => q[0])) - 1,
          Math.min(...p.map(q => q[1])) - 1,
          Math.max(...p.map(q => q[0])) + 1,
          Math.max(...p.map(q => q[1])) + 1
        ];
      };
      const wob = (x, y) => (noise(x * 0.7, y * 0.7, S + 760) - 0.5) * 0.18;
      if (L === 0) {
        /* Two torches on the wall, one either side of where "E: look at the wall" is asked (Ric, 2026-12-04: the bowl stood
           in the middle of the floor, so the wall did not seem to be under its light; "Two torches either side"). */
        const t = [
          make("torch", 232.7, 179.0, Math.PI / 2, "torch-w"),
          make("torch", 235.3, 179.0, Math.PI / 2, "torch-e"),
          make("plaque", 234, 178.5, Math.PI / 2, "innocents", {
            text: ["BONES FROM THE CEMETERY OF THE INNOCENTS", "LAID HERE IN 1786"]
          })
        ];
        o.push({ kind: "crown", n: 0, x: 234, y: 179, r: 4, b: [228, 175, 240, 183], metres: 0, things: t });
      }
      if (L === 1) {
        const ways = out.filter(f => f.kind === "way"),
          at = (f, s, side) => {
            const dx = (f.x1 - f.x0) / f.L,
              dy = (f.y1 - f.y0) / f.L;
            return { f, x: f.x0 + dx * s, y: f.y0 + dy * s, dx, dy, nx: -dy * side, ny: dx * side };
          };
        // the Rue d'Enfer plaque, and behind the wall beside it the gravediggers' own way and their cellar
        const e = ways[CROWN.enfer.way];
        if (e) {
          const A = at(e, CROWN.enfer.s, 1),
            h = e.half;
          const pl = W(A, h - 0.04, -1.6);
          o.push({
            kind: "crown",
            n: 1,
            x: pl[0],
            y: pl[1],
            r: 1,
            b: [pl[0] - 1, pl[1] - 1, pl[0] + 1, pl[1] + 1],
            metres: 0,
            things: [make("plaque", pl[0], pl[1], Math.atan2(-A.ny, -A.nx), "enfer", { text: ["RUE D'ENFER"] })]
          });
          const heaps = [
              [24.8, 2.0],
              [27.6, 2.0],
              [24.8, 6.0],
              [27.6, 6.0],
              [28.7, 3.1]
            ],
            niche = W(A, 29.35, 5.3);
          /* Behind the slab (Ric, 2026-12-04: "It needs to open something next to you ... And it leads to a room with a
             chest that has the next clue and the next map. Then you have to crawl out", on to the cellar): two metres of
             way in, a small room with the chest against its far wall, and the way on choked with bones, crawled under,
             then the old way round to the cellar. */
          /* Three ways on out of the cellar, each about eleven metres with a bend in it and a dead end (Ric, 2026-12-04:
             "Put his skeleton farther away"). Since 2026-12-17 the gravediggers' chest stands at the end of the middle one
             (Ric: "Move the chest back there in one of those ways. Instead of it being in the first room"), and the third
             gravedigger is not in the cellar at all: lifted out of the chest, the red candle shows his footprints going
             back out, along `DENS[1]` and the way in, through the plaque and on into floor 2 (`TRAIL`) to where he lies
             (`BODY`), the same every game ("Same every game"). The other two ways are empty. */
          const DENS = [
            [
              [25, 4],
              [29.3, 3],
              [35.5, 3],
              [35.5, -3.2]
            ],
            [
              [26, 4.6],
              [27.5, 6.3],
              [27.5, 11.5],
              [33.6, 11.5]
            ],
            [
              [26.6, 3.4],
              [28.5, 1.7],
              [28.5, -3.5],
              [22, -3.5]
            ]
          ];
          const ends = [
            [35.5, -3.6],
            [34, 11.5],
            [21.5, -3.5]
          ];
          const dens = (u, v) =>
            Math.min(
              cap(u, v, 29.3, 3, 35.5, 3, 0.52),
              cap(u, v, 35.5, 3, 35.5, -2.6, 0.52),
              boxd(u, v, 35.5, -3.6, 0.9, 0.9),
              cap(u, v, 27.5, 6.3, 27.5, 11.5, 0.52),
              cap(u, v, 27.5, 11.5, 33.2, 11.5, 0.52),
              boxd(u, v, 34, 11.5, 0.9, 0.9),
              cap(u, v, 28.5, 1.7, 28.5, -3.5, 0.52),
              cap(u, v, 28.5, -3.5, 22.3, -3.5, 0.52),
              boxd(u, v, 21.5, -3.5, 0.9, 0.9)
            );
          const sdf = (x, y) => {
            const [u, v] = UV(A, x, y);
            return (
              Math.min(
                cap(u, v, h - 0.3, 0, 3.4, 0, 0.52),
                boxd(u, v, 5.3, 0, 2.0, 1.7),
                cap(u, v, 7, 0.9, 12, 0.9, 0.52),
                cap(u, v, 12, 0.9, 24.2, 4, 0.52),
                boxd(u, v, 26.5, 4, 3, 2.5),
                dens(u, v)
              ) + wob(x, y)
            );
          };
          const zone = (x, y) => {
            const [u, v] = UV(A, x, y);
            return sq(u - 19.7, v - 3.75, 18.3, 10.25, 0.5);
          };
          const things = heaps.map(([u, v], k) => {
            const q = W(A, u, v);
            return make("bones", q[0], q[1], k * 1.3, "heap" + k, { heap: k, search: "heap" });
          });
          // the chest against the far wall of the middle way's dead end, its back to the rock
          const ch = W(A, ends[1][0] + 0.45, ends[1][1]);
          things.push(make("chest", ch[0], ch[1], Math.atan2(A.ny, A.nx), "chest", { search: "chest" }));
          const c0 = W(A, 8.1, 0.9),
            c1 = W(A, 10.9, 0.9);
          o.push({
            kind: "crown",
            n: 2,
            gate: "enfer",
            x: W(A, 17, 3)[0],
            y: W(A, 17, 3)[1],
            r: 23,
            b: bb(A, 0, -7, 39, 15),
            sdf,
            zone,
            wall: 3,
            metres: 0,
            things,
            niche,
            mouth: W(A, h, 0),
            half: h,
            A,
            /* his prints, from the chest the red candle is in back out (Ric, 2026-12-17: "the green footsteps lead back
               out and you have to go back into the maze and follow the footsteps for a while"): out of the dead end and
               the cellar, back under the bones, through the first room and the plaque, then `TRAIL` across floor 2 */
            trail: [
              ...[
                ...DENS[1].slice().reverse(), // from just in front of the chest
                [24.2, 4],
                [12, 0.9],
                [7.6, 0.9],
                [5.3, 0],
                [3.4, 0],
                [h - 0.3, 0]
              ].map(([u, v]) => W(A, u, v)),
              ...TRAIL
            ],
            chest: ch,
            heaps: [{ x0: c0[0], y0: c0[1], x1: c1[0], y1: c1[1], r: 0.52 + 0.35 + 0.1, s: 0.37, id: "1:crown-crawl" }]
          });
          /* where the third gravedigger lies: the end of his trail, out in floor 2, beside something left there. Face down
             with his head the way he was going, as if he was getting out when it happened (docs/HORROR.md: nothing says
             how he died, but he was not resting). Seen only under the red candle, or found with "The Red Candle" note. */
          const [bx, by, ba] = BODY;
          o.push({
            kind: "crown",
            n: 5,
            x: bx,
            y: by,
            r: 1,
            b: [bx - 1, by - 1, bx + 1, by + 1],
            metres: 0,
            things: [make("bones", bx, by, ba, "den", { den: 0, whole: true, search: "heap" })]
          });
        }
      }
      if (L === 2) {
        /* The crypt, off a passage of floor 3 (`CROWN.tomb`), behind a wall of skulls: two metres of way into the rock
           (place 4) end at the bone door, and the crypt beyond (place 3) is rock until the third man's skull is set in it
           (`gate` "crypt", crown.js). Place 3 comes first so that place 4's way is dug last and the crypt's zone, shut,
           never walls it up. */
        const T = CROWN.tomb,
          B = { x: T.x, y: T.y, nx: Math.cos(T.a), ny: Math.sin(T.a), dx: -Math.sin(T.a), dy: Math.cos(T.a) },
          h = T.wall,
          mid = W(B, h + 8.2, 0),
          dr = W(B, h + 2.05, 0);
        const sdf = (x, y) => {
          const [u, v] = UV(B, x, y);
          return Math.min(cap(u, v, h + 2.2, 0, h + 5, 0, 0.62), boxd(u, v, h + 8.2, 0, 3.4, 2.7)) + wob(x, y);
        };
        const zone = (x, y) => {
          const [u, v] = UV(B, x, y);
          return sq(u - (h + 7.4), v, 5.2, 4.4, 0.5);
        };
        /* a torch burning in every corner, facing in, so the whole crypt is lit once it is open (Ric, 2026-12-04: "the
           room should have torches in every coorner eluminating the entire thing"). Four is all the view draws at once
           besides your own beam, and each reaches a little past the middle so nothing is left in the dark. */
        const corners = [
          [1, 1],
          [1, -1],
          [-1, 1],
          [-1, -1]
        ].map(([su, sv], i) => {
          const u = h + 8.2 + su * (3.4 - 0.28),
            v = sv * (2.7 - 0.28),
            q = W(B, u, v),
            c = W(B, h + 8.2, 0);
          return make("torch", q[0], q[1], Math.atan2(c[1] - q[1], c[0] - q[0]), `crypt-torch-${i}`, {
            light: { r: 5.6, i: 1.5, c: 2 }
          });
        });
        o.push({
          kind: "crown",
          n: 3,
          gate: "crypt",
          x: mid[0],
          y: mid[1],
          r: 8,
          b: bb(B, h + 1.5, -6, h + 14, 6),
          sdf,
          zone,
          wall: 5,
          metres: 0,
          things: [make("coffin", mid[0], mid[1], Math.atan2(B.dy, B.dx), "coffin"), ...corners],
          crypt: { x: mid[0], y: mid[1], r: 5.2 },
          B
        });
        // the way in has no zone of its own (the rock there is solid), and stops where the crypt's zone starts: a zone
        // walls what is in it, so the two overlapping pinched the opened way to 0.22 m (2026-12-04)
        const sdf4 = (x, y) => {
          const [u, v] = UV(B, x, y);
          return cap(u, v, h - 0.3, 0, h + 1.6, 0, 0.62) + wob(x, y);
        };
        o.push({
          kind: "crown",
          n: 4,
          x: dr[0],
          y: dr[1],
          r: 3,
          b: bb(B, h - 1, -2.5, h + 3, 2.5),
          sdf: sdf4,
          wall: 5,
          metres: 0,
          things: [make("bonedoor", dr[0], dr[1], T.a + Math.PI, "bonedoor")],
          B
        });
      }
      return o;
    }
    const me = {
      node,
      link,
      warp,
      lies,
      thing,
      hall,
      hallAt,
      litter,
      heaps,
      low,
      make1,
      district,
      centre,
      setAt,
      square,
      features,
      roomy,
      exact,
      S,
      G,
      st,
      sheet: null,
      crown: () => features().filter(f => f.kind === "crown")
    };
    return me;
  }

  function create(map, seed, R) {
    const cell = map.cell,
      scale = map.scale,
      levels0 = [];
    const srcs = LEVELS.map(
      (st, li) => map.levels[li] || { name: st.name, w: 0, h: 0, i: 0, j: 0, exits: [], rle: "" }
    );
    /* Ways down from the top level's own map (Ric, 2026-11-30: "there should be a few ways down to the next level",
       then "maybe like 8 and they need to look different then the exit ones"). Eight shafts, each in open ground
       on the sheet with a metre and more round it, spread over the sheet as far from each other as they can be,
       and well away from the ways up into the street. Each comes down on the lower level in ground nobody
       surveyed. The sheet's walls are the real ones, so nothing is dug on the top level to make room. */
    const downs0 = (() => {
      const s0 = srcs[0],
        s1 = srcs[1];
      if (!s0 || !s0.w) return [];
      const k0 = unpack(s0),
        k1 = s1 && s1.w ? unpack(s1) : null,
        R = Math.ceil(1.15 / cell);
      const open0 = (i, j) => {
        const a = i - s0.i,
          b = j - s0.j;
        return a >= 0 && b >= 0 && a < s0.w && b < s0.h && k0[b * s0.w + a] === 0;
      };
      const known1 = (i, j) => {
        if (!k1) return false;
        const a = i - s1.i,
          b = j - s1.j;
        return a >= 0 && b >= 0 && a < s1.w && b < s1.h && k1[b * s1.w + a] !== UNKNOWN;
      };
      const ups = (map.entrances || []).map(e => [e.x / scale, e.y / scale]),
        cand = [];
      for (let b = R; b < s0.h - R; b += 5)
        for (let a = R; a < s0.w - R; a += 5) {
          const i = a + s0.i,
            j = b + s0.j,
            x = (i + 0.5) * cell,
            y = (j + 0.5) * cell;
          if (
            !open0(i, j) ||
            known1(i, j) ||
            !inBox(1, x, y, -10) ||
            ups.some(u => Math.hypot(u[0] - x, u[1] - y) < 25)
          )
            continue;
          let room = true;
          for (let v = -R; v <= R && room; v += 2)
            for (let u = -R; u <= R && room; u += 2) if (u * u + v * v <= R * R && !open0(i + u, j + v)) room = false;
          if (room) cand.push([x, y]);
        }
      if (!cand.length) return [];
      const out = [cand[Math.floor(h32(cand.length, 7, seed * 7 + 60) * cand.length)]];
      while (out.length < 8) {
        let best = null,
          bd = -1;
        for (const c of cand) {
          const d = Math.min(...out.map(o => Math.hypot(o[0] - c[0], o[1] - c[1])));
          if (d > bd) {
            bd = d;
            best = c;
          }
        }
        if (!best || bd < 20) break;
        out.push(best);
      }
      // two pockets by the east edge are shut off from every way in by the walls round the map, and one of the eight stood
      // in it (found 2026-12-01). The sheet never changes, so it is written down. That one is moved to the place
      // furthest from the rest; the others stay where they are
      const joined = c => !(c[0] > 279 && c[0] < 293 && c[1] > 96 && c[1] < 127);
      out.forEach((o, k) => {
        if (joined(o)) return;
        let best = o,
          bd = -1;
        for (const c of cand)
          if (joined(c)) {
            const d = Math.min(...out.map((p, n) => (n === k ? 1e9 : Math.hypot(p[0] - c[0], p[1] - c[1]))));
            if (d > bd) {
              bd = d;
              best = c;
            }
          }
        out[k] = best;
      });
      // and a ninth, where Ric put an X on the map. It was a way in for an hour; then "take below rue neuve off the map
      // please.  but leave it as a place you can enter the 2nd floor" (2026-12-01). It stays out of the surface-start
      // list; since 2026-12-03 the carried floor 1 map marks it with the other ways down (papers.js, Ric's request).
      out.push([1515 / scale, 2370 / scale]);
      return out.map(([x, y], k) => ({ x, y, n: 0, id: `d0:${k}`, sheet: true }));
    })();
    /* Five ways down to floor 2, not ten (Ric, 2026-12-10: "Make it so there is 5 ways to get down to the 2nd floor ...
       make it so the 1st tunnel is one that is removed please. Other then that try to spread them out well"). The
       sloping descent and four of the nine shafts above: of every five that leave out number 1 (d0:5, by the sheet's
       west edge), these are spread the widest, no two nearer than 75 m. The ninth, Ric's X under Rue Neuve (d0:8), is
       one that went. Ids are kept, so the map's numbers stay west to east. The chests above still keep clear of
       all nine (`sunk`), so they stand where they did. */
    const sunk = downs0,
      downs = downs0.filter(s => KEEP_DOWNS.includes(s.id));
    /* Chests on the top level (Ric, 2026-12-02: "No first floor needs chests too"). The sheet is the real map and
       nothing is dug in it, so they are chosen the way the shafts above are: open ground on the sheet with room all
       round (1.5 m, so a chest never closes a tunnel), spread as far from each other as they can be, kept off the
       ways up into the street and off the shafts. SHEET_CHESTS is how many, chosen: about one a kilometre, against
       about one every two to four below. They stand on the sheet's own floor (stamped into it in `make`). */
    const chests0 = (() => {
      const s0 = srcs[0];
      if (!s0 || !s0.w) return [];
      const k0 = unpack(s0),
        R = Math.ceil(1.5 / cell);
      const open0 = (i, j) => {
        const a = i - s0.i,
          b = j - s0.j;
        return a >= 0 && b >= 0 && a < s0.w && b < s0.h && k0[b * s0.w + a] === 0;
      };
      const ups = (map.entrances || []).map(e => [e.x / scale, e.y / scale]),
        cand = [];
      for (let b = R; b < s0.h - R; b += 4)
        for (let a = R; a < s0.w - R; a += 4) {
          const i = a + s0.i,
            j = b + s0.j,
            x = (i + 0.5) * cell,
            y = (j + 0.5) * cell;
          if (
            !open0(i, j) ||
            ups.some(u => Math.hypot(u[0] - x, u[1] - y) < 25) ||
            sunk.some(d => Math.hypot(d.x - x, d.y - y) < 8)
          )
            continue;
          // the two shut pockets by the east edge (see `downs`)
          if (x > 279 && x < 293 && y > 96 && y < 127) continue;
          let room = true;
          for (let v = -R; v <= R && room; v += 2)
            for (let u = -R; u <= R && room; u += 2) if (u * u + v * v <= R * R && !open0(i + u, j + v)) room = false;
          if (room) cand.push([x, y]);
        }
      if (!cand.length) return [];
      const out = [cand[Math.floor(h32(cand.length, 11, seed * 7 + 70) * cand.length)]];
      while (out.length < SHEET_CHESTS) {
        let best = null,
          bd = -1;
        for (const c of cand) {
          const d = Math.min(...out.map(o => Math.hypot(o[0] - c[0], o[1] - c[1])));
          if (d > bd) {
            bd = d;
            best = c;
          }
        }
        if (!best) break;
        out.push(best);
      }
      return out.map(([x, y], k) => ({
        what: "chest",
        x,
        y,
        a: h32(k, 12, seed * 7 + 71) * 6.2832,
        k: PROPS.chest.k,
        R: PROPS.chest.R,
        search: "chest",
        id: `0:c${k}`,
        level: 0,
        s: h32(k, 13, seed * 7 + 72)
      }));
    })();
    const levels = srcs.map((src, li) => {
      const kind0 = unpack(src),
        Q = quarry(seed, li),
        G = Q.G,
        st = LEVELS[li],
        pieces = new Map();
      let lastK = null,
        last = null,
        version = 0;
      /* The gates on this floor that are shut (the crown's hidden way: `crownPlaces`). Every one starts shut, in every
         world; `gate` opens or shuts one and digs again the pieces it touches. */
      const shut = new Set();
      for (const f of Q.features()) if (f.gate) shut.add(f.gate);
      function gate(id, open) {
        if (open === !shut.has(id)) return false;
        if (open) shut.delete(id);
        else shut.add(id);
        for (const f of Q.features())
          if (f.gate === id) {
            const m = PAD * cell;
            for (const k of [...pieces.keys()]) {
              const ci = Math.floor(k / 65536) - 32768,
                cj = (k % 65536) - 32768,
                px0 = ci * C * cell - m,
                py0 = cj * C * cell - m,
                s = C * cell + 2 * m;
              if (px0 < f.b[2] && px0 + s > f.b[0] && py0 < f.b[3] && py0 + s > f.b[1]) pieces.delete(k);
            }
          }
        lastK = null;
        last = null;
        version++;
        return true;
      }
      const sheet = (i, j) => {
        const a = i - src.i,
          b = j - src.j;
        return a < 0 || b < 0 || a >= src.w || b >= src.h ? UNKNOWN : kind0[b * src.w + a];
      };
      const known = (x, y) => sheet(Math.floor(x / cell), Math.floor(y / cell)) !== UNKNOWN;
      if (src.w) Q.sheet = known;
      Q.shut = shut;
      /* The node on this level a shaft at x, y comes out beside. */
      const feet = new Map();
      const foot = s => {
        if (feet.has(s.id)) return feet.get(s.id);
        const ok = main(seed, li, Q),
          ci = Math.floor(s.x / G),
          cj = Math.floor(s.y / G);
        let best = null,
          bd = 1e9;
        for (let j = cj - 3; j <= cj + 3; j++)
          for (let i = ci - 3; i <= ci + 3; i++) {
            const a = Q.node(i, j);
            if (!a.on || !ok.has(i * 100003 + j)) continue;
            const p = Q.lies(a.x, a.y),
              L = len(p[0] - s.x, p[1] - s.y);
            if (L >= bd || L > 44 || known(...p)) continue;
            // not through the surveyed sheet, whose rock is never dug
            let hits = 0;
            for (let t = 1; t < L; t += 0.3)
              for (const e of [-0.9, 0, 0.9])
                if (
                  known(
                    s.x + ((p[0] - s.x) * t) / L - ((p[1] - s.y) / L) * e,
                    s.y + ((p[1] - s.y) * t) / L + ((p[0] - s.x) / L) * e
                  )
                )
                  hits++;
            if (L + hits * 12 < bd) {
              bd = L + hits * 12;
              best = a;
            }
          }
        // or beside one of the straight ways (on the fourth floor the only ways there are), which all join up
        for (const f of Q.features(s.x - 120, s.y - 120, s.x + 120, s.y + 120))
          if (f.kind === "way") {
            const dx = f.x1 - f.x0,
              dy = f.y1 - f.y0,
              t = Math.max(0.02, Math.min(0.98, ((s.x - f.x0) * dx + (s.y - f.y0) * dy) / (dx * dx + dy * dy || 1))),
              p = [f.x0 + dx * t, f.y0 + dy * t],
              L = len(p[0] - s.x, p[1] - s.y);
            // not beside the surveyed sheet, where a passage is broken off by rock it may not cut
            if (
              L >= bd ||
              known(...p) ||
              [0, 1, 2, 3, 4, 5, 6, 7].some(n => known(p[0] + Math.cos(n * 0.785) * 4, p[1] + Math.sin(n * 0.785) * 4))
            )
              continue;
            if (L > (st.streets ? 150 : 60)) continue;
            let hits = 0;
            for (let t2 = 1; t2 < L; t2 += 0.3)
              for (const e of [-0.9, 0, 0.9])
                if (
                  known(
                    s.x + ((p[0] - s.x) * t2) / L - ((p[1] - s.y) / L) * e,
                    s.y + ((p[1] - s.y) * t2) / L + ((p[0] - s.x) / L) * e
                  )
                )
                  hits++;
            if (L + hits * 12 < bd) {
              const w = Q.warp(p[0], p[1]);
              bd = L + hits * 12;
              best = { x: w[0], y: w[1], on: true };
            }
          }
        feet.set(s.id, best);
        return best;
      };
      const shafts = (x0, y0, x1, y1) => {
        const o = [];
        for (let j = Math.floor(y0 / SG); j <= Math.floor(y1 / SG); j++)
          for (let i = Math.floor(x0 / SG); i <= Math.floor(x1 / SG); i++)
            for (const n of [li - 1, li]) {
              const s = shaftAt(seed, n, i, j);
              if (s && levels0[n].unknownAt(s.x, s.y) && levels0[n + 1].unknownAt(s.x, s.y))
                o.push({ ...s, to: n === li ? li + 1 : n });
            }
        if (li <= 1)
          for (const s of downs)
            if (s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) o.push({ ...s, to: li === 0 ? 1 : 0 });
        return o;
      };
      /* Where a tunnel runs off the sheet, one is carried on to a crossing that
         can be reached without going back under what was surveyed. */
      const carry = src.exits
        .map(([px, py], n) => {
          const x = px / scale,
            y = py / scale;
          let best = null,
            bd = 1e9;
          const ci = Math.floor(x / G),
            cj = Math.floor(y / G);
          for (let j = cj - 3; j <= cj + 3; j++)
            for (let i = ci - 3; i <= ci + 3; i++) {
              const n0 = Q.node(i, j);
              if (!n0.on) continue;
              const at = Q.lies(n0.x, n0.y),
                b = { ...n0, x: at[0], y: at[1] },
                L = Math.hypot(b.x - x, b.y - y);
              if (L < 2 || L > 45) continue;
              let hits = 0;
              for (let t = 1.6; t < L + 1; t += 0.3)
                if (known(x + (b.x - x) * Math.min(1, t / L), y + (b.y - y) * Math.min(1, t / L))) hits++;
              const sc = L + hits * 12;
              if (hits < 3 && sc < bd) {
                bd = sc;
                best = b;
              }
            }
          return best && { a: { x, y, r: 0.6, room: 0 }, b: best, half: 0.72 + 0.25 * h32(n, 3, Q.S), bend: 0 };
        })
        .filter(Boolean);
      const atEnd = li === END.level;

      function make(ci, cj) {
        const kind = new Uint8Array(N * N).fill(255),
          i0 = ci * C - PAD,
          j0 = cj * C - PAD,
          x0 = i0 * cell,
          y0 = j0 * cell,
          size = N * cell;
        let blank = 0;
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const k = sheet(i0 + i, j0 + j);
            kind[j * N + i] = k === UNKNOWN ? 255 : k;
            if (k === UNKNOWN) blank++;
          }
        // the top level's chests stand on the sheet's floor
        if (li === 0)
          for (const o of chests0) {
            const P = PROPS.chest,
              c = Math.cos(o.a),
              s = Math.sin(o.a),
              m = o.R + 0.1;
            const a = Math.max(0, Math.floor((o.x - m - x0) / cell)),
              b = Math.min(N - 1, Math.ceil((o.x + m - x0) / cell)),
              e = Math.max(0, Math.floor((o.y - m - y0) / cell)),
              f = Math.min(N - 1, Math.ceil((o.y + m - y0) / cell));
            for (let j = e; j <= f; j++)
              for (let i = a; i <= b; i++) {
                const k = j * N + i;
                if (kind[k] !== 0) continue;
                const X = (i + 0.5) * cell + x0 - o.x,
                  Y = (j + 0.5) * cell + y0 - o.y;
                if (P.f(X * c + Y * s, -X * s + Y * c) < 0) kind[k] = o.k;
              }
          }
        // nothing was ever dug this far out
        const near =
          inBox(li, x0, y0, 24) ||
          inBox(li, x0 + size, y0, 24) ||
          inBox(li, x0, y0 + size, 24) ||
          inBox(li, x0 + size, y0 + size, 24) ||
          (x0 < st.box[2] + 24 && x0 + size > st.box[0] - 24 && y0 < st.box[3] + 24 && y0 + size > st.box[1] - 24);
        const carried = carry.some(
          l =>
            Math.min(l.a.x, l.b.x) - 6 < x0 + size &&
            Math.max(l.a.x, l.b.x) + 6 > x0 &&
            Math.min(l.a.y, l.b.y) - 6 < y0 + size &&
            Math.max(l.a.y, l.b.y) + 6 > y0
        );
        if (blank && !near && !carried) {
          for (let k = 0; k < kind.length; k++)
            if (kind[k] === 255) kind[k] = st.walls === "concrete" ? 6 : st.walls === "bone" ? 5 : 1;
          blank = 0;
        }
        if (blank) {
          const sd = new Float32Array(N * N).fill(9),
            wx = new Float32Array(N * N),
            wy = new Float32Array(N * N);
          // worked out every fourth cell and filled in between
          const K = N / 4 + 1,
            cx = new Float32Array(K * K),
            cy = new Float32Array(K * K);
          for (let j = 0; j < K; j++)
            for (let i = 0; i < K; i++) {
              const w = Q.warp(x0 + (i * 4 + 0.5) * cell, y0 + (j * 4 + 0.5) * cell);
              cx[j * K + i] = w[0];
              cy[j * K + i] = w[1];
            }
          for (let j = 0; j < N; j++)
            for (let i = 0; i < N; i++) {
              const k = j * N + i;
              if (kind[k] !== 255) continue;
              const a = i >> 2,
                b = j >> 2,
                u = (i & 3) / 4,
                v = (j & 3) / 4,
                q = b * K + a,
                l = (1 - u) * (1 - v),
                m = u * (1 - v),
                n = (1 - u) * v,
                o = u * v;
              wx[k] = cx[q] * l + cx[q + 1] * m + cx[q + K] * n + cx[q + K + 1] * o;
              wy[k] = cy[q] * l + cy[q + 1] * m + cy[q + K] * n + cy[q + K + 1] * o;
            }
          // by blocks of 12 cells, and only those a line comes near once the ground is bent
          const B = 12,
            M = N / B,
            bx0 = new Float32Array(M * M),
            by0 = new Float32Array(M * M),
            br = new Float32Array(M * M).fill(-1);
          for (let b = 0; b < M; b++)
            for (let a = 0; a < M; a++) {
              let x1 = 1e9,
                x2 = -1e9,
                y1 = 1e9,
                y2 = -1e9;
              for (let j = b * B; j < b * B + B; j++)
                for (let i = a * B; i < a * B + B; i++) {
                  const k = j * N + i;
                  if (kind[k] !== 255) continue;
                  x1 = Math.min(x1, wx[k]);
                  x2 = Math.max(x2, wx[k]);
                  y1 = Math.min(y1, wy[k]);
                  y2 = Math.max(y2, wy[k]);
                }
              if (x2 >= x1) {
                const q = b * M + a;
                bx0[q] = (x1 + x2) / 2;
                by0[q] = (y1 + y2) / 2;
                br[q] = Math.hypot(x2 - x1, y2 - y1) / 2;
              }
            }
          const bent = (ax, ay, bx, by, m, fn) => {
            const dx = bx - ax,
              dy = by - ay,
              L2 = dx * dx + dy * dy || 1e-9;
            for (let q = 0; q < M * M; q++) {
              if (br[q] < 0) continue;
              const t = Math.max(0, Math.min(1, ((bx0[q] - ax) * dx + (by0[q] - ay) * dy) / L2));
              if (Math.hypot(bx0[q] - ax - dx * t, by0[q] - ay - dy * t) > br[q] + m) continue;
              const a = (q % M) * B,
                b = ((q / M) | 0) * B;
              for (let j = b; j < b + B; j++)
                for (let i = a; i < a + B; i++) {
                  const k = j * N + i;
                  if (kind[k] === 255) {
                    const v = fn(k);
                    if (v < sd[k]) sd[k] = v;
                  }
                }
            }
          };
          const over = (ax, ay, bx, by, m, fn) => {
            const a = Math.max(0, Math.floor((Math.min(ax, bx) - m - x0) / cell)),
              b = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + m - x0) / cell)),
              c = Math.max(0, Math.floor((Math.min(ay, by) - m - y0) / cell)),
              d = Math.min(N - 1, Math.ceil((Math.max(ay, by) + m - y0) / cell));
            for (let j = c; j <= d; j++)
              for (let i = a; i <= b; i++) {
                const k = j * N + i;
                if (kind[k] === 255) {
                  const v = fn(k);
                  if (v < sd[k]) sd[k] = v;
                }
              }
          };
          const tx = k => x0 + ((k % N) + 0.5) * cell,
            ty = k => y0 + (((k / N) | 0) + 0.5) * cell,
            stood = [];
          // `true` position for a line that must start exactly where the sheet stops
          const dig = (l, exact) =>
            (exact ? over : bent)(l.a.x, l.a.y, l.b.x, l.b.y, l.half + (exact ? 1.5 : 0.2) + Math.abs(l.bend), k => {
              const dx = l.b.x - l.a.x,
                dy = l.b.y - l.a.y,
                L = Math.hypot(dx, dy);
              let x = wx[k],
                y = wy[k];
              if (exact) {
                const X = tx(k),
                  Y = ty(k),
                  w = Q.square(X, Y) > 0.5 ? 0 : (noise(X * 0.5, Y * 0.5, Q.S + 33) - 0.5) * (l.calm ? 0.5 : 1.6),
                  e =
                    Math.min(1, Math.hypot(X - l.a.x, Y - l.a.y) / 4) *
                    Math.min(1, Math.hypot(X - l.b.x, Y - l.b.y) / 3);
                x = X + w * e;
                y = Y - w * e;
              }
              const u = ((x - l.a.x) * dx + (y - l.a.y) * dy) / (L * L),
                t = Math.max(0, Math.min(1, u)),
                off = l.bend * Math.sin(t * Math.PI),
                px = l.a.x + dx * t - (dy / L) * off,
                py = l.a.y + dy * t + (dx / L) * off;
              const pinch = l.half > 0.3 && !(l.a.sq && l.b.sq) ? 0.18 * noise(t * L * 0.35, l.a.x, Q.S + 30) : 0;
              // the bend of the ground squeezes a tunnel dug in bent space: measured, a lattice tunnel came out about 0.2 m
              // narrower each side than its `half`, so the narrowest could not be passed even side on (Ric, 2026-11-30: "the
              // character needs to be able to move through smaller areas still"). Dug that much wider to come out as meant.
              return (
                Math.hypot(x - px, y - py) * (l.bend ? 0.95 : 1) -
                l.half -
                (exact ? 0 : SLACK) +
                pinch * (exact && t < 0.1 ? 0 : 1)
              );
            });
          const ga = Math.floor((x0 - 9) / G) - 1,
            gb = Math.floor((x0 + size + 9) / G) + 1,
            gc = Math.floor((y0 - 9) / G) - 1,
            gd = Math.floor((y0 + size + 9) / G) + 1;
          for (let j = gc; j <= gd; j++)
            for (let i = ga; i <= gb; i++) {
              const a = Q.node(i, j);
              if (!a.on) continue;
              const r = a.room || a.r,
                o = Q.thing(i, j);
              if (o && o.k) stood.push(o);
              if (a.inside) {
                const door =
                  [
                    [Q.node(i + 1, j), 0],
                    [Q.node(i, j + 1), 1],
                    [Q.node(i + 1, j + 1), 2]
                  ].some(([b, k]) => {
                    const l = Q.link(a, b, k);
                    return l && !l.ghost;
                  }) ||
                  [
                    [Q.node(i - 1, j), 0],
                    [Q.node(i, j - 1), 1],
                    [Q.node(i - 1, j - 1), 2]
                  ].some(([b, k]) => {
                    const l = Q.link(b, a, k);
                    return l && !l.ghost;
                  });
                if (door) {
                  bent(a.x, a.y, a.x, a.y, 1.5, k => Math.hypot(wx[k] - a.x, wy[k] - a.y) - 1.2);
                  // and on to the nearest open ground of the place's own shape, so a door never ends against rock
                  const c0 = Q.lies(a.x, a.y);
                  let to = null;
                  for (let r = 0; r <= 9 && !to; r += 0.5)
                    for (let n = 0; n < 16 && !to; n++) {
                      const x = c0[0] + Math.cos(n * 0.3927) * r,
                        y = c0[1] + Math.sin(n * 0.3927) * r,
                        c = Q.exact(x, y);
                      if (SHAPED[c.place] && shapeAt(c, x, y) < -0.35) to = [x, y];
                    }
                  if (to && len(to[0] - c0[0], to[1] - c0[1]) > 0.3)
                    dig({ a: { x: c0[0], y: c0[1] }, b: { x: to[0], y: to[1] }, half: 0.6, bend: 0, calm: true }, true);
                }
              } else
                bent(a.x, a.y, a.x, a.y, r * (a.sq ? 1.42 : 1) + 0.2, k => {
                  const u = wx[k] - a.x,
                    w2 = wy[k] - a.y;
                  let v = a.sq && a.room ? Math.max(Math.abs(u), Math.abs(w2)) - r : Math.hypot(u, w2) - r;
                  // pillars of stacked stone hold a big room up, except round whatever stands in it
                  if (st.pillars && !a.sq && a.room > st.pillars && !o) {
                    const P = 2.1,
                      pi = Math.round(u / P),
                      pj = Math.round(w2 / P);
                    if (h32(i * 31 + pi, j * 17 + pj, Q.S + 40) < 0.62)
                      v = Math.max(v, 0.34 + 0.22 * h32(pi, pj, Q.S + 41) - Math.hypot(u - pi * P, w2 - pj * P));
                  }
                  return v;
                });
              const e = Q.link(a, Q.node(i + 1, j), 0),
                d = Q.link(a, Q.node(i, j + 1), 1);
              const z = Q.link(a, Q.node(i + 1, j + 1), 2);
              if (e && !e.ghost) dig(e);
              if (d && !d.ghost) dig(d);
              if (z && !z.ghost) dig(z);
            }
          /* The shaped places, each by its own shape (`shapeAt`), a block of 12 cells at a time where one is near. */
          if (Q.st.name in PLACES)
            for (let b = 0; b < M; b++)
              for (let a = 0; a < M; a++) {
                const xs = x0 + a * B * cell,
                  ys = y0 + b * B * cell,
                  e = B * cell,
                  cs = [
                    [0, 0],
                    [e, 0],
                    [0, e],
                    [e, e],
                    [e / 2, e / 2]
                  ].map(([p, q]) => Q.district(xs + p, ys + q));
                if (!cs.some(c => SHAPED[c.place])) continue;
                const one = cs.every(c => c === cs[0]) ? cs[0] : null;
                for (let j = b * B; j < b * B + B; j++)
                  for (let i = a * B; i < a * B + B; i++) {
                    const k = j * N + i;
                    if (kind[k] !== 255) continue;
                    const x = tx(k),
                      y = ty(k),
                      c = one || Q.exact(x, y);
                    if (!SHAPED[c.place]) continue;
                    const v = shapeAt(c, x, y);
                    if (v < sd[k]) sd[k] = v;
                  }
              }
          // the straight ways, and on the fourth floor everything else laid out with them
          const fs = Q.features(x0 - 2, y0 - 2, x0 + size + 2, y0 + size + 2);
          for (const f of fs) {
            if (!f.sdf || (f.gate && shut.has(f.gate))) continue;
            over(f.b[0], f.b[1], f.b[2], f.b[3], 0, k => f.sdf(tx(k), ty(k)));
            for (const o of f.things) if (o.k) stood.push(o);
          }
          // the big halls
          const hs = [];
          for (let J = Math.floor((y0 - 70) / HG); J <= Math.floor((y0 + size + 70) / HG); J++)
            for (let I = Math.floor((x0 - 70) / HG); I <= Math.floor((x0 + size + 70) / HG); I++) {
              const H = Q.hall(I, J);
              if (
                !H ||
                H.x + H.R * 1.3 < x0 ||
                H.x - H.R * 1.3 > x0 + size ||
                H.y + H.R * 1.3 < y0 ||
                H.y - H.R * 1.3 > y0 + size
              )
                continue;
              hs.push(H);
              over(H.x, H.y, H.x, H.y, H.R * 1.25, k => Q.hallAt(H, tx(k) - H.x, ty(k) - H.y));
              for (const o of H.things) if (o.k) stood.push(o);
            }
          for (const s of shafts(x0 - 45, y0 - 45, x0 + size + 45, y0 + size + 45)) {
            if (s.sheet && li === 0) continue;
            const a = foot(s);
            if (!a) continue;
            over(s.x, s.y, s.x, s.y, 1.6, k => Math.hypot(tx(k) - s.x, ty(k) - s.y) - 1.25);
            const at = Q.lies(a.x, a.y);
            dig({ a: { x: s.x, y: s.y }, b: { x: at[0], y: at[1] }, half: 0.7, bend: 0, calm: true }, true); // a wander as wide as the others pinched some of these shut
            // a crossing inside a shaped place is only a mark, so go on to the place's own open ground, as a door does
            // and to open ground that goes somewhere: a sparse shape cut by its district's edge leaves pieces that join
            // nothing (a canyon's side way whose canyon is in the next district), so a spot counts only if its open
            // ground, within the district, runs on at least 30 m
            const mine = (x, y, m = -0.3) => {
              const c = Q.exact(x, y);
              return c.I === a.inside.I && c.J === a.inside.J && shapeAt(c, x, y) < m;
            };
            const leads = (x, y) => {
              const s = 0.2,
                seen = new Set([0]),
                q = [[0, 0]];
              for (let n = 0; n < q.length && n < 40000; n++) {
                const [i, j] = q[n];
                if (Math.hypot(i, j) * s > 30) return true;
                for (const [di, dj] of [
                  [1, 0],
                  [-1, 0],
                  [0, 1],
                  [0, -1]
                ]) {
                  const I = i + di,
                    J = j + dj,
                    k = I * 4001 + J;
                  if (seen.has(k)) continue;
                  seen.add(k);
                  if (mine(x + I * s, y + J * s, -R.thin - 0.03)) q.push([I, J]);
                }
              }
              return false;
            }; // ground a body passes, side on
            if (a.inside) {
              const memo = Q.toward || (Q.toward = new Map());
              let to = memo.get(s.id);
              if (to === undefined) {
                to = null;
                for (let r = 0; r <= 16 && !to; r += 0.5)
                  for (let n = 0; n < 24 && !to; n++) {
                    const x = at[0] + Math.cos(n * 0.2618) * r,
                      y = at[1] + Math.sin(n * 0.2618) * r;
                    if (mine(x, y) && leads(x, y)) to = [x, y];
                  }
                // a sliver of a district may hold only such pieces: then straight on towards its middle until one leads
                if (!to) {
                  const cx = a.inside.x,
                    cy = a.inside.y,
                    L = len(cx - at[0], cy - at[1]);
                  for (let t = 1; t < L && !to; t += 0.5) {
                    const x = at[0] + ((cx - at[0]) * t) / L,
                      y = at[1] + ((cy - at[1]) * t) / L;
                    if (mine(x, y) && leads(x, y)) to = [x, y];
                  }
                }
                memo.set(s.id, to);
              }
              if (to && len(to[0] - at[0], to[1] - at[1]) > 0.3)
                dig({ a: { x: at[0], y: at[1] }, b: { x: to[0], y: to[1] }, half: 0.6, bend: 0, calm: true }, true);
            }
          }
          for (const l of carry)
            if (
              Math.min(l.a.x, l.b.x) - 6 < x0 + size &&
              Math.max(l.a.x, l.b.x) + 6 > x0 &&
              Math.min(l.a.y, l.b.y) - 6 < y0 + size &&
              Math.max(l.a.y, l.b.y) + 6 > y0
            ) {
              dig(l, true);
              /* Below the top, the way off the map has to be open: the lower level's one exit is marked a little way
                 inside the rock the sheet drew, so its tunnel stopped 0.6 m short and the level was a dead end
                 (found 2026-11-30, when the top level was walled and going down became the only way off it). Cut
                 through the sheet's rock for the first two metres of the way. */
              if (li > 0) {
                const dx = l.b.x - l.a.x,
                  dy = l.b.y - l.a.y,
                  L = Math.hypot(dx, dy) || 1;
                for (let k = 0; k < kind.length; k++)
                  if (kind[k] !== 0 && kind[k] !== 255) {
                    const X = tx(k) - l.a.x,
                      Y = ty(k) - l.a.y,
                      t = (X * dx + Y * dy) / L;
                    if (t > -0.6 && t < 2.2 && Math.abs(X * dy - Y * dx) / L < Math.min(0.7, l.half)) kind[k] = 0;
                  }
              }
            }
          /* The end: a round hall on the bottom level, with a ring of pillars. */
          if (
            atEnd &&
            Math.abs(END.x - (x0 + size / 2)) < size / 2 + 14 &&
            Math.abs(END.y - (y0 + size / 2)) < size / 2 + 14
          ) {
            over(END.x, END.y, END.x, END.y, END.r + 1, k => {
              const X = tx(k) - END.x,
                Y = ty(k) - END.y,
                d = Math.hypot(X, Y);
              let v = d - END.r;
              const a = (Math.round(Math.atan2(Y, X) / (Math.PI / 4)) * Math.PI) / 4;
              v = Math.max(v, 0.62 - Math.hypot(X - Math.cos(a) * 6.4, Y - Math.sin(a) * 6.4));
              return v;
            });
            // and four ways into it, so it is never shut off from the lattice round it
            for (let n = 0; n < 4; n++) {
              const a = (n * Math.PI) / 2 + 0.4,
                b = { x: END.x + Math.cos(a) * 24, y: END.y + Math.sin(a) * 24 };
              dig({ a: { x: END.x, y: END.y }, b, half: 0.75, bend: 0 }, true);
            }
          }

          for (let k = 0; k < kind.length; k++)
            if (kind[k] === 255) {
              if (sd[k] < 0) {
                kind[k] = 0;
                continue;
              }
              const x = tx(k),
                y = ty(k),
                z = noise(x * 0.035, y * 0.035, Q.S + 60),
                u = noise(x * 0.11, y * 0.11, Q.S + 61);
              // what the wall is made of follows the district (DISTRICTS): bone only where the bones are (they were
              // a quarter of every wall, by noise, until 2026-11-30, when the research said 1.5 km in 300), dry-stone
              // walls with packed fill where the consolidation work was, concrete in a war shelter
              const dt = st.walls === "bone" ? null : Q.district(x, y),
                sym = dt ? WALLS[Q.setAt(x, y)] : "bone",
                dk = dt && dt.kind;
              kind[k] =
                sym === "concrete"
                  ? 6
                  : sym === "bone"
                    ? u < 0.26
                      ? 7
                      : 5
                    : u > (sym === "old" ? 0.84 : sym === "wet" ? 0.8 : 0.8)
                      ? 8
                      : dk === "bones"
                        ? 5
                        : dk === "shelter"
                          ? z > 0.45
                            ? 6
                            : 4
                          : dk === "work"
                            ? u < 0.55
                              ? 3
                              : 1
                            : sym === "old"
                              ? z > 0.78
                                ? 3
                                : 1
                              : sym === "wet"
                                ? 1
                                : u < 0.18
                                  ? 3
                                  : 1;
            }
          /* The edge of the map on the top level is walled (Ric, 2026-11-30: you "cant leave the map unless the player
             ends up going down"). Where a tunnel on the sheet runs on into ground nobody surveyed, the first metre
             past the sheet is a wall of dry stone, as the inspectors built across the ways they closed. Below the
             top, going on off the map is the point. */
          if (li === 0 && src.w) {
            const ink = new Uint8Array(N * N);
            for (let j = 0; j < N; j++)
              for (let i = 0; i < N; i++) ink[j * N + i] = sheet(i0 + i, j0 + j) !== UNKNOWN ? 1 : 0;
            const toSheet = chamfer(q => ink[q] === 1, N, N, 40),
              shut = EDGE / cell;
            for (let k = 0; k < kind.length; k++) if (!ink[k] && toSheet[k] <= shut) kind[k] = 3;
          }
          // the cellars are dressed stone, the ossuary walls stacked bones with lines of skulls, and the inspectors' passages
          // walled in dressed stone where they run (the fourth floor is bone everywhere, as it was)
          if (Q.st.name in PLACES)
            for (let k = 0; k < kind.length; k++)
              if (kind[k] && kind[k] !== 255) {
                const pl = Q.district(tx(k), ty(k)).place;
                if (pl === "cellars") kind[k] = noise(tx(k) * 0.11, ty(k) * 0.11, Q.S + 61) < 0.2 ? 1 : 3;
                else if (pl === "hagues") kind[k] = noise(tx(k) * 0.3, ty(k) * 0.3, Q.S + 63) < 0.15 ? 8 : 3;
                else if (pl === "tubes" || pl === "canyons" || pl === "braids" || pl === "joints") kind[k] = 1;
                else if (pl === "ossuary") kind[k] = noise(tx(k) * 0.5, ty(k) * 0.5, Q.S + 62) < 0.35 ? 7 : 5;
              }
          if (Q.st.ways)
            for (const f of fs)
              if (f.kind === "way") {
                const a = Math.max(0, Math.floor((f.b[0] - 1 - x0) / cell)),
                  b = Math.min(N - 1, Math.ceil((f.b[2] + 1 - x0) / cell)),
                  e = Math.max(0, Math.floor((f.b[1] - 1 - y0) / cell)),
                  g = Math.min(N - 1, Math.ceil((f.b[3] + 1 - y0) / cell));
                for (let j = e; j <= g; j++)
                  for (let i = a; i <= b; i++) {
                    const k = j * N + i;
                    if (kind[k] && kind[k] !== 255 && f.sdf(tx(k), ty(k)) < 0.9) kind[k] = 3;
                  }
              }
          // the crown's places are cut in rock of their own: inside a zone, only the place itself is open
          for (const f of fs)
            if (f.zone) {
              const a = Math.max(0, Math.floor((f.b[0] - x0) / cell)),
                b = Math.min(N - 1, Math.ceil((f.b[2] - x0) / cell)),
                e = Math.max(0, Math.floor((f.b[1] - y0) / cell)),
                g = Math.min(N - 1, Math.ceil((f.b[3] - y0) / cell)),
                dug = !(f.gate && shut.has(f.gate));
              for (let j = e; j <= g; j++)
                for (let i = a; i <= b; i++) {
                  const k = j * N + i,
                    X = tx(k),
                    Y = ty(k);
                  if (f.zone(X, Y) >= 0) continue;
                  if (dug && f.sdf(X, Y) < 0) {
                    kind[k] = 0;
                    continue;
                  }
                  kind[k] = f.wall === 5 ? (noise(X * 0.11, Y * 0.11, Q.S + 61) < 0.26 ? 7 : 5) : f.wall;
                }
            }
          // a hall's pillars are built of dry stone (concrete in the war), and its heaps are fallen roof
          for (const H of hs) {
            const a = Math.max(0, Math.floor((H.x - H.R * 1.25 - x0) / cell)),
              b = Math.min(N - 1, Math.ceil((H.x + H.R * 1.25 - x0) / cell)),
              e = Math.max(0, Math.floor((H.y - H.R * 1.25 - y0) / cell)),
              f = Math.min(N - 1, Math.ceil((H.y + H.R * 1.25 - y0) / cell));
            for (let j = e; j <= f; j++)
              for (let i = a; i <= b; i++) {
                const k = j * N + i;
                if (!kind[k] || kind[k] === 255) continue;
                const X = tx(k) - H.x,
                  Y = ty(k) - H.y;
                if (H.edge(X, Y) > -0.05) continue;
                const sym = H.walls;
                kind[k] = H.heaps.some(q => len(X - q.X, Y - q.Y) < q.r + 0.1)
                  ? 8
                  : sym === "concrete"
                    ? 6
                    : sym === "bone"
                      ? 5
                      : sym === "quarry"
                        ? 3
                        : 1;
              }
          }
          // what stands in the rooms is left standing when the rest was dug out
          for (const o of stood) {
            const P = PROPS[o.what],
              c = Math.cos(o.a),
              s = Math.sin(o.a),
              m = o.R + 0.1;
            const a = Math.max(0, Math.floor((o.x - m - x0) / cell)),
              b = Math.min(N - 1, Math.ceil((o.x + m - x0) / cell)),
              e = Math.max(0, Math.floor((o.y - m - y0) / cell)),
              f = Math.min(N - 1, Math.ceil((o.y + m - y0) / cell));
            for (let j = e; j <= f; j++)
              for (let i = a; i <= b; i++) {
                const k = j * N + i;
                if (kind[k] !== 0 || sd[k] >= 0) continue;
                const X = tx(k) - o.x,
                  Y = ty(k) - o.y;
                if (P.f(X * c + Y * s, -X * s + Y * c) < 0) kind[k] = o.k;
              }
          }
        }
        /* Below the top, the ground ends 20 m past the floor's box. A piece wholly further out than 24 m is never dug
           (above), but the tunnels are laid out to 38 m past the box; one that ran on into a solid piece had open
           ground on one side of the seam and deep rock on the other, and walking over it threw you about 5 m back
           (Ric, 2026-12-02: "there is an edge of the map btw when you pass it it teliprts yo back"). So everything
           past 20 m is rock, here as in the solid pieces beside it, and a tunnel ends against a wall like any other.
           What carries a way between floors is left open, as the pieces it crosses are dug. */
        if (li > 0) {
          const fill = st.walls === "concrete" ? 6 : st.walls === "bone" ? 5 : 1;
          const X0 = k => x0 + ((k % N) + 0.5) * cell,
            Y0 = k => y0 + (((k / N) | 0) + 0.5) * cell,
            kept = (X, Y) =>
              carry.some(c => {
                if (!c) return false;
                const ax = c.b.x - c.a.x,
                  ay = c.b.y - c.a.y,
                  t = Math.max(0, Math.min(1, ((X - c.a.x) * ax + (Y - c.a.y) * ay) / (ax * ax + ay * ay || 1)));
                return Math.hypot(X - c.a.x - ax * t, Y - c.a.y - ay * t) < 6;
              });
          if (!(x0 > st.box[0] - 20 && y0 > st.box[1] - 20 && x0 + size < st.box[2] + 20 && y0 + size < st.box[3] + 20))
            for (let k = 0; k < kind.length; k++)
              if (kind[k] === 0 && !inBox(li, X0(k), Y0(k), 20) && !kept(X0(k), Y0(k))) kind[k] = fill;
        }
        const cap = FAR / cell,
          ins = chamfer(i => kind[i] !== 0, N, N, cap),
          out = chamfer(i => kind[i] === 0, N, N, cap);
        const g = new Float32Array(N * N);
        for (let i = 0; i < g.length; i++) g[i] = (ins[i] > 0 ? ins[i] - 0.5 : 0.5 - out[i]) * cell;
        const f = g.slice(); // one light smoothing, so the walls are not stair steps
        for (let y = 1; y < N - 1; y++)
          for (let x = 1; x < N - 1; x++) {
            const i = y * N + x;
            f[i] =
              (g[i] * 4 +
                (g[i - 1] + g[i + 1] + g[i - N] + g[i + N]) * 2 +
                g[i - N - 1] +
                g[i - N + 1] +
                g[i + N - 1] +
                g[i + N + 1]) /
              16;
          }
        return { f, kind, neck: necks(f, N, N, cell, R) };
      }
      const key = (ci, cj) => (ci + 32768) * 65536 + (cj + 32768);
      function piece(ci, cj) {
        const k = key(ci, cj);
        if (k === lastK) return last;
        // kept in the order they were last used, so the ones dropped past 500 are the ones furthest behind, never the ground
        // underfoot (first made, first dropped had a long walk drop the pieces round you and dig them again)
        let p = pieces.get(k);
        if (!p) {
          p = make(ci, cj);
          pieces.set(k, p);
          if (pieces.size > 500) pieces.delete(pieces.keys().next().value);
        } else {
          pieces.delete(k);
          pieces.set(k, p);
        }
        lastK = k;
        last = p;
        return p;
      }
      const at = (arr, i, j) => {
        const ci = Math.floor(i / C),
          cj = Math.floor(j / C),
          p = piece(ci, cj);
        return p[arr][(j - cj * C + PAD) * N + i - ci * C + PAD];
      };
      /* The third man's mounds (mobs.js `tickMound`, Ric 2026-12-17): fresh earth heaped across a passage, a true wall while
         the red candle burns. Laid over the ground, never dug into a piece, so a piece stays what `piece` makes and the
         worker never hears of them; `heap` sets this floor's, `mound` is their distance (negative inside) and `mv` says
         when they changed, for the drawing. */
      let mounds = [],
        mv = 0;
      function mound(x, y) {
        let m = Infinity;
        for (const o of mounds) {
          const dx = x - o.x,
            dy = y - o.y,
            e = Math.hypot(dx, dy) - o.r - 0.07 * Math.sin(Math.atan2(dy, dx) * 5 + o.s);
          if (e < m) m = e;
        }
        return m;
      }
      function heap(list) {
        const same =
          list.length === mounds.length &&
          list.every(
            (o, i) => o.x === mounds[i].x && o.y === mounds[i].y && o.r === mounds[i].r && o.s === mounds[i].s
          );
        if (same) return false;
        mounds = list.map(o => ({ x: o.x, y: o.y, r: o.r, s: o.s }));
        mv++;
        return true;
      }
      /* How far the nearest wall is: positive in the open, negative inside stone (and a mound). */
      function dist(x, y) {
        const d = ground(x, y);
        return mounds.length ? Math.min(d, mound(x, y)) : d;
      }
      function ground(x, y) {
        const u = x / cell - 0.5,
          v = y / cell - 0.5,
          i = Math.floor(u),
          j = Math.floor(v),
          a = u - i,
          b = v - j,
          ci = Math.floor(i / C),
          cj = Math.floor(j / C),
          f = piece(ci, cj).f,
          k = (j - cj * C + PAD) * N + i - ci * C + PAD;
        return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + N] * (1 - a) + f[k + N + 1] * a) * b;
      }
      function away(x, y) {
        const e = cell * 0.75,
          dx = dist(x + e, y) - dist(x - e, y),
          dy = dist(x, y + e) - dist(x, y - e),
          l = Math.hypot(dx, dy) || 1;
        return [dx / l, dy / l];
      }
      /* How far a straight line gets before stone, up to `max`. */
      function ray(x, y, a, max) {
        const c = Math.cos(a),
          s = Math.sin(a);
        let t = 0;
        for (let n = 0; n < 400 && t < max; n++) {
          const d = dist(x + c * t, y + s * t);
          if (d < 0.02) return t;
          t += Math.max(0.03, d * 0.85);
        }
        return Math.min(t, max);
      }
      const tight = (x, y) => at("neck", Math.floor(x / cell), Math.floor(y / cell)) > 0;
      /* Make the next piece somebody at x, y will need, one at a time. */
      function ahead(x, y, r = 2) {
        const ci = Math.floor(x / cell / C),
          cj = Math.floor(y / cell / C);
        for (let q = 0; q <= r; q++)
          for (let j = -q; j <= q; j++)
            for (let i = -q; i <= q; i++)
              if (Math.max(Math.abs(i), Math.abs(j)) === q && !pieces.has(key(ci + i, cj + j))) {
                piece(ci + i, cj + j);
                return true;
              }
        return false;
      }
      /* For digging somewhere else (a browser's worker, rules/digger.js): which pieces round x, y are not made yet,
         nearest first, as [ci, cj]; and taking one made elsewhere. A piece is the same wherever it is made, from the
         seed, the floor and which gates are open, so one put here is the one `piece` would have made; `version` says
         whether a gate moved while it was being made, and then it is thrown away. */
      function want(x, y, r = 2) {
        const ci = Math.floor(x / cell / C),
          cj = Math.floor(y / cell / C),
          out = [];
        for (let q = 0; q <= r; q++)
          for (let j = -q; j <= q; j++)
            for (let i = -q; i <= q; i++)
              if (Math.max(Math.abs(i), Math.abs(j)) === q && !pieces.has(key(ci + i, cj + j)))
                out.push([ci + i, cj + j]);
        return out;
      }
      function put(ci, cj, p, v) {
        const k = key(ci, cj);
        if (v !== version || pieces.has(k)) return false;
        pieces.set(k, p);
        if (pieces.size > 500) pieces.delete(pieces.keys().next().value);
        return true;
      }
      /* What the seed put down here: shafts, and what stands in the rooms. */
      function around(x, y, r) {
        const o = [];
        for (const s of shafts(x - r, y - r, x + r, y + r))
          if (Math.hypot(s.x - x, s.y - y) < r && (!known(s.x, s.y) || s.sheet))
            o.push({ kind: "well", id: s.id, x: s.x, y: s.y, to: s.to, down: s.to > li, sheet: !!s.sheet });
        for (let j = Math.floor((y - r - 12) / G); j <= Math.floor((y + r + 12) / G); j++)
          for (let i = Math.floor((x - r - 12) / G); i <= Math.floor((x + r + 12) / G); i++) {
            const t = Q.thing(i, j);
            if (t && Math.hypot(t.x - x, t.y - y) < r + t.R && !known(t.x, t.y)) o.push({ kind: "prop", ...t });
          }
        for (let J = Math.floor((y - r - 70) / HG); J <= Math.floor((y + r + 70) / HG); J++)
          for (let I = Math.floor((x - r - 70) / HG); I <= Math.floor((x + r + 70) / HG); I++) {
            const H = Q.hall(I, J);
            if (!H || len(H.x - x, H.y - y) > r + H.R * 1.3) continue;
            for (const t of H.things) if (len(t.x - x, t.y - y) < r + t.R) o.push({ kind: "prop", ...t });
          }
        for (let j = Math.floor((y - r - 14) / G); j <= Math.floor((y + r + 14) / G); j++)
          for (let i = Math.floor((x - r - 14) / G); i <= Math.floor((x + r + 14) / G); i++)
            for (const t of Q.litter(i, j))
              if (len(t.x - x, t.y - y) < r + t.R && !known(t.x, t.y)) o.push({ kind: "prop", ...t });
        if (src.w) {
          const D = 2.6;
          for (let j = Math.floor((y - r) / D); j <= Math.floor((y + r) / D); j++)
            for (let i = Math.floor((x - r) / D); i <= Math.floor((x + r) / D); i++) {
              if (h32(i, j, Q.S + 200) >= 0.1) continue;
              const px = (i + h32(i, j, Q.S + 201)) * D,
                py = (j + h32(i, j, Q.S + 202)) * D;
              if (len(px - x, py - y) > r || !known(px, py) || ground(px, py) < 0.3) continue;
              // nothing of this lies in one of the King's Crown's places (Ric, 2026-12-04: "Rubbish and trash is in the way of the innocents wall")
              if (Q.features(px - 0.5, py - 0.5, px + 0.5, py + 0.5).some(f => f.kind === "crown")) continue;
              o.push({
                kind: "prop",
                ...Q.make1(
                  pick(SETS.sheet, h32(i, j, Q.S + 203)),
                  px,
                  py,
                  h32(i, j, Q.S + 204) * 6.2832,
                  `${li}:s${i},${j}`,
                  h32(i, j, Q.S + 205)
                )
              });
            }
        }
        for (const f of Q.features(x - r - 2, y - r - 2, x + r + 2, y + r + 2)) {
          if (f.gate && shut.has(f.gate)) continue;
          for (const t of f.things)
            if (len(t.x - x, t.y - y) < r + t.R && (!known(t.x, t.y) || t.sheet)) o.push({ kind: "prop", ...t });
        }
        if (li === 0) for (const t of chests0) if (len(t.x - x, t.y - y) < r + t.R) o.push({ kind: "prop", ...t });
        if (li === END.level && Math.hypot(END.x - x, END.y - y) < r + 2)
          o.push({
            kind: "prop",
            what: "end",
            x: END.x,
            y: END.y,
            a: 0.6,
            k: 0,
            R: 1,
            light: PROPS.end.light,
            id: "end",
            level: li,
            s: 0.5
          });
        return o.filter(t => !t.what || !PROPS[t.what] || !PROPS[t.what].off);
      }
      /* The crossings near a spot, where they truly lie: for whatever the game puts down. */
      function crossings(x, y, r) {
        const o = [];
        for (let j = Math.floor((y - r - 12) / G); j <= Math.floor((y + r + 12) / G); j++)
          for (let i = Math.floor((x - r - 12) / G); i <= Math.floor((x + r + 12) / G); i++) {
            const a = Q.node(i, j);
            if (!a.on) continue;
            const c = Q.lies(a.x, a.y);
            if (Math.hypot(c[0] - x, c[1] - y) < r && !known(c[0], c[1]))
              o.push({ i, j, x: c[0], y: c[1], room: a.room, thing: Q.thing(i, j) });
          }
        for (const f of Q.features(x - r, y - r, x + r, y + r))
          if (f.kind === "way")
            for (let q = 0; q * 12 < f.L; q++) {
              const t = (q * 12 + 6) / f.L;
              if (t > 1) break;
              const px = f.x0 + (f.x1 - f.x0) * t,
                py = f.y0 + (f.y1 - f.y0) * t;
              if (Math.hypot(px - x, py - y) < r && !known(px, py))
                o.push({ i: 50000 + f.n, j: q, x: px, y: py, room: 0, thing: null });
            }
        return o;
      }
      levels0.push({ unknownAt: (x, y) => !known(x, y) });
      return {
        name: st.name,
        index: li,
        style: st,
        cell,
        src,
        downs,
        low: (x, y) => Q.low(x, y),
        known,
        dist,
        heap,
        mound,
        get mv() {
          return mv;
        },
        /* the ground was changed by hand (the tutorial's door, page/tutorial.js): the picture reads it again */
        redrawn: () => void mv++,
        away,
        ray,
        tight,
        at,
        piece,
        make,
        ahead,
        want,
        put,
        around,
        crossings,
        carry,
        Q,
        gate,
        shut,
        get version() {
          return version;
        },
        get made() {
          return pieces.size;
        }
      };
    });
    return levels;
  }

  /* How much tunnel there is, level by level, in metres: every joined pair of
     crossings, measured along the ground as it truly lies. Asked of the seed
     alone; nothing is dug to answer it. */
  function survey(seed, level) {
    const Q = quarry(seed, level),
      st = LEVELS[level],
      G = st.G,
      b = st.box;
    let m = (st.km || 0) * 1000,
      links = 0,
      rooms = 0;
    for (let j = Math.floor(b[1] / G) - 1; j <= Math.ceil(b[3] / G); j++)
      for (let i = Math.floor(b[0] / G) - 1; i <= Math.ceil(b[2] / G); i++) {
        const a = Q.node(i, j);
        if (!a.on) continue;
        if (a.room) rooms++;
        for (const [k, n] of [
          [0, Q.node(i + 1, j)],
          [1, Q.node(i, j + 1)],
          [2, Q.node(i + 1, j + 1)]
        ]) {
          const l = Q.link(a, n, k);
          if (!l) continue;
          links++;
          const dx = n.x - a.x,
            dy = n.y - a.y,
            L = Math.hypot(dx, dy),
            mx = (a.x + n.x) / 2 - (dy / L) * l.bend,
            my = (a.y + n.y) / 2 + (dx / L) * l.bend;
          const p = Q.lies(a.x, a.y),
            q = Q.lies(mx, my),
            r = Q.lies(n.x, n.y);
          m += Math.max(
            0,
            Math.hypot(q[0] - p[0], q[1] - p[1]) +
              Math.hypot(r[0] - q[0], r[1] - q[1]) -
              (a.room || a.r) -
              (n.room || n.r)
          );
        }
      }
    for (const f of Q.features()) m += f.metres;
    return { metres: m, links, rooms };
  }
  /* Every shaft from level n down, and the crossings of a level and how they
     join: enough to ask whether the bottom can be reached from the top without
     digging anything. */
  function plan(seed, level) {
    const Q = quarry(seed, level),
      st = LEVELS[level],
      G = st.G,
      b = st.box,
      nodes = new Map(),
      k2 = (i, j) => i * 100003 + j;
    for (let j = Math.floor(b[1] / G) - 1; j <= Math.ceil(b[3] / G); j++)
      for (let i = Math.floor(b[0] / G) - 1; i <= Math.ceil(b[2] / G); i++) {
        const a = Q.node(i, j);
        if (a.on) nodes.set(k2(i, j), { a, to: [] });
      }
    for (const { a, to } of nodes.values())
      for (const [k, di, dj] of [
        [0, 1, 0],
        [1, 0, 1],
        [2, 1, 1]
      ]) {
        const n = nodes.get(k2(a.i + di, a.j + dj));
        if (n && Q.link(a, n.a, k)) {
          to.push(k2(a.i + di, a.j + dj));
          n.to.push(k2(a.i, a.j));
        }
      }
    const shafts = [];
    for (let j = Math.floor(b[1] / SG); j <= Math.ceil(b[3] / SG); j++)
      for (let i = Math.floor(b[0] / SG); i <= Math.ceil(b[2] / SG); i++) {
        const s = shaftAt(seed, level, i, j);
        if (s) shafts.push(s);
      }
    return { Q, nodes, shafts, key: k2 };
  }
  /* One map, always the same (Ric, 2026-12-01: "i want the maps to be the same always so someone can learn areas to
     go"). Whatever seed a game has, the ground is this one; the game's seed still decides everything else. */
  const GROUND = 1859;
  return {
    CROWN,
    create: (map, seed, R) => create(map, GROUND, R),
    survey: (s, l) => survey(GROUND, l),
    plan: (s, l) => plan(GROUND, l),
    shaftAt: (s, ...a) => shaftAt(GROUND, ...a),
    main: (s, ...a) => main(GROUND, ...a),
    lastWays: () => lastWays(GROUND),
    GROUND,
    PLACES,
    SHAPED,
    shapeAt,
    FAR,
    C,
    PAD,
    N,
    UNKNOWN,
    SG,
    HG,
    CG,
    LEVELS,
    PROPS,
    SETS,
    DISTRICTS,
    KINDS,
    END,
    h32,
    noise
  };
});
