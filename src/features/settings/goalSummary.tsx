import { NUTRIENT_LABELS, type ExtraNutrient, type Nutrients } from '../../domain/nutrients';
import { formatNumber, formatNutrient } from '../../ui/format';

const MACRO_LETTERS = [
  ['protein', 'P'],
  ['fat', 'L'],
  ['carbs', 'G'],
] as const;

function parts(values: Nutrients, extras: readonly ExtraNutrient[], short: boolean): string[] {
  const list = [`${formatNumber(values.kcal)} kcal`];
  for (const [key, letter] of MACRO_LETTERS) {
    list.push(`${short ? letter : NUTRIENT_LABELS[key]} ${formatNutrient(key, values[key])} g`);
  }
  for (const key of extras) {
    const value = values[key];
    if (value != null) list.push(`${NUTRIENT_LABELS[key]} ${formatNutrient(key, value)} g`);
  }
  return list;
}

/** « 1 650 kcal · P 100 g · L 55 g · G 180 g », puis les suppléments suivis qui ont un objectif. */
export function goalSummaryText(values: Nutrients, extras: readonly ExtraNutrient[] = []): string {
  return parts(values, extras, true).join(' · ');
}

/** Même résumé pour les lecteurs d'écran : noms complets au lieu de « P », « L », « G ». */
export function goalSummarySpoken(
  values: Nutrients,
  extras: readonly ExtraNutrient[] = [],
): string {
  return parts(values, extras, false).join(', ');
}

/** Résumé visible court, version complète lue par les lecteurs d'écran. */
export function GoalSummary({
  values,
  extras = [],
}: {
  values: Nutrients;
  extras?: readonly ExtraNutrient[];
}) {
  return (
    <>
      <span aria-hidden>{goalSummaryText(values, extras)}</span>
      <span className="sr-only">{goalSummarySpoken(values, extras)}</span>
    </>
  );
}
