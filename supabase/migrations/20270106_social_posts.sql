-- Automatic Facebook / Instagram posts (api/social-post.js): one post per platform per day, in order.
-- A post Meta refused ('failed') is tried again next time; 'unknown' (no clear answer) is not, so nothing is posted twice.
create table if not exists public.whsf_social_posts (
  id bigint generated always as identity primary key,
  day date not null default (now() at time zone 'utc')::date,
  platform text not null check (platform in ('facebook', 'instagram')),
  turn integer not null,
  post_key text,
  status text not null default 'started' check (status in ('started', 'posted', 'failed', 'unknown')),
  remote_id text,
  error text,
  created_at timestamptz not null default now(),
  unique (day, platform)
);
alter table public.whsf_social_posts enable row level security;
revoke all on public.whsf_social_posts from public, anon, authenticated;

create or replace function public.whsf_social_claim(p_secret text, p_platform text)
returns table(id bigint, turn integer, new_jobs bigint)
language plpgsql security definer set search_path to 'public' as $$
#variable_conflict use_column
begin
  if not public.forum_job_sync_ok(p_secret) then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
  with mine as (
    insert into whsf_social_posts (platform, turn)
    select p_platform, (select count(*)::int from whsf_social_posts s where s.platform = p_platform and s.status <> 'failed')
    on conflict do nothing returning id, turn
  )
  select m.id, m.turn, (select count(*) from forum_partner_jobs j where j.first_seen_at > now() - interval '7 days' and (j.expires_at is null or j.expires_at > now()))
  from mine m;
end $$;

create or replace function public.whsf_social_result(p_secret text, p_id bigint, p_key text, p_status text, p_remote text, p_error text)
returns void language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.forum_job_sync_ok(p_secret) then raise exception 'not allowed' using errcode = '42501'; end if;
  update whsf_social_posts set post_key = p_key, status = p_status, remote_id = p_remote, error = left(p_error, 400) where id = p_id and status = 'started';
end $$;
revoke all on function public.whsf_social_claim(text, text), public.whsf_social_result(text, bigint, text, text, text, text) from public;
grant execute on function public.whsf_social_claim(text, text), public.whsf_social_result(text, bigint, text, text, text, text) to anon;
