-- ============================================================
-- KANAM LOGISTICS — for the phone app's newer parts
-- Run after 06-roads.sql. Safe to re-run.
--
-- rice_sales: the buyer's phone (receipts and reminders on WhatsApp/SMS),
--   the day it was paid and the payment's reference (an M-Pesa code).
-- road_photos: photos from site, by project and day, as evidence of work
--   done (for the client, e.g. KERRA). Private "road-photos" bucket,
--   for sales staff and admins, like the ledgers.
-- ============================================================

alter table public.rice_sales add column if not exists phone   text not null default '';
alter table public.rice_sales add column if not exists paid_on date;
alter table public.rice_sales add column if not exists paid_ref text not null default '';

create table if not exists public.road_photos (
  id         uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.road_projects(id) on delete cascade,
  taken_on   date not null default current_date,
  path       text not null unique,            -- in the "road-photos" bucket
  caption    text not null default '',
  lat        numeric,
  lng        numeric,
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now()
);
create index if not exists road_photos_project_idx on public.road_photos (project_id, taken_on);

alter table public.road_photos enable row level security;
drop policy if exists "sales staff manage road photos" on public.road_photos;
create policy "sales staff manage road photos" on public.road_photos for all
  using (public.can_sell()) with check (public.can_sell());
grant select, insert, update, delete on public.road_photos to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('road-photos', 'road-photos', false, 10485760, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do update set public = false, file_size_limit = excluded.file_size_limit, allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "road-photos: sales read" on storage.objects;
create policy "road-photos: sales read" on storage.objects for select to authenticated
  using (bucket_id = 'road-photos' and public.can_sell());
drop policy if exists "road-photos: sales upload" on storage.objects;
create policy "road-photos: sales upload" on storage.objects for insert to authenticated
  with check (bucket_id = 'road-photos' and public.can_sell());
drop policy if exists "road-photos: sales delete" on storage.objects;
create policy "road-photos: sales delete" on storage.objects for delete to authenticated
  using (bucket_id = 'road-photos' and public.can_sell());
