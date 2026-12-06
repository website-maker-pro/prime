-- ПРАЙМ — схема базы данных и хранилища медиа в Supabase
-- Выполните этот скрипт в Supabase Dashboard -> SQL Editor

create table if not exists public.site_content (
  key text primary key,
  data jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.site_content enable row level security;

grant usage on schema public to anon, authenticated;
grant select on table public.site_content to anon, authenticated;
grant insert, update, delete on table public.site_content to authenticated;

drop policy if exists "Public can read site content" on public.site_content;
create policy "Public can read site content"
  on public.site_content
  for select
  to anon, authenticated
  using (true);

drop policy if exists "Authenticated can insert site content" on public.site_content;
create policy "Authenticated can insert site content"
  on public.site_content
  for insert
  to authenticated
  with check (true);

drop policy if exists "Authenticated can update site content" on public.site_content;
create policy "Authenticated can update site content"
  on public.site_content
  for update
  to authenticated
  using (true)
  with check (true);

drop policy if exists "Authenticated can delete site content" on public.site_content;
create policy "Authenticated can delete site content"
  on public.site_content
  for delete
  to authenticated
  using (true);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'prime-media',
  'prime-media',
  true,
  15728640,
  array['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'video/mp4']
)
on conflict (id) do update
set
  public = true,
  file_size_limit = 15728640,
  allowed_mime_types = array['image/webp', 'image/jpeg', 'image/png', 'image/avif', 'video/mp4'];

drop policy if exists "Public can view prime media" on storage.objects;
create policy "Public can view prime media"
  on storage.objects
  for select
  to anon, authenticated
  using (bucket_id = 'prime-media');

drop policy if exists "Authenticated can upload prime media" on storage.objects;
create policy "Authenticated can upload prime media"
  on storage.objects
  for insert
  to authenticated
  with check (bucket_id = 'prime-media');

drop policy if exists "Authenticated can update prime media" on storage.objects;
create policy "Authenticated can update prime media"
  on storage.objects
  for update
  to authenticated
  using (bucket_id = 'prime-media')
  with check (bucket_id = 'prime-media');

drop policy if exists "Authenticated can delete prime media" on storage.objects;
create policy "Authenticated can delete prime media"
  on storage.objects
  for delete
  to authenticated
  using (bucket_id = 'prime-media');
