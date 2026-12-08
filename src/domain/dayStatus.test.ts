import { describe, expect, it } from 'vitest';
import type { Nutrients } from './nutrients';
import { dayStatus, DEFAULT_TOLERANCES, deviationPct } from './dayStatus';

const GOAL: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
const day = (over: Partial<Nutrients>): Nutrients => ({ ...GOAL, ...over });

describe('deviationPct', () => {
  it('mesure l’écart relatif en %', () => {
    expect(deviationPct(1815, 1650)).toBe(10);
    expect(deviationPct(1485, 1650)).toBe(10);
  });
  it('gère un objectif nul', () => {
    expect(deviationPct(0, 0)).toBe(0);
    expect(deviationPct(5, 0)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('dayStatus', () => {
  it('a des tolérances par défaut de 10 % (kcal) et 15 % (macros)', () => {
    expect(DEFAULT_TOLERANCES).toEqual({ kcalPct: 10, macroPct: 15 });
  });
  it('est vide sans saisie, quelles que soient les valeurs', () => {
    expect(dayStatus(day({}), GOAL, 0)).toBe('empty');
  });
  it('respecte exactement les bornes kcal (10 % / 20 %)', () => {
    expect(dayStatus(day({ kcal: 1815 }), GOAL, 3)).toBe('on_target');
    expect(dayStatus(day({ kcal: 1485 }), GOAL, 3)).toBe('on_target');
    expect(dayStatus(day({ kcal: 1817 }), GOAL, 3)).toBe('close');
    expect(dayStatus(day({ kcal: 1980 }), GOAL, 3)).toBe('close');
    expect(dayStatus(day({ kcal: 1982 }), GOAL, 3)).toBe('off_target');
  });
  it('respecte exactement les bornes macros (15 % / 30 %)', () => {
    expect(dayStatus(day({ protein: 115 }), GOAL, 3)).toBe('on_target');
    expect(dayStatus(day({ protein: 116 }), GOAL, 3)).toBe('close');
    expect(dayStatus(day({ carbs: 234 }), GOAL, 3)).toBe('close');
    expect(dayStatus(day({ fat: 72 }), GOAL, 3)).toBe('off_target');
  });
  it('utilise des tolérances personnalisées', () => {
    expect(dayStatus(day({ kcal: 1733 }), GOAL, 3, { kcalPct: 5, macroPct: 5 })).toBe('close');
  });
  it('absorbe le bruit flottant aux bornes', () => {
    const goal = { ...GOAL, fat: 22 };
    expect(dayStatus({ ...goal, fat: 25.3 }, goal, 3)).toBe('on_target');
    expect(dayStatus({ ...goal, fat: 18.7 }, goal, 3)).toBe('on_target');
  });
  it('ignore les nutriments supplémentaires', () => {
    expect(dayStatus(day({ fiber: 0 }), { ...GOAL, fiber: 30 }, 3)).toBe('on_target');
  });
});
