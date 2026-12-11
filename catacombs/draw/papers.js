/* The backpack and what is in it: the 1859 sheet, folded; a notebook; a sketch
   book; batteries. And the same sheet opened up above ground, to choose a way
   in. All of it is held in the light of his flashlight, which here goes where
   the mouse does, so nothing can be read in the dark. The world goes on while
   any of it is open. What is written stays in this browser. */
(function (root) {
  "use strict";
  const KEY = "catacombs:notebook", PAGES = 8;
  // where the game's files are, read from this script's own address, so a page elsewhere (a mockup) finds the red one's pictures
  const HOME = (typeof document !== "undefined" && document.currentScript && document.currentScript.src || "").replace(/draw\/papers\.js.*$/, "");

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
    /* The pack, opened (2026-12-05, Ric: "make it feel more like a backpack and less of an inventory"; drawn first in
       docs/mockups/catacombs/backpack.html): the flap thrown back, a sleeve at the back for the books, a band of elastic
       loops, the floor of the bag, a side pocket and the weapon's strap. Two layers: `bag` behind what is put away and
       `bagfront` in front of it, so things stand in the sleeve and the loops with their feet hidden. Both 260 by 260. */
    bag: () => art(260, 260, ({ r, solid, box, hash }) => {
      solid(box(34, 2, 192, 42, 18), DARK, "#120b07"); for (let i = 48; i < 212; i += 5) r(i, 10, 3, 1, "#b08a58");   // the flap, thrown back
      solid(box(22, 28, 216, 228, 18), LEATHER);                                                                       // the body
      solid(box(30, 40, 200, 212, 12), ["#100a07", "#1a110b", "#241810"], "#0a0604", .2);                              // the inside
      solid(box(36, 48, 188, 52, 3), ["#1b120c", "#20160e", "#271b12"], "#0b0705", .06);                              // the back of the sleeve
      for (let j = 172; j < 250; j += 2) for (let i = 34; i < 226; i++) if (hash(i, j) < .05) r(i, j, 1, 1, "#2a1d13");   // grit on the floor
      for (let i = 36; i < 226; i += 5) r(i, 252, 3, 1, "#c29a62");                                                    // the stitching round the foot
      for (let n = 0; n < 140; n++) { const a = 24 + hash(n, 1) * 210 | 0, b = 250 + hash(n, 2) * 6 | 0; r(a, b, 1, 1, hash(n, 3) < .5 ? "#6b4628" : "#8f6438"); }
      solid(box(4, 126, 26, 10, 3), ["#0c0805", "#120c08", "#18100a"], "#060403");                                    // the side pocket's mouth
    }),
    bagfront: () => art(260, 260, ({ r, solid, box }) => {
      solid(box(34, 92, 192, 24, 4), DARK, "#120b07"); for (let i = 40; i < 220; i += 5) r(i, 95, 3, 1, "#b08a58"); r(34, 116, 192, 1, "#0a0604");   // the sleeve's front
      solid(box(34, 152, 192, 16, 2), ["#211810", "#2f2318", "#3d2e20"], "#0d0906", .2);                                // the elastic
      for (let k = 1; k < 6; k++) { const x = 37 + 31 * k; r(x, 153, 1, 14, "#0d0906"); for (let j = 155; j < 166; j += 4) r(x + 1, j, 1, 1, "#b08a58"); }
      solid(box(2, 134, 30, 84, 8), LEATHER); for (let j = 142; j < 210; j += 5) r(6, j, 1, 3, "#c29a62"); for (let i = 8; i < 28; i += 5) r(i, 138, 3, 1, "#c29a62");   // the side pocket
      solid(box(228, 104, 20, 10, 3), DARK, "#120b07"); r(235, 107, 6, 4, "#8a7a5a"); r(236, 108, 4, 2, "#2a2418");    // the weapon's strap and its buckle
    }),
    map: () => art(62, 74, ({ r, solid, box, hash }) => { solid(box(4, 2, 54, 70, 1), PAPER, "#4a3c26", .06); for (let n = 0; n < 26; n++) { let a = 8 + hash(n, 1) * 46 | 0, b = 6 + hash(n, 2) * 60 | 0; const c = n % 4 === 0 ? "#9b3a32" : n % 4 === 1 ? "#cf9f3c" : "#7d705a"; for (let k = 0; k < 9; k++) { if (a > 6 && a < 55 && b > 4 && b < 68) r(a, b, n % 4 === 1 ? 2 : 1, n % 4 === 1 ? 2 : 1, c); hash(n, k + 9) < .5 ? a++ : b += hash(n, k + 30) < .5 ? 1 : -1; } } r(31, 3, 1, 68, "#a8966e"); r(32, 3, 1, 68, "#f6efd8"); r(5, 36, 52, 1, "#a8966e"); r(5, 37, 52, 1, "#f6efd8"); r(18, 52, 2, 2, "#6a1712"); r(22, 56, 2, 2, "#6a1712"); r(20, 54, 2, 2, "#6a1712"); r(22, 52, 2, 2, "#6a1712"); r(18, 56, 2, 2, "#6a1712"); }),
    notes: () => art(50, 66, ({ r, solid, box }) => { solid(box(8, 4, 38, 60, 1), PAPER, "#4a3c26"); solid(box(4, 2, 40, 60, 3), RED, "#1d0907"); r(9, 3, 2, 58, "#3b110e"); r(17, 14, 20, 12, "#dccfae"); r(17, 14, 20, 1, "#efe6cb"); r(19, 18, 14, 1, "#6b5c44"); r(19, 21, 10, 1, "#6b5c44"); r(36, 2, 2, 60, "#2a0d0a"); }),
    // the Cata Guide (draw/guide.js), standing beside the sketchbook with only its spine to us: green cloth rounded
    // to the light, worn gilt bands at the head and tail, its title running down in flecks of gilt (Ric, 2026-12-10:
    // "to the right of the sketchbook and your seeing the spine of the book")
    guide: () => art(14, 78, ({ r, solid, box, hash }) => { solid(box(1, 2, 12, 75, 2), ["#18211c", "#26332b", "#334339"], "#0b100d"); r(1, 3, 1, 73, "#121915"); r(12, 3, 1, 73, "#101612"); r(6, 3, 2, 73, "#3a4b40");
      const gilt = (x, y) => r(x, y, 1, 1, hash(x, y + 3) > .5 ? "#a8884d" : "#8c7140");
      for (const y of [6, 9, 69, 72]) for (let x = 2; x < 12; x++) if (hash(x, y) > .25) gilt(x, y);
      for (let y = 15; y < 63; y++) if ((y % 7) < 5) for (let x = 5; x < 9; x++) if (hash(x * 3, y) > .45) gilt(x, y); }),
    draw: () => art(64, 58, ({ r, solid, box }) => { solid(box(6, 6, 54, 48, 1), PAPER, "#4a3c26"); solid(box(2, 4, 54, 48, 2), GREEN, "#12150f"); for (let j = 7; j < 50; j += 5) { r(2, j, 6, 2, "#1a1a18"); r(2, j, 6, 1, "#9c988c"); } for (const [a, b, u, v] of [[18, 18, 24, 1], [18, 18, 1, 16], [41, 18, 1, 9], [30, 27, 12, 1], [30, 27, 1, 12], [18, 34, 12, 1]]) r(a, b, u, v, "#c8cfb8"); for (let k = 0; k < 30; k++) { r(28 + k, 50 - k, 3, 2, k < 3 ? "#2a2724" : k < 6 ? "#d8b98a" : "#c08a2c"); r(28 + k, 49 - k, 2, 1, k < 6 ? "#e8d2ae" : "#e0ad4c"); } }),
    // a stick of chalk, the colour of his coat
    chalk: () => art(40, 16, ({ r, solid, box }) => { solid(box(2, 4, 36, 9, 3), ["#4f7a7e", "#70a0a2", "#98c4c2"], "#1d2c2e"); r(5, 6, 28, 1, "#b8dcd8"); r(30, 5, 6, 7, "#5d8c8e"); }),
    // a page torn out of the sketchbook, folded once, with the drawing showing through
    page: () => art(40, 46, ({ r, solid, box, hash }) => { solid(box(3, 2, 34, 42, 1), PAPER, "#4a3c26", .05); for (let k = 0; k < 6; k++) r(3 + (hash(k, 9) * 3 | 0) * 0, 3 + k * 7, 1, 3, "#8f8264"); r(20, 2, 1, 42, "#b3a37f"); for (let k = 0; k < 24; k++) r(8 + (hash(k, 1) * 24 | 0), 8 + (hash(k, 2) * 30 | 0), 2, 1, "#4a4440"); }),
    // a first aid kit: a red tin with a white cross, a handle on top
    kit: () => art(46, 38, ({ r, solid, box }) => { r(16, 1, 14, 3, "#2a2a26"); r(16, 1, 2, 7, "#2a2a26"); r(28, 1, 2, 7, "#2a2a26"); solid(box(2, 6, 42, 30, 3), ["#5e100c", "#9a1c16", "#c43226"], "#1e0604"); r(4, 8, 38, 2, "#d65040"); r(20, 12, 6, 20, "#efe7d6"); r(13, 19, 20, 6, "#efe7d6"); r(20, 12, 6, 1, "#fffaf0"); r(13, 19, 20, 1, "#fffaf0"); r(2, 22, 42, 1, "#3e0a08"); }),
    bone: () => art(46, 22, ({ solid, box }) => solid((i, j) => box(6, 8, 34, 6, 2)(i, j) || box(2, 3, 9, 8, 3)(i, j) || box(2, 11, 9, 8, 3)(i, j) || box(35, 3, 9, 8, 3)(i, j) || box(35, 11, 9, 8, 3)(i, j), BONE, "#3a2c1a")),
    gskull: () => pics.skull(),   // the third man's, drawn as any skull: only its name says whose
    skull: () => art(38, 40, ({ r, solid, box }) => { solid((i, j) => box(3, 2, 32, 26, 12)(i, j) || box(10, 24, 18, 13, 3)(i, j), BONE, "#3a2c1a"); solid(box(8, 15, 9, 8, 3), ["#1a120a", "#241a10", "#2e2216"], "#0e0905"); solid(box(21, 15, 9, 8, 3), ["#1a120a", "#241a10", "#2e2216"], "#0e0905"); r(18, 24, 2, 4, "#2a1e12"); for (let i = 13; i < 27; i += 4) r(i, 31, 1, 5, "#5a4a32"); }),
    can: () => art(26, 34, ({ r, solid, box }) => { solid(box(3, 3, 20, 28, 3), STEEL, "#1c1b19"); r(4, 11, 18, 11, "#7a3a22"); r(4, 11, 18, 2, "#9a5234"); r(5, 5, 16, 1, "#d8d4c6"); r(5, 28, 16, 1, "#6a675f"); }),
    bottle: () => art(22, 52, ({ r, solid, box }) => { solid((i, j) => box(3, 20, 16, 30, 4)(i, j) || box(8, 2, 6, 22, 1)(i, j), ["#1e3a22", "#33603c", "#5c8f62"], "#0c160e"); r(8, 2, 6, 3, "#8a6a3c"); r(5, 28, 12, 10, "#b9ad88"); r(6, 24, 1, 20, "#86b48a"); }),
    cells: () => art(46, 40, ({ r, solid, box }) => { for (const [a, b] of [[3, 6], [17, 3], [31, 7]]) { solid(box(a, b, 12, 31, 2), ["#22221f", "#34342f", "#56564e"], "#0c0c0b"); r(a + 1, b + 4, 10, 8, "#b8742c"); r(a + 2, b + 4, 2, 8, "#e0a050"); r(a + 4, b - 2, 4, 3, "#bab6aa"); } r(1, 21, 44, 3, "#6f5a36"); r(1, 21, 44, 1, "#97805a"); }),
    /* the lights (step 3, 2026-12-01): a box of matches open on its tray, a candle, a flask of lamp oil, the oil lantern on
       its bail, and the headlamp on its strap */
    // the cross, which holds spirits off you, and the totem: one death becomes being knocked out (mobs.js, batch 6)
    cross: () => art(30, 46, ({ r, solid, box }) => { solid((i, j) => box(12, 2, 6, 42, 1)(i, j) || box(3, 12, 24, 6, 1)(i, j), ["#4a3018", "#7a5430", "#a87a4a"], "#1d1209"); r(14, 4, 1, 38, "#c49a6a"); }),
    totem: () => art(32, 44, ({ r, solid, box }) => { solid(box(6, 4, 20, 38, 5), ["#3a3428", "#5e5442", "#857a62"], "#14110c"); r(10, 12, 4, 4, "#14110c"); r(18, 12, 4, 4, "#14110c"); r(12, 24, 8, 3, "#14110c"); for (let k = 0; k < 4; k++) r(6, 32 + k * 2, 20, 1, "#9a8e70"); }),
    // a worn copper sou, the King of Thunes's subjects' alms the wrong way round, and a handful of wet earth (HORROR-2)
    // a child's milk tooth, the red one's (HORROR-2, 2b): the one missing from his smile
    tooth: () => art(18, 22, ({ r, solid, box }) => { solid((i, j) => box(3, 2, 12, 11, 4)(i, j) || box(4, 10, 4, 9, 1)(i, j) || box(10, 10, 4, 8, 1)(i, j), ["#b8ab8a", "#ddd2b4", "#f4eedc"], "#3a3226", .04); r(7, 6, 4, 1, "#fffaf0"); }),
    sou: () => art(30, 30, ({ r, solid, box }) => { solid(box(4, 4, 22, 22, 10), ["#5c3618", "#8c5a30", "#b8844e"], "#22140a"); r(10, 10, 10, 2, "#d4a670"); r(13, 14, 4, 6, "#5c3618"); }),
    earth: () => art(40, 30, ({ r, solid, box }) => { solid(box(3, 8, 34, 19, 7), ["#241a10", "#3a2a1a", "#563e28"], "#0e0a06"); for (const [a, b] of [[9, 12], [21, 15], [28, 11], [14, 20]]) r(a, b, 3, 2, "#7a6a54"); r(8, 10, 12, 2, "#4c3a26"); }),
    // the priest's cup off his altar (mobs.js, batch 4): gold, and it does nothing
    cup: () => art(30, 40, ({ r, solid, box }) => { solid((i, j) => box(4, 3, 22, 18, 6)(i, j) || box(12, 20, 6, 12, 1)(i, j) || box(7, 31, 16, 6, 2)(i, j), ["#7a5410", "#c49a36", "#ecd07a"], "#2a1a04"); r(8, 6, 3, 10, "#f6e4a8"); }),
    matches: () => art(44, 26, ({ r, solid, box }) => { solid(box(2, 4, 40, 18, 2), ["#6a4a1e", "#9a6e2c", "#c4944a"], "#21160a"); r(4, 6, 36, 3, "#e8d8a8"); r(5, 7, 34, 1, "#3a2a12"); solid(box(10, 10, 32, 11, 1), ["#c8b88c", "#dccda2", "#efe4c2"], "#4a3c22", .04); for (let k = 0; k < 7; k++) { r(13 + k * 4, 12, 2, 7, "#b89a64"); r(13 + k * 4, 11, 2, 3, "#9a2a1a"); } }),
    candle: () => art(20, 50, ({ r, solid, box }) => { solid(box(4, 14, 12, 34, 3), ["#b8aa80", "#dcd0aa", "#f0e8cc"], "#4a4030"); r(6, 14, 4, 6, "#f8f2dc"); r(9, 8, 2, 7, "#1e1812"); solid(box(13, 20, 3, 9, 1), ["#c8bc96", "#e4dab6", "#f4eed8"], "#4a4030"); }),
    // the red candle: the candle's own shape in dark red wax
    redcandle: () => art(20, 50, ({ r, solid, box }) => { solid(box(4, 14, 12, 34, 3), ["#5a1410", "#8a2418", "#b43a26"], "#4a4030"); r(6, 14, 4, 6, "#d0604a"); r(9, 8, 2, 7, "#1e1812"); solid(box(13, 20, 3, 9, 1), ["#6a1a12", "#962a1c", "#c0442e"], "#4a4030"); }),
    oil: () => art(34, 46, ({ r, solid, box }) => { solid(box(4, 12, 26, 32, 4), ["#2c3a2e", "#44584a", "#6a8070"], "#0e1410"); solid(box(12, 4, 10, 10, 2), STEEL, "#1c1b19"); r(14, 2, 6, 3, "#3a2a1a"); r(8, 22, 18, 12, "#c8b47a"); r(10, 25, 14, 2, "#6a4a1e"); r(10, 29, 10, 1, "#6a4a1e"); r(6, 14, 2, 26, "#88a090"); }),
    lantern: () => art(40, 62, ({ r, solid, box }) => { for (let k = 0; k < 14; k++) { r(6 + k * 2, 8 - Math.round(Math.sin(k / 13 * 3.14) * 6), 2, 2, "#3a3632"); } solid(box(9, 8, 22, 8, 3), ["#6a4c1c", "#a07a34", "#d0aa60"], "#22180a"); solid(box(11, 16, 18, 24, 6), ["#8a7a52", "#c4b07a", "#efe0a8"], "#3a2e18", .03); r(19, 22, 2, 12, "#2a2014"); r(13, 18, 2, 18, "#fff4d0"); for (const a of [12, 26]) r(a, 16, 2, 24, "#5a4420"); solid(box(6, 40, 28, 16, 4), ["#6a4c1c", "#a07a34", "#d0aa60"], "#22180a"); r(10, 44, 20, 2, "#e0c070"); }),
    // a flashlight on its side: the barrel, the wider head and its glass (Ric, 2026-12-05: "make it so the flashlight is an item")
    flashlight: () => art(60, 26, ({ r, solid, box }) => { solid(box(3, 8, 36, 11, 3), ["#1e1e22", "#34343a", "#56565e"], "#0a0a0c"); r(14, 7, 6, 2, "#8a8a92"); solid(box(37, 3, 16, 20, 3), ["#2c2c30", "#4a4a52", "#76767e"], "#0c0c0e"); solid(box(52, 5, 5, 16, 2), ["#a89a70", "#d8cca0", "#f4ecc8"], "#2a2418", .03); r(54, 8, 1, 4, "#ffffff"); }),
    headlamp: () => art(52, 34, ({ r, solid, box }) => { for (let i = 0; i < 48; i++) { const j = 20 + Math.round(Math.sin(i / 47 * 3.14) * -10); r(2 + i, j, 1, 4, "#2a2a30"); r(2 + i, j + 1, 1, 1, "#5a5a68"); } solid(box(16, 6, 20, 16, 4), ["#2c2c30", "#46464c", "#6a6a72"], "#0c0c0e"); solid(box(20, 9, 12, 10, 4), ["#a89a70", "#d8cca0", "#f4ecc8"], "#2a2418", .03); r(22, 11, 3, 3, "#ffffff"); }),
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
      <div class="pp-pack" hidden><div class="pp-find" hidden><div class="pp-in"></div><h2></h2><div class="pp-slots"></div><p role="status"></p></div><div class="pp-bag"><div class="pp-pic" data-p="bag"></div><div class="pp-own"></div><div class="pp-pic pp-front" data-p="bagfront"></div>
        <div class="pp-hits"><button class="pp-it" data-o="map"><span>Map</span></button><button class="pp-it" data-o="notes"><span>Notebook</span></button><button class="pp-it" data-o="guide"><span>The Cata Guide</span></button><button class="pp-it" data-o="draw"><span>Sketchbook</span></button>
        <button class="pp-it pp-loop" data-arm="1" aria-label="The weapon on its strap"><span></span></button><div class="pp-ones"></div></div>
        <div class="pp-marks" hidden><p>Chalk: which mark? Then press <b class="pp-key">Q</b> facing a wall or the floor.</p><div>${["arrow", "cross", "circle", "tally"].map(m => `<button data-m="${m}">${{ arrow: "Arrow", cross: "Cross", circle: "Circle", tally: "Tally" }[m]}</button>`).join("")}</div></div>
        </div></div>
      <div class="pp-map" hidden><div class="pp-hold"><div class="pp-sheet"><div class="pp-stack" aria-hidden="true">${[0, 1, 2].map(() => "<i></i>").join("")}</div><div class="pp-rise"><img class="pp-face" src="map/sheet.jpg" alt="Floor 1 map" draggable="false"><div class="pp-folds">${folds()}</div><div class="pp-ways"></div><svg class="pp-downs" viewBox="0 0 1290 930" role="img" aria-label="Floor 1 connections to Floor 2, marked by plain blue rings"></svg>
        <svg class="pp-mark" viewBox="-30 -30 60 60" aria-hidden="true"><path d="M-13 -13L13 13M13 -13L-13 13"/><path class="dir" d="M0 0L25 0M25 0L17 -6M25 0L17 6"/></svg><div class="pp-inn" hidden><svg viewBox="-12 -12 24 24" aria-hidden="true"><path d="M-7 -7L7 7M7 -7L-7 7"/></svg><span>Innocents, 1786</span></div></div><img class="pp-low" width="2580" height="1860" alt="Lower-floor map" draggable="false" hidden><div class="pp-crease"></div><div class="pp-lay"></div><svg class="pp-ink" viewBox="0 0 1290 930" aria-hidden="true"></svg></div></div>
        <button class="pp-turn back" aria-label="The floor before"></button><button class="pp-turn next" aria-label="The next floor"></button>
        <div class="pp-pen" role="toolbar" aria-label="Mark the map"><button class="pp-pen-go" data-pen="on"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20l1.2-4.6L15.8 4.8a2 2 0 0 1 2.8 0l.6.6a2 2 0 0 1 0 2.8L8.6 18.8z"/><path d="M13.6 7l3.4 3.4"/></svg><span>Mark the map</span></button><span class="pp-pen-set"><button data-pen="pencil" aria-pressed="true">Pencil</button><button data-pen="red" aria-pressed="false">Red</button><button data-pen="rub" aria-pressed="false">Rub out</button><button data-pen="undo">Undo</button><button data-pen="off" class="pp-pen-done">Done</button></span></div></div>
      <div class="pp-nb" hidden></div><div class="pp-gd" hidden></div>
      <div class="pp-book" hidden><div class="pp-cover">
        <div class="pp-page pp-draw" hidden><canvas width="1000" height="700" aria-label="A page to draw on"></canvas><div class="pp-tools"><button data-a="pencil">Pencil</button><button data-a="red">Red</button><button data-a="rub">Eraser</button><button data-a="undo">Undo</button><button data-a="tear">Tear out</button><span class="pp-gap"></span><button data-a="prev" aria-label="Page before">‹</button><span class="pp-no"></span><button data-a="next" aria-label="Next page">›</button></div></div></div></div>
      <div class="pp-dark"></div><p class="pp-off" role="status"></p><h2 class="pp-ask" hidden></h2>
      <div class="pp-menu" role="menu" hidden></div>
      <div class="pp-look" hidden><div class="pp-look-in"><div class="pp-pic"></div><h2></h2><p></p><button data-lookclose="1">Put it back</button></div></div>
      <button class="pp-close">Put away</button>`;
    const $ = s => el.querySelector(s), bag = $(".pp-pack"), map = $(".pp-map"), hold = $(".pp-hold"), paper = $(".pp-sheet"), mark = $(".pp-mark"), inn = $(".pp-inn"), off = $(".pp-off"), ask = $(".pp-ask"), book = $(".pp-book"), nbEl = $(".pp-nb"), gdEl = $(".pp-gd"), cv = $(".pp-draw canvas"), c = cv.getContext("2d"), cx0 = c, shut = $(".pp-close");
    el.querySelectorAll("[data-p]").forEach(d => d.append(pics[d.dataset.p]()));
    let open = null, z = 1, x = 0, y = 0, tool = "pencil", page = 0, line = null, closing = 0, mx = innerWidth / 2, my = innerHeight / 2, lx = mx, ly = my;
    // `text` is the notes' first page and `more` their second (the notebook opened flat, 2026-12-09); `pages` the sketchbook's
    let data = { text: "", more: "", pages: Array.from({ length: PAGES }, () => []) };
    try { const d = JSON.parse(localStorage.getItem(KEY)); if (d && typeof d.text === "string" && Array.isArray(d.pages)) { data.text = d.text; if (typeof d.more === "string") data.more = d.more; if (d.guide && typeof d.guide === "object") data.guide = d.guide; d.pages.slice(0, PAGES).forEach((p, i) => { if (Array.isArray(p)) data.pages[i] = p.filter(s => s && Array.isArray(s.p)); }); } } catch (e) {}
    let later = 0; const save = () => { clearTimeout(later); later = 0; try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) {} }, keep = () => { clearTimeout(later); later = setTimeout(save, 300); };
    addEventListener("pagehide", () => { if (later) save(); });
    addEventListener("pointermove", e => { mx = e.clientX; my = e.clientY; }); addEventListener("pointerdown", e => { mx = e.clientX; my = e.clientY; });

    /* ---- the map ---- */
    const PW = 1290, PH = 930;                               // the sheet's size on screen at 1:1
    const onSheet = (a, b) => [(a - sheet.x) / sheet.w * PW, (b - sheet.y) / sheet.h * PH];
    /* Ric, 2026-12-04: red means up, blue means down, with no centre dot. Blue rings are as big as the red (26 px, 4 px edge; Ric 2026-12-06). Read the actual
       shafts and the top of the sloping descent, never a second list of positions. The ninth shaft is included now.
       This sits over the survey, so the generated map and its original drawing stay untouched. */
    const downsMap = $(".pp-downs"), downs = [...(world.levels && world.levels[0].downs || [])];
    if (world.ramp && world.ramp.top) downs.push({ id: "ramp", x: world.ramp.top[0], y: world.ramp.top[1] });
    /* Each ring holds its number, 1 to 5 west to east (1 to 10 before 2026-12-10), and floor 2's red ring for the same way has the same number
       (Ric, 2026-12-09: "number the ways down and when you go to map 2 they are numbered the same", "Inside the rings").
       The lower sheets are numbered by tools/build-floors.mjs by this same rule; test/page.test.mjs holds the two together. */
    const shaftNo = new Map([...downs].sort((a, b) => a.x - b.x || a.y - b.y).map((s, n) => [s, n + 1]));
    downsMap.innerHTML = `<title>Red: up · Blue: down</title>${downs.map(s => {
      const [x, y] = onSheet(s.x * world.scale, s.y * world.scale), n = shaftNo.get(s);
      return `<g data-down="${s.id}" transform="translate(${x} ${y})" data-no="${n}"><title>${s.id === "ramp" ? "Sloping descent" : "Shaft"} ${n} to Floor 2</title><circle class="pp-down-halo" r="13"/><circle class="pp-down-ring" r="11"/><text class="pp-down-no" text-anchor="middle" dy=".36em">${n}</text></g>`;
    }).join("")}<g class="pp-down-key"><rect x="${PW / 2 - 220}" y="10" width="440" height="52" rx="3"/><text x="${PW / 2}" y="46" text-anchor="middle"><tspan fill="#5f1812">Red: up · </tspan><tspan fill="#1e3a5a">Blue: down</tspan></text></g>`;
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
    function flat() { uf = -1; for (const c of cols) c.style.transform = ""; for (const p of lows) p.style.transform = ""; for (const s of el.querySelectorAll(".pp-pan .sh,.pp-pan .shb")) s.style.opacity = 0; rise.style.transform = rise.style.opacity = ""; map.classList.add("flat"); }
    function unfold() { map.classList.remove("flat"); foldBeat = 0; if (matchMedia("(prefers-reduced-motion:reduce)").matches) { if (hooks.sound) hooks.sound("paper-fold"); return flat(); } uf = 0; fold(0); }
    for (const e of world.entrances) { const b = document.createElement("button"), [a, d] = onSheet(e.px, e.py); b.className = "pp-way"; b.style.left = a + "px"; b.style.top = d + "px"; b.innerHTML = "<i></i><span></span>"; b.lastChild.textContent = e.name; if (a > PW * .8 || e.id === "catacombes") b.classList.add("left"); b.onclick = () => { if (open === "choose") hooks.enter(e.id); }; $(".pp-ways").append(b); }
    const place = () => { paper.style.transform = `translate(${x}px,${y}px) scale(${z})`; paper.style.setProperty("--k", 1 / Math.pow(z, .8)); };
    function keepIn() { const m = 120; x = Math.min(el.clientWidth - m, Math.max(m - PW * z, x)); y = Math.min(el.clientHeight - m, Math.max(m - PH * z, y)); }
    function spot(p) { return onSheet(p.x * world.scale, p.y * world.scale); }
    const P = new Map();
    hold.onpointerdown = e => { if (e.target.closest(".pp-way") && open === "choose") return; if (inking && !P.size && e.button === 0 && map.classList.contains("flat")) penDown(e); else if (pen1) penStop(true); P.set(e.pointerId, [e.clientX, e.clientY]); try { hold.setPointerCapture(e.pointerId); } catch (_) {} };
    hold.onpointermove = e => { const a = P.get(e.pointerId); if (!a) return; if (pen1 && pen1.id === e.pointerId) { a[0] = e.clientX; a[1] = e.clientY; return penMove(e); } const gap = () => { const n = [...P.values()]; return Math.hypot(n[0][0] - n[1][0], n[0][1] - n[1][1]); }, two = P.size === 2, g = two ? gap() : 0; x += (e.clientX - a[0]) / P.size; y += (e.clientY - a[1]) / P.size; a[0] = e.clientX; a[1] = e.clientY; if (two && g) { const n = [...P.values()]; zoom((n[0][0] + n[1][0]) / 2, (n[0][1] + n[1][1]) / 2, gap() / g); } keepIn(); place(); };
    hold.onpointerup = hold.onpointercancel = e => { if (pen1 && pen1.id === e.pointerId) penStop(); P.delete(e.pointerId); };
    hold.addEventListener("contextmenu", e => { if (inking) e.preventDefault(); });
    function zoom(px, py, k) { const R = el.getBoundingClientRect(); px -= R.left; py -= R.top; const o = z;   /* the papers may share the screen with a letter (body.reading), so the map is placed in their own box */ z = Math.max(.22, Math.min(3.2, z * k)); x = px - (px - x) * z / o; y = py - (py - y) * z / o; keepIn(); place(); }
    function moveMap(dx, dy, factor) {
      if (open !== "map" && open !== "choose") return;
      x += dx; y += dy;
      if (factor !== 1) {
        const r = el.getBoundingClientRect();
        zoom(r.left + r.width / 2, r.top + r.height / 2, factor);
      } else { keepIn(); place(); }
    }
    hold.addEventListener("wheel", e => { e.preventDefault(); zoom(e.clientX, e.clientY, Math.exp(-e.deltaY * .0014)); }, { passive: false });

    /* Every frame it is open: the light goes to the mouse, and the mark to where he is. */
    let shown = null, lastMX = null, lastMY = null, lastLight = null;
    function tick(dt = .016, p = world.me, pointer = null) {
      if (!open) return; if (open === "search") { look(p); if (!open) return; } if (open === "notes" && nb) nb.check();
      if (uf >= 0 && (open === "map" || open === "choose")) { uf += Math.min(dt, 1 / 30); if (!map.classList.contains("out")) while (foldBeat < foldBeats.length && uf >= foldBeats[foldBeat]) { foldBeat++; if (hooks.sound) hooks.sound("paper-fold"); } if (uf >= UNF) flat(); else fold(uf); }
      if (shown !== p.arm) { shown = p.arm; fill(); }   // the weapon on its strap is drawn with the rest /* the light in the papers' own measure: they share the screen with the crown's key while you copy it, and a pointer off them (on the key) leaves the light in their middle */
      // Touch keeps the light in the middle. A mouse or controller can move it within the paper's own pane.
      const R = el.getBoundingClientRect(), px = pointer?.x ?? mx, py = pointer?.y ?? my;
      const mobile = !pointer && document.body?.classList.contains("touch"), wide = mobile || px < R.left || px > R.right || py < R.top || py > R.bottom;
      const tx = (wide ? R.left + R.width / 2 : px) - R.left, ty = (wide ? R.top + R.height / 2 : py) - R.top;
      const k = 1 - Math.exp(-dt * 9); lx = Math.abs(tx - lx) < .25 ? tx : lx + (tx - lx) * k; ly = Math.abs(ty - ly) < .25 ? ty : ly + (ty - ly) * k;
      const sx = Math.round(lx * 2) / 2 + "px", sy = Math.round(ly * 2) / 2 + "px";
      if (sx !== lastMX) { el.style.setProperty("--mx", sx); lastMX = sx; } if (sy !== lastMY) { el.style.setProperty("--my", sy); lastMY = sy; }
      const light = open === "choose" ? 1 : world.lightOf(p), brightness = light.toFixed(3); if (brightness !== lastLight) { el.style.setProperty("--light", brightness); lastLight = brightness; } el.classList.toggle("unlit", light < .05);
      if (open !== "map" || floor) inn.hidden = true;
      if (open !== "map") { off.textContent = open === "pack" && light < .05 ? (world.held(p) || p.charge > 0 ? "You can't see a thing with the light off." : "You can't see a thing. The batteries are in there somewhere.") : ""; off.classList.remove("gone"); mark.style.display = "none"; return; }
      if (floor) { mark.style.display = "none"; off.textContent = ""; off.classList.remove("gone"); layTick(); return; }
      /* the King's Crown: the archivist pencilled the Innocents' wall on his map (Ric, 2026-12-03: "it's impossible to
         figure out where the ossuary is"; the whole sheet is the ossuary, so "the wall of the Innocents" alone named nowhere) */
      const wall = hooks.crownWall && hooks.crownWall(); inn.hidden = !wall; if (wall) { const [a, b] = spot({ x: wall[0], y: wall[1] }); inn.style.left = a + "px"; inn.style.top = b + "px"; }
      const on = !world.offMap(p); mark.style.display = on ? "" : "none"; off.textContent = p.level ? "Your location is not on the map anymore." : on ? "" : "You're off the map."; off.classList.toggle("gone", !on);
      if (on) { const [a, b] = spot(p); mark.style.left = a + "px"; mark.style.top = b + "px"; mark.querySelector(".dir").style.transform = `rotate(${p.look}rad)`; }
    }

    /* ---- the other floors (KINGS-CROWN.md; Ric, 2026-12-03: "everyone will have access to all the maps off rip. but
       they only show entrences and exits they do not show where you are except for on floor 1") ----
       All four are baked PNGs (tools/build-map-images.py, Ric, 2026-12-04), fitted into the same 1290 by 930 the sheet takes, so they are dragged
       and zoomed as it is: the tunnels in ink, the shafts up as red rings and down as plain blue rings, and on floor 2 the
       inspectors' passages with the streets they run under. Never where you are. On floor 3, the gravediggers' map,
       once put together, lies over it to be lined up (crown.js), and once lined up, its crossing is marked in red. */
    const FLOORS = root.CATACOMBS_FLOORS || [], low = $(".pp-low"), face = $(".pp-face"), lay2 = $(".pp-lay"), stack = $(".pp-stack"), turnBack = $(".pp-turn.back"), turnNext = $(".pp-turn.next"); let floor = 0;
    const fit = F => { const bw = F.box[2] - F.box[0], bh = F.box[3] - F.box[1], k = Math.min(PW / bw, PH / bh); return { k, x0: (PW - bw * k) / 2, y0: (PH - bh * k) / 2 }; };
    const toSheet = (F, x, y) => { const f = fit(F); return [f.x0 + (x - F.box[0]) * f.k, f.y0 + (y - F.box[1]) * f.k]; };
    /* Floor 1 in play is drawn the same way as the others (Ric, 2026-12-03: "make it so the first map matches the other
       maps in the game not when spawning just in the game. design wise"): the same ink on the same paper, from map/floors.js,
       put on the folding panels so it still unfolds. Its box is the survey sheet's, so everything on the sheet lies where it
       did. Choosing where to go in keeps the 1859 survey. */
    const F0 = FLOORS.find(q => q.L === 0);
    function inkFace(on) {
      face.src = on && F0 ? "map/floor-1.png" : "map/sheet.jpg";
      map.classList.toggle("inked", !!(on && F0));
    }
    function showFloor(n, quiet) {
      floor = n; const F = FLOORS.find(q => q.L === n); if (!F) floor = 0; stack.hidden = open === "choose" || !FLOORS.length; turnBack.hidden = stack.hidden || floor === 0; turnNext.hidden = stack.hidden || floor === 3;
      /* the four floors are four sheets folded together: the ones still to come stick out on the right, the ones gone through on the left */
      Array.from(stack.children || []).forEach((s, k) => { const before = k < floor, d = before ? floor - k : k - floor + 1; s.className = before ? "l" : "r"; s.style.setProperty("--d", d); });
      low.hidden = !floor; downsMap.hidden = !!floor; rise.style.visibility = floor ? "hidden" : ""; $(".pp-ways").style.visibility = floor ? "hidden" : ""; if (floor) { map.classList.add("flat"); low.src = `map/floor-${floor + 1}.png`; low.alt = `Floor ${floor + 1} map`; }
      layBuild(); inkPaint(); scribShow(); if (!quiet && hooks.sound) hooks.sound("paper-fold");
    }
    /* No floor buttons (Ric, 2026-12-03: "when you click the right side of the page it goes to the next one, the left side
       goes back, and get rid of the floor 1-2-3-4 buttons"): a tap on the right half of the sheet turns to the next floor,
       on the left half back. Only a tap: a drag still moves the map, two fingers still zoom, and the pencil still draws. */
    function turn(by) { const n = floor + by; if (open !== "map" || !FLOORS.length || n < 0 || n > 3) return false; showFloor(n, true); if (hooks.sound) hooks.sound("page-turn");
      paper.classList.remove("next", "back"); void paper.offsetWidth; paper.classList.add(by > 0 ? "next" : "back"); return true; }
    turnBack.onclick = () => turn(-1); turnNext.onclick = () => turn(1);   // the arrows at the sides do the same
    const side = e => { const r = paper.getBoundingClientRect(); return e.clientX >= r.left + r.width / 2 ? 1 : -1; };
    let tap = null;
    hold.addEventListener("pointerdown", e => { /* the gravediggers' sheet and its Turn button are not the page: a tap on them never turns it (2026-12-04) */ if (e.target.closest && e.target.closest(".pp-g, .pp-rot")) { tap = null; return; } tap = !P.size || P.size === 1 && P.has(e.pointerId) ? { id: e.pointerId, x: e.clientX, y: e.clientY, t: performance.now() } : null; }, true);
    hold.addEventListener("pointerup", e => { const a = tap; tap = null; if (!a || a.id !== e.pointerId || e.button || inking || open !== "map" || !map.classList.contains("flat")) return;
      if (Math.hypot(e.clientX - a.x, e.clientY - a.y) > 8 || performance.now() - a.t > 500 || P.size > 1) return; turn(side(e)); }, true);
    hold.addEventListener("pointermove", e => { if (tap && e.pointerId !== tap.id) tap = null; if (P.size || inking || open !== "map") { hold.style.cursor = ""; return; } const s = side(e), n = floor + s; hold.style.cursor = FLOORS.length && n >= 0 && n <= 3 ? (s > 0 ? "e-resize" : "w-resize") : ""; });
    /* the gravediggers' map over floor 3: dragged, turned a quarter at a time, settling when it lies on the real ground */
    let gl = null;
    function layBuild() {
      lay2.textContent = ""; gl = null; if (floor !== 2 || !hooks.crownMap) return; const G = hooks.crownMap(); if (!G) return; const F = FLOORS.find(q => q.L === 2), f = fit(F);
      if (G.lined) { const [a, b] = toSheet(F, ...G.cut.tomb); lay2.innerHTML = `<svg class="pp-x" viewBox="-12 -12 24 24" style="left:${a}px;top:${b}px"><path d="M-8 -8L8 8M8 -8L-8 8"/></svg>`; return; }
      const size = G.cut.size * f.k, c = hooks.crownSheet(400); c.className = "pp-g"; c.style.width = c.style.height = size + "px"; const turn = document.createElement("button"); turn.className = "pp-rot"; turn.textContent = "Turn"; lay2.append(c, turn);
      gl = { c, turn, size, F, x: PW / 2, y: PH / 2, q: 0, id: G.id }; place2();
      /* brought close and flashing, more solid then nearly gone, so it is plain that it lies there to be moved (Ric,
         2026-12-10: "see that you can move it to find out where it is", then "Make it lightly flash. Like become more solid.
         Then go more invisible. Untill the grab it"); once picked up it stays half see-through */
      if (open === "map") { const VW = el.clientWidth, VH = el.clientHeight; z = Math.max(z, Math.min(2.2, 260 / size)); x = VW / 2 - gl.x * z; y = VH / 2 - gl.y * z; keepIn(); place(); }
      c.onpointerdown = e => { c.classList.add("held"); e.stopPropagation(); e.preventDefault(); try { c.setPointerCapture(e.pointerId); } catch (_) {} gl.drag = [e.clientX, e.clientY]; };
      c.onpointermove = e => { if (!gl.drag) return; gl.x += (e.clientX - gl.drag[0]) / z; gl.y += (e.clientY - gl.drag[1]) / z; gl.drag = [e.clientX, e.clientY]; place2(); };
      c.onpointerup = c.onpointercancel = () => { if (!gl || !gl.drag) return; gl.drag = null; settle(); };
      turn.onpointerdown = e => e.stopPropagation(); turn.onclick = e => { e.stopPropagation(); gl.q = (gl.q + 1) % 4; place2(); settle(); };
    }
    function place2() { if (!gl) return; gl.c.style.left = gl.x - gl.size / 2 + "px"; gl.c.style.top = gl.y - gl.size / 2 + "px"; gl.c.style.transform = `rotate(${gl.q * 90}deg)`; gl.turn.style.left = gl.x + gl.size / 2 + 6 + "px"; gl.turn.style.top = gl.y - gl.size / 2 + "px"; }
    function settle() { const f = fit(gl.F), x = gl.F.box[0] + (gl.x - f.x0) / f.k, y = gl.F.box[1] + (gl.y - f.y0) / f.k; hooks.crownLine(gl.id, x, y, gl.q, ok => { if (ok) { if (hooks.sound) hooks.sound("paper-fold"); layBuild(); } }); }
    function layTick() { if (floor === 2 && hooks.crownMap) { const G = hooks.crownMap(), has = !!G, lined = G && G.lined; if ((has && !lined) !== !!gl || (lined && !lay2.querySelector(".pp-x"))) layBuild(); } }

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
    function show() { const d = open === "draw"; $(".pp-draw").hidden = !d; $(".pp-tools").hidden = !!viewing; for (const b of el.querySelectorAll("[data-a]")) if (["pencil", "red", "rub"].includes(b.dataset.a)) b.setAttribute("aria-pressed", b.dataset.a === tool); $(".pp-no").textContent = `${page + 1} of ${PAGES}`; paint(); }
    function stroke(s, c = cx0) {
      const p = s.p;
      /* each tool's own ink: the eraser rubs out what is under it (Ric, 2026-12-03: "eraser doesnt work on scratch pad"; this
         line had gone out with the copied key's words in c7e5f088, so every stroke was drawn alike) */
      c.globalCompositeOperation = s.t === "rub" ? "destination-out" : "source-over"; c.lineCap = c.lineJoin = "round"; c.strokeStyle = s.t === "red" ? "rgba(150,40,30,.82)" : "rgba(45,42,40,.80)"; c.lineWidth = s.t === "rub" ? 26 : 2.6;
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
    el.addEventListener("click", e => { const b = e.target.closest("button");
      // a click anywhere but the open list or another thing closes the list; a click beside the close-up puts it back
      if (!menu.hidden && !e.target.closest(".pp-menu") && !(b && (b.dataset.t || b.dataset.tt || b.dataset.arm))) closeMenu();
      if (!lookEl.hidden && !b) { lookEl.hidden = true; return; }
      if (!b) return; if (b.dataset.o) return take(b.dataset.o);
      if (b.dataset.arm) { if (!world.me.arm || open !== "pack") return; if (menuFor === "arm") return closeMenu(); return openMenu({ id: "arm", what: world.me.arm }, b); }
      if (b.dataset.mn) { const t = thingOf(menuFor), a = b.dataset.mn; closeMenu(); if (!t) return; if (a === "use") return useOne(t); if (a === "drop") { hooks.drop(t.id); fill(); return; } if (a === "all") { for (const q of kin(t)) hooks.drop(q.id); fill(); return; } return inspect(t); }
      if (b.dataset.lookclose) { lookEl.hidden = true; return; }
      if (b.dataset.tt) { const t = world.me.bag.find(q => q.id === b.dataset.tt); if (!t || menuFor === t.id) return closeMenu(); return openMenu(t, b); }
      if (b.dataset.k != null) { if (heldDone) { heldDone = false; return; } take1(+b.dataset.k); return; }
      if (b.dataset.t) {
        const t = thingOf(b.dataset.t);
        if (!t || open === "search") return;
        if (menuFor === t.id) return closeMenu(); return openMenu(t, b);
      }
      if (b.dataset.a === "tear") { if (viewing) return; const s = data.pages[page]; if (!s.length) return hooks.say("There's nothing on this page."); if (!hooks.tear(s.slice())) return; if (hooks.sound) hooks.sound("paper-tear"); data.pages[page] = []; keep(); show(); return; } const a = b.dataset.a; if (!a) return; if (a === "undo") { data.pages[page].pop(); keep(); } else if (a === "prev") page = (page + PAGES - 1) % PAGES; else if (a === "next") page = (page + 1) % PAGES; else tool = a; show(); if (hooks.sound && ["prev", "next"].includes(a)) hooks.sound("page-turn"); });
    /* Take something out of the pack. */
    /* What can be done with a thing, dropped down under it (Ric, 2026-12-04: "Just use, drop, inspect"; no throwing from
       here, T still throws). A paper's Use is Read. Every paper is tucked in the notebook (RULES.tucked) rather than
       in the pack, and its tab drops down the same list. Inspect shows it up close over the pack, with a line about it. */
    const menu = $(".pp-menu"), lookEl = $(".pp-look"); let menuFor = null;
    const tucked = () => (world.RULES && world.RULES.tucked) || [];
    const USE = { cells: 1, matches: 1, candle: 1, oil: 1, lantern: 1, headlamp: 1, flashlight: 1, cross: 1, kit: 1, chalk: 1, crown: 1 };
    /* His own flashlight is a thing in the pack too (Ric, 2026-12-05: "make it so the flashlight is an item"): the rules keep
       it on him (`charge`, `lamp`, `torchless` in core.js), and here it is shown first, as "torch", in his hand or put away
       while something else is, with Use, Drop and Inspect like the rest. */
    const torch = () => { const p = world.me; return p.torchless ? null : { id: "torch", what: "flashlight", charge: p.charge, on: p.lamp, mine: true }; };
    const thingOf = id => id === "arm" ? (world.me.arm ? { id: "arm", what: world.me.arm } : null) : id === "torch" ? torch() : world.me.bag.find(q => q.id === id);
    /* the thing whose list is open says its name, the one time a finger can't hover (Ric, 2026-12-04: "I hate the words make
       it so you have to hover to see what the words are in the backpack") */
    let named = null; const name = n => { if (named && named.classList) named.classList.remove("on"); named = n; if (n && n.classList) n.classList.add("on"); };
    function closeMenu() { menu.hidden = true; menuFor = null; name(null); }
    /* the others in its place in the pack (a stack: bones ×3), for Drop all (2026-12-05); a thing alone has none */
    const kin = t => { const stack = (world.RULES && world.RULES.stack) || []; return t.mine || t.red || !stack.includes(t.what) || tucked().includes(t.what) ? [t] : world.me.bag.filter(q => q.what === t.what && !q.red); };
    function openMenu(t, b) {
      const paper = tucked().includes(t.what), opts = [];
      if (paper || USE[t.what]) opts.push(["use", paper ? "Read" : "Use"]);
      // the Crown's papers are the team's and stay in the notebook: no Drop (Ric, 2026-12-09: "you shouldnt be able to drop those type of notes")
      if (!((world.RULES && world.RULES.fixed) || []).includes(t.what)) { opts.push(["drop", "Drop"]); if (kin(t).length > 1) opts.push(["all", "Drop all"]); } opts.push(["look", "Inspect"]);
      menu.innerHTML = opts.map(([a, l]) => `<button data-mn="${a}" role="menuitem">${l}</button>`).join("");
      name(b); menuFor = t.id; const r = b.getBoundingClientRect(), R = el.getBoundingClientRect(), up = r.bottom + opts.length * 46 + 16 > R.bottom;
      menu.style.left = `${r.left + r.width / 2 - R.left}px`; menu.style.top = `${(up ? r.top : r.bottom) - R.top}px`; menu.classList.toggle("up", up); menu.hidden = false;
      const f = menu.querySelector("button"); if (f) f.focus({ preventScroll: true });
    }
    /* Papers not read yet (2026-12-05): their tab, and the notebook in the pack, carry a small mark until the paper is read
       once. Kept by the page for this game only (world.game), as the pencil on the map is; never acted or saved. */
    let seenOf = { game: null, ids: new Set() };
    const seen = () => { if (seenOf.game !== world.game) seenOf = { game: world.game, ids: new Set() }; return seenOf.ids; };
    const unread = t => tucked().includes(t.what) && !seen().has(t.id);
    function saw(id) { if (!id || seen().has(id)) return; seen().add(id); markBook(); }
    function useOne(t) {
      if (tucked().includes(t.what)) saw(t.id);
      /* a paper is read in the notebook, at its own page (2026-12-09, the notebook opened flat): taped in there, with
         Take it out for reading it beside the pack as before */
      // Read on a paper already showing in the open notebook takes it out, to read it large beside the pack, as before (a
      // torn-out page goes back into the sketchbook, as before)
      if (tucked().includes(t.what) && nb && !(t.what === "page" && open === "notes" && nb.showing(t.id))) { if (open === "notes") return nb.showing(t.id) ? hooks.use(t) : nb.open(t.id); const was = open; goto = t.id; openUp("notes"); if (was === "pack") { backTo = "pack"; shut.textContent = "Back to the pack"; } return; }
      if (t.what === "page") { const was = open; viewing = t; openUp("draw"); backTo = was === "notes" ? "notes" : "pack"; shut.textContent = "Put it back"; return; }
      if (t.what === "chalk") { marksRow.hidden = false; for (const m of marksRow.querySelectorAll("[data-m]")) m.setAttribute("aria-pressed", m.dataset.m === world.me.mark); return; }
      return hooks.use(t);
    }
    function inspect(t) {
      const pic = lookEl.querySelector(".pp-pic"), c = pics[kind(t)] ? pics[kind(t)]() : pics.page(), k = Math.max(2, Math.floor(260 / Math.max(c.width, c.height * 1.2)));
      pic.textContent = ""; pic.append(c); pic.style.width = `min(${c.width * k}px, 70vw)`;
      lookEl.querySelector("h2").textContent = NAME[kind(t)] + stateOf(t); lookEl.querySelector("p").textContent = DESC[kind(t)] || ""; lookEl.hidden = false;
      const f = lookEl.querySelector("button"); if (f) f.focus({ preventScroll: true });
    }
    /* The notebook opened flat (draw/notebook.js): your notes, then every paper taped in, tabs down its edge. It reads
       the papers from the rules and the page (crown.js draws each), and sends the cipher through the hooks to `act`. */
    let goto = null;
    const pageArt = t => { const k = document.createElement("canvas"); k.width = 1000; k.height = 700; const g = k.getContext && k.getContext("2d"); if (g) { for (const s of t.pic || []) stroke(s, g); g.globalCompositeOperation = "source-over"; } return k; };
    const nb = root.CatacombsNotebook ? root.CatacombsNotebook(nbEl, {
      items: () => world.me.bag.filter(q => tucked().includes(q.what)), name: t => NAME[kind(t)], unread, saw,
      body: t => (hooks.paper ? hooks.paper(t) : ""), piece: n => (hooks.piece ? hooks.piece(n) : null), gmap: () => (hooks.crownSheet ? hooks.crownSheet(420) : null), pageArt,
      text: i => (i ? data.more : data.text), write: (i, v) => { if (i) data.more = v; else data.text = v; keep(); },
      cipher: (id, cell, v, done) => (hooks.cipher ? hooks.cipher(id, cell, v, done) : done()), fit: () => hooks.fit && hooks.fit(), toMap: () => hooks.toMap && hooks.toMap(), takeOut: t => hooks.use(t),
      sound: n => hooks.sound && hooks.sound(n), dirt: () => (root.CatacombsAged ? root.CatacombsAged.dirtOf(world, world.me) : 0), seed: () => `${world.game}:${world.me.id}` }) : null;
    /* The Cata Guide (draw/guide.js; Ric, 2026-12-10: "you can add it to the game"): made afresh each time it is taken out,
       so it is shut and its front shows first, as in the mockup. What you write in it is this browser's own, with the
       notebook's (`data.guide`), never acted or saved. */
    let gd = null;
    const guideNotes = () => (data.guide && typeof data.guide === "object" ? data.guide : (data.guide = {}));
    function guide() {
      if (gd) gd.destroy(); gd = null; const G = root.CatacombsGuide, Mb = root.CatacombsMobs; if (!G || !Mb) return;
      gd = G(gdEl, { guide: Mb.GUIDE, mobs: Mb.MOBS, rules: world.RULES, text: k => guideNotes()[k] || "", write: (k, v) => { guideNotes()[k] = v; keep(); },
        dirt: () => (root.CatacombsAged ? root.CatacombsAged.dirtOf(world, world.me) : 0), sound: n => hooks.sound && hooks.sound(n === "page" ? "page-turn" : n === "open" ? "book-open" : "book-close") });
    }
    addEventListener("keydown", e => { if (open === "guide" && gd && !e.ctrlKey && !e.metaKey && !e.altKey && gd.key(e)) e.preventDefault(); });
    function take(o) { if (open !== "pack") return; if (o === "cells") { hooks.cells(); return; } openUp(o); backTo = "pack"; shut.textContent = "Back to the pack"; }
    /* The map, notebook or sketchbook taken out of the pack goes back into it when put away, so the pack is open again
       (Ric, 2026-12-03: "when exiting map or scratchpaper it should go to the backpack first"). Opened any other way
       (a key, the crown's screens), putting it away closes the papers as before. */
    let backTo = null;
    /* the first gravedigger's name in this game (rules/crown.js draws the three) */
    const firstMan = () => { const c = world.crown, m = c && c.state && c.state.a.men; return m ? m[0].name : "Jacques"; };
    /* What he carries besides the map, the books and the batteries (`bag` in core.js): drawn in the front of the
       pack. A click drops down what can be done with it (Use, Drop, Inspect); Drop puts it down at his feet. */
    /* the red candle (crown.js) is a candle to the rules and a thing of its own here: its picture, name and words */
    /* and the third man's skull (crown.js) is a skull to look at, with his name (Ric, 2026-12-04: "instead of a normal skull it should be named after the guy whose skull it is") */
    const kind = t => t && t.red ? "redcandle" : t && t.what;
    const deadMan = () => { const c = world.crown; return c && c.dead ? c.dead() : "The third man"; };
    const own = $(".pp-own"), marksRow = $(".pp-marks"), NAME = { kit: "First aid kit", chalk: "Chalk", page: "A torn-out page", bone: "A bone", skull: "A skull", can: "A tin can", bottle: "A bottle", crowbar: "Crowbar", pick: "Quarryman's pick", knife: "Knife", bar: "Iron bar", bat: "Baseball bat", sledge: "Sledgehammer", pistol: "Pistol", rifle: "Bolt-action rifle", revolver: "Revolver", rounds: "Rounds", cup: "A gold cup", tooth: "A milk tooth", sou: "A sou", earth: "Wet earth", cross: "A cross", totem: "A totem", cells: "Batteries", matches: "Matches", candle: "A candle", oil: "Lamp oil", lantern: "Oil lantern", headlamp: "Headlamp",
      letter: "The archivist's letter", confession: "The confession", get note() { return `${firstMan()}'s note`; }, scrap: "The Poem", slip: "A note", redcandle: "Red candle", piece: "Map piece", gmap: "The gravediggers' map", get gskull() { return `${deadMan()}'s skull`; }, crown: "The King's Crown", flashlight: "Flashlight" };
    /* how much is left in a light, in words (as the kit's is), and whether it is burning or on */
    const STATE = { matches: t => ` (${t.n})`, rounds: t => ` (${t.n})`, candle: t => (t.lit ? " (lit)" : t.left < .3 ? " (burnt low)" : t.left < .75 ? " (half burnt)" : ""), get redcandle() { return this.candle; }, oil: t => (t.left < .5 ? " (half full)" : ""),
      lantern: t => (t.lit ? " (lit)" : t.oil > .9 ? " (full)" : t.oil > .3 ? "" : t.oil > .005 ? " (low)" : " (no oil)"), cross: t => (t.left == null || t.left > .9 ? "" : t.left > .5 ? " (cracked)" : " (badly cracked)"), headlamp: t => (world.me.use === t.id ? (t.on ? " (on)" : " (off)") : left(t)), flashlight: t => (t.mine && !world.me.use ? " (in your hand)" : left(t)) };
    /* a beam put away: on, it is still running down (core.js, `switched`); else how much its batteries have left */
    const left = t => (t.charge <= 0 ? " (flat)" : t.on ? " (left on)" : t.charge < .3 ? " (going flat)" : "");
    const stateOf = t => (STATE[kind(t)] ? STATE[kind(t)](t) : t.what === "kit" ? (t.left > .9 ? "" : t.left > .5 ? " (most of it left)" : t.left > .2 ? " (about half left)" : t.left > .005 ? " (nearly empty)" : " (empty)") : "");
    /* what Inspect says about each thing: what it is, plainly, and never what it is for in a puzzle */
    const DESC = { kit: "A first aid kit: dressings, tape and iodine, enough for a few wounds.", chalk: "A stick of white chalk, for marking the walls so you can find your way back.", page: "A page torn out of your sketchbook and folded twice.", slip: "A scrap of paper, folded small. It was not in your pack before.",
      bone: "A long bone out of the walls, dry and light.", skull: "A skull, brown with age.", can: "An empty tin can.", bottle: "An empty glass bottle.", crowbar: "A crowbar, rusted at the bend.", pick: "A quarryman's pick, the handle worn smooth.", knife: "A knife.", bar: "A length of iron bar.", bat: "A baseball bat.", sledge: "A sledgehammer. Heavy.",
      pistol: "A pistol.", rifle: "A bolt-action rifle.", revolver: "A revolver.", rounds: "Loose rounds.", cup: "A gold cup, heavier than it looks.", tooth: "A small milk tooth. It was not in your pack before.", sou: "An old copper sou, worn smooth. It was not in your pack before.", earth: "A handful of wet earth and grit. It was not in your pack before.", cross: "A wooden cross.", totem: "A small carved totem.", cells: "Batteries for the flashlight.", matches: "A box of matches.", candle: "A candle.", redcandle: "A stub of dark red wax, wrapped in the scrap.", oil: "A flask of lamp oil.", lantern: "An oil lantern.", headlamp: "A headlamp, to wear on your head. Left on in the pack, it runs its batteries down.", flashlight: "A flashlight. Left on in the pack, it runs its batteries down.",
      letter: "A letter, folded small. The ink has gone brown.", confession: "The page that came with the letter.", get note() { return `${firstMan()}'s note, written in symbols.`; }, scrap: "A scrap of paper.", piece: "A piece of an old map, torn along its folds. Fit all three on the pack's table.", gmap: "The gravediggers' map, put together from its pieces. Use it to lay it over your map.", get gskull() { return `${deadMan()}'s skull, brown with age. `; }, crown: "The King's Crown: patched gold, five fleurs-de-lis and mismatched stolen jewels." };
    /* Twelve places (step 4, Ric, 2026-12-01: "Stack + 12 places"). Things of a kind share one (RULES.stack), drawn as a
       little pile with how many on it (2026-12-05, Ric: "Pile can show number on it").
       Where they go (2026-12-05, Ric: "make it feel more like a backpack and less of an inventory", from the mockup
       docs/mockups/catacombs/backpack.html): the map, notebook and sketchbook stand in the sleeve at the back; six of the
       places are elastic loops that hold small things upright (batteries among them: "they are pretty important"), and
       six are the floor of the bag, where big things lie. A small thing goes to a loop first and a big one to the floor,
       and either takes the other's place when its own are full, so how much the pack holds is what it was. The flashlight
       stands in the side pocket and the weapon hangs from its strap; neither is one of the twelve.
       Measured in the pack's own pixels (260 by 260, `bag`), every picture at one scale, K of its pixels to one of the
       pack's. The pictures lie under the front of the pack (`bagfront`), the buttons over it, so a thing's feet are in
       its loop and its name still shows on a hover. */
    // the notebook in the pack carries the mark while any paper in it is unread
    function markBook() { const nb = $('[data-o="notes"]'); if (nb && nb.classList) nb.classList.toggle("new", world.me.bag.some(unread)); }
    const BW = 260, K = .7, LW = 31, LOOPS = [0, 1, 2, 3, 4, 5].map(i => 37 + LW * i), FLOOR = [[82, 192], [134, 189], [186, 194], [88, 228], [138, 231], [190, 226]];
    const SMALL = ["chalk", "cells", "matches", "candle", "redcandle", "bone", "can", "bottle", "cross", "cup", "sou", "earth", "tooth", "totem", "rounds", "knife", "flashlight"];
    const ones = $(".pp-ones"), lifts = {}, pc = v => (v / BW * 100).toFixed(3) + "%";
    const bagAt = (e, x, y, u, v) => { e.style.left = pc(x); e.style.top = pc(y); if (u != null) e.style.width = pc(u); if (v != null) e.style.height = pc(v); };
    // a picture turned a quarter, head up (to stand in a loop or a pocket) or on its side (to lie on the floor)
    const quarter = (c, up) => { const o = document.createElement("canvas"); o.width = c.height; o.height = c.width; const x = o.getContext("2d"); if (up) { x.translate(0, c.width); x.rotate(-Math.PI / 2); } else { x.translate(c.height, 0); x.rotate(Math.PI / 2); } x.drawImage(c, 0, 0); return o; };
    // two or three of a kind together, the ones behind a little darker
    function pile(c, n, dx, dy) { n = Math.min(n || 1, 3); if (n < 2) return c; const o = document.createElement("canvas"); o.width = c.width + (n - 1) * Math.abs(dx); o.height = c.height + (n - 1) * Math.abs(dy); const x = o.getContext("2d");
      for (let i = n - 1; i >= 0; i--) { x.filter = i ? `brightness(${1 - .18 * i})` : "none"; x.drawImage(c, i * dx, dy < 0 ? i * -dy : (n - 1 - i) * dy); } return o; }
    function stand(c, x, y, key, cls) { c.className = "pp-thing" + (cls ? " " + cls : ""); bagAt(c, x, y, c.width * K); own.append(c); lifts[key] = c; }
    const labelOf = (g, t) => NAME[kind(t)] + (g.length > 1 ? ` ×${g.length}` : "") + stateOf(t);
    function button(t, g, hit, x, y, u) { const b = document.createElement("button"), sp = document.createElement("span"); b.className = "pp-it"; b.dataset.t = t.id; bagAt(b, ...hit); sp.textContent = labelOf(g, t); b.append(sp); ones.append(b);
      if (g.length > 1) { const n = document.createElement("i"); n.className = "pp-n"; n.textContent = g.length; bagAt(n, x + u - 3, y - 6); ones.append(n); } }
    const picOf = t => (pics[kind(t)] ? pics[kind(t)]() : pics.page());
    function fill() {
      own.textContent = ""; ones.textContent = ""; marksRow.hidden = true; const stack = (world.RULES && world.RULES.stack) || [], at = new Map(), groups = [];
      const papers = tucked(), n = world.me.bag.filter(t => papers.includes(t.what)).length, nb = $('[data-o="notes"] span'); if (nb) nb.textContent = n ? `Notebook (${n} paper${n > 1 ? "s" : ""})` : "Notebook"; markBook();
      for (const t of world.me.bag) { if (papers.includes(t.what)) continue; const k = stack.includes(t.what) && !t.red ? t.what : t.id; if (at.has(k)) at.get(k).push(t); else { const g = [t]; at.set(k, g); groups.push(g); } }
      // the books, standing in the sleeve with their tops showing
      { const ws = ["map", "notes", "draw", "guide"], cs = ws.map(w => pics[w]()), gap = 7; let x = 130 - (cs.reduce((a, c) => a + c.width * K, 0) + gap * (ws.length - 2) + 2) / 2;   // the Guide is shoved in 2 from the sketchbook
        cs.forEach((c, i) => { const w = ws[i], u = c.width * K, y = 110 - c.height * K - (w === "notes" ? 4 : 0), sp = w === "guide";
          // the Guide's spine is narrow, so its button is wider than the picture and it slides further out on a hover
          stand(c, x, y, w, sp ? "book spine" : "book"); bagAt($(`[data-o="${w}"]`), x - (sp ? 5 : 2), y - 2, u + (sp ? 10 : 4), 100 - y); x += u + (ws[i + 1] === "guide" ? 2 : gap); }); }
      const loops = [], floor = [];
      for (const g of groups.slice(0, 12)) (SMALL.includes(kind(g[0])) ? (loops.length < 6 ? loops : floor) : (floor.length < 6 ? floor : loops)).push(g);
      // in a loop: upright, side by side as many as fit, the number says the rest
      loops.forEach((g, i) => { const t = g.find(q => q.lit) || g[0]; let c = picOf(t); if (c.width > c.height * 1.3) c = quarter(c, true);
        const room = 52, dx = g.length > 1 ? Math.max(4, Math.min(Math.round(c.width * .55), Math.floor((room - c.width) / (g.length - 1)))) : 0;
        c = pile(c, dx ? Math.min(g.length, 1 + Math.floor((room - c.width) / dx)) : 1, dx, 0);
        const u = c.width * K, x = LOOPS[i] + LW / 2 - u / 2, y = 165 - c.height * K; stand(c, x, y, t.id); button(t, g, [LOOPS[i], 120, LW, 50], x, y, u); });
      // on the floor: lying down, a long thing on its side, more than one in a little pile
      floor.forEach((g, i) => { const t = g.find(q => q.lit) || g[0]; let p = picOf(t); if (p.height > p.width * 1.6) p = quarter(p, false);
        const c = pile(p, g.length, Math.round(p.width * .4), -Math.round(p.height * .2)), u = c.width * K, v = c.height * K, [cx, cy] = FLOOR[i], x = cx - u / 2, y = cy - v / 2, hu = Math.max(u, 36) + 6, hv = Math.max(v, 30) + 6;
        stand(c, x, y, t.id); button(t, g, [cx - hu / 2, cy - hv / 2, hu, hv], x, y, u); });
      // his own flashlight, head up in the side pocket
      { const t = torch(); if (t) { const c = quarter(pics.flashlight(), true), u = c.width * K, x = 17 - u / 2, y = 156 - c.height * K; stand(c, x, y, "torch"); button(t, [t], [3, 108, 28, 40], x, y, u); } }
      // the weapon, hanging from its strap on the other side
      { const a = world.me.arm, loop = $(".pp-loop"), sp = loop.querySelector("span"); loop.hidden = !a; if (sp) sp.textContent = a ? NAME[a] || "" : "";
        if (a && pics[a]) { const c = pics[a](), u = c.width * K, v = c.height * K; stand(c, 238 - u / 2, 106, "arm", "pp-armed"); bagAt(loop, 226, 100, 28, v + 10); } }
    }
    // pointing at a thing lifts its picture a little, as it did when the picture was in the button
    { const keyOf = b => b.dataset.o || b.dataset.t || (b.dataset.arm ? "arm" : ""), hits = $(".pp-hits");
      for (const [ev, on] of [["pointerover", true], ["pointerout", false], ["focusin", true], ["focusout", false]]) hits.addEventListener(ev, e => { const b = e.target && e.target.closest && e.target.closest(".pp-it"), c = b && lifts[keyOf(b)]; if (c) c.classList.toggle("up", on); }); }
    /* ---- what he is going through ----  its places, turned over one at a time (core.js, `rummage`), beside the open
       pack. What turns up is taken into the pack with a click (or Enter). */
    const find = $(".pp-find"), slotsEl = $(".pp-slots"), findSay = find.querySelector("p"); let cells = [], now = null;
    function lay(b) {
      slotsEl.textContent = ""; cells = b.slots.map((t, k) => { const s = document.createElement("button"); s.className = "pp-slot"; s.dataset.k = k; const i = document.createElement("i"), d = document.createElement("div"), n = document.createElement("span"), v = root.CatacombsThings ? root.CatacombsThings.cover(b.what, k + Math.floor(b.s * 60)) : document.createElement("div"); d.className = "pp-pic"; v.classList.add("pp-cov"); s.append(d, n, v, i); slotsEl.append(s); return { s, i, d, n, v, was: undefined }; });
      { const h = find.querySelector("h2"), t = hooks.title ? hooks.title(b.what) : ""; h.textContent = t || " "; }   /* the slot in the skulls goes untitled, its place kept so the slots still sit in the hollow (Ric, 2026-12-04: "They know what it is") */ find.dataset.what = b.what; slotsEl.style.setProperty("--n", b.what === "niche" || b.slots.length === 4 ? 2 : 3);
      // what it is the inside of, at the same size of pixel as the pack
      const pic = $(".pp-in"); pic.textContent = ""; if (root.CatacombsThings) { const z = find.getBoundingClientRect(), px = innerWidth < 700 ? 2.4 : 3; pic.append(root.CatacombsThings.panel(b.what, (find.offsetWidth || z.width || 300) / px, (find.offsetHeight || z.height || 300) / px)); }
    }
    function look(p) {
      const o = p.into; if (!o) return openUp(null); const b = world.box(o); if (now !== b) { now = b; lay(b); }
      const part = 1 - p.search / world.RULES.slot;
      cells.forEach((c, k) => {
        const t = k < b.shown ? b.slots[k] : undefined, st = k < b.shown ? (t ? "has" : "empty") : k === b.shown ? "busy" : "shut";
        const done = st === "busy" ? Math.max(0, Math.min(1, part)) : st === "shut" ? 0 : 1; c.i.style.width = (st === "busy" ? done * 100 : 0) + "%"; if (c.done !== done) { c.done = done; c.v.style.clipPath = `inset(0 0 ${done * 100}% 0)`; c.v.style.transform = `translateY(${-done * 16}%) rotate(${st === "busy" ? Math.sin(done * 19) * 2.4 : 0}deg)`; }
        const said = t ? (NAME[kind(t)] || "") + stateOf(t) : ""; if (c.was === t && c.st === st && c.said === said) return;
        // a slot says how much there is, as the pack does: "Matches (7)", "A candle (half burnt)", "Rounds (3)" (2026-12-05)
        c.was = t; c.st = st; c.said = said; c.s.className = "pp-slot " + st; c.d.textContent = ""; c.n.textContent = said; if (said && c.n.offsetHeight > 24) c.s.classList.add("two"); if (t && pics[kind(t)]) c.d.append(pics[kind(t)]());
        c.s.setAttribute("aria-label", t ? said + ". Enter takes it; right-click or hold to look at it." : st === "empty" ? "Nothing" : st === "busy" ? "Searching" : "Not searched yet"); c.s.disabled = !t;
      });
      // the wall slot says nothing once both things show (Ric, 2026-12-04: "I don't [want] the that's everything text")
      const got = b.slots.some(t => t), line = told && performance.now() < told.until ? told.text : b.shown < b.slots.length ? (world.lightOf(p) < .05 ? "By feel, in the dark." : "") : got ? (b.what === "niche" ? "" : "That's everything.") : hooks.none ? hooks.none(b) : ""; if (findSay.textContent !== line) findSay.textContent = line;
    }
    /* What the search says for a moment under its slots, where the eye already is: the overlay over the rest of the screen
       left the game's own line at the foot of it too dim to read (2026-12-05). `full` also shakes the place that was
       tried, so it is plain which thing did not go in. */
    let told = null, tried = -1;
    const tell = (text, secs = 2.5) => { told = { text, until: performance.now() + secs * 1000 }; if (open === "search") look(world.me); };
    function full() { if (open !== "search") return false; tell("The pack is full."); const c = cells[tried]; if (c) { c.s.classList.remove("nope"); void c.s.offsetWidth; c.s.classList.add("nope"); setTimeout(() => c.s.classList.remove("nope"), 450); } return true; }
    const take1 = k => { tried = k; if (hooks.grab && hooks.grab(k)) { fill(); look(world.me); } };
    /* Looking at a thing before taking it (2026-12-05): a right-click, or holding a finger on it, shows it up close as
       Inspect does in the pack. A hold does not also take it. */
    let held = null, heldDone = false;
    slotsEl.addEventListener("contextmenu", e => { const s = e.target.closest(".pp-slot"); if (!s) return; e.preventDefault(); const b = world.me.into && world.box(world.me.into), t = b && b.slots[+s.dataset.k]; if (t && +s.dataset.k < b.shown) inspect(t); });
    slotsEl.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") return; const s = e.target.closest(".pp-slot"); if (!s) return; heldDone = false; clearTimeout(held); held = setTimeout(() => { const b = world.me.into && world.box(world.me.into), t = b && b.slots[+s.dataset.k]; if (t && +s.dataset.k < b.shown) { heldDone = true; inspect(t); } }, 450); });
    for (const t of ["pointerup", "pointercancel", "pointerleave"]) slotsEl.addEventListener(t, () => clearTimeout(held));
    /* Nothing is dragged into or out of the pack any more (Ric, 2026-12-04: "remove dragging … This mechanic has been
       finicky"): a click takes what turns up in a search, and a thing is put down by Drop on its list. The weapon on its
       loop drops down the same list. */
    marksRow.addEventListener("click", e => { const b = e.target.closest("[data-m]"); if (!b) return; hooks.marked(b.dataset.m);   /* the page sets it (index.html `act`), so it is the same step for everybody in a server */ });
    /* A page taken out of the pack is looked at, not drawn on. */
    let viewing = null;

    function anim(n, cls) { n.classList.remove("out", "unfold", "lift"); void n.offsetWidth; n.classList.add(cls); }
    function openUp(what, say) {
      if (hooks.opened) hooks.opened(what);
      clearTimeout(closing); closeMenu(); lookEl.hidden = true; const was = open; open = what; backTo = null; el.hidden = !what; if (what !== "draw") viewing = null; if (!what) { if (nb) nb.blur(); if (line) { delete line.id; line = null; keep(); } P.clear(); viewing = null; if (was) hooks.closed(); return; }
      bag.hidden = what !== "pack" && what !== "search"; find.hidden = what !== "search"; bag.classList.toggle("finding", what === "search"); now = null; map.hidden = what !== "map" && what !== "choose"; book.hidden = what !== "draw"; nbEl.hidden = what !== "notes"; gdEl.hidden = what !== "guide"; el.classList.toggle("choosing", what === "choose"); ask.hidden = what !== "choose"; ask.textContent = say || ""; shut.textContent = what === "choose" ? "Back" : what === "pack" ? "Close the pack" : what === "search" ? "Leave it" : viewing ? "Put it back" : "Put away";
      if (!was) { lx = mx; ly = my; }
      if (what === "map" || what === "choose") {
        // Reopening on a lower floor skips unfolding, so reset the closing animation here.
        map.classList.remove("out");
        const VW = el.clientWidth, VH = el.clientHeight; z = Math.min(1.15, Math.max(.34, Math.min(VW * .94 / PW, VH * (what === "choose" ? .74 : .86) / PH))); if (VW < 700) z = .37; x = (VW - PW * z) / 2; if (VW < 700) x = VW / 2 - PW * z * .554; y = (VH - PH * z) / 2 + (what === "choose" ? 14 : 0);
        if (VW < 700 && what === "map" && !world.offMap(world.me)) { z = .75; const [a, b] = spot(world.me); x = VW / 2 - a * z; y = VH / 2 - b * z; }
        inking = false; pen1 = null; penBar();
        inkFace(what === "map"); showFloor(what === "choose" ? 0 : (FLOORS.length ? Math.min(3, world.me.level || 0) : 0), true);
        place(); if (!floor) unfold(); else flat();   /* opened on a lower floor: floor 1 lies flat underneath, not half-folded when you turn back to it */ for (const b of el.querySelectorAll(".pp-way")) b.tabIndex = what === "choose" ? 0 : -1;
      } else if (what === "pack") { fill(); anim(bag, "lift"); if (hooks.sound && was !== "pack") hooks.sound("pack-open"); setTimeout(() => open === "pack" && $(".pp-it").focus({ preventScroll: true, focusVisible: false }), 60); }
      else if (what === "search") { fill(); anim(bag, "lift"); }
      else if (what === "notes") { anim(nbEl, "lift"); const at = goto; goto = null; if (nb) nb.open(at); if (hooks.sound && what !== was) hooks.sound("book-open"); if (!at) setTimeout(() => open === "notes" && nb && nb.focus(), 60); }
      else if (what === "guide") { anim(gdEl, "lift"); guide(); if (hooks.sound && what !== was) hooks.sound("book-open"); }
      else { anim(book, "lift"); show(); if (hooks.sound && what !== was) hooks.sound("book-open"); }
      tick(.5);
    }
    /* Down out of sight before it is gone. */
    function away() { if (!open) return; if (!lookEl.hidden) { lookEl.hidden = true; return; } if (!menu.hidden) { closeMenu(); return; } if (open === "choose") return hooks.back(); if (hooks.sound && ["notes", "draw", "guide"].includes(open)) hooks.sound("book-close");
      if (hooks.sound && open === "map") hooks.sound("paper-fold");
      if (hooks.sound && open === "pack") hooks.sound("pack-close");
      const n = open === "map" ? map : open === "pack" || open === "search" ? bag : open === "notes" ? nbEl : open === "guide" ? gdEl : book, gen = open, back = ["map", "notes", "draw", "guide"].includes(open) ? backTo : null; anim(n, "out"); if (nb) nb.blur(); clearTimeout(closing); closing = setTimeout(() => open === gen && openUp(back), 260); }
    shut.onclick = away;
    /* The Borrowed (mobs.js, Ric 2026-12-02): while the notebook is open he writes in it, a line at a time as if typed;
       while the map is open he draws on it, in pencil, where you are looking. Both are this browser's own, as the
       notebook always was; the map's marks last until the page is closed. */
    const typing = [];
    function scrawl(line) { const add = (data.text && !data.text.endsWith("\n") ? "\n" : "") + line + "\n"; for (const ch of add) typing.push(ch); if (typing.length === add.length) typeOn(); }
    function typeOn() { if (!typing.length) return; data.text += typing.shift(); if (nb && open === "notes") nb.sync(); keep(); setTimeout(typeOn, 70 + Math.random() * 120); }
    /* His pencil is on the sheet you were looking at, in this game only (2026-12-09): one canvas a floor, kept for
       `world.game` as your own pencil is (`inkGame`), and shown only with its own floor, never on the survey you choose
       a way in from. It used to be one canvas over every sheet, which kept his marks on all four floors and into the next
       game. Where you are is marked only on floor 1 (Ric, 2026-12-03), so his mark falls near you only there. */
    var scrib = { game: null, c: [] };   // var: showFloor may ask before this line has run
    function scribOn(n) {
      if (scrib.game !== world.game) { for (const c of scrib.c) if (c) c.remove(); scrib = { game: world.game, c: [] }; }
      let c = scrib.c[n]; if (!c) { c = scrib.c[n] = document.createElement("canvas"); c.width = PW; c.height = PH; c.className = "pp-scrib"; c.dataset.floor = n; c.style.cssText = "position:absolute;left:0;top:0;width:100%;height:100%;pointer-events:none"; paper.append(c); }
      scribShow(); return c;
    }
    function scribShow() { if (scrib) scrib.c.forEach((c, n) => { if (c) c.style.display = scrib.game === world.game && open !== "choose" && n === floor ? "" : "none"; }); }
    function scribble(seed) {
      let r = seed >>> 0; const rnd = () => ((r = Math.imul(r ^ (r >>> 15), 2246822507) + 0x9e3779b9 >>> 0) / 4294967296);
      const g = scribOn(floor).getContext("2d"), [cx, cy] = floor || world.me.level || world.offMap(world.me) ? [PW * (.2 + .6 * rnd()), PH * (.2 + .6 * rnd())] : spot(world.me), x0 = cx + (rnd() - .5) * 260, y0 = cy + (rnd() - .5) * 200, kind = Math.floor(rnd() * 4);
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
    /* ---- the red one at your pack (HORROR-2, "Made well"). Ported 2026-12-06 from Ric's approved preview,
       docs/mockups/catacombs/red-one-preview.html (catacombs/docs/RED-ONE-HANDOFF.md says what he settled on):
       the same sprites (draw/red-face.png, draw/red-hand-poses.png), the same placing, timing, beam tests, mask and
       draw order, with the game's own paper light in place of the preview's slider and pointer.
       Open the pack while he is in it (the rules' `redhand`, first visit, or `redface`, second) and he is already
       there: his hand curled over the rim at one of the four edges, its knuckles pulling the seam, or his face peeking
       round the left or right edge, eyes glowing, brightest with your light off. He stays until your light finds him:
       the beam's average over the visible face reaching 65% (50% in the first pass; Ric, 2026-12-06: "it needs a bit more light"), or 53% just inside the rim for the hand (aim, falloff and
       the light's power all count). Then the face slips away in 278 ms with a giggle, or the hand lets go and tucks
       under the rim over a steady 1.77 s with a scrape of canvas. The sound comes when he goes, not when the pack
       opens. Close-up setting: Full plays it; Still (and a device asking for less motion) holds him still until he is
       noticed, then cuts him away; Off shows nothing and only plays the sound. Drawn only by the page, from the rules'
       events; nothing here changes the world. Three canvases on the preview's 360 × 340 stage (the pack at 50, 40):
       behind the pack, in front of it, and his eyes' glow over the dark. ---- */
    const redOne = (() => {
      const W = 360, H = 340, bagX = 50, bagY = 40;
      const timing = { face: { exit: 278 }, hand: { travel: 1770 } };
      const spots = { left: { x: 72, inward: [1, 0] }, right: { x: 288, inward: [-1, 0] }, top: { inward: [0, 1] }, bottom: { inward: [0, -1] } };
      const handSpots = { top: { x: 146, y: 44, angle: 0 }, left: { x: 73, y: 158, angle: -Math.PI / 2 }, right: { x: 287, y: 158, angle: Math.PI / 2 }, bottom: { x: 182, y: 294, angle: Math.PI } };
      const edges = { face: ["left", "right"], hand: ["top", "left", "right", "bottom"] };
      const lightCore = 10, lightReach = 140, faceNotice = .65, handNotice = .53, fullReach = 50, tuckAt = .74;
      const smooth = t => t * t * (3 - 2 * t);
      let ready = null;
      function setup() {
        if (ready) return ready;
        const bagArt = pics.bag(), front = pics.bagfront(), face = new Image(), hand = new Image();
        const faceLayer = art(84, 64, () => {}), eyesLayer = art(84, 64, () => {});
        const packMask = art(260, 260, ({ x }) => { x.drawImage(bagArt, 0, 0); x.drawImage(front, 0, 0); });
        const packAlpha = packMask.getContext("2d").getImageData(0, 0, 260, 260).data, visibleFace = {};
        const behindPack = (x, y) => { x = Math.round(x - bagX); y = Math.round(y - bagY); return x >= 0 && y >= 0 && x < 260 && y < 260 && packAlpha[(y * 260 + x) * 4 + 3] >= 128; };
        const restingFace = s => { const d = spots[s].inward[0]; return { x: spots[s].x - 16 * d, y: 125, angle: -4 * d * Math.PI / 180 }; };
        face.addEventListener("load", () => {
          const layer = faceLayer.getContext("2d"); layer.drawImage(face, 0, 0);
          // some of the face stays buried even with the beam straight on it
          const shadow = layer.createLinearGradient(2, 0, 80, 58); shadow.addColorStop(0, "rgba(8,2,4,.65)"); shadow.addColorStop(.37, "rgba(8,2,4,.21)"); shadow.addColorStop(.62, "rgba(8,2,4,.12)"); shadow.addColorStop(1, "rgba(8,2,4,.68)");
          layer.globalCompositeOperation = "source-atop"; layer.fillStyle = shadow; layer.fillRect(0, 0, 84, 64); layer.globalCompositeOperation = "source-over";
          // the glow follows the painted irises, leaving the pupils and lids alone
          const irises = [{ x: 30.5, y: 19.4, halo: .29, pixels: [[30, 18, 74], [31, 18, 61], [29, 19, 45], [30, 19, 158], [31, 19, 118], [32, 19, 54]] }, { x: 53.5, y: 20.1, halo: .25, pixels: [[53, 19, 116], [54, 19, 52], [53, 20, 79]] }];
          const em = eyesLayer.getContext("2d");
          for (const iris of irises) { const halo = em.createRadialGradient(iris.x, iris.y, 0, iris.x, iris.y, 3.8); halo.addColorStop(0, `rgba(195,136,20,${iris.halo})`); halo.addColorStop(1, "rgba(195,136,20,0)"); em.fillStyle = halo; em.fillRect(iris.x - 4, iris.y - 4, 8, 8);
            for (const [x, y, red] of iris.pixels) { layer.fillStyle = `rgb(${red},${Math.round(red * .78)},${Math.round(red * .20)})`; layer.fillRect(x, y, 1, 1); const g = Math.round(red * .80); em.fillStyle = `rgb(${g},${Math.round(g * .82)},${Math.round(g * .20)})`; em.fillRect(x, y, 1, 1); } }
          // the points of the face showing beside the pack, for the beam's average
          const alpha = layer.getImageData(0, 0, 84, 64).data;
          for (const s of edges.face) { const pose = restingFace(s), cos = Math.cos(pose.angle), sin = Math.sin(pose.angle), pts = [];
            for (let y = 0; y < 64; y += 3) for (let x = 0; x < 84; x += 3) { if (alpha[(y * 84 + x) * 4 + 3] < 128) continue; const dx = x - 42, dy = y - 32, sx = pose.x + dx * cos - dy * sin, sy = pose.y + dx * sin + dy * cos; if (!behindPack(sx, sy)) pts.push([sx, sy]); }
            visibleFace[s] = pts; }
        });
        face.src = HOME + "draw/red-face.png"; hand.src = HOME + "draw/red-hand-poses.png";
        // the hand: seven poses from most curled to spread, played in reverse as it lets go, the leading fingertip kept in place
        const gripFrames = [{ cell: 0, until: 9, tip: 49, x: 0 }, { cell: 1, until: 15, tip: 58, x: -1 }, { cell: 2, until: 22, tip: 59, x: 1 }, { cell: 3, until: 29, tip: 66, x: 0 }, { cell: 4, until: 36, tip: 68, x: 2 }, { cell: 5, until: 43, tip: 71, x: 1 }, { cell: 6, until: Infinity, tip: 73, x: 0 }];
        const gfw = 40, gfh = 74, gripOrigin = 28, gripWidth = 44, gripHeight = 82;
        const gripPose = art(gripWidth, gripHeight, () => {}), gripBehind = art(gripWidth, gripHeight, () => {}), gripFront = art(gripWidth, gripHeight, () => {});
        const pose = gripPose.getContext("2d"), back = gripBehind.getContext("2d"), frontContext = gripFront.getContext("2d");
        const cuff = back.createLinearGradient(0, gripOrigin - 21, 0, gripOrigin + 2); cuff.addColorStop(0, "rgba(0,0,0,0)"); cuff.addColorStop(.43, "rgba(0,0,0,.13)"); cuff.addColorStop(1, "rgba(0,0,0,.91)");
        const gripShade = frontContext.createLinearGradient(0, gripOrigin - 12, 0, gripOrigin + 38); gripShade.addColorStop(0, "rgba(20,5,6,.5)"); gripShade.addColorStop(.25, "rgba(33,8,8,.06)"); gripShade.addColorStop(.47, "rgba(20,5,6,.12)"); gripShade.addColorStop(.72, "rgba(12,3,4,.32)"); gripShade.addColorStop(1, "rgba(10,3,4,.29)");
        const gripCrest = art(gripWidth, gripHeight, ({ x }) => { const mask = x.createImageData(gripWidth, gripHeight);
          for (let col = 0; col < gripWidth; col++) { const edge = Math.abs(col - gripWidth / 2) / (gripWidth / 2), crest = -13 + 11 * edge * edge + (col / gripWidth - .5) * 3;   // the middle of the palm crests the roll before its outside fingers
            for (let row = 0; row < gripHeight; row++) { const t = Math.max(0, Math.min(1, (row - gripOrigin - crest) / 11)); mask.data[(row * gripWidth + col) * 4 + 3] = Math.round(255 * smooth(t)); } }
          x.putImageData(mask, 0, 0); });
        // the rim pulled by his knuckles: pack pixels shifted along the seam where he holds it
        const packedBag = packMask, stretchedBag = art(260, 260, () => {}), sc = stretchedBag.getContext("2d"), packedPixels = packedBag.getContext("2d").getImageData(0, 0, 260, 260).data;
        const rimHalf = 31, rimBack = 8, rimFront = 20;
        const rimPatches = Object.fromEntries(edges.hand.map(e => { const [dx, dy] = spots[e].inward, { x, y } = handSpots[e], baseX = x - bagX, baseY = y - bagY;
          const left = baseX - Math.abs(dy) * rimHalf + Math.min(-dx * rimBack, dx * rimFront), top = baseY - Math.abs(dx) * rimHalf + Math.min(-dy * rimBack, dy * rimFront), span = 2 * rimHalf + 1, depth = rimBack + rimFront + 1;
          return [e, { dx, dy, baseX, baseY, left, top, pixels: sc.createImageData(dx ? depth : span, dy ? depth : span) }]; }));
        ready = { face, hand, faceLayer, eyesLayer, packMask, visibleFace, restingFace, gripFrames, gfw, gfh, gripOrigin, gripWidth, gripHeight, gripPose, gripBehind, gripFront, pose, back, frontContext, cuff, gripShade, gripCrest, packedBag, stretchedBag, sc, packedPixels, rimHalf, rimBack, rimFront, rimPatches };
        return ready;
      }
      let cur = null;
      // which edge: the face left or right, the hand any of the four, at random each visit (`side` only for the mockup)
      function play(kind, pick) {
        const how = hooks.cups ? hooks.cups() : "full", cue = kind === "face" ? "red-face-gone" : "red-hand-gone";
        if (cur) cur.end();
        if (how === "off" || open !== "pack") { if (hooks.sound) hooks.sound(cue); return; }
        const S = setup(), holder = $(".pp-bag"), side = edges[kind].includes(pick) ? pick : edges[kind][Math.floor(Math.random() * edges[kind].length)];
        const mk = (cls, z) => { const c = document.createElement("canvas"); c.width = W; c.height = H; c.className = cls; c.setAttribute("aria-hidden", "true"); c.style.cssText = `position:absolute;left:${-bagX / 260 * 100}%;top:${-bagY / 260 * 100}%;width:${W / 260 * 100}%;image-rendering:pixelated;pointer-events:none${z}`; return c; };
        const backC = mk("pp-red", ";z-index:-1"), frontC = mk("pp-red", ""), glowC = mk("pp-red", ""), bx = backC.getContext("2d"), fx = frontC.getContext("2d"), gx = glowC.getContext("2d");
        glowC.style.position = "fixed"; glowC.style.mixBlendMode = "screen"; glowC.style.zIndex = "2";
        holder.prepend(backC); holder.append(frontC); if (kind === "face") el.append(glowC);
        let phase = "watching", started = 0, lastGrip = null, lastRimSide = null, lastTug = null, raf = 0;
        const still = how === "still";
        // the light: the game's own (world.lightOf, the smoothed beam the papers already draw), on the preview's stage
        const power = () => Math.max(0, Math.min(1, world.lightOf(world.me)));
        const beam = () => { const r = backC.getBoundingClientRect(), R = el.getBoundingClientRect(); return [(R.left + lx - r.left) / r.width * W, (R.top + ly - r.top) / r.height * H]; };
        const beamAt = (x, y, B, P) => { const d = Math.hypot(x - B[0], y - B[1]); return P * Math.max(0, 1 - Math.max(0, d - lightCore) / (lightReach - lightCore)); };
        function checkLight(now) {
          if (phase !== "watching") return; const P = power(), B = beam();
          if (kind === "hand") { if (P < handNotice) return; const { x, y } = handSpots[side], [dx, dy] = spots[side].inward; if (beamAt(x + dx * fullReach * .64, y + dy * fullReach * .64, B, P) >= handNotice) notice(now); return; }
          if (P < faceNotice) return; const pts = S.visibleFace[side]; if (!pts || !pts.length) return;
          let e = 0; for (const [x, y] of pts) e += beamAt(x, y, B, P); if (e / pts.length >= faceNotice) notice(now);   // the beam's average over the face showing beside the pack
        }
        function notice(now) { phase = still ? "gone" : "retreat"; started = now; if (hooks.sound) hooks.sound(cue); }
        const handReach = now => { if (phase !== "retreat") return fullReach; const t = Math.min(1, (now - started) / (timing.hand.travel * tuckAt)), m = .8 * smooth(t) + .2 * t * (2 - t); return fullReach * (1 - m); };
        function packWithGrip(now) {
          const reach = handReach(now), pressure = smooth(Math.max(0, Math.min(1, (reach - 17) / 24))), release = phase === "retreat" ? Math.min(1, (now - started) / (timing.hand.travel * .60)) : 0;
          const tug = Math.round(11.2 * pressure * (1 - .75 * smooth(release))) / 4; if (tug < .5) return null;
          if (lastRimSide === side && lastTug === tug) return S.stretchedBag; lastRimSide = side; lastTug = tug;
          const { dx, dy, baseX, baseY, left, top, pixels } = S.rimPatches[side];
          for (let across = -S.rimHalf; across <= S.rimHalf; across++) { const load = Math.pow(1 - Math.pow(across / S.rimHalf, 2), 2);
            for (let depth = -S.rimBack; depth <= S.rimFront; depth++) { const taper = depth < 1 ? (depth + S.rimBack) / (S.rimBack + 1) : (S.rimFront - depth) / (S.rimFront - 1), shift = Math.round(tug * load * taper);
              const x = baseX + across * dy + depth * dx, y = baseY - across * dx + depth * dy, sx = x - dx * shift, sy = y - dy * shift, target = ((y - top) * pixels.width + x - left) * 4, source = (sy * 260 + sx) * 4, inside = sx >= 0 && sy >= 0 && sx < 260 && sy < 260;
              for (let ch = 0; ch < 4; ch++) pixels.data[target + ch] = inside ? S.packedPixels[source + ch] : 0; } }
          S.sc.clearRect(0, 0, 260, 260); S.sc.putImageData(pixels, left, top); return S.stretchedBag;   // only the patch: the real pack is underneath
        }
        function prepareGrip(now) {
          if (!S.hand.complete || !S.hand.naturalWidth) return null;
          const reach = handReach(now), retreat = phase === "retreat" ? Math.min(1, (now - started) / timing.hand.travel) : 0;
          // the fingertips clear the rim before the whole pose slides in under the pack, whose fabric hides it
          const lift = phase === "retreat" ? smooth(Math.max(0, 1 - 2 * reach / fullReach)) : 0, tipDepth = reach - 7 * lift, behind = phase === "retreat" && tipDepth <= -5;
          const tuck = 36 * smooth(Math.max(0, (retreat - tuckAt) / (1 - tuckAt))), curl = phase === "retreat" ? 4 * Math.sin(Math.PI * reach / fullReach) : 0, poseReach = reach - curl;
          const reachCrest = 16 * (1 - smooth(Math.max(0, Math.min(1, (reach - 10) / 27)))), rel = phase === "retreat" ? smooth(Math.min(1, (fullReach - reach) / 10)) : 0, crestShift = Math.round(reachCrest * (1 - rel) - 8 * lift);
          const grip = { behind, tuck, lift };
          if (lastGrip && lastGrip.tipDepth === tipDepth && lastGrip.poseReach === poseReach && lastGrip.crestShift === crestShift) return grip;
          lastGrip = { tipDepth, poseReach, crestShift };
          const bw = 2.5, fi = S.gripFrames.findIndex(f => poseReach < f.until + bw), frame = S.gripFrames[fi], next = S.gripFrames[fi + 1], blend = next ? smooth(Math.max(0, (poseReach - frame.until + bw) / (2 * bw))) : 0, pad = (S.gripWidth - S.gfw) / 2;
          const p = S.pose; p.clearRect(0, 0, S.gripWidth, S.gripHeight); p.save(); p.imageSmoothingEnabled = false;
          const draw = (f, wgt) => { p.globalAlpha = wgt; p.drawImage(S.hand, f.cell * S.gfw, 0, S.gfw, S.gfh, pad + f.x, S.gripOrigin + tipDepth - f.tip, S.gfw, S.gfh); };
          draw(frame, 1 - blend); if (blend > 0) { p.globalCompositeOperation = "lighter"; draw(next, blend); } p.restore();
          S.back.clearRect(0, 0, S.gripWidth, S.gripHeight); S.back.drawImage(S.gripPose, 0, 0); S.back.globalCompositeOperation = "destination-in"; S.back.fillStyle = S.cuff; S.back.fillRect(0, 0, S.gripWidth, S.gripHeight); S.back.globalCompositeOperation = "source-over";
          const F = S.frontContext; F.clearRect(0, 0, S.gripWidth, S.gripHeight); F.drawImage(S.gripPose, 0, 0); F.globalCompositeOperation = "destination-in"; F.drawImage(S.gripCrest, 0, crestShift);
          if (crestShift > 0) F.clearRect(0, 0, S.gripWidth, crestShift); if (crestShift < 0) F.clearRect(0, S.gripHeight + crestShift, S.gripWidth, -crestShift);
          F.globalCompositeOperation = "source-atop"; F.fillStyle = S.gripShade; F.fillRect(0, 0, S.gripWidth, S.gripHeight); F.globalCompositeOperation = "source-over";
          return grip;
        }
        function drawGrip(c, layer, opacity, tuck, lift = null) {
          const { x, y, angle } = handSpots[side], [dx, dy] = spots[side].inward; c.save(); c.translate(x + dx * tuck, y + dy * tuck); c.rotate(angle); c.globalAlpha = opacity;
          if (lift !== null) { const so = 2 + 2 * lift; c.shadowColor = `rgba(12,3,4,${.95 * (1 - lift)})`; c.shadowBlur = 2.5; c.shadowOffsetX = dx * so; c.shadowOffsetY = dy * so; }
          c.drawImage(layer, -S.gripWidth / 2, -S.gripOrigin); c.restore();
        }
        function drawFace(c, image, now, opacity) {
          const d = spots[side].inward[0], rp = S.restingFace(side); let off = 0, tilt = 0, y = rp.y;
          if (phase === "retreat") { const t = Math.min(1, (now - started) / timing.face.exit); off = 72 * t * t - 4 * Math.sin(t * Math.PI); tilt -= 5 * t; y += 17 * t; }
          c.save(); c.translate(rp.x + d * Math.round(off), Math.round(y)); c.rotate(rp.angle + tilt * d * Math.PI / 180); c.globalAlpha = opacity; c.drawImage(image, -42, -32); c.restore();
        }
        function paint(now) {
          for (const c of [bx, fx, gx]) { c.clearRect(0, 0, W, H); c.imageSmoothingEnabled = false; }
          if (phase === "gone") return;
          if (kind === "face") {
            drawFace(bx, S.faceLayer, now, .79);
            // the eyes' glow, over the dark, strongest with your light off; the pack cuts it where he is behind it
            const r = backC.getBoundingClientRect(); Object.assign(glowC.style, { left: r.left + "px", top: r.top + "px", width: r.width + "px" });
            drawFace(gx, S.eyesLayer, now, 1 - power() * .23); gx.globalCompositeOperation = "destination-out"; gx.drawImage(S.packMask, bagX, bagY); gx.globalCompositeOperation = "source-over";
            return; }
          const grip = prepareGrip(now); if (!grip) return;
          drawGrip(bx, S.gripBehind, .69, grip.tuck); if (grip.behind) drawGrip(bx, S.gripFront, .98, grip.tuck);
          const patch = packWithGrip(now); if (patch) fx.drawImage(patch, bagX, bagY);
          if (!grip.behind) drawGrip(fx, S.gripFront, .98, 0, grip.lift);
        }
        const me = cur = { end() { cancelAnimationFrame(raf); backC.remove(); frontC.remove(); glowC.remove(); if (cur === me) cur = null; } };
        const step = now => { if (cur !== me) return; if (open !== "pack") return me.end();
          checkLight(now); if (phase === "retreat" && now - started >= (kind === "hand" ? timing.hand.travel : timing.face.exit)) phase = "gone";
          paint(now); if (phase === "gone") return me.end(); raf = requestAnimationFrame(step); };
        raf = requestAnimationFrame(step);
      }
      return play;
    })();
    return { redOne, open: openUp, blank, away, take, tick, fill, scrawl, scribble, floor: n => showFloor(n), turn, moveMap, unfoldAt: t => { if (t >= UNF) return flat(); map.classList.remove("flat"); uf = -1; fold(t); }, get showing() { return open; }, data, spot, full, tell, saw, notebook: nb, age: () => nb && open === "notes" && nb.age(), resized: () => nb && open === "notes" && nb.resize() };
  }
  Papers.picture = name => pics[name] ? pics[name]() : null;   // one drawing for anything else that shows it (the crown's screens)
  root.CatacombsPapers = Papers;
})(self);
