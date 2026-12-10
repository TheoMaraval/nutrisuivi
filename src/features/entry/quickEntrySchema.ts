import { z } from 'zod';
import { MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE } from '../../domain/limits';
import { EXTRA_NUTRIENTS, type Nutrients } from '../../domain/nutrients';
import { suggestKcal } from '../../domain/quickEntry';
import { formatNumber } from '../../ui/format';
import { parseAmount, type AmountRules } from '../../ui/numberInput';

const KCAL: AmountRules = { decimals: 0, max: MAX_NUTRIENT_VALUE };
const GRAMS: AmountRules = { decimals: 1, max: MAX_NUTRIENT_VALUE };

/** Valeur d'un champ de grammes pendant la frappe (suggestion de kcal) ; `null` si vide ou invalide. */
export function readGrams(text: string): number | null {
  const parsed = parseAmount(text, GRAMS);
  return parsed.ok ? parsed.value : null;
}

/** Texte d'un champ → nombre, ou `null` s'il est vide ; mêmes messages que `NumberField`. */
function amount(rules: AmountRules) {
  return z.string().transform((text, ctx) => {
    const parsed = parseAmount(text, rules);
    if (parsed.ok) return parsed.value;
    ctx.addIssue({ code: 'custom', message: parsed.error });
    return z.NEVER;
  });
}

export const quickEntrySchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, 'Donne un nom à cette saisie.')
      .max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH} caractères maximum.`),
    kcal: amount(KCAL),
    protein: amount(GRAMS),
    fat: amount(GRAMS),
    carbs: amount(GRAMS),
    fiber: amount(GRAMS),
    sugars: amount(GRAMS),
    salt: amount(GRAMS),
    sat_fat: amount(GRAMS),
  })
  .refine((form) => [form.kcal, form.protein, form.fat, form.carbs].some((v) => v !== null), {
    message: 'Renseigne au moins une valeur.',
    path: ['kcal'],
  })
  .refine((form) => form.kcal !== null || (suggestKcal(form) ?? 0) <= MAX_NUTRIENT_VALUE, {
    message: `Plus de ${formatNumber(MAX_NUTRIENT_VALUE)} kcal calculées : saisis les kcal.`,
    path: ['kcal'],
  })
  .transform(
    ({ label, kcal, protein, fat, carbs, ...extras }): { label: string; values: Nutrients } => {
      const values: Nutrients = {
        kcal: kcal ?? suggestKcal({ protein, fat, carbs }) ?? 0,
        protein: protein ?? 0,
        fat: fat ?? 0,
        carbs: carbs ?? 0,
      };
      // Un supplément laissé vide reste inconnu (absent) : spec §5.4.
      for (const key of EXTRA_NUTRIENTS) {
        const value = extras[key];
        if (value !== null) values[key] = value;
      }
      return { label, values };
    },
  );

export type QuickEntryInput = z.input<typeof quickEntrySchema>;
export type QuickEntryOutput = z.output<typeof quickEntrySchema>;

export const EMPTY_QUICK_ENTRY: QuickEntryInput = {
  label: '',
  kcal: '',
  protein: '',
  fat: '',
  carbs: '',
  fiber: '',
  sugars: '',
  salt: '',
  sat_fat: '',
};
