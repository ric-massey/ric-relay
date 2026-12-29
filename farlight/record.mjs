/* Records the Arcade's clip and cover from the real game: a bot plays a fixed run
   on a made-up clock, so no frame is ever repeated (docs/agents/gaming-art.md).
     python3 -m http.server 8912 --bind 127.0.0.1     then     node farlight/record.mjs
   Needs Google Chrome (CHROME=<path>) and ffmpeg. No packages. */
import { spawn, execFileSync } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const CHROME = process.env.CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome';
const out = path.join(import.meta.dirname, '../assets/games/farlight'), tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'farlight-'));
const port = 9300 + Math.floor(Math.random() * 600);
const chrome = spawn(CHROME, ['--headless=new', '--mute-audio', '--no-first-run', '--use-mock-keychain', `--remote-debugging-port=${port}`, `--user-data-dir=${tmp}/chrome`, 'about:blank'], { stdio: 'ignore' });
const stop = (code) => { chrome.kill(); setTimeout(() => { fs.rmSync(tmp, { recursive: true, force: true }); process.exit(code); }, 800); };
setTimeout(() => { console.error('gave up after 100 s'); stop(1); }, 100000);
try {
  let tab; for (let i = 0; i < 60 && !tab; i++) { await new Promise((r) => setTimeout(r, 250)); try { tab = (await (await fetch(`http://127.0.0.1:${port}/json`, { signal: AbortSignal.timeout(1500) })).json()).find((t) => t.type === 'page'); } catch {} }
  const ws = new WebSocket(tab.webSocketDebuggerUrl); await new Promise((r) => (ws.onopen = r));
  let id = 0; const wait = {}; ws.onmessage = (m) => { const d = JSON.parse(m.data); wait[d.id]?.(d); };
  const cmd = (method, params = {}) => new Promise((r) => { wait[++id] = r; ws.send(JSON.stringify({ id, method, params })); });
  const ev = async (expression) => { const r = (await cmd('Runtime.evaluate', { expression, returnByValue: true })).result; if (r.exceptionDetails) throw Error(r.exceptionDetails.exception?.description); return r.result.value; };
  await cmd('Page.enable');
  await cmd('Emulation.setDeviceMetricsOverride', { width: 1280, height: 714, deviceScaleFactor: 1, mobile: false });
  await cmd('Page.addScriptToEvaluateOnNewDocument', { source: `(() => { let now = 0, id = 0, r = 11; const q = new Map(), b = Date.now();
    Math.random = () => ((r = (r * 16807) % 2147483647) / 2147483647); performance.now = () => now; Date.now = () => b + now;
    window.requestAnimationFrame = (c) => (q.set(++id, c), id); window.cancelAnimationFrame = (i) => q.delete(i);
    window.__step = (ms) => { now += ms; const d = [...q.values()]; q.clear(); for (const c of d) c(now); }; })()` });
  await cmd('Page.navigate', { url: 'http://localhost:8912/farlight/index.html' }); await new Promise((r) => setTimeout(r, 1500));
  await ev(`window.__go = () => { window.__n = (window.__n || 0) + 1; const o = run.aim();
      if (stage === 'play' && !titleT && __n > (window.__nx || 0) && (game.mode === 'bore' || (o && !game.dash && (o.x - o.hw - game.x < 170 || !o.kills)))) { press(); __nx = __n + (game.mode === 'bore' ? 5 : 1); } __step(1000 / 30); };
    press(); { const d = draw; draw = () => {}; let i = 0; while (game.wt < 24.5 && i++ < 3000) __go(); while (!(bits.length > 40 && pops.length) && i++ < 3200) __go(); draw = d; } stage`);
  let n = 0, after = 0;
  while (n < 420 && after < 32) { if (await ev('game.world')) after++; const b = await ev(`__go(); cv.toDataURL('image/png')`); fs.writeFileSync(`${tmp}/${String(n++).padStart(4, '0')}.png`, Buffer.from(b.split(',')[1], 'base64')); }
  const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a]), src = ['-framerate', '30', '-i', `${tmp}/%04d.png`];
  ff(...src, '-vf', 'scale=960:-2:flags=lanczos', '-c:v', 'libx264', '-preset', 'slow', '-crf', '29', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', out + '.mp4');
  ff(...src, '-vf', 'scale=960:-2:flags=lanczos', '-c:v', 'libvpx-vp9', '-crf', '42', '-b:v', '0', '-cpu-used', '5', '-row-mt', '1', '-pix_fmt', 'yuv420p', out + '.webm');
  ff('-i', `${tmp}/0000.png`, '-q:v', '4', out + '.jpg');
  console.log(`${n} frames`, ['.mp4', '.webm', '.jpg'].map((e) => fs.statSync(out + e).size)); stop(0);
} catch (e) { console.error(e); stop(1); }
