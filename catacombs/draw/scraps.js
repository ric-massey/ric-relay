/* The menus on scraps (Ric, 2026-12-10, "Impliment this stuff as the main stuff"; the mockups are
   docs/mockups/catacombs/front-scraps.html and servers-scraps.html, change them first). Every button on the title and on
   the way into a server is a scrap torn from a notebook page, drawn on a canvas of its own: a ripped side has a ragged
   edge with the paper's whiter core showing along it and a few loose fibres (sparse: Ric, "The fibers on the paper
   everywhere looks kinda funny"); a side that was the page's own edge stays cut. Then grain, stains, browning at the
   edges, the printed rules worn in places, and a red margin on some. Each scrap has a seed, so it tears the same way
   every time. A button also gets a pencil ring, drawn to its own size, that CSS draws on when a keyboard or controller
   arrives on it (never on hover: Ric, 2026-12-20). Tape is set across the paper's real top edge (`tape`).

   Drawing only: nothing here is the world, an action or saved. */
(function (root) {
  "use strict";
  const rnd = s => {
    s = (s * 9301 + 49297) % 233280 || 7;
    return () => (s = (s * 16807) % 2147483647) / 2147483647;
  };
  /* 1-D value noise, four octaves: how far a rip wanders in from the edge along its length */
  function wander(r, len) {
    const oct = [
      [90, 0.45],
      [28, 0.27],
      [9, 0.16],
      [3.5, 0.12]
    ].map(([sc, a]) => ({ sc, a, v: Array.from({ length: Math.ceil(len / sc) + 2 }, r) }));
    return s =>
      oct.reduce((t, o) => {
        const x = s / o.sc,
          i = Math.floor(x),
          f = x - i,
          k = (1 - Math.cos(f * Math.PI)) / 2;
        return t + o.a * (o.v[i] * (1 - k) + o.v[i + 1] * k);
      }, 0);
  }
  const M = 8; // the canvas reaches this far past the scrap all round, for the fibres
  function paper(el, o) {
    if (el.matches(":is(button,a).scrap")) pen(el, o.seed + 500);
    const p = el.querySelector(":scope > .p"),
      w = p.offsetWidth,
      h = p.offsetHeight;
    if (!w || !h) return;
    const key = w + "x" + h;
    if (el._key === key) return;
    el._key = key;
    let c = p.querySelector(":scope > canvas.paper");
    if (!c) {
      c = document.createElement("canvas");
      c.className = "paper";
      c.setAttribute("aria-hidden", "true");
      p.prepend(c);
    }
    const dpr = Math.min(2, devicePixelRatio || 1),
      W = w + 2 * M,
      H = h + 2 * M;
    c.width = Math.round(W * dpr);
    c.height = Math.round(H * dpr);
    const g = c.getContext("2d");
    if (!g) return;
    const key2 = JSON.stringify(o) + "|" + key + "|" + dpr,
      had = DRAWN.get(key2);
    if (had) {
      DRAWN.delete(key2);
      DRAWN.set(key2, had);
      g.drawImage(had, 0, 0);
      return;
    }
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const r = rnd(o.seed * 131 + 17),
      big = w * h > 120000,
      A = big ? 18 : Math.min(13, 6 + h * 0.12),
      torn = o.torn || "";

    /* The shape is the page's own cut rectangle, cut again by each rip: every rip is a ragged line run past both
       corners, and the paper is what lies inside all of them (canvas clips intersect). Twice over: the outer edge of
       the rip, and the inner one where the printed face ends and the whiter core shows. */
    const sides = [
      ["t", [0, 0], [1, 0], [0, 1], w],
      ["r", [w, 0], [0, 1], [-1, 0], h],
      ["b", [w, h], [-1, 0], [0, -1], w],
      ["l", [0, h], [0, -1], [1, 0], h]
    ];
    const rect = new Path2D(),
      outerSet = [],
      innerSet = [],
      innerLines = [],
      hairs = [],
      far = (w + h) * 2;
    {
      const j = () => (r() - 0.5) * 0.8;
      rect.moveTo(M + j(), M + j());
      rect.lineTo(M + w + j(), M + j());
      rect.lineTo(M + w + j(), M + h + j());
      rect.lineTo(M + j(), M + h + j());
      rect.closePath();
    }
    for (const [k, s0, d, n, L] of sides) {
      if (!torn.includes(k)) continue;
      const f = wander(r, L + 40),
        f2 = wander(r, L + 40),
        tilt = (r() - 0.5) * A * 1.2,
        O = [],
        I = [];
      for (let s = -18; s <= L + 18; s += 2) {
        const off = Math.max(1, A * 0.15 + f(s + 18) * A * 0.85 + tilt * (s / L - 0.5) + (r() - 0.5) * 1.6 + 1);
        const rim = 1.2 + Math.pow(f2(s + 18), 1.3) * (big ? 8 : 5.5);
        const x = M + s0[0] + d[0] * s,
          y = M + s0[1] + d[1] * s;
        O.push([x + n[0] * off, y + n[1] * off]);
        I.push([x + n[0] * (off + rim), y + n[1] * (off + rim)]);
        if (s > 0 && s < L && r() < 0.06) {
          const l = 0.6 + r() * 1.4,
            jj = (r() - 0.5) * 0.8;
          hairs.push([
            x + n[0] * off,
            y + n[1] * off,
            x + n[0] * (off - l) + d[0] * jj,
            y + n[1] * (off - l) + d[1] * jj
          ]);
        }
      }
      const band = pts => {
        const q = new Path2D();
        q.moveTo(...pts[0]);
        for (const pt of pts) q.lineTo(...pt);
        const a = pts[pts.length - 1],
          b = pts[0];
        q.lineTo(a[0] + n[0] * far, a[1] + n[1] * far);
        q.lineTo(b[0] + n[0] * far, b[1] + n[1] * far);
        q.closePath();
        return q;
      };
      outerSet.push(band(O));
      innerSet.push(band(I));
      const line = new Path2D();
      line.moveTo(...I[0]);
      for (const pt of I) line.lineTo(...pt);
      innerLines.push(line);
    }
    const clipTo = set => {
      g.clip(rect);
      for (const q of set) g.clip(q);
    };
    const base = o.tint
      ? [236, 227, 205]
      : [
          [230, 220, 196],
          [226, 216, 190],
          [233, 224, 202]
        ][o.seed % 3];

    /* the core showing along the rip: whiter, with fibres standing out of it */
    g.save();
    clipTo(outerSet);
    g.fillStyle = "rgb(247,244,236)";
    g.fillRect(0, 0, W, H);
    g.shadowColor = "rgba(90,70,40,.35)";
    g.shadowBlur = 2.5;
    g.strokeStyle = "rgba(200,190,170,.9)";
    g.lineWidth = 0.8;
    for (const q of innerLines) g.stroke(q);
    g.restore();
    g.save();
    g.clip(rect);
    g.strokeStyle = "rgba(246,242,232,.45)";
    g.lineWidth = 0.5;
    g.beginPath();
    for (const [a, b, c2, d2] of hairs) {
      g.moveTo(a, b);
      g.lineTo(c2, d2);
    }
    g.stroke();
    g.restore();

    /* the printed face */
    g.save();
    clipTo(innerSet);
    g.fillStyle = `rgb(${base})`;
    g.fillRect(0, 0, W, H);
    for (let i = 0, n = 4 + (((w * h) / 18000) | 0); i < n; i++) {
      // uneven ageing
      const x = r() * W,
        y = r() * H,
        rr = 20 + r() * (big ? 180 : 70),
        gr = g.createRadialGradient(x, y, 0, x, y, rr),
        a = 0.03 + r() * 0.06;
      gr.addColorStop(0, `rgba(150,108,55,${a})`);
      gr.addColorStop(1, "rgba(150,108,55,0)");
      g.fillStyle = gr;
      g.fillRect(x - rr, y - rr, rr * 2, rr * 2);
    }
    for (let i = 0, n = (r() < 0.5 ? 1 : 0) + (big ? 2 : 0); i < n; i++) {
      // foxing
      const x = M + r() * w,
        y = M + r() * h,
        rr = 2 + r() * 6;
      g.fillStyle = `rgba(140,90,40,${0.08 + r() * 0.1})`;
      g.beginPath();
      g.arc(x, y, rr, 0, 7);
      g.fill();
    }
    /* the rules, printed and worn away in places, and the margin */
    const rule = 25 + (o.seed % 3),
      y0 = M + (big ? 64 : 8 + ((o.seed * 7) % rule));
    for (let y = y0; y < H - 2; y += rule)
      for (let x = 0; x < W; x += 6) {
        const a = 0.2 + 0.14 * Math.sin(x * 0.013 + y * 0.7 + o.seed) + (r() - 0.5) * 0.08;
        g.fillStyle = `rgba(78,104,152,${Math.max(0, a)})`;
        g.fillRect(x, y, 6, 0.9);
      }
    if (o.margin) {
      const mx = M + (big ? 36 : 14);
      g.fillStyle = "rgba(182,64,52,.42)";
      g.fillRect(mx, 0, 1, H);
      g.fillStyle = "rgba(182,64,52,.18)";
      g.fillRect(mx + 3, 0, 0.8, H);
    }
    if (o.crease) {
      // a fold: a dark side and a lit side
      const x1 = M + w * (0.25 + r() * 0.2),
        x2 = M + w * (0.55 + r() * 0.25);
      g.strokeStyle = "rgba(90,60,30,.13)";
      g.lineWidth = 1.2;
      g.beginPath();
      g.moveTo(x1, 0);
      g.lineTo(x2, H);
      g.stroke();
      g.strokeStyle = "rgba(255,252,240,.22)";
      g.lineWidth = 1.4;
      g.beginPath();
      g.moveTo(x1 + 1.5, 0);
      g.lineTo(x2 + 1.5, H);
      g.stroke();
    }
    /* browning that creeps in from every edge */
    g.save();
    g.shadowColor = "rgba(120,74,26,.42)";
    g.shadowBlur = big ? 26 : 14;
    g.lineWidth = 6;
    g.strokeStyle = "rgba(120,74,26,.25)";
    g.stroke(rect);
    for (const q of innerLines) g.stroke(q);
    g.restore();
    /* a touch of light across it */
    const lg = g.createLinearGradient(0, 0, W, H);
    lg.addColorStop(0, "rgba(255,248,230,.10)");
    lg.addColorStop(1, "rgba(60,40,20,.10)");
    g.fillStyle = lg;
    g.fillRect(0, 0, W, H);
    g.restore();

    /* grain and fibres over all of it */
    /* The grain is the same plus-or-minus seven of brightness a pixel it always was, laid on from a tile made once
       (lighter adds the light half, the dark half is drawn over), not every pixel read back and written again: that
       took most of a scrap's time and froze a phone for half a second at a time (Ric, 2026-12-11: "it freezes to
       the point I click back and nothing happens"). The fibres are two strokes, not one each. */
    {
      const T = grain(),
        k = (o.seed * 37) % 256;
      g.save();
      clipTo(outerSet);
      g.setTransform(1, 0, 0, 1, -k, -k);
      g.globalCompositeOperation = "lighter";
      g.fillStyle = g.createPattern(T.up, "repeat");
      g.fillRect(k, k, c.width, c.height);
      g.globalCompositeOperation = "source-over";
      g.fillStyle = g.createPattern(T.dn, "repeat");
      g.fillRect(k, k, c.width, c.height);
      g.restore();
    }
    g.save();
    clipTo(outerSet);
    g.lineWidth = 0.5;
    const fd = new Path2D(),
      fl = new Path2D();
    for (let i = 0, n = ((w * h) / 220) | 0; i < n; i++) {
      const x = r() * W,
        y = r() * H,
        a = r() * Math.PI,
        l = 1.5 + r() * 4,
        f = r() < 0.5 ? fd : fl;
      f.moveTo(x, y);
      f.quadraticCurveTo(
        x + Math.cos(a) * l * 0.5 + (r() - 0.5),
        y + Math.sin(a) * l * 0.5 + (r() - 0.5),
        x + Math.cos(a) * l,
        y + Math.sin(a) * l
      );
    }
    g.strokeStyle = "rgba(110,80,40,.09)";
    g.stroke(fd);
    g.strokeStyle = "rgba(255,252,240,.14)";
    g.stroke(fl);
    g.restore();
    keep(key2, c);
  }
  /* the grain, once: a tile of light (added) and a tile of dark (laid over), plus or minus seven out of 255 */
  let GRAIN = null;
  function grain() {
    if (GRAIN) return GRAIN;
    const n = 256,
      mk = () => {
        const c = document.createElement("canvas");
        c.width = c.height = n;
        return c;
      },
      up = mk(),
      dn = mk();
    const a = up.getContext("2d").createImageData(n, n),
      b = dn.getContext("2d").createImageData(n, n),
      r = rnd(999);
    for (let i = 0; i < n * n; i++) {
      const v = (r() - 0.5) * 14,
        k = i * 4;
      if (v > 0) {
        a.data[k] = a.data[k + 1] = a.data[k + 2] = 255;
        a.data[k + 3] = Math.round(v);
      } else b.data[k + 3] = Math.round((-v / 220) * 255);
    }
    up.getContext("2d").putImageData(a, 0, 0);
    dn.getContext("2d").putImageData(b, 0, 0);
    return (GRAIN = { up, dn });
  }
  /* papers already drawn, by seed, kind and size: a scrap made again (the server list every few seconds, a page opened
     again) is copied, not drawn again. The last few dozen are kept. */
  const DRAWN = new Map();
  function keep(k, c) {
    const o = document.createElement("canvas");
    o.width = c.width;
    o.height = c.height;
    o.getContext("2d").drawImage(c, 0, 0);
    DRAWN.delete(k);
    DRAWN.set(k, o);
    while (DRAWN.size > 32) DRAWN.delete(DRAWN.keys().next().value);
  }
  /* the pencil ring, drawn to the scrap's own size so the line keeps its weight and can be drawn on by its length */
  function pen(el, seed) {
    const p = el.querySelector(":scope > .p"),
      w = p.offsetWidth - 12,
      h = p.offsetHeight - 10;
    if (w < 10 || h < 10) return;
    let svg = p.querySelector(":scope > .pen");
    if (svg && svg._k === w + "x" + h) return;
    if (!svg) {
      svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
      svg.setAttribute("class", "pen");
      svg.setAttribute("aria-hidden", "true");
      svg.innerHTML = "<path/>";
      p.append(svg);
    }
    svg._k = w + "x" + h;
    svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
    const r = rnd(seed),
      j = () => (r() - 0.5) * 4,
      path = svg.firstChild;
    path.setAttribute(
      "d",
      `M${5 + j()} ${6 + j()} L${w - 3 + j()} ${3 + j()} L${w - 2 + j()} ${h - 4 + j()} L${2 + j()} ${h - 3 + j()} L${3 + j()} ${2 + j()}`
    );
    const L = Math.ceil(path.getTotalLength ? path.getTotalLength() : 2 * (w + h)) + 2;
    path.style.strokeDasharray = L;
    path.style.strokeDashoffset = L;
    path.style.setProperty("--L", L);
  }
  /* Tape is stuck across the paper's real top edge (2026-12-20, Ric: "the tape doesnt line up right"). A torn top wanders
     up to 13 px in from the box, so a tape set by CSS alone hung in the air above the scrap: read where the paper starts
     under the tape's middle off the canvas just drawn and centre the tape on it. */
  function tape(el) {
    const p = el.querySelector(":scope > .p"),
      c = p && p.querySelector(":scope > canvas.paper");
    if (!c || !c.width) return;
    const g = c.getContext("2d"),
      k = c.width / (p.offsetWidth + 2 * M);
    for (const t of el.querySelectorAll(":scope > .tape")) {
      const x = Math.round((t.offsetLeft - p.offsetLeft + t.offsetWidth / 2 + M) * k);
      if (x < 0 || x >= c.width) continue;
      const col = g.getImageData(x, 0, 1, c.height).data;
      let y = 0;
      while (y < c.height && col[y * 4 + 3] < 128) y++;
      if (y >= c.height) continue;
      t.style.top = (p.offsetTop + y / k - M - t.offsetHeight / 2).toFixed(1) + "px";
    }
  }
  /* A scrap is drawn once its words are laid out and again whenever its size changes. `o` is its paper: seed, which
     sides are torn (t r b l), margin, crease, tint. Read from data-paper when not given. */
  const kept = new Map();
  const ro =
    typeof ResizeObserver === "function"
      ? new ResizeObserver(es => {
          for (const e of es) {
            const el = e.target.parentElement;
            if (kept.has(el)) {
              paper(el, kept.get(el));
              tape(el);
            }
          }
        })
      : null;
  function lay(el, o) {
    if (!el) return;
    o = o || el._paper || (el.dataset.paper ? JSON.parse(el.dataset.paper) : { seed: 1 });
    el._paper = o;
    if (!kept.has(el)) {
      kept.set(el, o);
      if (ro) ro.observe(el.querySelector(":scope > .p"));
    }
    try {
      paper(el, o);
      tape(el);
    } catch (e) {} // a canvas that won't draw leaves the words on the dark: never a broken menu
  }
  /* every scrap shown under `root` lays down again, one after another */
  function drop(root) {
    for (const el of root.querySelectorAll(".scrap.drop")) {
      el.classList.remove("drop");
      void el.offsetWidth;
      el.classList.add("drop");
    }
  }
  /* each scrap's shadow points away from the light, and stretches the further off the light is */
  /* Where each scrap is, measured all at once only after a scroll, a resize or every so often, never every frame: asking
     after the light had moved made the page lay itself out again each frame, which froze a phone (2026-12-11). A shadow
     is only set again when it changes, half a pixel at a time. */
  const centres = new WeakMap();
  let measured = 0;
  const remeasure = () => {
    measured = 0;
  };
  if (typeof addEventListener === "function") {
    addEventListener("scroll", remeasure, true);
    addEventListener("resize", remeasure);
  }
  function shadows(root, gx, gy) {
    const els = root.querySelectorAll(".scrap"),
      now = performance.now(),
      fresh = now - measured > 700;
    if (fresh) {
      measured = now;
      for (const el of els) {
        const b = el.getBoundingClientRect();
        centres.set(el, b.width ? [b.left + b.width / 2, b.top + b.height / 2] : null);
      }
    }
    for (const el of els) {
      let c = centres.get(el);
      if (c === undefined) {
        const b = el.getBoundingClientRect();
        c = b.width ? [b.left + b.width / 2, b.top + b.height / 2] : null;
        centres.set(el, c);
      }
      if (!c) continue;
      const dx = c[0] - gx,
        dy = c[1] - gy,
        d = Math.hypot(dx, dy) || 1,
        len = 3 + Math.min(9, d / 90);
      const sx = Math.round((dx / d) * len * 2) / 2 + "px",
        sy = Math.round(((dy / d) * len + 2) * 2) / 2 + "px";
      if (el._sx !== sx) {
        el._sx = sx;
        el.style.setProperty("--sx", sx);
      }
      if (el._sy !== sy) {
        el._sy = sy;
        el.style.setProperty("--sy", sy);
      }
    }
  }
  /* pencil marks: a stroke, tallies for how many are in, a ring round a swatch, an oval round a prize */
  function stroke(x1, y1, x2, y2, seed, w = 1.7) {
    const r = rnd(seed),
      mx = (x1 + x2) / 2 + (r() - 0.5) * 3,
      my = (y1 + y2) / 2 + (r() - 0.5) * 3;
    return `<path d="M${x1 + (r() - 0.5) * 2} ${y1 + (r() - 0.5) * 2} Q ${mx} ${my} ${x2 + (r() - 0.5) * 2} ${y2 + (r() - 0.5) * 2}" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" opacity=".88"/>`;
  }
  function tally(n, seed) {
    let s = "";
    for (let i = 0; i < Math.min(n, 4); i++) s += stroke(6 + i * 9, 3, 4 + i * 9, 26, seed + i);
    if (n >= 5) s += stroke(0, 21, 36, 7, seed + 9, 1.9);
    return `<svg viewBox="0 0 46 28" aria-hidden="true" style="color:#2b2724">${s}</svg>`;
  }
  function ring(seed) {
    const r = rnd(seed),
      pts = [];
    for (let k = 0; k <= 13; k++) {
      const a = (k / 12) * Math.PI * 2 - 0.4,
        rr = 16 + (r() - 0.5) * 3.2 + (k > 11 ? 2 : 0);
      pts.push(`${(20 + Math.cos(a) * rr).toFixed(1)} ${(20 + Math.sin(a) * rr * 0.9).toFixed(1)}`);
    }
    return `<svg viewBox="0 0 40 40" aria-hidden="true"><path d="M${pts.join(" L")}" fill="none" stroke="#2b2724" stroke-opacity=".85" stroke-width="1.4" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  function oval(seed) {
    const r = rnd(seed),
      pts = [];
    for (let k = 0; k <= 14; k++) {
      const a = (k / 13) * Math.PI * 2 - 0.5,
        w = 49 + (r() - 0.5) * 3 + (k > 12 ? 3 : 0),
        h = 18 + (r() - 0.5) * 3;
      pts.push(`${(50 + Math.cos(a) * w).toFixed(1)} ${(20 + Math.sin(a) * h).toFixed(1)}`);
    }
    return `<svg viewBox="0 0 100 40" preserveAspectRatio="none" aria-hidden="true"><path d="M${pts.join(" L")}" fill="none" stroke="#2b2724" stroke-opacity=".85" stroke-width="1.4" vector-effect="non-scaling-stroke" stroke-linejoin="round" stroke-linecap="round"/></svg>`;
  }
  root.CatacombsScraps = { rnd, lay, drop, shadows, stroke, tally, ring, oval };
})(typeof self !== "undefined" ? self : this);
