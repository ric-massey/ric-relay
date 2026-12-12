/* The page's source for the tests that read it as text (2026-12-12): index.html used to hold its styles and its whole
   script; since the cleanup they are page/page.css and the page/*.js files it loads, in order.
   pageScript() is those scripts joined in that order, which runs as the one script they share a scope as;
   pageText() is index.html, page.css and the scripts, for a test that looks for something wherever it is. */
import { readFileSync } from 'node:fs';

const at = f => new URL('../' + f, import.meta.url);
const read = f => readFileSync(at(f), 'utf8');

export const pageFiles = () => [...read('index.html').matchAll(/<script src="(page\/[\w-]+\.js)"><\/script>/g)].map(m => m[1]);
export const pageScript = () => pageFiles().map(read).join('\n');
export const pageText = () => [read('index.html'), read('page/page.css'), pageScript()].join('\n');

/* Source flattened for a test that looks for a piece of code as text: every run of spaces and line breaks is one space,
   and none is left just inside brackets, so a call written on one line and the same call spread over several (as the
   formatter lays out a long one) read the same. Look for the one-line form. */
export const flat = s => s.replace(/\s+/g, ' ').replace(/([([]) /g, '$1').replace(/ ([)\]])/g, '$1');
