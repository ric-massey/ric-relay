# Black Tiles

Ric, 2026-12-25: "new game for mobile on my website … piano tiles". Four columns, one black
tile in each row. Tap the black ones from the bottom up; touch a white one and you're out.

**It was called Piano Tiles until 2026-12-26.** That name is a live US registered trademark for game software
(no. 4750812, Kooapps), and so is "Don't Tap The White Tile", so neither goes back on the site. `piano-tiles/index.html`
forwards the old address, hash and all. Kept as they were, because saved scores and settings hang on them: the
`tiles-*` boards, the `classics:tiles:*` keys, and the account's `piano-tiles` page key and `piano_tiles_settings` table
(`20261226140000_black_tiles_name.sql` changes only the name and link the account page shows).

| Mode | How it moves | Score |
|---|---|---|
| 20, 50, 100, 200 | One row for each right tap, never by itself | Time from the first tile to the last |
| Speed | By itself, faster the longer you last, with no top speed; tiles a second shown at the top | Tiles |
| Endless | By itself, a steady 3 tiles a second, no speed shown: "its suppose to be relaxing" | Tiles |

Speed was called Endless for its first few hours, and people had scores on it. So **Speed's scores are kept under
`endless` and Endless's under `calm`**, on the boards (`tiles-endless`, `tiles-calm`) and on the device (`id()` in `index.html`).

Ric's rules, in his words: "1-4 only moves when you click the right one", "endless moves faster
throughout time", "any of them a mistake is wrong", "there are only 4 tiles".

- `rules.js` is the whole game with no page in it; `test/rules.test.cjs` plays it. `index.html` draws it.
- **What isn't a mistake:** a touch before Start, a black tile tapped out of turn (it does nothing), and
  a touch up to 0.3 of a row above or below the next tile in the right column (`SLOP`).
- **The tiles are long** (Ric, 2026-12-25: "the tiles should be longer. look at white tiles 4",
  then of three rows, "those are a little long"): three and a half rows show, each tile about twice as tall as wide.
- **A race glides** (Ric, 2026-12-25: "make it move smoother"): `glide` is a spring that keeps its speed between
  taps, and `shove` starts it moving in the frame after a tap. A touch counts by where the rows are going or where they look to be, so two fast thumbs aren't marked wrong.
- Each tile plays the next note of a tune: Twinkle Twinkle, Ode to Joy, Für Elise, Canon in D, and all of
  them in Speed and Endless. The piano is made with Web Audio; nothing is downloaded. Sound is off unless it
  is turned on in Settings, which is its only switch (Ric, 2026-12-25: "have it in settings with it normally off").
- **Keep it cheap** (Ric, 2026-12-25: "it needs to be uber efficient"): nothing is redrawn while a race is still,
  the clock is rewritten twenty times a second, and each note is worked out once so a tap adds one audio node.
- Leaving the page pauses Endless until you tap the next tile. **It ends a Speed run**, and what you had counts: a pause there
  was a rest and a look at the next tiles, as often as you liked (2026-12-26). A race's clock keeps running.
- **Speed and Endless run on real time** however slowly the device draws (2026-12-26). They used to count at most a twentieth
  of a second a frame, so a browser slowed to 5 frames a second played Speed at a quarter of its pace.
- **Runs are checked** (Ric, 2026-12-26: "Fix all 4"). The scoreboard gives a device a ticket (`tiles:ticket`); a run's id is
  the ticket and a number, and `seeded(id)` lays out its tiles. Every tap goes up with the score, and `worker/tiles.mjs` plays
  them again through `rules.js`. So `seeded`, `column`, `far` and `mark` can't change without old runs waiting on phones
  failing the check. A run with no ticket, or that fails, is **held for Ric** in `/admin`'s Scores tab, never thrown away; the player is told it's under review and given Ric's email (Ric, 2026-12-26). The page takes only
  real taps and keys (`isTrusted`), so a test in the page's own script has to use a browser driver. A careful bot still gets through.
  Anyone may use any initials: "that's how old arcade games did it" (Ric).
- Keys on a computer: D F J K or 1 2 3 4; Escape goes back to the modes.
- Everything fits one screen. "← Arcade" (Ric, 2026-12-25: the menu's back button "should go back to the arcade") sits in the menu's foot and is hidden during play, as is
  Mochi, because the corner it usually has is a column of the board.
- **Addresses** (Ric, 2026-12-25): `#20`, `#50`, `#100`, `#200`, `#speed`, `#endless` and `#settings` each open their own
  screen, and Back goes to the modes. A shared link shows `assets/og/black-tiles.jpg`.
- **Font** (Ric: "pick a different font. one that i maybe already have"): Futura, which every Mac and iPhone has;
  Poppins, already on the site, for everything else.
- **Settings**: eight color sets or your own three colors, and sound. Colors too close to tell apart are refused.
  They are kept on the device and, signed in to the site account, in `piano_tiles_settings` (`account.js`, loaded only
  when signed in). Migration `20261225190000_piano_tiles_settings.sql`; without it they stay on the device.
- **The two white tiles open lists** (Ric, 2026-12-26: "if you click the tile records it should show the records and if you
  click the tile your best it should show all your runs"): `#records-<mode>` is the shared top ten, `#runs-<mode>` every run on
  this device, newest first, lost ones too ("Out at 12"). A list turns pages; it never scrolls. Runs are kept from 2026-12-26 on,
  the last 2,000 a mode, under `tiles:runs:<id>`. The rest of a row still plays it.
- Bests, initials and the sound setting are kept under the classics' `classics:` keys, so initials carry over.
- The menu is a board: the modes are black tiles stepping diagonally all the way down, and **your best** and the
  **record** have a white tile each beside them (Ric, 2026-12-25: "i want them to have their own tiles", then "remove the grey"; scores written
  on the mode's own tile was tried and wasn't it). The strip under Start and the results show both too. The record is the best score anyone has saved,
  with their initials. A better time that was never saved is still only your best.
- **Beating the record says NEW RECORD! and sets off fireworks** (Ric, 2026-12-26: "Not new best"). Your own best is only a line of
  text. It waits for the scoreboard's answer, so there are none offline. With reduced motion it's the words alone.
- Scores go to `tiles-<id>` in `worker/arcade.mjs`. If it can't be reached, a saved score waits on the
  device (`unsent.js`, tested), counts in the records there marked "Not sent yet", and is sent when the page next opens, comes back
  to the front or reaches the board. It used to stay on the device for good, which is how records were lost when the shared
  database refused everything on 2026-12-26; scores stranded that way before are sent too.
- The cover, `assets/games/black-tiles.jpg`, is real play on a computer.
