import { describe, expect, it } from 'vitest';
import { OATS, OLD_BREAD } from '../../test/fixtures';
import { EMPTY_FOOD_INPUT, foodSchema, foodToInput } from './foodSchema';

const VALID = {
  ...EMPTY_FOOD_INPUT,
  name: ' Skyr ',
  category: 'laitiers' as const,
  kcal: '57',
  protein: '10',
  fat: '0,2',
  carbs: '3,6',
  defaultPortionG: '150',
};

describe('foodSchema', () => {
  it('produit un FoodInput', () => {
    expect(foodSchema.parse({ ...VALID, salt: '0,1' })).toEqual({
      name: 'Skyr',
      category: 'laitiers',
      per100g: {
        kcal: 57,
        protein: 10,
        fat: 0.2,
        carbs: 3.6,
        fiber: null,
        sugars: null,
        salt: 0.1,
        sat_fat: null,
      },
      defaultPortionG: 150,
    });
  });
  it('accepte une portion vide', () => {
    expect(foodSchema.parse({ ...VALID, defaultPortionG: '' }).defaultPortionG).toBeNull();
  });
  it.each([
    ['name', '   ', 'Donne un nom à cet aliment.'],
    ['name', 'x'.repeat(81), '80 caractères maximum.'],
    ['kcal', '', 'Saisis une valeur.'],
    ['kcal', '57,5', 'Nombre entier attendu.'],
    ['protein', '1,25', 'Une décimale maximum.'],
    ['defaultPortionG', '0', 'Doit être supérieur à 0.'],
  ] as const)('refuse %s = « %s »', (field, value, message) => {
    const result = foodSchema.safeParse({ ...VALID, [field]: value });
    expect(result.error?.issues[0]).toMatchObject({ path: [field], message });
  });
});

describe('foodToInput', () => {
  it('reprend un aliment existant', () => {
    expect(foodToInput(OATS)).toEqual({
      name: 'Flocons d’avoine',
      category: 'feculents',
      kcal: '367',
      protein: '13,5',
      fat: '7',
      carbs: '59',
      fiber: '',
      sugars: '',
      salt: '',
      sat_fat: '',
      defaultPortionG: '40',
    });
    expect(foodToInput(OLD_BREAD).defaultPortionG).toBe('');
  });
});
