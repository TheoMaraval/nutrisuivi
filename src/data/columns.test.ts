import { describe, expect, it } from 'vitest';
import type { MealItem } from '../domain/meals';
import {
  itemFromColumns,
  itemToColumns,
  nutrientsFromColumns,
  nutrientsToColumns,
} from './columns';

describe('colonnes de nutriments', () => {
  it('lit les 8 colonnes', () => {
    expect(
      nutrientsFromColumns({
        kcal: 220,
        protein: 8.1,
        fat: 4.2,
        carbs: 35.4,
        fiber: 6,
        sugars: null,
        salt: 0,
        sat_fat: null,
      }),
    ).toEqual({
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
      fiber: 6,
      sugars: null,
      salt: 0,
      sat_fat: null,
    });
  });
  it('écrit des valeurs arrondies, un supplément absent valant null', () => {
    expect(
      nutrientsToColumns({ kcal: 220.4, protein: 8.14, fat: 4.2, carbs: 35.4, fiber: 6.06 }),
    ).toEqual({
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
      fiber: 6.1,
      sugars: null,
      salt: null,
      sat_fat: null,
    });
  });
});

describe('colonnes d’une ligne de repas', () => {
  const ITEM: MealItem = {
    foodId: 'oats',
    label: 'Flocons d’avoine',
    quantityG: 60,
    values: { kcal: 220, protein: 8.1, fat: 4.2, carbs: 35.4 },
    overridden: ['kcal'],
  };
  it('convertit une ligne en colonnes', () => {
    expect(itemToColumns(ITEM)).toEqual({
      food_id: 'oats',
      label: 'Flocons d’avoine',
      quantity_g: 60,
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
      fiber: null,
      sugars: null,
      salt: null,
      sat_fat: null,
      overridden: ['kcal'],
    });
  });
  it('relit une ligne et ignore les nutriments corrigés inconnus', () => {
    const item = itemFromColumns({ ...itemToColumns(ITEM), overridden: ['kcal', 'sodium'] });
    expect(item).toEqual({
      ...ITEM,
      values: { ...ITEM.values, fiber: null, sugars: null, salt: null, sat_fat: null },
    });
  });
});
