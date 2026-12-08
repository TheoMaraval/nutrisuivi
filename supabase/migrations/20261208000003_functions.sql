-- Totaux par jour SAISI sur une période. L'objectif de chaque jour est résolu côté client
-- (goalForDate) : la règle « avant le premier objectif » n'existe qu'à un seul endroit.
-- Un nutriment supplémentaire inconnu compte pour 0 (spec §5.4).
create function public.daily_summaries(p_from date, p_to date)
returns table (
  day date,
  kcal integer,
  protein numeric,
  fat numeric,
  carbs numeric,
  fiber numeric,
  sugars numeric,
  salt numeric,
  sat_fat numeric,
  entries_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.eaten_on,
    coalesce(sum(i.kcal), 0)::integer,
    coalesce(sum(i.protein), 0),
    coalesce(sum(i.fat), 0),
    coalesce(sum(i.carbs), 0),
    coalesce(sum(i.fiber), 0),
    coalesce(sum(i.sugars), 0),
    coalesce(sum(i.salt), 0),
    coalesce(sum(i.sat_fat), 0),
    count(i.id)::integer
  from public.meals m
  join public.meal_items i on i.meal_id = m.id
  where m.user_id = (select auth.uid())
    and m.eaten_on between p_from and p_to
  group by m.eaten_on
  order by m.eaten_on;
$$;

-- Suppression définitive de son propre compte : la cascade efface toutes ses données.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = uid;
end;
$$;

-- Appel de maintien en activité (workflow anti-pause du plan 6).
create function public.ping()
returns integer
language sql
immutable
set search_path = ''
as $$
  select 1;
$$;

revoke execute on function public.daily_summaries(date, date) from public, anon;
grant execute on function public.daily_summaries(date, date) to authenticated;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.ping() to anon, authenticated;
