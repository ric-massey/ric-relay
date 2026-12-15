/* TRAINING log service — assertions
   ────────────────────────────────────────────────────────────────────────────
   The whole security model of the public training feed is "the Worker rejects
   writes without the token", so that claim is worth a test that runs without a
   Cloudflare account.

       node worker/test.mjs

   Exits non-zero on any failure. */

import worker, { TrainingLog } from './worker.mjs';
import { memoryBucket } from './r2-memory.mjs';

const TOKEN = 'test-token-long-enough-to-be-real';
let failures = 0;
const ok = (cond, msg) => { console.log((cond ? '  PASS  ' : '  FAIL  ') + msg); if (!cond) failures++; };

function fresh(extra) {
  const mem = new Map();
  return new TrainingLog({
    storage: {
      get: async k => mem.get(k),
      put: async (k, v) => { mem.set(k, v); },
      delete: async k => { mem.delete(k); },
      list: async ({ prefix }) => new Map([...mem].filter(([k]) => k.startsWith(prefix)))
    }
  }, { LOG_TOKEN: TOKEN, ...extra });
}

const req = (method, path, body, token) => new Request('https://x' + path, {
  method,
  headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), 'content-type': 'application/json' },
  ...(body ? { body: JSON.stringify(body) } : {})
});

const log = fresh();
const call = async (...a) => { const r = await log.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

console.log('\nRULE  a write without the right token changes nothing');
{
  ok((await call('POST', '/log/2026-08-16', { done: { 0: true } })).status === 401, 'no token is rejected');
  ok((await call('POST', '/log/2026-08-16', { done: { 0: true } }, 'wrong')).status === 401, 'wrong token is rejected');
  ok((await call('POST', '/log/2026-08-16', { done: { 0: true } }, TOKEN.slice(0, -1))).status === 401, 'prefix of the token is rejected');
  const after = await call('GET', '/log/2026-08-16');
  ok(Object.keys(after.body.done).length === 0, 'nothing was written by any of them');
}

console.log('\nRULE  a write with the token is stored and readable by anyone');
{
  const w = await call('POST', '/log/2026-08-16', { done: { 1: true } }, TOKEN);
  ok(w.status === 200, 'accepted');
  const r = await call('GET', '/log/2026-08-16');
  ok(r.body.done['1'] === true, 'readable without any token at all');
}

console.log('\nRULE  notes are public by default and private ones never leave');
{
  await call('POST', '/log/2026-08-17', {
    notes: [
      { id: 'a', text: 'shared note' },
      { id: 'b', text: 'PRIVATE-CANARY', public: false }
    ]
  }, TOKEN);
  const r = await call('GET', '/log/2026-08-17');
  ok(r.body.notes.length === 1, 'one of the two notes is published');
  ok(r.body.notes[0].id === 'a', 'the default-public one');
  ok(!JSON.stringify(r.body).includes('PRIVATE-CANARY'), 'the private one is absent from the whole response');
  const all = await call('GET', '/log');
  ok(!JSON.stringify(all.body).includes('PRIVATE-CANARY'), 'and absent from the full-log read too');
}

console.log('\nRULE  a note is added by id, never by replacing the day (bug sweep B2-1)');
{
  await call('POST', '/log/2026-08-20', { notes: [{ id: 'p', text: 'PRIVATE-KEEP', public: false }] }, TOKEN);
  await call('POST', '/log/2026-08-20', { addNote: { id: 'n1', text: 'from the phone' } }, TOKEN);
  await call('POST', '/log/2026-08-20', { addNote: { id: 'n2', text: 'from the laptop' } }, TOKEN);
  const mine = await call('GET', '/log/2026-08-20', null, TOKEN);
  ok(mine.body.notes.map(n => n.id).join() === 'p,n1,n2', 'every note survives, the private one included');
  await call('POST', '/log/2026-08-20', { addNote: { id: 'n2', text: 'from the laptop' } }, TOKEN);
  ok((await call('GET', '/log/2026-08-20', null, TOKEN)).body.notes.length === 3, 'a replay of the same note is the same note');
}

console.log('\nRULE  the owner can re-read his own private notes');
{
  /* Without this the author writes a private note, reloads, and it is gone —
     filtered by the same rule that hides it from everyone else. */
  const mine = await call('GET', '/log/2026-08-17', null, TOKEN);
  ok(mine.body.notes.length === 2, 'the token returns both notes');
  ok(JSON.stringify(mine.body).includes('PRIVATE-CANARY'), 'including the private one');
  const theirs = await call('GET', '/log/2026-08-17');
  ok(theirs.body.notes.length === 1, 'and a visitor still sees only one');

  const mineAll = await call('GET', '/log', null, TOKEN);
  ok(JSON.stringify(mineAll.body).includes('PRIVATE-CANARY'), 'full-log read honours the token too');

  const wrong = await call('GET', '/log/2026-08-17', null, 'wrong-token');
  ok(!JSON.stringify(wrong.body).includes('PRIVATE-CANARY'), 'a wrong token gets the public view, not an error');
}

console.log('\nRULE  a write echoes the owner view so nothing vanishes on save');
{
  const w = await call('POST', '/log/2026-08-19', { notes: [{ id: 'p', text: 'SECRET-ECHO', public: false }] }, TOKEN);
  ok(JSON.stringify(w.body).includes('SECRET-ECHO'), 'the POST response returns the private note to its author');
  const pub = await call('GET', '/log/2026-08-19');
  ok(!JSON.stringify(pub.body).includes('SECRET-ECHO'), 'but the public read still hides it');
}

console.log('\nRULE  two devices writing the same day do not erase each other');
{
  await call('POST', '/log/2026-08-18', { done: { 1: true } }, TOKEN);
  await call('POST', '/log/2026-08-18', { done: { 2: true } }, TOKEN);
  const r = await call('GET', '/log/2026-08-18');
  ok(r.body.done['1'] && r.body.done['2'], 'both ticks survive the merge');
}

console.log('\nRULE  the password check answers immediately and says nothing else');
{
  const good = await call('POST', '/auth', { password: TOKEN });
  ok(good.status === 200 && good.body.ok === true, 'right password is accepted');
  const bad = await call('POST', '/auth', { password: 'hunter2' });
  ok(bad.status === 401, 'wrong password is rejected');
  ok(!JSON.stringify(bad.body).includes(TOKEN.slice(0, 6)), 'the rejection leaks nothing about the real one');
  ok((await call('POST', '/auth', {})).status === 401, 'no password is rejected');
  ok((await call('GET', '/auth')).status === 405, 'auth is POST only');
}

console.log('\nRULE  climbing days are public to read and token-gated to write');
{
  const day = { area: 'Ijams Crag', routes: [{ name: 'Some Route', grade: '5.11a', outcome: 'sent' }] };
  ok((await call('POST', '/climb/2026-08-16', day)).status === 401, 'a visitor cannot add a climbing day');
  const w = await call('POST', '/climb/2026-08-16', day, TOKEN);
  ok(w.status === 200 && w.body.area === 'Ijams Crag', 'the owner can');
  const r = await call('GET', '/climb/2026-08-16');
  ok(r.body && r.body.routes.length === 1, 'and anyone can read it back');
  ok(r.body.source === 'web', 'tagged as web-added so it can be told from climbs.md');
  ok(!!r.body.lastClimbAdded && r.body.lastClimbAdded === r.body.updated,
    'new climbs are stamped when saved, even for a backdated outing');

  const legacyStamp = '2026-08-19T22:30:00.000Z';
  const { lastClimbAdded, ...legacyDay } = r.body;
  await log.state.storage.put('c:2026-08-16', { ...legacyDay, updated: legacyStamp });
  const edit = await call('POST', '/climb/2026-08-16', { ...day, notes: 'Rain stopped' }, TOKEN);
  ok(edit.body.lastClimbAdded === legacyStamp && edit.body.updated !== legacyStamp,
    'an edit advances the save time while retaining the previous climb stamp');
  const repeat = await call('POST', '/climb/2026-08-16', {
    ...day, routes: [{ ...day.routes[0], repeats: 2 }]
  }, TOKEN);
  ok(repeat.body.lastClimbAdded === repeat.body.updated && repeat.body.lastClimbAdded !== legacyStamp,
    'adding a repeat to the same day advances the climb stamp');
  const emptyDay = await call('POST', '/climb/2026-08-19', { area: 'Some Crag' }, TOKEN);
  ok(emptyDay.body.lastClimbAdded === null, 'an outing with no climbs has no climb stamp');

  /* A day off a phone has to survive the trip with everything a day in
     climbs.md has: the style it went in, how many goes, the sector, the star.
     Dropping any of them here would make a web day a second-class one on every
     page that reads it, which is the thing add.html exists not to do. */
  const full = {
    area: 'Red River Gorge', region: 'PMRP', people: 'Dorcey', pitches: 3,
    md: '# 08/17/26\n-\n## Red River Gorge\n### PMRP\n#### The Shire\nGold Rush - 5.11d (redpoint, x4)',
    routes: [{
      name: 'Gold Rush', grade: '5.11d', gradeKind: 'rope', gradeRank: 47,
      styles: ['redpoint'], outcome: 'sent', repeats: 4, star: true,
      note: 'greasy', wall: 'The Shire'
    }]
  };
  const f = await call('POST', '/climb/2026-08-17', full, TOKEN);
  const fr = (await call('GET', '/climb/2026-08-17')).body.routes[0];
  ok(f.status === 200 && f.body.md.startsWith('# 08/17/26'),
    'the markdown the page would have written is kept as the record');
  ok(fr.gradeRank === 47 && fr.gradeKind === 'rope', 'the grade keeps its rank, so it can be ranked');
  ok(fr.styles[0] === 'redpoint' && fr.repeats === 4, 'the style and the number of goes survive');
  ok(fr.star === true && fr.wall === 'The Shire', 'so do the star and the sector');

  const junk = await call('POST', '/climb/2026-08-18', {
    area: 'Nowhere',
    routes: [{ name: 'X', styles: ['sandbagged', 'flash'], outcome: 'dyno', repeats: 500 }]
  }, TOKEN);
  const jr = junk.body.routes[0];
  ok(JSON.stringify(jr.styles) === '["flash"]', 'a style nobody climbs in is dropped');
  ok(jr.outcome === 'sent' && jr.repeats === 99, 'and a nonsense outcome or count is clamped, not stored');
  await call('POST', '/climb/2026-08-17', { remove: true }, TOKEN);
  await call('POST', '/climb/2026-08-18', { remove: true }, TOKEN);

  const all = await call('GET', '/climb');
  ok(!!all.body.days['2026-08-16'], 'it appears in the full climbing read');

  ok((await call('POST', '/climb/2026-08-20', { area: '' }, TOKEN)).status === 400, 'an empty day is refused');
  ok((await call('POST', '/climb/2026-08-16', { remove: true }, TOKEN)).status === 200, 'the owner can remove a mistake');
  ok((await call('GET', '/climb/2026-08-16')).body === null, 'and it is gone');
}

console.log('\nRULE  races are public to read, and only the owner adds or removes one');
{
  const race = { date: '2027-03-14', name: 'Knoxville Half', distance: 'Half marathon',
                 note: 'Goal under 1:30', url: 'javascript:alert(1)', city: 'Knoxville' };
  ok((await call('POST', '/races', race)).status === 401, 'a visitor cannot add a race');

  const w = await call('POST', '/races', race, TOKEN);
  ok(w.status === 200 && w.body.item.id === '2027-03-14-knoxville-half',
     'the owner can, and the id is the date and a slug of the name');
  ok(w.body.item.url === '', 'a link that is not http(s) is dropped');
  ok(w.body.item.city === undefined, 'and a field nobody asked for is not stored');

  const all = await call('GET', '/races');
  ok(all.status === 200 && all.body.items['2027-03-14-knoxville-half'].distance === 'Half marathon',
     'anyone can read the races back');

  ok((await call('POST', '/races', { date: '14/03/2027', name: 'X' }, TOKEN)).status === 400,
     'a date that is not YYYY-MM-DD is refused');
  ok((await call('POST', '/races', { date: '2027-03-14', name: '  ' }, TOKEN)).status === 400,
     'so is a race with no name');

  const edit = await call('POST', '/races/2027-03-14-knoxville-half',
    { date: '2027-03-14', name: 'Knoxville Half Marathon', distance: '13.1 mi' }, TOKEN);
  ok(edit.body.item.id === '2027-03-14-knoxville-half' && edit.body.item.distance === '13.1 mi',
     'an edit posted to an id stays on that id');
  ok(Object.keys((await call('GET', '/races')).body.items).length === 1, 'and does not add a second race');

  ok((await call('POST', '/races/2027-03-14-knoxville-half', { remove: true })).status === 401,
     'a visitor cannot remove one');
  ok((await call('POST', '/races/2027-03-14-knoxville-half', { remove: true }, TOKEN)).status === 200,
     'the owner can');
  ok(Object.keys((await call('GET', '/races')).body.items).length === 0, 'and it is gone');
}

console.log('\nRULE  the tick list is public to read and token-gated to write');
{
  const route = { name: 'Cobra Crack', grade: '5.14b', style: 'Trad',
                  crag: 'Squamish', wall: 'Cirque of the Uncrackables', lengthFt: 100 };
  ok((await call('POST', '/todo', route)).status === 401, 'a visitor cannot add to the list');

  const w = await call('POST', '/todo', route, TOKEN);
  ok(w.status === 200 && w.body.item.id === 'cobra-crack-squamish',
     'the owner can, and the id is a slug of the name and the crag');

  const all = await call('GET', '/todo');
  ok(all.status === 200 && all.body.items['cobra-crack-squamish'].grade === '5.14b',
     'and anyone can read the list back');
  ok(all.body.items['cobra-crack-squamish'].source === 'web',
     'tagged as web-added so it can be told from todo.md');

  /* Two crags can have a route of the same name, so the crag is in the key. */
  const other = await call('POST', '/todo',
    { name: 'Cobra Crack', grade: '5.11', crag: 'Ijams Crag' }, TOKEN);
  ok(other.body.item.id === 'cobra-crack-ijams-crag', 'the same name at another crag is its own row');
  ok(Object.keys((await call('GET', '/todo')).body.items).length === 2, 'so both are on the list');

  /* Saving an edit has to land on the row it came from rather than making a
     second one — which is what a slug recomputed from an edited name would do. */
  const edit = await call('POST', '/todo/cobra-crack-squamish',
    { name: 'Cobra Crack', grade: '5.14', crag: 'Squamish' }, TOKEN);
  ok(edit.body.item.id === 'cobra-crack-squamish' && edit.body.item.grade === '5.14',
     'an edit posted to an id stays on that id');
  ok(Object.keys((await call('GET', '/todo')).body.items).length === 2, 'and does not fork the row');

  const tick = await call('POST', '/todo/cobra-crack-squamish',
    { name: 'Cobra Crack', crag: 'Squamish', done: true, result: 'redpoint' }, TOKEN);
  ok(tick.body.item.done === true && /^\d{4}-\d{2}-\d{2}$/.test(tick.body.item.tickDate),
     'ticking one dates it');
  const again = await call('POST', '/todo/cobra-crack-squamish',
    { name: 'Cobra Crack', crag: 'Squamish', done: true, tickDate: '' }, TOKEN);
  ok(again.body.item.tickDate === tick.body.item.tickDate,
     'and re-saving it does not move the day it was done on');

  ok((await call('POST', '/todo', { name: '' }, TOKEN)).status === 400, 'a nameless route is refused');
  ok((await call('POST', '/todo/cobra-crack-squamish', { remove: true }, TOKEN)).status === 200,
     'the owner can remove one');
  ok(!(await call('GET', '/todo')).body.items['cobra-crack-squamish'], 'and it is gone');
}

console.log('\nRULE  guessing gets throttled, and the throttle refuses the right password too');
{
  const t = fresh();
  const hit = async (...a) => { const r = await t.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  /* Nine wrong guesses must not lock out a correct tenth — the limit has to be
     generous enough that a typo or two costs nothing. */
  for (let i = 0; i < 9; i++) await hit('POST', '/auth', { password: 'guess' + i });
  ok((await hit('POST', '/auth', { password: TOKEN })).status === 200, 'the right password still works after 9 misses');

  const t2 = fresh();
  const hit2 = async (...a) => { const r = await t2.fetch(req(...a)); return { status: r.status, body: await r.json() }; };
  for (let i = 0; i < 10; i++) await hit2('POST', '/auth', { password: 'guess' + i });
  ok((await hit2('POST', '/auth', { password: 'guess-again' })).status === 429, 'the tenth miss closes the door on wrong guesses');

  /* THE ORACLE. This suite used to assert the opposite of the next three lines
     — "the right password still works mid-lockout" — on the argument that the
     owner must never be locked out. With that rule a script needed only to keep
     guessing through the lockout: every wrong guess got a 429 and the right one
     got a 200, so the throttle delayed nothing and the status code announced
     the hit. It was reproduced on 2026-09-24 with the token `hunter42`: guess
     43 returned 200 while the door was "closed". A throttle that examines the
     credential at all while it is tripped is not a throttle. */
  const right = await hit2('POST', '/auth', { password: TOKEN });
  const wrong = await hit2('POST', '/auth', { password: 'guess-again' });
  ok(right.status === 429, 'mid-lockout the RIGHT password is refused too');
  ok(right.status === wrong.status && JSON.stringify(right.body) === JSON.stringify(wrong.body),
     'and a right guess is indistinguishable from a wrong one');
  ok((await hit2('POST', '/log/2026-08-21', { done: { 0: true } }, TOKEN)).status === 429,
     'a write with the right token is refused unread during the lockout');
  ok((await hit2('GET', '/log/2026-08-21', null, TOKEN)).status === 429,
     'and so is a read that presents it');
  ok((await hit2('GET', '/log/2026-08-21')).status === 200,
     'while a visitor presenting nothing is not throttled at all');

  /* The lockout is five minutes, not forever: this is what keeps "anyone can
     lock Ric out" a nuisance rather than a denial of service. */
  const realNow = Date.now;
  Date.now = () => realNow() + 5 * 60 * 1000 + 1;
  try {
    ok((await hit2('POST', '/auth', { password: TOKEN })).status === 200, 'five minutes later the right password works again');
    ok((await hit2('POST', '/log/2026-08-21', { done: { 0: true } }, TOKEN)).status === 200, 'and so does a write');
  } finally { Date.now = realNow; }

  /* The write path must share the counter, or it is an unthrottled oracle. */
  const t3 = fresh();
  const hit3 = async (...a) => { const r = await t3.fetch(req(...a)); return { status: r.status, body: await r.json() }; };
  for (let i = 0; i < 10; i++) await hit3('POST', '/log/2026-08-16', { done: {} }, 'bad' + i);
  ok((await hit3('POST', '/auth', { password: 'another-guess' })).status === 429, 'bad bearer tokens count toward the same limit');
}

console.log('\nRULE  the throttle outlives the object (bug sweep A2a-5)');
{
  /* An idle object is evicted on its own and every deploy starts a new one.
     With the misses kept only in memory, each restart was a fresh ten. */
  const mem = new Map();
  const storage = {
    get: async k => mem.get(k), put: async (k, v) => { mem.set(k, v); },
    delete: async k => { mem.delete(k); },
    list: async ({ prefix }) => new Map([...mem].filter(([k]) => k.startsWith(prefix)))
  };
  const first = new TrainingLog({ storage }, { LOG_TOKEN: TOKEN });
  for (let i = 0; i < 10; i++) await first.fetch(req('POST', '/auth', { password: 'guess' + i }));
  const second = new TrainingLog({ storage }, { LOG_TOKEN: TOKEN });   // evicted, started again
  ok((await second.fetch(req('POST', '/auth', { password: 'guess-again' }))).status === 429,
     'a restarted object still knows the last ten misses');
}

console.log('\nRULE  a lockout is said out loud, never served as an emptied page');
{
  /* Two wrong ways to handle the owner during a lockout, both seen here:
       - authed() returning false and the read falling through to the public
         view: a 200 with his private notes stripped, which reads as data loss;
       - the right token being examined and let through, which is the oracle
         above.
     The right shape is a 429 for anyone presenting a credential, and the
     public view, unchanged, for anyone presenting none. */
  const t = fresh();
  const hit = async (...a) => { const r = await t.fetch(req(...a)); return { status: r.status, body: await r.json() }; };
  await hit('POST', '/log/2026-08-22', { notes: [{ id: 'x', text: 'LOCKOUT-CANARY', public: false }] }, TOKEN);
  for (let i = 0; i < 12; i++) await hit('POST', '/auth', { password: 'nope' + i });
  const mine = await hit('GET', '/log/2026-08-22', null, TOKEN);
  ok(mine.status === 429, 'the owner is told he is locked out');
  ok(!JSON.stringify(mine.body).includes('LOCKOUT-CANARY') && mine.body.done === undefined,
     'and is not handed a page that looks like his notes vanished');
  const theirs = await hit('GET', '/log/2026-08-22');
  ok(theirs.status === 200 && !JSON.stringify(theirs.body).includes('LOCKOUT-CANARY'),
     'a visitor still gets the public view, without the note');
  const realNow = Date.now;
  Date.now = () => realNow() + 5 * 60 * 1000 + 1;
  try {
    const later = await hit('GET', '/log/2026-08-22', null, TOKEN);
    ok(JSON.stringify(later.body).includes('LOCKOUT-CANARY'), 'and once the window passes the owner sees his note');
  } finally { Date.now = realNow; }
}

console.log('\nRULE  malformed input is refused rather than stored');
{
  ok((await call('GET', '/log/not-a-date')).status === 400, 'bad date shape');
  ok((await call('POST', '/log', { done: {} }, TOKEN)).status === 400, 'POST with no date');
  ok((await call('GET', '/nope')).status === 404, 'unknown path');
  ok((await call('DELETE', '/log/2026-08-16', null, TOKEN)).status === 405, 'unsupported method');
}

/* ══ STRAVA ════════════════════════════════════════════════════════════════
   The auto-tick answers a webhook that ANYONE can POST to — Strava does not
   sign its events — and it reads activities that carry the exact route Ric ran.
   Those are the two things worth pinning down: a stranger's event must achieve
   nothing, and no coordinate may ever reach storage. */

const ATHLETE = 4242;

/* A day with a run session, a day with only climbing. Enough to tell "ticked
   the right thing" from "ticked something". */
const PLAN = {
  days: [
    { date: '2026-08-17', sessions: [
      { slot: 'MORNING', kind: 'body', id: 'morning-body', title: 'Morning practice' },
      { slot: 'MORNING', kind: 'run', id: 'morning-run', title: 'Long run — 7 mi' }
    ] },
    { date: '2026-08-18', sessions: [
      { slot: 'MORNING', kind: 'climb', id: 'morning-climb', title: 'Kilter pyramids' }
    ] }
  ]
};

/* A real activity as the API returns one — including the three fields that must
   never come out the other side. */
const activity = (over = {}) => ({
  id: 900001,
  name: 'Morning Run',
  sport_type: 'Run',
  type: 'Run',
  distance: 11265,
  moving_time: 3120,
  elapsed_time: 3200,
  total_elevation_gain: 88,
  start_date_local: '2026-08-17T06:12:00Z',
  athlete: { id: ATHLETE },
  average_speed: 3.61,
  max_speed: 4.9,
  average_heartrate: 152.4,
  max_heartrate: 176,
  has_heartrate: true,
  average_cadence: 84.2,
  calories: 812,
  suffer_score: 121,
  device_name: 'Garmin Forerunner 265',
  kudos_count: 4,
  pr_count: 1,
  /* Splits carry a place name in `name` on some Strava payloads and always
     carry fields nobody here reviewed. The fixture puts one of each in, so the
     copy has something to fail to copy. */
  splits_metric: [
    { split: 1, distance: 1000, elapsed_time: 296, moving_time: 293, elevation_difference: 4, average_speed: 3.41, average_heartrate: 141, pace_zone: 2, location_city: 'Knoxville' },
    { split: 2, distance: 1000, elapsed_time: 288, moving_time: 288, elevation_difference: -2, average_speed: 3.47, average_heartrate: 149, pace_zone: 2 }
  ],
  start_latlng: [35.9606, -83.9207],
  end_latlng: [35.9611, -83.9199],
  location_city: 'Knoxville',
  timezone: '(GMT-05:00) America/New_York',
  map: { id: 'a900001', polyline: 'ojqzErfhcNSKGGCCEIAIAI?QAI' },
  ...over
});

function stravaRig(opts = {}) {
  const mem = new Map();
  const calls = [];
  const activities = opts.activities || { 900001: activity() };
  let refresh = 'seed-refresh';

  const fetch_ = async (u, init) => {
    const url = String(u);
    calls.push(url);
    if (url.includes('/oauth/token')) {
      const sent = JSON.parse(init.body);
      /* Strava rotates the refresh token. Handing back a new one every time is
         the behaviour that breaks integrations which treat the secret as the
         credential, so the fake does it. */
      if (sent.refresh_token !== refresh) return new Response('{}', { status: 400 });
      refresh = 'rotated-' + calls.length;
      return Response.json({ access_token: 'access-' + calls.length, refresh_token: refresh, expires_at: 1e12 });
    }
    if (url.includes('/api/v3/activities/')) {
      const id = url.split('/').pop();
      const a = activities[id];
      /* `{ down: true }` stands in for Strava being unreachable for that id —
         a 503, which is neither "here it is" nor "gone". */
      if (a && a.down) return new Response('{}', { status: 503 });
      return a ? Response.json(a) : new Response('{}', { status: 404 });
    }
    if (url.includes('plan')) return Response.json(opts.plan || PLAN);
    return new Response('{}', { status: 404 });
  };

  const log = new TrainingLog({
    storage: {
      get: async k => mem.get(k),
      put: async (k, v) => { mem.set(k, v); },
      delete: async k => { mem.delete(k); },
      list: async ({ prefix }) => new Map([...mem].filter(([k]) => k.startsWith(prefix))),
      getAlarm: async () => mem.get('__alarm') || null,
      setAlarm: async t => { mem.set('__alarm', t); }
    }
  }, {
    LOG_TOKEN: TOKEN,
    STRAVA_CLIENT_ID: '12345',
    STRAVA_CLIENT_SECRET: 'client-secret',
    STRAVA_REFRESH_TOKEN: 'seed-refresh',
    STRAVA_ATHLETE_ID: String(ATHLETE),
    STRAVA_VERIFY_TOKEN: 'verify-me',
    PLAN_URL: 'https://example.invalid/plan.json',
    FETCH: fetch_,
    ...(opts.env || {})
  });

  const env = {
    LOG: { idFromName: () => 'training', get: () => log },
    STRAVA_VERIFY_TOKEN: 'verify-me'
  };
  /* Through the outer Worker, so the route whitelist and the two-second
     acknowledgement are part of what is being tested. No ctx is passed, which
     makes the ingest awaited rather than backgrounded — see the note there. */
  const hit = async (method, path, body, token) => {
    const r = await worker.fetch(new Request('https://x' + path, {
      method,
      headers: { 'content-type': 'application/json', ...(token ? { authorization: 'Bearer ' + token } : {}) },
      ...(body ? { body: JSON.stringify(body) } : {})
    }), env, null);
    const text = await r.text();
    let parsed = null; try { parsed = JSON.parse(text); } catch {}
    return { status: r.status, text, body: parsed, headers: r.headers };
  };
  const event = (over = {}) => hit('POST', '/strava',
    { aspect_type: 'create', object_type: 'activity', object_id: 900001, owner_id: ATHLETE, ...over });

  return { hit, event, mem, calls, activities, log, storage: () => mem, refreshNow: () => refresh };
}

console.log('\nRULE  the re-check takes down a run hidden or deleted with no event (bug sweep A2b-2/3)');
{
  const today = new Date().toISOString().slice(0, 10);
  const r = stravaRig({ activities: { 900001: activity({ name: 'RECHECK-CANARY', start_date_local: today + 'T06:12:00Z' }) } });
  await r.event();
  ok(r.mem.get('s:' + today)?.[0]?.name === 'RECHECK-CANARY', 'the run is published');
  r.activities[900001] = activity({ name: 'RECHECK-CANARY', start_date_local: today + 'T06:12:00Z', visibility: 'followers_only' });
  await r.log.alarm();
  const after = r.mem.get('s:' + today) || [];
  ok(after.length === 1 && after[0].hidden && !JSON.stringify(after).includes('RECHECK-CANARY'),
     'Everyone → Followers sends no event, and the re-check still hides it');
  delete r.activities[900001];
  await r.log.alarm();
  ok(!r.mem.get('s:' + today) && !r.mem.get('sa:900001'), 'and a run deleted on Strava goes');
}

console.log('\nRULE  a run whose date changes leaves its old day (bug sweep A2b-4)');
{
  const r = stravaRig();
  await r.event();
  r.activities[900001] = activity({ start_date_local: '2026-08-16T06:12:00Z' });
  await r.event({ aspect_type: 'update' });
  ok(!r.mem.get('s:2026-08-17'), 'the old day no longer holds it');
  ok(r.mem.get('s:2026-08-16')?.length === 1 && r.mem.get('sa:900001') === '2026-08-16', 'the new day does, once');
}

console.log('\nRULE  forged events cannot crowd out real ones (bug sweep A2b-1)');
{
  const r = stravaRig();
  await r.event();
  for (let i = 0; i < 120; i++) await r.event({ object_id: 700000 + i });
  r.activities[900001] = activity({ visibility: 'only_me' });
  await r.event({ aspect_type: 'update', updates: { private: 'true' } });
  ok(r.mem.get('s:2026-08-17')?.[0]?.hidden === true, 'an "Only You" on a stored run lands through a flood of made-up ids');
  const before = r.calls.length;
  for (let i = 0; i < 20; i++) await r.event({ aspect_type: 'delete', object_id: 600000 + i });
  ok(r.calls.length === before, 'a delete for an id never stored costs nothing');

  const s = stravaRig({ env: { STRAVA_SUBSCRIPTION_ID: '4242' } });
  const n = s.calls.length;
  for (let i = 0; i < 120; i++) await s.event({ object_id: 700000 + i, subscription_id: 1 });
  ok(s.calls.length === n, 'with the subscription id set, forged events are dropped unread');
  await s.event({ subscription_id: 4242 });
  ok(s.mem.get('s:2026-08-17')?.length === 1, 'and the real one still lands');
}

console.log('\nRULE  a finished run ticks the session that was planned for that day');
{
  const r = stravaRig();
  const ack = await r.event();
  ok(ack.status === 200, 'the webhook is acknowledged');

  const day = await r.hit('GET', '/log/2026-08-17');
  ok(day.body.done['morning-run'] === true, 'the run session is ticked');
  ok(day.body.done['morning-body'] === undefined, 'and nothing else on the day is');
  ok(day.body.auto['morning-run'] === 'strava', 'the tick is marked as one Strava placed');

  const runs = await r.hit('GET', '/strava/2026-08-17');
  ok(runs.body.length === 1 && runs.body[0].name === 'Morning Run', 'the run itself is readable');
  ok(runs.body[0].distance === 11265, 'with the distance the page needs');
}

console.log('\nRULE  the route is published; everything else about where is still refused');
{
  /* This used to read "no coordinate ever reaches storage". Ric decided on
     2026-08-17 to publish the route so the run detail can draw a map, which
     reverses that for the polyline and only the polyline. The rest of the rule
     stands, and the point of this test is now to hold that line: a decision to
     publish the shape of a run is not a decision to publish its city. */
  const r = stravaRig();
  await r.event();
  const everything = JSON.stringify([...r.storage()]);
  ok(everything.includes('ojqzE'), 'the encoded route IS stored now, by decision');
  ok(!everything.includes('35.96'), 'but no raw start or end coordinate pair');
  ok(!everything.includes('Knoxville'), 'no city');
  ok(!everything.includes('America/New_York'), 'no timezone');

  /* Storage keeps the route; whether a given reader gets it is the next rule
     down. The owner always does, which is what proves it was stored rather
     than quietly dropped. */
  const mine = await r.hit('GET', '/strava', null, TOKEN);
  ok(mine.text.includes('ojqzE'), 'and the owner can read it back');

  const pub = await r.hit('GET', '/strava');
  ok(!pub.text.includes('35.96') && !pub.text.includes('Knoxville'),
     'a visitor still gets nothing else that says where');

  /* Refusing the whole activity would satisfy every assertion above while
     quietly shipping nothing, so say out loud that the run survived — and that
     what was dropped is the planted field, not the payload. */
  const kept = (await r.hit('GET', '/strava/2026-08-17')).body[0];
  ok(kept && kept.distance === 11265, 'the run itself is still stored');
  ok(kept.average_heartrate === 152.4 && kept.calories === 812, 'and its numbers with it');
  ok(Array.isArray(kept.splits) && kept.splits.length === 2, 'the splits are kept');
  ok(kept.splits[0].average_speed === 3.41, 'with the fields the page draws');
  ok(kept.splits[0].location_city === undefined, 'and the city planted inside a split is gone');
}

console.log('\nRULE  a run only ticks a session that actually matches it');
{
  const climbDay = stravaRig({ activities: { 900001: activity({ start_date_local: '2026-08-18T06:12:00Z' }) } });
  await climbDay.event();
  const d = await climbDay.hit('GET', '/log/2026-08-18');
  ok(Object.keys(d.body.done).length === 0, 'a run on a climbing day ticks nothing');
  ok((await climbDay.hit('GET', '/strava/2026-08-18')).body.length === 1, 'but it is still recorded and shown');

  const ride = stravaRig({ activities: { 900001: activity({ sport_type: 'Ride', type: 'Ride' }) } });
  await ride.event();
  ok(Object.keys((await ride.hit('GET', '/log/2026-08-17')).body.done).length === 0, 'a ride ticks nothing');

  /* Starting a watch by accident in a car park makes a 40-metre activity. */
  const stub = stravaRig({ activities: { 900001: activity({ distance: 120 }) } });
  await stub.event();
  ok(Object.keys((await stub.hit('GET', '/log/2026-08-17')).body.done).length === 0,
    'an accidental 120 m does not tick the long run');
}

console.log('\nRULE  a run marked private on Strava ticks its session and is not republished');
{
  /* Marking a run private is a person saying what they want. It still happened,
     so the session still ticks — but nothing about it appears on a public page,
     and its name is not even kept. */
  for (const over of [{ visibility: 'only_me' }, { visibility: 'followers_only' }, { private: true }]) {
    const r = stravaRig({ activities: { 900001: activity({ name: 'PRIVATE-RUN-CANARY', ...over }) } });
    await r.event();
    const what = JSON.stringify(over);

    ok((await r.hit('GET', '/log/2026-08-17')).body.done['morning-run'] === true,
      `${what}: the session is still ticked`);
    ok((await r.hit('GET', '/strava/2026-08-17')).body.length === 0,
      `${what}: but the run is not in the public feed`);
    ok(!JSON.stringify((await r.hit('GET', '/strava')).body).includes('PRIVATE-RUN-CANARY'),
      `${what}: and its name is nowhere in the full read`);
    ok(!JSON.stringify([...r.storage()]).includes('PRIVATE-RUN-CANARY'),
      `${what}: the name was never even stored`);
  }
}

console.log('\nRULE  a board session ticks the climbing session planned for its date');
{
  /* Kilter and Tension have no webhooks, so a clock polls and posts the dates.
     The endpoint can tick things, so it needs the token — and it matches the
     date to a session here rather than trusting the caller to say which. */
  const r = stravaRig();
  const day = '2026-08-18';                       // a climbing day in the fixture plan

  ok((await r.hit('POST', '/board', { source: 'kilter', days: [day] })).status === 401,
     'without the token it ticks nothing');

  const res = await r.hit('POST', '/board', { source: 'kilter', days: [day] }, TOKEN);
  ok(res.status === 200, 'with the token it is accepted');
  ok(res.body.ticked.length === 1, 'and it says what it ticked');

  const log = await r.hit('GET', '/log/' + day, null, TOKEN);
  ok(log.body.done['morning-climb'] === true, 'the climbing session is ticked');
  ok(log.body.auto['morning-climb'] === 'kilter', 'and marked as the board that did it');

  /* A run session on the same plan must be left alone — only climbing. */
  const runDay = await r.hit('POST', '/board', { source: 'tension', days: ['2026-08-17'] }, TOKEN);
  ok(runDay.body.ticked.length === 0, 'a board session on a day with no climbing ticks nothing');
  ok((await r.hit('GET', '/log/2026-08-17', null, TOKEN)).body.done['morning-run'] === undefined,
     'and certainly does not tick the run');

  /* Same rule as Strava: a session Ric has already decided about is his. */
  const r2 = stravaRig();
  await r2.hit('POST', '/log/' + day, { done: { 'morning-climb': false } }, TOKEN);
  await r2.hit('POST', '/board', { source: 'kilter', days: [day] }, TOKEN);
  ok((await r2.hit('GET', '/log/' + day, null, TOKEN)).body.done['morning-climb'] === false,
     'a session he unticked stays unticked when the board sync runs again');

  ok((await r.hit('POST', '/board', { source: 'nonsense', days: [day] }, TOKEN)).status === 400,
     'an unknown source is refused');
  ok((await r.hit('GET', '/board')).status === 405, 'there is no public read on this path');
}

console.log('\nRULE  the leak guard reads the fields, not the route blob');
{
  /* A polyline is a thousand characters over an alphabet that includes every
     lowercase letter, so one will eventually contain "latlng" by chance. The
     guard used to read it and throw the whole activity away — a run vanishing
     for a coincidence in a coordinate encoding. It now reads everything but. */
  const r = stravaRig({
    activities: { 900001: activity({ map: { summary_polyline: 'ab_latlng_cd~address~ef' } }) }
  });
  await r.event();
  const kept = (await r.hit('GET', '/strava/2026-08-17', null, TOKEN)).body[0];
  ok(kept, 'the run survives a polyline that reads like a field name');
  ok(kept.route === 'ab_latlng_cd~address~ef', 'with its route intact');

  /* The planted city inside a split is still caught, which is the guard doing
     the job it was actually written for — see the leak rule above. */
}

console.log('\nRULE  the route appears five minutes after the run reaches the site');
{
  /* "I don't want them to see my location when I'm training — I'm fine if they
     know I trained at 9am today." So the time of day publishes as normal, and
     the route alone waits — counted from when the Worker took the activity in,
     not from when the run started. */
  const r = stravaRig();
  await r.event();
  const DATE = '2026-08-17';

  const pub = (await r.hit('GET', '/strava/' + DATE)).body[0];
  ok(pub, 'the run is published straight away');
  ok(pub.distance === 11265 && pub.average_heartrate === 152.4, 'with its numbers');
  ok(pub.route === undefined, 'but no route in the first five minutes');
  ok(pub.start_date_local === '2026-08-17T06:12:00Z',
     'the time of day is published as normal — that part he does not mind');

  const mine = (await r.hit('GET', '/strava/' + DATE, null, TOKEN)).body[0];
  ok(mine.route !== undefined, 'signed in, Ric sees his own route immediately');

  /* Wind the arrival stamp back six minutes — the same thing the clock does on
     its own, without the suite having to wait for it. */
  const wind = async back => {
    const list = r.storage().get('s:' + DATE);
    list[0].at = new Date(Date.now() - back).toISOString();
    r.storage().set('s:' + DATE, list);
  };
  await wind(6 * 60 * 1000);
  ok((await r.hit('GET', '/strava/' + DATE)).body[0].route !== undefined,
     'six minutes later a visitor gets the map');

  /* A rename fires a fresh webhook. The run is old; its map must not vanish. */
  await r.event({ aspect_type: 'update' });
  ok((await r.hit('GET', '/strava/' + DATE)).body[0].route !== undefined,
     'and renaming it later does not put the map back behind the hold');
}

console.log('\nRULE  a private run is withheld from the world, not from the person who ran it');
{
  /* The rule is "not republished", and it was over-applied: the filter hid a
     private run from its own author, so his weekly mileage on his own page was
     short by exactly the runs he chose not to publish. Signed in he gets the
     numbers back. The name is a different matter — it was never stored, so
     there is nothing to hand over at any authorisation level. */
  const r = stravaRig({ activities: { 900001: activity({ name: 'PRIVATE-RUN-CANARY', visibility: 'only_me' }) } });
  await r.event();

  const pub = await r.hit('GET', '/strava/2026-08-17');
  ok(pub.body.length === 0, 'a visitor still sees no private run at all');

  const mine = await r.hit('GET', '/strava/2026-08-17', null, TOKEN);
  ok(mine.body.length === 1, 'the owner gets it back');
  ok(mine.body[0].distance === 11265, 'with the distance, so his mileage is his mileage');
  ok(mine.body[0].hidden === true, 'flagged, so the page can say which runs are not public');
  ok(mine.body[0].name === undefined, 'and still no name, because none was ever stored');
  ok(!mine.text.includes('PRIVATE-RUN-CANARY'), 'the canary is nowhere in the owner read either');

  /* A shared cache holding the owner's copy would undo all of the above. */
  ok(/private|no-store/.test(mine.headers.get('cache-control') || ''),
     "the owner's copy is not cacheable by anything in the middle");
  ok(/public/.test(pub.headers.get('cache-control') || ''),
     "the visitor's copy still caches as before");

  /* Splits are the one field trim() withholds from a hidden run, so even the
     owner's copy cannot leak a per-kilometre shape into a public cache later. */
  ok(mine.body[0].splits === undefined, 'no splits are kept for a private run');
}

console.log('\nRULE  a forged webhook achieves nothing');
{
  /* The callback URL is public and unauthenticated — it has to be. What makes
     that safe is that the event body is never believed: the date, the sport and
     the distance are all read back from the API with Ric's own token. */
  const other = stravaRig();
  await other.event({ owner_id: 999 });
  ok(Object.keys((await other.hit('GET', '/log/2026-08-17')).body.done).length === 0,
    "another athlete's event is dropped before it costs an API call");
  ok(other.calls.length === 0, 'and really does not call Strava at all');

  const unknown = stravaRig();
  await unknown.event({ object_id: 5 });
  ok(Object.keys((await unknown.hit('GET', '/strava')).body.days).length === 0,
    'an id the API will not return stores nothing');

  const lie = stravaRig({ activities: { 900001: activity({ athlete: { id: 777 } }) } });
  await lie.event();
  ok(Object.keys((await lie.hit('GET', '/strava')).body.days).length === 0,
    "an activity the API says belongs to someone else is refused");

  /* A forged DELETE. Both ids it needs are public: Ric's athlete id is in his
     Strava profile URL and the activity id is in this Worker's own /strava
     feed. Until 2026-09-24 this one POST un-ticked the session and wiped the
     run without a single API call — the delete path was the one branch of
     ingest() that trusted the body. */
  const vandal = stravaRig();
  await vandal.event();
  const before = vandal.calls.length;
  ok((await vandal.hit('GET', '/log/2026-08-17')).body.done['morning-run'] === true, '(a real run is on the log)');
  await vandal.event({ aspect_type: 'delete' });
  ok((await vandal.hit('GET', '/log/2026-08-17')).body.done['morning-run'] === true,
    'a delete event for a run Strava still has does not un-tick it');
  ok((await vandal.hit('GET', '/strava/2026-08-17')).body.length === 1, 'and the run stays on the log');
  ok(vandal.calls.length === before + 1, 'having been checked against the API, once');
  /* And a delete for an id nothing was ever stored under costs no API call at
     all — the feed is public, so the ids to try are free, and each lookup is
     a slice of the Strava rate limit. */
  await vandal.event({ aspect_type: 'delete', object_id: 123456 });
  ok(vandal.calls.length === before + 1, 'a delete for an unknown id is dropped before it costs an API call');

  /* "Could not ask" is not "gone". Strava being down, or the token being
     dead, must not turn a stale delete into a deletion. */
  const deaf = stravaRig();
  await deaf.event();
  deaf.activities[900001] = { down: true };
  await deaf.event({ aspect_type: 'delete' });
  ok((await deaf.hit('GET', '/strava/2026-08-17')).body.length === 1,
    'a delete the API cannot confirm keeps the run');
}

console.log('\nRULE  the webhook endpoint gives nothing else away');
{
  const r = stravaRig();
  const good = await r.hit('GET', '/strava?hub.mode=subscribe&hub.challenge=abc123&hub.verify_token=verify-me');
  ok(good.status === 200 && good.body['hub.challenge'] === 'abc123', 'the right verify token echoes the challenge');

  const bad = await r.hit('GET', '/strava?hub.mode=subscribe&hub.challenge=abc123&hub.verify_token=wrong');
  ok(bad.status === 403, 'a wrong one is refused');
  ok(!bad.text.includes('abc123'), 'and the challenge is not echoed to it');

  ok((await r.hit('POST', '/strava/2026-08-17', { name: 'fake' })).status === 405,
    'there is no public way to write an activity');
  ok((await r.hit('POST', '/strava-ingest', { object_id: 1 })).status === 404,
    'and the internal ingest path is not reachable from outside');
}

console.log('\nRULE  deleting a run on Strava takes back its own tick and no others');
{
  const r = stravaRig();
  await r.event();
  await r.hit('POST', '/log/2026-08-17', { done: { 'morning-body': true } }, TOKEN);

  /* The activity really is gone from Strava — the rig's API 404s it — because
     a delete event is checked before it is believed. */
  delete r.activities[900001];
  await r.event({ aspect_type: 'delete' });
  const after = await r.hit('GET', '/log/2026-08-17');
  ok(after.body.done['morning-run'] === undefined, 'the auto tick is gone');
  ok(after.body.done['morning-body'] === true, "but the owner's own tick on the same day stands");
  ok((await r.hit('GET', '/strava/2026-08-17')).body.length === 0, 'and the run itself is gone');
}

console.log('\nRULE  a tick the owner has touched is his, and Strava cannot take it back');
{
  /* Ric re-ticks the same session by hand — the watch died mid-run and he said
     so himself. From that moment the tick is a human's, and a later delete on
     Strava must leave it exactly where it is. */
  const r = stravaRig();
  await r.event();
  await r.hit('POST', '/log/2026-08-17', { done: { 'morning-run': true } }, TOKEN);
  const mid = await r.hit('GET', '/log/2026-08-17');
  ok(mid.body.auto['morning-run'] === undefined, 'touching it clears the Strava mark');

  delete r.activities[900001];
  await r.event({ aspect_type: 'delete' });
  const after = await r.hit('GET', '/log/2026-08-17');
  ok(after.body.done['morning-run'] === true, 'and the tick survives the deletion');
}

console.log('\nRULE  a session unticked by hand stays unticked, however often Strava re-sends it');
{
  /* Strava fires a webhook on every edit, so renaming a run on the phone
     replays this hours later. Ric unticking a session Strava filled in is him
     saying it did not really happen — a rename must not argue with that. */
  const r = stravaRig();
  await r.event();
  await r.hit('POST', '/log/2026-08-17', { done: { 'morning-run': false } }, TOKEN);

  await r.event({ aspect_type: 'update' });
  const after = await r.hit('GET', '/log/2026-08-17');
  ok(after.body.done['morning-run'] === false, 'the untick holds');
  ok(after.body.auto['morning-run'] === undefined, 'and nothing claims Strava put it back');

  /* The same replay on a day he has never touched still ticks, or the whole
     feature would have quietly stopped working. */
  const virgin = stravaRig();
  await virgin.event({ aspect_type: 'update' });
  ok((await virgin.hit('GET', '/log/2026-08-17')).body.done['morning-run'] === true,
     'an untouched session still ticks on an update');
}

console.log('\nRULE  the rotating refresh token is kept, not the one in the secret');
{
  /* Strava says the value "can change anytime you retrieve a new access token"
     and kills the old one immediately. Treating the Cloudflare secret as the
     credential works for exactly one refresh and then breaks silently, weeks
     later, on a token that used to be fine. */
  const r = stravaRig();
  await r.event();
  const stored = r.storage().get('strava:refresh');
  ok(!!stored && stored !== 'seed-refresh', 'the rotated token is written to storage');

  /* Second activity, same object: the seed is now dead and only the stored
     token gets an access token back. */
  await r.event({ object_id: 900001, aspect_type: 'update' });
  ok((await r.hit('GET', '/strava/2026-08-17')).body.length === 1, 'the next event still works');
}

console.log('\nRULE  a Worker with no Strava secrets behaves exactly as it did before');
{
  const bare = new TrainingLog({
    storage: {
      get: async () => undefined, put: async () => {}, delete: async () => {},
      list: async () => new Map()
    }
  }, { LOG_TOKEN: TOKEN });
  const env = { LOG: { idFromName: () => 'training', get: () => bare } };
  const r = await worker.fetch(new Request('https://x/strava', {
    method: 'POST', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ aspect_type: 'create', object_type: 'activity', object_id: 1, owner_id: 1 })
  }), env, null);
  ok(r.status === 200, 'the webhook is still acknowledged rather than erroring');
}


/* ── /media ──
   The bytes live in R2 and are served back through this Worker, so the rules
   worth asserting are the same two the rest of the file exists for: a stranger
   cannot put anything in, and the things Ric put in are readable by everyone. */
function mediaRig() {
  const mem = new Map();
  const obj = new TrainingLog({
    storage: {
      get: async k => mem.get(k), put: async (k, v) => { mem.set(k, v); },
      delete: async k => { mem.delete(k); },
      list: async ({ prefix }) => new Map([...mem].filter(([k]) => k.startsWith(prefix)))
    }
  }, { LOG_TOKEN: TOKEN });
  const bucket = memoryBucket();
  const env = { LOG: { idFromName: () => 'training', get: () => obj }, MEDIA: bucket };
  return {
    bucket,
    async hit(method, path, { token, type, body, range, json: asJson } = {}) {
      const headers = range ? { range } : {};
      if (token) headers.authorization = 'Bearer ' + token;
      if (type) headers['content-type'] = type;
      if (asJson) headers['content-type'] = 'application/json';
      const r = await worker.fetch(new Request('https://x' + path, {
        method, headers,
        ...(body != null ? { body: asJson ? JSON.stringify(body) : body } : {})
      }), env, null);
      return r;
    }
  };
}

const CLIP = new Uint8Array(2048).fill(7);         // stands in for a video

console.log('\nRULE  only the owner can add media, and everyone can watch it');
{
  const r = mediaRig();

  const no = await r.hit('POST', '/media/2026-08-18', { type: 'video/mp4', body: CLIP });
  ok(no.status === 401, 'an upload with no token is refused');
  const wrong = await r.hit('POST', '/media/2026-08-18', { token: 'wrong', type: 'video/mp4', body: CLIP });
  ok(wrong.status === 401, 'an upload with the wrong token is refused');
  ok(r.bucket._map.size === 0, 'neither of them stored a single byte');

  const up = await r.hit('POST', '/media/2026-08-18?name=gaia.mp4&route=Gaia&caption=first%20go',
    { token: TOKEN, type: 'video/mp4', body: CLIP });
  const rec = await up.json();
  ok(up.status === 200 && rec.ok, 'the owner\'s upload is accepted');
  ok(rec.kind === 'video' && rec.date === '2026-08-18', 'it comes back as a video on the right day');
  ok(rec.route === 'Gaia' && rec.caption === 'first go', 'the route and caption survive the round trip');

  /* The whole point of the feature: a visitor with no token sees it. */
  const seen = await (await r.hit('GET', '/media')).json();
  ok(seen.days['2026-08-18'] && seen.days['2026-08-18'].length === 1, 'a visitor can list it');
  ok(seen.days['2026-08-18'][0].path === rec.path, 'and gets the same path to play');

  const file = await r.hit('GET', rec.path);
  ok(file.status === 200, 'a visitor can fetch the bytes');
  ok((await file.arrayBuffer()).byteLength === CLIP.length, 'and gets all of them');
  ok(file.headers.get('content-type') === 'video/mp4', 'served as the type it was uploaded as');
}

console.log('\nRULE  board videos stay with their problem variant and out of the outdoor index');
{
  const r = mediaRig();
  const date = '2026-08-18';
  const outdoor = `/media/${date}`;
  const board = `/media/board/${date}`;
  const climb = 'ABCD0123ABCD0123ABCD0123ABCD0123';
  const target = `board=tension&climb=${climb}&angle=45&mirror=1`;
  const video = { token: TOKEN, type: 'video/mp4', body: CLIP };
  ok((await r.hit('POST', `${board}?${target}`, { type: video.type, body: CLIP })).status === 401,
    'a visitor cannot add a board video');
  ok((await r.hit('POST', board, video)).status === 400, 'the target is required');
  ok((await r.hit('POST', `${board}?${target.replace('angle=45', 'angle=auto')}`, video)).status === 400,
    'an invalid angle is refused');
  ok((await r.hit('POST', `${board}?${target}`, { ...video, type: 'image/jpeg' })).status === 415,
    'the board route accepts videos');
  await r.hit('POST', outdoor, video);
  const rec = await (await r.hit('POST', `${board}?${target}&route=Test%20problem`, video)).json();
  const expected = { board: 'tension', climb: climb.toLowerCase(), angle: 45, mirror: true };
  ok(rec.ok && rec.route === 'Test problem' && rec.date === date && rec.path.startsWith('/media/board/file/'),
    'a signed-in upload returns the board playback path');
  ok(JSON.stringify(rec.target) === JSON.stringify(expected), 'the exact variant survives');
  const indoor = (await (await r.hit('GET', '/media/board')).json()).days[date];
  const outside = (await (await r.hit('GET', '/media')).json()).days[date];
  ok(indoor.length === 1 && indoor[0].id === rec.id && indoor[0].target.mirror === true,
    'the public board index includes its upload and variant');
  ok(outside.length === 1 && outside[0].id !== rec.id && !outside[0].target, 'the outdoor index stays separate');
  const part = await r.hit('GET', rec.path, { range: 'bytes=0-15' });
  ok(part.status === 206 && (await part.arrayBuffer()).byteLength === 16, 'visitors can seek in a board video');

  const start = await (await r.hit('POST', `${board}?up=start&size=${CLIP.length}&${target}`,
    { token: TOKEN, type: 'video/mp4' })).json();
  const upload = new URLSearchParams({ key: start.key, id: start.uploadId });
  const chunk = await (await r.hit('POST', `${board}?${upload}&up=part&n=1`, { token: TOKEN, body: CLIP })).json();
  ok((await r.hit('POST', `${outdoor}?${upload}&up=part&n=1`, { token: TOKEN, body: CLIP })).status === 400,
    'the board upload stays in its own endpoint');
  const done = await (await r.hit('POST', `${board}?${upload}&up=done`, {
    token: TOKEN, json: true, body: { parts: [chunk] }
  })).json();
  ok(done.ok && JSON.stringify(done.target) === JSON.stringify(expected), 'multipart preserves the selected variant');
}

console.log('\nRULE  a phone can scrub a video, which means Range has to work');
{
  const r = mediaRig();
  const up = await (await r.hit('POST', '/media/2026-08-18', { token: TOKEN, type: 'video/mp4', body: CLIP })).json();
  const part = await worker.fetch(new Request('https://x' + up.path, {
    headers: { range: 'bytes=100-199' }
  }), { LOG: { idFromName: () => 'training', get: () => null }, MEDIA: r.bucket }, null);
  ok(part.status === 206, 'a range request gets a 206 rather than the whole file');
  ok(part.headers.get('content-range') === `bytes 100-199/${CLIP.length}`, 'the range that came back is the range asked for');
  ok((await part.arrayBuffer()).byteLength === 100, 'and is exactly that many bytes');
}

console.log('\nRULE  what may be uploaded is an allowlist, not a guess');
{
  const r = mediaRig();
  const bad = await r.hit('POST', '/media/2026-08-18', { type: 'text/html', body: '<script>x</script>' });
  ok(bad.status === 401, 'an unknown type with no token is refused for the token first');
  const bad2 = await r.hit('POST', '/media/2026-08-18', { token: TOKEN, type: 'text/html', body: '<script>x</script>' });
  ok(bad2.status === 415, 'and refused for the type even with the token');
  ok(r.bucket._map.size === 0, 'nothing was stored either way');

  const nodate = await r.hit('POST', '/media/not-a-date', { token: TOKEN, type: 'video/mp4', body: CLIP });
  ok(nodate.status === 400, 'a date that is not a date is refused');
}

console.log('\nRULE  a caption with real punctuation in it survives R2 metadata');
{
  /* customMetadata rides in HTTP headers, so a curly apostrophe raw would be
     rejected by R2 itself. The board logbook is full of them. */
  const r = mediaRig();
  const caption = 'That One’s Good — 40°, felt easy';
  const up = await (await r.hit('POST', '/media/2026-08-18?caption=' + encodeURIComponent(caption),
    { token: TOKEN, type: 'video/mp4', body: CLIP })).json();
  ok(up.caption === caption, 'it comes straight back off the upload');
  const listed = await (await r.hit('GET', '/media/2026-08-18')).json();
  ok(listed.items[0].caption === caption, 'and again out of the listing');
}

console.log('\nRULE  a photo can be told which route it is of, after it went up');
{
  /* The bug this closes: nothing at a crag asks which route a clip is of, so
     most arrive with none — and the only fix used to be deleting the file and
     sending 74MB back up a phone connection. */
  const r = mediaRig();
  const up = await (await r.hit('POST', '/media/2026-08-18', { token: TOKEN, type: 'video/mp4', body: CLIP })).json();
  ok(up.route === '', 'it goes up with no route on it');

  const nope = await r.hit('POST', `/media/2026-08-18/${up.id}`, { json: true, body: { route: 'Gold Rush' } });
  ok(nope.status === 401, 'a stranger cannot name it');

  const named = await r.hit('POST', `/media/2026-08-18/${up.id}`, { token: TOKEN, json: true, body: { route: 'Gold Rush' } });
  ok(named.status === 200, 'the owner can');
  const listed = await (await r.hit('GET', '/media/2026-08-18')).json();
  ok(listed.items[0].route === 'Gold Rush', 'and the listing says so');

  /* The bytes are the expensive, irreplaceable half. A label must never be a
     reason to rewrite them. */
  ok(r.bucket._map.size === 1, 'one object still, not a second copy');
  const bytes = await r.hit('GET', up.path);
  ok(bytes.status === 200, 'and the file is still served');

  const fixed = await r.hit('POST', `/media/2026-08-18/${up.id}`, { token: TOKEN, json: true, body: { route: 'Tapeworm' } });
  ok(fixed.status === 200, 'a wrong route can be corrected');
  ok((await (await r.hit('GET', '/media/2026-08-18')).json()).items[0].route === 'Tapeworm', 'to the new one');

  await r.hit('POST', `/media/2026-08-18/${up.id}`, { token: TOKEN, json: true, body: { route: '' } });
  ok((await (await r.hit('GET', '/media/2026-08-18')).json()).items[0].route === '', 'and taken off again');

  const junk = await r.hit('POST', `/media/2026-08-18/${up.id}`, { token: TOKEN, json: true, body: {} });
  ok(junk.status === 400, 'a POST that says nothing is refused rather than guessed at');
}

console.log('\nRULE  a label does not outlive the file it was on');
{
  const r = mediaRig();
  const up = await (await r.hit('POST', '/media/2026-08-18', { token: TOKEN, type: 'video/mp4', body: CLIP })).json();
  await r.hit('POST', `/media/2026-08-18/${up.id}`, { token: TOKEN, json: true, body: { route: 'Gold Rush' } });
  await r.hit('POST', `/media/2026-08-18/${up.id}`, { token: TOKEN, json: true, body: { remove: true } });
  const after = await (await r.hit('GET', '/media/2026-08-18')).json();
  ok(!after.items.length, 'the file is gone');
  /* An id is eight random bytes, so a collision is not the worry — a label
     surviving its file is just a row nothing will ever clean up. */
  const again = await (await r.hit('POST', '/media/2026-08-18', { token: TOKEN, type: 'video/mp4', body: CLIP })).json();
  ok(again.route === '', 'and the next upload starts unnamed');
}

console.log('\nRULE  only the owner can take media down');
{
  const r = mediaRig();
  const up = await (await r.hit('POST', '/media/2026-08-18', { token: TOKEN, type: 'video/mp4', body: CLIP })).json();
  const nope = await r.hit('POST', `/media/2026-08-18/${up.id}`, { json: true, body: { remove: true } });
  ok(nope.status === 401, 'a stranger deleting is refused');
  ok(r.bucket._map.size === 1, 'and it is still there');
  const gone = await r.hit('POST', `/media/2026-08-18/${up.id}`, { token: TOKEN, json: true, body: { remove: true } });
  ok(gone.status === 200, 'the owner deleting is accepted');
  ok(r.bucket._map.size === 0, 'and it is gone');
  ok((await r.hit('GET', up.path)).status === 404, 'the bytes 404 afterwards');
}

/* A clip over 100MB cannot go in one request — Cloudflare refuses the body
   before the Worker sees it — so it goes in pieces and R2 joins them. That cap
   stopped a 234MB clip on 2026-10-19. */
console.log('\nRULE  a video too big for one request goes up in pieces, and only from the owner');
{
  const r = mediaRig();
  const begin = (q, token = TOKEN) => r.hit('POST', '/media/2026-08-18?up=start&' + q, { token, type: 'video/mp4' });

  ok((await begin('size=1000', null)).status === 401, 'a stranger cannot start one');
  ok((await r.hit('POST', '/media/2026-08-18?up=start&size=1000', { token: TOKEN, type: 'image/jpeg' })).status === 415,
    'a photo cannot — it skips the location scrub the Worker gives photos');
  ok((await begin('size=0')).status === 400, 'it has to say how big it is');
  const huge = await begin('size=' + (234 * 1048576));
  ok(huge.status === 200, 'a 234MB clip is allowed to start');
  ok((await begin('size=' + (2 * 1073741824))).status === 413, 'two gigabytes is told no up front');

  const { key, uploadId, partSize } = await (await begin('size=4096&name=gaia.mp4&route=Gaia')).json();
  ok(partSize === 50 * 1048576, 'pieces are 50MB, inside the 100MB a request can carry');
  ok(r.bucket._map.size === 0, 'and nothing is listed while it is still going up');

  const at = `/media/2026-08-18?key=${encodeURIComponent(key)}&id=${uploadId}`;
  const half = new Uint8Array(2048);
  half.fill(1);
  const second = new Uint8Array(2048).fill(2);
  ok((await r.hit('POST', `${at}&up=part&n=1`, { body: half })).status === 401, 'a stranger cannot add a piece');
  const p1 = await (await r.hit('POST', `${at}&up=part&n=1`, { token: TOKEN, body: half })).json();
  const p2 = await (await r.hit('POST', `${at}&up=part&n=2`, { token: TOKEN, body: second })).json();
  ok(p1.etag && p2.etag && p1.partNumber === 1, 'each piece is answered with what done needs');
  ok((await r.hit('POST', `${at}&up=part&n=0`, { token: TOKEN, body: half })).status === 400, 'piece numbers start at 1');

  const elsewhere = `/media/2026-08-18?key=${encodeURIComponent('cs/replays/x.js')}&id=${uploadId}&up=part&n=1`;
  ok((await r.hit('POST', elsewhere, { token: TOKEN, body: half })).status === 400,
    'a piece cannot be aimed at a key outside this day\'s media');

  ok((await r.hit('POST', `${at}&up=done`, { token: TOKEN, json: true,
    body: { parts: [{ partNumber: 1, etag: 'not-it' }, p2] } })).status === 502,
    'a done naming a piece that was never sent does not join');

  const done = await r.hit('POST', `${at}&up=done`, { token: TOKEN, json: true, body: { parts: [p1, p2] } });
  const rec = await done.json();
  ok(done.status === 200 && rec.kind === 'video' && rec.size === 4096, 'done joins the pieces into one video');
  ok(rec.route === 'Gaia' && rec.name === 'gaia.mp4', 'carrying what was said at start');

  const listed = (await (await r.hit('GET', '/media/2026-08-18')).json()).items;
  ok(listed.length === 1 && listed[0].id === rec.id, 'and it is listed like any other upload');
  const file = new Uint8Array(await (await r.hit('GET', rec.path)).arrayBuffer());
  ok(file.length === 4096 && file[0] === 1 && file[4095] === 2, 'the bytes come back whole, in order');

  const lost = await (await begin('size=4096')).json();
  const lostAt = `/media/2026-08-18?key=${encodeURIComponent(lost.key)}&id=${lost.uploadId}`;
  await r.hit('POST', `${lostAt}&up=part&n=1`, { token: TOKEN, body: half });
  ok((await r.hit('POST', `${lostAt}&up=abort`, { token: TOKEN })).status === 200, 'an upload that gives up can be thrown away');
  ok((await r.hit('POST', `${lostAt}&up=done`, { token: TOKEN, json: true, body: { parts: [p1] } })).status === 502,
    'and cannot be finished afterwards');
  ok((await (await r.hit('GET', '/media/2026-08-18')).json()).items.length === 1, 'leaving nothing behind in the listing');
}

console.log('\nRULE  a Worker with no bucket still serves every page');
{
  /* This is the state the site is in between deploying the code and creating
     the bucket, and it must not be a broken climbing page. */
  const obj = new TrainingLog({
    storage: { get: async () => undefined, put: async () => {}, delete: async () => {}, list: async () => new Map() }
  }, { LOG_TOKEN: TOKEN });
  const env = { LOG: { idFromName: () => 'training', get: () => obj } };
  const r = await worker.fetch(new Request('https://x/media'), env, null);
  const body = await r.json();
  ok(r.status === 200, 'listing media answers rather than failing');
  ok(body.configured === false && Object.keys(body.days).length === 0, 'it says there is nothing, and why');
  const up = await worker.fetch(new Request('https://x/media/2026-08-18', {
    method: 'POST', headers: { authorization: 'Bearer ' + TOKEN, 'content-type': 'video/mp4' }, body: CLIP
  }), env, null);
  ok(up.status === 503, 'an upload says the storage is not there rather than pretending it worked');
}


/* ── /movies ──
   The Entertainment room's list. It has a committed file underneath it that
   /todo does not, and that one difference is what most of these assert: a
   removal has to survive as a tombstone, or the file puts the row straight
   back on the next load. */
console.log('\nRULE  anyone can read the list, only the owner can change it');
{
  const m = fresh();
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  ok((await hit('GET', '/movies')).status === 200, 'the list reads without a token');
  ok((await hit('POST', '/movies/heat', { title: 'Heat', status: 'watched' })).status === 401,
     'a stranger cannot add a title');
  ok((await hit('POST', '/movies/heat', { title: 'Heat' }, 'wrong')).status === 401,
     'nor with the wrong token');
  ok(Object.keys((await hit('GET', '/movies')).body.items).length === 0, 'and nothing was written');

  const w = await hit('POST', '/movies/heat', { title: 'Heat', status: 'watchlist', where: 'Buy' }, TOKEN);
  ok(w.status === 200, 'the owner can');
  const got = (await hit('GET', '/movies')).body.items.heat;
  ok(got.title === 'Heat' && got.status === 'watchlist' && got.where === 'Buy', 'and it reads back whole');
}

console.log('\nRULE  moving a title to watched is an edit, not a second row');
{
  const m = fresh();
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  await hit('POST', '/movies/the-departed', { title: 'The Departed', status: 'watchlist', where: 'Buy' }, TOKEN);
  const added = (await hit('GET', '/movies')).body.items['the-departed'].added;
  await hit('POST', '/movies/the-departed', { title: 'The Departed', status: 'watched' }, TOKEN);
  const items = (await hit('GET', '/movies')).body.items;
  ok(Object.keys(items).length === 1, 'still one row');
  ok(items['the-departed'].status === 'watched', 'now watched');
  ok(items['the-departed'].added === added, 'and the date it was added did not move');
}

console.log('\nRULE  a removal is a tombstone, because a file underneath would undo a delete');
{
  const m = fresh();
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  await hit('POST', '/movies/anaconda', { title: 'Anaconda', status: 'watchlist' }, TOKEN);
  ok((await hit('POST', '/movies/anaconda', { removed: true })).status === 401, 'a stranger cannot remove');
  await hit('POST', '/movies/anaconda', { removed: true }, TOKEN);
  const row = (await hit('GET', '/movies')).body.items.anaconda;
  ok(row && row.removed === true, 'the row is still there, marked removed');
}

console.log('\nRULE  a title is required, and the slug is derived the way the page derives it');
{
  const m = fresh();
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  ok((await hit('POST', '/movies', { status: 'watched' }, TOKEN)).status === 400, 'no title is refused');
  ok((await hit('POST', '/movies', { title: '   ' }, TOKEN)).status === 400, 'and so is a blank one');

  const w = await hit('POST', '/movies', { title: 'Kiss Kiss Bang Bang', status: 'watchlist' }, TOKEN);
  ok(w.body.item.id === 'kiss-kiss-bang-bang', 'a posted title slugs itself');

  const acc = await hit('POST', '/movies', { title: 'Amélie' }, TOKEN);
  ok(acc.body.item.id === 'amelie', 'accents are folded, not dropped into an empty slug');

  const junk = await hit('POST', '/movies/x', { title: 'X', status: 'nonsense', count: 'lots', pick: 'yes' }, TOKEN);
  ok(junk.body.item.status === 'watchlist', 'an unknown status falls back to the queue');
  ok(junk.body.item.count === null, 'a non-numeric count is dropped rather than stored');
  ok(junk.body.item.pick === false, 'pick is a boolean or it is false');

  const rated = await hit('POST', '/movies/heat', { title: 'Heat', status: 'watched', mine: 87.6 }, TOKEN);
  ok(rated.body.item.mine === 88, "Ric's own score is a whole number");
  ok((await hit('POST', '/movies/heat', { mine: 400 }, TOKEN)).body.item.mine === null, 'and never past 100');
  ok((await hit('POST', '/movies/heat', { mine: 0 }, TOKEN)).body.item.mine === null, 'or under 1');
  ok((await hit('POST', '/movies/heat', { mine: 'great' }, TOKEN)).body.item.mine === null, 'or a word');
  await hit('POST', '/movies/heat', { mine: 70 }, TOKEN);
  ok((await hit('POST', '/movies/heat', { mine: null }, TOKEN)).body.item.mine === null, 'and null clears it');
}

/* ── the doorbell ──
   /movies/_pull asks GitHub to run the poster job now rather than at the top
   of the next three-hour slot. The rules worth pinning are about restraint: it
   must not ring when nothing changed, it must not record a ring that failed,
   and a film must never be able to take the route over. */

/* A GitHub that says what it was asked, and can be told to refuse. */
function fakeGitHub(reply = { ok: true, status: 204, body: '' }) {
  const calls = [];
  const fn = async (url, init) => {
    calls.push({ url, init, body: JSON.parse(init.body) });
    return { ok: reply.ok, status: reply.status, text: async () => reply.body };
  };
  fn.calls = calls;
  return fn;
}

console.log('\nRULE  only the owner can ring the doorbell');
{
  const gh = fakeGitHub();
  const m = fresh({ GH_TOKEN: 'gh-secret', FETCH: gh });
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  ok((await hit('POST', '/movies/_pull')).status === 401, 'a stranger cannot');
  ok((await hit('POST', '/movies/_pull', null, 'wrong')).status === 401, 'nor with the wrong token');
  ok((await hit('GET', '/movies/_pull')).status === 405, 'and it is not a GET');
  ok(gh.calls.length === 0, 'GitHub was never called');
}

console.log('\nRULE  a film cannot take the doorbell over');
{
  const gh = fakeGitHub();
  const m = fresh({ GH_TOKEN: 'gh-secret', FETCH: gh });
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  const film = await hit('POST', '/movies/pull', { title: 'Pull', status: 'watchlist' }, TOKEN);
  ok(film.status === 200 && film.body.item.id === 'pull', 'a film called Pull saves as a film');
  ok(gh.calls.length === 0, 'and saving it rang nothing');
  ok((await hit('GET', '/movies')).body.items.pull.title === 'Pull', 'it is on the list');
  ok((await hit('POST', '/movies/_pull', null, TOKEN)).body.rang === true,
     'the underscore is still the doorbell');
  ok((await hit('GET', '/movies')).body.items._pull === undefined,
     'and ringing it did not create a film');
}

console.log('\nRULE  the doorbell rings GitHub, once, for what actually changed');
{
  const gh = fakeGitHub();
  const m = fresh({ GH_TOKEN: 'gh-secret', FETCH: gh });
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  const quiet = await hit('POST', '/movies/_pull', null, TOKEN);
  ok(quiet.body.rang === false && gh.calls.length === 0, 'an empty list rings nothing');

  await hit('POST', '/movies/heat', { title: 'Heat', status: 'watchlist' }, TOKEN);
  const first = await hit('POST', '/movies/_pull', null, TOKEN);
  ok(first.body.rang === true && gh.calls.length === 1, 'a new film rings it');

  const c = gh.calls[0];
  ok(c.url === 'https://api.github.com/repos/ric-massey/ric-relay/dispatches',
     'at the repository that holds the site');
  ok(c.body.event_type === 'entertainment', 'asking for the entertainment job');
  ok(c.init.headers.authorization === 'Bearer gh-secret', 'with the GitHub token, not the log token');
  ok(!JSON.stringify(c.body).includes(TOKEN), 'and the log token is nowhere in the request');

  const again = await hit('POST', '/movies/_pull', null, TOKEN);
  ok(again.body.rang === false && gh.calls.length === 1,
     'ringing again with nothing new does not ring GitHub again');

  /* This edit lands in the same millisecond as the one above, which is the
     case an ISO timestamp cannot tell apart and a write counter can. */
  await hit('POST', '/movies/heat', { title: 'Heat', status: 'watched' }, TOKEN);
  ok((await hit('POST', '/movies/_pull', null, TOKEN)).body.rang === true && gh.calls.length === 2,
     'but a fresh edit does, even one made in the same millisecond as the ring');
}

console.log('\nRULE  a ring that failed is not remembered as done');
{
  const gh = fakeGitHub({ ok: false, status: 403, body: '{"message":"Resource not accessible by personal access token"}' });
  const m = fresh({ GH_TOKEN: 'gh-secret', FETCH: gh });
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  await hit('POST', '/movies/heat', { title: 'Heat' }, TOKEN);
  const bad = await hit('POST', '/movies/_pull', null, TOKEN);
  ok(bad.body.rang === false && bad.body.ok === false, 'it says it failed');
  ok(/403/.test(bad.body.why) && /not accessible/.test(bad.body.why),
     "and passes on GitHub's own words, which name the missing permission");
  ok(!JSON.stringify(bad.body).includes('gh-secret'), 'without ever echoing the token');
  ok((await hit('POST', '/movies/_pull', null, TOKEN)).body.rang === false && gh.calls.length === 2,
     'and tries again next time rather than counting it done');
}

console.log('\nRULE  a deploy with no GitHub token still works, quietly');
{
  const gh = fakeGitHub();
  const m = fresh({ FETCH: gh });                      // no GH_TOKEN at all
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  await hit('POST', '/movies/heat', { title: 'Heat' }, TOKEN);
  const r = await hit('POST', '/movies/_pull', null, TOKEN);
  ok(r.status === 200 && r.body.rang === false, 'the doorbell answers instead of throwing');
  ok(gh.calls.length === 0, 'and nothing was called');
  ok((await hit('GET', '/movies')).body.items.heat.title === 'Heat', 'the list is untouched');
}

console.log('\nRULE  a write is a patch — it never drops or invents a field');
{
  const m = fresh();
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  /* The committed file holds 363 films this service has never seen. An edit to
     one of them arrives as a patch for an id with no record here, which used to
     be refused outright — the page sends the title now, so it lands. */
  const first = await hit('POST', '/movies/se7en', { title: 'Se7en', status: 'watched', pick: true }, TOKEN);
  ok(first.status === 200, 'the first edit to a film only the committed file knows is accepted');

  /* The chooser's answer is the whole point of asking Ric which film it is.
     These used to be thrown away, and the pull script then re-guessed from the
     title — which is exactly the guess the chooser exists to replace. */
  const rich = await hit('POST', '/movies/sicario',
    { title: 'Sicario', status: 'watchlist', wd: 'Q17087904', tmdb: 273481, kind: 'movie', year: 2015, seen: '' }, TOKEN);
  ok(rich.body.item.tmdb === 273481 && rich.body.item.wd === 'Q17087904' && rich.body.item.year === 2015,
     'the identity Ric picked survives the write');

  const after = await hit('POST', '/movies/sicario', { title: 'Sicario', where: 'Netflix' }, TOKEN);
  ok(after.body.item.tmdb === 273481, 'and a later patch does not drop it');
  ok(after.body.item.where === 'Netflix', 'while still applying what it came to say');
  ok(after.body.item.status === 'watchlist', 'and leaving alone what it did not mention');

  /* The corruption this rule exists for: a patch that says only `pick` used to
     arrive with status defaulted, which put a film watched years ago back on
     the queue. */
  const pick = await hit('POST', '/movies/heat', { title: 'Heat', pick: true }, TOKEN);
  ok(pick.body.item.status === undefined,
     'a patch with no status gets none invented — the committed value stands');
  ok(pick.body.item.pick === true, 'and the thing it did say is stored');

  /* `note` is clamped by name; the cap is what stands behind the fields that
     ride through unrecognised, which is most of them. */
  const bad = await hit('POST', '/movies/heat', { title: 'Heat', overview: 'x'.repeat(40000) }, TOKEN);
  ok(bad.status === 413, 'a field this end does not know is still not allowed to be a megabyte');
  ok((await hit('GET', '/movies')).body.items.heat.overview === undefined, 'and it was not stored');
}

console.log('\nRULE  a favourite actor is kept, and is not filed as a film');
{
  const gh = fakeGitHub();
  const m = fresh({ GH_TOKEN: 'gh-secret', FETCH: gh });
  const hit = async (...a) => { const r = await m.fetch(req(...a)); return { status: r.status, body: await r.json() }; };

  ok((await hit('POST', '/movies/_people', { names: ['Michael Mann'] })).status === 401,
     'a stranger cannot set one');

  const w = await hit('POST', '/movies/_people', { id: '_people', names: ['Michael Mann'] }, TOKEN);
  ok(w.status === 200, 'the owner can');
  const items = (await hit('GET', '/movies')).body.items;
  ok(items._people && items._people.names[0] === 'Michael Mann', 'it comes back under its own id');
  ok(items.people === undefined,
     'and NOT slugged to `people`, which would put a list of actors on the list of films');

  /* This is the bug this rule exists for: before reserved records were let
     through, the film shaping demanded a title, so this 400d, the page fell
     back to localStorage, and the star silently stopped following him
     between devices. */
  ok(w.body.item.title === undefined, 'a list of actors is never given a title to satisfy the film shape');

  ok((await hit('POST', '/movies/_pull', null, TOKEN)).body.rang === false && gh.calls.length === 0,
     'and starring an actor rings nothing — the pull script skips reserved ids anyway');

  ok((await hit('POST', '/movies/_people', 'not an object', TOKEN)).status === 400,
     'nonsense is still refused');
  ok((await hit('POST', '/movies/_people', { names: Array(400).fill('x'.repeat(60)) }, TOKEN)).status === 413,
     'and so is something far too big to be a list of actors');
  ok((await hit('GET', '/movies')).body.items._people.names[0] === 'Michael Mann',
     'neither of which disturbed what was already there');
}

console.log('\nRULE  the list is reachable from outside and unknown paths are not');
{
  const m = fresh();
  const env = { LOG: { idFromName: () => 'training', get: () => m } };
  const pub = await worker.fetch(new Request('https://x/movies'), env, null);
  ok(pub.status === 200, '/movies is on the public path list');
  const no = await worker.fetch(new Request('https://x/movie'), env, null);
  ok(no.status === 404, 'a near miss still 404s');
}

/* ── /garmin ──
   The one route that is private in both directions: sleep, HRV and resting
   heart rate are behind the password, and the reader token handed to a Claude
   session can read them and do nothing else. */
const READER = 'reader-token-that-is-long-enough-0123';
function garminRig(extra = {}) {
  const obj = fresh({ GARMIN_READ_TOKEN: READER, ...extra });
  const bucket = memoryBucket();
  const env = { LOG: { idFromName: () => 'training', get: () => obj }, MEDIA: bucket };
  const hit = (method, token, body) => worker.fetch(new Request('https://x/garmin', {
    method,
    headers: token ? { authorization: 'Bearer ' + token } : {},
    ...(body != null ? { body } : {})
  }), env, null);
  return { bucket, hit, obj };
}
const EXPORT = JSON.stringify({ generated: '2026-09-29T12:00:00Z', days: { '2026-09-28': { sleep: { score: 71 } } }, activities: [] });

console.log('\nRULE  the Garmin export is readable by nobody without a token');
{
  const g = garminRig();
  ok((await g.hit('POST', TOKEN, EXPORT)).status === 200, 'the owner can upload it');
  const anon = await g.hit('GET');
  ok(anon.status === 401, 'a visitor with no token gets a 401');
  ok(!(await anon.text()).includes('sleep'), 'and not a byte of it');
  ok((await g.hit('GET', 'wrong')).status === 401, 'a wrong token gets a 401');
  const other = await worker.fetch(new Request('https://x/media'), { LOG: { idFromName: () => 'training', get: () => g.obj }, MEDIA: g.bucket }, null);
  ok(!JSON.stringify(await other.json()).includes('garmin'), 'and the public media listing does not see it');
}

console.log('\nRULE  the reader token reads, and only reads');
{
  const g = garminRig();
  await g.hit('POST', TOKEN, EXPORT);
  const r = await g.hit('GET', READER);
  ok(r.status === 200, 'the reader token can read the export');
  ok((await r.json()).days['2026-09-28'].sleep.score === 71, 'and gets back exactly what was uploaded');
  ok(r.headers.get('cache-control') === 'private, no-store', 'marked private so nothing in between caches it');
  ok(!!r.headers.get('x-uploaded'), 'with the time it was uploaded');
  ok((await g.hit('POST', READER, '{"days":{}}')).status === 403, 'but cannot replace it');
  ok((await (await g.hit('GET', TOKEN)).json()).generated === '2026-09-29T12:00:00Z', 'which is still the owner\'s upload');
  const log = await g.obj.fetch(req('POST', '/log/2026-09-28', { done: { 0: true } }, READER));
  ok(log.status === 401, 'and it opens nothing else on the Worker');
}

console.log('\nRULE  a short reader token is not a reader token');
{
  const g = garminRig({ GARMIN_READ_TOKEN: 'short' });
  await g.hit('POST', TOKEN, EXPORT);
  ok((await g.hit('GET', 'short')).status === 401, 'a reader token under 24 characters is ignored');
}

console.log('\nRULE  the upload has to be a JSON object');
{
  const g = garminRig();
  ok((await g.hit('POST', TOKEN, '')).status === 400, 'an empty body is refused');
  ok((await g.hit('POST', TOKEN, '<html></html>')).status === 400, 'so is something that is not JSON');
  ok((await g.hit('POST', TOKEN, '[1,2]')).status === 400, 'and a JSON array');
  ok((await g.hit('GET', TOKEN)).status === 404, 'none of which stored anything');
  ok((await g.hit('POST', TOKEN, '  \n' + EXPORT + '\n')).status === 200, 'surrounding whitespace is fine');
  ok((await g.hit('DELETE', TOKEN)).status === 405, 'and there is no delete');
}

console.log('\nRULE  a guessed reader token counts toward the same throttle');
{
  const g = garminRig();
  await g.hit('POST', TOKEN, EXPORT);
  for (let i = 0; i < 10; i++) await g.hit('GET', 'guess-' + i);
  ok((await g.hit('GET', READER)).status === 429, 'after ten misses even the right reader token is refused');
  ok((await g.obj.fetch(req('POST', '/auth', { password: TOKEN }))).status === 429, 'and so is the owner\'s password, because it is one limit');
}

console.log('\nRULE  the pull button is Ric\'s, and rings GitHub');
{
  const calls = [];
  const FETCH = async (url, init) => { calls.push({ url, init }); return new Response(null, { status: 204 }); };
  const obj = fresh({ GARMIN_READ_TOKEN: READER });
  const env = { LOG: { idFromName: () => 'training', get: () => obj }, MEDIA: memoryBucket(), GH_TOKEN: 'gh-secret', FETCH };
  const press = token => worker.fetch(new Request('https://x/garmin/_pull', {
    method: 'POST', headers: token ? { authorization: 'Bearer ' + token } : {}
  }), env, null);
  ok((await press()).status === 401, 'nobody without a token can press it');
  ok((await press(READER)).status === 403, 'the reader token cannot press it');
  ok(calls.length === 0, 'and neither rang GitHub');
  const r = await press(TOKEN);
  ok(r.status === 200 && (await r.json()).ok, 'Ric can');
  ok(calls.length === 1 && calls[0].url.endsWith('/repos/ric-massey/ric-relay/dispatches'), 'which rings the repo\'s dispatch');
  ok(JSON.parse(calls[0].init.body).event_type === 'garmin', 'with the garmin event');
  ok(calls[0].init.headers.authorization === 'Bearer gh-secret', 'using the Worker\'s GitHub token, not anything the page sent');

  const noGh = { ...env, GH_TOKEN: '' };
  const n = await worker.fetch(new Request('https://x/garmin/_pull', { method: 'POST', headers: { authorization: 'Bearer ' + TOKEN } }), noGh, null);
  ok(n.status === 503 && /Actions tab/.test((await n.json()).why), 'with no GitHub token it says where else to press');
}

console.log('\nRULE  Garmin\'s session tokens are the owner\'s alone');
{
  const g = garminRig();
  const at = (method, token, body) => worker.fetch(new Request('https://x/garmin/session', {
    method, headers: token ? { authorization: 'Bearer ' + token } : {}, ...(body != null ? { body } : {})
  }), { LOG: { idFromName: () => 'training', get: () => g.obj }, MEDIA: g.bucket }, null);
  ok((await at('GET', TOKEN)).status === 404, 'nothing there to begin with');
  ok((await at('POST', TOKEN, '{"di_token":"SESSION-CANARY"}')).status === 200, 'the pull can park them');
  ok((await (await at('GET', TOKEN)).json()).di_token === 'SESSION-CANARY', 'and get them back');
  ok((await at('GET', READER)).status === 403, 'the reader token cannot read them');
  ok((await at('GET')).status === 401, 'nor can anybody else');
  await g.hit('POST', TOKEN, EXPORT);
  ok(!(await (await g.hit('GET', READER)).text()).includes('SESSION-CANARY'), 'and they are not inside the export the reader gets');
  ok((await at('POST', TOKEN, 'nope')).status === 400, 'a body that is not JSON is refused');
  const odd = await worker.fetch(new Request('https://x/garmin/other', { headers: { authorization: 'Bearer ' + TOKEN } }),
    { LOG: { idFromName: () => 'training', get: () => g.obj }, MEDIA: g.bucket }, null);
  ok(odd.status === 404, 'and any other path under /garmin is a 404');
}

console.log('\nRULE  the internal auth path is not reachable from outside');
{
  const g = garminRig();
  const r = await worker.fetch(new Request('https://x/garmin-auth', { method: 'POST', headers: { authorization: 'Bearer ' + TOKEN } }),
    { LOG: { idFromName: () => 'training', get: () => g.obj }, MEDIA: g.bucket }, null);
  ok(r.status === 404, '/garmin-auth 404s from the internet');
}

console.log('\nRULE  /trials passes ClinicalTrials.gov through, filtered and cached');
{
  const asked = [];
  let reply = { status: 200, body: '{"studies":[],"totalCount":0}' };
  const FETCH = async (u) => { asked.push(String(u)); return new Response(reply.body, { status: reply.status }); };
  const env = { LOG: { idFromName: () => 'training', get: () => fresh() }, FETCH };
  const hit = path => worker.fetch(new Request('https://x' + path), env, null);

  const r = await hit('/trials/search?query.term=psilocybin&pageSize=20&evil=1&countTotal=true');
  ok(r.status === 200, 'a search answers');
  ok(asked.length === 1 && asked[0].startsWith('https://clinicaltrials.gov/api/v2/studies?'), 'from the v2 studies endpoint');
  ok(asked[0].includes('query.term=psilocybin') && !asked[0].includes('evil'), 'with the known parameters and nothing else');
  ok(r.headers.get('cache-control').includes('max-age=300'), 'and says it may be kept five minutes');
  ok(r.headers.get('access-control-allow-origin') === '*', 'readable from the page');

  const again = await hit('/trials/search?countTotal=true&pageSize=20&query.term=psilocybin');
  ok(asked.length === 1 && again.headers.get('x-trials-cache') === 'hit', 'the same search in another order is served from cache');

  await hit('/trials/search?query.term=lithium&pageSize=5000');
  ok(asked[1].includes('pageSize=100'), 'a page size is capped at a hundred');

  await hit('/trials/study/nct01234567');
  ok(asked[2] === 'https://clinicaltrials.gov/api/v2/studies/NCT01234567', 'a study is read by its NCT number');
  ok((await hit('/trials/study/NCT123')).status === 404, 'a malformed number never leaves the Worker');
  ok((await hit('/trials/other')).status === 404, 'nor does any other path');
  ok(asked.length === 3, '— neither of those cost an upstream call');
  ok((await worker.fetch(new Request('https://x/trials/search', { method: 'POST' }), env, null)).status === 405, 'it is read-only');

  reply = { status: 400, body: '{"message":"bad filter"}' };
  const bad = await hit('/trials/search?query.term=bad');
  ok(bad.status === 400 && (await bad.text()).includes('bad filter'), "the API's own refusal is passed on");
  await hit('/trials/search?query.term=bad');
  ok(asked.filter(u => u.includes('query.term=bad')).length === 2, 'and never cached');

  const down = { LOG: env.LOG, FETCH: async () => { throw new Error('offline'); } };
  ok((await worker.fetch(new Request('https://x/trials/search?query.term=down'), down, null)).status === 502, 'an unreachable API is a 502');
}

console.log('\nRULE  /wx passes the weather providers through, allow-listed and cached');
{
  const asked = [];
  let reply = { status: 200, body: '{"ok":1}' };
  const FETCH = async (u, init) => { asked.push({ u: String(u), ua: init && init.headers && init.headers['user-agent'] }); return new Response(reply.body, { status: reply.status }); };
  const env = { LOG: { idFromName: () => 'training', get: () => fresh() }, FETCH };
  const hit = path => worker.fetch(new Request('https://x' + path), env, null);

  const r = await hit('/wx/om?lat=12.34&lon=-56.78&extra=1');
  ok(r.status === 200, 'a forecast answers');
  ok(asked[0].u.startsWith('https://api.open-meteo.com/v1/forecast?latitude=12.34&longitude=-56.78&'), 'from Open-Meteo, at the rounded point');
  ok(!asked[0].u.includes('extra'), 'with nothing the page did not ask for');
  ok(r.headers.get('access-control-allow-origin') === '*' && r.headers.get('cache-control').includes('max-age=600'), 'readable from the page, kept ten minutes');
  ok((await hit('/wx/om?lat=12.34&lon=-56.78')).headers.get('x-wx-cache') === 'hit' && asked.length === 1, 'the same place again is a cache hit');

  ok((await hit('/wx/om?lat=12.3456&lon=-56.78')).status === 404, 'more than two decimals never leaves the Worker — no doorsteps in a cache key');
  ok((await hit('/wx/om?lat=95&lon=0')).status === 404, 'nor does a latitude off the planet');
  ok((await hit('/wx/nws/points/12.34,-56.78')).status === 200 && asked[1].u === 'https://api.weather.gov/points/12.34,-56.78', 'an NWS point is looked up');
  ok(/ricmassey\.com/.test(asked[1].ua || ''), 'with the User-Agent the NWS asks for');
  ok((await hit('/wx/nws/gridpoints/ABC/10,20/forecast')).status === 200, 'an office forecast is followed');
  ok((await hit('/wx/nws/stations/KABC/observations/latest')).status === 200, 'and a station observation');
  ok((await hit('/wx/nws/alerts/active?point=12.34,-56.78')).status === 200 && asked.at(-1).u === 'https://api.weather.gov/alerts/active?point=12.34,-56.78', 'and the alerts for a point');
  const before = asked.length;
  ok((await hit('/wx/nws/products/xyz')).status === 404, 'any other NWS path is refused');
  ok((await hit('/wx/nws/stations/KABC/observations')).status === 404, 'including a station\'s whole history');
  ok((await hit('/wx/nws/alerts/active?zone=TNZ001')).status === 404, 'and alerts by anything but a rounded point, a state or the national list');
  ok((await hit('/wx/geo')).status === 404, 'an empty place search never leaves');
  ok(asked.length === before, '— none of those cost an upstream call');

  const nat = 'Tornado Warning,Severe Thunderstorm Warning,Flash Flood Warning,Extreme Wind Warning,Tornado Watch,Severe Thunderstorm Watch';
  ok((await hit('/wx/nws/alerts/active?event=' + encodeURIComponent(nat))).status === 200, "the country's storm warnings can be asked for");
  ok((await hit('/wx/nws/alerts/active?event=Fire%20Weather%20Watch')).status === 404, 'but not any other event list');
  ok((await hit('/wx/nws/alerts/active?area=OK')).status === 200 && asked.at(-1).u.endsWith('/alerts/active?area=OK'), "and a state's alerts");
  ok((await hit('/wx/nws/alerts/active?area=oklahoma')).status === 404, 'by its two-letter code only');

  const nearReq = cf => worker.fetch(Object.assign(new Request('https://x/wx/near'), { cf }), env, null);
  const near = await nearReq({ latitude: '12.3456', longitude: '-56.7891', city: 'Somewhere', regionCode: 'ZZ', country: 'US' });
  const nb = await near.json();
  ok(near.status === 200 && nb.lat === 12.3 && nb.lon === -56.8 && nb.city === 'Somewhere', "/wx/near hands back Cloudflare's city-level guess, rounded to a tenth of a degree");
  ok(/no-store/.test(near.headers.get('cache-control')), 'and it is never cached — it is one visitor\'s');
  ok((await nearReq({})).status === 404, 'no guess is a 404, not a made-up place');

  reply = { status: 404, body: '{"title":"Data Unavailable For Requested Point"}' };
  ok((await hit('/wx/nws/points/1.5,2.5')).status === 404, "the NWS's 404 (outside the US) is passed on as an answer");
  reply = { status: 503, body: '' };
  ok((await hit('/wx/nws/points/1.5,2.6')).status === 502, 'its other failures are a 502');
  await hit('/wx/nws/points/1.5,2.6');
  ok(asked.filter(a => a.u.endsWith('1.5,2.6')).length === 2, 'and are never cached');
  ok((await worker.fetch(new Request('https://x/wx/om?lat=1&lon=1', { method: 'POST' }), env, null)).status === 405, 'it is read-only');
}

/* ── /cs/replay ──
   The CS room's replays live in R2 and are loaded by the page as a script, so
   besides "only Ric writes, everyone reads", what gets stored has to be the
   replay file and nothing else. */
console.log('\nRULE  CS replays: only the owner uploads, everyone can load them, and only a replay file is taken');
{
  const r = mediaRig();
  const id = '3846688459666227374';
  const file = `// Generated by projects/cs/parse-demos.py from Valve's demo of this match.\n(window.CS_MATCH=window.CS_MATCH||{})["${id}"]={"map":"de_mirage","rounds":[]};\n`;
  const put = (opts, path = '/cs/replay/' + id) => r.hit('PUT', path, { type: 'text/javascript', ...opts });

  ok((await put({ body: file })).status === 401, 'an upload with no token is refused');
  ok((await put({ token: 'wrong', body: file })).status === 401, 'and with the wrong one');
  ok((await r.hit('GET', '/cs/replay/' + id)).status === 404, 'nothing is there before an upload');
  ok((await put({ token: TOKEN, body: file })).status === 200, 'the owner can upload one');
  const got = await r.hit('GET', '/cs/replay/' + id);
  ok(got.status === 200 && await got.text() === file, 'anyone can load it back, byte for byte');
  ok(/javascript/.test(got.headers.get('content-type')), 'served as a script, which is how the page loads it');
  ok((await put({ token: TOKEN, body: file.replace(id, '123') })).status === 400, 'a file for another match id is refused');
  ok((await put({ token: TOKEN, body: file.replace('={"map"', '=alert(1)||{"map"') })).status === 400, 'so is anything that is not plain data after the =');
  ok((await put({ token: TOKEN, body: 'alert(1);\n' + file })).status === 400, 'or code ahead of it');
  ok((await put({ token: TOKEN, body: file + 'alert(1);' })).status === 400, 'or after it');
  ok((await put({ token: TOKEN, body: file }, '/cs/replay/..%2Fclimb%2Fx')).status === 404, 'an id that is not a plain match id never reaches the bucket');
  ok((await r.hit('GET', '/media/file/..%2Fcs%2Freplays%2F' + id + '.js')).status !== 200, 'and /media cannot reach the replays');
}

/* ── /photo ──
   The Captures room's photographs. Same shape as /cs/replay: everyone reads,
   only the owner writes. What is stored has to be a picture of the kind the
   name claims, because these are served from the site's own Worker. */
console.log('\nRULE  the photographs: only the owner uploads, everyone can load them, and only a picture is taken');
{
  const r = mediaRig();
  const name = 'website-0001.jpg';
  const jpeg = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const put = (opts, path = '/photo/' + name) => r.hit('PUT', path, { type: 'image/jpeg', ...opts });

  ok((await put({ body: jpeg })).status === 401, 'an upload with no token is refused');
  ok((await put({ token: 'wrong', body: jpeg })).status === 401, 'and with the wrong one');
  ok((await r.hit('GET', '/photo/' + name)).status === 404, 'nothing is there before an upload');
  ok((await put({ token: TOKEN, body: jpeg })).status === 200, 'the owner can upload one');
  const got = await r.hit('GET', '/photo/' + name);
  const back = new Uint8Array(await got.arrayBuffer());
  ok(got.status === 200 && back.length === jpeg.length && back.every((b, i) => b === jpeg[i]),
    'anyone can load it back, byte for byte');
  ok(got.headers.get('content-type') === 'image/jpeg', 'served as the picture it is');
  ok(/immutable/.test(got.headers.get('cache-control') || ''),
    'and cached for good: a name here never points at different bytes');
  ok(got.headers.get('x-content-type-options') === 'nosniff', 'and never sniffed into something runnable');
  ok((await put({ token: TOKEN, body: new TextEncoder().encode('<script>alert(1)</script>') })).status === 400,
    'something that is not a JPEG is refused under a .jpg name');
  ok((await r.hit('PUT', '/photo/evil.html', { type: 'image/jpeg', token: TOKEN, body: jpeg })).status === 404,
    'and a name that is not a picture never reaches the bucket');
  ok((await put({ token: TOKEN, body: jpeg }, '/photo/..%2Fclimb%2Fx.jpg')).status === 404,
    'nor does one that tries to climb out of the prefix');
  ok((await r.hit('GET', '/media/file/..%2Fcaptures%2F' + name)).status !== 200,
    'and /media cannot reach the photographs');
}

/* ── /meso ──
   The weather room's mesoanalysis: one file an hour from the builder.
   Everyone reads; only the owner's token writes; only a real mesoanalysis
   file for the hour in its name is taken; a day is kept. */
console.log('\nRULE  the mesoanalysis: only the owner uploads, everyone reads, only that hour\'s file is taken, a day is kept');
{
  const { gzipSync } = await import('node:zlib');
  const { createRequire } = await import('node:module');
  const MG = createRequire(import.meta.url)('../projects/weather/mesogrid.js');
  const r = mediaRig();
  const grid = { kind: 'latlon', la1: 50, lo1: -100, di: 1, dj: 1, nx: 2, ny: 2 };
  const file = (valid, rtma = true) => {
    const arrays = {};
    for (const id of [...MG.FIELDS.map((f) => f.id), ...MG.EXTRA.map(([id]) => id)]) arrays[id] = Float32Array.from([1, 2, NaN, 4]);
    return gzipSync(MG.encode(arrays, { grid, valid, made: valid + 1200e3, inputs: { rtma } }));
  };
  const H = Date.UTC(2026, 9, 22, 22), st = (ms) => new Date(ms).toISOString().replace(/[-T:]/g, '').slice(0, 10);
  const put = (body, path, token = TOKEN) => r.hit('PUT', path, { token, type: 'application/octet-stream', body });
  ok((await put(file(H), '/meso/' + st(H), '')).status === 401, 'an upload with no token is refused');
  ok((await put(file(H), '/meso/' + st(H), 'wrong')).status === 401, 'and with the wrong one');
  ok((await put(file(H), '/meso/' + st(H))).status === 200, 'the owner can upload an hour');
  const got = await r.hit('GET', '/meso/' + st(H));
  ok(got.status === 200 && Buffer.compare(Buffer.from(await got.arrayBuffer()), file(H)) === 0 && got.headers.get('access-control-allow-origin'), 'anyone can read it back, byte for byte, from another origin');
  const idx = await (await r.hit('GET', '/meso/index')).json();
  ok(idx.hours.length === 1 && idx.hours[0].valid === H && idx.hours[0].rtma === true && idx.hours[0].stamp === st(H), 'the index lists it, with its hour and whether RTMA was in it');
  ok((await put(file(H - 3600e3), '/meso/' + st(H))).status === 400, 'a file for another hour is refused');
  ok((await put(gzipSync(Buffer.from('<script>alert(1)</script>')), '/meso/' + st(H))).status === 400, 'so is anything that is not a mesoanalysis');
  ok((await put(Buffer.from('MESO1\n'), '/meso/' + st(H))).status === 400, 'or not gzipped');
  ok((await put(file(H), '/meso/..%2Fclimb')).status === 404 && (await put(file(H), '/meso/2026102222/x')).status === 404, 'a name that is not an hour never reaches the bucket');
  for (let k = 1; k <= 26; k++) await put(file(H + k * 3600e3), '/meso/' + st(H + k * 3600e3));
  const after = await (await r.hit('GET', '/meso/index')).json();
  ok(after.hours.length === 25 && after.hours[0].valid === H + 2 * 3600e3, `a day is kept: ${after.hours.length} hours, the oldest dropped as new ones came`);
}

/* ── /rap ──
   The RAP's native-grid files passed through for Weather Pro (NOAA's bucket
   sends no CORS header). Only those files, their .idx, and one run's listing;
   a single byte range passed on; read-only. */
console.log('\nRULE  /rap passes the RAP\'s native-grid files through, and nothing else');
{
  const asked = [];
  const FETCH = async (u, init) => { asked.push({ u: String(u), range: init && init.headers && init.headers.range });
    return new Response('GRIB', { status: init && init.headers && init.headers.range ? 206 : 200, headers: { 'content-range': 'bytes 0-3/9', 'content-type': 'binary/octet-stream' } }); };
  const env = { LOG: { idFromName: () => 'training', get: () => fresh() }, FETCH };
  const hit = (path, init) => worker.fetch(new Request('https://x' + path, init), env, null);
  const f = 'rap.20261022/rap.t12z.wrfprsf03.grib2';
  const r = await hit('/rap/' + f, { headers: { range: 'bytes=0-3', origin: 'https://ricmassey.com' } });
  ok(r.status === 206 && asked[0].u === 'https://noaa-rap-pds.s3.amazonaws.com/' + f && asked[0].range === 'bytes=0-3', 'a native-grid file is fetched from NOAA with the range asked');
  ok(r.headers.get('access-control-allow-origin') && /content-range/.test(r.headers.get('access-control-expose-headers')) && r.headers.get('content-range') === 'bytes 0-3/9', 'and readable from the page, its range said');
  ok((await hit('/rap/' + f + '.idx')).status === 200, 'its .idx too');
  ok((await hit('/rap?list-type=2&prefix=rap.20261022/rap.t12z.wrfprsf')).status === 200 && asked[2].u.endsWith('?list-type=2&prefix=rap.20261022%2Frap.t12z.wrfprsf'), 'and one run\'s listing');
  const n = asked.length;
  ok((await hit('/rap/rap.20261022/rap.t12z.awp130pgrbf03.grib2')).status === 404, 'another RAP file is not passed');
  ok((await hit('/rap/..%2Fnoaa-hrrr-bdp-pds%2Fx')).status === 404 && (await hit('/rap?list-type=2&prefix=rap.')).status === 404 && (await hit('/rap?prefix=rap.20261022/rap.t12z.wrfprsf')).status === 404, 'nor any other path, prefix or kind of listing');
  ok((await hit('/rap/' + f, { headers: { range: 'bytes=0-3,9-12' } })).status === 416, 'more than one range is refused');
  ok((await hit('/rap/' + f, { method: 'POST' })).status === 405, 'it is read-only');
  ok(asked.length === n, '— none of those reached NOAA');
}

console.log('\nRULE  /tmdb looks titles up through the Worker, cut down, and only along fixed paths');
{
  const asked = [];
  const FAKE = {
    '/search/multi': { page: 1, total_pages: 3, results: [
      { media_type: 'movie', id: 1726, title: 'Iron Man', release_date: '2008-04-30', poster_path: '/78lPtwv72eTNqFW9COBYI0dWDJa.jpg', vote_average: 7.65, vote_count: 27000, overview: 'x', secret: 'y' },
      { media_type: 'person', id: 3223, name: 'Robert Downey Jr.' },
      { media_type: 'tv', id: 84958, name: 'Loki', first_air_date: '2021-06-09', poster_path: 'evil.png', vote_average: 8.2 }] },
    '/movie/1726': { id: 1726, title: 'Iron Man', release_date: '2008-04-30', runtime: 126, genres: [{ name: 'Action' }],
      overview: 'Tony.', imdb_id: 'tt0371746', vote_average: 7.6, belongs_to_collection: { id: 131292, name: 'Iron Man Collection' },
      credits: { cast: [{ name: 'Robert Downey Jr.' }], crew: [{ job: 'Director', name: 'Jon Favreau' }] },
      'watch/providers': { results: { US: { flatrate: [{ provider_name: 'Disney Plus' }, { provider_name: 'Netflix Standard with Ads' }],
        rent: [{ provider_name: 'Apple TV' }, { provider_name: 'Amazon Video' }] } } },
      recommendations: { results: [{ id: 10138, title: 'Iron Man 2', release_date: '2010-04-28' }] } },
    '/discover/movie': { page: 1, total_pages: 40, total_results: 800, results: [
      { id: 603, title: 'The Matrix', release_date: '1999-03-30', poster_path: '/f89U3ADr1oiB1s9GkdPOEpXUk5H.jpg', vote_average: 8.2, vote_count: 26000, overview: 'x' }] },
    '/search/movie': { results: [{ id: 9, title: 'Iron Man', release_date: '1951-01-01', vote_count: 3 },
      { id: 1726, title: 'Iron Man', release_date: '2008-04-30', vote_count: 27000 }] }
  };
  const FETCH = async (u) => {
    asked.push(String(u));
    const path = new URL(u).pathname.replace(/^\/3/, '');
    const body = FAKE[path];
    return body ? new Response(JSON.stringify(body), { status: 200 }) : new Response('{}', { status: 404 });
  };
  const base = { LOG: { idFromName: () => 'training', get: () => fresh() }, FETCH };
  const hit = (path, env = { ...base, TMDB_KEY: 'k'.repeat(32) }) => worker.fetch(new Request('https://x' + path), env, null);

  ok((await hit('/tmdb/search?q=iron', base)).status === 503, 'with no key it says lookup is off');
  const s = await hit('/tmdb/search?q=iron%20man');
  const sb = await s.json();
  ok(s.status === 200 && sb.results.length === 2, 'a search answers films and shows, never people');
  ok(sb.results[0].t === 'Iron Man' && sb.results[0].y === 2008 && sb.results[0].p === '78lPtwv72eTNqFW9COBYI0dWDJa.jpg', 'cut down to a card');
  ok(!('secret' in sb.results[0]) && !('overview' in sb.results[0]), 'with nothing TMDB added riding through');
  ok(sb.results[1].k === 'tv' && sb.results[1].p === '', 'a poster path that is not a plain jpg is dropped');
  ok(asked[0].startsWith('https://api.themoviedb.org/3/search/multi?') && asked[0].includes('include_adult=false'), 'from TMDB, adult titles off');
  ok((await hit('/tmdb/search?q=i')).status === 400, 'one letter is not a search');

  const t = await (await hit('/tmdb/title/movie/1726')).json();
  ok(t.streams.join() === 'Disney+,Netflix' && t.rents.join() === 'Buy', 'services are called what the list calls them');
  ok(t.director === 'Jon Favreau' && t.cast[0] === 'Robert Downey Jr.' && t.collection.id === 131292, 'a title carries its people and its franchise');
  ok(/^\d{4}-\d\d-\d\d$/.test(t.checked) && t.like[0].t === 'Iron Man 2', 'the day it was checked, and what is like it');

  const f = await (await hit('/tmdb/find?q=movie~Iron%20Man~2008|tv~~2021|book~X~1')).json();
  ok(f.items.length === 3 && f.items[0].id === 1726, 'a name and a year find the right one, not the older namesake');
  ok(f.items[1] === null && f.items[2] === null, 'and nonsense finds nothing');

  const dn = asked.length;
  const dv = await hit('/tmdb/discover/movie?g=878.28&gx=27&on=netflix&len=long&min=7&era=1990&sort=rated&page=2');
  const db = await dv.json();
  ok(dv.status === 200 && db.results[0].t === 'The Matrix' && db.more === true && db.total === 800 && !('overview' in db.results[0]),
    'discover answers cards, and says there is more');
  const dq = new URL(asked[dn]).searchParams;
  ok(new URL(asked[dn]).pathname === '/3/discover/movie' && dq.get('with_genres') === '878|28' && dq.get('without_genres') === '27' &&
     dq.get('with_watch_providers') === '8' && dq.get('watch_region') === 'US' && dq.get('with_runtime.gte') === '130' &&
     dq.get('vote_average.gte') === '7' && dq.get('primary_release_date.gte') === '1990-01-01' &&
     dq.get('primary_release_date.lte') === '1999-12-31' && dq.get('sort_by') === 'vote_average.desc' &&
     dq.get('vote_count.gte') === '300' && dq.get('include_adult') === 'false' && dq.get('page') === '2',
    'each filter becomes the one TMDB parameter it stands for');
  await hit('/tmdb/discover/movie?sort=new');
  const nq = new URL(asked[asked.length - 1]).searchParams;
  ok(nq.get('sort_by') === 'primary_release_date.desc' && nq.get('primary_release_date.lte') <= new Date().toISOString().slice(0, 10),
    'newest means out already, not announced');
  const before = asked.length;
  for (const bad of ['/tmdb/discover/movie?x=1', '/tmdb/discover/movie?g=10765', '/tmdb/discover/tv?g=28',
                     '/tmdb/discover/movie?on=hbo-free', '/tmdb/discover/movie?len=epic', '/tmdb/discover/movie?min=10',
                     '/tmdb/discover/movie?era=1995', '/tmdb/discover/movie?sort=vote_count.asc', '/tmdb/discover/movie?with_genres=28'])
    ok((await hit(bad)).status === 400, bad + ' is not a filter the room offers');
  for (const bad of ['/tmdb/title/person/1', '/tmdb/title/movie/1726/account', '/tmdb/discover', '/tmdb/discover/person',
                     '/tmdb/img/original/a.jpg', '/tmdb/img/w185/x.png', '/tmdb/collection/abc'])
    ok((await hit(bad)).status === 404, bad + ' is not a path');
  ok(asked.length === before, '— and none of those reached TMDB');
  ok(asked.every(u => u.includes('k'.repeat(32)) ? /\/3\/(search|movie|tv|trending|collection|discover)\//.test(u) : true), 'the key only ever goes to the fixed paths');
}

console.log('\nRULE  the universe live slot: public to read, the password to write');
{
  /* projects/universe/world-stream.mjs PUTs a frame of a running World here
     and projects/universe/viewer.html GETs it. The whole security model is
     "the Worker rejects writes without the token, and accepts nothing that is
     not a frame", so both halves are asserted. Through the outer Worker, so
     the route whitelist is part of what is tested. */
  const bucket = memoryBucket();
  const log = fresh();
  const env = { LOG: { idFromName: () => 'training', get: () => log }, MEDIA: bucket };
  const hit = async (method, path, body, token, headers = {}) => {
    const r = await worker.fetch(new Request('https://x' + path, {
      method,
      headers: { ...(token ? { authorization: 'Bearer ' + token } : {}), ...headers },
      ...(body === undefined ? {} : { body })
    }), env, null);
    const text = await r.text();
    let parsed = null; try { parsed = JSON.parse(text); } catch {}
    return { status: r.status, text, body: parsed, headers: r.headers };
  };

  const frame = JSON.stringify({
    format: 'universe-world-frame/1',
    space: { lattice: 'hex-axial-pointy', size: [12, 12], wraps: [true, true] },
    cells: 144,
    layout: [{ field: 'kind', type: 'u8', offset: 0 }],
    live: { tick: 40 },
  });
  const bytes = new Uint8Array(144 * 6).fill(7);

  ok((await hit('GET', '/universe/live.json')).status === 404,
    'with nothing streaming, a read says so rather than erroring');

  ok((await hit('PUT', '/universe/live.json', frame)).status === 401, 'a PUT with no token is rejected');
  ok((await hit('PUT', '/universe/live.json', frame, 'wrong-token-entirely')).status === 401,
    'a PUT with the wrong token is rejected');
  ok((await hit('GET', '/universe/live.json')).status === 404, 'and neither of them stored anything');

  ok((await hit('PUT', '/universe/live.json', JSON.stringify({ hello: 'there' }), TOKEN)).status === 400,
    'the token is not enough: arbitrary JSON is not a frame');
  ok((await hit('PUT', '/universe/live.json', '<script>alert(1)</script>', TOKEN)).status === 400,
    'nor is anything that does not parse -- the live slot cannot be made to serve a script');
  ok((await hit('PUT', '/universe/live.json',
    JSON.stringify({ format: 'universe-world-frame/1' }), TOKEN)).status === 400,
    'nor a frame with no space block, which is the thing the map draws from');
  ok((await hit('GET', '/universe/live.json')).status === 404, 'none of those three stored anything either');

  ok((await hit('PUT', '/universe/live.json', frame, TOKEN)).status === 200, 'a real frame with the token is accepted');
  ok((await hit('PUT', '/universe/live.bin', bytes, TOKEN)).status === 200, 'and so are its bytes');

  const got = await hit('GET', '/universe/live.json');
  ok(got.status === 200 && got.body.live.tick === 40, 'readable with no token at all -- the site is public');
  ok(got.headers.get('cache-control') === 'no-store',
    'and never cached: a cached photograph of a running world is a lie about the present');
  ok(got.headers.get('content-type').startsWith('application/json'), 'served as JSON');
  ok(!!got.headers.get('x-frame-uploaded'), 'carrying when it arrived, so a stalled stream is visible');

  const gotBin = await hit('GET', '/universe/live.bin');
  ok(gotBin.status === 200 && gotBin.text.length === 144 * 6, 'the bytes come back whole');
  ok(gotBin.headers.get('content-type') === 'application/octet-stream', 'as bytes, not as text');

  /* The stream gzips before it sends, and R2 returns bytes exactly as they
     arrived, so the encoding has to be declared back or the browser gets gzip
     and tries to parse it as JSON. */
  const gz = new Uint8Array(await new Response(
    new Response(frame).body.pipeThrough(new CompressionStream('gzip'))).arrayBuffer());
  ok((await hit('PUT', '/universe/live.json', gz, TOKEN, { 'content-encoding': 'gzip' })).status === 200,
    'a gzipped frame is accepted, and read to check it is a frame');
  ok((await hit('GET', '/universe/live.json')).headers.get('content-encoding') === 'gzip',
    'and comes back declared as gzip');
  ok((await hit('PUT', '/universe/live.json', frame, TOKEN, { 'content-encoding': 'br' })).status === 415,
    'an encoding the Worker cannot read to check is refused');

  ok((await hit('GET', '/universe/live.txt')).status === 404, 'there is no third slot');
  ok((await hit('GET', '/universe/live.json/extra')).status === 404, 'and no path under one');
  ok((await hit('GET', '/universe')).status === 404, 'and no listing');
  ok((await hit('POST', '/universe/live.json', frame, TOKEN)).status === 405, 'POST is not how a frame arrives');
  ok((await hit('DELETE', '/universe/live.json', undefined, TOKEN)).status === 405,
    'and a frame is overwritten, never deleted through here');

  /* The climbing media route builds keys under climb/ and cannot be pointed at
     these, which is what keeps one bucket safe to share. */
  ok((await hit('GET', '/media/file/../universe/live.bin')).status !== 200,
    'the media route cannot reach a universe key');

  /* Deployable before the R2 binding exists, like /media and /cs: a read says
     there is nothing here rather than failing in a way that looks like the run
     died. */
  const noBucket = { LOG: { idFromName: () => 'training', get: () => fresh() } };
  const bare = await worker.fetch(new Request('https://x/universe/live.json'), noBucket, null);
  ok(bare.status === 404, 'with no bucket bound at all, a read is a plain 404');
}

console.log('\n' + (failures ? `${failures} FAILURE${failures > 1 ? 'S' : ''}` : 'ALL WORKER RULES PASS'));
process.exit(failures ? 1 : 0);
