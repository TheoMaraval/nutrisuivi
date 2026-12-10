export const BASE_NUTRIENTS = ['kcal', 'protein', 'fat', 'carbs'] as const;
export const EXTRA_NUTRIENTS = ['fiber', 'sugars', 'salt', 'sat_fat'] as const;
export const ALL_NUTRIENTS = [...BASE_NUTRIENTS, ...EXTRA_NUTRIENTS] as const;
/** Les trois macros de la répartition de l'énergie et des moyennes du bilan. */
export const MACRO_NUTRIENTS = ['protein', 'fat', 'carbs'] as const;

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

export function isExtraNutrient(key: NutrientKey): key is ExtraNutrient {
  return (EXTRA_NUTRIENTS as readonly NutrientKey[]).includes(key);
}

export function isNutrientKey(value: string): value is NutrientKey {
  return (ALL_NUTRIENTS as readonly string[]).includes(value);
}

/** Absorbe le bruit binaire (ex. 8.049999999999999) avant d'arrondir. */
function clean(value: number): number {
  return Number(value.toPrecision(12));
}

/** Arrondi à 0,1 (grammes), sans le bruit binaire. */
export function roundTenth(value: number): number {
  return Math.round(clean(value * 10)) / 10;
}

export function roundNutrient(key: NutrientKey, value: number): number {
  if (key === 'kcal') return Math.round(clean(value));
  return roundTenth(value);
}

export function emptyNutrients(): Nutrients {
  return { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugars: 0, salt: 0, sat_fat: 0 };
}

function rawTotals(list: readonly Nutrients[]): Record<NutrientKey, number> {
  const total = emptyNutrients() as Record<NutrientKey, number>;
  for (const item of list) {
    for (const key of ALL_NUTRIENTS) total[key] += item[key] ?? 0;
  }
  return total;
}

function roundAll(values: Record<NutrientKey, number>, divisor = 1): Nutrients {
  const result = emptyNutrients() as Record<NutrientKey, number>;
  for (const key of ALL_NUTRIENTS) result[key] = roundNutrient(key, values[key] / divisor);
  return result;
}

export function sumNutrients(list: readonly Nutrients[]): Nutrients {
  return roundAll(rawTotals(list));
}

/**
 * Moyenne arrondie de chaque nutriment. Un supplément est moyenné sur les éléments où il est
 * connu, et vaut `null` s'il n'est connu nulle part (ex. des objectifs sans fibres) : jamais
 * « / 0 g ». Les totaux de jour comptent déjà un supplément inconnu pour 0 (spec §5.4).
 */
export function averageNutrients(list: readonly Nutrients[]): Nutrients | null {
  if (list.length === 0) return null;
  const result = {} as Record<NutrientKey, number | null>;
  for (const key of ALL_NUTRIENTS) {
    const known = list.map((item) => item[key]).filter((value): value is number => value != null);
    result[key] =
      known.length === 0
        ? null
        : roundNutrient(key, known.reduce((sum, value) => sum + value, 0) / known.length);
  }
  return result as Nutrients;
}

/** Totaux arrondis comme en base (kcal entières, grammes à 0,1) ; un supplément inconnu vaut 0. */
export function roundTotals(values: Nutrients): Nutrients {
  return roundAll(rawTotals([values]));
}

export function withValue(values: Nutrients, key: NutrientKey, value: number | null): Nutrients {
  if (value === null && !isExtraNutrient(key)) {
    throw new TypeError(`La valeur « ${key} » ne peut pas être inconnue.`);
  }
  return { ...values, [key]: value } as Nutrients;
}
