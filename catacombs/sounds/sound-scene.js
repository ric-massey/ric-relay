/* The audible scene reads the same state the picture reads. It never writes to
   an actor, spends world dice, starts a scare, or changes a network fingerprint.
   Phase boundaries use simulation time, including late joins and low frame rates.
   Ric, 2026-12-01: "go for it" to the remaining playable sound categories. */
(function (root) {
  "use strict";
  root.CatacombsSoundScene = function (audio) {
    let previous = new WeakMap(),
      nextId = 0,
      hum = -1,
      lastWorld = null,
      lastLevel = null,
      lastPlayer = null,
      lastTime = -1,
      hall = false,
      rattleAt = -Infinity,
      swarmAt = -Infinity,
      dripAt = null;
    // the washerwoman's copying of your steps: how long you have waded, what is still to be heard, and how often she has
    let mock = { walked: 0, due: [], at: null, n: 0 };
    const signals = new Set();
    let song = null,
      songAt = null,
      lastSong = null;
    /* docs/MUSIC.md (2026-12-04, Ric: "i mean really do 1-7", and "the king is endgame what about all of floor 2. and
       floor 3?"): the threat drone (2), the chase riser (3) and the false quiets (1) answer to every hunting thing on
       every floor, not only the King. All of it is this listener's own: it reads the world, never writes it, and its
       dice are `random`, never the world's. */
    /* The thing following you (rules/core.js `follow`, 2026-12-05): its steps keep time with yours, a beat behind, and one
       more after you stop. `fol` is this listener's own count of his steps. */
    let fol = { n: null, due: null, at: -1e9, after: false },
      bor = { n: null, due: null, at: -1e9, after: false };
    let sevenMix = 0,
      sevenAt = 0,
      threat = 0,
      wobble = 1,
      wobbleAt = 0,
      riserAt = -Infinity,
      hunting = new WeakMap(),
      fq = null,
      fqAt = null;
    const random = audio.random || Math.random,
      music = audio.music || [];
    // the new parts draw their own dice, so the floor music's choices are what they were; the game turns false quiets on
    const mine = audio.mine || Math.random,
      quiets = audio.quiets === true;
    const reset = () => {
      fol = { n: null, due: null, at: -1e9, after: false };
      bor = { n: null, due: null, at: -1e9, after: false };
      previous = new WeakMap();
      hum = -1;
      rattleAt = -Infinity;
      swarmAt = -Infinity;
      dripAt = null;
      song = null;
      songAt = null;
      sevenMix = 0;
      sevenAt = 0;
      threat = 0;
      hunting = new WeakMap();
      fq = null;
      fqAt = null;
    };
    // what can hurt you, and which of its phases mean it is coming for you; a cataphile only counts once he attacks
    const HOSTILE = [
      "thing",
      "buried",
      "swallower",
      "wax",
      "seven",
      "bones",
      "acolytes",
      "hooded",
      "demon",
      "ankou",
      "washer",
      "priest",
      "borrowed",
      "reds",
      "mares",
      "wisps",
      "voisin",
      "lady",
      "choir",
      "operator",
      "cataphiles"
    ];
    const MINE = ["borrowed", "reds", "wisps", "mares"];
    const ASLEEP = new Set([
      "gone",
      "dot",
      "sleep",
      "hide",
      "down",
      "off",
      "relax",
      "lying",
      "dead",
      "sunk",
      "home",
      "sit",
      "busy",
      "reading",
      "flee",
      "talk",
      "stand",
      "watch",
      "trade"
    ]);
    const HUNT = new Set(["chase", "hunt", "run", "hand", "aim", "rush", "miss", "stalk"]);
    const hunts = (kind, m, time) =>
      m.king
        ? time - (m.hot == null ? -1e9 : m.hot) < 4
        : kind === "cataphiles"
          ? m.phase === "chase"
          : HUNT.has(m.phase || m.mode || "");
    function read(world, dt = 0) {
      const p = world.me,
        time = world.time || 0,
        state = (world.mobs && world.mobs.state) || {},
        loops = [];
      if (world !== lastWorld || p.level !== lastLevel || p !== lastPlayer || time < lastTime) {
        reset();
        hall = false;
        signals.clear();
        lastWorld = world;
        lastLevel = p.level;
        lastPlayer = p;
      }
      const step = Math.max(0, Math.min(1, time - lastTime));
      lastTime = time;
      if (p.out) {
        audio.cancel("hers:dark");
        reset();
        hall = false;
        signals.clear();
        audio.mix(false);
        audio.keep([]);
        return;
      }
      const end = world.END,
        inHall = end && p.level === end.level && Math.hypot(p.x - end.x, p.y - end.y) < end.r;
      const choir = (state.choir || []).find(m => m.level === p.level && (m.inside || []).includes(p.id));
      const hush = !!choir && ["black", "black2"].includes(choir.phase);
      const cartNear = (state.ankou || []).some(m => m.level === p.level && Math.hypot(p.x - m.x, p.y - m.y) < 30);
      // from the black till she lets go: nothing but her humming and the drops, then nothing but her scream
      const mad = world.works && world.works.state && world.works.state.her,
        hers = mad && mad.ph === "drag" && mad.prey === p.id;
      if (!hers || p.dead) audio.cancel("hers:dark"); // dead or gone in the black: her humming goes with it
      audio.mix(inHall ? "hall" : hers ? "hers" : hush, p.hum && !p.swap ? 0.18 : cartNear ? 0.5 : 1);
      if (p.dead) {
        song = null;
        songAt = null;
        audio.keep([]);
        return;
      }
      const local = (name, gain = 1) => loops.push({ id: "local:" + name, name, gain, offset: time });
      const point = (name, m, gain = 1, tag) => audio.play(name, m.x, m.y, m.level, gain, false, tag);
      const loop = (name, m, id, gain = 1, offset = time) =>
        loops.push({ id, name, x: m.x, y: m.y, level: m.level, gain, offset });
      if (inHall && !hall) audio.play("hall-bell");
      hall = !!inHall;
      /* docs/HORROR.md (2026-12-04): quiet means he is near. Within 25 m of the King the room tone, the drips and the
         music all drop out (and, since docs/MUSIC.md, now and then for no reason at all: a false quiet, so it is a warning
         she cannot fully trust; Alien: Isolation kept its alien's music loose for the same reason); from the bone
         wall into the crypt, before the crown is lifted, total silence; and no floor music while anybody carries the
         crown. When he goes, the drips come back first. */
      const kingNear = (state.bones || []).some(
        b => b.king && b.phase !== "off" && b.level === p.level && Math.hypot(b.x - p.x, b.y - p.y) < 25
      );
      const C = world.crown,
        cs = C && C.state,
        tomb =
          !!cs &&
          C.live &&
          C.live() &&
          !cs.taken &&
          p.level === 2 &&
          (C.inCrypt(p.level, p.x, p.y) ||
            (C.spots(p) || []).some(o => o.what === "door" && Math.hypot(o.x - p.x, o.y - p.y) < 14));
      const carried = (world.players || []).some(q => !q.out && !q.dead && (q.bag || []).some(t => t.what === "crown"));
      /* The Seven's own music (Ric, 2026-12-05: "it needs music and sounds too"): from the moment one unfolds near you to
         a while after it stops hunting, fading in over a second and out over five. A floor song gives way to it. */
      const sevenOn = (state.seven || []).some(
        m =>
          m.level === p.level &&
          ["rise", "chase", "miss", "relax"].includes(m.phase) &&
          Math.hypot(m.x - p.x, m.y - p.y) < 40
      );
      if (sevenOn && sevenMix === 0) sevenAt = time;
      sevenMix = Math.max(0, Math.min(1, sevenMix + (sevenOn ? step : -step / 5)));
      if (sevenMix > 0) {
        loops.push({ id: "local:seven-music", name: "seven-music", gain: sevenMix, offset: time - sevenAt });
        if (song) {
          song = null;
          songAt = time + 60 + random() * 120;
        }
      }
      /* How hunted you are, 0 to 1. Something awake within 30 m is a little; something hunting within 40 m is a lot; the
         King near you is his `menace`. Alien: Isolation's lesson, kept: the drone must never point at anything, so the
         target is shaken by a slow wobble of this listener's own and moves slowly, and under .12 it is nothing. */
      let near = 0,
        hunt = 0,
        rose = false;
      for (const kind of HOSTILE)
        for (const m of kind === "thing" ? (world.thing ? [world.thing] : []) : state[kind] || []) {
          if (!m || m.level !== p.level || m.dead || m.phase === "off") continue;
          if (MINE.includes(kind) && m.who != null && (m.run == null ? m.who : m.run) !== p.id) continue;
          const d = Math.hypot(m.x - p.x, m.y - p.y),
            on = hunts(kind, m, time) && d < 40,
            was = hunting.get(m);
          if (was === false && on && d < 30) rose = true;
          hunting.set(m, on);
          if (on) hunt = Math.max(hunt, 0.5 + 0.5 * (1 - d / 40));
          else if (m.king && d < 25) near = Math.max(near, 0.3 + 0.4 * Math.min(1, (m.menace || 0) / 24));
          else if (kind !== "cataphiles" && !ASLEEP.has(m.phase || m.mode || "") && d < 30)
            near = Math.max(near, 0.45 * (1 - d / 30));
        }
      if (time >= wobbleAt) {
        wobble = 0.55 + 0.45 * mine();
        wobbleAt = time + 15 + 25 * mine();
      }
      /* and the director's intensity (HORROR-2, built 2026-12-06 after "As built" left it for a playtest): what has just
         happened to you keeps the drone up a while after the thing itself has gone, never above the low layer alone */
      const D = p.director;
      if (D && D.i > 0.3) near = Math.max(near, Math.min(0.42, (D.i - 0.3) * 0.6));
      let aim = Math.max(near, hunt) * wobble;
      if (aim < 0.12) aim = 0;
      threat += (aim - threat) * (1 - Math.exp(-step / (aim > threat ? 2.5 : 7)));
      // the riser: when something starts to hunt you, never while it only waits, and not twice in 25 s
      if (rose && time - riserAt > 25) {
        audio.play("chase-riser", null, null, p.level, 0.9, false, "riser");
        riserAt = time;
      }
      /* False quiets: now and then, with nothing near, the room goes quiet just as it does for the King, and the drips
         come back first. Silence is a warning you cannot fully trust. Every few minutes below the first floor, rarer on it. */
      const later = () => time + (p.level ? 180 : 300) + mine() * (p.level ? 240 : 300);
      if (fqAt == null) fqAt = later();
      // never over a song (a song stopping is its own event) and never with anything near
      if (quiets && !fq && !song && time >= fqAt && threat < 0.1 && !kingNear) fq = { until: time + 10 + 10 * mine() };
      if (fq && time >= fq.until) {
        fq = null;
        fqAt = later();
      }
      const still = kingNear || tomb || !!fq;
      if (still) {
        if (!signals.has("still")) signals.add("still");
        dripAt = time;
      } else if (signals.has("still")) {
        signals.delete("still");
        audio.play("water-drips", null, null, p.level, 0.7);
        dripAt = time;
      }
      // the crypt's torches, warm and loud, the most comfortable sound in the game, until they go
      if (C && C.torches && p.level === 2)
        for (const [i, t] of C.torches().entries())
          if (!t.doused && Math.hypot(t.x - p.x, t.y - p.y) < 14) loop("torch-crackle", t, "torch:" + i, 0.8);
      // his breath, close: rasping through teeth with no throat behind them
      for (const b of state.bones || [])
        if (b.king && b.phase !== "off" && b.level === p.level && Math.hypot(b.x - p.x, b.y - p.y) < 9)
          loop("king-breath", b, "king:breath", 0.9);
      // the threat drone: a low layer for anything near, the high strings only when you are hunted. It is the one sound
      // that does not drop out near the King: near-silence with one chosen sound in it, not dead air.
      if (!inHall && !hush && threat > 0.03) {
        local("menace-low", Math.min(1, threat * 1.1));
        if (threat > 0.45) local("menace-high", (threat - 0.45) / 0.55);
      }
      // The final hall has its entry bell and then silence, before and during the ending.
      if (!inHall && !hush && !still) {
        const day = !!world.daylight; // the tutorial's house: no cave air, no drips, no song
        if (!day) local("room-tone", p.level === 3 ? 0.45 : 0.7);
        // Ric (2026-12-02): keep drops, but the repeating sequence is too fast/gummy.
        // One isolated contact, spaced by simulation time without touching world dice.
        const floor = world.floorAt && world.floorAt(world.levels[p.level], p.x, p.y);
        const wet = floor === "water" || (p.level === 2 && floor === "mud");
        if (dripAt == null || day) dripAt = time;
        const gap = (wet ? 25 : 60) + ((Math.floor(dripAt) * 7) % (wet ? 11 : 31));
        if (time - dripAt >= gap) {
          audio.play("water-drips", null, null, p.level, wet ? 0.7 : 0.25);
          dripAt = time;
        }
        // the shaft's air only on the way up: going down, the rungs are enough (Ric, 2026-12-10: "Remove the sliding sound of going down")
        if (p.climb && !p.climbDown) local("shaft-air", 0.6);
        if ((p.crawl || p.squeeze) && p.speed > 0.03) local("crawl-drag", 0.6);
        // the pack on your back while you walk or run, very quiet; running water where the floor is water
        else if (p.speed > 0.9 && !p.climb) local(p.speed > 2 ? "pack-run" : "pack-walk", 0.8);
        if (floor === "water") local("water-flow", 1);
        // Ric (2026-12-02): songs sometimes at random; silence is good; fit floors only.
        // This local listening state never changes the world or spends its seeded dice.
        const hers = p.level === 1 && world.works && world.works.live() && world.works.state.her;
        const humming = !!hers && hers.ph !== "gone" && !(hers.ph === "far" && !hers.hum); // no song over the washerwoman's
        if (humming && song) {
          song = null;
          songAt = time + 60 + random() * 120;
        }
        const pool = day || carried || humming || sevenMix > 0 ? [] : music.filter(t => t.floors.includes(p.level));
        if (pool.length) {
          if (songAt == null) songAt = time + 30 + random() * 60;
          if (song && time >= song.until) {
            lastSong = song.track.cue;
            song = null;
            songAt = time + 60 + random() * 120;
          }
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
      } else if (!fq || kingNear || tomb || inHall || hush) {
        if (!still) dripAt = time;
        song = null;
        songAt = null;
      } // Resume with fresh gaps after prescribed silence.
      else if (songAt != null && songAt < fq.until) songAt = fq.until; // a false quiet only delays the next song
      if (p.hum && !p.swap) {
        const note = Math.min(2, Math.floor(p.hum.t));
        if (note !== hum) {
          audio.cancel("hum");
          audio.play("hum-" + (note + 1), null, null, p.level, [0.45, 0.7, 1][note], false, "hum");
          hum = note;
        }
      } else {
        audio.cancel("hum");
        hum = -1;
      }

      function actor(kind, m, index = 0) {
        if (
          m.level !== p.level ||
          m.dead ||
          (m.who != null &&
            ["borrowed", "reds", "wisps", "mares"].includes(kind) &&
            (m.run == null ? m.who : m.run) !== p.id)
        )
          return;
        const phase = m.phase || m.mode || "",
          old = previous.get(m),
          id = old ? old.id : kind + ":" + nextId++;
        const moved = old ? Math.hypot(m.x - old.x, m.y - old.y) : 0;
        // A snapshot or a teleport is not a hundred footsteps. Gait is cumulative
        // for walking actors; positional movement covers the swimmers and ghosts.
        const travelled = old && Number.isFinite(m.gait) ? Math.max(0, m.gait - old.gait) : moved;
        let carry = (old ? old.carry : 0) + (travelled < 4 ? travelled : 0);
        const movedNow = travelled > 0.0001 && travelled < 4;
        const foot = {
          thing: "thing-step",
          buried: "buried-step",
          wax: "wax-step",
          bones: m.king ? "king-step" : "bone-step",
          seven: "seven-legs",
          cataphiles: phase === "flee" || phase === "chase" ? "stone-run" : "stone-walk",
          acolytes: "acolyte-step",
          hooded: "hooded-step",
          demon: "demon-step",
          ankou: "ankou-step",
          operator: phase === "hunt" ? "operator-run" : "operator-steps",
          reds: "red-step",
          borrowed: "stone-walk",
          voisin: "cloth"
        }[kind];
        /* the King: a step and a drag. The thing bounds on all fours, so one sound a 1.1 m bound: at a man's .72 its
           flight from the light (4.2 m/s) was nearly six steps a second, far faster than your own sprint (Ric, 2026-12-09:
           "its suppose to be running but its just way too fast"). Now 3.8 fleeing, about 1.9 hunting close.
           A running cataphile's step is longer too, as a real runner's is: 1.05 m, so fleeing at 3 m/s is 2.9 steps a
           second, a jog, where .72 made it 4.2 (same day, Ric: "Yes, change both"). */
        const running = kind === "cataphiles" && (phase === "flee" || phase === "chase");
        const stride =
          kind === "seven" ? 0.15 : kind === "reds" ? 0.3 : m.king || kind === "thing" ? 1.1 : running ? 1.05 : 0.72;
        const follows = kind === "thing" && phase === "follow";
        if (follows) {
          const n = p.steps || 0;
          if (fol.n == null) fol.n = n;
          if (n !== fol.n) {
            fol.n = n;
            fol.after = false;
            if (m.speed > 0.3) fol.due = time + 0.17;
          } else if (p.speed < 0.2 && movedNow && !fol.after && time - fol.at > 0.5) {
            fol.after = true;
            fol.due = time + 0.05;
          } // the one after you stop
          if (fol.due != null && time >= fol.due) {
            point("thing-step", m, 0.9);
            fol.due = null;
            fol.at = time;
          }
        }
        /* The Borrowed's steps are yours, a beat late (2026-12-05, docs/HORROR.md "The Borrowed": a delay between your own
           movement and its echo is what made people in Blanke's lab feel somebody behind them). Each of your steps comes
           again a sixth of a second later from where he stands, on the ground he stands on, and one more after you stop;
           none while your light is on him or he is not there. */
        // ...except when his steps sprint at you, and nobody is there (`ghost` in mobs.js): running, loud, coming closer.
        // One every 1.3 m: at 4.5 m/s that is 3.5 a second, a hard sprint; .9 made it 5, a drumroll (2026-12-09).
        if (kind === "borrowed" && m.who === p.id && m.ghost) {
          const g = m.ghost;
          if (g.gait - (bor.run || 0) >= 1.3 || g.gait < (bor.run || 0)) {
            bor.run = g.gait;
            const fl = world.floorAt ? world.floorAt(world.levels[m.level], g.x, g.y) : "stone";
            point(`${fl}-run`, { x: g.x, y: g.y, level: m.level }, 1.4);
          }
        } else if (kind === "borrowed") bor.run = 0;
        /* ...and only for the first 8 to 10 minutes of a visit (Ric, 2026-12-16: "echo footsteps to 8-10 min"): a whole
           visit of doubled steps was more annoying than scary. Which, from when he came (`born`), so it is the same each
           time the scene looks, and spends none of the world's dice. */
        const echoFor = 480 + 120 * (Math.abs(Math.sin((m.born || 0) * 12.9898) * 43758.5453) % 1 || 0),
          echoes = kind === "borrowed" && m.who === p.id && !m.ghost && time - (m.born || 0) < echoFor;
        if (echoes) {
          const n = p.steps || 0,
            quiet = m.lit || m.gone > time;
          if (bor.n == null) bor.n = n;
          if (n !== bor.n) {
            bor.n = n;
            bor.after = false;
            if (!quiet && !p.crawl && !p.squeeze) bor.due = time + 0.17;
          } else if (p.speed < 0.2 && !bor.after && time - bor.at < 1.2 && time - bor.at > 0.3) {
            bor.after = true;
            if (!quiet) bor.due = time + 0.25;
          }
          if (bor.due != null && time >= bor.due) {
            const fl = world.floorAt ? world.floorAt(world.levels[m.level], m.x, m.y) : "stone";
            point(`${fl}-walk`, m, 0.5);
            bor.due = null;
            bor.at = time;
          }
        }
        if (
          !follows &&
          kind !== "borrowed" &&
          foot &&
          movedNow &&
          carry >= stride &&
          !["gone", "dot", "sleep", "hide", "down", "off", "relax", "seek", "bulge", "hand", "melt", "lying"].includes(
            phase
          )
        ) {
          if (kind !== "wax" || !m.watched) point(foot, m, kind === "borrowed" ? 0.35 : 1);
          carry %= stride;
        }
        const changed = old && old.phase !== phase;
        const attacked = old && (m.rest || 0) > old.rest + 0.1;
        if (attacked) {
          const name = {
            thing: "thing-attack",
            buried: "buried-attack",
            bones: "skeleton-attack",
            demon: "demon-attack"
          }[kind];
          if (name) point(name, m);
        }
        // skeletons: they go to pieces when struck, and click their jaws when they get up to come on again
        if (kind === "bones" && changed && ["down", "dead"].includes(phase)) point("skeleton-collapse", m);
        if (
          kind === "bones" &&
          !movedNow &&
          !["off", "down", "dead"].includes(phase) &&
          Math.hypot(m.x - p.x, m.y - p.y) < 7
        )
          loop("skeleton-idle", m, id + ":idle", 0.8);
        if (kind === "bones" && changed && old.phase === "down") point("jaw-clack", m);
        if (kind === "thing" && phase !== "gone" && movedNow && (!follows || Math.hypot(m.x - p.x, m.y - p.y) < 5))
          loop("thing-breath", m, id + ":breath", 0.4);
        /* a Seven asleep is never silent (Ric, 2026-12-05: "the ball should make some noise so its easier to see"): a wet
           clicking breath you hear before your light finds it */
        if (kind === "seven" && (phase === "sleep" || phase === "hide"))
          loop("seven-ball", m, id + ":ball", 1, m.t || 0);
        if (kind === "buried") {
          if (phase === "bulge") loop("stone-grind", { ...m, x: m.wx, y: m.wy }, id + ":grind", 0.7, m.t);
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
        if (kind === "cataphiles" && ((changed && phase === "chase") || (attacked && phase === "chase")))
          point("cataphile-shout", m);
        if (kind === "demon" && ((!old && m.t < 0.2) || changed) && ["lying", "down"].includes(phase))
          point("demon-rise", m);
        if (kind === "ankou" && phase === "walk" && movedNow) {
          const at = { ...m, x: m.cx, y: m.cy };
          loop("cart-creak", at, id + ":wheel", 1, m.gait / 0.8);
          loop("ankou-fiddle", at, id + ":fiddle", 0.45, m.gait / 0.8);
        }
        if (kind === "ankou" && changed && phase === "kneel") point("cloth", m);
        if (kind === "washer") {
          if (movedNow && ["swim", "hold"].includes(phase)) loop("washer-swim", m, id + ":water", 0.6);
          if (changed && ["look", "under"].includes(phase)) point("washer-grab", m, 0.45);
        }
        if (kind === "priest") {
          loop(phase === "mass" ? "priest-song" : "priest-reversed", m, id + ":song", phase === "mass" ? 0.6 : 1.4);
          const key = "priest:" + m.level + ":" + m.x;
          if (!signals.has(key) && Math.hypot(p.x - m.x, p.y - m.y) < 18) {
            signals.add(key);
            point("priest-bell", m);
          }
        }
        // his whisper: barely there far off, at your ear when he is on you (Ric, 2026-12-05). The cue already falls off
        // straight with distance; the cube on top makes the last few metres do most of the rising, the way a thing
        // coming closer is heard to (Neuhoff's looming bias, docs/HORROR.md "The Borrowed"). In your light it stops dead:
        // he stares in silence, and when you look away it starts again, nearer.
        if (kind === "borrowed" && m.who === p.id && !m.lit) {
          const c = Math.max(0, 1 - Math.hypot(p.x - m.x, p.y - m.y) / 30);
          loop("borrowed-whisper", m, id + ":whisper", 0.05 + 0.95 * c * c * c);
        }
        if (kind === "acolytes" && phase === "round") loop("acolyte-cry", m, id + ":cry", 0.5);
        if (kind === "voisin") loop("voisin-music", m, id + ":harpsichord", 0.5);
        if (kind === "lady") loop("lady-hum", m, id + ":hum", 0.5);
        if (kind === "choir") {
          if (phase === "sing") loop("choir-song", m, id + ":song", 0.8);
          if (phase === "pray")
            for (let i = 1; i <= 7; i++)
              loop(
                "choir-prayer-" + i,
                m,
                id + ":prayer:" + i,
                (m.inside || []).includes(p.id) ? 1 : 0.28,
                Math.max(0, m.t - 1.5)
              );
          if (phase === "red") loop("choir-laugh", m, id + ":laugh", 1, Math.max(0, m.t - 7.5));
          if (changed && phase === "shut") {
            point("choir-door", m);
            point("cross-turn", m);
          }
          if (changed && phase === "black") point("flame-out", m);
          if (changed && phase === "after") point("door-open", m);
        }
        if (kind === "operator") {
          if (["walk", "hunt", "home", "mend"].includes(phase)) loop("operator-hum", m, id + ":hum");
          loop("switchboard", { ...m, x: m.bx, y: m.by }, id + ":board");
          if (movedNow && phase !== "mend") loop("wire-drag", m, id + ":wire", 0.6);
        }
        previous.set(m, { id, x: m.x, y: m.y, gait: m.gait || 0, carry, phase, rest: m.rest || 0 });
      }
      // twenty or thirty red ones running (mobs.js `rushAt`): steps for the nearest six only, or they would take every voice
      const rush = (state.reds || []).filter(m => m.phase === "rush" && m.level === p.level),
        nearest = rush
          .slice()
          .sort((a, b) => Math.hypot(a.x - p.x, a.y - p.y) - Math.hypot(b.x - p.x, b.y - p.y))
          .slice(0, 6);
      if (world.thing) actor("thing", world.thing);
      for (const kind of [
        "buried",
        "swallower",
        "wax",
        "seven",
        "bones",
        "reader",
        "cataphiles",
        "acolytes",
        "hooded",
        "demon",
        "ankou",
        "washer",
        "priest",
        "borrowed",
        "reds",
        "voisin",
        "lady",
        "choir",
        "operator"
      ])
        for (const [i, m] of (state[kind] || []).entries())
          if (kind !== "reds" || m.phase !== "rush" || nearest.includes(m)) actor(kind, m, i);
      /* The rest of the running red ones: a pattering all through them, and laughing, from wherever they have got to. */
      if (rush.length && time >= swarmAt) {
        swarmAt = time + 0.45;
        const m = rush[Math.floor(Math.random() * rush.length)];
        point("red-patter-far", m, 1);
        if (Math.random() < 0.3) point("red-giggle-far", rush[Math.floor(Math.random() * rush.length)], 0.9);
      }
      for (const ph of state.phones || [])
        if (ph.ring && ph.level === p.level) loop("phone-ring", ph, "ring:" + ph.num);
      const warning = (state.dust || []).find(
        d => d.rattle && d.level === p.level && time - d.t < 0.2 && Math.hypot(p.x - d.x, p.y - d.y) < 10
      );
      if (warning && time - rattleAt > 0.35) {
        point("bones-rattle", warning, 0.5);
        rattleAt = time;
      }
      for (const c of state.candles || [])
        if (c.level === p.level && time >= c.out && !previous.has(c)) {
          if (time - c.out < 0.2) point("flame-out", c, 0.5);
          previous.set(c, {});
        }
      for (const shot of state.shots || [])
        if (!previous.has(shot)) {
          const by = shot.who != null && world.players && world.players.find(q => q.id === shot.who),
            arm = by ? by.arm : "rifle";
          point(["pistol", "rifle", "revolver"].includes(arm) ? arm + "-shot" : "gunshot", shot);
          previous.set(shot, {});
        }
      for (const m of state.mares || [])
        if (m.run === p.id && !m.kill) {
          const n = Math.floor((time - m.t) / 0.23),
            old = previous.get(m);
          if (!old || n !== old.note) point("mare-step", m);
          previous.set(m, { note: n });
        }
      // the wisp's steps are your own, played with yours (sounds.js, "step"), so there is nothing to play for it here
      /* The third man digging in the wall beside you (HORROR-2): keeping pace while you move and stopping a beat after
         you stop, so stopping is how you hear that it was him; silent under the red candle and at his ending. */
      for (const m of state.third || [])
        if (m.who === p.id && m.level === p.level) {
          const old = previous.get(m) || { moved: -1e9 };
          if (p.speed > 0.3) old.moved = time;
          previous.set(m, old);
          if (!m.red && !m.end && time - old.moved < 0.5)
            loop("tm-dig-wall", { x: m.wx, y: m.wy, level: m.level }, "third:dig", 0.9);
        }
      // the mechanic's machines going, and the water: pouring in on floor 2 till the floodgate is down
      const works = world.works;
      if (works && works.live()) {
        const [G, P, F] = works.PLACES,
          [, pump, gate] = works.state.m,
          left = works.left(),
          near = q => q.level === p.level && Math.hypot(q.x - p.x, q.y - p.y) < 48,
          hear = (on, name, q, k = 1) => on && loop(name, q, name + q.m, k);
        if (near(G)) hear(works.running(0), "works-hum", G);
        if (near(P)) {
          const run = works.running(1);
          hear(run || (pump && pump.on), "works-hum", P, 0.9);
          hear(left > 0.02, "works-below", P, left);
          if (pump && !run) {
            const at = works.at(1);
            hear(pump.vent > 0.4 && pump.press > 0.02, "works-jet", P);
            hear(
              at.some(q => q.fix.tip),
              "works-pour",
              P
            );
            hear(pump.speed > 0.3 && pump.gears.some(q => !q.stuck && q.oil < 0.25), "works-squeal", P);
            hear(pump.work > 0.2, "works-creak", P, 0.8);
            hear(pump.press > 0.8, "works-roar", P);
          }
        }
        /* The washerwoman's humming (Ric, 2026-12-25): always from where she is. The swell is for the one she has picked;
           the others go on hearing what they heard, and it stops for everybody at once. Now and then, wading, your own
           splashing goes on a moment after you stop. */
        const her = works.state.her;
        if (her && p.level === 1) {
          const by = works.HER.by;
          if (her.hum > 0) loop("washer-hum", her, "her:hum", her.prey === p.id ? her.hum : Math.min(by, her.hum));
          if (her.ph === "by") loop("washer-glide", her, "her:by");
          const wading = !p.fix && !p.held && works.current(1, p.x, p.y);
          if (wading && p.speed > 0.15) mock.walked += step;
          else if (mock.walked > 2.5 && wading && her.ph === "lurk" && mock.n < 2) {
            mock.n++;
            mock.walked = 0;
            mock.due = [time + 0.8, time + 1.4];
            mock.at = { x: p.x - wading.x * 1.6, y: p.y - wading.y * 1.6, level: 1 };
          } else mock.walked = 0;
          while (mock.due.length && time >= mock.due[0]) {
            mock.due.shift();
            point("water-walk", mock.at, 0.9);
          }
        }
        if (near(F)) {
          hear(left > 0.02, "works-rush", F, 0.4 + 0.6 * left);
          hear(gate && gate.leak, "works-spray", F);
          hear(gate && gate.moving > 0.5, "works-grind", F);
        }
      }
      // `mobs.seat()` initializes districts on first call. Never call it from
      // playback: the ritual already leaves this timed cross in public state.
      const ritual = (state.crosses || []).find(c => c.big && c.level === p.level && c.t > time);
      if (
        ritual &&
        (state.hooded || []).some(
          m => m.level === p.level && !m.dead && m.phase !== "aim" && Math.hypot(m.x - ritual.x, m.y - ritual.y) < 3
        )
      )
        loop("hooded-chant", ritual, "hooded:ritual", 0.75);
      if (inHall || hush) loops.length = 0;
      audio.keep(loops);
    }
    return { read, reset };
  };
})(typeof self !== "undefined" ? self : this);
