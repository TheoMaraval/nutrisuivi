import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Goal } from '../domain/goals';
import type { Meal } from '../domain/meals';
import {
  createQueryClient,
  queryKeys,
  useCreateFavorite,
  useDaySummaries,
  useDeleteFavorite,
  useDeleteFood,
  useDeleteGoal,
  useDeleteMeal,
  useFavorites,
  useFoods,
  useGoals,
  useMealsBetween,
  useProfile,
  useRenameFavorite,
  useSaveFood,
  useSaveGoal,
  useSetFoodArchived,
  useSaveMeal,
  useUpdateProfile,
} from './queries';

const repos = vi.hoisted(() => ({
  profile: { get: vi.fn(), update: vi.fn() },
  goals: { list: vi.fn(), save: vi.fn(), remove: vi.fn() },
  foods: {
    list: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    setArchived: vi.fn(),
    remove: vi.fn(),
  },
  favorites: { list: vi.fn(), create: vi.fn(), rename: vi.fn(), remove: vi.fn() },
  meals: { listBetween: vi.fn(), save: vi.fn(), remove: vi.fn() },
  summaries: { listBetween: vi.fn() },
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

describe('useDeleteGoal', () => {
  it('retire l’objectif du cache puis relit les objectifs', async () => {
    repos.goals.remove.mockResolvedValue(undefined);
    repos.goals.list.mockResolvedValue([GOAL_A]);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.goals, [GOAL_A, GOAL_B]);
    const { result } = renderHook(() => useDeleteGoal(), { wrapper });
    await act(() => result.current.mutateAsync(GOAL_B.effectiveFrom));
    expect(repos.goals.remove).toHaveBeenCalledWith(GOAL_B.effectiveFrom);
    expect(client.getQueryData(queryKeys.goals)).toEqual([GOAL_A]);
    expect(client.getQueryState(queryKeys.goals)?.isInvalidated).toBe(true);
  });
  it('laisse le cache intact si la suppression échoue', async () => {
    repos.goals.remove.mockRejectedValue(new Error('boom'));
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.goals, [GOAL_A, GOAL_B]);
    const { result } = renderHook(() => useDeleteGoal(), { wrapper });
    await act(() => result.current.mutateAsync(GOAL_B.effectiveFrom).catch(() => undefined));
    expect(client.getQueryData(queryKeys.goals)).toEqual([GOAL_A, GOAL_B]);
  });
});

describe('useUpdateProfile', () => {
  const PROFILE = {
    userId: 'u1',
    displayName: 'Théo',
    tolerances: { kcalPct: 10, macroPct: 15 },
    extraNutrients: [],
    consentedAt: '2026-12-08T10:00:00+00:00',
  };
  it('remplace le profil en cache par le profil enregistré', async () => {
    const saved = { ...PROFILE, tolerances: { kcalPct: 12, macroPct: 20 } };
    repos.profile.update.mockResolvedValue(saved);
    repos.profile.get.mockResolvedValue(saved);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.profile, PROFILE);
    const { result } = renderHook(() => useUpdateProfile(), { wrapper });
    const patch = { tolerances: { kcalPct: 12, macroPct: 20 } };
    await act(() => result.current.mutateAsync({ userId: 'u1', patch }));
    expect(repos.profile.update).toHaveBeenCalledWith('u1', patch);
    expect(client.getQueryData(queryKeys.profile)).toEqual(saved);
    expect(client.getQueryState(queryKeys.profile)?.isInvalidated).toBe(true);
  });
});

const WEEK = queryKeys.mealsBetween('2026-12-07', '2026-12-13');
const NEXT_WEEK = queryKeys.mealsBetween('2026-12-14', '2026-12-20');
const BREAKFAST: Meal = {
  id: 'm1',
  eatenOn: '2026-12-09',
  slot: 'breakfast',
  name: null,
  createdAt: '2026-12-09T07:30:00.000Z',
  items: [
    {
      foodId: null,
      label: 'Café',
      quantityG: null,
      values: { kcal: 5, protein: 0.3, fat: 0, carbs: 0.5 },
      overridden: [],
    },
  ],
};
// eslint-disable-next-line @typescript-eslint/no-unused-vars -- on retire createdAt
const { createdAt: _createdAt, ...BREAKFAST_INPUT } = BREAKFAST;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('lectures', () => {
  it('useFoods, useFavorites et useMealsBetween lisent leurs repositories', async () => {
    repos.foods.list.mockResolvedValue(['aliment']);
    const favoriteList = { favorites: ['favori'], unreadable: [] };
    repos.favorites.list.mockResolvedValue(favoriteList);
    repos.meals.listBetween.mockResolvedValue([BREAKFAST]);
    const { wrapper } = wrapperFor();
    const foods = renderHook(() => useFoods(), { wrapper });
    const favorites = renderHook(() => useFavorites(), { wrapper });
    const meals = renderHook(() => useMealsBetween('2026-12-07', '2026-12-13'), { wrapper });
    await waitFor(() => expect(foods.result.current.data).toEqual(['aliment']));
    await waitFor(() => expect(favorites.result.current.data).toEqual(favoriteList));
    await waitFor(() => expect(meals.result.current.data).toEqual([BREAKFAST]));
    expect(repos.meals.listBetween).toHaveBeenCalledWith('2026-12-07', '2026-12-13');
  });

  it('useDaySummaries lit les totaux de la période', async () => {
    repos.summaries.listBetween.mockResolvedValue(['jour']);
    const { client, wrapper } = wrapperFor();
    const { result } = renderHook(() => useDaySummaries('2026-12-01', '2026-12-31'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.data).toEqual(['jour']));
    expect(repos.summaries.listBetween).toHaveBeenCalledWith('2026-12-01', '2026-12-31');
    // Sous ['summaries', …] : c'est cette clé que les mutations de repas invalident.
    expect(client.getQueryData(queryKeys.summariesBetween('2026-12-01', '2026-12-31'))).toEqual([
      'jour',
    ]);
  });
});

describe('useSaveMeal', () => {
  it('ajoute le repas tout de suite dans les périodes qui contiennent son jour', async () => {
    const save = deferred<void>();
    repos.meals.save.mockReturnValue(save.promise);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, []);
    client.setQueryData(NEXT_WEEK, []);
    const { result } = renderHook(() => useSaveMeal(), { wrapper });
    act(() => result.current.mutate(BREAKFAST_INPUT));
    await waitFor(() => expect(client.getQueryData<Meal[]>(WEEK)).toHaveLength(1));
    expect(client.getQueryData<Meal[]>(WEEK)?.[0]).toMatchObject(BREAKFAST_INPUT);
    expect(client.getQueryData(NEXT_WEEK)).toEqual([]);
    expect(repos.meals.save).toHaveBeenCalledWith(BREAKFAST_INPUT);
    await act(async () => save.resolve());
    expect(client.getQueryState(WEEK)?.isInvalidated).toBe(true);
  });
  it('remplace un repas modifié en gardant son heure de saisie', async () => {
    repos.meals.save.mockResolvedValue(undefined);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useSaveMeal(), { wrapper });
    await act(() => result.current.mutateAsync({ ...BREAKFAST_INPUT, slot: 'snack' }));
    expect(client.getQueryData(WEEK)).toEqual([{ ...BREAKFAST, slot: 'snack' }]);
  });
  it('restaure le cache et prévient en cas d’échec', async () => {
    repos.meals.save.mockRejectedValue(new Error('réseau'));
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, []);
    const { result } = renderHook(() => useSaveMeal({ onError }), { wrapper });
    act(() => result.current.mutate(BREAKFAST_INPUT));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(Error)));
    expect(client.getQueryData(WEEK)).toEqual([]);
  });
});

describe('useDeleteMeal', () => {
  it('retire le repas tout de suite', async () => {
    const remove = deferred<void>();
    repos.meals.remove.mockReturnValue(remove.promise);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useDeleteMeal(), { wrapper });
    act(() => result.current.mutate(BREAKFAST));
    await waitFor(() => expect(client.getQueryData(WEEK)).toEqual([]));
    expect(repos.meals.remove).toHaveBeenCalledWith('m1');
    await act(async () => remove.resolve());
  });
  it('remet le repas et prévient en cas d’échec', async () => {
    repos.meals.remove.mockRejectedValue(new Error('réseau'));
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useDeleteMeal({ onError }), { wrapper });
    act(() => result.current.mutate(BREAKFAST));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(client.getQueryData(WEEK)).toEqual([BREAKFAST]);
  });
});

describe('useCreateFavorite', () => {
  it('crée le favori puis rafraîchit la liste', async () => {
    repos.favorites.create.mockResolvedValue({ id: 'fav1' });
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.favorites, []);
    const { result } = renderHook(() => useCreateFavorite(), { wrapper });
    const input = { name: 'Petit-déj', defaultSlot: null, items: [] };
    await act(() => result.current.mutateAsync(input));
    expect(repos.favorites.create).toHaveBeenCalledWith(input);
    expect(client.getQueryState(queryKeys.favorites)?.isInvalidated).toBe(true);
  });
  it('prévient en cas d’échec', async () => {
    repos.favorites.create.mockRejectedValue(new Error('refus'));
    const onError = vi.fn();
    const { wrapper } = wrapperFor();
    const { result } = renderHook(() => useCreateFavorite({ onError }), { wrapper });
    act(() => result.current.mutate({ name: 'x', defaultSlot: null, items: [] }));
    await waitFor(() => expect(onError).toHaveBeenCalled());
  });
});

describe('renommer et supprimer un favori', () => {
  it('useRenameFavorite appelle le repository puis relit les favoris', async () => {
    repos.favorites.rename.mockResolvedValue({ id: 'fav1' });
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.favorites, { favorites: [], unreadable: [] });
    const { result } = renderHook(() => useRenameFavorite(), { wrapper });
    await act(() => result.current.mutateAsync({ id: 'fav1', name: 'Nouveau' }));
    expect(repos.favorites.rename).toHaveBeenCalledWith('fav1', 'Nouveau');
    expect(client.getQueryState(queryKeys.favorites)?.isInvalidated).toBe(true);
  });
  it('useDeleteFavorite appelle le repository puis relit les favoris', async () => {
    repos.favorites.remove.mockResolvedValue(undefined);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.favorites, { favorites: [], unreadable: [] });
    const { result } = renderHook(() => useDeleteFavorite(), { wrapper });
    await act(() => result.current.mutateAsync('fav1'));
    expect(repos.favorites.remove).toHaveBeenCalledWith('fav1');
    expect(client.getQueryState(queryKeys.favorites)?.isInvalidated).toBe(true);
  });
});

describe('mutations d’aliments', () => {
  const INPUT = {
    name: 'Skyr',
    category: 'laitiers' as const,
    per100g: { kcal: 57, protein: 10, fat: 0.2, carbs: 3.6 },
    defaultPortionG: null,
  };

  it('useSaveFood crée sans id puis relit les aliments', async () => {
    repos.foods.create.mockResolvedValue({ id: 'f1' });
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.foods, []);
    const { result } = renderHook(() => useSaveFood(), { wrapper });
    await act(() => result.current.mutateAsync({ input: INPUT }));
    expect(repos.foods.create).toHaveBeenCalledWith(INPUT);
    expect(repos.foods.update).not.toHaveBeenCalled();
    expect(client.getQueryState(queryKeys.foods)?.isInvalidated).toBe(true);
  });
  it('useSaveFood modifie avec un id', async () => {
    repos.foods.update.mockResolvedValue({ id: 'f1' });
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.foods, []);
    const { result } = renderHook(() => useSaveFood(), { wrapper });
    await act(() => result.current.mutateAsync({ id: 'f1', input: INPUT }));
    expect(repos.foods.update).toHaveBeenCalledWith('f1', INPUT);
    expect(repos.foods.create).not.toHaveBeenCalled();
    expect(client.getQueryState(queryKeys.foods)?.isInvalidated).toBe(true);
  });
  it('useSetFoodArchived archive puis relit les aliments', async () => {
    repos.foods.setArchived.mockResolvedValue({ id: 'f1' });
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.foods, []);
    const { result } = renderHook(() => useSetFoodArchived(), { wrapper });
    await act(() => result.current.mutateAsync({ id: 'f1', archived: true }));
    expect(repos.foods.setArchived).toHaveBeenCalledWith('f1', true);
    expect(client.getQueryState(queryKeys.foods)?.isInvalidated).toBe(true);
  });
  it('useDeleteFood renvoie le résultat du repository puis relit les aliments', async () => {
    repos.foods.remove.mockResolvedValue('archived');
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.foods, []);
    const { result } = renderHook(() => useDeleteFood(), { wrapper });
    let outcome: unknown;
    await act(async () => {
      outcome = await result.current.mutateAsync('f1');
    });
    expect(outcome).toBe('archived');
    expect(repos.foods.remove).toHaveBeenCalledWith('f1');
    expect(client.getQueryState(queryKeys.foods)?.isInvalidated).toBe(true);
  });
  it('laisse les aliments intacts si l’enregistrement échoue', async () => {
    repos.foods.create.mockRejectedValue(new Error('refus'));
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.foods, []);
    const { result } = renderHook(() => useSaveFood(), { wrapper });
    await act(() => result.current.mutateAsync({ input: INPUT }).catch(() => undefined));
    expect(client.getQueryState(queryKeys.foods)?.isInvalidated).toBe(false);
  });
});

describe('mutations de repas concurrentes', () => {
  const LUNCH: Meal = { ...BREAKFAST, id: 'm2', slot: 'lunch' };
  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- on retire createdAt
  const { createdAt: _lunchCreatedAt, ...LUNCH_INPUT } = LUNCH;

  function renderMealMutations(feedback: { onError?: (error: unknown) => void } = {}) {
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, []);
    const { result } = renderHook(
      () => ({
        first: useSaveMeal(feedback),
        second: useSaveMeal(feedback),
        remove: useDeleteMeal(feedback),
      }),
      { wrapper },
    );
    return { client, result };
  }

  it('n’invalide les périodes qu’après la dernière mutation', async () => {
    const first = deferred<void>();
    const second = deferred<void>();
    repos.meals.save.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { client, result } = renderMealMutations();
    act(() => result.current.first.mutate(BREAKFAST_INPUT));
    act(() => result.current.second.mutate(LUNCH_INPUT));
    await waitFor(() => expect(client.getQueryData<Meal[]>(WEEK)).toHaveLength(2));
    await act(async () => first.resolve());
    await waitFor(() => expect(repos.meals.save).toHaveBeenCalledTimes(2));
    expect(client.getQueryData<Meal[]>(WEEK)?.map((meal) => meal.id)).toEqual(['m1', 'm2']);
    expect(client.getQueryState(WEEK)?.isInvalidated).toBe(false);
    await act(async () => second.resolve());
    await waitFor(() => expect(client.getQueryState(WEEK)?.isInvalidated).toBe(true));
  });

  it('relit aussi les résumés de jours, après la dernière mutation seulement', async () => {
    const month = queryKeys.summariesBetween('2026-12-01', '2026-12-31');
    const first = deferred<void>();
    const second = deferred<void>();
    repos.meals.save.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { client, result } = renderMealMutations();
    client.setQueryData(month, []);
    act(() => result.current.first.mutate(BREAKFAST_INPUT));
    act(() => result.current.second.mutate(LUNCH_INPUT));
    await act(async () => first.resolve());
    await waitFor(() => expect(repos.meals.save).toHaveBeenCalledTimes(2));
    expect(client.getQueryState(month)?.isInvalidated).toBe(false);
    await act(async () => second.resolve());
    await waitFor(() => expect(client.getQueryState(month)?.isInvalidated).toBe(true));
  });

  it('une suppression relit aussi les résumés de jours', async () => {
    const month = queryKeys.summariesBetween('2026-12-01', '2026-12-31');
    repos.meals.remove.mockResolvedValue(undefined);
    const { client, result } = renderMealMutations();
    client.setQueryData(month, []);
    await act(() => result.current.remove.mutateAsync(BREAKFAST));
    await waitFor(() => expect(client.getQueryState(month)?.isInvalidated).toBe(true));
  });

  it('l’échec d’un enregistrement ne retire que son repas', async () => {
    const first = deferred<void>();
    const second = deferred<void>();
    repos.meals.save.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const onError = vi.fn();
    const { client, result } = renderMealMutations({ onError });
    act(() => result.current.first.mutate(BREAKFAST_INPUT));
    act(() => result.current.second.mutate(LUNCH_INPUT));
    await waitFor(() => expect(client.getQueryData<Meal[]>(WEEK)).toHaveLength(2));
    await act(async () => first.reject(new Error('réseau')));
    await waitFor(() => expect(onError).toHaveBeenCalledTimes(1));
    expect(client.getQueryData<Meal[]>(WEEK)?.map((meal) => meal.id)).toEqual(['m2']);
    await act(async () => second.resolve());
    expect(client.getQueryData<Meal[]>(WEEK)?.map((meal) => meal.id)).toEqual(['m2']);
  });

  it('la suppression ne part qu’une fois l’enregistrement terminé', async () => {
    const save = deferred<void>();
    repos.meals.save.mockReturnValue(save.promise);
    repos.meals.remove.mockResolvedValue(undefined);
    const { client, result } = renderMealMutations();
    act(() => result.current.first.mutate(BREAKFAST_INPUT));
    act(() => result.current.remove.mutate({ ...BREAKFAST }));
    await waitFor(() => expect(client.getQueryData(WEEK)).toEqual([]));
    expect(repos.meals.save).toHaveBeenCalledTimes(1);
    expect(repos.meals.remove).not.toHaveBeenCalled();
    await act(async () => save.resolve());
    await waitFor(() => expect(repos.meals.remove).toHaveBeenCalledWith('m1'));
  });

  it('un enregistrement en échec ne fait pas revenir un repas supprimé ensuite', async () => {
    const save = deferred<void>();
    const remove = deferred<void>();
    repos.meals.save.mockReturnValue(save.promise);
    repos.meals.remove.mockReturnValue(remove.promise);
    const { client, result } = renderMealMutations();
    client.setQueryData(WEEK, [BREAKFAST]);
    act(() => result.current.first.mutate({ ...BREAKFAST_INPUT, slot: 'snack' }));
    act(() => result.current.remove.mutate(BREAKFAST));
    await waitFor(() => expect(client.getQueryData(WEEK)).toEqual([]));
    await act(async () => save.reject(new Error('réseau')));
    await waitFor(() => expect(repos.meals.remove).toHaveBeenCalledWith('m1'));
    expect(client.getQueryData(WEEK)).toEqual([]);
    await act(async () => remove.resolve());
  });

  it('remet la version d’avant d’un repas modifié si l’enregistrement échoue', async () => {
    repos.meals.save.mockRejectedValue(new Error('réseau'));
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useSaveMeal({ onError }), { wrapper });
    act(() => result.current.mutate({ ...BREAKFAST_INPUT, slot: 'snack' }));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(client.getQueryData(WEEK)).toEqual([BREAKFAST]);
  });

  it('remet un repas déplacé dans une autre semaine si l’enregistrement échoue', async () => {
    repos.meals.save.mockRejectedValue(new Error('réseau'));
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    client.setQueryData(NEXT_WEEK, []);
    const { result } = renderHook(() => useSaveMeal({ onError }), { wrapper });
    act(() => result.current.mutate({ ...BREAKFAST_INPUT, eatenOn: '2026-12-15' }));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(client.getQueryData(WEEK)).toEqual([BREAKFAST]);
    expect(client.getQueryData(NEXT_WEEK)).toEqual([]);
  });

  it('onError voit le cache déjà restauré', async () => {
    repos.meals.save.mockRejectedValue(new Error('réseau'));
    repos.meals.remove.mockRejectedValue(new Error('réseau'));
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const seen: unknown[] = [];
    const onError = () => seen.push(client.getQueryData(WEEK));
    const { result } = renderHook(
      () => ({ save: useSaveMeal({ onError }), remove: useDeleteMeal({ onError }) }),
      { wrapper },
    );
    await act(async () => {
      await result.current.save.mutateAsync(LUNCH_INPUT).catch(() => undefined);
    });
    await act(async () => {
      await result.current.remove.mutateAsync(BREAKFAST).catch(() => undefined);
    });
    expect(seen).toEqual([[BREAKFAST], [BREAKFAST]]);
  });
});

describe('hors ligne', () => {
  afterEach(() => onlineManager.setOnline(true));

  it('un enregistrement échoue tout de suite au lieu d’attendre le réseau', async () => {
    onlineManager.setOnline(false);
    repos.meals.save.mockRejectedValue(new Error('Failed to fetch'));
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, []);
    const { result } = renderHook(() => useSaveMeal({ onError }), { wrapper });
    act(() => result.current.mutate(BREAKFAST_INPUT));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(Error)));
    expect(repos.meals.save).toHaveBeenCalledWith(BREAKFAST_INPUT);
    expect(client.getQueryData(WEEK)).toEqual([]);
  });
});

describe('changement de compte pendant une mutation', () => {
  it('une suppression qui échoue après la bascule n’écrit pas dans le cache du nouveau compte', async () => {
    const remove = deferred<void>();
    repos.meals.remove.mockReturnValue(remove.promise);
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useDeleteMeal({ onError }), { wrapper });
    act(() => result.current.mutate(BREAKFAST));
    await waitFor(() => expect(client.getQueryData(WEEK)).toEqual([]));
    // AuthProvider vide le cache au changement d'utilisateur, puis l'écran relit la semaine de B.
    client.clear();
    client.setQueryData(WEEK, []);
    await act(async () => remove.reject(new Error('réseau')));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(client.getQueryData(WEEK)).toEqual([]);
  });
});
