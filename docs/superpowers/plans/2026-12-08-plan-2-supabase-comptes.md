# NutriSuivi — Plan 2 : Supabase et comptes

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

> **Mise à jour du 2026-12-09 : inscription ouverte.** L'allowlist décrite dans ce plan (table `allowed_emails`, trigger `enforce_allowed_email`, contrôles de `verify:rls`) a été supprimée par la migration `20261209000005_open_signup.sql`. La confirmation d'email est activée, avec Brevo comme SMTP ([`docs/guides/brevo-smtp.md`](../../guides/brevo-smtp.md)). Le plan est conservé tel qu'il a été exécuté.

**Goal:** Brancher NutriSuivi sur Supabase. Le plan couvre la base (schéma, RLS, triggers, fonctions, catalogue d'aliments), la couche `data/` testée et les écrans de compte : connexion, inscription avec consentement, mot de passe oublié et nouveau mot de passe. Il ajoute aussi le premier lancement avec la saisie des objectifs, les gardes de navigation et le script `verify:rls`, qui prouve l'isolation des données entre utilisateurs.

**Architecture:**
- La sécurité repose entièrement sur Postgres :
  - RLS `user_id = auth.uid()` sur chaque table ;
  - clés étrangères composites pour qu'une ligne ne référence jamais les données d'un autre utilisateur ;
  - triggers sur `auth.users` pour l'allowlist, le consentement et l'initialisation du compte.
- Le front ne parle à Supabase que dans `src/data/`. Les repositories sont créés à partir d'un client injecté, ce qui les rend testables avec un faux client. Les écrans utilisent `getRepos()` et les hooks TanStack Query de `data/queries.ts`.
- La session est exposée par `AuthProvider` (dans `features/auth`) et les gardes de `app/guards.tsx` aiguillent la navigation. Les routes passent par `HashRouter`.

**Tech Stack:**
- Données : `@supabase/supabase-js` 2.120 (PKCE), `@tanstack/react-query` 5.
- Navigation et formulaires : `react-router` 7.18 (`HashRouter`), `react-hook-form` 7.93, `zod` 4.6, `@hookform/resolvers` 7.
- Divers : `lucide-react`, `tsx` (script Node).
- SQL : Postgres 17 via Supabase.

**Spec :** `docs/superpowers/specs/2026-12-08-nutrisuivi-design.md` (sections 4, 8, 9, 13.1, 13.6).
**Feuille de route :** `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md` (points reportés du plan 1 traités ici).

**Projet Supabase :**
- Projet personnel `nutrisuivi` : réf. `fhfsaimbwabjvakhgure`, région `eu-west-3` (Paris), organisation « Theo's Org ».
- L'URL et la clé publishable sont déjà dans `.env.local`, ignoré par git.
- **N'utiliser que le connecteur Supabase personnel, jamais les outils `kaizen-institute-database`.**

---

## Décisions prises dans ce plan

1. **`daily_summaries` ne renvoie que les totaux.** L'objectif de chaque jour est résolu côté client avec `goalForDate`, qui reste la seule implémentation de la règle « avant le premier objectif ». Le plan 4 construira `DaySummary` dans `summariesRepo` à partir de `daily_summaries` et de `goals`. La spec §4 est mise à jour en conséquence.
2. **`IsoDate` reste un alias de `string` (pas de type marqué).** Les mappers valident chaque date reçue avec `isIsoDate` et lèvent une `DataError` sinon. Un type marqué obligerait à réécrire toutes les dates littérales des tests du domaine, pour un gain faible.
3. **Le catalogue d'aliments est une migration** (`…_food_catalog.sql`) et non un fichier de seed séparé : il doit exister avant la première inscription, puisque `handle_new_user` le copie.
4. **La page Confidentialité passe du plan 5 au plan 2**, car la case de consentement de l'inscription doit pointer vers elle.
5. **Seuls les repositories utilisés dès ce plan sont livrés ici :** `auth`, `profile` et `goals`. `foods`, `meals` et `favorites` arrivent au plan 3, `summaries` au plan 4, `account` (export et suppression) au plan 5.
6. **Bouton principal accessible.** Les maquettes mettent un texte blanc sur un dégradé `#34D399 → #0D9488`, ce qui donne un contraste de 2:1 sur la partie claire. On utilise à la place le dégradé `#34D399 → #10B981` avec un texte `#052E26` : contraste ≥ 5,6:1 et même énergie visuelle (exigence de contraste de la spec §7).
7. **Le script `verify:rls` utilise la clé secrète (`SUPABASE_SECRET_KEY`), que le propriétaire place lui-même dans `.env.local`.** Elle n'a pas le préfixe `VITE_` et n'est donc jamais embarquée dans le build. `readSupabaseEnv` refuse par ailleurs toute clé secrète dans la configuration du front.

## Structure des fichiers

```
supabase/migrations/
  20261208000001_schema.sql          tables, contraintes, index, droits, RLS
  20261208000002_auth_triggers.sql   allowlist, consentement, profil + copie du catalogue
  20261208000003_functions.sql       daily_summaries, delete_my_account, ping
  20261208000004_food_catalog.sql    ~60 aliments (valeurs pour 100 g, d'après Ciqual)
scripts/verify-rls.ts                isolation entre deux utilisateurs de test
.env.example
src/
  vite-env.d.ts                      types des variables VITE_
  data/
    env.ts (+ .test.ts)              lecture et garde-fous de la configuration publique
    database.types.ts                types générés depuis le schéma (ne pas éditer)
    supabaseClient.ts                client unique, créé au premier appel
    errors.ts (+ .test.ts)           DataError, messages d'erreur en français
    authRepo.ts (+ .test.ts)
    profileRepo.ts (+ .test.ts)
    goalsRepo.ts (+ .test.ts)
    repos.ts                         getRepos() : repositories branchés sur le client réel
    queries.ts (+ .test.tsx)         hooks TanStack Query
  test/fakeSupabase.ts               faux client PostgREST pour les tests
  ui/
    TextField.tsx (+ .test.tsx)  Button.tsx (+ .test.tsx)  FormAlert.tsx  AuthLayout.tsx  Splash.tsx
  features/
    auth/AuthProvider.tsx (+ .test.tsx)  schemas.ts (+ .test.ts)  redirect.ts
    auth/LoginPage.tsx  SignupPage.tsx  ForgotPasswordPage.tsx  NewPasswordPage.tsx (+ tests)
    goals/goalSchema.ts (+ .test.ts)  GoalForm.tsx (+ .test.tsx)
    onboarding/OnboardingPage.tsx (+ .test.tsx)
    privacy/PrivacyPage.tsx (+ .test.tsx)
    today/TodayPreview.tsx (+ .test.tsx)   (ancien App.tsx, avec salutation et déconnexion)
  app/
    App.tsx (+ .test.tsx)            providers + HashRouter
    routes.tsx                       table des routes
    guards.tsx (+ .test.tsx)         RecoveryRedirect, GuestOnly, RequireAuth, RequireGoals
```

Toutes les commandes se lancent depuis la racine du dépôt `C:\Users\TMARAVAL\code\nutriSuivi`.

## Ce que le propriétaire fait lui-même (tableau de bord Supabase)

Claude ne manipule ni mot de passe ni clé secrète. Ces réglages sont nécessaires **avant la tâche 17** :

1. **Authentication › Sign In / Providers › Email** :
   - décocher **Confirm email** ;
   - **Minimum password length** = 8.
2. **Authentication › URL Configuration** :
   - **Site URL** = `http://localhost:5173` ;
   - **Redirect URLs** : ajouter `http://localhost:5173/**`.
   - L'URL GitHub Pages sera ajoutée au plan 6.
3. **Project Settings › API Keys › Secret keys** : copier la clé secrète dans `.env.local`, sur une ligne `SUPABASE_SECRET_KEY=...`. Ne jamais la committer, ni la mettre dans GitHub, ni la coller dans le chat.
4. **Allowlist** : ajouter tes emails (et ceux de tes proches) dans le SQL Editor :
   ```sql
   insert into public.allowed_emails (email) values ('ton.email@exemple.fr');
   ```
   Tu peux aussi me donner les emails dans le chat : je les ajoute avec le connecteur.

---

### Task 1: Branche, dépendances, configuration et pureté des couches

**Files:**
- Modify: `package.json`, `tsconfig.json`, `eslint.config.js`, `src/vite-env.d.ts`, `src/styles/tokens.css`
- Create: `.env.example`, `src/data/env.ts`
- Test: `src/data/env.test.ts`

- [ ] **Step 1: Créer la branche**

```bash
git checkout -b feat/plan-2-supabase-comptes
```

- [ ] **Step 2: Installer les dépendances**

`react-router` est épinglé en v7 : c'est la version stable installée pour React 19 et son API (`HashRouter`, `Routes`, `Navigate`, `Outlet`) est celle utilisée ci-dessous.

```bash
npm install @supabase/supabase-js@^2.120.0 @tanstack/react-query@^5.108.0 react-router@^7.18.0 react-hook-form@^7.93.0 zod@^4.6.0 @hookform/resolvers@^7.0.0 lucide-react@^1.89.0
npm install -D tsx@^4.23.0
```

Expected: installation sans erreur ; `npm ls react-router` affiche `7.x`.

- [ ] **Step 3: Ajouter le script `verify:rls` dans `package.json`**

Dans `"scripts"`, après `"format"` :

```json
    "format": "prettier --write .",
    "verify:rls": "tsx --env-file=.env.local scripts/verify-rls.ts"
```

- [ ] **Step 4: Typer les variables d'environnement — remplacer `src/vite-env.d.ts`**

```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SUPABASE_URL?: string;
  readonly VITE_SUPABASE_PUBLISHABLE_KEY?: string;
}

interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

- [ ] **Step 5: Créer `.env.example`**

```bash
# Copie ce fichier en .env.local (ignoré par git) et remplis les valeurs.
VITE_SUPABASE_URL=https://<ref>.supabase.co
VITE_SUPABASE_PUBLISHABLE_KEY=sb_publishable_...
# Uniquement pour `npm run verify:rls`. Jamais dans le front, jamais dans GitHub.
SUPABASE_SECRET_KEY=
```

- [ ] **Step 6: Inclure `scripts/` dans `tsconfig.json`**

Remplacer `"include": ["src", "vite.config.ts"]` par :

```json
  "include": ["src", "scripts", "vite.config.ts"]
```

- [ ] **Step 7: Règles ESLint — pureté de `src/ui` et globals Node pour `scripts/`**

Dans `eslint.config.js`, ajouter ces deux blocs à la fin du tableau (après le bloc `src/domain`) :

```js
  {
    files: ['src/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '@supabase/*',
                '@tanstack/*',
                '**/data',
                '**/data/**',
                '**/features',
                '**/features/**',
                '**/app',
                '**/app/**',
              ],
              message: 'src/ui ne dépend ni des données, ni des fonctionnalités, ni de l’app.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['scripts/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
```

- [ ] **Step 8: Tokens du bouton principal — `src/styles/tokens.css`**

Dans le bloc `@theme` statique, juste après `--color-brand-to: #0d9488;`, ajouter :

```css
  /* Bouton principal : dégradé émeraude clair + texte foncé (contraste ≥ 5,6:1). */
  --color-cta-from: #34d399;
  --color-cta-to: #10b981;
  --color-on-cta: #052e26;
```

- [ ] **Step 9: Écrire le test qui échoue — `src/data/env.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { readSupabaseEnv } from './env';

function jwt(payload: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

const VALID = {
  VITE_SUPABASE_URL: 'https://abcdefgh.supabase.co',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc123',
};

describe('readSupabaseEnv', () => {
  it('renvoie l’URL et la clé publishable', () => {
    expect(readSupabaseEnv(VALID)).toEqual({
      url: 'https://abcdefgh.supabase.co',
      publishableKey: 'sb_publishable_abc123',
    });
  });
  it('retire les espaces et la barre oblique finale', () => {
    expect(
      readSupabaseEnv({
        VITE_SUPABASE_URL: ' https://abcdefgh.supabase.co/ ',
        VITE_SUPABASE_PUBLISHABLE_KEY: ' sb_publishable_abc123 ',
      }),
    ).toEqual({ url: 'https://abcdefgh.supabase.co', publishableKey: 'sb_publishable_abc123' });
  });
  it('exige les deux variables', () => {
    expect(() => readSupabaseEnv({ VITE_SUPABASE_URL: VALID.VITE_SUPABASE_URL })).toThrow(
      /Configuration Supabase manquante/,
    );
    expect(() =>
      readSupabaseEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: VALID.VITE_SUPABASE_PUBLISHABLE_KEY }),
    ).toThrow(/Configuration Supabase manquante/);
    expect(() => readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: '   ' })).toThrow(
      /Configuration Supabase manquante/,
    );
  });
  it('refuse une URL invalide ou non chiffrée', () => {
    expect(() => readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'pas une url' })).toThrow(
      /VITE_SUPABASE_URL invalide/,
    );
    expect(() => readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'http://exemple.fr' })).toThrow(
      /https/,
    );
  });
  it('accepte http pour un Supabase local', () => {
    expect(readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'http://localhost:54321' }).url).toBe(
      'http://localhost:54321',
    );
    expect(readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'http://127.0.0.1:54321' }).url).toBe(
      'http://127.0.0.1:54321',
    );
  });
  it('refuse une clé secrète au nouveau format', () => {
    expect(() =>
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_xyz' }),
    ).toThrow(/Clé secrète détectée/);
  });
  it('refuse une ancienne clé service_role (JWT)', () => {
    expect(() =>
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: jwt({ role: 'service_role' }) }),
    ).toThrow(/Clé secrète détectée/);
  });
  it('accepte une ancienne clé anon (JWT) et ignore un jeton illisible', () => {
    const anon = jwt({ role: 'anon' });
    expect(readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: anon }).publishableKey).toBe(
      anon,
    );
    expect(
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: 'a.%%%.c' }).publishableKey,
    ).toBe('a.%%%.c');
    const noRole = jwt({ sub: 'x' });
    expect(readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: noRole }).publishableKey).toBe(
      noRole,
    );
  });
});
```

- [ ] **Step 10: Lancer le test pour vérifier qu'il échoue**

Run: `npx vitest run src/data/env.test.ts`
Expected: FAIL (`Failed to resolve import "./env"`).

- [ ] **Step 11: Implémenter `src/data/env.ts`**

```ts
export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

export type SupabaseEnvSource = Partial<
  Record<'VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY', string>
>;

const MISSING =
  'Configuration Supabase manquante : définis VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans .env.local.';

/** Rôle porté par une ancienne clé Supabase au format JWT, ou null si ce n'en est pas une. */
function jwtRole(key: string): string | null {
  const parts = key.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload: unknown = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload === 'object' && payload !== null && 'role' in payload) {
      return typeof payload.role === 'string' ? payload.role : null;
    }
    return null;
  } catch {
    return null;
  }
}

/** Lit la configuration publique de Supabase et refuse toute clé secrète côté front. */
export function readSupabaseEnv(env: SupabaseEnvSource): SupabaseEnv {
  const url = env.VITE_SUPABASE_URL?.trim();
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) throw new Error(MISSING);

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error(`VITE_SUPABASE_URL invalide : « ${url} ».`);
  }
  const local = parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1';
  if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) {
    throw new Error('VITE_SUPABASE_URL doit être en https.');
  }
  if (publishableKey.startsWith('sb_secret_') || jwtRole(publishableKey) === 'service_role') {
    throw new Error(
      'Clé secrète détectée dans VITE_SUPABASE_PUBLISHABLE_KEY : seule la clé publishable va dans le front.',
    );
  }
  return { url: url.replace(/\/+$/, ''), publishableKey };
}
```

- [ ] **Step 12: Vérifier**

Run: `npx vitest run src/data/env.test.ts && npm run lint && npm run typecheck`
Expected: 8 tests PASS ; lint et typecheck sans erreur.

- [ ] **Step 13: Commit**

```bash
git add package.json package-lock.json tsconfig.json eslint.config.js .env.example src/vite-env.d.ts src/styles/tokens.css src/data/env.ts src/data/env.test.ts
git commit -m "chore(data): dépendances Supabase, configuration publique vérifiée et pureté de ui"
```

---

### Task 2: Migration 1 — schéma, droits et RLS

**Files:**
- Create: `supabase/migrations/20261208000001_schema.sql`

Le fichier n'est pas appliqué dans cette tâche : la tâche 6 applique les quatre migrations dans l'ordre.

- [ ] **Step 1: Écrire `supabase/migrations/20261208000001_schema.sql`**

```sql
-- NutriSuivi — schéma applicatif.
-- Chaque table applicative appartient à un utilisateur (user_id) : la RLS n'expose que ses lignes.
-- Valeurs nutritionnelles : kcal en entier, le reste en grammes numeric(7,1).

-- Emails autorisés à s'inscrire : géré depuis le tableau de bord, aucun accès client.
create table public.allowed_emails (
  email text primary key check (email = lower(btrim(email)) and email like '%_@_%')
);
alter table public.allowed_emails enable row level security;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text check (char_length(display_name) between 1 and 80),
  tolerance_kcal_pct integer not null default 10 check (tolerance_kcal_pct between 1 and 50),
  tolerance_macro_pct integer not null default 15 check (tolerance_macro_pct between 1 and 50),
  extra_nutrients text[] not null default '{}'
    check (extra_nutrients <@ array['fiber', 'sugars', 'salt', 'sat_fat']::text[]),
  consented_at timestamptz not null,
  created_at timestamptz not null default now()
);
alter table public.profiles enable row level security;

create table public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  effective_from date not null,
  kcal integer not null check (kcal between 1 and 9999),
  protein numeric(7, 1) not null check (protein > 0 and protein <= 9999),
  fat numeric(7, 1) not null check (fat > 0 and fat <= 9999),
  carbs numeric(7, 1) not null check (carbs > 0 and carbs <= 9999),
  fiber numeric(7, 1) check (fiber between 0 and 9999),
  sugars numeric(7, 1) check (sugars between 0 and 9999),
  salt numeric(7, 1) check (salt between 0 and 9999),
  sat_fat numeric(7, 1) check (sat_fat between 0 and 9999),
  created_at timestamptz not null default now(),
  unique (user_id, effective_from)
);
alter table public.goals enable row level security;

-- Catalogue global en lecture seule : sert à initialiser les aliments de chaque nouvel utilisateur.
create table public.food_catalog (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (char_length(name) between 1 and 80),
  category text not null check (category in (
    'feculents', 'proteines', 'laitiers', 'legumineuses',
    'legumes', 'fruits', 'matieres_grasses', 'divers'
  )),
  kcal integer not null check (kcal between 0 and 9999),
  protein numeric(7, 1) not null check (protein between 0 and 9999),
  fat numeric(7, 1) not null check (fat between 0 and 9999),
  carbs numeric(7, 1) not null check (carbs between 0 and 9999),
  fiber numeric(7, 1) check (fiber between 0 and 9999),
  sugars numeric(7, 1) check (sugars between 0 and 9999),
  salt numeric(7, 1) check (salt between 0 and 9999),
  sat_fat numeric(7, 1) check (sat_fat between 0 and 9999),
  default_portion_g numeric(6, 1) check (default_portion_g > 0 and default_portion_g <= 5000)
);
alter table public.food_catalog enable row level security;

-- Aliments personnels, valeurs pour 100 g. Un aliment déjà utilisé s'archive au lieu d'être supprimé.
create table public.foods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  category text not null check (category in (
    'feculents', 'proteines', 'laitiers', 'legumineuses',
    'legumes', 'fruits', 'matieres_grasses', 'divers'
  )),
  kcal integer not null check (kcal between 0 and 9999),
  protein numeric(7, 1) not null check (protein between 0 and 9999),
  fat numeric(7, 1) not null check (fat between 0 and 9999),
  carbs numeric(7, 1) not null check (carbs between 0 and 9999),
  fiber numeric(7, 1) check (fiber between 0 and 9999),
  sugars numeric(7, 1) check (sugars between 0 and 9999),
  salt numeric(7, 1) check (salt between 0 and 9999),
  sat_fat numeric(7, 1) check (sat_fat between 0 and 9999),
  default_portion_g numeric(6, 1) check (default_portion_g > 0 and default_portion_g <= 5000),
  archived boolean not null default false,
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index foods_user_id_idx on public.foods (user_id);
alter table public.foods enable row level security;

create table public.meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  eaten_on date not null,
  slot text not null check (slot in ('breakfast', 'lunch', 'dinner', 'snack')),
  name text check (char_length(name) between 1 and 80),
  created_at timestamptz not null default now(),
  unique (id, user_id)
);
create index meals_user_day_idx on public.meals (user_id, eaten_on);
alter table public.meals enable row level security;

-- Lignes d'un repas : valeurs FINALES figées à la saisie. food_id null = saisie rapide.
create table public.meal_items (
  id uuid primary key default gen_random_uuid(),
  meal_id uuid not null,
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  food_id uuid,
  label text not null check (char_length(label) between 1 and 80),
  quantity_g numeric(6, 1) check (quantity_g > 0 and quantity_g <= 5000),
  kcal integer not null check (kcal between 0 and 9999),
  protein numeric(7, 1) not null check (protein between 0 and 9999),
  fat numeric(7, 1) not null check (fat between 0 and 9999),
  carbs numeric(7, 1) not null check (carbs between 0 and 9999),
  fiber numeric(7, 1) check (fiber between 0 and 9999),
  sugars numeric(7, 1) check (sugars between 0 and 9999),
  salt numeric(7, 1) check (salt between 0 and 9999),
  sat_fat numeric(7, 1) check (sat_fat between 0 and 9999),
  overridden text[] not null default '{}' check (overridden <@ array[
    'kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugars', 'salt', 'sat_fat'
  ]::text[]),
  position integer not null default 0,
  created_at timestamptz not null default now(),
  -- Clés composites : le repas et l'aliment référencés appartiennent forcément au même utilisateur.
  foreign key (meal_id, user_id) references public.meals (id, user_id) on delete cascade,
  foreign key (food_id, user_id) references public.foods (id, user_id)
);
create index meal_items_meal_idx on public.meal_items (meal_id, user_id);
create index meal_items_food_idx on public.meal_items (food_id, user_id);
create index meal_items_user_idx on public.meal_items (user_id);
alter table public.meal_items enable row level security;

create table public.favorite_meals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(name) between 1 and 80),
  default_slot text check (default_slot in ('breakfast', 'lunch', 'dinner', 'snack')),
  items jsonb not null default '[]'::jsonb check (jsonb_typeof(items) = 'array'),
  created_at timestamptz not null default now()
);
create index favorite_meals_user_idx on public.favorite_meals (user_id);
alter table public.favorite_meals enable row level security;

-- Droits : rien pour anon ; le strict nécessaire pour authenticated, la RLS filtre ensuite les lignes.
revoke all on table
  public.allowed_emails, public.profiles, public.goals, public.food_catalog,
  public.foods, public.meals, public.meal_items, public.favorite_meals
from anon, authenticated;

grant select on public.profiles to authenticated;
-- Ni user_id ni consented_at ne sont modifiables par l'utilisateur.
grant update (display_name, tolerance_kcal_pct, tolerance_macro_pct, extra_nutrients)
  on public.profiles to authenticated;
grant select on public.food_catalog to authenticated;
grant select, insert, update, delete on
  public.goals, public.foods, public.meals, public.meal_items, public.favorite_meals
to authenticated;

-- Politiques : (select auth.uid()) est évalué une fois par requête et non par ligne.
create policy profiles_select_own on public.profiles
  for select to authenticated using (user_id = (select auth.uid()));
create policy profiles_update_own on public.profiles
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy food_catalog_read on public.food_catalog
  for select to authenticated using (true);

create policy goals_own on public.goals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy foods_own on public.foods
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy meals_own on public.meals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy meal_items_own on public.meal_items
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy favorite_meals_own on public.favorite_meals
  for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
```

- [ ] **Step 2: Relire le fichier par rapport à la spec §4**

Vérifier, table par table, que les colonnes de la spec §4 sont présentes. Vérifier aussi que :
- chaque table applicative a la RLS activée ;
- `allowed_emails` n'a aucune politique.

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20261208000001_schema.sql
git commit -m "feat(db): schéma, contraintes, droits et RLS"
```

---

### Task 3: Migration 2 — triggers d'inscription

**Files:**
- Create: `supabase/migrations/20261208000002_auth_triggers.sql`

- [ ] **Step 1: Écrire `supabase/migrations/20261208000002_auth_triggers.sql`**

```sql
-- Inscription : l'allowlist et le consentement sont imposés par la base, pas seulement par l'interface.

-- Refuse toute création de compte dont l'email n'est pas dans allowed_emails.
create function public.enforce_allowed_email()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.allowed_emails where email = lower(btrim(new.email))
  ) then
    raise exception 'email_not_allowed' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger enforce_allowed_email
  before insert on auth.users
  for each row execute function public.enforce_allowed_email();

-- Exige le consentement explicite, crée le profil horodaté et copie le catalogue dans les aliments.
create function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if coalesce(new.raw_user_meta_data ->> 'consent', 'false') <> 'true' then
    raise exception 'consent_required' using errcode = 'P0001';
  end if;

  insert into public.profiles (user_id, display_name, consented_at)
  values (
    new.id,
    nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''),
    now()
  );

  insert into public.foods (
    user_id, name, category, kcal, protein, fat, carbs,
    fiber, sugars, salt, sat_fat, default_portion_g
  )
  select
    new.id, name, category, kcal, protein, fat, carbs,
    fiber, sugars, salt, sat_fat, default_portion_g
  from public.food_catalog;

  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Fonctions de trigger : jamais appelables depuis l'API.
revoke execute on function public.enforce_allowed_email() from public, anon, authenticated;
revoke execute on function public.handle_new_user() from public, anon, authenticated;
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/20261208000002_auth_triggers.sql
git commit -m "feat(db): allowlist, consentement et initialisation du compte à l'inscription"
```

---

### Task 4: Migration 3 — fonctions `daily_summaries`, `delete_my_account`, `ping`

**Files:**
- Create: `supabase/migrations/20261208000003_functions.sql`

- [ ] **Step 1: Écrire `supabase/migrations/20261208000003_functions.sql`**

```sql
-- Totaux par jour SAISI sur une période. L'objectif de chaque jour est résolu côté client
-- (goalForDate) : la règle « avant le premier objectif » n'existe qu'à un seul endroit.
-- Un nutriment supplémentaire inconnu compte pour 0 (spec §5.4).
create function public.daily_summaries(p_from date, p_to date)
returns table (
  day date,
  kcal integer,
  protein numeric,
  fat numeric,
  carbs numeric,
  fiber numeric,
  sugars numeric,
  salt numeric,
  sat_fat numeric,
  entries_count integer
)
language sql
stable
security invoker
set search_path = ''
as $$
  select
    m.eaten_on,
    coalesce(sum(i.kcal), 0)::integer,
    coalesce(sum(i.protein), 0),
    coalesce(sum(i.fat), 0),
    coalesce(sum(i.carbs), 0),
    coalesce(sum(i.fiber), 0),
    coalesce(sum(i.sugars), 0),
    coalesce(sum(i.salt), 0),
    coalesce(sum(i.sat_fat), 0),
    count(i.id)::integer
  from public.meals m
  join public.meal_items i on i.meal_id = m.id
  where m.user_id = (select auth.uid())
    and m.eaten_on between p_from and p_to
  group by m.eaten_on
  order by m.eaten_on;
$$;

-- Suppression définitive de son propre compte : la cascade efface toutes ses données.
create function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  delete from auth.users where id = uid;
end;
$$;

-- Appel de maintien en activité (workflow anti-pause du plan 6).
create function public.ping()
returns integer
language sql
immutable
set search_path = ''
as $$
  select 1;
$$;

revoke execute on function public.daily_summaries(date, date) from public, anon;
grant execute on function public.daily_summaries(date, date) to authenticated;
revoke execute on function public.delete_my_account() from public, anon;
grant execute on function public.delete_my_account() to authenticated;
grant execute on function public.ping() to anon, authenticated;
```

- [ ] **Step 2: Commit**

```bash
git add supabase/migrations/20261208000003_functions.sql
git commit -m "feat(db): totaux journaliers, suppression du compte et ping"
```

---

### Task 5: Migration 4 — catalogue d'aliments

**Files:**
- Create: `supabase/migrations/20261208000004_food_catalog.sql`

Les valeurs sont données pour 100 g. Ce sont des approximations arrondies d'après la table Ciqual (ANSES), donc indicatives. La ligne « Flocons d'avoine » doit rester exacte, car le critère d'acceptation n° 2 en dépend : 60 g → 220 kcal, 8,1 g P, 4,2 g L, 35,4 g G.

- [ ] **Step 1: Écrire `supabase/migrations/20261208000004_food_catalog.sql`**

```sql
-- Aliments de départ (valeurs pour 100 g, approximations d'après Ciqual / ANSES).
-- Les liquides sont exprimés en grammes (1 ml ≈ 1 g).
insert into public.food_catalog
  (name, category, kcal, protein, fat, carbs, fiber, sugars, salt, sat_fat, default_portion_g)
values
  -- Féculents et céréales
  ('Flocons d''avoine', 'feculents', 367, 13.5, 7.0, 59.0, 10.0, 1.1, 0.0, 1.3, 40),
  ('Riz blanc cuit', 'feculents', 130, 2.7, 0.3, 28.6, 0.4, 0.1, 0.0, 0.1, 150),
  ('Riz complet cuit', 'feculents', 140, 3.0, 1.0, 29.0, 1.8, 0.4, 0.0, 0.2, 150),
  ('Pâtes cuites', 'feculents', 147, 5.0, 0.9, 29.7, 1.8, 0.5, 0.0, 0.2, 180),
  ('Pâtes complètes cuites', 'feculents', 141, 5.5, 1.1, 26.0, 4.0, 0.8, 0.0, 0.2, 180),
  ('Pain baguette', 'feculents', 270, 9.0, 1.2, 55.0, 2.7, 2.5, 1.3, 0.3, 60),
  ('Pain complet', 'feculents', 245, 9.5, 2.5, 44.0, 7.0, 3.0, 1.1, 0.5, 40),
  ('Pomme de terre cuite à l''eau', 'feculents', 80, 2.0, 0.1, 17.0, 1.8, 0.8, 0.0, 0.0, 200),
  ('Patate douce cuite', 'feculents', 90, 1.6, 0.1, 20.0, 3.0, 6.5, 0.1, 0.0, 200),
  ('Quinoa cuit', 'feculents', 120, 4.4, 1.9, 19.7, 2.8, 0.9, 0.0, 0.2, 150),
  ('Semoule cuite', 'feculents', 112, 3.8, 0.2, 23.2, 1.3, 0.1, 0.0, 0.0, 150),
  ('Galettes de riz', 'feculents', 387, 8.0, 2.8, 81.0, 3.0, 0.5, 0.1, 0.6, 10),
  ('Muesli sans sucres ajoutés', 'feculents', 360, 10.0, 6.5, 60.0, 8.5, 15.0, 0.1, 1.0, 45),
  -- Protéines animales
  ('Blanc de poulet cuit', 'proteines', 150, 29.0, 3.6, 0.0, 0.0, 0.0, 0.2, 1.0, 120),
  ('Escalope de dinde cuite', 'proteines', 110, 24.0, 1.5, 0.0, 0.0, 0.0, 0.2, 0.5, 120),
  ('Bœuf haché 5 % MG', 'proteines', 125, 21.0, 5.0, 0.0, 0.0, 0.0, 0.2, 2.1, 125),
  ('Steak haché 15 % MG', 'proteines', 215, 19.0, 15.0, 0.0, 0.0, 0.0, 0.2, 6.5, 100),
  ('Jambon blanc découenné', 'proteines', 115, 21.0, 3.0, 1.0, 0.0, 0.8, 1.9, 1.1, 45),
  ('Saumon cuit', 'proteines', 206, 22.0, 13.0, 0.0, 0.0, 0.0, 0.1, 2.5, 125),
  ('Cabillaud cuit', 'proteines', 105, 23.0, 1.0, 0.0, 0.0, 0.0, 0.3, 0.2, 150),
  ('Thon au naturel égoutté', 'proteines', 116, 26.0, 1.0, 0.0, 0.0, 0.0, 0.9, 0.3, 100),
  ('Crevettes cuites', 'proteines', 95, 21.0, 1.0, 0.5, 0.0, 0.0, 1.0, 0.2, 100),
  ('Œuf entier', 'proteines', 140, 12.7, 9.8, 0.3, 0.0, 0.3, 0.3, 2.7, 50),
  -- Produits laitiers et alternatives
  ('Lait demi-écrémé', 'laitiers', 46, 3.3, 1.6, 4.7, 0.0, 4.7, 0.1, 1.0, 250),
  ('Boisson au soja nature', 'laitiers', 39, 3.3, 2.0, 1.8, 0.6, 0.5, 0.1, 0.3, 250),
  ('Skyr nature', 'laitiers', 63, 11.0, 0.2, 4.0, 0.0, 4.0, 0.1, 0.1, 150),
  ('Fromage blanc 0 %', 'laitiers', 47, 7.5, 0.2, 4.0, 0.0, 4.0, 0.1, 0.1, 100),
  ('Fromage blanc 3 %', 'laitiers', 73, 7.0, 3.2, 3.8, 0.0, 3.8, 0.1, 2.1, 100),
  ('Yaourt nature', 'laitiers', 56, 4.3, 1.8, 5.6, 0.0, 5.6, 0.1, 1.2, 125),
  ('Emmental', 'laitiers', 380, 28.0, 29.5, 0.5, 0.0, 0.5, 0.6, 18.5, 30),
  ('Comté', 'laitiers', 415, 27.0, 34.0, 0.5, 0.0, 0.5, 0.8, 21.5, 30),
  ('Mozzarella', 'laitiers', 250, 18.0, 19.5, 1.0, 0.0, 1.0, 0.5, 13.0, 60),
  -- Légumineuses et soja
  ('Lentilles cuites', 'legumineuses', 120, 9.0, 0.5, 16.5, 6.5, 0.5, 0.0, 0.1, 150),
  ('Pois chiches cuits', 'legumineuses', 140, 8.3, 2.6, 17.0, 7.6, 0.8, 0.0, 0.3, 150),
  ('Haricots rouges cuits', 'legumineuses', 115, 8.0, 0.5, 15.5, 7.5, 0.5, 0.0, 0.1, 150),
  ('Tofu nature', 'legumineuses', 120, 12.0, 7.0, 1.5, 1.0, 0.5, 0.0, 1.1, 100),
  -- Légumes
  ('Brocoli cuit', 'legumes', 30, 2.5, 0.4, 2.5, 2.9, 1.5, 0.0, 0.1, 150),
  ('Courgette cuite', 'legumes', 18, 1.0, 0.3, 2.0, 1.4, 1.8, 0.0, 0.1, 150),
  ('Carotte crue', 'legumes', 36, 0.8, 0.3, 6.6, 2.6, 5.6, 0.1, 0.1, 80),
  ('Tomate', 'legumes', 19, 0.9, 0.3, 2.5, 1.2, 2.5, 0.0, 0.1, 120),
  ('Salade verte', 'legumes', 15, 1.3, 0.2, 1.4, 1.3, 1.0, 0.0, 0.0, 50),
  ('Haricots verts cuits', 'legumes', 29, 1.8, 0.2, 3.6, 3.5, 1.5, 0.0, 0.0, 150),
  ('Épinards cuits', 'legumes', 26, 3.0, 0.5, 1.1, 2.4, 0.4, 0.2, 0.1, 150),
  ('Poivron rouge', 'legumes', 31, 0.9, 0.3, 5.3, 1.9, 4.2, 0.0, 0.0, 100),
  ('Concombre', 'legumes', 13, 0.6, 0.1, 2.0, 0.5, 1.7, 0.0, 0.0, 100),
  ('Champignons de Paris', 'legumes', 22, 3.0, 0.3, 0.7, 2.0, 0.3, 0.0, 0.1, 100),
  -- Fruits
  ('Banane', 'fruits', 92, 1.1, 0.3, 20.5, 2.0, 15.5, 0.0, 0.1, 120),
  ('Pomme', 'fruits', 53, 0.3, 0.2, 11.6, 1.4, 9.4, 0.0, 0.0, 150),
  ('Orange', 'fruits', 45, 0.9, 0.2, 8.5, 2.2, 8.0, 0.0, 0.0, 150),
  ('Kiwi', 'fruits', 58, 1.1, 0.5, 11.0, 2.5, 9.5, 0.0, 0.1, 80),
  ('Fruits rouges', 'fruits', 44, 1.0, 0.4, 7.0, 4.0, 6.0, 0.0, 0.0, 100),
  ('Avocat', 'fruits', 205, 1.6, 20.6, 0.8, 6.7, 0.4, 0.0, 4.1, 80),
  -- Matières grasses et oléagineux
  ('Huile d''olive', 'matieres_grasses', 900, 0.0, 100.0, 0.0, 0.0, 0.0, 0.0, 14.5, 10),
  ('Beurre doux', 'matieres_grasses', 745, 0.7, 82.0, 0.7, 0.0, 0.7, 0.0, 54.0, 10),
  ('Crème fraîche épaisse 30 %', 'matieres_grasses', 290, 2.4, 30.0, 2.8, 0.0, 2.8, 0.1, 20.0, 30),
  ('Amandes', 'matieres_grasses', 615, 21.0, 53.0, 8.0, 12.5, 4.5, 0.0, 4.0, 30),
  ('Noix', 'matieres_grasses', 690, 15.0, 65.0, 7.0, 6.5, 2.6, 0.0, 6.0, 30),
  ('Beurre de cacahuète', 'matieres_grasses', 620, 25.0, 50.0, 13.0, 7.0, 6.0, 0.9, 9.5, 15),
  -- Divers
  ('Chocolat noir 70 %', 'divers', 575, 9.1, 43.0, 30.6, 11.4, 26.0, 0.0, 26.0, 20),
  ('Miel', 'divers', 328, 0.4, 0.0, 81.0, 0.2, 81.0, 0.0, 0.0, 15),
  ('Confiture', 'divers', 245, 0.4, 0.1, 60.0, 1.0, 58.0, 0.0, 0.0, 20),
  ('Compote sans sucres ajoutés', 'divers', 57, 0.3, 0.2, 12.5, 1.6, 11.0, 0.0, 0.0, 100),
  ('Sucre blanc', 'divers', 400, 0.0, 0.0, 100.0, 0.0, 100.0, 0.0, 0.0, 5)
on conflict (name) do nothing;
```

- [ ] **Step 2: Vérifier le compte et la ligne de référence**

Run: `grep -c "^  ('" supabase/migrations/20261208000004_food_catalog.sql`
Expected: `63`

Run: `grep "Flocons d''avoine" supabase/migrations/20261208000004_food_catalog.sql`
Expected: `367, 13.5, 7.0, 59.0`

- [ ] **Step 3: Commit**

```bash
git add supabase/migrations/20261208000004_food_catalog.sql
git commit -m "feat(db): catalogue de 63 aliments de départ"
```

---

### Task 6: Appliquer les migrations et générer les types (contrôleur)

**Cette tâche est faite par la session principale** avec le connecteur Supabase **personnel** : `list_projects` doit afficher « Theo's Org » et le projet `fhfsaimbwabjvakhgure`. Ne jamais utiliser les outils `kaizen-institute-database`.

**Files:**
- Create: `src/data/database.types.ts`

- [ ] **Step 1: Appliquer les quatre migrations dans l'ordre**

Pour chaque fichier de `supabase/migrations/`, par ordre de nom, appeler `apply_migration` avec :
- `project_id` = `fhfsaimbwabjvakhgure` ;
- `name` = le nom du fichier sans préfixe de date ni extension (`schema`, `auth_triggers`, `functions`, `food_catalog`) ;
- `query` = le contenu exact du fichier.

Expected : chaque appel réussit. En cas d'erreur, corriger le fichier SQL, le committer (`fix(db): …`) et réappliquer seulement la migration en échec.

- [ ] **Step 2: Contrôler le résultat avec `execute_sql`**

```sql
select
  (select count(*) from public.food_catalog) as catalog_rows,
  (select kcal || '/' || protein || '/' || fat || '/' || carbs
     from public.food_catalog where name = 'Flocons d''avoine') as oats,
  (select count(*) from pg_tables
     where schemaname = 'public' and rowsecurity) as rls_tables,
  (select count(*) from pg_trigger
     where tgrelid = 'auth.users'::regclass
       and tgname in ('enforce_allowed_email', 'on_auth_user_created')) as auth_triggers;
```

Expected : `catalog_rows = 63`, `oats = 367/13.5/7.0/59.0`, `rls_tables = 8`, `auth_triggers = 2`.

- [ ] **Step 3: Vérifier les avis de sécurité et de performance**

Appeler `get_advisors` avec `type = "security"`, puis avec `type = "performance"`.

Expected :
- aucun avis de niveau ERROR ;
- l'avis « security definer » sur `delete_my_account` est attendu : la fonction ne supprime que `auth.uid()` ;
- tout autre avis WARN doit être corrigé par une nouvelle migration `20261208000005_….sql`, ou justifié dans le message de commit.

- [ ] **Step 4: Générer les types TypeScript**

Appeler `generate_typescript_types` (projet `fhfsaimbwabjvakhgure`) et écrire le résultat tel quel dans `src/data/database.types.ts`, puis :

Run: `npx prettier --write src/data/database.types.ts && npm run typecheck`
Expected: typecheck sans erreur ; le fichier contient `public: { Tables: { allowed_emails: …, profiles: …, goals: … } }` et `Functions: { daily_summaries: …, delete_my_account: …, ping: … }`.

- [ ] **Step 5: Commit**

```bash
git add src/data/database.types.ts
git commit -m "chore(data): types générés depuis le schéma Supabase"
```

---

### Task 7: Client Supabase, erreurs et faux client de test

**Files:**
- Create: `src/data/supabaseClient.ts`, `src/data/errors.ts`, `src/test/fakeSupabase.ts`
- Test: `src/data/errors.test.ts`

- [ ] **Step 1: Créer `src/data/supabaseClient.ts`**

```ts
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { Database } from './database.types';
import { readSupabaseEnv } from './env';

export type AppSupabaseClient = SupabaseClient<Database>;

let client: AppSupabaseClient | null = null;

/** Client unique, créé au premier appel : les tests n'en créent jamais. */
export function getSupabase(): AppSupabaseClient {
  if (!client) {
    const { url, publishableKey } = readSupabaseEnv(import.meta.env);
    client = createClient<Database>(url, publishableKey, {
      auth: {
        flowType: 'pkce',
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    });
  }
  return client;
}
```

- [ ] **Step 2: Créer le faux client `src/test/fakeSupabase.ts`**

```ts
import { vi } from 'vitest';
import type { AppSupabaseClient } from '../data/supabaseClient';

export type QueryResult = { data: unknown; error: unknown };

/**
 * Faux constructeur de requête PostgREST : chaque méthode chaînée est enregistrée dans `calls`,
 * et `await` renvoie `result`.
 */
export function fakeQuery(result: QueryResult) {
  const calls: Array<[string, unknown[]]> = [];
  const builder: object = new Proxy(
    {},
    {
      get(_target, prop) {
        if (prop === 'then') {
          return (resolve: (value: unknown) => unknown, reject: (reason: unknown) => unknown) =>
            Promise.resolve(result).then(resolve, reject);
        }
        return (...args: unknown[]) => {
          calls.push([String(prop), args]);
          return builder;
        };
      },
    },
  );
  return { builder, calls };
}

/** Client dont `from(table)` renvoie toujours la même requête factice. */
export function fakeTableClient(query: ReturnType<typeof fakeQuery>) {
  const from = vi.fn(() => query.builder);
  return { client: { from } as unknown as AppSupabaseClient, from };
}
```

- [ ] **Step 3: Écrire le test qui échoue — `src/data/errors.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import {
  authErrorMessage,
  DataError,
  GENERIC_ERROR,
  NOT_ALLOWED_ERROR,
  unwrap,
  userMessage,
} from './errors';

describe('authErrorMessage', () => {
  it.each([
    ['invalid_credentials', 'Email ou mot de passe incorrect.'],
    ['user_already_exists', 'Un compte existe déjà avec cet email. Connecte-toi.'],
    ['email_exists', 'Un compte existe déjà avec cet email. Connecte-toi.'],
    ['weak_password', 'Mot de passe trop faible : 8 caractères minimum.'],
    ['same_password', 'Choisis un mot de passe différent de l’actuel.'],
    ['email_address_invalid', 'Adresse email invalide.'],
    ['over_request_rate_limit', 'Trop de tentatives. Réessaie dans quelques minutes.'],
    ['over_email_send_rate_limit', 'Trop de tentatives. Réessaie dans quelques minutes.'],
    ['session_expired', 'Ta session a expiré. Reconnecte-toi.'],
    ['otp_expired', 'Ce lien a expiré ou a déjà servi. Redemande un email.'],
    ['bad_code_verifier', 'Ce lien a expiré ou a déjà servi. Redemande un email.'],
    ['signup_disabled', 'Les inscriptions sont fermées pour le moment.'],
    ['unexpected_failure', NOT_ALLOWED_ERROR],
  ])('traduit le code %s', (code, message) => {
    expect(authErrorMessage({ code })).toBe(message);
  });
  it('traduit un 429 sans code', () => {
    expect(authErrorMessage({ status: 429 })).toBe(
      'Trop de tentatives. Réessaie dans quelques minutes.',
    );
  });
  it('reconnaît le refus du trigger d’inscription par son message', () => {
    expect(authErrorMessage({ message: 'Database error saving new user' })).toBe(
      NOT_ALLOWED_ERROR,
    );
  });
  it('reconnaît une coupure réseau', () => {
    expect(authErrorMessage({ name: 'AuthRetryableFetchError' })).toBe(
      'Connexion impossible. Vérifie ton réseau.',
    );
    expect(authErrorMessage({ message: 'Failed to fetch' })).toBe(
      'Connexion impossible. Vérifie ton réseau.',
    );
    expect(authErrorMessage({ message: 'Load failed' })).toBe(
      'Connexion impossible. Vérifie ton réseau.',
    );
  });
  it('ne se laisse pas tromper par les propriétés héritées et renvoie le message générique', () => {
    expect(authErrorMessage({ code: 'toString' })).toBe(GENERIC_ERROR);
    expect(authErrorMessage({})).toBe(GENERIC_ERROR);
  });
});

describe('userMessage', () => {
  it('renvoie le message d’une DataError et masque les autres erreurs', () => {
    expect(userMessage(new DataError('Message clair.'))).toBe('Message clair.');
    expect(userMessage(new Error('stack technique'))).toBe(GENERIC_ERROR);
    expect(userMessage('oups')).toBe(GENERIC_ERROR);
  });
});

describe('unwrap', () => {
  it('renvoie les données d’une réponse réussie', () => {
    expect(unwrap({ data: [1, 2], error: null })).toEqual([1, 2]);
  });
  it('lève une DataError générique en cas d’erreur, avec la cause', () => {
    const cause = { message: 'permission denied' };
    const error = (() => {
      try {
        unwrap({ data: null, error: cause });
      } catch (e) {
        return e;
      }
    })();
    expect(error).toBeInstanceOf(DataError);
    expect((error as DataError).message).toBe(GENERIC_ERROR);
    expect((error as DataError).cause).toBe(cause);
  });
  it('lève aussi une DataError si la réponse est vide', () => {
    expect(() => unwrap({ data: null, error: null })).toThrow(DataError);
  });
});
```

- [ ] **Step 4: Lancer le test pour vérifier qu'il échoue**

Run: `npx vitest run src/data/errors.test.ts`
Expected: FAIL (`Failed to resolve import "./errors"`).

- [ ] **Step 5: Implémenter `src/data/errors.ts`**

```ts
/** Erreur de la couche données dont le message peut être montré tel quel à l'utilisateur. */
export class DataError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'DataError';
  }
}

export const GENERIC_ERROR = 'Une erreur est survenue. Réessaie dans un instant.';
export const NOT_ALLOWED_ERROR =
  'Cet email n’est pas autorisé à créer un compte. Demande au propriétaire de l’app de t’ajouter.';
const RATE_LIMITED = 'Trop de tentatives. Réessaie dans quelques minutes.';
const NETWORK = 'Connexion impossible. Vérifie ton réseau.';
const LINK_EXPIRED = 'Ce lien a expiré ou a déjà servi. Redemande un email.';
const ALREADY_EXISTS = 'Un compte existe déjà avec cet email. Connecte-toi.';
const SESSION_EXPIRED = 'Ta session a expiré. Reconnecte-toi.';

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Email ou mot de passe incorrect.',
  user_already_exists: ALREADY_EXISTS,
  email_exists: ALREADY_EXISTS,
  weak_password: 'Mot de passe trop faible : 8 caractères minimum.',
  same_password: 'Choisis un mot de passe différent de l’actuel.',
  email_address_invalid: 'Adresse email invalide.',
  over_request_rate_limit: RATE_LIMITED,
  over_email_send_rate_limit: RATE_LIMITED,
  session_expired: SESSION_EXPIRED,
  session_not_found: SESSION_EXPIRED,
  refresh_token_not_found: SESSION_EXPIRED,
  otp_expired: LINK_EXPIRED,
  flow_state_expired: LINK_EXPIRED,
  flow_state_not_found: LINK_EXPIRED,
  bad_code_verifier: LINK_EXPIRED,
  signup_disabled: 'Les inscriptions sont fermées pour le moment.',
  // Levée quand un trigger refuse l'inscription (email hors allowlist).
  unexpected_failure: NOT_ALLOWED_ERROR,
};

export interface AuthErrorLike {
  code?: string;
  status?: number;
  message?: string;
  name?: string;
}

/** Message en français pour une erreur Supabase Auth ; jamais de détail technique. */
export function authErrorMessage(error: AuthErrorLike): string {
  if (error.code && Object.hasOwn(AUTH_MESSAGES, error.code)) return AUTH_MESSAGES[error.code];
  if (error.status === 429) return RATE_LIMITED;
  if (error.message?.includes('Database error saving new user')) return NOT_ALLOWED_ERROR;
  if (
    error.name === 'AuthRetryableFetchError' ||
    error.message === 'Failed to fetch' ||
    error.message === 'Load failed'
  ) {
    return NETWORK;
  }
  return GENERIC_ERROR;
}

/** Message à afficher pour une erreur quelconque. */
export function userMessage(error: unknown): string {
  return error instanceof DataError ? error.message : GENERIC_ERROR;
}

/** Données d'une réponse PostgREST, ou DataError générique (la cause garde le détail). */
export function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error || result.data === null) {
    throw new DataError(GENERIC_ERROR, { cause: result.error ?? new Error('Réponse vide') });
  }
  return result.data;
}
```

- [ ] **Step 6: Vérifier**

Run: `npx vitest run src/data/errors.test.ts && npm run lint && npm run typecheck`
Expected: 21 tests PASS ; lint et typecheck sans erreur.

- [ ] **Step 7: Commit**

```bash
git add src/data/supabaseClient.ts src/data/errors.ts src/data/errors.test.ts src/test/fakeSupabase.ts
git commit -m "feat(data): client Supabase paresseux, erreurs traduites et faux client de test"
```

---

### Task 8: `authRepo`

**Files:**
- Create: `src/data/authRepo.ts`
- Test: `src/data/authRepo.test.ts`

- [ ] **Step 1: Écrire le test qui échoue — `src/data/authRepo.test.ts`**

```ts
import { describe, expect, it, vi } from 'vitest';
import { createAuthRepo } from './authRepo';
import { DataError, NOT_ALLOWED_ERROR } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

function setup() {
  const unsubscribe = vi.fn();
  const auth = {
    signInWithPassword: vi.fn().mockResolvedValue({ data: { session: {} }, error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { session: {} }, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
    updateUser: vi.fn().mockResolvedValue({ data: { user: {} }, error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe } } }),
  };
  const repo = createAuthRepo({ auth } as unknown as AppSupabaseClient);
  return { auth, repo, unsubscribe };
}

describe('authRepo', () => {
  it('se connecte avec un email normalisé', async () => {
    const { auth, repo } = setup();
    await repo.signIn({ email: '  Theo@Exemple.FR ', password: 'secret123' });
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'theo@exemple.fr',
      password: 'secret123',
    });
  });
  it('traduit une erreur de connexion en DataError', async () => {
    const { auth, repo } = setup();
    auth.signInWithPassword.mockResolvedValueOnce({
      data: { session: null },
      error: { code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' },
    });
    await expect(repo.signIn({ email: 'a@b.fr', password: 'x' })).rejects.toEqual(
      new DataError('Email ou mot de passe incorrect.'),
    );
  });
  it('inscrit avec le consentement et le prénom dans les métadonnées', async () => {
    const { auth, repo } = setup();
    await repo.signUp({ email: 'Theo@exemple.fr', password: 'secret123', displayName: ' Théo ' });
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'theo@exemple.fr',
      password: 'secret123',
      options: { data: { consent: true, display_name: 'Théo' } },
    });
  });
  it('signale un email non autorisé', async () => {
    const { auth, repo } = setup();
    auth.signUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { code: 'unexpected_failure', status: 500, message: 'Database error saving new user' },
    });
    await expect(
      repo.signUp({ email: 'x@y.fr', password: 'secret123', displayName: '' }),
    ).rejects.toEqual(new DataError(NOT_ALLOWED_ERROR));
  });
  it('signale une inscription sans session (confirmation d’email active)', async () => {
    const { auth, repo } = setup();
    auth.signUp.mockResolvedValueOnce({ data: { user: {}, session: null }, error: null });
    await expect(
      repo.signUp({ email: 'x@y.fr', password: 'secret123', displayName: '' }),
    ).rejects.toThrow(/confirmation par email/);
  });
  it('se déconnecte', async () => {
    const { auth, repo } = setup();
    await repo.signOut();
    expect(auth.signOut).toHaveBeenCalled();
  });
  it('propage une erreur de déconnexion', async () => {
    const { auth, repo } = setup();
    auth.signOut.mockResolvedValueOnce({ error: { name: 'AuthRetryableFetchError' } });
    await expect(repo.signOut()).rejects.toThrow('Connexion impossible. Vérifie ton réseau.');
  });
  it('demande un email de réinitialisation avec l’URL de retour', async () => {
    const { auth, repo } = setup();
    await repo.requestPasswordReset(' Theo@exemple.fr', 'http://localhost:5173/');
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('theo@exemple.fr', {
      redirectTo: 'http://localhost:5173/',
    });
  });
  it('propage une erreur de réinitialisation', async () => {
    const { auth, repo } = setup();
    auth.resetPasswordForEmail.mockResolvedValueOnce({ data: null, error: { status: 429 } });
    await expect(repo.requestPasswordReset('a@b.fr', 'http://x/')).rejects.toThrow(
      /Trop de tentatives/,
    );
  });
  it('change le mot de passe', async () => {
    const { auth, repo } = setup();
    await repo.updatePassword('nouveau123');
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nouveau123' });
  });
  it('propage une erreur de changement de mot de passe', async () => {
    const { auth, repo } = setup();
    auth.updateUser.mockResolvedValueOnce({ data: { user: null }, error: { code: 'same_password' } });
    await expect(repo.updatePassword('x')).rejects.toThrow(/différent/);
  });
  it('s’abonne aux changements de session et renvoie la désinscription', () => {
    const { auth, repo, unsubscribe } = setup();
    const listener = vi.fn();
    const stop = repo.onAuthChange(listener);
    expect(auth.onAuthStateChange).toHaveBeenCalledWith(listener);
    stop();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2: Lancer le test pour vérifier qu'il échoue**

Run: `npx vitest run src/data/authRepo.test.ts`
Expected: FAIL (`Failed to resolve import "./authRepo"`).

- [ ] **Step 3: Implémenter `src/data/authRepo.ts`**

```ts
import type { AuthChangeEvent, Session } from '@supabase/supabase-js';
import { authErrorMessage, DataError, type AuthErrorLike } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

export interface Credentials {
  email: string;
  password: string;
}

export interface SignUpInput extends Credentials {
  displayName: string;
}

export type AuthListener = (event: AuthChangeEvent, session: Session | null) => void;

const NO_SESSION_AFTER_SIGNUP =
  'Ton compte est créé, mais la confirmation par email est active : ouvre le lien reçu, puis connecte-toi.';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function fail(error: AuthErrorLike): never {
  throw new DataError(authErrorMessage(error), { cause: error });
}

export function createAuthRepo(client: AppSupabaseClient) {
  return {
    /** Les écouteurs ne doivent pas rappeler Supabase de façon synchrone (verrou interne). */
    onAuthChange(listener: AuthListener): () => void {
      const { data } = client.auth.onAuthStateChange(listener);
      return () => data.subscription.unsubscribe();
    },

    async signIn({ email, password }: Credentials): Promise<void> {
      const { error } = await client.auth.signInWithPassword({
        email: normalizeEmail(email),
        password,
      });
      if (error) fail(error);
    },

    /** Le consentement est exigé par le trigger `handle_new_user` : l'interface l'a déjà recueilli. */
    async signUp({ email, password, displayName }: SignUpInput): Promise<void> {
      const { data, error } = await client.auth.signUp({
        email: normalizeEmail(email),
        password,
        options: { data: { consent: true, display_name: displayName.trim() } },
      });
      if (error) fail(error);
      if (!data.session) throw new DataError(NO_SESSION_AFTER_SIGNUP);
    },

    async signOut(): Promise<void> {
      const { error } = await client.auth.signOut();
      if (error) fail(error);
    },

    async requestPasswordReset(email: string, redirectTo: string): Promise<void> {
      const { error } = await client.auth.resetPasswordForEmail(normalizeEmail(email), {
        redirectTo,
      });
      if (error) fail(error);
    },

    async updatePassword(password: string): Promise<void> {
      const { error } = await client.auth.updateUser({ password });
      if (error) fail(error);
    },
  };
}

export type AuthRepo = ReturnType<typeof createAuthRepo>;
```

- [ ] **Step 4: Vérifier**

Run: `npx vitest run src/data/authRepo.test.ts && npm run lint && npm run typecheck`
Expected: 12 tests PASS ; lint et typecheck sans erreur.

- [ ] **Step 5: Commit**

```bash
git add src/data/authRepo.ts src/data/authRepo.test.ts
git commit -m "feat(data): authRepo (connexion, inscription, réinitialisation, session)"
```

---

### Task 9: `profileRepo`, `goalsRepo` et `getRepos`

**Files:**
- Create: `src/data/profileRepo.ts`, `src/data/goalsRepo.ts`, `src/data/repos.ts`
- Test: `src/data/profileRepo.test.ts`, `src/data/goalsRepo.test.ts`

- [ ] **Step 1: Écrire le test qui échoue — `src/data/profileRepo.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createProfileRepo, toProfile } from './profileRepo';

const ROW = {
  user_id: 'u1',
  display_name: 'Théo',
  tolerance_kcal_pct: 10,
  tolerance_macro_pct: 15,
  extra_nutrients: ['fiber', 'salt'],
  consented_at: '2026-12-08T10:00:00+00:00',
  created_at: '2026-12-08T10:00:00+00:00',
};

describe('toProfile', () => {
  it('convertit une ligne en profil du domaine', () => {
    expect(toProfile(ROW)).toEqual({
      userId: 'u1',
      displayName: 'Théo',
      tolerances: { kcalPct: 10, macroPct: 15 },
      extraNutrients: ['fiber', 'salt'],
      consentedAt: '2026-12-08T10:00:00+00:00',
    });
  });
  it('ignore un nutriment supplémentaire inconnu', () => {
    expect(toProfile({ ...ROW, extra_nutrients: ['fiber', 'vitamine_c'] }).extraNutrients).toEqual([
      'fiber',
    ]);
  });
});

describe('profileRepo.get', () => {
  it('lit le profil de l’utilisateur connecté', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client, from } = fakeTableClient(query);
    const profile = await createProfileRepo(client).get();
    expect(from).toHaveBeenCalledWith('profiles');
    expect(query.calls).toEqual([
      ['select', ['*']],
      ['single', []],
    ]);
    expect(profile.displayName).toBe('Théo');
  });
  it('lève une DataError si la lecture échoue', async () => {
    const { client } = fakeTableClient(
      fakeQuery({ data: null, error: { message: 'JWT expired' } }),
    );
    await expect(createProfileRepo(client).get()).rejects.toBeInstanceOf(DataError);
  });
});
```

- [ ] **Step 2: Écrire le test qui échoue — `src/data/goalsRepo.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createGoalsRepo, toGoal } from './goalsRepo';

const ROW = {
  id: 'g1',
  user_id: 'u1',
  effective_from: '2026-12-08',
  kcal: 1650,
  protein: 100,
  fat: 55,
  carbs: 180,
  fiber: 30,
  sugars: null,
  salt: null,
  sat_fat: null,
  created_at: '2026-12-08T10:00:00+00:00',
};

describe('toGoal', () => {
  it('convertit une ligne en objectif du domaine', () => {
    expect(toGoal(ROW)).toEqual({
      effectiveFrom: '2026-12-08',
      values: {
        kcal: 1650,
        protein: 100,
        fat: 55,
        carbs: 180,
        fiber: 30,
        sugars: null,
        salt: null,
        sat_fat: null,
      },
    });
  });
  it('refuse une date d’effet invalide', () => {
    expect(() => toGoal({ ...ROW, effective_from: '2026-02-30' })).toThrow(DataError);
  });
});

describe('goalsRepo.list', () => {
  it('liste les objectifs par date d’effet croissante', async () => {
    const query = fakeQuery({ data: [ROW], error: null });
    const { client, from } = fakeTableClient(query);
    const goals = await createGoalsRepo(client).list();
    expect(from).toHaveBeenCalledWith('goals');
    expect(query.calls).toEqual([
      ['select', ['*']],
      ['order', ['effective_from']],
    ]);
    expect(goals).toHaveLength(1);
    expect(goals[0].values.kcal).toBe(1650);
  });
  it('lève une DataError si la lecture échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createGoalsRepo(client).list()).rejects.toBeInstanceOf(DataError);
  });
});

describe('goalsRepo.save', () => {
  it('enregistre l’objectif du jour (arrondi) en remplaçant celui de la même date', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client } = fakeTableClient(query);
    const saved = await createGoalsRepo(client).save('2026-12-08', {
      kcal: 1650.4,
      protein: 100.04,
      fat: 55,
      carbs: 180,
      fiber: 30,
    });
    expect(query.calls).toEqual([
      [
        'upsert',
        [
          {
            effective_from: '2026-12-08',
            kcal: 1650,
            protein: 100,
            fat: 55,
            carbs: 180,
            fiber: 30,
            sugars: null,
            salt: null,
            sat_fat: null,
          },
          { onConflict: 'user_id,effective_from' },
        ],
      ],
      ['select', []],
      ['single', []],
    ]);
    expect(saved.effectiveFrom).toBe('2026-12-08');
  });
  it('refuse une date invalide sans appeler Supabase', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client, from } = fakeTableClient(query);
    await expect(
      createGoalsRepo(client).save('08/12/2026', { kcal: 1, protein: 1, fat: 1, carbs: 1 }),
    ).rejects.toBeInstanceOf(RangeError);
    expect(from).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 3: Lancer les tests pour vérifier qu'ils échouent**

Run: `npx vitest run src/data/profileRepo.test.ts src/data/goalsRepo.test.ts`
Expected: FAIL (imports introuvables).

- [ ] **Step 4: Implémenter `src/data/profileRepo.ts`**

```ts
import type { Tolerances } from '../domain/dayStatus';
import { EXTRA_NUTRIENTS, type ExtraNutrient } from '../domain/nutrients';
import type { Database } from './database.types';
import { unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type ProfileRow = Database['public']['Tables']['profiles']['Row'];

export interface Profile {
  userId: string;
  displayName: string | null;
  tolerances: Tolerances;
  extraNutrients: ExtraNutrient[];
  consentedAt: string;
}

function isExtraNutrient(value: string): value is ExtraNutrient {
  return (EXTRA_NUTRIENTS as readonly string[]).includes(value);
}

export function toProfile(row: ProfileRow): Profile {
  return {
    userId: row.user_id,
    displayName: row.display_name,
    tolerances: { kcalPct: row.tolerance_kcal_pct, macroPct: row.tolerance_macro_pct },
    extraNutrients: row.extra_nutrients.filter(isExtraNutrient),
    consentedAt: row.consented_at,
  };
}

export function createProfileRepo(client: AppSupabaseClient) {
  return {
    /** La RLS ne laisse voir que le profil de l'utilisateur connecté. */
    async get(): Promise<Profile> {
      return toProfile(unwrap(await client.from('profiles').select('*').single()));
    },
  };
}

export type ProfileRepo = ReturnType<typeof createProfileRepo>;
```

- [ ] **Step 5: Implémenter `src/data/goalsRepo.ts`**

```ts
import type { Goal } from '../domain/goals';
import { roundNutrient, type ExtraNutrient, type Nutrients } from '../domain/nutrients';
import { isIsoDate, type IsoDate } from '../domain/period';
import type { Database } from './database.types';
import { DataError, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type GoalRow = Database['public']['Tables']['goals']['Row'];

export function toGoal(row: GoalRow): Goal {
  if (!isIsoDate(row.effective_from)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`effective_from invalide : « ${row.effective_from} »`),
    });
  }
  return {
    effectiveFrom: row.effective_from,
    values: {
      kcal: row.kcal,
      protein: row.protein,
      fat: row.fat,
      carbs: row.carbs,
      fiber: row.fiber,
      sugars: row.sugars,
      salt: row.salt,
      sat_fat: row.sat_fat,
    },
  };
}

function extra(key: ExtraNutrient, values: Nutrients): number | null {
  const value = values[key];
  return value == null ? null : roundNutrient(key, value);
}

export function createGoalsRepo(client: AppSupabaseClient) {
  return {
    async list(): Promise<Goal[]> {
      const rows = unwrap(await client.from('goals').select('*').order('effective_from'));
      return rows.map(toGoal);
    },

    /** Crée l'objectif à cette date d'effet, ou remplace celui qui existe déjà à cette date. */
    async save(effectiveFrom: IsoDate, values: Nutrients): Promise<Goal> {
      if (!isIsoDate(effectiveFrom)) {
        throw new RangeError(`Date d'effet invalide : « ${effectiveFrom} »`);
      }
      const row = unwrap(
        await client
          .from('goals')
          .upsert(
            {
              effective_from: effectiveFrom,
              kcal: roundNutrient('kcal', values.kcal),
              protein: roundNutrient('protein', values.protein),
              fat: roundNutrient('fat', values.fat),
              carbs: roundNutrient('carbs', values.carbs),
              fiber: extra('fiber', values),
              sugars: extra('sugars', values),
              salt: extra('salt', values),
              sat_fat: extra('sat_fat', values),
            },
            { onConflict: 'user_id,effective_from' },
          )
          .select()
          .single(),
      );
      return toGoal(row);
    },
  };
}

export type GoalsRepo = ReturnType<typeof createGoalsRepo>;
```

- [ ] **Step 6: Implémenter `src/data/repos.ts`**

```ts
import { createAuthRepo, type AuthRepo } from './authRepo';
import { createGoalsRepo, type GoalsRepo } from './goalsRepo';
import { createProfileRepo, type ProfileRepo } from './profileRepo';
import { getSupabase } from './supabaseClient';

export interface Repos {
  auth: AuthRepo;
  profile: ProfileRepo;
  goals: GoalsRepo;
}

let repos: Repos | null = null;

/** Repositories branchés sur le client réel. Dans les tests, ce module est remplacé par vi.mock. */
export function getRepos(): Repos {
  if (!repos) {
    const client = getSupabase();
    repos = {
      auth: createAuthRepo(client),
      profile: createProfileRepo(client),
      goals: createGoalsRepo(client),
    };
  }
  return repos;
}
```

- [ ] **Step 7: Vérifier**

Run: `npx vitest run src/data && npm run lint && npm run typecheck`
Expected: tous les tests de `src/data` PASS, dont 4 tests `profileRepo` et 6 tests `goalsRepo` ; lint et typecheck sans erreur.

- [ ] **Step 8: Commit**

```bash
git add src/data/profileRepo.ts src/data/profileRepo.test.ts src/data/goalsRepo.ts src/data/goalsRepo.test.ts src/data/repos.ts
git commit -m "feat(data): repositories du profil et des objectifs, dates validées"
```

---

### Task 10: Hooks TanStack Query et `AuthProvider`

**Files:**
- Create: `src/data/queries.ts`, `src/features/auth/AuthProvider.tsx`
- Test: `src/data/queries.test.tsx`, `src/features/auth/AuthProvider.test.tsx`

- [ ] **Step 1: Écrire le test qui échoue — `src/data/queries.test.tsx`**

```tsx
import { QueryClientProvider } from '@tanstack/react-query';
import { act, renderHook, waitFor } from '@testing-library/react';
import type { ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Goal } from '../domain/goals';
import { createQueryClient, queryKeys, useGoals, useProfile, useSaveGoal } from './queries';

const repos = vi.hoisted(() => ({
  profile: { get: vi.fn() },
  goals: { list: vi.fn(), save: vi.fn() },
}));
vi.mock('./repos', () => ({ getRepos: () => repos }));

const GOAL_A: Goal = {
  effectiveFrom: '2026-12-01',
  values: { kcal: 1700, protein: 100, fat: 55, carbs: 190 },
};
const GOAL_B: Goal = {
  effectiveFrom: '2026-12-08',
  values: { kcal: 1650, protein: 100, fat: 55, carbs: 180 },
};

function wrapperFor(client = createQueryClient()) {
  const wrapper = ({ children }: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{children}</QueryClientProvider>
  );
  return { client, wrapper };
}

beforeEach(() => vi.clearAllMocks());

describe('queries', () => {
  it('useGoals lit les objectifs', async () => {
    repos.goals.list.mockResolvedValue([GOAL_A]);
    const { wrapper } = wrapperFor();
    const { result } = renderHook(() => useGoals(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual([GOAL_A]));
  });
  it('useProfile lit le profil', async () => {
    repos.profile.get.mockResolvedValue({ displayName: 'Théo' });
    const { wrapper } = wrapperFor();
    const { result } = renderHook(() => useProfile(), { wrapper });
    await waitFor(() => expect(result.current.data).toEqual({ displayName: 'Théo' }));
  });
  it('useSaveGoal ajoute l’objectif enregistré au cache, trié par date', async () => {
    repos.goals.save.mockResolvedValue(GOAL_A);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.goals, [GOAL_B]);
    const { result } = renderHook(() => useSaveGoal(), { wrapper });
    await act(() =>
      result.current.mutateAsync({ effectiveFrom: GOAL_A.effectiveFrom, values: GOAL_A.values }),
    );
    expect(repos.goals.save).toHaveBeenCalledWith(GOAL_A.effectiveFrom, GOAL_A.values);
    expect(client.getQueryData(queryKeys.goals)).toEqual([GOAL_A, GOAL_B]);
  });
  it('useSaveGoal remplace l’objectif de la même date', async () => {
    const updated: Goal = { ...GOAL_B, values: { ...GOAL_B.values, kcal: 1600 } };
    repos.goals.save.mockResolvedValue(updated);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.goals, [GOAL_B]);
    const { result } = renderHook(() => useSaveGoal(), { wrapper });
    await act(() =>
      result.current.mutateAsync({ effectiveFrom: updated.effectiveFrom, values: updated.values }),
    );
    expect(client.getQueryData(queryKeys.goals)).toEqual([updated]);
  });
});
```

- [ ] **Step 2: Implémenter `src/data/queries.ts`**

```ts
import { QueryClient, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import type { Goal } from '../domain/goals';
import type { Nutrients } from '../domain/nutrients';
import type { IsoDate } from '../domain/period';
import { getRepos } from './repos';

/** Le cache est vidé à la déconnexion (AuthProvider) : les clés n'ont pas besoin de l'id utilisateur. */
export const queryKeys = {
  profile: ['profile'] as const,
  goals: ['goals'] as const,
};

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
      mutations: { retry: 0 },
    },
  });
}

export function useProfile() {
  return useQuery({ queryKey: queryKeys.profile, queryFn: () => getRepos().profile.get() });
}

export function useGoals() {
  return useQuery({ queryKey: queryKeys.goals, queryFn: () => getRepos().goals.list() });
}

export interface SaveGoalInput {
  effectiveFrom: IsoDate;
  values: Nutrients;
}

function byEffectiveFrom(a: Goal, b: Goal): number {
  return a.effectiveFrom.localeCompare(b.effectiveFrom);
}

export function useSaveGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ effectiveFrom, values }: SaveGoalInput) =>
      getRepos().goals.save(effectiveFrom, values),
    onSuccess: (saved) => {
      // Mise à jour immédiate : la garde « objectifs requis » voit le nouvel objectif sans attendre.
      queryClient.setQueryData<Goal[]>(queryKeys.goals, (old = []) =>
        [...old.filter((goal) => goal.effectiveFrom !== saved.effectiveFrom), saved].sort(
          byEffectiveFrom,
        ),
      );
      return queryClient.invalidateQueries({ queryKey: queryKeys.goals });
    },
  });
}
```

- [ ] **Step 3: Écrire le test qui échoue — `src/features/auth/AuthProvider.test.tsx`**

```tsx
import type { Session } from '@supabase/supabase-js';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthListener } from '../../data/authRepo';
import { createQueryClient } from '../../data/queries';
import { AuthProvider, useAuth } from './AuthProvider';

const listeners = vi.hoisted(() => ({ current: null as AuthListener | null }));
const unsubscribe = vi.hoisted(() => vi.fn());
vi.mock('../../data/repos', () => ({
  getRepos: () => ({
    auth: {
      onAuthChange: (listener: AuthListener) => {
        listeners.current = listener;
        return unsubscribe;
      },
    },
  }),
}));

const SESSION = { user: { id: 'u1' } } as Session;

function Probe() {
  const { session, loading, recovering, endRecovery } = useAuth();
  return (
    <div>
      <p>{loading ? 'chargement' : session ? `connecté:${session.user.id}` : 'anonyme'}</p>
      <p>{recovering ? 'récupération' : 'normal'}</p>
      <button onClick={endRecovery}>fin</button>
    </div>
  );
}

function renderProvider(client = createQueryClient()) {
  const view = render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { client, ...view };
}

beforeEach(() => {
  listeners.current = null;
  unsubscribe.mockClear();
  window.history.replaceState(null, '', '/');
});

describe('AuthProvider', () => {
  it('reste en chargement jusqu’au premier événement', () => {
    renderProvider();
    expect(screen.getByText('chargement')).toBeInTheDocument();
    act(() => listeners.current?.('INITIAL_SESSION', null));
    expect(screen.getByText('anonyme')).toBeInTheDocument();
  });
  it('suit la session', () => {
    renderProvider();
    act(() => listeners.current?.('SIGNED_IN', SESSION));
    expect(screen.getByText('connecté:u1')).toBeInTheDocument();
  });
  it('passe en mode récupération sur PASSWORD_RECOVERY et retire le code de l’URL', () => {
    window.history.replaceState(null, '', '/?code=abc#/');
    renderProvider();
    act(() => listeners.current?.('PASSWORD_RECOVERY', SESSION));
    expect(screen.getByText('récupération')).toBeInTheDocument();
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#/');
    act(() => screen.getByRole('button', { name: 'fin' }).click());
    expect(screen.getByText('normal')).toBeInTheDocument();
  });
  it('vide le cache des requêtes à la déconnexion', () => {
    const { client } = renderProvider();
    client.setQueryData(['goals'], [1]);
    act(() => listeners.current?.('SIGNED_OUT', null));
    expect(client.getQueryData(['goals'])).toBeUndefined();
  });
  it('se désabonne au démontage', () => {
    const { unmount } = renderProvider();
    unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });
  it('refuse useAuth hors du provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/AuthProvider/);
    spy.mockRestore();
  });
});
```

- [ ] **Step 4: Lancer les tests pour vérifier qu'ils échouent**

Run: `npx vitest run src/data/queries.test.tsx src/features/auth/AuthProvider.test.tsx`
Expected: `queries` PASS ; `AuthProvider` FAIL (`Failed to resolve import "./AuthProvider"`).

- [ ] **Step 5: Implémenter `src/features/auth/AuthProvider.tsx`**

```tsx
import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getRepos } from '../../data/repos';

export interface AuthContextValue {
  session: Session | null;
  /** Vrai tant que supabase-js n'a pas fini de restaurer la session (ou d'échanger un code PKCE). */
  loading: boolean;
  /** Vrai après l'ouverture d'un lien « mot de passe oublié » : l'app doit demander un nouveau mot de passe. */
  recovering: boolean;
  endRecovery: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Retire `?code=` de l'URL une fois l'échange PKCE fait par supabase-js. */
function clearAuthCodeFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('code')) return;
  url.searchParams.delete('code');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);

  useEffect(
    () =>
      getRepos().auth.onAuthChange((event, nextSession) => {
        if (event === 'SIGNED_OUT') {
          queryClient.clear();
          setRecovering(false);
        }
        if (event === 'PASSWORD_RECOVERY') setRecovering(true);
        clearAuthCodeFromUrl();
        setSession(nextSession);
        setLoading(false);
      }),
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ session, loading, recovering, endRecovery: () => setRecovering(false) }),
    [session, loading, recovering],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans un AuthProvider.');
  return context;
}
```

- [ ] **Step 6: Vérifier**

Run: `npx vitest run src/data src/features && npm run lint && npm run typecheck`
Expected: PASS (dont 4 tests `queries` et 6 tests `AuthProvider`) ; lint et typecheck sans erreur.

- [ ] **Step 7: Commit**

```bash
git add src/data/queries.ts src/data/queries.test.tsx src/features/auth/AuthProvider.tsx src/features/auth/AuthProvider.test.tsx
git commit -m "feat(auth): hooks TanStack Query et AuthProvider (session, récupération, cache)"
```

---

### Task 11: Composants d'interface des formulaires

**Files:**
- Create: `src/ui/TextField.tsx`, `src/ui/Button.tsx`, `src/ui/FormAlert.tsx`, `src/ui/AuthLayout.tsx`, `src/ui/Splash.tsx`
- Test: `src/ui/TextField.test.tsx`, `src/ui/Button.test.tsx`

- [ ] **Step 1: Écrire les tests qui échouent**

`src/ui/TextField.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { TextField } from './TextField';

describe('TextField', () => {
  it('associe le libellé au champ', () => {
    render(<TextField label="Email" type="email" />);
    expect(screen.getByLabelText('Email')).toHaveAttribute('type', 'email');
  });
  it('décrit le champ par son aide', () => {
    render(<TextField label="Mot de passe" hint="8 caractères minimum" />);
    expect(screen.getByLabelText('Mot de passe')).toHaveAccessibleDescription(
      '8 caractères minimum',
    );
  });
  it('signale l’erreur, qui remplace l’aide', () => {
    render(<TextField label="Email" hint="aide" error="Adresse email invalide." />);
    const input = screen.getByLabelText('Email');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(input).toHaveAccessibleDescription('Adresse email invalide.');
    expect(screen.queryByText('aide')).not.toBeInTheDocument();
  });
});
```

`src/ui/Button.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('est un bouton simple par défaut', () => {
    render(<Button>Valider</Button>);
    expect(screen.getByRole('button', { name: 'Valider' })).toHaveAttribute('type', 'button');
  });
  it('se désactive et s’annonce occupé pendant le chargement', () => {
    render(
      <Button type="submit" loading>
        Valider
      </Button>,
    );
    const button = screen.getByRole('button', { name: 'Valider' });
    expect(button).toBeDisabled();
    expect(button).toHaveAttribute('aria-busy', 'true');
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier qu'ils échouent**

Run: `npx vitest run src/ui/TextField.test.tsx src/ui/Button.test.tsx`
Expected: FAIL (imports introuvables).

- [ ] **Step 3: Implémenter `src/ui/TextField.tsx`**

```tsx
import { useId, type InputHTMLAttributes, type Ref } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

/** Champ libellé, texte en 16 px (pas de zoom iOS) ; l'erreur remplace l'aide et décrit le champ. */
export function TextField({ label, hint, error, id, className, ref, ...input }: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={message ? messageId : undefined}
        className="h-12 w-full rounded-control border border-line bg-card px-3.5 text-base text-ink outline-none transition-colors duration-200 placeholder:text-mut focus-visible:border-brand-to focus-visible:ring-2 focus-visible:ring-brand-from/40 aria-invalid:border-status-bad"
        {...input}
      />
      {message && (
        <p
          id={messageId}
          className={
            error ? 'mt-1.5 text-sm font-semibold text-status-bad-ink' : 'mt-1.5 text-xs text-mut'
          }
        >
          {message}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Step 4: Implémenter `src/ui/Button.tsx`**

```tsx
import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost';
  loading?: boolean;
}

const VARIANTS = {
  primary: 'bg-linear-to-br from-cta-from to-cta-to text-on-cta shadow-card',
  ghost: 'border border-line bg-card text-ink',
} as const;

export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  type = 'button',
  className = '',
  children,
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-control px-5 font-head text-base font-bold transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to disabled:cursor-not-allowed disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      {...rest}
    >
      {loading && <Loader2 aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />}
      {children}
    </button>
  );
}
```

- [ ] **Step 5: Implémenter `src/ui/FormAlert.tsx`**

```tsx
import type { ReactNode } from 'react';

/** Message de formulaire : erreur (annoncée immédiatement) ou confirmation (annoncée poliment). */
export function FormAlert({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  const style =
    tone === 'error'
      ? 'bg-status-bad-bg text-status-bad-ink'
      : 'bg-status-ok-bg text-status-ok-ink';
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-control px-3.5 py-3 text-sm font-semibold ${style}`}
    >
      {children}
    </p>
  );
}
```

- [ ] **Step 6: Implémenter `src/ui/AuthLayout.tsx`**

```tsx
import type { ReactNode } from 'react';

/** Style des liens texte des écrans de compte. */
export const LINK_CLASS = 'font-semibold text-ink underline decoration-brand-to underline-offset-4';

interface AuthLayoutProps {
  title: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}

/** Mise en page des écrans hors application : marque, titre, carte et pied de page. */
export function AuthLayout({ title, subtitle, children, footer }: AuthLayoutProps) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center gap-6 px-5 pb-10 pt-[max(env(safe-area-inset-top),2.5rem)]">
      <div>
        <p className="font-head text-lg font-extrabold tracking-tight">
          <span className="text-brand-to">Nutri</span>Suivi
        </p>
        <h1 className="mt-6 font-head text-3xl font-extrabold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-mut">{subtitle}</p>}
      </div>
      <div className="rounded-card bg-card p-5 shadow-card">{children}</div>
      {footer && <div className="text-center text-sm text-mut">{footer}</div>}
    </main>
  );
}
```

- [ ] **Step 7: Implémenter `src/ui/Splash.tsx`**

```tsx
import { Loader2 } from 'lucide-react';

/** Écran d'attente plein écran, annoncé aux lecteurs d'écran. */
export function Splash({ label = 'Chargement…' }: { label?: string }) {
  return (
    <div role="status" aria-live="polite" className="grid min-h-dvh place-items-center">
      <div className="flex flex-col items-center gap-3 text-mut">
        <Loader2 aria-hidden className="size-8 animate-spin text-brand-to motion-reduce:animate-none" />
        <span className="text-sm font-semibold">{label}</span>
      </div>
    </div>
  );
}
```

- [ ] **Step 8: Vérifier**

Run: `npx vitest run src/ui && npm run lint && npm run typecheck`
Expected: PASS (dont 3 tests `TextField` et 2 tests `Button`) ; lint et typecheck sans erreur.

- [ ] **Step 9: Commit**

```bash
git add src/ui/TextField.tsx src/ui/TextField.test.tsx src/ui/Button.tsx src/ui/Button.test.tsx src/ui/FormAlert.tsx src/ui/AuthLayout.tsx src/ui/Splash.tsx
git commit -m "feat(ui): champ, bouton, message de formulaire, mise en page d'accueil et écran d'attente"
```

---

### Task 12: Écran d'accueil, gardes, routes et `App`

**Files:**
- Move: `src/app/App.tsx` → `src/features/today/TodayPreview.tsx`, `src/app/App.test.tsx` → `src/features/today/TodayPreview.test.tsx`
- Create: `src/app/guards.tsx`, `src/app/routes.tsx`, `src/app/App.tsx`, `src/features/auth/LoginPage.tsx` (provisoire, complété en tâche 13), et des pages provisoires pour les autres routes
- Test: `src/app/guards.test.tsx`, `src/app/App.test.tsx`

Les routes référencent des pages créées aux tâches 13 à 15. Pour garder chaque commit compilable, cette tâche crée des **pages provisoires** (un simple titre), que les tâches suivantes remplacent intégralement.

- [ ] **Step 1: Déplacer l'aperçu**

```bash
mkdir -p src/features/today
git mv src/app/App.tsx src/features/today/TodayPreview.tsx
git mv src/app/App.test.tsx src/features/today/TodayPreview.test.tsx
```

- [ ] **Step 2: Adapter `src/features/today/TodayPreview.tsx`**

Remplacer le bloc d'imports par :

```tsx
import { LogOut } from 'lucide-react';
import { useProfile } from '../../data/queries';
import { getRepos } from '../../data/repos';
import { dayStatus } from '../../domain/dayStatus';
import { NUTRIENT_LABELS, sumNutrients, type Nutrients } from '../../domain/nutrients';
import { computePortion } from '../../domain/portion';
import { formatNumber, formatNutrient } from '../../ui/format';
import { NUTRIENT_COLORS } from '../../ui/nutrientColors';
import { Rings, type RingDatum } from '../../ui/Rings';
import { STATUS_STYLE } from '../../ui/status';
```

Remplacer `export function App() {` par :

```tsx
function signOut(): void {
  getRepos()
    .auth.signOut()
    .catch((error: unknown) => console.error(error));
}

export function TodayPreview() {
  const displayName = useProfile().data?.displayName;
```

Remplacer le bloc `<header>…</header>` par :

```tsx
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-semibold text-mut">
            {displayName ? `Bonjour ${displayName}` : 'Bonjour'}
          </p>
          <h1 className="font-head text-3xl font-extrabold tracking-tight">Aujourd’hui</h1>
        </div>
        <button
          type="button"
          aria-label="Se déconnecter"
          onClick={signOut}
          className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-control border border-line bg-card text-mut transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
        >
          <LogOut aria-hidden className="size-5" />
        </button>
      </header>
```

Les deux `<section>` restent inchangées.

- [ ] **Step 3: Remplacer `src/features/today/TodayPreview.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { TodayPreview } from './TodayPreview';

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  profile: { data: { displayName: 'Théo' } as { displayName: string | null } | undefined },
}));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth: { signOut: mocks.signOut } }) }));
vi.mock('../../data/queries', () => ({ useProfile: () => mocks.profile }));

beforeEach(() => {
  mocks.signOut.mockReset().mockResolvedValue(undefined);
  mocks.profile = { data: { displayName: 'Théo' } };
});

describe('TodayPreview', () => {
  it('affiche l’écran Aujourd’hui avec les anneaux calculés par le domaine', () => {
    render(<TodayPreview />);
    expect(screen.getByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    // 60 g de flocons (220 kcal) + déjeuner (618 kcal) = 838 kcal
    expect(
      screen.getByRole('img', { name: /^Énergie : 838 sur 1[\s\u202f]650 kcal/ }),
    ).toBeInTheDocument();
    expect(screen.getByText('812')).toBeInTheDocument(); // kcal restantes
    expect(screen.getByText(/En cours/)).toBeInTheDocument();
  });
  it('affiche une tuile par macro', () => {
    render(<TodayPreview />);
    for (const label of ['Protéines', 'Lipides', 'Glucides']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
  it('salue par le prénom, ou sobrement sans prénom', () => {
    const { unmount } = render(<TodayPreview />);
    expect(screen.getByText('Bonjour Théo')).toBeInTheDocument();
    unmount();
    mocks.profile = { data: { displayName: null } };
    render(<TodayPreview />);
    expect(screen.getByText('Bonjour')).toBeInTheDocument();
  });
  it('déconnecte au clic', async () => {
    render(<TodayPreview />);
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(mocks.signOut).toHaveBeenCalled();
  });
});
```

- [ ] **Step 4: Créer les pages provisoires**

Chacun de ces fichiers sera **remplacé intégralement** aux tâches 13 à 15.

`src/features/auth/LoginPage.tsx` :

```tsx
export function LoginPage() {
  return <h1>Connexion</h1>;
}
```

`src/features/auth/SignupPage.tsx` :

```tsx
export function SignupPage() {
  return <h1>Créer un compte</h1>;
}
```

`src/features/auth/ForgotPasswordPage.tsx` :

```tsx
export function ForgotPasswordPage() {
  return <h1>Mot de passe oublié</h1>;
}
```

`src/features/auth/NewPasswordPage.tsx` :

```tsx
export function NewPasswordPage() {
  return <h1>Nouveau mot de passe</h1>;
}
```

`src/features/onboarding/OnboardingPage.tsx` :

```tsx
export function OnboardingPage() {
  return <h1>Tes objectifs</h1>;
}
```

`src/features/privacy/PrivacyPage.tsx` :

```tsx
export function PrivacyPage() {
  return <h1>Confidentialité</h1>;
}
```

- [ ] **Step 5: Écrire le test qui échoue — `src/app/guards.test.tsx`**

```tsx
import type { Session } from '@supabase/supabase-js';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { GuestOnly, RecoveryRedirect, RequireAuth, RequireGoals } from './guards';

const state = vi.hoisted(() => ({
  auth: { session: null as unknown, loading: false, recovering: false, endRecovery: () => {} },
  goals: { isPending: false, isError: false, data: [] as unknown[], error: null, refetch: () => {} },
}));
vi.mock('../features/auth/AuthProvider', () => ({ useAuth: () => state.auth }));
vi.mock('../data/queries', () => ({ useGoals: () => state.goals }));

const SESSION = { user: { id: 'u1' } } as Session;

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RecoveryRedirect />}>
          <Route element={<GuestOnly />}>
            <Route path="/connexion" element={<p>page connexion</p>} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route path="/nouveau-mot-de-passe" element={<p>page nouveau mot de passe</p>} />
            <Route path="/bienvenue" element={<p>page bienvenue</p>} />
            <Route element={<RequireGoals />}>
              <Route path="/" element={<p>page accueil</p>} />
              <Route path="/historique" element={<p>page historique</p>} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  state.auth = { session: null, loading: false, recovering: false, endRecovery: () => {} };
  state.goals = { isPending: false, isError: false, data: [], error: null, refetch: () => {} };
});

describe('gardes de navigation', () => {
  it('affiche l’écran d’attente pendant la restauration de la session', () => {
    state.auth.loading = true;
    renderAt('/');
    expect(screen.getByRole('status')).toHaveTextContent('Chargement');
  });
  it('renvoie vers la connexion sans session', () => {
    renderAt('/');
    expect(screen.getByText('page connexion')).toBeInTheDocument();
  });
  it('mémorise la page demandée en renvoyant vers la connexion', () => {
    function FromProbe() {
      const from = (useLocation().state as { from?: { pathname: string } } | null)?.from;
      return <p>depuis {from?.pathname}</p>;
    }
    render(
      <MemoryRouter initialEntries={['/historique']}>
        <Routes>
          <Route path="/connexion" element={<FromProbe />} />
          <Route element={<RequireAuth />}>
            <Route path="/historique" element={<p>page historique</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('depuis /historique')).toBeInTheDocument();
  });
  it('ramène à la page mémorisée une fois connecté', () => {
    state.auth.session = SESSION;
    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/connexion', state: { from: { pathname: '/historique' } } }]}
      >
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/connexion" element={<p>page connexion</p>} />
          </Route>
          <Route path="/historique" element={<p>page historique</p>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('page historique')).toBeInTheDocument();
  });
  it('envoie un utilisateur connecté sans objectif vers le premier lancement', () => {
    state.auth.session = SESSION;
    renderAt('/');
    expect(screen.getByText('page bienvenue')).toBeInTheDocument();
  });
  it('affiche l’accueil quand des objectifs existent', () => {
    state.auth.session = SESSION;
    state.goals.data = [{}];
    renderAt('/');
    expect(screen.getByText('page accueil')).toBeInTheDocument();
  });
  it('attend les objectifs avant de décider', () => {
    state.auth.session = SESSION;
    state.goals.isPending = true;
    renderAt('/');
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
  it('propose de réessayer si les objectifs ne se chargent pas', () => {
    state.auth.session = SESSION;
    state.goals.isError = true;
    renderAt('/');
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger tes objectifs');
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });
  it('écarte un utilisateur connecté des pages invités', () => {
    state.auth.session = SESSION;
    state.goals.data = [{}];
    renderAt('/connexion');
    expect(screen.getByText('page accueil')).toBeInTheDocument();
  });
  it('impose le nouveau mot de passe en mode récupération', () => {
    state.auth.session = SESSION;
    state.auth.recovering = true;
    state.goals.data = [{}];
    renderAt('/');
    expect(screen.getByText('page nouveau mot de passe')).toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Implémenter `src/app/guards.tsx`**

```tsx
import { Navigate, Outlet, useLocation, type Location } from 'react-router';
import { userMessage } from '../data/errors';
import { useGoals } from '../data/queries';
import { useAuth } from '../features/auth/AuthProvider';
import { Button } from '../ui/Button';
import { Splash } from '../ui/Splash';

const NEW_PASSWORD_PATH = '/nouveau-mot-de-passe';

/** Après un lien « mot de passe oublié », toute navigation mène au choix du nouveau mot de passe. */
export function RecoveryRedirect() {
  const { recovering } = useAuth();
  const { pathname } = useLocation();
  if (recovering && pathname !== NEW_PASSWORD_PATH) {
    return <Navigate to={NEW_PASSWORD_PATH} replace />;
  }
  return <Outlet />;
}

/** Pages réservées aux visiteurs non connectés : une fois connecté, retour à la page demandée. */
export function GuestOnly() {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (session) {
    const from = (location.state as { from?: Location } | null)?.from;
    return <Navigate to={from ?? '/'} replace />;
  }
  return <Outlet />;
}

export function RequireAuth() {
  const { session, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Splash />;
  if (!session) return <Navigate to="/connexion" replace state={{ from: location }} />;
  return <Outlet />;
}

/** L'app n'a de sens qu'avec des objectifs : sans objectif, on passe par le premier lancement. */
export function RequireGoals() {
  const goals = useGoals();
  if (goals.isPending) return <Splash />;
  if (goals.isError) {
    return (
      <div role="alert" className="grid min-h-dvh place-items-center px-5 text-center">
        <div>
          <p className="font-head text-xl font-bold">Impossible de charger tes objectifs.</p>
          <p className="mt-1 text-mut">{userMessage(goals.error)}</p>
          <Button className="mt-4" onClick={() => void goals.refetch()}>
            Réessayer
          </Button>
        </div>
      </div>
    );
  }
  if (goals.data.length === 0) return <Navigate to="/bienvenue" replace />;
  return <Outlet />;
}
```

- [ ] **Step 7: Implémenter `src/app/routes.tsx`**

```tsx
import { Navigate, Route, Routes } from 'react-router';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { NewPasswordPage } from '../features/auth/NewPasswordPage';
import { SignupPage } from '../features/auth/SignupPage';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { PrivacyPage } from '../features/privacy/PrivacyPage';
import { TodayPreview } from '../features/today/TodayPreview';
import { GuestOnly, RecoveryRedirect, RequireAuth, RequireGoals } from './guards';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<RecoveryRedirect />}>
        <Route element={<GuestOnly />}>
          <Route path="/connexion" element={<LoginPage />} />
          <Route path="/inscription" element={<SignupPage />} />
          <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
        </Route>
        <Route path="/confidentialite" element={<PrivacyPage />} />
        <Route element={<RequireAuth />}>
          <Route path="/nouveau-mot-de-passe" element={<NewPasswordPage />} />
          <Route path="/bienvenue" element={<OnboardingPage />} />
          <Route element={<RequireGoals />}>
            <Route path="/" element={<TodayPreview />} />
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Route>
    </Routes>
  );
}
```

- [ ] **Step 8: Écrire `src/app/App.tsx`**

```tsx
import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { HashRouter } from 'react-router';
import { createQueryClient } from '../data/queries';
import { AuthProvider } from '../features/auth/AuthProvider';
import { AppRoutes } from './routes';

export function App() {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <HashRouter>
          <AppRoutes />
        </HashRouter>
      </AuthProvider>
    </QueryClientProvider>
  );
}
```

- [ ] **Step 9: Écrire `src/app/App.test.tsx` (intégration)**

```tsx
import type { Session } from '@supabase/supabase-js';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthListener } from '../data/authRepo';
import { App } from './App';

const mocks = vi.hoisted(() => ({
  session: null as unknown,
  goals: [] as unknown[],
}));
vi.mock('../data/repos', () => ({
  getRepos: () => ({
    auth: {
      onAuthChange: (listener: AuthListener) => {
        listener('INITIAL_SESSION', mocks.session as Session | null);
        return () => {};
      },
      signOut: vi.fn(),
    },
    goals: { list: () => Promise.resolve(mocks.goals) },
    profile: { get: () => Promise.resolve({ displayName: 'Théo' }) },
  }),
}));

beforeEach(() => {
  window.location.hash = '';
  mocks.session = null;
  mocks.goals = [];
});

describe('App', () => {
  it('sans session, affiche la connexion', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });
  it('connecté sans objectif, affiche le premier lancement', async () => {
    mocks.session = { user: { id: 'u1' } };
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Tes objectifs' })).toBeInTheDocument();
  });
  it('connecté avec un objectif, affiche Aujourd’hui', async () => {
    mocks.session = { user: { id: 'u1' } };
    mocks.goals = [
      { effectiveFrom: '2026-12-08', values: { kcal: 1650, protein: 100, fat: 55, carbs: 180 } },
    ];
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(await screen.findByText('Bonjour Théo')).toBeInTheDocument();
  });
});
```

- [ ] **Step 10: Vérifier**

Run: `npm test && npm run lint && npm run typecheck && npm run build`
Expected: tous les tests PASS ; lint, typecheck et build sans erreur.

- [ ] **Step 11: Commit**

```bash
git add -A src
git commit -m "feat(app): routes en HashRouter, gardes d'authentification et d'objectifs, aperçu avec déconnexion"
```

---

### Task 13: Connexion, inscription et page Confidentialité

**Files:**
- Create: `src/features/auth/schemas.ts`
- Replace: `src/features/auth/LoginPage.tsx`, `src/features/auth/SignupPage.tsx`, `src/features/privacy/PrivacyPage.tsx`
- Test: `src/features/auth/schemas.test.ts`, `src/features/auth/LoginPage.test.tsx`, `src/features/auth/SignupPage.test.tsx`, `src/features/privacy/PrivacyPage.test.tsx`

- [ ] **Step 1: Écrire le test qui échoue — `src/features/auth/schemas.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { forgotSchema, loginSchema, newPasswordSchema, signupSchema } from './schemas';

function messages(result: { success: boolean; error?: { issues: { message: string }[] } }) {
  return result.error?.issues.map((issue) => issue.message) ?? [];
}

describe('schémas des formulaires de compte', () => {
  it('connexion : email nettoyé, champs obligatoires', () => {
    expect(loginSchema.parse({ email: '  a@b.fr ', password: 'x' })).toEqual({
      email: 'a@b.fr',
      password: 'x',
    });
    expect(messages(loginSchema.safeParse({ email: '', password: '' }))).toEqual([
      'Saisis ton email.',
      'Saisis ton mot de passe.',
    ]);
    expect(messages(loginSchema.safeParse({ email: 'pas-un-email', password: 'x' }))).toEqual([
      'Adresse email invalide.',
    ]);
  });
  it('inscription : mot de passe de 8 caractères et consentement obligatoire', () => {
    const valid = { displayName: ' Théo ', email: 'a@b.fr', password: '12345678', consent: true };
    expect(signupSchema.parse(valid).displayName).toBe('Théo');
    expect(messages(signupSchema.safeParse({ ...valid, password: '1234567' }))).toEqual([
      '8 caractères minimum.',
    ]);
    expect(messages(signupSchema.safeParse({ ...valid, consent: false }))).toEqual([
      'Ton consentement est nécessaire pour créer un compte.',
    ]);
    expect(messages(signupSchema.safeParse({ ...valid, displayName: 'x'.repeat(81) }))).toEqual([
      '80 caractères maximum.',
    ]);
  });
  it('nouveau mot de passe : confirmation identique', () => {
    expect(
      messages(newPasswordSchema.safeParse({ password: '12345678', confirm: '12345679' })),
    ).toEqual(['Les mots de passe ne correspondent pas.']);
    expect(newPasswordSchema.safeParse({ password: '12345678', confirm: '12345678' }).success).toBe(
      true,
    );
  });
  it('mot de passe oublié : email valide', () => {
    expect(forgotSchema.safeParse({ email: 'a@b.fr' }).success).toBe(true);
    expect(messages(forgotSchema.safeParse({ email: 'a@' }))).toEqual(['Adresse email invalide.']);
  });
});
```

- [ ] **Step 2: Lancer le test pour vérifier qu'il échoue**

Run: `npx vitest run src/features/auth/schemas.test.ts`
Expected: FAIL (`Failed to resolve import "./schemas"`).

- [ ] **Step 3: Implémenter `src/features/auth/schemas.ts`**

```ts
import { z } from 'zod';

const email = z
  .string()
  .trim()
  .min(1, 'Saisis ton email.')
  .pipe(z.email('Adresse email invalide.'));

const newPassword = z.string().min(8, '8 caractères minimum.').max(72, '72 caractères maximum.');

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Saisis ton mot de passe.'),
});

export const signupSchema = z.object({
  displayName: z.string().trim().max(80, '80 caractères maximum.'),
  email,
  password: newPassword,
  consent: z.boolean().refine((value) => value, 'Ton consentement est nécessaire pour créer un compte.'),
});

export const forgotSchema = z.object({ email });

export const newPasswordSchema = z
  .object({ password: newPassword, confirm: z.string() })
  .refine((values) => values.password === values.confirm, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirm'],
  });

export type LoginInput = z.input<typeof loginSchema>;
export type LoginOutput = z.output<typeof loginSchema>;
export type SignupInput = z.input<typeof signupSchema>;
export type SignupOutput = z.output<typeof signupSchema>;
export type ForgotInput = z.input<typeof forgotSchema>;
export type ForgotOutput = z.output<typeof forgotSchema>;
export type NewPasswordInput = z.input<typeof newPasswordSchema>;
export type NewPasswordOutput = z.output<typeof newPasswordSchema>;
```

Run: `npx vitest run src/features/auth/schemas.test.ts`
Expected: 4 tests PASS.

- [ ] **Step 4: Écrire le test qui échoue — `src/features/auth/LoginPage.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { LoginPage } from './LoginPage';

const auth = vi.hoisted(() => ({ signIn: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));

function renderPage() {
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
}

beforeEach(() => auth.signIn.mockReset().mockResolvedValue(undefined));

describe('LoginPage', () => {
  it('valide les champs avant d’appeler Supabase', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByText('Saisis ton email.')).toBeInTheDocument();
    expect(screen.getByText('Saisis ton mot de passe.')).toBeInTheDocument();
    expect(auth.signIn).not.toHaveBeenCalled();
  });
  it('se connecte avec les identifiants saisis', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(auth.signIn).toHaveBeenCalledWith({ email: 'theo@exemple.fr', password: 'secret123' });
  });
  it('affiche l’erreur traduite', async () => {
    auth.signIn.mockRejectedValueOnce(new DataError('Email ou mot de passe incorrect.'));
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'faux');
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email ou mot de passe incorrect.');
  });
  it('propose l’inscription et le mot de passe oublié', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute(
      'href',
      '/inscription',
    );
    expect(screen.getByRole('link', { name: 'Mot de passe oublié ?' })).toHaveAttribute(
      'href',
      '/mot-de-passe-oublie',
    );
  });
});
```

- [ ] **Step 5: Remplacer `src/features/auth/LoginPage.tsx`**

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout, LINK_CLASS } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { loginSchema, type LoginInput, type LoginOutput } from './schemas';

export function LoginPage() {
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginInput, unknown, LoginOutput>({
    resolver: zodResolver(loginSchema),
    defaultValues: { email: '', password: '' },
  });

  // En cas de succès, AuthProvider reçoit SIGNED_IN et la garde GuestOnly redirige.
  const onSubmit = handleSubmit(async (values) => {
    setFormError(null);
    try {
      await getRepos().auth.signIn(values);
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Connexion"
      subtitle="Content de te revoir."
      footer={
        <p>
          Pas encore de compte ?{' '}
          <Link to="/inscription" className={LINK_CLASS}>
            Créer un compte
          </Link>
        </p>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          error={errors.password?.message}
          {...register('password')}
        />
        <Link to="/mot-de-passe-oublie" className={`self-end text-sm ${LINK_CLASS}`}>
          Mot de passe oublié ?
        </Link>
        <Button type="submit" loading={isSubmitting}>
          Se connecter
        </Button>
      </form>
    </AuthLayout>
  );
}
```

- [ ] **Step 6: Écrire le test qui échoue — `src/features/auth/SignupPage.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError, NOT_ALLOWED_ERROR } from '../../data/errors';
import { SignupPage } from './SignupPage';

const auth = vi.hoisted(() => ({ signUp: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));

function renderPage() {
  render(
    <MemoryRouter>
      <SignupPage />
    </MemoryRouter>,
  );
}

async function fill({ consent = true } = {}) {
  await userEvent.type(screen.getByLabelText('Prénom (facultatif)'), 'Théo');
  await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
  await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123');
  if (consent) await userEvent.click(screen.getByRole('checkbox'));
  await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));
}

beforeEach(() => auth.signUp.mockReset().mockResolvedValue(undefined));

describe('SignupPage', () => {
  it('exige le consentement, case non précochée', async () => {
    renderPage();
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    await fill({ consent: false });
    expect(
      await screen.findByText('Ton consentement est nécessaire pour créer un compte.'),
    ).toBeInTheDocument();
    expect(auth.signUp).not.toHaveBeenCalled();
  });
  it('crée le compte avec le prénom', async () => {
    renderPage();
    await fill();
    expect(auth.signUp).toHaveBeenCalledWith({
      displayName: 'Théo',
      email: 'theo@exemple.fr',
      password: 'secret123',
    });
  });
  it('explique un email non autorisé', async () => {
    auth.signUp.mockRejectedValueOnce(new DataError(NOT_ALLOWED_ERROR));
    renderPage();
    await fill();
    expect(await screen.findByRole('alert')).toHaveTextContent('n’est pas autorisé');
  });
  it('relie le consentement à la page Confidentialité', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'En savoir plus' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
  });
});
```

- [ ] **Step 7: Remplacer `src/features/auth/SignupPage.tsx`**

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout, LINK_CLASS } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { signupSchema, type SignupInput, type SignupOutput } from './schemas';

export function SignupPage() {
  const consentErrorId = useId();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<SignupInput, unknown, SignupOutput>({
    resolver: zodResolver(signupSchema),
    defaultValues: { displayName: '', email: '', password: '', consent: false },
  });

  // Avec la confirmation d'email désactivée, l'inscription ouvre directement la session.
  const onSubmit = handleSubmit(async ({ displayName, email, password }) => {
    setFormError(null);
    try {
      await getRepos().auth.signUp({ displayName, email, password });
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Créer un compte"
      subtitle="Réservé aux emails autorisés par le propriétaire de l’app."
      footer={
        <p>
          Déjà un compte ?{' '}
          <Link to="/connexion" className={LINK_CLASS}>
            Se connecter
          </Link>
        </p>
      }
    >
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <TextField
          label="Prénom (facultatif)"
          autoComplete="given-name"
          error={errors.displayName?.message}
          {...register('displayName')}
        />
        <TextField
          label="Email"
          type="email"
          autoComplete="email"
          inputMode="email"
          autoCapitalize="none"
          error={errors.email?.message}
          {...register('email')}
        />
        <TextField
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          hint="8 caractères minimum"
          error={errors.password?.message}
          {...register('password')}
        />
        <div>
          <label className="flex min-h-11 cursor-pointer items-start gap-3 text-sm">
            <input
              type="checkbox"
              className="mt-0.5 size-5 shrink-0 accent-brand-to"
              aria-invalid={errors.consent ? true : undefined}
              aria-describedby={errors.consent ? consentErrorId : undefined}
              {...register('consent')}
            />
            <span>
              J’accepte que mes données nutritionnelles, qui sont des données de santé, soient
              conservées pour suivre mes objectifs.{' '}
              <Link to="/confidentialite" className={LINK_CLASS}>
                En savoir plus
              </Link>
            </span>
          </label>
          {errors.consent && (
            <p id={consentErrorId} className="mt-1 text-sm font-semibold text-status-bad-ink">
              {errors.consent.message}
            </p>
          )}
        </div>
        <Button type="submit" loading={isSubmitting}>
          Créer mon compte
        </Button>
      </form>
    </AuthLayout>
  );
}
```

- [ ] **Step 8: Écrire le test qui échoue — `src/features/privacy/PrivacyPage.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { PrivacyPage } from './PrivacyPage';

describe('PrivacyPage', () => {
  it('décrit les données, l’hébergement, la conservation et les droits', () => {
    render(
      <MemoryRouter>
        <PrivacyPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('heading', { name: 'Confidentialité' })).toBeInTheDocument();
    for (const section of [
      'Données conservées',
      'Pourquoi',
      'Où',
      'Combien de temps',
      'Tes droits',
    ]) {
      expect(screen.getByRole('heading', { name: section })).toBeInTheDocument();
    }
    expect(screen.getByText(/Supabase/)).toBeInTheDocument();
    expect(screen.getByText(/Paris/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour' })).toHaveAttribute('href', '/');
  });
});
```

- [ ] **Step 9: Remplacer `src/features/privacy/PrivacyPage.tsx`**

```tsx
import { Link } from 'react-router';
import { LINK_CLASS } from '../../ui/AuthLayout';

const SECTIONS = [
  {
    title: 'Données conservées',
    body: 'Ton email, ton prénom si tu le donnes, tes objectifs, tes aliments, tes repas et tes favoris, ainsi que la date de ton consentement. Ce sont des données de santé.',
  },
  {
    title: 'Pourquoi',
    body: 'Uniquement pour te montrer ta progression et tes bilans. Aucune publicité, aucun traceur, aucun partage avec d’autres personnes.',
  },
  {
    title: 'Où',
    body: 'Dans une base Supabase hébergée dans l’Union européenne (Paris). Chaque compte ne voit que ses propres données, ce que la base impose elle-même.',
  },
  {
    title: 'Combien de temps',
    body: 'Jusqu’à la suppression de ton compte. La suppression efface définitivement toutes tes données.',
  },
  {
    title: 'Tes droits',
    body: 'Tu peux à tout moment retirer ton consentement en supprimant ton compte, exporter toutes tes données ou les supprimer depuis Réglages › Compte, ou en écrivant au propriétaire de l’app.',
  },
] as const;

export function PrivacyPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-5 px-5 pb-10 pt-[max(env(safe-area-inset-top),2rem)]">
      <Link to="/" className={`self-start text-sm ${LINK_CLASS}`}>
        Retour
      </Link>
      <h1 className="font-head text-3xl font-extrabold tracking-tight">Confidentialité</h1>
      {SECTIONS.map(({ title, body }) => (
        <section key={title} className="rounded-card bg-card p-5 shadow-card">
          <h2 className="font-head text-lg font-bold">{title}</h2>
          <p className="mt-1.5 leading-relaxed text-mut">{body}</p>
        </section>
      ))}
    </main>
  );
}
```

- [ ] **Step 10: Vérifier**

Run: `npm test && npm run lint && npm run typecheck`
Expected: tous les tests PASS ; lint et typecheck sans erreur.

- [ ] **Step 11: Commit**

```bash
git add src/features/auth src/features/privacy
git commit -m "feat(auth): connexion, inscription avec consentement et page Confidentialité"
```

---

### Task 14: Mot de passe oublié et nouveau mot de passe

**Files:**
- Create: `src/features/auth/redirect.ts`
- Replace: `src/features/auth/ForgotPasswordPage.tsx`, `src/features/auth/NewPasswordPage.tsx`
- Test: `src/features/auth/ForgotPasswordPage.test.tsx`, `src/features/auth/NewPasswordPage.test.tsx`

- [ ] **Step 1: Créer `src/features/auth/redirect.ts`**

```ts
/** URL racine de l'app (avec le `base` Vite) : Supabase y renvoie après le lien de réinitialisation. */
export function appRootUrl(): string {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href;
}
```

- [ ] **Step 2: Écrire le test qui échoue — `src/features/auth/ForgotPasswordPage.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { ForgotPasswordPage } from './ForgotPasswordPage';

const auth = vi.hoisted(() => ({ requestPasswordReset: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));

function renderPage() {
  render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  );
}

beforeEach(() => auth.requestPasswordReset.mockReset().mockResolvedValue(undefined));

describe('ForgotPasswordPage', () => {
  it('envoie le lien avec l’URL racine de l’app, sans révéler si le compte existe', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer le lien' }));
    expect(auth.requestPasswordReset).toHaveBeenCalledWith(
      'theo@exemple.fr',
      expect.stringMatching(/^http:\/\/localhost(:\d+)?\/$/),
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Si un compte existe pour cet email',
    );
  });
  it('affiche une erreur d’envoi', async () => {
    auth.requestPasswordReset.mockRejectedValueOnce(
      new DataError('Trop de tentatives. Réessaie dans quelques minutes.'),
    );
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer le lien' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Trop de tentatives');
  });
});
```

- [ ] **Step 3: Remplacer `src/features/auth/ForgotPasswordPage.tsx`**

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout, LINK_CLASS } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { appRootUrl } from './redirect';
import { forgotSchema, type ForgotInput, type ForgotOutput } from './schemas';

export function ForgotPasswordPage() {
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ForgotInput, unknown, ForgotOutput>({
    resolver: zodResolver(forgotSchema),
    defaultValues: { email: '' },
  });

  const onSubmit = handleSubmit(async ({ email }) => {
    setFormError(null);
    try {
      await getRepos().auth.requestPasswordReset(email, appRootUrl());
      setSent(true);
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <AuthLayout
      title="Mot de passe oublié"
      subtitle="Tu vas recevoir un lien pour en choisir un nouveau."
      footer={
        <Link to="/connexion" className={LINK_CLASS}>
          Retour à la connexion
        </Link>
      }
    >
      {sent ? (
        <FormAlert tone="success">
          Si un compte existe pour cet email, tu vas recevoir un lien. Ouvre-le sur cet appareil,
          dans ce navigateur.
        </FormAlert>
      ) : (
        <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <TextField
            label="Email"
            type="email"
            autoComplete="email"
            inputMode="email"
            autoCapitalize="none"
            error={errors.email?.message}
            {...register('email')}
          />
          <Button type="submit" loading={isSubmitting}>
            Envoyer le lien
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
```

- [ ] **Step 4: Écrire le test qui échoue — `src/features/auth/NewPasswordPage.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { NewPasswordPage } from './NewPasswordPage';

const auth = vi.hoisted(() => ({ updatePassword: vi.fn() }));
const endRecovery = vi.hoisted(() => vi.fn());
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));
vi.mock('./AuthProvider', () => ({ useAuth: () => ({ endRecovery }) }));

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/nouveau-mot-de-passe']}>
      <Routes>
        <Route path="/nouveau-mot-de-passe" element={<NewPasswordPage />} />
        <Route path="/" element={<p>accueil</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function submit(password: string, confirm: string) {
  await userEvent.type(screen.getByLabelText('Nouveau mot de passe'), password);
  await userEvent.type(screen.getByLabelText('Confirmation'), confirm);
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
}

beforeEach(() => {
  auth.updatePassword.mockReset().mockResolvedValue(undefined);
  endRecovery.mockReset();
});

describe('NewPasswordPage', () => {
  it('refuse une confirmation différente', async () => {
    renderPage();
    await submit('nouveau123', 'nouveau124');
    expect(await screen.findByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(auth.updatePassword).not.toHaveBeenCalled();
  });
  it('enregistre, quitte le mode récupération et ouvre l’app', async () => {
    renderPage();
    await submit('nouveau123', 'nouveau123');
    expect(auth.updatePassword).toHaveBeenCalledWith('nouveau123');
    expect(endRecovery).toHaveBeenCalled();
    expect(await screen.findByText('accueil')).toBeInTheDocument();
  });
  it('affiche l’erreur sans quitter la page', async () => {
    auth.updatePassword.mockRejectedValueOnce(
      new DataError('Choisis un mot de passe différent de l’actuel.'),
    );
    renderPage();
    await submit('nouveau123', 'nouveau123');
    expect(await screen.findByRole('alert')).toHaveTextContent('différent');
    expect(endRecovery).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 5: Remplacer `src/features/auth/NewPasswordPage.tsx`**

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { useAuth } from './AuthProvider';
import { newPasswordSchema, type NewPasswordInput, type NewPasswordOutput } from './schemas';

export function NewPasswordPage() {
  const navigate = useNavigate();
  const { endRecovery } = useAuth();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NewPasswordInput, unknown, NewPasswordOutput>({
    resolver: zodResolver(newPasswordSchema),
    defaultValues: { password: '', confirm: '' },
  });

  const onSubmit = handleSubmit(async ({ password }) => {
    setFormError(null);
    try {
      await getRepos().auth.updatePassword(password);
      endRecovery();
      navigate('/', { replace: true });
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <AuthLayout title="Nouveau mot de passe" subtitle="Choisis-en un que tu n’utilises pas ailleurs.">
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <TextField
          label="Nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          hint="8 caractères minimum"
          error={errors.password?.message}
          {...register('password')}
        />
        <TextField
          label="Confirmation"
          type="password"
          autoComplete="new-password"
          error={errors.confirm?.message}
          {...register('confirm')}
        />
        <Button type="submit" loading={isSubmitting}>
          Enregistrer
        </Button>
      </form>
    </AuthLayout>
  );
}
```

- [ ] **Step 6: Vérifier**

Run: `npm test && npm run lint && npm run typecheck`
Expected: tous les tests PASS ; lint et typecheck sans erreur.

- [ ] **Step 7: Commit**

```bash
git add src/features/auth
git commit -m "feat(auth): mot de passe oublié et choix d'un nouveau mot de passe (PKCE)"
```

---

### Task 15: Premier lancement — formulaire d'objectifs

**Files:**
- Create: `src/features/goals/goalSchema.ts`, `src/features/goals/GoalForm.tsx`
- Replace: `src/features/onboarding/OnboardingPage.tsx`
- Test: `src/features/goals/goalSchema.test.ts`, `src/features/goals/GoalForm.test.tsx`, `src/features/onboarding/OnboardingPage.test.tsx`

`GoalForm` est réutilisé au plan 5 (Réglages › Objectifs).

- [ ] **Step 1: Écrire le test qui échoue — `src/features/goals/goalSchema.test.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { DEFAULT_GOAL_INPUT, goalSchema } from './goalSchema';

function firstMessage(input: Record<string, string>) {
  const result = goalSchema.safeParse({ ...DEFAULT_GOAL_INPUT, ...input });
  return result.success ? null : result.error.issues[0].message;
}

describe('goalSchema', () => {
  it('convertit les valeurs par défaut en nombres', () => {
    expect(goalSchema.parse(DEFAULT_GOAL_INPUT)).toEqual({
      kcal: 1650,
      protein: 100,
      fat: 55,
      carbs: 180,
    });
  });
  it('accepte la virgule décimale française', () => {
    expect(goalSchema.parse({ ...DEFAULT_GOAL_INPUT, protein: '100,5' }).protein).toBe(100.5);
  });
  it('exige chaque valeur', () => {
    expect(firstMessage({ protein: ' ' })).toBe('Saisis les protéines.');
  });
  it('exige des kcal entières', () => {
    expect(firstMessage({ kcal: '1650,5' })).toBe('Nombre entier attendu.');
  });
  it('refuse zéro, le texte et les valeurs démesurées', () => {
    expect(firstMessage({ fat: '0' })).toBe('Doit être supérieur à 0.');
    expect(firstMessage({ carbs: 'beaucoup' })).toBe('Nombre invalide.');
    expect(firstMessage({ kcal: '10000' })).toBe('9 999 maximum.');
  });
});
```

- [ ] **Step 2: Implémenter `src/features/goals/goalSchema.ts`**

```ts
import { z } from 'zod';

function positive(label: string, { integer = false } = {}) {
  const number = z.number({ error: 'Nombre invalide.' });
  return z
    .string()
    .trim()
    .min(1, `Saisis ${label}.`)
    .transform((value) => Number(value.replace(',', '.')))
    .pipe(
      (integer ? number.int('Nombre entier attendu.') : number)
        .gt(0, 'Doit être supérieur à 0.')
        .max(9999, '9 999 maximum.'),
    );
}

/** Saisie d'objectifs : chaînes du formulaire (virgule acceptée) → nombres. */
export const goalSchema = z.object({
  kcal: positive('les kcal', { integer: true }),
  protein: positive('les protéines'),
  fat: positive('les lipides'),
  carbs: positive('les glucides'),
});

export type GoalFormInput = z.input<typeof goalSchema>;
export type GoalFormOutput = z.output<typeof goalSchema>;

export const DEFAULT_GOAL_INPUT: GoalFormInput = {
  kcal: '1650',
  protein: '100',
  fat: '55',
  carbs: '180',
};
```

Run: `npx vitest run src/features/goals/goalSchema.test.ts`
Expected: 5 tests PASS.

- [ ] **Step 3: Écrire le test qui échoue — `src/features/goals/GoalForm.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { GoalForm } from './GoalForm';
import { DEFAULT_GOAL_INPUT } from './goalSchema';

describe('GoalForm', () => {
  it('préremplit les valeurs et soumet des nombres', async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={onSubmit} />);
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1650');
    const protein = screen.getByLabelText('Protéines (g)');
    await userEvent.clear(protein);
    await userEvent.type(protein, '110,5');
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(onSubmit).toHaveBeenCalledWith({ kcal: 1650, protein: 110.5, fat: 55, carbs: 180 });
  });
  it('affiche l’erreur sous le champ concerné', async () => {
    const onSubmit = vi.fn();
    render(<GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="Valider" onSubmit={onSubmit} />);
    await userEvent.clear(screen.getByLabelText('Lipides (g)'));
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(await screen.findByText('Saisis les lipides.')).toBeInTheDocument();
    expect(screen.getByLabelText('Lipides (g)')).toHaveAccessibleDescription('Saisis les lipides.');
    expect(onSubmit).not.toHaveBeenCalled();
  });
});
```

- [ ] **Step 4: Implémenter `src/features/goals/GoalForm.tsx`**

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { goalSchema, type GoalFormInput, type GoalFormOutput } from './goalSchema';

interface GoalFormProps {
  defaultValues: GoalFormInput;
  submitLabel: string;
  onSubmit: (values: GoalFormOutput) => Promise<void>;
}

const FIELDS = [
  { name: 'kcal', label: 'Énergie (kcal)', inputMode: 'numeric' },
  { name: 'protein', label: 'Protéines (g)', inputMode: 'decimal' },
  { name: 'fat', label: 'Lipides (g)', inputMode: 'decimal' },
  { name: 'carbs', label: 'Glucides (g)', inputMode: 'decimal' },
] as const;

export function GoalForm({ defaultValues, submitLabel, onSubmit }: GoalFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormInput, unknown, GoalFormOutput>({
    resolver: zodResolver(goalSchema),
    defaultValues,
  });

  return (
    <form noValidate onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        {FIELDS.map(({ name, label, inputMode }) => (
          <TextField
            key={name}
            label={label}
            inputMode={inputMode}
            autoComplete="off"
            error={errors[name]?.message}
            {...register(name)}
          />
        ))}
      </div>
      <Button type="submit" loading={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}
```

- [ ] **Step 5: Écrire le test qui échoue — `src/features/onboarding/OnboardingPage.test.tsx`**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { OnboardingPage } from './OnboardingPage';

const saveGoal = vi.hoisted(() => ({ mutateAsync: vi.fn() }));
vi.mock('../../data/queries', () => ({ useSaveGoal: () => saveGoal }));

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/bienvenue']}>
      <Routes>
        <Route path="/bienvenue" element={<OnboardingPage />} />
        <Route path="/" element={<p>accueil</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 8, 9, 30));
  saveGoal.mutateAsync.mockReset().mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

describe('OnboardingPage', () => {
  it('propose les objectifs par défaut et les enregistre à la date du jour', async () => {
    renderPage();
    expect(screen.getByRole('heading', { name: 'Tes objectifs' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'C’est parti' }));
    expect(saveGoal.mutateAsync).toHaveBeenCalledWith({
      effectiveFrom: '2026-12-08',
      values: { kcal: 1650, protein: 100, fat: 55, carbs: 180 },
    });
    expect(await screen.findByText('accueil')).toBeInTheDocument();
  });
  it('reste sur la page et explique l’échec', async () => {
    saveGoal.mutateAsync.mockRejectedValueOnce(
      new DataError('Une erreur est survenue. Réessaie dans un instant.'),
    );
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'C’est parti' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Réessaie');
    expect(screen.queryByText('accueil')).not.toBeInTheDocument();
  });
});
```

- [ ] **Step 6: Remplacer `src/features/onboarding/OnboardingPage.tsx`**

```tsx
import { useState } from 'react';
import { useNavigate } from 'react-router';
import { userMessage } from '../../data/errors';
import { useSaveGoal } from '../../data/queries';
import { toIsoDate } from '../../domain/period';
import { AuthLayout } from '../../ui/AuthLayout';
import { FormAlert } from '../../ui/FormAlert';
import { GoalForm } from '../goals/GoalForm';
import { DEFAULT_GOAL_INPUT, type GoalFormOutput } from '../goals/goalSchema';

export function OnboardingPage() {
  const navigate = useNavigate();
  const saveGoal = useSaveGoal();
  const [formError, setFormError] = useState<string | null>(null);

  async function handleSubmit(values: GoalFormOutput): Promise<void> {
    setFormError(null);
    try {
      await saveGoal.mutateAsync({ effectiveFrom: toIsoDate(new Date()), values });
      navigate('/', { replace: true });
    } catch (error) {
      setFormError(userMessage(error));
    }
  }

  return (
    <AuthLayout
      title="Tes objectifs"
      subtitle="Fixe tes objectifs journaliers. Tu pourras les ajuster à tout moment dans Réglages."
    >
      <div className="flex flex-col gap-4">
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <GoalForm
          defaultValues={DEFAULT_GOAL_INPUT}
          submitLabel="C’est parti"
          onSubmit={handleSubmit}
        />
      </div>
    </AuthLayout>
  );
}
```

- [ ] **Step 7: Vérifier**

Run: `npm test && npm run lint && npm run typecheck && npm run build`
Expected: tous les tests PASS ; lint, typecheck et build sans erreur.

- [ ] **Step 8: Commit**

```bash
git add src/features/goals src/features/onboarding
git commit -m "feat(onboarding): saisie des objectifs initiaux au premier lancement"
```

---

### Task 16: Script `verify:rls`

**Files:**
- Create: `scripts/verify-rls.ts`

Le script cible le projet Supabase réel. Il crée ses propres utilisateurs de test, autorisés le temps du script, et supprime tout ce qu'il a créé, même en cas d'échec. Il ne s'exécute qu'avec la clé secrète que le propriétaire a placée dans `.env.local` (voir « Ce que le propriétaire fait lui-même »).

- [ ] **Step 1: Écrire `scripts/verify-rls.ts`**

```ts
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

function must<T>(result: { data: T | null; error: { message: string } | null }, label: string): T {
  if (result.error || result.data === null) {
    throw new Error(`Préparation impossible (${label}) : ${result.error?.message ?? 'réponse vide'}`);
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
  check(Boolean(profile.data?.consented_at), 'Inscription : profil créé avec la date de consentement');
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
    await a.client.from('meals').insert({ eaten_on: '2026-01-02', slot: 'lunch' }).select('id').single(),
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
  check(!profileRead.error && profileRead.data?.length === 0, 'profiles : B ne lit pas le profil de A');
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
    goals: await b.client
      .from('goals')
      .insert({ user_id: a.id, effective_from: '2026-02-01', kcal: 1, protein: 1, fat: 1, carbs: 1 }),
    foods: await b.client
      .from('foods')
      .insert({ user_id: a.id, name: 'x', category: 'divers', kcal: 0, protein: 0, fat: 0, carbs: 0 }),
    meals: await b.client.from('meals').insert({ user_id: a.id, eaten_on: '2026-02-01', slot: 'lunch' }),
    favorite_meals: await b.client.from('favorite_meals').insert({ user_id: a.id, name: 'x' }),
  };
  for (const [table, result] of Object.entries(forged)) {
    check(Boolean(result.error), `${table} : B ne peut pas écrire au nom de A`);
  }
  const intoForeignMeal = await b.client
    .from('meal_items')
    .insert({ meal_id: meal.id, label: 'x', kcal: 0, protein: 0, fat: 0, carbs: 0 });
  check(Boolean(intoForeignMeal.error), 'meal_items : B ne peut pas ajouter une ligne au repas de A');
  const foreignFood = await b.client.from('meals').insert({ eaten_on: '2026-02-01', slot: 'lunch' }).select('id').single();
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
  check(Boolean(anonGoals.error) || anonGoals.data?.length === 0, 'goals : illisible sans connexion');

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
  check(!(await a.client.rpc('delete_my_account')).error, 'delete_my_account : A supprime son compte');
  const gone = await admin.auth.admin.getUserById(a.id);
  check(Boolean(gone.error) || !gone.data.user, 'delete_my_account : le compte de A n’existe plus');
  for (const table of ['profiles', 'goals', 'foods', 'meals', 'meal_items', 'favorite_meals']) {
    const left = await admin.from(table).select('user_id', { count: 'exact', head: true }).eq('user_id', a.id);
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
```

- [ ] **Step 2: Vérifier la compilation et le lint**

Run: `npx prettier --write scripts/verify-rls.ts && npm run lint && npm run typecheck`
Expected: sans erreur.

- [ ] **Step 3: Vérifier le message sans clé secrète**

Ce contrôle n'a de sens que si la clé n'a pas encore été ajoutée. Si `.env.local` contient déjà `SUPABASE_SECRET_KEY`, passer cette étape : la vérification complète a lieu à la tâche 17.

Run: `npm run verify:rls`
Expected : `✗ SUPABASE_SECRET_KEY absente de .env.local …` et code de sortie 2. Aucune donnée n'est créée.

- [ ] **Step 4: Commit**

```bash
git add scripts/verify-rls.ts
git commit -m "test(db): script verify:rls d'isolation entre utilisateurs"
```

---

### Task 17: Vérification finale du plan 2

**Prérequis :** les réglages listés dans « Ce que le propriétaire fait lui-même » sont faits, et en particulier `SUPABASE_SECRET_KEY` figure dans `.env.local`.

- [ ] **Step 1: Contrôles automatiques complets**

Run: `npx prettier --check . && npm run test:coverage && npm run lint && npm run typecheck && npm run build`
Expected :
- tout est vert ;
- couverture de `src/domain` toujours à 100 % ;
- le build ne contient aucune clé secrète.

Contrôler aussi le build :

Run: `grep -rl "sb_secret_\|service_role" dist/ || echo "aucune clé secrète dans le build"`
Expected: `aucune clé secrète dans le build`

- [ ] **Step 2: Isolation des données**

Run: `npm run verify:rls`
Expected: toutes les lignes en `✓`, puis `Isolation vérifiée : tout est conforme.` et code de sortie 0.

- [ ] **Step 3: Avis Supabase après coup**

Avec le connecteur personnel, appeler `get_advisors` (`security`, puis `performance`).
Expected : rien de nouveau par rapport à la tâche 6.

- [ ] **Step 4: Parcours réel (propriétaire, dans le navigateur)**

Lancer `npm run dev`, ouvrir `http://localhost:5173`. Le propriétaire saisit lui-même ses identifiants et vérifie, dans l'ordre :

1. Une inscription avec un email non autorisé affiche « Cet email n’est pas autorisé… ».
2. Une inscription avec un email autorisé et la case cochée mène à « Tes objectifs ». Valider les valeurs par défaut affiche « Aujourd’hui » avec « Bonjour <prénom> ».
3. Le bouton de déconnexion ramène à « Connexion ». La reconnexion mène directement à « Aujourd’hui ».
4. « Mot de passe oublié » → l'email arrive. Ouvert dans le même navigateur, le lien mène à « Nouveau mot de passe ». Enregistrer un nouveau mot de passe ouvre l'app, et la reconnexion fonctionne avec ce nouveau mot de passe.
5. En mode sombre du système, les écrans de compte restent lisibles et le bouton principal reste contrasté.

Le SMTP par défaut de Supabase n'envoie qu'aux membres de l'équipe du projet, et avec une limite horaire basse. Brevo arrive au plan 6.

- [ ] **Step 5: Mettre à jour la feuille de route**

Dans `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md` :
- dans « Points reportés », supprimer les entrées « Plan 2 (données) » et « Plan 2 (revue finale du plan 1) », désormais traitées ;
- ajouter au plan 4 : « `summariesRepo` construit `DaySummary` à partir de `daily_summaries` (totaux seuls) et de `goalForDate` ; mettre à jour le commentaire de `DaySummary` dans `stats.ts`. »

- [ ] **Step 6: Commit et tag**

```bash
git add docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md
git commit -m "docs: plan 2 terminé, feuille de route à jour"
git tag plan-2-supabase-comptes
```
