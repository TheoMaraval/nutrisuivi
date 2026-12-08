import { createAuthRepo, type AuthRepo } from './authRepo';
import { createGoalsRepo, type GoalsRepo } from './goalsRepo';
import { createProfileRepo, type ProfileRepo } from './profileRepo';
import { getSupabase } from './supabaseClient';

export interface Repos {
  auth: AuthRepo;
  profile: ProfileRepo;
  goals: GoalsRepo;
}

let repos: Repos | null = null;

/** Repositories branchés sur le client réel. Dans les tests, ce module est remplacé par vi.mock. */
export function getRepos(): Repos {
  if (!repos) {
    const client = getSupabase();
    repos = {
      auth: createAuthRepo(client),
      profile: createProfileRepo(client),
      goals: createGoalsRepo(client),
    };
  }
  return repos;
}
