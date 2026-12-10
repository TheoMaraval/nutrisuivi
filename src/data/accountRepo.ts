import type { Database } from './database.types';
import { ensureOk, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type Tables = Database['public']['Tables'];
type Row<T extends keyof Tables> = Tables[T]['Row'];

/** Lignes brutes de toutes les tables de l'utilisateur (colonnes de la base), pour l'export RGPD. */
export interface AccountExport {
  profile: Row<'profiles'> | null;
  goals: Row<'goals'>[];
  foods: Row<'foods'>[];
  meals: Row<'meals'>[];
  meal_items: Row<'meal_items'>[];
  favorite_meals: Row<'favorite_meals'>[];
}

/** Limite de lignes d'une réponse PostgREST. */
const PAGE_SIZE = 1000;

/** Lit toutes les lignes, page par page, jusqu'à une page incomplète. */
async function selectAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const batch = unwrap(await page(from, from + PAGE_SIZE - 1));
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) return rows;
  }
}

export function createAccountRepo(client: AppSupabaseClient) {
  return {
    /** La RLS ne laisse lire que les lignes de l'utilisateur connecté ; l'ordre par id rend la pagination stable. */
    async exportData(): Promise<AccountExport> {
      const [profiles, goals, foods, meals, mealItems, favorites] = await Promise.all([
        selectAll((from, to) =>
          client.from('profiles').select('*').order('user_id').range(from, to),
        ),
        selectAll((from, to) => client.from('goals').select('*').order('id').range(from, to)),
        selectAll((from, to) => client.from('foods').select('*').order('id').range(from, to)),
        selectAll((from, to) => client.from('meals').select('*').order('id').range(from, to)),
        selectAll((from, to) => client.from('meal_items').select('*').order('id').range(from, to)),
        selectAll((from, to) =>
          client.from('favorite_meals').select('*').order('id').range(from, to),
        ),
      ]);
      return {
        profile: profiles[0] ?? null,
        goals,
        foods,
        meals,
        meal_items: mealItems,
        favorite_meals: favorites,
      };
    },

    /** Suppression définitive (cascade sur toutes les tables), puis fermeture de la session locale. */
    async deleteAccount(): Promise<void> {
      ensureOk(await client.rpc('delete_my_account'));
      // Le compte n'existe plus : la révocation côté serveur est inutile, seule la session locale reste.
      await client.auth.signOut({ scope: 'local' });
    },
  };
}

export type AccountRepo = ReturnType<typeof createAccountRepo>;
