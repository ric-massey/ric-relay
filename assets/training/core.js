/* TRAINING — the shared core
   ────────────────────────────────────────────────────────────────────────────
   The training room is three pages — home, calendar, races — and they need
   the same things: the runs off the watch, the climbing days, the board
   nights, the races, the notes, and the sessions ticked before the plan came
   off. This is where those live, once.

   ── there is no plan any more (2026-12-15) ──
   Ric: "no more plan on the website … make it just be a calendar of all the
   days I run and climb." Until then every day on these pages was a day OF THE
   PLAN, and what happened was folded in underneath what was meant to. Now a
   day is only what happened: a run Strava pushed, a climb in the climbing
   log, a night on a board, a race he put on the calendar, a note. The plan
   lives on in projects/training/plan/ (gitignored); nothing here reads it.

   "All past stuff can stay": the ticks made against the plan before then are
   frozen, with their titles, in assets/training/history.json
   (projects/training/freeze-history.mjs made it). They are shown as what got
   done on that day and never change — there is nothing left to tick.

   The split is by RESPONSIBILITY, not by page. Anything that answers "what
   happened" is here. Anything that decides "what does THIS page look like"
   stays in the page. So a run panel, the notes block and the race form are
   all here; the month grid is in calendar.html, the week tiles are in
   training.html, and neither knows about the other.

   ── the one thing to know before editing ──
   A note or a race changes state that several views are looking at. This
   module does not know which, so it does not try: every page registers one
   callback with onChange(), and everything in here that mutates state calls
   changed() when it is done. The page decides what to repaint.

   Load order on every page:
       assets/owner.js            Owner.*  — the sign-in and the write queue
       projects/climbing/climb-host.js
       projects/climbing/climb-media.js
       assets/training/core.js    this file
   then the page's own script, which calls Training.load().

   Owner mode is a rendering hint; assets/owner.js says why at length. The
   Worker is what refuses a write. */
(function (global) {
  'use strict';

  /* The page's repaint, registered with onChange(). Defaults to doing nothing
     so a page that only reads — or one still being written — cannot throw. */
  let ONCHANGE = () => {};
  const changed = () => ONCHANGE();

  /* 127.0.0.1 is local too, as visit.js has it: a dev token sent to the live
     Worker from there counted toward Ric's lockout (bug sweep B2-9). */
  const LOG_HOST = /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(location.origin)
    ? location.origin
    : 'https://training-log.rmbuster82.workers.dev';
  /* ── where the data lives, from wherever this page is ──
     These were plain relative paths while there was one training page, at the
     root, and they worked by luck of depth. The moment the section grew pages
     under projects/training/ they resolved against THAT directory and fetched
     four 404s, which the soft-fetch helpers below turn into an empty plan and
     a blank page rather than an error — so it failed silently, which is worse.

     The root is read off this script's own src, the same trick and for the same
     reason as assets/training/nav.js: the dev server, a file:// open and the
     deployed site disagree about what location.pathname looks like, and the
     script's own URL is the one thing correct in all three. */
  const ROOT = (document.currentScript ? document.currentScript.src : '')
    .replace(/assets\/training\/core\.js.*$/, '');
  const HISTORY_URL = ROOT + 'assets/training/history.json';
  const CLIMB_URL = ROOT + 'assets/climbing/climb-days.json';
  const BOARD_URL = ROOT + 'projects/climbing/board-data.js';

  const ICON = { climb: '🧗', run: '🏃', body: '🧘', rest: '😴', race: '🏁' };
  const KINDNAME = { climb: 'Climb', run: 'Run', body: 'Body', rest: 'Rest', race: 'Race' };
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const isoOf = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const todayISO = () => isoOf(new Date());
  const pretty = iso => new Date(iso + 'T00:00:00').toLocaleDateString(undefined, { weekday: 'long', day: 'numeric', month: 'short' });

  let READY = false, LOG = {}, CLIMB_STATIC = {}, CLIMB_WEB = {}, RUNS = {}, BOARD = {};
  let HISTORY = {}, RACES = {};
  let LOG_STALE = false;          // showing cached state because the log was unreachable
  /* Which run panels are open. Held here rather than in the DOM so a
     re-render — and posting a note causes one — does not slam shut the run
     you were reading. */
  const RUNOPEN = new Set();

  /* ── the log cache ──
     Without this, opening the page with no signal renders every tick as
     unticked. Nothing is lost — it is all still in Cloudflare — but it looks
     exactly like data loss, which is the same alarming failure as the two
     private-note bugs, and it would arrive at the worst possible moment.

     Written after every read and every write, so it always includes anything
     still sitting in the offline queue. */
  const CACHE_KEY = 'trainingLogCache';
  const cacheLog = () => { try { localStorage.setItem(CACHE_KEY, JSON.stringify(LOG)); } catch (e) {} };
  const cachedLog = () => { try { return JSON.parse(localStorage.getItem(CACHE_KEY) || 'null'); } catch (e) { return null; } };

  /* The log as a visitor may see it: no private notes. */
  const publicView = log => {
    const out = {};
    for (const [iso, d] of Object.entries(log || {})) {
      out[iso] = { ...d, notes: (d.notes || []).filter(n => n.public !== false) };
    }
    return out;
  };

  /* Signing out has to take the private notes and the "only you" runs with
     it — off the screen and out of this browser. It used to repaint what was
     already loaded, and leave them in the cache, where a signed-out page with
     no signal showed them again. So: the cache goes public and the page loads
     afresh, as a visitor. */
  let wasOwner = false;
  Owner.init({ host: LOG_HOST, onChange: () => {
    if (wasOwner && !Owner.on()) {
      try { localStorage.setItem(CACHE_KEY, JSON.stringify(publicView(LOG))); } catch (e) {}
      location.reload();
      return;
    }
    wasOwner = Owner.on();
    changed();
  } });
  wasOwner = Owner.on();

  /* ── the day turning over ──
     "Today" was read once, when the page drew, and never again. A phone keeps
     a tab alive for days — Safari even restores it whole from its back/forward
     cache — so a calendar opened on the 30th was still sitting on September,
     with the 30th ringed as today, well into October. Nothing was wrong with
     the plan; the page had simply stopped looking at the clock.

     So the page looks again whenever it could have been away: coming back to
     the tab, being restored from the cache, regaining focus, and once a minute
     for a page left open on a desk across midnight. If the date moved, every
     page gets onNewDay(was, now) to re-anchor itself, then a normal repaint.

     Repaint only — no refetch. A refetch would replace LOG under any notes
     still sitting in the offline queue. */
  let SEEN_DAY = todayISO();
  let ONNEWDAY = () => {};
  function checkDay() {
    const now = todayISO();
    if (now === SEEN_DAY) return;
    const was = SEEN_DAY;
    SEEN_DAY = now;
    if (!READY) return;
    ONNEWDAY(was, now);
    changed();
  }
  document.addEventListener('visibilitychange', () => { if (!document.hidden) checkDay(); });
  global.addEventListener('pageshow', checkDay);
  global.addEventListener('focus', checkDay);
  setInterval(checkDay, 60 * 1000);

  /* ---------- data ---------- */
  async function load() {
    /* Everything is optional. A page that shows the runs with no climbs is
       useful; an error page is not. */
    const soft = (url, opts, fallback) => fetch(url, opts).then(r => r.ok ? r.json() : fallback).catch(() => fallback);
    /* The log is the one fetch whose failure must be TOLD APART from an empty
       result — `{}` and "could not reach it" look identical downstream and
       mean opposite things. */
    const log = fetch(LOG_HOST + '/log', { cache: 'no-store', headers: Owner.headers() })
      .then(r => r.ok ? r.json() : Promise.reject(r.status))
      .then(j => ({ days: j.days || {}, live: true, refused: !!j.refused }))
      .catch(() => ({ days: Owner.on() ? (cachedLog() || {}) : publicView(cachedLog()), live: false }));
    /* The board logbook, straight from the file the Boards page already reads.
       It is a script that assigns a global rather than JSON, so it is fetched
       and the assignment sliced off — cheaper than loading 50KB of it into
       every page that only wants a few nights of it, and it keeps the
       training page from depending on load order. Soft: no boards is a page
       with less on it, not a broken one. */
    const boards = fetch(BOARD_URL, { cache: 'no-cache' })
      .then(r => r.ok ? r.text() : Promise.reject(r.status))
      .then(t => JSON.parse(t.slice(t.indexOf('{')).trim().replace(/;\s*$/, '')))
      .catch(() => null);
    const climbWeb = soft(LOG_HOST + '/climb', { cache: 'no-store' }, { days: {} });
    /* The clips. Soft by construction — ClimbMedia.load() answers {} on any
       failure — so a day card loses a video and keeps everything else. */
    const media = ClimbMedia.load();
    const climbStatic = soft(CLIMB_URL, { cache: 'no-cache' }, { days: {} });
    /* The runs Strava has pushed. Soft like the rest: a page with the plan and
       the ticks but no run cards is a smaller loss than an error.

       Sent with the owner's token for the same reason the log is: a run marked
       private on Strava is withheld from the world, not from the person who
       ran it, and without this his own weekly mileage would be short by
       exactly the runs he chose not to publish. */
    const runs = soft(LOG_HOST + '/strava', { cache: 'no-store', headers: Owner.headers() }, { days: {} });
    /* The races Ric put on the calendar, and the ticks frozen when the plan
       came off. Both soft: without them the page is runs and climbs. */
    const races = soft(LOG_HOST + '/races', { cache: 'no-store' }, { items: {} });
    const history = soft(HISTORY_URL, { cache: 'no-cache' }, { days: {} });

    const logResult = await log;
    /* The saved password was refused: sign out rather than keep sending it
       on every read — each one counts toward the lockout (bug sweep B2-9).
       Queued writes are kept; they go up when he signs in again. */
    if (logResult.refused && Owner.on()) Owner.signOut(true);
    LOG = logResult.days || {};
    LOG_STALE = !logResult.live && Object.keys(LOG).length > 0;
    if (logResult.live) cacheLog();
    CLIMB_WEB = (await climbWeb).days || {};
    CLIMB_STATIC = (await climbStatic).days || {};

    /* Flattened to date → entries as it arrives, because every question this
       page asks of it is "what happened on this day". Each entry keeps the
       board it came from, so a night that touched both is still two lists. */
    BOARD = {};
    await media;
    const bd = await boards;
    for (const [key, b] of Object.entries((bd && bd.boards) || {})) {
      for (const e of (b.entries || [])) {
        const iso = String(e.date || '').slice(0, 10);
        if (!iso) continue;
        /* The climb's holds and the wall they sit on ride along, so the day can
           draw the route without a second lookup. */
        const climb = (b.climbs || {})[e.uuid] || null;
        const layout = climb && b.layouts ? (b.layouts[climb.layout] || Object.values(b.layouts)[0]) : null;
        (BOARD[iso] = BOARD[iso] || []).push({ ...e, board: e.board || key, label: b.label || key, climb, layout });
      }
    }
    RUNS = (await runs).days || {};
    RACES = (await races).items || {};
    HISTORY = (await history).days || {};
    READY = true;
    changed();
    return true;
  }

  /* ── a day ──
     Every date answers, not only the ones with something on them: the
     calendar draws a blank day as a blank day, and "is this date one the
     pages can show" is a question about the range, below, not about the
     data. What it holds is everything that happened, in the order a reader
     wants it — the runs, then the climbing, then what was ticked off. */
  const stateOf = iso => LOG[iso] || { done: {}, auto: {}, notes: [] };
  const didOn = iso => HISTORY[iso] || [];
  const racesOn = iso => Object.values(RACES).filter(r => r.date === iso)
    .sort((a, b) => a.name.localeCompare(b.name));
  const allRaces = () => Object.values(RACES).sort((a, b) =>
    a.date.localeCompare(b.date) || a.name.localeCompare(b.name));

  /* ── how far the calendar goes ──
     Back to the first thing on record. Forward a year past today, or past the
     last race if one is further out — a race entered for next autumn has to
     be somewhere you can turn to, and there is nothing else ahead to show. */
  const START = '2026-08-16';
  function range() {
    const today = todayISO();
    const known = [...Object.keys(RUNS), ...Object.keys(HISTORY), ...Object.keys(CLIMB_STATIC),
                   ...Object.keys(CLIMB_WEB), ...Object.keys(BOARD), ...Object.values(RACES).map(r => r.date)]
      .filter(k => /^\d{4}-\d{2}-\d{2}$/.test(k)).sort();
    const first = known[0] && known[0] < START ? known[0] : START;
    const lastRace = allRaces().length ? allRaces()[allRaces().length - 1].date : today;
    const far = new Date((lastRace > today ? lastRace : today) + 'T12:00');
    const last = isoOf(new Date(far.getFullYear() + 1, far.getMonth() + 1, 0));
    return [first, last];
  }
  const inRange = iso => {
    if (!READY || !/^\d{4}-\d{2}-\d{2}$/.test(iso || '')) return false;
    const [a, b] = range();
    return iso >= a && iso <= b;
  };

  /* The runs that count as running — what the mileage adds up, and what the
     calendar paints as a run day. Anything else the watch sent (a ride, a
     paddle) still gets its card; it just is not running. */
  const runDays = iso => (RUNS[iso] || []).filter(countsAsRun);

  /* What sort of day it was, for a dot or a chip: any of run, climb, race.
     Climbing is the climbing log, a board night, or a climbing session
     ticked before the plan came off — three records of the same kind of
     day, and a day with any of them climbed. */
  function kindsOn(iso) {
    const k = [];
    if (runDays(iso).length || didOn(iso).some(s => s.kind === 'run')) k.push('run');
    if (climbOn(iso) || (BOARD[iso] || []).length || didOn(iso).some(s => s.kind === 'climb')) k.push('climb');
    if (racesOn(iso).length) k.push('race');
    return k;
  }

  /* A climbing day is either in the committed archive or was logged from a
     phone. Either way the training page links to the climbing page's anchor
     for that date, which already exists as id="trip-YYYY-MM-DD". */
  /* The archive wins where both have the date. This page used to prefer the
     web entry and the climbing page preferred the markdown, so the moment a
     phone-logged day was written up into climbs.md properly — which is the
     documented workflow, not an edge case — the two pages disagreed about the
     area and the route count for the same day. climbs.md is the record of
     intent and the web entry is the rough note that preceded it, which is the
     rule web-trips.js already states; this now says the same thing. */
  function climbOn(iso) {
    const st = CLIMB_STATIC[iso];
    if (st) return { area: st.area, routes: st.routes, web: false };
    const web = CLIMB_WEB[iso];
    if (web) return { area: web.area || 'Climbing', routes: (web.routes || []).length, web: true };
    return null;
  }

  /* ---------- render ---------- */
  /* ── a ticked day says where it was ──
     The plan stopped naming the home crag on 2026-09-18 and published those
     days as "Rope Day" or "Boulder Day", and some of the frozen ticks carry
     those titles. A day he actually climbed is already published by name on
     the climbing page, so where the log names a crag for that date, the crag
     is the title. A named destination keeps its own name; a day with no
     logged climb keeps the generic label, because nothing says he went
     anywhere. */
  const GENERIC_TITLE = /^(rope|boulder) day$/i;
  function titleOf(iso, s) {
    if (!GENERIC_TITLE.test(s.title || '')) return s.title;
    const c = climbOn(iso);
    return (c && c.area) ? c.area : s.title;
  }

  /* What got ticked off that day, before there stopped being a plan to tick.
     Read-only for everybody: it is a record. */
  const SOURCE_LABEL = { strava: 'Strava', kilter: 'Kilter', tension: 'Tension' };
  function didBlock(iso) {
    const list = didOn(iso);
    if (!list.length) return '';
    return `<div class="didlist">
      <div class="did-k">Ticked off</div>
      ${list.map(s => `<div class="did">
        <span class="did-ico" aria-hidden="true">${ICON[s.kind] || '✓'}</span>
        <span class="did-t">${esc(titleOf(iso, s))}</span>
        ${s.via && SOURCE_LABEL[s.via] ? `<span class="viastrava">via ${esc(SOURCE_LABEL[s.via])}</span>` : ''}
      </div>`).join('')}
    </div>`;
  }

  /* ── races ──
     Added by Ric, signed in; seen by everybody. The remove button is only
     drawn for him, and the Worker is what refuses it for anyone else. */
  function raceBlock(iso) {
    return racesOn(iso).map(r => {
      const href = /^https?:\/\//i.test(r.url || '') ? r.url : '';
      return `<div class="raceitem">
        <span class="race-ico" aria-hidden="true">🏁</span>
        <span class="race-txt">
          <strong>${esc(r.name)}</strong>
          ${r.distance || r.note ? `<span class="race-m">${esc([r.distance, r.note].filter(Boolean).join(' · '))}</span>` : ''}
          ${href ? `<a class="race-link" href="${esc(href)}" target="_blank" rel="noopener noreferrer">Race page ↗</a>` : ''}
        </span>
        ${Owner.on() ? `<button type="button" class="race-rm" data-rmrace="${esc(r.id)}"
            aria-label="Remove ${esc(r.name)}">Remove</button>` : ''}
      </div>`;
    }).join('');
  }

  /* The form for putting a race on the calendar. On a day panel the date is
     that day's and fixed; on the races page it is a field. Signed in only. */
  function raceForm(iso) {
    if (!Owner.on()) return '';
    const dateField = iso
      ? `<input type="hidden" name="date" value="${esc(iso)}">`
      : `<label>Date <input type="date" name="date" required></label>`;
    return `<details class="raceform-wrap"${iso ? '' : ' open'}>
      <summary>${iso ? 'Add a race on this day' : 'Add a race'}</summary>
      <form class="raceform" data-raceform>
        ${dateField}
        <label>Race <input type="text" name="name" maxlength="120" required placeholder="Light the Way 5K"></label>
        <label>Distance <input type="text" name="distance" maxlength="40" placeholder="5K"></label>
        <label>Note <input type="text" name="note" maxlength="300" placeholder="Goal under 19:00"></label>
        <label>Link <input type="url" name="url" maxlength="300" placeholder="https://…"></label>
        <button type="submit">Add race</button>
        <span class="raceform-msg" role="status"></span>
      </form>
    </details>`;
  }

  async function addRace(body) {
    const out = await Owner.post('/races', body);
    if (!out || !out.item) return null;
    RACES[out.item.id] = out.item;
    changed();
    return out.item;
  }

  async function removeRace(id) {
    const out = await Owner.post('/races/' + encodeURIComponent(id), { remove: true });
    if (!out || !out.ok) return false;
    delete RACES[id];
    changed();
    return true;
  }

  /* ── what happened outside, at the foot of the day ──
     This sits under the sessions now rather than over them, by Ric's call:
     it is the thing that ALREADY happened, and it was pushing the checkboxes
     — the only part of the card you act on — down the screen.

     It carries the clip when there is one. ClimbMedia is loaded soft, so a
     log service that is down costs a thumbnail and nothing else. */
  function climbLink(iso) {
    const c = climbOn(iso);
    const m = (window.ClimbMedia && ClimbMedia.feature(iso)) || null;
    if (!c && !m) return '';
    const head = c
      ? `<strong>Climbed at ${esc(c.area)}</strong>
         <span class="cl-sub">${c.routes} route${c.routes === 1 ? '' : 's'} logged · see the climbing page</span>`
      : `<strong>Filmed that day</strong><span class="cl-sub">see the climbing page</span>`;
    return `<div class="climbwrap">
      <a class="climblink" href="${ROOT}projects/climbing/index.html#trip-${esc(iso)}">
        <span class="cl-ico">🧗</span>
        <span class="cl-txt">${head}</span>
        <span class="cl-go">→</span>
      </a>
      ${m ? `<div class="climbclip">${
        m.kind === 'video'
          ? `<video src="${esc(m.src)}" controls playsinline preload="metadata"></video>`
          : `<img src="${esc(m.src)}" alt="${esc(m.caption || m.route || '')}">`
      }</div>${m.route || m.caption ? `<div class="climbcap">${
        [m.route ? `<strong>${esc(m.route)}</strong>` : '', esc(m.caption || '')].filter(Boolean).join(' — ')
      }</div>` : ''}` : ''}
    </div>`;
  }

  /* ── the runs off the watch ──
     Pushed here by Strava the moment one syncs, and stored as numbers only —
     the Worker's allowlist keeps every coordinate out, so there is nothing to
     draw a route with and that is deliberate.

     Miles and min/mi because that is what the plan is written in: "Long run —
     7 mi" next to a card reading 11.3 km would make the reader do the
     conversion the page should have done. */
  const MI = 1609.344;
  const miles = m => (m / MI).toFixed(2).replace(/\.?0+$/, '');
  const clock = s => {
    const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60);
    return h ? `${h}:${String(m).padStart(2, '0')}:${String(Math.floor(s % 60)).padStart(2, '0')}`
             : `${m}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  };
  const pace = a => {
    if (!a.distance || !a.moving_time) return '';
    const sPerMi = a.moving_time / (a.distance / MI);
    return `${Math.floor(sPerMi / 60)}:${String(Math.round(sPerMi % 60)).padStart(2, '0')}`;
  };

  /* Pace from a speed in metres per second, which is how Strava sends the
     averages — the summary line computes its own from distance and time, but
     max_speed has no distance to divide. */
  const paceOf = mps => {
    if (!mps) return '';
    const s = MI / mps;
    return `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}`;
  };
  const feet = m => Math.round(m * 3.28084);

  /* Google's encoded polyline, which is what Strava sends. Signed values,
     five decimal places, each one stored as a delta from the last — which is
     why this has to be walked from the start rather than indexed into. */
  function decodeRoute(s) {
    const pts = [];
    let i = 0, lat = 0, lng = 0;
    while (i < s.length) {
      let b, shift = 0, result = 0;
      do { b = s.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20 && i < s.length);
      lat += (result & 1) ? ~(result >> 1) : (result >> 1);
      shift = 0; result = 0;
      do { b = s.charCodeAt(i++) - 63; result |= (b & 0x1f) << shift; shift += 5; } while (b >= 0x20 && i < s.length);
      lng += (result & 1) ? ~(result >> 1) : (result >> 1);
      pts.push([lat / 1e5, lng / 1e5]);
    }
    return pts;
  }

  /* ── the map ──
     Real streets under the line, which means real map tiles, which means the
     one thing this site otherwise never does: a request to somebody else's
     server. OpenStreetMap's, for images only — no map library, no API key, no
     script from anywhere. If those tiles ever stop loading the line still
     draws on the background colour, because the route is ours and only the
     basemap is borrowed.

     Web Mercator, the projection every slippy map uses. Latitude goes through
     the log-tangent business below; longitude is a straight scale. */
  const TILE = 256, MAX_Z = 17;
  /* Sized to the room actually available, not to a constant. A fixed 320px
     box is wider than the panel on a phone, and because the page's cards are
     grid items — which refuse to shrink below their contents — one oversized
     map pushed the whole layout past the viewport and put a horizontal
     scrollbar on every card above it. Measured at open, which is the only
     moment the width is knowable from inside a string of HTML. */
  const mapBox = () => {
    const w = Math.max(200, Math.min(320, (window.innerWidth || 360) - 96));
    return [Math.round(w), Math.round(w * 0.75)];
  };
  const lngToWorld = (lng, z) => (lng + 180) / 360 * Math.pow(2, z) * TILE;
  const latToWorld = (lat, z) => {
    const s = Math.sin(lat * Math.PI / 180);
    return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * Math.pow(2, z) * TILE;
  };

  function routeMap(encoded) {
    const pts = decodeRoute(encoded);
    if (pts.length < 2) return '';
    const [MAP_W, MAP_H] = mapBox();
    const lats = pts.map(p => p[0]), lngs = pts.map(p => p[1]);
    /* A truncated or corrupt polyline decodes to NaN, and NaN survives every
       comparison below to come out as a tile grid that never loops and a path
       reading "MNaN NaN" — an empty grey box that looks like a broken map
       rather than an absent one. Nothing is the honest output. */
    if (![...lats, ...lngs].every(Number.isFinite)) return '';
    const bounds = [Math.min(...lats), Math.max(...lats), Math.min(...lngs), Math.max(...lngs)];

    /* The closest zoom that still fits the whole run in the box, with a
       margin so the line never touches the edge. Zooming to fit rather than
       to a fixed level is what makes a 3 km loop and a 20 km point-to-point
       both readable in the same 320px. */
    let z = MAX_Z;
    for (; z > 1; z--) {
      const w = lngToWorld(bounds[3], z) - lngToWorld(bounds[2], z);
      const h = latToWorld(bounds[0], z) - latToWorld(bounds[1], z);
      if (w <= MAP_W - 30 && h <= MAP_H - 30) break;
    }

    const cx = (lngToWorld(bounds[2], z) + lngToWorld(bounds[3], z)) / 2;
    const cy = (latToWorld(bounds[0], z) + latToWorld(bounds[1], z)) / 2;
    const left = cx - MAP_W / 2, top = cy - MAP_H / 2;

    /* Every tile the window overlaps, placed at its own world offset. */
    const n = Math.pow(2, z);
    const tiles = [];
    for (let tx = Math.floor(left / TILE); tx <= Math.floor((left + MAP_W) / TILE); tx++) {
      for (let ty = Math.floor(top / TILE); ty <= Math.floor((top + MAP_H) / TILE); ty++) {
        if (ty < 0 || ty >= n) continue;
        const wrapped = ((tx % n) + n) % n;             // the world repeats sideways
        tiles.push(`<img src="https://tile.openstreetmap.org/${z}/${wrapped}/${ty}.png"
          alt="" loading="lazy" draggable="false"
          style="left:${tx * TILE - left}px; top:${ty * TILE - top}px">`);
      }
    }

    const at = p => [(lngToWorld(p[1], z) - left).toFixed(1), (latToWorld(p[0], z) - top).toFixed(1)];
    const d = pts.map((p, i) => (i ? 'L' : 'M') + at(p).join(' ')).join(' ');
    const s = at(pts[0]), e = at(pts[pts.length - 1]);

    return `<div class="runmap" style="width:${MAP_W}px; height:${MAP_H}px">
      <div class="tiles">${tiles.join('')}</div>
      <svg class="line" width="${MAP_W}" height="${MAP_H}" viewBox="0 0 ${MAP_W} ${MAP_H}"
           role="img" aria-label="A map of this run's route">
        <path d="${d}" fill="none" stroke="#fff" stroke-width="6"
              stroke-linejoin="round" stroke-linecap="round" opacity="0.85"/>
        <path d="${d}" fill="none" stroke="var(--brand)" stroke-width="3.2"
              stroke-linejoin="round" stroke-linecap="round"/>
        <circle cx="${s[0]}" cy="${s[1]}" r="5" fill="#1a7f37" stroke="#fff" stroke-width="2"/>
        <circle cx="${e[0]}" cy="${e[1]}" r="5" fill="var(--brand-dark)" stroke="#fff" stroke-width="2"/>
      </svg>
      <span class="mapcredit">© <a href="https://www.openstreetmap.org/copyright"
        target="_blank" rel="noopener">OpenStreetMap</a> contributors</span>
    </div>
    <p class="mapkey"><span class="s">start</span><span class="e">finish</span></p>`;
  }

  /* Everything Strava gave us for one run, minus the things this site refuses
     to hold. Each cell is dropped entirely when the field is absent rather
     than printed as a dash: not every watch records power, and a column of
     blanks reads as broken rather than as "not measured". */
  function runDetail(a) {
    if (!a) return '';
    const cell = (k, v, sub) => v === undefined || v === null || v === '' ? ''
      : `<div><span class="k">${esc(k)}</span><span class="v">${esc(String(v))}${sub ? ` <small>${esc(sub)}</small>` : ''}</span></div>`;

    /* Nine cells, all of them about the run itself. Moving time, cadence,
       calories, relative effort, kudos, PRs and the watch model all came out
       by choice: moving time is on the card's summary line anyway, and the
       rest were either trivia or numbers nobody reads twice. The Worker still
       stores every one, so any of them is a line to put back — no re-ingest,
       no deploy of the Worker at all. */
    const grid = [
      cell('Distance', a.distance ? miles(a.distance) : '', 'mi'),
      cell('Elapsed', a.elapsed_time ? clock(a.elapsed_time) : ''),
      cell('Avg pace', pace(a) || paceOf(a.average_speed), '/mi'),
      cell('Best pace', paceOf(a.max_speed), '/mi'),
      cell('Elevation', a.total_elevation_gain ? feet(a.total_elevation_gain) : '', 'ft'),
      cell('Avg HR', a.average_heartrate ? Math.round(a.average_heartrate) : '', 'bpm'),
      cell('Max HR', a.max_heartrate ? Math.round(a.max_heartrate) : '', 'bpm'),
      cell('Power', a.average_watts ? Math.round(a.average_watts) : '', 'W avg'),
      /* Strava reports it in Celsius, from the watch, and only when the watch
         recorded one. Fahrenheit here because the rest of the page is in
         miles and feet. */
      cell('Temperature', a.average_temp === undefined || a.average_temp === null
        ? '' : Math.round(a.average_temp * 9 / 5 + 32), '°F')
    ].join('');

    /* No splits panel by choice — the Worker still keeps them, so putting the
       bars back is a render away and needs no re-ingest. */

    /* No route on a run that is only hours old, because the Worker holds it
       back from visitors until it is stale. Saying so is better than a gap:
       a missing map otherwise reads as something broken. Signed in there is
       nothing to explain — the route is always there. */
    /* Only when the Worker says it held the route back: a treadmill run, or
       one stored before routes were kept, has none to come (bug sweep B2-10). */
    const map = a.route ? routeMap(a.route)
      : (Owner.on() || !a.held ? '' : `<p class="runnote">The map turns up a few minutes after a
           run does — where Ric ran is not published while he might still be out on it.</p>`);

    return `${map}<div class="rungrid">${grid}</div>
      <a class="runout" href="https://www.strava.com/activities/${esc(a.id)}"
         target="_blank" rel="noopener">View on Strava ↗</a>`;
  }

  /* Only runs count towards run mileage — the feed holds whatever the watch
     recorded, rides and walks included, and adding those to a running target
     would flatter it. Same three sports the Worker will tick for. */
  const RUN_SPORTS = { Run: 1, TrailRun: 1, VirtualRun: 1 };
  const isRun = a => !!(RUN_SPORTS[a.sport_type] || RUN_SPORTS[a.type]);
  /* The Worker's floor (MIN_RUN_M in worker.mjs): under 500 m it ticks
     nothing, so the page does not fold it into a session either — it used to
     retitle "Easy run · 5 mi planned" as 0.02 mi (bug sweep B2-11). */
  const MIN_RUN_M = 500;
  const countsAsRun = a => isRun(a) && (a.distance || 0) >= MIN_RUN_M;

  /* What was run in a week, from Strava, in metres — Sunday to Saturday, the
     same weeks the calendar's rows are. Signed in, this includes runs marked
     private on Strava: they are withheld from visitors, not from the person
     who ran them, so the number Ric reads is the number he ran. A visitor's
     copy of this page never receives those runs and so counts a smaller
     total — which is the whole point. */
  const weekStart = iso => {
    const d = new Date(iso + 'T12:00');
    d.setDate(d.getDate() - d.getDay());
    return isoOf(d);
  };
  function weekMetres(anyDayIso) {
    const d = new Date(weekStart(anyDayIso) + 'T12:00');
    let m = 0;
    for (let i = 0; i < 7; i++) {
      (RUNS[isoOf(d)] || []).forEach(a => { if (isRun(a) && a.distance) m += a.distance; });
      d.setDate(d.getDate() + 1);
    }
    return m;
  }

  /* The run as it appears inside a session panel: its name and headline
     numbers, then the map and the rest. No button — the session's own chevron
     already opened this. */
  function runBlock(a) {
    const p = pace(a);
    return `<div class="runblock">
      <div class="runhead">
        <strong>${esc(a.name || (a.hidden ? 'Private run' : 'Run'))}</strong>${a.hidden ? '<span class="privtag">only you</span>' : ''}
        <span class="runstats">
          ${a.distance ? `<span><b>${esc(miles(a.distance))}</b> mi</span>` : ''}
          ${a.moving_time ? `<span><b>${esc(clock(a.moving_time))}</b></span>` : ''}
          ${p ? `<span><b>${esc(p)}</b> /mi</span>` : ''}
          ${a.total_elevation_gain ? `<span><b>${feet(a.total_elevation_gain)}</b> ft</span>` : ''}
        </span>
      </div>
      ${runDetail(a)}
    </div>`;
  }

  /* A night on the board, under the climbing session it answered. Grouped by
     board because a session that touched both is two different walls and two
     different grade scales, and a single merged list would imply otherwise.

     Board grades stay board grades here — no conversion, no merging with the
     outdoor ledger. That rule is older than this feature. */
  /* The route itself: the board's holds with this climb's lit, drawn the way
     the Boards page draws it (projects/climbing/board.html, drawBoard) — the
     same coordinates and role colours, so the two pictures agree. Board
     coordinates run y-up and SVG runs y-down, hence the one flip. */
  function routeSvg(layout, holds, label) {
    if (!layout || !layout.frame || !(holds || []).length) return '';
    const f = layout.frame, pad = 6;
    const view = [f.x - pad, f.y - pad, f.w + pad * 2, f.h + pad * 2];
    const flip = f.y * 2 + f.h;
    const lit = new Set(holds.map(h => h[0] + ',' + h[1]));
    const ghosts = (layout.grid || []).filter(([x, y]) => !lit.has(x + ',' + y))
      .map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="rgba(255,255,255,.09)"/>`).join('');
    const rings = holds.map(([x, y, role]) => {
      const info = (layout.roles || {})[String(role)] || { name: 'middle', color: '#ffffff' };
      const foot = info.name === 'foot';
      return `<circle cx="${x}" cy="${y}" r="${foot ? 2.4 : 3.4}" fill="none" stroke="${esc(info.color)}" ` +
        `stroke-width="${foot ? 1.1 : 1.5}"><title>${esc(info.name)}</title></circle>`;
    }).join('');
    return `<svg viewBox="${view.join(' ')}" role="img" aria-label="${esc(label)}">` +
      `<g transform="translate(0 ${flip}) scale(1 -1)">${ghosts}${rings}</g></svg>`;
  }

  /* The hardest thing on the wall that night, sent or not — what he was
     working on is the point, so a failed V7 beats a flashed V4. Ranked by the
     board's own difficulty number, as everywhere else here. */
  function hardestRoute(entries) {
    const drawable = entries.filter(e => e.climb && e.layout && (e.climb.holds || []).length);
    if (!drawable.length) return '';
    const top = drawable.slice().sort((x, y) =>
      (Number(y.difficulty) || 0) - (Number(x.difficulty) || 0) || (y.ascent ? 1 : 0) - (x.ascent ? 1 : 0))[0];
    const grade = top.communityGrade || top.grade || '';
    const svg = routeSvg(top.layout, top.climb.holds, `${top.name || 'The route'} on the board, its holds lit`);
    if (!svg) return '';
    return `<figure class="broute">
        <div class="broute-wall">${svg}</div>
        <figcaption>
          <span class="broute-k">Hardest that night</span>
          <strong>${esc(top.name || 'unnamed')}</strong>
          <span>${esc(grade)}${top.angle != null ? ' · ' + esc(String(top.angle)) + '°' : ''}</span>
          <span>${top.ascent ? (top.tries === 1 ? 'flashed' : `sent in ${esc(String(top.tries))} attempts`) : `working it · ${esc(String(top.tries || '?'))} attempts`}${top.triesTotal > top.tries ? ` (${esc(String(top.triesTotal))} in all)` : ''}</span>
        </figcaption>
      </figure>`;
  }

  function boardBlock(iso) {
    const list = BOARD[iso] || [];
    if (!list.length) return '';
    const byBoard = {};
    list.forEach(e => { (byBoard[e.board] = byBoard[e.board] || []).push(e); });

    return Object.entries(byBoard).map(([key, entries]) => {
      const sends = entries.filter(e => e.ascent);
      /* By the board's own difficulty number, not the text: "+" sorts before
         "/", so 6C beat 6C+ as strings (bug sweep B2-12). */
      const top = sends.filter(e => e.grade).sort((x, y) => (Number(x.difficulty) || 0) - (Number(y.difficulty) || 0)).pop();
      const hardest = top ? top.grade : undefined;
      /* Every go on the wall that night, sent or not — Ric, 2026-11-02: "it
         should say how many attempts". */
      const attempts = entries.reduce((n, e) => n + (Number(e.tries) || 0), 0);
      const rows = entries.map(e => `<div class="bclimb">
          <span class="bg">${esc(e.grade || '—')}</span>
          <span class="bn">${esc(e.name || 'unnamed')}${e.benchmark ? '<span class="bbm" title="benchmark">★</span>' : ''}</span>
          <span class="ba">${e.angle != null ? esc(String(e.angle)) + '°' : ''}</span>
          <span class="bt">${e.ascent && e.tries === 1 ? 'flash' : `${esc(String(e.tries || '?'))} ${e.tries === 1 ? 'try' : 'tries'}${e.ascent ? '' : ', no send'}`}</span>
        </div>`).join('');
      return `<div class="runblock">
        <div class="runhead">
          <strong>${esc(entries[0].label || key)}</strong>
          <span class="runstats">
            <span><b>${sends.length}</b> sent</span>
            <span><b>${entries.length}</b> logged</span>
            ${attempts ? `<span><b>${attempts}</b> attempts</span>` : ''}
            ${hardest ? `<span>hardest <b>${esc(hardest)}</b></span>` : ''}
          </span>
        </div>
        ${hardestRoute(entries)}
        <div class="bclimbs">${rows}</div>
      </div>`;
    }).join('');
  }

  function runLink(iso) {
    const list = RUNS[iso] || [];
    if (!list.length) return '';
    return list.map(a => {
      const p = pace(a);
      /* Keyed by the activity's own id, not its position. This list is the
         leftovers — the runs that did NOT fold into a session — so its
         indices stopped matching RUNS[iso] the moment folding existed, and
         the panel opened whichever activity happened to sit at that position
         in the full list instead. An id cannot drift. */
      const id = `${iso}:${a.id}`;
      const open = RUNOPEN.has(id);
      return `<div class="run${open ? ' is-open' : ''}">
        <button type="button" class="runlink" data-run="${esc(id)}" aria-expanded="${open}">
          <span class="cl-ico" aria-hidden="true">🏃</span>
          <span class="cl-txt"><strong>${esc(a.name || (a.hidden ? 'Private run' : 'Run'))}</strong>${a.hidden ? '<span class="privtag">only you</span>' : ''}
            <span class="runstats">
              ${a.distance ? `<span><b>${esc(miles(a.distance))}</b> mi</span>` : ''}
              ${a.moving_time ? `<span><b>${esc(clock(a.moving_time))}</b></span>` : ''}
              ${p ? `<span><b>${esc(p)}</b> /mi</span>` : ''}
              ${a.total_elevation_gain ? `<span><b>${feet(a.total_elevation_gain)}</b> ft</span>` : ''}
            </span>
            <span class="cl-sub">${a.hidden
              ? 'private on Strava — counted here, shown to nobody else'
              : 'from Strava — tap for the detail'}</span></span>
          <span class="cl-go" aria-hidden="true">›</span>
        </button>
        <div class="rundet" ${open ? '' : 'hidden'}>${open ? runDetail(a) : ''}</div>
      </div>`;
    }).join('');
  }

  /* Which days have their notes open. A set rather than one date, so reading
     yesterday's does not shut today's — and held outside the render, because
     every tick repaints the card underneath it. */
  const NOTES_OPEN = new Set();

  function notesBlock(iso) {
    const st = stateOf(iso);
    const notes = st.notes || [];
    const form = Owner.on() ? `<div class="noteform">
        <textarea data-note="${iso}" rows="1" placeholder="How did it go?"></textarea>
        <button type="button" data-addnote="${iso}">Post</button>
        <button type="button" class="secondary" data-addnote="${iso}" data-private="1">Private</button>
      </div>` : '';
    if (!notes.length && !form) return '';

    /* Shut by default. The notes were the tallest thing on every card and
       pushed the sessions — the part with the checkboxes on it — off the
       screen. Now the card says how many there are and you ask for them. */
    const open = NOTES_OPEN.has(iso);
    const label = notes.length
      ? `${notes.length} note${notes.length === 1 ? '' : 's'}`
      : 'Add a note';
    const list = notes.map(n => `<div class="note${n.public === false ? ' is-private' : ''}">
        ${esc(n.text)}<div class="when">${esc((n.at || '').slice(0, 10))}</div>
      </div>`).join('');
    return `<div class="notes">
      <button type="button" class="notesbtn" data-notes="${iso}" aria-expanded="${open}">
        <span class="nb-ico" aria-hidden="true">${notes.length ? '💬' : '✎'}</span>
        <span class="nb-txt">${esc(label)}</span>
        <span class="nb-go" aria-hidden="true">${open ? '−' : '+'}</span>
      </button>
      <div class="noteswrap"${open ? '' : ' hidden'}>${list}${form}</div>
    </div>`;
  }

  /* Everything on one day, in reading order: a race first (it is the reason
     the day is marked), then the runs, the climbing, what was ticked off
     before the plan came off, and the notes. A day with none of it says so,
     plainly — an empty day is not a missed one any more. Signed in, the day
     also offers to put a race on it. */
  function dayBody(iso) {
    const parts = [raceBlock(iso), runLink(iso), boardBlock(iso), climbLink(iso), didBlock(iso)].join('');
    const empty = parts.trim() ? '' : '<div class="emptyday">Nothing logged.</div>';
    return `${parts}${empty}${notesBlock(iso)}${raceForm(iso)}`;
  }

  /* The day as a card: an icon for what sort of day it was, and the body. */
  function dayCard(iso, isToday) {
    const k = kindsOn(iso);
    const kind = k.includes('race') ? 'race' : k[0] || 'rest';
    const label = k.map(x => KINDNAME[x]).join(' + ') || 'Rest';
    return `<div class="activity">
      <div class="head">
        <div class="icon">${ICON[kind] || '🏃'}</div>
        <div class="meta">
          <div class="title">${esc(isToday ? 'Today' : pretty(iso))}</div>
        </div>
        <div class="kind">${esc(label)}</div>
      </div>
      <div class="body">${dayBody(iso)}</div>
    </div>`;
  }

  /* ---------- the owner bar ---------- */
  function mountOwnerBar() {
    const bar = $('#ownerbar');
    bar.hidden = false;
    if (Owner.on()) {
      const q = Owner.pending();
      bar.innerHTML = `<strong>Signed in.</strong> <span id="ownerstate">${q
          ? `${q} note${q === 1 ? '' : 's'} waiting for signal — they'll send themselves.`
          : 'notes and races save as you go.'}</span>
        <button type="button" class="ownerbtn" id="garminpull">pull Garmin</button>
        <button type="button" class="ownerbtn" id="signout">sign out</button>`;
      $('#signout').onclick = () => Owner.signOut();
      /* Starts .github/workflows/garmin.yml through the Worker, which puts the
         whole Garmin history behind the password for Claude to read. Nothing
         from it comes back to this page. projects/training/garmin/README.md */
      $('#garminpull').onclick = async e => {
        const btn = e.currentTarget;
        btn.disabled = true;
        const out = await Owner.post('/garmin/_pull', {});
        say(out && out.ok
          ? 'Garmin pull started — about a minute (the very first one can take an hour).'
          : 'Could not start the Garmin pull. Run "Garmin" from the Actions tab on GitHub instead.');
        setTimeout(() => { btn.disabled = false; }, 30000);
      };
    } else {
      Owner.mountBox(bar, { title: 'Password', note: '' });
    }
  }

  const say = t => { const el = $('#ownerstate'); if (el) el.textContent = t; };

  /* ---------- writes ----------
     The local state is updated FIRST, mirroring exactly what the Worker will
     do to it. That is what makes an offline tick survive a reload: the write
     sits in the queue and the cache already shows its effect, so the page is
     not lying about anything — it is showing the state the server will hold
     as soon as there is signal.

     This merge has to match worker.mjs. If one changes, change both. */
  function applyLocal(iso, body) {
    const prev = LOG[iso] || { done: {}, ticks: {}, auto: {}, notes: [] };
    /* Touching a session takes it off Strava — the same rule the Worker
       applies, so the "via Strava" tag disappears on the tap rather than on
       the reload after it. */
    const auto = { ...(prev.auto || {}) };
    for (const k of Object.keys(body.done || {})) delete auto[k];
    LOG[iso] = {
      auto,
      done: { ...prev.done, ...(body.done || {}) },
      ticks: { ...prev.ticks, ...(body.ticks || {}) },
      notes: Array.isArray(body.notes) ? body.notes
        : body.addNote ? [...(prev.notes || []).filter(n => n.id !== body.addNote.id), body.addNote]
        : (prev.notes || []),
      updated: new Date().toISOString()
    };
  }

  async function save(iso, body) {
    const before = LOG[iso] ? JSON.parse(JSON.stringify(LOG[iso])) : undefined;
    applyLocal(iso, body);
    cacheLog();

    const out = await Owner.post(`/log/${iso}`, body, { queue: true });

    if (out && out.queued) {
      /* No signal. The optimistic state STANDS — rolling it back here would
         be the lie, because the write is kept and will land. */
      say(`saved on this device — ${Owner.pending()} waiting for signal.`);
      return { queued: true };
    }
    if (!out) {
      /* Refused rather than unreachable: put it back the way it was. */
      if (before === undefined) delete LOG[iso]; else LOG[iso] = before;
      cacheLog();
      say('not saved — tap again.');
      return null;
    }
    LOG[iso] = { done: out.done, ticks: out.ticks, auto: out.auto || {}, notes: out.notes, updated: out.updated };
    cacheLog();
    say(Owner.pending() ? `saved — ${Owner.pending()} still waiting.` : 'saved.');
    return out;
  }

  /* Scoped to a root, because the calendar re-renders on its own — on month
     navigation and after every tick — while #today stays put. An unscoped
     wire() would add a SECOND listener to those existing rows each time, and
     one tap would toggle twice and cancel itself out.

     The Recent feed used to be the other fixed root here. It was fourteen
     copies of the calendar's own day panel stacked under it, and the calendar
     is the better way to reach any of them — so it went, by Ric's call, on
     2026-08-19. */
  function wire(root) {
    root = root || document;
    /* Open the notes. Toggled in place rather than through a re-render: a
       repaint here would rebuild the textarea and throw away whatever was
       half-typed in it. */
    root.querySelectorAll('[data-notes]').forEach(b => b.addEventListener('click', () => {
      const iso = b.dataset.notes;
      const wrap = b.parentElement.querySelector('.noteswrap');
      const open = wrap.hidden;
      wrap.hidden = !open;
      b.setAttribute('aria-expanded', String(open));
      b.querySelector('.nb-go').textContent = open ? '−' : '+';
      if (open) { NOTES_OPEN.add(iso); const ta = wrap.querySelector('[data-note]'); if (ta) ta.focus(); }
      else NOTES_OPEN.delete(iso);
    }));
    /* Toggled in place rather than through a full re-render: a full
       re-render would move the card out from under the thumb that opened it. */
    root.querySelectorAll('[data-run]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.run;
      const card = b.closest('.run');
      const panel = card.querySelector('.rundet');
      const open = !RUNOPEN.has(id);
      if (open) {
        /* Split once from the left: an activity id is all digits, but the
           date in front of it carries the only other colons. */
        const iso = id.slice(0, 10), rid = id.slice(11);
        const a = (RUNS[iso] || []).find(x => String(x.id) === rid);
        panel.innerHTML = a ? runDetail(a) : '';
        RUNOPEN.add(id);
      } else {
        RUNOPEN.delete(id);
      }
      panel.hidden = !open;
      card.classList.toggle('is-open', open);
      b.setAttribute('aria-expanded', String(open));
    }));

    /* A race added from a form — on a day panel, or the races page. The page
       repaints from changed() once the Worker has it, so the new race appears
       wherever it belongs; until then the button says what is happening. */
    root.querySelectorAll('[data-raceform]').forEach(f => f.addEventListener('submit', async e => {
      e.preventDefault();
      const data = Object.fromEntries(new FormData(f));
      const msg = f.querySelector('.raceform-msg');
      const btn = f.querySelector('button[type=submit]');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(data.date || '') || !String(data.name || '').trim()) {
        msg.textContent = 'A race needs a date and a name.';
        return;
      }
      btn.disabled = true; msg.textContent = 'saving…';
      const item = await addRace(data);
      if (!item) { btn.disabled = false; msg.textContent = 'Not saved — try again.'; }
    }));

    /* One tap removes a race, after a confirm: it is one tap from gone, and
       the button sits right beside the race's own link. */
    root.querySelectorAll('[data-rmrace]').forEach(b => b.addEventListener('click', async () => {
      const r = RACES[b.dataset.rmrace];
      if (!r || !confirm(`Remove ${r.name} (${pretty(r.date)}) from the calendar?`)) return;
      b.disabled = true; b.textContent = 'removing…';
      if (!(await removeRace(r.id))) { b.disabled = false; b.textContent = 'Remove'; say('not removed — try again.'); }
    }));

    root.querySelectorAll('[data-addnote]').forEach(b => b.addEventListener('click', async () => {
      const iso = b.dataset.addnote;
      /* The textarea in THIS form, not the first one on the page with a
         matching date. Selecting today in the calendar puts the same date on
         screen twice — today's card and the day panel — and a document-wide
         lookup always found the card's. Typing a note in the calendar and
         pressing Post read the empty box up the page, bailed, and moved your
         cursor there. */
      const ta = b.closest('.noteform').querySelector('[data-note]');
      const text = (ta.value || '').trim();
      if (!text) { ta.focus(); return; }
      /* One note, added by id. Sending the whole list as this page held it
         replaced the day's notes with the page's copy: right after signing in
         from the box that copy has no private notes, and on a page loaded
         before another device posted it lacks that note — both were deleted. */
      const addNote = {
        id: (crypto.randomUUID ? crypto.randomUUID() : String(Date.now())),
        text, public: !b.dataset.private, at: new Date().toISOString()
      };
      ta.value = '';
      if (await save(iso, { addNote })) changed();
    }));

    /* Enter posts a public note; Shift+Enter is a newline. */
    root.querySelectorAll('[data-note]').forEach(ta => ta.addEventListener('keydown', e => {
      if (e.key === 'Enter' && !e.shiftKey) {
        e.preventDefault();
        ta.closest('.noteform').querySelector('[data-addnote]:not([data-private])').click();
      }
    }));
  }


  /* ── what the pages get ──
     Grouped the way a page uses them: ask what happened, draw a piece of it,
     then wire up the taps. Everything else in this file is deliberately
     private — the state objects in particular, so a page cannot write to LOG
     behind save()'s back and leave the cache and the Worker holding different
     answers. */
  global.Training = {
    /* lifecycle */
    load, onChange(fn) { ONCHANGE = fn || (() => {}); }, changed,
    onNewDay(fn) { ONNEWDAY = fn || (() => {}); },
    ready: () => READY,
    stale: () => LOG_STALE,

    /* which days exist, and what happened on them */
    range, inRange, kindsOn, weekStart, weekMetres,
    stateOf, climbOn, didOn, racesOn, races: allRaces,
    runsOn: iso => RUNS[iso] || [], runDays, isRun,
    boardOn: iso => BOARD[iso] || [],
    save, addRace, removeRace,

    /* drawing — the whole day, or the pieces it is made of */
    dayCard, dayBody, runLink, runBlock, notesBlock, climbLink, boardBlock,
    didBlock, raceBlock, raceForm,
    mountOwnerBar, wire,

    /* odds and ends the pages format with */
    titleOf,
    esc, isoOf, todayISO, pretty, miles, ICON, KINDNAME
  };
})(window);
