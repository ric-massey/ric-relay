/* PLAYS — one round of a game, counted
   ────────────────────────────────────────────────────────────────────────────
   Loaded by every game page beside visit.js (which counts page views; this
   counts playing). The game says when a round really begins and how it ended,
   and this measures the time somebody was actually playing it:

       PLAYS.begin('tetris', { mode: 'sprint', resumed: false, facts: {…} })
       PLAYS.note({ score: 1200 })       // facts so far; the last word wins
       PLAYS.add('changes')              // one more of something
       PLAYS.end('lost', { score: 1200 })

   Call them as `window.PLAYS?.begin(…)`: a game must play the same when this
   file did not load. Begin a round at the first real move, never when a board
   is laid out, or opening a page would count as playing it.

   Ric, 2026-12-28: "record a few meaningful events instead of sending every
   movement to Cloudflare". So a round is ONE row at the other end. Each beacon
   carries the whole round so far and replaces the last, sent when the round is
   15 seconds old, every five minutes after that, when the page is put away,
   and at the end. A round shorter than 15 seconds is one beacon.

   What is sent: visit.js's random browser and session ids, a random id for the
   round, the game, its mode, whether it is a saved round carried on, seconds
   actively played and seconds since it began, how it ended, and the facts
   listed for that game in worker/plays.mjs (anything else is dropped there).
   Never a name, initials, anything typed, or a position.

   ACTIVE time: the page is in front, a round is going, and there was a key, a
   touch, the mouse or a controller within the last minute. A longer silence
   counts as one minute, so a long think at chess counts and a tab left open
   on a desk does not.

   Not counted, as in visit.js: file://, automation (navigator.webdriver, every
   test here included), a page inside a frame, and a device told to be ignored
   (`visit:ignore`, the button on /admin and /visitors). It never throws. */
(function () {
  'use strict';
  var IDLE = 60 * 1000, FIRST = 15 * 1000, EVERY = 5 * 60 * 1000;
  var ID = /^[a-z0-9-]{8,40}$/;
  var nothing = { begin: function () {}, note: function () {}, add: function () {}, end: function () {}, on: function () { return false; } };
  try {
    if (location.protocol === 'file:' || navigator.webdriver || window.top !== window) { window.PLAYS = nothing; return; }
    var ls = window.localStorage;
    ls.getItem('visit:ignore');          // storage blocked: this throws, and nothing is counted
    var HOST = /^(localhost|127\.0\.0\.1)$/.test(location.hostname)
      ? location.origin
      : 'https://training-log.rmbuster82.workers.dev';

    var run = null;      // the round going on, or null
    var gone = false;    // the page is being closed: a game tidying itself up then has not been given up by anybody
    var last = 0;        // when a hand was last on it; 0 while the page is away

    var rid = function () {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
      return (Date.now().toString(36) + Math.random().toString(36).slice(2) + Math.random().toString(36).slice(2)).slice(0, 32);
    };
    var bank = function () {
      if (!run || !last) return;
      var now = Date.now();
      run.active += Math.max(0, Math.min(IDLE, now - last));
      last = now;
    };
    var send = function () {
      if (!run || ls.getItem('visit:ignore') === '1') return;
      /* visit.js makes both ids; read when there is something to send, because it loads later. The session is
         kept alive from here too: visit.js stops after half an hour of one page, and a game can last longer. */
      var v = ls.getItem('visit:id'), s = null;
      try { s = JSON.parse(ls.getItem('visit:session') || 'null'); } catch (e) {}
      if (!ID.test(v || '') || !s || !ID.test(s.id || '')) return;
      if (!run.s) run.s = s.id;
      if (s.id === run.s) ls.setItem('visit:session', JSON.stringify({ id: s.id, at: Date.now() }));
      run.sent = Date.now();
      var body = JSON.stringify({ v: v, s: run.s, i: run.id, g: run.game, m: run.mode, r: run.resumed ? 1 : 0, n: ++run.n,
        a: Math.round(run.active / 1000), w: Math.round((run.sent - run.at) / 1000), o: run.over, d: run.facts });
      if (navigator.sendBeacon && navigator.sendBeacon(HOST + '/play', body)) return;
      fetch(HOST + '/play', { method: 'POST', body: body, keepalive: true, mode: 'no-cors' }).catch(function () {});
    };
    var safe = function (f) { return function () { try { return f.apply(null, arguments); } catch (e) {} }; };
    var take = function (facts) {
      for (var k in facts || {}) if (facts[k] !== undefined && facts[k] !== null) run.facts[k] = facts[k];
    };

    var end = function (how, facts) {
      if (!run) return;
      take(facts); bank(); run.over = gone && how !== 'saved' ? '' : how || 'done'; send(); run = null;
    };
    window.PLAYS = {
      /* A round begun over another one ends that one: it was given up for this. */
      begin: safe(function (game, o) {
        o = o || {};
        end('quit');
        run = { id: rid(), game: game, mode: o.mode || '', resumed: !!o.resumed, at: Date.now(), sent: 0, active: 0, n: 0, over: '', facts: {} };
        last = document.visibilityState === 'visible' ? Date.now() : 0;
        take(o.facts);
      }),
      note: safe(function (facts) { if (run) take(facts); }),
      add: safe(function (k, n) { if (run) run.facts[k] = (run.facts[k] || 0) + (n === undefined ? 1 : n); }),
      end: safe(end),
      on: function (game) { return !!run && (!game || run.game === game); }
    };

    /* a hand on it */
    var hand = function () { if (last) bank(); };
    ['pointerdown', 'pointermove', 'keydown', 'wheel', 'touchmove'].forEach(function (t) {
      window.addEventListener(t, hand, { passive: true, capture: true });
    });
    var pads = function () {
      var L = navigator.getGamepads ? navigator.getGamepads() : [];
      for (var i = 0; i < L.length; i++) {
        var p = L[i]; if (!p) continue;
        for (var b = 0; b < p.buttons.length; b++) if (p.buttons[b].pressed) return true;
        for (var a = 0; a < p.axes.length && a < 4; a++) if (Math.abs(p.axes[a]) > 0.3) return true;
      }
      return false;
    };
    /* `ask` lets a game bring its facts up to date just before they are sent (PLAYS.ask = fn). */
    var fresh = function () { if (run && typeof window.PLAYS.ask === 'function') { try { window.PLAYS.ask(); } catch (e) {} } };
    setInterval(safe(function () {
      if (!run || !last) return;
      if (pads()) hand();
      var now = Date.now();
      /* Nobody there for a minute: nothing new to say. */
      if (now - last > IDLE) return;
      if (run.n ? now - run.sent >= EVERY : now - run.at >= FIRST) { fresh(); if (!run) return; bank(); send(); }
    }), 2000);
    var away = safe(function () { if (!run || !last) return; fresh(); if (!run) return; bank(); last = 0; send(); });
    document.addEventListener('visibilitychange', safe(function () {
      if (document.visibilityState === 'visible') { if (run) last = Date.now(); } else away();
    }));
    /* capture: before the game's own pagehide, which may end the round (OFFRAMP banks its points there) */
    window.addEventListener('pagehide', function () { away(); gone = true; }, true);
    window.addEventListener('pageshow', safe(function (e) { gone = false; if (e.persisted && run) last = Date.now(); }));
  } catch (e) { window.PLAYS = nothing; }
})();
