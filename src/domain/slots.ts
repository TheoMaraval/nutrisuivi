export const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const SLOT_LABELS: Readonly<Record<MealSlot, string>> = Object.freeze({
  breakfast: 'Petit-déjeuner',
  lunch: 'Déjeuner',
  dinner: 'Dîner',
  snack: 'Collation',
});

/** Ordre d'affichage dans la journée : la collation se place entre déjeuner et dîner (spec §5.11). */
export const DAY_SLOTS: readonly MealSlot[] = Object.freeze([
  'breakfast',
  'lunch',
  'snack',
  'dinner',
]);

export function isMealSlot(value: string): value is MealSlot {
  return (MEAL_SLOTS as readonly string[]).includes(value);
}

/** Moment présélectionné : avant 10 h 30, 10 h 30–14 h 30, 14 h 30–18 h, après 18 h. */
export function defaultSlotForTime(date: Date): MealSlot {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes < 10 * 60 + 30) return 'breakfast';
  if (minutes < 14 * 60 + 30) return 'lunch';
  if (minutes < 18 * 60) return 'snack';
  return 'dinner';
}
