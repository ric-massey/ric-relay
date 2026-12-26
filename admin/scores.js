/* Admin — Scores. The Arcade's boards, to take a made-up score off one or let a held one on.
 *
 * The Worker (/arcade/admin in worker/arcade.mjs) lets this page in on the signed-in site account, as it does
 * Analytics. Black Tiles runs it can't check wait here as "held". Nothing is deleted, so every button can be undone.
 * Initials are letters only by the time they are stored, but everything still goes through esc(). */
(() => {
  'use strict';
  const HOST = /^(localhost|127\.0\.0\.1)$/.test(location.hostname) ? location.origin : 'https://training-log.rmbuster82.workers.dev';
  const esc = (s) => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  const BOARDS = [
    ['tiles-20', 'Black Tiles, 20'], ['tiles-50', 'Black Tiles, 50'], ['tiles-100', 'Black Tiles, 100'], ['tiles-200', 'Black Tiles, 200'],
    ['tiles-endless', 'Black Tiles, Speed'], ['tiles-calm', 'Black Tiles, Endless'], ['snake', 'Snake'], ['tetris', 'Tetris'], ['tetris-sprint', 'Tetris sprint'],
    ['tetris-timed', 'Tetris timed'], ['solitaire', 'Solitaire'], ['wordle-practice', 'Word practice'],
    ...['easy', 'medium', 'hard', 'expert'].flatMap((d) => [['mines-' + d, 'Minesweeper ' + d], ['sudoku-' + d, 'Sudoku ' + d]]),
  ];
  const nameOf = (b) => (BOARDS.find(([k]) => k === b) || [b, b])[1];
  const show = (board, n) => (/^tiles-\d+$/.test(board) ? (n / 1000).toFixed(3) + ' s' : Number(n).toLocaleString('en-US'));
  const when = (t) => new Date(t).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
  const S = { root: null, token: null, board: 'tiles-20', data: null, msg: '', on: false, turn: 0 };

  const button = (action, r, text) => `<button class="btn" type="button" data-score-act="${action}" data-score="${esc(r.id)}" aria-label="${esc(`${text} ${r.initials} ${show(r.board, r.score)}`)}">${text}</button>`;
  function table(rows, acts, { board = false, why = false } = {}) {
    return `<table class="an-t"><tbody>${rows.map((r) => `<tr><td><b>${esc(r.initials)}</b> ${esc(show(r.board, r.score))}<br><small>${board ? esc(nameOf(r.board)) + '. ' : ''}${esc(when(r.at))}${why && r.why ? '. ' + esc(r.why[0].toUpperCase() + r.why.slice(1)) : ''}</small></td><td class="n">${acts.map(([a, t]) => button(a, r, t)).join(' ')}</td></tr>`).join('')}</tbody></table>`;
  }
  function draw(d, board, msg = '') {
    const pick = `<div class="an-bar"><label>Board <select id="score-board">${BOARDS.map(([k, n]) => `<option value="${k}"${k === board ? ' selected' : ''}>${esc(n)}</option>`).join('')}</select></label></div>`;
    const note = msg ? `<p class="notice" role="alert">${esc(msg)}</p>` : '';
    if (!d) return pick + note + (msg ? '' : '<p class="an-empty">Loading…</p>');
    const rows = d.scores.map((r) => ({ ...r, board }));
    return pick + note
      + (d.held.length ? `<section class="an-panel"><h3>Waiting for you</h3>${table(d.held, [['restore', 'Allow'], ['discard', 'Leave off']], { board: true, why: true })}</section>` : '')
      + `<section class="an-panel"><h3>${esc(nameOf(board))}</h3>${rows.length ? table(rows, [['remove', 'Remove']]) + `<p class="an-note">${rows.length < d.total ? `The best ${rows.length} of ${Number(d.total)}.` : `${rows.length} in all.`}</p>` : '<p class="an-empty">No scores yet.</p>'}</section>`
      + (d.removed.length ? `<section class="an-panel"><h3>Taken off</h3>${table(d.removed, [['restore', 'Put back']], { board: true })}</section>` : '');
  }
  const paint = () => { if (S.on) S.root.innerHTML = draw(S.data, S.board, S.msg); };

  async function call(query, options = {}) {
    let r;
    try { r = await fetch(HOST + '/arcade/admin' + query, { ...options, headers: { 'x-admin-session': await S.token(), ...(options.body ? { 'content-type': 'application/json' } : {}) } }); }
    catch (_) { throw new Error('Could not reach the scoreboard.'); }
    if (r.status === 404 && !options.body) throw new Error('The Worker with this in it is not deployed yet.');
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw new Error(r.status === 401 ? 'The scoreboard did not accept this sign-in.' : j.error || `The scoreboard said ${r.status}.`);
    return j;
  }
  async function load() {
    const mine = ++S.turn;
    try { const d = await call('?board=' + encodeURIComponent(S.board)); if (mine === S.turn) S.data = d; }
    catch (e) { if (mine === S.turn) S.msg = e.message; }
    if (mine === S.turn) paint();
  }
  let wired = false;
  function wire(root) {
    root.addEventListener('change', (e) => { if (e.target.id === 'score-board') { S.board = e.target.value; S.data = null; S.msg = ''; paint(); load(); } });
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-score-act]'); if (!b) return;
      b.disabled = true; S.msg = '';
      try { await call('', { method: 'POST', body: JSON.stringify({ action: b.dataset.scoreAct, id: b.dataset.score }) }); }
      catch (err) { S.msg = err.message; }
      load();
    });
  }
  window.AdminScores = {
    show(root, token) { S.root = root; S.token = token; if (!wired) { wire(root); wired = true; } if (!S.on) { S.on = true; S.data = null; S.msg = ''; load(); } paint(); },
    hide() { S.on = false; S.turn++; },
    draw,   // pure, for the tests
  };
})();
