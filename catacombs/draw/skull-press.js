/* Pressing a skull in the Innocents' wall (Ric, 2026-12-24: "when you press a skull I want there to be a good animation").
   The skull itself goes back into the wall, down a dark socket cut to its own shape, the moment it is pressed. Then the
   answer comes: the right one grinds on in and stays; a wrong one is shoved back out past its neighbours, its jaw
   clacking, and the rattle runs out from it through every skull in the wall. The second wrong one is harder.
   One canvas laid over the wall's picture, drawn only while something moves. The skulls are lifted out of that picture by
   skull-cuts.js, and nothing is ever read back off a canvas, so it works from a file:// page too. With reduced motion (`still`) a skull only goes in and comes back. */
(function (root) {
  "use strict";
  const ACROSS = 13,
    HOLD = 240, // ms a skull is in before it can come back out: the rattle is heard at 250 (sounds.js)
    LOST = 3000, // no answer by then (a host gone quiet): it comes back out by itself
    DARK = "#140e08",
    DUST = ["#c1a56e", "#a18556", "#82673f", "#e6cf97"];
  const clamp = v => Math.max(0, Math.min(1, v)),
    out = v => 1 - (1 - clamp(v)) ** 3,
    mix = (a, b, v) => a + (b - a) * v,
    // open and shut once between two times
    clack = (t, a, b) => (t > a && t < b ? 1 : 0);

  /* How far in (1) or out (below 0) a skull is, how far its jaw hangs and how far it is knocked sideways, in the art's
     pixels, `t` ms after its answer; null once it is over. */
  const WAYS = {
    wrong(t, q) {
      if (t > (q.hard ? 560 : 430)) return null;
      const last = q.hard ? 430 : 310,
        d = t < 90 ? mix(q.from, -1, out(t / 90)) : t < last ? -1 : mix(-1, 0, clamp((t - last) / 90) ** 2),
        open = clack(t, 60, 130) + clack(t, 180, 250) + (q.hard ? clack(t, 300, 380) : 0);
      return { d, jaw: open * 4, x: q.jaw ? 0 : (open ? 1 : -1) * (t < last ? 1 : 0) };
    },
    right(t, q) {
      // three heaves and it is home, and there it stays
      const n = Math.min(2, Math.floor(t / 260)),
        v = out((t - n * 260) / 170),
        at = [q.from, 0.66, 0.84, 1];
      return { d: mix(at[n], at[n + 1], v), jaw: 0, x: v < 0.9 && t < 780 ? (Math.floor(t / 35) % 2 ? 0.5 : -0.5) : 0 };
    },
    // let go, with nothing said: too far off, or no answer
    back: (t, q) => (t > 180 ? null : { d: mix(q.from, 0, out(t / 180)), jaw: 0, x: 0 }),
    // a neighbour, when the rattle gets to it
    jolt(t, q) {
      if (t < 0) return { d: 0, jaw: 0, x: 0 };
      if (t > (q.hard ? 300 : 200)) return null;
      const s = Math.floor(t / 50) % 2 ? -1 : 1;
      return { d: 0, jaw: clack(t, 40, 110) * (q.hard ? 3 : 2), x: s * q.side * (q.hard ? 1.5 : 1) };
    }
  };

  function Press(bones, still = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches) {
    const cuts = root.CatacombsSkullCuts;
    if (!cuts || !bones || !bones.append) return null;
    const cv = document.createElement("canvas"),
      g = cv.getContext && cv.getContext("2d");
    if (!g) return null;
    const U = cuts.px,
      px = v => Math.ceil(v * U),
      art = new Image(),
      lifted = [],
      moving = new Map(),
      clock = () => performance.now();
    let dust = [],
      going = 0,
      last = 0;
    cv.className = "cr-press";
    cv.setAttribute("aria-hidden", "true");
    art.onload = () => {
      cv.width = art.naturalWidth;
      cv.height = art.naturalHeight;
      wake();
    };
    art.src = "draw/skull-wall-13.webp";
    bones.append(cv);
    bones.classList.add("live");

    /* A skull lifted out of the picture: itself, its shape filled dark, and the light in its socket. */
    function lift(i) {
      if (lifted[i]) return lifted[i];
      const [top, part, ...run] = cuts.skulls[i];
      let l = Infinity,
        r = 0;
      for (let q = 0; q < run.length; q += 2)
        if (run[q + 1]) {
          l = Math.min(l, run[q]);
          r = Math.max(r, run[q + 1]);
        }
      const x = px(l),
        y = px(top),
        w = px(r) - x,
        h = px(top + run.length / 2) - y;
      const sheet = paint => {
        const c = document.createElement("canvas");
        c.width = w;
        c.height = h;
        paint(c.getContext("2d"));
        return c;
      };
      const rows = f => {
        for (let q = 0; q < run.length; q += 2)
          if (run[q + 1]) {
            const x0 = px(run[q]),
              y0 = px(top + q / 2);
            f(x0, y0, px(run[q + 1]) - x0, px(top + q / 2 + 1) - y0);
          }
      };
      const shape = colour =>
        sheet(k => {
          k.fillStyle = colour;
          rows((a, b, c, d) => k.fillRect(a - x, b - y, c, d));
        });
      // what is left of the shape once it is moved `by` down its own socket: the lip's shadow, or the light on its foot
      const lip = (colour, by) =>
        sheet(k => {
          const s = shape(colour);
          k.drawImage(s, 0, 0);
          k.globalCompositeOperation = "destination-out";
          k.drawImage(s, 0, px(by));
        });
      return (lifted[i] = {
        x,
        y,
        w,
        h,
        jaw: part ? px(part) - y : 0,
        face: sheet(k => rows((a, b, c, d) => k.drawImage(art, a, b, c, d, a - x, b - y, c, d))),
        dark: shape(DARK),
        shade: [lip(DARK, 6), lip(DARK, 3)],
        foot: lip("#a18556", -1)
      });
    }

    function drawSkull(s, now) {
      const { d, jaw, x } = now,
        size = d > 0 ? 1 - 0.19 * d : 1 - 0.09 * d,
        w = s.w * size,
        h = s.h * size,
        left = s.x + (s.w - w) / 2 + Math.round(x * U),
        // it comes out a little low, as a thing nearer to you at eye level does, and goes in a little high
        top = s.y + (s.h - h) * (d > 0 ? 0.42 : 0.4);
      g.drawImage(s.dark, s.x, s.y);
      if (d < 0) {
        g.globalAlpha = 0.5;
        g.drawImage(s.dark, left, top + 3 * U, w, h);
        g.globalAlpha = 1;
      }
      if (jaw && s.jaw) {
        const cut = s.jaw * size,
          drop = Math.round(jaw * U);
        // the open mouth, then the jaw hanging, then the skull over both
        g.fillStyle = DARK;
        g.fillRect(left + w * 0.24, top + cut - U, w * 0.52, drop + 2 * U);
        g.drawImage(s.face, 0, s.jaw, s.w, s.h - s.jaw, left, top + cut + drop, w, h - cut);
        g.drawImage(s.face, 0, 0, s.w, s.jaw, left, top, w, cut);
      } else g.drawImage(s.face, left, top, w, h);
      if (d <= 0) return;
      g.globalAlpha = 0.68 * d;
      g.drawImage(s.dark, left, top, w, h);
      g.globalAlpha = Math.min(1, d * 1.2);
      for (const k of s.shade) g.drawImage(k, s.x, s.y);
      g.globalAlpha = 0.55 * Math.min(1, d * 1.5);
      g.drawImage(s.foot, s.x, s.y);
      g.globalAlpha = 1;
    }

    /* Bone dust knocked out from round a skull, in the art's own pixels. */
    function shed(s, n, wide = 1) {
      if (still) return;
      for (let q = 0; q < n && dust.length < 400; q++) {
        const a = Math.PI * (1 + Math.random()), // from round the crown
          c = Math.cos(a);
        dust.push({
          x: s.x + s.w / 2 + (c * s.w) / 2,
          y: s.y + s.h * 0.42 + Math.sin(a) * s.h * 0.42,
          vx: (c * 60 + (Math.random() - 0.5) * 50) * wide,
          vy: -30 * wide - Math.random() * 60 * wide,
          t: 0,
          life: 0.45 + Math.random() * 0.55,
          size: Math.random() < 0.25 ? 2 : 1,
          colour: DUST[Math.floor(Math.random() * DUST.length)]
        });
      }
    }

    function wake() {
      if (going || !cv.width) return;
      last = clock();
      going = requestAnimationFrame(tick);
    }
    function tick() {
      going = 0;
      if (!cv.isConnected) return moving.clear();
      const t = clock(),
        dt = Math.min(0.05, (t - last) / 1000);
      last = t;
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, cv.width, cv.height);
      g.imageSmoothingEnabled = false;
      let busy = false;
      const show = [];
      for (const [i, q] of moving) {
        const s = lift(i);
        let now;
        if (!q.way) {
          if (t - q.at > LOST) answer(i, null);
          // in, a touch too far, and held there until it is answered
          const v = (t - q.at) / 110;
          now = { d: v < 1 ? 0.62 * out(v) : mix(0.62, 0.5, clamp(v - 1)), jaw: 0, x: 0 };
          busy = true;
        } else if (t < q.when && q.way !== "jolt") {
          now = { d: q.from, jaw: 0, x: 0 };
          busy = true;
        } else {
          q.jaw = s.jaw;
          now = WAYS[q.way](t - q.when, q);
          if (q.way === "right") {
            const heave = Math.floor((t - q.when) / 260);
            if (heave < 3 && heave !== q.heave) {
              q.heave = heave;
              shed(s, 16 + heave * 8, 0.8);
            }
            if (t - q.when < 900) busy = true;
          } else if (q.way === "wrong" && !q.shed) {
            q.shed = true;
            shed(s, q.hard ? 40 : 24, 1.5);
          } else if (q.way === "jolt" && t > q.when && !q.shed) {
            q.shed = true;
            shed(s, q.hard ? 3 : 1, 0.5);
          }
          if (!now) {
            moving.delete(i);
            continue;
          }
          if (q.way !== "right") busy = true;
        }
        show.push([now.d, s, now]);
      }
      // whatever stands furthest out is drawn last
      show.sort((a, b) => b[0] - a[0]);
      for (const [, s, now] of show) drawSkull(s, now);
      dust = dust.filter(p => (p.t += dt) < p.life);
      for (const p of dust) {
        p.vy += 420 * dt;
        p.x += p.vx * dt;
        p.y += p.vy * dt;
        g.globalAlpha = Math.min(1, (1 - p.t / p.life) * 2);
        g.fillStyle = p.colour;
        const k = p.size * U;
        g.fillRect(Math.round(p.x / U) * U, Math.round(p.y / U) * U, k, k);
      }
      g.globalAlpha = 1;
      if (busy || dust.length) going = requestAnimationFrame(tick);
    }

    /* A skull is pressed. False while that one is still moving, so a double click is one try and not two. */
    function press(r, c) {
      const i = r * ACROSS + c,
        q = moving.get(i);
      if (q && q.way !== "jolt") return false;
      moving.set(i, { at: clock() });
      if (cv.width) shed(lift(i), 6, 0.6);
      wake();
      return true;
    }
    function answer(i, way, hard) {
      const q = moving.get(i);
      if (!q || q.way) return;
      const t = clock();
      Object.assign(q, { way: way || "back", when: Math.max(t, q.at + HOLD), from: 0.5, hard });
      if (still && way === "wrong") q.way = "back";
      if (q.way === "wrong") {
        const r = Math.floor(i / ACROSS),
          c = i % ACROSS;
        for (let k = 0; k < cuts.skulls.length; k++) {
          if (moving.has(k)) {
            if (moving.get(k).way !== "jolt") continue;
          }
          const far = Math.hypot((k % ACROSS) - c, (Math.floor(k / ACROSS) - r) * 1.5);
          moving.set(k, { way: "jolt", when: q.when + 40 + far * 38, hard, side: k % 2 ? 1 : -1 });
        }
      }
      wake();
    }
    return { press, answer: (r, c, way, hard) => answer(r * ACROSS + c, way, hard) };
  }
  Press.WAYS = WAYS;
  root.CatacombsSkullPress = Press;
})(typeof self === "object" ? self : globalThis);
