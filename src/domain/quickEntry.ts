import { roundNutrient } from './nutrients';

export interface MacroInput {
  protein?: number | null;
  fat?: number | null;
  carbs?: number | null;
}

/** Suggestion d'énergie pour une saisie rapide : 4·P + 9·L + 4·G, ou null si aucune macro. */
export function suggestKcal({ protein, fat, carbs }: MacroInput): number | null {
  if (protein == null && fat == null && carbs == null) return null;
  return roundNutrient('kcal', 4 * (protein ?? 0) + 9 * (fat ?? 0) + 4 * (carbs ?? 0));
}
