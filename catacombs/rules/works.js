/* The Mechanic's Cap (docs/MECHANIC.md), built 2026-12-24 (Ric: "your a mechanical worker and you need to go fix some
   machines in there", "the city pays you to do it", "build it into the game"). The three machines that hold the water
   back and what a hand can do to each: the generator (fuses) and the pump (lantern oil) on floor 1, which is dry, then the
   floodgate (the wrench) on floor 2, which floods round it. Floors 3 and 4 are under water and shut.

   Rules only, like core.js: nothing here draws or listens. The mockups in docs/mockups/catacombs/ (generator.html,
   pump.html, floodgate.html) are where each machine was made and tuned with Ric, and this is their rules, less the
   pretend friends: change a number there first. The generator keeps its mockup's 640 by 360 and the other two their 320
   by 180; draw/works.js draws all three from the state here.

   A player at a machine has `p.fix`: which one, where his hand is on the picture, and what it is doing. Everything a hand
   does comes through one action, `hand` (multi.js `fix`), so everybody sees everybody's. No step ever needs two people.
   The prize itself (who is on it, who earned it, how it is won) is crown.js's, as the crown's is. */
(function (root, make) {
  if (typeof module === "object" && module.exports) module.exports = make(require("./dmath.js"));
  else (root.CatacombsWorks = make(root.CatacombsMath)).source = String(make); // its own text, for multi.js `build`
})(typeof self !== "undefined" ? self : this, function (Dm) {
  "use strict";
  const Math = Dm.math; // the same maths on every device: rules/dmath.js
  const ID = "mechanic",
    TAU = Math.PI * 2,
    PAPERS = ["order", "dirgen", "dirpump", "dirgate"],
    GEN = 0,
    PUMP = 1,
    GATE = 2;
  /* Where each stands: the foot of a straight stretch of wall with room in front of it, and the way it faces, found on the
     ground as it is dug (nothing is dug for them). The pump is right over the floodgate, for its pipe to go down to
     it, and on the map between two of the ways in's names: it was under "Tombe-Issoire, south" (Ric, 2026-12-25). `w` along the wall and `d` out from it are the ground it takes up;
     `mouth` is how far along the floodgate its opening is, between the two piers, which is where the water comes from. */
  const PLACES = [
    { m: GEN, key: "generator", level: 0, x: 142, y: 110, a: -2.5, w: 1.9, d: 0.62 },
    { m: PUMP, key: "pump", level: 0, x: 217, y: 173.4, a: 1.57, w: 1.9, d: 0.62 },
    { m: GATE, key: "gate", level: 1, x: 217.7, y: 183.4, a: 1.5, w: 1.9, d: 0.5, mouth: 0.54 }
  ];
  /* How far each metre of floor 2 is from the floodgate, on foot: "A" is at it, one letter a metre, "." is rock or too
     far. Written by tools/build-flood.mjs, because the rules never search the ground while the game runs; run it again if
     the ground near there changes. */
  /* flood:start (tools/build-flood.mjs writes this; never by hand) */
  const FLOOD = {
    x: 187,
    y: 153,
    w: 64,
    rows: [
      ".........................h....hh................................",
      ".........................g.....g................................",
      ".........................f.....e....ghhh........................",
      ".....................hgfee.....d..fgfggghhh.....................",
      ".....................hfeddc....cdeffeff..gg.....................",
      "..................hhhgfe.cb....bb...dee..ffg....................",
      "..................hgg.....a...baa...cd...eef...h................",
      "...................ff.....ZZabbaZ...bcccdddeefghhh..............",
      "....................e.....YZ....YZZaabbbcccdefgggh..............",
      ".............hh.....d.....X.....XYZaZaaabbbc...ff...............",
      "..............g.....c.....WW....W...YZZZaaab...ee...............",
      "............gff.....b.....VV...VV...XYYYZZaa...dde...h..........",
      "...........hgfe.....aZ....VU...UU...WXXXYYZZZaabcdefgh..........",
      "..............dd....ZY.....T...TTTUUVWWWXYYYYZabcddefgh.........",
      "..............cc.....X.....S...SSSTUVVVVWXXXYZabbc...gh.........",
      "........hh.....b.....W.....R...RRSTUUUU...WW....ab...fg.........",
      ".........g.....a.....V.....Q...QQ....TT...VV....Za...efg........",
      ".........f.....Z.....U.....PPPQPPP...SS...UUV...YZabcdefgh......",
      ".........ee....Y.....TTSRQPOO..OOO...RRRSSSTUVWXYZabcdefgh......",
      ".........dd....XW....SSS...NN..NNNOOPQQQRRSTUVVWXYabceef........",
      ".........cc....WV....SR.....M..MMMNOPPPPQQRSTUVWXY...fef........",
      "..........b.....U..RRQQ.....K..MLL...OOOPQRSTUVWXY....de........",
      "....h.....a.....T..RQQPONMLKJ..KKK...NNNOPQRSTUVWXY...cdefgh....",
      "....g.....Z.....S...P.PON...IJJKJJK..MMNOPQRSTUVWXYZabcdefgh....",
      "....f.....YX....R...O.O....IHI..IIJJKLMNOOPQRSTUVWXYZbcdefgh....",
      "....ee....XW.TSRQPONNNOP.HHHGHHHHHIIJKLMNOPQRSTUWXX...cc....hh..",
      "....dd....XWVUT.RQ..MMPP.GGGFGHHGGHI.LLMNOPQR....WW...bb....gg..",
      ".....c..ZYXX....RR..LL.Q.GFEE...FF....KL..PPQ....VV...aab...fgh.",
      ".....baZYXWW.....Q..KJ.R..EDD...EEF...JK...OPQ...UVWXYZabcdefgh.",
      "hgfdcbaZ...V.....P...JIS...DC...DDE...IJKLMNOPQRSTUVWXYZabcdefgh",
      "hgf..c.....U.....OO..IHH...CBAABCDEFGHIJKLMNOPQRSTUVW.ZZa...fg..",
      ".....cb....TTRQPONN...HGFEDCBAABCDEFGHIJKL.NOP...UU....ab...gg..",
      "......a....TSRQPONMLKIHGFEDCBBBBCDE...IJK...PP...VVW...bb...hh..",
      "......Z....TSRQP..ML.JIHG..DCCCCCDE...JKK...QQ...WWW...bcdefgh..",
      "......YXWVUTT.....N.KJIHHH.EDDDDDEF...KLL...QRSTUVWXYZabcdefgh..",
      "......ZY....U.....OOLKJIIHGFEEEEEFFGHIJKLMNOPQRSTUVWXYZabde.gh..",
      "h....bZa....V.....PPLKKJIHGGFFFFFGGHIJKLMNOPQRST.VWXYZabc.......",
      "gfedcbab....WX....QPLLLKJIHHGGGGGHHII.KLM...QR....WXYZabc.......",
      "gg.....c....XX.....OMMLKJII.HH...IIJ...MM...RSS...XYYZabcd......",
      "hh.....d....YY.....OO.LLL...II...JJK...NN...STT..YYZZabcdefgh...",
      ".......e.....Z.....P..MMM...JJ...KKL..OOOPQRSTUVWXYZabbcdefgh...",
      ".......f.....a.....Q..NNN...KKKLMLLMMNOPPQQRSTUVWXYZa..def......",
      ".......gg....b.....RSPOOOONMLLLMMMMNNOPQQR..TUV...Za....ef......",
      ".......hh....cd....SSQPPPONNMMMMONNO...RRS...UV...aab...fg......",
      ".............de....TTRQQP..ONNNOOOOP...SST...VW...bbc..ggh......",
      "..............f.....USRRQRQPOOOOP.PQ...TTT..XWXYZabcddefgh......",
      "..............g.....VTSSRRQ.PPP...QRRSTUUUVWXXYYZabcdefgh.......",
      "..............h.....WUTTSTSRQQQRSRRSSTUVVVWWXYZZ..ccd...........",
      "..............h.....VVUUTTSSRRRRSSSTTTUVWW...aa....de...........",
      "..............gg...XWWVVUUTTSSS...TUUUVWXX...bbb...ee...........",
      "............hgff...XXX.WVUUUTTT...UVVVWWXY...ccc.ggffgh.........",
      "..............fe..ZYY..WWVVVUUU...VWWWXXYYabcdddefgggh..........",
      "...............dcbaZZ..XXWWWVVVWXXWXXXYYZZabcdeeffghh...........",
      "...............dcbbabaZYYXXXWWWWXYXYYYZZaaabcdef................",
      "...............edccbbaaZZYYYXXXXYYYZZ...bbbcdefg................",
      "...............eeddcc...aZ...YYYZZZaa..ccccddefg................",
      "..............gffeedd...ba...ZZZaaabb..ddddeeffg................",
      "..............hgg.fee...cb...aaabbbccdeeeeeffggh................",
      "...............h..gff..edcddbbbbcccdddeffffgghh.................",
      ".................hhgggfeededccccdddeee..ggg.....................",
      "...................hhggffef...dd...ffg..hhh.....................",
      ".....................hhggfg...ee...ggg..........................",
      ".......................hhgh...ff...hhh..........................",
      ".........................h...hggh...............................",
      ".............................hhh................................"
    ].join("")
  };
  /* flood:end */
  /* The water. `reach` m of floor 2 are under it; walking toward the gate against it is slower the nearer you are, from
     `edge` to `most` of your speed taken, `held` once the pump is drawing it down. Stop, and it slides you back a bit before
     you find your feet (Ric, 2026-12-25: "if you stop moving you should slid back a bit"): from `slide` m/s where it is
     strongest to nothing in `feet` s, about half a metre by the gate and a hand's breadth at the edge. It never carries
     anybody off, and nobody drowns (Ric, 2026-12-24). Once the gate is down it is gone in `drain` s. */
  const WATER = { reach: 28, edge: 0.15, most: 0.82, held: 0.62, drain: 75, slide: 1.7, feet: 0.9 };
  /* The washerwoman, this prize's horror (Ric, 2026-12-25; docs/MECHANIC.md "The washerwoman"). One build-up and one big
     scare, tied to what the team does and never to a clock: a floor 2 visit is short. She only scares and separates:
     nobody is hurt, and nobody's work is undone but a turned pipe. */
  const HER = {
    seen: 15, // m of water from the gate at which she swims by the first to come so near
    behind: 8, // m behind him she starts
    swim: 3.1, // m/s, against the current as if it were not there
    beside: 0.75, // m she passes him at
    tug: 0.9, // m a hand on your leg takes you back
    tugs: 2,
    far: 0.16, // how loud she hums, 0 to 1: far off,
    by: 0.4, // about the gate,
    loud: 1, // and to the one she has picked
    rest: [14, 26], // s between one trick at the gate and the next
    sunk: 2.6, // s a loose pipe is under
    hand: 1.9, // s her hand is up, turning a pipe
    turn: 0.9, // and when in that it turns
    peek: 3, // s her face is at the edge
    shy: 70, // of the screen's 320: a hand nearer her than this and she is gone
    start: [0.3, 0.5], // how far the gate is down when she picks somebody
    swell: 4.5, // s it gets louder,
    hush: 2, // s of nothing but water,
    says: [2.9, 2, 1.9, 1.8, 3.2], // s of each of her lines, at his ear (sounds/generated/washer-line-1 to -5),
    black: 5, // then s of pure black (Ric, 2026-12-25), in which she takes him: 4 of humming and a drop of water a second, 1 of no humming
    drag: 10, // m away,
    face: 0.85, // and s of her face coming out of it (closeups/meta.js)
    pull: 4.2, // m/s
    reach: 30 // m from the gate she will take somebody
  };
  const EXTRA_CELLS = 1; // four sets of batteries going in, as for the crown (Ric: "also 4 batteries again")
  const STEP = 1.7, // m from it you can step up to one
    STAND = 0.5; // m out from its front you stand

  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v)),
    wrap = d => d - TAU * Math.round(d / TAU);

  /* ==== the generator's numbers and places ==== */
  const G = {
    burnt: 4, // of the six fuses, how many are burnt at the start
    full: 11, // hand speed (radians a second) that puts the needle at the very end
    heavy: 1.3, // how fast the engine comes up to the wheel; the wheel itself goes with your hand at once
    coast: 0.13, // how fast it runs down when let go: slow enough to get to the switch
    green: [0.56, 0.75],
    over: 0.96,
    overFor: 0.7, // s held against the end before it backfires by itself
    slot: i => ({ x: 76 + i * 34, y: 196 }),
    door: { x: 56, y: 150, w: 208, h: 92 },
    sw: { x: 222, top: 58, bot: 122 },
    wheel: { x: 500, y: 208, r: 60, arm: 44 },
    box: { x: 452, y: 40, w: 142, h: 72 },
    bed: s => ({ x: [122, 170, 232][s], y: 322 }),
    floor: 284 // below this a fuse is set down; above it, dropped, and it breaks
  };
  const inTray = p => p.x > 88 && p.x < 280 && p.y > 298 && p.y < 346;

  /* ==== the pump's ==== (n is how many people there are at it) */
  const P = {
    stuck: n => (n > 4 ? 5 : n > 2 ? 4 : 3),
    pour: 1.1, // seconds of oil a gear wants
    rock: 220, // how far a hand has to rock an oiled one to free it
    strokes: 12, // and the beam, in ends of its swing
    drain: n => 39 + 1.2 * n,
    rise: 75, // s for the water to come all the way back while it is stopped
    help: 0.6,
    oil: n => [24, 23, 22, 21, 20][n - 1] || 20, // s a full line of oil lasts: the fewer hands, the longer
    press: n => [13, 11, 9, 8, 7][n - 1] || 7,
    vent: 1.5,
    // x, y, radius, teeth: one size of tooth for all, each exactly two radii from the next, so they mesh
    gears: [
      [217.96, 111.24, 13.263, 9],
      [206.92, 80.76, 19.158, 13],
      [181.39, 66.03, 10.316, 7],
      [150, 88, 28, 19],
      [113.93, 104.79, 11.789, 8],
      [97.04, 80.64, 17.684, 12],
      [87.44, 54.34, 10.316, 7],
      [63.91, 45.73, 14.737, 10]
    ],
    play: 1.6,
    drive: 3,
    beam: { x: 150, y: 27, arm: 44 },
    shelf: { x: 222, y: 14, w: 53, h: 24 },
    well: { x: 52, y: 160, a: 40, b: 12 },
    lever: { x: 289, y: 92 },
    button: { x: 267, y: 110 },
    flasks: 3
  };

  /* ==== the floodgate's ==== */
  const F = {
    length: [7, 9], // how many pieces the line is made from
    done: 3, // how many of them are already right and tight
    spare: 0.5, // how many of the other places have a piece in that isn't needed
    tighten: 2.4, // rad round the wrench has to go to tighten one
    loosen: 1.6, // and back the other way to loosen one
    lost: n => (n > 3 ? 4 : 3),
    fall: 26, // s for the gate to come down by itself
    cranked: 10, // and with somebody turning the wheel well
    jams: n => (n > 3 ? [0.12, 0.3, 0.45] : [0.2, 0.45]),
    wash: n => 2 * n,
    ahead: 0.3,
    tug: 0.9,
    shakes: n => 2 + n,
    loosens: n => (n > 4 ? 2 : 1),
    knocks: [1, 4],
    rattle: 6,
    left: 0.45,
    nx: 5,
    ny: 3,
    cell: 26,
    gx: 62,
    gy: 34,
    valve: { x: 41, y: 99 },
    gate: { x: 234, y: 44, w: 64, h: 99, up: 20 },
    crank: { x: 209, y: 109 },
    peg: { x: 153, y: 14 }
  };
  const NX = F.nx,
    NY = F.ny,
    DX = [1, 0, -1, 0],
    DY = [0, 1, 0, -1]; // right, down, left, up
  const mid = k => ({ x: F.gx + 13 + F.cell * (k % NX), y: F.gy + 13 + F.cell * Math.floor(k / NX) }),
    opens = q => (q.bend ? [q.rot, (q.rot + 1) % 4] : [q.rot, (q.rot + 2) % 4]),
    stopY = q => F.gate.y + F.gate.up + q * (F.gate.h - F.gate.up),
    grabAt = j => ({ x: j.x + j.lean * 8, y: Math.max(stopY(j.stop) + 8, 128) }),
    placeAt = q => {
      const c = Math.floor((q.x - F.gx) / F.cell),
        r = Math.floor((q.y - F.gy) / F.cell);
      return c < 0 || r < 0 || c >= NX || r >= NY ? -1 : r * NX + c;
    };
  /* Follow the pipe from the main: what it goes through, and where it stops. `any` doesn't mind a loose bolt. Shared with
     the drawing, which has the spray to put there. */
  function follow(at, any) {
    let c = 0,
      r = NY - 1,
      from = 2;
    const through = [];
    for (;;) {
      const inside = c >= 0 && r >= 0 && c < NX && r < NY,
        k = r * NX + c,
        q = inside ? at[k] : null,
        x = F.gx + 13 + F.cell * c + DX[from] * 13,
        y = F.gy + 13 + F.cell * r + DY[from] * 13,
        stop = why => ({ through, why, k: q ? k : -1, x, y, dir: (from + 2) % 4 });
      if (!q || Math.abs(q.spin) > 0.02 || !opens(q).includes(from)) return stop("open");
      if (!any && q.tight < 1 && !(q.rattle > 0)) return stop("loose");
      through.push(k);
      const out = opens(q).find(d => d !== from);
      if (c === NX - 1 && r === 0 && out === 0) return { through, why: "gate", k: -1, x, y, dir: 0 };
      c += DX[out];
      r += DY[out];
      from = (out + 2) % 4;
    }
  }

  function create(w) {
    // w: { players, events, now, h32, game, fresh, room, pack, lay, crown, settle, ring, dark, face }
    const { players, events } = w;
    const blank = () => ({ n: 0, m: [null, null, null], fixed: [0, 0, 0], given: [], her: null });
    let st = blank();
    /* Its own dice, hashes off a count of how many it has thrown, so no die of the world's is spent and nothing else in a
       game changes for being on this prize. */
    const R = (k = 1) => w.h32(st.n++, 7919, w.game() * 29 + 1709) * k,
      deal = a => {
        for (let i = a.length - 1; i > 0; i--) {
          const j = Math.floor(R(i + 1));
          [a[i], a[j]] = [a[j], a[i]];
        }
        return a;
      },
      pick = a => a[Math.floor(R(a.length))];

    const live = () => {
      const c = w.crown();
      return !!(c && c.state && c.state.prizes[ID] && c.state.prizes[ID].lead != null);
    };
    const over = () => live() && st.fixed.every(t => t > 0);
    const running = m => st.fixed[m] > 0;
    const at = m => players.filter(p => p && p.fix && p.fix.m === m);
    const crew = () => clamp(players.filter(p => p && !p.gone).length, 1, 5);
    const here = m => clamp(at(m).length, 1, 5);
    // what is heard at a machine, and what somebody there is told (draw/works.js has the words; `who` null is everybody at it)
    const snd = (m, s, k = 1) => {
      const q = PLACES[m];
      events.push({
        type: "work",
        m,
        s,
        k,
        level: q.level,
        x: q.x + Math.cos(q.a) * 0.3,
        y: q.y + Math.sin(q.a) * 0.3
      });
    };
    const bump = p => {
      p.fix.bump = w.now();
    };

    /* ---- going in ---- the order and the directions are each player's own, given once, like the Crown's letter and
       confession, and the bag: spare fuses, a flask of lantern oil, a fourth set of batteries. The wrench is not in it:
       there is one, on the floodgate's wall ("so the people wont need to come down with it"). */
    function ready(p) {
      if (st.given.includes(p.id)) return false;
      st.given.push(p.id);
      for (const what of PAPERS) if (!p.bag.some(t => t.what === what)) p.bag.push(w.fresh(what, {}));
      const give = (what, more) => {
        const t = w.fresh(what, more);
        if (w.room(p, what)) w.pack(p, t);
        else w.lay(p, t);
      };
      give("fuses");
      give("oil", { left: 1 });
      for (let i = 0; i < EXTRA_CELLS; i++) give("cells");
      return true;
    }

    /* ---- where there is something to do (core.js `nearby`, `use`) ---- */
    function spots(p) {
      if (!live() || p.out) return [];
      return PLACES.filter(q => q.level === p.level).map(q => ({
        kind: "work",
        what: q.key,
        m: q.m,
        done: running(q.m),
        level: q.level,
        x: q.x + Math.cos(q.a) * q.d * 0.6,
        y: q.y + Math.sin(q.a) * q.d * 0.6,
        r: STEP
      }));
    }
    function use(p, o) {
      const q = PLACES[o.m];
      if (!live() || !q || q.level !== p.level || p.fix) return null;
      if (!st.m[o.m]) st.m[o.m] = [generator, pump, gate][o.m]();
      p.fix = Object.assign({ m: o.m, x: 160, y: 158, touch: 0, bump: 0 }, HANDS[o.m]());
      if (o.m === GEN) {
        p.fix.x = 330;
        p.fix.y = 270;
        spares(p);
      }
      if (o.m === PUMP) flaskOf(p);
      p.vx = p.vy = p.speed = 0;
      events.push({ type: "fix", who: p.id, m: o.m });
      return "fix";
    }
    /* Away from it: whatever was in his hand goes back or falls. */
    function off(p) {
      const h = p && p.fix;
      if (!h) return false;
      const M = st.m[h.m];
      if (h.m === GEN && h.hold) letGo(p, M);
      if (h.m === PUMP) putFlask(p, M, true);
      if (h.m === GATE) {
        if (M.held.some(q => q.by === p.id)) drop(p, M, clamp(h.x, 20, 300), clamp(h.y, 60, 170));
        giveUp(p, M);
      }
      p.fix = null;
      events.push({ type: "fixoff", who: p.id });
      return true;
    }
    const able = p =>
      !p.out && !p.dead && !p.gone && !p.climb && !p.held && !p.into && !p.act && !(p.ko > 0) && !p.swap;

    /* What a hand does, from the page: ["d", x, y, touch] down, ["m", x, y, x, y, …] moved, a few points at a time,
       ["u", x, y, cancelled] let go, ["q"] stepped back. */
    function hand(p, a) {
      if (!p || !p.fix || !Array.isArray(a) || a.length > 41) return false;
      if (a[0] === "q") return off(p);
      const h = p.fix,
        M = st.m[h.m],
        big = h.m === GEN ? 2 : 1,
        n = a.slice(1);
      if (!M || !["d", "m", "u"].includes(a[0]) || n.length < 2 || !n.every(v => typeof v === "number" && isFinite(v)))
        return false;
      const point = i => ({ x: clamp(n[i], 0, 320 * big), y: clamp(n[i + 1], 0, 180 * big) }),
        D = DOES[h.m];
      if (a[0] === "d") {
        const q = point(0);
        h.touch = n[2] ? 1 : 0;
        h.x = q.x;
        h.y = q.y;
        D.down(p, h, M, q);
      } else if (a[0] === "m") {
        for (let i = 0; i + 1 < n.length; i += 2) if (p.fix) D.move(p, h, M, point(i));
      } else {
        const q = point(0);
        h.x = q.x;
        h.y = q.y;
        D.up(p, h, M, q, !!n[2]);
      }
      return true;
    }

    /* A machine is fixed. Whoever is within 40 m of it has their share of the prize (crown.js `saw`), as at the crown's
       locks. */
    function fixed(m) {
      st.fixed[m] = w.now();
      const q = PLACES[m];
      w.crown().saw(q.key, q.level, q.x, q.y);
      events.push({ type: "fixed", m, level: q.level, x: q.x, y: q.y, all: over() });
    }

    /* ==== the generator ==== */
    function generator() {
      const sizes = deal([0, 0, 1, 1, 2, 2]),
        bad = deal([0, 1, 2, 3, 4, 5]).slice(0, G.burnt);
      return {
        door: 0,
        opened: false,
        slots: sizes.map((s, i) => ({
          s,
          f: { s, b: bad.includes(i) ? 1 + Math.floor(R(3)) : 0 },
          soot: bad.includes(i)
        })),
        loose: [],
        bits: [],
        ang: 0.6,
        w: 0,
        run: 0,
        dir: 1,
        spin: 0,
        needle: 0,
        sw: 0,
        swTo: 0,
        hot: 0,
        tick: 0,
        blew: 0,
        blewAt: -1
      };
    }
    // the fuses in his bag, one of each size, go in the tray, when it has none of a size that will do
    function spares(p) {
      const M = st.m[GEN],
        k = p.bag.findIndex(t => t.what === "fuses");
      if (k < 0 || running(GEN) || M.loose.length > 5) return;
      p.bag.splice(k, 1);
      for (const s of [0, 1, 2]) lie(M, { s, b: 0 }, G.bed(s).x, G.bed(s).y);
    }
    function lie(M, f, x, y) {
      M.loose.push({ s: f.s, b: f.b, x, y });
      if (M.loose.length > 16) M.loose.shift();
    }
    const good = M => M.slots.every(s => s.f && !s.f.b),
      cranker = () => at(GEN).find(p => p.fix.crank) || null;
    // dropped from any height, it breaks; set down in the tray or on the ground, it doesn't (Ric)
    function fall(M, f, x, y) {
      snd(GEN, "drop");
      M.bits.push({
        s: f.s,
        b: f.b ? 1 : 0,
        x,
        from: y,
        y: clamp(Math.max(y + 10, 300 + R(44)), 300, 350),
        at: w.now()
      });
      if (M.bits.length > 14) M.bits.shift();
    }
    function letGo(p, M) {
      const h = p.fix,
        f = h.hold;
      if (!f) return;
      h.hold = null;
      if (inTray(h)) {
        const b = G.bed(f.s),
          free = !M.loose.some(q => Math.hypot(q.x - b.x, q.y - b.y) < 9);
        lie(M, f, free ? b.x : h.x, free ? b.y : clamp(h.y, 312, 332));
        snd(GEN, "fit", 0.5);
      } else if (h.y > G.floor) {
        lie(M, f, clamp(h.x, 32, 608), clamp(h.y, h.x > 300 ? 310 : 296, 348)); // the engine's timber foot is in the way on the right
        snd(GEN, "fit", 0.4);
      } else fall(M, f, h.x, h.y);
    }
    const far = (h, r) => r * 1.33 + (h.touch ? 9 : 0);
    function slotNear(M, h, q) {
      let k = -1,
        d = far(h, 14);
      M.slots.forEach((s, i) => {
        const o = G.slot(i),
          e = Math.abs(q.x - o.x) + Math.max(0, Math.abs(q.y - o.y) - 34);
        if (e < d) {
          d = e;
          k = i;
        }
      });
      return k;
    }
    function put(p, h, M, q) {
      const i = slotNear(M, h, q);
      if (i < 0 || !M.opened) return letGo(p, M);
      const s = M.slots[i],
        f = h.hold;
      if (s.f || M.door < 0.6) return bump(p);
      if (f.s > s.s) {
        bump(p);
        snd(GEN, "clunk");
        return;
      }
      h.hold = null;
      if (f.s < s.s) {
        fall(M, f, G.slot(i).x, G.slot(i).y);
        snd(GEN, "clunk", 0.6);
        return;
      }
      s.f = f;
      snd(GEN, "fit");
    }
    function contact(M) {
      const n = M.needle;
      if (!good(M)) {
        M.swTo = 0;
        return;
      }
      if (n < G.green[0]) {
        M.swTo = 0;
        M.run *= 0.35;
        M.w *= 0.35;
        if (n > 0.08) snd(GEN, "cough");
        return;
      }
      if (n > G.green[1]) return backfire(M);
      snd(GEN, "cough");
      for (const p of at(GEN)) p.fix.crank = false;
      fixed(GEN);
    }
    function backfire(M) {
      M.swTo = 0;
      M.w = M.run = M.hot = 0;
      M.blew = w.now();
      const s = M.slots.map((q, i) => i).filter(i => M.slots[i].f && !M.slots[i].f.b);
      M.blewAt = s.length ? pick(s) : -1;
      if (M.blewAt >= 0) {
        M.slots[M.blewAt].f.b = 1 + Math.floor(R(3));
        M.slots[M.blewAt].soot = true;
      }
      for (const p of at(GEN)) p.fix.crank = false;
      snd(GEN, "bang");
    }
    const onDoor = (M, q) =>
      q.y > G.door.y - 4 &&
      q.y < G.door.y + G.door.h + 4 &&
      (M.opened ? q.x > G.door.x - 22 && q.x < G.door.x + 5 : q.x > G.door.x && q.x < G.door.x + G.door.w);
    const genDoes = {
      down(p, h, M, q) {
        h.px = q.x;
        h.py = q.y;
        h.took = false;
        if (onDoor(M, q)) {
          // it shuts again whenever you like; the machine runs with it shut, but nobody can get at the fuses
          if (M.opened && M.door < 1) return;
          M.opened = !M.opened;
          return snd(GEN, "door");
        }
        if (h.hold) return put(p, h, M, q);
        if (Math.hypot(q.x - G.wheel.x, q.y - G.wheel.y) < G.wheel.r + far(h, 6)) {
          if (running(GEN)) return;
          if (cranker()) {
            bump(p);
            return;
          }
          h.crank = true;
          h.last = Math.atan2(q.y - G.wheel.y, q.x - G.wheel.x);
          h.aim = M.ang + wrap(h.last - M.ang);
          return;
        }
        if (Math.abs(q.x - G.sw.x) < far(h, 16) && q.y > G.sw.top - 18 && q.y < G.sw.bot + 16) {
          if (M.swTo || M.sw > 0.05 || running(GEN)) return;
          M.swTo = 1;
          return snd(GEN, "switch");
        }
        if (running(GEN)) return;
        const i = M.opened && M.door >= 0.6 ? slotNear(M, h, q) : -1;
        if (i >= 0 && M.slots[i].f) {
          h.hold = M.slots[i].f;
          M.slots[i].f = null;
          h.took = true;
          return snd(GEN, "pull");
        }
        let best = -1,
          bd = far(h, 17);
        M.loose.forEach((o, k) => {
          const d = Math.hypot(o.x - q.x, o.y - q.y);
          if (d < bd) {
            bd = d;
            best = k;
          }
        });
        if (best >= 0) {
          const o = M.loose.splice(best, 1)[0];
          h.hold = { s: o.s, b: o.b };
          h.took = true;
          return snd(GEN, "box");
        }
        if (q.x > G.box.x && q.x < G.box.x + G.box.w && q.y > G.box.y && q.y < G.box.y + G.box.h) {
          h.hold = { s: clamp(Math.floor((q.x - G.box.x) / (G.box.w / 3)), 0, 2), b: 0 };
          h.took = true;
          snd(GEN, "box");
        }
      },
      move(p, h, M, q) {
        if (h.crank && Math.hypot(q.x - G.wheel.x, q.y - G.wheel.y) > 9) {
          const a = Math.atan2(q.y - G.wheel.y, q.x - G.wheel.x);
          h.aim += wrap(a - h.last);
          h.last = a;
        }
        h.x = q.x;
        h.y = q.y;
      },
      up(p, h, M, q) {
        h.crank = false;
        // dragged somewhere: it goes in where you let go. Only clicked: it stays in your hand till the next click
        if (h.hold && h.took && Math.hypot(q.x - h.px, q.y - h.py) > 16) put(p, h, M, q);
        h.took = false;
      }
    };
    function genStep(M, dt) {
      const won = running(GEN),
        c = won ? null : cranker(),
        was0 = M.ang;
      M.door = clamp(M.door + (M.opened ? dt : -dt) * 3);
      // the wheel's handle goes with the hand at once: the weight is all in the engine (`run`, what the needle shows), which
      // comes up to it slowly and carries the wheel on when it is let go. Dragging a heavy wheel felt clunky (Ric)
      if (won) {
        M.w += (M.dir * G.full * 1.3 - M.w) * dt;
        M.ang += M.w * dt;
      } else if (c) {
        const h = c.fix;
        h.aim = M.ang + clamp(h.aim - M.ang, -2.4, 2.4);
        M.ang += (h.aim - M.ang) * (1 - Math.exp(-26 * dt));
        M.spin += ((M.ang - was0) / dt - M.spin) * (1 - Math.exp(-7 * dt));
        M.w = M.spin;
        if (Math.abs(M.spin) > 0.5) M.dir = M.spin < 0 ? -1 : 1;
        const s = Math.abs(M.spin);
        M.run += (s - M.run) * Math.min(1, dt * (s > M.run ? G.heavy : 0.9));
      } else {
        M.run *= Math.exp(-G.coast * dt);
        if (M.run < 0.12) M.run = 0;
        M.w += (M.dir * M.run - M.w) * Math.min(1, dt * 5);
        M.spin = M.w;
        M.ang += M.w * dt;
      }
      if (!won) {
        M.tick += Math.abs(M.ang - was0);
        if (M.tick > TAU / 5) {
          M.tick = 0;
          snd(GEN, "tick", 0.4 + M.run / G.full);
        }
      }
      if (Math.abs(M.ang) > 4000 * TAU && !c) M.ang -= TAU * Math.floor(M.ang / TAU);
      const v = good(M) ? (won ? 0.655 : M.run / G.full) : 0;
      M.needle += (clamp(v) - M.needle) * Math.min(1, dt * 9);
      if (c && good(M) && v > G.over) {
        M.hot += dt;
        if (M.hot > G.overFor) backfire(M);
      } else M.hot = 0;
      const was = M.sw;
      if (M.sw < M.swTo) M.sw = Math.min(M.swTo, M.sw + dt * 8);
      else if (M.sw > M.swTo) M.sw = Math.max(M.swTo, M.sw - dt * 4);
      if (was < 1 && M.sw >= 1 && !won) contact(M);
    }

    /* ==== the pump ==== */
    function pump() {
      const bad = deal([0, 1, 2, 4, 5, 6, 7]).slice(0, P.stuck(crew()));
      return {
        gears: P.gears.map((g, i) => ({
          stuck: bad.includes(i),
          oil: bad.includes(i) ? 0 : 0.4 + R(0.6),
          uses: 0.85 + R(0.3),
          free: 0,
          feel: 0,
          known: false,
          wob: 0
        })),
        turn: 0,
        aim: 0, // how far hands have still to turn it
        coast: 0, // and how fast it was going, rad/s, for when they let go
        speed: 0,
        caught: false,
        on: false,
        push: 0,
        strain: 0,
        beam: 0,
        work: 0,
        level: 1,
        press: 0,
        vent: 0,
        flasks: [{ here: true, by: -1 }], // one is on the shelf already; more come down with whoever has one
        spills: [],
        shake: 0,
        blown: 0
      };
    }
    // the flask in his bag goes on the shelf, up to three; a lantern oil found down there does as well
    function flaskOf(p) {
      const M = st.m[PUMP],
        k = p.bag.findIndex(t => t.what === "oil");
      if (k < 0 || running(PUMP) || M.flasks.length >= P.flasks) return;
      p.bag.splice(k, 1);
      M.flasks.push({ here: true, by: -1 });
      snd(PUMP, "take");
    }
    const leverAt = M => ({ x: P.lever.x - 15 + Math.round(M.vent * 4), y: P.lever.y - 6 + Math.round(M.vent * 16) }),
      endOf = (M, s) => ({
        x: P.beam.x + s * Math.cos(M.beam * 0.28) * P.beam.arm,
        y: P.beam.y + s * Math.sin(M.beam * 0.28) * P.beam.arm
      }),
      stuckIn = M => M.gears.map((q, i) => i).filter(i => M.gears[i].stuck);
    // the nearest stuck one each side of where the beam joins: what it works on
    function facing(M) {
      const o = [];
      for (let i = P.drive - 1; i >= 0; i--)
        if (M.gears[i].stuck) {
          o.push(i);
          break;
        }
      for (let i = P.drive + 1; i < M.gears.length; i++)
        if (M.gears[i].stuck) {
          o.push(i);
          break;
        }
      return M.gears[P.drive].stuck ? [P.drive] : o;
    }
    function loosen(M, q, k) {
      // it only gives once it is oiled
      if (!q.stuck || q.oil < 1) return;
      q.free += k;
      if (q.free < 1) return;
      q.stuck = q.known = false;
      q.free = 0;
      snd(PUMP, "free");
    }
    /* A hand on a gear, moved by d along it and a round it. It keeps hold when the gear breaks loose (Ric, 2026-12-24: "it
       should keep ahold and start spinning not let go"): a free one gives as far as the next stuck one lets it, and once
       none is stuck the whole train turns with the hand and runs on a little after it. */
    function rock(p, h, M, d, a) {
      const q = M.gears[h.on];
      if (M.speed > 0.15) {
        bump(p);
        return false;
      }
      const k = Math.abs(d);
      q.feel += k;
      if (q.stuck && q.feel > 8) q.known = true;
      h.told += k;
      if (h.told > 14) {
        h.told = 0;
        snd(PUMP, q.stuck ? "clunk" : "tick", q.stuck ? 0.7 : 1);
      }
      // a stuck one does not move at all, oiled or not, until it is free: it is the hand that shakes (Ric)
      if (q.stuck) {
        h.strain = w.now();
        if (q.oil < 1) {
          return true;
        }
        loosen(M, q, k / P.rock);
        if (q.stuck) return true;
      }
      const r = P.gears[h.on][2];
      if (!stuckIn(M).length) {
        const by = clamp(a, (-3 * k) / r, (3 * k) / r) * (r / P.gears[P.drive][2]); // near the middle a small move is a big angle
        M.aim = clamp(M.aim + ((h.on - P.drive) % 2 ? -by : by), -1.5, 1.5);
        return true;
      }
      q.wob = clamp(q.wob + d / r, -P.play / r, P.play / r);
      return true;
    }
    const flaskIn = (M, p) => M.flasks.find(f => f.by === p.id) || null;
    function putFlask(p, M, quiet) {
      const f = flaskIn(M, p);
      if (!f) return;
      f.by = -1;
      f.here = true;
      p.fix.tip = false;
      p.fix.pour = -1;
      if (!quiet) snd(PUMP, "take", 0.7);
    }
    const gearAt = (h, q) => {
      let best = -1,
        bd = h.touch ? 6 : 3;
      P.gears.forEach(([x, y, r], i) => {
        const d = Math.hypot(q.x - x, q.y - y) - r;
        if (d < bd) {
          bd = d;
          best = i;
        }
      });
      return best;
    };
    const inWell = (x, y) => Math.pow((x - P.well.x) / P.well.a, 2) + Math.pow((y - P.well.y) / P.well.b, 2) < 1,
      landAt = (x, y) =>
        inWell(x, P.well.y) ? P.well.y + 2 : x > 88 && x < 278 && y < 131 ? 133 : Math.max(y + 6, 158); // where oil that misses comes down
    const pumpDoes = {
      down(p, h, M, q) {
        h.lx = q.x;
        h.ly = q.y;
        if (running(PUMP)) return;
        const near = h.touch ? 18 : 12,
          S = P.shelf,
          mates = at(PUMP).filter(o => o !== p),
          theirs = () => {
            bump(p);
          };
        if (q.x > S.x - 2 && q.x < S.x + S.w + 2 && q.y < S.y + S.h + 3) {
          if (flaskIn(M, p)) return putFlask(p, M);
          const f = M.flasks.find(o => o.by < 0);
          if (!f) {
            bump(p);
            return;
          }
          f.by = p.id;
          f.here = false;
          return snd(PUMP, "take");
        }
        if (flaskIn(M, p)) {
          h.tip = true; // it pours wherever you click (Ric); the shelf is where it is put down
          return;
        }
        for (const s of [-1, 1]) {
          const e = endOf(M, s);
          if (Math.hypot(e.x - q.x, e.y - q.y) >= near) continue;
          if (mates.some(o => o.fix.beam === s)) return theirs();
          h.beam = s;
          return;
        }
        const l = leverAt(M);
        if (Math.hypot(l.x - q.x, l.y - q.y) < near + 2 || Math.hypot(P.lever.x - q.x, P.lever.y - q.y) < near) {
          if (mates.some(o => o.fix.vent)) return theirs();
          h.vent = true;
          return snd(PUMP, "lever", 0.6);
        }
        if (Math.hypot(P.button.x - q.x, P.button.y - q.y) < (h.touch ? 14 : 9)) return push(p, M);
        const i = gearAt(h, q);
        if (i < 0) return;
        if (mates.some(o => o.fix.on === i)) return theirs();
        if (M.speed > 0.15) {
          bump(p);
          return;
        }
        h.on = i;
        h.gx = q.x;
        h.gy = q.y;
      },
      move(p, h, M, q) {
        h.x = q.x;
        h.y = q.y;
        if (h.on >= 0) {
          const [x, y] = P.gears[h.on],
            a = wrap(Math.atan2(q.y - y, q.x - x) - Math.atan2(h.ly - y, h.lx - x));
          if (!rock(p, h, M, (a < 0 ? -1 : 1) * Math.hypot(q.x - h.lx, q.y - h.ly), a)) h.on = -1;
        }
        h.lx = q.x;
        h.ly = q.y;
      },
      up(p, h) {
        h.on = h.pour = -1;
        h.tip = h.vent = false;
        h.beam = 0;
      }
    };
    // the button on the motor: it runs if every gear turns, and strains and cuts out if one does not
    function push(p, M) {
      M.push = w.now();
      snd(PUMP, "lever", 0.7);
      if (M.on) return;
      if (!running(GEN)) return;
      if (stuckIn(M).length) {
        M.strain = M.shake = w.now();
        snd(PUMP, "clunk", 0.8);
        return;
      }
      M.on = M.caught = true;
      M.shake = w.now();
      snd(PUMP, "catch");
    }
    function pumpStep(M, dt) {
      const won = running(PUMP),
        all = at(PUMP),
        n = here(PUMP);
      for (const f of M.flasks)
        if (f.by >= 0 && !all.some(p => p.id === f.by)) {
          f.by = -1;
          f.here = true;
        }
      for (const p of all) {
        const h = p.fix;
        h.pour = -1;
        if (!h.tip || won || !flaskIn(M, p)) continue;
        // onto the gear under the hand, or the first one the oil falls on, or the floor
        const x = h.x - 8;
        let i = gearAt(h, h);
        if (i < 0)
          P.gears.forEach(([gx, gy, r], k) => {
            if (Math.abs(gx - x) < r && gy > h.y && (i < 0 || gy < P.gears[i][1])) i = k;
          });
        h.pour = i;
        if (i >= 0) {
          const q = M.gears[i];
          q.oil += dt / P.pour;
          if (q.oil > 0.88) q.oil = 1;
        } else if ((h.spilt += dt) > 0.05) {
          h.spilt = 0;
          const y = landAt(x, h.y);
          if (!inWell(x, y)) {
            M.spills.push([Math.round(x + R(12) - 6), Math.round(y + R(4) - 2), 2 + Math.floor(R(4))]);
            if (M.spills.length > 90) M.spills.shift();
          }
        }
      }
      // the beam: up at one end is down at the other, and two go faster than one
      const on = all.filter(p => p.fix.beam),
        was = M.beam;
      let move = 0;
      if (on.length && !won) {
        const cap = (on.length > 1 ? 5.6 : 3.2) * dt;
        for (const p of on) {
          const to = clamp(((p.fix.y - P.beam.y) * p.fix.beam) / (P.beam.arm * 0.2764), -1, 1) - M.beam;
          if (Math.abs(to) > Math.abs(move)) move = to;
        }
        move = clamp(move, -cap, cap);
      } else move = clamp(-M.beam, -0.5 * dt, 0.5 * dt);
      M.beam = clamp(M.beam + move, -1, 1);
      const did = on.length ? Math.abs(M.beam - was) : 0;
      M.work += (did / dt / 3.2 - M.work) * Math.min(1, dt * 3);
      if (did)
        for (const i of facing(M)) {
          const q = M.gears[i];
          q.feel += did * 4;
          if (q.feel > 25) q.known = true;
          loosen(M, q, did / 2 / P.strokes);
        }
      // the gears: one that runs out of oil seizes and stops the lot
      const going = M.on && !stuckIn(M).length && !won;
      M.speed += clamp((going || won ? 1 : 0) - M.speed, -dt * 10, dt * 0.7);
      M.turn += M.speed * (1.5 + 0.9 * M.work) * dt; // pumping turns them faster, which drains it faster and uses more oil
      // turned by hand: eased after the hand, which only reports now and then, and running on when it lets go
      if (stuckIn(M).length) M.aim = M.coast = 0;
      else if (M.aim || M.coast) {
        const held = all.some(p => p.fix.on >= 0),
          by = M.aim * (1 - Math.exp(-22 * dt));
        M.aim -= by;
        if (held) M.coast += (by / dt - M.coast) * (1 - Math.exp(-9 * dt));
        else M.coast *= Math.exp(-1.6 * dt);
        if (!held && Math.abs(M.coast) < 0.05) M.aim = M.coast = 0;
        M.turn += held ? by : by + clamp(M.coast, -6, 6) * dt;
      }
      if (M.turn < -2000) M.turn += TAU * 252;
      if (M.turn > 2000) M.turn -= TAU * 252; // a whole number of turns of every gear
      M.gears.forEach((q, i) => {
        if (q.wob && !all.some(p => p.fix.on === i)) q.wob += clamp(-q.wob, -dt, dt);
        if (!M.on || won || q.stuck) return;
        q.oil -= (dt * M.speed * q.uses * (1 + 0.6 * M.work)) / P.oil(n);
        if (q.oil > 0) return;
        q.oil = 0;
        q.stuck = q.known = true;
        q.free = 0.3;
        M.on = false;
        M.shake = w.now();
        snd(PUMP, "free");
        snd(PUMP, "clunk");
      });
      // the pressure, and the lever that lets it off
      const open = all.some(p => p.fix.vent);
      M.vent = clamp(M.vent + (open ? dt * 6 : -dt * 5));
      if (going) M.press += (dt / P.press(n)) * (1 + 0.3 * M.work);
      M.press = Math.max(0, M.press - (M.vent * dt) / P.vent - (going ? 0 : dt * 0.1));
      if (M.press >= 1) {
        M.press = 0.35;
        M.shake = M.blown = w.now();
        snd(PUMP, "free");
        for (const i of deal(M.gears.map((q, k) => k).filter(k => !M.gears[k].stuck && M.gears[k].oil > 0.3)).slice(
          0,
          Math.min(3, n)
        ))
          M.gears[i].oil = 0.3;
      }
      // floor 2, a long way down: only the board shows it
      if (going)
        M.level = Math.max(0, M.level - (dt / P.drain(n)) * M.speed * (1 - 0.6 * M.vent) * (1 + P.help * M.work));
      else if (!won) M.level = Math.min(1, M.level + dt / P.rise);
      if (M.level <= 0.03 && going) {
        for (const p of all) {
          putFlask(p, M, true);
          pumpDoes.up(p, p.fix);
        }
        snd(PUMP, "catch", 0.6);
        fixed(PUMP);
      }
    }

    /* ==== the floodgate ==== */
    const toward = (a, b) => [0, 1, 2, 3].find(d => a[0] + DX[d] === b[0] && a[1] + DY[d] === b[1]);
    // a way across the board from the main, bottom left, to the gate, top right
    function route() {
      for (;;) {
        const way = [[0, NY - 1]],
          seen = [(NY - 1) * NX];
        while (way.length < F.length[1]) {
          const [c, r] = way[way.length - 1];
          if (c === NX - 1 && r === 0) break;
          const on = deal([0, 1, 2, 3])
            .map(d => [c + DX[d], r + DY[d]])
            .find(([a, b]) => a >= 0 && b >= 0 && a < NX && b < NY && !seen.includes(b * NX + a));
          if (!on) break;
          way.push(on);
          seen.push(on[1] * NX + on[0]);
        }
        const [c, r] = way[way.length - 1];
        if (c === NX - 1 && r === 0 && way.length >= F.length[0]) return way;
      }
    }
    function gate() {
      const n = crew(),
        way = route(),
        on = Array(NX * NY).fill(null),
        good = deal(way.map((_, i) => i)).slice(0, way.length - Math.max(4, way.length - F.done)),
        piece = (bend, rot, tight) => ({ bend, rot, tight, spin: 0, rattle: 0 });
      way.forEach(([c, r], i) => {
        const a = i ? toward(way[i], way[i - 1]) : 2,
          b = i < way.length - 1 ? toward(way[i], way[i + 1]) : 0,
          bend = (a + 2) % 4 !== b,
          want = bend && (a + 1) % 4 !== b ? b : a,
          out = good.includes(i) ? 0 : bend ? 1 + Math.floor(R(3)) : R() < 0.75 ? 1 : 0;
        on[r * NX + c] = piece(bend, (want + out) % 4, good.includes(i) ? 1 : 0);
      });
      for (let k = 0; k < on.length; k++) if (!on[k] && R() < F.spare) on[k] = piece(R() < 0.6, Math.floor(R(4)), 0);
      const lost = deal(way.map((_, i) => i).filter(i => !good.includes(i)))
        .slice(0, F.lost(n))
        .map((i, k) => {
          const c = way[i][1] * NX + way[i][0],
            q = on[c];
          on[c] = null;
          return { p: q, x: 60 + k * 105 + R(30), y: 172, vy: 0, f: R(), a: R(9) };
        });
      const spread = (k, a, b) => Array.from({ length: k }, (_, i) => a + (b - a) * (k > 1 ? i / (k - 1) : 0.5));
      return {
        n,
        at: on,
        lost,
        held: [],
        tool: { x: F.peg.x, y: F.peg.y, by: -1 },
        shakes: spread(F.shakes(n), 0.14, 0.86),
        next: 0,
        washes: spread(F.wash(n), 0.2, 0.6),
        wash: 0,
        made: 3,
        jams: F.jams(n).map((stop, i) => ({
          id: i,
          stop,
          x: [246, 280, 263][i],
          in: 1,
          pull: 0,
          lean: [0.14, -0.12, 0.04][i],
          held: -1
        })),
        gone: [],
        wheel: 0,
        wound: 0,
        ang: 0.6,
        can: false,
        jammed: false,
        moving: 0,
        valve: 0,
        lever: 0,
        wet: 0,
        wetLine: [],
        leak: false,
        press: 0,
        gate: 0,
        level: 1,
        shake: 0
      };
    }
    const heldBy = (M, p) => M.held.find(q => q.by === p.id) || null,
      winder = () => at(GATE).find(p => p.fix.crank) || null,
      // somebody else's hand is on it
      onIt = (p, k) => at(GATE).some(o => o !== p && o.fix.on === k),
      has = (M, p) => M.tool.by === p.id;
    function giveUp(p, M) {
      if (!has(M, p)) return;
      M.tool.by = -1;
      M.tool.x = p.fix.x;
      M.tool.y = p.fix.y;
      snd(GATE, "tick", 1.5);
    }
    function drop(p, M, x, y) {
      const i = M.held.findIndex(q => q.by === p.id);
      if (i < 0) return;
      M.lost.push({ p: M.held.splice(i, 1)[0].p, x, y, vy: 0, f: R(), a: R(9) });
    }
    function gripped(p, h, M, k) {
      h.on = k;
      h.undoing = M.at[k].tight >= 1; // tightening or loosening is settled as you take hold
      h.undo = 0;
    }
    function locked(p) {
      bump(p);
      snd(GATE, "tick");
    }
    // the wrench goes round by d: one way it bites, the other it only clicks
    function swing(h, q, d) {
      h.ang += d;
      h.clicks += Math.abs(d);
      if (h.clicks > 0.45) {
        h.clicks = 0;
        snd(GATE, "tick", d > 0 ? 1 : 0.4);
      }
      if (q.tight < 1) h.undoing = false;
      if (h.undoing) {
        // so the back swing of a stroke never undoes what you are tightening, and one let go half way is still tight
        h.undo = Math.max(0, h.undo - d);
        if (h.undo >= F.loosen) {
          q.tight = 0;
          h.undoing = false;
          snd(GATE, "tight", 0.8);
        }
        return;
      }
      if (d <= 0 || q.tight >= 1 || q.spin) return;
      q.tight = Math.min(1, q.tight + d / F.tighten);
      if (q.tight >= 1) snd(GATE, "tight");
    }
    // by hand, as far as you take it; let go, it settles on the nearest quarter
    function spinBy(q, d) {
      q.spin -= d / (TAU / 4);
      for (; q.spin < -0.5; q.spin++) {
        q.rot = (q.rot + 1) % 4;
        snd(GATE, "turn", 0.7);
      }
      for (; q.spin > 0.5; q.spin--) {
        q.rot = (q.rot + 3) % 4;
        snd(GATE, "turn", 0.7);
      }
      q.tight = q.rattle = 0;
    }
    function putPipe(p, h, M, q) {
      h.fresh = false;
      const k = placeAt(q),
        o = heldBy(M, p);
      if (k >= 0 && !M.at[k]) {
        M.held.splice(M.held.indexOf(o), 1);
        Object.assign(o.p, { tight: 0, spin: 0, rattle: 0 });
        M.at[k] = o.p;
        return snd(GATE, "tight", 0.6);
      }
      if (k >= 0) {
        bump(p);
        return;
      }
      drop(p, M, q.x, q.y);
    }
    const gateDoes = {
      down(p, h, M, q) {
        h.fx = q.x;
        h.fy = q.y;
        h.last = null;
        h.swept = 0;
        h.told = false;
        if (running(GATE)) return;
        // it can be looked over, but not worked, while the water is too deep to get at it
        if (!running(PUMP)) {
          bump(p);
          return;
        }
        if (heldBy(M, p)) {
          h.fresh = false; // put down when you let go
          return;
        }
        const T = M.tool,
          theirs = () => {
            bump(p);
          };
        if (T.by < 0 && q.x > T.x - 9 && q.x < T.x + 32 && Math.abs(q.y - T.y) < (h.touch ? 14 : 9)) {
          T.by = p.id;
          return snd(GATE, "turn", 0.8);
        }
        const k = placeAt(q),
          pipe = k >= 0 && M.at[k];
        if (has(M, p) && !pipe) giveUp(p, M); // anything but a pipe wants a bare hand
        if (Math.abs(q.x - F.valve.x) < 15 && q.y > F.valve.y - 24 && q.y < F.valve.y + 12) {
          M.valve = M.valve ? 0 : 1;
          return snd(GATE, "valve");
        }
        if (Math.hypot(q.x - F.crank.x, q.y - F.crank.y) < 14) {
          if (winder()) return theirs();
          h.crank = true;
          h.last = Math.atan2(q.y - F.crank.y, q.x - F.crank.x);
          return;
        }
        let best = -1,
          bd = h.touch ? 16 : 11;
        M.lost.forEach((l, i) => {
          const d = Math.hypot(l.x - q.x, l.y - q.y);
          if (d < bd) {
            bd = d;
            best = i;
          }
        });
        if (best >= 0) {
          M.held.push({ by: p.id, p: M.lost.splice(best, 1)[0].p });
          h.fresh = true;
          return snd(GATE, "turn", 0.6);
        }
        const jam = M.jams.find(
          j => q.y > stopY(j.stop) - 5 && q.y < 150 && Math.abs(q.x - (j.x + j.lean * (143 - q.y))) < (h.touch ? 13 : 9)
        );
        if (jam) {
          if (at(GATE).some(o => o !== p && o.fix.tug === jam.id)) return theirs();
          h.tug = jam.id;
          return;
        }
        if (!pipe) return;
        if (onIt(p, k)) return theirs();
        gripped(p, h, M, k);
      },
      move(p, h, M, q) {
        h.x = q.x;
        h.y = q.y;
        if (h.crank) {
          const a = Math.atan2(q.y - F.crank.y, q.x - F.crank.x),
            d = wrap(a - h.last);
          h.last = a;
          if (Math.hypot(q.x - F.crank.x, q.y - F.crank.y) <= 2) return;
          // either way will do, and it is stiff unless the gate can move
          if (!M.can) {
            if (Math.abs(d) > 0.02) {
              h.bump = w.now();
            }
            return;
          }
          M.ang += d;
          M.wound += d;
          h.notch += Math.abs(d);
          if (h.notch > 1) {
            h.notch = 0;
            snd(GATE, "tick", 1.2);
          }
          return;
        }
        if (h.on < 0) return;
        const o = M.at[h.on];
        if (!o) {
          h.on = -1;
          return;
        }
        const m = mid(h.on),
          x = q.x - m.x,
          y = q.y - m.y,
          tool = has(M, p);
        if (Math.hypot(x, y) < 4) {
          h.last = null;
          return;
        }
        const a = Math.atan2(y, x);
        if (h.last === null) {
          h.last = a;
          if (tool) h.ang = a;
          return;
        }
        if (Math.hypot(x, y) > 18 && h.swept < 0.7 && !tool) {
          // pulled straight off
          if (o.tight >= 1) {
            if (!h.told) locked(p);
            h.told = true;
            return;
          }
          M.at[h.on] = null;
          o.tight = o.spin = o.rattle = 0;
          M.held.push({ by: p.id, p: o });
          h.on = -1;
          h.fresh = false;
          return snd(GATE, "turn", 0.6);
        }
        const d = wrap(a - h.last);
        h.swept += Math.abs(d);
        h.last = a;
        if (tool) {
          h.ang = a - d;
          swing(h, o, d);
        } else if (o.tight < 1) spinBy(o, d);
        else if (h.swept > 0.35 && !h.told) {
          h.told = true;
          locked(p);
        }
      },
      up(p, h, M, q, cancelled) {
        const k = h.on,
          moved = Math.hypot(q.x - h.fx, q.y - h.fy);
        h.on = -1;
        if (h.crank || h.tug >= 0) {
          h.crank = false;
          h.tug = -1;
          return;
        }
        if (heldBy(M, p)) {
          if (!h.fresh || moved > 8) putPipe(p, h, M, q);
          h.fresh = false;
          return;
        }
        if (k < 0 || running(GATE) || cancelled || h.swept >= 0.35 || moved >= 5 || !M.at[k]) return;
        if (has(M, p)) return;
        // a click is a quarter turn
        const o = M.at[k];
        if (o.tight >= 1) return locked(p);
        o.rot = (o.rot + 1) % 4;
        o.tight = o.rattle = 0;
        o.spin += 1;
        snd(GATE, "turn");
      }
    };
    function gateStep(M, dt) {
      const won = running(GATE),
        all = at(GATE),
        t = w.now();
      // whoever has gone let go of what they had, however they went
      if (M.tool.by >= 0 && !all.some(p => p.id === M.tool.by)) M.tool.by = -1;
      for (let i = M.held.length; i--;)
        if (!all.some(p => p.id === M.held[i].by))
          M.lost.push({ p: M.held.splice(i, 1)[0].p, x: 150, y: 140, vy: 0, f: R(), a: R(9) });
      M.at.forEach((q, k) => {
        if (!q) return;
        if (q.spin && !all.some(p => p.fix.on === k && !has(M, p))) q.spin -= clamp(q.spin, -dt * 7, dt * 7);
        if (q.rattle > 0) q.rattle = q.tight >= 1 ? 0 : Math.max(0, q.rattle - dt);
      });
      M.lever += clamp(M.valve - M.lever, -dt * 6, dt * 6);
      // the water goes along the line a piece at a time, as far as the line is good
      const f = follow(M.at),
        on = M.lever > 0.6 && !won;
      let same = 0;
      while (same < M.wetLine.length && M.wetLine[same] === f.through[same]) same++;
      M.wet = Math.min(M.wet, same + 0.99);
      M.wet = on
        ? Math.min(f.through.length + (f.why === "gate" ? 1 : 0), M.wet + dt * 11)
        : Math.max(0, M.wet - dt * 25);
      M.wetLine = f.through.slice(0, Math.ceil(M.wet));
      M.leak = on && f.why !== "gate" && M.wet >= f.through.length;
      const flows = on && f.why === "gate" && M.wet >= f.through.length;
      M.press = clamp(M.press + (flows ? dt / 1.1 : -dt * 0.9));
      for (const p of all) {
        const h = p.fix;
        if (h.tug < 0) continue;
        const j = M.jams.find(q => q.id === h.tug);
        if (!j) {
          h.tug = -1;
          continue;
        }
        // it gives a little at a time, and settles back if you let go
        const g = grabAt(j),
          was = Math.floor(j.pull * 5);
        j.held = t;
        j.pull += (clamp((Math.hypot(h.x - g.x, h.y - g.y) - 4) / 18) * dt) / F.tug;
        if (Math.floor(j.pull * 5) !== was) snd(GATE, "tick", 1.2);
        if (j.pull < 1) continue;
        M.jams.splice(M.jams.indexOf(j), 1);
        M.gone.push({ id: j.id, stop: j.stop, lean: j.lean, x: j.x, y: 150, t: 0 });
        if (M.gone.length > 8) M.gone.shift();
        h.tug = -1;
        snd(GATE, "pop", 0.6);
      }
      for (const j of M.jams) {
        j.in = Math.min(1, j.in + dt * 2.5);
        if (j.held < t - 0.2) j.pull = Math.max(0, j.pull - dt * 0.6);
      }
      // the lost ones go round and round, out at the left and in again by the gate; no water, no moving (Ric)
      const deep = M.level * 31,
        run = M.level < 0.06 ? 0 : M.level;
      for (const l of M.lost) {
        // pulled under, and up again on the other side: the washerwoman (`her`)
        if (l.sunk > 0) {
          l.sunk = Math.max(0, l.sunk - dt);
          if (l.sunk < HER.sunk / 2 && !l.over) {
            l.over = 1;
            l.x = l.x < 160 ? 215 + R(80) : 25 + R(80);
          }
          l.vy = 0;
          l.y = Math.min(205, l.y + 90 * dt);
          if (l.sunk) continue;
          l.y = 184;
        }
        const low = Math.min(Math.max(180 - deep + 5 + l.f * Math.max(0, deep - 14), 152), 172);
        if (l.y < low - 2) {
          l.vy += 260 * dt;
          l.y = Math.min(low, l.y + l.vy * dt);
        } else {
          l.vy = 0;
          l.y += (low - l.y) * Math.min(1, dt * 6);
          l.x -= 16 * run * dt;
          l.a += dt * Math.min(1, run * 2);
          if (l.x < -14) l.x = 334;
        }
      }
      for (let i = M.gone.length; i--;) {
        const o = M.gone[i],
          k = Math.min(1, run * 2);
        o.t += dt;
        o.x -= 45 * k * dt;
        o.y = Math.min(172, o.y + 12 * k * dt);
        if (o.x <= -40) M.gone.splice(i, 1);
      }
      if (M.tool.by < 0) {
        M.tool.x += (F.peg.x - M.tool.x) * Math.min(1, dt * 9);
        M.tool.y += (F.peg.y - M.tool.y) * Math.min(1, dt * 9);
      }
      // the wheel runs on a moment after you let go
      M.wheel += (Math.abs(M.wound) / dt / 7 - M.wheel) * Math.min(1, dt * 5);
      M.wound = 0;
      const limit = M.jams.reduce((a, j) => Math.min(a, j.stop), 1);
      M.jammed = limit < 1 && M.gate >= limit - 1e-6;
      M.moving = 0;
      M.can = !won && flows && M.press > 0.6 && !M.jammed;
      if (M.can) coming(M, dt, limit, f, all);
      M.level += clamp(1 - M.gate - M.level, -dt * 0.35, dt);
    }
    // the gate, coming down in jerks, and what its shaking does to the pipes
    function coming(M, dt, limit, f, all) {
      M.moving = Math.sin(w.now() * 5.2) > -0.3 ? 1 : 0.15;
      M.gate = Math.min(
        limit,
        M.gate + dt * M.moving * 1.45 * (1 / F.fall + clamp(M.wheel) * (1 / F.cranked - 1 / F.fall))
      );
      if (M.next < M.shakes.length && M.gate > M.shakes[M.next]) {
        const hit = deal([...f.through]).filter(k => M.at[k].tight >= 1 && !all.some(p => p.fix.on === k)),
          k = F.knocks.includes(M.next) && hit.length ? hit.pop() : -1,
          n = F.loosens(M.n);
        M.next++;
        if (k >= 0) {
          const q = M.at[k],
            m = mid(k);
          M.at[k] = null;
          q.tight = q.rattle = 0;
          M.lost.push({ p: q, x: m.x, y: m.y, vy: 0, f: R(), a: R(9) });
        }
        for (const i of hit.slice(0, n)) {
          M.at[i].tight = F.left;
          M.at[i].rattle = F.rattle + R(2);
        }
        M.shake = w.now();
        snd(GATE, "pop");
      }
      if (M.wash < M.washes.length && M.gate > M.washes[M.wash]) {
        const gap = x => M.jams.reduce((a, j) => Math.min(a, Math.abs(j.x - x)), 99),
          x = deal([244, 254, 264, 274, 284]).reduce((a, b) => (gap(b) > gap(a) ? b : a));
        M.jams.push({
          id: M.made++,
          stop: Math.min(0.93, M.gate + F.ahead),
          x,
          in: 0,
          pull: 0,
          lean: (R() - 0.5) * 0.5,
          held: -1
        });
        M.wash++;
      }
      if (M.gate < 1) return;
      M.shake = w.now();
      snd(GATE, "clang");
      for (const p of all) {
        giveUp(p, M);
        Object.assign(p.fix, { on: -1, tug: -1, crank: false });
      }
      fixed(GATE);
    }

    /* A hand, as it comes to each: every field it will ever have, so two copies of the world never differ in their order. */
    const HANDS = [
      () => ({ hold: null, crank: false, aim: 0, last: 0, px: 0, py: 0, took: false }),
      () => ({
        on: -1,
        beam: 0,
        vent: false,
        tip: false,
        pour: -1,
        lx: 0,
        ly: 0,
        gx: 0,
        gy: 0,
        told: 0,
        spilt: 0,
        strain: 0
      }),
      () => ({
        on: -1,
        tug: -1,
        crank: false,
        ang: 0.8,
        undoing: false,
        undo: 0,
        clicks: 0,
        notch: 0,
        last: null,
        swept: 0,
        fresh: false,
        told: false,
        fx: 0,
        fy: 0
      })
    ];
    const DOES = [genDoes, pumpDoes, gateDoes],
      STEPS = [genStep, pumpStep, gateStep];

    /* ==== the water on floor 2 ==== */
    const left = () => {
      if (!live()) return 0;
      return st.fixed[GATE] ? clamp(1 - (w.now() - st.fixed[GATE]) / WATER.drain) : 1;
    };
    const metres = (x, y) => {
      const i = Math.floor(x) - FLOOD.x,
        j = Math.floor(y) - FLOOD.y;
      if (i < 0 || i >= FLOOD.w || j < 0) return -1;
      const c = FLOOD.rows.charCodeAt(j * FLOOD.w + i);
      return c >= 65 ? c - 65 - (c > 90 ? 6 : 0) : -1; // A to Z, then a on
    };
    let near = null; // the nearest a 4 m block comes to the gate, by block: what makes it wet (core.js `block`)
    function blocks() {
      near = new Map();
      for (let j = 0; j * FLOOD.w < FLOOD.rows.length; j++)
        for (let i = 0; i < FLOOD.w; i++) {
          const x = FLOOD.x + i,
            y = FLOOD.y + j,
            d = metres(x, y);
          if (d < 0) continue;
          const k = Math.floor(x / 4) + "," + Math.floor(y / 4);
          if (!near.has(k) || near.get(k) > d) near.set(k, d);
        }
      return near;
    }
    function flooded(level, x, y) {
      if (level !== 1) return false;
      const u = left();
      if (!(u > 0)) return false;
      const d = (near || blocks()).get(Math.floor(x / 4) + "," + Math.floor(y / 4));
      return d != null && d <= WATER.reach * u;
    }
    /* The current at a spot: how much of your speed walking straight at the gate it takes, and the way to the gate, which
       is the way it comes from. Null where there is none. */
    function current(level, x, y) {
      if (level !== 1) return null;
      const u = left();
      if (!(u > 0)) return null;
      const d = metres(x, y);
      if (d < 0 || d > WATER.reach * u) return null;
      let gx = 0,
        gy = 0;
      for (let j = -1; j <= 1; j++)
        for (let i = -1; i <= 1; i++) {
          const e = i || j ? metres(x + i, y + j) : -1;
          if (e < 0) continue;
          const l = i * i + j * j;
          gx += ((d - e) * i) / l;
          gy += ((d - e) * j) / l;
        }
      const l = Math.hypot(gx, gy);
      if (l < 1e-6) return null;
      const most = running(PUMP) ? WATER.held : WATER.most;
      return { x: gx / l, y: gy / l, d, s: (WATER.edge + (most - WATER.edge) * (1 - d / WATER.reach)) * u };
    }
    // what is left of his speed going the way (mx, my)
    function against(p, mx, my) {
      const c = current(p.level, p.x, p.y),
        l = Math.hypot(mx, my);
      if (!c || l < 0.05) return 1;
      return 1 - c.s * Math.max(0, (mx * c.x + my * c.y) / l);
    }
    /* Which way and how fast it slides somebody who has just stopped, m/s, or null: not at the gate, where there is
       something to hold on to, so it never takes you off the work. `idle` is how long he has stood still. */
    function drift(p) {
      if (!(p.idle < WATER.feet)) return null;
      const c = current(p.level, p.x, p.y),
        q = PLACES[GATE];
      if (!c || Math.hypot(p.x - q.x, p.y - q.y) < STEP + 0.6) return null;
      const v = WATER.slide * c.s * (1 - p.idle / WATER.feet);
      return { x: -c.x * v, y: -c.y * v };
    }
    /* What is on foot in the current goes as you do: slower against it, and slid back a bit on stopping (Ric, 2026-12-25:
       "also mobs should be pushed back"). core.js `tick` asks before they move (`wading`) and puts it right after (`wash`). */
    const ON_FOOT = [
      "bones",
      "seven",
      "cataphiles",
      "acolytes",
      "hooded",
      "priest",
      "demon",
      "ankou",
      "lady",
      "wax",
      "buried"
    ];
    function wading(state) {
      if (!(left() > 0)) return null;
      const was = new Map();
      for (const k of ON_FOOT)
        for (const m of state[k] || []) if (m.level === 1 && current(1, m.x, m.y)) was.set(m, [m.x, m.y]);
      return was;
    }
    function wash(was, dt, settle) {
      for (const [m, [x, y]] of was) {
        const c = m.level === 1 && current(1, x, y),
          mx = m.x - x,
          my = m.y - y,
          went = Math.hypot(mx, my);
        if (!c || went > 0.5) continue; // put somewhere else, not walked there
        m.stood = went > 1e-5 ? 0 : (m.stood == null ? WATER.feet : m.stood) + dt;
        const back = m.stood
          ? WATER.slide * c.s * Math.max(0, 1 - m.stood / WATER.feet) * dt
          : c.s * Math.max(0, mx * c.x + my * c.y);
        if (!(back > 0)) continue;
        const q = settle(m.x - c.x * back, m.y - c.y * back);
        if (q) [m.x, m.y] = q;
      }
    }
    /* ==== the washerwoman ==== `st.her`, from when somebody first wades in till the water has gone. `ph`: "far" (one hum,
       a long way off), "by" (swimming past somebody and on to the gate), "lurk" (under it, playing: `do` is the trick she
       is at), then the one big scare: "swell" (louder, to `prey`), "hush", "says" (a line at his ear), "drag", and
       "gone". `hum` is how loud she hums, by the ear of whoever it is for (sounds/sound-scene.js). Her dice are `R`. */
    const inWater = p => {
      if (!p || p.out || p.dead || p.gone || p.climb || p.level !== 1) return false;
      const d = metres(p.x, p.y);
      return d >= 0 && d <= WATER.reach * left();
    };
    const byGate = (p, r) => Math.hypot(p.x - PLACES[GATE].x, p.y - PLACES[GATE].y) < r;
    const besides = side => {
      // the floor beside the gate, at the end her face is at on the screen, out from the wall
      const q = PLACES[GATE],
        c = Math.cos(q.a),
        s = Math.sin(q.a),
        u = side * 1.35,
        v = 0.75;
      return w.settle(q.x + c * v + s * u, q.y + s * v - c * u, 0.12) || [q.x + c, q.y + s];
    };
    /* `n` m of a way through the water, down the current (`up` false) or up it, a metre a step: for where she starts, and
       where she pulls somebody. Tries the ways round a dead end; a handful of squares, once or twice a game. */
    function way(x, y, n, up) {
      let best = [];
      const been = new Set(),
        go = (i, j, path) => {
          been.add(i + "," + j);
          if (path.length > best.length) best = path;
          if (best.length >= n) return;
          const d = metres(i, j);
          for (const [a, b] of [
            [1, 0],
            [0, 1],
            [-1, 0],
            [0, -1],
            [1, 1],
            [-1, 1],
            [-1, -1],
            [1, -1]
          ]) {
            const e = metres(i + a, j + b);
            if (e < 0 || (up ? e >= d : e <= d) || been.has(i + a + "," + (j + b))) continue;
            if (a && b && (metres(i + a, j) < 0 || metres(i, j + b) < 0)) continue; // never through a corner
            go(i + a, j + b, [...path, [i + a + 0.5, j + b + 0.5]]);
            if (best.length >= n) return;
          }
        };
      go(Math.floor(x), Math.floor(y), []);
      return best;
    }
    const phase = (H, ph) => {
      H.ph = ph;
      H.t = 0;
    };
    const under = () => {
      const q = PLACES[GATE]; // in front of the gate, where she keeps
      return [q.x + Math.cos(q.a), q.y + Math.sin(q.a)];
    };
    const wait = () => HER.rest[0] + R(HER.rest[1] - HER.rest[0]);
    function herStep(dt) {
      if (!(left() > 0)) {
        if (st.her && st.her.ph !== "gone") leave(st.her);
        return;
      }
      const wet = players.filter(inWater);
      let H = st.her;
      if (!H) {
        if (!wet.length) return;
        const at = way(wet[0].x, wet[0].y, 14, true).pop() || [wet[0].x, wet[0].y];
        H = st.her = {
          ph: "far",
          t: 0,
          x: at[0],
          y: at[1],
          dir: 0,
          up: false, // out of the water, to be seen
          hum: HER.far,
          prey: null,
          told: [], // whose legs she has had hold of
          do: null,
          next: 0,
          tricks: 0,
          peeks: 0,
          start: HER.start[0] + R(HER.start[1] - HER.start[0]),
          line: Math.floor(R(HER.says.length)),
          path: null
        };
      }
      H.t += dt;
      const M = st.m[GATE],
        still = running(GEN) && running(PUMP); // she plays once the gate can be worked, not while you go and look
      if (H.ph === "far") {
        // one hum, and then nothing till she goes by
        H.hum = H.t < 7 ? HER.far : 0;
        const p = wet.find(q => !q.fix && q.speed > 0.05 && metres(q.x, q.y) <= HER.seen && metres(q.x, q.y) > 5);
        if (still && p) {
          const at = way(p.x, p.y, HER.behind, false).pop();
          if (at) {
            Object.assign(H, { x: at[0], y: at[1], prey: p.id, side: R() < 0.5 ? 1 : -1, hum: HER.by });
            const c = current(1, H.x, H.y);
            H.dir = c ? Math.atan2(c.y, c.x) : 0;
            phase(H, "by");
            events.push({ type: "herby", who: p.id, level: 1, x: H.x, y: H.y });
          }
        } else if (still && at(GATE).length) lurk(H); // nobody waded: they were at it already
        return;
      }
      if (H.ph === "by") {
        const c = current(1, H.x, H.y);
        if (!c || c.d < 2 || H.t > 14) return lurk(H);
        // up the current, turning no faster than a body does, and round whoever is in her way
        let vx = c.x,
          vy = c.y;
        for (const q of wet) {
          const dx = H.x - q.x,
            dy = H.y - q.y,
            d = Math.hypot(dx, dy);
          if (d > 2.6 || dx * c.x + dy * c.y > 0.6) continue;
          const side = -dx * c.y + dy * c.x,
            s = Math.abs(side) > 0.08 ? Math.sign(side) : H.side;
          if (Math.abs(side) < HER.beside) {
            vx -= c.y * s * 0.9;
            vy += c.x * s * 0.9;
          }
        }
        H.dir += wrap(Math.atan2(vy, vx) - H.dir) * (1 - Math.exp(-dt * 5));
        const q = w.settle(H.x + Math.cos(H.dir) * HER.swim * dt, H.y + Math.sin(H.dir) * HER.swim * dt, 0.16);
        if (q) [H.x, H.y] = q;
        if (Math.floor(H.t / 0.4) !== Math.floor((H.t - dt) / 0.4)) w.ring(H.x, H.y);
        return;
      }
      if (H.ph === "lurk") {
        tease(H, M, dt, wet);
        const g = M ? M.gate : 0;
        if ((g >= H.start || running(GATE)) && !H.do) {
          const them = wet.filter(p => able(p) && byGate(p, HER.reach) && !(p.cross > w.now()));
          if (them.length) {
            const p = them[Math.floor(R(them.length))];
            H.prey = p.id;
            phase(H, "swell");
          }
        }
        return;
      }
      if (H.ph === "gone") return;
      const p = players.find(q => q && q.id === H.prey);
      if (!p || (H.ph !== "drag" && !inWater(p))) {
        // he got out of the water, or died, or left: she looks for somebody else
        if (H.ph === "drag") return leave(H);
        H.prey = null;
        H.hum = HER.by;
        return phase(H, "lurk");
      }
      if (H.ph !== "drag") {
        H.x = p.x;
        H.y = p.y;
      }
      if (H.ph === "swell") {
        H.hum = HER.by + (HER.loud - HER.by) * clamp(H.t / HER.swell);
        if (H.t < HER.swell) return;
        H.hum = 0;
        phase(H, "hush");
      } else if (H.ph === "hush") {
        if (H.t < HER.hush) return;
        phase(H, "says");
        events.push({ type: "hersays", who: p.id, n: H.line + 1, level: 1, x: p.x, y: p.y });
      } else if (H.ph === "says") {
        if (H.t < HER.says[H.line]) return;
        off(p);
        const path = way(p.x, p.y, HER.drag, false);
        H.path = path;
        p.held = { by: "her", struggle: 0 };
        p.vx = p.vy = p.speed = 0;
        w.dark(p); // his light is out, to be put on again
        H.hum = 0; // the others hear it stop; his own is in the black
        phase(H, "drag");
        events.push({ type: "hertakes", who: p.id, level: 1, x: p.x, y: p.y, black: HER.black });
      } else if (H.ph === "drag") {
        if (!p.held || p.held.by !== "her") return leave(H);
        let go = H.t <= HER.black ? HER.pull * dt : 0;
        while (go > 0 && H.path.length) {
          const [x, y] = H.path[0],
            d = Math.hypot(x - p.x, y - p.y);
          if (d < 0.15) {
            H.path.shift();
            continue;
          }
          const s = Math.min(go, d),
            q = w.settle(p.x + ((x - p.x) / d) * s, p.y + ((y - p.y) / d) * s);
          H.dir = Math.atan2(y - p.y, x - p.x);
          if (!q) {
            H.path.shift();
            continue;
          }
          [p.x, p.y] = q;
          go -= s;
        }
        H.x = p.x + Math.cos(H.dir) * 0.55;
        H.y = p.y + Math.sin(H.dir) * 0.55;
        if (H.t >= HER.black && H.t - dt < HER.black) w.face(p);
        if (H.t >= HER.black + HER.face) leave(H);
      }
    }
    // done with him, and with everybody: she is not met again
    function leave(H) {
      const p = players.find(q => q && q.id === H.prey);
      if (p && p.held && p.held.by === "her") {
        p.held = null;
        events.push({ type: "herlets", who: p.id, level: 1, x: p.x, y: p.y });
      }
      Object.assign(H, { prey: null, hum: 0, up: false, do: null, path: null });
      phase(H, "gone");
    }
    function lurk(H) {
      const [x, y] = under();
      Object.assign(H, { x, y, hum: HER.by, prey: null, next: 6 + R(6) });
      phase(H, "lurk");
    }
    /* What she does for fun, one thing at a time. At the gate: a loose pipe pulled under and up on the other side, a hand
       that turns a pipe you have set and not tightened, her face at one edge, once and sometimes twice. In the water: a
       hand on a leg. */
    function tease(H, M, dt, wet) {
      const all = at(GATE);
      // walking up to it, once each and `tugs` in a game
      if (H.told.length < HER.tugs && !H.do && H.t > 4)
        for (const p of wet) {
          const d = metres(p.x, p.y);
          if (p.fix || p.speed < 0.05 || d < 4 || d > 12 || H.told.includes(p.id)) continue;
          H.told.push(p.id);
          H.do = { k: "tug", t: 0, who: p.id };
          Object.assign(H, { x: p.x, y: p.y });
          events.push({ type: "hertugs", who: p.id, level: 1, x: p.x, y: p.y });
          break;
        }
      const o = H.do;
      if (o) {
        o.t += dt;
        if (o.k === "tug") {
          const p = players.find(q => q && q.id === o.who),
            c = p && inWater(p) && current(1, p.x, p.y);
          if (c && !p.fix) {
            const v = (HER.tug / 0.35) * dt,
              q = w.settle(p.x - c.x * v, p.y - c.y * v);
            if (q) [p.x, p.y] = q;
          }
          if (o.t > 0.35) H.do = null;
        } else if (o.k === "turn") {
          const q = M && M.at[o.at];
          if (!o.did && o.t > HER.turn) {
            o.did = true;
            if (q && q.tight < 1 && !q.spin && !all.some(p => p.fix.on === o.at)) {
              q.rot = (q.rot + 1) % 4;
              q.tight = q.rattle = 0;
              q.spin = 1;
              snd(GATE, "turn");
            }
          }
          if (o.t > HER.hand) H.do = null;
        } else if (o.k === "peek") {
          // shy: a hand near her and she is gone, and she never comes all the way
          const x = o.side < 0 ? 0 : 320;
          if (o.t > 0.4 && o.t < HER.peek - 0.35 && all.some(p => Math.abs(p.fix.x - x) < HER.shy))
            o.t = HER.peek - 0.35;
          H.up = o.t > 0.2 && o.t < HER.peek - 0.2;
          if (o.t > HER.peek) {
            H.do = null;
            H.up = false;
          }
        } else if (o.t > HER.sunk) H.do = null;
        if (!H.do) {
          H.next = wait();
          [H.x, H.y] = under();
        }
        return;
      }
      if (!all.length || !M || running(GATE)) return;
      H.next -= dt;
      const g = M.gate / H.start;
      // the face before she picks anybody, whatever else there was time for
      if (H.next > 0 && !(H.peeks === 0 && g > 0.3)) return;
      const loose = M.lost.filter(l => !l.sunk && !l.vy && l.x > 20 && l.x < 300),
        set = M.at
          .map((q, k) => k)
          .filter(k => M.at[k] && M.at[k].tight < 1 && !M.at[k].spin && !all.some(p => p.fix.on === k));
      const can = [];
      if (H.peeks < 1 || (H.peeks < 2 && H.tricks > 2)) can.push("peek");
      if (loose.length && M.level > 0.4 && H.last !== "sink") can.push("sink");
      if (set.length && H.last !== "turn") can.push("turn");
      const k = H.peeks === 0 && (g > 0.3 || H.tricks > 1) ? "peek" : pick(can.length ? can : ["none"]);
      if (k === "none") {
        H.next = 4;
        return;
      }
      H.last = k;
      H.tricks++;
      if (k === "sink") {
        const l = pick(loose);
        l.sunk = HER.sunk;
        l.over = 0;
        H.do = { k, t: 0 };
        snd(GATE, "sink");
      } else if (k === "turn") {
        H.do = { k, t: 0, at: pick(set), did: false };
      } else {
        // the side nobody's hand is at, if there is one
        const sides = [-1, 1].filter(s => !all.some(p => Math.abs(p.fix.x - (s < 0 ? 0 : 320)) < HER.shy)),
          side = pick(sides.length ? sides : [-1, 1]);
        H.peeks++;
        H.do = { k, t: 0, side, y: 84 + R(26) };
        const q = PLACES[GATE],
          a = besides(side);
        Object.assign(H, { x: a[0], y: a[1], dir: q.a + (side * Math.PI) / 2 });
      }
    }
    /* The lamps on the machines, red until what they stand for runs and green after: the pump's own, and on the floodgate
       one for the power and one for the pump, so both green is when it can be worked (Ric, 2026-12-25). Asked by the
       drawing alone: nothing in the rules sees by them. `u` along the machine, `v` out from its wall. */
    const LAMPS = [
      { m: PUMP, of: PUMP, u: 0.7, v: 0.12 },
      { m: GATE, of: GEN, u: -0.28, v: 0.1 },
      { m: GATE, of: PUMP, u: -0.78, v: 0.1 }
    ];
    const lamps = level =>
      live()
        ? LAMPS.filter(o => PLACES[o.m].level === level).map(o => {
            const q = PLACES[o.m],
              c = Math.cos(q.a),
              s = Math.sin(q.a);
            return { x: q.x + c * o.v - s * o.u, y: q.y + s * o.v + c * o.u, a: q.a, on: running(o.of) };
          })
        : [];
    /* A machine is a thing you walk round: anybody on its ground is put back out in front of it, or at its end. */
    function round(p) {
      if (!live()) return;
      for (const q of PLACES) {
        if (q.level !== p.level || Math.abs(p.x - q.x) > 2 || Math.abs(p.y - q.y) > 2) continue;
        const c = Math.cos(q.a),
          s = Math.sin(q.a),
          x = p.x - q.x,
          y = p.y - q.y,
          out = x * c + y * s,
          along = y * c - x * s,
          D = q.d + 0.16,
          W = q.w / 2 + 0.16;
        if (out >= D || out < -0.3 || Math.abs(along) >= W) continue;
        const e = W - Math.abs(along),
          to = D - out;
        if (to <= e) {
          p.x += c * to;
          p.y += s * to;
        } else {
          const k = along < 0 ? -e : e;
          p.x += -s * k;
          p.y += c * k;
        }
      }
    }

    function tick(dt) {
      if (!live()) return;
      for (const p of players) {
        if (!p || !p.fix) continue;
        const q = PLACES[p.fix.m];
        if (!able(p) || p.level !== q.level || Math.hypot(p.x - q.x, p.y - q.y) > STEP + 1.2) off(p);
      }
      for (const m of [GEN, PUMP, GATE]) if (st.m[m] && dt > 0) STEPS[m](st.m[m], dt);
      if (dt > 0) herStep(dt);
    }

    return {
      ID,
      PLACES,
      PAPERS,
      GEO: { G, P, F },
      WATER,
      HER,
      get state() {
        return st;
      },
      live,
      over,
      running,
      ready,
      spots,
      use,
      off,
      hand,
      at,
      here,
      tick,
      flooded,
      current,
      against,
      drift,
      wading,
      wash,
      lamps,
      way,
      round,
      left,
      follow: any => (st.m[GATE] ? follow(st.m[GATE].at, any) : null),
      // the floors under the water: nobody climbs down to them on this prize
      shut: level => live() && level >= 2,
      stand: m => {
        const q = PLACES[m];
        return [q.x + Math.cos(q.a) * (q.d + STAND), q.y + Math.sin(q.a) * (q.d + STAND)];
      },
      save: () => st,
      load(s) {
        st = Object.assign(blank(), s || {});
      }
    };
  }
  return {
    create,
    ID,
    PLACES,
    PAPERS,
    FLOOD,
    GEO: { G, P, F },
    WATER,
    HER,
    follow,
    mid,
    opens,
    stopY,
    grabAt
  };
});
