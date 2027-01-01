-- All class report keys in one call, so the moderator page can copy a link the moment the button is pressed.
-- (Browsers such as Safari refuse to copy after waiting for the network.)
create or replace function public.trust_trail_admin_report_keys()
returns table (id uuid, report_key uuid) language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.forum_is_staff() then raise exception 'Moderators only' using errcode = '42501'; end if;
  return query select g.id, g.report_key from public.trust_trail_groups g order by g.created_at desc limit 200;
end $$;
revoke all on function public.trust_trail_admin_report_keys() from public, anon, authenticated;
grant execute on function public.trust_trail_admin_report_keys() to authenticated;
