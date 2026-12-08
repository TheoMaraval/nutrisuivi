export const BASE_NUTRIENTS = ['kcal', 'protein', 'fat', 'carbs'] as const;
export const EXTRA_NUTRIENTS = ['fiber', 'sugars', 'salt', 'sat_fat'] as const;
export const ALL_NUTRIENTS = [...BASE_NUTRIENTS, ...EXTRA_NUTRIENTS] as const;

export type BaseNutrient = (typeof BASE_NUTRIENTS)[number];
export type ExtraNutrient = (typeof EXTRA_NUTRIENTS)[number];
export type NutrientKey = BaseNutrient | ExtraNutrient;

/** Valeurs nutritionnelles : kcal en kcal, le reste en grammes. Un supplément inconnu vaut null ou est absent. */
export type Nutrients = Record<BaseNutrient, number> &
  Partial<Record<ExtraNutrient, number | null>>;

export const NUTRIENT_LABELS: Record<NutrientKey, string> = {
  kcal: 'Énergie',
  protein: 'Protéines',
  fat: 'Lipides',
  carbs: 'Glucides',
  fiber: 'Fibres',
  sugars: 'Sucres',
  salt: 'Sel',
  sat_fat: 'AG saturés',
};

export function roundNutrient(key: NutrientKey, value: number): number {
  if (key === 'kcal') return Math.round(value);
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function emptyNutrients(): Nutrients {
  return { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugars: 0, salt: 0, sat_fat: 0 };
}

export function sumNutrients(list: readonly Nutrients[]): Nutrients {
  const total = emptyNutrients() as Record<NutrientKey, number>;
  for (const item of list) {
    for (const key of ALL_NUTRIENTS) total[key] += item[key] ?? 0;
  }
  for (const key of ALL_NUTRIENTS) total[key] = roundNutrient(key, total[key]);
  return total;
}

export function averageNutrients(list: readonly Nutrients[]): Nutrients | null {
  if (list.length === 0) return null;
  const total = sumNutrients(list) as Record<NutrientKey, number>;
  const average = emptyNutrients() as Record<NutrientKey, number>;
  for (const key of ALL_NUTRIENTS) average[key] = roundNutrient(key, total[key] / list.length);
  return average;
}

export function withValue(values: Nutrients, key: NutrientKey, value: number | null): Nutrients {
  return { ...values, [key]: value } as Nutrients;
}
