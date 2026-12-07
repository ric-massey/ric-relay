/* CLIMBING — the two parsers have to agree
   ------------------------------------------------------------------
   climbs.md is read twice: by build-data.py at a desk, and by
   climb-parse.js in a browser at a crag. The whole point of add.html
   is that a day typed into it lands in the data exactly as it would
   have if it had been typed into the markdown — so "exactly" has to
   be a thing that gets checked, not a thing that gets hoped.

   This parses the real climbs.md with the JavaScript and compares it,
   field by field, to what the Python wrote into climbs-data.js. 74
   trips, 258 routes, every key. Then it checks the round trip: a day
   composed by the page, parsed back, is the day that went in.

   Run:  node projects/climbing/test/parse-parity.js

   If it fails after a build-data.py change, climb-parse.js has fallen
   behind — the vocabulary regenerates itself, but the control flow in
   parse()/route() is hand-ported and this is what catches the drift.
   Exits non-zero on any disagreement.
*/
const fs = require('fs');
const path = require('path');
const assert = require('node:assert/strict');
const { runInNewContext } = require('node:vm');

const HERE = path.join(__dirname, '..');
global.window = global.window || {};
require(path.join(HERE, 'climb-vocab.js'));
const P = require(path.join(HERE, 'climb-parse.js'));

function loadGenerated(file, key) {
  const src = fs.readFileSync(path.join(HERE, file), 'utf8');
  const start = src.indexOf('{');
  const end = src.lastIndexOf('}') + 1;
  return JSON.parse(src.slice(start, end));
}

let failures = 0;
const rule = name => console.log('\nRULE  ' + name);
const fail = msg => { console.log('  FAIL  ' + msg); failures++; };
const pass = msg => console.log('  PASS  ' + (msg || ''));

/* ---------- the archive, both ways ---------- */

const DATA = loadGenerated('climbs-data.js');
const md = fs.readFileSync(path.join(HERE, 'climbs.md'), 'utf8');
const mine = P.parse(md);
P.mergeAliases(mine);

rule('climb-parse.js reads climbs.md into the same trips build-data.py does');
{
  if (mine.length !== DATA.trips.length) {
    fail(`${mine.length} trips here, ${DATA.trips.length} in climbs-data.js`);
  } else {
    let bad = 0;
    const TRIP_KEYS = ['date', 'dateRaw', 'area', 'notes', 'people', 'pitches',
      'boulders', 'hasPhoto', 'hasVideo'];
    const ROUTE_KEYS = ['name', 'grade', 'gradeKind', 'gradeRank', 'styles',
      'outcome', 'repeats', 'star', 'unknown', 'note', 'area', 'region', 'wall'];

    for (let i = 0; i < mine.length; i++) {
      const a = mine[i], b = DATA.trips[i];
      const where = b.date || b.dateRaw;
      for (const k of TRIP_KEYS) {
        if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) {
          fail(`${where} .${k}: ${JSON.stringify(a[k])} != ${JSON.stringify(b[k])}`);
          bad++;
        }
      }
      if (a.routes.length !== b.routes.length) {
        fail(`${where}: ${a.routes.length} routes here, ${b.routes.length} there`);
        bad++;
        continue;
      }
      for (let j = 0; j < a.routes.length; j++) {
        for (const k of ROUTE_KEYS) {
          if (JSON.stringify(a.routes[j][k]) !== JSON.stringify(b.routes[j][k])) {
            fail(`${where} "${b.routes[j].name}" .${k}: ` +
              `${JSON.stringify(a.routes[j][k])} != ${JSON.stringify(b.routes[j][k])}`);
            bad++;
          }
        }
      }
    }
    if (!bad) {
      const routes = mine.reduce((n, t) => n + t.routes.length, 0);
      pass(`${mine.length} trips, ${routes} routes, every field identical`);
    }
  }
}

rule('and ranks what he climbs most the same way too');
{
  const ranked = P.tally(mine, []);
  const theirs = DATA.index.mostClimbed;
  if (ranked.length !== theirs.length) {
    fail(`${ranked.length} unique routes here, ${theirs.length} there`);
  } else {
    let bad = 0;
    for (let i = 0; i < ranked.length; i++) {
      for (const k of Object.keys(theirs[i])) {
        if (JSON.stringify(ranked[i][k]) !== JSON.stringify(theirs[i][k])) {
          fail(`#${i + 1} ${theirs[i].name} .${k}: ` +
            `${JSON.stringify(ranked[i][k])} != ${JSON.stringify(theirs[i][k])}`);
          bad++;
        }
      }
    }
    if (!bad) pass(`${ranked.length} routes, same tallies and same order`);
  }
}

/* ---------- what the page writes ---------- */
/* Everything below is the add.html side: it composes markdown and the
   data comes from parsing that markdown back. If these two disagree
   the page is quietly recording something other than what it shows. */

const ROUND_TRIPS = [
  {
    name: 'an onsight',
    day: {
      date: '2026-08-25', area: 'Ijams Crag', people: 'Dorcey',
      routes: [{ name: 'Suttree', grade: '5.10b', style: 'onsight', outcome: 'sent', repeats: 1 }]
    },
    expect: { grade: '5.10b', gradeKind: 'rope', gradeRank: 41, styles: ['onsight'], outcome: 'sent', repeats: 1 }
  },
  {
    name: 'a flash',
    day: {
      date: '2026-08-25', area: 'Lilly Boulders',
      routes: [{ name: 'Popeye', grade: 'V3', style: 'flash', outcome: 'sent', repeats: 1 }]
    },
    expect: { grade: 'V3', gradeKind: 'boulder', gradeRank: 3, styles: ['flash'], outcome: 'sent', repeats: 1 }
  },
  {
    name: 'a redpoint after four goes',
    day: {
      date: '2026-08-25', area: 'Red River Gorge',
      routes: [{ name: 'Gold Rush', grade: '5.11d', style: 'redpoint', outcome: 'sent', repeats: 4 }]
    },
    expect: { grade: '5.11d', gradeRank: 47, styles: ['redpoint'], outcome: 'sent', repeats: 4 }
  },
  {
    name: 'three attempts and no send',
    day: {
      date: '2026-08-25', area: 'Red River Gorge',
      routes: [{ name: 'Tapeworm', grade: '5.12d', outcome: 'attempt', repeats: 3, star: true }]
    },
    expect: { outcome: 'attempt', repeats: 3, star: true, styles: [] }
  },
  {
    name: 'a lap on something already sent',
    day: {
      date: '2026-08-25', area: 'The Obed',
      routes: [{ name: 'Warm-Up Route', grade: '5.10b', outcome: 'sent', repeats: 2 }]
    },
    expect: { name: 'Warm-Up Route', outcome: 'sent', repeats: 2 }
  },
  {
    name: 'a trad lead with a note on it',
    day: {
      date: '2026-08-25', area: 'City of Rocks',
      routes: [{ name: 'Far Left', grade: '5.7', how: 'trad', outcome: 'sent', repeats: 1, note: 'small cams only' }]
    },
    expect: { styles: ['trad'], outcome: 'sent', note: 'small cams only' }
  },
  {
    name: 'a top rope that is not a lead tick',
    day: {
      date: '2026-08-25', area: 'Dierkies Lake',
      routes: [{ name: 'Romulus', grade: '5.10a', how: 'top rope', outcome: 'sent', repeats: 1 }]
    },
    expect: { styles: ['top rope'], outcome: 'sent' }
  },
  {
    /* Bug sweep B1-4: "Sent" in the form wrote no word into the line, and
       the note's "falls" turned it into an attempt. */
    name: 'a send whose note mentions a fall',
    day: {
      date: '2026-08-25', area: 'Ijams Crag',
      routes: [{ name: 'Suttree', grade: '5.10b', style: '', outcome: 'sent', repeats: 1, note: 'no falls' }]
    },
    expect: { outcome: 'sent', note: 'no falls' }
  }
];

rule('a phone day keeps a sector change, a "#" in a name, and partners with accents');
{
  /* Bug sweeps B1-5 and B1-8. */
  const trip = P.day(P.compose({
    date: '2026-08-25', area: 'Ijams Crag', people: 'Émile, Zoë Ødegaard', notes: '# not a heading',
    routes: [
      { name: 'One', grade: '5.9', wall: 'Main Wall', outcome: 'sent', repeats: 1 },
      { name: '#2 Crack', grade: '5.8', outcome: 'sent', repeats: 1 }
    ]
  }));
  const r = trip ? trip.routes : [];
  if (!trip || r.length !== 2) fail('the day did not come back with both routes');
  else if (r[0].wall !== 'Main Wall' || r[1].wall !== null) fail(`walls came back ${JSON.stringify(r.map(x => x.wall))}`);
  else if (r[1].name !== '#2 Crack') fail(`the second route came back as ${JSON.stringify(r[1].name)}`);
  else if (JSON.stringify(trip.people) !== '["Émile","Zoë Ødegaard"]') fail(`partners came back ${JSON.stringify(trip.people)}`);
  else if (!/\n# not a heading$/.test(trip.notes.trim())) fail(`notes came back ${JSON.stringify(trip.notes)}`);
  else pass();
}

rule('a day composed by the page parses back as the day that went in');
{
  let bad = 0;
  for (const c of ROUND_TRIPS) {
    const trip = P.day(P.compose(c.day));
    if (!trip) { fail(`${c.name}: composed to nothing`); bad++; continue; }
    if (trip.date !== c.day.date) {
      fail(`${c.name}: date came back ${trip.date}`); bad++;
    }
    if (trip.area !== c.day.area) {
      fail(`${c.name}: area came back ${JSON.stringify(trip.area)}`); bad++;
    }
    const r = trip.routes[0] || {};
    for (const k of Object.keys(c.expect)) {
      if (JSON.stringify(r[k]) !== JSON.stringify(c.expect[k])) {
        fail(`${c.name}: .${k} came back ${JSON.stringify(r[k])}, wanted ${JSON.stringify(c.expect[k])}`);
        bad++;
      }
    }
  }
  if (!bad) pass(`${ROUND_TRIPS.length} days, in and back out unchanged`);
}

rule('the shape of a day survives: sectors, partners, pitches');
{
  const day = {
    date: '2026-07-27', area: 'Red River Gorge', region: 'PMRP',
    people: 'Dorcey, Silas, Chayten', notes: 'impromptu trip', pitches: 3,
    routes: [
      { name: 'Maranda Rayne', grade: '5.9', wall: 'The Shire', style: 'onsight', outcome: 'sent', repeats: 1 },
      { name: 'Amarillo Sunset', grade: '5.11b', wall: 'The North 40', outcome: 'sent', repeats: 2 }
    ]
  };
  const trip = P.day(P.compose(day));
  const checks = [
    [trip.area, 'Red River Gorge', 'area'],
    [trip.routes[0].region, 'PMRP', 'first route region'],
    [trip.routes[0].wall, 'The Shire', 'first route wall'],
    [trip.routes[1].wall, 'The North 40', 'second route wall'],
    [trip.routes[1].repeats, 2, 'the x2'],
    [JSON.stringify(trip.people), '["Dorcey","Silas","Chayten"]', 'partners'],
    [trip.pitches, 3, 'pitches']
  ];
  let bad = 0;
  for (const [got, want, what] of checks) {
    if (got !== want) { fail(`${what}: ${JSON.stringify(got)} != ${JSON.stringify(want)}`); bad++; }
  }
  if (!bad) pass('two sectors under a region, three partners, three pitches');
}

/* A route Ric has climbed before has to land on the SAME row of the
   most-climbed table, not next to it — which is the one thing a second
   spelling would quietly break. */
rule('a web day folds into the ledger rather than sitting beside it');
{
  const before = DATA.index.mostClimbed.find(e => e.name === 'Cavers Route');
  const trip = P.day(P.compose({
    date: '2026-08-25', area: 'Red River Gorge',
    routes: [{ name: 'cavers', grade: '5.2', outcome: 'sent', repeats: 1 }]
  }));
  const after = P.tally([trip], DATA.index.mostClimbed)
    .filter(e => P.canonicalRoute(e.name) === 'Cavers Route');
  if (after.length !== 1) fail(`"cavers" made ${after.length} rows, not 1`);
  else if (after[0].ascents !== before.ascents + 1) {
    fail(`ascents went ${before.ascents} -> ${after[0].ascents}`);
  } else if (after[0].lastDate !== '2026-08-25') {
    fail(`lastDate stayed ${after[0].lastDate}`);
  } else {
    pass(`"cavers" joined Cavers Route: ${before.ascents} -> ${after[0].ascents} ascents`);
  }
}

/* An iPhone types ’ and climbs.md types '. Same route, same row — and it
   wasn't: "Jr’s corner" logged at Lilly sat next to Jr's Corner in the
   most-climbed table, so a problem he had been on four times read as two
   problems, and the newer one never reached Current Projects. */
rule('a route typed on a phone joins the row it belongs to');
{
  const same = [
    ['Jr\u2019s corner', "Jr's Corner"],
    ['Buddah\u2019s Belly', "Buddah's Belly"],
    ['JR\u2019S CORNER', "Jr's Corner"]
  ];
  let bad = 0;
  for (const [typed, want] of same) {
    const got = P.canonicalRoute(typed);
    if (got !== want) { fail(`${JSON.stringify(typed)} canonicalised to ${JSON.stringify(got)}, wanted ${JSON.stringify(want)}`); bad++; }
  }

  const before = DATA.index.mostClimbed.find((e) => e.name === "Jr's Corner");
  const trip = P.day(P.compose({
    date: '2026-08-16', area: 'Lilly Boulders',
    routes: [{ name: 'Jr\u2019s corner', grade: 'V6', outcome: 'attempt', repeats: 1 }]
  }));
  const rows = P.tally([trip], DATA.index.mostClimbed)
    .filter((e) => P.canonicalRoute(e.name) === "Jr's Corner");
  if (rows.length !== 1) { fail(`it made ${rows.length} rows, not 1`); bad++; }
  else if (rows[0].attempts !== before.attempts + 1) {
    fail(`attempts went ${before.attempts} -> ${rows[0].attempts}`); bad++;
  }
  if (!bad) pass(`three spellings, one row: ${before.attempts} -> ${rows[0].attempts} attempts`);
}

rule('the home scroll and full log use the same anchors for every outing');
{
  require(path.join(HERE, 'climb-ui.js'));
  const keys = window.ClimbUI.tripKeys(DATA.trips);
  if (new Set(keys).size !== DATA.trips.length) fail('two outings had the same anchor');
  else if (!['2023-07-07', '2023-07-07-2', 'undated', 'undated-2'].every(key => keys.includes(key))) {
    fail('an existing duplicate-date or undated anchor changed');
  } else pass();
}

async function checkClimbStamp() {
  rule('the footer uses when a climb was added, including backdated phone entries');
  global.ClimbParse = P;
  require(path.join(HERE, 'web-trips.js'));
  const { merge, formatLastClimbAdded } = window.WebTrips;
  const archiveStamp = '2026-08-13T20:00:00Z';
  const phoneStamp = '2026-08-17T01:00:00Z';
  const route = { name: 'A route', grade: '5.9' };
  const merged = { trips: [{ date: '2026-08-10', routes: [], people: [] }], lastClimbAdded: archiveStamp };
  global.ClimbHost = { fetch: async () => ({ ok: false }) };
  await merge(merged);
  if (merged.lastClimbAdded !== archiveStamp) fail('an unavailable service changed the archive stamp');

  const days = {
    '2026-08-08': { date: '2026-08-08', area: 'A crag', routes: [route], lastClimbAdded: phoneStamp, updated: '2026-08-19T23:30:00Z' },
    '2026-08-10': { date: '2026-08-10', area: 'A crag', routes: [route], updated: '2026-08-25T18:00:00Z' },
    '2026-08-11': { date: '2026-08-11', area: 'A crag', routes: [route], updated: '2026-08-15T18:00:00Z' },
    '2026-08-12': { date: '2026-08-12', area: 'A crag', lastClimbAdded: null, updated: '2026-08-24T19:00:00Z' }
  };
  global.ClimbHost = { fetch: async () => ({ ok: true, json: async () => ({ days }) }) };
  await merge(merged);
  if (merged.lastClimbAdded !== phoneStamp || formatLastClimbAdded(merged) !== '16 Aug 2026') {
    fail('the front page did not keep the latest visible climb addition in Eastern time');
  } else {
    pass('a backdated climb wins over later outings, edits and duplicate records');
  }

  const legacy = { trips: [], lastClimbAdded: archiveStamp };
  delete days['2026-08-08'];
  delete days['2026-08-10'];
  await merge(legacy);
  if (legacy.lastClimbAdded !== days['2026-08-11'].updated) fail('an older phone entry lost its save timestamp');
}

async function checkDisciplineStats() {
  rule('mixed outings count in both outdoor disciplines while board sends stay separate');
  const dated = '2026-08-01';
  const trips = [
    { date: dated, people: [], routes: [
      { name: 'Rope Anchor', grade: '5.10a', gradeKind: 'rope', outcome: 'sent' },
      { name: 'Boulder Mantle', grade: 'V4', gradeKind: 'boulder', outcome: 'sent' },
      { name: 'Ungraded Problem', grade: null, outcome: 'sent' },
    ] },
    { date: dated, people: [], routes: [{ name: 'Rope Roof', grade: '5.12b', outcome: 'sent' }] },
    { date: null, people: [], routes: [{ name: 'Old Boulder', grade: 'V6', outcome: 'sent' }] },
  ];
  const panels = ['rope', 'bouldering', 'boards'].map(id => ({ id, hidden: true, closest() { return this; } }));
  const view = { querySelectorAll: () => panels }, totals = {};
  const links = panels.map(({ id }) => ({ hash: `#${id}`, setAttribute() { this.active = true; }, removeAttribute() { this.active = false; } }));
  const controls = { querySelectorAll: () => links, scrollIntoView() {} };
  const location = { hash: '#bouldering' };
  let switchView;
  const html = fs.readFileSync(path.join(HERE, 'stats.html'), 'utf8');
  const script = html.match(/<script>([\s\S]*?)<\/script>/)[1];
  const api = { merge: async () => {} };
  await runInNewContext(script, {
    window: {
      CLIMBING_DATA: { trips, stats: { trips: 3, sends: 5 } },
      BOARD_DATA: { boards: { kilter: { label: 'Kilter',
        stats: { sessions: 9, sends: 30, totalTries: 64, hardest: { name: 'Board Dyno', grade: 'V11', angle: 40 },
          pyramid: [{ grade: 'V6', count: 8 }, { grade: 'V11', count: 2 }],
          months: [{ month: '2026-08', sessions: 1 }, { month: '2026-11', sessions: 2 }] },
        entries: [
          { date: dated, uuid: 'dyno', name: 'Board Dyno', grade: 'V11', difficulty: 31, ascent: true, angle: 40 },
          { date: dated, uuid: 'dyno', name: 'Board Dyno', grade: 'V11', difficulty: 31, ascent: false, angle: 40 },
          { date: dated, uuid: 'project', name: 'Board Project', grade: 'V13', difficulty: 37, ascent: false, angle: 40 },
        ],
      } } },
      addEventListener: (type, fn) => { if (type === 'hashchange') switchView = fn; },
      scrollTo() {},
    },
    ClimbUI: window.ClimbUI, ClimbParse: P, WebTrips: api, WebTodo: api,
    document: { getElementById: id => ({ view, totals, 'stats-links': controls })[id] || panels.find(p => p.id === id) },
    location,
  });
  const sections = view.innerHTML.split('<section ').slice(1);
  const [rope, boulder, board] = sections;
  assert.match(rope, /<b>2<\/b><span>dated outings/);
  assert.match(rope, /trip-2026-08-01-2/);
  assert.match(rope, /Busiest days[\s\S]*?trip-2026-08-01"[\s\S]*?2 routes/);
  assert.doesNotMatch(rope, /Boulder Mantle|Board Dyno|Ungraded Problem/);
  assert.match(boulder, /<b>1<\/b><span>dated outings/);
  assert.match(boulder, /<b>2<\/b><span>sends/);
  assert.match(boulder, /Old Boulder/);
  assert.match(rope, /class="year-chart"[\s\S]*?class="arc"[\s\S]*?Rope Roof[\s\S]*?height:34px;background:var\(--g12\)[\s\S]*?class="arclabels"/);
  assert.match(boulder, /class="year-chart"[\s\S]*?class="arc"[\s\S]*?Boulder Mantle/);
  assert.doesNotMatch(boulder, /Rope Roof|Board Dyno|Ungraded Problem/);
  assert.match(board, /<b>30<\/b><span>sends logged/);
  assert.match(board, /Board Dyno · 40°/);
  assert.match(board, /Hardest each year[\s\S]*?board.html#kilter\/2026-08-01[\s\S]*?V11/);
  assert.match(board, /Busiest sessions[\s\S]*?2 problems/);
  assert.match(board, /Sessions by month[\s\S]*?--bar-fill:34%[\s\S]*?Aug ’26[\s\S]*?--bar-fill:68%[\s\S]*?Nov ’26/);
  assert.match(board, /Grade pyramid[\s\S]*?V11[\s\S]*?--bar-fill:25%[\s\S]*?V6[\s\S]*?--bar-fill:100%/);
  assert.match(board, /Most climbed[\s\S]*?Board Dyno[\s\S]*?1 session/);
  assert.match(board, /1 session<\/span><span class="chart-ticks" aria-hidden="true"><i><\/i><\/span>/);
  assert.deepEqual(panels.filter(p => !p.hidden).map(p => p.id), ['bouldering']);
  assert.equal(links[1].active, true);
  location.hash = '#boards';
  switchView();
  assert.deepEqual(panels.filter(p => !p.hidden).map(p => p.id), ['boards']);
  assert.equal(totals.hidden, true);
  assert.match(totals.innerHTML, /3 outdoor outings · 5 sends \(1 unclassified\)/);
  pass();
}

checkClimbStamp().then(checkDisciplineStats).then(() => {
  console.log('\n' + (failures ? `${failures} DISAGREEMENT${failures > 1 ? 'S' : ''}` : 'THE CLIMBING CHECKS PASS'));
  process.exitCode = failures ? 1 : 0;
}).catch(err => { console.error(err); process.exitCode = 1; });
