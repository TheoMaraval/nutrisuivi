import { z } from 'zod';
import type { FoodInput } from '../../data/foodsRepo';
import { FOOD_CATEGORIES, type Food, type FoodCategory } from '../../domain/foods';
import { MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE, MAX_QUANTITY_G } from '../../domain/limits';
import { amountToText } from '../../ui/numberInput';
import { amount, requiredAmount } from '../shared/amountSchema';

const KCAL = { decimals: 0, max: MAX_NUTRIENT_VALUE } as const;
const GRAMS = { decimals: 1, max: MAX_NUTRIENT_VALUE } as const;
const PORTION = { decimals: 1, max: MAX_QUANTITY_G, positive: true } as const;

export const foodSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Donne un nom à cet aliment.')
      .max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH} caractères maximum.`),
    category: z.enum(FOOD_CATEGORIES, { error: 'Choisis une catégorie.' }),
    kcal: requiredAmount(KCAL),
    protein: requiredAmount(GRAMS),
    fat: requiredAmount(GRAMS),
    carbs: requiredAmount(GRAMS),
    fiber: amount(GRAMS),
    sugars: amount(GRAMS),
    salt: amount(GRAMS),
    sat_fat: amount(GRAMS),
    defaultPortionG: amount(PORTION),
  })
  .transform(({ name, category, defaultPortionG, ...per100g }): FoodInput => ({
    name,
    category,
    per100g,
    defaultPortionG,
  }));

export type FoodFormInput = z.input<typeof foodSchema>;
export type FoodFormOutput = z.output<typeof foodSchema>;

export function emptyFoodInput(category: FoodCategory = 'divers'): FoodFormInput {
  return {
    name: '',
    category,
    kcal: '',
    protein: '',
    fat: '',
    carbs: '',
    fiber: '',
    sugars: '',
    salt: '',
    sat_fat: '',
    defaultPortionG: '',
  };
}
export const EMPTY_FOOD_INPUT = emptyFoodInput();

export function foodToInput(food: Food): FoodFormInput {
  const values = food.per100g;
  return {
    name: food.name,
    category: food.category,
    kcal: String(values.kcal),
    protein: amountToText(values.protein),
    fat: amountToText(values.fat),
    carbs: amountToText(values.carbs),
    fiber: amountToText(values.fiber ?? null),
    sugars: amountToText(values.sugars ?? null),
    salt: amountToText(values.salt ?? null),
    sat_fat: amountToText(values.sat_fat ?? null),
    defaultPortionG: amountToText(food.defaultPortionG),
  };
}
