-- Catacombs on the site account (2026-12-10). Read catacombs/docs/ACCOUNTS.md first.
--
-- Ric: "people can make accounts if they want. which will save their settings and prizes. but you shouldnt need to
-- sign in", "this should be the same account to my website", and of the prizes: "is there a way to make it so they
-- cant write the crowns into it?". So:
--
--   * site_pages gets `open`: a page any confirmed, unbanned account may use without Ric approving it ("we can open it
--     it just makes it so we need to lock atlas"). ATLAS, HERMISCUS and Studies stay closed; has_page_access still asks
--     site_access for them, and still refuses a banned account for every page.
--   * catacombs_players: one row of settings per account, written by its owner.
--   * catacombs_prizes: what an account has won. NO browser writes it, its owner's included: only the checker
--     (.github/workflows/catacombs-claims.yml, with the service role) adds a row, after replaying the proof.
--   * catacombs_trail: the world's fingerprints, sent while the game is played, and refused when they arrive faster
--     than the game could have played them or when they would rewrite one already sent.
--   * catacombs_claims: a prize moment's proof (the world a minute before, and the steps after), waiting for the checker.

-- ---------------------------------------------------------------------------
-- An open page
-- ---------------------------------------------------------------------------
alter table public.site_pages add column if not exists open boolean not null default false;

insert into public.site_pages (key, label, blurb, path, sort, open) values
  ('catacombs', 'Catacombs', 'your settings and the prizes you bring up', 'catacombs/', 40, true)
on conflict (key) do update set open = true;

create or replace function public.has_page_access(page text)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select auth.uid() is not null
    and not exists (
      select 1 from auth.users u
       where u.id = auth.uid() and u.banned_until is not null and u.banned_until > now()
    )
    and (
      exists (select 1 from public.site_admins a where a.user_id = auth.uid())
      or exists (
        select 1 from public.site_access s
         where s.user_id = auth.uid() and s.page_key = page
      )
      -- an open page needs no approval, only an account (2026-12-10)
      or exists (select 1 from public.site_pages p where p.key = page and p.open)
    );
$$;

-- Asking for an open page is not a request: signing up from Catacombs (account/?for=catacombs) must not put anybody
-- in Ric's queue or send him an email. Asking with nothing at all is still a request, as before (a new account from
-- the terminal's `login` tells Ric it exists).
create or replace function public.request_access(who text, why text, wanted text[])
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  clean_pages text[];
begin
  if auth.uid() is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  select coalesce(array_agg(p.key order by p.sort), '{}') into clean_pages
    from public.site_pages p where p.key = any(coalesce(wanted, '{}')) and not p.open;
  if cardinality(coalesce(wanted, '{}')) > 0 and cardinality(clean_pages) = 0 then
    return;
  end if;

  insert into public.access_requests (user_id, email, name, note, pages)
  values (
    auth.uid(),
    coalesce((select u.email from auth.users u where u.id = auth.uid()), ''),
    left(btrim(coalesce(who, '')), 60),
    left(btrim(coalesce(why, '')), 500),
    clean_pages
  )
  on conflict (user_id) do update
    set name   = coalesce(nullif(excluded.name, ''), public.access_requests.name),
        note   = excluded.note,
        pages  = excluded.pages,
        status = 'pending'
    where public.access_requests.status in ('pending', 'approved');
end;
$$;

-- ---------------------------------------------------------------------------
-- Settings
-- ---------------------------------------------------------------------------
create table if not exists public.catacombs_players (
  user_id    uuid primary key default auth.uid() references auth.users on delete cascade,
  -- the page's own local storage keys (catacombs:settings, :controls, :dress, :name), as text, as the page keeps them
  settings   jsonb not null default '{}' check (jsonb_typeof(settings) = 'object' and pg_column_size(settings) < 32768),
  updated_at timestamptz not null default now()
);
alter table public.catacombs_players enable row level security;

drop policy if exists "catacombs: your own settings" on public.catacombs_players;
create policy "catacombs: your own settings" on public.catacombs_players
  for all to authenticated
  using (user_id = auth.uid()) with check (user_id = auth.uid());

drop policy if exists "catacombs lock" on public.catacombs_players;
create policy "catacombs lock" on public.catacombs_players
  as restrictive for all to authenticated
  using ((select public.has_page_access('catacombs'))) with check ((select public.has_page_access('catacombs')));

-- ---------------------------------------------------------------------------
-- Prizes: read your own, never write one
-- ---------------------------------------------------------------------------
create table if not exists public.catacombs_prizes (
  user_id  uuid not null references auth.users on delete cascade,
  prize    text not null check (prize ~ '^[a-z]{1,16}$'),
  game     text not null check (length(game) between 1 and 40),
  won_at   timestamptz not null default now(),
  primary key (user_id, prize, game)
);
alter table public.catacombs_prizes enable row level security;

drop policy if exists "catacombs: your own prizes" on public.catacombs_prizes;
create policy "catacombs: your own prizes" on public.catacombs_prizes
  for select to authenticated using (user_id = auth.uid());

drop policy if exists "catacombs lock" on public.catacombs_prizes;
create policy "catacombs lock" on public.catacombs_prizes
  as restrictive for all to authenticated
  using ((select public.has_page_access('catacombs'))) with check ((select public.has_page_access('catacombs')));

-- ---------------------------------------------------------------------------
-- The trail, and the pace it must keep
-- ---------------------------------------------------------------------------
-- One row per account and game: where its trail began, by the server's clock, so a fingerprint for a step the game
-- cannot have reached yet is refused.
create table if not exists public.catacombs_games (
  user_id  uuid not null references auth.users on delete cascade,
  game     text not null check (length(game) between 1 and 40),
  first_k  integer not null,
  first_at timestamptz not null default now(),
  last_at  timestamptz not null default now(),
  primary key (user_id, game)
);
create table if not exists public.catacombs_trail (
  user_id uuid not null references auth.users on delete cascade,
  game    text not null,
  k       integer not null check (k >= 0),
  h       bigint not null check (h >= 0 and h < 4294967296),
  at      timestamptz not null default now(),
  primary key (user_id, game, k)
);
create index if not exists catacombs_trail_game_idx on public.catacombs_trail (game, k);

alter table public.catacombs_games enable row level security;
alter table public.catacombs_trail enable row level security;

drop policy if exists "catacombs: your own games" on public.catacombs_games;
create policy "catacombs: your own games" on public.catacombs_games
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "catacombs lock" on public.catacombs_games;
create policy "catacombs lock" on public.catacombs_games
  as restrictive for all to authenticated
  using ((select public.has_page_access('catacombs'))) with check ((select public.has_page_access('catacombs')));

drop policy if exists "catacombs: your own trail" on public.catacombs_trail;
create policy "catacombs: your own trail" on public.catacombs_trail
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "catacombs lock" on public.catacombs_trail;
create policy "catacombs lock" on public.catacombs_trail
  as restrictive for all to authenticated
  using ((select public.has_page_access('catacombs'))) with check ((select public.has_page_access('catacombs')));

-- marks: [[k, h], ...], k a multiple of 240 (CHECK in catacombs/rules/multi.js: 2 s at 120 steps a second).
-- First write wins (a fingerprint can never be rewritten), and no step may be further on than the game could have
-- played since this account's trail for it began: 120 steps a second, with a quarter more and a minute's start for
-- a slow first send.
create or replace function public.catacombs_mark(game text, marks jsonb)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  g public.catacombs_games;
  m jsonb;
  kk integer;
  hh bigint;
  n integer := 0;
begin
  if me is null or not public.has_page_access('catacombs') then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if game is null or length(game) not between 1 and 40 or jsonb_typeof(marks) <> 'array' or jsonb_array_length(marks) > 300 then
    raise exception 'bad marks' using errcode = '22023';
  end if;
  select * into g from public.catacombs_games c where c.user_id = me and c.game = catacombs_mark.game;
  if not found then
    select min((x->>0)::integer) into kk from jsonb_array_elements(marks) x;
    if kk is null then return 0; end if;
    -- no more than 200 games' trails a day an account
    if (select count(*) from public.catacombs_games c where c.user_id = me and c.first_at > now() - interval '1 day') >= 200 then
      raise exception 'too many games today' using errcode = '54000';
    end if;
    insert into public.catacombs_games (user_id, game, first_k) values (me, catacombs_mark.game, kk) returning * into g;
  end if;
  for m in select * from jsonb_array_elements(marks) loop
    kk := (m->>0)::integer; hh := (m->>1)::bigint;
    if kk is null or hh is null or kk < g.first_k or kk % 240 <> 0 or hh < 0 or hh >= 4294967296 then continue; end if;
    if kk - g.first_k > extract(epoch from (now() - g.first_at)) * 150 + 7200 then continue; end if;
    insert into public.catacombs_trail (user_id, game, k, h) values (me, catacombs_mark.game, kk, hh) on conflict do nothing;
    if found then n := n + 1; end if;
  end loop;
  update public.catacombs_games c set last_at = now() where c.user_id = me and c.game = catacombs_mark.game;
  return n;
end;
$$;

-- ---------------------------------------------------------------------------
-- Claims: a proof waiting for the checker
-- ---------------------------------------------------------------------------
create table if not exists public.catacombs_claims (
  id         bigint generated always as identity primary key,
  user_id    uuid not null references auth.users on delete cascade,
  game       text not null,
  prize      text not null check (prize ~ '^[a-z]{1,16}$'),
  moment     text not null check (moment ~ '^[a-z0-9]{1,16}$'),
  k0         integer not null,
  k1         integer not null,
  -- gzip, then base64: {v, save, recs} (catacombs/rules/proof.js). Emptied once checked.
  proof      text,
  status     text not null default 'waiting' check (status in ('waiting', 'ok', 'refused')),
  why        text not null default '',
  made_at    timestamptz not null default now(),
  checked_at timestamptz,
  unique (user_id, game, prize, moment)
);
create index if not exists catacombs_claims_waiting_idx on public.catacombs_claims (made_at) where status = 'waiting';
alter table public.catacombs_claims enable row level security;

drop policy if exists "catacombs: your own claims" on public.catacombs_claims;
create policy "catacombs: your own claims" on public.catacombs_claims
  for select to authenticated using (user_id = auth.uid());
drop policy if exists "catacombs lock" on public.catacombs_claims;
create policy "catacombs lock" on public.catacombs_claims
  as restrictive for all to authenticated
  using ((select public.has_page_access('catacombs'))) with check ((select public.has_page_access('catacombs')));

-- The claim's starting step must be a fingerprint this account already sent for this game; the stretch is at most
-- five minutes; a proof is at most 3 MB of base64; nobody has more than 40 waiting.
create or replace function public.catacombs_claim(game text, prize text, moment text, k0 integer, k1 integer, proof text)
returns bigint
language plpgsql
security definer
set search_path = public
as $$
declare
  me uuid := auth.uid();
  made bigint;
begin
  if me is null or not public.has_page_access('catacombs') then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if k0 is null or k1 is null or k1 <= k0 or k1 - k0 > 36000 or proof is null or length(proof) > 3000000 then
    raise exception 'bad claim' using errcode = '22023';
  end if;
  if not exists (select 1 from public.catacombs_trail t where t.user_id = me and t.game = catacombs_claim.game and t.k = k0) then
    raise exception 'no fingerprint for that step' using errcode = '22023';
  end if;
  if (select count(*) from public.catacombs_claims c where c.user_id = me and c.status = 'waiting') >= 40 then
    raise exception 'too many waiting' using errcode = '54000';
  end if;
  insert into public.catacombs_claims (user_id, game, prize, moment, k0, k1, proof)
  values (me, catacombs_claim.game, catacombs_claim.prize, catacombs_claim.moment, k0, k1, proof)
  on conflict (user_id, game, prize, moment) do nothing
  returning id into made;
  return made;
end;
$$;

-- ---------------------------------------------------------------------------
-- Grants. Nothing is written directly but your own settings.
-- ---------------------------------------------------------------------------
grant all on public.catacombs_players, public.catacombs_prizes, public.catacombs_games,
  public.catacombs_trail, public.catacombs_claims to service_role;
grant select, insert, update on public.catacombs_players to authenticated;
grant select on public.catacombs_prizes, public.catacombs_games, public.catacombs_trail to authenticated;
grant select (id, game, prize, moment, k0, k1, status, why, made_at, checked_at) on public.catacombs_claims to authenticated;
revoke insert, update, delete on public.catacombs_prizes, public.catacombs_games,
  public.catacombs_trail, public.catacombs_claims from anon, authenticated;
revoke all on public.catacombs_players, public.catacombs_prizes, public.catacombs_games,
  public.catacombs_trail, public.catacombs_claims from anon;

revoke all on function public.catacombs_mark(text, jsonb) from public, anon;
revoke all on function public.catacombs_claim(text, text, text, integer, integer, text) from public, anon;
grant execute on function public.catacombs_mark(text, jsonb) to authenticated;
grant execute on function public.catacombs_claim(text, text, text, integer, integer, text) to authenticated;
