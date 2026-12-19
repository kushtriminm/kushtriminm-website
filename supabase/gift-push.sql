-- Gift vouchers: notifications for the person who holds the voucher. Already applied to the live project
-- (migration "gift_push"). The sender is the send-push Edge Function (audience "gift_holders" + a reminder
-- 30 days before a voucher expires, sent once per voucher by the daily job).

create table if not exists public.gift_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  voucher_id uuid not null references public.gift_vouchers(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  lang text not null default 'sq' check (lang in ('sq', 'en')),
  created_at timestamptz not null default now()
);
create index if not exists gift_push_subscriptions_voucher_idx on public.gift_push_subscriptions (voucher_id);

create table if not exists public.gift_push_log (
  voucher_id uuid not null references public.gift_vouchers(id) on delete cascade,
  kind text not null,
  ref text not null,
  sent_at timestamptz not null default now(),
  primary key (voucher_id, kind, ref)
);

-- Nobody reads these from the browser. Only the Edge Function (service role) does.
alter table public.gift_push_subscriptions enable row level security;
alter table public.gift_push_log enable row level security;

-- The voucher page links this phone to the voucher (the secret code in the link is the proof).
create or replace function public.gift_push_subscribe(p_code text, p_endpoint text, p_p256dh text, p_auth text, p_lang text)
returns boolean
language plpgsql security definer set search_path = '' as $$
declare
  v public.gift_vouchers;
begin
  perform public.rl_check('gift_push', 20, interval '1 hour');
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1000
     or length(coalesce(p_p256dh, '')) not between 1 and 200 or length(coalesce(p_auth, '')) not between 1 and 100 then
    return false;
  end if;
  select * into v from public.gift_vouchers where code = upper(trim(p_code)) and status in ('paid', 'used');
  if not found then return false; end if;
  insert into public.gift_push_subscriptions (voucher_id, endpoint, p256dh, auth, lang)
  values (v.id, p_endpoint, p_p256dh, p_auth, case when p_lang = 'en' then 'en' else 'sq' end)
  on conflict (endpoint) do update
    set voucher_id = excluded.voucher_id, p256dh = excluded.p256dh, auth = excluded.auth, lang = excluded.lang;
  return true;
end;
$$;

create or replace function public.gift_push_unsubscribe(p_code text, p_endpoint text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  perform public.rl_check('gift_push', 20, interval '1 hour');
  delete from public.gift_push_subscriptions s
   using public.gift_vouchers v
   where s.voucher_id = v.id and v.code = upper(trim(p_code)) and s.endpoint = p_endpoint;
  return true;
end;
$$;

revoke all on function public.gift_push_subscribe(text, text, text, text, text) from public;
revoke all on function public.gift_push_unsubscribe(text, text) from public;
grant execute on function public.gift_push_subscribe(text, text, text, text, text) to anon, authenticated;
grant execute on function public.gift_push_unsubscribe(text, text) to anon, authenticated;
