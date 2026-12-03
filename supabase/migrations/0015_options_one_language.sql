-- Answer options no longer need both a Turkish and an English text: one is enough, and the missing language
-- is filled with the other when the panel saves (so the game never shows an empty button).
-- Applies to prediction options, Survival/Doomsday pool options, Multiverse Mystery answers and Battle character names.
-- Question texts and clues still need both languages. Safe to run more than once.

-- One option pair: each side falls back to the other.
create or replace function private.fill_lang(a text, b text) returns text language sql immutable set search_path = ''
as $$ select coalesce(nullif(btrim(a), ''), nullif(btrim(b), '')) $$;

create or replace function public.admin_save_question(qid uuid, pos int, tr text, en text, opts jsonb, is_active boolean, img text default null)
returns uuid language plpgsql volatile security definer set search_path = ''
as $$
declare id_out uuid;
begin
  perform private.must_admin();
  if coalesce(btrim(tr), '') = '' or coalesce(btrim(en), '') = '' then raise exception 'text' using errcode = 'P0001'; end if;
  if jsonb_typeof(opts) <> 'array' or jsonb_array_length(opts) not between 2 and 8
     or exists (select 1 from jsonb_array_elements(opts) o where coalesce(o->>'id', '') !~ '^[a-z0-9]{1,8}$' or private.fill_lang(o->>'tr', o->>'en') is null)
     or (select count(distinct o->>'id') from jsonb_array_elements(opts) o) <> jsonb_array_length(opts) then
    raise exception 'options' using errcode = 'P0001';
  end if;
  opts := (select jsonb_agg(jsonb_build_object('id', o->>'id', 'tr', private.fill_lang(o->>'tr', o->>'en'), 'en', private.fill_lang(o->>'en', o->>'tr')) order by i)
             from jsonb_array_elements(opts) with ordinality t(o, i));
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

create or replace function public.admin_trivia_save(qid int, d int, tr text, en text, otr text[], oen text[], ans int, is_active boolean,
  img text default null, cat text default null, ftr text default null, fen text default null)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare id_out int;
begin
  perform private.must_admin();
  if d not between 1 and 3 or ans not between 0 and 3 or coalesce(btrim(tr), '') = '' or coalesce(btrim(en), '') = ''
     or cardinality(otr) <> 4 or cardinality(oen) <> 4
     or exists (select 1 from generate_series(1, 4) i where private.fill_lang(otr[i], oen[i]) is null) then
    raise exception 'trivia' using errcode = 'P0001';
  end if;
  select array_agg(private.fill_lang(otr[i], oen[i]) order by i), array_agg(private.fill_lang(oen[i], otr[i]) order by i)
    into otr, oen from generate_series(1, 4) i;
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

create or replace function public.admin_mode_item_save(iid int, m text, d jsonb, ans int, is_active boolean)
returns int language plpgsql volatile security definer set search_path = ''
as $$
declare
  n int;
  k text;
  otr jsonb;
  oen jsonb;
  id_out int;
begin
  perform private.must_admin();
  if m not in ('mystery', 'battle') or jsonb_typeof(d) <> 'object' then raise exception 'invalid' using errcode = 'P0001'; end if;
  n := case m when 'mystery' then 4 else 2 end;
  -- Clues: both languages. Options: one language is enough.
  if m = 'mystery' then
    foreach k in array array['clues_tr', 'clues_en'] loop
      if jsonb_typeof(d -> k) <> 'array' or jsonb_array_length(d -> k) <> 4
         or exists (select 1 from jsonb_array_elements(d -> k) e where jsonb_typeof(e) <> 'string' or btrim(e #>> '{}') = '' or length(e #>> '{}') > 300) then
        raise exception 'item' using errcode = 'P0001';
      end if;
    end loop;
  end if;
  foreach k in array array['opts_tr', 'opts_en'] loop
    if jsonb_typeof(d -> k) <> 'array' or jsonb_array_length(d -> k) <> n
       or exists (select 1 from jsonb_array_elements(d -> k) e where jsonb_typeof(e) <> 'string' or length(e #>> '{}') > 300) then
      raise exception 'item' using errcode = 'P0001';
    end if;
  end loop;
  if exists (select 1 from generate_series(0, n - 1) i where private.fill_lang(d -> 'opts_tr' ->> i, d -> 'opts_en' ->> i) is null) then
    raise exception 'item' using errcode = 'P0001';
  end if;
  select jsonb_agg(private.fill_lang(d -> 'opts_tr' ->> i, d -> 'opts_en' ->> i) order by i),
         jsonb_agg(private.fill_lang(d -> 'opts_en' ->> i, d -> 'opts_tr' ->> i) order by i)
    into otr, oen from generate_series(0, n - 1) i;
  if m = 'mystery' and coalesce(d ->> 'kind', '') not in ('char', 'film', 'event', 'place') then raise exception 'item' using errcode = 'P0001'; end if;
  if m = 'battle' and (coalesce(btrim(d ->> 'q_tr'), '') = '' or coalesce(btrim(d ->> 'q_en'), '') = '') then raise exception 'item' using errcode = 'P0001'; end if;
  if ans is null or ans < 0 or ans >= n then raise exception 'item' using errcode = 'P0001'; end if;
  d := case when m = 'mystery' then jsonb_build_object('kind', d -> 'kind', 'clues_tr', d -> 'clues_tr', 'clues_en', d -> 'clues_en', 'opts_tr', otr, 'opts_en', oen)
            else jsonb_build_object('q_tr', d -> 'q_tr', 'q_en', d -> 'q_en', 'opts_tr', otr, 'opts_en', oen) end;
  if iid is null then
    insert into private.mode_items (key, mode, data, answer, active) values ('admin-' || gen_random_uuid(), m, d, ans, coalesce(is_active, true)) returning id into id_out;
  else
    update private.mode_items set data = d, answer = ans, active = coalesce(is_active, active) where id = iid and mode = m returning id into id_out;
    if id_out is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  end if;
  return id_out;
end $$;

-- Battle characters: one name is enough too.
create or replace function public.admin_fighter_save(fid int, d jsonb, is_active boolean)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  k text;
  st jsonb := '{}';
  v int;
  tr text[];
  en text[];
  ntr text;
  nen text;
  old text;
  id_out int;
begin
  perform private.must_admin();
  if jsonb_typeof(d) <> 'object' then raise exception 'invalid' using errcode = 'P0001'; end if;
  ntr := private.fill_lang(d ->> 'name_tr', d ->> 'name_en');
  nen := private.fill_lang(d ->> 'name_en', d ->> 'name_tr');
  if ntr is null or length(ntr) > 60 or length(nen) > 60 then raise exception 'fighter' using errcode = 'P0001'; end if;
  if length(coalesce(d ->> 'title_tr', '')) > 80 or length(coalesce(d ->> 'title_en', '')) > 80 then raise exception 'fighter' using errcode = 'P0001'; end if;
  foreach k in array array['power', 'speed', 'durability', 'intellect', 'combat', 'energy'] loop
    if jsonb_typeof(d -> 'stats' -> k) <> 'number' then raise exception 'fighter' using errcode = 'P0001'; end if;
    v := (d -> 'stats' ->> k)::numeric::int;
    if v < 1 or v > 100 then raise exception 'fighter' using errcode = 'P0001'; end if;
    st := st || jsonb_build_object(k, v);
  end loop;
  select coalesce(array_agg(btrim(e) order by i), '{}') into tr
    from jsonb_array_elements_text(coalesce(d -> 'traits_tr', '[]')) with ordinality t(e, i) where btrim(e) <> '';
  select coalesce(array_agg(btrim(e) order by i), '{}') into en
    from jsonb_array_elements_text(coalesce(d -> 'traits_en', '[]')) with ordinality t(e, i) where btrim(e) <> '';
  if cardinality(tr) > 4 or cardinality(en) > 4
     or exists (select 1 from unnest(tr || en) x where length(x) > 80) then raise exception 'fighter' using errcode = 'P0001'; end if;
  if d ->> 'image' is not null and (d ->> 'image' !~ '^fighters/[A-Za-z0-9._-]+$') then raise exception 'fighter' using errcode = 'P0001'; end if;
  -- Title and strengths written in one language only show in both.
  if cardinality(tr) = 0 then tr := en; end if;
  if cardinality(en) = 0 then en := tr; end if;
  d := d || jsonb_build_object('title_tr', coalesce(private.fill_lang(d ->> 'title_tr', d ->> 'title_en'), ''),
                               'title_en', coalesce(private.fill_lang(d ->> 'title_en', d ->> 'title_tr'), ''));
  if fid is null then
    insert into private.fighters (key, name_tr, name_en, title_tr, title_en, image, stats, traits_tr, traits_en, active)
    values ('admin-' || gen_random_uuid(), ntr, nen, coalesce(btrim(d ->> 'title_tr'), ''),
            coalesce(btrim(d ->> 'title_en'), ''), d ->> 'image', st, tr, en, coalesce(is_active, true))
    returning id into id_out;
  else
    select image into old from private.fighters where id = fid;
    update private.fighters set name_tr = ntr, name_en = nen,
           title_tr = coalesce(btrim(d ->> 'title_tr'), ''), title_en = coalesce(btrim(d ->> 'title_en'), ''),
           image = d ->> 'image', stats = st, traits_tr = tr, traits_en = en, active = coalesce(is_active, active)
     where id = fid returning id into id_out;
    if id_out is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  end if;
  return jsonb_build_object('id', id_out, 'replaced', case when old is distinct from (d ->> 'image') then old end);
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
