import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Goal } from '../domain/goals';
import { createQueryClient, queryKeys, useGoals, useProfile, useSaveGoal } from './queries';

const repos = vi.hoisted(() => ({
  profile: { get: vi.fn() },
  goals: { list: vi.fn(), save: vi.fn() },
}));
vi.mock('./repos', () => ({ getRepos: () => repos }));

const GOAL_A: Goal = {
  effectiveFrom: '2026-12-01',
  values: { kcal: 1700, protein: 100, fat: 55, carbs: 190 },
};
const GOAL_B: Goal = {
  effectiveFrom: '2026-12-08',
  values: { kcal: 1650, protein: 100, fat: 55, carbs: 180 },
};

function wrapperFor(client = createQueryClient()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => vi.clearAllMocks());

describe('queries', () => {
  it('useGoals lit les objectifs', async () => {
    repos.goals.list.mockResolvedValue([GOAL_A]);
    const { wrapper } = wrapperFor();
    const { result } = renderHook(() => useGoals(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([GOAL_A]));
  });
  it('useProfile lit le profil', async () => {
    repos.profile.get.mockResolvedValue({ displayName: 'Théo' });
    const { wrapper } = wrapperFor();
    const { result } = renderHook(() => useProfile(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ displayName: 'Théo' }));
  });
  it('useSaveGoal ajoute l’objectif enregistré au cache, trié par date', async () => {
    repos.goals.save.mockResolvedValue(GOAL_A);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.goals, [GOAL_B]);
    const { result } = renderHook(() => useSaveGoal(), { wrapper });
    await act(() =>
      result.current.mutateAsync({ effectiveFrom: GOAL_A.effectiveFrom, values: GOAL_A.values }),
    );
    expect(repos.goals.save).toHaveBeenCalledWith(GOAL_A.effectiveFrom, GOAL_A.values);
    expect(client.getQueryData(queryKeys.goals)).toEqual([GOAL_A, GOAL_B]);
  });
  it('useSaveGoal remplace l’objectif de la même date', async () => {
    const updated: Goal = { ...GOAL_B, values: { ...GOAL_B.values, kcal: 1600 } };
    repos.goals.save.mockResolvedValue(updated);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.goals, [GOAL_B]);
    const { result } = renderHook(() => useSaveGoal(), { wrapper });
    await act(() =>
      result.current.mutateAsync({ effectiveFrom: updated.effectiveFrom, values: updated.values }),
    );
    expect(client.getQueryData(queryKeys.goals)).toEqual([updated]);
  });
});
