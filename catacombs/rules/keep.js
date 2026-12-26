/* Catacombs — a saved game (2026-12-16)
   ────────────────────────────────────────────────────────────────────────────
   Ric: "saving needs to somehow be implimented", then "it should be a save button", "lets just do host only", "you can
   save 3 you come back where u stood with everything you had", and of updates: "it just really needs to know where you
   are what stuff you had and the mobs ... the saves should be able to load into an updated one too" ("yes do it that
   way"). README, "Saving a game".

   A save is not the world as the lockstep keeps it (core.js `save`, every counter and timer, which almost any update
   changes). It is what matters, kept by name: every player (where they stood, their health, their pack and papers,
   with a few moment-to-moment things left out), what lies on the floor and what was searched, the prize's progress
   (crown.js's state), and the cast (mobs.js's lists, less what only lasts a moment: shots in the air, dust, breath).
   Opening one makes a fresh world from the game's own number on the rules of today and puts all of that back: a player
   has every field a new player has, then theirs over it, so a field an update adds starts as it would for anybody; a
   kind of monster an update takes away is left out; one it adds starts empty. What is left out comes back as for a
   world just made, so the world catches its breath: the director's timers and the cast's scares start again.

   A save from a version this page does not know is refused (`open` throws "too new"); an update that changes what a
   save means adds a step to `UP`, which brings older saves up to date. Rules only: nothing here draws, and nothing in
   it is a step of the world (it is not in multi.js `build`).                                                         */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make();
  else root.CatacombsKeep = make();
})(typeof self !== "undefined" ? self : this, function () {
  const V = 1;
  /* what a version's save needs to be read as the next one's: UP[1] takes a version 1 save to version 2, and so on */
  const UP = {};
  // the world's parts that are kept; the rest (blood, footprints, ripples, things in the air) starts fresh
  const WORLD = [
    "game",
    "time",
    "rs",
    "made",
    "refillAt",
    "players",
    "dropped",
    "marks",
    "thing",
    "wisp",
    "taken",
    "searched",
    "boxes",
    "fills",
    "crown",
    "works"
  ];
  // a player's moment-to-moment things, left out: the director's and the cast's timers, a move half made
  const PLAYER_NOT = ["director", "scare", "vx", "vy", "speed", "busy", "swap", "search", "into", "hit", "act", "fix"];
  // the cast's lists that only last a moment
  const MOBS_NOT = ["shots", "drops", "breath", "dust", "candles"];

  const without = (o, not) => {
    const out = {};
    for (const k of Object.keys(o || {})) if (!not.includes(k)) out[k] = o[k];
    return out;
  };

  /* A save from the world's text as the lockstep made it (core.js `save`) at step `k`. `meta`: { host, name, prize }:
     the host's player, the server's name and its prize. */
  function make(text, k, meta) {
    const s = JSON.parse(text),
      world = {};
    for (const key of WORLD) if (key in s) world[key] = s[key];
    world.players = (s.players || []).map(p => (p ? without(p, PLAYER_NOT) : p));
    if (s.mobs) {
      const state = {};
      for (const key of Object.keys(s.mobs.state || {})) if (!MOBS_NOT.includes(key)) state[key] = s.mobs.state[key];
      world.mobs = Object.assign(without(s.mobs, ["state"]), { state });
    }
    return {
      kv: V,
      k,
      host: meta.host,
      name: String(meta.name || "").slice(0, 24),
      prize: meta.prize || "crown",
      world
    };
  }

  /* What the list shows of a save, worked out from it: who was in it, the floor the host was on, the prize's locks. */
  function summary(keep, locks) {
    const ps = (keep.world.players || []).filter(p => p && !p.gone),
      h = keep.world.players[keep.host];
    return {
      who: ps.map(p => String(p.name || "Nobody").slice(0, 12)).slice(0, 5),
      floor: h && !h.out ? (h.level || 0) + 1 : 0,
      locks: locks || null
    };
  }

  /* The world's text for a save on the rules of today: `C` is core.js, `map` the sheet. Throws "too new" for a save from
     a version this page doesn't know. */
  function text(C, map, keep) {
    let k = keep;
    if (!k || typeof k.kv !== "number" || !k.world) throw new Error("not a save");
    if (k.kv > V) throw new Error("too new");
    while (k.kv < V) {
      if (!UP[k.kv]) throw new Error("too old");
      k = UP[k.kv](k);
    }
    const w = k.world,
      fresh = C.create(map, { above: true, game: w.game }),
      base = JSON.parse(fresh.save()),
      out = Object.assign({}, base);
    for (const key of WORLD) if (key in w) out[key] = w[key];
    const blank = base.players[0];
    out.players = (w.players || []).map((p, i) => {
      if (!p) return p;
      const q = Object.assign({}, blank, without(p, PLAYER_NOT), { id: i });
      // saved while changing batteries: the change starts again, or the set in his hand would be lost (2026-12-25)
      if (q.swapIn != null) q.swap = C.RULES.swap;
      return q;
    });
    if (base.mobs && w.mobs) {
      const state = {};
      for (const key of Object.keys(base.mobs.state))
        state[key] = MOBS_NOT.includes(key) ? [] : (w.mobs.state && w.mobs.state[key]) || [];
      out.mobs = Object.assign({}, base.mobs, without(w.mobs, ["state"]), { state });
    }
    return JSON.stringify(out);
  }

  /* Opens a save into `world` (the page's own, or the checker's): everybody but the host away until they come back
     (core.js `away`, `back`), and the host is `world.me`. The same on any machine, so the checker can make the world a
     saved game started from (`start` in check-claims.mjs) and know its fingerprint. */
  function into(C, map, world, keep) {
    world.load(text(C, map, keep));
    for (const p of world.players) if (p && p.id !== keep.host) world.away(p);
    if (world.players[keep.host]) {
      world.me = world.players[keep.host];
      world.players[keep.host].gone = false;
    }
    return world;
  }

  /* The players who can come back, for the page that asks who you were */
  const waiting = world =>
    world.players
      .filter(p => p && p.away && p.gone)
      .map(p => ({
        pid: p.id,
        name: String(p.name || "Nobody").slice(0, 12),
        acct: p.acct || null,
        where: p.away.out ? "up top" : "floor " + ((p.level || 0) + 1)
      }));

  return { V, make, summary, text, into, waiting };
});
