/* The catacombs' rules, in metres and seconds: bodies, turning, light, sight,
   climbing in and out, wounds, batteries and what is off the map. Nothing in here draws or listens
   for keys, and nothing assumes there is one player. A first-person view, or
   another person's game, can run on the same file. x is east, y is south,
   angles run clockwise from east. */
(function (root, factory) {
  if (typeof module === "object" && module.exports)
    module.exports = factory(
      require("./ground.js"),
      require("./mobs.js"),
      require("./crown.js"),
      require("./works.js"),
      require("./dmath.js")
    );
  else
    (root.Catacombs = factory(
      root.CatacombsGround,
      root.CatacombsMobs,
      root.CatacombsCrown,
      root.CatacombsWorks,
      root.CatacombsMath
    )).source = String(factory); // its own text, for multi.js `build`
})(typeof self !== "undefined" ? self : this, function (Ground, Mobs, Crown, Works, Dm) {
  "use strict";
  const Math = Dm.math; // the same maths on every device: rules/dmath.js
  const RULES = {
    body: 0.25, // m, half the width of the shoulders: 0.5 m across
    thin: 0.14, // m, half of him side on, with the pack off his back
    roomy: 0.28, // m: a passage under twice this is a squeeze. Over body, because a gap
    // measured cell by cell can be a hair tighter between the cells
    squeeze: 0.34, // m/s, shuffling sideways
    stow: 0.45, // s to put the flashlight down, or bring it back up
    walk: 1.39,
    careful: 0.6,
    hurry: 2.7, // m/s; a real 1 km is 12 minutes
    /* Stamina (Ric, 2026-12-03: "add in stamina please"; TODO 6). Only sprinting spends it (Ric, 2026-12-02). Ric's numbers,
       the same day: "7 sec to deplete it when full" (then "5 sec stamina"), it "takes [2] sec to start refuling and 12 sec to fully come back",
       and "if it has grey in it you can use the stamina" — no lockout: whatever is back can be run on at once. `windWait`
       is the pause after the last sprint before any comes back (`p.breath`). Over the last `windFade` a sprint slows toward
       a walk, so at the bottom he walks rather than stuttering. `blown` only says he ran it dry, until `windAgain` is
       back, and decides nothing. The page shows it as a small grey bar over his head while it is not full, and that is
       all that shows it (Ric: "remove the breathing"). */
    wind: 5,
    windBack: 12,
    windWait: 2,
    windAgain: 0.3,
    windFade: 0.15,
    turn: 3.5, // rad/s: a look right behind takes about 0.9 s
    away: 0.5, // share of speed left when walking where you are not looking
    step: 0.72, // m between footfalls
    clear: 0.52,
    side: 1.5, // rad off the middle: seen clearly inside, nothing beyond
    hot: 0.2,
    beam: 0.4,
    beamEdge: 0.66, // rad: the bright middle of the beam, where it starts to go, where it ends
    reach: 5, // m: how far the flashlight carries (Ric: 5 m)
    sight: 15, // m: how far off something with its own light can be seen
    climb: 3.2,
    dead: 4, // s
    charge: 600, // ten minutes (Ric, 2026-12-24: "make the flashlights last 10 min instead of 7"); the headlamp runs on the same sets
    swap: 2.6, // s a set of batteries lasts with the light on, and to change them
    /* Step 3 of the build order, lights (Ric, 2026-12-01). Batteries are found now ("Start with 3, find more"): a set is a
       thing in the pack, and going in from the street tops them back up to `cells`. Matches: "you should start with
       matches have like 25 of them". A candle "last 15 min but is the most dim. you can set them down too". The headlamp:
       "headlamps are the best they last 7 min handsfree and are a bit brighter then flashlights. but hardest to get and
       find" (ten since 2026-12-24, with the flashlight), so it runs on the same sets, stays on in squeezes, crawls and searching, and is rare. The lantern burns oil:
       "you can find oil a full oil lantern is 20 min of light brighter then a cndle softer then a flashlight can see more
       angles tho and it does flicker a bit", so it lights all round. Reach and brightness are chosen. */
    cells: 3,
    matches: 25,
    moreLight: 2, // how much more often batteries and candles are found than `stuff` says (Ric, 2026-12-03)
    cellsFound: 0.5, // ...then batteries half as often again, for the Crown (Ric, 2026-12-17: "like 50% less then there is now")
    head: { reach: 5.6, bright: 1.15 },
    candle: { r: 2.4, i: 0.32, burn: 900, c: 2 },
    redBurn: 300, // s a whole red candle would burn: the chest's, at 0.8, lasts 240 (Ric, 2026-12-17: "Bump the red candle to 4 min now since it blocks you"; it was 3)
    redDim: 0.9, // the red candle (the gravediggers' chest, crown.js) is a little dimmer than a candle, and red (c 5) (Ric, 2026-12-04: "a bit dimmer then a normal candle. Just a tiny bit")
    lantern: { r: 4.6, i: 0.68, burn: 1200, c: 4 },
    /* The thing's life (Ric, 2026-12-02: "500, kept between fights"), in shares of yours: 5 is 500. One brought by an
       acolyte's scream stands in the light `braveFor` s the first time, burnt `burns` a second (chosen), then runs as ever. */
    thingLife: 5,
    burns: 0.25,
    braveFor: 2,
    /* The thing following you (2026-12-05, Ric: "do it", to "the thing stalks you"): it walks your way `gap` m behind,
       moving only while you move, so its steps keep time with yours and stop a beat after you stop; never nearer than
       `near` while you move (out of the beam's 5 m), and once you have stood `creep` s with your back to it, it comes in to
       `close`, slowly. After `long` s it either comes for you (it knows where you are for `charge` s) or goes. All chosen. */
    stalk: { gap: 6.5, near: 5.6, close: 4.2, creep: 1.6, long: [25, 45], charge: 4, crumbs: 50 },
    thingHunt: 60,
    thingRetreat: 5,
    blow: 0.36,
    fist: 25, // share of him one blow takes, and s before the thing can land another (the mockup, 54: "It can come back after 25 seconds, not sooner")
    clot: 34,
    mend: 0.005,
    /* One first aid kit each, from the start (Ric, 2026-11-30): it gives back what is missing, up to all of
       him, and is used up by that much and no more. Hit for a quarter, it mends the quarter and three quarters
       are left. It also stops the bleeding. */
    kit: 1,
    /* What is in the pack besides the map, the books and the batteries is a list (`p.bag`) of things that can be
       taken out, put down where somebody else can find them, and picked up again (Ric, 2026-11-30: "make it so you
       can put anything on the ground so someone else can find it and pick it up"): the first aid kit, the chalk,
       pages torn out of the sketchbook, and the weapon off its loop. Going in again from above, he has a kit and
       chalk if he lost them. */
    looks: 8, // shirts, packs and caps to choose from (dress); person2d.js has their colours
    chalkReach: 1.3,
    chalkMarks: 50, // marks a stick of chalk makes before it is gone (Ric, 2026-12-16: "chalk runs out at 50")
    bagSize: 12, // m; and how many places the front of the pack has
    /* Step 4 of the build order (Ric, 2026-12-01: "Stack + 12 places"): things of a kind share a place in the pack, so all
       the batteries are one place, all the candles another, all the bones another, and there are twelve places. Going in
       takes four (the kit, chalk, batteries, matches). A kit, a headlamp and a lantern each keep a place of their
       own: they are each different (papers take none: `tucked`). Matches are one box: more found are put in it. Nothing slows him (Ric: "No"). */
    stack: [
      "cells",
      "candle",
      "matches",
      "oil",
      "fuses", // the mechanic's spares (works.js): a box of three
      "bone",
      "skull",
      "can",
      "bottle",
      "chalk",
      "rounds",
      "piece",
      "sou",
      "earth",
      "tooth"
    ], // a sou, wet earth and a milk tooth: what the Court and the third man leave (HORROR-2)
    // the King's Crown's papers (crown.js) are one place between them: a letter, a confession, a note, a scrap, a map
    papers: [
      "letter",
      "confession",
      "note",
      "scrap",
      "gmap",
      "rednote",
      "slip",
      "order",
      "dirgen",
      "dirpump",
      "dirgate"
    ],
    /* Every paper is tucked into the notebook and takes none of the pack's places (Ric, 2026-12-04: "Any papers go in the
       notebook. They shouldn't take up space in your backpack anyway"): the crown's papers, its map pieces and the pages
       torn out of the sketchbook. */
    // order and dir…: the work order and the directions, the Mechanic's Cap's (works.js)
    tucked: [
      "letter",
      "confession",
      "note",
      "scrap",
      "gmap",
      "rednote",
      "piece",
      "page",
      "slip",
      "order",
      "dirgen",
      "dirpump",
      "dirgate"
    ],
    kept: [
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
      "rednote",
      "slip",
      "order",
      "dirgen",
      "dirpump",
      "dirgate"
    ], // what the dead keep (leaveAll): his own papers
    fixed: [
      "letter",
      "confession",
      "note",
      "scrap",
      "piece",
      "gmap",
      "rednote",
      "order",
      "dirgen",
      "dirpump",
      "dirgate"
    ], // a prize's papers are the team's and cannot be put down (Ric, 2026-12-09: "you shouldnt be able to drop those type of notes"); every prize's go here (KINGS-CROWN.md Part 1)
    /* Bones, skulls, tins and bottles (Ric chose all three: "Throw to make a noise", "Lay a trail", "Keep for later").
       Thrown, one flies where he looks, up to `reach` m or to the wall, and lands with a noise heard `loud` m off: a bottle
       smashes (and is gone), a tin rattles, a skull and a bone clatter. The thing goes to a noise it hears, and for `lure` s
       it is not listening for him unless he is within `close` m. Laid (G, or dragged off the pack), one lies at his feet
       pointing the way he faced. All numbers chosen. */
    unboxed: ["crown", "gskull"], // dropped but never put in a chest: the crown's own rules look for them on the floor (crown.js)
    throw: { reach: 8, speed: 9, loud: { bottle: 18, can: 12, skull: 9, bone: 7 }, lure: 8, close: 3 },
    crawl: 0.32,
    prone: 0.7, // m/s on his belly under a heap of bones, and s to get down or up (chosen)                  // m: how far ahead a chalk mark can be made, on the wall or the floor            // s a fresh wound bleeds, and share of him that comes back each second after
    wade: 0.72, // share of speed left in standing water
    /* Footprints (Ric, 2026-11-30: "there should be footprints that fade after a while"): one at every step, in
       the dust, fading out over `prints` s. None in standing water, where there is nothing to print in, and dark
       wet ones for a few steps after coming out of it. Chosen, not measured. */
    /* What a print is in follows the floor (Ric, 2026-11-30: "Footprints shouldn't work in water and work best in
       mud and don't show up on stone. Like real life"): deep and long-lasting in mud, plain in dust, nothing on
       bare stone or concrete, nothing in water. Boots carry what they last stood in: out of water they leave damp
       marks for `wetSteps` steps, even on stone, which dry in `dries` s; out of mud, muddy ones for `mudSteps`.
       The lives are chosen, not measured. */
    prints: 240,
    wetSteps: 14,
    mudSteps: 10,
    dries: 45,
    life: { mud: 2.5, dust: 1 },
    ripple: 2.2,
    rippleSpeed: 0.3, // a ring from a step in water: s it lasts, m/s it spreads (small water waves go about this fast)
    /* What can be found down there and swung, and the guns. reach in m, arc in rad, wind and rest in s, harm a share
       of somebody (out of his 100), and how far off it is heard, in m.
       Ric, 2026-12-02 (TODO.md, "In order" 1): the longer the wind-up, the harder the hit, and every swung weapon does
       the same damage a second ("all of them except for the gun need to have the same dps"); "if you cant dodge them
       then they cant do much damage", and people react in about 0.25 s, with the connection's delay on top. So
       harm / (wind + rest) is `dps` for every one (test/weapons.test.mjs holds it), and wind is harm x 0.62 s (what puts
       the pick, his number, at 0.4 s). Knife 20, pick 65 and the sledgehammer's 98 are his; the rest follow from the
       rule. Anything over 70 winds up at least 0.5 s. The sledge knocks whoever it hits down for `fell` s, and its rest
       is longer than that, so it cannot land twice on somebody before they are up. */
    dps: 0.4,
    fists: { name: "fists", reach: 0.6, arc: 1.0, wind: 0.1, rest: 0.4, harm: 0.1, noise: 2 }, // his 10; slower than the rest (20 a second) so bare hands never match a weapon
    arms: {
      knife: { name: "knife", reach: 0.72, arc: 1.1, wind: 0.12, rest: 0.38, harm: 0.2, noise: 4, blade: true }, // `blade`: it cuts the operator's wire (TODO 2)
      // only ever had from a cataphile (Ric, 2026-12-02: "sometimes they will trade a bone for a bat"); not in any search table
      bat: { name: "baseball bat", reach: 1.05, arc: 1.6, wind: 0.19, rest: 0.56, harm: 0.3, noise: 8, trade: true },
      crowbar: { name: "crowbar", reach: 1.0, arc: 1.5, wind: 0.22, rest: 0.655, harm: 0.35, noise: 9 },
      bar: { name: "iron bar", reach: 1.08, arc: 1.4, wind: 0.25, rest: 0.75, harm: 0.4, noise: 9 },
      pick: { name: "quarryman's pick", reach: 1.15, arc: 1.2, wind: 0.4, rest: 1.225, harm: 0.65, noise: 10 },
      sledge: { name: "sledgehammer", reach: 1.25, arc: 1.3, wind: 0.6, rest: 1.85, harm: 0.98, noise: 12, fell: 1.5 },
      /* Guns (Ric, 2026-12-02). A round does 75. Every shot is a second of raising the gun (`wind`), then the round goes
         where the line drawn from you says: the first thing along it, or the wall. Heard 100 m off. None is found loose
         or in an ordinary search: the pistol only in floor 4's chests (`gunChest`), the rifle only off a hooded man you
         killed (4 rounds in it), the revolver only won at the roulette table (2 in it; the table is not built). They
         take one kind of round, carried in the pack, at most `rounds.most`. */
      pistol: { name: "pistol", gun: true, wind: 1, rest: 0.35, harm: 0.75, noise: 100, holds: 8 },
      rifle: { name: "bolt-action rifle", gun: true, wind: 1, rest: 1.2, harm: 0.75, noise: 100, holds: 5 },
      revolver: { name: "revolver", gun: true, wind: 1, rest: 0.5, harm: 0.75, noise: 100, holds: 6 }
    },
    // how far the line and a round go, in m ("as far as you can see"), s to load a gun from the pack, and the most rounds
    // carried. One chest in four on floor 4 has a pistol in it, with 0 to 2 rounds loaded
    gunRange: 60,
    rounds: { most: 10, load: 2.2 },
    gunChest: 0.25,
    /* Loose rounds (Ric, 2026-12-02: "they shouldnt be in every bin they should be in certain areas that fit the areas
       and they should be something you have a 50/50 chance on seeing beofre you get a gun"). Only where somebody with a
       gun would have been: on the dead and in their bags, and in the war's bunkers; on floor 4, where the guns are. The
       chance a thing has some, 1 to 4 rounds; tuned so about half of runs see rounds before a gun
       (test/weapons.test.mjs walks it). Never in skeletons, buckets, barrels or carts. */
    ammo: {
      body: 0.08,
      bag: 0.03,
      war: { body: 0.15, bag: 0.1, chest: 0.15, crate: 0.12, trash: 0.04, mattress: 0.06 },
      deep: { chest: 0.12, bag: 0.08 }
    },
    /* Weapons are not lying about (Ric, 2026-11-30: "stuff that you can search through ... so you can
       find weapons. And they need to be hard to find"). They are found by searching, and seldom. */
    slot: 1,
    slotDark: 2, // s to turn over each place in something, one at a time, with a light and without
    /* How many places each thing has to look in, and what else can be in one (weights; `none` is nothing). Chosen. */
    slots: {
      heap: 3,
      body: 4,
      skeleton: 3,
      bag: 4,
      chest: 6,
      crate: 5,
      barrel: 3,
      bucket: 2,
      cart: 4,
      trash: 5,
      mattress: 2,
      sleepingbag: 3,
      ankou: 6
    },
    stuff: {
      body: {
        cross: 0.03,
        none: 5,
        chalk: 0.7,
        bottle: 0.8,
        kit: 0.25,
        cells: 0.28,
        matches: 0.3,
        candle: 0.1,
        headlamp: 0.05
      },
      skeleton: { none: 3, bone: 4, skull: 1, candle: 0.1, matches: 0.06 },
      heap: { none: 2, bone: 4, skull: 2 },
      bag: {
        none: 4,
        can: 1.2,
        bottle: 1,
        chalk: 0.8,
        kit: 0.4,
        cells: 0.4,
        matches: 0.42,
        candle: 0.21,
        oil: 0.06,
        headlamp: 0.06
      },
      // never a totem on the dead, nor in their bags, nor on the Ankou's cart: it would have been used (Ric, 2026-12-01: "Totems
      // won't show up on dead bodies cuz it would have been used"). Only chests and crates may hold one.
      // the cross and the totem are the prizes of the spiritists' table and the operator's switchboard, neither built yet, so
      // until then they turn up very seldom (mobs.js, batch 6)
      chest: {
        cross: 0.05,
        totem: 0.03,
        none: 5,
        bottle: 1,
        can: 0.6,
        chalk: 0.6,
        bone: 0.5,
        kit: 0.5,
        candle: 0.28,
        matches: 0.3,
        oil: 0.2,
        lantern: 0.24,
        cells: 0.16,
        headlamp: 0.04
      },
      crate: { none: 5, bottle: 2.4, can: 1.6, chalk: 0.3, candle: 0.32, oil: 0.24, lantern: 0.16, cells: 0.16 },
      // the containers added 2026-12-01: a barrel of old bottles or lamp oil, a quarryman's bucket with his chalk and candle
      // ends in it, an ore cart with whatever rolled into it, people's rubbish, and what somebody left under a mattress or
      // in a sleeping bag. Lights (step 3) are in most of them; the headlamp is the rarest thing there is (Ric: "hardest to
      // get and find"). All chosen; the test measures what light a walk finds against what it burns.
      barrel: { none: 4, bottle: 2, bone: 0.4, oil: 0.56 },
      bucket: { none: 3, chalk: 1.2, bone: 0.3, candle: 0.21 },
      cart: { none: 5, bone: 1.2, skull: 0.3, chalk: 0.4, can: 0.3, oil: 0.16, lantern: 0.12, candle: 0.14 },
      trash: { none: 5, can: 2.4, bottle: 1.6, chalk: 0.2, cells: 0.32, matches: 0.3, candle: 0.17 },
      mattress: { none: 4, bottle: 0.6, can: 0.5, kit: 0.3, cells: 0.16, candle: 0.14, matches: 0.18 },
      // the Ankou's cart: what the dead had on them (mobs.js, batch 3)
      ankou: { none: 2, cells: 2, kit: 1, chalk: 1, candle: 1, matches: 1, bottle: 0.5 },
      sleepingbag: {
        none: 4,
        can: 1,
        bottle: 0.6,
        chalk: 0.4,
        kit: 0.4,
        cells: 0.24,
        candle: 0.17,
        matches: 0.24,
        headlamp: 0.05
      }
    },
    // chance there is a weapon in it. The new containers are as stingy as the old (an iron bar in a cart, a knife under
    // a mattress), so weapons stay hard to find (Ric, 2026-11-30) though there is more to go through
    /* Something gone through fills again once nobody has been within `refillNear` m of it for `refill` s (Ric chose
       "Slowly, once left (about 20 minutes)", 2026-12-01): a searched route stays poor a while, then has new things in
       it, by new dice. Both numbers chosen. */
    refill: 1200,
    refillNear: 12,
    luck: {
      ankou: 0.35,
      body: 0.16,
      skeleton: 0.07,
      chest: 0.22,
      crate: 0.13,
      bag: 0.18,
      barrel: 0.04,
      bucket: 0,
      cart: 0.08,
      trash: 0.04,
      mattress: 0.06,
      sleepingbag: 0.06
    }
  };
  const wrap = a => {
    a = (a + Math.PI) % (2 * Math.PI);
    return (a < 0 ? a + 2 * Math.PI : a) - Math.PI;
  };
  const smooth = (a, b, x) => {
    const t = Math.max(0, Math.min(1, (x - a) / (b - a)));
    return t * t * (3 - 2 * t);
  };
  /* How bright the flashlight is, d metres off and `off` radians from its
     middle: as the square of the distance, the way light is, and gone by
     `reach`. The picture uses the same two lines. */
  const fade = (d, r = RULES.reach) => (1 - smooth(r * 0.42, r, d)) / (1 + Math.pow(d / 1.9, 2));
  const beam = off =>
    0.62 * (1 - smooth(RULES.beam, RULES.beamEdge, off)) + 0.55 * Math.exp(-Math.pow(off / RULES.hot, 2));

  function create(map, opts = {}) {
    const seed = opts.seed == null ? 1859 : opts.seed,
      S = map.scale,
      levels = opts.levels || Ground.create(map, seed, RULES),
      END = Ground.END; // `levels`: the ground of another world of the same map, shared (a guest's copy for walking ahead, multi.js `predict`: the ground is the same, so it is dug once)
    // the tunnels are fixed; what is lying in them is this world's own
    let game = opts.game == null ? seed : opts.game; // `let`: a world joined over the network takes the host's (load)
    const ramp = { top: map.ramp.top.map(v => v / S), at: map.ramp.switch.map(v => v / S) },
      end = map.ramp.end.map(v => v / S);
    const rd = [end[0] - ramp.top[0], end[1] - ramp.top[1]],
      rl = Math.hypot(...rd);
    rd[0] /= rl;
    rd[1] /= rl;
    const places = map.places
      .filter(p => !map.entrances.some(e => e.px === p.x && e.py === p.y))
      .map(p => ({ ...p, x: p.x / S, y: p.y / S, id: `${p.kind}${p.x},${p.y}` }));
    const events = [],
      players = [],
      blood = [],
      prints = [],
      ripples = [],
      marks = [];
    let made = 0;
    let time = 0,
      rs = (seed * 16807) % 2147483647 || 1;
    const rnd = () => (rs = (rs * 48271) % 2147483647) / 2147483647;

    /* Put a body where it can stand, sliding it off any wall it is in. */
    function settle(l, x, y, r = RULES.body) {
      for (let n = 0; n < 8; n++) {
        const d = l.dist(x, y);
        if (d >= r) return [x, y];
        const g = l.away(x, y);
        x += g[0] * (r - d + 0.002);
        y += g[1] * (r - d + 0.002);
      }
      return l.dist(x, y) >= r - 0.03 ? [x, y] : null;
    }
    /* The ways in: real shafts off the sheet, each with standing room at its
       foot. You come down one and can go back up any of them. */
    const entrances = map.entrances.map(e => {
      const p = settle(levels[0], e.x / S, e.y / S);
      return { kind: "way", id: e.id, name: e.name, level: 0, x: p[0], y: p[1], px: e.px, py: e.py };
    });
    /* The colours somebody chose before going into a server (Ric, 2026-12-02: "before logging in you choose your colors.
       Shirt backpack and head"): which of `RULES.looks` shirts, packs and caps, as three numbers. Kept on the player, so
       it is saved and sent with the world like anything else, and set only through the `dress` action. The colours
       themselves are person2d.js's; the rules only hold the choice. */
    function dress(p, d) {
      /* A fourth number is the King's Crown worn on his head (Ric, 2026-12-10, out with the crown): 1 still, 2 shimmering
         (never died the game he earned it); 3 and 4 are the mechanic's cap, blue and black, and blue and gold (the same
         two, 2026-12-24). Drawing only, like the colours; nothing in the rules reads it. */
      if (
        !p ||
        !Array.isArray(d) ||
        (d.length !== 3 && d.length !== 4) ||
        !d.slice(0, 3).every(n => Number.isInteger(n) && n >= 0 && n < RULES.looks)
      )
        return false;
      if (d.length === 4 && ![0, 1, 2, 3, 4].includes(d[3])) return false;
      p.dress = d.slice();
      return true;
    }
    /* The name somebody goes by in a server (Ric, 2026-12-02: "the name of the server and your character edit and name"),
       cut the way the room list cuts a player's name: twelve letters, numbers, spaces, ' and -. Drawn over them for
       everybody else; empty is nameless. Set only through the `rename` action, like `dress`. */
    function rename(p, n) {
      if (!p || typeof n !== "string") return false;
      p.name = n
        .replace(/[^\p{L}\p{N} '-]/gu, "")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 12);
      return true;
    }
    /* Which site account somebody plays as, if any (2026-12-10, docs/ACCOUNTS.md): a short tag the page makes from the
       account, never the account itself. Only a prize's checker reads it, to know whose win a replay shows; set only
       through the `sign` action, by the player himself, so nobody can put their tag on somebody else. */
    function sign(p, t) {
      if (!p || typeof t !== "string" || !/^[0-9a-f]{16}$/.test(t)) return false;
      p.acct = t;
      return true;
    }
    function join() {
      const p = {
        id: players.length,
        level: 0,
        x: entrances[0].x,
        y: entrances[0].y,
        look: 2.6,
        body: 2.6,
        vx: 0,
        vy: 0,
        wx: 1,
        wy: 0,
        speed: 0,
        lamp: true,
        walked: 0,
        gait: 0,
        steps: 0,
        squeeze: false,
        axis: 0,
        face: 0,
        up: 1,
        going: 0,
        went: false,
        ex: 0,
        ey: 0,
        idle: 0,
        out: !!opts.above,
        way: entrances[0].id,
        climb: 0,
        climbTo: 0,
        dead: 0,
        off: 0,
        dread: 0,
        deaths: 0,
        hp: 1,
        wind: 1,
        blown: false,
        breath: 0,
        bleed: 0,
        drip: 0,
        hit: 0,
        charge: 1,
        swap: 0,
        busy: false,
        pack: 0,
        read: 0,
        bag: [],
        mark: "arrow",
        crawl: false,
        prone: 0,
        climbDown: false,
        arm: null,
        loaded: 0,
        load: 0,
        down: 0,
        swing: 0,
        struck: false,
        found: false,
        been: {},
        search: 0,
        into: null,
        use: null,
        hold: "torch",
        lit: true,
        dress: [0, 0, 0],
        name: "",
        run: track()
      };
      restock(p);
      players.push(p);
      return p;
    }
    const me = join();
    /* Come down one of the shafts. */
    function goDown(p, id) {
      const e = entrances.find(w => w.id === id);
      if (!e || !p.out) return false;
      unswap(p);
      /* Going up mends and refills nothing (2026-12-25): alive, he is as hurt as he was when he left, and the flashlight
         has what it had. Only the dead start whole; a new flashlight comes with a full set in `restock`. */
      const alive = p.hp > 0;
      Object.assign(p, {
        out: false,
        way: id,
        inAt: time,
        level: 0,
        x: e.x,
        y: e.y,
        vx: 0,
        vy: 0,
        speed: 0,
        squeeze: false,
        up: 1,
        lamp: true,
        off: 0,
        dread: 0,
        dead: 0,
        hp: alive ? p.hp : 1,
        wind: 1,
        blown: false,
        breath: 0,
        bleed: alive ? p.bleed : 0,
        hit: 0,
        swap: 0,
        busy: false,
        pack: 0,
        read: 0,
        crawl: false,
        prone: 0,
        climbDown: true,
        climb: RULES.climb / 2,
        climbTo: 0,
        swing: 0,
        load: 0,
        down: 0,
        search: 0,
        into: null,
        found: false,
        wetFeet: 0,
        mudFeet: 0
      });
      let best = -1;
      for (let i = 0; i < 24; i++) {
        const a = (i / 24) * 6.283,
          r = levels[0].ray(p.x, p.y, a, 6);
        if (r > best) {
          best = r;
          p.look = p.body = wrap(a);
        }
      }
      if (p.lost) {
        p.lost = false;
        restock(p);
      }
      if (mobs) mobs.enter(p);
      if (crown) crown.rejoined(p);
      events.push({ type: "in", who: p.id, at: id });
      return true;
    }
    /* Back up into the air, or given up on. */
    function goUp(p, how) {
      unswap(p);
      const t = held(p);
      if (t && t.lit) t.lit = false;
      if (how === "gone" || how === "quit") ended(p, "left");
      runOf(p).cut = true;
      Object.assign(p, { out: true, climb: 0, dead: 0, vx: 0, vy: 0, speed: 0, squeeze: false, busy: false, swap: 0 });
      if (how === "gone") p.gone = true;
      events.push({ type: "out", who: p.id, how });
      if (crown) crown.out(p, how);
    } // `gone`: off the server for good (a rejoin is a new player); the Borrowed counts who is left (mobs.js `latches`)
    /* A saved game opened again (2026-12-16, rules/keep.js): everybody in it but the host is away until they come back.
       Away is gone (the Borrowed and the prize count without them, crown.js `out`), up top so nothing below meets them,
       with the crown or the third man's skull left where they stood, as a lost connection leaves them. `back` puts them
       where they were, with everything else they had; a fresh start for the cast's timers on them (mobs.js `enter`). */
    function away(p) {
      if (!p || p.gone) return false;
      p.away = { out: !!p.out };
      unswap(p);
      if (crown) crown.out(p, "quit");
      Object.assign(p, { out: true, gone: true, climb: 0, vx: 0, vy: 0, speed: 0, busy: false, swap: 0 });
      return true;
    }
    function back(p) {
      if (!p || !p.away) return false;
      p.out = p.away.out;
      delete p.away;
      p.gone = false;
      p.came = true; // leaving again, they are offered again (multi.js `leave`)
      if (!p.out && mobs) mobs.enter(p);
      if (crown) crown.rejoined(p);
      events.push({ type: "back", who: p.id });
      return true;
    }
    /* How strong his light is: the batteries' charge, and nothing else (Ric, 2026-12-17: "make it so the brightness of the
       flashlight directly coorispoinds with the percentage"): at 60% it is 60% as bright, and its reach comes in with it.
       It was full to the last quarter, then fading. A flashlight going flat does not flicker (2026-11-30). */
    /* Which light is in his hand: the flashlight (`use` null), or the headlamp, a candle or the lantern from the pack (`use`
       is its id). One at a time. The flashlight's set is `p.charge`; the headlamp's is on the headlamp, so it keeps it
       when put down. `power` is the beam's (flashlight or headlamp), `glow` a candle's or the lantern's, all round. */
    const held = p => {
      if (!p.use) return null;
      const t = p.bag.find(q => q.id === p.use);
      if (!t) p.use = null;
      return t || null;
    };
    const kindOf = p => {
      const t = held(p);
      return !t ? "torch" : t.what === "headlamp" ? "head" : t.what;
    };
    const beams = p => {
      const k = kindOf(p);
      return k === "torch" || k === "head";
    };
    const cellOf = p => {
      const t = held(p);
      return !t ? (p.torchless ? 0 : p.charge) : t.what === "headlamp" ? t.charge : 0;
    };
    const fuelOf = t => (t.what === "candle" ? t.left : t.oil);
    /* a small thing can make it dip for a second (mobs.js), and the wax man seals it at half for five minutes */
    /* Each beam has its own switch (Ric, 2026-12-05: "make it so the flashlights dont drain when clicked off"): `p.lamp` is
       his own flashlight's, and a headlamp's or another flashlight's is `on` on the thing itself. **A beam in the pack is
       off** (Ric, 2026-12-24: "flahslight should turn off if its put in ur pack", over the old rule that it ran flat in
       there): it uses nothing, and his flashlight back in his hand is as he had it, on or off (`p.lamp` remembers). */
    const switched = p => {
      const t = held(p);
      return t && t.what === "headlamp" ? !!t.on : !!p.lamp;
    };
    function beamOff(p) {
      const t = held(p);
      if (t && t.what === "headlamp") t.on = false;
      else p.lamp = false;
    }
    function beamOn(p) {
      const t = held(p);
      if (t && t.what === "headlamp") t.on = true;
      else if (!t) p.lamp = true;
    }
    // the Borrowed close by in the dark: your light catches, stutters and holds (2026-12-05; `toggle`), counted back from the end
    const FLICK = [1, 1, 0, 0.4, 0, 0, 1, 0, 0.2, 0, 1];
    const power = p => {
      if (!beams(p)) return 0;
      const c = cellOf(p);
      return (
        (!switched(p) || p.swap > 0 || c <= 0 || p.out ? 0 : Math.min(1, c)) *
        (p.dip > time ? 0.15 : 1) *
        (p.sealed > time ? 0.5 : 1) *
        (p.dark > time ? 0 : 1) *
        (p.flick > time ? FLICK[Math.floor((p.flick - time) / 0.08) % FLICK.length] : 1)
      );
    }; // `dark`: the Choir puts every light out
    const reachOf = p =>
      (kindOf(p) === "head" ? RULES.head.reach : RULES.reach) * (0.35 + 0.65 * Math.min(1, power(p) * 1.25));
    /* how far up the beam is: a headlamp is on his head, so it is never put down to go side on or crawl */
    const lifted = p => (kindOf(p) === "head" ? 1 : p.up);
    /* a candle's or the lantern's light, fading over the last tenth of what it burns */
    function glow(p) {
      const t = held(p);
      if (!t || !t.lit || p.out || p.dead || !RULES[t.what] || !RULES[t.what].burn) return 0;
      return RULES[t.what].i * (t.red ? RULES.redDim : 1) * Math.min(1, fuelOf(t) * 10);
    }
    const shining = p => !p.dead && ((power(p) > 0 && lifted(p) > 0.5) || glow(p) > 0);
    /* enough to read the pack and the map by, 0 to 1 */
    const lightOf = p => (p.dead ? 0 : Math.max(lifted(p) > 0.5 || p.busy ? power(p) : 0, Math.min(1, glow(p) * 1.6)));
    /* Change the batteries in the light in hand (the flashlight's if he is holding a candle or the lantern). The set he
       chose (`id`, a set tapped in the pack), else the fullest, comes out of the pack as he starts; "none" if there is
       none, "nolight" with no flashlight and no headlamp on, and he keeps the set (2026-12-26: it was lost). The set that
       was in the light goes into the pack when he is done, at whatever it had left (Ric, 2026-12-17: "when you remove a
       battery you put it in your backpack at whatever percent it was"), flat ones too. */
    function change(p = me, id) {
      if (p.out || p.dead || p.climb || p.squeeze || p.swap) return false;
      const t = held(p),
        head = !!t && t.what === "headlamp";
      if (!head && p.torchless) return "nolight";
      let k = id ? p.bag.findIndex(t => t.id === id && t.what === "cells") : -1;
      if (k < 0)
        for (let i = 0; i < p.bag.length; i++)
          if (p.bag[i].what === "cells" && (k < 0 || cellCharge(p.bag[i]) > cellCharge(p.bag[k]))) k = i;
      if (k < 0) return "none";
      const set = p.bag.splice(k, 1)[0];
      used(p, 0);
      p.swapFor = head ? t.id : null;
      p.swapIn = cellCharge(set);
      p.swapOut = head ? t.charge || 0 : p.charge;
      p.swap = RULES.swap;
      p.busy = false;
      p.vx = p.vy = 0;
      events.push({ type: "changing", who: p.id });
      return true;
    }
    /* Cut off in the middle of changing them (up, away, dead): the new set never went in, so it goes back in his pack, or
       at his feet, and is not counted as used (2026-12-25: it was lost). The old one never left the light. */
    function unswap(p) {
      if (p.swapIn != null) {
        const set = fresh("cells", { charge: p.swapIn });
        if (room(p, "cells", set)) pack(p, set);
        else lay(p, set);
        runOf(p).n[0]--;
      }
      p.swap = 0;
      p.swapFor = p.swapIn = p.swapOut = null;
    }
    /* Strike a match: true if he had one. */
    function match(p) {
      const k = p.bag.findIndex(t => t.what === "matches" && t.n > 0);
      if (k < 0) return false;
      const b = p.bag[k];
      b.n--;
      if (b.n <= 0) p.bag.splice(k, 1);
      used(p, 2);
      events.push({ type: "match", who: p.id });
      return true;
    }
    function putOut(p) {
      const t = held(p);
      if (t && t.lit) t.lit = false;
    }
    /* Do what a light in the pack is for, tapped: put the headlamp on or take it off; take a candle or the lantern in hand
       and light it (a match each time), or put it away; pour oil into the lantern; put a set of batteries in. Says what
       happened, for the page. */
    function light(p = me, id) {
      if (p.out || p.dead || p.climb || p.swap) return null;
      if (id === "torch") {
        if (p.torchless) return null;
        if (!p.use) return toggle(p);
        putOut(p);
        p.use = null;
        return "torchback";
      } // his own flashlight: switched, or out of the pack
      const t = p.bag.find(q => q.id === id);
      if (!t) return null;
      if (t.what === "cells") {
        const r = change(p, t.id);
        return r === true ? "changing" : r === "nolight" ? r : "none";
      }
      // the cross: held up ten seconds at a time, cracking a little each time; three uses (the mockup's "The cross")
      if (t.what === "cross") {
        if (p.cross > time) return "held";
        p.cross = time + 10;
        t.left = Math.max(0, (t.left == null ? 1 : t.left) - 1 / 3);
        if (t.left <= 0.01) p.bag.splice(p.bag.indexOf(t), 1);
        events.push({ type: "cross", who: p.id, left: t.left });
        return "cross";
      }
      if (t.what === "matches") return "matches";
      if (t.what === "headlamp") {
        if (p.use === t.id) {
          p.use = null;
          return "headoff";
        }
        putOut(p);
        p.use = t.id;
        t.on = true;
        return t.charge > 0 ? "headon" : "headflat";
      }
      // another flashlight, found or taken off the dead: into his hand, switched on, and his own into the pack in its place, switched off
      if (t.what === "flashlight") {
        putOut(p);
        p.use = null;
        const k = p.bag.indexOf(t);
        if (p.torchless) p.bag.splice(k, 1);
        else p.bag[k] = fresh("flashlight", { charge: p.charge, on: false });
        p.torchless = false;
        p.charge = t.charge || 0;
        p.lamp = p.charge > 0;
        return "torchswap";
      }
      if (t.what === "oil") {
        const L = p.bag.find(q => q.what === "lantern");
        if (!L) return "nolantern";
        if (L.oil > 0.99) return "full";
        const give = Math.min(1 - L.oil, t.left);
        L.oil += give;
        t.left -= give;
        if (t.left <= 0.005) p.bag.splice(p.bag.indexOf(t), 1);
        return "filled";
      }
      if (t.what === "candle" || t.what === "lantern") {
        if (p.use === t.id) {
          if (t.lit) events.push({ type: "extinguished", who: p.id });
          t.lit = false;
          p.use = null;
          return "away";
        }
        if (t.what === "lantern" && t.oil <= 0.005) return "dry";
        if (!match(p)) return "nomatch";
        putOut(p);
        t.lit = true;
        lit1(p, t);
        p.use = t.id;
        events.push({ type: "lit", who: p.id, what: t.what });
        return "lit";
      }
      return null;
    }
    /* The light switch (a click, F, or Light on a phone): the beam on or off, or a candle or the lantern put out or lit
       again with a match. */
    function toggle(p = me) {
      if (p.dead || p.climb || p.out || p.swap) return null;
      const t = held(p);
      if (t && (t.what === "candle" || t.what === "lantern")) {
        if (t.lit) {
          t.lit = false;
          events.push({ type: "extinguished", who: p.id });
          return "out";
        }
        if (t.what === "lantern" && t.oil <= 0.005) return "dry";
        if (!match(p)) return "nomatch";
        t.lit = true;
        lit1(p, t);
        events.push({ type: "lit", who: p.id, what: t.what });
        return "lit";
      }
      if (cellOf(p) <= 0) return "dead";
      if (switched(p)) beamOff(p);
      else {
        beamOn(p);
        if (mobs && mobs.lurking(p, mobs.MOBS.borrowed.flicker)) {
          p.flick = time + FLICK.length * 0.08;
          events.push({ type: "flicker", who: p.id });
        }
      }
      events.push({ type: "switched", who: p.id });
      return switched(p) ? "on" : "off";
    }
    /* Burn a candle or the lantern for dt: false once there is nothing left. */
    function burnOne(t, dt) {
      const L = RULES[t.what];
      if (t.what === "candle") {
        // the red candle from the chest (left 0.8) burns 4 minutes (Ric, 2026-12-17; it was 3)
        t.left = Math.max(0, t.left - dt / (t.red ? RULES.redBurn : L.burn));
        return t.left > 0;
      }
      t.oil = Math.max(0, t.oil - dt / L.burn);
      return t.oil > 0;
    }
    function fresh(what, more) {
      return { id: "t" + made++, what, ...more };
    }
    /* The pack's places: a kind that stacks is one place however many there are, anything else is one each. */
    // declared, not assigned, because going in (`restock`) asks them before this line is reached
    /* A set of batteries keeps its own charge (Ric, 2026-12-17: "if you look at them in your backpack they say the % if
       they are the same percent they stack"): sets stack by whole percent, so a part-used one takes a place of its own.
       A set with no `charge` is a full one (found, and every set before 2026-12-17). */
    function cellCharge(t) {
      return t && t.charge != null ? t.charge : 1;
    }
    function cellPct(t) {
      return Math.round(cellCharge(t) * 100);
    }
    function placeOf(t) {
      if (RULES.tucked.includes(t.what)) return null;
      if (t.what === "cells") return "cells:" + cellPct(t);
      return RULES.stack.includes(t.what) && !t.red ? t.what : t.id;
    } // the red candle is not one of the candles
    function placesIn(p) {
      const s = new Set(p.bag.map(placeOf));
      s.delete(null);
      return s.size;
    }
    function room(p, what, t) {
      if (RULES.tucked.includes(what)) return true;
      if (what === "cells") {
        const k = "cells:" + cellPct(t);
        return p.bag.some(q => q.what === "cells" && placeOf(q) === k) || placesIn(p) < RULES.bagSize;
      }
      if (what === "rounds") {
        const b = p.bag.find(t => t.what === "rounds");
        return b ? b.n < RULES.rounds.most : placesIn(p) < RULES.bagSize;
      }
      return (
        (RULES.stack.includes(what) && p.bag.some(t => t.what === what)) ||
        (RULES.papers.includes(what) && p.bag.some(t => RULES.papers.includes(t.what))) ||
        placesIn(p) < RULES.bagSize
      );
    }
    /* Into the pack: matches go into the box he has, everything else in with its kind or a place of its own. */
    function pack(p, t) {
      // rounds are counted, as matches are, and no more than `rounds.most` carried: what does not fit is left in t
      if (t.what === "rounds") {
        const b = p.bag.find(q => q.what === "rounds"),
          most = RULES.rounds.most,
          k = Math.min(t.n, most - (b ? b.n : 0));
        t.n -= k;
        if (b) {
          b.n += k;
          return b;
        }
        const n = fresh("rounds", { n: k });
        if (k) p.bag.push(n);
        return n;
      }
      if (t.what === "matches") {
        const b = p.bag.find(q => q.what === "matches");
        if (b) {
          b.n += t.n;
          return b;
        }
      }
      p.bag.push(t);
      share(p, t);
      return t;
    }
    /* A paper one of the group finds, everybody in the group has (Ric, 2026-12-06: "everyone in the group gets all those
       documents"). A copy each, the same id, so nobody gets it twice. Not the slip: "I got you" is only for the one he got. */
    function share(p, t) {
      if (!RULES.tucked.includes(t.what) || t.what === "slip") return;
      for (const q of players)
        if (q !== p && !q.bag.some(o => o.id === t.id)) q.bag.push(JSON.parse(JSON.stringify(t)));
    }
    /* What a thing found down there has left in it, by a number 0 to 1 from the dice: a kit partly used, a few matches, a
       candle burnt down some way, a flask partly full, a lantern with a little oil, a headlamp on part of a set. */
    const more = (what, u) =>
      ({
        cross: { left: 1 },
        kit: { left: RULES.kit * (0.3 + 0.7 * u) },
        matches: { n: 3 + Math.floor(u * 13) },
        candle: { left: 0.35 + 0.65 * u, lit: false },
        oil: { left: 0.4 + 0.6 * u },
        lantern: { oil: 0.4 * u, lit: false },
        headlamp: { charge: 0.2 + 0.6 * u }
      })[what] || {};
    /* Going up and down again tops nothing up (Ric, 2026-12-06: going to the surface was a way to duplicate batteries and
       gear): restock runs once on joining, and again only after a death below the first floor left his pack down there. */
    /* Going in again: a full kit if he has none with anything left in it (a used-up one is swapped for it, in its own
       place), and chalk if he has none. The pack still holds eight, so what does not fit is
       left at the foot of the shaft where it can be picked up. Nothing is thrown away. */
    function restock(p) {
      if (p.torchless) {
        p.torchless = false;
        p.charge = 1;
      } // a new flashlight from the car
      const used = p.bag.find(t => t.what === "kit" && t.left <= 0.005);
      if (!p.bag.some(t => t.what === "kit" && t.left > 0.005)) {
        if (used) used.left = RULES.kit;
        else p.bag.push(fresh("kit", { left: RULES.kit }));
      }
      if (!p.bag.some(t => t.what === "chalk")) p.bag.push(fresh("chalk"));
      // batteries back up to three sets, and matches to 25 (step 3, 2026-12-01)
      for (let c = p.bag.filter(t => t.what === "cells").length; c < RULES.cells; c++) p.bag.push(fresh("cells"));
      {
        const boxes = p.bag.filter(t => t.what === "matches"),
          n = boxes.reduce((a, t) => a + t.n, 0);
        if (n < RULES.matches) {
          if (boxes.length) boxes[0].n += RULES.matches - n;
          else p.bag.push(fresh("matches", { n: RULES.matches }));
        }
      }
      let n = 0;
      // a place at a time: what is only carried (the whole of its place), then a second kit (pages are in the notebook)
      while (placesIn(p) > RULES.bagSize) {
        let k = -1;
        {
          const j = ["bone", "skull", "can", "bottle"].find(w => p.bag.some(t => t.what === w));
          if (j) {
            for (const t of p.bag.filter(t => t.what === j)) {
              lay(p, t);
              n++;
            }
            p.bag = p.bag.filter(t => t.what !== j);
            continue;
          }
        }
        if (k < 0) k = p.bag.findIndex((t, i) => t.what === "kit" && p.bag.findIndex(o => o.what === "kit") < i);
        // then the last thing he packed that going in does not give him, never the crown: pages used to be what went here,
        // and since they are tucked in the notebook (2026-12-04) a pack of crosses went in four places over
        if (k < 0)
          k = p.bag.findLastIndex(
            t => placeOf(t) !== null && !["kit", "chalk", "cells", "matches", "crown"].includes(t.what)
          );
        if (k < 0) break;
        lay(p, p.bag.splice(k, 1)[0]);
        n++;
      }
      if (n) events.push({ type: "spill", who: p.id, n });
    }
    const kitOf = p => p.bag.find(t => t.what === "kit" && t.left > 0.005) || p.bag.find(t => t.what === "kit");
    /* Use the first aid kit: "whole" if there is nothing to mend, "empty" if it is used up, else what it gave. */
    function patch(p = me, kit = kitOf(p)) {
      if (p.out || p.dead || p.climb || p.squeeze || p.swap) return null;
      if (kit && kit.what !== "kit") return null; // the page only sends kits; a guest's page is not to be trusted
      if (!kit || kit.left <= 0.005) return "empty";
      const need = 1 - p.hp;
      if (need < 0.01 && p.bleed <= 0) return "whole";
      const give = Math.min(need, kit.left);
      p.hp += give;
      kit.left = Math.max(0, kit.left - give);
      p.bleed = 0;
      events.push({ type: "patched", who: p.id, give, left: kit.left });
      return give;
    }
    /* The weapon in his hand goes into his pack when he takes up another (Ric, 2026-12-22: "you cant put the knife in your
       backpack and put the crowbar in your hand for some reason it puts the knife back into the chest"), a place each, a
       gun with its rounds in it. Only with no room for it is it left behind, as it always was. True if his hand is free. */
    const asThing = p => fresh(p.arm, RULES.arms[p.arm].gun ? { loaded: p.loaded } : {});
    function sheathe(p) {
      if (!p.arm) return true;
      if (!room(p, p.arm)) return false;
      pack(p, asThing(p));
      p.arm = null;
      p.loaded = p.load = p.swing = 0;
      return true;
    }
    /* A weapon out of the pack into his hand, and the one there into its place; no `id`, and his own is put away. */
    function wield(p, id) {
      if (p.out || p.dead || p.climb) return false;
      if (id == null) return !!p.arm && sheathe(p);
      const k = p.bag.findIndex(t => t.id === id);
      if (k < 0 || !RULES.arms[p.bag[k].what]) return false;
      const t = p.bag.splice(k, 1)[0];
      sheathe(p);
      p.arm = t.what;
      p.loaded = t.loaded || 0;
      p.load = p.swing = 0;
      return true;
    }
    /* A swap with somebody living (a cataphile): one `want` out of the pack for `give`, a weapon onto the loop (the one
       there goes into the pack, or down if it is full) or a thing into the pack. Nothing changes hands if he has none to spare or there is no room. */
    function trade(p, want, give) {
      const k = p.bag.findIndex(t => t.what === want && t.id !== p.use && t.id !== p.swapFor);
      if (k < 0) return false;
      const was = p.bag.splice(k, 1)[0];
      if (!RULES.arms[give] && !room(p, give)) {
        p.bag.splice(k, 0, was);
        return false;
      }
      if (RULES.arms[give]) {
        if (!sheathe(p)) drop(p);
        p.arm = give;
        p.loaded = 0;
        p.swing = 0;
      } else {
        const t = pack(p, fresh(give, more(give, 0.7)));
        if (t.lit) t.lit = false;
      }
      return true;
    }
    /* Put something in the pack: a torn-out page, or whatever is handed in. */
    function stow(p, what, more) {
      if (!room(p, what, more)) return null;
      return pack(p, fresh(what, more));
    }
    /* Put something from the pack (or the weapon, "arm") down at his feet, where anybody can find it. */
    function putDown(p, id) {
      if (p.out || p.dead || p.climb) return false;
      if (id === "arm") {
        if (!p.arm) return false;
        drop(p, true);
        return true;
      }
      if (id === "torch") {
        if (p.torchless || (p.swap && !p.swapFor)) return false;
        lay(p, fresh("flashlight", { charge: p.charge, on: false }), true);
        p.torchless = true;
        p.lamp = false;
        return true;
      } // his own flashlight, down
      const k = p.bag.findIndex(t => t.id === id);
      if (k < 0 || RULES.fixed.includes(p.bag[k].what)) return false;
      if (p.swapFor === id) return false; // its batteries are being changed: it stays where it is, on his head
      if (p.use === id) p.use = null;
      lay(p, p.bag.splice(k, 1)[0], true);
      return true;
    }
    /* ---- throwing, and laying a trail (step 4) ---- */
    const flying = [],
      THROWN = ["bottle", "can", "skull", "bone"];
    /* Throw a bone, a skull, a tin or a bottle (the one asked for, else the loudest he has) where he is looking. */
    function hurl(p = me, id) {
      if (p.out || p.dead || p.climb || p.squeeze || p.crawl || p.swap || p.into) return null;
      const t = id ? p.bag.find(q => q.id === id) : THROWN.map(w => p.bag.find(q => q.what === w)).find(Boolean);
      if (!t || !RULES.throw.loud[t.what]) return null;
      const T = RULES.throw,
        l = levels[p.level],
        d = Math.max(0.4, Math.min(T.reach, l.ray(p.x, p.y, p.look, T.reach) - 0.3)),
        x1 = p.x + Math.cos(p.look) * d,
        y1 = p.y + Math.sin(p.look) * d;
      p.bag.splice(p.bag.indexOf(t), 1);
      flying.push({
        what: t.what,
        thing: t,
        level: p.level,
        who: p.id,
        x0: p.x,
        y0: p.y,
        x1,
        y1,
        t0: time,
        dur: d / T.speed + 0.12,
        spin: rnd() * 6.283
      });
      events.push({ type: "threw", who: p.id, what: t.what });
      used(p, 4);
      return t.what;
    }
    /* ---- the way each of us went, and what we used up (2026-12-20) ----
       Ric: "when its finnished everyone can see where everyone traveled. like a strava map almost lol. and with the
       different colors", then "maybe even say how many batteries and candles you went through". Kept on the player
       (`p.run`), so it is saved, sent to whoever joins and carried in a kept game like the rest of him. Nothing in the
       rules reads it and nothing shows it until the crown is out (draw/crown.js `summary`, draw/route-map.js): down
       there nothing remembers a tunnel for you.
       `legs`: one per stretch on one floor, { L, p: [x, y, t, ...] }, x and y in tenths of a metre and t in whole
       seconds, a point every RUN.gap metres walked, a straight run kept as its two ends. `n`: sets of batteries changed,
       candles lit, matches struck, chalk marks made, things thrown. `m`: metres walked. `ink`: the order he first came
       down in, which is his pencil on the map and never handed on. `ends`: where he died or left the server. */
    const RUN = { gap: 3, bend: 0.4, still: 20, jump: 15, long: 40 };
    function track() {
      return { ink: null, legs: [], n: [0, 0, 0, 0, 0], m: 0, ends: [], deep: 0, cut: true, lx: 0, ly: 0 };
    }
    // a world saved before the record began has players without one
    const runOf = p => p.run || (p.run = track());
    const used = (p, k) => runOf(p).n[k]++;
    /* a candle counts once, the first time it is lit, whoever lights it after; the red candle is not one of the candles */
    function lit1(p, t) {
      if (t.what !== "candle" || t.red || t.once) return;
      t.once = true;
      used(p, 1);
    }
    function trace(p) {
      if (p.out || p.dead || p.found) return;
      const r = runOf(p),
        x = Math.round(p.x * 10),
        y = Math.round(p.y * 10),
        t = Math.round(time);
      let g = r.legs[r.legs.length - 1];
      const d = g && !r.cut && g.L === p.level ? Math.hypot(x - r.lx, y - r.ly) / 10 : Infinity;
      if (d === Infinity || d > RUN.jump) {
        if (r.ink == null) r.ink = players.filter(q => q.run && q.run.ink != null).length;
        r.legs.push({ L: p.level, p: [x, y, t] });
        r.cut = false;
        r.deep = Math.max(r.deep, p.level);
        r.lx = x;
        r.ly = y;
        return;
      }
      if (d < RUN.gap) return;
      r.m += d;
      r.lx = x;
      r.ly = y;
      const q = g.p,
        n = q.length;
      // he stood a while: the line waits where he stood until he set off again
      if (t - q[n - 1] > RUN.still) {
        q.push(q[n - 3], q[n - 2], Math.max(q[n - 1], t - Math.round(d / 1.4)), x, y, t);
        return;
      }
      // a straight run is kept as its two ends: the last point goes if it is on the line from the one before to here
      if (n >= 6 && (q[n - 6] !== q[n - 3] || q[n - 5] !== q[n - 2])) {
        const ax = q[n - 6],
          ay = q[n - 5],
          bx = q[n - 3],
          by = q[n - 2],
          L = Math.hypot(x - ax, y - ay);
        if (L > 0 && L / 10 <= RUN.long) {
          const off = Math.abs((x - ax) * (ay - by) - (y - ay) * (ax - bx)) / L / 10;
          if (off <= RUN.bend) {
            q[n - 3] = x;
            q[n - 2] = y;
            q[n - 1] = t;
            return;
          }
        }
      }
      q.push(x, y, t);
    }
    function ended(p, what) {
      if (p.out) return;
      const r = runOf(p);
      r.ends.push({ what, L: p.level, x: Math.round(p.x * 10), y: Math.round(p.y * 10), t: Math.round(time) });
      r.cut = true;
    }
    /* Where something thrown is at time t, and how high (0 to 1), for the picture. */
    const aloft = f => {
      const u = Math.min(1, (time - f.t0) / f.dur);
      return { x: f.x0 + (f.x1 - f.x0) * u, y: f.y0 + (f.y1 - f.y0) * u, h: 4 * u * (1 - u), a: f.spin + u * 9 };
    };
    function land(f) {
      const T = RULES.throw,
        q = settle(levels[f.level], f.x1, f.y1, 0.08) || [f.x1, f.y1];
      if (f.what !== "bottle") {
        dropped.push({
          kind: "item",
          id: "d" + f.thing.id + ":" + f.who + ":" + (time | 0),
          what: f.what,
          thing: f.thing,
          level: f.level,
          x: q[0],
          y: q[1],
          a: f.spin
        });
        trim();
      }
      events.push({
        type: f.what === "bottle" ? "smash" : "landed",
        who: f.who,
        what: f.what,
        x: q[0],
        y: q[1],
        level: f.level
      });
      noise(f.level, q[0], q[1], T.loud[f.what]);
      if (mobs) mobs.landed(f.level, q[0], q[1]);
    }
    /* A noise at x, y heard `r` m off: the thing goes to it, and for a while is not listening for anybody else. */
    function noise(level, x, y, r) {
      if (
        thing.mode === "gone" ||
        thing.mode === "flee" ||
        thing.level !== level ||
        Math.hypot(thing.x - x, thing.y - y) > r
      )
        return false;
      thing.sx = x;
      thing.sy = y;
      thing.lost = 0;
      thing.decoy = RULES.throw.lure;
      thing.think = 0;
      events.push({ type: "lured", x, y });
      return true;
    }
    /* Lay one at his feet, pointing the way he faces: a bone first, then a skull, a tin, a bottle. */
    function mark(p = me) {
      if (p.out || p.dead || p.climb) return null;
      const t = ["bone", "skull", "can", "bottle"].map(w => p.bag.find(q => q.what === w)).find(Boolean);
      if (!t) return null;
      p.bag.splice(p.bag.indexOf(t), 1);
      lay(p, t, true);
      return t.what;
    }
    function lay(p, t, put) {
      const a = p.look + (rnd() - 0.5) * 1.2,
        r = 0.35 + rnd() * 0.15,
        q = settle(levels[p.level], p.x + Math.cos(a) * r, p.y + Math.sin(a) * r, 0.08) || [p.x, p.y];
      dropped.push({
        kind: "item",
        id: "d" + t.id + ":" + p.id + ":" + (time | 0),
        what: t.what,
        thing: t,
        level: p.level,
        x: q[0],
        y: q[1],
        a: put ? p.look : rnd() * 6.283
      });
      trim();
      if (put) events.push({ type: "put", who: p.id, what: t.what });
    }
    /* Chalk a mark, in the colour of his coat, on the wall ahead or the floor in front of him. */
    const MARKS = ["arrow", "cross", "circle", "tally"];
    function chalk(p = me) {
      if (p.out || p.dead || p.climb || p.squeeze || p.swap) return null;
      // the stick most worn down is used first, so the pack never holds two stubs (`t.used`, kept on the stick: put down
      // and picked up again, it is the same stub)
      let stick = null;
      for (const t of p.bag) if (t.what === "chalk" && (!stick || (t.used || 0) > (stick.used || 0))) stick = t;
      if (!stick) return "none";
      const l = levels[p.level],
        r = l.ray(p.x, p.y, p.look, RULES.chalkReach),
        wall = r < RULES.chalkReach - 0.05,
        d = wall ? r - 0.02 : 0.75;
      if (!wall && floorAt(l, p.x + Math.cos(p.look) * d, p.y + Math.sin(p.look) * d) === "water") return "water";
      marks.push({
        level: p.level,
        x: p.x + Math.cos(p.look) * d,
        y: p.y + Math.sin(p.look) * d,
        a: p.look,
        kind: MARKS.includes(p.mark) ? p.mark : "arrow",
        wall,
        by: p.id,
        colour: p.colour || null,
        t: time
      });
      if (marks.length > 1500) marks.shift();
      events.push({ type: "chalked", who: p.id, wall });
      used(p, 3);
      stick.used = (stick.used || 0) + 1;
      if (stick.used >= RULES.chalkMarks) {
        p.bag.splice(p.bag.indexOf(stick), 1);
        events.push({ type: "chalkgone", who: p.id, more: p.bag.some(t => t.what === "chalk") });
      }
      return wall ? "wall" : "floor";
    }
    /* Dead, he leaves what he carried where he fell, his flashlight with it, for anybody to take (Ric, 2026-12-05: "when
       someone diees they can go loot their stuff and take the flashlight from them"). He keeps only his own papers and
       books; the crown's things went down in crown.died, the weapon in drop. Going in again he is given a flashlight,
       a kit, chalk, batteries and matches, as always (restock). */
    function leaveAll(p) {
      putOut(p);
      p.use = null;
      const kept = [];
      for (const t of p.bag) {
        if (RULES.kept.includes(t.what)) {
          kept.push(t);
          continue;
        }
        if (t.lit) t.lit = false;
        if (t.on) t.on = false;
        lay(p, t);
      }
      p.bag = kept;
      if (!p.torchless) {
        lay(p, fresh("flashlight", { charge: p.charge, on: false }));
        p.torchless = true;
      }
      p.lamp = false;
    }
    function bleedAt(p, r) {
      blood.push({
        level: p.level,
        x: p.x + (rnd() - 0.5) * 0.3,
        y: p.y + (rnd() - 0.5) * 0.3,
        r,
        s: Math.floor(rnd() * 1e6)
      });
      if (blood.length > 1800) blood.shift();
    }
    /* Nobody is told a number. They bleed, and they slow down. */
    /* The fastest he can run right now, by tick's own rules: hurt, wading and La Voisin's poison slow him. Read by a
       chasing cataphile, who always stays a little slower (Ric, 2026-12-02: "make it so your a bit faster then them"). */
    function topSpeed(p) {
      const w = p.wind == null ? 1 : p.wind;
      let s =
        (w < RULES.windFade ? RULES.walk + ((RULES.hurry - RULES.walk) * w) / RULES.windFade : RULES.hurry) *
        (0.62 + 0.38 * Math.min(1, p.hp * 1.35)) *
        (zone(levels[p.level], p.x, p.y).wet ? RULES.wade : 1);
      if (p.poison && time > p.poison.green) s *= 0.6;
      return s;
    }
    function hurt(p, share, from, by) {
      // `by`: what did it, for the death screen to name (2026-12-05); events only, never saved
      if (p.dead || p.out || p.found) return;
      p.hp -= share;
      p.bleed = Math.min(1, p.bleed + share * 1.7);
      p.hit = 1;
      p.vx += Math.cos(from) * 2.4;
      p.vy += Math.sin(from) * 2.4;
      for (let n = 0; n < 5; n++) bleedAt(p, 0.05 + rnd() * 0.09);
      events.push({ type: "hurt", who: p.id, share, from });
      p.search = 0;
      p.into = null;
      p.act = null;
      if (works) works.off(p);
      // the totem: one death becomes being knocked out for eight seconds, waking with full health, and it breaks
      if (p.hp <= 0 && !p.noTotem) {
        const k = p.bag.findIndex(t => t.what === "totem");
        if (k >= 0) {
          p.bag.splice(k, 1);
          p.hp = 0.01;
          p.ko = 8;
          p.vx = p.vy = 0;
          p.into = null;
          p.poison = null;
          events.push({ type: "totem", who: p.id });
          return;
        }
      }
      /* Dead on the first floor, he drops nothing and keeps his pack (Ric, 2026-12-06: so a death by the shafts can't be
         used to duplicate). Deeper, he leaves it all (leaveAll) and is given the car's restock on his next way down (`lost`). */
      if (p.hp <= 0) {
        p.hp = 0;
        unswap(p);
        if (p.level > 0) {
          drop(p);
          leaveAll(p);
          p.lost = true;
        }
        if (crown) crown.died(p);
        ended(p, "died");
        fallen.push(p);
        p.swing = 0;
        p.dead = RULES.dead;
        p.deaths++;
        p.vx = p.vy = 0;
        p.busy = false;
        for (let n = 0; n < 12; n++) bleedAt(p, 0.08 + rnd() * 0.16);
        events.push({ type: "killed", who: p.id, by: by || null });
      }
    }

    /* Past the middle of the sloping descent you are on the other level. Both
       levels hold the whole slope around that middle, so nothing jumps. */
    function slope(p) {
      if (p.level > 1) return;
      const dx = p.x - ramp.at[0],
        dy = p.y - ramp.at[1],
        along = dx * rd[0] + dy * rd[1],
        off = Math.abs(dx * rd[1] - dy * rd[0]);
      if (off > 2 || Math.abs(along) > 1.5) return;
      const want = p.level === 0 ? (along > 0.3 ? 1 : 0) : along < -0.3 ? 0 : 1;
      if (want !== p.level) {
        p.level = want;
        events.push({ type: "level", who: p.id, level: want });
      }
    }
    /* Side on, back to one wall and face to the other. He picks the wall he is
       nearer to facing as he goes in and cannot change it until he is out. */
    function enter(p, way) {
      p.squeeze = true;
      p.went = false;
      p.ex = p.x;
      p.ey = p.y;
      p.idle = 0;
      p.axis = way;
      const a = p.axis + Math.PI / 2;
      p.face = Math.abs(wrap(a - p.look)) < Math.PI / 2 ? a : a + Math.PI;
      events.push({ type: "squeeze", who: p.id, on: true });
    }

    /* Is there really a squeeze here? Ric, 2026-12-02: walking into an ordinary wall or a pillar put him side on, and
       cracks that looked wide enough were not. Pressed against stone every spot is too narrow for shoulders, so that alone
       said "squeeze" at about nine bumps in ten (measured: 370 of 400 on the first floor, 6 of them leading anywhere).
       Now the ground round him (2.4 m, 5 cm squares) is felt the way ground.js finds its necks: where his shoulders can
       already go from where he stands is his side; a squeeze is a way a body side on (breathing out, as the shuffle lets
       it) gets from the gap to room for shoulders that is NOT his side, ahead of him, within 1.5 m. Slack along a wall,
       round a pillar or into a corner only ever comes back to his side, so it is no squeeze. Returns the test for a spot. */
    function feel(l, p, way) {
      const h = 0.05,
        R0 = 2.4,
        n = Math.round((2 * R0) / h),
        ox = p.x - R0,
        oy = p.y - R0,
        T = RULES.thin - 0.03,
        B = RULES.body - 0.02,
        c = Math.cos(way),
        s = Math.sin(way);
      const f = new Float32Array(n * n);
      for (let j = 0; j < n; j++)
        for (let i = 0; i < n; i++) f[j * n + i] = l.dist(ox + (i + 0.5) * h, oy + (j + 0.5) * h);
      const at = (x, y) => {
        const i = Math.floor((x - ox) / h),
          j = Math.floor((y - oy) / h);
        return i < 0 || j < 0 || i >= n || j >= n ? -1 : j * n + i;
      };
      const nb = k => {
        const i = k % n,
          o = [];
        if (i > 0) o.push(k - 1);
        if (i < n - 1) o.push(k + 1);
        if (k >= n) o.push(k - n);
        if (k < n * n - n) o.push(k + n);
        return o;
      };
      // his side: shoulder room he can walk to from where he stands (from the roomiest square at his feet)
      const mine = new Uint8Array(n * n);
      let s0 = -1;
      const c0 = at(p.x, p.y);
      for (let dj = -3; dj <= 3; dj++)
        for (let di = -3; di <= 3; di++) {
          const k = c0 + dj * n + di;
          if (k >= 0 && k < n * n && f[k] >= B && (s0 < 0 || f[k] > f[s0])) s0 = k;
        }
      if (s0 >= 0) {
        const q = [s0];
        mine[s0] = 1;
        for (let m = 0; m < q.length; m++)
          for (const k of nb(q[m]))
            if (!mine[k] && f[k] >= B) {
              mine[k] = 1;
              q.push(k);
            }
      }
      return (x, y) => {
        const st = at(x, y);
        if (st < 0 || f[st] < T || f[st] >= B) return false;
        const seen = new Map([[st, 0]]),
          q = [st];
        for (let m = 0; m < q.length; m++) {
          const d = seen.get(q[m]);
          if (d >= 1.5 / h) continue;
          for (const k of nb(q[m])) {
            if (seen.has(k) || f[k] < T) continue;
            seen.set(k, d + 1);
            if (f[k] >= B) {
              if (mine[k]) continue;
              const X = ox + ((k % n) + 0.5) * h - p.x,
                Y = oy + (((k / n) | 0) + 0.5) * h - p.y;
              if (X * c + Y * s > 0.25) return true;
              continue;
            }
            q.push(k);
          }
        }
        return false;
      };
    }

    /* input: mx,my the way to walk (length up to 1), look an angle or null, pace */
    function move(p, dt, input) {
      const l = levels[p.level];
      if (p.held) {
        p.vx = p.vy = 0;
        p.speed = 0;
        if (input.look != null) p.look = input.look;
        return;
      } // the washerwoman has his legs (mobs.js)
      let mx = +input.mx || 0,
        my = +input.my || 0;
      const len = Math.hypot(mx, my);
      if (len > 1) {
        mx /= len;
        my /= len;
      }
      let want = input.look;
      if (want == null && len > 0.1) want = Math.atan2(my, mx);
      if (p.squeeze) {
        // his face stays to the same wall, and goes round a bend with him
        if (p.speed > 0.08) {
          const d = wrap(2 * (Math.atan2(p.wy, p.wx) - p.axis)) / 2,
            k = Math.min(1, dt * 5);
          p.axis += d * k;
          p.face += d * k;
        }
        want = p.face;
      }
      // squeezing, or looking in the pack, the light comes down: it lights only round him (Ric, 2026-11-30)
      const upTo = p.squeeze || p.busy ? 0 : p.crawl ? 0.5 : 1;
      p.up = Math.max(0, Math.min(1, p.up + Math.sign(upTo - p.up) * Math.min(Math.abs(upTo - p.up), dt / RULES.stow)));
      // getting down on his belly, or back up: no going anywhere until he is
      p.prone = Math.max(0, Math.min(1, p.prone + (p.crawl ? dt : -dt) / RULES.prone));
      if (want != null && want === want) {
        const d = wrap(want - p.look),
          m = RULES.turn * dt;
        p.look = wrap(p.look + Math.max(-m, Math.min(m, d)));
      }
      // a hurt man is a slower one, and standing water holds anybody back
      /* stamina: sprinting with somewhere to go spends it, anything else gets it back; out of it, a walk */
      if (p.wind == null) p.wind = 1;
      const sprint = input.pace === "hurry" && len > 0.05 && !p.crawl && !p.squeeze;
      if (sprint) {
        p.wind = Math.max(0, p.wind - dt / RULES.wind);
        p.breath = 0;
      } else if ((p.breath = (p.breath || 0) + dt) > RULES.windWait) p.wind = Math.min(1, p.wind + dt / RULES.windBack);
      if (p.wind <= 0 && !p.blown) {
        p.blown = true;
        events.push({ type: "winded", who: p.id });
      } else if (p.blown && p.wind >= RULES.windAgain) p.blown = false;
      const pace = input.pace;
      const hurt =
        (0.62 + 0.38 * Math.min(1, p.hp * 1.35)) *
        (zone(l, p.x, p.y).wet ? RULES.wade : 1) *
        (works ? works.against(p, mx, my) : 1); // and the current from the floodgate, walking into it (works.js)
      let sp = (RULES[pace] || RULES.walk) * hurt;
      if (pace === "hurry" && p.wind < RULES.windFade)
        sp = (RULES.walk + ((RULES.hurry - RULES.walk) * p.wind) / RULES.windFade) * hurt; // the last of it: slowing toward a walk
      if (p.cross > time) sp = Math.min(sp, RULES.careful); // holding the cross up takes a hand (mobs.js, batch 6)
      if (p.poison && time > p.poison.green) sp *= 0.6; // La Voisin's poison: green, and slower
      if (len > 0.05) {
        const off = Math.abs(wrap(Math.atan2(my, mx) - p.look));
        // nobody runs the way they are not looking
        const k = Math.max(0, Math.min(1, (off - 0.8) / 0.9));
        sp = (1 - k) * sp + k * Math.min(sp, RULES.walk) * RULES.away;
      }
      if (p.squeeze) {
        // a shuffle, and not until the flashlight is down
        const v = p.up > 0.05 ? 0 : RULES.squeeze;
        mx *= v;
        my *= v;
        sp = 1;
        const s = mx * Math.cos(p.axis) + my * Math.sin(p.axis);
        if (Math.abs(s) > 0.05) p.going = Math.sign(s);
      }
      // on his belly: slow, and not at all while getting down or up
      if (p.crawl || p.prone > 0) {
        sp = p.crawl && p.prone >= 1 ? Math.min(sp, RULES.crawl) : 0;
      }
      const ease = 1 - Math.exp(-dt * 9);
      // stopped in the current from the floodgate: it slides him back a bit (works.js)
      const slid = works && len <= 0.05 && !p.crawl && !p.squeeze ? works.drift(p) : null;
      p.vx += ((slid ? slid.x : mx * sp) - p.vx) * ease;
      p.vy += ((slid ? slid.y : my * sp) - p.vy) * ease;
      const fx = p.x,
        fy = p.y,
        n = Math.max(1, Math.ceil((Math.hypot(p.vx, p.vy) * dt) / 0.08)),
        hoped = ((p.vx * p.vx + p.vy * p.vy) * dt) / n;
      for (let i = 0; i < n; i++) {
        const nx = p.x + (p.vx * dt) / n,
          ny = p.y + (p.vy * dt) / n;
        if (p.squeeze) {
          let q = settle(l, nx, ny, RULES.thin);
          // held at the tightest spot: breathe out, and give it three more centimetres
          if (!q || (q[0] - p.x) * p.vx + (q[1] - p.y) * p.vy < hoped * 0.2)
            q = settle(l, nx, ny, RULES.thin - 0.03) || q;
          if (!q) break;
          [p.x, p.y] = q;
          continue;
        }
        const q = settle(l, nx, ny),
          got = q ? (q[0] - p.x) * p.vx + (q[1] - p.y) * p.vy : 0;
        // stopped by a gap that shoulders do not fit but a body side on does
        // (not while a blow is carrying him: knocked into a wall is not feeling for a gap, and it put him side on in a
        // squeeze with a skeleton behind him; Ric, 2026-12-04: "rn your person gets stuck by the skeleton")
        if (len > 0.3 && got < hoped * 0.5 && !(p.hit > 0.3)) {
          // ahead, or a little to either side: he feels for the gap
          const way = Math.atan2(my, mx),
            c = Math.cos(way),
            s = Math.sin(way);
          let go = null;
          // (felt for at most five times a second: following a gap through is the costly part)
          if (!(time - (p.felt || -1) < 0.2)) {
            p.felt = time;
            let through = null;
            const leads = (x, y) => (through = through || feel(l, p, way))(x, y);
            look: for (const o of [0, 0.22, -0.22, 0.45, -0.45])
              for (const f of [0.06, 0.12, 0.2, 0.3, 0.42]) {
                const g = settle(l, p.x + Math.cos(way + o) * f, p.y + Math.sin(way + o) * f, RULES.thin - 0.03);
                if (
                  g &&
                  Math.hypot(g[0] - p.x, g[1] - p.y) < 0.5 &&
                  (g[0] - p.x) * c + (g[1] - p.y) * s > 0.02 &&
                  (l.tight(...g) ? l.dist(...g) < RULES.roomy : l.dist(...g) < RULES.body - 0.02 && leads(g[0], g[1]))
                ) {
                  go = way + o;
                  break look;
                }
              }
          }
          if (go != null) {
            enter(p, go);
            p.vx = p.vy = 0;
            break;
          }
        }
        // a heap of bones: nobody walks into it; pushing on into it, he gets down and crawls
        if (q && !p.crawl && l.low && l.low(q[0], q[1])) {
          if (len > 0.3) {
            p.crawl = true;
            p.vx = p.vy = 0;
            events.push({ type: "crawl", who: p.id, on: true });
          }
          break;
        }
        if (!q) break;
        [p.x, p.y] = q;
      }
      // out from under it, and nothing more ahead: he gets up
      if (p.crawl && p.prone >= 1 && l.low && !l.low(p.x, p.y)) {
        const a = Math.atan2(p.wy || 0, p.wx || 1e-9);
        if (!l.low(p.x + Math.cos(a) * 0.6, p.y + Math.sin(a) * 0.6)) {
          p.crawl = false;
          events.push({ type: "crawl", who: p.id, on: false });
        }
      }
      // out of it: room for shoulders again, and clear of the mouth
      if (p.squeeze && (l.tight(p.x, p.y) || l.dist(p.x, p.y) < RULES.body - 0.03)) p.went = true;
      p.idle = len > 0.05 ? 0 : p.idle + dt;
      if (
        p.squeeze &&
        l.dist(p.x, p.y) >= RULES.body - 0.005 &&
        ((!l.tight(p.x, p.y) && (p.went || Math.hypot(p.x - p.ex, p.y - p.ey) > 0.15)) || p.idle > 0.6)
      ) {
        p.squeeze = false;
        events.push({ type: "squeeze", who: p.id, on: false });
      }
      p.body += wrap((p.squeeze ? p.face : p.look) - p.body) * (1 - Math.exp(-dt * 9));
      const went = Math.hypot(p.x - fx, p.y - fy);
      if (went > 1e-5 && !slid) {
        p.wx = p.x - fx;
        p.wy = p.y - fy;
      }
      p.speed = dt && !slid ? went / dt : 0; // slid along by the water is not walking: no steps, no prints
      if (!slid) {
        p.walked += went;
        p.gait += went;
      }
      if (p.gait >= RULES.step) {
        p.gait -= RULES.step;
        p.steps++;
        const inWet = !!zone(l, p.x, p.y).wet;
        events.push({
          type: "step",
          who: p.id,
          x: p.x,
          y: p.y,
          level: p.level,
          pace: pace || "walk",
          wet: inWet,
          floor: floorAt(l, p.x, p.y),
          crawl: p.crawl,
          squeeze: p.squeeze
        });
        // a footprint, left or right of the way he went; none in water, wet ones for a while after
        const a = Math.atan2(p.wy || 0, p.wx || 1e-9),
          side = p.steps % 2 ? 1 : -1,
          x = p.x - Math.sin(a) * side * 0.09,
          y = p.y + Math.cos(a) * side * 0.09,
          on = floorAt(l, x, y);
        if (p.prone > 0) {
          /* on his belly: no boot prints */
        } else if (on === "water") {
          p.wetFeet = RULES.wetSteps;
          p.mudFeet = 0;
          ripples.push({ level: p.level, x, y, t: time, s: p.steps * 1.7 });
          if (ripples.length > 200) ripples.shift();
        } else {
          const wet = (p.wetFeet || 0) / RULES.wetSteps,
            mud = on === "mud" ? 1 : (p.mudFeet || 0) / RULES.mudSteps;
          // bare stone takes nothing from a dry boot; a wet or muddy one leaves a mark that dries off
          const life =
            on === "stone" ? (mud > 0 ? RULES.prints * 0.5 : wet > 0 ? RULES.dries : 0) : RULES.prints * RULES.life[on];
          if (life > 0) {
            prints.push({ level: p.level, x, y, a, side, t: time, life, on, wet, mud, s: p.steps });
            if (prints.length > 4000) prints.shift();
          }
          if (p.wetFeet) p.wetFeet--;
          if (on === "mud") p.mudFeet = RULES.mudSteps;
          else if (p.mudFeet) p.mudFeet--;
        }
      }
      slope(p);
    }

    /* 1 in clear sight, falling to 0 at the side; only where you face counts. */
    function facing(x, y, p = me) {
      const off = Math.abs(wrap(Math.atan2(y - p.y, x - p.x) - p.look));
      return off <= RULES.clear ? 1 : off >= RULES.side ? 0 : 1 - (off - RULES.clear) / (RULES.side - RULES.clear);
    }
    const open = (level, ax, ay, bx, by) => {
      const d = Math.hypot(bx - ax, by - ay);
      return d < 0.05 || levels[level].ray(ax, ay, Math.atan2(by - ay, bx - ax), d) >= d - 0.06;
    };
    function sees(x, y, p = me) {
      const d = Math.hypot(x - p.x, y - p.y);
      if (d < 0.35) return true;
      return facing(x, y, p) > 0 && open(p.level, p.x, p.y, x, y);
    }
    /* How much of p's flashlight falls on a spot. */
    function shone(p, x, y) {
      if (p.dead || power(p) <= 0 || lifted(p) <= 0.5) return 0;
      const d = Math.hypot(x - p.x, y - p.y),
        r = reachOf(p);
      if (d > r) return 0;
      const b =
        beam(Math.abs(wrap(Math.atan2(y - p.y, x - p.x) - p.look))) *
        fade(d, r) *
        power(p) *
        (kindOf(p) === "head" ? RULES.head.bright : 1);
      return b > 0.004 && open(p.level, p.x, p.y, x, y) ? b : 0;
    }
    /* How much of any light p carries falls on a spot: the beam, or a candle's or the lantern's all round. */
    function litBy(p, x, y) {
      const g = glow(p);
      let b = shone(p, x, y);
      if (g > 0) {
        const t = held(p),
          d = Math.hypot(x - p.x, y - p.y),
          R = RULES[t.what].r;
        if (d < R && open(p.level, p.x, p.y, x, y)) b = Math.max(b, g * (1 - d / R));
      }
      return b;
    }
    const offMap = p => !levels[p.level].known(p.x, p.y);
    /* Whether any light at all falls on a spot of floor L: a player's beam, candle or lantern, a light on the ground's
       things, one put down, a flashlight lying on, or one of the cast's (mobs.js `lights`). The third man's mound
       never comes up in any light (Ric, 2026-12-17: "if there is light on any area it can't have a mound appear"). */
    function litAt(L, x, y) {
      for (const q of players) if (!q.out && !q.dead && q.level === L && litBy(q, x, y) > 0.004) return true;
      for (const t of levels[L].around(x, y, 13))
        if (t.light && !t.doused && Math.hypot(t.x - x, t.y - y) < t.light.r && open(L, t.x, t.y, x, y)) return true;
      for (const d of dropped) {
        if (d.level !== L || !d.thing) continue;
        const r = d.thing.lit && RULES[d.what] && RULES[d.what].r ? RULES[d.what].r : 0,
          beam = d.what === "flashlight" && d.thing.on && d.thing.charge > 0 ? 8 : 0,
          far = Math.max(r, beam);
        if (far && Math.hypot(d.x - x, d.y - y) < far && open(L, d.x, d.y, x, y)) return true;
      }
      if (mobs)
        for (const m of mobs.lights(L)) if (Math.hypot(m.x - x, m.y - y) < m.r && open(L, m.x, m.y, x, y)) return true;
      return false;
    }

    function nearby(p = me, r = 1.5) {
      let best = null,
        bd = r;
      const see = o => {
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d < bd) {
          bd = d;
          best = o;
        }
      };
      for (const o of places) if (o.level === p.level) see(o);
      for (const o of levels[p.level].around(p.x, p.y, 2)) if (o.kind === "well") see({ ...o, level: p.level });
      for (const o of entrances) if (o.level === p.level) see(o);
      // a Seven asleep: a black ball you can pick up (Ric, 2026-12-05: "walks up to it and interacts with it"), within `poke` m
      if (mobs)
        for (const m of mobs.balls(p.level)) {
          const d = Math.hypot(m.x - p.x, m.y - p.y);
          if (d < Math.min(bd, mobs.MOBS.seven.poke)) {
            bd = d;
            best = { kind: "seven", id: m.id, x: m.x, y: m.y, level: m.level };
          }
        }
      for (const o of items(p.level, p.x, p.y, 2)) {
        const d = Math.hypot(o.x - p.x, o.y - p.y);
        if (d < (best && (best.kind === "way" || best.kind === "well") ? 1.1 : Math.min(bd + 0.25, 1.1))) {
          bd = d;
          best = o;
        }
      } // a thing at his feet wins over the hole he is standing by
      // something to go through: close enough to reach into, and not already gone through by anybody
      if (crown)
        for (const o of crown.spots(p)) {
          const d = Math.hypot(o.x - p.x, o.y - p.y);
          if (d < Math.min(bd + 0.3, o.r || 1.6)) {
            bd = d;
            best = o;
          }
        } // the King's Crown's places
      if (works)
        for (const o of works.spots(p)) {
          const d = Math.hypot(o.x - p.x, o.y - p.y);
          if (d < Math.min(bd + 0.3, o.r)) {
            bd = d;
            best = o;
          }
        } // the three machines (works.js)
      /* of things to go through lying over each other (rubbish on a skeleton under a lamp), the one he faces wins (Ric,
         2026-12-03: "the trash is in the way of the bones"): within reach, the nearest counting up to half a metre against
         one behind him. It still has to be nearer than anything else here, as before. */
      let sb = null,
        sd = Infinity,
        sr = 0;
      for (const o of [...levels[p.level].around(p.x, p.y, 2.5), ...(mobs ? mobs.searchables(p.level) : [])])
        if (o.search && !bare(o) && (o.den == null || (crown && crown.sees(p, o)))) {
          const d0 = Math.hypot(o.x - p.x, o.y - p.y),
            d = d0 - (o.k ? o.R : o.R * 0.55);
          if (d >= 0.75) continue;
          const s = d + (d0 < 0.05 ? 0 : 0.25 * (1 - Math.cos(wrap(Math.atan2(o.y - p.y, o.x - p.x) - p.look))));
          if (s < sd) {
            sd = s;
            sb = o;
            sr = d;
          }
        }
      if (sb && sr < bd) {
        bd = sr;
        best = sb;
      }
      return best;
    }
    /* Do the thing there is to do here. */
    function use(p = me) {
      if (p.held && mobs && mobs.struggle(p)) return "struggle";
      if (p.ko > 0) return null;
      if (mobs && !p.dead && !p.out && !p.climb) {
        const r = mobs.speak(p);
        if (r) return r;
      } // La Voisin, the White Lady
      if (p.dead || p.out || p.climb || p.squeeze || p.crawl || p.swap || p.busy || p.into || p.fix) return null;
      const o = nearby(p);
      if (!o) return null; // E again while searching does not start it over
      if (o.kind === "well") {
        if (o.down && works && works.shut(o.to)) {
          events.push({ type: "underwater", who: p.id });
          return "underwater";
        }
        p.climb = RULES.climb;
        p.climbTo = o.to;
        p.climbDown = !!o.down;
        p.vx = p.vy = 0;
        events.push({ type: "climb", who: p.id, to: p.climbTo });
        return o.down ? "down" : "up";
      }
      if (o.kind === "item") {
        take(p, o);
        return "took";
      }
      if (o.kind === "seven") return mobs.poke(p, o.id) ? "seven" : null;
      if (o.search) {
        const b = box(o);
        p.search = b.shown < b.slots.length ? RULES.slot : 0;
        p.into = o;
        p.vx = p.vy = 0;
        events.push({ type: "searching", who: p.id, what: o.search });
        return "search";
      }
      if (o.kind === "crown") return crown.use(p, o);
      if (o.kind === "work") return works.use(p, o);
      if (o.kind === "way") {
        p.climb = RULES.climb;
        p.climbTo = -1;
        p.climbDown = false;
        p.vx = p.vy = 0;
        events.push({ type: "climb", who: p.id, to: -1 });
        return "leave";
      }
      return o.kind;
    }

    /* ---- what is off the map ----
       One thing for everybody, so far. It cannot abide being looked at with a
       light. It hears running from far off, walking from nearer, and sees a
       flashlight from further than either; somebody still and dark, it loses.
       It never comes onto ground that was surveyed. */
    const thing = {
      level: 0,
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      dir: 0,
      mode: "gone",
      wait: 25,
      after: null,
      sx: 0,
      sy: 0,
      gait: 0,
      speed: 0,
      held: 0,
      path: [],
      think: 0,
      shown: 0,
      fled: 0
    };
    const free = (l, x, y) => l.dist(x, y) > 0.24 && !l.known(x, y);
    /* Steps toward a spot, by the ground that can be walked, within about 14 m. */
    function route(l, x, y, gx, gy, awayFrom, fit = 0.24, free = false, W = 95) {
      // free: may go on the surveyed sheet too (the living walk there); W: cells across the search (95, 28 m)
      const c = 0.3,
        H2 = W >> 1,
        ox = Math.round(x / c) - H2,
        oy = Math.round(y / c) - H2,
        prev = new Int32Array(W * W).fill(-2),
        q = [H2 * W + H2];
      prev[q[0]] = -1;
      let best = q[0],
        bs = Infinity;
      const score = i => {
        const X = (ox + (i % W)) * c,
          Y = (oy + ((i / W) | 0)) * c;
        return awayFrom ? -Math.hypot(X - gx, Y - gy) : Math.hypot(X - gx, Y - gy);
      };
      for (let n = 0; n < q.length; n++) {
        const i = q[n],
          s = score(i);
        if (s < bs) {
          bs = s;
          best = i;
        }
        if (!awayFrom && s < 0.35) break;
        const a = i % W,
          b = (i / W) | 0;
        for (const [dx, dy] of [
          [1, 0],
          [-1, 0],
          [0, 1],
          [0, -1]
        ]) {
          const X = a + dx,
            Y = b + dy;
          if (X < 0 || Y < 0 || X >= W || Y >= W) continue;
          const k = Y * W + X;
          if (
            prev[k] === -2 &&
            l.dist((ox + X) * c, (oy + Y) * c) > fit &&
            (free || !l.known((ox + X) * c, (oy + Y) * c))
          ) {
            prev[k] = i;
            q.push(k);
          }
        }
      }
      const o = [];
      for (let i = best; i >= 0; i = prev[i]) o.unshift([(ox + (i % W)) * c, (oy + ((i / W) | 0)) * c]);
      o.shift();
      return o;
    }
    function place(p) {
      if (works && works.live()) return false; // never on the mechanic's job (Ric, 2026-12-25)
      if (p.thingDead || thing.dead) return false; // killed: never again for whoever killed it (TODO 2)
      const l = levels[p.level];
      for (let n = 0; n < 24; n++) {
        const a = p.look + Math.PI + (rnd() - 0.5) * 3.6,
          d = 8 + rnd() * 6,
          x = p.x + Math.cos(a) * d,
          y = p.y + Math.sin(a) * d;
        if (free(l, x, y) && !open(p.level, p.x, p.y, x, y)) {
          Object.assign(thing, {
            level: p.level,
            x,
            y,
            mode: "stalk",
            after: p.id,
            path: [],
            think: 0,
            held: 0,
            vx: 0,
            vy: 0,
            lost: 0,
            sx: p.x,
            sy: p.y,
            home: null,
            huntUntil: null,
            fleeLight: false,
            noticed: false,
            lastLit: -1e9,
            rest: 0,
            bout: 0,
            brave: false,
            burnt: 0,
            first: null
          });
          // it knows somebody is about. Where, it has to hear for itself
          if (p.speed < 0.25) {
            const b = rnd() * 6.283,
              m = 4 + rnd() * 5;
            thing.sx += Math.cos(b) * m;
            thing.sy += Math.sin(b) * m;
          }
          return true;
        }
      }
      return false;
    }
    /* Following (2026-12-05): `place` behind him, and it walks his way instead of hunting. `lesson` is the first of a game:
       it always ends by coming for you, so the steps that keep time with yours mean something for the rest of it. */
    function follow(p, lesson, end) {
      if (thing.mode !== "gone" || !place(p)) return false;
      Object.assign(thing, {
        mode: "follow",
        noticed: true,
        home: null,
        shadow: {
          until: time + RULES.stalk.long[0] + rnd() * (RULES.stalk.long[1] - RULES.stalk.long[0]),
          end: lesson ? "close" : end,
          lesson: !!lesson,
          crumbs: [[p.x, p.y]],
          still: 0,
          going: 0,
          foot: 0,
          side: 1
        }
      });
      events.push({ type: "follows", who: p.id });
      return true;
    }
    function shadowing(dt, p, l, d) {
      const S = RULES.stalk,
        s = thing.shadow,
        c = s.crumbs,
        last = c[c.length - 1];
      if (!last || Math.hypot(p.x - last[0], p.y - last[1]) > 0.5) {
        c.push([p.x, p.y]);
        if (c.length > S.crumbs) c.shift();
      }
      const moving = p.speed > 0.25;
      s.still = moving ? 0 : s.still + dt;
      if (time > s.until && !s.going) {
        if (s.end === "close") {
          thing.shadow = null;
          Object.assign(thing, {
            mode: "stalk",
            sx: p.x,
            sy: p.y,
            lost: 0,
            home: [p.x, p.y],
            charge: time + S.charge,
            think: 0
          });
          events.push({ type: "closing", who: p.id });
          return;
        }
        s.going = time;
      }
      if (s.going && time - s.going > 6) {
        thing.shadow = null;
        leave(60 + rnd() * 60, true);
        return;
      }
      // where it goes: his way, `gap` m back along it; going, away from him; stood still with his back to it, toward him
      let gx = c[0][0],
        gy = c[0][1],
        v = 0;
      if (s.going) {
        const a = Math.atan2(thing.y - p.y, thing.x - p.x);
        gx = thing.x + Math.cos(a) * 4;
        gy = thing.y + Math.sin(a) * 4;
        v = 1.4;
      } else {
        let left = S.gap;
        for (let i = c.length - 1; i > 0; i--) {
          const seg = Math.hypot(c[i][0] - c[i - 1][0], c[i][1] - c[i - 1][1]);
          if (seg >= left) {
            const t = left / seg;
            gx = c[i][0] + (c[i - 1][0] - c[i][0]) * t;
            gy = c[i][1] + (c[i - 1][1] - c[i][1]) * t;
            left = 0;
            break;
          }
          left -= seg;
        }
        const away = Math.abs(wrap(Math.atan2(thing.y - p.y, thing.x - p.x) - p.look)) > RULES.beamEdge + 0.5;
        if (moving)
          v = d < S.near ? 0 : Math.min(2.4, p.speed + (Math.hypot(gx - thing.x, gy - thing.y) > 1.5 ? 0.5 : 0));
        else if (s.still < 0.4)
          v = d < S.near ? 0 : thing.speed; // a beat after he stops
        else if (s.still > S.creep && away && d > S.close) {
          gx = p.x;
          gy = p.y;
          v = 0.55;
        }
      }
      thing.think -= dt;
      if (thing.think <= 0) {
        thing.think = 0.35;
        thing.path = route(l, thing.x, thing.y, gx, gy, false);
      }
      let goal = thing.path[0];
      while (goal && Math.hypot(goal[0] - thing.x, goal[1] - thing.y) < 0.3) {
        thing.path.shift();
        goal = thing.path[0];
      }
      if (!goal) v = 0;
      const tx = goal ? goal[0] : thing.x,
        ty = goal ? goal[1] : thing.y,
        L = Math.hypot(tx - thing.x, ty - thing.y);
      const k = 1 - Math.exp(-dt * 8);
      thing.vx += ((L ? (tx - thing.x) / L : 0) * v - thing.vx) * k;
      thing.vy += ((L ? (ty - thing.y) / L : 0) * v - thing.vy) * k;
      const q = settle(l, thing.x + thing.vx * dt, thing.y + thing.vy * dt, 0.2),
        ox = thing.x,
        oy = thing.y;
      if (q && !l.known(...q)) [thing.x, thing.y] = q;
      const went = Math.hypot(thing.x - ox, thing.y - oy);
      thing.speed = went / dt;
      thing.gait += went;
      thing.dir +=
        wrap(
          (thing.speed > 0.2 ? Math.atan2(thing.vy, thing.vx) : Math.atan2(p.y - thing.y, p.x - thing.x)) - thing.dir
        ) *
        (1 - Math.exp(-dt * 7));
      // its own prints, bare, over his: turn round and they are there
      s.foot += went;
      if (s.foot > 0.55) {
        s.foot = 0;
        s.side = -s.side;
        const o = thing.dir + (Math.PI / 2) * s.side,
          x = thing.x + Math.cos(o) * 0.1,
          y = thing.y + Math.sin(o) * 0.1,
          on = floorAt(l, x, y);
        if (on !== "water") {
          prints.push({
            level: thing.level,
            x,
            y,
            a: thing.dir,
            side: s.side,
            t: time,
            life: 240,
            on,
            wet: false,
            mud: on === "mud",
            bare: true,
            s: 0
          });
          if (prints.length > 4000) prints.shift();
        }
      }
    }
    /* The thing (the mockup's 54, changed 2026-12-01): it comes only when you walk into its ground (mobs.js `haunts`; until 2026-12-03 a clock), hunts by
       sound and nothing else, and keeps to 40 m round where it first heard you. Running from 20 m, walking from 11,
       sneaking only within 1 m, standing still never. Once it finds a player it can only hunt for `thingHunt` s.
       A light on it ends the encounter. After a blow it runs off and cannot strike again for 25 s. */
    function haunt(dt) {
      if (thing.mode === "gone") return;
      if (works && works.live()) return leave(60); // from a save made before it was kept off the job
      const p = players[thing.after],
        l = levels[thing.level],
        d = Math.hypot(p.x - thing.x, p.y - thing.y);
      thing.rest = Math.max(0, (thing.rest || 0) - dt);
      if (p.dead || p.out || p.level !== thing.level || d > 34 || (!p.off && d > 7)) {
        leave(18 + rnd() * 25, !p.dead && !p.out && thing.noticed);
        return;
      }
      // out of its range: it is done with you
      if (thing.home && Math.hypot(p.x - thing.home[0], p.y - thing.home[1]) > 40) {
        leave(20 + rnd() * 30, true);
        return;
      }
      // following him: lit, it stops following and runs as it always has
      if (thing.mode === "follow") {
        let lit = 0;
        for (const q of players) if (q.level === thing.level) lit = Math.max(lit, litBy(q, thing.x, thing.y));
        if (lit > 0.05) {
          thing.shadow = null;
          thing.mode = "stalk";
          thing.lost = 0;
        } else {
          shadowing(dt, p, l, d);
          return;
        }
      }
      // splashing carries further than walking, and a swing further than either
      const wet = zone(levels[p.level], p.x, p.y).wet && p.speed > 0.25 ? 1.4 : 1,
        arm =
          time - (p.shot || -1e9) < 1 ? RULES.arms.pistol.noise : p.swing > 0 ? armOf(p).noise : p.search > 0 ? 5 : 0;
      const heard = Math.max(arm, (p.speed > 2 ? 20 : p.speed > 0.9 ? 11 : p.speed > 0.25 ? 1 : 0) * wet);
      const knows = d < heard || time < (thing.charge || 0);
      if (knows && !thing.home) thing.home = [p.x, p.y];
      if (thing.home) {
        // The first acquisition starts the hunt's deadline. Heard footsteps and decoys can never extend it.
        thing.huntUntil ??= time + RULES.thingHunt;
        if (time >= thing.huntUntil) {
          leave(20 + rnd() * 30, true);
          return;
        }
      }
      if (knows && !thing.noticed) {
        thing.noticed = true;
        if (mobs) mobs.scared(p);
      }
      // a noise it went to keeps it from listening for him a while, unless he is right by it
      thing.decoy = Math.max(0, (thing.decoy || 0) - dt);
      const lured = thing.decoy > 0 && d > RULES.throw.close;
      if (knows && !lured) {
        thing.sx = p.x;
        thing.sy = p.y;
        thing.lost = 0;
      } else if (!lured) thing.lost = (thing.lost || 0) + dt;
      // the acolyte who screamed is first: it goes to him, and mobs.js has him killed when it gets there
      if (thing.first) {
        thing.sx = thing.first[0];
        thing.sy = thing.first[1];
        thing.lost = 0;
        if (Math.hypot(thing.first[0] - thing.x, thing.first[1] - thing.y) < 0.9) thing.first = null;
      }
      let on = 0;
      for (const q of players) if (q.level === thing.level) on = Math.max(on, litBy(q, thing.x, thing.y));
      // brought by an acolyte's scream, it does not run from the light the first time: it is burnt by it, and then it
      // goes back to its usual ways (Ric, 2026-12-02)
      // A retreat already in an old save can recover its cause from the last time it was lit.
      if (thing.mode === "flee" && thing.fleeLight == null) thing.fleeLight = thing.lastLit >= time - thing.fled - dt;
      if (on > 0.05 && thing.brave) {
        thing.lastLit = time;
        thing.burnt = (thing.burnt || 0) + dt;
        if (thing.burnt > RULES.braveFor) {
          thing.brave = false;
          thing.held = 0.3;
        }
        if (wound(p, dt * RULES.burns)) return;
      } else if (on > 0.05) {
        thing.lastLit = time;
        if (d < 5 && mobs && !thing.found) {
          thing.found = true;
          mobs.scared(p);
        }
        thing.held += dt;
        thing.shown += dt;
        if (thing.held > 0.22) {
          // A light retreat stays committed when the beam moves and ends even in a corner it cannot flee.
          thing.fleeLight = true;
          if (thing.mode !== "flee") {
            thing.mode = "flee";
            thing.fled = 0;
            thing.think = 0;
            events.push({ type: "glimpse", who: p.id });
          }
        }
      } else thing.held = Math.max(0, thing.held - dt * 0.5);
      if (thing.mode === "flee") {
        thing.fled += dt;
        if (thing.fled >= RULES.thingRetreat) {
          if (thing.fleeLight) {
            leave(14 + rnd() * 30, true);
            return;
          }
          if (on < 0.01) {
            thing.mode = "stalk";
            thing.think = 0;
            thing.held = 0;
          }
        }
      } else if (thing.lost > 14) {
        leave(20 + rnd() * 30, thing.noticed);
        return;
      }
      thing.think -= dt;
      if (thing.think <= 0) {
        thing.think = thing.mode === "flee" ? 0.7 : 0.35;
        // come to where it last knew of somebody and found nobody: it casts about
        if (thing.mode !== "flee" && thing.lost > 0.5 && Math.hypot(thing.sx - thing.x, thing.sy - thing.y) < 0.8) {
          const b = rnd() * 6.283;
          thing.sx += Math.cos(b) * 5;
          thing.sy += Math.sin(b) * 5;
        }
        thing.path =
          thing.mode === "flee"
            ? route(l, thing.x, thing.y, p.x, p.y, true)
            : route(l, thing.x, thing.y, thing.sx, thing.sy, false);
      }
      // it waits just out of the light, and comes on when nobody is looking its way
      const watched =
        d < RULES.reach + 2.5 &&
        shining(p) &&
        Math.abs(wrap(Math.atan2(thing.y - p.y, thing.x - p.x) - p.look)) < RULES.beamEdge + 0.25 &&
        open(thing.level, p.x, p.y, thing.x, thing.y);
      let v = thing.mode === "flee" ? 4.2 : watched && d > RULES.reach * 0.8 ? 0 : d < 5 ? 2.05 : 1.75;
      if (on > 0.05 && thing.mode !== "flee") v *= 0.15;
      let goal = thing.path[0];
      while (goal && Math.hypot(goal[0] - thing.x, goal[1] - thing.y) < 0.3) {
        thing.path.shift();
        goal = thing.path[0];
      }
      const gx = goal ? goal[0] : thing.x,
        gy = goal ? goal[1] : thing.y,
        L = Math.hypot(gx - thing.x, gy - thing.y);
      if (!goal) v = 0;
      const k = 1 - Math.exp(-dt * 8);
      thing.vx += ((L ? (gx - thing.x) / L : 0) * v - thing.vx) * k;
      thing.vy += ((L ? (gy - thing.y) / L : 0) * v - thing.vy) * k;
      const q = settle(l, thing.x + thing.vx * dt, thing.y + thing.vy * dt, 0.2),
        ox = thing.x,
        oy = thing.y;
      if (q && !l.known(...q)) [thing.x, thing.y] = q;
      const went = Math.hypot(thing.x - ox, thing.y - oy);
      thing.speed = went / dt;
      thing.gait += went;
      thing.dir +=
        wrap(
          (thing.speed > 0.2 ? Math.atan2(thing.vy, thing.vx) : Math.atan2(p.y - thing.y, p.x - thing.x)) - thing.dir
        ) *
        (1 - Math.exp(-dt * 7));
      // somebody still and dark it can pass within a hand of, unless it was right behind them
      if (
        d < 0.62 &&
        (knows || thing.lost < 2.5) &&
        thing.mode !== "flee" &&
        p.off > 0 &&
        (on < 0.05 || thing.brave) &&
        !p.climb &&
        !thing.rest &&
        !thing.first
      ) {
        // one blow, and it is gone again into the dark before it comes for the next
        hurt(p, RULES.blow, Math.atan2(p.y - thing.y, p.x - thing.x), "thing");
        thing.rest = RULES.fist;
        if (mobs) mobs.scared(p);
        // its face, if it kills you or you never saw it coming (in your light in the last 30 s)
        if (p.dead || time - (thing.lastLit || -1e9) > 30) face(p, 54);
        if (p.dead) leave(30 + rnd() * 20);
        else {
          thing.mode = "flee";
          thing.fleeLight = false;
          thing.fled = 2.4;
          thing.held = 0;
          thing.think = 0;
        }
      }
    }
    /* A close-up is the first time only (2026-12-05, Ric: "do it", to "each close-up once per player"): after that it just
       comes out of the dark at you. `p.faces` is saved with him. */
    function face(p, n) {
      const f = p.faces || (p.faces = []);
      if (f.includes(n)) return false;
      f.push(n);
      events.push({ type: "closeup", who: p.id, n });
      return true;
    }
    /* Gone. `got` when he got away from it (or drove it off): a real scare, and the clock starts again. */
    /* A blow, a round or a light that burns it. Ric, 2026-12-02: "500, kept between fights": `wounds` never heal, out of
       RULES.thingLife; every 1 (100) in one fight (`bout`) drives it off, and at the full 500 it is dead, gone for good for
       whoever killed it and everybody with them (`thingDead`): their scare clocks never bring it again. True if it left. */
    function wound(p, harm = 0) {
      thing.wounds = (thing.wounds || 0) + harm;
      thing.bout = (thing.bout || 0) + harm;
      if (thing.wounds >= RULES.thingLife) {
        for (const q of players)
          if (q === p || (!q.out && q.level === thing.level && Math.hypot(q.x - thing.x, q.y - thing.y) < 30))
            q.thingDead = true;
        events.push({ type: "thingdies", who: p.id, level: thing.level, x: thing.x, y: thing.y });
        thing.wounds = 0;
        leave(120 + rnd() * 90);
        return true;
      }
      if (thing.bout >= 1) {
        thing.bout = 0;
        leave(120 + rnd() * 90);
        events.push({ type: "drove", who: p.id });
        return true;
      }
      return false;
    }
    function leave(wait, got) {
      const p = thing.after == null ? null : players[thing.after];
      thing.mode = "gone";
      thing.brave = false;
      thing.first = null;
      thing.shadow = null;
      thing.charge = 0;
      thing.wait = wait;
      thing.after = null;
      thing.path = [];
      thing.home = null;
      thing.huntUntil = null;
      thing.fleeLight = false;
      thing.found = false;
      if (p && mobs) {
        if (got && !p.dead) {
          mobs.scared(p);
          events.push({ type: "away", who: p.id, from: "thing" });
        }
        mobs.free(p);
      }
    }

    /* A light a long way down a tunnel. There is nobody holding it when you get there. */
    const wisp = { on: 0, level: 0, x: 0, y: 0, wait: 40, look: 0, i: 0 };
    function lure(dt) {
      if (!wisp.on) {
        wisp.i = Math.max(0, wisp.i - dt * 4);
        return;
      }
      const p = players[wisp.who],
        d = Math.hypot(p.x - wisp.x, p.y - wisp.y);
      wisp.i = Math.min(1, wisp.i + dt * 0.9);
      if (sees(wisp.x, wisp.y, p)) wisp.look += dt;
      // it goes out when you lift your own light toward it (the mockup's 57: "goes out when you lift yours")
      if (
        power(p) > 0 &&
        lifted(p) > 0.5 &&
        sees(wisp.x, wisp.y, p) &&
        Math.abs(wrap(Math.atan2(wisp.y - p.y, wisp.x - p.x) - p.look)) < RULES.beamEdge
      )
        wisp.look = 9;
      if (d < 7 || d > 22 || wisp.look > 4.5 || p.level !== wisp.level || p.dead || p.out) {
        wisp.on = 0;
        wisp.wait = 70 + rnd() * 110;
        events.push({ type: "dark", who: p.id });
      } // not "out": that is somebody climbing out
    }
    /* One of the small things now, not on a clock of its own: a light down a tunnel, for p. */
    function farLight(p) {
      if (wisp.on) return false;
      const a = p.look + (rnd() - 0.5) * 1.1,
        r = levels[p.level].ray(p.x, p.y, a, 14);
      if (r <= 9) return false;
      const d = Math.min(r - 0.7, 12.5);
      Object.assign(wisp, {
        on: 1,
        level: p.level,
        x: p.x + Math.cos(a) * d,
        y: p.y + Math.sin(a) * d,
        look: 0,
        who: p.id
      });
      return true;
    }
    /* Everything giving off light that p might see by, besides the flashlight. */
    function lights(p = me, n = 4) {
      const o = [];
      if (wisp.i > 0 && wisp.level === p.level) o.push({ x: wisp.x, y: wisp.y, r: 2.2, i: wisp.i, c: 0, s: 0 });
      // candles somebody left burning, a lamp plugged into nothing, a television nobody is watching
      for (const t of levels[p.level].around(p.x, p.y, 13))
        if (t.light && !t.doused) o.push({ x: t.x, y: t.y, r: t.light.r, i: t.light.i, c: t.light.c, s: t.s });
      // a candle or a lantern somebody is carrying, his own included, and one put down still burning
      for (const q of players) {
        const g = glow(q);
        if (g > 0 && q.level === p.level && Math.hypot(q.x - p.x, q.y - p.y) < 13) {
          const t = held(q),
            L = RULES[t.what];
          o.push({ x: q.x, y: q.y, r: L.r, i: g, c: t.red ? 5 : L.c, s: 0.13 + q.id * 0.29 });
        }
      }
      // 17, not 14: the wisp shows 12 to 16 m off, and past 14 its light was dropped here (found 2026-12-02)
      if (mobs)
        for (const m of mobs.lights(p.level))
          if (Math.hypot(m.x - p.x, m.y - p.y) < 17 && (m.only == null || m.only === p.id)) o.push(m); // `only`: the wisp's beam is its own player's
      // a flashlight lying on the floor still on: a beam along the floor the way it fell (drawn as the cataphiles' are)
      for (const d of dropped)
        if (
          d.what === "flashlight" &&
          d.thing &&
          d.thing.on &&
          d.thing.charge > 0 &&
          d.level === p.level &&
          Math.hypot(d.x - p.x, d.y - p.y) < 17
        )
          o.push({ x: d.x, y: d.y, r: 1.1, i: 0.2, c: 0, s: 0.5, head: d.a });
      for (const d of dropped)
        if (d.thing && d.thing.lit && d.level === p.level && Math.hypot(d.x - p.x, d.y - p.y) < 13) {
          const L = RULES[d.what];
          o.push({
            x: d.x,
            y: d.y,
            r: L.r,
            i: L.i * (d.thing.red ? RULES.redDim : 1) * Math.min(1, fuelOf(d.thing) * 10),
            c: d.thing.red ? 5 : L.c,
            s: (d.x * 7.3 + d.y) % 1
          });
        }
      return o
        .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - a.r * 0.5 - Math.hypot(b.x - p.x, b.y - p.y) + b.r * 0.5)
        .slice(0, n);
    }

    /* ---- what is lying down there ----
       Asked of this world's own dice at each crossing, so it is the same for
       everybody in it. Once picked up it is gone from there; what is dropped
       lies where it fell. */
    // what can be found by searching: the swung weapons, not the bat (only ever traded) and never a gun (TODO.md, 1)
    /* What lies on the floor is kept to `FLOOR` things, the oldest going first, but never the crown or the third man's
       skull (2026-12-09): the wall dead drop bones as they are struck and every death lays a pack, so a long game pushed a
       dropped crown or skull off the end, and with the skull gone the bone door could never open. The red candle is kept
       the same way (Ric, 2026-12-17: "protect the red candle same way as skull and crown"): without it nobody finds him. */
    const FLOOR = 400,
      KEEP = ["crown", "gskull"],
      kept = d => KEEP.includes(d.what) || !!(d.thing && d.thing.red);
    function trim() {
      while (dropped.length > FLOOR) {
        const k = dropped.findIndex(d => !kept(d));
        if (k < 0) break;
        dropped.splice(k, 1);
      }
    }
    const taken = new Set(),
      dropped = [],
      kinds = Object.keys(RULES.arms).filter(k => !RULES.arms[k].gun && !RULES.arms[k].trade),
      searched = new Set();
    /* What kind of district a spot is in (ground.js, DISTRICTS): how much of its walls are painted, whether there is
       water underfoot, and how much of the writing is old. The surveyed sheet is the way people come: some paint,
       no standing water. The flooded level is under water everywhere. */
    /* The district is read at the middle of the 4 m square a spot is in, because that is what the picture draws
       (view2d.js fills its water and paint from the same squares), so the water you wade in is the water you see. */
    /* What the floor is at a spot: "water", "mud", "stone" or "dust", worked out exactly as view2d.js draws it
       (the same hash and noise, the same puddles, slabs and dry islands), so a print lands on what you can see. */
    const fr = v => v - Math.floor(v),
      m289 = v => v - 289 * Math.floor(v / 289);
    /* The graphics card counts in 32-bit numbers, and this hash blows the smallest rounding up into a different answer, so
       it is rounded at every step as the card rounds it (2026-12-20). In 64-bit numbers, until then, 95 values in 100 came
       out different, and the puddles you waded in were not the puddles you saw. Take no `f32` out of it. */
    const f32 = Math.fround,
      HX = f32(123.34),
      HY = f32(345.45),
      HA = f32(34.345);
    function h1(x, y) {
      let a = f32(fr(f32(f32(m289(x)) * HX))),
        b = f32(fr(f32(f32(m289(y)) * HY)));
      const d = f32(f32(a * f32(a + HA)) + f32(b * f32(b + HA)));
      a = f32(a + d);
      b = f32(b + d);
      return f32(fr(f32(a * b)));
    }
    function ns(x, y) {
      const i = Math.floor(x),
        j = Math.floor(y);
      let u = x - i,
        v = y - j;
      u = u * u * (3 - 2 * u);
      v = v * v * (3 - 2 * v);
      const a = h1(i, j),
        b = h1(i + 1, j),
        c = h1(i, j + 1),
        e = h1(i + 1, j + 1),
        lo = a + (b - a) * u;
      return lo + (c + (e - c) * u - lo) * v;
    }
    /* Ground that is all one thing, whatever the slabs' noise says, since it is drawn so (2026-12-20, view2d.js): the
       gravediggers' way, the paving at the wall of the Innocents and the plaque, and floor 2's bare rock, paved cellars and old earth tunnels. */
    const LAID = {
      canyons: "stone",
      braids: "stone",
      joints: "stone",
      cellars: "stone",
      lattice: "dust",
      wrong: "dust"
    };
    function ground(l, place, x, y) {
      for (const f of l.Q && l.Q.crown ? l.Q.crown() : []) {
        if (f.n === 2) {
          const u = (x - f.A.x) * f.A.nx + (y - f.A.y) * f.A.ny,
            v = (y - f.A.y) * f.A.nx - (x - f.A.x) * f.A.ny;
          if (u > 0.95 && u < 38 && Math.abs(v - 3.75) < 10.2) return "dust";
        } else if (f.n < 2 && paved(f, x, y) < 0) return "stone";
      }
      return LAID[place];
    }
    /* The paving at the wall of the Innocents (place 0) and the plaque (1), wall to wall, the same length either side of the
       middle: how far a spot is past its ends, less than nothing on it (2026-12-20; view2d.js has the same sizes). */
    function paved(f, x, y) {
      const dx = x - f.x,
        dy = y - f.y;
      if (f.n === 0) return Math.abs(dy) < 4 ? Math.abs(dx) - 2.97 : Infinity;
      const a = f.things[0].a,
        u = dx * Math.cos(a) + dy * Math.sin(a); // out from the wall
      return u > -0.22 && u < 2 ? Math.abs(dy * Math.cos(a) - dx * Math.sin(a)) - 2.6 : Infinity;
    }
    /* It is dry, and the puddles shrink back from its ends: how much is taken off how wet a spot is (view2d.js does the same sum). */
    function dry(l, x, y) {
      for (const f of l.Q && l.Q.crown ? l.Q.crown() : []) {
        if (f.n > 1 || Math.abs(x - f.x) > 5 || Math.abs(y - f.y) > 5) continue;
        const t = Math.max(0, paved(f, x, y) / (f.n ? 0.9 : 1.23));
        if (t < 1) return 0.4 * (1 - t * t * (3 - 2 * t));
      }
      return 0;
    }
    /* Which paving stone is at a spot: its number, and its middle (`slab` in view2d.js). */
    function slab(x, y) {
      const i = Math.floor(x),
        j = Math.floor(y);
      let m = 9,
        o = null;
      for (let v = j - 1; v <= j + 1; v++)
        for (let u = i - 1; u <= i + 1; u++) {
          const n = h1(u, v),
            k = f32(7.1),
            rx = u + n * 0.8 + 0.1 - x,
            ry = v + h1(f32(f32(u + n) + k), f32(f32(v + n) + k)) * 0.8 + 0.1 - y,
            q = rx * rx + ry * ry;
          if (q < m) {
            m = q;
            o = [u, v, x + rx, y + ry];
          }
        }
      return { id: h1(f32(o[0] + f32(3.3)), f32(o[1] + f32(3.3))), x: o[2], y: o[3] };
    }
    /* Is there a paving stone at a spot, or the dust where one has gone? The quarry's paving stone by stone, as it is drawn
       (2026-12-23, view2d.js: the same sums). They are cracked into pieces nearer the edge, and some pieces are gone. */
    function flag(l, x, y) {
      const wx = x + (ns(x * 1.3, y * 1.3) - 0.5) * 0.2,
        wy = y + (ns(x * 1.3 + 30, y * 1.3 + 30) - 0.5) * 0.2,
        A = slab(wx * 0.88, wy * 1.16),
        cx = A.x / 0.88,
        cy = A.y / 1.16,
        keep =
          smooth(0.42, 0.74, ns(cx * 0.31 + 40, cy * 0.31 + 40) + ns(cx * 0.9, cy * 0.9) * 0.22) *
          smooth(0.12, 0.5, l.dist(cx, cy) + 0.1);
      if (A.id >= keep * 1.45) return false;
      if (fr(A.id * 17.3) >= 0.98 + (0.3 - 0.98) * keep) return true;
      const k = 1.75 + 0.9 * (1 - keep);
      return slab(wx * k + A.id * 9, wy * k + A.id * 9).id <= keep * 1.5;
    }
    /* How wet it has to be for mud: hardly any round clean water over stone, well out from it in a mud hole (`rim` in view2d.js). */
    function rim(x, y) {
      const P = smooth(0.42, 0.66, ns(x * 0.23 + 90, y * 0.23 + 90) * 0.8 + ns(x * 0.8 + 7, y * 0.8 + 7) * 0.2);
      return 0.705 - 0.12 * P * P * (0.65 + 0.35 * ns(x * 0.9 + 3, y * 0.9 + 3));
    }
    const PAVED = [undefined, "galleries", "clumps", "raw", "hagues"]; // the kinds of place with the quarry's paving
    function floorAt(l, x, y) {
      const z = zone(l, x, y),
        look = z.floor || l.style.look || 0,
        wet = ns(x * 0.42 + 70, y * 0.42 + 70) * 0.72 + ns(x * 1.5 + 11, y * 1.5 + 11) * 0.28 - dry(l, x, y),
        d = l.dist(x, y);
      if (z.wet) return wet > 0.875 && ns(x * 0.2, y * 0.2) > 0.62 ? "mud" : "water"; // the dry islands are mud
      if (look < 2.5 && wet > 0.7 && d > 0.12) return "water";
      if (look === 2) return "stone"; // the war level's concrete
      if (look === 0 && wet > 0.585 && d > 0.12 && wet > rim(x, y)) return "mud";
      const laid = look === 0 && ground(l, z.place, x, y);
      if (laid) return laid;
      if (look === 0 && PAVED.includes(z.place)) return flag(l, x, y) ? "stone" : "dust";
      if (look === 0 && ns(x * 0.31 + 40, y * 0.31 + 40) + ns(x * 0.9, y * 0.9) * 0.22 >= 0.64) return "stone"; // the quarrymen's slabs
      return "dust";
    }
    /* What kind of place a spot is, a 4 m block at a time; `zone` wanders the edges of the blocks, as the floor's shader
       does, or water met concrete along a ruled line. The shader is handed the blocks (`block`) and wanders them itself. */
    function zone(l, x, y) {
      return block(
        l,
        x + (ns(x * 0.7 + 5, y * 0.7 + 5) - 0.5) * 3 + (ns(x * 2.9, y * 2.9 + 8) - 0.5),
        y + (ns(x * 0.7 + 60, y * 0.7 + 9) - 0.5) * 3 + (ns(x * 2.9 + 31, y * 2.9) - 0.5)
      );
    }
    function block(l, x, y) {
      x = Math.floor(x / 4) * 4 + 2;
      y = Math.floor(y / 4) * 4 + 2;
      // the water round the floodgate: wet here is wet for the rules and the shader alike (works.js)
      if (works && l === levels[1] && works.flooded(1, x, y)) {
        const at = l.Q && !l.known(x, y) ? l.Q.district(x, y) : null;
        return { tg: at ? at.D.tg : 1, wet: 1, old: 0.05, floor: 0, place: at ? at.place : undefined };
      }
      if (!l.Q || l.known(x, y)) return { tg: 1, wet: 0, old: 0.4, floor: 0 };
      const at = l.Q.district(x, y),
        D = at.D,
        set = l.Q.setAt(x, y),
        flood = set === "wet",
        floor = set === "war" ? 2 : 0;
      return {
        tg: D.tg,
        wet: floor ? 0 : flood || D.wet ? 1 : 0,
        old: set === "war" ? 0.92 : flood ? 0.05 : D.old || 0,
        floor,
        place: at.place
      };
    }
    function items(level, x, y, r) {
      const o = [];
      if (!levels[level]) return o;
      for (const c of levels[level].crossings(x, y, r + 2)) {
        const id = "i" + level + ":" + c.i + "," + c.j;
        if (taken.has(id) || (c.thing && c.thing.k)) continue;
        const t = Ground.h32(c.i, c.j, game * 13 + level * 7 + 3);
        if (t >= (RULES.find ? RULES.find[level] : 0)) continue;
        const a = Ground.h32(c.i, c.j, game * 13 + level * 7 + 4) * 6.283,
          d = 0.25 + 0.5 * Ground.h32(c.i, c.j, game * 13 + 5),
          q = settle(levels[level], c.x + Math.cos(a) * d, c.y + Math.sin(a) * d, 0.16);
        if (!q) continue;
        // the old workings were dug with picks, and some were left there
        const w = Ground.h32(c.i, c.j, game * 13 + level * 7 + 6),
          what = levels[level].Q.setAt(c.x, c.y) === "old" && w < 0.5 ? "pick" : kinds[Math.floor(w * kinds.length)];
        if (Math.hypot(q[0] - x, q[1] - y) < r) o.push({ kind: "item", id, what, level, x: q[0], y: q[1], a });
      }
      for (const d of dropped) if (d.level === level && Math.hypot(d.x - x, d.y - y) < r) o.push(d);
      return o;
    }
    /* The nearest place, by the way the ground goes, where somebody can stand and pick a thing up: not under a heap
       of bones and not in a squeeze, where nobody has a hand free. */
    function stands(l, x, y) {
      return l.dist(x, y) >= RULES.body && !l.tight(x, y) && !(l.low && l.low(x, y));
    }
    function outOf(p) {
      const l = levels[p.level],
        c = 0.1,
        seen = new Set(["0,0"]),
        q = [[0, 0]];
      for (let n = 0; n < q.length && n < 20000; n++) {
        const [i, j] = q[n],
          x = p.x + i * c,
          y = p.y + j * c;
        if (stands(l, x, y)) return [x, y];
        for (const [I, J] of [
          [i + 1, j],
          [i - 1, j],
          [i, j + 1],
          [i, j - 1]
        ]) {
          const k = I + "," + J;
          if (seen.has(k)) continue;
          seen.add(k);
          if (l.dist(p.x + I * c, p.y + J * c) > 0.03) q.push([I, J]);
        }
      }
      return [p.x, p.y];
    }
    function drop(p, placed) {
      if (!p.arm) return;
      const l = levels[p.level],
        a = p.look + (placed ? 0.4 : 2.2);
      let at;
      if (stands(l, p.x, p.y)) {
        at = [p.x + Math.cos(a) * 0.3, p.y + Math.sin(a) * 0.3];
        if (l.dist(...at) < 0.08 || l.ray(p.x, p.y, a, 0.3) < 0.3) at = [p.x, p.y];
      } else at = outOf(p);
      if (placed) events.push({ type: "put", who: p.id, what: p.arm });
      dropped.push({
        kind: "item",
        id: "d" + dropped.length + ":" + p.id + ":" + (time | 0),
        what: p.arm,
        thing: fresh(p.arm, RULES.arms[p.arm].gun ? { loaded: p.loaded } : {}),
        level: p.level,
        x: at[0],
        y: at[1],
        a: p.look
      });
      trim();
      p.arm = null;
      p.loaded = 0;
      p.load = 0;
    }
    function take(p, o) {
      // his own flashlight back, from where the swallower left it: in his hand, not the pack
      if (o.what === "flashlight" && !p.torchless) {
        if (!room(p, "flashlight")) {
          events.push({ type: "full", who: p.id });
          return;
        }
        const k = dropped.indexOf(o);
        if (k >= 0) dropped.splice(k, 1);
        else taken.add(o.id);
        const t =
          o.thing && o.thing.id
            ? o.thing
            : fresh("flashlight", { charge: o.thing && o.thing.charge != null ? o.thing.charge : 1 });
        t.on = false;
        pack(p, t);
        events.push({ type: "took", who: p.id, what: "flashlight", pack: true });
        return;
      } // another flashlight, into the pack
      if (o.what === "flashlight") {
        const k = dropped.indexOf(o);
        if (k >= 0) dropped.splice(k, 1);
        p.torchless = false;
        p.charge = o.thing && o.thing.charge != null ? o.thing.charge : 1;
        events.push({ type: "took", who: p.id, what: "flashlight" });
        return;
      }
      if (!RULES.arms[o.what] && !room(p, o.what, o.thing)) {
        events.push({ type: "full", who: p.id });
        return;
      }
      if (o.what === "rounds") {
        const t = o.thing || fresh("rounds", { n: 1 });
        o.thing = t;
        pack(p, t);
        if (t.n <= 0) {
          const k = dropped.indexOf(o);
          if (k >= 0) dropped.splice(k, 1);
          else taken.add(o.id);
        }
        events.push({ type: "took", who: p.id, what: "rounds" });
        return;
      }
      const k = dropped.indexOf(o);
      if (k >= 0) dropped.splice(k, 1);
      else taken.add(o.id);
      if (!RULES.arms[o.what]) {
        const t = pack(p, o.thing || fresh(o.what, more(o.what, 0.5)));
        if (t.lit) {
          if (!p.use) p.use = t.id;
          else t.lit = false;
        }
        if (crown) crown.got(p, t);
        events.push({ type: "took", who: p.id, what: o.what });
        return;
      }
      if (!sheathe(p)) drop(p);
      p.arm = o.what;
      p.loaded = (o.thing && o.thing.loaded) || 0;
      p.swing = 0;
      p.load = 0;
      events.push({ type: "took", who: p.id, what: o.what });
    }
    /* ---- going through something ----
       Ric, 2026-12-01: "you have to drag the stuff you want into your bag and the slots take a secound to fell each one
       at a time so that you cant grab everything in an instant its like your searching through it". So a thing has
       places to look in, turned over one at a time, and what is in them stays there until somebody takes it. The same
       for everybody in this world: places one person has turned over are turned over for the next. */
    const boxes = new Map();
    /* Batteries and candles turn up `moreLight` times as often as the tables say (Ric, 2026-12-03: more common, because "if
       you run out of light your just fucked"). Batteries then `cellsFound` of that (2026-12-17, half): what is taken from
       their weight goes to `none`, so a place turns up exactly half as many and nothing else more often. */
    const lit = T => {
      const o = {};
      for (const w in T)
        o[w] =
          w === "candle" ? T[w] * RULES.moreLight : w === "cells" ? T[w] * RULES.moreLight * RULES.cellsFound : T[w];
      if (T.cells) o.none = (T.none || 0) + T.cells * RULES.moreLight * (1 - RULES.cellsFound);
      return o;
    };
    function box(o) {
      const prize = crown && crown.container(o);
      if (prize) return prize;
      let b = boxes.get(o.id);
      if (b) return b;
      const f = fills.get(o.id) || 0,
        g = game + f * 7907,
        n = RULES.slots[o.search] || 3,
        at = k => Ground.h32(((o.x * 100) | 0) + k * 7919, ((o.y * 100) | 0) - k * 31, g * 17 + 40),
        T = lit(RULES.stuff[o.search] || { none: 1 });
      let all = 0;
      for (const w in T) all += T[w];
      b = {
        id: o.id,
        what: o.search,
        level: o.level,
        x: o.x,
        y: o.y,
        quiet: time,
        shown: 0,
        s: Ground.h32((o.x * 13) | 0, (o.y * 7) | 0, game + 5),
        slots: []
      };
      for (let k = 0; k < n; k++) {
        let t = at(k) * all,
          what = "none";
        for (const w in T) {
          t -= T[w];
          if (t < 0) {
            what = w;
            break;
          }
        }
        b.slots.push(what === "none" ? null : fresh(what, more(what, at(k + 20))));
      }
      // weapons are where they always were, and as seldom
      const t = Ground.h32(o.id.length * 131 + ((o.x * 100) | 0), (o.y * 100) | 0, g * 17 + 11);
      if (t < (RULES.luck[o.search] || 0))
        b.slots[Math.floor(at(90) * n)] = fresh(
          kinds[Math.floor(Ground.h32((o.x * 37) | 0, (o.y * 41) | 0, g * 17 + 12) * kinds.length)]
        );
      // loose rounds, only where they fit the place (RULES.ammo), in a place of their own; then the gun, so it wins its place
      const A = RULES.ammo,
        set = levels[o.level] && levels[o.level].Q ? levels[o.level].Q.setAt(o.x, o.y) : null;
      const ammo =
        set === "war"
          ? A.war[o.search] || 0
          : o.level === 3
            ? Math.max(A.deep[o.search] || 0, A[o.search] || 0)
            : o.level >= 1
              ? A[o.search] || 0
              : 0;
      if (ammo && at(91) < ammo) b.slots[Math.floor(at(92) * n)] = fresh("rounds", { n: 1 + Math.floor(at(93) * 4) });
      if (o.level === 3 && o.search === "chest" && at(94) < RULES.gunChest)
        b.slots[Math.floor(at(95) * n)] = fresh("pistol", { loaded: Math.floor(at(96) * 3) });
      if (crown) crown.filled(o, b);
      boxes.set(o.id, b);
      return b;
    }
    /* Filling again. A thing anybody has started on is forgotten once it has been left alone long enough, so the next
       person to come by finds it shut, with new dice (`fills` counts how many times). Anybody within `refillNear` on its
       floor, or with it open, keeps it as it is. Looked at every two seconds; the boxes are only the ones touched. */
    const fills = new Map();
    let refillAt = 0;
    function refill() {
      for (const [id, b] of boxes) {
        if (!b.shown) continue;
        // what somebody put in it is never lost: it does not fill again while any of that is there (`putIn`)
        if (b.put && b.slots.some(t => t && b.put.includes(t.id))) continue;
        if (
          players.some(
            p =>
              !p.out &&
              !p.dead &&
              ((p.into && p.into.id === id) ||
                ((b.level == null || p.level === b.level) && Math.hypot(p.x - b.x, p.y - b.y) < RULES.refillNear))
          )
        ) {
          b.quiet = time;
          continue;
        }
        if (time - b.quiet >= RULES.refill) {
          boxes.delete(id);
          searched.delete(id);
          fills.set(id, (fills.get(id) || 0) + 1);
          events.push({ type: "refilled", id });
        }
      }
    }
    /* Gone through, and nothing left in it. */
    const bare = o => {
      const b = boxes.get(o.id);
      return !!b && b.shown >= b.slots.length && b.slots.every(t => !t);
    };
    function rummage(p, o, dt) {
      const b = box(o);
      p.gait += dt * 0.3;
      if (b.shown >= b.slots.length) {
        p.search = 0;
        return;
      }
      p.search = Math.max(0, p.search - dt * (shining(p) ? 1 : RULES.slot / RULES.slotDark));
      if (p.search) return;
      b.shown++;
      events.push({ type: "slot", who: p.id, at: b.shown - 1 });
      p.search = b.shown < b.slots.length ? RULES.slot : 0;
      if (b.shown >= b.slots.length) {
        searched.add(o.id);
        events.push({ type: "searched", who: p.id, what: o.search });
      }
    }
    function leaveOff(p = me) {
      p.search = 0;
      p.into = null;
    }
    /* Somebody's own thing is in this box: it is not filled again while it is there (`refill`). */
    const keepIn = (b, t) => {
      b.put = (b.put || []).filter(i => b.slots.some(q => q && q.id === i)).concat(t.id);
    };
    /* Take what is in one of the places he has turned over: into the pack, or a weapon into his hand (and the one that
       was there into the pack, or into that place if the pack is full). Gives what he took, or null. */
    function grab(p, k) {
      const b = p.into && !p.dead && !p.out ? box(p.into) : null;
      if (!b || !(k >= 0 && k < b.shown) || !b.slots[k]) return null;
      const t = b.slots[k];
      if (RULES.arms[t.what]) {
        const left = sheathe(p) ? null : asThing(p);
        b.slots[k] = left;
        if (left) keepIn(b, left); // his own, so the chest never fills again over it (2026-12-26)
        p.arm = t.what;
        p.loaded = t.loaded || 0;
        p.swing = 0;
        p.load = 0;
      } else if (t.what === "rounds") {
        if (!room(p, "rounds")) {
          events.push({ type: "full", who: p.id });
          return null;
        }
        pack(p, t);
        if (t.n <= 0) b.slots[k] = null;
      } else {
        if (!room(p, t.what, t)) {
          events.push({ type: "full", who: p.id });
          return null;
        }
        b.slots[k] = null;
        pack(p, t);
      }
      if (crown) crown.got(p, t);
      events.push({ type: "got", who: p.id, what: t.what });
      return t.what;
    }
    /* Put something of his into what he is going through (Ric, 2026-12-24: "when your in a chest make it so you can click on
       stuff and drop it or put in chest"): into the first place turned over and empty, for anybody to take. `id` as
       `putDown` has it: a thing in the pack, "arm" or "torch". Gives what went in, or null. */
    function putIn(p, id) {
      const b = p.into && !p.dead && !p.out && !p.climb ? box(p.into) : null;
      if (!b) return null;
      const k = b.slots.findIndex((t, i) => !t && i < b.shown);
      if (k < 0) {
        events.push({ type: "boxfull", who: p.id, shut: b.shown < b.slots.length });
        return null;
      }
      let t;
      if (id === "arm") {
        if (!p.arm) return null;
        t = asThing(p);
        p.arm = null;
        p.loaded = p.load = p.swing = 0;
      } else if (id === "torch") {
        if (p.torchless || (p.swap && !p.swapFor)) return null;
        t = fresh("flashlight", { charge: p.charge, on: false });
        p.torchless = true;
        p.lamp = false;
      } else {
        const j = p.bag.findIndex(q => q.id === id);
        if (j < 0 || p.swapFor === id) return null;
        if (RULES.fixed.includes(p.bag[j].what) || RULES.unboxed.includes(p.bag[j].what)) return null;
        if (p.use === id) p.use = null;
        t = p.bag.splice(j, 1)[0];
        if (t.lit) {
          t.lit = false;
          events.push({ type: "extinguished", who: p.id });
        }
        if (t.on) t.on = false;
      }
      b.slots[k] = t;
      keepIn(b, t);
      events.push({ type: "putin", who: p.id, what: t.what });
      return t.what;
    }
    /* What is in his free hand: the weapon on the loop, or his fists (Ric, 2026-12-02: "yes fists it does 10 damage"). */
    const armOf = p => (p.arm && RULES.arms[p.arm]) || RULES.fists;
    /* Swing whatever is in his free hand, or raise the gun and fire it. It lands a moment after, where he is looking.
       A gun with nothing in it is loaded from the pack first (`rounds.load` s), and clicks if there is nothing to load. */
    function swing(p = me) {
      if (
        p.swing > 0 ||
        p.load > 0 ||
        p.down > 0 ||
        p.dead ||
        p.out ||
        p.climb ||
        p.squeeze ||
        p.crawl ||
        p.swap ||
        p.busy
      )
        return false;
      const A = armOf(p);
      if (A.gun && !p.loaded) {
        const r = p.bag.find(t => t.what === "rounds" && t.n > 0);
        if (!r) {
          events.push({ type: "click", who: p.id, what: p.arm });
          return false;
        }
        p.load = RULES.rounds.load;
        events.push({ type: "loading", who: p.id, what: p.arm });
        return true;
      }
      p.swing = A.wind + A.rest;
      p.struck = false;
      events.push({ type: "swing", who: p.id, what: p.arm || "fists" });
      return true;
    }
    /* Where a round from p would go now: along where he looks, to the first body in the way or the wall, `gunRange` at
       most. The same line is drawn in front of him while a gun is out, so the line is where the round goes. Mobs are
       asked by a dry run of their own `struck` (a test that only notes, and says no), so nothing is changed by asking. */
    function aim(p = me) {
      const l = levels[p.level],
        c = Math.cos(p.look),
        s = Math.sin(p.look),
        wall = l.ray(p.x, p.y, p.look, RULES.gunRange);
      let best = { d: wall, who: null };
      const on = (x, y, r) => {
        const u = x - p.x,
          v = y - p.y,
          d = u * c + v * s;
        if (d <= 0.05 || d >= best.d) return -1;
        return Math.abs(u * s - v * c) < r && open(p.level, p.x, p.y, x, y) ? d : -1;
      };
      // no friendly fire (Ric, 2026-12-08: "players can't damage other players"): a round passes the others by
      if (thing.mode !== "gone" && thing.level === p.level) {
        const d = on(thing.x, thing.y, 0.3);
        if (d > 0) best = { d, who: "thing" };
      }
      if (mobs)
        mobs.struck(p, (x, y, r) => {
          const d = on(x, y, r);
          if (d > 0) best = { d, who: "mob", x, y };
          return false;
        });
      return { x: p.x + c * best.d, y: p.y + s * best.d, d: best.d, who: best.who, mx: best.x, my: best.y };
    }
    function fire(p) {
      const A = RULES.arms[p.arm],
        at = aim(p),
        hits = [];
      p.loaded = Math.max(0, p.loaded - 1);
      p.shot = time;
      if (at.who === "thing") {
        thing.mode = "flee";
        thing.brave = false;
        thing.fled = 0;
        thing.think = 0;
        thing.held = 1.2;
        thing.rest = RULES.fist;
        hits.push("thing");
        wound(p, A.harm);
      } else if (at.who === "mob" && mobs) hits.push(...mobs.struck(p, (x, y) => x === at.mx && y === at.my, A));
      // the tracer and the bang are the hooded men's own (mobs.js `shots`), so both sound and look the same
      if (mobs) mobs.state.shots.push({ level: p.level, x: p.x, y: p.y, tx: at.x, ty: at.y, t: time, who: p.id });
      events.push({
        type: "fired",
        who: p.id,
        what: p.arm,
        x: p.x,
        y: p.y,
        level: p.level,
        targets: hits,
        left: p.loaded
      });
      return hits;
    }
    function strike(p) {
      const A = armOf(p),
        hits = [];
      if (A.gun) return fire(p);
      const inArc = (x, y, r) => {
        const d = Math.hypot(x - p.x, y - p.y);
        if (d > A.reach + r) return false;
        const off = Math.abs(wrap(Math.atan2(y - p.y, x - p.x) - p.look));
        return off < A.arc / 2 + Math.atan2(r, Math.max(d, 0.01)) && open(p.level, p.x, p.y, x, y);
      };
      // no friendly fire (Ric, 2026-12-08): a swing passes through the other players
      if (thing.mode !== "gone" && thing.level === p.level && inArc(thing.x, thing.y, 0.3)) {
        // a hit sends it running; hurt enough in one fight it goes, and a whole 500 kills it (`wound`)
        thing.mode = "flee";
        thing.brave = false;
        thing.fled = 0;
        thing.think = 0;
        thing.held = 1.2;
        thing.rest = RULES.fist;
        thing.vx += Math.cos(p.look) * 3;
        thing.vy += Math.sin(p.look) * 3;
        hits.push("thing");
        events.push({ type: "struck", who: p.id, it: true });
        wound(p, A.harm);
      }
      if (mobs) hits.push(...mobs.struck(p, inArc, A));
      if (hits.length)
        events.push({ type: "impact", who: p.id, targets: hits.slice(), x: p.x, y: p.y, level: p.level });
      if (!hits.length) events.push({ type: "struck", who: p.id, it: false });
      return hits;
    }

    function one(p, dt, input) {
      if (p.out || p.found) {
        p.speed = 0;
        return;
      } // at the end he stands where he is, and nothing hurts him
      p.hit = Math.max(0, p.hit - dt * 2.2);
      if (p.dead) {
        p.dead -= dt;
        p.speed = 0;
        if (p.dead <= 0) goUp(p, "died");
        return;
      }
      if (p.ko > 0) {
        p.ko -= dt;
        p.speed = 0;
        p.vx = p.vy = 0;
        if (p.ko <= 0) {
          p.ko = 0;
          p.hp = 1;
          p.bleed = 0;
          events.push({ type: "woke", who: p.id });
        }
        return;
      }
      // knocked down by the sledgehammer: on the floor, and getting up
      if (p.down > 0) {
        p.down = Math.max(0, p.down - dt);
        p.speed = 0;
        p.vx = p.vy = 0;
        if (!p.down) events.push({ type: "up", who: p.id });
        return;
      }
      // loading a gun from the pack: as many as it holds, or as many as he has
      if (p.load > 0) {
        p.load = Math.max(0, p.load - dt);
        if (!p.load && p.arm && RULES.arms[p.arm] && RULES.arms[p.arm].gun) {
          const r = p.bag.find(t => t.what === "rounds");
          if (r) {
            const k = Math.min(r.n, RULES.arms[p.arm].holds - p.loaded);
            p.loaded += k;
            r.n -= k;
            if (r.n <= 0) p.bag.splice(p.bag.indexOf(r), 1);
            events.push({ type: "loaded", who: p.id, n: p.loaded });
          }
        }
      }
      // blood: fast from a fresh wound, then slower, on whatever is underfoot
      if (p.bleed > 0) {
        p.bleed = Math.max(0, p.bleed - dt / RULES.clot);
        p.drip -= dt * (0.35 + p.bleed * 2.6) + p.speed * dt * 0.5 * p.bleed;
        if (p.drip <= 0) {
          p.drip = 0.55 + rnd() * 0.5;
          bleedAt(p, 0.02 + 0.05 * p.bleed * rnd() + (p.speed < 0.1 ? 0.02 : 0));
        }
      } else p.hp = Math.min(1, p.hp + RULES.mend * dt);
      {
        const t = held(p),
          k = kindOf(p);
        // a beam switched on runs down in his hand; in the pack it is off and keeps (Ric, 2026-12-24)
        if (k === "torch" && !p.torchless && p.lamp && !(p.swap && !p.swapFor) && p.charge > 0) {
          p.charge = Math.max(0, p.charge - dt / RULES.charge);
          if (!p.charge) events.push({ type: "flat", who: p.id });
        }
        for (const q of p.bag) if (q.on && q !== t) q.on = false;
        if (t && t.what === "headlamp" && t.on && t.charge > 0 && !(p.swap && p.swapFor === t.id)) {
          t.charge = Math.max(0, t.charge - dt / RULES.charge);
          if (!t.charge) events.push({ type: "flat", who: p.id });
        }
        if (t && t.lit) {
          if (t.what === "candle" && p.speed > 2) {
            t.lit = false;
            events.push({ type: "blown", who: p.id });
          } // running puts a candle out
          else if (!burnOne(t, dt)) {
            t.lit = false;
            if (t.what === "candle") {
              p.bag.splice(p.bag.indexOf(t), 1);
              p.use = null;
              if (t.red) p.redOut = t.id; // burnt out in the hand: the third man's moment (mobs.js `tickThird`)
            }
            events.push({ type: "burnt", who: p.id, what: t.what });
          }
        }
        for (const q of p.bag) if (q.lit && q.id !== p.use) q.lit = false; // nothing burns in the pack
        p.hold = kindOf(p);
        p.lit = power(p) > 0 || glow(p) > 0;
      }
      if (p.swap) {
        p.swap = Math.max(0, p.swap - dt);
        if (!p.swap) {
          const h = p.swapFor && p.bag.find(q => q.id === p.swapFor),
            fill = p.swapIn != null ? p.swapIn : 1;
          if (h) {
            h.charge = fill;
            h.on = true;
          } else {
            p.charge = fill;
            if (!held(p)) p.lamp = true;
          }
          // the set that came out, into the pack at what it had left, or at his feet if there is no room
          if (p.swapOut != null) {
            const old = fresh("cells", { charge: Math.max(0, p.swapOut) });
            if (room(p, "cells", old)) pack(p, old);
            else lay(p, old);
          }
          p.swapFor = p.swapIn = p.swapOut = null;
          events.push({ type: "fresh", who: p.id });
        }
      }
      // the pack comes round in front to be looked in, and goes back on; with the map open it stays on his back and he
      // stands holding the map open in front of him instead (`read`, drawn by person2d.js; Ric, 2026-12-04: "Make an
      // animation for them to stand with the map"). Which paper is open is already shared: `paper` (multi.js)
      const map = !!p.busy && p.paper === "map" && !p.swap;
      p.pack += (((p.busy && !map) || p.swap ? 1 : 0) - p.pack) * (1 - Math.exp(-dt * 9));
      p.read = (p.read || 0) + ((map ? 1 : 0) - (p.read || 0)) * (1 - Math.exp(-dt * 6));
      if (p.read < 1e-4 && !map) p.read = 0;
      if (p.climb) {
        const was = p.climb;
        p.climb = Math.max(0, p.climb - dt);
        p.speed = 0;
        p.gait += dt * 0.5;
        p.up = Math.max(0, p.up - dt / RULES.stow);
        if (was > RULES.climb / 2 && p.climb <= RULES.climb / 2) {
          if (p.climbTo < 0) {
            goUp(p, "left");
            return;
          }
          p.level = p.climbTo;
          const q = settle(levels[p.level], p.x, p.y);
          if (q) [p.x, p.y] = q;
          events.push({ type: "level", who: p.id, level: p.level });
        }
        return;
      }
      // going through something: on his knees, hands in it, and nothing else
      if (p.into) {
        const o = p.into,
          moving = input && Math.hypot(+input.mx || 0, +input.my || 0) > 0.3;
        p.vx = p.vy = p.speed = 0;
        p.look = p.body = wrap(Math.atan2(o.y - p.y, o.x - p.x));
        if (moving || p.dead || p.busy || p.swing) leaveOff(p);
        else {
          rummage(p, o, dt);
          p.off = offMap(p) ? p.off + dt : 0;
          return;
        }
      }
      // at a machine: he stands to it, and walking off leaves it (works.js)
      if (p.fix) {
        const q = works && works.PLACES[p.fix.m];
        if (
          !q ||
          p.dead ||
          p.busy ||
          p.swing ||
          p.swap ||
          (input && Math.hypot(+input.mx || 0, +input.my || 0) > 0.3)
        ) {
          if (works) works.off(p);
        } else {
          p.vx = p.vy = p.speed = 0;
          p.look = p.body = wrap(Math.atan2(q.y - p.y, q.x - p.x));
          p.off = offMap(p) ? p.off + dt : 0;
          return;
        }
      }
      // a thing done with both hands (crown.js: the coffin's lid pushed off, the crown taken): he stands to it until it is done
      if (p.act) {
        if (time - p.act.at >= p.act.dur || p.dead) p.act = null;
        else {
          p.vx = p.vy = p.speed = 0;
          p.look = p.body = p.act.a;
          return;
        }
      }
      if (p.swing > 0) {
        const A = armOf(p);
        p.swing = Math.max(0, p.swing - dt);
        if (!p.struck && p.swing <= A.rest) {
          p.struck = true;
          strike(p);
        }
      }
      move(p, dt, p.busy || p.swap ? { look: (input || {}).look } : input || {});
      if (works) works.round(p);
      p.off = offMap(p) ? p.off + dt : 0;
      {
        const l = levels[p.level],
          at = p.level && p.gait % 3 < 0.1 && !l.known(p.x, p.y) ? l.Q.setAt(p.x, p.y) : null;
        if (at && !p.been[at]) {
          p.been[at] = true;
          events.push({ type: "first", who: p.id, level: p.level, at });
        }
      }
      // the end of it
      if (p.level === END.level && !p.found && Math.hypot(p.x - END.x, p.y - END.y) < 2.4) {
        p.found = true;
        events.push({ type: "end", who: p.id });
      }
    }
    /* One input, or one for each player in the order they joined. */
    const fallen = []; // who died since the last step ended (mobs.js `forget`)
    function tick(dt, input) {
      time += dt;
      // the third man's mound, this world's own: a guest's drawn-ahead copy shares the ground (page/servers.js `shadow`)
      if (mobs) mobs.heaps();
      const all = Array.isArray(input) ? input : [input];
      for (let i = prints.length; i--;) if (time - prints[i].t > prints[i].life) prints.splice(i, 1);
      while (ripples.length && time - ripples[0].t > RULES.ripple) ripples.shift();
      players.forEach((p, i) => one(p, dt, all[i]));
      for (const p of players) trace(p);
      for (let i = flying.length; i--;) if (time - flying[i].t0 >= flying[i].dur) land(flying.splice(i, 1)[0]);
      // a candle or the lantern put down goes on burning where it lies; a candle burnt down is gone
      for (let i = dropped.length; i--;) {
        const d = dropped[i];
        if (d.thing && d.thing.lit && !burnOne(d.thing, dt)) {
          d.thing.lit = false;
          if (d.what === "candle") dropped.splice(i, 1);
        }
      }
      // and a flashlight left on, lying there, runs down like one in the hand (the small thing `lamp`, mobs.js)
      for (const d of dropped)
        if (d.what === "flashlight" && d.thing && d.thing.on && d.thing.charge > 0)
          d.thing.charge = Math.max(0, d.thing.charge - dt / RULES.charge);
      if (time >= refillAt) {
        refillAt = time + 2;
        refill();
      }
      if (works) works.tick(dt);
      if (opts.calm !== true) {
        haunt(dt);
        lure(dt);
        if (mobs) {
          const was = works && works.wading(mobs.state); // those standing in the current from the floodgate (works.js)
          mobs.tick(dt);
          if (was && was.size) works.wash(was, dt, (x, y) => settle(levels[1], x, y, 0.2));
        }
        if (crown) crown.tick();
      }
      // dead this step: everything after him lets him go (mobs.js `forget`), once nothing is in the middle of its turn
      while (fallen.length) {
        const q = fallen.shift();
        if (mobs) mobs.forget(q);
      }
      for (const p of players) {
        const t =
          thing.mode !== "gone" && thing.level === p.level
            ? Math.max(0, 1 - Math.hypot(thing.x - p.x, thing.y - p.y) / 12)
            : 0;
        p.dread += (t - p.dread) * (1 - Math.exp(-dt * 0.8));
      }
    }
    /* Who else is down there (mobs.js): the scare clock, the ones who come to you, the small things. */
    var mobs = Mobs
      ? Mobs.create({
          crown: () => crown,
          follow,
          RULES,
          levels,
          players,
          events,
          rnd,
          now: () => time,
          hurt,
          open,
          sees,
          settle,
          route,
          trade,
          shone,
          power,
          lifted,
          reachOf,
          floorAt,
          putOut,
          beamOff,
          beamOn,
          prints,
          marks,
          thing,
          place,
          farLight,
          get game() {
            return game;
          },
          h32: Ground.h32,
          inCrypt: (L, x, y) => !!crown && crown.inCrypt(L, x, y),
          inRue: (L, x, y) => !!crown && crown.inRue(L, x, y),
          litAt,
          dropped: () => dropped,
          district: (L, x, y) => (levels[L].Q && levels[L].Q.district ? levels[L].Q.district(x, y) : null),
          ripples,
          lightOf,
          topSpeed,
          litBy,
          fresh,
          /* the light in hand has gone flat (not switched off): what the one who hums waits for */
          flat: p => beams(p) && p.lamp && cellOf(p) <= 0 && !p.out,
          lightsNear: (p, r) => lights(p).some(o => o.i > 0.1 && Math.hypot(o.x - p.x, o.y - p.y) < r),
          /* the red one hides what he took in something searchable within r, else under whatever is there */
          hide: (L, x, y, r, t) => {
            const o = Dm.shuffle(
              levels[L].around(x, y, r).filter(o => o.search && Math.hypot(o.x - x, o.y - y) < r),
              rnd
            )[0];
            if (o) {
              const b = box(o);
              let k = b.slots.findIndex((s, i) => !s && i >= b.shown);
              if (k < 0) {
                b.slots.push(null);
                k = b.slots.length - 1;
              }
              b.slots[k] = t;
              searched.delete(o.id);
              return o;
            }
            dropped.push({
              kind: "item",
              id: "d" + t.id + ":red",
              what: t.what,
              thing: t,
              level: L,
              x,
              y,
              a: rnd() * 6.283
            });
            return null;
          },
          setAt: (L, x, y) => (levels[L].Q ? levels[L].Q.setAt(x, y) : null),
          box: L => Ground.LEVELS[L].box,
          leaveOff,
          /* the ground's own plan of a floor (its tunnels as a graph, and its ways down) and the foot of the long descent:
             what the ways people walk are worked out from (mobs.js, `ways`) */
          plan: L => Ground.plan(seed, L),
          rampAt: ramp.at,
          /* an item that was somebody's, put down where something left it (the swallower's edge, the Borrowed's pranks) */
          layAt: (L, x, y, t) => {
            dropped.push({
              kind: "item",
              id: "d" + t.id + ":l" + made++,
              what: t.what,
              thing: t,
              level: L,
              x,
              y,
              a: rnd() * 6.283
            });
            trim();
          },
          /* into the pack if there is room, else at his feet (the White Lady's token) */
          give: (p, what, more) => {
            if (room(p, what)) return pack(p, fresh(what, more || {}));
            lay(p, fresh(what, more || {}));
            return null;
          },
          wound,
          armOf,
          cellOf,
          drop1: (L, x, y, what, more) => {
            dropped.push({
              kind: "item",
              id: "d" + made++ + ":m",
              what,
              thing: fresh(what, more),
              level: L,
              x,
              y,
              a: rnd() * 6.283
            });
            trim();
          },
          /* the nearest way up from here, for a cataphile to point at: a way out on the top level, else a shaft going up */
          wayUp: (L, x, y) => {
            let best = null,
              bd = 1e9;
            const c = L === 0 ? entrances : levels[L].around(x, y, 45).filter(o => o.kind === "well" && o.to < L);
            for (const o of c) {
              const d = Math.hypot(o.x - x, o.y - y);
              if (d < bd) {
                bd = d;
                best = [o.x, o.y];
              }
            }
            return best;
          }
        })
      : null;
    /* The prizes, and the King's Crown all the way through (crown.js). */
    var crown = Crown
      ? Crown.create({
          levels,
          players,
          events,
          now: () => time,
          h32: Ground.h32,
          // asked for each time: a world loaded over the network or from a save takes that game's number (`load`), and a
          // number kept from before made the gravediggers' chest differ between copies (2026-12-25)
          get game() {
            return game;
          },
          RULES,
          fresh,
          room,
          pack,
          lay,
          noise,
          searched,
          mobs,
          works: () => works,
          open,
          dropped: () => dropped,
          layAt: (L, x, y, t) => {
            dropped.push({
              kind: "item",
              id: "d" + t.id + ":c" + made++,
              what: t.what,
              thing: t,
              level: L,
              x,
              y,
              a: 0
            });
          }
        })
      : null;
    /* The Mechanic's Cap: the three machines, and the water on floor 2 (works.js). */
    var works = Works
      ? Works.create({
          players,
          events,
          now: () => time,
          h32: Ground.h32,
          game: () => game,
          fresh,
          room,
          pack,
          lay,
          crown: () => crown,
          settle: (x, y, r) => settle(levels[1], x, y, r),
          ring: (x, y) => ripples.push({ level: 1, x, y, t: time, s: 0 }),
          // the washerwoman has him: every light he has goes out, his own to be switched on again, and her face
          dark: p => {
            putOut(p);
            beamOff(p);
            p.lamp = false;
          },
          face: p => events.push({ type: "closeup", who: p.id, n: 21 })
        })
      : null;
    /* The world as it stands, as plain data, and put back (multiplayer, 2026-12-01). Everybody in a game runs the same
       world from the same inputs (`act`, page/world.js), so somebody joining one already going is handed this, and so is anybody
       whose copy has drifted from the host's. The tunnels are not in it: they come from the seed. Everything that the
       rules change is, and `load` puts it back into the objects the rules already hold, so nothing keeps an old one.
       test/save.test.mjs runs a saved world and the original on side by side and holds them equal. */
    const put = (o, v) => {
      for (const k of Object.keys(o)) delete o[k];
      Object.assign(o, v);
    };
    const fill = (a, v) => a.splice(0, a.length, ...v);
    function save() {
      return JSON.stringify({
        v: 1,
        game,
        time,
        rs,
        made,
        refillAt,
        players,
        blood,
        prints,
        ripples,
        marks,
        flying,
        dropped,
        thing,
        wisp,
        taken: [...taken],
        searched: [...searched],
        boxes: [...boxes],
        fills: [...fills],
        mobs: mobs ? mobs.save() : null,
        crown: crown ? crown.save() : null,
        works: works ? works.save() : null
      });
    }
    function load(text) {
      const s = JSON.parse(text);
      if (s.v !== 1) throw new Error("not a world this game can read");
      game = s.game;
      time = s.time;
      rs = s.rs;
      made = s.made;
      refillAt = s.refillAt;
      events.length = 0;
      s.players.forEach((q, i) => {
        if (players[i]) put(players[i], q);
        else players.push(q);
      });
      players.length = s.players.length;
      /* `been` is the areas a player has walked into, by name. It was an array once, and JSON keeps no names on an array, so
         every load forgot them and each area's first notice came again after rejoining (bug found 2026-12-07; fixed
         2026-12-11). An old save's array held nothing worth keeping. */
      for (const q of players) if (q && (!q.been || Array.isArray(q.been))) q.been = {};
      fill(blood, s.blood);
      fill(prints, s.prints);
      fill(ripples, s.ripples);
      fill(marks, s.marks);
      fill(flying, s.flying);
      fill(dropped, s.dropped);
      put(thing, s.thing);
      put(wisp, s.wisp);
      taken.clear();
      for (const k of s.taken) taken.add(k);
      searched.clear();
      for (const k of s.searched) searched.add(k);
      boxes.clear();
      for (const [k, v] of s.boxes) boxes.set(k, v);
      fills.clear();
      for (const [k, v] of s.fills) fills.set(k, v);
      if (mobs && s.mobs) mobs.load(s.mobs);
      if (crown) crown.load(s.crown ? JSON.parse(JSON.stringify(s.crown)) : null);
      if (works) works.load(s.works ? JSON.parse(JSON.stringify(s.works)) : null);
    }
    return {
      get game() {
        return game;
      },
      open,
      save,
      load,
      RULES,
      levels,
      places,
      players,
      me,
      join,
      away,
      back,
      dress,
      rename,
      sign,
      get mobs() {
        return mobs;
      },
      get crown() {
        return crown;
      },
      get works() {
        return works;
      },
      ramp,
      tick,
      use,
      facing,
      sees,
      shone,
      nearby,
      settle,
      offMap,
      lights,
      entrances,
      goDown,
      goUp,
      power,
      shining,
      change,
      light,
      toggle,
      held,
      switched,
      beamOff,
      beamOn,
      kindOf,
      hurl,
      mark,
      flying,
      aloft,
      noise,
      placesIn,
      glow,
      lifted,
      lightOf,
      litBy,
      litAt,
      topSpeed,
      hurt,
      blood,
      thing,
      wisp,
      place,
      follow,
      events,
      items,
      pickUp: take,
      swing,
      strike,
      aim,
      armOf,
      wound,
      drop,
      END,
      searched,
      box,
      grab,
      putIn,
      leaveOff,
      zone,
      block,
      floorAt,
      reachOf,
      patch,
      stow,
      putDown,
      wield,
      chalk,
      marks,
      MARKS,
      prints,
      ripples,
      get time() {
        return time;
      },
      take: () => events.splice(0)
    };
  }
  return { create, RULES, wrap, fade, beam, smooth, FAR: Ground.FAR };
});
