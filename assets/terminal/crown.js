/* The terminal's trophy: a Catacombs crown hung on the wordmark (Ric, 2026-12-11: "if ur signed in on the terminal then
   it shows the rewards from catacombs. Like the crown will be on the terminal hanging on a letter or something").

   Signed in on the site account (supabase-js's own session, the one catacombs/account.js and /account/ use), the page
   asks the account for the prizes it has kept (`catacombs_prizes`, which only the claims checker writes, so a crown here
   is one nobody wrote in from a browser) and, if there is a King's Crown, sets Ric's ornate front-view crown on the
   left arm of the T in "Terminal", resting on the bar with the bar inside it. Click it and it falls off the page until the next load. Signed out,
   or with no crown, nothing is drawn and nothing changes. Never in the front door's hidden frame (?embed=1).

   Plain HTTP, no SDK (no dependencies in a room's page), the way catacombs/account.js talks to the same project. */
(() => {
  "use strict";
  const cfg = self.CONFIG || {}, URL_ = cfg.SUPABASE_URL, KEY = cfg.SUPABASE_ANON_KEY;
  if (!URL_ || !KEY || typeof fetch !== "function" || self.TERMINAL_EMBED) return;
  const STORE = "sb-" + new URL(URL_).hostname.split(".")[0] + "-auth-token";
  const read = () => { try { const s = JSON.parse(localStorage.getItem(STORE) || "null"); return s && s.access_token && s.user ? s : null; } catch (e) { return null; } };

  /* A session past its hour is refreshed and kept, as account.js does, so the rest of the site sees the new one too. */
  async function session() {
    const s = read(); if (!s) return null;
    if ((s.expires_at || 0) * 1000 - Date.now() > 60000) return s;
    try {
      const r = await fetch(URL_ + "/auth/v1/token?grant_type=refresh_token", { method: "POST", headers: { apikey: KEY, "content-type": "application/json" }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
      if (!r.ok) return null;
      const d = await r.json(); if (!d.expires_at && d.expires_in) d.expires_at = Math.floor(Date.now() / 1000) + d.expires_in;
      try { localStorage.setItem(STORE, JSON.stringify(d)); } catch (e) {}
      return d;
    } catch (e) { return null; }
  }

  /* Every reward Catacombs has that can be shown, and how. Only the King's Crown so far (catacombs/index.html `REWARDS`). */
  const REWARDS = { crown: "The King's Crown" };
  /* The crown is Ric's ornate front view (2026-12-11: "That's not the real one", then, of the crowns there are, the
     "Ornate front view"): docs/mockups/catacombs/crown/ornate-front.png, cut to the crown and made 256 pixels wide for
     the web as assets/terminal/crown-front.png (20 KB; the original is 1 MB). Fetched only for an account that has a
     crown. If the original is changed, remake the copy (docs/agents/terminal.md says how). */
  const PICTURE = "assets/terminal/crown-front.png";
  function picture() {
    return new Promise(res => { const im = new Image(); im.alt = ""; im.decoding = "async"; im.width = 256; im.height = 226; im.onload = () => res(im); im.onerror = () => res(null); im.src = PICTURE; });
  }

  /* Resting on the left arm of the T (Ric, 2026-12-11: "have it hang on the T ... Like on the left side. Have it look
     like it's actually sitting on the T", then "It doesn't look natural"). It sits level on the bar with its weight over
     it, the left side overhanging the end a little. And the bar goes into it: "You can see the bottom back of the crown.
     It's hollow. So the bottom edge is the backside which should be covered by the t. Then the t should be covered by
     the front edge." So the crown is drawn twice, placed alike: all of it behind the letter (.crown-back), and all but
     that hollow underside in front of it (.trophy, the button; the picture's last 20 of 226 rows, under the front band's
     outline, are cut off it). The bar shows across the underside and goes behind the front band.
     Where the bar is comes from the letter itself (`bar`), measured in this browser's font. Clicking it knocks it off:
     "I want it to bounce off and fall off the screen. It won't come back unless you reload the page." So it is a button,
     not a link, and nothing remembers it was knocked off. */
  /* the front band ends and the hollow underside begins 206 rows down the 226 (terminal.html cuts the front copy at
     8.85% from the bottom); remake the picture and that row has to be found again */
  function hang(kept, pic) {
    const h = document.querySelector("h1.wordmark"); if (!h || h.querySelector(".trophy")) return;
    const text = h.textContent;
    /* The first letter gets a box of its own to sit on; the heading still reads "Terminal" to everything else. */
    h.textContent = "";
    const t = document.createElement("span"); t.className = "hook"; t.textContent = text.charAt(0);
    const back = document.createElement("span"); back.className = "crown-back"; back.setAttribute("aria-hidden", "true");
    const b = document.createElement("button"); b.type = "button"; b.className = "trophy";
    const names = kept.map(k => REWARDS[k]).filter(Boolean).join(", ");
    b.setAttribute("aria-label", names + ", won in the Catacombs. Knock it off");
    b.title = names + " · brought up from the Catacombs";
    const front = pic.cloneNode(); pic.setAttribute("aria-hidden", "true"); front.setAttribute("aria-hidden", "true");
    back.appendChild(pic);
    const sw = document.createElement("span"); sw.className = "swing"; sw.appendChild(front); b.appendChild(sw);
    b.addEventListener("click", () => { removeEventListener("resize", again); back.remove(); knock(b, sw); }, { once: true });
    t.append(back, b);
    h.append(t, text.slice(1)); h.classList.add("crowned");
    const again = () => place(t, [back, b]);
    again(); addEventListener("resize", again);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(again);
  }

  /* The T's bar, measured by drawing the letter: its top and bottom (the rows where the ink runs nearly the letter's
     whole width), and its left and right, as distances from the baseline and the letter's start. */
  function bar(cs, ch) {
    const px = parseFloat(cs.fontSize), n = Math.ceil(px * 2), c = document.createElement("canvas"); c.width = c.height = n;
    const g = c.getContext("2d", { willReadFrequently: true }); g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    g.textBaseline = "alphabetic"; g.fillStyle = "#000"; const base = Math.round(px * 1.4); g.fillText(ch, Math.round(px * .3), base);
    const d = g.getImageData(0, 0, n, n).data, run = []; let wide = 0;
    for (let y = 0; y < n; y++) { let a = -1, z = -1; for (let x = 0; x < n; x++) if (d[(y * n + x) * 4 + 3] > 128) { if (a < 0) a = x; z = x; } run.push(a < 0 ? null : [a, z]); if (a >= 0) wide = Math.max(wide, z - a); }
    let top = -1, bottom = -1, l = 0, r = 0;
    for (let y = 0; y < n; y++) { const q = run[y]; if (q && q[1] - q[0] >= wide * .8) { if (top < 0) { top = y; l = q[0]; r = q[1]; } bottom = y; } else if (top >= 0) break; }
    if (top < 0) return null;
    return { top: base - top, bottom: base - bottom - 1, left: l - Math.round(px * .3), right: r + 1 - Math.round(px * .3) };
  }

  /* Hung off the left arm at 50 degrees (Ric, 2026-12-11: "Right bottom side of crown is the most important it needs to
     stay connected on the top of the T. The other part that is important is an unseen point that is the inside of the
     crown. The bottom left can be in the air. The angle should be like 50 degrees"). Turned 50 degrees to the left
     about its bottom-right corner (89% across, 96% down the picture), which sits on the bar's top; the bar's left end
     goes in at the open bottom and stops against the inside, IN (a share of its width) along the bottom from that corner
     and up from it. Those two points set its size and where along the bar it sits; the bottom left hangs in the air.
     Then slid right along the bar by SLIDE of its length (Ric: "move it as far as you can to the right till the t
     sticks out the top"), to where the arm's end just peeks out over the crown's left side; the corner stays on the
     bar's top. Both copies get the same place and turn, so the front band crosses the bar and the hollow back is
     behind it. */
  const CORNER = [228 / 256, 217 / 226], TURN = 50, IN = [.3, .16], SLIDE = .45;
  function place(t, els) {
    const node = t.firstChild, cs = getComputedStyle(t), B = bar(cs, node.textContent); if (!B) return;
    const g = document.createElement("canvas").getContext("2d"); g.font = `${cs.fontWeight} ${cs.fontSize} ${cs.fontFamily}`;
    const m = g.measureText(node.textContent), rg = document.createRange(); rg.setStart(node, 0); rg.setEnd(node, 1);
    const box = rg.getBoundingClientRect(), me = t.getBoundingClientRect(); if (!box.width) return;
    const asc = m.fontBoundingBoxAscent || parseFloat(cs.fontSize) * .8, desc = m.fontBoundingBoxDescent || parseFloat(cs.fontSize) * .2;
    const baseline = box.top + (box.height - asc - desc) / 2 + asc;
    const thick = B.top - B.bottom, barTop = baseline - B.top;
    const c = Math.cos(TURN * Math.PI / 180), sn = Math.sin(TURN * Math.PI / 180);
    /* along the bottom from the corner is (-c, s) on screen, up from the bottom is (-s, -c) */
    const ex = box.left + B.left, ey = barTop + thick / 2;                     // the arm's end, inside the crown
    const w = (thick / 2) / (IN[0] * sn - IN[1] * c), hgt = w * 226 / 256;
    const px = ex + w * (IN[0] * c + IN[1] * sn) + (B.right - B.left) * SLIDE, py = barTop;                 // the bottom-right corner, on the bar's top
    for (const el of els) {
      el.style.width = w + "px";
      el.style.left = (px - w * CORNER[0] - me.left) + "px";
      el.style.top = (py - hgt * CORNER[1] - me.top) + "px";
      el.style.transformOrigin = `${CORNER[0] * 100}% ${CORNER[1] * 100}%`;
      el.style.transform = `rotate(${-TURN}deg)`;
    }
  }

  /* Knocked off: the crown is lifted out of the heading into a layer over the whole page, where it was, at the angle it
     was at, then hops up off the bar, spins away to the left (the side it sits on) and falls out of the bottom of the
     window under gravity, and is gone. With reduced motion it only fades. */
  function knock(b, sw) {
    /* the button's own box before its turn (offsets inside the letter's box), and the turn itself */
    const p = b.offsetParent.getBoundingClientRect(), r = { left: p.left + b.offsetLeft, top: p.top + b.offsetTop, width: b.offsetWidth };
    const m = getComputedStyle(b).transform, img = sw.firstChild;
    const fly = document.createElement("div"); fly.setAttribute("aria-hidden", "true");
    Object.assign(fly.style, { position: "fixed", left: r.left + "px", top: r.top + "px", width: r.width + "px", zIndex: 9999, pointerEvents: "none", transformOrigin: getComputedStyle(b).transformOrigin });
    Object.assign(img.style, { display: "block", width: "100%", height: "auto", filter: getComputedStyle(img).filter });
    fly.appendChild(img); document.body.appendChild(fly);
    b.remove();
    const start = m && m !== "none" ? Math.atan2(+m.split(",")[1], +m.split("(")[1].split(",")[0]) * 180 / Math.PI : 0;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      fly.style.transform = `rotate(${start}deg)`; fly.style.transition = "opacity .4s"; requestAnimationFrame(() => { fly.style.opacity = "0"; });
      setTimeout(() => fly.remove(), 500); return;
    }
    const k = Math.max(.8, r.width / 40), g = 2600 * k;   // in pixels a second; a small crown still hops and drops briskly
    /* worked out from the time since the click, not stepped frame by frame, so a slow or skipped frame never slows it */
    const vx = -(110 + Math.random() * 60) * k, vy = -720 * k, va = -(130 + Math.random() * 80), t0 = performance.now();   // spin halved (Ric, 2026-12-11)
    const step = now => {
      const t = (now - t0) / 1000, x = vx * t, y = vy * t + g * t * t / 2;
      fly.style.transform = `translate(${x}px, ${y}px) rotate(${start + va * t}deg)`;
      if (r.top + y > innerHeight + r.width * 2 || t > 6) { fly.remove(); return; }
      requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  async function look() {
    const s = await session(); if (!s) return;
    try {
      const r = await fetch(URL_ + "/rest/v1/catacombs_prizes?select=prize", { headers: { apikey: KEY, authorization: "Bearer " + s.access_token } });
      if (!r.ok) return;   // not switched on yet (docs/ACCOUNTS.md), or the account service is away: nothing is drawn
      const kept = [...new Set((await r.json() || []).map(x => x.prize))].filter(k => REWARDS[k]);
      if (!kept.includes("crown")) return;
      const pic = await picture(); if (pic) hang(kept, pic);
    } catch (e) {}
  }
  if (document.readyState === "loading") addEventListener("DOMContentLoaded", look); else look();
})();
