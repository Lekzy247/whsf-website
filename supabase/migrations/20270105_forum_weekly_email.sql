-- Weekly email to Forum members: new jobs, scholarships, training, events and posts (api/weekly-email.js, Mondays).
-- Approved, not suspended, email updates on. One email per member per week; members with nothing new are skipped.
create table if not exists public.forum_weekly_emails (
  week date not null,
  user_id uuid not null references auth.users(id) on delete cascade,
  sent_at timestamptz not null default now(),
  primary key (week, user_id)
);
alter table public.forum_weekly_emails enable row level security;
revoke all on public.forum_weekly_emails from public, anon, authenticated;

create or replace function public.forum_weekly_email_claim(p_secret text)
returns table(user_id uuid, email text, display_name text, content jsonb)
language plpgsql security definer set search_path to 'public' as $$
#variable_conflict use_column
declare wk date := date_trunc('week', now() at time zone 'utc')::date; since timestamptz := now() - interval '7 days';
begin
  if not public.forum_job_sync_ok(p_secret) then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
  with people as (
    select p.user_id, u.email::text as email, p.display_name, coalesce(p.location, '') as loc
    from forum_profiles p join auth.users u on u.id = p.user_id
    where p.verification_status = 'approved' and not p.is_suspended and p.email_official_updates
      and u.email_confirmed_at is not null
      and not exists (select 1 from forum_weekly_emails w where w.week = wk and w.user_id = p.user_id)
  ), made as (
    select pe.user_id, pe.email, pe.display_name, jsonb_build_object(
      'jobs_total', (select count(*) from forum_partner_jobs j where j.first_seen_at > since and (j.expires_at is null or j.expires_at > now())),
      'whsf_jobs', (select coalesce(jsonb_agg(x), '[]') from (
        select j.title, o.name as company from forum_jobs j join forum_orgs o on o.id = j.org_id and o.status = 'verified'
        where j.status = 'open' and j.created_at > since and (j.deadline is null or j.deadline >= current_date)
        order by j.created_at desc limit 5) x),
      'jobs', (select coalesce(jsonb_agg(x), '[]') from (
        select j.title, j.company, j.worldwide from forum_partner_jobs j
        where j.first_seen_at > since and (j.expires_at is null or j.expires_at > now())
          and (j.worldwide or exists (select 1 from unnest(j.match_countries) c where pe.loc ilike '%' || c || '%'))
        order by j.worldwide, j.published_at desc nulls last limit 5) x),
      'funding', (select coalesce(jsonb_agg(x), '[]') from (
        select o.title, o.deadline, o.url from whsf_opportunities o
        where o.kind in ('scholarship', 'funded_event') and o.review_status = 'published' and o.status = 'open'
          and o.created_at > since and o.deadline >= current_date + 3
        order by o.deadline limit 5) x),
      'events', (select coalesce(jsonb_agg(x), '[]') from (
        select e.id, e.title, e.starts_at from forum_events e
        where e.status = 'published' and e.created_at > since and e.starts_at > now()
          and not exists (select 1 from forum_blocks b where (b.blocker_id, b.blocked_id) in ((pe.user_id, e.host_id), (e.host_id, pe.user_id)))
        order by e.starts_at limit 5) x),
      'posts', (select coalesce(jsonb_agg(x), '[]') from (
        select t.id, a.display_name as author, left(t.body, 400) as body from forum_posts t
        join forum_profiles a on a.user_id = t.author_id and not a.is_suspended
        where not t.is_hidden and t.created_at > since and t.author_id <> pe.user_id
          and not exists (select 1 from forum_blocks b where (b.blocker_id, b.blocked_id) in ((pe.user_id, t.author_id), (t.author_id, pe.user_id)))
          and not exists (select 1 from forum_mutes m where m.muter_id = pe.user_id and m.muted_id = t.author_id)
        order by t.created_at desc limit 5) x)
    ) as content
    from people pe
  ), due as (
    select * from made m where exists (select 1 from jsonb_each(m.content) k where jsonb_typeof(k.value) = 'array' and jsonb_array_length(k.value) > 0)
    limit 500
  ), claimed as (
    insert into forum_weekly_emails (week, user_id) select wk, d.user_id from due d on conflict do nothing returning user_id
  )
  select d.user_id, d.email, d.display_name, d.content from due d join claimed c on c.user_id = d.user_id;
end $$;

-- The email service refused a batch: nobody in it was emailed, so let it be tried again.
create or replace function public.forum_weekly_email_release(p_secret text, p_users uuid[]) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.forum_job_sync_ok(p_secret) then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from forum_weekly_emails where week = date_trunc('week', now() at time zone 'utc')::date and user_id = any(p_users);
end $$;

-- A member reads (no argument) or changes their own email updates setting.
create or replace function public.forum_email_updates(p_on boolean default null) returns boolean
language plpgsql security definer set search_path to 'public' as $$
declare v boolean;
begin
  if auth.uid() is null then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_on is not null then update forum_profiles set email_official_updates = p_on where user_id = auth.uid(); end if;
  select email_official_updates into v from forum_profiles where user_id = auth.uid();
  return coalesce(v, false);
end $$;

revoke all on function public.forum_weekly_email_claim(text), public.forum_weekly_email_release(text, uuid[]), public.forum_email_updates(boolean) from public, anon;
grant execute on function public.forum_weekly_email_claim(text), public.forum_weekly_email_release(text, uuid[]) to anon;
grant execute on function public.forum_email_updates(boolean) to authenticated;
