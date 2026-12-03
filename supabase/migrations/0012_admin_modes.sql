-- MARVES, part 12: the panel for the four modes. Daily counts per mode, how often each Mystery and Battle item is
-- answered right, editors for those items, and each player's best in every mode. Nothing is deleted. Safe to run more
-- than once.

alter table private.stats_daily add column if not exists doomsday_games int not null default 0;
alter table private.stats_daily add column if not exists mystery_games int not null default 0;
alter table private.stats_daily add column if not exists battle_games int not null default 0;
alter table private.mode_items add column if not exists asked_n int not null default 0;
alter table private.mode_items add column if not exists right_n int not null default 0;

create or replace function private.bump(col text)
returns void language plpgsql volatile security definer set search_path = ''
as $$
begin
  if col not in ('trivia_games', 'daily_games', 'picks', 'doomsday_games', 'mystery_games', 'battle_games') then return; end if;
  insert into private.stats_daily (day) values (private.today()) on conflict do nothing;
  execute format('update private.stats_daily set %I = %I + 1 where day = $1', col, col) using private.today();
end $$;

-- Starting a match now counts it for the day (totals only).
create or replace function public.mode_start(nick text, secret text, m text, vs uuid default null)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  pid uuid;
  its int[];
  run uuid;
  q jsonb;
  rival jsonb;
begin
  if m is null or m not in ('doomsday', 'mystery', 'battle') or (vs is not null and m <> 'battle') then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  pid := private.player(nick, secret, true);
  delete from private.mode_runs where created_at < now() - interval '14 days';
  if (select count(*) from private.mode_runs where created_at > now() - interval '1 minute') >= 600 then
    raise exception 'busy' using errcode = 'P0001';
  end if;
  if vs is not null then
    select x.items, jsonb_build_object('nick', p.nickname, 'score', x.score) into its, rival
      from private.mode_runs x join private.players p on p.id = x.player_id
     where x.id = mode_start.vs and x.mode = 'battle' and x.ended;
    if its is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  elsif m = 'doomsday' then
    -- Ten at random, then ordered from the most often answered right to the least: the challenge gets harder.
    select array_agg(id order by ease desc) into its from (
      select id, (right_n + 1)::numeric / (asked_n + 2) as ease from private.trivia where active order by random() limit 10) x;
  else
    select array_agg(id) into its from (
      select id from private.mode_items where mode = m and active order by random() limit private.mode_total(m)) x;
  end if;
  if its is null or cardinality(its) < private.mode_total(m) then raise exception 'empty' using errcode = 'P0001'; end if;
  insert into private.mode_runs (player_id, mode, items, vs) values (pid, m, its, vs) returning id into run;
  q := private.mode_serve(run);
  perform private.bump(m || '_games');
  return jsonb_build_object('run', run, 'q', q, 'vs', rival,
    'best', (select b.best from private.mode_best b where b.player_id = pid and b.mode = m));
end $$;

-- Answers now also count how often each Mystery and Battle item is answered right.
create or replace function public.mode_answer(run uuid, n int, choice int)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.mode_runs;
  lim int;
  elapsed numeric;
  ans smallint;
  right_at int;
  hit boolean;
  gained int := 0;
begin
  select * into r from private.mode_runs where id = run for update;
  if not found or r.ended or r.idx <> n or r.shown_at is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  lim := private.mode_limit(r.mode, r.idx);
  elapsed := extract(epoch from now() - r.shown_at);
  if r.mode = 'doomsday' then select answer into ans from private.trivia where id = r.items[r.idx + 1];
  else select answer into ans from private.mode_items where id = r.items[r.idx + 1]; end if;
  right_at := array_position(r.shown, ans) - 1;
  hit := choice is not null and choice = right_at and (lim is null or elapsed <= lim + 2);
  if hit then
    gained := case r.mode
      when 'mystery' then private.mode_worth(r.clues)
      when 'doomsday' then 100 + greatest(0, least(lim, ceil(lim - elapsed)))::int * 10
      else 100 + greatest(0, least(lim, ceil(lim - elapsed)))::int * 10 + least(r.streak, 5) * 20
    end;
  end if;
  if r.mode = 'doomsday' then
    update private.trivia set asked_n = asked_n + 1, right_n = right_n + (case when hit then 1 else 0 end) where id = r.items[r.idx + 1];
  else
    update private.mode_items set asked_n = asked_n + 1, right_n = right_n + (case when hit then 1 else 0 end) where id = r.items[r.idx + 1];
  end if;
  update private.mode_runs set
    score = score + gained, correct = correct + (case when hit then 1 else 0 end),
    streak = case when hit then streak + 1 else 0 end,
    best_streak = greatest(best_streak, case when hit then streak + 1 else 0 end),
    secs = secs + least(elapsed, coalesce(lim, 300)), idx = idx + 1, shown_at = null
   where id = run returning * into r;
  if r.idx >= cardinality(r.items) then
    return jsonb_build_object('correct', hit, 'gained', gained, 'right', right_at, 'score', r.score, 'streak', r.streak,
                              'done', true, 'result', private.mode_finish(run));
  end if;
  return jsonb_build_object('correct', hit, 'gained', gained, 'right', right_at, 'score', r.score, 'streak', r.streak,
                            'done', false, 'next', private.mode_serve(run));
end $$;

-- ── Panel ──────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.admin_stats()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return jsonb_build_object(
    'days', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'players', coalesce(p.n, 0), 'survival', coalesce(s.trivia_games, 0),
                'doomsday', coalesce(s.doomsday_games, 0), 'mystery', coalesce(s.mystery_games, 0), 'battle', coalesce(s.battle_games, 0),
                'picks', coalesce(s.picks, 0)) order by d.day), '[]')
             from (select private.today() - k as day from generate_series(0, 29) k) d
             left join private.stats_daily s on s.day = d.day
             left join (select (created_at at time zone 'Europe/Istanbul')::date as day, count(*) as n from private.players group by 1) p on p.day = d.day),
    'players', (select count(*) from private.players),
    'predictors', (select count(distinct player_id) from private.predictions),
    'picks', (select count(*) from private.predictions),
    'modes', (select coalesce(jsonb_object_agg(m, jsonb_build_object(
        'players', (select count(*) from private.mode_best b where b.mode = m and (b.plays > 0 or b.best > 0)),
        'plays', (select coalesce(sum(b.plays), 0) from private.mode_best b where b.mode = m),
        'avg', (select coalesce(round(avg(b.best)), 0) from private.mode_best b where b.mode = m and b.best > 0),
        'top', case when m = 'survival' then (select coalesce(max(score), 0) from private.trivia_best)
                    else (select coalesce(max(b.best), 0) from private.mode_best b where b.mode = m) end,
        'accuracy', (select case when sum(b.asked_sum) > 0 then round(100.0 * sum(b.right_sum) / sum(b.asked_sum)) end from private.mode_best b where b.mode = m),
        'streak', (select coalesce(max(b.best_streak), 0) from private.mode_best b where b.mode = m))), '{}')
      from unnest(array['doomsday', 'mystery', 'survival', 'battle']) m));
end $$;

drop function if exists public.admin_players(text);
create function public.admin_players(search text default '')
returns table (nickname text, created_at timestamptz, trivia int, picks int, doomsday int, mystery int, battle int)
language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return query
    select p.nickname, p.created_at, b.score, (select count(*)::int from private.predictions x where x.player_id = p.id),
           (select m.best from private.mode_best m where m.player_id = p.id and m.mode = 'doomsday'),
           (select m.best from private.mode_best m where m.player_id = p.id and m.mode = 'mystery'),
           (select m.best from private.mode_best m where m.player_id = p.id and m.mode = 'battle')
      from private.players p left join private.trivia_best b on b.player_id = p.id
     where coalesce(search, '') = '' or position(lower(search) in p.nick_key) > 0
     order by p.created_at desc limit 200;
end $$;

-- Multiverse Mystery and Battle Quiz items, for the panel.
create or replace function public.admin_mode_items(m text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'data', data, 'answer', answer, 'active', active, 'asked', asked_n, 'right', right_n) order by id), '[]')
            from private.mode_items where mode = m);
end $$;

-- Saves one item (a new one when iid is null). Mystery: a kind, four clues and four answers in both languages.
-- Battle: a question and two sides in both languages. ans is the right answer's position.
create or replace function public.admin_mode_item_save(iid int, m text, d jsonb, ans int, is_active boolean)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare
  n int;
  k text;
  id_out int;
begin
  perform private.must_admin();
  if m not in ('mystery', 'battle') or jsonb_typeof(d) <> 'object' then raise exception 'invalid' using errcode = 'P0001'; end if;
  n := case m when 'mystery' then 4 else 2 end;
  foreach k in array (array['opts_tr', 'opts_en'] || (case when m = 'mystery' then array['clues_tr', 'clues_en'] else array[]::text[] end)) loop
    if jsonb_typeof(d -> k) <> 'array' or jsonb_array_length(d -> k) <> (case when k like 'clues%' then 4 else n end)
       or exists (select 1 from jsonb_array_elements(d -> k) e where jsonb_typeof(e) <> 'string' or btrim(e #>> '{}') = '' or length(e #>> '{}') > 300) then
      raise exception 'item' using errcode = 'P0001';
    end if;
  end loop;
  if m = 'mystery' and coalesce(d ->> 'kind', '') not in ('char', 'film', 'event', 'place') then raise exception 'item' using errcode = 'P0001'; end if;
  if m = 'battle' and (coalesce(btrim(d ->> 'q_tr'), '') = '' or coalesce(btrim(d ->> 'q_en'), '') = '') then raise exception 'item' using errcode = 'P0001'; end if;
  if ans is null or ans < 0 or ans >= n then raise exception 'item' using errcode = 'P0001'; end if;
  d := case when m = 'mystery' then jsonb_build_object('kind', d -> 'kind', 'clues_tr', d -> 'clues_tr', 'clues_en', d -> 'clues_en', 'opts_tr', d -> 'opts_tr', 'opts_en', d -> 'opts_en')
            else jsonb_build_object('q_tr', d -> 'q_tr', 'q_en', d -> 'q_en', 'opts_tr', d -> 'opts_tr', 'opts_en', d -> 'opts_en') end;
  if iid is null then
    insert into private.mode_items (key, mode, data, answer, active) values ('admin-' || gen_random_uuid(), m, d, ans, coalesce(is_active, true)) returning id into id_out;
  else
    update private.mode_items set data = d, answer = ans, active = coalesce(is_active, active) where id = iid and mode = m returning id into id_out;
    if id_out is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  end if;
  return id_out;
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.admin_stats(), public.admin_players(text), public.admin_mode_items(text),
  public.admin_mode_item_save(int, text, jsonb, int, boolean) from public, anon, authenticated;
grant execute on function public.admin_stats(), public.admin_players(text), public.admin_mode_items(text),
  public.admin_mode_item_save(int, text, jsonb, int, boolean) to authenticated;
grant execute on function public.mode_start(text, text, text, uuid), public.mode_answer(uuid, int, int) to anon, authenticated;
