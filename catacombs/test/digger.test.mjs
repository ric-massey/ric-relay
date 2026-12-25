// Digging the ground off the game's thread (rules/digger.js, 2026-12-04; TODO Bugs, "The game freezes while running
// around"). The page loads the rules as a browser does; a stand-in Worker runs the very text digger.js builds, in a
// context of its own. Every piece it hands over has to be, to the bit, the piece the game would have dug itself; a piece
// made while a gate moved has to be thrown away; and nothing it does may change the world.
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const require = createRequire(import.meta.url), map = require('../map/map-data.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const read = f => readFileSync(new URL('../' + f, import.meta.url), 'utf8');

// a page: the rules loaded as script tags are, with no `module`
const blobs = new Map(); let workers = [];
class FakeWorker {
  constructor(url) {
    const me = this; this.inbox = []; this.outbox = [];
    this.ctx = vm.createContext({ postMessage: (d) => me.outbox.push(d), atob, console, Float32Array, Uint8Array, Int32Array, Set, Map });
    vm.runInContext(blobs.get(url), this.ctx); workers.push(this);
  }
  postMessage(d) { this.inbox.push(JSON.parse(JSON.stringify(d))); }
  pump(n = 1) { for (let k = 0; k < n && this.inbox.length; k++) this.ctx.onmessage({ data: this.inbox.shift() }); while (this.outbox.length) this.onmessage({ data: this.outbox.shift() }); }
}
const page = { atob, console, Date, JSON, Blob: class { constructor(parts) { this.text = parts.join(''); } }, Worker: FakeWorker,
  URL: { createObjectURL: b => { const k = 'blob:' + blobs.size; blobs.set(k, b.text); return k; }, revokeObjectURL() {} } };
page.self = page; vm.createContext(page);
for (const f of ['rules/dmath.js', 'rules/ground.js', 'rules/mobs.js', 'rules/crown.js', 'rules/works.js', 'rules/core.js', 'rules/digger.js']) vm.runInContext(read(f), page, { filename: f });
ok(typeof page.CatacombsGround.source === 'string' && typeof page.CatacombsMath.source === 'string', 'the ground and the maths carry their own text in a browser');

const world = page.Catacombs.create(map, { game: 777 }), dig = page.CatacombsDigger(map, page.Catacombs.RULES), w0 = workers[0];
ok(!!w0, 'a worker is started from that text');
w0.pump(); ok(dig.working, 'it builds the floors and says it is ready');

// put the player on the second floor, and dig round him in the worker
const p = world.join(); world.goDown(p, world.entrances[0].id); const W = world.mobs.ways(1), at = world.settle(world.levels[1], ...W.pts[40]);
Object.assign(p, { level: 1, x: at[0], y: at[1], climb: 0 });
const l = world.levels[1], before = world.save();
let got = 0; const put0 = l.put; l.put = (...a) => { const r = put0(...a); if (r) got++; return r; };
for (let n = 0; n < 40 && l.want(p.x, p.y, 2).length; n++) { dig.frame(world, p, []); w0.pump(3); }
ok(l.want(p.x, p.y, 2).length === 0 && got >= 20, `the worker dug the 25 pieces round him (${got} handed over)`);
ok(world.save() === before, 'and nothing in the world changed');
{ // each one the same as the game's own, to the bit
  const fresh = require('../rules/ground.js').create(map, 1859, require('../rules/core.js').RULES)[1];
  const ci = Math.floor(p.x / l.cell / 96), cj = Math.floor(p.y / l.cell / 96); let same = true;
  for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) { const a = l.piece(ci + i, cj + j), b = fresh.make(ci + i, cj + j);
    for (const k of ['f', 'kind', 'neck']) if (a[k].length !== b[k].length || a[k].some((v, n) => !Object.is(v, b[k][n]))) same = false; }
  ok(same, 'every piece the worker made is the piece the game makes itself');
}
{ // a piece made while a gate moved is thrown away
  const l0 = world.levels.find(x => x.Q && x.Q.features && x.Q.features().some(f => f.gate === 'enfer')), v = l0.version, k = [0, 0];
  l0.gate('enfer', true); ok(l0.version !== v && !l0.put(k[0], k[1], { f: new Float32Array(1), kind: new Uint8Array(1), neck: new Uint8Array(1) }, v), "a piece dug before a gate moved is not taken"); l0.gate('enfer', false);
}
{ // with no worker, the page digs a piece a frame itself, as it did
  const bare = { ...page, Worker: undefined }; bare.self = bare; vm.createContext(bare);
  for (const f of ['rules/dmath.js', 'rules/ground.js', 'rules/digger.js']) vm.runInContext(read(f), bare);
  const d2 = bare.CatacombsDigger(map, {}), w2 = page.Catacombs.create(map, { game: 3 }), q = w2.join(); w2.goDown(q, w2.entrances[0].id);
  Object.assign(q, { level: 1, x: at[0] + 200, y: at[1], climb: 0 }); const n0 = w2.levels[1].made; d2.frame(w2, q, []);
  ok(!d2.working && w2.levels[1].made === n0 + 1, 'with no worker it digs one piece a frame itself');
}
{ // the rules say where somebody is about to appear, and saying it changes nothing
  world.tick(1 / 120, [{}, {}]); const s = world.mobs.soon(p), b2 = world.save(); world.mobs.soon(p);
  ok(Array.isArray(s) && s.length > 0 && s.every(e => e[0] === 1 && Math.hypot(e[1] - p.x, e[2] - p.y) < 260), `the rules name who may soon appear near him (${s.length})`);
  ok(world.save() === b2, 'and asking changes nothing');
}
{ // somebody else off on his own, running about floor 2 while you stand on floor 1 (2026-12-19, TODO Bugs, "Multiplayer can
  // hitch when players split up"): his ground is dug in the worker too. Before, 21 freezes in 20 s, the longest 1.3 s.
  const n0 = workers.length, w = page.Catacombs.create(map, { game: 41 }), dig = page.CatacombsDigger(map, page.Catacombs.RULES), wk = workers[n0];
  wk.pump(); const me = w.join(), him = w.join(); w.goDown(me, w.entrances[0].id); w.goDown(him, w.entrances[0].id);
  const l = w.levels[1], pts = w.mobs.ways(1).pts; let k = 40; const a = w.settle(l, ...pts[k]);
  Object.assign(me, { climb: 0 }); Object.assign(him, { level: 1, x: a[0], y: a[1], climb: 0 });
  let own = 0, worst = 0;
  for (let f = 0; f < 60 * 22; f++) {   // the first five seconds he is landing: the floor is settled then, and that still costs
    if (f > 300) {
      const to = pts[k + 1], d = Math.hypot(to[0] - him.x, to[1] - him.y), go = 3.6 / 60;
      if (d < go * 1.5) k++; else if (d < 12) { him.x += (to[0] - him.x) / d * go; him.y += (to[1] - him.y) / d * go; } else k--;
    }
    const b = l.made, t = performance.now(); w.tick(1 / 120, [{}, {}]); w.tick(1 / 120, [{}, {}]);
    if (f > 300 && l.made > b) { own += l.made - b; worst = Math.max(worst, performance.now() - t); }
    dig.frame(w, me, []); if (f % 6 === 0) wk.pump();   // ten pieces a second, as measured in a browser
  }
  ok(k > 45 && own === 0, `a player running about another floor does not stop your game to dig (${own} pieces dug in the steps${own ? ', the longest ' + Math.round(worst) + ' ms' : ''})`);
}
{ // the order, and five players in five places: a made-up world, so nothing is dug
  const n0 = workers.length, dig = page.CatacombsDigger(map, page.Catacombs.RULES), wk = workers[n0]; wk.pump();
  const lv = () => { const have = new Set(), S = 12; return { have, version: 0, shut: new Set(), around: () => [], put: () => false,
    want(x, y, r) { const o = [], ci = Math.floor(x / S), cj = Math.floor(y / S); for (let q = 0; q <= r; q++) for (let j = -q; j <= q; j++) for (let i = -q; i <= q; i++)
      if (Math.max(Math.abs(i), Math.abs(j)) === q && !have.has((ci + i) + ',' + (cj + j))) o.push([ci + i, cj + j]); return o; } }; };
  const w = { levels: [lv(), lv()], players: [0, 1, 2, 3, 4].map(i => ({ id: i, level: 1, x: 6 + i * 600, y: 6 })) }, order = [];
  w.players.push({ id: 5, level: 1, x: -900, y: 6, gone: true }, { id: 6, level: 0, x: -900, y: 6, out: true });
  for (let n = 0; n < 2000; n++) { dig.frame(w, w.players[0], []); if (!wk.inbox.length) break;
    for (const d of wk.inbox.splice(0)) { w.levels[d.L].have.add(d.ci + ',' + d.cj); order.push(Math.round(d.ci / 50)); wk.onmessage({ data: { L: d.L, ci: d.ci, cj: d.cj, v: 0 } }); } }
  ok(new Set(order.slice(0, 5)).size === 5 && order[0] === 0, 'what is under everybody is dug first, the player drawn before the rest');
  ok(order.slice(0, 125).every(i => i >= 0 && i < 5) && [0, 1, 2, 3, 4].every(i => order.slice(0, 125).filter(v => v === i).length === 25), 'then two pieces out round each of them, before anything further off');
  ok(order.length === 245 && !order.includes(-1), `five in five places ask for ${order.length} pieces and stop, well under the 500 a floor keeps; nobody who has left is dug for`);
  { const d2 = page.CatacombsDigger(map, page.Catacombs.RULES), w2 = workers[workers.length - 1]; w2.pump(); const v = { levels: [lv(), lv()], players: [{ id: 0, level: 0, x: 0, y: 0, out: true }, { id: 1, level: 1, x: 600, y: 6 }] };
    d2.frame(v, v.players[0], []); ok(w2.inbox.length === 3 && w2.inbox.every(d => d.L === 1), 'while you are still up top, the ground is dug for whoever is below'); }
}
if (bad) { console.error(bad + ' failed'); process.exit(1); }
