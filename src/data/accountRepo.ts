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

/**
 * Lit toutes les lignes par pagination par clé (`gt` sur la dernière clé lue), jusqu'à une page vide :
 * pas de doublon et pas de dépendance au réglage `max_rows`. Limites : une ligne insérée pendant
 * l'export avec une clé inférieure au curseur est manquée, et les tables sont lues en parallèle,
 * pas dans un même instantané (l'export reflète donc un état approximatif si l'on écrit en même temps).
 */
async function selectAll<T extends object>(
  key: keyof T & string,
  fetchPage: (after: string | null) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  let after: string | null = null;
  for (;;) {
    const batch: T[] = unwrap(await fetchPage(after));
    if (batch.length === 0) return rows;
    rows.push(...batch);
    after = String(batch[batch.length - 1][key]);
  }
}

export function createAccountRepo(client: AppSupabaseClient) {
  return {
    /** La RLS ne laisse lire que les lignes de l'utilisateur connecté ; la clé de tri rend la pagination stable. */
    async exportData(): Promise<AccountExport> {
      const [profiles, goals, foods, meals, mealItems, favorites] = await Promise.all([
        selectAll('user_id', (after) => {
          const query = client.from('profiles').select('*').order('user_id').limit(PAGE_SIZE);
          return after === null ? query : query.gt('user_id', after);
        }),
        selectAll('id', (after) => {
          const query = client.from('goals').select('*').order('id').limit(PAGE_SIZE);
          return after === null ? query : query.gt('id', after);
        }),
        selectAll('id', (after) => {
          const query = client.from('foods').select('*').order('id').limit(PAGE_SIZE);
          return after === null ? query : query.gt('id', after);
        }),
        selectAll('id', (after) => {
          const query = client.from('meals').select('*').order('id').limit(PAGE_SIZE);
          return after === null ? query : query.gt('id', after);
        }),
        selectAll('id', (after) => {
          const query = client.from('meal_items').select('*').order('id').limit(PAGE_SIZE);
          return after === null ? query : query.gt('id', after);
        }),
        selectAll('id', (after) => {
          const query = client.from('favorite_meals').select('*').order('id').limit(PAGE_SIZE);
          return after === null ? query : query.gt('id', after);
        }),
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
      try {
        await client.auth.signOut({ scope: 'local' });
      } catch {
        // Ignoré : le compte est déjà supprimé, la session locale expirera d'elle-même.
      }
    },
  };
}

export type AccountRepo = ReturnType<typeof createAccountRepo>;
