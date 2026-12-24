/* The Cata Guide, the monsters' half (Ric, 2026-12-09: "i want to make the book for the mobs now. only the ones that
   are active there are a few i turned off. and i want the book to look phenominallyy good can be kinda relatable to the
   notebook"). TODO.md, "The Cata Guide" (Ric, 2026-12-02): a book everybody has, every monster and how to fight it,
   some entries Unknown, and you can write in it.

   The notebook's cousin: opened flat the same way, the fold and its thread, the same paper (aged.js), the same leaf
   that bends as it turns. But it is a printed book, not a notebook, and it starts shut: its front first, a dark cloth
   board with the title in worn gilt, which swings open (no tabs: Ric, 2026-12-09, "remove the tags", "the front of the
   book should be seen too"). Inside,
   marbled endpapers, a title page, contents, and a spread for each of the cast. On the left a flash photograph of it,
   taken from above and held in by photo corners; on the right its printed entry, its warning in red as old books
   printed what mattered, and ruled lines under it for your own notes.

   Which are in it: every line of `GUIDE` (rules/mobs.js) whose monster is not switched off (`MOBS[k].off === true`: the acolyte
   and the Ankou today). Turn one back on and its page comes back. The warnings are GUIDE's, so the book and the rules
   never say two things; `null` there prints "Unknown." with an empty pair of photo corners.

   The photographs are the game's own figures (person2d.js `Painter`, the mockup's code, Ric 2026-12-08: "I do not want
   simplified interpretations"): each is painted on the game's 29 mm grid, posed, laid on a floor of the kind they live
   on and lit from where the camera stood. Nothing is redrawn by hand. The hum, the wisp's light and the swallower's
   clean floor are what there is of them to photograph.

   The page's own, like the notebook: what you write is kept by the host (`text`, `write`); nothing here changes the
   world, is acted or is saved. The mockup is docs/mockups/catacombs/guide.html, which runs this same file. */
(function (root) {
  "use strict";
  /* where this file is, so the owners' handwriting (fonts/, SIL OFL, from Google Fonts' GitHub) loads from the game and
     the mockup alike */
  const HERE = root.document && root.document.currentScript ? root.document.currentScript.src : "";
  const FACES = [
    ["Reenie Beanie", "ReenieBeanie.ttf"],
    ["Cedarville Cursive", "Cedarville-Cursive.ttf"],
    ["Nothing You Could Do", "NothingYouCouldDo.ttf"]
  ];
  const UP = -Math.PI / 2,
    DOWN = Math.PI / 2;
  const SECTIONS = [
    { k: "come", n: "I", name: "Those who come to you", tab: "Come to you", c: "#3b4a3c" },
    { k: "live", n: "II", name: "Those who live there", tab: "Live there", c: "#4a3a2e" },
    { k: "alone", n: "III", name: "Those who come for one", tab: "Come for one", c: "#3a3446" }
  ];
  /* The cast, in the book's order. `no` is the cast's number (characters.html), printed as the plate's; `mob` the key in
     MOBS that switches one off, where it differs. Then the book's own words, Claude's drafts for Ric to rewrite (Ric,
     2026-12-09: "backstorry for the ones we know ... while keeping some unknown", "dont make it seem lika game"; then,
     asked what read as AI-made, "do them": uneven, messier, real dates only):
       `at`     where it is met, printed under the name;
       `acc`    the printed account, any length or none. Every date in it is real (the bones from 1786, La Voisin burned
                in 1680, Guibourg her priest, the Resistance's telephone shelter under Denfert-Rochereau in August 1944,
                the Breton night washers); the rest is the book's, and it never invents a date to look like history;
       `notes`  what three earlier owners wrote (`by`): `on` the plate or the entry page, `at` where on it. `by` is
                a, the first owner, in pencil: writes a lot on a few pages, names friends; b, the second, in blue-black
                ink: dates, tallies, cross-references, little else; or c, the third, in red ballpoint: argues with the
                print.
                Uneven on purpose: three pages crowded, most with one note or none, as a used book is;
       `ul`, `ring`, `strike`  words in the account an owner underlined, ringed, or crossed out and corrected;
       `detail` a smaller print of part of the photograph ([x, y, size] in metres from its middle), only on a few;
       `gone`   the photograph taken out, and what was written in its place; `torn` its corner torn off;
       `loose`  a second photograph tucked in by an owner, a plate of its own in PLATES, and what is on its border. */
  const CAST = [
    {
      k: "thing",
      no: 54,
      s: "come",
      name: "The thing",
      at: "Below the first floor, wherever it likes",
      acc: "It is on none of the quarry's maps, and it was there before any of them. It follows a long way before it comes close; when you stop, it stops. A strong light turns it. It remembers who held the light, and comes back for them first, usually on the side the light is not.",
      ul: [["remembers", "a"]],
      ring: [["strong light", "c"]],
      notes: [
        { by: "a", on: "plate", at: "foot", t: "behind me from the shaft on. didn't see it till the 3rd floor" },
        { by: "b", on: "plate", at: "side", t: "14.ii.97 · 2.x.98 · 9.x.98" },
        { by: "c", on: "entry", at: "after", t: "a torch. a candle does nothing", arrow: 1 },
        { by: "a", on: "entry", at: "top", t: "Marc saw it twice" }
      ],
      loose: { k: "thing2", t: "x.98" }
    },
    {
      k: "buried",
      no: 50,
      s: "come",
      name: "The buried man",
      at: "Old stone walls, second and third floors",
      acc: "When the cemetery of the Innocents was emptied, the carters were paid by the load, and not everything they brought down was bones yet. He comes out of the wall beside you, slowly. Get far enough away and he goes back in.",
      notes: [{ by: "a", on: "entry", at: "after", t: "don't stop to look at the wall" }]
    },
    {
      k: "swallower",
      no: 51,
      s: "come",
      name: "The swallower",
      at: "Soft ground, second and third floors",
      acc: "A round patch of floor, swept clean. Go round it.",
      notes: [{ by: "a", on: "plate", at: "foot", t: "Marc's lamp was on the edge. just the lamp" }]
    },
    {
      k: "wax",
      no: 52,
      s: "come",
      name: "The wax man",
      at: "Below the first floor, never where it is wet",
      acc: "He moves only while nobody is looking at him, and the drops he leaves behind are still warm. Keep a light on him and he runs.",
      strike: ["runs", "melts", "c"],
      detail: [0, -0.22, 0.3]
    },
    {
      k: "cataphile",
      no: 1,
      s: "live",
      name: "Cataphiles",
      at: "Wherever people walk",
      acc: "People who come down for the quiet, students and engineers mostly, and some who have been down too long. They know the ways better than any map and will usually point you up if you ask. Not always.",
      notes: [{ by: "b", on: "entry", at: "after", t: "Pépé, 2nd floor, by the well. Ask for him by name." }]
    },
    {
      k: "walldead",
      mob: "walls",
      no: 15,
      s: "live",
      name: "Skeletons",
      at: "The bone rooms",
      acc: "One hits hard and then stops to gather itself. That is when to hit it back, or walk away. It can't keep up with anybody who runs."
    },
    {
      k: "seven",
      no: 45,
      s: "live",
      name: "The Seven",
      at: "Narrow ways, third and fourth floors",
      acc: "Leave it where it lies.",
      notes: [
        { by: "a", on: "entry", at: "after", t: "I counted seven legs and then I ran" },
        { by: "b", on: "plate", at: "side", t: "IIII II" }
      ]
    },
    {
      k: "reader",
      no: 13,
      s: "live",
      name: "The man reading",
      at: "The cellars of the second floor",
      acc: "An old man in a blue gown, reading, in a different cellar each time. He does not want company. Something comes for him in the end, and after him for whoever was in the room."
    },
    {
      k: "voisin",
      no: 11,
      s: "live",
      name: "La Voisin",
      at: "The old workings, second floor",
      acc: "Catherine Monvoisin, burned on the Place de Grève in 1680 for selling poisons to the court. She offers two bottles that look the same.",
      notes: [{ by: "a", on: "entry", at: "after", t: "left one? I think left" }],
      detail: [0, 0.36, 0.58]
    },
    {
      k: "lady",
      no: 20,
      s: "live",
      name: "The White Lady",
      at: "The old workings, second floor",
      acc: "She sings to nobody in the narrow ways of the old workings. She wants to dance, and she leads. Keep up with her and she gives you something.",
      torn: 1
    },
    {
      k: "acolyte",
      no: 14,
      s: "live",
      name: "The acolyte",
      at: "Both parts of the second floor",
      acc: "Blind men in brown habits who keep the candles in the niches. When they hear you they scream."
    },
    {
      k: "ankou",
      no: 22,
      s: "live",
      name: "The Ankou",
      at: "The wide galleries, second floor",
      acc: "In Brittany, Death's servant gathers the dead in a cart. Leave the cart alone."
    },
    {
      k: "washer",
      no: 21,
      s: "live",
      name: "The washerwoman",
      at: "The flooded part of the third floor",
      acc: "In Brittany the night washers wash shrouds in the rivers and ask whoever passes to help wring them out. One of them followed the water down. She waits under still water.",
      ul: [["still water", "a"]],
      detail: [0, 0.08, 0.26],
      notes: [
        {
          by: "a",
          on: "entry",
          at: "after",
          t: "she had Léa by the ankle under rue St-Jacques. Léa kicked and kicked and she let go"
        },
        { by: "a", on: "plate", at: "foot", t: "Léa's boot is still down there" },
        { by: "c", on: "plate", at: "side", t: "KICK" },
        { by: "b", on: "entry", at: "top", t: "27.vi.98" }
      ]
    },
    {
      k: "hooded",
      no: 8,
      s: "live",
      name: "The hooded men",
      at: "The bunkers, third floor",
      notes: [{ by: "b", on: "entry", at: "after", t: "6 of them, 4 rifles. 11.xi.97" }]
    },
    {
      k: "operator",
      no: 48,
      s: "live",
      name: "The operator",
      at: "The bunkers, third floor",
      acc: "In August 1944 the Resistance ran the rising of Paris from a shelter under Denfert-Rochereau, by telephone. One of the operators is still there. If a telephone rings, let it ring; he comes down the line to whoever answers.",
      ring: [["let it ring", "c"]],
      detail: [0, 0.06, 0.34],
      notes: [
        { by: "a", on: "entry", at: "after", t: "cut the wire? Marc says a knife works" },
        { by: "c", on: "plate", at: "side", t: "he doesn't run. he WALKS" }
      ]
    },
    {
      k: "priest",
      no: 10,
      s: "live",
      name: "The priest",
      at: "A chapel on the fourth floor, and the bunkers",
      acc: "The abbé Guibourg said black masses for La Voisin's clients, and of all of them he was never burned. He says them still, with his back to the door.",
      notes: [{ by: "b", on: "entry", at: "after", t: "cf. La Voisin" }]
    },
    {
      k: "choir",
      no: 16,
      s: "live",
      name: "The Choir",
      at: "A hall with a door, fourth floor",
      notes: [
        { by: "c", on: "entry", at: "after", t: "DO NOT GO IN" },
        { by: "a", on: "plate", at: "foot", t: "they all looked up at once" }
      ]
    },
    {
      k: "wisp",
      no: 27,
      s: "alone",
      name: "The wisp",
      at: "Second and third floors",
      acc: "A light far down the tunnel, like a friend's lamp. However fast you go, it stays as far away.",
      notes: [{ by: "a", on: "entry", at: "after", t: "wasn't Tom. Tom was behind me" }]
    },
    {
      k: "red",
      no: 37,
      s: "alone",
      name: "The red ones",
      at: "Third floor",
      acc: "Small, red, quick, and never only one. You hear them laughing a long way off. They get into your bag and take things. Sometimes they leave something.",
      notes: [{ by: "a", on: "entry", at: "after", t: "a milk tooth??" }]
    },
    { k: "hums", no: 53, s: "alone", name: "The one who hums", at: "Every floor below the first" },
    {
      k: "mare",
      no: 47,
      s: "alone",
      name: "The Mare",
      notes: [
        { by: "a", on: "plate", at: "frame", t: "something at the edge of the light" },
        { by: "c", on: "entry", at: "after", t: "only in the dark?" }
      ]
    },
    {
      k: "borrowed",
      no: 34,
      s: "alone",
      name: "The Borrowed",
      notes: [
        { by: "b", on: "plate", at: "frame", t: "I had a photograph here." },
        { by: "a", on: "entry", at: "after", t: "he looks like", strike: 1 }
      ]
    }
  ];
  const ROMAN = n => {
    let s = "";
    for (const [v, r] of [
      [50, "L"],
      [40, "XL"],
      [10, "X"],
      [9, "IX"],
      [5, "V"],
      [4, "IV"],
      [1, "I"]
    ])
      while (n >= v) {
        s += r;
        n -= v;
      }
    return s;
  };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const N = 5; // the strips a turning leaf is made of, as the notebook's

  /* ---- the photographs ---- */
  const M = 0.029,
    PW = 46,
    PH = 58,
    UPS = 8; // the plate: 46 by 58 of the game's pixels (1.3 by 1.7 m), printed eight to one
  const hq = (a, b, s = 0) => {
    let h = (a * 374761393 + b * 668265263 + s * 2246822519) | 0;
    h = Math.imul(h ^ (h >>> 13), 1274126177);
    return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
  };
  /* The ground each lives on, a pixel at a time, as it would lie under a flash: the quarry's stone, grit, the bone
     rooms' scattered bones, the bunkers' concrete, still water. */
  const FLOORS = {
    stone: (i, j, s) => {
      const n = hq(i, j, s),
        m = hq(i >> 2, j >> 2, s + 1);
      const b = 104 + m * 16 - (n < 0.06 ? 22 : 0) + (n > 0.97 ? 16 : 0);
      return [b + 8, b - 2, b - 18];
    },
    grit: (i, j, s) => {
      const n = hq(i, j, s),
        m = hq(i >> 1, j >> 1, s + 3);
      const b = 100 + m * 18 - (n < 0.2 ? 30 : n < 0.32 ? 14 : 0) + (n > 0.93 ? 22 : 0);
      return [b + 8, b - 2, b - 18];
    },
    bones: (i, j, s) => FLOORS.stone(i, j, s),
    concrete: (i, j, s) => {
      const n = hq(i, j, s),
        m = hq(i >> 3, j >> 3, s + 5);
      const crack = Math.abs(((i * 0.7 + j * 0.25 + m * 6) % 23) - 11.5) < 0.5 && hq(i >> 2, j >> 2, s + 9) < 0.7;
      const b = 108 + m * 10 - (n < 0.05 ? 16 : 0) - (crack ? 40 : 0);
      return [b, b, b - 4];
    },
    water: (i, j, s) => {
      const r = Math.sin(i * 0.5 + Math.sin(j * 0.21) * 2) * Math.sin(j * 0.37 + i * 0.1);
      const b = 30 + r * 6 + hq(i, j, s) * 4;
      return [b * 0.7, b * 1.18 + 6, b * 1.2 + 8];
    },
    dark: (i, j, s) => FLOORS.stone(i, j, s)
  };
  /* What each photograph shows. `g.put(canvas, x, y)` lays a figure at x, y metres from the middle; `g.floor`, `g.disc`
     and `g.light` the rest. Facing UP is away from the camera's foot. */
  const PLATES = {
    thing: g => {
      g.floor("stone");
      g.put(g.P.thing({ dir: DOWN + 0.3, gait: 0.4, speed: 1.6 }, 1, 2.31), 0.02, -0.05);
    },
    thing2: g => {
      g.floor("grit");
      g.put(g.P.thing({ dir: UP - 0.9, gait: 1.1, speed: 2.4 }, 1, 4.7), -0.12, 0.16);
    },
    buried: g => {
      g.floor("stone");
      g.wall(0.5);
      g.disc(0.05, -0.52, 0.22, () => [10, 9, 8]);
      g.put(g.P.buried({ dir: DOWN, phase: "out" }, 1, 1.2), 0.03, -0.12);
    },
    swallower: g => {
      g.floor("grit");
      const r = 0.46;
      g.disc(-0.02, 0.05, r, (u, v, k) =>
        k > 0.9 ? [58, 50, 40] : hq((u / M) | 0, (v / M) | 0, 7) < 0.05 ? [104, 94, 78] : [118, 108, 90]
      );
    },
    wax: g => {
      g.floor("stone");
      for (const [x, y] of [
        [0.02, 0.26],
        [-0.05, 0.45],
        [0.03, 0.64],
        [-0.02, 0.82]
      ])
        g.disc(x, y, 0.03 + hq((x * 99) | 0, 1) * 0.02, () => [206, 166, 96]);
      g.put(g.P.waxman({ dir: UP, lit: 0 }, 1, 1), 0, -0.14);
    },
    cataphile: g => {
      g.floor("stone");
      g.put(g.P.other({ dir: UP + 0.25, phase: "walk", coat: 0, gait: 1.3, x: 0, y: 0 }, g.R, 1, 1, "new"), 0.05, 0.05);
    },
    walldead: g => {
      g.floor("bones");
      g.scatter();
      g.put(g.P.bonewalker({ dir: DOWN - 0.2, phase: "walk", since: 9, gait: 0.6, s: 1 }, 1, 1.7), 0, -0.05);
    },
    seven: g => {
      g.floor("stone");
      g.tunnel(0.46);
      g.put(g.P.seven({ dir: UP, phase: "sleep", side: 0.46 }, 1, 3.1), 0.02, 0.1);
    },
    reader: g => {
      g.floor("stone");
      g.put(g.P.reader({ dir: UP, phase: "reading" }, 1, 3.9), 0, 0);
    },
    voisin: g => {
      g.floor("stone");
      g.put(g.P.voisin({ dir: DOWN, phase: "wait" }, 1, 1), 0, -0.12);
    },
    lady: g => {
      g.floor("stone");
      g.put(g.P.lady({ dir: DOWN }, 1, 2.2), 0, -0.05);
    },
    acolyte: g => {
      g.floor("stone");
      g.put(g.P.acolyte({ dir: UP, phase: "walk", gait: 0.4 }, 1, 1), 0, 0);
    },
    ankou: g => {
      g.floor("stone");
      g.put(g.P.ankou({ dir: DOWN, phase: "turned" }, 1, 1), 0, 0);
    },
    washer: g => {
      g.floor("water");
      g.put(g.P.washer({ dir: DOWN, phase: "watch" }, 1, 1.4), 0, 0);
    },
    hooded: g => {
      g.floor("concrete");
      g.put(g.P.hooded({ dir: UP - 0.12, phase: "walk", gait: 0.35 }, 1, 1), -0.26, 0.2);
      g.put(g.P.hooded({ dir: UP + 0.08, phase: "walk", gait: 0.9 }, 1, 1.4), 0.24, -0.22);
    },
    operator: g => {
      g.floor("concrete");
      g.put(g.P.operator({ dir: DOWN, phase: "hunt", gait: 0.5 }, 1, 1.3), 0, -0.08);
    },
    priest: g => {
      g.floor("stone");
      g.put(g.P.priest({ dir: UP }, 1, 1.1), 0, 0);
    },
    choir: g => {
      g.floor("stone");
      for (let n = 0; n < 6; n++) {
        const a = (n / 6) * 6.283 + 0.3;
        g.put(
          g.P.singer({ dir: a + Math.PI, seed: n * 1.7, eyes: 1 }, 1, 1 + n * 0.37),
          Math.cos(a) * 0.4,
          Math.sin(a) * 0.5
        );
      }
    },
    wisp: g => {
      g.floor("dark");
      g.tunnel(0.5);
      g.light(0.03, -0.7, 0.4, [255, 236, 196], 1.25);
      g.dim(0.1);
    },
    red: g => {
      g.floor("stone");
      g.put(g.P.redone({ dir: UP + 0.4, phase: "pack", gait: 0.2 }, 1, 1.6), 0, 0.05);
    }
  };
  /* A plate's pixels: the floor, the figures, then the flash (bright at the middle, falling to the dark at the edges)
     and the print's own tone. Made once per page and kept. */
  const made = new Map();
  /* the rules' numbers a walking figure needs (core.js RULES); the game passes its own */
  const WALKING = { walk: 1.39, hurry: 2.7, step: 0.72, squeeze: 0.34, fists: { reach: 0.6 }, arms: {} };
  function photo(k, Person, doc, rules) {
    if (made.has(k)) return made.get(k);
    const f = PLATES[k];
    if (!f || !Person) return null;
    const P = Person.Painter(),
      buf = new Float32Array(PW * PH * 3),
      seed = 17 + k.length * 31 + k.charCodeAt(0);
    let fl = "stone",
      dimAll = 1;
    const lights = [];
    const set = (i, j, c) => {
      if (i < 0 || j < 0 || i >= PW || j >= PH) return;
      const o = (j * PW + i) * 3;
      buf[o] = c[0];
      buf[o + 1] = c[1];
      buf[o + 2] = c[2];
    };
    const px = (x, y) => [Math.round(x / M + PW / 2), Math.round(y / M + PH / 2)];
    const g = {
      P,
      R: rules || WALKING,
      floor(kind) {
        fl = kind;
        const F = FLOORS[kind];
        for (let j = 0; j < PH; j++) for (let i = 0; i < PW; i++) set(i, j, F(i, j, seed));
      },
      disc(x, y, r, col) {
        const [cx, cy] = px(x, y),
          R = r / M;
        for (let j = Math.floor(cy - R); j <= cy + R; j++)
          for (let i = Math.floor(cx - R); i <= cx + R; i++) {
            const u = (i - cx) * M,
              v = (j - cy) * M,
              k = Math.hypot(u, v) / r;
            if (k <= 1) set(i, j, col(u, v, k));
          }
      },
      /* a stone wall across the top, `d` m deep from the plate's top edge into the middle */
      wall(d) {
        const J = Math.round(PH / 2 - d / M);
        for (let j = 0; j < J; j++)
          for (let i = 0; i < PW; i++) {
            const row = (j / 5) | 0,
              off = row % 2 ? 4 : 0,
              joint = j % 5 === 4 || (i + off) % 9 === 8,
              n = hq(i, j, seed + 2) * 12;
            set(i, j, joint ? [38, 34, 28] : [92 + n, 84 + n, 68 + n]);
          }
        for (let i = 0; i < PW; i++) set(i, J, [30, 27, 22]);
      },
      /* rock either side of a way `w` m wide */
      tunnel(w) {
        const W = w / 2 / M;
        for (let j = 0; j < PH; j++) {
          const e = Math.sin(j * 0.31) * 1.4 + Math.sin(j * 0.11 + 2) * 2;
          for (let i = 0; i < PW; i++) {
            const d = Math.abs(i - PW / 2 + 0.5) - W - e * (i < PW / 2 ? 1 : -1) * 0.6;
            if (d > 0) {
              const n = hq(i, j, seed + 4) * 14;
              set(i, j, d < 1.2 ? [34, 30, 25] : [70 + n, 63 + n, 50 + n]);
            }
          }
        }
      },
      /* the bone rooms: bones and the odd skull on the floor */
      scatter() {
        for (let n = 0; n < 14; n++) {
          const x = (hq(n, 1, seed) - 0.5) * 1.3,
            y = (hq(n, 2, seed) - 0.5) * 1.65,
            a = hq(n, 3, seed) * 3.14,
            l = 0.08 + hq(n, 4, seed) * 0.1,
            [cx, cy] = px(x, y);
          if (Math.hypot(x, y) < 0.4) continue;
          if (n % 6 === 0) {
            for (let j = -2; j <= 2; j++)
              for (let i = -2; i <= 2; i++)
                if (i * i + j * j <= 5) set(cx + i, cy + j, i === 0 && j === 0 ? [30, 26, 20] : [196, 184, 152]);
            set(cx - 1, cy - 1, [26, 22, 18]);
            set(cx + 1, cy - 1, [26, 22, 18]);
            continue;
          }
          for (let s = -l; s <= l; s += M * 0.6)
            set(Math.round(cx + (Math.cos(a) * s) / M), Math.round(cy + (Math.sin(a) * s) / M), [188, 176, 146]);
        }
      },
      put(c, x, y) {
        if (!c) return;
        const d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data,
          [cx, cy] = px(x, y),
          i0 = cx - (c.width >> 1),
          j0 = cy - (c.height >> 1);
        for (let j = 0; j < c.height; j++)
          for (let i = 0; i < c.width; i++) {
            const o = (j * c.width + i) * 4;
            if (d[o + 3] < 128) continue;
            set(i0 + i, j0 + j, [d[o], d[o + 1], d[o + 2]]);
          }
      },
      light(x, y, r, c, k) {
        lights.push({ p: px(x, y), r: r / M, c, k });
      },
      dim(v) {
        dimAll = v;
      }
    };
    try {
      f(g);
    } catch (e) {
      if (root.console) console.warn("guide plate", k, e);
      return null;
    }
    /* half a metre in chalk across the floor under it, with a tick at each end, as whoever took it drew it for scale
       (not on water, nor where the picture is only a light far off) */
    if (fl !== "water" && fl !== "dark" && hq(seed, 3) > 0.3) {
      const L = Math.round(0.5 / M),
        i0 = Math.round(3 + hq(seed, 4) * (PW - L - 6)),
        j0 = PH - 5 - Math.round(hq(seed, 6) * 4);
      for (let i = 0; i <= L; i++)
        if (hq(i, j0, seed + 8) > 0.14) set(i0 + i, j0 + (hq(i, 2, seed) < 0.2 ? 1 : 0), [226, 220, 202]);
      for (const e of [i0, i0 + L])
        for (let d = -2; d <= 1; d++) if (hq(e, d, seed + 9) > 0.1) set(e, j0 + d, [222, 216, 198]);
    }
    /* the flash: from just above the camera's head, a little off the middle, as a hand holds it */
    const cx = PW * 0.47,
      cy = PH * 0.44,
      R = Math.hypot(PW, PH) * 0.52,
      out = doc.createElement("canvas"),
      B = Math.round(PW * UPS * 0.055);
    out.width = PW * UPS + B * 2;
    out.height = PH * UPS + B * 2 + Math.round(B * 0.9);
    const x = out.getContext("2d"),
      im = x.createImageData(out.width, out.height),
      d = im.data;
    const lit = new Float32Array(PW * PH * 3);
    for (let j = 0; j < PH; j++)
      for (let i = 0; i < PW; i++) {
        const q = Math.hypot(i - cx, (j - cy) * 0.92) / R,
          fall = Math.max(0, 1 - q * q * 1.25),
          k = (0.05 + 0.95 * fall * fall) * dimAll,
          o = (j * PW + i) * 3;
        let r = buf[o] * k,
          gg = buf[o + 1] * k,
          b = buf[o + 2] * k;
        for (const L of lights) {
          const e = Math.hypot(i - L.p[0], j - L.p[1]) / L.r,
            a = e < 0.22 ? 1 : Math.max(0, 1 - e) * Math.max(0, 1 - e) * 0.8;
          if (e < 0.22) {
            r = L.c[0];
            gg = L.c[1];
            b = L.c[2];
          } else {
            r += buf[o] * a * L.k * 0.9 + L.c[0] * a * 0.25;
            gg += buf[o + 1] * a * L.k * 0.9 + L.c[1] * a * 0.22;
            b += buf[o + 2] * a * L.k * 0.9 + L.c[2] * a * 0.18;
          }
        }
        /* the print: a little warm, a little faded, the blacks never quite black */
        const lum = r * 0.3 + gg * 0.59 + b * 0.11;
        r = r * 0.82 + lum * 0.18 + 10;
        gg = gg * 0.82 + lum * 0.18 + 7;
        b = b * 0.8 + lum * 0.2 + 2;
        lit[o] = r;
        lit[o + 1] = gg;
        lit[o + 2] = b;
      }
    let s = seed * 9973;
    const rnd = () => {
      s = (s * 1103515245 + 12345) & 0x7fffffff;
      return s / 0x7fffffff;
    };
    for (let Y = 0; Y < out.height; Y++)
      for (let X = 0; X < out.width; X++) {
        const o = (Y * out.width + X) * 4,
          i = Math.floor((X - B) / UPS),
          j = Math.floor((Y - B) / UPS);
        let r, gg, b;
        if (i < 0 || j < 0 || i >= PW || j >= PH) {
          // the print's white border, yellowed toward its edge
          const e = Math.min(X, Y, out.width - 1 - X, out.height - 1 - Y) / B,
            y = Math.max(0, 1 - e) * 22;
          r = 236 - y * 0.3;
          gg = 229 - y * 0.7;
          b = 210 - y * 1.6;
          const n = (rnd() - 0.5) * 6;
          r += n;
          gg += n;
          b += n;
        } else {
          const p = (j * PW + i) * 3,
            e = Math.min(X - B, Y - B, B + PW * UPS - 1 - X, B + PH * UPS - 1 - Y),
            edge = e < 2 ? 0.55 : 1,
            n = (rnd() - 0.5) * 14;
          r = lit[p] * edge + n;
          gg = lit[p + 1] * edge + n;
          b = lit[p + 2] * edge + n * 0.9;
        }
        d[o] = r;
        d[o + 1] = gg;
        d[o + 2] = b;
        d[o + 3] = 255;
      }
    x.putImageData(im, 0, 0);
    /* silvering: the old print's sheen creeping in from the corners of the picture */
    const sv = x.createRadialGradient(
      out.width / 2,
      B + (PH * UPS) / 2,
      PH * UPS * 0.42,
      out.width / 2,
      B + (PH * UPS) / 2,
      PH * UPS * 0.78
    );
    sv.addColorStop(0, "rgba(160,170,180,0)");
    sv.addColorStop(1, "rgba(150,160,172,.16)");
    x.save();
    x.beginPath();
    x.rect(B, B, PW * UPS, PH * UPS);
    x.clip();
    x.fillStyle = sv;
    x.fillRect(0, 0, out.width, out.height);
    x.restore();
    made.set(k, out);
    return out;
  }

  /* A second, smaller print of part of a photograph: [x, y, size] in metres from its middle, enlarged from the same
     negative, as a guide shows a detail beside its plate. */
  function detail(pic, [x, y, r], no, doc) {
    const B = Math.round(PW * UPS * 0.055),
      cx = B + (x / M + PW / 2) * UPS,
      cy = B + (y / M + PH / 2) * UPS,
      h = ((r / M) * UPS) / 2;
    const S = 240,
      b = 14,
      c = doc.createElement("canvas");
    c.width = c.height = S + b * 2;
    const g = c.getContext("2d");
    g.fillStyle = "rgb(234,227,207)";
    g.fillRect(0, 0, c.width, c.height);
    g.imageSmoothingEnabled = false;
    g.drawImage(pic, Math.max(B, cx - h), Math.max(B, cy - h), h * 2, h * 2, b, b, S, S);
    g.strokeStyle = "rgba(60,45,30,.35)";
    g.strokeRect(b - 0.5, b - 0.5, S + 1, S + 1);
    return c;
  }

  /* Marks drawn by hand, never typed: an underline gone over twice, a ring that does not quite close, an arrow. */
  function rough(kind, s) {
    const j = (n, a) => ((hq(s, n, 3) - 0.5) * a).toFixed(1);
    const svg = (vb, d, cls) =>
      `<svg class="cg-rough ${kind}" viewBox="${vb}" preserveAspectRatio="none" aria-hidden="true"><path d="${d}" vector-effect="non-scaling-stroke"/></svg>`;
    if (kind === "ul")
      return svg(
        "0 0 100 10",
        `M${j(1, 4)} ${5 + +j(2, 3)} Q50 ${5 + +j(3, 6)} ${100 + +j(4, 4)} ${5 + +j(5, 3)}` +
          (hq(s, 9) > 0.4
            ? ` M${8 + +j(6, 6)} ${8 + +j(7, 2)} Q55 ${7 + +j(8, 4)} ${94 + +j(9, 5)} ${7 + +j(10, 2)}`
            : "")
      );
    if (kind === "ring") {
      const a0 = hq(s, 11) * 6.28,
        pts = [];
      for (let n = 0; n <= 26; n++) {
        const t = a0 + (n / 24) * 6.6,
          k = 1 + 0.06 * Math.sin(3 * t + s) + n * 0.004;
        pts.push(`${(50 + 49 * k * Math.cos(t)).toFixed(1)} ${(50 + 47 * k * Math.sin(t)).toFixed(1)}`);
      }
      return svg("0 0 100 100", "M" + pts.join(" L"));
    }
    return svg(
      "0 0 40 24",
      `M2 ${20 + +j(12, 3)} Q${14 + +j(13, 6)} 4 36 ${6 + +j(14, 3)} M36 ${6 + +j(14, 3)} l-7 -2 M36 ${6 + +j(14, 3)} l-4 6`
    );
  }
  /* a photograph's top right corner torn off, the edge ragged */
  function tear(s) {
    const p = ["0 0", "62% 0"];
    for (let n = 1; n < 9; n++)
      p.push(
        `${(62 + n * 4.75 + (hq(s, n) - 0.5) * 3).toFixed(1)}% ${(n * 3 + (hq(s, n + 20) - 0.5) * 3.5).toFixed(1)}%`
      );
    p.push("100% 30%", "100% 100%", "0 100%");
    return p.join(",");
  }
  /* where thumbs have worn the gilt off the cover: specks everywhere, worse low on the right where it is held */
  function wear(doc) {
    if (wear.url) return wear.url;
    const c = doc.createElement("canvas");
    c.width = 220;
    c.height = 300;
    const g = c.getContext("2d"),
      d = g.createImageData(220, 300);
    for (let y = 0; y < 300; y++)
      for (let x = 0; x < 220; x++) {
        const thumb = Math.max(0, 1 - Math.hypot(x - 190, y - 250) / 120),
          m = hq(x >> 3, y >> 3, 51),
          n = hq(x, y, 52),
          gone = n < 0.16 + thumb * 0.9 * m + (m > 0.72 ? 0.45 : 0) + (y < 40 ? 0.12 : 0);
        const o = (y * 220 + x) * 4;
        d.data[o] = d.data[o + 1] = d.data[o + 2] = 0;
        d.data[o + 3] = gone ? 0 : 235 - hq(x, y, 53) * 110 - m * 40;
      }
    g.putImageData(d, 0, 0);
    return (wear.url = c.toDataURL());
  }

  /* The marbled endpaper inside the cover: colours dropped on size and combed, worked out a pixel at a time from warped
     noise, so it is the same paper every time and needs no picture. */
  let marbled = null;
  function marble(doc) {
    if (marbled) return marbled;
    const W = 300,
      H = 424,
      c = doc.createElement("canvas");
    c.width = W;
    c.height = H;
    const x = c.getContext("2d"),
      im = x.createImageData(W, H),
      d = im.data;
    const vn = (X, Y) => {
      const i = Math.floor(X),
        j = Math.floor(Y),
        u = X - i,
        v = Y - j,
        s = t => t * t * (3 - 2 * t),
        a = hq(i, j, 3),
        b = hq(i + 1, j, 3),
        cc = hq(i, j + 1, 3),
        e = hq(i + 1, j + 1, 3);
      return a + (b - a) * s(u) + (cc - a) * s(v) + (a - b - cc + e) * s(u) * s(v);
    };
    const fbm = (X, Y) => vn(X, Y) * 0.55 + vn(X * 2.1, Y * 2.1) * 0.28 + vn(X * 4.3, Y * 4.3) * 0.17;
    /* a stone marble: cream, ochre, slate and an old red, each stone edged in a dark vein, as the endpapers of old
       French books were */
    const PAL = [
      [204, 188, 150],
      [158, 128, 86],
      [102, 112, 118],
      [128, 66, 50],
      [186, 168, 128],
      [86, 92, 88],
      [170, 142, 98]
    ];
    for (let j = 0; j < H; j++)
      for (let i = 0; i < W; i++) {
        const u = i / 40,
          v = j / 46,
          w1 = fbm(u + 3.1, v),
          w2 = fbm(u, v + 7.7);
        const t = fbm(u + w1 * 1.6, v + w2 * 1.6) * 5.2 + v * 0.35,
          k = Math.floor(t),
          fr = t - k,
          a = PAL[((k % PAL.length) + PAL.length) % PAL.length];
        const o = (j * W + i) * 4,
          edge = Math.min(fr, 1 - fr),
          vein = edge < 0.045 ? 1 : edge < 0.09 ? 0.5 : 0,
          sp = hq(i, j, 11) < 0.025 ? 0.8 : 1,
          sh = (0.9 + 0.1 * Math.sin(fr * 3.14)) * sp;
        for (let n = 0; n < 3; n++) d[o + n] = a[n] * sh * (1 - vein) + [46, 36, 30][n] * vein;
        d[o + 3] = 255;
      }
    x.putImageData(im, 0, 0);
    return (marbled = c.toDataURL());
  }

  /* Who has a page: a line in GUIDE and not switched off. `off: true` is the switch; the buried man's `off` is a
     distance (2.5 m), which once left him out of the book. */
  const listed = (G, MOBS) => CAST.filter(c => c.k in G && ((MOBS || {})[c.mob || c.k] || {}).off !== true);

  /* ---- the book ---- */
  function Guide(host, o) {
    const doc = root.document,
      Aged = root.CatacombsAged,
      Person = root.CatacombsPerson,
      G = o.guide || {},
      MOBS = o.mobs || {};
    if (Aged && !Aged.KINDS.guide)
      Aged.KINDS.guide = {
        ...Aged.KINDS.book,
        base: [236, 230, 212],
        brown: [170, 146, 108],
        age: 0.35,
        fox: 0.4,
        wear: 0.35
      };
    style(doc);
    const cast = listed(G, MOBS);
    const live = SECTIONS.filter(S => cast.some(c => c.s === S.k));
    /* the pages: the endpaper and the title, the contents across a spread, then each of the cast across a spread,
       plate on the left and entry on the right, and the endpaper at the back */
    const P = [{ t: "end" }, { t: "title" }, { t: "contents", side: 0 }, { t: "contents", side: 1 }];
    for (const c of cast) P.push({ t: "plate", c }, { t: "entry", c });
    P.push({ t: "blank" }, { t: "end" });
    const first = {};
    P.forEach((p, i) => {
      if (p.c && first[p.c.s] == null) first[p.c.s] = i;
    });
    const pageOf = k => P.findIndex(p => p.t === "plate" && p.c.k === k);

    host.innerHTML =
      `<div class="cg-wrap shut"><div class="cg-book"><i class="cg-edge l" aria-hidden="true"></i><i class="cg-edge r" aria-hidden="true"></i><i class="cg-band" aria-hidden="true"></i><div class="cg-spread"><div class="cg-slot L"></div><div class="cg-slot R"></div></div></div>` +
      `<button class="cg-cover" aria-label="The Cata Guide, closed. Open it"><span class="cg-face front"><span class="cg-gilt" style="--wear:url(${wear(doc)})"><span class="cg-c-the">The</span><span class="cg-c-name">Cata<br>Guide</span>${orn()}<span class="cg-c-foot">Paris</span></span></span><span class="cg-face back"><span class="cg-inside" style="background-image:url(${marble(doc)})"></span></span></button></div>`;
    const $ = s => host.querySelector(s),
      wrap = $(".cg-wrap"),
      book = $(".cg-book"),
      spread = $(".cg-spread"),
      cover = $(".cg-cover"),
      slots = { L: $(".cg-slot.L"), R: $(".cg-slot.R") };
    const mk = (tag, cls) => {
      const e = doc.createElement(tag);
      if (cls) e.className = cls;
      return e;
    };
    let at = 0,
      land = null, // while the cover or a page is turning: puts it down at once
      way = 0, // which way that page is going
      one = false,
      shut = true; // `at`: the left page of the spread showing (on one page, the page); `shut`: only the front of the book shows

    /* ---- a page ---- */
    function page(i) {
      const D = P[i],
        el = mk("div", "cg-page");
      el.dataset.i = i;
      if (!D) {
        el.classList.add("blank");
        return el;
      }
      el.classList.add(D.t);
      const folio = n => `<span class="cg-folio">${n}</span>`;
      if (D.t === "end") {
        el.style.backgroundImage = `url(${marble(doc)})`;
        return el;
      }
      if (D.t === "blank") return el;
      if (D.t === "title") {
        el.innerHTML = `<div class="cg-title"><p class="cg-the">The</p><h2>Cata Guide</h2><i class="cg-rule" aria-hidden="true"></i><p class="cg-sub">of those who are met below Paris,<br>and what to do about them</p>${orn()}<p class="cg-own">This book belongs to</p><p class="cg-was"><s class="cg-hand b">H. Marchal</s> <s class="cg-hand a">Antoine</s></p><input class="cg-name" aria-label="Whose book this is" maxlength="40" spellcheck="false"><p class="cg-print-ln">Third printing, with corrections</p></div><span class="cg-hand a cg-price">40 F</span>`;
        const n = el.querySelector(".cg-name");
        n.value = o.text("owner") || o.owner || "";
        n.oninput = () => o.write("owner", n.value);
        return el;
      }
      if (D.t === "contents") {
        const list =
          D.side === 0 ? live.slice(0, Math.max(1, live.length - 1)) : live.slice(Math.max(1, live.length - 1));
        el.innerHTML = `${D.side === 0 ? '<h3 class="cg-ch">Contents</h3>' : ""}${list
          .map(
            S =>
              `<h4 class="cg-sec"><span>${S.n}</span>${esc(S.name)}</h4><ol class="cg-toc">${cast
                .filter(c => c.s === S.k)
                .map(
                  c =>
                    `<li><button data-go="${c.k}"><span class="nm">${esc(c.name)}</span><i></i><span class="pg">${pageOf(c.k) + 1}</span></button></li>`
                )
                .join("")}</ol>`
          )
          .join(
            ""
          )}${D.side === 1 ? `<p class="cg-pref">Where a page says <i>Unknown</i>, nobody who met it wrote anything down. Write in the margins what you learn.<br><br>Where there is a chalk line in a photograph, it is half a metre.</p>${errata()}` : ""}${folio(i + 1)}`;
        return el;
      }
      const c = D.c,
        S = SECTIONS.find(s => s.k === c.s),
        line = G[c.k];
      if (D.t === "plate") {
        const pic = line == null || c.gone ? null : photo(c.k, Person, doc, o.rules),
          det = pic && c.detail ? detail(pic, c.detail, c.no, doc) : null,
          lo = pic && c.loose ? photo(c.loose.k, Person, doc, o.rules) : null;
        el.innerHTML = `<p class="cg-head">${esc(S.name)}</p><figure class="cg-fig${pic ? "" : " none"}${c.gone ? " taken" : ""}" style="--r:${(hq(c.no, 1) - 0.5) * 4.4}deg;--y:${((hq(c.no, 2) - 0.5) * 8).toFixed(1)}%"><div class="cg-print${c.torn ? " torn" : ""}">${pic || c.gone ? "" : `<span class="cg-gone">${c.k === "hums" ? "Heard, never seen." : ""}</span>`}${c.gone ? hand(c.gone.by, c.gone.t, "frame", c.no) : ""}${notes(c, "plate", "frame")}${det ? `<div class="cg-inset" style="--r2:${(hq(c.no, 5) - 0.3) * 9}deg"><i class="cg-pc tl"></i><i class="cg-pc br"></i></div>` : ""}<i class="cg-pc tl"></i><i class="cg-pc tr"></i><i class="cg-pc bl"></i><i class="cg-pc br"></i></div>${lo ? `<div class="cg-loose">${hand(c.loose.by || "b", c.loose.t, "print", c.no)}</div>` : ""}<figcaption>Pl. ${ROMAN(c.no)}. &nbsp;${esc(c.name)}${pic || c.gone ? ", from above" : ""}.</figcaption>${notes(c, "plate", "foot")}</figure>${notes(c, "plate", "side")}${folio(i + 1)}`;
        const put = (cv, into, label) => {
          const x = mk("canvas");
          x.width = cv.width;
          x.height = cv.height;
          x.getContext("2d").drawImage(cv, 0, 0);
          x.setAttribute("role", "img");
          x.setAttribute("aria-label", label);
          el.querySelector(into).prepend(x);
        };
        if (pic) put(pic, ".cg-print", `A flash photograph of ${c.name.toLowerCase()}, taken from above`);
        if (pic && c.torn) el.querySelector(".cg-print canvas").style.clipPath = `polygon(${tear(c.no)})`;
        if (det) put(det, ".cg-inset", `A closer print of part of the same photograph`);
        if (lo) put(lo, ".cg-loose", `A second, smaller photograph of ${c.name.toLowerCase()}, tucked in by an owner`);
        return el;
      }
      /* the entry: the name and where it is met, its warning in red, the account, what earlier owners wrote, then
         ruled lines for yours */
      const unknown = line == null;
      let acc = c.acc && !unknown ? esc(c.acc) : "";
      const mark = (w, html) => {
        acc = acc.replace(esc(w), html);
      };
      for (const [w, by] of c.ul || [])
        mark(w, `<span class="cg-mk ul ${by}">${esc(w)}${rough("ul", c.no + w.length)}</span>`);
      for (const [w, by] of c.ring || [])
        mark(w, `<span class="cg-mk ring ${by}">${esc(w)}${rough("ring", c.no + w.length)}</span>`);
      if (c.strike) {
        const [w, t, by] = c.strike;
        mark(w, `<s class="cg-x ${by}">${esc(w)}</s><span class="cg-hand ${by} over">${esc(t)}</span>`);
      }
      el.innerHTML =
        `<p class="cg-head r">No. ${c.no}</p>${notes(c, "entry", "top")}<h3 class="cg-name-h">${esc(c.name)}</h3>${c.at && !unknown ? `<p class="cg-at">${esc(c.at)}</p>` : ""}<i class="cg-rule" aria-hidden="true"></i>` +
        (unknown ? `<p class="cg-warn unknown">Unknown.</p>` : `<p class="cg-warn">${esc(line)}</p>`) +
        (acc ? `<p class="cg-acc">${acc}</p>` : "") +
        notes(c, "entry", "after") +
        `<div class="cg-notes"><span class="cg-nl">Notes</span><textarea aria-label="Your notes on ${esc(c.name)}" spellcheck="false" maxlength="4000"></textarea></div>${folio(i + 1)}`;
      const ta = el.querySelector("textarea");
      ta.value = o.text(c.k) || "";
      ta.oninput = () => o.write(c.k, ta.value);
      return el;
    }
    /* what the earlier owners wrote (`by`, in the note on CAST): each its own hand, ink and slant */
    function notes(c, on, at) {
      return (c.notes || [])
        .filter(h => h.on === on && h.at === at)
        .map((h, n) => hand(h.by, h.t, at, c.no * 7 + n, h))
        .join("");
    }
    function hand(by, t, at, s, h = {}) {
      const r = ((hq(s, at.length) - 0.5) * (at === "side" ? 3 : 6) + (at === "side" ? 0 : -1)).toFixed(1),
        dx = ((hq(s, 3) - 0.5) * 16).toFixed(0);
      return `<p class="cg-hand ${by} at-${at}" style="--r:${r}deg;--dx:${dx}%">${h.arrow ? rough("arrow", s) : ""}${h.strike ? `<s class="cg-x ${by}">${esc(t)}</s>` : esc(t)}</p>`;
    }
    /* the errata slip the printer sent with the third printing, pasted in crooked */
    function errata() {
      const w = cast.find(c => c.k === "wax");
      if (!w) return "";
      return `<div class="cg-errata"><b>Errata</b>Page ${pageOf("wax") + 2}, line 3: <i>for</i> runs <i>read</i> melts.<br>The publishers regret the error.</div>`;
    }
    function orn() {
      return `<svg class="cg-orn" viewBox="0 0 120 16" aria-hidden="true"><path d="M2 8h44M74 8h44" stroke="currentColor" stroke-width="1"/><path d="M60 2l6 6-6 6-6-6z" fill="currentColor"/><circle cx="50" cy="8" r="1.6" fill="currentColor"/><circle cx="70" cy="8" r="1.6" fill="currentColor"/></svg>`;
    }
    /* each page its own sheet of the book's paper, dirtier the longer you have been down, as the notebook's */
    function dress(el) {
      if (!Aged || el.classList.contains("end") || (el.classList.contains("blank") && !el.dataset.i)) return;
      Aged.dress(el, "guide", Aged.hash("cg:" + el.dataset.i), o.dirt ? o.dirt() : 0);
    }
    /* Every page is made once and kept (Ric, 2026-12-22: "the pages do not load right there are bugs with the pictures
       and flipping them"): made afresh at both ends of every turn, its paper and photograph blinked out and in again.
       One page or two is a different layout, so changing between them starts again (`show`). */
    let kept = new Map();
    function sheet(i) {
      if (!kept.has(i)) {
        const el = page(i);
        el.classList.add(one || i % 2 === 0 ? "lp" : "rp");
        wire(el);
        kept.set(i, el);
      }
      return kept.get(i);
    }
    function fill(side, i) {
      const s = slots[side],
        none = i < 0 || i >= P.length,
        el = none ? null : sheet(i);
      s.classList.toggle("empty", none);
      if (s.firstChild !== el || s.childNodes.length > 1) s.replaceChildren(...(el ? [el] : []));
      if (el) ready(el);
    }
    /* its paper, and its words made to fit it: only once it is on the screen, since both need its size */
    let size = ""; // the page's size and the paper's dirt, asked for by `show`: asking on every turn cost 30 ms
    function ready(el) {
      if (size && el.dataset.for === size) return;
      el.dataset.for = size;
      dress(el);
      el.classList.remove("tight", "tighter", "over");
      const over = el.scrollHeight - el.clientHeight;
      if (el.classList.contains("contents")) {
        el.classList.toggle("tight", over > 1);
        if (over > 1) el.classList.toggle("tighter", el.scrollHeight > el.clientHeight + 1); // a phone on its side
      } else if (el.classList.contains("entry")) el.classList.toggle("over", over > 24);
    }
    /* the other pages, made while he reads this one, the nearest first and those further on before those behind, so
       quick turns do not wait for them; all let go when the book is put away (each is a sheet of drawn paper) */
    let ahead = 0;
    function prepare(wait = 50) {
      clearTimeout(ahead);
      const far = i => (i > at ? i - at : (at - i) * 2);
      const want = P.map((p, i) => i)
        .filter(i => !kept.has(i))
        .sort((a, b) => far(a) - far(b));
      if (!want.length || !slots.L.offsetWidth) return;
      ahead = setTimeout(() => {
        if (land || !slots.L.offsetWidth) return;
        measured(sheet(want[0]));
        prepare();
      }, wait); // a gap between them, or whatever is moving on the screen stutters
    }
    /* a page laid out out of sight, at the size it will be */
    function measured(el) {
      const hold = mk("div", "cg-slot cg-measure");
      hold.style.width = slots.L.offsetWidth + "px";
      hold.style.height = slots.L.offsetHeight + "px";
      hold.append(el);
      spread.append(hold);
      ready(el);
      hold.remove();
      return el;
    }
    function wire(el) {
      /* the mouse and fingers are read by `press`, on the whole book; a button's own click is the keyboard's and a
         controller's, which come with no `detail` */
      const own = f => e => {
        if (!(e && e.detail)) f();
      };
      for (const b of el.querySelectorAll("[data-go]")) b.onclick = own(() => go(pageOf(b.dataset.go)));
      const i = +el.dataset.i,
        prev = mk("button", "cg-corner prev"),
        next = mk("button", "cg-corner next");
      prev.setAttribute("aria-label", "The page before");
      next.setAttribute("aria-label", "The next page");
      prev.onclick = own(() => turn(-1));
      next.onclick = own(() => turn(1));
      if (one || el.classList.contains("lp")) el.append(prev); // on the first page it closes the book
      if (one ? i < P.length - 1 : el.classList.contains("rp") && i < P.length - 1) el.append(next);
    }
    /* A click anywhere on a page turns that way: the left page back, the right page on (on one page, the half you
       click), but not on what you write in; a name in the contents goes to its page. Read as the press ends, from where
       it is, not from what is under it: a page landing in the middle of a click would take the click with it. A click
       while a page is turning lands it and turns the next, so quick clicks flip quick (Ric, 2026-12-22: "i want to be
       able to click it pretty fast to flip through the pages"). */
    let press = null;
    spread.addEventListener("pointerdown", e => {
      press = e.button ? null : { x: e.clientX, y: e.clientY, id: e.pointerId, going: land ? way : 0 };
    });
    spread.addEventListener("pointercancel", () => (press = null));
    spread.addEventListener("pointerup", e => {
      const p = press;
      press = null;
      if (shut || !p || p.id !== e.pointerId || Math.hypot(e.clientX - p.x, e.clientY - p.y) > 10) return;
      const r = spread.getBoundingClientRect(),
        d = e.clientX < r.left + r.width / 2 ? -1 : 1;
      if (p.going === d) return turn(d); // still flipping the same way: not onto a name that has just come under him
      if (land) land();
      const el = doc.elementFromPoint(e.clientX, e.clientY);
      if (!el || !spread.contains(el)) return;
      const b = el.closest("[data-go]");
      if (b) return go(pageOf(b.dataset.go));
      if (!el.closest("textarea,input,a,.cg-notes")) turn(d);
    });
    function show() {
      const was = one;
      one = host.clientWidth < 640 || o.one === true;
      if (was !== one) kept.clear();
      const w = slots.L.offsetWidth;
      size = w ? `${w}:${slots.L.offsetHeight}:${Aged && o.dirt ? Aged.step(o.dirt()) : 0}` : "";
      lay();
    }
    /* the pages where they go, their size known already */
    function lay() {
      book.classList.toggle("one", one);
      wrap.classList.toggle("one", one);
      if (one) {
        slots.L.classList.add("show");
        fill("L", at);
        slots.R.innerHTML = "";
      } else {
        at -= at % 2;
        fill("L", at);
        fill("R", at + 1);
      }
      edges();
      prepare();
    }
    function edges() {
      const k = at / Math.max(1, P.length - 1);
      book.style.setProperty("--l", (2 + k * 9).toFixed(1) + "px");
      book.style.setProperty("--r", (2 + (1 - k) * 9).toFixed(1) + "px");
    }
    /* ---- the front: opening and closing ---- */
    /* Shut, only the front board shows, alone in the middle. Opening, it swings over on its hinge and lands as the
       inside of the cover, the marbled endpaper, while the book slides across to sit open in the middle; the open
       book underneath is the same book as always, cut to its right half until the board lands. */
    function swing(open) {
      if (land || shut !== open) return;
      if (o.sound) o.sound(open ? "open" : "close");
      if (!open) {
        at = 0;
        show();
      }
      way = 0;
      let late = 0;
      const end = () => {
        clearTimeout(late);
        land = null;
        shut = !open;
        wrap.classList.remove("opening", "closing", "shutting");
        wrap.classList.toggle("shut", shut);
        if (open) {
          prepare(300);
          const f = host.querySelector(".cg-corner.next");
          if (f && f.focus) f.focus({ preventScroll: true });
        } else cover.focus({ preventScroll: true });
      };
      if (reduce()) {
        end();
        return;
      }
      wrap.classList.add(open ? "opening" : "closing");
      if (!open) wrap.classList.add("shut");
      void wrap.offsetWidth;
      if (open) wrap.classList.remove("shut");
      else wrap.classList.add("shutting");
      land = end;
      late = setTimeout(end, 620);
    }
    cover.onclick = () => swing(true);

    /* ---- turning ---- */
    /* a copy of a page for the leaf, with what is drawn on its canvases and typed in its boxes */
    function copy(el) {
      const c = el.cloneNode(true),
        a = el.querySelectorAll("canvas"),
        b = c.querySelectorAll("canvas");
      a.forEach((cv, k) => {
        if (cv.width && cv.height) b[k].getContext("2d").drawImage(cv, 0, 0);
      });
      const ta = el.querySelectorAll("textarea,input"),
        tb = c.querySelectorAll("textarea,input");
      ta.forEach((t, k) => {
        tb[k].value = t.value;
      });
      c.querySelectorAll(".cg-corner").forEach(x => x.remove());
      return c;
    }
    const reduce = () => root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
    function go(i) {
      if (i == null || i < 0 || shut) return;
      if (!one) i -= i % 2;
      const quick = !!land;
      if (land) land();
      if (i === at) return;
      const d = i > at ? 1 : -1;
      leaf(i, d, quick);
    }
    function turn(d) {
      const quick = !!land;
      if (land) land();
      if (shut) {
        if (d > 0) swing(true);
        return;
      }
      const i = at + d * (one ? 1 : 2);
      if (i < 0) {
        swing(false);
        return;
      }
      if (i >= P.length) return;
      leaf(i, d, quick);
    }
    function leaf(i, d, quick) {
      if (o.sound) o.sound("page");
      if (one || reduce()) {
        at = i;
        lay();
        const s = slots.L.firstChild;
        if (s && !reduce()) {
          s.style.setProperty("--from", d > 0 ? "18px" : "-18px");
          s.classList.remove("in");
          void s.offsetWidth;
          s.classList.add("in");
        }
        return;
      }
      const front = copy(slots[d > 0 ? "R" : "L"].firstChild),
        back = copy(measured(sheet(d > 0 ? i : i + 1)));
      /* the page coming in under the leaf shows at once; the other side changes when the leaf lands */
      if (d > 0) fill("R", i + 1);
      else fill("L", i);
      const L = mk("div", "cg-leaf " + (d > 0 ? "fwd" : "back") + (quick ? " flat" : "")),
        cast = mk("div", "cg-cast " + (d > 0 ? "l" : "r") + (d < 0 ? " back" : ""));
      /* flipping quickly, the page turns flat, in one piece: bending it takes five drawings of both its sides */
      const n = quick ? 1 : N;
      let parent = L;
      for (let s = 0; s < n; s++) {
        const seg = mk("div", "cg-seg");
        seg.style.setProperty("--c", s ? 8 + s * 5 : 0);
        seg.style.animationDelay = s * 0.006 + "s";
        const ff = mk("div", "cg-face front"),
          fb = mk("div", "cg-face back");
        const fo = d > 0 ? s : n - 1 - s,
          bo = d > 0 ? n - 1 - s : s;
        const sf = mk("div", "cg-sheet");
        sf.style.setProperty("--o", fo);
        sf.append(s ? copy(front) : front);
        ff.append(sf);
        const sb = mk("div", "cg-sheet");
        sb.style.setProperty("--o", bo);
        sb.append(s ? copy(back) : back);
        fb.append(sb);
        ff.style.setProperty("--s", (0.12 + s * 0.05).toFixed(2));
        fb.style.setProperty("--s", (0.3 - s * 0.04).toFixed(2));
        seg.append(ff, fb);
        parent.append(seg);
        parent = seg;
      }
      spread.append(cast, L);
      way = d;
      let late = 0;
      land = () => {
        clearTimeout(late);
        land = null;
        L.remove();
        cast.remove();
        at = i;
        lay();
      };
      const mine = land;
      const done = () => {
        if (land === mine) land();
      };
      L.firstChild.addEventListener("animationend", e => {
        if (e.target === L.firstChild) done();
      });
      late = setTimeout(done, 600);
    }

    function key(e) {
      if (e.target && /^(TEXTAREA|INPUT)$/.test(e.target.tagName)) return false;
      if (e.key === "ArrowRight" || e.key === "PageDown") {
        turn(1);
        return true;
      }
      if (e.key === "ArrowLeft" || e.key === "PageUp") {
        turn(-1);
        return true;
      }
      return false;
    }
    let lastW = 0;
    const ro = root.ResizeObserver
      ? new ResizeObserver(() => {
          const w = host.clientWidth;
          if (Math.abs(w - lastW) < 2 || land) return;
          lastW = w;
          if (!w) return kept.clear(); // put away
          show();
        })
      : null;
    if (ro) ro.observe(host);
    show();
    return {
      show,
      open: () => swing(true),
      close: () => swing(false),
      /* whose page is open, or what kind of page, for the tutorial (page/tutorial.js) */
      get showing() {
        const p = shut ? null : P.slice(at, at + (one ? 1 : 2)).find(p => p.c);
        return p ? p.c.k : shut ? null : P[at].t;
      },
      get shut() {
        return shut;
      },
      go: k => go(typeof k === "number" ? k : pageOf(k)),
      turn,
      key,
      pages: () => P.map(p => (p.c ? p.c.k : p.t)),
      get busy() {
        return !!land;
      },
      destroy() {
        if (ro) ro.disconnect();
        clearTimeout(ahead);
        host.innerHTML = "";
      }
    };
  }

  /* ---- its look: the notebook's book, bound in cloth instead of leather and printed instead of written in ---- */
  function style(doc) {
    if (doc.getElementById("cg-style")) return;
    const s = doc.createElement("style");
    s.id = "cg-style";
    const font = f => {
      try {
        return new URL("../fonts/" + f, HERE || doc.baseURI).href;
      } catch (e) {
        return "fonts/" + f;
      }
    };
    s.textContent =
      FACES.map(
        ([n, f]) => `@font-face{font-family:"${n}";src:url("${font(f)}") format("truetype");font-display:swap}`
      ).join("\n") +
      `
.cg-wrap{--pad:clamp(12px,1.6vw,18px);position:relative;width:min(1060px,100%,calc((100dvh - var(--gv,200px)) * 1.42));perspective:2600px;transition:transform .55s cubic-bezier(.45,.05,.25,1)}
.cg-wrap.one{width:min(100%,calc((100dvh - var(--gv,200px)) * .72))}
.cg-book{--pad:clamp(12px,1.6vw,18px);position:relative;width:100%;padding:var(--pad);border-radius:6px 10px 10px 6px;
  background:radial-gradient(ellipse at 28% 18%,#2f3a33,#1f2823 55%,#151b18);box-shadow:0 34px 70px #000,0 6px 14px rgba(0,0,0,.7),inset 0 0 0 1px #0b0f0d,inset 0 0 0 3px rgba(150,170,150,.08),inset 0 0 34px rgba(0,0,0,.7)}
/* the cloth: a fine weave, and the corners rubbed pale where it has been carried */
.cg-book::before{content:"";position:absolute;inset:0;border-radius:inherit;pointer-events:none;opacity:.5;mix-blend-mode:overlay;
  background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(0,0,0,.12) 0 1px,transparent 1px 3px),
  radial-gradient(circle at 0 0,rgba(200,190,160,.35),transparent 38px),radial-gradient(circle at 100% 0,rgba(200,190,160,.3),transparent 34px),radial-gradient(circle at 0 100%,rgba(200,190,160,.3),transparent 36px),radial-gradient(circle at 100% 100%,rgba(200,190,160,.35),transparent 40px)}
.cg-book::after{content:"";position:absolute;top:0;bottom:0;left:50%;width:34px;transform:translateX(-50%);pointer-events:none;background:linear-gradient(90deg,rgba(0,0,0,.5),rgba(200,220,200,.05) 45%,rgba(200,220,200,.05) 55%,rgba(0,0,0,.5));z-index:1}
.cg-book.one::after,.cg-book.one .cg-band{display:none}
/* the headband at the top of the spine, and the ribbon hanging from it */
.cg-band{position:absolute;top:calc(var(--pad) - 5px);left:50%;width:22px;height:7px;transform:translateX(-50%);z-index:9;border-radius:3px;background:repeating-linear-gradient(90deg,#7a1f1a 0 2px,#d8c28a 2px 4px);box-shadow:0 1px 2px #000}
.cg-band::after{content:"";position:absolute;left:5px;top:5px;width:9px;height:clamp(60px,9vw,110px);background:linear-gradient(90deg,#5c1512,#7e201b 50%,#5c1512);clip-path:polygon(0 0,100% 0,100% 100%,50% 88%,0 100%);transform:rotate(4deg);transform-origin:top;box-shadow:0 2px 3px rgba(0,0,0,.4)}
.cg-edge{position:absolute;top:calc(var(--pad) + 3px);bottom:calc(var(--pad) + 3px);z-index:1;border-radius:2px;transition:width .4s;background:repeating-linear-gradient(90deg,#ddd2b8 0 1px,#a39477 1px 1.6px,#d2c6aa 1.6px 2.4px);box-shadow:0 1px 3px rgba(0,0,0,.6)}
.cg-edge.l{right:calc(100% - var(--pad));width:var(--l,3px)}.cg-edge.r{left:calc(100% - var(--pad));width:var(--r,3px)}
.cg-book.one .cg-edge{display:none}
.cg-spread{position:relative;display:grid;grid-template-columns:1fr 1fr;aspect-ratio:1.42;perspective:3400px;z-index:2}
.cg-slot{position:relative;min-width:0;min-height:0;container-type:inline-size}
.cg-measure{position:absolute;left:-9999px;top:0;visibility:hidden}
.cg-spread::after{content:"";position:absolute;top:0;bottom:0;left:calc(50% - 34px);width:68px;pointer-events:none;z-index:5;background:linear-gradient(90deg,transparent 0,rgba(60,38,18,.10) 30%,rgba(30,18,8,.42) 48%,rgba(20,12,6,.6) 50%,rgba(30,18,8,.42) 52%,rgba(60,38,18,.10) 70%,transparent 100%)}
.cg-spread::before{content:"";position:absolute;top:2%;bottom:2%;left:calc(50% - .75px);width:1.5px;z-index:6;pointer-events:none;background:repeating-linear-gradient(180deg,rgba(150,108,62,.95) 0 11px,transparent 11px 26px)}
.cg-book.one .cg-spread::after,.cg-book.one .cg-spread::before{display:none}

/* a page: printed, in the book's type; the gutter shadow on the inner side */
.cg-page{position:absolute;inset:0;overflow:hidden;user-select:none;-webkit-user-select:none;isolation:isolate;cursor:pointer;color:#2b2622;font-family:"Jacques Francois",Georgia,serif;padding:7cqi 8cqi 9cqi;display:flex;flex-direction:column;align-items:center}
.cg-page:not(.aged){background:#ebe3cd}.cg-page.end{background-size:cover;background-position:center;filter:saturate(.82) brightness(.9) sepia(.12)}
.cg-page.end::before{content:"";position:absolute;inset:0;box-shadow:inset 0 0 40px rgba(0,0,0,.35)}
.cg-page>canvas.aged-sheet{position:absolute;inset:0;width:100%;height:100%;z-index:-1;pointer-events:none}
.cg-page.lp::after,.cg-page.rp::after{content:"";position:absolute;top:0;bottom:0;width:40%;z-index:-1;pointer-events:none}
.cg-page.lp::after{right:0;background:linear-gradient(90deg,transparent,rgba(70,45,20,.16))}.cg-page.rp::after{left:0;background:linear-gradient(270deg,transparent,rgba(70,45,20,.16))}
.cg-page.end::after{z-index:0}
.cg-page.in{animation:cgin .16s ease-out}@keyframes cgin{from{opacity:0;transform:translateX(var(--from,12px))}}
.cg-folio{position:absolute;bottom:3cqi;font-size:max(11px,2.5cqi);color:#6b5c4b;letter-spacing:.06em}
.lp .cg-folio{left:6cqi}.rp .cg-folio{right:6cqi}.cg-book.one .cg-folio{right:6cqi;left:auto}
.cg-head{align-self:stretch;margin:0 0 4cqi;font-size:max(11px,2.3cqi);letter-spacing:.24em;text-transform:uppercase;color:#6b5c4b;text-align:center;border-bottom:1px solid rgba(80,60,40,.3);padding-bottom:1.4cqi}
.cg-rule{display:block;width:44%;height:1px;margin:2.4cqi auto 3.4cqi;background:linear-gradient(90deg,transparent,#5a4838 20%,#5a4838 80%,transparent);position:relative}
.cg-rule::after{content:"";position:absolute;left:50%;top:50%;width:1.6cqi;height:1.6cqi;min-width:6px;min-height:6px;transform:translate(-50%,-50%) rotate(45deg);background:#8a2c20}

/* the title page */
.cg-page.title{justify-content:center}
.cg-title{text-align:center;display:flex;flex-direction:column;align-items:center;width:100%}
.cg-the{margin:0;font-size:max(13px,3.6cqi);letter-spacing:.5em;text-transform:uppercase;color:#5a4838;padding-left:.5em}
.cg-title h2{margin:.05em 0 0;font-weight:400;font-size:max(30px,11.5cqi);line-height:1;letter-spacing:.02em;color:#2b2622}
.cg-title h2::first-letter{color:#8a2c20}
.cg-sub{margin:0;font-style:italic;font-size:max(13px,3.6cqi);line-height:1.45;color:#3d3128}
.cg-orn{width:34%;margin:6cqi 0 9cqi;color:#5a4838}
.cg-own{margin:0;font-size:max(11px,2.6cqi);letter-spacing:.2em;text-transform:uppercase;color:#6b5c4b}
.cg-name{margin-top:2cqi;width:70%;text-align:center;border:0;border-bottom:1px solid rgba(60,45,30,.5);background:none;color:#22314f;font:italic max(16px,4.8cqi) "Jacques Francois",Georgia,serif;padding:.2em 0;outline:none}
.cg-name:focus{border-bottom-color:#22314f;background:rgba(34,49,79,.05)}

/* the contents */
.cg-page.contents{align-items:stretch;padding-top:9cqi}
.cg-ch{margin:0 0 4cqi;text-align:center;font-weight:400;font-size:max(18px,6cqi);letter-spacing:.14em;text-transform:uppercase}
.cg-sec{margin:2.4cqi 0 1.2cqi;font-weight:400;font-size:max(12px,3cqi);letter-spacing:.14em;text-transform:uppercase;color:#5a4838;display:flex;gap:1.4em}
.cg-sec span{color:#8a2c20;min-width:1.6em}
.cg-toc{list-style:none;margin:0 0 1cqi;padding:0}
.cg-toc button{all:unset;box-sizing:border-box;cursor:pointer;width:100%;display:flex;align-items:baseline;gap:.4em;padding:.28em 0 .28em 2.6em;font-size:max(13px,3.3cqi);line-height:1.2;color:#2b2622}
.cg-toc i{flex:1;border-bottom:1.5px dotted rgba(60,45,30,.55);transform:translateY(-.2em)}
.cg-toc .pg{font-variant-numeric:oldstyle-nums;color:#5a4838}
.cg-toc button:hover .nm,.cg-toc button:focus-visible .nm{color:#8a2c20}.cg-toc button:focus-visible{outline:1.5px dotted #22314f;outline-offset:2px}
/* where it does not all fit (a small window): closer set, and what still will not fit scrolls */
.cg-page.tight{padding:4cqi 7cqi;overflow-y:auto;scrollbar-width:thin}.cg-page.over{overflow-y:auto;scrollbar-width:thin}.tight .cg-folio{display:none}.cg-page input,.cg-page textarea{user-select:text;-webkit-user-select:text}
.tight .cg-ch{margin:0 0 1cqi;font-size:max(14px,4cqi)}.tight .cg-sec{margin:3px 0 1px;font-size:11px;letter-spacing:.04em;gap:.6em}.tight .cg-toc{margin:0}
.tight .cg-toc button{padding:1px 0 1px 1.6em;font-size:max(12px,2.6cqi)}.tighter .cg-ch{display:none}.cg-page.tighter{padding:6px 8px}.tighter .cg-sec{letter-spacing:0;white-space:nowrap;text-transform:none}.tighter .cg-toc button{padding:0 0 0 1em;line-height:1.08}
.tight .cg-pref{font-size:max(11px,2.6cqi);line-height:1.3;padding:0}
.cg-pref{margin:auto 0 0;font-style:italic;font-size:max(12px,3cqi);line-height:1.5;color:#4a3d32;text-align:center;padding:0 4cqi}

/* the plate: a print held by four black corners, set a little crooked, the caption printed under it */
.cg-page.plate{justify-content:flex-start}
.cg-fig{margin:auto 0;width:74%;position:relative;transform:rotate(var(--r,0deg));display:flex;flex-direction:column;align-items:center}
.cg-print{position:relative;width:100%;aspect-ratio:${(PW * UPS * 1.11).toFixed(0)}/${(PH * UPS * 1.11 + PW * UPS * 0.05).toFixed(0)};box-shadow:0 1px 1px rgba(40,25,10,.4),0 4px 10px rgba(40,25,10,.28)}
.cg-print canvas{display:block;width:100%;height:100%}
.cg-fig.none .cg-print{box-shadow:none;background:rgba(80,60,40,.06);outline:1px dashed rgba(80,60,40,.18);outline-offset:-1px}
.cg-gone{position:absolute;inset:0;display:grid;place-items:center;font-style:italic;font-size:max(12px,3.2cqi);color:#6b5c4b}
.cg-pc{position:absolute;width:13%;aspect-ratio:1;background:linear-gradient(135deg,#1d1a17 0 50%,transparent 50%);filter:drop-shadow(0 1px 1px rgba(0,0,0,.45))}
.cg-pc::after{content:"";position:absolute;inset:0;background:linear-gradient(135deg,rgba(255,255,255,.14),transparent 40%);clip-path:polygon(0 0,100% 0,0 100%)}
.cg-pc.tl{left:-3%;top:-2.4%}.cg-pc.tr{right:-3%;top:-2.4%;transform:rotate(90deg)}.cg-pc.br{right:-3%;bottom:-2.4%;transform:rotate(180deg)}.cg-pc.bl{left:-3%;bottom:-2.4%;transform:rotate(270deg)}
.cg-fig figcaption{margin-top:4.2cqi;font-style:italic;font-size:max(12px,3cqi);color:#3d3128;text-align:center}

/* the entry */
.cg-page.entry{align-items:stretch}
.cg-head.r{text-align:right;letter-spacing:.18em}
.cg-name-h{margin:1cqi 0 0;text-align:center;font-weight:400;font-size:max(22px,7.4cqi);line-height:1.05;color:#2b2622}
.cg-warn{margin:0 2cqi 3cqi;text-align:center;font-style:italic;font-size:max(15px,4.5cqi);line-height:1.38;color:#8a2c20;text-wrap:balance}
.cg-warn::before{content:"\\201C"}.cg-warn::after{content:"\\201D"}
.cg-warn.unknown{color:#6b5c4b}.cg-warn.unknown::before,.cg-warn.unknown::after{content:none}
.cg-at{margin:.8cqi 0 0;text-align:center;font-style:italic;font-size:max(11px,2.7cqi);color:#6b5c4b;letter-spacing:.03em}
/* the account: printed, justified, the book's voice */
.cg-acc{margin:0 1cqi 2.4cqi;font-size:max(12px,3cqi);line-height:1.5;text-align:justify;hyphens:auto;color:#2b2622}
.cg-acc::first-letter{font-size:1.3em;color:#8a2c20}
/* the three earlier owners (by, in the note on CAST), each in a handwriting of their own, never the book's type: the book carries the
   three faces (FACES), with the machine's own handwriting behind them in case one fails to load */
.cg-page{--ha:"Reenie Beanie","Ink Free","Segoe Print","Bradley Hand","Chalkboard",cursive;--hb:"Cedarville Cursive","Segoe Script","Lucida Handwriting","Apple Chancery",cursive;--hc:"Nothing You Could Do","Segoe Print","Noteworthy","Ink Free",cursive}
.cg-hand{margin:0;font-style:normal;font-weight:400;line-height:1.15;transform:rotate(var(--r,0deg));pointer-events:none}
.cg-hand.a{font-family:var(--ha);color:#4a4844;opacity:.9;font-size:max(19px,5.8cqi);line-height:1}
.cg-hand.b{font-family:var(--hb);color:#26355a;font-size:max(13px,3.5cqi)}
.cg-hand.c{font-family:var(--hc);color:#a3291f;font-size:max(15px,4.4cqi)}
.cg-hand.at-after{align-self:flex-end;max-width:86%;text-align:right;margin:-.4cqi 1.5cqi 2.2cqi 0;translate:var(--dx,0) 0}
.cg-hand.at-after+.cg-hand.at-after{margin-top:-1.4cqi}
.cg-hand.at-foot{margin-top:2.6cqi;max-width:96%;text-align:left;translate:var(--dx,0) 0}
.cg-hand.at-top{position:absolute;top:12cqi;left:5cqi;max-width:24%}
.cg-hand.at-side{position:absolute;top:24%;max-height:56%;writing-mode:vertical-rl;right:1.2cqi}
.lp .cg-hand.at-side{right:auto;left:1.2cqi;writing-mode:vertical-rl;transform:rotate(calc(180deg + var(--r,0deg)))}
.cg-hand.at-frame{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:16%;font-size:max(14px,4cqi)}
.cg-hand.over{display:inline-block;position:relative;top:-.6em;margin:0 .2em 0 -.1em;font-size:1.25em;transform:rotate(-5deg);line-height:1}
.cg-hand.at-print{position:absolute;left:8%;bottom:1%;font-size:max(11px,2.6cqi);transform:rotate(-2deg)}
.cg-x{text-decoration:line-through;text-decoration-thickness:1.5px}.cg-x.a{text-decoration-color:#57544f}.cg-x.b{text-decoration-color:#26355a}.cg-x.c{text-decoration-color:#a3291f}
.cg-hand .cg-x{text-decoration-color:currentColor}
/* marks by hand on the print: an underline, a ring, an arrow */
.cg-mk{position:relative;white-space:nowrap}.cg-mk.a{--ink:#6a6762}.cg-mk.b{--ink:#26355a}.cg-mk.c{--ink:#b03228}
.cg-rough{position:absolute;overflow:visible;pointer-events:none;fill:none;stroke:var(--ink,currentColor);stroke-width:1.3;stroke-linecap:round;stroke-linejoin:round}
.cg-rough.ul{left:-2%;bottom:-.28em;width:104%;height:.36em}
.cg-rough.ring{left:-.45em;right:-.45em;top:-.32em;bottom:-.3em;width:calc(100% + .9em);height:calc(100% + .62em);opacity:.9}
.cg-hand .cg-rough.arrow{position:relative;display:inline-block;width:1.9em;height:1.1em;margin-right:.25em;vertical-align:.2em;stroke:currentColor;transform:scaleY(-1)}
/* the title page's history: whose it was, the bookseller's price, the printing */
.cg-was{margin:.4em 0 -.2em;display:flex;gap:1.2em;justify-content:center;align-items:baseline}
.cg-was .cg-hand{text-decoration-thickness:1.3px;font-size:max(14px,3.8cqi)}.cg-was .cg-hand.a{font-size:max(20px,5.6cqi)}
.cg-print-ln{margin:2.4em 0 0;font-size:max(11px,2.5cqi);letter-spacing:.14em;text-transform:uppercase;color:#7a6a58}
.cg-price{position:absolute;top:6cqi;right:7cqi;font-size:max(20px,5.4cqi);transform:rotate(-3deg)}
/* the errata slip */
.cg-errata{position:relative;margin:3.5cqi auto 0;width:74%;padding:2.2cqi 3cqi;background:#efe9d6;font-size:max(11px,2.6cqi);line-height:1.45;color:#3a332c;transform:rotate(-1.6deg);box-shadow:0 1px 2px rgba(60,40,20,.3)}
.cg-errata b{display:block;font-weight:400;letter-spacing:.22em;text-transform:uppercase;font-size:.92em;text-align:center;margin-bottom:.5em}
.cg-errata::before,.cg-errata::after{content:"";position:absolute;top:-1.4cqi;width:9cqi;height:3cqi;background:rgba(222,210,170,.55);box-shadow:0 0 1px rgba(120,100,60,.4)}
.cg-errata::before{left:-2cqi;transform:rotate(-24deg)}.cg-errata::after{right:-2cqi;transform:rotate(20deg)}
.cg-print.torn{box-shadow:none;filter:drop-shadow(0 1px 1px rgba(40,25,10,.4)) drop-shadow(0 4px 6px rgba(40,25,10,.25))}
/* a photograph taken out: the paler paper where it was, and the corners left holding nothing */
.cg-fig.taken .cg-print{background:rgba(250,246,232,.55);box-shadow:inset 0 0 0 1px rgba(120,100,70,.12)}
/* a second photograph, smaller, tucked in loose */
.cg-loose{position:absolute;right:-10%;bottom:12%;width:38%;padding:3.2% 3.2% 9%;background:#f3eedf;transform:rotate(8deg);z-index:3;box-shadow:0 1px 1px rgba(40,25,10,.35),0 6px 14px rgba(40,25,10,.3)}
.cg-loose canvas{display:block;width:100%;height:auto}
/* a detail, enlarged from the same negative, tucked over the plate's corner */
.cg-inset{position:absolute;right:-11%;bottom:5%;width:40%;aspect-ratio:1;transform:rotate(var(--r2,3deg));z-index:2;box-shadow:0 1px 1px rgba(40,25,10,.4),0 5px 12px rgba(40,25,10,.35)}
.cg-inset canvas{display:block;width:100%;height:100%}.cg-inset .cg-pc{width:22%}
/* the notes: ruled lines at the foot of the page, in your hand (the notebook's) */
.cg-notes{--rule:max(20px,5.2cqi);flex:1;min-height:calc(var(--rule) * 4.4);display:flex;flex-direction:column;position:relative;margin-bottom:2cqi}
.cg-nl{font-style:italic;font-size:max(11px,2.6cqi);color:#6b5c4b;border-bottom:1px solid rgba(80,60,40,.35);padding-bottom:.2em}
.cg-notes::before{content:"";position:absolute;left:0;right:0;top:calc(max(11px,2.6cqi) * 1.6);bottom:0;pointer-events:none;background:repeating-linear-gradient(180deg,transparent 0 calc(var(--rule) - 1px),rgba(70,95,140,.24) calc(var(--rule) - 1px) var(--rule))}
.cg-notes{cursor:auto}.cg-name{cursor:text}.cg-notes textarea{flex:1;width:100%;border:0;outline:0;resize:none;background:none;color:#22314f;padding:0 1cqi;font:italic max(14px,3.6cqi)/var(--rule) "Jacques Francois",Georgia,serif;scrollbar-width:none}
.cg-notes textarea::-webkit-scrollbar{display:none}
.cg-notes textarea:focus{background:rgba(34,49,79,.03)}

/* the corners turn the page, as the notebook's */
.cg-corner{position:absolute;bottom:0;z-index:7;width:max(44px,11cqi);height:max(44px,11cqi);border:0;padding:0;background:none;cursor:pointer}
/* the page's whole outer edge, not only its corner: the lower half of a right-hand page is lines to write on */
.cg-page.plate>.cg-corner,.cg-page.entry>.cg-corner{top:0;height:auto;width:15%}
.cg-corner.prev{left:0}.cg-corner.next{right:0}
.cg-corner::after{content:"";position:absolute;bottom:0;width:0;height:0;transition:width .18s,height .18s}
.cg-corner.next::after{right:0;background:linear-gradient(315deg,transparent 50%,#e8dfc6 50%,#cfc3a4 72%);box-shadow:-2px -2px 4px rgba(0,0,0,.25)}
.cg-corner.prev::after{left:0;background:linear-gradient(45deg,transparent 50%,#e8dfc6 50%,#cfc3a4 72%);box-shadow:2px -2px 4px rgba(0,0,0,.25)}
.cg-corner:hover::after,.cg-corner:focus-visible::after{width:6cqi;height:6cqi}.cg-corner:focus-visible{outline:2px dotted #22314f;outline-offset:-4px}

/* the leaf, five strips that bend as it turns (the notebook's) */
.cg-leaf{position:absolute;top:0;bottom:0;width:50%;z-index:8;transform-style:preserve-3d;pointer-events:none;--t:.38s}
.cg-leaf.fwd{left:50%}.cg-leaf.back{left:0}
.cg-seg{position:absolute;top:0;bottom:0;width:100%;transform-style:preserve-3d}.cg-leaf>.cg-seg{width:20%}
.cg-leaf.flat{--t:.26s}.cg-leaf.flat>.cg-seg{width:100%}.cg-leaf.flat .cg-sheet{width:100%}
.cg-leaf.fwd .cg-seg{left:100%;transform-origin:0 50%;animation:cgcurlF var(--t) cubic-bezier(.4,.1,.3,1) forwards}
.cg-leaf.back .cg-seg{right:100%;transform-origin:100% 50%;animation:cgcurlB var(--t) cubic-bezier(.4,.1,.3,1) forwards}
.cg-leaf.fwd>.cg-seg{left:0;animation:cgturnF var(--t) cubic-bezier(.42,.08,.28,1) forwards}
.cg-leaf.back>.cg-seg{right:0;animation:cgturnB var(--t) cubic-bezier(.42,.08,.28,1) forwards}
@keyframes cgturnF{to{transform:rotateY(-180deg)}}@keyframes cgturnB{to{transform:rotateY(180deg)}}
@keyframes cgcurlF{0%,100%{transform:rotateY(0)}30%{transform:rotateY(calc(var(--c) * -1deg))}68%{transform:rotateY(calc(var(--c) * .55deg))}}
@keyframes cgcurlB{0%,100%{transform:rotateY(0)}30%{transform:rotateY(calc(var(--c) * 1deg))}68%{transform:rotateY(calc(var(--c) * -.55deg))}}
.cg-face{position:absolute;top:0;bottom:0;left:-.5px;right:-.5px;overflow:hidden;backface-visibility:hidden;-webkit-backface-visibility:hidden}
.cg-face.back{transform:rotateY(180deg)}
.cg-sheet{position:absolute;top:0;bottom:0;width:500%;left:calc(var(--o) * -100%);container-type:inline-size}
.cg-face::after{content:"";position:absolute;inset:0;pointer-events:none;background:#1a1008;opacity:0;animation:cgshade var(--t) forwards}
.cg-face.back::after{animation-name:cgshadeB}
@keyframes cgshade{0%{opacity:0}45%{opacity:var(--s,.3)}100%{opacity:var(--s,.3)}}@keyframes cgshadeB{0%,50%{opacity:var(--s,.3)}100%{opacity:0}}
.cg-cast{position:absolute;top:0;bottom:0;width:50%;z-index:7;pointer-events:none;opacity:0}
.cg-cast.r{left:50%;background:linear-gradient(90deg,rgba(20,12,4,.55),rgba(20,12,4,.18) 45%,transparent 80%);animation:cgcastR .38s forwards}
.cg-cast.l{left:0;background:linear-gradient(270deg,rgba(20,12,4,.55),rgba(20,12,4,.18) 45%,transparent 80%);animation:cgcastL .38s forwards}
@keyframes cgcastR{0%{opacity:.9}45%{opacity:.25}100%{opacity:0}}@keyframes cgcastL{0%,45%{opacity:0}80%{opacity:.7}100%{opacity:.15}}

@media (prefers-reduced-motion:reduce){.cg-seg,.cg-cast,.cg-page.in,.cg-wrap,.cg-cover,.cg-face::after,.cg-edge,.cg-corner::after{animation:none;transition:none}}

/* the front of the book. Shut, the book is cut to its right half and slid across to the middle, and the board lies
   over that half; opening, the board turns on its hinge and the book slides back */
.cg-wrap.shut{transform:translateX(-25%)}.cg-wrap.one.shut{transform:none}
.cg-wrap.shut .cg-book,.cg-wrap.opening .cg-book,.cg-wrap.closing .cg-book{clip-path:inset(0 0 0 50%)}
.cg-wrap.one .cg-book{clip-path:none!important}
.cg-wrap.shut .cg-book{visibility:hidden}.cg-wrap.opening .cg-book,.cg-wrap.closing .cg-book{visibility:visible}
.cg-cover{all:unset;box-sizing:border-box;position:absolute;top:0;bottom:0;left:50%;right:0;z-index:20;cursor:pointer;transform-style:preserve-3d;transform-origin:0 50%;transform:rotateY(-180deg);visibility:hidden}
.cg-wrap.one .cg-cover{left:0}
.cg-wrap.shut .cg-cover{transform:rotateY(0);visibility:visible}
.cg-wrap.opening .cg-cover{visibility:visible;animation:cgopen .55s cubic-bezier(.45,.05,.25,1) forwards}
.cg-wrap.closing .cg-cover{visibility:visible;animation:cgopen .55s cubic-bezier(.45,.05,.25,1) reverse forwards}
@keyframes cgopen{from{transform:rotateY(0)}to{transform:rotateY(-180deg)}}
.cg-wrap.one.opening .cg-cover,.cg-wrap.one.closing .cg-cover{animation-name:cgopen1}
@keyframes cgopen1{from{transform:rotateY(0);opacity:1}70%{opacity:1}to{transform:rotateY(-110deg);opacity:0}}
.cg-cover .cg-face{position:absolute;inset:0;backface-visibility:hidden;-webkit-backface-visibility:hidden;overflow:hidden}
.cg-cover .cg-face::after{content:none}
/* the board: green cloth over card, rubbed pale at the corners and along the edges, the hinge a groove by the spine */
.cg-cover .front{border-radius:3px 10px 10px 3px;background:radial-gradient(ellipse at 34% 22%,#34413a,#222c26 55%,#161c19);
  box-shadow:0 34px 70px #000,0 6px 14px rgba(0,0,0,.7),inset 0 0 0 1px #0b0f0d,inset 0 0 34px rgba(0,0,0,.7),inset 0 0 3px 1px rgba(190,180,150,.12)}
.cg-cover .front::before{content:"";position:absolute;inset:0;pointer-events:none;opacity:.55;mix-blend-mode:overlay;
  background:repeating-linear-gradient(0deg,rgba(255,255,255,.07) 0 1px,transparent 1px 3px),repeating-linear-gradient(90deg,rgba(0,0,0,.12) 0 1px,transparent 1px 3px),
  radial-gradient(circle at 100% 0,rgba(210,200,170,.4),transparent 40px),radial-gradient(circle at 100% 100%,rgba(210,200,170,.45),transparent 46px),radial-gradient(ellipse at 60% 96%,rgba(210,200,170,.18),transparent 40%)}
.cg-cover .front::after{content:"";position:absolute;top:0;bottom:0;left:0;width:9%;pointer-events:none;
  background:linear-gradient(90deg,rgba(0,0,0,.55),rgba(255,255,255,.05) 38%,rgba(0,0,0,.45) 52%,rgba(255,255,255,.04) 64%,transparent)}
.cg-wrap.one .cg-cover .front{border-radius:3px 10px 10px 3px}
/* the title stamped in gilt, worn off where thumbs have been, in a frame of two gilt rules */
.cg-gilt{position:absolute;inset:7% 8% 7% 13%;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;container-type:inline-size;
  border:1.5px solid rgba(176,143,82,.5);outline:1px solid rgba(176,143,82,.3);outline-offset:-7px;color:#c9a45e;font-family:"Jacques Francois",Georgia,serif}
.cg-gilt>*{color:#b08f52;text-shadow:0 1px 0 rgba(0,0,0,.55);-webkit-mask-image:var(--wear);mask-image:var(--wear);-webkit-mask-size:220px 300px;mask-size:220px 300px}
.cg-c-the{font-size:max(12px,6cqi);letter-spacing:.6em;text-transform:uppercase;padding-left:.6em}
.cg-c-name{margin:.12em 0 .3em;font-size:max(30px,17cqi);line-height:.98;letter-spacing:.01em}
.cg-gilt .cg-orn{width:46%;margin:0;color:#a8884d;opacity:.8}
.cg-c-foot{position:absolute;bottom:6%;font-size:max(11px,4.4cqi);letter-spacing:.5em;text-transform:uppercase;padding-left:.5em;opacity:.7}
.cg-cover:hover .front,.cg-cover:focus-visible .front{filter:brightness(1.08)}
.cg-cover:focus-visible{outline:2px dotted #d9b56a;outline-offset:4px}
/* its inside, as it lands: the board's turn-in and the marbled endpaper, the same as the open book's left half */
.cg-cover .back{transform:rotateY(180deg);border-radius:10px 3px 3px 10px;background:radial-gradient(ellipse at 60% 20%,#2f3a33,#1f2823 55%,#151b18);box-shadow:inset 0 0 0 1px #0b0f0d}
.cg-inside{position:absolute;top:var(--pad,14px);bottom:var(--pad,14px);left:var(--pad,14px);right:0;background-size:cover;background-position:center;filter:saturate(.82) brightness(.9) sepia(.12);box-shadow:inset 0 0 40px rgba(0,0,0,.35)}

/* a phone: one page at a time */
.cg-book.one{width:100%}
.cg-book.one .cg-spread{grid-template-columns:1fr;aspect-ratio:.72}
.cg-book.one .cg-slot.R{display:none}
.cg-book.one .cg-page{overflow:auto;scrollbar-width:none}
`;
    doc.head.append(s);
  }

  root.CatacombsGuide = Object.assign(Guide, { CAST, SECTIONS, PLATES, listed, photo, detail });
})(typeof self !== "undefined" ? self : globalThis);
