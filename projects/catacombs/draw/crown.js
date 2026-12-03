/* The King's Crown's screens (docs/KINGS-CROWN.md, built 2026-12-03): the prize menu, the papers (the archivist's two
   letters, the confession that gains a line at each place, the scrap), the skull wall close up and the key cut in its
   niche, the Rue d'Enfer plaque close up, Jacques's note in pigpen with a box under each shape, the three torn pieces on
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

/* The ossuary's skulls, close up (Ric, 2026-12-03: "The skulls need to be modeled better. Like the skulls on the
     skeletons"). Painted once, eight of them, each a skull seen from the front with no jaw, as they are set in the
     Innocents' wall: the cranium and cheeks shaded as round things under a light from above and to the left, in the
     skeletons' three bone colours (person2d.js BONES) running up to a highlight; brow ridges over deep sockets that
     are darkest under the brow; the nose's opening; the cheekbones throwing a shadow; the upper teeth. Each differs in
     its tilt, width, staining, a crack or a missing tooth, so the wall does not repeat. Supersampled 3 by 3 a pixel. */
  let SKULLS = null;
  function skullPics() {
    if (SKULLS) return SKULLS; const W = 54, H = 62, SS = 3, out = [];
    const ramp = [[52, 40, 26], [118, 98, 68], [172, 148, 104], [212, 194, 148], [238, 226, 194]];
    const tone = s => { s = Math.max(0, Math.min(.999, s)) * (ramp.length - 1); const i = Math.floor(s), f = s - i, a = ramp[i], b = ramp[i + 1]; return [a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, a[2] + (b[2] - a[2]) * f]; };
    const hash = (a, b, c) => { let n = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; n = Math.imul(n ^ (n >>> 13), 1274126177); return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
    const L = (() => { const v = [-.45, -.62, .64], m = Math.hypot(...v); return v.map(q => q / m); })();
    for (let k = 0; k < 8; k++) {
      const R = (n) => hash(k + 1, n, 77), tilt = (R(1) - .5) * .16, sx = .93 + R(2) * .12, stain = R(3), crack = R(4) < .45, gone = R(5) < .5 ? Math.floor(R(6) * 6) : -1, warm = .9 + R(7) * .14;
      const ct = Math.cos(tilt), st = Math.sin(tilt);
      /* the skull's parts at a point, u across and v down, both about -1 to 1 */
      const ell = (u, v, cx, cy, rx, ry) => 1 - ((u - cx) / rx) ** 2 - ((v - cy) / ry) ** 2;
      const height = (u, v) => { let h = -1; const a = ell(u, v, 0, -.22, .86, .74); if (a > 0) h = Math.max(h, Math.sqrt(a)); const b = ell(u, v, 0, .2, .74, .5); if (b > 0 && v > -.15) h = Math.max(h, .82 * Math.sqrt(b));
        if (v > .3 && v < .88 && Math.abs(u) < .4 - .12 * Math.max(0, (v - .55) / .33)) h = Math.max(h, .55 - .2 * (u / .4) ** 2); return h; };
      const socket = (u, v) => { const x = (Math.abs(u) - .335) / .245, y = (v - .15) / .215; return x ** 4 + y ** 4; };
      const nose = (u, v) => v > .31 && v < .57 && Math.abs(u) < .025 + .13 * Math.sqrt((v - .31) / .26) && !(v > .5 && Math.abs(u) < .018);
      const c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d"), img = g.createImageData(W, H), px = img.data;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        let r = 0, gg = 0, b = 0, a = 0, sh = 0;
        for (let sy = 0; sy < SS; sy++) for (let sxx = 0; sxx < SS; sxx++) {
          const X = (x + (sxx + .5) / SS - W / 2) / (W / 2) / sx, Y = (y + (sy + .5) / SS - H * .47) / (H * .49);
          const u = X * ct + Y * st, v = -X * st + Y * ct, h = height(u, v);
          if (h < 0) { if (height(u - .07, v - .07) >= 0) sh++; continue; }
          const e = .02, nx = -(height(u + e, v) - height(u - e, v)) / (2 * e) * .55, ny = -(height(u, v + e) - height(u, v - e)) / (2 * e) * .55, m = Math.hypot(nx, ny, 1);
          let s = .22 + .78 * Math.max(0, (nx * L[0] + ny * L[1] + L[2]) / m); s = .18 + s * .78;
          const so = socket(u, v);
          if (so < 1) { const deep = 1 - so, under = Math.max(0, (.15 - v) / .2); s = .02 + .2 * (1 - deep) * (1 - under) + .08 * Math.max(0, (v - .2) / .15) * (1 - deep); }
          else if (so < 1.9 && v < .2) s += .12 * (1.9 - so);                                      // the brow over each socket catches the light
          else if (so < 1.7 && v > .2) s -= .1 * (1.7 - so);                                       // and the socket's lower rim falls away
          if (nose(u, v)) s = .04 + .1 * ((v - .31) / .26);
          if (Math.abs(u) > .4 && Math.abs(u) < .72 && v > .33 && v < .5) s *= .72;                 // under the cheekbones
          if (v > .6 && v < .87 && Math.abs(u) < .34) { const t = (u + .34) / .0971, f = t - Math.floor(t), ti = Math.floor(t);
            if (ti === gone) s = .05; else if (f < .14 || v > .835) s = Math.min(s, .14); else s = s * .9 + .1 * (1 - (v - .6) / .27); }
          if (v > .55 && v < .62 && Math.abs(u) < .36) s *= .78;                                     // the gum line over the teeth
          if (crack) { const cu = .12 + .1 * Math.sin(v * 7 + k), d = Math.abs(u - cu); if (v < -.25 && v > -.95 && d < .018) s *= .4; }
          const sutur = Math.abs(v + .58 + .05 * Math.sin(u * 22 + k)); if (sutur < .012 && Math.abs(u) < .6) s *= .7;   // the coronal suture
          const n = (hash(x, y, k) - .5) * .07; let [R0, G0, B0] = tone(s + n);
          const dirt = stain * Math.max(0, .5 + .5 * Math.sin(u * 3 + v * 4 + k)) * .35; R0 = R0 * warm * (1 - dirt * .35); G0 = G0 * (1 - dirt * .45); B0 = B0 * (1 - dirt * .6) / warm;
          r += R0; gg += G0; b += B0; a++;
        }
        const n = SS * SS, i = (y * W + x) * 4;
        if (a) { const shw = sh / n * .55; px[i] = r / a; px[i + 1] = gg / a; px[i + 2] = b / a; px[i + 3] = Math.round(255 * (a / n + (1 - a / n) * shw)); if (a < n) { const f = a / n; px[i] *= f; px[i + 1] *= f; px[i + 2] *= f; } }
        else if (sh) { px[i] = px[i + 1] = px[i + 2] = 6; px[i + 3] = Math.round(255 * sh / n * .55); }
      }
      g.putImageData(img, 0, 0); out.push(c.toDataURL());
    }
    return SKULLS = out;
  }

  function Screens(el, H) {
    // H: { world(), act(name, args, done), say(text, s), sound(name), closed() }
    let open = null, item = null, onGo = null, drag = null, closeAs = null;
    const W = () => H.world(), C = () => W().crown, S = () => C().state, me = () => W().me;
    el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b || !open) return; const d = b.dataset;
      if (d.x === "close") return away();
      if (d.prize) return H.act("prize", [d.prize, d.how], () => paint());
      if (d.x === "go") { const f = onGo; open = null; el.hidden = true; el.innerHTML = ""; if (f) f(); return; }   // not `away`: going in is not backing out
      if (d.paper) { const t = me().bag.find(q => q.id === d.paper); if (t && t.what === "gmap") { away(); if (H.map) H.map(); return; } if (t) show(t.what === "note" ? "note" : t.what, t); return; }
      if (d.skull) { const [r, c] = d.skull.split(",").map(Number); return H.act("skull", [r, c], res => skullSaid(res, b)); }
      if (d.press != null) return H.act("press", [+d.press], res => pressSaid(res));
      if (d.x === "key") return show("niche");
      if (d.x === "turn") return;
      if (d.x === "apart") return H.act("unfit", [item && item.id], () => away());
    });
    el.addEventListener("input", e => { const i = e.target; if (!i.dataset || i.dataset.cell == null || open !== "note") return; const v = i.value.slice(-1).toUpperCase(); i.value = v;
      H.act("cipher", [item.id, +i.dataset.cell, v], () => paint()); for (const o of el.querySelectorAll(`input[data-cell="${i.dataset.cell}"]`)) if (o !== i) o.value = v; });
    el.addEventListener("keydown", e => { if (e.key === "Escape") { e.preventDefault(); e.stopPropagation(); away(); } }, true);

    function frame(cls, inner, close = "Put it away") { el.hidden = false; el.className = "cr " + cls; el.innerHTML = `<div class="cr-in">${inner}</div><button class="cr-close" data-x="close">${close}</button>`; }
    function away() { if (!open) return; open = null; item = null; closeAs = null; el.hidden = true; el.innerHTML = ""; drag = null; if (H.closed) H.closed(); }
    function show(what, it, go, label) { open = what; item = it || null; onGo = go || onGo; closeAs = label || null; paint(); if (H.sound) H.sound(what === "prizes" ? "page-turn" : "paper-fold"); }

    /* Screen 2: the prizes, who leads and who aids each, and Go in. */
    function prizes() {
      const st = S(), p = me(), name = id => { const q = W().players[id]; return esc(q && q.name || (id === p.id ? "You" : "Somebody")); }, mine = C().on(p);
      const cards = C().PRIZES.map(z => { const q = st.prizes[z.id], lead = q.lead != null ? name(q.lead) : "— nobody yet", here = q.lead === p.id || q.aid.includes(p.id);
        const btn = here ? `<button data-prize="${z.id}" data-how="off">Step off</button>` : !z.built ? `<span class="cr-soon">Not ready yet</span>` : q.lead == null ? `<button data-prize="${z.id}" data-how="lead">Lead</button>` : `<button data-prize="${z.id}" data-how="aid">Aid</button>`;
        const pips = { Easy: 1, Medium: 2, Hard: 3 }[z.level] || 2, lv = `<span class="cr-lv">${[1, 2, 3].map(k => `<i class="${k <= pips ? "on" : ""}"></i>`).join("")} ${z.level}</span>`;
        const who = !z.built ? "" : `<p class="cr-who">${q.lead != null ? `Led by <b>${lead}</b>` : "Nobody leads it yet"}${q.aid.length ? `<br>Aiding: <b>${q.aid.map(name).join(", ")}</b>` : ""}</p>`;
        return `<article class="cr-card${here ? " on" : ""}${z.built ? "" : " shut"}">${here ? `<span class="cr-seal">${q.lead === p.id ? "You lead it" : "You aid it"}</span>` : ""}<div class="cr-top"><h3>${z.name}</h3>${lv}</div><p class="cr-line">${z.line}</p><div class="cr-foot">${who}${btn}</div></article>`; }).join("");
      frame("prizes", `<h2>Choose a prize</h2><p class="cr-note">Five lead, one prize each. Anybody else aids.</p><div class="cr-cards">${cards}</div><div class="cr-go"><button class="cr-btn" data-x="close">Back</button><button class="cr-btn first" data-x="go">${mine ? "Go in" : "Go in with no prize"}</button>${st.won ? `<p class="cr-note">The crown is out. ${esc(W().players[st.won.by] && W().players[st.won.by].name || "Somebody")} brought it up.</p>` : ""}</div>`, "Back");
      el.querySelector(".cr-close").dataset.x = "close";
    }
    /* The papers, on paper. */
    const A = () => S().a, man = () => A().name;
    function letter() { return `<div class="cr-paper"><p class="cr-from">Archives nationales, Paris</p><p>To whoever reads this,</p>
      <p>In the spring of 1786 the city emptied the cemetery of the Innocents into the old quarries under the road to Orléans. Six hundred years of the dead, moved by cart at night. Among them, three gravediggers found a lead coffin with no name on it, only two words scratched in the lid: <i>le Roi</i>. The King. In it was a crown.</p>
      <p>They did not hand it over. They took the coffin deeper, where nobody would ever dig, and each of them kept one share of the way back to it, so that none of the three could take it alone. None of them ever came back for it.</p>
      <p>Five years later one of them, dying, told a priest. The priest wrote it down. I found his page last winter, in a box of parish papers nobody had opened since the Revolution. I have copied it for you. It is enclosed.</p>
      <p>I am too old for ladders. You are not.</p><p>Bring me the crown and you will be paid more than you will need.</p><p>Begin where it begins.</p><p class="cr-sig">É. Garnier</p></div>`; }
    function lastLetter() { return `<div class="cr-paper"><p class="cr-from">Archives nationales, Paris</p><p>You found him.</p>
      <p>I owe you the truth now. I always believed the gravediggers were wrong, and that <i>le Roi</i> was only a joke cut into a pauper's coffin. Look at the stones in that crown. No goldsmith to any king set them. They are rings, earrings, a bishop's ring, a dozen other people's treasures, all prised out and set in gold together.</p>
      <p>He was the King of Thunes: the king of the beggars and thieves of Paris, crowned by his own people in the Court of Miracles, and buried with everything they ever stole for him. No church would take him, so they put him with the poor at the Innocents, and three gravediggers, long after, did what his subjects would have done. They stole it.</p>
      <p>Your payment is waiting. So is my thanks.</p><p class="cr-sig">É. Garnier</p></div>`; }
    function confession(t) { const a = A(), lines = (t && t.lines) || [];
      return `<div class="cr-paper cr-conf"><p class="cr-clear">The ossuary. The wall of the Innocents, 1786. Beneath the lamp.</p><div class="cr-faded"></div>
        <p class="cr-names">${mark("cross")} Jacques Morel · ${mark("key")} ${esc(man())} Lenoir · ${mark("spade")} Louis Fayet</p><p><i>Three of us, three pieces.</i></p>
        <p><i>Count as we counted the dead: ${a.countSaid}, ${a.rowSaid} row down, from the left.</i></p>
        ${lines.length ? `<div class="cr-log">${lines.map(k => `<p>${esc(C().LINES[k])}</p>`).join("")}</div>` : ""}<div class="cr-faded"></div></div>`; }
    const scrap = () => `<div class="cr-paper cr-scrap"><p><i>Louis wrote in the dark. Give him light, and give it low.</i></p></div>`;
    /* Puzzle 1, close: five rows of twenty-four skulls under the plaque. */
    function wall() {
      let h = ""; for (let r = 0; r < 5; r++) { h += `<div class="cr-row">`; for (let c = 0; c < 24; c++) h += `<button class="cr-skull k${(r * 7 + c * 3 + (c >> 2)) % 8}" data-skull="${r},${c}" aria-label="Row ${r + 1}, skull ${c + 1}"></button>`; h += `</div>`; }
      if (!document.getElementById("cr-skulls")) { const st = document.createElement("style"); st.id = "cr-skulls"; st.textContent = skullPics().map((u, i) => `.cr-skull.k${i}{background-image:url(${u})}`).join(""); document.head.append(st); }
      frame("wall", `<div class="cr-stone"><p class="cr-carved">BONES FROM THE CEMETERY OF THE INNOCENTS<br>LAID HERE IN 1786</p><div class="cr-bones">${h}</div></div><p class="cr-note" role="status"></p>`, "Step back");
    }
    function skullSaid(r, b) { const n = el.querySelector(".cr-note"); if (!n) return;
      if (r === "right") { b.classList.add("in"); if (H.sound) H.sound("rattle"); n.textContent = "The skull sinks in with a dry click. A stone slides out below the rows."; setTimeout(() => open === "wall" && show("niche"), 1600); }
      else if (r === "wrong") { el.querySelector(".cr-bones").classList.remove("shake"); void el.offsetWidth; el.querySelector(".cr-bones").classList.add("shake"); n.textContent = "The bones settle."; }
      else if (r === "stuck") n.textContent = "It won't move."; else if (r === "open") show("niche"); }
    /* The niche: the tin (emptied into the pack) and the key scratched on its stone, as often as you like. */
    function niche() {
      const k = A().key, cell = (i, j) => `<span class="cr-k"><b>${k[i]}</b>${shape(i, 26, "#140e09", true)}</span>`; let g = "";
      for (const [from, n] of [[0, 9], [9, 9], [18, 4], [22, 4]]) { g += `<div class="cr-grid g${n}">`; for (let i = from; i < from + n; i++) g += cell(i); g += `</div>`; }
      frame("niche", `<div class="cr-stone niche"><p class="cr-note">Scratched into the stone of the niche, a grid of lines and dots. The tin is empty now: its piece of map and the note are in your pack.</p><div class="cr-key">${g}</div></div>`, "Step back");
      if (H.copyBy) H.copyBy();
    }
    /* Puzzle 3, close: the plaque on floor 2, each letter pressed. */
    function plaque() {
      const s = C().STREET; frame("plaque", `<div class="cr-stone plaque"><div class="cr-letters">${[...s].map((c, i) => /[A-Z]/.test(c) ? `<button data-press="${i}">${c}</button>` : `<span>${c === " " ? "&nbsp;" : c}</span>`).join("")}</div></div><p class="cr-note" role="status"></p>`, "Step back"); }
    function pressSaid(r) { const n = el.querySelector(".cr-note"); if (!n) return;
      if (r === "right") { n.textContent = "The letter gives under your hand. Stone grinds. Beside the plaque, a slab of the wall swings back."; setTimeout(() => open === "plaque" && away(), 2400); }
      else if (r === "wrong") n.textContent = "Something catches."; else if (r === "stuck") n.textContent = "It won't move."; else if (r === "open") n.textContent = "The slab beside it stands open."; }
    /* Puzzle 2: the note's shapes, a box under each; the same shape is the same letter, so one fills the others. */
    function note(t) {
      const a = A(), N = C().NOTE, typed = t.typed || {};
      const words = N.split(" ").map(w => `<span class="cr-word">${[...w].map(ch => { const i = a.key.indexOf(ch); if (i < 0) return `<span class="cr-p">${esc(ch)}</span>`; const v = typed[i] || "", right = v && a.key[i] === v;
        return `<label class="cr-c">${shape(i, 26)}<input data-cell="${i}" maxlength="1" value="${v}" class="${right ? "ink" : ""}" aria-label="The letter for this shape" autocomplete="off" spellcheck="false"></label>`; }).join("")}</span>`).join(" ");
      frame("note", `<div class="cr-paper cr-cipher"><p class="cr-note">Jacques's note. A paper covered in small shapes, some with dots.</p><div class="cr-text">${words}</div>${t.done ? `<p class="cr-said">${esc(N)}</p>` : ""}</div>`);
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
      frame("award", `${lastLetter()}${on ? `<div class="cr-award${alive ? " shim" : ""}"><div class="cr-medal"></div><h2>The King's Crown</h2><p>${names}</p><p class="cr-note">${alive ? "You got out with it." : "You were on it. Somebody else got it out."}</p></div>` : ""}`, "Close");
    }
    function paint() {
      if (!open) return; const t = item;
      if (open === "prizes") prizes(); else if (open === "letter") frame("paper", letter(), closeAs || undefined); else if (open === "letter2") frame("paper", lastLetter()); else if (open === "confession") frame("paper", confession(t), closeAs || undefined);
      else if (open === "scrap") frame("paper", scrap()); else if (open === "wall") wall(); else if (open === "niche") niche(); else if (open === "plaque") plaque();
      else if (open === "note") { const keep = document.activeElement && document.activeElement.dataset && document.activeElement.dataset.cell; const cur = me().bag.find(q => q.id === t.id) || t; item = cur; note(cur); if (keep != null) { const i = [...el.querySelectorAll(`input[data-cell="${keep}"]`)][0]; if (i) i.focus(); } }
      else if (open === "pieces") pieces(); else if (open === "award") award(t);
      else if (open === "sheaf") { const L = { letter: "The archivist's letter", confession: "The confession", note: "Jacques's note", scrap: "The scrap", gmap: "The gravediggers' map" };
        frame("sheaf", `<h2>Papers</h2><div class="cr-sheaf">${me().bag.filter(q => L[q.what]).map(q => `<button data-paper="${q.id}">${L[q.what]}</button>`).join("")}</div>`); }
    }
    return { show, away, paint, get showing() { return open; }, sheet: gSheet, shape };
  }
  /* The floor maps are rows of runs (tools/build-floors.mjs): is a spot open ground? */
  const ROWS = new WeakMap();
  function floorRows(F) { let r = ROWS.get(F); if (!r) { r = F.rows.split(";").map(s => s ? s.split(",").map(Number) : []); ROWS.set(F, r); } return r; }
  function openAt(F, rows, x, y) { const i = Math.floor((x - F.box[0]) / F.res), j = Math.floor((y - F.box[1]) / F.res); if (j < 0 || j >= rows.length || i < 0 || i >= F.w) return false; let at = 0, o = false; for (const n of rows[j]) { if (i < at + n) return o; at += n; o = !o; } return false; }
  root.CatacombsCrownScreens = Screens; root.CatacombsFloorAt = { floorRows, openAt };
})(self);
