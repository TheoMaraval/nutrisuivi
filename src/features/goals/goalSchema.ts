import { z } from 'zod';
import { MAX_NUTRIENT_VALUE } from '../../domain/limits';
import type { Nutrients } from '../../domain/nutrients';
import { amountToText } from '../../ui/numberInput';
import { amount, requiredAmount } from '../shared/amountSchema';

/**
 * Mêmes règles et messages que tous les champs numériques (`parseAmount`) : kcal entières,
 * grammes à une décimale (numeric(7, 1)), strictement positifs et au plus 9 999.
 */
const KCAL = { decimals: 0, max: MAX_NUTRIENT_VALUE, positive: true } as const;
const GRAMS = { decimals: 1, max: MAX_NUTRIENT_VALUE, positive: true } as const;

/** Saisie d'objectifs : chaînes du formulaire (virgule acceptée) → nombres. Supplément vide : sans objectif. */
export const goalSchema = z.object({
  kcal: requiredAmount(KCAL),
  protein: requiredAmount(GRAMS),
  fat: requiredAmount(GRAMS),
  carbs: requiredAmount(GRAMS),
  fiber: amount(GRAMS).default(null),
  sugars: amount(GRAMS).default(null),
  salt: amount(GRAMS).default(null),
  sat_fat: amount(GRAMS).default(null),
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
 * Texte de formulaire d'un objectif existant (préremplissage). Les quatre suppléments sont toujours
 * recopiés, même non suivis : leur champ est masqué mais reste dans le formulaire, et les effacer
 * ferait perdre l'objectif à l'enregistrement.
 */
export function goalToInput(values: Nutrients): GoalFormInput {
  return {
    kcal: String(values.kcal),
    protein: amountToText(values.protein),
    fat: amountToText(values.fat),
    carbs: amountToText(values.carbs),
    fiber: amountToText(values.fiber ?? null),
    sugars: amountToText(values.sugars ?? null),
    salt: amountToText(values.salt ?? null),
    sat_fat: amountToText(values.sat_fat ?? null),
  };
}
