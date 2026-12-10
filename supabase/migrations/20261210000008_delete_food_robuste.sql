-- delete_food plus robuste (revue du plan 5, partie B) :
-- - l'aliment est verrouillé avant les vérifications : un favori ou un repas commité entre-temps
--   par un autre appareil est vu par les `exists` qui suivent (READ COMMITTED) ;
-- - food_id est comparé comme uuid, pas comme texte (une autre écriture valide du même uuid,
--   acceptée par check_favorite_items, ne passe plus à travers) ;
-- - une ligne de repas insérée malgré tout entre la vérification et la suppression fait échouer
--   la clé étrangère : l'aliment est alors archivé au lieu de renvoyer une erreur.
-- Même signature : les droits (authenticated seulement) sont conservés.
create or replace function public.delete_food(p_id uuid)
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
  perform 1 from public.foods where id = p_id and user_id = uid for update;
  if not found then
    raise exception 'food_not_found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.meal_items where food_id = p_id and user_id = uid)
    or exists (
      select 1
      from public.favorite_meals f
      cross join lateral jsonb_array_elements(f.items) as lines(item)
      where f.user_id = uid
        and case
          when jsonb_typeof(item -> 'food_id') = 'string' then (item ->> 'food_id')::uuid
        end = p_id
    ) then
    update public.foods set archived = true where id = p_id and user_id = uid;
    return 'archived';
  end if;
  begin
    delete from public.foods where id = p_id and user_id = uid;
  exception when foreign_key_violation then
    update public.foods set archived = true where id = p_id and user_id = uid;
    return 'archived';
  end;
  return 'deleted';
end;
$$;
