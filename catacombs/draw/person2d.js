/* The man, from straight above, in pixels. Nothing is stored: every frame is
   worked out on the pixel grid from his pose, at whatever angle he is at, so
   the pixels stay square and the light stays on the same side. One pixel is
   29 mm, and his shoulders are 0.5 m: what is drawn is what fits or does not
   fit through a gap. Local x is the way he faces, y is his right. */
(function (root) {
  "use strict";
  const N0 = 56,
    M = 0.029,
    OUT = [20, 16, 15];
  const SMALL = {};
  /* The crown worn from above (Ric, 2026-12-11: "the one that claude just edited thats the crown i want to use for
     equiping it"; docs/mockups/catacombs/crown.html `drawnCrown`, ported as written). Never a picture shrunk and turned:
     it is drawn again on the grid at every angle from the top view's plan (a one-pixel dark outline, a round gold rim,
     four gold arches over purple velvet, the red stone, and a point at each arch's end standing past the rim; the
     diagonal arches, rim stones and small points only from 18 px). The rim stays round and only the arches turn. The
     light is in screen space, top left, so it stays put while he turns. Pixels, not a canvas, so the painter can set it
     on a head; `wornCanvas` makes a canvas of it for the pages. */
  const INK = {
    line: [36, 17, 10],
    goldD: [122, 68, 16],
    gold: [192, 132, 24],
    goldL: [232, 184, 64],
    goldH: [240, 200, 96],
    purD: [48, 12, 64],
    pur: [86, 24, 104],
    purL: [126, 46, 148],
    red: [200, 28, 52],
    redL: [240, 96, 112],
    blu: [42, 90, 208]
  };
  const WORN = {};
  function worn(size, angle) {
    const step = Math.round(angle / (Math.PI / 24)),
      key = size + ":" + (((step % 48) + 48) % 48);
    if (WORN[key]) return WORN[key];
    angle = (step * Math.PI) / 24;
    const roomy = size >= 18,
      C = INK,
      R = roomy ? size / 2 - 3 : size / 2 - 2.2,
      cx = size / 2,
      cy = size / 2,
      co = Math.cos(angle),
      si = Math.sin(angle);
    const along = (x, y, a) => Math.abs(x * Math.sin(a) - y * Math.cos(a)),
      wMain = Math.max(0.55, R * 0.13),
      wDiag = Math.max(0.5, R * 0.07);
    const kind = (x, y) => {
      const r = Math.hypot(x, y) / R,
        th = Math.atan2(y, x),
        k = Math.round(th / (Math.PI / 4)),
        dev = Math.abs(th - (k * Math.PI) / 4) * r * R;
      if (r > 1) {
        const card = k % 2 === 0,
          tip = card ? (roomy ? 1.22 : 1.38) : 1.1,
          w = card ? (roomy ? 1.1 : 0.75) : 0.7;
        return (card || roomy) && r < tip && dev < w * (1.4 - (r - 1) / (tip - 1)) ? "point" : null;
      }
      if (r > 0.8) return "rim";
      if (r < (roomy ? 0.15 : 0.16)) return "jewel";
      if (r < 0.27) return "boss";
      if (along(x, y, 0) < wMain || along(x, y, Math.PI / 2) < wMain) return "arch";
      if (roomy && (along(x, y, Math.PI / 4) < wDiag || along(x, y, (3 * Math.PI) / 4) < wDiag)) return "arch2";
      return "velvet";
    };
    const grid = [];
    for (let j = 0; j < size; j++) {
      grid[j] = [];
      for (let i = 0; i < size; i++) {
        const wx = i + 0.5 - cx,
          wy = j + 0.5 - cy;
        grid[j][i] = { k: kind(wx * co + wy * si, -wx * si + wy * co), lit: (-wx - wy) / (size * 0.7) };
      }
    }
    const at = (i, j) => (grid[j] && grid[j][i] ? grid[j][i].k : null),
      round = (i, j, test) => [at(i - 1, j), at(i + 1, j), at(i, j - 1), at(i, j + 1)].some(test);
    const d = new Uint8ClampedArray(size * size * 4),
      put = (i, j, c, gold) => {
        const n = (j * size + i) * 4;
        d[n] = c[0];
        d[n + 1] = c[1];
        d[n + 2] = c[2];
        d[n + 3] = gold ? 254 : 255;
      }; // 254: gold, which shimmers
    for (let j = 0; j < size; j++)
      for (let i = 0; i < size; i++) {
        const { k, lit } = grid[j][i];
        let col = null,
          gold = false;
        if (k === null) col = round(i, j, n => n) ? C.line : null;
        else if (k === "point") {
          col = lit > 0.1 ? C.goldL : C.gold;
          gold = true;
        } else if (k === "rim") {
          col =
            round(i, j, n => n === "velvet" || n === "arch" || n === "arch2") && lit < 0.2
              ? C.goldD
              : lit > 0.35
                ? C.goldH
                : lit > -0.1
                  ? C.goldL
                  : lit > -0.5
                    ? C.gold
                    : C.goldD;
          gold = true;
        } else if (k === "arch") {
          col = lit > 0 ? C.goldL : C.gold;
          gold = true;
        } else if (k === "arch2") {
          col = lit > 0 ? C.gold : C.goldD;
          gold = true;
        } else if (k === "boss") {
          col = C.gold;
          gold = true;
        } else if (k === "jewel") col = lit > 0.04 ? C.redL : C.red;
        else
          col =
            roomy && round(i, j, n => n === "arch" || n === "boss")
              ? C.purD
              : lit > 0.15
                ? C.purL
                : lit > -0.25
                  ? C.pur
                  : C.purD;
        if (col) put(i, j, col, gold);
      }
    if (roomy)
      for (let k = 0; k < 8; k++) {
        if (k % 2 && size < 24) continue;
        const a = (k * Math.PI) / 4,
          wx = R * 0.9 * Math.cos(a),
          wy = R * 0.9 * Math.sin(a);
        put(Math.floor(cx + wx * co - wy * si), Math.floor(cy + wx * si + wy * co), k % 2 ? C.blu : C.red);
      }
    return (WORN[key] = { w: size, h: size, d });
  }
  /* the worn crown as a canvas, for the pages (the award's photograph); `glint` 0..1 runs the shimmer across its gold */
  function wornCanvas(size, angle, glint) {
    const q = worn(size, angle),
      c = document.createElement("canvas");
    c.width = c.height = size;
    const g = c.getContext("2d"),
      im = g.createImageData(size, size);
    for (let n = 0; n < q.d.length; n += 4) {
      const i = (n / 4) % size,
        j = Math.floor(n / 4 / size),
        b = shine(q.d[n + 3] === 254, i, j, size, glint);
      im.data[n] = Math.min(255, q.d[n] + b);
      im.data[n + 1] = Math.min(255, q.d[n + 1] + b);
      im.data[n + 2] = Math.min(255, q.d[n + 2] + b * 0.6);
      im.data[n + 3] = q.d[n + 3] ? 255 : 0;
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  /* The shimmer (Ric, 2026-12-10: "if they survived the entire time then the crown should always have a shimmer effect
     on even in game"): a glint running across the gold, top left to bottom right, every 2.4 s. Gold pixels only. */
  const shine = (gold, i, j, size, glint) => {
    if (!gold || glint == null) return 0;
    const x = ((i + j) / (2 * size)) * 1.6 - 0.3,
      d = Math.abs(x - glint);
    return d < 0.12 ? 90 * (1 - d / 0.12) : 0;
  };
  const glintAt = t => {
    const u = ((t || 0) / 2.4) % 1;
    return u * 1.6 - 0.3;
  };
  // the mechanic's cap (draw/cap.js) as a canvas, for the pages: blue and gold, or blue and black for one he died earning
  const capCanvas = (size, angle, died) => {
    const K = root.CatacombsCap;
    return K ? K.canvas(K.worn(size, angle, died), null) : root.document.createElement("canvas");
  };
  function crownSmall(w) {
    if (SMALL[w] !== undefined) return SMALL[w];
    const P = self.CatacombsPapers,
      big = P && P.picture && P.picture("crown");
    if (!big) return null;
    const h = Math.max(1, Math.round((w * big.height) / big.width)),
      c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d");
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.drawImage(big, 0, 0, w, h);
    return (SMALL[w] = { w, h, d: g.getImageData(0, 0, w, h).data });
  }
  const BLOOD = [
    [54, 9, 8],
    [92, 16, 13],
    [124, 24, 19]
  ];
  const C = {
    boot: [
      [38, 28, 22],
      [64, 46, 33],
      [86, 63, 44]
    ],
    leg: [
      [31, 34, 41],
      [46, 50, 60],
      [61, 66, 77]
    ],
    coat: [
      [44, 72, 78],
      [70, 108, 112],
      [112, 152, 150]
    ],
    cuff: [
      [38, 60, 66],
      [58, 90, 95],
      [92, 130, 130]
    ],
    pack: [
      [104, 76, 44],
      [156, 118, 70],
      [198, 158, 102]
    ],
    flap: [
      [84, 60, 36],
      [126, 92, 54],
      [166, 126, 80]
    ],
    roll: [
      [74, 80, 62],
      [108, 116, 88],
      [142, 150, 116]
    ],
    strap: [
      [44, 32, 24],
      [58, 43, 31],
      [72, 54, 38]
    ],
    skin: [
      [150, 103, 78],
      [196, 145, 112],
      [222, 176, 140]
    ],
    cap: [
      [150, 62, 42],
      [204, 92, 56],
      [238, 136, 86]
    ],
    rim: [
      [108, 44, 34],
      [150, 62, 42],
      [186, 84, 54]
    ],
    torch: [
      [18, 18, 20],
      [40, 41, 45],
      [70, 72, 78]
    ],
    glass: [
      [120, 104, 70],
      [150, 134, 96],
      [180, 166, 130]
    ],
    lit: [
      [255, 214, 128],
      [255, 236, 178],
      [255, 250, 224]
    ],
    wax: [
      [176, 164, 128],
      [216, 206, 172],
      [240, 234, 210]
    ],
    wick: [
      [20, 16, 12],
      [34, 28, 22],
      [52, 44, 36]
    ],
    brass: [
      [92, 66, 26],
      [150, 116, 48],
      [206, 172, 96]
    ],
    band: [
      [52, 70, 46],
      [74, 98, 66],
      [100, 128, 90]
    ],
    lamp: [
      [84, 86, 92],
      [132, 136, 142],
      [186, 190, 196]
    ],
    flame: [
      [255, 170, 60],
      [255, 214, 120],
      [255, 244, 200]
    ]
  };
  /* What somebody can wear (Ric, 2026-12-02: "before logging in you choose your colors. Shirt backpack and head"), chosen
     on the Multiplayer screen and kept on the player as `dress` (core.js). Eight of each, `looks` in the rules; the first
     is what he always wore, exactly. The rest are given as the middle tone and the shadow and highlight worked out from
     it. Nothing here is a cataphile's colour (their mustard oilskin and red dry-bag), so a friend is not taken for one. */
  const tone = (r, g, b) =>
    [
      [r * 0.64, g * 0.64, b * 0.64],
      [r, g, b],
      [r + (255 - r) * 0.3, g + (255 - g) * 0.3, b + (255 - b) * 0.3]
    ].map(c => c.map(Math.round));
  const DRESS = {
    shirt: [
      ["teal", C.coat],
      ["navy", tone(52, 66, 112)],
      ["olive", tone(96, 106, 62)],
      ["maroon", tone(118, 44, 50)],
      ["charcoal", tone(64, 64, 68)],
      ["sand", tone(168, 148, 112)],
      ["plum", tone(104, 62, 98)],
      ["forest", tone(48, 94, 64)]
    ],
    pack: [
      ["tan", C.pack],
      ["black", tone(52, 52, 56)],
      ["olive", tone(98, 106, 62)],
      ["navy", tone(50, 62, 98)],
      ["grey", tone(122, 124, 128)],
      ["orange", tone(200, 112, 42)],
      ["blue", tone(52, 108, 170)],
      ["yellow", tone(198, 168, 52)]
    ],
    head: [
      ["red", C.cap],
      ["black", tone(50, 48, 50)],
      ["grey", tone(130, 130, 132)],
      ["navy", tone(50, 62, 110)],
      ["green", tone(66, 122, 72)],
      ["yellow", tone(212, 172, 52)],
      ["white", tone(204, 202, 194)],
      ["pink", tone(200, 98, 142)]
    ]
  };
  const shade = (R, k) => R.map(c => c.map(v => Math.round(v * k)));
  /* The colours a choice comes to, for the painter and for the swatches on the page. The first of each keeps his own
     cuffs, flap and rim; the others darken their own. */
  function dressed(d) {
    const [a, b, c] = (d || [0, 0, 0]).map((n, i) => Math.max(0, Math.min(7, n | 0)));
    return {
      coat: DRESS.shirt[a][1],
      cuff: a ? shade(DRESS.shirt[a][1], 0.85) : C.cuff,
      pack: DRESS.pack[b][1],
      flap: b ? shade(DRESS.pack[b][1], 0.8) : C.flap,
      cap: DRESS.head[c][1],
      rim: c ? shade(DRESS.head[c][1], 0.72) : C.rim
    };
  }
  function Painter(N = N0) {
    /* Every picture is painted into `img` and then put on a canvas of its own from a ring, never the same canvas twice
       in a frame. With one canvas, a browser that copies a stamped canvas only when the frame is shown (Ric's phone,
       2026-12-03) drew every figure as the last thing painted: him, in his clothes, facing his way, never moving
       (Ric: "They still point the same way I do and dress the same way as me"). The ring is longer than any frame's
       list of figures. */
    const RING = Array.from({ length: 256 }, () => {
      const c = document.createElement("canvas");
      c.width = c.height = N;
      return c;
    });
    let ri = 0,
      canvas = RING[0],
      ctx = canvas.getContext("2d");
    const img = ctx.createImageData(N, N),
      px = img.data;
    const stamp = () => {
      ri = (ri + 1) % RING.length;
      canvas = RING[ri];
      ctx = canvas.getContext("2d");
      ctx.putImageData(img, 0, 0);
      return canvas;
    };
    let a = 0,
      ca = 1,
      sa = 0,
      dim = 1,
      warm = 0;
    const dot = (i, c) => {
      px[i] = c[0] * dim;
      px[i + 1] = c[1] * dim * (1 - warm * 0.06);
      px[i + 2] = c[2] * dim * (1 - warm * 0.16);
      px[i + 3] = 255;
    };
    /* Fill whatever `f` (a distance in metres, negative inside) covers, with a
       dark line round it and three tones lit from the upper left. */
    function fill(f, cx, cy, r, ramp, line = true) {
      const X = ca * cx - sa * cy,
        Y = sa * cx + ca * cy,
        x0 = Math.max(0, Math.floor((X - r) / M + N / 2) - 1),
        x1 = Math.min(N - 1, Math.ceil((X + r) / M + N / 2) + 1),
        y0 = Math.max(0, Math.floor((Y - r) / M + N / 2) - 1),
        y1 = Math.min(N - 1, Math.ceil((Y + r) / M + N / 2) + 1);
      for (let j = y0; j <= y1; j++)
        for (let i = x0; i <= x1; i++) {
          const wx = (i + 0.5 - N / 2) * M,
            wy = (j + 0.5 - N / 2) * M,
            d = f(ca * wx + sa * wy, -sa * wx + ca * wy);
          if (d > (line ? M * 0.5 : 0)) continue;
          if (line && d > -M * 0.5) {
            dot((j * N + i) * 4, OUT);
            continue;
          }
          const s = ((wx - X) * -0.5 + (wy - Y) * -0.86) / r;
          dot((j * N + i) * 4, ramp[s > 0.3 ? 2 : s > -0.28 ? 1 : 0]);
        }
    }
    /* Anything thinner than a pixel (a rib, a rope, a rung, a can) is drawn as itself, one pixel wide, not as its
       dark outline: the outline is half a pixel each side, so a thin thing used to come out all outline, black. */
    const thin = (r, line) => N > N0 && line !== false && r < M * 1.25; // props only: the people stay as they were drawn
    const cap = (ax, ay, bx, by, r, ramp, line) => {
      if (thin(r, line)) {
        r = Math.max(r, M * 0.55);
        line = false;
      }
      const dx = bx - ax,
        dy = by - ay,
        l = dx * dx + dy * dy || 1e-9;
      fill(
        (x, y) => {
          const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l));
          return Math.hypot(x - ax - dx * t, y - ay - dy * t) - r;
        },
        (ax + bx) / 2,
        (ay + by) / 2,
        Math.hypot(dx, dy) / 2 + r,
        ramp,
        line
      );
    };
    const oval = (x0, y0, rx, ry, ramp, line) => {
      if (thin(Math.min(rx, ry), line)) {
        rx = Math.max(rx, M * 0.55);
        ry = Math.max(ry, M * 0.55);
        line = false;
      }
      return fill(
        (x, y) => {
          const u = (x - x0) / rx,
            v = (y - y0) / ry,
            k = Math.hypot(u, v);
          return (k - 1) * Math.min(rx, ry) * (k > 0.01 ? Math.max(0.6, Math.hypot((u / k) * 1, (v / k) * 1)) : 1);
        },
        x0,
        y0,
        Math.max(rx, ry),
        ramp,
        line
      );
    };
    const box = (x0, y0, hx, hy, r, ramp, line) => {
      if (thin(Math.min(hx, hy), line)) {
        hx = Math.max(hx, M * 0.55);
        hy = Math.max(hy, M * 0.55);
        line = false;
      }
      return fill(
        (x, y) => {
          const u = Math.abs(x - x0) - hx + r,
            v = Math.abs(y - y0) - hy + r;
          return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
        },
        x0,
        y0,
        Math.hypot(hx, hy),
        ramp,
        line
      );
    };
    const turn = v => {
      a = Math.round(v / (Math.PI / 24)) * (Math.PI / 24);
      ca = Math.cos(a);
      sa = Math.sin(a);
    };
    const mix = (p, q, k) => p + (q - p) * k;
    /* The King's crown is the one drawing of it (papers.js `pics.crown`, Ric 2026-12-04: "the kings crown has been
       designed already. use it please"), made small to `w` of this picture's pixels and set down upright on the screen,
       centred where (x, y) is. Drawn once at each size; until papers.js is there it is simply not drawn. */
    const crownAt = (x, y, w) => {
      const c = crownSmall(w);
      if (!c) return;
      const X = ca * x - sa * y,
        Y = sa * x + ca * y,
        i0 = Math.round(X / M + N / 2 - c.w / 2),
        j0 = Math.round(Y / M + N / 2 - c.h / 2);
      for (let j = 0; j < c.h; j++)
        for (let i = 0; i < c.w; i++) {
          const k = (j * c.w + i) * 4,
            I = i0 + i,
            J = j0 + j;
          if (c.d[k + 3] < 110 || I < 0 || J < 0 || I >= N || J >= N) continue;
          dot((J * N + I) * 4, [c.d[k], c.d[k + 1], c.d[k + 2]]);
        }
    };

    /* Somebody in the colours they chose: the same drawing with his coat, pack and cap swapped for theirs, and put back
       after, as the cataphiles are (other). The wisp copies a player whole, so it wears the same; the Borrowed is drawn by `other` as a stranger. */
    function person(m, R, t, light = 1) {
      if (m.down > 0) m = { ...m, prone: 1, speed: 0, swing: 0 };
      if (m.dead > 0) m = { ...m, prone: 1, speed: 0, swing: 0, gait: 0, climb: 0, pack: 0, read: 0 }; // dead: lying on the floor, not standing paused (Ric, 2026-12-06: "A dead body stands")   // knocked down by the sledgehammer: flat on the floor
      if (m.read > 0) m = { ...m, up: Math.max(m.up, Math.min(1, m.read * 20)) }; // reading the map he stands square to it, not side on
      /* Going through the pack he stands over it too (2026-12-05). The rules put him side on while the pack is open
         (`busy` sends `up` to 0 in core.js, which is how the light comes down round him), and the dig below only plays
         standing, so in a real game it never played: only the test, which drew him with `up: 1`, ever saw it. Drawing
         only: `up` in the rules, and so the light, are left as they are. Not while squeezing or crawling. */
      if (m.pack > 0 && !m.squeeze && !m.crawl) m = { ...m, up: Math.max(m.up, Math.min(1, m.pack * 2)) };
      if (!m.dress || !(m.dress[0] || m.dress[1] || m.dress[2])) return drawn(m, R, t, light);
      const keep = { coat: C.coat, cuff: C.cuff, pack: C.pack, flap: C.flap, cap: C.cap, rim: C.rim };
      Object.assign(C, dressed(m.dress));
      try {
        return drawn(m, R, t, light);
      } finally {
        Object.assign(C, keep);
      }
    }
    function drawn(m, R, t, light = 1) {
      px.fill(0);
      const q = 1 - m.up,
        k = q * q * (3 - 2 * q); // how far into side-on he is
      const torch = (m.hold || "torch") === "torch" && !m.torchless;
      dim = light * (m.lit && torch && !m.swap ? mix(0.95, 0.76, k) : 1);
      warm = m.lit ? 1 : 0;
      /* On a ladder, seen from above: hands on the rungs ahead of him, one over the other, the pack on his back.
         On his belly under the bones: long and flat, legs out behind, elbows working him forward. */
      if (m.climb > 0 || m.prone > 0.35) {
        const hd = cx => {
          oval(cx + 0.105, 0, 0.04, 0.045, C.skin);
          oval(cx, 0, 0.128, 0.122, C.rim);
          oval(cx - 0.01, 0, 0.098, 0.098, C.cap, false);
          oval(cx - 0.015, 0, 0.03, 0.03, C.rim, false);
        };
        if (m.climb > 0) {
          turn(m.body);
          const g = Math.sin(m.gait * 9);
          box(-0.2, 0, 0.13, 0.168, 0.055, C.pack);
          box(-0.21, 0, 0.062, 0.105, 0.03, C.flap);
          oval(0, 0, 0.172, 0.25, C.coat);
          for (const e of [-1, 1]) {
            const r = 0.2 + e * g * 0.07;
            cap(0, e * 0.19, r, e * 0.13, 0.055, C.cuff);
            oval(r + 0.025, e * 0.13, 0.043, 0.043, C.skin);
          }
          hd(0.01);
        } else {
          turn(m.body);
          const g = Math.sin(m.gait * 6) * Math.min(1, m.speed / 0.2),
            P = Math.min(1, (m.prone - 0.35) / 0.65);
          for (const e of [-1, 1]) {
            const f = -mix(0.2, 0.5, P) - e * g * 0.05;
            cap(-0.12, e * 0.07, f, e * 0.1, 0.05, C.leg);
            cap(f - 0.02, e * 0.1, f - 0.1, e * 0.11, 0.044, C.boot);
          }
          box(mix(-0.2, -0.16, P), 0, 0.12, 0.15, 0.05, C.pack);
          box(mix(-0.21, -0.17, P), 0, 0.055, 0.09, 0.03, C.flap);
          oval(-0.04, 0, mix(0.2, 0.27, P), 0.17, C.coat);
          for (const e of [-1, 1]) {
            const r = mix(0.12, 0.22, P) + e * g * 0.1;
            cap(0.06, e * 0.16, 0.06 + r, e * 0.15, 0.052, C.cuff);
            oval(0.06 + r + 0.025, e * 0.15, 0.043, 0.043, C.skin);
          }
          if (m.lit && torch) {
            const hx = 0.06 + mix(0.12, 0.22, P) - g * 0.1 + 0.04;
            cap(hx, -0.15, hx + 0.1, -0.15, 0.03, C.torch);
            oval(hx + 0.1, -0.15, 0.02, 0.02, C.lit, false);
          }
          hd(mix(0.03, 0.2, P));
        }
        return stamp();
      }
      const on = m.lit && !m.swap,
        hurt = 1 - m.hp;
      if (hurt > 0.02) light *= 1 - 0.12 * hurt;
      const going = Math.min(1, m.speed / R.walk),
        fast = Math.max(0, Math.min(1, (m.speed - R.walk * 1.1) / (R.hurry - R.walk * 1.1)));
      const ph = (m.gait / R.step) * Math.PI,
        s = Math.sin(ph) * (m.steps % 2 ? -1 : 1),
        rel = Math.atan2(m.vy, m.vx) - m.body,
        fx = Math.cos(rel),
        fy = Math.sin(rel);
      const reach = going > 0.02 ? mix(0.13, 0.23, going) + fast * 0.07 : 0,
        st = s * reach * Math.min(1, going * 4),
        breath = Math.sin(t * 1.9) * 0.004,
        bob = Math.abs(s) * 0.008 * going;
      // side on: which of his hands leads
      const lead = Math.sin(m.axis + (m.going < 0 ? Math.PI : 0) - m.face) >= 0 ? 1 : -1,
        sh = Math.sin(t * 4.2) * Math.min(1, m.speed / R.squeeze) * 0.05;
      turn(m.body);
      for (const e of [-1, 1]) {
        const x = mix(e * st * fx, 0.01, k),
          y = mix(e * 0.085 + e * st * fy * 0.55, e * 0.11 + sh * (e === lead ? 1 : -0.7), k),
          l = mix(0.055, 0.05, k);
        if (k < 0.6) cap(0, e * 0.08, x * 0.75, y, 0.052, C.leg);
        cap(x - l * 0.6, y, x + l * 1.3, y, 0.044, C.boot);
      }
      const rx = mix(0.172, 0.118, k) + breath,
        ry = 0.25,
        sway = mix(s * 0.012 * going, 0, k),
        lean = fast * 0.035;
      // the pack: on his back, or off it and dragged along behind in one hand
      const bx = mix(mix(-0.205, 0.31, m.pack || 0), 0.0, k),
        by = mix(sway, -lead * 0.4 + sh * 0.4, k);
      if (m.satchel) {
        cap(-0.12, -0.16, 0.1, 0.19, 0.014, C.strap, false);
        box(-0.02, 0.24, 0.075, 0.06, 0.025, C.pack);
        box(-0.02, 0.25, 0.05, 0.035, 0.015, C.flap);
      } else {
        if ((k > 0.02 && k < 0.98) || k >= 0.98) cap(0, -lead * 0.2, 0.01, by * 0.9, 0.042, C.cuff);
        box(bx - 0.02, by, mix(0.13, 0.1, k), mix(0.168, 0.13, k), 0.055, C.pack);
        box(bx - 0.03, by, mix(0.062, 0.05, k), mix(0.105, 0.09, k), 0.03, C.flap);
        cap(
          bx - mix(0.16, 0.0, k),
          by - mix(0.145, 0.1, k),
          bx - mix(0.16, 0.0, k),
          by + mix(0.145, 0.1, k),
          mix(0.05, 0.032, k),
          C.roll
        );
        for (const e of [-1, 1])
          cap(bx - mix(0.18, 0.03, k), by + e * 0.07, bx - mix(0.1, -0.03, k), by + e * 0.07, 0.012, C.strap, false);
      }
      // arms. The right one has the flashlight and goes where he looks.
      // the arm swings with the other leg: the left one goes forward with the right foot,
      // and the same whichever way he is stepping
      const same = m.same ? -1 : 1,
        free = s * fx * going * mix(0.11, 0.2, fast) * same,
        P = m.pack || 0; // the Borrowed (mobs.js): his arm swings with the leg on the same side
      let lx = mix(mix(0.12 + free, 0.3, P), 0.035, k),
        ly = mix(mix(-0.215, -0.07 + 0.02 * Math.sin(t * 11) * P, P), lead < 0 ? -0.4 - sh : -0.3, k),
        wa = Math.PI - 0.25;
      // swinging what is in that hand: back and up to the left, then hard across in front of him
      if (m.search > 0 && k < 0.3) {
        lx = 0.34 + 0.04 * Math.sin(t * 9);
        ly = -0.06 + 0.05 * Math.sin(t * 6.3);
      }
      const W = m.arm && WEAPON[m.arm],
        A = W && R.arms && R.arms[m.arm];
      const sm = (a, b, x) => {
        const q = Math.max(0, Math.min(1, (x - a) / (b - a)));
        return q * q * (3 - 2 * q);
      };
      /* Going through the open pack (Ric, 2026-12-04: "make an animation for searching your backpack instead of the t
         pose"). It used to come round in front and he stood over it, one hand flat on it and the light held straight out.
         Now the flap is thrown open, the light points down into it, his head bows over it, and his left hand digs about,
         comes out with something, holds it up a moment, and puts it back: a cycle of 2.4 s, shifted by where he stands so
         two people at their packs are not in step. Drawing only: nothing here is read by the rules. */
      const dig = k < 0.3 && !(m.swing > 0) ? sm(0.15, 0.9, P) * (1 - k / 0.3) : 0,
        DT = t + (m.x || 0) * 1.3 + (m.y || 0) * 0.7;
      let lip = false,
        got = null;
      if (dig > 0) {
        const u = (DT / 2.4) % 1,
          o = u < 0.45 ? 0 : u < 0.6 ? sm(0.45, 0.6, u) : u < 0.8 ? 1 : 1 - sm(0.8, 1, u),
          jig = (1 - o) * 0.024;
        lx = mix(lx, mix(bx + 0.01 + Math.sin(DT * 13) * jig, 0.27, o), dig);
        ly = mix(ly, mix(by - 0.02 + Math.sin(DT * 9.7) * jig * 1.4, -0.2 + Math.sin(DT * 3) * 0.012, o), dig);
        lip = dig > 0.5 && o < 0.5;
        if (dig > 0.5 && o > 0.35) got = FOUND[Math.floor(DT / 2.4) % FOUND.length];
        // the open mouth of it, and the flap thrown forward over the far side
        box(bx + 0.19, by, 0.04, 0.1, 0.02, C.flap);
        oval(bx, by, 0.06 * dig, 0.09 * dig, HOLE, false);
      }
      if (W && A && m.swing > 0 && k < 0.3 && A.gun) {
        /* a gun (TODO.md, 1, Ric: "when you shoot it does a 1 sec animation of you raising the gun"): up from his side
           over the second it takes, out straight where he looks, a kick at the shot, held a moment, then down again */
        const u = 1 - m.swing / (A.wind + A.rest),
          wt = A.wind / (A.wind + A.rest),
          v = (u - wt) / (1 - wt),
          off = Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(m.look - m.body), Math.cos(m.look - m.body))));
        const up = u < wt ? sm(0, 1, u / wt) : 1 - sm(0.55, 1, v),
          kick = u >= wt ? Math.max(0, 1 - v * 6) : 0,
          th = mix(-1.45, off * 0.55, up),
          r = mix(0.3, 0.36, up) - kick * 0.05;
        lx = -0.01 + Math.cos(th) * r;
        ly = -0.2 + Math.sin(th) * r;
        wa = mix(-Math.PI - 0.25, off, up) - kick * 0.35; // round by his left, out from him, never across his body
        if (kick > 0.4)
          oval(
            lx + Math.cos(wa) * (W.len + 0.06),
            ly + Math.sin(wa) * (W.len + 0.06),
            0.05 * kick,
            0.05 * kick,
            FLASH,
            false
          );
      } else if (W && A && m.swing > 0 && k < 0.3) {
        const u = 1 - m.swing / (A.wind + A.rest),
          wt = A.wind / (A.wind + A.rest),
          v = (u - wt) / (1 - wt);
        // the heavier it is, the further back it goes before it comes over
        const back = W.heavy ? -2.7 : -2.35,
          th = u < wt ? mix(-1.3, back, sm(0, 1, u / wt)) : mix(mix(back, 0.6, sm(0, 0.22, v)), -1.3, sm(0.45, 1, v));
        lx = -0.01 + Math.cos(th) * 0.32;
        ly = -0.2 + Math.sin(th) * 0.32;
        wa = th + 0.35;
      } else if (!m.arm && m.swing > 0 && k < 0.3 && R.fists) {
        // a punch: the fist drawn back a little, then straight out where he looks, and back
        const F = R.fists,
          u = 1 - m.swing / (F.wind + F.rest),
          wt = F.wind / (F.wind + F.rest),
          v = (u - wt) / (1 - wt);
        const out = u < wt ? -0.4 * sm(0, 1, u / wt) : mix(-0.4, 1, sm(0, 0.25, v)) * (1 - sm(0.35, 1, v));
        lx = mix(0.12, 0.4, Math.max(0, out)) - 0.06 * Math.max(0, -out);
        ly = mix(-0.215, -0.1, Math.max(0, out));
      }
      /* Reading the map (Ric, 2026-12-04: "Make an animation for them to stand with the map"): he stands still with it
         held open in both hands in front of his chest, the light in his right hand turned down onto it, his head bowed
         over it. It opens out from folded as `read` comes up (core.js), sways with his breath, and now and then he tips
         it to look closer. Drawing only: nothing here is read by the rules. */
      const rd = k < 0.3 && !(m.swing > 0) && !dig ? Math.min(1, (m.read || 0) * 1.25) * (1 - k / 0.3) : 0,
        RT = t + (m.x || 0) * 1.1 + (m.y || 0) * 0.9;
      const tip = rd ? Math.sin(RT * 0.55) * Math.sin(RT * 0.23) : 0,
        mw = 0.02 + 0.07 * sm(0, 0.7, rd),
        mh = 0.04 + 0.16 * sm(0.25, 1, rd),
        mx0 = 0.28 + 0.012 * tip,
        my0 = Math.sin(RT * 1.9) * 0.006;
      if (rd > 0) {
        lx = mix(lx, mx0 - mw * 0.35, rd);
        ly = mix(ly, my0 - mh - 0.005, rd);
      }
      /* Both hands to the coffin (crown.js `p.act`, view2d.js gives `actU`, 0 to 1; Ric, 2026-12-04): pushing the lid,
         he leans in and shoves twice before it goes; taking the crown, his left hand goes out to it, closes, comes back
         with it and swings it round behind him into the pack. Drawing only. */
      const act = m.act && k < 0.3 ? m.act.k : null,
        au = m.actU || 0;
      let shove = 0,
        crowned = false;
      if (act === "push") {
        shove = sm(0.05, 0.3, au) * (1 - 0.35 * sm(0.3, 0.42, au) + 0.35 * sm(0.42, 0.6, au)) * (1 - sm(0.85, 1, au));
        lx = 0.27 + 0.2 * shove;
        ly = -0.16;
      } else if (act === "grab") {
        const out = sm(0, 0.3, au) - sm(0.42, 0.62, au),
          back = sm(0.6, 0.9, au);
        lx = mix(mix(0.14, 0.5, out), -0.16, back);
        ly = mix(mix(-0.2, -0.05, out), -0.12, back);
        crowned = au > 0.36 && au < 0.88;
      }
      /* Nothing in a hand and it hangs at his side and swings as he goes, each with the other leg, wider at a run (Ric,
         2026-12-22: "if your not carying anything your character has an animation"); it used to be held out in front as if
         there were a light in it. Standing with both empty he rubs them together now and then, shifted by where he stands.
         Drawing only. */
      const none = m.torchless || m.hold === "head" ? !["candle", "lantern"].includes(m.hold) : false,
        idle = (1 - k) * (1 - dig) * (1 - rd) * (act ? 0 : 1),
        eL = !m.arm && none && !(m.swing > 0) && !(m.search > 0) ? idle : 0,
        eR = none ? idle : 0;
      let rx1 = 0,
        ry1 = 0;
      if (eR > 0) {
        const sw = s * going * mix(0.17, 0.25, fast) * (fx < -0.3 ? -1 : 1) * Math.max(0.5, Math.abs(fx)) * same,
          IT = ((t + (m.x || 0) * 1.7 + (m.y || 0) * 0.6) / 8) % 1,
          rub = eL > 0 ? sm(0.62, 0.68, IT) * (1 - sm(0.86, 0.92, IT)) * Math.max(0, 1 - going * 4) : 0,
          jig = Math.sin(t * 15) * 0.022,
          hang = Math.sin(t * 1.9) * 0.006,
          side = 0.262 - Math.abs(sw) * 0.22 - fast * 0.02;
        lx = mix(lx, mix(0.03 + sw + hang, 0.25 + jig, rub), eL);
        ly = mix(ly, mix(-side, -0.03, rub), eL);
        rx1 = mix(0.03 - sw + hang, 0.25 - jig, rub);
        ry1 = mix(side, 0.03, rub);
        if (eR > 0.5) {
          cap(-0.01, 0.2, rx1, ry1, 0.058, C.cuff);
          oval(rx1 + 0.03, ry1 - 0.01, 0.043, 0.043, C.skin);
        }
      }
      if (W && k < 0.6 && !act) weapon(W, lx + 0.02, ly, wa, (m.swing > 0 && k < 0.3) || W.gun ? 1 : 0.62);
      cap(-0.01, -0.2, lx, ly, 0.058, C.cuff);
      oval(lx + mix(0.04, 0.02, k), ly + mix(0.02, -0.02, k), 0.043, 0.043, C.skin);
      if (crowned) crownAt(lx + 0.06, ly, 9); // the one drawing of the crown (papers.js), in his hand
      if (got) box(lx + 0.075, ly - 0.005, 0.032, 0.024, 0.008, got);
      if (lip) cap(bx + 0.07, by - 0.1, bx + 0.07, by + 0.1, 0.026, C.pack); // the near edge of the pack over his wrist: his hand is in it
      oval(lean * 0.4 - 0.005 + shove * 0.05, sway + (dig ? Math.sin(DT * 2.6) * 0.008 * dig : 0), rx, ry, C.coat);
      let off =
        k > 0.3 ? 0 : Math.max(-0.7, Math.min(0.7, Math.atan2(Math.sin(m.look - m.body), Math.cos(m.look - m.body))));
      if (dig) off = mix(off, Math.atan2(by + 0.08 - 0.17, bx - 0.17), dig); // the light rests on the near edge of the pack, shining in
      if (rd) off = mix(off, -1.2, rd); // and on the map, from its right-hand corner
      const hx0 = mix(0.27, 0.03, k) - s * fx * 0.022 * going * same,
        hy0 = mix(0.135, lead > 0 ? 0.4 + sh : 0.29, k),
        co = Math.cos(off),
        so = Math.sin(off);
      let hx = co * hx0 - so * hy0,
        hy = so * hx0 + co * hy0;
      if (dig) {
        hx = mix(hx, 0.17, dig);
        hy = mix(hy, 0.17, dig);
      }
      if (act === "push") {
        hx = 0.27 + 0.2 * shove;
        hy = 0.16;
      }
      if (rd) {
        hx = mix(hx, mx0 - mw * 0.35, rd);
        hy = mix(hy, my0 + mh + 0.005, rd);
        // the sheet: the paper, its folds, the brown ink of the tunnels, and his left thumb on its edge
        box(mx0, my0, mw, mh, 0.006, PAPERS);
        if (rd > 0.5) {
          const ink = INKS;
          for (const [a, b, c, d] of MAPLINES)
            cap(mx0 + a * mw, my0 + b * mh, mx0 + c * mw, my0 + d * mh, 0.006, ink, false);
          cap(mx0 - mw, my0, mx0 + mw, my0, 0.004, CREASE, false);
          cap(mx0, my0 - mh, mx0, my0 + mh, 0.004, CREASE, false);
        }
        oval(lx, ly + 0.01, 0.04, 0.04, C.skin);
      }
      if (eR <= 0.5) cap(0.0, 0.195, hx - 0.03, hy, 0.058, C.cuff);
      /* What is in his hand (step 3, 2026-12-01): the flashlight; a candle, a stub of wax with its flame; the oil lantern
         on its bail, glass round the flame; or nothing, with the headlamp on his head. */
      if (torch) {
        const tl = mix(0.16, 0.012, k);
        if (k < 0.97) cap(hx, hy, hx + co * tl, hy + so * tl, mix(0.034, 0.034, k), C.torch);
        oval(hx, hy, 0.045, 0.045, C.skin);
        if (k > 0.55) {
          oval(hx + 0.0, hy - lead * 0.0, 0.032, 0.032, C.torch);
          oval(hx, hy, 0.02, 0.02, on ? C.lit : C.glass, false);
        } else
          cap(
            hx + co * (tl + 0.005),
            hy + so * (tl + 0.005) - 0.012,
            hx + co * (tl + 0.005),
            hy + so * (tl + 0.005) + 0.014,
            0.03,
            on ? C.lit : C.glass,
            false
          );
      } else if (m.hold === "candle") {
        const cx = hx + co * 0.05,
          cy = hy + so * 0.05;
        oval(hx, hy, 0.045, 0.045, C.skin);
        oval(cx, cy, 0.036, 0.036, C.wax);
        oval(cx, cy, 0.02, 0.02, on ? C.flame : C.wick, false);
        if (on) oval(cx, cy, 0.009, 0.009, C.lit, false);
      } else if (m.hold === "lantern") {
        const cx = hx + co * 0.1,
          cy = hy + so * 0.1;
        cap(hx, hy, cx, cy, 0.01, C.torch, false);
        oval(cx, cy, 0.085, 0.085, C.brass);
        oval(cx, cy, 0.062, 0.062, on ? C.lit : C.glass, false);
        oval(cx, cy, 0.022, 0.022, on ? C.flame : C.wick, false);
        oval(hx, hy, 0.045, 0.045, C.skin);
      } else if (eR <= 0.5) oval(hx, hy, 0.045, 0.045, C.skin);
      if (k < 0.5) for (const e of [-1, 1]) cap(-0.1, e * 0.115 + sway, 0.085, e * 0.105 + sway, 0.02, C.strap, false);
      // where he has been hurt: it soaks into the coat, and there is more of it the worse he is
      for (let n = 0; n < 9; n++)
        if (hurt > 0.06 + n * 0.085) {
          const a = n * 2.4 + 1,
            r = 0.05 + 0.012 * n;
          oval(
            Math.cos(a) * r * 1.1 * (1 - k * 0.4) - 0.03,
            Math.sin(a) * r * 1.5,
            0.03 + 0.012 * (n % 3),
            0.026 + 0.01 * ((n + 1) % 3),
            BLOOD,
            false
          );
        }
      // head: a knitted cap with a turned-up rim, and the tip of his nose under it
      // over the open pack his head is bowed to it and follows his hand a little, whatever the mouse is doing
      turn(
        k > 0.5
          ? m.face
          : dig > 0.5
            ? m.body - 0.25 + Math.sin(DT * 0.9) * 0.12
            : rd > 0.5
              ? m.body + Math.sin(RT * 0.4) * 0.1
              : m.look
      );
      const hd = lean * 1.3 + 0.02 + bob + 0.025 * dig + 0.03 * rd;
      // a caving helmet with the lamp on its brow (the cataphiles' proposed look, 2026-12-02)
      if (m.helm) {
        oval(hd + 0.1, 0, 0.04, 0.045, C.skin);
        oval(
          hd,
          0,
          0.15,
          0.14,
          m.helm.map(c => c.map(v => v * 0.7))
        );
        oval(hd - 0.005, 0, 0.125, 0.118, m.helm, false);
        for (const e of [-1, 1])
          oval(
            hd - 0.02,
            e * 0.065,
            0.045,
            0.012,
            m.helm.map(c => c.map(v => Math.min(255, v + 18))),
            false
          );
        box(hd + 0.135, 0, 0.03, 0.055, 0.012, C.lamp);
        box(hd + 0.162, 0, 0.01, 0.04, 0.005, on ? C.lit : C.glass, false);
        return stamp();
      }
      oval(hd + 0.105, 0, 0.04, 0.045, C.skin);
      oval(hd, 0, 0.128, 0.122, C.rim);
      oval(hd - 0.01, 0, 0.098, 0.098, C.cap, false);
      oval(hd - 0.015, 0, 0.03, 0.03, C.rim, false);
      if (m.hold === "head") {
        for (const e of [-1, 1]) cap(hd + 0.1, e * 0.085, hd - 0.06, e * 0.13, 0.016, C.band, false);
        box(hd + 0.12, 0, 0.04, 0.06, 0.015, C.lamp);
        box(hd + 0.158, 0, 0.014, 0.045, 0.006, on ? C.lit : C.glass, false);
      }
      /* the crown, if he has earned it (the fourth of his `dress`: 1 still, 2 shimmering; 3 and 4 are the mechanic's cap,
         black and gold, 20 across with its bill), on his cap, 14 of his 56 pixels
         across as crown.html draws it, turned with his head; under his own light like everything else on him */
      const wc = m.dress && m.dress[3];
      if (wc && !(m.hold === "head")) {
        const job = wc > 2 && root.CatacombsCap,
          sz = Math.round(((job ? job.SIZE : 14) * N) / N0),
          q = job ? job.worn(sz, a + Math.PI / 2, wc === 3) : worn(sz, a + Math.PI / 2),
          g0 = wc === 2 || wc === 4 ? glintAt(t) : null;
        const X = ca * hd,
          Y = sa * hd,
          i0 = Math.round(X / M + N / 2 - sz / 2),
          j0 = Math.round(Y / M + N / 2 - sz / 2);
        for (let j = 0; j < sz; j++)
          for (let i = 0; i < sz; i++) {
            const k = (j * sz + i) * 4,
              I = i0 + i,
              J = j0 + j;
            if (!q.d[k + 3] || I < 0 || J < 0 || I >= N || J >= N) continue;
            const b = shine(q.d[k + 3] === 254, i, j, sz, g0);
            dot((J * N + I) * 4, [
              Math.min(255, q.d[k] + b),
              Math.min(255, q.d[k + 1] + b),
              Math.min(255, q.d[k + 2] + b * 0.6)
            ]);
          }
      }
      return stamp();
    }
    const PALE = [
        [84, 74, 70],
        [132, 118, 110],
        [176, 162, 150]
      ],
      JOINT = [
        [62, 48, 48],
        [98, 82, 78],
        [128, 110, 104]
      ],
      PIT = [
        [6, 5, 6],
        [10, 8, 9],
        [16, 13, 13]
      ],
      IRON = [
        [30, 28, 27],
        [58, 54, 50],
        [92, 86, 78]
      ],
      HOLE = [
        [3, 3, 4],
        [5, 5, 6],
        [9, 9, 10]
      ],
      FELT = [
        [58, 50, 44],
        [92, 80, 66],
        [126, 112, 92]
      ],
      TIN = [
        [70, 66, 60],
        [112, 106, 96],
        [160, 152, 138]
      ];
    /* Long, low and on all fours. Seen this well only by somebody who has stopped running. */
    function thing(g, light, t) {
      px.fill(0);
      dim = light;
      warm = 0.6;
      turn(g.dir);
      const s = Math.sin(g.gait * 4.6),
        c = Math.cos(g.gait * 4.6),
        go = Math.min(1, g.speed / 1.6),
        shake = Math.sin(t * 23) * 0.006;
      for (const e of [-1, 1]) {
        const a = s * e * go,
          kx = -0.3 - 0.04 * a,
          ky = e * 0.27,
          fx = -0.4 + 0.2 * a,
          fy = e * 0.2;
        cap(-0.2, e * 0.07, kx, ky, 0.036, JOINT);
        cap(kx, ky, fx, fy, 0.028, PALE);
        oval(fx, fy, 0.045, 0.03, JOINT);
        const ex = 0.12 + 0.1 * -a,
          ey = e * 0.3,
          hx = 0.4 + 0.22 * -a,
          hy = e * (0.15 + 0.03 * c * go);
        cap(0.1, e * 0.11, ex, ey, 0.036, PALE);
        cap(ex, ey, hx, hy, 0.027, PALE);
        for (const f of [-0.35, 0, 0.35])
          cap(hx, hy, hx + Math.cos(f) * 0.085, hy + Math.sin(f) * 0.07, 0.011, JOINT, false);
      }
      cap(-0.22, 0, 0.06, 0, 0.105, PALE);
      oval(0.1, 0, 0.155, 0.165, PALE);
      oval(-0.24, 0, 0.1, 0.115, PALE, false);
      for (let n = 0; n < 7; n++) oval(-0.28 + n * 0.062, 0, 0.016, 0.016, JOINT, false);
      for (const e of [-1, 1])
        for (let n = 0; n < 3; n++) cap(-0.1 + n * 0.075, e * 0.03, -0.12 + n * 0.075, e * 0.085, 0.008, JOINT, false);
      cap(0.18, 0, 0.27 + shake, shake, 0.04, JOINT);
      oval(0.34 + shake, shake * 2, 0.115, 0.075, PALE);
      oval(0.385 + shake, 0.034, 0.026, 0.02, PIT, false);
      oval(0.385 + shake, -0.034, 0.026, 0.02, PIT, false);
      oval(0.44, 0, 0.02, 0.03, PIT, false);
      return stamp();
    }
    /* The Court of Miracles (HORROR-2): the King of Thunes's beggars. Slumped against the wall among the bones, knees
       up, head down on them, a crutch across their feet, rags the colour of the wall; standing, head still bowed, the
       crutch gone, the tin cup held out in front. */
    const RAGC = [
        [46, 38, 30],
        [72, 60, 46],
        [98, 84, 64]
      ],
      GREYC = [
        [110, 100, 84],
        [140, 128, 108],
        [168, 156, 134]
      ],
      WOODC = [
        [60, 40, 24],
        [88, 62, 38],
        [116, 86, 56]
      ];
    function beggar(m, light, t) {
      px.fill(0);
      dim = light;
      warm = 0.7;
      turn(m.dir || 0);
      if (!m.up) {
        cap(0.06, -0.07, 0.28, -0.08, 0.055, RAGC);
        cap(0.06, 0.07, 0.28, 0.08, 0.055, RAGC); // knees up, shins down to the feet
        cap(-0.1, -0.24, 0.34, 0.18, 0.016, WOODC, false); // the crutch across them
        oval(-0.08, 0, 0.15, 0.2, RAGC);
        for (const e of [-1, 1]) cap(-0.05, e * 0.16, 0.18, e * 0.06, 0.04, RAGC, false); // arms round the knees
        oval(0.1, 0, 0.085, 0.08, GREYC);
        oval(0.08, 0, 0.07, 0.065, RAGC, false); // the head down on them, a hood over it
        return stamp();
      }
      const s = Math.sin((m.gait || 0) * 5);
      for (const e of [-1, 1]) {
        const st = s * e * 0.1;
        oval(-0.02 + st, e * 0.1, 0.07, 0.05, RAGC);
      }
      oval(0, 0, 0.15, 0.22, RAGC);
      cap(0.02, -0.17, 0.18, -0.05, 0.04, RAGC);
      cap(0.02, 0.17, 0.2, 0.04, 0.04, RAGC);
      oval(0.23, 0, 0.045, 0.045, GREYC);
      ring(0.23, 0, 0.045, 0.008, [
        [90, 86, 80],
        [130, 126, 118],
        [170, 166, 156]
      ]); // the tin cup
      oval(0.05, 0, 0.09, 0.085, RAGC);
      oval(0.09, 0, 0.04, 0.05, GREYC, false); // hooded, head bowed: only the top of it
      return stamp();
    }
    const PAPERS = [
      [170, 160, 132],
      [206, 198, 172],
      [232, 226, 206]
    ];
    // what comes up out of the pack while he goes through it, in turn: a paper, a tin, the first aid kit, batteries
    /* the carried map as he holds it: ink lines across the sheet (in its own -1..1), and the darker folds */
    const INKS = [
        [70, 48, 30],
        [104, 74, 48],
        [132, 98, 66]
      ],
      CREASE = [
        [140, 130, 104],
        [172, 162, 136],
        [196, 188, 162]
      ];
    const MAPLINES = [
      [-0.8, -0.6, 0.5, -0.6],
      [0.5, -0.6, 0.5, 0.7],
      [-0.6, 0.2, 0.8, 0.2],
      [-0.6, -0.9, -0.6, 0.8],
      [0.1, 0.2, 0.1, 0.9],
      [-0.9, 0.6, -0.2, 0.6]
    ];
    const FOUND = [
      PAPERS,
      TIN,
      [
        [120, 24, 22],
        [176, 38, 34],
        [214, 92, 84]
      ],
      [
        [30, 30, 34],
        [52, 52, 58],
        [150, 118, 48]
      ]
    ];
    /* Batch 3 (mobs.js). Cataphiles are drawn as he is, in their own colours: mustard oilskin and a red dry-bag, a
       headlamp, bare hair; pointing, a whole arm out toward the way up. */
    const OILS = [
      [
        [110, 86, 26],
        [156, 124, 44],
        [196, 164, 74]
      ],
      [
        [96, 70, 30],
        [140, 104, 48],
        [182, 142, 78]
      ],
      [
        [60, 78, 40],
        [90, 112, 60],
        [124, 148, 86]
      ],
      [
        [120, 60, 30],
        [166, 92, 46],
        [206, 130, 72]
      ]
    ];
    const DRYBAG = [
        [110, 20, 18],
        [160, 34, 28],
        [206, 64, 52]
      ],
      HAIRB = [
        [30, 22, 16],
        [52, 38, 26],
        [76, 58, 40]
      ];
    /* Proposed 2026-12-02 (Ric: they look too much like you): a caving helmet with the lamp on it, a satchel at the hip
       instead of a pack on the back, and coveralls in grey-blue, worn orange, drab or green, nothing like your teal coat
       and red cap. The cataphiles' look in the game since 2026-12-16 (Ric: "go in the cataphile"); the Borrowed, an
       ordinary wanderer, is still drawn in the old one. */
    const HELMS = [
      [
        [150, 140, 120],
        [204, 196, 176],
        [236, 230, 214]
      ],
      [
        [156, 120, 20],
        [214, 172, 40],
        [240, 208, 96]
      ],
      [
        [60, 62, 66],
        [96, 98, 104],
        [140, 142, 148]
      ]
    ];
    const SUITS = [
      [
        [60, 66, 78],
        [90, 98, 112],
        [124, 132, 146]
      ],
      [
        [130, 70, 30],
        [176, 102, 50],
        [210, 140, 86]
      ],
      [
        [70, 64, 56],
        [104, 96, 84],
        [140, 130, 116]
      ],
      [
        [56, 70, 58],
        [84, 102, 86],
        [116, 136, 118]
      ]
    ];
    const SATCH = [
      [60, 48, 34],
      [92, 74, 52],
      [124, 102, 74]
    ];
    function other(m, R, t, light, look) {
      const neu = look === "new",
        n = m.coat || 0,
        keep = { coat: C.coat, cuff: C.cuff, leg: C.leg, pack: C.pack, flap: C.flap, cap: C.cap, rim: C.rim };
      if (neu) {
        const S = SUITS[n % SUITS.length];
        Object.assign(C, {
          coat: S,
          cuff: S.map(c => c.map(v => v * 0.85)),
          leg: S.map(c => c.map(v => v * 0.7)),
          pack: SATCH,
          flap: SATCH.map(c => c.map(v => v * 0.8))
        });
      } else
        Object.assign(C, {
          coat: OILS[n],
          pack: DRYBAG,
          flap: DRYBAG.map(c => c.map(v => v * 0.8)),
          cap: HAIRB,
          rim: HAIRB
        });
      try {
        person(
          {
            ...m,
            helm: neu ? HELMS[n % HELMS.length] : null,
            satchel: neu,
            hold: "head",
            lit: true,
            up: 1,
            swap: 0,
            hp: 1,
            steps: 0,
            look: m.dir,
            body: m.dir,
            face: m.dir,
            speed: m.phase === "walk" ? R.walk : m.phase === "flee" || m.phase === "chase" ? 2.7 : 0,
            vx: Math.cos(m.dir),
            vy: Math.sin(m.dir),
            gait: m.gait || 0,
            climb: 0,
            prone: 0,
            arm: m.arm || null,
            swing: m.swing || 0
          },
          R,
          t,
          light
        );
      } finally {
        Object.assign(C, keep);
      }
      if (m.point != null) {
        turn(m.point);
        cap(0, 0.15, 0.5, 0.15, 0.04, neu ? SUITS[n % SUITS.length] : OILS[n]);
        oval(0.52, 0.15, 0.045, 0.045, C.skin);
        stamp();
      }
      return canvas;
    }
    /* The wisp, when it turns round: you, the same coat and pack, with a hole where the face is. */
    function faceless(m, R, t, light) {
      person({ ...m, hold: "torch", lit: false, swap: 0, hp: 1, climb: 0, prone: 0, swing: 0, up: 1 }, R, t, light);
      turn(m.face != null ? m.face : m.look);
      oval(0.06, 0, 0.07, 0.07, PIT, false);
      return stamp();
    }
    /* The operator's telephones and switchboard (the operator himself is in MK, below). */
    const BAKE = [
        [12, 10, 9],
        [26, 22, 19],
        [44, 38, 33]
      ],
      WOODP = [
        [62, 42, 24],
        [94, 66, 40],
        [126, 92, 58]
      ],
      LAMP = [
        [110, 18, 14],
        [176, 38, 28],
        [240, 96, 72]
      ];
    /* One of his telephones on the wall: a wooden box, two brass bells on top, the handset on its hook at one side and
       the crank at the other. `a` points at the wall. Ringing, the bells and the handset shake. */
    function phone(ph, light, t) {
      px.fill(0);
      dim = light;
      warm = 0.5;
      turn(ph.a);
      const j = ph.ring ? Math.sin(t * 70) * 0.008 : 0;
      box(0.03, 0, 0.08, 0.12, 0.015, WOODP);
      for (const e of [-1, 1]) oval(-0.02 + j, e * 0.055 + j, 0.04, 0.04, C.brass);
      cap(-0.02, 0.15, 0.07, 0.15 + j, 0.022, BAKE);
      oval(0.02, -0.155, 0.025, 0.025, BAKE); // the handset on its hook, the crank
      return stamp();
    }
    /* His switchboard against the wall: the cabinet, the jacks, six red lamps over them (the six calls nobody put through). */
    function board(m, light, t) {
      px.fill(0);
      dim = light;
      warm = 0.5;
      turn(m.ba);
      box(0.06, 0, 0.1, 0.5, 0.02, WOODP);
      for (let n = 0; n < 6; n++) oval(-0.02, -0.375 + n * 0.15, 0.018, 0.018, LAMP, false);
      for (let n = 0; n < 8; n++) oval(-0.045, -0.42 + n * 0.12, 0.01, 0.01, BAKE, false);
      return stamp();
    }
    /* A shaft with rungs. `way` is one of the ways in: there is a little gray daylight at its foot. */
    function well(light, kind) {
      px.fill(0);
      dim = kind === "way" ? Math.max(light, 0.16) : light;
      warm = kind === "way" ? 0.1 : 0.6;
      turn(0);
      const r = kind === "well" ? 0.52 : 0.4;
      oval(
        0,
        0,
        r + 0.08,
        r + 0.08,
        C.pack.map(c => c.map(v => v * 0.72))
      );
      oval(0, 0, r, r, kind === "well" ? HOLE : IRON);
      if (kind === "down") {
        /* a way down from the map: a square shaft lined with cut stone, iron rungs going down into the dark */
        px.fill(0);
        box(0, 0, 0.56, 0.56, 0.05, [
          [70, 64, 54],
          [104, 96, 82],
          [138, 128, 108]
        ]);
        box(0, 0, 0.42, 0.42, 0.02, HOLE);
        for (let n = 0; n < 4; n++) cap(-0.16, -0.3 + n * 0.18, 0.16, -0.3 + n * 0.18, 0.018, IRON);
        for (const [a, b] of [
          [-0.56, -0.56],
          [0.56, -0.56],
          [-0.56, 0.56],
          [0.56, 0.56]
        ])
          box(a * 0.86, b * 0.86, 0.07, 0.07, 0.01, [
            [86, 78, 66],
            [120, 110, 94],
            [150, 140, 120]
          ]);
        return stamp();
      }
      if (kind === "stairs")
        for (let n = 0; n < 10; n++) {
          const a = (n / 10) * 6.283;
          cap(Math.cos(a) * 0.1, Math.sin(a) * 0.1, Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.02, FELT, false);
        }
      else {
        for (const e of [-1, 1]) cap(e * 0.13, -r + 0.02, e * 0.13, r * 0.6, 0.02, IRON);
        for (let n = 0; n < 5; n++) cap(-0.13, -r + 0.1 + n * 0.17, 0.13, -r + 0.1 + n * 0.17, 0.016, TIN);
      }
      return stamp();
    }
    /* What he can carry in his free hand, and how it is drawn: from the hand outward. */
    function weapon(W, hx, hy, a, len) {
      W.draw(hx, hy, Math.cos(a), Math.sin(a), W.len * len);
    }
    const BLUED = [
        [24, 24, 26],
        [56, 58, 62],
        [104, 108, 116]
      ],
      GRIP = [
        [30, 22, 16],
        [52, 38, 26],
        [82, 62, 42]
      ],
      FLASH = [
        [200, 120, 30],
        [250, 200, 90],
        [255, 246, 200]
      ];
    // a box along the haft's line (c, s), w across it and h along it, for the sledgehammer's head
    const box2 = (x, y, c, s, h, w, ramp) =>
      cap(x - (s * w) / 2, y + (c * w) / 2, x + (s * w) / 2, y - (c * w) / 2, h / 2, ramp);
    const RUST = [
        [70, 40, 26],
        [110, 62, 36],
        [150, 90, 52]
      ],
      STEEL = [
        [60, 62, 66],
        [130, 134, 140],
        [200, 204, 210]
      ],
      HAFT = [
        [64, 42, 24],
        [100, 68, 40],
        [136, 98, 60]
      ],
      REDP = [
        [70, 14, 12],
        [130, 28, 22],
        [176, 52, 40]
      ];
    const WEAPON = {
      crowbar: {
        len: 0.62,
        draw: (x, y, c, s, L) => {
          cap(x, y, x + c * L, y + s * L, 0.017, REDP);
          cap(x + c * L, y + s * L, x + c * (L + 0.03) - s * 0.06, y + s * (L + 0.03) + c * 0.06, 0.015, REDP);
          cap(x - c * 0.04, y - s * 0.04, x - c * 0.08 + s * 0.03, y - s * 0.08 - c * 0.03, 0.014, IRON);
        }
      },
      pick: {
        len: 0.7,
        draw: (x, y, c, s, L) => {
          cap(x - c * 0.06, y - s * 0.06, x + c * L, y + s * L, 0.02, HAFT);
          const hx = x + c * L,
            hy = y + s * L;
          cap(hx - s * 0.2, hy + c * 0.2, hx + s * 0.2, hy - c * 0.2, 0.022, IRON);
        }
      },
      bat: {
        len: 0.74,
        draw: (x, y, c, s, L) => {
          cap(x - c * 0.06, y - s * 0.06, x + c * L * 0.45, y + s * L * 0.45, 0.016, HAFT);
          cap(x + c * L * 0.45, y + s * L * 0.45, x + c * L, y + s * L, 0.03, HAFT);
        }
      },
      knife: {
        len: 0.3,
        draw: (x, y, c, s, L) => {
          cap(x, y, x + c * 0.1, y + s * 0.1, 0.018, HAFT);
          cap(x + c * 0.1, y + s * 0.1, x + c * L, y + s * L, 0.013, STEEL);
        }
      },
      bar: { len: 0.78, draw: (x, y, c, s, L) => cap(x - c * 0.1, y - s * 0.1, x + c * L, y + s * L, 0.019, RUST) },
      // the sledgehammer (Ric, 2026-12-02): a long ash haft and a heavy square head across its end
      sledge: {
        len: 0.84,
        heavy: true,
        draw: (x, y, c, s, L) => {
          cap(x - c * 0.08, y - s * 0.08, x + c * L, y + s * L, 0.021, HAFT);
          const hx = x + c * L,
            hy = y + s * L;
          box2(hx, hy, c, s, 0.12, 0.2, IRON);
          box2(hx + c * 0.015, hy + s * 0.015, c, s, 0.06, 0.16, STEEL);
        }
      },
      // the guns: a pistol, the hooded men's bolt-action rifle with its wooden stock, and the table's revolver with its drum
      pistol: {
        len: 0.2,
        gun: true,
        draw: (x, y, c, s, L) => {
          cap(
            x - c * 0.02 + s * 0.015,
            y - s * 0.02 - c * 0.015,
            x - c * 0.05 + s * 0.05,
            y - s * 0.05 - c * 0.05,
            0.02,
            GRIP
          );
          cap(x - c * 0.04, y - s * 0.04, x + c * L, y + s * L, 0.022, BLUED);
        }
      },
      rifle: {
        len: 0.78,
        gun: true,
        draw: (x, y, c, s, L) => {
          cap(x - c * 0.3, y - s * 0.3, x + c * 0.22, y + s * 0.22, 0.03, HAFT);
          cap(x + c * 0.1, y + s * 0.1, x + c * L, y + s * L, 0.013, BLUED);
          cap(x + c * 0.04 - s * 0.05, y + s * 0.04 + c * 0.05, x + c * 0.04, y + s * 0.04, 0.01, BLUED);
        }
      },
      revolver: {
        len: 0.24,
        gun: true,
        draw: (x, y, c, s, L) => {
          cap(
            x - c * 0.02 + s * 0.015,
            y - s * 0.02 - c * 0.015,
            x - c * 0.05 + s * 0.05,
            y - s * 0.05 - c * 0.05,
            0.022,
            HAFT
          );
          cap(x - c * 0.03, y - s * 0.03, x + c * L, y + s * L, 0.016, BLUED);
          oval(x + c * 0.06, y + s * 0.06, 0.036, 0.036, BLUED);
        }
      }
    };
    /* Lying on the floor where it was left. */
    function item(o, light) {
      px.fill(0);
      dim = light;
      warm = 0.6;
      turn(o.a || 0);
      const W = WEAPON[o.what];
      if (W) W.draw(-W.len / 2, 0, 1, 0, W.len);
      else if (DROPS[o.what]) DROPS[o.what](o);
      return stamp();
    }
    /* What else can be put down out of a pack. */
    const BONES = [
      [118, 98, 68],
      [172, 148, 104],
      [212, 194, 148]
    ];
    const DROPS = {
      /* the third man's shovel, left lying by his mound (mobs.js `tickMound`; Ric, 2026-12-17: "add a shovel on the
         ground next to the mound on both sides"; then "Make it look more like a spade shovel"): a spade, wet earth on its blade.
         Only ever drawn: nobody picks it up. */
      shovel: () => {
        // a spade: a D-grip, the ash haft, an iron socket, and a flat blade with square shoulders and a shallow point
        const blade = (x, y, w0, x0, x1, tip) => {
          const hw = x < x1 ? w0 - (x - x0) * 0.06 : (w0 - (x1 - x0) * 0.06) * Math.max(0, (x1 + tip - x) / tip);
          return Math.max(x0 - x, Math.abs(y) - hw);
        };
        cap(-0.4, 0, 0.22, 0, 0.016, HAFT);
        cap(-0.4, 0, -0.5, -0.06, 0.012, HAFT);
        cap(-0.4, 0, -0.5, 0.06, 0.012, HAFT);
        cap(-0.5, -0.06, -0.5, 0.06, 0.013, HAFT);
        fill((x, y) => blade(x, y, 0.1, 0.26, 0.5, 0.08), 0.42, 0, 0.2, IRON);
        fill(
          (x, y) => Math.max(blade(x, y, 0.08, 0.36, 0.5, 0.07), -(x - 0.36)),
          0.47,
          0,
          0.14,
          [
            [40, 28, 18],
            [66, 47, 30],
            [92, 68, 44]
          ],
          false
        );
        cap(0.18, 0, 0.28, 0, 0.024, IRON);
      },
      crown: () => crownAt(0, 0, 10), // the one drawing of it (papers.js), on the floor as on his head; it drew nothing here before 2026-12-11
      kit: () => {
        box(0, 0, 0.11, 0.075, 0.012, [
          [94, 16, 12],
          [154, 28, 22],
          [196, 50, 38]
        ]);
        box(
          0,
          0,
          0.016,
          0.05,
          0,
          [
            [214, 206, 190],
            [236, 228, 212],
            [250, 246, 236]
          ],
          false
        );
        box(
          0,
          0,
          0.05,
          0.016,
          0,
          [
            [214, 206, 190],
            [236, 228, 212],
            [250, 246, 236]
          ],
          false
        );
      },
      bone: () => {
        cap(-0.12, 0, 0.12, 0, 0.016, BONES);
        for (const [a, b] of [
          [-0.13, -0.018],
          [-0.13, 0.018],
          [0.13, -0.018],
          [0.13, 0.018]
        ])
          cap(a, b, a, b, 0.02, BONES);
      },
      skull: () => {
        cap(-0.02, 0, 0.03, 0, 0.07, BONES);
        cap(0.09, -0.03, 0.09, 0.03, 0.03, BONES);
        cap(
          0.05,
          -0.03,
          0.05,
          -0.03,
          0.015,
          [
            [30, 22, 14],
            [40, 30, 20],
            [50, 38, 26]
          ],
          false
        );
        cap(
          0.05,
          0.03,
          0.05,
          0.03,
          0.015,
          [
            [30, 22, 14],
            [40, 30, 20],
            [50, 38, 26]
          ],
          false
        );
      },
      can: () => cap(-0.035, 0, 0.035, 0, 0.033, STEEL),
      bottle: () => {
        cap(-0.08, 0, 0.03, 0, 0.036, [
          [18, 44, 26],
          [34, 74, 44],
          [66, 116, 72]
        ]);
        cap(0.04, 0, 0.11, 0, 0.014, [
          [18, 44, 26],
          [34, 74, 44],
          [66, 116, 72]
        ]);
      },
      chalk: () =>
        cap(-0.04, 0, 0.04, 0, 0.011, [
          [80, 122, 126],
          [112, 160, 162],
          [152, 196, 194]
        ]),
      cross: () => {
        cap(-0.12, 0, 0.12, 0, 0.018, [
          [74, 48, 24],
          [122, 84, 48],
          [168, 122, 74]
        ]);
        cap(0.04, -0.07, 0.04, 0.07, 0.018, [
          [74, 48, 24],
          [122, 84, 48],
          [168, 122, 74]
        ]);
      },
      totem: () => {
        box(0, 0, 0.05, 0.1, 0.015, [
          [58, 52, 40],
          [94, 84, 66],
          [133, 122, 98]
        ]);
      },
      // what the Court of Miracles and the third man leave you (HORROR-2): a worn copper sou, a clod of wet earth
      sou: () => {
        oval(0, 0, 0.022, 0.022, [
          [92, 56, 30],
          [140, 90, 50],
          [184, 132, 82]
        ]);
      },
      tooth: () => {
        oval(0, 0, 0.012, 0.016, [
          [184, 171, 138],
          [221, 210, 180],
          [244, 238, 220]
        ]);
      }, // the red one's milk tooth
      earth: () => {
        oval(0, 0, 0.05, 0.04, [
          [30, 22, 14],
          [48, 36, 24],
          [70, 54, 36]
        ]);
        oval(
          0.015,
          -0.01,
          0.02,
          0.015,
          [
            [60, 50, 40],
            [84, 72, 58],
            [110, 96, 80]
          ],
          false
        );
      },
      cup: () => {
        oval(0, 0, 0.06, 0.06, [
          [140, 104, 30],
          [196, 156, 54],
          [236, 206, 110]
        ]);
        oval(
          0,
          0,
          0.035,
          0.035,
          [
            [90, 60, 14],
            [120, 84, 24],
            [150, 110, 40]
          ],
          false
        );
      },
      /* the lights and what feeds them, so what the dead leave can be seen where they fell (Ric, 2026-12-05) */
      flashlight: () => {
        cap(-0.09, 0, 0.05, 0, 0.022, [
          [24, 24, 28],
          [44, 44, 50],
          [74, 74, 82]
        ]);
        cap(0.06, 0, 0.085, 0, 0.03, [
          [40, 40, 46],
          [70, 70, 78],
          [110, 110, 120]
        ]);
        cap(
          0.09,
          -0.02,
          0.09,
          0.02,
          0.008,
          [
            [150, 146, 120],
            [200, 196, 160],
            [240, 236, 200]
          ],
          false
        );
      },
      headlamp: () => {
        oval(
          0,
          0,
          0.07,
          0.055,
          [
            [28, 28, 32],
            [42, 42, 48],
            [60, 60, 68]
          ],
          false
        );
        box(0.07, 0, 0.04, 0.05, 0.01, [
          [40, 40, 46],
          [70, 70, 78],
          [110, 110, 120]
        ]);
      },
      cells: () => {
        for (const y of [-0.018, 0.018]) {
          cap(-0.04, y, 0.04, y, 0.016, [
            [120, 84, 20],
            [180, 130, 40],
            [220, 176, 80]
          ]);
          cap(
            0.042,
            y,
            0.05,
            y,
            0.006,
            [
              [90, 90, 96],
              [140, 140, 148],
              [190, 190, 196]
            ],
            false
          );
        }
      },
      candle: o =>
        cap(
          -0.06,
          0,
          0.06,
          0,
          0.02,
          o.thing && o.thing.red
            ? [
                [90, 20, 16],
                [138, 36, 24],
                [180, 58, 38]
              ]
            : [
                [184, 170, 128],
                [220, 208, 170],
                [240, 232, 204]
              ]
        ),
      matches: () =>
        box(0, 0, 0.07, 0.045, 0.006, [
          [110, 40, 24],
          [160, 64, 36],
          [200, 96, 56]
        ]),
      lantern: () => {
        oval(0, 0, 0.065, 0.065, [
          [106, 76, 28],
          [160, 122, 52],
          [208, 170, 96]
        ]);
        oval(
          0,
          0,
          0.04,
          0.04,
          [
            [60, 54, 40],
            [96, 88, 70],
            [140, 132, 110]
          ],
          false
        );
      },
      oil: () =>
        box(0, 0, 0.055, 0.085, 0.012, [
          [44, 58, 46],
          [68, 88, 74],
          [106, 128, 112]
        ]),
      // the mechanic's spare fuses, one of each size: a paper tube with a red band and brass ends
      fuses: () => {
        const BRASS = [
          [110, 76, 28],
          [168, 124, 52],
          [224, 188, 104]
        ];
        for (const [y, l, r] of [
          [-0.06, 0.035, 0.014],
          [-0.015, 0.05, 0.018],
          [0.045, 0.065, 0.024]
        ]) {
          cap(-l, y, l, y, r, [
            [168, 154, 128],
            [211, 200, 176],
            [239, 232, 214]
          ]);
          for (const s of [-1, 1]) box(s * l, y, 0.016, r + 0.004, 0.004, BRASS, false);
        }
      },
      rounds: () => {
        for (const y of [-0.012, 0.012])
          cap(
            -0.02,
            y,
            0.02,
            y,
            0.007,
            [
              [120, 90, 30],
              [176, 140, 56],
              [220, 190, 100]
            ],
            false
          );
      },
      page: () => {
        box(0, 0, 0.105, 0.075, 0, [
          [176, 160, 124],
          [214, 202, 170],
          [236, 228, 204]
        ]);
        for (const [a, b, c, d] of [
          [-0.06, -0.03, 0.02, 0.02],
          [-0.02, 0.03, 0.07, -0.02],
          [0.0, -0.04, 0.05, 0.01]
        ])
          cap(
            a,
            b,
            c,
            d,
            0.004,
            [
              [60, 56, 52],
              [74, 68, 64],
              [90, 84, 78]
            ],
            false
          );
      },
      // "The Red Candle": the note left where it burnt out, a folded paper with his X in red (crown.js `burnt`)
      rednote: () => {
        box(0, 0, 0.08, 0.06, 0, [
          [176, 160, 124],
          [214, 202, 170],
          [236, 228, 204]
        ]);
        const R = [
          [96, 20, 16],
          [140, 30, 22],
          [170, 40, 30]
        ];
        cap(-0.025, -0.02, 0.025, 0.02, 0.006, R, false);
        cap(-0.025, 0.02, 0.025, -0.02, 0.006, R, false);
      }
    };

    /* ---- what stands in the rooms ----  x is the way it faces, y its right */
    const ST = [
        [96, 84, 66],
        [142, 128, 104],
        [186, 172, 144]
      ],
      STD = [
        [58, 50, 40],
        [86, 76, 60],
        [114, 100, 82]
      ],
      BONE = [
        [118, 98, 68],
        [172, 148, 104],
        [212, 194, 148]
      ];
    const WOOD = [
        [56, 36, 22],
        [88, 58, 34],
        [120, 82, 50]
      ],
      WOODL = [
        [92, 62, 36],
        [128, 90, 54],
        [160, 120, 76]
      ],
      IVORY = [
        [168, 162, 146],
        [208, 202, 186],
        [234, 230, 216]
      ],
      BLK = [
        [14, 13, 13],
        [30, 28, 28],
        [58, 54, 54]
      ];
    const CHROME = [
        [90, 92, 96],
        [150, 154, 160],
        [214, 218, 224]
      ],
      CLOTH = [
        [150, 140, 120],
        [196, 186, 164],
        [226, 218, 198]
      ],
      RED = [
        [86, 20, 20],
        [128, 34, 30],
        [164, 56, 46]
      ],
      WAX = [
        [190, 176, 140],
        [222, 212, 182],
        [244, 238, 216]
      ];
    const GLASS = [
        [18, 44, 26],
        [34, 74, 44],
        [66, 116, 72]
      ],
      AMBER = [
        [60, 34, 12],
        [96, 58, 22],
        [140, 92, 40]
      ],
      PORC = [
        [160, 160, 154],
        [204, 204, 198],
        [236, 236, 230]
      ],
      WATER = [
        [14, 26, 32],
        [26, 44, 52],
        [46, 70, 80]
      ];
    const LEATH = [
        [44, 28, 18],
        [72, 46, 30],
        [104, 70, 46]
      ],
      BRASS = [
        [120, 90, 30],
        [176, 140, 56],
        [224, 196, 110]
      ],
      YEL = [
        [170, 130, 20],
        [226, 186, 40],
        [250, 226, 110]
      ],
      FLAME = [
        [255, 170, 60],
        [255, 214, 120],
        [255, 246, 210]
      ];
    const PAPER = [
        [180, 168, 136],
        [212, 204, 176],
        [236, 230, 208]
      ],
      GRAYD = [
        [46, 44, 44],
        [66, 64, 64],
        [90, 86, 86]
      ],
      RIPPLE = [
        [90, 120, 128],
        [110, 140, 150],
        [140, 170, 178]
      ];
    const rbox = (x0, y0, hx, hy, r, a, ramp, line) => {
      const c = Math.cos(a),
        s = Math.sin(a);
      fill(
        (x, y) => {
          const u = (x - x0) * c + (y - y0) * s,
            v = -(x - x0) * s + (y - y0) * c,
            p = Math.abs(u) - hx + r,
            q = Math.abs(v) - hy + r;
          return Math.hypot(Math.max(p, 0), Math.max(q, 0)) + Math.min(Math.max(p, q), 0) - r;
        },
        x0,
        y0,
        Math.hypot(hx, hy),
        ramp,
        line
      );
    };
    const ring = (x0, y0, r, w, ramp) => {
      const t = thin(w);
      if (t) w = Math.max(w, M * 0.55);
      return fill((x, y) => Math.abs(Math.hypot(x - x0, y - y0) - r) - w, x0, y0, r + w, ramp, !t);
    };
    const lit = f => {
      const d = dim;
      dim = 1;
      f();
      dim = d;
    };
    const hh = (a, b) => {
      let n = (a * 374761393 + b * 668265263) | 0;
      n = Math.imul(n ^ (n >>> 13), 1274126177);
      return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
    };
    const chair = (x, y, a) => {
      rbox(x, y, 0.17, 0.17, 0.02, a, WOOD);
      rbox(x - Math.cos(a) * 0.15, y - Math.sin(a) * 0.15, 0.03, 0.17, 0.01, a, WOODL);
    };
    const flame = (x, y, t, sd) =>
      lit(() => {
        const f = 0.012 + 0.006 * Math.sin(t * 13 + sd * 9);
        oval(x, y, f, f, FLAME, false);
      });
    // a flex that runs off across the floor and stops, plugged into nothing
    const cord = (x, y, a, n, sd) => {
      let c = a;
      for (let i = 0; i < n; i++) {
        c += (hh(sd, i) - 0.5) * 1.1;
        const nx = x + Math.cos(c) * 0.07,
          ny = y + Math.sin(c) * 0.07;
        cap(x, y, nx, ny, 0.009, BLK, false);
        x = nx;
        y = ny;
      }
    };
    /* The King's lead coffin, and THE KING cut in its lid (Ric, 2026-12-04: "the top of the coffin should read The King.
       in pixelated lettering", then "sideways is perfect just make it stylized better take up more room on it. make the
       coffin look good"). The lid is a raised panel inside an engraved border, studded round its edge, with a little
       crown at his head; the letters are 5 × 7, each cell one of the picture's own pixels, cut in: a dark cut with a
       bright lip under it. They run along the coffin and turn round when it faces left on screen, never upside down. */
    const CUT = {
      T: ["11111", "00100", "00100", "00100", "00100", "00100", "00100"],
      H: ["10001", "10001", "10001", "11111", "10001", "10001", "10001"],
      E: ["11111", "10000", "10000", "11110", "10000", "10000", "11111"],
      K: ["10001", "10010", "10100", "11000", "10100", "10010", "10001"],
      I: ["111", "010", "010", "010", "010", "010", "111"],
      N: ["10001", "11001", "11001", "10101", "10011", "10011", "10001"],
      G: ["01110", "10001", "10000", "10111", "10001", "10001", "01110"],
      " ": ["00", "00", "00", "00", "00", "00", "00"],
      "^": ["1010101", "1111111", "1111111", "0100010", "1111111"]
    }; // the crown, from above its band
    const LEAD = [
        [70, 72, 76],
        [104, 106, 112],
        [142, 144, 150]
      ],
      LEADL = [
        [88, 90, 96],
        [124, 126, 132],
        [164, 166, 172]
      ];
    const LEADD = [
        [30, 31, 34],
        [38, 39, 43],
        [48, 49, 54]
      ],
      LEADH = [
        [176, 178, 184],
        [190, 192, 198],
        [204, 206, 212]
      ];
    const cut = (text, x0, y0) => {
      const gl = [...text].map(c => CUT[c]),
        h = gl[0].length,
        w = gl.reduce((n, g) => n + g[0].length + 1, -1),
        f = ca < 0 ? -1 : 1;
      const cx = Math.round(x0 / M),
        cy = Math.round(y0 / M),
        cells = [];
      let col = 0;
      for (const g of gl) {
        for (let r = 0; r < h; r++)
          for (let c = 0; c < g[r].length; c++)
            if (g[r][c] === "1") cells.push([cx + f * (col + c - (w >> 1)), cy + f * (r - (h >> 1))]);
        col += g[0].length + 1;
      }
      for (const [u, v] of cells) box((u + 0.5) * M, (v + f + 0.5) * M, M * 0.5, M * 0.5, 0, LEADH, false); // the lip the light catches
      for (const [u, v] of cells) box((u + 0.5) * M, (v + 0.5) * M, M * 0.5, M * 0.5, 0, LEADD, false);
    };
    const lidTop = (x, y) => {
      box(x, y, 0.98, 0.4, 0.03, LEAD);
      box(x, y, 0.9, 0.32, 0.02, LEADL, false);
      box(x, y, 0.86, 0.28, 0, LEADD, false);
      box(x, y, 0.86 - M, 0.28 - M, 0, LEADL, false); // the engraved border
      for (const u of [-0.94, -0.47, 0, 0.47, 0.94])
        for (const e of [-1, 1]) oval(x + u, y + e * 0.36, 0.022, 0.022, GRAYD, false); // studs
      cut("^", x - 0.7, y);
      cut("THE KING", x + 0.1, y);
      const f = ca < 0 ? -1 : 1;
      for (const e of [-1, 1]) {
        const v = (Math.round(y / M) + e * 6 + 0.5) * M;
        box(x + 0.1, v + f * M, 0.66, M * 0.5, 0, LEADH, false);
        box(x + 0.1, v, 0.66, M * 0.5, 0, LEADD, false);
      } // a rule above and below the name
      cap(x + 0.62, y - 0.26, x + 0.78, y - 0.12, 0.008, BLK, false);
      cap(x + 0.78, y - 0.12, x + 0.84, y - 0.16, 0.006, BLK, false);
    }; // the old crack, kept off the letters
    const ART = {
      gisant: () => {
        box(0, 0, 1.02, 0.44, 0.06, STD);
        box(0, 0, 0.95, 0.37, 0.04, ST);
        box(0.72, 0, 0.14, 0.2, 0.05, STD);
        oval(-0.86, 0, 0.07, 0.12, ST);
        oval(-0.79, 0.07, 0.045, 0.04, ST); // the little dog at his feet
        cap(-0.62, 0, 0.5, 0, 0.17, ST);
        for (const e of [-0.1, -0.04, 0.03, 0.09]) cap(-0.66, e, -0.05, e * 0.6, 0.006, STD, false);
        oval(-0.72, -0.07, 0.05, 0.055, ST);
        oval(-0.72, 0.07, 0.05, 0.055, ST);
        oval(0.16, -0.045, 0.05, 0.04, ST);
        oval(0.16, 0.045, 0.05, 0.04, ST);
        cap(0.2, 0, 0.29, 0, 0.025, ST);
        oval(0.64, 0, 0.105, 0.1, ST);
        oval(0.71, 0, 0.02, 0.018, STD, false);
        for (const e of [-1, 1]) cap(0.66, e * 0.035, 0.66, e * 0.06, 0.006, STD, false);
      },
      angel: () => {
        for (const e of [-1, 1]) {
          cap(-0.05, e * 0.1, -0.42, e * 0.56, 0.085, ST);
          cap(-0.1, e * 0.1, -0.56, e * 0.36, 0.07, ST);
          for (let n = 0; n < 4; n++)
            cap(-0.12 - n * 0.09, e * (0.2 + n * 0.07), -0.2 - n * 0.1, e * (0.24 + n * 0.08), 0.006, STD, false);
        }
        oval(-0.18, 0, 0.19, 0.2, ST);
        oval(0.02, 0, 0.17, 0.17, ST);
        oval(0.13, 0, 0.095, 0.09, ST);
        for (const e of [-1, 1]) cap(0.05, e * 0.1, 0.25, e * 0.02, 0.03, ST);
        oval(0.27, 0, 0.03, 0.03, ST);
      },
      castle: () => {
        box(0, 0, 0.86, 0.66, 0.04, STD);
        box(0, 0, 0.66, 0.48, 0.02, ST);
        box(0, 0, 0.55, 0.37, 0.02, STD);
        box(-0.05, 0, 0.2, 0.16, 0.02, ST);
        box(-0.05, 0, 0.12, 0.08, 0.0, STD, false);
        for (let n = -6; n <= 6; n += 2) {
          box(n * 0.05, -0.43, 0.018, 0.018, 0, ST, false);
          box(n * 0.05, 0.43, 0.018, 0.018, 0, ST, false);
        }
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            oval(a * 0.66, b * 0.48, 0.13, 0.13, ST);
            oval(a * 0.66, b * 0.48, 0.06, 0.06, STD, false);
          }
        box(0.62, 0, 0.05, 0.08, 0.0, BLK, false);
      },
      quarryman: () => {
        cap(-0.24, -0.2, 0.26, 0.17, 0.02, WOOD);
        cap(0.2, 0.1, 0.3, 0.24, 0.026, STD);
        oval(-0.02, 0, 0.17, 0.27, ST);
        for (const e of [-1, 1]) cap(0, e * 0.24, 0.16, e * 0.26, 0.045, ST);
        box(0.28, 0.27, 0.05, 0.05, 0.015, STD);
        oval(0.02, 0, 0.16, 0.16, ST);
        oval(0.02, 0, 0.095, 0.095, STD, false);
        oval(0, 0, 0.09, 0.09, ST, false);
      },
      face: () => {
        oval(0, 0, 0.5, 0.5, ST);
        for (const e of [-1, 1]) {
          cap(0.2, e * 0.08, 0.2, e * 0.3, 0.035, ST);
          oval(0.12, e * 0.17, 0.075, 0.055, BLK, false);
        }
        cap(0.12, 0, -0.08, 0, 0.055, ST);
        oval(-0.07, 0, 0.035, 0.06, STD, false);
        oval(-0.26, 0, 0.06, 0.15, BLK, false);
        for (let n = -2; n <= 2; n++) cap(-0.24, n * 0.05, -0.28, n * 0.05, 0.01, ST, false);
      },
      cairn: () => {
        oval(0.02, 0, 0.085, 0.08, BONE);
        for (const e of [-1, 1]) oval(0.04, e * 0.03, 0.02, 0.018, BLK, false);
      },
      /* the King's Crown's places (crown.js): the ossuary's fire bowl on its pedestal, burning; a carved plaque on the
         wall; and the lead coffin on its stone, its lid cracked and crooked, open once it is lifted, with the crown on
         the skull until somebody takes it */
      // a torch from above, about the length of a forearm: its iron bracket flat on the wall a third of a metre back (x is out from the wall), the flame where the light is, in the open, the stick held out over the floor, burning at the end
      torch: (o, t) => {
        box(-0.32, 0, 0.04, 0.16, 0.008, GRAYD);
        cap(-0.31, 0, -0.18, 0, 0.02, GRAYD);
        cap(-0.26, 0, 0.01, 0, 0.035, WOOD);
        if (o.doused) {
          oval(0.02, 0, 0.05, 0.05, GRAYD);
          return;
        }
        oval(0.02, 0, 0.06, 0.06, AMBER);
        for (let n = 0; n < 7; n++) flame(0.04 + Math.cos(n * 0.9) * 0.04, Math.sin(n * 0.9) * 0.04, t || 0, n);
      },
      firebowl: (o, t) => {
        oval(0, 0, 0.3, 0.3, STD);
        oval(0, 0, 0.24, 0.24, ST);
        oval(0, 0, 0.17, 0.17, BLK, false);
        for (let n = 0; n < 5; n++) flame(Math.cos(n * 1.3) * 0.07, Math.sin(n * 1.3) * 0.07, t || 0, n);
      },
      /* the wall of skulls across the way into the crypt (Ric, 2026-12-04, "Gap in the bone door"): seven skulls across,
         packed in on long bones, one gone from the middle, the dark behind it showing through; set in and opened, the
         skulls lie heaped either side of the way. x is out from the wall, back down the way. */
      /* Opening (`k`, view2d.js `anim`) the skulls, the set one too, roll out to either side and the long bones behind them
         fall, over two and a half seconds, into the heaps the open way keeps */
      bonedoor: o => {
        const k = o.gone ? (o.k == null ? 1 : o.k) : 0,
          e2 = k * k * (3 - 2 * k);
        if (k < 1) {
          const f = Math.max(0, 1 - e2 * 1.6);
          if (f > 0) {
            box(-0.12 - 0.08 * e2, 0, 0.1, 0.64 * f + 0.02, 0.02, BONE);
            for (let n = -6; n <= 6; n++)
              if (Math.abs(n) * 0.05 < 0.64 * f + 0.02)
                cap(
                  -0.2 - 0.1 * e2,
                  n * 0.05,
                  -0.04 - 0.1 * e2,
                  n * 0.05 + e2 * 0.06 * Math.sin(n * 2.1),
                  0.012,
                  STD,
                  false
                );
          }
        }
        for (let n = -3; n <= 3; n++) {
          if (!n && !o.gone) {
            oval(0.0, 0, 0.075, 0.07, BLK, false);
            continue;
          }
          const side = n ? Math.sign(n) : o.s > 0.5 ? 1 : -1,
            m = Math.abs(n) - 1 + (n ? 0 : 3),
            hx = -0.1 + (m % 3) * 0.09,
            hy = side * (0.5 + (m % 2) * 0.09),
            u = Math.max(0, Math.min(1, e2 * 1.25 - (3 - Math.abs(n)) * 0.08));
          const x = mix(0, hx, u) + Math.sin(u * Math.PI) * 0.06,
            y = mix(n * 0.175, hy, u),
            r = Math.sin(u * 9 + n) * u * 0.4;
          oval(x, y, 0.075, 0.07, BONE);
          for (const e of [-1, 1])
            oval(x + 0.03 * Math.cos(r), y + e * 0.025 + 0.03 * Math.sin(r), 0.016, 0.014, BLK, false);
        }
        if (k > 0.55)
          for (const e of [-1, 1])
            for (let n = 3; n < 5; n++)
              oval(
                -0.1 + (n % 3) * 0.09,
                e * (0.5 + (n % 2) * 0.09),
                0.065 * Math.min(1, (k - 0.55) * 3),
                0.06 * Math.min(1, (k - 0.55) * 3),
                BONE
              );
      },
      plaque: () => {
        box(-0.03, 0, 0.05, 0.42, 0.01, STD);
        box(-0.01, 0, 0.035, 0.38, 0.01, ST);
        for (let n = -3; n <= 3; n++) box(0.0, n * 0.1, 0.012, 0.035, 0, STD, false);
      },
      coffin: o => {
        box(0, 0, 1.12, 0.52, 0.04, STD);
        box(0, 0, 1.06, 0.46, 0.03, ST, false);
        for (const u of [-1.06, 1.06]) box(u, 0, 0.04, 0.46, 0.01, STD, false); // a dressed stone bed
        if (!o.lid) {
          lidTop(0.03, 0.02);
          return;
        }
        // pushed (`kl`, view2d.js `anim`), the lid scrapes across and tips off the far side
        const kl = o.kl == null ? 1 : o.kl,
          sl = kl * kl * (3 - 2 * kl);
        box(0, 0, 0.98, 0.4, 0.02, LEAD);
        box(0, 0, 0.9, 0.32, 0.01, BLK, false);
        // the King, in his rags; gone once he has got up (`king`)
        /* the King: the same skeleton that lies about the catacombs (`skeleton`, `skel`), on what is left of his robe, with
           the crown's own drawing on his head (Ric, 2026-12-04: "the skeliton didnt match the rest of the game", "we have
           made skelitons already. why not use those? add the crown?"); once he has got up (`king`) only the rags are left */
        const RAGS = [
          [34, 22, 26],
          [52, 34, 38],
          [72, 50, 52]
        ];
        cap(-0.38, 0, 0.62, 0, 0.15, RAGS);
        for (const [u, v] of [
          [0.1, 0.2],
          [0.45, -0.19],
          [-0.2, -0.2]
        ])
          oval(u, v, 0.07, 0.04, RAGS, false);
        if (!o.king) {
          const was = a;
          turn(a + Math.PI);
          ART.skeleton({ s: 0.5 });
          turn(was);
        } // the skeleton the catacombs already lie in (MORE.skeleton), his head at the head end
        else {
          cap(-0.3, 0.1, 0.2, 0.14, 0.03, RAGS);
          oval(0.3, -0.1, 0.05, 0.04, RAGS);
        }
        if (!o.taken || o.held) lit(() => crownAt(-0.85, 0, 10));
        /* on his head */ if (sl < 0.45) lidTop(0.03, mix(0.02, 0.58, sl));
        else if (sl < 1) {
          rbox(
            mix(0.04, 0.05, sl),
            mix(0.03, 0.58, sl),
            0.98,
            mix(0.4, 0.2, sl),
            mix(0.03, 0.02, sl),
            mix(0.05, 0.1, sl),
            LEAD
          );
          cap(-0.3, -0.36 + 0.55 * sl, 0.1, 0.4 + 0.18 * sl, 0.008, BLK, false);
        } else rbox(0.05, 0.58, 0.98, 0.2, 0.02, 0.1, LEAD);
      },
      table: () => {
        for (const e of [-1, 1])
          for (let n = 0; n < 5; n++) chair(-1 + n * 0.5, e * 0.64, e > 0 ? -Math.PI / 2 : Math.PI / 2);
        rbox(1.6, 0.1, 0.17, 0.17, 0.02, 2.6, WOOD);
        rbox(1.48, 0.18, 0.03, 0.17, 0.01, 2.6, WOODL);
        box(0, 0, 1.32, 0.4, 0.03, WOODL);
        for (let n = -5; n <= 5; n++) cap(-1.25, n * 0.07, 1.25, n * 0.07, 0.004, WOOD, false);
        box(0, 0, 1.22, 0.12, 0, CLOTH, false);
        for (const e of [-1, 1])
          for (let n = 0; n < 5; n++) {
            oval(-1 + n * 0.5, e * 0.26, 0.08, 0.08, PORC);
            oval(-1 + n * 0.5, e * 0.26, 0.045, 0.045, PORC, false);
            oval(-0.9 + n * 0.5, e * 0.16, 0.022, 0.022, GLASS);
          }
        for (const e of [-1, 1]) oval(e * 0.55, 0, 0.04, 0.04, BRASS);
      },
      piano: () => {
        box(-0.92, 0, 0.1, 0.26, 0.02, BLK);
        box(-0.05, 0, 0.66, 0.36, 0.12, BLK);
        oval(0.42, 0.12, 0.3, 0.24, BLK);
        cap(-0.4, -0.2, 0.45, -0.05, 0.01, CHROME, false);
        box(-0.66, 0, 0.07, 0.34, 0, IVORY);
        for (let n = 0; n < 24; n++) {
          const y = -0.33 + n * 0.0285;
          if ([1, 3, 6, 8, 10].includes(n % 12)) box(-0.69, y, 0.04, 0.009, 0, BLK, false);
        }
      },
      door: () => {
        box(0, -0.54, 0.08, 0.05, 0.01, WOOD);
        box(0, 0.54, 0.08, 0.05, 0.01, WOOD);
        box(0, 0, 0.07, 0.56, 0.01, WOOD);
        cap(0.02, -0.47, 0.78, -0.1, 0.03, WOODL);
        oval(0.62, -0.13, 0.02, 0.02, BRASS, false);
      },
      bath: o => {
        for (const a of [-1, 1]) for (const b of [-1, 1]) oval(a * 0.7, b * 0.32, 0.04, 0.04, BRASS);
        box(0, 0, 0.82, 0.38, 0.2, PORC);
        box(-0.03, 0, 0.72, 0.29, 0.16, WATER);
        for (let n = 0; n < 9; n++)
          box(-0.5 + hh(o.s * 99, n), -0.2 + hh(n, o.s * 77) * 0.4, 0.02, 0.005, 0, RIPPLE, false);
        for (const e of [-1, 1]) oval(0.74, e * 0.07, 0.03, 0.03, CHROME);
        oval(-0.2, 0.08, 0.05, 0.04, YEL);
        oval(-0.16, 0.08, 0.022, 0.018, YEL, false);
      },
      tv: (o, t) => {
        box(-0.05, 0, 0.3, 0.34, 0.02, WOOD);
        for (const e of [-0.2, 0, 0.2]) cap(-0.33, e, 0.23, e, 0.006, WOODL, false);
        box(0, 0, 0.22, 0.26, 0.04, BLK);
        box(0.04, 0, 0.15, 0.2, 0.03, GRAYD, false);
        lit(() => {
          for (let j = -6; j <= 6; j++) {
            const v = hh(Math.floor(t * 14), j) * 0.8 + 0.2;
            box(
              0.2,
              j * 0.028,
              0.014,
              0.014,
              0,
              [
                [60 * v, 80 * v, 100 * v],
                [120 * v, 150 * v, 180 * v],
                [190 * v, 214 * v, 240 * v]
              ],
              false
            );
          }
        });
      },
      /* a lamp knocked over and left on (Ric, 2026-12-03: "the lamp needs to look more like a lamp"): seen from
         above a lamp standing up is only a round shade, so it lies on its side, the iron foot, the brass neck, the pleated
         cloth shade, and the bulb lit in its open end, its cord running off from the foot */
      lamp: o => {
        cord(-0.52, 0, Math.PI, 18, o.s * 1000);
        oval(-0.52, 0, 0.13, 0.13, GRAYD);
        oval(-0.52, 0, 0.08, 0.08, [
          [70, 70, 74],
          [104, 104, 110],
          [140, 140, 148]
        ]);
        cap(-0.52, 0, -0.24, 0, 0.03, BRASS);
        oval(-0.27, 0, 0.045, 0.045, BRASS);
        const SHADE = [
            [132, 104, 68],
            [190, 158, 108],
            [228, 204, 156]
          ],
          PLEAT = [
            [104, 80, 50],
            [140, 112, 74],
            [168, 138, 94]
          ],
          hw = x => 0.1 + 0.13 * Math.min(1, Math.max(0, (x + 0.26) / 0.48));
        fill((x, y) => Math.max(Math.abs(y) - hw(x), -0.26 - x, x - 0.22), -0.02, 0, 0.34, SHADE);
        for (let n = -4; n <= 4; n++) cap(-0.24, (n / 4.6) * hw(-0.24), 0.2, (n / 4.6) * hw(0.2), 0.005, PLEAT, false);
        cap(0.22, -hw(0.22), 0.22, hw(0.22), 0.016, BRASS, false);
        oval(0.225, 0, 0.03, hw(0.22) - 0.02, BLK, false);
        lit(() => {
          oval(
            0.21,
            0,
            0.028,
            hw(0.22) - 0.04,
            [
              [210, 160, 90],
              [246, 210, 146],
              [255, 236, 196]
            ],
            false
          );
          oval(
            0.16,
            0,
            0.05,
            0.05,
            [
              [255, 228, 170],
              [255, 244, 214],
              [255, 254, 240]
            ],
            false
          );
        });
      },
      mannequin: () => {
        cap(-0.2, 0, 0.2, 0, 0.012, WOOD, false);
        cap(0, -0.2, 0, 0.2, 0.012, WOOD, false);
        oval(0, 0, 0.21, 0.21, RED);
        oval(0, 0, 0.12, 0.17, CLOTH);
        oval(0, 0, 0.04, 0.04, WOOD);
      },
      clock: (o, t) => {
        box(0, 0, 0.22, 0.3, 0.03, WOOD);
        box(0, -0.13, 0.09, 0.1, 0.01, [
          [30, 40, 40],
          [50, 62, 62],
          [80, 94, 94]
        ]);
        oval(0, -0.13, 0.035, 0.035, BRASS);
        oval(0, 0.14, 0.13, 0.13, BRASS);
        oval(0, 0.14, 0.11, 0.11, PORC);
        // it goes, and it goes the wrong way
        const m = (-t / 60) * 2 * Math.PI,
          hr = m / 12;
        cap(0, 0.14, Math.cos(m) * 0.09, 0.14 + Math.sin(m) * 0.09, 0.006, BLK, false);
        cap(0, 0.14, Math.cos(hr) * 0.06, 0.14 + Math.sin(hr) * 0.06, 0.009, BLK, false);
      },
      chairs: () => {
        for (let n = 0; n < 12; n++) {
          const a = (n / 12) * 6.2832,
            r = 1.42;
          chair(Math.cos(a) * r, Math.sin(a) * r, a + Math.PI);
        }
      },
      candles: (o, t) => {
        const n = 3 + Math.floor(o.s * 5);
        for (let i = 0; i < n; i++) {
          const a = i * 2.4 + o.s * 9,
            r = 0.05 + 0.17 * Math.sqrt(i / n),
            x = Math.cos(a) * r,
            y = Math.sin(a) * r,
            h = 0.018 + 0.012 * hh(i, o.s * 50);
          oval(x, y, h + 0.02, h + 0.02, WAX, false);
          oval(x, y, h, h, WAX);
          flame(x, y, t, i + o.s);
        }
      },
      bottles: o => {
        const n = 5 + Math.floor(o.s * 5);
        for (let i = 0; i < n; i++) {
          const a = hh(i, o.s * 300) * 6.28,
            r = 0.05 + 0.26 * hh(o.s * 200, i),
            x = Math.cos(a) * r,
            y = Math.sin(a) * r,
            g = i % 3 ? GLASS : AMBER;
          if (hh(i, 7) < 0.5) {
            oval(x, y, 0.035, 0.035, g);
            oval(
              x,
              y,
              0.012,
              0.012,
              [
                [120, 160, 120],
                [150, 190, 150],
                [190, 220, 190]
              ],
              false
            );
          } else {
            const b = hh(i, 8) * 6.28;
            cap(x, y, x + Math.cos(b) * 0.2, y + Math.sin(b) * 0.2, 0.034, g);
            cap(x + Math.cos(b) * 0.2, y + Math.sin(b) * 0.2, x + Math.cos(b) * 0.28, y + Math.sin(b) * 0.28, 0.013, g);
          }
        }
      },
      bike: () => {
        for (const e of [-1, 1]) {
          ring(e * 0.5, 0, 0.3, 0.022, BLK);
          ring(e * 0.5, 0, 0.27, 0.006, CHROME);
        }
        cap(-0.5, 0, -0.08, -0.02, 0.016, RED);
        cap(-0.08, -0.02, 0.4, -0.05, 0.016, RED);
        cap(-0.5, 0, -0.18, -0.08, 0.014, RED);
        cap(-0.18, -0.08, 0.4, -0.05, 0.014, RED);
        cap(0.4, -0.05, 0.5, 0, 0.012, CHROME);
        cap(0.38, -0.28, 0.42, 0.18, 0.014, CHROME);
        oval(-0.2, -0.09, 0.07, 0.04, LEATH);
        oval(-0.08, -0.02, 0.04, 0.04, CHROME);
      },
      phone: o => {
        cord(-0.05, 0.06, 1.6, 14, o.s * 999);
        box(0, 0, 0.11, 0.09, 0.03, BLK);
        cap(-0.03, -0.11, -0.03, 0.11, 0.034, BLK);
        oval(0.05, 0, 0.05, 0.05, PORC);
        for (let n = 0; n < 8; n++) {
          const a = n * 0.7 - 1.5;
          oval(0.05 + Math.cos(a) * 0.034, Math.sin(a) * 0.034, 0.007, 0.007, BLK, false);
        }
      },
      chair: () => chair(0, 0, 0),
      steps: () => {
        box(0, 0, 0.86, 0.52, 0.02, STD);
        for (let n = 0; n < 8; n++) {
          const k = 1 - n / 8.5;
          box(
            -0.72 + n * 0.2,
            0,
            0.1,
            0.44,
            0,
            ST.map(c => c.map(v => v * k * k)),
            false
          );
        }
        box(0.86, 0, 0.06, 0.44, 0, BLK, false);
      },
      // a pack like his, open, and a flashlight on the floor, still on
      end: () => {
        box(-0.5, 0.35, 0.2, 0.16, 0.05, C.pack);
        box(-0.53, 0.35, 0.1, 0.1, 0.03, C.flap);
        rbox(-0.2, 0.62, 0.1, 0.07, 0.01, 0.5, RED);
        rbox(-0.75, 0.05, 0.14, 0.1, 0, 0.3, PAPER);
        cap(-0.08, 0, 0.1, 0, 0.034, C.torch);
        lit(() => cap(0.11, -0.022, 0.11, 0.022, 0.03, FLAME, false));
      }
    };
    /* What people leave, what the quarrymen left, and the dead. Every one is a little different (s). */
    const MORE = (() => {
      const pickR = (sd, list) => list[Math.floor(hh((sd * 977) | 0, 3) * list.length) % list.length];
      const FABRICS = [
        [
          [60, 40, 70],
          [92, 64, 104],
          [128, 96, 140]
        ],
        [
          [38, 62, 40],
          [60, 92, 60],
          [90, 126, 86]
        ],
        [
          [86, 30, 26],
          [128, 50, 40],
          [168, 80, 62]
        ],
        [
          [40, 52, 80],
          [62, 80, 118],
          [96, 116, 156]
        ],
        [
          [96, 80, 40],
          [136, 116, 64],
          [176, 156, 96]
        ],
        [
          [50, 50, 52],
          [78, 78, 80],
          [112, 112, 114]
        ]
      ];
      const COAT = [
        [
          [38, 40, 44],
          [60, 62, 68],
          [88, 90, 96]
        ],
        [
          [60, 44, 30],
          [92, 68, 46],
          [124, 96, 66]
        ],
        [
          [30, 46, 62],
          [48, 70, 92],
          [72, 100, 126]
        ],
        [
          [70, 66, 40],
          [100, 96, 60],
          [134, 128, 86]
        ]
      ];
      const BAGS = [
        [
          [18, 18, 18],
          [32, 32, 34],
          [58, 58, 62]
        ],
        [
          [30, 40, 70],
          [46, 62, 104],
          [70, 90, 140]
        ],
        [
          [70, 60, 20],
          [104, 92, 34],
          [150, 136, 60]
        ]
      ];
      const CANS = [
        [
          [120, 20, 20],
          [176, 40, 36],
          [220, 120, 110]
        ],
        [
          [20, 70, 120],
          [40, 110, 170],
          [140, 190, 220]
        ],
        [
          [140, 140, 140],
          [190, 190, 190],
          [230, 230, 230]
        ],
        [
          [30, 110, 40],
          [50, 160, 70],
          [150, 210, 150]
        ],
        [
          [160, 130, 20],
          [210, 180, 40],
          [240, 220, 120]
        ]
      ];
      const RUST2 = [
          [70, 40, 26],
          [110, 62, 36],
          [150, 90, 52]
        ],
        STEELS = [
          [60, 62, 66],
          [130, 134, 140],
          [200, 204, 210]
        ],
        HELM = [
          [150, 120, 20],
          [200, 170, 40],
          [236, 214, 110]
        ];
      const scatter = (o, n, f) => {
        for (let i = 0; i < n; i++) f(hh(i, (o.s * 500) | 0) * 6.283, Math.sqrt(hh((o.s * 300) | 0, i)), i);
      };
      const skel = (o, sx = 0, sy = 0, a0 = 0) => {
        const c = Math.cos(a0),
          q = Math.sin(a0),
          P = (x, y) => [sx + x * c - y * q, sy + x * q + y * c],
          L = (a, b, x2, y2, r) => {
            const u = P(a, b),
              v = P(x2, y2);
            cap(u[0], u[1], v[0], v[1], r, BONE);
          };
        const sk = P(0.68, (o.s - 0.5) * 0.1);
        oval(sk[0], sk[1], 0.1, 0.085, BONE);
        const e1 = P(0.7, -0.03),
          e2 = P(0.7, 0.03);
        oval(e1[0], e1[1], 0.02, 0.017, BLK, false);
        oval(e2[0], e2[1], 0.02, 0.017, BLK, false);
        L(0.55, 0, 0.02, 0, 0.016);
        for (let r2 = 0; r2 < 5; r2++) {
          L(0.48 - r2 * 0.07, 0, 0.42 - r2 * 0.07, -0.13, 0.011);
          L(0.48 - r2 * 0.07, 0, 0.42 - r2 * 0.07, 0.13, 0.011);
        }
        L(0.0, -0.1, 0.0, 0.1, 0.03);
        const sw = (o.s - 0.5) * 0.5;
        // `reach`: both arms out past the skull, the fingers' last bones scattered beyond them (the third gravedigger, ground.js)
        if (o.reach) {
          L(0.5, -0.1, 0.78, -0.2, 0.016);
          L(0.78, -0.2, 1.02, -0.16, 0.014);
          L(0.5, 0.1, 0.8, 0.17, 0.016);
          L(0.8, 0.17, 1.06, 0.22, 0.014);
          for (const [x, y] of [
            [1.1, -0.18],
            [1.13, -0.13],
            [1.14, 0.2],
            [1.12, 0.26]
          ]) {
            const u = P(x, y);
            oval(u[0], u[1], 0.012, 0.012, BONE, false);
          }
        } else {
          L(0.5, -0.1, 0.26, -0.3 - sw, 0.016);
          L(0.26, -0.3 - sw, 0.05, -0.36, 0.014);
          L(0.5, 0.1, 0.3, 0.32, 0.016);
          L(0.3, 0.32, 0.1, 0.28 + sw * 0.5, 0.014);
        }
        L(0, -0.08, -0.42, -0.14, 0.02);
        L(-0.42, -0.14, -0.82, -0.1 - sw * 0.3, 0.017);
        L(0, 0.08, -0.42, 0.16 + sw * 0.4, 0.02);
        L(-0.42, 0.16 + sw * 0.4, -0.8, 0.22, 0.017);
        if (o.s > 0.7) {
          const r = P(-0.95, -0.4);
          oval(r[0], r[1], 0.03, 0.03, BONE, false);
        }
      };
      return {
        mattress: o => {
          const F = pickR(o.s, FABRICS);
          box(
            0,
            0,
            0.98,
            0.45,
            0.06,
            [[F[0][0] * 0.9, F[0][1] * 0.9, F[0][2] * 0.9], F[1], F[2]].map(c => c.map(v => v * 0.85 + 20))
          );
          for (let n = -6; n <= 6; n++)
            for (let m2 = -2; m2 <= 2; m2++) oval(n * 0.14, m2 * 0.16, 0.008, 0.008, F, false);
          if (o.s > 0.4) box(0.7, (o.s - 0.5) * 0.2, 0.16, 0.22, 0.06, CLOTH);
          if (o.s > 0.6) cap(-0.7, 0.3, 0.1, -0.2, 0.14, pickR(o.s * 7, FABRICS));
        },
        sleepingbag: o => {
          const F = pickR(o.s * 3, FABRICS);
          cap(-0.85, 0, 0.7, 0, 0.26, F);
          cap(0.62, 0, 0.76, 0, 0.2, F);
          for (let n = 0; n < 7; n++) cap(-0.75 + n * 0.22, -0.24, -0.75 + n * 0.22, 0.24, 0.006, BLK, false);
          cap(-0.8, -0.22, 0.7, -0.22, 0.008, STEELS, false);
        },
        camp: (o, t) => {
          ART.mattress({ s: o.s });
          for (let i = 0; i < 4; i++) {
            const x = 0.9 + i * 0.09,
              y = -0.7 + (i % 2) * 0.08;
            oval(x, y, 0.022, 0.022, WAX);
            flame(x, y, t, i + o.s);
          }
          scatter(o, 6, (a, r, i) => {
            const x = -0.4 + Math.cos(a) * 0.5,
              y = 0.7 + Math.sin(a) * 0.25;
            oval(x, y, 0.035, 0.035, pickR(o.s + i, CANS));
          });
          oval(-0.9, -0.65, 0.1, 0.1, STEELS);
          oval(-0.9, -0.65, 0.06, 0.06, BLK, false);
          box(0.5, 0.78, 0.14, 0.1, 0.02, PAPER);
        },
        trash: o => {
          scatter(o, 3 + Math.floor(o.s * 4), (a, r, i) => {
            const x = Math.cos(a) * r * 0.45,
              y = Math.sin(a) * r * 0.45,
              B = pickR(o.s * 9 + i, BAGS);
            oval(x, y, 0.2 + 0.06 * hh(i, 9), 0.17, B);
            cap(x + 0.15, y - 0.02, x + 0.22, y - 0.06, 0.03, B);
          });
          scatter(o, 6, (a, r, i) =>
            oval(Math.cos(a) * (0.5 + r * 0.2), Math.sin(a) * (0.5 + r * 0.2), 0.03, 0.03, pickR(i + o.s, CANS))
          );
        },
        cans: o =>
          scatter(o, 3 + Math.floor(o.s * 6), (a, r, i) => {
            const x = Math.cos(a) * r * 0.32,
              y = Math.sin(a) * r * 0.32,
              C2 = pickR(o.s * 5 + i, CANS);
            if (i % 3) oval(x, y, 0.033, 0.033, C2);
            else cap(x, y, x + Math.cos(a * 3) * 0.1, y + Math.sin(a * 3) * 0.1, 0.032, C2);
          }),
        paper: o =>
          scatter(o, 2 + Math.floor(o.s * 4), (a, r, i) =>
            rbox(
              Math.cos(a) * r * 0.3,
              Math.sin(a) * r * 0.3,
              0.08 + 0.04 * hh(i, 3),
              0.06,
              0.0,
              a * 2,
              i % 2
                ? PAPER
                : [
                    [150, 120, 90],
                    [190, 160, 120],
                    [214, 190, 150]
                  ],
              false
            )
          ),
        rags: o =>
          scatter(o, 3, (a, r, i) =>
            oval(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, 0.1, 0.07, pickR(o.s * 11 + i, FABRICS), false)
          ),
        rubble: o =>
          scatter(o, 5 + Math.floor(o.s * 8), (a, r, i) => {
            const z = 0.03 + 0.07 * hh(i, (o.s * 99) | 0);
            rbox(Math.cos(a) * r * 0.45, Math.sin(a) * r * 0.45, z, z * 0.8, z * 0.3, a, ST);
          }),
        // long bones a hand thick with their knuckle ends, and a skull among every few: pale enough to read as bone, not gravel
        // the third gravedigger lies whole, face down, reaching toward the way out, with marks scraped in the floor past
        // his hands (docs/HORROR.md: he was not resting when it happened)
        bones: o =>
          o.whole
            ? (() => {
                skel({ ...o, reach: true });
                for (let i = 0; i < 4; i++)
                  cap(1.18 + i * 0.05, -0.22 + i * 0.14, 1.42 + i * 0.03, -0.26 + i * 0.15, 0.008, STD, false);
              })()
            : scatter(o, 5 + Math.floor(o.s * 6), (a, r, i) => {
                const x = Math.cos(a) * r * 0.6,
                  y = Math.sin(a) * r * 0.6,
                  b2 = hh(i, 5) * 6.28,
                  l2 = 0.26 + 0.2 * hh(i, 6),
                  x2 = x + Math.cos(b2) * l2,
                  y2 = y + Math.sin(b2) * l2;
                if (i % 4 === 1) {
                  oval(x, y, 0.1, 0.085, BONE);
                  oval(x + 0.035, y - 0.03, 0.022, 0.018, BLK, false);
                  oval(x + 0.035, y + 0.03, 0.022, 0.018, BLK, false);
                  return;
                }
                cap(x, y, x2, y2, 0.03, BONE);
                oval(x, y, 0.035, 0.035, BONE);
                oval(x2, y2, 0.035, 0.035, BONE);
              }),
        skull: () => {
          oval(0, 0, 0.1, 0.085, BONE);
          oval(0.03, -0.03, 0.02, 0.017, BLK, false);
          oval(0.03, 0.03, 0.02, 0.017, BLK, false);
          oval(0.08, 0, 0.01, 0.014, BLK, false);
        },
        spray: o => {
          cap(-0.08, 0, 0.08, 0, 0.035, pickR(o.s * 13, CANS));
          oval(0.1, 0, 0.022, 0.022, STEELS);
        },
        stub: o =>
          scatter(o, 1 + Math.floor(o.s * 3), (a, r, i) => {
            const x = Math.cos(a) * r * 0.1,
              y = Math.sin(a) * r * 0.1;
            oval(x, y, 0.035, 0.035, WAX, false);
            oval(x, y, 0.016, 0.016, WAX);
            oval(x, y, 0.004, 0.004, BLK, false);
          }),
        barrel: () => {
          oval(0, 0, 0.3, 0.3, RUST2);
          oval(
            0,
            0,
            0.26,
            0.26,
            [
              [60, 34, 22],
              [96, 56, 34],
              [132, 84, 50]
            ],
            false
          );
          for (const r2 of [0.2, 0.1]) ring(0, 0, r2, 0.006, RUST2);
          oval(0.12, 0.1, 0.03, 0.03, BLK, false);
        },
        bucket: () => {
          oval(0, 0, 0.14, 0.14, STEELS);
          oval(
            0,
            0,
            0.11,
            0.11,
            [
              [30, 30, 32],
              [50, 50, 54],
              [80, 80, 86]
            ],
            false
          );
          cap(-0.14, 0, 0.02, -0.18, 0.008, STEELS, false);
        },
        rope: o => {
          for (let r2 = 0.06; r2 < 0.3; r2 += 0.05)
            ring(0, 0, r2, 0.012, [
              [90, 74, 40],
              [130, 110, 66],
              [170, 150, 100]
            ]);
          cap(0.28, 0, 0.5, 0.2 * (o.s - 0.5), 0.013, [
            [90, 74, 40],
            [130, 110, 66],
            [170, 150, 100]
          ]);
        },
        helmet: o => {
          oval(
            0,
            0,
            0.14,
            0.12,
            o.s > 0.5
              ? HELM
              : [
                  [40, 56, 34],
                  [62, 82, 52],
                  [92, 112, 76]
                ]
          );
          oval(
            0.0,
            0,
            0.1,
            0.085,
            o.s > 0.5
              ? HELM
              : [
                  [40, 56, 34],
                  [62, 82, 52],
                  [92, 112, 76]
                ],
            false
          );
          if (o.s > 0.5)
            oval(
              0.1,
              0,
              0.03,
              0.03,
              [
                [200, 200, 160],
                [236, 236, 200],
                [255, 255, 230]
              ],
              false
            );
        },
        ladder: () => {
          for (const e of [-1, 1]) cap(-1.3, e * 0.2, 1.3, e * 0.2, 0.025, WOOD);
          for (let n = -5; n <= 5; n++) cap(n * 0.24, -0.2, n * 0.24, 0.2, 0.016, WOODL);
        },
        stove: () => {
          oval(0, 0, 0.14, 0.14, STEELS);
          for (let n = 0; n < 6; n++) {
            const a = (n / 6) * 6.283;
            cap(Math.cos(a) * 0.06, Math.sin(a) * 0.06, Math.cos(a) * 0.12, Math.sin(a) * 0.12, 0.01, BLK, false);
          }
          oval(0.18, 0.1, 0.07, 0.07, STEELS);
        },
        cart: o => {
          for (const e of [-1, 1]) cap(-1.4, e * 0.32, 1.4, e * 0.32, 0.018, RUST2);
          for (let n = -6; n <= 6; n++) box(n * 0.22, 0, 0.03, 0.38, 0, WOOD, false);
          box(0, 0, 0.62, 0.38, 0.04, RUST2);
          box(
            0,
            0,
            0.55,
            0.31,
            0.03,
            [
              [40, 24, 16],
              [60, 38, 24],
              [84, 56, 36]
            ],
            false
          );
          scatter(o, 6, (a, r) => rbox(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.2, 0.06, 0.05, 0.02, a, ST));
        },
        bench: () => {
          box(0, 0, 0.95, 0.22, 0.03, ST);
          box(
            0,
            0,
            0.9,
            0.17,
            0.02,
            [
              [120, 106, 84],
              [160, 146, 120],
              [196, 182, 154]
            ],
            false
          );
          for (const e of [-0.6, 0, 0.6]) cap(e, -0.15, e, 0.15, 0.006, STD, false);
        },
        crate: o => {
          box(0, 0, 0.32, 0.32, 0.02, WOOD);
          if (o.open) {
            box(
              0,
              0,
              0.27,
              0.27,
              0,
              [
                [24, 16, 10],
                [36, 24, 16],
                [50, 34, 22]
              ],
              false
            );
            rbox(0.5, 0.1, 0.3, 0.3, 0.02, 0.4, WOODL);
            scatter(o, 4, (a, r) => oval(Math.cos(a) * r * 0.2, Math.sin(a) * r * 0.2, 0.04, 0.03, PAPER, false));
          } else {
            for (let n = -2; n <= 2; n++) cap(-0.3, n * 0.12, 0.3, n * 0.12, 0.007, WOOD, false);
            cap(-0.3, -0.3, 0.3, 0.3, 0.02, WOODL);
            cap(-0.3, 0.3, 0.3, -0.3, 0.02, WOODL);
          }
        },
        chest: o => {
          box(0, 0, 0.45, 0.28, 0.05, WOOD);
          for (const e of [-0.3, 0.3]) box(e, 0, 0.03, 0.28, 0, IRON, false);
          if (o.open) {
            box(
              0,
              0,
              0.4,
              0.22,
              0.03,
              [
                [24, 16, 10],
                [36, 24, 16],
                [50, 34, 22]
              ],
              false
            );
            box(-0.38, 0, 0.1, 0.3, 0.03, WOODL);
            scatter(o, 5, (a, r) => oval(Math.cos(a) * r * 0.3, Math.sin(a) * r * 0.14, 0.05, 0.03, CLOTH, false));
          } else {
            box(0, 0, 0.44, 0.03, 0, IRON, false);
            box(0.44, 0, 0.03, 0.05, 0, BRASS, false);
          }
        },
        bag: o => {
          box(
            0,
            0,
            0.2,
            0.26,
            0.06,
            o.s > 0.5
              ? [
                  [50, 60, 40],
                  [74, 88, 58],
                  [104, 120, 84]
                ]
              : [
                  [80, 40, 30],
                  [118, 62, 44],
                  [154, 90, 66]
                ]
          );
          if (o.open) {
            box(
              0.05,
              0,
              0.14,
              0.2,
              0.04,
              [
                [20, 16, 12],
                [32, 26, 20],
                [48, 40, 30]
              ],
              false
            );
            scatter(o, 3, (a, r) =>
              oval(0.32 + Math.cos(a) * r * 0.14, Math.sin(a) * r * 0.2, 0.05, 0.03, PAPER, false)
            );
          } else
            box(
              -0.05,
              0,
              0.1,
              0.2,
              0.03,
              [
                [50, 30, 20],
                [70, 44, 30],
                [96, 64, 44]
              ],
              false
            );
        },
        skeleton: o => {
          skel(o, 0, 0, 0);
          if (o.open) scatter(o, 3, (a, r) => oval(Math.cos(a) * 0.3, Math.sin(a) * 0.3, 0.03, 0.03, BONE, false));
        },
        // somebody who did not come back up: face down, in a coat like anybody's
        body: o => {
          const F = pickR(o.s * 17, COAT),
            sp = (o.s - 0.5) * 0.6;
          oval(
            -0.1,
            0.05,
            0.62,
            0.42,
            [
              [30, 4, 4],
              [40, 6, 6],
              [50, 8, 8]
            ],
            false
          );
          for (const e of [-1, 1]) {
            cap(-0.1, e * 0.1, -0.72, e * (0.16 + (e > 0 ? sp : 0) * 0.4), 0.06, [
              [31, 34, 41],
              [46, 50, 60],
              [61, 66, 77]
            ]);
            oval(-0.78, e * (0.17 + (e > 0 ? sp : 0) * 0.4), 0.07, 0.045, LEATH);
          }
          cap(0.2, -0.18, 0.5, -0.4 - sp * 0.3, 0.055, F);
          cap(0.2, 0.18, 0.48, 0.36, 0.055, F);
          oval(0.55, -0.44 - sp * 0.3, 0.045, 0.045, [
            [150, 120, 100],
            [180, 150, 128],
            [206, 180, 158]
          ]);
          oval(0.52, 0.4, 0.045, 0.045, [
            [150, 120, 100],
            [180, 150, 128],
            [206, 180, 158]
          ]);
          oval(0, 0, 0.3, 0.2, F);
          oval(-0.1, 0, 0.2, 0.16, F, false);
          oval(
            0.38,
            0,
            0.1,
            0.095,
            pickR(o.s * 23, [
              [
                [30, 22, 18],
                [48, 36, 28],
                [70, 54, 42]
              ],
              [
                [90, 70, 40],
                [130, 104, 64],
                [170, 140, 90]
              ],
              [
                [16, 14, 14],
                [28, 26, 26],
                [46, 42, 42]
              ]
            ])
          );
          if (o.open) {
            cap(-0.05, 0.22, 0.1, 0.34, 0.03, CLOTH);
            oval(0.2, 0.45, 0.05, 0.04, PAPER, false);
          }
        }
      };
    })();
    Object.assign(ART, MORE);
    // what can be gone through has a file of its own (things2d.js), drawn with these
    const tex = (f, cx, cy, r, col, line = true) => {
      const X = ca * cx - sa * cy,
        Y = sa * cx + ca * cy;
      for (
        let j = Math.max(0, Math.floor((Y - r) / M + N / 2) - 2);
        j <= Math.min(N - 1, Math.ceil((Y + r) / M + N / 2) + 2);
        j++
      )
        for (
          let i = Math.max(0, Math.floor((X - r) / M + N / 2) - 2);
          i <= Math.min(N - 1, Math.ceil((X + r) / M + N / 2) + 2);
          i++
        ) {
          const wx = (i + 0.5 - N / 2) * M,
            wy = (j + 0.5 - N / 2) * M,
            x = ca * wx + sa * wy,
            y = -sa * wx + ca * wy,
            d = f(x, y);
          if (d > M * 0.5) continue;
          const c = col(x, y, d);
          if (c) dot((j * N + i) * 4, line && d > -M * 0.4 && d <= M * 0.5 ? OUT : c);
        }
    };
    if (root.CatacombsThings)
      Object.assign(ART, root.CatacombsThings.THINGS({ fill, cap, oval, box, rbox, ring, tex, M }));
    function prop(o, light, t) {
      const f = ART[o.what];
      if (!f) return null;
      px.fill(0);
      dim = light;
      warm = 0.5;
      turn(o.a || 0);
      f(o, t);
      return stamp();
    }
    /* ---- The cast, as docs/mockups/catacombs/characters.html draws them (2026-12-08, Ric: "The mockup is the visual
       source of truth. I do not want simplified interpretations of the characters"). Until then the game drew its own
       shorter versions: the wall dead had four straight ribs and no feet, the Mare no head of its own, and most of the
       rest a coat and a head. Now the mockup's own drawing is here, nearly as it is written there: its shapes (`at`,
       `cap`, `oval`, `box`, `cloth`, `ring`) with its outline and three-tone rules on the same 29 mm grid, its ramps, and
       its figures (`bones`, `mare`, `demon`, `hood`, `opr`...), with the game's pose put in for the mockup's state: the
       phase, the gait (metres walked, so feet keep to the ground) and the times the rules keep. Only two things are
       left out on purpose. Its `light` is the page's: the game lights the cave itself, so here it does nothing, and what
       glows there (flame, lamp) is drawn at full brightness, as `lit` does. And the scenery round each card (walls,
       water, tables) is the game's own. A change to anybody's look goes in the mockup first, then here, the same. ---- */
    const MK = (() => {
      const ramp = (r, g, b) => [
        [r * 0.6, g * 0.6, b * 0.62],
        [r, g, b],
        [Math.min(255, r * 1.32 + 10), Math.min(255, g * 1.32 + 10), Math.min(255, b * 1.3 + 8)]
      ];
      const K = {
        boot: ramp(60, 44, 32),
        skin: ramp(190, 142, 112),
        pale: ramp(150, 138, 126),
        dead: ramp(132, 118, 110),
        bone: ramp(176, 164, 136),
        black: ramp(38, 36, 38),
        pit: ramp(8, 7, 8),
        gold: ramp(190, 150, 64),
        iron: ramp(70, 68, 66),
        wood: ramp(98, 70, 44),
        wax: ramp(214, 200, 160),
        white: ramp(196, 194, 190),
        hair: ramp(52, 38, 30),
        red: ramp(150, 34, 28),
        crim: ramp(128, 24, 36),
        felt: ramp(58, 50, 44),
        leg: ramp(46, 50, 60),
        coat: ramp(70, 108, 112),
        habit: ramp(96, 78, 62),
        grey: ramp(86, 84, 84)
      };
      K.fire = [
        [255, 170, 70],
        [255, 214, 120],
        [255, 246, 210]
      ];
      K.lit = [
        [255, 214, 128],
        [255, 236, 178],
        [255, 250, 224]
      ];
      const GLOW = [K.fire, K.lit];
      const T = (t, p) => (t % p) / p,
        ez = x => {
          x = Math.max(0, Math.min(1, x));
          return x * x * (3 - 2 * x);
        },
        be = (a, b, q) => ez((q - a) / (b - a)),
        mixn = (a, b, k) => a + (b - a) * k;
      /* one shape: a distance f in the figure's own axes, at (ox, oy) turned a. `base` is the way the one drawn faces
         in the game; the mockup's own placings and turns are made inside it. */
      let ox = 0,
        oy = 0,
        ca = 1,
        sa = 0,
        sc = 1,
        base = 0,
        bc = 1,
        bs = 0;
      const snap = a => Math.round(a / (Math.PI / 24)) * (Math.PI / 24);
      const at = (x, y, a = 0, s = 1) => {
        ox = bc * x - bs * y;
        oy = bs * x + bc * y;
        sc = s;
        const A = snap(base + a);
        ca = Math.cos(A);
        sa = Math.sin(A);
      };
      const put = (x, y) => [ox + (ca * x - sa * y) * sc, oy + (sa * x + ca * y) * sc];
      function fill(f, cx, cy, r, rp, line = true) {
        const [X, Y] = put(cx, cy),
          R = r * sc,
          x0 = Math.max(0, Math.floor((X - R) / M + N / 2) - 1),
          x1 = Math.min(N - 1, Math.ceil((X + R) / M + N / 2) + 1),
          y0 = Math.max(0, Math.floor((Y - R) / M + N / 2) - 1),
          y1 = Math.min(N - 1, Math.ceil((Y + R) / M + N / 2) + 1),
          d0 = dim;
        if (GLOW.includes(rp)) dim = 1;
        for (let j = y0; j <= y1; j++)
          for (let i = x0; i <= x1; i++) {
            const qx = (i + 0.5 - N / 2) * M,
              qy = (j + 0.5 - N / 2) * M,
              u = (qx - ox) / sc,
              v = (qy - oy) / sc,
              d = f(ca * u + sa * v, -sa * u + ca * v) * sc;
            if (d > (line ? M * 0.5 : 0)) continue;
            let c;
            if (line && d > -M * 0.5) c = OUT;
            else {
              const s = ((qx - X) * -0.5 + (qy - Y) * -0.86) / R;
              c = rp[R > 0.45 ? 1 : s > 0.3 ? 2 : s > -0.28 ? 1 : 0];
            }
            dot((j * N + i) * 4, c);
          }
        dim = d0;
      }
      const cap = (ax, ay, bx, by, r, rp, l = r * sc > M * 1.25) => {
        r = Math.max(r, (M * 0.55) / sc);
        const dx = bx - ax,
          dy = by - ay,
          L = dx * dx + dy * dy || 1e-9;
        fill(
          (x, y) => {
            const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / L));
            return Math.hypot(x - ax - dx * t, y - ay - dy * t) - r;
          },
          (ax + bx) / 2,
          (ay + by) / 2,
          Math.hypot(dx, dy) / 2 + r,
          rp,
          l
        );
      };
      const oval = (a, b, rx, ry, rp, l = Math.min(rx, ry) * sc > M * 1.25) => {
        rx = Math.max(rx, (M * 0.55) / sc);
        ry = Math.max(ry, (M * 0.55) / sc);
        fill((x, y) => (Math.hypot((x - a) / rx, (y - b) / ry) - 1) * Math.min(rx, ry), a, b, Math.max(rx, ry), rp, l);
      };
      const box = (a, b, hx, hy, r, rp, l = Math.min(hx, hy) * sc > M * 1.25) =>
        fill(
          (x, y) => {
            const u = Math.abs(x - a) - hx + r,
              v = Math.abs(y - b) - hy + r;
            return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
          },
          a,
          b,
          Math.hypot(hx, hy),
          rp,
          l
        );
      /* a ragged or pleated cloth: an oval whose edge goes in and out */
      const cloth = (a, b, rx, ry, n, d, t, rp) => {
        fill(
          (x, y) => {
            const q = Math.atan2((y - b) / ry, (x - a) / rx),
              k = 1 + d * Math.sin(q * n + t) + d * 0.5 * Math.sin(q * (n * 2 + 1) - t * 1.3);
            return (Math.hypot((x - a) / rx, (y - b) / ry) / k - 1) * Math.min(rx, ry);
          },
          a,
          b,
          Math.max(rx, ry) * (1 + d * 1.5),
          rp
        );
      };
      const candle = (x, y, t) => {
        oval(x, y, 0.04, 0.04, K.wax);
        oval(x, y, 0.016 + 0.004 * Math.sin(t * 11 + x * 9), 0.016, K.fire, false);
      };
      /* somebody on two legs. The arm goes with the opposite leg, unless `same`. `ph`, when given, is the game's step
         (from the metres walked) in place of the mockup's clock. */
      function body(o, t) {
        const g = o.go ? Math.sin(o.ph != null ? o.ph : t * (o.pace || 4.4)) : 0,
          st = g * 0.2 * (o.go || 0);
        if (!o.robe)
          for (const e of [-1, 1]) {
            cap(0, e * 0.08, e * st * 0.75, e * 0.085, 0.052, o.leg || K.leg);
            cap(e * st - 0.03, e * 0.085, e * st + 0.07, e * 0.085, 0.044, o.boot || K.boot);
          }
        if (o.under) o.under(g);
        const sg = o.same ? 1 : -1;
        for (const e of [-1, 1]) {
          const q = e < 0 ? o.l : o.r,
            x = q ? q[0] : 0.1 + e * st * sg * 0.75,
            y = q ? q[1] : e * 0.225;
          cap(-0.01, e * 0.195, x - 0.02, y, 0.056, o.sleeve || o.coat);
          oval(x + 0.02, y, 0.042, 0.042, o.glove || o.skin || K.skin);
        }
        oval(0, g * 0.012, o.rx || 0.17, o.ry || 0.245, o.coat);
        if (o.over) o.over(g);
      }
      const face = (x = 0.11, c = K.skin) => oval(x, 0, 0.04, 0.046, c);
      const GORE = [
          [58, 8, 8],
          [92, 14, 12],
          [118, 22, 18]
        ],
        CHAR = [
          [22, 16, 14],
          [36, 28, 24],
          [62, 48, 40]
        ],
        ASH = ramp(66, 50, 46);
      const pool = (x, y, r, c) => {
        const d = [c[0], c[1], c[1]];
        cloth(x, y, r, r * 0.74, 7, 0.13, x * 7 + y * 3, d);
        oval(x - r * 0.2, y - r * 0.18, r * 0.34, r * 0.2, [c[2], c[2], c[2]], false);
        for (let n = 0; n < 6; n++) {
          const a = n * 1.1 + x * 5,
            q = r * (1.15 + (0.35 * ((n * 7) % 3)) / 2);
          oval(
            x + Math.cos(a) * q,
            y + Math.sin(a) * q * 0.8,
            0.02 + 0.012 * (n % 3),
            0.018 + 0.01 * (n % 2),
            d,
            false
          );
        }
      };
      const corpse = (coat, legs = K.leg, head = K.hair) => {
        cap(-0.15, -0.07, -0.4, -0.14, 0.05, legs);
        cap(-0.4, -0.14, -0.62, -0.05, 0.045, legs);
        cap(-0.15, 0.07, -0.44, 0.06, 0.05, legs);
        cap(-0.44, 0.06, -0.66, 0.12, 0.045, legs);
        oval(-0.68, -0.04, 0.06, 0.042, K.boot);
        oval(-0.72, 0.13, 0.06, 0.042, K.boot);
        cap(0.1, -0.17, 0.2, -0.33, 0.044, coat);
        cap(0.2, -0.33, 0.36, -0.36, 0.038, coat);
        oval(0.39, -0.36, 0.035, 0.035, K.dead);
        cap(0.1, 0.17, -0.04, 0.31, 0.044, coat);
        cap(-0.04, 0.31, -0.18, 0.25, 0.038, coat);
        oval(-0.21, 0.24, 0.035, 0.035, K.dead);
        oval(0.0, 0, 0.25, 0.19, coat);
        cap(-0.14, 0, 0.12, 0, 0.012, [coat[0], coat[0], coat[0]], false);
        oval(0.33, 0.02, 0.1, 0.095, head);
      };
      const begin = (light, w, dir) => {
        px.fill(0);
        dim = light;
        warm = w;
        base = snap(dir || 0);
        bc = Math.cos(base);
        bs = Math.sin(base);
        at(0, 0);
      };

      /* 15, the wall dead: a skeleton, u of it out of the wall (1 all of it), standing with the skull forward. The
         collarbone across, three ribs a side off the spine, upper arm and forearm, three fingers, legs and feet once it
         is out, the skull with its brow, eye holes and nose hole, nodding (`tilt`). */
      const WHITE = ramp(232, 230, 222); // the tutorial's own skeleton (page/tutorial.js), whiter so it is easy to see
      const bones = (t, u, o = {}) => {
        const B = o.white ? WHITE : ramp(168, 154, 124),
          g = o.go ? Math.sin(o.ph != null ? o.ph : t * 3.4) : 0;
        for (const e of [-1, 1]) {
          if (u > 0.8) {
            cap(0, e * 0.08, g * e * 0.15, e * 0.09, 0.026, B);
            oval(g * e * 0.15 + 0.05, e * 0.09, 0.06, 0.032, B);
          }
          const x = o.reach ? 0.5 : 0.2 - e * g * 0.1,
            y = o.reach ? e * 0.12 : e * 0.24;
          cap(0.02, e * 0.19, 0.16 * Math.min(1, u * 2), e * 0.29, 0.026, B);
          cap(0.16 * Math.min(1, u * 2), e * 0.29, x * u + 0.06, y, 0.022, B);
          for (const f of [-0.4, 0, 0.4]) cap(x * u + 0.06, y, x * u + 0.15, y + f * 0.07, 0.01, B, false);
        }
        cap(0, -0.2, 0, 0.2, 0.03, B);
        for (let n = 0; n < 3; n++)
          for (const e of [-1, 1]) cap(-0.03 - n * 0.05, 0, -0.05 - n * 0.05, e * (0.15 - n * 0.02), 0.014, B, false);
        cap(-0.18, 0, 0.02, 0, 0.02, B);
        const k = o.tilt ? Math.sin(t * 2.1) * 0.02 : 0;
        oval(0.07, k, 0.115, 0.1, B);
        oval(0.15, k, 0.05, 0.06, B, false);
        for (const e of [-1, 1]) oval(0.13, e * 0.038 + k, 0.02, 0.019, K.pit, false);
        oval(0.185, k, 0.01, 0.012, K.pit, false);
      };
      /* Out of the wall (the mockup's "Coming out", over the rules' second of `out`): it starts .62 m back in the wall,
         where its hole is, and comes out with bits of bone falling round it. Walking it reaches for you (all but about a
         third of them, `s`, as on the card), and a blow is the card's "Hitting": a lunge at the blow, back over half a
         second (`since`, from view2d.js). Knocked down (`down`) it is the card's heap, eleven bones and the skull, which
         pulls together in the last second before it stands up again. */
      function bonewalker(b, light, t) {
        begin(light, 0.6, b.dir);
        const since = b.since == null ? 9 : b.since,
          BONE = b.white ? WHITE : K.bone;
        if (b.phase === "down" || b.phase === "dead") {
          const D = b.down || 4,
            u = b.phase === "dead" ? 0 : be(D - 1, D, b.t || 0); // killed, it never pulls together
          for (let n = 0; n < 11; n++) {
            const a = n * 2.4,
              r = 0.1 + 0.1 * Math.sqrt(n);
            at(Math.cos(a) * r * (1 - u), Math.sin(a) * r * (1 - u), a);
            n % 3 ? cap(-0.1, 0, 0.1, 0, 0.022, BONE) : oval(0, 0, 0.035, 0.05, BONE);
          }
          at(0.2 * (1 - u), 0, 1.2);
          oval(0, 0, 0.115, 0.1, BONE);
          for (const e of [-1, 1]) oval(0.05, e * 0.038, 0.02, 0.019, K.pit, false);
          return stamp();
        }
        if (b.phase === "out") {
          const q = Math.max(0, Math.min(1, b.t || 0)),
            u = ez(q);
          at(-0.62 * (1 - u), 0);
          bones(t, 0.35 + 0.65 * u, { reach: u > 0.3, tilt: 1 });
          if (q < 0.95)
            for (let k = 0; k < 5; k++) {
              at(-0.25 + q * (0.2 + 0.12 * (k % 3)), -0.2 + k * 0.1);
              oval(0, 0, 0.03, 0.025, K.bone, false);
            }
          return stamp();
        }
        const h = since < 0.24 ? 1 : 1 - be(0.24, 0.8, since);
        at(0.12 * h, 0);
        bones(t, 1, {
          go: since >= 1,
          ph: (b.gait || 0) * 5,
          reach: h > 0 || (b.phase !== "back" && !(b.s < 0.33)),
          tilt: 1,
          white: b.white
        });
        return stamp();
      }

      /* 50, the buried man: half of him stone. First a hand out of a hole in the wall, feeling about; then all of him,
         his arms out, one stone and one flesh, one eye. */
      const BPALE = ramp(168, 142, 128),
        STONE = ramp(112, 100, 80);
      function buried(m, light, t) {
        begin(light, 0.6, m.dir);
        if (m.phase === "hand") {
          at(-0.3, 0);
          oval(0, 0, 0.12, 0.3, K.pit, false);
          cap(-0.05, 0, 0.3, 0.06 * Math.sin(t * 3), 0.06, STONE);
          for (const f of [-0.5, -0.15, 0.2, 0.5])
            cap(
              0.3,
              0,
              0.3 + Math.cos(f) * 0.16,
              Math.sin(f) * 0.16 + 0.02 * Math.sin(t * 9 + f * 5),
              0.02,
              BPALE,
              false
            );
          return stamp();
        }
        for (const e of [-1, 1]) {
          cap(0, e * 0.18, 0.2, e * 0.32, 0.06, e > 0 ? STONE : BPALE);
          cap(0.2, e * 0.32, 0.5, e * 0.14, 0.05, e > 0 ? STONE : BPALE);
        }
        oval(0, 0, 0.18, 0.26, STONE);
        cap(-0.1, -0.1, 0.1, -0.18, 0.06, BPALE);
        oval(0.12, 0, 0.13, 0.12, BPALE);
        oval(0.1, 0.05, 0.11, 0.08, STONE, false);
        oval(0.2, -0.04, 0.022, 0.022, K.white, false);
        return stamp();
      }

      /* 52, the wax man: a robe of run wax, drips down his back, two holes for eyes, five candles in his head. Held in a
         light he melts (the card's "Melting in your light"): a pool spreading under him as he sinks, the candles out
         halfway; the rules' twelve seconds of light are the first half of it, `melt` the rest. Right by you (`close`),
         his arms come out. */
      const wax = (o = {}) => {
        cloth(-0.06, 0, 0.24, 0.27, 9, 0.07, 0, ramp(186, 142, 76));
        body(
          {
            robe: 1,
            go: 0,
            coat: ramp(196, 152, 84),
            skin: ramp(206, 166, 100),
            ry: 0.25,
            l: o.l || [0.12, -0.24],
            r: o.r || [0.12, 0.24]
          },
          0
        );
        for (let n = 0; n < 7; n++)
          cap(
            -0.2 - 0.02 * (n % 3),
            (n - 3) * 0.08,
            -0.34 - 0.05 * (n % 2),
            (n - 3) * 0.09,
            0.025,
            ramp(186, 142, 76),
            false
          );
        oval(0.03, 0, 0.14, 0.125, ramp(214, 176, 110));
        for (const e of [-1, 1]) oval(0.11, e * 0.045, 0.028, 0.024, K.pit, false);
        oval(0.16, 0, 0.02, 0.02, ramp(230, 196, 130), false);
        for (let n = 0; n < 5; n++) {
          const a = (n - 2) * 0.5 + Math.PI,
            x = 0.03 + Math.cos(a) * 0.085,
            y = Math.sin(a) * 0.08;
          oval(x, y, 0.026, 0.026, K.wax, false);
          if (!o.out) oval(x, y, 0.014, 0.014, K.fire, false);
        }
      };
      const WAXPOOL = [
        [120, 82, 36],
        [176, 130, 66],
        [220, 180, 112]
      ];
      function waxman(m, light, t) {
        begin(light, 1, m.dir);
        const q = m.phase === "melt" ? 0.5 + 0.5 * Math.min(1, (m.t || 0) / 3) : Math.min(0.5, (m.lit || 0) / 24);
        if (q > 0) pool(0, 0, 0.15 + 0.5 * q, WAXPOOL);
        if (q < 0.85) {
          at(0, 0, 0, 1 - 0.35 * q);
          const near = m.close > 0 && q === 0;
          wax({ out: m.out || q > 0.5, l: near ? [0.34, -0.2] : null, r: near ? [0.34, 0.2] : null });
        }
        return stamp();
      }

      /* 45, the Seven: wet black, seven legs of two bones each, a knuckle between, three toes. A ball, the legs folded
         round it (with the sheen it has always had, so a light finds it on any floor). Unwrapping, each leg in turn out
         to the walls. Coming at you, every foot grips one place on the wall and stays there while the body is hauled past
         it, then is thrown forward (on `gait`, the metres it has come, so the feet keep still against the rock).
         `side` (view2d.js) is how far the walls are, so the feet are on them, not in them; in a squeeze it goes through
         flat, its legs trailing. Stopped, it listens, one foot tapping. Hit, it lets go, the legs where they fell. */
      const INK = [
          [7, 7, 9],
          [13, 13, 16],
          [34, 35, 42]
        ],
        SEVA = [
          [0.5, -0.9],
          [0.62, 0.9],
          [-0.35, -0.9],
          [-0.2, 0.9],
          [0.15, -0.9],
          [0.2, 0.9],
          [-0.6, -0.9]
        ];
      function seven(m, light, t) {
        begin(light, 0.5, m.dir);
        const W = Math.max(0.12, Math.min(0.9, m.side || 0.9)),
          f = W / 0.9,
          sl = m.gait || 0;
        let by = 0;
        const leg = (k, hx, hy, flat) => {
          const a = (k / 7) * 6.283 + 0.3,
            x0 = Math.cos(a) * 0.1,
            y0 = Math.sin(a) * 0.1 + by,
            dx = hx - x0,
            dy = hy - y0,
            L = Math.hypot(dx, dy) || 1,
            b = (k % 2 ? 1 : -1) * (flat || 0.16),
            kx = x0 + dx * 0.5 - (dy / L) * b,
            ky = y0 + dy * 0.5 + (dx / L) * b;
          cap(x0, y0, kx, ky, 0.03, INK, false);
          cap(kx, ky, hx, hy, 0.02, INK, false);
          oval(kx, ky, 0.03, 0.03, INK, false);
          const e = Math.sign(hy) || 1;
          for (const g of [-0.07, 0, 0.07]) cap(hx, hy, hx + g, hy + e * 0.05, 0.012, INK, false);
        };
        if (m.phase === "sleep" || m.phase === "hide") {
          at(0, m.wet ? 0.012 * Math.sin(t * 1.7 + (m.y || 0)) : 0);
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * 6.283 + 0.3;
            cap(
              Math.cos(a) * 0.08,
              Math.sin(a) * 0.08,
              Math.cos(a + 0.9) * 0.15,
              Math.sin(a + 0.9) * 0.15,
              0.026,
              INK,
              false
            );
            cap(
              Math.cos(a + 0.9) * 0.15,
              Math.sin(a + 0.9) * 0.15,
              Math.cos(a + 1.7) * 0.11,
              Math.sin(a + 1.7) * 0.11,
              0.02,
              INK,
              false
            );
          }
          const br = Math.sin(t * 0.9) * 0.004;
          oval(0, 0, 0.12 + br, 0.115 + br, INK);
          oval(
            -0.035,
            -0.04,
            0.035,
            0.026,
            [
              [62, 58, 66],
              [104, 98, 108],
              [156, 150, 160]
            ],
            false
          );
          oval(
            -0.045,
            -0.05,
            0.012,
            0.01,
            [
              [150, 146, 152],
              [200, 196, 204],
              [236, 232, 240]
            ],
            false
          );
          return stamp();
        }
        if (m.phase === "rise") {
          const q = Math.min(1, (m.t || 0) / 2.2);
          for (let n = 0; n < 7; n++) {
            const u = be(0.12 + n * 0.06, 0.2 + n * 0.06, q),
              a = (n / 7) * 6.283 + 1.5;
            leg(
              n,
              mixn(Math.cos(a) * 0.14, SEVA[n][0], u),
              mixn(Math.sin(a) * 0.14, SEVA[n][1] * f, u),
              0.04 + 0.1 * u
            );
          }
          oval(0, 0, 0.12, 0.115, INK);
          return stamp();
        }
        if (m.phase === "relax") {
          for (let k = 0; k < 7; k++) {
            const a = (k / 7) * 6.283 + 0.2,
              w = Math.sin(t * 1.1 + k * 2) * 0.03 * (k % 3 ? 1 : 3);
            leg(k, Math.cos(a + w) * 0.5, Math.sin(a + w) * 0.46, 0.2);
          }
          oval(0, 0, 0.14, 0.13, INK);
          return stamp();
        }
        if (W < 0.3) {
          for (let k = 0; k < 7; k++) {
            const q = (((sl / 1.3 + k / 7) % 1) + 1) % 1;
            leg(k, 0.8 - q * 1.5, (k % 2 ? 1 : -1) * Math.min(0.165, W), 0.03);
          }
          oval(0, 0, 0.3, 0.075, INK);
          return stamp();
        }
        if ((m.v || 0) > 0.3) {
          by = Math.sin(sl * 2.1) * 0.07;
          for (let k = 0; k < 7; k++) {
            const side = k % 2 ? 1 : -1,
              q = (((sl / 2.1 + (k >> 1) / (k % 2 ? 3 : 4) + (k % 2) * 0.12) % 1) + 1) % 1,
              g = 0.72;
            if (q < g) leg(k, 1.15 - (q / g) * 1.512, side * W, 0.12);
            else {
              const u = (q - g) / (1 - g);
              leg(k, -0.35 + u * 1.5, side * (W - 0.42 * f * Math.sin(u * 3.14)), 0.2);
            }
          }
          oval(0.03, by, 0.19, 0.1, INK);
          return stamp();
        }
        const q = T(t, 4);
        for (let n = 0; n < 7; n++) {
          const tap = q > 0.5 && n === Math.floor((q - 0.5) * 14) ? 0.14 : 0;
          leg(n, SEVA[n][0] + 0.05 * Math.sin(t * 0.7 + n), SEVA[n][1] * f * (1 - tap), 0.14);
        }
        oval(0, 0, 0.12 + 0.008 * Math.sin(t * 2), 0.115, INK);
        return stamp();
      }

      /* 13, the man reading: a midnight-blue gown, gray hair, a thin gold band, the book held open. He sways a little
         as he reads; seeing you he turns and shakes his head (`turn`, the rules'); when it comes for him his arms come
         up; dead, he lies across the circle in his blood, the book thrown down beside him. */
      const GOWN = ramp(52, 50, 84),
        GREYH = ramp(120, 114, 106);
      const book = (x, y) => {
        box(x, y, 0.085, 0.13, 0.01, K.wood);
        box(x, y - 0.055, 0.07, 0.05, 0.005, K.wax, false);
        box(x, y + 0.055, 0.07, 0.05, 0.005, K.wax, false);
      };
      function reader(m, light, t) {
        begin(light, 1, m.dir);
        if (m.phase === "dead") {
          pool(0, 0, 0.5, GORE);
          at(-0.1, 0, Math.PI * 0.95);
          corpse(GOWN, GOWN, GREYH);
          at(0.45, 0.45, 0.8);
          book(0, 0);
          return stamp();
        }
        const sh = m.phase === "looks" ? (m.turn || 0) * 0.44 : 0,
          a = m.phase === "reading" ? Math.sin(t * 0.4) * 0.2 : sh * 0.3,
          up = m.phase === "mare";
        at(0, 0, a);
        cloth(-0.05, 0, 0.22, 0.27, 8, 0.04, t, GOWN);
        body(
          { robe: 1, coat: GOWN, ry: 0.25, l: up ? [0.3, -0.25] : [0.26, -0.08], r: up ? [0.3, 0.25] : [0.26, 0.1] },
          t
        );
        if (!up) book(0.3, 0);
        at(0, 0, a + sh * 0.7);
        face(0.1);
        oval(0, 0, 0.115, 0.11, GREYH);
        cap(-0.03, -0.09, -0.03, 0.09, 0.018, K.gold, false);
        return stamp();
      }

      /* 47, the Mare: a long bare skull like a horse's on a neck, the eye holes and nostrils, two bone points back from
         it; pale arms with three long fingers, a body of black hair and dark. Mostly only a piece of it is seen, at the
         edge of the light (Ric, 2026-12-02: "he needs more animations for hiding on the edges of light"): each comes out,
         holds and pulls back the way it came (`side`, outward from the beam), each its own way, and each of them now a
         piece of the mockup's own Mare: the fingers, its head, its hair, one arm. */
      const MP = ramp(158, 150, 132),
        MD = [
          [12, 12, 15],
          [22, 22, 27],
          [38, 38, 46]
        ],
        MLINE = ramp(96, 88, 76);
      const mhead = (x, y, t) => {
        const h = 0.04 * Math.sin(t * 0.8);
        at(x, y);
        cap(0.06, 0, 0.18, h, 0.1, MP);
        cap(0.2, h, 0.52, h * 1.6, 0.065, MP);
        oval(0.16, h * 0.8, 0.125, 0.12, MP, false);
        for (const e of [-1, 1]) {
          oval(0.2, e * 0.085 + h, 0.045, 0.034, K.pit, false);
          oval(0.54, e * 0.028 + h * 1.6, 0.022, 0.014, K.pit, false);
          cap(0.06, e * 0.07, -0.06, e * 0.13, 0.03, MP);
        }
        cap(0.3, h * 1.2, 0.46, h * 1.5, 0.01, MLINE, false);
      };
      // three fingers .17 long, the last half of each bent by `curl` (toward `s`, the side it hides to)
      const mhand = (x, y, curl, s) => {
        at(x, y);
        for (const f of [-0.35, 0, 0.35]) {
          const vx = Math.cos(f) * 0.085,
            vy = Math.sin(f) * 0.05,
            c = curl * s * 1.3,
            cc = Math.cos(c),
            cs = Math.sin(c);
          cap(0, 0, vx, vy, 0.013, MP, false);
          cap(vx, vy, vx + vx * cc - vy * cs, vy + vx * cs + vy * cc, 0.013, MP, false);
        }
      };
      const mareFig = (t, o = {}) => {
        cloth(-0.28, 0, 0.46, 0.25, 9, 0.12, t * (o.go ? 5 : 1), MD);
        for (const e of [-1, 1]) {
          const a = o.reach ? 0.8 : 0.5 + (o.go ? Math.sin(t * 8) * e * 0.16 : 0),
            y = e * (o.reach ? 0.17 : 0.3);
          cap(0.02, e * 0.2, 0.3, e * 0.46, 0.045, MD);
          cap(0.3, e * 0.46, a, y, 0.035, MP);
          for (const f of [-0.35, 0, 0.35]) cap(a, y, a + Math.cos(f) * 0.17, y + Math.sin(f) * 0.1, 0.013, MP, false);
        }
        oval(0, 0, 0.18, 0.25, MD);
        for (let n = 0; n < 7; n++)
          cap(
            0.02,
            0,
            -0.5 - 0.05 * Math.sin(t + n),
            (n - 3) * 0.1 + 0.03 * Math.sin(t * 1.4 + n),
            0.022,
            K.black,
            false
          );
        mhead(0, 0, t);
      };
      function mare(o, light, t) {
        begin(light, 0.3, o.dir || o.a || 0);
        const k = o.kind,
          age = o.age || 0,
          s = o.side || 1;
        const show = Math.min(1, age / 0.3) * Math.min(1, Math.max(0, (1.4 - age) / 0.4)),
          hide = 1 - show,
          dy = s * hide * 0.24;
        if (k === "fingers") mhand(0, dy, hide * 0.8, s);
        else if (k === "curl") mhand(0, dy, 0.5 + 0.5 * Math.sin(age * 7), s);
        else if (k === "slide") mhand(0, s * (-0.18 + 0.4 * Math.min(1, age / 1.4)) + dy * 0.5, 0.2, s);
        else if (k === "skull") mhead(-0.2 + 0.16 * show - 0.05 * Math.max(0, Math.sin(age * 9)) * show, dy, t);
        else if (k === "peek") {
          mhead(-0.26 + 0.22 * show, dy * 1.4 - s * 0.05, t);
          mhand(0.1, dy - s * 0.14, 0.3, s);
        } else if (k === "hair") {
          at(0, dy);
          for (let n = 0; n < 7; n++)
            cap(
              0.15 - hide * 0.25,
              (n - 3) * 0.03,
              -0.35 - hide * 0.2 - 0.05 * Math.sin(t + n),
              (n - 3) * 0.1 + 0.03 * Math.sin(t * 1.4 + n),
              0.022,
              K.black,
              false
            );
        } else if (k === "arm") {
          const r = 0.15 * show - 0.1;
          at(0, dy);
          cap(-0.34, 0, r - 0.14, 0, 0.045, MD);
          cap(r - 0.14, 0, r, 0, 0.035, MP);
          mhand(r, dy, hide, s);
        } else mareFig(t, { go: o.run != null, reach: !!o.kill || (o.run != null && T(t, 1.2) < 0.6) });
        return stamp();
      }

      /* 14, the acolyte: a brown habit, the hood so far forward there is only a hole, a rope belt, a tray of candles;
         lighting one in a niche, its arm out; listening, its own candle pinched out. */
      function acolyte(m, light, t) {
        begin(light, 0.8, m.dir);
        const s = m.phase === "light" ? 1 : m.phase === "listen" ? 2 : 0;
        body(
          {
            robe: 1,
            go: s ? 0 : 1,
            ph: (m.gait || 0) * 5,
            coat: K.habit,
            ry: 0.24,
            skin: K.pale,
            l: s === 1 ? [0.4, -0.1] : [0.24, -0.13],
            r: [0.24, 0.12],
            under() {
              cloth(-0.05, 0, 0.24, 0.25, 8, 0.04, t * (s ? 0.5 : 3), K.habit);
            }
          },
          t
        );
        cap(-0.14, -0.1, -0.14, 0.1, 0.015, K.wax, false);
        if (s !== 2) {
          box(0.3, 0.12, 0.09, 0.07, 0.02, K.wood);
          for (const y of [0.08, 0.16]) oval(0.3, y, 0.025, 0.025, K.wax, false);
        }
        if (s === 1) candle(0.5, -0.1, t);
        else {
          oval(0.28, -0.15, 0.035, 0.035, K.wax);
          oval(0.28, -0.15, 0.016, 0.016, s === 2 ? K.grey : K.fire, false);
        }
        oval(0.04, 0, 0.14, 0.13, K.habit);
        oval(0.1, 0, 0.05, 0.075, K.pit, false);
        cap(-0.12, 0, 0.02, 0, 0.04, K.habit);
        return stamp();
      }

      /* 22, the Ankou: black rags, bone hands, a hat so wide it is most of him, the scythe; and his cart. */
      const scythe = (hx, hy, a) => {
        const X = hx + Math.cos(a) * 0.62,
          Y = hy + Math.sin(a) * 0.62;
        cap(hx - Math.cos(a) * 0.4, hy - Math.sin(a) * 0.4, X, Y, 0.02, K.wood);
        for (let n = 0; n < 6; n++) {
          const q = a + 1.1 + n * 0.16,
            k = n * 0.07;
          cap(
            X + Math.cos(q) * k,
            Y + Math.sin(q) * k,
            X + Math.cos(q) * (k + 0.08),
            Y + Math.sin(q) * (k + 0.08),
            0.024 - n * 0.003,
            K.white,
            false
          );
        }
      };
      const him = (t, o) => {
        cloth(-0.06, 0, 0.22, 0.27, 9, 0.07, t, K.black);
        body({ robe: 1, go: o.go || 0, ph: o.ph, coat: K.black, ry: 0.25, rx: 0.15, skin: K.bone, l: o.l, r: o.r }, t);
        const n = o.lean || 0;
        oval(0.29 + n, 0, 0.06, 0.05, K.bone);
        oval(n, 0, 0.3, 0.29, K.felt);
        oval(n, 0, 0.15, 0.145, ramp(30, 27, 26));
        oval(-0.01 + n, 0, 0.115, 0.11, ramp(70, 60, 52), false);
      };
      function ankou(m, light, t) {
        begin(light, 0.5, m.dir);
        const ph = (m.gait || 0) * 4;
        if (m.phase === "kneel") him(t, { lean: 0.1, l: [0.6, -0.22], r: [0.6, 0.22] });
        else if (m.phase === "turned" || m.phase === "stop") {
          scythe(0.2, -0.2, -0.5);
          him(t, { l: [0.2, -0.2], r: [0.2, 0.16] });
        } else if (m.phase === "hunt") {
          scythe(0.28, 0.05, -1.1);
          him(t, { go: 1, ph, l: [0.28, -0.08], r: [0.34, 0.1], lean: 0.06 });
        } else {
          scythe(0.12, -0.27, -0.5);
          him(t, { go: 1, ph, l: [0.12, -0.27], r: [-0.12, 0.26] });
        }
        return stamp();
      }
      function ankoucart(m, light, t) {
        begin(light, 0.5, m.dir);
        for (const e of [-1, 1]) {
          box(-0.1, e * 0.5, 0.3, 0.05, 0.02, K.felt);
          for (let n = 0; n < 4; n++) {
            const a = n * 1.57;
            oval(-0.1 + Math.sin(a) * 0.18, e * 0.5, 0.02, 0.02, K.iron, false);
          }
        }
        box(-0.1, 0, 0.62, 0.4, 0.02, K.wood);
        for (let n = -3; n < 4; n++) cap(-0.68, n * 0.11, 0.46, n * 0.11, 0.008, ramp(62, 44, 30), false);
        for (const e of [-1, 1]) cap(0.5, e * 0.3, 1.3, e * 0.2, 0.028, K.wood);
        for (const [a, b, c, d] of [
          [-0.42, -0.14, 0.2, K.coat],
          [-0.1, 0.16, -0.3, K.felt]
        ]) {
          at(a, b, c);
          corpse(d);
        }
        at(0.3, -0.25);
        oval(0, 0, 0.05, 0.05, K.lit);
        oval(0.08, 0.06, 0.03, 0.05, K.red);
        at(-0.55, 0.46);
        oval(0, 0, 0.055, 0.055, K.iron);
        oval(0, 0, 0.026, 0.026, K.fire, false);
        return stamp();
      }

      /* 21, the washerwoman: gray-green, long black wet hair. Under the water a darker shape; swimming, arms stroking;
         watching from the water, two eyes catching the light; coming up, her arms reaching; holding, her hands on you. */
      const WSKIN = ramp(132, 146, 136),
        WNAIL = ramp(150, 160, 148),
        WHAIR = [
          [10, 18, 20],
          [14, 24, 26],
          [18, 30, 32]
        ],
        WDARK = [
          [16, 30, 34],
          [20, 38, 42],
          [24, 44, 48]
        ],
        WHEAD = [
          [26, 44, 46],
          [34, 56, 58],
          [40, 64, 66]
        ];
      /* Her head from above, facing along x: the washing cap Ric's video gave her (2026-12-25), its frill all round, her wet
         hair out from under it, and in front of it her brow, nose and those two eyes. `up` how far she looks up at you. */
      const WCAP = ramp(206, 204, 178),
        WSHIFT = ramp(118, 132, 126),
        WFACE = ramp(158, 182, 160);
      function crone(x, t, up, long, sway) {
        for (let n = 0; n < 9; n++)
          cap(
            x - 0.05,
            (n - 4) * 0.026,
            x - long * (0.62 + 0.19 * ((n * 5) % 3)),
            (n - 4) * 0.05 + sway * Math.sin(t * 2.6 + n * 0.9),
            0.018,
            WHAIR,
            false
          );
        oval(x + 0.05 + 0.05 * up, 0, 0.1, 0.1, WFACE);
        cap(x + 0.1 + 0.06 * up, 0, x + 0.15 + 0.05 * up, 0, 0.016, WNAIL, false);
        if (up)
          for (const e of [-1, 1]) {
            oval(x + 0.125, e * 0.055, 0.036, 0.034, K.pit, false);
            oval(x + 0.13, e * 0.055, 0.02, 0.02, WEYES, false);
          }
        for (let n = 0; n < 9; n++) {
          const a = (n / 9) * Math.PI * 2;
          oval(x - 0.035 - 0.025 * up + 0.095 * Math.cos(a), 0.105 * Math.sin(a), 0.036, 0.036, WCAP);
        }
        oval(x - 0.035 - 0.025 * up, 0, 0.1, 0.108, WCAP, false);
        cap(x + 0.03, -0.07, x + 0.03, 0.07, 0.008, WSHIFT, false);
      }
      const WEYES = [
        [200, 206, 188],
        [224, 228, 208],
        [240, 240, 222]
      ];
      function washer(m, light, t) {
        begin(light, 0.3, m.dir);
        // under the water, only a paler patch and the cap
        if (m.phase === "under") {
          cloth(0, 0, 0.34, 0.2, 8, 0.1, t * 0.8, WDARK);
          for (let n = 0; n < 7; n++)
            cap(
              0.1,
              (n - 3) * 0.03,
              -0.35 + 0.04 * Math.sin(t + n),
              (n - 3) * 0.1 + 0.03 * Math.sin(t * 1.3 + n),
              0.014,
              WHAIR,
              false
            );
          oval(0.2, 0, 0.12, 0.1, WHEAD, false);
          return stamp();
        }
        /* Going by in the floodgate's current: face down and long, her shift trailing off her legs, one arm reaching and the
           other drawn back, and the whole of her bending as an eel does. */
        if (m.phase === "glide") {
          at(0.11, 0);
          const w = t * 3.4,
            bend = x => 0.05 * Math.sin(w + x * 3.2) * (0.5 - x);
          for (const e of [-1, 1]) {
            const k = 0.05 * Math.sin(w * 1.6 + e);
            cap(-0.5, e * 0.06 + bend(-0.5), -0.8, e * 0.07 + bend(-0.8) + k, 0.042, WSKIN, false);
            cap(-0.8, e * 0.07 + bend(-0.8) + k, -1.02, e * 0.08 + bend(-1) + k * 1.6, 0.03, WNAIL, false);
          }
          cloth(-0.42, bend(-0.42), 0.3, 0.17, 9, 0.16, t * 2.6, WSHIFT);
          cloth(-0.08, bend(-0.08), 0.28, 0.17, 8, 0.07, t * 1.6, WSHIFT);
          for (const e of [-1, 1]) {
            const s = 0.5 + 0.5 * Math.sin(w * 0.8 + (e > 0 ? 0 : Math.PI)), // one hand out while the other comes back
              ex = 0.24 + 0.16 * s,
              hx = 0.02 + 0.68 * s;
            cap(0.12, e * 0.15, ex, e * (0.3 - 0.06 * s), 0.042, WSKIN, false);
            cap(ex, e * (0.3 - 0.06 * s), hx, e * (0.32 - 0.14 * s), 0.034, WSKIN, false);
            for (const f of [-1, 0, 1])
              cap(hx, e * (0.32 - 0.14 * s), hx + 0.09, e * (0.32 - 0.14 * s) + f * 0.03, 0.011, WNAIL, false);
          }
          crone(0.32, t, 0, 0.62, 0.05);
          return stamp();
        }
        if (m.phase === "swim") {
          const q = Math.sin(t * 2.4);
          at(0, 0.1 * q, 0.15 * q);
          cloth(0, 0, 0.34, 0.18, 8, 0.1, t * 2, WDARK);
          for (const e of [-1, 1]) cap(0.05, e * 0.1, 0.3 * -e * q + 0.12, e * 0.34, 0.03, WHEAD, false);
          for (let n = 0; n < 7; n++)
            cap(
              0.1,
              (n - 3) * 0.03,
              -0.45 + 0.06 * Math.sin(t * 3 + n),
              (n - 3) * 0.07 + 0.05 * Math.sin(t * 2.4 + n),
              0.014,
              WHAIR,
              false
            );
          oval(0.2, 0, 0.12, 0.1, WHEAD, false);
          return stamp();
        }
        if (m.phase === "watch") {
          at(0.03 * Math.sin(t * 1.1), 0);
          cloth(-0.05, 0, 0.2, 0.24, 8, 0.07, t, WSHIFT);
          crone(0.05, t * 0.4, 1, 0.42, 0.03);
          return stamp();
        }
        const hold = m.phase === "hold",
          u = hold ? 1 : 0.5 + 0.5 * Math.sin(t * 0.9),
          y = hold ? 0.1 : 0.2,
          x = 0.28 + 0.3 * u;
        cloth(-0.06, 0, 0.26, 0.26, 9, 0.08, t * 1.5, WSHIFT);
        for (const e of [-1, 1]) {
          cap(0, e * 0.18, x, e * y, 0.045, WSKIN);
          for (const f of [-0.4, 0, 0.4]) cap(x, e * y, x + 0.1, e * y + f * 0.1, 0.012, WNAIL, false);
        }
        crone(0.06, t, 1, 0.45, 0.03);
        return stamp();
      }

      /* 8, a hooded man: a brown leather coat with its tails, a belt across, a black hood with the point fallen back, two
         eyes, the gun slung or up at his shoulder. */
      const HOODC = ramp(34, 32, 38);
      const hood = (t, o) => {
        body(
          {
            pace: 3.6,
            coat: ramp(84, 56, 44),
            leg: K.felt,
            glove: K.grey,
            ry: 0.26,
            l: [0.2, -0.18],
            r: [0.27, 0.15],
            ...o,
            under() {
              cloth(-0.06, 0, 0.22, 0.25, 7, 0.04, t, ramp(70, 48, 40));
            }
          },
          t
        );
        cap(-0.13, -0.15, 0.1, 0.17, 0.024, K.black, false);
        o.aim ? cap(0.2, 0.02, 0.6, 0, 0.028, K.iron) : cap(0.06, -0.2, 0.4, 0.1, 0.024, K.iron);
        cap(-0.34, 0, -0.2, 0, 0.035, HOODC);
        cap(-0.24, 0, -0.08, 0, 0.07, HOODC);
        oval(0.03, 0, 0.135, 0.13, ramp(40, 38, 45));
        cap(-0.28, 0, 0.11, 0, 0.008, ramp(120, 116, 124), false);
        for (const e of [-1, 1]) oval(0.1, e * 0.052, 0.02, 0.02, K.bone, false);
      };
      function hooded(m, light, t) {
        begin(light, 0.6, m.dir);
        hood(
          t,
          m.phase === "aim"
            ? { aim: 1, l: [0.36, -0.03], r: [0.3, 0.05] }
            : { go: m.phase === "walk" ? 1 : 0, ph: (m.gait || 0) * 4 }
        );
        return stamp();
      }

      /* 10, the priest: a black vestment, white lace sleeves, a gold cross upside down on his back, a shaved crown. Called,
         he has turned round and raised his arms, gone pale. */
      function priest(m, light, t) {
        begin(light, 1, m.dir);
        const s = m.phase === "called";
        cloth(-0.04, 0, 0.25, 0.28, 9, 0.035, t * 0.6, K.black);
        body(
          {
            robe: 1,
            coat: K.black,
            sleeve: K.white,
            ry: 0.3,
            rx: 0.21,
            l: s ? [0.36, -0.3] : [0.3, -0.13],
            r: s ? [0.36, 0.3] : [0.3, 0.13]
          },
          t
        );
        if (!s) {
          cap(-0.17, 0, 0.14, 0, 0.026, K.gold, false);
          cap(-0.1, -0.13, -0.1, 0.13, 0.026, K.gold, false);
        }
        face(0.12, s ? K.pale : K.skin);
        oval(0.02, 0, 0.115, 0.11, K.hair);
        oval(0, 0, 0.06, 0.06, K.skin, false);
        return stamp();
      }

      /* 46, the demon: lying (u 0) you see all of its length in the black of the floor; standing (u 1), the crown and
         the shoulders. Ash, cracks that glow down its back, horns forward, arms past its knees, orange eyes. */
      const PITF = [
          [16, 8, 8],
          [24, 10, 9],
          [44, 14, 10]
        ],
        EYE = [
          [255, 90, 30],
          [255, 140, 60],
          [255, 190, 110]
        ],
        CRACK = [
          [140, 30, 14],
          [206, 60, 22],
          [240, 110, 50]
        ];
      const demonFig = (u, t, o = {}) => {
        const L = 1 - u;
        for (const e of [-1, 1]) {
          cap(
            -0.15 * L - 0.02,
            e * 0.12,
            -1.0 * L - 0.12 * u + (o.go ? Math.sin(t * 9) * e * 0.16 : 0),
            e * 0.16,
            0.075,
            ASH
          );
          oval(-1.02 * L - 0.1 * u + (o.go ? Math.sin(t * 9) * e * 0.16 : 0) + 0.04, e * 0.16, 0.08, 0.06, CHAR);
        }
        for (const e of [-1, 1]) {
          const r = o.reach ? 0.62 : 0.42 + 0.12 * L,
            y = o.reach ? e * 0.2 : e * (0.42 - 0.1 * L) + (o.go ? Math.sin(t * 9) * 0.05 : 0);
          cap(0.05, e * 0.3, 0.22, e * 0.46, 0.065, ASH);
          cap(0.22, e * 0.46, r, y, 0.05, ASH);
          for (const f of [-0.5, 0, 0.5])
            cap(r, y, r + Math.cos(f) * 0.14, y + Math.sin(f) * 0.1, 0.016, K.bone, false);
        }
        oval(-0.3 * L, 0, 0.2 + 0.26 * L, 0.31 - 0.06 * L, ASH);
        {
          const d0 = dim;
          dim = 1;
          for (let n = 0; n < 4; n++) cap(-0.06 - 0.14 * n * L, -0.17, -0.02 - 0.14 * n * L, 0.15, 0.012, CRACK, false);
          dim = d0;
        }
        const hx = 0.08 + 0.16 * L;
        oval(hx, 0, 0.14, 0.12, ASH);
        for (const e of [-1, 1]) {
          cap(hx, e * 0.1, hx - 0.02, e * 0.24, 0.04, K.bone);
          cap(hx - 0.02, e * 0.24, hx + 0.2, e * 0.3, 0.028, K.bone);
          const d0 = dim;
          dim = 1;
          oval(hx + 0.08, e * 0.045, 0.02, 0.018, EYE, false);
          dim = d0;
        }
      };
      function demon(d, light, t) {
        begin(light, 0.4, d.dir);
        if (d.phase === "down") {
          const q = Math.min(1, (d.t || 0) / 2),
            u = 1 - be(0.1, 0.7, q),
            s = be(0.7, 0.95, q);
          cloth(0, 0, 1.15 - 0.4 * u - 0.5 * s, 0.5 * (1 - 0.7 * s), 13, 0.06, t * 2, PITF);
          if (s < 0.95) {
            at(0.1, 0);
            demonFig(u, t);
            for (let n = 0; n < 16; n++) {
              const a = n * 2.4;
              if (n / 16 < s * 1.3)
                oval(
                  Math.cos(a) * 0.2 * Math.sqrt(n),
                  Math.sin(a) * 0.07 * Math.sqrt(n),
                  0.14,
                  0.11,
                  [
                    [16, 8, 8],
                    [20, 9, 9],
                    [26, 10, 9]
                  ],
                  false
                );
            }
          }
          return stamp();
        }
        if (d.phase === "lying") {
          const q = Math.min(1, (d.t || 0) / 2.5),
            u = q * q * (3 - 2 * q);
          at(-0.1, 0);
          cloth(0, 0, 1.15 - 0.4 * u, 0.5, 13, 0.06, t * 2, PITF);
          at(0.1, 0);
          demonFig(u, t);
          return stamp();
        }
        demonFig(1, t, { go: 1, reach: T(t, 1.4) < 0.5 });
        return stamp();
      }

      /* 37, the red one: knee-high (drawn at .72), red all over, a big round head, big ears, yellow eyes, two stubs of
         horn, a thin tail. With your things, the bag under him; bolting, arms flung back. Crouched at your feet he is the
         same, his face turned up, smiling (HORROR-2 2b). */
      const REDR = ramp(176, 42, 32),
        REDD = ramp(128, 28, 26),
        REYE = ramp(240, 220, 160);
      const redFig = (t, o = {}) => {
        const g = o.go ? Math.sin(o.ph != null ? o.ph : t * o.go) : 0;
        for (const e of [-1, 1]) {
          cap(-0.02, e * 0.09, e * g * 0.14, e * 0.12, 0.05, REDD);
          oval(e * g * 0.14 + 0.06, e * 0.12, 0.075, 0.05, REDD);
        }
        if (o.bag) {
          oval(-0.28, 0, 0.2, 0.22, K.felt);
          cap(-0.4, -0.1, -0.2, 0.18, 0.022, K.iron);
        }
        cap(-0.16, 0, -0.34, 0.1 * Math.sin(t * 4), 0.022, REDD, false);
        oval(-0.36, 0.1 * Math.sin(t * 4), 0.035, 0.035, REDD, false);
        for (const e of [-1, 1]) {
          const q = e < 0 ? o.l : o.r,
            x = q ? q[0] : 0.26 - e * g * 0.05,
            y = q ? q[1] : e * 0.2;
          cap(0.02, e * 0.16, x, y, 0.045, REDR);
          oval(x + 0.03, y, 0.06, 0.06, REDR);
        }
        oval(-0.02, 0, 0.15, 0.19, REDR);
        for (const e of [-1, 1]) cap(0.04, e * 0.13, -0.01, e * 0.27, 0.04, REDR);
        oval(0.08, 0, 0.18, 0.17, REDR);
        for (const e of [-1, 1]) {
          oval(0.17, e * 0.07, 0.045, 0.04, REYE, false);
          oval(0.185, e * 0.07, 0.018, 0.018, K.pit, false);
          cap(0.04, e * 0.08, 0, e * 0.1, 0.02, K.bone, false);
        }
        cap(0.225, -0.05, 0.225, 0.05, 0.012, K.pit, false);
      };
      function redone(m, light, t) {
        begin(light, 0.4, m.dir);
        if (m.phase === "bolt") {
          at(0, 0, Math.sin(t * 2.6) * 0.5, 0.72);
          redFig(t, { go: 19, l: [-0.05, -0.34], r: [-0.05, 0.34], bag: !!(m.has && m.has.length) });
          return stamp();
        }
        at(0, 0, 0, 0.72);
        // on somebody's back: holding on, both hands over his shoulders and into the pack in turn (2026-12-24)
        if (m.phase === "on") {
          redFig(t, { l: [0.3 + 0.07 * Math.sin(t * 7), -0.13], r: [0.3 - 0.07 * Math.sin(t * 7), 0.13] });
          return stamp();
        }
        redFig(t, {
          go: m.phase === "crouch" ? 0 : 6,
          ph: (m.gait || 0) * 9,
          bag: m.phase === "pack" || !!(m.has && m.has.length)
        });
        if (m.phase === "crouch") {
          const d0 = dim;
          dim = 1;
          cap(
            0.228,
            -0.05,
            0.228,
            0.05,
            0.016,
            [
              [120, 20, 16],
              [40, 6, 4],
              [40, 6, 4]
            ],
            false
          );
          cap(
            0.232,
            -0.034,
            0.232,
            0.034,
            0.008,
            [
              [200, 190, 160],
              [230, 222, 200],
              [250, 246, 232]
            ],
            false
          );
          dim = d0;
        }
        return stamp();
      }

      /* 16, one of the Choir: a gray shift, shaved, the head tipped straight back so you see the face from above. Once
         you are in (`eyes`), all of them looking; praying (`open`), shaking; dead, lying; the one left standing in the
         red, bloody to the elbows, laughing (`laugh`). `seed` keeps the seven from moving as one. */
      const SHIFT = ramp(70, 68, 72),
        FACEC = ramp(176, 156, 138),
        GLINT = [
          [255, 240, 210],
          [255, 250, 230],
          [255, 255, 250]
        ];
      function singer(m, light, t) {
        begin(light, 0.8, m.dir);
        const x = m.seed || 0;
        if (m.dead) {
          corpse(SHIFT, SHIFT, FACEC);
          for (const e of [-1, 1]) oval(0.36, e * 0.035, 0.016, 0.016, K.pit, false);
          return stamp();
        }
        if (m.laugh) {
          const l = Math.sin(t * 13) * 0.025;
          cloth(-0.02, 0, 0.2, 0.23, 7, 0.035, 1, SHIFT);
          body({ robe: 1, coat: SHIFT, rx: 0.16, skin: GORE, l: [0.2, -0.4], r: [0.2, 0.4] }, t);
          oval(l, 0, 0.15, 0.125, ramp(186, 164, 144));
          for (const e of [-1, 1]) oval(-0.02 + l, e * 0.045, 0.024, 0.02, K.pit, false);
          oval(0.08 + l, 0, 0.045 + 0.012 * Math.sin(t * 13), 0.062, K.pit, false);
          cap(0.055 + l, -0.04, 0.055 + l, 0.04, 0.008, K.bone, false);
          return stamp();
        }
        const sh = !!m.open,
          eyes = sh || !!m.eyes;
        at(sh ? Math.sin(t * 41 + x * 9) * 0.015 : 0, 0);
        cloth(-0.02, 0, 0.2, 0.23, 7, 0.035, x, SHIFT);
        body(
          {
            robe: 1,
            coat: SHIFT,
            ry: 0.21,
            rx: 0.16,
            skin: K.dead,
            l: sh ? [0.24, -0.02] : [0.17, -0.05],
            r: sh ? [0.24, 0.02] : [0.17, 0.05]
          },
          t
        );
        const b = sh ? Math.sin(t * 23 + x * 7) * 0.03 : eyes ? 0 : Math.sin(t * 2) * 0.008;
        oval(0.01 + b, 0, 0.145, 0.12, FACEC);
        for (const e of [-1, 1]) oval(b, e * 0.042, 0.022, 0.018, K.pit, false);
        if (eyes) for (const e of [-1, 1]) oval(b, e * 0.042, 0.012, 0.012, GLINT, false);
        oval(0.08 + b, 0, eyes && !sh ? 0.01 : 0.03 + 0.015 * Math.sin(t * (sh ? 30 : 2.5) + x), 0.034, K.pit, false);
        return stamp();
      }

      /* 11, La Voisin: crimson velvet sewn with gold eagles, a white coif, and when you come up to her, the two bottles
         held out, the same size and the same green. */
      function voisin(m, light, t) {
        begin(light, 0.8, m.dir);
        const s = m.phase === "wait";
        cloth(-0.07, 0, 0.3, 0.33, 11, 0.03, t * 0.5, K.crim);
        body(
          {
            robe: 1,
            coat: K.crim,
            ry: 0.28,
            rx: 0.2,
            skin: K.pale,
            l: s ? [0.42, -0.22] : [0.22, -0.1],
            r: s ? [0.42, 0.22] : [0.22, 0.1]
          },
          t
        );
        for (const [x, y] of [
          [-0.22, -0.15],
          [-0.22, 0.15],
          [-0.28, 0],
          [-0.06, -0.2],
          [-0.06, 0.2]
        ]) {
          cap(x, y - 0.045, x + 0.035, y, 0.011, K.gold, false);
          cap(x, y + 0.045, x + 0.035, y, 0.011, K.gold, false);
          oval(x + 0.02, y, 0.014, 0.014, K.gold, false);
        }
        if (s)
          for (const e of [-1, 1]) {
            oval(0.5, e * 0.22, 0.06, 0.06, ramp(70, 100, 96));
            oval(0.5, e * 0.22, 0.024, 0.024, K.wood, false);
          }
        face(0.11, K.pale);
        oval(0.01, 0, 0.12, 0.115, K.white);
        oval(-0.02, 0, 0.085, 0.085, K.hair, false);
        return stamp();
      }

      /* 20, the White Lady: a white gown with a long train in four falls, black hair to the waist. Dancing, her hands
         out to yours. */
      function lady(m, light, t) {
        begin(light, 0, m.dir);
        const dancing = !!(m.dance && Object.values(m.dance).some(Boolean)),
          sp = dancing ? 3 : 0.7,
          o = dancing ? { l: [0.34, -0.16], r: [0.34, 0.16] } : {};
        cloth(-0.62, 0.03 * Math.sin(t * 0.8), 0.3, 0.33, 11, 0.06, t * sp, ramp(158, 162, 170));
        cloth(-0.4, 0.015 * Math.sin(t), 0.34, 0.26, 9, 0.05, t * sp, ramp(180, 182, 186));
        cloth(-0.16, 0, 0.36, 0.26, 10, 0.05, t * (dancing ? 3 : 0.8), K.white);
        cloth(-0.05, 0, 0.2, 0.24, 8, 0.04, t, ramp(214, 214, 214));
        body(
          { robe: 1, coat: K.white, ry: 0.21, rx: 0.15, skin: K.pale, l: o.l || [0.18, -0.06], r: o.r || [0.18, 0.06] },
          t
        );
        oval(0.1, 0, 0.04, 0.05, K.pale);
        oval(0, 0, 0.11, 0.1, K.hair);
        cap(-0.05, 0, -0.48, 0.03 * Math.sin(t), 0.06, K.hair);
        for (const e of [-1, 1]) cap(-0.05, e * 0.05, -0.24, e * 0.09, 0.03, K.hair);
        return stamp();
      }

      /* 48, the operator: a gray-green wool coat, a rubber gas mask with two fogged round eyes and its filter, the
         headset's earpieces, and the black wire out of the back of it. At the board, one hand working the plugs; walking
         his corridors; hunting, both hands out in front; dragging you, backing away. */
      const WOOL = ramp(84, 92, 78),
        RUBBER = ramp(50, 54, 52),
        WIRE = [
          [16, 15, 14],
          [24, 22, 20],
          [34, 31, 28]
        ],
        MUD = ramp(92, 70, 50);
      const opr = (t, o = {}) => {
        const k = o.tilt || 0;
        cloth(-0.05, 0, 0.2, 0.25, 6, 0.04, t * (o.go ? 3 : 0.4), WOOL);
        body(
          {
            go: o.go || 0,
            ph: o.ph,
            pace: o.pace || 3.4,
            coat: WOOL,
            leg: K.felt,
            glove: K.dead,
            ry: 0.24,
            l: o.l,
            r: o.r
          },
          t
        );
        cap(-0.13, -0.14, 0.1, 0.15, 0.018, MUD, false);
        oval(0.04, k, 0.125, 0.12, RUBBER);
        cap(-0.06, k, 0.07, k, 0.02, K.iron, false);
        for (const e of [-1, 1]) {
          oval(0.115, e * 0.062 + k, 0.044, 0.044, [
            [120, 132, 122],
            [176, 190, 176],
            [214, 226, 210]
          ]);
          oval(0.02, e * 0.125 + k, 0.045, 0.035, K.iron);
        }
        cap(0.17, k, 0.24, 0.06, 0.034, RUBBER);
        oval(0.25, 0.06, 0.05, 0.05, K.iron);
        cap(-0.06, 0.1 + k, -0.16, 0.2, 0.011, WIRE, false);
      };
      function operator(m, light, t) {
        begin(light, 0.5, m.dir);
        const ph = (m.gait || 0) * 4;
        if (m.phase === "sit") {
          const q = Math.sin(t * 1.1);
          opr(t, { l: [0.42, -0.2 + 0.16 * q], r: [0.4, 0.15] });
        } else if (m.phase === "hunt") opr(t, { go: 1, ph, l: [0.5, -0.14], r: [0.5, 0.14] });
        else if (m.phase === "drag") opr(t, { go: -0.6, ph, l: [0.42, -0.06], r: [0.5, 0.08] });
        else opr(t, { go: m.phase === "walk" || m.phase === "home" ? 0.8 : 0, ph });
        return stamp();
      }
      return {
        bonewalker,
        buried,
        waxman,
        seven,
        reader,
        mare,
        acolyte,
        ankou,
        ankoucart,
        washer,
        hooded,
        priest,
        demon,
        redone,
        singer,
        voisin,
        lady,
        operator
      };
    })();
    return { person, thing, well, item, prop, beggar, other, faceless, phone, board, ...MK };
  }
  root.CatacombsPerson = {
    Painter,
    size: N0 * M,
    pixels: N0,
    metre: M,
    DRESS,
    dressed,
    worn,
    wornCanvas,
    capCanvas,
    glintAt
  };
})(self);
