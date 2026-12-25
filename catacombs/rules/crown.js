/* The King's Crown (docs/KINGS-CROWN.md), built 2026-12-03 (Ric: "Do. All 4 stages please"). The prizes a server's
   players lead and aid, and the first of them all the way through: the letter, the confession that gains a line at
   each place solved, the skull wall and its niche, Jacques's note in pigpen, the second man's letter on floor 2's Rue
   d'Enfer plaque and the hidden way behind it, the cellar's heaps and the red candle that shows the third man's footprints out across floor 2 to where he lies, the three map pieces, the lead coffin,
   the wall dead of the crypt, and the award. Rules only, like core.js: nothing here draws or listens for keys. Every
   change is made through an action (multi.js), and everything it holds is in `save`/`load`, so a server stays one
   world. The places are in ground.js (`crownPlaces`); the screens are draw/crown.js.

   What changes each game (KINGS-CROWN.md, Part 4) is drawn once from the game's number, so everybody on a server has
   the same answers: which skull, which second man, the cipher's key and which way on from the cellar. Single player is as it was: none
   of the crown's places answer until somebody leads it. */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./dmath.js"));
  else (root.CatacombsCrown = make(root.CatacombsMath)).source = String(make); // its own text, for multi.js `build`
})(typeof self !== "undefined" ? self : this, function (Dm) {
  "use strict";
  const Math = Dm.math; // the same maths on every device: rules/dmath.js
  const PRIZES = [
    {
      id: "crown",
      name: "The King's Crown",
      level: "Medium",
      line: "Taken from a king's coffin in 1786. Never seen again.",
      built: true
    },
    {
      id: "mechanic",
      name: "The Mechanic's Cap",
      level: "Easy",
      line: "Three machines keep the water out. The city pays you to fix them.",
      built: true
    },
    { id: "grail", name: "The Holy Grail", level: "Hard", line: "It needs no introduction." },
    {
      id: "ledger",
      name: "The Smuggler's Ledger",
      level: "Easy",
      line: "A smugglers' logbook, kept dry since the 1700s."
    },
    {
      id: "wallet",
      name: "The Hardware Wallet",
      level: "Medium",
      line: "Millions, in a case a man ran into the dark with."
    },
    { id: "drug", name: "The Drug", level: "Hard", line: "Lost in 1944. Said to be pure joy." }
  ];
  // only these two (Ric, 2026-12-20: "remove it so its just the dozen and bakers dozen"); an older save keeps its own answer
  const COUNTS = [
    [12, "by the dozen"],
    [13, "by the baker's dozen"]
  ];
  // skulls in a row of the Innocents wall: the baker's dozen is the last (Ric, 2026-12-24: "should only be 13 wide")
  const ACROSS = 13;
  const ROWS = ["the first", "the second", "the third", "the fourth", "the fifth"];
  const MEN = { R: "René", U: "Urbain", E: "Étienne", D: "Denis", N: "Nicolas", F: "François" };
  /* The three gravediggers, in the order they are listed, with their surnames and marks. Their first names are drawn
     each game from the plaque's letters, and one of the three is the second of his name (Ric, 2026-12-04: "Make it so
     one of the names has II next to it. They are the 2nd in their lineage. And that's the letter you press", and,
     asked which one, "Any of the three, by game"). */
  const SUR = [
    ["Morel", "cross"],
    ["Lenoir", "key"],
    ["Fayet", "spade"]
  ];
  /* Ric, 2026-12-04: the note leads you to the plaque, and the plaque says what to press ("Under the plaque. It should
     say 'the first letter of the 2nd'. Not the clue. The clue should be leading you to the plaque"). */
  const STREET = "RUE D'ENFER",
    NOTE = "RUE D'ENFER, ONE FLOOR DOWN.",
    UNDER = "THE FIRST LETTER OF JR";
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  /* the papers share one place in the pack, and the pieces stack (core.js `placeOf`) */
  const PAPERS = ["letter", "confession", "note", "scrap", "gmap", "rednote"],
    CARRIED = ["confession", "note", "scrap", "piece", "gmap", "rednote", "gskull", "crown"];
  /* The scrap in the chest, Ric's words (2026-12-04): the red candle, the green, the footprints, the skeleton. */
  const RIDDLE = [
    "Clothe a flame in what the fallen spilled.",
    "Seek the forest’s colour on the barren stone.",
    "Follow the journey that outlived its traveller.",
    "Stop where the traveller did."
  ];
  /* {0}, {1} and {2} are the three men's first names in this game (`said`). */
  const LINES = {
    wall: "{0}'s wall: opened. A note in his marks. The cipher key is on this page. Shut it behind you, {0} said, every time.",
    note: "{0}'s note: \"Rue d'Enfer, one floor down.\"",
    plaque: "{1}'s plaque: opened. He swore the knocking was the water.",
    chest: "{1}'s chest: \"" + RIDDLE.join(" ") + '"',
    map: "Where the three lines cross. Take nothing from him."
  };
  const T = { rattle: 20, grind: 30, near: 12, read: 3, red: 2.4, reach: 1.6, fit: 6, home: 15, push: 1.8, grab: 1.4 }; // push, grab: s he stands to the lid and to the crown

  function create(w) {
    // w: { levels, players, events, now, h32, game, fresh, room, pack, lay, noise, searched, mobs }
    let st = null;
    /* The answers, from the game's number (`h32`, the ground's own hash, so no die of the world's is spent). */
    function draw(game) {
      const h = k => w.h32(k * 977 + 13, k * 31 + 7, game * 41 + 901),
        c = COUNTS[Math.floor(h(1) * COUNTS.length)],
        row = Math.floor(h(2) * 5);
      const key = ABC.split("");
      for (let i = 25; i > 0; i--) {
        const j = Math.floor(h(10 + i) * (i + 1));
        [key[i], key[j]] = [key[j], key[i]];
      }
      // three different first letters off the plaque, and which of the three men is the second of his name
      const pool = "RUEDNF".split(""),
        first = pool.splice(Math.floor(h(3) * 6), 1)[0],
        second = pool.splice(Math.floor(h(40) * 5), 1)[0],
        third = pool[Math.floor(h(41) * 4)];
      // the second of his name is never the D: D for "the 2nd" is too easy a guess (Ric, 2026-12-04: "Make it so the 2nd
      // can never be the letter D. That's a cop out lol"). A D may still be one of the other two.
      const may = [first, second, third].map((l, k) => (l === "D" ? -1 : k)).filter(k => k >= 0),
        two = may[Math.floor(h(42) * may.length)];
      const men = [first, second, third].map((l, k) => ({
          l,
          name: MEN[l],
          sur: SUR[k][0],
          mark: SUR[k][1],
          ii: k === two
        })),
        man = men[two].l;
      return {
        count: c[0],
        countSaid: c[1],
        col: c[0] - 1,
        row,
        rowSaid: ROWS[row],
        men,
        two,
        man,
        name: MEN[man],
        key: key.join(""),
        heap: Math.floor(h(4) * 5),
        turn: Math.floor(h(5) * 4),
        den: Math.floor(h(6) * 3), // which way on from the cellar he lay in, until 2026-12-17; nothing reads it now
        // where on the gravediggers' sheet the tomb falls, and how each of the three drew his red line (`cut`; draw/crown.js)
        spot: [h(60), h(61)],
        ink: [h(62), h(63), h(64)]
      };
    }
    function blank(game) {
      return {
        a: draw(game),
        prizes: Object.fromEntries(PRIZES.map(p => [p.id, { lead: null, aid: [] }])),
        given: [],
        wall: { open: false, wrong: 0, loot: true },
        plaque: { open: false, wrong: 0, loot: true },
        piece3: false,
        door: false,
        lid: false,
        taken: false,
        king: false,
        risen: false,
        alive: [],
        won: null,
        near: {},
        fell: {},
        left: [],
        stirs: 0,
        once: {},
        order: null,
        home: null,
        found: [],
        lines: []
      };
    }
    st = blank(w.game);
    /* place 0 is the Innocents wall (floor 1), 1 and 2 the plaque and the cellar (floor 2), 3 the crypt and 4 the way up to
       its bone door (floor 3: Ric, 2026-12-04: "i want the kings crown to be on level three") */
    const L1 = () => w.levels[1],
      L2 = () => w.levels[2],
      place = n => {
        const l = w.levels[n === 0 ? 0 : n === 3 || n === 4 ? 2 : 1]; // 5, where he lies, is on floor 2
        return l && l.Q && l.Q.crown ? l.Q.crown().find(f => f.n === n) : null;
      };
    const thing = (f, what) => f && f.things.find(t => t.what === what);
    const on = p => {
      for (const k in st.prizes) {
        const q = st.prizes[k];
        if (q.lead === p.id || q.aid.includes(p.id)) return k;
      }
      return null;
    };
    const live = () => st.prizes.crown.lead != null,
      job = () => st.prizes.mechanic.lead != null; // the Mechanic's Cap: its machines are works.js's
    const near = (p, L, x, y, r) => p && !p.out && !p.dead && p.level === L && Math.hypot(p.x - x, p.y - y) < r;
    const ok = p => p && !p.out && !p.dead && !p.climb && !p.into;

    /* ---- the prize menu (Screen 2): five lead, anybody aids, nobody leads two ---- */
    function prize(p, id, how) {
      const q = st.prizes[id];
      if (!q || !p) return false;
      const was = on(p);
      if (how === "off") {
        if (was !== id) return false;
        off(p);
        return true;
      }
      if (was) off(p);
      if (how === "lead") {
        if (q.lead != null || !PRIZES.find(x => x.id === id).built) {
          if (was) back(p, was);
          return false;
        }
        q.lead = p.id;
      } else if (how === "aid") {
        if (q.lead == null) {
          if (was) back(p, was);
          return false;
        }
        q.aid.push(p.id);
      }
      // whoever hosts leads (Ric, 2026-12-11: "Whoever is host is leading. In reality leading is a thing of the past it's
      // just hosting and not hosting"): the one who takes a server over takes the lead, and whoever had it aids
      else if (how === "host") {
        if (!PRIZES.find(x => x.id === id).built) {
          if (was) back(p, was);
          return false;
        }
        if (q.lead != null && q.lead !== p.id) q.aid.unshift(q.lead);
        q.lead = p.id;
      } else return false;
      w.events.push({ type: "prize", who: p.id, id, how });
      return true;
    }
    function off(p) {
      for (const k in st.prizes) {
        const q = st.prizes[k];
        if (q.lead === p.id) {
          q.lead = q.aid.length ? q.aid.shift() : null;
        }
        q.aid = q.aid.filter(i => i !== p.id);
      }
    }
    function back(p, id) {
      const q = st.prizes[id];
      if (q.lead == null) q.lead = p.id;
      else q.aid.push(p.id);
    }
    /* Going in on the crown: the letter and the confession, once each (a confession lost is on your body: Part 7), and one
       set of batteries on top of the three everybody goes in with (Ric, 2026-12-04: "when you do the kings crown you get 3
       extra batteries", then 2026-12-05: "do just 1 not 3 more"). Batteries share one place in the pack, so they always
       fit. This runs on the surface, after the pack was filled to three on joining, so going down tops nothing up past
       four and takes nothing away. */
    const EXTRA_CELLS = 1;
    /* The letter and the confession are each player's own, one of each per game (2026-12-09): `w.pack` shares a paper with
       everybody, so an aid going in used to hand the lead a second letter and confession with fresh ids. They are tucked
       in the notebook (always room) and put straight in the bag, never shared, and never given to somebody who has one. */
    function ready(p) {
      if (on(p) === "mechanic") return w.works().ready(p);
      if (on(p) !== "crown" || st.given.includes(p.id)) return false;
      st.given.push(p.id);
      tidy(p);
      for (const what of ["letter", "confession"])
        if (!p.bag.some(t => t.what === what))
          p.bag.push(w.fresh(what, what === "confession" ? { lines: [], man: st.a.man } : {}));
      for (let i = 0; i < EXTRA_CELLS; i++) {
        const t = w.fresh("cells");
        if (w.room(p, "cells")) w.pack(p, t);
        else w.lay(p, t);
      }
      handOn(p);
      poemTo(p);
      return true;
    }
    /* Everything the team has found, for whoever comes to the crown after it was found (Ric, 2026-12-09: "give late
       joiners all the papers too"). Every prize's papers are to work this way (Ric, same day: "how the crowns papers
       works is how all the other missions would work"; KINGS-CROWN.md Part 1). Those already in the game got their copies when it was taken (`share` in core.js);
       somebody joining later gets one of each here, once, from `ready`: the note blank, for his own cipher work, and the
       pieces unless he already has the gravediggers' map they make. Only copies of papers: no search is refilled. */
    const FOUND = ["note", "piece", "scrap", "rednote"];
    function handOn(p) {
      const hasMap = p.bag.some(t => t.what === "gmap");
      // the lines the team has earned, in the order they were earned (Ric, 2026-12-09: "give them the confession lines too")
      for (const t of p.bag)
        if (t.what === "confession") for (const k of st.lines || []) if (!t.lines.includes(k)) t.lines.push(k);
      for (const f of st.found || []) {
        if (
          p.bag.some(t => t.id === f.id) ||
          (f.what === "piece" && (hasMap || p.bag.some(t => t.what === "piece" && t.n === f.n)))
        )
          continue;
        const t = f.what === "note" ? { ...f, typed: {}, done: false } : { ...f };
        if (f.what === "note" && st.solved) solve(t);
        p.bag.push(t);
      }
    }
    /* One letter and one confession in a pack: a second confession's lines are written into the first, in order, and it
       goes (saves from before 2026-12-09 hold the duplicates `ready` made). A paper carried twice under one id goes too. */
    function tidy(p) {
      const seen = new Set(),
        keep = {};
      p.bag = p.bag.filter(t => {
        if (PAPERS.includes(t.what) || t.what === "letter") {
          if (seen.has(t.id)) return false;
          seen.add(t.id);
        }
        if (t.what !== "letter" && t.what !== "confession") return true;
        const k = keep[t.what];
        if (!k) {
          keep[t.what] = t;
          return true;
        }
        if (t.what === "confession") for (const l of t.lines || []) if (!k.lines.includes(l)) k.lines.push(l);
        if (p.use === t.id) p.use = null;
        return false;
      });
    }
    /* The poem from the plaque's chest, once found, is the whole crown team's (2026-12-09): everybody on the crown who has
       gone in holds it and has its line on their confession, whoever took it, whether they died before or after, or came
       to the prize after the chest was emptied. Only the paper is given: the chest is never refilled, and its piece and
       candles stay where they are. */
    function poemTo(q) {
      if (!st.poem || !q || on(q) !== "crown" || !st.given.includes(q.id)) return;
      if (!q.bag.some(t => t.what === "scrap")) q.bag.push({ id: st.poem, what: "scrap" });
      for (const t of q.bag)
        if (t.what === "confession" && !t.lines.includes("chest")) {
          t.lines.push("chest");
          w.events.push({ type: "confession", who: q.id, key: "chest" });
        }
    }

    /* ---- where there is something to do (core.js `nearby`) ---- */
    function spots(p) {
      if (!live() || p.out) return [];
      const o = [];
      // Keep the original wall target and E prompt after solving it; only its contents become searchable.
      if (p.level === 0) {
        const f = place(0);
        if (f)
          o.push({
            kind: "crown",
            what: "wall",
            ...(st.wall.open ? { id: "crown-wall-niche", search: "niche" } : {}),
            level: 0,
            x: 234,
            y: 179.3
          });
      }
      if (p.level === 1) {
        const f = place(1),
          t = thing(f, "plaque");
        if (t)
          o.push({
            kind: "crown",
            what: "plaque",
            level: 1,
            x: t.x + Math.cos(t.a) * 0.6,
            y: t.y + Math.sin(t.a) * 0.6
          });
      }
      if (p.level === 2) {
        const d = thing(place(4), "bonedoor");
        if (d && !st.door)
          o.push({ kind: "crown", what: "door", level: 2, x: d.x + Math.cos(d.a) * 0.5, y: d.y + Math.sin(d.a) * 0.5 });
        const c = place(3),
          k = thing(c, "coffin");
        if (k && st.door && !st.taken)
          o.push({ kind: "crown", what: !st.lid ? "lid" : "crown", level: 2, x: k.x, y: k.y, r: 1.15 });
        // with the crown gone, the King still lies there, and looking at him is a choice (2026-12-08): once a crown
        else if (k && st.taken && !st.king) o.push({ kind: "crown", what: "king", level: 2, x: k.x, y: k.y, r: 1.15 });
      }
      return o;
    }
    /* E at one of them: the wall and the plaque open their close-ups (the page), the coffin is lifted and taken. */
    function use(p, o) {
      if (!ok(p) || !o) return null;
      if (o.what === "wall") return st.wall.open ? "niche" : "wall";
      if (o.what === "plaque") return "plaque";
      /* The crypt is shut by a wall of skulls with one gone from the middle, and the third man's own skull is the one that
         fits (Ric, 2026-12-04: "instead of a normal skull it should be named after the guy whose skull it is. you will
         need it for getting into the kings room", and "Gap in the bone door"). E only looks at it: the gap is pressed on
         the close-up (`setSkull`), with nothing written anywhere (Ric: "i want there to not be words explaining everything") */
      if (o.what === "door") return st.door ? null : "doorwall";
      /* the lid pushed off and the crown taken are both done with his hands, standing to it (`p.act`, core.js), and drawn
         as they happen (person2d.js; the coffin from `lidAt` and `takenAt`): Ric, 2026-12-04, "it shows an animation of
         you pushing it and it sliding off", "your character grabs it and puts it in his bag" */
      const at = Math.atan2(o.y - p.y, o.x - p.x);
      if (o.what === "lid") {
        if (st.lid) return null;
        st.lid = true;
        st.lidAt = w.now();
        p.act = { k: "push", at: w.now(), dur: T.push, a: at };
        mirror();
        w.noise(p.level, p.x, p.y, T.grind);
        w.events.push({ type: "lid", who: p.id, level: 2, x: o.x, y: o.y });
        return "lid";
      }
      if (o.what === "crown") {
        if (!st.lid || st.taken) return null;
        if (!w.room(p, "crown")) {
          w.events.push({ type: "full", who: p.id });
          return null;
        }
        st.taken = true;
        st.takenAt = w.now();
        p.act = { k: "grab", at: w.now(), dur: T.grab, a: at };
        // HORROR.md: the torches go one at a time, farthest first, the last nearest you; then, in the dark, he is gone
        st.order = torches()
          .map((t, i) => [i, Math.hypot(t.x - p.x, t.y - p.y)])
          .sort((a, b) => b[1] - a[1])
          .map(a => a[0]);
        mirror();
        w.pack(p, w.fresh("crown"));
        saw("crown", 2, o.x, o.y);
        w.events.push({ type: "crowntaken", who: p.id, level: 2, x: o.x, y: o.y });
        return "crown";
      }
      /* and only then, looking at him, the King himself gets up out of it, alone (Ric, 2026-12-04: "you press e to inspect
         the skeliton. it does the jumpscare and the skeliton spawns", and "Only the King"). Since 2026-12-08 this is the
         only way he gets up: taking the crown leaves him lying there, and whoever looks pays for it (mobs.js `king`). */
      if (o.what === "king") {
        if (!st.taken || st.king) return null;
        st.king = true;
        st.risen = true;
        if (w.mobs && w.mobs.king) w.mobs.king(p, o.x, o.y);
        mirror();
        return "king";
      }
      return null;
    }
    /* Set the third man's skull in the gap in the bone wall, from its close-up. */
    function setSkull(p) {
      if (!live() || !ok(p) || st.door) return null;
      const d = thing(place(4), "bonedoor");
      if (!d || p.level !== 2 || Math.hypot(p.x - d.x, p.y - d.y) > T.reach + 1) return null;
      const k = p.bag.findIndex(t => t.what === "gskull");
      if (k < 0) return "none";
      p.bag.splice(k, 1);
      st.door = true;
      st.doorAt = w.now();
      L2().gate("crypt", true);
      mirror();
      w.noise(p.level, p.x, p.y, T.grind);
      saw("bone", 2, d.x, d.y);
      w.events.push({ type: "bonedoor", who: p.id, level: 2, x: d.x, y: d.y });
      // the vault shakes down its sand on everybody near, as at the plaque (draw/crown.js `dust`)
      for (const q of w.players)
        if (near(q, 2, d.x, d.y, T.near)) w.events.push({ type: "dust", who: q.id, shake: true });
      return "set";
    }
    /* A line on every confession on the prize, wherever its owner is, when anybody solves a place (Part 6). Until
       2026-12-11 only those near the place (or, for the note, the map and the chest, only the one who did it) got it;
       Ric: "When someone accomplishes something everyone's notes get updated". */
    function told(L, x, y, key) {
      for (const q of w.players) {
        if (!q || on(q) !== "crown") continue;
        for (const t of q.bag)
          if (t.what === "confession" && !t.lines.includes(key)) {
            t.lines.push(key);
            w.events.push({ type: "confession", who: q.id, key });
          }
      }
      if (!(st.lines = st.lines || []).includes(key)) st.lines.push(key); // earned by the team, for whoever comes later (`handOn`)
    }

    /* A press on the skull wall, told to everybody by it: whoever has the wall open sees the same skull go in and what came
       of it (Ric, 2026-12-24: "i want everyone to be looking at the same wall so if someone clicks something everyone
       sees it"). One each, by `who`, so a page in the background keeps its own; `n` is how many are wrong in a row. */
    function pressed(p, row, col, r) {
      for (const q of w.players)
        if (q === p || near(q, 0, 234, 179.3, T.near))
          w.events.push({ type: "skullpress", who: q.id, by: p.id, row, col, r, n: st.wall.wrong });
    }
    /* Puzzle 1: a skull, by its row (0 at the top) and its place in the row (0 at the left). */
    function skull(p, row, col) {
      if (!live() || !near(p, 0, 234, 179.3, T.reach + 0.4) || !ok(p)) return null;
      if (st.wall.open) return "open";
      if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= 5 || col < 0 || col >= ACROSS)
        return null;
      /* Ric, 2026-12-03: three wrong in a row releases three skeletons, instead of a minute's rest. The wall is
         shared, so the attempts belong to it (and its save), not to a browser or an individual player's screen. */
      if (row !== st.a.row || col !== st.a.col) {
        w.noise(p.level, p.x, p.y, T.rattle);
        w.events.push({ type: "rattle", who: p.id, level: p.level, x: p.x, y: p.y, r: T.rattle });
        if (++st.wall.wrong < 3) {
          pressed(p, row, col, "wrong");
          return "wrong";
        }
        st.wall.wrong = 0;
        for (const q of w.players) if (near(q, 0, 234, 179.3, T.near)) w.events.push({ type: "skulltrap", who: q.id });
        if (w.mobs) w.mobs.rise(p, "crown-wall", 3);
        return "scare";
      }
      st.wall.open = true;
      st.wall.wrong = 0;
      pressed(p, row, col, "right");
      told(0, 234, 179.3, "wall");
      stir(p);
      saw("wall", 0, 234, 178.6);
      w.events.push({ type: "niche", who: p.id, level: 0, x: 234, y: 178.6 });
      return "right";
    }
    /* Ric, 2026-12-04: the opened slot is searched like a bag or body. Keep its contents in the crown save, outside
       ordinary boxes' refill cycle: closing it, another player or twenty minutes away must never duplicate a prize. */
    function container(o) {
      // the gravediggers' chest behind the plaque: the next map piece, the scrap and the candle it was wrapped round,
      // once, kept in the crown's save like the niche (Ric, 2026-12-04: "a room with a chest that has the next clue and
      // the next map")
      if (o && o.id === "1:crown:chest") {
        if (!st.plaque.open) return null;
        if (!st.plaque.box)
          st.plaque.box = {
            id: o.id,
            what: "chest",
            level: 1,
            x: o.x,
            y: o.y,
            shown: 0,
            s: w.h32((o.x * 13) | 0, (o.y * 7) | 0, w.game + 5),
            slots:
              st.plaque.loot === false
                ? [null, null, null, null]
                : [
                    w.fresh("piece", { n: 2 }),
                    w.fresh("scrap"),
                    w.fresh("candle", { left: 0.8, lit: false, red: true }),
                    w.fresh("candle", { left: 1, lit: false })
                  ]
          }; // and an ordinary candle beside the red one (Ric, 2026-12-05: "an extra candle in the chest with the red candle")
        return st.plaque.box;
      }
      if (!o || o.id !== "crown-wall-niche" || !st.wall.open) return null;
      if (!st.wall.box)
        st.wall.box = {
          id: o.id,
          what: "niche",
          level: 0,
          x: 234,
          y: 179.3,
          shown: 0,
          s: w.h32(234, 179, st.a.col + st.a.row * 24),
          slots: st.wall.loot ? [w.fresh("piece", { n: 1 }), w.fresh("note", { typed: {} })] : [null, null]
        };
      return st.wall.box;
    }
    /* Puzzle 3: a letter of the plaque, by its place in RUE D'ENFER. */
    function press(p, i) {
      const f = place(1),
        t = thing(f, "plaque");
      if (!live() || !t || !near(p, 1, t.x, t.y, T.reach + 0.6) || !ok(p)) return null;
      if (st.plaque.open) return "open";
      const c = STREET[i];
      if (!c || !/[A-Z]/.test(c)) return null;
      /* Ric, 2026-12-04: "It should be a danger if you get it wrong. Not just a minute wait", then "If you get it wrong it
         plays a bell and nothing happens. Get it wrong twice the burried man does a jump scare", and "Take the lock out".
         Then (Ric, 2026-12-06): a wrong letter just says "Incorrect" and nothing happens, and "3 picks before the sand guy
         comes out" — the third wrong in a row is the scare. Shared and saved, cleared by the scare and by the right letter. */
      if (c !== st.a.man) {
        if (++st.plaque.wrong < 3) return "wrong";
        st.plaque.wrong = 0;
        w.noise(p.level, p.x, p.y, T.grind);
        w.events.push({ type: "catches", who: p.id, level: p.level, x: p.x, y: p.y, r: T.grind });
        for (const q of w.players) if (near(q, 1, t.x, t.y, T.near)) w.events.push({ type: "plaquetrap", who: q.id });
        if (w.mobs) w.mobs.burst(p);
        return "scare";
      }
      st.plaque.wrong = 0;
      opened(p);
      return "right";
    }
    function opened(p) {
      // the second piece, the scrap and the candle are in the chest in the room behind it (`container`)
      st.plaque.open = true;
      L1().gate("enfer", true);
      const f = place(2);
      stir(p);
      told(1, p.x, p.y, "plaque");
      saw("plaque", 1, f.mouth[0], f.mouth[1]);
      w.events.push({ type: "slab", who: p.id, level: 1, x: f.mouth[0], y: f.mouth[1] });
      // the dust shaken down off the vault onto everybody near enough to see it (draw/crown.js `dust`)
      for (const q of w.players)
        if (near(q, 1, f.mouth[0], f.mouth[1], T.near)) w.events.push({ type: "dust", who: q.id });
    }
    /* a note filled in as decoded: what one decodes is decoded in everybody's (2026-12-11) */
    function solve(t) {
      t.done = true;
      for (const c of NOTE.split("")) if (ABC.includes(c)) t.typed[st.a.key.indexOf(c)] = c;
    }
    /* Puzzle 2: a letter typed under one of the note's shapes. A shape is its cell in the grids (0 to 25). */
    function cipher(p, id, cell, letter) {
      const t = p && p.bag.find(q => q.id === id && q.what === "note");
      if (!t || !(cell >= 0 && cell < 26)) return null;
      letter = String(letter || "")
        .toUpperCase()
        .slice(0, 1);
      if (letter && !ABC.includes(letter)) return null;
      if (letter) t.typed[cell] = letter;
      else delete t.typed[cell];
      const done = NOTE.split("")
        .filter(c => ABC.includes(c))
        .every(c => t.typed[st.a.key.indexOf(c)] === c);
      if (done && !t.done) {
        st.solved = true;
        for (const q of w.players) if (q && on(q) === "crown") for (const o of q.bag) if (o.what === "note") solve(o);
        told(p.level, p.x, p.y, "note");
        w.events.push({ type: "decoded", who: p.id });
      }
      return st.a.key[cell] === letter;
    }
    /* Puzzle 5: the three pieces put together (their torn edges fit only one way: the page lets them snap), and taken
       apart again. */
    /* The map and the pieces keep one id each for the whole game (2026-12-09). `w.pack` shares a paper with everybody,
       and fit and apart used to make a fresh map and three fresh pieces each time, so every round of them added a map
       or three more pieces to everybody else's pack. Now the map is shared once, under `st.gmap`, and the pieces
       come back under the ids they were found with (`st.found`), into his pack only: everybody else already has them,
       or the map. */
    function fit(p) {
      const k = [1, 2, 3].map(n => p.bag.find(t => t.what === "piece" && t.n === n));
      if (k.some(t => !t)) return false;
      p.bag = p.bag.filter(t => !k.includes(t));
      if (!st.gmap) st.gmap = w.fresh("gmap").id;
      // the pieces are shared, so a teammate handed the map still holds his own three: fitting them only puts them away,
      // never a second map under the same id (2026-12-09)
      if (!p.bag.some(t => t.what === "gmap")) w.pack(p, { id: st.gmap, what: "gmap", lined: !!st.lined });
      w.events.push({ type: "fitted", who: p.id });
      return true;
    }
    function unfit(p, id) {
      const k = p.bag.findIndex(t => t.id === id && t.what === "gmap");
      if (k < 0) return false;
      p.bag.splice(k, 1);
      for (const n of [1, 2, 3]) {
        const f = (st.found || []).find(f => f.what === "piece" && f.n === n);
        p.bag.push(f ? { ...f } : w.fresh("piece", { n }));
      }
      return true;
    }
    /* Lining the gravediggers' map up with floor 2's: where its middle is put, in metres, and how many quarter turns.
       It settles when it is within a few metres and turned the right way (they didn't draw north). */
    function line(p, id, x, y, q) {
      const t = p && p.bag.find(o => o.id === id && o.what === "gmap"),
        c = cut();
      if (!t || !c) return false;
      if (t.lined) return true;
      if ((((q | 0) % 4) + 4) % 4 !== st.a.turn || Math.hypot(x - c.x, y - c.y) > T.fit) return false;
      st.lined = true;
      for (const q of w.players) if (q) for (const o of q.bag) if (o.what === "gmap") o.lined = true; // lined for everybody (2026-12-11)
      told(p.level, p.x, p.y, "map");
      w.events.push({ type: "lined", who: p.id });
      return true;
    }
    /* The gravediggers' sheet: a square of floor 3 round the crypt, its crossing, and the turn it was drawn at. The tomb
       falls 6 to 12 m from the sheet's middle, the way the game's number says, so it is never on the corner where the
       three pieces meet (Ric, 2026-12-04: "can meet in a weird spot not right on the corner"). */
    function cut() {
      const f = place(3);
      if (!f) return null;
      const s = st.a.spot || draw(w.game).spot,
        a = s[0] * 6.283,
        r = 6 + s[1] * 6;
      return {
        x: f.x - Math.cos(a) * r,
        y: f.y - Math.sin(a) * r,
        size: 40,
        tomb: [f.x, f.y],
        turn: st.a.turn,
        ink: st.a.ink || draw(w.game).ink
      };
    }

    /* What can be read at a place: the plaques. The cellar wall had words cut in it, read by a candle set in its niche
       (*MY PIECE LIES WITH MY MARK.*); they came out on 2026-12-04 (Ric: "Remove this - The words in the wall"), and the
       cellar is read by the red candle's light (`prints`). */
    function readable(p) {
      if (!p || p.out || p.dead) return null;
      for (const n of [0, 1]) {
        const t = thing(place(n), "plaque");
        if (t && near(p, n ? 1 : 0, t.x, t.y, T.read)) return { what: "plaque", text: t.text, x: t.x, y: t.y };
      }
      return null;
    }
    /* The third man lies whole at the dead end of one of the cellar's three ways on (`den`, ground.js `DENS`; Ric,
       2026-12-04: "Put his skeleton farther away"), and searched he is a skull, a bone and the third piece, rolled up in
       the skull ("When you search it the skull bone and map piece"). Once the piece is taken he is bones like any. */
    /* Until both are taken, a refilled search of him (core.js `refill`, 20 minutes alone) still holds what is left of
       them (2026-12-09): his piece taken and his skull left behind, in a full pack, used to refill as ordinary bones, and
       with no skull the bone door could never open. What was taken is a bone in its place, so neither comes twice. */
    function filled(o, b) {
      if (!o || o.den == null || (st.piece3 && (st.gskull || st.door))) return;
      b.slots = [
        st.gskull || st.door ? w.fresh("bone") : w.fresh("gskull"),
        w.fresh("bone"),
        st.piece3 ? w.fresh("bone") : w.fresh("piece", { n: 3, skull: true })
      ];
    }
    /* The red candle from the chest (Ric, 2026-12-04): held and lit, its light shows what nothing else does, his
       footprints from long ago, fluorescent green, and him, green under it. In any other light, or in the dark, he is all
       but invisible and there is nothing to search ("If your not holding the candle. The skeleton is almost invisible and
       doesn't have a prompt to search"). Since 2026-12-17 the chest is at the end of one of the cellar's ways and the
       prints go back out from it, through the plaque and about 90 s across floor 2, to where he lies, the same every
       game (Ric: "the green footsteps lead back out and you have to go back into the maze and follow the footsteps for a
       while. Untill you stumble on his body"; ground.js `TRAIL`, `BODY`, crown place 5). `reds` is every red candle held
       lit on the floor, `sees` whether p can find him, and `prints` what the page draws. */
    const redIn = q => {
      const t = q.use && q.bag.find(x => x.id === q.use);
      return !!(t && t.red && t.lit && t.left > 0) && !q.out && !q.dead;
    };
    function reds(level) {
      return w.players.filter(q => q.level === level && redIn(q)).map(q => ({ x: q.x, y: q.y, r: T.red }));
    }
    function sees(p, o) {
      if (!o || !o.him || !p || p.level !== 1) return false;
      const d = Math.hypot(o.x - p.x, o.y - p.y);
      // with "The Red Candle" note he can be searched without the candle (2026-12-17)
      return (redIn(p) && d < T.red) || (d < 3 && p.bag.some(t => t.what === "rednote"));
    }
    /* where he lies (ground.js `BODY`), as [x, y] on floor 2 */
    function bodyAt() {
      const t = (place(5) || { things: [] }).things[0];
      return t ? [t.x, t.y] : null;
    }
    /* The red candle burnt down in somebody's hand (mobs.js, with the third man's scare), and the trail is gone with its
       light: where it went out a note is left, "The Red Candle", with an X on floor 2 where he lies (Ric, 2026-12-17: "if
       the candle goes out there is a note that gets left called the red candle and it shoes an x on the map of where the
       guy is. if you have that note you can also open it"; then, when the trail was made: "Note marks his body"). Once a
       game (`noted`), and not once his skull and piece are both taken. His body never moves: until the trail was made
       (2026-12-17) a candle burnt out moved him, and Ric: "move his body to a different location then where it is now
       not make it so he is moving around". */
    const bodyDone = () => !!(st.piece3 && (st.gskull || st.door));
    function burnt(p) {
      if (!live() || st.noted || bodyDone() || !p) return;
      const b = bodyAt();
      if (!b) return;
      st.noted = true;
      w.lay(p, w.fresh("rednote", { x: b[0], y: b[1] }));
      w.events.push({ type: "rednote", who: p.id });
    }
    function prints(p) {
      const f = place(2);
      if (!f || !f.trail || !st.plaque.open || !p || p.level !== 1) return null;
      const at = reds(1);
      return at.length ? { path: f.trail, at } : null;
    }
    // taking the third piece writes nothing on the confession (Ric, 2026-12-04: "Erase the three of three thing and the
    // new line in confession that's stupid")
    function got(p, t) {
      if (t && t.what === "piece" && t.n === 3 && !st.piece3) {
        st.piece3 = true;
        stir(p);
        st.dens = { x: p.x, y: p.y };
      }
      if (t && t.what === "gskull") st.gskull = true;
      if (t && FOUND.includes(t.what) && !(st.found = st.found || []).some(f => f.id === t.id)) {
        const f = { id: t.id, what: t.what };
        if (t.n != null) f.n = t.n;
        if (t.skull) f.skull = true;
        st.found.push(f);
      }
      if (t && t.what === "scrap") {
        if (!st.poem) st.poem = t.id;
        told(p.level, p.x, p.y, "chest");
        for (const q of w.players) poemTo(q);
      }
    }
    /* a line of the confession in this game's names */
    /* the third man, whose skull it is (his first name drawn each game) */
    function dead() {
      const m = (st.a.men || [])[2];
      return m ? `${m.name} ${m.sur}` : "The third man";
    }
    function said(k) {
      const m = st.a.men || [];
      return String(LINES[k] || "").replace(/\{(\d)\}/g, (_, i) => (m[i] ? m[i].name : ""));
    }

    /* ---- the King, woken (docs/HORROR.md, built 2026-12-04, Ric: "lets do it", "All of HORROR.md") ----
       Every lock opened is answered from below, each closer and deeper: a thud far down, then three knocks in the rock,
       and at the third lock nothing at all (the pattern broken on purpose). `kingstir` is the event; the sound reports it. */
    function stir(p) {
      st.stirs = (st.stirs || 0) + 1;
      w.events.push({ type: "kingstir", n: st.stirs, who: p.id, level: p.level, x: p.x, y: p.y });
    }
    const torches = () => {
      const f = place(3);
      return f ? f.things.filter(t => t.what === "torch") : [];
    };
    const OUT = { first: 1.6, each: 0.9 }; // s after the crown is lifted: the first torch, then between torches
    const torchOut = i => {
      if (!st.taken || st.takenAt == null || !st.order) return false;
      const k = st.order.indexOf(i);
      return k >= 0 && w.now() > st.takenAt + OUT.first + k * OUT.each;
    };
    /* one-time scares, once a crown each, saved in `once` (HORROR.md "Use each thing once"); private ones go to one player */
    function once(k, e) {
      if (st.once[k]) return false;
      st.once[k] = w.now();
      if (e) w.events.push(e);
      return true;
    }
    function scares() {
      for (const q of w.players) {
        if (q.out || q.dead || on(q) !== "crown") continue;
        // the crawl under the bones: part way through, a second crawl the other side of the heap, a beat behind yours
        if (q.level === 1 && q.crawl && q.prone >= 1 && st.plaque.open && !st.once.crawl) {
          if (st.crawlAt == null) st.crawlAt = w.now();
          if (w.now() - st.crawlAt > 3) once("crawl", { type: "crawlecho", who: q.id, level: 1, x: q.x, y: q.y });
        }
        // walking away from the third man: bones being stacked, slowly, from a dark way they have not taken
        if (
          q.level === 1 &&
          st.piece3 &&
          st.dens &&
          !st.once.stack &&
          Math.hypot(q.x - st.dens.x, q.y - st.dens.y) > 9
        ) {
          // from where he lies, behind you (it was a dark way on from the cellar while he lay in one, until 2026-12-17)
          const e = bodyAt() || [st.dens.x, st.dens.y];
          once("stack", { type: "stacking", who: q.id, level: 1, x: e[0], y: e[1] });
        }
        // floor 3, before the bone door: one glint of gold at the edge of the beam, and one scrape of bone
        const d = thing(place(4), "bonedoor");
        if (
          q.level === 2 &&
          d &&
          !st.door &&
          !st.once.glimpse &&
          Math.hypot(q.x - d.x, q.y - d.y) < 22 &&
          Math.hypot(q.x - d.x, q.y - d.y) > 8
        ) {
          const a = q.look != null ? q.look : q.body || 0,
            r = 5.5,
            sx = q.x + Math.cos(a + 0.5) * r,
            sy = q.y + Math.sin(a + 0.5) * r;
          if (w.open && w.open(2, q.x, q.y, sx, sy))
            if (once("glimpse", { type: "glimpse2", who: q.id, level: 2, x: sx, y: sy }))
              st.glint = { who: q.id, x: sx, y: sy, at: w.now() };
        }
      }
    }
    /* the crown on the floor, if it is: its carrier died (`died`) */
    function lying() {
      const D = w.dropped ? w.dropped() : [];
      return D.find(d => d.what === "crown");
    }
    /* Until 2026-12-08 the hunting King took a dropped crown home (`carried`, `homeAgain`). Nobody does now: a crown on
       the floor stays there for anybody to pick up, like anything else a dead man drops. `st.home` is kept in saves. */

    /* ---- as the world goes ---- */
    const inCrypt = (L, x, y) => {
      if (L !== 2) return false;
      const f = place(3);
      return !!f && f.zone(x, y) < 0.3;
    };
    // in the gravediggers' way behind the Rue d'Enfer plaque, once it is open: the room, the crawl, the cellar (mobs.js:
    // where the Borrowed says "Don't go in there" and does not follow, Ric 2026-12-17: "It's suppose to be the one with
    // the chest. The rue room")
    const inRue = (L, x, y) => {
      if (L !== 1 || !st.plaque.open) return false;
      const f = place(2);
      return !!f && f.zone(x, y) < 0.3;
    };
    function tick() {
      if (!mirrored) mirror();
      if (live()) scares();
      // the torches dying one by one (drawn and lit from `out` on each). He stays lying there in the dark: nothing gets
      // up and nothing comes after the crown (Ric, 2026-12-08: "the final challenge to be finding your way out")
      if (st.taken && st.order)
        for (const [i, t] of torches().entries()) {
          const o = torchOut(i);
          if (t.doused !== o) {
            t.doused = o;
            if (o) w.events.push({ type: "torchout", level: 2, x: t.x, y: t.y });
          }
        }
      // the coffin is drawn empty only while he is up out of it; walked back, he lies in it again (drawn, never saved)
      {
        const k = thing(place(3), "coffin");
        if (k) k.king = up();
      }
      if (st.poem) for (const q of w.players) poemTo(q);
      if (!w.mobs || !w.mobs.stir) return;
      if (st.risen && w.players.some(q => !q.out && !q.dead && inCrypt(q.level, q.x, q.y))) w.mobs.stir("crypt");
      if (w.players.some(q => near(q, 0, 234, 179.3, T.near))) w.mobs.stir("crown-wall");
    }
    /* Killed: the third man's skull and the crown drop where he falls (Part 7). Every paper he keeps, as the dead keep
       their papers (`RULES.kept`): the letter, the confession, the note and its cipher, the poem, the map pieces and the
       gravediggers' map are the team's, everybody gets them, so none is left on the floor (2026-12-09). */
    /* Who earns the crown (Ric, 2026-12-10, docs/mockups/catacombs/complete.html): anybody within EARN m, on the same
       floor, of any one lock when it opened (the skull wall, the plaque, the bone wall, the crown lifted), and still on the
       server when it comes out. 40 m is past the voices' reach (sounds/voice.js FAR, 30), so standing near enough to talk
       is not enough. `near` keeps the name too, for the list's line about anybody who was near and then left. */
    const EARN = 40;
    function saw(key, L, x, y) {
      for (const q of w.players) {
        if (!q || q.out || q.level !== L || Math.hypot(q.x - x, q.y - y) > EARN) continue;
        const n = st.near[q.id] || (st.near[q.id] = { n: String(q.name || ""), k: [] });
        if (!n.k.includes(key)) n.k.push(key);
      }
    }
    const KEEPS = ["confession", "note", "scrap", "piece", "gmap", "rednote"]; // every paper the team shares; the skull and the crown still drop (Ric, 2026-12-09: "notes and papers shouldnt drop because everyone gets them")
    function died(p) {
      if (st.fell[p.id] == null) st.fell[p.id] = p.level;
      const keep = [];
      for (const t of p.bag)
        if (CARRIED.includes(t.what) && !KEEPS.includes(t.what)) w.lay(p, t);
        else keep.push(t);
      p.bag = keep;
      st.alive = st.alive.filter(i => i !== p.id);
    }
    /* Out at the top: with the crown, the prize is won, for everybody on it (Settled 2026-12-02). */
    /* Only climbing out of the top ("left") carries the crown out (2026-12-09). Quitting from the menu ("quit") and a
       connection lost ("gone", multi.js `leave`) lift a player out from wherever he stood: the crown and the third man's
       skull stay down there, where he was, for the rest of the team. A lost connection used to count as climbing out, and
       won the prize from floor 3; a quit carried the crown to the surface and back down to an entrance on floor 1. The red
       candle stays too, put out (Ric, 2026-12-17: "protect the red candle same way as skull and crown"). */
    const STAY = ["gskull", "crown"],
      stays = t => STAY.includes(t.what) || !!t.red;
    function rejoined(p) {
      if (st.left.includes(p.id)) st.left = st.left.filter(i => i !== p.id);
    } // going in again: on the server after all
    function out(p, how) {
      if ((how === "gone" || how === "quit") && !st.won && !st.left.includes(p.id)) st.left.push(p.id); // off the server before the crown came out
      /* A lost connection passes the lead on to the first who aids, as stepping off does (`off`): until 2026-12-11 the
         menu went on saying "Led by" somebody gone, nobody could take the lead, and the award listed him. */
      if (how === "gone" && !st.won) off(p);
      if (how !== "left" && how !== "end") {
        const keep = [];
        for (const t of p.bag)
          if (stays(t)) {
            if (t.lit) t.lit = false;
            w.lay(p, t);
          } else keep.push(t);
        p.bag = keep;
        return;
      }
      if (on(p) && how === "left" && !st.alive.includes(p.id)) st.alive.push(p.id);
      // the mechanic's job is done when somebody climbs out with all three machines fixed
      if (job()) {
        if (how === "left" && !st.won && w.works().over()) win(p, "mechanic");
        return;
      }
      const k = p.bag.findIndex(t => t.what === "crown");
      if (k < 0 || how !== "left" || st.won) return;
      p.bag.splice(k, 1);
      win(p, "crown");
    }
    function win(p, prize) {
      const q = st.prizes[prize],
        all = [q.lead, ...q.aid].filter(i => i != null);
      if (!all.includes(p.id)) all.unshift(p.id);
      /* `earned`: near a lock and still here; `fell`: the floor each of them first died on (no shimmer for them) */
      const here = q => q && !st.left.includes(q.id),
        earned = w.players.filter(q => here(q) && st.near[q.id]).map(q => q.id);
      st.won = {
        prize,
        by: p.id,
        all,
        alive: all.filter(i => i === p.id || st.alive.includes(i)),
        at: w.now(),
        earned,
        team: w.players.filter(here).map(q => q.id)
      };
      w.events.push({ type: "crownout", who: p.id, prize });
    }
    /* the coffin is drawn as it stands, and which dead end the third man lies in (both read off the thing by the
       drawing, which never sees the crown's state); `tick` puts them right once for a game that was never loaded */
    let mirrored = false;
    const up = () => !!st.king && !!w.mobs && !!w.mobs.state && w.mobs.state.bones.some(b => b.key === "crypt");
    function mirror() {
      mirrored = true;
      const k = thing(place(3), "coffin");
      if (k) {
        k.lid = st.lid;
        k.taken = st.taken;
      }
      if (k) {
        k.lidAt = st.lidAt;
        k.takenAt = st.takenAt;
        k.king = up();
      }
      for (const [i, t] of torches().entries()) t.doused = torchOut(i);
      const d = thing(place(4), "bonedoor");
      if (d) {
        d.gone = st.door;
        d.at = st.doorAt;
      } // not `open`: the drawing uses that for "searched"
      // him where he lies (the drawing and `sees` read `him`)
      const f = place(5);
      if (f) for (const t of f.things) if (t.den != null) t.him = true;
    }
    function save() {
      return st;
    }
    // Older opened-wall saves already awarded both items; migrating them must leave the new slot empty.
    function load(s) {
      st = s || blank(w.game);
      for (const q of PRIZES) if (!st.prizes[q.id]) st.prizes[q.id] = { lead: null, aid: [] }; // a prize newer than the save
      if (st.won && !st.won.prize) st.won.prize = "crown";
      st.near = st.near || {};
      st.fell = st.fell || {};
      st.left = st.left || [];
      st.wall.wrong = st.wall.wrong || 0;
      if (st.wall.loot == null) st.wall.loot = !st.wall.open;
      delete st.wall.lock;
      st.plaque.wrong = st.plaque.wrong || 0;
      delete st.plaque.lock;
      // a save from before the chest (2026-12-04) laid its three things on the floor: the chest is empty for it. A save
      // from before the names were drawn has its answers drawn again, which changes the second man; an opened plaque
      // stays open
      if (st.plaque.loot == null) st.plaque.loot = !st.plaque.open;
      if (!st.a.men) st.a = draw(w.game);
      // a save from when a row was 24 long and the count could run past 13: a shut wall is counted by the baker's dozen now
      if (!st.wall.open && st.a.col >= ACROSS) {
        [st.a.count, st.a.countSaid] = COUNTS[1];
        st.a.col = ACROSS - 1;
      }
      if (st.a.den == null) st.a.den = draw(w.game).den;
      // a save from when a candle burnt out moved him (2026-12-17, the same day): he lies at the end of his trail now,
      // and the note already left still marks him there
      if (st.moved) {
        st.noted = true;
        delete st.moved;
      }
      const l = L1();
      if (l && l.gate) l.gate("enfer", st.plaque.open);
      // a save from before the tomb went to floor 3 behind its bone door (2026-12-04): shut, and the sheet's new numbers
      st.stirs = st.stirs || 0;
      st.once = st.once || {};
      // a save from before 2026-12-09: duplicate starting papers tidied, and a poem already taken out of the chest recorded,
      // under the id of a copy somebody holds or one that lies on the floor, so `poemTo` can hand it on
      for (const q of w.players) tidy(q);
      // a save from before 2026-12-11: a note somebody decoded, or a map somebody lined, counts as the team's
      if (!st.solved && w.players.some(q => q && q.bag.some(t => t.what === "note" && t.done))) st.solved = true;
      if (!st.lined && w.players.some(q => q && q.bag.some(t => t.what === "gmap" && t.lined))) st.lined = true;
      // and the papers already found, from what the team carries (a piece already fitted into a map is not seen here)
      if (!st.lines) {
        st.lines = [];
        for (const q of w.players)
          for (const t of q.bag)
            if (t.what === "confession") for (const k of t.lines || []) if (!st.lines.includes(k)) st.lines.push(k);
      }
      if (!st.found) {
        st.found = [];
        for (const q of w.players)
          for (const t of q.bag)
            if (FOUND.includes(t.what) && !st.found.some(f => f.id === t.id)) {
              const f = { id: t.id, what: t.what };
              if (t.n != null) f.n = t.n;
              if (t.skull) f.skull = true;
              st.found.push(f);
            }
      }
      if (!st.poem && st.plaque.box && !st.plaque.box.slots.some(t => t && t.what === "scrap")) {
        const D = w.dropped ? w.dropped() : [],
          had =
            w.players.map(q => q.bag.find(t => t.what === "scrap")).find(Boolean) || D.find(d => d.what === "scrap");
        st.poem = had ? (had.thing || had).id : "poem";
      }
      if (st.home === undefined) st.home = null;
      if (st.order === undefined) st.order = null;
      st.door = !!st.door;
      st.king = st.king != null ? !!st.king : !!st.risen;
      if (!st.a.spot) {
        const d = draw(w.game);
        st.a.spot = d.spot;
        st.a.ink = d.ink;
      }
      const l2 = L2();
      if (l2 && l2.gate) l2.gate("crypt", st.door);
      mirror();
    }
    return {
      dead,
      PRIZES,
      STREET,
      NOTE,
      UNDER,
      ABC,
      MEN,
      LINES,
      RIDDLE,
      ACROSS,
      PAPERS,
      said,
      get state() {
        return st;
      },
      on,
      live,
      job,
      prize,
      ready,
      spots,
      use,
      setSkull,
      container,
      skull,
      press,
      cipher,
      fit,
      unfit,
      line,
      cut,
      readable,
      filled,
      reds,
      sees,
      prints,
      burnt,
      bodyAt,
      got,
      inCrypt,
      inRue,
      tick,
      died,
      out,
      rejoined,
      saw,
      save,
      load,
      lying,
      torchOut,
      torches,
      redraw: game => {
        st.a = draw(game);
      }
    };
  }
  return { create, PRIZES, PAPERS, STREET, NOTE, UNDER, ABC, MEN, LINES, RIDDLE };
});
