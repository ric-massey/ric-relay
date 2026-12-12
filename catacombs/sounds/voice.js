/* Catacombs — proximity voice chat (2026-12-06, Ric: "Proximity chat on Catacombs.... do it plz")
   ────────────────────────────────────────────────────────────────────────────
   In a server you hear the people near you, with their voices where they stand: loud beside you, faint thirty metres
   off, muffled through stone, and nobody at all on another floor. docs/MUSIC.md had the reason before there was any
   voice: "In multiplayer horror, the players are the soundtrack ... A friend's scream from the next tunnel does more
   than any track."

   How it travels. Every pair of people in a server has its own WebRTC audio link, straight between their two
   browsers, so five people is ten links. The game's own connection (KONDRITE's `net.js`) only reaches the host, so it
   carries the voice links' setting-up messages: a guest's goes to the host, who passes it on (`multi.js`, `t: "v"`).
   Of each pair, the one with the lower player number makes the offer, so two never cross.

   What it never does. It is the page's own, like the sounds: it reads the world and never writes it, never goes through
   `act`, is never saved and never in the fingerprint. No monster hears a voice: the rules cannot know what anybody
   said, because every copy of the world must come out the same.

   The microphone is only asked for when you first talk (hold V, or Talk on a phone) or choose Always on, and it is
   let go when you leave the server or turn voice off.                                                              */
(function (root) {
  "use strict";
  /* Full voice within NEAR metres, nothing past FAR, falling off as the square between. Through stone (no straight line
     between you) a voice is THROUGH as loud and loses everything above MUFFLE Hz. A voice is SPOKE loud (RMS) or more
     to count as talking, and stays shown HOLD ms after the last word, so a name does not flicker between words. */
  const NEAR = 2,
    FAR = 30,
    THROUGH = 0.55,
    MUFFLE = 700,
    OPEN = 16000,
    SPOKE = 0.012,
    HOLD = 450;
  const TRIES = 5,
    RETRY = 4000,
    WAIT = 15000,
    BIG = 20000;

  /* How loud `q` is to `p`, and from which side: a pure function of where they are, so the test can hold it. `clear`
     says whether there is a straight way between them (the page asks the ground; null means not asked yet). On the
     surface, everybody who is up there hears everybody else who is: it is the one place there is no stone.
     Somebody on the surface, choosing where to go in, also hears and is heard by everybody below, full and from the
     middle, like a radio (2026-12-10, Ric: "make it so you can hear people before you choose a place to spawn in so
     you can comunicate about a gameplan"). Below, two people still only hear each other by distance. */
  function hear(p, q, clear) {
    const none = { gain: 0, pan: 0, through: false };
    if (!p || !q || p === q) return none;
    if (p.out || q.out) return { gain: 1, pan: 0, through: false };
    if (p.dead || q.dead || p.level !== q.level) return none;
    const d = Math.hypot(q.x - p.x, q.y - p.y);
    if (!(d < FAR)) return none;
    const t = d <= NEAR ? 0 : (d - NEAR) / (FAR - NEAR),
      through = clear === false;
    return {
      gain: (1 - t) * (1 - t) * (through ? THROUGH : 1),
      pan: Math.max(-1, Math.min(1, (q.x - p.x) / 6)),
      through
    };
  }

  /* `o`: send(to, d) a message to player `to`; me() your player number, or null while you have none; peers() everybody
     else's numbers; live() whether you are in a server; ice() the ICE servers; world(); mode() "push", "open" or "off";
     volume() for voices, 0 to 1.5; and told(what) for the page to say something ("asking", "live", "denied"). */
  function create(o) {
    const R = root,
      peers = new Map(),
      early = new Map(); // early: candidates that came before their offer, by player
    let ctx = null,
      master = null,
      mic = null,
      micState = "none",
      talking = false,
      wasOn = false,
      closed = true;
    const now = () => (R.performance ? R.performance.now() : Date.now());
    const RTC = () => R.RTCPeerConnection;
    const track = () => (mic && mic.getAudioTracks()[0]) || null;
    const sending = () => !!track() && (o.mode() === "open" || (o.mode() === "push" && talking));

    /* The voices have their own AudioContext, made in a click or a key (a browser will not start one otherwise) and
       woken again by the next if the browser put it to sleep. */
    function wake() {
      if (!ctx) {
        const AC = R.AudioContext || R.webkitAudioContext;
        if (AC) {
          try {
            ctx = new AC();
            master = ctx.createGain();
            master.connect(ctx.destination);
          } catch (e) {
            ctx = null;
          }
        }
      }
      if (ctx && ctx.state === "suspended") ctx.resume().catch(() => {});
      for (const e of peers.values()) if (e.stream && !e.src) hook(e, e.stream);
    }
    if (R.addEventListener) {
      R.addEventListener("pointerdown", wake, true);
      R.addEventListener("keydown", wake, true);
    }

    function wantMic() {
      if (mic || micState === "asking" || micState === "denied") return;
      const md = R.navigator && R.navigator.mediaDevices;
      if (!md || !md.getUserMedia) {
        micState = "denied";
        o.told && o.told("denied");
        return;
      }
      micState = "asking";
      o.told && o.told("asking");
      md.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
        video: false
      })
        .then(s => {
          if (closed || o.mode() === "off") {
            for (const t of s.getTracks()) t.stop();
            micState = "none";
            return;
          }
          mic = s;
          micState = "live";
          apply();
          for (const e of peers.values()) give(e);
          o.told && o.told("live");
        })
        .catch(() => {
          micState = "denied";
          o.told && o.told("denied");
        });
    }
    function dropMic() {
      if (mic) for (const t of mic.getTracks()) t.stop();
      mic = null;
      if (micState !== "denied") micState = "none";
    }
    // a held key is a live track; let go, the track sends silence (no new offer needed either way)
    function apply() {
      const t = track();
      if (t) t.enabled = sending();
    }
    function give(e) {
      if (e.tx && e.tx.sender) e.tx.sender.replaceTrack(track()).catch(() => {});
    }

    /* ---- one link to one other player ---- */
    function close(e) {
      if (!e) return;
      e.dead = true;
      if (e.pc) {
        try {
          e.pc.close();
        } catch (_) {}
        e.pc = null;
      }
      for (const n of [e.src, e.filter, e.gain, e.pan, e.meter])
        if (n)
          try {
            n.disconnect();
          } catch (_) {}
      if (e.audio) {
        try {
          e.audio.pause();
          e.audio.srcObject = null;
        } catch (_) {}
      }
      e.src = e.filter = e.gain = e.pan = e.meter = e.audio = e.stream = e.tx = null;
    }
    function forget(pid) {
      close(peers.get(pid));
      peers.delete(pid);
    }
    function peer(pid, offerer, n) {
      const e = {
        pid,
        offerer,
        n,
        pc: null,
        tx: null,
        cands: [],
        at: now(),
        tries: (peers.get(pid) || {}).tries || 0,
        dead: false
      };
      forget(pid);
      peers.set(pid, e);
      const pc = (e.pc = new (RTC())({ iceServers: o.ice() }));
      pc.onicecandidate = ev => {
        if (ev.candidate && !e.dead)
          o.send(pid, { k: "c", n, c: ev.candidate.toJSON ? ev.candidate.toJSON() : ev.candidate });
      };
      pc.ontrack = ev => {
        if (!e.dead) hook(e, (ev.streams && ev.streams[0]) || new R.MediaStream([ev.track]));
      };
      pc.onconnectionstatechange = () => {
        if (e.dead) return;
        const s = pc.connectionState;
        if (s === "connected") {
          e.up = true;
          e.tries = 0;
        }
        if (s === "failed") again(e);
      };
      return e;
    }
    /* A link that failed is tried again by whoever offers, a few times, then left until the other side says hello. */
    function again(e) {
      const pid = e.pid,
        tries = e.tries + 1;
      close(e);
      if (!e.offerer) {
        peers.delete(pid);
        return;
      }
      peers.set(pid, { pid, offerer: true, dead: true, tries, retryAt: tries < TRIES ? now() + RETRY : Infinity });
    }
    async function offer(pid) {
      const e = peer(pid, true, Math.floor(Math.random() * 1e9));
      try {
        e.tx = e.pc.addTransceiver("audio", { direction: "sendrecv" });
        give(e);
        await e.pc.setLocalDescription(await e.pc.createOffer());
        if (!e.dead) o.send(pid, { k: "o", n: e.n, s: e.pc.localDescription.sdp });
      } catch (err) {
        if (!e.dead) again(e);
      }
    }
    async function answer(from, d) {
      const e = peer(from, false, d.n),
        before = early.get(from) || [];
      early.delete(from);
      for (const [n, c] of before) if (n === d.n) e.cands.push(c);
      try {
        await e.pc.setRemoteDescription({ type: "offer", sdp: d.s });
        if (e.dead) return;
        e.tx =
          e.pc.getTransceivers().find(t => t.receiver && t.receiver.track && t.receiver.track.kind === "audio") ||
          e.pc.getTransceivers()[0];
        if (e.tx) {
          e.tx.direction = "sendrecv";
          give(e);
        }
        await e.pc.setLocalDescription(await e.pc.createAnswer());
        if (e.dead) return;
        o.send(from, { k: "a", n: e.n, s: e.pc.localDescription.sdp });
        flush(e);
      } catch (err) {
        if (!e.dead) forget(from);
      }
    }
    function flush(e) {
      for (const c of e.cands.splice(0)) e.pc.addIceCandidate(c).catch(() => {});
    }

    /* A voice in: through a filter (for stone), a gain (for distance) and a pan (for side). Chrome plays a far browser's
       audio into an AudioContext only while an element is playing it too, so a muted one does; without an AudioContext
       at all, that element plays it, at the right loudness but from the middle. */
    function hook(e, stream) {
      e.stream = stream;
      if (!e.audio && R.Audio) {
        const a = new R.Audio();
        a.autoplay = true;
        a.muted = !!ctx;
        a.srcObject = stream;
        const p = a.play && a.play();
        if (p && p.catch) p.catch(() => {});
        e.audio = a;
      }
      if (!ctx || e.src) return;
      if (e.audio) e.audio.muted = true;
      try {
        e.src = ctx.createMediaStreamSource(stream);
        e.filter = ctx.createBiquadFilter();
        e.filter.type = "lowpass";
        e.filter.frequency.value = OPEN;
        e.gain = ctx.createGain();
        e.gain.gain.value = 0;
        e.src.connect(e.filter);
        e.filter.connect(e.gain);
        let end = e.gain;
        if (ctx.createStereoPanner) {
          e.pan = ctx.createStereoPanner();
          end.connect(e.pan);
          end = e.pan;
        }
        end.connect(master);
        // a meter on the voice as it arrives, before distance, so the page can show who is talking (`talkers`)
        if (ctx.createAnalyser) {
          e.meter = ctx.createAnalyser();
          e.meter.fftSize = 512;
          e.src.connect(e.meter);
          e.buf = new Float32Array(e.meter.fftSize);
        }
      } catch (err) {
        e.src = null;
        if (e.audio) e.audio.muted = false;
      }
    }

    /* ---- what comes from the others ---- */
    function message(from, d) {
      if (!Number.isInteger(from) || !d || typeof d !== "object" || typeof d.k !== "string") return;
      if (closed && d.k !== "o") return;
      const e = peers.get(from),
        me = o.me();
      if (d.k === "o") {
        if (typeof d.s !== "string" || d.s.length > BIG || !Number.isInteger(d.n)) return;
        if (o.mode() === "off" || !o.live()) {
          o.send(from, { k: "no" });
          return;
        }
        if (me != null && from > me) return; // ours to offer: theirs crossed it, and ours wins
        if (!RTC()) return;
        answer(from, d);
      } else if (d.k === "a") {
        if (e && e.pc && e.offerer && e.n === d.n && typeof d.s === "string" && d.s.length <= BIG)
          e.pc
            .setRemoteDescription({ type: "answer", sdp: d.s })
            .then(() => flush(e))
            .catch(() => again(e));
      } else if (d.k === "c") {
        if (!d.c || typeof d.c !== "object") return;
        if (e && e.pc && e.n === d.n) {
          if (e.pc.remoteDescription) e.pc.addIceCandidate(d.c).catch(() => {});
          else if (e.cands.length < 60) e.cands.push(d.c);
        }
        // a candidate can overtake the offer it belongs to; kept for it, a few, from somebody who offers to us
        else if (me == null || from < me) {
          const l = early.get(from) || [];
          if (l.length < 60) {
            l.push([d.n, d.c]);
            early.set(from, l);
          }
        }
      }
      // they have voice off, or are not there: leave them until they say hello
      else if (d.k === "no" || d.k === "gone" || d.k === "bye") {
        if (e) {
          close(e);
          peers.set(from, { pid: from, offerer: !!e.offerer, dead: true, tries: TRIES, retryAt: Infinity });
        } else if (d.k !== "bye") peers.set(from, { pid: from, dead: true, tries: TRIES, retryAt: Infinity });
      }
      // back on: whoever offers starts again on the next tick. A link already going is left alone, so two people turning
      // voice on at once do not knock down the link one of them has just offered.
      else if (d.k === "hi") {
        if (!e || e.dead) forget(from);
      }
    }

    /* ---- every frame ---- */
    let lastCheck = 0;
    function tick() {
      const on = o.live() && o.mode() !== "off",
        me = o.me();
      if (!on) {
        if (!closed) stop();
        return;
      }
      if (closed) {
        closed = false;
        wasOn = false;
      }
      if (me == null) return;
      const list = o.peers().filter(pid => pid !== me),
        t = now();
      if (!wasOn) {
        wasOn = true;
        for (const pid of list) o.send(pid, { k: "hi" });
      }
      for (const pid of [...peers.keys()]) if (!list.includes(pid)) forget(pid);
      if (RTC())
        for (const pid of list) {
          if (pid < me) continue; // theirs to offer
          const e = peers.get(pid);
          if (!e || (e.dead && t >= e.retryAt)) offer(pid);
          else if (!e.dead && !e.up && t - e.at > WAIT) again(e); // offered, and nothing came back
        }
      if (o.mode() === "open") wantMic();
      apply();
      // loudness, side and stone, for everybody we can hear; the ground is asked about each one four times a second
      const w = o.world(),
        p = w && w.me,
        check = t - lastCheck > 250;
      if (check) lastCheck = t;
      const vol = Math.max(0, Math.min(1.5, +o.volume() || 0));
      for (const e of peers.values()) {
        if (!e.stream) continue;
        const q = w && w.players[e.pid];
        if (check || e.clear == null) e.clear = clearWay(w, p, q);
        const h = hear(p, q, e.clear),
          g = h.gain * vol;
        if (e.meter && e.meter.getFloatTimeDomainData) {
          e.meter.getFloatTimeDomainData(e.buf);
          let sum = 0;
          for (const x of e.buf) sum += x * x;
          if (Math.sqrt(sum / e.buf.length) >= SPOKE) e.spoke = t;
        }
        if (e.gain && ctx) {
          const at = ctx.currentTime;
          e.gain.gain.setTargetAtTime(g, at, 0.05);
          e.filter.frequency.setTargetAtTime(h.through ? MUFFLE : OPEN, at, 0.08);
          if (e.pan) e.pan.pan.setTargetAtTime(h.pan, at, 0.05);
        } else if (e.audio && !e.audio.muted) e.audio.volume = Math.min(1, g);
      }
    }
    /* Is there a straight way from p to q? The ground's own ray, as the rules' `open` asks it; only for somebody near
       enough to hear, and never somebody on another floor, so no far ground is dug for it. */
    function clearWay(w, p, q) {
      if (!w || !p || !q || p.out || q.out || p.level !== q.level) return null;
      const d = Math.hypot(q.x - p.x, q.y - p.y);
      if (d >= FAR) return null;
      if (d < 0.05) return true;
      const l = w.levels && w.levels[p.level];
      if (!l || typeof l.ray !== "function") return null;
      try {
        return l.ray(p.x, p.y, Math.atan2(q.y - p.y, q.x - p.x), d) >= d - 0.06;
      } catch (e) {
        return null;
      }
    }
    /* Out of the server, or voice off: every link goes, and the microphone with them. */
    function stop() {
      if (o.live()) for (const pid of peers.keys()) o.send(pid, { k: "bye" });
      for (const pid of [...peers.keys()]) forget(pid);
      early.clear();
      dropMic();
      talking = false;
      closed = true;
      wasOn = false;
    }
    /* Hold to talk. The first press asks for the microphone. */
    function talk(on) {
      talking = !!on;
      if (talking && o.live() && o.mode() !== "off") wantMic();
      apply();
    }
    return {
      message,
      tick,
      talk,
      stop,
      wake,
      /* what the page shows: whether you are being heard now, and what became of the microphone */
      get sending() {
        return !closed && sending();
      },
      get mic() {
        return micState;
      },
      get linked() {
        return [...peers.values()].filter(e => e.up && !e.dead).map(e => e.pid);
      },
      level(pid) {
        const e = peers.get(pid);
        return e && e.gain ? e.gain.gain.value : 0;
      },
      /* who is talking now: every player whose voice is coming in, whether or not you can hear them where you stand */
      talkers() {
        const t = now();
        return [...peers.values()].filter(e => !e.dead && e.spoke != null && t - e.spoke < HOLD).map(e => e.pid);
      }
    };
  }

  root.CatacombsVoice = { create, hear, NEAR, FAR, THROUGH, SPOKE, HOLD };
})(typeof self !== "undefined" ? self : this);
