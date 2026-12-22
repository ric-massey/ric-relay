/* The tutorial mockup, after page/loop.js: a house on the first floor's ground and its cellar on the second's, dug far off
   every map, and the steps of the lesson. It drives the game's own rules from outside and changes none of them.
   catacombs/docs/TUTORIAL.md is the plan. Shares the page's scope (world, state, papers, act, kn, touch, view, go...). */
"use strict";
(() => {
  const T = self.TUT,
    G = self.CatacombsGround,
    X0 = 680, // a dry patch: nothing for the house to splash in (core.js `floorAt`)
    Y0 = 628,
    X = x => X0 + x,
    Y = y => Y0 + y;
  const box = (x, y, x0, y0, x1, y1) => {
    // how far inside a box: positive inside, negative out
    const a = Math.min(x - x0, x1 - x),
      b = Math.min(y - y0, y1 - y);
    return a > 0 && b > 0 ? Math.min(a, b) : -Math.hypot(Math.max(0, -a), Math.max(0, -b));
  };

  /* ---- the plan of both floors, in metres from the house's north-west corner; the hatch and the ladder are one spot ---- */
  const HATCH = [8.35, 3.45],
    CHEST = [-10.2, 5],
    THINGS = [
      // [level, what, x, y, turn, half-length, half-width] : with a size, it is solid and low, so you see over it
      [0, "bed", 1.15, 0.85, 0, 1, 0.65],
      [0, "stand", 0.4, 1.85, 0, 0.21, 0.19],
      [0, "wardrobe", 1.1, 3.3, 0, 0.62, 0.27],
      [0, "rug", 2.75, 2.2, 0],
      [0, "window", 3.1, 0.95, 0],
      [0, "counter", 7.2, 0.32, 0, 1.33, 0.28],
      [0, "ktable", 6.85, 2.35, 0, 0.65, 0.39],
      [0, "kchair", 6.5, 3.05, 0, 0.2, 0.2],
      [0, "kchair", 7.85, 2.3, 0, 0.2, 0.2],
      [0, "window", 5.7, 1.5, 0],
      [1, "trash", 3.4, 1.0, 0.4],
      [1, "crate", 0.6, 0.62, 0.15, 0.32, 0.32, 11],
      [1, "bucket", 6.0, 8.9, 0],
      [1, "barrel", 1.8, 9.35, 0, 0.3, 0.3, 11],
      [1, "barrel", -5.55, 3.35, 0, 0.3, 0.3, 11],
      [1, "barrel", -5.5, 6.65, 0, 0.3, 0.3, 11],
      [1, "barrel", -6.05, 3.95, 0, 0.3, 0.3, 11],
      [1, "rubble", 5.4, 5.2, 1],
      [1, "bones", -4.9, 8.7, 2],
      [1, "bottles", 4.1, 9.3, 0],
      [1, "chest", ...CHEST, 0, 0.28, 0.45, 11]
    ],
    LIT = { ladder: 1 };
  const plan = [
    (x, y) => Math.max(box(x, y, 0, 0, 4.2, 3.6), box(x, y, 3.3, 1.3, 5.6, 2.4), box(x, y, 4.6, 0, 9.4, 4.6)),
    (x, y) => {
      const u = x + 0.1 * Math.sin(y * 1.9 + x) + 0.05 * Math.sin(y * 5.3),
        v = y + 0.1 * Math.sin(x * 1.7 + 2) + 0.05 * Math.sin(x * 4.7);
      const ring = Math.min(box(u, v, -6, 0, 6.6, 10), -box(u, v, -4.1, 1.95, 4.75, 8.05));
      return Math.max(ring, box(u, v, 5.4, 2.7, 9.6, 5.1), box(u, v, -8.4, 4.35, -4.9, 5.65), box(u, v, -11, 3, -7.4, 7));
    }
  ];
  const solids = THINGS.filter(t => t[5]);
  const PC = [
    (x, y) => 4,
    (x, y) => (x > 5.1 ? 4 : x < -4.4 && x > -7.4 ? 5 : x < -7.4 ? 3 : 1) // blocks by the ladder, rock, a wall of bones at the far end
  ];
  for (const L of [0, 1]) {
    const l = world.levels[L],
      cell = l.cell,
      { C, PAD, N, FAR } = G,
      mine = solids.filter(t => t[0] === L);
    const c0 = Math.floor(X(-26) / cell / C),
      c1 = Math.floor(X(26) / cell / C),
      d0 = Math.floor(Y(-26) / cell / C),
      d1 = Math.floor(Y(30) / cell / C);
    for (let cj = d0; cj <= d1; cj++)
      for (let ci = c0; ci <= c1; ci++) {
        const f = new Float32Array(N * N),
          kind = new Uint8Array(N * N),
          neck = new Uint8Array(N * N);
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const x = (i + ci * C - PAD + 0.5) * cell - X0,
              y = (j + cj * C - PAD + 0.5) * cell - Y0;
            let d = plan[L](x, y),
              k = d < 0.06 ? PC[L](x, y) : 0;
            for (const t of mine) {
              const e = -box(x, y, t[2] - t[5], t[3] - t[6], t[2] + t[5], t[3] + t[6]);
              if (e < d) {
                d = Math.max(e, -0.45); // past 62 cm in, the shader draws nothing
                if (e < 0.06) k = t[7] || 12;
              }
            }
            f[j * N + i] = Math.max(-FAR, Math.min(FAR, d));
            kind[j * N + i] = k;
          }
        l.put(ci, cj, { f, kind, neck }, l.version);
      }
    /* what lies there: mine, and nothing of the seed's */
    const here = (x, y) => Math.abs(x - X0) < 60 && Math.abs(y - Y0) < 60;
    const props = THINGS.filter(t => t[0] === L).map((t, i) => {
      const real = t[7] || !t[5];
      const o = l.Q.make1 && G.PROPS && G.PROPS[t[1]] ? l.Q.make1(t[1], X(t[2]), Y(t[3]), t[4], `tut:${L}:${i}`, 0.37 + i * 0.07) : null;
      const SEARCH = ["trash", "crate", "barrel", "bucket", "chest"];
      return {
        kind: "prop",
        ...(o || {
          what: t[1],
          x: X(t[2]),
          y: Y(t[3]),
          a: t[4],
          k: t[7] || (t[5] ? 12 : 0),
          R: Math.max(t[5] || 0.9, t[6] || 0.9) + 0.2,
          id: `tut:${L}:${i}`,
          level: L,
          s: (0.37 + i * 0.17) % 1,
          search: real && SEARCH.includes(t[1]) ? t[1] : undefined
        })
      };
    });
    props.push({ kind: "well", id: "tut:w" + L, x: X(HATCH[0]), y: Y(HATCH[1]), to: 1 - L, down: L === 0, sheet: false });
    const wrap = (n, f) => {
      const was = l[n];
      if (was) l[n] = (x, y, ...r) => (here(x, y) ? f(x, y, ...r) : was(x, y, ...r));
    };
    wrap("around", (x, y, r) => props.filter(o => (o.what !== "mypack" || !T.packed) && Math.hypot(o.x - x, o.y - y) < r + (o.R || 0)));
    wrap("crossings", () => []);
    wrap("known", () => false);
    wrap("low", () => false);
    wrap("tight", () => false);
    if (l.Q.heaps) {
      const heaps = l.Q.heaps; // the crawls' heaps of bone, by the seed's own grid
      l.Q.heaps = (i, j) => (here(i * l.Q.G, j * l.Q.G) ? [] : heaps(i, j));
    }
    T["props" + L] = props;
  }
  T.props0.push({ kind: "prop", what: "mypack", x: X(5.0), y: Y(3.1), a: 0, k: 0, R: 0.4, id: "tut:pack", level: 0, s: 0.5 });

  /* ---- the world, held to the lesson ---- */
  let on = false,
    served = false, // up from the cellar and practising with servers (below)
    frozen = false,
    step = null,
    at0 = 0, // the world's time when this step began
    foe = null;
  const me = () => world.me,
    near = (x, y, r) => Math.hypot(me().x - X(x), me().y - Y(y)) < r;
  const real = { tick: world.tick, near: world.nearby, block: world.block, off: world.offMap, mobs: world.mobs.tick, use: DO.use };
  world.offMap = p => (on && !served ? false : real.off(p));
  world.block = (...a) => (on && !served ? { tg: 0, wet: 0, old: 0.4, floor: 0 } : real.block(...a));
  const packHere = p => !T.packed && p.level === 0 && Math.hypot(p.x - X(5.0), p.y - Y(3.1)) < 1.1;
  world.nearby = (p, r) => (on && !served && frozen ? null : on && !served && packHere(p) ? { kind: "item", what: "mypack", x: X(5), y: Y(3.1) } : real.near(p, r));
  NAMES.mypack = "backpack";
  NAMES.slip = "note";
  DO.use = p => {
    if (!on || served) return real.use(p);
    if (frozen) return null; // a climb begun now would never end, and nothing opens on a ladder
    if (packHere(p) && !p.climb) {
      T.packed = true;
      wear(p);
      Sounds.play("pack-open");
      buttons();
      return "took";
    }
    const o = real.near(p);
    if (o && o.kind === "well" && o.down && !has("slip") && !T.jump) {
      say(T.packed ? "Take the note first." : "Take the backpack first.", 2.5);
      return null;
    }
    if (o && o.kind === "well" && !o.down && step && step.id !== "back") {
      say(p.arm ? "Not yet." : "Not without what's in the chest.", 2.5); // the lesson down here needs him down here
      return null;
    }
    return real.use(p);
  };
  /* his light, chalk and books are in the backpack, so not before he has it */
  const unpacked = () => on && !served && !T.packed && (say("Your backpack is in the kitchen.", 2.5), true);
  for (const n of ["toggle", "chalk"]) {
    const was = DO[n];
    DO[n] = (...a) => (unpacked() ? null : was(...a));
  }
  const openPaper = papers.open;
  papers.open = (w, ...a) => (w && unpacked() ? undefined : openPaper(w, ...a));
  const lightOf = world.lightOf;
  world.lightOf = p => (served ? lightOf(p) : on && p && papers.showing && p.level === 0 ? 1 : on && step && step.id === "cells" && papers.showing ? 0.3 : lightOf(p)); // a pack is opened by daylight up here, and the first dead battery is not a fumble in the pitch dark
  const has = w => me().bag.some(t => t.what === w);
  /* without a pack: his arms through one strap in his coat's own colours, till the real one is on his back */
  const looks0 = [0, 0, 0];
  function wear(p) {
    p.satchel = !T.packed;
    p.dress = T.packed ? looks0.slice() : [0, 7, 0];
  }

  /* the lines about where the real tunnels have got to are not about this cellar */
  const take = world.take;
  world.take = () => take().filter(e => !on || e.type !== "first");

  /* The skeleton. The rules' own (mobs.js `tickBone`) with the same numbers, its walk worked out on this floor alone; the
     rest of the cast is left asleep. It never takes the last of him: nobody dies in the lesson. */
  const W = world.mobs.MOBS.walls;
  function way(l, x, y, gx, gy) {
    const c = 0.3,
      w = 70,
      h = 44,
      ox = X(-12),
      oy = Y(-1),
      I = v => Math.max(0, Math.min(w - 1, Math.floor((v - ox) / c))),
      J = v => Math.max(0, Math.min(h - 1, Math.floor((v - oy) / c)));
    const from = new Int32Array(w * h).fill(-1),
      start = J(gy) * w + I(gx),
      goal = J(y) * w + I(x),
      q = [start];
    from[start] = start; // worked back from him, so each cell knows the next step toward him
    for (let n = 0; n < q.length && from[goal] < 0; n++) {
      const i = q[n] % w,
        j = (q[n] / w) | 0;
      for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]) {
        const u = i + a,
          v = j + b,
          k = v * w + u;
        if (u < 0 || v < 0 || u >= w || v >= h || from[k] >= 0) continue;
        if (l.dist(ox + (u + 0.5) * c, oy + (v + 0.5) * c) < 0.24) continue;
        from[k] = q[n];
        q.push(k);
      }
    }
    if (from[goal] < 0) return null;
    let k = goal;
    for (let n = 0; n < 2 && k !== start; n++) k = from[k];
    return k === start ? [gx, gy] : [ox + ((k % w) + 0.5) * c, oy + (((k / w) | 0) + 0.5) * c];
  }
  function stalk(b, dt) {
    const p = me(),
      l = world.levels[1];
    b.t += dt;
    b.rest = Math.max(0, b.rest - dt);
    if (b.phase === "dead") return;
    if (b.phase === "out") return void (b.t > 1 && Object.assign(b, { phase: "walk", t: 0 }));
    if (b.phase === "down") return void (b.t > W.down && Object.assign(b, { phase: "walk", t: 0 }));
    if (p.level !== 1) return;
    const d = Math.hypot(p.x - b.x, p.y - b.y);
    if (b.halt > 0) return void (b.halt -= dt);
    b.think -= dt;
    if (b.think <= 0) {
      b.think = 0.25;
      b.g = d < 1 ? [p.x, p.y] : way(l, b.x, b.y, p.x, p.y);
    }
    if (b.g && d > 0.45) {
      const L = Math.hypot(b.g[0] - b.x, b.g[1] - b.y) || 1,
        s = Math.min(L, W.slower * world.topSpeed(p) * dt),
        q = world.settle(l, b.x + ((b.g[0] - b.x) / L) * s, b.y + ((b.g[1] - b.y) / L) * s, 0.2);
      if (q) {
        b.gait += Math.hypot(q[0] - b.x, q[1] - b.y);
        b.dir = Math.atan2(b.g[1] - b.y, b.g[0] - b.x);
        [b.x, b.y] = q;
      }
    }
    if (d < 0.6 && !b.rest && !p.climb) {
      b.rest = W.rest;
      b.halt = W.halt;
      if (p.hp - W.harm < 0.35) {
        // the last of him: it falls apart instead, and the kit is offered again (`low`)
        Object.assign(b, { phase: "down", t: 0 });
        Sounds.play("rattle");
        T.low = true;
        return;
      }
      world.hurt(p, W.harm, Math.atan2(p.y - b.y, p.x - b.x), "walls");
      T.hits = (T.hits || 0) + 1;
    }
  }
  world.mobs.tick = dt => {
    if (!on) return real.mobs(dt);
    for (const b of world.mobs.state.bones) stalk(b, dt);
  };
  function raise() {
    // in the light, where he is already looking (`wait` holds until there is room): turning him does not last, the mouse
    // or the keys turn him straight back
    const p = me(),
      l = world.levels[1];
    let a = p.look,
      far = 0;
    for (const o of [0, 0.15, -0.15, 0.3, -0.3]) {
      const r = l.ray(p.x, p.y, p.look + o, 3.2);
      if (r > far + 0.3) [far, a] = [r, p.look + o];
    }
    const d = Math.max(0.7, Math.min(2, far - 0.4)),
      q = world.settle(l, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0.28) || [p.x + Math.cos(a) * d, p.y + Math.sin(a) * d];
    foe = { level: 1, key: "tut", x: q[0], y: q[1], hx: q[0], hy: q[1], dir: a + Math.PI, phase: "walk", t: 0, rest: 0, halt: 0, path: [], think: 0, gait: 0, s: 0.4 };
    world.mobs.state.bones.push(foe);
    Sounds.play("rattle");
  }
  const fill = (what, slots) => {
    const o = T.props1.find(q => q.what === what && !q.filled);
    o.filled = true;
    const b = world.box(o);
    b.slots = slots.map(s => s && { id: "tut" + (T.n = (T.n || 0) + 1), ...s });
  };

  /* ---- the words: a scrap of paper with room on it, where the screen is empty. The keys are the player's own. ---- */
  const key = a => (padActive() ? padName(a) || kn(a) : kn(a)),
    press = (a, tap) => (touch ? `Tap ${tap}` : `Press ${key(a)}`);
  const picks = () => (touch ? "Tap" : padActive() ? "Select" : "Click"),
    stick = walks => ((ctl.sticks === "left") === walks ? "left stick" : "right stick"),
    // on a controller running is switched on and off, not held (controller.js)
    runWith = () => (padActive() ? `Press ${padName("run")} to run.` : `Hold ${key("run")} to run.`);
  const lightWith = () => {
    if (touch) return "Tap Light";
    if (padActive()) return "Press " + padName("light");
    return ctl.mouse[0] === "light" ? "Click" : "Press " + kn("light");
  };
  const walkWith = () => {
    if (touch) return "Your left thumb walks. Your right thumb looks.";
    if (padActive()) return `The ${stick(true)} walks. The ${stick(false)} looks.`;
    return `${kn("fwd")} walks toward the mouse. ${kn("back")} backs away, ${kn("left")} and ${kn("right")} step sideways.`;
  };
  Object.defineProperty(T, "keys", { get: () => ctl.steer === "keys" }); // asked each time: the lesson says it can be changed
  const swingWith = () => (touch ? "Tap Swing" : padActive() ? "Press " + padName("swing") : `Press ${kn("swing")}` + (ctl.mouse[2] === "swing" ? " or right click" : ""));

  const mend = () => me().bag.forEach(t => t.what === "kit" && (t.left = 1)); // one used up would leave him bleeding for good
  const STEPS = [
    {
      id: "behind",
      go: () => (T.ways = new Set()),
      t: "Turn all the way round.",
      m: () => (touch ? "Your right thumb looks. " : T.keys && !padActive() ? `${kn("left")} and ${kn("right")} turn you. ` : padActive() ? `The ${stick(false)} looks. ` : "You face the mouse. ") + "You can't see what's behind you, so check.",
      done: () => T.ways.size > 6 && T.age > 2.5
    },
    {
      id: "walk",
      t: "Walk through to the kitchen.",
      m: () => (T.keys && !touch && !padActive() ? `${kn("fwd")} walks the way you face.` : walkWith()) + (touch ? "" : " " + runWith()) + " You can change the controls in the menu.",
      done: () => me().x > X(4.75)
    },
    {
      id: "take",
      t: () => (T.packed ? "Take the note." : has("slip") ? "Take the backpack." : "Take the backpack and the note."),
      m: () => `Stand next to a thing. ${press("use", "Use")} to pick it up.`,
      done: () => T.packed && has("slip")
    },
    {
      id: "pack",
      stop: true,
      t: "Open your backpack.",
      m: () => `${press("pack", "Pack")}. Everything you carry is in it.`,
      done: () => papers.showing === "pack"
    },
    {
      id: "inside",
      stop: true,
      t: () => ({ notes: "Your notebook", draw: "Your sketchbook", map: "Your map", guide: "The Cata Guide" })[papers.showing] || "What's in your backpack",
      m: () =>
        ({
          notes: "Any paper you find goes in here by itself. Your note is under the tab on the right. You can write in it too.",
          draw: "Blank pages. Draw your own maps in it.",
          map: "The real one shows the surveyed tunnels. Your cellar isn't on it.",
          guide: "A page on everything that lives down there."
        })[papers.showing] || "Papers you find go in the notebook. The sketchbook is for drawing your own maps. Look around, then close it.",
      done: () => !papers.showing
    },
    {
      id: "hatch",
      t: "Go down to the cellar.",
      m: () => `The hatch is in the kitchen floor. ${press("use", "Use")} beside it.`,
      done: () => me().level === 1 && !me().climb
    },
    {
      id: "light",
      t: "Turn on your flashlight.",
      m: () => `${lightWith()}. The same again turns it off.`,
      done: () => me().lamp
    },
    {
      id: "chalk",
      t: "Chalk the wall.",
      m: () => `Face a wall. ${press("chalk", "Chalk")}.`,
      done: () => world.marks.length > T.marks,
      go: () => (T.marks = world.marks.length)
    },
    {
      id: "marked",
      t: "Your mark stays.",
      m: "It shows you've been this way. Your pack has other marks.",
      done: () => T.age > 5 && !papers.showing
    },
    {
      id: "search",
      t: "Search what's lying about.",
      m: () => `Rubbish, crates, barrels. ${press("use", "Use")} beside one, then take what you want.`,
      // thirty seconds from the first thing he goes through, so nobody loses the light before exploring; after a minute and
      // a half it goes anyway. Good light, then the last twelve seconds of it fading (`power` in core.js dims a low battery)
      go: () => (T.from = null),
      each: () => {
        if (T.from == null && (papers.showing === "search" || T.age > 90)) T.from = T.age;
        const t = T.from == null ? 0 : T.age - T.from;
        me().charge = t < 18 ? 0.5 : Math.max(0, (0.13 * (30 - t)) / 12);
      },
      done: () => me().charge <= 0 && !papers.showing
    },
    {
      id: "cells",
      need: "cells",
      stop: true,
      t: "Your batteries are dead.",
      m: () => (papers.showing === "pack" ? picks() + " the batteries, then Use." : `${press("pack", "Pack")}. The batteries are in it.`),
      go: () => {
        // a set he took out early goes back in nearly flat, and must not be the one that ends the lesson
        const p = me();
        for (const t of p.bag) if (t.what === "cells") t.charge = 1;
        if (p.swap) p.swapIn = 1;
        p.torchless = false;
      },
      done: () => me().swap > 0 || me().charge > 0.1
    },
    {
      id: "wait",
      t: () => (!me().swap && T.age > 4 ? "Look around." : ""),
      go: () => (me().lamp = true),
      done: () => !me().swap && me().charge > 0.1 && T.age > 0.4 && world.levels[1].ray(me().x, me().y, me().look, 3.2) > 1.5
    },
    {
      id: "there",
      t: "",
      go: () => {
        me().lamp = true;
        raise();
        foe.halt = 9;
      },
      done: () => T.age > 1.7
    },
    {
      id: "guide",
      stop: true,
      t: "The wall dead",
      m: () => `${touch ? "" : `Your light follows the ${padActive() ? stick(true) : "mouse"}. `}Read its page, then put the book away.`,
      go: () => {
        papers.open("guide");
        openAt("walldead");
      },
      done: () => !papers.showing
    },
    {
      id: "hit",
      t: "",
      go: () => {
        // it was coming while he read
        const p = me(),
          a = Math.atan2(foe.y - p.y, foe.x - p.x),
          q = world.settle(world.levels[1], p.x + Math.cos(a) * 0.75, p.y + Math.sin(a) * 0.75, 0.2);
        if (q) [foe.x, foe.y] = q;
        Object.assign(foe, { halt: 0.35, rest: 0, think: 0 });
        T.hits = 0;
      },
      done: () => T.hits > 0 || foe.phase === "dead" || T.age > 12
    },
    {
      id: "run",
      t: "Get away from it.",
      m: () => (touch ? "Push your left thumb further to run." : runWith()) + " It's half as fast as you.",
      done: () => foe.phase === "dead" || foe.phase === "down" || Math.hypot(foe.x - me().x, foe.y - me().y) > 4.5
    },
    {
      id: "heal",
      need: "kit",
      stop: true,
      skip: () => me().hp > 0.99,
      t: "You're bleeding.",
      m: () => (papers.showing === "pack" ? picks() + " the first aid kit, then Use." : `${press("pack", "Pack")}. There's a first aid kit in it.`),
      go: mend,
      done: () => me().hp > 0.99 && !me().bleed,
      end: () => (foe.halt = Math.max(foe.halt, 2.5))
    },
    {
      id: "chest",
      t: "Find the chest.",
      m: "The note says it's past the barrels. It won't stop for you from here on.",
      done: () => !!me().arm && !papers.showing
    },
    {
      id: "back",
      t: "Take it back upstairs.",
      m: () => `${swingWith()} to use the crowbar. Two good hits put a skeleton down for good. Or go round it.`,
      go: () => {
        // between him and the ladder, if it is still up and he is not looking at it
        if (foe.phase === "dead") return;
        const p = me(),
          s = [X(-3.2), Y(9)];
        if (!world.sees(foe.x, foe.y, p) && !world.sees(s[0], s[1], p) && Math.hypot(p.x - s[0], p.y - s[1]) > 4)
          Object.assign(foe, { x: s[0], y: s[1], phase: "walk", think: 0 });
      },
      done: () => me().level === 0 && !me().climb
    },
    // asked every frame, in case another fade is still running
    { id: "end", stop: true, t: "", done: () => (busy || cut(toServers), false) }
  ];
  const Guide = self.CatacombsGuide; // held, so the lesson can turn it to a page
  self.CatacombsGuide = (...a) => (T.book = Guide(...a));
  /* the Guide opens on its cover, then turns to the page */
  function openAt(k) {
    const b = T.book;
    let n = 0;
    const t = setInterval(() => {
      if (papers.showing !== "guide" || T.book !== b || n++ > 60) return clearInterval(t);
      if (b.shut) return void (b.busy || b.open());
      if (b.busy) return;
      b.go(k);
      if (b.busy || n > 12) clearInterval(t);
    }, 120);
  }

  const css = document.createElement("style");
  css.textContent = `
#title #ttut .lbl{font-size:23px}
#tut{position:fixed;z-index:62;left:max(22px,env(safe-area-inset-left));top:max(20px,env(safe-area-inset-top));width:min(310px,calc(100vw - 44px));pointer-events:none}
#tut .scrap{cursor:default;width:100%}
#tut .scrap .p{display:block;padding:16px 22px 24px}
#tut h2{font:400 22px/1.15 "Jacques Francois",Georgia,serif;margin:0;color:var(--pencil)}
#tut p{font:400 16px/1.36 "Jacques Francois",Georgia,serif;margin:.4em 0 0;color:#3a342e}
#tut .stop h2{color:var(--red)}
#tut.off{display:none}
#tut.low{left:auto;top:auto;right:max(22px,env(safe-area-inset-right));bottom:max(20px,env(safe-area-inset-bottom))}
#tut.high{left:auto;right:max(22px,env(safe-area-inset-right))}
body.pad-active #tut.low.ways{bottom:144px}
#tut.beside{top:auto;bottom:max(16px,env(safe-area-inset-bottom))}
@media (max-width:700px){#tut{left:12px;right:12px;top:calc(max(14px,env(safe-area-inset-top)) + 70px);width:auto}#tut.low{left:12px;right:12px;bottom:calc(max(12px,env(safe-area-inset-bottom)) + 56px)}#tut.high{left:12px;right:12px;top:max(10px,env(safe-area-inset-top))}#tut.beside{top:max(10px,env(safe-area-inset-top))}#tut .scrap .p{padding:12px 18px 19px}#tut h2{font-size:19px}#tut p{font-size:15px}#tut.beside{bottom:auto}}
@media (max-height:500px){body.touch #tut:not(.low,.high,.beside){left:160px;right:auto;top:12px;width:min(310px,calc(100vw - 330px))}#tut.beside{left:12px;right:auto;top:12px;bottom:auto;width:min(220px,30vw)}}`;
  document.head.append(css);
  const el = Object.assign(document.createElement("div"), { id: "tut", className: "off" });
  el.setAttribute("role", "status");
  document.body.append(el);
  let shown = "";
  const LOW = ["You're nearly dead.", () => STEPS.find(s => s.id === "heal").m()]; // no freeze: that stretch never stops for him
  const NOTE = $("pnote").textContent;
  const str = v => (typeof v === "function" ? v() : v) || "";
  function words() {
    const w = served ? lobby() : on && state === "play" && step ? (T.low && !step.stop && ["chest", "back"].includes(step.id) ? LOW : [str(step.t), step.m]) : ["", ""],
      t = w[0],
      m = t ? str(w[1]) : "",
      k = t + "|" + m;
    const form = state === "multi" && !$("mform").hidden; // its buttons are at the foot of the page, so the words go over its heading
    el.classList.toggle("low", served && state !== "play" && !form);
    el.classList.toggle("high", served && form);
    el.classList.toggle("ways", state === "choose"); // over the controller's guide to the map, not on it
    el.classList.toggle("beside", ["pack", "guide", "notes", "draw", "map"].includes(papers.showing)); // off the page he is reading
    const note = on && !served ? "The tutorial waits while you are in here. The real game doesn't." : NOTE;
    if ($("pnote").textContent !== note) $("pnote").textContent = note;
    el.classList.toggle("off", !t);
    if (k === shown || !t) return void (shown = t ? shown : "");
    shown = k;
    el.innerHTML = `<div class="scrap${!served && step.stop ? " stop" : ""}" style="--r:-.5deg"><span class="p"><h2></h2><p></p></span></div>`;
    el.querySelector("h2").textContent = t;
    el.querySelector("p").textContent = m;
    if (self.CatacombsScraps) {
      el.firstChild._paper = { seed: 40 + (served ? t.length : STEPS.indexOf(step)), torn: "rb" };
      CatacombsScraps.lay(el.firstChild);
    }
  }

  function next(k) {
    if (step && step.end) step.end();
    let i = k != null ? k : STEPS.indexOf(step) + 1;
    while (STEPS[i].skip && STEPS[i].skip()) i++;
    step = STEPS[i];
    at0 = world.time;
    T.age = 0;
    frozen = !!step.stop;
    if (step.go) step.go();
    if (step.stop) hush();
    T.step = step.id;
  }
  function watch(dt) {
    if (!on || !step) return;
    const p = me();
    T.home = p.level === 0 ? 1 : 0;
    T.age += dt;
    if (T.ways) T.ways.add(Math.floor(((p.look + 12.566) % 6.283) / 0.786)); // which of the eight ways he has looked
    p.wind = Math.max(p.wind, 0.25);
    p.bleed = Math.min(p.bleed, 0.4);
    if (!frozen && p.hp < 0.35) p.hp = 0.35;
    if (step.each) step.each();
    else if (STEPS.indexOf(step) < STEPS.findIndex(s => s.id === "search")) p.charge = 0.5;
    if (p.hp < 0.4) T.low = true;
    if (T.low && p.hp > 0.6) T.low = false;
    if (T.low) has("kit") ? mend() : world.stow(p, "kit", { left: 1 });
    if (step.done() && !p.climb) next(); // never a freeze on the ladder
  }
  world.tick = (dt, i) => {
    if (on && !served && (frozen || state === "pause")) return; // its menu waits, or he is hit while reading Controls
    real.tick(dt, i);
    if (on && !served) {
      wear(me());
      watch(dt);
    }
  };
  /* what waits on a screen rather than the world is looked at every frame, frozen or not */
  (function each() {
    requestAnimationFrame(each);
    // put down instead of used: it is back in the pack
    if (on && frozen && step && step.need && !has(step.need) && !me().swap) world.stow(me(), step.need, step.need === "kit" ? { left: 1 } : undefined);
    if (on && frozen && step && state === "play" && step.done()) next();
    if (T.home && (!on || served)) T.home = 0;
    if (served) practising();
    words();
  })();

  /* ---- joining and leaving a server, done rather than read (Ric, 2026-12-22: "making you do it its not a last page its
     like taking you through the steps of joining and leaving servers"). The game's own title, lobby, map and menu, with one
     made-up server in the list. `net` is swapped for a stand-in that never connects, so nothing here can reach a real
     server, and `voice` for one that never asks for the microphone. The real thing shows the prize's letter between Go
     down and the map; the lesson leaves the prize out (docs/TUTORIAL.md). ---- */
  const PRACTICE = [{ id: "tutorial-practice", title: "Practice server", host: "The tutorial", players: 1, max: 5, locked: false }];
  const joinWith = $("tmp").onclick, // the game's own Become a Cataphile, and its own Give up and leave
    quitWith = $("quit").onclick;
  let spoke = 0,
    left = false,
    ticked = 0;
  const above = () => {
    const f = Catacombs.create(M, { above: true, game: 20261222 });
    world.load(f.save());
    world.me = world.players[0];
  };
  const stand = {
    role: null,
    G: null,
    you: "",
    look() {},
    peek() {},
    flush() {},
    people: () => 2,
    me: () => world.me.id,
    ice: () => [],
    voice() {},
    close() {},
    predict: () => null,
    coast: () => null,
    create: () => Promise.reject(new Error("This is only practice. Go back to Servers and pick the one there.")),
    act(name, args = [], done) {
      const r = DO[name](world.me, ...args);
      if (done) done(r);
      return r;
    },
    input(mine) {
      this.mine = mine;
    },
    pump() {
      const now = performance.now(),
        n = Math.min(14, Math.floor((now - ticked) * 0.12));
      if (now - ticked > 200) ticked = now;
      else ticked += n / 0.12;
      for (let k = 0; k < n; k++) world.tick(1 / 120, this.mine);
    },
    join(s) {
      setTimeout(() => {
        if (state !== "multi" || !trying) return void (trying = false);
        trying = false;
        stand.role = "guest";
        stand.G = { pid: 0, host: 0 };
        left = false;
        act("dress", [looks()]);
        act("rename", [you]);
        paintMulti();
        cut(() => prizeMenu());
      }, 700);
    },
    leave() {
      stand.role = stand.G = null;
      left = true;
      above();
      mleft("You left the server.", "out");
    }
  };
  function toServers() {
    if (!net) return leave(); // a browser that can't join one: the title says so
    net.look(false);
    net = stand;
    voice = {
      sending: false,
      talk(v) {
        this.sending = v;
      },
      tick() {},
      wake() {},
      message() {},
      talkers: () => []
    };
    prizeMenu = ask => choose(ask || "Choose where to go in.");
    served = true;
    on = true;
    frozen = false;
    foe = null;
    T.packed = true;
    T.home = 0;
    papers.open(null);
    above();
    view.clearBlood();
    go("title");
  }
  function practising() {
    T.step = "servers";
    if (rooms !== PRACTICE) {
      rooms = PRACTICE; // the real list may still have been on its way
      if (state === "multi" && mview === "list") paintList();
    }
    if ($("tnow").textContent) $("tnow").textContent = "";
    if (mview === "in" && $("msub").textContent) $("msub").textContent = "A server for practice."; // not after a prize
    if (voice.sending && !spoke) spoke = performance.now();
  }
  /* what to do next, by the screen he is on, so going back or the wrong way still says something true */
  function lobby() {
    const go1 = touch ? "Tap" : "Choose",
      inIt = !!stand.role;
    if (state === "title")
      return inIt
        ? ["You're still in the server.", `${go1} Become a Cataphile again to leave it.`]
        : ["Now join a server.", `${go1} Become a Cataphile.`];
    if (state === "multi") {
      if (!$("macct").hidden) return ["", ""];
      if (inIt) return trying || busy ? ["", ""] : world.me.out && T.been ? ["Leave the server.", `It's at the bottom of the page.`] : ["You're in.", `${go1} Go down.`];
      if (mview === "list") return left ? ["You've left. That's all of it.", `${go1} Back, then play for real.`] : ["Pick a server.", "Everybody's servers are listed here. This one is for practice."];
      if (mview === "new") return ["You'd make your own here.", `For now, ${touch ? "tap" : "choose"} Servers to go back.`];
      return trying ? ["", ""] : ["Go down.", `Your name and clothes are what others see. Then ${touch ? "tap" : "choose"} Go down, at the bottom.`];
    }
    if (state === "choose") return ["Choose a way in.", "The red rings are the ways in. Any will do."];
    if (state === "pause") return $("pause").classList.contains("open") && narrow() ? ["", ""] : ["Leave the game.", `${go1} Give up and leave.`];
    if (state === "play" && !world.me.out && !world.me.climb && !busy) {
      T.been = true;
      if (papers.showing) return ["", ""];
      if (set.voice === "push" && (!spoke || performance.now() - spoke < 900))
        return ["Talk to people.", `${touch ? "Hold Talk" : `Hold ${key("talk")}`}. Only people near you can hear. Try it, nobody's listening.`];
      return ["Now leave.", `${touch ? "Tap Menu" : padActive() ? `Press ${padName("menu")}` : "Press Esc"}.`];
    }
    return ["", ""];
  }
  const leave = () => location.replace(location.pathname);

  function start(where) {
    const f = Catacombs.create(M, { above: true, game: 20261220 });
    world.load(f.save());
    world.me = world.players[0];
    const p = me();
    Object.assign(p, {
      out: false, level: 0, x: X(2.7), y: Y(1.7), look: 0.4, body: 0.4, vx: 0, vy: 0, climb: 0, lamp: false, charge: 1, hp: 1, bleed: 0, arm: null
    });
    p.bag = p.bag.filter(t => ["kit", "chalk", "matches"].includes(t.what)).concat(p.bag.filter(t => t.what === "cells").slice(0, 1));
    mouse.a = 0.4;
    T.packed = false;
    T.tiles = X(4.4);
    world.thing.mode = "gone";
    on = true;
    packed = true; // the game's own hint about the pack: the lesson says it
    // the note, by the pack: a paper like any other, so it goes in the notebook when it is taken
    world.stow(p, "slip", { text: "There's a chest in the cellar, past the barrels." });
    const s = p.bag.findIndex(t => t.what === "slip");
    world.putDown(p, p.bag[s].id);
    const note = world.items(0, p.x, p.y, 3).find(o => o.what === "slip");
    note.x = X(5.05);
    note.y = Y(3.75);
    fill("trash", [{ what: "can" }, null]);
    fill("crate", [null, { what: "cells" }, { what: "candle", left: 1, lit: false }]);
    fill("bucket", [null]);
    fill("barrel", [{ what: "bottle" }, null]);
    fill("barrel", [null, null]);
    fill("barrel", [{ what: "bone" }]);
    fill("barrel", [null]);
    fill("chest", [null, { what: "crowbar" }, null]);
    world.take();
    go("play");
    view.snap();
    wasOff = false;
    if (where === "cellar") {
      T.packed = T.jump = true;
      world.stow(p, "slip", { text: "There's a chest in the cellar, past the barrels." });
      Object.assign(p, { level: 1, x: X(HATCH[0]) - 0.6, y: Y(HATCH[1]), look: Math.PI });
      mouse.a = Math.PI;
      view.snap();
      next(STEPS.findIndex(s => s.id === "light"));
    } else next(0);
    wear(p);
    buttons();
  }
  T.start = start;
  T.go = id => next(STEPS.findIndex(s => s.id === id));
  Object.defineProperty(T, "foe", { get: () => foe });

  /* ---- the title: Tutorial goes in; the rest of the title is the game's, but going into a server is not part of this ---- */
  $("ttut").onclick = () => (served ? location.replace(location.pathname + "?at=house") : cut(() => start()));
  $("quit").onclick = () => (served ? quitWith() : leave());
  $("tmp").onclick = () => {
    if (served && !(left && state === "title")) return joinWith();
    location.href = "./"; // the game itself
  };
  const back0 = $("mback").onclick;
  $("mback").onclick = () => (served && left ? leave() : back0());
  $("tacct").onclick = () => {
    location.href = "./";
  };
  const at1 = new URLSearchParams(location.search).get("at");
  if (at1 === "servers") toServers();
  else if (at1) start(at1);
})();
