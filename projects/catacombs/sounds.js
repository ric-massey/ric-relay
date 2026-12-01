/* The place for the sounds (Ric, 2026-12-01: "Don't worry about the sounds. Just make it so there is a place for the
   sounds I'll have it added in a bit").

   Every sound the game asks for has a name here. The rules never play anything: they say what happened (an event, or
   something going on, like a phone ringing), and the page (index.html, `Sounds` below) looks the name up here and plays
   the file if there is one. Until a file is listed, nothing plays and nothing breaks.

   To add one: put the recording in projects/catacombs/sounds/ and give its file name in FILES, e.g.
       "phone-ring": "phone-ring.ogg",
   Sources, licences and which recording is meant for which cue are in SOUND-CHECKLIST.md (and credit every one).

   CUES says what each name is for: `loop` for something that goes on while it is happening, `far` for how many metres
   off it can be heard (the volume falls off with distance, and nothing is heard from another floor), `own` for one only
   the player it happens to hears (the operator's breathing in the receiver, the one who hums). */
(function (root) {
  "use strict";
  const CUES = {
    // the operator (card 48) and his phones
    "phone-ring": { loop: true, far: 30, about: "an old telephone bell; the same bell for a friend's call and his" },
    "phone-pickup": { far: 6, about: "lifting the receiver" },
    "phone-hangup": { far: 6, about: "putting it back" },
    "phone-crank": { far: 8, about: "winding the crank to ask for a number" },
    "phone-connect": { far: 6, about: "the line connecting" },
    "phone-nobody": { own: true, about: "an open line with nobody on it" },
    "operator-breathing": { own: true, about: "his breathing through the receiver" },
    "operator-hum": { loop: true, far: 18, about: "a quiet line hum throughout his area; it stops when he stops" },
    "operator-steps": { loop: true, far: 14, about: "his boots on concrete" },
    "operator-run": { loop: true, far: 18, about: "faster, after you" },
    "wire-drag": { loop: true, far: 10, about: "the cable dragging behind him" },
    "wire-taut": { far: 12, about: "the cable coming taut, or catching" },
    "wire-leg": { far: 8, about: "the wire tightening round a leg" },
    "dragged": { loop: true, far: 12, about: "being dragged back toward the board" },
    "switchboard": { loop: true, far: 8, about: "the board at rest: relays, a lamp's tick" },
    // what the cast in batches 1 to 6 already does, for when it is wanted (mobs.js; the names match its events)
    "thing-step": { far: 11, about: "the thing's hands and feet" },
    "grit": { far: 8, about: "grit running down a wall the buried man is in" },
    "swallower-shut": { far: 12, about: "the floor closing" },
    "wax-music-box": { own: true, loop: true, about: "a music box with the wax melting in it, while your back is to him" },
    "seven-legs": { loop: true, far: 15, about: "seven legs scratching, once he is touched" },
    "bones-rattle": { far: 10, about: "the skulls in the wall rattling" },
    "acolyte-scream": { far: 40, about: "the acolyte's scream" },
    "scythe": { far: 6, about: "the Ankou's one cut" },
    "cart-creak": { loop: true, far: 60, about: "the Ankou's wheel" },
    "washer-grab": { far: 8, about: "her hands, and the water" },
    "hooded-callout": { far: 20, about: "a pair calling out" },
    "gunshot": { far: 60, about: "a shot" },
    "priest-bell": { far: 20, about: "one bell" },
    "demon-rise": { far: 15, about: "it getting up" },
    "hum-notes": { own: true, about: "the three notes, one second apart" },
    "choir-door": { far: 20, about: "the Choir's door shutting" },
    "bottle-smash": { far: 18, about: "a thrown bottle" },
    "tin-land": { far: 12, about: "a thrown tin" },
    "bone-land": { far: 8, about: "a thrown bone or skull" }
  };
  /* Recordings that exist, by cue name: file names in projects/catacombs/sounds/. Empty until they are added. */
  const FILES = {};
  /* Events the rules already send, and the cue each plays. */
  const EVENTS = { grit: "grit", shut: "swallower-shut", walls: "bones-rattle", scream: "acolyte-scream", cut: "scythe", held: "washer-grab", callout: "hooded-callout", called: "priest-bell", hum: "hum-notes", doorshuts: "choir-door", smash: "bottle-smash", unfolds: "seven-legs" };
  root.CatacombsSounds = { CUES, FILES, EVENTS };
})(typeof self !== "undefined" ? self : this);
