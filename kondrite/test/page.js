"use strict";

/* KONDRITE — WHAT THE PAGE LOADS
   ─────────────────────────────────────────────────────────────────────────────
   Every harness in here boots the game the same way: run the modules the page
   pulls in, then the game's chapters, all inside one `vm` sandbox. Each of
   them used to name those modules itself — `survey-hud.js` here, `menu.js`
   there, and an assertion in six files that the HUD is loaded before the game
   script because the game script captures the global once at boot.

   Six copies of one fact is six places to forget. Splitting a module out of
   index.html meant editing every harness that had never heard of it, and a
   harness that had not heard of it did not fail loudly — it ran the game with
   one module missing and reported whatever that broke as a game bug.

   So the page is asked. `<script src="…">` tags are read out of index.html in
   the order the browser would run them, and that order is the order they run
   here. Adding a module to the game adds it to every harness and to none of
   their source.

   What is skipped is named, not guessed: the networking and account layers want
   a real browser (`RTCPeerConnection`, `fetch`, a Supabase client) and none of
   them is what any of these files is about. A harness that wants one can ask
   for it. */

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const DIR = path.join(__dirname, "..");

/* The multiplayer and account layers. Stubbed rather than loaded, the same way
   they were before this file existed — the difference is that the list is here,
   once, instead of being implied by what six harnesses happened to name. */
const OFF_BY_DEFAULT = ["net.js", "config.js", "cloud.js"];

const html = () => fs.readFileSync(path.join(DIR, "index.html"), "utf8");

/* The game is the chapters under game/, loaded by the page in order after every
   module. `inline` is still the name every harness uses for "the game's source"
   — it was the page's one inline <script> until 2026-09-24 — and it is now the
   chapters joined in page order, for the checks that read code rather than run
   it. Booting runs them one by one, as the browser does. */
const GAME_DIR = "game/";
function gameFilesOf(markup) {
  const files = srcsOf(markup).filter(s => s.startsWith(GAME_DIR));
  if (!files.length) throw new Error("index.html loads nothing from game/ — the game has moved");
  if (/<script(?![^>]*\bsrc=)(?![^>]*application\/ld\+json)[^>]*>\s*\S/i.test(markup)) {
    throw new Error("index.html has grown an inline script again; the game lives in game/");
  }
  return files;
}
function inlineOf(markup) {
  return gameFilesOf(markup).map(f => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n");
}

/* Every local `<script src>` the page loads, in page order — the modules first,
   then the chapters. Only this game's own files: a CDN would not be a module
   of it, and neither is anything reached with `../` — that is the site's
   effects.js, which brings Mochi, touches a real DOM and has no business in a
   headless flight (it took eleven suites down on 2026-09-25 by asking for a
   URL constructor the sandbox does not have). */
function srcsOf(markup) {
  return [...markup.matchAll(/<script[^>]*\bsrc="([^"]+)"/gi)]
    .map(m => m[1])
    .filter(s => !/^https?:|^\/\/|^\.\.\//.test(s));
}

/* Read the page once and hand back what a harness needs from it. */
function page() {
  const markup = html();
  return { html: markup, inline: inlineOf(markup), srcs: srcsOf(markup), game: gameFilesOf(markup) };
}

/* Run the game into a prepared sandbox: the modules first, in the page's order,
   then the inline script. Returns the names it ran, so a harness can say so.

   `skip` adds to the default list; `with` takes something off it. Both name
   files, because a file is what the page names. */
function boot(sandbox, opts) {
  const o = opts || {};
  const skip = new Set(OFF_BY_DEFAULT.concat(o.skip || []));
  for (const name of o.with || []) skip.delete(name);

  const p = page();
  const ran = [];
  /* Modules and chapters alike, each as its own script in the one context —
     which is what a browser does, and what makes a chapter that reaches for a
     later chapter's function at load time fail here the way it would there. */
  for (const src of p.srcs) {
    const name = src.split("/").pop();
    if (skip.has(name)) continue;
    vm.runInContext(fs.readFileSync(path.join(DIR, src), "utf8"),
                    sandbox, { filename: src });
    ran.push(name);
  }
  return ran;
}

/* Survey's interface is the files under survey-hud/, one per page, loaded
   together before the game. They were one survey-hud.js until 2026-09-24, and
   that name still means "the interface's source": all of them joined in page
   order. */
const HUD_DIR = "survey-hud/";
function hudFilesOf(markup) {
  const files = srcsOf(markup).filter(s => s.startsWith(HUD_DIR));
  if (!files.length) throw new Error("index.html loads nothing from survey-hud/");
  return files;
}

/* One module's source, for the handful of checks that read the code rather than
   run it — "this string is not drawn any more", and the like. */
const source = name => name === "survey-hud.js"
  ? hudFilesOf(html()).map(f => fs.readFileSync(path.join(DIR, f), "utf8")).join("\n")
  : fs.readFileSync(path.join(DIR, name), "utf8");

/* The names each chapter and each interface file declares at its top level —
   one global scope between all of them. The chapters are written flush left, so a top-level declaration
   is one that starts in column 0 and no parser is needed. */
function topLevelNames() {
  const out = [];
  const markup = html();
  for (const f of hudFilesOf(markup).concat(gameFilesOf(markup))) {
    for (const line of fs.readFileSync(path.join(DIR, f), "utf8").split("\n")) {
      const m = /^(?:async\s+)?(?:function\*?|class|const|let|var)\s+([A-Za-z_$][\w$]*)/.exec(line);
      if (!m) continue;
      out.push({ name: m[1], file: f });
      // `const A = 1, B = 2;` on one line declares both.
      if (/^(const|let|var) /.test(line)) {
        for (const more of line.matchAll(/,\s*([A-Za-z_$][\w$]*)\s*=(?!=)/g)) {
          out.push({ name: more[1], file: f });
        }
      }
    }
  }
  return out;
}

module.exports = { DIR, GAME_DIR, HUD_DIR, page, boot, source, hudFilesOf,
                   topLevelNames, OFF_BY_DEFAULT };
