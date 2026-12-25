-- Piano Tiles' settings on the site account (Ric, 2026-12-25: "if you have an account the settings should be saved to
-- the account"). Made the way catacombs_players is: an open page, so any confirmed account may use it without asking,
-- and one row per account that only its owner can read or write. Colours and sound, nothing else; read
-- piano-tiles/README.md.

insert into public.site_pages (key, label, blurb, path, sort, open) values
  ('piano-tiles', 'Piano Tiles', 'your colors and sound', 'piano-tiles/', 50, true)
on conflict (key) do update set open = true;

create table if not exists public.piano_tiles_settings (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  settings   jsonb not null default '{}' check (jsonb_typeof(settings) = 'object' and pg_column_size(settings) < 2048),
  updated_at timestamptz not null default now()
);
alter table public.piano_tiles_settings enable row level security;

drop policy if exists "piano tiles: your own settings" on public.piano_tiles_settings;
create policy "piano tiles: your own settings" on public.piano_tiles_settings
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "piano tiles lock" on public.piano_tiles_settings;
create policy "piano tiles lock" on public.piano_tiles_settings
  as restrictive for all to authenticated
  using ((select public.has_page_access('piano-tiles'))) with check ((select public.has_page_access('piano-tiles')));

revoke all on public.piano_tiles_settings from public, anon, authenticated;
grant select, insert, update on public.piano_tiles_settings to authenticated;
grant all on public.piano_tiles_settings to service_role;
