/* CLEAN ADDRESS — no .html in the address bar
   ────────────────────────────────────────────────────────────────────────────
   Ric (2026-12-23): "is there anyway to make it so every page doesnt have
   .html on the url?" GitHub Pages already answers /arcade with arcade.html and
   /chess/ with chess/index.html; it was the site's own links that spelled the
   file out. The links in the code stay as files on purpose, because every page
   has to open straight from the folder and from `python3 -m http.server`,
   neither of which knows what /arcade is. So the tidying happens here:

     1. arriving at /arcade.html or /chess/index.html (an old bookmark, a
        shared link, a script that set location) shows /arcade or /chess/;
     2. a link is tidied as it is pointed at, focused or pressed, so the long
        address does not flash by or show on hover.

   Both forms sit in the same folder, so relative paths on the page still
   resolve. `index.html` goes on any web server; `.html` only on the real site,
   where the short address answers a refresh.

   Load it in <head>, before anything that reads the address, and not deferred.
   404.html leaves it out: the address there is the broken one, and should show
   as typed. `ARRIVED_PATH` keeps the path as it came for assets/visit.js, so
   the visitor counts carry on under the names they already have. */
(function () {
  try {
    window.ARRIVED_PATH = location.pathname;
    if (!/^https?:$/.test(location.protocol) || window.top !== window) return;
    var live = /^(www\.)?ricmassey\.com$/.test(location.hostname);

    var clean = function (path) {
      path = path.replace(/\/index\.html$/, '/');
      return live ? path.replace(/([^/])\.html$/, '$1') : path;
    };

    var here = clean(location.pathname);
    if (here !== location.pathname) history.replaceState(history.state, '', here + location.search + location.hash);

    var tidy = function (e) {
      var a = e.target && e.target.closest ? e.target.closest('a[href]') : null;
      if (!a || a.origin !== location.origin || a.hasAttribute('download')) return;
      var to = clean(a.pathname);
      if (to !== a.pathname) a.setAttribute('href', to + a.search + a.hash);
    };
    ['pointerover', 'pointerdown', 'focusin', 'click'].forEach(function (kind) {
      document.addEventListener(kind, tidy, { capture: true, passive: true });
    });
  } catch (e) { /* the long address works too */ }
})();
