# Accounts, and prizes nobody can write in

Agreed with Ric and built on 2026-12-10 ("okay lets do it"). It replaces "no accounts" (2026-12-01) with
**optional** accounts. Nothing here changes the game for somebody who never signs in. **It is live only once Ric has
done the two steps under "Switching it on".**

## What Ric asked for

- "people can make accounts if they want. which will save their settings and prizes. but you shouldnt need to
  sign in." Signing in is never needed to play.
- "this should be the same account to my website": the site account (`account/`, ATLAS's Supabase project).
- The prizes are becoming things you wear and show off, "and i dont want people to loose them".
- "is there a way to make it so they cant write the crowns into it?", and then: "i just want cost to be as low as
  possible while making it difficult to cheat".
- A prize may take a few minutes to reach the account, as long as the game says so, in its own world: "the crown
  will be available in a few minutes when [the man who hired you] recieves the crown and makes sure its the real one".

## The account

- **The same account as the rest of the site**, signed into on the game's own page (below, "Signing in"; the site's
  `account/?for=catacombs` still works too). A guest plays exactly as now, everything kept in the browser.
- **No approval for Catacombs.** A confirmed email is enough. It opens nothing private: every account reads and
  writes only its own row, and ATLAS stays locked by its own `has_page_access('atlas')`, which this does not touch.
- **Settings follow the account**: settings, controls, name, colours (today's `catacombs:*` local storage). The
  browser can write these itself.
- **Prizes the browser can never write.** The table refuses them from any browser, the owner's included. Only the
  checker below adds one.

## The check: fingerprints while you play, replays of the moments

1. **A trail while you play.** A signed-in player's page sends the world's fingerprints (the lockstep's own, every
   two seconds, `hash` in `rules/multi.js`) to the server in batches: a step number and a number each, nothing else
   (`catacombs_mark`). The server refuses a fingerprint for a step further on than the game could have played since
   that account's trail for the game began, and never lets one be rewritten. A game is the server's room and the
   world's number (`room-game`).
2. **A proof at each prize moment.** The crown's are the skull wall, the plaque, the third piece, the crypt's door,
   the lid, the crown taken and the crown carried out (`Proof.PRIZES`). Each sends the world as saved at a fingerprinted
   step 30 seconds to two minutes before it (a save is kept once a minute) and every step after
   (`catacombs_claim`). The proof is kept in the browser until the server has it, so closing the page loses nothing.
   Only somebody on the winning team claims the last moment, and the player is known by `p.acct` (the `sign` action,
   a hash of the account, set by the player himself).
3. **A replay where it costs nothing.** `.github/workflows/catacombs-claims.yml` runs `tools/check-claims.mjs`
   (free on a public repo, no time limit), started by the game ("Starting the check", below). It checks the saved world is the one fingerprinted, replays the
   stretch, checks every fingerprint on the way against the trail, and looks for the moment with the account's
   player on the right side of it. The last moment is kept only when every earlier one was proven in the same world,
   by this account or any other signed-in player whose trail shares a fingerprint with it; it waits for those, and
   after a day without them it is refused. Proofs are emptied once checked; trails go after two days.

What it proves: every puzzle was really solved, in order, and no moment was made up afterwards. What it does not:
a modified page cheating *between* moments (say, keeping monsters off), which the spot checks make risky and which
needs a believable live trail faked the whole game.

The Supabase admin key the Action needs is a GitHub secret, never in the repo (root hard rule 1). Supabase's own
server functions were ruled out for the replay: they allow about two seconds of work a call (see below).

## Starting the check (2026-12-23)

Ric: "Fix the crown delay". The Action's timer asks for every 15 minutes, but GitHub starts it when it has room: seen
every three to eight hours that week, under a line promising "a few minutes". So the page asks for it:

1. Once the crown's last proof (or a save) is on the server, `ring` in `account.js` calls `POST /claims/ring` on the
   site's Worker with the player's own session. A crown still waiting is rung for again, three times more at most.
2. `worker/catacombs.mjs` asks Supabase, as that player, whether they have anything waiting. If so it fires the
   `catacombs-claims` event at GitHub with the Worker's `GH_TOKEN`, once per account every 20 seconds.
3. The Action checks everything waiting, not only that player's.

The ring decides nothing: a forged one can only make the checker look. **The timer stays as the backstop**, so a Worker
that is down, or has no `GH_TOKEN`, costs the old wait and never the crown.

## In the game

The prize is yours in the world at once. Your account shows it as being checked until the Action has run. While
it waits the game says Ric's line (2026-12-11), plainly, not in anybody's voice (`GARNIER` in `account.js`):

> The crown may take a few minutes to appear on your account.

When it is kept or refused, the word comes from Garnier, since he is who you are bringing it to (the opening letter,
`draw/crown.js`), but never by name: no player-facing text names him (`catacombs/AGENTS.md`, 2026-12-10). Those two
lines are still Claude's draft.

## Measured (2026-12-10)

Ten minutes into a game, five players on the lower floors with the cast about, driven as `test/save.test.mjs` does:

| | |
|---|---|
| A saved world | 252 KB, 65 KB gzipped (one player near the surface: 4 KB) |
| Loading it | about 0.1 s |
| Replaying two minutes of it | about 5.6 s on Ric's PC, the same world to the byte |

So a proof is small, and a replay is about twenty times faster than playing, but too slow for a two-second
function: hence the Action. Not yet measured: a proof saved **in a browser** replaying identically in Node on the
Action's Linux machine (`Dm.math` is meant to guarantee it; the fingerprint exists because browsers once drifted).

## Saved games (2026-12-16)

The host's own, on their account: README, "Saving a game", for what Ric asked. A browser never writes a save straight
into the table, and never a prize:

- **Saving** (`catacombs_save`, `account.js` `save`): the page waits for the next step it fingerprints, sends that
  fingerprint, then the save (`rules/keep.js`) and the world it was made from, gzipped. The function needs that
  fingerprint to be on the account's trail already, keeps at most three saves (a fourth needs `replace`, one of your
  own). It can be played at once; the checker looks behind it.
- **The checker** (`Proof.verifySave`): the world sent must be the one fingerprinted, and making the save from it again
  must give the save that was kept. Then it writes `proven`, the prize's moments proven in that world by then (by the
  same rule as a crown's: anybody signed in whose trail shares a fingerprint), and empties the world. A save stays
  waiting while a claim in its game does, up to a day.
- **Carrying on** (`catacombs_resume`): the owner opens their own save under a new game, checked or not (Ric,
  2026-12-24: "Make saves instant"), only never a refused one. The game waits for the save's check and takes its
  `proven` then, so an unchecked save can never make a crown. The host's page sends
  the opened world's fingerprint, taken the moment it opens (`openSaved`), as the new game's first; the checker works it out from the save (`Proof.start`) and
  confirms the game, or refuses it.
- **The crown** carried out of a confirmed game counts the save's `proven` moments, for anybody whose trail in that
  game shares a fingerprint with the host's. It is kept under the line's first game (`root`), so the same save opened
  again gives nobody a second; a save of a carried-on game keeps the line.
- **Thrown away while a game carried on from it is unconfirmed**, or replaced, a save is only hidden (`binned`, a trigger
  in `20261224180000_catacombs_instant_saves.sql`): the checker still needs it, and deletes it after. Before that the
  new game was refused and its crown would have been too.
- **Thrown away**: a save nobody carried on from for 90 days, and a refused one after a week. Saves' worlds are emptied
  once checked; the trail of a game whose save or carrying-on is still waiting is kept until it is checked.

A save is about 60 KB (gzip makes it a fraction), three an account.

## Cost

Nothing at family-and-friends scale: one Supabase project already paid for by nobody (the free plan), a few small
rows a minute per signed-in player, proofs deleted after checking, and free Action minutes.

**At 500 players** (Ric asked, 2026-12-10; free-plan limits as Claude knew them, check the dashboards):

- **The trail must be thrown away.** About 1 KB a player every two minutes is ~15 MB a day at 500 players playing an
  hour each, so it would fill the free plan's 500 MB in a month. Keep a game's trail a day or two, longer only while it
  has a claim waiting. This project is ATLAS's too: a full database is ATLAS's problem as well.
- **Proof downloads are the first ceiling.** The Action downloading ~400 KB a crown is fine for hundreds of crowns a
  month and reaches the free 5 GB a month around 400 crowns a day. Past that, Supabase Pro is about $25 a month.
- **Accounts, settings and the Action** stay free (50,000 monthly users; Actions are free on a public repo).
- **The room service is hit before any of this, and has nothing to do with accounts.** KONDRITE's Cloudflare Worker
  takes a host's heartbeat every two seconds for the whole game, and a lobby's list every three. 100 servers for an
  hour is ~180,000 calls, past the free 100,000 a day. Workers Paid (about $5 a month) covers it many times over.

## Switching it on (Ric)

1. Run `atlas/supabase/migrations/20261210120000_catacombs_accounts.sql` on ATLAS's project. From a phone: the
   **ATLAS migrations** Action (`.github/workflows/atlas-migrate.yml`), `check` first, then `apply`; from the
   computer, `supabase db push` in `atlas/`. Not the SQL editor: it leaves the migration history behind
   (`atlas/README.md`). It adds `site_pages.open`, the Catacombs row, the five tables and two functions. Then
   `20261216120000_catacombs_saves.sql` the same way, for saved games: two tables and two functions; and `20261224180000_catacombs_instant_saves.sql`.
2. Add the repository secret `CATACOMBS_SERVICE_KEY` (GitHub → Settings → Secrets → Actions): the project's
   service_role key. Never in the repo. Without it the Action says so and does nothing.

3. For the check to start at once: the Worker deployed with `worker/catacombs.mjs` in it (Actions → **Deploy Worker**),
   and its `GH_TOKEN` secret set (`worker/wrangler.jsonc` says what kind). Without them only the slow timer runs it.

Until the first two are done, the Account row still signs people in, but nothing is kept: the calls fail quietly.

## What it does not do yet

- **A late joiner can lose a crown.** Every lock has to be proven by somebody signed in who was there. Join a server
  after its host, signed out, opened the skull wall, and your crown is refused a day later. The lenient rule (trust
  the locks opened before you joined) is easy to cheat with two tabs, so this is Ric's call.
- **A guest's win is not kept.** Only somebody signed in when the server was made or joined records anything.
- **No random spot checks** between moments yet.
- **Saved games are not tested against a real database either**; `test/claims-saves.test.mjs` runs the checker against a
  stand-in. A player who leaves a carried-on game and comes back is offered their old player again (Ric, 2026-12-16).
- **Not tested against a real database**: there is no local Supabase here. `atlas/test/security.test.mjs` reads the
  migration (every table locked, every function revoked from anon), and the checker was run against a stand-in for
  the database. Run the migration on a local stack (`atlas/test/site-accounts.test.mjs`'s setup) before trusting it.
- **Only the crown is worn** (2026-12-11, below). Other prizes have nothing to wear yet.
- **The shimmer (never died) is the browser's word**, since a claim does not record deaths: it only shows on a crown
  the account really has.
- **Others take your crown on trust.** What you wear is sent with your colours (`dress`); a modified page can send a
  crown it has not got. The other players cannot ask the account service about yours (every account reads only its
  own row). Left on purpose (Ric, 2026-12-11, "Yes": leave it until somebody does it); it is only for show,
  and can never put a crown on an account. The fix, if it is ever needed: a function that answers whether a player's
  tag (`p.acct`) has a crown, asked by the other players' pages.

## Signing in (2026-12-11)

Ric: "There also should be a login button on the main screen it should match the other buttons and there needs to be a
login page", then, from the mockup (`docs/mockups/catacombs/signin-scraps.html`, change it first), "make sure they know
it makes an account for Ricmassey.com", and "Build it".

- **The title's fourth scrap**, under Settings and Controls: "Sign in", or your name in pencil once you are ("signed in ·
  your settings and prizes are kept"). It opens the account page, a third page of the lobby (`#macct`); Settings'
  Account row opens the same page (`catacombs:signin`). Back goes where you came from.
- **The page**: Sign in, Make an account (your name, email, password of eight or more), Forgot your password, and once
  signed in, Sign out. Every page names the ricmassey.com account; making one says it works across the whole site.
- **account.js does the talking** (`signIn`, `signUp`, `recover`, `newPassword`, `signOut`), over plain HTTP to the same
  Supabase auth the site's `account/` page uses, with your name as `display_name` the way that page sends it. The
  session goes in supabase-js's own key, so it is the whole site's.
- **An email's link comes back to the game**: Supabase lets a link return to any page on the site's own domain (the
  Site URL is `ricmassey.com/atlas/`). Coming back, the page keeps the session from the address, cleans the address,
  and says the account is ready, or opens "Choose a new password", or says the link ran out (`landed`). On localhost
  the link goes to the Site URL instead.
- A forgotten password says the same whether or not the email has an account. `test/signin.test.mjs` holds all of it.

## Worn (2026-12-11)

Ric: "build it", and "Yes only an account": **only an account's crown is worn.** Signed out, none, whatever the
browser kept (before accounts it was the browser's word, which anybody could edit). Signed in, the page reads the account's prizes (`loadPrizes` in `account.js`) when it opens, when you
sign in or out in another tab, and when the man who hired you keeps a crown, and wears one if the account has any:
in every game, on any device, sent with your colours so everybody sees it (`wornReward` in `page/servers.js`). The
Settings line says "the King's Crown, worn". **You choose what to wear**: the page about you has a "Cosmetic items" row
under Head (Ric, 2026-12-11: "It should say any reward not just crown"), none or any reward the account has kept (the
King's Crown and the Mechanic's Cap, `REWARDS` in `page/servers.js`), kept with your other settings on the account (`catacombs:reward`).
Rewards you have not got are faded, and the row says to sign in or to win one. Settings counts them ("1 cosmetic item"). Right after carrying one out, it is on your head on the award, but not in
the next game until the checker has kept it (a few minutes, as the game says). A crown Ric gives by hand (a row in
`catacombs_prizes` written in the SQL editor, game `given-by-ric`) is worn the same way.
- **On the terminal too** (Ric, 2026-12-11): signed in with a crown on the account, `terminal.html` hangs Ric's ornate front-view crown off the
  left arm of its wordmark's T, tilted, the arm's end inside it (click it and it falls off until the page is reloaded) (`assets/terminal/crown.js`, `docs/agents/terminal.md`). Read from the account, like the worn one.
- A proof made in a browser has not yet been replayed on the Action's Linux machine. `Dm.math` is meant to make them
  agree; the first real crown will tell.
