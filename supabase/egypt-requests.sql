-- Egypt charter packages: requests from the website. The visitor fills in the traveller details; nothing
-- is sent to ETC until the agency presses "Send to ETC" in the Agent panel. Already applied to the live project
-- (migration "egypt_requests").

create table if not exists public.egypt_requests (
  id uuid primary key default gen_random_uuid(),
  ref text not null unique default ('EG-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 6))),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  status text not null default 'new' check (status in ('new', 'sent', 'confirmed', 'declined', 'cancelled', 'failed')),
  lang text not null default 'sq' check (lang in ('sq', 'en')),
  hotel_id text not null,
  hotel_name text,
  room text,
  board text,
  price_eur integer not null check (price_eur > 0),   -- our price for the whole party
  net_amount bigint,                                    -- ETC net price in cents (admin only)
  stay jsonb not null,                                  -- departure, nights, rooms, travellers, flights, transfer, regionId
  rate_key text,                                        -- ETC rate key (admin only; refreshed when sending)
  lead jsonb not null,                                  -- name, phone, email
  travellers jsonb not null,
  notes text check (notes is null or length(notes) <= 500),
  etc_booking_id text,
  etc_status text,
  etc_number text,
  sent_at timestamptz,
  last_error text
);
create index if not exists egypt_requests_created_idx on public.egypt_requests (created_at desc);

alter table public.egypt_requests enable row level security;
create policy "egypt requests admin read" on public.egypt_requests for select to authenticated using (public.is_site_admin());
create policy "egypt requests admin update" on public.egypt_requests for update to authenticated using (public.is_site_admin()) with check (public.is_site_admin());
create policy "egypt requests admin delete" on public.egypt_requests for delete to authenticated using (public.is_site_admin());

-- The website: saves a request for the package the visitor chose (offer ids come from etc-packages).
create or replace function public.egypt_request_create(p_offer uuid, p_lead jsonb, p_travellers jsonb, p_notes text, p_lang text default 'sq')
returns json
language plpgsql security definer set search_path = '' as $$
declare
  o public.etc_offers;
  st jsonb;
  need int;
  adults_needed int;
  adults_given int := 0;
  t jsonb;
  r public.egypt_requests;
  lead_name text := trim(coalesce(p_lead->>'name', ''));
  lead_phone text := trim(coalesce(p_lead->>'phone', ''));
  lead_email text := trim(coalesce(p_lead->>'email', ''));
begin
  perform public.rl_check('egypt_request', 5, interval '1 hour');
  select * into o from public.etc_offers where id = p_offer;
  if not found or o.stay->>'product' <> 'package' then raise exception 'offer_expired'; end if;
  st := o.stay;
  need := (st->>'travellers')::int;

  if length(lead_name) < 2 or length(lead_name) > 80 or length(lead_phone) < 6 or length(lead_phone) > 30
     or length(lead_email) > 120 or (lead_email <> '' and lead_email !~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')
     or length(coalesce(p_notes, '')) > 500 then
    raise exception 'invalid_input';
  end if;
  if jsonb_typeof(p_travellers) <> 'array' or jsonb_array_length(p_travellers) <> need then raise exception 'invalid_travellers'; end if;

  select coalesce(sum((x->>'adults')::int), 0) into adults_needed from jsonb_array_elements(st->'rooms') x;
  for t in select * from jsonb_array_elements(p_travellers) loop
    if t->>'type' not in ('ADL', 'CHD') then raise exception 'invalid_travellers'; end if;
    if length(trim(coalesce(t->>'firstName', ''))) not between 1 and 60
       or length(trim(coalesce(t->>'lastName', ''))) not between 1 and 60
       or coalesce(t->>'birthDate', '') !~ '^\d{4}-\d{2}-\d{2}$'
       or length(trim(coalesce(t->>'passportNumber', ''))) not between 5 and 20
       or coalesce(t->>'passportCountry', '') !~ '^[A-Z]{2}$' then
      raise exception 'invalid_travellers';
    end if;
    if t->>'type' = 'ADL' then
      adults_given := adults_given + 1;
      if t->>'title' not in ('MR', 'MRS', 'MS') then raise exception 'invalid_travellers'; end if;
    end if;
  end loop;
  if adults_given <> adults_needed then raise exception 'invalid_travellers'; end if;

  insert into public.egypt_requests (lang, hotel_id, hotel_name, room, board, price_eur, net_amount, stay, rate_key, lead, travellers, notes)
  values (case when p_lang = 'en' then 'en' else 'sq' end, o.hotel_id, st->>'hotelName', st->>'room', st->>'board', o.price_eur, o.net_amount,
          st, o.rate_key, jsonb_build_object('name', lead_name, 'phone', lead_phone, 'email', nullif(lead_email, '')), p_travellers,
          nullif(trim(coalesce(p_notes, '')), ''))
  returning * into r;
  return json_build_object('ref', r.ref, 'price', r.price_eur);
end;
$$;

revoke all on function public.egypt_request_create(uuid, jsonb, jsonb, text, text) from public;
grant execute on function public.egypt_request_create(uuid, jsonb, jsonb, text, text) to anon, authenticated;

-- Live mode (applied to the live project): payment details and ETC's notes, and a list of webhook events already handled.
alter table public.egypt_requests add column if not exists etc_payment jsonb;   -- ETC's pro-forma: deadline, due, paid, proformaNumber, bank
alter table public.egypt_requests add column if not exists etc_note text;       -- ETC's question (info_requested) or reason for rejection
create table if not exists public.etc_webhook_events (id text primary key, received_at timestamptz not null default now());
alter table public.etc_webhook_events enable row level security;
