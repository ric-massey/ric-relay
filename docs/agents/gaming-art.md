# Rules for AI assistants: game cover art and clips (arcade.html, assets/games/, assets/frontdoor/record.mjs)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

- **Game cover art** for `arcade.html` lives in `assets/games/<game>.jpg` and is **real
  in-game screenshots**, not mockups, gradients, or menu grabs — the room is a storefront
  and lives or dies on real art. The games are canvas-rendered. A plain headless
  `--screenshot` only catches the title/menu; to capture actual GAMEPLAY you must feed the
  canvas *trusted* input, which a JS-synthesized `KeyboardEvent` is not. Drive it over the
  Chrome DevTools Protocol instead: launch with `--remote-debugging-port`, attach, and use
  `Input.dispatchMouseEvent` / `Input.dispatchKeyEvent` to click "start" and play a few
  seconds, then `Page.captureScreenshot`. Crop the bottom ~8% (control hints + the
  "← Ric's Terminal" button) and optimise with `sips -s format jpeg -s formatOptions 82`
  (or PIL). Starfield's real visual is in `fly.html`, not its text `index.html`; its FTL
  gears throw a milestone banner, so shoot it in the default thruster gear. Don't replace
  this art with CSS gradients or menu screenshots.
  **Catacombs is the exception** (Ric, 2026-12-07). Its cover and clip use the title
  screen's flashlight searching across the map, with the title controls out of frame.
  Guide the light along an uneven, looping path with a few slow turns and reversals
  so it looks like someone searching with a flashlight (Ric, 2026-12-07).
- **Game clips.** Each original game has a looping `assets/games/<game>.webm` and `.mp4`.
  The Arcade's one window draws the `.mp4` of the game you are on into a small canvas, or
  its `.jpg` under `prefers-reduced-motion`; five classics are played live there instead.
  Kondrite's is `assets/gaming/kondrite.mp4` (since 2026-12-24: its Survival mode, because
  the older clip in `assets/games/` runs on into the game's menu). These clips were recorded **in the browser**
  by driving the game over CDP (as above), then `canvas.captureStream(30)` →
  `MediaRecorder('video/webm')`, collecting the blob and pulling it out as base64 (chunk it
  — a multi-MB `returnByValue` comes back `undefined`). The `.jpg` poster for each is a
  frame *from* its clip so the two line up with no hover-jump: draw the `<video>` to a
  canvas and `toDataURL`, but a `file://` video **taints** the canvas — serve the folder
  over HTTP (`python3 -m http.server --bind 127.0.0.1`) and load video + wrapper from the same origin so the
  export is allowed. Keep clips a few seconds and reasonably compressed; webm needs a
  static-poster fallback for older Safari/iOS, which the `<video poster>` already gives.
  **Never record a canvas in real time again.** A headless browser can't keep a game at
  30 fps, so a live recording repeats frames, and the clip stutters for good. On
  2026-10-30, Ric said the front page's videos were laggy. Half of KONDRITE's front door
  frames and over half of How Big Everything Is's were repeats, and Starfield opened on a
  0.6 s freeze. `assets/frontdoor/record.mjs` now runs the page on its own clock: rAF,
  `performance.now` and `Date.now` belong to the script, each frame advances exactly
  1/30 s, and each frame is copied out as a PNG. ffmpeg (`pip install imageio-ffmpeg`)
  encodes the PNGs. Re-record a clip that way, and check it before committing:
  `ffmpeg -i clip.mp4 -vf mpdecimate -f null -` should keep nearly every frame.
- **FARLIGHT's clip and cover** come from `node farlight/record.mjs` (2026-12-29): the same made-up clock, with no Playwright, only Chrome and ffmpeg.
