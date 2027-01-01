// Holds every move he has, as the game shows it, against how far a person's joints go (limits.js), and names the joint, the move and the moment of anything past that.
// node untitled/tools/limits-test.mjs [ground | air | canopy | falls | climb | crack | hands]      `--all` lists everything that is over, not only what is new; `--known` prints it as KNOWN has it, below
import { createRequire } from "node:module"; import { gunzipSync } from "node:zlib"; import { readFileSync } from "node:fs";
const need = createRequire(import.meta.url), P = need("../person.js"), L = need("../limits.js"), Hands = need("../hands.js"), R = need("../ragdoll.js"), body = need("../body.js"), z = gunzipSync(readFileSync(new URL("../person/moves.bin", import.meta.url)));
const MOVES = P.unpack(z.buffer.slice(z.byteOffset, z.byteOffset + z.length)), guy = P.make(MOVES), limits = L.make(guy); let bad = 0; const ok = (is, what) => { console.log((is ? "ok   " : "FAIL ") + what); if (!is) bad++; };
const PARTS = ["hands", "ground", "falls", "air", "canopy", "climb", "crack"], only = process.argv.slice(2).filter((a) => !a.startsWith("--")), learn = process.argv.includes("--known"), all = process.argv.includes("--all"), part = (n) => !only.length || only.includes(n); for (const o of only) if (!PARTS.includes(o)) throw new Error("no part called " + o);

/* What was already past its limit when this was written (2026-12-30), in degrees past, left and right together. They are faults to fix, not permission: a number here may only go down, and anything not here fails. */
/* 2026-12-31: the climbing numbers were taken again with him posed sixty times a second and not ten, which is how he is drawn. The thin cracks and the chimney turned out nearly clean; the offwidth's shoulder had been hidden (34 before that day's work, 38 after). */
const KNOWN = {
  "climbing: offwidth": { "shoulder behind": 1 },
  "climbing: chimney": { "elbow bend": 2 },
  "falling 2.5 m": { "wrist side": 9, "elbow sideways": 2, "ankle up": 2 },
  "falling 6 m": { "wrist side": 8, "hip out": 7, "elbow sideways": 2, "ankle up": 2 },
  "skydive: tucked flip": { "knee sideways": 32, "ankle up": 6 },
  "skydive: rolling": { "knee sideways": 3 },
  "jumping": { "ankle up": 3 },
  "uphill": { "ankle up": 20 },
  "opening: belly": { "elbow sideways": 3, "finger knuckle bend": 2 },      // the elbow: seen 2027-01-01, when the check began to start him on his front; the code from before that day does the same
  "canopy: straight": { "finger knuckle bend": 2 },
  "canopy: turning": { "finger knuckle bend": 2 },
  "canopy: flaring": { "finger knuckle bend": 2 },
  "opening: dive": { "wrist side": 3, "finger knuckle bend": 2 },
  "opening: feet": { "wrist side": 3, "finger knuckle bend": 2 },      // not looked at before 2027-01-01; measured then on the code from before W and S turned him, so it is an old fault
  "opening: back": { "finger knuckle bend": 2 },
  "climbing ledges": { "hip twist": 4 },
};
const SLACK = 4;                                                            // degrees: other changes move a pose a little

const worst = {}, group = (what) => what.replace(/_[lr]/, "").replace(/^(index|middle|ring|pinky) (?=knuckle|middle|end)/, "finger ");
const HURT = { foot: /^(ankle|toes)/, calf: /^knee/, thigh: /^hip/, hand: /^(wrist|forearm)/, lowerarm: /^(elbow|forearm)/, upperarm: /^shoulder/ };      // which joints a broken limb is let off: it is meant to go further
function look(move, t, Q, broken = []) {
  const s = { Q: Array.from({ length: guy.N }, (_, i) => Q.length === guy.N ? Q[i] : [Q[i * 4], Q[i * 4 + 1], Q[i * 4 + 2], Q[i * 4 + 3]]) }, w = (worst[move] ||= {}); w.frames = (w.frames || 0) + 1; w.over ||= {}; const seen = new Set();
  for (const { what, at, past } of limits.over(s)) { if ([...broken].some((b) => what.includes(b.slice(-2)) && HURT[b.slice(0, -2)].test(what))) continue; const k = group(what), o = (w.over[k] ||= { past: 0, n: 0 }); if (!seen.has(k)) o.n++; seen.add(k); if (past > o.past) Object.assign(o, { past, at, what, t }); }
}
function report() {
  for (const move in worst) {
    const { over, frames } = worst[move], known = KNOWN[move] || {}, list = Object.entries(over).sort((a, b) => b[1].past - a[1].past), fresh = list.filter(([k, o]) => o.past > (known[k] ?? -SLACK + 1) + SLACK);
    const tell = ([k, o]) => `${o.what} at ${o.at.toFixed(0)} deg, ${o.past.toFixed(0)} too far, ${o.t.toFixed(2)} s in (${(o.n / frames * 100).toFixed(0)}% of it)`;
    ok(!fresh.length, `${move}: ${list.length ? `${list.length} joints over, ${fresh.length} of them new or worse` : "every joint in range"}${fresh.length ? "\n       " + fresh.map(tell).join("\n       ") : ""}`); if (all && list.length) console.log("     " + list.map(tell).join("\n     "));
  }
}

const block = (a, b) => (x, y, z) => { const p = [x, y, z], q = p.map((v, i) => Math.max(a[i] - v, v - b[i])), out = Math.hypot(...q.map((v) => Math.max(v, 0))); return out > 0 ? -out : -Math.max(...q); }, both = (...f) => (x, y, z) => Math.max(...f.map((g) => g(x, y, z))), flat = (x, y) => -y;
const made = (depth, top = () => 0) => { const m = body.make({ depth, top }, R, P, MOVES); m.surfaceFlight = true; m.wind = null; m.luck = () => 1; for (const w of ["belly", "dive", "back", "feet"]) m.ready[w] = true; return m; };
/** Runs him and looks at him ten times a second. */
const watch = (move, m, seconds, step) => { for (let i = 0; i < seconds * 60; i++) { step(m, i / 60); if (i % 6 === 0 && m.skin) look(move, i / 60, m.skin.Q, m.broken); } return m; };

if (part("hands")) { const h = Hands.make(guy); for (const n in Hands.SHAPES) { const p = guy.at("stand", 0); h.set(p, "_l", n); h.set(p, "_r", n); look("hand: " + n, 0, guy.solve(p).Q); } }
if (part("ground")) {
  const W = body.WALK, F = body.RUN, on = (d = flat) => made(d).place(0, 0, 0, 30), go = (v, turn = 0, jump) => (m, t) => m.step(1 / 60, [Math.sin(t * turn) * v, -Math.cos(t * turn) * v], jump?.(t));
  watch("standing", on(), 4, go(0)); watch("walking", on(), 5, go(W)); watch("running", on(), 5, go(F)); watch("running in circles", on(), 5, go(F, 1.2)); watch("jumping", on(), 4, go(0, 0, (t) => t % 2 < 0.1)); watch("jumping on the run", on(), 4, go(F, 0, (t) => t % 2 > 1.5));
  for (const d of [25, -25]) watch(d > 0 ? "uphill" : "downhill", on((x, y, z) => (-z * Math.tan(d / 57.3) - y) * Math.cos(d / 57.3)), 4, go(W));
}
if (part("falls")) for (const h of [2.5, 6]) for (let k = 0; k < 3; k++) { const m = made(flat).place(0, 0, k, 30); m.p[1] = h; m.origin[1] = h; m.launch([k - 1, 0, 2]); watch(`falling ${h} m`, m, 9, (q) => q.step(1 / 60)); }
const sky = (stood = false) => { const m = made((x, y) => -9000 - y, () => -9000); m.place(0, 0, 0, 5); m.p[1] = 0; if (!stood) { m.grounded = false; m.doing = "air"; } return m; };      // on his front, as from the plane; stood: off an edge, so he falls upright
if (part("air")) {
  const fly = (ahead, side, curl = false, twist = [0, 0]) => (m) => m.step(1 / 60, [side, -ahead], false, 0, [0, 0], curl, twist), W = body.WALK, F = body.RUN, up = () => { const m = sky(); for (let i = 0; i < 180; i++) m.step(1 / 60, [0, 0], false, 0); return m; };
  watch("skydive: still", up(), 5, fly(0, 0)); watch("skydive: forward", up(), 5, fly(W, 0)); watch("skydive: back", up(), 5, fly(-W, 0)); watch("skydive: turning", up(), 5, fly(0, W)); watch("skydive: diving", up(), 5, fly(F, 0)); watch("skydive: tucked flip", up(), 4, fly(W, 0, true)); watch("skydive: rolling", up(), 4, fly(0, 0, false, [0, 1]));
  watch("skydive: front flips", up(), 4, fly(0, 0, false, [0, 0, 1])); watch("skydive: backflips", up(), 4, fly(0, 0, false, [0, 0, -1])); { const lean = (way, hold) => { let t = 0; return (m) => m.step(1 / 60, [0, 0], false, 0, [0, 0], false, [0, 0, (t += 1 / 60) < hold ? way : 0]); }; { const m = sky(true); for (let i = 0; i < 90; i++) m.step(1 / 60, [0, 0], false, 0); watch("skydive: upright", m, 4, fly(0, 0)); } watch("skydive: S to his feet", up(), 5, lean(-1, 0.25)); watch("skydive: and on to his back", up(), 6, lean(-1, 0.55)); }
}
if (part("canopy")) { const m = made(flat).place(0, 0, 0, 0); m.step(1 / 60, [0, 0], true, 0); for (let i = 0; i < 60 && m.doing !== "air"; i++) m.step(1 / 60); for (let i = 0; i < 9; i++) m.step(1 / 60); m.throw(); for (let i = 0; i < 150; i++) m.step(1 / 60); m.grab(); watch("picking up the pilot chute", m, 4, (q) => q.step(1 / 60)); watch("walking with it", m, 3, (q) => q.step(1 / 60, [0, -body.WALK])); m.grab(); watch("putting it away", m, 2, (q) => q.step(1 / 60)); }
if (part("canopy")) { const m = made(flat).place(0, 0, 0, 0); m.byhand = false; m.luck = () => 1; m.canopyAt([0, 25, 0], 0); for (let i = 0; i < 3000 && m.doing === "chute"; i++) m.step(1 / 60, [0, 0], false, 0, m.p[1] < 4 ? [1, 1] : [0, 0]); for (let i = 0; i < 300; i++) m.step(1 / 60); for (let i = 0; i < 900 && m.pilot === "lying"; i++) m.step(1 / 60, [0, 2].map((k) => Math.sign(m.spent.mid[k] - m.p[k]) * Math.min(1, Math.abs(m.spent.mid[k] - m.p[k])))); m.work = true; watch("packing his parachute", m, 32, (q) => q.step(1 / 60)); if (m.spent) throw new Error("he never finished packing it"); }
if (part("canopy")) for (const [way, want] of [["belly", [0, 0]], ["dive", [0, -4]], ["back", [0, 4]], ["feet", [0, 0]]]) {
  const m = sky(way === "feet"); for (let i = 0; i < 150; i++) m.step(1 / 60, want, false, 0); m.throw(); m.step(1 / 60, want, false, 0); ok(m.chute?.way === way, `thrown from his ${way}: ${m.chute?.way}`); watch(`opening: ${way}`, m, 6, (q) => q.step(1 / 60, want, false, 0)); if (way === "belly") { for (let i = 0; i < 180; i++) m.step(1 / 60); watch("canopy: straight", m, 3, (q) => q.step(1 / 60)); watch("canopy: turning", m, 4, (q) => q.step(1 / 60, [0, 0], false, 0, [0, 0.8])); watch("canopy: flaring", m, 3, (q) => q.step(1 / 60, [0, 0], false, 0, [1, 1])); }
}
if (part("climb") || part("crack")) {
  const Climb = need("../climb.js"), Wall = need("../climb-wall.js"), /* posed every picture, as the game does: how fast a wrist or a hip may turn is worked out from one picture to the next */ up = (name, wall, start, wants) => { const c = Climb.make(guy, wall, start); let f = 0; for (const [w, s] of wants) for (let i = 0; i < s * 60; i++, f++) { c.step(1 / 60, w); const Q = c.pose().Q; if (f % 2 === 0 && f > 12) look(name, f / 60, Q); } }, U = { x: 0, z: 1 }, D = { x: 0, z: -1 };
  if (part("climb")) up("climbing ledges", { ...Wall, crack: null, near: (x, z, r) => Wall.near(x, z, r) }, [0, 0.3], [[U, 7], [{ x: 1, z: 0 }, 3], [{ x: -1, z: 0 }, 3], [D, 5]]);
  if (part("crack")) ["finger crack", "fingers to fists", "hand crack", "offwidth", "chimney"].forEach((n, i) => { const c = Wall.cracks[i]; for (const [h, s] of [[2, 1], [6, -1]]) up("climbing: " + n, Wall, [c.x(h) + s * (c.wide(h) / 2 + 0.75), h], [[{ x: -s, z: 0 }, 5], [U, 4], [D, 2]]); });
}
if (learn) for (const m in worst) { const o = Object.entries(worst[m].over).filter(([, v]) => v.past > 1).map(([k, v]) => `${JSON.stringify(k)}: ${Math.ceil(v.past)}`); if (o.length) console.log(`KNOWN  ${JSON.stringify(m)}: { ${o.join(", ")} },`); }
report(); process.exit(bad ? 1 : 0);
