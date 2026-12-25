/* Catacombs, the page: the loading page (Ric, 2026-12-22: "I want the game to load everything before it shows. And have a
   loading screen for the computers that are taking a sec. And if it's not loading show the reason why"). Before it, the
   title's words came up in dark pencil on black and got their paper a few seconds later, when the last scripts had come.

   `html.loading` hides everything but #loading until the scripts, the pictures of the title and the maps, the lettering
   and the light (the floor shader) are all here. The page itself fades in only after 0.6 s (index.html's own <style>), so
   a quick computer never sees it. The sounds are NOT waited for: 22 MB, and the browser wants a click first; the
   going-in page (loop.js `goingIn`) covers them.

   It loads before everything, page.css included, to see what fails: so it uses nothing from another file while it loads,
   gives the shared scope no names, and `data-scripts` on its tag is how many scripts the game needs after it
   (test/loading.test.mjs counts them). If this file itself never comes, the page is as it was without it. */
(() => {
  "use strict";
  const root = document.documentElement,
    at = id => document.getElementById(id),
    here = document.currentScript,
    TOTAL = +here.dataset.scripts,
    OPTIONAL = /\/(visit|relay-return|effects|account)\.js|\/atlas\/config\.js/, // the game plays without these
    PICTURES = ["sheet.jpg", "floor-1.png", "floor-2.png", "floor-3.png", "floor-4.png"]
      .map(f => "map/" + f)
      .concat(
        "draw/skull-wall.webp",
        "draw/skull-wall-13.webp",
        "draw/red-face.png",
        "draw/red-hand-poses.png",
        "draw/washer-peek.png"
      ),
    FONTS = ["Jacques Francois", "UnifrakturMaguntia", "Reenie Beanie", "Cedarville Cursive", "Nothing You Could Do"],
    SLOW = 8000, // nothing new for this long: say what it is waiting on
    STUCK = 20000; // and for this long: offer a way on
  root.classList.add("loading");
  let scripts = 0,
    pictures = 0,
    fonts = 0,
    light = false,
    built = false, // every script has run and the game is there
    over = false,
    moved = Date.now(),
    shown = 0,
    firstError = null;

  /* what a person would call the file being waited on */
  const called = url =>
    /page\.css/.test(url)
      ? "the page's styles"
      : /\/map\//.test(url)
        ? "the maps"
        : /\/sounds\//.test(url)
          ? "the sound list"
          : /\/draw\/|\/closeups\//.test(url)
            ? "the drawings"
            : /\/page\//.test(url)
              ? "the game's pages"
              : "the rules of the game";
  const now = () => {
    if (!built) {
      const s = [...document.scripts].filter(s => s.src && !OPTIONAL.test(s.src) && s !== here).pop();
      return s ? called(s.src) : "the game";
    }
    return pictures < PICTURES.length ? "the maps" : fonts < FONTS.length ? "the lettering" : "the light";
  };

  /* ---- how far it has got ---- */
  let line = 0;
  function paint() {
    if (over) return;
    const pct = Math.floor(
      60 * Math.min(1, scripts / TOTAL) +
        (20 * pictures) / PICTURES.length +
        (5 * fonts) / FONTS.length +
        (light ? 15 : 0)
    );
    shown = Math.max(shown, Math.min(100, pct));
    if (!line) {
      // the going-in page's pencil line (loop.js), a little uneven
      let r = 91,
        d = "M2 7";
      const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      for (let x = 8; x <= 398; x += 6) d += ` L${x} ${(7 + (rnd() - 0.5) * 2.2 + Math.sin(x / 37) * 0.8).toFixed(2)}`;
      at("ldline").setAttribute("d", d);
      line = at("ldline").getTotalLength() || 400;
      at("ldline").style.strokeDasharray = line;
    }
    at("ldline").style.strokeDashoffset = line * (1 - shown / 100);
    at("ldn").style.left = `min(calc(100% - 52px), ${shown}%)`;
    at("ldn").textContent = shown + "%";
    const still = Date.now() - moved,
      w = now();
    at("ldwait").textContent = "Getting " + w;
    at("ldslow").textContent =
      still < SLOW
        ? ""
        : navigator.onLine === false
          ? "This computer is offline. It will carry on when the internet is back."
          : built && w === "the light"
            ? noCard()
              ? "This browser isn't using the graphics card, so this part is slow. It can take a minute."
              : "The graphics card is still working on it. The first time is the slowest."
            : `Still waiting on ${w}. The internet here is slow, or something is holding it up.`;
    if (still > STUCK) offer(built, w);
    else at("ldacts").hidden = true; // it moved again
  }
  const step = () => {
    moved = Date.now();
    paint();
  };
  /* basics.js looks for a graphics card (`bwFound`); a name there is seen here once it has run */
  const noCard = () => {
    try {
      return bwFound.has("gpu");
    } catch (e) {
      return false;
    }
  };
  /* What going on costs, said beside the button (Ric, 2026-12-22: "It doesn't tell me what would be loosing by going
     on?"). All of it goes on loading behind the title. The light has no Try again: loading the page again starts it over. */
  const COST = {
    "the light": [
      "Go to the title now",
      "You won't lose anything. The light keeps getting ready behind the title, and if it isn't done when you go down, you wait there instead."
    ],
    "the maps": [
      "Go on without them",
      "The game plays the same, but a map you open may be blank until its picture comes."
    ],
    "the lettering": ["Go on without it", "Only the look changes: some words will be in a plain font until it comes."]
  };
  function offer(canGoOn, w) {
    const c = canGoOn && COST[w];
    at("ldacts").hidden = false;
    at("ldagain").hidden = !!c && w === "the light";
    at("ldon").hidden = !c;
    at("ldcost").textContent = c ? c[1] : "";
    if (c) at("ldon").textContent = c[0];
  }

  /* ---- it is not going to load: say why ---- */
  function fail(why, todo = [], detail = "") {
    if (over) return;
    over = true;
    clearInterval(beat);
    root.classList.add("failed");
    at("ldh").textContent = "It didn't load";
    at("ldrule").hidden = true;
    at("ldwait").textContent = why;
    at("ldslow").textContent = "";
    at("ldtodo").replaceChildren(...todo.map(t => Object.assign(document.createElement("li"), { textContent: t })));
    at("ldwhat").textContent = detail;
    offer(false);
    at("ldagain").focus();
  }
  /* A file did not come. The browser only says "error", so ask for it again and for the page itself, and tell the
     difference: offline, the site answering with an error, one file stopped by a blocker, or no way to the site. */
  let asking = false;
  async function lost(url) {
    if (asking || over) return;
    asking = true;
    const file = url
        .replace(/[?#].*/, "")
        .split("/")
        .slice(-2)
        .join("/"),
      detail = "What didn't come: " + file,
      ask = async u => {
        const c = new AbortController(),
          t = setTimeout(() => c.abort(), 8000);
        try {
          return (await fetch(u, { cache: "no-store", signal: c.signal })).status;
        } catch (e) {
          return 0;
        } finally {
          clearTimeout(t);
        }
      };
    if (navigator.onLine === false)
      return fail("This computer is offline.", ["Check the Wi-Fi or the cable, then try again."], detail);
    const [it, page] = await Promise.all([ask(url), ask(location.href.replace(/#.*/, ""))]);
    if (it >= 400)
      return fail(
        `The website didn't have ${called(url)} (error ${it}).`,
        ["The game may be being updated right now. Wait a minute, then try again."],
        detail
      );
    if (it)
      return fail(`The connection dropped while getting ${called(url)}.`, ["It is answering now. Try again."], detail);
    if (page)
      return fail(
        `Something on this computer or its network is blocking ${called(url)}.`,
        [
          "Turn off any ad blocker for this site, then try again.",
          "On a work or school computer, the network's filter may be doing it. Another network, or a phone's, would get past it."
        ],
        detail
      );
    fail(
      "This computer can't reach the website.",
      [
        "Check that another website opens.",
        "If others do, the network here may block this one, or the site is down for a moment."
      ],
      detail
    );
  }
  /* Everything came, and the game still isn't there. */
  function broke() {
    const e = firstError || {},
      says = String(e.message || "no reason given"),
      detail = "What it said: " + says + (e.file ? ` (${e.file})` : "");
    let gl = null;
    try {
      gl = document.createElement("canvas").getContext("webgl");
    } catch (x) {}
    if (!gl) {
      let steps = ["Turn on graphics (hardware) acceleration in this browser's settings, then restart it."];
      try {
        steps = BW.gpu.steps[bwBrowser];
      } catch (x) {}
      return fail(
        "This browser can't draw the game: WebGL, which it draws with, is off or missing.",
        [...steps, "If that doesn't do it, try another browser."],
        detail
      );
    }
    if (/SyntaxError|Unexpected token/.test(says))
      return fail(
        "This browser is too old for the game, or a file came through damaged.",
        ["Update the browser, then try again."],
        detail
      );
    fail(
      "The game stopped while it was starting.",
      [
        "Try again. If it was just updated, this browser may be holding an old piece: hold Shift while you press reload."
      ],
      detail
    );
  }

  /* ---- what comes, and what doesn't ---- */
  const url = t =>
    (t && (t.tagName === "SCRIPT" ? t.src : t.tagName === "LINK" && t.rel === "stylesheet" ? t.href : "")) || "";
  document.addEventListener(
    "load",
    e => {
      const u = url(e.target);
      if (!u || built || e.target === here || e.target.tagName !== "SCRIPT" || OPTIONAL.test(u)) return;
      scripts++;
      if (u.includes("/draw/scraps.js")) paper();
      if (u.includes("/page/tutorial.js")) ran();
      else step();
    },
    true
  );
  document.addEventListener(
    "error",
    e => {
      const u = url(e.target);
      if (u && !OPTIONAL.test(u)) lost(u);
    },
    true
  );
  addEventListener("error", e => {
    // only the game's own: a browser extension's mistakes are not why it didn't load
    if (firstError || !e.message || !String(e.filename).startsWith(location.origin)) return;
    if (OPTIONAL.test(e.filename)) return;
    firstError = { message: e.message, file: e.filename.split("/").pop() + ":" + e.lineno };
  });
  /* nothing under the loading page hears a key or a click */
  for (const t of ["keydown", "keyup", "pointerdown", "mousedown", "touchstart", "click"])
    addEventListener(
      t,
      e => {
        if (root.classList.contains("loading") && !(e.target.closest && e.target.closest("#loading")))
          e.stopImmediatePropagation();
      },
      true
    );
  function paper() {
    if (!self.CatacombsScraps) return;
    at("loading").classList.add("papered");
    self.CatacombsScraps.lay(at("ldscrap"));
  }

  /* the scripts have all run: the pictures were begun at the start, the lettering and the light are asked for here */
  function ran() {
    if (built || over || asking) return;
    if (!self.CATACOMBS) return broke();
    built = true;
    scripts = TOTAL;
    step();
    const got = () => {
      fonts++;
      step();
      done();
    };
    for (const f of FONTS) document.fonts.load(`20px "${f}"`).then(got, got); // one that won't come has a stand-in
    lit();
  }
  /* asked, never waited on (view2d.js `ready`), and by a timer: frames stop in a tab nobody is looking at */
  function lit() {
    if (over) return;
    const v = self.CATACOMBS.view;
    try {
      if (v.ready && !v.ready()) return setTimeout(lit, 60);
    } catch (e) {
      return fail(
        "This computer's graphics card couldn't build the light the game is seen by.",
        ["Update the browser, and the graphics driver if you can.", "Try another browser."],
        "What it said: " + String(e.message || e).slice(0, 200)
      );
    }
    light = true;
    step();
    done();
  }
  const kept = [];
  for (const f of PICTURES) {
    const im = new Image();
    let again = false;
    im.onload = () => {
      pictures++;
      if (f === "map/sheet.jpg") at("loading").classList.add("mapped");
      step();
      done();
    };
    im.onerror = () => {
      if (again) return lost(im.src);
      again = true;
      setTimeout(() => (im.src = f + "?again"), 1500); // one dropped picture is asked for once more by itself
    };
    im.src = f;
    kept.push(im); // held, so the title's and the map's own use of it is at once
  }
  function done(anyway) {
    if (over || !built || (!anyway && (pictures < PICTURES.length || fonts < FONTS.length || !light))) return;
    paint();
    over = true;
    clearInterval(beat);
    root.classList.remove("loading");
    at("loading").classList.add("done");
    setTimeout(() => (at("loading").hidden = true), 500);
    if (self.CatacombsScraps) self.CatacombsScraps.drop(at("title")); // the papers are laid down now it can be seen
  }
  at("ldagain").onclick = () => location.reload();
  at("ldon").onclick = () => done(true);
  const beat = setInterval(paint, 1000);
  paint();
})();
