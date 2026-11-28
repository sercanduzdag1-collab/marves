-- KEHANET, part 3: daily challenge with streaks; panel image uploads, trivia management, statistics,
-- a nickname filter and two-step sign-in for admins. Safe to run once on a database set up with 0001 and 0002.

-- ── Shared helpers ──────────────────────────────────────────────────────────────────────────────────────────────
create or replace function private.today()
returns date language sql stable set search_path = ''
as $$ select (now() at time zone 'Europe/Istanbul')::date $$;

-- Counters per day for the statistics screen. Only totals; nothing about who.
create table if not exists private.stats_daily (
  day date primary key,
  trivia_games int not null default 0,
  daily_games int not null default 0,
  picks int not null default 0
);
create or replace function private.bump(col text)
returns void language plpgsql volatile security definer set search_path = ''
as $$
begin
  if col not in ('trivia_games', 'daily_games', 'picks') then return; end if;
  insert into private.stats_daily (day) values (private.today()) on conflict do nothing;
  execute format('update private.stats_daily set %I = %I + 1 where day = $1', col, col) using private.today();
end $$;

-- How often each trivia question is asked and answered right (totals only).
alter table private.trivia add column if not exists asked_n int not null default 0;
alter table private.trivia add column if not exists right_n int not null default 0;

-- ── Admins: signed in, listed, and verified with a second step (an authenticator app code) ──────────────────────
create or replace function private.admin_state()
returns text language sql stable security definer set search_path = ''
as $$
  select case
    when not exists (select 1 from private.admins where user_id = auth.uid()) then 'none'
    when coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2' then 'mfa'
    else 'ok' end
$$;

create or replace function private.must_admin()
returns void language plpgsql stable security definer set search_path = ''
as $$
declare s text := private.admin_state();
begin
  if s = 'none' then raise exception 'forbidden' using errcode = '42501'; end if;
  if s = 'mfa' then raise exception 'mfa' using errcode = '42501'; end if;
end $$;

-- For the panel to know what to ask for, and for storage policies.
create or replace function public.admin_whoami()
returns text language sql stable security definer set search_path = ''
as $$ select private.admin_state() $$;
create or replace function public.am_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select private.admin_state() = 'ok' $$;

-- ── Nickname filter ─────────────────────────────────────────────────────────────────────────────────────────────
create table if not exists private.banned_words (
  word text primary key check (word ~ '^[[:alnum:]]{2,30}$' and word = lower(word))
);
insert into private.banned_words (word) values
  ('amk'), ('aq'), ('orospu'), ('siktir'), ('sikerim'), ('yarrak'), ('yarak'), ('pezevenk'), ('kahpe'), ('ibne'),
  ('gavat'), ('fuck'), ('shit'), ('bitch'), ('nigger'), ('nazi'), ('hitler'), ('admin'), ('moderator'), ('kehanet')
on conflict do nothing;

-- Short words must stand alone ("aq" is not found inside "aqua"); longer ones are found anywhere.
create or replace function private.nick_banned(n text)
returns boolean language sql stable security definer set search_path = ''
as $$
  select exists (
    select 1 from private.banned_words w
     where (length(w.word) >= 5 and position(w.word in lower(n)) > 0)
        or (lower(n) ~ ('(^|[^[:alnum:]])' || w.word || '($|[^[:alnum:]])')))
$$;

create or replace function private.player(nick text, secret text, make boolean default false)
returns uuid language plpgsql volatile security definer set search_path = ''
as $$
declare
  n text := private.clean_nick(nick);
  h text;
  pid uuid;
  stored text;
begin
  if n !~ '^[[:alnum:] ._-]{2,16}$' then raise exception 'nickname' using errcode = 'P0001'; end if;
  if secret is null or secret !~ '^[A-Za-z0-9_-]{32,64}$' then raise exception 'key' using errcode = 'P0001'; end if;
  h := encode(extensions.digest(secret, 'sha256'), 'hex');
  select id, key_hash into pid, stored from private.players where nick_key = lower(n);
  if found then
    if stored <> h then raise exception 'taken' using errcode = 'P0001'; end if;
    return pid;
  end if;
  if not make then return null; end if;
  if private.nick_banned(n) then raise exception 'banned' using errcode = 'P0001'; end if;
  if (select count(*) from private.players where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'busy' using errcode = 'P0001';
  end if;
  insert into private.players (nickname, nick_key, key_hash) values (n, lower(n), h)
    on conflict (nick_key) do nothing returning id into pid;
  if pid is null then raise exception 'taken' using errcode = 'P0001'; end if;
  return pid;
end $$;

-- ── Existing game functions, now also counting (totals only) ────────────────────────────────────────────────────
create or replace function public.trivia_start(nick text, secret text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  pid uuid;
  run uuid;
  q jsonb;
begin
  pid := private.player(nick, secret, true);
  delete from private.trivia_runs where created_at < now() - interval '1 day';
  if (select count(*) from private.trivia_runs where created_at > now() - interval '1 minute') >= 600 then
    raise exception 'busy' using errcode = 'P0001';
  end if;
  insert into private.trivia_runs (player_id) values (pid) returning id into run;
  q := private.trivia_next(run);
  if q is null then raise exception 'empty' using errcode = 'P0001'; end if;
  perform private.bump('trivia_games');
  return jsonb_build_object('run', run, 'q', q, 'best', (select b.score from private.trivia_best b where b.player_id = pid));
end $$;

create or replace function public.trivia_answer(run uuid, n int, choice int)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.trivia_runs;
  q private.trivia;
  elapsed numeric;
  correct boolean;
  gained int := 0;
  nxt jsonb;
  rank int;
  right_at int;
begin
  select * into r from private.trivia_runs where id = run for update;
  if not found or r.ended or r.answered <> n or r.shown_at is null then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  select * into q from private.trivia where id = r.current;
  elapsed := extract(epoch from now() - r.shown_at);
  right_at := array_position(r.shown, q.answer) - 1;
  correct := choice is not null and choice = right_at and elapsed <= 17;
  update private.trivia set asked_n = asked_n + 1, right_n = right_n + (case when correct then 1 else 0 end) where id = q.id;
  if correct then
    gained := q.diff * 100 + greatest(0, least(15, ceil(15 - elapsed)))::int * 10;
    update private.trivia_runs set score = score + gained, answered = answered + 1, shown_at = null where id = run;
    nxt := private.trivia_next(run);
    if nxt is null then
      update private.trivia_runs set ended = true where id = run;
      rank := private.trivia_record(run);
    end if;
  else
    update private.trivia_runs set ended = true, shown_at = null where id = run;
    rank := private.trivia_record(run);
  end if;
  return jsonb_build_object('correct', correct, 'gained', gained, 'score', r.score + gained, 'right', right_at,
                            'next', nxt, 'done', nxt is null, 'rank', rank);
end $$;

create or replace function public.pred_pick(nick text, secret text, question uuid, option text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare pid uuid;
begin
  if (select now() >= lock_at or revealed from private.pred_state) then raise exception 'locked' using errcode = 'P0001'; end if;
  if not exists (select 1 from public.pred_questions q, jsonb_array_elements(q.options) o
                  where q.id = question and q.active and o->>'id' = option) then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  pid := private.player(nick, secret, true);
  insert into private.predictions (player_id, question_id, option_id) values (pid, question, option)
    on conflict (player_id, question_id) do update set option_id = excluded.option_id, at = now();
  perform private.bump('picks');
  return jsonb_build_object('ok', true);
end $$;

-- ── Daily challenge: the same five questions for everyone each day (Turkey time), once per player ───────────────
create table if not exists private.daily_runs (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references private.players (id) on delete cascade,
  day date not null,
  qids int[] not null,
  idx int not null default 0,
  shown smallint[],
  shown_at timestamptz,
  score int not null default 0,
  pattern text not null default '',
  ended boolean not null default false,
  unique (player_id, day)
);
create table if not exists private.daily_results (
  player_id uuid not null references private.players (id) on delete cascade,
  day date not null,
  score int not null,
  correct int not null,
  pattern text not null,
  at timestamptz not null default now(),
  primary key (player_id, day)
);
create index if not exists daily_results_day_idx on private.daily_results (day, score desc);

create or replace function private.daily_number(d date)
returns int language sql immutable set search_path = ''
as $$ select (d - date '2026-11-28') + 1 $$;

-- Two easy, two medium and one hard question, chosen by a hash of the date so everyone gets the same set.
create or replace function private.daily_qids(d date)
returns int[] language sql stable security definer set search_path = ''
as $$
  select array_agg(id order by diff, h) from (
    select id, diff, md5(id::text || d::text) as h,
           row_number() over (partition by diff order by md5(id::text || d::text)) as rn
      from private.trivia where active) x
   where (diff = 1 and rn <= 2) or (diff = 2 and rn <= 2) or (diff = 3 and rn <= 1)
$$;

-- Consecutive days played, counting back from today (or from yesterday if today is not played yet).
create or replace function private.streak(pid uuid)
returns int language sql stable security definer set search_path = ''
as $$
  with d as (select day from private.daily_results where player_id = pid),
       s as (select day, day - (row_number() over (order by day))::int as grp from d)
  select case when (select max(day) from d) >= private.today() - 1
              then (select count(*)::int from s where grp = (select grp from s where day = (select max(day) from d)))
              else 0 end
$$;

create or replace function private.daily_serve(run uuid)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.daily_runs;
  q private.trivia;
  ord smallint[];
begin
  select * into r from private.daily_runs where id = run;
  select * into q from private.trivia where id = r.qids[r.idx + 1];
  select array_agg(x order by random()) into ord from unnest(array[0, 1, 2, 3]::smallint[]) x;
  update private.daily_runs set shown = ord, shown_at = now() where id = run;
  return jsonb_build_object(
    'n', r.idx, 'total', cardinality(r.qids), 'diff', q.diff, 'tr', q.q_tr, 'en', q.q_en,
    'opts_tr', (select jsonb_agg(q.opts_tr[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)),
    'opts_en', (select jsonb_agg(q.opts_en[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)));
end $$;

create or replace function private.daily_finish(run uuid)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare r private.daily_runs;
begin
  update private.daily_runs set ended = true, shown_at = null where id = run returning * into r;
  insert into private.daily_results (player_id, day, score, correct, pattern)
    values (r.player_id, r.day, r.score, length(replace(r.pattern, '0', '')), r.pattern) on conflict do nothing;
  return jsonb_build_object('score', r.score, 'correct', length(replace(r.pattern, '0', '')), 'pattern', r.pattern,
    'streak', private.streak(r.player_id), 'number', private.daily_number(r.day),
    'rank', 1 + (select count(*) from private.daily_results x where x.day = r.day and x.score > r.score));
end $$;

create or replace function public.daily_start(nick text, secret text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  pid uuid := private.player(nick, secret, true);
  d date := private.today();
  r private.daily_runs;
  qs int[];
  res private.daily_results;
begin
  select * into res from private.daily_results where player_id = pid and day = d;
  if found then
    return jsonb_build_object('done', true, 'result', jsonb_build_object('score', res.score, 'correct', res.correct, 'pattern', res.pattern,
      'streak', private.streak(pid), 'number', private.daily_number(d),
      'rank', 1 + (select count(*) from private.daily_results x where x.day = d and x.score > res.score)));
  end if;
  select * into r from private.daily_runs where player_id = pid and day = d for update;
  if found then
    -- Coming back to a run that was left with a question on screen: that question counts as missed.
    if r.shown_at is not null then
      update private.daily_runs set pattern = pattern || '0', idx = idx + 1, shown_at = null where id = r.id returning * into r;
    end if;
    if r.idx >= cardinality(r.qids) then
      return jsonb_build_object('done', true, 'result', private.daily_finish(r.id));
    end if;
  else
    qs := private.daily_qids(d);
    if qs is null or cardinality(qs) < 5 then raise exception 'empty' using errcode = 'P0001'; end if;
    insert into private.daily_runs (player_id, day, qids) values (pid, d, qs) returning * into r;
    perform private.bump('daily_games');
  end if;
  return jsonb_build_object('done', false, 'run', r.id, 'number', private.daily_number(d), 'score', r.score,
                            'pattern', r.pattern, 'q', private.daily_serve(r.id));
end $$;

-- 15 seconds (plus two for the network). A miss does not end the day's game; all five are played.
create or replace function public.daily_answer(run uuid, n int, choice int)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.daily_runs;
  q private.trivia;
  elapsed numeric;
  correct boolean;
  gained int := 0;
  right_at int;
begin
  select * into r from private.daily_runs where id = run for update;
  if not found or r.ended or r.idx <> n or r.shown_at is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  select * into q from private.trivia where id = r.qids[r.idx + 1];
  elapsed := extract(epoch from now() - r.shown_at);
  right_at := array_position(r.shown, q.answer) - 1;
  correct := choice is not null and choice = right_at and elapsed <= 17;
  if correct then gained := q.diff * 100 + greatest(0, least(15, ceil(15 - elapsed)))::int * 10; end if;
  update private.trivia set asked_n = asked_n + 1, right_n = right_n + (case when correct then 1 else 0 end) where id = q.id;
  update private.daily_runs set score = score + gained, idx = idx + 1, shown_at = null,
         pattern = pattern || (case when correct then '1' else '0' end) where id = run returning * into r;
  if r.idx >= cardinality(r.qids) then
    return jsonb_build_object('correct', correct, 'gained', gained, 'right', right_at, 'done', true, 'result', private.daily_finish(run));
  end if;
  return jsonb_build_object('correct', correct, 'gained', gained, 'right', right_at, 'done', false, 'score', r.score,
                            'pattern', r.pattern, 'next', private.daily_serve(run));
end $$;

create or replace function public.daily_me(nick text, secret text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  pid uuid := private.player(nick, secret, false);
  res private.daily_results;
begin
  if pid is null then return jsonb_build_object('number', private.daily_number(private.today()), 'streak', 0); end if;
  select * into res from private.daily_results where player_id = pid and day = private.today();
  return jsonb_build_object('number', private.daily_number(private.today()), 'streak', private.streak(pid),
    'played', case when res.player_id is null then null else jsonb_build_object('score', res.score, 'correct', res.correct, 'pattern', res.pattern) end);
end $$;

create or replace function public.daily_top(n int default 20)
returns table (nickname text, score int, correct int, streak int) language sql stable security definer set search_path = ''
as $$
  select p.nickname, x.score, x.correct, private.streak(x.player_id)
    from private.daily_results x join private.players p on p.id = x.player_id
   where x.day = private.today()
   order by x.score desc, x.at limit least(greatest(n, 1), 100)
$$;

-- ── Images for the site (uploaded from the panel into a public storage bucket) ──────────────────────────────────
create table if not exists public.site_images (
  slot text primary key check (slot in ('hero', 'predict', 'play', 'daily')),
  path text not null,
  updated_at timestamptz not null default now()
);
alter table public.site_images enable row level security;
drop policy if exists "site_images: public read" on public.site_images;
create policy "site_images: public read" on public.site_images for select to anon, authenticated using (true);
revoke all on public.site_images from anon, authenticated;
grant select on public.site_images to anon, authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site', 'site', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp'];

drop policy if exists "site bucket: admin insert" on storage.objects;
drop policy if exists "site bucket: admin update" on storage.objects;
drop policy if exists "site bucket: admin delete" on storage.objects;
create policy "site bucket: admin insert" on storage.objects for insert to authenticated with check (bucket_id = 'site' and (select public.am_admin()));
create policy "site bucket: admin update" on storage.objects for update to authenticated using (bucket_id = 'site' and (select public.am_admin()));
create policy "site bucket: admin delete" on storage.objects for delete to authenticated using (bucket_id = 'site' and (select public.am_admin()));

create or replace function public.admin_set_image(slot_name text, file_path text)
returns void language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  if slot_name not in ('hero', 'predict', 'play', 'daily') then raise exception 'invalid' using errcode = 'P0001'; end if;
  if file_path is null then delete from public.site_images where slot = slot_name; return; end if;
  if file_path !~ ('^' || slot_name || '/[A-Za-z0-9._-]{1,80}$') then raise exception 'invalid' using errcode = 'P0001'; end if;
  insert into public.site_images (slot, path) values (slot_name, file_path)
    on conflict (slot) do update set path = excluded.path, updated_at = now();
end $$;

-- ── Trivia management ───────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.admin_trivia_list()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'diff', t.diff, 'q_tr', t.q_tr, 'q_en', t.q_en, 'opts_tr', t.opts_tr,
            'opts_en', t.opts_en, 'answer', t.answer, 'active', t.active, 'asked', t.asked_n, 'right', t.right_n) order by t.id), '[]')
          from private.trivia t);
end $$;

create or replace function public.admin_trivia_save(qid int, d int, tr text, en text, otr text[], oen text[], ans int, is_active boolean)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare id_out int;
begin
  perform private.must_admin();
  if d not between 1 and 3 or ans not between 0 and 3 or coalesce(btrim(tr), '') = '' or coalesce(btrim(en), '') = ''
     or cardinality(otr) <> 4 or cardinality(oen) <> 4
     or exists (select 1 from unnest(otr || oen) o where coalesce(btrim(o), '') = '') then
    raise exception 'trivia' using errcode = 'P0001';
  end if;
  if qid is null then
    insert into private.trivia (diff, q_tr, q_en, opts_tr, opts_en, answer, active)
      values (d, btrim(tr), btrim(en), otr, oen, ans, coalesce(is_active, true)) returning id into id_out;
  else
    update private.trivia set diff = d, q_tr = btrim(tr), q_en = btrim(en), opts_tr = otr, opts_en = oen, answer = ans,
           active = coalesce(is_active, active) where id = qid returning id into id_out;
    if id_out is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  end if;
  return id_out;
end $$;

-- ── Statistics ──────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return jsonb_build_object(
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'players', coalesce(p.n, 0), 'trivia', coalesce(s.trivia_games, 0),
                'daily', coalesce(s.daily_games, 0), 'picks', coalesce(s.picks, 0)) order by d.day), '[]')
             from (select private.today() - k as day from generate_series(0, 29) k) d
             left join private.stats_daily s on s.day = d.day
             left join (select (created_at at time zone 'Europe/Istanbul')::date as day, count(*) as n from private.players group by 1) p on p.day = d.day),
    'players', (select count(*) from private.players),
    'predictors', (select count(distinct player_id) from private.predictions),
    'picks', (select count(*) from private.predictions),
    'trivia_players', (select count(*) from private.trivia_best),
    'trivia_avg', (select coalesce(round(avg(score)), 0) from private.trivia_best),
    'trivia_top', (select coalesce(max(score), 0) from private.trivia_best),
    'daily_today', (select count(*) from private.daily_results where day = private.today()),
    'daily_avg_today', (select coalesce(round(avg(correct), 1), 0) from private.daily_results where day = private.today()),
    'streak_top', (select coalesce(max(private.streak(player_id)), 0) from (select distinct player_id from private.daily_results) x));
end $$;

-- ── Nickname filter (panel) ─────────────────────────────────────────────────────────────────────────────────────
create or replace function public.admin_banned()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return jsonb_build_object(
    'words', (select coalesce(jsonb_agg(word order by word), '[]') from private.banned_words),
    'hits', (select coalesce(jsonb_agg(nickname order by nickname), '[]') from private.players where private.nick_banned(nickname)));
end $$;

create or replace function public.admin_banned_set(w text, banned boolean)
returns void language plpgsql volatile security definer set search_path = ''
as $$
declare x text := lower(btrim(coalesce(w, '')));
begin
  perform private.must_admin();
  if x !~ '^[[:alnum:]]{2,30}$' then raise exception 'word' using errcode = 'P0001'; end if;
  if banned then insert into private.banned_words values (x) on conflict do nothing;
  else delete from private.banned_words where word = x; end if;
end $$;

-- ── Grants ──────────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.daily_start(text, text), public.daily_answer(uuid, int, int), public.daily_me(text, text), public.daily_top(int),
  public.admin_whoami(), public.am_admin(), public.admin_set_image(text, text), public.admin_trivia_list(),
  public.admin_trivia_save(int, int, text, text, text[], text[], int, boolean), public.admin_stats(), public.admin_banned(),
  public.admin_banned_set(text, boolean) from public, anon, authenticated;
grant execute on function public.daily_start(text, text), public.daily_answer(uuid, int, int), public.daily_me(text, text),
  public.daily_top(int) to anon, authenticated;
grant execute on function public.admin_whoami(), public.am_admin(), public.admin_set_image(text, text), public.admin_trivia_list(),
  public.admin_trivia_save(int, int, text, text, text[], text[], int, boolean), public.admin_stats(), public.admin_banned(),
  public.admin_banned_set(text, boolean) to authenticated;
