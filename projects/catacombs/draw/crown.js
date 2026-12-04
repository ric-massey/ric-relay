/* The King's Crown's screens (docs/KINGS-CROWN.md, built 2026-12-03): the prize menu, the papers (the archivist's two
   letters, the confession that gains a line at each place and carries the cipher key, the scrap), the skull wall and
   its niche, the Rue d'Enfer plaque close up, Jacques's note in pigpen with a box under each shape, the three torn pieces on
   the pack's table, and the award. Everything they change goes through `act` (index.html), so a server does it at the
   same step for everybody; they only read the world. The rules are rules/crown.js. */
(function (root) {
  "use strict";
  const MARKS = { cross: "M0 -9V9M-6 -3H6", key: "M-6 0a4 4 0 1 0 0.1 0M-2 0H8M5 0V4M8 0V3", spade: "M0 -9C-7 -3 -7 2 0 3C7 2 7 -3 0 -9M0 3V9M-4 9H4" };
  const mark = (k, s = 18) => `<svg class="cr-mk" viewBox="-10 -10 20 20" width="${s}" height="${s}" aria-hidden="true"><path d="${MARKS[k]}"/></svg>`;
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

  /* A pigpen shape: its cell (0 to 25) drawn as the lines round it in the grids, with a dot in the second of each pair. */
  function shape(cell, s = 28, ink = "#2d2620", carved = false) {
    const g = cell < 18 ? cell % 9 : (cell - 18) % 4, dot = (cell >= 9 && cell < 18) || cell >= 22, m = 4, a = m, b = s - m, c = s / 2; let d = "";
    if (cell < 18) { const col = g % 3, row = Math.floor(g / 3); if (row > 0) d += `M${a} ${a}H${b}`; if (row < 2) d += `M${a} ${b}H${b}`; if (col > 0) d += `M${a} ${a}V${b}`; if (col < 2) d += `M${b} ${a}V${b}`; }
    else d = [`M${a} ${a}L${c} ${b}L${b} ${a}`, `M${a} ${a}L${b} ${c}L${a} ${b}`, `M${b} ${a}L${a} ${c}L${b} ${b}`, `M${a} ${b}L${c} ${a}L${b} ${b}`][g];
    const dx = cell < 18 ? c : [c, c + 5, c - 5, c][g], dy = cell < 18 ? c : [c - 5, c, c, c + 5][g];
    if (carved) return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true" class="cut"><g fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="${d}" stroke="rgba(255,236,200,.22)" stroke-width="3" transform="translate(.7 .9)"/><path d="${d}" stroke="${ink}" stroke-width="2.9"/><path d="${d}" stroke="#2a2118" stroke-width="1.1" transform="translate(.35 .45)"/></g>${dot ? `<circle cx="${dx + .6}" cy="${dy + .8}" r="2.4" fill="rgba(255,236,200,.2)"/><circle cx="${dx}" cy="${dy}" r="2.4" fill="${ink}"/>` : ""}</svg>`;
    return `<svg viewBox="0 0 ${s} ${s}" width="${s}" height="${s}" aria-hidden="true"><path d="${d}" fill="none" stroke="${ink}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/>${dot ? `<circle cx="${dx}" cy="${dy}" r="2.2" fill="${ink}"/>` : ""}</svg>`;
  }

  /* Ric, 2026-12-03: "I want it to actually look like a wall of skulls." One continuous, front-facing ossuary,
     built-in imagegen artwork in skull-wall.webp: six skulls across and five down, repeated four times horizontally.
     Transparent hit areas follow those exact cells. There are no separate icon pictures or button backgrounds. */

  function Screens(el, H) {
    // H: { world(), act(name, args, done), say(text, s), sound(name), closed() }
    let open = null, item = null, onGo = null, drag = null, closeAs = null, readers = [];
    const paperNames = { letter: "The archivist's letter", confession: "The confession", get note() { return `${first(0)}'s note`; }, scrap: "The scrap" };
    const W = () => H.world(), C = () => W().crown, S = () => C().state, me = () => W().me;
    el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !open) return; const d = b.dataset;
      if (d.x === "close") return away();
      if (d.prize) return H.act("prize", [d.prize, d.how], () => paint());
      if (d.x === "go") { const f = onGo; open = null; el.hidden = true; el.innerHTML = ""; if (f) f(); return; }   // not `away`: going in is not backing out
      if (d.paper) { const t = me().bag.find(q => q.id === d.paper); if (t && t.what === "gmap") { away(); if (H.map) H.map(); return; } if (t) show(t.what === "note" ? "note" : t.what, t); return; }
      if (d.skull) { const [r, c] = d.skull.split(",").map(Number); return H.act("skull", [r, c], res => skullSaid(res, b)); }
      if (d.press != null) return H.act("press", [+d.press], res => pressSaid(res, b));
      if (d.x === "turn") return;
      if (d.x === "apart") return H.act("unfit", [item && item.id], () => away());
    });
    el.addEventListener("input", e => { const i = e.target; if (!i.dataset || i.dataset.cell == null || !["note", "reading"].includes(open)) return; const v = i.value.slice(-1).toUpperCase(); i.value = v;
      H.act("cipher", [i.dataset.note || item.id, +i.dataset.cell, v], () => paint()); });
    el.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); away(); } }, true);

    function frame(cls, inner, close = "Put it away") { el.hidden = false; el.className = "cr " + cls; el.innerHTML = `<div class="cr-in">${inner}</div><button class="cr-close" data-x="close">${close}</button>`;
      // pictures the pack also shows are its own drawings (papers.js), scaled up pixel for pixel
      if (el.querySelectorAll && root.CatacombsPapers && root.CatacombsPapers.picture) for (const s of el.querySelectorAll(".cr-pic[data-pic]")) { const c = root.CatacombsPapers.picture(s.dataset.pic); if (c) s.append(c); } }
    function away() { if (!open) return; const back = open === "reading"; open = null; item = null; readers = []; closeAs = null; el.hidden = true; el.innerHTML = ""; drag = null; if (H.reading) H.reading(0); if (H.closed) H.closed(back); }
    function show(what, it, go, label) { readers = []; if (H.reading) H.reading(0); open = what; item = it || null; onGo = go || onGo; closeAs = label || null; paint(); if (H.sound) H.sound(what === "prizes" ? "page-turn" : "paper-fold"); }
    /* Reading from the pack preserves the first paper when a second is chosen. A third replaces the second,
       so the key can stay on the table while other clues are compared (Ric, 2026-12-04: "2 things open"). */
    function read(t) {
      if (!t || !paperNames[t.what]) return;
      if (open !== "reading") readers = []; open = "reading"; item = null; onGo = null; closeAs = null;
      const i = readers.findIndex(q => q.id === t.id); if (i >= 0) readers[i] = t; else if (readers.length < 2) readers.push(t); else readers[1] = t;
      if (H.reading) H.reading(readers.length); paint(); if (H.sound) H.sound("paper-fold");
    }
    // A map or book uses the second place too; keep the first clue and put the second back.
    function limit(n) { if (open !== "reading" || readers.length <= n) return; readers = readers.slice(0, n); if (H.reading) H.reading(readers.length); paint(); }

    /* Screen 2: the prizes, who leads and who aids each, and Go in. */
    function prizes() {
      const st = S(), p = me(), name = id => { const q = W().players[id]; return esc(q && q.name || (id === p.id ? "You" : "Somebody")); }, mine = C().on(p);
      const cards = C().PRIZES.map(z => { const q = st.prizes[z.id], lead = q.lead != null ? name(q.lead) : "— nobody yet", here = q.lead === p.id || q.aid.includes(p.id);
        const btn = here ? `<button data-prize="${z.id}" data-how="off">Step off</button>` : !z.built ? `<span class="cr-soon">Not ready yet</span>` : q.lead == null ? `<button data-prize="${z.id}" data-how="lead">Lead</button>` : `<button data-prize="${z.id}" data-how="aid">Aid</button>`;
        const pips = { Easy: 1, Medium: 2, Hard: 3 }[z.level] || 2, lv = `<span class="cr-lv">${[1, 2, 3].map(k => `<i class="${k <= pips ? "on" : ""}"></i>`).join("")} ${z.level}</span>`;
        const who = !z.built ? "" : `<p class="cr-who">${q.lead != null ? `Led by <b>${lead}</b>` : "Nobody leads it yet"}${q.aid.length ? `<br>Aiding: <b>${q.aid.map(name).join(", ")}</b>` : ""}</p>`;
        return `<article class="cr-card${here ? " on" : ""}${z.built ? "" : " shut"}">${here ? `<span class="cr-seal">${q.lead === p.id ? "You lead it" : "You aid it"}</span>` : ""}${z.id === "crown" ? `<span class="cr-pic cr-prize-art" data-pic="crown" role="img" aria-label="A battered gold crown set with mismatched stolen jewels."></span>` : ""}<div class="cr-top"><h3>${z.name}</h3>${lv}</div><p class="cr-line">${z.line}</p><div class="cr-foot">${who}${btn}</div></article>`; }).join("");
      frame("prizes", `<h2>Choose a prize</h2><p class="cr-note">Five lead, one prize each. Anybody else aids.</p><div class="cr-cards">${cards}</div><div class="cr-go"><button class="cr-btn" data-x="close">Back</button><button class="cr-btn first" data-x="go">${mine ? "Go in" : "Go in with no prize"}</button>${st.won ? `<p class="cr-note">The crown is out. ${esc(W().players[st.won.by] && W().players[st.won.by].name || "Somebody")} brought it up.</p>` : ""}</div>`, "Back");
      el.querySelector(".cr-close").dataset.x = "close";
    }
    /* The papers, on paper. */
    const A = () => S().a, men = () => A().men || [], first = k => (men()[k] || { name: ["Jacques", "Denis", "Louis"][k] }).name;
    /* the three, each with his mark; the second of his name says so (Ric, 2026-12-04: "one of the names has II next to it") */
    const names = () => men().map(m => `<span class="cr-man">${mark(m.mark)} ${esc(m.name)} ${esc(m.sur)}${m.ii ? " II" : ""}</span>`).join(" · ");
    function letter() { return `<div class="cr-paper"><p class="cr-from">Archives nationales, Paris</p><p>To the Explorer,</p>
      <p>In the spring of 1786 the city emptied the cemetery of the Innocents into the old quarries under the road to Orléans. Six hundred years of the dead, moved by cart at night. Among them, three gravediggers found a lead coffin with no name on it, only two words scratched in the lid: <i>le Roi</i>. The King. In it was a crown.</p>
      <p>They believed it was sacred. The gravediggers decided to hide the coffin deep in the catacombs. It is said each created puzzles to hide the way to the coffin.</p>
      <p>Three months ago, one of them, a close friend of mine, told me as he lay dying where he had written a note to help find it. I have copied it for you, along with a cipher that might be needed. Both are in your backpack, along with all the gear you should need.</p>
      <p>On your map, I marked the place he always mentioned: the wall of the Innocents, 1786.</p>
      <p>I am far too old for ladders.</p><p>Bring me the crown, if it exists, and I will give you more riches than the crown is worth.</p><p class="cr-sig">É. Garnier</p></div>`; }
    function lastLetter() { return `<div class="cr-paper"><p class="cr-from">Archives nationales, Paris</p><p>You found him.</p>
      <p>I owe you the truth now. I always believed the gravediggers were wrong, and that <i>le Roi</i> was only a joke cut into a pauper's coffin. Look at the stones in that crown. No goldsmith to any king set them. They are rings, earrings, a bishop's ring, a dozen other people's treasures, all prised out and set in gold together.</p>
      <p>He was the King of Thunes: the king of the beggars and thieves of Paris, crowned by his own people in the Court of Miracles, and buried with everything they ever stole for him. No church would take him, so they put him with the poor at the Innocents, and three gravediggers, long after, did what his subjects would have done. They stole it.</p>
      <p>Your payment is waiting. So is my thanks.</p><p class="cr-sig">É. Garnier</p></div>`; }
    function confession(t) { const a = A(), lines = (t && t.lines) || [];
      return `<div class="cr-paper cr-conf"><p><i>Count as we counted the dead: ${esc(a.countSaid)}, ${esc(a.rowSaid)} row down, from the left.</i></p>
        <p><i>Three of us, three pieces.</i></p><p class="cr-names">${names()}</p>
        <p class="cr-key-title">Cipher key</p>${cipherKey()}
        ${lines.length ? `<div class="cr-log">${lines.map(k => `<p>${esc(C().said(k))}</p>`).join("")}</div>` : ""}</div>`; }
    /* Ric, 2026-12-04: give the letter-to-symbol key on this starting page, instead of after the skulls. It uses
       the same seeded alphabet as Jacques's note, so every game's printed key decodes its own note. */
    function cipherKey() {
      const k = A().key; let g = "";
      for (const [from, n] of [[0, 9], [9, 9], [18, 4], [22, 4]]) { g += `<div class="cr-grid g${n}">`; for (let i = from; i < from + n; i++) g += `<span class="cr-k" role="img" aria-label="${k[i]}: cipher symbol ${i + 1}"><b>${k[i]}</b>${shape(i, 26)}</span>`; g += `</div>`; }
      return `<div class="cr-key">${g}</div>`;
    }
    const scrap = () => `<div class="cr-paper cr-scrap"><p><i>${esc(first(2))} wrote in the dark. Give him light, and give it low.</i></p></div>`;
    /* Puzzle 1, at eye level: the wall scrolls inside its frame so all 24 skulls stay large enough to count and tap.
       The confession is copied here only when carried. Row labels stay by the left edge, even on a phone. */
    function wall() {
      let h = "";
      for (let r = 0; r < 5; r++) {
        h += `<div class="cr-row" role="group" aria-label="Row ${r + 1}, 24 skulls"><span class="cr-row-num" aria-hidden="true">${r + 1}</span>`;
        for (let c = 0; c < 24; c++) h += `<button class="cr-skull" data-skull="${r},${c}" aria-label="Row ${r + 1}, skull ${c + 1} of 24"><span aria-hidden="true">${c + 1}</span></button>`;
        h += `</div>`;
      }
      const clue = me().bag.some(t => t.what === "confession") ? `<p class="cr-wall-clue">Your confession: <i>Count as we counted the dead: ${esc(A().countSaid)}, ${esc(A().rowSaid)} row down, from the left.</i></p>` : "";
      frame("wall", `<div class="cr-wall-head"><p class="cr-carved">BONES FROM THE CEMETERY OF THE INNOCENTS<br>LAID HERE IN 1786</p><p class="cr-wall-count">5 rows · 24 skulls in each row · Count from the left</p>${clue}<p class="cr-wall-hint">Scroll sideways to see the whole wall.</p></div><div class="cr-wall-pan" tabindex="0" role="region" aria-label="Skull wall, scroll sideways for all 24 skulls in each row"><div class="cr-bones">${h}</div></div><p class="cr-note" role="status">Press a skull.</p>`, "Step back");
    }
    function skullSaid(r, b) {
      if (r === "scare") { away(); return; }
      const n = el.querySelector(".cr-note"); if (!n || open !== "wall") return;
      if (r === "right") { b.classList.add("in"); if (H.sound) H.sound("rattle"); n.textContent = "The skull sinks in with a dry click. A stone slides out below the rows."; setTimeout(() => open === "wall" && show("niche"), 1600); }
      else if (r === "wrong") { el.querySelector(".cr-bones").classList.remove("shake"); void el.offsetWidth; el.querySelector(".cr-bones").classList.add("shake"); n.textContent = C().state.wall.wrong === 2 ? "The bones rattle harder. Something shifts behind them." : "The bones rattle. Nothing opens."; }
      else if (r === "open") show("niche");
    }
    /* The niche uses the normal searchable-container screen, beside the player's pack. */
    function niche() {
      away(); if (H.niche) H.niche();
    }
    /* Puzzle 3, close: the plaque on floor 2, each letter pressed. */
    /* Each letter is its own stone, set in the wall, and pressing one pushes it in (Ric, 2026-12-04: "The plaque needs
       designed a stone for each letter. So it looks like you push them in"). The right one stays in; a wrong one goes
       in and comes back out. Under it, cut into the wall: what to press. Nothing says what the right one opens (Ric: "It
       needs to open something next to you it shouldn't say that it does"): you see it when you step back. */
    function plaque() {
      const s = C().STREET, opened = S().plaque.open, at = s.indexOf(A().man);
      frame("plaque", `<div class="cr-stone plaque"><div class="cr-letters">${[...s].map((c, i) => /[A-Z]/.test(c) ? `<button class="cr-block${opened && i === at ? " in" : ""}" data-press="${i}" aria-label="Press the stone ${c}">${c}</button>` : c === "'" ? `<span class="cr-mark">'</span>` : `<span class="cr-gap"></span>`).join("")}</div>
        <p class="cr-under">${esc(C().UNDER)}</p></div><p class="cr-note" role="status"></p>`, "Step back"); }
    function pressSaid(r, b) { const n = el.querySelector(".cr-note"); if (!n) return;
      if (r === "right") { n.textContent = ""; if (b) b.classList.add("in"); setTimeout(() => open === "plaque" && away(), 2600); }
      else if (r === "wrong") { if (b) { b.classList.remove("push"); void b.offsetWidth; b.classList.add("push"); } n.textContent = "Somewhere in the stone, a bell rings once."; }
      else if (r === "scare" && b) b.classList.add("push"); }
    /* Puzzle 2: the note's shapes, a box under each; the same shape is the same letter, so one fills the others. */
    function note(t) {
      const a = A(), N = C().NOTE, typed = t.typed || {};
      const words = N.split(" ").map(w => `<span class="cr-word">${[...w].map(ch => { const i = a.key.indexOf(ch); if (i < 0) return `<span class="cr-p">${esc(ch)}</span>`; const v = typed[i] || "", right = v && a.key[i] === v;
        return `<label class="cr-c">${shape(i, 26)}<input data-note="${esc(t.id)}" data-cell="${i}" maxlength="1" value="${v}" class="${right ? "ink" : ""}" aria-label="The letter for this shape" autocomplete="off" spellcheck="false"></label>`; }).join("")}</span>`).join(" ");
      return `<div class="cr-paper cr-cipher"><div class="cr-text">${words}</div>${t.done ? `<p class="cr-said">${esc(N)}</p>` : ""}</div>`;
    }
    /* Puzzle 5: the pieces you have on the pack's table; dragged, they snap where their torn edges fit. The sheet is
       SQ across: piece 1 its upper left, piece 2 its upper right, piece 3 its lower half, torn along edges they share. */
    const SQ = 420, RECT = { 1: [0, 0, 210, 210], 2: [210, 0, 210, 210], 3: [0, 210, 420, 210] }, PAD = 10;
    const jv = y => 210 + Math.sin(y * .11) * 5 + Math.sin(y * .37 + 1) * 2.5, jh = x => 210 + Math.sin(x * .09 + 2) * 5 + Math.sin(x * .41) * 2.5;
    function tear(g, n) { g.beginPath(); const L = [];
      if (n === 1) { L.push([0, 0], [jv(0), 0]); for (let y = 0; y <= 210; y += 6) L.push([jv(y), y]); for (let x = 210; x >= 0; x -= 6) L.push([x, jh(x)]); }
      else if (n === 2) { L.push([jv(0), 0], [SQ, 0]); for (let x = SQ; x >= 210; x -= 6) L.push([x, jh(x)]); for (let y = 210; y >= 0; y -= 6) L.push([jv(y), y]); }
      else { for (let x = 0; x <= SQ; x += 6) L.push([x, jh(x)]); L.push([SQ, SQ], [0, SQ]); }
      L.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); g.closePath(); }
    function pieces() {
      const have = [1, 2, 3].filter(n => me().bag.some(t => t.what === "piece" && t.n === n));
      frame("pieces", `<p class="cr-note">${have.length === 3 ? "Their torn edges fit only one way." : have.length === 1 ? "One piece of three." : "Two pieces of three."}</p><div class="cr-table"><div class="cr-target"></div>${have.map(n => `<canvas class="cr-piece" data-n="${n}"></canvas>`).join("")}</div>`);
      const tb = el.querySelector(".cr-table"), tg = el.querySelector(".cr-target"), sheet = gSheet(SQ), f = Math.min(1, (tb.clientWidth || 900) / 900);
      tg.style.width = tg.style.height = SQ * f + "px";
      tb.querySelectorAll(".cr-piece").forEach((cv, k) => { const n = +cv.dataset.n, [rx, ry, rw, rh] = RECT[n]; cv.width = rw + PAD * 2; cv.height = rh + PAD * 2; cv.style.width = cv.width * f + "px";
        const g = cv.getContext("2d"); g.translate(PAD - rx, PAD - ry); g.save(); tear(g, n); g.clip(); g.drawImage(sheet, 0, 0); g.restore(); g.strokeStyle = "rgba(60,40,20,.55)"; g.lineWidth = 1.4; tear(g, n); g.stroke();
        cv.style.left = (4 + k * 22) + "%"; cv.style.top = (6 + (k % 2) * 40) + "%"; cv.style.transform = `rotate(${(k - 1) * 8}deg)`; cv.onpointerdown = e => grabPiece(e, cv, n, tb, tg, f); });
    }
    function grabPiece(e, cv, n, tb, tg, f) { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (_) {} const r = cv.getBoundingClientRect(); drag = { dx: e.clientX - r.left, dy: e.clientY - r.top }; cv.classList.remove("set"); cv.style.transform = "";
      cv.onpointermove = m => { if (!drag) return; const t = tb.getBoundingClientRect(); cv.style.left = (m.clientX - drag.dx - t.left) + "px"; cv.style.top = (m.clientY - drag.dy - t.top) + "px"; };
      cv.onpointerup = () => { cv.onpointermove = cv.onpointerup = null; drag = null; const t = tg.getBoundingClientRect(), c = cv.getBoundingClientRect(), tr = tb.getBoundingClientRect(), [rx, ry] = RECT[n], x = t.left + (rx - PAD) * f, y = t.top + (ry - PAD) * f;
        if (Math.hypot(c.left - x, c.top - y) < 36) { cv.style.left = (x - tr.left) + "px"; cv.style.top = (y - tr.top) + "px"; cv.classList.add("set"); if (H.sound) H.sound("paper-fold"); }
        const all = tb.querySelectorAll(".cr-piece"); if (all.length === 3 && tb.querySelectorAll(".cr-piece.set").length === 3) H.act("fit", [], ok => { if (ok) { H.say("Three scraps, one map. The red lines cross in one place. But where?", 5); setTimeout(away, 900); } }); };
    }
    /* The gravediggers' sheet: floor 2 round the crypt as they drew it, wobbling, turned the way they held it, no names,
       and three red lines through the tomb. Drawn from the same floor map everybody has (map/floors.js). A pixel at
       offset s from its middle shows the ground at offset R^turn s, R a quarter turn clockwise, so turned `turn` times
       clockwise it lies on the real map. */
    let sheetCache = null;
    function gSheet(px) {
      if (sheetCache && sheetCache.px === px) return sheetCache.c; const c = document.createElement("canvas"); c.width = c.height = px; const g = c.getContext("2d"), cut = C().cut(), F = (root.CATACOMBS_FLOORS || [])[0];
      g.fillStyle = "#d7c69c"; g.fillRect(0, 0, px, px); for (let n = 0; n < 900; n++) { g.fillStyle = `rgba(90,60,30,${.04 + (n % 5) * .01})`; g.fillRect((n * 97) % px, (n * 61 + n * n) % px, 2, 2); }
      if (F && cut) { const k = px / cut.size, rows = floorRows(F), q = cut.turn, rot = (u, v, t) => { for (let i = 0; i < t; i++) [u, v] = [-v, u]; return [u, v]; };
        g.fillStyle = "#6b4a2a";
        for (let y = 0; y < px; y += 2) for (let x = 0; x < px; x += 2) { const [u, v] = rot((x - px / 2) / k, (y - px / 2) / k, q); if (openAt(F, rows, cut.x + u + Math.sin(v * .35) * .45, cut.y + v + Math.sin(u * .31) * .45)) g.fillRect(x, y, 2, 2); }
        const [tu, tv] = rot(cut.tomb[0] - cut.x, cut.tomb[1] - cut.y, (4 - q) % 4), tx = px / 2 + tu * k, ty = px / 2 + tv * k; g.strokeStyle = "#9a1f16"; g.lineWidth = Math.max(2, px / 160);
        for (const a of [.3, 1.4, 2.4]) { g.beginPath(); g.moveTo(tx - Math.cos(a) * px * .3, ty - Math.sin(a) * px * .3); g.lineTo(tx + Math.cos(a) * px * .3, ty + Math.sin(a) * px * .3); g.stroke(); } }
      sheetCache = { px, c }; return c;
    }
    function award(won) {
      const p = me(), alive = won.alive.includes(p.id), on = won.all.includes(p.id), names = won.all.map(i => esc(W().players[i] && W().players[i].name || "Somebody")).join(", ");
      frame("award", `${lastLetter()}${on ? `<div class="cr-award${alive ? " shim" : ""}"><span class="cr-pic cr-medal" data-pic="crown" role="img" aria-label="The King of Thunes’s battered gold crown, set with stolen jewels."></span><h2>The King's Crown</h2><p>${names}</p><p class="cr-note">${alive ? "You got out with it." : "You were on it. Somebody else got it out."}</p></div>` : ""}`, "Close");
    }
    function paint() {
      if (!open) return; const t = item;
      if (open === "reading") {
        const active = document.activeElement, cell = active && active.dataset && active.dataset.cell, id = active && active.dataset && active.dataset.note;
        readers = readers.map(q => me().bag.find(b => b.id === q.id) || q);
        const body = q => q.what === "letter" ? letter() : q.what === "confession" ? confession(q) : q.what === "note" ? note(q) : scrap();
        frame("reading", `<div class="cr-readers">${readers.map(q => `<section class="cr-reader" aria-label="${esc(paperNames[q.what])}"><h2>${esc(paperNames[q.what])}</h2>${body(q)}</section>`).join("")}</div>`, readers.length > 1 ? "Put both away" : "Back to the backpack");
        if (cell != null) { const input = [...el.querySelectorAll(`input[data-cell="${cell}"]`)].find(i => i.dataset.note === id); if (input) input.focus(); }
      }
      else if (open === "prizes") prizes(); else if (open === "letter") frame("paper", letter(), closeAs || undefined); else if (open === "letter2") frame("paper", lastLetter()); else if (open === "confession") frame("paper", confession(t), closeAs || undefined);
      else if (open === "crown") frame("treasure", `<span class="cr-pic cr-treasure" data-pic="crown" role="img" aria-label="A dented gold crown with five fleurs-de-lis, patched metal and mismatched stolen jewels."></span><h2>The King's Crown</h2><p class="cr-note">Gold, heavy, set with stones of every colour. Nobody made this for a king.</p>`);
      else if (open === "scrap") frame("paper", scrap()); else if (open === "wall") wall(); else if (open === "niche") niche(); else if (open === "plaque") plaque();
      else if (open === "note") { const keep = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.cell; const cur = me().bag.find(q => q.id === t.id) || t; item = cur; frame("paper", note(cur)); if (keep != null) { const i = [...el.querySelectorAll(`input[data-cell="${keep}"]`)][0]; if (i) i.focus(); } }
      else if (open === "pieces") pieces(); else if (open === "award") award(t);
      else if (open === "sheaf") { const L = { letter: "The archivist's letter", confession: "The confession", note: `${first(0)}'s note`, scrap: "The scrap", gmap: "The gravediggers' map" };
        frame("sheaf", `<h2>Papers</h2><div class="cr-sheaf">${me().bag.filter(q => L[q.what]).map(q => `<button data-paper="${q.id}">${L[q.what]}</button>`).join("")}</div>`); }
    }
    /* The right stone goes in, and the vault above sheds what a hundred years left on it (Ric, 2026-12-04: "there needs to
       be visible sand falling down the screen like the blood does. But have it be sand and dust particles"): trickles of
       sand pouring from cracks along the top, grains bouncing off nothing on their way down, and fine dust that drifts
       and hangs, on a coarse grid like the blood's. About six seconds; over the close-up and the game alike. With
       reduced motion, only the hanging dust, still. */
    let dusting = null;
    function dust() {
      if (typeof document === "undefined") return; if (dusting) dusting.stop();
      const c = document.createElement("canvas"), g = c.getContext("2d"), K = 4, still = root.matchMedia && root.matchMedia("(prefers-reduced-motion: reduce)").matches;
      c.className = "cr-dust"; c.setAttribute("aria-hidden", "true"); document.body.append(c);
      const W = c.width = Math.ceil(innerWidth / K), H = c.height = Math.ceil(innerHeight / K), r = Math.random, SAND = ["#b59a6a", "#9c8256", "#c9b184", "#857049", "#d8c49a"];
      // where the sand comes through: a few cracks along the top, each pouring for a while and thinning out
      const cracks = Array.from({ length: 5 + Math.floor(r() * 4) }, () => ({ x: Math.floor(r() * W), rate: 30 + r() * 60, from: r() * .8, until: 3 + r() * 2.2, wob: r() * 6 }));
      const grains = [], motes = Array.from({ length: Math.floor(W * H / 260) }, () => ({ x: r() * W, y: r() * H * .5 - H * .15, vx: (r() - .5) * 3, vy: 2 + r() * 5, a: .12 + r() * .25, age: -r() * 1.5 }));
      // a first shake: a shower of loose grains all across the top
      for (let i = 0; i < W * 1.2; i++) grains.push({ x: r() * W, y: -r() * H * .8, vx: (r() - .5) * 3, vy: r() * 8, c: SAND[Math.floor(r() * 5)] });
      let t = 0, last = performance.now(), id = 0;
      function step(now) {
        const dt = Math.min(.05, (now - last) / 1000); last = now; t += still ? 0 : dt; g.clearRect(0, 0, W, H);
        const fade = Math.max(0, Math.min(1, (6.2 - t) / 1.8));
        // the dust hanging in the air, catching what light there is
        g.fillStyle = `rgba(150,130,100,${(.10 * fade * Math.min(1, t * 2 + (still ? 1 : 0))).toFixed(3)})`; g.fillRect(0, 0, W, H);
        for (const m of motes) { m.age += dt; if (m.age < 0) continue; m.x += (m.vx + Math.sin(t * .8 + m.y * .05) * 2) * dt; m.y += m.vy * dt;
          g.fillStyle = `rgba(214,198,160,${(m.a * fade).toFixed(3)})`; g.fillRect(Math.round(m.x), Math.round(m.y), 1, 1); }
        if (!still) {
          for (const k of cracks) if (t > k.from && t < k.until) { const n = k.rate * dt * (1 - (t - k.from) / (k.until - k.from)); for (let i = 0; i < n; i++) grains.push({ x: k.x + Math.sin(t * 9 + k.wob) * .6 + (r() - .5) * 1.4, y: 0, vx: (r() - .5) * 1.5, vy: 10 + r() * 10, c: SAND[Math.floor(r() * 5)] }); }
          for (let i = grains.length - 1; i >= 0; i--) { const q = grains[i]; q.vy = Math.min(H * .5, q.vy + 70 * dt); q.x += q.vx * dt; q.y += q.vy * dt; if (q.y > H + 2) { grains.splice(i, 1); continue; }
            g.fillStyle = q.c; g.globalAlpha = fade; g.fillRect(Math.round(q.x), Math.round(q.y), 1, q.vy > H * .35 ? 2 : 1); }
          g.globalAlpha = 1;
        }
        if ((still && t === 0 && now - start > 2500) || (!still && t > 6.2)) return stop();
        id = requestAnimationFrame(step);
      }
      const start = performance.now(); function stop() { cancelAnimationFrame(id); c.remove(); if (dusting && dusting.c === c) dusting = null; }
      dusting = { c, stop }; id = requestAnimationFrame(step);
    }
    return { show, read, limit, away, paint, dust, get ids() { return readers.map(t => t.id); }, get count() { return readers.length; }, get showing() { return open; }, sheet: gSheet, shape };
  }
  /* The floor maps are rows of runs (tools/build-floors.mjs): is a spot open ground? */
  const ROWS = new WeakMap();
  function floorRows(F) { let r = ROWS.get(F); if (!r) { r = F.rows.split(";").map(s => s ? s.split(",").map(Number) : []); ROWS.set(F, r); } return r; }
  function openAt(F, rows, x, y) { const i = Math.floor((x - F.box[0]) / F.res), j = Math.floor((y - F.box[1]) / F.res); if (j < 0 || j >= rows.length || i < 0 || i >= F.w) return false; let at = 0, o = false; for (const n of rows[j]) { if (i < at + n) return o; at += n; o = !o; } return false; }
  root.CatacombsCrownScreens = Screens; root.CatacombsFloorAt = { floorRows, openAt };
})(self);
