import { describe, expect, it } from 'vitest';
import {
  defaultFavoriteName,
  draftError,
  draftToItems,
  draftTotals,
  foodLine,
  lineFromItem,
  quickLine,
  resetLineValue,
  setLineQuantity,
  setLineValue,
  type DraftLine,
} from './draft';
import type { Food } from './foods';
import type { MealItem } from './meals';

const OATS: Food = {
  id: 'oats',
  name: 'Flocons d’avoine',
  category: 'feculents',
  per100g: {
    kcal: 367,
    protein: 13.5,
    fat: 7,
    carbs: 59,
    fiber: 10,
    sugars: 1.1,
    salt: 0,
    sat_fat: 1.3,
  },
  defaultPortionG: 40,
  archived: false,
};
const FOODS = new Map([[OATS.id, OATS]]);
const RESTAURANT = { kcal: 850, protein: 40, fat: 35, carbs: 90 };

describe('lignes', () => {
  it('une ligne d’aliment part de la portion habituelle', () => {
    const line = foodLine('l1', OATS);
    expect(line).toMatchObject({
      key: 'l1',
      foodId: 'oats',
      label: 'Flocons d’avoine',
      per100g: OATS.per100g,
      portionG: 40,
      quantityG: 40,
      overridden: [],
    });
    expect(line.values).toMatchObject({ kcal: 147, protein: 5.4, fat: 2.8, carbs: 23.6 });
  });
  it('60 g de flocons d’avoine donnent 220 kcal, 8,1 P, 4,2 L, 35,4 G (critère 13.2)', () => {
    expect(foodLine('l1', OATS, 60).values).toMatchObject({
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
    });
  });
  it('sans portion habituelle, la ligne part de 100 g', () => {
    expect(foodLine('l1', { ...OATS, defaultPortionG: null }).quantityG).toBe(100);
  });
  it('une saisie rapide n’a ni aliment ni quantité', () => {
    expect(quickLine('l2', 'Restaurant', RESTAURANT)).toEqual({
      key: 'l2',
      foodId: null,
      label: 'Restaurant',
      per100g: null,
      portionG: null,
      quantityG: null,
      values: RESTAURANT,
      overridden: [],
    });
  });
});

describe('lineFromItem', () => {
  const ITEM: MealItem = {
    foodId: 'oats',
    label: 'Flocons d’avoine',
    quantityG: 60,
    values: { kcal: 230, protein: 8.1, fat: 4.2, carbs: 35.4 },
    overridden: ['kcal'],
  };
  it('retrouve l’aliment pour pouvoir recalculer', () => {
    const line = lineFromItem('l1', ITEM, FOODS);
    expect(line).toMatchObject({ per100g: OATS.per100g, portionG: 40, quantityG: 60 });
    expect(line.overridden).toEqual(['kcal']);
    expect(line.overridden).not.toBe(ITEM.overridden);
  });
  it('sans l’aliment, les valeurs restent figées', () => {
    expect(lineFromItem('l1', ITEM, new Map())).toMatchObject({ per100g: null, portionG: null });
    expect(lineFromItem('l1', { ...ITEM, quantityG: null }, FOODS).per100g).toBeNull();
  });
  it('une saisie rapide reste une saisie rapide', () => {
    const quick: MealItem = { ...ITEM, foodId: null, quantityG: null, overridden: [] };
    expect(lineFromItem('l1', quick, FOODS)).toMatchObject({ foodId: null, per100g: null });
  });
});

describe('modifications', () => {
  it('changer la quantité recalcule sauf les valeurs corrigées', () => {
    const corrected = setLineValue(foodLine('l1', OATS, 60), 'protein', 9);
    const line = setLineQuantity(corrected, 100);
    expect(line.quantityG).toBe(100);
    expect(line.values).toMatchObject({ kcal: 367, protein: 9, fat: 7, carbs: 59 });
    expect(line.overridden).toEqual(['protein']);
  });
  it('une valeur saisie est arrondie et marquée corrigée sur une ligne d’aliment', () => {
    const line = setLineValue(foodLine('l1', OATS, 60), 'kcal', 219.6);
    expect(line.values.kcal).toBe(220);
    expect(line.overridden).toEqual(['kcal']);
  });
  it('une saisie rapide se modifie sans marque de correction', () => {
    const line = setLineValue(quickLine('l2', 'Restaurant', RESTAURANT), 'fat', 30.04);
    expect(line.values.fat).toBe(30);
    expect(line.overridden).toEqual([]);
  });
  it('« Rétablir » remet le calcul automatique', () => {
    const corrected = setLineValue(foodLine('l1', OATS, 60), 'protein', 9);
    const line = resetLineValue(corrected, 'protein');
    expect(line.values.protein).toBe(8.1);
    expect(line.overridden).toEqual([]);
  });
  it('refuse de recalculer une ligne sans valeurs pour 100 g', () => {
    const quick = quickLine('l2', 'Restaurant', RESTAURANT);
    expect(() => setLineQuantity(quick, 100)).toThrow(TypeError);
    expect(() => resetLineValue(quick, 'kcal')).toThrow(TypeError);
  });
});

describe('repas', () => {
  const LINES: DraftLine[] = [
    foodLine('l1', OATS, 60),
    quickLine('l2', ' Restaurant ', RESTAURANT),
  ];

  it('totalise les lignes', () => {
    expect(draftTotals(LINES)).toMatchObject({
      kcal: 1070,
      protein: 48.1,
      fat: 39.2,
      carbs: 125.4,
    });
  });
  it('convertit en lignes de repas, libellés nettoyés', () => {
    expect(draftToItems(LINES)).toEqual([
      {
        foodId: 'oats',
        label: 'Flocons d’avoine',
        quantityG: 60,
        values: LINES[0].values,
        overridden: [],
      },
      { foodId: null, label: 'Restaurant', quantityG: null, values: RESTAURANT, overridden: [] },
    ]);
  });
  it('signale le premier problème bloquant', () => {
    expect(draftError([])).toBe('Ajoute au moins un aliment ou une saisie rapide.');
    expect(
      draftError(Array.from({ length: 51 }, (_, i) => quickLine(`q${i}`, 'x', RESTAURANT))),
    ).toBe('50 lignes maximum par repas.');
    expect(draftError([quickLine('q', '  ', RESTAURANT)])).toBe(
      'Chaque ligne doit avoir un nom (80 caractères maximum).',
    );
    expect(draftError([quickLine('q', 'x'.repeat(81), RESTAURANT)])).toBe(
      'Chaque ligne doit avoir un nom (80 caractères maximum).',
    );
    expect(draftError(LINES)).toBeNull();
  });
  it('propose un nom de favori à partir des libellés, tronqué à 80 caractères', () => {
    expect(defaultFavoriteName(LINES)).toBe('Flocons d’avoine, Restaurant');
    const long = ['a', 'b', 'c'].map((c, i) => quickLine(`q${i}`, c.repeat(40), RESTAURANT));
    const name = defaultFavoriteName(long);
    expect(name).toHaveLength(80);
    expect(name.endsWith('…')).toBe(true);
    expect(defaultFavoriteName([quickLine('q', '  ', RESTAURANT)])).toBe('');
  });
});
