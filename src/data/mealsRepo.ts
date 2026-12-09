import type { Meal, MealInput } from '../domain/meals';
import { isIsoDate, type IsoDate } from '../domain/period';
import { isMealSlot } from '../domain/slots';
import { itemFromColumns, itemToColumns } from './columns';
import type { Database } from './database.types';
import { DataError, ensureOk, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type MealRow = Database['public']['Tables']['meals']['Row'];
type ItemRow = Database['public']['Tables']['meal_items']['Row'];
export type MealWithItems = MealRow & { meal_items: ItemRow[] };

export function toMeal(row: MealWithItems): Meal {
  const { eaten_on: eatenOn, slot } = row;
  if (!isIsoDate(eatenOn) || !isMealSlot(slot)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`Repas invalide : « ${eatenOn} » / « ${slot} »`),
    });
  }
  return {
    id: row.id,
    eatenOn,
    slot,
    name: row.name,
    createdAt: row.created_at,
    items: [...row.meal_items].sort((a, b) => a.position - b.position).map(itemFromColumns),
  };
}

export function createMealsRepo(client: AppSupabaseClient) {
  return {
    /**
     * Repas des jours `from` à `to` inclus, avec leurs lignes. Réservé aux courtes périodes
     * (l'écran Jour charge une semaine) : PostgREST plafonne la réponse à 1 000 repas sans le
     * signaler. Historique et Bilan passent par `summariesRepo` (`daily_summaries`).
     */
    async listBetween(from: IsoDate, to: IsoDate): Promise<Meal[]> {
      const rows = unwrap(
        await client
          .from('meals')
          .select('*, meal_items(*)')
          .gte('eaten_on', from)
          .lte('eaten_on', to)
          .order('eaten_on')
          .order('created_at'),
      );
      return rows.map(toMeal);
    },

    /** Crée ou remplace le repas et toutes ses lignes, en une transaction (`save_meal`). */
    async save(meal: MealInput): Promise<void> {
      unwrap(
        await client.rpc('save_meal', {
          p_id: meal.id,
          p_eaten_on: meal.eatenOn,
          p_slot: meal.slot,
          p_items: meal.items.map(itemToColumns),
          p_name: meal.name ?? undefined,
        }),
      );
    },

    async remove(id: string): Promise<void> {
      ensureOk(await client.from('meals').delete().eq('id', id));
    },
  };
}

export type MealsRepo = ReturnType<typeof createMealsRepo>;
