-- KEHANET, part 6: game feel. Categories on questions; a combo multiplier in Endless mode; the right answer's fact
-- after every answer; a player profile. Safe to run once on a database with parts 1–5.

-- Serving a question now includes its category.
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
    'n', r.answered, 'diff', q.diff, 'cat', q.category, 'tr', q.q_tr, 'en', q.q_en, 'img', q.image,
    'combo', 1 + least(r.answered / 5, 4) * 0.25,
    'opts_tr', (select jsonb_agg(q.opts_tr[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)),
    'opts_en', (select jsonb_agg(q.opts_en[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)));
end $$;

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
    'n', r.idx, 'total', cardinality(r.qids), 'diff', q.diff, 'cat', q.category, 'tr', q.q_tr, 'en', q.q_en, 'img', q.image,
    'opts_tr', (select jsonb_agg(q.opts_tr[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)),
    'opts_en', (select jsonb_agg(q.opts_en[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)));
end $$;

-- Endless: every 5 right answers in a row raise the multiplier by 0.25 (up to ×2). The fact comes back with the answer.
create or replace function public.trivia_answer(run uuid, n int, choice int)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.trivia_runs;
  q private.trivia;
  elapsed numeric;
  correct boolean;
  gained int := 0;
  mult numeric;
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
  mult := 1 + least(r.answered / 5, 4) * 0.25;
  update private.trivia set asked_n = asked_n + 1, right_n = right_n + (case when correct then 1 else 0 end) where id = q.id;
  if correct then
    gained := round((q.diff * 100 + greatest(0, least(15, ceil(15 - elapsed)))::int * 10) * mult)::int;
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
  return jsonb_build_object('correct', correct, 'gained', gained, 'score', r.score + gained, 'right', right_at, 'combo', mult,
                            'fact_tr', q.fact_tr, 'fact_en', q.fact_en, 'next', nxt, 'done', nxt is null, 'rank', rank);
end $$;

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
    return jsonb_build_object('correct', correct, 'gained', gained, 'right', right_at, 'fact_tr', q.fact_tr, 'fact_en', q.fact_en,
                              'done', true, 'result', private.daily_finish(run));
  end if;
  return jsonb_build_object('correct', correct, 'gained', gained, 'right', right_at, 'fact_tr', q.fact_tr, 'fact_en', q.fact_en,
                            'done', false, 'score', r.score, 'pattern', r.pattern, 'next', private.daily_serve(run));
end $$;

-- The player's own card: bests, streak, the last two weeks of daily results, predictions.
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
    'pred_total', (select count(*) from public.pred_questions where active));
end $$;

-- ── Panel: categories and facts on trivia questions ─────────────────────────────────────────────────────────────
create or replace function public.admin_trivia_list()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'diff', t.diff, 'q_tr', t.q_tr, 'q_en', t.q_en, 'opts_tr', t.opts_tr,
            'opts_en', t.opts_en, 'answer', t.answer, 'active', t.active, 'asked', t.asked_n, 'right', t.right_n, 'image', t.image,
            'category', t.category, 'fact_tr', t.fact_tr, 'fact_en', t.fact_en) order by t.id), '[]')
          from private.trivia t);
end $$;

drop function if exists public.admin_trivia_save(int, int, text, text, text[], text[], int, boolean, text);
create or replace function public.admin_trivia_save(qid int, d int, tr text, en text, otr text[], oen text[], ans int, is_active boolean,
  img text default null, cat text default null, ftr text default null, fen text default null)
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
  if img is not null and img !~ '^trivia/[A-Za-z0-9._-]{1,80}$' then raise exception 'image' using errcode = 'P0001'; end if;
  if cat is not null and cat not in ('film', 'hero', 'villain', 'world', 'doomsday') then raise exception 'category' using errcode = 'P0001'; end if;
  if qid is null then
    insert into private.trivia (diff, q_tr, q_en, opts_tr, opts_en, answer, active, image, category, fact_tr, fact_en)
      values (d, btrim(tr), btrim(en), otr, oen, ans, coalesce(is_active, true), img, cat, nullif(btrim(ftr), ''), nullif(btrim(fen), ''))
      returning id into id_out;
  else
    update private.trivia set diff = d, q_tr = btrim(tr), q_en = btrim(en), opts_tr = otr, opts_en = oen, answer = ans,
           active = coalesce(is_active, active), image = img, category = cat, fact_tr = nullif(btrim(ftr), ''), fact_en = nullif(btrim(fen), '')
     where id = qid returning id into id_out;
    if id_out is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  end if;
  return id_out;
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.player_profile(text, text),
  public.admin_trivia_save(int, int, text, text, text[], text[], int, boolean, text, text, text, text) from public, anon, authenticated;
grant execute on function public.player_profile(text, text) to anon, authenticated;
grant execute on function public.admin_trivia_save(int, int, text, text, text[], text[], int, boolean, text, text, text, text) to authenticated;
