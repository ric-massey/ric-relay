/* The backpack and what is in it: four maps across the facing pages of one open book; a notebook; a sketch
   book; batteries. And the same sheet opened up above ground, to choose a way
   in. All of it is held in the light of his flashlight, which here goes where
   the mouse does, so nothing can be read in the dark. The world goes on while
   any of it is open. What is written stays in this browser. */
(function (root) {
  "use strict";
  const KEY = "catacombs:notebook", PAGES = 8;

  /* ---- the pictures ----  drawn on the same coarse grid as everything below ground */
  function art(w, h, fn) { const c = document.createElement("canvas"); c.width = w; c.height = h; const x = c.getContext("2d"); const hash = (a, b) => { let n = (a * 374761393 + b * 668265263) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const r = (a, b, u, v, col) => { x.fillStyle = col; x.fillRect(a, b, u, v); };
    // a filled shape with a dark line, three tones lit from the upper left, and a grain
    const solid = (inside, cols, line = "#17100b", grain = .10) => { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { if (!inside(i, j)) continue; const e = !inside(i - 1, j) || !inside(i + 1, j) || !inside(i, j - 1) || !inside(i, j + 1); if (e) { r(i, j, 1, 1, line); continue; } const hi = !inside(i - 2, j) || !inside(i, j - 2), lo = !inside(i + 3, j) || !inside(i, j + 3), g = hash(i, j); r(i, j, 1, 1, cols[hi ? 2 : lo ? 0 : g < grain ? 0 : g > 1 - grain ? 2 : 1]); } };
    const box = (a, b, u, v, k = 2) => (i, j) => { const p = Math.max(a + k - i, 0, i - (a + u - 1 - k)), q = Math.max(b + k - j, 0, j - (b + v - 1 - k)); return i >= a && j >= b && i < a + u && j < b + v && p * p + q * q <= k * k + .5; };
    fn({ x, r, solid, box, hash, w, h }); return c; }
  const LEATHER = ["#5a3a22", "#7f5632", "#a87a4a"], DARK = ["#3a2416", "#54371f", "#71502f"], PAPER = ["#bfae88", "#dccfae", "#efe6cb"], RED = ["#4d1a16", "#742a22", "#98433a"], GREEN = ["#36402f", "#4e5b42", "#6f7d5d"], STEEL = ["#55534e", "#86837b", "#bab6aa"], BONE = ["#8f7750", "#bfa676", "#e0cfa4"];
  const trim = (c, top) => { const o = document.createElement("canvas"); o.width = c.width; o.height = c.height - top; o.getContext("2d").drawImage(c, 0, -top); return o; };
  const pics = {
    bag: () => art(190, 150, ({ r, solid, box, hash }) => {
      solid((i, j) => box(14, 2, 162, 60, 22)(i, j), DARK, "#120b07"); for (let i = 28; i < 162; i += 5) r(i, 11, 3, 1, "#b08a58"); // the flap, thrown back
      solid((i, j) => box(2, 64, 30, 68, 10)(i, j) || box(158, 64, 30, 68, 10)(i, j), LEATHER); solid((i, j) => box(14, 30, 162, 116, 16)(i, j), LEATHER); solid((i, j) => box(22, 38, 146, 78, 12)(i, j), ["#100a07", "#1a110b", "#241810"], "#0a0604", .2);
      for (let i = 26; i < 164; i += 5) { r(i, 121, 3, 1, "#c29a62"); } r(84, 116, 22, 26, "#3a2416"); r(86, 118, 18, 22, "#5d3f24"); r(90, 126, 10, 8, "#b59a5a"); r(92, 128, 6, 4, "#3a2416");
      r(4, 78, 26, 3, "#3a2416"); r(160, 78, 26, 3, "#3a2416"); for (let i = 5; i < 29; i += 4) { r(i, 82, 2, 1, "#c29a62"); r(i + 156, 82, 2, 1, "#c29a62"); }
      for (let n = 0; n < 160; n++) { const a = 16 + hash(n, 1) * 158 | 0, b = 118 + hash(n, 2) * 26 | 0; r(a, b, 1, 1, hash(n, 3) < .5 ? "#6b4628" : "#8f6438"); }
    }),
    // A bound collection of maps, matching the open book (Ric, 2026-12-03).
    map: () => art(62, 74, ({ r, solid, box }) => { solid(box(8, 3, 48, 66, 3), DARK, "#180f09"); solid(box(13, 6, 42, 59, 1), PAPER, "#4a3c26"); solid(box(3, 1, 48, 66, 3), LEATHER, "#180f09"); r(9, 2, 2, 63, "#4a2d18"); r(12, 3, 1, 60, "#b28a54"); for (let j = 7; j < 63; j += 7) r(5, j, 4, 1, "#b28a54"); solid(box(17, 13, 27, 36, 2), PAPER, "#4a3c26"); r(30, 14, 1, 33, "#a8966e"); r(18, 30, 25, 1, "#a8966e"); for (const [x, y] of [[23, 22], [35, 38]]) { r(x - 2, y - 2, 5, 1, "#1e3a5a"); r(x - 2, y + 2, 5, 1, "#1e3a5a"); r(x - 2, y - 1, 1, 3, "#1e3a5a"); r(x + 2, y - 1, 1, 3, "#1e3a5a"); r(x, y, 1, 1, "#1e3a5a"); } r(51, 12, 6, 5, "#6d3226"); r(51, 25, 6, 5, "#555d3a"); r(51, 38, 6, 5, "#33536a"); r(51, 51, 6, 5, "#947540"); }),
    notes: () => art(50, 66, ({ r, solid, box }) => { solid(box(8, 4, 38, 60, 1), PAPER, "#4a3c26"); solid(box(4, 2, 40, 60, 3), RED, "#1d0907"); r(9, 3, 2, 58, "#3b110e"); r(17, 14, 20, 12, "#dccfae"); r(17, 14, 20, 1, "#efe6cb"); r(19, 18, 14, 1, "#6b5c44"); r(19, 21, 10, 1, "#6b5c44"); r(36, 2, 2, 60, "#2a0d0a"); }),
    draw: () => art(64, 58, ({ r, solid, box }) => { solid(box(6, 6, 54, 48, 1), PAPER, "#4a3c26"); solid(box(2, 4, 54, 48, 2), GREEN, "#12150f"); for (let j = 7; j < 50; j += 5) { r(2, j, 6, 2, "#1a1a18"); r(2, j, 6, 1, "#9c988c"); } for (const [a, b, u, v] of [[18, 18, 24, 1], [18, 18, 1, 16], [41, 18, 1, 9], [30, 27, 12, 1], [30, 27, 1, 12], [18, 34, 12, 1]]) r(a, b, u, v, "#c8cfb8"); for (let k = 0; k < 30; k++) { r(28 + k, 50 - k, 3, 2, k < 3 ? "#2a2724" : k < 6 ? "#d8b98a" : "#c08a2c"); r(28 + k, 49 - k, 2, 1, k < 6 ? "#e8d2ae" : "#e0ad4c"); } }),
    // a stick of chalk, the colour of his coat
    chalk: () => art(40, 16, ({ r, solid, box }) => { solid(box(2, 4, 36, 9, 3), ["#4f7a7e", "#70a0a2", "#98c4c2"], "#1d2c2e"); r(5, 6, 28, 1, "#b8dcd8"); r(30, 5, 6, 7, "#5d8c8e"); }),
    // a page torn out of the sketchbook, folded once, with the drawing showing through
    page: () => art(40, 46, ({ r, solid, box, hash }) => { solid(box(3, 2, 34, 42, 1), PAPER, "#4a3c26", .05); for (let k = 0; k < 6; k++) r(3 + (hash(k, 9) * 3 | 0) * 0, 3 + k * 7, 1, 3, "#8f8264"); r(20, 2, 1, 42, "#b3a37f"); for (let k = 0; k < 24; k++) r(8 + (hash(k, 1) * 24 | 0), 8 + (hash(k, 2) * 30 | 0), 2, 1, "#4a4440"); }),
    // a first aid kit: a red tin with a white cross, a handle on top
    kit: () => art(46, 38, ({ r, solid, box }) => { r(16, 1, 14, 3, "#2a2a26"); r(16, 1, 2, 7, "#2a2a26"); r(28, 1, 2, 7, "#2a2a26"); solid(box(2, 6, 42, 30, 3), ["#5e100c", "#9a1c16", "#c43226"], "#1e0604"); r(4, 8, 38, 2, "#d65040"); r(20, 12, 6, 20, "#efe7d6"); r(13, 19, 20, 6, "#efe7d6"); r(20, 12, 6, 1, "#fffaf0"); r(13, 19, 20, 1, "#fffaf0"); r(2, 22, 42, 1, "#3e0a08"); }),
    bone: () => art(46, 22, ({ solid, box }) => solid((i, j) => box(6, 8, 34, 6, 2)(i, j) || box(2, 3, 9, 8, 3)(i, j) || box(2, 11, 9, 8, 3)(i, j) || box(35, 3, 9, 8, 3)(i, j) || box(35, 11, 9, 8, 3)(i, j), BONE, "#3a2c1a")),
    skull: () => art(38, 40, ({ r, solid, box }) => { solid((i, j) => box(3, 2, 32, 26, 12)(i, j) || box(10, 24, 18, 13, 3)(i, j), BONE, "#3a2c1a"); solid(box(8, 15, 9, 8, 3), ["#1a120a", "#241a10", "#2e2216"], "#0e0905"); solid(box(21, 15, 9, 8, 3), ["#1a120a", "#241a10", "#2e2216"], "#0e0905"); r(18, 24, 2, 4, "#2a1e12"); for (let i = 13; i < 27; i += 4) r(i, 31, 1, 5, "#5a4a32"); }),
    can: () => art(26, 34, ({ r, solid, box }) => { solid(box(3, 3, 20, 28, 3), STEEL, "#1c1b19"); r(4, 11, 18, 11, "#7a3a22"); r(4, 11, 18, 2, "#9a5234"); r(5, 5, 16, 1, "#d8d4c6"); r(5, 28, 16, 1, "#6a675f"); }),
    bottle: () => art(22, 52, ({ r, solid, box }) => { solid((i, j) => box(3, 20, 16, 30, 4)(i, j) || box(8, 2, 6, 22, 1)(i, j), ["#1e3a22", "#33603c", "#5c8f62"], "#0c160e"); r(8, 2, 6, 3, "#8a6a3c"); r(5, 28, 12, 10, "#b9ad88"); r(6, 24, 1, 20, "#86b48a"); }),
    cells: () => art(46, 40, ({ r, solid, box }) => { for (const [a, b] of [[3, 6], [17, 3], [31, 7]]) { solid(box(a, b, 12, 31, 2), ["#22221f", "#34342f", "#56564e"], "#0c0c0b"); r(a + 1, b + 4, 10, 8, "#b8742c"); r(a + 2, b + 4, 2, 8, "#e0a050"); r(a + 4, b - 2, 4, 3, "#bab6aa"); } r(1, 21, 44, 3, "#6f5a36"); r(1, 21, 44, 1, "#97805a"); }),
    /* the lights (step 3, 2026-12-01): a box of matches open on its tray, a candle, a flask of lamp oil, the oil lantern on
       its bail, and the headlamp on its strap */
    // the cross, which holds spirits off you, and the totem: one death becomes being knocked out (mobs.js, batch 6)
    cross: () => art(30, 46, ({ r, solid, box }) => { solid((i, j) => box(12, 2, 6, 42, 1)(i, j) || box(3, 12, 24, 6, 1)(i, j), ["#4a3018", "#7a5430", "#a87a4a"], "#1d1209"); r(14, 4, 1, 38, "#c49a6a"); }),
    totem: () => art(32, 44, ({ r, solid, box }) => { solid(box(6, 4, 20, 38, 5), ["#3a3428", "#5e5442", "#857a62"], "#14110c"); r(10, 12, 4, 4, "#14110c"); r(18, 12, 4, 4, "#14110c"); r(12, 24, 8, 3, "#14110c"); for (let k = 0; k < 4; k++) r(6, 32 + k * 2, 20, 1, "#9a8e70"); }),
    // the priest's cup off his altar (mobs.js, batch 4): gold, and it does nothing
    cup: () => art(30, 40, ({ r, solid, box }) => { solid((i, j) => box(4, 3, 22, 18, 6)(i, j) || box(12, 20, 6, 12, 1)(i, j) || box(7, 31, 16, 6, 2)(i, j), ["#7a5410", "#c49a36", "#ecd07a"], "#2a1a04"); r(8, 6, 3, 10, "#f6e4a8"); }),
    matches: () => art(44, 26, ({ r, solid, box }) => { solid(box(2, 4, 40, 18, 2), ["#6a4a1e", "#9a6e2c", "#c4944a"], "#21160a"); r(4, 6, 36, 3, "#e8d8a8"); r(5, 7, 34, 1, "#3a2a12"); solid(box(10, 10, 32, 11, 1), ["#c8b88c", "#dccda2", "#efe4c2"], "#4a3c22", .04); for (let k = 0; k < 7; k++) { r(13 + k * 4, 12, 2, 7, "#b89a64"); r(13 + k * 4, 11, 2, 3, "#9a2a1a"); } }),
    candle: () => art(20, 50, ({ r, solid, box }) => { solid(box(4, 14, 12, 34, 3), ["#b8aa80", "#dcd0aa", "#f0e8cc"], "#4a4030"); r(6, 14, 4, 6, "#f8f2dc"); r(9, 8, 2, 7, "#1e1812"); solid(box(13, 20, 3, 9, 1), ["#c8bc96", "#e4dab6", "#f4eed8"], "#4a4030"); }),
    oil: () => art(34, 46, ({ r, solid, box }) => { solid(box(4, 12, 26, 32, 4), ["#2c3a2e", "#44584a", "#6a8070"], "#0e1410"); solid(box(12, 4, 10, 10, 2), STEEL, "#1c1b19"); r(14, 2, 6, 3, "#3a2a1a"); r(8, 22, 18, 12, "#c8b47a"); r(10, 25, 14, 2, "#6a4a1e"); r(10, 29, 10, 1, "#6a4a1e"); r(6, 14, 2, 26, "#88a090"); }),
    lantern: () => art(40, 62, ({ r, solid, box }) => { for (let k = 0; k < 14; k++) { r(6 + k * 2, 8 - Math.round(Math.sin(k / 13 * 3.14) * 6), 2, 2, "#3a3632"); } solid(box(9, 8, 22, 8, 3), ["#6a4c1c", "#a07a34", "#d0aa60"], "#22180a"); solid(box(11, 16, 18, 24, 6), ["#8a7a52", "#c4b07a", "#efe0a8"], "#3a2e18", .03); r(19, 22, 2, 12, "#2a2014"); r(13, 18, 2, 18, "#fff4d0"); for (const a of [12, 26]) r(a, 16, 2, 24, "#5a4420"); solid(box(6, 40, 28, 16, 4), ["#6a4c1c", "#a07a34", "#d0aa60"], "#22180a"); r(10, 44, 20, 2, "#e0c070"); }),
    headlamp: () => art(52, 34, ({ r, solid, box }) => { for (let i = 0; i < 48; i++) { const j = 20 + Math.round(Math.sin(i / 47 * 3.14) * -10); r(2 + i, j, 1, 4, "#2a2a30"); r(2 + i, j + 1, 1, 1, "#5a5a68"); } solid(box(16, 6, 20, 16, 4), ["#2c2c30", "#46464c", "#6a6a72"], "#0c0c0e"); solid(box(20, 9, 12, 10, 4), ["#a89a70", "#d8cca0", "#f4ecc8"], "#2a2418", .03); r(22, 11, 3, 3, "#ffffff"); }),
    loop: () => art(22, 46, ({ r, solid, box }) => { solid((i, j) => box(3, 4, 16, 38, 5)(i, j) && !box(7, 9, 8, 28, 3)(i, j), DARK, "#120b07"); r(9, 4, 4, 5, "#86837b"); }),
    // what can hang from the loop, standing on end
    crowbar: () => art(22, 92, ({ r, solid, box }) => { solid(box(9, 8, 5, 80, 2), RED, "#1d0907"); solid((i, j) => box(9, 2, 5, 9, 2)(i, j) || box(13, 2, 6, 4, 1)(i, j), RED, "#1d0907"); solid(box(8, 84, 7, 6, 1), STEEL, "#1c1b19"); }),
    pick: () => art(40, 92, ({ solid, box }) => { solid(box(17, 10, 6, 80, 2), LEATHER, "#1d1209"); solid((i, j) => box(3, 4, 34, 8, 3)(i, j) && (j > 5 || Math.abs(i - 20) < 13), STEEL, "#1c1b19"); }),
    knife: () => art(22, 60, ({ solid, box }) => { solid(box(8, 34, 7, 22, 2), LEATHER, "#1d1209"); solid((i, j) => box(8, 4, 7, 32, 2)(i, j) && (j > 8 || i < 12), STEEL, "#1c1b19"); }),
    bat: () => art(22, 96, ({ solid, box }) => { solid((i, j) => box(7, 4, 8, 52, 3)(i, j) || box(9, 50, 4, 42, 1)(i, j), ["#4a2e16", "#7a5230", "#a87a48"], "#1d1209"); }),
    bar: () => art(22, 100, ({ solid, box }) => { solid(box(8, 4, 6, 92, 2), ["#5a3018", "#8a5230", "#b07040"], "#1d1209"); }),
    sledge: () => art(40, 100, ({ r, solid, box }) => { solid(box(17, 18, 6, 78, 2), LEATHER, "#1d1209"); solid(box(4, 4, 32, 16, 2), ["#2a2826", "#4e4a46", "#7a746c"], "#0e0d0c"); r(6, 6, 28, 2, "#9a948a"); }),
    // the guns, and loose rounds (TODO.md, 1)
    pistol: () => art(40, 30, ({ r, solid, box }) => { solid((i, j) => box(2, 3, 34, 9, 2)(i, j) || box(24, 9, 10, 19, 2)(i, j), ["#18181a", "#38383c", "#66666c"], "#08080a"); r(4, 5, 30, 1, "#8a8a92"); r(26, 14, 6, 12, "#3a2a1c"); }),
    revolver: () => art(44, 32, ({ r, solid, box }) => { solid((i, j) => box(2, 6, 30, 6, 2)(i, j) || box(18, 3, 13, 13, 4)(i, j) || box(28, 10, 11, 20, 3)(i, j), ["#18181a", "#38383c", "#66666c"], "#08080a"); r(20, 5, 9, 1, "#8a8a92"); r(30, 14, 7, 14, "#5a3a20"); }),
    rifle: () => art(26, 110, ({ r, solid, box }) => { solid(box(10, 2, 5, 60, 1), ["#18181a", "#38383c", "#66666c"], "#08080a"); solid(box(7, 52, 11, 54, 3), LEATHER, "#1d1209"); r(15, 40, 6, 3, "#38383c"); }),
    /* the King's Crown's (crown.js): the papers, one place between them; a torn scrap of map; the gravediggers' map put
       together; the crown */
    letter: () => art(44, 52, ({ r, solid, box, hash }) => { solid(box(4, 3, 36, 46, 1), PAPER, "#4a3c26", .05); for (let k = 0; k < 9; k++) r(9, 10 + k * 4, 18 + (hash(k, 4) * 10 | 0), 1, "#5a4a36"); r(26, 42, 10, 1, "#3a2c1e"); }),
    confession: () => art(44, 52, ({ r, solid, box, hash }) => { solid(box(4, 3, 36, 46, 1), ["#b2a07a", "#cfc19c", "#e2d6b6"], "#4a3c26", .08); r(9, 9, 24, 1, "#3a2c1e"); for (let k = 0; k < 8; k++) r(9, 14 + k * 4, 22 + (hash(k, 7) * 6 | 0), 1, hash(k, 8) < .5 ? "#a89878" : "#8a7a5c"); }),
    note: () => art(40, 40, ({ r, solid, box }) => { solid(box(3, 3, 34, 34, 1), PAPER, "#4a3c26", .05); for (let k = 0; k < 4; k++) for (let m = 0; m < 4; m++) { const a = 8 + m * 7, b = 8 + k * 7; r(a, b, 4, 1, "#3a2c1e"); r(a + 3, b, 1, 4, "#3a2c1e"); if ((k + m) % 3 === 0) r(a + 1, b + 2, 1, 1, "#3a2c1e"); } }),
    scrap: () => art(34, 22, ({ r, solid, box }) => { solid(box(2, 3, 30, 16, 1), PAPER, "#4a3c26", .08); r(6, 9, 20, 1, "#5a4a36"); r(6, 13, 14, 1, "#5a4a36"); }),
    piece: () => art(40, 40, ({ r, solid, hash }) => { solid((i, j) => i > 2 && j > 2 && i < 36 - (j % 5 < 2 ? 2 : 0) && j < 36 - (i % 4 < 2 ? 2 : 0), ["#a8946c", "#c8b68c", "#ddd0ac"], "#4a3c26", .08); for (let n = 0; n < 40; n++) r(6 + (hash(n, 1) * 26 | 0), 6 + (hash(n, 2) * 26 | 0), 2, 1, "#6b4a2a"); for (let k = 0; k < 24; k++) r(6 + k, 30 - k, 1, 1, "#9a1f16"); }),
    gmap: () => art(60, 60, ({ r, solid, hash }) => { solid((i, j) => i > 2 && j > 2 && i < 57 && j < 57, ["#a8946c", "#c8b68c", "#ddd0ac"], "#4a3c26", .08); for (let n = 0; n < 90; n++) r(5 + (hash(n, 1) * 50 | 0), 5 + (hash(n, 2) * 50 | 0), 2, 1, "#6b4a2a"); for (let k = 4; k < 56; k++) { r(k, 30, 1, 1, "#9a1f16"); r(k, k, 1, 1, "#9a1f16"); r(30, k, 1, 1, "#9a1f16"); } r(30, 4, 1, 52, "#c8b68c"); r(4, 30, 52, 1, "#c8b68c"); }),
    /* The King of Thunes's crown (Ric, 2026-12-03: "Make the kings crown fit the rest of the game", then "Remodel it.
       Make it yours"): the one picture of it, in the pack's pixels, that the prize card, the crown held up and the award
       scale up pixel for pixel (draw/crown.js). The king of the beggars' crown, so nobody made it for a king: an open gold
       circlet seen a little from above, the inside of its back and the back points showing; five uneven fleurs-de-lis, the
       fourth bent and the last with a petal snapped off; and what was stolen, each in a setting of its own: a bishop's ruby
       still in its silver ring setting, a square sapphire set crooked, an emerald earring with its pearl drop hanging below
       the band, a row of pearls with one gone, and a split mended with lead solder. Grime from two centuries in a coffin
       sits in the lower edge and round the stones. */
    crown: () => trim(art(96, 64, ({ r, solid, hash }) => {
      const G = ["#7a5410", "#c49a36", "#ecd07a"], IN = ["#2e1f06", "#4a3410", "#6a4c18"], LINE = "#2a1a04", SILVER = ["#5a5a62", "#9a9aa4", "#e2e2ea"];
      const sq = i => Math.sqrt(Math.max(0, 1 - ((i - 48) / 44) ** 2)), top = i => Math.round(33 + 7 * sq(i)), bot = i => Math.round(47 + 7 * sq(i)), back = i => Math.round(33 - 7 * sq(i)), mid = i => Math.round(40 + 7 * sq(i));
      /* a fleur-de-lis standing on y = base, h tall: the middle petal, two side petals curling out, a collar and its stem */
      const fleur = (cx, base, h, sc, bend, snapped) => (i, j) => { const ty = base - h, d = j - ty, ph = Math.round(h * .8);
        if (d < 0 || j > base + 1) return false;
        if (d >= ph && d <= ph + 2 && Math.abs(i - cx) <= 4.5 * sc) return true;                                        // the collar
        if (d > ph + 2 && Math.abs(i - cx) <= Math.max(1, 1.4 * sc)) return true;                                       // the stem
        if (d <= ph && Math.abs(i - cx - bend * (1 - d / ph)) <= 4.4 * sc * Math.sin(Math.PI * (d + 1) / (ph + 2))) return true;
        for (const e of [-1, 1]) { if (e === snapped) continue;
          if ((i - cx - e * 4.8 * sc) ** 2 + (j - ty - .72 * h) ** 2 <= 7 * sc * sc) return true;
          if ((i - cx - e * 7.4 * sc) ** 2 + (j - ty - .5 * h) ** 2 <= 2.6 * sc * sc) return true; }
        return false; };
      for (const x0 of [21, 39, 57, 75]) solid(fleur(x0, back(x0) + 1, 11, .6, 0, 0), IN, LINE, .02);                 // the back points, in the crown's own shadow
      solid((i, j) => i > 5 && i < 91 && j >= back(i) && j < top(i) + 1, IN, LINE, .03);                               // the inside of the back
      const pts = [[12, 17, 0, 0], [30, 21, 0, 0], [48, 25, 0, 0], [66, 21, 3, 0], [84, 17, 0, -1]];
      for (const [cx, h, bend, snap] of pts) solid(fleur(cx, top(cx) + 1, h, 1.2, bend, snap), G, LINE, .02);
      solid((i, j) => i >= 4 && i <= 92 && j >= top(i) && j <= bot(i), G, LINE, .02);                                  // the front of the band
      for (let i = 7; i < 90; i++) { if (i % 3 === 0) r(i, top(i) + 2, 1, 1, "#f6e4a8"); if (i % 3 === 1) r(i, bot(i) - 2, 1, 1, "#5a3c0c"); }   // beaded rims
      for (let i = 8; i < 89; i += 1) if ((i + Math.round(2 * Math.sin(i / 2.2))) % 5 === 0) r(i, mid(i) + (i % 2 ? -4 : 4), 1, 1, "#8a6418");  // worn engraving
      /* a stone in a setting: a rim of metal, the stone, four claws and a glint */
      const set = (cx, cy, inside, rim, stone, metal = G) => { solid((i, j) => inside(i - cx, j - cy, rim), metal, LINE, 0); solid((i, j) => inside(i - cx, j - cy, 0), stone, "#120808", 0); };
      const oval = (rx, ry) => (u, v, k) => (u / (rx + k)) ** 2 + (v / (ry + k)) ** 2 <= 1;
      set(48, mid(48), oval(5.2, 4), 1.6, ["#5a0f16", "#a8202c", "#ee6a72"], SILVER); r(46, mid(48) - 2, 2, 1, "#ffd8d8"); r(45, mid(48) - 1, 1, 1, "#ffb0b0");
      for (const [u, v] of [[-6, -4], [6, -4], [-6, 4], [6, 4]]) r(48 + u, mid(48) + v, 1, 1, "#f0f0f6");                // the ring's silver claws
      const tilt = (half) => (u, v, k) => { const c = Math.cos(.38), sn = Math.sin(.38), p = u * c + v * sn, q = -u * sn + v * c; return Math.abs(p) <= half + k && Math.abs(q) <= half + k; };
      set(31, mid(31), tilt(3), 1.4, ["#14304e", "#2a64a0", "#8ac8f0"]); r(30, mid(31) - 2, 1, 1, "#e0f4ff");
      const oct = (rx, ry) => (u, v, k) => Math.abs(u) <= rx + k && Math.abs(v) <= ry + k && Math.abs(u) + Math.abs(v) <= rx + ry - 1.5 + k * 1.4;
      set(65, mid(65) - 1, oct(3.4, 2.6), 1.4, ["#0e3a22", "#21804a", "#8ce0a0"]); r(63, mid(65) - 3, 1, 1, "#e0ffe8");
      r(65, bot(65) - 1, 1, 4, "#c49a36"); r(66, bot(65), 1, 2, "#7a5410");                                         // the earring's hook, through the band
      solid((i, j) => (i - 65) ** 2 + (j - bot(65) - 5) ** 2 <= 5.2, ["#a8a090", "#d8d2c0", "#f6f2e8"], "#3a3428", 0); r(64, bot(65) + 4, 1, 1, "#ffffff");   // and its pearl, hanging
      for (const [x, gone] of [[14, false], [18, true], [22, false]]) { const y = mid(x);
        if (gone) { r(x - 1, y - 1, 3, 3, "#3a2808"); r(x, y, 1, 1, "#1a1004"); r(x - 2, y, 1, 1, "#f0d890"); r(x + 2, y, 1, 1, "#f0d890"); }       // an empty socket and its bent claws
        else { solid((i, j) => (i - x) ** 2 + (j - y) ** 2 <= 3.6, ["#a8a090", "#d8d2c0", "#f6f2e8"], "#3a3428", 0); r(x - 1, y - 1, 1, 1, "#ffffff"); } }
      for (let j = top(79) + 1; j < bot(79); j++) { const x = 79 + ((j * 7) % 3) - 1; r(x - 1, j, 3, 1, hash(x, j) < .5 ? "#6e6e72" : "#8e8e94"); if (hash(j, 9) < .3) r(x + 2, j, 1, 1, "#5a5a5e"); }   // a split, mended with lead
      r(77, mid(79) - 1, 4, 3, "#7a7a80"); r(78, mid(79) - 1, 2, 1, "#b4b4ba");                                          // a blob of the solder
      solid((i, j) => (i - 87) ** 2 + (j - mid(87)) ** 2 <= 2.4, ["#3a0a10", "#6a1420", "#b04050"], "#120406", 0);       // a garnet, small
      for (let i = 5; i < 92; i++) for (let j = bot(i) - 3; j < bot(i); j++) if (hash(i, j + 40) < .3) r(i, j, 1, 1, hash(j, i) < .5 ? "#5a4626" : "#4a3a20");   // coffin grime along the lower edge
      for (const [x, y] of [[38, 0], [57, 1], [25, -1], [72, 0]]) r(x, mid(x) + y, 1, 1, "#5a4626");
      for (const [cx, h, bend] of pts) r(cx + bend - 1, top(cx) + 1 - h + 2, 1, 1, "#fff6c8");                       // light on each point's tip
      r(47, top(48) - 1, 1, 1, "#fff6c8"); r(9, top(9) + 3, 1, 1, "#fff6c8");
    }), 11),   // the empty rows over the points cut off
    rounds: () => art(34, 26, ({ r, solid, box }) => { for (const a of [3, 12, 21]) { solid(box(a, 8, 8, 16, 1), ["#6a4c18", "#a07a30", "#d0a858"], "#2a1c08"); solid(box(a + 1, 2, 6, 8, 3), ["#5a3a24", "#8a5a36", "#b07a4e"], "#1c120a"); r(a + 2, 10, 1, 12, "#ecd08a"); } })
  };

  /* The sheet as eight panels on hinges: four columns, each carried by the one before, each with its lower half hinged
     on its upper. Each panel has the map on its face and plain paper on its back. */
  function folds() {
    const FW = 1290 / 4, FH = 930 / 2, pan = (c, r) => `<div class="pp-pan" data-r="${r}" style="top:${r * FH}px"><i class="f" style="background-position:${-c * FW}px ${-r * FH}px"></i><i class="b"></i><i class="sh"></i><i class="shb"></i></div>`;
    let h = ""; for (let c = 3; c >= 0; c--) h = `<div class="pp-col" data-c="${c}" style="left:${c ? FW : 0}px">${pan(c, 0)}${pan(c, 1)}${h}</div>`; return h;
  }
  function Papers(el, world, sheet, hooks) {
    el.innerHTML = `
      <div class="pp-pack" hidden><div class="pp-find" hidden><div class="pp-in"></div><h2></h2><div class="pp-slots"></div><p role="status"></p></div><div class="pp-bag"><div class="pp-pic" data-p="bag"></div>
        <button class="pp-it" data-o="map" style="left:15%;top:5%;width:30%"><div class="pp-pic" data-p="map"></div><span>Maps</span></button>
        <button class="pp-it" data-o="notes" style="left:43%;top:12%;width:21%"><div class="pp-pic" data-p="notes"></div><span>Notebook</span></button>
        <button class="pp-it" data-o="draw" style="left:60%;top:15%;width:26%"><div class="pp-pic" data-p="draw"></div><span>Sketchbook</span></button>
        <div class="pp-own"></div><div class="pp-marks" hidden><p>Chalk: which mark? Then press <b class="pp-key">Q</b> facing a wall or the floor.</p><div>${["arrow", "cross", "circle", "tally"].map(m => `<button data-m="${m}">${{ arrow: "Arrow", cross: "Cross", circle: "Circle", tally: "Tally" }[m]}</button>`).join("")}</div></div>
        <div class="pp-loop" aria-hidden="true"><div class="pp-pic" data-p="loop"></div><div class="pp-pic pp-arm"></div></div></div></div>
      <div class="pp-map" hidden><div class="pp-mapcase" role="group" aria-label="Open book of four maps"><div class="pp-hold"><div class="pp-sheet"><div class="pp-rise"><div class="pp-folds">${folds()}</div><div class="pp-crease"></div><div class="pp-ways"></div><svg class="pp-spawn-downs" viewBox="0 0 1290 930" aria-hidden="true"></svg>
        <svg class="pp-mark" viewBox="-30 -30 60 60" aria-hidden="true"><path d="M-13 -13L13 13M13 -13L-13 13"/><path class="dir" d="M0 0L25 0M25 0L17 -6M25 0L17 6"/></svg><div class="pp-inn" hidden><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-7 -7L7 7M7 -7L-7 7"/></svg><span>Innocents, 1786</span></div></div><canvas class="pp-low" width="2580" height="1860" hidden></canvas><div class="pp-lay"></div><svg class="pp-ink" viewBox="0 0 1290 930" aria-hidden="true"></svg></div></div>
        <div class="pp-mapnav" role="group" aria-label="Turn map pages"><button class="pp-map-prev" aria-label="Previous floor map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 5l-7 7 7 7"/></svg></button><div class="pp-map-caption"><span class="pp-map-floor" role="status" aria-live="polite">Floor 1</span><small class="pp-map-count">1 / 4</small><small class="pp-map-swipe">Swipe left for next · Right to go back</small></div><button class="pp-map-next" aria-label="Next floor map"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></button></div></div>
        <div class="pp-pen" role="toolbar" aria-label="Mark the map"><button class="pp-pen-go" data-pen="on"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L15.8 4.8a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M13.6 7l3.4 3.4"/></svg><span>Mark the map</span></button><span class="pp-pen-set"><button data-pen="pencil" aria-pressed="true">Pencil</button><button data-pen="red" aria-pressed="false">Red</button><button data-pen="rub" aria-pressed="false">Rub out</button><button data-pen="undo">Undo</button><button data-pen="off" class="pp-pen-done">Done</button></span></div></div>
      <div class="pp-book" hidden><div class="pp-cover">
        <div class="pp-page pp-notes"><textarea aria-label="Your notes" spellcheck="false" maxlength="20000"></textarea></div>
        <div class="pp-page pp-draw" hidden><canvas width="1000" height="700" aria-label="A page to draw on"></canvas><div class="pp-tools"><button data-a="pencil">Pencil</button><button data-a="red">Red</button><button data-a="rub">Eraser</button><button data-a="undo">Undo</button><button data-a="tear">Tear out</button><span class="pp-gap"></span><button data-a="prev" aria-label="Page before">‹</button><span class="pp-no"></span><button data-a="next" aria-label="Next page">›</button></div></div></div></div>
      <div class="pp-dark"></div><p class="pp-off" role="status"></p><h2 class="pp-ask" hidden></h2>
      <button class="pp-close">Put away</button>`;
    const $ = s => el.querySelector(s), bag = $(".pp-pack"), map = $(".pp-map"), hold = $(".pp-hold"), paper = $(".pp-sheet"), mark = $(".pp-mark"), inn = $(".pp-inn"), off = $(".pp-off"), ask = $(".pp-ask"), book = $(".pp-book"), text = $("textarea"), cv = $(".pp-draw canvas"), c = cv.getContext("2d"), shut = $(".pp-close");
    el.querySelectorAll("[data-p]").forEach(d => d.append(pics[d.dataset.p]()));
    let open = null, z = 1, homeZ = 1, x = 0, y = 0, pageDrag = 0, swipe = null, flip = null, tool = "pencil", page = 0, line = null, closing = 0, mx = innerWidth / 2, my = innerHeight / 2, lx = mx, ly = my;
    let data = { text: "", pages: Array.from({ length: PAGES }, () => []) };
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d.text === "string" && Array.isArray(d.pages)) { data.text = d.text; d.pages.slice(0, PAGES).forEach((p, i) => { if (Array.isArray(p)) data.pages[i] = p.filter(s => s && Array.isArray(s.p)); }); } } catch (e) {}
    text.value = data.text; let later = 0; const save = () => { clearTimeout(later); later = 0; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }, keep = () => { clearTimeout(later); later = setTimeout(save, 300); };
    addEventListener("pagehide", () => { if (later) save(); });
    text.oninput = () => { data.text = text.value; keep(); };
    addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; }); addEventListener("pointerdown", e => { mx = e.clientX; my = e.clientY; });

    /* ---- the map ---- */
    const PW = 1290, PH = 930;                               // the sheet's size on screen at 1:1
    // map/floor1.svg includes the marked survey, its legend and a paper margin. Keep markers on that same drawing.
    const BASE = { x: -24, y: -48, w: 1338, h: 1002 };
    const rawSheet = (a, b) => [(a - sheet.x) / sheet.w * PW, (b - sheet.y) / sheet.h * PH];
    const onSheet = (a, b) => { const [x, y] = rawSheet(a, b); return open === "choose" ? [x, y] : [(x - BASE.x) / BASE.w * PW, (y - BASE.y) / BASE.h * PH]; };
    // The spawn selector keeps the original full-screen survey and its pre-book connection overlay.
    const spawnDowns = $(".pp-spawn-downs"), spawnWays = [...(world.levels && world.levels[0].downs || [])];
    if (world.ramp && world.ramp.top) spawnWays.push({ x: world.ramp.top[0], y: world.ramp.top[1] });
    spawnDowns.innerHTML = spawnWays.map(s => { const [x, y] = rawSheet(s.x * world.scale, s.y * world.scale); return `<g transform="translate(${x} ${y})"><circle r="6.5" fill="#efe5c8"/><circle r="5" fill="none" stroke="#1e3a5a" stroke-width="2"/><circle r="1.8" fill="#1e3a5a"/></g>`; }).join("");
    /* ---- unfolding it ----
       Ric, 2026-12-01: "make the unfolding of the map like its actually unfolding start with it in the middle and make
       the animation smooth and realistic". The sheet is a packet in the middle of the screen, a quarter wide and half
       high: the fan opens a quarter at a time, each swinging out on its hinge from the one before (so the last are
       carried by the first, as paper is), then the lower half swings down. The paper is kept centred on the screen as
       it grows, faces turned away from the light are darker, and the back of the paper shows while a fold is past
       upright. Times in seconds, each hinge eased in and out. */
    const cols = [...el.querySelectorAll(".pp-col")], lows = [...el.querySelectorAll('.pp-pan[data-r="1"]')], rise = $(".pp-rise"), FW = PW / 4, FH = PH / 2, UNF = 1.75;
    const ease = v => v <= 0 ? 0 : v >= 1 ? 1 : v < .5 ? 4 * v * v * v : 1 - Math.pow(2 - 2 * v, 3) / 2, stage = (t, a, b) => ease((t - a) / (b - a));
    let uf = -1, foldBeat = 0;
    const foldBeats = [.2, .5, .8, 1.18];
    function fold(t) {
      const A = [0, 178 * (1 - stage(t, .2, .7)), -178 * (1 - stage(t, .5, 1)), 178 * (1 - stage(t, .8, 1.3))], B = -178 * (1 - stage(t, 1.18, UNF)), rad = Math.PI / 180;
      let g = 0, x = FW, lo = 0, hi = FW; const cosB = Math.cos(B * rad), down = (1 - Math.abs(cosB)) * .5;
      cols.forEach((c, k) => { if (k) { c.style.transform = `rotateY(${A[k]}deg)`; g += A[k]; x += FW * Math.cos(g * rad); lo = Math.min(lo, x); hi = Math.max(hi, x); }
        const sh = (1 - Math.abs(Math.cos(g * rad))) * .55; for (const s of c.querySelectorAll(':scope > .pp-pan .sh, :scope > .pp-pan .shb')) s.style.opacity = sh.toFixed(3); });
      for (const p of lows) { p.style.transform = `rotateX(${B}deg)`; for (const s of p.querySelectorAll(".sh,.shb")) s.style.opacity = Math.min(.7, +s.style.opacity + down).toFixed(3); }
      const h = FH + FH * Math.max(0, cosB), k0 = stage(t, 0, .2);
      rise.style.transform = `translate(${PW / 2 - (lo + hi) / 2}px,${PH / 2 - h / 2}px) scale(${.9 + .1 * k0})`; rise.style.opacity = k0.toFixed(3);
    }
    function flat() { uf = -1; for (const c of cols) c.style.transform = ""; for (const p of lows) p.style.transform = ""; for (const s of el.querySelectorAll(".pp-pan .sh,.pp-pan .shb")) s.style.opacity = 0; rise.style.transform = rise.style.opacity = ""; map.classList.add("flat"); mapCase.classList.remove("turn-next", "turn-prev"); }
    function unfold() { map.classList.remove("flat", "out"); foldBeat = 0; if (matchMedia("(prefers-reduced-motion:reduce)").matches) { if (hooks.sound) hooks.sound("paper-fold"); return flat(); } uf = 0; fold(0); }
    const entranceMarks = [];
    for (const e of world.entrances) { const b = document.createElement("button"); b.className = "pp-way"; b.innerHTML = "<i></i><span></span>"; b.lastChild.textContent = e.name; b.setAttribute("aria-label", e.name); b.onclick = () => { if (open === "choose") hooks.enter(e.id); }; $(".pp-ways").append(b); entranceMarks.push({ b, e }); }
    function positionEntrances() { for (const { b, e } of entranceMarks) { const [a, d] = onSheet(e.px, e.py); b.style.left = a + "px"; b.style.top = d + "px"; b.classList.toggle("left", a > PW * .8 || e.id === "catacombes"); } }
    const viewBox = () => { const r = hold.getBoundingClientRect(); return { left: r.left, top: r.top, w: r.width || innerWidth, h: r.height || innerHeight }; };
    const place = () => { paper.style.transform = `translate(${x + pageDrag}px,${y}px) scale(${z})`; paper.style.setProperty("--k", 1 / Math.pow(z, .8)); };
    function frameMap() { if (open === "choose") { z = Math.min(1.15, Math.max(.34, Math.min(innerWidth * .94 / PW, innerHeight * .74 / PH))); if (innerWidth < 700) z = .37; homeZ = .22; x = (innerWidth - PW * z) / 2; if (innerWidth < 700) x = innerWidth / 2 - PW * z * .554; y = (innerHeight - PH * z) / 2 + 14; place(); return; } const v = viewBox(); homeZ = Math.min(1.15, v.w * .96 / PW, v.h * .94 / PH); z = homeZ; x = (v.w - PW * z) / 2; y = (v.h - PH * z) / 2; place(); }
    function keepIn() { const v = viewBox(), m = open === "choose" ? 120 : Math.min(80, v.w * .2, v.h * .2); x = Math.min(v.w - m, Math.max(m - PW * z, x)); y = Math.min(v.h - m, Math.max(m - PH * z, y)); }
    function spot(p) { return onSheet(p.x * world.scale, p.y * world.scale); }
    const P = new Map();
    // Some phones report mouse pointers after a touchstart; follow the same touch mode the game's buttons use.
    const finger = e => e.pointerType === "touch" || (e.pointerType === "mouse" && document.body && document.body.classList.contains("touch"));
    function beginSwipe(e, rail) {
      if (P.size > (rail ? 0 : 1)) { swipe = null; pageDrag = 0; place(); return; }
      if (!finger(e) || flip || open !== "map" || inking || !map.classList.contains("flat") || (!rail && z > homeZ * 1.04)) return;
      swipe = { id: e.pointerId, x: e.clientX, y: e.clientY, mode: null };
    }
    function moveSwipe(e) {
      if (!swipe || swipe.id !== e.pointerId) return false; const dx = e.clientX - swipe.x, dy = e.clientY - swipe.y;
      if (!swipe.mode && Math.hypot(dx, dy) > 8) { if (Math.abs(dx) < Math.abs(dy) * 1.2) { swipe = null; pageDrag = 0; place(); return false; } swipe.mode = "turn"; }
      pageDrag = Math.max(-48, Math.min(48, dx * .3)); place(); return true;
    }
    function finishSwipe(e, cancelled) {
      if (!swipe || swipe.id !== e.pointerId) return; const s = swipe, dx = e.clientX - s.x, dy = e.clientY - s.y;
      swipe = null; pageDrag = 0; place(); if (!cancelled && s.mode === "turn" && Math.abs(dx) >= Math.max(44, Math.min(80, viewBox().w * .18)) && Math.abs(dx) > Math.abs(dy) * 1.4) turnMap(dx < 0 ? 1 : -1);
    }
    hold.onpointerdown = e => { if (flip) return; if (e.target.closest(".pp-way") && open === "choose") return; if (inking && !P.size && e.button === 0 && map.classList.contains("flat")) penDown(e); else if (pen1) penStop(true); P.set(e.pointerId, [e.clientX, e.clientY]); beginSwipe(e, false); try { hold.setPointerCapture(e.pointerId); } catch (_) {} };
    hold.onpointermove = e => { const a = P.get(e.pointerId); if (!a) return; if (pen1 && pen1.id === e.pointerId) { a[0] = e.clientX; a[1] = e.clientY; return penMove(e); } if (P.size === 1 && moveSwipe(e)) { a[0] = e.clientX; a[1] = e.clientY; return; } const gap = () => { const n = [...P.values()]; return Math.hypot(n[0][0] - n[1][0], n[0][1] - n[1][1]); }, two = P.size === 2, g = two ? gap() : 0; x += (e.clientX - a[0]) / P.size; y += (e.clientY - a[1]) / P.size; a[0] = e.clientX; a[1] = e.clientY; if (two && g) { const n = [...P.values()]; zoom((n[0][0] + n[1][0]) / 2, (n[0][1] + n[1][1]) / 2, gap() / g); } keepIn(); place(); };
    hold.onpointerup = e => { if (pen1 && pen1.id === e.pointerId) penStop(); P.delete(e.pointerId); finishSwipe(e, false); };
    hold.onpointercancel = e => { if (pen1 && pen1.id === e.pointerId) penStop(); P.delete(e.pointerId); finishSwipe(e, true); };
    hold.addEventListener("contextmenu", e => { if (inking) e.preventDefault(); });
    function zoom(px, py, k) { const v = viewBox(), o = z; px -= v.left; py -= v.top; z = Math.max(homeZ, Math.min(3.2, z * k)); x = px - (px - x) * z / o; y = py - (py - y) * z / o; keepIn(); place(); }
    hold.addEventListener("wheel", e => { e.preventDefault(); zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * .0014)); }, { passive: false });

    /* Paper light follows the mouse on PC and stays centred on mobile, leaving fingers free to turn pages. */
    const arm = $(".pp-arm"), armPics = {}; let shown = null;
    function tick(dt = .016, p = world.me) {
      if (!open) return; if (open === "search") { look(p); if (!open) return; }
      if (uf >= 0 && (open === "map" || open === "choose")) { uf += Math.min(dt, 1 / 30); if (!map.classList.contains("out")) while (foldBeat < foldBeats.length && uf >= foldBeats[foldBeat]) { foldBeat++; if (hooks.sound) hooks.sound("paper-fold"); } if (uf >= UNF) flat(); else fold(uf); }
      if (flip) { flip.t += Math.max(0, dt); const q = ease(Math.min(1, flip.t / .65)); flip.leaf.style.transform = `rotateY(${flip.dir * -180 * q}deg)`; if (flip.t >= .65) clearFlip(); }
      if (shown !== p.arm) { shown = p.arm; arm.textContent = ""; if (p.arm && pics[p.arm]) { arm.append(armPics[p.arm] || (armPics[p.arm] = pics[p.arm]())); } } /* the light in the papers' own measure: they share the screen with the crown's key while you copy it, and a pointer off them (on the key) leaves the light in their middle */
      const R = el.getBoundingClientRect(), mobile = !!(document.body && document.body.classList.contains("touch")), wide = mx < R.left || mx > R.right || my < R.top || my > R.bottom;
      const tx = mobile ? R.width / 2 : (wide ? R.left + R.width / 2 : mx) - R.left, ty = mobile ? R.height / 2 : (wide ? R.top + R.height / 2 : my) - R.top;
      const k = 1 - Math.exp(-dt * 9); if (mobile) { lx = tx; ly = ty; } else { lx += (tx - lx) * k; ly += (ty - ly) * k; } el.style.setProperty("--mx", lx + "px"); el.style.setProperty("--my", ly + "px");
      if (open === "map" || open === "choose") { const v = viewBox(); map.style.setProperty("--map-mx", (mobile ? v.w / 2 : lx + R.left - v.left) + "px"); map.style.setProperty("--map-my", (mobile ? v.h / 2 : ly + R.top - v.top) + "px"); }
      const light = open === "choose" ? 1 : world.lightOf(p); el.style.setProperty("--light", light.toFixed(3)); el.classList.toggle("unlit", light < .05);
      if (open !== "map" || floor) inn.hidden = true;
      if (open !== "map") { off.textContent = open === "pack" && light < .05 ? (world.held(p) || p.charge > 0 ? "You can't see a thing with the light off." : "You can't see a thing. The batteries are in there somewhere.") : ""; off.classList.remove("gone"); mark.style.display = "none"; return; }
      if (floor) { mark.style.display = "none"; off.textContent = ""; off.classList.remove("gone"); layTick(); return; }
      /* the King's Crown: the archivist pencilled the Innocents' wall on his map (Ric, 2026-12-03: "it's impossible to
         figure out where the ossuary is"; the whole sheet is the ossuary, so "the wall of the Innocents" alone named nowhere) */
      const wall = hooks.crownWall && hooks.crownWall(); inn.hidden = !wall; if (wall) { const [a, b] = spot({ x: wall[0], y: wall[1] }); inn.style.left = a + "px"; inn.style.top = b + "px"; }
      const on = !world.offMap(p); mark.style.display = on ? "" : "none"; off.textContent = on ? (p.level ? "You are on a lower floor." : "") : "You're off the map."; off.classList.toggle("gone", !on);
      if (on) { const [a, b] = spot(p); mark.style.left = a + "px"; mark.style.top = b + "px"; mark.querySelector(".dir").style.transform = `rotate(${p.look}rad)`; }
    }

    /* ---- the other floors (KINGS-CROWN.md; Ric, 2026-12-03: "everyone will have access to all the maps off rip. but
       they only show entrences and exits they do not show where you are except for on floor 1") ----
       Floors 2 to 4 from map/floors.js, drawn once each into the same 1290 by 930 the marked base sheet takes and
       printed onto the same spread, so they are dragged
       and zoomed as it is: the tunnels in ink, the shafts up as rings and down as rings with a dot, and on floor 2 the
       inspectors' passages with the streets they run under. Never where you are. On floor 2, the gravediggers' map,
       once put together, lies over it to be lined up (crown.js), and once lined up, its crossing is marked in red. */
    const FLOORS = root.CATACOMBS_FLOORS || [], low = $(".pp-low"), lay2 = $(".pp-lay"), nav = $(".pp-mapnav"), mapCase = $(".pp-mapcase"), prevMap = $(".pp-map-prev"), nextMap = $(".pp-map-next"), textures = new Map([[0, 'url("map/floor1.svg")']]); let floor = 0;
    /* the book's cover, nine-sliced by index.html (.pp-mapcase): leather, a stitched edge and brass corners, in the
       backpack's pixels. Twelve of them a corner; the stitches repeat every three so the edges tile. */
    try { mapCase.style.setProperty("--cover", `url("${art(36, 36, ({ r, solid, box }) => { solid(box(0, 0, 36, 36, 3), LEATHER, "#120b07", .04);
      for (let k = 6; k < 30; k += 3) { r(k, 3, 2, 1, "#c29a62"); r(k, 32, 2, 1, "#c29a62"); r(3, k, 1, 2, "#c29a62"); r(32, k, 1, 2, "#c29a62"); }
      for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]]) solid((i, j) => { const u = a ? 35 - i : i, v = b ? 35 - j : j; return u + v < 9 && u >= 0 && v >= 0 && !(u + v < 2); }, ["#6a4c18", "#a07a30", "#d0a858"], "#2a1c08", 0);
    }).toDataURL()}")`); } catch (e) {}
    const fit = F => { const bw = F.box[2] - F.box[0], bh = F.box[3] - F.box[1], k = Math.min(PW / bw, PH / bh); return { k, x0: (PW - bw * k) / 2, y0: (PH - bh * k) / 2 }; };
    const toSheet = (F, x, y) => { const f = fit(F); return [f.x0 + (x - F.box[0]) * f.k, f.y0 + (y - F.box[1]) * f.k]; };
    function drawLow(F) {
      const g = low.getContext("2d"), f = fit(F), K = 2; g.setTransform(1, 0, 0, 1, 0, 0); g.fillStyle = "#cdbd98"; g.fillRect(0, 0, low.width, low.height); g.fillStyle = "#ddd0ae"; g.fillRect(f.x0 * K, f.y0 * K, (F.box[2] - F.box[0]) * f.k * K, (F.box[3] - F.box[1]) * f.k * K);
      const rows = F.rows.split(";"), px = F.res * f.k * K, ink = (dx, dy, col) => { g.fillStyle = col; rows.forEach((s, j) => { if (!s) return; let at = 0, o = false; for (const n of s.split(",").map(Number)) { if (o) g.fillRect(f.x0 * K + at * px + dx, f.y0 * K + j * px + dy, n * px + .6, px + .6); at += n; o = !o; } }); };
      for (const [dx, dy] of [[-1.6, 0], [1.6, 0], [0, -1.6], [0, 1.6]]) ink(dx, dy, "#4a321c"); ink(0, 0, "#efe5c8");
      g.setTransform(K, 0, 0, K, 0, 0);
      for (const w of F.ways) { const [a, b] = toSheet(F, ...w.a), [c, d] = toSheet(F, ...w.b), ang = Math.atan2(d - b, c - a), up = Math.abs(ang) > Math.PI / 2; g.save(); g.translate((a + c) / 2, (b + d) / 2); g.rotate(up ? ang + Math.PI : ang); g.font = 'italic 11px "Jacques Francois",Georgia,serif'; g.fillStyle = "#4a120d"; g.textAlign = "center"; g.fillText(w.name, 0, -6); g.restore(); }
      for (const [x, y] of F.ups) { const [a, b] = toSheet(F, x, y); g.strokeStyle = "#5f1812"; g.lineWidth = 2; g.beginPath(); g.arc(a, b, 5, 0, 6.283); g.stroke(); }
      for (const [x, y] of F.downs) { const [a, b] = toSheet(F, x, y); g.strokeStyle = "#1e3a5a"; g.lineWidth = 2; g.beginPath(); g.arc(a, b, 5, 0, 6.283); g.stroke(); g.fillStyle = "#1e3a5a"; g.beginPath(); g.arc(a, b, 1.8, 0, 6.283); g.fill(); }
      g.font = '15px "Jacques Francois",Georgia,serif'; g.fillStyle = "#3a2c1e"; g.textAlign = "left"; g.fillText(`Floor ${F.L + 1}`, 18, 26); g.font = 'italic 11px "Jacques Francois",Georgia,serif'; g.fillText("rings: ways up · rings with a dot: ways down", 18, 42);
    }
    function showFloor(n, quiet) {
      n = Math.max(0, Math.min(3, n | 0)); const F = FLOORS.find(q => q.L === n); if (n && !F) n = 0; if (!quiet && n === floor) return;
      const dir = n > floor ? 1 : -1, old = !quiet && open === "map" ? paperCopy() : null; clearFlip();
      penStop(); P.clear(); swipe = null; pageDrag = 0; floor = n; mapCase.setAttribute("aria-label", open === "choose" ? "Choose an entrance" : "Open book of four maps"); nav.hidden = open === "choose" || !FLOORS.length;
      prevMap.disabled = floor === 0; nextMap.disabled = floor === 3 || !FLOORS.length;
      $(".pp-map-floor").textContent = `Floor ${floor + 1}`; $(".pp-map-count").textContent = `${floor + 1} of 4`; mapCase.style.setProperty("--done", floor);   // the pages turned stand at the left edge
      $(".pp-map-swipe").textContent = floor === 0 ? "Swipe, or tap the corner, for Floor 2" : floor === 3 ? "Swipe right, or tap the corner, for Floor 3" : "Swipe or tap a corner to turn";
      if (!textures.has(floor)) { drawLow(F); textures.set(floor, `url("${low.toDataURL("image/png")}")`); }
      for (const f of el.querySelectorAll(".pp-pan .f")) f.style.backgroundImage = open === "choose" ? 'url("map/sheet.jpg")' : textures.get(floor);
      spawnDowns.hidden = open !== "choose"; low.hidden = true; rise.style.visibility = ""; $(".pp-ways").style.visibility = floor ? "hidden" : ""; inn.hidden = !!floor;
      layBuild(); inkPaint(); if (!quiet) { frameMap(); flat(); if (old) { tick(0); flipPage(old, paperCopy(), dir); } }
    }
    /* Ric's correction, 2026-12-03: an OPEN book and pages that flip, not a framed folding sheet. Each map spans the
       facing pages. A real two-sided leaf hinges at their centre; old/new maps and pencil are copied onto its faces.
       The spawn selector alone keeps its old folding animation. All of this is local UI, never world state. */
    function paperCopy(source = paper) { const copy = source.cloneNode(true), src = [...source.querySelectorAll("canvas")], dest = [...copy.querySelectorAll("canvas")];
      src.forEach((c, i) => { if (!c.hidden && dest[i]) dest[i].getContext("2d").drawImage(c, 0, 0); }); const lowCopy = copy.querySelector(".pp-low"); if (lowCopy) lowCopy.remove(); copy.setAttribute("aria-hidden", "true"); copy.setAttribute("inert", ""); return copy; }
    function clearFlip() { if (flip) { flip.leaf.remove(); flip.stay.remove(); } flip = null; mapCase.classList.remove("turning", "turn-next", "turn-prev"); }
    function flipPage(old, next, dir) {
      if (hooks.sound) hooks.sound("page-turn"); if (matchMedia("(prefers-reduced-motion:reduce)").matches) return;
      const v = viewBox(), leaf = document.createElement("div"); leaf.className = "pp-leaf"; leaf.setAttribute("aria-hidden", "true"); leaf.style.left = dir > 0 ? "50%" : "0"; leaf.style.transformOrigin = dir > 0 ? "0 50%" : "100% 50%";
      for (const [kind, copy, shift] of [["front", old, dir > 0 ? -v.w / 2 : 0], ["back", next, dir > 0 ? 0 : -v.w / 2]]) {
        const face = document.createElement("div"), view = document.createElement("div"); face.className = "pp-leaf-" + kind; view.className = "pp-leaf-view"; view.style.width = v.w + "px"; view.style.height = v.h + "px"; view.style.left = shift + "px"; view.append(copy); face.append(view); leaf.append(face);
      }
      const stay = document.createElement("div"), stillView = document.createElement("div"); stay.className = "pp-leaf-stay"; stay.style.left = dir > 0 ? "0" : "50%"; stay.setAttribute("aria-hidden", "true");
      stillView.className = "pp-leaf-view"; stillView.style.width = v.w + "px"; stillView.style.height = v.h + "px"; stillView.style.left = dir > 0 ? "0" : -v.w / 2 + "px"; stillView.append(paperCopy(old)); stay.append(stillView);
      hold.append(stay, leaf); mapCase.classList.add("turning", dir > 0 ? "turn-next" : "turn-prev"); flip = { leaf, stay, dir, t: 0 };
    }
    function turnMap(dir) { if (flip || open !== "map" || floor + dir < 0 || floor + dir > 3 || !FLOORS.length) return false; showFloor(floor + dir); return true; }
    prevMap.onclick = () => turnMap(-1); nextMap.onclick = () => turnMap(1);
    // The bottom edge is always a page-turn area, including when the map itself is zoomed or panned.
    const railTouches = new Set();
    nav.onpointerdown = e => { if (flip || !finger(e) || e.target.closest("button")) return; railTouches.add(e.pointerId); if (railTouches.size > 1) { swipe = null; pageDrag = 0; place(); return; } beginSwipe(e, true); try { nav.setPointerCapture(e.pointerId); } catch (_) {} };
    nav.onpointermove = e => { if (railTouches.size === 1) moveSwipe(e); };
    nav.onpointerup = e => { railTouches.delete(e.pointerId); finishSwipe(e, false); };
    nav.onpointercancel = e => { railTouches.delete(e.pointerId); finishSwipe(e, true); };
    nav.addEventListener("keydown", e => { if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return; e.preventDefault(); e.stopPropagation(); turnMap(e.key === "ArrowRight" ? 1 : -1); });
    addEventListener("resize", () => { if (open === "map" || open === "choose") { clearFlip(); penStop(); railTouches.clear(); P.clear(); swipe = null; pageDrag = 0; frameMap(); } });
    /* the gravediggers' map over floor 2: dragged, turned a quarter at a time, settling when it lies on the real ground */
    let gl = null;
    function layBuild() {
      lay2.textContent = ""; gl = null; if (floor !== 1 || !hooks.crownMap) return; const G = hooks.crownMap(); if (!G) return; const F = FLOORS.find(q => q.L === 1), f = fit(F);
      if (G.lined) { const [a, b] = toSheet(F, ...G.cut.tomb); lay2.innerHTML = `<svg class="pp-x" viewBox="-12 -12 24 24" style="left:${a}px;top:${b}px"><path d="M-8 -8L8 8M8 -8L-8 8"/></svg>`; return; }
      const size = G.cut.size * f.k, c = hooks.crownSheet(400); c.className = "pp-g"; c.style.width = c.style.height = size + "px"; const turn = document.createElement("button"); turn.className = "pp-turn"; turn.textContent = "Turn"; lay2.append(c, turn);
      gl = { c, turn, size, F, x: PW / 2, y: PH / 2, q: 0, id: G.id }; place2();
      c.onpointerdown = e => { e.stopPropagation(); e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (_) {} gl.drag = [e.clientX, e.clientY]; };
      c.onpointermove = e => { if (!gl.drag) return; gl.x += (e.clientX - gl.drag[0]) / z; gl.y += (e.clientY - gl.drag[1]) / z; gl.drag = [e.clientX, e.clientY]; place2(); };
      c.onpointerup = c.onpointercancel = () => { if (!gl || !gl.drag) return; gl.drag = null; settle(); };
      turn.onpointerdown = e => e.stopPropagation(); turn.onclick = e => { e.stopPropagation(); gl.q = (gl.q + 1) % 4; place2(); settle(); };
    }
    function place2() { if (!gl) return; gl.c.style.left = gl.x - gl.size / 2 + "px"; gl.c.style.top = gl.y - gl.size / 2 + "px"; gl.c.style.transform = `rotate(${gl.q * 90}deg)`; gl.turn.style.left = gl.x + gl.size / 2 + 6 + "px"; gl.turn.style.top = gl.y - gl.size / 2 + "px"; }
    function settle() { const f = fit(gl.F), x = gl.F.box[0] + (gl.x - f.x0) / f.k, y = gl.F.box[1] + (gl.y - f.y0) / f.k; hooks.crownLine(gl.id, x, y, gl.q, ok => { if (ok) { if (hooks.sound) hooks.sound("paper-fold"); layBuild(); } }); }
    function layTick() { if (floor === 1 && hooks.crownMap) { const G = hooks.crownMap(), has = !!G, lined = G && G.lined; if ((has && !lined) !== !!gl || (lined && !lay2.querySelector(".pp-x"))) layBuild(); } }

    /* ---- your own pencil on the map (Ric, 2026-12-03: "Mobile and pc need an option to mark your map"; asked how, he
       chose a pencil drawn freely, kept "only for this game") ----
       Mark the map puts the pencil out: one finger or the left button draws, two fingers or the right button still move
       and zoom the map. Rub out takes away a whole line it touches, Undo takes back the last line or rubbing. Each floor's
       map keeps its own lines, in the sheet's own measure so they move and zoom with it, and they are kept for the game
       you are in (world.game) and nothing else: a new game, or another server, starts with a clean map. They are the
       player's own pencil on their own paper, so they are not the world's and go through no act. */
    const ink = $(".pp-ink"), pen = $(".pp-pen"), NS = "http://www.w3.org/2000/svg"; let inking = false, penTool = "pencil", pen1 = null, inkOf = { game: null };
    const inkGame = () => { if (inkOf.game !== world.game) inkOf = { game: world.game, f: [[], [], [], []], undo: [] }; return inkOf; }, inks = () => inkGame().f[floor] || (inkOf.f[floor] = []);
    const onPaper = e => { const r = paper.getBoundingClientRect(); return [Math.round((e.clientX - r.left) / z * 10) / 10, Math.round((e.clientY - r.top) / z * 10) / 10]; };
    function inkD(p) { let d = `M${p[0]} ${p[1]}`; if (p.length < 4) return d + "l.1 0"; for (let i = 2; i + 3 < p.length; i += 2) d += `Q${p[i]} ${p[i + 1]} ${(p[i] + p[i + 2]) / 2} ${(p[i + 1] + p[i + 3]) / 2}`; return d + `L${p[p.length - 2]} ${p[p.length - 1]}`; }
    function inkLine(s) { const e = document.createElementNS(NS, "path"); e.setAttribute("d", inkD(s.p)); e.setAttribute("class", s.t); s.el = e; return e; }
    function inkPaint() { ink.textContent = ""; for (const s of inks()) ink.append(inkLine(s)); }
    function rubAt(q) { const L = inks(), reach = 14 / Math.pow(z, .8); for (let i = L.length - 1; i >= 0; i--) { const p = L[i].p; for (let k = 0; k < p.length; k += 2) if (Math.hypot(p[k] - q[0], p[k + 1] - q[1]) < reach) { inkOf.undo.push({ f: floor, s: L[i], i }); L.splice(i, 1); inkPaint(); break; } } }
    function penDown(e) { const q = onPaper(e); pen1 = { id: e.pointerId }; if (penTool === "rub") return rubAt(q); pen1.s = { t: penTool, p: q }; inks().push(pen1.s); inkOf.undo.push({ f: floor, s: pen1.s }); ink.append(inkLine(pen1.s)); if (hooks.sound) hooks.sound("pencil"); }
    function penMove(e) { const q = onPaper(e); if (penTool === "rub") return rubAt(q); const p = pen1.s.p; if (Math.hypot(q[0] - p[p.length - 2], q[1] - p[p.length - 1]) < 1.6 / z) return; p.push(q[0], q[1]); pen1.s.el.setAttribute("d", inkD(p)); }
    /* a second finger landing means the map is being moved: a line only just begun was the first finger of that */
    function penStop(moved) { const s = pen1 && pen1.s; pen1 = null; if (!moved || !s || s.p.length > 12) return; const L = inks(), i = L.indexOf(s); if (i >= 0) L.splice(i, 1); const u = inkOf.undo; if (u.length && u[u.length - 1].s === s) u.pop(); inkPaint(); }
    function penBar() { map.classList.toggle("inking", inking); for (const b of pen.querySelectorAll("[aria-pressed]")) b.setAttribute("aria-pressed", b.dataset.pen === penTool ? "true" : "false"); }
    pen.addEventListener("pointerdown", e => e.stopPropagation());
    pen.addEventListener("click", e => { const b = e.target.closest("[data-pen]"); if (!b) return; const d = b.dataset.pen;
      if (d === "on" || d === "off") inking = d === "on"; else if (d === "undo") { const u = inkGame().undo.pop(); if (u) { const L = inkOf.f[u.f]; if (u.i == null) { const i = L.indexOf(u.s); if (i >= 0) L.splice(i, 1); } else L.splice(Math.min(u.i, L.length), 0, u.s); if (u.f !== floor) showFloor(u.f, true); inkPaint(); } } else penTool = d;
      penBar(); });

    /* ---- the books ---- */
    function show() { const d = open === "draw"; $(".pp-notes").hidden = d; $(".pp-draw").hidden = !d; $(".pp-tools").hidden = !!viewing; for (const b of el.querySelectorAll("[data-a]")) if (["pencil", "red", "rub"].includes(b.dataset.a)) b.setAttribute("aria-pressed", b.dataset.a === tool); $(".pp-no").textContent = `${page + 1} of ${PAGES}`; paint(); }
    function stroke(s) {
      const p = s.p;
      c.beginPath(); c.moveTo(p[0], p[1]); if (p.length < 4) c.lineTo(p[0] + .1, p[1]); for (let i = 2; i + 3 < p.length; i += 2) c.quadraticCurveTo(p[i], p[i + 1], (p[i] + p[i + 2]) / 2, (p[i + 1] + p[i + 3]) / 2); if (p.length >= 4) c.lineTo(p[p.length - 2], p[p.length - 1]); c.stroke();
    }
    function paint() { c.clearRect(0, 0, cv.width, cv.height); for (const s of viewing ? viewing.pic : data.pages[page]) stroke(s); c.globalCompositeOperation = "source-over"; }
    /* Where the pointer is on the page. The canvas is fitted inside its box (object-fit: contain), so the drawing
       can be narrower or shorter than the box; measured against the box, a mark at the edge landed an inch in
       toward the middle (Ric, 2026-11-30). Measure against the picture itself. */
    const at = e => { const r = cv.getBoundingClientRect(), k = Math.min(r.width / 1000, r.height / 700), x0 = r.left + (r.width - 1000 * k) / 2, y0 = r.top + (r.height - 700 * k) / 2; return [Math.round((e.clientX - x0) / k), Math.round((e.clientY - y0) / k)]; };
    let pencilAt = 0;
    cv.onpointerdown = e => { if (e.button || viewing) return; try { cv.setPointerCapture(e.pointerId); } catch (_) {} line = { t: tool, p: at(e), id: e.pointerId }; data.pages[page].push(line); if (hooks.sound && tool !== "rub") hooks.sound("pencil"); pencilAt = Date.now(); paint(); };
    cv.onpointermove = e => { if (!line || e.pointerId !== line.id) return; const [a, b] = at(e), p = line.p; if (Math.hypot(a - p[p.length - 2], b - p[p.length - 1]) > 2.5) { p.push(a, b); if (hooks.sound && tool !== "rub" && Date.now() - pencilAt > 300) { hooks.sound("pencil"); pencilAt = Date.now(); } paint(); } };
    cv.onpointerup = cv.onpointercancel = e => { if (line && e.pointerId === line.id) { delete line.id; line = null; keep(); } };
    el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; if (dragged) { dragged = false; return; } if (b.dataset.o) return take(b.dataset.o);
      if (b.dataset.k) { if (e.detail === 0) take1(+b.dataset.k); return; } if (open === "search" && b.dataset.t) return;
      if (b.dataset.t) { const t = world.me.bag.find(q => q.id === b.dataset.t); if (!t) return; if (t.what === "page") { viewing = t; return openUp("draw"); } if (t.what === "chalk") { marksRow.hidden = false; for (const m of marksRow.querySelectorAll("[data-m]")) m.setAttribute("aria-pressed", m.dataset.m === world.me.mark); return; } return hooks.use(t); }
      if (b.dataset.a === "tear") { if (viewing) return; const s = data.pages[page]; if (!s.length) return hooks.say("There's nothing on this page."); if (!hooks.tear(s.slice())) return; if (hooks.sound) hooks.sound("paper-tear"); data.pages[page] = []; keep(); show(); return; } const a = b.dataset.a; if (!a) return; if (a === "undo") { data.pages[page].pop(); keep(); } else if (a === "prev") page = (page + PAGES - 1) % PAGES; else if (a === "next") page = (page + 1) % PAGES; else tool = a; show(); if (hooks.sound && ["prev", "next"].includes(a)) hooks.sound("page-turn"); });
    /* Take something out of the pack. */
    function take(o) { if (open !== "pack") return; if (o === "cells") { hooks.cells(); return; } openUp(o); }
    /* What he carries besides the map, the books and the batteries (`bag` in core.js): drawn in the front of the
       pack. A tap uses it; dragged off the pack, it is put down at his feet (Ric, 2026-11-30: "Drag it out of the
       pack"). The weapon on its loop can be dragged off the same way. */
    const own = $(".pp-own"), marksRow = $(".pp-marks"), NAME = { kit: "First aid kit", chalk: "Chalk", page: "A torn-out page", bone: "A bone", skull: "A skull", can: "A tin can", bottle: "A bottle", crowbar: "Crowbar", pick: "Quarryman's pick", knife: "Knife", bar: "Iron bar", bat: "Baseball bat", sledge: "Sledgehammer", pistol: "Pistol", rifle: "Bolt-action rifle", revolver: "Revolver", rounds: "Rounds", cup: "A gold cup", cross: "A cross", totem: "A totem", cells: "Batteries", matches: "Matches", candle: "A candle", oil: "Lamp oil", lantern: "Oil lantern", headlamp: "Headlamp",
      letter: "The archivist's letter", confession: "The confession", note: "Jacques's note", scrap: "The scrap", piece: "Map piece", gmap: "The gravediggers' map", crown: "The King's Crown" };
    /* how much is left in a light, in words (as the kit's is), and whether it is burning or on */
    const STATE = { matches: t => ` (${t.n})`, rounds: t => ` (${t.n})`, candle: t => (t.lit ? " (lit)" : t.left < .3 ? " (burnt low)" : t.left < .75 ? " (half burnt)" : ""), oil: t => (t.left < .5 ? " (half full)" : ""),
      lantern: t => (t.lit ? " (lit)" : t.oil > .9 ? " (full)" : t.oil > .3 ? "" : t.oil > .005 ? " (low)" : " (no oil)"), cross: t => (t.left == null || t.left > .9 ? "" : t.left > .5 ? " (cracked)" : " (badly cracked)"), headlamp: t => (world.me.use === t.id ? " (on)" : t.charge <= 0 ? " (flat)" : t.charge < .3 ? " (going flat)" : "") };
    /* Twelve places (step 4, Ric, 2026-12-01: "Stack + 12 places"), in three rows across the front of the pack. Things of a
       kind share one (RULES.stack), drawn once with how many there are. A tap uses or throws the one shown; dragging it
       off puts that one down. */
    const SLOTS = [[19, 49], [36, 50], [53, 49], [70, 50], [23, 61], [40, 62], [57, 61], [74, 62], [19, 73], [36, 74], [53, 73], [70, 74]];
    function fill() {
      own.textContent = ""; marksRow.hidden = true; const stack = (world.RULES && world.RULES.stack) || [], at = new Map(), groups = [];
      const papers = (world.RULES && world.RULES.papers) || [];
      for (const t of world.me.bag) { const k = papers.includes(t.what) ? "papers" : stack.includes(t.what) ? t.what : t.id; if (at.has(k)) at.get(k).push(t); else { const g = [t]; at.set(k, g); groups.push(g); } }
      groups.slice(0, SLOTS.length).forEach((g, i) => {
        // every picture at one scale: its width in the pack follows its own width in pixels, so a candle is not as wide as a kit
        const t = g.find(q => q.lit) || g[0], c = pics[t.what] ? pics[t.what]() : pics.page(), b = document.createElement("button"), [l, tp] = SLOTS[i]; b.className = "pp-it"; b.dataset.t = t.id; b.style.cssText = `left:${l + (15 - Math.min(15, c.width * .28)) / 2}%;top:${tp}%;width:${Math.min(15, c.width * .28)}%`;
        const d = document.createElement("div"); d.className = "pp-pic"; d.append(c); const sp = document.createElement("span");
        sp.textContent = (g.length > 1 && papers.includes(t.what) ? "Papers" : NAME[t.what]) + (g.length > 1 ? ` ×${g.length}` : "") + (STATE[t.what] ? STATE[t.what](t) : t.what === "kit" ? (t.left > .9 ? "" : t.left > .5 ? " (most of it left)" : t.left > .2 ? " (about half left)" : t.left > .005 ? " (nearly empty)" : " (empty)") : ""); b.append(d, sp); own.append(b); });
    }
    /* ---- what he is going through ----  its places, turned over one at a time (core.js, `rummage`), beside the open
       pack. What turns up is dragged into the pack; by the keyboard, Enter on it takes it. */
    const find = $(".pp-find"), slotsEl = $(".pp-slots"), findSay = find.querySelector("p"); let cells = [], now = null;
    function lay(b) {
      slotsEl.textContent = ""; cells = b.slots.map((t, k) => { const s = document.createElement("button"); s.className = "pp-slot"; s.dataset.k = k; const i = document.createElement("i"), d = document.createElement("div"), n = document.createElement("span"), v = root.CatacombsThings ? root.CatacombsThings.cover(b.what, k + Math.floor(b.s * 60)) : document.createElement("div"); d.className = "pp-pic"; v.classList.add("pp-cov"); s.append(d, n, v, i); slotsEl.append(s); return { s, i, d, n, v, was: undefined }; });
      find.querySelector("h2").textContent = hooks.title ? hooks.title(b.what) : ""; find.dataset.what = b.what; slotsEl.style.setProperty("--n", b.slots.length === 4 ? 2 : 3);
      // what it is the inside of, at the same size of pixel as the pack
      const pic = $(".pp-in"); pic.textContent = ""; if (root.CatacombsThings) { const z = find.getBoundingClientRect(), px = innerWidth < 700 ? 2.4 : 3; pic.append(root.CatacombsThings.panel(b.what, (find.offsetWidth || z.width || 300) / px, (find.offsetHeight || z.height || 300) / px)); }
    }
    function look(p) {
      const o = p.into; if (!o) return openUp(null); const b = world.box(o); if (now !== b) { now = b; lay(b); }
      const part = 1 - p.search / world.RULES.slot;
      cells.forEach((c, k) => {
        const t = k < b.shown ? b.slots[k] : undefined, st = k < b.shown ? (t ? "has" : "empty") : k === b.shown ? "busy" : "shut";
        const done = st === "busy" ? Math.max(0, Math.min(1, part)) : st === "shut" ? 0 : 1; c.i.style.width = (st === "busy" ? done * 100 : 0) + "%"; if (c.done !== done) { c.done = done; c.v.style.clipPath = `inset(0 0 ${done * 100}% 0)`; c.v.style.transform = `translateY(${-done * 16}%) rotate(${st === "busy" ? Math.sin(done * 19) * 2.4 : 0}deg)`; } if (c.was === t && c.st === st) return;
        if (drag && drag.slot === k && c.was !== t) letGo(); c.was = t; c.st = st; c.s.className = "pp-slot " + st; c.d.textContent = ""; c.n.textContent = t ? NAME[t.what] || "" : ""; if (t && pics[t.what]) c.d.append(pics[t.what]());
        c.s.setAttribute("aria-label", t ? NAME[t.what] + ". Enter takes it." : st === "empty" ? "Nothing" : st === "busy" ? "Searching" : "Not searched yet"); c.s.disabled = !t;
      });
      const got = b.slots.some(t => t), line = b.shown < b.slots.length ? (world.lightOf(p) < .05 ? "By feel, in the dark." : "") : got ? "That's everything." : hooks.none ? hooks.none(b) : ""; if (findSay.textContent !== line) findSay.textContent = line;
    }
    const take1 = k => { if (hooks.grab && hooks.grab(k)) { fill(); look(world.me); } };
    const loop = $(".pp-loop"); let drag = null, dragged = false;
    bag.addEventListener("pointerdown", e => { const s = open === "search" && e.target.closest(".pp-slot.has"), b = s || e.target.closest("[data-t]") || (e.target.closest(".pp-loop") && world.me.arm ? loop : null); if (!b || e.button || (drag && e.pointerId !== drag.pid)) return; letGo(); drag = { pid: e.pointerId, id: b === loop ? "arm" : b.dataset.t, slot: s ? +s.dataset.k : -1, x: e.clientX, y: e.clientY, from: b, ghost: null }; dragged = false; });
    addEventListener("pointermove", e => { if (!drag || e.pointerId !== drag.pid) return; if (!drag.ghost && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) > 10) { const src = (drag.from === loop && (drag.from.querySelector(".pp-arm canvas") || drag.from.querySelector(".pp-arm img"))) || drag.from.querySelector("canvas") || drag.from.querySelector("img"); if (!src) return;
        const g = src.cloneNode(true); if (g.getContext) g.getContext("2d").drawImage(src, 0, 0); const r = drag.from.getBoundingClientRect(); g.className = "pp-ghost"; g.style.width = r.width + "px"; el.append(g); drag.ghost = g; drag.from.style.opacity = .25; }
      if (drag.ghost) { drag.ghost.style.left = e.clientX + "px"; drag.ghost.style.top = e.clientY + "px"; const r = $(".pp-bag").getBoundingClientRect(), outside = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; drag.ghost.classList.toggle("out", drag.slot >= 0 ? !outside : outside); } });
    addEventListener("pointerup", e => { if (!drag || e.pointerId !== drag.pid) return;   // another finger lifting is nothing to do with it
      const d = drag; drag = null; if (!d.ghost) return; dragged = true; setTimeout(() => { dragged = false; }, 0); d.ghost.remove(); d.from.style.opacity = ""; const r = $(".pp-bag").getBoundingClientRect(), off = e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom; if (d.slot >= 0) { if (!off) take1(d.slot); } else if (off) { hooks.drop(d.id); fill(); } });
    // a touch the browser takes for a scroll is cancelled: put the thing back rather than leave its picture hanging
    // (and so is one the pack closes on, when he is hit: it was never let go of, so it is not put down)
    const letGo = () => { if (!drag) return; if (drag.ghost) { drag.ghost.remove(); drag.from.style.opacity = ""; } drag = null; };
    addEventListener("pointercancel", e => { if (drag && e.pointerId === drag.pid) letGo(); });
    marksRow.addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (!b) return; hooks.marked(b.dataset.m);   /* the page sets it (index.html `act`), so it is the same step for everybody in a server */ });
    /* A page taken out of the pack is looked at, not drawn on. */
    let viewing = null;

    function anim(n, cls) { n.classList.remove("out", "unfold", "lift"); void n.offsetWidth; n.classList.add(cls); }
    function openUp(what, say, firstFloor = 0) {
      clearTimeout(closing); letGo(); clearFlip(); swipe = null; pageDrag = 0; railTouches.clear(); P.clear(); if (what !== "map" && what !== "choose") uf = -1; const was = open; open = what; el.hidden = !what; if (what !== "draw") viewing = null; if (!what) { text.blur(); if (line) { delete line.id; line = null; keep(); } P.clear(); viewing = null; if (was) hooks.closed(); return; }
      bag.hidden = what !== "pack" && what !== "search"; find.hidden = what !== "search"; bag.classList.toggle("finding", what === "search"); now = null; map.hidden = what !== "map" && what !== "choose"; book.hidden = what !== "notes" && what !== "draw"; el.classList.toggle("choosing", what === "choose"); ask.hidden = what !== "choose"; ask.textContent = say || ""; shut.textContent = what === "choose" ? "Back" : what === "pack" ? "Close the pack" : what === "search" ? "Leave it" : viewing ? "Put it back" : "Put away";
      if (!was) { lx = mx; ly = my; }
      if (what === "map" || what === "choose") {
        inking = false; pen1 = null; penBar();
        showFloor(what === "choose" ? 0 : firstFloor, true); positionEntrances(); frameMap(); if (what === "choose") unfold(); else { flat(); if (hooks.sound && was !== "map") hooks.sound("book-open"); }
        for (const b of el.querySelectorAll(".pp-way")) { b.tabIndex = what === "choose" ? 0 : -1; b.setAttribute("aria-hidden", what === "choose" ? "false" : "true"); }
      } else if (what === "pack") { fill(); anim(bag, "lift"); if (hooks.sound && was !== "pack") hooks.sound("pack-open"); setTimeout(() => open === "pack" && $(".pp-it").focus({ preventScroll: true }), 60); }
      else if (what === "search") { fill(); anim(bag, "lift"); }
      else { anim(book, "lift"); show(); if (hooks.sound && what !== was) hooks.sound("book-open"); if (what === "notes") setTimeout(() => open === "notes" && text.focus({ preventScroll: true }), 60); }
      tick(.5);
    }
    /* Down out of sight before it is gone. */
    function away() { if (!open) return; if (open === "choose") return hooks.back(); if (hooks.sound && ["notes", "draw"].includes(open)) hooks.sound("book-close");
      if (hooks.sound && open === "map") hooks.sound("book-close");
      if (hooks.sound && open === "pack") hooks.sound("pack-close");
      const n = open === "map" ? map : open === "pack" || open === "search" ? bag : book, gen = open; anim(n, "out"); text.blur(); clearTimeout(closing); closing = setTimeout(() => open === gen && openUp(null), 260); }
    shut.onclick = away;
    /* The Borrowed (mobs.js, Ric 2026-12-02): while the notebook is open he writes in it, a line at a time as if typed;
       while the map is open he draws on it, in pencil, where you are looking. Both are this browser's own, as the
       notebook always was; the map's marks last until the page is closed. */
    const typing = [];
    function scrawl(line) { const add = (data.text && !data.text.endsWith("\n") ? "\n" : "") + line + "\n"; for (const ch of add) typing.push(ch); if (typing.length === add.length) typeOn(); }
    function typeOn() { if (!typing.length) return; data.text += typing.shift(); text.value = data.text; keep(); setTimeout(typeOn, 70 + Math.random() * 120); }
    let scribbles = null;
    function scribble(seed) {
      if (!scribbles) { scribbles = document.createElement("canvas"); scribbles.width = PW; scribbles.height = PH; scribbles.className = "pp-scrib"; scribbles.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none"; paper.append(scribbles); }
      let r = seed >>> 0; const rnd = () => ((r = Math.imul(r ^ (r >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296);
      const g = scribbles.getContext("2d"), [cx, cy] = world.offMap(world.me) ? [PW * (.2 + .6 * rnd()), PH * (.2 + .6 * rnd())] : spot(world.me), x0 = cx + (rnd() - .5) * 260, y0 = cy + (rnd() - .5) * 200, kind = Math.floor(rnd() * 4);
      g.strokeStyle = "rgba(45,42,40,.8)"; g.lineWidth = 2; g.lineCap = g.lineJoin = "round"; const pts = [];
      if (kind === 0) for (let k = 0; k <= 40; k++) { const a = k / 40 * 6.283 * 1.15, rr = 26 + 6 * Math.sin(k * 1.7); pts.push([x0 + Math.cos(a) * rr, y0 + Math.sin(a) * rr * .8]); }        // a ring round somewhere
      else if (kind === 1) { pts.push([x0 - 22, y0 - 22], [x0 + 22, y0 + 22], null, [x0 + 22, y0 - 22], [x0 - 22, y0 + 22]); }                                                  // an X
      else if (kind === 2) for (let k = 0; k < 14; k++) pts.push([x0 + k * 14 + (rnd() - .5) * 6, y0 + Math.sin(k * 1.3) * 8 + (rnd() - .5) * 6]);                                      // a line that goes nowhere
      else for (let k = 0; k < 30; k++) pts.push([x0 + (rnd() - .5) * 60, y0 + (rnd() - .5) * 40]);                                                                                     // scratched over
      let i = 0; const draw = () => { if (i >= pts.length) return; const a = pts[i], b = pts[i + 1]; if (a && b) { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); } i++; setTimeout(draw, 30); }; draw();
    }
    // `unfoldAt(t)` holds the unfolding at t seconds, for looking at it a frame at a time (tests and the console)
    /* A clean page to copy something onto: this one if it is empty, else the next empty one (or this one, if all have
       something on them). */
    function blank() { for (let k = 0; k < PAGES; k++) { const i = (page + k) % PAGES; if (!data.pages[i].length) { page = i; break; } } if (open === "draw") show(); }
    return { open: openUp, blank, away, take, tick, fill, scrawl, scribble, floor: n => showFloor(n), unfoldAt: t => { if (t >= UNF) return flat(); map.classList.remove("flat"); uf = -1; fold(t); }, get showing() { return open; }, data, spot };
  }
  Papers.picture = name => pics[name] ? pics[name]() : null;   // one drawing for anything else that shows it (the crown's screens)
  root.CatacombsPapers = Papers;
})(self);
