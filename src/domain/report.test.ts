import { describe, expect, it } from 'vitest';
import type { Goal } from './goals';
import type { Nutrients } from './nutrients';
import { chartCeiling, kcalBars, kcalGoalRange, type KcalBar } from './report';
import { evaluateDays } from './stats';

const GOAL: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
const GOAL_B: Nutrients = { ...GOAL, kcal: 1800 };
const GOALS: Goal[] = [
  { effectiveFrom: '2026-12-01', values: GOAL },
  { effectiveFrom: '2026-12-08', values: GOAL_B },
];

function bar(kcal: number | null, goal: number | null): KcalBar {
  return { day: '2026-12-01', kcal, goal, status: 'empty', inProgress: false, future: false };
}

describe('kcalBars', () => {
  it('donne les kcal des jours saisis et l’objectif de chaque jour, même vide ou futur', () => {
    const evaluations = evaluateDays(
      ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'],
      [
        { day: '2026-12-06', totals: { ...GOAL, kcal: 2050 }, entriesCount: 2, goal: GOAL },
        { day: '2026-12-08', totals: GOAL_B, entriesCount: 1, goal: GOAL_B },
      ],
      '2026-12-08',
    );
    expect(kcalBars(evaluations, GOALS)).toEqual([
      {
        day: '2026-12-06',
        kcal: 2050,
        goal: 1650,
        status: 'off_target',
        inProgress: false,
        future: false,
      },
      {
        day: '2026-12-07',
        kcal: null,
        goal: 1650,
        status: 'empty',
        inProgress: false,
        future: false,
      },
      {
        day: '2026-12-08',
        kcal: 1800,
        goal: 1800,
        status: 'on_target',
        inProgress: true,
        future: false,
      },
      {
        day: '2026-12-09',
        kcal: null,
        goal: 1800,
        status: 'empty',
        inProgress: false,
        future: true,
      },
    ]);
  });
  it('laisse l’objectif vide quand il n’y a aucun objectif', () => {
    const [only] = kcalBars(evaluateDays(['2026-12-07'], [], '2026-12-08'), []);
    expect(only.goal).toBeNull();
  });
});

describe('chartCeiling', () => {
  it('ajoute 10 % à la plus grande valeur (kcal ou objectif), arrondi à la centaine supérieure', () => {
    expect(chartCeiling([bar(2050, 1650), bar(null, 1650)])).toBe(2300);
    expect(chartCeiling([bar(900, 1650)])).toBe(1900);
    expect(chartCeiling([bar(1000, null)])).toBe(1100);
  });
  it('vaut 100 au minimum', () => {
    expect(chartCeiling([])).toBe(100);
    expect(chartCeiling([bar(null, null)])).toBe(100);
  });
});

describe('kcalGoalRange', () => {
  it('donne le plus petit et le plus grand objectif de la période', () => {
    expect(kcalGoalRange([bar(1, 1650), bar(null, 1800), bar(2, null)])).toEqual({
      min: 1650,
      max: 1800,
    });
  });
  it('vaut null sans objectif', () => {
    expect(kcalGoalRange([bar(1, null)])).toBeNull();
  });
});
