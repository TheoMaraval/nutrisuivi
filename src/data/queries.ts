import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import type { Goal } from '../domain/goals';
import type { Meal, MealInput } from '../domain/meals';
import type { Nutrients } from '../domain/nutrients';
import type { IsoDate } from '../domain/period';
import type { FavoriteInput } from './favoritesRepo';
import { getRepos } from './repos';

/**
 * AuthProvider vide le cache à chaque changement d'utilisateur (déconnexion, connexion, bascule
 * d'un compte à l'autre) : les clés n'ont pas besoin de l'id utilisateur.
 */
export const queryKeys = {
  profile: ['profile'] as const,
  goals: ['goals'] as const,
  foods: ['foods'] as const,
  favorites: ['favorites'] as const,
  /** Préfixe de toutes les périodes de repas en cache. */
  meals: ['meals'] as const,
  mealsBetween: (from: IsoDate, to: IsoDate) => ['meals', from, to] as const,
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

/** Les aliments changent rarement (gestion au plan 5) : 5 minutes avant de les relire. */
export function useFoods() {
  return useQuery({
    queryKey: queryKeys.foods,
    queryFn: () => getRepos().foods.list(),
    staleTime: 5 * 60_000,
  });
}

export function useFavorites() {
  return useQuery({ queryKey: queryKeys.favorites, queryFn: () => getRepos().favorites.list() });
}

export function useMealsBetween(from: IsoDate, to: IsoDate) {
  return useQuery({
    queryKey: queryKeys.mealsBetween(from, to),
    queryFn: () => getRepos().meals.listBetween(from, to),
  });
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

/** `onError` est appelé à chaque échec, après la restauration du cache. */
export interface MutationFeedback {
  onError?: (error: unknown) => void;
}

type MealsSnapshot = Array<[QueryKey, Meal[]]>;

/** Applique `update` à chaque période de repas en cache ; renvoie l'état d'avant pour l'annuler. */
function patchCachedMeals(
  queryClient: QueryClient,
  update: (meals: Meal[], from: IsoDate, to: IsoDate) => Meal[],
): MealsSnapshot {
  const snapshot: MealsSnapshot = [];
  for (const [key, meals] of queryClient.getQueriesData<Meal[]>({ queryKey: queryKeys.meals })) {
    const [, from, to] = key;
    if (!meals || typeof from !== 'string' || typeof to !== 'string') continue;
    snapshot.push([key, meals]);
    queryClient.setQueryData<Meal[]>(key, update(meals, from, to));
  }
  return snapshot;
}

function restoreMeals(queryClient: QueryClient, snapshot: MealsSnapshot): void {
  for (const [key, meals] of snapshot) queryClient.setQueryData(key, meals);
}

function cachedMeal(queryClient: QueryClient, id: string): Meal | undefined {
  for (const [, meals] of queryClient.getQueriesData<Meal[]>({ queryKey: queryKeys.meals })) {
    const found = meals?.find((meal) => meal.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Crée ou modifie un repas : visible tout de suite, restauré si l'enregistrement échoue. */
export function useSaveMeal({ onError }: MutationFeedback = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (meal: MealInput) => getRepos().meals.save(meal),
    onMutate: async (meal) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.meals });
      const createdAt = cachedMeal(queryClient, meal.id)?.createdAt ?? new Date().toISOString();
      const saved: Meal = { ...meal, createdAt };
      const snapshot = patchCachedMeals(queryClient, (meals, from, to) => {
        const others = meals.filter((m) => m.id !== meal.id);
        return meal.eatenOn >= from && meal.eatenOn <= to ? [...others, saved] : others;
      });
      return { snapshot };
    },
    onError: (error, _meal, context) => {
      if (context) restoreMeals(queryClient, context.snapshot);
      onError?.(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
  });
}

/** Supprime un repas : retiré tout de suite, remis si la suppression échoue. */
export function useDeleteMeal({ onError }: MutationFeedback = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (meal: Meal) => getRepos().meals.remove(meal.id),
    onMutate: async (meal) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.meals });
      const snapshot = patchCachedMeals(queryClient, (meals) =>
        meals.filter((m) => m.id !== meal.id),
      );
      return { snapshot };
    },
    onError: (error, _meal, context) => {
      if (context) restoreMeals(queryClient, context.snapshot);
      onError?.(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
  });
}

export function useCreateFavorite({ onError }: MutationFeedback = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: FavoriteInput) => getRepos().favorites.create(input),
    onError: (error) => onError?.(error),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.favorites }),
  });
}
