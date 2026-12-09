import { describe, expect, it } from 'vitest';
import {
  ALL_NUTRIENTS,
  averageNutrients,
  emptyNutrients,
  isExtraNutrient,
  isNutrientKey,
  NUTRIENT_LABELS,
  roundNutrient,
  roundTenth,
  roundTotals,
  sumNutrients,
  withValue,
} from './nutrients';

describe('roundNutrient', () => {
  it('arrondit les kcal à l’unité', () => {
    expect(roundNutrient('kcal', 220.2)).toBe(220);
    expect(roundNutrient('kcal', 220.5)).toBe(221);
  });
  it('arrondit les grammes à 0,1 en absorbant les erreurs flottantes', () => {
    expect(roundNutrient('protein', 8.100000000000001)).toBe(8.1);
    expect(roundNutrient('fat', 4.25)).toBe(4.3);
    expect(roundNutrient('salt', 1.04)).toBe(1);
  });
  it('absorbe le bruit binaire au-delà de 1 (ex. 2,3 × 350 / 100)', () => {
    expect(roundNutrient('protein', (2.3 * 350) / 100)).toBe(8.1);
    expect(roundNutrient('kcal', 72.49999999999999)).toBe(73);
  });
});

describe('isExtraNutrient', () => {
  it('distingue les suppléments des nutriments de base', () => {
    expect(isExtraNutrient('fiber')).toBe(true);
    expect(isExtraNutrient('kcal')).toBe(false);
  });
});

describe('emptyNutrients', () => {
  it('renvoie les 8 nutriments à zéro', () => {
    expect(emptyNutrients()).toEqual({
      kcal: 0,
      protein: 0,
      fat: 0,
      carbs: 0,
      fiber: 0,
      sugars: 0,
      salt: 0,
      sat_fat: 0,
    });
  });
});

describe('sumNutrients', () => {
  it('additionne, compte les nutriments absents ou nuls comme 0 et arrondit', () => {
    expect(
      sumNutrients([
        { kcal: 100, protein: 1.1, fat: 2, carbs: 3, sugars: null },
        { kcal: 50, protein: 2.2, fat: 0, carbs: 1, fiber: 2 },
      ]),
    ).toEqual({
      kcal: 150,
      protein: 3.3,
      fat: 2,
      carbs: 4,
      fiber: 2,
      sugars: 0,
      salt: 0,
      sat_fat: 0,
    });
  });
  it('renvoie zéro partout pour une liste vide', () => {
    expect(sumNutrients([])).toEqual(emptyNutrients());
  });
});

describe('roundTenth', () => {
  it('arrondit à 0,1 en absorbant le bruit binaire', () => {
    expect(roundTenth(59.99999999999999)).toBe(60);
    expect(roundTenth(0.1 + 0.2)).toBe(0.3);
    expect(roundTenth(4.25)).toBe(4.3);
  });
});

describe('roundTotals', () => {
  it('arrondit des totaux comme en base, un supplément inconnu compte pour 0', () => {
    expect(
      roundTotals({ kcal: 1815.4, protein: 115.04, fat: 0.1 + 0.2, carbs: 10, fiber: null }),
    ).toEqual({
      kcal: 1815,
      protein: 115,
      fat: 0.3,
      carbs: 10,
      fiber: 0,
      sugars: 0,
      salt: 0,
      sat_fat: 0,
    });
  });
});

describe('averageNutrients', () => {
  it('renvoie null pour une liste vide', () => {
    expect(averageNutrients([])).toBeNull();
  });
  it('calcule la moyenne arrondie de chaque nutriment ; un supplément inconnu partout vaut null', () => {
    expect(
      averageNutrients([
        { kcal: 1610, protein: 100, fat: 55, carbs: 180 },
        { kcal: 1721, protein: 90, fat: 50, carbs: 175.5 },
      ]),
    ).toEqual({
      kcal: 1666,
      protein: 95,
      fat: 52.5,
      carbs: 177.8,
      fiber: null,
      sugars: null,
      salt: null,
      sat_fat: null,
    });
  });
  it('moyenne un supplément sur les seuls éléments où il est connu', () => {
    expect(
      averageNutrients([
        { kcal: 1, protein: 1, fat: 1, carbs: 1, fiber: 30 },
        { kcal: 3, protein: 3, fat: 3, carbs: 3, fiber: null },
        { kcal: 2, protein: 2, fat: 2, carbs: 2, fiber: 25, salt: 0 },
      ]),
    ).toEqual({
      kcal: 2,
      protein: 2,
      fat: 2,
      carbs: 2,
      fiber: 27.5,
      sugars: null,
      salt: 0,
      sat_fat: null,
    });
  });
});

describe('withValue', () => {
  it('renvoie une copie avec la valeur remplacée', () => {
    const base = { kcal: 100, protein: 1, fat: 2, carbs: 3 };
    const next = withValue(base, 'protein', 9);
    expect(next).toEqual({ kcal: 100, protein: 9, fat: 2, carbs: 3 });
    expect(base.protein).toBe(1);
  });
  it('refuse une valeur inconnue pour un nutriment de base', () => {
    const base = { kcal: 1, protein: 1, fat: 1, carbs: 1 };
    expect(() => withValue(base, 'kcal', null)).toThrow(TypeError);
  });
  it('accepte une valeur inconnue pour un supplément', () => {
    const base = { kcal: 1, protein: 1, fat: 1, carbs: 1 };
    expect(withValue(base, 'salt', null).salt).toBeNull();
  });
});

describe('catalogue des nutriments', () => {
  it('liste les nutriments de base puis supplémentaires, tous libellés en français', () => {
    expect(ALL_NUTRIENTS).toEqual([
      'kcal',
      'protein',
      'fat',
      'carbs',
      'fiber',
      'sugars',
      'salt',
      'sat_fat',
    ]);
    expect(NUTRIENT_LABELS.protein).toBe('Protéines');
    expect(NUTRIENT_LABELS.sat_fat).toBe('AG saturés');
  });
});

describe('isNutrientKey', () => {
  it('reconnaît les 8 nutriments et rien d’autre', () => {
    expect(isNutrientKey('kcal')).toBe(true);
    expect(isNutrientKey('sat_fat')).toBe(true);
    expect(isNutrientKey('sodium')).toBe(false);
    expect(isNutrientKey('')).toBe(false);
  });
});
