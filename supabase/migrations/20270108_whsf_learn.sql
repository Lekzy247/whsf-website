-- WHSF Learn: short courses with a test before and after, and certificates anyone can check.
-- No names are kept. A certificate stores a one-way hash of its code and the learner's name, so WHSF can confirm
-- "this code belongs to this name" without holding a list of learners. Class codes are the Trust Trail ones.

create table if not exists public.learn_results (
  attempt_id uuid primary key,
  course text not null,
  group_id uuid references public.trust_trail_groups(id) on delete set null,
  first_form text not null check (first_form in ('A', 'B')),
  pre_answers text not null check (pre_answers ~ '^[0-2]{10}$'),
  post_answers text check (post_answers ~ '^[0-2]{10}$'),
  started_on date not null default current_date,
  completed_on date
);
create index if not exists learn_results_group_idx on public.learn_results (group_id, course);

create table if not exists public.learn_certificates (
  code text primary key,
  attempt_id uuid not null unique references public.learn_results(attempt_id),
  course text not null,
  name_hash text not null,
  issued_on date not null default current_date,
  revoked boolean not null default false
);
-- Stops one connection from making certificates in bulk. Holds a daily hash, never the address itself.
create table if not exists public.learn_limits (day date not null, who text not null, n integer not null default 1, primary key (day, who));

alter table public.learn_results enable row level security;
alter table public.learn_certificates enable row level security;
alter table public.learn_limits enable row level security;
revoke all on public.learn_results, public.learn_certificates, public.learn_limits from public, anon, authenticated;

create or replace function public.learn_key(p_course text, p_form text) returns text
language sql immutable set search_path to '' as $$
  select case when p_course = 'digital-safety' then case p_form when 'A' then '0121021021' when 'B' then '1022102012' end end;
$$;
create or replace function public.learn_score(p_course text, p_form text, p_answers text) returns integer
language sql immutable set search_path to '' as $$
  select count(*)::int from generate_series(1, 10) i where substr(p_answers, i, 1) = substr(public.learn_key(p_course, p_form), i, 1);
$$;
create or replace function public.learn_title(p_course text) returns text
language sql immutable set search_path to '' as $$ select case p_course when 'digital-safety' then 'Digital Safety' end; $$;

-- "Bello, Amina" and "amina bello" are the same name.
create or replace function public.learn_name_key(p_name text) returns text
language sql immutable set search_path to '' as $$
  select coalesce(string_agg(w, ' ' order by w), '') from regexp_split_to_table(
    regexp_replace(regexp_replace(lower(normalize(coalesce(p_name, ''), NFKC)), '[''’`.]', '', 'g'), '[^[:alnum:]]+', ' ', 'g'), ' ') w where w <> '';
$$;
create or replace function public.learn_name_hash(p_code text, p_name text) returns text
language sql immutable set search_path to '' as $$
  select encode(sha256(convert_to(p_code || '|' || public.learn_name_key(p_name), 'UTF8')), 'hex');
$$;

create or replace function public.learn_submit(p_course text, p_attempt uuid, p_code text, p_first text, p_pre text, p_post text default null) returns text
language plpgsql security definer set search_path to '' as $$
declare g public.trust_trail_groups; r public.learn_results;
begin
  if p_attempt is null or public.learn_title(p_course) is null or p_first is null or p_first not in ('A', 'B')
     or p_pre is null or p_pre !~ '^[0-2]{10}$' or (p_post is not null and p_post !~ '^[0-2]{10}$') then return 'invalid'; end if;
  select * into g from public.trust_trail_groups where code = upper(trim(p_code)) for update;
  if not found then return 'bad_code'; end if;
  select * into r from public.learn_results where attempt_id = p_attempt;
  if found then
    if r.course <> p_course or r.pre_answers <> p_pre or r.first_form <> p_first or (r.group_id is not null and r.group_id <> g.id) then return 'invalid'; end if;
    if r.group_id is null then -- the certificate was made before the class result was sent
      if not g.active then return 'closed'; end if;
      if (select count(*) from public.learn_results where group_id = g.id and course = p_course) >= g.max_learners then return 'full'; end if;
      update public.learn_results set group_id = g.id where attempt_id = p_attempt;
    end if;
    if r.post_answers is null and p_post is not null then
      update public.learn_results set post_answers = p_post, completed_on = current_date where attempt_id = p_attempt;
    end if;
    return 'saved';
  end if;
  if not g.active then return 'closed'; end if;
  if (select count(*) from public.learn_results where group_id = g.id and course = p_course) >= g.max_learners then return 'full'; end if;
  insert into public.learn_results (attempt_id, course, group_id, first_form, pre_answers, post_answers, completed_on)
  values (p_attempt, p_course, g.id, p_first, p_pre, p_post, case when p_post is null then null else current_date end);
  return 'saved';
end $$;

-- p_post is the first try at the last test (used for results). p_final is the try that passed.
create or replace function public.learn_certificate(p_course text, p_attempt uuid, p_first text, p_pre text, p_post text, p_final text, p_name text) returns jsonb
language plpgsql security definer set search_path to '' as $$
declare v_last text; c public.learn_certificates; r public.learn_results; v_code text; v_raw bytea; v_who text; v_n int;
  v_abc constant text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; v_name text := regexp_replace(trim(coalesce(p_name, '')), '\s+', ' ', 'g');
begin
  if p_attempt is null or public.learn_title(p_course) is null or p_first is null or p_first not in ('A', 'B')
     or coalesce(p_pre, '') !~ '^[0-2]{10}$' or coalesce(p_post, '') !~ '^[0-2]{10}$' or coalesce(p_final, '') !~ '^[0-2]{10}$'
    then return jsonb_build_object('error', 'invalid'); end if;
  if char_length(v_name) not between 2 and 60 or v_name ~ '[0-9<>@/\\{}\[\]:;!?#$%&*=+_|~"]' or public.learn_name_key(v_name) = ''
    then return jsonb_build_object('error', 'name'); end if;
  v_last := case p_first when 'A' then 'B' else 'A' end;
  if public.learn_score(p_course, v_last, p_final) < 7 then return jsonb_build_object('error', 'score'); end if;

  perform pg_advisory_xact_lock(hashtextextended(p_attempt::text, 0));
  select * into c from public.learn_certificates where attempt_id = p_attempt;
  if found then
    if c.revoked or c.name_hash <> public.learn_name_hash(c.code, v_name) then return jsonb_build_object('error', 'already'); end if;
    return jsonb_build_object('code', c.code, 'issued_on', c.issued_on);
  end if;
  select * into r from public.learn_results where attempt_id = p_attempt;
  if found and (r.course <> p_course or r.first_form <> p_first or r.pre_answers <> p_pre) then return jsonb_build_object('error', 'invalid'); end if;

  v_who := coalesce(nullif(current_setting('request.headers', true), '')::json ->> 'cf-connecting-ip', 'unknown');
  v_who := encode(sha256(convert_to(current_date::text || '|whsf-learn|' || v_who, 'UTF8')), 'hex');
  delete from public.learn_limits where day < current_date;
  insert into public.learn_limits (day, who) values (current_date, v_who)
    on conflict (day, who) do update set n = public.learn_limits.n + 1 returning n into v_n;
  if v_n > 80 then return jsonb_build_object('error', 'busy'); end if; -- a whole school can share one connection

  if r.attempt_id is null then
    insert into public.learn_results (attempt_id, course, first_form, pre_answers, post_answers, completed_on)
    values (p_attempt, p_course, p_first, p_pre, p_post, current_date);
  end if;
  loop
    v_raw := decode(replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', ''), 'hex');
    select string_agg(substr(v_abc, (get_byte(v_raw, k) % 32) + 1, 1), '' order by o) into v_code
      from unnest(array[0, 1, 2, 3, 4, 5, 16, 17]) with ordinality as t(k, o);
    v_code := 'WHSF-' || substr(v_code, 1, 4) || '-' || substr(v_code, 5, 4);
    exit when not exists (select 1 from public.learn_certificates x where x.code = v_code);
  end loop;
  insert into public.learn_certificates (code, attempt_id, course, name_hash) values (v_code, p_attempt, p_course, public.learn_name_hash(v_code, v_name));
  return jsonb_build_object('code', v_code, 'issued_on', current_date);
end $$;

-- Needs the number AND the name. Anything else gets the same answer, so numbers cannot be used to look people up.
create or replace function public.learn_check_certificate(p_code text, p_name text) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare v text := regexp_replace(upper(coalesce(p_code, '')), '[^A-Z0-9]', '', 'g'); c public.learn_certificates; v_old record;
begin
  if char_length(v) not between 5 and 20 or public.learn_name_key(p_name) = '' then return jsonb_build_object('genuine', false); end if;
  select * into c from public.learn_certificates x where replace(x.code, '-', '') = v;
  if found then
    if not c.revoked and c.name_hash = public.learn_name_hash(c.code, p_name) then
      return jsonb_build_object('genuine', true, 'course', public.learn_title(c.course), 'issued_on', c.issued_on);
    end if;
    return jsonb_build_object('genuine', false);
  end if;
  select k.title, e.issued_at::date as issued_on into v_old
    from public.eclassroom_certificates e join public.eclassroom_student_profiles s on s.id = e.student_id join public.eclassroom_courses k on k.id = e.course_id
    where regexp_replace(upper(e.certificate_number), '[^A-Z0-9]', '', 'g') = v and public.learn_name_key(s.full_name) = public.learn_name_key(p_name) limit 1;
  if found then return jsonb_build_object('genuine', true, 'course', v_old.title, 'issued_on', v_old.issued_on); end if;
  return jsonb_build_object('genuine', false);
end $$;

create or replace function public.learn_group_report(p_key uuid) returns jsonb
language plpgsql stable security definer set search_path to '' as $$
declare g public.trust_trail_groups; v jsonb;
begin
  select * into g from public.trust_trail_groups where report_key = p_key;
  if not found then return null; end if;
  select jsonb_agg(x order by x->>'title') into v from (
    select jsonb_build_object('course', r.course, 'title', public.learn_title(r.course), 'started', count(*), 'finished', count(r.post_answers))
      || case when count(r.post_answers) >= 5 then jsonb_build_object(
        'before', round(avg(public.learn_score(r.course, r.first_form, r.pre_answers)) filter (where r.post_answers is not null), 1),
        'after', round(avg(public.learn_score(r.course, case r.first_form when 'A' then 'B' else 'A' end, r.post_answers)) filter (where r.post_answers is not null), 1)) else '{}'::jsonb end as x
    from public.learn_results r where r.group_id = g.id group by r.course) q;
  return coalesce(v, '[]'::jsonb);
end $$;

-- Real class groups with at least five finished learners only.
create or replace function public.learn_public_results(p_course text) returns jsonb
language sql stable security definer set search_path to '' as $$
  with ok as (
    select g.id from public.trust_trail_groups g where not g.is_practice
      and (select count(*) from public.learn_results r where r.group_id = g.id and r.course = p_course and r.post_answers is not null) >= 5
  ), d as (
    select r.group_id, public.learn_score(r.course, r.first_form, r.pre_answers) pre,
      public.learn_score(r.course, case r.first_form when 'A' then 'B' else 'A' end, r.post_answers) post
    from public.learn_results r join ok on ok.id = r.group_id where r.course = p_course and r.post_answers is not null
  )
  select jsonb_build_object('groups', (select count(*) from ok), 'finished', count(*), 'before', round(avg(pre), 1), 'after', round(avg(post), 1),
    'improved', count(*) filter (where post > pre)) from d;
$$;

revoke execute on function public.learn_key(text, text), public.learn_score(text, text, text), public.learn_title(text), public.learn_name_key(text), public.learn_name_hash(text, text) from public, anon, authenticated;
revoke execute on function public.learn_submit(text, uuid, text, text, text, text), public.learn_certificate(text, uuid, text, text, text, text, text),
  public.learn_check_certificate(text, text), public.learn_group_report(uuid), public.learn_public_results(text) from public;
grant execute on function public.learn_submit(text, uuid, text, text, text, text), public.learn_certificate(text, uuid, text, text, text, text, text),
  public.learn_check_certificate(text, text), public.learn_group_report(uuid), public.learn_public_results(text) to anon, authenticated;

-- The old lookup gave a learner's full name to anyone who typed a number. Nothing on the site uses it now.
revoke execute on function public.verify_eclassroom_certificate(text) from public, anon, authenticated;
