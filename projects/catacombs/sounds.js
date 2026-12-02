/* Recorded sound, first pass (Ric, 2026-12-01: "Start implementing the sound please in catacombs").

   Every sound the game asks for has a name here. The rules never play anything: they say what happened (an event, or
   something going on, like a phone ringing), and the page (index.html, `Sounds` below) looks the name up here and plays
   the file if there is one. Unassigned cast cues remain silent. Credits and exact cuts: sounds/CREDITS.md.

   To add one: put the recording in projects/catacombs/sounds/ and give its file name in FILES, e.g.
       "phone-ring": ["phone-ring.ogg"],
   Sources, licences and which recording is meant for which cue are in SOUND-CHECKLIST.md (and credit every one).

   CUES says what each name is for: `loop` for something that goes on while it is happening, `far` for how many metres
   off it can be heard (the volume falls off with distance, and nothing is heard from another floor), `own` for one only
   the player it happens to hears (the operator's breathing in the receiver, the one who hums). */
(function (root) {
  "use strict";
  const CUES = {
    // the operator (card 48) and his phones
    "phone-ring": { loop: true, far: 30, about: "an old telephone bell; the same bell for a friend's call and his" },
    "phone-pickup": { far: 6, about: "lifting the receiver" },
    "phone-hangup": { far: 6, about: "putting it back" },
    "phone-crank": { far: 8, about: "winding the crank to ask for a number" },
    "phone-connect": { far: 6, about: "the line connecting" },
    "phone-nobody": { own: true, about: "an open line with nobody on it" },
    "operator-breathing": { own: true, about: "his breathing through the receiver" },
    "operator-hum": { loop: true, far: 18, about: "a quiet line hum throughout his area; it stops when he stops" },
    "operator-steps": { loop: true, far: 14, about: "his boots on concrete" },
    "operator-run": { loop: true, far: 18, about: "faster, after you" },
    "wire-drag": { loop: true, far: 10, about: "the cable dragging behind him" },
    "wire-taut": { far: 12, about: "the cable coming taut, or catching" },
    "wire-leg": { far: 8, about: "the wire tightening round a leg" },
    "dragged": { loop: true, far: 12, about: "being dragged back toward the board" },
    "switchboard": { loop: true, far: 8, about: "the board at rest: relays, a lamp's tick" },
    // what the cast in batches 1 to 6 already does, for when it is wanted (mobs.js; the names match its events)
    "thing-step": { far: 11, about: "the thing's hands and feet" },
    "grit": { far: 8, about: "grit running down a wall the buried man is in" },
    "swallower-shut": { far: 12, about: "the floor closing" },
    "wax-music-box": { own: true, loop: true, about: "a music box with the wax melting in it, while your back is to him" },
    "seven-legs": { loop: true, far: 15, about: "seven legs scratching, once he is touched" },
    "bones-rattle": { far: 10, about: "the skulls in the wall rattling" },
    "acolyte-scream": { far: 40, about: "the acolyte's scream" },
    "scythe": { far: 6, about: "the Ankou's one cut" },
    "cart-creak": { loop: true, far: 60, about: "the Ankou's wheel" },
    "washer-grab": { far: 8, about: "her hands, and the water" },
    "hooded-callout": { far: 20, about: "a pair calling out" },
    "gunshot": { far: 60, about: "a shot" },
    "priest-bell": { far: 20, about: "one bell" },
    "demon-rise": { far: 15, about: "it getting up" },
    "hum-notes": { own: true, about: "the three notes, one second apart" },
    "choir-door": { far: 20, about: "the Choir's door shutting" },
    "bottle-smash": { far: 18, about: "a thrown bottle" },
    "tin-land": { far: 12, about: "a thrown tin" },
    "bone-land": { far: 8, about: "a thrown bone or skull" }
  };
  Object.assign(CUES, {
    "light-switch": { own: true, gain: .42 }, "match-strike": { own: true, gain: .48 },
    "flame-out": { own: true, gain: .4 }, "battery-open": { own: true, gain: .4 },
    "battery-close": { own: true, gain: .4 }, "pack-open": { own: true, gain: .38 },
    "pack-close": { own: true, gain: .3 }, cloth: { own: true, gain: .24 },
    rung: { own: true, gain: .48 }
  });
  const FILES = {};
  const files = (cue, count) => { FILES[cue] = Array.from({ length: count }, (_, i) => `${cue}-${i + 1}.wav`); };
  for (const surface of ["stone", "dust", "mud", "water"]) for (const pace of ["walk", "run"]) {
    const cue = `${surface}-${pace}`; CUES[cue] = { far: pace === "run" ? 20 : 11, gain: .56 }; files(cue, 4);
  }
  for (const cue of ["light-switch", "match-strike", "flame-out", "battery-open", "battery-close", "bottle-smash", "bone-land", "pack-open", "pack-close"]) files(cue, 1);
  files("rung", 3); files("tin-land", 2); files("cloth", 2);
  /* Events the rules already send, and the cue each plays. */
  const EVENTS = { grit: "grit", shut: "swallower-shut", walls: "bones-rattle", scream: "acolyte-scream", cut: "scythe", held: "washer-grab", callout: "hooded-callout", called: "priest-bell", hum: "hum-notes", doorshuts: "choir-door", smash: "bottle-smash", unfolds: "seven-legs" };
  Object.assign(EVENTS, { match: "match-strike", fresh: "battery-close", changing: "battery-open", switched: "light-switch", extinguished: "flame-out", blown: "flame-out" });

  /* One AudioContext, unlocked in a real gesture. Decoded files are shared, voices
     are bounded, and late downloads never play a backlog of old footsteps. Native
     Audio is the file:// fallback, where fetch/decode is unavailable. No network
     service, timer in the rules, or audio random draw from the world's dice. */
  function create(options = {}) {
    const listener = options.listener || (() => null), base = options.base || "sounds/";
    const loops = new Map(), voices = new Set(), buffers = new Map(), variants = new Map();
    let context = null, master = null, unlocked = false, enabled = true, generation = 0, volume = .7;
    const native = options.native === true || (typeof location !== "undefined" && location.protocol === "file:");
    const gainAt = (name, x, y, level, extra = 1) => {
      const p = listener(), cue = CUES[name] || {};
      if (!p || !enabled || !volume || p.out || p.dead || (level != null && level !== p.level)) return 0;
      const d = x == null ? 0 : Math.hypot(x - p.x, y - p.y), far = cue.far || 10;
      return Math.max(0, 1 - d / far) * (cue.gain == null ? .6 : cue.gain) * extra;
    };
    function load(file) {
      if (!buffers.has(file)) buffers.set(file, fetch(base + file).then(r => {
        if (!r.ok) throw new Error("Sound missing: " + file); return r.arrayBuffer();
      }).then(b => context.decodeAudioData(b)).catch(() => null));
      return buffers.get(file);
    }
    function unlock() {
      unlocked = true;
      if (!native && !context) {
        const AC = root.AudioContext || root.webkitAudioContext;
        if (AC) { try { context = new AC(); master = context.createGain(); master.gain.value = volume; master.connect(context.destination); } catch (_) {} }
      }
      if (context) {
        if (context.state === "suspended") context.resume().catch(() => {});
        for (const list of Object.values(FILES)) for (const file of list) load(file);
      }
    }
    function remove(v) {
      if (!voices.delete(v)) return;
      if (v.audio) { v.audio.pause(); v.audio.removeAttribute("src"); v.audio.load(); }
      if (v.source) { try { v.source.stop(); } catch (_) {} v.source.disconnect(); v.gain.disconnect(); if (v.pan) v.pan.disconnect(); }
    }
    function stop() { generation++; for (const v of [...voices]) remove(v); loops.clear(); }
    function setVolume(n) {
      volume = Number.isFinite(+n) ? Math.max(0, Math.min(1, +n)) : .7;
      if (master) master.gain.value = volume;
      if (!volume) stop();
      for (const v of voices) if (v.audio) v.audio.volume = Math.min(1, v.level * volume);
    }
    function active(on) { if (enabled !== on) { enabled = on; if (!on) stop(); } }
    function play(name, x, y, level, extra = 1, loop = false) {
      const g = gainAt(name, x, y, level, extra), list = FILES[name];
      if (!unlocked || !g || !list) return null;
      const index = variants.get(name) || 0; variants.set(name, index + 1);
      const file = list[index % list.length], v = { name, x, y, floor: level, extra, level: g, loop, generation, born: Date.now() };
      if (voices.size >= 32) { const oldest = [...voices].find(v => !v.loop); if (oldest) remove(oldest); else return null; }
      voices.add(v);
      const valid = () => voices.has(v) && v.generation === generation && gainAt(name, x, y, level, extra) > 0;
      if (context) load(file).then(buffer => {
        if (!buffer || !valid() || (!loop && Date.now() - v.born > 350)) { remove(v); return; }
        const source = context.createBufferSource(), gain = context.createGain(); v.source = source; v.gain = gain;
        source.buffer = buffer; source.loop = loop; gain.gain.value = v.level; source.connect(gain);
        if (context.createStereoPanner && x != null) { v.pan = context.createStereoPanner(); gain.connect(v.pan); v.pan.connect(master); } else gain.connect(master);
        source.onended = () => remove(v); source.start();
      });
      else if (typeof root.Audio !== "undefined") {
        const a = new root.Audio(base + file); v.audio = a; a.loop = loop; a.volume = Math.min(1, g * volume);
        a.onended = a.onerror = () => remove(v); const pending = a.play(); if (pending) pending.catch(() => remove(v));
      } else remove(v);
      return v;
    }
    function keep(list) {
      const seen = new Set();
      for (const o of list) {
        if (!gainAt(o.name, o.x, o.y, o.level)) continue;
        seen.add(o.id); let v = loops.get(o.id);
        if (v && (!voices.has(v) || v.name !== o.name || v.floor !== o.level)) { remove(v); loops.delete(o.id); v = null; }
        if (!v) { v = play(o.name, o.x, o.y, o.level, 1, true); if (v) loops.set(o.id, v); }
        if (v) { v.x = o.x; v.y = o.y; }
      }
      for (const [id, v] of loops) if (!seen.has(id)) { remove(v); loops.delete(id); }
    }
    function tick() {
      const p = listener();
      for (const v of [...voices]) {
        v.level = gainAt(v.name, v.x, v.y, v.floor, v.extra);
        if (!v.level) { remove(v); continue; }
        if (v.gain) v.gain.gain.setTargetAtTime(v.level, context.currentTime, .025);
        if (v.audio) v.audio.volume = Math.min(1, v.level * volume);
        // World screen axes, matching the fixed top-down camera; private foley is centred.
        if (v.pan) v.pan.pan.setTargetAtTime(Math.max(-1, Math.min(1, (v.x - p.x) / 6)), context.currentTime, .025);
      }
    }
    function event(e, world) {
      const p = listener(), cue = CUES[e.name] || {};
      if (!p) return;
      if (e.type === "sound") { if (e.who == null ? !cue.own : e.who === p.id) play(e.name, e.x, e.y, e.level); return; }
      if (e.type === "step") {
        const actor = world.players.find(p => p.id === e.who);
        if (!actor || actor.out || actor.dead) return;
        const floor = e.floor || world.floorAt(world.levels[e.level], e.x, e.y);
        if (e.crawl) return; // no ordinary boots while on hands and knees
        play(`${floor}-${e.pace === "hurry" && !e.squeeze ? "run" : "walk"}`, e.x, e.y, e.level, e.pace === "careful" || e.squeeze ? .28 : 1);
        return;
      }
      if (e.type === "smash" || e.type === "landed") { play(e.type === "smash" ? "bottle-smash" : e.what === "can" ? "tin-land" : "bone-land", e.x, e.y, e.level); return; }
      if (e.who !== p.id) return;
      if (EVENTS[e.type]) play(EVENTS[e.type]);
      if (e.type === "squeeze" || e.type === "crawl") play("cloth");
    }
    return { play, keep, tick, event, unlock, stop, active, setVolume, S: { CUES, FILES, EVENTS } };
  }
  root.CatacombsSounds = { CUES, FILES, EVENTS, create };
})(typeof self !== "undefined" ? self : this);
