import { strToU8, zipSync } from 'fflate';
import type { AccountExport } from '../../data/accountRepo';
import type { Database } from '../../data/database.types';
import { toCsv } from '../../domain/csv';
import type { IsoDate } from '../../domain/period';

type Tables = Database['public']['Tables'];
type Columns<T extends keyof Tables> = readonly (keyof Tables[T]['Row'] & string)[];

const NUTRIENTS = [
  'kcal',
  'protein',
  'fat',
  'carbs',
  'fiber',
  'sugars',
  'salt',
  'sat_fat',
] as const;

const PROFILE_COLUMNS = [
  'user_id',
  'display_name',
  'tolerance_kcal_pct',
  'tolerance_macro_pct',
  'extra_nutrients',
  'consented_at',
  'created_at',
] as const satisfies Columns<'profiles'>;
const GOAL_COLUMNS = [
  'id',
  'user_id',
  'effective_from',
  ...NUTRIENTS,
  'created_at',
] as const satisfies Columns<'goals'>;
const FOOD_COLUMNS = [
  'id',
  'user_id',
  'name',
  'category',
  ...NUTRIENTS,
  'default_portion_g',
  'archived',
  'created_at',
] as const satisfies Columns<'foods'>;
const MEAL_COLUMNS = [
  'id',
  'user_id',
  'eaten_on',
  'slot',
  'name',
  'created_at',
] as const satisfies Columns<'meals'>;
const MEAL_ITEM_COLUMNS = [
  'id',
  'meal_id',
  'user_id',
  'food_id',
  'label',
  'quantity_g',
  ...NUTRIENTS,
  'overridden',
  'position',
  'created_at',
] as const satisfies Columns<'meal_items'>;
const FAVORITE_COLUMNS = [
  'id',
  'user_id',
  'name',
  'default_slot',
  'items',
  'created_at',
] as const satisfies Columns<'favorite_meals'>;

interface ExportTable {
  file: string;
  columns: readonly string[];
  rows: (data: AccountExport) => readonly object[];
}

/** Fichiers CSV de l'export, dans l'ordre du zip. */
export const EXPORT_TABLES: readonly ExportTable[] = [
  { file: 'profil.csv', columns: PROFILE_COLUMNS, rows: (d) => (d.profile ? [d.profile] : []) },
  { file: 'objectifs.csv', columns: GOAL_COLUMNS, rows: (d) => d.goals },
  { file: 'aliments.csv', columns: FOOD_COLUMNS, rows: (d) => d.foods },
  { file: 'repas.csv', columns: MEAL_COLUMNS, rows: (d) => d.meals },
  { file: 'lignes_de_repas.csv', columns: MEAL_ITEM_COLUMNS, rows: (d) => d.meal_items },
  { file: 'favoris.csv', columns: FAVORITE_COLUMNS, rows: (d) => d.favorite_meals },
];

/** Marque d'ordre des octets : Excel lit alors le CSV en UTF-8 (accents). */
const BOM = '\uFEFF';

export function exportFileName(today: IsoDate, extension: 'json' | 'zip'): string {
  return `nutrisuivi-export-${today}.${extension}`;
}

export function buildJsonExport(
  data: AccountExport,
  meta: { email: string | null; exportedAt: string },
): Blob {
  const document = { app: 'NutriSuivi', exportedAt: meta.exportedAt, email: meta.email, ...data };
  return new Blob([JSON.stringify(document, null, 2)], { type: 'application/json' });
}

export function buildCsvFiles(data: AccountExport): Record<string, string> {
  return Object.fromEntries(
    EXPORT_TABLES.map(({ file, columns, rows }) => [
      file,
      BOM + toCsv(rows(data) as readonly Record<string, unknown>[], columns),
    ]),
  );
}

export function zipFiles(files: Record<string, string>): Uint8Array {
  return zipSync(
    Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])),
  );
}

export function buildCsvZip(data: AccountExport): Blob {
  // Copie dans un ArrayBuffer ordinaire : le type de `zipSync` n'est pas un BlobPart pour TypeScript.
  return new Blob([new Uint8Array(zipFiles(buildCsvFiles(data)))], { type: 'application/zip' });
}
