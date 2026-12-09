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
  it('arrondit correctement malgré le bruit flottant (4,6 g pour 375 g)', () => {
    expect(computePortion({ kcal: 0, protein: 4.6, fat: 0, carbs: 0 }, 375).protein).toBe(17.3);
  });
  it('refuse une quantité négative, non finie', () => {
    expect(() => computePortion(OATS, NaN)).toThrow(RangeError);
    expect(() => computePortion(OATS, -1)).toThrow(RangeError);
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

  it('remplace une correction existante par la nouvelle valeur, sans doublon', () => {
    const line = overrideValue(
      overrideValue(createPortionLine(OATS, 60), 'protein', 9),
      'protein',
      10,
    );
    expect(line.values.protein).toBe(10);
    expect(line.overridden).toEqual(['protein']);
  });

  it('refuse une correction négative ou non finie', () => {
    expect(() => overrideValue(createPortionLine(OATS, 60), 'protein', -2)).toThrow(RangeError);
  });

  it('rétablir une valeur garde les autres corrections', () => {
    const line = overrideValue(overrideValue(createPortionLine(OATS, 60), 'protein', 9), 'fat', 5);
    const reset = resetValue(line, OATS, 'protein');
    expect(reset.overridden).toEqual(['fat']);
    expect(reset.values.fat).toBe(5);
    expect(reset.values.protein).toBe(8.1);
  });

  it('garde une correction de supplément absent de l’aliment au changement de quantité', () => {
    const food: Nutrients = { kcal: 100, protein: 1, fat: 1, carbs: 1 };
    const corrected = overrideValue(createPortionLine(food, 100), 'salt', 2);
    const next = changeQuantity(corrected, food, 50);
    expect(next.values.salt).toBe(2);
    expect(next.values.kcal).toBe(50);
  });

  it('garde un supplément vidé à la main au changement de quantité', () => {
    const line = {
      quantityG: 60,
      values: { ...computePortion(OATS, 60), fiber: null },
      overridden: ['fiber' as const],
    };
    const next = changeQuantity(line, OATS, 100);
    expect(next.values.fiber).toBeNull();
    expect(next.overridden).toEqual(['fiber']);
  });

  it('recalcule une correction dont la valeur a disparu', () => {
    const values = computePortion(OATS, 60);
    delete values.fiber;
    const line = { quantityG: 60, values, overridden: ['fiber' as const] };
    const next = changeQuantity(line, OATS, 100);
    expect(next.values.fiber).toBe(10);
    expect(next.overridden).toEqual([]);
  });
});
