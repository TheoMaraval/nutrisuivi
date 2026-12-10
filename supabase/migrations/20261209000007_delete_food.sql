-- Suppression d'un aliment personnel depuis Mes aliments.
-- Cité par une ligne de repas ou par un favori : il est archivé (les repas gardent leur lien,
-- les favoris restent applicables, check_favorite_items accepte un aliment archivé).
-- Sinon il est supprimé. Renvoie 'archived' ou 'deleted'.
-- security invoker : la RLS limite tout aux aliments de l'utilisateur connecté.
create function public.delete_food(p_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from public.foods where id = p_id and user_id = uid) then
    raise exception 'food_not_found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.meal_items where food_id = p_id and user_id = uid)
    or exists (
      select 1
      from public.favorite_meals f
      cross join lateral jsonb_array_elements(f.items) as lines(item)
      where f.user_id = uid and item ->> 'food_id' = p_id::text
    ) then
    update public.foods set archived = true where id = p_id and user_id = uid;
    return 'archived';
  end if;
  delete from public.foods where id = p_id and user_id = uid;
  return 'deleted';
end;
$$;

revoke execute on function public.delete_food(uuid) from public, anon;
grant execute on function public.delete_food(uuid) to authenticated;
