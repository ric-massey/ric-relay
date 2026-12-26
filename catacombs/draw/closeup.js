/* The close-ups: what fills the screen when one of them gets you (docs/mockups/catacombs/characters.html, "Close-ups";
   Ric, 2026-12-01: "Use them, with the setting"). The pictures are the mockup's, drawn once ahead of time
   (make-closeups.mjs copies them into closeups/), so a slow phone gets one as fast as a quick one.

   As the mockup says: it is just there, no fade, no border, no light going out first. It fills the screen at once,
   stays about a second, shaking and pressing closer, and ends in black. Nothing flashes. The world does not stop for
   it. A setting: Full, Still picture (one frame, held), or Off. A device that asks for less motion starts on Still.
   Browser only; the rules never call it, they only say "closeup" in their events. */
(function (root) {
  "use strict";
  function Closeups(dir, setting) {
    const M = root.CatacombsCloseupMeta;
    if (!M) return { play() {}, black() {}, lift() {}, load() {} };
    const cv = document.createElement("canvas"),
      x = cv.getContext("2d"),
      pics = {};
    cv.setAttribute("aria-hidden", "true");
    cv.style.cssText =
      "position:fixed;inset:0;width:100vw;height:100vh;z-index:60;background:#000;display:none;image-rendering:pixelated;pointer-events:none";
    document.body.appendChild(cv);
    // which of the three sheets fits this screen best: a phone upright, a computer, a phone on its side
    const shape = () => {
      const a = innerWidth / innerHeight,
        off = s => Math.abs(Math.log(s[0] / s[1] / a));
      let b = 0;
      M.SHAPES.forEach((s, k) => {
        if (off(s) < off(M.SHAPES[b])) b = k;
      });
      return b;
    };
    /* Open the pictures for this screen ahead of time ("opened while the level loads"). */
    function load() {
      const k = shape();
      for (const n in M.d) {
        const key = n + "-" + k;
        if (pics[key]) continue;
        const im = new Image();
        im.src = dir + key + ".webp";
        pics[key] = im;
        if (im.decode) im.decode().catch(() => {});
      }
    }
    function frame(n, k, t, sx, sy) {
      const im = pics[n + "-" + k],
        T = M.t[n],
        [w, h] = M.SHAPES[k];
      if (!im || !im.complete || !im.naturalWidth) return false;
      let f = 0;
      while (f + 1 < T.length && T[f + 1] <= t + 0.004) f++;
      const W = cv.width,
        H = cv.height,
        s = Math.max(W / w, H / h) * (sx || sy ? 1.03 : 1),
        dw = w * s,
        dh = h * s;
      x.imageSmoothingEnabled = false;
      x.fillStyle = "#000";
      x.fillRect(0, 0, W, H);
      x.drawImage(
        im,
        (f % M.COLS) * w,
        Math.floor(f / M.COLS) * h,
        w,
        h,
        Math.round((W - dw) / 2 + sx * s),
        Math.round((H - dh) / 2 + sy * s),
        Math.round(dw),
        Math.round(dh)
      );
      return true;
    }
    let cur = null;
    /* Nothing but black, until the close-up that comes out of it, or `lift`. It waits for the game and not for a clock: a
       slow computer's game runs behind, and the black would lift on nothing. `most` seconds is only in case neither comes. */
    function black(most) {
      if (cur) return;
      cv.width = innerWidth;
      cv.height = innerHeight;
      x.fillStyle = "#000";
      x.fillRect(0, 0, cv.width, cv.height);
      cv.style.display = "block";
      load();
      const mine = (cur = { black: true });
      setTimeout(() => cur === mine && lift(), most * 1000);
    }
    function lift() {
      if (!cur || !cur.black) return;
      cur = null;
      cv.style.display = "none";
    }
    function play(n) {
      const how = setting();
      if (how === "off" || !M.d[n] || (cur && !cur.black)) return;
      const k = shape();
      load();
      cv.width = innerWidth;
      cv.height = innerHeight;
      cv.style.display = "block";
      const mine = (cur = { n }),
        t0 = performance.now(),
        d = M.d[n];
      const end = () => {
        if (cur !== mine) return;
        x.fillStyle = "#000";
        x.fillRect(0, 0, cv.width, cv.height);
        setTimeout(() => {
          if (cur === mine) {
            cur = null;
            cv.style.display = "none";
          }
        }, 600);
      };
      if (how === "still") {
        if (!frame(n, k, 0.3, 0, 0)) {
          cur = null;
          cv.style.display = "none";
          return;
        }
        setTimeout(end, 1000);
        return;
      }
      const step = now => {
        if (cur !== mine) return;
        const t = (now - t0) / 1000;
        if (t >= d) return end();
        // Ric's own pictures (tools/drawn-closeup.py) have their shake in their frames: a second one on top looks choppy
        const a = M.own[n] ? 0 : 9 * Math.exp(-t * 5) + 1.4;
        if (!frame(n, k, t, Math.sin(t * 97) * a, Math.cos(t * 83) * a) && t > 0.2) return end();
        requestAnimationFrame(step);
      };
      requestAnimationFrame(step);
    }
    return {
      play,
      black,
      lift,
      load,
      get dark() {
        return !!(cur && cur.black);
      },
      get playing() {
        return !!cur;
      }
    };
  }
  root.CatacombsCloseups = Closeups;
})(typeof self !== "undefined" ? self : this);
