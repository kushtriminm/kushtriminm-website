-- Notifications for the agency (already applied to the live project, migration "admin_notify").
-- admin_push_subscriptions : phones / computers where the Agent panel has notifications switched on
-- trigger on egypt_requests : calls the notify-admin Edge Function (push + email) for every new request

create table if not exists public.admin_push_subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  endpoint text not null unique check (length(endpoint) <= 1000),
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  created_at timestamptz not null default now()
);
alter table public.admin_push_subscriptions enable row level security;   -- only the Edge Function (service role) reads it

create or replace function public.admin_push_subscribe(p_endpoint text, p_p256dh text, p_auth text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_site_admin() then return false; end if;
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1000
     or length(coalesce(p_p256dh, '')) not between 1 and 200 or length(coalesce(p_auth, '')) not between 1 and 100 then
    return false;
  end if;
  insert into public.admin_push_subscriptions (user_id, endpoint, p256dh, auth)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
  return true;
end;
$$;

create or replace function public.admin_push_unsubscribe(p_endpoint text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_site_admin() then return false; end if;
  delete from public.admin_push_subscriptions where endpoint = p_endpoint;
  return true;
end;
$$;

revoke all on function public.admin_push_subscribe(text, text, text) from public, anon;
revoke all on function public.admin_push_unsubscribe(text) from public, anon;
grant execute on function public.admin_push_subscribe(text, text, text) to authenticated;
grant execute on function public.admin_push_unsubscribe(text) to authenticated;

create or replace function public.notify_admin_egypt() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  perform net.http_post(
    url := 'https://zwpgqcdlrjhjtahnsyhw.supabase.co/functions/v1/notify-admin',
    headers := jsonb_build_object('Content-Type', 'application/json',
      'x-cron-secret', (select decrypted_secret from vault.decrypted_secrets where name = 'push_cron_secret')),
    body := jsonb_build_object('kind', 'egypt', 'id', new.id));
  return new;
exception when others then
  return new;   -- a notification problem must never block a customer's request
end;
$$;

drop trigger if exists egypt_requests_notify on public.egypt_requests;
create trigger egypt_requests_notify after insert on public.egypt_requests
  for each row execute function public.notify_admin_egypt();
