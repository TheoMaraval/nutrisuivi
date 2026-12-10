import type { Nutrients } from './nutrients';

export const FOOD_CATEGORIES = [
  'feculents',
  'proteines',
  'laitiers',
  'legumineuses',
  'legumes',
  'fruits',
  'matieres_grasses',
  'divers',
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const CATEGORY_LABELS: Readonly<Record<FoodCategory, string>> = Object.freeze({
  feculents: 'Féculents et céréales',
  proteines: 'Protéines animales',
  laitiers: 'Produits laitiers',
  legumineuses: 'Légumineuses',
  legumes: 'Légumes',
  fruits: 'Fruits',
  matieres_grasses: 'Matières grasses et oléagineux',
  divers: 'Divers',
});

export function isFoodCategory(value: string): value is FoodCategory {
  return (FOOD_CATEGORIES as readonly string[]).includes(value);
}

/** Aliment personnel : valeurs pour 100 g, portion habituelle éventuelle. */
export interface Food {
  id: string;
  name: string;
  category: FoodCategory;
  per100g: Nutrients;
  defaultPortionG: number | null;
  archived: boolean;
}

/** Texte comparable : minuscules, sans accents ni ligatures, ponctuation remplacée par des espaces, « % » isolé des chiffres. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFKD')
    .replace(/\p{M}/gu, '')
    .replace(/%/g, ' % ')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

/**
 * Aliments actifs dont le nom contient tous les mots de la recherche ; ceux dont le nom commence
 * par la recherche d'abord, puis par ordre alphabétique. Recherche vide : aucun résultat.
 */
export function searchFoods(foods: readonly Food[], query: string): Food[] {
  const normalized = normalizeSearch(query);
  if (normalized === '') return [];
  const words = normalized.split(' ');
  return foods
    .filter((food) => !food.archived)
    .map((food) => ({ food, name: normalizeSearch(food.name) }))
    .filter(({ name }) => words.every((word) => name.includes(word)))
    .sort(
      (a, b) =>
        Number(!a.name.startsWith(normalized)) - Number(!b.name.startsWith(normalized)) ||
        a.name.localeCompare(b.name, 'fr'),
    )
    .map(({ food }) => food);
}

export interface FoodFilter {
  query: string;
  category: FoodCategory | 'all';
  showArchived: boolean;
}

/** Liste de Mes aliments : filtres cumulés, ordre alphabétique français. */
export function filterFoods(
  foods: readonly Food[],
  { query, category, showArchived }: FoodFilter,
): Food[] {
  const normalized = normalizeSearch(query);
  const words = normalized === '' ? [] : normalized.split(' ');
  return foods
    .filter((food) => showArchived || !food.archived)
    .filter((food) => category === 'all' || food.category === category)
    .filter((food) => {
      const name = normalizeSearch(food.name);
      return words.every((word) => name.includes(word));
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
