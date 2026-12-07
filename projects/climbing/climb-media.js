/* CLIMBING — photos and video for a day
   ────────────────────────────────────────────────────────────────────────────
   The bytes live in R2 behind the log service, not in this repo. A send clip is
   tens of megabytes and permanent; git is the wrong shape for that, and Pages
   caps a site at about a gigabyte. The Worker holds the gate and the bucket;
   this is the small client that every page shares.

   Same reason web-trips.js exists rather than living inside the deep log: the
   room page needs the same answer, and a second private copy is how the two
   pages end up disagreeing about what has been recorded.

       await ClimbMedia.load();
       ClimbMedia.of('2026-08-18')      // [{id, kind, src, route, caption, …}]

   Reads are public and never carry a token. Writes go through Owner, which is
   where the password lives — and the Worker is what actually refuses one, so
   nothing here is a security boundary. */
(function (global) {
  /* The location scrub (assets/scrub-media.js), loaded from beside this
     file's own src so every page that uploads gets it without listing it. */
  const SCRUB_SRC = (() => {
    const me = document.currentScript && document.currentScript.src;
    return me ? new URL('../../assets/scrub-media.js', me).href : null;
  })();
  let scrubLoaded = null;
  const loadScrub = () => global.ScrubMedia ? Promise.resolve() : (scrubLoaded = scrubLoaded || new Promise((ok, no) => {
    if (!SCRUB_SRC) return no(new Error('no scrub'));
    const s = document.createElement('script');
    s.src = SCRUB_SRC; s.onload = ok; s.onerror = () => { scrubLoaded = null; no(new Error('no scrub')); };
    document.head.appendChild(s);
  }));

  /* Where a photo was taken goes before it leaves the phone (hard rule 1):
     the file is read and its camera notes dropped, losslessly. HEIC can't be
     edited that way, so it is redrawn as a JPEG, which keeps none of them.
     Resolves to a Blob, or to {error} when the file can't be cleaned — it is
     never sent as it came. */
  async function clean(file, type) {
    try { await loadScrub(); } catch (e) { return { error: 'could not load the location scrub — try again' }; }
    if (type === 'image/heic' || type === 'image/heif') {
      try {
        const bmp = await createImageBitmap(file);
        const c = document.createElement('canvas');
        c.width = bmp.width; c.height = bmp.height;
        c.getContext('2d').drawImage(bmp, 0, 0);
        const jpg = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.92));
        if (jpg) return { blob: jpg, type: 'image/jpeg' };
      } catch (e) {}
      return { error: 'this browser cannot open HEIC — send it as a JPEG' };
    }
    /* In place: these bytes were just read and are nobody else's, and a
       second copy of a big clip is what runs a phone out of memory. */
    const out = global.ScrubMedia.bytes(type, new Uint8Array(await file.arrayBuffer()), { inPlace: true });
    if (!out) return { error: 'that file could not be cleaned of its location, so it was not sent' };
    return { blob: new Blob([out], { type }), type };
  }

  /* The Worker hands back a PATH, not a URL — it has no reliable idea of its own
     public name, and under the dev server its origin is one no browser can
     reach. The page knows the host; the page builds the URL. */
  const url = rec => ClimbHost.origin() + rec.path;

  const outdoor = { path: '/media', days: {}, loaded: null };
  const boards = { path: '/media/board', days: {}, loaded: null, configured: false };

  function loadIndex(index, force) {
    if (index.loaded && !force) return index.loaded;
    index.loaded = (async () => {
      try {
        const r = await ClimbHost.fetch(index.path, { cache: 'no-store' });
        if (r.ok) {
          const body = await r.json();
          index.configured = body.configured === true;
          index.days = body.days || {};
        }
      } catch (e) { /* A missing media service leaves the logbook readable. */ }
      return index.days;
    })();
    return index.loaded;
  }

  const load = force => loadIndex(outdoor, force);
  const loadBoards = async force => { await loadIndex(boards, force); return boards.configured; };
  const withSource = m => ({ ...m, src: url(m) });
  const of = date => (outdoor.days[date] || []).map(withSource);
  const boardRef = (board, climb, angle, mirror) => ({ board, climb: String(climb).toLowerCase(), angle, mirror: !!mirror });
  const boardClips = target => Object.values(boards.days).flat()
    .filter(m => m.target && m.target.board === target.board && m.target.climb === target.climb &&
      m.target.angle === target.angle && m.target.mirror === target.mirror)
    .sort((a, b) => b.date.localeCompare(a.date) || String(a.at).localeCompare(String(b.at))).map(withSource);
  const boardDay = (board, date) => (boards.days[date] || []).filter(m => m.target?.board === board).map(withSource);
  const has = date => !!outdoor.days[date]?.length;
  /* The one clip a day gets to lead with: first video, else first photo. */
  const feature = date => of(date).find(m => m.kind === 'video') || of(date)[0] || null;

  /* XHR rather than fetch, for one reason: upload progress. A 60MB clip going
     up on a phone with two bars is a thirty-second silence otherwise, and a
     silent thirty seconds is indistinguishable from a hang — which is exactly
     when somebody taps the button again. */
  async function uploadTo(index, date, file, opts) {
    const token = global.Owner && Owner.token();
    if (!token) return { error: 'not signed in' };
    const type = file.type || byExtension(file.name);
    if (index === boards && !/^video\//.test(type)) return { error: 'Choose a video for this climb.' };
    const cleaned = await clean(file, type);
    if (cleaned.error) return { error: cleaned.error };
    /* Anything that fits in one request goes in one; a bigger video goes in
       pieces, because Cloudflare refuses any single request over 100MB. */
    const path = index.path + '/' + date;
    const sendFile = cleaned.blob.size > PIECE_OVER && /^video\//.test(cleaned.type) ? sendInPieces : send;
    const result = await sendFile(path, file.name, cleaned.blob, cleaned.type, token, opts);
    if (result.ok) (index.days[date] || (index.days[date] = [])).push(result);
    return result;
  }

  const upload = (date, file, opts = {}) => uploadTo(outdoor, date, file, opts);
  const uploadBoard = (target, date, file, opts = {}) => uploadTo(boards, date, file, { ...opts, target });

  const describe = (name, opts) => {
    const q = new URLSearchParams({ name: name || '' });
    if (opts.route) q.set('route', opts.route);
    if (opts.caption) q.set('caption', opts.caption);
    if (opts.target) {
      const { board, climb, angle, mirror } = opts.target;
      q.set('board', board);
      q.set('climb', climb);
      q.set('angle', angle);
      q.set('mirror', mirror ? '1' : '0');
    }
    return q;
  };

  /* One request, answered as JSON. onProgress gets bytes sent so far. */
  function request(path, { body, type, token, onProgress }) {
    return new Promise(resolve => {
      const xhr = new XMLHttpRequest();
      xhr.open('POST', ClimbHost.origin() + path);
      xhr.setRequestHeader('authorization', 'Bearer ' + token);
      if (type) xhr.setRequestHeader('content-type', type);
      if (onProgress) xhr.upload.onprogress = e => onProgress(e.loaded);
      xhr.onload = () => {
        let out = {};
        try { out = JSON.parse(xhr.responseText); } catch (e) {}
        resolve({ status: xhr.status, body: out });
      };
      xhr.onerror = () => resolve({ status: 0, body: {} });
      xhr.send(body == null ? null : body);
    });
  }

  /* A big clip, in pieces: start, each piece in turn, then done. A piece that
     fails is tried again a couple of times before giving up — on two bars at
     a crag, one dropped request should not cost the 200MB already sent. If it
     does give up, the pieces are thrown away rather than left half-made. */
  async function sendInPieces(path, name, blob, type, token, opts) {
    const q = describe(name, opts);
    q.set('up', 'start');
    q.set('size', String(blob.size));
    const start = await request(`${path}?${q}`, { type, token });
    if (start.status !== 200) {
      return { error: start.body.error || (start.status ? `upload failed (${start.status})` : 'no signal — the upload did not go') };
    }
    const { key, uploadId, partSize } = start.body;
    const at = `${path}?` + new URLSearchParams({ key, id: uploadId });
    const parts = [];
    let sent = 0;
    for (let n = 1, from = 0; from < blob.size; n += 1, from += partSize) {
      const piece = blob.slice(from, Math.min(from + partSize, blob.size));
      let got = null;
      for (let tries = 0; tries < 3 && !got; tries += 1) {
        const r = await request(`${at}&up=part&n=${n}`, {
          body: piece, type: 'application/octet-stream', token,
          onProgress: opts.onProgress && (b => opts.onProgress((sent + b) / blob.size))
        });
        if (r.status === 200 && r.body.etag) got = r.body;
        else if (r.status && r.status < 500) break;     // refused, not dropped
      }
      if (!got) {
        await request(`${at}&up=abort`, { token });
        return { error: `the upload stopped at ${Math.round(sent / 1048576)}MB of ${Math.round(blob.size / 1048576)}MB — try it again` };
      }
      parts.push({ partNumber: got.partNumber, etag: got.etag });
      sent += piece.size;
    }
    const done = await request(`${at}&up=done`, {
      body: JSON.stringify({ parts }), type: 'application/json', token
    });
    if (done.status !== 200) {
      await request(`${at}&up=abort`, { token });
      return { error: done.body.error || `upload failed (${done.status})` };
    }
    return done.body;
  }

  async function send(path, name, body, type, token, opts) {
    const result = await request(`${path}?${describe(name, opts)}`, {
      body, type, token, onProgress: opts.onProgress && (bytes => opts.onProgress(bytes / body.size))
    });
    if (result.status === 200 && result.body.ok) return result.body;
    return { error: result.body.error || (result.status ? `upload failed (${result.status})` : 'no signal — the upload did not go') };
  }

  const EXT = {
    jpg: 'image/jpeg', jpeg: 'image/jpeg', png: 'image/png', webp: 'image/webp',
    gif: 'image/gif', heic: 'image/heic', heif: 'image/heif',
    mp4: 'video/mp4', mov: 'video/quicktime', m4v: 'video/x-m4v', webm: 'video/webm'
  };
  const byExtension = name =>
    EXT[String(name || '').split('.').pop().toLowerCase()] || 'application/octet-stream';

  async function remove(date, id) {
    if (!global.Owner || !Owner.on()) return false;
    const out = await Owner.post(`/media/${date}/${id}`, { remove: true });
    if (!out) return false;
    outdoor.days[date] = (outdoor.days[date] || []).filter(m => m.id !== id);
    return true;
  }

  /* Which route a photo is of, set after the fact.

     Nothing at a crag asks, so most files arrive without one, and until this
     existed the only way to correct that was to delete the file and upload it
     again — 74MB back up a phone connection to fix a spelling. The label lives
     in the log service rather than on the object, so this is a few dozen bytes
     either way. The local copy is patched too, so the page it was set from
     doesn't have to reload to show it. */
  async function label(date, id, fields) {
    if (!global.Owner || !Owner.on()) return false;
    const out = await Owner.post(`/media/${date}/${id}`, {
      route: String(fields.route || ''),
      caption: String(fields.caption || '')
    });
    if (!out) return false;
    (outdoor.days[date] || []).forEach(m => {
      if (m.id !== id) return;
      m.route = String(fields.route || '');
      m.caption = String(fields.caption || '');
    });
    return true;
  }

  /* What the file picker should offer. Kept next to the Worker's allowlist on
     purpose — a type accepted here and refused there is a failed upload with no
     explanation, which is the worst version of this to debug on a phone. */
  const ACCEPT = 'image/jpeg,image/png,image/webp,image/gif,image/heic,image/heif,' +
                 'video/mp4,video/quicktime,video/webm,video/x-m4v,.jpg,.jpeg,.png,.heic,.mov,.mp4,.m4v,.webm';
  /* Kept next to the Worker's caps for the same reason: a photo goes in one
     request, so it stops at Cloudflare's 100MB; a video goes in pieces, so it
     stops at the gigabyte a phone can hold in memory to scrub. */
  const MAX_PHOTO_BYTES = 100 * 1024 * 1024;
  const MAX_BYTES = 1024 * 1024 * 1024;
  /* Over this a video goes in pieces; under it, in one request as before. */
  const PIECE_OVER = 90 * 1024 * 1024;
  const limitFor = file =>
    /^video\//.test(file.type || byExtension(file.name)) ? MAX_BYTES : MAX_PHOTO_BYTES;
  /* What a page says when a file is over its limit. */
  const tooBig = file => {
    const mb = n => n >= 1073741824 ? `${(n / 1073741824).toFixed(n % 1073741824 ? 1 : 0)}GB` : `${Math.round(n / 1048576)}MB`;
    return `${file.name} is ${mb(file.size)} — the limit for a ${
      limitFor(file) === MAX_BYTES ? 'video' : 'photo'} is ${mb(limitFor(file))}.`;
  };

  const VIDEO_ACCEPT = 'video/mp4,video/quicktime,video/webm,video/x-m4v,.mov,.mp4,.m4v,.webm';
  global.ClimbMedia = { host: ClimbHost.origin, load, of, has, feature, upload, remove, label, url,
    loadBoards, boardRef, boardClips, boardDay, uploadBoard,
    ACCEPT, VIDEO_ACCEPT, MAX_BYTES, limitFor, tooBig, byExtension };
})(window);
