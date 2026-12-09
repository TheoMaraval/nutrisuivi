import { describe, expect, it } from 'vitest';
import { MAX_MEAL_ITEMS, MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE, MAX_QUANTITY_G } from './limits';

describe('limites communes', () => {
  it('reprennent les contraintes de la base et de la spec §9', () => {
    expect(MAX_NAME_LENGTH).toBe(80);
    expect(MAX_QUANTITY_G).toBe(5000);
    expect(MAX_NUTRIENT_VALUE).toBe(9999);
    expect(MAX_MEAL_ITEMS).toBe(50);
  });
});
