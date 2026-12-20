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
/* ---- when the browser is in the way (2026-12-20, Ric: "would a title screen warning only pop up if those things are
   disabled?", "i would put it at the bottom a bit hid", "directions for specific browser for ideal settings"; mockup
   docs/mockups/catacombs/browser-warning.html). One line at the bottom of the title, ONLY for what a page can actually find:
   drawing without a graphics card, connections to other players blocked, the server list not loading (servers.js calls
   `bwarn("rooms")`). Battery and energy saver cannot be found from a page, so they get nothing. Page only. */
const BW = {
  gpu: {
    say: "This browser isn't using the graphics card. How to fix it",
    steps: {
      Chrome: ["Open Settings, then System.", "Turn on “Use graphics acceleration when available”.", "Press Relaunch."],
      Edge: [
        "Open Settings, then System and performance.",
        "Turn on “Use graphics acceleration when available”.",
        "Press Restart."
      ],
      Brave: ["Open Settings, then System.", "Turn on “Use graphics acceleration when available”.", "Press Relaunch."],
      Opera: [
        "Open Settings, then Browser, then System.",
        "Turn on “Use hardware acceleration when available”.",
        "Close Opera and open it again."
      ],
      Firefox: [
        "Open Settings, then General, and scroll to Performance.",
        "Untick “Use recommended performance settings”.",
        "Tick “Use hardware acceleration when available”, then close Firefox and open it again."
      ],
      Safari: [
        "Safari always uses the graphics card.",
        "If it is still slow, turn off Low Power Mode and plug in the charger."
      ]
    }
  },
  rtc: {
    say: "This browser is blocking other players. How to fix it",
    steps: {
      Chrome: [
        "Click the puzzle piece by the address bar.",
        "Turn off anything that blocks WebRTC, like WebRTC Leak Prevent.",
        "In uBlock Origin's settings, untick “Prevent WebRTC from leaking local IP addresses”."
      ],
      Edge: [
        "Open Extensions from the menu.",
        "Turn off anything that blocks WebRTC, like WebRTC Leak Prevent.",
        "In uBlock Origin's settings, untick “Prevent WebRTC from leaking local IP addresses”."
      ],
      Brave: [
        "Open Settings, then Privacy and security.",
        "Set “WebRTC IP handling policy” to Default.",
        "Reload this page."
      ],
      Opera: [
        "Open Settings, then Privacy & security.",
        "Under WebRTC, choose “Default public and private interfaces”.",
        "Reload this page."
      ],
      Firefox: [
        "Type about:config in the address bar and accept the warning.",
        "Search for media.peerconnection.enabled.",
        "Set it to true, then reload this page."
      ],
      Safari: [
        "Open Safari, then Settings, then Extensions.",
        "Turn off any content blocker that blocks WebRTC.",
        "Reload this page."
      ]
    }
  },
  rooms: {
    say: "The servers didn't load. How to fix it",
    steps: {
      Chrome: ["Click your blocker's icon by the address bar.", "Turn it off for ricmassey.com.", "Reload this page."],
      Edge: ["Click your blocker's icon by the address bar.", "Turn it off for ricmassey.com.", "Reload this page."],
      Brave: ["Click the lion by the address bar.", "Turn Shields down for this site.", "The page reloads by itself."],
      Opera: [
        "Click the shield at the end of the address bar.",
        "Turn off blocking for this site.",
        "Reload this page."
      ],
      Firefox: [
        "Click the shield to the left of the address.",
        "Turn off Enhanced Tracking Protection for this site.",
        "The page reloads by itself."
      ],
      Safari: [
        "Open Safari, then Settings for ricmassey.com.",
        "Untick “Enable content blockers”.",
        "Reload this page."
      ]
    }
  }
};
const BW_ORDER = ["gpu", "rtc", "rooms"]; // the worst first: one line at a time
/* which browser this is: Brave says so itself; Edge and Opera put their names in Chrome's string, and Chrome's own string
   says Safari too, so it is asked last */
let bwBrowser = (() => {
  const nav = typeof navigator === "undefined" ? {} : navigator,
    u = nav.userAgent || "";
  if (nav.brave) return "Brave";
  if (/Edg\//.test(u)) return "Edge";
  if (/OPR\//.test(u)) return "Opera";
  if (/Firefox\//.test(u)) return "Firefox";
  if (/Chrome\//.test(u)) return "Chrome";
  if (/Safari\//.test(u)) return "Safari";
  return "Chrome";
})();
const bwFound = new Set();
function bwarn(kind, on = true) {
  if (on) bwFound.add(kind);
  else bwFound.delete(kind);
  const k = BW_ORDER.find(x => bwFound.has(x)),
    box = $("bwarn");
  if (!box) return;
  box.hidden = !k;
  if (!k) return;
  if (box.dataset.k !== k) {
    box.dataset.k = k;
    $("bwsay").textContent = BW[k].say;
    bwSteps();
  }
}
function bwSteps() {
  const k = $("bwarn").dataset.k;
  if (!k) return;
  $("bwsteps").innerHTML = BW[k].steps[bwBrowser].map(s => `<p>${s}</p>`).join("");
  for (const b of $("bwbrs").querySelectorAll("button")) b.setAttribute("aria-pressed", b.textContent === bwBrowser);
}
if ($("bwarn")) {
  // yours first, then the rest in their usual order
  $("bwbrs").innerHTML = [
    bwBrowser,
    ...["Chrome", "Edge", "Firefox", "Safari", "Brave", "Opera"].filter(b => b !== bwBrowser)
  ]
    .map(b => `<li><button type="button">${b}</button></li>`)
    .join("");
  $("bwbrs").onclick = e => {
    if (e.target.tagName === "BUTTON") {
      bwBrowser = e.target.textContent;
      bwSteps();
    }
  };
  const open = o => {
    $("bwhow").hidden = !o;
    $("bwline").setAttribute("aria-expanded", o);
  };
  $("bwline").onclick = () => open($("bwhow").hidden);
  $("bwclose").onclick = () => {
    open(false);
    $("bwline").focus();
  };
  /* a graphics card: WebGL refuses a context that would be slow, or names a software renderer */
  try {
    const c = document.createElement("canvas"),
      gl = c.getContext("webgl", { failIfMajorPerformanceCaveat: true });
    let soft = false;
    if (!gl)
      soft = !!document.createElement("canvas").getContext("webgl"); // WebGL works, but only slowly
    else {
      const d = gl.getExtension("WEBGL_debug_renderer_info"),
        r = d ? String(gl.getParameter(d.UNMASKED_RENDERER_WEBGL)) : "";
      soft = /swiftshader|llvmpipe|softpipe|software|basic render/i.test(r);
      const lose = gl.getExtension("WEBGL_lose_context");
      if (lose) lose.loseContext(); // let the probe's context go: the game's own is the one that matters
    }
    if (soft) bwarn("gpu");
  } catch (e) {}
  /* other players: no RTCPeerConnection, or one that finds no way to be reached in 5 s. It asks the same STUN servers the
     game connects through (kondrite/net.js), because Safari hands a page none of this computer's own addresses unless the
     microphone is allowed, and without them every Safari would be told it was blocking players. */
  if (typeof RTCPeerConnection !== "function") bwarn("rtc");
  else
    try {
      const pc = new RTCPeerConnection({
        iceServers: [{ urls: ["stun:stun.l.google.com:19302", "stun:stun1.l.google.com:19302"] }]
      });
      let got = false;
      pc.onicecandidate = e => {
        if (e.candidate) got = true;
      };
      pc.createDataChannel("x");
      pc.createOffer()
        .then(o => pc.setLocalDescription(o))
        .catch(() => {});
      setTimeout(() => {
        pc.close();
        if (!got) bwarn("rtc");
      }, 5000);
    } catch (e) {
      bwarn("rtc");
    }
}
