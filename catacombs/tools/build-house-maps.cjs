/* Bake the two maps the tutorial carries, his house and its cellar, into map/house-1.png and map/house-2.png.
   Run it when a wall, a piece of furniture or a sheet in page/tutorial.js changes, or the drawing below:

     NODE_PATH=$(npm root -g) node catacombs/tools/build-house-maps.cjs          needs Playwright, and Python with Pillow

   They were drawn in the page as the lesson began until 2026-12-23, and the map was laggy (Ric: "I had this issue with the other
   maps"): a second of drawing, then a picture of half a megabyte written into a style that every folding panel read again
   each frame. Baked, as the quarry's four are (README, "Compact maps and less rendering work"). `test/page.test.mjs` holds
   map/house-maps.json to the plan in page/tutorial.js, to this file and to the two pictures. */
const { chromium } = require("playwright"),
  { execFileSync } = require("child_process"),
  { createHash } = require("crypto"),
  http = require("http"),
  fs = require("fs"),
  path = require("path");
const GAME = path.join(__dirname, ".."),
  ROOT = path.join(GAME, ".."),
  TYPES = { js: "text/javascript", css: "text/css", html: "text/html", png: "image/png", jpg: "image/jpeg" };
const sha = b => createHash("sha256").update(b).digest("hex");

/* An old survey, in ink on the game's own paper (Ric, 2026-12-23: "make them look better"). Walls are hatched, rock is hatched
   and fades off, the furniture is outlined, and each sheet has a title, a key, a scale and a compass. 1290 x 930 paper pixels,
   drawn at twice that as the quarry's sheets are. The names and the ways up and down are the page's (`marks` in papers.js),
   so they keep their size on the screen. */
const draw = ({ L, title, k, x0, y0, plan, things }) => {
  const W = 1290,
    H = 930,
    INK = "#3d2917",
    c = document.createElement("canvas"),
    g = c.getContext("2d");
  c.width = W * 2;
  c.height = H * 2;
  const im = g.createImageData(W * 2, H * 2),
    px = im.data,
    d = new Float32Array((W + 1) * (H + 1)); // metres inside a room, once a paper pixel; between them it is evened out
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) d[j * (W + 1) + i] = plan(x0 + i / k, y0 + j / k) * k;
  const paper = [221, 208, 174],
    room = [241, 232, 207],
    ink = [61, 41, 23],
    T = 0.4 * k, // an outside wall; more than the 0.375 m where three walls meet, or a corner of paper shows there
    R = 0.75 * k; // how far into the rock the cellar's hatching goes
  const line = (v, w) => Math.max(0, Math.min(1, w + 0.5 - Math.abs(v)));
  for (let j = 0, n = 0; j < H * 2; j++)
    for (let i = 0; i < W * 2; i++, n += 4) {
      const q = (j >> 1) * (W + 1) + (i >> 1),
        u = (i & 1) / 2,
        v = (j & 1) / 2,
        e = (d[q] * (1 - u) + d[q + 1] * u) * (1 - v) + (d[q + W + 1] * (1 - u) + d[q + W + 2] * u) * v;
      let a = 0;
      const base = e > 0 ? room : paper;
      if (e > 0)
        a = 0.2 * Math.max(0, 1 - e / 9); // a wash along the foot of the wall
      else {
        const h = line((((i + j) / 2 + 1e4) % 7) - 3.5, 0.45); // pen strokes, all one way
        if (L) a = h * 0.6 * Math.max(0, 1 + e / (R * (0.75 + 0.25 * Math.sin(i * 0.021) * Math.cos(j * 0.027))));
        else if (e > -T) a = 0.3 + h * 0.5;
        if (!L) a = Math.max(a, line(e + T, 0.7));
      }
      a = Math.max(a, line(e, 1.1));
      for (let m = 0; m < 3; m++) px[n + m] = base[m] + (ink[m] - base[m]) * a;
      px[n + 3] = 255;
    }
  g.putImageData(im, 0, 0);
  g.scale(2, 2);
  g.strokeStyle = g.fillStyle = INK;
  g.lineJoin = "round";
  const oval = (x, y, a, b) => {
      g.beginPath();
      g.ellipse(x, y, a, b, 0, 0, 7);
      g.stroke();
    },
    lines = (...p) => {
      g.beginPath();
      for (const [a, b, e, f] of p) {
        g.moveTo(a, b);
        g.lineTo(e, f);
      }
      g.stroke();
    };
  /* the furniture */
  const RUG = { rug: [1, 0.68], runner: [0.44, 3.6] };
  for (const [, what, mx, my, , hl, hw] of things) {
    const x = (mx - x0) * k,
      y = (my - y0) * k,
      [a, b] = RUG[what] || [hl, hw];
    if (!a || what === "door") continue;
    const u = a * k,
      v = b * k;
    g.globalAlpha = RUG[what] ? 0.3 : 0.75;
    g.lineWidth = 1.1;
    if (["barrel", "basin", "toilet", "plant"].includes(what)) {
      oval(x, y, u, v);
      oval(x, y, u * 0.62, v * 0.62);
      continue;
    }
    g.fillStyle = "rgba(196,172,124,.45)";
    if (!RUG[what]) g.fillRect(x - u, y - v, u * 2, v * 2);
    g.strokeRect(x - u, y - v, u * 2, v * 2);
    if (RUG[what]) g.strokeRect(x - u + 5, y - v + 5, u * 2 - 10, v * 2 - 10);
    if (what === "bed") {
      g.strokeRect(x - u + 5, y - v + 8, u * 0.4, v * 2 - 16);
      lines([x - u * 0.45, y - v, x - u * 0.45, y + v]);
    } else if (what === "tub") oval(x, y, u - 6, v - 5);
    else if (what === "sofa" || what === "armchair")
      g.strokeRect(x - u + 7, y - v + (what === "sofa" ? 0 : 7), u * 2 - 14, v * 2 - (what === "sofa" ? 9 : 14));
    else if (what === "box" || what === "crate") lines([x - u, y - v, x + u, y + v], [x + u, y - v, x - u, y + v]);
    else if (what === "chest") lines([x, y - v, x, y + v]);
    else if (what === "bookshelf" || what === "shelf")
      for (let q = -u + 9; q < u; q += 9) lines([x + q, y - v, x + q, y + v]);
  }
  g.globalAlpha = 1;
  g.fillStyle = INK;
  /* a ruled border, as the old sheets have */
  g.lineWidth = 2.2;
  g.strokeRect(14, 14, W - 28, H - 28);
  g.lineWidth = 0.8;
  g.strokeRect(20, 20, W - 40, H - 40);
  /* the title, its key and its scale, top left */
  const font = n => (g.font = `${n}px "Jacques Francois", Georgia, serif`);
  font(46);
  g.fillText(title, 48, 82);
  const wide = g.measureText(title).width;
  g.lineWidth = 1.4;
  lines([48, 98, 48 + wide, 98]);
  g.lineWidth = 0.7;
  lines([48, 102, 48 + wide, 102]);
  font(24);
  g.fillStyle = L ? "#5f1812" : "#1e3a5a";
  g.fillText(L ? "Red: up" : "Blue: down", 48, 136);
  g.fillStyle = INK;
  const sy = 172;
  g.lineWidth = 1;
  for (let m = 0; m < 3; m++) {
    if (m % 2 === 0) g.fillRect(48 + m * k, sy, k, 7);
    g.strokeRect(48 + m * k, sy, k, 7);
  }
  font(20);
  g.fillText("3 metres", 48, sy + 30);
  /* the compass: top right in the cellar, bottom left in the house, where each sheet is bare */
  const [nx, ny] = L ? [W - 110, 128] : [120, H - 125];
  g.lineWidth = 1;
  oval(nx, ny, 40, 40);
  oval(nx, ny, 35, 35);
  for (let q = 0; q < 8; q++) {
    const t = (q * Math.PI) / 4,
      r = q % 2 ? 26 : 52,
      w = q % 2 ? 6 : 9,
      at = (s, m) => [nx + Math.sin(t + s) * m, ny - Math.cos(t + s) * m];
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(nx, ny);
      g.lineTo(...at(0, r));
      g.lineTo(...at((s * Math.PI) / 8, w));
      g.closePath();
      g.fillStyle = s > 0 ? INK : "#efe5c8";
      g.fill();
      g.stroke();
    }
  }
  g.fillStyle = INK;
  font(24);
  g.textAlign = "center";
  g.fillText("N", nx, ny - 60);
  return c.toDataURL("image/png");
};

(async () => {
  const server = http.createServer((q, r) => {
    const f = q.url.split("?")[0];
    fs.readFile(path.join(ROOT, path.normalize(decodeURI(f))), (e, b) => {
      r.writeHead(e ? 404 : 200, { "content-type": TYPES[f.split(".").pop()] || "application/octet-stream" });
      r.end(b);
    });
  });
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const browser = await chromium.launch(),
    page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/catacombs/index.html?test=tutorial`);
  await page.waitForFunction(() => self.CATACOMBS && CATACOMBS.tutorial && CATACOMBS.tutorial.house, null, {
    timeout: 60000
  });
  const out = await page.evaluate(async src => {
    await document.fonts.load('46px "Jacques Francois"');
    const draw = (0, eval)(`(${src})`),
      { sheets, plan, things, drawn } = CATACOMBS.tutorial.house;
    return {
      plan: drawn(),
      pics: sheets.map((s, L) => draw({ ...s, L, plan: plan[L], things: things.filter(t => t[0] === L) }))
    };
  }, draw.toString());
  await browser.close();
  server.close();
  const made = { plan: sha(out.plan), tool: sha(fs.readFileSync(__filename)), pictures: [] };
  out.pics.forEach((d, L) => {
    const f = path.join(GAME, "map", `house-${L + 1}.png`);
    fs.writeFileSync(f, Buffer.from(d.split(",")[1], "base64"));
    // few colours, as the quarry's sheets are (tools/build-map-images.py)
    execFileSync("python3", [
      "-c",
      "import sys;from PIL import Image;f=sys.argv[1];Image.open(f).convert('RGB').quantize(colors=64,dither=0).save(f,optimize=True)",
      f
    ]);
    made.pictures.push(sha(fs.readFileSync(f)));
    console.log(path.relative(ROOT, f), fs.statSync(f).size);
  });
  fs.writeFileSync(path.join(GAME, "map", "house-maps.json"), JSON.stringify(made, null, 2) + "\n");
})().catch(e => {
  console.error(e);
  process.exit(1);
});
