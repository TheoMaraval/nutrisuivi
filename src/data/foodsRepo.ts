import { isFoodCategory, type Food, type FoodCategory } from '../domain/foods';
import { roundTenth, type Nutrients } from '../domain/nutrients';
import { nutrientsFromColumns, nutrientsToColumns } from './columns';
import type { Database } from './database.types';
import { DataError, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type FoodRow = Database['public']['Tables']['foods']['Row'];

/** Aliment saisi dans Mes aliments : valeurs pour 100 g. */
export interface FoodInput {
  name: string;
  category: FoodCategory;
  per100g: Nutrients;
  defaultPortionG: number | null;
}

/** Réponse de `delete_food` : archivé s'il est cité par un repas ou un favori, supprimé sinon. */
export type DeleteFoodResult = 'archived' | 'deleted';

function foodColumns(input: FoodInput) {
  return {
    name: input.name.trim(),
    category: input.category,
    ...nutrientsToColumns(input.per100g),
    default_portion_g: input.defaultPortionG === null ? null : roundTenth(input.defaultPortionG),
  };
}

export function toFood(row: FoodRow): Food {
  if (!isFoodCategory(row.category)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`Catégorie inconnue : « ${row.category} »`),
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

    async create(input: FoodInput): Promise<Food> {
      return toFood(
        unwrap(await client.from('foods').insert(foodColumns(input)).select().single()),
      );
    },

    async update(id: string, input: FoodInput): Promise<Food> {
      return toFood(
        unwrap(
          await client.from('foods').update(foodColumns(input)).eq('id', id).select().single(),
        ),
      );
    },

    async setArchived(id: string, archived: boolean): Promise<Food> {
      return toFood(
        unwrap(await client.from('foods').update({ archived }).eq('id', id).select().single()),
      );
    },

    async remove(id: string): Promise<DeleteFoodResult> {
      const result = unwrap(await client.rpc('delete_food', { p_id: id }));
      if (result !== 'archived' && result !== 'deleted') {
        throw new DataError(GENERIC_ERROR, {
          cause: new RangeError(`Réponse inattendue de delete_food : « ${String(result)} »`),
        });
      }
      return result;
    },
  };
}

export type FoodsRepo = ReturnType<typeof createFoodsRepo>;
