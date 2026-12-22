/* Catacombs, the page: the tutorial (docs/TUTORIAL.md; Ric, 2026-12-20). Your own house in daylight and its cellar: the pack, a key,
   the light, chalk, searching, batteries, a skeleton, a chest and back up; then joining and leaving a practice server.
   One of the page's scripts, loaded last by index.html; they share one scope (page/README.md). It gives that scope nothing.
   Nothing here runs until Tutorial is pressed. Then it digs the house and cellar far off every map, in this page's own
   world, and wraps a few of the world's calls (`tick`, `nearby`, `block`, `offMap`) to hold it to the lesson. It is
   never in a real server, where the world cannot be stopped or changed by one page, and leaving it loads the page again, so
   none of that is left behind in a real game. The house is drawn by draw/house.js and view2d.js (`home`). */
"use strict";
if (!view) throw new Error("Catacombs needs WebGL"); // world.js found none and stopped the page
(() => {
  const T = {}; // what the lesson knows; CATACOMBS.tutorial, for the tests and the console
  let begun = false;
  function lesson(where) {
    if (begun || (net && net.role)) return;
    begun = true;
    const G = self.CatacombsGround,
      HOUSE = self.CatacombsHouse || {},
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

    /* ---- the plan of both floors, in metres; the hatch and the ladder are one spot. Upstairs is a hall with the kitchen,
       bedroom and bathroom on its west side, the living room and the locked storeroom on its east. The backpack is in one
       and the way down in the other (Ric, 2026-12-21: "the backpack and the down stpot need to be in different rooms.
       maybe your backpack has a key to another room"). The shader tells the rooms by the same numbers (view2d.js). ---- */
    const NOTE = "There's a chest in the cellar, past the barrels.",
      HATCH = [8.35, 3.45],
      CHEST = [-10.2, 5],
      PACK = [11.3, 0.7],
      DOOR = [6.5, 3.5],
      THINGS = [
        // [level, what, x, y, turn, half-length, half-width, kind] : with a size, it is solid, and low unless it has a kind
        [0, "runner", 5.5, -0.3, 0],
        [0, "bed", 1.15, 0.85, 0, 1, 0.65],
        [0, "stand", 0.4, 1.85, 0, 0.21, 0.19],
        [0, "wardrobe", 1.1, 3.3, 0, 0.62, 0.27],
        [0, "rug", 2.75, 2.2, 0],
        [0, "window", 3.1, 0.95, 0],
        [0, "counter", 1.5, -5.08, 0, 1.33, 0.28],
        [0, "ktable", 1.5, -2.6, 0, 0.65, 0.39],
        [0, "kchair", 1.2, -1.9, 0, 0.2, 0.2],
        [0, "kchair", 2.45, -2.7, 0, 0.2, 0.2],
        [0, "window", 3.0, -4.0, 0],
        [0, "tub", 2.05, 6.15, 0, 0.8, 0.38],
        [0, "basin", 1.65, 4.44, 0, 0.26, 0.2],
        [0, "toilet", 3.75, 6.22, 0, 0.21, 0.31],
        [0, "rug", 9.6, -0.9, 0],
        [0, "sofa", 9.5, 0.73, 0, 1.05, 0.42],
        [0, "lowtable", 9.5, -0.75, 0, 0.5, 0.29],
        [0, "armchair", 11.45, -1.2, 0, 0.41, 0.42],
        [0, "bookshelf", 9.3, -5.17, 0, 1.18, 0.19],
        [0, "plant", 11.55, -4.95, 0, 0.22, 0.22],
        [0, "window", 10.9, -3.2, 0],
        [0, "shelf", 8.5, 2.03, 0, 1.13, 0.19],
        [0, "box", 9.85, 4.85, 0, 0.28, 0.28],
        [0, "box", 9.2, 4.9, 0, 0.28, 0.28],
        [0, "door", ...DOOR, 0, 0.1, 0.6, 4],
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
      ];
    const plan = [
      (x, y) =>
        Math.max(
          box(x, y, 4.8, -5.4, 6.2, 5.4), // the hall
          box(x, y, 0, 0, 4.2, 3.6), // the bedroom, and its way to the hall
          box(x, y, 3.7, 1.3, 5.3, 2.3),
          box(x, y, -0.6, -5.4, 4.2, -0.6), // the kitchen
          box(x, y, 3.7, -3.5, 5.3, -2.4),
          box(x, y, 1.2, 4.2, 4.2, 6.6), // the bathroom
          box(x, y, 3.7, 4.3, 5.3, 5.2),
          box(x, y, 6.8, -5.4, 12, 1.2), // the living room
          box(x, y, 5.7, -2.9, 7.3, -1.7),
          box(x, y, 6.8, 1.8, 10.2, 5.2), // the storeroom
          box(x, y, 5.7, 3, 7.3, 4)
        ),
      (x, y) => {
        const u = x + 0.1 * Math.sin(y * 1.9 + x) + 0.05 * Math.sin(y * 5.3),
          v = y + 0.1 * Math.sin(x * 1.7 + 2) + 0.05 * Math.sin(x * 4.7);
        const ring = Math.min(box(u, v, -6, 0, 6.6, 10), -box(u, v, -4.1, 1.95, 4.75, 8.05));
        return Math.max(
          ring,
          box(u, v, 5.4, 2.7, 9.6, 5.1),
          box(u, v, -8.4, 4.35, -4.9, 5.65),
          box(u, v, -11, 3, -7.4, 7)
        );
      }
    ];
    const solids = THINGS.filter(t => t[5]),
      dug = [];
    const PC = [
      (x, y) => 4,
      (x, y) => (x > 5.1 ? 4 : x < -4.4 && x > -7.4 ? 5 : x < -7.4 ? 3 : 1) // blocks by the ladder, rock, a wall of bones at the far end
    ];
    /* how open a spot is, and what the rock or the furniture there is made of */
    function ground(L, mine, x, y) {
      let d = plan[L](x, y),
        k = d < 0.06 ? PC[L](x, y) : 0;
      for (const t of mine) {
        const e = -box(x, y, t[2] - t[5], t[3] - t[6], t[2] + t[5], t[3] + t[6]);
        if (e < d) {
          d = Math.max(e, -0.45); // past 62 cm in, the shader draws nothing
          if (e < 0.06) k = t[7] || 12;
        }
      }
      return [d, k];
    }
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
              const [d, k] = ground(
                L,
                mine,
                (i + ci * C - PAD + 0.5) * cell - X0,
                (j + cj * C - PAD + 0.5) * cell - Y0
              );
              f[j * N + i] = Math.max(-FAR, Math.min(FAR, d));
              kind[j * N + i] = k;
            }
          const piece = { f, kind, neck };
          l.put(ci, cj, piece, l.version);
          if (L === 0) dug.push([ci, cj, piece]);
        }
      /* what lies there: mine, and nothing of the seed's */
      const here = (x, y) => Math.abs(x - X0) < 60 && Math.abs(y - Y0) < 60;
      const props = THINGS.filter(t => t[0] === L).map((t, i) => {
        const real = t[7] || !t[5];
        const o =
          l.Q.make1 && G.PROPS && G.PROPS[t[1]]
            ? l.Q.make1(t[1], X(t[2]), Y(t[3]), t[4], `tut:${L}:${i}`, 0.37 + i * 0.07)
            : null;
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
      props.push({
        kind: "well",
        id: "tut:w" + L,
        x: X(HATCH[0]),
        y: Y(HATCH[1]),
        to: 1 - L,
        down: L === 0,
        sheet: false
      });
      const wrap = (n, f) => {
        const was = l[n];
        if (was) l[n] = (x, y, ...r) => (here(x, y) ? f(x, y, ...r) : was(x, y, ...r));
      };
      wrap("around", (x, y, r) => props.filter(o => !o.gone && Math.hypot(o.x - x, o.y - y) < r + (o.R || 0)));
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
    const loose = (what, x, y, more) => {
      const o = {
        kind: "prop",
        what,
        x: X(x),
        y: Y(y),
        a: 0,
        k: 0,
        R: 0.8,
        id: "tut:" + what,
        level: 0,
        s: 0.5,
        ...more
      };
      T.props0.push(o);
      return o;
    };
    const packs = loose("mypack", ...PACK),
      leaf = loose("doorback", 6.88, 4.6, { gone: true }),
      shutDoor = T.props0.find(o => o.what === "door");
    /* the key turned: the door swings back on the wall, and the ground is worked out again without it */
    function unlock() {
      const l = world.levels[0],
        { C, PAD, N, FAR } = G,
        mine = solids.filter(t => t[0] === 0 && t[1] !== "door");
      T.open = shutDoor.gone = true;
      leaf.gone = false;
      for (const [ci, cj, p] of dug)
        for (let j = 0; j < N; j++)
          for (let i = 0; i < N; i++) {
            const x = (i + ci * C - PAD + 0.5) * l.cell - X0,
              y = (j + cj * C - PAD + 0.5) * l.cell - Y0;
            if (Math.abs(x - DOOR[0]) > 2 || Math.abs(y - DOOR[1]) > 2) continue;
            const [d, k] = ground(0, mine, x, y);
            p.f[j * N + i] = Math.max(-FAR, Math.min(FAR, d));
            p.kind[j * N + i] = k;
          }
      l.redrawn(); // the picture's copy of the ground is read again (view2d.js `load`)
      Sounds.play("door-open");
    }

    /* ---- the world, held to the lesson ---- */
    let on = false,
      served = false, // up from the cellar and practising with servers (`toServers`)
      frozen = false,
      step = null,
      foe = null;
    const me = () => world.me;
    const real = {
      tick: world.tick,
      near: world.nearby,
      block: world.block,
      off: world.offMap,
      mobs: world.mobs.tick,
      use: DO.use
    };
    world.offMap = p => (on && !served ? false : real.off(p));
    world.block = (...a) => (on && !served ? { tg: 0, wet: 0, old: 0.4, floor: 0 } : real.block(...a));
    const by = (p, at, r) => p.level === 0 && !p.climb && Math.hypot(p.x - X(at[0]), p.y - Y(at[1])) < r,
      packHere = p => !T.packed && by(p, PACK, 1.1),
      doorHere = p => !T.open && by(p, DOOR, 1);
    world.nearby = (p, r) =>
      !on || served ? real.near(p, r) : frozen ? null : packHere(p) || doorHere(p) ? { kind: "tut" } : real.near(p, r);
    world.plain = true; // "Press E to interact" at everything (Ric, 2026-12-21: "a very used anfd good term"; loop.js)
    NAMES.slip = "note";
    world.RULES.fixed.push("doorkey"); // no Drop: it is the only way on
    DO.use = p => {
      if (!on || served || p.climb) return real.use(p);
      if (frozen) return null; // a climb begun now would never end, and nothing opens on a ladder
      if (packHere(p)) {
        T.packed = packs.gone = true;
        // the key to the storeroom, and the note, which goes in the notebook as any paper does
        world.stow(p, "doorkey");
        world.stow(p, "slip", { text: NOTE });
        wear(p);
        Sounds.play("pack-open");
        buttons();
        return "took";
      }
      if (doorHere(p)) {
        if (has("doorkey")) {
          p.bag = p.bag.filter(t => t.what !== "doorkey");
          unlock();
        } else say("It's locked. The key is in your backpack.", 3);
        return null;
      }
      const o = real.near(p);
      if (o && o.kind === "well" && !o.down && step && step.id !== "back") {
        say(p.arm ? "Not yet." : "Get what's in the chest first.", 3); // what is left of the lesson down here needs him down here
        return null;
      }
      return real.use(p);
    };
    /* his light, chalk and books are in the backpack, so not before he has it */
    const unpacked = () => on && !served && !T.packed && (say("Get your backpack first.", 2.5), true);
    for (const n of ["toggle", "chalk"]) {
      const was = DO[n];
      DO[n] = (...a) => (unpacked() ? null : was(...a));
    }
    const openPaper = papers.open;
    papers.open = (w, ...a) => (w && unpacked() ? undefined : openPaper(w, ...a));
    const lightOf = world.lightOf;
    world.lightOf = p =>
      on && !served && p && papers.showing && p.level === 0
        ? 1
        : on && !served && step && step.id === "cells" && papers.showing
          ? 0.3
          : lightOf(p); // a pack is opened by daylight up here, and the first dead battery is not a fumble in the pitch dark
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

    /* The skeleton is the rules' own (mobs.js `tickBone`, by itself: the rest of the cast is left asleep). `watch` below gives
     back the last of his health, so nobody dies in the lesson. */
    world.mobs.tick = dt => (on ? world.mobs.bones(dt) : real.mobs(dt));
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
        q = world.settle(l, p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, 0.28) || [
          p.x + Math.cos(a) * d,
          p.y + Math.sin(a) * d
        ];
      foe = {
        level: 1,
        key: "cellar",
        x: q[0],
        y: q[1],
        hx: q[0],
        hy: q[1],
        dir: a + Math.PI,
        phase: "walk",
        t: 0,
        rest: 0,
        halt: 0,
        path: [],
        think: 0,
        gait: 0,
        s: 0.4
      };
      world.mobs.state.bones.push(foe);
      Sounds.play("rattle");
    }
    const fill = (what, slots) => {
      const o = T.props1.find(q => q.what === what && !q.filled);
      o.filled = true;
      const b = world.box(o);
      b.slots = slots.map(s => s && { id: "tut" + (T.n = (T.n || 0) + 1), ...s });
    };

    /* ---- the words. Ric, 2026-12-21: "it just needs to be clear and consise", "it also needs to be more about telling you
       what to do", and nothing that takes the player for an idiot. So: the top line is the next thing to do, the one under it
       is where or how, and nothing explains itself. A key is written [[E]] and drawn as one (`keyed`, world.js); it is
       always the player's own key, button or thumb. ---- */
    const cap = (a, tap) => `[[${touch ? tap : (padActive() && padName(a)) || kn(a)}]]`;
    const press = (a, tap) => `${touch ? "Tap" : "Press"} ${cap(a, tap)}`;
    const light = () =>
      !touch && !padActive() && ctl.mouse[0] === "light" ? "Click the mouse." : press("light", "Light");
    const stick = walks => ((ctl.sticks === "left") === walks ? "Left stick" : "Right stick");
    const moving = () =>
      touch
        ? "Left thumb to walk. Right thumb to look."
        : padActive()
          ? `${stick(true)} to walk. ${stick(false)} to look. ${cap("run")} to run.`
          : ctl.steer === "keys"
            ? `${cap("fwd")} ${cap("back")} to walk. ${cap("left")} ${cap("right")} to turn. ${cap("run")} to run.`
            : `Look with the mouse. ${cap("fwd")} ${cap("left")} ${cap("back")} ${cap("right")} to walk. ${cap("run")} to run.`;

    const picks = () => (touch ? "Tap" : padActive() ? "Select" : "Click");
    const mend = () => me().bag.forEach(t => t.what === "kit" && (t.left = 1)); // one used up would leave him bleeding for good
    const atChest = () => papers.showing === "search" && Math.hypot(me().x - X(CHEST[0]), me().y - Y(CHEST[1])) < 2.5;

    const STEPS = [
      {
        id: "intro",
        stop: true,
        t: "",
        go: () =>
          page(
            "There are tunnels under Paris.",
            "Find what's hidden in them and get back out alive. You have a flashlight, a map and a backpack.",
            "This is your house. It has a way down.",
            ["Start", () => next()]
          ),
        done: () => false
      },
      {
        id: "pack",
        t: "Get your backpack.",
        m: () => ["It's in the living room. Go up the hall, on the right.", moving()],
        done: () => T.packed
      },
      {
        id: "look",
        stop: true,
        t: "Open your backpack.",
        m: () => press("pack", "Pack"),
        done: () => papers.showing === "pack"
      },
      {
        id: "inside",
        stop: true,
        t: () =>
          ({ notes: "Notebook", draw: "Sketchbook", map: "Map", guide: "Cata Guide" })[papers.showing] || "Backpack",
        m: () =>
          ({
            notes: "Notes you find are kept here. There's one under the tab on the right.",
            draw: "Draw your own maps here.",
            map: "Every tunnel anyone has mapped. Your cellar isn't on it.",
            guide: "What lives in the tunnels, and what to do about it."
          })[papers.showing] || [
            "You have the cellar key, batteries, chalk and a first aid kit.",
            "Notes you find go in the red notebook. The green sketchbook is for drawing maps.",
            touch ? "Close it when you're done." : `${press("pack")} to close it.`
          ],
        done: () => !papers.showing
      },
      {
        id: "door",
        t: "Unlock the cellar door.",
        m: () => ["It's in the hall, by your bedroom.", `${press("use", "Use")} to interact.`],
        done: () => T.open
      },
      {
        id: "hatch",
        t: "Climb down.",
        m: () => `${press("use", "Use")} to interact with the ladder.`,
        done: () => me().level === 1 && !me().climb
      },
      {
        id: "light",
        t: "Turn on your flashlight.",
        m: light,
        done: () => me().lamp
      },
      {
        id: "chalk",
        t: "Mark the wall with chalk.",
        m: () => `Face a wall. ${press("chalk", "Chalk")}`,
        done: () => world.marks.length > T.marks,
        go: () => (T.marks = world.marks.length)
      },
      {
        id: "marked",
        t: "Your mark stays.",
        m: "Use it to find your way back.",
        done: () => T.age > 4 && !papers.showing
      },
      {
        id: "search",
        t: "Search for supplies.",
        m: () =>
          papers.showing === "search"
            ? `${picks()} what you want to take.`
            : `${press("use", "Use")} to interact with rubbish, crates and barrels.`,
        // thirty seconds from the first thing he goes through, so nobody loses the light before exploring; after a minute
        // and a half it goes anyway. Good light, then twelve seconds of it fading (`power` in core.js dims a low battery)
        go: () => (T.from = null),
        each: () => {
          if (T.from == null && (papers.showing === "search" || T.age > 90)) T.from = T.age;
          const t = T.from == null ? 0 : T.age - T.from;
          me().charge = t < 18 ? 0.5 : Math.max(0, (0.13 * (30 - t)) / 12);
        },
        done: () => me().charge <= 0,
        end: () => {
          // whatever he was going through is let go of: the next thing is his own pack
          if (papers.showing) papers.open(null);
          act("leaveOff");
        }
      },
      {
        id: "cells",
        need: "cells",
        stop: true,
        t: "Change your batteries.",
        m: () =>
          papers.showing === "pack" ? "Pick the batteries, then Use." : `Open your backpack. ${press("pack", "Pack")}`,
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
        done: () =>
          !me().swap && me().charge > 0.1 && T.age > 0.4 && world.levels[1].ray(me().x, me().y, me().look, 3.2) > 1.5 // room for what comes next, where he is looking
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
        id: "hit",
        t: "",
        go: () => {
          Object.assign(foe, { halt: 0.35, rest: 0, think: 0 });
          T.boned = me().boned;
        },
        done: () => me().boned !== T.boned || foe.phase === "dead" || T.age > 12
      },
      {
        id: "run",
        t: "Run.",
        m: () =>
          (touch ? "Push your left thumb further. " : `${padActive() ? "Press" : "Hold"} ${cap("run")}. `) +
          "It's slower than you.",
        done: () => foe.phase === "dead" || foe.phase === "down" || Math.hypot(foe.x - me().x, foe.y - me().y) > 4.5
      },
      {
        id: "heal",
        need: "kit",
        stop: true,
        skip: () => me().hp > 0.99,
        t: "Stop the bleeding.",
        go: mend,
        m: () =>
          papers.showing === "pack"
            ? "Pick the first aid kit, then Use."
            : `Open your backpack. ${press("pack", "Pack")}`,
        done: () => me().hp > 0.99 && !me().bleed,
        end: () => (foe.halt = Math.max(foe.halt, 2.5))
      },
      {
        id: "chest",
        t: () => (atChest() ? "Take the crowbar." : "Find the chest."),
        m: () => (atChest() ? `${picks()} it.` : "It's past the barrels."),
        late: () => (atChest() ? "It goes in your hand." : "It's at the far end from the ladder, past three barrels."),
        done: () => !!me().arm && !papers.showing
      },
      {
        id: "back",
        t: "Go back up the ladder.",
        m: () =>
          foe.phase === "dead"
            ? `${press("swing", "Swing")} to swing the crowbar.`
            : `${press("swing", "Swing")} to hit the skeleton. Two hits kill it.`,
        late: () => `It's at the other end from the chest. ${press("use", "Use")} to interact with it.`,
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
      {
        // last, up in the light, not while it is coming at you (Ric, 2026-12-21)
        id: "guide",
        stop: true,
        t: "Read the Cata Guide.",
        m: () =>
          "It's in your backpack. It says what lives down there and what to do about it. Put it away when you're done.",
        go: () => {
          papers.open("guide");
          openAt("walldead");
        },
        done: () => !papers.showing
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

    const el = $("tut");
    const PNOTE = $("pnote").textContent,
      HEAL = STEPS.find(s => s.id === "heal");
    let shown = "";
    const str = v => (typeof v === "function" ? v() : v) || "";
    function words() {
      const low = T.low && step && ["chest", "back"].includes(step.id), // no freeze: that stretch never stops for him
        w = served ? lobby() : !on || state !== "play" || !step ? [] : low ? ["Use your first aid kit.", HEAL.m] : null,
        t = w ? w[0] || "" : str(step.t),
        m = t ? [].concat(str(w ? w[1] : step.late && T.age > 40 ? step.late : step.m)) : [], // somebody who is stuck is told more
        form = state === "multi" && !$("mform").hidden; // its buttons are at the foot of the page, so the words go over its heading
      el.classList.toggle("low", served && state !== "play" && !form);
      el.classList.toggle("high", served && form);
      el.classList.toggle("ways", state === "choose"); // over the controller's guide to the map, not on it
      el.classList.toggle("beside", ["pack", "guide", "notes", "draw", "map"].includes(papers.showing)); // off the page he is reading
      const waits = on && !served ? "The tutorial waits while you're in here. The real game doesn't." : PNOTE;
      if ($("pnote").textContent !== waits) $("pnote").textContent = waits;
      const k = t + "|" + m.join("|");
      el.hidden = !t;
      if (k === shown || !t) return void (shown = t ? shown : "");
      shown = k;
      el.innerHTML = `<div class="scrap${!served && step.stop ? " stop" : ""}" style="--r:-.5deg"><span class="p"><h2></h2>${"<p></p>".repeat(m.length)}</span></div>`;
      el.querySelector("h2").textContent = t;
      el.querySelectorAll("p").forEach((p, i) => keyed(p, m[i]));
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
      T.age = 0;
      frozen = !!step.stop;
      if (step.go) step.go();
      if (step.stop) hush();
      T.step = step.id;
    }
    function watch(dt) {
      if (!on || !step) return;
      const p = me();
      HOUSE.home = p.level === 0 ? 1 : 0;
      world.daylight = p.level === 0; // sounds/sound-scene.js: no cave air up here
      T.age += dt;
      p.wind = Math.max(p.wind, 0.25);
      p.bleed = Math.min(p.bleed, 0.4);
      if (!frozen && p.hp < 0.35) p.hp = 0.35;
      // the last of him: it falls apart for a few seconds instead, and the kit is offered again
      if (p.hp < 0.41 && foe && foe.phase !== "dead" && p.boned !== T.struck) {
        T.struck = p.boned;
        T.low = true;
        Object.assign(foe, { phase: "down", t: 0 });
      }
      if (T.low && p.hp > 0.6) T.low = false;
      if (T.low) has("kit") ? mend() : world.stow(p, "kit", { left: 1 });
      if (step.each) step.each();
      else if (STEPS.indexOf(step) < STEPS.findIndex(s => s.id === "search")) p.charge = 0.5;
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
      if (on && frozen && step && step.need && !has(step.need) && !me().swap)
        world.stow(me(), step.need, step.need === "kit" ? { left: 1 } : undefined);
      if (on && frozen && step && state === "play" && step.done()) next();
      if (served) practising();
      words();
    })();

    /* the title, with the page loaded again (the top of this file) */
    const leave = () => location.replace(location.pathname);
    /* a black page over it all, for before and after: a line, what else there is to say, and its buttons */
    function page(head, ...rest) {
      const d = $("tutpage");
      d.innerHTML = "";
      const add = (tag, s) => {
        const e = document.createElement(tag);
        keyed(e, s);
        d.append(e);
        return e;
      };
      add("h2", head);
      T.press = [];
      for (const r of rest) {
        if (typeof r === "string") {
          add("p", r);
          continue;
        }
        const go = () => {
          d.hidden = true;
          r[1]();
        };
        T.press.push(go);
        add("button", r[0]).onclick = go;
      }
      d.hidden = false;
      const b = d.querySelector("button");
      if (b) b.focus({ preventScroll: true });
    }
    /* ---- joining and leaving a server, done rather than read (Ric, 2026-12-22: "making you do it its not a last page its
       like taking you through the steps of joining and leaving servers"). The game's own title, lobby, map and menu, with
       one made-up server in the list. `net` is swapped for a stand-in that never connects, so nothing here can reach a real
       server, and `voice` for one that never asks for the microphone. The real way in shows the prize's letter before the
       map; the lesson leaves the prize out (docs/TUTORIAL.md). ---- */
    const PRACTICE = [
      { id: "tutorial-practice", title: "Practice server", host: "The tutorial", players: 1, max: 5, locked: false }
    ];
    let spoke = 0,
      left = false,
      been = false,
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
      voice() {},
      close() {},
      people: () => 2,
      me: () => world.me.id,
      ice: () => [],
      predict: () => null,
      coast: () => null,
      create: () => Promise.reject(new Error("Not in the tutorial. Go back to Servers.")),
      act(name, args = [], done) {
        const r = DO[name](world.me, ...args);
        if (done) done(r);
        return r;
      },
      input(mine) {
        this.mine = mine;
      },
      pump() {
        // the page's clock, 120 steps a second, as a host's would come
        const now = performance.now(),
          n = Math.min(14, Math.floor((now - ticked) * 0.12));
        if (now - ticked > 200) ticked = now;
        else ticked += n / 0.12;
        for (let k = 0; k < n; k++) world.tick(1 / 120, this.mine);
      },
      join() {
        setTimeout(() => {
          const still = state === "multi" && trying;
          trying = false;
          if (!still) return;
          stand.role = "guest";
          stand.G = { pid: 0, host: 0 };
          left = been = false;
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
      served = on = true;
      frozen = false;
      foe = null;
      T.packed = true;
      T.step = "servers";
      HOUSE.home = 0;
      world.daylight = false;
      world.plain = false; // the real game's prompts name things
      $("tutpage").hidden = true;
      papers.open(null);
      above();
      view.clearBlood();
      $("quit").onclick = quitWith;
      $("quit").textContent = QUIT;
      $("ttut").querySelector(".lbl").textContent = "Leave the tutorial";
      $("ttut").onclick = leave;
      const back = $("mback").onclick;
      $("mback").onclick = () => (left ? leave() : back());
      go("title");
    }
    function practising() {
      if (rooms !== PRACTICE) {
        rooms = PRACTICE; // the real list may still have been on its way
        if (state === "multi" && mview === "list") paintList();
      }
      if ($("tnow").textContent) $("tnow").textContent = "";
      if (mview === "in" && $("msub").textContent) $("msub").textContent = "For practice."; // not after a prize
      if (voice.sending && !spoke) spoke = performance.now();
    }
    /* what to do next, by the screen he is on, so going back or a wrong way still says something true */
    function lobby() {
      const inIt = !!stand.role,
        choose1 = touch ? "Tap" : "Choose";
      if (state === "title")
        return inIt
          ? ["Leave the server.", `You're still in it. ${choose1} Become a Cataphile.`]
          : ["Join a server.", `${choose1} Become a Cataphile.`];
      if (state === "multi") {
        if (!$("macct").hidden || trying || busy) return [];
        if (inIt)
          return been
            ? ["Leave the server.", `${choose1} Leave the server, at the bottom.`]
            : ["Go down.", `${choose1} Go down, at the bottom.`];
        if (mview === "list")
          return left
            ? ["You're ready.", `${choose1} Back, then play for real.`]
            : ["Pick a server.", "This one is for practice."];
        if (mview === "new") return ["Go back to Servers.", "You can make your own once you're playing."];
        return ["Go down.", ["Choose your name and clothes.", `Then ${choose1.toLowerCase()} Go down, at the bottom.`]];
      }
      if (state === "choose") return ["Pick a way in.", "The red rings are the ways in."];
      if (state === "pause")
        return $("pause").classList.contains("open") && narrow()
          ? []
          : ["Leave the game.", `${choose1} Give up and leave.`];
      if (state !== "play" || world.me.out || world.me.climb || busy || papers.showing) return [];
      been = true;
      if (set.voice === "push" && (!spoke || performance.now() - spoke < 900))
        return ["Try talking.", [`Hold ${cap("talk", "Talk")}`, "Only people near you can hear."]];
      return [
        "Open the menu.",
        `${touch ? "Tap" : "Press"} [[${touch ? "Menu" : padActive() ? padName("menu") : "Esc"}]]`
      ];
    }

    function start(where) {
      const f = Catacombs.create(M, { above: true, game: 20261220 });
      world.load(f.save());
      world.me = world.players[0];
      const p = me();
      Object.assign(p, {
        out: false,
        level: 0,
        x: X(2.7),
        y: Y(1.7),
        look: 0.4,
        body: 0.4,
        vx: 0,
        vy: 0,
        climb: 0,
        lamp: false,
        charge: 1,
        hp: 1,
        bleed: 0,
        arm: null
      });
      p.bag = p.bag
        .filter(t => ["kit", "chalk", "matches"].includes(t.what))
        .concat(p.bag.filter(t => t.what === "cells").slice(0, 1));
      mouse.a = 0.4;
      T.packed = false;
      Object.assign(HOUSE, { x: X0, y: Y0 });
      world.thing.mode = "gone";
      on = true;
      packed = true; // the game's own hint about the pack: the lesson says it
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
        T.packed = packs.gone = true;
        unlock();
        world.stow(p, "slip", { text: NOTE });
        Object.assign(p, { level: 1, x: X(HATCH[0]) - 0.6, y: Y(HATCH[1]), look: Math.PI });
        mouse.a = Math.PI;
        view.snap();
        next(STEPS.findIndex(s => s.id === "light"));
      } else next(0);
      wear(p);
      buttons();
    }
    T.go = id => next(STEPS.findIndex(s => s.id === id));
    Object.defineProperty(T, "foe", { get: () => foe });
    // the menu, while this is all there is: nobody to save for, and it leaves the lesson rather than the tunnels
    const quitWith = $("quit").onclick,
      QUIT = $("quit").textContent;
    $("quit").onclick = leave;
    $("quit").textContent = "Leave the tutorial";
    if (where === "servers") toServers();
    else start(where);
  }

  $("ttut").onclick = () => cut(() => lesson());
  if (self.CATACOMBS) self.CATACOMBS.tutorial = T;
  // ?test=tutorial starts in the bedroom, ?test=cellar at the foot of the ladder, ?test=servers at the practice
  // server: test links, as loop.js has
  const at = /[?&]test=(tutorial|cellar|servers)\b/.exec(location.search);
  if (at) lesson(at[1]);
})();
