import type { DayStatus } from './dayStatus';
import { goalForDate, type Goal } from './goals';
import type { IsoDate } from './period';
import type { DayEvaluation } from './stats';

/** Une barre du graphique « kcal par jour vs objectif » du Bilan. */
export interface KcalBar {
  day: IsoDate;
  /** `null` : rien saisi (pas de barre). */
  kcal: number | null;
  /** Objectif kcal du jour, même sans saisie : la ligne d'objectif ne s'interrompt pas. */
  goal: number | null;
  status: DayStatus;
  inProgress: boolean;
  future: boolean;
}

/** `evaluateDays` laisse `goal` à `null` les jours vides : il est retrouvé avec `goalForDate`. */
export function kcalBars(evaluations: readonly DayEvaluation[], goals: readonly Goal[]): KcalBar[] {
  return evaluations.map((e) => ({
    day: e.day,
    kcal: e.totals?.kcal ?? null,
    goal: e.goal?.kcal ?? goalForDate(goals, e.day)?.values.kcal ?? null,
    status: e.status,
    inProgress: e.inProgress,
    future: e.future,
  }));
}

/**
 * Haut de l'échelle : la plus grande valeur (kcal ou objectif) plus 10 %, arrondie à la centaine
 * supérieure, 100 au minimum. Calcul en entiers (× 11 / 1 000) pour éviter le bruit binaire.
 */
export function chartCeiling(bars: readonly KcalBar[]): number {
  const max = Math.max(0, ...bars.flatMap((b) => [b.kcal ?? 0, b.goal ?? 0]));
  return Math.max(100, Math.ceil((max * 11) / 1000) * 100);
}

/** Plus petit et plus grand objectif kcal de la période (ils diffèrent si l'objectif a changé). */
export function kcalGoalRange(bars: readonly KcalBar[]): { min: number; max: number } | null {
  const goals = bars.flatMap((b) => (b.goal === null ? [] : [b.goal]));
  if (goals.length === 0) return null;
  return { min: Math.min(...goals), max: Math.max(...goals) };
}
