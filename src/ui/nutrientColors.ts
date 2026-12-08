import type { BaseNutrient } from '../domain/nutrients';

/** Dégradés des anneaux et barres, du clair au foncé (spec §7). */
export const NUTRIENT_COLORS: Record<BaseNutrient, { from: string; to: string }> = {
  kcal: { from: '#FF8A5B', to: '#FF3D6E' },
  protein: { from: '#B79BFF', to: '#7C3AED' },
  fat: { from: '#FFD166', to: '#F59E0B' },
  carbs: { from: '#5EDBFF', to: '#0EA5E9' },
};
