/* Digging the ground before it is needed, off the game's own thread (2026-12-04; TODO Bugs, "The game freezes while
   running around": Ric, "running around a bunch the game did keep freezing and that i thin was it loading in mobs").

   A 12 m piece of the ground is worked out the first time anything asks about it (`piece` in ground.js), and on the
   second floor that takes 160 ms, sometimes most of a second. Asked in the middle of a step, the game stopped for it:
   for every piece the page dug ahead of you, one a frame, and for every piece round somebody about to appear. Here a
   worker digs them instead, round you and round whoever is about to come (`mobs.soon`), and hands each over
   (`put`); the game only digs one itself if it is asked about before the worker has got there.

   A piece is a function of the floor, its place and which gates are open, and nothing else: the worker builds the same
   floors from the same files (`CatacombsGround.source`, `CatacombsMath.source`) on the same engine, so a piece made
   there is the piece the game would have made, to the bit (`test/digger.test.mjs` holds that in Node). If a gate moves
   while it is being made it is thrown away (`version`). Nothing here is part of the world, saved or sent: two copies of a
   world in a server can have dug different pieces and still agree. Browser only; with no worker (or one that fails) it
   does what the page did before, one piece a frame. Started from its own text, because a page opened from a folder may
   not start a worker from a file. */
(function (root) {
  "use strict";
  function CatacombsDigger(map, R) {
    let worker = null,
      ready = false,
      world = null;
    const asked = new Map(); // "L:ci:cj" → when it was asked
    const MAX = 3,
      STALE = 8000; // pieces asked at once; and when to give up on an answer and ask again
    try {
      if (
        typeof Worker !== "function" ||
        !root.CatacombsGround ||
        !root.CatacombsGround.source ||
        !root.CatacombsMath ||
        !root.CatacombsMath.source
      )
        throw 0;
      const text = `"use strict";const CatacombsMath=(${root.CatacombsMath.source})();const Ground=(${root.CatacombsGround.source})(CatacombsMath);let levels=null;
onmessage=e=>{const d=e.data;if(d.t==="init"){levels=Ground.create(d.map,1859,d.R);postMessage({t:"ready"});return;}
const l=levels[d.L];if(!l)return;const open=new Set(d.shut);for(const f of l.Q.features())if(f.gate)l.gate(f.gate,!open.has(f.gate));
const p=l.make(d.ci,d.cj);postMessage({t:"piece",L:d.L,ci:d.ci,cj:d.cj,v:d.v,f:p.f,kind:p.kind,neck:p.neck},[p.f.buffer,p.kind.buffer,p.neck.buffer]);};`;
      const url = URL.createObjectURL(new Blob([text], { type: "text/javascript" }));
      worker = new Worker(url);
      URL.revokeObjectURL(url);
      worker.onmessage = e => {
        const d = e.data;
        if (d.t === "ready") {
          ready = true;
          return;
        }
        asked.delete(d.L + ":" + d.ci + ":" + d.cj);
        const l = world && world.levels[d.L];
        if (l) l.put(d.ci, d.cj, { f: d.f, kind: d.kind, neck: d.neck }, d.v);
      };
      worker.onerror = () => {
        worker = null;
        ready = false;
      };
      worker.postMessage({ t: "init", map, R: JSON.parse(JSON.stringify(R)) });
    } catch (e) {
      worker = null;
    }

    /* Ask for the pieces round x, y on floor L, nearest first, as far as `r` pieces out. */
    function ask(L, x, y, r) {
      const l = world.levels[L];
      if (!l || !l.want) return;
      const now = Date.now();
      for (const [ci, cj] of l.want(x, y, r)) {
        if (asked.size >= MAX) return;
        const k = L + ":" + ci + ":" + cj,
          t = asked.get(k);
        if (t && now - t < STALE) continue;
        asked.set(k, now);
        worker.postMessage({ L, ci, cj, v: l.version, shut: [...l.shut] });
      }
    }
    /* Once a frame, for the player drawn: round him (two pieces out), down any shaft he is beside, round anybody about
       to appear near him, then on out to seven pieces. On the second floor the worker makes about ten pieces a second,
       and running takes about three new ones a second. */
    function frame(w, p, extra) {
      world = w;
      if (!p || p.out || !w.levels[p.level]) return;
      for (const [k, t] of asked) if (Date.now() - t > STALE) asked.delete(k);
      if (!worker || !ready) {
        w.levels[p.level].ahead(p.x, p.y);
        for (const e of extra || []) if (w.levels[e[0]]) w.levels[e[0]].ahead(e[1], e[2], 1);
        return;
      }
      ask(p.level, p.x, p.y, 2);
      // the foot of a shaft he is beside, three pieces out: going down lands him there, among whoever lives near it
      for (const e of extra || []) for (let r = 1; r <= 3; r++) ask(e[0], e[1], e[2], r);
      // the pieces within 6 m of each seat: where they first look for somewhere to stand (mobs.js `spotIn`)
      if (w.mobs && w.mobs.soon)
        for (const s of w.mobs.soon(p))
          for (const [dx, dy] of [
            [-6, -6],
            [6, -6],
            [-6, 6],
            [6, 6]
          ])
            ask(s[0], s[1] + dx, s[2] + dy, 0);
      // and out to seven pieces (86 m and more): everybody comes within 70 m of him, and moves only within 60 (mobs.js `comes`)
      for (let r = 3; r <= 7; r++) ask(p.level, p.x, p.y, r);
    }
    return {
      frame,
      get working() {
        return !!worker && ready;
      }
    };
  }
  root.CatacombsDigger = CatacombsDigger;
})(typeof self !== "undefined" ? self : this);
