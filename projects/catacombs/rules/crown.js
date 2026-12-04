/* The King's Crown (docs/KINGS-CROWN.md), built 2026-12-03 (Ric: "Do. All 4 stages please"). The prizes a server's
   players lead and aid, and the first of them all the way through: the letter, the confession that gains a line at
   each place solved, the skull wall and its niche, Jacques's note in pigpen, the second man's letter on floor 2's Rue
   d'Enfer plaque and the hidden way behind it, the cellar's candle and heaps, the three map pieces, the lead coffin,
   the wall dead of the crypt, and the award. Rules only, like core.js: nothing here draws or listens for keys. Every
   change is made through an action (multi.js), and everything it holds is in `save`/`load`, so a server stays one
   world. The places are in ground.js (`crownPlaces`); the screens are draw/crown.js.

   What changes each game (KINGS-CROWN.md, Part 4) is drawn once from the game's number, so everybody on a server has
   the same answers: which skull, which second man, the cipher's key and which heap. Single player is as it was: none
   of the crown's places answer until somebody leads it. */
(function (root, make) { if (typeof module === "object" && module.exports) module.exports = make(); else root.CatacombsCrown = make(); })(typeof self !== "undefined" ? self : this, function () {
  "use strict";
  const PRIZES = [
    { id: "crown", name: "The King's Crown", level: "Medium", line: "Taken from a king's coffin in 1786. Never seen again.", built: true },
    { id: "grail", name: "The Holy Grail", level: "Hard", line: "It needs no introduction." },
    { id: "ledger", name: "The Smuggler's Ledger", level: "Easy", line: "A smugglers' logbook, kept dry since the 1700s." },
    { id: "wallet", name: "The Hardware Wallet", level: "Medium", line: "Millions, in a case a man ran into the dark with." },
    { id: "drug", name: "The Drug", level: "Hard", line: "Lost in 1944. Said to be pure joy." }];
  const COUNTS = [[6, "by the half-dozen"], [12, "by the dozen"], [13, "by the baker's dozen"], [20, "by the score"]];
  const ROWS = ["the first", "the second", "the third", "the fourth", "the fifth"];
  const MEN = { R: "René", U: "Urbain", E: "Étienne", D: "Denis", N: "Nicolas", F: "François" };
  const STREET = "RUE D'ENFER", NOTE = "RUE D'ENFER, ONE FLOOR DOWN. PRESS THE SECOND MAN'S LETTER.";
  const ABC = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  /* the papers share one place in the pack, and the pieces stack (core.js `placeOf`) */
  const PAPERS = ["letter", "confession", "note", "scrap", "gmap"], CARRIED = ["confession", "note", "scrap", "piece", "gmap", "crown"];
  const LINES = {
    wall: "Jacques's wall: opened. A note in his marks. The cipher key is on this page.",
    note: "Jacques's note: \"Rue d'Enfer, one floor down. Press the second man's letter.\"",
    plaque: "Denis's plaque: a hidden way. \"Louis wrote in the dark. Give him light, and give it low.\"",
    piece: "Louis's piece: found. Three of three.",
    map: "Where the three lines cross." };
  const T = { lock: 60, rattle: 20, grind: 30, near: 12, read: 3, candle: .9, reach: 1.6, fit: 6, home: 15 };

  function create(w) {
    // w: { levels, players, events, now, h32, game, fresh, room, pack, lay, noise, searched, mobs }
    let st = null;
    /* The answers, from the game's number (`h32`, the ground's own hash, so no die of the world's is spent). */
    function draw(game) {
      const h = k => w.h32(k * 977 + 13, k * 31 + 7, game * 41 + 901), c = COUNTS[Math.floor(h(1) * 4)], row = Math.floor(h(2) * 5);
      const man = "RUEDNF"[Math.floor(h(3) * 6)], key = ABC.split("");
      for (let i = 25; i > 0; i--) { const j = Math.floor(h(10 + i) * (i + 1)); [key[i], key[j]] = [key[j], key[i]]; }
      return { count: c[0], countSaid: c[1], col: c[0] - 1, row, rowSaid: ROWS[row], man, name: MEN[man], key: key.join(""), heap: Math.floor(h(4) * 5), turn: Math.floor(h(5) * 4) };
    }
    function blank(game) {
      return { a: draw(game), prizes: Object.fromEntries(PRIZES.map(p => [p.id, { lead: null, aid: [] }])), given: [], wall: { open: false, wrong: 0 }, plaque: { open: false, lock: 0 },
        piece3: false, lid: false, taken: false, risen: false, alive: [], won: null };
    }
    st = blank(w.game);
    const L1 = () => w.levels[1], place = n => { const l = w.levels[n === 0 ? 0 : 1]; return l && l.Q && l.Q.crown ? l.Q.crown().find(f => f.n === n) : null; };
    const thing = (f, what) => f && f.things.find(t => t.what === what);
    const on = p => { for (const k in st.prizes) { const q = st.prizes[k]; if (q.lead === p.id || q.aid.includes(p.id)) return k; } return null; };
    const live = () => st.prizes.crown.lead != null;
    const near = (p, L, x, y, r) => p && !p.out && !p.dead && p.level === L && Math.hypot(p.x - x, p.y - y) < r;
    const ok = p => p && !p.out && !p.dead && !p.climb && !p.into;

    /* ---- the prize menu (Screen 2): five lead, anybody aids, nobody leads two ---- */
    function prize(p, id, how) {
      const q = st.prizes[id]; if (!q || !p) return false; const was = on(p);
      if (how === "off") { if (was !== id) return false; off(p); return true; }
      if (was) off(p);
      if (how === "lead") { if (q.lead != null || !PRIZES.find(x => x.id === id).built) { if (was) back(p, was); return false; } q.lead = p.id; }
      else if (how === "aid") { if (q.lead == null) { if (was) back(p, was); return false; } q.aid.push(p.id); }
      else return false;
      w.events.push({ type: "prize", who: p.id, id, how }); return true;
    }
    function off(p) { for (const k in st.prizes) { const q = st.prizes[k]; if (q.lead === p.id) { q.lead = q.aid.length ? q.aid.shift() : null; } q.aid = q.aid.filter(i => i !== p.id); } }
    function back(p, id) { const q = st.prizes[id]; if (q.lead == null) q.lead = p.id; else q.aid.push(p.id); }
    /* Going in on the crown: the letter and the confession, once each (a confession lost is on your body: Part 7). */
    function ready(p) {
      if (on(p) !== "crown" || st.given.includes(p.id)) return false; st.given.push(p.id);
      for (const what of ["letter", "confession"]) { const t = w.fresh(what, what === "confession" ? { lines: [], man: st.a.man } : {}); if (w.room(p, what)) w.pack(p, t); else w.lay(p, t); }
      return true;
    }

    /* ---- where there is something to do (core.js `nearby`) ---- */
    function spots(p) {
      if (!live() || p.out) return []; const o = [];
      if (p.level === 0) { const f = place(0); if (f) o.push({ kind: "crown", what: "wall", level: 0, x: 234, y: 179.3 }); }
      if (p.level === 1) {
        const f = place(1), t = thing(f, "plaque"); if (t) o.push({ kind: "crown", what: "plaque", level: 1, x: t.x + Math.cos(t.a) * .6, y: t.y + Math.sin(t.a) * .6 });
        const c = place(3), k = thing(c, "coffin"); if (k && !(st.lid && st.taken)) o.push({ kind: "crown", what: st.lid ? "crown" : "lid", level: 1, x: k.x, y: k.y, r: 1.8 });
      }
      return o;
    }
    /* E at one of them: the wall and the plaque open their close-ups (the page), the coffin is lifted and taken. */
    function use(p, o) {
      if (!ok(p) || !o) return null;
      if (o.what === "wall") return st.wall.open ? "niche" : "wall";
      if (o.what === "plaque") return "plaque";
      if (o.what === "lid") { if (st.lid) return null; st.lid = true; mirror(); w.events.push({ type: "lid", who: p.id, level: 1, x: o.x, y: o.y }); return "lid"; }
      if (o.what === "crown") { if (!st.lid || st.taken) return null; if (!w.room(p, "crown")) { w.events.push({ type: "full", who: p.id }); return null; }
        st.taken = true; mirror(); w.pack(p, w.fresh("crown")); st.risen = true; if (w.mobs && w.mobs.rise) w.mobs.rise(p, "crypt", 7);
        w.events.push({ type: "crowntaken", who: p.id, level: 1, x: o.x, y: o.y }); return "crown"; }
      return null;
    }
    /* a line on every confession carried by somebody near the place when it is solved (Part 6) */
    function told(L, x, y, key, only) {
      for (const q of w.players) { if (only ? q !== only : !near(q, L, x, y, T.near)) continue;
        for (const t of q.bag) if (t.what === "confession" && !t.lines.includes(key)) { t.lines.push(key); w.events.push({ type: "confession", who: q.id, key }); } }
    }
    function give(p, what, more) { const t = w.fresh(what, more || {}); if (w.room(p, what)) w.pack(p, t); else w.lay(p, t); return t; }
    function wrong(p, lock, r, sound) { lock.lock = w.now() + T.lock; w.noise(p.level, p.x, p.y, r); w.events.push({ type: sound, who: p.id, level: p.level, x: p.x, y: p.y, r }); }

    /* Puzzle 1: a skull, by its row (0 at the top) and its place in the row (0 at the left). */
    function skull(p, row, col) {
      if (!live() || !near(p, 0, 234, 179.3, T.reach + .4) || !ok(p)) return null; if (st.wall.open) return "open";
      if (!Number.isInteger(row) || !Number.isInteger(col) || row < 0 || row >= 5 || col < 0 || col >= 24) return null;
      /* Ric, 2026-12-03: three wrong in a row releases three skeletons, instead of a minute's rest. The wall is
         shared, so the attempts belong to it (and its save), not to a browser or an individual player's screen. */
      if (row !== st.a.row || col !== st.a.col) {
        w.noise(p.level, p.x, p.y, T.rattle);
        w.events.push({ type: "rattle", who: p.id, level: p.level, x: p.x, y: p.y, r: T.rattle });
        if (++st.wall.wrong < 3) return "wrong";
        st.wall.wrong = 0;
        for (const q of w.players) if (near(q, 0, 234, 179.3, T.near)) w.events.push({ type: "skulltrap", who: q.id });
        if (w.mobs) w.mobs.rise(p, "crown-wall", 3);
        return "scare";
      }
      st.wall.open = true; st.wall.wrong = 0; give(p, "piece", { n: 1 }); give(p, "note", { typed: {} }); told(0, 234, 179.3, "wall");
      w.events.push({ type: "niche", who: p.id, level: 0, x: 234, y: 178.6 }); return "right";
    }
    /* Puzzle 3: a letter of the plaque, by its place in RUE D'ENFER. */
    function press(p, i) {
      const f = place(1), t = thing(f, "plaque"); if (!live() || !t || !near(p, 1, t.x, t.y, T.reach + .6) || !ok(p)) return null; if (st.plaque.open) return "open"; if (w.now() < st.plaque.lock) return "stuck";
      const c = STREET[i]; if (!c || !/[A-Z]/.test(c)) return null;
      if (c !== st.a.man) { wrong(p, st.plaque, T.grind, "catches"); return "wrong"; }
      opened(p); return "right";
    }
    function opened(p) {
      st.plaque.open = true; L1().gate("enfer", true); const f = place(2), A = f.A, at = (u, v) => [A.x + A.nx * u + A.dx * v, A.y + A.ny * u + A.dy * v];
      // on a ledge just inside: the second piece, and a candle stub wrapped in the scrap
      const [x1, y1] = at(f.half + 1.1, 0); w.layAt(1, x1, y1, w.fresh("piece", { n: 2 })); w.layAt(1, x1 + A.dx * .3, y1 + A.dy * .3, w.fresh("candle", { left: .8, lit: false })); w.layAt(1, x1 - A.dx * .3, y1 - A.dy * .3, w.fresh("scrap"));
      told(1, p.x, p.y, "plaque"); w.events.push({ type: "slab", who: p.id, level: 1, x: f.mouth[0], y: f.mouth[1] });
    }
    /* Puzzle 2: a letter typed under one of the note's shapes. A shape is its cell in the grids (0 to 25). */
    function cipher(p, id, cell, letter) {
      const t = p && p.bag.find(q => q.id === id && q.what === "note"); if (!t || !(cell >= 0 && cell < 26)) return null; letter = String(letter || "").toUpperCase().slice(0, 1);
      if (letter && !ABC.includes(letter)) return null; if (letter) t.typed[cell] = letter; else delete t.typed[cell];
      const done = NOTE.split("").filter(c => ABC.includes(c)).every(c => t.typed[st.a.key.indexOf(c)] === c);
      if (done && !t.done) { t.done = true; told(p.level, p.x, p.y, "note", p); w.events.push({ type: "decoded", who: p.id }); }
      return st.a.key[cell] === letter;
    }
    /* Puzzle 5: the three pieces put together (their torn edges fit only one way: the page lets them snap), and taken
       apart again. */
    function fit(p) {
      const k = [1, 2, 3].map(n => p.bag.find(t => t.what === "piece" && t.n === n)); if (k.some(t => !t)) return false;
      p.bag = p.bag.filter(t => !k.includes(t)); w.pack(p, w.fresh("gmap", { lined: false })); w.events.push({ type: "fitted", who: p.id }); return true;
    }
    function unfit(p, id) {
      const k = p.bag.findIndex(t => t.id === id && t.what === "gmap"); if (k < 0) return false; p.bag.splice(k, 1);
      for (const n of [1, 2, 3]) w.pack(p, w.fresh("piece", { n })); return true;
    }
    /* Lining the gravediggers' map up with floor 2's: where its middle is put, in metres, and how many quarter turns.
       It settles when it is within a few metres and turned the right way (they didn't draw north). */
    function line(p, id, x, y, q) {
      const t = p && p.bag.find(o => o.id === id && o.what === "gmap"), c = cut(); if (!t || !c) return false; if (t.lined) return true;
      if ((((q | 0) % 4) + 4) % 4 !== st.a.turn || Math.hypot(x - c.x, y - c.y) > T.fit) return false;
      t.lined = true; told(p.level, p.x, p.y, "map", p); w.events.push({ type: "lined", who: p.id }); return true;
    }
    /* The gravediggers' sheet: a square of floor 2 round the crypt, its crossing, and the turn it was drawn at. */
    function cut() { const f = place(3); if (!f) return null; const B = f.B; return { x: f.x - B.nx * 5 - B.dx * 6, y: f.y - B.ny * 5 - B.dy * 6, size: 40, tomb: [f.x, f.y], turn: st.a.turn }; }

    /* Puzzle 4: what can be read at a place (the plaques, and the cellar wall while a lit candle stands in its niche,
       seen from in front of it). */
    function readable(p) {
      if (!p || p.out || p.dead) return null;
      for (const n of [0, 1]) { const t = thing(place(n), "plaque"); if (t && near(p, n ? 1 : 0, t.x, t.y, T.read)) return { what: "plaque", text: t.text, x: t.x, y: t.y }; }
      const f = place(2); if (!f || !st.plaque.open || p.level !== 1) return null; const [nx, ny] = f.niche;
      if (Math.hypot(p.x - nx, p.y - ny) > T.read) return null;
      const lit = w.dropped().some(d => d.level === 1 && d.thing && d.thing.lit && d.what === "candle" && Math.hypot(d.x - nx, d.y - ny) < T.candle);
      const ahead = ((p.x - nx) * -f.A.nx + (p.y - ny) * -f.A.ny) > .2;   // in front of the wall, not round its side
      return lit && ahead ? { what: "cellar", text: ["MY PIECE LIES WITH MY MARK.", "— L. F."], x: nx, y: ny } : null;
    }
    /* The heaps of the cellar: whichever is Louis's has the third piece in it, rolled up in the marked skull. */
    function filled(o, b) {
      if (!o || o.heap == null || o.heap !== st.a.heap || st.piece3) return;
      if (!b.slots.some(t => t && t.what === "piece")) b.slots[b.slots.length - 1] = w.fresh("piece", { n: 3, skull: true });
    }
    function got(p, t) { if (t && t.what === "piece" && t.n === 3 && !st.piece3) { st.piece3 = true; told(p.level, p.x, p.y, "piece"); } }

    /* ---- as the world goes ---- */
    const inCrypt = (L, x, y) => { if (L !== 1) return false; const f = place(3); return !!f && f.zone(x, y) < .3; };
    function tick() {
      if (!w.mobs || !w.mobs.stir) return;
      if (st.risen && w.players.some(q => !q.out && !q.dead && inCrypt(q.level, q.x, q.y))) w.mobs.stir("crypt");
      if (w.players.some(q => near(q, 0, 234, 179.3, T.near))) w.mobs.stir("crown-wall");
    }
    /* Killed: the crown's things drop where he falls (Part 7); the letter he keeps. */
    function died(p) { const keep = []; for (const t of p.bag) if (CARRIED.includes(t.what)) w.lay(p, t); else keep.push(t); p.bag = keep; st.alive = st.alive.filter(i => i !== p.id); }
    /* Out at the top: with the crown, the prize is won, for everybody on it (Settled 2026-12-02). */
    function out(p, how) {
      if (on(p) === "crown" && how === "left" && !st.alive.includes(p.id)) st.alive.push(p.id);
      const k = p.bag.findIndex(t => t.what === "crown"); if (k < 0 || how !== "left" || st.won) return;
      p.bag.splice(k, 1); const q = st.prizes.crown, all = [q.lead, ...q.aid].filter(i => i != null); if (!all.includes(p.id)) all.unshift(p.id);
      st.won = { by: p.id, all, alive: all.filter(i => i === p.id || st.alive.includes(i)), at: w.now() }; w.events.push({ type: "crownout", who: p.id });
    }
    /* the coffin is drawn as it stands (person2d.js reads `lid` and `taken` off the thing) */
    function mirror() { const k = thing(place(3), "coffin"); if (k) { k.lid = st.lid; k.taken = st.taken; } }
    function save() { return st; }
    function load(s) { st = s || blank(w.game); st.wall.wrong = st.wall.wrong || 0; delete st.wall.lock; const l = L1(); if (l && l.gate) l.gate("enfer", st.plaque.open); mirror(); }
    return { PRIZES, STREET, NOTE, ABC, MEN, LINES, PAPERS, get state() { return st; }, on, live, prize, ready, spots, use, skull, press, cipher, fit, unfit, line, cut, readable, filled, got, inCrypt, tick, died, out, save, load,
      redraw: game => { st.a = draw(game); } };
  }
  return { create, PRIZES, PAPERS, STREET, NOTE, ABC, MEN, LINES };
});
