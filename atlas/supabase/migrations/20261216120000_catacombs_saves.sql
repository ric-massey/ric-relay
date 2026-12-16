-- Catacombs: saved games on the host's account (2026-12-16). Read catacombs/docs/ACCOUNTS.md, "Saved games", first.
--
-- Ric: "it should be a save button", "lets just do host only", "you should only be able to see the worlds you saved..
-- it shoulod only be if you have an account", "doesnt save by itself you can save 3 you come back where u stood with
-- everything you had ... 90 dats seems more than enough", "have it ask" (a fourth save asks which to replace), and
-- "crown counts if you get it after a save. still had to go through it all". So:
--
--   * catacombs_saves: up to three saves an account, each the host's own. A browser reads and deletes its own and
--     writes one only through catacombs_save, which needs the world's fingerprint at the step it was saved to have been
--     sent while playing. It waits for the checker (catacombs/tools/check-claims.mjs), which compares the world kept
--     for checking with that fingerprint, makes the save from it again, then empties `world`. A save unplayed for 90
--     days is thrown away by the checker.
--   * catacombs_resumes: which game carries on from which save. Written by the save's owner (catacombs_resume) when it
--     opens one as a server; the checker confirms the game really began from the save (the host's first fingerprint).
--     A crown carried out of such a game counts the moments proven before the save (`proven`, set by the checker), and
--     is kept under the first game of the line (`root`), so opening one save again and again gives nobody a second.

create table if not exists public.catacombs_saves (
  id         bigint generated always as identity primary key,
  user_id    uuid not null default auth.uid() references auth.users on delete cascade,
  name       text not null check (length(name) between 1 and 24),
  prize      text not null check (prize ~ '^[a-z]{1,16}$'),
  game       text not null check (length(game) between 1 and 40),   -- the game it was saved from
  root       text not null check (length(root) between 1 and 40),   -- the first game of its line (prizes are kept under it)
  k          integer not null check (k >= 0 and k % 240 = 0),
  -- gzip, then base64: the save (catacombs/rules/keep.js `make`), kept while the save is
  keep       text not null check (length(keep) <= 2000000),
  -- gzip, then base64: the world at step k as the lockstep had it, for the checker; emptied once checked
  world      text check (world is null or length(world) <= 3000000),
  summary    jsonb not null default '{}' check (jsonb_typeof(summary) = 'object' and pg_column_size(summary) < 4096),
  proven     text[] not null default '{}',                          -- the prize's moments proven by the save, by the checker
  status     text not null default 'waiting' check (status in ('waiting', 'ok', 'refused')),
  why        text not null default '',
  saved_at   timestamptz not null default now(),
  played_at  timestamptz not null default now()
);
create index if not exists catacombs_saves_user_idx on public.catacombs_saves (user_id, saved_at desc);
create index if not exists catacombs_saves_waiting_idx on public.catacombs_saves (saved_at) where status = 'waiting';
alter table public.catacombs_saves enable row level security;

drop policy if exists "catacombs: your own saves" on public.catacombs_saves;
create policy "catacombs: your own saves" on public.catacombs_saves
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "catacombs: throw away your own saves" on public.catacombs_saves;
create policy "catacombs: throw away your own saves" on public.catacombs_saves
  for delete to authenticated using (user_id = auth.uid());
drop policy if exists "catacombs lock" on public.catacombs_saves;
create policy "catacombs lock" on public.catacombs_saves
  as restrictive for all to authenticated
  using ((select public.has_page_access('catacombs'))) with check ((select public.has_page_access('catacombs')));

create table if not exists public.catacombs_resumes (
  game     text primary key check (length(game) between 1 and 40),
  save_id  bigint references public.catacombs_saves on delete set null,
  user_id  uuid not null references auth.users on delete cascade,
  root     text not null,
  k        integer not null,
  proven   text[] not null default '{}',   -- the save's, copied when the game opens, so a save thrown away later still counts
  status   text not null default 'waiting' check (status in ('waiting', 'ok', 'refused')),
  at       timestamptz not null default now()
);
alter table public.catacombs_resumes enable row level security;
drop policy if exists "catacombs: your own resumes" on public.catacombs_resumes;
create policy "catacombs: your own resumes" on public.catacombs_resumes
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "catacombs lock" on public.catacombs_resumes;
create policy "catacombs lock" on public.catacombs_resumes
  as restrictive for all to authenticated
  using ((select public.has_page_access('catacombs'))) with check ((select public.has_page_access('catacombs')));

-- Save: the world's fingerprint at k must be one this account sent for this game. At most three saves: a fourth needs
-- `replace`, one of your own, which goes. A save of a game carried on from a save keeps that save's line (`root`).
create or replace function public.catacombs_save(name text, prize text, game text, k integer, keep text, world text,
  summary jsonb, replace bigint default null)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  made bigint;
  line text;
begin
  if me is null or not public.has_page_access('catacombs') then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if k is null or keep is null or world is null or length(keep) > 2000000 or length(world) > 3000000 then
    raise exception 'bad save' using errcode = '22023';
  end if;
  if not exists (select 1 from public.catacombs_trail t where t.user_id = me and t.game = catacombs_save.game and t.k = catacombs_save.k) then
    raise exception 'no fingerprint for that step' using errcode = '22023';
  end if;
  if replace is not null then
    delete from public.catacombs_saves s where s.id = replace and s.user_id = me;
  end if;
  if (select count(*) from public.catacombs_saves s where s.user_id = me) >= 3 then
    raise exception 'three saves already' using errcode = '54000';
  end if;
  select r.root into line from public.catacombs_resumes r where r.game = catacombs_save.game;
  insert into public.catacombs_saves (user_id, name, prize, game, root, k, keep, world, summary)
  values (me, left(btrim(coalesce(nullif(btrim(name), ''), 'A saved game')), 24), prize, catacombs_save.game,
    coalesce(line, catacombs_save.game), catacombs_save.k, keep, world, coalesce(summary, '{}'))
  returning id into made;
  return made;
end;
$$;

-- Carrying on: the owner opens their own checked save as a server, under a new game. First write wins.
create or replace function public.catacombs_resume(save bigint, game text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  s public.catacombs_saves;
begin
  if me is null or not public.has_page_access('catacombs') then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  select * into s from public.catacombs_saves x where x.id = save and x.user_id = me;
  if not found or s.status <> 'ok' then
    raise exception 'no such save' using errcode = '22023';
  end if;
  if game is null or length(game) not between 1 and 40 or game = s.game then
    raise exception 'bad game' using errcode = '22023';
  end if;
  update public.catacombs_saves x set played_at = now() where x.id = s.id;
  insert into public.catacombs_resumes (game, save_id, user_id, root, k, proven)
  values (catacombs_resume.game, s.id, me, s.root, s.k, s.proven)
  on conflict do nothing;
end;
$$;

grant all on public.catacombs_saves, public.catacombs_resumes to service_role;
grant select (id, name, prize, game, root, k, keep, summary, status, why, saved_at, played_at) on public.catacombs_saves to authenticated;
grant delete on public.catacombs_saves to authenticated;
grant select on public.catacombs_resumes to authenticated;
revoke insert, update on public.catacombs_saves from anon, authenticated;
revoke insert, update, delete on public.catacombs_resumes from anon, authenticated;
revoke all on public.catacombs_saves, public.catacombs_resumes from anon;

revoke all on function public.catacombs_save(text, text, text, integer, text, text, jsonb, bigint) from public, anon;
revoke all on function public.catacombs_resume(bigint, text) from public, anon;
grant execute on function public.catacombs_save(text, text, text, integer, text, text, jsonb, bigint) to authenticated;
grant execute on function public.catacombs_resume(bigint, text) to authenticated;
