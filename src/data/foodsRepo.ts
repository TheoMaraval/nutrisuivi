import { isFoodCategory, type Food } from '../domain/foods';
import { nutrientsFromColumns } from './columns';
import type { Database } from './database.types';
import { DataError, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type FoodRow = Database['public']['Tables']['foods']['Row'];

export function toFood(row: FoodRow): Food {
  if (!isFoodCategory(row.category)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`Catégorie inconnue : « ${row.category} »`),
    });
  }
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    per100g: nutrientsFromColumns(row),
    defaultPortionG: row.default_portion_g,
    archived: row.archived,
  };
}

export function createFoodsRepo(client: AppSupabaseClient) {
  return {
    /** Archivés compris : une ligne de repas ancienne doit retrouver son aliment pour être recalculée. */
    async list(): Promise<Food[]> {
      const rows = unwrap(await client.from('foods').select('*').order('name'));
      return rows.map(toFood);
    },
  };
}

export type FoodsRepo = ReturnType<typeof createFoodsRepo>;
