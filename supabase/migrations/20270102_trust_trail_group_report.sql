-- Trust Trail class report: a private link per group (mil-app.html#report/<key>) that WHSF staff give the facilitator.
-- The key is random and separate from the class code, so learners who have the code cannot open the report.
-- Scores stay hidden until 5 learners finish. No learner-level rows are ever returned.
alter table public.trust_trail_groups add column if not exists report_key uuid not null default gen_random_uuid();
create unique index if not exists trust_trail_groups_report_key_idx on public.trust_trail_groups (report_key);

create or replace function public.trust_trail_group_report(p_key uuid)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare g public.trust_trail_groups; v_started int; v_finished int; v jsonb;
begin
  select * into g from public.trust_trail_groups where report_key = p_key;
  if not found then return null; end if;
  select count(*), count(post_answers) into v_started, v_finished from public.trust_trail_results where group_id = g.id;
  v := jsonb_build_object('label', g.label, 'practice', g.is_practice, 'active', g.active, 'started', v_started, 'finished', v_finished);
  if v_finished < 5 then return v; end if;
  return v || (
    select jsonb_build_object(
      'before', round(avg(public.trust_trail_score(pre_answers)), 1), 'after', round(avg(public.trust_trail_score(post_answers)), 1),
      'before_false', round(avg(public.trust_trail_score(pre_answers, 'F')), 1), 'after_false', round(avg(public.trust_trail_score(post_answers, 'F')), 1),
      'before_true', round(avg(public.trust_trail_score(pre_answers, 'T')), 1), 'after_true', round(avg(public.trust_trail_score(post_answers, 'T')), 1))
    from public.trust_trail_results where group_id = g.id and post_answers is not null
  ) || jsonb_build_object('items', (
    -- every finished learner answered each post once, in either the first or the second test
    select jsonb_agg(jsonb_build_object('form', f, 'n', i, 'right', c) order by f, i) from (
      select f, i, count(*) filter (where substr(case when r.first_form = f then r.pre_answers else r.post_answers end, i, 1) = (case when i % 2 = 1 then 'F' else 'T' end)) c
      from public.trust_trail_results r cross join unnest(array['A', 'B']) f cross join generate_series(1, 10) i
      where r.group_id = g.id and r.post_answers is not null group by f, i) q));
end $$;

create or replace function public.trust_trail_admin_report_key(p_id uuid)
returns uuid language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.forum_is_staff() then raise exception 'Moderators only' using errcode = '42501'; end if;
  return (select report_key from public.trust_trail_groups where id = p_id);
end $$;

revoke all on function public.trust_trail_group_report(uuid), public.trust_trail_admin_report_key(uuid) from public, anon, authenticated;
grant execute on function public.trust_trail_group_report(uuid) to anon, authenticated;
grant execute on function public.trust_trail_admin_report_key(uuid) to authenticated;
