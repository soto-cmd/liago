begin;
create table public.aym_studio_resources (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  category text not null check (category in ('flyers','avisos','condiciones','politicas')),
  body text not null default '' check (char_length(body) <= 12000),
  source_url text check (char_length(source_url) <= 1500 and source_url ~ '^https://[^[:space:]]+$'),
  file_path text check (file_path ~ '^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$'),
  file_name text check (char_length(file_name) between 1 and 180),
  favorite boolean not null default false,
  updated_at timestamptz not null default now(),
  check ((file_path is null) = (file_name is null)),
  check (btrim(body) <> '' or source_url is not null or file_path is not null)
);
create unique index aym_studio_resources_title_category
  on public.aym_studio_resources (category, lower(btrim(title)));
create unique index aym_studio_resources_source on public.aym_studio_resources (source_url) where source_url is not null;
create unique index aym_studio_resources_file on public.aym_studio_resources (file_path) where file_path is not null;
alter table public.aym_studio_resources enable row level security;
revoke all on public.aym_studio_resources from public, anon, authenticated;
grant select, insert, update on public.aym_studio_resources to authenticated;
create policy "A&M owner reads resources" on public.aym_studio_resources
  for select to authenticated using ((select private.aym_studio_is_owner()));
create policy "A&M owner adds resources" on public.aym_studio_resources
  for insert to authenticated with check ((select private.aym_studio_is_owner()));
create policy "A&M owner updates resources" on public.aym_studio_resources
  for update to authenticated using ((select private.aym_studio_is_owner())) with check ((select private.aym_studio_is_owner()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('aym-studio-resources','aym-studio-resources',false,10485760,array['application/pdf','image/jpeg','image/png','image/webp']);
create policy "A&M owner downloads resource files" on storage.objects
  for select to authenticated using (bucket_id='aym-studio-resources' and (select private.aym_studio_is_owner()));
create policy "A&M owner uploads resource files" on storage.objects for insert to authenticated
  with check (bucket_id='aym-studio-resources' and (select private.aym_studio_is_owner())
    and name ~ '^[0-9a-f-]{36}\.(jpg|png|webp|pdf)$');
create policy "A&M owner removes unlinked resource files" on storage.objects for delete to authenticated
  using (bucket_id='aym-studio-resources' and (select private.aym_studio_is_owner())
    and not exists (select 1 from public.aym_studio_resources r where r.file_path=objects.name));
commit;
