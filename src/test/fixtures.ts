import type { Food } from '../domain/foods';
import type { Goal } from '../domain/goals';
import type { Meal, MealItem } from '../domain/meals';
import type { Nutrients } from '../domain/nutrients';
import type { IsoDate } from '../domain/period';
import type { MealSlot } from '../domain/slots';

/** Mercredi 9 décembre 2026 : semaine du lundi 7 au dimanche 13. */
export const TODAY: IsoDate = '2026-12-09';
export const YESTERDAY: IsoDate = '2026-12-08';

export const GOAL_VALUES: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
export const GOAL: Goal = { effectiveFrom: '2026-12-01', values: GOAL_VALUES };

export const OATS: Food = {
  id: 'f-oats',
  name: 'Flocons d’avoine',
  category: 'feculents',
  per100g: { kcal: 367, protein: 13.5, fat: 7, carbs: 59 },
  defaultPortionG: 40,
  archived: false,
};
export const EGG: Food = {
  id: 'f-egg',
  name: 'Œuf entier',
  category: 'proteines',
  per100g: { kcal: 140, protein: 12.5, fat: 9.9, carbs: 0.7 },
  defaultPortionG: 60,
  archived: false,
};
export const MILK: Food = {
  id: 'f-milk',
  name: 'Lait demi-écrémé',
  category: 'laitiers',
  per100g: { kcal: 46, protein: 3.3, fat: 1.6, carbs: 4.8 },
  defaultPortionG: 250,
  archived: false,
};
export const OLD_BREAD: Food = {
  id: 'f-old',
  name: 'Pain de mie',
  category: 'feculents',
  per100g: { kcal: 260, protein: 8, fat: 4, carbs: 48 },
  defaultPortionG: null,
  archived: true,
};
export const FOODS: Food[] = [OATS, EGG, MILK, OLD_BREAD];

/** 60 g de flocons d'avoine : le critère d'acceptation 13.2 de la spec. */
export const OATS_60G: MealItem = {
  foodId: OATS.id,
  label: OATS.name,
  quantityG: 60,
  values: { kcal: 220, protein: 8.1, fat: 4.2, carbs: 35.4 },
  overridden: [],
};

export function quickItem(label: string, kcal: number): MealItem {
  return {
    foodId: null,
    label,
    quantityG: null,
    values: { kcal, protein: 10, fat: 5, carbs: 20 },
    overridden: [],
  };
}

export function meal(
  id: string,
  slot: MealSlot,
  items: MealItem[],
  {
    eatenOn = TODAY,
    createdAt = `${TODAY}T08:00:00Z`,
  }: { eatenOn?: IsoDate; createdAt?: string } = {},
): Meal {
  return { id, eatenOn, slot, name: null, items, createdAt };
}
