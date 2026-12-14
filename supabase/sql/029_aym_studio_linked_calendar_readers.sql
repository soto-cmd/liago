begin;
create table private.aym_studio_linked_calendar_readers (
  email text primary key references public.aym_studio_access(email) on delete cascade
);
alter table private.aym_studio_linked_calendar_readers enable row level security;
revoke all on private.aym_studio_linked_calendar_readers from public, anon, authenticated;

create function private.aym_studio_can_view_linked_calendars() returns boolean
language sql stable security definer set search_path='' as $$
  select private.aym_studio_is_owner() or exists (
    select 1 from auth.users u
    join private.aym_studio_linked_calendar_readers r on r.email=lower(btrim(u.email))
    where u.id=(select auth.uid()) and u.email_confirmed_at is not null
  )
$$;
revoke all on function private.aym_studio_can_view_linked_calendars() from public,anon,authenticated;
grant execute on function private.aym_studio_can_view_linked_calendars() to authenticated;

drop policy "A&M owner reads Google Calendar connection" on public.aym_studio_calendar_connection;
create policy "A&M approved readers see Google Calendar connection"
  on public.aym_studio_calendar_connection for select to authenticated
  using ((select private.aym_studio_can_view_linked_calendars()));
commit;
