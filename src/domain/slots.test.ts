import { describe, expect, it } from 'vitest';
import { defaultSlotForTime, MEAL_SLOTS, SLOT_LABELS } from './slots';

const at = (h: number, m: number) => new Date(2026, 11, 8, h, m);

describe('moments de repas', () => {
  it('sont ordonnés et libellés en français', () => {
    expect(MEAL_SLOTS).toEqual(['breakfast', 'lunch', 'dinner', 'snack']);
    expect(SLOT_LABELS).toEqual({
      breakfast: 'Petit-déjeuner',
      lunch: 'Déjeuner',
      dinner: 'Dîner',
      snack: 'Collation',
    });
  });
});

describe('defaultSlotForTime', () => {
  it.each([
    [0, 30, 'breakfast'],
    [10, 29, 'breakfast'],
    [10, 30, 'lunch'],
    [14, 29, 'lunch'],
    [14, 30, 'snack'],
    [17, 59, 'snack'],
    [18, 0, 'dinner'],
    [23, 0, 'dinner'],
  ] as const)('%i:%i → %s', (h, m, slot) => {
    expect(defaultSlotForTime(at(h, m))).toBe(slot);
  });
});
