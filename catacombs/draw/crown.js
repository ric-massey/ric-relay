/* The King's Crown's screens (docs/KINGS-CROWN.md, built 2026-12-03): the papers (Garnier's two
   letters, the confession that gains a line at each place and carries the cipher key, the scrap), the skull wall and
   its niche, the Rue d'Enfer plaque close up, Jacques's note in pigpen with a box under each shape, the three torn pieces on
   the pack's table, and the award. Everything they change goes through `act` (page/world.js), so a server does it at the
   same step for everybody; they only read the world. The rules are rules/crown.js. */
(function (root) {
  "use strict";
  const MARKS = {
    cross: "M0 -9V9M-6 -3H6",
    key: "M-6 0a4 4 0 1 0 0.1 0M-2 0H8M5 0V4M8 0V3",
    spade: "M0 -9C-7 -3 -7 2 0 3C7 2 7 -3 0 -9M0 3V9M-4 9H4"
  };
  const mark = (k, s = 18) =>
    `<svg class="cr-mk" viewBox="-10 -10 20 20" width="${s}" height="${s}" aria-hidden="true"><path d="${MARKS[k]}"/></svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* A pigpen shape: its cell (0 to 25) drawn as the lines round it in the grids, with a dot in the second of each pair. */
  function shape(cell, s = 28, ink = "#2d2620", carved = false) {
    const g = cell < 18 ? cell % 9 : (cell - 18) % 4,
      dot = (cell >= 9 && cell < 18) || cell >= 22,
      m = 4,
      a = m,
      b = s - m,
      c = s / 2;
    let d = "";
    if (cell < 18) {
      const col = g % 3,
        row = Math.floor(g / 3);
      if (row > 0) d += `M${a} ${a}H${b}`;
      if (row < 2) d += `M${a} ${b}H${b}`;
      if (col > 0) d += `M${a} ${a}V${b}`;
      if (col < 2) d += `M${b} ${a}V${b}`;
    } else
      d = [
        `M${a} ${a}L${c} ${b}L${b} ${a}`,
        `M${a} ${a}L${b} ${c}L${a} ${b}`,
        `M${b} ${a}L${a} ${c}L${b} ${b}`,
        `M${a} ${b}L${c} ${a}L${b} ${b}`
      ][g];
    const dx = cell < 18 ? c : [c, c + 5, c - 5, c][g],
      dy = cell < 18 ? c : [c - 5, c, c, c + 5][g];
    if (carved)
      return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true" class="cut"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="rgba(255,236,200,.22)" stroke-width="3" transform="translate(.7 .9)"/><path d="${d}" stroke="${ink}" stroke-width="2.9"/><path d="${d}" stroke="#2a2118" stroke-width="1.1" transform="translate(.35 .45)"/></g>${dot ? `<circle cx="${dx + 0.6}" cy="${dy + 0.8}" r="2.4" fill="rgba(255,236,200,.2)"/><circle cx="${dx}" cy="${dy}" r="2.4" fill="${ink}"/>` : ""}</svg>`;
    return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true"><path d="${d}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${dot ? `<circle cx="${dx}" cy="${dy}" r="2.2" fill="${ink}"/>` : ""}</svg>`;
  }

  /* Ric, 2026-12-03: "I want it to actually look like a wall of skulls." One continuous, front-facing ossuary,
     built-in imagegen artwork in skull-wall.webp: six skulls across and five down, repeated sideways for a row of 13.
     Transparent hit areas follow those exact cells. There are no separate icon pictures or button backgrounds. */

  function Screens(el, H) {
    // H: { world(), act(name, args, done), say(text, s), sound(name), closed() }
    let open = null,
      item = null,
      onGo = null,
      drag = null,
      closeAs = null,
      readers = [];
    const paperNames = {
      letter: "Garnier's letter",
      confession: "The confession",
      get note() {
        return `${first(0)}'s note`;
      },
      scrap: "The Poem",
      slip: "A note in your pack",
      rednote: "The Red Candle"
    };
    const W = () => H.world(),
      C = () => W().crown,
      S = () => C().state,
      me = () => W().me;
    el.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (!b || !open) return;
      const d = b.dataset;
      if (d.x === "close") return away();
      if (d.x === "awnext") {
        awPage++;
        el.scrollTop = 0;
        paint();
        if (H.sound) H.sound("paper-fold");
        return;
      }
      if (d.x === "awend") return away();
      if (d.x === "go") {
        const f = onGo;
        open = null;
        el.hidden = true;
        el.innerHTML = "";
        if (f) f();
        return;
      } // not `away`: going in is not backing out
      if (d.paper) {
        const t = me().bag.find(q => q.id === d.paper);
        if (t && t.what === "gmap") {
          away();
          if (H.map) H.map();
          return;
        }
        if (t) show(t.what === "note" ? "note" : t.what, t);
        return;
      }
      if (d.skull) {
        const [r, c] = d.skull.split(",").map(Number);
        return H.act("skull", [r, c], res => skullSaid(res, b));
      }
      if (d.press != null) return H.act("press", [+d.press], res => pressSaid(res, b));
      if (d.gap != null) return H.act("setskull", [], res => gapSaid(res, b));
      if (d.x === "turn") return;
      if (d.x === "tomap") {
        away();
        if (H.map) H.map();
        return;
      } // the fitted pieces, taken to floor 3's map to be lined up (Ric, 2026-12-10)
      if (d.x === "apart") return H.act("unfit", [item && item.id], () => away());
    });
    el.addEventListener("input", e => {
      const i = e.target;
      if (!i.dataset || i.dataset.cell == null || !["note", "reading"].includes(open)) return;
      const v = i.value.slice(-1).toUpperCase();
      i.value = v;
      H.act("cipher", [i.dataset.note || item.id, +i.dataset.cell, v], () => paint());
    });
    el.addEventListener(
      "keydown",
      e => {
        if (e.key === "Escape") {
          e.preventDefault();
          e.stopPropagation();
          away();
        }
      },
      true
    );

    function frame(cls, inner, close = "Put it away") {
      el.hidden = false;
      el.className = "cr " + cls;
      el.innerHTML = `<div class="cr-in">${inner}</div>${close === false ? "" : `<button class="cr-close" data-x="close">${close}</button>`}`;
      if (root.CatacombsScraps) for (const b of el.querySelectorAll(".scrap")) root.CatacombsScraps.lay(b); // the ways on, torn paper (the award's)
      // pictures the pack also shows are its own drawings (papers.js), scaled up pixel for pixel
      if (el.querySelectorAll && root.CatacombsPapers && root.CatacombsPapers.picture)
        for (const s of el.querySelectorAll(".cr-pic[data-pic]")) {
          const c = root.CatacombsPapers.picture(s.dataset.pic);
          if (c) s.append(c);
        }
    }
    function away() {
      if (awMap) {
        awMap.stop();
        awMap = null;
      }
      if (!open) return;
      const back = open === "reading";
      open = null;
      item = null;
      readers = [];
      closeAs = null;
      el.hidden = true;
      el.innerHTML = "";
      drag = null;
      if (H.reading) H.reading(0);
      if (H.closed) H.closed(back);
    }
    function show(what, it, go, label) {
      if (what === "award" && open !== "award") {
        awPage = 0;
        awFace = null;
      }
      readers = [];
      if (H.reading) H.reading(0);
      open = what;
      item = it || null;
      onGo = go || onGo;
      closeAs = label || null;
      paint();
      if (H.sound) H.sound("paper-fold");
    }
    /* Reading from the pack preserves the first paper when a second is chosen. A third replaces the second,
       so the key can stay on the table while other clues are compared (Ric, 2026-12-04: "2 things open"). */
    function read(t) {
      if (!t || !paperNames[t.what]) return;
      if (open !== "reading") readers = [];
      open = "reading";
      item = null;
      onGo = null;
      closeAs = null;
      const i = readers.findIndex(q => q.id === t.id);
      if (i >= 0) readers[i] = t;
      else if (readers.length < 2) readers.push(t);
      else readers[1] = t;
      if (H.reading) H.reading(readers.length);
      paint();
      if (H.sound) H.sound("paper-fold");
    }
    // A map or book uses the second place too; keep the first clue and put the second back.
    function limit(n) {
      if (open !== "reading" || readers.length <= n) return;
      readers = readers.slice(0, n);
      if (H.reading) H.reading(readers.length);
      paint();
    }

    /* The papers, on paper. */
    const A = () => S().a,
      men = () => A().men || [],
      first = k => (men()[k] || { name: ["Jacques", "Denis", "Louis"][k] }).name;
    /* the three, each with his mark; the second of his name says so (Ric, 2026-12-04: "one of the names has II next to it") */
    const names = () =>
      men()
        .map(m => `<span class="cr-man">${mark(m.mark)} ${esc(m.name)} ${esc(m.sur)}${m.ii ? " Jr." : ""}</span>`)
        .join(" · ");
    function letter() {
      return `<div class="cr-paper" data-paper="letter"><p class="cr-from">Avenue Foch, Paris</p><p>To the Explorer,</p>
      <p>In the spring of 1786 the city emptied the cemetery of the Innocents into the old quarries under the road to Orléans. Six hundred years of the dead, moved by cart at night. Among them, three gravediggers found a lead coffin with no name on it, only two words scratched in the lid: <i>le Roi</i>. The King. In it was a crown.</p>
      <p>They believed it was sacred. The gravediggers decided to hide the coffin deep in the catacombs. It is said each created puzzles to hide the way to the coffin.</p>
      <p>Three months ago, one of them, a close friend of mine, told me as he lay dying where he had written a note to help find it. I have copied it for you, along with a cipher that might be needed. Both are in your backpack, along with all the gear you should need.</p>
      <p>On your map, I marked the place he always mentioned: the wall of the Innocents, 1786.</p>
      <p>I am far too old for ladders.</p><p>Bring me the crown, if it exists, and I will give you more riches than the crown is worth.</p><p class="cr-sig">É. Garnier</p></div>`;
    }
    /* Garnier's last letter is Ric's, all of it (2026-12-10: "Your money is sent to you, Keep it. I didn't even believe it
       was real -my many thanks", then "this thats it"): no history of the king, no twist. "Keep it" is the crown you keep. */
    function lastLetter() {
      return `<div class="cr-paper" data-paper="letter" data-fresh="1" data-id="last"><p class="cr-from">Avenue Foch, Paris</p><p>Your money has been sent to you.</p>
      <p>Keep it.</p>
      <p>I didn't even believe it was real.</p>
      <p class="cr-sig">My many thanks,<br>É. Garnier</p></div>`;
    }
    function confession(t) {
      const a = A(),
        lines = (t && t.lines) || [];
      return `<div class="cr-paper cr-conf" data-paper="conf" data-id="${esc((t && t.id) || "")}"><p><i>Count as we counted the dead: ${esc(a.countSaid)}, ${esc(a.rowSaid)} row down, from the left.</i></p>
        <p><i>Three of us, three pieces.</i></p><p class="cr-names">${names()}</p>
        <p class="cr-key-title">Cipher key</p>${cipherKey()}
        ${
          lines.length
            ? `<div class="cr-log">${lines
                .filter(k => C().said(k))
                .map(k => `<p>${esc(C().said(k))}</p>`)
                .join("")}</div>`
            : ""
        }</div>`;
    }
    /* Ric, 2026-12-04: give the letter-to-symbol key on this starting page, instead of after the skulls. It uses
       the same seeded alphabet as Jacques's note, so every game's printed key decodes its own note. */
    function cipherKey() {
      const k = A().key;
      let g = "";
      for (const [from, n] of [
        [0, 9],
        [9, 9],
        [18, 4],
        [22, 4]
      ]) {
        g += `<div class="cr-grid g${n}">`;
        for (let i = from; i < from + n; i++)
          g += `<span class="cr-k" role="img" aria-label="${k[i]}: cipher symbol ${i + 1}"><b>${k[i]}</b>${shape(i, 26)}</span>`;
        g += `</div>`;
      }
      return `<div class="cr-key">${g}</div>`;
    }
    /* the Borrowed's note (rules/mobs.js), put in your pack when he got you: pencil, pressed hard */
    /* "The Red Candle" (crown.js `burnt`, Ric 2026-12-17): left where it went out, a scrap of floor 2's map with an X in
       red where he lies now. The same X is on your map while you hold it (papers.js `redMark`). Drawn as the gravediggers'
       sheet is (`gSheet`), so it reads as one of the game's papers: its own old paper (aged.js `rednote`), the ground in
       their brown ink, wobbling, sunk into the paper (multiply), and the X two hand-drawn strokes in their red; the ink
       thins out to nothing at the edges rather than stopping on a printed square. */
    let redCache = null;
    function redInk(x, y) {
      const key = x + ":" + y;
      if (redCache && redCache.key === key) return redCache.src;
      const F = (root.CATACOMBS_FLOORS || []).find(f => f.L === 1);
      if (!F || typeof document === "undefined") return "";
      const Wd = 300,
        Ht = 200,
        span = 60, // metres across the scrap, about what the gravediggers' sheet shows of floor 3
        k = Wd / span,
        c = document.createElement("canvas");
      c.width = Wd;
      c.height = Ht;
      const g = c.getContext("2d"),
        rows = floorRows(F);
      g.fillStyle = "rgba(107,74,42,.85)";
      for (let py = 0; py < Ht; py += 2)
        for (let px = 0; px < Wd; px += 2) {
          const u = (px - Wd / 2) / k,
            v = (py - Ht / 2) / k;
          if (openAt(F, rows, x + u + Math.sin(v * 0.35) * 0.45, y + v + Math.sin(u * 0.31) * 0.45))
            g.fillRect(px, py, 2, 2);
        }
      // the ink thins out towards the scrap's edges
      g.globalCompositeOperation = "destination-in";
      const fade = g.createRadialGradient(Wd / 2, Ht / 2, Ht * 0.3, Wd / 2, Ht / 2, Wd * 0.55);
      fade.addColorStop(0, "rgba(0,0,0,1)");
      fade.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = fade;
      g.fillRect(0, 0, Wd, Ht);
      g.globalCompositeOperation = "source-over";
      // his X: two strokes by hand in the gravediggers' red, each wobbling a little
      g.strokeStyle = "#8e1a12";
      g.lineWidth = 3.4;
      g.lineCap = "round";
      const r = 13,
        cx = Wd / 2,
        cy = Ht / 2;
      for (const [a, b, s] of [
        [-1, -1, 1],
        [1, -1, 2]
      ]) {
        g.beginPath();
        for (let t = 0; t <= 1.0001; t += 0.1) {
          const off = Math.sin(t * 6.1 + s * 2.3) * 1.3;
          const px = cx + a * r * (1 - 2 * t) + off,
            py = cy + b * r * (1 - 2 * t) + Math.sin(t * 4.3 + s) * 1.1;
          t ? g.lineTo(px, py) : g.moveTo(px, py);
        }
        g.stroke();
      }
      redCache = { key, src: c.toDataURL() };
      return redCache.src;
    }
    const rednote = q => {
      const b = C().bodyAt && C().bodyAt(),
        src = b ? redInk(b[0], b[1]) : q.x != null ? redInk(q.x, q.y) : "";
      return `<div class="cr-paper cr-rednote" data-paper="rednote" data-id="${esc(q.id || "")}">${src ? `<img class="cr-rx" src="${src}" alt="" aria-hidden="true">` : ""}<p>Floor 2. He lies here now.</p></div>`;
    };
    const slip = q =>
      `<div class="cr-paper cr-slip" data-paper="slip" data-id="${esc(q.id || "")}"><p>${esc(q.text || "")}</p></div>`;
    const scrap = () =>
      `<div class="cr-paper cr-scrap" data-paper="scrap"><p><i>${C().RIDDLE.map(esc).join("<br>")}</i></p></div>`;
    // the same tan as the walls in the game: the built wall's four tones (view2d.js, "built wall: cut blocks in courses")
    const WALL = [
        [87, 74, 56],
        [102, 87, 66],
        [133, 115, 88],
        [158, 138, 107],
        [172, 152, 118]
      ],
      DARK = [59, 50, 38];
    const hash = (i, j) => {
      let h = Math.imul(i * 374761393 + j * 668265263, 1274126177) >>> 0;
      h ^= h >>> 13;
      return (h % 1000) / 1000;
    };
    /* Each skull's number is cut under its jaw in the long bones laid there, more of the wall's own bones and never a label
       over it, and the rows carry none (Ric, 2026-12-24: "the numbers should be under the skulls and look like they
       should be there", "the left row numbers shouldnt be there"). */
    // four by six, the largest that leaves some bone round it
    const DIGITS = [
      [".##.", "#..#", "#..#", "#..#", "#..#", ".##."],
      [".#.", "##.", ".#.", ".#.", ".#.", "###"],
      [".##.", "#..#", "...#", "..#.", ".#..", "####"],
      ["###.", "...#", ".##.", "...#", "...#", "###."],
      ["#..#", "#..#", "#..#", "####", "...#", "...#"],
      ["####", "#...", "###.", "...#", "...#", "###."],
      [".##.", "#...", "###.", "#..#", "#..#", ".##."],
      ["####", "...#", "..#.", "..#.", ".#..", ".#.."],
      [".##.", "#..#", ".##.", "#..#", "#..#", ".##."],
      [".##.", "#..#", "#..#", ".###", "...#", ".##."]
    ];
    // in the bone art's own pixels: its 864 by 1080 are 192 by 240 here. `JAWS` is the middle of each skull across, and
    // `UNDERS` the middle of the bones under each row; page.css ends each row's presses below its bones
    const TW = 13 * 32,
      TH = 240,
      JAWS = [17, 49, 81, 113, 144, 176],
      UNDERS = [54, 100, 144, 189, 234];
    const grain = (i, j) => {
      const v = Math.sin(i * 127.1 + j * 311.7) * 43758.5453;
      return v - Math.floor(v);
    };
    // the skulls' own tones, dark to light, taken off the art: big flat patches of a few colours
    const BONE = [
      [20, 14, 8],
      [76, 58, 36],
      [130, 103, 63],
      [161, 133, 86],
      [193, 165, 110],
      [230, 207, 151]
    ];
    /* Bones of a human body, lying on their sides (Ric, 2026-12-24: "they need to look like real bones that would be in a
       human body", "it doesnt have to be one bone per skull"). A skull here is 28 wide, so they are near life size: a
       thigh or a shin bone is three skulls long, an upper arm two. Each is round lumps and tapering lengths, [x, y, r] and
       [x, y, r, x2, y2, r2], x along it from 0 to L and y across it, that `numbered` runs together and lights. */
    const BODY = {
      // the thigh bone: its ball on a slanting neck, the big lump the hip turns on, and the two knuckles of the knee
      femur: L => [
        [4.2, -4.2, 4.3],
        [5, -3.4, 2.9, 11, 0.6, 3.6],
        [8, 2.6, 4.2],
        [8, 2, 4.2, 20, 0, 3.9],
        [15.5, -3, 1.9],
        [18, 0, 3.9, L * 0.55, 0, 3.6],
        [L * 0.55, 0, 3.6, L - 20, 0, 4],
        [L - 20, 0, 4, L - 7, 0, 5.4],
        [L - 4.6, -3.4, 4.5],
        [L - 4.2, 3.5, 4.2]
      ],
      // the shin bone: broad and flat-topped at the knee, slim, then the ankle with its knob
      tibia: L => [
        [3.6, -4, 3.5],
        [3.6, 3.8, 3.5],
        [5, 0, 5.4, 20, 0.3, 4],
        [11, -3.2, 2],
        [18, 0.3, 4.2, L - 18, 0, 3.6],
        [L - 18, 0, 3.6, L - 4.4, 0, 4.4],
        [L - 2.8, 3.4, 2.6]
      ],
      // the upper arm: a round head to one side, and the elbow spread wide and flat
      humerus: L => [
        [5.6, -1.8, 5.5],
        [6.6, 3, 3.4],
        [8, 0, 5, 19, 0, 3.8],
        [16, 0, 3.8, L - 14, 0, 3.7],
        [L - 14, 0, 3.7, L - 6, 0, 4.6],
        [L - 6.4, -4.6, 2.5],
        [L - 6, 4.4, 2.3],
        [L - 3.2, -1.9, 3.1],
        [L - 3, 2.2, 2.9]
      ]
    };
    // where each row's bones meet, in skulls from the left; the ones past an edge run on out of sight
    const MEET = [
      [0, 3, 5, 8, 11, 14],
      [-1, 2, 4, 7, 10, 13],
      [-2, 1, 4, 6, 9, 12, 15],
      [0, 2, 5, 8, 10, 13],
      [-1, 1, 4, 7, 9, 12, 14]
    ];
    function numbered(cv) {
      const x = cv && cv.getContext && cv.getContext("2d");
      if (!x) return;
      const jaw = k => JAWS[k % 6] + 192 * Math.floor(k / 6);
      MEET.forEach((meet, r) => {
        for (let n = 0; n + 1 < meet.length; n++) {
          const die = q => grain(n * 7 + q, r * 13 + q * 3),
            x0 = 32 * meet[n] + 1 + die(1) * 2,
            x1 = 32 * meet[n + 1] - 1 - die(2) * 2,
            L = x1 - x0,
            kind = meet[n + 1] - meet[n] < 3 ? "humerus" : (n + r) % 2 ? "tibia" : "femur",
            back = die(3) > 0.5, // which way round it lies
            over = die(4) > 0.5 ? -1 : 1, // and which side is up
            parts = BODY[kind](L),
            tilt = (die(5) - 0.5) * 3.6,
            bow = (kind === "femur" ? 3.4 : kind === "tibia" ? 2.2 : 1.4) * (die(6) > 0.5 ? 1 : -1),
            // the line down the middle of the bone
            spine = i => UNDERS[r] + 0.4 + tilt * (i / L - 0.5) + bow * (0.5 - (2 * (i / L) - 1) ** 2),
            seen = new Map(),
            // how far the bone stands out at a pixel: its parts run smoothly together
            high = (i, j) => {
              const key = i * 1000 + j;
              if (seen.has(key)) return seen.get(key);
              const u = i + 0.5 - x0,
                px = back ? L - u : u,
                py = (j + 0.5 - spine(u)) * over;
              let sum = 0;
              for (const [ax, ay, ar, bx, by, br] of parts) {
                let cx = ax,
                  cy = ay,
                  cr = ar;
                if (br) {
                  const t = Math.max(
                    0,
                    Math.min(1, ((px - ax) * (bx - ax) + (py - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))
                  );
                  cx += (bx - ax) * t;
                  cy += (by - ay) * t;
                  cr += (br - ar) * t;
                }
                const d = cr * cr - (px - cx) ** 2 - (py - cy) ** 2;
                if (d > 0) sum += d ** 2;
              }
              const h = Math.sqrt(Math.sqrt(sum));
              seen.set(key, h);
              return h;
            },
            tone = (i, j) => {
              const h = high(i, j);
              if (!h) return 0;
              const gx = high(i + 1, j) - high(i - 1, j),
                gy = high(i, j + 1) - high(i, j - 1),
                // lit from above and a little to the left, as the skulls are
                lit = (0.3 * gx + 0.72 * gy + 1.15) / Math.hypot(gx, gy, 2),
                // worn in patches with ragged edges, as the shine on the skulls' brows is
                step = (i + ((j * 5) % 7) + r * 11) / 9,
                a = grain(Math.floor(step), r * 9 + n),
                c = grain(Math.floor(step) + 1, r * 9 + n),
                v = lit + (a + (c - a) * (step - Math.floor(step)) - 0.62) * 0.55;
              return v > 0.78 ? 5 : v > 0.42 ? 4 : v > 0.2 ? 3 : v > -0.05 ? 2 : 1;
            };
          // the numbers of the skulls it lies under, each digit following the bone
          const ink = new Set();
          for (let k = Math.max(0, meet[n]); k < Math.min(13, meet[n + 1]); k++) {
            const g = [...String(k + 1)].map(d => DIGITS[+d]);
            let at = jaw(k) - (g.reduce((w, d) => w + d[0].length + 1, -1) >> 1);
            for (const d of g) {
              const top = Math.round(spine(at + d[0].length / 2 - x0)) - 3;
              d.forEach((row, j) => [...row].forEach((v, i) => v === "#" && ink.add(`${at + i},${top + j}`)));
              at += d[0].length + 1;
            }
          }
          for (let j = UNDERS[r] - 12; j <= UNDERS[r] + 12; j++)
            for (let i = Math.max(0, Math.floor(x0) - 2); i <= Math.min(TW, x1 + 2); i++) {
              let t = tone(i, j);
              // the dark round it, so it lies in front of the bones behind
              if (!t && !(high(i - 1, j) || high(i + 1, j) || high(i, j - 1) || high(i, j + 1))) continue;
              // rubbed pale round a number, so none is lost in the shadow under a bone or at a joint
              if (ink.has(`${i},${j}`)) t = 0;
              else if (t && [-1, 0, 1].some(a => [-1, 0, 1].some(c => ink.has(`${i + a},${j + c}`))))
                t = Math.max(4, t);
              x.fillStyle = `rgb(${BONE[t].join()})`;
              x.fillRect(i, j, 1, 1);
            }
        }
      });
    }
    /* Puzzle 1, at eye level: 13 skulls to a row, all of them on the screen at once and nothing to scroll (Ric,
       2026-12-24: "you shouldnt have to scroll shrimnk it if needed"); page.css sizes them to the room there is.
       The confession is copied here only when carried. */
    function wall() {
      const n = C().ACROSS;
      let h = "";
      for (let r = 0; r < 5; r++) {
        h += `<div class="cr-row" role="group" aria-label="Row ${r + 1}, ${n} skulls">`;
        for (let c = 0; c < n; c++)
          h += `<button class="cr-skull" data-skull="${r},${c}" aria-label="Row ${r + 1}, skull ${c + 1} of ${n}"></button>`;
        h += `</div>`;
      }
      const clue = me().bag.some(t => t.what === "confession")
        ? `<p class="cr-wall-clue">Your confession: <i>Count as we counted the dead: ${esc(A().countSaid)}, ${esc(A().rowSaid)} row down, from the left.</i></p>`
        : "";
      frame(
        "wall",
        `<div class="cr-wall-head"><p class="cr-carved">BONES FROM THE CEMETERY OF THE INNOCENTS <br>LAID HERE IN 1786</p><p class="cr-wall-count">5 rows · ${n} skulls in each row · Count from the left</p>${clue}</div><div class="cr-wall-fit"><div class="cr-bones"><canvas class="cr-numbers" width="${TW}" height="${TH}" aria-hidden="true"></canvas>${h}</div></div><p class="cr-note" role="status">Press a skull.</p>`,
        "Step back"
      );
      numbered(el.querySelector(".cr-numbers"));
    }
    /* The bone wall across the way into the crypt, close (Ric, 2026-12-04: "its a picture of the wall just like the
       other skeliton wall and it has a head missing. so you click the empty spot to place the head"): the same ossuary
       art, four rows of seven, the middle skull of the second row a dark hole, and not a word on it. The hole is a
       button; with the third man's skull in the pack it goes in, the hole fills, and the vault shakes its sand down
       (`dust`, from the rules' event). Without it the bones only rattle. */
    function bonewall() {
      let h = "";
      for (let r = 0; r < 4; r++) {
        h += `<div class="cr-row">`;
        for (let c = 0; c < 7; c++)
          h +=
            r === 1 && c === 3
              ? `<button class="cr-skull cr-gap in" data-gap="1" aria-label="The gap in the wall"></button>`
              : `<span class="cr-skull" aria-hidden="true"></span>`;
        h += `</div>`;
      }
      frame(
        "wall bonewall",
        `<div class="cr-bones" role="img" aria-label="A wall of skulls packed tight, one missing from the middle">${h}</div>`,
        "Step back"
      );
    }
    function gapSaid(r, b) {
      if (open !== "bonewall") return;
      const wall = el.querySelector(".cr-bones");
      if (r === "set") {
        b.classList.remove("in");
        b.disabled = true;
        if (H.sound) H.sound("rattle");
        setTimeout(() => open === "bonewall" && away(), 900);
        return;
      }
      if (wall) {
        wall.classList.remove("shake");
        void el.offsetWidth;
        wall.classList.add("shake");
      }
      if (H.sound) H.sound("rattle");
    }
    function skullSaid(r, b) {
      if (r === "scare") {
        away();
        return;
      }
      const n = el.querySelector(".cr-note");
      if (!n || open !== "wall") return;
      if (r === "right") {
        b.classList.add("in");
        if (H.sound) H.sound("rattle");
        n.textContent = "The skull sinks in with a dry click. A stone slides out below the rows.";
        setTimeout(() => open === "wall" && show("niche"), 1600);
      } else if (r === "wrong") {
        el.querySelector(".cr-bones").classList.remove("shake");
        void el.offsetWidth;
        el.querySelector(".cr-bones").classList.add("shake");
        n.textContent =
          C().state.wall.wrong === 2
            ? "The bones rattle harder. Something shifts behind them."
            : "The bones rattle. Nothing opens.";
      } else if (r === "open") show("niche");
    }
    /* The niche uses the normal searchable-container screen, beside the player's pack. */
    function niche() {
      away();
      if (H.niche) H.niche();
    }
    /* Puzzle 3, close: the plaque on floor 2, each letter pressed. */
    /* The plaque is a piece of the wall itself, a rubble wall of rough stones set in mortar, and each letter of the street
       is cut into a stone of its own that you push in (Ric, 2026-12-04: "I want it to look like the wall ... each stone
       gets a letter for the name. And you can click the stones and the wall fits the style of the game"). The words
       under it are cut a word to a stone, so no letter ever sits on a joint (Ric: "Don't put letters on any cracks").
       It is drawn here in the game's pixels, never from a photograph: a fixed layout (`rubble`), the cut stones first,
       the rest of the wall a Voronoi of rough stones round them, lit by the torch from the middle. The right stone stays
       in; a wrong one goes in and comes back out; behind every cut stone is the dark hole it goes into. Nothing says
       what the right one opens (Ric: "It needs to open something next to you it shouldn't say that it does"). */
    const RW = 240,
      RH = 104;
    let RUB = null;
    function rubble() {
      if (RUB) return RUB;
      let z = 0x51a7e3;
      const R = () => (z = (Math.imul(z, 1103515245) + 12345) >>> 0) / 4294967296,
        J = k => (R() * 2 - 1) * k;
      // a stone is a jittered quad (convex), so its edge is a line between rough corners
      const quad = (x, y, w, h, k) => {
        const c = [
          [x - w / 2 + J(k), y - h / 2 + J(k)],
          [x + w / 2 + J(k), y - h / 2 + J(k)],
          [x + w / 2 + J(k), y + h / 2 + J(k)],
          [x - w / 2 + J(k), y + h / 2 + J(k)]
        ];
        const E = c.map((a, i) => {
          const b = c[(i + 1) % 4],
            dx = b[0] - a[0],
            dy = b[1] - a[1],
            l = Math.hypot(dx, dy);
          return [a[0], a[1], dy / l, -dx / l];
        });
        return {
          x,
          y,
          w,
          h,
          c,
          E,
          x0: Math.floor(Math.min(...c.map(q => q[0]))) - 1,
          y0: Math.floor(Math.min(...c.map(q => q[1]))) - 1,
          x1: Math.ceil(Math.max(...c.map(q => q[0]))) + 1,
          y1: Math.ceil(Math.max(...c.map(q => q[1]))) + 1
        };
      };
      const sd = (q, x, y) => {
        let d = -1e9;
        for (const e of q.E) d = Math.max(d, (x - e[0]) * e[2] + (y - e[1]) * e[3]);
        return d;
      };
      const street = [...C().STREET],
        cut = [];
      const parts = street.map((c, i) =>
        c === " "
          ? { gap: 6 }
          : c === "'"
            ? { w: 9, h: 24, ch: c, i, mark: 1 }
            : { w: 19 + Math.round(R() * 3), h: 24 + Math.round(R() * 3), ch: c, i }
      );
      let total = -3.4;
      for (const q of parts) total += (q.gap || q.w) + (q.gap ? 0 : 3.4);
      let x = (RW - total) / 2;
      for (const q of parts) {
        if (q.gap) {
          x += q.gap;
          continue;
        }
        const st = quad(x + q.w / 2, 36 + J(1.2), q.w, q.h, 1.8);
        Object.assign(st, { ch: q.ch, i: q.i, mark: q.mark, press: !q.mark });
        cut.push(st);
        x += q.w + 3.4;
      }
      const words = C().UNDER.split(" "),
        ww = words.map(w => 7 + w.length * 5.8);
      total = ww.reduce((a, b) => a + b, 0) + 3.4 * (words.length - 1);
      x = (RW - total) / 2;
      words.forEach((w, k) => {
        const st = quad(x + ww[k] / 2, 73 + J(1.6), ww[k], 14 + Math.round(R() * 2), 1.5);
        Object.assign(st, { word: w });
        cut.push(st);
        x += ww[k] + 3.4;
      });
      // the rest of the wall: rough stones round them, wider than tall, of mixed sizes
      const seeds = [],
        near = (px, py) => {
          let d = 1e9;
          for (const q of cut) d = Math.min(d, sd(q, px, py));
          return d;
        };
      for (let t = 0; t < 6000 && seeds.length < 400; t++) {
        const px = -8 + R() * (RW + 16),
          py = -8 + R() * (RH + 16),
          r = 8 + R() * 10;
        if (near(px, py) < r * 0.6) continue;
        if (seeds.some(s => Math.hypot((s[0] - px) * 0.75, (s[1] - py) * 1.3) < Math.min(r, s[2]) * 0.9)) continue;
        seeds.push([px, py, r]);
      }
      // label every pixel: a cut stone (0..), mortar (-1), or a rough stone (1000 + its seed)
      const L = new Int32Array(RW * RH);
      for (let j = 0; j < RH; j++)
        for (let i = 0; i < RW; i++) {
          const px = i + 0.5,
            py = j + 0.5;
          let lab = -2,
            m = 1e9;
          for (let k = 0; k < cut.length; k++) {
            const d = sd(cut[k], px, py);
            if (d < 0) {
              lab = k;
              break;
            }
            m = Math.min(m, d);
          }
          if (lab === -2) {
            if (m < 2.1) lab = -1;
            else {
              let d1 = 1e9,
                d2 = 1e9,
                b = -1;
              for (let k = 0; k < seeds.length; k++) {
                const s = seeds[k],
                  d = Math.hypot((s[0] - px) * 0.75, (s[1] - py) * 1.3);
                if (d < d1) {
                  d2 = d1;
                  d1 = d;
                  b = k;
                } else if (d < d2) d2 = d;
              }
              lab = d2 - d1 < 1.7 ? -1 : 1000 + b;
            }
          }
          L[j * RW + i] = lab;
        }
      /* The letters are cut in pixels too (Ric, 2026-12-04: "Make the letter pixel art too"): the street's in a 7 × 9
         face with serifs, two wall pixels to one of the letter's, and the words under it in a plain 5 × 7, one to one.
         A cut pixel is a groove, dark, and the pixel under it catches the light off its lower edge. */
      const BIG = {
        R: ["######.", ".#....#", ".#....#", ".#....#", ".#####.", ".#..#..", ".#...#.", ".#....#", "###..##"],
        U: ["###.###", ".#...#.", ".#...#.", ".#...#.", ".#...#.", ".#...#.", ".#...#.", ".#...#.", "..###.."],
        E: ["#######", ".#....#", ".#.....", ".#..#..", ".####..", ".#..#..", ".#.....", ".#....#", "#######"],
        D: ["#####..", ".#...#.", ".#....#", ".#....#", ".#....#", ".#....#", ".#....#", ".#...#.", "#####.."],
        N: ["##...##", ".##...#", ".#.#..#", ".#.#..#", ".#..#.#", ".#..#.#", ".#...##", ".#....#", "###...#"],
        F: ["#######", ".#....#", ".#.....", ".#..#..", ".####..", ".#..#..", ".#.....", ".#.....", "###...."],
        "'": ["#", "#", "#"]
      };
      const SMALL = {
        T: ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
        H: ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
        E: ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
        F: ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
        I: [".###.", "..#..", "..#..", "..#..", "..#..", "..#..", ".###."],
        R: ["####.", "#...#", "#...#", "####.", "#.#..", "#..#.", "#...#"],
        S: [".####", "#....", "#....", ".###.", "....#", "....#", "####."],
        J: ["..###", "...#.", "...#.", "...#.", "...#.", "#..#.", ".##.."],
        L: ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
        O: [".###.", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
        N: ["#...#", "##..#", "#.#.#", "#..##", "#...#", "#...#", "#...#"],
        D: ["####.", "#...#", "#...#", "#...#", "#...#", "#...#", "####."],
        U: ["#...#", "#...#", "#...#", "#...#", "#...#", "#...#", ".###."],
        2: [".###.", "#...#", "....#", "...#.", "..#..", ".#...", "#####"]
      };
      const G = new Uint8Array(RW * RH);
      const cutIn = (text, font, sc, cx, cy, top) => {
        const gl = [...text].map(c => font[c] || font.E),
          w = gl.reduce((a, g) => a + g[0].length * sc, 0) + (gl.length - 1) * sc,
          h = gl[0].length * sc;
        let x0 = Math.round(cx - w / 2),
          y0 = top != null ? Math.round(top) : Math.round(cy - h / 2);
        for (const g of gl) {
          g.forEach((row, r) =>
            [...row].forEach((v, c) => {
              if (v !== "#") return;
              for (let a = 0; a < sc; a++) for (let b = 0; b < sc; b++) G[(y0 + r * sc + a) * RW + x0 + c * sc + b] = 1;
            })
          );
          x0 += g[0].length * sc + sc;
        }
      };
      for (const q of cut) {
        if (q.word) cutIn(q.word, SMALL, 1, q.x, q.y - 0.5);
        else if (q.mark) cutIn("'", BIG, 2, q.x, q.y, q.y - q.h / 2 + 4);
        else cutIn(q.ch, BIG, 2, q.x, q.y - 0.5);
      }
      const at = (i, j) => (i < 0 || j < 0 || i >= RW || j >= RH ? -1 : L[j * RW + i]);
      const light = (i, j) => {
        const dx = (i - RW / 2) / (RW * 0.58),
          dy = (j - RH * 0.48) / (RH * 0.78),
          r = Math.min(1, Math.hypot(dx, dy));
        return 1 - 0.58 * r * r;
      };
      // what a stone's pixel looks like: one of four tones, as the walls are, a step lighter along its top and left and a
      // step darker along its bottom and right; a cut is a groove with its lower lip lit
      const stonePx = (lab, i, j) => {
        const base = lab >= 1000 ? ((lab * 37) % 41) / 41 : 0.42 + ((lab * 13) % 7) / 30;
        let t = Math.floor((base * 0.7 + hash(i, j) * 0.28 + hash(i >> 1, j >> 1) * 0.18) * 4) + 1;
        t = Math.max(1, Math.min(3, t));
        if (at(i, j - 1) !== lab || at(i - 1, j) !== lab) t++;
        else if (at(i, j + 1) !== lab || at(i + 1, j) !== lab) t--;
        let c = WALL[Math.max(0, Math.min(4, t))];
        const g = G[j * RW + i];
        if (g) c = DARK.map(v => v * 0.62);
        else if (j > 0 && G[(j - 1) * RW + i]) c = WALL[4];
        else if (i > 0 && G[j * RW + i - 1]) c = WALL[Math.max(0, t - 1)];
        const f = light(i, j);
        return [c[0] * f, c[1] * f, c[2] * f];
      };
      const wall = new Uint8ClampedArray(RW * RH * 4);
      for (let j = 0; j < RH; j++)
        for (let i = 0; i < RW; i++) {
          const lab = L[j * RW + i],
            o = (j * RW + i) * 4;
          let c;
          if (lab === -1) {
            const up = at(i, j - 1),
              f = light(i, j) * (hash(i, j) < 0.3 ? 0.88 : 1);
            c = (up >= 0 ? DARK.map(v => v * 0.5) : DARK).map(v => v * f);
          } else if (lab < 1000 && cut[lab].press) {
            const f = light(i, j) * (at(i, j - 1) !== lab || at(i, j - 2) !== lab ? 0.55 : 1);
            c = [20 * f, 16 * f, 13 * f];
          } // the hole behind a stone that can be pushed
          else c = stonePx(lab, i, j);
          wall[o] = c[0];
          wall[o + 1] = c[1];
          wall[o + 2] = c[2];
          wall[o + 3] = 255;
        }
      // each stone that can be pushed is its own picture, laid over its hole
      for (let k = 0; k < cut.length; k++) {
        const q = cut[k];
        if (!q.press) continue;
        const w = q.x1 - q.x0,
          h = q.y1 - q.y0,
          px = new Uint8ClampedArray(w * h * 4);
        for (let j = 0; j < h; j++)
          for (let i = 0; i < w; i++) {
            const I = q.x0 + i,
              Jj = q.y0 + j;
            if (at(I, Jj) !== k) continue;
            const c = stonePx(k, I, Jj),
              o = (j * w + i) * 4;
            px[o] = c[0];
            px[o + 1] = c[1];
            px[o + 2] = c[2];
            px[o + 3] = 255;
          }
        q.px = px;
        q.pw = w;
        q.ph = h;
      }
      return (RUB = { cut, wall, L, G, W: RW, H: RH });
    }
    const pc = (v, of) => +((v / of) * 100).toFixed(3) + "%";
    function plaque() {
      const opened = S().plaque.open,
        at = C().STREET.indexOf(A().man),
        W = rubble();
      const box = q =>
        `left:${pc(q.x0, RW)};top:${pc(q.y0, RH)};width:${pc(q.x1 - q.x0, RW)};height:${pc(q.y1 - q.y0, RH)}`;
      const stones = W.cut
        .map(q =>
          q.press
            ? `<button class="cr-block${opened && q.i === at ? " in" : ""}" data-press="${q.i}" style="${box(q)}" aria-label="Press the stone ${q.ch}"><canvas width="${q.pw}" height="${q.ph}"></canvas></button>`
            : ""
        )
        .join("");
      const under = W.cut
        .filter(q => q.word)
        .map(q => `<span class="cr-word-cut">${esc(q.word)}</span>`)
        .join(" ");
      frame(
        "plaque",
        `<div class="cr-rubble-scroll"><div class="cr-rubble" role="group" aria-label="${esc(C().STREET)}"><canvas class="cr-rubble-wall" width="${RW}" height="${RH}"></canvas>${stones}<p class="cr-under">${under}</p></div></div><p class="cr-note" role="status"></p>`,
        "Step back"
      );
      if (!el.querySelector) return;
      const bg = el.querySelector(".cr-rubble-wall"),
        g = bg && bg.getContext && bg.getContext("2d");
      if (g) g.putImageData(new ImageData(W.wall, RW, RH), 0, 0);
      for (const b of el.querySelectorAll(".cr-block")) {
        const q = W.cut.find(q => q.i === +b.dataset.press),
          c = b.querySelector("canvas"),
          h = q && c.getContext && c.getContext("2d");
        if (h) h.putImageData(new ImageData(q.px, q.pw, q.ph), 0, 0);
      }
    }
    function pressSaid(r, b) {
      const n = el.querySelector(".cr-note");
      if (!n) return;
      if (r === "right") {
        n.textContent = "";
        if (b) b.classList.add("in");
        setTimeout(() => open === "plaque" && away(), 2600);
      } else if (r === "wrong") {
        if (b) {
          b.classList.remove("push");
          void b.offsetWidth;
          b.classList.add("push");
        }
        n.textContent = "Incorrect.";
      } else if (r === "scare" && b) b.classList.add("push");
    }
    /* Puzzle 2: the note's shapes, a box under each; the same shape is the same letter, so one fills the others. */
    function note(t) {
      const a = A(),
        N = C().NOTE,
        typed = t.typed || {};
      const words = N.split(" ")
        .map(
          w =>
            `<span class="cr-word">${[...w]
              .map(ch => {
                const i = a.key.indexOf(ch);
                if (i < 0) return `<span class="cr-p">${esc(ch)}</span>`;
                const v = typed[i] || "",
                  right = v && a.key[i] === v;
                return `<label class="cr-c">${shape(i, 26)}<input data-note="${esc(t.id)}" data-cell="${i}" maxlength="1" value="${v}" class="${right ? "ink" : ""}" aria-label="The letter for this shape" autocomplete="off" spellcheck="false"></label>`;
              })
              .join("")}</span>`
        )
        .join(" ");
      return `<div class="cr-paper cr-cipher" data-paper="note" data-id="${esc(t.id)}"><div class="cr-text">${words}</div>${t.done ? `<p class="cr-said">${esc(N)}</p>` : ""}</div>`;
    }
    /* Puzzle 5: the pieces you have on the pack's table; dragged, they snap where their torn edges fit. The sheet is
       SQ across: piece 1 its upper left, piece 2 its upper right, piece 3 its lower half, torn along edges they share. */
    const SQ = 420,
      RECT = { 1: [0, 0, 210, 210], 2: [210, 0, 210, 210], 3: [0, 210, 420, 210] },
      PAD = 10;
    /* the tears: a walk, quiet runs and sudden jags, the same every game (2026-12-09: a sine wave read as drawn). Between
       its steps of 6 it runs straight, as the outline `tear` draws does, so `inPiece` agrees with it. */
    const walk = seed => {
      let a = seed,
        d = 0;
      const R = () => {
          a = (a * 1103515245 + 12345) & 0x7fffffff;
          return a / 0x7fffffff;
        },
        v = [];
      for (let i = 0; i <= 70; i++) {
        d = d * 0.88 + (R() - 0.5) * 2.6;
        if (R() < 0.1) d += (R() - 0.5) * 11;
        d = Math.max(-9, Math.min(9, d));
        v.push(d);
      }
      return t => {
        const u = Math.max(0, Math.min(70, t / 6)),
          i = Math.min(69, Math.floor(u));
        return v[i] + (v[i + 1] - v[i]) * (u - i);
      };
    };
    const WV = walk(1786),
      WH = walk(1787),
      jv = y => 210 + WV(y),
      jh = x => 210 + WH(x);
    function tear(g, n) {
      g.beginPath();
      const L = [];
      if (n === 1) {
        L.push([0, 0], [jv(0), 0]);
        for (let y = 0; y <= 210; y += 6) L.push([jv(y), y]);
        for (let x = 210; x >= 0; x -= 6) L.push([x, jh(x)]);
      } else if (n === 2) {
        L.push([jv(0), 0], [SQ, 0]);
        for (let x = SQ; x >= 210; x -= 6) L.push([x, jh(x)]);
        for (let y = 210; y >= 0; y -= 6) L.push([jv(y), y]);
      } else {
        for (let x = 0; x <= SQ; x += 6) L.push([x, jh(x)]);
        L.push([SQ, SQ], [0, SQ]);
      }
      L.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
      g.closePath();
    }
    /* one piece, torn from the sheet, on its own canvas: here, and taped in the notebook (draw/notebook.js) */
    function drawPiece(cv, n, sheet) {
      const [rx, ry, rw, rh] = RECT[n];
      cv.width = rw + PAD * 2;
      cv.height = rh + PAD * 2;
      const g = cv.getContext("2d");
      g.translate(PAD - rx, PAD - ry);
      g.save();
      tear(g, n);
      g.clip();
      g.drawImage(sheet, 0, 0);
      g.restore();
      g.strokeStyle = "rgba(248,240,218,.75)";
      g.lineWidth = 2.2;
      if (g.setLineDash) g.setLineDash([2, 1.5, 1, 2.5]);
      tear(g, n);
      g.stroke();
      if (g.setLineDash) g.setLineDash([]); // the tear's pale fibres, not an inked edge
      return cv;
    }
    const pieceArt = n =>
      RECT[n] && typeof document !== "undefined" ? drawPiece(document.createElement("canvas"), n, gSheet(SQ)) : null;
    function pieces() {
      const have = [1, 2, 3].filter(n => me().bag.some(t => t.what === "piece" && t.n === n));
      frame(
        "pieces",
        `<p class="cr-note">${have.length === 3 ? "Their torn edges fit only one way. Fit them, then take the map to your own." : have.length === 1 ? "One piece of three. Once all three fit, take them to your map." : "Two pieces of three. Once all three fit, take them to your map."}</p><div class="cr-table"><div class="cr-target"></div>${have.map(n => `<canvas class="cr-piece" data-n="${n}"></canvas>`).join("")}</div>`
      );
      const tb = el.querySelector(".cr-table"),
        tg = el.querySelector(".cr-target"),
        sheet = gSheet(SQ),
        f = Math.min(1, (tb.clientWidth || 900) / 900);
      tg.style.width = tg.style.height = SQ * f + "px";
      tb.querySelectorAll(".cr-piece").forEach((cv, k) => {
        const n = +cv.dataset.n;
        drawPiece(cv, n, sheet);
        cv.style.width = cv.width * f + "px";
        cv.style.left = 4 + k * 22 + "%";
        cv.style.top = 6 + (k % 2) * 40 + "%";
        cv.style.transform = `rotate(${(k - 1) * 8}deg)`;
        cv.onpointerdown = e => grabPiece(e, cv, n, tb, tg, f);
      });
    }
    function grabPiece(e, cv, n, tb, tg, f) {
      e.preventDefault();
      try {
        cv.setPointerCapture(e.pointerId);
      } catch (_) {}
      const r = cv.getBoundingClientRect();
      drag = { dx: e.clientX - r.left, dy: e.clientY - r.top };
      cv.classList.remove("set");
      cv.style.transform = "";
      cv.onpointermove = m => {
        if (!drag) return;
        const t = tb.getBoundingClientRect();
        cv.style.left = m.clientX - drag.dx - t.left + "px";
        cv.style.top = m.clientY - drag.dy - t.top + "px";
      };
      cv.onpointerup = () => {
        cv.onpointermove = cv.onpointerup = null;
        drag = null;
        const t = tg.getBoundingClientRect(),
          c = cv.getBoundingClientRect(),
          tr = tb.getBoundingClientRect(),
          [rx, ry] = RECT[n],
          x = t.left + (rx - PAD) * f,
          y = t.top + (ry - PAD) * f;
        if (Math.hypot(c.left - x, c.top - y) < 36) {
          cv.style.left = x - tr.left + "px";
          cv.style.top = y - tr.top + "px";
          cv.classList.add("set");
          if (H.sound) H.sound("paper-fold");
        }
        const all = tb.querySelectorAll(".cr-piece");
        if (all.length === 3 && tb.querySelectorAll(".cr-piece.set").length === 3)
          H.act("fit", [], ok => {
            if (!ok) return;
            H.say("Three scraps, one map. The red lines cross in one place. But where?", 5);
            /* not put away by itself any more: the next step is the map, so it says so (Ric, 2026-12-10: "there needs to be a way
               to click it and take it to your map and see that you can move it") */
            const n = el.querySelector(".cr-note");
            if (n)
              n.textContent =
                "Three scraps, one map. Lay it over your map and move it until its tunnels sit on the real ones.";
            if (!el.querySelector('[data-x="tomap"]'))
              tb.insertAdjacentHTML(
                "afterend",
                `<div class="cr-go"><button class="cr-btn first" data-x="tomap">Take it to your map</button></div>`
              );
          });
      };
    }
    /* The gravediggers' sheet: floor 3 round the crypt as they drew it, wobbling, turned the way they held it, no names,
       and three red lines that cross at the tomb, one on each piece: each man drew his own line on his own third, so no
       piece alone shows where they cross (Ric, 2026-12-04: "if you get the last one you dont need to find the others",
       then "one line each. but they need to kinda be randomly drawn lines and can meet in a weird spot not right on the
       corner"). Each is a hand's line, wobbling, at an angle the game's number picks, drawn only inside its own piece. Drawn from the same floor map everybody has (map/floors.js). A pixel at
       offset s from its middle shows the ground at offset R^turn s, R a quarter turn clockwise, so turned `turn` times
       clockwise it lies on the real map. */
    /* the three men's lines, in the sheet's own 420 across: through (tx, ty) at an angle each, turned until it runs at
       least a third of the sheet's width across his piece and is not near another man's angle; a hand's wobble that
       grows away from the crossing, so the three still meet at the tomb */
    const inPiece = (n, x, y) =>
      x >= 0 &&
      y >= 0 &&
      x <= SQ &&
      y <= SQ &&
      (n === 3 ? y >= jh(x) : y < jh(x) && (n === 1 ? x < jv(y) : x >= jv(y)));
    function inkLines(ink, tx, ty) {
      const used = [],
        out = [];
      for (let n = 1; n <= 3; n++) {
        const r = (ink && ink[n - 1]) || n / 4;
        let best = null;
        for (let k = 0; k < 40 && !best; k++) {
          const a = ((r + k * 0.079) * Math.PI) % Math.PI;
          if (
            used.some(b => {
              const d = Math.abs(a - b) % Math.PI;
              return Math.min(d, Math.PI - d) < 0.4;
            })
          )
            continue;
          let run = 0;
          for (let t = -600; t <= 600; t += 4) if (inPiece(n, tx + Math.cos(a) * t, ty + Math.sin(a) * t)) run += 4;
          if (run >= 140) best = a;
        }
        const a = best == null ? r * Math.PI : best;
        used.push(a);
        const pts = [];
        for (let t = -600; t <= 600; t += 6) {
          const off =
            Math.min(1, Math.abs(t) / 70) *
            (Math.sin(t * 0.021 + n * 2.1 + r * 9) * 3.2 + Math.sin(t * 0.067 + n) * 1.2);
          pts.push([tx + Math.cos(a) * t - Math.sin(a) * off, ty + Math.sin(a) * t + Math.cos(a) * off]);
        }
        out.push(pts);
      }
      return out;
    }
    let sheetCache = null;
    function gSheet(px) {
      /* old paper (draw/aged.js), as old as Jacques's note and dirtier the longer you have been down; its ink sits in it */
      const Ag = root.CatacombsAged,
        dirt = Ag ? Ag.step(Ag.dirtOf(W(), me())) : 0;
      const cut = C().cut(),
        key = (cut ? `${px}:${cut.x}:${cut.y}:${cut.turn}` : px) + ":" + dirt;
      if (sheetCache && sheetCache.key === key) return sheetCache.c;
      const c = document.createElement("canvas");
      c.width = c.height = px;
      const g = c.getContext("2d"),
        F = (root.CATACOMBS_FLOORS || []).find(q => q.L === 2);
      if (Ag) {
        g.drawImage(Ag.sheet("gmap", px, px, Ag.hash(W().game + ":gmap"), dirt, 1).c, 0, 0, px, px);
        g.globalCompositeOperation = "multiply";
      } else {
        g.fillStyle = "#d7c69c";
        g.fillRect(0, 0, px, px);
        for (let n = 0; n < 900; n++) {
          g.fillStyle = `rgba(90,60,30,${0.04 + (n % 5) * 0.01})`;
          g.fillRect((n * 97) % px, (n * 61 + n * n) % px, 2, 2);
        }
      }
      if (F && cut) {
        const k = px / cut.size,
          rows = floorRows(F),
          q = cut.turn,
          rot = (u, v, t) => {
            for (let i = 0; i < t; i++) [u, v] = [-v, u];
            return [u, v];
          };
        g.fillStyle = Ag ? "rgba(107,74,42,.85)" : "#6b4a2a";
        for (let y = 0; y < px; y += 2)
          for (let x = 0; x < px; x += 2) {
            const [u, v] = rot((x - px / 2) / k, (y - px / 2) / k, q);
            if (openAt(F, rows, cut.x + u + Math.sin(v * 0.35) * 0.45, cut.y + v + Math.sin(u * 0.31) * 0.45))
              g.fillRect(x, y, 2, 2);
          }
        const [tu, tv] = rot(cut.tomb[0] - cut.x, cut.tomb[1] - cut.y, (4 - q) % 4),
          tx = px / 2 + tu * k,
          ty = px / 2 + tv * k,
          f = SQ / px;
        inkLines(cut.ink, tx * f, ty * f).forEach((ln, i) => {
          g.save();
          g.scale(1 / f, 1 / f);
          tear(g, i + 1);
          g.clip();
          g.strokeStyle = "#8e1a12";
          g.lineWidth = 3.4;
          g.lineCap = "round";
          g.beginPath();
          ln.forEach(([x, y], j) => (j ? g.lineTo(x, y) : g.moveTo(x, y)));
          g.stroke();
          g.restore();
        });
      }
      sheetCache = { key, c };
      return c;
    }
    /* Out with the crown: four pages (Ric, 2026-12-10, docs/mockups/catacombs/complete.html: "the letter. then the
       crown almost all by itself. and then the list of all the stuff"; the summary after it since 2026-12-20). Garnier's last letter; the crown on the dark, in
       the title's blackletter, with holy light turning behind it for anybody who earned it and never died; then the
       register, set like the Cata Guide's pages and read by your light: who was near which lock, who died, who left,
       the run, and for whoever earned it the crown on his own head, from above, facing your pointer. The ways on are
       scraps (draw/scraps.js), not buttons ("the button style is phasing out"). The last ends the game (page/world.js
       `endGame`). Who earned it is crown.js `saw` and `out`; this only reads it. */
    let awPage = 0,
      awAt = null,
      awSpin = 0,
      awFace = null;
    const LOCKS = { wall: "the skull wall", plaque: "the plaque", bone: "the bone wall", crown: "the crown lifted" };
    const way = (text, x, seed, torn, delay = "0s") =>
      `<button class="scrap drop cr-way" data-x="${x}" style="--r:${((seed % 5) - 2) * 0.6}deg;--d:${delay}" data-paper='{"seed":${seed},"torn":"${torn}"}'><span class="p"><span class="lbl">${text}</span></span></button>`;
    function awardOf(won) {
      const st = S(),
        P = W().players,
        team = (won.team || won.all).filter(i => P[i]),
        earned = won.earned || won.all,
        near = st.near || {},
        fell = st.fell || {};
      const name = i => (P[i] && P[i].name) || (near[i] && near[i].n) || "Somebody";
      const deeds = i => {
        const k = ((near[i] && near[i].k) || []).map(x => LOCKS[x]).filter(Boolean);
        if (i === won.by) k.push("carried it out");
        return k;
      };
      const gone = Object.keys(near)
        .map(Number)
        .filter(i => !team.includes(i) && near[i].k.length);
      return { team, earned, fell, name, deeds, gone, near };
    }
    function award(won) {
      const A = awardOf(won),
        m = me(),
        mine = A.earned.includes(m.id),
        died = A.fell[m.id] != null;
      if (awPage === 0)
        return frame("award cr-aw0", `${lastLetter()}${way("Turn the page", "awnext", 201, "tb")}`, false);
      if (awPage === 1) {
        const one = `<span class="cr-alone cr-pic" data-pic="crown" role="img" aria-label="The King's Crown: gold over purple velvet, jewelled arches and a cross on top."></span>`;
        const pic = !mine
          ? `<span class="cr-empty"><span class="cr-pic" data-pic="crown"></span><span class="cr-stamp">Present</span></span>`
          : died
            ? one
            : `<span class="cr-halo"><span class="cr-ray a"></span><span class="cr-ray b"></span><span class="cr-ray c"></span><span class="cr-core"></span>${one}</span>`;
        const line = !mine
          ? "You were there. The crown goes to those who were near a lock when it opened."
          : won.by === m.id
            ? "You carried it out."
            : died
              ? "You died for it. They got it out."
              : "You got out with it.";
        return frame(
          "award cr-aw1",
          `<div class="cr-solo">${pic}<h2>The King's Crown</h2><p>${line}</p>${way("Go on", "awnext", 113, "trb", ".9s")}</div>`,
          false
        );
      }
      const rows = A.team
        .map(i => {
          const has = A.earned.includes(i),
            dead = A.fell[i] != null,
            d = A.deeds(i);
          const mark = has
            ? `<span class="cr-mini cr-pic${dead ? " still" : " shim"}" data-pic="crown" aria-hidden="true"></span>`
            : `<span class="cr-mini none" aria-hidden="true">Present</span>`;
          return `<li${i === m.id ? ' class="me"' : ""}>${mark}<span class="cr-who">${esc(A.name(i))}</span><i class="cr-ld"></i><span class="cr-fate${dead ? " dead" : ""}">${dead ? `Died on floor ${A.fell[i] + 1}` : "Never died"}</span>
          <span class="cr-did">${esc(d.length ? "Near " + d.join(" · ") : "Near no lock when it opened.")}</span></li>`;
        })
        .join("");
      const left = A.gone
        .map(
          i =>
            `<p class="cr-gone"><s class="cr-who">${esc(A.name(i))}</s> was near ${esc(A.deeds(i).join(" · "))}, but left before it came out.</p>`
        )
        .join("");
      if (awPage >= 3) return summary(A, won);
      const signed = !!(H.signedIn && H.signedIn());
      const keep = signed
        ? ""
        : `<p class="cr-keep"><b>Don't lose your crown.</b> It's saved in this browser for now, so clearing it or playing somewhere else loses it. <a href="../account/?for=catacombs">Log in</a> or <a href="../account/?for=catacombs#request">make an account</a> to keep it for good.</p>`;
      const wear = !mine
        ? ""
        : `<div class="cr-wear"><figure class="cr-fig"><div class="cr-print"><div class="cr-shot" aria-hidden="true"><canvas class="film" data-aw="man" width="40" height="40"></canvas><canvas data-aw="crown" width="40" height="40"></canvas></div><i class="cr-pc tl"></i><i class="cr-pc tr"></i><i class="cr-pc bl"></i><i class="cr-pc br"></i></div>
          <figcaption>Pl. I. &nbsp;${esc(A.name(m.id))}, crowned, from above.</figcaption></figure>
        <div><p class="cr-got">You received the crown as a cosmetic item!</p><p class="cr-gotwhy">${died ? "You died once getting it, so it stays dull: no shimmer, in every game from now on." : "You never died down there, so it catches the light: it shimmers on your head in every game from now on."}</p></div>${keep}</div>`;
      frame(
        "award cr-aw2",
        `<div class="cr-paper cr-reg" data-paper="letter" data-fresh="1" data-id="register"><p class="cr-rh"><span>É. Garnier</span><span>Received</span></p>
        <h2>The King's Crown</h2><p class="cr-sub">from the coffin marked <i>le Roi</i></p><i class="cr-rule" aria-hidden="true"></i>
        <p class="cr-sec"><b>I</b>Those who brought it out</p><ul class="cr-list">${rows}</ul>${left}${wear}<span class="cr-folio">1</span></div>
        ${way("Turn the page", "awnext", 131, "tb")}`,
        false
      );
      if (mine && !awSpin) awSpin = requestAnimationFrame(awLoop);
    }
    /* The summary, the register's second leaf and the last page (Ric, 2026-12-20: "when its finnished everyone can see
       where everyone traveled. like a strava map almost lol. and with the different colors", then "i want it to match the
       final pages ... it should be like a summary. maybe even say how many batteries and candles you went through";
       mockup docs/mockups/catacombs/complete.html, "The summary"): where everybody went, on the carried maps, each in their
       own pencil (draw/route-map.js); then what it took, and the run. All of it is the players' own record (core.js
       `p.run`), read here and nowhere else. Everybody who came down is on it, those who left struck through. */
    let awMap = null;
    const HEADS = ["Batteries", "Candles", "Matches", "Chalk marks", "Thrown"],
      ONE = ["set of batteries", "candle", "match", "chalk mark", "thing thrown"],
      MANY = ["sets of batteries", "candles", "matches", "chalk marks", "things thrown"];
    function summary(A, won) {
      const P = W().players,
        m = me(),
        end = won.at || 0,
        came = p => p && p.run && p.run.legs.length,
        who = P.filter(p => p && (A.team.includes(p.id) || came(p))),
        run = p => p.run || { n: [0, 0, 0, 0, 0], m: 0, legs: [], ends: [], deep: 0 },
        km = p => (run(p).m / 1000).toFixed(1),
        cell = (v, i) => `<td>${v}<span class="k"> ${v === 1 ? ONE[i] : MANY[i]}</span></td>`;
      const rows = who
        .map(
          p =>
            `<tr class="${p.id === m.id ? "me" : ""}${A.team.includes(p.id) ? "" : " gone"}"><td><span>${esc(A.name(p.id))}</span></td><td>${km(p)}<span class="k"> km</span></td>${run(p).n.map(cell).join("")}</tr>`
        )
        .join("");
      const sum = i => who.reduce((a, p) => a + run(p).n[i], 0),
        all = (who.reduce((a, p) => a + run(p).m, 0) / 1000).toFixed(1),
        deep = 1 + who.reduce((a, p) => Math.max(a, run(p).deep), 0),
        mins = Math.max(1, Math.round(end / 60)),
        h = Math.floor(mins / 60),
        dead = A.team.filter(i => A.fell[i] != null).length;
      const time = `<p class="cr-time"><span>${h ? h + " h " : ""}${mins % 60} min under Paris</span> · <span>${deep} ${deep === 1 ? "floor" : "floors"} down</span> · <span>${dead} of ${A.team.length} died</span></p>`;
      frame(
        "award cr-aw3",
        `<div class="cr-paper cr-reg cr-sum" data-paper="letter" data-fresh="1" data-id="summary"><p class="cr-rh"><span>É. Garnier</span><span>Received</span></p>
        <h2>Under Paris</h2><p class="cr-sub">the way down, and what it took</p><i class="cr-rule" aria-hidden="true"></i>
        <p class="cr-sec"><b>II</b>Where everybody went</p><div class="cr-routes"></div>
        <p class="cr-sec cr-sec2"><b>III</b>What it took</p>
        <table class="took"><thead><tr><th></th><th>Km walked</th>${HEADS.map(x => `<th>${x}</th>`).join("")}</tr></thead>
        <tbody>${rows}</tbody><tfoot><tr><td>Altogether</td><td>${all}<span class="k"> km</span></td>${HEADS.map((x, i) => cell(sum(i), i)).join("")}</tr></tfoot></table>
        ${time}<span class="cr-folio">2</span></div>
        ${way("End the game", "awend", 127, "tbl")}<p class="cr-after">Back to the title, for everybody.</p>`,
        false
      );
      const box = el.querySelector(".cr-routes"),
        RM = root.CatacombsRouteMap,
        F = root.CATACOMBS_FLOORS;
      if (!box || !RM || !F) return;
      const data = {
        secs: end,
        floors: RM.floorsOf(F),
        people: who.filter(came).map(p => ({
          name: A.name(p.id),
          me: p.id === m.id,
          ink: p.run.ink,
          legs: p.run.legs,
          ends: p.run.ends.map(e => ({ what: e.what, L: e.L, x: e.x / 10, y: e.y / 10, t: e.t }))
        }))
      };
      awMap = RM.mount(box, { data, maps: "map/" });
    }
    /* him from above in the photograph, facing your pointer as on the page about you (Ric, 2026-12-10: "make it so the
       character follows the mouse to like the edit character screen"), his own colours and the crown on his head as
       everybody sees it (person2d.js `worn`); until a pointer comes, turning slowly on his own */
    let awPaint = null,
      awFloor = null;
    function awLoop(t) {
      awSpin = 0;
      const m = el.querySelector('[data-aw="man"]'),
        c = el.querySelector('[data-aw="crown"]'),
        P = root.CatacombsPerson;
      if (open !== "award" || !m || !P) return;
      if (!awFloor) {
        awFloor = document.createElement("canvas");
        awFloor.width = awFloor.height = 40;
        const f = awFloor.getContext("2d");
        let s = 77;
        const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
        for (let y = 0; y < 40; y++)
          for (let x = 0; x < 40; x++) {
            const d = Math.hypot(x - 20, y - 20) / 26,
              k = Math.max(0, 1 - d * d) * (0.75 + r() * 0.4),
              v = Math.round(22 + 70 * k);
            f.fillStyle = `rgb(${v + 8},${v},${Math.round(v * 0.82)})`;
            f.fillRect(x, y, 1, 1);
          }
      }
      let want = -Math.PI / 2 + Math.sin(t / 1400) * 0.9;
      if (awAt) {
        const b = m.getBoundingClientRect();
        if (b.width) want = Math.atan2(awAt[1] - (b.top + b.height / 2), awAt[0] - (b.left + b.width / 2));
      }
      awFace = awFace == null ? want : awFace + Math.atan2(Math.sin(want - awFace), Math.cos(want - awFace)) * 0.25;
      awPaint = awPaint || P.Painter();
      const d = (me().dress || [0, 0, 0]).slice(0, 3),
        worn = A0();
      const pic = awPaint.person(
        {
          dress: d,
          look: awFace,
          body: awFace,
          face: awFace,
          speed: 0,
          vx: 0,
          vy: 0,
          gait: 0,
          steps: 0,
          up: 1,
          hp: 1,
          lit: true,
          hold: "torch"
        },
        W().RULES,
        t / 1000,
        1
      );
      const g = m.getContext("2d");
      g.clearRect(0, 0, 40, 40);
      g.drawImage(awFloor, 0, 0);
      g.drawImage(pic, 8, 8, 40, 40, 0, 0, 40, 40);
      /* the crown on its own canvas, over the film's sepia: on his head as person2d.js sets it (14 of his 56 pixels,
         its centre .02 m and a little ahead of his own), shimmering if he never died */
      const k = c.getContext("2d");
      k.clearRect(0, 0, 40, 40);
      const step = Math.round(awFace / (Math.PI / 24)) * (Math.PI / 24),
        hd = 0.02 / P.metre,
        cr = P.wornCanvas(14, step + Math.PI / 2, worn === 2 ? P.glintAt(t / 1000) : null);
      k.drawImage(cr, Math.round(20 + Math.cos(step) * hd - 7), Math.round(20 + Math.sin(step) * hd - 7));
      awSpin = requestAnimationFrame(awLoop);
    }
    const A0 = () => {
      const w = S().won,
        f = S().fell || {};
      return w && (w.earned || w.all).includes(me().id) ? (f[me().id] != null ? 1 : 2) : 0;
    };
    el.addEventListener("pointermove", e => {
      awAt = [e.clientX, e.clientY];
    });
    el.addEventListener("pointerdown", e => {
      awAt = [e.clientX, e.clientY];
    });
    // a paper as it is read, by kind: here, and taped in the notebook (draw/notebook.js)
    const body = q =>
      q.what === "letter"
        ? letter()
        : q.what === "confession"
          ? confession(q)
          : q.what === "note"
            ? note(q)
            : q.what === "slip"
              ? slip(q)
              : q.what === "rednote"
                ? rednote(q)
                : scrap();
    function paint() {
      if (awMap) {
        awMap.stop();
        awMap = null;
      }
      if (!open) return;
      const t = item;
      if (open === "reading") {
        const active = document.activeElement,
          cell = active && active.dataset && active.dataset.cell,
          id = active && active.dataset && active.dataset.note;
        readers = readers.map(q => me().bag.find(b => b.id === q.id) || q);
        frame(
          "reading",
          `<div class="cr-readers">${readers.map(q => `<section class="cr-reader" aria-label="${esc(paperNames[q.what])}"><h2>${esc(paperNames[q.what])}</h2>${body(q)}</section>`).join("")}</div>`,
          readers.length > 1 ? "Put both away" : "Put it away"
        );
        if (cell != null) {
          const input = [...el.querySelectorAll(`input[data-cell="${cell}"]`)].find(i => i.dataset.note === id);
          if (input) input.focus();
        }
      } else if (open === "letter") frame("paper", letter(), closeAs || undefined);
      else if (open === "letter2") frame("paper", lastLetter());
      else if (open === "confession") frame("paper", confession(t), closeAs || undefined);
      else if (open === "crown")
        frame(
          "treasure",
          `<span class="cr-pic cr-treasure" data-pic="crown" role="img" aria-label="A gold crown over purple velvet: engraved gold, curved jewelled arches, red, green and blue stones, and a jewelled cross on top."></span><h2>The King's Crown</h2><p class="cr-note">Gold, heavy, set with stones of every colour. Nobody made this for a king.</p>`
        );
      else if (open === "scrap") frame("paper", scrap());
      else if (open === "wall") wall();
      else if (open === "bonewall") bonewall();
      else if (open === "niche") niche();
      else if (open === "plaque") plaque();
      else if (open === "note") {
        const keep = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.cell;
        const cur = me().bag.find(q => q.id === t.id) || t;
        item = cur;
        frame("paper", note(cur));
        if (keep != null) {
          const i = [...el.querySelectorAll(`input[data-cell="${keep}"]`)][0];
          if (i) i.focus();
        }
      } else if (open === "pieces") pieces();
      else if (open === "award") award(t);
      else if (open === "sheaf") {
        const L = {
          letter: "Garnier's letter",
          confession: "The confession",
          note: `${first(0)}'s note`,
          scrap: "The Poem",
          gmap: "The gravediggers' map"
        };
        frame(
          "sheaf",
          `<h2>Papers</h2><div class="cr-sheaf">${me()
            .bag.filter(q => L[q.what])
            .map(q => `<button data-paper="${q.id}">${L[q.what]}</button>`)
            .join("")}</div>`
        );
      }
    }
    /* The right stone goes in, and the vault above sheds what a hundred years left on it (Ric, 2026-12-04: "there needs to
       be visible sand falling down the screen like the blood does. But have it be sand and dust particles"): trickles of
       sand pouring from cracks along the top, grains bouncing off nothing on their way down, and fine dust that drifts
       and hangs, on a coarse grid like the blood's. About six seconds; over the close-up and the game alike. With
       reduced motion, only the hanging dust, still. */
    let dusting = null;
    function dust() {
      if (typeof document === "undefined") return;
      if (dusting) dusting.stop();
      const c = document.createElement("canvas"),
        g = c.getContext("2d"),
        K = 4,
        still = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
      c.className = "cr-dust";
      c.setAttribute("aria-hidden", "true");
      document.body.append(c);
      const W = (c.width = Math.ceil(innerWidth / K)),
        H = (c.height = Math.ceil(innerHeight / K)),
        r = Math.random,
        SAND = ["#b59a6a", "#9c8256", "#c9b184", "#857049", "#d8c49a"];
      // where the sand comes through: a few cracks along the top, each pouring for a while and thinning out
      const cracks = Array.from({ length: 5 + Math.floor(r() * 4) }, () => ({
        x: Math.floor(r() * W),
        rate: 30 + r() * 60,
        from: r() * 0.8,
        until: 3 + r() * 2.2,
        wob: r() * 6
      }));
      const grains = [],
        motes = Array.from({ length: Math.floor((W * H) / 260) }, () => ({
          x: r() * W,
          y: r() * H * 0.5 - H * 0.15,
          vx: (r() - 0.5) * 3,
          vy: 2 + r() * 5,
          a: 0.12 + r() * 0.25,
          age: -r() * 1.5
        }));
      // a first shake: a shower of loose grains all across the top
      for (let i = 0; i < W * 1.2; i++)
        grains.push({ x: r() * W, y: -r() * H * 0.8, vx: (r() - 0.5) * 3, vy: r() * 8, c: SAND[Math.floor(r() * 5)] });
      let t = 0,
        last = performance.now(),
        id = 0;
      function step(now) {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        t += still ? 0 : dt;
        g.clearRect(0, 0, W, H);
        const fade = Math.max(0, Math.min(1, (6.2 - t) / 1.8));
        // the dust hanging in the air, catching what light there is
        g.fillStyle = `rgba(150,130,100,${(0.1 * fade * Math.min(1, t * 2 + (still ? 1 : 0))).toFixed(3)})`;
        g.fillRect(0, 0, W, H);
        for (const m of motes) {
          m.age += dt;
          if (m.age < 0) continue;
          m.x += (m.vx + Math.sin(t * 0.8 + m.y * 0.05) * 2) * dt;
          m.y += m.vy * dt;
          g.fillStyle = `rgba(214,198,160,${(m.a * fade).toFixed(3)})`;
          g.fillRect(Math.round(m.x), Math.round(m.y), 1, 1);
        }
        if (!still) {
          for (const k of cracks)
            if (t > k.from && t < k.until) {
              const n = k.rate * dt * (1 - (t - k.from) / (k.until - k.from));
              for (let i = 0; i < n; i++)
                grains.push({
                  x: k.x + Math.sin(t * 9 + k.wob) * 0.6 + (r() - 0.5) * 1.4,
                  y: 0,
                  vx: (r() - 0.5) * 1.5,
                  vy: 10 + r() * 10,
                  c: SAND[Math.floor(r() * 5)]
                });
            }
          for (let i = grains.length - 1; i >= 0; i--) {
            const q = grains[i];
            q.vy = Math.min(H * 0.5, q.vy + 70 * dt);
            q.x += q.vx * dt;
            q.y += q.vy * dt;
            if (q.y > H + 2) {
              grains.splice(i, 1);
              continue;
            }
            g.fillStyle = q.c;
            g.globalAlpha = fade;
            g.fillRect(Math.round(q.x), Math.round(q.y), 1, q.vy > H * 0.35 ? 2 : 1);
          }
          g.globalAlpha = 1;
        }
        if ((still && t === 0 && now - start > 2500) || (!still && t > 6.2)) return stop();
        id = requestAnimationFrame(step);
      }
      const start = performance.now();
      function stop() {
        cancelAnimationFrame(id);
        c.remove();
        if (dusting && dusting.c === c) dusting = null;
      }
      dusting = { c, stop };
      id = requestAnimationFrame(step);
    }
    return {
      show,
      read,
      limit,
      away,
      paint,
      dust,
      paper: t => (paperNames[t.what] ? body(t) : ""),
      piece: pieceArt,
      get ids() {
        return readers.map(t => t.id);
      },
      get count() {
        return readers.length;
      },
      get showing() {
        return open;
      },
      sheet: gSheet,
      shape,
      rubble
    };
  }
  /* The floor maps are rows of runs (tools/build-floors.mjs): is a spot open ground? */
  const ROWS = new WeakMap();
  function floorRows(F) {
    let r = ROWS.get(F);
    if (!r) {
      r = F.rows.split(";").map(s => (s ? s.split(",").map(Number) : []));
      ROWS.set(F, r);
    }
    return r;
  }
  function openAt(F, rows, x, y) {
    const i = Math.floor((x - F.box[0]) / F.res),
      j = Math.floor((y - F.box[1]) / F.res);
    if (j < 0 || j >= rows.length || i < 0 || i >= F.w) return false;
    let at = 0,
      o = false;
    for (const n of rows[j]) {
      if (i < at + n) return o;
      at += n;
      o = !o;
    }
    return false;
  }
  root.CatacombsCrownScreens = Screens;
  root.CatacombsFloorAt = { floorRows, openAt };
})(self);
