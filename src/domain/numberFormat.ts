const FORMATTERS = {
  0: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }),
  1: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }),
} as const;

/** Nombre au format fr-FR : virgule décimale, espace fine insécable (U+202F) entre les milliers. */
export function formatNumber(value: number, maxDecimals: 0 | 1 = 0): string {
  return FORMATTERS[maxDecimals].format(value);
}
