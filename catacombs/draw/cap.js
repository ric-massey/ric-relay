/* The mechanic's cap, one file for the game (draw/person2d.js puts it on a head, draw/crown.js shows it close up) and its
   mockup (docs/mockups/catacombs/mechanic-hat.html): what you win for fixing the three machines (Ric, 2026-12-24: "it should be similar to the crown",
   then "lets make it a ball cap. like a mechanics ball cap"). A workman's blue where the crown is purple, with the crown's
   gold as the cord, the button and the edge of the bill. It had a wrench and hammer crossed on it; Ric took them off the
   same day ("remove the wrench and hammer from it plz"). The gold is for a job nobody saw you die on, and shimmers like
   the crown; die once and it is black ("blue and black if they died on it and blue and gold if they didnt").

   `worn(size, angle)` is the one on a head, drawn again on the grid at every angle as `worn` in catacombs/draw/person2d.js
   draws the crown: never a picture turned. The game looks straight down, so the bill says which way he faces. `front()` is the close-up, 96 by 84. Both return pixels with alpha 254 on metal, which is what shimmers. */
(function (root) {
  const LINE = [30, 17, 12];
  const GOLD = [
      [110, 60, 16],
      [160, 98, 22],
      [204, 146, 32],
      [236, 190, 72],
      [252, 226, 140]
    ],
    STEEL = [
      [58, 62, 70],
      [96, 102, 110],
      [142, 148, 154],
      [188, 193, 196],
      [234, 236, 232]
    ],
    BLUE = [
      [20, 30, 58],
      [28, 44, 86],
      [38, 62, 116],
      [54, 84, 146],
      [82, 116, 176]
    ];
  const BLACK = [
    [10, 10, 12],
    [20, 20, 23],
    [34, 34, 38],
    [52, 52, 58],
    [92, 92, 98]
  ]; // never shimmers. The bill stays blue, only its edge is black (Ric: "i liked the brim to be blue with the outline black")
  const METAL = new Set([GOLD, STEEL]),
    tone = (r, t) => r[Math.max(0, Math.min(4, Math.floor(t * 5)))];
  const sheet = (w, h) => ({ w, h, d: new Uint8ClampedArray(w * h * 4) });
  // one thing laid over what is there, with its own dark line round it. `f` says [colours, how light 0..1] or nothing
  function lay(q, f, line = true) {
    const got = new Array(q.w * q.h);
    for (let j = 0; j < q.h; j++) for (let i = 0; i < q.w; i++) got[j * q.w + i] = f(i + 0.5, j + 0.5) || null;
    const at = (i, j) => i >= 0 && j >= 0 && i < q.w && j < q.h && got[j * q.w + i];
    for (let j = 0; j < q.h; j++)
      for (let i = 0; i < q.w; i++) {
        const g = got[j * q.w + i],
          edge = !g && line && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1));
        if (g || edge) q.d.set(g ? [...tone(...g), METAL.has(g[0]) ? 254 : 255] : [...LINE, 255], (j * q.w + i) * 4);
      }
  }
  // the dark line round the whole of it
  function rim(q) {
    const on = (i, j) => i >= 0 && j >= 0 && i < q.w && j < q.h && q.d[(j * q.w + i) * 4 + 3],
      out = [];
    for (let j = 0; j < q.h; j++)
      for (let i = 0; i < q.w; i++)
        if (!on(i, j) && (on(i - 1, j) || on(i + 1, j) || on(i, j - 1) || on(i, j + 1))) out.push((j * q.w + i) * 4);
    for (const n of out) q.d.set([...LINE, 255], n);
  }
  const kept = {};
  function worn(size, angle, died) {
    const TRIM = died ? BLACK : GOLD;
    const step = ((Math.round(angle / (Math.PI / 24)) % 48) + 48) % 48,
      key = [size, step, !!died].join();
    if (kept[key]) return kept[key];
    angle = (step * Math.PI) / 24;
    const q = sheet(size, size),
      R = (size / 2 - 1) / 1.8,
      co = Math.cos(angle),
      si = Math.sin(angle),
      small = size < 40;
    const own = f => (i, j) => {
      const x = (i - size / 2) / R,
        y = (j - size / 2) / R;
      return f(x * co + y * si, -x * si + y * co, (-x - y) / 1.5);
    };
    // the bill, gold along its edge, then the cap. No line round each thing on the few pixels of a head, only round it all
    const bill = (x, y, g) => y < 0 && (Math.abs(x) / (0.84 - g)) ** 2.6 + (-y / (1.76 - g)) ** 2.6 < 1;
    lay(
      q,
      own((x, y, lit) =>
        bill(x, y, 0)
          ? bill(x, y, small ? 0.19 : 0.1)
            ? [BLUE, 0.5 + lit * 0.2]
            : [TRIM, (died ? 0.3 : 0.6) + lit * 0.3]
          : null
      ),
      !small
    );
    lay(
      q,
      own((x, y, lit) => {
        const r = Math.hypot(x, y);
        if (r > 1) return null;
        if (y < -0.3 && r > (small ? 0.8 : 0.86)) return [TRIM, 0.55 + lit * 0.3]; // the cord, across the front only
        const seam = Math.abs(Math.sin(Math.atan2(x, -y) * 3)) * r < (small ? 0.24 : 0.07);
        return [BLUE, r > 0.86 ? 0.1 : seam && r > 0.3 ? 0.22 : 0.5 + lit * 0.5];
      }),
      !small
    );
    lay(
      q,
      own((x, y, lit) => (Math.hypot(x, y) < (small ? 0.24 : 0.14) ? [TRIM, 0.7 + lit] : null)),
      !small
    );
    if (small) rim(q);
    return (kept[key] = q);
  }

  function front(died) {
    const TRIM = died ? BLACK : GOLD,
      NUT = died ? BLACK : STEEL;
    const q = sheet(96, 84),
      X = 48;
    const hex = (x, y, r) => Math.max(Math.abs(x), Math.abs(x) / 2 + Math.abs(y) * 0.866) < r;
    // the cap: a stiff front, its seams, and the button on top
    lay(q, (x, y) => (Math.abs(x - X) < 4 && y > 15 && y < 21 ? [TRIM, 0.7 - (x - X) * 0.08] : null));
    const dome = (x, y) => {
      const u = (x - X) / 33,
        v = (y - 58) / 40;
      return Math.abs(u) ** 2.35 + Math.abs(v) ** 2.35 < 1 && y < 63 ? [u, v] : null;
    };
    lay(q, (x, y) => {
      const p = dome(x, y);
      if (!p) return;
      const [u, v] = p,
        w = Math.sqrt(Math.max(0.02, 1 - v * v)),
        k = u / w,
        seam = Math.min(Math.abs(k), Math.abs(Math.abs(k) - 0.7)) * w * 33;
      return [
        BLUE,
        seam < 0.6 ? 0.1 : 0.52 - u * 0.3 - v * 0.26 - 0.2 + (seam < 1.7 ? 0.14 : 0) + Math.sin(u * 9 + v * 5) * 0.05
      ];
    });
    for (const e of [-1, 1]) lay(q, (x, y) => (Math.hypot(x - X - e * 17, y - 30) < 1.6 ? [TRIM, 0.7] : null)); // the eyelets
    // the bill, bent, with its rows of stitches, oil off his thumb, and gold along the edge; then the gold cord with its two nuts
    const top = u => 58 + 3 * u * u,
      deep = u => 21 * Math.max(0, 1 - Math.abs(u) ** 2.6) ** 0.5 + 0.01;
    lay(q, (x, y) => {
      const u = (x - X) / 37,
        D = deep(u),
        t = (y - top(u)) / D;
      if (Math.abs(u) >= 1 || t < 0 || t > 1) return;
      const px = (1 - t) * D;
      if (px < 1.4) return [TRIM, 0.24 - u * 0.1];
      if (px < 3.6) return [TRIM, 0.78 - u * 0.35];
      const oil =
        Math.hypot((x - 67) / 6, (y - 67) / 3.4) + Math.sin(x * 1.7 + y) * 0.16 < 1 || Math.hypot(x - 59, y - 70) < 1.5;
      return [
        BLUE,
        0.62 -
          u * 0.24 -
          t * 0.2 -
          (t < 0.2 ? 0.26 : 0) -
          (Math.abs(((t * 5) % 1) - 0.5) < 0.1 && Math.floor(x) % 3 ? 0.16 : 0) -
          (oil ? 0.32 : 0)
      ];
    });
    lay(q, (x, y) => {
      const u = (x - X) / 34,
        t = y - top(u * 0.85) + 3.4;
      return Math.abs(u) > 1 || t < 0 || t > 4.4
        ? null
        : [TRIM, (t < 1.2 ? 0.92 : t < 3 ? 0.62 : 0.3) - u * 0.14 - (Math.floor(x + t) % 4 === 0 ? 0.26 : 0)];
    });
    for (const e of [-1, 1]) {
      const x0 = X + e * 30,
        y0 = top(0.75) - 1;
      lay(q, (x, y) =>
        hex(x - x0, y - y0, 3.6)
          ? [NUT, Math.hypot(x - x0, y - y0) < 1.4 ? 0.05 : 0.6 - (x - x0 + y - y0) * 0.08]
          : null
      );
    }
    return q;
  }

  /* as a canvas; `glint` is catacombs' glintAt(t), or null for one that doesn't shimmer (the crown's own `shine`) */
  function canvas(q, glint, to) {
    const c = to || document.createElement("canvas");
    if (c.width !== q.w || c.height !== q.h) {
      c.width = q.w;
      c.height = q.h;
    }
    const g = c.getContext("2d"),
      im = g.createImageData(q.w, q.h);
    for (let n = 0; n < q.d.length; n += 4) {
      const i = (n / 4) % q.w,
        j = Math.floor(n / 4 / q.w),
        e = glint == null || q.d[n + 3] !== 254 ? 1 : Math.abs(((i + j) / (q.w + q.h)) * 1.6 - 0.3 - glint),
        b = e < 0.12 ? 90 * (1 - e / 0.12) : 0;
      im.data[n] = q.d[n] + b;
      im.data[n + 1] = q.d[n + 1] + b;
      im.data[n + 2] = q.d[n + 2] + b * 0.6;
      im.data[n + 3] = q.d[n + 3] ? 255 : 0;
    }
    g.putImageData(im, 0, 0);
    return c;
  }
  root.CatacombsCap = { worn, front, canvas, SIZE: 20 };
})(typeof self !== "undefined" ? self : this);
