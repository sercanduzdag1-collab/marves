-- Battle Quiz, re-rated. Every rating now sits on Marvel's power-grid scale (1–7 stored as 10, 25, … 100, one step
-- = 15 points), with the films taking precedence over the comics, and characters gain a curated "overall" level (tier)
-- that answers "who wins one-on-one?" instead of the sum of the six ratings. An overall question is only asked when two
-- characters are at least two steps apart, so it is never a coin flip.
-- Panel edits are kept: ratings and strengths are only replaced while they still hold the original values; a character
-- whose ratings were edited keeps them and only gains an overall level. Photos are never touched. Safe to run more than once.

create or replace function private.fighter_val(st jsonb, s text) returns int language sql immutable set search_path = ''
as $$
  select case when s = 'overall'
    then coalesce((st ->> 'tier')::int,
         coalesce((st ->> 'power')::int, 0) + coalesce((st ->> 'speed')::int, 0) + coalesce((st ->> 'durability')::int, 0)
       + coalesce((st ->> 'intellect')::int, 0) + coalesce((st ->> 'combat')::int, 0) + coalesce((st ->> 'energy')::int, 0))
    else coalesce((st ->> s)::int, 0) end
$$;

create or replace function private.battle_rounds(cnt int) returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  rounds jsonb := '[]';
  s text;
  a int;
  b int;
  tries int := 0;
begin
  while jsonb_array_length(rounds) < cnt and tries < cnt * 10 loop
    tries := tries + 1;
    s := (array['power', 'speed', 'durability', 'intellect', 'combat', 'energy', 'overall', 'overall'])[1 + floor(random() * 8)::int];
    select x.id, y.id into a, b
      from private.fighters x join private.fighters y on x.id < y.id
     where x.active and y.active
       and abs(private.fighter_val(x.stats, s) - private.fighter_val(y.stats, s)) >= case when s = 'overall' then 30 else 12 end
       and not exists (select 1 from jsonb_array_elements(rounds) e where e ->> 's' = s
                        and least((e ->> 'a')::int, (e ->> 'b')::int) = x.id and greatest((e ->> 'a')::int, (e ->> 'b')::int) = y.id)
     order by (select count(*) from jsonb_array_elements(rounds) e
                where least((e ->> 'a')::int, (e ->> 'b')::int) = x.id and greatest((e ->> 'a')::int, (e ->> 'b')::int) = y.id),
              (select count(*) from jsonb_array_elements(rounds) e where (e ->> 'a')::int in (x.id, y.id) or (e ->> 'b')::int in (x.id, y.id)),
              random()
     limit 1;
    if a is null then continue; end if;
    if random() < 0.5 then select b, a into a, b; end if;
    rounds := rounds || jsonb_build_array(jsonb_build_object('a', a, 'b', b, 's', s,
      'ans', case when (select private.fighter_val(stats, s) from private.fighters where id = a)
                     > (select private.fighter_val(stats, s) from private.fighters where id = b) then 0 else 1 end));
    a := null; b := null;
  end loop;
  return rounds;
end $$;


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


-- thor
update private.fighters set stats = '{"power": 100, "speed": 70, "durability": 85, "intellect": 40, "combat": 70, "energy": 85, "tier": 85}'::jsonb where key = 'thor' and stats = '{"power": 92, "speed": 80, "durability": 92, "intellect": 55, "combat": 85, "energy": 95}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'thor' and not stats ? 'tier';
update private.fighters set traits_tr = array['Yıldırım çağırır', 'Stormbreaker ile uçar', '1.500 yıllık savaşçı']::text[], traits_en = array['Summons lightning', 'Flies with Stormbreaker', 'A warrior of 1,500 years']::text[] where key = 'thor' and traits_tr = array['Yıldırım çağırır', 'Stormbreaker ile uçar', 'Binlerce yıllık savaşçı']::text[] and traits_en = array['Summons lightning', 'Flies with Stormbreaker', 'A warrior for millennia']::text[];
-- hulk
update private.fighters set stats = '{"power": 100, "speed": 40, "durability": 100, "intellect": 25, "combat": 55, "energy": 10, "tier": 70}'::jsonb where key = 'hulk' and stats = '{"power": 98, "speed": 55, "durability": 97, "intellect": 45, "combat": 60, "energy": 10}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'hulk' and not stats ? 'tier';
-- iron-man
update private.fighters set stats = '{"power": 70, "speed": 70, "durability": 70, "intellect": 85, "combat": 55, "energy": 85, "tier": 70}'::jsonb where key = 'iron-man' and stats = '{"power": 65, "speed": 75, "durability": 70, "intellect": 98, "combat": 60, "energy": 80}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'iron-man' and not stats ? 'tier';
update private.fighters set traits_tr = array['Nanoteknoloji zırh', 'Repulsor ve füze sistemleri', 'F.R.I.D.A.Y. yapay zekâsı']::text[], traits_en = array['Nanotech armour', 'Repulsors and missiles', 'The F.R.I.D.A.Y. AI']::text[] where key = 'iron-man' and traits_tr = array['Nano zırh', 'Repulsor ve füze sistemleri', 'Yapay zekâ destekli']::text[] and traits_en = array['Nanotech armour', 'Repulsors and missiles', 'Backed by an AI']::text[];
-- steve-rogers
update private.fighters set stats = '{"power": 40, "speed": 25, "durability": 40, "intellect": 40, "combat": 85, "energy": 10, "tier": 40}'::jsonb where key = 'steve-rogers' and stats = '{"power": 45, "speed": 40, "durability": 45, "intellect": 70, "combat": 92, "energy": 5}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'steve-rogers' and not stats ? 'tier';
-- sam-wilson
update private.fighters set stats = '{"power": 25, "speed": 40, "durability": 40, "intellect": 40, "combat": 70, "energy": 10, "tier": 40}'::jsonb where key = 'sam-wilson' and stats = '{"power": 35, "speed": 70, "durability": 40, "intellect": 65, "combat": 80, "energy": 15}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'sam-wilson' and not stats ? 'tier';
-- black-widow
update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 25, "intellect": 40, "combat": 85, "energy": 25, "tier": 25}'::jsonb where key = 'black-widow' and stats = '{"power": 20, "speed": 35, "durability": 25, "intellect": 80, "combat": 90, "energy": 0}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 25) where key = 'black-widow' and not stats ? 'tier';
-- hawkeye
update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 25, "intellect": 40, "combat": 70, "energy": 10, "tier": 25}'::jsonb where key = 'hawkeye' and stats = '{"power": 20, "speed": 30, "durability": 25, "intellect": 70, "combat": 85, "energy": 0}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 25) where key = 'hawkeye' and not stats ? 'tier';
-- doctor-strange
update private.fighters set stats = '{"power": 25, "speed": 40, "durability": 40, "intellect": 70, "combat": 40, "energy": 100, "tier": 85}'::jsonb where key = 'doctor-strange' and stats = '{"power": 25, "speed": 50, "durability": 40, "intellect": 92, "combat": 60, "energy": 95}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'doctor-strange' and not stats ? 'tier';
update private.fighters set traits_tr = array['Portal ve ayna boyutu açar', 'Levitasyon Pelerini ile uçar', 'Mistik kalkanlar ve zincirler']::text[], traits_en = array['Opens portals and the Mirror Dimension', 'Flies with the Cloak of Levitation', 'Mystic shields and bonds']::text[] where key = 'doctor-strange' and traits_tr = array['Portal açar', 'Zamanı büker', 'Mistik kalkanlar']::text[] and traits_en = array['Opens portals', 'Bends time', 'Mystic shields']::text[];
-- scarlet-witch
update private.fighters set stats = '{"power": 25, "speed": 40, "durability": 40, "intellect": 40, "combat": 25, "energy": 100, "tier": 100}'::jsonb where key = 'scarlet-witch' and stats = '{"power": 30, "speed": 45, "durability": 45, "intellect": 70, "combat": 40, "energy": 99}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 100) where key = 'scarlet-witch' and not stats ? 'tier';
-- vision
update private.fighters set stats = '{"power": 70, "speed": 70, "durability": 85, "intellect": 70, "combat": 55, "energy": 70, "tier": 70}'::jsonb where key = 'vision' and stats = '{"power": 80, "speed": 75, "durability": 85, "intellect": 90, "combat": 65, "energy": 85}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'vision' and not stats ? 'tier';
update private.fighters set traits_tr = array['Yoğunluğunu değiştirir', 'Duvarlardan geçer', 'Alnındaki taştan enerji ışını']::text[], traits_en = array['Changes his density', 'Phases through walls', 'Energy beam from his forehead stone']::text[] where key = 'vision' and traits_tr = array['Yoğunluğunu değiştirir', 'Duvarlardan geçer', 'Enerji ışını']::text[] and traits_en = array['Changes his density', 'Phases through walls', 'Energy beam']::text[];
-- spider-man
update private.fighters set stats = '{"power": 55, "speed": 40, "durability": 40, "intellect": 55, "combat": 55, "energy": 10, "tier": 55}'::jsonb where key = 'spider-man' and stats = '{"power": 70, "speed": 75, "durability": 60, "intellect": 88, "combat": 75, "energy": 10}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'spider-man' and not stats ? 'tier';
-- black-panther
update private.fighters set stats = '{"power": 40, "speed": 40, "durability": 55, "intellect": 70, "combat": 70, "energy": 25, "tier": 55}'::jsonb where key = 'black-panther' and stats = '{"power": 45, "speed": 50, "durability": 60, "intellect": 85, "combat": 92, "energy": 30}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'black-panther' and not stats ? 'tier';
-- shuri
update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 25, "intellect": 85, "combat": 40, "energy": 40, "tier": 25}'::jsonb where key = 'shuri' and stats = '{"power": 20, "speed": 35, "durability": 35, "intellect": 99, "combat": 60, "energy": 35}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 25) where key = 'shuri' and not stats ? 'tier';
-- captain-marvel
update private.fighters set stats = '{"power": 85, "speed": 85, "durability": 85, "intellect": 40, "combat": 55, "energy": 85, "tier": 85}'::jsonb where key = 'captain-marvel' and stats = '{"power": 88, "speed": 92, "durability": 90, "intellect": 60, "combat": 75, "energy": 97}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'captain-marvel' and not stats ? 'tier';
update private.fighters set traits_tr = array['Foton patlamaları', 'Uzayda ışık hızında uçar', 'Enerjiyi emip geri verir']::text[], traits_en = array['Photon blasts', 'Flies through space at light speed', 'Absorbs and redirects energy']::text[] where key = 'captain-marvel' and traits_tr = array['Foton patlamaları', 'Uzayda uçar', 'Enerji emer']::text[] and traits_en = array['Photon blasts', 'Flies through space', 'Absorbs energy']::text[];
-- ant-man
update private.fighters set stats = '{"power": 40, "speed": 25, "durability": 40, "intellect": 55, "combat": 40, "energy": 10, "tier": 40}'::jsonb where key = 'ant-man' and stats = '{"power": 50, "speed": 45, "durability": 45, "intellect": 65, "combat": 55, "energy": 10}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'ant-man' and not stats ? 'tier';
update private.fighters set traits_tr = array['Küçülür ve devleşir', 'Karıncalara komut verir', 'Eski hırsız, elektrik mühendisi']::text[], traits_en = array['Shrinks and grows', 'Commands ants', 'Former thief, electrical engineer']::text[] where key = 'ant-man' and traits_tr = array['Küçülür ve devleşir', 'Karıncalarla konuşur', 'Usta hırsız']::text[] and traits_en = array['Shrinks and grows', 'Talks to ants', 'Master thief']::text[];
-- loki
update private.fighters set stats = '{"power": 55, "speed": 40, "durability": 55, "intellect": 70, "combat": 55, "energy": 55, "tier": 55}'::jsonb where key = 'loki' and stats = '{"power": 40, "speed": 45, "durability": 55, "intellect": 92, "combat": 70, "energy": 75}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'loki' and not stats ? 'tier';
-- thanos
update private.fighters set stats = '{"power": 100, "speed": 40, "durability": 85, "intellect": 70, "combat": 70, "energy": 10, "tier": 85}'::jsonb where key = 'thanos' and stats = '{"power": 96, "speed": 50, "durability": 95, "intellect": 85, "combat": 85, "energy": 70}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'thanos' and not stats ? 'tier';
update private.fighters set traits_tr = array['Hulk''u çıplak elle yendi', 'Usta stratejist', 'Çift ağızlı kılıç']::text[], traits_en = array['Beat the Hulk bare-handed', 'Master strategist', 'Double-edged sword']::text[] where key = 'thanos' and traits_tr = array['Devasa fiziksel güç', 'Usta stratejist', 'Ordular komuta eder']::text[] and traits_en = array['Immense strength', 'Master strategist', 'Commands armies']::text[];
-- doctor-doom
update private.fighters set stats = '{"power": 55, "speed": 70, "durability": 85, "intellect": 85, "combat": 55, "energy": 85, "tier": 85}'::jsonb where key = 'doctor-doom' and stats = '{"power": 50, "speed": 40, "durability": 70, "intellect": 99, "combat": 70, "energy": 90}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'doctor-doom' and not stats ? 'tier';
-- winter-soldier
update private.fighters set stats = '{"power": 40, "speed": 25, "durability": 40, "intellect": 40, "combat": 85, "energy": 10, "tier": 40}'::jsonb where key = 'winter-soldier' and stats = '{"power": 55, "speed": 45, "durability": 50, "intellect": 60, "combat": 90, "energy": 0}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'winter-soldier' and not stats ? 'tier';
-- shang-chi
update private.fighters set stats = '{"power": 40, "speed": 40, "durability": 40, "intellect": 40, "combat": 100, "energy": 70, "tier": 55}'::jsonb where key = 'shang-chi' and stats = '{"power": 40, "speed": 60, "durability": 45, "intellect": 65, "combat": 98, "energy": 55}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'shang-chi' and not stats ? 'tier';
-- wolverine
update private.fighters set stats = '{"power": 40, "speed": 25, "durability": 85, "intellect": 25, "combat": 100, "energy": 10, "tier": 55}'::jsonb where key = 'wolverine' and stats = '{"power": 50, "speed": 45, "durability": 95, "intellect": 55, "combat": 92, "energy": 0}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'wolverine' and not stats ? 'tier';
update private.fighters set traits_tr = array['Adamantium iskelet ve pençeler', 'Hızla iyileşir', 'Keskin duyular']::text[], traits_en = array['Adamantium skeleton and claws', 'Rapid healing', 'Heightened senses']::text[] where key = 'wolverine' and traits_tr = array['Adamantium pençeler', 'Hızla iyileşir', 'Keskin duyular']::text[] and traits_en = array['Adamantium claws', 'Rapid healing', 'Heightened senses']::text[];
-- deadpool
update private.fighters set stats = '{"power": 40, "speed": 25, "durability": 85, "intellect": 25, "combat": 85, "energy": 10, "tier": 55}'::jsonb where key = 'deadpool' and stats = '{"power": 40, "speed": 50, "durability": 97, "intellect": 50, "combat": 88, "energy": 0}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'deadpool' and not stats ? 'tier';
-- mister-fantastic
update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 55, "intellect": 100, "combat": 25, "energy": 10, "tier": 40}'::jsonb where key = 'mister-fantastic' and stats = '{"power": 35, "speed": 40, "durability": 70, "intellect": 100, "combat": 40, "energy": 10}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'mister-fantastic' and not stats ? 'tier';
-- invisible-woman
update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 85, "intellect": 40, "combat": 40, "energy": 70, "tier": 70}'::jsonb where key = 'invisible-woman' and stats = '{"power": 20, "speed": 35, "durability": 60, "intellect": 75, "combat": 45, "energy": 88}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'invisible-woman' and not stats ? 'tier';
-- human-torch
update private.fighters set stats = '{"power": 25, "speed": 70, "durability": 40, "intellect": 25, "combat": 25, "energy": 85, "tier": 55}'::jsonb where key = 'human-torch' and stats = '{"power": 30, "speed": 85, "durability": 55, "intellect": 50, "combat": 45, "energy": 85}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'human-torch' and not stats ? 'tier';
-- the-thing
update private.fighters set stats = '{"power": 85, "speed": 25, "durability": 85, "intellect": 40, "combat": 55, "energy": 10, "tier": 55}'::jsonb where key = 'the-thing' and stats = '{"power": 88, "speed": 25, "durability": 90, "intellect": 50, "combat": 70, "energy": 0}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'the-thing' and not stats ? 'tier';
-- magneto
update private.fighters set stats = '{"power": 25, "speed": 40, "durability": 85, "intellect": 70, "combat": 55, "energy": 85, "tier": 85}'::jsonb where key = 'magneto' and stats = '{"power": 25, "speed": 45, "durability": 55, "intellect": 88, "combat": 50, "energy": 96}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 85) where key = 'magneto' and not stats ? 'tier';
-- professor-x
update private.fighters set stats = '{"power": 10, "speed": 10, "durability": 10, "intellect": 85, "combat": 25, "energy": 70, "tier": 70}'::jsonb where key = 'professor-x' and stats = '{"power": 10, "speed": 10, "durability": 20, "intellect": 98, "combat": 20, "energy": 90}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'professor-x' and not stats ? 'tier';
update private.fighters set traits_tr = array['Zihin okur ve kontrol eder', 'Cerebro ile herkesi bulur', 'Dâhi bilim insanı']::text[], traits_en = array['Reads and controls minds', 'Finds anyone with Cerebro', 'Genius scientist']::text[] where key = 'professor-x' and traits_tr = array['Zihin okur', 'Cerebro ile herkesi bulur', 'Zihinleri dondurur']::text[] and traits_en = array['Reads minds', 'Finds anyone with Cerebro', 'Freezes minds']::text[];
-- cyclops
update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 25, "intellect": 40, "combat": 55, "energy": 70, "tier": 55}'::jsonb where key = 'cyclops' and stats = '{"power": 25, "speed": 40, "durability": 40, "intellect": 70, "combat": 70, "energy": 85}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 55) where key = 'cyclops' and not stats ? 'tier';
-- storm
update private.fighters set stats = '{"power": 25, "speed": 40, "durability": 25, "intellect": 40, "combat": 55, "energy": 85, "tier": 70}'::jsonb where key = 'storm' and stats = '{"power": 25, "speed": 60, "durability": 40, "intellect": 65, "combat": 55, "energy": 92}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 70) where key = 'storm' and not stats ? 'tier';
-- yelena
update private.fighters set stats = '{"power": 25, "speed": 25, "durability": 25, "intellect": 40, "combat": 85, "energy": 10, "tier": 25}'::jsonb where key = 'yelena' and stats = '{"power": 25, "speed": 40, "durability": 30, "intellect": 65, "combat": 88, "energy": 0}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 25) where key = 'yelena' and not stats ? 'tier';
-- ms-marvel
update private.fighters set stats = '{"power": 40, "speed": 25, "durability": 40, "intellect": 40, "combat": 25, "energy": 55, "tier": 40}'::jsonb where key = 'ms-marvel' and stats = '{"power": 50, "speed": 50, "durability": 55, "intellect": 70, "combat": 45, "energy": 60}'::jsonb;
update private.fighters set stats = stats || jsonb_build_object('tier', 40) where key = 'ms-marvel' and not stats ? 'tier';

revoke all on all functions in schema private from public, anon, authenticated;
