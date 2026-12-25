/* Piano Tiles on the site account: colours and sound, so they follow you to another phone
   (Ric, 2026-12-25). Nobody needs an account to play, and index.html loads this file only when
   this browser is signed in.

   Plain HTTP to Supabase, no library, as catacombs/account.js does it: the session is the one
   /account/ and ATLAS keep, in their own storage key, so signing in anywhere on the site counts
   here. The table is piano_tiles_settings, one row that only its owner can touch.

   TilesAccount.start({ get, set, say }): get() is what is set here, set(o) takes what the
   account has, say(text) is the line under the settings. Returns { save }. */
(() => {
  'use strict';
  const cfg = window.CONFIG || {}, URL_ = cfg.SUPABASE_URL, KEY = cfg.SUPABASE_ANON_KEY;
  if (!URL_ || !KEY) return;
  const STORE = 'sb-' + new URL(URL_).hostname.split('.')[0] + '-auth-token', SYNCED = 'classics:tiles:synced';
  const read = (k) => { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch { return null; } };
  const write = (k, v) => { try { v === null ? localStorage.removeItem(k) : localStorage.setItem(k, JSON.stringify(v)); } catch { /* private window */ } };

  async function session() {
    const s = read(STORE);
    if (!s || !s.access_token || !s.user) return null;
    if ((s.expires_at || 0) * 1000 - Date.now() > 60000) return s;
    const r = await fetch(URL_ + '/auth/v1/token?grant_type=refresh_token', { method: 'POST', headers: { apikey: KEY, 'content-type': 'application/json' }, body: JSON.stringify({ refresh_token: s.refresh_token }) });
    if (!r.ok) { if (r.status === 400 || r.status === 401) write(STORE, null); return null; }
    const d = await r.json();
    if (!d.expires_at && d.expires_in) d.expires_at = Math.floor(Date.now() / 1000) + d.expires_in;
    write(STORE, d);
    return d;
  }
  async function table(s, query, options = {}) {
    const r = await fetch(URL_ + '/rest/v1/piano_tiles_settings' + query, { ...options, headers: { apikey: KEY, authorization: 'Bearer ' + s.access_token, 'content-type': 'application/json', ...options.headers } });
    if (!r.ok) throw Error('the account service said ' + r.status);
    return r.json();
  }

  function start({ get, set, say }) {
    let sent = null, timer = 0, ready = false;
    const fail = () => say('Couldn’t reach your account. Kept on this device.');
    async function push() {
      const s = await session();
      if (!s) { say(''); return; }
      const now = JSON.stringify(get());
      if (now !== sent) {
        const rows = await table(s, '?on_conflict=user_id', { method: 'POST', headers: { prefer: 'resolution=merge-duplicates,return=representation' }, body: JSON.stringify({ settings: JSON.parse(now), updated_at: new Date().toISOString() }) });
        sent = now;
        if (rows[0]) write(SYNCED, { id: s.user.id, at: rows[0].updated_at });
      }
      say('Saved to your account.');
    }
    /* What the account has wins if another device changed it since this one last looked, or if
       this browser was last used by another account. Otherwise what is set here is sent. */
    (async () => {
      const s = await session();
      if (!s) { say(''); return; }
      const row = (await table(s, '?select=settings,updated_at'))[0], last = read(SYNCED) || {};
      if (row && (last.id !== s.user.id || last.at !== row.updated_at)) {
        set(row.settings || {});
        write(SYNCED, { id: s.user.id, at: row.updated_at });
        sent = JSON.stringify(get());
      } else sent = row ? JSON.stringify(row.settings) : null;
      ready = true;
      await push();
    })().catch(() => { ready = true; fail(); });
    /* a colour being dragged changes many times a second; send it once it stops */
    return { save() { clearTimeout(timer); timer = setTimeout(() => { if (ready) push().catch(fail); }, 800); } };
  }
  window.TilesAccount = { start };
})();
