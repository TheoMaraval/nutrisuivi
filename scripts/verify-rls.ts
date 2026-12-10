/**
 * Vérifie l'isolation des données entre utilisateurs (RLS, clés composites, triggers, fonctions)
 * sur le projet Supabase réel.
 * Usage : npm run verify:rls
 * Lit dans .env.local : VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY et SUPABASE_SECRET_KEY.
 * Crée des utilisateurs de test (email confirmé) le temps du script, puis supprime tout ce qu'il a créé.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomBytes, randomUUID } from 'node:crypto';
import { readSupabaseEnv } from '../src/data/env';

/** Accepte une clé `sb_secret_…` ou un JWT dont le rôle est `service_role`. */
function isSecretKey(key: string): boolean {
  if (key.startsWith('sb_secret_')) return true;
  const parts = key.split('.');
  if (parts.length !== 3) return false;
  try {
    const payload = JSON.parse(Buffer.from(parts[1], 'base64url').toString('utf8')) as {
      role?: unknown;
    };
    return payload.role === 'service_role';
  } catch {
    return false;
  }
}

const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
if (!secretKey) {
  console.error(
    '✗ SUPABASE_SECRET_KEY absente de .env.local (Project Settings › API Keys › Secret keys).',
  );
  process.exit(2);
}
if (!isSecretKey(secretKey)) {
  console.error(
    '✗ SUPABASE_SECRET_KEY n’est pas une clé secrète (attendu : sb_secret_… ou un JWT de rôle service_role). ' +
      'Ne mets jamais la clé publiable ici.',
  );
  process.exit(2);
}

let env: ReturnType<typeof readSupabaseEnv>;
try {
  env = readSupabaseEnv(process.env);
} catch (error) {
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
  process.exit(2);
}
const { url, publishableKey } = env;

const options = {
  auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
};
const admin = createClient(url, secretKey, options);
const anon = createClient(url, publishableKey, options);

let failures = 0;
function check(ok: boolean, label: string): void {
  console.log(`${ok ? '✓' : '✗'} ${label}`);
  if (!ok) failures += 1;
}

interface DbError {
  code?: string;
  message: string;
}

/** Vérifie qu'une requête a échoué avec le code Postgres attendu ; affiche le code reçu sinon. */
function checkCode(error: DbError | null, expected: string, label: string): void {
  const ok = error?.code === expected;
  const got = error ? `code ${error.code ?? '?'} : ${error.message}` : 'aucune erreur';
  console.log(`${ok ? '✓' : '✗'} ${label}${ok ? '' : ` (attendu ${expected}, reçu ${got})`}`);
  if (!ok) failures += 1;
}

function must<T>(
  result: { data: T; error: { message: string } | null },
  label: string,
): NonNullable<T> {
  if (result.error || result.data === null || result.data === undefined) {
    throw new Error(
      `Préparation impossible (${label}) : ${result.error?.message ?? 'réponse vide'}`,
    );
  }
  return result.data;
}

const tag = randomBytes(4).toString('hex');
const emails = {
  a: `rls-a-${tag}@example.com`,
  b: `rls-b-${tag}@example.com`,
  noConsent: `rls-c-${tag}@example.com`,
};
const createdUsers = new Map<string, string>(); // id → email, pour le nettoyage

interface TestUser {
  id: string;
  client: SupabaseClient;
}

async function createUser(email: string, consent: boolean) {
  const result = await admin.auth.admin.createUser({
    email,
    password: randomBytes(18).toString('base64url'),
    email_confirm: true,
    user_metadata: consent ? { consent: true } : {},
  });
  if (result.data.user) createdUsers.set(result.data.user.id, email);
  return result;
}

async function signedInUser(email: string): Promise<TestUser> {
  const password = randomBytes(18).toString('base64url');
  const created = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
    user_metadata: { consent: true },
  });
  if (created.error || !created.data.user) {
    throw new Error(`Création de ${email} impossible : ${created.error?.message}`);
  }
  createdUsers.set(created.data.user.id, email);
  const client = createClient(url, publishableKey, options);
  const signIn = await client.auth.signInWithPassword({ email, password });
  if (signIn.error) throw new Error(`Connexion de ${email} impossible : ${signIn.error.message}`);
  return { id: created.data.user.id, client };
}

type OwnedTable = 'goals' | 'foods' | 'meals' | 'meal_items' | 'favorite_meals';

async function expectIsolated(
  table: OwnedTable,
  id: string,
  patch: Record<string, unknown>,
  owner: TestUser,
  intruder: TestUser,
): Promise<void> {
  const column = Object.keys(patch)[0];
  const before = await owner.client.from(table).select('*').eq('id', id).single();
  const original = before.data?.[column];
  const read = await intruder.client.from(table).select('id').eq('id', id);
  check(!read.error && read.data?.length === 0, `${table} : B ne lit pas la ligne de A`);
  const update = await intruder.client.from(table).update(patch).eq('id', id).select('id');
  check(!update.error && update.data?.length === 0, `${table} : B ne modifie pas la ligne de A`);
  const remove = await intruder.client.from(table).delete().eq('id', id).select('id');
  check(!remove.error && remove.data?.length === 0, `${table} : B ne supprime pas la ligne de A`);
  const intact = await owner.client.from(table).select('*').eq('id', id);
  check(
    intact.data?.length === 1 && original !== undefined && intact.data[0][column] === original,
    `${table} : la ligne de A est intacte (${column} inchangé)`,
  );
}

async function main(): Promise<void> {
  // Inscription
  check(
    Boolean((await createUser(emails.noConsent, false)).error),
    'Inscription : sans consentement, le compte est refusé',
  );
  const a = await signedInUser(emails.a);
  const b = await signedInUser(emails.b);

  const profile = await a.client.from('profiles').select('consented_at').single();
  check(
    Boolean(profile.data?.consented_at),
    'Inscription : profil créé avec la date de consentement',
  );
  const catalog = await a.client.from('food_catalog').select('id', { count: 'exact', head: true });
  const foods = await a.client.from('foods').select('id', { count: 'exact', head: true });
  check(
    (catalog.count ?? 0) >= 50 && foods.count === catalog.count,
    `Inscription : ${foods.count ?? 0} aliments copiés depuis le catalogue (${catalog.count ?? 0})`,
  );

  // Données de A
  const goal = must(
    await a.client
      .from('goals')
      .insert({ effective_from: '2026-01-01', kcal: 1650, protein: 100, fat: 55, carbs: 180 })
      .select('id')
      .single(),
    'objectif',
  );
  const food = must(await a.client.from('foods').select('id').limit(1).single(), 'aliment');
  const meal = must(
    await a.client
      .from('meals')
      .insert({ eaten_on: '2026-01-02', slot: 'lunch' })
      .select('id')
      .single(),
    'repas',
  );
  const item = must(
    await a.client
      .from('meal_items')
      .insert({
        meal_id: meal.id,
        food_id: food.id,
        label: 'Test',
        quantity_g: 100,
        kcal: 100,
        protein: 10,
        fat: 5,
        carbs: 5,
      })
      .select('id')
      .single(),
    'ligne de repas',
  );
  const favorite = must(
    await a.client.from('favorite_meals').insert({ name: 'Favori test' }).select('id').single(),
    'favori',
  );

  // Lecture, modification, suppression croisées
  await expectIsolated('goals', goal.id, { kcal: 1 }, a, b);
  await expectIsolated('foods', food.id, { name: 'pirate' }, a, b);
  await expectIsolated('meals', meal.id, { name: 'pirate' }, a, b);
  await expectIsolated('meal_items', item.id, { label: 'pirate' }, a, b);
  await expectIsolated('favorite_meals', favorite.id, { name: 'pirate' }, a, b);

  const profileRead = await b.client.from('profiles').select('user_id').eq('user_id', a.id);
  check(
    !profileRead.error && profileRead.data?.length === 0,
    'profiles : B ne lit pas le profil de A',
  );
  const profileUpdate = await b.client
    .from('profiles')
    .update({ display_name: 'pirate' })
    .eq('user_id', a.id)
    .select('user_id');
  check(
    !profileUpdate.error && profileUpdate.data?.length === 0,
    'profiles : B ne modifie pas le profil de A',
  );
  const profileNameIntact = await a.client.from('profiles').select('display_name').single();
  check(
    profileNameIntact.data?.display_name !== 'pirate',
    'profiles : le profil de A est intact (display_name inchangé)',
  );
  // consented_at et user_id ne figurent pas dans le GRANT UPDATE (colonnes) : 42501.
  const consentTamper = await a.client
    .from('profiles')
    .update({ consented_at: new Date().toISOString() })
    .eq('user_id', a.id);
  checkCode(
    consentTamper.error,
    '42501',
    'profiles : la date de consentement n’est pas modifiable',
  );
  const userIdTamper = await a.client
    .from('profiles')
    .update({ user_id: b.id })
    .eq('user_id', a.id);
  checkCode(userIdTamper.error, '42501', 'profiles : user_id n’est pas modifiable');
  const consentIntact = await a.client.from('profiles').select('user_id, consented_at').single();
  check(
    consentIntact.data?.consented_at === profile.data?.consented_at &&
      consentIntact.data?.user_id === a.id,
    'profiles : consentement et propriétaire intacts',
  );

  // Écritures au nom d'un autre
  const forged = {
    goals: await b.client.from('goals').insert({
      user_id: a.id,
      effective_from: '2026-02-01',
      kcal: 1,
      protein: 1,
      fat: 1,
      carbs: 1,
    }),
    foods: await b.client.from('foods').insert({
      user_id: a.id,
      name: 'x',
      category: 'divers',
      kcal: 0,
      protein: 0,
      fat: 0,
      carbs: 0,
    }),
    meals: await b.client
      .from('meals')
      .insert({ user_id: a.id, eaten_on: '2026-02-01', slot: 'lunch' }),
    favorite_meals: await b.client.from('favorite_meals').insert({ user_id: a.id, name: 'x' }),
  };
  // Ligne au nom de A : le WITH CHECK de la politique échoue (42501).
  for (const [table, result] of Object.entries(forged)) {
    checkCode(result.error, '42501', `${table} : B ne peut pas écrire au nom de A`);
  }
  // meal_items : user_id vaut B par défaut (le WITH CHECK passe), mais la clé composite
  // (meal_id, user_id) ou (food_id, user_id) ne pointe sur rien chez B : violation de FK (23503).
  const intoForeignMeal = await b.client
    .from('meal_items')
    .insert({ meal_id: meal.id, label: 'x', kcal: 0, protein: 0, fat: 0, carbs: 0 });
  checkCode(
    intoForeignMeal.error,
    '23503',
    'meal_items : B ne peut pas ajouter une ligne au repas de A',
  );
  const bMeal = must(
    await b.client
      .from('meals')
      .insert({ eaten_on: '2026-02-01', slot: 'lunch' })
      .select('id')
      .single(),
    'repas de B',
  );
  const withForeignFood = await b.client.from('meal_items').insert({
    meal_id: bMeal.id,
    food_id: food.id,
    label: 'x',
    kcal: 0,
    protein: 0,
    fat: 0,
    carbs: 0,
  });
  checkCode(
    withForeignFood.error,
    '23503',
    'meal_items : B ne peut pas référencer un aliment de A',
  );

  // Réaffectation : B ne peut pas donner sa propre ligne à A (WITH CHECK : 42501).
  const reassign = await b.client
    .from('meals')
    .update({ user_id: a.id })
    .eq('id', bMeal.id)
    .select('id');
  check(
    reassign.error?.code === '42501' || (!reassign.error && reassign.data?.length === 0),
    `meals : B ne peut pas réaffecter son repas à A${reassign.error ? ` (code ${reassign.error.code})` : ''}`,
  );
  const stillB = await admin.from('meals').select('user_id').eq('id', bMeal.id).single();
  check(stillB.data?.user_id === b.id, 'meals : le repas de B appartient toujours à B');

  // save_meal : un repas complet pour soi, jamais sur l'identifiant ou l'aliment d'autrui.
  // Un appel refusé n'écrit rien : ni repas, ni suppression des lignes existantes.
  const quickItem = {
    food_id: null,
    label: 'Saisie rapide',
    quantity_g: null,
    kcal: 500,
    protein: 20,
    fat: 10,
    carbs: 60,
    fiber: null,
    sugars: null,
    salt: null,
    sat_fat: null,
    overridden: [],
  };
  const foreignFoodItem = { ...quickItem, food_id: food.id, quantity_g: 100 };
  interface MealFields {
    eaten_on: string;
    slot: string;
    name: string | null;
  }
  const saveArgs = (id: string, items: unknown, fields: Partial<MealFields> = {}) => ({
    p_id: id,
    p_eaten_on: fields.eaten_on ?? '2026-02-02',
    p_slot: fields.slot ?? 'dinner',
    p_items: items,
    ...(fields.name ? { p_name: fields.name } : {}),
  });
  const mealIs = async (client: SupabaseClient, id: string, expected: MealFields) => {
    const row = await client.from('meals').select('eaten_on, slot, name').eq('id', id).single();
    return (
      !row.error &&
      row.data.eaten_on === expected.eaten_on &&
      row.data.slot === expected.slot &&
      row.data.name === expected.name
    );
  };
  const itemCount = async (client: SupabaseClient, mealId: string) =>
    (
      await client
        .from('meal_items')
        .select('id', { count: 'exact', head: true })
        .eq('meal_id', mealId)
    ).count;

  const savedId = randomUUID();
  const ownSave = await b.client.rpc('save_meal', saveArgs(savedId, [quickItem, quickItem]));
  check(!ownSave.error && ownSave.data === savedId, 'save_meal : B enregistre son propre repas');
  const savedItems = await b.client
    .from('meal_items')
    .select('position')
    .eq('meal_id', savedId)
    .order('position');
  check(
    savedItems.data?.map((row) => row.position).join(',') === '0,1',
    'save_meal : les lignes sont enregistrées dans l’ordre',
  );
  const resaved: MealFields = { eaten_on: '2026-02-03', slot: 'snack', name: 'Collation' };
  const resave = await b.client.rpc('save_meal', saveArgs(savedId, [quickItem], resaved));
  check(
    !resave.error && (await itemCount(b.client, savedId)) === 1,
    'save_meal : réenregistrer remplace toutes les lignes',
  );
  check(
    await mealIs(b.client, savedId, resaved),
    'save_meal : réenregistrer met à jour la date, le moment et le nom',
  );
  const failedResave = await b.client.rpc(
    'save_meal',
    saveArgs(savedId, [quickItem, foreignFoodItem]),
  );
  checkCode(
    failedResave.error,
    '23503',
    'save_meal : un réenregistrement avec un aliment de A est refusé',
  );
  check(
    (await itemCount(b.client, savedId)) === 1 && (await mealIs(b.client, savedId, resaved)),
    'save_meal : après un réenregistrement refusé, le repas et ses lignes sont intacts',
  );

  const hijack = await b.client.rpc('save_meal', saveArgs(meal.id, [quickItem]));
  checkCode(hijack.error, '42501', 'save_meal : B ne peut pas écraser le repas de A');
  check(
    (await itemCount(a.client, meal.id)) === 1,
    'save_meal : les lignes du repas de A sont intactes',
  );
  check(
    await mealIs(a.client, meal.id, { eaten_on: '2026-01-02', slot: 'lunch', name: null }),
    'save_meal : le repas de A est intact (date, moment, nom)',
  );

  const foreignMealId = randomUUID();
  const foreignFoodSave = await b.client.rpc(
    'save_meal',
    saveArgs(foreignMealId, [foreignFoodItem]),
  );
  checkCode(foreignFoodSave.error, '23503', 'save_meal : B ne peut pas référencer un aliment de A');
  const orphanMeal = await admin
    .from('meals')
    .select('id', { count: 'exact', head: true })
    .eq('id', foreignMealId);
  check(
    !orphanMeal.error && orphanMeal.count === 0,
    'save_meal : un enregistrement refusé ne laisse aucun repas',
  );
  const emptySave = await b.client.rpc('save_meal', saveArgs(randomUUID(), []));
  checkCode(emptySave.error, '22023', 'save_meal : un repas sans ligne est refusé');
  const tooManySave = await b.client.rpc(
    'save_meal',
    saveArgs(
      randomUUID(),
      Array.from({ length: 51 }, () => quickItem),
    ),
  );
  checkCode(tooManySave.error, '22023', 'save_meal : plus de 50 lignes sont refusées');
  const notArraySave = await b.client.rpc('save_meal', saveArgs(randomUUID(), quickItem));
  checkCode(
    notArraySave.error,
    '22023',
    'save_meal : des lignes qui ne forment pas un tableau sont refusées',
  );
  // Aucun GRANT EXECUTE pour anon : permission refusée (42501).
  checkCode(
    (await anon.rpc('save_meal', saveArgs(randomUUID(), [quickItem]))).error,
    '42501',
    'save_meal : refusé sans connexion',
  );

  // favorite_meals.items : des lignes bien formées, qui ne citent que les aliments du propriétaire.
  const foreignFavorite = await b.client
    .from('favorite_meals')
    .insert({ name: 'Favori pirate', items: [foreignFoodItem] });
  checkCode(foreignFavorite.error, '23503', 'favorite_meals : B ne peut pas citer un aliment de A');
  const scalarFavorite = await b.client
    .from('favorite_meals')
    .insert({ name: 'Favori invalide', items: ['pas un objet'] });
  checkCode(
    scalarFavorite.error,
    '22023',
    'favorite_meals : une ligne qui n’est pas un objet est refusée',
  );
  const numericFoodFavorite = await b.client
    .from('favorite_meals')
    .insert({ name: 'Favori invalide', items: [{ ...quickItem, food_id: 42 }] });
  checkCode(
    numericFoodFavorite.error,
    '22023',
    'favorite_meals : un food_id qui n’est ni une chaîne ni null est refusé',
  );
  const bFood = must(await b.client.from('foods').select('id').limit(1).single(), 'aliment de B');
  const ownFavorite = await b.client
    .from('favorite_meals')
    .insert({ name: 'Favori B', items: [{ ...quickItem, food_id: bFood.id, quantity_g: 100 }] })
    .select('id')
    .single();
  check(!ownFavorite.error, 'favorite_meals : B cite ses propres aliments');
  // Sans favori créé, l'id aléatoire ne touche aucune ligne : pas d'erreur, le contrôle échoue.
  const foreignFavoriteUpdate = await b.client
    .from('favorite_meals')
    .update({ items: [foreignFoodItem] })
    .eq('id', ownFavorite.data?.id ?? randomUUID());
  checkCode(
    foreignFavoriteUpdate.error,
    '23503',
    'favorite_meals : B ne peut pas modifier son favori pour citer un aliment de A',
  );

  // delete_food : n'agit que sur ses propres aliments ; archive un aliment cité, supprime sinon.
  const foreignFoodDelete = await b.client.rpc('delete_food', { p_id: food.id });
  checkCode(
    foreignFoodDelete.error,
    'P0002',
    'delete_food : B ne peut pas supprimer un aliment de A',
  );
  const aFoodStill = await a.client.from('foods').select('id, archived').eq('id', food.id).single();
  check(
    !aFoodStill.error && aFoodStill.data.archived === false,
    'delete_food : l’aliment de A est intact',
  );
  const citedDelete = await b.client.rpc('delete_food', { p_id: bFood.id });
  const citedRow = await b.client.from('foods').select('archived').eq('id', bFood.id).single();
  check(
    citedDelete.data === 'archived' && citedRow.data?.archived === true,
    'delete_food : un aliment cité par un favori est archivé',
  );
  const spare = must(
    await b.client
      .from('foods')
      .insert({
        name: 'Aliment jetable',
        category: 'divers',
        kcal: 1,
        protein: 0,
        fat: 0,
        carbs: 0,
      })
      .select('id')
      .single(),
    'aliment jetable',
  );
  const spareDelete = await b.client.rpc('delete_food', { p_id: spare.id });
  const spareGone = await b.client.from('foods').select('id').eq('id', spare.id);
  check(
    spareDelete.data === 'deleted' && spareGone.data?.length === 0,
    'delete_food : un aliment jamais cité est supprimé',
  );
  checkCode(
    (await anon.rpc('delete_food', { p_id: spare.id })).error,
    '42501',
    'delete_food : refusé sans connexion',
  );
  // L'aliment de A est cité par une ligne de repas (item) : il est archivé, pas supprimé.
  const mealCitedDelete = await a.client.rpc('delete_food', { p_id: food.id });
  const mealCitedRow = await a.client.from('foods').select('archived').eq('id', food.id).single();
  check(
    mealCitedDelete.data === 'archived' && mealCitedRow.data?.archived === true,
    'delete_food : un aliment cité par un repas est archivé',
  );

  // food_catalog : lecture seule (aucun GRANT INSERT) : 42501.
  const catalogInsert = await b.client
    .from('food_catalog')
    .insert({ name: 'pirate', category: 'divers', kcal: 0, protein: 0, fat: 0, carbs: 0 });
  checkCode(catalogInsert.error, '42501', 'food_catalog : un utilisateur ne peut pas y écrire');

  // Tables protégées
  const anonCatalog = await anon.from('food_catalog').select('id').limit(1);
  check(
    Boolean(anonCatalog.error) || anonCatalog.data?.length === 0,
    'food_catalog : illisible sans connexion',
  );
  const anonGoals = await anon.from('goals').select('id').limit(1);
  check(
    Boolean(anonGoals.error) || anonGoals.data?.length === 0,
    'goals : illisible sans connexion',
  );

  // Fonctions
  const range = { p_from: '2026-01-01', p_to: '2026-01-31' };
  const ownSummary = await a.client.rpc('daily_summaries', range);
  check(
    ownSummary.data?.length === 1 && ownSummary.data[0].entries_count === 1,
    'daily_summaries : A voit son jour saisi',
  );
  const intruderSummary = await b.client.rpc('daily_summaries', range);
  check(
    !intruderSummary.error && intruderSummary.data?.length === 0,
    'daily_summaries : B ne voit rien de A',
  );
  check(
    Boolean((await anon.rpc('daily_summaries', range)).error),
    'daily_summaries : refusé sans connexion',
  );
  check((await anon.rpc('ping')).data === 1, 'ping : accessible sans connexion');
  check(
    Boolean((await anon.rpc('delete_my_account')).error),
    'delete_my_account : refusé sans connexion',
  );

  // Données propres de B, pour vérifier qu'elles survivent à la suppression de A.
  must(
    await b.client
      .from('goals')
      .insert({ effective_from: '2026-01-01', kcal: 2000, protein: 120, fat: 70, carbs: 220 })
      .select('id')
      .single(),
    'objectif de B',
  );
  const bFoodsBefore = await b.client.from('foods').select('id', { count: 'exact', head: true });

  // Suppression du compte A par lui-même : la cascade efface tout.
  check(
    !(await a.client.rpc('delete_my_account')).error,
    'delete_my_account : A supprime son compte',
  );
  const gone = await admin.auth.admin.getUserById(a.id);
  check(Boolean(gone.error) || !gone.data.user, 'delete_my_account : le compte de A n’existe plus');
  for (const table of ['profiles', 'goals', 'foods', 'meals', 'meal_items', 'favorite_meals']) {
    const left = await admin
      .from(table)
      .select('user_id', { count: 'exact', head: true })
      .eq('user_id', a.id);
    check(left.count === 0, `delete_my_account : plus aucune ligne de A dans ${table}`);
  }
  for (const table of ['profiles', 'goals', 'foods', 'meals']) {
    const kept = await admin
      .from(table)
      .select('user_id', { count: 'exact', head: true })
      .eq('user_id', b.id);
    const expected = table === 'foods' ? bFoodsBefore.count : null;
    check(
      !kept.error && (expected === null ? (kept.count ?? 0) >= 1 : kept.count === expected),
      `delete_my_account : les ${table} de B sont intacts`,
    );
  }
}

async function cleanup(): Promise<void> {
  const fail = (what: string, message: string): void => {
    failures += 1;
    console.error(`✗ Nettoyage : ${what} non supprimé (${message})`);
  };
  for (const [id, email] of createdUsers) {
    try {
      const { error } = await admin.auth.admin.deleteUser(id);
      // Un compte déjà supprimé par le test (A après delete_my_account) n'est pas un échec.
      const alreadyGone =
        error &&
        (error.status === 404 || /not.?found/i.test(`${error.code ?? ''} ${error.message}`));
      if (error && !alreadyGone) fail(email, error.message);
    } catch (error) {
      fail(email, error instanceof Error ? error.message : String(error));
    }
  }
}

try {
  await main();
} catch (error) {
  failures += 1;
  console.error(`✗ ${error instanceof Error ? error.message : String(error)}`);
} finally {
  await cleanup();
}

console.log(
  failures === 0
    ? '\nIsolation vérifiée : tout est conforme.'
    : `\n${failures} vérification(s) en échec.`,
);
process.exit(failures === 0 ? 0 : 1);
