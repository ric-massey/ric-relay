"use strict";

/* KONDRITE — SURVEY — JOBS
   ─────────────────────────────────────────────────────────────────�
   A station's job board: what the stations it knows are short of, as work
   you can take; what you have taken; and what you have done for whom.

   One chapter of the game. The chapters share the page's global scope and run
   in the order index.html lists them — see README.md, "Where it lives". */

/* ═══ JOBS ════════════════════════════════════════════════════════════════
   WORLD-IDEAS.md, "A world the player has a history in". Ric, 2026-11-12:
   *"quests are almost needed to show more of the world."* And on 2026-11-13,
   asked how a job should reach the player, he chose **a board at stations**.

   The rule this file exists to keep is the brief's own: *"Any eventual quest
   should agree with the actual situation and its outcome should affect that
   situation … it does not authorize inventing a shortage merely to display a
   quest."* So nothing here makes anything up:

     · an offer is a **real shortage** at a real station — the same number the
       price is made of (`marketOf`, sector.js). If nothing near is short, the
       board is empty, and it says so;
     · the reason on the card is read off the living world's record — the
       convoys actually lost near that station — or it is the station's own
       habit, and the card says which;
     · delivering is **the ordinary sale**. A job adds no second way to hand
       cargo over: `sellSome` and `sellHold` call `jobSold`, so the shortage
       eases by exactly what a sale eases it, the relief lands in the record
       the way any relief does, and the bonus is the only thing a job adds;
     · if the shortage goes away without you — a convoy got through — the job
       lapses and says why. You are paid for the part you carried.

   **Deliveries were the only kind, and every dock had them**: four rows of
   the same errand, at home as well. Ric, 2026-11-30: there should not be as
   many, they should be found at other stations, and shown more kinds he said
   "those are all really good jobs. but you cant get them everywhere" and "i
   dont want a main story i want people to do what they want to do". So:

     · home has no board, and about four docks in ten have none either;
     · a board deals in **one kind of work**, the same kind every time, and
       shows one or two. See `boardKind`. Where the sky has nothing of its
       kind to ask for it falls back to a shortage, and failing that is empty;
     · no kind leads to another and nothing is ever required;
     · the rule above holds for all of them. A hunt is a boss that has that
       sky, a salvage is a post that is really guarded, an escort is a hauler
       that is out there now, a tow is a hull in a wreck field, and a scout is
       a landmark that is not in your book.

   What it is *for* is the other half of the brief: a delivery **shows you a
   station you have not been to**. Taking a job writes its dock onto your
   chart, by name. Stations had no names until this file; a place you are
   meant to recognise needs one. */

const JOB_CHUNKS = 20;         // chunks either side of a dock that it knows
const JOB_MAX    = 3;          // taken at once
const JOB_SHORT  = 0.45;       // how short a station is before it posts
const JOB_HUNT   = 130000;     // how far a board looks for a boss
const JOB_SCOUT  = 160000;     // and for a landmark you have not logged
const ESCORT_NEAR = 7000;      // how close you have to be when it gets in
const JOB_TURNS  = 120;        // living turns (two hours of play) before one goes stale
const JOB_LOSS_REACH = 26000;  // the same radius a lost convoy deepens a shortage over
const JOB_DONE_CAP = 40;       // deliveries remembered

/* A station's name: a function of where it is, like everything else about a
   place, so it is the same station a week later and nothing is stored. */
function stationName(st) {
  if (!st) return "";
  if (dist2(st.x, st.y, HOME_STATION.x, HOME_STATION.y) < 400 * 400) return "HOME";
  const R = seeded(chunkSeed(Math.round(st.x / 13) ^ 0x2f6e2b1,
                             Math.round(st.y / 13) ^ 0x5bd1e995));
  const syl = list => list[Math.floor(R() * list.length)];
  return (syl(SYL_HEAD) + syl(SYL_TAIL) + (R() < 0.35 ? syl(SYL_TAIL) : "")).toUpperCase();
}

const freshJobs = () => ({ taken: [], done: [], towed: [] });
// Cargo sold at a dock: the two kinds that are a count rather than a deed.
const isCarry = j => j.kind === "deliver" || j.kind === "favour";
const jobBook = () => (surv.jobs || (surv.jobs = freshJobs()));
const sameDock = (a, b) => dist2(a.x, a.y, b.x, b.y) < 200 * 200;

/* The stations a dock knows about: every one within twenty chunks, read off
   the same generator the sky is built from. Measured: 1,681 chunks in 36 ms,
   once per docking — the answer is kept until you dock somewhere else. */
let jobProbe = { id: null, seed: null, list: [] };
function stationsAround(st) {
  const id = stationId(st);
  if (jobProbe.id === id && jobProbe.seed === surv.seed) return jobProbe.list;
  const cx0 = Math.floor(st.x / CHUNK), cy0 = Math.floor(st.y / CHUNK);
  const list = [], caches = [], wrecks = [];
  for (let dx = -JOB_CHUNKS; dx <= JOB_CHUNKS; dx++) {
    for (let dy = -JOB_CHUNKS; dy <= JOB_CHUNKS; dy++) {
      const c = buildChunk(cx0 + dx, cy0 + dy);
      const k = chunkKey(cx0 + dx, cy0 + dy);
      c.caches.forEach((q, i) => caches.push({ id: k + "c" + i, x: q.x, y: q.y,
                                               rich: !!q.rich }));
      c.wrecks.forEach((w, i) => { if (!w.beacon && !w.node)
                                     wrecks.push({ id: k + "w" + i, x: w.x, y: w.y }); });
      for (const o of c.stations) {
        if (sameDock(o, st)) continue;
        // Your own station is not somebody else's customer.
        if (sameDock(o, HOME_STATION)) continue;
        list.push({ x: o.x, y: o.y, faction: o.faction || "free" });
      }
    }
  }
  jobProbe = { id, seed: surv.seed, list, caches, wrecks };
  return list;
}

/* What a station most needs, without writing anything: its live market if
   somebody has been near it, and otherwise the baseline it would have. Only
   things it actually buys — a need it will not pay for is not a job. */
function stationNeed(st) {
  const m = surv.market[stationId(st)];
  const base = marketBaseline(st);
  if (!m) return { key: base.key, want: base.want, live: false };
  let best = null;
  for (const key of Object.keys(m.want)) {
    if (key !== m.base && !buysMaterial(st, key)) continue;
    if (!best || m.want[key] > best.want) best = { key, want: m.want[key], live: true };
  }
  return best || { key: base.key, want: 0, live: true };
}

// Convoys the record says were lost near a station, lately.
function lossesNear(st) {
  const L = surv.living;
  if (!L) return 0;
  let n = 0;
  for (const e of L.events) {
    if (e.kind !== "loss" || L.turn - e.turn > 40) continue;
    if (dist2(e.x, e.y, st.x, st.y) < JOB_LOSS_REACH * JOB_LOSS_REACH) n++;
  }
  return n;
}

const jobId = (st, key) => "j:" + Math.round(st.x) + "," + Math.round(st.y) + ":" + key;

/* How many units break it. A sale eases a shortage by 0.04 a unit (sellSome),
   so this is most of the way down — the job is the shortage, not a number
   beside it. */
const jobUnits = (want, key) => {
  /* The dear things come in ones and twos — a reactor core is "rare and
     always salvage", and the first board this drew asked for thirteen of
     them. So the count thins with what the stuff is worth: a job for cores
     eases the shortage rather than ending it, which is the truth about cores. */
  const v = matSpec(key).value;
  const thin = v >= 30 ? 4 : v >= 13 ? 2 : 1;
  return Math.max(2, Math.min(14, Math.ceil(want / 0.04 * 0.7 / thin)));
};

/* What it pays *on top of the sale*. Distance and the cargo's worth, more the
   shorter the station is. Placed against the hull ladder — the first version
   paid 1,200 to 2,500, which was a NEEDLE (2,200, the cheapest hull until
   2026-11-29) for one trip, and Ric's note
   of 2026-11-12 is that money already arrives too fast. These come out at
   about 150 to 700: a good hold's worth, for going somewhere new. Not
   measured against a clock; nothing in the game records how fast money is
   earned. */
function jobPay(dist, key, n, want) {
  const m = matSpec(key);
  const raw = (dist / 200 + n * (m ? m.value : 1) * 0.5 + 60) * (0.7 + want);
  return Math.max(50, Math.round(raw / 10) * 10);
}

function jobOffer(at, st, here) {
  const need = stationNeed(st);
  if (!need || need.want < JOB_SHORT) return null;
  const id = jobId(st, need.key);
  if (jobBook().taken.some(j => j.id === id)) return null;
  const dist = here ? 0 : Math.hypot(st.x - at.x, st.y - at.y);
  const n = jobUnits(need.want, need.key);
  return { id, kind: "deliver", key: need.key, n, here: !!here,
           x: Math.round(st.x), y: Math.round(st.y),
           name: stationName(st), faction: st.faction || "free",
           dist: Math.round(dist), want: need.want,
           lost: lossesNear(st), live: need.live,
           pay: jobPay(dist, need.key, n, need.want) };
}

/* ── what kind of board ───────────────────────────────────────────────────
   A function of where the station is, like its name and its shelf, so a dock
   you took a hunt from is a hunters' dock next week. Null is no board. */
const JOB_KINDS = {
  deliver: { name: "DELIVERY", board: "FREIGHT OFFICE" },
  favour:  { name: "FAVOUR",   board: "ENVOY'S DESK" },
  hunt:    { name: "HUNT",     board: "HUNTERS' HALL" },
  salvage: { name: "SALVAGE",  board: "SALVAGE YARD" },
  tow:     { name: "TOW",      board: "TOW YARD" },
  escort:  { name: "ESCORT",   board: "CONVOY DESK" },
  scout:   { name: "SCOUT",    board: "SURVEY OFFICE" }
};
const JOB_MIX = [["deliver", 4], ["salvage", 3], ["scout", 3], ["hunt", 3],
                 ["tow", 2], ["escort", 2], ["favour", 2]];
const boardRoll = (st, salt) =>
  seeded(chunkSeed(Math.round(st.x / 11) ^ 0x1c8e4f35,
                   Math.round(st.y / 11) + salt * 6151))();
function boardKind(st) {
  if (!st || sameDock(st, HOME_STATION)) return null;
  if (boardRoll(st, 1) < 0.4) return null;
  let at = boardRoll(st, 2) * JOB_MIX.reduce((s, m) => s + m[1], 0);
  for (const [key, w] of JOB_MIX) { at -= w; if (at < 0) return key; }
  return "deliver";
}
const boardRows = st => boardRoll(st, 3) < 0.4 ? 2 : 1;

/* One offer of a kind that is not a delivery. `x`, `y` is where the arrow
   goes; `fx`, `fy` is who asked, which is where a tow comes back to. */
function jobMake(at, kind, ref, o) {
  return { id: "j:" + kind + ":" + ref, kind, ref, n: 1, left: 1, key: null,
           here: false, x: Math.round(o.x), y: Math.round(o.y), name: o.name,
           fx: Math.round(at.x), fy: Math.round(at.y),
           faction: at.faction || "free", dist: Math.round(jobFar(o, at)),
           want: 0, lost: 0, live: true, why: o.why, hull: o.hull || null,
           pay: Math.max(50, Math.round(o.pay / 50) * 50) };
}
const jobFar = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
// The same shuffled order every time, so a board does not reshuffle itself.
const jobOrder = (at, list) => list
  .map(q => ({ q, s: boardRoll({ x: at.x + q.x * 0.37, y: at.y + q.y * 0.37 }, 4) }))
  .sort((a, b) => a.s - b.s).map(e => e.q);
// Laden, unarmed, following nobody, and nearest first.
const haulersAt = at => surv.traffic.filter(t =>
  !t.jobTo && !t.battle && !t.adrift && t.faction !== "pirate" && !t.leader &&
  t.cargo && t.cargo.length && jobFar(t, at) < 6000 &&
  (ROLES[t.role || t.kind] || {}).want === "deliver")
  .sort((a, b) => jobFar(a, at) - jobFar(b, at));

const JOB_FIND = {
  hunt(at) {
    const list = [], c = Math.ceil(JOB_HUNT / LAIR_CELL);
    const i0 = Math.floor(at.x / LAIR_CELL), j0 = Math.floor(at.y / LAIR_CELL);
    for (let i = i0 - c; i <= i0 + c; i++) for (let j = j0 - c; j <= j0 + c; j++) {
      const L = lairIn(i, j);
      // Nobody posts money on their own.
      if (!L || L.dead || L.faction === at.faction || jobFar(L, at) > JOB_HUNT) continue;
      list.push(L);
    }
    return list.sort((a, b) => jobFar(a, at) - jobFar(b, at)).map(L =>
      jobMake(at, "hunt", L.id, { x: L.x, y: L.y, name: L.name,
        why: BOSS_SKY[L.kind].toLowerCase(), pay: L.young ? 900 : 2200 }));
  },
  salvage(at) {
    stationsAround(at);
    const lev = (surv.landmarks || []).find(l => l.key === "leviathan");
    const big = q => !!(lev && q.rich && jobFar(q, lev) < lev.r * 2);
    const open = jobProbe.caches.filter(q => !surv.opened.has(q.id));
    const list = open.filter(big).concat(jobOrder(at, open.filter(q => !big(q))));
    return list.slice(0, 6).map(q => jobMake(at, "salvage", q.id, {
      x: q.x, y: q.y,
      name: big(q) ? "A DEAD GIANT'S HOLD" : q.rich ? "A DEEP HOLD" : "A GUARDED POST",
      why: big(q) ? "go inside and open it" : "break the guard and open it",
      pay: (big(q) ? 1800 : q.rich ? 800 : 300) + jobFar(q, at) / 120 }));
  },
  tow(at) {
    stationsAround(at);
    const hulls = SHIPS.filter(s => s.cost > 0 && s.cost < 40000 && !s.street);
    return jobOrder(at, jobProbe.wrecks.filter(w => !jobBook().towed.includes(w.id)))
      .slice(0, 6).map(w => {
        const ship = hulls[Math.floor(boardRoll(w, 5) * hulls.length)];
        return jobMake(at, "tow", w.id, { x: w.x, y: w.y, name: "A " + ship.name + " HULL",
          why: "bring it back here", hull: ship.key, pay: 700 + jobFar(w, at) / 60 });
      });
  },
  /* A hauler that is near this dock now, and one of the docks this one knows.
     It goes where it was told to rather than to whatever is short, for as
     long as you are with it. */
  escort(at) {
    const ship = haulersAt(at)[0];
    if (!ship) return [];
    const to = stationsAround(at)
      .filter(s => jobFar(s, at) > 6000 && jobFar(s, at) < 26000 &&
                   dockableBy(s, ship.faction))
      .sort((a, b) => jobFar(a, at) - jobFar(b, at))[0];
    if (!to) return [];
    return [jobMake(at, "escort", stationName(to), { x: to.x, y: to.y,
      name: stationName(to), why: "a hauler is waiting outside",
      pay: 400 + jobFar(to, at) / 40 })];
  },
  /* Somewhere you have not been. The card gives a bearing and a band and the
     arrow does too: a landmark's range is its position, and nothing in this
     mode hands you a position. */
  scout(at) {
    return (surv.landmarks || []).filter(l => !l.found && jobFar(l, at) < JOB_SCOUT)
      .sort((a, b) => jobFar(a, at) - jobFar(b, at)).map(l => {
        const e = lmEntry(l);
        return jobMake(at, "scout", l.key, { x: l.x, y: l.y,
          name: e && e.secret ? "SOMETHING UNLOGGED" : l.name,
          why: "go and log it", pay: 500 + Math.min(2500, jobFar(l, at) / 50) });
      });
  },
  /* A flag that is cold with you, and short of something. It is the ordinary
     delivery, and what it pays is their good will. */
  favour(at) {
    const out = [];
    for (const st of stationsAround(at)) {
      if (!FACTIONS.some(f => f.key === st.faction) || repOf(st.faction) >= 0) continue;
      const o = jobOffer(at, st, false);
      if (o) out.push(Object.assign(o, { kind: "favour", why: "they have not forgiven you" }));
    }
    return out.sort((a, b) => a.dist - b.dist);
  },
  deliver(at) {
    const out = [], far = [];
    const mine = jobOffer(at, at, true);
    if (mine) out.push(mine);
    for (const st of stationsAround(at)) {
      const o = jobOffer(at, st, false);
      if (o) far.push(o);
    }
    far.sort((a, b) => b.want - a.want || a.dist - b.dist);
    /* Its own need does not take the only row: a board you can only answer by
       coming back to it shows you nowhere new. */
    return far.slice(0, 1).concat(out, far.slice(1));
  }
};

/* The board at the station you are docked at. Asked every frame the page is
   up, and the finders walk the sky, so the answer is kept a moment; a sale
   or a job taken asks again at once. */
let offerMemo = { key: "", at: -1, list: [] };
function jobOffers(fresh) {
  const at = surv.docked;
  const kind = boardKind(at);
  if (!kind) return [];
  const J = jobBook();
  const key = surv.seed + ":" + stationId(at) + ":" + J.taken.map(j => j.id).join();
  if (!fresh && offerMemo.key === key && clock >= offerMemo.at &&
      clock - offerMemo.at < 1) return offerMemo.list;
  const free = o => !J.taken.some(j => j.id === o.id);
  let list = JOB_FIND[kind](at).filter(free);
  if (!list.length && kind !== "deliver") list = JOB_FIND.deliver(at).filter(free);
  list = list.slice(0, boardRows(at));
  offerMemo = { key, at: clock, list };
  return list;
}

function takeJob(id) {
  const J = jobBook();
  if (!surv.docked) { gameSound("hit"); return false; }
  if (J.taken.length >= JOB_MAX) {
    chatter("Three jobs is what one ship carries.", "#ff8f77");
    gameSound("hit");
    return false;
  }
  const o = jobOffers(true).find(x => x.id === id);
  if (!o) { gameSound("hit"); return false; }
  const j = { id: o.id, kind: o.kind, ref: o.ref || null, key: o.key,
              fx: Math.round(surv.docked.x), fy: Math.round(surv.docked.y),
              n: o.n, left: o.n, x: o.x, y: o.y, name: o.name,
              faction: o.faction, pay: o.pay,
              turn: surv.living ? surv.living.turn : 0,
              from: stationName(surv.docked) };
  // A hauler that has gone since the card was drawn is not a job.
  if (o.kind === "escort") {
    const t = haulersAt(surv.docked)[0];
    if (!t) { gameSound("hit"); return false; }
    t.jobTo = { x: o.x, y: o.y }; t.jobId = o.id;
    t.mark = null; t.markKind = "";
  }
  J.taken.push(j);
  /* The whole point: the dock goes on your chart, by name. Not a scout's
     landmark, whose position is the thing you are paid to find. */
  if (isCarry(j) || j.kind === "escort") {
    const known = surv.known.get(knownId("station", o.x, o.y));
    if (known) { if (!known.name) known.name = o.name; }
    else noteKnown("station", o.x, o.y, o.name);
  } else if (j.kind === "hunt") {
    noteKnown("boss", o.x, o.y, o.name, LAIR_R);
  } else if (j.kind === "salvage") {
    noteKnown("cache", o.x, o.y, o.name);
  } else if (j.kind === "tow") {
    const spot = safeDrop(o.x, o.y);
    const hull = { key: o.hull, hull: true, x: spot.x, y: spot.y, id: "job" + o.ref };
    hull.name = droppedName(hull);
    surv.dropped.push(hull);
    noteKnown("part", spot.x, spot.y, hull.name);
    // Streamed in now if it is close enough to be on the screen already.
    if (jobFar(spot, ships[0]) < CHUNK * 3) {
      surv.parts.push({ key: hull.key, name: hull.name, x: spot.x, y: spot.y, r: 40,
                        dropped: true, mod: false, hull: true, id: hull.id });
    }
  }
  gameSound("win");
  lessonDid("lens");
  chatter(j.kind === "scout" ? "The arrow has the bearing."
        : j.kind === "escort" ? "It is heading for " + o.name + ". Stay with it."
        : o.name + " is on your chart.", NEBULA);
  saveSurveyBook();
  return true;
}

/* ── a hull that is the job and not yours ─────────────────────────────────
   Towed on the same line by the same rules as a hull you died in, and told
   apart by its id, which every door a hull goes through already carries. */
const jobHull = d => !!(d && typeof d.id === "string" && d.id.startsWith("job"));
const hullJob = d => !jobHull(d) ? null
  : jobBook().taken.find(j => j.kind === "tow" && "job" + j.ref === d.id) || null;
// A job that ends takes its hull with it, wherever the hull has got to.
function dropJobHull(j) {
  const id = "job" + j.ref;
  for (const d of surv.dropped) {
    if (d.id === id) surv.known.delete(knownId("part", d.x, d.y));
  }
  surv.dropped = surv.dropped.filter(d => d.id !== id);
  surv.parts = surv.parts.filter(p => p.id !== id);
  surv.knownRev++;
  if (surv.tow && surv.tow.id === id) {
    surv.tow = null;
    if (ships[0]) applyRefit(ships[0]);
  }
}

// Done. Paid where you are, by radio, the way a bounty is.
function jobFinish(j, what) {
  j.left = 0;
  addRep(j.faction, 4);
  if (j.kind === "tow") jobBook().towed = jobBook().towed.concat(j.ref).slice(-60);
  transmitMsg(j.from || j.name, what + " \u2014 " + money(j.pay) + " sent", CASH,
              { x: j.fx, y: j.fy });
  closeJob(j, j.pay, "JOB DONE \u2014 " + money(j.pay) + " from " + j.from + ".");
  gameSound("paid");
  saveSurveyBook();
}
function jobFail(j, why) {
  closeJob(j, 0, "JOB OVER \u2014 " + why);
  saveSurveyBook();
}
const jobsOf = kind => surv && surv.jobs
  ? surv.jobs.taken.filter(j => j.kind === kind) : [];

/* The four places something happens that a job is waiting on. Each is called
   from the function that does the thing. */
function jobBoss(lairId, byYou) {
  for (const j of jobsOf("hunt")) if (j.ref === lairId) {
    if (byYou) jobFinish(j, j.name + " is down");
    else jobFail(j, "somebody else got " + j.name + ".");
  }
}
function jobOpened(id) {
  for (const j of jobsOf("salvage")) if (j.ref === id) jobFinish(j, "hold opened");
}
function jobLogged(key) {
  for (const j of jobsOf("scout")) if (j.ref === key) jobFinish(j, "logged");
}
function jobDocked(at) {
  if (!surv.tow) return;
  const j = hullJob(surv.tow);
  if (j && sameDock(at, { x: j.fx, y: j.fy })) jobFinish(j, j.name + " is in the yard");
}

/* Every frame: whether the hauler you are with has got there, or is gone. A
   ship is not written into the book, so an escort does not survive closing
   the tab. */
function jobsTick() {
  for (const j of jobsOf("escort")) {
    const t = surv.traffic.find(t => t.jobId === j.id);
    if (!t) { jobFail(j, "you lost the hauler."); continue; }
    if (jobFar(t, j) > 700) continue;
    const me = ships[0];
    const near = me && me.alive && jobFar(me, t) < ESCORT_NEAR;
    if (near) jobFinish(j, "the hauler is in");
    else jobFail(j, "it got in, and you were not with it.");
  }
}

function closeJob(j, paid, why) {
  const J = jobBook();
  const i = J.taken.indexOf(j);
  if (i >= 0) J.taken.splice(i, 1);
  const carried = j.n - Math.max(0, j.left);
  if (carried > 0) {
    J.done.unshift({ kind: j.kind, name: isCarry(j) ? j.name : j.from,
                     x: isCarry(j) ? j.x : j.fx, y: isCarry(j) ? j.y : j.fy,
                     key: j.key, n: carried,
                     faction: j.faction, turn: surv.living ? surv.living.turn : 0 });
    if (J.done.length > JOB_DONE_CAP) J.done.length = JOB_DONE_CAP;
  }
  if (paid > 0) surv.cash += paid;
  if (j.kind === "tow") dropJobHull(j);
  if (j.kind === "escort") for (const t of surv.traffic) {
    if (t.jobId === j.id) { t.jobTo = null; t.jobId = null; }
  }
  chatter(why, paid > 0 ? CASH : "#ff8f77", false);
}

/* A sale, seen by the jobs. Called by the two functions that sell and by
   nothing else: a job is not a second counter. */
function jobSold(st, key, n) {
  if (!surv || !surv.jobs || !st || !(n > 0)) return;
  const j = surv.jobs.taken.find(x => isCarry(x) && x.key === key && sameDock(x, st));
  if (!j) return;
  j.left -= n;
  if (j.left > 0) return;
  j.left = 0;
  addRep(j.faction, j.kind === "favour" ? 30 : 4);
  transmitMsg(j.name, j.n + " " + matSpec(j.key).name.toLowerCase() + " received \u2014 " +
              money(j.pay) + " sent", CASH, j);
  closeJob(j, j.pay, "JOB DONE — " + j.name + " pays " + money(j.pay) + " on top.");
}

function dropJob(id) {
  const j = jobBook().taken.find(x => x.id === id);
  if (!j) return false;
  closeJob(j, 0, "Job dropped — " + (isCarry(j) ? j.name : j.from) + " will ask somebody else.");
  saveSurveyBook();
  return true;
}

/* Once a living turn. A job goes when the need does — somebody else's convoy
   got there — and you are paid for what you carried; or when it has sat for
   two hours, because a station does not wait for ever. */
function jobsTurn() {
  if (!surv || !surv.jobs) return;
  const turn = surv.living ? surv.living.turn : 0;
  for (const j of surv.jobs.taken.slice()) {
    if (j.kind === "tow" && !(surv.tow && surv.tow.id === "job" + j.ref) &&
        !surv.dropped.some(d => d.id === "job" + j.ref)) {
      jobFail(j, "something else took the hull.");
      continue;
    }
    // Only a need can be met by somebody else, or stop waiting.
    if (!isCarry(j)) continue;
    const m = surv.market[stationId({ x: j.x, y: j.y })];
    const eased = m && (m.want[j.key] || 0) < 0.08;
    const stale = turn - j.turn > JOB_TURNS;
    if (!eased && !stale) continue;
    const part = Math.round(j.pay * (j.n - j.left) / j.n / 10) * 10;
    transmitMsg(j.name, (eased ? "supplied by somebody else" : "no longer waiting on you") +
                (part ? " \u2014 " + money(part) + " sent for what you carried" : ""),
                eased ? NEBULA : "#ff8f77", j);
    closeJob(j, part,
      (eased ? j.name + " got its " + (matSpec(j.key) || { name: j.key }).name.toLowerCase() +
               " elsewhere"
             : j.name + " stopped waiting") +
      (part ? " — " + money(part) + " for what you carried." : "."));
  }
}

/* Where a job wants you now. Most are one place. A tow is the hull until it is
   on the line; an escort is the hauler, which is moving. */
function jobGoal(j) {
  if (j.kind === "tow") {
    if (surv.tow && surv.tow.id === "job" + j.ref) return { x: j.fx, y: j.fy };
    return surv.dropped.find(d => d.id === "job" + j.ref) || j;
  }
  if (j.kind === "escort") return surv.traffic.find(t => t.jobId === j.id) || j;
  return j;
}
// The line, what is under it, and the word for it.
function jobLine(j) {
  const pay = money(j.pay);
  switch (j.kind) {
    case "hunt":    return [j.name, "kill it. " + pay + " on top of any bounty", "a hunt"];
    case "salvage": return [j.name, "open it. " + pay + " from " + j.from, "a salvage job"];
    case "tow":     return ["TOW " + j.name + " TO " + j.from,
      canTow() ? pay + " when it is in their dock"
               : "you cannot move it yet. fit a TOW RIG, or go in a hauler", "a tow"];
    case "escort":  return ["STAY WITH THE HAULER TO " + j.name,
                            pay + " if it gets there with you", "an escort"];
    case "scout":   return [j.name, "log it. " + pay + " from " + j.from, "a scouting job"];
    default:        return [j.left + " " + matSpec(j.key).name + " TO " + j.name,
                            "sell it there \u2014 " + pay + " on top of the sale", "a delivery"];
  }
}

// The job the arrow points at: the oldest one you took.
const jobTracked = () => (surv && surv.jobs && surv.jobs.taken[0]) || null;

/* What the pages are handed. Offers are worked out only while the board is
   open — `surveyState` is built every frame the HUD draws. */
function jobsState(withOffers) {
  const J = jobBook();
  const me = ships[0];
  const at = surv.docked;
  const far = j => {
    const g = jobGoal(j);
    return me ? Math.round(Math.hypot(g.x - me.x, g.y - me.y)) : 0;
  };
  const bearing = j => me ? bearingTo(me, jobGoal(j)) : 0;
  const dress = j => {
    const m = j.key ? matSpec(j.key) : null;
    return Object.assign({}, j, {
      mat: m ? m.name : "", colour: m ? m.colour : factionOf(j.faction).colour,
      kindName: JOB_KINDS[j.kind].name, carry: isCarry(j),
      // A landmark is given as a bearing and a word, never a range.
      range: j.kind === "scout" ? rangeBand(far(j)) : "",
      flag: factionOf(j.faction).short, flagColour: factionOf(j.faction).colour,
      dist: j.here ? 0 : far(j), bearing: bearing(j),
      aboard: (j.key && surv.hold[j.key]) || 0,
      known: surv.known.has(knownId("station", j.x, j.y))
    });
  };
  const L = surv.living;
  return {
    max: JOB_MAX,
    board: at && boardKind(at) ? JOB_KINDS[boardKind(at)].board : null,
    taken: J.taken.map(dress),
    offers: withOffers && at ? jobOffers().map(dress) : [],
    here: at ? { name: stationName(at),
                 done: J.done.filter(d => sameDock(d, at)).length,
                 units: J.done.filter(d => d.key && sameDock(d, at))
                              .reduce((s, d) => s + d.n, 0) } : null,
    wanted: at && L && L.bounties
      ? L.bounties.filter(b => b.by === at.faction)
                  .map(b => ({ name: b.name, amount: b.amount }))
      : [],
    done: J.done.length
  };
}

/* ── the book ─────────────────────────────────────────────────────────────
   Everything is checked on the way in: a hand-edited book can put a number
   out of range, and it cannot put a job for a material that does not exist. */
function jobsToBook() {
  const J = jobBook();
  return { taken: J.taken.map(j => Object.assign({}, j)),
           done: J.done.map(d => Object.assign({}, d)),
           towed: J.towed.slice() };
}
function jobsFromBook(saved) {
  const out = freshJobs();
  if (!saved || typeof saved !== "object") return out;
  const num = (v, lo, hi) => Math.max(lo, Math.min(hi, Math.round(Number(v) || 0)));
  const str = (v, n) => String(v || "").slice(0, n);
  const flag = k => (k === "free" || FACTIONS.some(f => f.key === k)) ? k : "free";
  for (const j of Array.isArray(saved.taken) ? saved.taken.slice(0, JOB_MAX) : []) {
    if (!j) continue;
    const kind = JOB_KINDS[j.kind] ? j.kind : "deliver";
    const carry = isCarry({ kind });
    if (carry ? !MATERIALS.some(m => m.key === j.key) : !j.ref) continue;
    // The hauler was not written down, so the job with it was not either.
    if (kind === "escort") continue;
    const n = !carry ? 1 : num(j.n, 1, 99);
    const x = num(j.x, -1e9, 1e9), y = num(j.y, -1e9, 1e9);
    const ref = carry ? null : str(j.ref, 30);
    out.taken.push({ id: carry ? jobId({ x, y }, j.key) : "j:" + kind + ":" + ref,
                     kind, ref, key: carry ? j.key : null,
                     fx: num(j.fx, -1e9, 1e9), fy: num(j.fy, -1e9, 1e9),
                     n, left: carry ? num(j.left, 0, n) : 1, x, y,
                     name: str(j.name, carry ? 24 : 48), faction: flag(j.faction),
                     pay: num(j.pay, 0, 1e6), turn: num(j.turn, 0, 1e9),
                     from: str(j.from, 24) });
  }
  for (const d of Array.isArray(saved.done) ? saved.done.slice(0, JOB_DONE_CAP) : []) {
    const dk = d && JOB_KINDS[d.kind] ? d.kind : "deliver";
    if (!d || (isCarry({ kind: dk }) && !MATERIALS.some(m => m.key === d.key))) continue;
    out.done.push({ kind: dk, name: str(d.name, 24), x: num(d.x, -1e9, 1e9), y: num(d.y, -1e9, 1e9),
                    key: isCarry({ kind: dk }) ? d.key : null, n: num(d.n, 1, 99), faction: flag(d.faction),
                    turn: num(d.turn, 0, 1e9) });
  }
  out.towed = (Array.isArray(saved.towed) ? saved.towed : []).slice(-60)
                                                             .map(t => str(t, 30));
  return out;
}
