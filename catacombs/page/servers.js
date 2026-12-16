/* Catacombs, the page: Playing together (multi.js): the connection, a host leaving, what you wear and your name, and the
   lobby on scraps (the server list, the page about you, the prize a server chases).
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
if (!view) throw new Error("Catacombs needs WebGL"); // world.js found none and stopped the page
/* ---- playing together (multi.js): a server is this page, KONDRITE's way. Without KONDRITE's connection code, or a
   browser that can make one, the button is never shown and the game is as it was. ---- */
/* The host went (2026-12-11, Ric: "It's suppose to offer for someone else to host the game"): everybody's world stops where
   it was and this scrap asks who will host it. The first to choose Host it hosts his copy; everybody else is taken back
   into it as the player they were. Nobody within the half minute, and the server is over. */
let hoClock = 0;
function handover(info) {
  const el = $("handover");
  clearInterval(hoClock);
  hoClock = 0;
  if (!info) {
    el.hidden = true;
    $("hogo").removeAttribute("aria-busy");
    return;
  }
  $("hosay").textContent = `“${info.title}” has stopped where it was. Somebody has to host it, or it ends.`;
  const tick = () => {
    const s = Math.max(0, Math.ceil((info.until - Date.now()) / 1000));
    $("hoclock").textContent = `It ends in ${s} s.`;
  };
  tick();
  hoClock = setInterval(tick, 250);
  el.hidden = false;
  for (const k of el.querySelectorAll(".scrap")) Scr.lay(k);
  $("hogo").focus({ preventScroll: true });
}
$("hogo").onclick = () => {
  if (!net || net.role !== "orphan" || $("hogo").getAttribute("aria-busy")) return;
  $("hogo").setAttribute("aria-busy", "true");
  clearInterval(hoClock);
  hoClock = 0;
  $("hoclock").textContent = "Taking it over…";
  net.takeOver().then(ok => {
    $("hogo").removeAttribute("aria-busy");
    if (ok) say("You're the host now. Everybody else is coming back in.", 5);
    else if (net.role === "orphan") $("hoclock").textContent = "Somebody else is taking it over. Hold on…";
  });
};
$("hoout").onclick = () => {
  if (net && net.role === "orphan") net.leave();
};
net = self.CatacombsMulti.page
  ? self.CatacombsMulti.page({
      world: () => world,
      DO,
      changed: () => paintMulti(),
      drawn: () => drawnAt,
      voice: (from, d) => {
        if (voice) voice.message(from, d);
      }, // the voice links' setting-up (sounds/voice.js)
      /* a second world, never drawn or sent, that a guest plays its own movement on ahead of the host (multi.js `predict`) */
      shadow: () => {
        const w = Catacombs.create(M, { above: true, game: 0, levels: world.levels });
        w.scale = M.scale;
        return w;
      }, // the same ground as the real world, so nothing is dug twice
      /* A background tab: the server's steps go on (a guest's too, or it would fall behind), with nobody's hands on the
         keys, and only what happened to you is kept for when you look again. */
      pump: dt => {
        advance(dt, { mx: 0, my: 0, look: null, busy: false });
        const me = world.me.id,
          keep = world.events.filter(e => e.who === me && e.type !== "step" && e.type !== "sound");
        world.events.length = 0;
        world.events.push(...keep);
      },
      joined: () => {
        act("dress", [looks()]);
        act("rename", [you]);
        trying = false;
        if (state === "multi") {
          setGo("In ✓", true);
          note(
            `In “${joining ? joining.title : "their server"}” as ${you || "Nobody"}. Lighting your torch…`,
            [],
            true
          );
        }
        paintMulti();
        if (state === "multi") cut(() => prizeMenu());
      },
      rooms: r => {
        rooms = r;
        if (state === "multi" && mview === "list") paintList();
        if (state === "title") paintNow();
      }, // the list, or null when it can't be reached
      say: (t, bad) => {
        if (!$("mform").hidden) note(t, [], !bad);
        else {
          listNote = t;
          paintList();
        }
      },
      /* The host went (multi.js `orphan`): the world stops, and a scrap asks whether you will host it. `info` is null once
         it is over either way: somebody (perhaps you) hosts it, or nobody did in time (then `left` follows). */
      orphan: info => handover(info),
      /* Out of somebody's server, by choice or not: back to a world of your own, at the list, saying why. */
      left: (why, code) => {
        if (ending || screens.showing === "award") return; // out with the crown: the award stays up, and its last page takes you to the title (`endGame`)
        const f = Catacombs.create(M, { above: true, game: Math.floor(Math.random() * 1e9) });
        world.load(f.save());
        world.me = world.players[0];
        papers.open(null);
        $("over").classList.remove("on");
        $("end").hidden = true;
        if (state !== "multi") {
          go("multi");
          code = "out";
        }
        mleft(why, code);
      }
    })
  : null;
/* What you wear in a server: chosen here before going in, kept in this browser, and put on (the `dress` action) the moment
   you are in one, so everybody sees it. Alone, he wears what he always did. */
/* The King's Crown, worn (Ric, 2026-12-10). Sent with your colours as their fourth number (core.js `dress`), so
   everybody sees it: 1 still, 2 shimmering. **Only an account's crown is worn** (Ric, 2026-12-11: "Yes only an
   account"; account.js `crown`): signed in with a crown kept on the account, in every game on any device; signed out,
   or without one, none. This browser still keeps `catacombs:crown` from the award, but only for the shimmer (2: seen
   earned without dying), which a claim does not record. */
const keptCrown = () => {
  try {
    const v = +localStorage.getItem("catacombs:crown");
    return v === 1 || v === 2 ? v : 0;
  } catch (e) {
    return 0;
  }
};
/* and only the reward you choose to wear (Ric, 2026-12-11: "option to add it. To put the kings crown on", and "It should
   say any reward not just crown"): the Reward row on the page about you, kept as `catacombs:reward` (a prize, or
   "none") and on the account with your other settings. Not chosen yet, the first one you have is worn. */
const REWARDS = [["crown", "The King's Crown"]];
const owns = id => {
  const A = self.CatacombsAccount;
  return !!(A && A.signedIn && (A.kept || []).includes(id));
};
const wearing = () => {
  let v = null;
  try {
    v = localStorage.getItem("catacombs:reward");
  } catch (e) {}
  if (v === "none") return "none";
  if (v && owns(v)) return v;
  const r = REWARDS.find(([id]) => owns(id));
  return r ? r[0] : "none";
};
const wornCrown = () => (wearing() === "crown" ? Math.max(1, keptCrown()) : 0);
addEventListener("catacombs:prizes", () => {
  if (net && net.role) act("dress", [looks()]);
  if (typeof paintDress === "function") paintDress();
});
const looks = () => (wornCrown() ? [...dress, wornCrown()] : dress);
let dress = [0, 0, 0];
try {
  const d = JSON.parse(localStorage.getItem("catacombs:dress"));
  if (Array.isArray(d) && d.length === 3 && d.every(n => Number.isInteger(n) && n >= 0 && n < world.RULES.looks))
    dress = d;
} catch (e) {}
/* The name you go by in a server, kept in this browser beside what you wear (Ric, 2026-12-02). */
let you = "";
try {
  you = (localStorage.getItem("catacombs:name") || "").slice(0, 12);
} catch (e) {}
/* ---- the way into a server, on scraps (Ric, 2026-12-10: "Impliment this stuff as the main stuff"; the mockup is
   docs/mockups/catacombs/servers-scraps.html, change it first). Two pages: the list of servers, and the page about you.
   Picking a server, Make a server or "go down with anyone" turns to the page about you; "← Servers" (or Esc) turns
   back. Your name and look are kept in this browser. A server is made after a prize (the host's choice, shown in
   everybody's list), and everybody in it goes after that prize. ---- */
const Scr = self.CatacombsScraps || {
  lay() {},
  drop() {},
  shadows() {},
  stroke: () => "",
  tally: () => "",
  ring: () => "",
  oval: () => ""
}; // without it (the page tests), plain words
let mview = "list"; // list · join (a server picked) · new (making one) · in (in your own server or somebody else's)
let rooms = [],
  picked = null,
  chase = "crown",
  query = "",
  showFull = false,
  listNote = "",
  trying = false,
  shownAt = 0,
  wanted = null,
  mlook = -Math.PI / 2,
  manPaint = null;
const made = new Map(),
  MANY = 8,
  MAXP = 5;
const PRIZE = () =>
  (world.crown && world.crown.PRIZES) ||
  (self.CatacombsCrown && self.CatacombsCrown.PRIZES) || [
    { id: "crown", name: "The King's Crown", level: "Medium", built: true }
  ];
const prizeOf = id => PRIZE().find(z => z.id === id) || null;
const shortOf = z => (z ? "the " + z.name.split(" ").pop() : ""); // "The King's Crown" → "the Crown"
const full = s => s.players >= (s.max || MAXP);
/* finished: the crown was lifted, and nobody can join (Ric, 2026-12-10; servers-scraps.html). Shown like a full one, struck. */
const noRoom = s => full(s) || !!s.done,
  says = s => (s.done ? "finished" : full(s) ? "full" : s.players + " of " + (s.max || MAXP));
const hash = t => {
  let h = 2166136261;
  for (const c of String(t)) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return h >>> 0;
};
/* most people first (you came to play with somebody), locked ones after, full ones last */
const order = (x, y) =>
  noRoom(x) - noRoom(y) ||
  !!x.locked - !!y.locked ||
  y.players - x.players ||
  String(x.title).localeCompare(String(y.title));
/* go down with anyone: into the busiest open server without a password */
const anyone = () => (rooms || []).filter(s => !noRoom(s) && !s.locked).sort(order)[0];
function scrapFor(s, i) {
  const k = [s.title, s.host, s.players, s.max, s.locked, s.prize, s.done].join("|"),
    had = made.get(s.id);
  if (had && had._k === k) {
    had._s = s;
    return had;
  }
  const h = hash(s.id),
    f = noRoom(s),
    z = prizeOf(s.prize),
    b = document.createElement("button"),
    many = (rooms || []).length > MANY;
  b.className = `scrap srv${f ? " full" : ""}${s.done ? " done" : ""}`;
  b.style.cssText = `--r:${((h % 36) / 10 - 1.8).toFixed(1)}deg`;
  b.setAttribute(
    "aria-label",
    `${s.title || "A server"}, ${s.host || "somebody"}'s${z ? ", after " + z.name : ""}, ${s.done ? "already finished, the crown was lifted" : says(s)}${s.locked ? ", locked" : ""}`
  );
  b.innerHTML = `<span class="p"><span class="n ${["ha", "hb", "hc"][h % 3]}"></span><span class="tl">${z ? `<span class="pz">${shortOf(z)}</span>` : ""}${s.locked ? '<span class="lk">locked</span>' : ""}${Scr.tally(s.players, 7 + (h % 97))}<span class="cnt">${says(s)}</span></span><span class="by"><span></span><span class="of"> · ${says(s)}</span></span>${f ? `<svg class="x" viewBox="0 0 300 16" preserveAspectRatio="none" style="color:#2b2724">${Scr.stroke(0, 11, 300, 5, 99 + (h % 50), 2)}</svg>` : ""}</span>`;
  b.querySelector(".n").textContent = s.title || "A server";
  b.querySelector(".by span").textContent = (s.host || "Somebody") + "'s";
  if (f) b.setAttribute("aria-disabled", "true");
  else b.onclick = () => pickServer(b._s);
  b.classList.add("drop");
  b.style.setProperty("--i", Math.min(i, 10) + 1);
  b._k = k;
  b._s = s;
  b._paper = {
    seed: 40 + (h % 997),
    torn: many ? (i % 3 ? "r" : "rb") : ["tb", "trb", "lbr", "tl", "rb", "t"][h % 6],
    margin: h % 5 < 2
  }; // in a long list one ragged side, so rows don't bristle
  made.set(s.id, b);
  return b;
}
function sayScrap(text, seed, onclick) {
  // a scrap that says something rather than being a server
  const b = document.createElement(onclick ? "button" : "div");
  b.className = "scrap say";
  b.style.cssText = `--r:${((seed % 5) - 2) * 0.6}deg`;
  b.innerHTML = '<span class="p"><span class="lbl"></span></span>';
  b.querySelector(".lbl").textContent = text;
  if (onclick) b.onclick = onclick;
  b._paper = { seed, torn: "tb" };
  return b;
}
let listEls = [];
function paintList() {
  const L = $("servers"),
    all = rooms || [],
    many = all.length > MANY,
    q = query.trim().toLowerCase();
  $("mtools").hidden = !many;
  L.classList.toggle("many", many);
  const shown = all
    .filter(
      s =>
        !q ||
        [s.title, s.host, (prizeOf(s.prize) || {}).name].some(t =>
          String(t || "")
            .toLowerCase()
            .includes(q)
        )
    )
    .sort(order);
  const open = shown.filter(s => !noRoom(s)),
    fulls = shown.filter(noRoom),
    fold = fulls.length > 2 && !showFull;
  const kids = [];
  if (listNote) kids.push(sayScrap(listNote, 3));
  kids.push(...open.map(scrapFor));
  if (fold)
    kids.push(
      sayScrap(`+ ${fulls.length} ${fulls.some(x => x.done) ? "full or finished" : "full"}`, 90 + fulls.length, () => {
        showFull = true;
        paintList();
        const b = made.get(fulls[0].id);
        if (b) b.focus();
      })
    );
  else kids.push(...fulls.map((s, i) => scrapFor(s, open.length + i)));
  if (all.length && !shown.length) kids.push(sayScrap(`Nobody called “${query.trim()}”.`, 8));
  const room = all.filter(s => !noRoom(s)).length;
  $("mstatus").innerHTML = !rooms
    ? "Can't reach the list just now.<small>It keeps trying every few seconds.</small>"
    : !all.length
      ? "Nobody's down there yet."
      : `${all.length} server${all.length > 1 ? "s" : ""}<small>${room ? `${room} with room` : "none with room"}</small>`;
  const had = document.activeElement;
  L.replaceChildren(...kids);
  for (const k of kids) Scr.lay(k);
  if (had && kids.includes(had) && document.activeElement !== had) had.focus({ preventScroll: true }); // the list keeps itself up to date: never under your finger
  listEls = kids.filter(k => k.tagName === "BUTTON");
  for (const k of kids) if (k._s) k.setAttribute("aria-pressed", picked && picked.id === k._s.id ? "true" : "false");
  $("manyone").hidden = !anyone();
  fitList();
}
/* the list takes what is left of the window under it, leaving room for back */
function fitList() {
  const L = $("servers");
  if (!L.classList.contains("many") || innerWidth <= 820) return;
  L.style.setProperty("--fit", Math.max(220, innerHeight - L.getBoundingClientRect().top - 100) + "px");
}
/* What the title says of who is down there, from the same list */
function paintNow() {
  const t = $("tnow");
  if (!rooms) return void (t.textContent = "");
  const n = rooms.reduce((a, s) => a + s.players, 0);
  t.innerHTML = !rooms.length
    ? "Nobody's down there yet. You could be first."
    : `<b>${n} ${n === 1 ? "person" : "people"}</b> down there now, in ${rooms.length} server${rooms.length > 1 ? "s" : ""}`;
}
function showPage(which) {
  const you = which === "you",
    acct = which === "acct";
  shownAt = performance.now();
  $("mlist").hidden = you || acct;
  $("mform").hidden = !you;
  $("macct").hidden = !acct;
  Scr.drop($(acct ? "macct" : you ? "mform" : "mlist"));
  $("multi").scrollTop = 0;
  if (!you && !acct) fitList();
}
/* the page about you, for a server picked (s) or for making one (null) */
function pickServer(s) {
  if (net.role) return;
  const was = picked;
  mview = s ? "join" : "new";
  picked = s;
  trying = false;
  const z = s && prizeOf(s.prize),
    with_ = s && s.players > 1 ? ` and ${s.players - 1} other${s.players > 2 ? "s" : ""}` : "";
  $("mtitle").textContent = s ? "Before you go down" : "Make a server";
  $("msub").textContent = s
    ? `With ${s.host || "somebody"}${with_}${z ? `, after ${z.name}` : ""}.`
    : `Up to ${MAXP - 1} can come down with you, after what you choose.`;
  $("mwhere").textContent = s ? `Into “${s.title}”` : "A server of your own";
  if (!s) {
    chase = "crown";
    paintChase();
  }
  $("mserver").hidden = !!s;
  $("mpwl").hidden = !s || !s.locked;
  $("malso").hidden = true;
  $("mgo").hidden = false;
  $("mtolist").querySelector(".lbl").textContent = "← Servers";
  if (!s || !was || was.id !== s.id) $("mjpass").value = "";
  note("");
  setGo(s ? "Go down →" : "Open it →", false);
  $("myou").value = you;
  paintDress();
  paintList();
  showPage("you");
  /* the cursor goes where the next thing to do is; on a phone, don't open the keyboard over the page unasked */
  wanted = (!s || s.locked) && touch ? $("mgo") : !s ? $("mname") : s.locked ? $("mjpass") : $("mgo");
  wanted.focus({ preventScroll: true });
}
function toList() {
  const was = picked;
  mview = "list";
  picked = null;
  listNote = "";
  showPage("list");
  net.look(true);
  paintList();
  ((was && made.get(was.id)) || listEls[0] || $("mmake")).focus({ preventScroll: true });
}
function setGo(text, wait) {
  const g = $("mgo");
  g.querySelector(".lbl").textContent = text;
  g.setAttribute("aria-busy", wait ? "true" : "false");
}
function note(msg, acts = [], ok = false) {
  const n = $("mnote");
  n.classList.toggle("ok", ok);
  n.textContent = "";
  if (!msg) return;
  const m = document.createElement("div");
  m.textContent = msg;
  n.append(m);
  for (const [t, f] of acts) {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "act";
    b.textContent = t;
    b.onclick = f;
    n.append(b);
  }
}
const otherServer = () => {
  const s = anyone();
  if (s) pickServer(s);
  else pickServer(null);
};
/* Go down: open the server, join the one picked, or, already in one, go in */
function mgo() {
  if (trying || $("mgo").getAttribute("aria-busy") === "true") return;
  if (net.role) return goIn();
  if (mview === "new") {
    trying = true;
    setGo("Opening…", true);
    note("");
    act("dress", [looks()]);
    act("rename", [you]);
    net.look(false);
    net
      .create($("mname").value, $("mpass").value, chase)
      .then(() => {
        trying = false;
        $("mpass").value = "";
        if (net.role !== "host") {
          setGo("Open it →", false);
          return;
        }
        const c = world.crown;
        if (c && c.on(world.me) !== chase) act("prize", [chase, "lead"]); // the server's prize is the one its host leads
        mview = "in";
        paintMulti();
        $("mgo").focus({ preventScroll: true });
      })
      .catch(e => {
        trying = false;
        setGo("Open it →", false);
        note((e && e.message) || "The server didn't open. Try again.");
      });
    return;
  }
  const s = picked;
  if (!s) return toList();
  if (s.locked && !$("mjpass").value) {
    note("This one needs their password.");
    $("mjpass").focus();
    return;
  }
  trying = true;
  setGo("Joining…", true);
  note("");
  joining = s;
  net.join(s, $("mjpass").value);
}
let joining = null; // the server being gone into, for what to say after
/* In your own server, or somebody else's: the same page, saying so, with the way out */
function paintMulti() {
  if (!net) return;
  const r = net.role,
    n = net.people(),
    joined = r === "guest" && net.G && net.G.pid != null;
  if (r === "host" || joined) {
    mview = "in";
    if ($("mform").hidden) showPage("you");
    const z = prizeOf(r === "host" ? net.prize : serverPrize()),
      others = n - 1;
    $("mtitle").textContent = r === "host" ? "Your server" : "You're in";
    $("mwhere").textContent =
      r === "host" ? `“${net.title}”` : joining ? `Into “${joining.title}”` : "Somebody else's server";
    $("msub").textContent =
      r === "host"
        ? `${z ? `After ${z.name}. ` : ""}${others ? `${others === 1 ? "One other person is" : others + " other people are"} in it.` : "Nobody else has come in yet."}`
        : z
          ? `After ${z.name}.`
          : ""; // only the host keeps a count
    $("mserver").hidden = true;
    $("mpwl").hidden = true;
    $("mgo").hidden = false;
    if (!trying) setGo("Go down →", false);
    $("malso").hidden = false;
    $("mclose").hidden = r !== "host";
    $("mleave").hidden = r !== "guest";
    $("mtolist").querySelector(".lbl").textContent = "← Back";
    if (r === "host" && !$("mnote").textContent)
      note(
        `“${net.title}” is open${n === 1 ? ". Waiting for the others…" : "."} It's in everybody's list while this page is, in a background tab too.`,
        [],
        true
      );
  } else if (mview === "in") {
    mview = "list";
    showPage("list");
    net.look(true);
    paintList();
  }
}
/* the prize this server is after: the one somebody leads in the world (the host, as a rule), else the list's word */
function serverPrize() {
  const c = world.crown;
  if (c) for (const k in c.state.prizes) if (c.state.prizes[k].lead != null) return k;
  return (joining && joining.prize) || (net && net.role === "host" && net.prize) || "crown";
}
/* Out of a server, or a try that didn't get in. A try keeps you on the page about you, saying why, with your name and
   look as they were; somebody who was in comes back to the list, told why. */
function mleft(why, code) {
  const s = joining;
  trying = false;
  joining = null;
  if (code === "out" || state !== "multi" || mview !== "join") {
    mview = "list";
    picked = null;
    listNote = why;
    if (state === "multi") showPage("list");
    net.look(true);
    paintList();
    return;
  }
  setGo("Go down →", false);
  $("mgo").hidden = false;
  if (code === "pass") {
    note(why);
    $("mjpass").select();
    $("mjpass").focus();
    return;
  }
  /* this page's rules are not the server's (multi.js `stale`): only a reload helps, so it is the one way on */
  if (code === "stale") {
    $("mgo").hidden = true;
    note(why, [
      ["Reload the page", () => location.reload()],
      ["← Servers", toList]
    ]);
    return;
  }
  if (code === "full" || code === "done") {
    if (s) made.delete(s.id);
    $("mgo").hidden = true;
    note(why, [
      ["Go down with anyone →", otherServer],
      ["← Other servers", toList]
    ]);
    return;
  }
  note(`${why} Your name and look are kept.`, [["← Servers", toList]]);
  setGo("Try again →", false);
}
/* what the server chases: the prizes that can be played, the one chosen ringed; the rest in one quiet line */
function paintChase() {
  const L = $("mprizes");
  L.textContent = "";
  const built = PRIZE().filter(z => z.built),
    one = built.length === 1;
  /* With one prize to play there is nothing to choose (Ric, 2026-12-10: "make it so when they click the button to choose it
     does nothing since there is only one prize anyways"): it is written down, ringed, and clicking it does nothing. A
     second built prize makes the list a choice again. */
  L.setAttribute("role", one ? "group" : "radiogroup");
  if (one) chase = built[0].id;
  built.forEach((z, i) => {
    const b = document.createElement(one ? "span" : "button");
    if (one) b.className = "only";
    else {
      b.type = "button";
      b.setAttribute("role", "radio");
      b.setAttribute("aria-checked", z.id === chase ? "true" : "false");
    }
    b.innerHTML = `<span class="nm"></span><span class="lv"></span>${z.id === chase ? Scr.oval(70 + i) : ""}`;
    b.querySelector(".nm").textContent = z.name;
    b.querySelector(".lv").textContent = String(z.level || "").toLowerCase();
    if (!one)
      b.onclick = () => {
        chase = z.id;
        paintChase();
        L.querySelector("[aria-checked=true]").focus();
      };
    L.append(b);
  });
  const soon = PRIZE()
    .filter(z => !z.built)
    .map(z => z.name);
  $("msoon").textContent = soon.length ? `Not ready yet: ${soon.join(", ")}.` : "";
}
/* What you wear in a server: chosen here before going in, kept in this browser, and put on (the `dress` action) the moment
   you are in one, so everybody sees it. Alone, he wears what he always did. */
function paintDress() {
  if (!self.CatacombsPerson) return;
  const W = self.CatacombsPerson.DRESS,
    parts = ["shirt", "pack", "head"],
    names = ["Shirt", "Backpack", "Head"];
  document.querySelectorAll("#mdress .sw[data-d]").forEach(sw => {
    const i = +sw.dataset.d,
      f = document.activeElement && sw.contains(document.activeElement);
    sw.textContent = "";
    W[parts[i]].forEach(([name, c], k) => {
      const w = document.createElement("span"),
        b = document.createElement("button");
      b.type = "button";
      b.style.setProperty("--c", `rgb(${c[1].join(",")})`);
      b.setAttribute("aria-label", `${names[i]}: ${name}`);
      b.title = name;
      b.setAttribute("aria-pressed", k === dress[i] ? "true" : "false");
      b.onclick = () => {
        dress[i] = k;
        try {
          localStorage.setItem("catacombs:dress", JSON.stringify(dress));
        } catch (e) {}
        if (net && net.role) act("dress", [looks()]);
        paintDress();
        sw.children[k].firstChild.focus();
      };
      w.append(b);
      if (k === dress[i]) w.insertAdjacentHTML("beforeend", Scr.ring(3 + i * 17 + k));
      sw.append(w);
    });
    if (f) sw.children[dress[i]].firstChild.focus();
    $("mv" + i).textContent = W[parts[i]][dress[i]][0];
  });
  paintReward();
  paintMan();
}
/* The Reward row (Ric, 2026-12-11: "It should say any reward not just crown", then "It should say \"cosmetic items\""): none, or one of the rewards that can be
   worn, each drawn as it sits on him. Only a reward the account has kept can be chosen (`owns`); the rest are there,
   faded, and the row says how to get one. A new prize that can be worn adds its line to `REWARDS` and its drawing. */
function paintReward() {
  const sw = $("mreward");
  if (!sw || !self.CatacombsPerson) return;
  const A = self.CatacombsAccount,
    on = wearing(),
    f = document.activeElement && sw.contains(document.activeElement);
  sw.textContent = "";
  [["none", "none"], ...REWARDS].forEach(([id, name], k) => {
    const w = document.createElement("span"),
      b = document.createElement("button");
    b.type = "button";
    b.title = name;
    b.setAttribute("aria-label", `Cosmetic item: ${name}`);
    b.setAttribute("aria-pressed", id === on ? "true" : "false");
    if (id === "none") b.className = "wnone";
    else {
      b.className = "wreward";
      if (id === "crown") b.append(self.CatacombsPerson.wornCanvas(22, -Math.PI / 2, null));
      if (!owns(id)) {
        b.disabled = true;
        b.setAttribute("aria-label", `Cosmetic item: ${name}, not yours yet`);
      }
    }
    b.onclick = () => {
      try {
        localStorage.setItem("catacombs:reward", id);
      } catch (e) {}
      if (net && net.role) act("dress", [looks()]);
      paintDress();
      sw.children[k].firstChild.focus();
    };
    w.append(b);
    if (id === on) w.insertAdjacentHTML("beforeend", Scr.ring(90 + k));
    sw.append(w);
  });
  if (f) {
    const i = ["none", ...REWARDS.map(r => r[0])].indexOf(on);
    sw.children[Math.max(0, i)].firstChild.focus();
  }
  const any = REWARDS.some(([id]) => owns(id));
  $("mvr").textContent =
    on !== "none"
      ? REWARDS.find(r => r[0] === on)[1]
      : any
        ? "none"
        : A && A.signedIn
          ? "none · win a cosmetic item to wear it"
          : "none · sign in to wear yours";
}
/* He looks where you do (Ric, 2026-12-04: "when your moving your mouse around and selecting things your character turns
   and has a light that is shining behind the ui a bit"): he turns to the light, and his torch throws a faint beam that
   way. Drawn only; the preview stands on its own, whatever the last player was doing. */
function paintMan() {
  if (!self.CatacombsPerson) return;
  manPaint = manPaint || self.CatacombsPerson.Painter();
  const a = mlook;
  const pic = manPaint.person(
    {
      dress: looks(),
      look: a,
      body: a,
      face: a,
      speed: 0,
      vx: 0,
      vy: 0,
      gait: 0,
      steps: 0,
      up: 1,
      hp: 1,
      lit: true,
      hold: "torch"
    },
    world.RULES,
    0,
    1
  );
  const c = $("mman").getContext("2d");
  c.clearRect(0, 0, 30, 30);
  c.drawImage(pic, 13, 13, 30, 30, 0, 0, 30, 30);
}
/* the light: the pointer, the controller's cursor, or whatever was just tabbed to */
let aimF = null;
const aimAt = (x, y) => {
  aimF = [x, y];
};
/* the controller's D-pad: the light goes to what it selected, even when the selection did not move (after the stick's
   cursor, or a page change), so it never stays somewhere nothing is */
function aimFocus() {
  const el = document.activeElement;
  if (!el || (state !== "title" && state !== "multi") || !($("multi").contains(el) || $("title").contains(el))) return;
  const b = el.getBoundingClientRect();
  if (b.width) aimAt(b.left + b.width / 2, b.top + b.height / 2);
}
for (const id of ["multi", "title"])
  $(id).addEventListener("focusin", e => {
    if (e.target.matches(":focus-visible")) {
      const b = e.target.getBoundingClientRect();
      if (b.width) aimAt(b.left + b.width / 2, b.top + b.height / 2);
    }
  });
addEventListener(
  "pointermove",
  () => {
    aimF = null;
  },
  { passive: true }
);
let sgx = -1,
  sgy = -1;
function lightScraps(x, y, root) {
  if (Math.hypot(x - sgx, y - sgy) > 6 || root._shadowed !== true) {
    sgx = x;
    sgy = y;
    root._shadowed = true;
    Scr.shadows(root, x, y);
  } // a shadow moved is a blur drawn again: only once the light has gone somewhere
  if (root !== $("multi")) return;
  const r = $("mman").getBoundingClientRect(),
    seen = !$("mform").hidden && r.width > 0,
    B = root.querySelector(".beam");
  B.classList.toggle("on", seen);
  if (!seen) return;
  const cx = r.left + r.width / 2,
    cy = r.top + r.height / 2,
    a = Math.atan2(y - cy, x - cx);
  B.style.setProperty("--cx", cx + "px");
  B.style.setProperty("--cy", cy + "px");
  B.style.setProperty("--a", ((a * 180) / Math.PI + 90).toFixed(1) + "deg");
  if (Math.abs(Math.atan2(Math.sin(a - mlook), Math.cos(a - mlook))) > 0.03) {
    mlook = a;
    paintMan();
  }
}
const goIn = () =>
  cut(() => {
    net.look(false);
    if (world.me.out) prizeMenu();
    else go("play");
  });
if (!net) {
  $("tmp").hidden = true;
  document.querySelector(".lead").textContent =
    "Going in needs a server, and this browser cannot make or join one. Try it in an up-to-date Chrome, Safari, Firefox or Edge.";
}
if (net) {
  $("tmp").onclick = () => {
    go("multi");
    listNote = "";
    if (net.role || (net.G && net.G.pid != null)) {
      mview = "in";
      showPage("you");
      paintMulti();
      $("mgo").focus({ preventScroll: true });
    } else {
      mview = "list";
      picked = null;
      showPage("list");
      net.look(true);
      paintList();
      ($("servers").querySelector("button") || $("mmake")).focus({ preventScroll: true });
    }
  };
  $("mmake").onclick = () => pickServer(null);
  $("manyone").onclick = otherServer;
  $("mgo").onclick = mgo;
  $("mtolist").onclick = () => {
    if (net.role) {
      net.look(false);
      go("title");
    } else toList();
  };
  $("mback").onclick = () => {
    net.look(false);
    go("title");
  };
  $("mclose").onclick = () => {
    net.close();
    note("");
    mview = "list";
    toList();
  };
  $("mleave").onclick = () => net.leave();
  $("myou").oninput = () => {
    you = $("myou").value.slice(0, 12);
    net.you = you.replace(/[^\p{L}\p{N} '-]/gu, "").trim();
    try {
      localStorage.setItem("catacombs:name", you);
    } catch (e) {}
  };
  net.you = you.replace(/[^\p{L}\p{N} '-]/gu, "").trim();
  for (const id of ["mname", "mpass", "mjpass", "myou"])
    $(id).addEventListener("keydown", e => {
      if (e.key === "Enter") {
        e.preventDefault();
        mgo();
      }
    });
  $("mfind").addEventListener("input", () => {
    query = $("mfind").value;
    paintList();
  });
  $("mfind").addEventListener("keydown", e => {
    if (e.key === "ArrowDown" && listEls[0]) {
      e.preventDefault();
      listEls[0].focus();
    }
    if (e.key === "Enter") {
      const b = listEls.find(x => x._s);
      if (b) {
        e.preventDefault();
        b.click();
      }
    }
  });
  /* the arrow keys walk the list (in two columns, left and right too) */
  $("servers").addEventListener("keydown", e => {
    const i = listEls.indexOf(document.activeElement);
    if (i < 0) return;
    const cols = getComputedStyle($("servers")).gridTemplateColumns.split(" ").length;
    const d = { ArrowDown: cols, ArrowUp: -cols, ArrowRight: 1, ArrowLeft: -1 }[e.key];
    if (!d) return;
    e.preventDefault();
    e.stopPropagation();
    const j = i + d;
    if (j >= 0 && j < listEls.length) listEls[j].focus();
  });
  /* the second click of a double-click (or a quick second tap) lands on the page that just opened: not a choice */
  for (const t of ["mousedown", "click"])
    $("mform").addEventListener(
      t,
      e => {
        if (performance.now() - shownAt < 450) {
          e.stopPropagation();
          e.preventDefault();
          if (wanted) wanted.focus({ preventScroll: true });
        }
      },
      true
    );
  addEventListener("resize", fitList);
}
/* Esc: empties the search first, then leaves a box, then turns back a page */
function multiBack() {
  if (!$("macct").hidden) return $("maback").click();
  const a = document.activeElement;
  if (a === $("mfind") && a.value) {
    a.value = "";
    query = "";
    return paintList();
  }
  if (a && a.matches("#mlist input")) return a.blur();
  if (!$("mform").hidden) return $("mtolist").click();
  $("mback").click();
}
