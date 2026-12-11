-- =====================================================================
-- Kushtrimi NM: loyalty club (stamp card)
-- Adds NEW tables only. Safe to run more than once.
-- Needs public.is_site_admin() from agent-panel.sql.
-- =====================================================================

-- 1. The rules. One row. Change the numbers here (or from the panel later).
create table if not exists public.loyalty_settings (
  id                 int primary key default 1 check (id = 1),
  stamps_required    int     not null default 9   check (stamps_required > 0),
  voucher_value      numeric not null default 25  check (voucher_value >= 0),
  min_amount         numeric not null default 100 check (min_amount >= 0),
  voucher_valid_days int,                          -- empty = never expires
  referral_stamp     boolean not null default true,
  updated_at         timestamptz not null default now()
);
insert into public.loyalty_settings (id) values (1) on conflict do nothing;

-- 2. Members
create sequence if not exists public.loyalty_member_seq start 1;

create table if not exists public.loyalty_members (
  id                uuid primary key default gen_random_uuid(),
  member_code       text not null unique
                    default ('KNM-' || lpad(nextval('public.loyalty_member_seq')::text, 6, '0')),
  card_token        text not null unique
                    default replace(gen_random_uuid()::text, '-', ''),
  referral_code     text not null unique
                    default upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8)),
  first_name        text not null,
  last_name         text not null,
  email             text not null,
  phone             text not null,
  referred_by       uuid references public.loyalty_members (id) on delete set null,
  consent_marketing boolean not null default false,
  consent_at        timestamptz,
  user_id           uuid references auth.users (id) on delete set null,
  created_at        timestamptz not null default now()
);
create unique index if not exists loyalty_members_email_key on public.loyalty_members (lower(email));
create index if not exists loyalty_members_phone_idx on public.loyalty_members (phone);
create index if not exists loyalty_members_referred_idx on public.loyalty_members (referred_by);

-- 3. Stamps (one row per stamp, never edited)
create table if not exists public.loyalty_stamps (
  id               uuid primary key default gen_random_uuid(),
  member_id        uuid not null references public.loyalty_members (id) on delete cascade,
  kind             text not null check (kind in ('booking', 'referral', 'bonus')),
  booking_ref      text,
  amount           numeric,
  currency         text,
  source_member_id uuid references public.loyalty_members (id) on delete set null,
  note             text,
  added_by         uuid references auth.users (id) on delete set null,
  created_at       timestamptz not null default now()
);
create index if not exists loyalty_stamps_member_idx on public.loyalty_stamps (member_id);
create unique index if not exists loyalty_stamps_booking_ref_key
  on public.loyalty_stamps (lower(booking_ref)) where booking_ref is not null;
create unique index if not exists loyalty_stamps_referral_key
  on public.loyalty_stamps (member_id, source_member_id) where kind = 'referral';

-- 4. Vouchers (one per finished card)
create table if not exists public.loyalty_vouchers (
  id         uuid primary key default gen_random_uuid(),
  member_id  uuid not null references public.loyalty_members (id) on delete cascade,
  code       text not null unique
             default ('V-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 8))),
  value      numeric not null,
  cycle      int not null,
  issued_at  timestamptz not null default now(),
  expires_at timestamptz,
  used_at    timestamptz,
  used_by    uuid references auth.users (id) on delete set null,
  unique (member_id, cycle)
);

-- 5. Row level security: visitors can read nothing directly.
alter table public.loyalty_settings enable row level security;
alter table public.loyalty_members  enable row level security;
alter table public.loyalty_stamps   enable row level security;
alter table public.loyalty_vouchers enable row level security;

drop policy if exists "anyone reads rules" on public.loyalty_settings;
create policy "anyone reads rules" on public.loyalty_settings
  for select to anon, authenticated using (true);

drop policy if exists "admin manages rules" on public.loyalty_settings;
create policy "admin manages rules" on public.loyalty_settings
  for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

drop policy if exists "admin manages members" on public.loyalty_members;
create policy "admin manages members" on public.loyalty_members
  for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

drop policy if exists "admin manages stamps" on public.loyalty_stamps;
create policy "admin manages stamps" on public.loyalty_stamps
  for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

drop policy if exists "admin manages vouchers" on public.loyalty_vouchers;
create policy "admin manages vouchers" on public.loyalty_vouchers
  for all to authenticated using (public.is_site_admin()) with check (public.is_site_admin());

-- 6. Functions

-- Internal: after a stamp, issue the voucher if a card just filled up.
create or replace function public.loyalty_after_stamp(p_member uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  s public.loyalty_settings;
  total int;
begin
  select * into s from public.loyalty_settings where id = 1;
  select count(*) into total from public.loyalty_stamps where member_id = p_member;
  if total > 0 and total % s.stamps_required = 0 then
    insert into public.loyalty_vouchers (member_id, value, cycle, expires_at)
    values (
      p_member, s.voucher_value, total / s.stamps_required,
      case when s.voucher_valid_days is not null
           then now() + make_interval(days => s.voucher_valid_days) end
    )
    on conflict (member_id, cycle) do nothing;
  end if;
end;
$$;

-- Public: sign up. Returns the secret card link token.
create or replace function public.loyalty_signup(
  p_first text, p_last text, p_email text, p_phone text,
  p_consent boolean default false, p_ref text default null
)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare
  v_ref uuid;
  m public.loyalty_members;
begin
  if length(trim(coalesce(p_first, ''))) < 1 or length(trim(coalesce(p_last, ''))) < 1
     or length(trim(coalesce(p_phone, ''))) < 6 then
    raise exception 'invalid_input';
  end if;
  if coalesce(p_email, '') !~* '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$' then
    raise exception 'invalid_email';
  end if;
  if exists (select 1 from public.loyalty_members where lower(email) = lower(trim(p_email))) then
    raise exception 'email_exists';
  end if;
  if p_ref is not null and length(trim(p_ref)) > 0 then
    select id into v_ref from public.loyalty_members where referral_code = upper(trim(p_ref));
  end if;
  insert into public.loyalty_members
    (first_name, last_name, email, phone, consent_marketing, consent_at, referred_by)
  values
    (trim(p_first), trim(p_last), lower(trim(p_email)), trim(p_phone),
     coalesce(p_consent, false), case when p_consent then now() end, v_ref)
  returning * into m;
  return json_build_object('card_token', m.card_token, 'member_code', m.member_code);
end;
$$;

-- Public: the card, found by its secret token.
create or replace function public.loyalty_get_card(p_token text)
returns json
language plpgsql stable security definer
set search_path = ''
as $$
declare
  m public.loyalty_members;
  s public.loyalty_settings;
  total int;
begin
  select * into m from public.loyalty_members where card_token = p_token;
  if not found then return null; end if;
  select * into s from public.loyalty_settings where id = 1;
  select count(*) into total from public.loyalty_stamps where member_id = m.id;
  return json_build_object(
    'first_name', m.first_name,
    'last_name', m.last_name,
    'member_code', m.member_code,
    'referral_code', m.referral_code,
    'stamps_total', total,
    'stamps_in_card', total % s.stamps_required,
    'stamps_required', s.stamps_required,
    'cards_completed', total / s.stamps_required,
    'voucher_value', s.voucher_value,
    'min_amount', s.min_amount,
    'referrals', (select count(*) from public.loyalty_members where referred_by = m.id),
    'vouchers', coalesce((
      select json_agg(json_build_object(
        'code', v.code, 'value', v.value, 'issued_at', v.issued_at,
        'expires_at', v.expires_at, 'used_at', v.used_at) order by v.issued_at desc)
      from public.loyalty_vouchers v where v.member_id = m.id), '[]'::json)
  );
end;
$$;

-- Staff: add a stamp for a booking. Enforces the minimum amount.
create or replace function public.loyalty_add_stamp(
  p_member uuid, p_booking_ref text, p_amount numeric,
  p_currency text default 'EUR', p_note text default null
)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare
  s public.loyalty_settings;
  v_ref uuid;
begin
  if not public.is_site_admin() then raise exception 'forbidden'; end if;
  select * into s from public.loyalty_settings where id = 1;
  if p_amount is null or p_amount < s.min_amount then raise exception 'below_minimum'; end if;

  insert into public.loyalty_stamps (member_id, kind, booking_ref, amount, currency, note, added_by)
  values (p_member, 'booking', nullif(trim(p_booking_ref), ''), p_amount, upper(p_currency), p_note, auth.uid());
  perform public.loyalty_after_stamp(p_member);

  -- The friend who invited this member earns a stamp on the first qualifying booking.
  select referred_by into v_ref from public.loyalty_members where id = p_member;
  if v_ref is not null and s.referral_stamp
     and (select count(*) from public.loyalty_stamps where member_id = p_member and kind = 'booking') = 1 then
    insert into public.loyalty_stamps (member_id, kind, source_member_id, note, added_by)
    values (v_ref, 'referral', p_member, 'Friend made a first booking', auth.uid())
    on conflict (member_id, source_member_id) where kind = 'referral' do nothing;
    perform public.loyalty_after_stamp(v_ref);
  end if;

  return json_build_object('ok', true);
end;
$$;

-- Staff: mark a voucher as used.
create or replace function public.loyalty_redeem_voucher(p_code text)
returns json
language plpgsql security definer
set search_path = ''
as $$
declare
  n int;
begin
  if not public.is_site_admin() then raise exception 'forbidden'; end if;
  update public.loyalty_vouchers
     set used_at = now(), used_by = auth.uid()
   where code = upper(trim(p_code)) and used_at is null
     and (expires_at is null or expires_at > now());
  get diagnostics n = row_count;
  if n = 0 then raise exception 'voucher_invalid'; end if;
  return json_build_object('ok', true);
end;
$$;

-- 7. Who may call what
revoke all on function public.loyalty_after_stamp(uuid) from public, anon, authenticated;
revoke all on function public.loyalty_signup(text, text, text, text, boolean, text) from public;
revoke all on function public.loyalty_get_card(text) from public;
revoke all on function public.loyalty_add_stamp(uuid, text, numeric, text, text) from public;
revoke all on function public.loyalty_redeem_voucher(text) from public;
grant execute on function public.loyalty_signup(text, text, text, text, boolean, text) to anon, authenticated;
grant execute on function public.loyalty_get_card(text) to anon, authenticated;
grant execute on function public.loyalty_add_stamp(uuid, text, numeric, text, text) to authenticated;
grant execute on function public.loyalty_redeem_voucher(text) to authenticated;

-- 8. Card validity. A card is valid for card_valid_months months from its first stamp.
-- If it is not full by then, it starts again from zero (the old stamps stay in the history).
-- Leave card_valid_months empty for cards that never run out.
alter table public.loyalty_settings add column if not exists card_valid_months int default 6;

-- Internal: where a member stands on the current card.
create or replace function public.loyalty_progress(p_member uuid)
returns json
language plpgsql stable security definer
set search_path = ''
as $$
declare
  s public.loyalty_settings;
  r record;
  v_in int := 0;
  v_done int := 0;
  v_start timestamptz;
  v_span interval;
begin
  select * into s from public.loyalty_settings where id = 1;
  v_span := case when s.card_valid_months is not null
                 then make_interval(months => s.card_valid_months) end;
  for r in select created_at from public.loyalty_stamps where member_id = p_member order by created_at, id loop
    if v_start is not null and v_span is not null and r.created_at > v_start + v_span then
      v_in := 0; v_start := null;            -- the card ran out: a new one starts with this stamp
    end if;
    if v_start is null then v_start := r.created_at; end if;
    v_in := v_in + 1;
    if v_in >= s.stamps_required then
      v_done := v_done + 1; v_in := 0; v_start := null;
    end if;
  end loop;
  if v_start is not null and v_span is not null and now() > v_start + v_span then
    v_in := 0; v_start := null;              -- the card has run out and no new stamp has come yet
  end if;
  return json_build_object(
    'in_card', v_in, 'completed', v_done, 'started_at', v_start,
    'expires_at', case when v_start is not null and v_span is not null then v_start + v_span end);
end;
$$;

-- Issue the voucher when a card has just been filled in time.
create or replace function public.loyalty_after_stamp(p_member uuid)
returns void
language plpgsql security definer
set search_path = ''
as $$
declare
  s public.loyalty_settings;
  p json;
begin
  select * into s from public.loyalty_settings where id = 1;
  p := public.loyalty_progress(p_member);
  if (p->>'completed')::int > 0 then
    insert into public.loyalty_vouchers (member_id, value, cycle, expires_at)
    values (
      p_member, s.voucher_value, (p->>'completed')::int,
      case when s.voucher_valid_days is not null
           then now() + make_interval(days => s.voucher_valid_days) end
    )
    on conflict (member_id, cycle) do nothing;
  end if;
end;
$$;

-- Public: the card, found by its secret token (now with the validity date).
create or replace function public.loyalty_get_card(p_token text)
returns json
language plpgsql stable security definer
set search_path = ''
as $$
declare
  m public.loyalty_members;
  s public.loyalty_settings;
  p json;
  total int;
begin
  select * into m from public.loyalty_members where card_token = p_token;
  if not found then return null; end if;
  select * into s from public.loyalty_settings where id = 1;
  select count(*) into total from public.loyalty_stamps where member_id = m.id;
  p := public.loyalty_progress(m.id);
  return json_build_object(
    'first_name', m.first_name,
    'last_name', m.last_name,
    'member_code', m.member_code,
    'referral_code', m.referral_code,
    'stamps_total', total,
    'stamps_in_card', (p->>'in_card')::int,
    'stamps_required', s.stamps_required,
    'cards_completed', (p->>'completed')::int,
    'card_expires_at', p->>'expires_at',
    'card_valid_months', s.card_valid_months,
    'voucher_value', s.voucher_value,
    'min_amount', s.min_amount,
    'referrals', (select count(*) from public.loyalty_members where referred_by = m.id),
    'vouchers', coalesce((
      select json_agg(json_build_object(
        'code', v.code, 'value', v.value, 'issued_at', v.issued_at,
        'expires_at', v.expires_at, 'used_at', v.used_at) order by v.issued_at desc)
      from public.loyalty_vouchers v where v.member_id = m.id), '[]'::json)
  );
end;
$$;

-- Staff: where every member stands on the current card.
create or replace function public.loyalty_progress_all()
returns table (member_id uuid, in_card int, completed int, expires_at timestamptz)
language plpgsql stable security definer
set search_path = ''
as $$
begin
  if not public.is_site_admin() then raise exception 'forbidden'; end if;
  return query
    select m.id, (x.p->>'in_card')::int, (x.p->>'completed')::int, (x.p->>'expires_at')::timestamptz
    from public.loyalty_members m
    cross join lateral (select public.loyalty_progress(m.id) as p) x;
end;
$$;

revoke all on function public.loyalty_progress(uuid) from public, anon, authenticated;
revoke all on function public.loyalty_after_stamp(uuid) from public, anon, authenticated;
revoke all on function public.loyalty_progress_all() from public, anon;
grant execute on function public.loyalty_progress_all() to authenticated;
grant execute on function public.loyalty_get_card(text) to anon, authenticated;

-- 9. Log in again on a new phone (already applied: migration "loyalty_recover_card").
-- E-mail + phone (last 8 digits) must both match. A wrong guess returns null and counts toward
-- the limit of 8 tries per hour per address (see supabase/security.sql for rl_check).
-- create or replace function public.loyalty_recover(p_email text, p_phone text) ... (see the migration)
