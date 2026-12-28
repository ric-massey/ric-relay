/* Catacombs, counted: what a trip down came to, for Ric's Games tab (/admin). A round is one trip: down a way in,
   until he dies, climbs out or leaves. assets/plays.js times it and sends it; the words allowed are in worker/plays.mjs.

   It looks at the world once a second and changes nothing in it: every client must work the same world out, so nothing
   here may write to it, draw from its dice, or act. Two things cannot be seen by looking and are told to it by the
   page: the rules' own events about you (`hear`, page/loop.js) and a save that reached the account (`saved`,
   page/servers.js). Both calls are guarded, so the game runs the same without this file.

   Nothing about who: not a name, a server's title, its key or the voices, only how many were down there. */
(function () {
  "use strict";
  let t0 = 0, // the world's clock when he went down
    savedAt = 0,
    deaths = 0,
    seen = -1, // the clock a second ago
    rest = {}; // what to say when it ends
  const PLACES = "trodden rooms remote bones wet work camp shelter office store shoes chairs doors".split(" ");
  const game = () => self.CATACOMBS && self.CATACOMBS.world;
  const lesson = () => !!(self.CATACOMBS.tutorial && self.CATACOMBS.tutorial.begun);

  /* The kind of place a spot is in; the surveyed sheet is one kind of its own. */
  function place(w, p) {
    try {
      const l = w.levels[p.level];
      if (!l || !l.Q || !l.Q.district || l.known(p.x, p.y)) return "sheet";
      const k = l.Q.district(p.x, p.y).kind;
      return PLACES.includes(k) ? k : "other";
    } catch (e) {
      return "other";
    }
  }
  function look(w, p) {
    const f = { under: w.time - t0 };
    if (lesson()) return PLAYS.note(f);
    f.floor = rest.floor = Math.max(rest.floor || 0, p.level + 1);
    f.party = rest.party = Math.max(rest.party || 0, w.players.filter(q => q && !q.gone).length);
    const st = w.crown && w.crown.state;
    if (st) {
      const on = Object.keys(st.prizes || {}).find(k => st.prizes[k].lead === p.id || st.prizes[k].aid.includes(p.id));
      f.job = on || "none";
      f.steps = [st.solved, st.wall.open, st.plaque.open, st.piece3, st.lined, st.door, st.lid, st.taken].filter(
        Boolean
      ).length;
      if (st.won && (st.won.all.includes(p.id) || (st.won.earned || []).includes(p.id)))
        f.prize = rest.prize = st.won.prize || "crown";
    }
    if (w.works) f.machines = w.works.state.fixed.filter(Boolean).length;
    PLAYS.note(f);
  }
  function over(how, facts) {
    if (lesson()) return PLAYS.end(how === "died" ? "died" : how === "won" ? "won" : "quit");
    PLAYS.end(rest.prize ? "won" : how, Object.assign({ prize: rest.prize || "none" }, facts));
  }
  function tick() {
    const w = game();
    if (!w || !self.PLAYS) return;
    const p = w.me,
      down = !p.out && !p.dead && p.hp > 0,
      going = seen >= 0 && w.time > seen; // a world stood still behind an opening page is not a trip yet
    seen = w.time;
    if (!PLAYS.on("catacombs")) {
      if (!down || !going || CATACOMBS.state !== "play" || (lesson() && CATACOMBS.tutorial.over)) return;
      const net = CATACOMBS.net;
      rest = {};
      savedAt = 0;
      deaths = p.deaths;
      t0 = w.time;
      /* Already well into his trip as this page sees him: a saved game, or a server he dropped out of and came back to. */
      const into = !lesson() && p.inAt != null && w.time - p.inAt > 6;
      PLAYS.begin("catacombs", { mode: lesson() ? "tutorial" : net && net.role ? "server" : "alone", resumed: into });
      look(w, p);
      return;
    }
    if (lesson() && CATACOMBS.tutorial.over) return over("won");
    if (p.deaths > deaths) return died(w, p, rest.cause);
    if (p.out || CATACOMBS.state === "title")
      return over(savedAt && Date.now() - savedAt < 120000 ? "saved" : rest.how === "left" ? "surfaced" : "quit");
    look(w, p);
  }
  function died(w, p, by) {
    const cause = !by ? "other" : String(by).startsWith("player:") ? "player" : by;
    if (lesson()) return over("died");
    over("died", { cause, deaths: 1, died: p.level + 1, place: place(w, p) });
  }
  self.CatacombsPlays = {
    /* one of the rules' events about you, before the page puts it into words */
    hear(e) {
      try {
        if (!self.PLAYS || !PLAYS.on("catacombs")) return;
        const w = game();
        if (e.type === "killed") {
          look(w, w.me);
          died(w, w.me, e.by || "other");
        } else if (e.type === "out") {
          rest.how = e.how;
          tick();
        }
      } catch (err) {}
    },
    saved() {
      try {
        savedAt = Date.now();
        if (self.PLAYS) PLAYS.add("saves");
      } catch (err) {}
    }
  };
  if (self.PLAYS) PLAYS.ask = tick;
  setInterval(() => {
    try {
      tick();
    } catch (e) {}
  }, 1000);
})();
