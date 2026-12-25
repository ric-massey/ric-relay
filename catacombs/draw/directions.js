/* The mechanic's papers (rules/works.js): the city's work order, and the directions for the three machines, one paper each,
   taped in the notebook (Ric, 2026-12-24: "directions for all three
   that will be on a paper for each that wil be in your notebooks"). One file for the game (draw/crown.js reads them) and the mockup (docs/mockups/catacombs/notebook.html?job).
   They are general: written "as if its for a bunch of differetn generators pumps and floodgates" (Ric, same day), so nothing
   here says where a thing is on the machine in front of you, how many there are, or which floor it is on, and the drawings are
   of a part, never the whole machine. That is the work order's (ORDER, below). The steps still have to be true of generator.html, pump.html and floodgate.html. */
(() => {
  "use strict";
  const TAU = Math.PI * 2,
    INK = "#3a2618";
  /* the pen: a steady hand that can draw (Ric, 2026-12-24: "make sure the diagrams look right", "too perfect. can you make them
     look drawn?", then of the shaky ones "make them look more human"). So it is not wobble that says a person drew it: lines are
     all but true, and heavier on the side away from the light, which is up and to the left; round things are shaded round; things
     have a thickness. The same every time. White is paper: the drawing is multiplied onto the sheet, so a white shape only hides
     what is behind it */
  let ruler = null; // made with the first drawing
  function pen(seed) {
    ruler = ruler || document.createElementNS("http://www.w3.org/2000/svg", "path");
    const out = [],
      n = v => v.toFixed(2),
      at = (x, y, r, a) => [x + Math.cos(a) * r, y + Math.sin(a) * r];
    const R = () => {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        return seed / 0x7fffffff;
      },
      near = v => v * (0.86 + R() * 0.28);
    const wave = long => {
      const p = R() * TAU;
      return t => Math.sin((t / long) * TAU + p);
    };
    const lean = [R() * TAU, R() * TAU],
      bend = ([x, y]) => [x + 0.5 * Math.sin(x / 40 + y / 24 + lean[0]), y + 0.5 * Math.sin(x / 27 - y / 40 + lean[1])];
    let M = null;
    const place = ([x, y]) => (M ? [M.x + x * M.c - y * M.s, M.y + x * M.s + y * M.c] : [x, y]);
    // `hole`: an edge you look in through, so its dark side is the near one
    const path = (d, w = 1.2, fill = "none", hole) => {
      ruler.setAttribute("d", d);
      const L = ruler.getTotalLength(),
        shut = /Z$/.test(d),
        solid = fill === INK,
        own = Math.min(0.28, L / 220);
      const past = shut && L > 60 && /A/.test(d) ? 2 + R() * 4 : 0,
        from = past ? R() * L : 0,
        m = Math.max(4, Math.round((L + past) / 0.8)),
        u = wave(47),
        v = wave(39),
        press = wave(33),
        P = [];
      for (let k = 0; k <= m; k++) {
        const t = ((L + past) * k) / m,
          q = ruler.getPointAtLength(shut ? (from + t) % L : t),
          [x, y] = bend(place([q.x, q.y])),
          o = past && t > L ? 0.5 : 0;
        P.push([x + u(t) * own + o, y + v(t) * own - o]);
      }
      if (fill !== "none") out.push(`<path d="M${P.map(q => q.map(n).join(" ")).join("L")}Z" fill="${fill}"/>`);
      if (solid) return;
      let area = 0;
      P.forEach(([x, y], k) => {
        const [a, b] = P[(k + 1) % P.length];
        area += x * b - a * y;
      });
      const side = (area > 0 ? 1 : -1) * (hole ? -1 : 1);
      const A = [],
        B = [];
      P.forEach(([x, y], k) => {
        const [x0, y0] = P[Math.max(0, k - 1)],
          [x1, y1] = P[Math.min(m, k + 1)],
          l = Math.hypot(x1 - x0, y1 - y0) || 1,
          nx = (y1 - y0) / l,
          ny = -(x1 - x0) / l;
        const dark = shut ? 0.72 + 0.75 * Math.max(0, (nx * 0.6 + ny * 0.8) * side) : 0.95,
          end = shut && !past ? 1 : Math.min(1, 0.5 + k / 5, 0.25 + (m - k) / 9),
          h = (w / 2) * dark * (1 + 0.14 * press((L * k) / m)) * end;
        A.push([x + nx * h, y + ny * h]);
        B.push([x - nx * h, y - ny * h]);
      });
      out.push(
        `<path d="M${A.concat(B.reverse())
          .map(q => q.map(n).join(" "))
          .join("L")}Z" fill="${INK}"/>`
      );
    };
    const poly = (pts, w, fill = "#fff") => path("M" + pts.map(p => p.map(n).join(" ")).join("L") + "Z", w, fill);
    const line = (x0, y0, x1, y1, w = 0.9) => path(`M${n(x0)} ${n(y0)}L${n(x1)} ${n(y1)}`, w);
    const arc = (x, y, r, a, b) => Array.from({ length: 17 }, (_, k) => at(x, y, r, a + ((b - a) * k) / 16));
    const ring = (x, y, r, w = 1.2, fill = "#fff", hole) =>
      path(`M${x - r} ${y}A${r} ${r} 0 1 1 ${x + r} ${y}A${r} ${r} 0 1 1 ${x - r} ${y}Z`, w, fill, hole);
    const turned = (x, y, deg, draw) => {
      M = { x, y, c: Math.cos((deg * TAU) / 360), s: Math.sin((deg * TAU) / 360) };
      draw();
      M = null;
    };
    // a round bar seen a little from its left end: the end, the far edge, and shading that goes round it
    const bar = (x0, x1, y, h, gap = 1.9, w = 1.2) => {
      const e = h * 0.34;
      path(`M${x0} ${y - h}H${x1}A${e} ${h} 0 0 1 ${x1} ${y + h}H${x0}A${e} ${h} 0 0 1 ${x0} ${y - h}Z`, w, "#fff");
      path(`M${x0 - e} ${y}A${e} ${h} 0 1 1 ${x0 + e} ${y}A${e} ${h} 0 1 1 ${x0 - e} ${y}Z`, w * 0.85, "#fff");
      round(x0 + 1.5, x1, y, h, gap);
    };
    const round = (x0, x1, y, h, gap, top = 0.32) => {
      const e = h * 0.34;
      for (let x = x0; x < x1 - 0.4; x += near(gap)) {
        const a = top + R() * 0.16,
          p = [];
        for (let k = 0; k <= 8; k++) {
          const t = a + ((1.45 - a) * k) / 8;
          p.push([x + e * Math.cos(t), y + h * Math.sin(t)]);
        }
        path(
          "M" +
            p
              .reverse()
              .map(q => q.map(n).join(" "))
              .join("L"),
          0.62
        );
      }
    };
    // shading across a band between two circles, longest and closest in the middle of the dark side
    const rim = (x, y, r0, r1, a = -0.35, b = 2.2, gap = 1.9) => {
      for (let t = a; t < b; t += near(gap) / r1) {
        const s = Math.sin(((t - a) / (b - a)) * Math.PI),
          q = r1 - (r1 - r0) * (0.35 + 0.6 * s);
        path("M" + [at(x, y, r1 - 0.3, t), at(x, y, q, t + 0.05)].map(p => p.map(n).join(" ")).join("L"), 0.65);
      }
    };
    const spokes = (x, y, hub, edge, count, half, a0) => {
      for (let k = 0; k < count; k++) {
        const a = a0 + (k / count) * TAU,
          c = Math.cos(a),
          q = Math.sin(a);
        for (const o of [-half, half]) {
          const u = Math.sqrt(hub * hub - o * o),
            v = Math.sqrt(edge * edge - o * o),
            dark = -q * o * 0.6 + c * o * 0.8 > 0;
          line(x + c * u - q * o, y + q * u + c * o, x + c * v - q * o, y + q * v + c * o, dark ? 1.5 : 0.8);
        }
      }
    };
    const teeth = (x, y, r, count, turn) => {
      const p = [];
      for (let i = 0; i < count; i++)
        for (const [t, q] of [
          [-0.27, -3.8],
          [-0.14, 3.2],
          [0.14, 3.2],
          [0.27, -3.8]
        ])
          p.push(at(x, y, r + q, ((i + t) / count) * TAU + turn));
      return p;
    };
    // its thickness goes down first, for every gear, or one's would lie over another's face
    const under = (x, y, r, count, turn) => {
      for (const o of [1.9, 1.2, 0.6]) poly(teeth(x + o, y + o, r, count, turn), 0.5, INK);
    };
    const gear = (x, y, r, count, turn) => {
      poly(teeth(x, y, r, count, turn), 1.05);
      ring(x, y, r - 8, 1.2, "#fff", true);
      rim(x, y, r - 8, r - 4.6, -0.2, 1.8, 1.7);
      spokes(x, y, 6, r - 8, 5, 1.7, turn + 0.2);
      ring(x, y, 6, 1.2);
      rim(x, y, 2.6, 6, -0.2, 1.9, 1.3);
      ring(x, y, 2, 1, INK);
    };
    // a gauge on its pipe: the part of its face that matters hatched and named beside it, and the needle at `to`
    const dial = (x, y, r, lo, hi, to, name) => {
      const ang = v => Math.PI * (0.8 + 1.4 * v);
      poly(
        [
          [x - 4.5, y + r - 2],
          [x + 4.5, y + r - 2],
          [x + 4.5, y + r + 11],
          [x - 4.5, y + r + 11]
        ],
        1.1
      );
      poly(
        [
          [x - 7.5, y + r + 3],
          [x + 7.5, y + r + 3],
          [x + 7.5, y + r + 8.5],
          [x - 7.5, y + r + 8.5]
        ],
        1.2
      );
      for (const o of [2.6, 4.2, 5.8]) line(x + o, y + r + 3.6, x + o, y + r + 8, 0.6);
      line(x - 3, y + r + 3.5, x - 3, y + r + 8, 0.7);
      ring(x + 1, y + 1, r, 0.8, INK);
      ring(x, y, r, 1.3);
      ring(x, y, r - 4.6, 1.15, "#fff", true);
      rim(x, y, r - 4.4, r, -0.5, 2.3, 1.8);
      rim(x, y, r - 7.6, r - 4.8, 3.5, 5.0, 2);
      for (let k = 0; k <= 20; k++) {
        const q = k / 20;
        if (q < lo - 0.02 || q > hi + 0.02)
          line(...at(x, y, r - (k % 2 ? 9.6 : 12), ang(q)), ...at(x, y, r - 7, ang(q)), k % 2 ? 0.6 : 1);
      }
      poly([...arc(x, y, r - 6.4, ang(lo), ang(hi)), ...arc(x, y, r - 12.8, ang(hi), ang(lo))], 0.8);
      for (let v = lo + 0.02; v < hi - 0.008; v += near(0.021))
        line(...at(x, y, r - 12.4, ang(v)), ...at(x, y, r - 6.8, ang(v + 0.012)), 0.75);
      const a = ang(to);
      poly(
        [at(x, y, r - 10.5, a), at(x, y, 2, a + TAU / 4), at(x, y, 8.5, a + TAU / 2), at(x, y, 2, a - TAU / 4)],
        0.6,
        INK
      );
      ring(x, y, 3.1, 1.1);
      const m = ang((lo + hi) / 2),
        [u, v] = at(x, y, r + 3, m),
        [u2, v2] = at(x, y, r + 9, m);
      line(u2, v2, u, v, 0.8);
      out.push(`<text x="${n(u2 + 2)}" y="${n(v2 + 3)}" font-size="12.5">${name}</text>`);
    };
    const arrow = (x, y, r, a, b) => {
      const p = arc(x, y, r, a, b),
        [u, v] = p[16],
        t = b + (b > a ? TAU / 4 : -TAU / 4);
      path("M" + p.map(q => q.map(n).join(" ")).join("L"), 1.1);
      line(...at(u, v, 5.5, t + 2.6), u, v, 1.1);
      line(...at(u, v, 5.5, t - 2.6), u, v, 1.1);
    };
    return {
      path,
      poly,
      line,
      arc,
      ring,
      turned,
      bar,
      round,
      rim,
      spokes,
      under,
      gear,
      dial,
      arrow,
      near,
      svg: label =>
        `<svg class="plan" viewBox="0 0 320 96" role="img" aria-label="${label}"><g font-family="Jacques Francois,Georgia,serif" fill="${INK}">${out.join("")}</g></svg>`
    };
  }

  function generators() {
    const { path, poly, line, ring, turned, bar, rim, dial, arrow, near, svg } = pen(41);
    turned(55, 48, -24, () => {
      // a fuse, its wire snapped
      bar(21, 37, 0, 11.5, 1.7);
      bar(-24, 21, 0, 8.6, 2.6);
      path("M-19 -1.500C-14 -2.500 -11 -1 -8 -1.500C-5 -2 -4.500 -4 -3 -5.500", 1.6);
      path("M19 -1.500C15 -0.500 12 -2.500 8 -1.500C5.500 -1 5 1 3 2.500", 1.6);
      bar(-37, -21, 0, 11.5, 1.7);
      for (const x of [-26, 32]) path(`M${x} -11.500A3.900 11.500 0 0 1 ${x} 11.500`, 0.8);
    });
    dial(154, 43, 37, 0.56, 0.75, 0.655, "green");
    // a lever on its base, and which way it goes
    poly(
      [
        [234, 80],
        [243, 74],
        [299, 74],
        [290, 80]
      ],
      1
    );
    poly(
      [
        [290, 80],
        [299, 74],
        [299, 83],
        [290, 90]
      ],
      1.2
    );
    poly(
      [
        [234, 80],
        [290, 80],
        [290, 90],
        [234, 90]
      ],
      1.2
    );
    for (let y = 80.5; y < 90; y += near(1.5)) line(291, y - 0.4, 298.4, y - 5.6, 0.6);
    for (let x = 262; x < 289; x += near(2.2)) line(x, 89.4, x + 2.4, 89.4 - 3 - (x - 262) * 0.16, 0.6);
    path("M252 77.500V72A13 13 0 0 1 278 72V77.500Z", 1.2, "#fff");
    rim(265, 72, 6, 12.8, -0.6, 0.4, 1.7);
    turned(265, 71, 25, () => {
      poly(
        [
          [-3, 0],
          [-2, -46],
          [2, -46],
          [3, 0]
        ],
        1.15
      );
      line(1.1, -3, 0.8, -43, 0.7);
    });
    ring(265, 71, 3.6, 1.1);
    ring(265, 71, 1.1, 0.6, INK);
    {
      const x = 265 + Math.sin((25 * TAU) / 360) * 50,
        y = 71 - Math.cos((25 * TAU) / 360) * 50;
      ring(x, y, 6.6, 1.2);
      rim(x, y, 1.5, 6.4, -0.5, 2.1, 1.3);
    }
    arrow(265, 71, 52, -1.42, -2.15);
    return svg("A broken fuse, a gauge with its needle in the green, and a lever");
  }
  function pumps() {
    const { path, poly, line, turned, round, under, gear, dial, svg } = pen(97),
      S = 25,
      N = 13,
      r = (S * 12) / 13,
      x = 50,
      y = 64;
    under(x, y, S, N, 0);
    under(x + S + r, y, r, 12, TAU / 2 + TAU / 24);
    gear(x, y, S, N, 0);
    gear(x + S + r, y, r, 12, TAU / 2 + TAU / 24); // the same teeth on both, one's tooth in the other's gap
    turned(107, 14, -12, () => {
      // a bottle, tipped
      path(
        "M17 -8.500H-4C-9 -8.500 -10 -3.400 -14 -3.400H-22V3.400H-14C-10 3.400 -9 8.500 -4 8.500H17C19.500 5 19.500 -5 17 -8.500Z",
        1.2,
        "#fff"
      );
      poly(
        [
          [-24, -4.4],
          [-20.5, -4.4],
          [-20.5, 4.4],
          [-24, 4.4]
        ],
        1
      );
      round(-6, 17, 0, 8.4, 1.9, 0.75);
      round(-19, -13, 0, 3.4, 1.7, 0.2);
      poly(
        [
          [-1, -5],
          [12, -5],
          [12, 3.4],
          [-1, 3.4]
        ],
        0.9
      );
      for (const v of [-2.4, -0.2, 1.8]) line(1.5, v, v === 1.8 ? 7 : 9.6, v, 0.6);
    });
    for (const [u, v] of [
      [78.6, 27.5],
      [77, 38]
    ])
      path(
        `M${u} ${v - 5}C${u + 0.8} ${v - 1.6} ${u + 2.7} ${v - 0.4} ${u + 2.7} ${v + 1.7}A2.7 2.7 0 0 1 ${u - 2.7} ${v + 1.7}C${u - 2.7} ${v - 0.4} ${u - 0.8} ${v - 1.6} ${u} ${v - 5}Z`,
        0.6,
        INK
      );
    dial(228, 43, 37, 0.8, 1, 0.6, "red");
    return svg("Oil poured where two gears meet, and a pressure gauge with its needle short of the red");
  }
  function floodgates() {
    const { poly, line, arc, ring, turned, bar, rim, spokes, arrow, near, svg } = pen(23);
    bar(104, 146, 62, 9, 2);
    bar(97, 103, 62, 16, 1.5);
    bar(59, 97, 62, 14, 2);
    bar(52, 58, 62, 16, 1.5);
    bar(14, 52, 62, 9, 2); // a pipe and its joint
    ring(14, 62, 0.1, 0.1, INK);
    for (let v = -6; v < 7; v += near(1.7)) {
      const w = 2.4 * Math.sqrt(1 - (v / 8) ** 2);
      line(14 - w, 62 + v + 0.5, 14 + w, 62 + v - 0.9, 0.7);
    } // dark inside
    turned(80, 60, -32, () => {
      // the wrench, on its bolt
      const hx = Array.from({ length: 6 }, (_, k) => [Math.cos((k * TAU) / 6) * 6.8, Math.sin((k * TAU) / 6) * 6.8]);
      poly(
        [
          [7.4, -6.2],
          [-7.5, -6.2],
          ...arc(0, 0, 14, Math.atan2(-11.5, -8), Math.atan2(-4.6, 13.2)),
          ...arc(62, 0, 5.6, -TAU / 4, TAU / 4),
          ...arc(0, 0, 14, Math.atan2(4.6, 13.2), Math.atan2(11.5, -8)),
          [-7.5, 6.2],
          [7.4, 6.2]
        ],
        1.25
      );
      line(19, -2, 52, -2.6, 0.7);
      line(19, 2, 52, 2.6, 0.7);
      rim(0, 0, 7.6, 13.8, 0.35, 1.9, 1.7);
      ring(62, 0, 2.3, 1, "#fff", true);
      poly(hx, 1.15);
      ring(0, 0, 3.6, 0.8);
      rim(0, 0, 1.6, 3.6, 0, 2.4, 1);
    });
    ring(236.3, 49.3, 38, 0.8, INK);
    ring(235, 48, 38, 1.3);
    ring(235, 48, 30.5, 1.4, "#fff", true);
    rim(235, 48, 30.8, 38, -0.5, 2.3, 1.9);
    rim(235, 48, 34, 38, 3.6, 4.7, 2.6); // a wheel, and which way
    spokes(235, 48, 8.5, 30.5, 5, 2.5, -TAU / 4 + 0.12);
    ring(235, 48, 9, 1.25);
    rim(235, 48, 4.4, 9, -0.4, 2.1, 1.4);
    ring(235, 48, 3.8, 1);
    ring(235, 48, 1.6, 0.6, INK);
    arrow(235, 48, 46, -0.5, 0.42);
    return svg("A wrench on the bolt of a pipe joint, and a wheel");
  }

  const PAPERS = [
    {
      name: "Generators",
      c: "#cdb98a",
      plan: generators,
      r: "-.7deg",
      dx: "-1.5%",
      dy: "-2%",
      tape: ["tl", "tr"],
      steps: [
        "Open the fuse box.",
        "Replace broken fuses with ones of the same size.",
        "Wind the wheel until the gauge is in the green.",
        "Pull the lever."
      ],
      foot: "Too early and it won’t start. Too late and it will burn a fuse."
    },
    {
      name: "Pumps",
      c: "#a9b89c",
      plan: pumps,
      r: ".6deg",
      dx: "1.5%",
      dy: "1%",
      tape: ["tl", "br"],
      steps: [
        "Check that the gears spin. If one won’t, oil it and work it loose.",
        "Start the motor.",
        "Keep the gears oiled. A dry gear will seize.",
        "Let the pressure off before the gauge reaches the red.",
        "Keep it running until the water is down."
      ],
      foot: "If the pump has a beam, working it by hand drains the water faster but uses more oil."
    },
    {
      name: "Floodgates",
      short: "Gates",
      c: "#a8b6c2",
      plan: floodgates,
      r: "-.4deg",
      dx: "-1%",
      dy: "0%",
      tape: ["tr", "bl"],
      steps: [
        "Join the pipes in one line from the main to the gate.",
        "Tighten every bolt.",
        "Open the valve.",
        "If a pipe sprays, loosen it, turn it and tighten it again.",
        "Clear anything jammed under the gate.",
        "Turn the wheel until the gate is down."
      ],
      foot: ""
    }
  ];

  /* the work order the city hires you with (Ric, 2026-12-24: "a paper that is the city hiring you to do the job"), taped in ahead of
     the directions. A plain job, paid, with nothing behind it ("its just a work order"). It holds what is true of this place and
     so is not in the directions: which machines, on which floors, in what order, and what is in your bag. No name on it, since
     handwriting is only for what a player wrote.
     It is 1920 and laid out as the real ones were (Ric, same day: "think this was in 1920 ... research on what they used to actually
     look like"). Paris had no mayor then; the Prefecture of the Seine ran the city. The heading is off its letter of 22 January 1884
     (Gallica btv1b10888585j): the office down the left with a rule under each line, the Republic, its motto and the Prefecture on the
     right, then "Paris, le ...", and "For the Prefect" at the foot. A poster of its for the class of 1920 still heads itself the same way.
     The pay is about eighteen days' work: men in Paris averaged 27 to 28 francs a day in February 1921 (Journal de la Societe de
     statistique de Paris, vol. 85, 1944) */
  // where a rubber stamp's ink did not take: bare patches, the same every time
  const thin = seed => {
    const R = () => {
      seed = (seed * 1103515245 + 12345) & 0x7fffffff;
      return seed / 0x7fffffff;
    };
    return Array.from({ length: 34 }, () => {
      const x = 100 * R(),
        y = 100 * R(),
        l = 0.6 + 2.6 * R() * R();
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${l.toFixed(1)}" ry="${(l * 0.6).toFixed(1)}" fill="#000" opacity="${(0.4 + R() * 0.5).toFixed(2)}"/>`;
    }).join("");
  };
  function stamp() {
    return `<svg class="stamp" viewBox="0 0 100 100" role="img" aria-label="The stamp of the Prefecture of the Seine, Quarries"><defs><mask id="inked"><rect width="100" height="100" fill="#fff"/>${thin(5)}</mask><path id="stamp-top" d="M12.500 50A37.500 37.500 0 0 1 87.500 50"/><path id="stamp-foot" d="M7 50A43 43 0 0 0 93 50"/></defs>
      <g mask="url(#inked)" fill="none" stroke="#33466f"><circle cx="50" cy="50" r="47.500" stroke-width="2"/><circle cx="50" cy="50" r="32" stroke-width="1.1"/>
      <g fill="#33466f" stroke="none" font-family="Jacques Francois,Georgia,serif" font-size="10.500" text-anchor="middle"><text><textPath href="#stamp-top" startOffset="50%">Prefecture of the Seine</textPath></text><text><textPath href="#stamp-foot" startOffset="50%">Quarries</textPath></text></g>
      <path d="M29 56C35 59 65 59 71 56C69 63 65 66 60 66.500H40C35 66 31 63 29 56Z" fill="#33466f" stroke-width="1"/><path d="M50 57V28M50 31C60 35 62 44 59 52H50M50 34C43 37 40 45 42 52H50" stroke-width="1.7"/><path d="M27 71C31 68.500 34 73 38 71S45 68.500 50 71S57 73 62 71S69 68.500 73 71" stroke-width="1.5"/></g></svg>`;
  }
  /* Fixed ones (Ric, 2026-12-24: "it should also scratch them off on the work order and on the instruction page should stamp a
     greeen check mark in a box lol. make sure all the styles fit the game correctly"): on the order the machine is scratched out
     in the players' pencil, each scribbled its own way, and its directions get a rubber stamp in the city stamp's worn ink, green. */
  const SCRATCH = [
    "M2 13C22 9 58 7 97 6C70 10 32 13 4 17C30 14 66 12 98 11C74 15 44 17 14 19",
    "M3 9C30 8 64 10 98 8C66 12 34 12 2 15C34 16 70 13 96 15C72 18 46 18 24 17",
    "M2 16C26 11 62 9 98 5C68 11 30 12 5 11C36 13 70 14 97 13C70 16 38 18 8 19"
  ];
  const scratch = i =>
    `<svg class="scratch" viewBox="0 0 100 24" preserveAspectRatio="none" aria-hidden="true"><path d="${SCRATCH[i]}" vector-effect="non-scaling-stroke"/></svg>`;
  const check = i =>
    `<svg class="done" viewBox="0 0 100 100" role="img" aria-label="Stamped: fixed"><defs><mask id="green${i}"><rect width="100" height="100" fill="#fff"/>${thin(31 + i * 17)}</mask></defs><g mask="url(#green${i})" stroke="#2c6a3c" stroke-linejoin="round"><path d="M7 8L93 7L94 92L6 93Z" fill="none" stroke-width="5.5"/><path d="M15.500 16.500L85 16L85.500 84L15 84.500Z" fill="none" stroke-width="1.4"/><path d="M25 52L35 45C39 50 42 56 45 63C53 46 63 33 77 23L80 27C66 41 56 57 48 78L42 78C38 68 32 59 25 52Z" fill="#2c6a3c" stroke-width="1"/></g></svg>`;
  // a printer's rule, thick in the middle, with a bead in it
  const RULE = `<svg class="rule" viewBox="0 0 90 6" aria-hidden="true"><path d="M2 3L38 2.300V3.700ZM88 3L52 2.300V3.700Z" fill="${INK}"/><path d="M45 0.800L47.800 3L45 5.200L42.200 3Z" fill="${INK}"/><circle cx="40" cy="3" r="0.900" fill="${INK}"/><circle cx="50" cy="3" r="0.900" fill="${INK}"/></svg>`;
  const ORDER =
    done => `<div class="head"><div><p>City of Paris</p>${RULE}<p>Inspectorate of Quarries</p>${RULE}<p>Work order<br>No. 2214</p></div>
    <div><p>French Republic</p><p class="motto">Liberty, Equality, Fraternity</p>${RULE}<h2>Prefecture of the Seine</h2><p class="date">Paris, 12 January 1920</p></div></div>
    <p>To the mechanic,</p><p>The quarries are flooding. The three machines that hold the water back have stopped. The city is hiring you to go down and fix them in this order:</p>
    <table>${[
      ["Generator", 1],
      ["Pump", 1],
      ["Floodgate", 2]
    ]
      .map(
        ([name, floor], k) =>
          `<tr><td>${k + 1}.</td><td><span class="mach">${done[k] ? `<s>${name}</s>${scratch(k)}` : name}</span></td><td>Floor ${floor}</td></tr>`
      )
      .join("")}</table>
    <p>Floor 2 is taking on water near the floodgate, and the current is strong. Floors 3 and 4 are under water and closed.</p>
    <p>Your bag has spare fuses, lantern oil, batteries and directions for each kind of machine. The wrench is kept on the wall by the floodgate.</p>
    <p>The pay is 500 francs, once all three are fixed.</p>
    <p class="for">For the Prefect,<br>the Inspector of Quarries</p>${stamp()}`;

  const sheet = (i, done) => {
    const p = PAPERS[i];
    return `<h2>${p.name}</h2><p class="where">Directions for repair, all makes and sizes</p>${p.plan()}<ol>${p.steps.map(s => `<li>${s}</li>`).join("")}</ol>${p.foot ? `<p class="foot">${p.foot}</p>` : ""}${done ? check(i) : ""}`;
  };
  const WHAT = ["order", "dirgen", "dirpump", "dirgate"],
    drawn = {}; // the kinds as the rules name them (works.js PAPERS); each drawn once, and again when a machine is fixed
  // `done`: which of the three are fixed, in the order's order
  function inside(what, done = []) {
    const i = WHAT.indexOf(what) - 1,
      key = what + (i < 0 ? [0, 1, 2].map(k => (done[k] ? 1 : 0)).join("") : done[i] ? 1 : 0);
    return drawn[key] || (drawn[key] = i < 0 ? ORDER(done) : sheet(i, done[i]));
  }

  (typeof self !== "undefined" ? self : globalThis).CatacombsDirections = {
    WHAT,
    PAPERS,
    inside,
    names: { order: "The work order", dirgen: "Generators", dirpump: "Pumps", dirgate: "Floodgates" },
    // as the game shows one: read, and taped in the notebook
    paper: (what, done) =>
      `<div class="cr-paper ${what === "order" ? "cr-order" : "cr-job"}" data-paper="${what === "order" ? "order" : "job" + (WHAT.indexOf(what) - 1)}">${inside(what, done)}</div>`
  };
})();
