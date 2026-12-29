// Curated additions for the front door and the terminal's "latest" command.
// Newest first. Use frontDoor only for a public addition visitors can reach by clicking.
// A featured entry belongs to a listed room or a named section inside it (`href`).
// `play`, when set, is where the front door's card actually goes — straight into
// the thing itself rather than its room (Ric, 2026-12-10: clicking Catacombs on
// the front door should start the game, not open the Arcade first).
// `place` (1, 2 or 3) puts an entry in that spot on the front door whatever its
// date; spots nobody has claimed go to the newest. Ric, 2026-12-23: Catacombs,
// then the Arcade, then People Sandbox; 2026-12-26, Black Tiles in the Arcade's spot. Take a `place` out when something new
// should have the spot, or the new thing will never show.
// Climbing log updates stay in Last climb on the front door.
//
// Per-room banners can still opt in via data-latest-room, data-latest-prefix-own,
// and data-latest-skip-linked.
//
// `room` is which room the item belongs to. Set it — it is what lets a room use
// its own flavoured wording for its own items rather than the plain prefix.
// Held back on purpose, not forgotten — "How Big Everything Is" is live at
// how-big-everything-is/ and linked from Exploration, but it is not
// being announced yet. The banner shows the newest entry in this list, so
// putting it back at the top is the whole of "announce it".
//   {
//     date: "2026-08-01",
//     kind: "interactive",
//     room: "exploration",
//     title: "How Big Everything Is",
//     description: "One rail from an electron to the observable universe, everything on it drawn to the same scale. Zoom out and watch each thing you were just looking at collapse into a speck next to the next one.",
//     href: "how-big-everything-is/index.html",
//   },
window.RELAY_LATEST = [
  {
    date: "2026-12-29",
    kind: "game",
    room: "arcade",
    title: "FARLIGHT",
    description: "A whole new game. One button: smash through a city, a glass worm and the moon, and don’t miss.",
    href: "farlight/index.html",
  },
  {
    date: "2026-12-25",
    kind: "update",
    room: "arcade",
    title: "Catacombs: The Mechanic’s Cap",
    description: "A second prize. The quarries are flooding, and the city is paying you to go down and fix the machines.",
    href: "catacombs/index.html",
  },
  {
    date: "2026-12-25",
    kind: "game",
    room: "arcade",
    title: "Black Tiles",
    description: "Tap the black tiles, never the white. Four races, a Speed mode that never stops speeding up, and a relaxing Endless.",
    href: "arcade.html#black-tiles",
    play: "black-tiles/index.html",
    frontDoor: true,
    place: 2,
    preview: { skin: "tiles", media: { video: "assets/frontdoor/tiles" }, thumb: "assets/frontdoor/tiles.jpg", what: "Tap the black tiles, never the white.", alt: "Long black tiles sliding down four white columns, turning gray as they are tapped" },
  },
  {
    date: "2026-12-23",
    kind: "update",
    room: "arcade",
    title: "The Arcade",
    description: "It’s a real cabinet now. Push the stick, press the buttons and pick from fifteen games.",
    href: "arcade.html",
    frontDoor: true,
    preview: { media: { video: "assets/frontdoor/arcade" }, thumb: "assets/frontdoor/arcade.jpg", what: "Now a real cabinet, with fifteen games.", alt: "An arcade cabinet, its stick moving down a menu of fourteen games" },
  },
  {
    date: "2026-12-16",
    kind: "update",
    room: "exploration",
    title: "People Sandbox",
    description: "Follow a household, see why people choose what they do, and read the everyday story of a country across the seasons.",
    href: "exploration.html#people-sandbox",
    play: "people-sandbox/index.html",
    frontDoor: true,
    place: 3,
    preview: { skin: "people", media: { video: "assets/frontdoor/people" }, thumb: "assets/frontdoor/thumbs/people.jpg", alt: "A wide generated map zooms into a running village" },
  },
  {
    date: "2026-12-07",
    kind: "game",
    room: "arcade",
    title: "Catacombs",
    description: "Follow the clues to the King’s Crown under Paris with up to four friends.",
    href: "arcade.html#catacombs",
    play: "catacombs/index.html",
    frontDoor: true,
    place: 1,
    preview: { skin: "catacombs", media: { video: "assets/games/catacombs" }, thumb: "assets/games/catacombs.jpg", alt: "A flashlight sweeps the Catacombs title screen’s map" },
  },
  {
    date: "2026-12-07",
    kind: "update",
    room: "climbing",
    title: "Climbing clips in the log",
    description: "Scroll through the days out and watch the sends right where they happened in the log.",
    href: "climbing.html",
  },
  {
    date: "2026-11-13",
    kind: "new games",
    room: "arcade",
    title: "Nine games in the Arcade",
    description: "Solitaire, Tic-tac-toe, Chess, Wordle, Sudoku, Minesweeper, Tetris, Checkers and Snake each have their own page, with three saved visual styles and shared scoreboards for your initials.",
    href: "arcade.html",
    frontDoor: true,
    preview: { what: "Play nine classics in your browser, with shared scoreboards." },
  },
  {
    date: "2026-11-02",
    kind: "update",
    room: "entertainment",
    title: "Find something to watch",
    description: "The movie room is every film and show now, not just Ric's list: what's trending, films like the ones he scored highest, and a picker for tonight — by mood, genre, length, score, decade or the streaming service you have — with a Surprise me button when you can't decide.",
    href: "entertainment.html",
    frontDoor: true,
  },
  {
    date: "2026-10-31",
    kind: "update",
    room: "exploration",
    title: "Spacetime, rebuilt as lessons",
    description: "The Geometry of Spacetime is now four full lessons — light cones, time dilation, the loss of \"now\", and the expanding universe — with 25 figures you can drag and play: muons falling through the sky, the twin paradox drawn out, a GPS satellite with relativity switched off, and the whole history of the universe on one slider.",
    href: "spacetime/index.html",
  },
  {
    date: "2026-10-31",
    kind: "update",
    room: "entertainment",
    title: "Look up any movie or show",
    description: "The movie list's search now finds any film or show, not just the ones on the list: where it's streaming today, the whole franchise in story order or release order (Marvel, Star Wars, the Conjuring and more, shows included), which ones Ric has seen, and his score out of 100.",
    href: "entertainment.html",
  },
  {
    date: "2026-10-21",
    kind: "new room",
    room: "weather",
    title: "Weather",
    description: "The sky over wherever you are: when the rain starts, every hour, ten days ahead, radar, and the National Weather Service's warnings as issued. Tap Pro for Weather Pro — satellite, future radar, storm replays, soundings and the models side by side. Every forecast is scored against real airport thermometers every day.",
    href: "weather.html",
  },
  {
    date: "2026-10-03",
    kind: "new page",
    room: "psyche",
    title: "Studies",
    description: "A search engine over every registered clinical trial — psilocybin, ketamine, lithium, anything. Filter by status, phase and country, and see which ones have published results.",
    href: "projects/psyche/studies.html",
  },
  {
    date: "2026-09-21",
    kind: "new room",
    room: "entertainment",
    title: "Entertainment",
    description: "Three hundred and sixty-odd films and shows — everything watched, and everything still queued up with a note saying where to actually find it. Search it, or let it pick one for you.",
    href: "entertainment.html",
  },
  {
    /* The earliest date this checkout can vouch for — the room is a little
       older than the shallow history reaches. Order is what the banner reads. */
    date: "2026-09-19",
    kind: "new room",
    room: "arcade",
    title: "The Arcade",
    description: "The games have a room of their own: KONDRITE, now with a three-mission campaign, plus Starfield, FARLIGHT and Interstate 40. Real gameplay on every cover — click one to play.",
    href: "arcade.html",
  },
  {
    date: "2026-08-21",
    kind: "new room",
    room: "map",
    title: "ATLAS",
    description: "The private crew map is live behind a real login. Pins, notes and photos live in the database and nowhere else — ask Ric for access at the account page.",
    href: "map.html",
  },
  {
    date: "2026-08-17",
    kind: "new room",
    room: "training",
    title: "The Training Log",
    description: "A year of climbing and running, planned to the day and ticked off from wherever it actually happens. Fifty-two weeks, a calendar you can walk through, and every session opening onto what to do.",
    href: "training.html",
  },
  {
    date: "2026-08-04",
    kind: "interactive",
    room: "arcade",
    title: "KONDRITE",
    description: "Asteroids, with walls. Share one pile of lives against the rocks, or fight it out on a map sixteen screens wide while the wall closes in around you.",
    href: "kondrite/index.html",
  },
  {
    date: "2026-07-31",
    kind: "interactive",
    room: "exploration",
    title: "How Speed Affects Time",
    description: "One slider, two clocks, and the real night sky. Fly out at any speed, watch the sky fold into the view ahead, then come home and read what the trip cost you.",
    href: "how-speed-affects-time/index.html",
  },
  {
    date: "2026-07-24",
    kind: "game update",
    room: "arcade",
    title: "Starfield: A Relativistic Rocket",
    description: "Rebuilt on real physics. Burn at one gravity through the actual solar neighborhood and watch twelve years of your life cross the galaxy.",
    href: "starfield/index.html",
  },
  {
    date: "2026-07-24",
    kind: "interactive",
    room: "arcade",
    title: "FARLIGHT",
    description: "A playable experiment in momentum, contact, and clean landings.",
    href: "farlight/index.html",
  },
  {
    date: "2026-07-23",
    kind: "new room",
    room: "psyche",
    title: "Psyche: Human Systems",
    description: "Mood, criteria, and the imperfect tools we use to understand them.",
    href: "psyche.html",
  },
  {
    date: "2026-07-23",
    kind: "visualization",
    room: "psyche",
    title: "State-of-Mind Line",
    description: "An animated model of bipolar mood patterns moving through time.",
    href: "state-of-mind-line/index.html",
  },
];

(() => {
  function installLatestBanners() {
    const curated = Array.isArray(window.RELAY_LATEST) ? window.RELAY_LATEST : [];
    // projects/climbing/latest-climb.js is regenerated from climbs.md, so the
    // newest day out announces itself without anyone editing this list.
    const climb = window.RELAY_LATEST_CLIMB;
    const items = (climb ? [climb, ...curated] : curated)
      .slice()
      .sort((a, b) => String(b.date).localeCompare(String(a.date)));
    // The terminal's `latest` command reads this too, so both agree on what's newest.
    window.RELAY_LATEST_ALL = items;
    const here = new URL(location.href);

    document.querySelectorAll("[data-latest-banner]").forEach((banner) => {
      // data-latest-skip-linked (opt-in): don't announce something the
      // page already puts in front of the reader. /exploration lists all
      // three of its own projects, so the newest one was printed twice —
      // once as the banner, once as the card immediately beneath it.
      // Nav links don't count: being able to walk to a room is not the
      // same as being told it changed. Rooms that want the banner to
      // repeat one of their own entries simply don't set the attribute.
      const linked = banner.hasAttribute("data-latest-skip-linked")
        ? new Set(
            Array.from(document.querySelectorAll("a[href]"))
              .filter((link) => link !== banner && !link.closest("nav"))
              .map((link) => new URL(link.getAttribute("href"), here).pathname)
          )
        : null;

      const item = items.find((candidate) => {
        const destination = new URL(candidate.href, here);
        if (destination.pathname === here.pathname) return false;
        return !linked || !linked.has(destination.pathname);
      });
      if (!item) {
        banner.hidden = true;
        return;
      }

      banner.href = item.href;
      banner.setAttribute("aria-label", `Latest addition: ${item.title}`);

      const kicker = document.createElement("span");
      kicker.className = "latest-kicker";
      // Two prefixes per banner:
      //   data-latest-prefix      always safe — used for anything from anywhere
      //   data-latest-prefix-own  the room's own wording, ONLY for its own items
      //                           (pair it with data-latest-room)
      // The banner shows the newest thing on the whole site, not one room's
      // newest, so an unguarded flavoured prefix lies: /climbing announced a
      // relativity explainer as a "new route", /captures called it a "fresh
      // frame". If it isn't this room's item, fall back to the plain prefix.
      const ownsItem = banner.dataset.latestRoom && item.room === banner.dataset.latestRoom;
      const prefix = (ownsItem && banner.dataset.latestPrefixOwn)
        || banner.dataset.latestPrefix
        || "latest";
      // The climbing entry already reads as an announcement ("new routes sent"),
      // so it speaks for itself instead of taking the room's prefix.
      kicker.textContent = item === climb ? item.kind : `${prefix} // ${item.kind}`;

      const title = document.createElement("strong");
      title.className = "latest-title";
      title.textContent = item.title;

      const description = document.createElement("span");
      description.className = "latest-description";
      description.textContent = item.description;

      const meta = document.createElement("span");
      meta.className = "latest-meta";
      const time = document.createElement("time");
      time.dateTime = item.date;
      time.textContent = item.date;
      const arrow = document.createElement("span");
      arrow.setAttribute("aria-hidden", "true");
      arrow.textContent = "open →";
      meta.append(time, arrow);

      banner.replaceChildren(kicker, title, description, meta);
    });
  }

  /* ── days logged from a phone ──
     latest-climb.js is generated by build-data.py, so it only ever knows the
     newest trip that has been written into climbs.md. A day logged at the crag
     from add.html lives in the log service until it is written up, and the
     banner had no way to see it — the front page went on announcing a trip from
     weeks earlier as the newest thing climbing had.

     Runs AFTER the first paint, deliberately. The banner already shows
     something correct from static data; this can only ever replace it with
     something NEWER, so a slow request costs nothing and a missing one changes
     nothing. If web-trips.js is not on the page, this does not run at all. */
  async function upgradeClimbFromWeb() {
    if (!window.WebTrips) return;
    const days = await WebTrips.fetchDays();
    if (!days.length) return;

    const newest = days.slice().sort((a, b) =>
      String(b.date).localeCompare(String(a.date)))[0];
    const current = window.RELAY_LATEST_CLIMB;
    if (current && String(current.date) >= String(newest.date)) return;

    /* Worded the way build-data.py words the static one, because the two take
       turns filling the same banner and a day that read differently for having
       been logged from a phone would be the tell. Three things had to change:
       a ten-route day listed all ten names, a day with nothing sent still said
       "new routes sent", and "0 sent" was a description it could print.

       The one case that can't be reproduced here is "first time at X" — that
       needs every area ever visited, and this file deliberately doesn't load
       the 200 kB ledger to decorate one line. A first visit logged from a
       phone reads as an ordinary day until it's filed. */
    const routes = newest.routes.filter((r) => !r.unknown);
    const sent = routes.filter((r) => r.outcome === "sent");
    const worked = routes.filter((r) => r.outcome === "attempt");
    if (!routes.length && !newest.area) return;

    const headline = [...new Set(sent.map((r) => r.name))].slice(0, 3).join(", ");
    const bits = [
      sent.length ? `${sent.length} sent` : "",
      worked.length ? `${worked.length} worked` : "",
      newest.people.length ? `with ${newest.people.join(", ")}` : ""
    ].filter(Boolean);

    window.RELAY_LATEST_CLIMB = {
      date: newest.date,
      kind: sent.length ? "new routes sent" : "new climbing day",
      title: sent.length
        ? `${headline}${newest.area ? ` — ${newest.area}` : ""}`
        : `A day at ${newest.area || "the crag"}`,
      description: bits.join(" · ") || "Another day on rock.",
      href: `projects/climbing/index.html#trip-${newest.date}`
    };
    installLatestBanners();
  }

  function start() {
    installLatestBanners();
    upgradeClimbFromWeb();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", start, { once: true });
  } else {
    start();
  }
})();
