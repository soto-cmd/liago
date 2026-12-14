begin;
create table public.aym_client_service_profiles (
  customer_id uuid primary key references public.customers(id) on delete cascade,
  services text[] not null default '{}' check (services <@ array['fotografia','informatica','ingles'] and cardinality(services)<=3 and array_position(services,null) is null),
  birthday date check (birthday is null or birthday between '1900-01-01' and current_date),
  children text not null default '' check (char_length(children)<=500),
  source_date date,
  source_date_kind text check (source_date_kind in ('evento','sin_verificar')),
  source_url text check (source_url is null or source_url ~ '^https://app[.]notion[.]com/p/[a-f0-9]+([?].*)?$'),
  updated_at timestamptz not null default now(),
  check ((source_date is null)=(source_date_kind is null))
);
alter table public.aym_client_service_profiles enable row level security;
revoke all on public.aym_client_service_profiles from public, anon, authenticated;
grant select on public.aym_client_service_profiles to authenticated;
grant insert(customer_id,services,birthday,children), update(services,birthday,children) on public.aym_client_service_profiles to authenticated;

create function private.aym_customer_profile_admin(target uuid) returns boolean
language sql stable security definer set search_path='' as $$
  select private.aym_studio_is_owner() and exists (
    select 1 from public.customers c join public.organization_members m on m.organization_id=c.organization_id
    where c.id=target and c.deleted_at is null
      and c.organization_id in ('7369c304-d00d-4a13-bf59-3c9bb201bfef'::uuid,'905621ed-2cfa-48a0-8b9a-c381bf9faf65'::uuid)
      and m.user_id=(select auth.uid()) and m.role='OWNER' and m.status='ACTIVE' and m.deleted_at is null
  )
$$;
revoke all on function private.aym_customer_profile_admin(uuid) from public,anon,authenticated;
grant execute on function private.aym_customer_profile_admin(uuid) to authenticated;
create policy "A&M administrator reads client profile" on public.aym_client_service_profiles
 for select to authenticated using (private.aym_customer_profile_admin(customer_id));
create policy "A&M administrator creates client profile" on public.aym_client_service_profiles
 for insert to authenticated with check (private.aym_customer_profile_admin(customer_id));
create policy "A&M administrator updates client profile" on public.aym_client_service_profiles
 for update to authenticated using (private.aym_customer_profile_admin(customer_id)) with check (private.aym_customer_profile_admin(customer_id));
create trigger aym_client_service_profiles_updated_at before update on public.aym_client_service_profiles
 for each row execute function private.set_updated_at();
commit;
