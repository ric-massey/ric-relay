"use strict";

/* KONDRITE — WHO IS FLYING IT
   ─────────────────────────────────────────────────────────────────────────────
   How a good pilot fights, hull against hull, gravity for everybody, wants
   turned into somewhere to be, and what is lying about. surveyTraffic is the
   spine: what a ship notices, where it wants to be and how it steers there
   are here; what happens to it and what it fires are in traffic.js.

   One chapter of the game. The chapters share the page's global scope and run
   in the order index.html lists them — see README.md, "Where it lives". */

/* ═══ WHO IS FLYING IT ═══════════════════════════════════════════════════
   Ric: "make it so the ones with better ships are better flyers". A hull
   costs what it costs because somebody could afford it, and somebody who can
   afford a Jackal has been doing this a while. So a pilot's skill comes from
   the price of the hull, on a log scale (a Needle's pilot is green, a Jackal's
   is an ace), give or take a tenth for the person.

   What skill buys, all of it visible from the cockpit:

     aim         how much of your motion it leads, and how steady its hand is
     cadence     how quickly it gets the next round off
     speed       how hard it pushes its hull in a fight or a chase; a novice
                 flies a fight at cruise
     range       an ace holds gun range; a novice closes to knife range
     weave       an ace jinks while it fights, so it is hard to hold a sight on
     nerve       an ace breaks off while it still has something to save and
                 comes back later; a novice fights until it is nearly dead

   What skill does not buy is handling. A hull turns and accelerates the same
   in anybody's hands, yours included, which is `samehull`'s rule; a better
   pilot makes better choices with the same ship.

   Worked out once per ship from its id rather than rolled, so the sector's
   generation, and every save's fingerprint, is untouched. */
/* ── how a good pilot fights ──────────────────────────────────────────────
   Ric, on the first boss: "i dont want him to go in a perfect circle i want
   him to be a good fighter". Circling at gun range is what a novice does, and
   it is a target you can learn in one lap. A good pilot (skill 0.6 and up,
   and every boss) flies passes instead:

     run      straight at you, guns on, to close range
     break    peel off past you and extend, out of your guns, for a second
              or two, then come round for another run
     circle   now and then a short turn at gun range instead, so the rhythm
              is not a rhythm
     evade    when your nose lines up on it, close enough to matter, it
              breaks sideways out of your line of fire, then cannot do that
              again for a couple of seconds

   A novice still circles. That is the difference between the two, and it
   is visible from the cockpit. */
function dogfight(t, foe, d, stand, dt) {
  const me = ships[0];
  const m = t.move || (t.move = { kind: "run", left: 3, side: 1 });
  m.left -= dt;
  t.evadeCool = Math.max(0, (t.evadeCool || 0) - dt);
  if (foe === me && me.alive && d < 1400 * U && t.evadeCool <= 0 && m.kind !== "evade") {
    let off = Math.atan2(t.y - me.y, t.x - me.x) - me.a;
    while (off > Math.PI) off -= Math.PI * 2;
    while (off < -Math.PI) off += Math.PI * 2;
    if (Math.abs(off) < 0.2) {
      m.kind = "evade"; m.left = 0.5 + Math.random() * 0.5;
      m.side = off >= 0 ? 1 : -1;
      t.evadeCool = 2 + Math.random() * 1.5;
    }
  }
  if (m.kind === "run" && d < stand * 0.6) m.left = 0;
  if (m.left <= 0) {
    if (m.kind === "run") {
      m.kind = Math.random() < 0.72 ? "break" : "circle";
      m.left = m.kind === "break" ? 1.1 + Math.random() * 1.1 : 1.8 + Math.random() * 1.6;
      m.side = Math.random() < 0.5 ? 1 : -1;
    } else {
      m.kind = "run"; m.left = 4;
      // The corsair's power: it comes in on the burner.
      if (t.boss === "corsair" && (t.dashCool || 0) <= 0 && d > stand) {
        t.dash = 0.9; t.dashCool = 3.5;
      }
    }
  }
  // Too far off to be fighting: whatever it was doing, it comes back in.
  if (d > stand * 2.6 && m.kind !== "run") { m.kind = "run"; m.left = 4; }
  const toFoe = Math.atan2(foe.y - t.y, foe.x - t.x);
  const reach = 1000 * U;
  switch (m.kind) {
    case "evade": {
      const a = me.a + m.side * Math.PI / 2;
      return { x: t.x + Math.cos(a) * reach, y: t.y + Math.sin(a) * reach };
    }
    case "break": {
      const a = toFoe + Math.PI + m.side * 0.6;
      return { x: t.x + Math.cos(a) * reach, y: t.y + Math.sin(a) * reach };
    }
    case "circle": {
      const b = Math.atan2(t.y - foe.y, t.x - foe.x) + m.side * 0.7;
      return { x: foe.x + Math.cos(b) * stand, y: foe.y + Math.sin(b) * stand, circle: true };
    }
    default: {
      // At where it is going, so the guns come on as it closes.
      const fv = foe === me ? [me.vx || 0, me.vy || 0] : [foe.vx || 0, foe.vy || 0];
      return { x: foe.x + fv[0] * 0.5, y: foe.y + fv[1] * 0.5 };
    }
  }
}

const SKILL_LO = Math.log(900), SKILL_HI = Math.log(169000);
function pilotSkill(t) {
  if (t.skill == null) {
    /* `street` first: a sport hull's pilot stole it rather than paid the
       showroom price, so the hull's luxury says nothing about the flying
       (ships.js, the sport rows). */
    const spec = shipSpec(t.hull);
    const cost = (spec.street != null ? spec.street : spec.cost) || 0;
    const base = Math.max(0, Math.min(1,
      (Math.log(cost + 900) - SKILL_LO) / (SKILL_HI - SKILL_LO)));
    let h = 7;
    for (const ch of String(t.id || (Math.round(t.x) + ":" + Math.round(t.y)))) {
      h = (h * 31 + ch.charCodeAt(0)) | 0;
    }
    const person = ((h >>> 0) % 1000) / 1000 * 0.2 - 0.1;
    t.skill = Math.max(0, Math.min(1, base + person)) + (t.boss ? 0.4 : 0);
    if (t.young) t.skill = Math.min(t.skill, YOUNG.skill);
  }
  return t.skill;
}

function surveyTraffic(dt) {
  const me = ships[0];
  const byId = new Map();
  for (const o of surv.traffic) if (o.id) byId.set(o.id, o);
  for (let i = surv.traffic.length - 1; i >= 0; i--) {
    const t = surv.traffic[i];

    t.hit = Math.max(0, (t.hit || 0) - dt);
    t.bumped = Math.max(0, (t.bumped || 0) - dt);
    /* Counted down here, at the top, rather than inside the branch that acts
       on it. A distress call returns out of this loop long before that branch
       — it is being taken apart and has nothing to steer — so a burst that
       caught one set a stun that nothing ever decremented, and it was still
       stunned an hour later when it had finished being a distress call and
       gone back to being a freighter. A clock that only ticks on the frames
       somebody looks at it is not a clock. */
    t.stun = Math.max(0, (t.stun || 0) - dt);

    /* Gravity first, because it applies whatever else this ship is doing —
       including being a distress call that is not flying at all. */
    const pull = trafficDrift(t, dt);
    const took = pull > 0 ? hazardAt(t.x, t.y, 16 * U) : null;

    if (trafficSwallowed(t, i, took)) continue;

    if (trafficAdrift(t, dt, i, me)) continue;

    if (trafficDistress(t, dt, i, me)) continue;

    /* A route, walked end to end. `leg` is which way along it, so a ship met
       twice is the same ship going about its day rather than a new one. */
    /* What this ship makes of you, which is three separate questions: what its
       flag thinks, what it personally thinks, and whether you are standing too
       close. Only armed ships act on any of it — a freighter's opinion of you
       is that it would like to be somewhere else. */
    /* Stunned by a burst: no engine, no guns, and no opinion about anybody.
       It carries its momentum and its gravity, because both are things that
       happen *to* a ship rather than things it does — a hauler EMP'd over a
       well still falls into the well, which is a consequence worth having. */
    const skill = pilotSkill(t);

    if (trafficStunned(t, dt)) continue;

    /* Running, because it is losing. Outranks every other want it has — a
       ship that has decided to leave is not also escorting, policing or
       robbing anybody. See `hurtBySomebody`. */
    if (t.breakOff > 0) {
      t.breakOff = Math.max(0, t.breakOff - dt);
      t.angry = false;
      if (!t.breakOff) { t.fleeFrom = null; t.angryAt = null; }
    }

    const near = Math.hypot(me.x - t.x, me.y - t.y);
    // Somebody you have met before, if this is one of them.
    if (t.friend && me.alive && !cloaked(me)) friendMeeting(t, near);
    const armed = ROLES[t.role || t.kind] && ROLES[t.role || t.kind].armed;
    t.hunted = Math.max(0, (t.hunted || 0) - dt);

    /* Cloaked, and nobody who was looking for you can find you. This is the
       one thing SILENT RUNNING does that RUNNING DARK never did: a sentry was
       always the only thing the passive part hid you from, and the ships are
       the half of the sector that actually chases.

       **Forgotten, not paused.** A pirate that comes out the other side of ten
       seconds still on your tail has not lost you, it has blinked — so the
       anger goes rather than being held, and it has to be earned again when
       you turn up on a screen. A hunter came into the sector angry and is the
       clearest case: it arrived specifically to find you, and for ten seconds
       it cannot. */
    const unseen = me.alive && cloaked(me);
    if (unseen) {
      t.angry = false;
      t.shadow = false;
      t.warned = 0;
      if (t.mark === me || t.markKind === "you") { t.mark = null; t.markKind = ""; }
    }

    /* An escort whose client is being hunted turns on whoever is doing it. This
       is the collision the whole phase is for: the pirate wants the cargo, the
       escort wants the client alive, and neither of them has been told about
       the other — they simply both want something involving the same hauler. */
    if (t.client && surv.traffic.indexOf(t.client) >= 0 && !t.angryAt) {
      for (const o of surv.traffic) {
        if (o.faction !== "pirate") continue;
        /* 3,400, not 2,200. An escort that notices a pirate two thousand units
           from its client notices it after the pirate has already made its
           approach — measured, the hauler died before the escort closed. An
           escort that gets there too late to matter is decoration, and the
           number that decides whether it is decoration is this one. */
        if (Math.hypot(o.x - t.client.x, o.y - t.client.y) > 3400 * U) continue;
        t.angryAt = o;
        t.mark = o; t.markKind = "ship"; t.think = 3;
        if (dist2(t.x, t.y, me.x, me.y) < (TRAFFIC_TALK * 1.2) ** 2) {
          gameSound("radio");
          chatter(factionOf(t.faction).short + " escort breaking off \u2014 " +
                  "they have a pirate on the convoy.",
                  factionOf(t.faction).colour, t);
        }
        break;
      }
    }
    // And whatever it was angry at, once that is gone, it stops being angry.
    if (t.angryAt && surv.traffic.indexOf(t.angryAt) < 0) t.angryAt = null;

    /* Something being hunted runs, whoever is hunting it. */
    if (t.hunted > 0 && !armed) t.speed = t.baseSpeed * 1.3;
    else if (t.baseSpeed) t.speed = t.baseSpeed;
    if (me.alive && !unseen && near < 2600 * U && t.role !== "hunter") {
      const lord = t.boss ? t : t.leader && t.leader.boss ? t.leader : null;
      if (armed && (lord ? (t.angry || bossHostile(lord)) : shipHostile(t))) t.angry = true;
      else if (armed && repOf(t.faction) <= -30) t.shadow = true;

      /* Personal space. Some of them want room and will say so once before
         they do anything about it — which is the difference between a warning
         and an ambush, and the reason the bubble is worth having at all. */
      /* Only if it is *you* closing. A convoy that flew past you while you
         sat still used to warn you off and then open fire, for being where
         it had chosen to fly. */
      const closing = ((me.vx - (t.vx || 0)) * (t.x - me.x) +
                       (me.vy - (t.vy || 0)) * (t.y - me.y)) / Math.max(1, near);
      if (t.space && near < t.space * U && !t.angry && closing > 40 * U) {
        if (!t.warned) {
          t.warned = 1;
          gameSound("radio");
          chatter(factionOf(t.faction).short + " — that is close enough.",
                  factionOf(t.faction).colour);
        } else if (near < t.space * 0.55 * U) {
          t.angry = true;
          gameSound("radiowarn");
          chatter(factionOf(t.faction).short + " — they told you once.",
                  "#ff8f77");
        }
      }
    }
    /* A freighter that does not like you runs rather than fights. */
    // A boss does not simply run from you; the queen has her own way.
    const fleeing = !armed && !t.boss && me.alive && !unseen && shipHostile(t) &&
                    near < 1800 * U;
    /* Shadowing sits off your shoulder rather than closing: near enough that
       you notice, far enough that it is not a threat yet. */
    const tailing = t.shadow && !t.angry && me.alive;

    /* The reserve. Only unarmed ships carry one — a patrol is not going to
       drift into your path out of thirst, and the ones this is about are the
       haulers. Burns while it is in trouble, refills while it is not, and at
       zero the ship stops being a ship and becomes a situation. */
    if (t.tank != null && t.tank >= 0) {
      /* **Not `pull > 0`.** That was true of any ship anywhere inside any
         gravity well's reach, which is a large fraction of the sector and most
         of it harmless — so ordinary haulers going about their day burned their
         reserve crossing a star's outskirts and stopped dead all over the
         sector. A drifting hauler is supposed to be evidence that something
         happened here; a hundred of them are evidence of a bug.

         Only a well that is actually beating the ship's engine counts now, which
         is the same test the player's own warning uses. */
      const dragged = pull > 0 && pull > t.speed * U * 0.6;
      const chased = t.hunted > 0 || fleeing || t.hit > 0 || dragged;
      t.tank += chased ? -dt : dt * 0.25;
      if (t.tank > t.tankFull) t.tank = t.tankFull;
      if (t.tank <= 0) {
        t.tank = 0;
        t.adrift = true;
        t.doom = rand(200, 320);
        t.mark = null; t.markKind = ""; t.angryAt = null;
      }
    }
    /* What it is actually trying to do, which is the whole of 6.1. You are
       only one of the answers — most of the time a ship out here is busy with
       somebody else, and the interesting frames are the ones where two of these
       wants are pointed at the same place. */
    /* Cargo somebody dumped, which outranks everything a pirate wants
       including you. It runs on a clock: forty seconds of going for it, and
       then it has either got there or decided it was a trick. */
    if (t.baitFor > 0) {
      t.baitFor -= dt;
      if (t.baitFor <= 0) { t.bait = null; t.baitFor = 0; }
    }
    const bait = t.bait && t.baitFor > 0 ? t.bait : null;
    const formation = formationFor(t, byId);
    /* A group keeps together: a follower that has fallen behind its slot
       opens up to catch it, and a leader that is angry takes its guns along. */
    if (formation && t.leader) {
      const gap = Math.hypot(formation.x - t.x, formation.y - t.y);
      if (gap > 500 && t.baseSpeed) t.speed = t.baseSpeed * 1.25;
      if (t.leader.angry && armed && !unseen) t.angry = true;
    }
    if (bait && Math.hypot(bait.x - t.x, bait.y - t.y) < 300) takeJetsam(t);
    /* And a decoy, which is a lie about where you are. Only to something that
       is already angry with you: a decoy does not make anybody angry, it makes
       somebody who already is point the wrong way. */
    const fake = t.angry && me.alive ? decoyFor(t.x, t.y) : null;
    const goal = (t.breakOff > 0 && t.fleeFrom)
                 ? { x: t.x + (t.x - t.fleeFrom.x), y: t.y + (t.y - t.fleeFrom.y) }
               : bait ? bait
               : (t.angry && fake) ? { x: fake.x, y: fake.y }
               : (t.angry && me.alive) ? { x: me.x, y: me.y }
               : fleeing ? { x: t.x + (t.x - me.x), y: t.y + (t.y - me.y) }
               : tailing ? { x: me.x - Math.cos(t.a) * 700 * U,
                             y: me.y - Math.sin(t.a) * 700 * U }
               : formation ? formation
               : wantOf(t, dt);
    /* Arrival is judged against where it was *going*, not against where the
       wells have pushed the aim — otherwise a station on the far side of a well
       can never be reached, because the dodge always holds the ship 200 units
       off the only point that counts as arriving. */
    /* `!(t.breakOff > 0)`, not `t.breakOff <= 0`. A ship that has never been
       hurt has no `breakOff` at all, and `undefined <= 0` is false — so the
       first version of this stopped *every* ship in the sector from ever
       arriving anywhere: no deliveries, no salvage taken, no routes walked.
       Asking the positive question is the only form that is safe on a field
       that may not exist. */
    /* ── what sort of goal it is ──────────────────────────────────────────
       Somewhere to *get to* is a place: a station, a wreck, the end of a
       route. Anything else moves. `chase` is a body the ship is going for, and
       `follow` is one whose pace it keeps while holding a point off it: a
       leader's slot, a client's shoulder, the spot behind you it is tailing.

       Only a place can be arrived at. This used to ask "am I within 220 of
       the goal" whatever the goal was, and on arriving the ship skipped its
       whole step: no engine, no guns. So anything chasing you stopped dead
       the moment it got close, and so did a pirate that caught its hauler
       and a ship running from you at close range. Ric: "they just freeze
       when too close to the player". */
    const running = !!((t.breakOff > 0 && t.fleeFrom) || fleeing);
    const isShip = o => !!o && surv.traffic.indexOf(o) >= 0;
    let chase = null, follow = null;
    if (!running && !bait) {
      if (t.angry && me.alive) chase = fake || me;
      else if (tailing) follow = me;
      else if (formation) {
        if (isShip(formation)) chase = formation;
        else follow = t.leader;
      } else if (t.markKind === "ship" && t.mark) {
        if (goal === t.mark) chase = t.mark;
        else follow = t.client || t.mark;
      }
    }
    /* When it last came for you, for game/music.js: an armed ship hunting you
       is a fight before the first round is fired. Ric, 2026-11-29: "i just
       got randomly attacked by pirates and no sound change ever. that sound
       change needs to happen before the first bullet happens". Read only by
       the music. */
    if (armed && chase && chase === (fake || me)) t.huntsYouAt = clock;
    const place = !running && !chase && !follow;
    /* A cache is solid now, so a scavenger can only get as close as its
       outline — arriving is measured from the edge of the thing, not its
       middle. */
    const reach = 220 + (t.markKind === "hulk" && t.mark ? t.mark.r || 0 : 0);
    if (place && Math.hypot(goal.x - t.x, goal.y - t.y) < reach) {
      arrived(t, goal);
      t.leg = -t.leg;
    }
    /* Three states get no dodge: angry, running from you, and *being hunted by
       somebody else*. The last was missing and it is the one that matters —
       a pirate on a hauler is the commonest reason a ship is somewhere it would
       not have chosen, and a hauler that kept calmly steering round the star
       while being shot at was a hauler that could never have the accident this
       rule exists for. */
    /* ── a watchdog ─────────────────────────────────────────────────────
       Anything that has not moved for eight seconds has got itself wedged —
       against a wall, against its own arrival radius, against a want it is
       already standing on — and the cheapest correct answer is to make it
       think again rather than to find every way that can happen. */
    /* Only while it is trying to get somewhere. A ship holding station on
       its leader, or sitting off your shoulder while you are parked, is
       standing still on purpose. */
    /* And a ship it has never looked at starts its count from here. Without
       that, `wasX` stayed unset, the distance moved read as nought every
       frame, and every ship in the sector was "stuck" for its first eight
       seconds of life. So each one threw a random swerve and turned its
       route round, eight seconds after it was born. */
    if (t.wasX === undefined) { t.wasX = t.x; t.wasY = t.y; }
    const moved2 = (t.x - t.wasX) ** 2 + (t.y - t.wasY) ** 2;
    if (moved2 > (4 * U) ** 2 || !place) { t.wasX = t.x; t.wasY = t.y; t.stuck = 0; }
    else {
      t.stuck = (t.stuck || 0) + dt;
      if (t.stuck > 8) {
        t.stuck = 0; t.wasX = t.x; t.wasY = t.y;
        t.mark = null; t.markKind = ""; t.think = 0;
        t.leg = -t.leg;
        t.a += (Math.random() - 0.5) * 2.2;
      }
    }

    /* An armed ship that has caught what it was chasing circles it at gun
       range rather than parking on top of it. Its guns fire any way it is
       facing, so the circle costs it nothing, and it is what a fight looks
       like from the outside: somebody going round somebody. Which way round
       is the ship's own, so a pack does not all orbit in step. */
    let orbit = null, move = null;
    /* A boss fights its own way. The queen has no guns, so "fighting" for her
       starts when somebody hurts her or her escorts turn on you. */
    const lordFoe = t.boss && !running
      ? (chase || (t.boss === "queen" && me.alive && !unseen &&
           (clock - (t.lastHit == null ? -99 : t.lastHit) < 25 ||
            surv.traffic.some(o => o.leadId === t.id && o.angry)) ? me : null))
      : null;
    // When it last fought you, for game/music.js: the boss music is for a
    // fight, not for its sky (Ric, 2026-11-29). Read only by the music.
    if (lordFoe === me) t.foughtYouAt = clock;
    if (lordFoe) {
      move = bossFight(t, lordFoe, Math.hypot(lordFoe.x - t.x, lordFoe.y - t.y), dt);
    } else if (chase && armed) {
      const stand = (360 + 60 * (shipSpec(t.hull).size || 1) * (t.scale || 1)) * U *
                    Math.min(1.1, 0.65 + 0.35 * skill);
      const cd = Math.hypot(chase.x - t.x, chase.y - t.y);
      if (skill >= 0.6) {
        move = dogfight(t, chase, cd, stand, dt);
        if (move.circle) orbit = move;
      } else if (cd < stand * 1.4) {
        const bearing = Math.atan2(t.y - chase.y, t.x - chase.x) +
                        ((t.phase || 0) > Math.PI ? 0.7 : -0.7);
        orbit = { x: chase.x + Math.cos(bearing) * stand,
                  y: chase.y + Math.sin(bearing) * stand };
      }
    }
    /* A ship keeping pace with somebody steers for a point a little ahead of
       its slot, not the slot itself. Aimed at the slot, a hull that turns
       slower than it closes overshoots, comes about, and spends its life
       looping round the spot it was meant to be holding. */
    const velOf = o => o === me ? [me.vx || 0, me.vy || 0]
      : [(o.vx || 0) + (o.dvx || 0), (o.vy || 0) + (o.dvy || 0)];
    let carrot = null;
    if (follow) {
      const v = velOf(follow);
      carrot = { x: goal.x + v[0] * 1.2, y: goal.y + v[1] * 1.2 };
    }
    let steer = move || orbit || carrot || goal;
    /* An ace in a fight does not fly a clean line. It jinks across the line
       to whatever it is fighting, on its own rhythm. */
    if (chase && armed && skill > 0.35 && !t.boss) {
      const across = Math.atan2(chase.y - t.y, chase.x - t.x) + Math.PI / 2;
      const jink = Math.sin(clock * 1.9 + (t.phase || 0) * 3) * 260 * U * (skill - 0.35);
      steer = { x: steer.x + Math.cos(across) * jink, y: steer.y + Math.sin(across) * jink };
    }
    let aim = steer;
    /* And they steer round *you*. Nothing out here made any attempt to avoid
       the player, so a freighter on a route that happens to cross where you are
       parked flew into you and kept flying into you. Anything not actively
       coming for you gives way — which is also what makes the ones that do not
       give way read as a threat. */
    /* Not while you are running silent: a ship that gives way to you has
       seen you, and the cloak is that nobody has (Ric, 2026-11-29: "the ais
       need to then fly around as if you arent there"). You are still solid —
       `trafficBump` — so one that flies into you finds out. */
    if (!t.angry && !unseen && me.alive && near < 900 * U) {
      const away = Math.atan2(t.y - me.y, t.x - me.x);
      const push = (900 * U - near) * 1.4;
      aim = { x: aim.x + Math.cos(away) * push,
              y: aim.y + Math.sin(away) * push };
    }
    /* Then the wells, last, so nothing after them can steer it back in. In
       every state, a fight included — see `wellSense`. */
    const well = wellSense(t, aim, skill,
      !!(t.angry || fleeing || t.breakOff > 0 || t.hunted > 0 || chase));
    aim = well;
    /* The bull does not charge through a well. A charge is the one thing a
       low-grip hull cannot steer out of once it has started, so a warlord with
       a well in the way goes back to hanging off and lines up another. */
    if (t.boss === "warlord" && t.fight && well.danger > 0.25 &&
        (t.fight.phase === "charge" || t.fight.phase === "overshoot")) {
      t.fight.phase = "hang"; t.fight.left = 2;
    }
    // A strafing boss's velocity is its steering, so the well bends that too.
    if (well.danger > 0 && move && move.v) {
      const top = MAX_SPEED * specOf(t).speed * U;
      const ex = well.x - t.x, ey = well.y - t.y, en = Math.hypot(ex, ey) || 1;
      const k = Math.min(1, well.danger * 1.5 + 0.2);
      move.v = [move.v[0] * (1 - k) + ex / en * top * k,
                move.v[1] * (1 - k) + ey / en * top * k];
    }
    const dx = aim.x - t.x, dy = aim.y - t.y;
    const d = Math.hypot(dx, dy) || 1;
    // A strafing boss points one way and flies another.
    // Unless a well has it: then it points where it is going.
    const want = move && move.face != null && well.danger < 0.5
      ? move.face : Math.atan2(dy, dx);
    let diff = want - t.a;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    const hullSpec = specOf(t);
    /* `TURN`, the same constant your own hull turns on — not the 1.4 this
       used to carry. That 1.4 predated hulls having their own turn numbers
       and survived the rewrite that put acceleration and drag on the shared
       ones, so the comment below claimed three numbers were shared while two
       of them were: a bot turned at 44% of your rate in the same hull, which
       is why a fast enemy could always be out-circled however good its hull
       was on paper. Measured before and after on six hulls. */
    /* And the turn falls off with speed the way yours does — `bite` is one on
       everything but the commuters. A hull that handled differently depending
       on who was holding it would undo the whole point of `samehull`. */
    const cruiseNow = MAX_SPEED * hullSpec.speed * U;
    const fastFrac = cruiseNow > 0
      ? Math.min(1, Math.hypot(t.vx || 0, t.vy || 0) / cruiseNow) : 0;
    const tBite = hullSpec.bite == null ? 1 : hullSpec.bite;
    const trafficTurn = TURN * hullSpec.turn * (1 - (1 - tBite) * fastFrac);
    t.a += Math.max(-trafficTurn * dt, Math.min(trafficTurn * dt, diff));

    /* ── a hull carries what it already had ────────────────────────────
       Everything out here used to move *exactly* along its nose at exactly
       its cruising speed: turn the heading and the whole velocity turned with
       it, in the same frame, with nothing left over. That is how an insect
       moves. It is why the sector read as a field of bugs rather than a lane
       of ships — you are the only thing in it that drifts, and the difference
       is visible in every corner anything takes.

       So the engine pushes along the nose and the velocity *chases* it. A
       ship coming about slides through the turn, carries its old heading for
       half a second, and settles onto the new one — which is the same
       arithmetic your own hull has always used, arrived at from the other
       direction.

       Acceleration, turn and drag now decide whether a hull feels like a barge
       or a wasp. Those are the same three numbers for the player and the bot;
       a different pilot no longer means different physics — and since the
       turn constant was brought into line, that sentence is true of all three
       rather than of two of them.

       One thing is still yours alone, and deliberately: `boost`, the
       allowance that lets you carry speed above your own ceiling after a
       gravity-well slingshot. Reading a well is a manoeuvre rather than a
       stat, and it is the one the sector rewards you for knowing. */
    const size = hullSpec.size || 1;
    /* The same drive facts the player buys: acceleration pushes along the
       nose, drag keeps the old heading alive through a turn, and speed is the
       ceiling. A Jackal in somebody else's hands therefore handles like the
       Jackal in the hangar rather than like a generic role with its outline. */
    if (t.vx === undefined) { t.vx = 0; t.vy = 0; }
    /* The drive winds up for them too. `spool` is nought on everything but
       the commuters and the haulers, so every other hull out there gets full
       thrust on the first frame exactly as before — and a commuter pulling
       away from a station takes as long about it in somebody else's hands as
       it does in yours. */
    if (hullSpec.spool > 0) {
      t.spun = Math.min(1, (t.spun || 0) + dt / hullSpec.spool);
    } else t.spun = 1;
    const wind = hullSpec.spool > 0 ? t.spun : 1;
    // Not for a boss that strafes: its drive is steered, not behind it.
    if (!(move && move.v)) {
      t.vx += Math.cos(t.a) * THRUST * hullSpec.accel * wind * U * dt;
      t.vy += Math.sin(t.a) * THRUST * hullSpec.accel * wind * U * dt;
    }
    /* ── the engine against the well ─────────────────────────────────────
       The drift (`trafficDrift`) is gravity's velocity, kept apart from the
       engine's, and nothing the engine did ever touched it: a hull pointed
       straight out of a well still had the drift growing under it, capped
       above its own top speed, so a ship that stayed in a reach long enough
       went in whatever it did. The drive pointed against the drift takes it
       off now, as fast as the drive can push — so a well out-pulls a hull
       exactly where the pull is more than its drive, and nowhere else, which
       is the rule your own ship has always flown by. */
    if (t.dvx || t.dvy) {
      let hx = Math.cos(t.a), hy = Math.sin(t.a);
      if (move && move.v) {
        const mv = Math.hypot(move.v[0], move.v[1]);
        if (mv > 1) { hx = move.v[0] / mv; hy = move.v[1] / mv; }
      }
      const against = -(hx * t.dvx + hy * t.dvy);
      if (against > 0) {
        const cut = Math.min(against, THRUST * hullSpec.accel * wind * U * dt);
        t.dvx += hx * cut; t.dvy += hy * cut;
      }
    }
    const hullDamp = Math.exp(-hullSpec.drag * dt);
    t.vx *= hullDamp; t.vy *= hullDamp;
    /* ── the throttle ────────────────────────────────────────────────────
       Every ship out here flew flat out at its cruising speed, all the time,
       until something stopped it. Ric: bots "should be able to choose to go
       slower than their controls". So each one picks a speed for what it is
       doing, and its drive holds it there:

         a place      eases off on the way in, and comes up to a dock slowly
         following    the pace of whoever it follows, plus enough to close
                      the gap, so a wing holds formation instead of
                      overshooting and a tail sits where it means to
         circling     no slower than what it is circling, or it falls behind
         otherwise    its cruising speed, as before

       The engine keeps pushing along the nose either way, because that push
       is what swings the velocity round in a turn. What changes is that
       anything over the chosen speed is taken off by the same drive running
       backwards, at the rate that drive can actually manage. */
    /* In a fight or a chase, a good pilot pushes the hull. A novice flies
       everything at its cruising speed. */
    const pushed = MAX_SPEED * hullSpec.speed * Math.min(1, 0.72 + 0.28 * skill);
    // A ship with no cruising speed is not under way, and is not pushed.
    // And climbing out of a well is flat out too.
    const climbing = well.danger > 0.15;
    let cruise = ((chase || running || climbing) && t.speed > 0
      ? Math.max(t.speed, pushed) : t.speed) * U;
    if (t.dash > 0) cruise *= 2.1;
    const cap = follow ? cruise * 1.15 : cruise;
    const brake = THRUST * hullSpec.accel * U * 2;
    let pace = cruise;
    if (place) {
      const left = Math.max(0, Math.hypot(goal.x - t.x, goal.y - t.y) - 160);
      /* A comfortable braking rate rather than everything the drive has:
         nobody docks at full retro. */
      const ease = Math.min(brake * 0.25, 90 * U);
      pace = Math.min(cruise, Math.max(60 * U, Math.sqrt(2 * ease * left)));
    } else if (follow) {
      /* Its leader's speed, plus or minus however far it is behind or ahead
         of its slot *along the way they are going*. Sideways is the
         steering's job. */
      const v = velOf(follow), lv = Math.hypot(v[0], v[1]);
      const gx = goal.x - t.x, gy = goal.y - t.y;
      const along = lv > 1 ? (gx * v[0] + gy * v[1]) / lv : Math.hypot(gx, gy);
      // Well out of position, it simply hurries back.
      pace = Math.hypot(gx, gy) > 260 ? cap
           : Math.max(lv * 0.5, Math.min(cap, lv + along * 0.6));
    } else if (orbit) {
      const v = velOf(chase);
      pace = Math.min(cruise, Math.max(Math.hypot(v[0], v[1]), cruise * 0.55));
    } else if (move) {
      pace = move.pace != null ? Math.min(cruise, move.pace) : cruise;
    }
    /* Climbing out is flat out — unless it is still sliding in. Then it
       kills the speed first while its nose comes round, because a hull that
       turns slower than it falls (the warlord) cannot steer out of a dive. */
    if (climbing) pace = well.fall > 0.3 ? cruise * 0.35 : cruise;
    t.pace = pace;
    /* A strafing boss's drive is not behind it: its velocity goes where the
       fight wants it, whichever way the hull is pointing. */
    if (move && move.v) {
      const k = Math.min(1, 5 * dt);
      t.vx += (move.v[0] - t.vx) * k;
      t.vy += (move.v[1] - t.vy) * k;
    }
    const engineSpeed = Math.hypot(t.vx, t.vy);
    if (engineSpeed > pace && !(move && move.v)) {
      const k = Math.min(cap, Math.max(pace, engineSpeed - brake * dt)) / engineSpeed;
      t.vx *= k; t.vy *= k;
    }
    t.x += t.vx * dt;
    t.y += t.vy * dt;
    /* A world and a dead hull are solid to everybody, not only to you. And
       the velocity goes with the push: a ship now *has* one, so without this
       it keeps driving into the surface it was just moved off and grinds
       along it until the eight-second watchdog notices. */
    if (solidBounce(t, hullR(t))) bounceOff(t, 1.3);

    if (trafficBump(t, i, me, near)) continue;

    if (trafficFire(t, dt, me, armed, fake, skill)) continue;
  }
}

/* ── hull against hull, out there ──────────────────────────────────────────
   Ric: "make it so bots that are friendly with each other can run into each
   other". Nothing out here could touch anything else: a convoy's escort flew
   straight through its hauler, a wing sat inside itself, and two ships on
   the same lane passed through each other like light. You were the only
   solid ship in the sector.

   So every pair is asked. Overlapping, they are pushed apart by mass (a Kite
   does not move a Gantry, the same `shoveShare` your own hull uses) and the
   part of their velocities that was closing is traded off, with a little
   lost. Friends just bump. Enemies meeting hard, at a closing speed that
   would hurt you, take a point each; a warlord's ram takes two off whatever
   it hits and nothing off itself. Only ships within a hull or two of each
   other are measured, so the cost stays small. */
function trafficBumps() {
  const list = surv.traffic;
  // Each hull's circle once, not once per pair.
  const rs = list.map(hullR);
  for (let i = 0; i < list.length; i++) {
    const a = list[i];
    const ra = rs[i];
    for (let j = i + 1; j < list.length; j++) {
      const b = list[j];
      const min = ra + rs[j];
      const dx = b.x - a.x;
      if (dx > min || dx < -min) continue;
      const dy = b.y - a.y;
      if (dy > min || dy < -min) continue;
      let d = Math.hypot(dx, dy);
      if (d >= min) continue;
      let nx = dx / (d || 1), ny = dy / (d || 1);
      if (d < 0.001) { nx = 1; ny = 0; d = 0; }
      const sa = specOf(a), sb = specOf(b);
      const ma = hullMass(sa) * (a.scale || 1) ** 2, mb = hullMass(sb) * (b.scale || 1) ** 2;
      const wa = mb / (ma + mb), wb = ma / (ma + mb);
      const over = min - d;
      a.x -= nx * over * wa; a.y -= ny * over * wa;
      b.x += nx * over * wb; b.y += ny * over * wb;
      const avx = a.vx || 0, avy = a.vy || 0, bvx = b.vx || 0, bvy = b.vy || 0;
      const closing = (avx - bvx) * nx + (avy - bvy) * ny;
      if (closing <= 0) continue;
      // Trade the closing part, by mass, and lose a fifth of it.
      const j2 = closing * 1.6;
      a.vx = avx - nx * j2 * wa; a.vy = avy - ny * j2 * wa;
      b.vx = bvx + nx * j2 * wb; b.vy = bvy + ny * j2 * wb;
      if (closing < 120 * U) continue;
      const foes = atWar(a.faction, b.faction) || a.angryAt === b || b.angryAt === a;
      for (const [hit, by] of [[a, b], [b, a]]) {
        if (hit.bumped > 0) continue;
        if (by.boss === "warlord") {
          hit.bumped = 0.8; takeHit(hit, 2); hurtBySomebody(hit, by);
        } else if (foes && !hit.boss) {
          hit.bumped = 0.8; takeHit(hit, 1); hurtBySomebody(hit, by);
        }
      }
    }
  }
  for (let i = list.length - 1; i >= 0; i--) {
    if (list[i].hp <= 0) killTraffic(i, false);
  }
}

/* ── gravity, for everybody ───────────────────────────────────────────────
   "Gravity affects everyone" was true of every object in the game that had a
   velocity — the player, rocks, bullets, salvage, debris — and traffic was the
   one class that did not have one. A ship out here flies on a heading and a
   speed, so a hauler could cross a supermassive well's reach on a dead straight
   line while you were fighting the same well two hundred units away. The rule
   was universal in the code and not in the sky, which is the worst of both.

   So they carry a drift: a velocity nothing but gravity ever writes, added to
   wherever the engine was taking them, and bled off once they are clear. A ship
   under power out-flies a shallow pull and cannot out-fly a deep one — the same
   arithmetic the warning already does for you, with the same answer. */
/* 1.5, not 0.6. At 0.6 a ship that came out of a deep well still had half
   its banked drift three seconds later, and flew off at its cruise plus
   that — twice its own top speed on a slow hull, measured. */
const DRIFT_BLEED = 1.5;         // per second, once clear of every well
function trafficDrift(t, dt) {
  let pull = 0;
  t.dvx = t.dvx || 0; t.dvy = t.dvy || 0;
  for (const h of hazards) {
    if (!hazardActive(h)) continue;
    const dx = h.x - t.x, dy = h.y - t.y;
    const d2 = dx * dx + dy * dy;
    if (d2 > h.reach * h.reach) continue;
    const d = Math.sqrt(d2) || 0.001;
    const a = h.mass / (d2 + h.soft * h.soft);
    t.dvx += (dx / d) * a * dt;
    t.dvy += (dy / d) * a * dt;
    pull += a;
  }
  if (!pull) {
    // Clear of it: it gets back on course rather than coasting off into the
    // dark for the rest of the run on gravity it met ten minutes ago.
    const k = Math.max(0, 1 - DRIFT_BLEED * dt);
    t.dvx *= k; t.dvy *= k;
  }
  /* **Capped at a little over what the hull can fly.** The drift is gravity
     summed over time, and nothing ever limited it: a ship crossing the deep
     middle of a sun on its engine sat in the steepest pull there is for as
     long as it took to fly through, banked all of it, and came out the far
     side going several times faster than its hull can go — then coasted off
     at that speed for seconds. That is the "ships go extremely fast after
     going into a sun" Ric saw (2026-09-25). A well can still out-pull any
     drive, because the cap is above cruise; it just cannot hand out speed
     no hull has. The slingshot is yours alone — see `boost`. */
  const cruise = MAX_SPEED * (specOf(t).speed || 1) * U;
  const most = cruise * 1.3;
  const dv = Math.hypot(t.dvx, t.dvy);
  if (dv > most) { t.dvx *= most / dv; t.dvy *= most / dv; }
  t.x += t.dvx * dt;
  t.y += t.dvy * dt;
  return pull;
}

/* ── reading a well ───────────────────────────────────────────────────────
   Ric, 2026-11-29: "the bosses fly into suns and black holes too easily we
   need a big upgrade on the ai thats flying the ships".

   What was here was a push away from any well whose reach a ship was inside,
   and it was switched off for anything angry, running or hunted — on the
   argument that a ship in a fight has no attention to spare, so a chase past
   a star is how one dies. A boss is *always* in a fight once it has seen you,
   so a boss never looked at a well at all, and the fight it flies (runs,
   charges, broadsides, strafes) went straight through whatever was in the
   way. And a push is the wrong shape anyway: it shoves sideways at the goal,
   so a ship whose goal sat on the far side of a star flew at the star and was
   pushed back, and came at it again.

   A pilot does three things now, every frame, in every state:

     the line     works out how close it can go and still climb out. That is
                  the radius where the well's pull reaches 70% of what *its*
                  drive can push (`wellLine`) — a heavy freighter's line is
                  wider than a racer's — or a couple of kill radii, whichever
                  is further. Past the reach there is no pull, so no further.
     the goal     anything it wants that is inside the line, it wants at the
                  line instead. A raider chasing you past a sun holds at the
                  rim and waits; it does not follow you in.
     the path     reads where its own momentum is carrying it a second or
                  three ahead, gravity included. If that line crosses the line
                  round a well, or it is already inside, it turns: round the
                  well on the side the goal is on (or the side it is already
                  sliding round — skimming a well keeps the speed), out of it
                  the deeper it is, at full burn, and steering against its own
                  fall rather than at a point.

   Skill is how far ahead it reads and how wide a margin it leaves. An ace
   and every boss see three seconds out and leave room; a green pilot sees
   one and cuts it fine, and one with its mind on a fight reads it worse
   still — so a novice in a chase past a star can still be the accident the
   old comment was about. It is just not the boss any more.

   The other half is in the drive (`surveyTraffic`, "the engine against the
   well"): a ship's gravity drift used to be a velocity its engine could not
   touch, so any hull that lingered inside a reach long enough was pulled in
   whatever it did. Now the drive pointed away from the drift takes it off at
   the rate the drive can manage, which is the arithmetic your own hull has
   always had. */
const WELL_GRIP = 0.7;        // a pull past this share of its drive: the line

function wellLine(t, h, care) {
  const drive = THRUST * (specOf(t).accel || 1) * U;
  const noWay = Math.sqrt(Math.max(0, h.mass / (WELL_GRIP * drive) - h.soft * h.soft));
  const hr = hullR(t);
  const line = Math.max(h.kill * (1.6 + 0.9 * care) + hr * 2,
                        noWay * (1.05 + 0.3 * care) + hr);
  return Math.min(line, h.reach);
}

function wellSense(t, goal, skill, distracted) {
  // How well it is reading the sky. A boss always is.
  const care = t.boss ? 1.2 : Math.min(1.2, skill * (distracted ? 0.7 : 1));
  const vx = (t.vx || 0) + (t.dvx || 0), vy = (t.vy || 0) + (t.dvy || 0);
  const sp = Math.hypot(vx, vy);
  /* A hull that is slow to come about has to see further and leave more
     room: the warlord's bull charge, fast and with almost no grip, was the
     one fight the first version of this still lost to a sun (3 of 90 bouts,
     all warlords). Its turning circle at the speed it is doing goes on the
     line, and the time it takes to come half round goes on the look. */
  const turnRate = TURN * (specOf(t).turn || 1);
  const look = 0.9 + 2.2 * Math.min(1, care) + Math.min(1.5, 1.2 / turnRate);
  const swing = sp / turnRate * 0.6;
  let gx = goal.x, gy = goal.y;
  let worst = 0, pick = null, block = null, blockD = Infinity;
  for (const h of hazards) {
    if (!hazardActive(h)) continue;
    const px = t.x - h.x, py = t.y - h.y;
    const d = Math.hypot(px, py) || 0.001;
    if (d > h.reach + sp * look + 400 * U) continue;
    const line = Math.min(h.reach, wellLine(t, h, care) + Math.min(h.reach * 0.4, swing));
    // The goal, kept outside the line.
    const qx = gx - h.x, qy = gy - h.y, qd = Math.hypot(qx, qy) || 0.001;
    if (qd < line * 1.08) { gx = h.x + qx / qd * line * 1.08; gy = h.y + qy / qd * line * 1.08; }
    // Where its momentum takes it, bent a little by the pull.
    let tc = sp > 1 ? -(px * vx + py * vy) / (sp * sp) : 0;
    tc = Math.max(0, Math.min(look, tc));
    const pull = h.mass / (d * d + h.soft * h.soft);
    const dmin = Math.max(0, Math.hypot(px + vx * tc, py + vy * tc) - 0.5 * pull * tc * tc);
    const span = Math.max(1, line - h.kill);
    const now = d < line ? (line - d) / span : 0;
    const soon = dmin < line ? (line - dmin) / span * (1 - 0.6 * tc / look) : 0;
    const danger = Math.min(1, Math.max(now, soon));
    if (danger > worst) { worst = danger; pick = { h, d, px, py, line }; }
    // And whether the straight way to the goal goes through it.
    if (d > line) {
      const ux = gx - t.x, uy = gy - t.y, uu = ux * ux + uy * uy;
      const s = uu > 0 ? Math.max(0, Math.min(1, -(px * ux + py * uy) / uu)) : 0;
      if (Math.hypot(px + ux * s, py + uy * s) < line && d < blockD) {
        blockD = d; block = { h, d, px, py, line };
      }
    }
  }
  const tx = gx - t.x, ty = gy - t.y, td = Math.hypot(tx, ty) || 1;
  // Round the well, on the goal's side unless it is already sliding round.
  const sideOf = w => {
    const ox = w.px / w.d, oy = w.py / w.d;
    const slide = -oy * vx + ox * vy;
    const side = Math.abs(slide) > 80 * U ? Math.sign(slide)
               : (Math.sign(ox * ty - oy * tx) || 1);
    return { ox, oy, side };
  };
  if (!pick) {
    if (!block) return { x: gx, y: gy, danger: 0 };
    // Clear of it, but the way there is not: fly for the edge of the line.
    const { ox, oy, side } = sideOf(block);
    const into = Math.atan2(-oy, -ox) - side * Math.asin(Math.min(1, block.line * 1.1 / block.d));
    const far = Math.max(600 * U, Math.min(td, 2000 * U));
    return { x: t.x + Math.cos(into) * far, y: t.y + Math.sin(into) * far, danger: 0 };
  }
  const { ox, oy, side } = sideOf(pick);
  // Deeper in, more straight out; on the edge, mostly round.
  const fall = -(ox * vx + oy * vy);              // how fast it is falling in
  const w = Math.min(1, 0.2 + worst * 1.1 + Math.max(0, fall) / Math.max(1, sp + 200 * U) * 0.6);
  let dx = ox * w + (-oy * side) * (1 - w), dy = oy * w + (ox * side) * (1 - w);
  /* Steer against the velocity it has, not just at a heading: what it wants
     is to be *going* that way, and a ship sliding in has to point further out
     than the way it means to go. */
  const cruise = MAX_SPEED * (specOf(t).speed || 1) * U;
  const k = 0.35 + 0.35 * Math.min(1, care);
  dx = dx * cruise - vx * k; dy = dy * cruise - vy * k;
  let n = Math.hypot(dx, dy) || 1;
  dx /= n; dy /= n;
  // Blended with where it was going, by how much trouble it is in.
  const b = Math.min(1, worst * 1.6 + 0.25);
  dx = tx / td * (1 - b) + dx * b; dy = ty / td * (1 - b) + dy * b;
  n = Math.hypot(dx, dy) || 1;
  return { x: t.x + dx / n * 1000 * U, y: t.y + dy / n * 1000 * U, danger: worst,
           ox, oy, fall: sp > 1 ? fall / sp : 0 };
}

/* ── a want, turned into somewhere to be ──────────────────────────────────
   One function, one answer per role, and none of them is longer than a few
   lines — that is the point of wants over behaviour. Everything re-picks its
   target on a slow clock rather than every frame, so a pirate does not
   dither between two haulers and a scavenger does not turn round the moment
   something closer appears. */
/* Whether a ship will put in at a station. Nobody docks under the flag of the
   power they are at war with: a hauler does not deliver to the enemy, a ship
   running for its life does not run into the enemy's yard, and a patrol has
   no business keeping the peace at somebody else's. */
const dockableBy = (st, faction) =>
  !(st.faction && st.faction !== "free" && atWar(faction, st.faction));
const ownDock = (st, faction) => !!st.faction && st.faction === faction;

/* Off its client's shoulder: its own convoy slot if it has one, and
   otherwise a length behind. */
function guardSpot(t) {
  const c = t.client;
  const sl = t.slot || { back: 260 * U, side: 0 };
  const ca = Math.cos(c.a), sa = Math.sin(c.a);
  return { x: c.x - ca * sl.back - sa * sl.side,
           y: c.y - sa * sl.back + ca * sl.side };
}

function wantOf(t, dt) {
  t.think = (t.think || 0) - dt;
  const spec = ROLES[t.role || t.kind] || ROLES.freight;

  // A hauler you took on (jobs.js) goes where it said it would.
  if (t.jobTo) { t.mark = t.jobTo; t.markKind = "station"; return t.jobTo; }

  /* Whatever it decided last time, while that thing still exists. A target
     that has been destroyed drops the want back to the route. */
  if (t.mark && t.markKind) {
    const live = t.markKind === "ship" ? surv.traffic.indexOf(t.mark) >= 0
               : t.markKind === "hulk" ? surv.hulks.indexOf(t.mark) >= 0
               : true;
    if (!live) { t.mark = null; t.markKind = ""; t.think = 0; }
  }
  /* An escort's mark is its client, but where it wants to *be* is off the
     client's shoulder. Handing back the client itself on every frame after
     the first made the escort chase its own client, and circle it at gun
     range like something that meant it harm. */
  /* A boss keeps to its own sky. Whatever it wants, it does not follow it
     out of the disc. */
  if (t.lair && Math.hypot(t.x - t.lair.x, t.y - t.lair.y) > t.lair.r * 0.6) {
    t.mark = null; t.markKind = "";
    return { x: t.lair.x, y: t.lair.y };
  }
  if (t.think > 0 && t.mark) {
    return t.markKind === "ship" && t.mark === t.client ? guardSpot(t) : t.mark;
  }

  t.think = 1.4 + Math.random() * 1.6;

  switch (spec.want) {
    case "deliver": {
      /* A station, and it prefers one that is short of what it is carrying —
         which is the join between 6.1 and 6.2. A hauler is not wandering; it is
         taking iron to the place that wants iron. */
      let best = null, score = -1;
      for (const st of surv.stations) {
        const d = Math.hypot(st.x - t.x, st.y - t.y);
        /* Not the dock it has just left. This was "not anything within 400",
           which is also every station a hauler is coming in to: at 400 out it
           lost interest in the station it was docking at, turned away, came
           back in range, and turned back. Haulers circled stations at 400
           for good. */
        if (st === t.lastDock || !dockableBy(st, t.faction)) continue;
        // Its own side's docks first, all else being close.
        let s2 = 1 / (1 + d / 9000) + (ownDock(st, t.faction) ? 0.35 : 0);
        for (const key of t.cargo) s2 += shortageOf(st, key) * 1.6;
        if (s2 > score) { score = s2; best = st; }
      }
      if (best) { t.mark = best; t.markKind = "station"; return best; }
      break;
    }
    case "rob": {
      /* The loaded one. A pirate that took the nearest ship regardless of what
         it had would be an enemy with a flight path; wanting the *cargo* is
         what makes a laden hauler a worse place to be than an empty one. */
      let best = null, score = 0;
      for (const o of surv.traffic) {
        if (o === t || o.faction === "pirate") continue;
        if (ROLES[o.role || o.kind] && ROLES[o.role || o.kind].armed) continue;
        const d = Math.hypot(o.x - t.x, o.y - t.y);
        if (d > 5200 * U) continue;
        const worth = o.cargo.reduce((a, k) => a + matSpec(k).value, 0) + 1;
        const s2 = worth / (1 + d / 1400);
        if (s2 > score) { score = s2; best = o; }
      }
      if (best) {
        t.mark = best; t.markKind = "ship";
        best.hunted = 2.5;            // and it knows about it
        return best;
      }
      /* No ship worth the trouble. A pirate with nothing to rob will still
         take what is lying about — which is how the thing you died holding
         becomes something somebody else is flying towards, and why you come
         back for it rather than at your leisure. */
      const spoil = lootNear(t, 4200 * U);
      if (spoil) { t.mark = spoil.it; t.markKind = spoil.kind; return spoil.it; }
      break;
    }
    case "guard": {
      /* Its client: the nearest unarmed ship of its own flag. An escort with
         nobody to escort goes back to walking its line, which is what an escort
         with nobody to escort would do. */
      /* The hauler it came out with, first. Nearest of its own flag only
         when it has no convoy, or the convoy is gone: an escort that swapped
         to whichever hauler happened to pass nearer left its own unguarded. */
      const lead = t.leader && surv.traffic.indexOf(t.leader) >= 0 &&
                   ROLES[t.leader.role || t.leader.kind] &&
                   !ROLES[t.leader.role || t.leader.kind].armed ? t.leader : null;
      let best = lead, bd = 6000 * U;
      if (!best) {
        for (const o of surv.traffic) {
          if (o === t || o.faction !== t.faction) continue;
          const r = ROLES[o.role || o.kind];
          if (!r || r.armed) continue;
          const d = Math.hypot(o.x - t.x, o.y - t.y);
          if (d < bd) { bd = d; best = o; }
        }
      }
      if (best) {
        t.mark = best; t.markKind = "ship";
        t.client = best;
        return guardSpot(t);
      }
      break;
    }
    case "police": {
      /* Trouble. A pirate in the open first, then anything being hunted, then
         the station with the deepest shortage — because a station nobody can
         supply is where trouble is going to be. */
      let pirate = null, pd = 7000 * U;
      for (const o of surv.traffic) {
        if (o.faction !== "pirate") continue;
        const d = Math.hypot(o.x - t.x, o.y - t.y);
        if (d < pd) { pd = d; pirate = o; }
      }
      if (pirate) {
        t.mark = pirate; t.markKind = "ship";
        t.angryAt = pirate;
        return pirate;
      }
      let worst = null, worstShort = 0.45;
      for (const st of surv.stations) {
        // Its own side's stations, and the unflagged ones nobody else watches.
        if (st.faction && st.faction !== "free" && st.faction !== t.faction) continue;
        const m = marketOf(st);
        if (!m) continue;
        const s2 = Math.max(...Object.keys(m.want).map(k => m.want[k]), 0);
        if (s2 > worstShort) { worstShort = s2; worst = st; }
      }
      if (worst) { t.mark = worst; t.markKind = "station"; return worst; }
      break;
    }
    case "salvage": {
      /* Wreckage — and yes, the same wreckage you were going to strip. A
         scavenger racing you to a hulk is competition that nobody had to write
         as competition. */
      let best = null, bd = 6000 * U;
      for (const h of surv.hulks) {
        const d = Math.hypot(h.x - t.x, h.y - t.y);
        if (d < bd) { bd = d; best = h; }
      }
      /* And anything simply lying there, which after you die is your hold.
         Compared against the hulk rather than checked after it: a scavenger
         that flew past your spilled cargo to reach a wreck further away is a
         scavenger following a priority list, and the point of these is that
         they follow distance and worth. */
      const loot = lootNear(t, bd);
      if (loot) { t.mark = loot.it; t.markKind = loot.kind; return loot.it; }
      if (best) { t.mark = best; t.markKind = "hulk"; return best; }
      break;
    }
    case "survive": {
      // Anywhere that is not here, preferring a station that is not the enemy's.
      let best = null, bd = Infinity;
      for (const st of surv.stations) {
        if (!dockableBy(st, t.faction)) continue;
        const d = Math.hypot(st.x - t.x, st.y - t.y);
        if (d < bd) { bd = d; best = st; }
      }
      if (best) { t.mark = best; t.markKind = "station"; return best; }
      break;
    }
  }
  // Nothing to want: walk the line it was born with.
  t.mark = null; t.markKind = "";
  return t.leg > 0 ? t.to : t.from;
}

/* ── what is lying about ──────────────────────────────────────────────────
   The nearest loose thing a ship could simply fly over and keep: something
   you dropped, or a mote of salvage nobody has swept up.

   Deliberately *not* the manifest's parts, and not P4's scattered ones. Those
   sit at sites the sector regenerates, so "taking" one would either do
   nothing or make a run unfinishable depending on which way it was written,
   and neither is a fight anybody wants to have with a pirate. What is on the
   floor is what somebody already lost hold of. */
function lootNear(t, reach) {
  let best = null, bd = reach;
  for (const d of surv.dropped) {
    const dd = Math.hypot(d.x - t.x, d.y - t.y);
    if (dd < bd) { bd = dd; best = { kind: "drop", it: d }; }
  }
  /* Motes are worth less and there are far more of them, so they only win
     when they are properly closer — otherwise a scavenger spends its life
     hoovering crumbs beside the thing you actually wanted back. */
  for (const m of surv.motes) {
    const dd = Math.hypot(m.x - t.x, m.y - t.y);
    if (dd < bd * 0.55) { bd = dd; best = { kind: "mote", it: m }; }
  }
  return best;
}

/* Getting there. Most wants are satisfied by arriving, and what arriving *does*
   is where the economy hears about any of it. */
function arrived(t, goal) {
  // Its arrival is the job's to notice (`jobsTick`), before it unloads.
  if (t.jobTo) return;
  const spec = ROLES[t.role || t.kind] || ROLES.freight;
  /* Docked with an empty hold: it loads, and so does its convoy, and the
     next want is somewhere else. Haulers only ever had what they were born
     with, so every hauler that had delivered once flew empty from then on,
     and after a while a sector's lanes were full of ships not worth robbing. */
  if (spec.want === "deliver" && t.markKind === "station" && !t.cargo.length) {
    const dock = t.mark;
    for (const o of surv.traffic) {
      if (o !== t && o.leadId !== t.id) continue;
      if (!o.cargo.length && !(ROLES[o.role || o.kind] || {}).armed) {
        o.cargo = trafficCargo(o.role || o.kind, depthAt(dock.x, dock.y), Math.random);
      }
      o.lastDock = dock;
    }
    t.think = 0;
    return;
  }
  if (spec.want === "deliver" && t.markKind === "station" && t.cargo.length) {
    /* A convoy got through. Whatever it was carrying, this station is that much
       less short of — which is 6.2's good news, and the only way a shortage
       ever eases apart from time. */
    for (const key of t.cargo) moveMarket(t.mark, key, -0.3);
    livingConvoy(t, false);
    t.cargo = [];
    t.lastDock = t.mark;
    t.delivered = (t.delivered || 0) + 1;
    // Written down, not announced: a shortage easing somewhere is a fact about
    // a price, and a price is something you look up rather than something that
    // should interrupt you.
    chatter(factionOf(t.faction).short + " convoy unloading.", NEBULA, false);
    t.think = 0;
    saveSurveyBook();
  }
  /* It takes it. Both roles, one piece of code, because "a pirate took it"
     and "a scavenger took it" are the same event with a different flag on
     it — and said out loud by name, because the whole weight of this is you
     hearing what you have just lost while you are still flying back for it. */
  if (t.markKind === "drop") {
    const i = surv.dropped.indexOf(t.mark);
    if (i >= 0) {
      const d = surv.dropped[i];
      burst(d.x, d.y, "#ff8f77", 14, 210 * U);
      gameSound("stolen", d.x, d.y);
      surv.dropped.splice(i, 1);
      surv.known.delete(knownId("part", d.x, d.y));
      chatter((t.faction === "pirate" ? "A pirate has taken your "
                                      : "A scavenger has taken your ") +
              (d.name || "cargo") + ".", "#ff8f77", t);
      saveSurveyBook();
    }
    t.mark = null; t.markKind = ""; t.think = 0;
  }
  if (t.markKind === "mote") {
    const i = surv.motes.indexOf(t.mark);
    if (i >= 0) { surv.motes.splice(i, 1); }
    t.mark = null; t.markKind = ""; t.think = 0;
  }
  if (spec.want === "salvage" && t.markKind === "hulk") {
    // It takes the wreck. You were too slow.
    const i = surv.hulks.indexOf(t.mark);
    if (i >= 0) {
      burst(t.mark.x, t.mark.y, WRECK, 12, 200 * U);
      gameSound("rock", t.mark.x, t.mark.y);
      if (t.mark.id) surv.stripped.add(t.mark.id);
      surv.hulks.splice(i, 1);
      dropEchoAt(t.mark.x, t.mark.y);
      chatter("A scavenger got to that one first.", "#ff8f77", t);
    }
    t.mark = null; t.markKind = ""; t.think = 0;
  }
}

/* Destroyed, by you or by somebody else. What it was carrying ends up on the
   floor either way — which is what makes robbing one a thing you can do, and
   failing to save one a thing that costs somebody else rather than you. */
/* Somebody has hit this ship. Two things follow, and neither of them used to.

   It **turns on whoever did it** — an armed ship that is being shot at has a
   more urgent problem than whatever it was doing, and until now the only
   thing in the sector that could earn a ship's attention was the player.

   And it **values its own life**. Below a third of its hull it breaks off and
   runs, whoever it was fighting, for long enough to get clear. A raider that
   presses a losing attack to the death is not a raider, it is a torpedo —
   and the sector reads completely differently when the thing chasing you can
   decide it has had enough. */
const BREAK_OFF = 9;              // seconds of running, once it has had enough
function hurtBySomebody(t, by) {
  if (!t) return;
  const armed = ROLES[t.role || t.kind] && ROLES[t.role || t.kind].armed;
  /* Only at an enemy. A round from its own side, or from anybody it is not
     at war with, was a stray, and a stray is not a declaration of war. It
     used to be: a third of the patrols in a busy sector ended up fighting
     their own wingmates after one of them clipped another, and the fight
     spread, because every hit it landed back was a stray the other way.
     Somebody who is actually coming for it is an enemy whatever its flag. */
  const foe = by && (atWar(t.faction, by.faction) || by.angryAt === t ||
                     (by.markKind === "ship" && by.mark === t));
  if (by && by !== t && surv.traffic.indexOf(by) >= 0 && armed && foe) {
    t.angryAt = by;
    t.mark = by; t.markKind = "ship"; t.think = 3;
    t.angry = false;              // it has a nearer enemy than you now
  }
  /* When it has had enough. A novice fights to a fifth of its hull; an ace
     leaves at close to half, while it still has a ship to come back in. A
     boss does not leave at all. */
  const nerve = 0.2 + 0.25 * Math.min(1, pilotSkill(t));
  if ((!t.boss || t.boss === "queen") && t.maxHp && t.hp > 0 &&
      t.hp <= t.maxHp * nerve) {
    if (!(t.breakOff > 0)) gameSound("retreat", t.x, t.y, (specOf(t).size || 1) * (t.scale || 1));
    t.breakOff = BREAK_OFF;
    t.fleeFrom = by && by !== t
      ? { x: by.x, y: by.y }
      : { x: ships[0].x, y: ships[0].y };
  }
}

/* How big a ship out here is, to a round, a rock or another hull: the
   circle its own outline makes, the same one that stops yours. It was a flat
   22 units a size, which is three times the drawn hull of a Lance, so rounds
   hit empty space beside the small ships and a Needle was a barn door. */
/* A round, a blast or a jaw landing on somebody else's ship. One place, so a
   shield (the Admiral's) is a shield against everything, and a queen knows
   when she was last touched. Returns what got through. */
function takeHit(t, dmg) {
  if (t.shield > 0) {
    const soak = Math.min(t.shield, dmg);
    t.shield -= soak; dmg -= soak;
    t.shieldFlash = 0.25;
  }
  t.hp -= dmg;
  t.hit = 0.12;
  t.lastHit = clock;
  return dmg;
}

function hullR(t) {
  const sp = specOf(t);
  return (sp.hitR || 9) * U * (sp.size || 1) * (t.scale || 1);
}

function killTraffic(i, byYou, swallowed) {
  const t = surv.traffic[i];
  burst(t.x, t.y, trafficColour(t), 26, 300 * U);
  gameSound("boom", t.x, t.y, (specOf(t).size || 1) * (t.scale || 1));
  addShake(4);
  let dropped = 0;
  for (const key of t.cargo) { dropKnownMote(t.x, t.y, key, 90); dropped++; }
  /* **Almost everything has something in it.** Three kinds of ship are pushed
     into the sector with an empty hold — the patrols fighting a battle, the
     hunters that come for you, and anything already robbed — so killing one
     left nothing at all behind. A wreck with nothing in it is a kill that did
     not happen as far as the sector is concerned, and it is indistinguishable
     from the drop being broken.

     So an empty hull still gives up its fittings nine times in ten. One in
     ten is nothing, which is the "low percentage" this is meant to be: enough
     that an empty wreck is a disappointment rather than a bug report. */
  if (!dropped && Math.random() < 0.9) {
    const n = 2 + Math.floor(Math.random() * 4);
    for (let i = 0; i < n; i++) {
      const roll = Math.random();
      dropKnownMote(t.x, t.y,
        roll < 0.34 ? "iron" : roll < 0.62 ? "alloy"
        : roll < 0.88 ? "ice" : "electronics", 90);
    }
  }
  /* A convoy that did not get through. Whatever it was carrying, the station
     that was expecting it is now shorter of it — and the shortage is a price, so
     the next thing that happens is that somebody else finds it worth the trip.
     This is the whole of 6.2 in four lines: pirates make prices. */
  if (t.cargo && t.cargo.length) {
    let near = null, nd = 26000;
    for (const st of surv.stations) {
      const d = Math.hypot(st.x - t.x, st.y - t.y);
      if (d < nd) { nd = d; near = st; }
    }
    const aim = t.markKind === "station" && t.mark ? t.mark : near;
    if (aim) for (const key of t.cargo) moveMarket(aim, key, 0.22);
    livingConvoy(t, true);
  }
  /* **A ship does not leave a hulk.** It used to, for 6.5's sake — a convoy
     you destroyed leaving a wreck field is exactly the kind of consequence that
     phase is about — and it was wrong in the sky: a hulk is a big dead hull, the
     thing you strip for salvage, and a fighter you shot turning into one made
     the sector read as though hulks came out of ships. They do not. A hulk is
     something that died a long time ago.

     What a kill leaves is what it always left: the burst, and whatever it was
     carrying. Battles still lay out their own field of wrecks when they end,
     which is the version of this that was always right, because a battle is an
     event and a single kill is not. */
  // A ship you knew by name. See `friendLost`.
  if (t.friend) friendLost(t, byYou);
  if (t.id) surv.goneTraffic.add(t.id);
  surv.traffic.splice(i, 1);
  if (t.boss) bossDown(t, byYou);
  // Its attackers have nothing left to attack.
  for (const d of surv.drones) if (d.prey === t) d.prey = null;
  if (byYou) {
    surv.t.robbed = true;
    /* The cost of it, and it is not the cargo. A hunter is the exception —
       it came for you, and killing it settles nothing in either direction. */
    repForKill(t);
    if (!ROLES[t.role || t.kind] || !ROLES[t.role || t.kind].armed) {
      chatter("They were not armed.", "#ff8f77");
    }
  }
}

/* One mote of a known kind. Traffic drops what it was actually carrying rather
   than a roll, so robbing a hauler pays what the hauler had. */
function dropKnownMote(x, y, key, spread) {
  const a = Math.random() * Math.PI * 2;
  const sp = rand(20, 90) * U;
  surv.motes.push({ x: x + Math.cos(a) * rand(0, spread || 30),
                    y: y + Math.sin(a) * rand(0, spread || 30),
                    vx: Math.cos(a) * sp, vy: Math.sin(a) * sp,
                    spin: rand(0, 6.28), life: 90, mat: key });
}
