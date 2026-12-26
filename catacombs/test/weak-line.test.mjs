// A weak line (2026-12-13, Ric: "my brother lags in catacombs ... he was lagging with 5g on his phone"). A host and
// guests over a pretend mobile connection, on a clock of its own: every message takes 40 ms and then some, now and then
// a quarter of a second more; the fast channel loses some and comes out of order; the reliable channel keeps order, so
// one lost packet holds everything behind it while it is sent again. Three things are held here:
//   - smoothing: a page's guest (`smooth`) plays the host's steps out evenly, where one playing them as they come jerks;
//   - a missing step is asked for again on the fast channel (`miss`), and the whole world is never asked for because of
//     a held reliable channel;
//   - seeing yourself ahead costs a slow phone less: the copy is made afresh only now and then, and played on between.
// Every guest still ends exactly as the host.
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const map = require('../map/map-data.js'), C = require('../rules/core.js'), Multi = require('../rules/multi.js');
let bad = 0; const ok = (v, m) => { if (!v) { bad++; console.error('not ok', m); } else console.log('ok', m); };
const gen = seed => () => (seed = seed * 48271 % 2147483647) / 2147483647;
const FRAME = 1000 / 60;
const input = (k, who) => { const a = Math.sin(k / 300 + who * 1.7) * 3; return { mx: Math.cos(a), my: Math.sin(a), look: a, pace: 'walk' }; };

/* The line: `lose` the fast channel's share lost, `resend` the reliable channel's share sent again (300 ms later, with
   everything behind it), `hold(t)` a time the whole reliable channel is stuck, as when the phone changes masts. */
function line(seed, { lose = .15, resend = .03, hold = () => 0, steady = false } = {}) {
  const r = gen(seed), post = []; let lastRel = 0;
  const lat = () => { if (steady) return 30 + r() * 8; const x = r(); return 40 + (x < .7 ? r() * 30 : x < .95 ? 30 + r() * 90 : 120 + r() * 130); };
  return {
    send(now, to, m, rel) {
      const c = JSON.parse(JSON.stringify(m));
      if (rel) { let at = Math.max(lastRel, now + lat() + (r() < resend ? 300 : 0)); at = Math.max(at, now + hold(now)); lastRel = at; post.push([at, to, c]); }
      else if (r() >= lose) post.push([now + lat(), to, c]);
    },
    deliver(now) { post.sort((a, b) => a[0] - b[0]); while (post.length && post[0][0] <= now) { const [, to, m] = post.shift(); to(m); } },
    flush() { post.sort((a, b) => a[0] - b[0]); for (const [, to, m] of post.splice(0)) to(m); }
  };
}

/* One host and the guests given, `secs` long. Each guest: `smooth`, and its own line. `phone`: the host is a phone,
   whose frames now and then run long (`phone()` gives the next frame's length); as page/loop.js does, it steps the world
   by the time that passed, but never more than a tenth of a second or 14 steps a frame, so its world runs behind the
   clock. Otherwise the host steps twice every 60 Hz frame. */
function run(secs, specs, setup, phone) {
  let now = 0, acc = 0, hostLast = 0, hostNext = 0;
  const date = Date.now; Date.now = () => 1e6 + now; // the host answers a `miss` at most every 60 ms of this clock, not the computer's
  const hw = C.create(map, { above: true, game: 61 }); hw.goDown(hw.me, hw.entrances[1].id);
  const H = Multi.host(hw, Multi.actions(hw), (l, m, rel) => l.line.send(now, l.to, m, rel));
  const gs = specs.map((s, n) => {
    const w = C.create(map, { above: true, game: 700 + n }), g = { w, n, s, played: [], syncs: 0, misses: 0 };
    g.link = { to: m => g.G.receive(m), line: s.line };
    g.G = Multi.guest(w, Multi.actions(w), (m, rel) => { if (m.t === 'sync') g.syncs++; if (m.t === 'miss') g.misses++; s.line.send(now, msg => H.receive(g.link, msg), m, rel); },
      { you: () => g.G.act('down', [w.entrances[2 + n].id]) }, { smooth: !!s.smooth });
    H.add(g.link); return g;
  });
  if (setup) setup(gs);
  const frames = secs * 60;
  for (let f = 0; f < frames; f++) {
    now = f * FRAME;
    for (const g of gs) { g.s.line.deliver(now); g.played.push(g.G.pump(now)); if (g.G.pid != null) g.G.input(input(f * 2, g.n + 1), now); if (g.each) g.each(now, f); }
    if (!phone) { for (let t = 0; t < 2; t++) H.tick(input(H.k, 0)); H.flush(); }
    else if (now >= hostNext) {
      acc += Math.min(.1, (now - hostLast) / 1000); hostLast = now;
      let n = 0; while (acc >= 1 / 120 && n++ < 14) { H.tick(input(H.k, 0)); acc -= 1 / 120; }
      if (n >= 14) acc = 0;
      H.flush(); hostNext = now + phone();
    }
  }
  for (let i = 0; i < 400; i++) { now += FRAME; for (const g of gs) { g.s.line.flush(); g.G.pump(now); } }
  Date.now = date;
  return { hw, H, gs };
}
/* How evenly a guest moved: after it settled in, the share of frames that played no step at all (the world stood still
   for a frame, then jumped), and of frames that played six or more (a jump). */
const jerk = g => { const p = g.played.slice(600); return { still: p.filter(n => n === 0).length / p.length, jump: p.filter(n => n >= 6).length / p.length }; };

{ /* 5G: two guests on the same kind of line, one smoothing and one not. */
  const { hw, gs } = run(60, [{ smooth: true, line: line(11) }, { smooth: false, line: line(11) }]);
  const [sm, raw] = gs, a = jerk(sm), b = jerk(raw);
  ok(gs.every(g => g.G.ready && g.w.save() === hw.save()), 'on a 5G line both guests end exactly as the host');
  ok(gs.every(g => g.syncs === 0), `and neither asked for the whole world (${gs.map(g => g.syncs)})`);
  ok(b.still > .1, `played as it comes, the world stands still a frame and jumps on ${(b.still * 100).toFixed(0)}% of frames`);
  ok(a.still < .03 && a.jump < .01, `played out evenly it stands still on ${(a.still * 100).toFixed(1)}% and jumps on ${(a.jump * 100).toFixed(1)}%`);
  ok(sm.G.delay > 20 && sm.G.delay < 300, `held back by what the line needs, ${sm.G.delay.toFixed(0)} ms, never past 300`);
}

{ /* An even line: the smoothing holds back next to nothing. */
  const { hw, gs } = run(20, [{ smooth: true, line: line(12, { lose: 0, resend: 0, steady: true }) }]);
  ok(gs[0].w.save() === hw.save() && gs[0].G.delay < 45, `on a steadier line it holds back only ${gs[0].G.delay.toFixed(0)} ms`);
}

{ /* Changing masts: the reliable channel stuck 1.5 s in every 8, the fast one losing a third. The missing steps are asked
     for again on the fast channel; the whole world never is. */
  const hold = t => (t % 8000 > 4000 && t % 8000 < 5500 ? 5500 - t % 8000 : 0);
  const { hw, gs } = run(40, [{ smooth: true, line: line(13, { lose: .33, hold }) }, { smooth: false, line: line(13, { lose: .33, hold }) }]);
  let longest = 0;
  for (const g of gs) { let run0 = 0; for (const n of g.played.slice(600)) { run0 = n ? 0 : run0 + 1; longest = Math.max(longest, run0); } }
  ok(gs.every(g => g.G.ready && g.w.save() === hw.save()), 'through the held channel every guest ends exactly as the host');
  ok(gs.every(g => g.syncs === 0), `nobody asked for the whole world (${gs.map(g => g.syncs)})`);
  ok(gs.every(g => g.misses > 2), `missing steps were asked for again on the fast channel (${gs.map(g => g.misses)} times)`);
  ok(longest * FRAME < 500, `the longest the world stood still was ${(longest * FRAME).toFixed(0)} ms`);
}

{ /* The host on a phone (2026-12-13, Ric: "when he was playing on his phone and i joined his wasnt bad but mine was"):
     one frame in twenty runs 40-90 ms, one in a hundred 150-250. Its world runs behind the clock, so a guest playing at
     120 steps a second ran out of steps every few frames. Measured instead, the guest plays at the host's own pace. */
  const r = gen(31), phone = () => { const x = r(); return x < .94 ? FRAME : x < .99 ? 40 + r() * 50 : 150 + r() * 100; };
  let sum = 0, cnt = 0;
  const { hw, H, gs } = run(60, [{ smooth: true, line: line(15) }, { smooth: false, line: line(15) }],
    gs => { gs[0].each = (now, f) => { if (f >= 600) { sum += gs[0].G.rate; cnt++; } }; }, phone);
  const [sm, raw] = gs, a = jerk(sm), b = jerk(raw), pace = sum / cnt * 1000;
  ok(gs.every(g => g.G.ready && g.w.save() === hw.save()), 'with the host on a phone both guests end exactly as the host');
  ok(H.k < 60 * 120 * .97 && Math.abs(pace - H.k / 60) < 3, `the host's world ran at ${(H.k / 60).toFixed(1)} steps a second, and the guest measured ${pace.toFixed(1)} on average`);
  ok(a.still < .1 && a.still < b.still / 5 && a.jump < .01, `played at that pace it stands still on ${(a.still * 100).toFixed(1)}% and jumps on ${(a.jump * 100).toFixed(1)}% (as it comes: ${(b.still * 100).toFixed(0)}%)`);
}

{ /* Everybody else through a stall (`coast`): with the host on that phone, a frame that played no step used to show him
     frozen; now he is drawn walking on for up to 0.15 s, and let go of slowly, so he never jumps back. */
  const r = gen(32), phone = () => { const x = r(); return x < .94 ? FRAME : x < .99 ? 40 + r() * 50 : 150 + r() * 100; };
  let frozen = 0, frozenRaw = 0, moving = 0, back = 0, far = 0, prev = null, prevRaw = null;
  const { hw, gs } = run(40, [{ smooth: true, line: line(16) }], gs => {
    gs[0].each = (now, f) => {
      const G = gs[0].G, w = gs[0].w, d = G.coast(now);
      if (f < 600 || G.pid == null) return;
      const h = w.players[0], off = d.find(e => e[0] === 0) || [0, 0, 0], at = { x: h.x + off[1], y: h.y + off[2] }, raw = { x: h.x, y: h.y };
      if (prev && Math.hypot(h.vx, h.vy) > .3) {
        moving++;
        const step = Math.hypot(at.x - prev.x, at.y - prev.y);
        if (step < 1e-4) frozen++;
        if (Math.hypot(raw.x - prevRaw.x, raw.y - prevRaw.y) < 1e-4) frozenRaw++;
        // stepping back: drawn moving against the way the world moved him this frame
        if ((at.x - prev.x) * (raw.x - prevRaw.x) + (at.y - prev.y) * (raw.y - prevRaw.y) < 0) back++;
        far = Math.max(far, Math.hypot(off[1], off[2]));
      }
      prev = at; prevRaw = raw;
    };
  }, phone);
  ok(gs[0].w.save() === hw.save(), 'drawing him on changes nothing: the guest is still exactly the host');
  ok(frozenRaw > moving * .03 && frozen < frozenRaw / 3, `while he walked, he was drawn standing still on ${frozen} frames, against ${frozenRaw} from the world alone (of ${moving})`);
  ok(back === 0, `and never drawn stepping back (${back} frames)`);
  ok(far <= .3, `never drawn more than 30 cm from where the world has him (${(far * 100).toFixed(0)} cm)`);
}

{ /* A slow phone: every step of the copy drawn ahead costs it 0.4 ms (a computer about a tenth of that). The copy is made
     afresh only a few times a second, and played on between, so it never switches itself off, and what is drawn moves
     on as smoothly as when it was made afresh every frame (the old way, which a phone could not afford).
     The phone's time is pretended too (2026-12-25): `predict` weighs its work by performance.now, so here that clock
     moves on only by what the work is said to cost. It used to burn real time, and with the other suites on the same
     computer every step cost more than it was meant to, and this failed now and then with nothing wrong. */
  let spent = 0;
  const real = performance.now, busy = ms => { spent += ms; };
  performance.now = () => spent;
  const ahead = (cost, always) => {
    let loads = 0, made = 0, drawn = 0, prev = null; const jumps = [];
    const make = () => { made++; const w = C.create(map, { above: true, game: 5 }); const tick = w.tick.bind(w), load = w.load.bind(w); w.tick = (...a) => { busy(cost); return tick(...a); }; w.load = s => { loads++; busy(cost * 5); return load(s); }; return w; };
    const { hw, gs } = run(20, [{ smooth: true, line: line(14) }], gs => {
      gs[0].each = (now, f) => {
        if (f < 600) return;
        const G = gs[0].G; if (always) G.every = 0;
        const pose = G.predict(now, make);
        if (!pose) { prev = null; return; }
        drawn++;
        if (prev) jumps.push(Math.hypot(pose.x - prev.x, pose.y - prev.y));
        prev = pose;
      };
    });
    jumps.sort((a, b) => a - b);
    return { G: gs[0].G, same: gs[0].w.save() === hw.save(), drawn, fresh: loads - made, p99: jumps[Math.floor(jumps.length * .99)] };
  };
  const old = ahead(0, true), now = ahead(.4, false);
  performance.now = real;
  ok(now.drawn > 500 && now.G.slowUntil === 0, `drawn ahead on ${now.drawn} frames and never switched off`);
  ok(now.fresh < now.drawn / 3, `made afresh ${now.fresh} times in ${now.drawn} frames (every ${now.G.every.toFixed(0)} ms)`);
  ok(now.p99 <= old.p99 * 1.25 + .005, `and moves on as smoothly as made afresh every frame (99% of frames move under ${now.p99.toFixed(3)} m, against ${old.p99.toFixed(3)})`);
  ok(now.same && old.same, 'and the guest is still exactly the host');
}

if (bad) { console.error(bad + ' failed'); process.exit(1); }
