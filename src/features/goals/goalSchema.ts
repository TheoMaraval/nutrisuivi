import { z } from 'zod';

function positive(label: string, { integer = false } = {}) {
  const number = z.number({ error: 'Nombre invalide.' });
  return z
    .string()
    .trim()
    .min(1, `Saisis ${label}.`)
    .transform((value) => Number(value.replace(',', '.')))
    .pipe(
      (integer ? number.int('Nombre entier attendu.') : number)
        .gt(0, 'Doit être supérieur à 0.')
        .max(9999, '9 999 maximum.'),
    );
}

/** Saisie d'objectifs : chaînes du formulaire (virgule acceptée) → nombres. */
export const goalSchema = z.object({
  kcal: positive('les kcal', { integer: true }),
  protein: positive('les protéines'),
  fat: positive('les lipides'),
  carbs: positive('les glucides'),
});

export type GoalFormInput = z.input<typeof goalSchema>;
export type GoalFormOutput = z.output<typeof goalSchema>;

export const DEFAULT_GOAL_INPUT: GoalFormInput = {
  kcal: '1650',
  protein: '100',
  fat: '55',
  carbs: '180',
};
