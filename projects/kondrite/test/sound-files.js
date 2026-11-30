#!/usr/bin/env node
"use strict";

/* KONDRITE — THE SOUND FILES ARE ALL LISTED
   ─────────────────────────────────────────────────────────────────────────────
   Sounds and music are files dropped into sounds/sfx/ and sounds/music/, and
   the page only knows about them through sounds/sounds.js, which
   sounds/scan.mjs writes. A file dropped in without running it is a file the
   game never plays, silently — so this goes red until the list is current.

   It also holds the engine's tables to each other: every sound the scanner
   offers a name for has a recording level, and every music fallback lands on a
   real cue. Quick, and no browser. */

const fs = require("node:fs");
const path = require("node:path");
const { pathToFileURL } = require("node:url");

const DIR = path.join(__dirname, "..");
let fails = 0;
const check = (ok, why) => { if (!ok) { console.error("  FAIL  " + why); fails++; } };

(async () => {
  const { scan, render } = await import(pathToFileURL(path.join(DIR, "sounds", "scan.mjs")).href);
  const { out, files, names } = scan();

  const listed = fs.readFileSync(path.join(DIR, "sounds", "sounds.js"), "utf8");
  check(listed === render(out),
        "sounds/sounds.js is out of date — run: node projects/kondrite/sounds/scan.mjs");
  for (const f of files) check(fs.existsSync(path.join(DIR, "sounds", f)), f + " is listed but missing");

  const sound = fs.readFileSync(path.join(DIR, "game", "sound.js"), "utf8");
  const gains = sound.slice(sound.indexOf("const REC_GAIN = {"));
  const gainBody = gains.slice(0, gains.indexOf("};"));
  for (const k of names.sfx) {
    check(new RegExp("\\b" + k + "\\s*:").test(gainBody), "REC_GAIN has no level for " + k);
    const only = sound.slice(sound.indexOf("const RECORDED_ONLY"));
    if (only.slice(0, only.indexOf("]);")).includes('"' + k + '"')) {
      // Other people's recordings, with nothing made in code to fall back on.
      check(files.some(f => f.startsWith("sfx/" + k + "-") || f.startsWith("sfx/" + k + ".")),
            k + " is recordings only and has no file, so it is silent");
      continue;
    }
    check(new RegExp('kind === "' + k + '"').test(sound) || new RegExp("\\b" + k + ":\\s*\\{ file").test(sound),
          k + " has no voice of its own to fall back on");
  }

  /* Music: every biome and every kind of sky has a music name, and every name
     the chains can ask for is one the scanner offers. */
  const music = fs.readFileSync(path.join(DIR, "game", "music.js"), "utf8");
  const world = fs.readFileSync(path.join(DIR, "survey-world.js"), "utf8");
  const table = name => {
    const m = music.match(new RegExp("const " + name + " = \\{([^}]*)\\}"));
    return Object.fromEntries([...m[1].matchAll(/(\w+):\s*"(\w+)"/g)].map(x => [x[1], x[2]]));
  };
  const biomes = table("BIOME_CUE"), skies = table("SPACE_CUE");
  const regionsAt = world.indexOf("const REGIONS = [");
  const regions = [...world.slice(regionsAt, world.indexOf("\n];", regionsAt))
    .matchAll(/\{ key: "(\w+)"/g)].map(m => m[1]);
  check(regions.length > 5, "could not read REGIONS out of survey-world.js");
  for (const k of regions) check(biomes[k], "the biome " + k + " has no music name in BIOME_CUE");
  for (const k of Object.keys(biomes)) check(regions.includes(k), "BIOME_CUE names a biome that is gone: " + k);
  const spacesAt = world.indexOf("const SPACES = {");
  const spaces = [...world.slice(spacesAt, world.indexOf("\n};", spacesAt))
    .matchAll(/^\s+(\w+):\s*\{ key:/gm)].map(m => m[1]);
  check(spaces.length >= 4, "could not read SPACES out of survey-world.js");
  for (const k of spaces) check(skies[k], "the sky " + k + " has no music name in SPACE_CUE");
  for (const v of [...Object.values(biomes), ...Object.values(skies)]) {
    check(names.music.includes(v), v + " is asked for but is not in MUSIC_CUES");
  }
  check(new Set(names.music).size === names.music.length, "MUSIC_CUES has a name twice");
  for (const v of names.music) check(!names.sfx.includes(v) || v === "boss",
                                     v + " is both a sound and a music name");
  for (const v of ["title", "flying", "combat", "boss", "station", "idle", "intro", "leviathan"]) {
    check(names.music.includes(v), "MUSIC_CUES has lost " + v);
  }

  const page = fs.readFileSync(path.join(DIR, "index.html"), "utf8");
  const at = s => page.indexOf('<script src="' + s + '"></script>');
  check(at("sounds/sounds.js") >= 0 && at("sounds/sounds.js") < at("game/setup.js"),
        "index.html must load sounds/sounds.js before the game's chapters");
  check(at("game/music.js") > at("game/sound.js"), "game/music.js must come after game/sound.js");
  check(/<script src="sounds\.js"><\/script>/.test(
          fs.readFileSync(path.join(DIR, "sounds", "listen.html"), "utf8")),
        "the listening booth no longer loads sounds.js, so it cannot play the recordings");
  // It is the list of everything there is to hear, so every name has a row.
  const booth = fs.readFileSync(path.join(DIR, "sounds", "listen.html"), "utf8");
  for (const v of [...names.sfx, ...names.music]) {
    check(booth.includes('["' + v + '", "'), v + " has no row in the listening booth");
  }
  for (const v of names.music) {
    check(new RegExp("^    " + v + ': "', "m").test(booth), v + " is not explained in the listening booth (ABOUT)");
  }

  // Everybody is thanked: every file has a line, and the page is made from them.
  const said = fs.readFileSync(path.join(DIR, "sounds", "CREDITS.md"), "utf8");
  for (const f of files) check(said.includes("`" + f + "` — "), f + " has no line in sounds/CREDITS.md");
  const { page: creditsPage } = await import(pathToFileURL(path.join(DIR, "sounds", "credits.mjs")).href);
  check(creditsPage() === fs.readFileSync(path.join(DIR, "sounds", "credits.html"), "utf8").replace(/\r\n/g, "\n"),
        "sounds/credits.html is out of date — run: node projects/kondrite/sounds/credits.mjs");

  // Not a failure: a file with no credit yet is Ric's to fill in, but say so.
  const credits = path.join(DIR, "sounds", "CREDITS.md");
  if (fs.existsSync(credits)) {
    const todo = fs.readFileSync(credits, "utf8").split("\n")
      .filter(l => /^- `/.test(l) && /\?/.test(l)).map(l => l.match(/`([^`]+)`/)[1])
      .filter(f => files.includes(f));
    if (todo.length) console.log("  note  sounds/CREDITS.md has no source or licence yet for: " + todo.join(", "));
  }

  if (fails) { console.error(fails + " sound-file check(s) failed"); process.exit(1); }
  console.log("KONDRITE sound files: " + files.length + " listed, tables agree");
})().catch(e => { console.error(e); process.exit(1); });
