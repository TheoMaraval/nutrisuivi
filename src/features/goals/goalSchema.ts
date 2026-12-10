import { z } from 'zod';
import { MAX_NUTRIENT_VALUE } from '../../domain/limits';
import type { ExtraNutrient, Nutrients } from '../../domain/nutrients';
import { formatNumber } from '../../ui/format';
import { amountToText } from '../../ui/numberInput';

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

/** Objectif d'un nutriment supplémentaire : vide (ou absent) = sans objectif, sinon > 0. */
function optionalPositive() {
  return z
    .string()
    .optional()
    .transform((text, ctx) => {
      const value = (text ?? '').trim();
      if (value === '') return null;
      const issue = (message: string) => {
        ctx.addIssue({ code: 'custom', message });
        return z.NEVER;
      };
      if (!DECIMAL.test(value)) return issue('Nombre invalide.');
      if (!ONE_DECIMAL.test(value)) return issue('Une décimale maximum.');
      const amount = Number(value.replace(',', '.'));
      if (amount <= 0) return issue('Doit être supérieur à 0, ou laisse vide.');
      if (amount > MAX_NUTRIENT_VALUE) {
        return issue(`${formatNumber(MAX_NUTRIENT_VALUE)} maximum.`);
      }
      return amount;
    });
}

/** Saisie d'objectifs : chaînes du formulaire (virgule acceptée) → nombres. */
export const goalSchema = z.object({
  kcal: positive('les kcal', { integer: true }),
  protein: positive('les protéines'),
  fat: positive('les lipides'),
  carbs: positive('les glucides'),
  fiber: optionalPositive(),
  sugars: optionalPositive(),
  salt: optionalPositive(),
  sat_fat: optionalPositive(),
});

export type GoalFormInput = z.input<typeof goalSchema>;
export type GoalFormOutput = z.output<typeof goalSchema>;

export const DEFAULT_GOAL_INPUT: GoalFormInput = {
  kcal: '1650',
  protein: '100',
  fat: '55',
  carbs: '180',
  fiber: '',
  sugars: '',
  salt: '',
  sat_fat: '',
};

/**
 * Texte de formulaire d'un objectif existant (préremplissage). Quand `extras` est fourni, les
 * suppléments qui n'y figurent pas sont rendus vides : leur champ est masqué, on ne recopie pas
 * leur ancien objectif en silence.
 */
export function goalToInput(values: Nutrients, extras?: readonly ExtraNutrient[]): GoalFormInput {
  const extra = (key: ExtraNutrient) =>
    !extras || extras.includes(key) ? amountToText(values[key] ?? null) : '';
  return {
    kcal: String(values.kcal),
    protein: amountToText(values.protein),
    fat: amountToText(values.fat),
    carbs: amountToText(values.carbs),
    fiber: extra('fiber'),
    sugars: extra('sugars'),
    salt: extra('salt'),
    sat_fat: extra('sat_fat'),
  };
}
