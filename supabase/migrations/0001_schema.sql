-- KEHANET: an unofficial fan game. Two modes: predictions for the next big team-up film, and endless trivia.
--
-- Privacy: a player is a nickname and nothing else. The browser makes a random secret key and keeps it; the
-- database keeps only its SHA-256 hash, so a nickname belongs to whoever chose it first. No e-mail, account,
-- cookie or IP address is stored anywhere.
--
-- Fairness: the database runs both games. Trivia answers, prediction results and every score live in the
-- "private" schema, which the API cannot read; the browser gets only what it may see, through the functions below.

create schema if not exists private;
revoke all on schema private from public;

-- ── Players ─────────────────────────────────────────────────────────────────────────────────────────────────────
create table private.players (
  id uuid primary key default gen_random_uuid(),
  nickname text not null,
  nick_key text not null unique,          -- lower(nickname): "Ayşe" and "ayşe" are the same player
  key_hash text not null,                 -- sha256 of the browser's secret, hex
  created_at timestamptz not null default now()
);
create index players_created_idx on private.players (created_at);

create table private.admins (user_id uuid primary key);

create or replace function private.is_admin()
returns boolean language sql stable security definer set search_path = ''
as $$ select exists (select 1 from private.admins where user_id = auth.uid()) $$;

create or replace function private.clean_nick(nick text)
returns text language sql immutable set search_path = ''
as $$ select btrim(regexp_replace(coalesce(nick, ''), '\s+', ' ', 'g')) $$;

-- The player behind a nickname and secret. With make = true a free nickname is taken for this secret.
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
  if (select count(*) from private.players where created_at > now() - interval '1 minute') >= 120 then
    raise exception 'busy' using errcode = 'P0001';
  end if;
  insert into private.players (nickname, nick_key, key_hash) values (n, lower(n), h)
    on conflict (nick_key) do nothing returning id into pid;
  if pid is null then raise exception 'taken' using errcode = 'P0001'; end if;
  return pid;
end $$;

-- Take a nickname, or sign back in to it with its secret (another device, a cleared browser).
create or replace function public.claim_nick(nick text, secret text)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare pid uuid;
begin
  pid := private.player(nick, secret, true);
  return (select jsonb_build_object('nickname', p.nickname) from private.players p where p.id = pid);
end $$;

-- ── Trivia ──────────────────────────────────────────────────────────────────────────────────────────────────────
create table private.trivia (
  id serial primary key,
  diff smallint not null check (diff between 1 and 3),
  q_tr text not null,
  q_en text not null,
  opts_tr text[] not null check (cardinality(opts_tr) = 4),
  opts_en text[] not null check (cardinality(opts_en) = 4),
  answer smallint not null check (answer between 0 and 3),
  active boolean not null default true
);

create table private.trivia_runs (
  id uuid primary key default gen_random_uuid(),
  player_id uuid not null references private.players (id) on delete cascade,
  asked int[] not null default '{}',
  current int,                            -- the question on screen
  shown smallint[],                       -- the order its options were shown in (indexes into opts)
  removed smallint[],                     -- options taken away by the 50:50 joker
  shown_at timestamptz,
  answered int not null default 0,
  score int not null default 0,
  fifty_used boolean not null default false,
  ended boolean not null default false,
  created_at timestamptz not null default now()
);
create index trivia_runs_created_idx on private.trivia_runs (created_at);

create table private.trivia_best (
  player_id uuid primary key references private.players (id) on delete cascade,
  score int not null,
  answered int not null,
  at timestamptz not null default now()
);
create index trivia_best_score_idx on private.trivia_best (score desc);

-- Puts the next question on screen: easy ones first, then harder. Returns null when every question is used.
create or replace function private.trivia_next(run uuid)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.trivia_runs;
  q private.trivia;
  want int;
  ord smallint[];
begin
  select * into r from private.trivia_runs where id = run;
  want := case when r.answered < 4 then 1 when r.answered < 10 then 2 else 3 end;
  select * into q from private.trivia t
   where t.active and not (t.id = any (r.asked))
   order by (t.diff = want) desc, abs(t.diff - want), random() limit 1;
  if not found then return null; end if;
  select array_agg(x order by random()) into ord from unnest(array[0, 1, 2, 3]::smallint[]) x;
  update private.trivia_runs
     set current = q.id, asked = asked || q.id, shown = ord, removed = null, shown_at = now()
   where id = run;
  return jsonb_build_object(
    'n', r.answered, 'diff', q.diff, 'tr', q.q_tr, 'en', q.q_en,
    'opts_tr', (select jsonb_agg(q.opts_tr[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)),
    'opts_en', (select jsonb_agg(q.opts_en[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)));
end $$;

-- Keeps a player's best run; returns the run's place among everyone's bests.
create or replace function private.trivia_record(run uuid)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare r private.trivia_runs;
begin
  select * into r from private.trivia_runs where id = run;
  if r.score <= 0 then return null; end if;
  insert into private.trivia_best (player_id, score, answered) values (r.player_id, r.score, r.answered)
    on conflict (player_id) do update set score = excluded.score, answered = excluded.answered, at = now()
    where private.trivia_best.score < excluded.score;
  return 1 + (select count(*) from private.trivia_best b where b.score > r.score);
end $$;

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
  return jsonb_build_object('run', run, 'q', q, 'best', (select b.score from private.trivia_best b where b.player_id = pid));
end $$;

-- 15 seconds a question (plus two for the network). Points: 100 / 200 / 300 by difficulty, plus 10 per second left.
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

-- 50:50, once a run: two wrong options of the current question are taken away.
create or replace function public.trivia_fifty(run uuid, n int)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.trivia_runs;
  q private.trivia;
  gone smallint[];
begin
  select * into r from private.trivia_runs where id = run for update;
  if not found or r.ended or r.answered <> n or r.shown_at is null or r.fifty_used then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  select * into q from private.trivia where id = r.current;
  select array_agg(i order by i) into gone from (
    select (array_position(r.shown, o) - 1)::smallint as i from unnest(r.shown) o where o <> q.answer order by random() limit 2) x;
  update private.trivia_runs set fifty_used = true, removed = gone where id = run;
  return to_jsonb(gone);
end $$;

create or replace function public.trivia_top(n int default 50)
returns table (nickname text, score int, answered int) language sql stable security definer set search_path = ''
as $$
  select p.nickname, b.score, b.answered from private.trivia_best b join private.players p on p.id = b.player_id
   order by b.score desc, b.at limit least(greatest(n, 1), 100)
$$;

-- A finished run, for its share card.
create or replace function public.trivia_result(run uuid)
returns table (nickname text, score int, answered int) language sql stable security definer set search_path = ''
as $$
  select p.nickname, r.score, r.answered from private.trivia_runs r join private.players p on p.id = r.player_id
   where r.id = run and r.ended
$$;

-- ── Predictions ─────────────────────────────────────────────────────────────────────────────────────────────────
create table public.pred_questions (
  id uuid primary key default gen_random_uuid(),
  position int not null default 0,
  q_tr text not null,
  q_en text not null,
  options jsonb not null,                 -- [{ "id": "a", "tr": "…", "en": "…" }]
  active boolean not null default true
);
alter table public.pred_questions enable row level security;
create policy "pred_questions: public read" on public.pred_questions for select to anon, authenticated using (active);
revoke all on public.pred_questions from anon, authenticated;
grant select on public.pred_questions to anon, authenticated;

create table private.pred_answers (
  question_id uuid primary key references public.pred_questions (id) on delete cascade,
  option_id text not null
);

create table private.pred_state (
  id boolean primary key default true check (id),
  lock_at timestamptz not null,
  revealed boolean not null default false
);

create table private.predictions (
  player_id uuid not null references private.players (id) on delete cascade,
  question_id uuid not null references public.pred_questions (id) on delete cascade,
  option_id text not null,
  at timestamptz not null default now(),
  primary key (player_id, question_id)
);
create index predictions_question_idx on private.predictions (question_id, option_id);

-- Points for a right call: 100, plus up to 100 more the fewer people made the same call.
create or replace function private.pred_scores()
returns table (player_id uuid, score int, correct int) language sql stable security definer set search_path = ''
as $$
  with share as (
    select question_id, option_id, count(*)::numeric / sum(count(*)) over (partition by question_id) as s
      from private.predictions group by question_id, option_id
  )
  select p.player_id, sum(100 + round(100 * (1 - sh.s)))::int, count(*)::int
    from private.predictions p
    join private.pred_answers a on a.question_id = p.question_id and a.option_id = p.option_id
    join share sh on sh.question_id = p.question_id and sh.option_id = p.option_id
   group by p.player_id
$$;

-- Lock time, whether results are out, and (once they are) the right answers.
create or replace function public.pred_state()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('lock_at', s.lock_at, 'locked', now() >= s.lock_at or s.revealed, 'revealed', s.revealed,
    'answers', case when s.revealed then (select coalesce(jsonb_object_agg(a.question_id, a.option_id), '{}') from private.pred_answers a) end)
  from private.pred_state s
$$;

-- How many players picked each option, per question (no names).
create or replace function public.pred_stats()
returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object(
    'players', (select count(distinct player_id) from private.predictions),
    'counts', coalesce((select jsonb_object_agg(question_id, opts) from (
        select question_id, jsonb_object_agg(option_id, c) as opts
          from (select question_id, option_id, count(*) as c from private.predictions group by 1, 2) x group by question_id) y), '{}'))
$$;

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
  return jsonb_build_object('ok', true);
end $$;

-- A player's own picks, and once results are out, their score and place.
create or replace function public.pred_mine(nick text, secret text)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  pid uuid := private.player(nick, secret, false);
  my_score int;
  my_correct int;
  my_rank int;
begin
  if pid is null then return jsonb_build_object('picks', '{}'::jsonb); end if;
  if (select revealed from private.pred_state) then
    select s.score, s.correct, 1 + (select count(*) from private.pred_scores() o where o.score > s.score)
      into my_score, my_correct, my_rank from private.pred_scores() s where s.player_id = pid;
  end if;
  return jsonb_build_object(
    'picks', (select coalesce(jsonb_object_agg(question_id, option_id), '{}') from private.predictions where player_id = pid),
    'score', my_score, 'correct', my_correct, 'rank', my_rank);
end $$;

create or replace function public.pred_board(n int default 50)
returns table (nickname text, score int, correct int) language sql stable security definer set search_path = ''
as $$
  select p.nickname, s.score, s.correct from private.pred_scores() s join private.players p on p.id = s.player_id
   where (select revealed from private.pred_state)
   order by s.score desc, s.correct desc, p.created_at limit least(greatest(n, 1), 100)
$$;

-- ── Admin (signed-in user listed in private.admins) ─────────────────────────────────────────────────────────────
create or replace function private.must_admin()
returns void language plpgsql stable security definer set search_path = ''
as $$ begin if not private.is_admin() then raise exception 'forbidden' using errcode = '42501'; end if; end $$;

create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return jsonb_build_object(
    'state', (select to_jsonb(s) - 'id' from private.pred_state s),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'position', q.position, 'q_tr', q.q_tr, 'q_en', q.q_en,
        'options', q.options, 'active', q.active, 'answer', a.option_id,
        'counts', (select coalesce(jsonb_object_agg(option_id, c), '{}') from (select option_id, count(*) c from private.predictions p where p.question_id = q.id group by 1) x))
        order by q.position), '[]') from public.pred_questions q left join private.pred_answers a on a.question_id = q.id),
    'players', (select count(*) from private.players),
    'trivia', (select count(*) from private.trivia where active));
end $$;

create or replace function public.admin_players(search text default '')
returns table (nickname text, created_at timestamptz, trivia int, picks int) language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return query
    select p.nickname, p.created_at, b.score, (select count(*)::int from private.predictions x where x.player_id = p.id)
      from private.players p left join private.trivia_best b on b.player_id = p.id
     where coalesce(search, '') = '' or position(lower(search) in p.nick_key) > 0
     order by p.created_at desc limit 200;
end $$;

create or replace function public.admin_delete_player(nick text)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare k int;
begin
  perform private.must_admin();
  delete from private.players where nick_key = lower(private.clean_nick(nick));
  get diagnostics k = row_count;
  return k;
end $$;

create or replace function public.admin_save_question(qid uuid, pos int, tr text, en text, opts jsonb, is_active boolean)
returns uuid language plpgsql volatile security definer set search_path = ''
as $$
declare id_out uuid;
begin
  perform private.must_admin();
  if coalesce(btrim(tr), '') = '' or coalesce(btrim(en), '') = '' then raise exception 'text' using errcode = 'P0001'; end if;
  if jsonb_typeof(opts) <> 'array' or jsonb_array_length(opts) not between 2 and 8
     or exists (select 1 from jsonb_array_elements(opts) o where coalesce(o->>'id', '') !~ '^[a-z0-9]{1,8}$' or coalesce(btrim(o->>'tr'), '') = '' or coalesce(btrim(o->>'en'), '') = '')
     or (select count(distinct o->>'id') from jsonb_array_elements(opts) o) <> jsonb_array_length(opts) then
    raise exception 'options' using errcode = 'P0001';
  end if;
  if qid is null then
    insert into public.pred_questions (position, q_tr, q_en, options, active) values (coalesce(pos, 0), tr, en, opts, coalesce(is_active, true)) returning id into id_out;
  else
    update public.pred_questions set position = coalesce(pos, position), q_tr = tr, q_en = en, options = opts, active = coalesce(is_active, active)
     where id = qid returning id into id_out;
    -- Picks of options that no longer exist are dropped.
    delete from private.predictions p where p.question_id = qid and not exists (select 1 from jsonb_array_elements(opts) o where o->>'id' = p.option_id);
    delete from private.pred_answers a where a.question_id = qid and not exists (select 1 from jsonb_array_elements(opts) o where o->>'id' = a.option_id);
  end if;
  return id_out;
end $$;

create or replace function public.admin_delete_question(qid uuid)
returns void language plpgsql volatile security definer set search_path = ''
as $$ begin perform private.must_admin(); delete from public.pred_questions where id = qid; end $$;

create or replace function public.admin_set_answer(qid uuid, option text)
returns void language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  if option is null then delete from private.pred_answers where question_id = qid; return; end if;
  if not exists (select 1 from public.pred_questions q, jsonb_array_elements(q.options) o where q.id = qid and o->>'id' = option) then
    raise exception 'invalid' using errcode = 'P0001';
  end if;
  insert into private.pred_answers values (qid, option) on conflict (question_id) do update set option_id = excluded.option_id;
end $$;

create or replace function public.admin_set_state(lock timestamptz, reveal boolean)
returns void language plpgsql volatile security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  update private.pred_state set lock_at = coalesce(lock, lock_at), revealed = coalesce(reveal, revealed);
end $$;

-- ── Grants ──────────────────────────────────────────────────────────────────────────────────────────────────────
revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.claim_nick(text, text), public.trivia_start(text, text), public.trivia_answer(uuid, int, int),
  public.trivia_fifty(uuid, int), public.trivia_top(int), public.trivia_result(uuid), public.pred_state(), public.pred_stats(),
  public.pred_pick(text, text, uuid, text), public.pred_mine(text, text), public.pred_board(int),
  public.admin_overview(), public.admin_players(text), public.admin_delete_player(text),
  public.admin_save_question(uuid, int, text, text, jsonb, boolean), public.admin_delete_question(uuid),
  public.admin_set_answer(uuid, text), public.admin_set_state(timestamptz, boolean) from public, anon, authenticated;
grant execute on function public.claim_nick(text, text), public.trivia_start(text, text), public.trivia_answer(uuid, int, int),
  public.trivia_fifty(uuid, int), public.trivia_top(int), public.trivia_result(uuid), public.pred_state(), public.pred_stats(),
  public.pred_pick(text, text, uuid, text), public.pred_mine(text, text), public.pred_board(int) to anon, authenticated;
grant execute on function public.admin_overview(), public.admin_players(text), public.admin_delete_player(text),
  public.admin_save_question(uuid, int, text, text, jsonb, boolean), public.admin_delete_question(uuid),
  public.admin_set_answer(uuid, text), public.admin_set_state(timestamptz, boolean) to authenticated;

-- Predictions close at midnight in Turkey on release day (18 December 2026); the panel can move this.
insert into private.pred_state (lock_at) values ('2026-12-17 21:00:00+00') on conflict do nothing;
