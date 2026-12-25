/* Old paper (2026-12-05, Ric: "The papers. All of them … I want to age them up make them look more like real paper",
   then "It would be cool if it aged the longer your in the catacombs. Fully dirty at 3hrs").

   Every paper is a picture drawn for its own size when it is shown, never a file: the paper as it came to you (each
   kind its own story: Garnier's letter folded for the envelope, Jacques's note damp since 1786, the Borrowed's note torn
   from a notebook), and over it the catacombs' own dirt, which comes on with the time you have been down (`dirtOf`):
   thumbprints where it is held, smears, limestone dust, a damp tide line, mud, nicks in the edge, and the paper
   browning further. At HOURS down it is as dirty as it gets.

   Where every mark is depends only on the paper and the game (`plan`), never on the time: dirt only shows more of
   what was always going to be there, so a stain never jumps as the paper gets dirtier. Each mark carries a threshold,
   and it shows once the dirt passes it. The page draws again only when the dirt has moved a STEP (five minutes).

   This reads the world and never writes it, and spends none of its dice: the randomness is its own (mulberry32 from
   the seed). Canvas 2D only, and no `filter` on a canvas (iPhone Safari ignores it): soft things are small pictures
   drawn large, and shadows, which every browser draws. Mockup: docs/mockups/catacombs/papers.html. */
(function (root) {
  "use strict";
  const HOURS = 3,
    STEPS = 36; // fully dirty after three hours down (Ric); drawn again every five minutes of it

  /* each kind of paper as it came to you: its colour, how old it already is, its folds, its foxing, a ring from a
     glass (none now: it read as a filter's), damp, which sides are torn (top, right, bottom, left), how worn its corners are, how unevenly its ink has
     faded, and the odd things (ruled lines, a dog-ear, a book's binding) */
  /* Each its own stock, not one parchment for all (2026-12-09, Ric: "fix all of it", after a look at what read as
     AI-made: every paper the same orange "treasure map" brown). `brown` is the colour that paper goes with age: a modern
     letter yellows a little, a 1786 rag sheet goes umber, damp paper goes grey-green. */
  const KINDS = {
    letter: {
      ink: [58, 38, 24],
      base: [240, 235, 219],
      brown: [168, 148, 112],
      age: 0.3,
      folds: [
        [0, 1 / 3],
        [0, 2 / 3]
      ],
      fox: 0.3,
      ring: 0,
      damp: 0,
      torn: null,
      wear: 0.6,
      fade: 0
    },
    conf: {
      ink: [44, 42, 58],
      base: [231, 221, 192],
      brown: [172, 140, 92],
      age: 0.7,
      folds: [
        [0, 0.5],
        [1, 0.5]
      ],
      fox: 0.7,
      ring: 0,
      damp: 0,
      torn: null,
      wear: 1,
      fade: 0,
      dirtyFolds: 1
    },
    note: {
      base: [212, 202, 170],
      brown: [128, 122, 92],
      age: 1,
      folds: [
        [0, 0.5],
        [1, 0.5]
      ],
      fox: 1.1,
      ring: 0,
      damp: 1,
      torn: null,
      wear: 1.6,
      fade: 0.6
    },
    scrap: {
      base: [224, 220, 206],
      brown: [146, 136, 116],
      age: 0.8,
      folds: [],
      fox: 0.8,
      ring: 0,
      damp: 0,
      torn: [1, 1, 0, 0],
      wear: 1.2,
      fade: 0.3
    },
    slip: {
      ink: [74, 74, 80],
      base: [236, 232, 218],
      brown: [160, 150, 128],
      age: 0.3,
      folds: [[1, 0.55]],
      fox: 0.15,
      ring: 0,
      damp: 0,
      torn: [1, 0, 0, 0],
      wear: 0.5,
      fade: 0,
      ruled: 1
    },
    gmap: {
      base: [216, 204, 172],
      brown: [146, 118, 80],
      age: 1.05,
      folds: [
        [0, 0.5],
        [1, 0.5]
      ],
      fox: 1,
      ring: 0,
      damp: 0.7,
      torn: null,
      wear: 1.4,
      fade: 0
    },
    card: {
      base: [232, 221, 194],
      brown: [160, 130, 88],
      age: 0.5,
      folds: [],
      fox: 0.4,
      ring: 0,
      damp: 0,
      torn: null,
      wear: 0.8,
      fade: 0,
      ear: 1
    },
    book: {
      base: [234, 227, 207],
      brown: [164, 140, 102],
      age: 0.25,
      folds: [],
      fox: 0.15,
      ring: 0,
      damp: 0,
      torn: null,
      wear: 0.1,
      fade: 0,
      spine: 1
    }
  };
  /* Garnier's letter torn between two paragraphs and taped across a spread in the notebook (draw/notebook.js):
     its top half torn along its foot, its foot along its top, each keeping its own share of the folds */
  /* "The Red Candle" (draw/crown.js `rednote`): a scrap torn off a map like the gravediggers', so their paper, folded once */
  KINDS.rednote = { ...KINDS.gmap, torn: [1, 0, 0, 1], folds: [[1, 0.5]], wear: 1.1 };
  /* the mechanic's work order and directions (draw/directions.js), each folded once across the gap between the drawing
     and the steps, so the crease never runs through a line of words */
  KINDS.order = { ...KINDS.letter, age: 0.4, folds: [[0, 0.544]], fox: 0.3, wear: 0.8 };
  [0.468, 0.44, 0.462].forEach(
    (at, i) => (KINDS["job" + i] = { ...KINDS.letter, age: 0.5, folds: [[0, at]], fox: 0.45, wear: 0.9 })
  );
  KINDS.orderTop = { ...KINDS.order, torn: [0, 0, 1, 0], folds: [[0, 0.56]] };
  KINDS.orderFoot = { ...KINDS.order, torn: [1, 0, 0, 0], folds: [[0, 0.4]] };
  KINDS.letterTop = { ...KINDS.letter, torn: [0, 0, 1, 0], folds: [[0, 0.58]] };
  KINDS.letterFoot = { ...KINDS.letter, torn: [1, 0, 0, 0], folds: [[0, 0.36]] };

  /* how dirty a player's papers are: 0 going in, 1 after HOURS down, 0 on the surface (nothing has been down yet) */
  function dirtOf(world, p) {
    if (!world || !p || p.out || p.inAt == null || world.time == null) return 0;
    return Math.max(0, Math.min(1, (world.time - p.inAt) / (HOURS * 3600)));
  }
  const step = d => Math.round(Math.max(0, Math.min(1, d)) * STEPS) / STEPS;

  function mulberry(a) {
    return () => {
      a |= 0;
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function hash(s) {
    let h = 2166136261;
    s = String(s);
    for (let i = 0; i < s.length; i++) {
      h ^= s.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  /* ---- the plan: where everything is, from the paper and the seed alone ---- */
  function plan(kind, W, H, seed) {
    const K = KINDS[kind] || KINDS.letter,
      m = Math.max(0.6, Math.min(1.6, Math.min(W, H) / 400)),
      S = k => mulberry((seed ^ Math.imul(k + 1, 0x9e3779b1)) >>> 0);
    let R = S(1);
    // the outline: each side a run of points, nudged a little (worn) or a lot (torn), its corners rounded by use
    const pts = [],
      T = K.torn || [0, 0, 0, 0],
      side = (x0, y0, x1, y1, torn, nx, ny) => {
        const L = Math.hypot(x1 - x0, y1 - y0),
          n = Math.max(2, Math.round(L / (torn ? 3 : 14)));
        let d = 0;
        for (let i = 0; i < n; i++) {
          const t = i / n;
          // a tear wanders, runs quiet for a while, then jags where the fibres held (no wave: a wave reads as drawn)
          if (torn) {
            d = d * 0.9 + (R() - 0.5) * 1.3 * m;
            if (R() < 0.07) d += (R() - 0.35) * 9 * m;
            d = Math.max(-3 * m, Math.min(8 * m, d));
          } else d = (R() - 0.5) * 1.2 * K.wear * m;
          const inset = torn ? 4 * m + d : Math.max(0, d) + 0.6;
          pts.push([x0 + (x1 - x0) * t + nx * inset, y0 + (y1 - y0) * t + ny * inset, torn && i > 0 ? 1 : 0, nx, ny]);
        }
      };
    side(0, 0, W, 0, T[0], 0, 1);
    side(W, 0, W, H, T[1], -1, 0);
    side(W, H, 0, H, T[2], 0, -1);
    side(0, H, 0, 0, T[3], 1, 0);
    // where a torn side meets another, the corner is torn off too (else the next side starts at the box's corner, a spike)
    // (each torn side's shallowest point is where every other point is held to)
    const lo = [1e9, 1e9, 1e9, 1e9],
      sideOf = p => (p[4] === 1 ? 0 : p[3] === -1 ? 1 : p[4] === -1 ? 2 : 3);
    for (const p of pts)
      if (p[2]) {
        const k = sideOf(p);
        lo[k] = Math.min(lo[k], [p[1], W - p[0], H - p[1], p[0]][k]);
      }
    for (const p of pts) {
      if (T[0]) p[1] = Math.max(p[1], lo[0]);
      if (T[1]) p[0] = Math.min(p[0], W - lo[1]);
      if (T[2]) p[1] = Math.min(p[1], H - lo[2]);
      if (T[3]) p[0] = Math.max(p[0], lo[3]);
    }
    const cr = (2 + 5 * K.wear * R()) * m;
    for (const p of pts)
      for (const [cx, cy] of [
        [0, 0],
        [W, 0],
        [W, H],
        [0, H]
      ]) {
        const r = Math.hypot(p[0] - cx, p[1] - cy);
        if (r < cr * 3) {
          const k = (1 - r / (cr * 3)) * cr * 0.7;
          p[0] += (cx ? -1 : 1) * k;
          p[1] += (cy ? -1 : 1) * k;
        }
      }
    // nicks the catacombs put in the edge, each with the dirt it waits for
    R = S(2);
    const nicks = [];
    for (let i = 0; i < 6; i++)
      nicks.push({
        at: Math.floor(R() * pts.length),
        w: 1 + Math.floor(R() * 2),
        d: (2 + R() * 3.5) * m,
        th: 0.15 + R() * 0.8
      });
    // a ring where a glass stood
    R = S(3);
    const rings = [];
    for (let k = 0; k < K.ring; k++) {
      const r = {
        cx: W * (0.55 + R() * 0.3),
        cy: H * (0.55 + R() * 0.35),
        r: 38 * m + R() * 14 * m,
        rot: R(),
        arcs: []
      };
      for (let j = 0; j < 3; j++)
        r.arcs.push([(R() - 0.5) * 2, (R() - 0.5) * 2, (R() - 0.5) * 2, R(), R() * 1.5, 4 + R() * 2.2, 1 + R() * 1.4]);
      rings.push(r);
    }
    // damp: the paper's own (from a bottom corner), and the catacombs' (from any edge, coming on with the dirt)
    const tide = (R, cx, cy, r0, sq) =>
      [
        [r0, 1],
        [r0 * 0.7, 0.6]
      ].map(([rr, al]) => {
        const pp = [];
        const ph = R() * 6;
        for (let a = 0; a <= 64; a++) {
          const t = (a / 64) * Math.PI * 2,
            wob = 1 + Math.sin(t * 5 + ph) * 0.08 + (R() - 0.5) * 0.06;
          pp.push([cx + Math.cos(t) * rr * wob, cy + Math.sin(t) * rr * wob * sq]);
        }
        return { pp, al };
      });
    R = S(4);
    const own = K.damp
      ? (() => {
          const left = R() < 0.5;
          return tide(R, left ? 0 : W, H, Math.min(W, H) * (0.35 + R() * 0.2) * K.damp, 0.8);
        })()
      : null;
    R = S(5);
    const edge = Math.floor(R() * 4),
      along = 0.2 + R() * 0.6,
      wet = tide(
        R,
        [W * along, W, W * along, 0][edge],
        [0, H * along, H, H * along][edge],
        Math.min(W, H) * (0.25 + R() * 0.2),
        1
      ),
      wetTh = 0.35 + R() * 0.3;
    // foxing: clusters of rust-coloured spots, more near the edges; the first ones the paper already has, the rest come
    R = S(6);
    const fox = [];
    const nf = Math.round((10 * (W * H)) / 250000) + 4;
    for (let cl = 0; cl < nf; cl++) {
      const near = R() < 0.6,
        cx = near ? (R() < 0.5 ? R() * W * 0.2 : W - R() * W * 0.2) : R() * W,
        cy = R() * H,
        th = R(),
        spots = [];
      for (let j = 0, k = 3 + Math.floor(R() * 12); j < k; j++)
        spots.push([
          cx + (R() - 0.5) * 60 * m,
          cy + (R() - 0.5) * 60 * m,
          0.5 + Math.pow(R(), 4) * 3.2 * m,
          0.2 + R() * 0.32
        ]);
      fox.push({ th, spots });
    }
    // thumbprints, where a thing like this is held: by its sides and its foot
    R = S(7);
    const prints = [];
    for (let i = 0; i < 7; i++) {
      const s = Math.floor(R() * 3),
        u = 0.15 + R() * 0.7;
      prints.push({
        x: s === 0 ? 6 + R() * 26 * m : s === 1 ? W - 6 - R() * 26 * m : W * u,
        y: s === 2 ? H - 6 - R() * 26 * m : H * (s ? u : 1 - u),
        a: R() * Math.PI,
        s: (7 + R() * 3) * m,
        whorl: R() < 0.5,
        th: 0.05 + R() * 0.9
      });
    }
    // smears of grey-brown grime, and mud, which comes late
    R = S(8);
    const smears = [];
    for (let i = 0; i < 9; i++)
      smears.push({
        x: R() * W,
        y: R() < 0.5 ? R() * H * 0.15 : H - R() * H * 0.3,
        rx: (20 + R() * 60) * m,
        ry: (6 + R() * 16) * m,
        a: (R() - 0.5) * 0.8,
        al: 0.05 + R() * 0.08,
        th: R()
      });
    R = S(9);
    const mud = [];
    for (let i = 0; i < 2; i++) {
      const x = W * (0.1 + R() * 0.8),
        y = H * (0.6 + R() * 0.35),
        drops = [];
      for (let j = 0; j < 12; j++)
        drops.push([x + (R() - 0.5) * 70 * m, y + (R() - 0.5) * 50 * m, (0.6 + R() * 2.4) * m]);
      mud.push({ x, y, r: (6 + R() * 10) * m, drops, th: 0.55 + R() * 0.4 });
    }
    // limestone dust: pale specks, and grit
    R = S(10);
    const dust = [];
    for (let i = 0, n = Math.round((W * H) / 700); i < n; i++)
      dust.push([R() * W, R() * H, 0.4 + R() * 1.2, R(), R() < 0.7]);
    return { K, W, H, m, seed, pts, nicks, rings, own, wet, wetTh, fox, prints, smears, mud, dust, S };
  }

  /* ---- drawing ---- */
  let make = (w, h) => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  };
  function path(g, pts) {
    g.beginPath();
    pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
    g.closePath();
  }
  // soft blotches: a few random cells drawn large; smoothing blurs them for free
  function blotch(g, W, H, R, cells, col, alpha, op) {
    const cw = Math.max(2, Math.round((cells * W) / Math.max(W, H))) + 2,
      ch = Math.max(2, Math.round((cells * H) / Math.max(W, H))) + 2,
      c = make(cw, ch),
      q = c.getContext("2d"),
      d = q.createImageData(cw, ch);
    for (let i = 0; i < cw * ch; i++) {
      const v = R();
      d.data[i * 4] = col[0];
      d.data[i * 4 + 1] = col[1];
      d.data[i * 4 + 2] = col[2];
      d.data[i * 4 + 3] = Math.pow(v, 2.2) * 255 * Math.min(1, alpha);
    }
    q.putImageData(d, 0, 0);
    g.save();
    g.imageSmoothingEnabled = true;
    g.imageSmoothingQuality = "high";
    g.globalCompositeOperation = op || "multiply";
    g.drawImage(c, 1, 1, cw - 2, ch - 2, 0, 0, W, H);
    g.restore();
  }
  let grainTile = null;
  function grain() {
    if (grainTile) return grainTile;
    const R = mulberry(7),
      c = make(160, 160),
      q = c.getContext("2d"),
      d = q.createImageData(160, 160);
    for (let i = 0; i < 160 * 160; i++) {
      const v = R(),
        dark = v < 0.5;
      d.data[i * 4] = dark ? 90 : 255;
      d.data[i * 4 + 1] = dark ? 60 : 250;
      d.data[i * 4 + 2] = dark ? 30 : 235;
      d.data[i * 4 + 3] = Math.abs(v - 0.5) * 2 * 26;
    }
    q.putImageData(d, 0, 0);
    return (grainTile = c);
  }
  /* the outline at this much dirt: the plan's, with the nicks the dirt has reached cut in */
  function outline(P, dirt) {
    const pts = P.pts.map(p => p.slice()),
      n = pts.length;
    for (const k of P.nicks) {
      if (dirt < k.th) continue;
      for (let j = -k.w; j <= k.w; j++) {
        const p = pts[(k.at + j + n) % n],
          f = 1 - Math.abs(j) / (k.w + 1);
        p[0] += p[3] * k.d * f;
        p[1] += p[4] * k.d * f;
      }
    }
    return pts;
  }
  function tideLines(g, lines, A, al) {
    for (const { pp, al: a } of lines) {
      g.save();
      path(g, pp);
      g.fillStyle = `rgba(150,105,50,${0.12 * a * A * al})`;
      g.fill();
      g.shadowColor = `rgba(100,60,25,${0.6 * a * al})`;
      g.shadowBlur = 4;
      g.strokeStyle = `rgba(110,70,30,${0.35 * a * A * al})`;
      g.lineWidth = 1.6;
      g.stroke();
      g.restore();
    }
  }

  /* the paper itself, at this much dirt: { c: the canvas, shape: its outline small (for the flashlight's mask), fade } */
  function paint(P, dirt, scale) {
    const { K, W, H, m, S } = P,
      A = Math.min(1.7, K.age + 0.5 * dirt),
      s = scale || 1,
      c = make(Math.round(W * s), Math.round(H * s)),
      g = c.getContext("2d");
    g.scale(s, s);
    const pts = outline(P, dirt);
    path(g, pts);
    g.save();
    g.clip();
    // 1. the paper, lightly uneven, browning with age; lighter in the middle, where it was least handled
    const b = K.base.map((v, i) => Math.round(v - A * [6, 10, 20][i]));
    g.fillStyle = `rgb(${b})`;
    g.fillRect(0, 0, W, H);
    // the body is nearly even: paper ages from its edges in (step 9), not in clouds across the middle. Only a faint
    // large unevenness, and a fine mottle you see close to
    const br = K.brown || [170, 135, 90];
    blotch(g, W, H, S(11), 5, br, 0.1 * A);
    blotch(g, W, H, S(12), 14, br, 0.07 * A);
    blotch(g, W, H, S(13), 44, br, 0.12 * A);
    blotch(g, W, H, S(14), 9, [255, 250, 235], 0.08, "soft-light");
    const cg = g.createRadialGradient(W * 0.5, H * 0.45, 0, W * 0.5, H * 0.45, Math.max(W, H) * 0.7);
    cg.addColorStop(0, `rgba(255,250,236,${0.22 * (1 - 0.6 * dirt)})`);
    cg.addColorStop(1, "rgba(255,250,236,0)");
    g.fillStyle = cg;
    g.fillRect(0, 0, W, H);
    // 2. ruled lines, if it came out of a notebook
    if (K.ruled) {
      g.strokeStyle = "rgba(90,120,170,.28)";
      g.lineWidth = 1;
      for (let y = 30 * m; y < H; y += 22 * m) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(W, y);
        g.stroke();
      }
    }
    // 3. fibres, and the grain
    {
      const R = S(15);
      for (let i = 0, n = (W * H) / 260; i < n; i++) {
        const x = R() * W,
          y = R() * H,
          a = R() * Math.PI,
          l = 2 + R() * 7,
          light = R() < 0.5,
          al = R();
        g.strokeStyle = light ? `rgba(110,80,40,${0.03 + al * 0.05})` : `rgba(255,250,235,${0.05 + al * 0.06})`;
        g.lineWidth = 0.5 + al * 0.5;
        g.beginPath();
        g.moveTo(x, y);
        g.quadraticCurveTo(
          x + (Math.cos(a + 0.6) * l) / 2,
          y + (Math.sin(a + 0.6) * l) / 2,
          x + Math.cos(a) * l,
          y + Math.sin(a) * l
        );
        g.stroke();
      }
    }
    g.fillStyle = g.createPattern(grain(), "repeat");
    g.fillRect(0, 0, W, H);
    // 4. a ring where a glass stood: pale inside, a darker rim, never quite closed
    for (const r of P.rings) {
      g.save();
      g.fillStyle = `rgba(160,120,60,${0.05 * A + 0.02})`;
      g.beginPath();
      g.ellipse(r.cx, r.cy, r.r, r.r * 0.96, r.rot, 0, 7);
      g.fill();
      g.shadowColor = `rgba(110,70,30,${0.35 * A + 0.1})`;
      g.shadowBlur = 3;
      g.strokeStyle = `rgba(120,80,35,${0.22 * A + 0.08})`;
      for (const [dx, dy, dr, rot, a0, a1, lw] of r.arcs) {
        g.lineWidth = lw;
        g.beginPath();
        g.ellipse(r.cx + dx, r.cy + dy, r.r + dr, r.r * 0.96, rot, a0, a1);
        g.stroke();
      }
      g.restore();
    }
    // 5. damp: the paper's own, and the catacombs', which comes on past its threshold
    if (P.own) tideLines(g, P.own, A, 1);
    if (dirt > P.wetTh) tideLines(g, P.wet, A, Math.min(1, (dirt - P.wetTh) / 0.2));
    // 6. folds: a band, a shadow on one side and a lit edge on the other; dirtier with use
    {
      const R = S(16);
      for (const [axis, at] of K.folds) {
        const p = axis ? W * at : H * at,
          L = axis ? H : W;
        const gr = axis ? g.createLinearGradient(p - 10, 0, p + 10, 0) : g.createLinearGradient(0, p - 10, 0, p + 10),
          k = 0.1 + 0.12 * A + 0.12 * dirt;
        gr.addColorStop(0, "rgba(90,60,30,0)");
        gr.addColorStop(0.42, `rgba(90,60,30,${k})`);
        gr.addColorStop(0.5, `rgba(70,45,20,${k + 0.1 + 0.1 * A})`);
        gr.addColorStop(0.53, "rgba(255,250,235,.35)");
        gr.addColorStop(0.62, "rgba(255,250,235,0)");
        gr.addColorStop(1, "rgba(90,60,30,0)");
        g.fillStyle = gr;
        axis ? g.fillRect(p - 10, 0, 20, H) : g.fillRect(0, p - 10, W, 20);
        const grime = (K.dirtyFolds ? 0.6 : 0) + (A > 0.9 ? 0.5 : 0) + dirt;
        for (let i = 0, n = L / 6; i < n; i++) {
          const t = R() * L,
            o = (R() - 0.5) * 6,
            a = R(),
            w = 1 + R() * 2,
            h2 = 1 + R() * 2;
          if (a > grime) continue;
          g.fillStyle = `rgba(80,58,34,${0.05 + a * 0.08})`;
          g.fillRect(axis ? p + o : t, axis ? t : p + o, w, h2);
        }
      }
    }
    // 7. foxing: the paper's own spots, and more of them with time down here
    {
      const have = K.fox * 0.45 + dirt * 0.5;
      for (const f of P.fox) {
        if (f.th > have) continue;
        for (const [x, y, r, a] of f.spots) {
          const sp = g.createRadialGradient(x, y, 0, x, y, r * 2.2);
          sp.addColorStop(0, `rgba(135,70,28,${a})`);
          sp.addColorStop(0.35, `rgba(145,80,32,${a * 0.7})`);
          sp.addColorStop(0.6, `rgba(150,90,40,${a * 0.18})`);
          sp.addColorStop(1, "rgba(150,90,40,0)");
          g.fillStyle = sp;
          g.fillRect(x - r * 3, y - r * 3, r * 6, r * 6);
        }
      }
    }
    // 8. the catacombs: grime smeared on, thumbprints where it is held, limestone dust and grit, mud late on
    for (const sm of P.smears) {
      if (sm.th > dirt) continue;
      g.save();
      g.translate(sm.x, sm.y);
      g.rotate(sm.a);
      g.scale(1, sm.ry / sm.rx);
      const gr = g.createRadialGradient(0, 0, 0, 0, 0, sm.rx);
      gr.addColorStop(0, `rgba(70,58,46,${sm.al * (0.5 + dirt)})`);
      gr.addColorStop(1, "rgba(70,58,46,0)");
      g.fillStyle = gr;
      g.fillRect(-sm.rx, -sm.rx, sm.rx * 2, sm.rx * 2);
      g.restore();
    }
    for (const pr of P.prints) {
      if (pr.th > dirt) continue;
      const al = 0.1 + 0.16 * Math.min(1, (dirt - pr.th) / 0.3 + 0.3);
      g.save();
      g.translate(pr.x, pr.y);
      g.rotate(pr.a);
      g.scale(1, 1.35);
      const pad = g.createRadialGradient(0, 0, 0, 0, 0, pr.s);
      pad.addColorStop(0, `rgba(60,48,38,${al * 0.5})`);
      pad.addColorStop(1, "rgba(60,48,38,0)");
      g.fillStyle = pad;
      g.fillRect(-pr.s, -pr.s, pr.s * 2, pr.s * 2);
      g.strokeStyle = `rgba(55,44,34,${al})`;
      g.lineWidth = 0.55;
      for (let k = 1; k <= 7; k++) {
        const rr = (pr.s * k) / 8;
        g.beginPath();
        pr.whorl
          ? g.ellipse(0, 0, rr, rr * 0.8, 0, 0.3 * k, Math.PI * 2 - 0.2)
          : g.ellipse(0, rr * 0.4, rr, rr * 0.9, 0, Math.PI * 1.05, Math.PI * 1.95);
        g.stroke();
      }
      g.restore();
    }
    for (const [x, y, r, th, pale] of P.dust) {
      if (th > dirt * 0.9) continue;
      g.fillStyle = pale ? `rgba(236,232,222,${0.25 + 0.3 * dirt})` : `rgba(70,60,50,${0.2 + 0.25 * dirt})`;
      g.fillRect(x, y, r, r);
    }
    if (dirt > 0) blotch(g, W, H, S(17), 18, [214, 208, 196], 0.25 * dirt, "soft-light");
    for (const md of P.mud) {
      if (md.th > dirt) continue;
      const al = Math.min(1, (dirt - md.th) / 0.15);
      g.fillStyle = `rgba(78,58,38,${0.32 * al})`;
      g.beginPath();
      g.ellipse(md.x, md.y, md.r, md.r * 0.7, 0, 0, 7);
      g.fill();
      for (const [x, y, r] of md.drops) {
        g.beginPath();
        g.arc(x, y, r, 0, 7);
        g.fill();
      }
    }
    // 9. the edge: browned inward, unevenly, and greyer with grime (an inner shadow, broken up by blotches)
    const e = make(c.width, c.height),
      q = e.getContext("2d");
    q.scale(s, s);
    q.save();
    path(q, pts);
    q.clip();
    q.translate(-5000, 0);
    q.beginPath();
    q.rect(-50, -50, W + 100, H + 100);
    pts.forEach(([x, y], i) => (i ? q.lineTo(x, y) : q.moveTo(x, y)));
    q.closePath();
    // A frame round the paper, drawn 5000 off to the left, its hole the paper's outline: only its shadow lands, on the
    // paper's edges. A shadow's offset and blur are in the canvas's own pixels, which the scale doesn't touch, so both are
    // scaled by hand. (Until 2026-12-09 the hole was drawn on the paper itself, so the shadow covered the whole sheet and
    // the break-up below turned it into the clouds every paper had.)
    for (const [bl, al] of [
      [46 * m, 0.55],
      [14 * m, 0.55],
      [4 * m, 0.5]
    ]) {
      q.shadowOffsetX = 5000 * s;
      q.shadowBlur = Math.min(bl, Math.min(W, H) * 0.22) * Math.sqrt(A) * s;
      q.shadowColor = `rgba(${Math.round(br[0] * 0.78 - 40 * dirt)},${Math.round(br[1] * 0.78 - 12 * dirt)},${Math.round(br[2] * 0.78 + 10 * dirt)},${Math.min(0.9, al * (A + 0.25 + 0.4 * dirt))})`;
      q.fillStyle = "#000";
      q.fill("evenodd");
    }
    q.restore();
    q.setTransform(1, 0, 0, 1, 0, 0);
    blotch(q, e.width, e.height, S(18), 9, [0, 0, 0], 0.85 * (1 - 0.5 * dirt), "destination-out");
    g.save();
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.globalCompositeOperation = "multiply";
    g.drawImage(e, 0, 0);
    g.restore();
    // a torn side shows its fibres: a pale, fuzzy rim just inside the tear
    if (K.torn) {
      g.save();
      const rim = () => {
        g.beginPath();
        pts.forEach((p, i) => {
          if (p[2]) {
            const o = pts[i - 1];
            g.moveTo(o[0], o[1]);
            g.lineTo(p[0], p[1]);
          }
        });
      };
      rim();
      g.strokeStyle = `rgba(250,244,226,${0.6 - 0.25 * dirt})`;
      g.lineWidth = 2.6 * m;
      if (g.setLineDash) g.setLineDash([2, 1.5, 1, 2.5]);
      g.stroke();
      rim();
      g.strokeStyle = `rgba(250,244,226,${0.28 - 0.12 * dirt})`;
      g.lineWidth = 6 * m;
      if (g.setLineDash) g.setLineDash([]);
      g.stroke();
      {
        const R = S(20);
        g.lineWidth = 0.6;
        pts.forEach((p, i) => {
          if (!p[2] || R() < 0.45) return;
          const l = (1.5 + R() * 4.5) * m,
            a = Math.atan2(p[4], p[3]) + (R() - 0.5) * 1.2;
          g.strokeStyle = `rgba(252,247,232,${0.35 + R() * 0.35 - 0.2 * dirt})`;
          g.beginPath();
          g.moveTo(p[0], p[1]);
          g.lineTo(p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l);
          g.stroke();
        });
      }
      g.restore();
    }
    // a book's pages darken toward the binding
    if (K.spine) {
      const sg = g.createLinearGradient(0, 0, 40, 0);
      sg.addColorStop(0, `rgba(70,45,20,${0.4 + 0.2 * dirt})`);
      sg.addColorStop(1, "rgba(70,45,20,0)");
      g.fillStyle = sg;
      g.fillRect(0, 0, 40, H);
    }
    g.restore();
    // a dog-eared corner: folded over, its back showing
    if (K.ear) {
      const z = 22 * m;
      g.save();
      g.globalCompositeOperation = "destination-out";
      g.beginPath();
      g.moveTo(W - z, 0);
      g.lineTo(W, 0);
      g.lineTo(W, z);
      g.fill();
      g.restore();
      g.fillStyle = `rgb(${b.map(v => v - 22)})`;
      g.beginPath();
      g.moveTo(W - z, 0);
      g.lineTo(W - z, z * 0.15);
      g.lineTo(W - z * 0.15, z);
      g.lineTo(W, z);
      g.closePath();
      g.fill();
    }
    // the outline alone, small, for the flashlight's mask; and where the ink is fainter (cut from by the words)
    const sh = make(Math.ceil(W / 4), Math.ceil(H / 4)),
      z = sh.getContext("2d");
    z.scale(0.25, 0.25);
    path(z, pts);
    z.fill();
    let fade = null;
    const fk = K.fade + 0.2 * dirt;
    if (fk > 0.05) {
      const f = make(Math.ceil(W / 3), Math.ceil(H / 3)),
        fq = f.getContext("2d");
      const ink = K.ink || [58, 38, 24];
      fq.fillStyle = `rgb(${ink})`;
      fq.fillRect(0, 0, f.width, f.height);
      blotch(
        fq,
        f.width,
        f.height,
        S(19),
        10,
        ink.map((v, i) => Math.round(v + (K.base[i] - v) * 0.7)),
        fk * 1.1,
        "source-over"
      );
      fade = f.toDataURL();
    }
    return { c, shape: sh.toDataURL(), fade };
  }

  /* ---- putting it under a paper on the page ---- */
  const plans = new Map(),
    sheets = new Map();
  function sheet(kind, W, H, seed, dirt, scale) {
    const d = step(dirt),
      pk = `${kind}:${W}:${H}:${seed}`,
      key = `${pk}:${d}:${scale}`;
    if (sheets.has(key)) return sheets.get(key);
    let P = plans.get(pk);
    if (!P) {
      P = plan(kind, W, H, seed);
      plans.set(pk, P);
      if (plans.size > 24) plans.delete(plans.keys().next().value);
    }
    const o = paint(P, d, scale);
    sheets.set(key, o);
    if (sheets.size > 10) sheets.delete(sheets.keys().next().value);
    return o;
  }
  /* Put the paper under `el` (its words sit in it). Drawn again only when its size, kind, seed or the dirt's STEP
     changes, so calling it again with nothing changed does nothing. */
  function dress(el, kind, seed, dirt) {
    const W = Math.round(el.offsetWidth),
      H = Math.round(el.offsetHeight);
    if (!W || !H) return false;
    const scale = Math.min(1.5, root.devicePixelRatio || 1),
      d = step(dirt),
      want = `${kind}:${W}:${H}:${seed}:${d}:${scale}`;
    const was = el.querySelector(":scope>canvas.aged-sheet");
    if (was && was.dataset.key === want) return false;
    const o = sheet(kind, W, H, seed, d, scale),
      c = o.c;
    c.className = "aged-sheet";
    c.dataset.key = want;
    c.setAttribute("aria-hidden", "true");
    if (was && was !== c) was.remove();
    if (c.parentNode !== el) el.prepend(c);
    el.classList.add("aged");
    el.style.setProperty("--shape", `url(${o.shape})`);
    if (o.fade) {
      el.classList.add("aged-fade");
      el.style.setProperty("--fadeimg", `url(${o.fade})`);
    } else el.classList.remove("aged-fade");
    return true;
  }
  /* the same paper behind a canvas that is drawn on (the sketchbook), as its CSS background */
  function backdrop(cv, kind, seed, dirt) {
    const W = Math.round(cv.offsetWidth),
      H = Math.round(cv.offsetHeight);
    if (!W || !H) return false;
    const d = step(dirt),
      want = `${kind}:${W}:${H}:${seed}:${d}`;
    if (cv.dataset.aged === want) return false;
    cv.dataset.aged = want;
    cv.classList.add("aged");
    cv.style.backgroundImage = `url(${sheet(kind, W, H, seed, d, 1).c.toDataURL()})`;
    return true;
  }
  root.CatacombsAged = {
    KINDS,
    HOURS,
    STEPS,
    dirtOf,
    step,
    hash,
    plan,
    paint,
    sheet,
    dress,
    backdrop,
    outline,
    set canvas(f) {
      make = f;
      grainTile = null;
      plans.clear();
      sheets.clear();
    }
  };
})(typeof self !== "undefined" ? self : globalThis);
