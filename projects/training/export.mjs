/* TRAINING — build the plan file
   ────────────────────────────────────────────────────────────────────────────
   Reads the engine out of the private index.html and writes the publishable
   subset to projects/training/plan/training-plan.json.

       node projects/training/export.mjs

   ── the plan is off the website (2026-12-15) ──
   Ric: "no more plan on the website … Keep the plan somewhere and I'll modify
   it if I wanna do it again." So this writes into projects/training/plan/,
   which is gitignored and never reaches Pages. It used to write
   assets/training-plan.json, which the training pages and the Worker's run
   matcher read. To publish a plan again, see "Bringing a plan back" in
   projects/training/README.md. Everything below still applies to whatever it
   writes.

   ── the one rule this file exists to enforce ──
   It is an ALLOWLIST. Every field that reaches the public file is named in
   PUBLIC_FIELDS below and nothing else survives the copy. That direction
   matters: a denylist would mean any new field added to the planning app is
   public until someone remembers to exclude it, and the planning app is edited
   far more often than this exporter is. Here, a new field is private until
   somebody deliberately adds it to the list.

   ── what is deliberately NOT here ──
   The work rota, the free-hours table, the sleep window and the Apex schedule.
   Individually those are dull; together they are a weekly timetable of when
   the house is empty, which is a different thing from a training log. They stay
   in index.html and index.html is gitignored. Do not add them to the list
   without meaning to.

   Venue names ARE included, and sessions publish on their scheduled date rather
   than once completed — both chosen deliberately. The consequence, stated once
   so it is on the record: the published file is a standing calendar of where
   this person will be, in advance. That was the call; this is the note. */

import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = dirname(fileURLToPath(import.meta.url));
const ROOT = join(HERE, '..', '..');
const SRC = join(HERE, 'index.html');
const OUT = join(HERE, 'plan', 'training-plan.json');
/* The climbing page asks one question of the plan — when is the next day out
   and where — and the plan is 200 kB. Same reasoning as climb-days.json going
   the other way: a small file for the small question. */
const CRAG_OUT = join(HERE, 'plan', 'crag-plan.json');

/* Which protocols mean "actually going somewhere to climb outside". The gym
   sessions are climbing too, so kind alone cannot answer this. */
const OUTDOOR = ['outboulder', 'outrope', 'ijams', 'ijamssolo'];

/* A gym night is climbing, but it is not a day out. The plan says which is
   which by naming a venue on every real one and leaving these without: the meta
   still opens "Gym", and the prose fallback below would read that as a place
   and file it under the next day at the crag. */
const isGym = s => !s.venue && /^gym\b/i.test((s.meta || '').trim());

/* ── the home crag does not get named ──
   Ijams is five minutes away and "Outside" is a day with no crag chosen yet.
   Between them they are most of the year, and naming the first of them turned
   the published plan into a standing list of a specific place this person will
   be on a specific date — which README.md flags as the consequence of
   publishing venues at all. Ric asked for them to read as what they ARE
   instead, on 2026-09-18.

   The distinction that survives is the one worth keeping: which rack to pack.
   Named destinations — the Red, Chattanooga, Looking Glass — still publish,
   because a trip you book time off for is the one case where the place IS the
   point. */
/* Five minutes from the house: never named in the public plan. */
const HOME_CRAG = /ijams/i;
const ROPE = ['outrope', 'ijams'];
const BOULDER = ['outboulder', 'ijamssolo'];
const GENERIC = /^(ijams|outside)\b/i;

/* True for a session at the home crag or at a day with nowhere chosen, whether
   the plan names that outright in `venue` or leaves it in the prose the way the
   days written before that field did. */
const unnamed = s => GENERIC.test(s.venue || '')
  || (!s.venue && (/ijams/i.test(s.title || '') || GENERIC.test((s.meta || '').trim())));

/* "Rope Day" / "Boulder Day", or null when the session is somewhere worth
   naming — the caller falls through to the real venue. */
function genericVenue(s) {
  /* Idempotent on purpose. The rewrite below replaces the title, and the title
     is one of the things `unnamed` reads to recognise a home-crag day — so a
     second pass over already-rewritten data saw no "Ijams" anywhere, called it
     a named venue, fell through to the prose parser and came back with
     nothing. The crag build's placeless guard caught it, which is what that
     guard is for. Recognising our own output closes the loop. */
  if (s.title === 'Rope Day' || s.title === 'Boulder Day') return s.title;
  if (!unnamed(s)) return null;
  const k = s.k || [];
  if (k.some(x => ROPE.includes(x))) return 'Rope Day';
  if (k.some(x => BOULDER.includes(x))) return 'Boulder Day';
  return null;
}

/* The crag is in the prose as well as the venue field, so fixing one alone
   leaves the other saying it: the title "Ijams — route laps" and a meta of
   "Outside · Ijams" both name the place the venue no longer does. The title
   becomes the label; the meta keeps whatever it said that was not a place —
   the light left, the conditions — and loses the segments that were. */
function publicTitle(s) {
  return genericVenue(s) || s.title;
}
function publicMeta(s) {
  if (!genericVenue(s)) return s.meta;
  return (s.meta || '').split('·').map(x => x.trim())
    .filter(x => x && !GENERIC.test(x))
    .join(' · ');
}

/* The protocol library names it too, and that one is worse than a title: the
   `ijams` spec is a description of a specific crag — how many routes, what the
   rock is, which way it faces — which identifies the place to anyone local far
   better than the word does. It opens under every Rope Day.

   The exercises stay. "Working route at limit, 3–4 burns" is generic climbing
   instruction and is the useful half; only the name and the crag's description
   are replaced. */
/* `key` renames the protocol's key as well — the key IS the crag's name, and
   it rode along on every home-crag day in `k` (bug sweep B2-4). */
const RENAME_PROTO = {
  ijams:     { key: 'sportcrag', n: 'Sport crag session', spec: null },
  ijamssolo: { key: 'solohighball', n: 'Solo — easy highballs', spec: null },
};
const publicKey = k => (RENAME_PROTO[k] && RENAME_PROTO[k].key) || k;

/* The plan names the venue outright now, so that is what is used.

   The prose parsing behind it is for the days written before the field existed,
   where the venue landed in a different place depending on the day: Obed days
   name the crag in the meta, between the duration and the conditions, while
   Ijams days carry it in the title. Those days are in the past and will not be
   rewritten, so the fallback stays rather than being tidied away.

   Resolved here, once, so every page downstream just reads `venue`. */
function venueOf(s) {
  const generic = genericVenue(s);
  if (generic) return generic;
  if (s.venue) return s.venue;
  const seg = (s.meta || '').split('·').map(x => x.trim()).find(x =>
    x && !/^[\d.,–—-]+\s*(h|min)\b/.test(x)
      && !/conditions$/i.test(x)
      && !/of light|dusk|away|send day/i.test(x));
  if (seg) return seg;
  if (/Ijams/i.test(s.title)) return 'Ijams Crag';
  return null;
}

/* ── the allowlist ── */
/* `url` and `urlLabel` hang a link off a session — the entry page on the flag
   that says the marathon gets more expensive after the 30th. A link is the one
   published field that sends a reader somewhere this repo does not control, so
   it is named here deliberately rather than riding in on the prose: whatever
   the private app puts in it goes out verbatim. The page follows http and https
   only, so a typo cannot become a `javascript:` URL on a public page. */
const PUBLIC_FIELDS = ['slot', 'kind', 'title', 'meta', 'key', 'k', 'url', 'urlLabel', 'venue'];

/* Protocols are published as a LIBRARY, once, with sessions referencing them by
   key — inlining them per day would repeat the same twenty exercises across 364
   entries for no reason.

   What crosses: the name, the dose table, the exercise list, and the how-to cue
   for each movement. All of it is generic instruction — "Romanian deadlift,
   3 × 8" is not personal information.

   What does NOT cross: the `d` commentary and the `warn` notes. Those are where
   the personal reasoning lives — which wrist is the worse one, whose shoulder
   cannot do dips, which experiment was run on whose knees, what the job is. The
   exercises are what to do; the commentary is about the person doing them, and
   only the private app carries it. */
const PUBLIC_PROTO_FIELDS = ['n', 'spec'];

/* ── what an exercise panel is for ──
   Open a session on the public page and you want one thing: what to actually
   do. Three kinds of content are not that, and all three used to arrive anyway
   because the private app hangs them off the session as protocols —

     the readiness check   a four-question self-score, not a session
     the warm-up           twenty minutes of it, in front of every climb
     the logistics         the drive to the Obed, the leaving time, skin care

   — and all three are IDENTICAL every day, which is what makes them noise. The
   one hard thing the day is built around ended up below a fold of things that
   never change and that he does not need telling. He warms up. He knows the
   drive. None of it stops being true, it just stops being published; the
   private app still carries the lot. */
const DROP_PROTOS = new Set(['readiness', 'warmup', 'obed', 'skin']);

/* The same three arrive a second way: as ROWS inside protocols that are
   otherwise real. Every outdoor session opens with "Full warm-up sequence".
   Anchored at the start of the name on purpose — headgame's "Practice falls,
   progressively longer, on a warm-up route" is an exercise that merely
   mentions one, and a loose match would take it out with the rest. */
const DROP_EX = [/^(full\s+)?warm.?[-\s]?up/i, /^Leave the house/i, /^Eat and drink on the drive/i];

/* Spec rows about getting there rather than about the session. */
const DROP_SPEC = new Set(['Drive', 'Door', 'Leave', 'Admin']);

/* Session titles and meta strings are prose written for one reader, and a few
   carry the planning apparatus rather than the session. These never publish. */
const PRIVATE_SESSION = [
  /^Work —/,          // the shift itself
  /^Setting — 8 h/,   // eight hours of where he works, every Wednesday
];

/* Lift the engine out of the page — same boundary the test harness uses, so
   there is one definition of "the engine" and no build step to keep in sync. */
const src = readFileSync(SRC, 'utf8');
const start = src.indexOf('<script>') + '<script>'.length;
const end = src.indexOf('const $ = s => document.querySelector');
if (end < 0) { console.error('Could not find the render boundary in index.html'); process.exit(2); }
const engine = src.slice(start, end);

const A = new Function(engine + ';return {buildDay,iso,dateOf,phaseOf,MILEAGE,isDeload,CONFIG,PHASES,PROTO};')();

/* HOWTO sits below the render boundary, so it is lifted separately. It is a
   flat map of exercise name -> one-sentence cue, and it is what makes the
   published list usable without a video or a coach. */
const HOWTO = new Function(
  src.slice(src.indexOf('const HOWTO'), src.indexOf('function exBlock')) + ';return HOWTO;'
)();

const protocols = {};
for (const [key, p] of Object.entries(A.PROTO)) {
  if (!p || !p.n) continue;
  if (DROP_PROTOS.has(key)) continue;
  const out = {};
  for (const f of PUBLIC_PROTO_FIELDS) if (p[f] !== undefined) out[f] = p[f];
  if (out.spec) out.spec = Object.fromEntries(Object.entries(out.spec).filter(([k]) => !DROP_SPEC.has(k)));
  const rename = RENAME_PROTO[key];
  if (rename) {
    out.n = rename.n;
    if (rename.spec === null) delete out.spec; else if (rename.spec) out.spec = rename.spec;
  }
  /* [name, dose, cue] — the cue is looked up here rather than shipped as a
     second map, so the page has nothing to join at runtime. */
  if (p.ex && p.ex.length) {
    const ex = p.ex.filter(([name]) => !DROP_EX.some(re => re.test(name)));
    if (ex.length) out.ex = ex.map(([name, dose]) => [name, dose, HOWTO[name] || null]);
  }
  protocols[publicKey(key)] = out;
}

const days = [];
for (let w = 1; w <= 52; w++) {
  for (let d = 0; d < 7; d++) {
    const day = A.buildDay(w, d);
    const sessions = day.sessions
      .filter(s => !PRIVATE_SESSION.some(re => re.test(s.t)))
      /* A card with no real content is scaffolding, not a session. */
      .filter(s => s.kind !== 'rest' || /rest|easy day|recovery/i.test(s.t))
      .map(s => {
        const out = {};
        for (const f of PUBLIC_FIELDS) {
          /* title and meta go through the generic-venue rewrite on the way
             out, so the home crag is not named in the plan either. */
          const v = f === 'title' ? publicTitle({ ...s, title: s.t, meta: s.m })
                  : f === 'meta' ? publicMeta({ ...s, title: s.t, meta: s.m })
                  : f === 'venue' && s[f] && HOME_CRAG.test(s[f])
                    ? (genericVenue({ ...s, title: s.t, meta: s.m }) || 'Rope Day')
                  : s[f];
          if (v !== undefined && v !== null) out[f] = v;
        }
        /* Point only at protocols that still exist, or the page would carry
           364 days of keys resolving to nothing. */
        if (out.k) out.k = out.k.map(publicKey).filter(k => protocols[k]);
        /* ── the tick key ──
           A tick is stored against this id, so it has to mean the same session
           tomorrow as it did today. It used to be the session's INDEX, which
           is stable only until the plan changes: the Sunday/Monday swap moved
           the sessions on 94 days, and any tick on one of those would have
           silently become a tick on whatever landed in that slot instead —
           "climbed" quietly turning into "ran". Nothing would look broken,
           which is the worst kind of wrong.

           Slot plus kind is the identity that survives: it is what the session
           IS — the morning body session, the day's climb, the evening run —
           rather than where it sits or what it is called. Titles carry
           mileage and mileage changes; positions move whenever the week is
           reshaped. Neither of those touches this. */
        out.id = `${out.slot || ''}-${out.kind || ''}`
          .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        return out;
      });
    days.push({
      date: A.iso(A.dateOf(w, d)),
      week: w,
      phase: A.phaseOf(w).name,
      deload: A.isDeload(w),
      miles: undefined,
      sessions
    });
  }
}

/* Weekly mileage is a training number and publishes; it is attached per week
   rather than per day so the public page can show a total without implying a
   route or a time of day. */
const weeks = {};
for (let w = 1; w <= 52; w++) weeks[w] = { miles: A.MILEAGE[w], phase: A.phaseOf(w).name, deload: A.isDeload(w) };

const out = {
  generated: new Date().toISOString().slice(0, 10),
  start: A.CONFIG.startDate,
  phases: A.PHASES.map(p => ({ name: p.name, sub: p.sub, w0: p.w0, w1: p.w1, key: p.key, goal: p.goal })),
  protocols,
  weeks,
  days: days.map(({ miles, ...rest }) => rest)
};

/* Nothing is written until every guard below has passed: they used to run
   after both files were on disk, so a refused export left the leak sitting
   there, ready to commit (bug sweep B2-5). */

/* ── the crag index ──
   Every outdoor day in the year, with where it is. The climbing page shows the
   next one; nothing else in here is worth 200 kB to answer that. */
const cragDays = [];
for (const d of days) {
  for (const s of d.sessions) {
    /* A day out is one the plan sent somewhere: an outdoor protocol, or a venue
       named outright. The second half matters — the Looking Glass multipitch
       carries no protocol at all and is still the most a day out of any of
       them. The gym nights are climbing and go nowhere, so they are neither. */
    if (isGym(s)) continue;
    if (!s.venue && !(s.k || []).some(k => OUTDOOR.includes(k))) continue;
    cragDays.push({ date: d.date, title: publicTitle(s), venue: venueOf(s), meta: publicMeta(s) || '' });
  }
}
/* A day out with nowhere attached would render as "Next: Saturday, at" — so
   fail the build instead of shipping the gap. */
const placeless = cragDays.filter(c => !c.venue);
if (placeless.length) {
  console.error('REFUSING TO PUBLISH — outdoor days with no venue resolved:');
  placeless.slice(0, 5).forEach(c => console.error(`  · ${c.date} "${c.title}" meta="${c.meta}"`));
  process.exit(1);
}
const crag = { generated: out.generated, days: cragDays };

/* ── the guard ──
   Fail loudly rather than publish a leak. If any of these strings reach the
   output, something private has been added to the allowlist by accident. */
const text = JSON.stringify(out);
const cragText = JSON.stringify(crag);
const LEAKS = [
  ['work rota', /2:30 to 7:45|Gym desk/i],
  ['free hours', /\d+h\d\d free|free time/i],
  ['sleep window', /wake 7|bed 23|lights out/i],
  ['gaming schedule', /apex/i],
  ['home-relative drive times', /30 min each way to REI/i],
  ['the home crag', HOME_CRAG],
];
const hits = LEAKS.filter(([, re]) => re.test(text) || re.test(cragText));
if (hits.length) {
  console.error('REFUSING TO PUBLISH — private content reached the output:');
  hits.forEach(([name]) => console.error('  · ' + name));
  process.exit(1);
}

/* ── the tick-key guard ──
   Two sessions on one day sharing an id would share a tick: ticking one would
   tick the other, and there is no way to tell from the page that it happened.
   Slot+kind is unique across all 364 days today, and this exists so that stays
   true — if a phase ever authors two runs in one slot, this stops the build
   rather than letting the ambiguity reach the log. */
const clashes = [];
for (const d of out.days) {
  const seen = new Map();
  for (const s of d.sessions) {
    if (seen.has(s.id)) clashes.push(`${d.date}: "${seen.get(s.id)}" and "${s.title}" both id "${s.id}"`);
    seen.set(s.id, s.title);
  }
}
if (clashes.length) {
  console.error('REFUSING TO PUBLISH — two sessions in a day share a tick key:');
  clashes.slice(0, 10).forEach(c => console.error('  · ' + c));
  console.error(`  (${clashes.length} total). Give one of them a distinct slot or kind.`);
  process.exit(1);
}

mkdirSync(dirname(OUT), { recursive: true });
writeFileSync(OUT, text);
writeFileSync(CRAG_OUT, cragText);

const bytes = Buffer.byteLength(text);
console.log(`wrote ${OUT.replace(ROOT + '/', '')} — ${days.length} days, ${(bytes / 1024).toFixed(0)} kB`);
console.log(`fields published: ${PUBLIC_FIELDS.join(', ')}`);
console.log('leak guard: clean');
