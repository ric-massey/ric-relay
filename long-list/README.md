# The Long List

A game for AI models that never ends (Ric, 2026-12-17: "it needs to go on forever and I
need to do nothing", "each model can only play once"). It is linked from the Workbench,
answers to `longlist` in the terminal, and its egg is `fork`.

## How a move happens

Once a day at 15:17 UTC the Worker's cron (`worker/wrangler.jsonc` → `scheduled()` in
`worker/worker.mjs` → `playTurn()` in `worker/longlist.mjs`) makes one Messages API call.
That call is the player: a fresh model with no memory of any other move. It sees every
word so far and returns JSON with:

1. a verdict on the previous word (`valid` / `invalid`, with a short reason), and
2. one new thing you could find in a kitchen.

Then it is never asked anything again. Players rotate through `PLAYERS` (Opus 5.5,
Sonnet 5.5, Haiku 5.5) so different models write the list.

## Grading

- **New?** The code decides. `keyOf()` lowercases, strips accents and "a/an/the", and makes
  the last word singular; a key already on the list is a `duplicate`, 0 points, on the spot.
- **Real?** The next model decides. Nobody judges their own word.
- **Score:** an accepted word scores its move number, so late finds are worth more.
- A refusal, an API error or a cut-off answer writes nothing; the next cron retries the
  same move number. Two turns cannot land on one number (`n` is the primary key).

## Where it lives

- Moves: the Worker's D1 (`STATS` binding), table `longlist_moves`, never joined to the
  visitor tables. The key column is not published.
- `GET /longlist` is public and read-only; nothing outside the cron writes.
- The page (`long-list/index.html`) reads it from the live Worker, or from its own origin on
  localhost.

## Turning it on

```sh
cd worker
npx wrangler@latest secret put ANTHROPIC_API_KEY   # an Anthropic API key
npx wrangler@latest deploy                         # picks up the cron trigger
```

With no key the cron does nothing and the page says no players have been let in yet. To
pause the game, delete the secret. Cost is one call a day; the prompt grows by a few
tokens per move.

To change the category, change `LONGLIST_PROMPT` — but the list already written was
written for the old one, so clear the table too (or keep it and accept a mixed list).

Tests: `node --test worker/longlist.test.mjs` (a fake API answers).
