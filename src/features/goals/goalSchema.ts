import { z } from 'zod';
import { MAX_NUTRIENT_VALUE } from '../../domain/limits';
import { formatNumber } from '../../ui/format';

/** Chiffres, avec éventuellement une partie décimale : ni signe, ni exposant, ni hexadécimal. */
const DECIMAL = /^\d+([.,]\d+)?$/;
const INTEGER = /^\d+$/;
/** Une décimale au plus : la base stocke numeric(7, 1), un arrondi ne doit pas sortir des bornes. */
const ONE_DECIMAL = /^\d+([.,]\d)?$/;

/**
 * Le format est vérifié sur le texte saisi, avant conversion : la valeur validée est exactement
 * celle que la base enregistrera (kcal entières de 1 à 9 999, grammes > 0 et ≤ 9 999).
 */
function positive(label: string, { integer = false } = {}) {
  return z
    .string()
    .trim()
    .min(1, `Saisis ${label}.`)
    .regex(DECIMAL, 'Nombre invalide.')
    .regex(
      integer ? INTEGER : ONE_DECIMAL,
      integer ? 'Nombre entier attendu.' : 'Une décimale maximum.',
    )
    .transform((value) => Number(value.replace(',', '.')))
    .pipe(
      z
        .number()
        .gt(0, 'Doit être supérieur à 0.')
        .max(MAX_NUTRIENT_VALUE, `${formatNumber(MAX_NUTRIENT_VALUE)} maximum.`),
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
