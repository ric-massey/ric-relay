/* Everybody's way through the quarry, on the summary page out with the crown (draw/crown.js `award`; Ric, 2026-12-20:
   "everyone can see where everyone traveled. like a strava map almost lol. and with the different colors"). It only ever
   shows once the crown is out: in the game nothing remembers a tunnel for you, so that you get lost (README, "Pitch black
   without a light"). The game and its mockup (docs/mockups/catacombs/complete.html, "The summary") run this same file.
   Drawing only: the journeys are the players' own (core.js `p.run`), handed in.
   CatacombsRouteMap.mount(el, { data, maps }) fills `el` and returns { stop }. `maps` is the folder holding the carried
   maps (map/floor-N.png); `data` is { secs, floors: [{ box, rings: [[x, y, no, "up"|"down"]] }], people: [{ name, me,
   ink, legs: [{ L, p: [x, y, t, ...] }], ends: [{ what, L, x, y, t }] }] }: leg points in tenths of a metre, ends in
   metres, times in seconds from the start. `ink` is the order they came down in (else the order of their first point).
   `floorsOf(F)` makes `floors` from map/floors.js. */
self.CatacombsRouteMap = (function () {
  "use strict";
  const PW = 860,
    PH = 620;
  /* A coloured pencil each, drawn as the carried map's own pencil is (draw/papers.js `stroke`: see-through, round,
     smoothed). Given in the order people joined and never handed on, so whoever joins after somebody leaves gets a new
     one (Ric, 2026-12-20: "we will need more colors in case if 5 people were playing and one leaves and another
     joins", then "we need to make up more colors"). Twelve, each well clear of the others and of the map's dark wall lines
     as they look laid on its paper (no graphite: Ric, same day, it read as one more wall when zoomed in): every pair at
     least 19 apart in CIE Lab, every one at least 30 from the walls. Red, blue, green, teal, violet, mustard, orange,
     rose, indigo, lime, magenta, slate. A thirteenth person and on draws the twelve again, dashed. */
  const INKS = [
      "#962a1e",
      "#2a4f93",
      "#2f6e3b",
      "#1b7a80",
      "#6a3a8a",
      "#b08a12",
      "#b26836",
      "#b4426f",
      "#3636b2",
      "#8da832",
      "#b236b2",
      "#5c7a99"
    ],
    PENCIL = 0.82,
    DASH = [8, 6];
  const dashed = n => n >= INKS.length;
  const LONG = 26; // seconds the whole game takes to draw itself
  let pics = null,
    from = null;
  const load = maps => {
    if (pics && from === maps) return pics;
    from = maps;
    return (pics = [1, 2, 3, 4].map(n => {
      const i = new Image();
      i.src = `${maps}floor-${n}.png`;
      return i;
    }));
  };
  const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
  const still = () => matchMedia("(prefers-reduced-motion:reduce)").matches;
  const clock = s => {
    const m = Math.round(s / 60),
      h = Math.floor(m / 60);
    return (h ? h + " h " : "") + (m % 60) + " min";
  };

  // metres to the 860 by 620 paper, as tools/build-map-images.py lays each floor on it
  function paper(R, L) {
    const b = R.floors[L].box,
      k = Math.min(PW / (b[2] - b[0]), PH / (b[3] - b[1])),
      x0 = (PW - (b[2] - b[0]) * k) / 2,
      y0 = (PH - (b[3] - b[1]) * k) / 2;
    return (x, y) => [x0 + (x - b[0]) * k, y0 + (y - b[1]) * k];
  }

  /* the four floors as the carried maps lay them out: their boxes from map/floors.js (floor 1 is its last), and the ways
     up and down with their numbers, as build-floors.mjs numbers them */
  function floorsOf(F) {
    const G = [F[3], F[0], F[1], F[2]];
    return G.map((g, L) => ({
      box: g.box,
      rings: [...g.ups.map(u => [...u, "up"]), ...(L ? g.downs : F[0].ups).map(d => [...d, "down"])]
    }));
  }

  function mount(el, { data: R, maps, me }) {
    const pics = load(maps),
      END = Math.max(1, R.secs != null ? R.secs : R.mins * 60),
      on = [0, 1, 2, 3].map(L => paper(R, L));
    // pencils go out in the order people came down, whatever order the list is in
    const first = p => (p.legs.length ? p.legs[0].p[2] : 1e9);
    const came = R.people
      .map((p, n) => [p.ink != null ? p.ink : first(p), n])
      .sort((a, b) => a[0] - b[0] || a[1] - b[1])
      .map(x => x[1]);
    const folk = R.people.map((p, n, _, k = came.indexOf(n)) => ({
      ...p,
      ink: INKS[k % INKS.length],
      dash: dashed(k),
      a: (n / R.people.length) * Math.PI * 2,
      legs: p.legs.map(l => {
        const q = [];
        for (let i = 0; i < l.p.length; i += 3) q.push([...on[l.L](l.p[i] / 10, l.p[i + 1] / 10), l.p[i + 2]]);
        return { L: l.L, q };
      }),
      ends: p.ends.map(e => ({ ...e, at: on[e.L](e.x, e.y) }))
    }));
    const mine = folk.find(p => p.me) || folk.find(p => p.name === me) || folk[0];
    let t = still() ? END : 0,
      playing = !still(),
      follow = true,
      floor = 0,
      pin = null,
      hover = null,
      raf = 0,
      last = 0,
      dead = false;

    /* printed as a plate of the register, held in by black corners like the photograph on the list (the Guide's
       `.cg-print`), with the floors as its tabs and the people as its key */
    el.innerHTML = `<div class="rm">
      <p class="rm-floors"><span class="rm-fl">Floor</span>${[0, 1, 2, 3].map(L => `<button data-f="${L}" aria-label="Floor ${L + 1}"><span class="rm-w">Floor </span>${L + 1}</button>`).join("")}<i class="rm-gap"></i><button class="rm-whole" disabled>Whole floor</button></p>
      <figure class="rm-plate"><div class="rm-print"><canvas class="rm-big" tabindex="0" role="img"></canvas><i class="pc tl"></i><i class="pc tr"></i><i class="pc bl"></i><i class="pc br"></i></div>
        <figcaption></figcaption></figure>
      <div class="rm-time"><button class="rm-play"></button><input type="range" min="0" max="${END}" step="1" aria-label="Time underground"><span class="rm-clock"></span></div>
      <ul class="rm-who">${folk.map((p, n) => `<li><button data-n="${n}" aria-pressed="false"><svg viewBox="0 0 34 12" aria-hidden="true"><path d="M2 8C8 1 12 12 18 6S28 3 32 5" stroke="${p.ink}" stroke-opacity="${PENCIL}"${p.dash ? ' stroke-dasharray="5 4"' : ""}/></svg><span class="rm-name">${esc(p.name)}</span></button></li>`).join("")}</ul></div>`;
    const $ = s => el.querySelector(s),
      big = $(".rm-big"),
      bar = $("input"),
      play = $(".rm-play");

    /* ---- the view: opens on the part of the floor anybody walked, and can be dragged and zoomed ---- */
    const fit = L => {
      let a = 1e9,
        b = 1e9,
        c = -1e9,
        d = -1e9;
      for (const p of folk)
        for (const l of p.legs)
          if (l.L === L)
            for (const [x, y] of l.q) {
              a = Math.min(a, x);
              b = Math.min(b, y);
              c = Math.max(c, x);
              d = Math.max(d, y);
            }
      if (c < a) return { k: 1, x: PW / 2, y: PH / 2 };
      const k = Math.max(1, Math.min(2.4, PW / (c - a + 90), PH / (d - b + 90)));
      return hold({ k, x: (a + c) / 2, y: (b + d) / 2 });
    };
    const hold = v => {
      v.k = Math.max(1, Math.min(7, v.k));
      const w = PW / v.k / 2,
        h = PH / v.k / 2;
      v.x = Math.max(w, Math.min(PW - w, v.x));
      v.y = Math.max(h, Math.min(PH - h, v.y));
      return v;
    };
    const views = [0, 1, 2, 3].map(fit);

    const size = c => {
      const b = c.getBoundingClientRect(),
        r = Math.min(3, devicePixelRatio || 1),
        w = Math.round(b.width * r),
        h = Math.round(b.height * r);
      if (c.width !== w || c.height !== h) {
        c.width = w;
        c.height = h;
      }
      return { g: c.getContext("2d"), w: b.width, h: b.height, r };
    };
    const spot = (q, t) => {
      let a = 0,
        b = q.length - 1;
      while (b - a > 1) {
        const m = (a + b) >> 1;
        if (q[m][2] <= t) a = m;
        else b = m;
      }
      const [A, B] = [q[a], q[b]],
        u = Math.max(0, Math.min(1, (t - A[2]) / (B[2] - A[2] || 1)));
      return [a, A[0] + (B[0] - A[0]) * u, A[1] + (B[1] - A[1]) * u];
    };

    function draw(c, L, v, main) {
      const { g, w, h, r } = size(c);
      if (!w) return;
      const k = (w / PW) * v.k,
        X = x => (x - v.x) * k + w / 2,
        Y = y => (y - v.y) * k + h / 2,
        who = hover != null ? hover : pin;
      g.setTransform(r, 0, 0, r, 0, 0);
      g.imageSmoothingQuality = "high";
      g.fillStyle = "#cdbf9b";
      g.fillRect(0, 0, w, h);
      g.imageSmoothingEnabled = true;
      if (pics[L].complete && pics[L].naturalWidth) g.drawImage(pics[L], X(0), Y(0), PW * k, PH * k);
      g.lineJoin = g.lineCap = "round";
      const thick = main ? Math.min(3.6, 2.2 + v.k * 0.3) * (w < 500 ? 0.85 : 1) : 1.5,
        side = main ? thick * 0.6 : 0.4;
      // whoever is picked goes on top, then you, then the rest
      const order = folk
        .map((p, n) => n)
        .sort((a, b) => (a === who) - (b === who) || (folk[a] === mine) - (folk[b] === mine));
      const heads = [];
      for (const n of order) {
        const p = folk[n],
          faint = who != null && who !== n,
          ox = Math.cos(p.a) * side,
          oy = Math.sin(p.a) * side; // each a hair aside, so walking together shows every ink
        g.globalAlpha = faint ? 0.16 : 1;
        for (const l of p.legs) {
          if (l.L !== L || l.q[0][2] > t) continue;
          const [i, hx, hy] = spot(l.q, t);
          // smoothed through the middles, as the pencil is
          const pts = [...l.q.slice(0, i + 1).map(q => [X(q[0]) + ox, Y(q[1]) + oy]), [X(hx) + ox, Y(hy) + oy]];
          g.beginPath();
          g.moveTo(...pts[0]);
          for (let j = 1; j + 1 < pts.length; j++)
            g.quadraticCurveTo(...pts[j], (pts[j][0] + pts[j + 1][0]) / 2, (pts[j][1] + pts[j + 1][1]) / 2);
          g.lineTo(...pts.at(-1));
          g.globalAlpha = (faint ? 0.16 : 1) * PENCIL; // laid over, not multiplied: a tunnel walked by four would multiply to black
          g.strokeStyle = p.ink;
          g.lineWidth = thick;
          g.setLineDash(p.dash ? DASH.map(x => x * (main ? 1 : 0.5)) : []);
          g.stroke();
          g.setLineDash([]);
          if (t < END && t <= l.q.at(-1)[2] + 1) heads.push([p, X(hx) + ox, Y(hy) + oy, faint]);
        }
      }
      g.globalAlpha = 1;
      if (!main) {
        for (const [p, x, y] of heads) {
          g.fillStyle = p.ink;
          g.beginPath();
          g.arc(x, y, 2.6, 0, 7);
          g.fill();
        }
        return;
      }
      // the ways up and down, numbered as on the carried map
      g.textAlign = "center";
      g.textBaseline = "middle";
      for (const [x, y, no, way] of R.floors[L].rings) {
        const [a, b] = on[L](x, y),
          ink = way === "up" ? "#5f1812" : "#1e3a5a";
        g.beginPath();
        g.arc(X(a), Y(b), 8.5, 0, 7);
        g.fillStyle = "#efe5c8";
        g.fill();
        g.strokeStyle = ink;
        g.lineWidth = 1.8;
        g.stroke();
        g.fillStyle = ink;
        g.font = '11px "Jacques Francois",Georgia,serif';
        g.fillText(no, X(a), Y(b) + 0.5);
      }
      // no crown on the map where it was lifted (Ric, 2026-12-20: "we dont need the crown on there"): the lines and the marks only
      const words = (s, x, y, ink, px) => {
        g.font = `${px}px "Reenie Beanie","Segoe Print",cursive`;
        g.textAlign = x > w - 90 ? "right" : "left";
        const a = x + (x > w - 90 ? -11 : 11);
        g.lineWidth = 3;
        g.strokeStyle = "rgba(236,226,196,.7)";
        g.strokeText(s, a, y);
        g.fillStyle = ink;
        g.fillText(s, a, y);
      };
      for (const n of order)
        for (const e of folk[n].ends)
          if (e.L === L && e.t <= t) {
            const x = X(e.at[0]),
              y = Y(e.at[1]),
              p = folk[n];
            g.globalAlpha = who != null && who !== n ? 0.2 : 1;
            for (const [c2, lw] of [[p.ink, 2.8]]) {
              g.strokeStyle = c2;
              g.lineWidth = lw;
              g.beginPath();
              if (e.what === "died") {
                g.moveTo(x - 6, y - 6);
                g.lineTo(x + 6, y + 6);
                g.moveTo(x + 6, y - 6);
                g.lineTo(x - 6, y + 6);
              } else {
                g.moveTo(x, y - 7);
                g.lineTo(x, y + 7);
              }
              g.stroke();
            }
            words(`${p.name} ${e.what}`, x, y, p.ink, 24);
          }
      g.globalAlpha = 1;
      for (const [p, x, y, faint] of heads) {
        if (faint) continue;
        g.fillStyle = p.ink;
        g.beginPath();
        g.arc(x, y, 4, 0, 7);
        g.fill();
        words(p.name, x, y, p.ink, 25);
      }
    }

    function paint() {
      if (follow && mine) {
        const l = mine.legs.filter(l => l.q[0][2] <= t).at(-1);
        floor = l ? l.L : 0;
      }
      draw(big, floor, views[floor], true);
      for (const b of el.querySelectorAll("[data-f]")) b.setAttribute("aria-pressed", +b.dataset.f === floor);
      const went = folk.filter(p => p.legs.some(l => l.L === floor)).map(p => p.name);
      $("figcaption").textContent =
        `Pl. II.  Floor ${floor + 1}, ${went.length ? "walked by " + (went.length > 1 ? went.slice(0, -1).join(", ") + " and " + went.at(-1) : went[0]) : "where nobody went"}.`;
      big.setAttribute("aria-label", `Floor ${floor + 1}, with the way each of you walked`);
      bar.value = t;
      bar.setAttribute("aria-valuetext", clock(t));
      $(".rm-clock").textContent = clock(t);
      play.textContent = playing ? "Pause" : t >= END ? "Watch it again" : "Play";
      const v = views[floor];
      $(".rm-whole").disabled = v.k <= 1.001;
      bar.style.setProperty("--n", Math.round((t / END) * 10));
      for (const b of el.querySelectorAll("[data-n]")) b.setAttribute("aria-pressed", +b.dataset.n === pin);
    }
    function step(now) {
      raf = 0;
      if (dead) return;
      if (playing) {
        t = Math.min(END, t + (Math.min(80, now - (last || now)) / 1000) * (END / LONG));
        if (t >= END) playing = false;
      }
      last = now;
      paint();
      if (playing) raf = requestAnimationFrame(step);
    }
    const go = () => {
      if (!raf && !dead) {
        last = 0;
        raf = requestAnimationFrame(step);
      }
    };

    play.onclick = () => {
      if (!playing && t >= END) {
        t = 0;
        follow = true;
      }
      playing = !playing;
      go();
    };
    bar.oninput = () => {
      playing = false;
      t = +bar.value;
      go();
    };
    for (const b of el.querySelectorAll("[data-f]"))
      b.onclick = () => {
        floor = +b.dataset.f;
        follow = false;
        go();
      };
    for (const b of el.querySelectorAll("[data-n]")) {
      const n = +b.dataset.n;
      b.onclick = () => {
        pin = pin === n ? null : n;
        hover = null;
        go();
      };
      b.onpointerenter = e => {
        if (e.pointerType === "mouse") {
          hover = n;
          go();
        }
      };
      b.onpointerleave = () => {
        hover = null;
        go();
      };
    }
    $(".rm-whole").onclick = () => {
      views[floor] = { k: 1, x: PW / 2, y: PH / 2 };
      go();
    };

    // zoom about a point on the canvas, the paper under it staying put
    function zoom(by, cx, cy) {
      const b = big.getBoundingClientRect(),
        v = views[floor],
        k0 = (b.width / PW) * v.k,
        px = v.x + (cx - b.left - b.width / 2) / k0,
        py = v.y + (cy - b.top - b.height / 2) / k0;
      v.k = Math.max(1, Math.min(7, v.k * by));
      const k1 = (b.width / PW) * v.k;
      v.x = px - (cx - b.left - b.width / 2) / k1;
      v.y = py - (cy - b.top - b.height / 2) / k1;
      hold(v);
      go();
    }
    big.addEventListener(
      "wheel",
      e => {
        e.preventDefault();
        zoom(Math.exp(-e.deltaY * 0.0016), e.clientX, e.clientY);
      },
      { passive: false }
    );
    const P = new Map();
    big.onpointerdown = e => {
      P.set(e.pointerId, [e.clientX, e.clientY]);
      try {
        big.setPointerCapture(e.pointerId);
      } catch (_) {}
    };
    big.onpointermove = e => {
      const was = P.get(e.pointerId);
      if (!was) return;
      const others = [...P].filter(([id]) => id !== e.pointerId).map(x => x[1]),
        v = views[floor],
        k = (big.getBoundingClientRect().width / PW) * v.k;
      const share = others.length ? 2 : 1;
      v.x -= (e.clientX - was[0]) / k / share;
      v.y -= (e.clientY - was[1]) / k / share;
      hold(v);
      if (others.length) {
        const o = others[0],
          d0 = Math.hypot(was[0] - o[0], was[1] - o[1]),
          d1 = Math.hypot(e.clientX - o[0], e.clientY - o[1]);
        if (d0 > 10) zoom(d1 / d0, (e.clientX + o[0]) / 2, (e.clientY + o[1]) / 2);
      }
      P.set(e.pointerId, [e.clientX, e.clientY]);
      go();
    };
    big.onpointerup = big.onpointercancel = e => P.delete(e.pointerId);
    big.onkeydown = e => {
      const b = big.getBoundingClientRect(),
        v = views[floor],
        m = 60 / v.k,
        K = { ArrowLeft: [-m, 0], ArrowRight: [m, 0], ArrowUp: [0, -m], ArrowDown: [0, m] }[e.key];
      if (K) {
        v.x += K[0];
        v.y += K[1];
        hold(v);
        go();
      } else if (e.key === "+" || e.key === "=" || e.key === "-")
        zoom(e.key === "-" ? 0.8 : 1.25, b.left + b.width / 2, b.top + b.height / 2);
      else return;
      e.preventDefault();
    };
    for (const i of pics) if (!i.complete) i.addEventListener("load", go, { once: true });
    if (document.fonts) document.fonts.load('25px "Reenie Beanie"').then(go, () => {});
    const eye = new ResizeObserver(go);
    eye.observe(big);
    go();
    return {
      stop() {
        dead = true;
        cancelAnimationFrame(raf);
        eye.disconnect();
      }
    };
  }
  return { mount, floorsOf, INKS };
})();
