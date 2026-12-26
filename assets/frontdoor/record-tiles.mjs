// Records the front door's Black Tiles clip: a real race of 200 at the right,
// and white at the left for the card's words, as on the game's share card.
//
//   PLAYWRIGHT=<path to its package> node assets/frontdoor/record-tiles.mjs
//
// With the site served on :8912. Time is held and moved on 1/30 s a frame, as in
// record-arcade.mjs. The tiles come round in a pattern of PERIOD and are hit every
// BEAT frames, so the last frame runs into the first. Needs ffmpeg with libx264.
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
const PW = process.env.PLAYWRIGHT;
const { chromium } = await import(PW ? pathToFileURL(path.join(PW, "index.mjs")).href : "playwright");
const OUT = path.dirname(fileURLToPath(import.meta.url)), ff = process.env.FF || "ffmpeg";
const PATTERN = [1, 3, 0, 2, 0, 1, 3, 2, 1, 0, 2, 3], PERIOD = PATTERN.length, BEAT = 9;
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fd-tiles-"));
const b = await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {});
const p = await b.newPage({ viewport: { width: 480, height: 889 }, deviceScaleFactor: 2 });
await p.addInitScript((pattern) => {
  let rules;
  Object.defineProperty(window, "BlackTiles", { configurable: true, get: () => rules, set(v) { rules = { ...v, create: (...a) => Object.assign(v.create(...a), { cols: Array.from({ length: 240 }, (_, i) => pattern[i % pattern.length]) }) }; } });
}, PATTERN);
await p.clock.install();
await p.goto("http://localhost:8912/black-tiles/index.html#200");
await p.clock.runFor(500);
const box = await p.locator("#board").boundingBox();
let shot = 0;
for (let i = 0; i < PERIOD * 2; i++) {
  await p.evaluate((col) => dispatchEvent(new KeyboardEvent("keydown", { code: "Key" + "DFJK"[col], key: "dfjk"[col], bubbles: true })), PATTERN[i % PERIOD]);
  for (let f = 0; f < BEAT; f++) {
    await p.clock.runFor(f % 3 ? 33 : 34);
    if (i < PERIOD) continue; // once round first, so the glide has settled
    await p.screenshot({ path: path.join(dir, String(shot++).padStart(5, "0") + ".png"), clip: { x: box.x, y: box.y + box.height - 686, width: box.width, height: 686 } });
  }
}
console.log("at", await p.getAttribute("body", "data-at"));
await b.close();
const mp4 = path.join(OUT, "tiles.mp4"), jpg = path.join(OUT, "tiles.jpg");
execFileSync(ff, ["-y", "-loglevel", "error", "-framerate", "30", "-i", path.join(dir, "%05d.png"), "-vf", "scale=420:600:flags=lanczos,pad=960:600:540:0:white,drawbox=x=539:y=0:w=1:h=600:color=0xcfcfcf:t=fill,format=yuv420p",
  "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-profile:v", "high", "-g", "60", "-map_metadata", "-1", "-movflags", "+faststart", mp4]);
execFileSync(ff, ["-y", "-loglevel", "error", "-i", mp4, "-frames:v", "1", "-q:v", "4", "-map_metadata", "-1", jpg]);
fs.rmSync(dir, { recursive: true, force: true });
console.log(`tiles: ${shot} frames, ${fs.statSync(mp4).size} bytes`);
