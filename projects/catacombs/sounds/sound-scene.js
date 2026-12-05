/* The audible scene reads the same state the picture reads. It never writes to
   an actor, spends world dice, starts a scare, or changes a network fingerprint.
   Phase boundaries use simulation time, including late joins and low frame rates.
   Ric, 2026-12-01: "go for it" to the remaining playable sound categories. */
(function (root) {
  "use strict";
  root.CatacombsSoundScene = function (audio) {
    let previous = new WeakMap(), nextId = 0, hum = -1, lastWorld = null, lastLevel = null, lastPlayer = null, lastTime = -1, hall = false, rattleAt = -Infinity, dripAt = null;
    const signals = new Set();
    let song = null, songAt = null, lastSong = null;
    const random = audio.random || Math.random, music = audio.music || [];
    const reset = () => { previous = new WeakMap(); hum = -1; rattleAt = -Infinity; dripAt = null; song = null; songAt = null; };
    function read(world, dt = 0) {
      const p = world.me, time = world.time || 0, state = world.mobs && world.mobs.state || {}, loops = [];
      if (world !== lastWorld || p.level !== lastLevel || p !== lastPlayer || time < lastTime) { reset(); hall = false; signals.clear(); lastWorld = world; lastLevel = p.level; lastPlayer = p; }
      lastTime = time;
      if (p.out) { reset(); hall = false; signals.clear(); audio.mix(false); audio.keep([]); return; }
      const end = world.END, inHall = end && p.level === end.level && Math.hypot(p.x - end.x, p.y - end.y) < end.r;
      const choir = (state.choir || []).find(m => m.level === p.level && (m.inside || []).includes(p.id));
      const hush = !!choir && ["black", "black2"].includes(choir.phase);
      const cartNear = (state.ankou || []).some(m => m.level === p.level && Math.hypot(p.x - m.x, p.y - m.y) < 30);
      audio.mix(inHall ? "hall" : hush, p.hum && !p.swap ? .18 : cartNear ? .5 : 1);
      if (p.dead) { song = null; songAt = null; audio.keep([]); return; }
      const local = (name, gain = 1) => loops.push({ id: "local:" + name, name, gain, offset: time });
      const point = (name, m, gain = 1, tag) => audio.play(name, m.x, m.y, m.level, gain, false, tag);
      const loop = (name, m, id, gain = 1, offset = time) => loops.push({ id, name, x: m.x, y: m.y, level: m.level, gain, offset });
      if (inHall && !hall) audio.play("hall-bell");
      hall = !!inHall;
      /* docs/HORROR.md (2026-12-04): quiet means he is near. Within 25 m of the King the room tone, the drips and the
         music all drop out (they never stop for any other reason, so the player learns to trust them); from the bone
         wall into the crypt, before the crown is lifted, total silence; and no floor music while anybody carries the
         crown. When he goes, the drips come back first. */
      const kingNear = (state.bones || []).some(b => b.king && b.phase !== "off" && b.level === p.level && Math.hypot(b.x - p.x, b.y - p.y) < 25);
      const C = world.crown, cs = C && C.state, tomb = !!cs && C.live && C.live() && !cs.taken && p.level === 2 && (C.inCrypt(p.level, p.x, p.y) || (C.spots(p) || []).some(o => o.what === "door" && Math.hypot(o.x - p.x, o.y - p.y) < 14));
      const carried = (world.players || []).some(q => !q.out && !q.dead && (q.bag || []).some(t => t.what === "crown"));
      const still = kingNear || tomb;
      if (still) { if (!signals.has("still")) signals.add("still"); dripAt = time; }
      else if (signals.has("still")) { signals.delete("still"); audio.play("water-drips", null, null, p.level, .7); dripAt = time; }
      // the crypt's torches, warm and loud, the most comfortable sound in the game, until they go
      if (C && C.torches && p.level === 2) for (const [i, t] of C.torches().entries()) if (!t.doused && Math.hypot(t.x - p.x, t.y - p.y) < 14) loop("torch-crackle", t, "torch:" + i, .8);
      // his breath, close: rasping through teeth with no throat behind them
      for (const b of state.bones || []) if (b.king && b.phase !== "off" && b.level === p.level && Math.hypot(b.x - p.x, b.y - p.y) < 9) loop("king-breath", b, "king:breath", .9);
      // The final hall has its entry bell and then silence, before and during the ending.
      if (!inHall && !hush && !still) {
        local("room-tone", p.level === 3 ? .45 : .7);
        // Ric (2026-12-02): keep drops, but the repeating sequence is too fast/gummy.
        // One isolated contact, spaced by simulation time without touching world dice.
        const floor = world.floorAt && world.floorAt(world.levels[p.level], p.x, p.y);
        const wet = floor === "water" || (p.level === 2 && floor === "mud");
        if (dripAt == null) dripAt = time;
        const gap = (wet ? 25 : 60) + (Math.floor(dripAt) * 7 % (wet ? 11 : 31));
        if (time - dripAt >= gap) { audio.play("water-drips", null, null, p.level, wet ? .7 : .25); dripAt = time; }
        if (p.climb) local("shaft-air", .6);
        if ((p.crawl || p.squeeze) && p.speed > .03) local("crawl-drag", .6);
        // the pack on your back while you walk or run, very quiet; running water where the floor is water
        else if (p.speed > .9 && !p.climb) local(p.speed > 2 ? "pack-run" : "pack-walk", .8);
        if (floor === "water") local("water-flow", 1);
        // Ric (2026-12-02): songs sometimes at random; silence is good; fit floors only.
        // This local listening state never changes the world or spends its seeded dice.
        const pool = carried ? [] : music.filter(t => t.floors.includes(p.level));
        if (pool.length) {
          if (songAt == null) songAt = time + 30 + random() * 60;
          if (song && time >= song.until) { lastSong = song.track.cue; song = null; songAt = time + 60 + random() * 120; }
          if (!song && time >= songAt) {
            const choices = pool.length > 1 ? pool.filter(t => t.cue !== lastSong) : pool;
            const track = choices[Math.min(choices.length - 1, Math.floor(random() * choices.length))];
            song = { track, at: time, until: time + track.duration };
          }
          if (song) {
            const fade = Math.max(0, Math.min(1, (time - song.at) / 8, (song.until - time) / 8));
            loops.push({ id: "local:floor-music", name: song.track.cue, gain: fade, offset: time - song.at });
          }
        }
      } else { if (!still) dripAt = time; song = null; songAt = null; } // Resume with fresh gaps after prescribed silence.
      if (p.hum && !p.swap) {
        const note = Math.min(2, Math.floor(p.hum.t));
        if (note !== hum) { audio.cancel("hum"); audio.play("hum-" + (note + 1), null, null, p.level, [.45, .7, 1][note], false, "hum"); hum = note; }
      } else { audio.cancel("hum"); hum = -1; }

      function actor(kind, m, index = 0) {
        if (m.level !== p.level || m.dead || (m.who != null && ["borrowed", "reds", "wisps", "mares"].includes(kind) && (m.run == null ? m.who : m.run) !== p.id)) return;
        const phase = m.phase || m.mode || "", old = previous.get(m), id = old ? old.id : kind + ":" + nextId++;
        const moved = old ? Math.hypot(m.x - old.x, m.y - old.y) : 0;
        // A snapshot or a teleport is not a hundred footsteps. Gait is cumulative
        // for walking actors; positional movement covers the swimmers and ghosts.
        const travelled = old && Number.isFinite(m.gait) ? Math.max(0, m.gait - old.gait) : moved;
        let carry = (old ? old.carry : 0) + (travelled < 4 ? travelled : 0);
        const movedNow = travelled > .0001 && travelled < 4;
        const foot = { thing: "thing-step", buried: "buried-step", wax: "wax-step", bones: m.king ? "king-step" : "bone-step", seven: "seven-legs", cataphiles: phase === "flee" || phase === "chase" ? "stone-run" : "stone-walk", acolytes: "acolyte-step", hooded: "hooded-step", demon: "demon-step", ankou: "ankou-step", operator: phase === "hunt" ? "operator-run" : "operator-steps", reds: "red-step", borrowed: "stone-walk", voisin: "cloth" }[kind];
        const stride = kind === "seven" ? .15 : kind === "reds" ? .3 : m.king ? 1.1 : .72;   // the King: a step and a drag
        if (foot && movedNow && carry >= stride && !["gone", "dot", "sleep", "hide", "down", "off", "relax", "seek", "bulge", "hand", "melt", "lying"].includes(phase)) {
          if (kind !== "wax" || !m.watched) point(foot, m, kind === "borrowed" ? .35 : 1);
          carry %= stride;
        }
        const changed = old && old.phase !== phase;
        const attacked = old && (m.rest || 0) > old.rest + .1;
        if (attacked) { const name = { thing: "thing-attack", buried: "buried-attack", bones: "skeleton-attack", demon: "demon-attack" }[kind]; if (name) point(name, m); }
        // skeletons: they go to pieces when struck, and click their jaws when they get up to come on again
        if (kind === "bones" && changed && phase === "down") point("skeleton-collapse", m);
        if (kind === "bones" && !movedNow && phase !== "off" && phase !== "down" && Math.hypot(m.x - p.x, m.y - p.y) < 7) loop("skeleton-idle", m, id + ":idle", .8);
        if (kind === "bones" && changed && old.phase === "down") point("jaw-clack", m);
        if (kind === "thing" && phase !== "gone" && movedNow) loop("thing-breath", m, id + ":breath", .4);
        if (kind === "buried") {
          if (phase === "bulge") loop("stone-grind", { ...m, x: m.wx, y: m.wy }, id + ":grind", .7, m.t);
          if (changed && phase === "bulge") point("grit", { ...m, x: m.wx, y: m.wy });
          if (changed && ["hand", "seek"].includes(phase)) point("buried-emerge", m);
        }
        if (kind === "swallower" && changed) point(phase === "open" ? "swallower-open" : "swallower-shut", m);
        if (kind === "wax") {
          if (phase !== "melt" && m.who === p.id && !world.sees(m.x, m.y, p)) loop("wax-music-box", m, id + ":box");
          if (changed && phase === "melt") point("wax-melt", m);
        }
        if (kind === "reader" && phase === "reading") loop("reader-whisper", m, id + ":reading");
        // a rough one screams as he comes at you and with every swing (Ric, 2026-12-02: "Screaming if attacking"); running
        // off he whimpers instead, once Ric has picked the recording in the listening room, and until then he is silent
        if (kind === "cataphiles" && ((changed && phase === "chase") || (attacked && phase === "chase"))) point("cataphile-shout", m);
        if (kind === "demon" && ((!old && m.t < .2) || changed) && ["lying", "down"].includes(phase)) point("demon-rise", m);
        if (kind === "ankou" && phase === "walk" && movedNow) {
          const at = { ...m, x: m.cx, y: m.cy };
          loop("cart-creak", at, id + ":wheel", 1, m.gait / .8);
          loop("ankou-fiddle", at, id + ":fiddle", .45, m.gait / .8);
        }
        if (kind === "ankou" && changed && phase === "kneel") point("cloth", m);
        if (kind === "washer") {
          if (movedNow && ["swim", "hold"].includes(phase)) loop("washer-swim", m, id + ":water", .6);
          if (changed && ["look", "under"].includes(phase)) point("washer-grab", m, .45);
        }
        if (kind === "priest") {
          loop(phase === "mass" ? "priest-song" : "priest-reversed", m, id + ":song", phase === "mass" ? .6 : 1.4);
          const key = "priest:" + m.level + ":" + m.x;
          if (!signals.has(key) && Math.hypot(p.x - m.x, p.y - m.y) < 18) { signals.add(key); point("priest-bell", m); }
        }
        if (kind === "borrowed" && m.who === p.id) loop("borrowed-whisper", m, id + ":whisper", .45);
        if (kind === "acolytes" && phase === "round") loop("acolyte-cry", m, id + ":cry", .5);
        if (kind === "voisin") loop("voisin-music", m, id + ":harpsichord", .5);
        if (kind === "lady") loop("lady-hum", m, id + ":hum", .5);
        if (kind === "choir") {
          if (phase === "sing") loop("choir-song", m, id + ":song", .8);
          if (phase === "pray") for (let i = 1; i <= 7; i++) loop("choir-prayer-" + i, m, id + ":prayer:" + i, (m.inside || []).includes(p.id) ? 1 : .28, Math.max(0, m.t - 1.5));
          if (phase === "red") loop("choir-laugh", m, id + ":laugh", 1, Math.max(0, m.t - 7.5));
          if (changed && phase === "shut") { point("choir-door", m); point("cross-turn", m); }
          if (changed && phase === "black") point("flame-out", m);
          if (changed && phase === "after") point("door-open", m);
        }
        if (kind === "operator") {
          if (["walk", "hunt", "home", "mend"].includes(phase)) loop("operator-hum", m, id + ":hum");
          loop("switchboard", { ...m, x: m.bx, y: m.by }, id + ":board");
          if (movedNow && phase !== "mend") loop("wire-drag", m, id + ":wire", .6);
        }
        previous.set(m, { id, x: m.x, y: m.y, gait: m.gait || 0, carry, phase, rest: m.rest || 0 });
      }
      if (world.thing) actor("thing", world.thing);
      for (const kind of ["buried", "swallower", "wax", "seven", "bones", "reader", "cataphiles", "acolytes", "hooded", "demon", "ankou", "washer", "priest", "borrowed", "reds", "voisin", "lady", "choir", "operator"]) for (const [i, m] of (state[kind] || []).entries()) actor(kind, m, i);
      for (const ph of state.phones || []) if (ph.ring && ph.level === p.level) loop("phone-ring", ph, "ring:" + ph.num);
      const warning = (state.dust || []).find(d => d.rattle && d.level === p.level && time - d.t < .2 && Math.hypot(p.x - d.x, p.y - d.y) < 10);
      if (warning && time - rattleAt > .35) { point("bones-rattle", warning, .5); rattleAt = time; }
      for (const c of state.candles || []) if (c.level === p.level && time >= c.out && !previous.has(c)) { if (time - c.out < .2) point("flame-out", c, .5); previous.set(c, {}); }
      for (const shot of state.shots || []) if (!previous.has(shot)) { const by = shot.who != null && world.players && world.players.find(q => q.id === shot.who), arm = by ? by.arm : "rifle"; point(["pistol", "rifle", "revolver"].includes(arm) ? arm + "-shot" : "gunshot", shot); previous.set(shot, {}); }
      for (const m of state.mares || []) if (m.run === p.id && !m.kill) { const n = Math.floor((time - m.t) / .23), old = previous.get(m); if (!old || n !== old.note) point("mare-step", m); previous.set(m, { note: n }); }
      for (const m of state.wisps || []) if (m.who === p.id && m.phase === "light") { const n = Math.floor(time / .7), old = previous.get(m); if (old && old.note !== n && p.speed > .3) point("wisp-step", m, .45); previous.set(m, { note: n }); }
      // `mobs.seat()` initializes districts on first call. Never call it from
      // playback: the ritual already leaves this timed cross in public state.
      const ritual = (state.crosses || []).find(c => c.big && c.level === p.level && c.t > time);
      if (ritual && (state.hooded || []).some(m => m.level === p.level && !m.dead && m.phase !== "aim" && Math.hypot(m.x - ritual.x, m.y - ritual.y) < 3)) loop("hooded-chant", ritual, "hooded:ritual", .75);
      if (inHall || hush) loops.length = 0;
      audio.keep(loops);
    }
    return { read, reset };
  };
})(typeof self !== "undefined" ? self : this);
