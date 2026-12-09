import { describe, expect, it } from 'vitest';
import type { Goal } from './goals';
import type { Nutrients } from './nutrients';
import { daysOf, weekOf } from './period';
import {
  attachGoals,
  bestStreak,
  currentStreak,
  energySplit,
  evaluateDays,
  STREAK_WINDOW_DAYS,
  streakWindow,
  summarizePeriod,
  type DaySummary,
  type DayTotals,
} from './stats';

const GOAL: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
const summary = (day: string, kcal: number): DaySummary => ({
  day,
  totals: { kcal, protein: 100, fat: 55, carbs: 180 },
  entriesCount: 3,
  goal: GOAL,
});

// Semaine du 30 nov. au 6 déc. 2026, entièrement passée au 8 déc.
// 1610 vert, 1720 vert, 1480 orange, 1655 vert, 2050 rouge, (5 déc. vide), 1600 vert
const PAST_WEEK = daysOf(weekOf('2026-11-30'));
const PAST_SUMMARIES = [
  summary('2026-11-30', 1610),
  summary('2026-12-01', 1720),
  summary('2026-12-02', 1480),
  summary('2026-12-03', 1655),
  summary('2026-12-04', 2050),
  summary('2026-12-06', 1600),
];

describe('evaluateDays', () => {
  it('attribue un statut à chaque jour, vide si non saisi', () => {
    const evals = evaluateDays(PAST_WEEK, PAST_SUMMARIES, '2026-12-08');
    expect(evals.map((e) => e.status)).toEqual([
      'on_target',
      'on_target',
      'close',
      'on_target',
      'off_target',
      'empty',
      'on_target',
    ]);
    expect(evals[5]).toEqual({
      day: '2026-12-05',
      status: 'empty',
      inProgress: false,
      future: false,
      totals: null,
      goal: null,
    });
  });
  it('marque le jour en cours et les jours futurs', () => {
    const evals = evaluateDays(
      daysOf(weekOf('2026-12-08')),
      [summary('2026-12-08', 900)],
      '2026-12-08',
    );
    expect(evals[1]).toMatchObject({
      day: '2026-12-08',
      status: 'off_target',
      inProgress: true,
      future: false,
    });
    expect(evals[2]).toMatchObject({ day: '2026-12-09', status: 'empty', future: true });
  });
  it('applique les tolérances fournies', () => {
    const evals = evaluateDays(['2026-12-01'], [summary('2026-12-01', 1720)], '2026-12-08', {
      kcalPct: 3,
      macroPct: 15,
    });
    expect(evals[0].status).toBe('close');
  });
  it('traite un résumé sans saisie comme un jour vide', () => {
    const evals = evaluateDays(
      ['2026-12-01'],
      [{ ...summary('2026-12-01', 1650), entriesCount: 0 }],
      '2026-12-08',
    );
    expect(evals[0]).toEqual({
      day: '2026-12-01',
      status: 'empty',
      inProgress: false,
      future: false,
      totals: null,
      goal: null,
    });
  });
});

describe('summarizePeriod', () => {
  it('compte les jours saisis et terminés, et calcule taux, moyennes et répartitions', () => {
    const stats = summarizePeriod(evaluateDays(PAST_WEEK, PAST_SUMMARIES, '2026-12-08'));
    expect(stats.loggedDays).toBe(6);
    expect(stats.onTargetDays).toBe(4);
    expect(stats.rate).toBeCloseTo(4 / 6);
    expect(stats.averages).toMatchObject({ kcal: 1686, protein: 100, fat: 55, carbs: 180 });
    expect(stats.averageGoal).toMatchObject(GOAL);
    expect(stats.realSplit).toEqual({ protein: 25, fat: 31, carbs: 44 });
    expect(stats.targetSplit).toEqual({ protein: 25, fat: 31, carbs: 44 });
    expect(stats.bestStreak).toBe(2);
  });
  it('moyenne l’objectif à travers un changement d’objectif en cours de période', () => {
    const goalA: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
    const goalB: Nutrients = { kcal: 1800, protein: 110, fat: 60, carbs: 200 };
    const stats = summarizePeriod(
      evaluateDays(
        ['2026-12-01', '2026-12-02'],
        [
          { day: '2026-12-01', totals: goalA, entriesCount: 3, goal: goalA },
          { day: '2026-12-02', totals: goalB, entriesCount: 3, goal: goalB },
        ],
        '2026-12-08',
      ),
    );
    expect(stats.averageGoal).toMatchObject({ kcal: 1725, protein: 105, fat: 57.5, carbs: 190 });
    expect(stats.onTargetDays).toBe(2);
  });
  it('exclut le jour en cours et les jours futurs', () => {
    const evals = evaluateDays(
      daysOf(weekOf('2026-12-08')),
      [summary('2026-12-07', 1650), summary('2026-12-08', 900)],
      '2026-12-08',
    );
    const stats = summarizePeriod(evals);
    expect(stats.loggedDays).toBe(1);
    expect(stats.onTargetDays).toBe(1);
    expect(stats.rate).toBe(1);
  });
  it('renvoie des valeurs nulles sans jour comptabilisable', () => {
    const stats = summarizePeriod(evaluateDays(daysOf(weekOf('2026-12-14')), [], '2026-12-08'));
    expect(stats).toEqual({
      loggedDays: 0,
      onTargetDays: 0,
      rate: null,
      averages: null,
      averageGoal: null,
      realSplit: null,
      targetSplit: null,
      bestStreak: 0,
    });
  });
});

describe('séries', () => {
  it('bestStreak ignore le jour en cours et le futur', () => {
    const evals = evaluateDays(
      daysOf(weekOf('2026-12-08')),
      [summary('2026-12-07', 1650), summary('2026-12-08', 1650)],
      '2026-12-08',
    );
    expect(bestStreak(evals)).toBe(1);
  });
  it('bestStreak s’interrompt à un jour absent du calendrier', () => {
    const evals = evaluateDays(
      ['2026-12-01', '2026-12-03'],
      [summary('2026-12-01', 1650), summary('2026-12-03', 1650)],
      '2026-12-08',
    );
    expect(bestStreak(evals)).toBe(1);
  });
  it('currentStreak compte les jours verts consécutifs jusqu’à hier', () => {
    const evals = evaluateDays(PAST_WEEK, PAST_SUMMARIES, '2026-12-08');
    expect(currentStreak(evals, '2026-12-07')).toBe(1); // 6 déc. vert, 5 déc. vide
    expect(currentStreak(evals, '2026-12-02')).toBe(2); // 1er déc. et 30 nov. verts
    expect(currentStreak(evals, '2026-12-08')).toBe(0); // 7 déc. absent de la liste
  });
});

describe('energySplit', () => {
  it('répartit l’énergie des macros en % (total 100)', () => {
    expect(energySplit(GOAL)).toEqual({ protein: 25, fat: 31, carbs: 44 });
  });
  it('renvoie null sans énergie', () => {
    expect(energySplit({ kcal: 0, protein: 0, fat: 0, carbs: 0 })).toBeNull();
  });
  it('ne renvoie jamais de pourcentage négatif et totalise 100', () => {
    const n = (protein: number, fat: number, carbs: number): Nutrients => ({
      kcal: 0,
      protein,
      fat,
      carbs,
    });
    expect(energySplit(n(6.5, 6, 0))).toEqual({ protein: 33, fat: 67, carbs: 0 });
    expect(energySplit(n(10, 0, 0))).toEqual({ protein: 100, fat: 0, carbs: 0 });
    expect(energySplit(n(0, 10, 0))).toEqual({ protein: 0, fat: 100, carbs: 0 });
    expect(energySplit(n(0, 0, 10))).toEqual({ protein: 0, fat: 0, carbs: 100 });
  });
});

describe('attachGoals', () => {
  const GOAL_B: Nutrients = { ...GOAL, kcal: 1800 };
  const GOALS: Goal[] = [
    { effectiveFrom: '2026-12-01', values: GOAL },
    { effectiveFrom: '2026-12-05', values: GOAL_B },
  ];
  const ZERO_EXTRAS = { fiber: 0, sugars: 0, salt: 0, sat_fat: 0 };

  it('ajoute l’objectif en vigueur à chaque jour et trie par jour', () => {
    const rows: DayTotals[] = [
      { day: '2026-12-06', totals: GOAL, entriesCount: 2 },
      { day: '2026-11-30', totals: GOAL, entriesCount: 1 },
    ];
    expect(attachGoals(rows, GOALS)).toEqual([
      // avant le premier objectif : le premier s'applique
      { day: '2026-11-30', totals: { ...GOAL, ...ZERO_EXTRAS }, entriesCount: 1, goal: GOAL },
      { day: '2026-12-06', totals: { ...GOAL, ...ZERO_EXTRAS }, entriesCount: 2, goal: GOAL_B },
    ]);
  });
  it('ne résume rien sans objectif', () => {
    expect(attachGoals([{ day: '2026-12-06', totals: GOAL, entriesCount: 2 }], [])).toEqual([]);
  });
  it('arrondit les totaux comme l’écran Jour : un jour pile à la tolérance reste dans la cible', () => {
    // 115,04 g de protéines pour 100 g d'objectif : 15,04 % brut (orange), 115,0 g arrondi (vert).
    const [summary] = attachGoals(
      [{ day: '2026-12-02', totals: { ...GOAL, protein: 115.04 }, entriesCount: 1 }],
      GOALS,
    );
    expect(summary.totals.protein).toBe(115);
    expect(evaluateDays(['2026-12-02'], [summary], '2026-12-08')[0].status).toBe('on_target');
  });
});

describe('streakWindow', () => {
  it('couvre les 90 jours qui précèdent aujourd’hui, du plus ancien à hier', () => {
    const days = streakWindow('2026-12-09');
    expect(STREAK_WINDOW_DAYS).toBe(90);
    expect(days).toHaveLength(90);
    expect(days[0]).toBe('2026-09-10');
    expect(days[days.length - 1]).toBe('2026-12-08');
  });
});
