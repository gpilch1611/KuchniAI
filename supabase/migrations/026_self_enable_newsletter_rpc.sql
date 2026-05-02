-- Allow authenticated users to opt into newsletter at any time.
-- If user is currently free, also upgrade tier to newsletter.

create or replace function public.self_enable_newsletter()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'not_authenticated' using errcode = '42501';
  end if;

  update public.profiles
  set
    newsletter = true,
    tier = case when tier = 'free' then 'newsletter' else tier end
  where id = v_uid;
end;
$$;

revoke all on function public.self_enable_newsletter() from public;
grant execute on function public.self_enable_newsletter() to authenticated;
