import type { MealItem } from '../domain/meals';
import {
  isNutrientKey,
  roundNutrient,
  type ExtraNutrient,
  type Nutrients,
} from '../domain/nutrients';

// Des alias de type (et non des interfaces) : ils restent assignables à `Json` pour l'appel RPC.

/** Colonnes de nutriments communes à goals, foods, meal_items et aux lignes des favoris. */
export type NutrientColumns = {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number | null;
  sugars: number | null;
  salt: number | null;
  sat_fat: number | null;
};

/** Ligne de repas au format de meal_items, sans id ni position (aussi le format de favorite_meals.items). */
export type ItemColumns = NutrientColumns & {
  food_id: string | null;
  label: string;
  quantity_g: number | null;
  overridden: string[];
};

export function nutrientsFromColumns(row: NutrientColumns): Nutrients {
  return {
    kcal: row.kcal,
    protein: row.protein,
    fat: row.fat,
    carbs: row.carbs,
    fiber: row.fiber,
    sugars: row.sugars,
    salt: row.salt,
    sat_fat: row.sat_fat,
  };
}

function extra(values: Nutrients, key: ExtraNutrient): number | null {
  const value = values[key];
  return value == null ? null : roundNutrient(key, value);
}

/** Valeurs arrondies comme en base (kcal entières, grammes à 0,1) ; un supplément absent vaut null. */
export function nutrientsToColumns(values: Nutrients): NutrientColumns {
  return {
    kcal: roundNutrient('kcal', values.kcal),
    protein: roundNutrient('protein', values.protein),
    fat: roundNutrient('fat', values.fat),
    carbs: roundNutrient('carbs', values.carbs),
    fiber: extra(values, 'fiber'),
    sugars: extra(values, 'sugars'),
    salt: extra(values, 'salt'),
    sat_fat: extra(values, 'sat_fat'),
  };
}

export function itemToColumns(item: MealItem): ItemColumns {
  return {
    food_id: item.foodId,
    label: item.label,
    quantity_g: item.quantityG,
    ...nutrientsToColumns(item.values),
    overridden: [...item.overridden],
  };
}

export function itemFromColumns(row: ItemColumns): MealItem {
  return {
    foodId: row.food_id,
    label: row.label,
    quantityG: row.quantity_g,
    values: nutrientsFromColumns(row),
    overridden: row.overridden.filter(isNutrientKey),
  };
}
