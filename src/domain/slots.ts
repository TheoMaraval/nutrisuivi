export const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const SLOT_LABELS: Readonly<Record<MealSlot, string>> = Object.freeze({
  breakfast: 'Petit-déjeuner',
  lunch: 'Déjeuner',
  dinner: 'Dîner',
  snack: 'Collation',
});

/** Moment présélectionné : avant 10 h 30, 10 h 30–14 h 30, 14 h 30–18 h, après 18 h. */
export function defaultSlotForTime(date: Date): MealSlot {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes < 10 * 60 + 30) return 'breakfast';
  if (minutes < 14 * 60 + 30) return 'lunch';
  if (minutes < 18 * 60) return 'snack';
  return 'dinner';
}
