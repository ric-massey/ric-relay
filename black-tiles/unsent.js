/* Scores that were saved but could not be sent (2026-12-26: the shared database refused every
   request for a while, and a score saved then stayed on the phone for good). They wait here and
   go up when the scoreboard answers. Each keeps the id it was first sent with, so one that did
   arrive before the connection dropped is not counted twice.

   TilesUnsent({ get, set, post, sent }): get() and set(rows) are the storage, post(row) sends one
   and throws Error('refused') if it can never be taken, sent(row, answer) hears of each success. */
(function (root) {
  'use strict';
  function TilesUnsent({ get, set, post, sent }) {
    let busy = null;
    /* read afresh every time: another tab may have sent some */
    const all = () => { const rows = get(); return Array.isArray(rows) ? rows : []; };
    const add = (row) => set(all().filter((r) => r.id !== row.id).concat(row).slice(-200));
    const drop = (id) => set(all().filter((r) => r.id !== id));
    async function go() {
      for (const row of all()) {
        let answer;
        try { answer = await post(row); }
        catch (e) { if (e.message !== 'refused') return; drop(row.id); continue; }
        drop(row.id); sent(row, answer);
      }
    }
    return { all, add, send() { return busy || (busy = go().finally(() => { busy = null; })); } };
  }
  if (typeof module !== 'undefined') module.exports = TilesUnsent; else root.TilesUnsent = TilesUnsent;
})(typeof self !== 'undefined' ? self : this);
