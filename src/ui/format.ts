import { formatNumber } from '../domain/numberFormat';
import type { NutrientKey } from '../domain/nutrients';

export { formatNumber };

export function formatNutrient(key: NutrientKey, value: number | null | undefined): string {
  if (value == null) return '–';
  return formatNumber(value, key === 'kcal' ? 0 : 1);
}
