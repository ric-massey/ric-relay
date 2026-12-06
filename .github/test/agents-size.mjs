/* THE ROOT AGENTS.md STAYS SMALL, AND EVERY RULES FILE IT POINTS AT EXISTS
   ────────────────────────────────────────────────────────────────────────────
   The root AGENTS.md loads into every agent session in this repo. By
   2026-12-06 it had grown to 226 KB (about 57k tokens), most of it rules for
   one project or another, so every task, even a one-line fix, began by
   reading all of it. It was split that day (Ric: "we need to make claude run
   more efficient"): each area's rules moved into its own AGENTS.md beside its
   code, or into docs/agents/ for top-level pages. This holds the line:
   a project's rules go in its own file, and the root's index must point at
   files that are there. */

import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import assert from 'node:assert/strict';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const LIMIT = 32 * 1024;   // 45 until 2026-12-06, when the navs and Orrin moved out and it fell to 29
const root = readFileSync(join(ROOT, 'AGENTS.md'), 'utf8');

assert.ok(Buffer.byteLength(root) <= LIMIT,
  `AGENTS.md is ${Buffer.byteLength(root)} bytes, over ${LIMIT}. ` +
  `Put project-specific rules in that project's AGENTS.md (see the root's "Read this before you touch…" table).`);

const index = root.split('## Read this before you touch')[1]?.split('\n## ')[0];
assert.ok(index, 'the root AGENTS.md has lost its "Read this before you touch…" table');
const files = [...index.matchAll(/\| [^|]*\| `([^`]+\.md)`/g)].map(m => m[1]);
assert.ok(files.length >= 15, `the index names only ${files.length} rules files`);
for (const f of files) {
  assert.ok(existsSync(join(ROOT, f)), `AGENTS.md points at ${f}, which does not exist`);
  const dir = dirname(f);
  if (f.endsWith('/AGENTS.md') && !dir.startsWith('docs'))
    assert.ok(existsSync(join(ROOT, dir, 'CLAUDE.md')), `${dir}/ has an AGENTS.md but no CLAUDE.md importing it`);
}
console.log(`ok — AGENTS.md ${(Buffer.byteLength(root) / 1024).toFixed(1)} KB, ${files.length} rules files present`);
