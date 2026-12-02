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
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.CatacombsGround = factory();
})(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const C = 96, PAD = 36, N = C + PAD * 2, FAR = 4;        // cells to a piece, the margin it is worked out with
  const UNKNOWN = 9;
  const SG = 13;                                          // the lattice shafts are dug on, on every level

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
    { name: "upper", bare: true, km: 5.4, G: 13, room: 0, roomR: [2.6, 3.2], pillars: 3, link: [0, 0, 0], warp: 1, walls: "quarry", look: 0, down: 0, box: [19, 17, 294, 215], props: "cata", small: 0, tags: .34, hall: 0, litter: 0 },
    { name: "lower", mix: "old", share: .45, G: 13, room: .13, roomR: [2.6, 3.2], pillars: 2.6, link: [.70, .70, .20], warp: 1, walls: "quarry", look: 0, down: .016, box: [-235, -195, 549, 429], props: "cata", small: .04, tags: .26, hall: .5, litter: .3, find: .75 },
    { name: "flooded", mix: "war", share: .36, G: 14, room: .13, roomR: [2.6, 2.6], pillars: 3.2, link: [.68, .68, .14], warp: 1.1, walls: "wet", look: 0, down: 0, box: [-30, -45, 552, 455], props: "wet", small: .03, tags: .16, hall: .42, litter: .22, find: 1.6 },
    { name: "underneath", G: 18, room: .52, roomR: [2.8, 2.6], pillars: 0, link: [.66, .66, .18], warp: .35, walls: "bone", look: 3, down: 0, box: [235, 125, 525, 405], props: "wrong", small: .10, tags: .14, hall: .6, litter: .25 }
  ];
  /* The end of it: the far side of the bottom level. Three ways down to it and no more, all on the near side. */
  const END = { level: 3, x: 484, y: 366, r: 9.5 }, LAST = 3;
  const smooth = (a, b, v) => { const t = Math.max(0, Math.min(1, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
  const WALLS = { cata: "quarry", old: "old", wet: "wet", war: "concrete", wrong: "bone" };

  /* Things that stand in the rooms. `k` is what they are made of in the ground
     (0: nothing, you walk over it; 5 bones; 3 dry stone; 10 carved rock; 11 a
     made thing), `f` their footprint (metres, x along their facing), `R` how far
     they reach, `light` what light they give. */
  const len = Math.hypot, sq = (x, y, a, b, r = 0) => { const u = Math.abs(x) - a + r, v = Math.abs(y) - b + r; return len(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r; };
  const PROPS = {
    gisant: { k: 10, f: (x, y) => sq(x, y, 1.02, .44, .06), R: 1.12 },            // a figure lying on a tomb
    angel: { k: 10, f: (x, y) => Math.min(len(x, y) - .3, sq(x + .08, y, .16, .6, .08)), R: .64 },
    castle: { k: 10, f: (x, y) => sq(x, y, .86, .66, .04), R: 1.1 },              // a fortress carved small, as the quarrymen did
    quarryman: { k: 10, f: (x, y) => len(x, y) - .34, R: .42 },
    face: { k: 10, f: (x, y) => len(x, y) - .52, R: .56 },                        // a pillar left standing, with a face cut in it
    skulls: { k: 5, f: (x, y) => len(x, y) - .56, R: .58 },                       // a barrel of bones
    heart: { k: 5, f: (x, y) => { x = -x * .9; const a = Math.abs(y); return Math.min(len(x + .12, a - .28) - .36, sq(x - .28, 0, .32, .001) + Math.abs(y) * .9 - .32 + x * .2); }, R: .9 },
    cairn: { k: 3, f: (x, y) => len(x, y) - .5, R: .52 },
    table: { k: 11, f: (x, y) => sq(x, y, 1.32, .4, .03), R: 1.95 },
    piano: { k: 11, f: (x, y) => sq(x, y, .74, .36, .04), R: .86 },
    door: { k: 11, f: (x, y) => sq(x, y, .15, .6, .01), R: .64 },      // as thick as its frame, or the walls' smoothing would rub it out               // a door, in its frame, standing by itself
    bath: { k: 11, f: (x, y) => sq(x, y, .82, .38, .2), R: .9 },
    tv: { k: 11, f: (x, y) => sq(x, y, .22, .26, .02), R: .36, light: { r: 3.4, i: .62, c: 1 } },
    lamp: { k: 11, f: (x, y) => len(x, y) - .17, R: .26, light: { r: 4.4, i: .9, c: 0 } },
    mannequin: { k: 11, f: (x, y) => len(x, y) - .2, R: .3 },
    clock: { k: 11, f: (x, y) => sq(x, y, .22, .3, .02), R: .36 },             // a grandfather clock
    chairs: { k: 0, R: 1.9 },                                                     // a ring of chairs, facing in
    candles: { k: 0, R: .45, light: { r: 2.6, i: .72, c: 2 } },
    shoes: { k: 0, R: .5 }, bottles: { k: 0, R: .4 }, bike: { k: 0, R: .95 }, phone: { k: 0, R: .3 }, chair: { k: 0, R: .36 },
    steps: { k: 0, R: .9 },                                                       // steps down into the floor, and the floor under them
    // pictures on the floor; `d` is which one, in the picture's paint box
    eye: { d: 0, R: 1.9 }, spiral: { d: 1, R: 1.9 }, sun: { d: 2, R: 1.9 }, chalk: { d: 3, R: 1.9 }, hopscotch: { d: 4, R: 1.9 }, rose: { d: 5, R: 1.9 }, wave: { d: 6, R: 1.9 }, hole: { d: 7, R: 1.9 },
    end: { k: 0, R: 1, light: { r: 6, i: 1, c: 3 } },
    // what people leave down here, and what the quarrymen did (Ric, 2026-11-30: "chests beds trash
    // look at what is in catacombs"): mattresses and camps where people sleep the night, rubbish,
    // tools and carts of the old workings, benches cut in the rock
    mattress: { k: 0, R: 1.05, search: "mattress" }, sleepingbag: { k: 0, R: 1, search: "sleepingbag" }, camp: { k: 0, R: 1.7, light: { r: 2.8, i: .62, c: 2 } }, trash: { k: 0, R: .75, search: "trash" }, cans: { k: 0, R: .4 },
    paper: { k: 0, R: .4 }, rags: { k: 0, R: .4 }, rubble: { k: 0, R: .55 }, bones: { k: 0, R: .8 }, skull: { k: 0, R: .16 }, spray: { k: 0, R: .14 }, stub: { k: 0, R: .2 },
    barrel: { k: 11, f: (x, y) => len(x, y) - .3, R: .32, search: "barrel" }, bucket: { k: 0, R: .2, search: "bucket" }, rope: { k: 0, R: .4 }, helmet: { k: 0, R: .18 }, ladder: { k: 0, R: 1.4 }, stove: { k: 0, R: .25 },
    cart: { k: 11, f: (x, y) => sq(x, y, .62, .38, .04), R: .95, search: "cart" }, bench: { k: 10, f: (x, y) => sq(x, y, .95, .22, .03), R: 1 },
    // what can be searched through, and so the only places a weapon can be found. Barrels, buckets, carts,
    // rubbish, mattresses and sleeping bags joined the five on 2026-12-01 (Ric chose "add containers": things
    // something could really be kept in or under)
    crate: { k: 11, f: (x, y) => sq(x, y, .32, .32, .02), R: .46, search: "crate" }, chest: { k: 11, f: (x, y) => sq(x, y, .45, .28, .03), R: .55, search: "chest" },
    body: { k: 0, R: 1, search: "body" }, skeleton: { k: 0, R: 1, search: "skeleton" }, bag: { k: 0, R: .36, search: "bag" },
    paint: { d: -1, R: 1.9 }                                                       // a picture on the floor, any of them
  };
  /* What each kind of level puts in its rooms, by weight, and at its crossings. */
  /* `room` for rooms at crossings, `small` for plain crossings, `hall` for the big halls, `litter`
     for what lies along every tunnel. Searchable things are rare in all of them, on purpose. */
  const SETS = {
    cata: { room: { gisant: 2, angel: 2, castle: 1, skulls: 2, face: 1, table: 2, chairs: 1, candles: 3, bottles: 2, eye: 1, spiral: 1, sun: 1, wave: 1, rose: 1, tv: 1, lamp: 1, chest: .6, crate: .8, mattress: 2, camp: 2, trash: 1.5, bench: 1.5, skeleton: .5, body: .25, paint: 3 },
      small: { candles: 4, bottles: 3, shoes: 1, chair: 1, cans: 3, trash: 1, stub: 2, paint: 1.5, rubble: 1 },
      hall: { camp: 4, mattress: 3, sleepingbag: 2, trash: 4, cans: 3, bottles: 3, chest: 1, crate: 1.5, barrel: 2, bench: 3, gisant: 1, angel: 1, castle: 1, skulls: 2, table: 1.5, chairs: 1, candles: 3, skeleton: .8, body: .4, bag: .6, cart: 1, paint: 5, eye: 1, sun: 1, wave: 1, spray: 2, helmet: 1, rope: 1, ladder: 1, bucket: 1, stove: 1, rubble: 2, bones: 2, face: 1 },
      litter: { cans: 2, bottles: 2, paper: 3, rubble: 6, stub: 3, rags: 1.5, spray: 1, trash: .4, bones: 1.5, skull: .6, rope: .6, helmet: .3, bucket: .4, skeleton: .2, body: .06, bag: .15, paint: .9, shoes: .3 } },
    old: { room: { quarryman: 3, cairn: 3, face: 2, skulls: 2, gisant: 1, candles: 1, steps: 1, rose: 1, cart: 1, ladder: 1, bucket: 1, helmet: 1, skeleton: .6, chest: .4, crate: .4, paint: 1, bench: 1 },
      small: { candles: 1, bottles: 1, rubble: 3, bones: 1, helmet: .5, bucket: .5 },
      hall: { quarryman: 3, cairn: 3, face: 2, skulls: 2, gisant: 1, cart: 3, ladder: 2, bucket: 2, rope: 2, helmet: 2, crate: 1.5, chest: .8, bench: 2, skeleton: 1.2, bones: 3, rubble: 4, candles: 1, steps: 1, rose: 1, bag: .4, paint: 1 },
      litter: { rubble: 8, bones: 3, skull: 1, helmet: .6, bucket: .4, rope: .6, stub: 1, rags: .5, skeleton: .3, bag: .08, paper: .4, paint: .3 } },
    wet: { room: { bath: 2, piano: 2, door: 2, chairs: 1, lamp: 2, mannequin: 1, clock: 1, crate: .8, barrel: 2, chest: .4, trash: 1, body: .4, paint: .5 },
      small: { shoes: 1, bottles: 1, chair: 1, barrel: 0, rags: 1, cans: 1 },
      hall: { bath: 2, piano: 2, door: 2, chairs: 1, lamp: 2, mannequin: 2, clock: 1, barrel: 3, crate: 1.5, trash: 3, bottles: 2, chest: .7, body: .5, skeleton: .5, shoes: 2, bag: .4, bench: 1 },
      litter: { bottles: 3, paper: 1, rubble: 3, cans: 2, rags: 2, trash: 1, shoes: .6, body: .08, skeleton: .15, bag: .1 } },
    war: { room: { table: 3, door: 1, bike: 2, phone: 2, chairs: 1, tv: 1, lamp: 1, clock: 1, crate: 1.5, chest: .6, barrel: 1, mattress: 1, helmet: 1, stove: 1, skeleton: .3, paint: .5 },
      small: { phone: 1, chair: 2, bottles: 1, paper: 2, helmet: 1 },
      hall: { table: 3, chairs: 2, bike: 3, phone: 2, tv: 1, lamp: 2, clock: 1, crate: 3, chest: 1.2, barrel: 3, mattress: 3, helmet: 3, stove: 2, bucket: 2, rope: 1, trash: 2, skeleton: .8, body: .3, bag: .4, door: 1 },
      litter: { paper: 4, helmet: 1, cans: 2, rubble: 2, bucket: .5, rope: .5, rags: 1, skeleton: .2, bag: .1, bottles: 1 } },
    wrong: { room: { heart: 2, chairs: 3, door: 3, mannequin: 2, piano: 1, lamp: 2, tv: 2, phone: 1, clock: 2, hopscotch: 2, chalk: 2, hole: 2, steps: 2, bath: 1, shoes: 1, candles: 1, mattress: 1, skeleton: .7, body: .3, paint: 2, sleepingbag: 1 },
      small: { shoes: 3, chair: 2, phone: 1, candles: 1, bones: 1, skull: 1 },
      hall: { heart: 2, chairs: 3, door: 3, mannequin: 3, piano: 2, lamp: 2, tv: 2, phone: 2, clock: 2, hopscotch: 1, chalk: 2, hole: 2, steps: 2, bath: 1, shoes: 3, candles: 1, mattress: 2, skeleton: 1.4, bones: 2, paint: 3, bag: .5, chest: .7 },
      litter: { shoes: 2, bones: 2, skull: 1, paper: 1, phone: .4, chair: .6, rags: 1, skeleton: .3, bag: .12, paint: 1, stub: 1 } },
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
  const EDGE = 1.0;    // m of dry-stone wall where a tunnel on the top level's map runs off it (see `make`)
  const SLACK = .16;   // m added to each side of a lattice tunnel (see `dig`)
  const SEARCH = { skeleton: .2, body: .05, bag: .12 };
  const SHEET_CHESTS = 6;   // chests on the top level, which is the surveyed sheet (see `chests0` in `create`)
  // what lies along a tunnel, so fits in a narrow one: anything else too big for it is swapped for something small
  const ALONG = { skeleton: 1, body: 1, bag: 1 };
  const DISTRICTS = {
    // the ways cataphiles take between rooms: some tags, candle stubs, the odd bottle. Not much rubbish
    trodden: { n: 1, tg: 1.5, old: .25, litter: { stub: 5, rubble: 4, bottles: 2, paper: 2, cans: 1.5, spray: 1, paint: 1, ...SEARCH } },
    // where they meet: frescoes and tags on everything, candles, bottles, and rubbish nobody has cleared yet
    rooms: { n: 2.6, tg: 3.4, old: 0, small: 2, litter: { bottles: 6, stub: 5, spray: 3, cans: 4, trash: 2, paint: 4, paper: 2, ...SEARCH },
      hall: { candles: 6, bottles: 4, paint: 8, spray: 3, chairs: 2, table: 2, bench: 4, trash: 2, cans: 2, eye: 1, sun: 1, wave: 1, rose: 1, spiral: 1, angel: 1, face: 1, castle: 1, tv: 1, lamp: 1, crate: 1, chest: .5, skeleton: .3, bag: .5 } },
    // the far galleries nobody comes to: bare stone, and only the inspectors' dates on the walls
    remote: { n: .12, tg: .45, old: 1, small: .15, litter: { rubble: 5, bones: .5, stub: .5, ...SEARCH },
      hall: { rubble: 4, cairn: 1, bench: .5, skeleton: .6, chest: .3 } },
    // a pocket of bones somebody walled up and somebody else opened
    bones: { n: 2.4, tg: .2, old: .8, small: .5, litter: { bones: 8, skull: 3, stub: .6, skeleton: .5, body: .03, bag: .05 },
      hall: { bones: 6, skulls: 5, gisant: 2, skeleton: 2, candles: 1, cairn: 1, angel: 1, chest: .5, bag: .3 } },
    // standing water: what it carried and left on the dry places
    wet: { n: .9, tg: .5, old: .6, wet: 1, litter: { bottles: 3, rags: 3, shoes: 2, paper: 1, cans: 1, trash: .8, ...SEARCH },
      hall: { barrel: 3, bottles: 3, shoes: 2, rags: 2, crate: 1, chest: .4, body: .4, bag: .4 } },
    // consolidation work: walls of dry stone, rubble, the quarrymen's tools, heaps where the roof came down
    work: { n: 1.4, tg: .4, old: .9, litter: { rubble: 8, helmet: 2, bucket: 1.2, rope: 2, stub: 1, ...SEARCH },
      hall: { cart: 4, ladder: 3, bucket: 3, rope: 3, helmet: 3, rubble: 6, crate: 2, chest: .8, quarryman: 2, bench: 1, skeleton: .8, bag: .3 } },
    // people who stay down for days: mattresses, sleeping bags, a stove, and the rubbish of staying
    camp: { n: 2.2, tg: 1.8, old: .2, litter: { cans: 5, bottles: 3, trash: 3, rags: 2, paper: 2, stub: 2, mattress: 1, sleepingbag: 1, shoes: .5, bag: .3, body: .08, skeleton: .05 },
      hall: { camp: 6, mattress: 5, sleepingbag: 4, trash: 5, cans: 4, bottles: 3, stove: 2, crate: 1.5, chest: .6, bag: .8, barrel: 1, chairs: 1, table: 1, candles: 2, paint: 2, body: .3, skeleton: .3 } },
    // a shelter dug for the war: benches, helmets, the doors that were never shut
    shelter: { n: .9, tg: .6, old: .5, litter: { paper: 3, helmet: 2, bottles: 1, bucket: 1, chalk: .6, ...SEARCH },
      hall: { bench: 6, table: 2, chairs: 2, helmet: 3, door: 2, lamp: 1, phone: 1, clock: 1, crate: 1, chest: .5, skeleton: .5, bag: .4 } },
    // the war level's own
    office: { n: 1, tg: .7, old: .3, litter: { paper: 7, phone: 1, helmet: 1, chair: 1, bottles: .6, trash: .5, ...SEARCH },
      hall: { table: 5, chairs: 4, phone: 3, lamp: 2, clock: 2, tv: 1, bike: 2, crate: 1, chest: .8, skeleton: .5, bag: .4 } },
    store: { n: .8, tg: .5, old: .3, litter: { rubble: 2, paper: 2, rope: 2, bucket: 2, helmet: 1, ...SEARCH },
      hall: { crate: 6, barrel: 6, chest: 2, mattress: 2, stove: 2, helmet: 2, bucket: 2, rope: 1, bike: 1, skeleton: .5, bag: .5 } },
    // the bottom: whole districts of one wrong thing
    shoes: { n: 3.5, tg: .4, old: 0, litter: { shoes: 10, ...SEARCH }, hall: { shoes: 10, chairs: 1, mannequin: 1, skeleton: 1, bag: .5, chest: .5 } },
    chairs: { n: 2, tg: .3, old: 0, litter: { chair: 6, phone: 1, ...SEARCH }, hall: { chairs: 8, chair: 4, table: 2, piano: 1, clock: 1, skeleton: 1, chest: .5 } },
    doors: { n: 1, tg: .6, old: 0, litter: { paper: 2, chalk: 1, stub: 1, ...SEARCH }, hall: { door: 8, steps: 3, hole: 2, hopscotch: 1, chalk: 2, skeleton: 1, chest: .5 } }
  };
  // which districts each kind of level has, by weight
  /* The painting is on the walls (Ric, 2026-11-30: "The graphite should mainly be on the walls"). A picture on the
     floor (anything with a `d`) is kept but rare: every list, the level's own and each district's, weighs it at
     FLOOR of what it says. */
  const FLOOR = .12;
  for (const set of [...Object.values(SETS).flatMap(v => "room" in v ? Object.values(v) : [v]), ...Object.values(DISTRICTS).flatMap(D => [D.litter, D.hall])])
    if (set && typeof set === "object") for (const k in set) if (PROPS[k] && PROPS[k].d != null) set[k] *= FLOOR;
  const KINDS = {
    cata: { remote: 4, trodden: 4, work: 2, rooms: 1.4, wet: 1, camp: .5, shelter: .4, bones: .35 },
    old: { remote: 5, work: 4, trodden: 1, wet: 1, bones: .5 },
    wet: { remote: 3, trodden: 1, work: 1, bones: .3 },
    war: { office: 3, store: 2, remote: 2, trodden: 1 },
    wrong: { remote: 2, shoes: 1.5, chairs: 1.5, doors: 1.5, bones: 1 }
  };
  const HG = 140;                                                                 // the lattice the big halls are on

  function bytes(b64) {
    if (typeof atob === "function") { const s = atob(b64), a = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a; }
    return new Uint8Array(Buffer.from(b64, "base64"));
  }
  function unpack(src) {
    const kind = new Uint8Array(src.w * src.h), raw = bytes(src.rle || "");
    for (let i = 0, p = 0; p < raw.length;) { const k = raw[p++]; let n = 0, s = 0, b; do { b = raw[p++]; n |= (b & 127) << s; s += 7; } while (b & 128); kind.fill(k, i, i + n); i += n; }
    return kind;
  }
  /* Distance, in cells, from every cell to the nearest one that `is` true. */
  function chamfer(is, w, h, cap) {
    const d = new Float32Array(w * h), D = Math.SQRT2;
    for (let i = 0; i < d.length; i++) d[i] = is(i) ? 0 : cap;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; let v = d[i]; if (!v) continue;
      if (x) v = Math.min(v, d[i - 1] + 1);
      if (y) { v = Math.min(v, d[i - w] + 1); if (x) v = Math.min(v, d[i - w - 1] + D); if (x < w - 1) v = Math.min(v, d[i - w + 1] + D); }
      d[i] = v;
    }
    for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) {
      const i = y * w + x; let v = d[i]; if (!v) continue;
      if (x < w - 1) v = Math.min(v, d[i + 1] + 1);
      if (y < h - 1) { v = Math.min(v, d[i + w] + 1); if (x < w - 1) v = Math.min(v, d[i + w + 1] + D); if (x) v = Math.min(v, d[i + w - 1] + D); }
      d[i] = v;
    }
    return d;
  }
  /* The squeezes: ground too narrow for shoulders (0.5 m and a little) that a
     body side on (0.28 m) still passes, and that leads somewhere. The slack
     beside a wall and the points of sharp corners are not squeezes. */
  function necks(f, w, h, cell, R) {
    const B = R.roomy, T = R.thin, out = new Uint8Array(w * h);
    const far = chamfer(i => f[i] >= B, w, h, 40), seen = new Uint8Array(w * h), slack = (B - T) / cell + .6;
    const is = i => f[i] >= T && f[i] < B && far[i] > slack, N8 = [1, -1, w, -w, w + 1, w - 1, -w + 1, -w - 1], inn = i => i > w && i < w * h - w && i % w > 0 && i % w < w - 1;
    for (let s = w + 1; s < w * h - w - 1; s++) {
      if (seen[s] || !inn(s) || !is(s)) continue;
      const q = [s], all = new Set([s]); seen[s] = 1;
      for (let n = 0; n < q.length; n++) for (const d of N8) { const i = q[n] + d; if (inn(i) && !seen[i] && is(i)) { seen[i] = 1; q.push(i); all.add(i); } }
      let ring = q.slice(); const core = q.length;
      for (let k = 0; k < Math.ceil(slack) + 1; k++) { const nx = []; for (const c of ring) for (const d of N8) { const i = c + d; if (inn(i) && f[i] >= T && f[i] < B && !all.has(i)) { all.add(i); nx.push(i); } } ring = nx; }
      const mouth = new Set(); for (const c of all) for (const d of N8) if (f[c + d] >= B) mouth.add(c + d);
      let ways = 0; const left = new Set(mouth);
      while (left.size) { ways++; const st = [left.values().next().value]; left.delete(st[0]); while (st.length) { const c = st.pop(); for (let dy = -2; dy <= 2; dy++) for (let dx = -2; dx <= 2; dx++) { const i = c + dy * w + dx; if (left.has(i)) { left.delete(i); st.push(i); } } } }
      if (ways >= 2 || (ways === 1 && core * cell * cell > .25)) for (const c of all) out[c] = 1;
    }
    return out;
  }

  const h32 = (a, b, c) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647 + 1013904223) | 0; h = Math.imul(h ^ (h >>> 13), 1274126177); h = Math.imul(h ^ (h >>> 16), 1911520717); return ((h ^ (h >>> 15)) >>> 0) / 4294967296; };
  function noise(x, y, s) {
    const i = Math.floor(x), j = Math.floor(y); let u = x - i, v = y - j; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
    return (h32(i, j, s) * (1 - u) + h32(i + 1, j, s) * u) * (1 - v) + (h32(i, j + 1, s) * (1 - u) + h32(i + 1, j + 1, s) * u) * v;
  }
  const pick = (set, t) => { let all = 0; for (const k in set) all += set[k]; let x = t * all; for (const k in set) { x -= set[k]; if (x < 0) return k; } return null; };
  const inBox = (L, x, y, m = 0) => { const b = LEVELS[L].box; return x >= b[0] - m && y >= b[1] - m && x <= b[2] + m && y <= b[3] + m; };

  /* Where a shaft goes from level n down to n+1: on its own lattice, the same
     place on both. Level 0's are where they always were. */
  function shaftAt(seed, n, i, j) {
    if (n < 0 || n >= LEVELS.length - 1) return null; if (n === END.level - 1) return lastWays(seed).find(s => s.i === i && s.j === j) || null; const s = seed * 7 + 50 + (n ? 1000 + n * 10 : 0);
    if (h32(i, j, s) >= LEVELS[n].down) return null;
    const x = (i + .3 + .4 * h32(i, j, s + 1)) * SG, y = (j + .3 + .4 * h32(i, j, s + 2)) * SG;
    return inBox(n, x, y, -8) && inBox(n + 1, x, y, -25) ? { x, y, n, id: `w${n}:${i},${j}` } : null;
  }

  /* The crossings of a level that join up: its biggest piece, as keys. A shaft comes out at one of them, never in
     a pocket nobody can walk out of. */
  const mains = new Map();
  function main(seed, level, Q) {
    const key = seed + ":" + level + (Q.sheet ? "s" : ""); if (mains.has(key)) return mains.get(key);
    const b = LEVELS[level].box, G = Q.G, at = new Map(), rock = (x, y) => Q.sheet && Q.sheet(x, y), K = (i, j) => i * 100003 + j, to = new Map(), join = (a, c) => { (to.get(a) || to.set(a, []).get(a)).push(c); (to.get(c) || to.set(c, []).get(c)).push(a); };
    for (let j = Math.floor(b[1] / G) - 1; j <= Math.ceil(b[3] / G); j++) for (let i = Math.floor(b[0] / G) - 1; i <= Math.ceil(b[2] / G); i++) { const a = Q.node(i, j); if (a.on && !rock(...Q.lies(a.x, a.y))) at.set(K(i, j), a); }
    // and not by a tunnel the surveyed sheet cuts through
    const cut = (a, c) => { if (!Q.sheet) return false; for (let t = .1; t < 1; t += .1) if (rock(...Q.lies(a.x + (c.x - a.x) * t, a.y + (c.y - a.y) * t))) return true; return false; };
    for (const [k, a] of at) for (const [n, di, dj] of [[0, 1, 0], [1, 0, 1], [2, 1, 1]]) { const c = at.get(K(a.i + di, a.j + dj)); const l = c && Q.link(a, c, n); if (l && l.half > .3 && !cut(a, c)) join(k, K(c.i, c.j)); }
    let best = new Set(); const seen = new Set(); for (const s of at.keys()) { if (seen.has(s)) continue; const q = [s]; seen.add(s); for (let n = 0; n < q.length; n++) for (const t of to.get(q[n]) || []) if (!seen.has(t)) { seen.add(t); q.push(t); } if (q.length > best.size) best = new Set(q); }
    mains.set(key, best); return best;
  }
  /* The ways down to the last floor: LAST of them, far from the end and from each other. */
  const lasts = new Map();
  function lastWays(seed) {
    if (lasts.has(seed)) return lasts.get(seed); const n = END.level - 1, s = seed * 7 + 50 + 1000 + n * 10, b = LEVELS[END.level].box, all = [], out = [];
    for (let j = Math.floor(b[1] / SG); j <= b[3] / SG; j++) for (let i = Math.floor(b[0] / SG); i <= b[2] / SG; i++) {
      const x = (i + .3 + .4 * h32(i, j, s + 1)) * SG, y = (j + .3 + .4 * h32(i, j, s + 2)) * SG;
      if (inBox(n, x, y, -12) && inBox(n + 1, x, y, -12)) all.push({ x, y, n, i, j, id: `w${n}:${i},${j}`, far: len(x - END.x, y - END.y), t: h32(i, j, s + 5) });
    }
    const min = Math.max(...all.map(a => a.far)) * .62, c = all.filter(a => a.far > min).sort((p, q) => p.t - q.t);
    while (out.length < LAST && c.length) { let k = 0; if (out.length) { let bd = -1; c.forEach((a, m) => { const d = Math.min(...out.map(o => len(o.x - a.x, o.y - a.y))); if (d > bd) { bd = d; k = m; } }); } out.push(...c.splice(k, 1)); }
    lasts.set(seed, out); return out;
  }

  /* The quarry of one level. Crossings on a bent lattice, joined by tunnels
     that wander, pinch and stop, some opened out into rooms on pillars. */
  function quarry(seed, level) {
    const st = LEVELS[level], G = st.G, S = seed * 7 + level * 101, W = st.warp;
    /* How much of the floor's second place a spot is, 0 to 1, slowly from one to the other; and, for the bunkers,
       how far the ground is straightened there, since they were poured and not dug. */
    const mixed = st.mix ? (x, y) => smooth(.40, .60, noise(x * .009, y * .009, S + 400) * .8 + noise(x * .024, y * .024, S + 401) * .2 + (st.share - .5) * .5) : () => 0;
    const square = st.mix === "war" ? mixed : () => 0, setAt = (x, y) => mixed(x, y) > .5 ? st.mix : st.props;
    const node = (i, j) => {
      const X = (i + .5) * G, Y = (j + .5) * G, sq = square(X, Y) > .5, x = sq ? X : (i + .15 + .7 * h32(i, j, S + 1)) * G, y = sq ? Y : (j + .15 + .7 * h32(i, j, S + 2)) * G, t = h32(i, j, S + 3), on = !st.bare && inBox(level, x, y);
      return { i, j, x, y, on, sq, room: on && t < (st.mix === "old" && mixed(X, Y) > .5 ? .34 : st.room) ? st.roomR[0] + st.roomR[1] * h32(i, j, S + 4) : 0, r: sq ? .85 : .8 + .7 * h32(i, j, S + 5) };
    };
    const link = (a, b, k) => {
      if (!a.on || !b.on) return null; if (a.sq && b.sq && k === 2) return null;
      const t = h32(a.i * 2 + k, a.j, S + 6); if (t > st.link[k]) return null;
      const u = h32(a.i, a.j * 2 + k, S + 7);
      if (a.sq && b.sq) return { a, b, half: u < .25 ? .46 : .7, bend: 0 };
      return { a, b, half: u < .12 ? .28 : u < .3 ? .42 : .55 + .55 * h32(a.i, a.j, S + 8 + k), bend: (h32(a.i, a.j, S + 12 + k) - .5) * 5 };
    };
    /* Which district a true spot is in (see DISTRICTS): the centre with the least d² − w², from a spot pushed
       about by noise. Kept for each 2 m square asked about, since litter, halls and the picture ask a lot. */
    const centres = new Map(), cache = new Map();
    const centre = (I, J) => { const key = I * 100003 + J; let c = centres.get(key); if (!c) { const x = (I + .1 + .8 * h32(I, J, S + 300)) * CG, y = (J + .1 + .8 * h32(I, J, S + 301)) * CG, set = setAt(x, y), kind = pick(KINDS[set], h32(I, J, S + 302)), D = DISTRICTS[kind]; c = { I, J, x, y, set, kind, D, w: kind === "bones" ? 8 + 22 * h32(I, J, S + 303) : 10 + 150 * h32(I, J, S + 303) ** 3 }; centres.set(key, c); if (centres.size > 4000) centres.delete(centres.keys().next().value); } return c; };
    function district(x, y) {
      const ck = Math.floor(x / 2) * 100003 + Math.floor(y / 2); let got = cache.get(ck); if (got) return got;
      const qx = x + (noise(x * .02, y * .02, S + 310) - .5) * 44 + (noise(x * .08, y * .08, S + 311) - .5) * 10, qy = y + (noise(x * .02, y * .02, S + 312) - .5) * 44 + (noise(x * .08, y * .08, S + 313) - .5) * 10;
      const I0 = Math.floor(qx / CG), J0 = Math.floor(qy / CG); let bd = 1e18;
      for (let J = J0 - 3; J <= J0 + 3; J++) for (let I = I0 - 3; I <= I0 + 3; I++) { const c = centre(I, J), d = (c.x - qx) ** 2 + (c.y - qy) ** 2 - c.w * c.w; if (d < bd) { bd = d; got = c; } }
      cache.set(ck, got); if (cache.size > 60000) cache.delete(cache.keys().next().value); return got;
    }
    /* The ground is bent before anything is dug in it; nothing is straight. */
    const warp = W ? (x, y) => { const U = W * (1 - square(x, y)); return [x + ((noise(x * .055, y * .055, S + 24) - .5) * 13 + (noise(x * .17, y * .17, S + 20) - .5) * 3.4 + (noise(x * .8, y * .8, S + 21) - .5) * .7) * U,
      y + ((noise(x * .055, y * .055, S + 25) - .5) * 13 + (noise(x * .17, y * .17, S + 22) - .5) * 3.4 + (noise(x * .8, y * .8, S + 23) - .5) * .7) * U]; } : (x, y) => [x, y];
    // where a spot on the straight plan came to lie
    const lies = W ? (x, y) => { let a = x, b = y; for (let n = 0; n < 14; n++) { const w = warp(a, b); a += (x - w[0]) * .7; b += (y - w[1]) * .7; } return [a, b]; } : (x, y) => [x, y];
    /* What stands at a crossing, if anything, and where it truly lies. Asked of
       the seed alone, so every piece of ground agrees about it. */
    const things = new Map();
    function thing(i, j) {
      const key = i * 100003 + j; if (things.has(key)) return things.get(key);
      const a = node(i, j); let o = null;
      if (a.on) {
        const here = district(...lies(a.x, a.y)), set = SETS[setAt(...lies(a.x, a.y))], t = h32(i, j, S + 70), what = a.room ? (t < .62 ? pick(set.room, h32(i, j, S + 71)) : null) : (t < st.small * ((here.D || {}).small ?? 1) ? pick(set.small, h32(i, j, S + 72)) : null);
        if (what && PROPS[what]) {
          const P = PROPS[what], c = lies(a.x, a.y); let free = a.room || a.r;
          // a big hall has things of its own; a crossing inside one leaves it to them
          let inside = false; for (let J = Math.floor(c[1] / HG) - 1; J <= Math.floor(c[1] / HG) + 1; J++) for (let I = Math.floor(c[0] / HG) - 1; I <= Math.floor(c[0] / HG) + 1; I++) { const H = hall(I, J); if (H && H.edge(c[0] - H.x, c[1] - H.y) < 3) inside = true; }
          if (inside) { things.set(key, null); return null; }
          if (W) { free = 9; for (let d = 0; d < 16; d++) { const ca = Math.cos(d * .3927), sa = Math.sin(d * .3927); let s = 0; while (s < 9) { s += .12; const w = warp(c[0] + ca * s, c[1] + sa * s); if (len(w[0] - a.x, w[1] - a.y) > (a.room || a.r)) break; } free = Math.min(free, s); } }
          const ang = a.sq ? Math.floor(h32(i, j, S + 73) * 4) * Math.PI / 2 : h32(i, j, S + 73) * 6.2832;
          // anything that stands must leave a good way round it; a picture on the floor must fit on the floor
          const need = P.k ? P.R + 1.15 : P.d != null ? P.R * .8 : P.R * .6;
          // nor stand against the walls of the surveyed sheet, which the seed knows nothing about
          let clear = true; if (me.sheet) for (let d = 0; d < 16 && clear; d++) if (me.sheet(c[0] + Math.cos(d * .3927) * (need + .3), c[1] + Math.sin(d * .3927) * (need + .3))) clear = false;
          if (free >= need && clear) o = make1(what, c[0], c[1], ang, `${level}:${i},${j}`, h32(i, j, S + 74));
        }
      }
      things.set(key, o); if (things.size > 6000) things.delete(things.keys().next().value); return o;
    }
    /* Something lying at x, y (on the straight plan), as a prop: shared by halls and litter. */
    const make1 = (what, x, y, a, id, s1) => { const P = PROPS[what]; return { what, x, y, a, k: P.k || 0, R: P.R, d: P.d === -1 ? Math.floor(s1 * 32) : P.d, light: P.light, search: P.search, id, level, s: s1 }; };
    /* ---- the big halls ----
       Somewhere in every few hundred metres the quarrymen took everything and
       left pillars (Ric, 2026-11-30: "massive open areas"): 25 to 60 m across, a
       ragged edge, pillars on a grid, heaps where the roof came down, and people's
       things all over the floor. Asked of the seed alone, like everything else. */
    const halls = new Map();
    function hall(I, J) {
      const key = I * 100003 + J; if (halls.has(key)) return halls.get(key);
      let o = null; const t = h32(I, J, S + 80);
      if (st.hall && t < st.hall) {
        const R0 = 12 + 18 * h32(I, J, S + 81), x = (I + .25 + .5 * h32(I, J, S + 82)) * HG, y = (J + .25 + .5 * h32(I, J, S + 83)) * HG, sqr = square(x, y) > .5, wide = sqr ? .55 + .45 * h32(I, J, S + 84) : 1;
        const edge = sqr ? (X, Y) => Math.max(Math.abs(X) - R0, Math.abs(Y) - R0 * wide) : (X, Y) => { const d = len(X, Y) || 1e-6, c = X / d, s2 = Y / d; return d - R0 * (.74 + .42 * noise(c * 1.6 + I * 5.1 + 9, s2 * 1.6 + J * 3.7 + 9, S + 85) + .1 * noise(c * 5 + 3, s2 * 5 + 3, S + 86)); };
        let ok = inBox(level, x - R0 - 6, y - R0 - 6) && inBox(level, x + R0 + 6, y + R0 + 6) && !(level === END.level && len(x - END.x, y - END.y) < R0 + 25);
        if (ok && me.sheet) for (let d = 0; d < 24 && ok; d++) if (me.sheet(x + Math.cos(d * .2618) * (R0 * 1.25 + 4), y + Math.sin(d * .2618) * (R0 * 1.25 + 4))) ok = false;
        if (ok) {
          const at = district(x, y), Dh = at.D, set = Dh && Dh.hall ? Dh.hall : SETS[setAt(x, y)].hall, walls = WALLS[setAt(x, y)], spots = [];
          // things are left in groups, the way people leave them (a camp in a corner, crates stacked by a wall), not
          // sprinkled evenly: evenly, a 5 m light found one thing at a time on an empty floor. A few lie on their own
          const groups = []; for (let g = 0; g < 2 + Math.floor(R0 / 7); g++) { const a = h32(I * 3 + g, J, S + 110) * 6.2832, r = Math.sqrt(h32(I, J * 3 + g, S + 111)) * R0 * .7; groups.push([Math.cos(a) * r, Math.sin(a) * r]); }
          for (let n = 0, tries = 0; tries < 220 && spots.length < 8 + R0 * R0 / 16; tries++) {
            const lone = h32(tries, I - J, S + 112) < .2, gc = groups[Math.floor(h32(I + tries, J, S + 113) * groups.length)], a = h32(I * 7 + tries, J, S + 87) * 6.2832, r = lone ? Math.sqrt(h32(I, J * 7 + tries, S + 88)) * R0 * .85 : Math.sqrt(h32(I, J * 7 + tries, S + 88)) * 4.5,
              X = (lone ? 0 : gc[0]) + Math.cos(a) * r, Y = (lone ? 0 : gc[1]) + Math.sin(a) * r, what = pick(set, h32(I + tries, J - tries, S + 89)), P = PROPS[what];
            const need = P.k ? P.R + 1.3 : P.R + .3; if (edge(X, Y) > -need - .4) continue; if (spots.some(q => len(q.X - X, q.Y - Y) < q.R + P.R + (P.k || PROPS[q.o.what].k ? 1.4 : .25))) continue;
            spots.push({ X, Y, R: P.R, o: make1(what, x + X, y + Y, sqr ? Math.floor(h32(tries, I, S + 90) * 4) * Math.PI / 2 : h32(tries, J, S + 90) * 6.2832, `${level}:h${I},${J}:${n++}`, h32(I, tries, S + 91)) });
          }
          // pillars on a grid, kept off whatever stands on the floor, and heaps of fallen roof
          const P = walls === "old" ? 3.4 : sqr ? 5.2 : 4.4, pillars = new Map(), heaps = [];
          for (let k = 0; k < (sqr || st.walls === "bone" ? 0 : Math.floor(h32(I, J, S + 92) * 4)); k++) { const a = h32(k, I, S + 93) * 6.2832, r = Math.sqrt(h32(k, J, S + 94)) * R0 * .7, hx = Math.cos(a) * r, hy = Math.sin(a) * r, hr = 1.1 + 1.7 * h32(k, I + J, S + 95); if (spots.every(q => len(q.X - hx, q.Y - hy) > q.R + hr + 1.2) && edge(hx, hy) < -hr - 1) heaps.push({ X: hx, Y: hy, r: hr }); }
          for (let j = -Math.ceil(R0 / P); j <= Math.ceil(R0 / P); j++) for (let i = -Math.ceil(R0 / P); i <= Math.ceil(R0 / P); i++) {
            const X = i * P, Y = j * P; if (edge(X, Y) > -1.6 || h32(I * 61 + i, J * 67 + j, S + 96) > (st.walls === "bone" ? .3 : .55)) continue;
            const r = sqr ? .45 : .42 + .4 * h32(i, j, S + 97); if (spots.some(q => len(q.X - X, q.Y - Y) < q.R + r + 1.3) || heaps.some(q => len(q.X - X, q.Y - Y) < q.r + r + 1)) continue; pillars.set(i * 1000 + j, r);
          }
          o = { I, J, x, y, R: R0, edge, walls, sqr, P, pillars, heaps, things: spots.map(q => q.o) };
        }
      }
      halls.set(key, o); if (halls.size > 400) halls.delete(halls.keys().next().value); return o;
    }
    /* The hall's own shape, in metres from its middle: negative inside. */
    function hallAt(H, X, Y) {
      let v = H.edge(X, Y); const i = Math.round(X / H.P), j = Math.round(Y / H.P), r = H.pillars.get(i * 1000 + j);
      if (r) v = Math.max(v, H.sqr ? r - Math.max(Math.abs(X - i * H.P), Math.abs(Y - j * H.P)) : r - len(X - i * H.P, Y - j * H.P));
      for (const q of H.heaps) v = Math.max(v, q.r - len(X - q.X, Y - q.Y));
      return v;
    }
    /* ---- what lies along the tunnels ----  cans, paper, stones, bones, now and then somebody */
    const dropped = new Map();
    /* Something to search every two or three minutes' walk (Ric, 2026-12-01, step 2 of the build order: one every 2-3
       minutes, "One every 2-3 min"). Each floor's tunnels weigh what can be searched by its `find`, measured so that
       spots with something to search (things within 15 m counted once) come about 210 m apart over the floor's tunnel
       length: 12 minutes a kilometre makes that 2.5 minutes. The halls are left as they are. */
    const tilted = new Map(), tilt = set => { if (!st.find || st.find === 1) return set; let c = tilted.get(set); if (!c) { c = {}; for (const k in set) c[k] = set[k] * (PROPS[k].search ? st.find : 1); tilted.set(set, c); } return c; };
    function litter(i, j) {
      const key = i * 100003 + j; if (dropped.has(key)) return dropped.get(key);
      const o = [], a = node(i, j);
      if (a.on && st.litter) for (const [k, b] of [[0, node(i + 1, j)], [1, node(i, j + 1)], [2, node(i + 1, j + 1)]]) {
        const l = link(a, b, k); if (!l) continue; const dx = b.x - a.x, dy = b.y - a.y, L = len(dx, dy) || 1;
        for (let q = 0; q < 8; q++) {
          const t = .15 + .7 * h32(i * 8 + q, j * 3 + k, S + 101), mid = lies(a.x + dx * t, a.y + dy * t), D = district(mid[0], mid[1]).D;
          if (h32(i * 8 + q, j * 3 + k, S + 100) >= Math.min(.95, st.litter * .5 * (D ? D.n : 1))) continue;
          const side = (h32(i * 8 + q, j * 3 + k, S + 102) - .5) * Math.max(0, l.half - .25) * 1.5, off = l.bend * Math.sin(t * Math.PI) + side;
          let what = pick(tilt(D ? D.litter : SETS[setAt(...mid)].litter), h32(i * 8 + q, j * 3 + k, S + 103)); const c = lies(a.x + dx * t - dy / L * (l.bend * Math.sin(t * Math.PI) + (PROPS[what].search ? 0 : side)), a.y + dy * t + dx / L * (l.bend * Math.sin(t * Math.PI) + (PROPS[what].search ? 0 : side)));
          // nobody lies in a squeeze to be searched: there is no room to kneel by them
          if (PROPS[what].search && l.half < .5) what = "bones";
          // a mattress or a heap of rubbish does not fit in a narrow tunnel; something small lies there instead
          if (PROPS[what].d == null && !ALONG[what] && PROPS[what].R > Math.max(.45, l.half * 1.25)) what = st.props === "wrong" ? "shoes" : "rags";
          if (me.sheet && me.sheet(c[0], c[1])) continue;
          o.push(make1(what, c[0], c[1], h32(i * 8 + q, j * 3 + k, S + 104) * 6.2832, `${level}:l${i},${j},${k},${q}`, h32(i * 8 + q, j * 3 + k, S + 105)));
        }
      }
      dropped.set(key, o); if (dropped.size > 6000) dropped.delete(dropped.keys().next().value); return o;
    }
    /* Heaps of bones choking a tunnel, with a gap along the floor to crawl through (Ric, 2026-11-30: "crawling
       should be used for areas that have bones piles up that you can crawl through to get to a different area").
       Mostly in the bone pockets, now and then elsewhere below the top. Each lies across a stretch of one tunnel,
       a capsule from `a` to `b` as wide as the tunnel and a little more; nobody walks through it, anybody crawls. */
    const heaped = new Map();
    function heaps(i, j) {
      const key = i * 100003 + j; if (heaped.has(key)) return heaped.get(key); const o = [], a = node(i, j);
      if (a.on && !a.sq) for (const [k, b] of [[0, node(i + 1, j)], [1, node(i, j + 1)], [2, node(i + 1, j + 1)]]) {
        const l = link(a, b, k); if (!l || l.half < .42) continue; const dx = b.x - a.x, dy = b.y - a.y, L = len(dx, dy) || 1; if (L < 6) continue;   // not in a squeeze: nobody can crawl side on
        const pt = t => lies(a.x + dx * t - dy / L * l.bend * Math.sin(t * Math.PI), a.y + dy * t + dx / L * l.bend * Math.sin(t * Math.PI));
        const mid = pt(.5), D = district(mid[0], mid[1]), chance = D.kind === "bones" ? .4 : level > 0 && D.kind === "remote" ? .03 : 0;
        if (h32(i * 3 + k, j, S + 120) >= chance || (me.sheet && me.sheet(mid[0], mid[1]))) continue;
        const run = (1.4 + 1.6 * h32(i * 3 + k, j, S + 121)) / L / 2, t0 = .5 - run, t1 = .5 + run, A = pt(t0), B = pt(t1);
        o.push({ x0: A[0], y0: A[1], x1: B[0], y1: B[1], r: l.half + SLACK + .35, s: h32(i * 3 + k, j, S + 122), id: `${level}:h${i},${j},${k}` });
        if (buries(o[o.length - 1], i, j)) o.pop();
      }
      heaped.set(key, o); if (heaped.size > 6000) heaped.delete(heaped.keys().next().value); return o;
    }
    /* A heap does not lie on anything there is to search: nobody could ever reach it. */
    const under = (h, x, y) => { const dx = h.x1 - h.x0, dy = h.y1 - h.y0, t = Math.max(0, Math.min(1, ((x - h.x0) * dx + (y - h.y0) * dy) / (dx * dx + dy * dy || 1))); return len(x - h.x0 - dx * t, y - h.y0 - dy * t) < h.r; };
    function buries(h, i, j) {
      const on = t => t && t.search && under(h, t.x, t.y);
      for (let b = j - 2; b <= j + 2; b++) for (let a = i - 2; a <= i + 2; a++) if (on(thing(a, b)) || litter(a, b).some(on)) return true;
      const x = (h.x0 + h.x1) / 2, y = (h.y0 + h.y1) / 2; for (let J = Math.floor((y - 70) / HG); J <= Math.floor((y + 70) / HG); J++) for (let I = Math.floor((x - 70) / HG); I <= Math.floor((x + 70) / HG); I++) { const H = hall(I, J); if (H && H.things.some(on)) return true; }
      return false;
    }
    /* Is this spot under a heap? */
    function low(x, y) {
      const i0 = Math.floor(x / G), j0 = Math.floor(y / G);
      for (let j = j0 - 2; j <= j0 + 1; j++) for (let i = i0 - 2; i <= i0 + 1; i++) for (const h of heaps(i, j)) if (under(h, x, y)) return h;
      return null;
    }
    const me = { node, link, warp, lies, thing, hall, hallAt, litter, heaps, low, make1, district, centre, setAt, square, S, G, st, sheet: null }; return me;
  }

  function create(map, seed, R) {
    const cell = map.cell, scale = map.scale, levels0 = [];
    const srcs = LEVELS.map((st, li) => map.levels[li] || { name: st.name, w: 0, h: 0, i: 0, j: 0, exits: [], rle: "" });
    /* Ways down from the top level's own map (Ric, 2026-11-30: "there should be a few ways down to the next level",
       then "maybe like 8 and they need to look different then the exit ones"). Eight shafts, each in open ground
       on the sheet with a metre and more round it, spread over the sheet as far from each other as they can be,
       and well away from the ways up into the street. Each comes down on the lower level in ground nobody
       surveyed. The sheet's walls are the real ones, so nothing is dug on the top level to make room. */
    const downs = (() => {
      const s0 = srcs[0], s1 = srcs[1]; if (!s0 || !s0.w) return []; const k0 = unpack(s0), k1 = s1 && s1.w ? unpack(s1) : null, R = Math.ceil(1.15 / cell);
      const open0 = (i, j) => { const a = i - s0.i, b = j - s0.j; return a >= 0 && b >= 0 && a < s0.w && b < s0.h && k0[b * s0.w + a] === 0; };
      const known1 = (i, j) => { if (!k1) return false; const a = i - s1.i, b = j - s1.j; return a >= 0 && b >= 0 && a < s1.w && b < s1.h && k1[b * s1.w + a] !== UNKNOWN; };
      const ups = (map.entrances || []).map(e => [e.x / scale, e.y / scale]), cand = [];
      for (let b = R; b < s0.h - R; b += 5) for (let a = R; a < s0.w - R; a += 5) {
        const i = a + s0.i, j = b + s0.j, x = (i + .5) * cell, y = (j + .5) * cell; if (!open0(i, j) || known1(i, j) || !inBox(1, x, y, -10) || ups.some(u => Math.hypot(u[0] - x, u[1] - y) < 25)) continue;
        let room = true; for (let v = -R; v <= R && room; v += 2) for (let u = -R; u <= R && room; u += 2) if (u * u + v * v <= R * R && !open0(i + u, j + v)) room = false; if (room) cand.push([x, y]);
      }
      if (!cand.length) return []; const out = [cand[Math.floor(h32(cand.length, 7, seed * 7 + 60) * cand.length)]];
      while (out.length < 8) { let best = null, bd = -1; for (const c of cand) { const d = Math.min(...out.map(o => Math.hypot(o[0] - c[0], o[1] - c[1]))); if (d > bd) { bd = d; best = c; } } if (!best || bd < 20) break; out.push(best); }
      // two pockets by the east edge are shut off from every way in by the walls round the map, and one of the eight stood
      // in it (found 2026-12-01). The sheet never changes, so it is written down. That one is moved to the place
      // furthest from the rest; the others stay where they are
      const joined = c => !(c[0] > 279 && c[0] < 293 && c[1] > 96 && c[1] < 127);
      out.forEach((o, k) => { if (joined(o)) return; let best = o, bd = -1; for (const c of cand) if (joined(c)) { const d = Math.min(...out.map((p, n) => n === k ? 1e9 : Math.hypot(p[0] - c[0], p[1] - c[1]))); if (d > bd) { bd = d; best = c; } } out[k] = best; });
      // and a ninth, where Ric put an X on the map. It was a way in for an hour; then "take below rue neuve off the map
      // please.  but leave it as a place you can enter the 2nd floor" (2026-12-01). Nothing marks it on the map
      out.push([1515 / scale, 2370 / scale]);
      return out.map(([x, y], k) => ({ x, y, n: 0, id: `d0:${k}`, sheet: true }));
    })();
    /* Chests on the top level (Ric, 2026-12-02: "No first floor needs chests too"). The sheet is the real map and
       nothing is dug in it, so they are chosen the way the shafts above are: open ground on the sheet with room all
       round (1.5 m, so a chest never closes a tunnel), spread as far from each other as they can be, kept off the
       ways up into the street and off the shafts. SHEET_CHESTS is how many, chosen: about one a kilometre, against
       about one every two to four below. They stand on the sheet's own floor (stamped into it in `make`). */
    const chests0 = (() => {
      const s0 = srcs[0]; if (!s0 || !s0.w) return []; const k0 = unpack(s0), R = Math.ceil(1.5 / cell);
      const open0 = (i, j) => { const a = i - s0.i, b = j - s0.j; return a >= 0 && b >= 0 && a < s0.w && b < s0.h && k0[b * s0.w + a] === 0; };
      const ups = (map.entrances || []).map(e => [e.x / scale, e.y / scale]), cand = [];
      for (let b = R; b < s0.h - R; b += 4) for (let a = R; a < s0.w - R; a += 4) {
        const i = a + s0.i, j = b + s0.j, x = (i + .5) * cell, y = (j + .5) * cell; if (!open0(i, j) || ups.some(u => Math.hypot(u[0] - x, u[1] - y) < 25) || downs.some(d => Math.hypot(d.x - x, d.y - y) < 8)) continue;
        // the two shut pockets by the east edge (see `downs`)
        if (x > 279 && x < 293 && y > 96 && y < 127) continue;
        let room = true; for (let v = -R; v <= R && room; v += 2) for (let u = -R; u <= R && room; u += 2) if (u * u + v * v <= R * R && !open0(i + u, j + v)) room = false; if (room) cand.push([x, y]);
      }
      if (!cand.length) return []; const out = [cand[Math.floor(h32(cand.length, 11, seed * 7 + 70) * cand.length)]];
      while (out.length < SHEET_CHESTS) { let best = null, bd = -1; for (const c of cand) { const d = Math.min(...out.map(o => Math.hypot(o[0] - c[0], o[1] - c[1]))); if (d > bd) { bd = d; best = c; } } if (!best) break; out.push(best); }
      return out.map(([x, y], k) => ({ what: "chest", x, y, a: h32(k, 12, seed * 7 + 71) * 6.2832, k: PROPS.chest.k, R: PROPS.chest.R, search: "chest", id: `0:c${k}`, level: 0, s: h32(k, 13, seed * 7 + 72) }));
    })();
    const levels = srcs.map((src, li) => {
      const kind0 = unpack(src), Q = quarry(seed, li), G = Q.G, st = LEVELS[li], pieces = new Map(); let lastK = null, last = null;
      const sheet = (i, j) => { const a = i - src.i, b = j - src.j; return a < 0 || b < 0 || a >= src.w || b >= src.h ? UNKNOWN : kind0[b * src.w + a]; };
      const known = (x, y) => sheet(Math.floor(x / cell), Math.floor(y / cell)) !== UNKNOWN; if (src.w) Q.sheet = known;
      /* The node on this level a shaft at x, y comes out beside. */
      const feet = new Map();
      const foot = s => {
        if (feet.has(s.id)) return feet.get(s.id); const ok = main(seed, li, Q), ci = Math.floor(s.x / G), cj = Math.floor(s.y / G); let best = null, bd = 1e9;
        for (let j = cj - 3; j <= cj + 3; j++) for (let i = ci - 3; i <= ci + 3; i++) {
          const a = Q.node(i, j); if (!a.on || !ok.has(i * 100003 + j)) continue; const p = Q.lies(a.x, a.y), L = len(p[0] - s.x, p[1] - s.y); if (L >= bd || L > 44 || known(...p)) continue;
          // not through the surveyed sheet, whose rock is never dug
          let hits = 0; for (let t = 1; t < L; t += .3) for (const e of [-.9, 0, .9]) if (known(s.x + (p[0] - s.x) * t / L - (p[1] - s.y) / L * e, s.y + (p[1] - s.y) * t / L + (p[0] - s.x) / L * e)) hits++; if (L + hits * 12 < bd) { bd = L + hits * 12; best = a; }
        }
        feet.set(s.id, best); return best;
      };
      const shafts = (x0, y0, x1, y1) => { const o = []; for (let j = Math.floor(y0 / SG); j <= Math.floor(y1 / SG); j++) for (let i = Math.floor(x0 / SG); i <= Math.floor(x1 / SG); i++) for (const n of [li - 1, li]) { const s = shaftAt(seed, n, i, j); if (s && levels0[n].unknownAt(s.x, s.y) && levels0[n + 1].unknownAt(s.x, s.y)) o.push({ ...s, to: n === li ? li + 1 : n }); }
        if (li <= 1) for (const s of downs) if (s.x >= x0 && s.x <= x1 && s.y >= y0 && s.y <= y1) o.push({ ...s, to: li === 0 ? 1 : 0 }); return o; };
      /* Where a tunnel runs off the sheet, one is carried on to a crossing that
         can be reached without going back under what was surveyed. */
      const carry = src.exits.map(([px, py], n) => {
        const x = px / scale, y = py / scale; let best = null, bd = 1e9;
        const ci = Math.floor(x / G), cj = Math.floor(y / G);
        for (let j = cj - 3; j <= cj + 3; j++) for (let i = ci - 3; i <= ci + 3; i++) {
          const n0 = Q.node(i, j); if (!n0.on) continue; const at = Q.lies(n0.x, n0.y), b = { ...n0, x: at[0], y: at[1] }, L = Math.hypot(b.x - x, b.y - y); if (L < 2 || L > 45) continue;
          let hits = 0; for (let t = 1.6; t < L + 1; t += .3) if (known(x + (b.x - x) * Math.min(1, t / L), y + (b.y - y) * Math.min(1, t / L))) hits++;
          const sc = L + hits * 12; if (hits < 3 && sc < bd) { bd = sc; best = b; }
        }
        return best && { a: { x, y, r: .6, room: 0 }, b: best, half: .72 + .25 * h32(n, 3, Q.S), bend: 0 };
      }).filter(Boolean);
      const atEnd = li === END.level;

      function make(ci, cj) {
        const kind = new Uint8Array(N * N).fill(255), i0 = ci * C - PAD, j0 = cj * C - PAD, x0 = i0 * cell, y0 = j0 * cell, size = N * cell; let blank = 0;
        for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const k = sheet(i0 + i, j0 + j); kind[j * N + i] = k === UNKNOWN ? 255 : k; if (k === UNKNOWN) blank++; }
        // the top level's chests stand on the sheet's floor
        if (li === 0) for (const o of chests0) { const P = PROPS.chest, c = Math.cos(o.a), s = Math.sin(o.a), m = o.R + .1;
          const a = Math.max(0, Math.floor((o.x - m - x0) / cell)), b = Math.min(N - 1, Math.ceil((o.x + m - x0) / cell)), e = Math.max(0, Math.floor((o.y - m - y0) / cell)), f = Math.min(N - 1, Math.ceil((o.y + m - y0) / cell));
          for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) { const k = j * N + i; if (kind[k] !== 0) continue; const X = (i + .5) * cell + x0 - o.x, Y = (j + .5) * cell + y0 - o.y; if (P.f(X * c + Y * s, -X * s + Y * c) < 0) kind[k] = o.k; } }
        // nothing was ever dug this far out
        const near = inBox(li, x0, y0, 24) || inBox(li, x0 + size, y0, 24) || inBox(li, x0, y0 + size, 24) || inBox(li, x0 + size, y0 + size, 24) || (x0 < st.box[2] + 24 && x0 + size > st.box[0] - 24 && y0 < st.box[3] + 24 && y0 + size > st.box[1] - 24);
        const carried = carry.some(l => Math.min(l.a.x, l.b.x) - 6 < x0 + size && Math.max(l.a.x, l.b.x) + 6 > x0 && Math.min(l.a.y, l.b.y) - 6 < y0 + size && Math.max(l.a.y, l.b.y) + 6 > y0);
        if (blank && !near && !carried) { for (let k = 0; k < kind.length; k++) if (kind[k] === 255) kind[k] = st.walls === "concrete" ? 6 : st.walls === "bone" ? 5 : 1; blank = 0; }
        if (blank) {
          const sd = new Float32Array(N * N).fill(9), wx = new Float32Array(N * N), wy = new Float32Array(N * N);
          // worked out every fourth cell and filled in between
          const K = N / 4 + 1, cx = new Float32Array(K * K), cy = new Float32Array(K * K);
          for (let j = 0; j < K; j++) for (let i = 0; i < K; i++) { const w = Q.warp(x0 + (i * 4 + .5) * cell, y0 + (j * 4 + .5) * cell); cx[j * K + i] = w[0]; cy[j * K + i] = w[1]; }
          for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
            const k = j * N + i; if (kind[k] !== 255) continue; const a = i >> 2, b = j >> 2, u = (i & 3) / 4, v = (j & 3) / 4, q = b * K + a, l = (1 - u) * (1 - v), m = u * (1 - v), n = (1 - u) * v, o = u * v;
            wx[k] = cx[q] * l + cx[q + 1] * m + cx[q + K] * n + cx[q + K + 1] * o; wy[k] = cy[q] * l + cy[q + 1] * m + cy[q + K] * n + cy[q + K + 1] * o;
          }
          // by blocks of 12 cells, and only those a line comes near once the ground is bent
          const B = 12, M = N / B, bx0 = new Float32Array(M * M), by0 = new Float32Array(M * M), br = new Float32Array(M * M).fill(-1);
          for (let b = 0; b < M; b++) for (let a = 0; a < M; a++) {
            let x1 = 1e9, x2 = -1e9, y1 = 1e9, y2 = -1e9; for (let j = b * B; j < b * B + B; j++) for (let i = a * B; i < a * B + B; i++) { const k = j * N + i; if (kind[k] !== 255) continue; x1 = Math.min(x1, wx[k]); x2 = Math.max(x2, wx[k]); y1 = Math.min(y1, wy[k]); y2 = Math.max(y2, wy[k]); }
            if (x2 >= x1) { const q = b * M + a; bx0[q] = (x1 + x2) / 2; by0[q] = (y1 + y2) / 2; br[q] = Math.hypot(x2 - x1, y2 - y1) / 2; }
          }
          const bent = (ax, ay, bx, by, m, fn) => {
            const dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy || 1e-9;
            for (let q = 0; q < M * M; q++) {
              if (br[q] < 0) continue; const t = Math.max(0, Math.min(1, ((bx0[q] - ax) * dx + (by0[q] - ay) * dy) / L2)); if (Math.hypot(bx0[q] - ax - dx * t, by0[q] - ay - dy * t) > br[q] + m) continue;
              const a = q % M * B, b = (q / M | 0) * B; for (let j = b; j < b + B; j++) for (let i = a; i < a + B; i++) { const k = j * N + i; if (kind[k] === 255) { const v = fn(k); if (v < sd[k]) sd[k] = v; } }
            }
          };
          const over = (ax, ay, bx, by, m, fn) => {
            const a = Math.max(0, Math.floor((Math.min(ax, bx) - m - x0) / cell)), b = Math.min(N - 1, Math.ceil((Math.max(ax, bx) + m - x0) / cell)), c = Math.max(0, Math.floor((Math.min(ay, by) - m - y0) / cell)), d = Math.min(N - 1, Math.ceil((Math.max(ay, by) + m - y0) / cell));
            for (let j = c; j <= d; j++) for (let i = a; i <= b; i++) { const k = j * N + i; if (kind[k] === 255) { const v = fn(k); if (v < sd[k]) sd[k] = v; } }
          };
          const tx = k => x0 + (k % N + .5) * cell, ty = k => y0 + ((k / N | 0) + .5) * cell, stood = [];
          // `true` position for a line that must start exactly where the sheet stops
          const dig = (l, exact) => (exact ? over : bent)(l.a.x, l.a.y, l.b.x, l.b.y, l.half + (exact ? 1.5 : .2) + Math.abs(l.bend), k => {
            const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, L = Math.hypot(dx, dy); let x = wx[k], y = wy[k];
            if (exact) { const X = tx(k), Y = ty(k), w = Q.square(X, Y) > .5 ? 0 : (noise(X * .5, Y * .5, Q.S + 33) - .5) * (l.calm ? .5 : 1.6), e = Math.min(1, Math.hypot(X - l.a.x, Y - l.a.y) / 4) * Math.min(1, Math.hypot(X - l.b.x, Y - l.b.y) / 3); x = X + w * e; y = Y - w * e; }
            const u = ((x - l.a.x) * dx + (y - l.a.y) * dy) / (L * L), t = Math.max(0, Math.min(1, u)), off = l.bend * Math.sin(t * Math.PI), px = l.a.x + dx * t - dy / L * off, py = l.a.y + dy * t + dx / L * off;
            const pinch = l.half > .3 && !(l.a.sq && l.b.sq) ? .18 * noise(t * L * .35, l.a.x, Q.S + 30) : 0;
            // the bend of the ground squeezes a tunnel dug in bent space: measured, a lattice tunnel came out about 0.2 m
            // narrower each side than its `half`, so the narrowest could not be passed even side on (Ric, 2026-11-30: "the
            // character needs to be able to move through smaller areas still"). Dug that much wider to come out as meant.
            return Math.hypot(x - px, y - py) * (l.bend ? .95 : 1) - l.half - (exact ? 0 : SLACK) + pinch * (exact && t < .1 ? 0 : 1);
          });
          const ga = Math.floor((x0 - 9) / G) - 1, gb = Math.floor((x0 + size + 9) / G) + 1, gc = Math.floor((y0 - 9) / G) - 1, gd = Math.floor((y0 + size + 9) / G) + 1;
          for (let j = gc; j <= gd; j++) for (let i = ga; i <= gb; i++) {
            const a = Q.node(i, j); if (!a.on) continue; const r = a.room || a.r, o = Q.thing(i, j); if (o && o.k) stood.push(o);
            bent(a.x, a.y, a.x, a.y, r * (a.sq ? 1.42 : 1) + .2, k => {
              const u = wx[k] - a.x, w2 = wy[k] - a.y; let v = a.sq && a.room ? Math.max(Math.abs(u), Math.abs(w2)) - r : Math.hypot(u, w2) - r;
              // pillars of stacked stone hold a big room up, except round whatever stands in it
              if (st.pillars && !a.sq && a.room > st.pillars && !o) { const P = 2.1, pi = Math.round(u / P), pj = Math.round(w2 / P); if (h32(i * 31 + pi, j * 17 + pj, Q.S + 40) < .62) v = Math.max(v, .34 + .22 * h32(pi, pj, Q.S + 41) - Math.hypot(u - pi * P, w2 - pj * P)); }
              return v;
            });
            const e = Q.link(a, Q.node(i + 1, j), 0), d = Q.link(a, Q.node(i, j + 1), 1); const z = Q.link(a, Q.node(i + 1, j + 1), 2); if (e) dig(e); if (d) dig(d); if (z) dig(z);
          }
          // the big halls
          const hs = []; for (let J = Math.floor((y0 - 70) / HG); J <= Math.floor((y0 + size + 70) / HG); J++) for (let I = Math.floor((x0 - 70) / HG); I <= Math.floor((x0 + size + 70) / HG); I++) {
            const H = Q.hall(I, J); if (!H || H.x + H.R * 1.3 < x0 || H.x - H.R * 1.3 > x0 + size || H.y + H.R * 1.3 < y0 || H.y - H.R * 1.3 > y0 + size) continue; hs.push(H);
            over(H.x, H.y, H.x, H.y, H.R * 1.25, k => Q.hallAt(H, tx(k) - H.x, ty(k) - H.y)); for (const o of H.things) if (o.k) stood.push(o);
          }
          for (const s of shafts(x0 - 45, y0 - 45, x0 + size + 45, y0 + size + 45)) {
            if (s.sheet && li === 0) continue; const a = foot(s); if (!a) continue; over(s.x, s.y, s.x, s.y, 1.6, k => Math.hypot(tx(k) - s.x, ty(k) - s.y) - 1.25);
            const at = Q.lies(a.x, a.y); dig({ a: { x: s.x, y: s.y }, b: { x: at[0], y: at[1] }, half: .7, bend: 0, calm: true }, true);   // a wander as wide as the others pinched some of these shut
          }
          for (const l of carry) if (Math.min(l.a.x, l.b.x) - 6 < x0 + size && Math.max(l.a.x, l.b.x) + 6 > x0 && Math.min(l.a.y, l.b.y) - 6 < y0 + size && Math.max(l.a.y, l.b.y) + 6 > y0) {
            dig(l, true);
            /* Below the top, the way off the map has to be open: the lower level's one exit is marked a little way
               inside the rock the sheet drew, so its tunnel stopped 0.6 m short and the level was a dead end
               (found 2026-11-30, when the top level was walled and going down became the only way off it). Cut
               through the sheet's rock for the first two metres of the way. */
            if (li > 0) { const dx = l.b.x - l.a.x, dy = l.b.y - l.a.y, L = Math.hypot(dx, dy) || 1;
              for (let k = 0; k < kind.length; k++) if (kind[k] !== 0 && kind[k] !== 255) { const X = tx(k) - l.a.x, Y = ty(k) - l.a.y, t = (X * dx + Y * dy) / L; if (t > -.6 && t < 2.2 && Math.abs(X * dy - Y * dx) / L < Math.min(.7, l.half)) kind[k] = 0; } }
          }
          /* The end: a round hall on the bottom level, with a ring of pillars. */
          if (atEnd && Math.abs(END.x - (x0 + size / 2)) < size / 2 + 14 && Math.abs(END.y - (y0 + size / 2)) < size / 2 + 14) {
            over(END.x, END.y, END.x, END.y, END.r + 1, k => { const X = tx(k) - END.x, Y = ty(k) - END.y, d = Math.hypot(X, Y); let v = d - END.r; const a = Math.round(Math.atan2(Y, X) / (Math.PI / 4)) * Math.PI / 4; v = Math.max(v, .62 - Math.hypot(X - Math.cos(a) * 6.4, Y - Math.sin(a) * 6.4)); return v; });
            // and four ways into it, so it is never shut off from the lattice round it
            for (let n = 0; n < 4; n++) { const a = n * Math.PI / 2 + .4, b = { x: END.x + Math.cos(a) * 24, y: END.y + Math.sin(a) * 24 }; dig({ a: { x: END.x, y: END.y }, b, half: .75, bend: 0 }, true); }
          }
          
          for (let k = 0; k < kind.length; k++) if (kind[k] === 255) {
            if (sd[k] < 0) { kind[k] = 0; continue; }
            const x = tx(k), y = ty(k), z = noise(x * .035, y * .035, Q.S + 60), u = noise(x * .11, y * .11, Q.S + 61);
            // what the wall is made of follows the district (DISTRICTS): bone only where the bones are (they were
            // a quarter of every wall, by noise, until 2026-11-30, when the research said 1.5 km in 300), dry-stone
            // walls with packed fill where the consolidation work was, concrete in a war shelter
            const dt = st.walls === "bone" ? null : Q.district(x, y), sym = dt ? WALLS[Q.setAt(x, y)] : "bone", dk = dt && dt.kind;
            kind[k] = sym === "concrete" ? 6 : sym === "bone" ? (u < .26 ? 7 : 5) : u > (sym === "old" ? .84 : sym === "wet" ? .8 : .8) ? 8 : dk === "bones" ? 5 : dk === "shelter" ? (z > .45 ? 6 : 4) : dk === "work" ? (u < .55 ? 3 : 1) : sym === "old" ? (z > .78 ? 3 : 1) : sym === "wet" ? 1 : u < .18 ? 3 : 1;
          }
          /* The edge of the map on the top level is walled (Ric, 2026-11-30: you "cant leave the map unless the player
             ends up going down"). Where a tunnel on the sheet runs on into ground nobody surveyed, the first metre
             past the sheet is a wall of dry stone, as the inspectors built across the ways they closed. Below the
             top, going on off the map is the point. */
          if (li === 0 && src.w) { const ink = new Uint8Array(N * N); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) ink[j * N + i] = sheet(i0 + i, j0 + j) !== UNKNOWN ? 1 : 0;
            const toSheet = chamfer(q => ink[q] === 1, N, N, 40), shut = EDGE / cell; for (let k = 0; k < kind.length; k++) if (!ink[k] && toSheet[k] <= shut) kind[k] = 3; }
          // a hall's pillars are built of dry stone (concrete in the war), and its heaps are fallen roof
          for (const H of hs) { const a = Math.max(0, Math.floor((H.x - H.R * 1.25 - x0) / cell)), b = Math.min(N - 1, Math.ceil((H.x + H.R * 1.25 - x0) / cell)), e = Math.max(0, Math.floor((H.y - H.R * 1.25 - y0) / cell)), f = Math.min(N - 1, Math.ceil((H.y + H.R * 1.25 - y0) / cell));
            for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) { const k = j * N + i; if (!kind[k] || kind[k] === 255) continue; const X = tx(k) - H.x, Y = ty(k) - H.y; if (H.edge(X, Y) > -.05) continue; const sym = H.walls; kind[k] = H.heaps.some(q => len(X - q.X, Y - q.Y) < q.r + .1) ? 8 : sym === "concrete" ? 6 : sym === "bone" ? 5 : sym === "quarry" ? 3 : 1; } }
          // what stands in the rooms is left standing when the rest was dug out
          for (const o of stood) {
            const P = PROPS[o.what], c = Math.cos(o.a), s = Math.sin(o.a), m = o.R + .1;
            const a = Math.max(0, Math.floor((o.x - m - x0) / cell)), b = Math.min(N - 1, Math.ceil((o.x + m - x0) / cell)), e = Math.max(0, Math.floor((o.y - m - y0) / cell)), f = Math.min(N - 1, Math.ceil((o.y + m - y0) / cell));
            for (let j = e; j <= f; j++) for (let i = a; i <= b; i++) { const k = j * N + i; if (kind[k] !== 0 || sd[k] >= 0) continue; const X = tx(k) - o.x, Y = ty(k) - o.y; if (P.f(X * c + Y * s, -X * s + Y * c) < 0) kind[k] = o.k; }
          }
        }
        const cap = FAR / cell, ins = chamfer(i => kind[i] !== 0, N, N, cap), out = chamfer(i => kind[i] === 0, N, N, cap);
        const g = new Float32Array(N * N); for (let i = 0; i < g.length; i++) g[i] = (ins[i] > 0 ? ins[i] - .5 : .5 - out[i]) * cell;
        const f = g.slice(); // one light smoothing, so the walls are not stair steps
        for (let y = 1; y < N - 1; y++) for (let x = 1; x < N - 1; x++) { const i = y * N + x; f[i] = (g[i] * 4 + (g[i - 1] + g[i + 1] + g[i - N] + g[i + N]) * 2 + g[i - N - 1] + g[i - N + 1] + g[i + N - 1] + g[i + N + 1]) / 16; }
        return { f, kind, neck: necks(f, N, N, cell, R) };
      }
      const key = (ci, cj) => (ci + 32768) * 65536 + (cj + 32768);
      function piece(ci, cj) {
        const k = key(ci, cj); if (k === lastK) return last;
        let p = pieces.get(k); if (!p) { p = make(ci, cj); pieces.set(k, p); if (pieces.size > 500) pieces.delete(pieces.keys().next().value); }
        lastK = k; last = p; return p;
      }
      const at = (arr, i, j) => { const ci = Math.floor(i / C), cj = Math.floor(j / C), p = piece(ci, cj); return p[arr][(j - cj * C + PAD) * N + i - ci * C + PAD]; };
      /* How far the nearest wall is: positive in the open, negative inside stone. */
      function dist(x, y) {
        const u = x / cell - .5, v = y / cell - .5, i = Math.floor(u), j = Math.floor(v), a = u - i, b = v - j, ci = Math.floor(i / C), cj = Math.floor(j / C), f = piece(ci, cj).f, k = (j - cj * C + PAD) * N + i - ci * C + PAD;
        return (f[k] * (1 - a) + f[k + 1] * a) * (1 - b) + (f[k + N] * (1 - a) + f[k + N + 1] * a) * b;
      }
      function away(x, y) { const e = cell * .75, dx = dist(x + e, y) - dist(x - e, y), dy = dist(x, y + e) - dist(x, y - e), l = Math.hypot(dx, dy) || 1; return [dx / l, dy / l]; }
      /* How far a straight line gets before stone, up to `max`. */
      function ray(x, y, a, max) { const c = Math.cos(a), s = Math.sin(a); let t = 0; for (let n = 0; n < 400 && t < max; n++) { const d = dist(x + c * t, y + s * t); if (d < .02) return t; t += Math.max(.03, d * .85); } return Math.min(t, max); }
      const tight = (x, y) => at("neck", Math.floor(x / cell), Math.floor(y / cell)) > 0;
      /* ...or within a hand of it: he does not stop on the edge of a cell. */
      const nearTight = (x, y) => { if (tight(x, y)) return true; for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4, c = Math.cos(a), s = Math.sin(a); if (tight(x + .22 * c, y + .22 * s) || tight(x + .42 * c, y + .42 * s)) return true; } return false; };
      /* Make the next piece somebody at x, y will need, one at a time. */
      function ahead(x, y, r = 2) {
        const ci = Math.floor(x / cell / C), cj = Math.floor(y / cell / C);
        for (let q = 0; q <= r; q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++) if (Math.max(Math.abs(i), Math.abs(j)) === q && !pieces.has(key(ci + i, cj + j))) { piece(ci + i, cj + j); return true; }
        return false;
      }
      /* What the seed put down here: shafts, and what stands in the rooms. */
      function around(x, y, r) {
        const o = [];
        for (const s of shafts(x - r, y - r, x + r, y + r)) if (Math.hypot(s.x - x, s.y - y) < r && (!known(s.x, s.y) || s.sheet)) o.push({ kind: "well", id: s.id, x: s.x, y: s.y, to: s.to, down: s.to > li, sheet: !!s.sheet });
        for (let j = Math.floor((y - r - 12) / G); j <= Math.floor((y + r + 12) / G); j++) for (let i = Math.floor((x - r - 12) / G); i <= Math.floor((x + r + 12) / G); i++) {
          const t = Q.thing(i, j); if (t && Math.hypot(t.x - x, t.y - y) < r + t.R && !known(t.x, t.y)) o.push({ kind: "prop", ...t });
        }
        for (let J = Math.floor((y - r - 70) / HG); J <= Math.floor((y + r + 70) / HG); J++) for (let I = Math.floor((x - r - 70) / HG); I <= Math.floor((x + r + 70) / HG); I++) {
          const H = Q.hall(I, J); if (!H || len(H.x - x, H.y - y) > r + H.R * 1.3) continue; for (const t of H.things) if (len(t.x - x, t.y - y) < r + t.R) o.push({ kind: "prop", ...t });
        }
        for (let j = Math.floor((y - r - 14) / G); j <= Math.floor((y + r + 14) / G); j++) for (let i = Math.floor((x - r - 14) / G); i <= Math.floor((x + r + 14) / G); i++) for (const t of Q.litter(i, j)) if (len(t.x - x, t.y - y) < r + t.R && !known(t.x, t.y)) o.push({ kind: "prop", ...t });
        if (src.w) { const D = 2.6; for (let j = Math.floor((y - r) / D); j <= Math.floor((y + r) / D); j++) for (let i = Math.floor((x - r) / D); i <= Math.floor((x + r) / D); i++) {
          if (h32(i, j, Q.S + 200) >= .1) continue; const px = (i + h32(i, j, Q.S + 201)) * D, py = (j + h32(i, j, Q.S + 202)) * D; if (len(px - x, py - y) > r || !known(px, py) || dist(px, py) < .3) continue;
          o.push({ kind: "prop", ...Q.make1(pick(SETS.sheet, h32(i, j, Q.S + 203)), px, py, h32(i, j, Q.S + 204) * 6.2832, `${li}:s${i},${j}`, h32(i, j, Q.S + 205)) }); } }
        if (li === 0) for (const t of chests0) if (len(t.x - x, t.y - y) < r + t.R) o.push({ kind: "prop", ...t });
        if (li === END.level && Math.hypot(END.x - x, END.y - y) < r + 2) o.push({ kind: "prop", what: "end", x: END.x, y: END.y, a: .6, k: 0, R: 1, light: PROPS.end.light, id: "end", level: li, s: .5 });
        return o;
      }
      /* The crossings near a spot, where they truly lie: for whatever the game puts down. */
      function crossings(x, y, r) { const o = []; for (let j = Math.floor((y - r - 12) / G); j <= Math.floor((y + r + 12) / G); j++) for (let i = Math.floor((x - r - 12) / G); i <= Math.floor((x + r + 12) / G); i++) { const a = Q.node(i, j); if (!a.on) continue; const c = Q.lies(a.x, a.y); if (Math.hypot(c[0] - x, c[1] - y) < r && !known(c[0], c[1])) o.push({ i, j, x: c[0], y: c[1], room: a.room, thing: Q.thing(i, j) }); } return o; }
      levels0.push({ unknownAt: (x, y) => !known(x, y) });
      return { name: st.name, index: li, style: st, cell, src, downs, low: (x, y) => Q.low(x, y), known, dist, away, ray, tight, nearTight, at, piece, ahead, around, crossings, carry, Q, get made() { return pieces.size; } };
    });
    return levels;
  }

  /* How much tunnel there is, level by level, in metres: every joined pair of
     crossings, measured along the ground as it truly lies. Asked of the seed
     alone; nothing is dug to answer it. */
  function survey(seed, level) {
    const Q = quarry(seed, level), st = LEVELS[level], G = st.G, b = st.box; let m = (st.km || 0) * 1000, links = 0, rooms = 0;
    for (let j = Math.floor(b[1] / G) - 1; j <= Math.ceil(b[3] / G); j++) for (let i = Math.floor(b[0] / G) - 1; i <= Math.ceil(b[2] / G); i++) {
      const a = Q.node(i, j); if (!a.on) continue; if (a.room) rooms++;
      for (const [k, n] of [[0, Q.node(i + 1, j)], [1, Q.node(i, j + 1)], [2, Q.node(i + 1, j + 1)]]) {
        const l = Q.link(a, n, k); if (!l) continue; links++;
        const dx = n.x - a.x, dy = n.y - a.y, L = Math.hypot(dx, dy), mx = (a.x + n.x) / 2 - dy / L * l.bend, my = (a.y + n.y) / 2 + dx / L * l.bend;
        const p = Q.lies(a.x, a.y), q = Q.lies(mx, my), r = Q.lies(n.x, n.y);
        m += Math.max(0, Math.hypot(q[0] - p[0], q[1] - p[1]) + Math.hypot(r[0] - q[0], r[1] - q[1]) - (a.room || a.r) - (n.room || n.r));
      }
    }
    return { metres: m, links, rooms };
  }
  /* Every shaft from level n down, and the crossings of a level and how they
     join: enough to ask whether the bottom can be reached from the top without
     digging anything. */
  function plan(seed, level) {
    const Q = quarry(seed, level), st = LEVELS[level], G = st.G, b = st.box, nodes = new Map(), k2 = (i, j) => i * 100003 + j;
    for (let j = Math.floor(b[1] / G) - 1; j <= Math.ceil(b[3] / G); j++) for (let i = Math.floor(b[0] / G) - 1; i <= Math.ceil(b[2] / G); i++) { const a = Q.node(i, j); if (a.on) nodes.set(k2(i, j), { a, to: [] }); }
    for (const { a, to } of nodes.values()) for (const [k, di, dj] of [[0, 1, 0], [1, 0, 1], [2, 1, 1]]) { const n = nodes.get(k2(a.i + di, a.j + dj)); if (n && Q.link(a, n.a, k)) { to.push(k2(a.i + di, a.j + dj)); n.to.push(k2(a.i, a.j)); } }
    const shafts = []; for (let j = Math.floor(b[1] / SG); j <= Math.ceil(b[3] / SG); j++) for (let i = Math.floor(b[0] / SG); i <= Math.ceil(b[2] / SG); i++) { const s = shaftAt(seed, level, i, j); if (s) shafts.push(s); }
    return { Q, nodes, shafts, key: k2 };
  }
  return { create, survey, plan, shaftAt, main, lastWays, FAR, C, PAD, N, UNKNOWN, SG, HG, CG, LEVELS, PROPS, SETS, DISTRICTS, KINDS, END, h32, noise };
});
