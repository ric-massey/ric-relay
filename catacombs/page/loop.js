/* Catacombs, the page: The world's steps and each frame: the rules' events turned into words, sound and screens, the award,
   drawing, the E prompts; the ?test= links; and self.CATACOMBS for the tests and the console.
   One of the page's scripts, loaded in order by index.html; they share one scope, so a name made in
   one is seen by the rest (page/README.md). */
"use strict";
if (!view) throw new Error("Catacombs needs WebGL"); // world.js found none and stopped the page
/* The world's steps, 120 a second: alone, or keeping a server's clock (multi.js host); a guest plays the host's instead. */
function advance(dt, mine) {
  if (net && net.role === "orphan") return; // the host went: nothing moves until somebody hosts it (`handover`)
  if (net && net.role === "guest") {
    net.input(mine);
    net.pump();
    return;
  }
  if (!(net && net.role)) world.me.busy = mine.busy;
  acc += dt;
  let n = 0;
  while (acc >= 1 / 120 && n++ < 14) {
    if (net && net.role) net.tick(mine);
    else world.tick(1 / 120, input());
    acc -= 1 / 120;
  }
  if (n >= 14) acc = 0;
  if (net) net.flush();
}
/* ---- going in (2026-12-20, Ric: "it can have a loading in page when loading into a game ... it will need to be designed";
   mockup docs/mockups/catacombs/going-in.html). Only where the cave would be drawn, and only while something is still on
   its way: the floor shader (view2d.js `ready`, 40 of the 100) and the sounds the first click began (sounds.js `warmth`,
   the other 60 by count). Usually both are done in the lobby and this never shows. The world does not wait (it never
   does); he stands still under it (`goingUp` in input.js), and floor 1 has nothing that kills. */
/* somebody is going for the real game: the light for the deep floors is wanted (view2d.js `deep`; the tutorial needs none) */
function wantDeep() {
  const c = self.CATACOMBS;
  if (view.deep && !(c && c.tutorial && c.tutorial.begun)) view.deep();
}
let goingUp = false,
  goingLaid = false,
  goingL = 0;
/* the tutorial starts under it and waits for it, its words put by (Ric, 2026-12-22: "Make it so the loading screen
   interrupts the tutorial until it's done"; tutorial.js stops the world, page.css hides the words) */
function goingSet(on) {
  goingUp = on;
  document.body.classList.toggle("going-up", on);
}
function goingIn() {
  wantDeep();
  const light = !view.ready || view.ready(),
    w = Sounds.warmth ? Sounds.warmth() : { done: 0, total: 0 },
    sounds = w.total ? Math.min(1, w.done / w.total) : 1,
    pct = Math.min(100, Math.floor((light ? 40 : 0) + 60 * sounds)),
    el = $("going");
  if (!el) return false;
  if (light && sounds >= 1) {
    if (goingUp) {
      goingSet(false);
      el.classList.add("down"); // the scrap is let go and the cave comes up under it
      setTimeout(() => {
        if (!goingUp) el.hidden = true;
      }, 1200);
    }
    return false;
  }
  if (!goingUp) {
    goingSet(true);
    el.classList.remove("down");
    el.hidden = false;
    if (!goingLaid) {
      goingLaid = true;
      // a pencil line, a little uneven, drawn once across the whole rule; how much of it shows is how far it has got
      let r = 91,
        d = "M2 7";
      const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
      for (let x = 8; x <= 398; x += 6) d += ` L${x} ${(7 + (rnd() - 0.5) * 2.2 + Math.sin(x / 37) * 0.8).toFixed(2)}`;
      $("gline").setAttribute("d", d);
      goingL = $("gline").getTotalLength ? $("gline").getTotalLength() : 400;
      $("gline").style.strokeDasharray = goingL;
    }
    if (self.CatacombsScraps) CatacombsScraps.lay($("gscrap"));
  }
  $("gline").style.strokeDashoffset = goingL * (1 - pct / 100);
  const wide = $("gline").getBoundingClientRect().width || 400;
  $("gn").style.left = Math.min(wide - 52, (wide * pct) / 100) + "px";
  $("gn").textContent = pct + "%";
  $("gwait").textContent = !light ? "Getting the light ready" : `The sounds, ${w.done} of ${w.total}`;
  return true;
}
/* told to everybody down there as each machine starts */
const FIXED = [
  "The generator's running. The pump has its power.",
  "The pump's running. The water below is going down.",
  "The floodgate's down.",
  "That's all three."
];
// what the washerwoman says at your ear, for somebody playing with the sound at zero (sounds/generated/washer-line-1 to -5)
const HERS = [
  '"You\'re soaked. Let me wring you out."',
  '"Hold still, dear."',
  '"Take the other end."',
  '"This one\'s mine."',
  '"Ohh. I like these."'
];
let drawnAt = 0; // when the last frame ran (multi.js keeps a server going without them)
let btnAt = 0;
function frame(now) {
  requestAnimationFrame(frame);
  drawnAt = performance.now();
  const dt = t0 ? Math.min(0.1, (now - t0) / 1000) : 1 / 60;
  t0 = now;
  if (document.hidden) return;
  clock += dt;
  // the washerwoman's black is only for as long as she has you: die in it, or leave, and nobody sends word (`herlets`)
  if (closeups.dark && !(world.me.held && world.me.held.by === "her")) closeups.lift();
  netShow(dt); // `?net` (page/basics.js), up top as well as below
  // there is one world and it does not wait: it goes on behind every menu
  /* the touch buttons are looked at again four times a second, so a step that missed them (Ric's iPhone, 2026-12-03:
     in play, "Tap Pack" said, and no Pack, in Safari, Chrome and the home-screen app alike) cannot leave them hidden */
  if ((btnAt += dt) > 0.25) {
    btnAt = 0;
    try {
      buttons();
      if (oopsEl)
        oops(
          null,
          `touch ${touch} · ${state} · pack ${papers.showing || "shut"} · out ${!!world.me.out} · Menu ${$("tp").hidden ? "hidden" : "shown at " + ["left", "top", "width"].map(k => Math.round($("tp").getBoundingClientRect()[k])).join(",") + " of " + innerWidth + "x" + innerHeight}`
        );
    } catch (e) {
      oops(e);
    }
  }
  try {
    readPad(dt);
    padStatus();
  } catch (e) {
    oops(e);
  }
  if (ctl.steer === "keys" && state === "play" && !papers.showing && !myDance()) {
    const t = (held("right") ? 1 : 0) - (held("left") ? 1 : 0);
    if (t) {
      kA = Math.atan2(Math.sin(kA + t * 2.6 * dt), Math.cos(kA + t * 2.6 * dt));
      kAt = performance.now();
    }
  } // under the rules' own turn (3.5 rad/s), so he keeps up
  const mine = input();
  mine.busy = !!papers.showing && papers.showing !== "choose" && papers.showing !== "search";
  advance(dt, mine);
  Sounds.active(["play", "pause", "title", "menu", "multi", "choose", "prize"].includes(state));
  Sounds.scene(world, dt);
  /* HORROR-2 P11b: ?director keeps a record of your own director over the game, for Ric to read afterwards in the
     console (`catacombsDirector`): kept by the page only, never in the rules, never saved, never in the fingerprint. */
  if (directorLog && world.me.director) {
    const d = world.me.director,
      last = directorLog[directorLog.length - 1];
    if (!last || last.s !== d.s || last.what !== d.last)
      directorLog.push({ at: Math.round(world.time), s: d.s, what: d.last, i: +d.i.toFixed(2), level: world.me.level });
  }
  for (const e of world.take()) {
    Sounds.active(["play", "pause", "title", "menu", "multi", "choose", "prize"].includes(state));
    Sounds.event(e, world);
    if (e.type === "sound") continue;
    if (e.type === "work") {
      machine.event(e);
      continue;
    }
    if (e.type === "fixed" && !e.all && !machine.showing) say(FIXED[e.m], 5);
    else if (e.type === "fixed" && e.all) say(FIXED[3], 6);
    /* HORROR-2 P4: with the sound at zero, a sign is seen instead (grit, coins), by whoever would have heard it; the
       cup and the crutch only by whoever the Court came to. The page's alone: the world never knows. */
    if (set.volume === 0) {
      const me = world.me,
        mine = e.who === me.id || (e.all && e.all.includes(me.id));
      if (
        e.type === "sign" &&
        e.level === me.level &&
        Math.hypot(e.x - me.x, e.y - me.y) < (e.what === "shovel" ? 40 : 30)
      )
        view.twin(e);
      else if ((e.type === "cup" || e.type === "crutch") && mine) view.twin({ ...e, what: "beg" });
    }
    if (e.who !== world.me.id) continue;
    if (self.CatacombsPlays) CatacombsPlays.hear(e); // Ric's Games tab (plays.js); reads, never changes anything
    if (e.type === "hurt") {
      view.splash(e.share);
      if (papers.showing && papers.showing !== "choose") papers.open(null);
    } else if (e.type === "killed") {
      if (papers.showing && papers.showing !== "choose") papers.open(null);
      if (screens.showing && (state === "play" || state === "pause")) {
        afterCrown = null;
        screens.away();
      }
      bottles(false);
      asked(false);
      if (state === "pause") go("play");
      $("overby").textContent = killedBy(e.by);
      $("over").classList.add("on");
      buttons();
    } else if (e.type === "flat") say("The light goes out. The batteries are dead.", 4);
    else if (e.type === "dust") {
      screens.dust();
      if (e.shake) {
        document.body.classList.remove("rumble");
        void document.body.offsetWidth;
        document.body.classList.add("rumble");
        setTimeout(() => document.body.classList.remove("rumble"), 1600);
      }
    } else if (e.type === "plaquetrap") {
      if (screens.showing === "plaque") screens.away();
      papers.open(null);
    } else if (e.type === "skullpress") screens.skullPressed(e);
    else if (e.type === "skulltrap") {
      if (screens.showing === "wall") screens.away();
      papers.open(null);
      say("Three skeletons tear out of the wall!", 4);
    } else if (e.type === "closeup") closeups.play(e.n);
    else if (e.type === "hertakes") closeups.black(e.black * 4);
    else if (e.type === "herlets") closeups.lift();
    else if (e.type === "hersays" && set.volume === 0) say(HERS[e.n - 1], 3);
    else if (e.type === "in") {
      view.clearBlood();
      closeups.load();
      view.snap();
    } else if (e.type === "voisin") bottles(true);
    else if (e.type === "voisinback") bottles(false);
    else if (e.type === "dial") {
      say(`No. ${e.num}. ${e.name}. You wind the crank.`, 4);
      asked(true);
    } else if (e.type === "breathing") say("Breathing, and nothing else.", 4);
    else if (e.type === "nobody") say("Nobody there.", 2.5);
    else if (e.type === "nonumber") say("Nobody answers that number.", 3);
    else if (e.type === "ringing") say(`No. ${e.num} is ringing.`, 3);
    else if (e.type === "wirecut") say("You cut his wire.", 3);
    else if (e.type === "voisintell") say("Orange water, and smoke.", 3);
    else if (e.type === "drank") say("She steps aside.", 2.5);
    else if (e.type === "sick") say("Your hands have gone green.", 3);
    else if (e.type === "sickblood") say("You are coughing blood.", 3);
    else if (e.type === "dance")
      say(
        touch ? "She takes your hands. Follow her: tap the arrows." : "She takes your hands. Follow her: the arrows.",
        3.5
      );
    else if (e.type === "token") {
      say("She gives you a token.", 3.5);
      buttons();
    } else if (e.type === "ladyno") say("She has danced with you already.", 3);
    else if (e.type === "ladyscreams") say("She screams.", 2.5);
    // TODO.md 2 (2026-12-02): every monster, as Ric settled it
    else if (e.type === "read") say(e.text, 7);
    else if (e.type === "louder") say(e.loud >= 1 ? "They are as loud as they can be." : "They sing louder.", 2.5);
    else if (e.type === "inside") say("The floor closes over you.", 3);
    else if (e.type === "swallowed") say("You drop, and land hard, somewhere below.", 3);
    else if (e.type === "mareride")
      say(
        touch
          ? "Something is on you in the dark. Tap Use, again and again."
          : "Something is on you in the dark. E, again and again.",
        4
      );
    else if (e.type === "foundswitch") say(e.lit ? "You find the switch." : "You find the switch. Nothing.", 2.5);
    else if (e.type === "mareshatters") say("It comes apart in the light.", 3);
    else if (e.type === "prank" && e.what === "draw") papers.scribble(e.seed);
    else if (e.type === "prank" && e.what === "notes") papers.scrawl(e.text);
    // HORROR-2 2b: the red one's hand or face in your open pack, and the wisp's white
    else if (e.type === "redhand" || e.type === "redface") papers.redOne(e.type === "redhand" ? "hand" : "face");
    else if ((e.type === "redtooth" || e.type === "redtook") && papers.showing === "pack") papers.fill();
    else if (e.type === "wispwhite") {
      const w = $("white");
      w.classList.remove("on");
      void w.offsetWidth;
      w.classList.add("on");
    } else if (e.type === "sevenruns") say("It runs.", 2);
    else if (e.type === "catadies") say("He doesn't get up.", 3);
    else if (e.type === "acolytedies") say(e.who === world.me.id ? "He doesn't get up." : "The crying stops.", 3);
    else if (e.type === "hooddies") say("He goes down.", 2.5);
    else if (e.type === "priestdies") say("He falls across the altar.", 3.5);
    else if (e.type === "bonesdie") say("The bones don't get up.", 3);
    else if (e.type === "buriedies") say("He sags, and doesn't move again.", 3.5);
    else if (e.type === "thingdies") say("It doesn't get up. It won't come for you again.", 5);
    // cataphiles (Ric, 2026-12-02): some trade, some ignore you, some have nothing, some come at you
    else if (e.type === "cataoffer")
      say(
        `He'd give you ${one(e.give)} for ${one(e.want)}. ` +
          (e.can ? `${touch ? "Use" : "E"}: yes.` : "You haven't got one."),
        6
      );
    else if (e.type === "traded")
      say(
        `You hand over the ${named(e.gave)}. ` +
          (world.RULES.arms[e.got]
            ? `${an(named(e.got)).replace("a", "A")}: you hang it from the loop on your pack.`
            : `He gives you ${one(e.got)}.`),
        4
      );
    else if (e.type === "cataempty") say("He shows you his empty hands. He has nothing to trade.", 3.5);
    else if (e.type === "catadone") say("He has what he wanted. He's done trading.", 3);
    else if (e.type === "cataignore") say("He looks straight past you and says nothing.", 3);
    else if (e.type === "cataangry") say("He's coming at you.", 2.5);
    else if (e.type === "missed") say("A round cracks past you.", 2);
    // the weapons (TODO.md, 1)
    else if (e.type === "click") say("Click. There's nothing in it, and no rounds in your pack.", 3);
    else if (e.type === "loading") say("You load it from your pack.", 2);
    else if (e.type === "loaded") say(e.n === 1 ? "One round in it." : `${e.n} rounds in it.`, 2.5);
    else if (e.type === "fired" && e.left === 0) say("That was the last one in it.", 2.5);
    else if (e.type === "felled") say("It takes you off your feet.", 2);
    else if (e.type === "hoodedgun") say("He drops his rifle as he falls.", 3.5);
    else if (e.type === "thrown") say("She throws you back.", 2.5);
    else if (e.type === "totem") say("The totem breaks.", 3);
    else if (e.type === "woke") say("You come round.", 2.5);
    else if (e.type === "held")
      say(
        touch ? "Something has your legs. Tap Use, again and again." : "Something has your legs. E, again and again.",
        3
      );
    else if (e.type === "letgo") say("It lets go.", 2);
    else if (e.type === "smash") say("Glass breaks, out in the dark.", 2.5);
    else if (e.type === "landed")
      say(e.what === "can" ? "The tin rattles away across the stone." : "It clatters somewhere ahead.", 2.5);
    else if (e.type === "blown") say("Running, the candle goes out.", 3);
    else if (e.type === "burnt")
      say(e.what === "candle" ? "The candle burns down to nothing." : "The lantern runs out of oil.", 4);
    else if (e.type === "chalkgone") {
      say(
        e.more
          ? "The chalk is worn down to nothing. You take out another stick."
          : "The chalk is worn down to nothing.",
        3.5
      );
      buttons();
    } else if (e.type === "fresh") say("", 0.01);
    else if (e.type === "took" && e.what === "flashlight" && !e.pack) {
      say("Your flashlight.", 2.5);
      buttons();
    } else if (e.type === "took" && world.RULES.tucked.includes(e.what)) {
      say("You pick it up and tuck it in your notebook.", 3.5);
      buttons();
    } else if (e.type === "took") {
      say(
        world.RULES.arms[e.what]
          ? `${an(world.RULES.arms[e.what].name).replace("a", "A")}. You hang it from the loop on your pack.`
          : `You pick up the ${named(e.what)} and put ${["cells", "matches", "rounds", "fuses"].includes(e.what) ? "them" : "it"} in your pack.`,
        3.5
      );
      buttons();
    } else if (e.type === "crawl" && e.on) say("Bones, heaped to the roof. You get down and crawl.", 3);
    else if (e.type === "full") {
      if (!papers.full()) say("The pack is full.", 2.5);
    } else if (e.type === "spill")
      say(
        e.n > 1
          ? "The pack is full. Some of it is left at the foot of the shaft."
          : "The pack is full. One thing is left at the foot of the shaft.",
        4
      );
    else if (e.type === "put")
      say(
        world.RULES.throw.loud[e.what]
          ? `You lay the ${named(e.what)} down, pointing the way you're going.`
          : `You put the ${named(e.what)} down.`,
        2.5
      );
    else if (e.type === "drove") say("It goes. It will be a while before it comes back.", 4);
    else if (e.type === "first" && FIRST[e.at]) say(FIRST[e.at], 5);
    else if (e.type === "end") theEnd();
    else if (e.type === "searching") {
      hush();
      papers.open("search");
      buttons();
    } else if (e.type === "boxfull") {
      papers.tell(e.shut ? "There's no empty place in it yet." : "There's no room left in it.");
    } else if (e.type === "got") {
      if (papers.showing === "search" || papers.showing === "pack") papers.fill();
      if (world.RULES.tucked.includes(e.what)) papers.tell("Tucked in your notebook.");
      buttons();
    } else if (e.type === "out" && e.how !== "quit") {
      const died = e.how === "died";
      view.clearBlood();
      $("fade").classList.add("on");
      hush();
      setTimeout(
        () => {
          $("over").classList.remove("on");
          const ask = died ? "Choose where to go in again." : "You're out. Choose where to go back in.";
          if (state !== "title") {
            if (net && net.role) prizeMenu(ask);
            else choose(ask);
          }
          $("fade").classList.remove("on");
        },
        died ? 300 : 700
      );
    } else if (e.type === "underwater") say("It's flooded to the roof down there.", 3);
    // the King's Crown (crown.js)
    else if (e.type === "decoded") say("Every shape read. The note's line goes on the confession.", 4);
    else if (e.type === "confession" && !screens.showing) say("A line comes up on the confession.", 3);
    else if (e.type === "lined") say("It settles into place. The red lines cross at one spot on floor 3.", 5);
    // the red candle burnt out: a note lies at your feet, with an X where he lies (crown.js `burnt`)
    else if (e.type === "rednote" && e.who === world.me.id)
      setTimeout(() => say("Something was left where it went out.", 5), 2500);
    // the third man's mound coming up: a little shake for anybody within 20 m of it (Ric, 2026-12-17: "with a little
    // screen shake. Little one tho"), drawing only
    else if (
      e.type === "thirdmound" &&
      world.me.level === e.level &&
      !world.me.out &&
      Math.hypot(world.me.x - e.x, world.me.y - e.y) < 20
    ) {
      document.body.classList.remove("tremor");
      void document.body.offsetWidth;
      document.body.classList.add("tremor");
      setTimeout(() => document.body.classList.remove("tremor"), 700);
    } else if (e.type === "fitted") buttons();
  }
  paintPadCursor();
  papers.tick(dt, world.me, cursor.on ? cursor : null);
  monsters(dt);
  paintPadGuide();
  // the crown is out: everybody on it gets Garnier's last letter and the award (Settled 2026-12-02)
  {
    const won = world.crown && world.crown.state.won;
    if (!won) awarded = false;
    else if (
      !awarded &&
      (won.team || won.all).includes(world.me.id) &&
      !screens.showing &&
      ["play", "choose", "prize"].includes(state)
    ) {
      awarded = true;
      afterCrown = endGame;
      if (papers.showing) papers.open(null);
      /* everybody still on the server reads it; whoever earned it (crown.js `saw`: near a lock, still here) keeps it, and it
         shimmers if they never died that game. The best one is kept. */
      const cr = world.crown.state;
      if ((won.earned || won.all).includes(world.me.id)) {
        const v = cr.fell && cr.fell[world.me.id] != null ? 1 : 2;
        const id = won.prize || "crown";
        if (v > keptPrize(id)) {
          try {
            localStorage.setItem("catacombs:" + id, String(v));
          } catch (e) {}
          if (net && net.role) act("dress", [looks()]);
        }
      }
      screens.show("award", won);
    }
  }
  // Menus do not stop a live world. The ending, the surface and a hidden tab are silent.
  const audible = ["play", "pause"].includes(state) && !world.me.out;
  // out with the crown, the award screen has its own music (docs/MUSIC.md 4), even though the surface is silent
  const awardOn = screens.showing === "award";
  Sounds.active(audible || awardOn || ["title", "menu", "multi", "choose", "prize"].includes(state));
  if (Sounds.award) Sounds.award(awardOn);
  Sounds.title(["title", "menu", "multi", "choose", "prize"].includes(state));
  if (audible && world.me.climb) {
    rungTime -= dt;
    if (rungTime <= 0) {
      Sounds.play("rung");
      rungTime = 0.55;
    }
  } else rungTime = 0;
  Sounds.tick();
  if (voice) {
    voice.tick();
    $("talk").classList.toggle("on", voice.sending);
  }
  talkers();
  // the cave is not drawn while you are up top or have the map open, but everybody below still walks on (rules/digger.js)
  if ((world.me.out || papers.showing === "map") && self.catacombsDig) self.catacombsDig(world, world.me, []);
  if (goingUp && (state !== "play" || world.me.out)) {
    goingSet(false); // the menu, the title or up top: the going-in page steps aside, and comes back if it is still needed
    $("going").hidden = true;
  }
  if (state === "title" || state === "menu" || state === "multi" || world.me.out) {
    view.hideTags();
    windBar(null);
  }
  if (state === "title" || state === "menu" || state === "multi") {
    machine.tick(0, false);
    titleLight(dt, clock);
    return;
  }
  if (world.me.out) return machine.tick(0, false);
  if (goingIn()) return machine.tick(0, false); // the light or the sounds still on their way: the going-in page, not the cave
  /* A guest is drawn where it is about to be, not where the host last said (multi.js `predict`): its walking and its light
     answer the keys and the mouse at once. Only for drawing: it is put back before anything else reads it. */
  // The map covers the cave: keep simulation, networking, audio and damage above alive, but reuse the cave's last picture.
  if (papers.showing === "map" && !(view.wiped && view.wiped())) {
    view.hideTags();
    windBar(null);
  } else {
    const ahead = net && net.role === "guest" ? net.predict() : null,
      was = ahead && {};
    if (ahead)
      for (const f in ahead) {
        was[f] = world.me[f];
        world.me[f] = ahead[f];
      }
    /* and everybody else walking on through a stall in the host's steps (multi.js `coast`), put back the same way */
    const drift = net && net.role === "guest" ? net.coast() : null;
    if (drift)
      for (const [i, dx, dy] of drift) {
        world.players[i].x += dx;
        world.players[i].y += dy;
      }
    try {
      /* nothing drawn until the shader is built, so the page never waits on the driver (view2d.js `ready`) */
      if (!view.ready || view.ready()) at = view.draw(clock, dt);
      windBar(world.me);
    } finally {
      if (ahead) for (const f in was) world.me[f] = was[f];
      if (drift)
        for (const [i, dx, dy] of drift) {
          world.players[i].x -= dx;
          world.players[i].y -= dy;
        }
    }
  }
  machine.tick(dt, state === "play" && !papers.showing && !screens.showing);
  if (state !== "play") return;
  const p = world.me,
    o = !papers.showing && !p.dead && !p.climb && !p.swap && !p.into && !p.squeeze && !p.crawl ? world.nearby(p) : null; // yours: left empty it asked about the host (rules/core.js `me` is players[0]), so in a server everybody saw the host's prompt (Ric, 2026-12-03)
  const off = world.offMap(p);
  if (off && !wasOff && !papers.showing) say("These tunnels aren't on the map.", 4);
  wasOff = off;
  played += dt;
  if (!packed && packAsk < 3 && sayT <= 0 && !papers.showing && !p.dead && played > 6 + packAsk * 45) {
    const controller = padActive(),
      packButton = controller ? padName("pack") : ctl.keys.pack.some(Boolean) && kn("pack");
    const hint =
      controller && packButton
        ? `Press [[${packButton}]]`
        : touch
          ? "Tap [[Pack]]"
          : packButton && `Press [[${packButton}]]`;
    if (hint) {
      packAsk++;
      say(`${hint} to open your backpack. Your map, notebook and first aid kit are in it.`, 6);
    }
  }
  const cata = !papers.showing && !p.dead && world.mobs && world.mobs.cataBy(p);
  /* what Use would do here, in the same words for everybody: after the key at the foot of the screen, or on a phone on the
     button itself, which only said "Use" (Ric, 2026-12-23: "It should tell you what your doing") */
  const doing = cata
    ? "talk to him"
    : !o
      ? ""
      : o.kind === "crown"
        ? {
            wall: "look at the wall",
            plaque: "look at the plaque",
            door: "inspect wall",
            lid: "push the top off",
            crown: "take the crown",
            king: "inspect the skeleton"
          }[o.what]
        : o.kind === "work"
          ? `${o.done ? "look at" : "work on"} the ${["generator", "pump", "floodgate"][o.m]}`
          : o.kind === "tut"
            ? o.say // the tutorial's own things: his backpack and the locked door
            : o.kind === "well"
              ? o.down
                ? "go down"
                : "climb up"
              : o.kind === "way"
                ? "climb back out"
                : o.kind === "item"
                  ? `pick up the ${named(o.what)}`
                  : o.kind === "seven"
                    ? "pick it up"
                    : o.search
                      ? VERB[o.search]
                      : o.kind === "shaft"
                        ? "look up the shaft"
                        : "the steps";
  $("tu").hidden = !(touch && doing);
  if (touch && doing) useSays(doing);
  if (sayT > 0) {
    sayT -= dt;
    if (sayT <= 0) $("say").classList.remove("on");
  } else if (!touch && !papers.showing && world.mobs && world.mobs.phoneBy(p)) {
    const ph = world.mobs.phoneBy(p);
    prompt1(withKey(`E: the telephone (No. ${ph.num}, ${ph.name})`));
  } else if (!touch && doing && (cata || o.kind === "crown")) {
    prompt1(withKey(`E: ${doing}`));
  } else {
    const w = touch || !doing ? "" : withKey(`E: ${doing}`),
      // what can be read here (a plaque) shows with the nearest thing's E on the line under it, so a box or a thing on
      // the floor beside it never hides the words (2026-12-04: the cellar wall's words, since taken out, never showed)
      r = (!o || o.search || o.kind === "item") && world.crown && world.crown.readable(p),
      line = r ? r.text.join("  ·  ") + (w ? "\n" + w : "") : w;
    if (line) {
      prompt1(line);
    } else $("say").classList.remove("on");
  }
}
/* ?test=pieces: a test link, not a way into the game (Ric, 2026-12-04: "Build test link", to put the gravediggers' map
   together without playing the crown through). On a world of your own, never a server: the crown led, the skull wall
   and the plaque already opened and emptied, the third man already found, and you standing in the gravediggers' cellar
   on floor 2 holding the letter, the confession, the note, the scrap, the red candle, the third man's skull and all three
   map pieces. Nothing
   here is a rule: it only does to the world what playing up to that point would have done. */
if (/[?&]test=(pieces|crypt)\b/.test(location.search) && world.crown) {
  const w = world,
    p = w.me,
    cr = w.crown,
    st = cr.state,
    l1 = w.levels[1];
  cr.prize(p, "crown", "lead");
  cr.ready(p);
  w.goDown(p, w.entrances[0].id);
  st.wall.open = true;
  st.wall.loot = false;
  st.plaque.open = true;
  st.plaque.loot = false;
  st.piece3 = true;
  l1.gate("enfer", true);
  w.stow(p, "note", { typed: {}, done: true });
  w.stow(p, "scrap");
  w.stow(p, "gskull");
  w.stow(p, "candle", { left: 0.8, lit: false, red: true });
  for (const n of [1, 2, 3]) w.stow(p, "piece", n === 3 ? { n, skull: true } : { n });
  const A = l1.Q.crown().find(f => f.n === 2).A;
  Object.assign(p, {
    level: 1,
    x: A.x + A.nx * 26.5 + A.dx * 4,
    y: A.y + A.ny * 26.5 + A.dy * 4,
    climb: 0,
    climbDown: false
  });
  // ?test=crypt: on floor 3 in front of the bone wall, the third man's skull in the pack
  if (/[?&]test=crypt\b/.test(location.search)) {
    const d = w.levels[2].Q.crown().find(f => f.n === 4).things[0];
    Object.assign(p, {
      level: 2,
      x: d.x + Math.cos(d.a) * 0.8,
      y: d.y + Math.sin(d.a) * 0.8,
      look: d.a + Math.PI,
      body: d.a + Math.PI
    });
  }
  w.take();
  go("play");
  view.snap();
  // already off the map where it puts you: noticed, so "These tunnels aren't on the map" doesn't cover the line below
  wasOff = w.offMap(p);
  if (!/[?&]test=crypt\b/.test(location.search)) say("Test: all three map pieces are in the notebook.", 5);
}
/* ?test=generator, pump or floodgate: the mechanic's job led, standing at that machine with the ones before it fixed. */
{
  const n = ["generator", "pump", "floodgate"].findIndex(m => new RegExp(`[?&]test=${m}\\b`).test(location.search));
  // on the site only while the prize is open (LOCKS in servers.js; it is, since 2026-12-25); on this computer always
  const mayTest = ["localhost", "127.0.0.1"].includes(location.hostname) || !lockedPrize("mechanic");
  if (n >= 0 && mayTest && world.crown && world.works) {
    const p = world.me,
      q = world.works.PLACES[n];
    world.crown.prize(p, "mechanic", "lead");
    world.crown.ready(p);
    world.goDown(p, world.entrances[0].id);
    for (let i = 0; i < n; i++) world.works.state.fixed[i] = 1e-3;
    const at = world.works.stand(n);
    Object.assign(p, {
      level: q.level,
      x: at[0],
      y: at[1],
      climb: 0,
      climbDown: false,
      look: q.a + Math.PI,
      body: q.a + Math.PI
    });
    world.take();
    go("play");
    view.snap();
  }
}
requestAnimationFrame(frame);
self.CATACOMBS = {
  get world() {
    return world;
  },
  get net() {
    return net;
  },
  view,
  papers,
  screens,
  machine,
  prizeMenu,
  choose,
  sounds: Sounds,
  set,
  go,
  get state() {
    return state;
  }
}; // for tests and the console
