-- Inscription ouverte à tous : l'allowlist disparaît.
-- La vérification de l'email (« Confirm email », côté Supabase Auth) prouve que l'adresse
-- appartient bien à la personne ; le consentement reste imposé par handle_new_user.
drop trigger if exists enforce_allowed_email on auth.users;
drop function if exists public.enforce_allowed_email();
drop table if exists public.allowed_emails;
