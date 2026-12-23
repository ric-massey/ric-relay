/* The tutorial's house (docs/TUTORIAL.md): its furniture, the note and the backpack on its floor, and the man before he has
   a pack on. Everything else in the game is underground, so this is the only thing drawn in daylight. Its floor and walls
   are in the floor shader (view2d.js, `home`); `home` is 1 only while page/tutorial.js has him in the house, `x` and `y`
   are its corner, which the shader tells the rooms by. Loaded before view2d.js, which makes its painters at load. */
"use strict";
(() => {
  if (!self.CatacombsPerson || !self.CatacombsPerson.Painter) return;
  const HOUSE = (self.CatacombsHouse = { home: 0, x: 0, y: 0 });
  /* ---- on the game's 29 mm grid: a dark line round each, light from the top left, as its things are ---- */
  const MM = self.CatacombsPerson.metre,
    OUT = "rgb(24,18,14)";
  const rnd = s => () => ((s = (s * 48271) % 2147483647), s / 2147483647);
  const rgb = (c, k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(",")})`;
  function sheet(w, h, f) {
    const c = document.createElement("canvas");
    c.width = Math.round(w / MM) + 2;
    c.height = Math.round(h / MM) + 2;
    const g = c.getContext("2d"),
      r = rnd(((w * 1000) | 0) * 31 + ((h * 1000) | 0) + 7);
    /* x, y, w, h in pixels: outline, a lit edge up and left, a dark one down and right, `grain` breaks up the middle */
    const box = (x, y, bw, bh, col, grain = 0.06, line = true) => {
      if (line) {
        g.fillStyle = OUT;
        g.fillRect(x - 1, y, bw + 2, bh);
        g.fillRect(x, y - 1, bw, bh + 2);
      }
      for (let j = 0; j < bh; j++)
        for (let i = 0; i < bw; i++) {
          const e = j === 0 || i === 0 ? 1.16 : j >= bh - 2 || i === bw - 1 ? 0.76 : 1;
          g.fillStyle = rgb(col, e * (1 - grain + 2 * grain * r()));
          g.fillRect(x + i, y + j, 1, 1);
        }
    };
    const dot = (x, y, col, bw = 1, bh = 1) => {
      g.fillStyle = Array.isArray(col) ? rgb(col) : col;
      g.fillRect(x, y, bw, bh);
    };
    const wood = (x, y, bw, bh, col, along = true) => {
      box(x, y, bw, bh, col, 0.04);
      for (let k = 0; k < (bw * bh) / 26; k++) {
        const i = x + 1 + Math.floor(r() * (bw - 3)),
          j = y + 1 + Math.floor(r() * (bh - 3)),
          n = 2 + Math.floor(r() * 6);
        g.fillStyle = rgb(col, 0.86);
        if (along) g.fillRect(i, j, Math.min(n, x + bw - 1 - i), 1);
        else g.fillRect(i, j, 1, Math.min(n, y + bh - 1 - j));
      }
    };
    f({ g, c, W: c.width, H: c.height, box, dot, wood, r });
    return c;
  }
  const OAK = [134, 92, 56],
    DARK = [88, 58, 36],
    LINEN = [214, 206, 188],
    WOOL = [122, 52, 44];
  const MADE = {
    bed: () =>
      sheet(2.05, 1.35, ({ W, H, box, dot, wood, r }) => {
        wood(1, 1, W - 2, H - 2, DARK);
        box(5, 3, W - 9, H - 6, LINEN, 0.03);
        box(8, 6, 13, 15, [232, 226, 210], 0.02);
        box(8, H - 21, 13, 15, [232, 226, 210], 0.02);
        dot(12, 11, [206, 198, 180], 5, 1);
        dot(12, H - 14, [206, 198, 180], 5, 1);
        box(27, 2, W - 31, H - 4, WOOL, 0.05); // the blanket, thrown back at the corner he got out of
        for (let i = 31; i < W - 6; i += 8) dot(i, 3, [164, 96, 74], 2, H - 6);
        for (let k = 0; k < 13; k++) dot(27, H - 3 - k, LINEN, 13 - k, 1);
        for (let k = 0; k < 12; k++) dot(27 + k, H - 15 + k, [92, 38, 34], 2, 1);
        for (let k = 0; k < 20; k++)
          dot(30 + Math.floor(r() * (W - 38)), 4 + Math.floor(r() * (H - 20)), [104, 44, 38], 3, 1);
      }),
    stand: () =>
      sheet(0.46, 0.42, ({ W, H, wood, dot, box }) => {
        wood(1, 1, W - 2, H - 2, OAK);
        box(4, 4, 6, 7, [196, 62, 48], 0.03); // a book, and a glass of water
        dot(5, 5, [226, 206, 160], 1, 5);
        dot(12, 8, [170, 190, 196], 2, 2);
      }),
    wardrobe: () =>
      sheet(1.3, 0.58, ({ W, H, wood, dot }) => {
        wood(1, 1, W - 2, H - 2, DARK);
        dot(3, H - 6, [58, 38, 24], W - 6, 1);
        dot(W >> 1, H - 5, OUT, 1, 4);
        dot((W >> 1) - 3, H - 4, [196, 160, 84], 1, 2);
        dot((W >> 1) + 3, H - 4, [196, 160, 84], 1, 2);
      }),
    rug: () =>
      sheet(1.9, 1.25, ({ W, H, box, dot, r }) => {
        box(3, 1, W - 6, H - 2, [92, 40, 42], 0.09, false);
        for (const [m, c] of [
          [3, [188, 156, 104]],
          [6, [44, 62, 82]],
          [9, [150, 92, 64]]
        ]) {
          dot(3 + m, 1 + m, c, W - 6 - 2 * m, 1);
          dot(3 + m, H - 2 - m, c, W - 6 - 2 * m, 1);
          dot(3 + m, 1 + m, c, 1, H - 2 - 2 * m);
          dot(W - 4 - m, 1 + m, c, 1, H - 2 - 2 * m);
        }
        const cx = W >> 1,
          cy = H >> 1;
        for (let k = 0; k < 9; k++) {
          dot(cx - k, cy - 9 + k, [188, 156, 104], 2 * k + 1, 1);
          dot(cx - k, cy + 9 - k, [188, 156, 104], 2 * k + 1, 1);
        }
        for (let k = 0; k < 5; k++) {
          dot(cx - k, cy - 5 + k, [44, 62, 82], 2 * k + 1, 1);
          dot(cx - k, cy + 5 - k, [44, 62, 82], 2 * k + 1, 1);
        }
        for (let j = 2; j < H - 2; j += 2) {
          dot(1, j, [190, 176, 148], 2, 1);
          dot(W - 3, j, [190, 176, 148], 2, 1);
        }
        for (let k = 0; k < 40; k++) dot(4 + Math.floor(r() * (W - 9)), 2 + Math.floor(r() * (H - 4)), [78, 34, 36]);
      }),
    ktable: () =>
      sheet(1.35, 0.82, ({ W, H, wood, dot, g }) => {
        wood(1, 1, W - 2, H - 2, OAK);
        for (let j = 7; j < H - 3; j += 7) dot(2, j, [104, 70, 42], W - 4, 1);
        // a bowl, bread on its board, a cup
        g.fillStyle = OUT;
        g.beginPath();
        g.arc(9, 9, 5.5, 0, 7);
        g.fill();
        g.fillStyle = rgb([188, 196, 196]);
        g.beginPath();
        g.arc(9, 9, 4.5, 0, 7);
        g.fill();
        dot(7, 8, [184, 60, 44], 3, 3);
        dot(10, 7, [206, 154, 60], 2, 3);
        dot(33, 16, OUT, 11, 7);
        dot(34, 17, [176, 124, 70], 9, 5);
        for (let i = 35; i < 42; i += 2) dot(i, 17, [218, 176, 116], 1, 4);
      }),
    kchair: () =>
      sheet(0.44, 0.44, ({ W, H, wood, dot }) => {
        wood(2, 2, W - 4, H - 4, OAK);
        dot(3, 2, [82, 54, 34], W - 6, 2);
      }),
    counter: () =>
      sheet(2.7, 0.6, ({ W, H, box, wood, dot, g }) => {
        wood(1, 1, W - 2, H - 2, [150, 112, 74]);
        box(6, 4, 17, 12, [198, 200, 194], 0.02); // the sink
        box(9, 6, 11, 8, [132, 138, 138], 0.03);
        dot(14, 2, [92, 94, 92], 1, 6);
        box(W - 31, 2, 26, H - 5, [52, 50, 50], 0.05); // the stove, a pan on it
        for (const [x, y] of [
          [8, 5],
          [18, 5],
          [8, 12],
          [18, 12]
        ]) {
          g.fillStyle = "rgb(22,20,20)";
          g.beginPath();
          g.arc(W - 31 + x, 2 + y, 3.4, 0, 7);
          g.fill();
        }
        g.fillStyle = rgb([104, 102, 98]);
        g.beginPath();
        g.arc(W - 13, 7, 3.6, 0, 7);
        g.fill();
        dot(W - 14, 10, [30, 26, 24], 2, 7);
        box(34, 5, 7, 9, [176, 74, 52], 0.04);
        box(43, 6, 6, 7, [92, 116, 84], 0.04);
      }),
    /* the kitchen's cabinet, two doors with a knob each: the knife is in it */
    cabinet: () =>
      sheet(0.86, 0.6, ({ W, H, wood, dot }) => {
        wood(1, 1, W - 2, H - 2, [168, 126, 82]);
        dot(3, H - 6, [112, 80, 50], W - 6, 1);
        dot(W >> 1, H - 5, OUT, 1, 4);
        dot((W >> 1) - 3, H - 4, [214, 178, 96], 1, 2);
        dot((W >> 1) + 3, H - 4, [214, 178, 96], 1, 2);
        dot(5, 5, [196, 188, 168], 6, 6); // a jug on top
        dot(6, 6, [120, 146, 158], 4, 4);
      }),
    sofa: () =>
      sheet(2.15, 0.9, ({ W, H, box, dot }) => {
        const C = [74, 96, 88];
        box(1, 1, W - 2, H - 2, C, 0.05);
        box(2, H - 10, W - 4, 8, [58, 78, 72], 0.05); // its back, to the wall
        box(2, 2, 8, H - 5, [62, 82, 76], 0.05);
        box(W - 10, 2, 8, H - 5, [62, 82, 76], 0.05);
        dot(W >> 1, 3, [48, 64, 60], 1, H - 14);
        box(12, H - 17, 10, 8, [186, 132, 62], 0.05); // a cushion
      }),
    armchair: () =>
      sheet(0.86, 0.88, ({ W, H, box }) => {
        box(1, 1, W - 2, H - 2, [128, 72, 48], 0.05);
        box(W - 9, 2, 7, H - 4, [104, 56, 38], 0.05);
        box(2, 2, W - 12, 6, [112, 62, 42], 0.05);
        box(2, H - 8, W - 12, 6, [112, 62, 42], 0.05);
      }),
    lowtable: () =>
      sheet(1.05, 0.62, ({ W, H, wood, box, dot }) => {
        wood(1, 1, W - 2, H - 2, OAK);
        box(6, 5, 9, 7, [206, 198, 176], 0.03);
        dot(8, 7, [120, 112, 100], 5, 1);
        dot(8, 9, [120, 112, 100], 4, 1);
        box(W - 13, 9, 5, 5, [92, 116, 132], 0.03);
      }),
    bookshelf: () =>
      sheet(2.4, 0.42, ({ W, H, wood, dot, r }) => {
        wood(1, 1, W - 2, H - 2, DARK);
        const C = [
          [142, 48, 40],
          [52, 78, 104],
          [70, 98, 66],
          [186, 150, 84],
          [104, 66, 92],
          [196, 188, 168]
        ];
        for (let x = 4; x < W - 6; ) {
          const n = 2 + Math.floor(r() * 3);
          if (r() < 0.9) dot(x, 4, C[Math.floor(r() * C.length)], n, H - 8);
          x += n + 1;
        }
      }),
    plant: () =>
      sheet(0.62, 0.62, ({ W, H, g, dot, r }) => {
        const c = W >> 1;
        g.fillStyle = OUT;
        g.beginPath();
        g.arc(c, c, 6, 0, 7);
        g.fill();
        g.fillStyle = rgb([164, 88, 56]);
        g.beginPath();
        g.arc(c, c, 5, 0, 7);
        g.fill();
        for (let k = 0; k < 70; k++) {
          const a = r() * 6.283,
            d = r() * (c - 2);
          dot(
            Math.round(c + Math.cos(a) * d),
            Math.round(c + Math.sin(a) * d),
            k % 3 ? [62, 98, 56] : [92, 134, 74],
            2,
            1
          );
        }
      }),
    runner: () =>
      sheet(0.8, 5.2, ({ W, H, box, dot, r }) => {
        box(1, 1, W - 2, H - 2, [52, 66, 88], 0.08, false);
        dot(4, 3, [188, 156, 104], 1, H - 6);
        dot(W - 5, 3, [188, 156, 104], 1, H - 6);
        for (let j = 9; j < H - 8; j += 14) {
          dot((W >> 1) - 2, j, [150, 72, 60], 5, 5);
          dot((W >> 1) - 1, j + 1, [188, 156, 104], 3, 3);
        }
        for (let k = 0; k < 70; k++) dot(2 + Math.floor(r() * (W - 5)), 2 + Math.floor(r() * (H - 4)), [42, 54, 74]);
      }),
    tub: () =>
      sheet(1.66, 0.82, ({ W, H, box, dot }) => {
        box(1, 1, W - 2, H - 2, [222, 222, 214], 0.02);
        box(5, 5, W - 10, H - 10, [178, 186, 186], 0.03);
        dot(8, H >> 1, [70, 74, 74], 2, 2);
        dot(3, (H >> 1) - 1, [150, 152, 148], 4, 3);
      }),
    basin: () =>
      sheet(0.56, 0.44, ({ W, H, box, dot }) => {
        box(1, 1, W - 2, H - 2, [222, 222, 214], 0.02);
        box(4, 5, W - 8, H - 8, [172, 182, 182], 0.03);
        dot(W >> 1, 2, [110, 112, 110], 1, 5);
      }),
    toilet: () =>
      sheet(0.46, 0.66, ({ W, H, box }) => {
        box(1, H - 8, W - 2, 6, [214, 214, 206], 0.02);
        box(3, 2, W - 6, H - 11, [226, 226, 218], 0.02);
        box(5, 4, W - 10, H - 16, [150, 164, 166], 0.02);
      }),
    shelf: () =>
      sheet(2.3, 0.42, ({ W, H, wood, dot, box }) => {
        wood(1, 1, W - 2, H - 2, [112, 84, 56]);
        for (const [x, c] of [
          [6, [120, 60, 44]],
          [14, [162, 150, 116]],
          [22, [84, 108, 92]],
          [42, [170, 124, 62]],
          [50, [120, 60, 44]],
          [64, [162, 150, 116]]
        ])
          box(x, 4, 5, 6, c, 0.05);
        dot(31, 6, [60, 58, 54], 7, 3);
      }),
    box: () =>
      sheet(0.6, 0.6, ({ W, H, box, dot }) => {
        box(1, 1, W - 2, H - 2, [168, 130, 84], 0.05);
        dot(2, (H >> 1) - 1, [198, 170, 122], W - 4, 3);
      }),
    /* the storeroom's door: shut across its way, and swung back flat on the wall inside */
    door: () =>
      sheet(0.24, 1.14, ({ W, H, wood, dot }) => {
        wood(1, 1, W - 2, H - 2, [116, 76, 46], false);
        dot(2, H >> 1, [96, 62, 38], W - 4, 1);
        dot(0, H - 11, [206, 170, 88], 2, 4); // a brass lock on the hall's side
        dot(0, H - 10, [30, 24, 18], 1, 2);
      }),
    doorback: () =>
      sheet(0.14, 1.04, ({ W, H, wood, dot }) => {
        wood(1, 1, W - 2, H - 2, [116, 76, 46], false);
        dot(W - 2, H - 8, [206, 170, 88], 2, 3);
      }),
    /* the window's sun, lying on the floor */
    window: () =>
      sheet(1.25, 1.5, ({ W, H, g }) => {
        g.fillStyle = "rgba(255,238,190,.42)";
        for (const [a, b] of [
          [0, 0],
          [1, 0],
          [0, 1],
          [1, 1]
        ])
          for (let j = 0; j < 21; j++) g.fillRect(3 + a * 17 + Math.floor((b * 24 + j) * 0.16), 2 + b * 24 + j, 14, 1);
      }),
    /* his own backpack, against the wall: the pack he will be wearing, stood up */
    mypack: () =>
      sheet(0.42, 0.48, ({ W, H, box, dot }) => {
        box(2, 3, W - 4, H - 5, [150, 112, 66], 0.05);
        box(3, 4, W - 6, 6, [112, 80, 46], 0.04);
        dot(6, 9, [206, 178, 96], 2, 2);
        dot(W - 8, 9, [206, 178, 96], 2, 2);
        dot(2, 1, [86, 96, 84], W - 4, 2);
        dot(5, 12, [118, 86, 50], W - 10, 1);
      }),
    // his flashlight, on the floor by his bed
    mytorch: () =>
      sheet(0.36, 0.2, ({ W, H, box, dot }) => {
        const y = (H >> 1) - 2;
        box(1, y, W - 5, 4, [70, 74, 84], 0.04);
        box(W - 5, y - 1, 4, 6, [112, 116, 126], 0.04);
        dot(W - 2, y, [246, 236, 180], 1, 4);
        dot(4, y + 1, [206, 60, 44], 2, 1);
      })
  };
  MADE.slip = () =>
    sheet(0.3, 0.36, ({ g }) => {
      g.save();
      g.translate(6, 7);
      g.rotate(-0.3);
      g.fillStyle = OUT;
      g.fillRect(-4, -5, 9, 11);
      g.fillStyle = rgb([232, 224, 198]);
      g.fillRect(-3, -4, 7, 9);
      g.fillStyle = rgb([120, 112, 100]);
      for (let k = 0; k < 4; k++) g.fillRect(-2, -3 + k * 2, k === 3 ? 3 : 5, 1);
      g.restore();
    });
  const cache = {};
  const Painter = self.CatacombsPerson.Painter;
  self.CatacombsPerson.Painter = (...a) => {
    const P = Painter(...a),
      prop = P.prop;
    const item = P.item; // a paper lying on the floor: in the game this kind only ever goes from hand to notebook
    P.item = (o, light) => (o.what === "slip" ? cache.slip || (cache.slip = MADE.slip()) : item(o, light));
    /* before the pack is his he has no pack on: a strap and a pocket in his coat's own colour (page/tutorial.js `wear`) */
    const person = P.person;
    P.person = (m, R, t, light) => {
      const D = self.CatacombsPerson.DRESS,
        was = D.pack[7][1];
      if (m.satchel) {
        D.pack[7][1] = D.shirt[0][1];
      }
      try {
        return person(m, R, t, HOUSE.home ? Math.max(light, 1) : light);
      } finally {
        D.pack[7][1] = was;
      }
    };
    P.prop = (o, ...r) => (MADE[o.what] ? cache[o.what] || (cache[o.what] = MADE[o.what]()) : prop(o, ...r));
    return P;
  };

  /* ---- his map of it: the house and the cellar drawn as an old survey is, in ink on the game's own paper (Ric, 2026-12-23:
     "make them look better"; page/tutorial.js `sheets`). Walls are hatched, rock is hatched and fades off, the furniture is
     outlined, and each sheet has a title, a key, a scale and a compass. 1290 x 930 paper pixels, drawn at twice that as the
     quarry's sheets are. The names and the ways up and down are the page's (`marks` in papers.js), so they keep their size. */
  HOUSE.plan = ({ L, title, k, x0, y0, plan, things }) => {
    const W = 1290,
      H = 930,
      INK = "#3d2917",
      c = document.createElement("canvas"),
      g = c.getContext("2d");
    c.width = W * 2;
    c.height = H * 2;
    const im = g.createImageData(W * 2, H * 2),
      px = im.data,
      d = new Float32Array((W + 1) * (H + 1)); // metres inside a room, once a paper pixel; between them it is evened out
    for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) d[j * (W + 1) + i] = plan(x0 + i / k, y0 + j / k) * k;
    const paper = [221, 208, 174],
      room = [241, 232, 207],
      ink = [61, 41, 23],
      T = 0.4 * k, // an outside wall; more than the 0.375 m where three walls meet, or a corner of paper shows there
      R = 0.75 * k; // how far into the rock the cellar's hatching goes
    const line = (v, w) => Math.max(0, Math.min(1, w + 0.5 - Math.abs(v)));
    for (let j = 0, n = 0; j < H * 2; j++)
      for (let i = 0; i < W * 2; i++, n += 4) {
        const q = (j >> 1) * (W + 1) + (i >> 1),
          u = (i & 1) / 2,
          v = (j & 1) / 2,
          e = (d[q] * (1 - u) + d[q + 1] * u) * (1 - v) + (d[q + W + 1] * (1 - u) + d[q + W + 2] * u) * v;
        let a = 0;
        const base = e > 0 ? room : paper;
        if (e > 0)
          a = 0.2 * Math.max(0, 1 - e / 9); // a wash along the foot of the wall
        else {
          const h = line((((i + j) / 2 + 1e4) % 7) - 3.5, 0.45); // pen strokes, all one way
          if (L) a = h * 0.6 * Math.max(0, 1 + e / (R * (0.75 + 0.25 * Math.sin(i * 0.021) * Math.cos(j * 0.027))));
          else if (e > -T) a = 0.3 + h * 0.5;
          if (!L) a = Math.max(a, line(e + T, 0.7));
        }
        a = Math.max(a, line(e, 1.1));
        for (let m = 0; m < 3; m++) px[n + m] = base[m] + (ink[m] - base[m]) * a;
        px[n + 3] = 255;
      }
    g.putImageData(im, 0, 0);
    g.scale(2, 2);
    g.strokeStyle = g.fillStyle = INK;
    g.lineJoin = "round";
    const oval = (x, y, a, b) => {
        g.beginPath();
        g.ellipse(x, y, a, b, 0, 0, 7);
        g.stroke();
      },
      lines = (...p) => {
        g.beginPath();
        for (const [a, b, e, f] of p) {
          g.moveTo(a, b);
          g.lineTo(e, f);
        }
        g.stroke();
      };
    /* the furniture */
    const RUG = { rug: [1, 0.68], runner: [0.44, 3.6] };
    for (const [, what, mx, my, , hl, hw] of things) {
      const x = (mx - x0) * k,
        y = (my - y0) * k,
        [a, b] = RUG[what] || [hl, hw];
      if (!a || what === "door") continue;
      const u = a * k,
        v = b * k;
      g.globalAlpha = RUG[what] ? 0.3 : 0.75;
      g.lineWidth = 1.1;
      if (["barrel", "basin", "toilet", "plant"].includes(what)) {
        oval(x, y, u, v);
        oval(x, y, u * 0.62, v * 0.62);
        continue;
      }
      g.fillStyle = "rgba(196,172,124,.45)";
      if (!RUG[what]) g.fillRect(x - u, y - v, u * 2, v * 2);
      g.strokeRect(x - u, y - v, u * 2, v * 2);
      if (RUG[what]) g.strokeRect(x - u + 5, y - v + 5, u * 2 - 10, v * 2 - 10);
      if (what === "bed") {
        g.strokeRect(x - u + 5, y - v + 8, u * 0.4, v * 2 - 16);
        lines([x - u * 0.45, y - v, x - u * 0.45, y + v]);
      } else if (what === "tub") oval(x, y, u - 6, v - 5);
      else if (what === "sofa" || what === "armchair")
        g.strokeRect(x - u + 7, y - v + (what === "sofa" ? 0 : 7), u * 2 - 14, v * 2 - (what === "sofa" ? 9 : 14));
      else if (what === "box" || what === "crate") lines([x - u, y - v, x + u, y + v], [x + u, y - v, x - u, y + v]);
      else if (what === "chest") lines([x, y - v, x, y + v]);
      else if (what === "bookshelf" || what === "shelf")
        for (let q = -u + 9; q < u; q += 9) lines([x + q, y - v, x + q, y + v]);
    }
    g.globalAlpha = 1;
    g.fillStyle = INK;
    /* a ruled border, as the old sheets have */
    g.lineWidth = 2.2;
    g.strokeRect(14, 14, W - 28, H - 28);
    g.lineWidth = 0.8;
    g.strokeRect(20, 20, W - 40, H - 40);
    /* the title, its key and its scale, top left */
    const font = n => (g.font = `${n}px "Jacques Francois", Georgia, serif`);
    font(46);
    g.fillText(title, 48, 82);
    const wide = g.measureText(title).width;
    g.lineWidth = 1.4;
    lines([48, 98, 48 + wide, 98]);
    g.lineWidth = 0.7;
    lines([48, 102, 48 + wide, 102]);
    font(24);
    g.fillStyle = L ? "#5f1812" : "#1e3a5a";
    g.fillText(L ? "Red: up" : "Blue: down", 48, 136);
    g.fillStyle = INK;
    const sy = 172;
    g.lineWidth = 1;
    for (let m = 0; m < 3; m++) {
      if (m % 2 === 0) g.fillRect(48 + m * k, sy, k, 7);
      g.strokeRect(48 + m * k, sy, k, 7);
    }
    font(20);
    g.fillText("3 metres", 48, sy + 30);
    /* the compass: top right in the cellar, bottom left in the house, where each sheet is bare */
    const [nx, ny] = L ? [W - 110, 128] : [120, H - 125];
    g.lineWidth = 1;
    oval(nx, ny, 40, 40);
    oval(nx, ny, 35, 35);
    for (let q = 0; q < 8; q++) {
      const t = (q * Math.PI) / 4,
        r = q % 2 ? 26 : 52,
        w = q % 2 ? 6 : 9,
        at = (s, m) => [nx + Math.sin(t + s) * m, ny - Math.cos(t + s) * m];
      for (const s of [-1, 1]) {
        g.beginPath();
        g.moveTo(nx, ny);
        g.lineTo(...at(0, r));
        g.lineTo(...at((s * Math.PI) / 8, w));
        g.closePath();
        g.fillStyle = s > 0 ? INK : "#efe5c8";
        g.fill();
        g.stroke();
      }
    }
    g.fillStyle = INK;
    font(24);
    g.textAlign = "center";
    g.fillText("N", nx, ny - 60);
    return c.toDataURL("image/jpeg", 0.92);
  };
})();
