-- Gift vouchers: partial use. A voucher can be used in several steps (for example €50 of a €100 voucher).
-- Already applied to the live project (migration "gift_redemptions"). Run it only once, after gift.sql.

create table if not exists public.gift_redemptions (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.gift_vouchers(id) on delete cascade,
  amount numeric(10,2) not null check (amount > 0),
  note text check (note is null or length(note) <= 200),
  created_at timestamptz not null default now()
);
create index if not exists gift_redemptions_voucher_idx on public.gift_redemptions (voucher_id, created_at);

alter table public.gift_redemptions enable row level security;
create policy "gift redemptions admin read" on public.gift_redemptions for select to authenticated using (public.is_site_admin());

-- Agent panel: use part of a paid voucher. When the whole amount is used, the voucher becomes "used".
create or replace function public.gift_redeem(p_id uuid, p_amount numeric, p_note text default null) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v public.gift_vouchers;
  spent numeric;
begin
  if not public.is_site_admin() then raise exception 'forbidden'; end if;
  select * into v from public.gift_vouchers where id = p_id for update;
  if not found then raise exception 'not_found'; end if;
  if v.status <> 'paid' then raise exception 'bad_transition'; end if;
  if v.expires_at < now() then raise exception 'expired'; end if;
  p_amount := round(coalesce(p_amount, 0), 2);
  if p_amount <= 0 then raise exception 'invalid_amount'; end if;
  select coalesce(sum(amount), 0) into spent from public.gift_redemptions where voucher_id = p_id;
  if spent + p_amount > v.amount then raise exception 'too_much'; end if;
  insert into public.gift_redemptions (voucher_id, amount, note)
  values (p_id, p_amount, nullif(left(trim(coalesce(p_note, '')), 200), ''));
  if spent + p_amount = v.amount then
    update public.gift_vouchers set status = 'used', used_at = now() where id = p_id;
  end if;
  return json_build_object('ok', true, 'used', spent + p_amount, 'balance', v.amount - spent - p_amount);
end;
$$;

-- Agent panel: undo a use that was entered by mistake.
create or replace function public.gift_undo_redeem(p_redemption_id uuid) returns json
language plpgsql security definer set search_path = '' as $$
declare
  r public.gift_redemptions;
begin
  if not public.is_site_admin() then raise exception 'forbidden'; end if;
  select * into r from public.gift_redemptions where id = p_redemption_id for update;
  if not found then raise exception 'not_found'; end if;
  delete from public.gift_redemptions where id = p_redemption_id;
  update public.gift_vouchers set status = 'paid', used_at = null where id = r.voucher_id and status = 'used';
  return json_build_object('ok', true);
end;
$$;

-- "Mark as used" now uses whatever is left on the voucher.
create or replace function public.gift_set_status(p_id uuid, p_status text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v public.gift_vouchers;
  spent numeric;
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
    select coalesce(sum(amount), 0) into spent from public.gift_redemptions where voucher_id = p_id;
    if v.amount - spent > 0 then
      insert into public.gift_redemptions (voucher_id, amount, note) values (p_id, v.amount - spent, 'Rest of the voucher');
    end if;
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

-- The voucher page now also shows what is left and when parts were used (no notes, no buyer phone).
create or replace function public.gift_view(p_code text) returns json
language plpgsql security definer set search_path = '' as $$
declare
  v public.gift_vouchers;
  spent numeric;
  uses json;
begin
  perform public.rl_check('gift_view', 60, interval '1 hour');
  select * into v from public.gift_vouchers where code = upper(trim(p_code));
  if not found or v.status = 'cancelled' then
    return null;
  end if;
  if v.status = 'requested' then
    return json_build_object('status', 'pending');
  end if;
  select coalesce(sum(amount), 0) into spent from public.gift_redemptions where voucher_id = v.id;
  select coalesce(json_agg(json_build_object('amount', amount, 'at', created_at) order by created_at), '[]'::json)
    into uses from public.gift_redemptions where voucher_id = v.id;
  return json_build_object(
    'status', case when v.status = 'used' then 'used'
                   when v.expires_at < now() then 'expired' else 'valid' end,
    'code', v.code, 'amount', v.amount, 'balance', v.amount - spent, 'uses', uses,
    'recipient', v.recipient_name, 'buyer', v.buyer_name, 'message', v.message,
    'lang', v.lang, 'expires_at', v.expires_at);
end;
$$;

revoke all on function public.gift_redeem(uuid, numeric, text) from public;
revoke all on function public.gift_undo_redeem(uuid) from public;
revoke all on function public.gift_set_status(uuid, text) from public;
revoke all on function public.gift_view(text) from public;
grant execute on function public.gift_redeem(uuid, numeric, text) to authenticated;
grant execute on function public.gift_undo_redeem(uuid) to authenticated;
grant execute on function public.gift_set_status(uuid, text) to authenticated;
grant execute on function public.gift_view(text) to anon, authenticated;
