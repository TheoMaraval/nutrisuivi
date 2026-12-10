import { isIsoDate, type IsoDate } from '../domain/period';
import type { DayTotals } from '../domain/stats';
import type { Database } from './database.types';
import { DataError, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type SummaryRow = Database['public']['Functions']['daily_summaries']['Returns'][number];

/**
 * Ligne de `daily_summaries` → totaux d'un jour. PostgREST renvoie les numeric en nombres JSON ;
 * `Number()` protège d'un passage en chaîne. L'arrondi et l'objectif viennent de `attachGoals`.
 */
export function toDayTotals(row: SummaryRow): DayTotals {
  if (!isIsoDate(row.day)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`Jour invalide : « ${row.day} »`),
    });
  }
  return {
    day: row.day,
    totals: {
      kcal: Number(row.kcal),
      protein: Number(row.protein),
      fat: Number(row.fat),
      carbs: Number(row.carbs),
      fiber: Number(row.fiber),
      sugars: Number(row.sugars),
      salt: Number(row.salt),
      sat_fat: Number(row.sat_fat),
    },
    entriesCount: Number(row.entries_count),
  };
}

export function createSummariesRepo(client: AppSupabaseClient) {
  return {
    /**
     * Totaux des jours saisis de `from` à `to` inclus : une ligne par jour, quel que soit le
     * nombre de repas. Pour l'historique et le bilan : PostgREST plafonne aussi un RPC à 1 000 lignes,
     * soit près de trois ans de jours saisis.
     */
    async listBetween(from: IsoDate, to: IsoDate): Promise<DayTotals[]> {
      const rows = unwrap(await client.rpc('daily_summaries', { p_from: from, p_to: to }));
      return rows.map(toDayTotals);
    },
  };
}

export type SummariesRepo = ReturnType<typeof createSummariesRepo>;
