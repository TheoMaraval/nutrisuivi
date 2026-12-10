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

/** Échoue à la compilation si une colonne de la table manque dans la liste. */
type AllColumnsListed<T extends keyof Tables, L extends readonly string[]> = [
  Exclude<keyof Tables[T]['Row'], L[number]>,
] extends [never]
  ? true
  : never;
export const COLUMNS_ARE_EXHAUSTIVE: [
  AllColumnsListed<'profiles', typeof PROFILE_COLUMNS>,
  AllColumnsListed<'goals', typeof GOAL_COLUMNS>,
  AllColumnsListed<'foods', typeof FOOD_COLUMNS>,
  AllColumnsListed<'meals', typeof MEAL_COLUMNS>,
  AllColumnsListed<'meal_items', typeof MEAL_ITEM_COLUMNS>,
  AllColumnsListed<'favorite_meals', typeof FAVORITE_COLUMNS>,
] = [true, true, true, true, true, true];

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

/** En-tête commun aux deux exports : app, date d'export, email du compte. */
export interface ExportMeta {
  email: string | null;
  exportedAt: string;
}

export function buildJsonExport(data: AccountExport, meta: ExportMeta): Blob {
  const payload = { app: 'NutriSuivi', exportedAt: meta.exportedAt, email: meta.email, ...data };
  return new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
}

/** `a_propos.csv` (app, date d'export, email), puis un fichier par table. */
export function buildCsvFiles(data: AccountExport, meta: ExportMeta): Record<string, string> {
  const about = toCsv(
    [{ app: 'NutriSuivi', exported_at: meta.exportedAt, email: meta.email }],
    ['app', 'exported_at', 'email'],
  );
  return {
    'a_propos.csv': BOM + about,
    ...Object.fromEntries(
      EXPORT_TABLES.map(({ file, columns, rows }) => [
        file,
        BOM + toCsv(rows(data) as readonly Record<string, unknown>[], columns),
      ]),
    ),
  };
}

/** fflate est chargé à la demande : il ne pèse pas dans le bundle de démarrage. */
export async function zipFiles(files: Record<string, string>): Promise<Uint8Array> {
  const { strToU8, zipSync } = await import('fflate');
  return zipSync(
    Object.fromEntries(Object.entries(files).map(([name, text]) => [name, strToU8(text)])),
  );
}

export async function buildCsvZip(data: AccountExport, meta: ExportMeta): Promise<Blob> {
  // Copie dans un ArrayBuffer ordinaire : le type de `zipSync` n'est pas un BlobPart pour TypeScript.
  return new Blob([new Uint8Array(await zipFiles(buildCsvFiles(data, meta)))], {
    type: 'application/zip',
  });
}
