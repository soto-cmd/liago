-- Configuration only. Keep the calendar ID out of the public Git repository.
begin;
create table public.aym_studio_calendar_connection (
  singleton boolean primary key default true check (singleton),
  calendar_id text not null check (
    char_length(calendar_id) <= 180
    and calendar_id ~* '^[a-z0-9._%+\-]+@group[.]calendar[.]google[.]com$'
  )
);
alter table public.aym_studio_calendar_connection enable row level security;
revoke all on public.aym_studio_calendar_connection from public, anon, authenticated;
grant select on public.aym_studio_calendar_connection to authenticated;
create policy "A&M owner reads Google Calendar connection"
  on public.aym_studio_calendar_connection for select to authenticated
  using ((select private.aym_studio_is_owner()));
commit;
