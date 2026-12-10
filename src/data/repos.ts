import { createAccountRepo, type AccountRepo } from './accountRepo';
import { createAuthRepo, type AuthRepo } from './authRepo';
import { createFavoritesRepo, type FavoritesRepo } from './favoritesRepo';
import { createFoodsRepo, type FoodsRepo } from './foodsRepo';
import { createGoalsRepo, type GoalsRepo } from './goalsRepo';
import { createMealsRepo, type MealsRepo } from './mealsRepo';
import { createProfileRepo, type ProfileRepo } from './profileRepo';
import { createSummariesRepo, type SummariesRepo } from './summariesRepo';
import { getSupabase } from './supabaseClient';

export interface Repos {
  account: AccountRepo;
  auth: AuthRepo;
  profile: ProfileRepo;
  goals: GoalsRepo;
  foods: FoodsRepo;
  meals: MealsRepo;
  favorites: FavoritesRepo;
  summaries: SummariesRepo;
}

let repos: Repos | null = null;

/** Repositories branchés sur le client réel. Dans les tests, ce module est remplacé par vi.mock. */
export function getRepos(): Repos {
  if (!repos) {
    const client = getSupabase();
    repos = {
      account: createAccountRepo(client),
      auth: createAuthRepo(client),
      profile: createProfileRepo(client),
      goals: createGoalsRepo(client),
      foods: createFoodsRepo(client),
      meals: createMealsRepo(client),
      favorites: createFavoritesRepo(client),
      summaries: createSummariesRepo(client),
    };
  }
  return repos;
}
