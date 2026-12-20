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
/* `?net` on the address (2026-12-13): the line in numbers, top right, four times a second, so a slow game can be read
   rather than guessed at (multi.js `stats`). Page only: nothing in it is acted or saved. `?fps` opens the same, and both
   show the frames too (2026-12-20): how long a frame takes on this computer and what draws it, so a slow PC can be
   measured rather than guessed at. 16.7 ms is a smooth 60 a second. */
const netEl = /[?&](net|fps)\b/.test(location.search)
  ? document.body.appendChild(
      Object.assign(document.createElement("pre"), {
        style:
          "position:fixed;right:8px;top:8px;z-index:99;margin:0;padding:6px 8px;background:#000c;color:#cfc;font:12px/1.35 monospace;white-space:pre;pointer-events:none"
      })
    )
  : null;
let netT = 0;
const frameMs = [];
const renderer = (() => {
  try {
    const gl = document.createElement("canvas").getContext("webgl"),
      d = gl && gl.getExtension("WEBGL_debug_renderer_info");
    return d ? String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) : "unknown";
  } catch (e) {
    return "unknown";
  }
})();
function netShow(dt) {
  if (!netEl) return;
  frameMs.push(dt * 1000);
  if (frameMs.length > 120) frameMs.shift(); // the last two seconds or so
  if ((netT += dt) < 0.25) return;
  netT = 0;
  const f = [...frameMs].sort((a, b) => a - b),
    frames = `frames     ${f[f.length >> 1].toFixed(1)} ms, slowest ${f[f.length - 1].toFixed(1)} ms\ngraphics   ${renderer}\n`;
  const s = net && net.stats ? net.stats() : { role: "none" },
    r = v => (v == null || isNaN(v) ? "-" : Math.round(v));
  netEl.textContent =
    s.role === "host"
      ? `hosting, ${s.people} in the server\npace       ${r(s.pace)} steps/s of 120`
      : s.role === "guest"
        ? [
            `guest`,
            `host pace  ${r(s.pace)} steps/s of 120`,
            `held back  ${r(s.hold)} ms`,
            `stood still ${(s.still * 100).toFixed(1)}% of frames (last 10 s)`,
            `round trip ${r(s.rtt)} ms`,
            `drawn ahead ${s.off ? "off for now" : "fresh every " + r(s.every) + " ms"}`,
            `asked again ${s.misses}, whole world ${s.syncs}`
          ].join("\n")
        : "not in a server";
  netEl.textContent = frames + netEl.textContent;
}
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
