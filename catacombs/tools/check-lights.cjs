/* Do the small lights draw what the whole one does? (view2d.js `LIGHTS`, README "The light on Windows", 2026-12-22.)
   Opens the game and the tutorial, draws spots on floors 1 and 2 and in the house and its cellar by the light the game picks and
   then by the whole one, and compares every pixel. Run it after any change to the floor shader. Needs Playwright:

     NODE_PATH=$(npm root -g) node catacombs/tools/check-lights.cjs          about a minute; exits 1 on any difference */
const { chromium } = require("playwright"),
  http = require("http"),
  fs = require("fs"),
  path = require("path");
const ROOT = path.join(__dirname, "..", ".."),
  TYPES = {
    js: "text/javascript",
    css: "text/css",
    html: "text/html",
    png: "image/png",
    jpg: "image/jpeg",
    webp: "image/webp"
  };
const server = http.createServer((q, r) =>
  fs.readFile(path.join(ROOT, path.normalize(decodeURI(q.url.split("?")[0]))), (e, b) => {
    r.writeHead(e ? 404 : 200, {
      "content-type": TYPES[q.url.split("?")[0].split(".").pop()] || "application/octet-stream"
    });
    r.end(b);
  })
);
/* in the page: every spot, both ways, and how many pixels differ */
async function compare(tut) {
  window.__stop = true;
  const G = CATACOMBS,
    w = G.world,
    v = G.view,
    me = w.me,
    H = self.CatacombsHouse,
    spots = [],
    sum = {};
  G.set.steady = true;
  const add = (n, L, x, y) => [0.3, 2.2, 4.4].forEach(a => spots.push([n, L, x, y, a]));
  if (tut) {
    for (const [n, x, y] of [
      ["hall", 5.5, 0],
      ["bed", 2, 1.5],
      ["kitchen", 2, -3],
      ["bath", 2.6, 5.4],
      ["living", 9.5, -2],
      ["store", 8.6, 3.5]
    ])
      add(n, 0, H.x + x, H.y + y);
    for (const [n, x, y] of [
      ["ladder", 7.6, 3.5],
      ["far", -5, 5],
      ["mid", 2, 1]
    ])
      add("cellar " + n, 1, H.x + x, H.y + y);
  } else {
    w.entrances.slice(0, 4).forEach((e, i) => add("way in " + i, 0, e.x, e.y));
    for (let L = 0; L < 2; L++) {
      const l = w.levels[L],
        h = (i, q) => {
          const z = Math.sin(i * q + L) * 43758.5453;
          return z - Math.floor(z);
        };
      for (const f of l.Q.crown()) add("crown " + f.n, L, f.A ? f.A.x : f.x, f.A ? f.A.y : f.y);
      for (let i = 0, k = 0; i < 4000 && k < 12; i++) {
        const x = L ? h(i, 12.9898) * 480 : 40 + h(i, 12.9898) * 230,
          y = L ? h(i, 78.233) * 380 : 30 + h(i, 78.233) * 170;
        if (l.dist(x, y) > 0.5) (add(`floor ${L + 1}, ${Math.round(x)} ${Math.round(y)}`, L, x, y), k++);
      }
    }
  }
  const gl = document.getElementById("c").getContext("webgl") || document.getElementById("c").getContext("webgl2"),
    shot = whole => {
      v.light(whole);
      v.draw(12.3, 0);
      const b = new Uint8Array(gl.drawingBufferWidth * gl.drawingBufferHeight * 4);
      gl.readPixels(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight, gl.RGBA, gl.UNSIGNED_BYTE, b);
      return b;
    };
  const at = ([, level, x, y, a]) => {
    Object.assign(me, {
      level,
      x,
      y,
      look: a,
      body: a,
      up: 1,
      lamp: true,
      climb: 0,
      out: false,
      charge: 1,
      torchless: false
    }); // the lesson starts without one
    if (H) H.home = tut && level === 0 ? 1 : 0;
    v.snap();
  };
  at(spots[spots.length - 1]); // not in the house, which only its own light draws
  v.deep(); // the whole light is begun only when asked for where the browser cannot say when it is done
  for (let i = 0; i < 1200 && (shot(true), v.light() !== "whole"); i++) await new Promise(r => setTimeout(r, 50));
  if (v.light() !== "whole") throw new Error("the whole light never came");
  for (const s of spots) {
    at(s);
    shot(false); // the first at a new spot puts its ground on the card
    const a = shot(false),
      k = v.light(),
      b = shot(true),
      z = (sum[k] = sum[k] || { spots: 0, lit: 0, differ: 0, where: [] });
    let n = 0;
    for (let i = 0; i < a.length; i += 4) {
      if (b[i] + b[i + 1] + b[i + 2] > 12) z.lit++;
      if (a[i] !== b[i] || a[i + 1] !== b[i + 1] || a[i + 2] !== b[i + 2]) n++;
    }
    z.spots++;
    z.differ += n;
    if (n) z.where.push(`${s[0]}: ${n}`);
  }
  return sum;
}
(async () => {
  await new Promise(r => server.listen(0, "127.0.0.1", r));
  const b = await chromium.launch();
  let bad = false;
  await Promise.all(
    [false, true].map(async tut => {
      const p = await b.newPage({ viewport: { width: 640, height: 480 } });
      await p.addInitScript(() => {
        const raf = requestAnimationFrame.bind(window);
        window.requestAnimationFrame = f => raf(t => window.__stop || f(t));
      });
      await p.goto(`http://127.0.0.1:${server.address().port}/catacombs/index.html${tut ? "?test=tutorial" : ""}`);
      await p.waitForSelector("#loading.done", { state: "attached", timeout: 90000 });
      if (tut)
        await p.waitForFunction(() => CATACOMBS.state === "play" && CATACOMBS.tutorial.step, null, { timeout: 30000 });
      const sum = await p.evaluate(compare, tut),
        need = ["play"];
      console.log(tut ? "the tutorial" : "the game", JSON.stringify(sum, null, 1));
      if (Object.values(sum).some(z => z.differ) || need.some(k => !sum[k] || !sum[k].lit)) bad = true;
    })
  );
  await b.close();
  server.close();
  console.log(bad ? "NOT the same" : "the small lights draw exactly what the whole one does");
  process.exit(bad ? 1 : 0);
})();
