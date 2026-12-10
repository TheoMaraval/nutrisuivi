import { z } from 'zod';
import { MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE, MAX_QUANTITY_G } from '../domain/limits';
import type { MealItem } from '../domain/meals';
import { isMealSlot, type MealSlot } from '../domain/slots';
import { itemFromColumns, itemToColumns } from './columns';
import type { Database } from './database.types';
import { DataError, ensureOk, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type FavoriteRow = Database['public']['Tables']['favorite_meals']['Row'];

export interface Favorite {
  id: string;
  name: string;
  defaultSlot: MealSlot | null;
  items: MealItem[];
}

export interface UnreadableFavorite {
  id: string;
  name: string;
}

/** Une ligne mal formée en base ne bloque plus tous les favoris : elle est mise à part. */
export interface FavoriteList {
  favorites: Favorite[];
  unreadable: UnreadableFavorite[];
}

export type FavoriteInput = Omit<Favorite, 'id'>;

const grams = z.number().min(0).max(MAX_NUTRIENT_VALUE);
const extraGrams = grams.nullish().transform((value) => value ?? null);

/** Lignes stockées dans favorite_meals.items (jsonb) : même format que meal_items. */
const itemsSchema = z.array(
  z.object({
    food_id: z.string().nullable(),
    label: z.string().min(1).max(MAX_NAME_LENGTH),
    quantity_g: z.number().positive().max(MAX_QUANTITY_G).nullable(),
    kcal: grams,
    protein: grams,
    fat: grams,
    carbs: grams,
    fiber: extraGrams,
    sugars: extraGrams,
    salt: extraGrams,
    sat_fat: extraGrams,
    overridden: z.array(z.string()).default([]),
  }),
);

function invalid(cause: unknown): DataError {
  return new DataError(GENERIC_ERROR, { cause });
}

function toSlot(value: string | null): MealSlot | null {
  if (value === null || isMealSlot(value)) return value;
  throw invalid(new RangeError(`default_slot invalide : « ${value} »`));
}

export function toFavorite(row: FavoriteRow): Favorite {
  const items = itemsSchema.safeParse(row.items);
  if (!items.success) throw invalid(items.error);
  return {
    id: row.id,
    name: row.name,
    defaultSlot: toSlot(row.default_slot),
    items: items.data.map(itemFromColumns),
  };
}

export function createFavoritesRepo(client: AppSupabaseClient) {
  return {
    async list(): Promise<FavoriteList> {
      const rows = unwrap(await client.from('favorite_meals').select('*').order('name'));
      const result: FavoriteList = { favorites: [], unreadable: [] };
      for (const row of rows) {
        try {
          result.favorites.push(toFavorite(row));
        } catch {
          result.unreadable.push({ id: row.id, name: row.name });
        }
      }
      return result;
    },

    async rename(id: string, name: string): Promise<Favorite> {
      return toFavorite(
        unwrap(
          await client
            .from('favorite_meals')
            .update({ name: name.trim() })
            .eq('id', id)
            .select()
            .single(),
        ),
      );
    },

    async remove(id: string): Promise<void> {
      ensureOk(await client.from('favorite_meals').delete().eq('id', id));
    },

    /** Les aliments cités doivent appartenir à l'utilisateur (trigger check_favorite_items). */
    async create(input: FavoriteInput): Promise<Favorite> {
      const row = unwrap(
        await client
          .from('favorite_meals')
          .insert({
            name: input.name.trim(),
            default_slot: input.defaultSlot,
            items: input.items.map(itemToColumns),
          })
          .select()
          .single(),
      );
      return toFavorite(row);
    },
  };
}

export type FavoritesRepo = ReturnType<typeof createFavoritesRepo>;
