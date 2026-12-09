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
  /** Préfixe de tous les résumés de jours en cache (Historique, Bilan). */
  summaries: ['summaries'] as const,
  summariesBetween: (from: IsoDate, to: IsoDate) => ['summaries', from, to] as const,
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

/** Totaux par jour saisi (`daily_summaries`) ; l'objectif s'ajoute avec `attachGoals`. */
export function useDaySummaries(from: IsoDate, to: IsoDate) {
  return useQuery({
    queryKey: queryKeys.summariesBetween(from, to),
    queryFn: () => getRepos().summaries.listBetween(from, to),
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

/**
 * Les mutations de repas partagent une clé et un `scope` : leurs requêtes partent une à une, dans
 * l'ordre (une suppression ne doublera pas l'enregistrement qu'elle suit), tandis que `onMutate`
 * met l'écran à jour tout de suite.
 */
const MEAL_MUTATION = { mutationKey: queryKeys.meals, scope: { id: 'meals' } };

/**
 * Par période en cache : version du repas avant la mutation (`undefined` : il n'y était pas) et
 * présence du repas juste après la mise à jour optimiste.
 */
type MealRollback = Array<[key: QueryKey, previous: Meal | undefined, presentAfter: boolean]>;

/** Applique `update` à chaque période de repas en cache ; note de quoi annuler pour le repas `id`. */
function patchCachedMeals(
  queryClient: QueryClient,
  id: string,
  update: (meals: Meal[], from: IsoDate, to: IsoDate) => Meal[],
): MealRollback {
  const rollback: MealRollback = [];
  for (const [key, meals] of queryClient.getQueriesData<Meal[]>({ queryKey: queryKeys.meals })) {
    const [, from, to] = key;
    if (!meals || typeof from !== 'string' || typeof to !== 'string') continue;
    const updated = update(meals, from, to);
    rollback.push([
      key,
      meals.find((meal) => meal.id === id),
      updated.some((meal) => meal.id === id),
    ]);
    queryClient.setQueryData<Meal[]>(key, updated);
  }
  return rollback;
}

/**
 * Annule la mutation du seul repas `id` dans le cache actuel, sans toucher aux mises à jour
 * optimistes des autres mutations. Si une mutation suivante a déjà ajouté ou retiré ce repas
 * dans une période, cette période est laissée telle quelle.
 */
function restoreMeal(queryClient: QueryClient, id: string, rollback: MealRollback): void {
  for (const [key, previous, presentAfter] of rollback) {
    queryClient.setQueryData<Meal[]>(key, (meals) => {
      if (!meals) return meals;
      const present = meals.some((meal) => meal.id === id);
      if (present !== presentAfter) return meals;
      if (present) {
        return previous
          ? meals.map((meal) => (meal.id === id ? previous : meal))
          : meals.filter((meal) => meal.id !== id);
      }
      return previous ? [...meals, previous] : meals;
    });
  }
}

/**
 * Relit les périodes de repas et les résumés de jours (Historique, Bilan) une fois la dernière
 * mutation de repas terminée : relire plus tôt ferait réapparaître ou disparaître des repas dont
 * la mutation est encore en cours. Pendant `onSettled`, la mutation courante compte encore parmi
 * celles en cours. Les résumés ne sont pas mis à jour de façon optimiste.
 */
function invalidateMealsAfterLast(queryClient: QueryClient) {
  if (queryClient.isMutating({ mutationKey: queryKeys.meals }) > 1) return undefined;
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
    queryClient.invalidateQueries({ queryKey: queryKeys.summaries }),
  ]);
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
    ...MEAL_MUTATION,
    mutationFn: (meal: MealInput) => getRepos().meals.save(meal),
    onMutate: async (meal) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.meals });
      const createdAt = cachedMeal(queryClient, meal.id)?.createdAt ?? new Date().toISOString();
      const saved: Meal = { ...meal, createdAt };
      const rollback = patchCachedMeals(queryClient, meal.id, (meals, from, to) => {
        const others = meals.filter((m) => m.id !== meal.id);
        return meal.eatenOn >= from && meal.eatenOn <= to ? [...others, saved] : others;
      });
      return { rollback };
    },
    onError: (error, meal, context) => {
      if (context) restoreMeal(queryClient, meal.id, context.rollback);
      onError?.(error);
    },
    onSettled: () => invalidateMealsAfterLast(queryClient),
  });
}

/** Supprime un repas : retiré tout de suite, remis si la suppression échoue. */
export function useDeleteMeal({ onError }: MutationFeedback = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    ...MEAL_MUTATION,
    mutationFn: (meal: Meal) => getRepos().meals.remove(meal.id),
    onMutate: async (meal) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.meals });
      const rollback = patchCachedMeals(queryClient, meal.id, (meals) =>
        meals.filter((m) => m.id !== meal.id),
      );
      return { rollback };
    },
    onError: (error, meal, context) => {
      if (context) restoreMeal(queryClient, meal.id, context.rollback);
      onError?.(error);
    },
    onSettled: () => invalidateMealsAfterLast(queryClient),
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
