/* Admin — Games. Whether people want to play, and what happened when they did.
 *
 * Ric, 2026-12-28: "The three metrics I'd prioritize above everything else:
 * active playtime, voluntary retries, and voluntary return rate." So those
 * three lead the tab, head the comparison table, and lead every game's panel.
 *
 * The numbers are the Worker's GET /stats/games (worker/plays.mjs, which says
 * what each word means). It lets this page in on the signed-in site account,
 * as it does Analytics. A share is always shown with what it is a share of,
 * and never as a percentage of fewer than five: 1 of 1 is not "100%".
 * Drawing is pure (window.AdminGames.draw) and everything goes through esc(). */
(() => {
  'use strict';
  const HOST = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin : 'https://training-log.rmbuster82.workers.dev';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const fmt = (n) => Number(n || 0).toLocaleString('en-US', { maximumFractionDigits: 1 });
  const count = (n, one, many = one + 's') => `${fmt(n)} ${n === 1 ? one : many}`;
  const sum = (o) => Object.values(o || {}).reduce((a, n) => a + n, 0);
  function dur(s) {
    s = Math.round(Number(s) || 0);
    if (s < 60) return s + 's';
    if (s < 3600) return Math.floor(s / 60) + 'm' + (s < 600 && s % 60 ? ' ' + (s % 60) + 's' : '');
    return Math.floor(s / 3600).toLocaleString('en-US') + 'h ' + String(Math.floor((s % 3600) / 60)).padStart(2, '0') + 'm';
  }
  const share = (n, of, none = '—') => (!of ? none : of < 5 ? `${fmt(n)} of ${fmt(of)}` : Math.round((n / of) * 100) + '%');
  const ofWhat = (n, of, what) => (of >= 5 ? `${fmt(n)} of ${fmt(of)} ${what}` : what);

  // ── names for things ──────────────────────────────────────────────────────
  const NAMES = {
    catacombs: 'Catacombs', kondrite: 'KONDRITE', tiles: 'Black Tiles', tetris: 'Tetris', chess: 'Chess', checkers: 'Checkers',
    people: 'People Sandbox', physics: 'Physics Sandbox', farlight: 'FARLIGHT', offramp: 'OFFRAMP', snake: 'Snake', solitaire: 'Solitaire',
    sudoku: 'Sudoku', minesweeper: 'Minesweeper', wordle: 'Word game', tictactoe: 'Tic-tac-toe',
  };
  const ONE = { catacombs: 'trip', people: 'world', physics: 'world', farlight: 'run', offramp: 'run', chess: 'match', checkers: 'match' };
  const roundOf = (g) => ONE[g] || 'round', plural = (w) => (w === 'match' ? 'matches' : w + 's');
  const MODES = {
    alone: 'Alone', server: 'On a server', tutorial: 'Tutorial', cpu: 'Computer, playing White', 'cpu-black': 'Computer, playing Black',
    two: 'Two people, passing the device', table: 'Two people, across the table', online: 'A friend online', calm: 'Endless', endless: 'Speed',
    draw1: 'Draw one', draw3: 'Draw three', daily: 'Daily', practice: 'Practice', past: 'Past daily words', timed: 'Timed', royale: 'Battle royale',
  };
  const modeName = (game, m) => (game === 'tiles' && /^\d+$/.test(m) ? m + ' tiles' : game === 'tetris' && !m ? 'Marathon'
    : (game === 'checkers' || game === 'tictactoe') && m === 'cpu' ? 'Computer' : MODES[m] || (m ? m[0].toUpperCase() + m.slice(1) : 'All'));
  const ENDS = { won: 'Won', lost: 'Lost', drawn: 'Drawn', done: 'Finished', died: 'Died', surfaced: 'Climbed out', saved: 'Saved for later', quit: 'Given up', left: 'Page closed' };
  const WORDS = {
    thing: 'The thing in the dark', buried: 'The buried man', court: 'The Court of Miracles', swallower: 'The swallower', wax: 'The wax man', seven: 'The Seven', king: 'The King of Thunes',
    walls: 'The dead in the walls', mare: 'The mare', cataphile: 'A cataphile', ankou: 'The Ankou', washer: 'The washerwoman', hooded: 'A hooded man', demon: "The priest's demon",
    hums: 'The humming', choir: 'The Choir', poison: 'Poison', voisin: 'La Voisin', lady: 'The White Lady', operator: 'The operator', reds: 'The red ones',
    player: 'Another player', other: 'Something else', sheet: 'The surveyed map', trodden: 'Trodden tunnels', rooms: 'Rooms', remote: 'Remote tunnels', bones: 'Bone rooms', wet: 'Wet tunnels', work: 'Workings',
    computer: 'Computer', friend: 'A friend, same device', online: 'A friend online', preset: 'A preset', custom: 'Their own settings',
    crown: 'The Crown', mechanic: "The Mechanic's", none: 'None',
  };
  const word = (w) => WORDS[w] || String(w)[0].toUpperCase() + String(w).slice(1);

  // ── pieces ────────────────────────────────────────────────────────────────
  const kpi = (label, value, note) => `<div class="stat an-kpi"><b>${value}</b><span>${label}</span><small>${note}</small></div>`;
  const fact = (label, value, note = '') => `<div><dt>${label}</dt><dd>${value}${note ? `<small>${note}</small>` : ''}</dd></div>`;
  /* What part of a whole: the bar is the share, and the count is written beside it. */
  function parts(title, rows) {
    rows = rows.filter((r) => r[1] > 0).sort((a, b) => b[1] - a[1]);
    const all = rows.reduce((a, r) => a + r[1], 0);
    if (!all) return '';
    return `<div><h4>${esc(title)}</h4><table class="an-t"><tbody>${rows.map(([l, n]) => `<tr><td class="k"><i class="fill" style="width:calc(${(n / all).toFixed(3)} * (100% - 8px))"></i><span>&nbsp;${esc(l)}</span></td><td class="n">${fmt(n)}</td></tr>`).join('')}</tbody></table></div>`;
  }
  const wordsOf = (f, but = '') => ((f && f.words) || []).filter(([w]) => w !== but).map(([w, n]) => [word(w), n]);
  function hist(title, f, show = fmt) {
    if (!f || !f.bins) return '';
    /* Bars one wide are whole things (a floor, a party of three): no empty bars before the first, and each is named. */
    const bins = f.width === 1 && show === fmt ? f.bins.slice(Math.max(0, f.bins.findIndex((b) => b[1]))) : f.bins, each = bins !== f.bins || (f.width === 1 && show === fmt);
    const high = Math.max(...bins.map((b) => b[1])), last = bins.length - 1;
    const name = ([v], i) => (f.width === 1 && show === fmt ? fmt(v) + (i === last && f.max > v ? ' or more' : '')
      : i === last && f.max >= v + f.width ? show(v) + ' or more' : show(v) + ' to ' + show(v + f.width));
    return `<div><h4>${esc(title)}</h4><small class="an-dim">Typically ${show(f.median)}, one in ten ${show(f.p90)} or more</small>
      <div class="gm-hist" role="group" aria-label="${esc(title)}">${bins.map((b, i) => { const t = `${name(b, i)}: ${fmt(b[1])}`; return `<div class="an-col" tabindex="0" role="img" title="${esc(t)}" aria-label="${esc(t)}"><i style="height:${(b[1] / high) * 100}%"></i></div>`; }).join('')}</div>
      <div class="an-axis${each ? ' gm-each' : ''}">${(each ? bins : [bins[0], bins[last]]).map(([v], i, a) => `<span>${show(v)}${i === a.length - 1 && i && f.max > v ? '+' : ''}</span>`).join('')}</div></div>`;
  }
  const wordCount = (f, w) => (((f && f.words) || []).find((x) => x[0] === w) || [0, 0])[1];

  /* One game's scores, a mode at a time: Tetris's sprint is seconds and lower is better, its marathon is points. */
  function scoreShow(game, mode) {
    if (game === 'tiles') return /^\d+$/.test(mode) ? (n) => (n / 1000).toFixed(1) + ' s' : (n) => fmt(n) + ' tiles';
    if (game === 'farlight') return fmt;
    if (game === 'wordle') return (n) => count(n, 'guess', 'guesses');
    if (game === 'sudoku' || game === 'minesweeper' || game === 'solitaire' || (game === 'tetris' && mode === 'sprint')) return dur;
    return fmt;
  }
  function scores(x) {
    const F = x.facts, keys = Object.keys(F).filter((k) => /^score(:|$)/.test(k)).sort((a, b) => F[b].n - F[a].n);
    return keys.map((k) => { const m = k.slice(6); return hist(keys.length > 1 || m ? `Scores, ${modeName(x.game, m)}` : 'Scores', F[k], scoreShow(x.game, m)); }).join('');
  }
  function bests(x) {
    let beat = 0, of = 0;
    for (const [k, f] of Object.entries(x.facts)) if (/^pb(:|$)/.test(k)) { beat += wordCount(f, 'beat'); of += wordCount(f, 'beat') + wordCount(f, 'no'); }
    return of ? fact('Beat their best', share(beat, of), ofWhat(beat, of, 'with a best to beat')) : '';
  }
  const num = (label, f, show = fmt, note = 'typically') => (f && f.n ? fact(label, show(f.median), note) : '');

  /* ── what is worth knowing about each game ── [facts, charts] */
  function own(x) {
    const F = x.facts, E = {}, main = {};
    for (const [m, o] of Object.entries(x.ends)) for (const [how, n] of Object.entries(o)) {
      E[how] = (E[how] || 0) + n;
      if (m !== 'tutorial') main[how] = (main[how] || 0) + n;
    }
    const finished = ['won', 'lost', 'drawn', 'done'].reduce((a, k) => a + (E[k] || 0), 0);
    const every = x.rounds + x.carried, one = roundOf(x.game);
    const perVisit = fact(`${plural(one)[0].toUpperCase() + plural(one).slice(1)} a visit`, fmt(x.rounds / Math.max(1, x.visits)));
    const finish = fact('Finished', share(finished, x.rounds), ofWhat(finished, x.rounds, `${plural(one)} started`));
    const carried = x.carriedOn.of ? fact('Carried on later', share(x.carriedOn.n, x.carriedOn.of), ofWhat(x.carriedOn.n, x.carriedOn.of, 'saved or left open')) : '';
    if (x.game === 'catacombs') {
      const out = (main.won || 0) + (main.surfaced || 0), fates = out + (main.died || 0), prizes = wordsOf(F.prize, 'none').reduce((a, p) => a + p[1], 0);
      return [
        (fates ? fact('Got out alive', share(out, fates), ofWhat(out, fates, 'trips that ended down there or outside')) : '')
        + (F.prize ? fact('Prizes brought back', fmt(prizes)) : '')
        + num('Time underground', F.under, dur, 'a typical trip')
        + (F.party ? fact('Party', fmt(F.party.sum / F.party.n), 'people, on average') : '')
        + (x.ends.tutorial ? fact('Tutorial finished', share(x.ends.tutorial.won || 0, sum(x.ends.tutorial)), ofWhat(x.ends.tutorial.won || 0, sum(x.ends.tutorial), 'begun')) : '')
        + (F.saves ? fact('Saves', fmt(F.saves.sum)) : '') + carried,
        hist('Deepest floor', F.floor) + parts('What killed them', wordsOf(F.cause)) + parts('Where they died', wordsOf(F.place))
        + hist('Floor they died on', F.died) + parts('Expedition', wordsOf(F.job)) + parts('Prize', wordsOf(F.prize, 'none'))
        + hist("The Crown's steps done, of 8", F.steps) + hist("The Mechanic's machines fixed, of 3", F.machines) + hist('Party size', F.party),
      ];
    }
    if (x.game === 'kondrite') return [
      num('A match lasts', F.lasted, dur, 'a typical one') + num('Farthest from home', F.far) + num('Distance flown', F.dist, fmt, 'a typical sitting')
      + (F.jobs ? fact('Jobs done', fmt(F.jobs.sum)) : '') + (F.charted ? fact('Things charted', fmt(F.charted.sum)) : '')
      + (F.online ? fact('Matches online', share(F.online.sum, F.online.n), ofWhat(F.online.sum, F.online.n, 'matches')) : '') + carried,
      hist('Pilots in a match', F.pilots) + hist('Match length', F.lasted, dur) + hist('Wave reached in Survival', F.wave) + hist('Campaign mission reached', F.mission) + hist('Farthest from home', F.far),
    ];
    if (x.game === 'people' || x.game === 'physics') {
      const t = x.game === 'people' ? F.days : F.seconds, show = x.game === 'people' ? (n) => count(n, 'day') : dur;
      return [
        num('Simulated time', t, show, 'a typical world') + num('Settings changed', F.changes, fmt, 'before starting, a typical world')
        + num('Things done to it', F.acts, fmt, 'while it ran, a typical world') + num('People to begin with', F.people)
        + fact('Links copied', fmt(F.copied ? F.copied.sum : 0), 'the only way to keep a world')
        + fact('Opened from a link', share(F.linked ? F.linked.sum : 0, every), ofWhat(F.linked ? F.linked.sum : 0, every, 'worlds')),
        hist('Simulated time', t, show) + hist('Settings changed', F.changes) + parts('Started from', wordsOf(F.start)),
      ];
    }
    if (F.vs) {
      const res = F.resigned ? F.resigned.sum : 0;
      return [perVisit + finish + (x.game === 'chess' || x.game === 'checkers' ? fact('Resigned', share(res, finished), ofWhat(res, finished, 'finished')) : '') + carried,
        parts('Against', wordsOf(F.vs)) + parts('Computer level', wordsOf(F.level))];
    }
    return [perVisit + bests(x) + (x.game === 'farlight' || x.game === 'offramp' ? '' : finish)
      + num('Distance driven', F.km, (n) => fmt(n) + ' km') + num('Exits taken', F.exits) + num('Lines cleared', F.lines) + carried, scores(x)];
  }

  function panel(x) {
    const [facts, charts] = own(x), one = roundOf(x.game), ends = {}, modes = Object.entries(x.ends).map(([m, o]) => [modeName(x.game, m), sum(o)]);
    for (const [m, o] of Object.entries(x.ends)) if (m !== 'tutorial') for (const [how, n] of Object.entries(o)) ends[how] = (ends[how] || 0) + n;
    return `<section class="an-panel gm-panel" id="gm-${esc(x.game)}"><h3 class="gm-title">${esc(NAMES[x.game] || x.game)}</h3>
      <dl class="gm-facts">
        ${fact('Active playtime', dur(x.active), `${dur(x.visitSeconds)} in a typical visit`)}
        ${fact('Tried again', share(x.retry.n, x.retry.of), ofWhat(x.retry.n, x.retry.of, plural(one) + ' that ended'))}
        ${fact('Came back', share(x.back.n, x.back.of, 'Too soon'), x.back.of ? ofWhat(x.back.n, x.back.of, 'players, within a week') : 'nobody has had a week yet')}
        ${facts}
      </dl>
      <div class="gm-split">${charts}${modes.length > 1 ? parts('Mode', modes) : ''}${parts('How it ended', Object.entries(ends).map(([k, n]) => [ENDS[k] || k, n]))}</div></section>`;
  }

  const RANGES = [['today', 'Today'], ['7d', '7 days'], ['30d', '30 days'], ['90d', '90 days'], ['all', 'All time']];
  function draw(d, range, msg = '') {
    const bar = `<div class="an-bar"><div class="an-ranges" role="group" aria-label="Range">${RANGES.map(([k, l]) => `<button type="button" class="an-range" data-gm-range="${k}" aria-pressed="${range === k}">${l}</button>`).join('')}</div></div>`;
    const note = msg ? `<p class="notice" role="alert">${esc(msg)}</p>` : '';
    if (!d) return bar + note + (msg ? '' : '<p class="an-empty">Loading…</p>');
    const t = d.total, most = Math.max(1, ...d.games.map((g) => g.active));
    if (!d.games.length) return bar + note + `<p class="an-empty">${d.since ? 'Nobody played in this range.' : 'Nobody has played since counting began.'}</p>`;
    return bar + note + `<div class="stats an-kpis gm-three">
        ${kpi('Active playtime', dur(t.active), `${count(t.players, 'player')}, ${count(t.visits, 'visit')}`)}
        ${kpi('Tried again', share(t.retry.n, t.retry.of), ofWhat(t.retry.n, t.retry.of, 'rounds that ended'))}
        ${kpi('Came back', share(t.back.n, t.back.of, 'Too soon'), t.back.of ? ofWhat(t.back.n, t.back.of, 'players, within a week') : 'nobody has had a week yet')}
      </div>
      <section class="an-panel"><h3>By game</h3><div class="an-scroll"><table class="an-t">
        <thead><tr><th>Active playtime</th><th class="n">Time</th><th class="n">Tried again</th><th class="n">Came back</th><th class="n">Players</th><th class="n">Rounds</th></tr></thead>
        <tbody>${d.games.map((g) => `<tr><td class="k"><i class="fill" style="width:calc(${(g.active / most).toFixed(3)} * (100% - 8px))"></i><span><button type="button" class="an-pick" data-gm-to="${esc(g.game)}">&nbsp;${esc(NAMES[g.game] || g.game)}</button></span></td>
          <td class="n">${dur(g.active)}</td><td class="n">${share(g.retry.n, g.retry.of)}</td><td class="n">${share(g.back.n, g.back.of)}</td><td class="n">${fmt(g.players)}</td><td class="n">${fmt(g.rounds)}</td></tr>`).join('')}</tbody></table></div>
        <p class="an-note">Counting since ${esc(new Date(d.since).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' }))}. Time counts only with the page in front and a key, tap or move in the last minute. Tried again: started another in the same visit after one ended. Came back: played again on a later day within a week of their first, over the last 13 weeks whatever the range. Devices you ignore under Analytics, and automated tests, are left out.</p></section>`
      + d.games.map(panel).join('');
  }

  // ── the tab ───────────────────────────────────────────────────────────────
  const S = { root: null, token: null, range: '30d', data: null, msg: '', on: false, turn: 0 };
  const paint = () => { if (S.on) S.root.innerHTML = draw(S.data, S.range, S.msg); };
  async function load() {
    const mine = ++S.turn;
    let data = null, msg = '';
    try {
      const r = await fetch(`${HOST}/stats/games?range=${S.range}&tz=${-new Date().getTimezoneOffset()}`, { headers: { 'x-admin-session': await S.token() } });
      if (r.ok) data = await r.json();
      else msg = r.status === 404 ? 'The Worker with this in it is not deployed yet.' : r.status === 401 ? 'The counter did not accept this sign-in.' : `The counter said ${r.status}.`;
      if (data && !data.games) { data = null; msg = 'The Worker with this in it is not deployed yet.'; }
    } catch (_) { msg = 'Could not reach the counter.'; }
    if (mine !== S.turn) return;
    S.data = data; S.msg = msg; paint();
  }
  let wired = false;
  function wire(root) {
    root.addEventListener('click', (e) => {
      const r = e.target.closest('[data-gm-range]'), to = e.target.closest('[data-gm-to]');
      if (r) { S.range = r.dataset.gmRange; S.data = null; S.msg = ''; paint(); load(); }
      if (to) document.getElementById('gm-' + to.dataset.gmTo)?.scrollIntoView({ block: 'start' });
    });
  }
  window.AdminGames = {
    show(root, token) { S.root = root; S.token = token; if (!wired) { wire(root); wired = true; } if (!S.on) { S.on = true; S.data = null; S.msg = ''; load(); } paint(); },
    hide() { S.on = false; S.turn++; },
    draw, dur, share,   // pure, for the tests
  };
})();
