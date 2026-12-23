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
    const NOTE =
        "People say there is a skeleton down in the cellar, and that it walks. The chest is at the far end, past the barrels.",
      HATCH = [8.35, 3.45],
      CHEST = [-10.2, 5],
      PACK = [11.3, 0.7],
      STAND = [0.4, 1.85], // the nightstand, with his flashlight in it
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
        [0, "cabinet", 3.42, -5.08, 0, 0.4, 0.28],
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
            search: ["cabinet", "stand"].includes(t[1]) || (real && SEARCH.includes(t[1])) ? t[1] : undefined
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
      !on || served
        ? real.near(p, r)
        : frozen
          ? null
          : packHere(p)
            ? { kind: "tut", say: "pick up your backpack" }
            : doorHere(p)
              ? { kind: "tut", say: has("doorkey") ? "unlock the door" : "open the door" }
              : real.near(p, r);
    // every prompt says what the thing is, as the real game's do (Ric, 2026-12-22: "it says e to interact. not e to look
    // in the bucket like it says in the game")
    NAMES.slip = "note";
    VERB.cabinet = "open the cabinet";
    TITLE.cabinet = "The cabinet";
    VERB.stand = "open the nightstand";
    TITLE.stand = "The nightstand";
    NONE.stand = ["Nothing else in there."];
    NONE.cabinet = ["Plates, and nothing else."];
    world.RULES.fixed.push("doorkey", "flashlight"); // no Drop: there is no going on without them
    DO.use = p => {
      if (!on || served || p.climb) return real.use(p);
      if (frozen) return null; // a climb begun now would never end, and nothing opens on a ladder
      if (packHere(p)) {
        T.packed = packs.gone = true;
        world.stow(p, "doorkey"); // the key to the storeroom
        world.stow(p, "slip", { text: NOTE });
        wear(p);
        Sounds.play("pack-open");
        buttons();
        return "took";
      }
      if (doorHere(p)) {
        if (has("doorkey") && !T.torch) say("Get your flashlight first. It's in your nightstand.", 3);
        else if (has("doorkey") && !(p.charge > 0)) say("Put batteries in your flashlight first.", 3);
        else if (has("doorkey")) {
          p.bag = p.bag.filter(t => t.what !== "doorkey");
          unlock();
        } else say("It's locked. The key is in your backpack.", 3);
        return null;
      }
      const o = real.near(p);
      if (o && ["cabinet", "stand"].includes(o.search) && unpacked()) return null;
      if (o && o.kind === "well" && !o.down && step && step.id !== "back") {
        say(
          foe && foe.phase !== "dead"
            ? "Kill the skeleton first."
            : T.crowbar
              ? "Not yet."
              : "Get what's in the chest first.",
          3
        ); // what is left of the lesson down here needs him down here
        return null;
      }
      return real.use(p);
    };
    /* his batteries, chalk and books are in the backpack, so not before he has it */
    const unpacked = () => on && !served && !T.packed && (say("Find your backpack first.", 2.5), true);
    const unlit = () =>
      on &&
      !served &&
      !T.loaded &&
      !(me().charge > 0) &&
      (say(T.torch ? "It's empty. It needs batteries." : "Get your flashlight first.", 2.5), true);
    for (const [n, not] of [
      ["toggle", unlit],
      ["chalk", unpacked]
    ]) {
      const was = DO[n];
      DO[n] = (...a) => (not() ? null : was(...a));
    }
    const openPaper = papers.open;
    papers.open = (w, ...a) => (w && unpacked() ? undefined : openPaper(w, ...a));
    const lightOf = world.lightOf;
    world.lightOf = p => (on && !served && p && papers.showing && p.level === 0 ? 1 : lightOf(p)); // a pack is opened by daylight up here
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
    /* It stands still till it is hit or `T.hold` runs out, while he has anything open (every hit shut what he was
       searching: Ric, 2026-12-22, "the guy getting hit sound keeps playing when i open things"), and it rests longer after a
       hit than the real ones do ("the skeleton attacks too fast. dont let it attack yet"). */
    const REST = 8;
    world.mobs.tick = dt => {
      if (!on) return real.mobs(dt);
      if (foe && foe.phase === "walk" && ((T.hold = Math.max(0, (T.hold || 0) - dt)) > 0 || papers.showing)) return;
      const was = me().boned;
      world.mobs.bones(dt);
      if (foe && me().boned !== was) Object.assign(foe, { rest: REST, halt: 3 });
    };
    function raise() {
      // in the light, where he is already looking (`leave` holds until there is room): turning him does not last, the mouse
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
        s: 0.4,
        white: true // paler than the real ones, so it is easy to see (Ric, 2026-12-22; `bonewalker` in person2d.js)
      };
      world.mobs.state.bones.push(foe);
      Sounds.play("rattle");
    }
    const fill = (what, slots, L = 1) => {
      const o = T["props" + L].find(q => q.what === what && !q.filled);
      o.filled = true;
      const b = world.box(o);
      b.slots = slots.map(s => s && { id: "tut" + (T.n = (T.n || 0) + 1), ...s });
      return b;
    };

    /* ---- the map: this house and its cellar, not the quarry (Ric, 2026-12-22: "it should be a map of the house and the
       secound floor"). The pictures are baked from this plan by tools/build-house-maps.cjs: run it when a wall or a
       piece of furniture moves (test/page.test.mjs goes red until you do). Where he is shows on the first sheet only, as in the game. ---- */
    // k: paper pixels to a metre; cx, cy: the spot in the middle of the sheet
    const SHEETS = [
      { title: "Your house", k: 64, cx: 3.35, cy: 0.6 },
      { title: "The cellar", k: 57, cx: -0.7, cy: 3.1 }
    ].map(({ title, k, cx, cy }) => ({ title, k, x0: cx - 645 / k, y0: cy - 465 / k }));
    T.house = {
      sheets: SHEETS,
      plan,
      things: THINGS,
      /* everything the pictures are drawn from, in words, to tell whether they are out of date */
      drawn: () =>
        JSON.stringify([
          SHEETS,
          THINGS,
          plan.map(f => {
            let s = "";
            for (let y = -6; y < 11; y += 0.25)
              for (let x = -12; x < 13; x += 0.25) s += Math.round(f(x, y) * 20) + ",";
            return s;
          })
        ])
    };
    function sheets() {
      const hatch = [[X(HATCH[0]), Y(HATCH[1]), 1]];
      return SHEETS.map(({ k, x0, y0 }, L) => {
        const name = (n, x, y) => ({ n, x: (x - x0) * k, y: (y - y0) * k, a: 0 });
        return {
          L,
          box: [X(x0), Y(y0), X(x0 + 1290 / k), Y(y0 + 930 / k)],
          src: `map/house-${L + 1}.png`,
          ups: L ? hatch : [],
          downs: L ? [] : hatch,
          names: L
            ? [name("Barrels", -5.2, 5), name("Chest", -9.3, 6.1), name("Ladder", 8.1, 4.4)]
            : [
                name("Bedroom", 2.2, 2.65),
                name("Kitchen", 1.8, -3.9),
                name("Bathroom", 2.9, 5.35),
                name("Living room", 9.4, -2.3),
                name("Hall", 5.5, -4.4),
                name("Cellar", 7.95, 4.35)
              ]
        };
      });
    }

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
    const atStand = () =>
      papers.showing === "search" && me().level === 0 && Math.hypot(me().x - X(STAND[0]), me().y - Y(STAND[1])) < 2;
    const atChest = () => papers.showing === "search" && Math.hypot(me().x - X(CHEST[0]), me().y - Y(CHEST[1])) < 2.5;

    /* the thing in the open pack to click next says its name, as it does under the mouse */
    function point(sel) {
      if (!papers.showing || !$("papers").querySelectorAll) return;
      for (const b of $("papers").querySelectorAll(".pp-it.ask"))
        if (!sel || !b.matches(sel)) b.classList.remove("ask");
      const b = sel && papers.showing === "pack" && $("papers").querySelector(`.pp-it${sel}`);
      if (b) b.classList.add("ask");
    }
    const inPack = () => `Open your backpack. ${press("pack", "Pack")}`;
    /* a book out of the pack: click it, look, put it away */
    const book = (w, name, what) => ({
      id: "see-" + w,
      t: () =>
        papers.showing === w
          ? `This is ${name}.`
          : papers.showing === "pack"
            ? `${picks()} ${name}.`
            : "Look in your backpack.",
      m: () =>
        papers.showing === w ? [what, "Put it away when you're done."] : papers.showing === "pack" ? what : inPack(),
      go: () => (T.seen = false),
      each: () => {
        point(`[data-o="${w}"]`);
        if (papers.showing === w) T.seen = true;
      },
      done: () => T.seen && papers.showing !== w,
      end: () => point(null)
    });
    /* it is still down here, however far he ran (the rules forget one with nobody near: `lose`) */
    const still = () => {
      if (foe.phase !== "dead" && !world.mobs.state.bones.includes(foe)) world.mobs.state.bones.push(foe);
    };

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
        t: "Find your backpack.", // never where it is (Ric, 2026-12-22)
        m: () => moving(),
        done: () => T.packed
      },
      // what is in the pack, by clicking it (Ric, 2026-12-22: "it should explain the stuff in your backpack. like make you
      // click the stuff"), only the map, the notebook and the Guide: the kit is shown when he is hit
      // (same day: "it doesnt need to explain first aid kit untill you get hit"). The knife in the kitchen cabinet is never mentioned (same day: "the knife is an easter egg").
      book("map", "the map", "It's this house. The arrow at the side turns to the cellar."),
      {
        // he finds the note in it himself, by the dot on its tab (Ric, 2026-12-22: "directing them to the note. And
        // mentioning that new notes have dot on them")
        ...book("notes", "the red notebook", "Every note you find is kept in here."),
        t: () =>
          papers.showing === "notes"
            ? T.seen
              ? "Read the note."
              : `${picks()} the tab with a dot.`
            : papers.showing === "pack"
              ? `${picks()} the red notebook.`
              : "Look in your backpack.",
        m: () =>
          papers.showing === "notes"
            ? T.seen
              ? "Put the notebook away when you're done."
              : "A dot means a note you haven't read."
            : papers.showing === "pack"
              ? "Every note you find is kept in here."
              : inPack(),
        each: () => {
          point('[data-o="notes"]');
          const t = me().bag.find(t => t.what === "slip");
          if (!t || (papers.showing === "notes" && papers.read(t.id))) T.seen = true;
        }
      },
      {
        // he looks it up himself; it never opens by itself (Ric, 2026-12-22: "it shouldnt open the cataguide", "since the
        // note says skeliton make them research the skeliton page")
        id: "guide",
        t: () => (T.seen ? "Read what it says." : "Find skeletons in the Cata Guide."),
        m: () =>
          papers.showing === "guide"
            ? T.seen
              ? "Put it away when you're done."
              : T.book && T.book.shut
                ? `${picks()} the cover to open it.`
                : T.book && T.book.showing === "contents"
                  ? `${picks()} Skeletons in the list.`
                  : `${picks()} a page to turn to the contents.`
            : papers.showing === "pack"
              ? `It's the thin green book on the right. ${picks()} it.`
              : `It's in your backpack. ${press("pack", "Pack")}`,
        go: () => (T.seen = false),
        each: () => {
          point('[data-o="guide"]');
          if (papers.showing === "guide" && T.book && T.book.showing === "walldead") T.seen = true;
        },
        done: () => T.seen && papers.showing !== "guide",
        end: () => point(null)
      },
      {
        // the backpack, then this, then down (Ric, 2026-12-23: "It should go backpack. Then flashlight in the nightstand.
        // Then the tunnel")
        id: "take-torch",
        t: () => (atStand() ? "Take the flashlight." : "Get your flashlight."),
        m: () => (atStand() ? `${picks()} it.` : "It's in the nightstand, by your bed."),
        late: () =>
          atStand() ? `${picks()} it.` : "Your bedroom is where you started. The nightstand is next to the bed.",
        done: () => T.torch,
        end: () => {
          if (papers.showing) papers.open(null);
          act("leaveOff");
        }
      },
      {
        // the flashlight starts empty, so the first change of batteries is by daylight, before he needs it (Ric, 2026-12-22:
        // "had them put the battery in the flashlight before going down", in place of the sketchbook)
        id: "torch",
        need: "cells",
        t: () => (papers.showing === "pack" ? "Put batteries in your flashlight." : "Look in your backpack."),
        m: () => (papers.showing === "pack" ? `It's empty. ${picks()} the batteries, then Use.` : inPack()),
        each: () => {
          const ids = me().bag.filter(t => t.what === "cells");
          point(ids.length ? `:is(${ids.map(t => `[data-t="${t.id}"]`).join()})` : null);
        },
        done: () => me().swap > 0 || me().charge > 0,
        end: () => {
          me().swapOut = null; // it was empty: no dead set comes out of it
          T.loaded = true;
          point(null);
        }
      },
      {
        id: "worn",
        t: "Batteries run out.",
        m: ["The light gets dimmer as they do.", "When it dies, change them the same way."],
        go: () => (T.fitted = false),
        each: () => {
          // new batteries switch it on: off again, so turning it on is still his to do in the dark
          if (!T.fitted && !me().swap) {
            T.fitted = true;
            me().lamp = false;
          }
        },
        done: () => T.fitted && T.age > 6 && !papers.showing
      },
      {
        id: "door",
        t: () => (papers.showing === "pack" ? "Close your backpack." : "Unlock the cellar door."),
        m: () =>
          papers.showing === "pack"
            ? touch
              ? "Tap Close the pack."
              : press("pack")
            : [
                "It's in the hall, by your bedroom. The key was in your backpack.",
                touch ? "Your map is in your backpack too." : `${press("map")} to open your map.` // no Map button on a phone
              ],
        done: () => T.open
      },
      {
        id: "hatch",
        t: "Climb down.",
        m: () => `The hatch is in this room. ${press("use", "Use")} to go down.`,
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
        t: "Leave a chalk mark.",
        m: () => `${press("chalk", "Chalk")} to chalk the floor or a wall.`,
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
            : `${press("use", "Use")} at rubbish, crates and barrels.`,
        // one thing gone through and put away, or a minute and a half of not finding any. His light stays good down here: he has
        // been shown the batteries upstairs (Ric, 2026-12-22: "Make it so the batteries don't run out when your downstairs")
        go: () => (T.seen = false),
        each: () => {
          if (papers.showing === "search") T.seen = true;
        },
        done: () => (T.seen || T.age > 90) && !papers.showing
      },
      {
        id: "chest",
        go: () => (me().lamp = true),
        t: () => (atChest() ? "Take the crowbar." : "Find the chest."),
        m: () => (atChest() ? `${picks()} it.` : "It's past the barrels."),
        late: () => (atChest() ? "It goes in your hand." : "It's at the far end from the ladder, past three barrels."),
        done: () => me().arm === "crowbar",
        end: () => {
          T.crowbar = true;
          if (papers.showing) papers.open(null);
          act("leaveOff");
        }
      },
      {
        id: "swing",
        t: "Try the crowbar.",
        m: () => `${press("swing", "Swing")} to attack. You hit whatever is in front of you.`,
        go: () => (T.swung = 0),
        each: () => {
          if (me().swing > 0) T.swung = T.swung || T.age;
        },
        done: () => T.swung && T.age > T.swung + 0.9
      },
      {
        // the way out, and then it is there (Ric, 2026-12-22: "it says get to the ladder. then the skeliton pops up and you
        // should get hit by it. so you have to heal. after you kill it then you can leave")
        id: "leave",
        t: "Get to the ladder.",
        m: "It's at the other end, where you came in.",
        done: () => {
          const p = me();
          return (
            !papers.showing &&
            Math.hypot(p.x - X(CHEST[0]), p.y - Y(CHEST[1])) > 3.4 &&
            (p.lamp || T.age > 20) &&
            world.levels[1].ray(p.x, p.y, p.look, 3.2) > 1.5 // room for it, where he is looking
          );
        }
      },
      {
        id: "there",
        t: "",
        go: () => {
          me().lamp = true;
          raise();
          T.hold = 1e9;
        },
        done: () => T.age > 1.2
      },
      {
        id: "hit",
        t: "Hit the skeleton.",
        m: () =>
          T.fell ? "It gets back up. Keep hitting it." : `${press("swing", "Swing")} when it's in front of you.`,
        go: () => {
          T.hold = 0.8;
          T.fell = false;
          T.boned = me().boned;
        },
        /* It always gets one hit in, so everybody learns to heal (Ric, 2026-12-22: "Always one hit"). The first blow puts it
           down; up again, it comes straight through any more till it has hit him, and those take nothing from it. */
        each: () => {
          if (me().boned !== T.boned) return;
          still();
          if (T.fell && foe.phase === "walk") T.up = true;
          if (!T.fell && foe.phase === "down") {
            T.fell = true;
            T.up = false;
            T.hp = foe.hp;
            T.hold = 0;
          } else if (T.fell && T.up && ["down", "dead"].includes(foe.phase)) foe.phase = "walk";
          if (T.fell) foe.hp = T.hp;
        },
        done: () => me().boned !== T.boned
      },
      {
        // at once, not after a chase: he had to kill it before this showed (Ric, same day)
        id: "heal",
        need: "kit",
        /* No freeze (Ric, 2026-12-23: "make it so when the skeleton dies you dont have the game paused to do the medkit"). It
           rests after a hit and stands still while the pack is open, so there is time; killed first, he heals after. */
        t: "Stop the bleeding.",
        each: still,
        go: mend,
        m: () =>
          papers.showing === "pack"
            ? "Pick the first aid kit, then Use."
            : `Open your backpack. ${press("pack", "Pack")}`,
        done: () => (me().hp > 0.99 && !me().bleed) || me().level === 0, // or killed it and climbed out bleeding
        end: () => (foe.halt = Math.max(foe.halt, 2.5))
      },
      {
        id: "kill",
        t: "Kill the skeleton.",
        m: () => `${press("swing", "Swing")}. Keep hitting it until it stays down.`,
        each: still,
        done: () => foe.phase === "dead"
      },
      {
        id: "back",
        t: "Go up the ladder.",
        m: () => `It's at the other end from the chest. ${press("use", "Use")} to climb up.`,
        done: () => me().level === 0 && !me().climb
      },
      // asked every frame, in case another fade is still running
      { id: "end", stop: true, t: "", done: () => (busy || cut(toServers), false) }
    ];
    const Guide = self.CatacombsGuide; // held, so the lesson can turn it to a page
    self.CatacombsGuide = (...a) => (T.book = Guide(...a));
    const el = $("tut");
    const PNOTE = $("pnote").textContent,
      HEAL = STEPS.find(s => s.id === "heal");
    let shown = "";
    const str = v => (typeof v === "function" ? v() : v) || "";
    function words() {
      const low = T.low && step && step.id === "kill", // no freeze: that stretch never stops for him
        w = served ? lobby() : !on || state !== "play" || !step ? [] : low ? ["Use your first aid kit.", HEAL.m] : null,
        t = w ? w[0] || "" : str(step.t),
        m = t ? [].concat(str(w ? w[1] : step.late && T.age > 40 ? step.late : step.m)) : []; // somebody who is stuck is told more
      el.classList.toggle("served", served && state !== "play"); // the pages of the practice server, which make room for it
      el.classList.toggle("guide", papers.showing === "guide");
      el.classList.toggle("beside", ["pack", "guide", "notes", "draw", "map", "search"].includes(papers.showing)); // off the page he is reading
      const waits = on && !served ? "The tutorial waits while you're in here. The real game doesn't." : PNOTE;
      if ($("pnote").textContent !== waits) $("pnote").textContent = waits;
      const k = t + "|" + m.join("|") + "|" + el.className;
      el.hidden = !t;
      if (k === shown || !t) return void (shown = t ? shown : "");
      shown = k;
      el.innerHTML = `<div class="scrap" style="--r:-.5deg"><span class="p"><h2></h2>${"<p></p>".repeat(m.length)}</span></div>`;
      el.querySelector("h2").textContent = t;
      el.querySelectorAll("p").forEach((p, i) => keyed(p, m[i]));
      if (self.CatacombsScraps) {
        el.firstChild._paper = { seed: 40 + (served ? t.length : STEPS.indexOf(step)), torn: "rb" };
        CatacombsScraps.lay(el.firstChild);
      }
      foot();
    }
    /* where the words end, for the practice server's pages, which start under them (page.css) */
    function foot() {
      if (el.hidden || !el.getBoundingClientRect || !document.documentElement) return;
      document.documentElement.style.setProperty("--tut-foot", Math.round(el.getBoundingClientRect().bottom) + "px");
    }
    addEventListener("resize", foot);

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
      $("papers").classList.toggle("day", p.level === 0);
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
      const found = p.torchless && p.bag.findIndex(t => t.what === "flashlight");
      if (found !== false && found >= 0) {
        // out of the nightstand and into his hand, not the pack
        p.bag.splice(found, 1);
        p.torchless = false;
        p.charge = 0;
        T.torch = true;
      }
      if (T.loaded) p.charge = 1; // it never runs down in the lesson
      if (step.done() && !p.climb) next(); // never a freeze on the ladder
    }
    world.tick = (dt, i) => {
      if (on && !served && (frozen || goingUp || state === "pause")) return; // its menu waits, or he is hit while reading Controls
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
      if (on && step && step.need && !has(step.need) && !me().swap)
        world.stow(me(), step.need, step.need === "kit" ? { left: 1 } : undefined);
      if (on && frozen && step && state === "play" && step.done()) next();
      if (served) practising();
      pageFocus();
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
      pageFocus();
    }
    /* its first button, so A or Enter presses it. Asked again each frame while nothing has it: the going-in page hides this one
       at first, and a hidden button cannot be focused, so the first press did nothing (2026-12-23) */
    function pageFocus() {
      const d = $("tutpage"),
        at = document.activeElement;
      if (d.hidden || (at && at !== document.body)) return;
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
      $("papers").classList.remove("day");
      if (papers.maps) papers.maps(null); // the quarry's own again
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
        charge: 0, // empty till he puts the batteries in
        hp: 1,
        bleed: 0,
        arm: null
      });
      p.bag = p.bag
        .filter(t => ["kit", "chalk", "matches"].includes(t.what))
        .concat(p.bag.filter(t => t.what === "cells").slice(0, 2)); // one to put in, one spare
      mouse.a = 0.4;
      T.packed = false;
      if (papers.unread) papers.unread(); // the lesson's note is new every time
      if (papers.maps) papers.maps(sheets());
      Object.assign(HOUSE, { x: X0, y: Y0 });
      world.thing.mode = "gone";
      on = true;
      packed = true; // the game's own hint about the pack: the lesson says it
      const kitchen = fill("cabinet", [{ what: "knife" }], 0); // an easter egg: nothing says it is there (EASTER_EGGS.md)
      const bedside = fill("stand", [{ what: "flashlight", charge: 0, on: false }], 0);
      bedside.shown = bedside.slots.length;
      kitchen.shown = kitchen.slots.length; // open the doors and there they are: turning things over is for the cellar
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
      T.loaded = T.torch = false;
      p.torchless = true; // it is in the nightstand
      if (where === "cellar") {
        T.packed = packs.gone = T.torch = T.loaded = true;
        p.torchless = false;
        p.charge = 1;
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
