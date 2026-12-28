/* KONDRITE, counted: what a flight or a match came to, for Ric's Games tab
   (/admin). assets/plays.js times it and sends it; the words allowed are in
   worker/plays.mjs.

   It is not a chapter of the game. It reads the globals the chapters share
   once a second and writes to none of them, so it is loaded in the page's head
   with `defer` and the game flies the same without it.

   A round is a match, or one sitting in the survey. The survey keeps itself,
   so leaving it is `saved` and flying it again is that one carried on, and
   sitting down at a station's machine puts the survey down until you get up. */
(function () {
  "use strict";
  let field = null,        // the ships of the round going on: a new match builds new ones
      at = null,           // where the survey's counters stood when it began
      book = null;         // is there a sector to go back to? asked once per visit to the front page

  const me = () => ships[localSeat()] || ships[0];
  const keyOf = m => Object.keys(MODES).find(k => MODES[k] === m) || "";
  const jobs = () => (surv && surv.jobs && surv.jobs.done ? surv.jobs.done.length : 0);

  function look() {
    const ship = me(), f = { deaths: ship ? ship.deaths || 0 : 0 };
    if (mode.survey && surv && at) {
      f.dist = surv.t.dist - at.dist;
      f.charted = surv.t.charted - at.charted;
      f.jobs = jobs() - at.jobs;
      at.far = Math.max(at.far, ship ? Math.hypot(ship.x - HOME_STATION.x, ship.y - HOME_STATION.y) : 0);
      f.far = at.far;
    } else {
      f.lasted = clock;
      if (mode === MODES.survival) f.wave = wave;
      f.pilots = ships.filter(s => !s.bot).length;
      if (mode.campaign) { f.mission = Math.min(3, camp && camp.level ? camp.level : 0); f.pilots = Math.min(5, lastSetup.humans || 1); }
      f.online = net.on ? 1 : 0;
    }
    PLAYS.note(f);
  }
  function tick() {
    if (!self.PLAYS) return;
    const on = PLAYS.on("kondrite");
    if (state === "title") {
      if (on) PLAYS.end(field && field.survey ? "saved" : "quit");
      if (book === null) { const b = loadSurveyBook(); book = !!(b && b.at); }
      return;
    }
    /* another match, started from the pause menu, a machine or the result screen */
    if (on && field.ships !== ships) PLAYS.end(field.survey ? "saved" : "quit");
    if (!PLAYS.on("kondrite")) {
      if (state !== "playing" || !mode || !ships.length) return;
      const survey = !!mode.survey;
      field = { ships, survey };
      at = survey && surv ? { dist: surv.t.dist, charted: surv.t.charted, jobs: jobs(), far: 0 } : null;
      PLAYS.begin("kondrite", { mode: keyOf(mode), resumed: survey && !!book });
      if (survey) book = true;           // from here on there is one to go back to
      look();
      return;
    }
    look();
    if (state === "over") {
      const o = outcome || {};
      PLAYS.end(o.kind === "victory" || (o.kind === "winner" && o.ship && o.ship.id === localSeat()) ? "won"
        : o.kind === "draw" ? "drawn" : "lost");
    }
  }
  const safe = () => { try { tick(); } catch (e) {} };
  if (self.PLAYS) PLAYS.ask = safe;
  setInterval(safe, 1000);
})();
