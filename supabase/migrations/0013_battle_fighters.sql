-- Battle Quiz, rebuilt: two characters face off and the player says which one is stronger, faster, smarter… or who
-- would win outright. Each character has a photo (uploaded in the panel), a title, a few strengths and six ratings
-- from 1 to 100. A round is a pair and one rating; after the answer both rating cards are shown.
-- The old two-option Battle rounds in private.mode_items are left as they are, no longer served.
-- Safe to run more than once.

create table if not exists private.fighters (
  id serial primary key,
  key text not null unique,                 -- stable name, so re-running the content keeps ids
  name_tr text not null,
  name_en text not null,
  title_tr text not null default '',
  title_en text not null default '',
  image text,                               -- path in the "site" bucket, uploaded in the panel
  stats jsonb not null,                     -- power, speed, durability, intellect, combat, energy: 1–100
  traits_tr text[] not null default '{}',
  traits_en text[] not null default '{}',
  active boolean not null default true,
  created_at timestamptz not null default now()
);
alter table private.fighters enable row level security;

alter table private.mode_runs add column if not exists rounds jsonb;   -- battle: [{a, b, s, ans}] fighter ids and the rating asked

-- Battle rounds now get 15 seconds: there are two cards to read.
create or replace function private.mode_limit(m text, i int) returns int language sql immutable set search_path = ''
as $$ select case m when 'doomsday' then case when i < 3 then 20 when i < 6 then 15 when i < 9 then 12 else 10 end
                    when 'battle' then 15 end $$;

-- A rating, or for "overall" the sum of all six: who would win one-on-one.
create or replace function private.fighter_val(st jsonb, s text) returns int language sql immutable set search_path = ''
as $$
  select case when s = 'overall'
    then coalesce((st ->> 'power')::int, 0) + coalesce((st ->> 'speed')::int, 0) + coalesce((st ->> 'durability')::int, 0)
       + coalesce((st ->> 'intellect')::int, 0) + coalesce((st ->> 'combat')::int, 0) + coalesce((st ->> 'energy')::int, 0)
    else coalesce((st ->> s)::int, 0) end
$$;

create or replace function private.fighter_card(fid int) returns jsonb language sql stable security definer set search_path = ''
as $$
  select jsonb_build_object('name_tr', name_tr, 'name_en', name_en, 'title_tr', title_tr, 'title_en', title_en,
                            'img', image, 'traits_tr', to_jsonb(traits_tr), 'traits_en', to_jsonb(traits_en))
    from private.fighters where id = fid
$$;

-- Picks cnt rounds: a rating, then a pair whose ratings are clearly apart (no coin flips), favouring characters
-- not seen yet in this match; a pair comes back only when nothing else is left, and never with the same rating.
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
       and abs(private.fighter_val(x.stats, s) - private.fighter_val(y.stats, s)) >= case when s = 'overall' then 25 else 12 end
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

-- ── The round on screen ────────────────────────────────────────────────────────────────────────────────────────
create or replace function private.mode_view(run uuid)
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
declare
  r private.mode_runs;
  t private.trivia;
  it private.mode_items;
  rd jsonb;
  fa jsonb;
  fb jsonb;
begin
  select * into r from private.mode_runs where id = run;
  if r.mode = 'doomsday' then
    select * into t from private.trivia where id = r.items[r.idx + 1];
    return jsonb_build_object('n', r.idx, 'total', cardinality(r.items), 'limit', private.mode_limit(r.mode, r.idx),
      'tr', t.q_tr, 'en', t.q_en,
      'opts_tr', (select jsonb_agg(t.opts_tr[o + 1] order by i) from unnest(r.shown) with ordinality u(o, i)),
      'opts_en', (select jsonb_agg(t.opts_en[o + 1] order by i) from unnest(r.shown) with ordinality u(o, i)));
  end if;
  if r.mode = 'battle' then
    rd := r.rounds -> r.idx;
    fa := private.fighter_card((rd ->> 'a')::int);
    fb := private.fighter_card((rd ->> 'b')::int);
    return jsonb_build_object('n', r.idx, 'total', cardinality(r.items), 'limit', private.mode_limit(r.mode, r.idx),
      'stat', rd ->> 's', 'a', fa, 'b', fb,
      'opts_tr', jsonb_build_array(fa ->> 'name_tr', fb ->> 'name_tr'), 'opts_en', jsonb_build_array(fa ->> 'name_en', fb ->> 'name_en'));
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

-- Battle cards keep their sides (left, right); the other modes shuffle their options.
create or replace function private.mode_serve(run uuid)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  r private.mode_runs;
  k int;
  ord smallint[];
begin
  select * into r from private.mode_runs where id = run;
  if r.mode = 'battle' then
    ord := '{0,1}';
  else
    k := case when r.mode = 'doomsday' then 4
              else (select jsonb_array_length(data -> 'opts_tr') from private.mode_items where id = r.items[r.idx + 1]) end;
    select array_agg(x::smallint order by random()) into ord from generate_series(0, k - 1) x;
  end if;
  update private.mode_runs set shown = ord, shown_at = now(), clues = 1 where id = run;
  return private.mode_view(run);
end $$;

create or replace function public.mode_start(nick text, secret text, m text, vs uuid default null)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  pid uuid;
  its int[];
  rds jsonb;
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
    -- A challenge replays the same pairs and ratings; matches from before this change cannot be replayed.
    select x.items, x.rounds, jsonb_build_object('nick', p.nickname, 'score', x.score) into its, rds, rival
      from private.mode_runs x join private.players p on p.id = x.player_id
     where x.id = mode_start.vs and x.mode = 'battle' and x.ended and x.rounds is not null;
    if its is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  elsif m = 'doomsday' then
    -- Ten at random, then ordered from the most often answered right to the least: the challenge gets harder.
    select array_agg(id order by ease desc) into its from (
      select id, (right_n + 1)::numeric / (asked_n + 2) as ease from private.trivia where active order by random() limit 10) x;
  elsif m = 'battle' then
    rds := private.battle_rounds(private.mode_total(m));
    select array_agg((e ->> 'a')::int order by i) into its from jsonb_array_elements(rds) with ordinality t(e, i);
  else
    select array_agg(id) into its from (
      select id from private.mode_items where mode = m and active order by random() limit private.mode_total(m)) x;
  end if;
  if its is null or cardinality(its) < private.mode_total(m) then raise exception 'empty' using errcode = 'P0001'; end if;
  insert into private.mode_runs (player_id, mode, items, rounds, vs) values (pid, m, its, rds, vs) returning id into run;
  q := private.mode_serve(run);
  perform private.bump(m || '_games');
  return jsonb_build_object('run', run, 'q', q, 'vs', rival,
    'best', (select b.best from private.mode_best b where b.player_id = pid and b.mode = m));
end $$;

-- A Battle answer also brings back both characters' six ratings, to show on the cards.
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
  reveal jsonb;
  rd jsonb;
begin
  select * into r from private.mode_runs where id = run for update;
  if not found or r.ended or r.idx <> n or r.shown_at is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  lim := private.mode_limit(r.mode, r.idx);
  elapsed := extract(epoch from now() - r.shown_at);
  if r.mode = 'doomsday' then select answer into ans from private.trivia where id = r.items[r.idx + 1];
  elsif r.mode = 'battle' then
    rd := r.rounds -> r.idx;
    ans := (rd ->> 'ans')::smallint;
    reveal := jsonb_build_object('stat', rd ->> 's',
      'a', (select stats from private.fighters where id = (rd ->> 'a')::int),
      'b', (select stats from private.fighters where id = (rd ->> 'b')::int));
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
  elsif r.mode = 'mystery' then
    update private.mode_items set asked_n = asked_n + 1, right_n = right_n + (case when hit then 1 else 0 end) where id = r.items[r.idx + 1];
  end if;
  update private.mode_runs set
    score = score + gained, correct = correct + (case when hit then 1 else 0 end),
    streak = case when hit then streak + 1 else 0 end,
    best_streak = greatest(best_streak, case when hit then streak + 1 else 0 end),
    secs = secs + least(elapsed, coalesce(lim, 300)), idx = idx + 1, shown_at = null
   where id = run returning * into r;
  if r.idx >= cardinality(r.items) then
    return jsonb_build_object('correct', hit, 'gained', gained, 'right', right_at, 'score', r.score, 'streak', r.streak, 'reveal', reveal,
                              'done', true, 'result', private.mode_finish(run));
  end if;
  return jsonb_build_object('correct', hit, 'gained', gained, 'right', right_at, 'score', r.score, 'streak', r.streak, 'reveal', reveal,
                            'done', false, 'next', private.mode_serve(run));
end $$;

-- ── Panel ──────────────────────────────────────────────────────────────────────────────────────────────────────
create or replace function public.admin_fighters()
returns jsonb language plpgsql stable security definer set search_path = ''
as $$
begin
  perform private.must_admin();
  return (select coalesce(jsonb_agg(jsonb_build_object('id', id, 'name_tr', name_tr, 'name_en', name_en, 'title_tr', title_tr, 'title_en', title_en,
            'image', image, 'stats', stats, 'traits_tr', to_jsonb(traits_tr), 'traits_en', to_jsonb(traits_en), 'active', active) order by name_tr), '[]')
            from private.fighters);
end $$;

-- Saves one character (a new one when fid is null): names in both languages, six ratings from 1 to 100,
-- up to four strengths per language and an optional photo path. Returns the photo path it replaced, if any.
create or replace function public.admin_fighter_save(fid int, d jsonb, is_active boolean)
returns jsonb language plpgsql volatile security definer set search_path = ''
as $$
declare
  k text;
  st jsonb := '{}';
  v int;
  tr text[];
  en text[];
  old text;
  id_out int;
begin
  perform private.must_admin();
  if jsonb_typeof(d) <> 'object' then raise exception 'invalid' using errcode = 'P0001'; end if;
  foreach k in array array['name_tr', 'name_en'] loop
    if coalesce(btrim(d ->> k), '') = '' or length(d ->> k) > 60 then raise exception 'fighter' using errcode = 'P0001'; end if;
  end loop;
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
  if fid is null then
    insert into private.fighters (key, name_tr, name_en, title_tr, title_en, image, stats, traits_tr, traits_en, active)
    values ('admin-' || gen_random_uuid(), btrim(d ->> 'name_tr'), btrim(d ->> 'name_en'), coalesce(btrim(d ->> 'title_tr'), ''),
            coalesce(btrim(d ->> 'title_en'), ''), d ->> 'image', st, tr, en, coalesce(is_active, true))
    returning id into id_out;
  else
    select image into old from private.fighters where id = fid;
    update private.fighters set name_tr = btrim(d ->> 'name_tr'), name_en = btrim(d ->> 'name_en'),
           title_tr = coalesce(btrim(d ->> 'title_tr'), ''), title_en = coalesce(btrim(d ->> 'title_en'), ''),
           image = d ->> 'image', stats = st, traits_tr = tr, traits_en = en, active = coalesce(is_active, active)
     where id = fid returning id into id_out;
    if id_out is null then raise exception 'invalid' using errcode = 'P0001'; end if;
  end if;
  return jsonb_build_object('id', id_out, 'replaced', case when old is distinct from (d ->> 'image') then old end);
end $$;

revoke all on all functions in schema private from public, anon, authenticated;
revoke all on function public.admin_fighters(), public.admin_fighter_save(int, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.admin_fighters(), public.admin_fighter_save(int, jsonb, boolean) to authenticated;
grant execute on function public.mode_start(text, text, text, uuid), public.mode_answer(uuid, int, int) to anon, authenticated;
