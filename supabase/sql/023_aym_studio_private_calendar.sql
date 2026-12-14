-- A&M studio: authenticated, read-only guests and a single business owner role.
-- No access to LiaGo's other tenants, business tables or publishing settings.
begin;
create table public.aym_studio_access (
  email text primary key check (
    email=lower(btrim(email)) and char_length(email)<=254
    and email ~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
  ),
  created_at timestamptz not null default now()
);

create table public.aym_studio_events (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  starts_at timestamp without time zone not null,
  ends_at timestamp without time zone check (ends_at is null or ends_at > starts_at),
  location text not null default '' check (char_length(location)<=180),
  notes text not null default '' check (char_length(notes)<=2000),
  status text not null default 'scheduled' check (status in ('scheduled','canceled')),
  created_at timestamptz not null default now()
);
create index aym_studio_events_start_idx on public.aym_studio_events(starts_at);

alter table public.aym_studio_access enable row level security;
alter table public.aym_studio_events enable row level security;
revoke all on public.aym_studio_access, public.aym_studio_events from public,anon,authenticated;
grant select, insert, delete on public.aym_studio_access to authenticated;
grant select, insert, update on public.aym_studio_events to authenticated;

-- These helpers can inspect protected ownership and verified identity, but only
-- return permission decisions for auth.uid(). They live outside the API schema.
create function private.aym_studio_is_owner() returns boolean
language sql stable security definer set search_path=''
as $$
  select exists (
    select 1 from public.organization_members m
    join auth.users u on u.id=m.user_id
    where u.id=(select auth.uid()) and u.email_confirmed_at is not null
      and m.organization_id='7369c304-d00d-4a13-bf59-3c9bb201bfef'::uuid
      and m.role='OWNER' and m.status='ACTIVE' and m.deleted_at is null
  )
$$;

create function private.aym_studio_can_read() returns boolean
language sql stable security definer set search_path=''
as $$
  select private.aym_studio_is_owner() or exists (
    select 1 from auth.users u
    join public.aym_studio_access a on a.email=lower(btrim(u.email))
    where u.id=(select auth.uid()) and u.email_confirmed_at is not null
  )
$$;

revoke all on function private.aym_studio_is_owner() from public,anon,authenticated;
revoke all on function private.aym_studio_can_read() from public,anon,authenticated;
grant usage on schema private to authenticated;
grant execute on function private.aym_studio_is_owner(), private.aym_studio_can_read() to authenticated;

create policy "A&M owner reads access list" on public.aym_studio_access
  for select to authenticated using ((select private.aym_studio_is_owner()));
create policy "A&M owner grants access" on public.aym_studio_access
  for insert to authenticated with check ((select private.aym_studio_is_owner()));
create policy "A&M owner revokes access" on public.aym_studio_access
  for delete to authenticated using ((select private.aym_studio_is_owner()));
create policy "A&M members approved to view events" on public.aym_studio_events
  for select to authenticated using ((select private.aym_studio_can_read()));
create policy "A&M owner creates events" on public.aym_studio_events
  for insert to authenticated with check ((select private.aym_studio_is_owner()));
create policy "A&M owner updates events" on public.aym_studio_events
  for update to authenticated using ((select private.aym_studio_is_owner()))
  with check ((select private.aym_studio_is_owner()));

create function public.aym_studio_role() returns text
language sql stable security invoker set search_path=''
as $$
  select case when private.aym_studio_is_owner() then 'owner'
              when private.aym_studio_can_read() then 'guest'
              else 'none' end
$$;
revoke all on function public.aym_studio_role() from public,anon,authenticated;
grant execute on function public.aym_studio_role() to authenticated;
commit;
