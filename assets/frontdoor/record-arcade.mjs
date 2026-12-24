// Records the front door's Arcade clip: the cabinet itself, the stick going
// down the list through all fourteen games and back to the first, so it loops.
// With the site served on :8912:
//
//   PLAYWRIGHT=<path to its package> node assets/frontdoor/record-arcade.mjs
//
// record.mjs copies one canvas; the cabinet is a whole page of pictures, so this
// one photographs the page instead. The idea is the same: time is held and moved
// on 1/30 s a frame (timers, CSS animations and the game's clip alike), so a slow
// machine only takes longer. Needs ffmpeg with libx264 (FF=<path>, else the PATH's).
import fs from "node:fs";
import path from "node:path";
import os from "node:os";
import { execFileSync } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";
const PW = process.env.PLAYWRIGHT;
const { chromium } = await import(PW ? pathToFileURL(path.join(PW, "index.mjs")).href : "playwright");
const OUT = path.dirname(fileURLToPath(import.meta.url)), ff = process.env.FF || "ffmpeg";
const FPS = 30, HOLD = 20, GAMES = 14, W = 1200, H = 750, BAR = 44; // HOLD: frames on each game
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "fd-arcade-"));
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: W, height: H + BAR } });
await p.addInitScript(() => {
  const make = document.createElement.bind(document);
  window.__clips = [];
  document.createElement = (t, ...a) => { const e = make(t, ...a); if (t === "video") __clips.push(e); return e; };
});
await p.clock.install();
await p.goto("http://localhost:8912/arcade.html#catacombs");
await p.waitForLoadState("networkidle");
await p.clock.runFor(8000); // the lights come on
await p.waitForTimeout(500);
await p.evaluate(() => { document.activeElement.blur(); for (const a of document.getAnimations()) if (a.effect.getComputedTiming().iterations !== Infinity) a.finish(); });
for (let i = 0; i < GAMES * HOLD; i++) {
  if (i % HOLD === HOLD - 4) await p.keyboard.press("ArrowDown");
  await p.clock.runFor(i % 3 ? 33 : 34);
  await p.evaluate(async (ms) => {
    document.activeElement.blur(); // no focus outline in the picture
    for (const a of document.getAnimations()) { a.pause(); a.currentTime += ms; }
    for (const v of __clips) if (v.readyState > 1 && v.duration) {
      if (v.src !== v.was) { v.was = v.src; v.at = v.currentTime; }
      v.pause(); v.at = (v.at + ms / 1000) % v.duration;
      await new Promise((done) => { v.onseeked = done; setTimeout(done, 200); v.currentTime = v.at; });
    }
  }, 1000 / FPS);
  await p.screenshot({ path: path.join(dir, String(i).padStart(5, "0") + ".png"), clip: { x: 0, y: BAR, width: W, height: H } });
}
await b.close();
const mp4 = path.join(OUT, "arcade.mp4"), jpg = path.join(OUT, "arcade.jpg");
execFileSync(ff, ["-y", "-loglevel", "error", "-framerate", String(FPS), "-i", path.join(dir, "%05d.png"), "-vf", "scale=960:-2:flags=lanczos,format=yuv420p",
  "-c:v", "libx264", "-preset", "slow", "-crf", "25", "-profile:v", "high", "-g", "60", "-movflags", "+faststart", mp4]);
execFileSync(ff, ["-y", "-loglevel", "error", "-i", mp4, "-frames:v", "1", "-q:v", "4", jpg]);
fs.rmSync(dir, { recursive: true, force: true });
console.log(`arcade: ${GAMES * HOLD} frames, ${fs.statSync(mp4).size} bytes`);
