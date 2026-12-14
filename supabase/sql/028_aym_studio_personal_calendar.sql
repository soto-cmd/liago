-- The connection remains owner-only. The actual calendar ID is configured in production, not committed.
begin;
alter table public.aym_studio_calendar_connection add column owner_calendar_id text
  check (owner_calendar_id ~* '^[a-z0-9._%+\-]{1,64}@gmail[.]com$');
commit;
