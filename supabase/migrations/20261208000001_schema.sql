-- NutriSuivi — schéma applicatif.
-- Chaque table applicative appartient à un utilisateur (user_id) : la RLS n'expose que ses lignes.
-- Valeurs nutritionnelles : kcal en entier, le reste en grammes numeric(7,1).

-- Emails autorisés à s'inscrire : géré depuis le tableau de bord, aucun accès client.
create table public.allowed_emails (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%')
);
alter table public.allowed_emails enable row level security;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 80),
  tolerance_kcal_pct integer not null default 10 check (tolerance_kcal_pct between 1 and 50),
  tolerance_macro_pct integer not null default 15 check (tolerance_macro_pct between 1 and 50),
  extra_nutrients text[] not null default '{}'
    check (extra_nutrients <@ array['fiber', 'sugars', 'salt', 'sat_fat']::text[]),
  consented_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  effective_from date not null,
  kcal integer not null check (kcal between 1 and 9999),
  protein numeric(7, 1) not null check (protein > 0 and protein <= 9999),
  fat numeric(7, 1) not null check (fat > 0 and fat <= 9999),
  carbs numeric(7, 1) not null check (carbs > 0 and carbs <= 9999),
  fiber numeric(7, 1) check (fiber between 0 and 9999),
  sugars numeric(7, 1) check (sugars between 0 and 9999),
  salt numeric(7, 1) check (salt between 0 and 9999),
  sat_fat numeric(7, 1) check (sat_fat between 0 and 9999),
  created_at timestamptz not null default now(),
  unique (user_id, effective_from)
);
alter table public.goals enable row level security;

-- Catalogue global en lecture seule : sert à initialiser les aliments de chaque nouvel utilisateur.
create table public.food_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  category text not null check (category in (
    'feculents', 'proteines', 'laitiers', 'legumineuses',
    'legumes', 'fruits', 'matieres_grasses', 'divers'
  )),
  kcal integer not null check (kcal between 0 and 9999),
  protein numeric(7, 1) not null check (protein between 0 and 9999),
  fat numeric(7, 1) not null check (fat between 0 and 9999),
  carbs numeric(7, 1) not null check (carbs between 0 and 9999),
  fiber numeric(7, 1) check (fiber between 0 and 9999),
  sugars numeric(7, 1) check (sugars between 0 and 9999),
  salt numeric(7, 1) check (salt between 0 and 9999),
  sat_fat numeric(7, 1) check (sat_fat between 0 and 9999),
  default_portion_g numeric(6, 1) check (default_portion_g > 0 and default_portion_g <= 5000)
);
alter table public.food_catalog enable row level security;

-- Aliments personnels, valeurs pour 100 g. Un aliment déjà utilisé s'archive au lieu d'être supprimé.
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null check (category in (
    'feculents', 'proteines', 'laitiers', 'legumineuses',
    'legumes', 'fruits', 'matieres_grasses', 'divers'
  )),
  kcal integer not null check (kcal between 0 and 9999),
  protein numeric(7, 1) not null check (protein between 0 and 9999),
  fat numeric(7, 1) not null check (fat between 0 and 9999),
  carbs numeric(7, 1) not null check (carbs between 0 and 9999),
  fiber numeric(7, 1) check (fiber between 0 and 9999),
  sugars numeric(7, 1) check (sugars between 0 and 9999),
  salt numeric(7, 1) check (salt between 0 and 9999),
  sat_fat numeric(7, 1) check (sat_fat between 0 and 9999),
  default_portion_g numeric(6, 1) check (default_portion_g > 0 and default_portion_g <= 5000),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index foods_user_id_idx on public.foods (user_id);
alter table public.foods enable row level security;

create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on date not null,
  slot text not null check (slot in ('breakfast', 'lunch', 'dinner', 'snack')),
  name text check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index meals_user_day_idx on public.meals (user_id, eaten_on);
alter table public.meals enable row level security;

-- Lignes d'un repas : valeurs FINALES figées à la saisie. food_id null = saisie rapide.
create table public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  food_id uuid,
  label text not null check (char_length(label) between 1 and 80),
  quantity_g numeric(6, 1) check (quantity_g > 0 and quantity_g <= 5000),
  kcal integer not null check (kcal between 0 and 9999),
  protein numeric(7, 1) not null check (protein between 0 and 9999),
  fat numeric(7, 1) not null check (fat between 0 and 9999),
  carbs numeric(7, 1) not null check (carbs between 0 and 9999),
  fiber numeric(7, 1) check (fiber between 0 and 9999),
  sugars numeric(7, 1) check (sugars between 0 and 9999),
  salt numeric(7, 1) check (salt between 0 and 9999),
  sat_fat numeric(7, 1) check (sat_fat between 0 and 9999),
  overridden text[] not null default '{}' check (overridden <@ array[
    'kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugars', 'salt', 'sat_fat'
  ]::text[]),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  -- Clés composites : le repas et l'aliment référencés appartiennent forcément au même utilisateur.
  foreign key (meal_id, user_id) references public.meals (id, user_id) on delete cascade,
  foreign key (food_id, user_id) references public.foods (id, user_id)
);
create index meal_items_meal_idx on public.meal_items (meal_id, user_id);
create index meal_items_food_idx on public.meal_items (food_id, user_id);
create index meal_items_user_idx on public.meal_items (user_id);
alter table public.meal_items enable row level security;

create table public.favorite_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  default_slot text check (default_slot in ('breakfast', 'lunch', 'dinner', 'snack')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now()
);
create index favorite_meals_user_idx on public.favorite_meals (user_id);
alter table public.favorite_meals enable row level security;

-- Droits : rien pour anon ; le strict nécessaire pour authenticated, la RLS filtre ensuite les lignes.
revoke all on table
  public.allowed_emails, public.profiles, public.goals, public.food_catalog,
  public.foods, public.meals, public.meal_items, public.favorite_meals
from anon, authenticated;

grant select on public.profiles to authenticated;
-- Ni user_id ni consented_at ne sont modifiables par l'utilisateur.
grant update (display_name, tolerance_kcal_pct, tolerance_macro_pct, extra_nutrients)
  on public.profiles to authenticated;
grant select on public.food_catalog to authenticated;
grant select, insert, update, delete on
  public.goals, public.foods, public.meals, public.meal_items, public.favorite_meals
to authenticated;

-- Politiques : (select auth.uid()) est évalué une fois par requête et non par ligne.
create policy profiles_select_own on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy food_catalog_read on public.food_catalog
  for select to authenticated using (true);

create policy goals_own on public.goals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy foods_own on public.foods
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy meals_own on public.meals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy meal_items_own on public.meal_items
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy favorite_meals_own on public.favorite_meals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
