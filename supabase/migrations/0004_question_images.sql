-- KEHANET, part 4: an optional photo on any question (trivia and prediction). Images live in the public "site"
-- storage bucket, under trivia/ and questions/. Safe to run once on a database with parts 1–3.

alter table private.trivia add column if not exists image text
  check (image is null or image ~ '^trivia/[A-Za-z0-9._-]{1,80}$');
alter table public.pred_questions add column if not exists image text
  check (image is null or image ~ '^questions/[A-Za-z0-9._-]{1,80}$');

-- Questions now carry their image path ("img") to the browser.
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
    'n', r.answered, 'diff', q.diff, 'tr', q.q_tr, 'en', q.q_en, 'img', q.image,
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
    'n', r.idx, 'total', cardinality(r.qids), 'diff', q.diff, 'tr', q.q_tr, 'en', q.q_en, 'img', q.image,
    'opts_tr', (select jsonb_agg(q.opts_tr[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)),
    'opts_en', (select jsonb_agg(q.opts_en[o + 1] order by i) from unnest(ord) with ordinality as u(o, i)));
end $$;

-- ── Panel ───────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.admin_overview()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return jsonb_build_object(
    'state', (select to_jsonb(s) - 'id' from private.pred_state s),
    'questions', (select coalesce(jsonb_agg(jsonb_build_object('id', q.id, 'position', q.position, 'q_tr', q.q_tr, 'q_en', q.q_en,
        'options', q.options, 'active', q.active, 'answer', a.option_id, 'image', q.image,
        'counts', (select coalesce(jsonb_object_agg(option_id, c), '{}') from (select option_id, count(*) c from private.predictions p where p.question_id = q.id group by 1) x))
        order by q.position), '[]') from public.pred_questions q left join private.pred_answers a on a.question_id = q.id),
    'players', (select count(*) from private.players),
    'trivia', (select count(*) from private.trivia where active));
end $$;

drop function if exists public.admin_save_question(uuid, int, text, text, jsonb, boolean);
create or replace function public.admin_save_question(qid uuid, pos int, tr text, en text, opts jsonb, is_active boolean, img text default null)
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
  if img is not null and img !~ '^questions/[A-Za-z0-9._-]{1,80}$' then raise exception 'image' using errcode = 'P0001'; end if;
  if qid is null then
    insert into public.pred_questions (position, q_tr, q_en, options, active, image)
      values (coalesce(pos, 0), tr, en, opts, coalesce(is_active, true), img) returning id into id_out;
  else
    update public.pred_questions set position = coalesce(pos, position), q_tr = tr, q_en = en, options = opts,
           active = coalesce(is_active, active), image = img where id = qid returning id into id_out;
    delete from private.predictions p where p.question_id = qid and not exists (select 1 from jsonb_array_elements(opts) o where o->>'id' = p.option_id);
    delete from private.pred_answers a where a.question_id = qid and not exists (select 1 from jsonb_array_elements(opts) o where o->>'id' = a.option_id);
  end if;
  return id_out;
end $$;

create or replace function public.admin_trivia_list()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', t.id, 'diff', t.diff, 'q_tr', t.q_tr, 'q_en', t.q_en, 'opts_tr', t.opts_tr,
            'opts_en', t.opts_en, 'answer', t.answer, 'active', t.active, 'asked', t.asked_n, 'right', t.right_n, 'image', t.image) order by t.id), '[]')
          from private.trivia t);
end $$;

drop function if exists public.admin_trivia_save(int, int, text, text, text[], text[], int, boolean);
create or replace function public.admin_trivia_save(qid int, d int, tr text, en text, otr text[], oen text[], ans int, is_active boolean, img text default null)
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
  if qid is null then
    insert into private.trivia (diff, q_tr, q_en, opts_tr, opts_en, answer, active, image)
      values (d, btrim(tr), btrim(en), otr, oen, ans, coalesce(is_active, true), img) returning id into id_out;
  else
    update private.trivia set diff = d, q_tr = btrim(tr), q_en = btrim(en), opts_tr = otr, opts_en = oen, answer = ans,
           active = coalesce(is_active, active), image = img where id = qid returning id into id_out;
    if id_out is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  end if;
  return id_out;
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.admin_save_question(uuid, int, text, text, jsonb, boolean, text),
  public.admin_trivia_save(int, int, text, text, text[], text[], int, boolean, text) from public, anon, authenticated;
grant execute on function public.admin_save_question(uuid, int, text, text, jsonb, boolean, text),
  public.admin_trivia_save(int, int, text, text, text[], text[], int, boolean, text) to authenticated;
