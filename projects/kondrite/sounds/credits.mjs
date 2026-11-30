#!/usr/bin/env node
/* KONDRITE — WHO MADE THE MUSIC AND THE SOUNDS
   ─────────────────────────────────────────────────────────────────────────────
   Writes credits.html from CREDITS.md, so the page that thanks people and the
   list that says where each file came from cannot disagree.

     node projects/kondrite/sounds/credits.mjs

   Ric, 2026-11-29: "make sure you add everyone in credits for music and sound
   effects". Several of the licences (CC BY, CC BY-SA) require it. Everybody is
   here whether theirs does or not. */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const HERE = path.dirname(fileURLToPath(import.meta.url));
const esc = s => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const DEEDS = {
  "CC0": "https://creativecommons.org/publicdomain/zero/1.0/",
  "CC-BY 3.0": "https://creativecommons.org/licenses/by/3.0/",
  "CC-BY 4.0": "https://creativecommons.org/licenses/by/4.0/",
  "CC-BY-SA 3.0": "https://creativecommons.org/licenses/by-sa/3.0/",
  "CC-BY-SA 4.0": "https://creativecommons.org/licenses/by-sa/4.0/"
};

// Every source in CREDITS.md: one per piece of work, with the files made from it.
export function sources() {
  const out = new Map();
  for (const line of fs.readFileSync(path.join(HERE, "CREDITS.md"), "utf8").split(/\r?\n/)) {
    const m = line.match(/^- `((music|sfx)\/[^`]+)` — (.*)$/);
    if (!m) continue;
    const found = [...m[3].matchAll(
      /"([^"]+)"([^"]*?) by (.+?), from (https:\S+), licence: (CC0|CC-BY(?:-SA)? \d\.\d)/g)];
    if (!found.length && !/made for KONDRITE in code/.test(m[3])) {
      throw new Error("CREDITS.md does not say who made " + m[1]);
    }
    for (const [, title, extra, by, url, licence] of found) {
      const key = m[2] + "|" + title + extra + "|" + by;
      if (!out.has(key)) out.set(key, { kind: m[2], title: title + extra, by, url, licence, files: [],
                                        changed: /changed here|re-encoded|levelled/.test(m[3]) });
      out.get(key).files.push(m[1]);
    }
  }
  return [...out.values()];
}

// What a file is in the game, said by its name: `war-electronic-2.mp3` is `war`.
const uses = files => [...new Set(files.map(f => f.split("/")[1].split(/[-_. ]/)[0]))].join(", ");

export function page() {
  const all = sources();
  const list = kind => {
    const who = new Map();
    for (const s of all.filter(q => q.kind === kind)) {
      if (!who.has(s.by)) who.set(s.by, []);
      who.get(s.by).push(s);
    }
    return [...who].sort((a, b) => a[0].toLowerCase() < b[0].toLowerCase() ? -1 : 1).map(([by, works]) =>
      "  <section>\n    <h3>" + esc(by) + "</h3>\n    <ul>\n" + works.map(w =>
        '      <li><a href="' + esc(w.url) + '">' + esc(w.title) + "</a>, " +
        '<a class="lic" href="' + DEEDS[w.licence] + '">' + w.licence.replace("CC-BY", "CC BY") + "</a>" +
        '<span class="use">' + esc(uses(w.files)) + "</span></li>\n").join("") +
      "    </ul>\n  </section>\n").join("");
  };
  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>KONDRITE — music and sound credits</title>
<meta name="description" content="The people who made KONDRITE's music and sounds.">
<!-- Written by credits.mjs from CREDITS.md. Don't edit it: change that and run it again. -->
<style>
  :root { --bg: #05070a; --line: #26303a; --amber: #ffe56d; --green: #6dffbf; --text: #e8e4d0; --muted: #a9a58f; }
  * { box-sizing: border-box; }
  body { margin: 0; background: var(--bg); color: var(--text);
         font: 15px/1.55 ui-monospace, "SF Mono", Menlo, Consolas, monospace; }
  main { max-width: 760px; margin: 0 auto; padding: 24px 16px 80px; }
  a { color: var(--green); }
  .back { display: inline-flex; align-items: center; min-height: 44px; }
  h1 { color: var(--amber); font-size: 26px; margin: 8px 0 4px; }
  h2 { color: var(--amber); font-size: 18px; margin: 36px 0 6px;
       border-bottom: 1px solid var(--line); padding-bottom: 6px; }
  h3 { font-size: 16px; margin: 18px 0 2px; overflow-wrap: anywhere; }
  ul { list-style: none; margin: 0; padding: 0; }
  li { padding: 4px 0; overflow-wrap: anywhere; }
  .lic, .use, p { color: var(--muted); }
  .use { display: block; font-size: 13px; }
</style>
<script src="../../../assets/visit.js" defer></script>
</head>
<body>
<main>
  <a class="back" href="../index.html">← back to KONDRITE</a>
  <h1>Music and sound credits</h1>
  <p>Thank you to everybody here. Under each piece is what it is used for in the game.</p>

  <h2>Music</h2>
${list("music")}
  <h2>Sound effects</h2>
${list("sfx")}
  <h2>About the changes</h2>
  <p>Tracks were re-encoded, and made quieter or louder to sit together; many were trimmed or given
  fades. Sounds were cut, pitched, filtered, levelled, and some mixed with each other. Anything here under
  CC BY-SA is shared, as changed, under the same licence. A few of KONDRITE's older sounds were made
  in code for the game.</p>
</main>
</body>
</html>
`;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  fs.writeFileSync(path.join(HERE, "credits.html"), page());
  const all = sources();
  console.log(all.length + " pieces by " + new Set(all.map(s => s.by)).size + " people — written to sounds/credits.html");
}
