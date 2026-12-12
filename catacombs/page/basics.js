/* Catacombs, the page: The page's basics: $ for an element by id, ?debug's errors on the screen, ?director's record, and the
   stamina bar over your own head.
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
const $ = i => document.getElementById(i);
/* ?debug: anything that goes wrong is shown on the screen, for a phone, where there is no console to read */
const windEl = document.getElementById("wind"),
  windFill = windEl.firstChild;
let windShown = -1;
function windBar(p) {
  const w = p && !p.dead && !p.out && !p.climb && p.wind != null ? p.wind : 1,
    r = Math.round(w * 200) / 200;
  if (r !== windShown) {
    windShown = r;
    windEl.classList.toggle("on", r < 1);
    windFill.style.transform = `scaleX(${r})`;
  }
  if (r < 1 && view.toScreen) {
    const [x, y] = view.toScreen(p.x, p.y - 0.62);
    windEl.style.transform = `translate(${Math.round(x - 15)}px,${Math.round(y - 3)}px)`;
  }
}
const directorLog = /[?&]director\b/.test(location.search) ? (window.catacombsDirector = []) : null;
const oopsEl = /[?&]debug\b/.test(location.search)
  ? document.body.appendChild(
      Object.assign(document.createElement("pre"), {
        style:
          "position:fixed;left:8px;right:8px;top:80px;z-index:99;margin:0;font:12px/1.3 monospace;color:#f88;white-space:pre-wrap;pointer-events:none"
      })
    )
  : null;
let oopsErr = "",
  oopsNow = "";
function oops(e, now) {
  if (!oopsEl) return;
  if (now != null) oopsNow = now;
  else oopsErr = (oopsErr + "\n" + ((e && (e.stack || e.message)) || e)).slice(-1500);
  oopsEl.textContent = oopsNow + oopsErr;
}
addEventListener("error", e => oops(e.error || e.message));
addEventListener("unhandledrejection", e => oops(e.reason));
