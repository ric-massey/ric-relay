# page/: the page's own script and styles

Until 2026-12-12 all of this was inside `index.html`: 900 lines of styles and a 1,450-line script in one closure. Ric
asked for the game to be cleaned up and made "easier to work on and read", so it was cut along the sections the script
already had. Nothing about the game changed: the same code, in the same order.

`index.html` keeps the markup and loads these after the rules, the drawing and the sounds, in this order:

| File | What it holds |
|---|---|
| `page.css` | every style the page has: the title, menu, Settings and Controls, the lobby's scraps, the pack and papers, the touch buttons. Its `url(...)`s start `../` because they are read from here |
| `loading.js` | the loading page, and why it didn't load (Ric, 2026-12-22). Not one of the ten: it runs first, before `page.css`, gives the scope no names, and its styles are inline in `index.html` so it can be seen at once. `data-scripts` on its tag is how many scripts the game needs after it (`test/loading.test.mjs`) |
| `basics.js` | `$` (an element by id), `?debug`'s errors on the screen, `?director`'s record, `?net` and `?fps`, the stamina bar over your head, the title's line when the browser is in the way (`bwarn`) |
| `controls.js` | the bindings (`ctl`, kept as `catacombs:controls`), key and button names, the Controls pages, whether this is a touch screen, where the touch buttons sit |
| `world.js` | Settings (`set`, kept as `catacombs:settings`), the world and **`act`**, which every action goes through; the crown's screens, old paper, the pack's taps, the words for first places and empty searches, moving between screens (`go`) |
| `servers.js` | playing together: the connection (`net`, declared in `world.js`, made here), a host leaving (`handover`), what you wear and your name (`dress`, `you`, `REWARDS`, `wornReward`), the lobby on scraps, saving a game (`saveGame`, `askLeave`, your saves, `carryOn`, `whoWere`) |
| `signin.js` | the site account on the game's own page (`ACCT`); `account.js` does the work |
| `play.js` | what play needs from the page: the death words (`KILLED`), the light, Use, the map key, La Voisin's bottles, the cast on the screen, the operator's phones, sound (`Sounds`), voices, throwing and chalk, moving the touch buttons |
| `controller.js` | a controller: read once a frame (`readPad`), its guide, and the cursor and focus it moves through menus and the pack |
| `input.js` | the keyboard, mouse and thumbs: Esc and B going back (`back`), keys, the pointer, the walking stick, the title's light |
| `loop.js` | the world's steps (`advance`) and each frame (`frame`), the going-in page while the light or sounds are on their way (`goingIn`): the rules' events turned into words, sounds and screens, the award, drawing, the E prompts; the `?test=` links; `self.CATACOMBS` for the tests and the console |
| `tutorial.js` | the lesson behind the title's Tutorial button (`docs/TUTORIAL.md`): its house and cellar, its steps and words, the end of it. Gives the scope no names, and does nothing until it is pressed |

## How they fit together

- **They share one scope.** Each is a plain script, not a module, so a name made at the top of one (`world`, `act`,
  `say`, `go`) is seen by all of them, as it was inside the one closure, and the page still opens from a folder. The
  cost is that two files must never make the same top-level name: the browser refuses the second file outright.
- **Order matters only at load.** A function is free to call one from a later file once the page is running (from a
  click, a key or a frame), but code that runs as a file loads can use only what earlier files made. Keep new
  set-up code in or after the file whose names it uses.
- **The cave is not drawn until its shader is built** (`view.ready()` in `loop.js`, 2026-12-20): the compile runs off the
  page's thread, so the page never freezes on the graphics driver; the loading page asks until it is done. A page that calls `view.draw` without asking waits at
  that first draw, as every page did before.
- **No WebGL stops the page in `world.js`**, as the old closure's `return` did: it throws, and every file after it
  starts with `if (!view) throw …`; the loading page then says WebGL is off and how to turn it on. A new file after `world.js` needs that line too.
- **The tests read these files** through `test/page-source.mjs`: `pageScript()` joins them in `index.html`'s order and
  runs them as one script on stand-in elements (`test/page.test.mjs`); `pageText()` is for a test that looks for
  something as text. A new file is picked up from `index.html`'s `<script src="page/…">` tags on its own.
- **Laid out by Prettier** like the rest of the game's code; the command is in the README, "Working on the code".
