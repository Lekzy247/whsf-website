-- Trust Trail (trust-trail.html): a short before/after test around four MIL missions.
-- No names, emails, ages or device details are stored. Learners join with a class code issued by WHSF staff.
-- Tables are closed to everyone; all access goes through the functions below.
create table if not exists public.trust_trail_groups (
  id uuid primary key default gen_random_uuid(),
  code text not null unique check (code ~ '^[A-HJ-NP-Z2-9]{6}$'),
  label text not null check (char_length(label) between 2 and 120),
  country text not null check (char_length(country) between 2 and 80),
  setting text not null check (setting in ('school', 'youth_group', 'community', 'online')),
  max_learners int not null default 60 check (max_learners between 1 and 500),
  is_practice boolean not null default false,
  active boolean not null default true,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);
create table if not exists public.trust_trail_results (
  attempt_id uuid primary key,
  group_id uuid not null references public.trust_trail_groups(id) on delete cascade,
  first_form text not null check (first_form in ('A', 'B')),
  pre_answers text not null check (pre_answers ~ '^[TF]{10}$'),
  post_answers text check (post_answers ~ '^[TF]{10}$'),
  started_on date not null default current_date,
  completed_on date
);
create index if not exists trust_trail_results_group_idx on public.trust_trail_results (group_id);
create index if not exists trust_trail_groups_created_by_idx on public.trust_trail_groups (created_by);
alter table public.trust_trail_groups enable row level security;
alter table public.trust_trail_results enable row level security;
revoke all on public.trust_trail_groups, public.trust_trail_results from public, anon, authenticated;

-- Both forms use the same key in item order: odd items are false or misleading (F), even items are trustworthy (T).
-- p_kind: 'all', 'T' (trustworthy items only) or 'F' (false items only).
create or replace function public.trust_trail_score(p_answers text, p_kind text default 'all')
returns int language sql immutable set search_path = '' as $$
  select count(*)::int from generate_series(1, 10) i
  where substr(p_answers, i, 1) = (case when i % 2 = 1 then 'F' else 'T' end)
    and (p_kind = 'all' or p_kind = (case when i % 2 = 1 then 'F' else 'T' end));
$$;

create or replace function public.trust_trail_check_code(p_code text)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.trust_trail_groups where code = upper(trim(p_code)) and active);
$$;

-- Called once after the first test (p_post null) and again after the second. Safe to repeat.
create or replace function public.trust_trail_submit(p_code text, p_attempt uuid, p_first text, p_pre text, p_post text default null)
returns text language plpgsql security definer set search_path = '' as $$
declare g public.trust_trail_groups; r public.trust_trail_results;
begin
  if p_attempt is null or p_first is null or p_first not in ('A', 'B') or p_pre is null or p_pre !~ '^[TF]{10}$'
     or (p_post is not null and p_post !~ '^[TF]{10}$') then return 'invalid'; end if;
  select * into g from public.trust_trail_groups where code = upper(trim(p_code)) for update;
  if not found then return 'bad_code'; end if;
  select * into r from public.trust_trail_results where attempt_id = p_attempt;
  if found then
    if r.group_id <> g.id or r.pre_answers <> p_pre or r.first_form <> p_first then return 'invalid'; end if;
    if r.post_answers is null and p_post is not null then
      update public.trust_trail_results set post_answers = p_post, completed_on = current_date where attempt_id = p_attempt;
    end if;
    return 'saved';
  end if;
  if not g.active then return 'closed'; end if;
  if (select count(*) from public.trust_trail_results where group_id = g.id) >= g.max_learners then return 'full'; end if;
  insert into public.trust_trail_results (attempt_id, group_id, first_form, pre_answers, post_answers, completed_on)
  values (p_attempt, g.id, p_first, p_pre, p_post, case when p_post is null then null else current_date end);
  return 'saved';
end $$;

-- Public totals. Practice groups and groups with fewer than 5 finished learners are left out.
create or replace function public.trust_trail_public_results()
returns jsonb language sql stable security definer set search_path = '' as $$
  with ok as (
    select g.id, g.country from public.trust_trail_groups g
    where not g.is_practice
      and (select count(*) from public.trust_trail_results r where r.group_id = g.id and r.post_answers is not null) >= 5
  ), r as (
    select ok.country, x.pre_answers, x.post_answers from public.trust_trail_results x join ok on ok.id = x.group_id
  ), d as (
    select country, public.trust_trail_score(pre_answers) pre, public.trust_trail_score(post_answers) post,
      public.trust_trail_score(pre_answers, 'F') pre_f, public.trust_trail_score(post_answers, 'F') post_f,
      public.trust_trail_score(pre_answers, 'T') pre_t, public.trust_trail_score(post_answers, 'T') post_t
    from r where post_answers is not null
  )
  select jsonb_build_object(
    'groups', (select count(*) from ok),
    'started', (select count(*) from r),
    'finished', (select count(*) from d),
    'before', (select round(avg(pre), 1) from d), 'after', (select round(avg(post), 1) from d),
    'before_false', (select round(avg(pre_f), 1) from d), 'after_false', (select round(avg(post_f), 1) from d),
    'before_true', (select round(avg(pre_t), 1) from d), 'after_true', (select round(avg(post_t), 1) from d),
    'improved', (select count(*) from d where post > pre), 'same', (select count(*) from d where post = pre), 'lower', (select count(*) from d where post < pre),
    'countries', (select coalesce(jsonb_agg(c order by c->>'country'), '[]'::jsonb) from (
      select jsonb_build_object('country', country, 'finished', count(*), 'before', round(avg(pre), 1), 'after', round(avg(post), 1)) c from d group by country) q)
  );
$$;

create or replace function public.trust_trail_admin_groups()
returns table (id uuid, code text, label text, country text, setting text, max_learners int, is_practice boolean, active boolean, created_at timestamptz, started bigint, finished bigint, before_avg numeric, after_avg numeric)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.forum_is_staff() then raise exception 'Moderators only' using errcode = '42501'; end if;
  return query
    select g.id, g.code, g.label, g.country, g.setting, g.max_learners, g.is_practice, g.active, g.created_at,
      count(r.attempt_id), count(r.post_answers),
      round(avg(public.trust_trail_score(r.pre_answers)) filter (where r.post_answers is not null), 1),
      round(avg(public.trust_trail_score(r.post_answers)) filter (where r.post_answers is not null), 1)
    from public.trust_trail_groups g left join public.trust_trail_results r on r.group_id = g.id
    group by g.id order by g.created_at desc limit 200;
end $$;

create or replace function public.trust_trail_admin_create(p_label text, p_country text, p_setting text, p_max int default 60, p_practice boolean default false)
returns text language plpgsql volatile security definer set search_path = '' as $$
declare v_code text; v_abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; v_raw bytea;
begin
  if not public.forum_is_staff() then raise exception 'Moderators only' using errcode = '42501'; end if;
  loop
    v_raw := decode(replace(gen_random_uuid()::text, '-', ''), 'hex');
    -- bytes 0-5 of a v4 uuid are fully random; 32 letters divide 256 evenly
    select string_agg(substr(v_abc, (get_byte(v_raw, i) % 32) + 1, 1), '') into v_code from generate_series(0, 5) i;
    exit when not exists (select 1 from public.trust_trail_groups g where g.code = v_code);
  end loop;
  insert into public.trust_trail_groups (code, label, country, setting, max_learners, is_practice, created_by)
  values (v_code, trim(p_label), trim(p_country), p_setting, p_max, coalesce(p_practice, false), auth.uid());
  return v_code;
end $$;

create or replace function public.trust_trail_admin_set_active(p_id uuid, p_active boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.forum_is_staff() then raise exception 'Moderators only' using errcode = '42501'; end if;
  update public.trust_trail_groups set active = p_active where id = p_id;
end $$;

revoke all on function public.trust_trail_score(text, text), public.trust_trail_check_code(text), public.trust_trail_submit(text, uuid, text, text, text),
  public.trust_trail_public_results(), public.trust_trail_admin_groups(), public.trust_trail_admin_create(text, text, text, int, boolean),
  public.trust_trail_admin_set_active(uuid, boolean) from public, anon, authenticated;
grant execute on function public.trust_trail_check_code(text), public.trust_trail_submit(text, uuid, text, text, text), public.trust_trail_public_results() to anon, authenticated;
grant execute on function public.trust_trail_admin_groups(), public.trust_trail_admin_create(text, text, text, int, boolean), public.trust_trail_admin_set_active(uuid, boolean) to authenticated;
