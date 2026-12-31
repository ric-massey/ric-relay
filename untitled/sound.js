"use strict";
/* What he hears: the wind, his steps and his landings. Each is made here from noise, or is a recording if there is one (FILES), when the game is first clicked (a browser
   lets a page make no sound before that). hit() is plain numbers, so it can be tested without a page.

   Ric, 2026-12-30: "Do dust and sounds". */
const Sound = (() => {
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  /* Recordings, by name: { files: [in sounds/], loud: 1 }. A name that is not here, or whose files don't come, is made from noise instead, and one that has no made sound is silent.
     dirt, rock, thud: one blow each, several files so that no two alike follow each other. breeze, rush, scuff: loops, for the wind on the ground, the air in freefall and sliding.
     Anything else is played by its name with play(). Nothing is asked for until it is listed here, so there is never a missing file in the console. */
  const FILES = {};
  const dice = (s) => () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

  /** One blow, as samples from -1 to 1. "dirt": a boot in grit, a soft thump and then many small grains. "rock": rubber on stone, a dull tap with a little sand under it. "thud": all of him. */
  function hit(kind, seed, rate) {
    const r = dice(seed * 7919 + kind.length * 131), long = kind === "rock" ? 0.16 : kind === "dirt" ? 0.30 : 0.48, n = Math.round(rate * long), o = new Float32Array(n);
    const thump = (f, much, dies) => { let a = 0; for (let i = 0; i < n; i++) { const t = i / rate; a += 2 * Math.PI * f * (1 + 0.9 * Math.exp(-t * 60)) / rate; o[i] += Math.sin(a) * much * Math.exp(-t / dies) * Math.min(1, t / 0.003); } };
    /** Noise between two pitches, loud as env says. */
    const hiss = (lo, hi, much, env) => { const A = 1 - Math.exp(-2 * Math.PI * hi / rate), C = 1 - Math.exp(-2 * Math.PI * lo / rate); let a = 0, a2 = 0, c = 0; for (let i = 0; i < n; i++) { a += (r() * 2 - 1 - a) * A; a2 += (a - a2) * A; c += (a2 - c) * C; o[i] += (a2 - c) * much * env(i / rate); } };
    const grains = (many, from, to, lo, hi, much) => { for (let g = 0; g < many; g++) { const at = Math.floor((from + (to - from) * r() ** 1.6) * rate), f = lo * (hi / lo) ** r(), len = Math.round(rate * (0.002 + 0.005 * r())), k = much * r() ** 2 * (1 - (at / rate - from) / (to - from) * 0.7), ph = r() * 6.28; for (let i = 0; i < len && at + i < n; i++) o[at + i] += Math.sin(ph + 2 * Math.PI * f * i / rate) * (r() * 0.7 + 0.3) * k * Math.sin(Math.PI * i / len); } };
    if (kind === "dirt") { const roll = 0.07 + 0.03 * r(); thump(62 + 14 * r(), 0.55, 0.030); hiss(260, 1500 + 700 * r(), 2.0, (t) => Math.min(1, t / 0.006) * Math.exp(-t / 0.045) + 0.45 * Math.exp(-(((t - roll) / 0.035) ** 2))); grains(90, 0.004, 0.20, 900, 5200, 0.55); }
    else if (kind === "rip") { let next = 0; hiss(700, 5200, 1.6, (t) => Math.min(1, t / 0.01) * Math.exp(-t / 0.13) * (0.35 + 0.65 * Math.abs(Math.sin(t * 190 + 40 * t * t)))); for (let t = 0.004; t < 0.34; t += 0.004 + 0.010 * r()) { const at = Math.floor(t * rate), k = (0.5 + 0.5 * r()) * (1 - t / 0.36); for (let i = 0; i < 60 && at + i < n; i++) o[at + i] += (r() * 2 - 1) * k * Math.exp(-i / 14) * 1.4; } }      // cloth tearing: a run of small snaps, thread after thread
    else if (kind === "rock") { thump(105 + 25 * r(), 0.55, 0.016); hiss(500, 2100 + 600 * r(), 1.5, (t) => Math.min(1, t / 0.002) * Math.exp(-t / 0.014)); grains(16, 0.004, 0.09, 2200, 6500, 0.28); }
    else { thump(44 + 10 * r(), 1, 0.075); thump(88 + 20 * r(), 0.4, 0.035); hiss(120, 850, 2.0, (t) => Math.min(1, t / 0.005) * Math.exp(-t / 0.07)); grains(70, 0.02, 0.38, 700, 3600, 0.45); }
    let top = 0; for (let i = 0; i < n; i++) { o[i] *= Math.min(1, (n - i) / (rate * 0.03)); top = Math.max(top, Math.abs(o[i])); } for (let i = 0; i < n; i++) o[i] *= 0.9 / top; return o;
  }

  /** How loud the wind is and how high it sounds. air: metres a second going past his ears; over: metres above the ground; gust: 0 to 1 */
  function wind(air, over, gust) {
    const open = clamp(over / 60, 0, 1), light = 0.030 + 0.045 * gust + 0.035 * open, rush = clamp((air - 4) / 51, 0, 1.15);
    return { breeze: 0.25 + 0.45 * gust + 0.3 * open, rush: Math.min(1, rush ** 1.4), low: light + 0.55 * rush ** 1.5, high: 0.004 + 0.010 * gust * (0.5 + open) + 0.26 * rush ** 1.7, pitch: 190 + 170 * gust + 60 * open + 620 * rush, bright: 1100 + 700 * gust + 2600 * rush };
  }

  /** A recorded loop, so that it runs round without a gap: MP3 leaves a little silence at both ends, so they are cut off, and the end is run into the beginning over half a second. */
  function join(d, rate) {
    const cut = Math.round(rate * 0.08), over = Math.min(Math.round(rate * 0.5), (d.length - 2 * cut) >> 2), n = d.length - 2 * cut - over, o = new Float32Array(n);
    for (let i = 0; i < n; i++) { const u = i / over; o[i] = i < over ? d[cut + i] * Math.sqrt(u) + d[cut + n + i] * Math.sqrt(1 - u) : d[cut + i]; } return o;
  }
  /** A recorded blow from where it starts, so that it is heard as his foot comes down. */
  function strike(d, rate) { let top = 0; for (const v of d) top = Math.max(top, Math.abs(v)); let i = 0; while (i < d.length && Math.abs(d[i]) < top * 0.08) i++; return d.slice(Math.max(0, i - Math.round(rate * 0.004))); }

  function make(on = true) {
    const loops = {}; let ctx = null, main, muffle, bank, lo, hi, scuff, slid = 0, off = false; const louds = {}, KINDS = ["dirt", "rock", "thud", "rip"], last = {};
    const to = (p, v, t = 0.12) => p.setTargetAtTime(v, ctx.currentTime, t);
    const start = () => {
      const C = self.AudioContext || self.webkitAudioContext; if (!C) return; ctx = new C(); const R = ctx.sampleRate, buffer = (d) => { const b = ctx.createBuffer(1, d.length, R); b.getChannelData(0).set(d); return b; };
      bank = {}; for (const k of KINDS) bank[k] = [1, 2, 3, 4, 5, 6].map((s) => buffer(hit(k, s, R)));
      const r = dice(77), n = R * 7 | 0, over = R * 0.5 | 0, d = new Float32Array(n + over); let a = 0, b = 0, c = 0; for (let i = 0; i < d.length; i++) { const w = r() * 2 - 1; a = 0.997 * a + w * 0.03; b = 0.963 * b + w * 0.08; c = 0.57 * c + w * 0.3; d[i] = (a + b + c + w * 0.05) * 0.55; }
      const loop = new Float32Array(n); for (let i = 0; i < n; i++) { const u = i / over; loop[i] = i < over ? d[i] * Math.sqrt(u) + d[n + i] * Math.sqrt(1 - u) : d[i]; }      // its end runs into its beginning
      const noise = buffer(loop), press = ctx.createDynamicsCompressor(); main = ctx.createGain(); main.gain.value = 0; muffle = ctx.createBiquadFilter(); muffle.type = "lowpass"; muffle.frequency.value = 18000; muffle.connect(main).connect(press).connect(ctx.destination);
      const band = (type, f, q, rate, from) => { const s = ctx.createBufferSource(), w = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = noise; s.loop = true; s.playbackRate.value = rate; w.type = type; w.frequency.value = f; w.Q.value = q; g.gain.value = 0; s.connect(w).connect(g).connect(muffle); s.start(0, from); return { w, g }; };
      lo = band("lowpass", 240, 0.8, 1, 0); hi = band("bandpass", 1400, 0.5, 1.13, 3); scuff = band("bandpass", 1900, 0.7, 1.4, 1.5);
      for (const [name, { files, loud = 1 }] of Object.entries(FILES)) Promise.all(files.map(async (f) => { const q = await fetch("sounds/" + f); if (!q.ok) throw new Error(f + " " + q.status); return ctx.decodeAudioData(await q.arrayBuffer()); })).then((all) => {
        if (!["breeze", "rush", "scuff"].includes(name)) { bank[name] = KINDS.includes(name) ? all.map((b) => buffer(strike(b.getChannelData(0), b.sampleRate))) : all; louds[name] = loud; return; }
        const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buffer(join(all[0].getChannelData(0), all[0].sampleRate)); s.loop = true; g.gain.value = 0; s.connect(g).connect(muffle); s.start(); loops[name] = { g, loud };
      }).catch((e) => console.warn(`The recording of "${name}" didn't come, so it is made instead:`, e.message));
    };
    const wake = () => { if (!on || off) return; try { if (!ctx) start(); if (ctx && ctx.state !== "running") ctx.resume()?.catch?.(() => {}); if (ctx) to(main.gain, 0.9, 0.3); } catch (e) { console.warn("No sound:", e.message); off = true; } };
    const play = (kind, loud, side = 0, rate = 1) => {
      const b = bank[kind]; if (!b) return false; let i; do i = Math.floor(Math.random() * b.length); while (b.length > 1 && i === last[kind]); last[kind] = i;      // never the same one twice running: that is what makes made steps sound like a machine
      const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = b[i]; s.playbackRate.value = rate * (0.92 + 0.16 * Math.random()); g.gain.value = loud * (louds[kind] ?? 1) * (0.85 + 0.3 * Math.random()); let end = g; if (ctx.createStereoPanner) { end = ctx.createStereoPanner(); end.pan.value = side; g.connect(end); } s.connect(g); end.connect(muffle); s.start(); return true;
    };
    const running = () => ctx && on && ctx.state === "running";
    return {
      wake, get on() { return on; }, get ctx() { return ctx; }, get out() { return main; },
      set(v) { on = v; if (on) wake(); else if (ctx) { to(main.gain, 0, 0.05); setTimeout(() => { if (!on) ctx.suspend(); }, 300); } },
      /** The page is out of sight, or in it again. */
      rest(away) { if (!ctx) return; if (away) ctx.suspend(); else wake(); },
      /** Any sound by its name, so loud, 0 to 1. side: -1 left to 1 right. False if there is no such sound (yet), or sound is off. */
      play(name, loud = 1, { side = 0, rate = 1 } = {}) { return running() ? play(name, loud, side, rate) : false; },
      /** Something from dust.js, on ground so loose, 0 to 1. */
      event(e, loose) {
        if (!running()) return; const h = e.hard, side = e.foot ? 0.12 : -0.12, on_ = (loud, rate, side = 0) => { if (loose > 0.05) play("dirt", loud * Math.sqrt(loose), side, rate); if (loose < 0.95) play("rock", loud * 0.8 * Math.sqrt(1 - loose), side, rate); };
        if (e.kind === "step") on_(0.06 + 0.42 * h, 1.08 - 0.12 * h, side); else if (e.kind === "jump") on_(0.16, 1.1);
        else if (e.kind === "land") { on_(0.22 + 0.4 * h, 0.9); play("thud", 0.12 + 0.5 * h, 0, 1.15); } else { play("thud", 0.2 + 0.7 * h, 0, 1.1 - 0.25 * h); on_(0.1 + 0.3 * h, 0.8); }
      },
      /** Once a frame. o: { air, over, slide: metres a second he slides over the ground, loose, dull: 0 to 1, how far gone he is } */
      frame(t, o) {
        if (!running()) return; const gust = clamp(0.5 + 0.30 * Math.sin(t * 0.23) + 0.22 * Math.sin(t * 0.61 + 1.7) + 0.16 * Math.sin(t * 1.37 + 4) + 0.08 * Math.sin(t * 3.1), 0, 1), w = wind(o.air, o.over, gust);
        const { breeze, rush } = loops, part = clamp((o.air - 4) / 12, 0, 1), made = rush && breeze ? 0 : rush ? 1 - part : breeze ? part : 1;      // a recording takes the place of its share of the made wind
        if (breeze) to(breeze.g.gain, w.breeze * breeze.loud); if (rush) to(rush.g.gain, w.rush * rush.loud);
        to(lo.g.gain, w.low * made); to(lo.w.frequency, w.pitch); to(hi.g.gain, w.high * made); to(hi.w.frequency, w.bright); slid = clamp((o.slide - 0.4) / 5, 0, 1); to(scuff.g.gain, loops.scuff ? 0 : slid * 0.35, 0.05); if (loops.scuff) to(loops.scuff.g.gain, slid * loops.scuff.loud, 0.05); to(scuff.w.frequency, 1300 + 1500 * slid); to(muffle.frequency, 18000 * (320 / 18000) ** clamp(o.dull, 0, 1), 0.15);
      },
    };
  }
  return { make, hit, wind, join, strike, FILES };
})();
if (typeof module === "object") module.exports = Sound;
