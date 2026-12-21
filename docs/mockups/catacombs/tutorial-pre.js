/* The tutorial mockup, before the game's drawing is set up: daylight and a house's floors and walls for the floor shader,
   the furniture, and nothing kept in this browser. tutorial.html says how it fits together. */
"use strict";
(() => {
  /* ---- nothing is kept: a copy of what this browser has, minus what would make him somebody who has played before ---- */
  const kept = {};
  try {
    for (const k of ["catacombs:settings", "catacombs:controls"]) {
      const v = localStorage.getItem(k);
      if (v != null) kept[k] = v;
    }
  } catch (e) {}
  const store = new Map(Object.entries(kept));
  Object.defineProperty(self, "localStorage", {
    configurable: true,
    value: {
      getItem: k => (store.has(k) ? store.get(k) : null),
      setItem: (k, v) => void store.set(k, String(v)),
      removeItem: k => void store.delete(k),
      clear: () => store.clear(),
      key: i => [...store.keys()][i] ?? null,
      get length() {
        return store.size;
      }
    }
  });

  const TUT = (self.TUT = { home: 0, tiles: 1e9 });
  /* ---- the shader: `home` is 1 in the house. Day comes in everywhere he can see; what he does not face is as dark as it
     is in the game, because that is one of the things the house is there to show. ---- */
  const parts = [
    ["uniform vec4 R, Q, TG;", "uniform float home, tiles; uniform vec4 R, Q, TG;"],
    [
      "float lit=(t1+pool+ob*sight+l2*1.25*sight)*eye*gain*shut;",
      "float lit=(t1+pool+ob*sight+l2*1.25*sight+home*.80*max(1.-smoothstep(1.15,R.w,off),.55*step(L0,.9)))*eye*gain*shut;"
    ],
    ["float tone=n*.75+grain*.22;", "float tone=n*.75+grain*.22;\n if(home>.5){ HOUSE_FLOOR } else"],
    ["bool sooty=k>6.5&&k<7.5;", "bool sooty=k>6.5&&k<7.5;\n if(home>.5){ HOUSE_WALL } else"],
    ["float clear=max(max(", "float clear=max(home,max(max("],
    ["1.-up),step(.02,l2+ob));", "1.-up),step(.02,l2+ob)));"],
    ["vec3 mud=vec3(.15,.115,.08)", "wet*=1.-home; vec3 mud=vec3(.15,.115,.08)"],
    ["bool paintable=", "bool paintable=home<.5&&"],
    ["/* light comes in steps on the pixel grid", "warm=mix(warm,vec3(1.03,1.,.93),home); col=mix(col,col*1.12,home);\n  /* light comes in steps on the pixel grid"]
  ];
  const FLOOR = `
      if(w.x<tiles){ /* oak boards, along the room, each its own length and colour */
        float row=floor(w.y/.145), s=h1(vec2(row,3.)), len=1.5+.6*s, bx=(w.x+s*7.)/len, id=h1(vec2(floor(bx),row)); vec2 f=vec2(fract(bx)*len,fract(w.y/.145)*.145);
        float gr=ns(vec2(w.x*3.+id*30.,w.y*52.))*.6+ns(vec2(w.x*11.,w.y*90.+id*9.))*.4;
        col=ramp(vec3(.33,.205,.115),vec3(.43,.28,.165),vec3(.51,.345,.21),vec3(.58,.41,.26),id*.55+gr*.45); if(f.y<.028||f.x<.028)col*=.55; else if(f.y>.118)col*=.93;
      } else { /* cement tiles, cream and brick, worn paler where people stand */
        vec2 t=w/.32, i=floor(t), f=fract(t); float id=h1(i+9.), odd=mod(i.x+i.y,2.);
        col=odd<.5?ramp(vec3(.55,.50,.41),vec3(.62,.57,.47),vec3(.67,.62,.52),vec3(.72,.67,.57),id*.6+n*.4):ramp(vec3(.36,.17,.12),vec3(.43,.21,.15),vec3(.48,.25,.18),vec3(.53,.29,.21),id*.6+n*.4);
        if(min(f.x,f.y)<.09)col=vec3(.34,.31,.26); col*=.94+.10*ns(w*1.3);
      }`;
  const WALL = `
      /* plaster on a stone wall, seen from above: the skirting at its foot, then paper with a stripe */
      col=ramp(vec3(.50,.47,.40),vec3(.60,.565,.48),vec3(.66,.62,.53),vec3(.71,.67,.58),n*.6+grain*.25);
      if(w.x<tiles){ col*=vec3(.80,.90,.92); if(fract(u/.174)<.34)col*=.88; } if(z<.075)col=vec3(.40,.27,.17)*(.9+.2*grain); else if(z<.10)col*=.6;`;
  for (const P of [self.WebGLRenderingContext && WebGLRenderingContext.prototype]) {
    if (!P) continue;
    const src = P.shaderSource,
      draw = P.drawArrays,
      locs = new WeakMap();
    P.shaderSource = function (o, s) {
      if (s.includes("uniform sampler2D field, kindT, art, things")) {
        for (const [a, b] of parts) {
          if (s.split(a).length !== 2) throw new Error("the floor shader has changed: " + a);
          s = s.replace(a, () => b);
        }
        s = s.replace("HOUSE_FLOOR", () => FLOOR).replace("HOUSE_WALL", () => WALL);
      }
      return src.call(this, o, s);
    };
    P.drawArrays = function (...a) {
      const p = this.getParameter(this.CURRENT_PROGRAM);
      if (p) {
        if (!locs.has(p)) locs.set(p, [this.getUniformLocation(p, "home"), this.getUniformLocation(p, "tiles")]);
        const [h, t] = locs.get(p);
        if (h) {
          this.uniform1f(h, TUT.home);
          this.uniform1f(t, TUT.tiles);
        }
      }
      return draw.apply(this, a);
    };
  }

  /* ---- the furniture, on the game's 29 mm grid: a dark line round it, light from the top left, as its things are ---- */
  const MM = self.CatacombsPerson.metre,
    OUT = "rgb(24,18,14)";
  const rnd = s => () => ((s = (s * 48271) % 2147483647), s / 2147483647);
  const rgb = (c, k = 1) => `rgb(${c.map(v => Math.max(0, Math.min(255, Math.round(v * k)))).join(",")})`;
  function sheet(w, h, f) {
    const c = document.createElement("canvas");
    c.width = Math.round(w / MM) + 2;
    c.height = Math.round(h / MM) + 2;
    const g = c.getContext("2d"),
      r = rnd(((w * 1000) | 0) * 31 + ((h * 1000) | 0) + 7);
    /* x, y, w, h in pixels: outline, a lit edge up and left, a dark one down and right, `grain` breaks up the middle */
    const box = (x, y, bw, bh, col, grain = 0.06, line = true) => {
      if (line) {
        g.fillStyle = OUT;
        g.fillRect(x - 1, y, bw + 2, bh);
        g.fillRect(x, y - 1, bw, bh + 2);
      }
      for (let j = 0; j < bh; j++)
        for (let i = 0; i < bw; i++) {
          const e = j === 0 || i === 0 ? 1.16 : j >= bh - 2 || i === bw - 1 ? 0.76 : 1;
          g.fillStyle = rgb(col, e * (1 - grain + 2 * grain * r()));
          g.fillRect(x + i, y + j, 1, 1);
        }
    };
    const dot = (x, y, col, bw = 1, bh = 1) => {
      g.fillStyle = Array.isArray(col) ? rgb(col) : col;
      g.fillRect(x, y, bw, bh);
    };
    const wood = (x, y, bw, bh, col, along = true) => {
      box(x, y, bw, bh, col, 0.04);
      for (let k = 0; k < (bw * bh) / 26; k++) {
        const i = x + 1 + Math.floor(r() * (bw - 3)),
          j = y + 1 + Math.floor(r() * (bh - 3)),
          n = 2 + Math.floor(r() * 6);
        g.fillStyle = rgb(col, 0.86);
        if (along) g.fillRect(i, j, Math.min(n, x + bw - 1 - i), 1);
        else g.fillRect(i, j, 1, Math.min(n, y + bh - 1 - j));
      }
    };
    f({ g, c, W: c.width, H: c.height, box, dot, wood, r });
    return c;
  }
  const OAK = [134, 92, 56],
    DARK = [88, 58, 36],
    LINEN = [214, 206, 188],
    WOOL = [122, 52, 44];
  const MADE = {
    bed: () =>
      sheet(2.05, 1.35, ({ W, H, box, dot, wood, r }) => {
        wood(1, 1, W - 2, H - 2, DARK);
        box(5, 3, W - 9, H - 6, LINEN, 0.03);
        box(8, 6, 13, 15, [232, 226, 210], 0.02);
        box(8, H - 21, 13, 15, [232, 226, 210], 0.02);
        dot(12, 11, [206, 198, 180], 5, 1);
        dot(12, H - 14, [206, 198, 180], 5, 1);
        box(27, 2, W - 31, H - 4, WOOL, 0.05); // the blanket, thrown back at the corner he got out of
        for (let i = 31; i < W - 6; i += 8) dot(i, 3, [164, 96, 74], 2, H - 6);
        for (let k = 0; k < 13; k++) dot(27, H - 3 - k, LINEN, 13 - k, 1);
        for (let k = 0; k < 12; k++) dot(27 + k, H - 15 + k, [92, 38, 34], 2, 1);
        for (let k = 0; k < 20; k++) dot(30 + Math.floor(r() * (W - 38)), 4 + Math.floor(r() * (H - 20)), [104, 44, 38], 3, 1);
      }),
    stand: () =>
      sheet(0.46, 0.42, ({ W, H, wood, dot, box }) => {
        wood(1, 1, W - 2, H - 2, OAK);
        box(4, 4, 6, 7, [196, 62, 48], 0.03); // a book, and a glass of water
        dot(5, 5, [226, 206, 160], 1, 5);
        dot(12, 8, [170, 190, 196], 2, 2);
      }),
    wardrobe: () =>
      sheet(1.3, 0.58, ({ W, H, wood, dot }) => {
        wood(1, 1, W - 2, H - 2, DARK);
        dot(3, H - 6, [58, 38, 24], W - 6, 1);
        dot(W >> 1, H - 5, OUT, 1, 4);
        dot((W >> 1) - 3, H - 4, [196, 160, 84], 1, 2);
        dot((W >> 1) + 3, H - 4, [196, 160, 84], 1, 2);
      }),
    rug: () =>
      sheet(1.9, 1.25, ({ W, H, box, dot, r }) => {
        box(3, 1, W - 6, H - 2, [92, 40, 42], 0.09, false);
        for (const [m, c] of [[3, [188, 156, 104]], [6, [44, 62, 82]], [9, [150, 92, 64]]]) {
          dot(3 + m, 1 + m, c, W - 6 - 2 * m, 1);
          dot(3 + m, H - 2 - m, c, W - 6 - 2 * m, 1);
          dot(3 + m, 1 + m, c, 1, H - 2 - 2 * m);
          dot(W - 4 - m, 1 + m, c, 1, H - 2 - 2 * m);
        }
        const cx = W >> 1,
          cy = H >> 1;
        for (let k = 0; k < 9; k++) {
          dot(cx - k, cy - 9 + k, [188, 156, 104], 2 * k + 1, 1);
          dot(cx - k, cy + 9 - k, [188, 156, 104], 2 * k + 1, 1);
        }
        for (let k = 0; k < 5; k++) {
          dot(cx - k, cy - 5 + k, [44, 62, 82], 2 * k + 1, 1);
          dot(cx - k, cy + 5 - k, [44, 62, 82], 2 * k + 1, 1);
        }
        for (let j = 2; j < H - 2; j += 2) {
          dot(1, j, [190, 176, 148], 2, 1);
          dot(W - 3, j, [190, 176, 148], 2, 1);
        }
        for (let k = 0; k < 40; k++) dot(4 + Math.floor(r() * (W - 9)), 2 + Math.floor(r() * (H - 4)), [78, 34, 36]);
      }),
    ktable: () =>
      sheet(1.35, 0.82, ({ W, H, wood, dot, g }) => {
        wood(1, 1, W - 2, H - 2, OAK);
        for (let j = 7; j < H - 3; j += 7) dot(2, j, [104, 70, 42], W - 4, 1);
        // a bowl, bread on its board, a cup
        g.fillStyle = OUT;
        g.beginPath();
        g.arc(9, 9, 5.5, 0, 7);
        g.fill();
        g.fillStyle = rgb([188, 196, 196]);
        g.beginPath();
        g.arc(9, 9, 4.5, 0, 7);
        g.fill();
        dot(7, 8, [184, 60, 44], 3, 3);
        dot(10, 7, [206, 154, 60], 2, 3);
        dot(33, 16, OUT, 11, 7);
        dot(34, 17, [176, 124, 70], 9, 5);
        for (let i = 35; i < 42; i += 2) dot(i, 17, [218, 176, 116], 1, 4);
      }),
    kchair: () =>
      sheet(0.44, 0.44, ({ W, H, wood, dot }) => {
        wood(2, 2, W - 4, H - 4, OAK);
        dot(3, 2, [82, 54, 34], W - 6, 2);
      }),
    counter: () =>
      sheet(2.7, 0.6, ({ W, H, box, wood, dot, g }) => {
        wood(1, 1, W - 2, H - 2, [150, 112, 74]);
        box(6, 4, 17, 12, [198, 200, 194], 0.02); // the sink
        box(9, 6, 11, 8, [132, 138, 138], 0.03);
        dot(14, 2, [92, 94, 92], 1, 6);
        box(W - 31, 2, 26, H - 5, [52, 50, 50], 0.05); // the stove, a pan on it
        for (const [x, y] of [[8, 5], [18, 5], [8, 12], [18, 12]]) {
          g.fillStyle = "rgb(22,20,20)";
          g.beginPath();
          g.arc(W - 31 + x, 2 + y, 3.4, 0, 7);
          g.fill();
        }
        g.fillStyle = rgb([104, 102, 98]);
        g.beginPath();
        g.arc(W - 13, 7, 3.6, 0, 7);
        g.fill();
        dot(W - 14, 10, [30, 26, 24], 2, 7);
        box(34, 5, 7, 9, [176, 74, 52], 0.04);
        box(43, 6, 6, 7, [92, 116, 84], 0.04);
      }),
    /* the window's sun, lying on the floor */
    window: () =>
      sheet(1.25, 1.5, ({ W, H, g }) => {
        g.fillStyle = "rgba(255,238,190,.42)";
        for (const [a, b] of [[0, 0], [1, 0], [0, 1], [1, 1]])
          for (let j = 0; j < 21; j++) g.fillRect(3 + a * 17 + Math.floor((b * 24 + j) * 0.16), 2 + b * 24 + j, 14, 1);
      }),
    /* his own backpack, against the wall: the pack he will be wearing, stood up */
    mypack: () =>
      sheet(0.42, 0.48, ({ W, H, box, dot }) => {
        box(2, 3, W - 4, H - 5, [150, 112, 66], 0.05);
        box(3, 4, W - 6, 6, [112, 80, 46], 0.04);
        dot(6, 9, [206, 178, 96], 2, 2);
        dot(W - 8, 9, [206, 178, 96], 2, 2);
        dot(2, 1, [86, 96, 84], W - 4, 2);
        dot(5, 12, [118, 86, 50], W - 10, 1);
      })
  };
  MADE.slip = () =>
    sheet(0.3, 0.36, ({ g }) => {
      g.save();
      g.translate(6, 7);
      g.rotate(-0.3);
      g.fillStyle = OUT;
      g.fillRect(-4, -5, 9, 11);
      g.fillStyle = rgb([232, 224, 198]);
      g.fillRect(-3, -4, 7, 9);
      g.fillStyle = rgb([120, 112, 100]);
      for (let k = 0; k < 4; k++) g.fillRect(-2, -3 + k * 2, k === 3 ? 3 : 5, 1);
      g.restore();
    });
  const cache = {};
  const Painter = self.CatacombsPerson.Painter;
  self.CatacombsPerson.Painter = (...a) => {
    const P = Painter(...a),
      prop = P.prop;
    const item = P.item; // a paper lying on the floor: in the game this kind only ever goes from hand to notebook
    P.item = (o, light) => (o.what === "slip" ? cache.slip || (cache.slip = MADE.slip()) : item(o, light));
    /* before the pack is his he has no pack on: a strap and a pocket in his coat's own colour (tutorial.js `wear`) */
    const person = P.person;
    P.person = (m, R, t, light) => {
      const D = self.CatacombsPerson.DRESS,
        was = D.pack[7][1];
      if (m.satchel) D.pack[7][1] = D.shirt[0][1];
      try {
        return person(m, R, t, TUT.home ? Math.max(light, 1) : light);
      } finally {
        D.pack[7][1] = was;
      }
    };
    P.prop = (o, ...r) => (MADE[o.what] ? cache[o.what] || (cache[o.what] = MADE[o.what]()) : prop(o, ...r));
    return P;
  };
})();
