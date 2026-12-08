import type { Nutrients } from './nutrients';
import type { IsoDate } from './period';

export interface Goal {
  effectiveFrom: IsoDate;
  values: Nutrients;
}

/** Objectif en vigueur à `date` ; avant le tout premier objectif, ce premier objectif s'applique. */
export function goalForDate(goals: readonly Goal[], date: IsoDate): Goal | null {
  if (goals.length === 0) return null;
  const sorted = [...goals].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  let current = sorted[0];
  for (const goal of sorted) if (goal.effectiveFrom <= date) current = goal;
  return current;
}
