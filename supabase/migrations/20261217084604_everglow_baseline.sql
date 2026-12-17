-- Baseline untuk database baru; pada proyek yang sudah ada, cocokkan skema dahulu.
create table if not exists public.everglow_groups (
  code text primary key check (code ~ '^GLOW-[A-Z2-9]{10}$'),
  members jsonb not null, meta jsonb not null, themes jsonb not null,
  revision bigint not null default 1
);
alter table public.everglow_groups enable row level security;
revoke all on public.everglow_groups from anon, authenticated;
grant select on public.everglow_groups to authenticated;
drop policy if exists read_group on public.everglow_groups;
create policy read_group on public.everglow_groups for select to authenticated
using (members ? (select auth.uid())::text);
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('everglow-photos', 'everglow-photos', false, 524288, array['image/jpeg'])
on conflict (id) do nothing;
drop policy if exists everglow_photo_read on storage.objects;
drop policy if exists everglow_photo_add on storage.objects;
drop policy if exists everglow_photo_remove on storage.objects;
create policy everglow_photo_read on storage.objects for select to authenticated
using (bucket_id = 'everglow-photos' and exists (
  select 1 from public.everglow_groups g where g.code = split_part(storage.objects.name, '/', 1)
));
create policy everglow_photo_add on storage.objects for insert to authenticated
with check (bucket_id = 'everglow-photos' and exists (
  select 1 from public.everglow_groups g where g.code = split_part(storage.objects.name, '/', 1)
));
create policy everglow_photo_remove on storage.objects for delete to authenticated
using (bucket_id = 'everglow-photos' and exists (
  select 1 from public.everglow_groups g where g.code = split_part(storage.objects.name, '/', 1)
));
