/* WHAT A SEARCH ENGINE IS TOLD ABOUT EACH PAGE
   ────────────────────────────────────────────────────────────────────────────
   Ric (2026-12-10): "I want to optimize what my projects are for search
   engines. So it's easier for search engines to know what's in my website."

   For every page in sitemap.xml (so: every page that is public and indexable,
   decided once, in assets/build-sitemap.mjs) this writes three things into the
   page's <head>, and nothing else:

   - <link rel="canonical"> — the one address the page goes by, the clean one
     the sitemap lists (/catacombs/, /arcade), so the same page reached as
     arcade.html, /arcade or an old /projects/... forwarding page counts once.
   - og:url, when the page has social-preview tags, set to that same address.
   - one <script type="application/ld+json" data-seo> block saying what the
     page IS: a game you can play in the browser (VideoGame), an explainer
     (LearningResource), a tool or simulation (WebApplication), the site itself
     (WebSite, by Ric Massey), or a plain WebPage. Name and description come
     from the page's own <title>/og:title and meta description, so there is one
     place to write them: the page.

   Run after adding or moving a page:   node assets/build-sitemap.mjs && node assets/build-seo.mjs
   --check fails if any page is out of date (it runs in .github/checks.mjs). */

import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://' + readFileSync(join(ROOT, 'CNAME'), 'utf8').trim();
const ME = { '@type': 'Person', name: 'Ric Massey', url: SITE + '/' };

// What each page is. First match wins; the path is the page's file.
const KIND = [
  [/^index\.html$/, 'site'],
  [/^(checkers|chess|minesweeper|black-tiles|snake|solitaire|sudoku|tetris|tictactoe|wordle|kondrite|farlight|starfield|offramp|catacombs)\//, 'game'],
  [/^(spacetime|how-big-everything-is|how-speed-affects-time)\/|^projects\/autism-reflection\.html$/, 'learn'],
  [/^(people-sandbox|physics-sandbox|state-of-mind-line|siege-conductor)\/|^projects\/universe\/viewer\.html$|^(weather|weather-pro)\.html$/, 'app'],
  [/^(arcade|exploration|psyche)\.html$/, 'collection'],
];

const attr = (html, re) => { const m = html.match(re); return m ? decode(m[1]) : ''; };
const decode = (s) => s.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/\s+/g, ' ').trim();
const escAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');

function data(file, html, url) {
  const kind = (KIND.find(([re]) => re.test(file)) || [, 'page'])[1];
  const name = (attr(html, /<meta property="og:title" content="([^"]*)"/) || attr(html, /<title>([^<]*)<\/title>/)).replace(/ — RIC\/\/NET$/, '');
  const description = attr(html, /<meta name="description" content="([^"]*)"/) || attr(html, /<meta property="og:description" content="([^"]*)"/);
  const image = attr(html, /<meta property="og:image" content="([^"]*)"/);
  const base = { '@context': 'https://schema.org', name, url, ...(description && { description }), ...(image && { image }), inLanguage: 'en' };
  if (kind === 'site') return { ...base, '@type': 'WebSite', name: 'RIC//NET', alternateName: "Ric Massey's own internet", author: ME, publisher: ME };
  if (kind === 'game') return { ...base, '@type': 'VideoGame', author: ME, gamePlatform: 'Web browser', applicationCategory: 'Game', operatingSystem: 'Any', isAccessibleForFree: true };
  if (kind === 'learn') return { ...base, '@type': 'LearningResource', author: ME, isAccessibleForFree: true, learningResourceType: 'Interactive explainer' };
  if (kind === 'app') return { ...base, '@type': 'WebApplication', author: ME, applicationCategory: 'Simulation', operatingSystem: 'Any', isAccessibleForFree: true };
  if (kind === 'collection') return { ...base, '@type': 'CollectionPage', author: ME, isPartOf: { '@type': 'WebSite', name: 'RIC//NET', url: SITE + '/' } };
  return { ...base, '@type': 'WebPage', author: ME, isPartOf: { '@type': 'WebSite', name: 'RIC//NET', url: SITE + '/' } };
}

// Put a tag in the head: replace the one there, or add it just before </head>.
function put(html, re, tag) {
  if (re.test(html)) return html.replace(re, tag);
  return html.replace(/(\n?)([ \t]*)<\/head>/i, (m, nl, ind) => `${nl}${ind}  ${tag}\n${ind}</head>`);
}

export function update(file, url) {
  const before = readFileSync(join(ROOT, file), 'utf8');
  let html = before;
  html = put(html, /<link rel="canonical" href="[^"]*">/, `<link rel="canonical" href="${escAttr(url)}">`);
  if (/<meta property="og:/.test(html)) html = put(html, /<meta property="og:url" content="[^"]*">/, `<meta property="og:url" content="${escAttr(url)}">`);
  const json = JSON.stringify(data(file, html, url)).replace(/</g, '\\u003c');
  html = put(html, /<script type="application\/ld\+json" data-seo>[^<]*<\/script>/, `<script type="application/ld+json" data-seo>${json}</script>`);
  return { before, html };
}

const pages = [...readFileSync(join(ROOT, 'sitemap.xml'), 'utf8').matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
const stale = [];
for (const url of pages) {
  const path = url.slice(SITE.length + 1);
  const file = !path ? 'index.html' : path.endsWith('/') ? path + 'index.html' : existsSync(join(ROOT, path + '.html')) ? path + '.html' : path + '/index.html';
  const { before, html } = update(file, url);
  if (html === before) continue;
  stale.push(file);
  if (!process.argv.includes('--check')) writeFileSync(join(ROOT, file), html);
}
if (process.argv.includes('--check')) {
  if (stale.length) { console.error(`search tags out of date in ${stale.join(', ')} — run \`node assets/build-seo.mjs\``); process.exit(1); }
  console.log(`search tags current on ${pages.length} pages`);
} else console.log(`search tags: ${pages.length} pages, ${stale.length} updated`);
