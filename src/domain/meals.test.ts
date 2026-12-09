import { describe, expect, it } from 'vitest';
import type { Goal } from './goals';
import {
  dayTotalsOf,
  groupBySlot,
  itemsTotals,
  mealDescription,
  mealsTotals,
  summarizeDays,
  toMealInput,
  type Meal,
  type MealItem,
} from './meals';
import type { Nutrients } from './nutrients';
import type { IsoDate } from './period';
import type { MealSlot } from './slots';
import { attachGoals } from './stats';

function values(kcal: number, protein = 0, fat = 0, carbs = 0): Nutrients {
  return { kcal, protein, fat, carbs };
}
function item(label: string, v: Nutrients): MealItem {
  return { foodId: null, label, quantityG: null, values: v, overridden: [] };
}
function meal(
  id: string,
  eatenOn: IsoDate,
  slot: MealSlot,
  items: MealItem[],
  createdAt = '2026-12-08T08:00:00Z',
): Meal {
  return { id, eatenOn, slot, name: null, items, createdAt };
}

const GOALS: Goal[] = [
  { effectiveFrom: '2026-12-08', values: values(1650, 100, 55, 180) },
  { effectiveFrom: '2026-12-10', values: values(1800, 110, 60, 200) },
];

describe('totaux', () => {
  it('additionnent et arrondissent les lignes d’un repas', () => {
    const totals = itemsTotals([item('a', values(100, 0.1, 1)), item('b', values(50, 0.2, 2))]);
    expect(totals).toMatchObject({ kcal: 150, protein: 0.3, fat: 3, carbs: 0 });
  });
  it('additionnent tous les repas d’une liste', () => {
    const meals = [
      meal('m1', '2026-12-08', 'breakfast', [item('a', values(220, 8.1, 4.2, 35.4))]),
      meal('m2', '2026-12-08', 'lunch', [item('b', values(618, 52, 14, 60))]),
    ];
    expect(mealsTotals(meals)).toMatchObject({ kcal: 838, protein: 60.1, fat: 18.2, carbs: 95.4 });
  });
});

describe('mealDescription', () => {
  it('liste les libellés des lignes', () => {
    const m = meal('m1', '2026-12-08', 'breakfast', [
      item('Flocons d’avoine', values(220)),
      item('Lait demi-écrémé', values(92)),
    ]);
    expect(mealDescription(m)).toBe('Flocons d’avoine, Lait demi-écrémé');
  });
});

describe('toMealInput', () => {
  it('retire la date de création', () => {
    const m = meal('m1', '2026-12-08', 'dinner', [item('Soupe', values(120))]);
    expect(toMealInput(m)).toEqual({
      id: 'm1',
      eatenOn: '2026-12-08',
      slot: 'dinner',
      name: null,
      items: m.items,
    });
  });
});

describe('groupBySlot', () => {
  it('suit l’ordre de la journée, omet les moments vides et trie par heure de saisie', () => {
    const late = meal(
      's2',
      '2026-12-08',
      'snack',
      [item('Pomme', values(80))],
      '2026-12-08T16:00:00Z',
    );
    const early = meal(
      's1',
      '2026-12-08',
      'snack',
      [item('Skyr', values(90))],
      '2026-12-08T10:00:00Z',
    );
    const dinner = meal('d1', '2026-12-08', 'dinner', [item('Soupe', values(300))]);
    const breakfast = meal('b1', '2026-12-08', 'breakfast', [item('Pain', values(200))]);
    const groups = groupBySlot([dinner, late, breakfast, early]);
    expect(groups.map((g) => g.slot)).toEqual(['breakfast', 'snack', 'dinner']);
    expect(groups[1].meals.map((m) => m.id)).toEqual(['s1', 's2']);
    expect(groups[1].totals.kcal).toBe(170);
  });
  it('départage deux repas saisis à la même heure par identifiant', () => {
    const b = meal('b', '2026-12-08', 'lunch', [item('Riz', values(1))]);
    const a = meal('a', '2026-12-08', 'lunch', [item('Poulet', values(1))]);
    expect(groupBySlot([b, a])[0].meals.map((m) => m.id)).toEqual(['a', 'b']);
  });
});

describe('summarizeDays', () => {
  it('résume chaque jour saisi avec l’objectif en vigueur', () => {
    const summaries = summarizeDays(
      [
        meal('m3', '2026-12-10', 'lunch', [item('a', values(700, 40, 20, 80))]),
        meal('m1', '2026-12-07', 'lunch', [item('b', values(500)), item('c', values(100))]),
        meal('m2', '2026-12-07', 'dinner', [item('d', values(400))]),
      ],
      GOALS,
    );
    expect(summaries).toEqual([
      {
        day: '2026-12-07',
        totals: expect.objectContaining({ kcal: 1000 }),
        entriesCount: 3,
        goal: GOALS[0].values, // avant le premier objectif : le premier s'applique
      },
      {
        day: '2026-12-10',
        totals: expect.objectContaining({ kcal: 700, protein: 40 }),
        entriesCount: 1,
        goal: GOALS[1].values,
      },
    ]);
  });
  it('ne résume rien sans objectif', () => {
    expect(summarizeDays([meal('m1', '2026-12-07', 'lunch', [item('a', values(1))])], [])).toEqual(
      [],
    );
  });
});

describe('dayTotalsOf', () => {
  it('additionne les repas de chaque jour et compte leurs lignes, comme daily_summaries', () => {
    expect(
      dayTotalsOf([
        meal('m3', '2026-12-10', 'lunch', [item('a', values(700, 40, 20, 80))]),
        meal('m1', '2026-12-07', 'lunch', [item('b', values(500)), item('c', values(100))]),
        meal('m2', '2026-12-07', 'dinner', [item('d', values(400))]),
      ]),
    ).toEqual([
      { day: '2026-12-07', totals: expect.objectContaining({ kcal: 1000 }), entriesCount: 3 },
      {
        day: '2026-12-10',
        totals: expect.objectContaining({ kcal: 700, protein: 40 }),
        entriesCount: 1,
      },
    ]);
  });
  it('donne le même résumé que daily_summaries pour le même jour', () => {
    const meals = [
      meal('m1', '2026-12-08', 'lunch', [item('a', values(100, 0.1)), item('b', values(50, 0.2))]),
    ];
    // daily_summaries additionne des numeric(7,1) : 0,3 g exactement, suppléments à 0.
    const fromSql = attachGoals(
      [
        {
          day: '2026-12-08',
          totals: {
            kcal: 150,
            protein: 0.3,
            fat: 0,
            carbs: 0,
            fiber: 0,
            sugars: 0,
            salt: 0,
            sat_fat: 0,
          },
          entriesCount: 2,
        },
      ],
      GOALS,
    );
    expect(summarizeDays(meals, GOALS)).toEqual(fromSql);
  });
});
