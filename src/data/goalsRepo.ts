import type { Goal } from '../domain/goals';
import { EXTRA_NUTRIENTS, type Nutrients } from '../domain/nutrients';
import { isIsoDate, type IsoDate } from '../domain/period';
import { nutrientsFromColumns, nutrientsToColumns } from './columns';
import type { Database } from './database.types';
import { DataError, ensureOk, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type GoalRow = Database['public']['Tables']['goals']['Row'];

export function toGoal(row: GoalRow): Goal {
  if (!isIsoDate(row.effective_from)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`effective_from invalide : « ${row.effective_from} »`),
    });
  }
  return {
    effectiveFrom: row.effective_from,
    values: withoutZeroExtras(nutrientsFromColumns(row)),
  };
}

/** Un objectif de supplément à 0 est traité comme absent, partout (comme dans le formulaire). */
function withoutZeroExtras(values: Nutrients): Nutrients {
  const result = { ...values };
  for (const key of EXTRA_NUTRIENTS) {
    const value = result[key];
    if (value != null && value <= 0) result[key] = null;
  }
  return result;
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
        throw new RangeError(`Date d'effet invalide : « ${effectiveFrom} »`);
      }
      const row = unwrap(
        await client
          .from('goals')
          .upsert(
            { effective_from: effectiveFrom, ...nutrientsToColumns(values) },
            { onConflict: 'user_id,effective_from' },
          )
          .select()
          .single(),
      );
      return toGoal(row);
    },

    /** Supprime l'objectif de cette date d'effet (l'écran garde toujours au moins un objectif). */
    async remove(effectiveFrom: IsoDate): Promise<void> {
      if (!isIsoDate(effectiveFrom)) {
        throw new RangeError(`Date d'effet invalide : « ${effectiveFrom} »`);
      }
      ensureOk(await client.from('goals').delete().eq('effective_from', effectiveFrom));
    },
  };
}

export type GoalsRepo = ReturnType<typeof createGoalsRepo>;
