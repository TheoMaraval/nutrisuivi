import type { Goal } from './goals';
import { sumNutrients, type NutrientKey, type Nutrients } from './nutrients';
import type { IsoDate } from './period';
import { DAY_SLOTS, type MealSlot } from './slots';
import { attachGoals, type DaySummary, type DayTotals } from './stats';

/** Ligne d'un repas, valeurs figées à la saisie (spec §4). */
export interface MealItem {
  /** `null` : saisie rapide. */
  foodId: string | null;
  label: string;
  /** `null` : saisie rapide (totaux directs). */
  quantityG: number | null;
  values: Nutrients;
  /** Nutriments corrigés à la main, non recalculés quand la quantité change. */
  overridden: NutrientKey[];
}

export interface Meal {
  id: string;
  eatenOn: IsoDate;
  slot: MealSlot;
  name: string | null;
  items: MealItem[];
  createdAt: string;
}

/** Repas à enregistrer : la date de création est fixée par la base. */
export type MealInput = Omit<Meal, 'createdAt'>;

export function toMealInput(meal: Meal): MealInput {
  return {
    id: meal.id,
    eatenOn: meal.eatenOn,
    slot: meal.slot,
    name: meal.name,
    items: meal.items,
  };
}

export function itemsTotals(items: readonly MealItem[]): Nutrients {
  return sumNutrients(items.map((item) => item.values));
}

export function mealsTotals(meals: readonly Meal[]): Nutrients {
  return itemsTotals(meals.flatMap((meal) => meal.items));
}

/** Libellés des lignes, pour la liste du jour (« Flocons d’avoine, Lait demi-écrémé »). */
export function mealDescription(meal: Meal): string {
  return meal.items.map((item) => item.label).join(', ');
}

export interface SlotGroup {
  slot: MealSlot;
  meals: Meal[];
  totals: Nutrients;
}

/**
 * Repas par moment, dans l'ordre de la journée ; moments vides omis ; dans un moment, par heure
 * de saisie puis par identifiant (ordre stable quel que soit l'ordre renvoyé par le serveur).
 */
export function groupBySlot(meals: readonly Meal[]): SlotGroup[] {
  return DAY_SLOTS.map((slot) => {
    const list = meals
      .filter((meal) => meal.slot === slot)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
    return { slot, meals: list, totals: mealsTotals(list) };
  }).filter((group) => group.meals.length > 0);
}

/** Totaux et nombre de lignes de chaque jour saisi, comme `daily_summaries`, triés par jour. */
export function dayTotalsOf(meals: readonly Meal[]): DayTotals[] {
  const byDay = new Map<IsoDate, Meal[]>();
  for (const meal of meals) byDay.set(meal.eatenOn, [...(byDay.get(meal.eatenOn) ?? []), meal]);
  return [...byDay]
    .map(([day, list]) => ({
      day,
      totals: mealsTotals(list),
      entriesCount: list.reduce((count, meal) => count + meal.items.length, 0),
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Résumés des jours saisis pour `evaluateDays` (écran Jour). Même chemin que `daily_summaries`
 * (`attachGoals`), donc même statut. Sans aucun objectif, rien n'est résumé.
 */
export function summarizeDays(meals: readonly Meal[], goals: readonly Goal[]): DaySummary[] {
  return attachGoals(dayTotalsOf(meals), goals);
}
