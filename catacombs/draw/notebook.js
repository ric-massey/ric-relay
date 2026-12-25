/* The notebook, opened flat (Ric, 2026-12-09: "what if for the notebook it was tabs on the side like index labels. and
   the notebook has a fold in the middle and when you click one of the tabs it flips to the page that your note is on. if
   the note is one you have received then it should be taped in the page. if its larger than a page then its ripped and
   put on both pages", then "the confessions cypher grid doesnt need ripped tho just the letter at the begining which
   could be ripped in between paragraphs", "comparing needs to be available", and "put it in the game"). Drawn from the
   mockup docs/mockups/catacombs/notebook.html, which he approved.

   Two pages of your own notes first, then every paper you carry taped in, one to a page, in a fixed order; the
   letter from Garnier is torn between two paragraphs and taped across a spread. Index tabs down the fore-edge, one for
   each paper (a paper not read yet sticks out further); a tab turns the leaf to its page. Tie the ribbon on a page to
   hold it, then pick another tab: that paper comes to the facing page, so two can be compared. On a narrow screen it is
   one page at a time, and the two held are stacked.

   The page's own: what is written is the notes' (papers.js keeps it in this browser), what is read is the page's memory
   (`unread`), and the papers themselves are the rules' (crown.js draws each as it is read anywhere else). Everything
   that changes the world (the cipher) goes through the hooks to `act`. Nothing here is saved or acted. */
(function (root) {
  "use strict";
  /* Each paper's tab, in the order the papers are taped in. A kind of paper may have several (the pieces, the torn-out
     pages): they share a tab. Colours are faded index-card colours, so a tab is found by its colour as well. */
  const GROUPS = [
    { k: "notes", c: "#e6dcc4", short: "Notes" },
    { k: "letter", w: ["letter"], c: "#d2b27a", short: "Letter" },
    { k: "confession", w: ["confession"], c: "#bcc4a2", short: "Confession" },
    // the mechanic's (draw/directions.js): the city's work order, then the directions for each kind of machine
    { k: "order", w: ["order"], c: "#d9d2c2", short: "Order" },
    { k: "dirgen", w: ["dirgen"], c: "#cdb98a", short: "Generators" },
    { k: "dirpump", w: ["dirpump"], c: "#a9b89c", short: "Pumps" },
    { k: "dirgate", w: ["dirgate"], c: "#a8b6c2", short: "Gates" },
    { k: "note", w: ["note"], c: "#cfa595", short: "Note" },
    { k: "scrap", w: ["scrap"], c: "#b2bccb", short: "Poem" },
    { k: "map", w: ["gmap", "piece"], c: "#d6c193", short: "Map" },
    { k: "slip", w: ["slip"], c: "#c4bfb2", short: "A note" },
    { k: "rednote", w: ["rednote"], c: "#c99a8e", short: "Red X" },
    { k: "page", w: ["page"], c: "#d8cfbd", short: "Pages" }
  ];
  const N = 5; // the strips a turning leaf is made of

  function Notebook(host, o) {
    const doc = root.document,
      Aged = root.CatacombsAged;
    const mk = (tag, cls) => {
      const e = doc.createElement(tag);
      if (cls) e.className = cls;
      return e;
    };
    host.innerHTML = `<div class="nb-book"><i class="nb-edge l" aria-hidden="true"></i><i class="nb-edge r" aria-hidden="true"></i><div class="nb-spread"><div class="nb-slot L"></div><div class="nb-slot R"></div></div><nav class="nb-tabs" aria-label="The notebook's tabs"></nav></div>`;
    const $ = s => host.querySelector(s),
      book = $(".nb-book"),
      spread = $(".nb-spread"),
      nav = $(".nb-tabs"),
      slots = { L: $(".nb-slot.L"), R: $(".nb-slot.R") };
    let P = [],
      S = { L: 0, R: 1, hold: null, front: "L", busy: false },
      sig = "",
      shownAt = 0;

    /* ---- which pages there are ---- */
    function build() {
      const L = o.items(),
        out = [
          { g: 0, mine: 0 },
          { g: 0, mine: 1 }
        ];
      for (let g = 1; g < GROUPS.length; g++) {
        const G = GROUPS[g],
          its = L.filter(t => G.w.includes(t.what));
        if (!its.length) continue;
        if (G.k === "letter" || G.k === "order")
          out.push({ g, t: its[0], half: 0 }, { g, t: its[0], half: 1 }); // each prize has one of them, always pages 3 and 4: a spread
        else if (G.k === "map") out.push({ g, ts: its });
        else for (const t of its) out.push({ g, t });
      }
      return out;
    }
    const itemsOf = D => D.ts || (D.t ? [D.t] : []);
    // what changes a page: which papers, the lines earned, the note solved, the map put together
    const stamp = () =>
      o
        .items()
        .map(
          t =>
            `${t.id}:${t.what}:${(t.lines || []).length}:${t.done ? 1 : 0}:${t.lined ? 1 : 0}:${Object.keys(t.typed || {}).length}`
        )
        .join(",") + (o.fixed ? o.fixed() : "");
    function label(g) {
      const G = GROUPS[g];
      if (G.k === "notes") return "Notes";
      const its = o.items().filter(t => G.w.includes(t.what));
      if (G.k === "map")
        return its.some(t => t.what === "gmap")
          ? "The gravediggers' map"
          : its.length > 1
            ? "Map pieces"
            : "A map piece";
      if (G.k === "page") return its.length > 1 ? "Torn-out pages" : "A torn-out page";
      return its[0] ? o.name(its[0]) : "";
    }

    /* ---- a page ---- */
    const TAPES = {
      letter0: ["tl", "tr"],
      letter1: ["bl", "br"],
      confession: ["tl", "br"],
      dirgen: ["tl", "tr"],
      dirpump: ["tl", "br"],
      dirgate: ["tr", "bl"],
      note: ["tl", "r"],
      scrap: ["top"],
      slip: ["top"],
      rednote: ["top"],
      page: ["tl", "br"]
    };
    const tapes = list => list.map(c => `<span class="nb-tape ${c}" aria-hidden="true"></span>`).join("");
    function page(i) {
      const D = P[i],
        el = mk("div", "nb-page");
      el.dataset.i = i;
      if (!D) {
        el.classList.add("blank");
        return el;
      }
      const G = GROUPS[D.g];
      if (D.mine != null) {
        el.classList.add("mine");
        el.innerHTML = `<i class="nb-margin" aria-hidden="true"></i>${D.mine === 0 ? "<h3>My notes</h3>" : ""}`;
        const ta = mk("textarea");
        ta.setAttribute("aria-label", `Your notes, page ${D.mine + 1}`);
        ta.setAttribute("spellcheck", "false");
        ta.setAttribute("maxlength", "20000");
        ta.value = o.text(D.mine);
        ta.dataset.mine = D.mine;
        ta.oninput = () => o.write(D.mine, ta.value);
        el.append(ta);
      } else if (G.k === "map") {
        const gm = D.ts.find(t => t.what === "gmap");
        el.innerHTML = `<i class="nb-margin" aria-hidden="true"></i><div class="nb-pieces${gm ? " whole" : ""}" role="img" aria-label="${gm ? "The gravediggers' map, put together from its three pieces" : "Torn pieces of an old hand-drawn map"}"></div><button class="nb-do" data-nb="${gm ? "map" : "fit"}">${gm ? "Lay it over your map" : "Fit them together"}</button>`;
        const box = el.querySelector(".nb-pieces");
        if (gm) {
          const c = o.gmap();
          if (c && box.append) {
            const h = mk("div", "nb-piece whole");
            h.append(c);
            h.insertAdjacentHTML && h.insertAdjacentHTML("beforeend", tapes(["tl", "br"]));
            box.append(h);
          }
        } else
          for (const t of D.ts.filter(t => t.what === "piece").sort((a, b) => a.n - b.n)) {
            const c = o.piece(t.n);
            if (!c || !box.append) continue;
            const h = mk("div", "nb-piece p" + t.n);
            h.append(c);
            h.insertAdjacentHTML && h.insertAdjacentHTML("beforeend", tapes([["tl", "tr", "bot"][t.n - 1] || "top"]));
            box.append(h);
          }
      } else if (G.k === "page") {
        el.innerHTML = `<i class="nb-margin" aria-hidden="true"></i><div class="nb-sheet" data-paper="book" data-id="${D.t.id}" style="--r:${D.t.id.length % 2 ? -1.4 : 1.1}deg">${tapes(TAPES.page)}</div>`;
        const c = o.pageArt(D.t),
          s = el.querySelector(".nb-sheet");
        if (c && s.append) {
          c.setAttribute && c.setAttribute("aria-label", "The drawing on the torn-out page");
          s.prepend ? s.prepend(c) : s.append(c);
        }
      } else {
        el.innerHTML = `<i class="nb-margin" aria-hidden="true"></i>${o.body(D.t) || ""}${D.t.what === "slip" || D.half === 0 ? "" : `<button class="nb-do out" data-nb="out">Take it out</button>`}`;
        const paper = el.querySelector(".cr-paper");
        if (paper && paper.classList) {
          paper.classList.add("nb-taped");
          if (D.half != null && paper.children) {
            // the letter, torn between two paragraphs, or the work order under its list: this half's own only
            const order = G.k === "order",
              ps = [...paper.children].filter(n => order || n.tagName === "P"),
              cut = order ? ps.findIndex(n => n.tagName === "TABLE") + 1 : Math.floor(ps.length / 2);
            ps.forEach((p, k) => {
              if (k < cut !== !D.half) p.remove();
            });
            paper.dataset.paper = G.k + (D.half ? "Foot" : "Top");
            paper.dataset.id = D.t.id + ":" + D.half;
          }
          if (paper.insertAdjacentHTML)
            paper.insertAdjacentHTML(
              "beforeend",
              tapes(TAPES[D.half != null ? "letter" + D.half : D.t.what] || ["top"])
            );
          // pushed off the middle a little, each its own way, as a hand tapes things in
          const h = Aged ? Aged.hash(o.seed() + ":tape:" + i) : 0;
          paper.style.setProperty("--dx", (h % 9) - 4 + "%");
          paper.style.setProperty("--dy", ((h >> 4) % 13) - 6 + "%");
        }
      }
      el.insertAdjacentHTML &&
        el.insertAdjacentHTML("beforeend", `<span class="nb-no" aria-hidden="true">${i + 1}</span>`);
      return el;
    }
    // the drawn paper, and each piece of tape its own length and angle, a few lifting
    function dress(el) {
      if (!el || !el.offsetWidth || !Aged) return;
      const dirt = o.dirt(),
        seed = o.seed(),
        paper = el.querySelector(".cr-paper");
      // no scrolling to the foot of a paper (Ric, 2026-12-24): smaller till it is all on the page, words never under 11 px
      if (paper && root.CatacombsShrink && !paper.querySelector("input")) root.CatacombsShrink(el, paper);
      Aged.dress(el, "book", Aged.hash(seed + ":nb:" + el.dataset.i), dirt);
      for (const t of el.querySelectorAll("[data-paper]"))
        Aged.dress(
          t,
          t.dataset.paper,
          Aged.hash(seed + ":" + t.dataset.paper + ":" + (t.dataset.id || "")),
          t.dataset.fresh ? 0 : dirt
        );
      el.querySelectorAll(".nb-tape").forEach((tp, k) => {
        let a = Aged.hash("tape:" + el.dataset.i + ":" + k);
        const r = () => {
          a = (a * 1103515245 + 12345) & 0x7fffffff;
          return a / 0x7fffffff;
        };
        tp.style.setProperty("--tw", (0.7 + r() * 0.65).toFixed(2));
        tp.style.setProperty("--th", (0.85 + r() * 0.3).toFixed(2));
        tp.style.setProperty("--tr", ((r() - 0.5) * 18).toFixed(1) + "deg");
        tp.style.setProperty("--tx", ((r() - 0.5) * 14).toFixed(0) + "%");
        tp.style.setProperty("--ty", ((r() - 0.5) * 30).toFixed(0) + "%");
        tp.classList.toggle("lift", r() < 0.25);
      });
    }

    /* ---- what shows ---- */
    function put(side, i, from) {
      const s = slots[side],
        el = page(i);
      if (from) {
        el.classList.add("in");
        el.style.setProperty("--from", from);
      }
      s.replaceChildren ? s.replaceChildren(el, ribbon(side), corner(side, -1), corner(side, 1)) : s.append(el);
      S[side] = i;
      dress(el);
    }
    function ribbon(side) {
      const b = mk("button", "nb-ribbon");
      b.dataset.nb = "hold";
      b.dataset.side = side;
      b.setAttribute("aria-pressed", S.hold === side);
      b.setAttribute(
        "aria-label",
        S.hold === side ? "Untie the ribbon from this page" : "Tie the ribbon on this page, to keep it open"
      );
      return b;
    }
    function corner(side, dir) {
      const b = mk("button", "nb-corner " + (dir < 0 ? "prev" : "next"));
      b.dataset.nb = "turn";
      b.dataset.dir = dir;
      b.dataset.side = side;
      b.setAttribute("aria-label", dir < 0 ? "Turn back a page" : "Turn the page");
      return b;
    }
    const one = () => book.classList.contains("one");
    const shown = () => (one() && !S.hold ? [S[S.front]] : [S.L, S.R]);
    function looked() {
      for (const i of shown()) if (P[i]) for (const t of itemsOf(P[i])) o.saw(t.id);
    }
    function hold(side) {
      if (S.hold === side) {
        S.hold = null;
        const keep = side === "L" ? S.R : S.L,
          l = keep - (keep % 2);
        put("L", l);
        put("R", l + 1);
        S.front = keep % 2 ? "R" : "L";
      } else {
        S.hold = side;
        for (const k of ["L", "R"]) {
          const r = slots[k].querySelector(".nb-ribbon");
          if (r && r.replaceWith) r.replaceWith(ribbon(k));
        }
      }
      layout();
      tabs();
    }
    const reduce = () => !!(root.matchMedia && root.matchMedia("(prefers-reduced-motion:reduce)").matches);
    const first = g => P.findIndex(D => D.g === g);
    /* to a paper's page: the leaf turns to it; held, it comes to the facing page */
    function go(g, at) {
      if (S.busy) return;
      const p = at != null ? at : first(g);
      if (p < 0) return;
      if (S.hold) {
        const other = S.hold === "L" ? "R" : "L";
        let q = p;
        if (q === S[S.hold]) {
          if (P[p + 1] && P[p + 1].g === g) q = p + 1;
          else return;
        } // the held page's own tab brings its other half
        if (q !== S[other]) {
          put(other, q, other === "R" ? "14px" : "-14px");
          if (o.sound) o.sound("page-turn");
        }
        looked();
        tabs();
        return;
      }
      const l = p - (p % 2);
      if (one()) S.front = p % 2 ? "R" : "L";
      if (l === S.L) {
        layout();
        looked();
        tabs();
        return;
      }
      if (one() || reduce() || !spread.append) {
        const f = l > S.L ? "18px" : "-18px";
        put("L", l, f);
        put("R", l + 1, f);
        if (o.sound) o.sound("page-turn");
        layout();
        looked();
        tabs();
        return;
      }
      turn(l);
    }
    function turnBy(dir) {
      if (S.busy || S.hold) return;
      if (one()) {
        const n = S[S.front] + dir;
        if (!P[n]) return;
        const l = n - (n % 2);
        S.front = n % 2 ? "R" : "L";
        if (l !== S.L) {
          put("L", l, dir > 0 ? "18px" : "-18px");
          put("R", l + 1, dir > 0 ? "18px" : "-18px");
        }
        if (o.sound) o.sound("page-turn");
        layout();
        looked();
        tabs();
        return;
      }
      const l = S.L + 2 * dir;
      if (!P[l]) return;
      if (reduce()) {
        put("L", l);
        put("R", l + 1);
        if (o.sound) o.sound("page-turn");
        looked();
        tabs();
        return;
      }
      turn(l);
    }
    /* The leaf: paper bends, so it is N strips hinged one to the next, the first turning about the spine and each of the
       others bending a little further, the free edge leading as it lifts and trailing as it settles. Each strip shows its
       own slice of the page on each side (a copy: cloneNode leaves a canvas blank, so its picture is copied over). */
    function copy(el) {
      const c = el.cloneNode(true),
        a = el.querySelectorAll("canvas"),
        b = c.querySelectorAll("canvas");
      a.forEach((cv, k) => {
        if (!b[k]) return;
        b[k].width = cv.width;
        b[k].height = cv.height;
        b[k].getContext("2d").drawImage(cv, 0, 0);
      });
      return c;
    }
    function turn(l) {
      S.busy = true;
      if (o.sound) o.sound("page-turn");
      const fwd = l > S.L,
        leaf = mk("div", "nb-leaf " + (fwd ? "fwd" : "back"));
      const lift = fwd ? "R" : "L",
        stay = fwd ? "L" : "R",
        old = slots[lift].querySelector(".nb-page"),
        sheets = [];
      let at = leaf,
        rootSeg = null;
      for (let k = 0; k < N; k++) {
        const seg = mk("div", "nb-seg");
        if (k) seg.style.setProperty("--c", 7 + k * 1.5);
        else rootSeg = seg;
        for (const [side, off] of [
          ["front", fwd ? k : N - 1 - k],
          ["back", fwd ? N - 1 - k : k]
        ]) {
          const f = mk("div", "nb-face " + side);
          f.style.setProperty("--s", (0.12 + 0.06 * (fwd === (side === "front") ? k : N - 1 - k)).toFixed(2));
          const sh = mk("div", "nb-strip");
          sh.style.setProperty("--o", off);
          f.append(sh);
          seg.append(f);
          sheets.push([side, sh]);
        }
        at.append(seg);
        at = seg;
      }
      spread.append(leaf);
      const casts = ["l", "r"].map(c => {
        const d = mk("i", "nb-cast " + c + (fwd ? "" : " back"));
        spread.append(d);
        return d;
      });
      const nb = page(fwd ? l : l + 1),
        firstBack = sheets.find(([s]) => s === "back")[1];
      firstBack.append(nb);
      dress(nb);
      for (const [side, sh] of sheets) if (sh !== firstBack) sh.append(copy(side === "front" ? old : nb));
      put(lift, fwd ? l + 1 : l);
      // done when the leaf lands, or a little after whatever happens (a tab in the background runs its animations late)
      let done = false;
      const land = () => {
        if (done) return;
        done = true;
        put(stay, fwd ? l : l + 1);
        leaf.remove();
        casts.forEach(c => c.remove());
        S.busy = false;
        looked();
        tabs();
      };
      rootSeg.addEventListener("animationend", e => {
        if (e.target === rootSeg) land();
      });
      setTimeout(land, 1200);
      S.L = l;
      S.R = l + 1;
      tabs();
    }

    /* ---- the tabs: a little worn, each its own way, and the dirt of being used ---- */
    function worn(g) {
      let a = Aged ? Aged.hash("tab:" + g) : g + 1;
      const r = () => {
          a = (a * 1103515245 + 12345) & 0x7fffffff;
          return a / 0x7fffffff;
        },
        px = v => v.toFixed(1) + "px";
      const c1 = 7 + r() * 5,
        c2 = 7 + r() * 5,
        pts = [`0 ${px(r() * 0.8)}`];
      for (const q of [0.3, 0.62]) pts.push(`${q * 100}% ${px(r() * 1.1)}`);
      pts.push(`calc(100% - ${px(c1)}) ${px(r() * 0.9)}`, `calc(100% - ${px(r() * 1.2)}) ${px(c1 + r() * 1.5)}`);
      for (let q = 0.12; q < 0.9; q += 0.08 + r() * 0.06)
        pts.push(`calc(100% - ${px(r() * 1.8)}) ${(q * 100).toFixed(1)}%`);
      pts.push(
        `calc(100% - ${px(r() * 1.2)}) calc(100% - ${px(c2)})`,
        `calc(100% - ${px(c2 + r() * 1.5)}) calc(100% - ${px(r() * 0.9)})`
      );
      for (const q of [0.62, 0.3]) pts.push(`${q * 100}% calc(100% - ${px(r() * 1.1)})`);
      pts.push(`0 calc(100% - ${px(r() * 0.8)})`);
      return {
        clip: `polygon(${pts.join(",")})`,
        rot: ((r() - 0.5) * 1.4).toFixed(2) + "deg",
        w: Math.round((r() - 0.5) * 8)
      };
    }
    function wear(g) {
      let a = Aged ? Aged.hash("wear:" + g) : g + 7;
      const r = () => {
        a = (a * 1103515245 + 12345) & 0x7fffffff;
        return a / 0x7fffffff;
      };
      const W = 240,
        H = 90,
        cv = mk("canvas");
      cv.width = W;
      cv.height = H;
      const x = cv.getContext && cv.getContext("2d");
      if (!x || !cv.toDataURL) return "";
      const ink = al => `rgba(74,48,22,${al})`;
      for (let k = 0; k < 11; k++) {
        const cx = W * (0.7 + r() * 0.3),
          cy = H * (0.08 + r() * 0.84),
          rx = 16 + r() * 34,
          ry = 2.5 + r() * 5;
        x.save();
        x.translate(cx, cy);
        x.rotate((r() - 0.5) * 0.35);
        x.scale(1, ry / rx);
        const gr = x.createRadialGradient(0, 0, 0, 0, 0, rx);
        gr.addColorStop(0, ink(0.09 + r() * 0.09));
        gr.addColorStop(1, ink(0));
        x.fillStyle = gr;
        x.fillRect(-rx, -rx, rx * 2, rx * 2);
        x.restore();
      }
      {
        const eg = x.createLinearGradient(W * 0.9, 0, W, 0);
        eg.addColorStop(0, ink(0));
        eg.addColorStop(1, ink(0.22));
        x.fillStyle = eg;
        x.fillRect(W * 0.9, 0, W * 0.1, H);
      }
      x.lineWidth = 1.6;
      for (const y of [1, H - 1])
        for (let px = W * 0.25; px < W; px += 3 + r() * 9) {
          x.strokeStyle = ink(0.12 + r() * 0.22);
          x.beginPath();
          x.moveTo(px, y);
          x.lineTo(px + 2 + r() * 8, y + (r() - 0.5));
          x.stroke();
        }
      const tx = W * (0.74 + r() * 0.14),
        ty = H * (0.3 + r() * 0.4),
        rx = 17 + r() * 6,
        ry = 13 + r() * 5;
      x.save();
      x.translate(tx, ty);
      x.rotate((r() - 0.5) * 1.2);
      const sm = x.createRadialGradient(0, 0, 0, 0, 0, rx);
      sm.addColorStop(0, ink(0.13));
      sm.addColorStop(1, ink(0));
      x.fillStyle = sm;
      x.scale(1, ry / rx);
      x.beginPath();
      x.arc(0, 0, rx, 0, 7);
      x.fill();
      x.lineWidth = 1.1;
      for (let k = 3; k < rx; k += 2.6) {
        x.strokeStyle = ink(0.05 + r() * 0.05);
        x.beginPath();
        x.arc(0, 0, k, -2.6 + r() * 0.4, 0.6 + r() * 0.5);
        x.stroke();
      }
      x.restore();
      for (let k = 0, n = 1 + (r() < 0.5 ? 1 : 0); k < n; k++) {
        const cx = W * (0.66 + r() * 0.26),
          lean = (r() - 0.5) * 22;
        x.strokeStyle = ink(0.24);
        x.lineWidth = 1;
        x.beginPath();
        x.moveTo(cx, -2);
        x.quadraticCurveTo(cx + lean * 0.6 + (r() - 0.5) * 6, H / 2, cx + lean, H + 2);
        x.stroke();
      }
      for (let k = 0; k < 22; k++) {
        const cx = W * (1 - Math.pow(r(), 1.5) * 0.7);
        x.fillStyle = ink(0.12 + r() * 0.25);
        x.fillRect(cx, r() * H, 0.8 + r() * 1.4, 0.8 + r() * 1.2);
      }
      return `url(${cv.toDataURL()})`;
    }
    const looks = {};
    function tabs() {
      const have = [...new Set(P.map(D => D.g))],
        on = shown(),
        slim = one();
      const btns = have.map(g => {
        const G = GROUPS[g],
          its = P.filter(D => D.g === g).flatMap(itemsOf),
          name = label(g),
          b = mk("button", "nb-tab"),
          cur = on.some(i => P[i] && P[i].g === g),
          fresh = its.some(t => o.unread(t));
        if (!looks[g]) looks[g] = { ...worn(g), wear: wear(g) };
        const L = looks[g];
        b.dataset.g = g;
        b.style.setProperty("--c", G.c);
        if (L.wear) b.style.setProperty("--wear", L.wear);
        b.style.clipPath = L.clip;
        b.style.rotate = L.rot;
        b.style.width = `calc(100% - ${14 - L.w}px)`;
        if (fresh) b.classList.add("new");
        if (S.hold && P[S[S.hold]] && P[S[S.hold]].g === g) b.classList.add("held");
        b.textContent = slim ? G.short : name;
        b.setAttribute("aria-label", name + (fresh ? ", not read yet" : ""));
        b.setAttribute("aria-current", cur ? "true" : "false");
        // the tab of a paper already open drops down what can be done with it, as the old tabs did (Read, Drop, Inspect)
        const it = cur && G.k !== "notes" && P[on.find(i => P[i] && P[i].g === g)];
        const t = it && itemsOf(it)[0];
        if (t) b.dataset.tt = t.id;
        return b;
      });
      if (nav.replaceChildren) nav.replaceChildren(...btns);
      else btns.forEach(b => nav.append(b));
      const n = P.length,
        eL = $(".nb-edge.l"),
        eR = $(".nb-edge.r");
      if (eL.style) {
        eL.style.setProperty("--w", (2 + (9 * S.L) / n).toFixed(1) + "px");
        eR.style.setProperty("--w", (2 + (9 * Math.max(0, n - 1 - S.R)) / n).toFixed(1) + "px");
      }
      for (const c of host.querySelectorAll(".nb-corner")) {
        const side = c.dataset.side,
          dir = +c.dataset.dir,
          at = one() ? S[S.front] : S[side],
          to = one() ? at + dir : dir < 0 ? S.L - 2 : S.R + 1;
        c.disabled = !!S.hold || !P[to] || (!one() && (side === "L") !== dir < 0);
      }
    }
    function layout() {
      // one page when a spread would be narrower than 560px: measured from the room the book has, never from the book
      // (one-page mode narrows it, so it would never come back to two pages when the window grows)
      const W = host.clientWidth || 1280,
        H = host.clientHeight || 800,
        small = Math.min(W - 150, (H - 130) * 1.42) < 560;
      book.classList.toggle("one", small);
      book.classList.toggle("both", small && !!S.hold);
      for (const k of ["L", "R"]) slots[k].classList.toggle("show", !small || !!S.hold || S.front === k);
      for (const k of ["L", "R"]) dress(slots[k].querySelector(".nb-page"));
    }

    /* ---- clicks and keys inside the book (data-nb, so the pack's own click list passes them by) ---- */
    host.addEventListener("click", e => {
      const b = e.target && e.target.closest && e.target.closest("button");
      if (!b) return;
      if (b.dataset.g != null) {
        if (b.dataset.tt) return;
        return go(+b.dataset.g);
      } // with a paper's id, the pack's list opens (papers.js)
      const d = b.dataset.nb;
      if (!d) return;
      if (d === "hold") return hold(b.dataset.side);
      if (d === "turn") return turnBy(+b.dataset.dir);
      const D = P[S[b.closest(".nb-slot.R") ? "R" : "L"]] || P[S.L];
      if (d === "fit") return o.fit();
      if (d === "map") return o.toMap();
      if (d === "out" && D && D.t) return o.takeOut(D.t);
    });
    host.addEventListener("keydown", e => {
      if (/^(INPUT|TEXTAREA)$/.test(e.target && e.target.tagName)) return;
      if (e.key === "ArrowRight") {
        turnBy(1);
        e.preventDefault();
      } else if (e.key === "ArrowLeft") {
        turnBy(-1);
        e.preventDefault();
      }
    });
    /* the note's cipher: a letter under a shape goes to the rules, and the page is drawn again with the cell still in hand */
    host.addEventListener("input", e => {
      const i = e.target;
      if (!i || !i.dataset || i.dataset.cell == null) return;
      const v = i.value.slice(-1).toUpperCase();
      i.value = v;
      o.cipher(i.dataset.note, +i.dataset.cell, v, () => redraw());
    });
    function redraw() {
      const a = doc.activeElement,
        cell = a && a.dataset && a.dataset.cell,
        note = a && a.dataset && a.dataset.note,
        ta = a && a.dataset && a.dataset.mine,
        sel = a && a.selectionStart;
      P = build();
      sig = stamp();
      const max = Math.max(0, P.length - 1);
      if (S.L > max) {
        S.L = max - (max % 2);
        S.R = S.L + 1;
      }
      put("L", S.L);
      put("R", S.R);
      layout();
      tabs();
      if (cell != null) {
        const i = [...host.querySelectorAll(`input[data-cell="${cell}"]`)].find(q => q.dataset.note === note);
        if (i) i.focus();
      }
      if (ta != null) {
        const t = host.querySelector(`textarea[data-mine="${ta}"]`);
        if (t) {
          t.focus();
          try {
            t.setSelectionRange(sel, sel);
          } catch (_) {}
        }
      }
    }

    return {
      /* opened, at a paper's page (by its id) or where it was left */
      open(id) {
        P = build();
        sig = stamp();
        S.busy = false;
        for (const x of host.querySelectorAll(".nb-leaf,.nb-cast")) x.remove();
        let at = S.hold ? S[S.hold] : S.L;
        if (at >= P.length) at = 0;
        if (id) {
          const k = P.findIndex(D => itemsOf(D).some(t => t.id === id));
          if (k >= 0) at = k;
        }
        if (S.hold && at !== S[S.hold]) {
          const other = S.hold === "L" ? "R" : "L";
          put(S.hold, Math.min(S[S.hold], P.length - 1));
          put(other, at);
        } else if (!S.hold) {
          const l = at - (at % 2);
          S.front = at % 2 ? "R" : "L";
          put("L", l);
          put("R", l + 1);
        } else {
          put("L", S.L);
          put("R", S.R);
        }
        layout();
        looked();
        tabs();
        shownAt = Date.now();
      },
      /* the papers changed (found, dropped, a line earned, the map put together): drawn again where it was */
      check() {
        if (stamp() !== sig && !S.busy) redraw();
      },
      redraw,
      // the Borrowed's typing, and anything else that writes in the notes while they are open
      sync() {
        for (const t of host.querySelectorAll("textarea[data-mine]")) {
          const v = o.text(+t.dataset.mine);
          if (t.value !== v) t.value = v;
        }
      },
      focus() {
        const t = host.querySelector('textarea[data-mine="0"]');
        if (t && shown().some(i => P[i] && P[i].mine === 0)) t.focus({ preventScroll: true });
      },
      blur() {
        const a = doc.activeElement;
        if (a && host.contains && host.contains(a) && a.blur) a.blur();
      },
      age() {
        for (const k of ["L", "R"]) dress(slots[k].querySelector(".nb-page"));
      },
      resize() {
        layout();
        tabs();
      },
      turnBy,
      go,
      hold,
      showing: id => shown().some(i => P[i] && itemsOf(P[i]).some(t => t.id === id)),
      get state() {
        return {
          L: S.L,
          R: S.R,
          hold: S.hold,
          front: S.front,
          pages: P.map(D => (D.mine != null ? "notes" : GROUPS[D.g].k + (D.half != null ? D.half : "")))
        };
      }
    };
  }
  Notebook.GROUPS = GROUPS;
  root.CatacombsNotebook = Notebook;
})(typeof self !== "undefined" ? self : globalThis);
