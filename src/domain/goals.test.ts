import { describe, expect, it } from 'vitest';
import { goalForDate, type Goal } from './goals';

const NOV: Goal = {
  effectiveFrom: '2026-11-01',
  values: { kcal: 1800, protein: 110, fat: 60, carbs: 200 },
};
const DEC: Goal = {
  effectiveFrom: '2026-12-01',
  values: { kcal: 1650, protein: 100, fat: 55, carbs: 180 },
};
const GOALS = [DEC, NOV]; // volontairement non trié

describe('goalForDate', () => {
  it('renvoie null sans objectif', () => {
    expect(goalForDate([], '2026-12-08')).toBeNull();
  });
  it('prend le plus récent objectif dont la date d’effet est passée', () => {
    expect(goalForDate(GOALS, '2026-12-08')).toBe(DEC);
    expect(goalForDate(GOALS, '2026-11-30')).toBe(NOV);
  });
  it('inclut le jour même de la date d’effet', () => {
    expect(goalForDate(GOALS, '2026-12-01')).toBe(DEC);
  });
  it('utilise le premier objectif pour un jour antérieur à tous', () => {
    expect(goalForDate(GOALS, '2026-10-15')).toBe(NOV);
  });
});
