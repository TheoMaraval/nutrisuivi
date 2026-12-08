import { describe, expect, it } from 'vitest';
import type { Nutrients } from './nutrients';
import {
  changeQuantity,
  computePortion,
  createPortionLine,
  overrideValue,
  resetValue,
} from './portion';

const OATS: Nutrients = { kcal: 367, protein: 13.5, fat: 7, carbs: 59, fiber: 10, sugars: null };

describe('computePortion', () => {
  it('calcule les valeurs pour la quantité (60 g de flocons d’avoine)', () => {
    expect(computePortion(OATS, 60)).toEqual({
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
      fiber: 6,
      sugars: null,
    });
  });
  it('renvoie zéro pour 0 g et omet les suppléments absents de l’aliment', () => {
    expect(computePortion({ kcal: 100, protein: 1, fat: 1, carbs: 1 }, 0)).toEqual({
      kcal: 0,
      protein: 0,
      fat: 0,
      carbs: 0,
    });
  });
});

describe('PortionLine', () => {
  it('crée une ligne non corrigée', () => {
    expect(createPortionLine(OATS, 60)).toEqual({
      quantityG: 60,
      values: computePortion(OATS, 60),
      overridden: [],
    });
  });

  it('enregistre une correction manuelle arrondie, sans doublon', () => {
    const line = overrideValue(
      overrideValue(createPortionLine(OATS, 60), 'protein', 9.04),
      'protein',
      9,
    );
    expect(line.values.protein).toBe(9);
    expect(line.overridden).toEqual(['protein']);
  });

  it('recalcule à la nouvelle quantité sauf les valeurs corrigées, sans muter l’original', () => {
    const corrected = overrideValue(createPortionLine(OATS, 60), 'protein', 9);
    const next = changeQuantity(corrected, OATS, 100);
    expect(next).toEqual({
      quantityG: 100,
      values: { kcal: 367, protein: 9, fat: 7, carbs: 59, fiber: 10, sugars: null },
      overridden: ['protein'],
    });
    expect(corrected.quantityG).toBe(60);
    expect(corrected.values.kcal).toBe(220);
  });

  it('rétablit le calcul automatique d’une valeur corrigée', () => {
    const corrected = overrideValue(createPortionLine(OATS, 60), 'protein', 9);
    expect(resetValue(corrected, OATS, 'protein')).toEqual(createPortionLine(OATS, 60));
  });

  it('rétablir un supplément inconnu de l’aliment le remet à null', () => {
    const food: Nutrients = { kcal: 100, protein: 1, fat: 1, carbs: 1 };
    const corrected = overrideValue(createPortionLine(food, 100), 'salt', 2);
    expect(resetValue(corrected, food, 'salt').values.salt).toBeNull();
  });
});
