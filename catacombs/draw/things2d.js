/* What can be gone through, drawn properly (Ric, 2026-12-01: "design the stuff a bit nicer  like the chest and the
   trash and anything you can search through   add polish"). Two halves:
     - THINGS: each as it lies on the floor, straight from above, 29 mm to a pixel, shut and gone through. person2d.js
       hands over its brushes (`tex` colours a shape a pixel at a time, which is where the grain and the weave come
       from) and these replace its own drawings of the same names.
     - PANELS: what is seen when one is opened, behind the places to look in, and what covers each place until it is
       turned over. papers.js draws them.
   Nothing here knows the rules. Every thing differs a little by its seed `s`. */
(function (root) {
  "use strict";
  const h = (a, b) => {
    let n = (Math.floor(a) * 374761393 + Math.floor(b) * 668265263) | 0;
    n = Math.imul(n ^ (n >>> 13), 1274126177);
    return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
  };
  const mul = (c, k) => [c[0] * k, c[1] * k, c[2] * k],
    pickOf = (s, list) => list[Math.floor(h(s * 977, 3) * list.length) % list.length];
  const OAK = [
      [66, 42, 25],
      [94, 62, 37],
      [122, 84, 52]
    ],
    PALE = [
      [92, 72, 46],
      [126, 100, 66],
      [158, 130, 90]
    ],
    IRON = [
      [40, 40, 44],
      [66, 66, 71],
      [104, 104, 108]
    ],
    RUST = [
      [74, 42, 27],
      [112, 64, 37],
      [150, 92, 54]
    ];
  const BRASS = [
      [112, 84, 30],
      [170, 134, 54],
      [222, 192, 108]
    ],
    STRAW = [
      [128, 102, 46],
      [176, 146, 74],
      [212, 186, 112]
    ],
    LEATHER = [
      [46, 29, 18],
      [76, 49, 31],
      [108, 73, 48]
    ],
    BONE = [
      [118, 98, 68],
      [172, 148, 104],
      [214, 196, 152]
    ];
  const LINEN = [
      [112, 100, 80],
      [152, 138, 112],
      [190, 176, 148]
    ],
    PAPER = [
      [176, 164, 132],
      [210, 200, 172],
      [236, 228, 206]
    ],
    DARK = [
      [18, 12, 8],
      [27, 19, 12],
      [38, 27, 18]
    ],
    SKIN = [
      [132, 112, 98],
      [166, 144, 126],
      [194, 174, 154]
    ],
    STEEL = [
      [60, 62, 66],
      [120, 124, 130],
      [196, 200, 206]
    ];

  function THINGS({ fill, cap, oval, box, rbox, ring, tex, M }) {
    const boxD = (x0, y0, hx, hy, r) => (x, y) => {
      const u = Math.abs(x - x0) - hx + r,
        v = Math.abs(y - y0) - hy + r;
      return Math.hypot(Math.max(u, 0), Math.max(v, 0)) + Math.min(Math.max(u, v), 0) - r;
    };
    const ovalD = (x0, y0, rx, ry) => (x, y) => (Math.hypot((x - x0) / rx, (y - y0) / ry) - 1) * Math.min(rx, ry);
    const SH = [
      [12, 9, 7],
      [12, 9, 7],
      [12, 9, 7]
    ];
    /* Wood: boards `w` wide along x (or y), each its own tone, with grain along it and a dark seam between. */
    const boards = (x0, y0, hx, hy, r, ramp, w, s, across) =>
      tex(boxD(x0, y0, hx, hy, r), x0, y0, Math.hypot(hx, hy), (x, y) => {
        const u = across ? x : y,
          v = across ? y : x,
          n = Math.floor((u + 9) / w),
          f = (u + 9) / w - n;
        if (f < (M / w) * 0.9) return mul(ramp[0], 0.55);
        const tone = 0.86 + 0.28 * h(n, s * 900),
          g = h(Math.floor(u / M) * 3 + n, Math.floor(v / (M * 3.2)) + s * 70),
          t = f < 0.34 ? 2 : f > 0.8 ? 0 : 1;
        return mul(ramp[g < 0.16 ? 0 : g > 0.88 ? 2 : t], tone);
      });
    /* Cloth: a weave, darker in its folds. */
    const cloth = (f, cx, cy, r, ramp, s, fold = 7) =>
      tex(f, cx, cy, r, (x, y, d) => {
        const w = Math.sin(x * fold + y * fold * 0.45 + s * 20) + 0.6 * Math.sin(y * fold * 1.7 - x * 3 + s * 9),
          k = w > 0.75 ? 2 : w < -0.7 || d > -M * 1.6 ? 0 : 1,
          g = h(x / M + 500, y / M + 500 + s * 50);
        return mul(ramp[k], 0.93 + 0.14 * g);
      });
    const nail = (x, y, c = IRON) => box(x, y, M * 0.5, M * 0.5, 0, [c[2], c[2], c[2]], false);
    const scatter = (o, n, f, sd = 0) => {
      for (let i = 0; i < n; i++) f(h(i + sd, o.s * 500) * 6.283, Math.sqrt(h(o.s * 300 + sd, i)), i);
    };
    const straw = (o, x0, y0, rx, ry, n, sd = 0) => {
      for (let i = 0; i < n; i++) {
        const a = h(i + sd, o.s * 410) * 6.283,
          x = x0 + (h(i, o.s * 130 + sd) * 2 - 1) * rx,
          y = y0 + (h(o.s * 170 + sd, i) * 2 - 1) * ry,
          L = 0.03 + 0.05 * h(i, 77);
        cap(
          x - Math.cos(a) * L,
          y - Math.sin(a) * L,
          x + Math.cos(a) * L,
          y + Math.sin(a) * L,
          0.006,
          [STRAW[Math.floor(h(i, 5 + sd) * 3)], STRAW[1], STRAW[2]],
          false
        );
      }
    };
    const strap = (x, hy, c, lock) => {
      box(x, 0, 0.034, hy + 0.012, 0, c, false);
      box(x - 0.02, 0, M * 0.5, hy, 0, [c[2], c[2], c[2]], false);
      for (const e of [-0.8, -0.3, 0.3, 0.8]) nail(x, e * hy, lock || BRASS);
    };
    const FAB = [
      [
        [52, 36, 60],
        [80, 56, 90],
        [112, 86, 124]
      ],
      [
        [36, 56, 38],
        [56, 84, 56],
        [84, 116, 80]
      ],
      [
        [80, 30, 26],
        [118, 48, 40],
        [156, 78, 62]
      ],
      [
        [38, 50, 74],
        [58, 76, 108],
        [90, 108, 144]
      ],
      [
        [90, 76, 40],
        [126, 108, 62],
        [164, 146, 92]
      ],
      [
        [48, 47, 46],
        [74, 73, 72],
        [106, 104, 101]
      ]
    ];
    const COATS = [
      [
        [36, 38, 42],
        [56, 58, 64],
        [82, 84, 90]
      ],
      [
        [58, 43, 29],
        [86, 64, 44],
        [116, 90, 63]
      ],
      [
        [30, 43, 57],
        [46, 66, 85],
        [70, 94, 116]
      ],
      [
        [64, 60, 38],
        [92, 88, 57],
        [122, 117, 80]
      ]
    ];
    const SACK = [
        [
          [17, 17, 18],
          [29, 29, 31],
          [52, 52, 56]
        ],
        [
          [24, 30, 44],
          [38, 48, 68],
          [62, 74, 100]
        ],
        [
          [40, 46, 34],
          [60, 68, 50],
          [86, 96, 72]
        ]
      ],
      TIN = [
        [
          [112, 24, 20],
          [168, 42, 36],
          [216, 122, 108]
        ],
        [
          [28, 68, 108],
          [46, 104, 154],
          [138, 182, 212]
        ],
        [
          [96, 98, 100],
          [150, 152, 154],
          [214, 216, 216]
        ],
        [
          [40, 96, 44],
          [60, 140, 70],
          [150, 200, 146]
        ]
      ],
      GLASS = [
        [18, 42, 26],
        [34, 72, 44],
        [84, 132, 88]
      ];
    const tin = (x, y, a, s) => {
      const c = pickOf(s, TIN);
      if (h(s * 40, 9) < 0.5) {
        oval(x, y, 0.036, 0.036, STEEL);
        oval(x, y, 0.016, 0.016, DARK, false);
      } else {
        const ux = Math.cos(a) * 0.045,
          uy = Math.sin(a) * 0.045;
        cap(x - ux, y - uy, x + ux, y + uy, 0.034, c);
        cap(x - ux * 1.3, y - uy * 1.3, x - ux * 1.3, y - uy * 1.3, 0.026, STEEL, false);
      }
    };
    const bottle = (x, y, a) => {
      const c = Math.cos(a),
        q = Math.sin(a);
      cap(x, y, x + c * 0.15, y + q * 0.15, 0.036, GLASS);
      cap(x + c * 0.18, y + q * 0.18, x + c * 0.24, y + q * 0.24, 0.014, GLASS, false);
      cap(x + c * 0.05, y + q * 0.05, x + c * 0.1, y + q * 0.1, 0.017, PAPER, false);
    };
    const sheet = (x, y, a, hx = 0.085, hy = 0.06) => {
      tex(
        (u, v) => {
          const p = (u - x) * Math.cos(a) + (v - y) * Math.sin(a),
            q = -(u - x) * Math.sin(a) + (v - y) * Math.cos(a);
          return Math.max(Math.abs(p) - hx, Math.abs(q) - hy);
        },
        x,
        y,
        Math.hypot(hx, hy),
        (u, v) => {
          const p = (u - x) * Math.cos(a) + (v - y) * Math.sin(a),
            q = -(u - x) * Math.sin(a) + (v - y) * Math.cos(a);
          return Math.abs(q) < hy * 0.72 && Math.abs(p) < hx * 0.7 && Math.floor((q + 9) / M) % 2
            ? [150, 138, 110]
            : p > hx * 0.55 && q < -hy * 0.4
              ? PAPER[0]
              : PAPER[1];
        }
      );
    };
    const tied = (x, y, rx, ry, c, s) => {
      oval(x + M, y + M, rx, ry, SH, false);
      tex(ovalD(x, y, rx, ry), x, y, Math.max(rx, ry), (u, v) => {
        const a = Math.atan2(v - y, u - x),
          d = Math.hypot((u - x) / rx, (v - y) / ry),
          w = Math.sin(a * 9 + s * 30 + d * 3) * (d + 0.15),
          lit = ((u - x) / rx) * -0.5 + ((v - y) / ry) * -0.86;
        return c[w > 0.55 && d > 0.2 ? (lit > -0.2 ? 2 : 1) : w < -0.45 ? 0 : lit > 0.45 ? 2 : lit < -0.35 ? 0 : 1];
      });
      oval(x - 0.01, y - 0.01, 0.04, 0.035, c);
      cap(x, y, x + 0.05, y - 0.06, 0.016, [c[1], c[2], c[2]], false);
      cap(x, y, x - 0.06, y - 0.03, 0.016, [c[1], c[2], c[2]], false);
    };
    const bone = (x, y, a, L, r = 0.016) => {
      const c = (Math.cos(a) * L) / 2,
        q = (Math.sin(a) * L) / 2;
      cap(x - c, y - q, x + c, y + q, r, BONE);
      for (const e of [-1, 1])
        for (const k of [-1, 1])
          oval(
            x + e * c - Math.sin(a) * k * r * 0.8,
            y + e * q + Math.cos(a) * k * r * 0.8,
            r * 1.25,
            r * 1.25,
            BONE,
            false
          );
    };
    const skull = (x, y, a, jaw) => {
      const c = Math.cos(a),
        q = Math.sin(a),
        P = (u, v) => [x + u * c - v * q, y + u * q + v * c],
        D = (u, v, r, col, l) => {
          const p = P(u, v);
          oval(p[0], p[1], r, r, col, l);
        };
      if (jaw) {
        D(0.1, -0.025, 0.032, BONE);
        D(0.1, 0.025, 0.032, BONE);
      }
      D(0, 0, 0.1, BONE);
      D(-0.03, 0, 0.06, [BONE[1], BONE[2], BONE[2]], false);
      for (const e of [-1, 1]) {
        D(0.052, e * 0.037, 0.025, DARK, false);
        D(0.0, e * 0.085, 0.022, [BONE[0], BONE[0], BONE[1]], false);
      }
      D(0.083, 0, 0.012, DARK, false);
    };

    const T = {
      /* An oak chest bound in iron, its lid bowed; open, the lid is back on its hinges and the lining shows. */
      chest: o => {
        const c =
            o.s > 0.55
              ? OAK
              : [
                  [58, 44, 34],
                  [82, 64, 48],
                  [108, 88, 68]
                ],
          ir = o.s > 0.3 ? IRON : RUST;
        box(M * 0.7, M * 0.7, 0.455, 0.285, 0.05, SH, false);
        if (!o.open) {
          boards(0, 0, 0.45, 0.28, 0.05, c, 0.14, o.s);
          for (const y of [-0.265, 0.265])
            box(0, y, 0.42, M * 0.5, 0, [mul(c[0], 0.6), mul(c[0], 0.6), mul(c[0], 0.6)], false);
          box(0, -0.06, 0.42, M * 0.5, 0, [c[2], c[2], c[2]], false);
          strap(-0.3, 0.275, ir);
          strap(0.3, 0.275, ir);
          for (const a of [-1, 1])
            for (const b of [-1, 1]) {
              box(a * 0.425, b * 0.25, 0.03, 0.035, 0, ir, false);
              nail(a * 0.425, b * 0.25);
            }
          box(0.0, 0.225, 0.07, 0.06, 0.01, ir);
          box(0, 0.25, 0.042, 0.035, 0.01, BRASS);
          box(0, 0.25, M * 0.5, M * 0.6, 0, DARK, false);
          return;
        }
        boards(
          0,
          -0.4,
          0.45,
          0.13,
          0.03,
          c.map(v => mul(v, 0.72)),
          0.13,
          o.s
        );
        for (const e of [-0.3, 0.3]) {
          box(e, -0.4, 0.034, 0.13, 0, ir, false);
          box(e, -0.28, 0.03, 0.03, 0, BRASS, false);
        }
        boards(0, 0, 0.45, 0.28, 0.04, c, 0.14, o.s);
        box(0, 0, 0.395, 0.225, 0.02, DARK, false);
        cloth(
          boxD(0, 0.02, 0.38, 0.2, 0.02),
          0,
          0,
          0.42,
          pickOf(o.s * 5, FAB).map(v => mul(v, 0.62)),
          o.s,
          11
        );
        box(0, -0.2, 0.39, 0.03, 0, [DARK[0], DARK[0], DARK[0]], false);
        strap(-0.3, 0.0, ir);
        for (const e of [-0.3, 0.3]) {
          box(e, 0.255, 0.034, 0.03, 0, ir, false);
          box(e, -0.255, 0.034, 0.03, 0, ir, false);
        }
        box(0, 0.26, 0.05, 0.03, 0, BRASS, false);
        sheet(-0.17, 0.05, o.s * 3, 0.06, 0.045);
        cap(0.1, 0.08, 0.24, 0.02, 0.02, LINEN);
        cap(0.13, -0.06, 0.13, -0.06, 0.022, BRASS, false);
      },
      /* A packing crate: pale boards nailed to battens, somebody's mark on it; open, its lid is off and it is full of straw. */
      crate: o => {
        const c = o.s > 0.5 ? PALE : PALE.map(v => mul(v, 0.8)),
          lid = (x, y, k) => {
            boards(
              x,
              y,
              0.31,
              0.31,
              0.01,
              c.map(v => mul(v, k)),
              0.125,
              o.s
            );
            for (const e of [-0.24, 0.24]) {
              boards(
                x + e,
                y,
                0.042,
                0.31,
                0,
                c.map(v => mul(v, k * 1.14)),
                0.2,
                o.s + 1,
                true
              );
              for (const b of [-0.25, -0.125, 0, 0.125, 0.25]) nail(x + e, y + b, [0, 0, [58, 50, 44]]);
            }
          };
        box(M * 0.7, M * 0.7, 0.325, 0.325, 0.02, SH, false);
        if (!o.open) {
          lid(0, 0, 1);
          const ink = [
            [52, 30, 24],
            [64, 36, 28],
            [76, 44, 34]
          ];
          if (o.s > 0.6) {
            cap(-0.1, 0, 0.1, 0, 0.016, ink, false);
            cap(0, -0.09, 0, 0.09, 0.016, ink, false);
          } else if (o.s > 0.3) ring(0, 0, 0.085, 0.015, ink);
          else for (const e of [-0.06, 0, 0.06]) cap(e, -0.08, e, 0.08, 0.012, ink, false);
          if (o.s > 0.8) box(0.12, -0.19, 0.05, M * 1.4, 0, DARK, false);
          return;
        }
        rbox(0.47 + M, 0.12 + M, 0.3, 0.3, 0, 0.35, SH, false);
        const a = 0.35,
          ca = Math.cos(a),
          sa = Math.sin(a);
        tex(
          (x, y) => {
            const u = (x - 0.47) * ca + (y - 0.12) * sa,
              v = -(x - 0.47) * sa + (y - 0.12) * ca;
            return Math.max(Math.abs(u), Math.abs(v)) - 0.3;
          },
          0.47,
          0.12,
          0.43,
          (x, y) => {
            const v = -(x - 0.47) * sa + (y - 0.12) * ca + 9,
              n = Math.floor(v / 0.12),
              f = v / 0.12 - n;
            return f < 0.22 ? mul(c[0], 0.5) : mul(c[f < 0.5 ? 2 : 1], 0.74 + 0.2 * h(n, o.s * 70));
          }
        );
        boards(0, 0, 0.32, 0.32, 0.01, c, 0.2, o.s);
        box(0, 0, 0.265, 0.265, 0, DARK, false);
        straw(o, 0, 0, 0.21, 0.21, 70);
        straw(o, 0.02, 0.02, 0.27, 0.27, 12, 9);
        if (o.s > 0.4) bottle(-0.12, 0.06, 0.7);
        for (const e of [-1, 1]) for (const b of [-1, 1]) nail(e * 0.292, b * 0.292, [0, 0, [58, 50, 44]]);
      },
      /* A rucksack somebody left: a bedroll strapped on top, a flap with two buckles, its straps across the floor. */
      bag: o => {
        const c = pickOf(o.s * 13, [
          [
            [50, 60, 40],
            [74, 86, 56],
            [104, 118, 82]
          ],
          [
            [82, 44, 32],
            [116, 64, 46],
            [150, 92, 68]
          ],
          [
            [44, 52, 66],
            [66, 76, 92],
            [94, 106, 122]
          ],
          [
            [86, 72, 46],
            [118, 100, 66],
            [152, 132, 92]
          ]
        ]);
        for (const e of [-1, 1]) {
          cap(-0.16, e * 0.14, -0.36, e * (0.1 + 0.12 * o.s), 0.018, LEATHER, false);
          cap(-0.36, e * (0.1 + 0.12 * o.s), -0.3, e * 0.26, 0.016, LEATHER, false);
        }
        box(0.02 + M, M, 0.22, 0.24, 0.07, SH, false);
        for (const e of [-1, 1]) cloth(ovalD(0.03, e * 0.24, 0.12, 0.07), 0.03, e * 0.24, 0.13, c, o.s + e, 12);
        cloth(boxD(0, 0, 0.22, 0.23, 0.07), 0, 0, 0.3, c, o.s, 9);
        cap(-0.22, -0.2, -0.22, 0.2, 0.062, pickOf(o.s * 7, FAB));
        for (const e of [-0.11, 0.11]) cap(-0.28, e, -0.16, e, 0.013, LEATHER, false);
        if (!o.open) {
          cloth(
            boxD(0.03, 0, 0.15, 0.19, 0.05),
            0.03,
            0,
            0.24,
            c.map(v => mul(v, 1.15)),
            o.s + 2,
            8
          );
          for (const e of [-0.1, 0.1]) {
            box(0.09, e, 0.13, 0.017, 0, LEATHER, false);
            box(0.16, e, 0.02, 0.028, 0, BRASS, false);
            box(0.16, e, M * 0.5, M * 0.5, 0, LEATHER, false);
          }
          return;
        }
        cloth(
          boxD(-0.3, 0.02, 0.12, 0.19, 0.04),
          -0.3,
          0,
          0.22,
          c.map(v => mul(v, 0.75)),
          o.s + 2,
          8
        );
        oval(0.05, 0, 0.14, 0.18, LEATHER, false);
        oval(0.06, 0, 0.12, 0.155, DARK, false);
        cloth(ovalD(0.06, 0.03, 0.09, 0.1), 0.06, 0.03, 0.1, pickOf(o.s * 17, FAB), o.s, 14);
        sheet(0.36, 0.08 - o.s * 0.1, 0.4 + o.s);
        cap(0.32, -0.18, 0.4, -0.14, 0.03, pickOf(o.s * 19, FAB));
        for (const e of [-0.1, 0.1]) cap(0.19, e, 0.27, e * 1.5, 0.014, LEATHER, false);
      },
      /* Somebody who was never found: laid out as they fell, in what is left of their clothes. Gone through, they have been moved. */
      skeleton: o => {
        const w = o.s - 0.5,
          R = pickOf(o.s * 11, FAB).map(v => mul(v, 0.5));
        tex(
          ovalD(0.1, 0, 0.66, 0.34),
          0.1,
          0,
          0.66,
          (x, y, d) => (h(x / M + 900, y / M + 900) < (d > -0.12 ? 0.05 : 0.13) ? [74, 62, 47] : null),
          false
        );
        cloth(
          (x, y) => ovalD(0.32, 0, 0.27, 0.19)(x, y) + 0.035 * Math.sin(x * 26 + o.s * 9) + 0.03 * Math.sin(y * 31),
          0.32,
          0,
          0.34,
          R,
          o.s,
          9
        );
        cloth(
          (x, y) => ovalD(-0.16, 0.03, 0.2, 0.16)(x, y) + 0.03 * Math.sin(x * 22) + 0.03 * Math.sin(y * 27 + o.s),
          -0.16,
          0,
          0.26,
          R.map(v => mul(v, 0.8)),
          o.s + 1,
          9
        );
        for (let n = 0; n < 13; n++) {
          const x = 0.54 - n * 0.042,
            y = Math.sin(n * 0.3 + o.s * 4) * 0.012;
          oval(x, y, 0.02, 0.024, n % 2 ? BONE : [BONE[1], BONE[2], BONE[2]], false);
        }
        for (let n = 0; n < 7; n++) {
          const x = 0.5 - n * 0.052,
            b = 0.075 + 0.07 * Math.sin(((n + 1) / 7.5) * 3.14);
          for (const e of [-1, 1]) {
            if (o.open && e > 0 && (n === 2 || n === 4)) continue;
            cap(x, e * 0.02, x - 0.02, e * b, 0.009, BONE, false);
            cap(x - 0.02, e * b, x - 0.06, e * (b + 0.012), 0.009, [BONE[0], BONE[1], BONE[1]], false);
          }
        }
        for (const e of [-1, 1]) {
          cap(0.54, e * 0.03, 0.5, e * 0.15, 0.011, BONE, false);
          oval(0.45, e * 0.12, 0.05, 0.035, BONE);
        }
        oval(-0.02, -0.075, 0.07, 0.06, BONE);
        oval(-0.02, 0.075, 0.07, 0.06, BONE);
        oval(-0.02, 0, 0.03, 0.04, DARK, false);
        oval(-0.03, -0.075, 0.02, 0.02, [BONE[0], BONE[0], BONE[0]], false);
        oval(-0.03, 0.075, 0.02, 0.02, [BONE[0], BONE[0], BONE[0]], false);
        const arm = (e, k) => {
          const ex = 0.24 - k * 0.05,
            ey = e * (0.3 + k * 0.06),
            hx = k > 0 ? 0.02 : 0.3,
            hy = e * (0.36 - k * 0.1);
          bone(
            (0.47 + ex) / 2,
            (e * 0.16 + ey) / 2,
            Math.atan2(ey - e * 0.16, ex - 0.47),
            Math.hypot(0.47 - ex, ey - e * 0.16),
            0.013
          );
          for (const d of [-0.011, 0.011]) cap(ex, ey + d, hx, hy + d, 0.008, BONE, false);
          for (let f = 0; f < 4; f++)
            cap(hx, hy, hx + (hx > ex ? 0.07 : -0.07), hy + (f - 1.5) * 0.022, 0.006, BONE, false);
        };
        arm(-1, 1 + w);
        if (!o.open) arm(1, w > 0 ? -0.4 : 0.8);
        else {
          bone(0.3, 0.42, 0.5 + o.s, 0.26, 0.014);
          bone(0.12, 0.36, 2.4, 0.22, 0.011);
          for (let i = 0; i < 5; i++)
            oval(0.02 + h(i, o.s * 90) * 0.5, 0.34 + h(o.s * 80, i) * 0.2, 0.012, 0.012, BONE, false);
        }
        for (const e of [-1, 1]) {
          const kx = -0.4,
            ky = e * (0.12 + 0.07 * h(o.s * 60, e + 2)),
            fx = -0.78 + (e > 0 ? w * 0.16 : 0),
            fy = e * (0.1 + 0.16 * h(o.s * 50, e + 3));
          bone((kx - 0.05) / 2 - 0.02, (ky + e * 0.08) / 2, Math.atan2(ky - e * 0.08, kx + 0.05), 0.33, 0.019);
          oval(kx, ky, 0.028, 0.026, [BONE[1], BONE[2], BONE[2]]);
          cap(kx - 0.03, ky, fx, fy, 0.015, BONE);
          cap(kx - 0.03, ky + 0.025, fx, fy + 0.02, 0.007, [BONE[0], BONE[1], BONE[1]], false);
          cloth(ovalD(fx - 0.05, fy, 0.085, 0.045), fx - 0.05, fy, 0.09, LEATHER, o.s, 16);
        }
        skull(0.67, w * 0.12, o.open ? 1.1 : w * 1.2, true);
      },
      /* Somebody who did not come back up, face down. Gone through, the coat has been turned back and the pockets pulled out. */
      body: o => {
        const F = pickOf(o.s * 17, COATS),
          sp = o.s - 0.5,
          tr = pickOf(o.s * 29, [
            [
              [31, 34, 41],
              [46, 50, 60],
              [62, 67, 78]
            ],
            [
              [46, 40, 32],
              [66, 58, 46],
              [88, 78, 62]
            ],
            [
              [34, 36, 34],
              [50, 52, 49],
              [70, 72, 68]
            ]
          ]);
        tex(
          (x, y) =>
            ovalD(0.12, 0.08, 0.5, 0.36)(x, y) + 0.05 * Math.sin(x * 11 + o.s * 30) + 0.05 * Math.sin(y * 13 - x * 4),
          0.12,
          0.08,
          0.56,
          (x, y, d) => (d > -0.05 ? [44, 9, 7] : h(x / M + 300, y / M + 300) < 0.1 ? [58, 12, 10] : [30, 5, 4]),
          false
        );
        for (const e of [-1, 1]) {
          const kx = -0.42,
            ky = e * (0.13 + (e > 0 ? sp * 0.16 : 0)),
            fx = -0.76 + (e > 0 ? Math.abs(sp) * 0.14 : 0),
            fy = e * (0.14 + (e > 0 ? sp * 0.24 : 0.02));
          cap(-0.1, e * 0.09, kx, ky, 0.078, tr);
          cap(kx, ky, fx, fy, 0.06, tr);
          cap(-0.14, e * 0.06, kx, ky - e * 0.03, 0.006, [tr[0], tr[0], tr[0]], false);
          cap(kx + 0.02, ky - 0.05, kx + 0.02, ky + 0.05, 0.006, [tr[0], tr[0], tr[0]], false);
          oval(fx - 0.05, fy, 0.095, 0.05, LEATHER);
          box(
            fx - 0.115,
            fy,
            0.02,
            0.042,
            0,
            [
              [30, 20, 13],
              [38, 26, 17],
              [50, 34, 22]
            ],
            false
          );
        }
        const arm = (e, ex, ey, hx, hy) => {
          oval(hx + (hx - ex) * 0.18, hy + (hy - ey) * 0.18, 0.048, 0.042, SKIN);
          for (let f = 0; f < 3; f++)
            cap(
              hx + (hx - ex) * 0.25,
              hy + (hy - ey) * 0.25,
              hx + (hx - ex) * 0.55,
              hy + (hy - ey) * 0.55 + (f - 1) * 0.025,
              0.009,
              [SKIN[0], SKIN[1], SKIN[1]],
              false
            );
          cap(0.24, e * 0.18, ex, ey, 0.068, F);
          cap(ex, ey, hx, hy, 0.056, F);
          cap(hx - (hx - ex) * 0.12, hy - (hy - ey) * 0.12, hx, hy, 0.05, [F[0], F[0], F[1]], false);
        };
        arm(-1, 0.3, -0.36 - sp * 0.1, 0.52, -0.4 - sp * 0.2);
        arm(1, 0.12, 0.34, 0.34, 0.4 + sp * 0.1);
        cloth(
          (x, y) => {
            const k = Math.max(0, Math.min(1, (x + 0.34) / 0.66));
            return Math.max(Math.abs(y) - (0.24 - 0.02 * k + 0.03 * Math.sin(x * 9 + o.s * 8)), Math.abs(x) - 0.33);
          },
          0,
          0,
          0.42,
          F,
          o.s,
          6
        );
        cap(0.28, -0.15, 0.28, 0.15, 0.05, F);
        cap(-0.32, 0, -0.04, 0, 0.006, [F[0], F[0], F[0]], false);
        box(-0.02, 0, 0.025, 0.22, 0, [F[0], F[0], F[1]], false);
        for (const e of [-0.06, 0.06]) nail(-0.02, e, BRASS);
        cap(0.32, -0.1, 0.32, 0.1, 0.03, [F[1], F[2], F[2]]);
        const hair = pickOf(o.s * 23, [
          [
            [30, 22, 18],
            [46, 35, 27],
            [66, 51, 39]
          ],
          [
            [84, 66, 40],
            [120, 96, 60],
            [156, 128, 84]
          ],
          [
            [16, 14, 14],
            [27, 25, 25],
            [44, 41, 41]
          ],
          [
            [88, 84, 80],
            [122, 118, 112],
            [156, 152, 144]
          ]
        ]);
        oval(0.45, 0.085, 0.025, 0.03, SKIN);
        tex(
          ovalD(0.43, 0, 0.115, 0.1),
          0.43,
          0,
          0.115,
          (x, y) =>
            hair[
              (x => (x < 0.3 ? 0 : x > 0.72 ? 2 : 1))(
                h(Math.atan2(y, x - 0.41) * 9, Math.hypot(x - 0.41, y) * 40 + o.s * 9)
              )
            ]
        );
        oval(0.39, 0, 0.02, 0.02, [hair[0], hair[0], hair[0]], false);
        if (o.open) {
          cloth(
            boxD(-0.12, 0.28, 0.17, 0.1, 0.03),
            -0.12,
            0.28,
            0.2,
            F.map(v => mul(v, 1.2)),
            o.s + 2,
            9
          );
          cloth(
            boxD(-0.1, 0.25, 0.13, 0.06, 0.02),
            -0.1,
            0.25,
            0.15,
            LINEN.map(v => mul(v, 0.8)),
            o.s,
            12
          );
          cap(-0.2, -0.22, -0.16, -0.31, 0.035, LINEN);
          sheet(0.06, 0.52, 1 + o.s, 0.06, 0.045);
          cap(-0.04, 0.46, -0.04, 0.46, 0.02, BRASS, false);
        }
      },
      /* A heap people have left: tied bags with the light on their creases, a box gone soft, tins, bottles, paper. */
      trash: o => {
        tex(
          (x, y) => ovalD(0, 0, 0.58, 0.52)(x, y) + 0.06 * Math.sin(x * 14 + o.s * 30) + 0.06 * Math.sin(y * 15),
          0,
          0,
          0.6,
          (x, y, d) => (h(x / M + 700, y / M + 700 + o.s * 60) < (d > -0.14 ? 0.06 : 0.3) ? [58, 47, 34] : null),
          false
        );
        scatter(
          o,
          3,
          (a, r) => sheet(Math.cos(a) * (0.42 + r * 0.14), Math.sin(a) * (0.42 + r * 0.14), a * 2, 0.07, 0.05),
          40
        );
        if (o.s > 0.35) {
          const x = -0.28,
            y = 0.2;
          rbox(x + M, y + M, 0.2, 0.16, 0, 0.3, SH, false);
          rbox(x, y, 0.2, 0.16, 0.01, 0.3, [
            [88, 66, 42],
            [122, 94, 62],
            [154, 124, 86]
          ]);
          rbox(
            x,
            y,
            0.15,
            0.11,
            0,
            0.3,
            [
              [40, 28, 18],
              [54, 39, 26],
              [70, 52, 34]
            ],
            false
          );
          rbox(x + 0.2, y + 0.2, 0.12, 0.07, 0, 0.9, [
            [80, 60, 38],
            [112, 86, 56],
            [142, 114, 78]
          ]);
          sheet(x + 0.02, y - 0.02, 1.1, 0.06, 0.05);
        }
        scatter(o, 4 + Math.floor(o.s * 2.9), (a, r, i) =>
          tied(
            Math.cos(a) * r * 0.34 + 0.05,
            Math.sin(a) * r * 0.3 - 0.05,
            0.23 + 0.07 * h(i, 9),
            0.2 + 0.06 * h(i, 8),
            pickOf(o.s * 9 + i, SACK),
            o.s + i
          )
        );
        scatter(
          o,
          5,
          (a, r, i) => tin(Math.cos(a) * (0.38 + r * 0.2), Math.sin(a) * (0.36 + r * 0.18), a * 3, o.s + i * 0.13),
          20
        );
        scatter(o, 2, (a, r) => bottle(Math.cos(a) * 0.4, Math.sin(a) * 0.38, a + 1.3), 60);
        if (o.s > 0.6) {
          const x = 0.2,
            y = 0.34;
          cap(x, y, x + 0.13, y + 0.06, 0.035, LEATHER);
          cap(x + 0.1, y + 0.03, x + 0.13, y + 0.06, 0.042, [LEATHER[1], LEATHER[2], LEATHER[2]]);
        }
        // gone through: the bags split open and what was in them pulled out round the heap
        if (o.open) {
          scatter(
            o,
            3,
            (a, r) => {
              const x = Math.cos(a) * r * 0.3 + 0.05,
                y = Math.sin(a) * r * 0.26 - 0.05;
              tex(
                (u, v) => ovalD(x, y, 0.07, 0.045)(u, v) + 0.02 * Math.sin(u * 60 + v * 40),
                x,
                y,
                0.08,
                () => DARK[0]
              );
            },
            7
          );
          scatter(
            o,
            6,
            (a, r, i) =>
              i % 2
                ? sheet(Math.cos(a) * (0.62 + r * 0.2), Math.sin(a) * (0.58 + r * 0.18), a * 2.3, 0.06, 0.045)
                : tin(Math.cos(a) * (0.6 + r * 0.2), Math.sin(a) * (0.56 + r * 0.2), a * 5, o.s + i * 0.21),
            90
          );
        }
        if (o.open)
          scatter(
            o,
            4,
            (a, r, i) =>
              cloth(
                ovalD(Math.cos(a) * 0.5, Math.sin(a) * 0.46, 0.09, 0.06),
                Math.cos(a) * 0.5,
                Math.sin(a) * 0.46,
                0.1,
                pickOf(o.s * 5 + i, FAB),
                o.s + i,
                14
              ),
            80
          );
      },
      /* An oil drum: two rolled hoops, a bung, rust come through the paint, and what has run out of it. */
      barrel: o => {
        const c = pickOf(o.s * 31, [
          RUST,
          [
            [34, 52, 60],
            [50, 76, 86],
            [78, 108, 116]
          ],
          [
            [62, 60, 34],
            [92, 88, 50],
            [126, 120, 74]
          ]
        ]);
        oval(M, M, 0.31, 0.31, SH, false);
        oval(0, 0, 0.31, 0.31, c);
        tex(ovalD(0, 0, 0.265, 0.265), 0, 0, 0.265, (x, y) => {
          const n = h(Math.floor(x / 0.06) + 40, Math.floor(y / 0.06) + o.s * 80),
            g = h(x / M + 80, y / M + 80),
            l = x * -0.5 + y * -0.86;
          return g + n > 1.42 ? RUST[g > 0.85 ? 2 : 1] : mul(c[l > 0.12 ? 2 : l < -0.1 ? 0 : 1], 0.86);
        });
        ring(0, 0, 0.27, 0.012, [c[2], c[2], c[2]]);
        ring(0, 0, 0.245, 0.01, [mul(c[0], 0.6), mul(c[0], 0.6), mul(c[0], 0.6)]);
        oval(0.13, 0.09, 0.042, 0.042, IRON);
        oval(0.13, 0.09, 0.02, 0.02, o.open ? DARK : BRASS, false);
        oval(-0.12, -0.12, 0.02, 0.02, IRON, false);
        for (let i = 0; i < 3; i++) {
          const a = 0.4 + i * 0.25;
          cap(
            Math.cos(a) * 0.18,
            Math.sin(a) * 0.18,
            Math.cos(a) * 0.25,
            Math.sin(a) * 0.25,
            0.008,
            [DARK[1], DARK[1], DARK[2]],
            false
          );
        }
        if (o.open) {
          oval(0, 0, 0.25, 0.25, DARK);
          tex(ovalD(0, 0, 0.23, 0.23), 0, 0, 0.23, (x, y) =>
            Math.sin(Math.hypot(x + 0.05, y) * 70 + o.s * 9) > 0.75 ? [40, 48, 48] : [18, 22, 22]
          );
          oval(
            0.34,
            0.22,
            0.24,
            0.24,
            c.map(v => mul(v, 0.8))
          );
          ring(0.34, 0.22, 0.2, 0.01, [c[0], c[0], c[0]]);
        }
      },
      /* A quarryman's bucket. Gone through, it is tipped on its side and what was in it is spilt across the floor. */
      bucket: o => {
        if (o.open) {
          const g =
            o.s > 0.5
              ? [
                  [34, 46, 48],
                  [52, 66, 68],
                  [74, 90, 92]
                ]
              : [
                  [82, 74, 60],
                  [112, 104, 88],
                  [140, 132, 114]
                ];
          tex(
            (x, y) => ovalD(0.2, 0.03, 0.2, 0.13)(x, y) + 0.03 * Math.sin(x * 30 + o.s * 9) + 0.025 * Math.sin(y * 34),
            0.2,
            0.03,
            0.24,
            (x, y) => mul(g[h(x / M + 31, y / M + 17) < 0.3 ? 2 : 1], 0.85)
          );
          const half = x => 0.1 + 0.04 * Math.max(0, Math.min(1, (x + 0.17) / 0.26)),
            pail = (x, y) => Math.max(Math.abs(y) - half(x), Math.abs(x + 0.04) - 0.13);
          tex(
            (x, y) => pail(x - M, y - M),
            -0.04,
            0,
            0.2,
            () => SH[0],
            false
          );
          tex(pail, -0.04, 0, 0.2, (x, y, d) => {
            const v = y / half(x),
              g = h(x / M + 9, y / M + 3);
            return d > -M
              ? STEEL[0]
              : mul(
                  STEEL[v < -0.45 ? 2 : v > 0.5 ? 0 : 1],
                  (0.62 + 0.1 * g) * (Math.abs(x + 0.1) < M * 0.7 || Math.abs(x - 0.02) < M * 0.7 ? 0.75 : 1)
                );
          });
          oval(0.09, 0, 0.03, 0.14, IRON);
          oval(0.095, 0, 0.02, 0.12, DARK, false);
          cap(-0.17, -0.13, -0.17, 0.13, 0.009, IRON, false);
          cap(-0.17, 0.13, -0.26, 0.1, 0.009, IRON, false);
          return;
        }
        oval(M, M, 0.15, 0.15, SH, false);
        oval(0, 0, 0.15, 0.15, STEEL);
        oval(0, 0, 0.118, 0.118, DARK);
        if (o.s > 0.5) {
          tex(ovalD(0, 0, 0.1, 0.1), 0, 0, 0.1, (x, y) => (x + y < -0.06 ? [62, 80, 84] : [22, 32, 36]));
        } else {
          tex(ovalD(0.01, 0.01, 0.1, 0.1), 0, 0, 0.1, (x, y) =>
            h(x / M + 5, y / M + 9) < 0.4 ? [112, 104, 88] : [82, 74, 60]
          );
        }
        cap(-0.14, -0.03, -0.06, -0.19, 0.009, IRON, false);
        cap(-0.06, -0.19, 0.1, -0.17, 0.009, IRON, false);
        cap(0.1, -0.17, 0.14, -0.04, 0.009, IRON, false);
        cap(-0.02, -0.19, 0.05, -0.185, 0.016, OAK, false);
      },
      /* The Ankou's cart (mobs.js, batch 3) is drawn by the view as it goes; here, for the pack's pictures and the test,
         it is the quarry tub's shape. */
      ankou: o => T.cart(o),
      /* A quarry tub on its rails, riveted round the rim, with stone in it. */
      cart: o => {
        for (let n = -6; n <= 6; n++)
          boards(
            n * 0.22,
            0,
            0.045,
            0.42,
            0,
            OAK.map(v => mul(v, 0.7)),
            0.5,
            o.s + n,
            true
          );
        for (const e of [-1, 1]) {
          cap(-1.4, e * 0.32, 1.4, e * 0.32, 0.02, RUST);
          cap(-1.4, e * 0.32 - 0.008, 1.4, e * 0.32 - 0.008, 0.007, STEEL, false);
        }
        for (const a of [-1, 1])
          for (const b of [-1, 1]) {
            box(a * 0.4, b * 0.37, 0.13, 0.045, 0.02, IRON);
          }
        box(M * 0.7, M * 0.7, 0.63, 0.39, 0.05, SH, false);
        box(0, 0, 0.62, 0.38, 0.04, RUST);
        for (let n = -7; n <= 7; n++) for (const e of [-1, 1]) nail(n * 0.08, e * 0.345, RUST);
        for (let n = -3; n <= 3; n++) for (const e of [-1, 1]) nail(e * 0.585, n * 0.09, RUST);
        box(0, 0, 0.54, 0.3, 0.03, DARK);
        tex(boxD(0, 0, 0.52, 0.28, 0.03), 0, 0, 0.6, (x, y, d) =>
          d > -0.06 ? DARK[1] : h(x / M, y / M + o.s * 40) < 0.25 ? [76, 64, 48] : [48, 39, 29]
        );
        scatter(o, o.open ? 4 : 13, (a, r, i) => {
          const z = 0.03 + 0.05 * h(i, o.s * 99);
          rbox(Math.cos(a) * r * 0.4, Math.sin(a) * r * 0.18, z, z * 0.8, z * 0.3, a, [
            [92, 80, 62],
            [136, 122, 98],
            [178, 164, 136]
          ]);
        });
        if (o.open)
          scatter(
            o,
            10,
            (a, r, i) => {
              const z = 0.03 + 0.05 * h(i, o.s * 77);
              rbox(Math.cos(a) * r * 0.5, 0.52 + Math.abs(Math.sin(a)) * r * 0.22, z, z * 0.8, z * 0.3, a, [
                [92, 80, 62],
                [136, 122, 98],
                [178, 164, 136]
              ]);
            },
            30
          );
        for (const e of [-1, 1]) {
          box(e * 0.67, 0, 0.05, 0.035, 0.01, IRON);
          ring(e * 0.74, 0, 0.035, 0.01, IRON);
        }
      },
      mattress: o => {
        const F = pickOf(o.s * 7, [
          [
            [104, 94, 80],
            [140, 128, 110],
            [170, 158, 138]
          ],
          [
            [88, 92, 98],
            [120, 124, 130],
            [150, 154, 158]
          ],
          [
            [112, 96, 70],
            [146, 126, 96],
            [176, 156, 124]
          ]
        ]);
        box(M * 0.7, M * 0.7, 0.985, 0.455, 0.06, SH, false);
        tex(boxD(0, 0, 0.98, 0.45, 0.07), 0, 0, 1.08, (x, y, d) => {
          if (d > -M * 1.4) return F[0];
          const st = Math.floor((y + 9) / 0.058) % 3 === 0,
            q = Math.hypot(((x + 9) % 0.26) - 0.13, ((y + 9) % 0.2) - 0.1),
            stain = Math.sin(x * 3 + o.s * 30) + Math.sin(y * 5 - x * 2 + o.s * 11);
          const c =
            q < M * 0.8
              ? F[0]
              : q < 0.05
                ? F[0]
                : st
                  ? [F[1][0] * 0.72, F[1][1] * 0.72, F[1][2] * 0.9]
                  : F[q > 0.11 ? 2 : 1];
          return mul(c, (stain > 1.1 ? 0.74 : 1) * (0.94 + 0.1 * h(x / M + 99, y / M + 99)));
        });
        cap(-0.93, -0.415, 0.93, -0.415, 0.006, [F[0], F[0], F[0]], false);
        for (const e of [-0.45, 0.45]) cap(e - 0.07, 0.462, e + 0.07, 0.462, 0.009, [F[0], F[0], F[1]], false);
        cloth(boxD(0.7, (o.s - 0.5) * 0.16, 0.17, 0.25, 0.08), 0.7, 0, 0.3, LINEN, o.s, 8);
        if (o.s > 0.5)
          cloth(
            (x, y) =>
              Math.max(
                Math.abs(y - 0.05) - 0.43 + 0.04 * Math.sin(x * 8),
                Math.abs(x + 0.45) - 0.42 + 0.05 * Math.sin(y * 9 + o.s * 9)
              ),
            -0.45,
            0.05,
            0.62,
            pickOf(o.s * 41, FAB),
            o.s,
            5
          );
        if (o.s < 0.25) {
          for (let i = 0; i < 3; i++) ring(-0.4 + i * 0.03, 0.1, 0.05 + i * 0.02, 0.007, IRON);
        }
        // gone through: slit along its middle, the stuffing pulled out of it and left in tufts
        if (o.open) {
          cap(-0.55, -0.02, 0.45, 0.03, 0.028, DARK, false);
          for (let i = 0; i < 14; i++) {
            const x = -0.52 + i * 0.073 + 0.02 * h(i, o.s * 9),
              y = 0.005 + 0.05 * (h(o.s * 7, i) - 0.5);
            oval(x, y, 0.032 + 0.02 * h(i, 3), 0.026, [
              [150, 140, 118],
              [190, 180, 156],
              [222, 214, 192]
            ]);
          }
          scatter(
            o,
            5,
            (a, r) =>
              oval(Math.cos(a) * (0.4 + r * 0.5), 0.5 + Math.abs(Math.sin(a)) * 0.12, 0.04, 0.03, [
                [150, 140, 118],
                [190, 180, 156],
                [222, 214, 192]
              ]),
            40
          );
        }
      },
      sleepingbag: o => {
        const F = pickOf(o.s * 3, FAB),
          G = pickOf(o.s * 13 + 1, FAB).map(v => mul(v, 0.8));
        const D = (x, y) =>
          Math.max(
            Math.abs(y) -
              (x < 0.5
                ? 0.2 + 0.1 * Math.min(1, (x + 0.9) / 0.7)
                : 0.3 * Math.sqrt(Math.max(0, 1 - ((x - 0.5) / 0.42) ** 2))),
            Math.abs(x) - 0.9
          );
        tex(
          (x, y) => D(x - M, y - M),
          0,
          0,
          1,
          () => SH[0]
        );
        tex(D, 0, 0, 1, (x, y, d) => {
          const b = ((x + 9) % 0.17) / 0.17;
          return d > -M * 1.3 ? F[0] : F[b < 0.12 ? 0 : b < 0.5 ? 2 : b > 0.86 ? 0 : 1];
        });
        cap(-0.75, -0.17, 0.45, -0.25, 0.009, STEEL, false);
        cloth(ovalD(0.56, 0.02, 0.24, 0.2), 0.56, 0, 0.25, G, o.s, 9);
        oval(0.6, 0.02, 0.15, 0.13, DARK, false);
        cloth(
          ovalD(0.6, 0.02, 0.12, 0.09),
          0.6,
          0,
          0.12,
          LINEN.map(v => mul(v, 0.85)),
          o.s,
          12
        );
        // gone through: unzipped down its side and the top turned back, the lining showing
        if (o.open) {
          const L = [
            [96, 30, 26],
            [134, 46, 40],
            [168, 74, 62]
          ];
          tex(
            (x, y) => Math.max(Math.abs(y + 0.02) - 0.19, Math.abs(x + 0.2) - 0.5),
            -0.2,
            0,
            0.55,
            (x, y) => mul(L[Math.sin(x * 40) > 0.7 ? 2 : 1], 0.9 + 0.1 * h(x / M, y / M))
          );
          cloth(
            boxD(-0.2, -0.3, 0.5, 0.1, 0.04),
            -0.2,
            -0.3,
            0.52,
            F.map(v => mul(v, 0.85)),
            o.s + 3,
            9
          );
          cap(-0.7, -0.2, 0.3, -0.2, 0.011, STEEL, false);
        }
      },
      helmet: o => {
        const c =
          o.s > 0.5
            ? [
                [142, 112, 22],
                [194, 162, 44],
                [236, 212, 112]
              ]
            : [
                [40, 54, 36],
                [60, 78, 52],
                [92, 110, 78]
              ];
        oval(M, M, 0.15, 0.125, SH, false);
        oval(
          0.02,
          0,
          0.155,
          0.12,
          c.map(v => mul(v, 0.75))
        );
        oval(-0.01, 0, 0.125, 0.112, c);
        oval(-0.05, -0.04, 0.05, 0.04, [c[2], c[2], c[2]], false);
        for (const e of [-0.04, 0, 0.04]) cap(-0.1, e, 0.07, e, 0.005, [c[0], c[0], c[0]], false);
        if (o.s > 0.5) {
          oval(0.11, 0, 0.038, 0.036, STEEL);
          oval(
            0.12,
            0,
            0.019,
            0.018,
            [
              [210, 206, 170],
              [238, 236, 206],
              [255, 252, 230]
            ],
            false
          );
          cap(0.08, 0.02, -0.12, 0.07, 0.007, DARK, false);
        } else {
          cap(-0.1, -0.1, -0.2, -0.02, 0.009, LEATHER, false);
          cap(-0.2, -0.02, -0.1, 0.1, 0.009, LEATHER, false);
        }
        if (o.s % 0.3 > 0.22) cap(-0.02, 0.05, 0.05, 0.02, 0.008, RUST, false);
      },
      // the third gravedigger, lying whole among the cellar's heaps (crown.js `mirror` sets `whole`; Ric, 2026-12-04)
      bones: o =>
        o.whole
          ? T.skeleton(o)
          : scatter(o, 8 + Math.floor(o.s * 7), (a, r, i) => {
              const x = Math.cos(a) * r * 0.55,
                y = Math.sin(a) * r * 0.55;
              if (i % 5 === 2) skull(x, y, a * 3, h(i, 4) < 0.4);
              else if (i % 5 === 4) {
                for (let n = 0; n < 3; n++) cap(x + n * 0.04, y, x + n * 0.04 + 0.05, y + 0.13, 0.009, BONE, false);
              } else {
                const L = 0.18 + 0.2 * h(i, 6);
                rbox(x + M, y + M, L * 0.45, 0.015, 0, h(i, 5) * 6.28, SH, false);
                bone(x, y, h(i, 5) * 6.28, L, 0.018);
              }
            }),
      skull: o => {
        oval(M, M, 0.1, 0.09, SH, false);
        skull(0, 0, 0, o.s > 0.4);
      },
      // the gravediggers' cellar's heaps (crown.js) are bones like any others
      heap: o => T.skeleton(o)
    };
    return T;
  }

  /* ---- what is seen when one is opened ----  on a coarse grid, like the pack. `w` and `t` are the panel and the edge
     left round the places. */
  const hex = c => `rgb(${c[0] | 0},${c[1] | 0},${c[2] | 0})`;
  function brush(c) {
    const x = c.getContext("2d");
    return (a, b, u, v, col) => {
      x.fillStyle = Array.isArray(col) ? hex(col) : col;
      x.fillRect(Math.round(a), Math.round(b), Math.round(u), Math.round(v));
    };
  }
  const grainy = (r, x0, y0, w, hh, f) => {
    for (let j = 0; j < hh; j++) for (let i = 0; i < w; i++) r(x0 + i, y0 + j, 1, 1, f(i, j));
  };
  const wood = (c, bw, s, across) => (i, j) => {
    const u = across ? i : j,
      v = across ? j : i,
      n = Math.floor(u / bw),
      f = u - n * bw;
    if (!f) return mul(c[0], 0.45);
    const g = h(u * 3 + n, Math.floor(v / 7) + s * 70 + h(u, 4) * 5);
    return mul(c[f === 1 ? 2 : g < 0.14 ? 0 : g > 0.9 ? 2 : 1], 0.82 + 0.26 * h(n, s * 50 + Math.floor(v / 60)));
  };
  const weave = (c, s) => (i, j) => {
    const k = Math.sin(i * 0.11 + j * 0.06 + s * 9) + Math.sin(j * 0.13 - i * 0.04);
    return mul(c[k > 1.1 ? 2 : k < -1 ? 0 : 1], ((i + j) % 2 ? 0.93 : 1.03) * (0.96 + 0.08 * h(i, j)));
  };
  /* A skull, face on, 14 by 13 pixels at scale k, and the knob end of a long bone, 5 by 4: the Innocents wall's pieces. */
  const WALL = typeof Image === "function" ? Object.assign(new Image(), { src: "draw/skull-wall.webp" }) : null; // index.html is the page, so this is its path
  const BN = [
      [118, 98, 68],
      [172, 148, 104],
      [212, 194, 148]
    ],
    HOLE = [18, 13, 9];
  function skull(r, x, y, k, sh) {
    const P = (a, b, u, v, c) => r(x + a * k, y + b * k, u * k, v * k, c),
      b = BN.map(c => mul(c, sh));
    P(3, 0, 8, 1, b[1]);
    P(1, 1, 12, 1, b[1]);
    P(0, 2, 14, 6, b[1]);
    P(1, 8, 12, 1, b[1]);
    P(3, 9, 8, 3, b[0]);
    P(3, 1, 5, 1, b[2]);
    P(1, 2, 4, 2, b[2]);
    P(11, 3, 3, 5, b[0]);
    P(2, 4, 4, 3, HOLE);
    P(8, 4, 4, 3, HOLE);
    P(6, 7, 2, 2, HOLE);
    for (let q = 0; q < 4; q++) P(4 + q * 2, 10, 1, 1, HOLE);
  }
  function boneEnd(r, x, y, sh) {
    const b = BN.map(c => mul(c, sh));
    r(x, y, 5, 4, b[1]);
    r(x, y, 5, 1, b[2]);
    r(x + 4, y + 1, 1, 3, b[0]);
    r(x + 2, y + 2, 1, 1, HOLE);
  }
  const PANEL = {
    // the slot in the Innocents wall has no panel of its own: page/page.css puts the skull wall's art behind it
    chest: {
      edge: [12, 30, 12, 14],
      draw: (r, w, t) => {
        const c = [
          [40, 25, 15],
          [58, 37, 22],
          [78, 52, 32]
        ];
        grainy(r, 0, 0, w, t, wood(c, 13, 2));
        for (const a of [0, w - 10])
          grainy(
            r,
            a,
            0,
            10,
            t,
            wood(
              [
                [34, 21, 13],
                [50, 32, 19],
                [68, 45, 28]
              ],
              5,
              5,
              true
            )
          );
        grainy(
          r,
          10,
          26,
          w - 20,
          t - 36,
          weave(
            [
              [30, 12, 12],
              [42, 17, 16],
              [54, 24, 21]
            ],
            0.4
          )
        );
        r(10, 26, w - 20, 3, [14, 8, 5]);
        r(10, 26, 2, t - 36, [18, 10, 7]);
        r(w - 12, 26, 2, t - 36, [60, 30, 26]);
        for (const a of [0, w - 12])
          for (const b of [0, t - 10]) {
            r(a, b, 12, 10, IRON[0]);
            r(a, b, 12, 2, IRON[1]);
            r(a + 3, b + 4, 2, 2, IRON[2]);
            r(a + 8, b + 4, 2, 2, IRON[2]);
          }
        const m = (w / 2) | 0;
        r(m - 9, t - 12, 18, 12, IRON[0]);
        r(m - 6, t - 10, 12, 9, BRASS[0]);
        r(m - 5, t - 10, 10, 7, BRASS[1]);
        r(m - 5, t - 10, 10, 1, BRASS[2]);
        r(m - 1, t - 8, 2, 4, DARK[0]);
      }
    },
    // the tutorial's kitchen cabinet (page/tutorial.js): pale boards and a shelf, plates stood along the back of it
    cabinet: {
      edge: [11, 30, 11, 12],
      draw: (r, w, t) => {
        const c = [
          [96, 70, 44],
          [118, 88, 57],
          [138, 106, 70]
        ];
        grainy(r, 0, 0, w, t, wood(c, 14, 5));
        r(0, 0, w, 4, mul(c[0], 0.6));
        r(0, 0, 4, t, mul(c[0], 0.7));
        r(w - 4, 0, 4, t, mul(c[0], 0.6));
        for (let x = w - 24; x > w * 0.6; x -= 21) {
          r(x, 7, 16, 15, mul(STEEL[0], 0.7));
          r(x + 1, 8, 14, 13, [206, 204, 194]);
          r(x + 4, 11, 8, 7, [186, 184, 176]);
        }
        r(0, 24, w, 2, c[2]);
        r(0, 26, w, 3, mul(c[0], 0.5));
      }
    },
    // and his nightstand's drawer: plain oak, a handkerchief at the back
    stand: {
      edge: [11, 30, 11, 12],
      draw: (r, w, t) => {
        const c = [
          [84, 56, 32],
          [108, 74, 44],
          [130, 94, 58]
        ];
        grainy(r, 0, 0, w, t, wood(c, 14, 5));
        r(0, 0, w, 4, mul(c[0], 0.6));
        r(0, 0, 4, t, mul(c[0], 0.7));
        r(w - 4, 0, 4, t, mul(c[0], 0.6));
        r(w - 34, 7, 22, 13, [198, 194, 184]);
        r(w - 32, 9, 18, 9, [214, 210, 200]);
        r(w - 34, 13, 22, 1, [176, 172, 164]);
        r(0, 24, w, 2, c[2]);
        r(0, 26, w, 3, mul(c[0], 0.5));
      }
    },
    crate: {
      edge: [11, 30, 11, 12],
      draw: (r, w, t) => {
        const c = [
          [60, 46, 29],
          [82, 64, 41],
          [104, 84, 56]
        ];
        grainy(
          r,
          0,
          0,
          w,
          t,
          wood(
            c.map(v => mul(v, 0.72)),
            12,
            3
          )
        );
        for (const a of [0, w - 9])
          grainy(
            r,
            a,
            0,
            9,
            t,
            wood(
              c.map(v => mul(v, 0.85)),
              9,
              6,
              true
            )
          );
        r(9, 26, w - 18, t - 35, [20, 14, 9]);
        for (let i = 0; i < (w * t) / 22; i++) {
          const a = 10 + h(i, 1) * (w - 24),
            b = 27 + h(i, 2) * (t - 40),
            L = 4 + h(i, 3) * 8,
            up = h(i, 4) < 0.5;
          for (let k = 0; k < L; k++)
            r(a + k * 0.8, b + (up ? -k : k) * 0.35, 1, 1, mul(STRAW[Math.floor(h(i, 5) * 3)], 0.5));
        }
        for (const a of [3, w - 6])
          for (let b = 6; b < t; b += 24) {
            r(a, b, 2, 2, [40, 34, 30]);
            r(a, b, 1, 1, [130, 122, 112]);
          }
      }
    },
    bag: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        const c = [
          [62, 54, 38],
          [70, 61, 43],
          [78, 69, 50]
        ];
        grainy(r, 0, 0, w, t, weave(c, 0.2));
        for (let i = 4; i < w - 4; i += 5) {
          r(i, 3, 3, 1, [150, 132, 92]);
          r(i, t - 4, 3, 1, [150, 132, 92]);
        }
        for (let j = 6; j < t - 4; j += 5) {
          r(3, j, 1, 3, [150, 132, 92]);
          r(w - 4, j, 1, 3, [150, 132, 92]);
        }
        grainy(
          r,
          9,
          26,
          w - 18,
          t - 34,
          weave(
            [
              [22, 20, 15],
              [30, 27, 20],
              [38, 34, 26]
            ],
            0.7
          )
        );
        r(9, 26, w - 18, 2, [12, 10, 7]);
        for (const a of [(w * 0.8) | 0]) {
          r(a, 0, 9, 22, LEATHER[0]);
          r(a + 1, 0, 7, 22, LEATHER[1]);
          r(a - 2, 12, 13, 9, BRASS[0]);
          r(a - 1, 13, 11, 7, BRASS[1]);
          r(a + 1, 15, 7, 3, LEATHER[0]);
          r(a + 4, 13, 1, 7, BRASS[2]);
        }
      }
    },
    body: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        const c = [
          [32, 34, 40],
          [42, 45, 52],
          [54, 57, 65]
        ];
        grainy(r, 0, 0, w, t, (i, j) =>
          mul(weave(c, 0.5)(i, j), (i + j) % 6 === 0 || (i - j + 600) % 7 === 0 ? 1.16 : 1)
        );
        for (let j = 24; j < t; j++) {
          const a = w / 2 - 2;
          r(a, j, 1, 1, [16, 17, 20]);
          r(a + 1, j, 1, 1, [70, 74, 84]);
        }
        for (let k = 0; k < 24; k++) {
          r(w / 2 - 2 - k * 0.8, 24 - k, 2, 1, [18, 19, 23]);
          r(w / 2 + k * 0.8, 24 - k, 2, 1, [18, 19, 23]);
        }
        for (let i = 0; i < 260; i++) {
          const a = h(i, 1) * 6.28,
            q = Math.sqrt(h(i, 2)) * 24;
          r(w - 14 + Math.cos(a) * q, t - 8 + Math.sin(a) * q * 0.8, 2, 2, h(i, 3) < 0.3 ? [64, 14, 11] : [44, 9, 8]);
        }
      }
    },
    skeleton: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        grainy(r, 0, 0, w, t, (i, j) => {
          const g = h(i, j),
            k = Math.sin(i * 0.09 + 2) + Math.sin(j * 0.12 + i * 0.03);
          return mul(
            g < 0.06 ? [88, 76, 58] : g > 0.95 ? [28, 22, 16] : [34, 28, 21],
            k > 0.9 ? 1.12 : k < -0.9 ? 0.84 : 1
          );
        });
        for (let i = 0; i < 18; i++) {
          const a = h(i, 8) * w,
            b = h(i, 9) * t,
            z = 2 + h(i, 7) * 4;
          r(a, b, z, z * 0.7, [34, 28, 20]);
          r(a, b, z - 1, z * 0.7 - 1, [104, 92, 72]);
        }
        for (let k = 0; k < 4; k++)
          for (let i = 0; i < 22; i++) {
            const b = 8 + k * 5 + Math.sin((i / 22) * 3.1) * -5,
              a = w - 46 + i;
            r(a, b, 1, 3, [26, 20, 14]);
            r(a, b, 1, 2, BONE[i < 4 ? 0 : 1]);
          }
        r(w - 22, 4, 4, 24, [26, 20, 14]);
        for (let j = 4; j < 27; j += 4) {
          r(w - 22, j, 4, 3, BONE[1]);
          r(w - 22, j, 4, 1, BONE[2]);
        }
      }
    },
    /* the containers added 2026-12-01 */
    barrel: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        const cx = w / 2,
          cy = t / 2 + 8,
          R = Math.min(w, t) / 2;
        grainy(r, 0, 0, w, t, (i, j) => {
          const d = Math.hypot(i - cx, j - cy) / R,
            g = h(i >> 1, j >> 1);
          if (d > 0.98) return g < 0.3 ? RUST[0] : [48, 30, 20];
          if (d > 0.9) return mul(RUST[g < 0.4 ? 1 : 0], 1.1 - d * 0.3);
          const ring = Math.sin(d * 34) > 0.8;
          return mul(ring ? [40, 34, 30] : g > 0.9 ? [56, 36, 24] : [22, 18, 16], 0.7 + 0.5 * (1 - d));
        });
        for (let k = 0; k < 60; k++) {
          const a = h(k, 7) * 6.28,
            q = R * (0.92 + 0.05 * h(k, 8));
          r(cx + Math.cos(a) * q, cy + Math.sin(a) * q, 2, 2, RUST[2]);
        }
      }
    },
    bucket: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        const cx = w / 2,
          cy = t / 2 + 8,
          R = Math.min(w, t) / 2;
        grainy(r, 0, 0, w, t, (i, j) => {
          const d = Math.hypot(i - cx, j - cy) / R,
            g = h(i, j);
          if (d > 0.95) return mul(STEEL[1], 0.8 + 0.2 * g);
          if (d > 0.86) return mul(STEEL[Math.sin(Math.atan2(j - cy, i - cx) * 5) > 0 ? 1 : 0], 0.9);
          return mul(g < 0.2 ? [128, 120, 102] : [74, 68, 58], 0.8 + 0.35 * (1 - d));
        });
        r(4, 4, w - 8, 3, IRON[1]);
        for (let k = 0; k < 40; k++)
          r(cx + (h(k, 1) - 0.5) * R * 1.2, cy + (h(k, 2) - 0.5) * R * 1.2, 3, 2, [196, 190, 170]);
      }
    },
    cart: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        grainy(r, 0, 0, w, t, (i, j) => {
          const g = h(i >> 1, j >> 1),
            seam = i % 40 < 2 || j % 36 < 2;
          return mul(seam ? RUST[0] : RUST[g < 0.2 ? 2 : 1], 0.6 + 0.3 * h(i >> 3, j >> 3));
        });
        for (let a = 6; a < w; a += 12)
          for (const b of [4, t - 6]) {
            r(a, b, 3, 3, [34, 22, 16]);
            r(a, b, 2, 2, RUST[2]);
          }
        grainy(r, 10, 26, w - 20, t - 34, (i, j) =>
          mul(h(i, j) < 0.3 ? [92, 80, 62] : [56, 47, 36], 0.9 + 0.2 * h(i >> 2, j >> 2))
        );
        for (let k = 0; k < 26; k++) {
          const a = 12 + h(k, 3) * (w - 30),
            b = 28 + h(k, 4) * (t - 42),
            z = 3 + h(k, 5) * 6;
          r(a, b, z, z * 0.8, [40, 34, 26]);
          r(a, b, z - 1, z * 0.8 - 1, [136, 122, 98]);
          r(a, b, z - 2, 1, [178, 164, 136]);
        }
      }
    },
    trash: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        grainy(r, 0, 0, w, t, (i, j) => {
          const k = Math.sin(i * 0.2 + Math.sin(j * 0.07) * 3) + Math.sin(j * 0.17 - i * 0.05);
          return k > 1.4 ? [70, 72, 78] : k > 0.9 ? [40, 41, 45] : k < -1.2 ? [8, 8, 9] : [20, 20, 22];
        });
        for (let k = 0; k < 8; k++) {
          const a = 14 + h(k, 6) * (w - 40),
            b = 30 + h(k, 7) * (t - 48);
          r(a, b, 14, 10, [190, 180, 152]);
          r(a + 2, b + 2, 10, 1, [140, 130, 108]);
          r(a + 2, b + 5, 8, 1, [140, 130, 108]);
        }
      }
    },
    mattress: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        grainy(r, 0, 0, w, t, (i, j) => {
          const st = i % 9 < 3,
            g = h(i, j);
          return mul(st ? [96, 100, 112] : [168, 160, 140], 0.82 + 0.16 * g);
        });
        grainy(r, 9, 26, w - 18, t - 34, (i, j) => {
          const g = h(i, j),
            k = Math.sin(i * 0.3 + j * 0.2) + Math.sin(j * 0.4 - i * 0.1);
          return mul(k > 0.8 ? [214, 206, 182] : [168, 158, 132], 0.8 + 0.25 * g);
        });
        r(9, 26, w - 18, 2, [60, 56, 48]);
        for (let k = 0; k < 30; k++) r(10 + h(k, 2) * (w - 24), 27 + h(k, 3) * (t - 40), 3, 2, [80, 70, 54]);
      }
    },
    sleepingbag: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        grainy(r, 0, 0, w, t, (i, j) => {
          const b = j % 16;
          return mul(b < 2 ? [40, 30, 50] : b < 7 ? [104, 76, 118] : [80, 56, 90], 0.9 + 0.12 * h(i, j));
        });
        for (let j = 0; j < t; j += 3) {
          r(w - 8, j, 4, 2, [150, 154, 160]);
          r(w - 7, j, 2, 1, [210, 214, 220]);
        }
        grainy(r, 9, 26, w - 22, t - 34, (i, j) =>
          mul(j % 12 < 2 ? [96, 30, 26] : [148, 54, 44], 0.85 + 0.2 * h(i, j))
        );
      }
    },
    /* the Ankou's cart from behind: its boards, and the dead in their own coats */
    ankou: {
      edge: [12, 30, 12, 12],
      draw: (r, w, t) => {
        PANEL.cart.draw(r, w, t);
        for (let k = 0; k < 3; k++)
          grainy(r, 14 + k * ((w - 28) / 3), 30, (w - 28) / 3 - 4, t - 44, (i, j) =>
            mul(
              [
                [34, 36, 42],
                [58, 43, 29],
                [46, 66, 85]
              ][k],
              0.8 + 0.3 * h(i >> 1, j >> 1)
            )
          );
      }
    },
    heap: { edge: [12, 30, 12, 12], draw: (r, w, t) => PANEL.skeleton.draw(r, w, t) }
  };
  function panel(kind, w, t) {
    const c = document.createElement("canvas");
    c.width = Math.max(60, Math.round(w));
    c.height = Math.max(60, Math.round(t));
    const P = PANEL[kind] || PANEL.bag,
      r = brush(c);
    P.draw(r, c.width, c.height);
    r(0, 0, c.width, 1, [12, 8, 6]);
    r(0, c.height - 1, c.width, 1, [8, 5, 4]);
    r(0, 0, 1, c.height, [12, 8, 6]);
    r(c.width - 1, 0, 1, c.height, [8, 5, 4]);
    return c;
  }
  /* What is over a place until it is turned over: folded cloth, straw, a pocket, a stone and dust. */
  const COVER = {
    // one skull out of the wall's own art (draw/skull-wall.webp, the wall you click on) pushed into the hollow until it is
    // moved aside; drawn in pixels until the art has loaded, and in the tests
    niche: (r, n, s, c) => {
      if (WALL && WALL.complete && WALL.naturalWidth) {
        const g = c.getContext("2d"),
          k = Math.floor(h(s, 7) * 30);
        g.imageSmoothingEnabled = true;
        g.drawImage(WALL, 10 + (k % 6) * 143, 45 + (((k / 6) | 0) % 5) * 203, 140, 160, -2, -2, n + 4, n + 8);
        return;
      }
      r(0, 0, n, n, [30, 23, 16]);
      for (let i = 0; i < 40; i++) r(h(i, s) * n, h(s, i + 3) * n, 2, 1, [70 + h(i, 9) * 30, 60 + h(i, 9) * 24, 44]);
      for (let x = 1; x < n; x += 9) boneEnd(r, x, n - 8, 0.7 + 0.3 * h(x, s));
      skull(r, 10 + h(s, 5) * 6 - 3, 6, 2, 0.75 + 0.25 * h(s, 6));
    },
    chest: (r, n, s) => {
      const c = [
        [
          [58, 48, 36],
          [84, 71, 54],
          [112, 97, 76]
        ],
        [
          [44, 30, 46],
          [66, 46, 68],
          [92, 68, 92]
        ],
        [
          [38, 48, 38],
          [56, 70, 54],
          [80, 96, 76]
        ]
      ][Math.floor(h(s, 2) * 3)];
      grainy(r, 0, 0, n, n, weave(c, s));
      for (let k = 0; k < 3; k++) {
        const y = 10 + k * 14 + ((h(s, k) * 6) | 0);
        for (let i = 0; i < n; i++) {
          const j = y + Math.sin(i * 0.12 + k + s) * 3;
          r(i, j, 1, 2, mul(c[0], 0.62));
          r(i, j + 2, 1, 1, c[2]);
        }
      }
    },
    crate: (r, n, s) => {
      r(0, 0, n, n, [52, 40, 20]);
      for (let i = 0; i < 210; i++) {
        const a = h(i, s) * n,
          b = h(s, i) * n,
          L = 6 + h(i, 3) * 12,
          k = (h(i, s + 4) - 0.5) * 1.8,
          c = STRAW[Math.floor(h(i, 5) * 3)];
        for (let q = 0; q < L; q++) r(a + q - L / 2, b + q * k - (L / 2) * k, 1, 1, mul(c, 0.52 + 0.34 * h(i, 6)));
      }
    },
    bag: (r, n, s) => {
      const c = [
        [72, 63, 44],
        [82, 72, 51],
        [92, 82, 60]
      ];
      grainy(r, 0, 0, n, n, weave(c, s));
      r(0, 14, n, 2, mul(c[0], 0.5));
      r(0, 16, n, 1, c[2]);
      for (let i = 1; i < n; i += 5) {
        r(i, 18, 3, 1, [150, 132, 92]);
      }
      r(n / 2 - 4, 0, 8, 30, LEATHER[0]);
      r(n / 2 - 3, 0, 6, 30, LEATHER[1]);
      r(n / 2 - 6, 20, 12, 9, BRASS[0]);
      r(n / 2 - 5, 21, 10, 7, BRASS[1]);
      r(n / 2 - 3, 23, 6, 3, LEATHER[0]);
    },
    body: (r, n, s) => {
      const c = [
        [34, 36, 42],
        [48, 51, 58],
        [64, 68, 76]
      ];
      grainy(r, 0, 0, n, n, weave(c, s));
      const b = 8;
      for (let j = 0; j < 15; j++) {
        const x = j > 10 ? (j - 10) * 2 : 0;
        r(4 + x, b + j, n - 8 - x * 2, 1, mul(c[j < 2 ? 2 : 1], 1.1));
      }
      r(4, b + 15, n - 8, 1, mul(c[0], 0.5));
      for (let i = 8; i < n - 8; i += 4) r(i, b + 12, 2, 1, [120, 116, 104]);
      r(n / 2 - 2, b + 9, 5, 5, [22, 20, 18]);
      r(n / 2 - 1, b + 10, 3, 3, BRASS[1]);
      r(n / 2 - 1, b + 10, 1, 1, BRASS[2]);
      for (let j = b + 16; j < n - 3; j += 4) {
        r(4, j, 1, 2, [120, 116, 104]);
        r(n - 5, j, 1, 2, [120, 116, 104]);
      }
      r(4, n - 4, n - 8, 1, mul(c[0], 0.6));
    },
    skeleton: (r, n, s) => {
      grainy(r, 0, 0, n, n, (i, j) => {
        const g = h(i + s * 90, j);
        return g < 0.08 ? [104, 92, 72] : g > 0.93 ? [30, 24, 17] : mul([76, 64, 48], 0.9 + 0.2 * h(i >> 2, j >> 2));
      });
      for (let i = 0; i < 7; i++) {
        const a = h(i, s) * (n - 8),
          b = h(s, i + 3) * (n - 8),
          z = 5 + h(i, 7) * 7;
        r(a, b, z, z * 0.75, [26, 20, 14]);
        r(a, b, z - 1, z * 0.75 - 1, [112, 99, 78]);
        r(a, b, z - 2, 1, [146, 132, 106]);
      }
      const a = h(s, 9) * 12 + 6,
        b = h(s, 8) * 20 + 8;
      for (let q = 0; q < 24; q++) {
        r(a + q, b + q * 0.35, 1, 5, [26, 20, 14]);
        r(a + q, b + q * 0.35, 1, 4, BONE[1]);
        r(a + q, b + q * 0.35, 1, 1, BONE[2]);
      }
    },
    barrel: (r, n, s) => {
      grainy(r, 0, 0, n, n, (i, j) => {
        const k = Math.sin(Math.hypot(i - n / 2 - s, j - n / 3) * 0.5 + s);
        return k > 0.85 ? [58, 66, 64] : k > 0.5 ? [24, 28, 28] : [12, 14, 14];
      });
      r(n * 0.2, n * 0.3, 4, 2, [120, 132, 126]);
    },
    bucket: (r, n, s) => {
      grainy(r, 0, 0, n, n, (i, j) => {
        const g = h(i + s * 40, j);
        return g < 0.15
          ? [210, 204, 186]
          : g > 0.92
            ? [70, 64, 54]
            : mul([150, 142, 122], 0.85 + 0.25 * h(i >> 2, (j >> 2) + s));
      });
    },
    cart: (r, n, s) => {
      r(0, 0, n, n, [46, 39, 29]);
      for (let k = 0; k < 16; k++) {
        const a = h(k, s) * (n - 10),
          b = h(s, k + 2) * (n - 10),
          z = 6 + h(k, 9) * 9;
        r(a, b, z, z * 0.8, [34, 28, 22]);
        r(a, b, z - 1, z * 0.8 - 1, [120, 106, 84]);
        r(a, b, z - 2, 1, [168, 154, 128]);
      }
    },
    trash: (r, n, s) => {
      grainy(r, 0, 0, n, n, (i, j) => {
        const k = Math.sin(i * 0.35 + s + Math.sin(j * 0.2) * 2) + Math.sin(j * 0.3 - i * 0.1 + s);
        return k > 1.3 ? [88, 90, 96] : k > 0.7 ? [44, 45, 50] : [16, 16, 18];
      });
    },
    mattress: (r, n, s) => {
      grainy(r, 0, 0, n, n, (i, j) =>
        mul((i + (s | 0)) % 9 < 3 ? [96, 100, 112] : [168, 160, 140], 0.82 + 0.16 * h(i, j))
      );
      r(0, n / 2, n, 1, [70, 66, 58]);
      for (let i = 2; i < n; i += 6) r(i, n / 2 - 1, 2, 3, [196, 188, 164]);
    },
    sleepingbag: (r, n, s) => {
      const c = [
        [
          [52, 36, 60],
          [80, 56, 90],
          [112, 86, 124]
        ],
        [
          [36, 56, 38],
          [56, 84, 56],
          [84, 116, 80]
        ],
        [
          [38, 50, 74],
          [58, 76, 108],
          [90, 108, 144]
        ]
      ][Math.floor(h(s, 4) * 3)];
      grainy(r, 0, 0, n, n, (i, j) => {
        const b = j % 12;
        return mul(c[b < 2 ? 0 : b < 6 ? 2 : 1], 0.9 + 0.12 * h(i, j));
      });
    },
    ankou: (r, n, s) => COVER.body(r, n, s),
    heap: (r, n, s) => COVER.skeleton(r, n, s)
  };
  function cover(kind, s) {
    const c = document.createElement("canvas");
    c.width = c.height = 48;
    (COVER[kind] || COVER.bag)(brush(c), 48, s + 1, c);
    return c;
  }
  root.CatacombsThings = { THINGS, panel, cover };
})(self);
