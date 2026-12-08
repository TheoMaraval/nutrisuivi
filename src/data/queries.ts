import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Goal } from '../domain/goals';
import type { Nutrients } from '../domain/nutrients';
import type { IsoDate } from '../domain/period';
import { getRepos } from './repos';

/**
 * AuthProvider vide le cache à chaque changement d'utilisateur (déconnexion, connexion, bascule
 * d'un compte à l'autre) : les clés n'ont pas besoin de l'id utilisateur.
 */
export const queryKeys = {
  profile: ['profile'] as const,
  goals: ['goals'] as const,
};

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  });
}

export function useProfile() {
  return useQuery({ queryKey: queryKeys.profile, queryFn: () => getRepos().profile.get() });
}

export function useGoals() {
  return useQuery({ queryKey: queryKeys.goals, queryFn: () => getRepos().goals.list() });
}

export interface SaveGoalInput {
  effectiveFrom: IsoDate;
  values: Nutrients;
}

function byEffectiveFrom(a: Goal, b: Goal): number {
  return a.effectiveFrom.localeCompare(b.effectiveFrom);
}

export function useSaveGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ effectiveFrom, values }: SaveGoalInput) =>
      getRepos().goals.save(effectiveFrom, values),
    onSuccess: (saved) => {
      // Mise à jour immédiate : la garde « objectifs requis » voit le nouvel objectif sans attendre.
      queryClient.setQueryData<Goal[]>(queryKeys.goals, (old = []) =>
        [...old.filter((goal) => goal.effectiveFrom !== saved.effectiveFrom), saved].sort(
          byEffectiveFrom,
        ),
      );
      return queryClient.invalidateQueries({ queryKey: queryKeys.goals });
    },
  });
}
