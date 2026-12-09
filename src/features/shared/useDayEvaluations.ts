import { useDaySummaries, useGoals, useProfile } from '../../data/queries';
import { DEFAULT_TOLERANCES } from '../../domain/dayStatus';
import type { Goal } from '../../domain/goals';
import type { IsoDate } from '../../domain/period';
import { attachGoals, evaluateDays, type DayEvaluation } from '../../domain/stats';

export interface DayEvaluations {
  /** Un statut par jour de `days`, dans l'ordre ; `null` pendant le chargement ou après un échec. */
  evaluations: DayEvaluation[] | null;
  goals: Goal[];
  /** Échec de lecture des totaux, sans données en cache. */
  error: unknown;
  retry: () => void;
}

/**
 * Statut de chaque jour de `days` (jours consécutifs, du plus ancien au plus récent) depuis
 * `daily_summaries`, avec l'objectif en vigueur et les tolérances du profil. Si le profil ne se
 * lit pas, les tolérances par défaut s'appliquent.
 */
export function useDayEvaluations(days: readonly IsoDate[], today: IsoDate): DayEvaluations {
  const summaries = useDaySummaries(days[0], days[days.length - 1]);
  const goals = useGoals().data ?? [];
  const profile = useProfile();
  const data = summaries.data;
  const evaluations =
    data !== undefined && !profile.isPending
      ? evaluateDays(
          days,
          attachGoals(data, goals),
          today,
          profile.data?.tolerances ?? DEFAULT_TOLERANCES,
        )
      : null;
  return {
    evaluations,
    goals,
    error: data === undefined && summaries.isError ? summaries.error : null,
    retry: () => void summaries.refetch(),
  };
}
