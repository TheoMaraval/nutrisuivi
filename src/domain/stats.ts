import { dayStatus, DEFAULT_TOLERANCES, type DayStatus, type Tolerances } from './dayStatus';
import { averageNutrients, type Nutrients } from './nutrients';
import { addDaysIso, type IsoDate } from './period';

/** Agrégat d'un jour saisi, tel que renvoyé par `daily_summaries`. */
export interface DaySummary {
  day: IsoDate;
  totals: Nutrients;
  entriesCount: number;
  goal: Nutrients;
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
  rate: number | null;
  averages: Nutrients | null;
  averageGoal: Nutrients | null;
  realSplit: EnergySplit | null;
  targetSplit: EnergySplit | null;
  bestStreak: number;
}

export function evaluateDays(
  days: readonly IsoDate[],
  summaries: readonly DaySummary[],
  today: IsoDate,
  tolerances: Tolerances = DEFAULT_TOLERANCES,
): DayEvaluation[] {
  const byDay = new Map(summaries.map((s) => [s.day, s]));
  return days.map((day) => {
    const s = byDay.get(day);
    return {
      day,
      status: s ? dayStatus(s.totals, s.goal, s.entriesCount, tolerances) : 'empty',
      inProgress: day === today,
      future: day > today,
      totals: s?.totals ?? null,
      goal: s?.goal ?? null,
    };
  });
}

function isCounted(e: DayEvaluation): boolean {
  return e.status !== 'empty' && !e.inProgress && !e.future;
}

/** Part de l'énergie apportée par chaque macro (4/9/4 kcal/g), en % arrondis dont la somme fait 100. */
export function energySplit(values: Nutrients): EnergySplit | null {
  const p = values.protein * 4;
  const f = values.fat * 9;
  const c = values.carbs * 4;
  const total = p + f + c;
  if (total <= 0) return null;
  const protein = Math.round((p * 100) / total);
  const fat = Math.round((f * 100) / total);
  return { protein, fat, carbs: 100 - protein - fat };
}

export function bestStreak(evaluations: readonly DayEvaluation[]): number {
  const sorted = [...evaluations].sort((a, b) => a.day.localeCompare(b.day));
  let best = 0;
  let run = 0;
  for (const e of sorted) {
    if (e.inProgress || e.future) continue;
    run = e.status === 'on_target' ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Jours verts consécutifs jusqu'à hier inclus ; un jour absent ou non vert arrête la série. */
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
  const averages = averageNutrients(counted.map((e) => e.totals as Nutrients));
  const averageGoal = averageNutrients(counted.map((e) => e.goal as Nutrients));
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
