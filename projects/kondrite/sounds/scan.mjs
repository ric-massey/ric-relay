#!/usr/bin/env node
/* KONDRITE — WHAT SOUND FILES THERE ARE
   ─────────────────────────────────────────────────────────────────────────────
   A web page cannot look inside a folder, so the game cannot see what has been
   dropped into sounds/sfx/ and sounds/music/ by itself. This looks for it, and
   writes the list into sounds/sounds.js, which the page loads.

     node projects/kondrite/sounds/scan.mjs           write the list
     node projects/kondrite/sounds/scan.mjs --check   only say whether it is current

   A file is named for what it is, and anything after a dash, underscore,
   space or dot is yours: `explode.mp3`, `explode-big.wav` and `explode 2.ogg`
   are all explosions, and the game picks one at random each time. The names
   come from the game itself — SFX_CHANNEL in game/sound.js and MUSIC_CUES in
   game/music.js — so this can never offer a name the game does not play.

   Every new file also gets a line in sounds/CREDITS.md to fill in: where it
   came from and its licence. A push is a publish. */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const GAME = path.join(HERE, "..", "game");
const OUT = path.join(HERE, "sounds.js");
const CREDITS = path.join(HERE, "CREDITS.md");
const AUDIO = /\.(mp3|ogg|oga|opus|m4a|aac|wav|flac|webm)$/i;
// Pages holds the whole site in about a gigabyte; one track is not worth a tenth of it.
const BIG = 8 * 1024 * 1024;

function namesFrom(file, start) {
  // Without its line comments: a semicolon in one once ended the table early.
  const src = fs.readFileSync(path.join(GAME, file), "utf8").replace(/\/\/.*$/gm, "");
  const a = src.indexOf(start);
  if (a < 0) throw new Error(`game/${file} no longer has ${start}`);
  const body = src.slice(a, src.indexOf(";", a));
  // An object's names are its keys; an array's are its strings.
  const re = start.trim().endsWith("{") ? /\b([a-z]+)\s*:/g : /"([a-z]+)"/g;
  return [...body.matchAll(re)].map(m => m[1]).filter((n, i, all) => all.indexOf(n) === i);
}

export function known() {
  return {
    sfx: namesFrom("sound.js", "const SFX_CHANNEL = {"),
    music: namesFrom("music.js", "const MUSIC_CUES = [")
  };
}

export function scan() {
  const names = known();
  const out = { sfx: {}, music: {} }, ignored = [], big = [], files = [];
  for (const kind of ["sfx", "music"]) {
    const dir = path.join(HERE, kind);
    if (!fs.existsSync(dir)) continue;
    for (const f of fs.readdirSync(dir).sort()) {
      if (f.startsWith(".") || !fs.statSync(path.join(dir, f)).isFile()) continue;
      if (!AUDIO.test(f)) { if (!/\.(md|txt)$/i.test(f)) ignored.push(`${kind}/${f} (not a sound file)`); continue; }
      const name = f.toLowerCase().split(/[-_ .]/)[0];
      if (!names[kind].includes(name)) { ignored.push(`${kind}/${f} ("${name}" is not one of the names)`); continue; }
      (out[kind][name] = out[kind][name] || []).push(`${kind}/${f}`);
      files.push(`${kind}/${f}`);
      if (fs.statSync(path.join(dir, f)).size > BIG) big.push(`${kind}/${f}`);
    }
  }
  return { out, ignored, big, files, names };
}

export function render(out) {
  return "/* KONDRITE — the sound files in sounds/sfx/ and sounds/music/.\n" +
    "   Written by `node projects/kondrite/sounds/scan.mjs`. Don't edit it: drop\n" +
    "   files into those folders and run that again. */\n" +
    "window.KONDRITE_SOUNDS = " + JSON.stringify(out, null, 2) + ";\n";
}

function credits(files) {
  let text = fs.existsSync(CREDITS) ? fs.readFileSync(CREDITS, "utf8") : "";
  const missing = files.filter(f => !text.includes("`" + f + "`"));
  if (missing.length) {
    if (text && !text.endsWith("\n")) text += "\n";
    text += missing.map(f => "- `" + f + "` — from: ?, licence: ?").join("\n") + "\n";
    fs.writeFileSync(CREDITS, text);
  }
  const unfilled = text.split("\n").filter(l => /^- `/.test(l) && /\?/.test(l))
    .map(l => l.match(/`([^`]+)`/)[1]).filter(f => files.includes(f));
  return { added: missing, unfilled };
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const { out, ignored, big, files, names } = scan();
  const text = render(out);
  const now = fs.existsSync(OUT) ? fs.readFileSync(OUT, "utf8") : "";
  if (process.argv.includes("--check")) {
    if (now !== text) {
      console.error("sounds/sounds.js is out of date — run: node projects/kondrite/sounds/scan.mjs");
      process.exit(1);
    }
    console.log("sounds/sounds.js lists every sound file (" + files.length + ")");
    process.exit(0);
  }
  fs.writeFileSync(OUT, text);
  const { added, unfilled } = credits(files);
  const count = k => Object.values(out[k]).reduce((n, l) => n + l.length, 0);
  console.log(`${count("sfx")} sound effect file(s), ${count("music")} music file(s) — written to sounds/sounds.js`);
  for (const k of ["sfx", "music"]) {
    for (const [n, l] of Object.entries(out[k])) console.log(`  ${k}/${n}: ${l.length}`);
  }
  if (ignored.length) {
    console.log("\nLeft out:\n  " + ignored.join("\n  "));
    console.log("\nSound effect names: " + names.sfx.join(", "));
    console.log("Music names: " + names.music.join(", "));
  }
  if (big.length) console.log("\nOver 8 MB — worth shrinking (mp3 at 128-160 kbps):\n  " + big.join("\n  "));
  if (added.length) console.log("\nAdded to sounds/CREDITS.md: " + added.length + " line(s) to fill in.");
  if (unfilled.length) console.log("Still to fill in on sounds/CREDITS.md: " + unfilled.join(", "));
}
