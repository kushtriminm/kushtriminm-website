-- Gift vouchers ("Dhuratë"). Already applied to the live project (migration "gift_vouchers").
-- Fixed amounts 50 / 100 / 200 / 500 (or another amount from 20 to 2000), valid 12 months from the day
-- the payment is marked as received, no minimum booking, not refundable. No online payment: the buyer sends a
-- request, the agent gets the money, then marks the voucher as paid in the agent panel.

create table if not exists public.gift_vouchers (
  id uuid primary key default gen_random_uuid(),
  code text not null unique
    default ('G-' || upper(substr(replace(gen_random_uuid()::text, '-', ''), 1, 12))),
  amount numeric(10,2) not null check (amount >= 20 and amount <= 2000),
  buyer_name text not null check (length(buyer_name) between 1 and 80),
  buyer_phone text not null check (length(buyer_phone) between 6 and 30),
  recipient_name text not null check (length(recipient_name) between 1 and 80),
  message text check (message is null or length(message) <= 300),
  lang text not null default 'sq' check (lang in ('sq', 'en')),
  status text not null default 'requested' check (status in ('requested', 'paid', 'used', 'cancelled')),
  created_at timestamptz not null default now(),
  paid_at timestamptz,
  expires_at timestamptz,
  used_at timestamptz,
  note text check (note is null or length(note) <= 500)
);
create index if not exists gift_vouchers_status_idx on public.gift_vouchers (status, created_at desc);

alter table public.gift_vouchers enable row level security;

-- Only the site admin can read or change vouchers directly. Visitors use the functions below.
create policy "gift admin read" on public.gift_vouchers for select to authenticated using (public.is_site_admin());
create policy "gift admin update" on public.gift_vouchers for update to authenticated using (public.is_site_admin()) with check (public.is_site_admin());
create policy "gift admin delete" on public.gift_vouchers for delete to authenticated using (public.is_site_admin());

-- A visitor asks for a voucher. Returns the code to mention on WhatsApp.
create or replace function public.gift_request(
  p_amount numeric, p_buyer text, p_phone text, p_recipient text, p_message text, p_lang text default 'sq'
) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v public.gift_vouchers;
begin
  perform public.rl_check('gift_request', 5, interval '1 hour');
  if p_amount is null or p_amount < 20 or p_amount > 2000 or p_amount <> trunc(p_amount) then
    raise exception 'invalid_amount';
  end if;
  if length(trim(coalesce(p_buyer, ''))) < 1 or length(p_buyer) > 80
     or length(trim(coalesce(p_recipient, ''))) < 1 or length(p_recipient) > 80
     or length(trim(coalesce(p_phone, ''))) < 6 or length(p_phone) > 30
     or length(coalesce(p_message, '')) > 300 then
    raise exception 'invalid_input';
  end if;
  insert into public.gift_vouchers (amount, buyer_name, buyer_phone, recipient_name, message, lang)
  values (p_amount, trim(p_buyer), trim(p_phone), trim(p_recipient),
          nullif(trim(coalesce(p_message, '')), ''), case when p_lang = 'en' then 'en' else 'sq' end)
  returning * into v;
  return json_build_object('code', v.code, 'amount', v.amount);
end;
$$;

-- The voucher page: only a voucher that has been paid (or used) is shown; nothing about the buyer's phone.
create or replace function public.gift_view(p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v public.gift_vouchers;
begin
  perform public.rl_check('gift_view', 60, interval '1 hour');
  select * into v from public.gift_vouchers where code = upper(trim(p_code));
  if not found or v.status = 'cancelled' then
    return null;
  end if;
  if v.status = 'requested' then
    return json_build_object('status', 'pending');
  end if;
  return json_build_object(
    'status', case when v.status = 'used' then 'used'
                   when v.expires_at < now() then 'expired' else 'valid' end,
    'code', v.code, 'amount', v.amount, 'recipient', v.recipient_name,
    'buyer', v.buyer_name, 'message', v.message, 'lang', v.lang, 'expires_at', v.expires_at);
end;
$$;

-- Agent panel: mark a voucher paid / used / cancelled.
create or replace function public.gift_set_status(p_id uuid, p_status text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v public.gift_vouchers;
begin
  if not public.is_site_admin() then raise exception 'forbidden'; end if;
  select * into v from public.gift_vouchers where id = p_id for update;
  if not found then raise exception 'not_found'; end if;

  if p_status = 'paid' then
    if v.status not in ('requested', 'cancelled') then raise exception 'bad_transition'; end if;
    update public.gift_vouchers
       set status = 'paid', paid_at = now(), expires_at = now() + interval '12 months', used_at = null
     where id = p_id;
  elsif p_status = 'used' then
    if v.status <> 'paid' or v.expires_at < now() then raise exception 'bad_transition'; end if;
    update public.gift_vouchers set status = 'used', used_at = now() where id = p_id;
  elsif p_status = 'cancelled' then
    if v.status in ('used') then raise exception 'bad_transition'; end if;
    update public.gift_vouchers set status = 'cancelled' where id = p_id;
  else
    raise exception 'bad_status';
  end if;
  return json_build_object('ok', true);
end;
$$;

revoke all on function public.gift_request(numeric, text, text, text, text, text) from public;
revoke all on function public.gift_view(text) from public;
revoke all on function public.gift_set_status(uuid, text) from public;
grant execute on function public.gift_request(numeric, text, text, text, text, text) to anon, authenticated;
grant execute on function public.gift_view(text) to anon, authenticated;
grant execute on function public.gift_set_status(uuid, text) to authenticated;
