-- Inscription : l'allowlist et le consentement sont imposés par la base, pas seulement par l'interface.

-- Refuse toute création de compte dont l'email n'est pas dans allowed_emails.
create function public.enforce_allowed_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.allowed_emails where email = lower(btrim(new.email))
  ) then
    raise exception 'email_not_allowed' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger enforce_allowed_email
  before insert on auth.users
  for each row execute function public.enforce_allowed_email();

-- Exige le consentement explicite, crée le profil horodaté et copie le catalogue dans les aliments.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'consent', 'false') <> 'true' then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;

  insert into public.profiles (user_id, display_name, consented_at)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    now()
  );

  insert into public.foods (
    user_id, name, category, kcal, protein, fat, carbs,
    fiber, sugars, salt, sat_fat, default_portion_g
  )
  select
    new.id, name, category, kcal, protein, fat, carbs,
    fiber, sugars, salt, sat_fat, default_portion_g
  from public.food_catalog;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Fonctions de trigger : jamais appelables depuis l'API.
revoke execute on function public.enforce_allowed_email() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
