import type { Nutrients } from './nutrients';

export type DayStatus = 'empty' | 'on_target' | 'close' | 'off_target';

export interface Tolerances {
  /** Écart maximal sur les kcal, en % de l'objectif. */
  kcalPct: number;
  /** Écart maximal sur chaque macro (P, L, G), en % de l'objectif. */
  macroPct: number;
}

export const DEFAULT_TOLERANCES: Readonly<Tolerances> = Object.freeze({
  kcalPct: 10,
  macroPct: 15,
});

const MACROS = ['protein', 'fat', 'carbs'] as const;
// En points de pourcentage : absorbe le bruit binaire des totaux arrondis à 0,1 g (erreur observée ~1e-14).
const EPSILON = 1e-9;

/** Écart relatif en % ; un objectif ≤ 0 donne 0 si la valeur est 0, sinon Infinity (les objectifs sont toujours > 0 en pratique). */
export function deviationPct(actual: number, target: number): number {
  if (target <= 0) return actual === 0 ? 0 : Number.POSITIVE_INFINITY;
  return (Math.abs(actual - target) * 100) / target;
}

/** Statut d'une journée : vert dans les tolérances, orange dans le double, rouge au-delà. */
export function dayStatus(
  totals: Nutrients,
  goal: Nutrients,
  entriesCount: number,
  tolerances: Readonly<Tolerances> = DEFAULT_TOLERANCES,
): DayStatus {
  if (entriesCount === 0) return 'empty';
  const within = (factor: number) =>
    deviationPct(totals.kcal, goal.kcal) <= tolerances.kcalPct * factor + EPSILON &&
    MACROS.every(
      (key) => deviationPct(totals[key], goal[key]) <= tolerances.macroPct * factor + EPSILON,
    );
  if (within(1)) return 'on_target';
  if (within(2)) return 'close';
  return 'off_target';
}
