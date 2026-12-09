-- Saisie des repas : enregistrement atomique d'un repas, contrôle des lignes des favoris.

-- Crée ou remplace un repas et toutes ses lignes en une seule transaction.
-- security invoker : la RLS et les clés composites s'appliquent comme pour une requête directe.
-- Un identifiant qui appartient à un autre utilisateur fait échouer l'upsert : le chemin UPDATE
-- de ON CONFLICT vérifie la politique USING sur la ligne existante (erreur 42501).
-- La position de chaque ligne est son rang dans p_items.
create function public.save_meal(
  p_id uuid,
  p_eaten_on date,
  p_slot text,
  p_items jsonb,
  p_name text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'meal_items_invalid' using errcode = '22023';
  end if;

  insert into public.meals (id, eaten_on, slot, name)
  values (p_id, p_eaten_on, p_slot, p_name)
  on conflict (id) do update
    set eaten_on = excluded.eaten_on, slot = excluded.slot, name = excluded.name;

  delete from public.meal_items where meal_id = p_id;

  insert into public.meal_items (
    meal_id, food_id, label, quantity_g, kcal, protein, fat, carbs,
    fiber, sugars, salt, sat_fat, overridden, position
  )
  select
    p_id,
    (item ->> 'food_id')::uuid,
    item ->> 'label',
    (item ->> 'quantity_g')::numeric,
    (item ->> 'kcal')::integer,
    (item ->> 'protein')::numeric,
    (item ->> 'fat')::numeric,
    (item ->> 'carbs')::numeric,
    (item ->> 'fiber')::numeric,
    (item ->> 'sugars')::numeric,
    (item ->> 'salt')::numeric,
    (item ->> 'sat_fat')::numeric,
    array(
      select jsonb_array_elements_text(
        case jsonb_typeof(item -> 'overridden')
          when 'array' then item -> 'overridden'
          else '[]'::jsonb
        end
      )
    ),
    (rank - 1)::integer
  from jsonb_array_elements(p_items) with ordinality as lines(item, rank);

  return p_id;
end;
$$;

revoke execute on function public.save_meal(uuid, date, text, jsonb, text) from public, anon;
grant execute on function public.save_meal(uuid, date, text, jsonb, text) to authenticated;

-- favorite_meals.items est du jsonb, sans clé étrangère : chaque ligne doit être un objet
-- (sinon 22023), et tout aliment référencé doit appartenir au propriétaire du favori (sinon 23503,
-- comme la clé composite (food_id, user_id) de meal_items).
-- security invoker : seuls ses propres aliments sont visibles.
create function public.check_favorite_items()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if jsonb_typeof(new.items) is distinct from 'array' or jsonb_array_length(new.items) > 50 then
    raise exception 'favorite_items_invalid' using errcode = '22023';
  end if;
  -- Forme : chaque ligne est un objet ; food_id, s'il est présent, est une chaîne ou null
  -- (clé absente : item -> 'food_id' vaut NULL SQL, la ligne n'est pas refusée).
  if exists (
    select 1
    from jsonb_array_elements(new.items) as lines(item)
    where jsonb_typeof(item) <> 'object'
      or jsonb_typeof(item -> 'food_id') not in ('string', 'null')
  ) then
    raise exception 'favorite_items_invalid' using errcode = '22023';
  end if;
  -- Propriété : tout aliment cité appartient au propriétaire du favori.
  if exists (
    select 1
    from jsonb_array_elements(new.items) as lines(item)
    where jsonb_typeof(item -> 'food_id') = 'string'
      and not exists (
        select 1
        from public.foods f
        where f.id = (item ->> 'food_id')::uuid and f.user_id = new.user_id
      )
  ) then
    raise exception 'favorite_food_not_owned' using errcode = '23503';
  end if;
  return new;
end;
$$;

create trigger check_favorite_items
  before insert or update of items, user_id on public.favorite_meals
  for each row execute function public.check_favorite_items();

-- Fonction de trigger : jamais appelable depuis l'API.
revoke execute on function public.check_favorite_items() from public, anon, authenticated;
