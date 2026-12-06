# Rules for AI assistants: ATLAS (atlas/)

Moved here from the site's root `AGENTS.md` on 2026-12-06 (Ric: "we need to make claude run more efficient"), so these rules load only when work is here instead of in every session. The root `AGENTS.md` still applies in full. Keep this project's rules in this file, not in the root.

**ATLAS (`atlas/`) plays by its own rules and has its own README.** It is the one part
of this repo that is an application rather than a page: Supabase, a real login,
row-level security, migrations in `atlas/supabase/migrations/`, and a test suite in
`atlas/test/`. Read [`atlas/README.md`](atlas/README.md) before touching it, and
remember hard rule 1: code here, places there. `map.html` is only the door. Two things
about its tests: `site-accounts.test.mjs` is the only suite that runs the policies
against a real Postgres and it skips without a local Supabase, which is every CI run —
`checks.mjs` prints it as `skip`, not `ok`, so nobody reads that line as proof. The
static `security.test.mjs` therefore also reads the migrations as Postgres would apply
them and fails if any table that holds places loses its restrictive
`has_page_access('atlas')` policy — deleting the one on `pins` used to leave every
suite green. And there is no `atlas/schema.sql` any more: it was a copy of the first
migration marked "safe to re-run", and re-running it would have put the original
`crew reads pins … using (true)` policy back over the private-pin one.
