#!/usr/bin/env node
/* TRAINING — freeze what got done, before the plan leaves the site
   ────────────────────────────────────────────────────────────────────────────
   Run once, on 2026-12-15, when the plan came off the website (Ric: "no more
   plan on the website … All past stuff can stay"). A tick in the log is stored
   against a session id like `morning-body`, and only the plan knew that id
   meant "Wind-down" — so without the plan the past ticks would have nothing
   to say. This writes down, for every day up to today, the sessions that were
   actually ticked, by title, into assets/training/history.json. That file is
   a record of what happened, not a schedule: no unticked session, no future
   day, no slot, venue or prescription goes into it.

       node projects/training/freeze-history.mjs [path/to/training-plan.json]

   Reads the plan from the private copy (projects/training/plan/, gitignored)
   unless given another, and the ticks from the live log, as a visitor sees
   them. There is no need to run it again: nothing ticks any more. */
import { readFileSync, writeFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
const PLAN = process.argv[2] || join(ROOT, 'projects', 'training', 'plan', 'training-plan.json');
const OUT = join(ROOT, 'assets', 'training', 'history.json');
const LOG = 'https://training-log.rmbuster82.workers.dev/log';

const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const today = iso(new Date());

const plan = JSON.parse(readFileSync(PLAN, 'utf8'));
const log = (await (await fetch(LOG, { cache: 'no-store' })).json()).days || {};
const byDate = new Map((plan.days || []).map(d => [d.date, d]));

const days = {};
let n = 0;
for (const [date, st] of Object.entries(log).sort()) {
  if (date > today) continue;
  const d = byDate.get(date);
  if (!d) continue;
  const done = st.done || {};
  const out = [];
  (d.sessions || []).forEach((s, i) => {
    /* Ticks made before sessions had ids were stored by position; the page
       resolved them the same way (core.js normalizeLegacy, now gone). */
    const yes = done[s.id] === true || (done[s.id] === undefined && done[String(i)] === true);
    if (!yes) return;
    const via = st.auto && st.auto[s.id];
    out.push({
      kind: s.kind,
      title: s.title,
      ...(via ? { via: via === true ? 'strava' : String(via) } : {})
    });
  });
  if (out.length) { days[date] = out; n += out.length; }
}

writeFileSync(OUT, JSON.stringify({ frozen: today, days }, null, 1) + '\n');
console.log(`wrote ${n} ticked sessions over ${Object.keys(days).length} days to ${OUT}`);
