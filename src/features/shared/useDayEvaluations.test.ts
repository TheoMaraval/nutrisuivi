import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DayTotals } from '../../domain/stats';
import { GOAL, GOAL_VALUES, TODAY } from '../../test/fixtures';
import { useDayEvaluations } from './useDayEvaluations';

const mocks = vi.hoisted(() => ({
  summaries: {} as {
    data?: DayTotals[];
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
  },
  profile: {} as { data?: unknown; isPending: boolean },
  range: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useDaySummaries: (from: string, to: string) => {
    mocks.range(from, to);
    return mocks.summaries;
  },
  useGoals: () => ({ data: [GOAL] }),
  useProfile: () => mocks.profile,
}));

const DAYS = ['2026-12-07', '2026-12-08', '2026-12-09'];
// 1 850 kcal pour 1 650 : 12,1 % d'écart, dans la cible à 15 %, « Proche » à 10 %.
const MONDAY: DayTotals = {
  day: '2026-12-07',
  totals: { ...GOAL_VALUES, kcal: 1850 },
  entriesCount: 2,
};

beforeEach(() => {
  mocks.summaries = { data: [MONDAY], isError: false, refetch: vi.fn() };
  mocks.profile = { data: { tolerances: { kcalPct: 15, macroPct: 15 } }, isPending: false };
  mocks.range.mockClear();
});

describe('useDayEvaluations', () => {
  it('évalue chaque jour avec l’objectif en vigueur et les tolérances du profil', () => {
    const { result } = renderHook(() => useDayEvaluations(DAYS, TODAY));
    expect(mocks.range).toHaveBeenCalledWith('2026-12-07', '2026-12-09');
    expect(result.current.evaluations?.map((e) => e.status)).toEqual([
      'on_target',
      'empty',
      'empty',
    ]);
    expect(result.current.evaluations?.[2].inProgress).toBe(true);
    expect(result.current.goals).toEqual([GOAL]);
    expect(result.current.error).toBeNull();
  });
  it('applique les tolérances par défaut si le profil est illisible', () => {
    mocks.profile = { data: undefined, isPending: false };
    const { result } = renderHook(() => useDayEvaluations(DAYS, TODAY));
    expect(result.current.evaluations?.[0].status).toBe('close');
  });
  it('attend les totaux et le profil', () => {
    mocks.profile = { data: undefined, isPending: true };
    expect(renderHook(() => useDayEvaluations(DAYS, TODAY)).result.current.evaluations).toBeNull();
    mocks.profile = { data: undefined, isPending: false };
    mocks.summaries = { data: undefined, isError: false };
    expect(renderHook(() => useDayEvaluations(DAYS, TODAY)).result.current.evaluations).toBeNull();
  });
  it('signale l’erreur de chargement et relance la lecture', () => {
    const error = new Error('réseau');
    const refetch = vi.fn();
    mocks.summaries = { data: undefined, isError: true, error, refetch };
    const { result } = renderHook(() => useDayEvaluations(DAYS, TODAY));
    expect(result.current.error).toBe(error);
    result.current.retry();
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
