/* The mechanic's three machines on the screen (2026-12-24, Ric: "build it into the game"): the generator, the pump and
   the floodgate, close up, with everybody's hands on them. Drawing and the pointer only: what the machines are and
   do is rules/works.js, and every press goes through `act`. The art is the mockups' own (docs/mockups/catacombs/
   generator.html, pump.html, floodgate.html and their machines.js), moved here as written: change it there first, then here
   to match. The picture is 320 by 180, drawn the way the pack is, on one even grid.
   It says nothing: the directions in the notebook do (Ric, 2026-12-24: "i dont want there to be prompts of what to do every
   time"), and Step back is the game's own.
   It shows for as long as you are at a machine (`p.fix`) and goes when you are not, however that came about. */
(function (root) {
  "use strict";
  const W = 640,
    H = 360,
    PW = 320,
    PH = 180,
    TAU = Math.PI * 2;
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    wrap = d => d - TAU * Math.round(d / TAU),
    h2 = v => Math.round(v / 2);
  const R = (n = 1) => Math.random() * n; // for smoke, sparks and shakes: drawing only, nothing the world knows of

  const NAMES = ["The generator", "The pump", "The floodgate"];

  function Screen(el, host) {
    // host: { world(), act(name, args), still }
    const still = !!host.still;
    let kit = null,
      open = -1,
      cv,
      screen2d,
      clock = 0;
    const mine = { x: 160, y: 150, down: false, touch: false, sent: 0, moves: [], wheel: null };
    const near = new Map(); // where everybody else's hand is drawn, eased between what the steps bring
    const works = () => host.world().works,
      state = () => works().state;

    /* ---- made the first time somebody comes to a machine ---- */
    function build() {
      const pic = document.createElement("canvas"),
        g = pic.getContext("2d");
      pic.width = PW;
      pic.height = PH;
      /* ---- the pen: the game's own way of drawing a thing (catacombs/draw/papers.js) ---- */
      const hash = (a, b) => {
        let n = (a * 374761393 + b * 668265263) | 0;
        n = Math.imul(n ^ (n >>> 13), 1274126177);
        return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
      };
      function pen(x, w, h) {
        const r = (a, b, u, v, col) => {
          x.fillStyle = col;
          x.fillRect(a, b, u, v);
        };
        const over = (f, on) => {
          const [a, b, u, v] = f.at || [0, 0, w, h];
          for (let j = Math.max(0, b); j < Math.min(h, b + v); j++)
            for (let i = Math.max(0, a); i < Math.min(w, a + u); i++) if (f(i, j)) on(i, j);
        };
        // `worn`: a number is the pack's grain; "h" or "v" is wood, its grain running that way. Between two tones, a little checker
        const solid = (f, cols, line = "#17100b", worn = 0) =>
          over(f, (i, j) => {
            const e = !f(i - 1, j) || !f(i + 1, j) || !f(i, j - 1) || !f(i, j + 1);
            if (e && line) return r(i, j, 1, 1, line);
            const odd = worn && (i + j) & 1,
              hi = !f(i - 2, j) || !f(i, j - 2) || (odd && (!f(i - 3, j) || !f(i, j - 3))),
              lo = !f(i + 3, j) || !f(i, j + 3) || (odd && (!f(i + 5, j) || !f(i, j + 5)));
            let n = hi ? 2 : lo ? 0 : 1;
            if (worn && n === 1) {
              const [a, b] = worn === "v" ? [j, i] : [i, j],
                q = worn > 0 ? hash(i, j) : hash((a + Math.floor(hash(b, 3) * 20)) >> 3, b),
                k = worn > 0 ? worn : 0.16;
              n = q < k ? 0 : q > 1 - k * 0.7 ? 2 : 1;
            }
            r(i, j, 1, 1, cols[n]);
          });
        const crack = (a, b, n, dx, dy, col) => {
          for (let k = 0; k < n; k++) {
            r(Math.round(a), Math.round(b), 1, 1, col);
            a += dx + (hash(k, a | 0) - 0.5) * 1.6;
            b += dy + (hash(k + 9, b | 0) - 0.5) * 1.6;
          }
        };
        const flat = (f, col) => over(f, (i, j) => r(i, j, 1, 1, col));
        const cast = (f, dx = 2, dy = 3) => {
          const q = (i, j) => f(i - dx, j - dy);
          if (f.at) q.at = [f.at[0] + dx, f.at[1] + dy, f.at[2], f.at[3]];
          flat(q, "rgba(8,5,3,.5)");
        };
        const words = (s, a, b, col) => {
          for (const ch of s) {
            (LETTER[ch] || "").split("/").forEach((row, j) =>
              [...row].forEach((k, i) => {
                if (k === "1") r(a + i, b + j, 1, 1, col);
              })
            );
            a += 6;
          }
        };
        const bolt = (a, b, c = BRASS) => {
          r(a, b, 3, 3, "#17100b");
          r(a, b, 2, 2, c[1]);
          r(a, b, 1, 1, c[2]);
        };
        return { r, solid, flat, cast, words, bolt, crack };
      }
      function art(w, h, fn) {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        fn(pen(c.getContext("2d"), w, h));
        return c;
      }
      const box = (a, b, u, v, k = 2) => {
        const f = (i, j) => {
          const p = Math.max(a + k - i, 0, i - (a + u - 1 - k)),
            q = Math.max(b + k - j, 0, j - (b + v - 1 - k));
          return i >= a && j >= b && i < a + u && j < b + v && p * p + q * q <= k * k + 0.5;
        };
        f.at = [a, b, u, v];
        return f;
      };
      const round = (x, y, q) => {
        const f = (i, j) => (i - x) ** 2 + (j - y) ** 2 <= q * q + q * 0.6;
        f.at = [Math.floor(x - q - 1), Math.floor(y - q - 1), Math.ceil(q * 2 + 3), Math.ceil(q * 2 + 3)];
        return f;
      };
      const LETTER = {
        D: "11110/10001/10001/10001/10001/10001/11110",
        A: "01110/10001/10001/11111/10001/10001/10001",
        N: "10001/11001/10101/10011/10001/10001/10001",
        G: "01110/10001/10000/10111/10001/10001/01110",
        E: "11111/10000/10000/11110/10000/10000/11111",
        R: "11110/10001/10001/11110/10100/10010/10001",
        M: "10001/11011/10101/10101/10001/10001/10001",
        O: "01110/10001/10001/10001/10001/10001/01110",
        T: "11111/00100/00100/00100/00100/00100/00100",
        U: "10001/10001/10001/10001/10001/10001/01110",
        V: "10001/10001/10001/10001/10001/01010/00100",
        o: "01110/01010/01110/00000/01110/00000/00000",
        1: "00100/01100/00100/00100/00100/00100/01110",
        3: "11110/00001/00001/01110/00001/00001/11110",
        7: "11111/00001/00010/00100/00100/01000/01000",
        W: "10001/10001/10001/10101/10101/11011/10001",
        L: "10000/10000/10000/10000/10000/10000/11111",
        P: "11110/10001/10001/11110/10000/10000/10000",
        S: "01111/10000/10000/01110/00001/00001/11110"
      };
      const WOOD = ["#4a2e1a", "#6e4527", "#956238"],
        BRASS = ["#5a4418", "#a8843a", "#d8b868"],
        COPPER = ["#5e2c18", "#9a5230", "#cf8452"],
        STEEL = ["#3e3d3a", "#64625c", "#8e8b82"],
        RED = ["#5a1812", "#8c2c22", "#b84a36"],
        GREEN = ["#26392e", "#3b5745", "#557a60"],
        RUSTY = ["#3a2118", "#5c3524", "#7f4d32"],
        SLATE = ["#1d2123", "#2a3033", "#3c4446"],
        BONE = ["#a08e68", "#d8cba6", "#f1e8cb"],
        IRON = ["#23211f", "#38352f", "#544f46"];
      const WATER = ["#0f1f22", "#1d3a3f", "#3a666a", "#7fa8a5", "#d3e4da"];
      // how far along a line at angle a from the middle, and how far off it
      const arm = (x, y, a) => [x * Math.cos(a) + y * Math.sin(a), Math.abs(y * Math.cos(a) - x * Math.sin(a))];
      const put = (c, x, y) => g.drawImage(c, Math.round(x - c.width / 2), Math.round(y - c.height / 2));
      const LAMP = [0, 1].map(on =>
        art(19, 19, ({ r, solid, flat }) => {
          solid(round(9, 9, 8), IRON);
          flat(round(9, 9, 5.4), on ? "#ffe7a0" : "#454b47");
          if (on) flat(round(9, 9, 3), "#fff8dc");
          else r(6, 6, 2, 2, "#7d8780");
          for (const x of [6, 9, 12]) r(x, 3, 1, 13, IRON[0]);
          r(3, 9, 13, 1, IRON[0]);
        })
      );

      function wall(r) {
        // the wall and the ground are the game's own (Ric, 2026-12-24: "make the wals match the walls in the game better"): the
        // dry stone and the dust of floor 1, their sums copied out of the shader in catacombs/draw/view2d.js (kind 3, and the
        // `ramp` over `tone`), colours, joints and all, seen from as near as this. Change them there first
        const PX = 0.0115,
          frac = v => v - Math.floor(v),
          mod = (a, b) => a - b * Math.floor(a / b),
          mix = (a, b, t) => a + (b - a) * t;
        const h1 = (x, y) => {
          x = frac(mod(x, 289) * 123.34);
          y = frac(mod(y, 289) * 345.45);
          const d = x * (x + 34.345) + y * (y + 34.345);
          return frac((x + d) * (y + d));
        };
        const ns = (x, y) => {
          const a = Math.floor(x),
            b = Math.floor(y);
          let u = x - a,
            v = y - b;
          u = u * u * (3 - 2 * u);
          v = v * v * (3 - 2 * v);
          return mix(mix(h1(a, b), h1(a + 1, b), u), mix(h1(a, b + 1), h1(a + 1, b + 1), u), v);
        };
        const stones = (x, y) => {
          const i = Math.floor(x),
            j = Math.floor(y);
          let a = 9,
            b = 9,
            id = 0;
          for (let q = -1; q <= 1; q++)
            for (let p = -1; p <= 1; p++) {
              const n = h1(i + p, j + q),
                d = Math.hypot(
                  p + n * 0.76 + 0.12 - (x - i),
                  q + h1(i + p + n + 7.1, j + q + n + 7.1) * 0.76 + 0.12 - (y - j)
                );
              if (d < a) {
                b = a;
                a = d;
                id = h1(i + p + 3.3, j + q + 3.3);
              } else if (d < b) b = d;
            }
          return [a, b, id];
        };
        const ramp = (c, t) => c[t < 0.25 ? 0 : t < 0.5 ? 1 : t < 0.75 ? 2 : 3],
          WARM = [1.1, 0.96, 0.75];
        const dot = (x, y, c, k) => {
            const o = c.map((v, n) => {
              const l = v * k * WARM[n] * 1.55 * LIT;
              return Math.round(255 * Math.min(1, l / (1 + l * 0.62)));
            });
            r(x, y, 1, 1, `rgb(${o})`);
          },
          LIT = 0.82;
        const DRY = [
            [0.248, 0.204, 0.152],
            [0.31, 0.255, 0.19],
            [0.43, 0.36, 0.27],
            [0.53, 0.455, 0.345]
          ],
          GAP = [0.16, 0.125, 0.09],
          DUST = [
            [0.255, 0.215, 0.165],
            [0.335, 0.285, 0.215],
            [0.415, 0.355, 0.265],
            [0.48, 0.415, 0.315]
          ];
        for (let y = 0; y < 180; y++)
          for (let x = 0; x < 320; x++) {
            const a = x * PX + 3,
              b = y * PX + 7,
              n = ns(a * 1.7, b * 1.7) * 0.6 + ns(a * 5.1, b * 5.1) * 0.4,
              grain = h1(x, y);
            if (y < 143) {
              const w = 0.3 * ns(a * 3, b * 3),
                [s1, s2, id] = stones(a * 4.3 + w, b * 6.5 + w),
                e = s2 - s1;
              if (e < 0.1) dot(x, y, GAP, 0.55);
              else
                dot(
                  x,
                  y,
                  ramp(DRY, id * 0.6 + n * 0.25 + grain * 0.15 - s1 * 0.2 + 0.1),
                  (e < 0.19 ? 0.78 : 1) * (y > 137 ? 0.8 : 1)
                );
            } else {
              // darkest at the foot of the wall, in its shadow
              const [c1, c2, id] = stones(a * 7 + 5, b * 12 + 5),
                k = mix(0.3, 0.86, clamp((y - 143) / 9)),
                chip = id < 0.13 && c1 < 0.3;
              dot(
                x,
                y,
                chip ? ramp(DUST, 0.82 + id * 2 - c1 * 1.5) : ramp(DUST, n * 0.75 + grain * 0.22),
                k * (id < 0.13 && !chip && c1 < 0.42 ? 0.6 : 1)
              );
            }
          }
      }

      /* Everybody is a mouse's grab hand, open or shut on something, in a colour of their own; yours has a circle round it
   (Ric, 2026-12-24, over whole arms in work gloves: "i dont really like the arms... just do like a mouse grab hand").
   # is the line round it, o the colour. */
      const OPEN = `
....#.#.....
...#o#o##...
...#o#o#o#..
.#.#o#o#o##.
#o##o#o#o#o#
#oo#ooooooo#
.#ooooooooo#
..#oooooooo#
..#ooooooo#.
...#ooooo#..
...#ooooo#..
...#######..`,
        SHUT = `
............
............
............
...##.##....
..#oo#oo##..
..#oo#oo#o#.
.##ooooooo#.
#ooooooooo#.
#ooooooooo#.
.#ooooooo#..
..#ooooo#...
..#######...`;
      const COLOURS = ["#f4ecd8", "#6fa8ff", "#ff6f61", "#7fd672", "#ffc53d"];
      // twice the size with its corners cut (Scale2x), so a phone's bigger hand is still in the picture's own pixels
      const twice = p => {
        const at = (x, y) => (p[y] && p[y][x]) || ".",
          out = [];
        for (let y = 0; y < p.length; y++) {
          const r = ["", ""];
          for (let x = 0; x < p[0].length; x++) {
            const B = at(x, y - 1),
              D = at(x - 1, y),
              E = at(x, y),
              F = at(x + 1, y),
              N = at(x, y + 1);
            r[0] += (D === B && B !== F && D !== N ? D : E) + (B === F && B !== D && F !== N ? F : E);
            r[1] += (D === N && D !== B && N !== F ? D : E) + (N === F && D !== N && B !== F ? F : E);
          }
          out.push(...r);
        }
        return out;
      };
      const grab = (rows, col) =>
        art(rows[0].length, rows.length, ({ r }) =>
          rows.forEach((row, y) =>
            [...row].forEach((k, x) => {
              if (k !== ".") r(x, y, 1, 1, k === "#" ? "#120d08" : col);
            })
          )
        );
      const ROWS = [OPEN, SHUT].map(p => p.trim().split("\n")),
        GRABS = COLOURS.map(c => ({ 1: ROWS.map(p => grab(p, c)), 2: ROWS.map(p => grab(twice(p), c)) }));
      function ring(x, y) {
        // yours, over the dark, so it is never lost
        const q = 9 * big + 1;
        for (const [w, col] of [
          [1, "#120d08"],
          [0, "#ffffff"]
        ]) {
          g.fillStyle = col;
          for (let i = 0; i < 160; i++) {
            const a = (i / 160) * TAU;
            g.fillRect(Math.round(x + Math.cos(a) * q) - w, Math.round(y + Math.sin(a) * q) - w, 1 + 2 * w, 1 + 2 * w);
          }
        }
      }

      /* ---- the dark ---- */
      const shade = document.createElement("canvas");
      shade.width = PW;
      shade.height = PH;
      let darkKey = "";
      const LIGHT = new Float32Array(PW * PH),
        DARK = new ImageData(PW, PH),
        STEPS = [240, 200, 158, 116, 76, 36, 0],
        BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => ((v + 0.5) / 16) * 0.8 + 0.1);
      function dark(all, room) {
        const key = room + "|" + all.map(q => q.map(Math.round)).join(";");
        if (key !== darkKey) {
          // worked out again only when a light has moved a pixel
          darkKey = key;
          LIGHT.fill(room);
          for (const [a, b, q] of all)
            for (let y = Math.max(0, Math.ceil(b - q)); y < Math.min(PH, b + q); y++)
              for (let x = Math.max(0, Math.ceil(a - q)), k = y * PW + x; x < Math.min(PW, a + q); x++, k++) {
                const d = 1 - Math.sqrt((x - a) * (x - a) + (y - b) * (y - b)) / q;
                if (d > 0) {
                  const n = room + (1 - room) * Math.min(1, d * 1.7);
                  if (n > LIGHT[k]) LIGHT[k] = n;
                }
              }
          for (let k = 0; k < PW * PH; k++)
            DARK.data[k * 4 + 3] =
              STEPS[Math.min(6, Math.floor(LIGHT[k] * 6 + BAYER[(((k / PW) | 0) & 3) * 4 + ((k % PW) & 3)]))];
          shade.getContext("2d").putImageData(DARK, 0, 0);
        }
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.drawImage(shade, 0, 0);
      }

      /* a small lamp in a brass rim, red or green, lit or not: the pump's two and the floodgate's (Ric, 2026-12-24 and 25) */
      const BULB = [
        [
          ["#2a0d09", "#43150e", "#5c2318"],
          ["#8e1d12", "#d8391f", "#ff8a5c"]
        ],
        [
          ["#0c2212", "#14351c", "#22492a"],
          ["#1f7a34", "#46c258", "#b4f59a"]
        ]
      ];
      function bulb(r, x, y, lit, green) {
        const c = BULB[green ? 1 : 0][lit ? 1 : 0];
        r(x - 1, y - 3, 3, 7, c[0]);
        r(x - 3, y - 1, 7, 3, c[0]);
        r(x - 2, y - 2, 5, 5, c[0]);
        r(x - 2, y - 2, 4, 4, c[1]);
        r(x - 1, y - 2, 2, 2, c[2]);
      }

      let big = 1; // twice as big on a phone, or it is too small to see
      const now = () => host.world().time;

      /* ==== the generator ==== its places are twice the picture's own pixels, as in the rules */
      const generator = (() => {
        const GR = works().GEO.G,
          SLOT = GR.slot,
          BED = GR.bed,
          GAUGE = { x: 112, y: 90 },
          SW = GR.sw,
          WHEEL = GR.wheel,
          LAMPS = [
            [314, 156],
            [608, 150]
          ];
        /* ---- smoke ----
   Drawn as the rest is: round puffs in three flat greys with a dark line about the whole cloud, moved a dozen times a
   second. A puff swells, then is bitten away from underneath till a rind of it is left, then nothing. No see-through
   (Ric, 2026-12-24: "the smoke coming out needs to look less ai", "why not pixelate the smoke?"). */
        const smoke = (() => {
          const m = new Uint8Array(PW * PH),
            c = document.createElement("canvas"),
            q = c.getContext("2d");
          c.width = PW;
          c.height = PH;
          const im = q.createImageData(PW, PH),
            px = new Uint32Array(im.data.buffer);
          const ink = a => a.map(v => (0xff000000 | ((v & 255) << 16) | (v & 0xff00) | (v >> 16)) >>> 0),
            GREY = ink([0x2b2927, 0x5f5c57, 0x8b8780, 0xb9b4a8]),
            BLACK = ink([0x080706, 0x1d1a17, 0x302b27, 0x4a433c]);
          let puffs = [],
            t = 0,
            due = 0,
            dirty = false;
          const add = (x, y, vx, vy, r, life, black) => {
            puffs.push({ x: x / 2, y: y / 2, vx: vx / 2, vy: vy / 2, r, life: life * (0.8 + R(0.4)), t: 0, black });
            if (puffs.length > 40) puffs.shift();
          };
          function move(dt) {
            t += dt;
            dirty = true;
            const slow = Math.exp(-2.6 * dt);
            for (const p of puffs) {
              p.t += dt;
              p.vx = p.vx * slow + Math.sin(p.y * 0.12 + t * 1.3) * 16 * dt;
              p.vy = p.vy * slow - 36 * dt;
              p.x += p.vx * dt;
              p.y += p.vy * dt;
            }
            puffs = puffs.filter(p => p.t < p.life && p.y > -10);
          }
          function picture() {
            dirty = false;
            px.fill(0);
            if (!puffs.length) return q.clearRect(0, 0, PW, PH);
            m.fill(0);
            for (const p of puffs) {
              // the newest over the older
              const a = p.t / p.life,
                r = p.r * (a < 0.45 ? 0.7 + a * 2.2 : 1.7 - (a - 0.45) * 0.7),
                x = Math.round(p.x),
                y = Math.round(p.y),
                bite = a > 0.4 ? r * (a - 0.4) * 2.3 : 0,
                s = p.black ? 4 : 0;
              for (let j = Math.floor(-r); j <= r; j++)
                for (let i = Math.floor(-r); i <= r; i++) {
                  const k = (y + j) * PW + x + i;
                  if (
                    x + i < 0 ||
                    x + i >= PW ||
                    y + j < 0 ||
                    y + j >= PH ||
                    i * i + j * j > r * r + r * 0.6 ||
                    (bite && Math.hypot(i - r * 0.45, j - r * 0.75) < bite)
                  )
                    continue;
                  const d = Math.hypot(i + r * 0.35, j + r * 0.4) + ((x + i + y + j) & 1 ? 0.55 : -0.55);
                  m[k] = s + (d < r * 0.5 ? 3 : d < r * 1.02 ? 2 : 1);
                }
            }
            for (let y = 0; y < PH; y++)
              for (let x = 0; x < PW; x++) {
                const k = y * PW + x,
                  v = m[k];
                if (!v) continue;
                const edge =
                  (x > 0 && !m[k - 1]) ||
                  (x < PW - 1 && !m[k + 1]) ||
                  (y > 0 && !m[k - PW]) ||
                  (y < PH - 1 && !m[k + PW]);
                px[k] = (v > 4 ? BLACK : GREY)[edge ? 0 : v > 4 ? v - 4 : v];
              }
            q.putImageData(im, 0, 0);
          }
          return {
            add,
            clear() {
              puffs = [];
              picture();
            },
            step(dt) {
              due += dt;
              while (due >= 1 / 12) {
                due -= 1 / 12;
                if (puffs.length) move(1 / 12);
              }
            },
            draw(g) {
              if (dirty) picture();
              g.drawImage(c, 0, 0);
            }
          };
        })();

        const FW = [7, 9, 11],
          FL = [17, 23, 29],
          CAP = [4, 5, 6];

        // a fuse, whole or burnt three ways. Burnt, its white is black, holed right through, with the snapped wire showing
        function fuseArt(s, b) {
          const w = FW[s],
            l = FL[s],
            c = CAP[s];
          return art(w, l, ({ r, solid }) => {
            solid(box(1, c - 1, w - 2, l - 2 * c + 2, 0), b ? ["#211b16", "#3a322a", "#6a5d4c"] : BONE);
            if (!b) {
              const m = l >> 1;
              r(2, m - 1, w - 4, 2, "#a8362a");
            } else {
              const top = c + 1,
                n = l - 2 * c - 2,
                m = w >> 1;
              for (let j = 0; j < n; j++) {
                const e = j < 2 || j > n - 3 ? 1 : 0,
                  q = hash(j + b * 7, s);
                r(2 + (e && q < 0.5 ? 1 : 0), top + j, w - 4 - (e ? 1 : 0), 1, "#0c0806");
              }
              r(1, top + b, 1, 2, "#0c0806");
              r(w - 2, top + n - 2 - b, 1, 2, "#0c0806"); // through the wall of it, each side
              r(m, top, 1, 2 + (b === 2 ? 1 : 0), "#d07a3e");
              r(m + (b === 3 ? -1 : 1), top + n - 2, 1, 2, "#d07a3e");
            }
            const cap = b ? ["#40341a", "#75602f", "#a08a50"] : BRASS;
            solid(box(0, 0, w, c + 1, 1), cap);
            solid(box(0, l - c - 1, w, c + 1, 1), cap);
          });
        }
        const turned = c => {
          const o = document.createElement("canvas"),
            q = o.getContext("2d");
          o.width = c.height;
          o.height = c.width;
          q.translate(o.width, 0);
          q.rotate(Math.PI / 2);
          q.drawImage(c, 0, 0);
          return o;
        };
        const FUSE = [0, 1, 2].map(s => [0, 1, 2, 3].map(b => fuseArt(s, b))),
          LYING = FUSE.map(a => a.map(turned));
        // snapped: its two ends, a gap with teeth, and three bits of the white
        const BROKEN = [0, 1, 2].map(s =>
          [0, 1].map(b => {
            const f = LYING[s][0],
              w = FW[s],
              l = FL[s],
              n = (FL[s] >> 1) + 1;
            const c = document.createElement("canvas"),
              q = c.getContext("2d");
            c.width = l + 10;
            c.height = w + 9;
            q.drawImage(f, 0, 0, n, w, 0, 1, n, w);
            q.drawImage(f, l - n, 0, n, w, c.width - n, 5, n, w);
            for (let j = 0; j < w; j++) {
              const t = j % 3;
              q.clearRect(n - t, 1 + j, 3, 1);
              q.clearRect(c.width - n, 5 + j, 2 - t, 1);
              q.fillStyle = "#17100b";
              q.fillRect(n - t - 1, 1 + j, 1, 1);
              q.fillRect(c.width - n + 2 - t, 5 + j, 1, 1);
              if (b && j && j < w - 1) {
                q.fillStyle = "#3a322a";
                q.fillRect(n - t - 2, 1 + j, 1, 1);
                q.fillRect(c.width - n + 3 - t, 5 + j, 1, 1);
              }
            }
            const p = pen(q, c.width, c.height),
              m = c.width >> 1;
            for (const [x, y, u] of [
              [m - 4, w + 3, 4],
              [m + 1, 1, 3],
              [m - 1, 5 + s, 3]
            ]) {
              p.r(x, y, u, 3, "#17100b");
              p.r(x, y, u - 1, 2, b ? "#8a7c62" : BONE[1]);
              p.r(x, y, 1, 1, BONE[2]);
            }
            return c;
          })
        );
        const CLIPS = [0, 1, 2].map(s =>
          art(FW[s] + 6, FL[s] + 2, ({ solid }) => {
            solid(box(0, 1, FW[s] + 6, 5, 1), COPPER);
            solid(box(0, FL[s] - 4, FW[s] + 6, 5, 1), COPPER);
          })
        );
        // where one burnt: black up the slate, in a few licks
        const SOOT = [0, 1, 2].map(k =>
          art(15, 42, ({ r }) => {
            for (let j = 0; j < 42; j++) {
              const u =
                j < 14
                  ? 2 + (j >> 1) - (hash(j >> 1, k) < 0.4 ? 2 : 0)
                  : 11 - (hash(j >> 2, k + 5) < 0.5 ? 3 : 0) - (j > 36 ? 3 : 0);
              r(7 - (u >> 1) + (j < 12 ? Math.round(Math.sin(j * 0.5 + k * 2)) : 0), j, u, 1, "#10100f");
            }
          })
        );
        const DOORART = art(104, 46, ({ r, solid, words, bolt }) => {
          solid(box(0, 0, 104, 46, 1), STEEL, undefined, 0.07);
          r(4, 4, 96, 1, STEEL[0]);
          r(4, 5, 1, 36, STEEL[0]);
          r(4, 41, 97, 1, STEEL[2]);
          r(100, 5, 1, 37, STEEL[2]);
          for (const x of [8, 30, 72, 93]) for (const y of [7, 36]) bolt(x, y, RUSTY);
          // rust, where wet gets in: under the bolts, along the foot
          for (const [a, b, u, v] of [
            [8, 39, 2, 5],
            [30, 39, 3, 4],
            [72, 39, 2, 3],
            [14, 43, 20, 2],
            [20, 42, 9, 1],
            [60, 43, 34, 2],
            [66, 42, 14, 1],
            [94, 39, 2, 5],
            [1, 28, 2, 9]
          ])
            r(a, b, u, v, RUSTY[1]);
          for (const [a, b, u] of [
            [22, 43, 6],
            [70, 43, 9],
            [95, 41, 1]
          ])
            r(a, b, u, 1, RUSTY[2]);
          solid(box(14, 11, 43, 24, 1), ["#c9bb95", "#e6dbb8", "#e6dbb8"], "#7a2018");
          r(15, 12, 41, 1, "#b04030");
          r(15, 33, 41, 1, "#7a2018");
          for (const [a, b, u] of [
            [36, 14, 3],
            [35, 15, 3],
            [34, 16, 3],
            [33, 17, 6],
            [36, 18, 2],
            [35, 19, 2],
            [34, 20, 2],
            [34, 21, 1]
          ])
            r(a, b, u, 1, "#b04030");
          words("DANGER", 18, 24, "#2a1c12");
          for (let j = 13; j < 33; j += 4) {
            r(64, j, 20, 2, "#120f0c");
            r(64, j + 2, 20, 1, STEEL[2]);
          }
          solid(box(89, 15, 9, 17, 2), STEEL);
          solid(box(91, 13, 5, 16, 2), BRASS);
        });
        // the same door stood open, nearly edge on, with its handle: what you take hold of to shut it
        const LEAF = art(11, 48, ({ r, solid }) => {
          solid(box(0, 0, 11, 48, 1), STEEL, undefined, 0.07);
          r(8, 2, 1, 44, STEEL[0]);
          for (const y of [6, 38]) {
            r(8, y, 3, 5, "#17100b");
            r(9, y + 1, 2, 3, STEEL[2]);
          }
          solid(box(2, 17, 4, 14, 1), BRASS);
        });
        const WHEELS = Array.from({ length: 12 }, (_, n) =>
          art(65, 65, ({ solid, flat, r }) => {
            const f = (i, j) => {
              const x = i - 32,
                y = j - 32,
                d = Math.hypot(x, y);
              if (d <= 30.4 && d >= 25) return true;
              if (d > 26) return false;
              for (let k = 0; k < 5; k++) {
                const a = ((k + n / 12) / 5) * TAU,
                  t = x * Math.cos(a) + y * Math.sin(a);
                if (t > 0 && Math.abs(y * Math.cos(a) - x * Math.sin(a)) < 2.1) return true;
              }
              return false;
            };
            solid(f, RED, "#200a07", 0.08);
            solid(round(32, 32, 6), STEEL);
            r(31, 31, 3, 3, "#17100b");
            r(31, 31, 2, 2, STEEL[2]);
          })
        );
        const KNOB = art(11, 11, ({ solid, r }) => {
          solid(round(5, 5, 4), WOOD);
          r(3, 3, 2, 1, "#c08a54");
        });

        const ROOM = art(320, 180, ({ r, solid, flat, cast, words, bolt, crack }) => {
          wall(r);
          const ST = ["#17100b", "#2b2015", "#40301f", "#5a452d", "#77603f", "#94794f"];
          for (const [x, y, u, v] of [
            [6, 144, 11, 7],
            [16, 149, 6, 4],
            [23, 147, 4, 3],
            [150, 145, 9, 6],
            [157, 150, 5, 4],
            [305, 149, 12, 8],
            [299, 154, 6, 4],
            [313, 157, 5, 3],
            [222, 170, 8, 5],
            [18, 172, 6, 4],
            [274, 173, 5, 3],
            [160, 170, 4, 3]
          ]) {
            const f = box(x, y, u, v, 2);
            cast(f, 1, 2);
            solid(f, [ST[1], ST[3], ST[5]], "#0d0906", 0.1);
          }
          // pipes and leads on the wall
          for (const [x, y, v] of [
            [156, 0, 71],
            [303, 0, 68]
          ]) {
            r(x, y, 3, v, "#17100b");
            r(x, y, 2, v, STEEL[1]);
            r(x, y, 1, v, STEEL[2]);
          }
          r(301, 30, 7, 3, "#17100b");
          r(302, 30, 5, 2, STEEL[1]);
          for (const [x, y] of LAMPS) {
            const a = h2(x),
              b = h2(y);
            cast(round(a, b, 8), 1, 2);
          }
          // ---- the board
          const frame = box(20, 12, 121, 118, 1);
          cast(frame, 3, 3);
          solid(frame, WOOD, undefined, "h");
          solid(box(20, 12, 8, 118, 1), WOOD, undefined, "v");
          solid(box(133, 12, 8, 118, 1), WOOD, undefined, "v");
          solid(box(27, 19, 107, 104, 0), SLATE, "#0b0c0d", 0.03);
          crack(90, 23, 13, 0.7, 0.8, "#101215");
          crack(125, 30, 9, -0.3, 0.9, "#101215");
          for (const [a, b, u] of [
            [84, 25, 12],
            [90, 26, 9],
            [118, 34, 10],
            [30, 66, 8],
            [84, 64, 14],
            [88, 65, 8],
            [120, 67, 9]
          ])
            r(a, b, u, 1, SLATE[2]);
          for (const x of [22, 136]) for (const y of [14, 125]) bolt(x, y);
          // copper from the gauge to the switch, and from the switch along to the fuses
          const bar = (a, b, u, v) => {
            r(a, b, u + 1, v + 1, "#0d1014");
            r(a, b, u, v, COPPER[1]);
            r(a, b, u, 1, COPPER[2]);
            if (v > u) r(a, b, 1, v, COPPER[2]);
          };
          bar(78, 45, 24, 3);
          bar(100, 45, 3, 14);
          bar(119, 60, 3, 13);
          bar(32, 70, 90, 3);
          for (const x of [34, 76, 119]) bolt(x, 70);
          for (const x of [105, 114]) {
            solid(box(x, 55, 6, 9, 0), COPPER);
            r(x + 2, 56, 2, 7, "#0d1014");
          }
          solid(box(100, 38, 23, 8, 1), BONE); // what the blades hinge on
          // the gauge
          cast(round(56, 45, 22), 2, 3);
          solid(round(56, 45, 22), BRASS);
          flat(round(56, 45, 18.4), "#17100b");
          flat(round(56, 45, 17.4), "#e6dbb8");
          flat(
            Object.assign((i, j) => (i - 56) ** 2 + (j - 45) ** 2 < 300 && (i - 58) ** 2 + (j - 47) ** 2 > 306, {
              at: [36, 25, 40, 40]
            }),
            "#b9ac86"
          );
          for (let k = 0; k <= 280; k++) {
            const n = k / 280,
              a = 0.8 * Math.PI + 1.4 * Math.PI * n,
              col = n >= GR.green[0] && n <= GR.green[1] ? "#3d7a4a" : n > GR.green[1] ? "#b0372a" : null;
            if (col)
              for (const q of [13.5, 14.5, 15.5])
                r(Math.round(56 + Math.cos(a) * q), Math.round(45 + Math.sin(a) * q), 1, 1, col);
          }
          for (let k = 0; k <= 10; k++) {
            const a = 0.8 * Math.PI + 0.14 * Math.PI * k;
            for (const q of k % 5 ? [15] : [13, 14, 15])
              r(Math.round(56 + Math.cos(a) * q), Math.round(45 + Math.sin(a) * q), 1, 1, "#2a1c12");
          }
          words("V", 54, 51, "#2a1c12");
          // the well the fuses sit in
          solid(box(28, 75, 104, 46, 0), ["#14181d", "#1b2027", "#101317"], "#07090b");
          r(29, 119, 102, 1, SLATE[2]);
          // ---- the lead from the board to the engine
          const cable = (i, j) => {
            const u = (i - 138) / 38;
            if (u < 0 || u > 1) return false;
            return Math.abs(j - (116 + 26 * Math.sin(u * 2.3) - u * 3)) < 2.6 + Math.abs(Math.cos(u * 2.3)) * 1.6;
          };
          cable.at = [138, 108, 40, 40];
          cast(cable, 1, 3);
          solid(cable, ["#151210", "#262220", "#423c37"], "#0a0807");
          solid(box(137, 112, 7, 9, 2), BRASS);
          // ---- the exhaust: up the wall, with a joint that leaks
          cast(box(170, 0, 10, 50, 0), 3, 0);
          solid(box(170, -3, 10, 48, 0), RUSTY, undefined, 0.12);
          solid(
            (i, j) => {
              const d = Math.hypot(i - 186, j - 44);
              return j >= 42 && i <= 187 && d <= 16.4 && d >= 6.6;
            },
            RUSTY,
            undefined,
            0.12
          );
          solid(box(184, 50, 8, 11, 0), RUSTY);
          solid(box(168, 15, 14, 5, 1), STEEL);
          solid(box(168, 36, 14, 6, 1), STEEL);
          for (const y of [16, 38]) r(174, y, 2, 2, STEEL[2]);
          // ---- the engine
          const body = box(172, 74, 71, 60, 3);
          cast(body, 3, 2);
          cast(box(187, 34, 34, 42, 2), 3, 2);
          solid(box(190, 34, 28, 42, 2), RUSTY, undefined, 0.12);
          for (let y = 41; y < 72; y += 5) {
            solid(box(185, y, 38, 4, 1), RUSTY);
            for (let x = 187; x < 218; x++)
              if (hash(x >> 1, y) > 0.35) r(x, y + 1, 1, 1, hash(x >> 2, y + 1) > 0.8 ? STEEL[2] : RUSTY[2]);
          }
          solid(box(193, 29, 22, 8, 2), STEEL);
          solid(box(201, 17, 6, 13, 1), BONE);
          r(203, 14, 2, 4, "#17100b");
          r(203, 14, 1, 3, BRASS[2]);
          {
            const wire = [
              [205, 15],
              [212, 12],
              [220, 13],
              [226, 18],
              [229, 28],
              [229, 74]
            ];
            for (let k = 1; k < wire.length; k++) {
              const [a, b] = wire[k - 1],
                [c, d] = wire[k],
                n = Math.max(Math.abs(c - a), Math.abs(d - b));
              for (let t = 0; t <= n; t++)
                r(Math.round(a + ((c - a) * t) / n), Math.round(b + ((d - b) * t) / n), 2, 2, "#17100b");
            }
          }
          solid(body, GREEN, "#0f1812", 0.05);
          solid(box(178, 71, 50, 7, 1), GREEN, "#0f1812", 0.05);
          for (const x of [181, 191, 212, 222]) bolt(x, 73, STEEL);
          r(176, 129, 34, 1, GREEN[2]);
          for (const [a, b, u, v] of [
            [174, 126, 4, 5],
            [178, 129, 8, 2],
            [214, 130, 12, 2],
            [174, 78, 2, 7],
            [232, 77, 7, 2],
            [237, 79, 3, 5]
          ]) {
            r(a, b, u, v, RUSTY[1]);
            r(a, b, Math.ceil(u / 2), 1, RUSTY[2]);
            r(a + u - 1, b + v - 1, 1, 1, RUSTY[0]);
          } // paint gone at the corners
          for (const [a, b, n] of [
            [176, 80, 9],
            [207, 113, 7],
            [221, 84, 11],
            [225, 100, 13],
            [190, 126, 5]
          ])
            crack(a, b, n, 0.4, 0.7, "#1a281f");
          for (const [x, v] of [
            [180, 9],
            [182, 13],
            [183, 6]
          ])
            r(x, 125, 1, v - 4, "#17130c"); // oil, from the tap
          solid(box(234, 60, 9, 5, 1), BRASS);
          solid(box(235, 64, 7, 12, 1), ["#6f8078", "#a9b8ac", "#d8e0d4"]);
          r(236, 70, 4, 4, "#a5762c");
          bar(184, 121, 52, 2);
          bar(234, 78, 2, 45);
          solid(box(178, 118, 8, 7, 1), BRASS);
          r(181, 114, 2, 14, BRASS[1]);
          r(180, 114, 4, 1, BRASS[2]);
          solid(box(176, 85, 43, 27, 1), ["#8a6a2c", "#b08d42", "#c9a859"], "#2a1e0a", 0.06);
          words("MOTOR", 183, 89, "#2a1c0c");
          words("No", 180, 100, "#2a1c0c");
          words("317", 198, 100, "#2a1c0c");
          const foot = box(164, 139, 142, 11, 1);
          cast(foot, 2, 3);
          solid(foot, WOOD, undefined, "h");
          crack(166, 144, 16, 1, 0, "#1f120a");
          crack(286, 145, 18, 1, 0, "#1f120a");
          solid(box(168, 133, 134, 7, 1), STEEL, undefined, 0.1);
          for (const x of [171, 210, 256, 294]) bolt(x, 135, STEEL);
          solid(box(240, 98, 14, 36, 1), STEEL); // what the wheel turns on
          cast(round(250, 104, 30), 3, 3);
          // ---- the box of spares
          const tin = box(224, 18, 74, 39, 1);
          cast(tin, 3, 3);
          solid(box(224, 6, 74, 13, 1), RED, undefined, 0.07);
          for (const [a, b, u, v] of [
            [286, 7, 6, 2],
            [292, 9, 4, 3],
            [226, 14, 3, 3],
            [250, 16, 9, 1]
          ])
            r(a, b, u, v, RUSTY[1]);
          r(228, 9, 40, 1, RED[2]);
          for (const x of [232, 284]) {
            r(x, 16, 7, 4, "#17100b");
            r(x, 16, 6, 3, BRASS[1]);
            r(x, 16, 6, 1, BRASS[2]);
          }
          solid(tin, STEEL, undefined, 0.08);
          r(227, 21, 68, 33, "#15100c");
          r(249, 21, 2, 33, STEEL[1]);
          r(272, 21, 2, 33, STEEL[1]);
        });
        {
          // the spares standing in their box, and the tray your own lie in
          const q = ROOM.getContext("2d"),
            p = pen(q, 320, 180);
          for (const [s, xs] of [
            [0, [227, 234, 241]],
            [1, [252, 262]],
            [2, [274, 285]]
          ])
            for (const x of xs) q.drawImage(FUSE[s][0], x, 54 - FL[s]);
          const tray = box(43, 148, 98, 26, 1);
          p.cast(tray, 2, 3);
          p.solid(tray, WOOD, undefined, "h");
          p.r(47, 152, 90, 18, "#17100b");
          p.r(48, 153, 89, 17, GREEN[0]);
          p.r(48, 169, 89, 1, GREEN[1]);
          [0, 1, 2].forEach(s => {
            const b = BED(s),
              u = FL[s] + 4,
              v = FW[s] + 2;
            p.r(h2(b.x) - (u >> 1), h2(b.y) - (v >> 1), u, v, "#14201a");
          });
        }

        let ang = null,
          chug = 0,
          burst = null;
        const knobAt = () => ({ x: WHEEL.x + Math.cos(ang) * WHEEL.arm, y: WHEEL.y + Math.sin(ang) * WHEEL.arm });
        const puff = n => {
          for (let i = 0; i < n; i++)
            smoke.add(338 + R(4) - 2, 77 + R(6) - 3, -30 - R(70), 10 - R(50), 3 + R(3), 1.9, false);
        };
        function drawHand(h) {
          const f = h.f,
            sh = h.bump ? Math.round(Math.sin(clock * 70)) : 0,
            p = f.crank ? knobAt() : h,
            x = h2(p.x) + sh,
            y = h2(p.y),
            shut = f.hold || f.crank || h.down;
          if (f.hold) put(FUSE[f.hold.s][f.hold.b], x, y);
          g.drawImage(GRABS[h.i][big][shut ? 1 : 0], x - 6 * big, y - 6 * big);
        }
        return {
          open() {
            ang = null;
            burst = null;
            smoke.clear();
          },
          event(M, s) {
            if (s === "cough") puff(works().running(0) ? 8 : 3);
            if (s !== "bang") return;
            puff(10);
            if (M.blewAt < 0) return;
            const p = SLOT(M.blewAt);
            burst = { x: p.x, y: p.y, left: 1.6 };
            for (let i = 0; i < 6; i++)
              smoke.add(p.x + R(8) - 4, p.y - R(8), R(60) - 30, -20 - R(40), 3 + R(2), 1.5, true);
          },
          step(M, dt) {
            // the wheel is drawn where your own hand has it at once, and comes back to the world's when you let go
            const c = works()
                .at(0)
                .find(p => p.fix.crank),
              my = c && c.id === host.world().me.id;
            if (ang === null) ang = M.ang;
            if (my && mine.wheel !== null) {
              ang += clamp(mine.wheel, -TAU, TAU) * (1 - Math.exp(-40 * dt));
              mine.wheel *= Math.exp(-40 * dt);
            } else {
              if (!my) mine.wheel = null;
              ang += wrap(M.ang - ang) * (1 - Math.exp(-14 * dt));
            }
            const won = works().running(0);
            if (M.needle > 0.3 || won) {
              // it leaks all the time it turns, and harder each time it fires
              const k = won ? 1 : M.needle,
                was = chug;
              chug = (was + dt * (won ? 1.5 : 2.2 * k)) % 1;
              if (chug < was)
                for (let i = 0; i < 3; i++) smoke.add(340, 76 + R(6) - 3, -30 - R(50), -R(20), 3 + R(2.4), 2.3, false);
              else if (R() < dt * 3 * k) smoke.add(340, 76, -24, -4, 1.6 + R(0.8), 1.3, false);
            }
            if (burst && (burst.left -= dt) > 0 && R() < dt * 5)
              smoke.add(burst.x + R(4) - 2, burst.y - 6, R(8) - 4, -12, 1.8, 1.7, true);
            smoke.step(dt);
          },
          draw(M, hands) {
            const t = now(),
              since = M.blew ? t - M.blew : 99,
              flash = Math.max(0, 1 - since * 5),
              shake = still ? 0 : Math.max(0, 0.5 - since),
              black = Math.max(0, 1.1 - since),
              won = state().fixed[0];
            const jx = shake > 0 ? Math.round((R(4) - 2) * shake * 2) : 0,
              { r, solid } = pen(g, PW, PH);
            if (jx) r(0, 0, PW, PH, "#0b0907");
            g.setTransform(1, 0, 0, 1, jx, 0);
            g.drawImage(ROOM, 0, 0);
            {
              // the needle
              const x = h2(GAUGE.x),
                y = h2(GAUGE.y),
                a = 0.8 * Math.PI + 1.4 * Math.PI * clamp(M.needle + (M.needle > 0.04 ? (R(1) - 0.5) * 0.03 : 0));
              for (let q = -2; q <= 13; q++)
                r(
                  Math.round(x + Math.cos(a) * q),
                  Math.round(y + Math.sin(a) * q),
                  q < 8 ? 2 : 1,
                  q < 8 ? 2 : 1,
                  "#17100b"
                );
              solid(round(x, y, 2), BRASS);
            }
            M.slots.forEach((s, i) => {
              const p = SLOT(i),
                x = p.x / 2,
                y = p.y / 2;
              if (s.soot) g.drawImage(SOOT[i % 3], x - 7, y - 22);
              put(CLIPS[s.s], x + 0.5, y + 0.5);
              if (s.f) put(FUSE[s.f.s][s.f.b], x + 0.5, y + 0.5);
            });
            {
              const w = Math.round(104 * (1 - M.door));
              if (w > 9) g.drawImage(DOORART, 28, 75, w, 46);
              else g.drawImage(LEAF, 18, 74);
            }
            {
              // the switch: two blades on a hinge, and the bar you pull
              const x = h2(SW.x),
                y = h2(SW.top + (SW.bot - SW.top) * M.sw),
                a = Math.min(y, 42),
                b = Math.max(y, 42);
              for (const q of [x - 4, x + 5]) {
                r(q - 1, a, 4, b - a, "#17100b");
                r(q, a, 2, b - a, COPPER[1]);
                r(q, a, 1, b - a, COPPER[2]);
              }
              solid(box(x - 9, y - 3, 20, 7, 2), WOOD);
              r(x - 6, y - 1, 12, 1, "#c08a54");
            }
            const drop = q => q.from + 20 * (t - q.at) + 380 * (t - q.at) * (t - q.at); // where a dropped one has got to
            for (const q of M.bits) if (drop(q) >= q.y) put(BROKEN[q.s][q.b], h2(q.x), h2(q.y));
            for (const q of M.loose) put(LYING[q.s][q.b], h2(q.x) + 0.5, h2(q.y) + 0.5);
            {
              const f = TAU / 5;
              put(WHEELS[Math.floor(((((ang % f) + f) % f) / f) * 12) % 12], 250.5, 104.5);
              const k = knobAt();
              put(KNOB, h2(k.x) + 0.5, h2(k.y) + 0.5);
            }
            for (const q of M.bits) if (drop(q) < q.y) put(FUSE[q.s][q.b], h2(q.x), h2(drop(q)));
            const on = won ? clamp((t - won) * 1.6 - 0.2) : 0,
              blink = won && t - won < 1.6 && Math.sin((t - won) * 34) > 0.2 ? 0.35 : 0,
              lit = on > 0 && !blink;
            for (const [x, y] of LAMPS) g.drawImage(LAMP[lit ? 1 : 0], h2(x) - 9, h2(y) - 9);
            smoke.draw(g);

            // the dark, and the light each of you is holding: in steps on the grid, broken up where one meets the next, as the
            // game's is when you walk about (view2d.js). Every step is a flat tone of black; the dots are where two meet
            const all =
                black > 0.75
                  ? []
                  : hands.map(h => {
                      const p = h.f.crank ? knobAt() : h;
                      return [p.x / 2, p.y / 2, h.me ? 120 : 62];
                    }),
              room = black > 0.3 ? 0.02 : lit ? 0.62 : 0.2;
            if (lit) for (const [x, y] of LAMPS) all.push([x / 2, y / 2, 210]);
            dark(all, room);
            // the hands go over the dark: they are cursors, not things in the room
            for (const h of hands) if (!h.me) drawHand(h);
            const me = hands.find(h => h.me);
            if (me) {
              drawHand(me);
              const p = me.f.crank ? knobAt() : me;
              ring(h2(p.x), h2(p.y));
            }
            if (flash > 0) {
              g.globalAlpha = flash * (still ? 0.25 : 0.8);
              r(0, 0, PW, PH, "#ffe7b0");
              g.globalAlpha = 1;
            }
          }
        };
      })();

      /* ==== the pump ==== */
      const pump = (() => {
        const {
            gears: GEARS,
            play: PLAY,
            drive: DRIVE,
            beam: BEAM,
            shelf: SHELF,
            well: WELL,
            lever: LEVER,
            button: BUTTON
          } = works().GEO.P,
          GAUGE = { x: 289, y: 50 },
          BOARD = { x: 6, top: 34, h: 88 },
          FAN = { x: 249, y: 110 };
        const GO = (() => {
          // how each turns when the driving one does, worked out so that the teeth meet
          const a = [];
          a[DRIVE] = [1, 0];
          const next = (p, q) => {
            const [x, y, , n] = GEARS[p],
              [u, v, , m] = GEARS[q],
              f = Math.atan2(v - y, u - x),
              [c, d] = a[p];
            a[q] = [(-c * n) / m, f + Math.PI - Math.PI / m + ((f - d) * n) / m];
          };
          for (let i = DRIVE; i > 0; i--) next(i, i - 1);
          for (let i = DRIVE; i < GEARS.length - 1; i++) next(i, i + 1);
          return a;
        })();
        // cut metal: a toothed rim, a turned groove, a sunk web with holes or spokes, and a boss with a nut on it. The light is from the
        // top left and stays there as they turn, with a sheen across the face as turned metal has. Which are stuck is for the hand to find,
        // so every one has the same few spots of rust.
        const METAL = [
            ["#1f2224", "#3a3e40", "#5b6062", "#818686", "#aeb2ae", "#dadbd2"],
            ["#33240f", "#5e4419", "#8a682a", "#b28c40", "#d6b566", "#f3e0a0"]
          ],
          cogs = {};
        function cog(i, a) {
          // made as each is first wanted
          const [, , n, teeth] = GEARS[i],
            all = Math.round(n * 12),
            k = ((Math.round((a / TAU) * all) % all) + all) % all,
            key = i * 1000 + k;
          if (cogs[key]) return cogs[key];
          const c = Math.ceil(n) + 5,
            cx = c + GEARS[i][0] - Math.round(GEARS[i][0]),
            cy = c + GEARS[i][1] - Math.round(GEARS[i][1]),
            th = (k / all) * TAU,
            tones = METAL[n < 13 ? 1 : 0],
            hub = n > 20 ? 7 : n > 14 ? 5 : 3.4;
          const rim = n - (n > 20 ? 8 : n > 14 ? 6.4 : 5.2),
            eyes = n > 20 ? 6 : n > 14 ? 5 : 0,
            nut = n > 20 ? 3.4 : n > 14 ? 2.4 : 1.9;
          const high = (x, y) => {
            // how far each spot stands out: 0 is nothing there
            const X = x - cx,
              Y = y - cy,
              d = Math.hypot(X, Y),
              b = Math.atan2(Y, X) - th;
            if (d > n + 2.7) return 0;
            if (d > n - 3.5) {
              const t = (b / TAU) * teeth,
                half = 0.228 - (d - n) * 0.022; // a shade under half a tooth's pitch where they meet, which is the play in it
              if (Math.abs(t - Math.round(t)) > half) return 0;
              return 3;
            }
            if (d > rim) return 3;
            if (d > rim - 1) return 1;
            if (d < hub) {
              const q = Math.abs(wrap(b * 6) / 6);
              return d * Math.cos(q) < nut ? 5 : 4;
            }
            if (d < hub + 1) return 1;
            if (eyes) {
              const p = (b / TAU) * eyes,
                w = (Math.abs(p - Math.round(p)) / eyes) * TAU * d;
              if (
                n > 20
                  ? w > 2.4 && d > hub + 2 && d < rim - 2
                  : Math.hypot(d - (hub + rim) / 2, ((0.5 - Math.abs(p - Math.round(p))) / eyes) * TAU * d) <
                    (rim - hub) / 2 - 0.9
              )
                return 0;
            }
            return 2;
          };
          return (cogs[key] = art(c * 2 + 1, c * 2 + 1, ({ r }) => {
            for (let y = 0; y <= c * 2; y++)
              for (let x = 0; x <= c * 2; x++) {
                const h = high(x, y);
                if (!h) {
                  if (high(x - 1, y) || high(x + 1, y) || high(x, y - 1) || high(x, y + 1)) r(x, y, 1, 1, "#0d0b0a");
                  continue;
                }
                if (h === 1) {
                  r(x, y, 1, 1, tones[0]);
                  continue;
                }
                let t = h === 2 ? 1 : h === 5 ? 3 : 2;
                const d = Math.hypot(x - cx, y - cy),
                  s = Math.cos(2 * (Math.atan2(y - cy, x - cx) + 2.2));
                if (high(x - 1, y - 1) < h) t += h === 2 ? 0 : 2;
                else if (high(x + 1, y + 1) < h) t--;
                else if (h < 5 && d > 3) t += s > 0.8 ? 1 : 0;
                const X = Math.cos(-th) * (x - cx) - Math.sin(-th) * (y - cy),
                  Y = Math.sin(-th) * (x - cx) + Math.cos(-th) * (y - cy),
                  q = hash(Math.round(X / 2) + 40, Math.round(Y / 2) + i * 50 + 40);
                r(x, y, 1, 1, q > 0.965 && h < 4 ? (t > 2 ? "#a2623a" : "#6d3f26") : tones[clamp(t, 1, 5)]);
              }
          }));
        }
        const BEAMS = Array.from({ length: 21 }, (_, k) =>
          art(107, 45, ({ solid }) => {
            const a = ((k - 10) / 10) * 0.28,
              c = 53,
              d = 22,
              q = (x, y) => arm(x - c, y - d, a);
            solid(
              (x, y) => {
                const [t, u] = q(x, y);
                return Math.abs(t) < BEAM.arm && u < 3.2 - Math.abs(t) * 0.03;
              },
              RED,
              "#200a07",
              0.08
            );
            for (const s of [-1, 1])
              solid(round(c + s * Math.cos(a) * BEAM.arm, d + s * Math.sin(a) * BEAM.arm, 4), WOOD);
            solid(round(c, d, 4), BRASS);
          })
        );
        const FLASK = art(17, 24, ({ r, solid }) => {
          solid(box(1, 6, 15, 17, 2), ["#2c3a2e", "#44584a", "#6a8070"], "#0e1410");
          solid(box(5, 1, 7, 7, 1), STEEL, "#1c1b19");
          r(6, 0, 5, 2, "#3a2a1a");
          r(4, 12, 9, 6, "#c8b47a");
          r(5, 13, 7, 1, "#6a4a1e");
          r(5, 16, 5, 1, "#6a4a1e");
          r(3, 8, 1, 12, "#88a090");
        });
        const POUR = art(24, 17, ({ solid, r }) => {
          solid(box(7, 1, 17, 15, 2), ["#2c3a2e", "#44584a", "#6a8070"], "#0e1410");
          solid(box(1, 5, 7, 7, 1), STEEL, "#1c1b19");
          r(12, 4, 6, 9, "#c8b47a");
          r(13, 5, 1, 7, "#6a4a1e");
          r(16, 5, 1, 5, "#6a4a1e");
          r(9, 3, 12, 1, "#88a090");
        });
        const inWell = (x, y, k = 0) =>
          ((x - WELL.x) / (WELL.a - k)) ** 2 + ((y - WELL.y) / (WELL.b - k * 0.45)) ** 2 < 1;
        const ROOM = art(PW, PH, ({ r, solid, flat, cast, words, bolt }) => {
          wall(r);
          const bar = (x0, y0, x1, y1, w, c) => {
            const a = Math.atan2(y1 - y0, x1 - x0),
              l = Math.hypot(x1 - x0, y1 - y0),
              f = (x, y) => {
                const [t, u] = arm(x - x0, y - y0, a);
                return t > -w && t < l + w && u <= w;
              };
            cast(f, 2, 3);
            solid(f, c, undefined, 0.09);
          };
          // the well in the floor, a ring of cut stone round it, and nothing to see down it
          for (let y = 140; y < PH; y++)
            for (let x = 0; x < 110; x++)
              if (inWell(x, y, -7) && !inWell(x, y)) {
                const a = (Math.atan2((y - WELL.y) * 3, x - WELL.x) / TAU + 1) * 15,
                  k = Math.floor(a),
                  e = a - k < 0.09 || !inWell(x, y, -6) || inWell(x, y, -1),
                  c = [
                    ["#4d4334", "#6b5e49", "#8a7a5f"],
                    ["#463d2f", "#625643", "#7f7058"]
                  ][k & 1];
                r(x, y, 1, 1, e ? "#17100b" : c[y > WELL.y ? (hash(x, y) > 0.8 ? 1 : 2) : hash(x, y) > 0.8 ? 0 : 1]);
              }
          for (let y = 140; y < PH; y++)
            for (let x = 0; x < 110; x++)
              if (inWell(x, y)) {
                const d = y - (WELL.y - WELL.b * Math.sqrt(Math.max(0, 1 - ((x - WELL.x) / WELL.a) ** 2)));
                r(
                  x,
                  y,
                  1,
                  1,
                  d < 5 + hash(x >> 3, 2) * 3 ? (((x >> 3) + (d > 3 ? 1 : 0)) & 1 ? "#2a2119" : "#221a13") : "#070605"
                );
              }
          // the outlet: along behind the machine, up the right-hand wall and out, with the gauge and the lever on it
          {
            const low = box(70, 122, 224, 10, 2),
              high = box(284, -3, 11, 134, 2);
            cast(low, 2, 3);
            cast(high, 3, 1);
            solid(low, RUSTY, undefined, 0.12);
            solid(high, RUSTY, undefined, 0.12);
            for (const y of [14, 72, 110]) {
              solid(box(281, y, 17, 6, 1), STEEL, undefined, 0.08);
              bolt(283, y + 1, RUSTY);
              bolt(292, y + 1, RUSTY);
            }
            solid(round(289, 126, 7), RUSTY, undefined, 0.1);
          }
          {
            const { x, y } = GAUGE;
            cast(round(x, y, 14), 2, 3);
            solid(round(x, y, 14), BRASS);
            flat(round(x, y, 11.2), "#17100b");
            flat(round(x, y, 10.3), "#e6dbb8");
            for (let k = 0; k <= 80; k++) {
              const a = 0.8 * Math.PI + (1.4 * Math.PI * k) / 80,
                c = Math.cos(a),
                q = Math.sin(a);
              if (k > 56) {
                r(Math.round(x + c * 9), Math.round(y + q * 9), 1, 1, "#a8382c");
                r(Math.round(x + c * 8), Math.round(y + q * 8), 1, 1, "#a8382c");
              } else if (k % 14 === 0)
                for (const d of [8, 9]) r(Math.round(x + c * d), Math.round(y + q * d), 1, 1, "#2a1c12");
            }
          }
          solid(box(293, 91, 11, 8, 1), BRASS);
          solid(round(LEVER.x, LEVER.y, 7), BRASS, undefined, 0.05);
          solid(box(300, 151, 18, 9, 1), IRON);
          for (let x = 303; x < 317; x += 3) r(x, 153, 1, 5, "#070605");
          // the bed it stands on, and the iron that carries the gears: legs, and an arm from each to the next
          cast(box(88, 131, 190, 14, 1), 3, 3);
          for (let x = 88, k = 0; x < 278; k++) {
            const w = [27, 33, 24, 30, 26, 32, 18][k];
            solid(
              box(x, 131, w, 15, 1),
              [
                ["#4d4334", "#6b5e49", "#8a7a5f"],
                ["#544938", "#74664f", "#948467"]
              ][k & 1],
              "#17100b",
              0.07
            );
            x += w;
          }
          bar(150, 88, 128, 130, 4, IRON);
          bar(150, 88, 174, 130, 4, IRON);
          bar(208, 81, 200, 130, 3, IRON);
          bar(96, 80, 101, 130, 3, IRON);
          for (let i = 0; i < 7; i++) bar(GEARS[i][0], GEARS[i][1], GEARS[i + 1][0], GEARS[i + 1][1], 2.6, IRON);
          for (const [x, y, n] of GEARS) cast(round(x, y, n), 3, 4);
          for (const x of [101, 128, 174, 200]) {
            solid(box(x - 8, 127, 17, 5, 1), STEEL, undefined, 0.08);
            bolt(x - 6, 128, RUSTY);
            bolt(x + 4, 128, RUSTY);
          }
          // the pump, over the well, with its pipe going down
          {
            const p = box(47, 118, 11, 48, 0);
            solid((x, y) => p(x, y) && (y < WELL.y - 4 || inWell(x, y)), RUSTY, undefined, 0.12);
            for (let y = 158; y < 172; y++)
              for (let x = 47; x < 58; x++) if (inWell(x, y) && hash(x, y) < (y - 157) / 9) r(x, y, 1, 1, "#070605");
          }
          cast(box(40, 78, 30, 48, 3), 3, 3);
          solid(box(42, 78, 26, 48, 2), GREEN, undefined, 0.07);
          solid(box(38, 74, 34, 7, 1), GREEN);
          solid(box(38, 119, 34, 8, 1), GREEN);
          for (const x of [40, 53, 66]) {
            bolt(x, 76);
            bolt(x, 121);
          }
          solid(box(46, 90, 18, 13, 1), BRASS);
          for (const y of [94, 97]) r(49, y, y === 94 ? 12 : 8, 1, "#4a3614");
          r(65, 84, 1, 9, "#7a4427");
          r(44, 108, 2, 7, "#7a4427");
          // the beam's post, hung from the roof
          cast(box(144, -2, 13, 40, 1), 2, 3);
          solid(box(144, -2, 13, 40, 1), STEEL, undefined, 0.08);
          bolt(149, 6, RUSTY);
          bolt(149, 14, RUSTY);
          // the shelf, the motor on the bed
          cast(box(SHELF.x, SHELF.y + 23, SHELF.w, 5, 0), 2, 3);
          solid(box(SHELF.x, SHELF.y + 23, SHELF.w, 5, 0), WOOD, undefined, "h");
          for (const x of [SHELF.x + 4, SHELF.x + SHELF.w - 7]) solid(box(x, SHELF.y + 27, 3, 6, 0), IRON);
          cast(box(236, 92, 38, 38, 4), 3, 2);
          solid(box(236, 92, 38, 36, 7), GREEN, undefined, 0.07);
          solid(box(228, 104, 11, 14, 1), STEEL, undefined, 0.06);
          solid(box(233, 126, 44, 6, 0), IRON);
          for (const y of [96, 124]) for (const x of [240, 268]) bolt(x, y === 96 ? 95 : 122);
          solid(round(FAN.x, FAN.y, 11), IRON);
          solid(box(BUTTON.x - 5, BUTTON.y - 7, 11, 14, 1), BRASS, undefined, 0.06);
          // the floor: loose stones as in the generator's room, oil that has run off the machine, a bucket for it, a rag, and a gear past using (Ric, 2026-12-24)
          {
            const ST = ["#17100b", "#2b2015", "#40301f", "#5a452d", "#77603f", "#94794f"],
              oval = (cx, cy, a, b) => (x, y) => ((x - cx) / a) ** 2 + ((y - cy) / b) ** 2 <= 1;
            for (const [x, y, a, b] of [
              [186, 150, 17, 3.4],
              [199, 153, 9, 2.6],
              [175, 154, 6, 1.8]
            ])
              flat(oval(x, y, a, b), "#1c140c");
            for (const [x, y, w] of [
              [178, 149, 9],
              [192, 151, 6],
              [199, 153, 4]
            ])
              r(x, y, w, 1, "#5e4a26");
            for (const [x, y] of [
              [208, 157],
              [168, 158],
              [214, 155]
            ])
              r(x, y, 2, 1, "#1c140c");
            for (const [x, y, u, v] of [
              [2, 147, 9, 6],
              [9, 151, 5, 3],
              [100, 148, 6, 4],
              [118, 172, 8, 5],
              [127, 175, 4, 3],
              [206, 172, 6, 4],
              [292, 170, 10, 7],
              [286, 174, 5, 4],
              [303, 165, 5, 3],
              [306, 146, 7, 5]
            ]) {
              const f = box(x, y, u, v, 2);
              cast(f, 1, 2);
              solid(f, [ST[1], ST[3], ST[5]], "#0d0906", 0.1);
            }
            // the gear, lying flat, two of its teeth gone
            {
              const cx = 236,
                cy = 164,
                th = (x, y) => Math.atan2((y - cy) * 2.3, x - cx),
                d = (x, y) => Math.hypot(x - cx, (y - cy) * 2.3),
                f = (x, y) => {
                  const q = d(x, y),
                    t = ((th(x, y) / TAU + 1) * 11) % 11;
                  return (
                    q > 5 &&
                    (q < 14 || (q < 18 && Math.abs(t - Math.round(t)) < 0.27 && ![2, 3].includes(Math.round(t) % 11)))
                  );
                };
              cast((x, y) => f(x, y) || f(x, y - 1), 2, 2);
              solid((x, y) => f(x, y - 2) || f(x, y - 1), ["#17120e", "#2a211a", "#33281f"]);
              solid(f, RUSTY, undefined, 0.2);
            }
            // the bucket, and the rag
            {
              const f = (x, y) => y >= 146 && y <= 162 && Math.abs(x - 270) <= 9 - (y - 146) * 0.16;
              cast(f, 3, 2);
              solid(f, STEEL, undefined, 0.09);
              solid(oval(270, 146, 9.4, 2.6), STEEL);
              flat(oval(270, 146, 7.4, 1.5), "#17100b");
              r(266, 146, 5, 1, "#6a5228");
              r(263, 153, 14, 1, STEEL[0]);
              r(264, 158, 3, 2, RUSTY[1]);
            }
            {
              const f = (x, y) =>
                x > 132 &&
                x < 150 &&
                y > 168 + hash(x >> 1, 5) * 2 + Math.abs(x - 141) * 0.1 &&
                y < 175 - hash(x >> 2, 6) * 2;
              cast(f, 1, 1);
              solid(f, ["#4a2a22", "#74453a", "#96614f"], "#160c08");
              r(137, 171, 5, 1, "#4a2a22");
              r(143, 172, 4, 1, "#4a2a22");
            }
          }
          /* two lamps above the motor, red till the pump is finished and green once it runs without you (Ric, 2026-12-24: "a red light
             for not working and a greeen light when its running propperly", "i mean you finnished and its running without you anymore") */
          r(247, 85, 3, 9, "#17100b");
          r(248, 85, 1, 7, STEEL[2]);
          cast(box(237, 72, 23, 14, 2), 2, 3);
          solid(box(237, 72, 23, 14, 2), IRON, undefined, 0.07);
          for (const x of [243, 253]) solid(round(x, 79, 4.4), BRASS);
          // what the board and the dial are, on brass (Ric, 2026-12-24)
          for (const [x, y, w, a, b] of [
            [2, 6, 36, "WATER", "LEVEL"],
            [264, 65, 53, "PRESSURE", "GAUGE"]
          ]) {
            const p = box(x, y, w, 20, 1);
            cast(p, 2, 2);
            solid(p, ["#8a6a2c", "#b08d42", "#c9a859"], "#2a1e0a", 0.06);
            [a, b].forEach((s, k) => words(s, x + Math.round((w - s.length * 6 + 1) / 2), y + 2 + k * 9, "#2a1c0c"));
          }
          // the depth board
          {
            const b = box(BOARD.x, BOARD.top - 5, 12, BOARD.h + 10, 1);
            cast(b, 2, 3);
            solid(b, BONE, "#17100b", 0.08);
            for (let k = 0; k <= 8; k++) {
              const y = BOARD.top + Math.round((k * BOARD.h) / 8);
              r(BOARD.x + 2, y, k & 1 ? 4 : 7, 1, "#2a1c12");
            }
            bolt(BOARD.x + 8, BOARD.top - 4, RUSTY);
            bolt(BOARD.x + 8, BOARD.top + BOARD.h + 2, RUSTY);
          }
        });

        let drops = [],
          fan = 0,
          was = 0;
        const leverAt = M => ({ x: LEVER.x - 15 + Math.round(M.vent * 4), y: LEVER.y - 6 + Math.round(M.vent * 16) });
        const endOf = (M, s) => ({
          x: BEAM.x + s * Math.cos(M.beam * 0.28) * BEAM.arm,
          y: BEAM.y + s * Math.sin(M.beam * 0.28) * BEAM.arm
        });
        const stuck = M => M.gears.filter(q => q.stuck),
          low = q => !q.stuck && q.oil < 0.25; // nearly out: it squeals and sparks
        const reached = M => {
          const on = new Set([DRIVE]);
          for (let i = DRIVE - 1; i >= 0 && !M.gears[i].stuck; i--) on.add(i);
          for (let i = DRIVE + 1; i < 8 && !M.gears[i].stuck; i++) on.add(i);
          return M.gears[DRIVE].stuck ? new Set() : on;
        };
        const landAt = (x, y) =>
          inWell(x, WELL.y) ? WELL.y + 2 : x > 88 && x < 278 && y < 131 ? 133 : Math.max(y + 6, 158); // where oil that misses comes down
        const busy = (M, h) => (h.f.strain && now() - h.f.strain < 0.15 ? 1 : 0),
          flaskOf = (M, h) => M.flasks.some(f => f.by === h.id);
        function drawHand(M, h) {
          // on a stuck gear the hand holds where it took hold and shakes, harder as the thing gives
          const f = h.f,
            q = f.on >= 0 ? M.gears[f.on] : null,
            tight = q && q.stuck,
            hard = tight && busy(M, h) ? (q.oil < 1 ? 1 : 1 + q.free) : 0,
            beat = Math.floor(clock * 30),
            sh = h.bump
              ? Math.round(Math.sin(clock * 60))
              : hard
                ? Math.round((hash(beat, h.i + 3) * 2 - 1) * hard * 1.3)
                : 0,
            sv = hard ? Math.round((hash(beat, h.i + 40) * 2 - 1) * hard) : 0;
          const k = f.beam ? endOf(M, f.beam) : f.vent ? leverAt(M) : tight ? { x: f.gx, y: f.gy } : h,
            has = flaskOf(M, h);
          h.hx = Math.round(k.x) + sh;
          h.hy = Math.round(k.y) + sv;
          if (has) {
            if (f.tip) {
              g.drawImage(POUR, h.hx - 8, h.hy - 12);
              const y1 = f.pour >= 0 ? GEARS[f.pour][1] : landAt(h.x - 8, h.y);
              g.fillStyle = "#d8a63c";
              for (let y = h.hy - 3; y < y1; y += 1)
                if (hash(y - Math.floor(clock * 30), 2) > 0.2) g.fillRect(h.hx - 8, y, 1, 1);
              g.drawImage(GRABS[h.i][big][1], h.hx + 4 - 6 * big, h.hy - 5 * big);
              h.hx += 4;
              return;
            }
            g.drawImage(FLASK, h.hx - 8, h.hy - 14);
          }
          g.drawImage(GRABS[h.i][big][f.beam || f.vent || q || has ? 1 : 0], h.hx - 6 * big, h.hy - 6 * big);
        }
        return {
          open() {
            drops = [];
          },
          event() {},
          step(M, dt, hands) {
            const t = now();
            fan =
              (fan +
                ((works().running(1) ? 1 : M.speed) * 14 +
                  (M.strain && t - M.strain < 0.8 ? 5 * Math.sin(clock * 50) : 0)) *
                  dt) %
              TAU;
            M.gears.forEach((q, i) => {
              if (low(q) && M.speed > 0.4 && !works().running(1) && R() < dt * 16) {
                const a = R(TAU),
                  [x, y] = GEARS[i];
                drops.push({
                  x: x + Math.cos(a) * 3,
                  y: y + Math.sin(a) * 3,
                  vx: Math.cos(a) * 40,
                  vy: Math.sin(a) * 40 - 15,
                  t: 0.2 + R(0.25),
                  c: R() < 0.5 ? "#ffe08a" : "#e8842c"
                });
              }
            });
            for (const h of hands)
              if (h.f.on >= 0 && busy(M, h) && M.gears[h.f.on].stuck && M.gears[h.f.on].oil >= 1 && R() < dt * 14) {
                const a = R(TAU),
                  [x, y, n] = GEARS[h.f.on];
                drops.push({
                  x: x + Math.cos(a) * n * 0.8,
                  y: y + Math.sin(a) * n * 0.8,
                  vx: R(16) - 8,
                  vy: -5,
                  t: 0.9,
                  c: ["#a2623a", "#6d3f26", "#c07a48"][Math.floor(R(3))]
                });
              }
            if (M.vent > 0.4 && M.press > 0.02 && drops.length < 160)
              for (let k = 0; k < 2; k++)
                drops.push({
                  x: 303,
                  y: 95 + R(3),
                  vx: 14 + R(22),
                  vy: 10 + R(20),
                  t: 0.7,
                  c: WATER[2 + Math.floor(R(3))]
                });
            for (const d of drops) {
              d.t -= dt;
              d.vy += 190 * dt;
              d.x += d.vx * dt;
              d.y += d.vy * dt;
            }
            drops = drops.filter(d => d.t > 0 && d.y < 156);
          },
          draw(M, hands) {
            const { r, solid } = pen(g, PW, PH),
              T = now(),
              run = works().running(1),
              shake = M.shake && T - M.shake < 0.5;
            const j = !still && shake ? Math.round((R(2) - 1) * 1.6) : 0;
            if (j) r(0, 0, PW, PH, "#0b0907");
            g.setTransform(1, 0, 0, 1, 0, j);
            g.drawImage(ROOM, 0, 0);
            M.flasks.forEach((f, i) => {
              if (f.by < 0) g.drawImage(FLASK, SHELF.x + 1 + i * 17, SHELF.y);
            });
            // the gears, each as far as the push gets to it
            const on = reached(M),
              give = M.beam * clamp(1 - M.speed * 4);
            // teeth never pass through teeth: the whole train goes together, a stuck one not at all, and up to a stuck one there is only the play between them
            const tight = (a, b) => {
              for (let i = a, s = Math.sign(b - a); i !== b; i += s) if (M.gears[i].stuck) return true;
              return M.gears[b].stuck;
            };
            const angle = i => {
              let play = on.has(i) ? give : 0;
              if (M.gears[i].stuck) play = 0;
              else
                M.gears.forEach((p, k) => {
                  if (p.wob && (k === i || !tight(i, k))) play += p.wob * GEARS[k][2] * Math.sign(GO[k][0]);
                });
              return GO[i][1] + GO[i][0] * (M.turn + clamp(play, -PLAY, PLAY) / GEARS[DRIVE][2]);
            };
            // the pump's rod, on a pin in the last gear
            const end = GEARS[7],
              pa = angle(7),
              px = Math.round(end[0] + Math.cos(pa) * 8),
              py = Math.round(end[1] + Math.sin(pa) * 8);
            M.gears.forEach((q, i) => {
              const c = cog(i, angle(i)),
                x = Math.round(GEARS[i][0]),
                y = Math.round(GEARS[i][1]);
              g.drawImage(c, x - (c.width >> 1), y - (c.width >> 1));
              if (q.oil > 0) {
                r(x - 2, y - 2, 5, 5, "#1a1208");
                r(x - 1, y - 2, 2, 1, "#f0cf7a");
                const l = Math.ceil(q.oil * 13);
                r(x - 1, y + 3, 4, l + 1, "#1a1208");
                r(x, y + 3, 2, l, "#c08a2c");
                r(x, y + 3, 1, l, "#e8b850");
              } // its oil: the same length on every gear, and when it is gone the gear seizes (Ric, 2026-12-24)
            });
            {
              const y = Math.round(66 + Math.sin(pa) * 7);
              for (let k = y; k < 75; k++) {
                r(52, k, 5, 1, "#17100b");
                r(53, k, 3, 1, STEEL[k & 1 ? 1 : 2]);
              }
              for (let k = py; k <= y; k++) {
                const x = Math.round(px + ((54 - px) * (k - py)) / Math.max(1, y - py));
                r(x - 2, k, 5, 1, "#17100b");
                r(x - 1, k, 3, 1, STEEL[1]);
                r(x - 1, k, 1, 1, STEEL[2]);
              }
              solid(round(54, y, 2.4), BRASS);
              solid(round(px, py, 2.4), BRASS);
            }
            // the beam's link to the driving gear
            {
              const q = { x: GEARS[DRIVE][0], y: GEARS[DRIVE][1] },
                a = { x: BEAM.x + 14, y: BEAM.y + M.beam * 4 },
                b = { x: q.x + 17, y: q.y - 12 + M.beam * 3 };
              for (let y = Math.round(a.y); y <= b.y; y++) {
                const x = Math.round(a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y));
                r(x - 2, y, 5, 1, "#17100b");
                r(x - 1, y, 3, 1, STEEL[1]);
                r(x - 1, y, 1, 1, STEEL[2]);
              }
              solid(round(Math.round(b.x), Math.round(b.y), 2.4), BRASS);
            }
            g.drawImage(BEAMS[Math.round(M.beam * 10) + 10], BEAM.x - 53, BEAM.y - 22);
            // the motor: its fan behind the bars, and the button that starts it
            {
              const { x, y } = FAN;
              for (let v = -9; v <= 9; v++)
                for (let u = -9; u <= 9; u++) {
                  const d = Math.hypot(u, v);
                  if (d > 9.2) continue;
                  const q = wrap((Math.atan2(v, u) - fan) * 4) / 4;
                  r(
                    x + u,
                    y + v,
                    1,
                    1,
                    d < 2.2 ? STEEL[2] : Math.abs(q) < 0.36 ? (u + v < 0 ? "#8a8f8c" : "#5d6260") : "#0d0b0a"
                  );
                }
              for (const u of [-6, 0, 6]) {
                const l = Math.round(Math.sqrt(85 - u * u));
                r(x + u, y - l, 1, l * 2 + 1, IRON[2]);
              }
              const inn = M.on || run || (M.push && T - M.push < 0.3);
              if (!inn) solid(round(BUTTON.x, BUTTON.y + 1, 4), RED, "#200a07");
              solid(round(BUTTON.x, BUTTON.y + (inn ? 1 : -1), inn ? 3.2 : 4), RED, "#200a07");
              if (!inn) r(BUTTON.x - 2, BUTTON.y - 3, 2, 1, "#e0937c");
            }
            for (const [x, y, w] of M.spills) {
              r(x, y, w, 1, "#1a1208");
              if (w > 3) r(x + 1, y, 1, 1, "#8a6424");
            }
            // a glint a long way down, while there is water to glint
            if (M.level > 0.05)
              for (let k = 0; k < 5; k++)
                if (hash(k, Math.floor(clock * 3)) > 0.5) r(66 + k * 4, 165 + (k & 1), 2, 1, "#16292c");
            // how deep it is down there
            {
              const y = Math.round(BOARD.top + (1 - M.level) * BOARD.h);
              for (let k = BOARD.top - 4; k < y; k += 2) r(BOARD.x + 9, k, 1, 1, "#4a3a26");
              solid(box(BOARD.x - 2, y - 3, 15, 7, 1), RED, "#200a07");
            }
            // the pressure, and its lever
            {
              const a = 0.8 * Math.PI + 1.4 * Math.PI * clamp(M.press + (M.speed > 0.2 ? (R() - 0.5) * 0.03 : 0));
              for (let q = -3; q <= 8; q++)
                r(Math.round(GAUGE.x + Math.cos(a) * q), Math.round(GAUGE.y + Math.sin(a) * q), 1, 1, "#17100b");
              r(GAUGE.x - 1, GAUGE.y - 1, 3, 3, "#17100b");
              r(GAUGE.x - 1, GAUGE.y - 1, 2, 2, BRASS[2]);
              const e = leverAt(M),
                b = Math.atan2(e.y - LEVER.y, e.x - LEVER.x),
                f = (x, y) => {
                  const [q, u] = arm(x - LEVER.x, y - LEVER.y, b);
                  return q > -4 && q < 17 && u <= 2.3;
                };
              f.at = [LEVER.x - 21, LEVER.y - 21, 42, 42];
              solid(f, RED, "#200a07");
              solid(round(LEVER.x, LEVER.y, 3), STEEL);
            }
            for (const d of drops) r(Math.round(d.x), Math.round(d.y), 1, 1, d.c);
            dark([[160, 74, 205], [run ? 253 : 243, 79, 24], ...hands.map(h => [h.x, h.y, h.me ? 110 : 55])], 0.3);
            // the lamps over the dark, because the lit one makes its own light
            bulb(r, 243, 79, !run, false);
            bulb(r, 253, 79, run, true);
            for (const h of hands) if (!h.me) drawHand(M, h);
            const me = hands.find(h => h.me);
            if (me) {
              drawHand(M, me);
              ring(me.hx, me.hy);
            }
          }
        };
      })();

      /* ==== the floodgate ==== */
      const floodgate = (() => {
        const F = works().GEO.F,
          { nx: NX, ny: NY, gate: GATE, valve: VALVE, crank: CRANK, peg: PEG } = F,
          DIAL = { x: 208, y: 74 },
          LAMPAT = [127, 14],
          ARM = 19,
          /* what it needs running before it can be worked, a lamp to each, red till it is and then green (Ric, 2026-12-25:
             "add in lights at the gate but for power and pump ... when they are green you can work on it") */
          NEEDS = [
            [47, 0, "POWER"],
            [92, 1, "PUMP"]
          ];
        const DX = [1, 0, -1, 0],
          DY = [0, 1, 0, -1],
          mid = k => ({ x: F.gx + 13 + F.cell * (k % NX), y: F.gy + 13 + F.cell * Math.floor(k / NX) }),
          stopY = q => GATE.y + GATE.up + q * (GATE.h - GATE.up);
        const WET = ["#24424a", "#477079", "#86b0b2"];
        const both = fn => [COPPER, WET].map(fn);
        // a piece at any of sixteen angles, dry or wet: two arms with a collar on each, and a boss in the middle for the bolt
        const PIECE = [false, true].map(bend =>
          both(col =>
            Array.from({ length: 16 }, (_, n) =>
              art(31, 31, ({ solid }) => {
                const a = (n / 16) * TAU,
                  two = [a, a + (bend ? TAU / 4 : TAU / 2)],
                  any = (t0, t1, w) => (i, j) =>
                    two.some(k => {
                      const [t, u] = arm(i - 15, j - 15, k);
                      return t >= t0 && t <= t1 && u <= w;
                    });
                solid(any(-1, 13.3, 3.4), col);
                solid(any(9.6, 13.4, 5.3), BRASS);
                solid(round(15, 15, 5.6), IRON);
              })
            )
          )
        );
        const HANDWHEEL = Array.from({ length: 24 }, (_, n) =>
          art(31, 31, ({ solid }) => {
            const a = (n / 24) * TAU,
              d = (i, j) => Math.hypot(i - 15, j - 15);
            solid(
              (i, j) =>
                d(i, j) < 10 &&
                [0, 1, 2].some(k => {
                  const [, u] = arm(i - 15, j - 15, a + (k * TAU) / 6);
                  return u < 1.1;
                }),
              RED,
              "#200a07"
            );
            solid((i, j) => d(i, j) < 11.8 && d(i, j) > 8.9, RED, "#200a07");
            solid(round(15, 15, 3), STEEL);
            solid(round(15 + Math.round(Math.cos(a) * 9), 15 + Math.round(Math.sin(a) * 9), 2.4), WOOD);
          })
        );
        const jams = new Map(),
          jamArt = j => {
            if (!jams.has(j.id))
              jams.set(
                j.id,
                art(60, 100, ({ solid }) => {
                  const long = GATE.y + GATE.h - stopY(j.stop),
                    c = Math.cos(j.lean),
                    q = Math.sin(j.lean),
                    log = j.lean > 0; // a plank, or a branch with a stub
                  solid(
                    (x, y) => {
                      const X = x - 30,
                        Y = 97 - y,
                        t = X * q + Y * c,
                        u = X * c - Y * q;
                      return (
                        (Y <= long && Y >= -3 && Math.abs(u) <= (log ? 3.4 : 5)) ||
                        (log && long > 30 && Math.abs(t - long * 0.55 - u * 0.8) < 2 && u > 0 && u < 12)
                      );
                    },
                    log ? ["#2e2013", "#4c3821", "#6d5433"] : WOOD,
                    "#120b06",
                    0.14
                  );
                })
              );
            return jams.get(j.id);
          };
        const BOLT = [RUSTY.map((c, i) => ["#5a2c14", "#a5552a", "#e08a4a"][i]), ["#55534e", "#9b978c", "#d8d4c6"]].map(
          c => art(7, 7, ({ solid }) => solid(box(0, 0, 7, 7, 2), c))
        );
        // a wrench with its jaw at the middle, at any of 32 angles
        const WRENCH = Array.from({ length: 32 }, (_, n) =>
          art(57, 57, ({ solid }) => {
            const a = (n / 32) * TAU;
            solid(
              (i, j) => {
                const x = i - 28,
                  y = j - 28,
                  [t, u] = arm(x, y, a),
                  d = Math.hypot(x, y);
                return (
                  (d <= 6.4 && !(u < 2.5 && t < 2.4)) ||
                  (t > 4 && t < ARM + 4 && u <= 1.9) ||
                  Math.hypot(x - Math.cos(a) * (ARM + 3), y - Math.sin(a) * (ARM + 3)) < 2.9
                );
              },
              ["#4b4a46", "#7d7a72", "#b9b5a8"],
              "#0d0b09"
            );
          })
        );
        const PLATE = art(GATE.w, 130, ({ r, solid, bolt }) => {
          solid(box(0, 0, GATE.w, 130, 0), IRON, undefined, 0.09);
          for (let y = 126; y > 0; y -= 22) {
            solid(box(0, y - 5, GATE.w, 8, 0), STEEL, undefined, 0.08);
            for (let x = 5; x < GATE.w; x += 13) bolt(x, y - 3, RUSTY);
          }
          for (const x of [20, 41]) r(x, 0, 1, 130, IRON[0]);
          for (const [x, y, v] of [
            [7, 82, 13],
            [33, 60, 9],
            [46, 104, 12],
            [20, 38, 11],
            [58, 82, 8]
          ]) {
            r(x, y, 2, v, RUSTY[1]);
            r(x, y, 1, v - 3, RUSTY[2]);
          }
          for (let x = 1; x < GATE.w - 1; x++) if (hash(x >> 1, 4) > 0.4) r(x, 126, 1, 3, "#33403a"); // slime along its foot
        });
        const IN = both(col =>
          art(PW, PH, ({ solid }) => {
            solid(box(24, 95, 42, 9, 1), col);
            solid(box(58, 93, 5, 13, 1), BRASS);
          })
        );
        const OUT = both(col =>
          art(PW, PH, ({ solid, r }) => {
            solid(box(192, 43, 18, 9, 1), col);
            solid(box(204, 13, 9, 50, 1), col);
            solid(box(204, 13, 52, 9, 1), col);
            solid(box(191, 41, 5, 13, 1), BRASS);
            for (const [x, y] of [
              [208, 47],
              [208, 17]
            ])
              solid(round(x, y, 6), BRASS);
            r(207, 46, 2, 2, BRASS[2]);
            r(207, 16, 2, 2, BRASS[2]);
          })
        );
        const ROOM = art(PW, PH, ({ r, solid, flat, cast, words, bolt, crack }) => {
          wall(r);
          for (const [x, , s] of NEEDS) {
            const w = s.length * 6 + 5,
              p = box(x - (w >> 1), 15, w, 11, 1);
            r(x - 1, 0, 3, 5, "#17100b");
            r(x - 1, 0, 1, 5, STEEL[2]);
            cast(box(x - 7, 1, 15, 14, 2), 2, 2);
            solid(box(x - 7, 1, 15, 14, 2), IRON, undefined, 0.07);
            solid(round(x, 8, 4.4), BRASS);
            cast(p, 2, 2);
            solid(p, ["#8a6a2c", "#b08d42", "#c9a859"], "#2a1e0a", 0.06);
            words(s, x - (w >> 1) + 3, 17, "#2a1c0c");
          }
          // the lamp's lead, and the water main up the left with its flanges
          r(LAMPAT[0] - 1, 0, 3, 8, "#17100b");
          r(LAMPAT[0] - 1, 0, 1, 8, STEEL[2]);
          const main = box(7, -3, 18, 150, 0);
          cast(main, 3, 0);
          solid(main, RUSTY, undefined, 0.12);
          for (const y of [18, 62, 122]) {
            solid(box(4, y, 24, 7, 1), STEEL, undefined, 0.08);
            for (const x of [6, 14, 22]) bolt(x, y + 2, RUSTY);
          }
          solid(box(20, 92, 8, 15, 1), STEEL);
          // the board the pipes are bolted to
          const back = box(56, 28, 142, 90, 1);
          cast(back, 3, 3);
          solid(back, STEEL, undefined, 0.08);
          solid(box(60, 32, 134, 82, 0), SLATE, "#0b0c0d", 0.04);
          for (const x of [57, 194]) for (const y of [29, 114]) bolt(x, y);
          for (let k = 0; k < NX * NY; k++) {
            const m = mid(k);
            r(m.x - 2, m.y - 2, 5, 5, "#0d0f10");
            r(m.x - 2, m.y + 3, 5, 1, SLATE[2]);
          }
          for (const [x, y, n] of [
            [70, 58, 12],
            [150, 84, 14],
            [176, 36, 9]
          ])
            crack(x, y, n, 0.6, 0.6, "#101215");
          // the gate's opening: cut stone round it, iron runners down each side
          cast(box(222, 32, 88, 111, 0), 3, 2);
          for (const x of [222, 298])
            for (let y = 44, k = 0; y < 143; k++) {
              const h = [19, 23, 17, 21, 19][k];
              solid(
                box(x, y, 12, h, 1),
                [
                  ["#4d4334", "#6b5e49", "#8a7a5f"],
                  ["#463d2f", "#625643", "#7f7058"]
                ][k & 1],
                "#17100b",
                0.07
              );
              y += h;
            }
          for (let x = 218, k = 0; x < 314; k++) {
            solid(
              box(x, 31, 24, 14, 1),
              [
                ["#4d4334", "#6b5e49", "#8a7a5f"],
                ["#544938", "#74664f", "#948467"]
              ][k & 1],
              "#17100b",
              0.07
            );
            x += 24;
          }
          r(GATE.x, GATE.y, GATE.w, GATE.h, "#070a0a");
          // what works it: a cylinder over the arch
          cast(box(254, 3, 24, 28, 2), 3, 2);
          solid(box(254, 5, 24, 25, 1), BRASS, undefined, 0.05);
          solid(box(251, 2, 30, 6, 1), STEEL);
          solid(box(251, 25, 30, 6, 1), STEEL);
          for (const x of [253, 276]) {
            bolt(x, 3, STEEL);
            bolt(x, 26, STEEL);
          }
          // the wheel's bearing, let into the stone
          {
            const { x, y } = CRANK;
            cast(round(x, y, 11), 2, 3);
            solid(box(x - 4, y - 14, 9, 28, 1), STEEL, undefined, 0.08);
            solid(box(x + 2, y - 3, 13, 7, 0), IRON);
            bolt(x, y - 12, RUSTY);
            bolt(x, y + 11, RUSTY);
          }
          // the pegs the wrench hangs on
          {
            const b = box(PEG.x - 12, PEG.y - 8, 46, 17, 1);
            cast(b, 2, 2);
            solid(b, WOOD, undefined, 0.1);
            bolt(PEG.x - 10, PEG.y - 6, STEEL);
            bolt(PEG.x + 30, PEG.y + 5, STEEL);
            r(PEG.x - 5, PEG.y - 1, 26, 3, "#2c1a0e");
            for (const x of [PEG.x + 9, PEG.x + 18]) solid(box(x, PEG.y + 3, 3, 3, 0), IRON);
          }
          // the gauge
          const { x, y } = DIAL;
          cast(round(x, y, 12), 2, 3);
          solid(round(x, y, 12), BRASS);
          flat(round(x, y, 9.2), "#17100b");
          flat(round(x, y, 8.3), "#e6dbb8");
          for (let k = 0; k <= 60; k++) {
            const a = 0.8 * Math.PI + (1.4 * Math.PI * k) / 60;
            if (k > 35) r(Math.round(x + Math.cos(a) * 7), Math.round(y + Math.sin(a) * 7), 1, 1, "#3d7a4a");
            else if (k % 10 === 0) r(Math.round(x + Math.cos(a) * 7), Math.round(y + Math.sin(a) * 7), 1, 1, "#2a1c12");
          }
        });
        let M = null;
        /* The water, in four flat tones and white, a dozen pictures a second. It comes out of the gate and nowhere else: down
           through the opening, then away from its foot over the floor every way at once (Ric, 2026-12-25: "the water should
           flow like water and it should be coming from where the gate is"). Ripples drawn out along the way it runs. */
        const vn = (a, b) => {
          const i = Math.floor(a),
            j = Math.floor(b),
            u = (a - i) * (a - i) * (3 - 2 * (a - i)),
            v = (b - j) * (b - j) * (3 - 2 * (b - j)),
            p = hash(i, j) + (hash(i + 1, j) - hash(i, j)) * u;
          return p + (hash(i, j + 1) + (hash(i + 1, j + 1) - hash(i, j + 1)) * u - p) * v;
        };
        const tone = q => WATER[q < 0.36 ? 1 : q < 0.56 ? 2 : q < 0.7 ? 3 : 4];
        function flood(r, t) {
          const top = Math.round(GATE.y + GATE.up + M.gate * (GATE.h - GATE.up)),
            foot = GATE.y + GATE.h,
            tall = foot - top,
            pool = PH - Math.round(M.level * 31),
            mid = GATE.x + GATE.w / 2;
          for (let x = GATE.x; x < GATE.x + GATE.w; x++)
            for (let y = top; y < foot; y++) {
              // through the gate, down and at you, faster as it falls
              const f = (y - top) / Math.max(12, tall),
                d = y - t * 105 - f * f * 10;
              let q = 0.62 * vn(x * 0.42, d / 13) + 0.38 * vn(x * 0.95 + 40, d / 7);
              if (f < 0.12) q = Math.min(q, 0.5);
              else if (f > 0.82) q += (f - 0.82) * 2.2 * vn(x * 0.7, y * 0.7 - t * 30); // breaking at the foot
              r(x, y, 1, 1, tone(q));
            }
          for (let y = foot; y < PH; y++) {
            if (y < pool && tall <= 0) continue;
            const w = y < pool ? GATE.w / 2 + (y - foot) * 2 : PW;
            for (let x = Math.max(0, Math.round((mid - w) / 2) * 2); x < Math.min(PW, mid + w); x += 2) {
              // away from its foot: how far, and which way, on a floor seen low
              const side = Math.max(0, Math.abs(x - mid) - GATE.w * 0.4) * Math.sign(x - mid),
                z = (y - foot + 3) * 2.1,
                far = Math.hypot(side, z),
                way = Math.atan2(side, z) + (vn(far * 0.03 - t * 0.7, 3) - 0.5) * 0.22 + (side ? 0 : (x - mid) * 0.02),
                k = far - t * (tall > 0 ? 78 : 14),
                boil = tall > 0 ? clamp(1 - far / 46) : 0;
              const q =
                0.6 * vn(way * 13 + 60, k / 24) +
                0.4 * vn(way * 29 + 90, k / 12) +
                boil * 0.42 * (vn(x * 0.45, y * 0.8 - t * 16) - 0.15);
              r(x, y, 2, 1, y === pool && q < 0.56 ? WATER[3] : tone(q));
            }
          }
        }

        let drops = [],
          due = 0;
        /* ---- the washerwoman (rules/works.js, `her`) ---- her face comes in at an
           edge, cap first, her eyes on your hand; her arm comes round the wall to turn a pipe. */
        /* Her hand and arm are drawn as everything else on this screen is, in three shades and an outline, never cut from the
           video (Ric, 2026-12-25: "the hand should match the style of the screen not the style of the picture"); only her
           colours are the picture's. No bigger than a hand, and it comes from behind the wall (Ric: "her hand is to big and
           should reach from behind the wall"): round the edge of the screen, as her face does, or round the side of the
           floodgate's doorway, whichever is nearer the pipe. */
        const SKIN = ["#46574b", "#8b9e85", "#c9d1ae"],
          NAIL = ["#7d7257", "#c4b78f", "#ece2bd"],
          reaches = new Map(),
          // her arm all the way out to place `k`, `n` of five turns of the wrist; drawn once
          reaching = (k, n) => {
            const key = k * 5 + n;
            if (reaches.has(key)) return reaches.get(key);
            const m = mid(k),
              left = m.x < GATE.x / 2,
              from = left ? [-14, m.y + 16] : [GATE.x + 14, Math.max(m.y + 8, 108)],
              dir = Math.atan2(m.y - from[1], m.x - from[0]),
              a = dir + Math.PI / 2 + (n - 2) * 0.24,
              S = 0.56,
              co = Math.cos(a) * S,
              si = Math.sin(a) * S,
              at = ([x, y]) => [m.x + x * co - y * si, m.y + x * si + y * co];
            const pic = art(PW, PH, ({ r, solid, flat }) => {
              // a bone from p to q, `w0` thick at one end and `w1` at the other
              const limb = (p, q, w0, w1) => {
                  const f = (i, j) => {
                    const dx = q[0] - p[0],
                      dy = q[1] - p[1],
                      t = clamp(((i - p[0]) * dx + (j - p[1]) * dy) / (dx * dx + dy * dy));
                    return Math.hypot(i - p[0] - dx * t, j - p[1] - dy * t) <= w0 + (w1 - w0) * t;
                  };
                  const w = Math.max(w0, w1) + 1;
                  f.at = [
                    Math.floor(Math.min(p[0], q[0]) - w),
                    Math.floor(Math.min(p[1], q[1]) - w),
                    Math.ceil(Math.abs(p[0] - q[0]) + 2 * w + 1),
                    Math.ceil(Math.abs(p[1] - q[1]) + 2 * w + 1)
                  ];
                  return f;
                },
                either = (...all) => {
                  const f = (i, j) => all.some(q => q(i, j)),
                    x = Math.min(...all.map(q => q.at[0])),
                    y = Math.min(...all.map(q => q.at[1]));
                  f.at = [
                    x,
                    y,
                    Math.max(...all.map(q => q.at[0] + q.at[2])) - x,
                    Math.max(...all.map(q => q.at[1] + q.at[3])) - y
                  ];
                  return f;
                },
                wrist = at([0, 36]),
                elbow = [(wrist[0] + from[0]) / 2, (wrist[1] + from[1]) / 2 + 5];
              // the thumb goes behind the back of the hand
              solid(either(limb(at([6, 24]), at([15, 15]), 2, 1.8), limb(at([15, 15]), at([14, 3]), 1.8, 1.5)), SKIN);
              // the back of her hand and the whole wet arm, one skin, a bone in it
              solid(
                either(
                  limb(at([0, 34]), at([0, 20]), 2.8, 4.8),
                  limb(at([-5, 17]), at([5, 17]), 3, 3),
                  limb(wrist, elbow, 2.8, 3.8),
                  limb(elbow, from, 3.8, 4.4)
                ),
                SKIN
              );
              for (const [p, q] of [
                [wrist, elbow],
                [elbow, from]
              ])
                for (let k = 3; k < 50; k++)
                  if (k % 13 > 3)
                    r(
                      Math.round(p[0] + ((q[0] - p[0]) * k) / 50),
                      Math.round(p[1] + ((q[1] - p[1]) * k) / 50 + 1),
                      1,
                      1,
                      SKIN[0]
                    );
              // four long fingers bent over the pipe, a nail on each
              for (const [k, b, e] of [
                [
                  [-10, 14],
                  [-17, 2],
                  [-12, -10]
                ],
                [
                  [9, 13],
                  [14, 0],
                  [10, -12]
                ],
                [
                  [-3.8, 11.5],
                  [-7, -5],
                  [-4, -18]
                ],
                [
                  [3, 11.5],
                  [5, -5],
                  [4, -19]
                ]
              ]) {
                const p = at(k),
                  q = at(b),
                  z = at(e),
                  tip = at([e[0] * 0.8, e[1] - 6]);
                solid(either(limb(p, q, 1.8, 1.6), limb(q, z, 1.6, 1.4)), SKIN);
                r(Math.round(q[0]), Math.round(q[1]), 1, 1, SKIN[0]);
                flat(limb(z, tip, 0.8, 0.5), NAIL[2]);
                const c = at([k[0] * 0.45, 26]);
                for (let u = 0.3; u < 1; u += 0.25)
                  r(Math.round(p[0] + (c[0] - p[0]) * u), Math.round(p[1] + (c[1] - p[1]) * u), 1, 1, SKIN[0]);
              }
            });
            const got = { pic, left, dir, long: Math.hypot(m.x - from[0], m.y - from[1]) + 14, wrist: at([0, 36]) };
            reaches.set(key, got);
            return got;
          };
        /* Her face, drawn the same way (Ric, 2026-12-25: "Redraw her face"): the cap, the wet hair, the sunk eyes and the rotten
           grin of her close-up, leaning in as if round a corner. Everything is set out upright from the bridge of her nose
           and leant over by `lean`. Her pupils are not in it: `peek` puts them in, after your hand. */
        const LEAN = 0.34,
          HEAD = [70, 76],
          HAIR = ["#0c1114", "#182024", "#2c383b"],
          LINEN = ["#6b6856", "#aaa48a", "#dcd6ba"],
          PIT = "#121917",
          lean = (x, y) => [
            HEAD[0] + x * Math.cos(LEAN) - y * Math.sin(LEAN),
            HEAD[1] + x * Math.sin(LEAN) + y * Math.cos(LEAN)
          ],
          EYES = [lean(-15, -4), lean(16, -4)],
          FACE = art(150, 156, ({ r, solid, flat }) => {
            // a shape given upright, leant over
            const up = f => {
              const q = (i, j) => {
                const x = i - HEAD[0],
                  y = j - HEAD[1];
                return f(x * Math.cos(LEAN) + y * Math.sin(LEAN), y * Math.cos(LEAN) - x * Math.sin(LEAN));
              };
              q.at = [0, 0, 150, 156];
              return q;
            };
            const oval = (x, y, a, b) => up((u, v) => ((u - x) / a) ** 2 + ((v - y) / b) ** 2 < 1),
              // a line through points, `w` thick in the middle and nothing at its ends
              line = (pts, w, col) => {
                const n = 60;
                for (let k = 0; k <= n; k++) {
                  const t = (k / n) * (pts.length - 1),
                    q = Math.min(pts.length - 2, Math.floor(t)),
                    f = t - q,
                    e = f * f * (3 - 2 * f),
                    [x, y] = lean(
                      pts[q][0] + (pts[q + 1][0] - pts[q][0]) * f,
                      pts[q][1] + (pts[q + 1][1] - pts[q][1]) * (pts.length > 2 ? f : e)
                    ),
                    z = Math.max(1, Math.round(w * Math.sin((Math.PI * k) / n)));
                  r(Math.round(x), Math.round(y), z, z, col);
                }
              };
            // her hair behind, hanging in wet ends
            solid(
              up((u, v) => {
                const end = 52 + 9 * Math.sin(u * 0.9) + 6 * Math.sin(u * 0.37 + 2);
                return v > -46 && v < end && Math.abs(u) < 45 - Math.max(0, v) * 0.1 + 2 * Math.sin(v * 0.2);
              }),
              HAIR
            );
            for (let k = 0; k < 12; k++) {
              const u = (k < 6 ? -44 : 32) + (k % 6) * 2.4;
              line(
                [
                  [u, -16],
                  [u + Math.sin(k * 2) * 3, 16],
                  [u + Math.sin(k) * 4, 48]
                ],
                1,
                HAIR[k & 1 ? 2 : 0]
              );
            }
            // the face: broad at the cheekbones, sunk under them, long in the jaw
            const wide = v =>
              v < 6
                ? 33 * Math.sqrt(Math.max(0, 1 - ((v - 6) / 52) ** 2))
                : v < 34
                  ? 33 - (v - 6) * 0.42
                  : 21.2 * Math.sqrt(Math.max(0, 1 - ((v - 34) / 31) ** 2));
            solid(
              up((u, v) => v > -46 && v < 65 && Math.abs(u) < wide(v)),
              SKIN
            );
            // the hollows, then the bone that stands over them
            for (const e of [-1, 1]) {
              flat(
                up((u, v) => ((e * u - 25 + (v - 28) * 0.22) / 5) ** 2 + ((v - 28) / 15) ** 2 < 1),
                SKIN[0]
              );
              solid(oval(e * 23, 13, 8, 5), SKIN, SKIN[1]);
              flat(oval(e * 15.5, -4, 12.5, 11), SKIN[0]);
              flat(oval(e * 15.5, -4, 10.5, 9), PIT);
              solid(oval(e * 15.5, -3, 6.6, 5.4), ["#7d7257", "#c9bf9c", "#e9e2c4"], "#2e1c1a");
              // a heavy lid, half down
              flat(
                up((u, v) => ((u - e * 15.5) / 8) ** 2 + ((v + 3.4) / 7) ** 2 < 1 && v < -6.8 + (e * u - 15.5) * -0.16),
                SKIN[0]
              );
              line(
                [
                  [e * 8, -5],
                  [e * 15, -6.8],
                  [e * 23, -7.6]
                ],
                1,
                PIT
              );
              line(
                [
                  [e * 5, 5],
                  [e * 14, 10],
                  [e * 25, 5]
                ],
                2,
                SKIN[0]
              );
              line(
                [
                  [e * 7, 9],
                  [e * 15, 14],
                  [e * 24, 10]
                ],
                1,
                SKIN[0]
              );
              // brows drawn down to the nose
              solid(
                up((u, v) => Math.abs(v + 15.5 - (e * u - 15) * -0.42) < 3 - Math.abs(e * u - 15) * 0.13 && e * u > 2),
                SKIN,
                SKIN[0]
              );
              // from the nose round the mouth
              line(
                [
                  [e * 8, 21],
                  [e * 17, 29],
                  [e * 20, 42],
                  [e * 15, 52]
                ],
                2,
                SKIN[0]
              );
              line(
                [
                  [e * 25, 20],
                  [e * 23, 33],
                  [e * 19, 45]
                ],
                1,
                SKIN[0]
              );
            }
            for (const [y, w] of [
              [-24, 17],
              [-29, 20],
              [-34, 15]
            ])
              line(
                [
                  [-w, y + 3],
                  [-w / 3, y],
                  [0, y + 1.5],
                  [w / 3, y],
                  [w, y + 3]
                ],
                1,
                SKIN[0]
              );
            line(
              [
                [-2, -18],
                [-1, -10]
              ],
              1,
              SKIN[0]
            );
            line(
              [
                [3, -18],
                [2, -10]
              ],
              1,
              SKIN[0]
            );
            // a long nose, its end hanging
            solid(
              up(
                (u, v) =>
                  (v > -9 && v < 17 && Math.abs(u) < 2.6 + (v + 9) * 0.1) || (u / 7) ** 2 + ((v - 17) / 5.4) ** 2 < 1
              ),
              SKIN,
              SKIN[0]
            );
            for (const e of [-1, 1]) flat(oval(e * 3.8, 20.4, 1.9, 1.2), PIT);
            // the grin: too wide, open a little, her teeth long, brown and not all there
            const lip = u => 31 - (u / 17) ** 2 * 5;
            const jaws = up(
              (u, v) => Math.abs(u) < 18 && v > lip(u) - 1 && v < lip(u) + 15 * Math.sqrt(1 - (u / 18) ** 2) + 1
            );
            solid(jaws, ["#1a0f10", "#1a0f10", "#2c1716"], "#0d0908");
            const TEETH = ["#6e5a34", "#b39a5e", "#ddc98e"];
            for (const [x, w, n] of [
              [-13, 3.4, 5],
              [-8.6, 4, 7],
              [-3.8, 4.4, 8.5],
              [1.4, 4.4, 6],
              [6.2, 4, 8],
              [11.4, 3.4, 5]
            ])
              solid(
                up((u, v) => Math.abs(u - x) < w / 2 && v > lip(x) && v < lip(x) + n - Math.abs(u - x) * 0.8),
                TEETH,
                "#2a1a10"
              );
            for (const [x, n] of [
              [-9, 4],
              [-4, 5],
              [5, 4.4]
            ]) {
              const foot = lip(x) + 15 * Math.sqrt(1 - (x / 18) ** 2);
              solid(
                up((u, v) => Math.abs(u - x) < 2 && v < foot && v > foot - n),
                TEETH,
                "#2a1a10"
              );
            }
            // water running out of it, and the chin under
            for (const [x, n] of [
              [-6, 15],
              [2, 20],
              [8, 12]
            ])
              line(
                [
                  [x, 38],
                  [x + 0.5, 38 + n]
                ],
                1,
                WATER[4]
              );
            solid(oval(0, 55, 8, 5.5), SKIN, SKIN[1]);
            for (const [x, y] of [
              [-22, 18],
              [21, 22],
              [12, -26]
            ])
              flat(oval(x, y, 1.4, 1.4), "#39443a");
            // wet locks from under the cap, over her brow and down her temples
            for (const [a, b, y, w] of [
              [-24, -31, 40, 4],
              [27, 32, 46, 4],
              [-15, -21, -8, 3],
              [-7, -11, -18, 2],
              [14, 23, -4, 3],
              [7, 9, -20, 2]
            ])
              line(
                [
                  [a, -48],
                  [a + (b - a) * 0.3, -34],
                  [b, y]
                ],
                w,
                HAIR[0]
              );
            // the cap: the crown of it gathered, a band, and a frill that has torn
            const brim = u => -31 + (u / 46) ** 2 * 26;
            solid(
              up((u, v) => (u / 47) ** 2 + ((v + 28) / 37) ** 2 < 1 && v < brim(u) - 5),
              LINEN
            );
            for (let k = -4; k <= 4; k++)
              line(
                [
                  [k * 9.4, brim(k * 9.4) - 9],
                  [k * 7.6, -48 + Math.abs(k) * 2.4],
                  [k * 5.4, -60 + Math.abs(k) * 2]
                ],
                2,
                LINEN[0]
              );
            solid(
              up((u, v) => {
                const b = brim(u);
                return (
                  Math.abs(u) < 52 &&
                  v > b - 10 &&
                  v < b + 2.5 + 2.2 * Math.sin(u * 0.62) - (Math.abs(u - 19) < 3 ? 7 - Math.abs(u - 19) * 2 : 0)
                );
              }),
              LINEN
            );
            for (let k = -8; k <= 8; k++)
              line(
                [
                  [k * 5.9, brim(k * 5.9) - 7],
                  [k * 6.1, brim(k * 6) + 1]
                ],
                1,
                LINEN[0]
              );
            line(
              [-50, -34, -17, 0, 17, 34, 50].map(u => [u, brim(u) - 8]),
              2,
              LINEN[0]
            );
            // its strings, undone
            for (const e of [-1, 1])
              solid(
                up((u, v) => v > 0 && v < 36 + e * 6 && Math.abs(e * u - 46 - 2 * Math.sin(v * 0.15)) < 2.6),
                LINEN
              );
          }),
          EDGE = 46; // how much of her stays behind the edge: she looks round it with half a face
        const ease = u => u * u * (3 - 2 * u);
        // how far in she is, 0 to 1: slow in, stock still, and quick out
        const peeping = o => {
          const K = works().HER;
          return o && o.k === "peek" ? Math.min(ease(clamp(o.t / 0.9)), clamp((K.peek - o.t) / 0.3)) : 0;
        };
        function peek(r, o, hands) {
          const u = peeping(o);
          if (!(u > 0)) return;
          const right = o.side > 0,
            out = Math.round(EDGE + (1 - u) * 104),
            y = Math.round(o.y - 80 + Math.sin(clock * 0.9)),
            sx = q => (right ? PW - 1 + out - q : q - out);
          g.save();
          if (right) {
            g.translate(PW, 0);
            g.scale(-1, 1);
          }
          g.drawImage(FACE, -out, y);
          g.restore();
          // her pupils go after the nearest hand
          const h = hands.find(q => q.me) || hands[0] || { x: 160, y: 90 };
          for (const [ex, ey] of EYES) {
            const cx = sx(ex),
              cy = y + ey,
              a = Math.atan2(h.y - cy, h.x - cx),
              px = Math.round(cx + Math.cos(a) * 3),
              py = Math.round(cy + 1 + Math.sin(a) * 1.4);
            r(px - 1, py - 1, 4, 4, "#a39a78");
            r(px, py, 2, 2, "#0a0808");
          }
        }
        function reach(r, o) {
          if (!o || o.k !== "turn") return;
          const K = works().HER,
            u = Math.min(ease(clamp(o.t / 0.65)), ease(clamp((K.hand - o.t) / 0.5))),
            twist = ease(clamp((o.t - K.turn + 0.15) / 0.3)),
            shake = o.t > K.turn - 0.3 && o.t < K.turn + 0.2 ? Math.round(Math.sin(clock * 55)) : 0;
          if (u <= 0) return;
          const { pic, left, dir, long, wrist } = reaching(o.at, Math.round(4 - twist * 4)),
            x = Math.round(-Math.cos(dir) * long * (1 - u)) + shake,
            y = Math.round(-Math.sin(dir) * long * (1 - u));
          g.save();
          // behind the wall it is not seen: on the right that is all past the doorway's stones
          g.beginPath();
          g.rect(0, 0, left ? PW : GATE.x, PH);
          g.clip();
          g.drawImage(pic, x, y);
          // and the water runs off her
          for (let k = 0; k < 3; k++)
            r(
              Math.round(wrist[0]) + x + (left ? -k : k) * 9,
              Math.round(wrist[1] + y + 5 + ((clock * 70 + k * 23) % 40)),
              1,
              2,
              WATER[4]
            );
          g.restore();
        }
        const knob = () => ({ x: CRANK.x + Math.cos(M.ang) * 8, y: CRANK.y + Math.sin(M.ang) * 8 }),
          has = h => M.tool.by === h.id;
        function drawHand(h) {
          const f = h.f,
            held = M.held.find(q => q.by === h.id),
            sh = h.bump ? Math.round(Math.sin(clock * 70)) : 0;
          if (held || f.crank || f.tug >= 0) {
            // carrying one, on the wheel, or pulling
            const k = f.crank ? knob() : h,
              s2 = f.tug >= 0 ? Math.round(Math.sin(clock * 60)) : sh;
            h.hx = Math.round(k.x) + s2;
            h.hy = Math.round(k.y);
            if (held) g.drawImage(PIECE[held.p.bend ? 1 : 0][0][held.p.rot * 4], h.hx - 15, h.hy - 15);
            g.drawImage(GRABS[h.i][big][1], h.hx - 6 * big, h.hy - 6 * big);
            return;
          }
          const p = f.on >= 0 ? M.at[f.on] : null;
          if (!has(h)) {
            // bare, and shut on the end of the pipe it is spinning
            h.hx = Math.round(h.x) + sh;
            h.hy = Math.round(h.y);
            g.drawImage(GRABS[h.i][big][p ? 1 : 0], h.hx - 6 * big, h.hy - 6 * big);
            return;
          }
          const m = p ? mid(f.on) : h,
            x = Math.round(m.x) + sh,
            y = Math.round(m.y),
            a = p
              ? h.me && Math.hypot(h.x - m.x, h.y - m.y) > 4
                ? Math.atan2(h.y - m.y, h.x - m.x)
                : f.ang
              : (h.y > PH - 24 ? -1 : 1) * (h.x > PW - 24 ? 2.34 : 0.8);
          g.drawImage(WRENCH[((Math.round((a / TAU) * 32) % 32) + 32) % 32], x - 28, y - 28);
          h.hx = Math.round(x + Math.cos(a) * ARM);
          h.hy = Math.round(y + Math.sin(a) * ARM);
          g.drawImage(GRABS[h.i][big][1], h.hx - 6 * big, h.hy - 6 * big);
        }
        return {
          open() {
            drops = [];
            jams.clear();
          },
          event() {},
          step(m, dt) {
            M = m;
            const k = M.leak ? works().follow() : null;
            if (k && k.why !== "gate") {
              due += dt * 230;
              while (due > 1) {
                due--;
                const s = R() < 0.5 ? 1 : -1,
                  l = k.why === "loose"; // out of a loose joint sideways, out of an open end straight on
                const a = 25 + R(70),
                  b = (R() - 0.5) * 60,
                  x = l ? -DY[k.dir] * s * a + DX[k.dir] * b * 0.5 : DX[k.dir] * a * 1.2 + DY[k.dir] * b,
                  y = l ? DX[k.dir] * s * a + DY[k.dir] * b * 0.5 : DY[k.dir] * a * 1.2 + DX[k.dir] * b;
                drops.push({
                  x: k.x + R(4) - 2,
                  y: k.y + R(4) - 2,
                  vx: x,
                  vy: y - 12,
                  t: 0.35 + R(0.6),
                  w: R() < 0.45 ? 2 : 1,
                  c: Math.min(2, Math.floor(R(4)))
                });
              }
            }
            for (const d of drops) {
              d.t -= dt;
              d.vy += 190 * dt;
              d.x += d.vx * dt;
              d.y += d.vy * dt;
            }
            drops = drops.filter(d => d.t > 0 && d.y < 176);
          },
          draw(m, hands) {
            M = m;
            const { r, solid } = pen(g, PW, PH),
              t = Math.floor(clock * 12) / 12,
              won = works().running(2),
              shake = M.shake && now() - M.shake < 0.5;
            const j = !still && (shake || M.moving > 0.5) ? Math.round((R(2) - 1) * (shake ? 2 : 0.6)) : 0;
            if (j) r(0, 0, PW, PH, "#0b0907");
            g.setTransform(1, 0, 0, 1, 0, j);
            g.drawImage(ROOM, 0, 0);
            flood(r, t);
            for (const q of M.jams) {
              const a = jamArt(q),
                n = Math.round(97 * q.in),
                sh = q.pull > 0 ? Math.round(Math.sin(clock * 45)) : 0;
              g.drawImage(a, 0, 0, 60, n, Math.round(q.x - 30 - q.pull * 5) + sh, 46 + 97 - n, 60, n);
              for (let k = -6; k < 8; k++)
                if (hash(k + 20, Math.floor(clock * 12) + q.x) > 0.35) r(q.x + k, 140 + (k & 1), 1, 2, WATER[4]);
            }
            {
              const b = Math.round(GATE.y + GATE.up + M.gate * (GATE.h - GATE.up)),
                h = b - GATE.y;
              g.drawImage(PLATE, 0, 130 - h, GATE.w, h, GATE.x, GATE.y, GATE.w, h);
              r(GATE.x, GATE.y, 2, GATE.h, "#17100b");
              r(GATE.x + GATE.w - 2, GATE.y, 2, GATE.h, "#17100b");
              r(GATE.x, GATE.y, GATE.w, 2, "rgba(8,5,3,.6)");
            }
            g.drawImage(IN[M.lever > 0.6 && !won ? 1 : 0], 0, 0);
            g.drawImage(OUT[M.press > 0.05 ? 1 : 0], 0, 0);
            g.drawImage(HANDWHEEL[((Math.round((M.ang / TAU) * 24) % 24) + 24) % 24], CRANK.x - 15, CRANK.y - 15);
            M.at.forEach((p, k) => {
              if (!p) return;
              const m = mid(k),
                wet = M.wetLine.includes(k) ? 1 : 0,
                n = Math.round(p.rot * 4 - p.spin * 4),
                slack = p.rattle > 0 ? (Math.floor(clock * 16 + k) % 2) * (p.rattle < 2 ? 2 : 1) : p.tight < 1 ? 1 : 0; // a loose one hangs a little
              g.drawImage(PIECE[p.bend ? 1 : 0][wet][((n % 16) + 16) % 16], m.x - 15, m.y - 15 + slack);
              g.drawImage(BOLT[p.tight >= 1 ? 1 : 0], m.x - 3, m.y - 3 + slack);
            });
            {
              // the valve: across the pipe is shut, along it is open
              solid(round(VALVE.x, VALVE.y, 7), BRASS);
              const a = (-TAU / 4) * (1 - M.lever);
              const f = (i, k) => {
                const [q, u] = arm(i - VALVE.x, k - VALVE.y, a);
                return q > -4 && q < 18 && u <= 2.3;
              };
              f.at = [VALVE.x - 21, VALVE.y - 21, 42, 42];
              solid(f, RED, "#200a07");
              solid(round(VALVE.x, VALVE.y, 3), STEEL);
            }
            {
              const a =
                0.8 * Math.PI + 1.4 * Math.PI * clamp(M.press * 0.86 + (M.press > 0.1 ? (R() - 0.5) * 0.05 : 0));
              for (let q = -2; q <= 6; q++)
                r(Math.round(DIAL.x + Math.cos(a) * q), Math.round(DIAL.y + Math.sin(a) * q), 1, 1, "#17100b");
              r(DIAL.x - 1, DIAL.y - 1, 3, 3, "#17100b");
              r(DIAL.x - 1, DIAL.y - 1, 2, 2, BRASS[2]);
            }
            if (M.tool.by < 0) g.drawImage(WRENCH[0], Math.round(M.tool.x) - 28, Math.round(M.tool.y) - 28);
            const foam = (x, y, w) => {
              if (M.level > 0.1)
                for (let k = -w; k <= w; k++)
                  if (hash(k + 40, t * 12 + Math.round(x)) > 0.3)
                    r(
                      Math.round(x) + k,
                      Math.round(y) + (hash(k, t * 12) > 0.5 ? 1 : 0),
                      1,
                      1,
                      WATER[hash(k, 3) > 0.4 ? 4 : 3]
                    );
            };
            for (const o of M.gone) {
              const v = Math.min(26, GATE.y + GATE.h - stopY(o.stop));
              solid(box(Math.round(o.x - v / 2), Math.round(o.y - 3), Math.round(v), 5, 1), WOOD, "#120b06");
              foam(o.x, o.y + 1, v >> 1);
            }
            for (const l of [...M.lost].sort((a, b) => a.y - b.y)) {
              const x = Math.round(l.x),
                y = Math.round(l.y + Math.sin(l.a * 2.6) * 1.2),
                wet = !l.vy && M.level > 0.1,
                n = ((l.p.bend ? 10 : 0) + Math.round(Math.sin(l.a * 1.3) * 1.4) + 16) % 16; // half under
              g.drawImage(PIECE[l.p.bend ? 1 : 0][0][n], 0, 0, 31, wet ? 18 : 31, x - 15, y - 15, 31, wet ? 18 : 31);
              if (wet) foam(x, y + 2, 13);
            }
            for (const d of drops) r(Math.round(d.x), Math.round(d.y), d.w, d.w, WATER[2 + d.c]);
            const her = state().her,
              trick = her && her.do,
              face = peeping(trick);
            reach(r, trick);
            peek(r, trick, hands);
            g.drawImage(LAMP[1], LAMPAT[0] - 9, LAMPAT[1] - 9);
            dark(
              [
                [LAMPAT[0], LAMPAT[1] + 30, 190],
                ...(face > 0 ? [[trick.side < 0 ? 26 : PW - 26, trick.y + 4, 78]] : []),
                ...NEEDS.map(([x]) => [x, 8, 26]),
                ...hands.map(h => [h.x, h.y, h.me ? 110 : 55])
              ],
              0.3
            );
            // over the dark, because they make their own light
            for (const [x, m] of NEEDS) bulb(r, x, 8, true, works().running(m));
            for (const h of hands) if (!h.me) drawHand(h);
            const me = hands.find(h => h.me);
            if (me) {
              drawHand(me);
              ring(me.hx, me.hy);
            }
          }
        };
      })();

      /* ---- one even grid on every screen (Ric, 2026-12-24: "enforce a consistent pixel grid") ----
   A whole number of the screen's own pixels to each of the picture's, when that fills most of the room there is. When it
   doesn't, up to the next whole number and evenly back down, which leaves them all the same size. */
      const upto = document.createElement("canvas");
      let exact = true;
      function fit() {
        const dpr = window.devicePixelRatio || 1,
          room = Math.max(300, Math.min(innerWidth, ((innerHeight - (innerHeight < 480 ? 74 : 150)) * W) / H)) * dpr,
          n = Math.floor(room / PW + 1e-6);
        exact = n * PW >= room * 0.88;
        const w = exact ? n * PW : Math.floor(room),
          h = Math.round((w * H) / W),
          up = Math.ceil(w / PW);
        cv.width = w;
        cv.height = h;
        cv.style.width = w / dpr + "px";
        cv.style.height = h / dpr + "px";
        upto.width = PW * up;
        upto.height = PH * up;
        cv.style.translate = "none";
        const b = cv.getBoundingClientRect(),
          off = q => (Math.round(q * dpr) - q * dpr) / dpr; // and starting on one
        cv.style.translate = `${off(b.left)}px ${off(b.top)}px`;
        big = cv.clientWidth < 560 ? 2 : 1;
      }
      function present() {
        screen2d.imageSmoothingEnabled = !exact;
        if (exact) return screen2d.drawImage(pic, 0, 0, cv.width, cv.height);
        const u = upto.getContext("2d");
        u.imageSmoothingEnabled = false;
        u.drawImage(pic, 0, 0, upto.width, upto.height);
        screen2d.imageSmoothingQuality = "high";
        screen2d.drawImage(upto, 0, 0, cv.width, cv.height);
      }
      return {
        views: [generator, pump, floodgate],
        fit,
        paint(m, M, hands) {
          g.setTransform(1, 0, 0, 1, 0, 0);
          g.imageSmoothingEnabled = false;
          kit.views[m].draw(M, hands);
          present();
        },
        pic
      };
    }

    /* ---- your own hand ---- drawn where the pointer is at once; what it does goes to the world a few points at a time */
    const send = a => host.act("fix", [a]);
    const spot = e => {
      const b = cv.getBoundingClientRect(),
        k = open ? 1 : 2;
      return {
        x: clamp((e.clientX - b.left) / b.width, 0, 1) * PW * k,
        y: clamp((e.clientY - b.top) / b.height, 0, 1) * PH * k
      };
    };
    const round2 = v => Math.round(v * 10) / 10;
    function flush() {
      if (mine.moves.length) send(["m", ...mine.moves.splice(0, 40)]);
      mine.sent = clock;
    }
    function moved(p) {
      const f = host.world().me.fix,
        w = works().GEO.G.wheel;
      if (open === 0 && mine.down && f && (f.crank || mine.wheel !== null) && Math.hypot(p.x - w.x, p.y - w.y) > 9)
        mine.wheel =
          (mine.wheel || 0) + wrap(Math.atan2(p.y - w.y, p.x - w.x) - Math.atan2(mine.y - w.y, mine.x - w.x));
      mine.x = p.x;
      mine.y = p.y;
      mine.moves.push(round2(p.x), round2(p.y));
      if (mine.moves.length >= 40) flush();
    }
    function press(p, touch) {
      flush();
      mine.x = p.x;
      mine.y = p.y;
      mine.down = true;
      mine.touch = touch;
      send(["d", round2(p.x), round2(p.y), touch ? 1 : 0]);
    }
    function lift(p, gone) {
      if (!mine.down) return;
      flush();
      mine.down = false;
      mine.wheel = null;
      send(["u", round2(p.x), round2(p.y), gone ? 1 : 0]);
    }

    function show(m) {
      if (!cv) {
        el.innerHTML =
          '<canvas id="workscv" width="640" height="360" role="img"></canvas><button class="cr-close" type="button">Step back</button>';
        cv = el.querySelector("canvas");
        screen2d = cv.getContext("2d");
        el.querySelector("button").addEventListener("click", away);
        cv.addEventListener("pointerdown", e => {
          if (e.button > 0) return;
          e.preventDefault();
          try {
            cv.setPointerCapture(e.pointerId);
          } catch (_) {}
          press(spot(e), e.pointerType === "touch");
        });
        cv.addEventListener("pointermove", e => {
          const p = spot(e);
          mine.touch = e.pointerType === "touch";
          moved(p);
        });
        cv.addEventListener("pointerup", e => lift(spot(e), false));
        cv.addEventListener("pointercancel", e => lift(spot(e), true));
        cv.addEventListener("contextmenu", e => e.preventDefault());
        addEventListener("resize", () => {
          if (open >= 0) kit.fit();
        });
      }
      if (!kit) kit = build();
      open = m;
      near.clear();
      mine.down = false;
      mine.moves.length = 0;
      mine.wheel = null;
      const f = host.world().me.fix;
      mine.x = f.x;
      mine.y = f.y;
      cv.setAttribute("aria-label", NAMES[m]);
      el.hidden = false;
      document.body.classList.add("working");
      kit.fit();
      kit.views[m].open();
    }
    function hide() {
      if (mine.down && host.world().me.fix) lift(mine, true);
      mine.down = false;
      open = -1;
      el.hidden = true;
      document.body.classList.remove("working");
    }
    function away() {
      if (open >= 0) send(["q"]);
    }
    function pad(dx, dy, dt, press1) {
      // a controller: the stick is the hand, A closes it
      if (open < 0) return;
      const k = open ? 1 : 2,
        n = Math.hypot(dx, dy);
      if (n > 0)
        moved({
          x: clamp(mine.x + dx * n * 190 * k * dt, 0, PW * k),
          y: clamp(mine.y + dy * n * 190 * k * dt, 0, PH * k)
        });
      if (press1 !== mine.down) press1 ? press({ x: mine.x, y: mine.y }, false) : lift({ x: mine.x, y: mine.y }, false);
    }
    /* Every frame: opened and shut by where you stand, then drawn. `on`: the page is in play and nothing covers this. */
    function tick(dt, on) {
      const w = host.world(),
        me = w.me,
        m = on && me.fix && !me.dead && w.works ? me.fix.m : -1;
      if (m !== open) {
        if (m < 0) hide();
        else show(m);
      }
      if (open < 0) return false;
      clock += dt;
      const M = state().m[open];
      if (mine.moves.length && clock - mine.sent > 0.04) flush();
      const all = w.players.filter(p => p && !p.gone).map(p => p.id),
        hands = works()
          .at(open)
          .map(p => {
            const h = {
              id: p.id,
              i: all.indexOf(p.id) % 5,
              me: p === me,
              f: p.fix,
              bump: p.fix.bump && w.time - p.fix.bump < 0.25,
              down: false,
              x: p.fix.x,
              y: p.fix.y
            };
            if (h.me) {
              h.x = mine.x;
              h.y = mine.y;
              h.down = mine.down;
            } else {
              const q = near.get(p.id) || { x: h.x, y: h.y },
                k = 1 - Math.exp(-22 * dt);
              q.x += (h.x - q.x) * k;
              q.y += (h.y - q.y) * k;
              near.set(p.id, q);
              h.x = q.x;
              h.y = q.y;
            }
            return h;
          });
      kit.views[open].step(M, dt, hands);
      kit.paint(open, M, hands);
      return true;
    }
    function event(e) {
      if (open < 0 || e.m !== open) return;
      kit.views[open].event(state().m[open], e.s);
    }
    return {
      tick,
      event,
      away,
      pad,
      get showing() {
        return open >= 0;
      },
      get pic() {
        return kit && kit.pic;
      }
    };
  }
  root.CatacombsWorksScreen = Screen;

  /* ---- the same machines from straight above, against their walls ---- as the walking view shows everything
   (draw/view2d.js puts them down with the rest of what lies there, and its light falls on them). Worked out a pixel at a time
   at the angle each stands at, never a picture turned. `u` runs along the wall, `v` out from it, in metres. */
  const IRON = [
      [34, 34, 36],
      [62, 62, 64],
      [98, 98, 98]
    ],
    STEEL = [
      [70, 72, 74],
      [112, 114, 114],
      [164, 164, 158]
    ],
    GREEN = [
      [30, 50, 40],
      [50, 80, 62],
      [82, 118, 92]
    ],
    RUST = [
      [70, 36, 22],
      [110, 60, 38],
      [152, 92, 58]
    ],
    BRASS = [
      [96, 66, 26],
      [150, 110, 46],
      [212, 172, 88]
    ],
    RED = [
      [82, 20, 16],
      [130, 34, 26],
      [178, 62, 44]
    ],
    WOOD = [
      [52, 34, 20],
      [84, 56, 34],
      [120, 84, 52]
    ],
    STONE = [
      [66, 60, 50],
      [104, 96, 80],
      [142, 132, 110]
    ],
    DARK = [
      [8, 8, 8],
      [12, 12, 12],
      [18, 17, 16]
    ];
  const slab = (u0, u1, v0, v1, ramp, line) => [(u, v) => u > u0 && u < u1 && v > v0 && v < v1, ramp, line];
  const disc = (u0, v0, r, ramp, line) => [(u, v) => Math.hypot(u - u0, v - v0) < r, ramp, line];
  const teeth = (u0, u1, v, h, ramp, turn) => [
    (u, w) => u > u0 && u < u1 && Math.abs(w - v) < h * ((((u * 11 + turn) % 1) + 1) % 1 < 0.5 ? 1 : 0.72),
    ramp,
    true
  ]; // a gear, edge on
  const ABOVE = [
    k => [
      slab(-0.2, 0.92, 0.06, 0.6, IRON, true),
      slab(-0.93, -0.32, 0, 0.17, WOOD, true),
      slab(-0.88, -0.37, 0.12, 0.2, STEEL),
      slab(-0.42, -0.39, 0.12, 0.23, BRASS), // the bed; the fuse box on the wall
      slab(-0.36, -0.12, 0.24, 0.28, DARK),
      slab(-0.14, 0.46, 0.1, 0.56, GREEN, true),
      slab(-0.1, 0.42, 0.14, 0.18, STEEL), // the cable, the engine
      slab(-0.02, 0.06, 0, 0.3, RUST, true),
      disc(0.16, 0.34, 0.17, RUST, true),
      disc(0.16, 0.34, 0.12, IRON),
      disc(0.16, 0.34, 0.07, RUST),
      disc(0.16, 0.34, 0.03, STEEL), // the pipe to the wall, the cylinder
      slab(0.42, 0.84, 0.31, 0.36, STEEL, true),
      teeth(0.56, 0.66, 0.335, 0.27, RED, k),
      slab(0.58, 0.64, 0.1, 0.57, RED),
      disc(0.8, 0.335, 0.05, BRASS, true)
    ], // the shaft and the wheel, edge on
    k => [
      slab(-0.5, 0.92, 0.1, 0.58, STONE, true),
      slab(-0.03, 0, 0.1, 0.58, DARK),
      slab(0.42, 0.45, 0.1, 0.58, DARK),
      disc(-0.72, 0.34, 0.24, STONE, true),
      disc(-0.72, 0.34, 0.19, DARK),
      disc(-0.72, 0.34, 0.13, GREEN, true),
      disc(-0.72, 0.34, 0.07, BRASS),
      disc(-0.72, 0.34, 0.03, STEEL), // the pipe down its hole
      slab(-0.62, 0.62, 0.32, 0.36, STEEL, true),
      teeth(-0.5, -0.42, 0.34, 0.13, STEEL, k),
      teeth(-0.36, -0.29, 0.3, 0.09, BRASS, -k),
      teeth(-0.22, -0.13, 0.34, 0.17, STEEL, k),
      teeth(0.0, 0.1, 0.34, 0.23, STEEL, -k),
      teeth(0.2, 0.27, 0.3, 0.1, BRASS, k),
      teeth(0.36, 0.45, 0.34, 0.16, STEEL, -k),
      slab(-0.3, 0.34, 0.07, 0.1, RED, true),
      slab(0.54, 0.86, 0.16, 0.54, GREEN, true),
      slab(0.6, 0.63, 0.2, 0.5, IRON),
      slab(0.68, 0.71, 0.2, 0.5, IRON),
      slab(0.76, 0.79, 0.2, 0.5, IRON),
      disc(0.84, 0.22, 0.03, RED),
      slab(0.88, 0.94, 0, 0.3, RUST, true)
    ],
    k => [
      slab(0.12, 0.3, 0, 0.46, STONE, true),
      slab(0.78, 0.95, 0, 0.46, STONE, true),
      slab(0.3, 0.78, 0.1, 0.2, IRON, true),
      slab(0.32, 0.76, 0.12, 0.14, STEEL),
      disc(0.4, 0.16, 0.02, STEEL),
      disc(0.54, 0.16, 0.02, STEEL),
      disc(0.68, 0.16, 0.02, STEEL), // the gate between its piers
      slab(-0.94, -0.1, 0, 0.12, IRON, true),
      slab(-0.95, 0.2, 0.1, 0.17, RUST, true),
      slab(-0.72, -0.67, 0.08, 0.2, BRASS, true),
      slab(-0.44, -0.39, 0.08, 0.2, BRASS, true),
      slab(-0.18, -0.13, 0.08, 0.2, BRASS, true),
      disc(-0.9, 0.15, 0.08, RUST, true), // the board, and the main along it
      teeth(-0.02, 0.06, 0.24, 0.12, RED, k),
      slab(0, 0.04, 0.1, 0.24, STEEL)
    ]
  ];
  const above = new Map();
  function fromAbove(m, a, mm, spin = 0) {
    // the wheel's or the gears' teeth in one of four places
    const key = [m, a, mm, spin].join();
    if (above.has(key)) return above.get(key);
    const n = Math.ceil(2.4 / mm / 2) * 2,
      c = document.createElement("canvas");
    c.width = c.height = n;
    const g = c.getContext("2d"),
      co = Math.cos(a),
      si = Math.sin(a);
    const local = (i, j) => {
      const x = (i + 0.5 - n / 2) * mm,
        y = (j + 0.5 - n / 2) * mm;
      return [-x * si + y * co, x * co + y * si];
    };
    for (const [inside, ramp, line] of ABOVE[m](spin / 4)) {
      const at = (i, j) => inside(...local(i, j));
      for (let j = 1; j < n - 1; j++)
        for (let i = 1; i < n - 1; i++) {
          if (!at(i, j)) {
            if (line && (at(i - 1, j) || at(i + 1, j) || at(i, j - 1) || at(i, j + 1))) {
              g.fillStyle = "#14100c";
              g.fillRect(i, j, 1, 1);
            }
            continue;
          }
          const h = (Math.imul(i * 374761393 + j * 668265263 + m * 97, 1274126177) >>> 0) / 4294967296,
            lit = !at(i - 1, j) || !at(i, j - 1),
            low = !at(i + 1, j) || !at(i, j + 1);
          g.fillStyle = `rgb(${ramp[lit ? 2 : low || h < 0.1 ? 0 : h > 0.93 ? 2 : 1]})`;
          g.fillRect(i, j, 1, 1);
        }
    }
    above.set(key, c);
    return c;
  }
  /* The three of them on the floor, lit with it. `put(canvas, x, y)` is the view's. */
  function lay(world, p, reach, t, mm, put) {
    const w = world.works;
    if (!w || !w.live()) return;
    for (const q of w.PLACES)
      if (q.level === p.level && Math.hypot(q.x - p.x, q.y - p.y) < reach + 1.5)
        put(fromAbove(q.m, q.a, mm, q.m < 2 && w.running(q.m) ? Math.floor(t * 12) % 4 : 0), q.x, q.y);
  }
  /* The lamps on them, seen from above and lit from inside, so they show with no flashlight (Ric, 2026-12-25). The light
     they throw is the floor shader's (`lantern`, colours 6 and 7 in view2d.js). */
  const bulbs = [false, true].map(on => {
    if (!root.document) return null;
    const c = root.document.createElement("canvas"),
      g = (c.width = c.height = 6) && c.getContext("2d"),
      [low, mid, top] = on ? ["#1f7a34", "#46d264", "#d6ffc4"] : ["#8e1d12", "#e8432a", "#ffc0a0"];
    for (const [col, x, y, w, h] of [
      ["#14100c", 1, 0, 4, 6],
      ["#14100c", 0, 1, 6, 4],
      [low, 1, 1, 4, 4],
      [mid, 1, 1, 3, 3],
      [top, 2, 2, 1, 1]
    ]) {
      g.fillStyle = col;
      g.fillRect(x, y, w, h);
    }
    return c;
  });
  const lamps = (world, p, reach) =>
    ((world.works && world.works.lamps(p.level)) || [])
      .filter(o => Math.hypot(o.x - p.x, o.y - p.y) < reach + 2.5)
      // the light a little off the wall, or the wall would hide half of it
      .map(o => ({ ...o, art: bulbs[o.on ? 1 : 0], lx: o.x + Math.cos(o.a) * 0.22, ly: o.y + Math.sin(o.a) * 0.22 }));
  /* The current on floor 2 for the floor's shader, a metre to a pixel: red and green the way it runs, blue how hard. Rock is
     filled from the floor beside it and the whole softened once, so it turns with a tunnel instead of a metre at a time.
     Made again only when the water has changed. */
  let flowed = null,
    flowKey = "";
  function flow(world, level) {
    const w = world.works;
    if (level !== 1 || !w || !w.live() || !(w.left() > 0)) return null;
    const key = Math.ceil(w.left() * 60) + ":" + w.running(1);
    if (key === flowKey) return flowed;
    flowKey = key;
    const F = root.CatacombsWorks.FLOOD,
      W = F.w,
      H = F.rows.length / W,
      N = W * H;
    let v = Array.from({ length: N }, (_, k) => {
      const c = w.current(1, F.x + (k % W) + 0.5, F.y + Math.floor(k / W) + 0.5);
      return c ? [-c.x * c.s, -c.y * c.s, c.s, 1] : [0, 0, 0, 0];
    });
    const open = v.map(q => q[3]);
    for (let n = 0; n < 3; n++)
      v = v.map((q, k) => {
        if (n < 2 && q[3]) return q; // twice out into the rock, then softened
        const o = [0, 0, 0, 0],
          i = k % W,
          j = Math.floor(k / W);
        for (let b = Math.max(0, j - 1); b <= Math.min(H - 1, j + 1); b++)
          for (let a = Math.max(0, i - 1); a <= Math.min(W - 1, i + 1); a++) {
            const u = v[b * W + a],
              z = u[3] * (a === i && b === j ? 3 : 1) * (open[b * W + a] ? 2 : 1);
            for (let c = 0; c < 3; c++) o[c] += u[c] * z;
            o[3] += z;
          }
        return o[3] ? [o[0] / o[3], o[1] / o[3], o[2] / o[3], 1] : q;
      });
    const px = new Uint8Array(N * 4);
    v.forEach(([x, y, s], k) => {
      const l = Math.hypot(x, y) || 1;
      px.set([127.5 + (127.5 * x) / l, 127.5 + (127.5 * y) / l, 255 * s, 255], k * 4);
    });
    // where it comes out, between the gate's two piers, and the way that faces
    const G = w.PLACES[2],
      c = Math.cos(G.a),
      n = Math.sin(G.a);
    const mouth = [G.x + c * 0.2 - n * G.mouth, G.y + n * 0.2 + c * G.mouth, c, n];
    return (flowed = { px, key, x: F.x, y: F.y, w: W, h: H, mouth });
  }
  root.CatacombsWorksProps = { lay, lamps, flow };
})(typeof self !== "undefined" ? self : this);
