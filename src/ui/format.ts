import type { NutrientKey } from '../domain/nutrients';

const FORMATTERS = {
  0: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }),
  1: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }),
} as const;

export function formatNumber(value: number, maxDecimals: 0 | 1 = 0): string {
  return FORMATTERS[maxDecimals].format(value);
}

export function formatNutrient(key: NutrientKey, value: number | null | undefined): string {
  if (value == null) return '–';
  return formatNumber(value, key === 'kcal' ? 0 : 1);
}
