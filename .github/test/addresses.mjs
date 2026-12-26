/* EVERY ADDRESS ANSWERS, AND EVERY PAGE FINDS ITS FILES
   ────────────────────────────────────────────────────────────────────────────
   On 2026-12-10 the games and explainers moved out of projects/ to the top
   level (Ric: "I kinda want it to be like ricmassey.com/catacombs"), which
   rewrote hundreds of relative paths. This serves the repo the way GitHub
   Pages does — a folder answers with its index.html, /arcade answers with
   arcade.html — and checks:

   1. every address in sitemap.xml answers 200;
   2. every file a listed page loads (script src, stylesheet, image, icon,
      preload, video poster) or links to on this site exists;
   3. every forwarding page left at an old /projects/<name>/ address points at
      a page that exists, and tells search engines the new address;
   4. sitemap.xml lists the right pages (dates aside) and every page's search tags are current;
   5. every page loads assets/clean-address.js, which keeps .html out of the address bar;
   6. no address written out in full ends in .html. */

import { readFileSync, existsSync, statSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join, dirname, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const SITE = 'https://' + readFileSync(join(ROOT, 'CNAME'), 'utf8').trim();
const bad = [];
let checked = 0;

// What GitHub Pages serves for a path, or null.
function serve(p) {
  p = decodeURIComponent(p.split(/[?#]/)[0]).replace(/^\/+/, '');
  const at = join(ROOT, p);
  if (p === '' || p.endsWith('/')) return existsSync(join(at, 'index.html')) ? posix.join(p, 'index.html') : null;
  if (existsSync(at) && statSync(at).isFile()) return p;
  if (existsSync(at + '.html')) return p + '.html';
  if (existsSync(join(at, 'index.html'))) return posix.join(p, 'index.html');  // Pages redirects /x to /x/
  return null;
}

// 1 + 2: the sitemap's pages, and what each loads.
const pages = [...readFileSync(join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
// …and every page in the folders that moved, listed or not (Catacombs keeps noindex while in development).
const MOVED = /^(catacombs|checkers|chess|classics|crossfire|farlight|how-big-everything-is|how-speed-affects-time|kondrite|minesweeper|offramp|people-sandbox|black-tiles|physics-sandbox|siege-conductor|snake|solitaire|spacetime|starfield|state-of-mind-line|sudoku|tetris|tictactoe|wordle)\//;
const moved = execFileSync('git', ['ls-files', '*.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n')
  .filter((f) => MOVED.test(f) && !/\/(test|tests|fixtures|docs)\//.test(f)).map((f) => SITE + '/' + f);
for (const url of new Set([...pages, ...moved])) {
  const file = serve(url.slice(SITE.length));
  checked++;
  if (!file) { bad.push(`${url} does not answer`); continue; }
  const html = readFileSync(join(ROOT, file), 'utf8').replace(/<!--[\s\S]*?-->/g, '');
  const head = html.replace(/<script\b(?![^>]*\bsrc=)[^>]*>[\s\S]*?<\/script>/gi, '');  // inline code builds its own URLs
  for (const [, ref] of head.matchAll(/\b(?:src|href|poster)="([^"]+)"/g)) {
    if (/^(https?:|data:|mailto:|tel:|javascript:|#|\/\/|blob:)/.test(ref) || ref.includes('${') || ref.includes('{{')) continue;
    const target = ref.startsWith('/') ? ref : posix.join(posix.dirname(file), ref);
    if (target.startsWith('..')) { bad.push(`${file}: ${ref} leaves the site`); continue; }
    checked++;
    if (!serve(target + (ref.endsWith('/') ? '/' : ''))) bad.push(`${file}: ${ref} is missing`);
  }
}

// 5: no .html in the address bar. Every page that stays open loads
// assets/clean-address.js in its <head>, and no x.html sits beside an x/ with
// its own index, where /x could mean either.
const NOT_OPEN = /^(docs\/arcade-cabinet|\.github)\/|^404\.html$|^projects\/dads-race\/shared\//;
for (const f of execFileSync('git', ['ls-files', '*.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && !NOT_OPEN.test(f))) {
  checked++;
  if (!f.endsWith('index.html') && existsSync(join(ROOT, f.replace(/\.html$/, ''), 'index.html'))) bad.push(`${f} sits beside a folder of the same name`);
  const html = readFileSync(join(ROOT, f), 'utf8');
  if (/http-equiv="refresh"|<title>Moved<|<script>\s*(const games[^<]*)?location\.replace\(/.test(html)) continue;  // only forwards
  const at = html.indexOf('assets/clean-address.js"></script>');
  const body = html.search(/<\/head>|<body/i);  // -1 when both tags are left out
  if (at < 0 || (body >= 0 && at > body)) bad.push(`${f} does not load assets/clean-address.js in its <head>`);
}

// 6: nor in an address written out in full: previews, canonicals, the player
// cards, llms.txt and the match write-ups are read without that script.
for (const f of execFileSync('git', ['ls-files', '*.html', '*.txt', '*.xml', 'projects/cs/llm/*', 'projects/val/llm/*'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter((f) => f && !/^(docs|\.github)\/|\/test\//.test(f))) {
  checked++;
  const m = readFileSync(join(ROOT, f), 'utf8').match(/https:\/\/ricmassey\.com\/[^\s"'<>)#?]*\.html/);
  if (m) bad.push(`${f} spells out ${m[0]}`);
}

// 3: the forwarding pages at the old addresses.
const stubs = execFileSync('git', ['ls-files', 'projects/*.html', 'piano-tiles/*.html'], { cwd: ROOT, encoding: 'utf8' }).split('\n').filter(Boolean)
  .filter((f) => /<title>Moved<\/title>/.test(readFileSync(join(ROOT, f), 'utf8')));
for (const f of stubs) {
  const html = readFileSync(join(ROOT, f), 'utf8');
  const to = (html.match(/location\.replace\("([^"]+)"/) || [])[1];
  const canon = (html.match(/<link rel="canonical" href="([^"]+)"/) || [])[1];
  checked++;
  const target = to && posix.normalize(posix.join(posix.dirname(f), to));
  if (!to || !serve(target + (to.endsWith('/') ? '/' : ''))) bad.push(`${f} forwards to ${to}, which is missing`);
  else if (canon !== SITE + '/' + target.replace(/\.html$/, '')) bad.push(`${f}: canonical ${canon} is not ${SITE}/${target.replace(/\.html$/, '')}`);
  if (!/noindex/.test(html)) bad.push(`${f} is a forwarding page without noindex`);
}
if (stubs.length < 30) bad.push(`only ${stubs.length} forwarding pages under projects/ — the old addresses lost theirs`);

// 4: the sitemap lists the right pages, and every page's search tags are current. Only the
// addresses are compared, never the dates: lastmod is each file's last commit, so committing the
// sitemap changes it and a full --check would go red on its own commit (docs/agents/sharing.md).
{
  const locs = (xml) => [...xml.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]).join('\n');
  const fresh = execFileSync(process.execPath, ['-e', "import('./assets/build-sitemap.mjs')"], { cwd: ROOT, stdio: 'pipe', env: { ...process.env, SITEMAP_PRINT: '1' } }).toString();
  if (locs(fresh) !== locs(readFileSync(join(ROOT, 'sitemap.xml'), 'utf8'))) bad.push('sitemap.xml lists different pages from the site — run `node assets/build-sitemap.mjs`');
  try { execFileSync(process.execPath, ['assets/build-seo.mjs', '--check'], { cwd: ROOT, stdio: 'pipe' }); }
  catch (e) { bad.push(String(e.stderr || e.message).trim()); }
}

if (bad.length) { console.error(bad.map((b) => '  FAIL  ' + b).join('\n')); process.exit(1); }
console.log(`addresses: ${pages.length} pages, ${stubs.length} forwarding pages, ${checked} addresses and files — all answer`);
