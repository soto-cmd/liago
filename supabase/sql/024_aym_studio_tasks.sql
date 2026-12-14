-- Requires 023_aym_studio_private_calendar.sql (A&M role and allowlist).
begin;
create table public.aym_studio_tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 160),
  notes text not null default '' check (char_length(notes) <= 2000),
  due_on date,
  status text not null default 'pending' check (status in ('pending','in_progress','completed')),
  assignee_email text not null,
  assignee_user_id uuid not null,
  alert_read_at timestamptz,
  created_at timestamptz not null default now()
);
create index aym_studio_tasks_assignee_idx on public.aym_studio_tasks (assignee_user_id, created_at desc);

-- Bind the assignment to the existing, verified account, not to an editable or
-- potentially recycled email address. No arbitrary account lookup is exposed.
create function private.aym_studio_bind_task_assignee() returns trigger
language plpgsql security definer set search_path=''
as $$
begin
  if not private.aym_studio_is_owner() then
    raise insufficient_privilege;
  end if;
  new.assignee_email := lower(btrim(new.assignee_email));
  select u.id into new.assignee_user_id
    from auth.users u
    where lower(btrim(u.email))=new.assignee_email and u.email_confirmed_at is not null
      and (
        u.id=(select auth.uid())
        or exists (select 1 from public.aym_studio_access a where a.email=new.assignee_email)
      )
    order by u.id limit 1;
  if new.assignee_user_id is null then
    raise exception 'El integrante debe estar autorizado y tener su correo confirmado.' using errcode='23514';
  end if;
  return new;
end;
$$;

create function private.aym_studio_task_is_mine(target_user_id uuid, target_email text) returns boolean
language sql stable security definer set search_path=''
as $$
  select target_user_id=(select auth.uid()) and exists (
    select 1 from auth.users u
    where u.id=target_user_id and u.email_confirmed_at is not null and lower(btrim(u.email))=target_email
      and (private.aym_studio_is_owner() or exists (select 1 from public.aym_studio_access a where a.email=target_email))
  )
$$;
revoke all on function private.aym_studio_bind_task_assignee() from public,anon,authenticated;
revoke all on function private.aym_studio_task_is_mine(uuid,text) from public,anon,authenticated;
grant execute on function private.aym_studio_task_is_mine(uuid,text) to authenticated;
create trigger aym_studio_bind_task_assignee before insert on public.aym_studio_tasks
  for each row execute function private.aym_studio_bind_task_assignee();

alter table public.aym_studio_tasks enable row level security;
revoke all on public.aym_studio_tasks from public,anon,authenticated;
grant select on public.aym_studio_tasks to authenticated;
grant insert(title,notes,due_on,assignee_email), update(status,alert_read_at) on public.aym_studio_tasks to authenticated;
create policy "A&M task visibility" on public.aym_studio_tasks
  for select to authenticated
  using ((select private.aym_studio_is_owner()) or private.aym_studio_task_is_mine(assignee_user_id,assignee_email));
create policy "A&M owner assigns tasks" on public.aym_studio_tasks
  for insert to authenticated with check ((select private.aym_studio_is_owner()));
create policy "A&M assignee changes own task state" on public.aym_studio_tasks
  for update to authenticated
  using (private.aym_studio_task_is_mine(assignee_user_id,assignee_email))
  with check (private.aym_studio_task_is_mine(assignee_user_id,assignee_email));
commit;
