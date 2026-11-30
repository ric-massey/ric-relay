"use strict";

/* KONDRITE — MUSIC
   ─────────────────────────────────────────────────────────────────────────────
   Music from files dropped into sounds/music/, each named for when it plays.
   `node sounds/scan.mjs` lists them in sounds/sounds.js; sounds/README.md has
   every name. Ric, 2026-11-29: "different music for different situations …
   a fight with a boss … the leviathan … different areas … idle … biomes".

   **Every moment asks for a list of cues, most particular first, and the first
   one that has files plays.** A boss fight asks for `boss`, then `combat`,
   then wherever you are. Out in the Belt on the war front with nothing going
   on, it asks for `belt`, then `front`, then `flying`. So a soundtrack can
   start as one `flying` track and grow a file at a time, and nothing is ever
   silent for want of the particular one — only the front page is, until there
   is a `title`.

     the screens     title (the front page and menus), intro (the card a new
                     survey opens on), station (docked or landed)
     what is going on  boss (a boss fighting you), lair (in a boss's sky with
                     no fight yet), war (inside a battle between
                     the powers),
                     combat (hunted, and what war falls back to), idle (no hands
                     on the controls for 30s and barely moving)
     where you are   leviathan, vault (the two made places), then the biome
                     (see BIOME_CUE), then whose sky — front, frontier,
                     lawless, void, territory — then flying

   Where you are is read twice a second and has to hold for five seconds
   before the music follows it, so flying along a border does not flick
   between two tracks.

   Several files for one cue play one after another in a shuffled order; one
   file loops. One cue is heard at a time and they cross-fade. A cue that is
   faded out is paused rather than thrown away, so leaving a fight picks the
   flying music up where it was rather than starting it over.

   The files are streamed through <audio> elements rather than decoded whole:
   a decoded four-minute track is about 80 MB, which a phone will not give a
   game. They go through the same AudioContext as the sound effects so the
   MUSIC dial works on an iPhone, which ignores an element's own volume — and
   that is also why there is no music opened straight off disk: a file:// page
   cannot route its media through Web Audio.

   One chapter of the game. The chapters share the page's global scope and run
   in the order index.html lists them — see README.md, "Where it lives". */

/* The biomes, by the name a player knows them by rather than the code's key
   (THE WELLS is `maw` in survey-world.js). test/sound-files.js holds this to
   REGIONS, so a new biome cannot arrive without a music name. */
const BIOME_CUE = {
  normal: "ordinary", reach: "reach", belt: "belt", shards: "shards",
  rounds: "rounds", cloud: "cloud", murk: "murk", bones: "boneyard",
  maw: "wells", rime: "rime", warrens: "warrens", lanes: "lanes",
  city: "works", open: "empty"
};
// Whose sky it is: the war front, the frontier, pirate space, the deep void,
// or somebody's settled territory.
const SPACE_CUE = { front: "front", frontier: "frontier", lawless: "lawless",
                    void: "void", territory: "territory" };
const MUSIC_CUES = [
  "title", "intro", "station", "boss", "lair", "war", "combat", "idle",
  "leviathan", "vault",
  "front", "frontier", "lawless", "void", "territory",
  "ordinary", "reach", "belt", "shards", "rounds", "cloud", "murk", "boneyard",
  "wells", "rime", "warrens", "lanes", "works", "empty",
  "flying"
];
const MUSIC_GAIN = 0.3;          // full MUSIC and MASTER dials, against the effects' 0.24
/* **The music changes slowly, unless something jumps you.** Ric, 2026-11-29:
   "the music should slowly change. you should really be able to tell the
   music is changing unless its something like a suprise attack". So a new
   place, docking, going idle, and the way back down from a fight all cross
   over MUSIC_FADE — long enough to hear one piece become another — and only
   an ambush (armed ships coming for you out of calm sky) cuts
   in over MUSIC_SUDDEN. Music starting out of silence takes MUSIC_FIRST. */
const MUSIC_FADE = 9;            // seconds for one cue to give way to another
/* "things should almost always fade in and out for music. unless its like a
   sneak attack" (Ric, later that day). So a boss turning on you and flying into
   a war, which you can see coming, rise over MUSIC_RISE; only the ambush is
   sudden, and only out of calm. And a track fades at its own ends too, so one
   coming round again is not a drop: MUSIC_EDGE, on anything long enough for it
   not to be a pulse. Combat keeps its hard start, which is the ambush. */
const MUSIC_SUDDEN = 1.2;        // an ambush
const MUSIC_RISE = 4;            // a boss fight or a war
const MUSIC_EDGE = 3, MUSIC_EDGE_MIN = 40;
/* **The Deep Void drowns the music.** Ric, the same day: "the deep void is the
   only one that drowns out the music. the deep void should feel like nothing".
   So it comes before the biome, before idle and before a boss's sky, and
   everything sinks into its one very quiet track over MUSIC_VOID. Only the two
   made places and an actual fight are heard over it.

   **Pirate space is a queue**, same message: "your flying around end up in
   pirate space it ques the song". It never interrupts. While you are in it,
   when the song you are on reaches its end (and has had QUEUE_AFTER to be
   heard), the pirate song is next, whatever the biome; it plays through once,
   even if you have left, and the place's own music follows. Still there at the
   end of that, and it is next again. A fight, a station, the void or one of the
   made places drops it. */
const MUSIC_VOID = 20;
const QUEUE_AFTER = 45, QUEUE_END = 6;
const QUEUE_NEVER = new Set(["title", "intro", "station", "void", "leviathan", "vault"]);
const MUSIC_FIRST = 3;           // out of silence
const MUSIC_URGENT = new Set(["boss", "war", "combat"]);
const MUSIC_PAUSED = 0.4;        // how loud it stays under a pause menu
const MUSIC_DUCK = 1.8;          // seconds to dip under a menu and come back
/* **Something else every few minutes.** Ric, same day: "every about 5 ish
   minutes the music should be shifting enough that you dont get bored". A
   place with one track would loop it for as long as you stayed. So after
   DRIFT_MIN to DRIFT_MAX seconds on one file, the music crosses (over
   MUSIC_FADE, like any change) to another file that still fits: the cue's
   own first, then the cues it falls back to, then — for anything that is not
   danger — the calm pool. Danger only ever drifts to other danger, and the
   title neither drifts nor is drifted to: its track is the main screen's and
   nothing else's, and nothing else plays there (Ric, same day: "main screen
   only"). For the same reason `intro` falls back to `flying`, not `title`. */
const DRIFT_MIN = 270, DRIFT_MAX = 360;
const CALM_POOL = ["flying", "idle"];
/* **Fighting music is for real danger, and nothing else.** Ric, 2026-11-29:
   *"it should only play in wars and bosses. or when your getting close to
   death"* — and then, the same day, an armed ship coming for you (below).
   You shooting rock is flying.
   So in Survey it is a boss's sky, a battle between the powers that you are
   inside, a hull at a quarter or less, or an armed ship coming for you (see
   HUNT_HOLD). Outside Survey every mode is a
   match, and the old rule stands there: the second hit inside six seconds,
   held for twelve after the last. */
const FIGHT_HOLD = 12000;
/* **Near death is an alarm, not music.** Ric, the same day: "i think the music
   should continue and it should be an alarm … it should fade out after about 10
   sec". It sounds once when your hull gets down to DANGER_HULL and not again
   until you have mended past DANGER_OVER; mending or dying fades it early. A
   run resumed already hurt does not open on it. The fade is in the file. */
const DANGER_OVER = 0.35;
const DANGER_HULL = 0.25;        // of the most your hull holds; zero is one hit from dead
/* **The boss music is for the fight, not the sky.** Ric, same day: it "was
   playing when there was no danger. so it should play when they start to
   fight you and should stop playing after you kill them flee". A boss marks
   `foughtYouAt` whenever its own fighting code has you as its foe (see
   `lordFoe` in pilots.js; the queen counts once she is hurt or her escorts
   turn), and the music holds for BOSS_HOLD after the last of that. Killed, it
   is gone from traffic; fled, the mark goes stale. Its sky alone is `lair`. */
const BOSS_HOLD = 8;             // seconds of game clock
/* **Being hunted is a fight.** Ric, same day, after pirates jumped him in
   silence: the change "needs to happen before the first bullet". An armed ship
   marks `huntsYouAt` whenever it is coming for you (`chase` in pilots.js: it
   turned hostile and has you, or a decoy of yours, as its target), which is
   from the moment it sees you rather than the moment it fires. The music holds
   for HUNT_HOLD after the last of them stops. This replaces "a pirate taking a
   shot at you is still flying", which was wrong. */
const HUNT_HOLD = 10;            // seconds of game clock
const IDLE_AFTER = 30000;        // no input for this long, and barely moving
const PLACE_HOLD = 5000;         // where you are has to stay put this long
// Screens that are not in a game at all.
const MUSIC_MENU = new Set(["title", "modes", "levels", "arcade", "board"]);
// Screens over a game that change nothing about what you would hear.
const MUSIC_HOLD = new Set(["controls", "thumb"]);

const music = {
  bus: null,                     // GainNode: MASTER × MUSIC
  playing: {},                   // cue → { el, gain, order, at }
  cue: null,                     // the cue being heard
  want: null,                    // the list it was chosen from
  hidden: false,
  place: [], placeNext: "", placeSince: 0, placeAt: 0
};

// The first cue in the list that has files.
function musicTracks(list) {
  const all = (window.KONDRITE_SOUNDS && window.KONDRITE_SOUNDS.music) || {};
  for (const cue of [].concat(list || [])) {
    if (all[cue] && all[cue].length) return { cue, files: all[cue] };
  }
  return null;
}

/* Where you are, as place cues, most particular first. */
function musicPlaceNow() {
  if (!(mode && mode.survey) || typeof surv === "undefined" || !surv || !ships[0]) return [];
  const me = ships[0], out = [];
  const near = (o, r) => o && dist2(me.x, me.y, o.x, o.y) < r * r;
  if (near(surv.leviathan, surv.leviathan && surv.leviathan.len * 0.9)) out.push("leviathan");
  if (near(surv.vault, surv.vault && surv.vault.r * 1.5)) out.push("vault");
  /* The biome before whose sky it is. The biome is what the place is to fly;
     the owner is a lighter thing laid over it, and with the owner first a
     single `territory` track would have played over every biome in settled
     space (the sound brief, sounds/DIRECTION.md, "Routing"). */
  try {
    const reg = regionOf(me.x, me.y);
    const sp = spaceAt(me.x, me.y);
    // The void is over everything; pirate space is queued, not switched to.
    if (sp && sp.kind === "void") out.push(SPACE_CUE.void);
    music.pirateSky = !!(sp && sp.kind === "lawless");
    if (reg && BIOME_CUE[reg.key]) out.push(BIOME_CUE[reg.key]);
    if (sp && SPACE_CUE[sp.kind] && sp.kind !== "void" && sp.kind !== "lawless") {
      out.push(SPACE_CUE[sp.kind]);
    }
  } catch (_) { /* a world still being built has no answer yet */ }
  return out;
}

// The same, but only once it has held still for PLACE_HOLD.
function musicPlace(now) {
  if (now - music.placeAt < 500) return music.place;
  music.placeAt = now;
  const here = musicPlaceNow(), key = here.join(" ");
  if (key === music.place.join(" ")) { music.placeNext = ""; return music.place; }
  if (key !== music.placeNext) { music.placeNext = key; music.placeSince = now; }
  // The first answer of a game is taken at once; there is nothing to flick from.
  if (!music.place.length || now - music.placeSince >= PLACE_HOLD) {
    music.place = here; music.placeNext = "";
  }
  return music.place;
}

/* When a hand was last on the controls: a key, a tap, or a pad button held. */
let musicTouchedAt = 0;
// Inside, or right at the edge of, a battle between the powers that is still going.
function musicInWar() {
  const me = ships[0];
  if (!me || !surv.battles) return false;
  for (const b of surv.battles) {
    if (b.over) continue;
    const reach = (b.r || 0) + SURVEY_SIGHT;
    if (dist2(me.x, me.y, b.x, b.y) < reach * reach) return true;
  }
  return false;
}

function musicHunted() {
  if (!surv.traffic || typeof clock === "undefined") return false;
  for (const t of surv.traffic) {
    if (t.huntsYouAt != null && clock - t.huntsYouAt < HUNT_HOLD) return true;
  }
  return false;
}

function musicBossFight() {
  if (!surv.traffic || typeof clock === "undefined") return false;
  for (const t of surv.traffic) {
    if (t.boss && t.foughtYouAt != null && clock - t.foughtYouAt < BOSS_HOLD) return true;
  }
  return false;
}

let hullAlarm = null;            // { surv, low, over }
function hullAlarmTick() {
  if (!(typeof surv !== "undefined" && surv && mode && mode.survey) || MUSIC_MENU.has(state)) {
    if (hullAlarm) { releaseSfx(0.6); hullAlarm = null; }
    return;
  }
  const me = ships[0];
  const low = musicInDanger();
  if (!hullAlarm || hullAlarm.surv !== surv) { hullAlarm = { surv, low, sounded: low }; return; }
  if (low && !hullAlarm.sounded) { hullAlarm.sounded = true; playSfx("neardeath", 0, true); }
  if (!low && hullAlarm.low) releaseSfx(me && me.alive ? 1.5 : 0.6);
  if (me && me.maxHull > 0 && me.alive && me.hull > me.maxHull * DANGER_OVER) hullAlarm.sounded = false;
  hullAlarm.low = low;
}

function musicInDanger() {
  const me = ships[0];
  return !!(me && me.alive && me.maxHull > 0 && me.hull <= me.maxHull * DANGER_HULL);
}

function musicIdle(now) {
  if (typeof gpadWas !== "undefined" && gpadWas && gpadWas.size) musicTouchedAt = now;
  const me = ships[0];
  if (!me || now - musicTouchedAt < IDLE_AFTER) return false;
  return Math.hypot(me.vx || 0, me.vy || 0) < MAX_SPEED * U * 0.05;
}

/* What ought to be playing, read off where the game is: a list of cues, the
   one wanted most first. */
function musicWanted() {
  if (MUSIC_MENU.has(state)) return ["title"];
  // Settings straight off the front page, before anything has played, is still the front page.
  if (MUSIC_HOLD.has(state)) return music.want || (inMatch() ? null : ["title"]);
  if (state === "died" || state === "over") return null;
  const now = performance.now();
  const place = musicPlace(now);
  const inSurvey = typeof surv !== "undefined" && surv && mode && mode.survey;
  if (state === "lore" && inSurvey && typeof INTRO_CARD !== "undefined" &&
      surv.lore === INTRO_CARD) return ["intro", "flying"];
  if (inSurvey && STATION_SCREENS.has(state)) return ["station", ...place, "flying"];
  if (inSurvey) {
    if (musicBossFight()) return ["boss", "combat", ...place, "flying"];
    if (musicInWar()) return ["war", "combat", ...place, "flying"];
    if (musicHunted()) return ["combat", ...place, "flying"];
    if (place[0] === "void") return [...place, "flying"];
    const lair = surv.inLair ? ["lair"] : [];
    if (musicIdle(now)) return ["idle", ...lair, ...place, "flying"];
    return [...lair, ...place, "flying"];
  }
  if (fightsHeard >= 2 && now - fightHeardAt < FIGHT_HOLD) return ["combat", "flying"];
  return [...place, "flying"];
}

function musicLevel() {
  return soundEnabled ? MUSIC_GAIN * audioVol.master * audioVol.music : 0;
}

function musicBus() {
  if (music.bus || !audioCtx) return music.bus;
  music.bus = audioCtx.createGain();
  music.bus.gain.value = musicLevel();
  // Straight out, not through the effects' compressor, which would pump the
  // music down every time a gun fired.
  music.bus.connect(audioCtx.destination);
  return music.bus;
}

function shuffled(n, avoid) {
  const order = [...Array(n).keys()];
  for (let i = n - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [order[i], order[j]] = [order[j], order[i]];
  }
  // Never the same track twice running across a reshuffle.
  if (n > 1 && order[0] === avoid) [order[0], order[1]] = [order[1], order[0]];
  return order;
}

function musicStart(t) {
  if (!t) return null;
  // Two cues falling back to one file are one player, not two.
  if (music.playing[t.cue]) return music.playing[t.cue];
  const p = { cue: t.cue, files: t.files, order: shuffled(t.files.length, -1), at: 0,
              el: null, gain: audioCtx.createGain(), edge: audioCtx.createGain() };
  p.edge.connect(p.gain);
  p.gain.gain.value = 0;
  p.gain.connect(musicBus());
  musicLoad(p);
  music.playing[t.cue] = p;
  return p;
}

function musicLoad(p) {
  if (p.el) { p.el.pause(); p.el.removeAttribute("src"); p.el.load(); }
  const file = p.files[p.order[p.at]];
  const el = new Audio();
  el.preload = "auto";
  el.loop = p.files.length === 1;
  el.src = "sounds/" + file.split("/").map(encodeURIComponent).join("/");
  el.addEventListener("ended", () => {
    if (p.el !== el) return;
    const last = p.order[p.at];
    p.at++;
    if (p.at >= p.order.length) { p.order = shuffled(p.files.length, last); p.at = 0; }
    musicLoad(p);
    if (music.cue === p.cue) musicPlay(p);
  });
  // A file that will not play is skipped, once round the list, and then given up on.
  el.addEventListener("error", () => {
    if (p.el !== el) return;
    p.failed = (p.failed || 0) + 1;
    if (p.failed >= p.files.length) { p.failedAll = true; return; }
    p.at = (p.at + 1) % p.order.length;
    musicLoad(p);
    if (music.cue === p.cue) musicPlay(p);
  });
  try { audioCtx.createMediaElementSource(el).connect(p.edge); } catch (_) {}
  p.el = el;
}

function musicPlay(p) {
  if (!p.el || music.hidden) return;
  if (p.rewind && p.el.paused) { p.el.currentTime = 0; p.rewind = false; }
  const r = p.el.play();
  // Refused until the page has been touched; the next touch asks again.
  if (r && typeof r.catch === "function") r.catch(() => {});
}

function musicFade(p, to, seconds) {
  const g = p.gain.gain, now = audioCtx.currentTime;
  if (Math.abs((p.target == null ? g.value : p.target) - to) < 1e-4) return;
  p.target = to;
  g.cancelScheduledValues(now);
  g.setValueAtTime(g.value, now);
  g.linearRampToValueAtTime(to, now + seconds);
  clearTimeout(p.stopTimer);
  if (to === 0) p.stopTimer = setTimeout(() => { if (p.target === 0 && p.el) p.el.pause(); },
                                         seconds * 1000 + 100);
}

// The fade a track has at its own start and end.
function musicEdge(p) {
  const el = p.el;
  if (!el || el.paused) return;
  let k = 1;
  if (el.duration >= MUSIC_EDGE_MIN) {
    const start = p.cue.startsWith("combat|") ? 1 : el.currentTime / MUSIC_EDGE;
    k = Math.max(0, Math.min(1, start, (el.duration - el.currentTime) / MUSIC_EDGE));
  }
  p.edge.gain.setTargetAtTime(k, audioCtx.currentTime, 0.05);
}

/* Once a frame, from the loop. Cheap: it only touches the audio graph when
   the answer changes. */
/* ── a page turning clicks ────────────────────────────────────────────────
   Ric, 2026-11-29: "the inventry clicks dont have a sound like the settings
   and menu do". A tap clicks from pointer.js, but the Survey pages are as
   often turned by keys — I, M, L, a tab key, Escape — and each of those has
   its own handler. So rather than one call in every handler, a change of
   screen with no click just before it clicks here. Only between pages and
   flight: a death, a round ending or a card the game puts up is not a press. */
const PAGE_NOT_PRESSED = new Set(["died", "over", "count", "lore", "title"]);
/* The station's own screens: being docked, in the sense that matters. Flying
   close only puts a station in reach (`surv.docked`); you have docked when you
   go in. Ric, 2026-11-29: the music "is changing when i go up to a station but
   it shouldn't", and "there should be a sound for docking to the station". So
   the station music and the dock and undock sounds all key off these. */
const STATION_SCREENS = new Set(["refit", "stationinv", "hangar", "jobs", "missions", "landed"]);
let pageWas = null;
function pageClickTick() {
  if (pageWas !== null && state !== pageWas) {
    const into = STATION_SCREENS.has(state), outOf = STATION_SCREENS.has(pageWas);
    if (into && !outOf) playSfx("dock", 0, true);
    else if (outOf && !into && state === "playing") playSfx("undock", 0, true);
    if (!PAGE_NOT_PRESSED.has(state) && !PAGE_NOT_PRESSED.has(pageWas) &&
        performance.now() - uiClickAt > 150 && !(into !== outOf)) {
      uiClick();
    }
  }
  pageWas = state;
}

function musicTick() {
  pageClickTick();
  hullAlarmTick();
  // The sky's own sounds are made in code, so they play even off disk.
  if (audioCtx) skyTick();
  if (!audioCtx || location.protocol === "file:") return;
  if (!musicBus()) return;
  const level = musicLevel();
  if (Math.abs(music.bus.gain.value - level) > 1e-4) {
    music.bus.gain.setTargetAtTime(level, audioCtx.currentTime, 0.05);
  }
  const want = level > 0 ? musicWanted() : null;
  if (want) music.want = want;
  const found = want ? musicTracks(want) : null;
  const t = found ? musicQueue(want, found) : null;
  const cue = t ? t.cue : null;
  const loud = state === "paused" || state === "menu" ? MUSIC_PAUSED : 1;
  if (cue !== music.cue) {
    // What the change is FOR decides its speed: the cue asked for, not the
    // one that had a file (a `war` with no track still rises as one).
    const was = (music.cue || "").split("|")[0];
    const sudden = want && want[0] === "combat" && !MUSIC_URGENT.has(was);
    const rising = want && MUSIC_URGENT.has(want[0]);
    const anyPlaying = Object.values(music.playing).some(p => p.target > 0);
    music.fade = sudden ? MUSIC_SUDDEN : cue && cue.startsWith("void|") && anyPlaying ? MUSIC_VOID : rising ? MUSIC_RISE : anyPlaying ? MUSIC_FADE : MUSIC_FIRST;
    for (const p of Object.values(music.playing)) if (p.cue !== cue) musicFade(p, 0, music.fade);
    music.cue = cue;
  }
  for (const p of Object.values(music.playing)) musicEdge(p);
  if (!cue) return;
  const p = musicStart(t);
  if (!p) return;
  if (p.el && p.el.paused && !music.hidden && !p.failedAll) musicPlay(p);
  musicFade(p, loud, p.target == null || p.target === 0 ? (music.fade || MUSIC_FIRST) : MUSIC_DUCK);
}

// Is this player about to come to the end of its file?
const musicEnding = p => !!(p && p.el && !p.el.paused && !p.rewind && p.el.duration > 0 &&
  p.el.duration - p.el.currentTime < QUEUE_END);

/* Pirate space's place in the queue (see MUSIC_VOID, above), and everything
   else goes on to musicDrift. */
function musicQueue(want, found) {
  const files = ((window.KONDRITE_SOUNDS && window.KONDRITE_SOUNDS.music) || {}).lawless || [];
  const inSurvey = typeof surv !== "undefined" && surv && mode && mode.survey;
  if (!inSurvey || !files.length || MUSIC_URGENT.has(want[0]) || QUEUE_NEVER.has(found.cue)) {
    music.pirate = null;
    return musicDrift(want, found);
  }
  const at = files => ({ cue: "lawless|" + files[0], files });
  if (music.pirate) {
    const p = music.playing[at(music.pirate).cue];
    if (!musicEnding(p) && !(p && p.failedAll)) return at(music.pirate);
    p.rewind = true;
    music.pirate = null;
    // On to another of the place's own, not back to the tail of the last one.
    // (A place with only one hears that again: the pirate song was the change.)
    if (music.drift && found.files.length > 1) music.drift.since = -Infinity;
    else if (music.drift) Object.assign(music.drift, { cue: found.cue, file: found.files[0],
                                                       since: performance.now() / 1000 });
  } else if (music.pirateSky && music.drift && music.drift.cue === found.cue &&
             performance.now() / 1000 - music.drift.since > QUEUE_AFTER) {
    const p = music.playing[music.cue];
    if (musicEnding(p)) {
      p.rewind = true;
      music.pirate = [files[Math.floor(Math.random() * files.length)]];
      return at(music.pirate);
    }
  }
  return musicDrift(want, found);
}

/* One file at a time out of everything that fits, changed every few minutes.
   The player it returns is keyed by cue and file, so a drift is a change of
   cue to the rest of this chapter — it cross-fades, and a file left mid-way
   picks up where it was if it comes round again. */
function musicDrift(want, found) {
  const all = (window.KONDRITE_SOUNDS && window.KONDRITE_SOUNDS.music) || {};
  const urgent = MUSIC_URGENT.has(found.cue);
  const pool = [...found.files];
  const later = want.slice(want.indexOf(found.cue) + 1);
  const also = found.cue === "title" || found.cue === "void" ? []   // the void stays quiet
    : urgent ? later.filter(c => MUSIC_URGENT.has(c)) : [...later, ...CALM_POOL];
  for (const c of also) {
    for (const f of all[c] || []) if (!pool.includes(f)) pool.push(f);
  }
  const now = performance.now() / 1000;
  const every = () => DRIFT_MIN + Math.random() * (DRIFT_MAX - DRIFT_MIN);
  /* Each calm cue remembers its track, so flying on after a fight picks up the
     one you left rather than one of the five at random (unless its minutes ran
     out while you were away). A fight starts afresh. */
  music.drifts = music.drifts || {};
  const d = music.drift && music.drift.cue === found.cue ? music.drift
    : urgent ? null : music.drifts[found.cue];
  const pick = list => list[Math.floor(Math.random() * list.length)];
  if (!d || !pool.includes(d.file)) {
    music.drift = { cue: found.cue, file: pick(found.files), since: now, every: every() };
  } else if (pool.length > 1 && now - d.since > d.every) {
    /* The cue's own first: another of its own, or back to its own after a
       borrowed one. Otherwise a place with one track would hear `flying`'s
       five far more than itself. */
    const own = found.files.filter(f => f !== d.file);
    const others = own.length ? own : pool.filter(f => f !== d.file);
    music.drift = { cue: found.cue, file: pick(others), since: now, every: every() };
  } else music.drift = d;
  music.drifts[found.cue] = music.drift;
  return { cue: found.cue + "|" + music.drift.file, files: [music.drift.file] };
}

// A browser will not start an <audio> without a touch or a key first, and
// iOS wants that touch to be the one that asks. So every one asks again.
function musicKick() {
  musicTouchedAt = performance.now();
  const p = music.cue && music.playing[music.cue];
  if (p && p.el && p.el.paused) musicPlay(p);
}
addEventListener("pointerdown", musicKick, { passive: true });
addEventListener("keydown", musicKick, { passive: true });

// Nobody is listening to a hidden tab; a host's match keeps running without it.
document.addEventListener("visibilitychange", () => {
  music.hidden = document.hidden;
  for (const p of Object.values(music.playing)) {
    if (music.hidden) { if (p.el) p.el.pause(); }
    else if (p.cue === music.cue) musicPlay(p);
  }
});

/* ── the sky's own sounds: stars and black holes ──────────────────────────
   Ric, 2026-11-29: "stars and black holes should have a sound as well." A
   held sound rather than a played one, so it is built here out of oscillators
   and noise rather than dropped in as a file: a recording would need to loop
   without a seam and to bend with distance, and a voice made in code does
   both for nothing.

     star   a deep roar that breathes, with a little crackle on top
     hole   a low drone that drops in pitch the nearer you get, as if it were
            pulling the sound in too, under a slow sucking whoosh
     gate   a wormhole's mouth: a shimmer of close notes beating against each
            other over a slow swirl of air. The Wall's, which never finished
            forming, sputters (Ric, 2026-11-29: "a wormhole needs a sound")

   Each is as loud as you are deep in its pull: silent at the edge of its
   `reach`, full at its `kill` line, on a curve so it swells rather than
   steps. Only the nearest of each kind is voiced. It rides the SHIP & SPACE
   dial, and it is silent on menus, in a hidden tab, and with the sound off.
   A voice nobody has heard for three seconds is taken down, so empty space
   costs nothing. */
const SKY_LEVEL = { star: 0.11, hole: 0.12, gate: 0.09 };
const sky = { star: null, hole: null, noise: null };

function skyNoise() {
  if (sky.noise) return sky.noise;
  const n = Math.ceil(audioCtx.sampleRate * 2);
  sky.noise = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
  const d = sky.noise.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return sky.noise;
}

function skyVoice(kind) {
  const ctx = audioCtx, out = ctx.createGain(), parts = [];
  out.gain.value = 0;
  let pan = null;
  if (typeof ctx.createStereoPanner === "function") {
    pan = ctx.createStereoPanner(); out.connect(pan); pan.connect(audioMaster);
  } else out.connect(audioMaster);
  const noise = () => {
    const s = ctx.createBufferSource(); s.buffer = skyNoise(); s.loop = true;
    s.playbackRate.value = 0.8 + Math.random() * 0.4; parts.push(s); return s;
  };
  const filter = (type, f, q) => {
    const b = ctx.createBiquadFilter(); b.type = type; b.frequency.value = f; b.Q.value = q; return b;
  };
  const lfo = (rate, depth, param) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = rate; g.gain.value = depth; o.connect(g); g.connect(param);
    parts.push(o); return o;
  };
  const v = { out, pan, parts, osc: [], quietSince: 0 };
  if (kind === "star") {
    const roar = ctx.createGain(); roar.gain.value = 0.8;
    const n1 = noise(), lp = filter("lowpass", 420, 0.7);
    n1.connect(lp); lp.connect(roar); roar.connect(out);
    lfo(0.21, 0.25, roar.gain);                       // it breathes
    const crack = ctx.createGain(); crack.gain.value = 0.12;
    const n2 = noise(), bp = filter("bandpass", 1500, 1.4);
    n2.connect(bp); bp.connect(crack); crack.connect(out);
    lfo(1.7, 0.1, crack.gain);                        // and flickers
  } else if (kind === "gate") {
    const body = ctx.createGain(); body.gain.value = 0.45;
    const lp = filter("lowpass", 1800, 0.7); body.connect(lp); lp.connect(out);
    for (const f of [220, 221.7, 330, 332.4, 440.9]) {
      const o = ctx.createOscillator(); o.type = "sine"; o.frequency.value = f;
      o.connect(body); parts.push(o); v.osc.push({ o, f, gate: true });
    }
    lfo(0.13, 0.15, body.gain);                       // it breathes
    const swirl = ctx.createGain(); swirl.gain.value = 0.3;
    const n = noise(), bp = filter("bandpass", 700, 3);
    n.connect(bp); bp.connect(swirl); swirl.connect(out);
    lfo(0.21, 450, bp.frequency);                     // and turns
  } else {
    const body = ctx.createGain(); body.gain.value = 0.55;
    const lp = filter("lowpass", 380, 0.9); body.connect(lp); lp.connect(out);
    for (const [f, type] of [[72, "triangle"], [108, "triangle"], [72.6, "sine"]]) {
      const o = ctx.createOscillator(); o.type = type; o.frequency.value = f;
      o.connect(body); parts.push(o); v.osc.push({ o, f });
    }
    const whoosh = ctx.createGain(); whoosh.gain.value = 0.35;
    const n = noise(), bp = filter("bandpass", 320, 2.5);
    n.connect(bp); bp.connect(whoosh); whoosh.connect(out);
    lfo(0.09, 220, bp.frequency);                     // the slow suck
  }
  for (const p of parts) p.start();
  return v;
}

function skyStop(kind) {
  const v = sky[kind];
  if (!v) return;
  for (const p of v.parts) { try { p.stop(); } catch (_) {} }
  try { v.out.disconnect(); } catch (_) {}
  sky[kind] = null;
}

/* Where the stars and holes are. Its own function so a check can hand the
   sound fake ones without putting them in the world: a fake star in
   `hazards` is a star the gravity code pulls on, and one missing a field
   turned a ship's position into NaN and saved it (2026-11-29). */
let skyWells = () => {
  const out = typeof hazards !== "undefined" ? hazards.slice() : [];
  // A wormhole's mouth is heard from about nine mouths away.
  if (typeof surv !== "undefined" && surv && surv.gates && typeof GATE_R !== "undefined") {
    for (const g of surv.gates) {
      out.push({ kind: "gate", x: g.x, y: g.y, kill: GATE_R * 0.4, reach: GATE_R * 9, dead: !!g.dead });
    }
  }
  return out;
};

// Once a frame, from musicTick. How deep in the nearest star's and hole's pull you are.
function skyTick() {
  if (!audioCtx || !audioMaster) return;
  const me = ships[0];
  const wells = skyWells();
  const live = soundEnabled && !music.hidden && !MUSIC_MENU.has(state) &&
               me && Number.isFinite(me.x) && wells.length;
  const now = audioCtx.currentTime;
  for (const kind of ["star", "hole", "gate"]) {
    let best = null, depth = 0;
    if (live) {
      for (const h of wells) {
        if (h.kind !== kind || !(h.reach > 0)) continue;
        const d = Math.hypot(me.x - h.x, me.y - h.y);
        const inner = h.kill || 0, outer = Math.max(inner + 1, h.reach);
        const t = 1 - Math.max(0, Math.min(1, (d - inner) / (outer - inner)));
        if (t > depth) { depth = t; best = h; }
      }
    }
    let level = depth * depth * SKY_LEVEL[kind] * (audioVol.ship == null ? 1 : audioVol.ship);
    // The Wall's mouth never finished forming: it catches and drops out.
    const dead = !!(best && best.dead);
    if (dead) {
      // Now and then it drops out for a moment, and comes back.
      if (now > (sky.dropUntil || 0) && Math.random() < 0.004) sky.dropUntil = now + 0.12 + Math.random() * 0.3;
      if (now < (sky.dropUntil || 0)) level *= 0.08;
    }
    let v = sky[kind];
    if (!v && level <= 0) continue;
    if (!v) v = sky[kind] = skyVoice(kind);
    v.out.gain.setTargetAtTime(level, now, dead ? 0.04 : 0.35);
    if (v.pan && best) v.pan.pan.setTargetAtTime(soundPan(best.x) * 0.7, now, 0.2);
    // The hole pulls its own note down: two-thirds of the way in, a fifth lower.
    // A gate's notes rise a little as you near the mouth; a dead one's sag.
    for (const { o, f, gate } of v.osc) {
      const k = gate ? (best && best.dead ? 1 - 0.12 * depth : 1 + 0.06 * depth) : 1 - 0.33 * depth;
      o.frequency.setTargetAtTime(f * k, now, 0.5);
    }
    if (level > 0) v.quietSince = 0;
    else if (!v.quietSince) v.quietSince = now;
    else if (now - v.quietSince > 3) skyStop(kind);
  }
}
