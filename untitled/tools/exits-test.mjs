// Static lines, rollovers, horseshoes, the bag lock, and the line that pulls the reserve (exits.js, faults.js, cutaway.js, body.js). Ric, 2026-12-31. node untitled/tools/exits-test.mjs
import { createRequire } from "node:module"; import { readFileSync } from "node:fs"; import { gunzipSync } from "node:zlib";
const need = createRequire(import.meta.url), P = need("../person.js"), B = need("../body.js"), R = need("../ragdoll.js"), X = need("../faults.js"), E = need("../exits.js");
let bad = 0; const ok = (yes, what) => { console.log(`${yes ? "ok  " : "FAIL"} ${what}`); if (!yes) bad++; };
const raw = gunzipSync(readFileSync(new URL("../person/moves.bin", import.meta.url))), moves = P.unpack(raw.buffer.slice(raw.byteOffset, raw.byteOffset + raw.byteLength)), DT = 1 / 60, DROP = -260;
// a flat top to z = 0, and straight down from there. He looks along -z
const cliff = { depth: (x, y, z) => Math.max(DROP - y, Math.min(-y, z)), top: (x, z) => (z > 0 ? 0 : DROP), brush: () => 0 }, flat = { depth: (x, y) => -y, top: () => 0, brush: () => 0 };
const make = (world, kit, luck = 0.99) => { const b = B.make(world, R, P, moves); b.surfaceFlight = true; b.wind = null; b.luck = typeof luck === "function" ? luck : () => luck; for (const k of ["belly", "feet", "dive", "back"]) b.ready[k] = true; b.sky.kit = kit; b.on = true; return b; };
const run = (b, s, each, { want = [0, 0], jump = false, pull = [0, 0] } = {}) => { for (let t = 0; t < s; t += DT) { b.step(DT, want, jump, b.yaw, pull); if (![...b.p, ...b.v].every(Number.isFinite)) throw new Error("not a number: " + b.doing); if (each?.(b, t) === false) return t; } return s; };
const falls = (luck, v = [30, 0, 0]) => { const b = make(flat, "sky", luck); b.place(0, 0, 0); b.p = [0, 2500, 0]; b.origin = [...b.p]; b.v = v; b.grounded = false; b.doing = "air"; return b; };
const stands = (z, luck) => { const b = make(cliff, "base", luck); b.place(0, z, 0); run(b, 2); return b; };
const only = process.argv.slice(2), part = (n, f) => { if (!only.length || only.includes(n)) { console.log(n); f(); } };

part("lock", () => {
  X.force = "baglock"; const b = falls(); run(b, 5); b.throw(); run(b, 7); X.force = null;
  ok(b.chute?.bad && b.chute.fault.kind === "baglock" && b.chute.bag[3] === -2, "the bag is out on its lines, shut"); ok(Math.abs(Math.hypot(...b.v) - X.HELD.baglock) < 3, `he falls at ${Math.hypot(...b.v).toFixed(0)} m/s`); ok(b.chute.pilot[2] > b.chute.bag[2] + 2, "and its pilot chute is above it");
  ok(b.sky.rsl, "the reserve line is hooked up unless he unhooks it"); const y = b.p[1]; b.cut(); run(b, 8); ok(b.chute?.reserve && !b.chute.snag && b.v[1] > -9, `one key: cut away, and the reserve is out, ${(y - b.p[1]).toFixed(0)} m lower after 8 s`);
});
part("line", () => {
  const b = falls(); b.sky.rsl = false; run(b, 5); b.throw(); run(b, 7); b.cut(); run(b, 3); ok(!b.sky.let_.reserve && b.doing === "sky", "unhooked, cutting away leaves the reserve shut"); b.throw(); run(b, 5); ok(b.chute?.reserve, "  and Space pulls it");
  X.force = "tow"; const c = falls(); run(c, 5); c.throw(); run(c, 4); X.force = null; ok(c.pack === "shut", "a pilot chute in tow: the main never leaves the pack"); c.cut(); run(c, 3); ok(!c.sky.let_.reserve, "  so cutting away pulls nothing"); c.throw(); run(c, 5); ok(c.chute?.reserve, "  and Space does");
});
part("horseshoe", () => {
  const starts = (luck) => { X.force = "horseshoe"; const b = falls(); run(b, 5); X.force = null; b.luck = () => luck; return b; };
  const a = starts(0.3); ok(a.chute?.bad && a.chute.fault.kind === "horseshoe", "the main comes out by itself, its pilot chute still in the pouch"); a.throw(); run(a, 8); ok(a.chute && !a.chute.bad && a.v[1] > -9, "he gets the pilot chute out, and it opens");
  const b = starts(0.9); for (let i = 0; i < X.TRIES; i++) { b.throw(); run(b, 1.4); } ok(b.chute.fault.tries === X.TRIES && b.chute.bad, `${X.TRIES} tries and it is still there`); b.cut(); run(b, 1); ok(b.sky.let_.reserve, "cut away, the main pulls the reserve"); ok(b.sky.lost?.on === "pouch", "  though its pilot chute may hold it to him"); run(b, 8); ok(b.doing === "chute" && b.chute.reserve, "  under the reserve");
  const c = starts(0.3); c.cut(); run(c, 1); ok(!c.sky.lost?.on, "or it takes the pilot chute with it, and is gone");
  let n = 0; const N = 2000; let z = 7; const dice = () => (z = (z * 16807) % 2147483647) / 2147483647; for (let i = 0; i < N; i++) if (X.draw(dice, false, 0, true) === "horseshoe") n++; ok(n === 0, "it is never drawn by throwing: only by leaving the plane"); const d = falls(); d.luck = () => 0; run(d, 0.1); const e = falls(0.99); e.leaves(); run(e, 6); ok(!e.chute, "and mostly not then either");
});
part("static", () => {
  const far = stands(6); ok(far.tie() === false && !far.edges(), "no edge, nothing to tie to"); const b = stands(1.2); ok(b.edges()?.line === "free", "near one, there is"); ok(b.tie() === "on", "he ties it"); run(b, 2); ok(b.line && b.cords?.t?.length > 0, "  and it is drawn"); ok(b.tie() === "off" && !b.line, "  and unties it");
  b.tie(); run(b, 2); const y = b.p[1] + 1.394;      // in the air he is placed by his rings, not his soles
  let out = null, tight = null; const watch = (q) => { if (q.chute && out === null) out = y - q.p[1]; if (q.line?.done === "broke" && tight === null) tight = y - q.p[1]; }; run(b, 1, watch, { want: [0, -3.5] }); run(b, 9, watch); ok(out !== null && out > 1 && out < 5, `off the edge, it opens his pack ${out?.toFixed(1)} m down`); ok(b.line?.done === "broke", "  it breaks away when his lines come tight, " + tight?.toFixed(1) + " m down"); ok(b.chute && !b.chute.bad && b.v[1] > -8, "  and he is under his parachute without touching it"); ok(Math.abs(b.line.end[1] - (b.line.edge[1] - E.LINE.cliff + Math.hypot(...b.line.edge.map((v, i) => v - b.line.at[i])))) < 0.3, "  the line hangs down the rock from the lip");
  const p = make(flat, "sky"); p.place(0, 0, 0); p.p = [0, 1500, 0]; p.origin = [...p.p]; p.v = [45, 0, 0]; p.grounded = false; p.doing = "air"; const at = [-0.5, 1501, 0.5]; p.hook(at); p.line.v = [45, 0, 0]; let when = null; run(p, 8, (q, s) => { if (q.line) q.line.at[0] += 45 * DT; if (q.chute && when === null) when = s; }); ok(when !== null && when < 2, `out of the plane: the main is out ${when?.toFixed(2)} s after he leaves`); ok(p.chute?.bare && p.v[1] > -9, "  the line kept its bag, and he is flying it");
});
part("roll", () => {
  const b = stands(0.9); ok(b.roll() === "down", "he lets it down over the edge"); run(b, E.OUTS + E.LOWERS + 3); ok(b.slung?.k >= 1 && b.grounded, "  all the way, still standing there"); ok(b.slung.dir[1] < -0.7, "  it hangs below him"); b.roll(); run(b, E.LIFTS + E.OUTS + 1); ok(!b.slung && b.pack === "shut", "pulled up, it is packed again");
  b.roll(); run(b, E.OUTS + E.LOWERS + 3); const y = b.p[1] + 1.394; run(b, 0.1, null, { jump: true }); ok(b.chute?.rolls, "Space, and he goes over it"); let low = null; const t = run(b, 4, (q) => { if (q.chute && !q.chute.rolls) { low = y - q.p[1]; return false; } }); ok(low !== null && low < 25 && low > 3, `his lines come tight ${low?.toFixed(1)} m down, ${t.toFixed(1)} s after`); run(b, 6); ok(b.chute && !b.chute.bad && b.v[1] > -8, `and he is under it, ${(y - b.p[1]).toFixed(0)} m down after ${(t + 6).toFixed(0)} s`);
  const go = (wind) => { let n = 0, k = 1; const dice = () => (k = (k * 16807) % 2147483647) / 2147483647; for (let i = 0; i < 12; i++) { const q = stands(0.9, dice); q.roll(); run(q, E.OUTS + E.LOWERS + 3); if (wind) { q.wind = [0, -1]; q.windSpeed = wind; } run(q, 0.1, null, { jump: true }); run(q, 4, (r) => !(r.chute && !r.chute.rolls) && r.doing === "chute"); if (q.chute?.fault?.kind === "over") n++; } return n; }; const still = go(null), tail = go(8); ok(still <= 1, `line-overs in still air: ${still} of 12`); ok(tail >= 2, `  with 8 m/s behind him: ${tail} of 12`);
});
part("rim", () => {      // a rim that rounds over, as most here do, walked up to until he is right at the lip (Ric, 2026-12-31: "i walk up to the edge and click r and he doesnt take it out of the pack")
  for (const [R_, stop] of [[1, 0.9], [2, 0.72], [3, 0.72]]) {
    const round = { depth: (x, y, z) => { const dy = y + R_, dz = R_ - z; return dy > 0 && dz > 0 ? R_ - Math.hypot(dy, dz) : Math.max(DROP - y, Math.min(-y, z)); }, top: (x, z) => (z > R_ ? 0 : z > 0 ? Math.sqrt(R_ * R_ - (R_ - z) ** 2) - R_ : DROP), brush: () => 0 };
    const b = make(round, "base"); b.place(0, R_ + 3, 0); run(b, 1); run(b, 20, (q) => q.up[1] > stop, { want: [0, -1] }); run(b, 1); const z = b.p[2];
    ok(b.grounded && b.roll() === "down", `round by ${R_} m, at the lip (${z.toFixed(1)} m in): he lets it down`); run(b, E.OUTS + E.LOWERS + 6); ok(b.slung?.k >= 1, "  all the way"); run(b, 0.1, null, { jump: true }); run(b, 8); ok(b.chute && !b.chute.bad && !b.chute.rolls && b.v[1] > -8, "  and over it he is flying");
  }
  const b = stands(0.9); b.roll(); b.slung.to = [0, 40]; run(b, 7); ok(!b.slung && b.pack === "shut", "if he can't get to the place he gives up, and his pack is shut again");
});
part("hands", () => {      // Ric, 2026-12-31: "Animate his hands". Measured from the skeleton he is drawn with, not from where he was told to put them
  const guy = P.make(moves), lim = need("../limits.js").make(guy), ends = ["_r", "_l"], over = [];
  const bones = (q) => { const Q = Array.from({ length: guy.N }, (_, i) => [...q.skin.Q.slice(i * 4, i * 4 + 4)]); return { Q, H: guy.head.map((h, k) => P.turn(Q[k], h).map((x, a) => x + q.skin.X[k * 3 + a])) }; };
  const b = stands(0.9); b.roll(); let miss = 0, early = false, fast = 0, was = null, held = 0, loose = 0, most = 0, holds = [0, 0], shut = [false, false];
  const look = (q) => {
    const s = bones(q), r = guy.rings(s), f = P.conj(P.about([0, 0, 1], -q.yaw)), c = q.slung, at = ends.map((e) => guy.grip(s, e)); for (const o of lim.over(s)) over.push(o.what);
    if (was) at.forEach((v, i) => { fast = Math.max(fast, Math.hypot(...v.map((x, a) => x - was[i][a])) / DT); }); was = at; if (!c?.hands) return;
    const own = at.map((v) => P.turn(f, v.map((x, a) => x - r[a]))), off = own.map((v, i) => Math.hypot(...v.map((x, a) => x - c.hands.at[i][a]))); if (c.out < 0.3 && q.pack !== "shut") early = true; if (c.out > 0.3 && c.out < 0.34) most = Math.max(most, own[0][1]);
    if (c.k > 0.1 && c.k < 0.9) { held++; if (!c.hands.grip.some((g) => g > 0.9)) loose++; c.hands.grip.forEach((g, i) => { if (g > 0.9 && !shut[i]) holds[i]++; shut[i] = g > 0.9; if (g > 0.9) miss = Math.max(miss, off[i]); }); }
  };
  run(b, E.OUTS + E.LOWERS + 2, look); ok(most > 0.12, `his right hand goes round behind him to the pack, ${(most * 100).toFixed(0)} cm behind his rings`); ok(!early, "  which stays shut until it is there"); ok(holds[0] > 3 && holds[1] > 3, `hand over hand down the lines: ${holds.join(" and ")} holds`); ok(loose === 0 && held > 60, "  and never with neither hand on them"); const down = miss; ok(down < 0.12, `  each is where the line is, to ${(down * 100).toFixed(0)} cm`);
  b.roll(); miss = 0; holds = [0, 0]; loose = 0; run(b, E.LIFTS + E.OUTS + 1, look); ok(holds[0] > 3 && holds[1] > 3 && loose === 0 && miss < 0.12, `and back up the same way: ${holds.join(" and ")} holds, to ${(miss * 100).toFixed(0)} cm`); ok(!b.slung && b.pack === "shut", "  into the pack"); ok(fast < 4, `no hand faster than ${fast.toFixed(1)} m/s`); ok(!over.length, "no joint past a person's " + [...new Set(over)].join());
  const t = stands(1.2); t.tie(); let near = [9, 9]; const bent_ = []; run(t, E.TIES, (q) => { if (!q.line) return; const s = bones(q); for (const o of lim.over(s)) bent_.push(o.what); ends.forEach((e, i) => { const g = guy.grip(s, e), m = [g[0] + q.origin[0], g[2] + q.origin[1], g[1] + q.origin[2]]; near[i] = Math.min(near[i], Math.hypot(...m.map((x, a) => x - q.line.at[a]))); }); }); ok(Math.max(...near) < 0.3, `tying a static line, his hands get down to the rock: ${near.map((v) => (v * 100).toFixed(0)).join(" and ")} cm from the knot`); ok(!bent_.length, "  with no joint past a person's " + [...new Set(bent_)].join());
});
if (bad) { console.log(`${bad} failed`); process.exit(1); } console.log("all good");
