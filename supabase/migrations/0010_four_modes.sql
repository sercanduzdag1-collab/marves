-- MARVES, part 10: four game modes.
--   Doomsday Challenge  10 questions from the trivia pool, easiest-first by how often players get them right, with a
--                       clock that shrinks (20 → 15 → 12 → 10 s). Points for each right answer plus time left; a grade.
--   Multiverse Mystery  5 puzzles; each starts with one clue and can open up to four. 400 / 300 / 200 / 100 points
--                       by how many clues were open; one answer per puzzle.
--   Survival Mode       the existing Endless game (trivia_* functions), now also counted here.
--   Battle Quiz         10 two-sided rounds, 10 s each; points plus time left plus a streak bonus. A finished match can
--                       be replayed by someone else (same rounds, same order), which is how one player challenges another.
-- Every answer is kept and checked here, as in the other games. Safe to run more than once.

create table if not exists private.mode_items (
  id serial primary key,
  key text not null unique,                 -- stable name, so re-running the content keeps ids
  mode text not null check (mode in ('mystery', 'battle')),
  data jsonb not null,                      -- mystery: kind, clues_tr/en[4], opts_tr/en[4]; battle: q_tr/en, opts_tr/en[2]
  answer smallint not null default 0,
  active boolean not null default true
);

create table if not exists private.mode_runs (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references private.players (id) on delete cascade,
  mode text not null check (mode in ('doomsday', 'mystery', 'battle')),
  items int[] not null,                     -- doomsday: private.trivia ids; others: private.mode_items ids
  idx int not null default 0,               -- the question on screen
  shown smallint[],                         -- the order its options were shown in
  shown_at timestamptz,
  clues int not null default 1,             -- mystery: clues open on the current puzzle
  score int not null default 0,
  correct int not null default 0,
  streak int not null default 0,
  best_streak int not null default 0,
  secs numeric not null default 0,
  vs uuid,                                  -- battle: the finished match this one replays
  ended boolean not null default false,
  created_at timestamptz not null default now()
);
create index if not exists mode_runs_created_idx on private.mode_runs (created_at);

create table if not exists private.mode_best (
  player_id uuid not null references private.players (id) on delete cascade,
  mode text not null check (mode in ('doomsday', 'mystery', 'survival', 'battle')),
  best int not null default 0,
  best_correct int not null default 0,
  best_streak int not null default 0,
  plays int not null default 0,
  wins int not null default 0,
  right_sum int not null default 0,
  asked_sum int not null default 0,
  at timestamptz not null default now(),
  primary key (player_id, mode)
);
create index if not exists mode_best_board_idx on private.mode_best (mode, best desc);

-- ── Rules ──────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function private.mode_total(m text) returns int language sql immutable set search_path = ''
as $$ select case m when 'doomsday' then 10 when 'mystery' then 5 when 'battle' then 10 end $$;

-- Seconds for question i (from 0); null for no clock.
create or replace function private.mode_limit(m text, i int) returns int language sql immutable set search_path = ''
as $$ select case m when 'doomsday' then case when i < 3 then 20 when i < 6 then 15 when i < 9 then 12 else 10 end
                    when 'battle' then 10 end $$;

create or replace function private.mode_worth(clues int) returns int language sql immutable set search_path = ''
as $$ select case clues when 1 then 400 when 2 then 300 when 3 then 200 else 100 end $$;

-- The most a perfect, instant game could score: the yardstick for the grade.
create or replace function private.mode_max(m text) returns int language sql immutable set search_path = ''
as $$
  select case m
    when 'mystery' then private.mode_total(m) * 400
    when 'doomsday' then (select sum(100 + private.mode_limit(m, i) * 10)::int from generate_series(0, private.mode_total(m) - 1) i)
    when 'battle' then (select sum(100 + private.mode_limit(m, i) * 10 + least(i, 5) * 20)::int from generate_series(0, private.mode_total(m) - 1) i)
  end
$$;

-- ── The question on screen, as the player may see it ──────────────────────────────────────────────────────────
create or replace function private.mode_view(run uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  r private.mode_runs;
  t private.trivia;
  it private.mode_items;
begin
  select * into r from private.mode_runs where id = run;
  if r.mode = 'doomsday' then
    select * into t from private.trivia where id = r.items[r.idx + 1];
    return jsonb_build_object('n', r.idx, 'total', cardinality(r.items), 'limit', private.mode_limit(r.mode, r.idx),
      'tr', t.q_tr, 'en', t.q_en,
      'opts_tr', (select jsonb_agg(t.opts_tr[o + 1] order by i) from unnest(r.shown) with ordinality u(o, i)),
      'opts_en', (select jsonb_agg(t.opts_en[o + 1] order by i) from unnest(r.shown) with ordinality u(o, i)));
  end if;
  select * into it from private.mode_items where id = r.items[r.idx + 1];
  return jsonb_build_object('n', r.idx, 'total', cardinality(r.items), 'limit', private.mode_limit(r.mode, r.idx),
    'kind', it.data ->> 'kind', 'tr', it.data ->> 'q_tr', 'en', it.data ->> 'q_en',
    'clues', r.clues, 'worth', case when r.mode = 'mystery' then private.mode_worth(r.clues) end,
    'clues_tr', (select coalesce(jsonb_agg(e order by i), '[]') from jsonb_array_elements(it.data -> 'clues_tr') with ordinality a(e, i)
                  where r.mode = 'mystery' and i <= r.clues),
    'clues_en', (select coalesce(jsonb_agg(e order by i), '[]') from jsonb_array_elements(it.data -> 'clues_en') with ordinality a(e, i)
                  where r.mode = 'mystery' and i <= r.clues),
    'opts_tr', (select jsonb_agg(it.data -> 'opts_tr' -> o::int order by i) from unnest(r.shown) with ordinality u(o, i)),
    'opts_en', (select jsonb_agg(it.data -> 'opts_en' -> o::int order by i) from unnest(r.shown) with ordinality u(o, i)));
end $$;

-- Puts the next question on screen: its options shuffled, its clock started.
create or replace function private.mode_serve(run uuid)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.mode_runs;
  k int;
  ord smallint[];
begin
  select * into r from private.mode_runs where id = run;
  k := case when r.mode = 'doomsday' then 4
            else (select jsonb_array_length(data -> 'opts_tr') from private.mode_items where id = r.items[r.idx + 1]) end;
  select array_agg(x::smallint order by random()) into ord from generate_series(0, k - 1) x;
  update private.mode_runs set shown = ord, shown_at = now(), clues = 1 where id = run;
  return private.mode_view(run);
end $$;

-- A match ends: the player's record for the mode is kept, the result and grade come back.
create or replace function private.mode_finish(run uuid)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.mode_runs;
  total int;
  prev int;
  pct numeric;
  rival jsonb;
  outcome text;
begin
  update private.mode_runs set ended = true, shown_at = null where id = run returning * into r;
  total := cardinality(r.items);
  pct := r.score::numeric / greatest(private.mode_max(r.mode), 1);
  select b.best into prev from private.mode_best b where b.player_id = r.player_id and b.mode = r.mode;
  if r.vs is not null then
    select jsonb_build_object('nick', p.nickname, 'score', x.score, 'correct', x.correct) into rival
      from private.mode_runs x join private.players p on p.id = x.player_id where x.id = r.vs;
    outcome := case when rival is null then null when r.score > (rival ->> 'score')::int then 'win'
                    when r.score < (rival ->> 'score')::int then 'loss' else 'draw' end;
  end if;
  insert into private.mode_best as b (player_id, mode, best, best_correct, best_streak, plays, wins, right_sum, asked_sum)
  values (r.player_id, r.mode, r.score, r.correct, r.best_streak, 1, case when outcome = 'win' then 1 else 0 end, r.correct, total)
  on conflict (player_id, mode) do update set
    best = greatest(b.best, excluded.best),
    best_correct = case when excluded.best > b.best then excluded.best_correct else b.best_correct end,
    at = case when excluded.best > b.best then now() else b.at end,
    best_streak = greatest(b.best_streak, excluded.best_streak),
    plays = b.plays + 1, wins = b.wins + excluded.wins,
    right_sum = b.right_sum + excluded.right_sum, asked_sum = b.asked_sum + excluded.asked_sum;
  return jsonb_build_object(
    'score', r.score, 'correct', r.correct, 'total', total, 'accuracy', round(100.0 * r.correct / greatest(total, 1)),
    'streak', r.best_streak, 'secs', round(r.secs), 'max', private.mode_max(r.mode),
    'grade', case when pct >= 0.85 then 'S' when pct >= 0.7 then 'A' when pct >= 0.5 then 'B' when pct >= 0.3 then 'C' else 'D' end,
    'prev', prev, 'record', r.score > 0 and (prev is null or r.score > prev),
    'rank', case when r.score > 0 then 1 + (select count(*) from private.mode_best b where b.mode = r.mode and b.best > r.score) end,
    'vs', rival, 'outcome', outcome);
end $$;

-- ── Playing ────────────────────────────────────────────────────────────────────────────────────────────────────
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
  return jsonb_build_object('run', run, 'q', q, 'vs', rival,
    'best', (select b.best from private.mode_best b where b.player_id = pid and b.mode = m));
end $$;

-- Mystery: open the next clue on the current puzzle (it lowers what the puzzle is worth).
create or replace function public.mode_clue(run uuid, n int)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare r private.mode_runs;
begin
  select * into r from private.mode_runs where id = run for update;
  if not found or r.ended or r.mode <> 'mystery' or r.idx <> n or r.shown_at is null or r.clues >= 4 then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  update private.mode_runs set clues = clues + 1 where id = run;
  return private.mode_view(run);
end $$;

-- An answer (null when the clock ran out). Two seconds are allowed for the network.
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

-- A finished Battle match, for a challenge link: who played it and what they scored.
create or replace function public.mode_peek(run uuid)
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('nick', p.nickname, 'score', x.score, 'correct', x.correct, 'total', cardinality(x.items))
    from private.mode_runs x join private.players p on p.id = x.player_id
   where x.id = run and x.mode = 'battle' and x.ended
$$;

create or replace function public.mode_top(m text, n int default 50)
returns table (nickname text, score int, correct int, plays int, wins int) language sql stable security definer set search_path = ''
as $$
  select p.nickname, b.best, b.best_correct, b.plays, b.wins from private.mode_best b join private.players p on p.id = b.player_id
   where b.mode = m and b.best > 0 order by b.best desc, b.at limit least(greatest(n, 1), 100)
$$;

-- This player's records in every mode (Survival's best score is the Endless board's).
create or replace function public.mode_me(nick text, secret text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare pid uuid := private.player(nick, secret, false);
begin
  if pid is null then return null; end if;
  return coalesce((select jsonb_object_agg(b.mode, jsonb_build_object(
      'best', case when b.mode = 'survival' then coalesce((select t.score from private.trivia_best t where t.player_id = pid), b.best) else b.best end,
      'correct', b.best_correct, 'streak', b.best_streak, 'plays', b.plays, 'wins', b.wins,
      'accuracy', case when b.asked_sum > 0 then round(100.0 * b.right_sum / b.asked_sum) end))
    from private.mode_best b where b.player_id = pid), '{}'::jsonb);
end $$;

-- ── Survival (Endless) now also keeps its numbers here: plays, longest streak, answers ────────────────────────────
create or replace function private.trivia_record(run uuid)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare r private.trivia_runs;
begin
  select * into r from private.trivia_runs where id = run;
  insert into private.mode_best as b (player_id, mode, best, best_correct, best_streak, plays, right_sum, asked_sum)
  values (r.player_id, 'survival', greatest(r.score, 0), r.answered, r.answered, 1, r.answered, greatest(cardinality(r.asked), r.answered))
  on conflict (player_id, mode) do update set
    best = greatest(b.best, excluded.best),
    best_correct = case when excluded.best > b.best then excluded.best_correct else b.best_correct end,
    at = case when excluded.best > b.best then now() else b.at end,
    best_streak = greatest(b.best_streak, excluded.best_streak),
    plays = b.plays + 1, right_sum = b.right_sum + excluded.right_sum, asked_sum = b.asked_sum + excluded.asked_sum;
  if r.score <= 0 then return null; end if;
  insert into private.trivia_best (player_id, score, answered) values (r.player_id, r.score, r.answered)
    on conflict (player_id) do update set score = excluded.score, answered = excluded.answered, at = now()
    where private.trivia_best.score < excluded.score;
  return 1 + (select count(*) from private.trivia_best b where b.score > r.score);
end $$;

-- Earlier Endless records carry over (their play counts start from now).
insert into private.mode_best (player_id, mode, best, best_correct, best_streak, at)
select player_id, 'survival', score, answered, answered, at from private.trivia_best
on conflict (player_id, mode) do nothing;

-- The profile also counts right answers in the new games (for the rank).
create or replace function public.player_profile(nick text, secret text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  pid uuid := private.player(nick, secret, false);
  b private.trivia_best;
begin
  if pid is null then return null; end if;
  select * into b from private.trivia_best where player_id = pid;
  return jsonb_build_object(
    'nickname', (select nickname from private.players where id = pid),
    'since', (select created_at from private.players where id = pid),
    'trivia_best', b.score, 'trivia_answered', b.answered,
    'trivia_rank', case when b.score is null then null else 1 + (select count(*) from private.trivia_best x where x.score > b.score) end,
    'trivia_players', (select count(*) from private.trivia_best),
    'daily_streak', private.streak(pid),
    'daily_days', (select count(*) from private.daily_results where player_id = pid),
    'daily_perfect', (select count(*) from private.daily_results where player_id = pid and correct = 5),
    'daily_recent', (select coalesce(jsonb_agg(jsonb_build_object('day', d.day, 'correct', x.correct) order by d.day), '[]')
                       from (select private.today() - k as day from generate_series(0, 13) k) d
                       left join private.daily_results x on x.player_id = pid and x.day = d.day),
    'picks', (select count(*) from private.predictions where player_id = pid),
    'pred_total', (select count(*) from public.pred_questions where active),
    'mode_right', (select coalesce(sum(right_sum), 0) from private.mode_best where player_id = pid and mode <> 'survival'));
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.mode_start(text, text, text, uuid), public.mode_clue(uuid, int), public.mode_answer(uuid, int, int),
  public.mode_peek(uuid), public.mode_top(text, int), public.mode_me(text, text) from public;
grant execute on function public.mode_start(text, text, text, uuid), public.mode_clue(uuid, int), public.mode_answer(uuid, int, int),
  public.mode_peek(uuid), public.mode_top(text, int), public.mode_me(text, text), public.player_profile(text, text) to anon, authenticated;
