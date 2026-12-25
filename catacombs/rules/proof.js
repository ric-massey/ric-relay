/* Catacombs — proving a prize (2026-12-10, docs/ACCOUNTS.md)
   ────────────────────────────────────────────────────────────────────────────
   A prize kept on a site account is never written by a browser. The page proves each of a prize's moments instead (the
   skull wall opened, the plaque, the third piece, the crypt's door, the lid, the crown taken, the crown carried out),
   and a checker that is not the player's (tools/check-claims.mjs, run by a GitHub Action) replays the proof and writes
   the prize only if the replay shows it.

   A proof is the world as it stood at a fingerprinted step a minute or two before the moment (`save`, exactly the text
   the fingerprint was made from) and every step after it up to the moment (`recs`, as the lockstep played them). The
   checker loads the save, checks its fingerprint against the one the account sent to the server while the game was
   being played, plays the steps, checks every fingerprint on the way against the same trail, and looks for the moment
   at the end, with the account's own player (`p.acct`, the `sign` action) on the right side of it.

   Two halves, like multi.js: `recorder`, which the page feeds every step it plays (multi.js `hooks.played`), and
   `verify`, which the checker runs in Node. Neither changes the world: the recorder only reads it, and the checker
   plays its own copy. Rules only; nothing here draws.                                                               */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./multi.js"), require("./keep.js"));
  else root.CatacombsProof = make(root.CatacombsMulti, root.CatacombsKeep);
})(typeof self !== "undefined" ? self : this, function (Multi, Keep) {
  const { CHECK, hash } = Multi;
  /* Each prize's moments, in the order they come, read off the prize's state. The last one is the prize itself: only it
     is checked for who has won (`by`). The rest prove that every lock on the way was really opened, in this world. */
  const PRIZES = {
    crown: {
      state: w => w.crown && w.crown.state,
      moments: {
        wall: s => !!(s.wall && s.wall.open),
        plaque: s => !!(s.plaque && s.plaque.open),
        piece3: s => !!s.piece3,
        door: s => !!s.door,
        lid: s => !!s.lid,
        taken: s => !!s.taken,
        won: s => !!s.won
      },
      last: "won",
      by: (s, pid) => !!(s.won && s.won.all.includes(pid))
    },
    // the Mechanic's Cap (works.js): each machine as it is fixed, then climbing out with all three done (crown.js `out`)
    mechanic: {
      state: w => w.works && w.crown && { fixed: w.works.state.fixed, won: w.crown.state.won },
      moments: {
        generator: s => s.fixed[0] > 0,
        pump: s => s.fixed[1] > 0,
        gate: s => s.fixed[2] > 0,
        won: s => !!s.won && s.won.prize === "mechanic"
      },
      last: "won",
      by: (s, pid) => !!(s.won && s.won.all.includes(pid))
    }
  };
  const EVERY = 30 * CHECK; // a save kept once a minute (CHECK is two seconds of steps)
  const SHORTEST = 15 * CHECK; // a proof starts at least 30 s before its moment when the game has been going that long

  function seen(world, prize) {
    const P = PRIZES[prize],
      s = P && P.state(world),
      out = {};
    if (!s) return out;
    for (const m of Object.keys(P.moments)) out[m] = P.moments[m](s);
    return out;
  }

  /* The page's half. `o.prize`: which prize this server is after. `o.mark(k, h)`: every fingerprint, for the trail.
     `o.moment(proof)`: a moment has come, with its proof (or null when this page joined too late to have one). */
  function recorder(world, o) {
    let saves = [],
      recs = [],
      before = null,
      k = -1;
    const R = {};
    R.loaded = at => {
      saves = [];
      recs = [];
      k = at;
      before = seen(world, o.prize);
    };
    R.played = (at, cmds, ins, h, save) => {
      if (before == null) before = seen(world, o.prize);
      k = at;
      recs.push([at, cmds, ins, h == null ? null : h]);
      if (h != null) {
        if (o.mark) o.mark(at, h);
        if (at % EVERY === 0 || !saves.length) {
          saves.push({ k: at, save });
          while (saves.length > 3) saves.shift();
        }
        // the steps before the oldest save kept are never wanted again
        const from = saves[0].k;
        let cut = 0;
        while (cut < recs.length && recs[cut][0] <= from) cut++;
        if (cut) recs.splice(0, cut);
      }
      const now = seen(world, o.prize);
      for (const m of Object.keys(now))
        if (now[m] && !before[m]) {
          before[m] = true;
          if (o.moment) o.moment(R.proof(m));
        }
    };
    /* The newest save at least SHORTEST before now, or the oldest there is. */
    R.proof = moment => {
      if (!saves.length) return { prize: o.prize, moment, k1: k, proof: null };
      let from = saves[0];
      for (const s of saves) if (k - s.k >= SHORTEST) from = s;
      let last = null;
      const steps = recs
        .filter(r => r[0] > from.k && r[0] <= k)
        .map(r => {
          const same = last && JSON.stringify(r[2]) === JSON.stringify(last);
          last = r[2];
          return r[3] == null ? [r[1], same ? 0 : r[2]] : [r[1], same ? 0 : r[2], r[3]];
        });
      return { prize: o.prize, moment, k0: from.k, k1: k, proof: { v: 1, save: from.save, recs: steps } };
    };
    return R;
  }

  /* The checker's half. `C`: core.js, `map`: map-data.js, `claim`: { prize, moment, k0, k1, proof }, `trail`: a Map of
     step → fingerprint the account sent while playing, `tag`: the account's tag. Says { ok, why }. */
  function verify(C, map, claim, trail, tag) {
    const no = why => ({ ok: false, why });
    const P = PRIZES[claim.prize];
    if (!P) return no("no such prize");
    if (!(claim.moment in P.moments)) return no("no such moment");
    const pr = claim.proof;
    if (!pr || pr.v !== 1 || typeof pr.save !== "string" || !Array.isArray(pr.recs)) return no("no proof");
    if (pr.recs.length !== claim.k1 - claim.k0) return no("the steps do not fill the stretch");
    if (trail.get(claim.k0) !== hash(pr.save)) return no("the world it starts from was never sent while playing");
    let w;
    try {
      w = C.create(map, { above: true, game: 1 });
      w.load(pr.save);
    } catch (e) {
      return no("the world it starts from does not load");
    }
    if (seen(w, claim.prize)[claim.moment]) return no("the moment had already happened");
    const DO = Multi.actions(w);
    let ins = null,
      k = claim.k0;
    for (const r of pr.recs) {
      if (!Array.isArray(r) || !Array.isArray(r[0])) return no("a step that is not one");
      if (r[1] !== 0) ins = r[1];
      if (!Array.isArray(ins)) return no("a step with no movement");
      try {
        Multi.step(w, DO, r[0], ins);
      } catch (e) {
        return no("a step the rules refused");
      }
      k++;
      w.take();
      if (k % CHECK === 0) {
        const h = hash(w.save());
        if (r[2] != null && r[2] !== h) return no(`the replay came apart at step ${k}`);
        if (!trail.has(k)) return no(`no fingerprint was sent for step ${k}`);
        if (trail.get(k) !== h) return no(`step ${k} is not the world that was played`);
      }
    }
    const s = P.state(w);
    if (!s || !P.moments[claim.moment](s)) return no("the moment never came");
    const mine = w.players.filter(p => p.acct === tag);
    if (!mine.length) return no("the account was not playing in this world");
    if (claim.moment === P.last && !mine.some(p => P.by(s, p.id))) return no("somebody else won it");
    return { ok: true, why: "" };
  }

  /* A saved game, and the crown (2026-12-16, Ric: "crown counts if you get it after a save"). A save is a world the
     checker can trust only as far as the trail: `verifySave` takes the world's text at the step it was saved (`save.world`),
     checks its fingerprint against what the saver's page sent while playing, and makes the save from it again, which
     must be the save that was kept. `start` is the fingerprint of the world a saved game opens as (rules/keep.js `into`):
     a game carried on from a save begins there, and its host's page sends it as the trail's first mark, so the checker
     can tell that game really began from that save. */
  function verifySave(C, map, save, trail) {
    const no = why => ({ ok: false, why });
    if (!Keep) return no("no saves here");
    if (!save || typeof save.world !== "string" || !save.keep) return no("no save");
    if (!trail.has(save.k)) return no("no fingerprint was sent for the step it was saved at");
    if (trail.get(save.k) !== hash(save.world)) return no("the world saved is not the world that was played");
    let again;
    try {
      const k = save.keep;
      again = Keep.make(save.world, save.k, { host: k.host, name: k.name, prize: k.prize });
    } catch (e) {
      return no("the world saved does not read");
    }
    return JSON.stringify(again) === JSON.stringify(save.keep)
      ? { ok: true, why: "" }
      : no("the save is not the world's");
  }
  function opened(C, map, keep) {
    const w = C.create(map, { above: true, game: 1 });
    Keep.into(C, map, w, keep);
    return w;
  }
  const start = (C, map, keep) => hash(opened(C, map, keep).save());

  return { PRIZES, seen, recorder, verify, verifySave, start, EVERY, SHORTEST };
});
