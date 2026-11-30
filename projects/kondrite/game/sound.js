"use strict";

/* KONDRITE — SOUND
   ─────────────────────────────────────────────────────────────────────────────
   The synthesised sound engine: how loud, which dial, the compressor and the
   limiter. sounds/listen.html lifts this file at load, so its section
   markers are load-bearing.

   One chapter of the game. The chapters share the page's global scope and run
   in the order index.html lists them — see README.md, "Where it lives". */

function audioUnlock() {
  if (!soundEnabled) return null;
  const Audio = window.AudioContext || window.webkitAudioContext;
  if (!Audio) return null;
  if (!audioCtx) {
    audioCtx = new Audio();
    audioMaster = audioCtx.createGain();
    audioMaster.gain.value = MASTER_GAIN * audioVol.master;
    /* A war on screen can put a dozen sounds on one frame. The compressor is
       what keeps that loud rather than painful. */
    if (typeof audioCtx.createDynamicsCompressor === "function") {
      const squash = audioCtx.createDynamicsCompressor();
      squash.threshold.value = -18; squash.ratio.value = 6;
      audioMaster.connect(squash); squash.connect(audioCtx.destination);
    } else {
      audioMaster.connect(audioCtx.destination);
    }
    loadLasers();
    // Off disk a fetch cannot work, as with the lasers; the synth plays instead.
    if (location.protocol !== "file:") loadRecordings("sounds/");
  }
  if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
  return audioCtx;
}

/* ── how loud, and which dial ─────────────────────────────────────────────
   Every sound belongs to one of four channels, each with its own volume in
   SETTINGS → AUDIO under a master. A sound with no place in the world is
   INTERFACE whatever it is — a "hit" that means you cannot afford it is a
   menu noise, not a collision. */
const AUDIO_STORE = "kondrite.audio.v1";
const AUDIO_CHANNELS = [
  { key: "weapons", name: "WEAPONS" },
  { key: "impacts", name: "IMPACTS" },
  // Also the stars and black holes (game/music.js, "the sky's own sounds").
  { key: "ship",    name: "SHIP & SPACE" },
  { key: "ui",      name: "INTERFACE" }
];
const SFX_CHANNEL = {
  laser: "weapons", beam: "weapons", scatter: "weapons", seeker: "weapons",
  lance: "weapons", shot: "weapons",
  hit: "impacts", rock: "impacts", boom: "impacts", tink: "impacts",
  fizz: "impacts", explode: "impacts", hurt: "impacts", shield: "impacts",
  warp: "ship", thrust: "ship", pickup: "ship", alarm: "ship",
  hullzero: "ship", neardeath: "ship", dock: "ship", undock: "ship", fit: "ship", wormhole: "ship",
  start: "ui", win: "ui", lose: "ui", message: "ui", click: "ui", deny: "ui",
  // Recordings only, with nothing made in code underneath (RECORDED_ONLY, below)
  bounce: "impacts", prow: "impacts", towcreak: "ship", grapplemiss: "ship", coil: "ship", nearmiss: "impacts",
  decoyed: "ship", baited: "ship", radio: "ship", radiowarn: "ship", retreat: "ship", stolen: "ship",
  paid: "ui", manifest: "ui", lowsupply: "ship", relief: "ship", wake: "ship", navupdate: "ui",
  cabinet: "ship", partlift: "ui", partset: "ui", savefail: "ui", unplugged: "ui", keyset: "ui",
  keyno: "ui", keytaken: "ui", armwipe: "ui", hullstrain: "ship", scanstatic: "ship", missile: "ship",
  engine: "ship",
  // An industrial or a claw taking a rock apart, and the sky
  crush: "impacts", starhum: "ship", holehum: "ship", gatehum: "ship"
};
const VOLUME_STEPS = [0, 0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1];
// `music` is game/music.js's dial: it has no sound effects on it.
const audioVol = { master: 0.85, weapons: 0.85, impacts: 0.85, ship: 0.85, ui: 0.85,
                   music: 0.6 };
try {
  const saved = JSON.parse(localStorage.getItem(AUDIO_STORE) || "null");
  if (saved && typeof saved === "object") {
    for (const k of Object.keys(audioVol)) {
      if (typeof saved[k] === "number" && saved[k] >= 0 && saved[k] <= 1) audioVol[k] = saved[k];
    }
  }
} catch (_) {}
const MASTER_GAIN = 0.24;
function applyVolume() {
  if (audioMaster) audioMaster.gain.value = soundEnabled ? MASTER_GAIN * audioVol.master : 0;
}
function setVolume(key, v) {
  audioVol[key] = Math.max(0, Math.min(1, v));
  try { localStorage.setItem(AUDIO_STORE, JSON.stringify(audioVol)); } catch (_) {}
  applyVolume();
}

/* ── not annoying ─────────────────────────────────────────────────────────
   What makes game sound grating is rarely one sound. It is the same sound,
   identical, forty times a minute — and five of them landing on one frame.
   So, measured with test/sounds.js rather than asserted:

     · Nothing repeats exactly. Every in-world sound is nudged up to 5% in
       pitch and 15% in level, which is the difference between a machine gun
       and a stuck record. The jingles are left alone: they are tunes.
     · The same sound twice inside 35ms plays once. Six bots on one frame is
       one volley, not a spike six times as loud.
     · Noise is filtered. Raw white noise put over half of every impact's
       energy above 5 kHz, which is hiss, not a hit.
     · The variation has its own generator, so a sound never takes a number
       out of Math.random that the game was going to use. */
let sfxScale = 1, sfxPitch = 1;
let sfxSeed = 0x2f6b66;
const sfxRand = () => {
  sfxSeed = (sfxSeed * 1664525 + 1013904223) >>> 0;
  return sfxSeed / 4294967296;
};
const sfxLast = {};
const SFX_GAP = 0.035;
const SFX_STILL = { neardeath: true, start: true, win: true, lose: true, message: true, fit: true };

/* Every ship sounds like itself. Not a different sound per hull (the same
   gun, the same explosion) but pitched to the size of what made it: a Skiff
   chirps and a Tender booms, the way a small engine and a big one do. Ric,
   2026-11-29: "not crazy different they should fit the ships". `size` is the
   hull's radius against the stock ship's (0.78 to 3.5 today), and the curve
   is gentle: a hull twice the size is about a fifth lower. */
const sizePitch = size => !(size > 0) || size === 1 ? 1
  : Math.max(0.6, Math.min(1.25, Math.pow(size, -0.35)));

/* **A ship's own gun is the same gun every shot.** Ric, 2026-11-29: "gunshots
   from the ship if they are coming from the same ship and they are the normal
   shooting they should stay the same sound". So the main cannon and the beam
   are not nudged shot to shot, and a ship keeps one of the recorded takes for
   as long as it lives — different ships get different takes, so a fight still
   sounds like several guns. The other weapons and every impact still vary:
   what lands is never quite the same twice, and nobody hears it as one thing. */
const SFX_STEADY = { laser: true, beam: true };
const sfxVoices = new WeakMap();          // ship → which take it fires
let sfxVoiceNext = 0;
function voiceOf(who) {
  if (!who || typeof who !== "object") return -1;
  if (!sfxVoices.has(who)) sfxVoices.set(who, sfxVoiceNext++);
  return sfxVoices.get(who);
}
/* How hard, for the few sounds where that varies: a hull on a rock. Set around
   one play by `gameSoundAt` (game/world.js). */
let sfxForce = 1;
let sfxTake = -1;                         // the take this play must use, or -1

function soundOutput(pan, gain) {
  const g = audioCtx.createGain();
  g.gain.value = gain;
  if (typeof audioCtx.createStereoPanner === "function") {
    const p = audioCtx.createStereoPanner();
    p.pan.value = Math.max(-1, Math.min(1, pan || 0));
    g.connect(p); p.connect(audioMaster);
  } else {
    g.connect(audioMaster);
  }
  return g;
}

function soundTone(freq, endFreq, duration, gain, type, pan, delay) {
  if (!audioUnlock()) return;
  gain *= sfxScale;
  if (gain <= 0) return;
  freq *= sfxPitch; endFreq = (endFreq || freq / sfxPitch) * sfxPitch;
  const now = audioCtx.currentTime + (delay || 0);
  const osc = audioCtx.createOscillator();
  const out = soundOutput(pan, gain);
  osc.type = type || "square";
  osc.frequency.setValueAtTime(Math.max(20, freq), now);
  osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration);
  out.gain.setValueAtTime(gain, now);
  out.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  osc.connect(out); osc.start(now); osc.stop(now + duration + 0.02);
}

// `cutoff` is where the hiss stops: a low one is a thud, a high one a crackle.
function soundNoise(duration, gain, pan, cutoff) {
  if (!audioUnlock()) return;
  gain *= sfxScale;
  if (gain <= 0) return;
  if (!audioNoise) {
    audioNoise = audioCtx.createBuffer(1, Math.ceil(audioCtx.sampleRate * 0.45),
                                       audioCtx.sampleRate);
    const data = audioNoise.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
  }
  const now = audioCtx.currentTime;
  const src = audioCtx.createBufferSource();
  const out = soundOutput(pan, gain);
  src.buffer = audioNoise;
  src.playbackRate.value = sfxPitch;
  out.gain.setValueAtTime(gain, now);
  out.gain.exponentialRampToValueAtTime(0.0001, now + duration);
  if (cutoff && typeof audioCtx.createBiquadFilter === "function") {
    const lp = audioCtx.createBiquadFilter();
    lp.type = "lowpass";
    lp.frequency.value = cutoff * sfxPitch;
    lp.Q.value = 0.7;
    src.connect(lp); lp.connect(out);
  } else {
    src.connect(out);
  }
  src.start(now); src.stop(now + duration);
}

/* The guns are recorded sounds rather than oscillators: five .wav files made
   by `sounds/make-lasers.py` (standard library only — run it again to change
   them). One file per kind of gun, so you can hear what just fired at you.

   They are fetched, and a page opened straight off disk cannot fetch — so each
   gun keeps a synthesised voice underneath (`fallback`), and until a file has
   decoded, or if it never does, that is what plays. The game is never silent
   for want of a file. `gain` is matched to the level of the synth voices
   around it, not tuned by listening — change it freely: the cannon fires
   constantly and stays small, the lance fires every few seconds and gets to
   be the loudest thing on screen. */
const LASERS = {
  laser:   { file: "sounds/laser-cannon.wav",  gain: 0.075, fallback: "shot" },
  beam:    { file: "sounds/laser-beam.wav",    gain: 0.07,  fallback: "shot" },
  scatter: { file: "sounds/laser-scatter.wav", gain: 0.085, fallback: "shot" },
  seeker:  { file: "sounds/laser-seeker.wav",  gain: 0.1,   fallback: "shot" },
  lance:   { file: "sounds/laser-lance.wav",   gain: 0.16,  fallback: "hit" }
};
const laserBuffers = {};
let lasersAsked = false;
function loadLasers() {
  if (lasersAsked || typeof fetch !== "function") return;
  lasersAsked = true;
  // Off disk a fetch cannot work and says so in red, once per file. Don't ask.
  if (location.protocol === "file:") return;
  for (const [kind, l] of Object.entries(LASERS)) {
    fetch(l.file)
      .then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
      // The callback form: Safari before 14.1 has no promise from this.
      .then(bytes => new Promise((ok, no) => audioCtx.decodeAudioData(bytes, ok, no)))
      .then(buf => { laserBuffers[kind] = buf; })
      .catch(() => {});
  }
}

/* ── recordings dropped in ─────────────────────────────────────────────────
   Any sound can be a real recording instead: a file in sounds/sfx/ named for
   the sound (`explode.mp3`, `explode-2.wav`), listed in sounds/sounds.js by
   `node sounds/scan.mjs`. Several files for one sound and each play picks one,
   which is the best cure there is for a sound getting old.

   A recording is played at the level of the voice it replaces rather than at
   whatever level it was recorded: every file is scaled to a peak of one when
   it loads, then given REC_GAIN — roughly the loudest the synth voice gets.
   And a sound that plays several times a second is cut off, with a short
   fade, at REC_MAX seconds, so a long recording cannot stack into the drone
   test/sounds.js exists to stop. Until a file has decoded, or if it never
   does, the voice underneath plays, exactly as the lasers do. */
const REC_GAIN = {
  laser: 0.075, beam: 0.07, scatter: 0.085, seeker: 0.1, lance: 0.16,
  shot: 0.05, hit: 0.08, rock: 0.09, boom: 0.12, tink: 0.016, fizz: 0.05,
  // Explosions a step under the synth's: Ric, 2026-11-29, "too much. to arcady".
  explode: 0.15, warp: 0.09, thrust: 0.08, pickup: 0.03, alarm: 0.07,
  hurt: 0.1, shield: 0.06, hullzero: 0.07, neardeath: 0.05, dock: 0.1, undock: 0.08, fit: 0.16, wormhole: 0.13, message: 0.04, click: 0.025, deny: 0.04,
  start: 0.06, win: 0.07, lose: 0.06,
  bounce: 0.13, prow: 0.06, towcreak: 0.09, grapplemiss: 0.06, coil: 0.2, nearmiss: 0.06,
  decoyed: 0.08, baited: 0.06, radio: 0.05, radiowarn: 0.07, retreat: 0.07, stolen: 0.08,
  paid: 0.05, manifest: 0.06, lowsupply: 0.12, relief: 0.07, wake: 0.09, navupdate: 0.05,
  cabinet: 0.09, partlift: 0.04, partset: 0.04, savefail: 0.06, unplugged: 0.08, keyset: 0.04,
  keyno: 0.06, keytaken: 0.05, armwipe: 0.1, hullstrain: 0.16, scanstatic: 0.045, missile: 0.11,
  engine: 0.05, crush: 0.15, starhum: 0.06, holehum: 0.09, gatehum: 0.05
};
/* Everything on the "no sound" list. Ric, 2026-11-29: "do not make sounds. make
   them come from people". These are other people's recordings, credited in
   sounds/CREDITS.md, and there is no synthesised voice to fall back on: with no
   file they are silent. */
const RECORDED_ONLY = new Set([
  "bounce", "prow", "towcreak", "grapplemiss", "coil", "nearmiss", "decoyed",
  "baited", "radio", "radiowarn", "retreat", "stolen", "paid", "manifest",
  "lowsupply", "relief", "wake", "navupdate", "cabinet", "partlift", "partset",
  "savefail", "unplugged", "keyset", "keyno", "keytaken", "armwipe", "hullstrain",
  "scanstatic", "missile", "engine", "crush", "starhum", "holehum", "gatehum"
]);
const REC_MAX = { laser: 0.2, beam: 0.55, shot: 0.2, hit: 0.2, rock: 0.2,
                  tink: 0.12, pickup: 0.2, fizz: 0.2,
                  // Ten seconds of alarm and its fade, which are in the file.
                  neardeath: 13 };
const REC_LONGEST = 4;                    // nothing in the world rings longer than this
const recorded = {};                      // kind → [{ buf, scale }]
let recordingsAsked = false;
function loadRecordings(base) {
  const list = (typeof window !== "undefined" && window.KONDRITE_SOUNDS || {}).sfx;
  if (recordingsAsked || !list || typeof fetch !== "function") return;
  recordingsAsked = true;
  for (const [kind, files] of Object.entries(list)) {
    for (const file of files) {
      fetch(base + file.split("/").map(encodeURIComponent).join("/"))
        .then(r => r.ok ? r.arrayBuffer() : Promise.reject(r.status))
        .then(bytes => new Promise((ok, no) => audioCtx.decodeAudioData(bytes, ok, no)))
        .then(buf => {
          let peak = 0;
          for (let c = 0; c < buf.numberOfChannels; c++) {
            const d = buf.getChannelData(c);
            for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
          }
          if (peak > 0) (recorded[kind] = recorded[kind] || []).push({ buf, scale: 1 / peak, file });
        })
        .catch(() => {});
    }
  }
}

function soundSample(buf, gain, pan, max) {
  gain *= sfxScale;
  if (gain <= 0) return;
  const src = audioCtx.createBufferSource();
  src.buffer = buf;
  src.playbackRate.value = sfxPitch;
  const out = soundOutput(pan, gain);
  src.connect(out);
  const now = audioCtx.currentTime;
  src.start(now);
  if (max && buf.duration / sfxPitch > max) {
    const fade = Math.min(0.04, max / 3);
    out.gain.setValueAtTime(gain, now + max - fade);
    out.gain.linearRampToValueAtTime(0, now + max);
    src.stop(now + max + 0.01);
  }
  return { src, out, gain };
}

/* The one sound long enough to need stopping: the near-death alarm, when you
   mend or die before it is over. Faded, never cut. */
let sfxHeld = null;
function releaseSfx(seconds) {
  if (!sfxHeld || !audioCtx) return;
  const { src, out, gain } = sfxHeld, now = audioCtx.currentTime;
  sfxHeld = null;
  out.gain.cancelScheduledValues(now);
  out.gain.setValueAtTime(gain, now);
  out.gain.linearRampToValueAtTime(0, now + seconds);
  try { src.stop(now + seconds + 0.02); } catch (_) {}
}

/* `where` is false for a sound with no place in the world, which files it
   under INTERFACE whatever kind it is. */
/* A fight is somebody being hit, or something going up, on the screen — not
   the guns, because mining fires them all day. game/music.js reads this to
   know when to play the fighting music. */
const FIGHT_SOUNDS = { hit: true, explode: true, boom: true, alarm: true,
                       hurt: true, shield: true };
let fightHeardAt = -Infinity, fightsHeard = 0;
function playSfx(kind, pan, where, size, who) {
  if (where && FIGHT_SOUNDS[kind] && typeof performance !== "undefined") {
    const t = performance.now();
    fightsHeard = t - fightHeardAt < 6000 ? fightsHeard + 1 : 1;
    fightHeardAt = t;
  }
  /* A `hit` with no place in the world is the game saying no — can't afford
     it, can't build it — not a round on a hull. It has its own sound, or the
     shop answers with a metal clang. */
  if (kind === "hit" && where === false) kind = "deny";
  if (!soundEnabled || !audioUnlock()) return;
  const now = audioCtx.currentTime;
  if (sfxLast[kind] != null && now - sfxLast[kind] < SFX_GAP && now >= sfxLast[kind]) return;
  sfxLast[kind] = now;
  const channel = where === false ? "ui" : (SFX_CHANNEL[kind] || "impacts");
  sfxScale = (audioVol[channel] == null ? 1 : audioVol[channel]) * sfxForce;
  if (sfxScale <= 0) return;
  if (SFX_STILL[kind]) sfxPitch = 1;
  else if (SFX_STEADY[kind] && who) { sfxPitch = sizePitch(size); sfxTake = voiceOf(who); }
  else {
    sfxPitch = (0.95 + sfxRand() * 0.1) * sizePitch(size);
    sfxScale *= 0.85 + sfxRand() * 0.15;
  }
  try { sfxVoice(kind, pan); } finally { sfxScale = 1; sfxPitch = 1; sfxTake = -1; }
}

function sfxVoice(kind, pan) {
  const takes = recorded[kind];
  if (takes && takes.length) {
    const take = takes[(sfxTake >= 0 ? sfxTake : Math.floor(sfxRand() * takes.length)) % takes.length];
    const played = soundSample(take.buf, (REC_GAIN[kind] || 0.08) * take.scale, pan,
                REC_MAX[kind] || (SFX_STILL[kind] ? 0 : REC_LONGEST));
    if (kind === "neardeath" && played) {
      sfxHeld = played;
      played.src.onended = () => { if (sfxHeld === played) sfxHeld = null; };
    }
    return;
  }
  if (RECORDED_ONLY.has(kind)) return;
  const laser = LASERS[kind];
  if (laser) {
    if (laserBuffers[kind]) { soundSample(laserBuffers[kind], laser.gain, pan); return; }
    kind = laser.fallback;
  }
  if (kind === "shot") soundTone(210, 75, 0.07, 0.05, "square", pan);
  else if (kind === "hit") {
    soundNoise(0.09, 0.05, pan, 3400); soundTone(180, 90, 0.11, 0.045, "triangle", pan);
  } else if (kind === "rock") {
    // Mining: the commonest sound in Survey. A dull crunch, not a hiss.
    soundNoise(0.12, 0.055, pan, 2600); soundTone(150, 72, 0.13, 0.04, "triangle", pan);
  } else if (kind === "boom") {
    // A burst charge or a ship going up: lower and shorter than your own death.
    soundNoise(0.28, 0.11, pan, 2000); soundTone(90, 38, 0.3, 0.07, "triangle", pan);
  } else if (kind === "tink") {
    // A round stopping against something that is not a ship. Plays for most
    // misses, so it is the smallest sound in the game.
    soundTone(900, 520, 0.04, 0.016, "triangle", pan);
  } else if (kind === "fizz") {
    // Something small running out: a mine, a decoy, a drone's time.
    soundNoise(0.08, 0.03, pan, 3400); soundTone(520, 180, 0.09, 0.022, "triangle", pan);
  } else if (kind === "warp") {
    soundNoise(0.4, 0.055, pan, 2800);
    soundTone(90, 700, 0.35, 0.04, "sawtooth", pan);
    soundTone(900, 300, 0.3, 0.03, "triangle", pan, 0.25);
  } else if (kind === "thrust") {
    soundNoise(0.16, 0.055, pan, 1500); soundTone(70, 140, 0.16, 0.03, "triangle", pan);
  } else if (kind === "pickup") {
    // Ore into the hold. One soft note off a pentatonic, so a run of them is
    // a little tune rather than the same blip.
    const PENTA = [523, 587, 659, 784, 880];
    const f = PENTA[Math.floor(sfxRand() * PENTA.length)];
    soundTone(f, f, 0.07, 0.022, "sine", pan);
  } else if (kind === "alarm") {
    // A boss's sky, or something that got away finding you: two low beeps.
    soundTone(440, 440, 0.12, 0.04, "triangle", pan, 0);
    soundTone(330, 330, 0.16, 0.04, "triangle", pan, 0.16);
  } else if (kind === "hurt") {
    // A round on YOUR hull: lower and heavier than a hit you land on someone.
    soundNoise(0.12, 0.07, pan, 2200); soundTone(120, 55, 0.16, 0.06, "triangle", pan);
  } else if (kind === "shield") {
    // The Flagship Screen taking it instead: glassy, and nothing breaks.
    soundTone(700, 300, 0.12, 0.03, "sine", pan); soundNoise(0.06, 0.025, pan, 3000);
  } else if (kind === "hullzero") {
    // Hull gone: the next thing kills you. Two falling notes.
    soundTone(300, 150, 0.3, 0.05, "triangle", pan, 0);
    soundTone(300, 150, 0.3, 0.05, "triangle", pan, 0.36);
  } else if (kind === "neardeath") {
    // Your hull nearly gone: a slow low alarm. The recording is the real one.
    for (let i = 0; i < 4; i++) soundTone(300, 260, 0.3, 0.035, "triangle", 0, i * 0.6);
  } else if (kind === "dock") {
    // Docking: an airlock drawing shut, then the clamps taking hold.
    soundNoise(0.35, 0.025, pan, 1800);
    soundNoise(0.12, 0.06, pan, 900); soundTone(140, 90, 0.18, 0.06, "triangle", pan, 0.3);
  } else if (kind === "fit") {
    // A part locking onto the station: a thick, heavy thud.
    soundNoise(0.3, 0.12, pan, 500); soundTone(90, 55, 0.35, 0.09, "sine", pan);
    soundNoise(0.08, 0.05, pan, 1600);
  } else if (kind === "wormhole") {
    // Going through: a rush that rises, then a deep whump.
    soundNoise(0.45, 0.05, pan, 2400); soundNoise(0.4, 0.1, pan, 500);
    soundTone(70, 45, 0.5, 0.07, "sine", pan, 0.35);
  } else if (kind === "undock") {
    // Undocking: the clamps letting go, and the airlock breathing open.
    soundTone(120, 160, 0.12, 0.05, "triangle", pan);
    soundNoise(0.3, 0.02, pan, 1600);
  } else if (kind === "deny") {
    // Not that: a short low double blip, soft enough for a shop counter.
    soundTone(260, 230, 0.06, 0.03, "triangle", 0, 0);
    soundTone(200, 180, 0.08, 0.03, "triangle", 0, 0.07);
  } else if (kind === "click") {
    // A button pressed. The quietest thing in the game after a miss.
    soundTone(1200, 900, 0.025, 0.012, "triangle", 0);
  } else if (kind === "message") {
    // A transmission addressed to you. Two soft notes, up.
    soundTone(660, 660, 0.08, 0.03, "sine", 0, 0);
    soundTone(880, 880, 0.12, 0.03, "sine", 0, 0.09);
  } else if (kind === "explode") {
    soundNoise(0.34, 0.14, pan, 2200); soundTone(105, 32, 0.38, 0.085, "triangle", pan);
  } else if (kind === "start") {
    soundTone(220, 220, 0.11, 0.045, "triangle", 0, 0);
    soundTone(330, 330, 0.11, 0.045, "triangle", 0, 0.1);
    soundTone(440, 440, 0.16, 0.055, "triangle", 0, 0.2);
  } else if (kind === "win") {
    soundTone(330, 440, 0.18, 0.06, "triangle", 0, 0);
    soundTone(440, 660, 0.24, 0.07, "triangle", 0, 0.16);
  } else if (kind === "lose") {
    soundTone(220, 110, 0.28, 0.06, "triangle", 0, 0);
    soundTone(140, 55, 0.34, 0.055, "triangle", 0, 0.2);
  }
}

/* Every button on every page answers with the same small click — the pages
   are drawn on the canvas, so this is called from the few places a tap or
   a menu key spends one (pointer.js, input.js, world.js), not from a DOM
   listener. Ric, 2026-11-29: the sound "needs to be in everything". */
let uiClickAt = -Infinity;
function uiClick() {
  uiClickAt = typeof performance !== "undefined" ? performance.now() : 0;
  playSfx("click", 0, false);
}

function toggleSound() {
  soundEnabled = !soundEnabled;
  try { localStorage.setItem(SOUND_STORE, soundEnabled ? "on" : "off"); } catch (_) {}
  applyVolume();
  if (soundEnabled) { audioUnlock(); playSfx("start", 0, false); }
}

const fullscreenElement = () =>
  document.fullscreenElement || document.webkitFullscreenElement || null;
const fullscreenSupported = () => !!(
  document.fullscreenEnabled || document.documentElement.requestFullscreen ||
  document.documentElement.webkitRequestFullscreen
);
const fullscreenLabel = () => fullscreenElement() ? "EXIT FULLSCREEN" : "FULLSCREEN";

/* Set when the player leaves fullscreen using the button. Asking again after
   that is nagging, and a game that keeps grabbing the whole screen back is a
   game people close. Leaving by the system gesture or the Escape key does not
   set it, because that is as often a mis-swipe as a decision. */
let fullscreenOptOut = false;

function toggleFullscreen() {
  const leaving = fullscreenElement();
  if (leaving) fullscreenOptOut = true;
  const action = leaving
    ? (document.exitFullscreen || document.webkitExitFullscreen)
    : (document.documentElement.requestFullscreen ||
       document.documentElement.webkitRequestFullscreen);
  if (!action) return;
  try {
    const result = action.call(leaving ? document : document.documentElement);
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch (_) {}
}

/* Going fullscreen for a match, on a phone, without being asked.

   A browser only grants this inside a user gesture, and the tap that starts a
   match is one — so this has to be called straight out of `startGame` and not
   from anything deferred, or the request is refused and nothing says why.

   On an iPhone there is no Fullscreen API at all (Safari only ever offered it
   for video), so this quietly does nothing there and the layout does the work
   instead: `100dvh`, `viewport-fit=cover` and the safe-area insets are what
   make the game reach the edges of the glass on iOS. Everywhere else — Android
   Chrome, Firefox, an iPad — this is the real thing. */
function enterPlayFullscreen() {
  if (fullscreenOptOut || fullscreenElement()) return;
  if (!document.body.classList.contains("touch")) return;
  const req = document.documentElement.requestFullscreen ||
              document.documentElement.webkitRequestFullscreen;
  if (!req) return;
  try {
    const result = req.call(document.documentElement, { navigationUI: "hide" });
    if (result && typeof result.catch === "function") result.catch(() => {});
  } catch (_) { /* refused outside a gesture, or not allowed here */ }
}

addEventListener("pointerdown", audioUnlock, { passive: true });
