-- Sava Tours (Antalya, Bodrum from Prishtina). Already applied to the project; kept here as a record.
-- Edge function: supabase/functions/sava-search (public, with its own checks and rate limit).

-- Hotels seen in the Sava results, with the photo found on the hotel's own website (file in the public bucket site-photos, folder sava/).
create table if not exists public.sava_hotels (
  hotel_key integer primary key,
  name text not null,
  resort text,
  website text,
  image_path text,
  tried_at timestamptz,
  created_at timestamptz default now()
);
alter table public.sava_hotels enable row level security; -- no policies: only the edge function uses it

-- Booking requests from the website. Written only by the edge function (it checks the price again at Sava first).
create table if not exists public.sava_requests (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('TR-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new','contacted','confirmed','cancelled')),
  lang text not null default 'sq',
  dest text not null,
  hotel_key integer not null,
  hotel_name text,
  stars integer,
  resort text,
  board text,
  room text,
  price_eur integer not null,
  stay jsonb not null,
  lead jsonb not null,
  travellers jsonb not null,
  notes text,
  admin_note text
);
alter table public.sava_requests enable row level security;
create policy "sava requests admin read" on public.sava_requests for select to authenticated using (is_site_admin());
create policy "sava requests admin update" on public.sava_requests for update to authenticated using (is_site_admin()) with check (is_site_admin());
create policy "sava requests admin delete" on public.sava_requests for delete to authenticated using (is_site_admin());

-- A new request tells the admins (push + email) through the edge function notify-admin (kind "sava").
create or replace function public.notify_admin_sava() returns trigger
language plpgsql security definer set search_path to '' as $f$
begin
  perform net.http_post(
    url := 'https://zwpgqcdlrjhjtahnsyhw.supabase.co/functions/v1/notify-admin',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')),
    body := jsonb_build_object('kind', 'sava', 'id', new.id));
  return new;
exception when others then
  return new;
end;
$f$;
revoke all on function public.notify_admin_sava() from public, anon, authenticated;
create trigger sava_requests_notify after insert on public.sava_requests for each row execute function public.notify_admin_sava();

-- Photos of the hotels (added later): up to 6 public addresses per hotel, picked from the hotel's website or set by the agent.
alter table public.sava_hotels add column if not exists photos text[] not null default '{}';
alter table public.sava_hotels add column if not exists hidden boolean not null default false;   -- the agent hides the photos of a hotel
alter table public.sava_hotels add column if not exists curated boolean not null default false;  -- the agent set the photos: never searched again
create policy "sava hotels admin read" on public.sava_hotels for select to authenticated using (is_site_admin());
create policy "sava hotels admin update" on public.sava_hotels for update to authenticated using (is_site_admin()) with check (is_site_admin());

-- The best hotels of the season (the cheapest date of each chosen hotel), filled by the function "sava-search" (service role only).
create table if not exists public.sava_best (
  scope text not null,
  hotel_key integer not null,
  ord integer not null,
  name text not null,
  stars integer not null default 0,
  resort text not null default '',
  date date not null,
  nights integer not null,
  price integer not null,
  room text not null default '',
  meal text not null default '',
  tour text not null default '',
  time text not null default '',
  availability text not null default '',
  seats text not null default '',
  updated_at timestamptz not null default now(),
  primary key (scope, hotel_key)
);
alter table public.sava_best enable row level security;

-- Partner agencies book Antalya too (applied: migration "partner_sava_requests"): same price as customers, no commission.
alter table public.sava_requests add column if not exists agency_id uuid references public.agencies(id);
create index if not exists sava_requests_agency_idx on public.sava_requests (agency_id);
-- partner_requests() now returns the Egypt requests (with commission) and the Sava requests (kind = 'sava', no commission);
-- see the live function for the full text.

-- ---------- Egypt merge (ETC + Sava, Hurghada from Skopje) ----------
-- Which Sava hotel is which ETC hotel (checked by hand). Public read, admin write.
create table if not exists public.sava_etc_map (
  sava_key int primary key,
  etc_id text not null
);
alter table public.sava_etc_map enable row level security;
drop policy if exists "sava_etc_map read" on public.sava_etc_map;
create policy "sava_etc_map read" on public.sava_etc_map for select to anon, authenticated using (true);
drop policy if exists "sava_etc_map admin" on public.sava_etc_map;
create policy "sava_etc_map admin" on public.sava_etc_map for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

-- Photo filler: pg_cron job "sava-photos" calls sava_photos_tick() every minute (6 hotels per call)
-- until every hotel has been tried; then it unschedules itself.

-- Nights sold per date, kept for 6 hours so the page does not ask Sava every time (only the edge function reads it).
create table if not exists public.sava_nights (
  scope text not null,
  date text not null,
  nights int[] not null,
  updated_at timestamptz not null default now(),
  primary key (scope, date)
);
alter table public.sava_nights enable row level security;

-- Calendar of departures kept for when Sava answers without one, plus the dates that have no 6-night offer (found by the background scan).
create table if not exists public.sava_dates (
  scope text primary key,
  dates text[] not null default '{}',
  updated_at timestamptz not null default now(),
  empty text[] not null default '{}',
  scanned_at timestamptz
);
alter table public.sava_dates enable row level security; -- no policies: only the edge function (service role) reads and writes it

-- Shared memory of the function sava-search (added later): answers of searches (so the same search is not asked from Sava again) and the pause
-- Sava asks for with its captcha (shared by all instances). Only the edge function (service role) uses them.
create table if not exists public.sava_cache (key text primary key, payload jsonb not null, updated_at timestamptz not null default now());
alter table public.sava_cache enable row level security;
create table if not exists public.sava_block (id integer primary key default 1 check (id = 1), until timestamptz not null default now(), level integer not null default 0, updated_at timestamptz not null default now());
alter table public.sava_block enable row level security;
insert into public.sava_block (id) values (1) on conflict do nothing;
-- Schedule "sava-warm" (every 7 minutes) calls sava-search {"action":"warm","from":"pr","dest":"antalya"}: keeps the first search of each departure town ready.
