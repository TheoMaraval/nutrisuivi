/**
 * Vérifie l'isolation des données entre utilisateurs (RLS, clés composites, triggers, fonctions)
 * sur le projet Supabase réel.
 * Usage : npm run verify:rls
 * Lit dans .env.local : VITE_SUPABASE_URL, VITE_SUPABASE_PUBLISHABLE_KEY et SUPABASE_SECRET_KEY.
 * Crée des utilisateurs de test autorisés le temps du script, puis supprime tout ce qu'il a créé.
 */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { randomBytes } from 'node:crypto';
import { readSupabaseEnv } from '../src/data/env';

const { url, publishableKey } = readSupabaseEnv(process.env);
const secretKey = process.env.SUPABASE_SECRET_KEY?.trim();
if (!secretKey) {
  console.error(
    '✗ SUPABASE_SECRET_KEY absente de .env.local (Project Settings › API Keys › Secret keys).',
  );
  process.exit(2);
}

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
  outsider: `rls-x-${tag}@example.com`,
};
const createdUserIds: string[] = [];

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
  if (result.data.user) createdUserIds.push(result.data.user.id);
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
  createdUserIds.push(created.data.user.id);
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
  const read = await intruder.client.from(table).select('id').eq('id', id);
  check(!read.error && read.data?.length === 0, `${table} : B ne lit pas la ligne de A`);
  const update = await intruder.client.from(table).update(patch).eq('id', id).select('id');
  check(!update.error && update.data?.length === 0, `${table} : B ne modifie pas la ligne de A`);
  const remove = await intruder.client.from(table).delete().eq('id', id).select('id');
  check(!remove.error && remove.data?.length === 0, `${table} : B ne supprime pas la ligne de A`);
  const intact = await owner.client.from(table).select('id').eq('id', id);
  check(intact.data?.length === 1, `${table} : la ligne de A est intacte`);
}

async function main(): Promise<void> {
  must(
    await admin
      .from('allowed_emails')
      .insert([{ email: emails.a }, { email: emails.b }, { email: emails.noConsent }])
      .select(),
    'allowlist de test',
  );

  // Inscription
  check(
    Boolean((await createUser(emails.outsider, true)).error),
    'Inscription : un email hors allowlist est refusé',
  );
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
  const consentTamper = await a.client
    .from('profiles')
    .update({ consented_at: new Date().toISOString() })
    .eq('user_id', a.id);
  check(Boolean(consentTamper.error), 'profiles : la date de consentement n’est pas modifiable');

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
  for (const [table, result] of Object.entries(forged)) {
    check(Boolean(result.error), `${table} : B ne peut pas écrire au nom de A`);
  }
  const intoForeignMeal = await b.client
    .from('meal_items')
    .insert({ meal_id: meal.id, label: 'x', kcal: 0, protein: 0, fat: 0, carbs: 0 });
  check(
    Boolean(intoForeignMeal.error),
    'meal_items : B ne peut pas ajouter une ligne au repas de A',
  );
  const foreignFood = await b.client
    .from('meals')
    .insert({ eaten_on: '2026-02-01', slot: 'lunch' })
    .select('id')
    .single();
  const withForeignFood = foreignFood.data
    ? await b.client.from('meal_items').insert({
        meal_id: foreignFood.data.id,
        food_id: food.id,
        label: 'x',
        kcal: 0,
        protein: 0,
        fat: 0,
        carbs: 0,
      })
    : { error: new Error('repas de B non créé') };
  check(Boolean(withForeignFood.error), 'meal_items : B ne peut pas référencer un aliment de A');

  // Tables protégées
  const allowRead = await b.client.from('allowed_emails').select('email');
  check(
    Boolean(allowRead.error) || allowRead.data?.length === 0,
    'allowed_emails : illisible pour un utilisateur',
  );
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
}

async function cleanup(): Promise<void> {
  for (const id of createdUserIds) await admin.auth.admin.deleteUser(id); // déjà supprimé : ignoré
  await admin.from('allowed_emails').delete().in('email', Object.values(emails));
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
