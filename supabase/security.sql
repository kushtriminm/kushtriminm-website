-- Security hardening for the kushtrimi-newsletter Supabase project.
-- Already applied (migration "security_hardening_rate_limits"). Kept here as a record.
--
-- 1. rate_limit_hits + rl_check(): a small "too many requests" guard inside the database,
--    keyed on the visitor's address (cf-connecting-ip / x-forwarded-for sent by Supabase).
-- 2. loyalty_signup: max 5 sign-ups per hour per address, size limits on every field.
-- 3. newsletter: before-insert trigger (max 60 per hour per address, lower-cases the email)
--    and a CHECK that new rows hold a valid email of at most 254 characters.
-- 4. The admin-only functions (add stamp, redeem voucher, progress list, is_site_admin) can no
--    longer be called by visitors at all (they also check is_site_admin() inside).
-- 5. Bucket "site-photos": only images, max 8 MB per file (uploads are shrunk to ~2000 px first).
--
-- Still to switch on in the Supabase dashboard (cannot be done with SQL):
--   Authentication > Providers > Email > "Prevent use of leaked passwords"
--   Authentication > Policies: minimum password length 12
--   Authentication > Multi-factor: turn on TOTP for the admin account
--
-- The full SQL of steps 1-4 is in the migration history of the project; step 5 is below.

update storage.buckets
   set file_size_limit = 8388608,
       allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp']
 where id = 'site-photos';
