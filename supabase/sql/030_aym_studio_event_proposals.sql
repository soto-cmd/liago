begin;
create table public.aym_studio_event_proposals (
  id uuid primary key default gen_random_uuid(),
  created_by uuid not null default auth.uid(),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  starts_at timestamp without time zone not null,
  ends_at timestamp without time zone check (ends_at is null or ends_at > starts_at),
  location text not null default '' check (char_length(location) <= 180),
  notes text not null default '' check (char_length(notes) <= 2000),
  status text not null default 'pending' check (status in ('pending','confirmed','registered','declined')),
  created_at timestamptz not null default now()
);
create unique index aym_events_one_active_proposal on public.aym_studio_event_proposals(created_by,lower(btrim(title)),starts_at) where status <> 'declined';
create index aym_event_proposals_scope on public.aym_studio_event_proposals(created_by,created_at desc);
alter table public.aym_studio_event_proposals enable row level security;
revoke all on public.aym_studio_event_proposals from public,anon,authenticated;
grant select, insert(title,starts_at,ends_at,location,notes), update(status) on public.aym_studio_event_proposals to authenticated;
create policy "A&M approved proposer views own requests" on public.aym_studio_event_proposals
  for select to authenticated using (
    (select private.aym_studio_is_owner()) or
    (created_by=(select auth.uid()) and (select private.aym_studio_can_view_linked_calendars()))
  );
create policy "A&M approved collaborator submits own proposal" on public.aym_studio_event_proposals
  for insert to authenticated with check (
    created_by=(select auth.uid()) and status='pending'
    and not (select private.aym_studio_is_owner()) and (select private.aym_studio_can_view_linked_calendars())
  );
create policy "A&M owner alone reviews proposals" on public.aym_studio_event_proposals
  for update to authenticated using ((select private.aym_studio_is_owner()))
  with check ((select private.aym_studio_is_owner()));
commit;
