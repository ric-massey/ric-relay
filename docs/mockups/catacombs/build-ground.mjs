/* Writes ground.html: the true ground of the second and fourth floors, as the game digs it, coloured by kind of
   place (DIRECTION.md, "Different kinds of place"; built 2026-12-02). Unlike the old world map (removed 2026-12-02), which drew the old
   lattice and proposed where people live, this is read straight off `ground.js`'s distance field, so it is what you
   walk. Run it again when the ground changes (about two minutes):
     node docs/mockups/catacombs/build-ground.mjs
   It only reads the game. The page carries its pictures in itself, so it can be sent. */
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import zlib from 'node:zlib';
const require = createRequire(import.meta.url), here = new URL('.', import.meta.url);
const G = require('../../../projects/catacombs/rules/ground.js'), map = require('../../../projects/catacombs/map/map-data.js'), C = require('../../../projects/catacombs/rules/core.js');
const W = C.create(map, { calm: true }), levels = W.levels;
const KIND = {
  lattice: ['#d8cdb4', 'Old tunnels', 'the bent net of tunnels and rooms, as before'],
  galleries: ['#8fc3ea', 'Quarry galleries', 'open ground on square pillars in rows'],
  clumps: ['#efb56f', 'Clumps of rooms', 'tight clusters of rooms, few ways in'],
  raw: ['#c49a86', 'Raw rock', 'low, narrow, twisting, heaps to crawl'],
  cellars: ['#a9dc8f', 'Cellars and crypts', 'a vaulted spine with cells off it'],
  ossuary: ['#ffffff', 'Ossuary', 'narrow corridors in a grid, walls of bones'],
  hagues: ['#b9a6e8', 'Long-wall corridors', 'narrow corridors side by side between dry-stone walls'],
  tubes: ['#5fd0c0', 'Water tubes', 'wide, round, smooth, in long bends'],
  canyons: ['#c8f060', 'Canyons', 'narrow, tightly winding, side ways that pinch out'],
  braids: ['#7fa0ff', 'Braided maze', 'curving ways that split and join again'],
  joints: ['#ff8a6a', 'Crack maze', 'straight narrow rifts crossing like city blocks'],
  wrong: ['#ee6fc8', 'The wrong part', 'rings inside rings, one way between each'],
  way: ['#f4e9a0', "Inspectors' passages", 'dead straight, right across, to steer by'],
  sheet: ['#6f6a62', 'Surveyed ground', 'from the floor above\'s sheet']
};
const hex = s => [1, 3, 5].map(i => parseInt(s.slice(i, i + 2), 16));
function png(w, h, px) {
  const crc = b => { let c, r = 0xffffffff; for (let n = 0; n < b.length; n++) { c = (r ^ b[n]) & 0xff; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; r = (r >>> 8) ^ c; } return (r ^ 0xffffffff) >>> 0; };
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]), c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]); };
  const raw = Buffer.alloc((w * 3 + 1) * h); for (let j = 0; j < h; j++) px.copy(raw, j * (w * 3 + 1) + 1, j * w * 3, (j + 1) * w * 3);
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w, 0); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  return 'data:image/png;base64,' + Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]).toString('base64');
}
function floor(L, res) {
  const l = levels[L], b = G.LEVELS[L].box, w = Math.ceil((b[2] - b[0]) / res), h = Math.ceil((b[3] - b[1]) / res), px = Buffer.alloc(w * h * 3), Q = l.Q, ways = Q.features().filter(f => f.kind === 'way');
  const area = {};
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const x = b[0] + (i + .5) * res, y = b[1] + (j + .5) * res, d = l.dist(x, y), k = (j * w + i) * 3; let c = [24, 22, 20];
    if (d > 0) { let kind = l.known(x, y) ? 'sheet' : L === 3 ? 'lattice' : Q.district(x, y).place; if (kind !== 'sheet' && G.LEVELS[L].ways && ways.some(f => f.sdf(x, y) < .2)) kind = 'way'; area[kind] = (area[kind] || 0) + res * res; c = hex(KIND[kind][0]); if (L === 3) c = [226, 214, 190]; }
    px[k] = c[0]; px[k + 1] = c[1]; px[k + 2] = c[2];
  }
  const P = G.plan(1, L), downs = L ? P.shafts.filter(s => !l.known(s.x, s.y) && !(levels[L + 1] && levels[L + 1].known(s.x, s.y))).map(s => [s.x, s.y]) : [];
  const ups = L === 1 ? levels[0].downs.map(s => [s.x, s.y]) : L === 3 ? G.plan(1, 2).shafts.map(s => [s.x, s.y]) : [];
  const marks = L === 3 ? Q.features().filter(f => f.kind === 'chapel').map((f, n) => ({ x: f.x, y: f.y, t: n ? 'the priest\'s chapel' : 'the Choir\'s chapel' })) : [];
  if (L === 3) marks.push({ x: G.END.x, y: G.END.y, t: 'the end' });
  return { L, b, res, w, h, img: png(w, h, px), area, downs, ups, marks, km: +(G.survey(1, L).metres / 1000).toFixed(1) };
}
const t0 = Date.now(), F = [floor(1, .5), floor(3, .25)];
console.log('drawn in', ((Date.now() - t0) / 1000).toFixed(0), 's;', F.map(f => `floor ${f.L + 1}: ${f.km} km`).join(', '));
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex"><title>Catacombs: the ground of floors 2 and 4</title>
<style>
body{margin:0;background:#141210;color:#e6dccb;font:15px/1.5 Georgia,serif}
main{max-width:1200px;margin:0 auto;padding:24px}
h1{font-weight:normal;font-size:26px;margin:0 0 4px}h2{font-weight:normal;font-size:20px;margin:32px 0 6px}
p{max-width:760px;color:#c9bfae}
.map{position:relative;border:1px solid #3a352f;overflow:auto;max-height:82vh;background:#181614}
.map img{display:block;image-rendering:pixelated;transform-origin:0 0}
.mk{position:absolute;width:12px;height:12px;margin:-6px 0 0 -6px;border-radius:50%;border:2px solid #fff;box-sizing:border-box}
.down{background:#2b6fd6}.up{background:#d64a2b}.lbl{position:absolute;font-size:13px;color:#fff;background:#000a;padding:1px 6px;border-radius:3px;white-space:nowrap;transform:translate(10px,-50%)}
.key{display:flex;flex-wrap:wrap;gap:6px 18px;margin:10px 0}.key span{display:flex;gap:8px;align-items:center}.key i{width:14px;height:14px;display:inline-block;border:1px solid #0006}
.zoom{margin:8px 0}button{background:#2a2520;color:#e6dccb;border:1px solid #4a433a;padding:4px 10px;font:inherit;cursor:pointer}
small{color:#9a907f}
</style></head><body><main>
<h1>The ground of floors 2 and 4</h1>
<p>What the game digs, read straight off the ground it walks on (2026-12-02). Every game now has this same ground,
whatever its seed, so it can be learned. Blue dots are ways down, red dots ways up.</p>
${F.map(f => `<h2>Floor ${f.L + 1}: ${f.L === 1 ? 'the quarry, in kinds of place' : 'underneath, laid out like floor 1'}</h2>
<p>${f.L === 1 ? 'Each district is a kind of place now, and its kind decides its shape first. The wrong part is three small rounds.' : 'Long straight galleries that meet like streets (the first one doubled, like the long one down floor 1), workings on ragged pillars strung along them, rooms off them through doorways, two chapels, and solid rock between. Walls of bone. Nothing on it matches floor 1.'} ${f.km} km of tunnel.</p>
${f.L === 1 ? `<div class="key">${Object.entries(KIND).filter(([k]) => f.area[k]).map(([k, v]) => `<span><i style="background:${v[0]}"></i>${v[1]}: ${v[2]} <small>(${Math.round(f.area[k] / Object.values(f.area).reduce((a, b) => a + b, 0) * 100)}%)</small></span>`).join('')}</div>` : ''}
<div class="zoom"><button data-z="1">Whole floor</button> <button data-z="2">Closer</button> <button data-z="4">Closest</button></div>
<div class="map" data-w="${f.w}" data-h="${f.h}"><div class="in" style="position:relative;width:${f.w}px;height:${f.h}px">
<img src="${f.img}" width="${f.w}" height="${f.h}" alt="The open ground of floor ${f.L + 1}, from above">
${f.downs.map(([x, y]) => `<div class="mk down" data-x="${(x - f.b[0]) / f.res}" data-y="${(y - f.b[1]) / f.res}"></div>`).join('')}
${f.ups.map(([x, y]) => `<div class="mk up" data-x="${(x - f.b[0]) / f.res}" data-y="${(y - f.b[1]) / f.res}"></div>`).join('')}
${f.marks.map(m => `<div class="lbl" data-x="${(m.x - f.b[0]) / f.res}" data-y="${(m.y - f.b[1]) / f.res}">${m.t}</div>`).join('')}
</div></div>`).join('')}
</main><script>
for (const m of document.querySelectorAll('.map')) { const sec = m.previousElementSibling, w = +m.dataset.w, h = +m.dataset.h, img = m.querySelector('img'), inn = m.querySelector('.in');
  const set = z => { const s = z === 1 ? Math.min(1, (m.clientWidth - 2) / w) : z / 2; img.style.width = w * s + 'px'; img.style.height = h * s + 'px'; inn.style.width = w * s + 'px'; inn.style.height = h * s + 'px';
    for (const e of m.querySelectorAll('[data-x]')) { e.style.left = e.dataset.x * s + 'px'; e.style.top = e.dataset.y * s + 'px'; } };
  for (const b of sec.querySelectorAll('button')) b.onclick = () => set(+b.dataset.z); set(1); addEventListener('resize', () => set(1)); }
</script></body></html>`;
writeFileSync(new URL('ground.html', here), html);
console.log('wrote ground.html', (html.length / 1e6).toFixed(1), 'MB');
