-- A&M only: protect the shared customers table across all LiaGo entry points.
-- Existing customers and historical duplicates are not modified.
begin;

create function private.aym_customer_name_key(value text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select translate(lower(btrim(regexp_replace(coalesce(value, ''), '[[:space:]]+', ' ', 'g'))), 'áéíóúü', 'aeiouu')
$$;

create function private.aym_customer_document_key(value text) returns text
language sql immutable parallel safe set search_path = '' as $$
  select nullif(regexp_replace(lower(coalesce(value, '')), '[^a-z0-9]+', '', 'g'), '')
$$;

create function private.aym_customer_guard() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  name_key text := private.aym_customer_name_key(new.name);
  document_key text := private.aym_customer_document_key(new.tax_id);
begin
  if new.organization_id <> '7369c304-d00d-4a13-bf59-3c9bb201bfef'::uuid or new.deleted_at is not null then
    return new;
  end if;
  if tg_op = 'UPDATE' then
    if old.organization_id = new.organization_id and old.deleted_at is null
      and name_key = private.aym_customer_name_key(old.name)
      and document_key is not distinct from private.aym_customer_document_key(old.tax_id) then
      return new;
    end if;
  end if;
  perform pg_catalog.pg_advisory_xact_lock(1526728913, 681601);
  if document_key is not null and exists (
    select 1 from public.customers c where c.organization_id = new.organization_id and c.deleted_at is null
      and c.id <> new.id and private.aym_customer_document_key(c.tax_id) = document_key
  ) then
    raise unique_violation using message = 'aym_customer_duplicate_document';
  end if;
  if exists (
    select 1 from public.customers c where c.organization_id = new.organization_id and c.deleted_at is null
      and c.id <> new.id and private.aym_customer_name_key(c.name) = name_key
      and (document_key is null or private.aym_customer_document_key(c.tax_id) is null)
  ) then
    raise unique_violation using message = 'aym_customer_duplicate_name';
  end if;
  return new;
end;
$$;
revoke all on function private.aym_customer_name_key(text), private.aym_customer_document_key(text), private.aym_customer_guard() from public, anon, authenticated;
create trigger aym_customer_guard
before insert or update of organization_id, name, tax_id, deleted_at on public.customers
for each row execute function private.aym_customer_guard();
commit;
