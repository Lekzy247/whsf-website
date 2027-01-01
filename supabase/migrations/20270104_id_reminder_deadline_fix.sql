-- 1) Deadline corrections that survive the daily import: when deadline_override is set it always wins.
alter table public.whsf_opportunities add column if not exists deadline_override date;
comment on column public.whsf_opportunities.deadline_override is 'Deadline checked by WHSF on the organiser''s own site; replaces the imported one.';

create or replace function public.whsf_opportunity_deadline_override() returns trigger
language plpgsql set search_path to 'public' as $$
begin
  if new.deadline_override is not null then new.deadline := new.deadline_override; end if;
  return new;
end $$;
revoke all on function public.whsf_opportunity_deadline_override() from public, anon, authenticated;
drop trigger if exists whsf_opportunity_deadline_override on public.whsf_opportunities;
create trigger whsf_opportunity_deadline_override before insert or update on public.whsf_opportunities
  for each row execute function public.whsf_opportunity_deadline_override();

-- 2) One reminder, once per person, to people who joined the Forum but never sent an ID (api/id-reminder-email.js).
create table if not exists public.forum_id_reminders (
  user_id uuid primary key references auth.users(id) on delete cascade,
  sent_at timestamptz not null default now()
);
alter table public.forum_id_reminders enable row level security;
revoke all on public.forum_id_reminders from public, anon, authenticated;

create or replace function public.forum_id_reminder_claim(p_secret text)
returns table(user_id uuid, email text, display_name text)
language plpgsql security definer set search_path to 'public' as $$
#variable_conflict use_column
begin
  if not public.forum_job_sync_ok(p_secret) then raise exception 'not allowed' using errcode = '42501'; end if;
  return query
  with due as (
    select p.user_id, u.email::text as email, p.display_name
    from forum_profiles p join auth.users u on u.id = p.user_id
    where p.verification_status = 'unverified' and not p.is_suspended and p.email_official_updates
      and u.email_confirmed_at is not null and p.created_at < now() - interval '3 days'
      and not exists (select 1 from forum_id_checks c where c.user_id = p.user_id)
    limit 100
  ), claimed as (
    insert into forum_id_reminders (user_id) select d.user_id from due d on conflict do nothing returning user_id
  )
  select d.user_id, d.email, d.display_name from due d join claimed c on c.user_id = d.user_id;
end $$;

-- If the email service refuses the batch, nobody was emailed: release them so it can be tried again.
create or replace function public.forum_id_reminder_release(p_secret text, p_users uuid[]) returns void
language plpgsql security definer set search_path to 'public' as $$
begin
  if not public.forum_job_sync_ok(p_secret) then raise exception 'not allowed' using errcode = '42501'; end if;
  delete from forum_id_reminders where user_id = any(p_users);
end $$;
revoke all on function public.forum_id_reminder_claim(text), public.forum_id_reminder_release(text, uuid[]) from public;
grant execute on function public.forum_id_reminder_claim(text), public.forum_id_reminder_release(text, uuid[]) to anon;
