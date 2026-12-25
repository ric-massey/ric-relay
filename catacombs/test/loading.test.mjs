// The loading page (page/loading.js): it comes before everything it watches, counts the right number of scripts, and
// every picture it waits for exists. A wrong count would leave the bar short or full too soon.
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
const at = f => new URL('../' + f, import.meta.url), html = readFileSync(at('index.html'), 'utf8'), js = readFileSync(at('page/loading.js'), 'utf8');
const tag = html.match(/<script src="page\/loading\.js" data-scripts="(\d+)"><\/script>/); assert(tag, 'index.html loads page/loading.js');
const after = html.slice(tag.index + tag[0].length), opt = new RegExp(js.match(/OPTIONAL = \/(.+)\/,/)[1]);
const srcs = [...after.matchAll(/<script src="([^"]+)"/g)].map(m => new URL(m[1], 'https://x.test/catacombs/').href);
assert.equal(+tag[1], srcs.filter(s => !opt.test(s)).length, 'data-scripts is how many scripts the game needs after it');
assert(srcs[0].endsWith('/draw/scraps.js'), 'its paper comes next');
assert(html.indexOf('id="loading"') < tag.index && !html.slice(0, tag.index).includes('rel="stylesheet"'), 'it is on the page before page.css, which would hold it back');
assert(srcs.filter(s => /\/page\//.test(s)).at(-1).endsWith('/page/tutorial.js') && js.includes('"/page/tutorial.js"'), 'the last of the page scripts is the one it takes as the end');
for (const f of ['draw/skull-wall.webp', 'draw/red-face.png', 'draw/red-hand-poses.png', 'draw/washer-peek.png', ...js.match(/PICTURES = \[([^\]]+)\]/)[1].match(/[\w-]+\.\w+/g).map(f => 'map/' + f)]) assert(existsSync(at(f)), f + ' exists');
const css = readFileSync(at('page/page.css'), 'utf8'); for (const f of js.match(/FONTS = \[([^\]]+)\]/)[1].match(/"[^"]+"/g)) assert(css.includes('font-family: ' + f), f + ' is a face page.css names');
/* Firefox has no way to say a build is done but a fence, and stops drawing while it builds (Ric, 2026-12-22): it is never
   asked without one, and the whole light is not begun at the start (README, "The light on Windows") */
const view = readFileSync(at('draw/view2d.js'), 'utf8'), build = view.slice(view.indexOf('    function build() {'), view.indexOf('    function ready() {'));
assert(view.includes('gl.fenceSync(') && view.includes('canvas.getContext("webgl2"'), 'a browser without the extension gets a fence');
assert(build.includes('begin(LIGHTS.play)') && !build.includes('begin(LIGHTS.whole)'), 'only the small lights are begun at the start');
console.log('catacombs loading page: ok');
