"use strict";
/* The map seen from above: M opens it, and a click puts him down there (Ric, 2026-12-30: "you can pres m it upens teh map and you can spawn wherever for now").
   Drawn from the same heights as the land, at whatever size it is looked at, so it needs no picture. On it: roads, water, an arrow for where you are, and since
   2026-12-31 tags for real places (Ric: "can we add tags for real places on the maps? places that people base jump, climb, hike that locals would know?"). They come from maps/moab/places.json,
   which tools/places.py writes, and are on this map only, never in the land itself. A click on one starts him at it. `pick(x, z)` is told where was clicked, in metres; `where()` gives [x, z, yaw]. */
const Chart = (map, box, pick, where) => {
  const canvas = box.querySelector("canvas"), g = canvas.getContext("2d"), [mw, mh] = map.size, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let mid = [mw / 2, mh / 2], zoom = 1, marks = null, later = 0, picture = null;      // zoom: 1 shows all of it
  // The tags. What people do at each has its own shape as well as its own color. The first in the list get their names first; the rest show as marks until there is room
  const KINDS = { base: ["BASE jump", "#ff7a6b"], climb: ["Climb", "#ffd34d"], highline: ["Highline", "#d3a5ff"], hike: ["Hike", "#8fe3a0"] }, touch = matchMedia("(pointer:coarse)").matches;
  let places = [], drawn = [], over = null;                                // drawn: where each tag was last put, for clicks
  bring("maps/moab/", "places.json" + VERSION).then((r) => r.json()).then((l) => { places = l; if (!box.hidden) put(); }).catch((e) => console.warn("The place names didn't load. " + e.message));
  function mark(kind, x, y) {
    g.beginPath(); if (kind === "hike") g.arc(x, y, 4.5, 0, 7); else for (const [a, b] of kind === "base" ? [[-6, -5], [6, -5], [0, 6]] : kind === "climb" ? [[-6, 5], [6, 5], [0, -6]] : [[-6, 0], [0, -6], [6, 0], [0, 6]]) g.lineTo(x + a, y + b);
    g.closePath(); g.lineWidth = 3; g.lineJoin = "round"; g.strokeStyle = "#1a110e"; g.stroke(); g.fillStyle = KINDS[kind][1]; g.fill();
  }
  const words = (t, x, y) => { g.lineWidth = 4; g.lineJoin = "round"; g.strokeStyle = "rgba(26,17,14,.9)"; g.strokeText(t, x, y); g.fillStyle = "#fff"; g.fillText(t, x, y); };
  function tags(at) {
    g.font = "600 13px system-ui,-apple-system,'Segoe UI',sans-serif"; g.textBaseline = "middle"; drawn = []; const taken = [], hits = (a, b) => a[0] < b[2] && b[0] < a[2] && a[1] < b[3] && b[1] < a[3];
    for (const t of places) { const [x, y] = at(t.x, t.z); if (x < -9 || y < -9 || x > innerWidth + 9 || y > innerHeight + 9) continue; const w = t.for.length * 13; drawn.push({ t, x, y, w, box: [x - w / 2 - 1, y - 7, x + w / 2 + 1, y + 7] }); }
    for (const d of [...drawn].reverse()) d.t.for.forEach((k, i) => mark(k, d.x + (i - (d.t.for.length - 1) / 2) * 13, d.y));
    for (const d of over ? [...drawn].sort((a, b) => (b.t === over) - (a.t === over)) : drawn) {
      const n = g.measureText(d.t.name).width, l = d.w / 2 + 4, spots = [[d.x + l, d.y], [d.x - l - n, d.y], [d.x - n / 2, d.y + 16], [d.x - n / 2, d.y - 16]].map(([x, y]) => [x - 2, y - 8, x + n + 2, y + 8]);
      const inside = (b) => b[0] >= 0 && b[2] <= innerWidth, b = spots.find((b) => inside(b) && !taken.some((o) => hits(o, b)) && !drawn.some((o) => o !== d && hits(o.box, b))) || (d.t === over && (spots.find(inside) || spots[0]));
      if (b) { taken.push(b); d.name = b; words(d.t.name, b[0] + 2, (b[1] + b[3]) / 2); }
    }
    // the key: down the empty side of a wide window, where it covers no tag, or in a row under the map on a phone
    const all = Object.entries(KINDS), side = (innerWidth - mw / fit()) / 2 > 104, credit = "Roads, water, places: © OpenStreetMap contributors"; g.font = "600 12px system-ui,-apple-system,'Segoe UI',sans-serif"; const wide = side ? 96 : all.reduce((s, [, [n]]) => s + g.measureText(n).width + 30, 4);
    let x = 16, y = innerHeight - (side ? 146 : 104); g.fillStyle = "rgba(28,18,14,.86)"; g.fillRect(8, y - 14, wide, side ? 88 : 46);
    for (const [k, [n]] of all) { mark(k, x + 4, y); g.fillStyle = "#f8eee1"; g.fillText(n, x + 14, y); if (side) y += 20; else x += g.measureText(n).width + 30; }
    g.font = "11px system-ui,-apple-system,'Segoe UI',sans-serif"; if (side) words(credit, innerWidth - g.measureText(credit).width - 10, innerHeight - 14); else { g.fillStyle = "#f8eee1"; g.fillText(credit, 14, y + 20, wide - 12); }
  }
  /** The tag at a point of the page: its mark, or its name. */
  const tagAt = (e) => { const r = touch ? 20 : 11; let best = null, d0 = r; for (const d of drawn) { const far = Math.max(0, Math.abs(e.clientX - d.x) - d.w / 2 + 6), n = Math.hypot(far, e.clientY - d.y); if (n < d0) { d0 = n; best = d.t; } }
    return best || drawn.find((d) => d.name && e.clientX >= d.name[0] && e.clientX <= d.name[2] && e.clientY >= d.name[1] && e.clientY <= d.name[3])?.t || null; };
  const fit = () => Math.max(mw / innerWidth, mh / innerHeight) * 1.04, scale = () => fit() / zoom;      // metres to a pixel of the page
  const load = () => { const c = document.createElement("canvas"); c.width = map.marks.width; c.height = map.marks.height; const k = c.getContext("2d", { willReadFrequently: true }); k.drawImage(map.marks, 0, 0); marks = k.getImageData(0, 0, c.width, c.height); };
  const LOW = [92, 40, 28], RED = [176, 88, 54], PALE = [226, 172, 128];
  function paint(rough) {                                                  // rough: a third the size, while it is being moved
    if (!marks) load(); const w = Math.max(2, Math.round(innerWidth / rough)), h = Math.max(2, Math.round(innerHeight / rough)), s = scale() * rough, x0 = mid[0] - (w / 2) * s, z0 = mid[1] - (h / 2) * s, pic = new ImageData(w, h), d = pic.data, e = Math.max(s, map.info.spacing), row = new Float32Array(w + 1);
    for (let j = 0, q = 0; j < h; j++) {
      const z = z0 + (j + 0.5) * s; if (z < 0 || z >= mh) { q += w * 4; continue; } const mj = Math.min(marks.height - 1, Math.floor((z / mh) * marks.height)) * marks.width;
      for (let i = 0; i < w; i++, q += 4) {
        const x = x0 + (i + 0.5) * s; if (x < 0 || x >= mw) continue; const y = map.height(x, z), gx = (map.height(x + e, z) - y) / e, gz = (map.height(x, z + e) - y) / e, l = 1 / Math.hypot(gx, 1, gz), sun = clamp((gx * 0.55 + 0.62 + gz * 0.55) * l, 0, 1.15);      // lit from the top left, as maps are
        const t = clamp((y - map.low) / (map.high - map.low), 0, 1) ** 0.75, a = t < 0.5 ? LOW : RED, b = t < 0.5 ? RED : PALE, f = (t * 2) % 1, k = 0.42 + sun * 0.92, m = (mj + Math.min(marks.width - 1, Math.floor((x / mw) * marks.width))) * 4, road = Math.min(1, marks.data[m] / 160), wet = Math.min(1, marks.data[m + 2] / 130);
        for (let c = 0; c < 3; c++) { let v = (a[c] + (b[c] - a[c]) * (t === 1 ? 1 : f)) * k; v += ([245, 226, 196][c] - v) * road * 0.55; v += ([62, 104, 118][c] - v) * wet * 0.85; d[q + c] = v; } d[q + 3] = 255;
      }
    }
    const c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").putImageData(pic, 0, 0); picture = { c, mid: [...mid], w: w * s, h: h * s }; put();
  }
  function put() {                                                         // the last picture, wherever it now belongs, the tags and the arrow
    const fine = Math.min(2, devicePixelRatio || 1); canvas.width = innerWidth * fine; canvas.height = innerHeight * fine; g.setTransform(fine, 0, 0, fine, 0, 0); const s = scale(), at = (x, z) => [innerWidth / 2 + (x - mid[0]) / s, innerHeight / 2 + (z - mid[1]) / s]; if (picture) { const p = at(picture.mid[0] - picture.w / 2, picture.mid[1] - picture.h / 2); g.drawImage(picture.c, p[0], p[1], picture.w / s, picture.h / s); }
    tags(at); const [x, z, yaw] = where(), p = at(x, z); g.save(); g.translate(clamp(p[0], 12, innerWidth - 12), clamp(p[1], 12, innerHeight - 12)); g.rotate(yaw); g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fillStyle = "#fff"; g.strokeStyle = "#1a110e"; g.lineWidth = 2; g.stroke(); g.fill(); g.restore();
  }
  const moved = () => { mid = [clamp(mid[0], 0, mw), clamp(mid[1], 0, mh)]; put(); clearTimeout(later); later = setTimeout(() => { if (!box.hidden) paint(1); }, 90); };
  const at = (e) => [mid[0] + (e.clientX - innerWidth / 2) * scale(), mid[1] + (e.clientY - innerHeight / 2) * scale()];
  const closer = (by, e) => { const a = at(e); zoom = clamp(zoom * by, 1, 60); const b = at(e); mid = [mid[0] + a[0] - b[0], mid[1] + a[1] - b[1]]; moved(); };
  const fingers = new Map(); let far = 0, dragged = false;
  canvas.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* it has gone already */ } if (!fingers.size) { dragged = false; far = 0; } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) dragged = true; });
  canvas.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId); if (!f) { const t = e.pointerType === "mouse" ? tagAt(e) : null; if (t !== over) { over = t; canvas.style.cursor = t ? "pointer" : ""; put(); } return; } const dx = e.clientX - f[0], dy = e.clientY - f[1], two = [...fingers.values()], gap = () => Math.hypot(two[0][0] - two[1][0], two[0][1] - two[1][1]), was = two.length > 1 ? gap() : 0;
    f[0] = e.clientX; f[1] = e.clientY; far += Math.hypot(dx, dy); if (far > 7) dragged = true; if (!dragged) return; mid = [mid[0] - (dx * scale()) / two.length, mid[1] - (dy * scale()) / two.length];
    if (was > 10) closer(gap() / was, { clientX: (two[0][0] + two[1][0]) / 2, clientY: (two[0][1] + two[1][1]) / 2 }); else moved();
  });
  canvas.addEventListener("pointerup", (e) => { const had = fingers.delete(e.pointerId); if (!had || fingers.size || dragged) return; const t = tagAt(e), [x, z] = t ? [t.x, t.z] : at(e); if (x >= 0 && z >= 0 && x < mw && z < mh) pick(x, z); });
  canvas.addEventListener("pointercancel", (e) => { fingers.delete(e.pointerId); dragged = true; });
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); closer(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) / 420), e); }, { passive: false });
  addEventListener("resize", () => { if (!box.hidden) moved(); });
  return { get open() { return !box.hidden; }, show() { box.hidden = false; over = null; canvas.style.cursor = ""; fingers.clear(); paint(1); canvas.focus({ preventScroll: true }); }, hide() { box.hidden = true; clearTimeout(later); } };
};
