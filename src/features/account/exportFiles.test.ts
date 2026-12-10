import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { AccountExport } from '../../data/accountRepo';
import type { Database } from '../../data/database.types';
import {
  buildCsvFiles,
  buildCsvZip,
  buildJsonExport,
  exportFileName,
  EXPORT_TABLES,
  zipFiles,
} from './exportFiles';

type Row<T extends keyof Database['public']['Tables']> = Database['public']['Tables'][T]['Row'];

const DATA: AccountExport = {
  profile: {
    user_id: 'u1',
    display_name: 'Théo',
    tolerance_kcal_pct: 10,
    tolerance_macro_pct: 15,
    extra_nutrients: ['fiber'],
    consented_at: '2026-12-01T10:00:00+00:00',
    created_at: '2026-12-01T10:00:00+00:00',
  },
  goals: [],
  foods: [],
  meals: [],
  meal_items: [],
  favorite_meals: [],
};

const META = { email: 'exemple@exemple.fr', exportedAt: '2026-12-10T08:00:00.000Z' };

describe('exportFileName', () => {
  it('date le fichier', () => {
    expect(exportFileName('2026-12-09', 'zip')).toBe('nutrisuivi-export-2026-12-09.zip');
  });
});

describe('buildJsonExport', () => {
  it('contient la date, l’email et toutes les tables', async () => {
    const blob = buildJsonExport(DATA, {
      email: 't@e.com',
      exportedAt: '2026-12-09T12:00:00.000Z',
    });
    expect(blob.type).toBe('application/json');
    const doc = JSON.parse(await blob.text());
    expect(doc).toMatchObject({
      app: 'NutriSuivi',
      exportedAt: '2026-12-09T12:00:00.000Z',
      email: 't@e.com',
    });
    expect(doc.profile.display_name).toBe('Théo');
    expect(Object.keys(doc)).toEqual(
      expect.arrayContaining(['goals', 'foods', 'meals', 'meal_items', 'favorite_meals']),
    );
  });
});

describe('buildCsvFiles', () => {
  it('un fichier par table, avec BOM et en-tête même vide', () => {
    const files = buildCsvFiles(DATA, META);
    expect(Object.keys(files)).toEqual([
      'a_propos.csv',
      'profil.csv',
      'objectifs.csv',
      'aliments.csv',
      'repas.csv',
      'lignes_de_repas.csv',
      'favoris.csv',
    ]);
    expect(files['profil.csv'].startsWith('\uFEFFuser_id,display_name,')).toBe(true);
    expect(files['profil.csv']).toContain('u1,Théo,10,15,"[""fiber""]"');
    expect(files['objectifs.csv']).toBe(`\uFEFF${EXPORT_TABLES[1].columns.join(',')}\r\n`);
  });
  it('a_propos.csv donne l’app, la date d’export et l’email, comme le JSON', () => {
    expect(buildCsvFiles(DATA, META)['a_propos.csv']).toBe(
      '\uFEFFapp,exported_at,email\r\nNutriSuivi,2026-12-10T08:00:00.000Z,exemple@exemple.fr\r\n',
    );
  });
  it('profil absent : en-tête seul', () => {
    expect(buildCsvFiles({ ...DATA, profile: null }, META)['profil.csv']).toBe(
      `\uFEFF${EXPORT_TABLES[0].columns.join(',')}\r\n`,
    );
  });
});

describe('colonnes exportées', () => {
  const NUTRIENTS = {
    kcal: 1,
    protein: 1,
    fat: 1,
    carbs: 1,
    fiber: null,
    sugars: null,
    salt: null,
    sat_fat: null,
  };
  // Une ligne complète par table (toutes les colonnes de database.types.ts).
  const SAMPLES = {
    'profil.csv': DATA.profile!,
    'objectifs.csv': {
      id: 'g1',
      user_id: 'u1',
      effective_from: '2026-12-01',
      ...NUTRIENTS,
      created_at: 'c',
    },
    'aliments.csv': {
      id: 'f1',
      user_id: 'u1',
      name: 'Pomme',
      category: 'Fruits',
      ...NUTRIENTS,
      default_portion_g: null,
      archived: false,
      created_at: 'c',
    },
    'repas.csv': {
      id: 'm1',
      user_id: 'u1',
      eaten_on: '2026-12-01',
      slot: 'lunch',
      name: null,
      created_at: 'c',
    },
    'lignes_de_repas.csv': {
      id: 'i1',
      meal_id: 'm1',
      user_id: 'u1',
      food_id: null,
      label: 'x',
      quantity_g: null,
      ...NUTRIENTS,
      overridden: [],
      position: 0,
      created_at: 'c',
    },
    'favoris.csv': {
      id: 'v1',
      user_id: 'u1',
      name: 'x',
      default_slot: null,
      items: [],
      created_at: 'c',
    },
  } satisfies {
    'profil.csv': Row<'profiles'>;
    'objectifs.csv': Row<'goals'>;
    'aliments.csv': Row<'foods'>;
    'repas.csv': Row<'meals'>;
    'lignes_de_repas.csv': Row<'meal_items'>;
    'favoris.csv': Row<'favorite_meals'>;
  };

  it.each(EXPORT_TABLES.map((t) => [t.file, t.columns] as const))(
    '%s couvre exactement les colonnes de la table',
    (file, columns) => {
      expect([...columns].sort()).toEqual(
        Object.keys(SAMPLES[file as keyof typeof SAMPLES]).sort(),
      );
    },
  );
});

describe('zipFiles', () => {
  it('produit un zip relisible', async () => {
    const bytes = await zipFiles({ 'a.csv': 'x,y\r\n' });
    expect(strFromU8(unzipSync(bytes)['a.csv'])).toBe('x,y\r\n');
  });
});

describe('buildCsvZip', () => {
  it('emballe les sept CSV dans un blob zip', async () => {
    const blob = await buildCsvZip(DATA, META);
    expect(blob.type).toBe('application/zip');
    const files = unzipSync(new Uint8Array(await blob.arrayBuffer()));
    expect(Object.keys(files)).toHaveLength(7);
  });
});
