import { dayStatus, DEFAULT_TOLERANCES, type DayStatus, type Tolerances } from './dayStatus';
import { goalForDate, type Goal } from './goals';
import { averageNutrients, roundTotals, type Nutrients } from './nutrients';
import { addDaysIso, type IsoDate } from './period';

/** Totaux d'un jour saisi : une ligne de `daily_summaries`, ou les repas chargés (`dayTotalsOf`). */
export interface DayTotals {
  day: IsoDate;
  totals: Nutrients;
  entriesCount: number;
}

/** Jour saisi avec l'objectif en vigueur : toujours construit par `attachGoals`. */
export interface DaySummary extends DayTotals {
  goal: Nutrients;
}

/**
 * Ajoute à chaque jour l'objectif en vigueur (`goalForDate`), après avoir arrondi ses totaux
 * comme en base (kcal entières, grammes à 0,1). L'écran Jour (repas chargés) et l'historique
 * (`daily_summaries`) passent tous deux par ici : un même jour a le même statut partout, même
 * pile à la limite d'une tolérance. Sans aucun objectif, rien n'est résumé. Trié par jour.
 */
export function attachGoals(days: readonly DayTotals[], goals: readonly Goal[]): DaySummary[] {
  const summaries: DaySummary[] = [];
  for (const { day, totals, entriesCount } of days) {
    const goal = goalForDate(goals, day);
    if (!goal) continue;
    summaries.push({ day, totals: roundTotals(totals), entriesCount, goal: goal.values });
  }
  return summaries.sort((a, b) => a.day.localeCompare(b.day));
}

export interface DayEvaluation {
  day: IsoDate;
  status: DayStatus;
  inProgress: boolean;
  future: boolean;
  totals: Nutrients | null;
  goal: Nutrients | null;
}

export interface EnergySplit {
  protein: number;
  fat: number;
  carbs: number;
}

export interface PeriodStats {
  loggedDays: number;
  onTargetDays: number;
  /** Fraction 0–1 (pas un pourcentage) des jours comptés tenus ; `null` si aucun jour compté. */
  rate: number | null;
  averages: Nutrients | null;
  averageGoal: Nutrients | null;
  realSplit: EnergySplit | null;
  targetSplit: EnergySplit | null;
  bestStreak: number;
}

/** `days` : jours uniques de la période ; si deux résumés portent sur le même jour, le dernier l'emporte. */
export function evaluateDays(
  days: readonly IsoDate[],
  summaries: readonly DaySummary[],
  today: IsoDate,
  tolerances: Readonly<Tolerances> = DEFAULT_TOLERANCES,
): DayEvaluation[] {
  const byDay = new Map(summaries.map((s) => [s.day, s]));
  return days.map((day) => {
    const found = byDay.get(day);
    const summary = found && found.entriesCount > 0 ? found : undefined;
    return {
      day,
      status: summary
        ? dayStatus(summary.totals, summary.goal, summary.entriesCount, tolerances)
        : 'empty',
      inProgress: day === today,
      future: day > today,
      totals: summary?.totals ?? null,
      goal: summary?.goal ?? null,
    };
  });
}

type CountedDay = DayEvaluation & { totals: Nutrients; goal: Nutrients };

function isCounted(e: DayEvaluation): e is CountedDay {
  return e.status !== 'empty' && !e.inProgress && !e.future && e.totals !== null && e.goal !== null;
}

/** Part de l'énergie de chaque macro (4/9/4 kcal/g), en % entiers ≥ 0 dont la somme fait 100 (méthode du plus fort reste). */
export function energySplit(values: Nutrients): EnergySplit | null {
  const p = values.protein * 4;
  const f = values.fat * 9;
  const c = values.carbs * 4;
  const total = p + f + c;
  if (total <= 0) return null;
  const exact = [p, f, c].map((v) => (v * 100) / total);
  const shares = exact.map(Math.floor);
  let missing = 100 - shares.reduce((sum, v) => sum + v, 0);
  const byRemainder = [0, 1, 2].sort((a, b) => exact[b] - shares[b] - (exact[a] - shares[a]));
  for (const i of byRemainder) {
    if (missing <= 0) break;
    shares[i] += 1;
    missing -= 1;
  }
  return { protein: shares[0], fat: shares[1], carbs: shares[2] };
}

export function bestStreak(evaluations: readonly DayEvaluation[]): number {
  const sorted = [...evaluations].sort((a, b) => a.day.localeCompare(b.day));
  let best = 0;
  let run = 0;
  let previous: IsoDate | null = null;
  for (const e of sorted) {
    if (e.inProgress || e.future) continue;
    const contiguous = previous !== null && e.day === addDaysIso(previous, 1);
    run = e.status === 'on_target' ? (contiguous ? run + 1 : 1) : 0;
    best = Math.max(best, run);
    previous = e.day;
  }
  return best;
}

/** Jours chargés pour la série en cours : une série qui les remplit tous s'affiche « 90 j et plus ». */
export const STREAK_WINDOW_DAYS = 90;

/** Les `STREAK_WINDOW_DAYS` jours qui précèdent `today`, du plus ancien à hier inclus. */
export function streakWindow(today: IsoDate): IsoDate[] {
  return Array.from({ length: STREAK_WINDOW_DAYS }, (_, i) =>
    addDaysIso(today, i - STREAK_WINDOW_DAYS),
  );
}

/**
 * Jours verts consécutifs jusqu'à hier inclus ; un jour absent ou non vert arrête la série.
 * Limitée aux évaluations fournies : passer une fenêtre assez longue (ex. 60 jours).
 */
export function currentStreak(evaluations: readonly DayEvaluation[], today: IsoDate): number {
  const byDay = new Map(evaluations.map((e) => [e.day, e]));
  let count = 0;
  let day = addDaysIso(today, -1);
  while (byDay.get(day)?.status === 'on_target') {
    count += 1;
    day = addDaysIso(day, -1);
  }
  return count;
}

export function summarizePeriod(evaluations: readonly DayEvaluation[]): PeriodStats {
  const counted = evaluations.filter(isCounted);
  const onTargetDays = counted.filter((e) => e.status === 'on_target').length;
  const averages = averageNutrients(counted.map((e) => e.totals));
  const averageGoal = averageNutrients(counted.map((e) => e.goal));
  return {
    loggedDays: counted.length,
    onTargetDays,
    rate: counted.length > 0 ? onTargetDays / counted.length : null,
    averages,
    averageGoal,
    realSplit: averages ? energySplit(averages) : null,
    targetSplit: averageGoal ? energySplit(averageGoal) : null,
    bestStreak: bestStreak(evaluations),
  };
}
