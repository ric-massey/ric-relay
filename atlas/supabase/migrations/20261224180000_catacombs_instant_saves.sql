-- Catacombs: a save can be played the moment it is made (2026-12-24). Read catacombs/docs/ACCOUNTS.md, "Saved games".
--
-- Ric: "saving is taking more then 15 minutes to play again", then "Make saves instant". A save waited for the checker
-- before it could be opened, and GitHub's timer runs it every three to eight hours. Nothing about opening one needs the
-- check: it only guards the crown, and the checker still confirms the save, then the game carried on from it, before any
-- crown out of that game is kept.
--
--   * catacombs_resume opens a save still waiting. `proven` is copied from the save by the checker once it has looked.
--   * A save thrown away or replaced while a game carried on from it is unconfirmed is only hidden (`binned`): the
--     checker needs it, and without it the crown out of that game was refused. The checker deletes it afterwards.

alter table public.catacombs_saves add column if not exists binned boolean not null default false;
grant select (binned) on public.catacombs_saves to authenticated;

drop policy if exists "catacombs: your own saves" on public.catacombs_saves;
create policy "catacombs: your own saves" on public.catacombs_saves
  for select to authenticated using (user_id = auth.uid() and not binned);

create or replace function public.catacombs_bin_save()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- depth 1 is somebody deleting the save; deeper is the account itself going, which takes everything with it
  if pg_trigger_depth() = 1
    and exists (select 1 from public.catacombs_resumes r where r.save_id = old.id and r.status = 'waiting') then
    update public.catacombs_saves s set binned = true where s.id = old.id;
    return null;
  end if;
  return old;
end;
$$;
revoke all on function public.catacombs_bin_save() from public, anon, authenticated;
drop trigger if exists catacombs_bin_save on public.catacombs_saves;
create trigger catacombs_bin_save before delete on public.catacombs_saves
  for each row execute function public.catacombs_bin_save();

-- As before, but a hidden save is not one of the three.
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
  if (select count(*) from public.catacombs_saves s where s.user_id = me and not s.binned) >= 3 then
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

-- As before, but a save still waiting for the checker opens too; only a refused one does not.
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
  if not found or s.binned or s.status = 'refused' then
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

revoke all on function public.catacombs_save(text, text, text, integer, text, text, jsonb, bigint) from public, anon;
revoke all on function public.catacombs_resume(bigint, text) from public, anon;
grant execute on function public.catacombs_save(text, text, text, integer, text, text, jsonb, bigint) to authenticated;
grant execute on function public.catacombs_resume(bigint, text) to authenticated;
