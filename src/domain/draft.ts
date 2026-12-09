import type { Food } from './foods';
import { MAX_MEAL_ITEMS, MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE, MAX_QUANTITY_G } from './limits';
import type { MealItem } from './meals';
import {
  ALL_NUTRIENTS,
  sumNutrients,
  withValue,
  type NutrientKey,
  type Nutrients,
} from './nutrients';
import {
  changeQuantity,
  createPortionLine,
  overrideValue,
  resetValue,
  type PortionLine,
} from './portion';

/** Ligne du panneau d'ajout, avant enregistrement. */
export interface DraftLine {
  /** Identifiant local stable (liste React), jamais enregistré. */
  key: string;
  foodId: string | null;
  label: string;
  /** Valeurs pour 100 g : quantité recalculable. `null` : saisie rapide, ou aliment introuvable. */
  per100g: Nutrients | null;
  /** Portion habituelle de l'aliment, pour le raccourci de quantité. */
  portionG: number | null;
  quantityG: number | null;
  values: Nutrients;
  overridden: NutrientKey[];
}

const FALLBACK_PORTION_G = 100;

export function foodLine(
  key: string,
  food: Food,
  quantityG = food.defaultPortionG ?? FALLBACK_PORTION_G,
): DraftLine {
  return {
    key,
    foodId: food.id,
    label: food.name,
    per100g: food.per100g,
    portionG: food.defaultPortionG,
    ...createPortionLine(food.per100g, quantityG),
  };
}

export function quickLine(key: string, label: string, values: Nutrients): DraftLine {
  return {
    key,
    foodId: null,
    label,
    per100g: null,
    portionG: null,
    quantityG: null,
    values,
    overridden: [],
  };
}

/** Ligne d'un repas existant ou d'un favori ; sans son aliment, la quantité n'est plus recalculable. */
export function lineFromItem(
  key: string,
  item: MealItem,
  foods: ReadonlyMap<string, Food>,
): DraftLine {
  const food = item.foodId === null ? undefined : foods.get(item.foodId);
  const recalculable = food !== undefined && item.quantityG !== null;
  return {
    key,
    foodId: item.foodId,
    label: item.label,
    per100g: recalculable ? food.per100g : null,
    portionG: food?.defaultPortionG ?? null,
    quantityG: item.quantityG,
    values: item.values,
    overridden: [...item.overridden],
  };
}

function portionOf(line: DraftLine): PortionLine {
  return { quantityG: line.quantityG ?? 0, values: line.values, overridden: line.overridden };
}

function per100gOf(line: DraftLine): Nutrients {
  if (line.per100g === null) {
    throw new TypeError(`Valeurs pour 100 g inconnues pour « ${line.label} ».`);
  }
  return line.per100g;
}

/** @throws TypeError pour une ligne sans valeurs pour 100 g. */
export function setLineQuantity(line: DraftLine, quantityG: number): DraftLine {
  return { ...line, ...changeQuantity(portionOf(line), per100gOf(line), quantityG) };
}

/** Valeur saisie à la main ; sur une ligne d'aliment, elle est marquée corrigée et n'est plus recalculée. */
export function setLineValue(line: DraftLine, key: NutrientKey, value: number): DraftLine {
  const next = overrideValue(portionOf(line), key, value);
  return {
    ...line,
    values: next.values,
    overridden: line.per100g === null ? line.overridden : next.overridden,
  };
}

/**
 * Vide un supplément (valeur inconnue). Sur une ligne d'aliment, c'est une correction manuelle :
 * le changement de quantité ne le recalcule pas.
 */
export function clearLineValue(line: DraftLine, key: NutrientKey): DraftLine {
  const overridden =
    line.per100g === null || line.overridden.includes(key)
      ? line.overridden
      : [...line.overridden, key];
  return { ...line, values: withValue(line.values, key, null), overridden };
}

/** @throws TypeError pour une ligne sans valeurs pour 100 g. */
export function resetLineValue(line: DraftLine, key: NutrientKey): DraftLine {
  return { ...line, ...resetValue(portionOf(line), per100gOf(line), key) };
}

export function draftTotals(lines: readonly DraftLine[]): Nutrients {
  return sumNutrients(lines.map((line) => line.values));
}

export function draftToItems(lines: readonly DraftLine[]): MealItem[] {
  return lines.map((line) => ({
    foodId: line.foodId,
    label: line.label.trim(),
    quantityG: line.quantityG,
    values: line.values,
    overridden: line.overridden,
  }));
}

/** Premier problème qui empêche d'enregistrer, ou `null`. */
export function draftError(lines: readonly DraftLine[]): string | null {
  if (lines.length === 0) return 'Ajoute au moins un aliment ou une saisie rapide.';
  if (lines.length > MAX_MEAL_ITEMS) return `${MAX_MEAL_ITEMS} lignes maximum par repas.`;
  const badLabel = lines.some((line) => {
    const label = line.label.trim();
    return label === '' || label.length > MAX_NAME_LENGTH;
  });
  if (badLabel) return `Chaque ligne doit avoir un nom (${MAX_NAME_LENGTH} caractères maximum).`;
  const badQuantity = lines.some(
    (line) => line.quantityG !== null && (line.quantityG <= 0 || line.quantityG > MAX_QUANTITY_G),
  );
  if (badQuantity) {
    return `Chaque quantité doit être comprise entre 0 et ${formatLimit(MAX_QUANTITY_G)} g.`;
  }
  const tooBig = lines.some((line) =>
    ALL_NUTRIENTS.some((key) => (line.values[key] ?? 0) > MAX_NUTRIENT_VALUE),
  );
  if (tooBig) return `Une ligne dépasse ${formatLimit(MAX_NUTRIENT_VALUE)} : réduis la quantité.`;
  return null;
}

/** Nombre entier avec espace fine insécable (U+202F) comme séparateur de milliers. */
function formatLimit(value: number): string {
  return String(value).replace(/\B(?=(\d{3})+(?!\d))/g, '\u202f');
}

/** Nom proposé pour un favori : les libellés du repas, tronqués à la longueur maximale. */
export function defaultFavoriteName(lines: readonly DraftLine[]): string {
  const joined = lines
    .map((line) => line.label.trim())
    .filter((label) => label !== '')
    .join(', ');
  if (joined.length <= MAX_NAME_LENGTH) return joined;
  return `${joined.slice(0, MAX_NAME_LENGTH - 1).trimEnd()}…`;
}
