-- Battle Quiz fixes.
-- 1. "Who wins one-on-one?" read the sum of the six ratings whenever a character had no overall level, and a save from
--    the panel could leave that level empty (a missing rating slipped past the check). Hawkeye "beat" Iron Man that way.
--    Now: the overall question only uses the overall level, a pair without one is never asked, and the panel refuses a
--    save with any rating missing.
-- 2. Black Widow, Hawkeye and Deadpool still held the old 0–100 ratings (only their energy, once 0, had been nudged so
--    the panel would save); they move to the power-grid scale like everyone else. Names, strengths and photos stay.
-- 3. Any character still without an overall level gets the planned one. Safe to run more than once.

create or replace function private.fighter_val(st jsonb, s text) returns int language sql immutable set search_path = ''
as $$ select case when s = 'overall' then (st ->> 'tier')::int else (st ->> s)::int end $$;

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
  foreach k in array array['power', 'speed', 'durability', 'intellect', 'combat', 'energy', 'tier'] loop
    if jsonb_typeof(d -> 'stats' -> k) is distinct from 'number' then raise exception 'fighter' using errcode = 'P0001'; end if;
    v := (d -> 'stats' ->> k)::numeric::int;
    if v is null or v < 1 or v > 100 then raise exception 'fighter' using errcode = 'P0001'; end if;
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



update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 25, "intellect": 40, "combat": 85, "energy": 25, "tier": 25}'::jsonb where key = 'black-widow';
update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 25, "intellect": 40, "combat": 70, "energy": 10, "tier": 25}'::jsonb where key = 'hawkeye';
update private.fighters set stats = '{"power": 40, "speed": 25, "durability": 85, "intellect": 25, "combat": 85, "energy": 10, "tier": 55}'::jsonb where key = 'deadpool';

update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'thor' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'hulk' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'iron-man' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'steve-rogers' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'sam-wilson' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 25) where key = 'black-widow' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 25) where key = 'hawkeye' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'doctor-strange' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 100) where key = 'scarlet-witch' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'vision' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'spider-man' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'black-panther' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 25) where key = 'shuri' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'captain-marvel' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'ant-man' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'loki' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'thanos' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'doctor-doom' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'winter-soldier' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'shang-chi' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'wolverine' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'deadpool' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'mister-fantastic' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'invisible-woman' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'human-torch' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'the-thing' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'magneto' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'professor-x' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'cyclops' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'storm' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 25) where key = 'yelena' and jsonb_typeof(stats -> 'tier') is distinct from 'number';
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'ms-marvel' and jsonb_typeof(stats -> 'tier') is distinct from 'number';

revoke all on all functions in schema private from public, anon, authenticated;
