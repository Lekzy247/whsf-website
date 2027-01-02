-- Zimbabwe and Malawi Facebook Pages share the main Page's place in the list, so all Pages show the same post on a day.
alter table public.whsf_social_posts drop constraint whsf_social_posts_platform_check;
alter table public.whsf_social_posts add constraint whsf_social_posts_platform_check check (platform in ('facebook','instagram','facebook_zimbabwe','facebook_malawi'));
create or replace function public.whsf_social_claim(p_secret text, p_platform text)
 returns table(id bigint, turn integer, new_jobs bigint)
 language plpgsql security definer set search_path to 'public'
as $function$
#variable_conflict use_column
declare v_turn int;
begin
  if not public.forum_job_sync_ok(p_secret) then raise exception 'not allowed' using errcode = '42501'; end if;
  if p_platform like 'facebook\_%' then
    select s.turn into v_turn from whsf_social_posts s where s.platform = 'facebook' and s.day = (now() at time zone 'utc')::date;
    if v_turn is null then return; end if;
  else
    select count(*)::int into v_turn from whsf_social_posts s where s.platform = p_platform and s.status <> 'failed';
  end if;
  return query
  with mine as (
    insert into whsf_social_posts (platform, turn) values (p_platform, v_turn)
    on conflict do nothing returning id, turn
  )
  select m.id, m.turn, (select count(*) from forum_partner_jobs j where j.first_seen_at > now() - interval '7 days' and (j.expires_at is null or j.expires_at > now()))
  from mine m;
end $function$;
