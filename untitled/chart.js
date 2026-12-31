"use strict";
/* The map seen from above: M opens it, and a click puts him down there (Ric, 2026-12-30: "you can pres m it upens teh map and you can spawn wherever for now").
   Drawn from the same heights as the land, at whatever size it is looked at, so it needs no picture. No names and no marks but the roads and water that are on the
   ground anyway, and an arrow for where you are: Ric doesn't want climbs or highlines marked. `pick(x, z)` is told where was clicked, in metres; `where()` gives [x, z, yaw]. */
const Chart = (map, box, pick, where) => {
  const canvas = box.querySelector("canvas"), g = canvas.getContext("2d"), [mw, mh] = map.size, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  let mid = [mw / 2, mh / 2], zoom = 1, marks = null, later = 0, picture = null;      // zoom: 1 shows all of it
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
  function put() {                                                         // the last picture, wherever it now belongs, and the arrow
    canvas.width = innerWidth; canvas.height = innerHeight; const s = scale(), at = (x, z) => [innerWidth / 2 + (x - mid[0]) / s, innerHeight / 2 + (z - mid[1]) / s]; if (picture) { const p = at(picture.mid[0] - picture.w / 2, picture.mid[1] - picture.h / 2); g.drawImage(picture.c, p[0], p[1], picture.w / s, picture.h / s); }
    const [x, z, yaw] = where(), p = at(x, z); g.save(); g.translate(clamp(p[0], 12, innerWidth - 12), clamp(p[1], 12, innerHeight - 12)); g.rotate(yaw); g.beginPath(); g.moveTo(0, -12); g.lineTo(8, 9); g.lineTo(0, 4); g.lineTo(-8, 9); g.closePath(); g.fillStyle = "#fff"; g.strokeStyle = "#1a110e"; g.lineWidth = 2; g.stroke(); g.fill(); g.restore();
  }
  const moved = () => { mid = [clamp(mid[0], 0, mw), clamp(mid[1], 0, mh)]; put(); clearTimeout(later); later = setTimeout(() => { if (!box.hidden) paint(1); }, 90); };
  const at = (e) => [mid[0] + (e.clientX - innerWidth / 2) * scale(), mid[1] + (e.clientY - innerHeight / 2) * scale()];
  const closer = (by, e) => { const a = at(e); zoom = clamp(zoom * by, 1, 60); const b = at(e); mid = [mid[0] + a[0] - b[0], mid[1] + a[1] - b[1]]; moved(); };
  const fingers = new Map(); let far = 0, dragged = false;
  canvas.addEventListener("pointerdown", (e) => { if (e.pointerType === "mouse" && e.button) return; try { canvas.setPointerCapture(e.pointerId); } catch { /* it has gone already */ } if (!fingers.size) { dragged = false; far = 0; } fingers.set(e.pointerId, [e.clientX, e.clientY]); if (fingers.size > 1) dragged = true; });
  canvas.addEventListener("pointermove", (e) => {
    const f = fingers.get(e.pointerId); if (!f) return; const dx = e.clientX - f[0], dy = e.clientY - f[1], two = [...fingers.values()], gap = () => Math.hypot(two[0][0] - two[1][0], two[0][1] - two[1][1]), was = two.length > 1 ? gap() : 0;
    f[0] = e.clientX; f[1] = e.clientY; far += Math.hypot(dx, dy); if (far > 7) dragged = true; if (!dragged) return; mid = [mid[0] - (dx * scale()) / two.length, mid[1] - (dy * scale()) / two.length];
    if (was > 10) closer(gap() / was, { clientX: (two[0][0] + two[1][0]) / 2, clientY: (two[0][1] + two[1][1]) / 2 }); else moved();
  });
  canvas.addEventListener("pointerup", (e) => { const had = fingers.delete(e.pointerId); if (!had || fingers.size || dragged) return; const [x, z] = at(e); if (x >= 0 && z >= 0 && x < mw && z < mh) pick(x, z); });
  canvas.addEventListener("pointercancel", (e) => { fingers.delete(e.pointerId); dragged = true; });
  canvas.addEventListener("wheel", (e) => { e.preventDefault(); closer(Math.exp(-clamp(e.deltaY * (e.deltaMode ? 30 : 1), -240, 240) / 420), e); }, { passive: false });
  addEventListener("resize", () => { if (!box.hidden) moved(); });
  return { get open() { return !box.hidden; }, show() { box.hidden = false; fingers.clear(); paint(1); canvas.focus({ preventScroll: true }); }, hide() { box.hidden = true; clearTimeout(later); } };
};
