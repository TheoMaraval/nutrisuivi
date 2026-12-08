import type { Goal } from '../domain/goals';
import { roundNutrient, type ExtraNutrient, type Nutrients } from '../domain/nutrients';
import { isIsoDate, type IsoDate } from '../domain/period';
import type { Database } from './database.types';
import { DataError, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type GoalRow = Database['public']['Tables']['goals']['Row'];

export function toGoal(row: GoalRow): Goal {
  if (!isIsoDate(row.effective_from)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`effective_from invalide : « ${row.effective_from} »`),
    });
  }
  return {
    effectiveFrom: row.effective_from,
    values: {
      kcal: row.kcal,
      protein: row.protein,
      fat: row.fat,
      carbs: row.carbs,
      fiber: row.fiber,
      sugars: row.sugars,
      salt: row.salt,
      sat_fat: row.sat_fat,
    },
  };
}

function extra(key: ExtraNutrient, values: Nutrients): number | null {
  const value = values[key];
  return value == null ? null : roundNutrient(key, value);
}

export function createGoalsRepo(client: AppSupabaseClient) {
  return {
    async list(): Promise<Goal[]> {
      const rows = unwrap(await client.from('goals').select('*').order('effective_from'));
      return rows.map(toGoal);
    },

    /** Crée l'objectif à cette date d'effet, ou remplace celui qui existe déjà à cette date. */
    async save(effectiveFrom: IsoDate, values: Nutrients): Promise<Goal> {
      if (!isIsoDate(effectiveFrom)) {
        throw new RangeError(`Date d'effet invalide : « ${effectiveFrom} »`);
      }
      const row = unwrap<GoalRow>(
        await client
          .from('goals')
          .upsert(
            {
              effective_from: effectiveFrom,
              kcal: roundNutrient('kcal', values.kcal),
              protein: roundNutrient('protein', values.protein),
              fat: roundNutrient('fat', values.fat),
              carbs: roundNutrient('carbs', values.carbs),
              fiber: extra('fiber', values),
              sugars: extra('sugars', values),
              salt: extra('salt', values),
              sat_fat: extra('sat_fat', values),
            },
            { onConflict: 'user_id,effective_from' },
          )
          .select()
          .single(),
      );
      return toGoal(row);
    },
  };
}

export type GoalsRepo = ReturnType<typeof createGoalsRepo>;
