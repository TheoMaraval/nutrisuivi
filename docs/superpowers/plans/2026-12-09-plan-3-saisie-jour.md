# NutriSuivi — Plan 3 : Saisie et écran du jour

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer l'aperçu de démonstration par le vrai écran Jour et permettre de saisir ses repas. L'écran Jour affiche les anneaux, les tuiles, les repas par moment et un bandeau de 7 jours avec navigation. Le panneau d'ajout propose trois onglets (Aliments, Saisie rapide, Favoris) et permet l'édition, la suppression avec annulation et l'enregistrement en favori. Les mutations sont optimistes, et une barre d'onglets avec un bouton « + » central donne accès à l'ajout depuis tout l'app.

**Architecture:**
- **Base** : une fonction SQL `save_meal` (security invoker) crée ou remplace un repas et toutes ses lignes en une transaction ; l'identifiant du repas est généré par le client. Un trigger vérifie que les aliments cités dans `favorite_meals.items` appartiennent au propriétaire du favori.
- **Domaine** (pur, 100 % couvert) : recherche d'aliments, totaux et regroupements de repas, résumés de jours pour `evaluateDays`, et brouillon de repas (lignes d'aliment recalculables, saisies rapides, corrections manuelles).
- **Données** : `foodsRepo`, `mealsRepo`, `favoritesRepo` ; hooks TanStack Query avec mises à jour optimistes sur toutes les périodes de repas en cache, retour arrière et toast en cas d'échec.
- **Interface** : l'écran Jour charge les repas de la semaine affichée (une requête), d'où il tire le jour, ses totaux et les pastilles du bandeau. Le panneau d'ajout est porté par un `EntryProvider` monté dans la coquille de l'app (onglets + FAB), qui reste monté pendant les mutations : les toasts d'erreur et l'annulation fonctionnent après la fermeture du panneau.

**Tech Stack:** React 19, TypeScript strict, Vite 8, Tailwind v4, TanStack Query 5, react-router 7 (`HashRouter`), react-hook-form 7 + zod 4, supabase-js 2, date-fns 4 (`fr`), lucide-react, Vitest 5 + Testing Library + jsdom 29. Postgres 17 (Supabase).

**Spec :** `docs/superpowers/specs/2026-12-08-nutrisuivi-design.md` (sections 5, 6 « Jour » et « Ajout », 9, 13.2–13.3).
**Feuille de route :** `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md` (points « Plan 3 » reportés des plans 1 et 2, tous traités ici).

**Projet Supabase :** projet personnel `nutrisuivi`, réf. `fhfsaimbwabjvakhgure` (« Theo's Org »). **Uniquement le connecteur Supabase personnel, jamais les outils `kaizen-institute-database`.**

**Règles de travail (CLAUDE.md) :**
- branche `feat/plan-3-saisie-jour` ;
- avant chaque commit : `npx prettier --write .`, puis `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`, `npm run build`, tous au vert ;
- messages de commit en français, style `type(portée): …`, terminés par la ligne `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` ;
- interface en français, tutoiement, apostrophe typographique `’` dans les textes affichés ;
- pas de push, de fusion ni de tag sans l'accord du propriétaire ; aucun secret dans le code, les sorties de commande ou le chat.

---

## Décisions prises dans ce plan

1. **L'écran Jour charge les repas de toute la semaine affichée** (`meals` + `meal_items`, une requête par semaine). Le jour sélectionné, ses totaux et les pastilles des 7 jours viennent des mêmes données, donc une saisie met tout à jour d'un coup, de façon optimiste. `daily_summaries` et `summariesRepo` restent pour le plan 4, qui couvre des périodes plus longues.
2. **`save_meal(p_id, p_eaten_on, p_slot, p_items, p_name)`** crée ou remplace un repas et ses lignes en une seule transaction. Sans elle, un échec entre l'insertion du repas et celle des lignes laisserait un repas vide. L'identifiant est un UUID généré par le client : le repas optimiste garde le même id que la ligne en base, et annuler une suppression revient à réenregistrer le même repas.
3. **La suppression est immédiate ; « Annuler » réenregistre le repas.** Rien n'est perdu ni « fantôme » si l'app se ferme pendant les 5 s du toast. Les valeurs des lignes sont figées : la restauration est exacte (seul `created_at` change).
4. **Le panneau d'ajout manipule un brouillon de lignes.** Les onglets ne sont que des façons d'ajouter une ligne : un aliment (quantité recalculable), une saisie rapide (totaux directs) ou les lignes d'un favori. Un même repas peut mélanger les trois, comme le permet `meal_items`.
5. **Le panneau ajoute au jour affiché** ; la date n'est pas modifiable dans le panneau et l'édition ne change pas un repas de jour. Spec §5.10 (« modifiable ») : on choisit le jour en naviguant avant d'ajouter. Les jours futurs ne sont pas sélectionnables.
6. **Onglets Historique et Bilan : pages « Bientôt disponible »** (plan 4). **Réglages : page minimale** (déconnexion, lien Confidentialité) ; le bouton de déconnexion quitte l'en-tête de l'écran Jour. Le reste des réglages arrive au plan 5.
7. **Nutriments supplémentaires** : s'ils sont activés dans le profil, ils ont leur tuile sur l'écran Jour et leur champ dans l'éditeur d'une ligne d'aliment. La saisie rapide reste sur les 4 nutriments de base ; ses suppléments valent « inconnu » (`null`, affiché « – », compté 0 : spec §5.4). Les champs de suppléments de la saisie rapide sont reportés au plan 5, qui permet de les activer.
8. **Recherche d'aliments côté client** : 63 aliments, sans accents ni ligatures (« oeuf » trouve « Œuf entier »), les noms qui commencent par la recherche d'abord.
9. **Toasts, panneau (`Sheet`), limites d'erreur et `SwipeRow` sont faits maison** dans `src/ui/` : pas de nouvelle dépendance. Le glissement pour supprimer a une alternative accessible au clavier et aux lecteurs d'écran : « Supprimer ce repas » dans le panneau d'édition.
10. **Journalisation unique** : `logError` (`src/ui/logError.ts`) est le seul appel à `console.error` de `src/`, imposé par ESLint (`no-console`).
11. **Couleurs des anneaux en variables CSS** (`--ring-*`, versions néon en sombre). `NUTRIENT_COLORS` devient `nutrientColor(key)`, avec une teinte neutre commune pour les suppléments.

## Structure des fichiers

```
supabase/migrations/
  20261209000006_meal_entry.sql        save_meal, contrôle de favorite_meals.items
scripts/verify-rls.ts                  + contrôles save_meal et favoris
src/
  domain/
    limits.ts (+ test)                 longueurs et bornes communes (80 caractères, 5 000 g, 9 999, 50 lignes)
    nutrients.ts / slots.ts            + isNutrientKey, DAY_SLOTS, isMealSlot
    foods.ts (+ test)                  catégories, type Food, recherche
    meals.ts (+ test)                  types Meal / MealItem, totaux, regroupement, résumés de jours
    draft.ts (+ test)                  brouillon de repas (lignes, corrections, validation)
    stats.ts                           commentaire de DaySummary mis à jour
  data/
    authRepo.ts                        réexporte Session et AuthChangeEvent
    errors.ts                          + ensureOk
    columns.ts (+ test)                conversion nutriments / lignes ↔ colonnes SQL
    foodsRepo.ts  mealsRepo.ts  favoritesRepo.ts (+ tests)
    goalsRepo.ts                       utilise columns.ts
    repos.ts  queries.ts (+ tests)     nouveaux repositories et hooks (optimistes)
    database.types.ts                  régénéré
  test/fakeSupabase.ts                 + fakeRpcClient
  test/fixtures.ts                     aliments, objectif et repas de test (jamais importé par l'app)
  ui/
    logError.ts                        seul point de journalisation
    Rings.tsx  nutrientColors.ts       points reportés du plan 1
    NutrientTile.tsx  Toast.tsx  Sheet.tsx  ErrorBoundary.tsx
    numberInput.ts  NumberField.tsx  QuantityStepper.tsx  Chip.tsx  Segmented.tsx  roving.ts  SwipeRow.tsx
  features/
    today/   useToday.ts  dayLabels.ts  WeekStrip.tsx  DaySummaryCard.tsx  NutrientTiles.tsx
             MealList.tsx  DayPage.tsx   (TodayPreview supprimé)
    entry/   slotStyle.ts  quickEntrySchema.ts  QuickEntryForm.tsx  FoodPicker.tsx  LineEditor.tsx
             FavoritePicker.tsx  EntryForm.tsx  EntrySheet.tsx  EntryProvider.tsx
    settings/SettingsPage.tsx          déconnexion, confidentialité
    placeholder/ComingSoonPage.tsx     Historique et Bilan en attendant le plan 4
  app/
    guards.tsx                         GoalsGate remplace RequireGoals / RequireNoGoals
    ScreenBoundary.tsx  AppShell.tsx  TabBar.tsx  routes.tsx  App.tsx
  styles/tokens.css                    variables --ring-*, animations du panneau
```

Règle de dépendance inchangée : `features → data → domain`, `features → ui`, `ui → domain`. `features` ne parle plus jamais à `@supabase/*`, même pour un type.

## Ce que le propriétaire fait lui-même

- Rien à régler dans les tableaux de bord pour ce plan. `SUPABASE_SECRET_KEY` est déjà dans `.env.local` depuis le plan 2 (pour `npm run verify:rls`).
- Le **test réel** de la tâche 19, dans son navigateur et sur son iPhone, avant le tag.

---

### Task 1: Branche, garde-fous ESLint, `Session` réexporté, `logError` et limites communes

Points reportés du plan 2 : journalisation unique, `@supabase/*` interdit dans `src/features`, `Session` réexporté depuis `src/data/`, une seule constante pour les 80 caractères.

**Files:**
- Create: `src/domain/limits.ts`, `src/domain/limits.test.ts`, `src/ui/logError.ts`, `src/ui/logError.test.ts`
- Modify: `eslint.config.js`, `src/data/authRepo.ts`, `src/features/auth/AuthProvider.tsx`, `src/features/auth/AuthProvider.test.tsx`, `src/features/auth/schemas.ts`, `src/features/today/TodayPreview.tsx`

- [ ] **Step 1: Créer la branche et y committer ce plan**

```bash
git switch -c feat/plan-3-saisie-jour
git add docs/superpowers/plans/2026-12-09-plan-3-saisie-jour.md
git commit -m "docs(plan-3): plan détaillé de la saisie et de l'écran du jour" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 2: Écrire le test des limites**

`src/domain/limits.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { MAX_MEAL_ITEMS, MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE, MAX_QUANTITY_G } from './limits';

describe('limites communes', () => {
  it('reprennent les contraintes de la base et de la spec §9', () => {
    expect(MAX_NAME_LENGTH).toBe(80);
    expect(MAX_QUANTITY_G).toBe(5000);
    expect(MAX_NUTRIENT_VALUE).toBe(9999);
    expect(MAX_MEAL_ITEMS).toBe(50);
  });
});
```

Run: `npx vitest run src/domain/limits.test.ts`
Expected: FAIL (`Failed to resolve import "./limits"`).

- [ ] **Step 3: Écrire les limites**

`src/domain/limits.ts` :

```ts
/** Longueur maximale d'un nom : prénom, aliment, libellé de ligne, favori (contraintes SQL). */
export const MAX_NAME_LENGTH = 80;
/** Quantité maximale d'une ligne de repas, en grammes (spec §9, `meal_items.quantity_g`). */
export const MAX_QUANTITY_G = 5000;
/** Valeur maximale d'un nutriment (spec §9). */
export const MAX_NUTRIENT_VALUE = 9999;
/** Nombre maximal de lignes dans un repas ou un favori (garde-fou de `save_meal`). */
export const MAX_MEAL_ITEMS = 50;
```

Run: `npx vitest run src/domain/limits.test.ts`
Expected: PASS.

- [ ] **Step 4: Écrire le test de `logError`**

`src/ui/logError.test.ts` :

```ts
import { afterEach, describe, expect, it, vi } from 'vitest';
import { logError } from './logError';

afterEach(() => vi.restoreAllMocks());

describe('logError', () => {
  it('envoie l’erreur et son contexte dans la console', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const error = new Error('boom');
    logError(error, 'Déconnexion');
    expect(spy).toHaveBeenCalledWith('[NutriSuivi] Déconnexion', error);
  });
  it('fonctionne sans contexte', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    logError('panne');
    expect(spy).toHaveBeenCalledWith('[NutriSuivi]', 'panne');
  });
});
```

Run: `npx vitest run src/ui/logError.test.ts`
Expected: FAIL (`Failed to resolve import "./logError"`).

- [ ] **Step 5: Écrire `logError`**

`src/ui/logError.ts` :

```ts
/**
 * Seul point de journalisation de l'app (règle ESLint `no-console`) : le détail technique va
 * dans la console, jamais dans l'interface (spec §9).
 */
export function logError(error: unknown, context?: string): void {
  console.error(context ? `[NutriSuivi] ${context}` : '[NutriSuivi]', error);
}
```

Run: `npx vitest run src/ui/logError.test.ts`
Expected: PASS.

- [ ] **Step 6: Ajouter les règles ESLint**

Dans `eslint.config.js`, insérer ces trois blocs juste avant le bloc `files: ['scripts/**/*.ts']` :

```js
  {
    files: ['src/features/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@supabase/*'],
              message: 'src/features passe par src/data pour Supabase, types compris (ex. Session).',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    rules: { 'no-console': 'error' },
  },
  {
    files: ['src/ui/logError.ts'],
    rules: { 'no-console': 'off' },
  },
```

Run: `npm run lint`
Expected: FAIL avec trois erreurs :
- `no-console` dans `src/features/today/TodayPreview.tsx` ;
- `no-restricted-imports` dans `src/features/auth/AuthProvider.tsx` et `src/features/auth/AuthProvider.test.tsx`.

- [ ] **Step 7: Réexporter les types d'authentification et utiliser la limite commune dans `authRepo`**

Dans `src/data/authRepo.ts` :

1. Après la ligne `import type { AuthChangeEvent, Session } from '@supabase/supabase-js';`, ajouter :

```ts
import { MAX_NAME_LENGTH } from '../domain/limits';
```

et, après tous les imports :

```ts
/** Types de session exposés au reste de l'app : seul src/data dépend de @supabase/*. */
export type { AuthChangeEvent, Session };
```

2. Supprimer la ligne `const MAX_DISPLAY_NAME = 80;`.

3. Dans `signUp`, remplacer :

```ts
      if (name.length > MAX_DISPLAY_NAME) {
        throw new DataError(`Le prénom ne doit pas dépasser ${MAX_DISPLAY_NAME} caractères.`);
      }
```

par :

```ts
      if (name.length > MAX_NAME_LENGTH) {
        throw new DataError(`Le prénom ne doit pas dépasser ${MAX_NAME_LENGTH} caractères.`);
      }
```

- [ ] **Step 8: Brancher `features` sur ces réexports et sur la limite commune**

- `src/features/auth/AuthProvider.tsx` : remplacer `import type { Session } from '@supabase/supabase-js';` par `import type { Session } from '../../data/authRepo';`.
- `src/features/auth/AuthProvider.test.tsx` : même remplacement (`import type { Session } from '../../data/authRepo';`).
- `src/features/auth/schemas.ts` : ajouter `import { MAX_NAME_LENGTH } from '../../domain/limits';` sous l'import de `zod`, puis remplacer la ligne `displayName` par :

```ts
  displayName: z
    .string()
    .trim()
    .max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH} caractères maximum.`),
```

- `src/features/today/TodayPreview.tsx` : ajouter `import { logError } from '../../ui/logError';` aux imports de `ui`, et remplacer `console.error(error);` par `logError(error, 'Déconnexion');`.

- [ ] **Step 9: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert ; `npm run lint` ne signale plus rien.

```bash
git add eslint.config.js src/domain/limits.ts src/domain/limits.test.ts src/ui/logError.ts src/ui/logError.test.ts src/data/authRepo.ts src/features/auth/AuthProvider.tsx src/features/auth/AuthProvider.test.tsx src/features/auth/schemas.ts src/features/today/TodayPreview.tsx
git commit -m "chore(qualité): journalisation unique, Supabase interdit dans features, limites communes" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Domaine — clés de nutriments, moments de la journée, aliments et recherche

**Files:**
- Modify: `src/domain/nutrients.ts`, `src/domain/nutrients.test.ts`, `src/domain/slots.ts`, `src/domain/slots.test.ts`
- Create: `src/domain/foods.ts`, `src/domain/foods.test.ts`

- [ ] **Step 1: Écrire les tests de `isNutrientKey`, `DAY_SLOTS` et `isMealSlot`**

Dans `src/domain/nutrients.test.ts`, ajouter `isNutrientKey,` à l'import (entre `isExtraNutrient,` et `NUTRIENT_LABELS,`) et, à la fin du fichier :

```ts
describe('isNutrientKey', () => {
  it('reconnaît les 8 nutriments et rien d’autre', () => {
    expect(isNutrientKey('kcal')).toBe(true);
    expect(isNutrientKey('sat_fat')).toBe(true);
    expect(isNutrientKey('sodium')).toBe(false);
    expect(isNutrientKey('')).toBe(false);
  });
});
```

Dans `src/domain/slots.test.ts`, remplacer l'import par :

```ts
import { DAY_SLOTS, defaultSlotForTime, isMealSlot, MEAL_SLOTS, SLOT_LABELS } from './slots';
```

et ajouter à la fin du fichier :

```ts
describe('ordre de la journée', () => {
  it('range chaque moment une fois, la collation entre déjeuner et dîner', () => {
    expect(DAY_SLOTS).toEqual(['breakfast', 'lunch', 'snack', 'dinner']);
    expect([...DAY_SLOTS].sort()).toEqual([...MEAL_SLOTS].sort());
  });
  it('isMealSlot reconnaît les moments', () => {
    expect(isMealSlot('lunch')).toBe(true);
    expect(isMealSlot('brunch')).toBe(false);
  });
});
```

Run: `npx vitest run src/domain/nutrients.test.ts src/domain/slots.test.ts`
Expected: FAIL (`isNutrientKey is not a function`, `DAY_SLOTS` indéfini).

- [ ] **Step 2: Implémenter**

Dans `src/domain/nutrients.ts`, après `isExtraNutrient` :

```ts
export function isNutrientKey(value: string): value is NutrientKey {
  return (ALL_NUTRIENTS as readonly string[]).includes(value);
}
```

Dans `src/domain/slots.ts`, après `SLOT_LABELS` :

```ts
/** Ordre d'affichage dans la journée : la collation se place entre déjeuner et dîner (spec §5.11). */
export const DAY_SLOTS: readonly MealSlot[] = Object.freeze(['breakfast', 'lunch', 'snack', 'dinner']);

export function isMealSlot(value: string): value is MealSlot {
  return (MEAL_SLOTS as readonly string[]).includes(value);
}
```

Run: `npx vitest run src/domain/nutrients.test.ts src/domain/slots.test.ts`
Expected: PASS.

- [ ] **Step 3: Écrire les tests des aliments**

`src/domain/foods.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { CATEGORY_LABELS, FOOD_CATEGORIES, isFoodCategory, normalizeSearch, searchFoods, type Food } from './foods';

function food(name: string, extra: Partial<Food> = {}): Food {
  return {
    id: name,
    name,
    category: 'divers',
    per100g: { kcal: 100, protein: 1, fat: 1, carbs: 1 },
    defaultPortionG: null,
    archived: false,
    ...extra,
  };
}

const names = (foods: Food[]) => foods.map((f) => f.name);

describe('catégories', () => {
  it('ont toutes un libellé français', () => {
    expect(FOOD_CATEGORIES).toHaveLength(8);
    for (const category of FOOD_CATEGORIES) expect(CATEGORY_LABELS[category]).not.toBe('');
  });
  it('isFoodCategory reconnaît les catégories de la base', () => {
    expect(isFoodCategory('matieres_grasses')).toBe(true);
    expect(isFoodCategory('boissons')).toBe(false);
  });
});

describe('normalizeSearch', () => {
  it('retire casse, accents, ligatures, ponctuation et espaces superflus', () => {
    expect(normalizeSearch('  Œuf   ENTIER ')).toBe('oeuf entier');
    expect(normalizeSearch('Pâtes complètes')).toBe('pates completes');
    expect(normalizeSearch('Flocons d’avoine')).toBe('flocons d avoine');
    expect(normalizeSearch("Pomme de terre cuite à l'eau")).toBe('pomme de terre cuite a l eau');
    expect(normalizeSearch('Bœuf haché 5 % MG')).toBe('boeuf hache 5 % mg');
  });
});

describe('searchFoods', () => {
  const FOODS = [
    food('Œuf entier'),
    food('Pâtes cuites'),
    food('Riz blanc cuit'),
    food('Riz complet cuit'),
    food('Compote de pommes'),
    food('Pomme'),
    food('Pommes de terre'),
    food('Flocons d’avoine'),
    food('Ancien aliment', { archived: true }),
  ];

  it('ne propose rien pour une recherche vide', () => {
    expect(searchFoods(FOODS, '   ')).toEqual([]);
  });
  it('ignore accents et ligatures', () => {
    expect(names(searchFoods(FOODS, 'oeuf'))).toEqual(['Œuf entier']);
    expect(names(searchFoods(FOODS, 'PATES'))).toEqual(['Pâtes cuites']);
  });
  it('exige tous les mots, dans n’importe quel ordre', () => {
    expect(names(searchFoods(FOODS, 'cuit riz'))).toEqual(['Riz blanc cuit', 'Riz complet cuit']);
    expect(names(searchFoods(FOODS, 'flocons d’av'))).toEqual(['Flocons d’avoine']);
  });
  it('place d’abord les noms qui commencent par la recherche, puis l’ordre alphabétique', () => {
    expect(names(searchFoods(FOODS, 'pomme'))).toEqual([
      'Pomme',
      'Pommes de terre',
      'Compote de pommes',
    ]);
  });
  it('écarte les aliments archivés', () => {
    expect(searchFoods(FOODS, 'ancien')).toEqual([]);
  });
});
```

Run: `npx vitest run src/domain/foods.test.ts`
Expected: FAIL (`Failed to resolve import "./foods"`).

- [ ] **Step 4: Écrire `foods.ts`**

`src/domain/foods.ts` :

```ts
import type { Nutrients } from './nutrients';

export const FOOD_CATEGORIES = [
  'feculents',
  'proteines',
  'laitiers',
  'legumineuses',
  'legumes',
  'fruits',
  'matieres_grasses',
  'divers',
] as const;
export type FoodCategory = (typeof FOOD_CATEGORIES)[number];

export const CATEGORY_LABELS: Readonly<Record<FoodCategory, string>> = Object.freeze({
  feculents: 'Féculents et céréales',
  proteines: 'Protéines animales',
  laitiers: 'Produits laitiers',
  legumineuses: 'Légumineuses',
  legumes: 'Légumes',
  fruits: 'Fruits',
  matieres_grasses: 'Matières grasses et oléagineux',
  divers: 'Divers',
});

export function isFoodCategory(value: string): value is FoodCategory {
  return (FOOD_CATEGORIES as readonly string[]).includes(value);
}

/** Aliment personnel : valeurs pour 100 g, portion habituelle éventuelle. */
export interface Food {
  id: string;
  name: string;
  category: FoodCategory;
  per100g: Nutrients;
  defaultPortionG: number | null;
  archived: boolean;
}

/** Texte comparable : minuscules, sans accents ni ligatures, ponctuation remplacée par des espaces. */
export function normalizeSearch(text: string): string {
  return text
    .toLowerCase()
    .replace(/œ/g, 'oe')
    .replace(/æ/g, 'ae')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/[^a-z0-9%]+/g, ' ')
    .trim();
}

/**
 * Aliments actifs dont le nom contient tous les mots de la recherche ; ceux dont le nom commence
 * par la recherche d'abord, puis par ordre alphabétique. Recherche vide : aucun résultat.
 */
export function searchFoods(foods: readonly Food[], query: string): Food[] {
  const normalized = normalizeSearch(query);
  if (normalized === '') return [];
  const words = normalized.split(' ');
  return foods
    .filter((food) => !food.archived)
    .map((food) => ({ food, name: normalizeSearch(food.name) }))
    .filter(({ name }) => words.every((word) => name.includes(word)))
    .sort(
      (a, b) =>
        Number(!a.name.startsWith(normalized)) - Number(!b.name.startsWith(normalized)) ||
        a.name.localeCompare(b.name, 'fr'),
    )
    .map(({ food }) => food);
}
```

Run: `npx vitest run src/domain/foods.test.ts`
Expected: PASS.

- [ ] **Step 5: Couverture, contrôles et commit**

Run: `npm run test:coverage`
Expected: 100 % sur `src/domain/`.

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/domain/nutrients.ts src/domain/nutrients.test.ts src/domain/slots.ts src/domain/slots.test.ts src/domain/foods.ts src/domain/foods.test.ts
git commit -m "feat(domaine): aliments, recherche sans accents et ordre des moments de la journée" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Domaine — repas, totaux et résumés de jours

**Files:**
- Create: `src/domain/meals.ts`, `src/domain/meals.test.ts`
- Modify: `src/domain/stats.ts` (commentaire de `DaySummary`)

- [ ] **Step 1: Écrire les tests**

`src/domain/meals.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import type { Goal } from './goals';
import {
  groupBySlot,
  itemsTotals,
  mealDescription,
  mealsTotals,
  summarizeDays,
  toMealInput,
  type Meal,
  type MealItem,
} from './meals';
import type { Nutrients } from './nutrients';
import type { IsoDate } from './period';
import type { MealSlot } from './slots';

function values(kcal: number, protein = 0, fat = 0, carbs = 0): Nutrients {
  return { kcal, protein, fat, carbs };
}
function item(label: string, v: Nutrients): MealItem {
  return { foodId: null, label, quantityG: null, values: v, overridden: [] };
}
function meal(
  id: string,
  eatenOn: IsoDate,
  slot: MealSlot,
  items: MealItem[],
  createdAt = '2026-12-08T08:00:00Z',
): Meal {
  return { id, eatenOn, slot, name: null, items, createdAt };
}

const GOALS: Goal[] = [
  { effectiveFrom: '2026-12-08', values: values(1650, 100, 55, 180) },
  { effectiveFrom: '2026-12-10', values: values(1800, 110, 60, 200) },
];

describe('totaux', () => {
  it('additionnent et arrondissent les lignes d’un repas', () => {
    const totals = itemsTotals([item('a', values(100, 0.1, 1)), item('b', values(50, 0.2, 2))]);
    expect(totals).toMatchObject({ kcal: 150, protein: 0.3, fat: 3, carbs: 0 });
  });
  it('additionnent tous les repas d’une liste', () => {
    const meals = [
      meal('m1', '2026-12-08', 'breakfast', [item('a', values(220, 8.1, 4.2, 35.4))]),
      meal('m2', '2026-12-08', 'lunch', [item('b', values(618, 52, 14, 60))]),
    ];
    expect(mealsTotals(meals)).toMatchObject({ kcal: 838, protein: 60.1, fat: 18.2, carbs: 95.4 });
  });
});

describe('mealDescription', () => {
  it('liste les libellés des lignes', () => {
    const m = meal('m1', '2026-12-08', 'breakfast', [
      item('Flocons d’avoine', values(220)),
      item('Lait demi-écrémé', values(92)),
    ]);
    expect(mealDescription(m)).toBe('Flocons d’avoine, Lait demi-écrémé');
  });
});

describe('toMealInput', () => {
  it('retire la date de création', () => {
    const m = meal('m1', '2026-12-08', 'dinner', [item('Soupe', values(120))]);
    expect(toMealInput(m)).toEqual({
      id: 'm1',
      eatenOn: '2026-12-08',
      slot: 'dinner',
      name: null,
      items: m.items,
    });
  });
});

describe('groupBySlot', () => {
  it('suit l’ordre de la journée, omet les moments vides et trie par heure de saisie', () => {
    const late = meal('s2', '2026-12-08', 'snack', [item('Pomme', values(80))], '2026-12-08T16:00:00Z');
    const early = meal('s1', '2026-12-08', 'snack', [item('Skyr', values(90))], '2026-12-08T10:00:00Z');
    const dinner = meal('d1', '2026-12-08', 'dinner', [item('Soupe', values(300))]);
    const breakfast = meal('b1', '2026-12-08', 'breakfast', [item('Pain', values(200))]);
    const groups = groupBySlot([dinner, late, breakfast, early]);
    expect(groups.map((g) => g.slot)).toEqual(['breakfast', 'snack', 'dinner']);
    expect(groups[1].meals.map((m) => m.id)).toEqual(['s1', 's2']);
    expect(groups[1].totals.kcal).toBe(170);
  });
});

describe('summarizeDays', () => {
  it('résume chaque jour saisi avec l’objectif en vigueur', () => {
    const summaries = summarizeDays(
      [
        meal('m3', '2026-12-10', 'lunch', [item('a', values(700, 40, 20, 80))]),
        meal('m1', '2026-12-07', 'lunch', [item('b', values(500)), item('c', values(100))]),
        meal('m2', '2026-12-07', 'dinner', [item('d', values(400))]),
      ],
      GOALS,
    );
    expect(summaries).toEqual([
      {
        day: '2026-12-07',
        totals: expect.objectContaining({ kcal: 1000 }),
        entriesCount: 3,
        goal: GOALS[0].values, // avant le premier objectif : le premier s'applique
      },
      {
        day: '2026-12-10',
        totals: expect.objectContaining({ kcal: 700, protein: 40 }),
        entriesCount: 1,
        goal: GOALS[1].values,
      },
    ]);
  });
  it('ne résume rien sans objectif', () => {
    expect(summarizeDays([meal('m1', '2026-12-07', 'lunch', [item('a', values(1))])], [])).toEqual(
      [],
    );
  });
});
```

Run: `npx vitest run src/domain/meals.test.ts`
Expected: FAIL (`Failed to resolve import "./meals"`).

- [ ] **Step 2: Écrire `meals.ts`**

`src/domain/meals.ts` :

```ts
import { goalForDate, type Goal } from './goals';
import { sumNutrients, type NutrientKey, type Nutrients } from './nutrients';
import type { IsoDate } from './period';
import { DAY_SLOTS, type MealSlot } from './slots';
import type { DaySummary } from './stats';

/** Ligne d'un repas, valeurs figées à la saisie (spec §4). */
export interface MealItem {
  /** `null` : saisie rapide. */
  foodId: string | null;
  label: string;
  /** `null` : saisie rapide (totaux directs). */
  quantityG: number | null;
  values: Nutrients;
  /** Nutriments corrigés à la main, non recalculés quand la quantité change. */
  overridden: NutrientKey[];
}

export interface Meal {
  id: string;
  eatenOn: IsoDate;
  slot: MealSlot;
  name: string | null;
  items: MealItem[];
  createdAt: string;
}

/** Repas à enregistrer : la date de création est fixée par la base. */
export type MealInput = Omit<Meal, 'createdAt'>;

export function toMealInput(meal: Meal): MealInput {
  return { id: meal.id, eatenOn: meal.eatenOn, slot: meal.slot, name: meal.name, items: meal.items };
}

export function itemsTotals(items: readonly MealItem[]): Nutrients {
  return sumNutrients(items.map((item) => item.values));
}

export function mealsTotals(meals: readonly Meal[]): Nutrients {
  return itemsTotals(meals.flatMap((meal) => meal.items));
}

/** Libellés des lignes, pour la liste du jour (« Flocons d’avoine, Lait demi-écrémé »). */
export function mealDescription(meal: Meal): string {
  return meal.items.map((item) => item.label).join(', ');
}

export interface SlotGroup {
  slot: MealSlot;
  meals: Meal[];
  totals: Nutrients;
}

/** Repas par moment, dans l'ordre de la journée ; moments vides omis ; dans un moment, par heure de saisie. */
export function groupBySlot(meals: readonly Meal[]): SlotGroup[] {
  return DAY_SLOTS.map((slot) => {
    const list = meals
      .filter((meal) => meal.slot === slot)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
    return { slot, meals: list, totals: mealsTotals(list) };
  }).filter((group) => group.meals.length > 0);
}

/**
 * Résumés des jours saisis, pour `evaluateDays` : totaux, nombre de lignes (comme
 * `daily_summaries`) et objectif en vigueur. Sans aucun objectif, rien n'est résumé.
 */
export function summarizeDays(meals: readonly Meal[], goals: readonly Goal[]): DaySummary[] {
  const byDay = new Map<IsoDate, Meal[]>();
  for (const meal of meals) byDay.set(meal.eatenOn, [...(byDay.get(meal.eatenOn) ?? []), meal]);
  const summaries: DaySummary[] = [];
  for (const [day, list] of byDay) {
    const goal = goalForDate(goals, day);
    if (!goal) continue;
    summaries.push({
      day,
      totals: mealsTotals(list),
      entriesCount: list.reduce((count, meal) => count + meal.items.length, 0),
      goal: goal.values,
    });
  }
  return summaries.sort((a, b) => a.day.localeCompare(b.day));
}
```

Run: `npx vitest run src/domain/meals.test.ts`
Expected: PASS.

- [ ] **Step 3: Mettre à jour le commentaire de `DaySummary`**

Dans `src/domain/stats.ts`, remplacer `/** Agrégat d'un jour saisi, tel que renvoyé par `daily_summaries`. */` par :

```ts
/**
 * Agrégat d'un jour saisi : totaux, nombre de lignes et objectif en vigueur (`goalForDate`).
 * Construit par `summarizeDays` depuis les repas chargés, ou depuis `daily_summaries` (plan 4).
 */
```

- [ ] **Step 4: Couverture, contrôles et commit**

Run: `npm run test:coverage`
Expected: 100 % sur `src/domain/`.

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/domain/meals.ts src/domain/meals.test.ts src/domain/stats.ts
git commit -m "feat(domaine): repas, totaux par moment et résumés de jours" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Domaine — brouillon de repas

Le panneau d'ajout manipule une liste de `DraftLine`. Toute la logique (recalcul, corrections, validation) est ici, pure et testée à 100 %.

**Files:**
- Create: `src/domain/draft.ts`, `src/domain/draft.test.ts`

- [ ] **Step 1: Écrire les tests**

`src/domain/draft.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import {
  defaultFavoriteName,
  draftError,
  draftToItems,
  draftTotals,
  foodLine,
  lineFromItem,
  quickLine,
  resetLineValue,
  setLineQuantity,
  setLineValue,
  type DraftLine,
} from './draft';
import type { Food } from './foods';
import type { MealItem } from './meals';

const OATS: Food = {
  id: 'oats',
  name: 'Flocons d’avoine',
  category: 'feculents',
  per100g: { kcal: 367, protein: 13.5, fat: 7, carbs: 59, fiber: 10, sugars: 1.1, salt: 0, sat_fat: 1.3 },
  defaultPortionG: 40,
  archived: false,
};
const FOODS = new Map([[OATS.id, OATS]]);
const RESTAURANT = { kcal: 850, protein: 40, fat: 35, carbs: 90 };

describe('lignes', () => {
  it('une ligne d’aliment part de la portion habituelle', () => {
    const line = foodLine('l1', OATS);
    expect(line).toMatchObject({
      key: 'l1',
      foodId: 'oats',
      label: 'Flocons d’avoine',
      per100g: OATS.per100g,
      portionG: 40,
      quantityG: 40,
      overridden: [],
    });
    expect(line.values).toMatchObject({ kcal: 147, protein: 5.4, fat: 2.8, carbs: 23.6 });
  });
  it('60 g de flocons d’avoine donnent 220 kcal, 8,1 P, 4,2 L, 35,4 G (critère 13.2)', () => {
    expect(foodLine('l1', OATS, 60).values).toMatchObject({
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
    });
  });
  it('sans portion habituelle, la ligne part de 100 g', () => {
    expect(foodLine('l1', { ...OATS, defaultPortionG: null }).quantityG).toBe(100);
  });
  it('une saisie rapide n’a ni aliment ni quantité', () => {
    expect(quickLine('l2', 'Restaurant', RESTAURANT)).toEqual({
      key: 'l2',
      foodId: null,
      label: 'Restaurant',
      per100g: null,
      portionG: null,
      quantityG: null,
      values: RESTAURANT,
      overridden: [],
    });
  });
});

describe('lineFromItem', () => {
  const ITEM: MealItem = {
    foodId: 'oats',
    label: 'Flocons d’avoine',
    quantityG: 60,
    values: { kcal: 230, protein: 8.1, fat: 4.2, carbs: 35.4 },
    overridden: ['kcal'],
  };
  it('retrouve l’aliment pour pouvoir recalculer', () => {
    const line = lineFromItem('l1', ITEM, FOODS);
    expect(line).toMatchObject({ per100g: OATS.per100g, portionG: 40, quantityG: 60 });
    expect(line.overridden).toEqual(['kcal']);
    expect(line.overridden).not.toBe(ITEM.overridden);
  });
  it('sans l’aliment, les valeurs restent figées', () => {
    expect(lineFromItem('l1', ITEM, new Map())).toMatchObject({ per100g: null, portionG: null });
    expect(lineFromItem('l1', { ...ITEM, quantityG: null }, FOODS).per100g).toBeNull();
  });
  it('une saisie rapide reste une saisie rapide', () => {
    const quick: MealItem = { ...ITEM, foodId: null, quantityG: null, overridden: [] };
    expect(lineFromItem('l1', quick, FOODS)).toMatchObject({ foodId: null, per100g: null });
  });
});

describe('modifications', () => {
  it('changer la quantité recalcule sauf les valeurs corrigées', () => {
    const corrected = setLineValue(foodLine('l1', OATS, 60), 'protein', 9);
    const line = setLineQuantity(corrected, 100);
    expect(line.quantityG).toBe(100);
    expect(line.values).toMatchObject({ kcal: 367, protein: 9, fat: 7, carbs: 59 });
    expect(line.overridden).toEqual(['protein']);
  });
  it('une valeur saisie est arrondie et marquée corrigée sur une ligne d’aliment', () => {
    const line = setLineValue(foodLine('l1', OATS, 60), 'kcal', 219.6);
    expect(line.values.kcal).toBe(220);
    expect(line.overridden).toEqual(['kcal']);
  });
  it('une saisie rapide se modifie sans marque de correction', () => {
    const line = setLineValue(quickLine('l2', 'Restaurant', RESTAURANT), 'fat', 30.04);
    expect(line.values.fat).toBe(30);
    expect(line.overridden).toEqual([]);
  });
  it('« Rétablir » remet le calcul automatique', () => {
    const corrected = setLineValue(foodLine('l1', OATS, 60), 'protein', 9);
    const line = resetLineValue(corrected, 'protein');
    expect(line.values.protein).toBe(8.1);
    expect(line.overridden).toEqual([]);
  });
  it('refuse de recalculer une ligne sans valeurs pour 100 g', () => {
    const quick = quickLine('l2', 'Restaurant', RESTAURANT);
    expect(() => setLineQuantity(quick, 100)).toThrow(TypeError);
    expect(() => resetLineValue(quick, 'kcal')).toThrow(TypeError);
  });
});

describe('repas', () => {
  const LINES: DraftLine[] = [foodLine('l1', OATS, 60), quickLine('l2', ' Restaurant ', RESTAURANT)];

  it('totalise les lignes', () => {
    expect(draftTotals(LINES)).toMatchObject({ kcal: 1070, protein: 48.1, fat: 39.2, carbs: 125.4 });
  });
  it('convertit en lignes de repas, libellés nettoyés', () => {
    expect(draftToItems(LINES)).toEqual([
      {
        foodId: 'oats',
        label: 'Flocons d’avoine',
        quantityG: 60,
        values: LINES[0].values,
        overridden: [],
      },
      { foodId: null, label: 'Restaurant', quantityG: null, values: RESTAURANT, overridden: [] },
    ]);
  });
  it('signale le premier problème bloquant', () => {
    expect(draftError([])).toBe('Ajoute au moins un aliment ou une saisie rapide.');
    expect(draftError(Array.from({ length: 51 }, (_, i) => quickLine(`q${i}`, 'x', RESTAURANT)))).toBe(
      '50 lignes maximum par repas.',
    );
    expect(draftError([quickLine('q', '  ', RESTAURANT)])).toBe(
      'Chaque ligne doit avoir un nom (80 caractères maximum).',
    );
    expect(draftError([quickLine('q', 'x'.repeat(81), RESTAURANT)])).toBe(
      'Chaque ligne doit avoir un nom (80 caractères maximum).',
    );
    expect(draftError(LINES)).toBeNull();
  });
  it('propose un nom de favori à partir des libellés, tronqué à 80 caractères', () => {
    expect(defaultFavoriteName(LINES)).toBe('Flocons d’avoine, Restaurant');
    const long = ['a', 'b', 'c'].map((c, i) => quickLine(`q${i}`, c.repeat(40), RESTAURANT));
    const name = defaultFavoriteName(long);
    expect(name).toHaveLength(80);
    expect(name.endsWith('…')).toBe(true);
    expect(defaultFavoriteName([quickLine('q', '  ', RESTAURANT)])).toBe('');
  });
});
```

Run: `npx vitest run src/domain/draft.test.ts`
Expected: FAIL (`Failed to resolve import "./draft"`).

- [ ] **Step 2: Écrire `draft.ts`**

`src/domain/draft.ts` :

```ts
import type { Food } from './foods';
import { MAX_MEAL_ITEMS, MAX_NAME_LENGTH } from './limits';
import type { MealItem } from './meals';
import { sumNutrients, type NutrientKey, type Nutrients } from './nutrients';
import {
  changeQuantity,
  createPortionLine,
  overrideValue,
  resetValue,
  type PortionLine,
} from './portion';

/** Ligne du panneau d'ajout, avant enregistrement. */
export interface DraftLine {
  /** Identifiant local stable (liste React), jamais enregistré. */
  key: string;
  foodId: string | null;
  label: string;
  /** Valeurs pour 100 g : quantité recalculable. `null` : saisie rapide, ou aliment introuvable. */
  per100g: Nutrients | null;
  /** Portion habituelle de l'aliment, pour le raccourci de quantité. */
  portionG: number | null;
  quantityG: number | null;
  values: Nutrients;
  overridden: NutrientKey[];
}

const FALLBACK_PORTION_G = 100;

export function foodLine(
  key: string,
  food: Food,
  quantityG = food.defaultPortionG ?? FALLBACK_PORTION_G,
): DraftLine {
  return {
    key,
    foodId: food.id,
    label: food.name,
    per100g: food.per100g,
    portionG: food.defaultPortionG,
    ...createPortionLine(food.per100g, quantityG),
  };
}

export function quickLine(key: string, label: string, values: Nutrients): DraftLine {
  return {
    key,
    foodId: null,
    label,
    per100g: null,
    portionG: null,
    quantityG: null,
    values,
    overridden: [],
  };
}

/** Ligne d'un repas existant ou d'un favori ; sans son aliment, la quantité n'est plus recalculable. */
export function lineFromItem(
  key: string,
  item: MealItem,
  foods: ReadonlyMap<string, Food>,
): DraftLine {
  const food = item.foodId === null ? undefined : foods.get(item.foodId);
  const recalculable = food !== undefined && item.quantityG !== null;
  return {
    key,
    foodId: item.foodId,
    label: item.label,
    per100g: recalculable ? food.per100g : null,
    portionG: food?.defaultPortionG ?? null,
    quantityG: item.quantityG,
    values: item.values,
    overridden: [...item.overridden],
  };
}

function portionOf(line: DraftLine): PortionLine {
  return { quantityG: line.quantityG ?? 0, values: line.values, overridden: line.overridden };
}

function per100gOf(line: DraftLine): Nutrients {
  if (line.per100g === null) {
    throw new TypeError(`Valeurs pour 100 g inconnues pour « ${line.label} ».`);
  }
  return line.per100g;
}

/** @throws TypeError pour une ligne sans valeurs pour 100 g. */
export function setLineQuantity(line: DraftLine, quantityG: number): DraftLine {
  return { ...line, ...changeQuantity(portionOf(line), per100gOf(line), quantityG) };
}

/** Valeur saisie à la main ; sur une ligne d'aliment, elle est marquée corrigée et n'est plus recalculée. */
export function setLineValue(line: DraftLine, key: NutrientKey, value: number): DraftLine {
  const next = overrideValue(portionOf(line), key, value);
  return {
    ...line,
    values: next.values,
    overridden: line.per100g === null ? line.overridden : next.overridden,
  };
}

/** @throws TypeError pour une ligne sans valeurs pour 100 g. */
export function resetLineValue(line: DraftLine, key: NutrientKey): DraftLine {
  return { ...line, ...resetValue(portionOf(line), per100gOf(line), key) };
}

export function draftTotals(lines: readonly DraftLine[]): Nutrients {
  return sumNutrients(lines.map((line) => line.values));
}

export function draftToItems(lines: readonly DraftLine[]): MealItem[] {
  return lines.map((line) => ({
    foodId: line.foodId,
    label: line.label.trim(),
    quantityG: line.quantityG,
    values: line.values,
    overridden: line.overridden,
  }));
}

/** Premier problème qui empêche d'enregistrer, ou `null`. */
export function draftError(lines: readonly DraftLine[]): string | null {
  if (lines.length === 0) return 'Ajoute au moins un aliment ou une saisie rapide.';
  if (lines.length > MAX_MEAL_ITEMS) return `${MAX_MEAL_ITEMS} lignes maximum par repas.`;
  const badLabel = lines.some((line) => {
    const label = line.label.trim();
    return label === '' || label.length > MAX_NAME_LENGTH;
  });
  if (badLabel) return `Chaque ligne doit avoir un nom (${MAX_NAME_LENGTH} caractères maximum).`;
  return null;
}

/** Nom proposé pour un favori : les libellés du repas, tronqués à la longueur maximale. */
export function defaultFavoriteName(lines: readonly DraftLine[]): string {
  const joined = lines
    .map((line) => line.label.trim())
    .filter((label) => label !== '')
    .join(', ');
  if (joined.length <= MAX_NAME_LENGTH) return joined;
  return `${joined.slice(0, MAX_NAME_LENGTH - 1).trimEnd()}…`;
}
```

Note : dans le test de troncature, `'a'.repeat(40) + ', ' + 'b'.repeat(40)…` coupé à 79 caractères se termine par des `b`, sans espace final : le nom fait bien 80 caractères avec `…`.

Run: `npx vitest run src/domain/draft.test.ts`
Expected: PASS.

- [ ] **Step 3: Couverture, contrôles et commit**

Run: `npm run test:coverage`
Expected: 100 % sur `src/domain/` (lignes, branches, fonctions).

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/domain/draft.ts src/domain/draft.test.ts
git commit -m "feat(domaine): brouillon de repas, corrections manuelles et validation" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Migration 6 — `save_meal` et contrôle des favoris, contrôles `verify:rls`

Point reporté du plan 2 : `favorite_meals.items` est un jsonb sans clé étrangère, il faut vérifier que les aliments référencés appartiennent à l'utilisateur.

**Files:**
- Create: `supabase/migrations/20261209000006_meal_entry.sql`
- Modify: `scripts/verify-rls.ts`

- [ ] **Step 1: Écrire la migration**

`supabase/migrations/20261209000006_meal_entry.sql` :

```sql
-- Saisie des repas : enregistrement atomique d'un repas, contrôle des lignes des favoris.

-- Crée ou remplace un repas et toutes ses lignes en une seule transaction.
-- security invoker : la RLS et les clés composites s'appliquent comme pour une requête directe.
-- Un identifiant qui appartient à un autre utilisateur fait échouer l'upsert : le chemin UPDATE
-- de ON CONFLICT vérifie la politique USING sur la ligne existante (erreur 42501).
-- La position de chaque ligne est son rang dans p_items.
create function public.save_meal(
  p_id uuid,
  p_eaten_on date,
  p_slot text,
  p_items jsonb,
  p_name text default null
)
returns uuid
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if jsonb_typeof(p_items) is distinct from 'array'
    or jsonb_array_length(p_items) not between 1 and 50 then
    raise exception 'meal_items_invalid' using errcode = '22023';
  end if;

  insert into public.meals (id, eaten_on, slot, name)
  values (p_id, p_eaten_on, p_slot, p_name)
  on conflict (id) do update
    set eaten_on = excluded.eaten_on, slot = excluded.slot, name = excluded.name;

  delete from public.meal_items where meal_id = p_id;

  insert into public.meal_items (
    meal_id, food_id, label, quantity_g, kcal, protein, fat, carbs,
    fiber, sugars, salt, sat_fat, overridden, position
  )
  select
    p_id,
    (item ->> 'food_id')::uuid,
    item ->> 'label',
    (item ->> 'quantity_g')::numeric,
    (item ->> 'kcal')::integer,
    (item ->> 'protein')::numeric,
    (item ->> 'fat')::numeric,
    (item ->> 'carbs')::numeric,
    (item ->> 'fiber')::numeric,
    (item ->> 'sugars')::numeric,
    (item ->> 'salt')::numeric,
    (item ->> 'sat_fat')::numeric,
    array(
      select jsonb_array_elements_text(
        case jsonb_typeof(item -> 'overridden')
          when 'array' then item -> 'overridden'
          else '[]'::jsonb
        end
      )
    ),
    (rank - 1)::integer
  from jsonb_array_elements(p_items) with ordinality as lines(item, rank);

  return p_id;
end;
$$;

revoke execute on function public.save_meal(uuid, date, text, jsonb, text) from public, anon;
grant execute on function public.save_meal(uuid, date, text, jsonb, text) to authenticated;

-- favorite_meals.items est du jsonb, sans clé étrangère : chaque ligne doit être un objet
-- (sinon 22023), et tout aliment référencé doit appartenir au propriétaire du favori (sinon 23503,
-- comme la clé composite (food_id, user_id) de meal_items).
-- security invoker : seuls ses propres aliments sont visibles.
create function public.check_favorite_items()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if jsonb_typeof(new.items) is distinct from 'array' or jsonb_array_length(new.items) > 50 then
    raise exception 'favorite_items_invalid' using errcode = '22023';
  end if;
  -- Forme : chaque ligne est un objet ; food_id, s'il est présent, est une chaîne ou null
  -- (clé absente : item -> 'food_id' vaut NULL SQL, la ligne n'est pas refusée).
  if exists (
    select 1
    from jsonb_array_elements(new.items) as lines(item)
    where jsonb_typeof(item) <> 'object'
      or jsonb_typeof(item -> 'food_id') not in ('string', 'null')
  ) then
    raise exception 'favorite_items_invalid' using errcode = '22023';
  end if;
  -- Propriété : tout aliment cité appartient au propriétaire du favori.
  if exists (
    select 1
    from jsonb_array_elements(new.items) as lines(item)
    where jsonb_typeof(item -> 'food_id') = 'string'
      and not exists (
        select 1
        from public.foods f
        where f.id = (item ->> 'food_id')::uuid and f.user_id = new.user_id
      )
  ) then
    raise exception 'favorite_food_not_owned' using errcode = '23503';
  end if;
  return new;
end;
$$;

create trigger check_favorite_items
  before insert or update of items, user_id on public.favorite_meals
  for each row execute function public.check_favorite_items();

-- Fonction de trigger : jamais appelable depuis l'API.
revoke execute on function public.check_favorite_items() from public, anon, authenticated;
```

- [ ] **Step 2: Ajouter les contrôles à `verify:rls`**

Dans `scripts/verify-rls.ts` :

1. Remplacer `import { randomBytes } from 'node:crypto';` par `import { randomBytes, randomUUID } from 'node:crypto';`.

2. Juste avant le commentaire `// food_catalog : lecture seule (aucun GRANT INSERT) : 42501.`, insérer :

```ts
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
```

`meal` et `food` sont le repas et l'aliment de A créés plus haut dans `main()`. Le repas de A a une seule ligne (`item`).

Run: `npm run lint && npm run typecheck`
Expected: vert (le script n'est lancé qu'à la tâche 6, une fois la migration appliquée).

- [ ] **Step 3: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add supabase/migrations/20261209000006_meal_entry.sql scripts/verify-rls.ts
git commit -m "feat(db): save_meal atomique et contrôle des aliments des favoris" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Appliquer la migration, régénérer les types, vérifier l'isolation (contrôleur)

**Cette tâche est faite par la session principale** avec le connecteur Supabase **personnel** : `list_projects` doit afficher « Theo's Org » et le projet `fhfsaimbwabjvakhgure`. Ne jamais utiliser les outils `kaizen-institute-database`.

**Files:**
- Modify: `src/data/database.types.ts`

- [ ] **Step 1: Appliquer la migration**

Appeler `apply_migration` avec `project_id` = `fhfsaimbwabjvakhgure`, `name` = `meal_entry`, `query` = le contenu exact de `supabase/migrations/20261209000006_meal_entry.sql`.

Expected : succès. En cas d'erreur, corriger le fichier, le committer (`fix(db): …`) et réappliquer.

- [ ] **Step 2: Contrôler avec `execute_sql`**

```sql
select
  (select count(*) from pg_proc
     where proname = 'save_meal' and pronamespace = 'public'::regnamespace) as save_meal,
  (select bool_or(prosecdef) from pg_proc
     where proname = 'save_meal' and pronamespace = 'public'::regnamespace) as save_meal_definer,
  (select count(*) from pg_trigger
     where tgname = 'check_favorite_items'
       and tgrelid = 'public.favorite_meals'::regclass) as favorite_trigger,
  has_function_privilege('anon', 'public.save_meal(uuid, date, text, jsonb, text)', 'execute')
    as anon_can_save,
  has_function_privilege('authenticated', 'public.save_meal(uuid, date, text, jsonb, text)', 'execute')
    as user_can_save;
```

Expected : `save_meal = 1`, `save_meal_definer = false`, `favorite_trigger = 1`, `anon_can_save = false`, `user_can_save = true`.

- [ ] **Step 3: Avis de sécurité et de performance**

Appeler `get_advisors` avec `type = "security"`, puis `type = "performance"`.
Expected : aucun nouvel avis par rapport à la fin du plan 2 (les deux fonctions fixent `search_path`). Tout nouvel avis WARN se corrige par une migration `20261209000007_….sql` ou se justifie dans le message de commit.

- [ ] **Step 4: Régénérer les types**

Appeler `generate_typescript_types` (projet `fhfsaimbwabjvakhgure`), écrire le résultat tel quel dans `src/data/database.types.ts`, puis :

Run: `npx prettier --write src/data/database.types.ts && npm run typecheck`
Expected : typecheck vert ; `Functions` contient maintenant :

```ts
      save_meal: {
        Args: {
          p_eaten_on: string;
          p_id: string;
          p_items: Json;
          p_name?: string;
          p_slot: string;
        };
        Returns: string;
      };
```

- [ ] **Step 5: Vérifier l'isolation sur le vrai projet**

Run: `npm run verify:rls`
Expected : toutes les lignes en `✓`, dont les nouvelles lignes `save_meal : …` et `favorite_meals : …`, puis `Isolation vérifiée : tout est conforme.` (code de sortie 0). Ne jamais afficher `.env.local`.

Si `save_meal : B ne peut pas écraser le repas de A` reçoit un autre code que `42501`, ne pas assouplir le contrôle : vérifier d'abord que le repas de A est intact (ligne suivante). Puis analyser le code reçu avant de modifier l'attente, et justifier toute modification dans le commit.

- [ ] **Step 6: Commit**

```bash
git add src/data/database.types.ts
git commit -m "chore(data): types régénérés avec save_meal" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Couche données — colonnes, aliments, repas, favoris

**Files:**
- Modify: `src/data/errors.ts`, `src/data/errors.test.ts`, `src/data/goalsRepo.ts`, `src/data/repos.ts`, `src/test/fakeSupabase.ts`
- Create: `src/data/columns.ts`, `src/data/columns.test.ts`, `src/data/foodsRepo.ts`, `src/data/foodsRepo.test.ts`, `src/data/mealsRepo.ts`, `src/data/mealsRepo.test.ts`, `src/data/favoritesRepo.ts`, `src/data/favoritesRepo.test.ts`

- [ ] **Step 1: Tester `ensureOk`**

Dans `src/data/errors.test.ts`, ajouter `ensureOk,` à l'import (après `DataError,`) et, à la fin du fichier :

```ts
describe('ensureOk', () => {
  it('ne fait rien sans erreur', () => {
    expect(() => ensureOk({ error: null })).not.toThrow();
  });
  it('lève la même DataError que unwrap', () => {
    expect(() => ensureOk({ error: { message: 'Failed to fetch' } })).toThrow(
      'Connexion impossible. Vérifie ton réseau.',
    );
    expect(() => ensureOk({ error: { message: 'boom' } })).toThrow(GENERIC_ERROR);
  });
});
```

Run: `npx vitest run src/data/errors.test.ts`
Expected: FAIL (`ensureOk is not a function`).

- [ ] **Step 2: Implémenter `ensureOk`**

Dans `src/data/errors.ts`, remplacer toute la fonction `unwrap` (commentaire compris) par :

```ts
function toDataError(error: unknown): DataError {
  const { code, message } = error as { code?: string; message?: string };
  let text = GENERIC_ERROR;
  if (code === 'PGRST301' || code === 'PGRST303') text = SESSION_EXPIRED;
  else if (isNetworkError({ message })) text = NETWORK;
  return new DataError(text, { cause: error });
}

/** Données d'une réponse PostgREST, ou DataError (la cause garde le détail). */
export function unwrap<T>(result: { data: T | null; error: unknown }): NonNullable<T> {
  const { data, error } = result;
  if (error) throw toDataError(error);
  if (data == null) throw new DataError(GENERIC_ERROR, { cause: new Error('Réponse vide') });
  return data;
}

/** Pour une requête sans données en retour (suppression) : DataError en cas d'échec. */
export function ensureOk(result: { error: unknown }): void {
  if (result.error) throw toDataError(result.error);
}
```

Run: `npx vitest run src/data/errors.test.ts`
Expected: PASS.

- [ ] **Step 3: Tester `columns.ts`**

`src/data/columns.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import type { MealItem } from '../domain/meals';
import { itemFromColumns, itemToColumns, nutrientsFromColumns, nutrientsToColumns } from './columns';

describe('colonnes de nutriments', () => {
  it('lit les 8 colonnes', () => {
    expect(
      nutrientsFromColumns({
        kcal: 220,
        protein: 8.1,
        fat: 4.2,
        carbs: 35.4,
        fiber: 6,
        sugars: null,
        salt: 0,
        sat_fat: null,
      }),
    ).toEqual({
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
      fiber: 6,
      sugars: null,
      salt: 0,
      sat_fat: null,
    });
  });
  it('écrit des valeurs arrondies, un supplément absent valant null', () => {
    expect(nutrientsToColumns({ kcal: 220.4, protein: 8.14, fat: 4.2, carbs: 35.4, fiber: 6.06 })).toEqual({
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
      fiber: 6.1,
      sugars: null,
      salt: null,
      sat_fat: null,
    });
  });
});

describe('colonnes d’une ligne de repas', () => {
  const ITEM: MealItem = {
    foodId: 'oats',
    label: 'Flocons d’avoine',
    quantityG: 60,
    values: { kcal: 220, protein: 8.1, fat: 4.2, carbs: 35.4 },
    overridden: ['kcal'],
  };
  it('convertit une ligne en colonnes', () => {
    expect(itemToColumns(ITEM)).toEqual({
      food_id: 'oats',
      label: 'Flocons d’avoine',
      quantity_g: 60,
      kcal: 220,
      protein: 8.1,
      fat: 4.2,
      carbs: 35.4,
      fiber: null,
      sugars: null,
      salt: null,
      sat_fat: null,
      overridden: ['kcal'],
    });
  });
  it('relit une ligne et ignore les nutriments corrigés inconnus', () => {
    const item = itemFromColumns({ ...itemToColumns(ITEM), overridden: ['kcal', 'sodium'] });
    expect(item).toEqual({
      ...ITEM,
      values: { ...ITEM.values, fiber: null, sugars: null, salt: null, sat_fat: null },
    });
  });
});
```

Run: `npx vitest run src/data/columns.test.ts`
Expected: FAIL (`Failed to resolve import "./columns"`).

- [ ] **Step 4: Écrire `columns.ts`**

`src/data/columns.ts` :

```ts
import type { MealItem } from '../domain/meals';
import { isNutrientKey, roundNutrient, type ExtraNutrient, type Nutrients } from '../domain/nutrients';

// Des alias de type (et non des interfaces) : ils restent assignables à `Json` pour l'appel RPC.

/** Colonnes de nutriments communes à goals, foods, meal_items et aux lignes des favoris. */
export type NutrientColumns = {
  kcal: number;
  protein: number;
  fat: number;
  carbs: number;
  fiber: number | null;
  sugars: number | null;
  salt: number | null;
  sat_fat: number | null;
};

/** Ligne de repas au format de meal_items, sans id ni position (aussi le format de favorite_meals.items). */
export type ItemColumns = NutrientColumns & {
  food_id: string | null;
  label: string;
  quantity_g: number | null;
  overridden: string[];
};

export function nutrientsFromColumns(row: NutrientColumns): Nutrients {
  return {
    kcal: row.kcal,
    protein: row.protein,
    fat: row.fat,
    carbs: row.carbs,
    fiber: row.fiber,
    sugars: row.sugars,
    salt: row.salt,
    sat_fat: row.sat_fat,
  };
}

function extra(values: Nutrients, key: ExtraNutrient): number | null {
  const value = values[key];
  return value == null ? null : roundNutrient(key, value);
}

/** Valeurs arrondies comme en base (kcal entières, grammes à 0,1) ; un supplément absent vaut null. */
export function nutrientsToColumns(values: Nutrients): NutrientColumns {
  return {
    kcal: roundNutrient('kcal', values.kcal),
    protein: roundNutrient('protein', values.protein),
    fat: roundNutrient('fat', values.fat),
    carbs: roundNutrient('carbs', values.carbs),
    fiber: extra(values, 'fiber'),
    sugars: extra(values, 'sugars'),
    salt: extra(values, 'salt'),
    sat_fat: extra(values, 'sat_fat'),
  };
}

export function itemToColumns(item: MealItem): ItemColumns {
  return {
    food_id: item.foodId,
    label: item.label,
    quantity_g: item.quantityG,
    ...nutrientsToColumns(item.values),
    overridden: [...item.overridden],
  };
}

export function itemFromColumns(row: ItemColumns): MealItem {
  return {
    foodId: row.food_id,
    label: row.label,
    quantityG: row.quantity_g,
    values: nutrientsFromColumns(row),
    overridden: row.overridden.filter(isNutrientKey),
  };
}
```

Run: `npx vitest run src/data/columns.test.ts`
Expected: PASS.

- [ ] **Step 5: Faire passer `goalsRepo` par `columns.ts`**

Dans `src/data/goalsRepo.ts` :
- remplacer l'import de `../domain/nutrients` par `import type { Nutrients } from '../domain/nutrients';` et ajouter `import { nutrientsFromColumns, nutrientsToColumns } from './columns';` ;
- dans `toGoal`, remplacer tout l'objet `values: { … }` par `values: nutrientsFromColumns(row),` ;
- supprimer la fonction `extra` ;
- dans `save`, remplacer l'objet passé à `upsert` par `{ effective_from: effectiveFrom, ...nutrientsToColumns(values) }`.

Run: `npx vitest run src/data/goalsRepo.test.ts`
Expected: PASS sans modifier le test (mêmes valeurs envoyées et lues).

- [ ] **Step 6: Ajouter `fakeRpcClient`**

À la fin de `src/test/fakeSupabase.ts` :

```ts
/** Client dont `rpc(fonction, arguments)` renvoie toujours la même requête factice. */
export function fakeRpcClient(query: ReturnType<typeof fakeQuery>) {
  const rpc = vi.fn(() => query.builder);
  return { client: { rpc } as unknown as AppSupabaseClient, rpc };
}
```

- [ ] **Step 7: Tester `foodsRepo`**

`src/data/foodsRepo.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createFoodsRepo, toFood } from './foodsRepo';

const ROW = {
  id: 'f1',
  user_id: 'u1',
  name: 'Flocons d’avoine',
  category: 'feculents',
  kcal: 367,
  protein: 13.5,
  fat: 7,
  carbs: 59,
  fiber: 10,
  sugars: 1.1,
  salt: 0,
  sat_fat: 1.3,
  default_portion_g: 40,
  archived: false,
  created_at: '2026-12-08T10:00:00+00:00',
};

describe('toFood', () => {
  it('convertit une ligne en aliment du domaine', () => {
    expect(toFood(ROW)).toEqual({
      id: 'f1',
      name: 'Flocons d’avoine',
      category: 'feculents',
      per100g: {
        kcal: 367,
        protein: 13.5,
        fat: 7,
        carbs: 59,
        fiber: 10,
        sugars: 1.1,
        salt: 0,
        sat_fat: 1.3,
      },
      defaultPortionG: 40,
      archived: false,
    });
  });
  it('refuse une catégorie inconnue', () => {
    expect(() => toFood({ ...ROW, category: 'boissons' })).toThrow(DataError);
  });
});

describe('foodsRepo.list', () => {
  it('liste tous les aliments, archivés compris, par nom', async () => {
    const query = fakeQuery({ data: [ROW, { ...ROW, id: 'f2', archived: true }], error: null });
    const { client, from } = fakeTableClient(query);
    const foods = await createFoodsRepo(client).list();
    expect(from).toHaveBeenCalledWith('foods');
    expect(query.calls).toEqual([
      ['select', ['*']],
      ['order', ['name']],
    ]);
    expect(foods.map((f) => f.archived)).toEqual([false, true]);
  });
  it('lève une DataError si la lecture échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createFoodsRepo(client).list()).rejects.toBeInstanceOf(DataError);
  });
});
```

Run: `npx vitest run src/data/foodsRepo.test.ts`
Expected: FAIL (`Failed to resolve import "./foodsRepo"`).

- [ ] **Step 8: Écrire `foodsRepo.ts`**

`src/data/foodsRepo.ts` :

```ts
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
```

Run: `npx vitest run src/data/foodsRepo.test.ts`
Expected: PASS.

- [ ] **Step 9: Tester `mealsRepo`**

`src/data/mealsRepo.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import type { MealInput } from '../domain/meals';
import { fakeQuery, fakeRpcClient, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createMealsRepo, toMeal } from './mealsRepo';

const ITEM_ROW = {
  id: 'i1',
  meal_id: 'm1',
  user_id: 'u1',
  food_id: 'oats',
  label: 'Flocons d’avoine',
  quantity_g: 60,
  kcal: 220,
  protein: 8.1,
  fat: 4.2,
  carbs: 35.4,
  fiber: 6,
  sugars: null,
  salt: null,
  sat_fat: null,
  overridden: ['kcal', 'sodium'],
  position: 1,
  created_at: '2026-12-09T07:30:00+00:00',
};
const QUICK_ROW = {
  ...ITEM_ROW,
  id: 'i0',
  food_id: null,
  label: 'Café',
  quantity_g: null,
  kcal: 5,
  protein: 0.3,
  fat: 0,
  carbs: 0.5,
  fiber: null,
  overridden: [],
  position: 0,
};
const MEAL_ROW = {
  id: 'm1',
  user_id: 'u1',
  eaten_on: '2026-12-09',
  slot: 'breakfast',
  name: null,
  created_at: '2026-12-09T07:30:00+00:00',
  meal_items: [ITEM_ROW, QUICK_ROW],
};

describe('toMeal', () => {
  it('convertit un repas et ses lignes, dans l’ordre des positions', () => {
    const meal = toMeal(MEAL_ROW);
    expect(meal).toMatchObject({
      id: 'm1',
      eatenOn: '2026-12-09',
      slot: 'breakfast',
      name: null,
      createdAt: '2026-12-09T07:30:00+00:00',
    });
    expect(meal.items.map((i) => i.label)).toEqual(['Café', 'Flocons d’avoine']);
    expect(meal.items[1]).toMatchObject({ foodId: 'oats', quantityG: 60, overridden: ['kcal'] });
    expect(meal.items[1].values).toMatchObject({ kcal: 220, fiber: 6, sugars: null });
  });
  it('refuse un moment ou une date invalides', () => {
    expect(() => toMeal({ ...MEAL_ROW, slot: 'brunch' })).toThrow(DataError);
    expect(() => toMeal({ ...MEAL_ROW, eaten_on: '2026-02-30' })).toThrow(DataError);
  });
});

describe('mealsRepo.listBetween', () => {
  it('lit les repas d’une période avec leurs lignes', async () => {
    const query = fakeQuery({ data: [MEAL_ROW], error: null });
    const { client, from } = fakeTableClient(query);
    const meals = await createMealsRepo(client).listBetween('2026-12-07', '2026-12-13');
    expect(from).toHaveBeenCalledWith('meals');
    expect(query.calls).toEqual([
      ['select', ['*, meal_items(*)']],
      ['gte', ['eaten_on', '2026-12-07']],
      ['lte', ['eaten_on', '2026-12-13']],
      ['order', ['eaten_on']],
      ['order', ['created_at']],
    ]);
    expect(meals).toHaveLength(1);
  });
  it('lève une DataError si la lecture échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createMealsRepo(client).listBetween('2026-12-07', '2026-12-13')).rejects.toBeInstanceOf(
      DataError,
    );
  });
});

describe('mealsRepo.save', () => {
  const MEAL: MealInput = {
    id: 'm1',
    eatenOn: '2026-12-09',
    slot: 'breakfast',
    name: null,
    items: [
      {
        foodId: 'oats',
        label: 'Flocons d’avoine',
        quantityG: 60,
        values: { kcal: 220.4, protein: 8.12, fat: 4.2, carbs: 35.4 },
        overridden: ['kcal'],
      },
    ],
  };
  it('enregistre le repas et ses lignes en un seul appel à save_meal', async () => {
    const { client, rpc } = fakeRpcClient(fakeQuery({ data: 'm1', error: null }));
    await createMealsRepo(client).save(MEAL);
    expect(rpc).toHaveBeenCalledWith('save_meal', {
      p_id: 'm1',
      p_eaten_on: '2026-12-09',
      p_slot: 'breakfast',
      p_items: [
        {
          food_id: 'oats',
          label: 'Flocons d’avoine',
          quantity_g: 60,
          kcal: 220,
          protein: 8.1,
          fat: 4.2,
          carbs: 35.4,
          fiber: null,
          sugars: null,
          salt: null,
          sat_fat: null,
          overridden: ['kcal'],
        },
      ],
      p_name: undefined,
    });
  });
  it('transmet le nom du repas s’il existe', async () => {
    const { client, rpc } = fakeRpcClient(fakeQuery({ data: 'm1', error: null }));
    await createMealsRepo(client).save({ ...MEAL, name: 'Brunch' });
    expect(rpc).toHaveBeenCalledWith('save_meal', expect.objectContaining({ p_name: 'Brunch' }));
  });
  it('lève une DataError si l’enregistrement échoue', async () => {
    const { client } = fakeRpcClient(fakeQuery({ data: null, error: { message: 'Failed to fetch' } }));
    await expect(createMealsRepo(client).save(MEAL)).rejects.toThrow(
      'Connexion impossible. Vérifie ton réseau.',
    );
  });
});

describe('mealsRepo.remove', () => {
  it('supprime le repas (ses lignes suivent en cascade)', async () => {
    const query = fakeQuery({ data: null, error: null });
    const { client, from } = fakeTableClient(query);
    await createMealsRepo(client).remove('m1');
    expect(from).toHaveBeenCalledWith('meals');
    expect(query.calls).toEqual([
      ['delete', []],
      ['eq', ['id', 'm1']],
    ]);
  });
  it('lève une DataError si la suppression échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createMealsRepo(client).remove('m1')).rejects.toBeInstanceOf(DataError);
  });
});
```

Run: `npx vitest run src/data/mealsRepo.test.ts`
Expected: FAIL (`Failed to resolve import "./mealsRepo"`).

- [ ] **Step 10: Écrire `mealsRepo.ts`**

`src/data/mealsRepo.ts` :

```ts
import type { Meal, MealInput } from '../domain/meals';
import { isIsoDate, type IsoDate } from '../domain/period';
import { isMealSlot } from '../domain/slots';
import { itemFromColumns, itemToColumns } from './columns';
import type { Database } from './database.types';
import { DataError, ensureOk, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type MealRow = Database['public']['Tables']['meals']['Row'];
type ItemRow = Database['public']['Tables']['meal_items']['Row'];
export type MealWithItems = MealRow & { meal_items: ItemRow[] };

export function toMeal(row: MealWithItems): Meal {
  const { eaten_on: eatenOn, slot } = row;
  if (!isIsoDate(eatenOn) || !isMealSlot(slot)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`Repas invalide : « ${eatenOn} » / « ${slot} »`),
    });
  }
  return {
    id: row.id,
    eatenOn,
    slot,
    name: row.name,
    createdAt: row.created_at,
    items: [...row.meal_items].sort((a, b) => a.position - b.position).map(itemFromColumns),
  };
}

export function createMealsRepo(client: AppSupabaseClient) {
  return {
    /** Repas des jours `from` à `to` inclus, avec leurs lignes. */
    async listBetween(from: IsoDate, to: IsoDate): Promise<Meal[]> {
      const rows = unwrap(
        await client
          .from('meals')
          .select('*, meal_items(*)')
          .gte('eaten_on', from)
          .lte('eaten_on', to)
          .order('eaten_on')
          .order('created_at'),
      );
      return rows.map(toMeal);
    },

    /** Crée ou remplace le repas et toutes ses lignes, en une transaction (`save_meal`). */
    async save(meal: MealInput): Promise<void> {
      unwrap(
        await client.rpc('save_meal', {
          p_id: meal.id,
          p_eaten_on: meal.eatenOn,
          p_slot: meal.slot,
          p_items: meal.items.map(itemToColumns),
          p_name: meal.name ?? undefined,
        }),
      );
    },

    async remove(id: string): Promise<void> {
      ensureOk(await client.from('meals').delete().eq('id', id));
    },
  };
}

export type MealsRepo = ReturnType<typeof createMealsRepo>;
```

Si `npm run typecheck` signale que le résultat de `select('*, meal_items(*)')` n'est pas assignable à `MealWithItems`, vérifier d'abord, dans `database.types.ts`, que la relation `meal_items_meal_id_user_id_fkey` vers `meals` existe bien. Ne pas transtyper à l'aveugle.

Run: `npx vitest run src/data/mealsRepo.test.ts && npm run typecheck`
Expected: PASS et typecheck vert.

- [ ] **Step 11: Tester `favoritesRepo`**

`src/data/favoritesRepo.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeTableClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createFavoritesRepo, toFavorite } from './favoritesRepo';

const ITEM = {
  food_id: 'oats',
  label: 'Flocons d’avoine',
  quantity_g: 60,
  kcal: 220,
  protein: 8.1,
  fat: 4.2,
  carbs: 35.4,
  overridden: [],
};
const ROW = {
  id: 'fav1',
  user_id: 'u1',
  name: 'Petit-déj du matin',
  default_slot: 'breakfast',
  items: [ITEM],
  created_at: '2026-12-09T07:30:00+00:00',
};

describe('toFavorite', () => {
  it('convertit un favori ; les suppléments absents valent null', () => {
    expect(toFavorite(ROW)).toEqual({
      id: 'fav1',
      name: 'Petit-déj du matin',
      defaultSlot: 'breakfast',
      items: [
        {
          foodId: 'oats',
          label: 'Flocons d’avoine',
          quantityG: 60,
          values: {
            kcal: 220,
            protein: 8.1,
            fat: 4.2,
            carbs: 35.4,
            fiber: null,
            sugars: null,
            salt: null,
            sat_fat: null,
          },
          overridden: [],
        },
      ],
    });
  });
  it('accepte un favori sans moment par défaut', () => {
    expect(toFavorite({ ...ROW, default_slot: null }).defaultSlot).toBeNull();
  });
  it('refuse des lignes mal formées ou un moment inconnu', () => {
    expect(() => toFavorite({ ...ROW, items: [{ ...ITEM, kcal: 'beaucoup' }] })).toThrow(DataError);
    expect(() => toFavorite({ ...ROW, items: { not: 'an array' } })).toThrow(DataError);
    expect(() => toFavorite({ ...ROW, default_slot: 'brunch' })).toThrow(DataError);
  });
});

describe('favoritesRepo', () => {
  it('liste les favoris par nom', async () => {
    const query = fakeQuery({ data: [ROW], error: null });
    const { client, from } = fakeTableClient(query);
    const favorites = await createFavoritesRepo(client).list();
    expect(from).toHaveBeenCalledWith('favorite_meals');
    expect(query.calls).toEqual([
      ['select', ['*']],
      ['order', ['name']],
    ]);
    expect(favorites[0].name).toBe('Petit-déj du matin');
  });
  it('crée un favori au format des lignes de repas', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client } = fakeTableClient(query);
    const created = await createFavoritesRepo(client).create({
      name: '  Petit-déj du matin ',
      defaultSlot: 'breakfast',
      items: toFavorite(ROW).items,
    });
    expect(query.calls).toEqual([
      [
        'insert',
        [
          {
            name: 'Petit-déj du matin',
            default_slot: 'breakfast',
            items: [{ ...ITEM, fiber: null, sugars: null, salt: null, sat_fat: null }],
          },
        ],
      ],
      ['select', []],
      ['single', []],
    ]);
    expect(created.id).toBe('fav1');
  });
  it('lève une DataError si la création échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { code: '23503', message: 'x' } }));
    await expect(
      createFavoritesRepo(client).create({ name: 'x', defaultSlot: null, items: [] }),
    ).rejects.toBeInstanceOf(DataError);
  });
});
```

Run: `npx vitest run src/data/favoritesRepo.test.ts`
Expected: FAIL (`Failed to resolve import "./favoritesRepo"`).

- [ ] **Step 12: Écrire `favoritesRepo.ts`**

`src/data/favoritesRepo.ts` :

```ts
import { z } from 'zod';
import { MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE, MAX_QUANTITY_G } from '../domain/limits';
import type { MealItem } from '../domain/meals';
import { isMealSlot, type MealSlot } from '../domain/slots';
import { itemFromColumns, itemToColumns } from './columns';
import type { Database } from './database.types';
import { DataError, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type FavoriteRow = Database['public']['Tables']['favorite_meals']['Row'];

export interface Favorite {
  id: string;
  name: string;
  defaultSlot: MealSlot | null;
  items: MealItem[];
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
  throw invalid(new RangeError(`default_slot invalide : « ${value} »`));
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
    async list(): Promise<Favorite[]> {
      const rows = unwrap(await client.from('favorite_meals').select('*').order('name'));
      return rows.map(toFavorite);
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
```

Run: `npx vitest run src/data/favoritesRepo.test.ts`
Expected: PASS.

- [ ] **Step 13: Brancher les repositories**

`src/data/repos.ts` devient :

```ts
import { createAuthRepo, type AuthRepo } from './authRepo';
import { createFavoritesRepo, type FavoritesRepo } from './favoritesRepo';
import { createFoodsRepo, type FoodsRepo } from './foodsRepo';
import { createGoalsRepo, type GoalsRepo } from './goalsRepo';
import { createMealsRepo, type MealsRepo } from './mealsRepo';
import { createProfileRepo, type ProfileRepo } from './profileRepo';
import { getSupabase } from './supabaseClient';

export interface Repos {
  auth: AuthRepo;
  profile: ProfileRepo;
  goals: GoalsRepo;
  foods: FoodsRepo;
  meals: MealsRepo;
  favorites: FavoritesRepo;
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
      foods: createFoodsRepo(client),
      meals: createMealsRepo(client),
      favorites: createFavoritesRepo(client),
    };
  }
  return repos;
}
```

- [ ] **Step 14: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/data src/test/fakeSupabase.ts
git commit -m "feat(data): repositories des aliments, repas et favoris" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Hooks TanStack Query — lectures et mutations optimistes

Spec §9 : l'interface est mise à jour immédiatement ; en cas d'échec, l'état est restauré et un toast l'explique. Les hooks de mutation acceptent un `onError` appelé **à chaque échec** (option du hook, pas de `mutate`), pour que le composant qui affiche le toast reste celui qui est monté.

**Files:**
- Modify: `src/data/queries.ts`, `src/data/queries.test.tsx`

- [ ] **Step 1: Écrire les tests**

Dans `src/data/queries.test.tsx` :

1. Remplacer l'import de `./queries` et le bloc `repos` par :

```tsx
import type { Meal } from '../domain/meals';
import {
  createQueryClient,
  queryKeys,
  useCreateFavorite,
  useDeleteMeal,
  useFavorites,
  useFoods,
  useGoals,
  useMealsBetween,
  useProfile,
  useSaveGoal,
  useSaveMeal,
} from './queries';

const repos = vi.hoisted(() => ({
  profile: { get: vi.fn() },
  goals: { list: vi.fn(), save: vi.fn() },
  foods: { list: vi.fn() },
  favorites: { list: vi.fn(), create: vi.fn() },
  meals: { listBetween: vi.fn(), save: vi.fn(), remove: vi.fn() },
}));
```

2. Ajouter à la fin du fichier :

```tsx
const WEEK = queryKeys.mealsBetween('2026-12-07', '2026-12-13');
const NEXT_WEEK = queryKeys.mealsBetween('2026-12-14', '2026-12-20');
const BREAKFAST: Meal = {
  id: 'm1',
  eatenOn: '2026-12-09',
  slot: 'breakfast',
  name: null,
  createdAt: '2026-12-09T07:30:00.000Z',
  items: [
    {
      foodId: null,
      label: 'Café',
      quantityG: null,
      values: { kcal: 5, protein: 0.3, fat: 0, carbs: 0.5 },
      overridden: [],
    },
  ],
};
const { createdAt: _createdAt, ...BREAKFAST_INPUT } = BREAKFAST;

function deferred<T>() {
  let resolve!: (value: T) => void;
  let reject!: (reason: unknown) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

describe('lectures', () => {
  it('useFoods, useFavorites et useMealsBetween lisent leurs repositories', async () => {
    repos.foods.list.mockResolvedValue(['aliment']);
    repos.favorites.list.mockResolvedValue(['favori']);
    repos.meals.listBetween.mockResolvedValue([BREAKFAST]);
    const { wrapper } = wrapperFor();
    const foods = renderHook(() => useFoods(), { wrapper });
    const favorites = renderHook(() => useFavorites(), { wrapper });
    const meals = renderHook(() => useMealsBetween('2026-12-07', '2026-12-13'), { wrapper });
    await waitFor(() => expect(foods.result.current.data).toEqual(['aliment']));
    await waitFor(() => expect(favorites.result.current.data).toEqual(['favori']));
    await waitFor(() => expect(meals.result.current.data).toEqual([BREAKFAST]));
    expect(repos.meals.listBetween).toHaveBeenCalledWith('2026-12-07', '2026-12-13');
  });
});

describe('useSaveMeal', () => {
  it('ajoute le repas tout de suite dans les périodes qui contiennent son jour', async () => {
    const save = deferred<void>();
    repos.meals.save.mockReturnValue(save.promise);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, []);
    client.setQueryData(NEXT_WEEK, []);
    const { result } = renderHook(() => useSaveMeal(), { wrapper });
    act(() => result.current.mutate(BREAKFAST_INPUT));
    await waitFor(() => expect(client.getQueryData<Meal[]>(WEEK)).toHaveLength(1));
    expect(client.getQueryData<Meal[]>(WEEK)?.[0]).toMatchObject(BREAKFAST_INPUT);
    expect(client.getQueryData(NEXT_WEEK)).toEqual([]);
    expect(repos.meals.save).toHaveBeenCalledWith(BREAKFAST_INPUT);
    await act(async () => save.resolve());
    expect(client.getQueryState(WEEK)?.isInvalidated).toBe(true);
  });
  it('remplace un repas modifié en gardant son heure de saisie', async () => {
    repos.meals.save.mockResolvedValue(undefined);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useSaveMeal(), { wrapper });
    await act(() => result.current.mutateAsync({ ...BREAKFAST_INPUT, slot: 'snack' }));
    expect(client.getQueryData(WEEK)).toEqual([{ ...BREAKFAST, slot: 'snack' }]);
  });
  it('restaure le cache et prévient en cas d’échec', async () => {
    repos.meals.save.mockRejectedValue(new Error('réseau'));
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, []);
    const { result } = renderHook(() => useSaveMeal({ onError }), { wrapper });
    act(() => result.current.mutate(BREAKFAST_INPUT));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(Error)));
    expect(client.getQueryData(WEEK)).toEqual([]);
  });
});

describe('useDeleteMeal', () => {
  it('retire le repas tout de suite', async () => {
    const remove = deferred<void>();
    repos.meals.remove.mockReturnValue(remove.promise);
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useDeleteMeal(), { wrapper });
    act(() => result.current.mutate(BREAKFAST));
    await waitFor(() => expect(client.getQueryData(WEEK)).toEqual([]));
    expect(repos.meals.remove).toHaveBeenCalledWith('m1');
    await act(async () => remove.resolve());
  });
  it('remet le repas et prévient en cas d’échec', async () => {
    repos.meals.remove.mockRejectedValue(new Error('réseau'));
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useDeleteMeal({ onError }), { wrapper });
    act(() => result.current.mutate(BREAKFAST));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(client.getQueryData(WEEK)).toEqual([BREAKFAST]);
  });
});

describe('useCreateFavorite', () => {
  it('crée le favori puis rafraîchit la liste', async () => {
    repos.favorites.create.mockResolvedValue({ id: 'fav1' });
    const { client, wrapper } = wrapperFor();
    client.setQueryData(queryKeys.favorites, []);
    const { result } = renderHook(() => useCreateFavorite(), { wrapper });
    const input = { name: 'Petit-déj', defaultSlot: null, items: [] };
    await act(() => result.current.mutateAsync(input));
    expect(repos.favorites.create).toHaveBeenCalledWith(input);
    expect(client.getQueryState(queryKeys.favorites)?.isInvalidated).toBe(true);
  });
  it('prévient en cas d’échec', async () => {
    repos.favorites.create.mockRejectedValue(new Error('refus'));
    const onError = vi.fn();
    const { wrapper } = wrapperFor();
    const { result } = renderHook(() => useCreateFavorite({ onError }), { wrapper });
    act(() => result.current.mutate({ name: 'x', defaultSlot: null, items: [] }));
    await waitFor(() => expect(onError).toHaveBeenCalled());
  });
});
```

La déstructuration `const { createdAt: _createdAt, ...BREAKFAST_INPUT }` déclenche `@typescript-eslint/no-unused-vars`. Ajouter juste au-dessus : `// eslint-disable-next-line @typescript-eslint/no-unused-vars -- on retire createdAt`.

Run: `npx vitest run src/data/queries.test.tsx`
Expected: FAIL (`useFoods is not a function`…).

- [ ] **Step 2: Implémenter les hooks**

`src/data/queries.ts` devient :

```ts
import {
  QueryClient,
  useMutation,
  useQuery,
  useQueryClient,
  type QueryKey,
} from '@tanstack/react-query';
import type { Goal } from '../domain/goals';
import type { Meal, MealInput } from '../domain/meals';
import type { Nutrients } from '../domain/nutrients';
import type { IsoDate } from '../domain/period';
import type { FavoriteInput } from './favoritesRepo';
import { getRepos } from './repos';

/**
 * AuthProvider vide le cache à chaque changement d'utilisateur (déconnexion, connexion, bascule
 * d'un compte à l'autre) : les clés n'ont pas besoin de l'id utilisateur.
 */
export const queryKeys = {
  profile: ['profile'] as const,
  goals: ['goals'] as const,
  foods: ['foods'] as const,
  favorites: ['favorites'] as const,
  /** Préfixe de toutes les périodes de repas en cache. */
  meals: ['meals'] as const,
  mealsBetween: (from: IsoDate, to: IsoDate) => ['meals', from, to] as const,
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

/** Les aliments changent rarement (gestion au plan 5) : 5 minutes avant de les relire. */
export function useFoods() {
  return useQuery({
    queryKey: queryKeys.foods,
    queryFn: () => getRepos().foods.list(),
    staleTime: 5 * 60_000,
  });
}

export function useFavorites() {
  return useQuery({ queryKey: queryKeys.favorites, queryFn: () => getRepos().favorites.list() });
}

export function useMealsBetween(from: IsoDate, to: IsoDate) {
  return useQuery({
    queryKey: queryKeys.mealsBetween(from, to),
    queryFn: () => getRepos().meals.listBetween(from, to),
  });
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

/** `onError` est appelé à chaque échec, après la restauration du cache. */
export interface MutationFeedback {
  onError?: (error: unknown) => void;
}

type MealsSnapshot = Array<[QueryKey, Meal[]]>;

/** Applique `update` à chaque période de repas en cache ; renvoie l'état d'avant pour l'annuler. */
function patchCachedMeals(
  queryClient: QueryClient,
  update: (meals: Meal[], from: IsoDate, to: IsoDate) => Meal[],
): MealsSnapshot {
  const snapshot: MealsSnapshot = [];
  for (const [key, meals] of queryClient.getQueriesData<Meal[]>({ queryKey: queryKeys.meals })) {
    const [, from, to] = key;
    if (!meals || typeof from !== 'string' || typeof to !== 'string') continue;
    snapshot.push([key, meals]);
    queryClient.setQueryData<Meal[]>(key, update(meals, from, to));
  }
  return snapshot;
}

function restoreMeals(queryClient: QueryClient, snapshot: MealsSnapshot): void {
  for (const [key, meals] of snapshot) queryClient.setQueryData(key, meals);
}

function cachedMeal(queryClient: QueryClient, id: string): Meal | undefined {
  for (const [, meals] of queryClient.getQueriesData<Meal[]>({ queryKey: queryKeys.meals })) {
    const found = meals?.find((meal) => meal.id === id);
    if (found) return found;
  }
  return undefined;
}

/** Crée ou modifie un repas : visible tout de suite, restauré si l'enregistrement échoue. */
export function useSaveMeal({ onError }: MutationFeedback = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (meal: MealInput) => getRepos().meals.save(meal),
    onMutate: async (meal) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.meals });
      const createdAt = cachedMeal(queryClient, meal.id)?.createdAt ?? new Date().toISOString();
      const saved: Meal = { ...meal, createdAt };
      const snapshot = patchCachedMeals(queryClient, (meals, from, to) => {
        const others = meals.filter((m) => m.id !== meal.id);
        return meal.eatenOn >= from && meal.eatenOn <= to ? [...others, saved] : others;
      });
      return { snapshot };
    },
    onError: (error, _meal, context) => {
      if (context) restoreMeals(queryClient, context.snapshot);
      onError?.(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
  });
}

/** Supprime un repas : retiré tout de suite, remis si la suppression échoue. */
export function useDeleteMeal({ onError }: MutationFeedback = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (meal: Meal) => getRepos().meals.remove(meal.id),
    onMutate: async (meal) => {
      await queryClient.cancelQueries({ queryKey: queryKeys.meals });
      const snapshot = patchCachedMeals(queryClient, (meals) =>
        meals.filter((m) => m.id !== meal.id),
      );
      return { snapshot };
    },
    onError: (error, _meal, context) => {
      if (context) restoreMeals(queryClient, context.snapshot);
      onError?.(error);
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
  });
}

export function useCreateFavorite({ onError }: MutationFeedback = {}) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: FavoriteInput) => getRepos().favorites.create(input),
    onError: (error) => onError?.(error),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.favorites }),
  });
}
```

Run: `npx vitest run src/data/queries.test.tsx`
Expected: PASS (anciens et nouveaux tests).

- [ ] **Step 3: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/data/queries.ts src/data/queries.test.tsx
git commit -m "feat(data): hooks des aliments, favoris et repas, mutations optimistes" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Anneaux, couleurs et tuile de nutriment

Points reportés du plan 1 (réutilisation de `Rings`, tuiles) : libellé avec les décimales de `formatNutrient` ; couleurs néon et piste à 0,22 en sombre via `--ring-*` ; transition de 300 ms ; aucun point à 0 % ; options `decorative` et `className` ; `key` limitée à `NutrientKey` ; test d'unicité des dégradés ; test des libellés de statut. Pour les tuiles : objectifs avec `formatNutrient`, progression avec `ringProgress`, couleur de repli pour les suppléments.

**Files:**
- Modify: `src/styles/tokens.css`, `src/ui/nutrientColors.ts`, `src/ui/Rings.tsx`, `src/ui/Rings.test.tsx`, `src/features/today/TodayPreview.tsx`
- Create: `src/ui/status.test.ts`, `src/ui/NutrientTile.tsx`, `src/ui/NutrientTile.test.tsx`

- [ ] **Step 1: Variables de couleur et transition**

Dans `src/styles/tokens.css` :

1. Dans le bloc `:root` (clair), après `--card-shadow: …;` :

```css
  /* Anneaux et barres par nutriment (spec §7) ; les suppléments partagent une teinte neutre. */
  --ring-kcal-from: #ff8a5b;
  --ring-kcal-to: #ff3d6e;
  --ring-protein-from: #b79bff;
  --ring-protein-to: #7c3aed;
  --ring-fat-from: #ffd166;
  --ring-fat-to: #f59e0b;
  --ring-carbs-from: #5edbff;
  --ring-carbs-to: #0ea5e9;
  --ring-extra-from: #9fb3ad;
  --ring-extra-to: #5b6b66;
  --ring-track-opacity: 0.14;
```

2. Dans le bloc `@media (prefers-color-scheme: dark) { :root { … } }`, après `--card-shadow: …;` :

```css
    /* Anneaux néon (maquette sombre), piste plus visible sur fond noir. */
    --ring-kcal-from: #ff9a6b;
    --ring-kcal-to: #ff3d6e;
    --ring-protein-from: #c4b0ff;
    --ring-protein-to: #8b5cf6;
    --ring-fat-from: #ffe08a;
    --ring-fat-to: #f5a70b;
    --ring-carbs-from: #7fe6ff;
    --ring-carbs-to: #0ea5e9;
    --ring-extra-from: #9fb3c8;
    --ring-extra-to: #64748b;
    --ring-track-opacity: 0.22;
```

3. Remplacer la fin du fichier (règle `.ring-arc`, `@keyframes ring-draw` et media query) par :

```css
/* Anneaux : chaque arc définit --c (sa circonférence) avec stroke-dasharray. Au montage, le tracé
   part de --c (1,1 s) ; ensuite, les mises à jour en direct glissent en 300 ms. Tout est coupé si
   l'utilisateur réduit les animations. */
.ring-arc {
  animation: ring-draw 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
  transition: stroke-dashoffset 300ms ease-out;
}
@keyframes ring-draw {
  from {
    stroke-dashoffset: var(--c);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ring-arc {
    animation: none;
    transition: none;
  }
}
```

- [ ] **Step 2: Écrire les tests**

`src/ui/Rings.test.tsx` devient :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formatNumber } from './format';
import { ringProgress, Rings, type RingDatum } from './Rings';

const DATA: RingDatum[] = [
  { key: 'kcal', label: 'Énergie', unit: 'kcal', value: 1190, target: 1650, from: '#f00', to: '#a00' },
  { key: 'protein', label: 'Protéines', unit: 'g', value: 120.5, target: 100, from: '#0f0', to: '#0a0' },
  { key: 'fat', label: 'Lipides', unit: 'g', value: 0, target: 55.5, from: '#00f', to: '#00a' },
];

describe('ringProgress', () => {
  it('borne la progression entre 0 et 1', () => {
    expect(ringProgress(50, 100)).toBe(0.5);
    expect(ringProgress(150, 100)).toBe(1);
    expect(ringProgress(-5, 100)).toBe(0);
  });
  it('gère un objectif nul', () => {
    expect(ringProgress(0, 0)).toBe(0);
    expect(ringProgress(5, 0)).toBe(1);
  });
});

describe('Rings', () => {
  it('décrit chaque anneau avec les décimales des tuiles', () => {
    render(<Rings data={DATA} />);
    expect(
      screen.getByRole('img', {
        name: `Énergie : ${formatNumber(1190)} sur ${formatNumber(1650)} kcal, Protéines : 120,5 sur 100 g, Lipides : 0 sur 55,5 g`,
      }),
    ).toBeInTheDocument();
  });
  it('remplit un anneau dépassé, partiellement les autres, et ne dessine rien à 0 %', () => {
    const { container } = render(<Rings data={DATA} />);
    const arcs = container.querySelectorAll('circle.ring-arc');
    expect(arcs).toHaveLength(2); // l'anneau des lipides (0 %) n'a pas d'arc : pas de point visible
    expect(Number(arcs[0].getAttribute('stroke-dashoffset'))).toBeGreaterThan(0);
    expect(Number(arcs[1].getAttribute('stroke-dashoffset'))).toBe(0);
    expect(container.querySelectorAll('circle')).toHaveLength(5); // 3 pistes + 2 arcs
  });
  it('peut être décoratif, sans rôle ni libellé', () => {
    const { container } = render(<Rings data={DATA} decorative className="shrink-0" />);
    expect(screen.queryByRole('img')).toBeNull();
    const svg = container.querySelector('svg');
    expect(svg).toHaveAttribute('aria-hidden', 'true');
    expect(svg).toHaveClass('shrink-0');
  });
  it('donne des identifiants de dégradé uniques à chaque instance', () => {
    const { container } = render(
      <>
        <Rings data={DATA} />
        <Rings data={DATA} />
      </>,
    );
    const ids = [...container.querySelectorAll('linearGradient')].map((g) => g.id);
    expect(ids).toHaveLength(6);
    expect(new Set(ids).size).toBe(6);
    for (const arc of container.querySelectorAll('circle.ring-arc')) {
      const ref = arc.getAttribute('stroke')?.match(/^url\(#(.+)\)$/)?.[1];
      expect(ids).toContain(ref);
    }
  });
});
```

`src/ui/status.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import type { DayStatus } from '../domain/dayStatus';
import { STATUS_STYLE } from './status';

const STATUSES: DayStatus[] = ['empty', 'on_target', 'close', 'off_target'];

describe('STATUS_STYLE', () => {
  it('couvre chaque statut', () => {
    expect(Object.keys(STATUS_STYLE).sort()).toEqual([...STATUSES].sort());
  });
  it.each(STATUSES)('donne au statut %s un libellé et des classes', (status) => {
    const style = STATUS_STYLE[status];
    expect(style.label.trim()).not.toBe('');
    expect(style.badge).not.toBe('');
    expect(style.dot).not.toBe('');
  });
});
```

`src/ui/NutrientTile.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { NutrientTile } from './NutrientTile';

describe('NutrientTile', () => {
  it('affiche la valeur et l’objectif avec leurs décimales, et une barre de progression', () => {
    const { container } = render(<NutrientTile nutrient="fat" value={27.8} goal={55.5} />);
    expect(screen.getByText('Lipides')).toBeInTheDocument();
    expect(screen.getByText('27,8')).toBeInTheDocument();
    expect(screen.getByText('/ 55,5 g')).toBeInTheDocument();
    const bar = container.querySelector<HTMLElement>('[data-progress]');
    expect(parseFloat(bar?.style.width ?? '')).toBeCloseTo(50.09, 2);
  });
  it('plafonne la barre et annonce le dépassement', () => {
    const { container } = render(<NutrientTile nutrient="protein" value={120.3} goal={100} />);
    expect(container.querySelector<HTMLElement>('[data-progress]')?.style.width).toBe('100%');
    expect(screen.getByText('+20,3 g au-delà')).toBeInTheDocument();
  });
  it('affiche les kcal sans décimale', () => {
    render(<NutrientTile nutrient="kcal" value={1650.4} goal={1650} />);
    expect(screen.getByText('/ 1 650 kcal')).toBeInTheDocument();
  });
  it('sans objectif, montre la valeur seule ; une valeur inconnue s’affiche « – »', () => {
    const { container } = render(<NutrientTile nutrient="fiber" value={null} goal={null} />);
    expect(screen.getByText('Fibres')).toBeInTheDocument();
    expect(screen.getByText('–')).toBeInTheDocument();
    expect(container.querySelector('[data-progress]')).toBeNull();
  });
});
```

`formatNumber` sépare les milliers par une espace fine insécable (U+202F), d'où le ` ` du troisième test.

Run: `npx vitest run src/ui/Rings.test.tsx src/ui/status.test.ts src/ui/NutrientTile.test.tsx`
Expected: FAIL (libellé arrondi, 3 arcs au lieu de 2, `decorative` ignoré, `NutrientTile` introuvable). `status.test.ts` passe déjà : il fige un comportement existant.

- [ ] **Step 3: Couleurs par nutriment**

`src/ui/nutrientColors.ts` devient :

```ts
import { isExtraNutrient, type NutrientKey } from '../domain/nutrients';

export interface NutrientColor {
  from: string;
  to: string;
}

function ringVar(name: string): NutrientColor {
  return { from: `var(--ring-${name}-from)`, to: `var(--ring-${name}-to)` };
}

/**
 * Dégradé d'un nutriment, du clair au foncé : variables CSS de tokens.css (néon en mode sombre).
 * Les nutriments supplémentaires partagent une teinte neutre.
 */
export function nutrientColor(key: NutrientKey): NutrientColor {
  return ringVar(isExtraNutrient(key) ? 'extra' : key);
}
```

Dans `src/features/today/TodayPreview.tsx` (supprimé à la tâche 18, il doit compiler d'ici là) :
- remplacer `import { NUTRIENT_COLORS } from '../../ui/nutrientColors';` par `import { nutrientColor } from '../../ui/nutrientColors';` ;
- remplacer `...NUTRIENT_COLORS.kcal,` par `...nutrientColor('kcal'),`, `...NUTRIENT_COLORS[key],` par `...nutrientColor(key),` et `const { from, to } = NUTRIENT_COLORS[key];` par `const { from, to } = nutrientColor(key);`.

- [ ] **Step 4: Réécrire `Rings`**

`src/ui/Rings.tsx` devient :

```tsx
import { useId, type CSSProperties } from 'react';
import type { NutrientKey } from '../domain/nutrients';
import { formatNutrient } from './format';

export interface RingDatum {
  key: NutrientKey;
  label: string;
  unit: string;
  value: number;
  target: number;
  /** Couleurs CSS (ex. `var(--ring-kcal-from)`). */
  from: string;
  to: string;
}

export function ringProgress(value: number, target: number): number {
  if (target <= 0) return value > 0 ? 1 : 0;
  return Math.min(Math.max(value / target, 0), 1);
}

interface RingsProps {
  data: readonly RingDatum[];
  size?: number;
  /** Masque les anneaux aux lecteurs d'écran quand le texte voisin donne déjà les valeurs. */
  decorative?: boolean;
  className?: string;
}

/** « Énergie : 838 sur 1 650 kcal, Protéines : 60,1 sur 100 g… », mêmes décimales que les tuiles. */
export function ringsLabel(data: readonly RingDatum[]): string {
  return data
    .map(
      (d) =>
        `${d.label} : ${formatNutrient(d.key, d.value)} sur ${formatNutrient(d.key, d.target)} ${d.unit}`,
    )
    .join(', ');
}

/** Anneaux concentriques façon app Santé : le premier élément est l'anneau extérieur. */
export function Rings({ data, size = 160, decorative = false, className }: RingsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stroke = size * 0.085;
  const gap = size * 0.022;
  const center = size / 2;
  const a11y = decorative
    ? ({ 'aria-hidden': true } as const)
    : ({ role: 'img', 'aria-label': ringsLabel(data) } as const);

  return (
    <svg
      {...a11y}
      className={className}
      width={size}
      height={size}
      viewBox={`0 0 ${size} ${size}`}
    >
      <defs>
        {data.map((d) => (
          <linearGradient key={d.key} id={`${uid}-${d.key}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" style={{ stopColor: d.from }} />
            <stop offset="1" style={{ stopColor: d.to }} />
          </linearGradient>
        ))}
      </defs>
      {data.map((d, i) => {
        const radius = center - stroke / 2 - i * (stroke + gap);
        const circumference = 2 * Math.PI * radius;
        const progress = ringProgress(d.value, d.target);
        const arcStyle = { '--c': circumference, animationDelay: `${i * 120}ms` } as CSSProperties;
        const trackStyle = {
          stroke: d.to,
          strokeOpacity: 'var(--ring-track-opacity)',
        } as CSSProperties;
        return (
          <g key={d.key}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              strokeWidth={stroke}
              style={trackStyle}
            />
            {/* À 0 %, les extrémités arrondies dessineraient un point : pas d'arc du tout. */}
            {progress > 0 && (
              <circle
                className="ring-arc"
                cx={center}
                cy={center}
                r={radius}
                fill="none"
                stroke={`url(#${uid}-${d.key})`}
                strokeWidth={stroke}
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={circumference * (1 - progress)}
                transform={`rotate(-90 ${center} ${center})`}
                style={arcStyle}
              />
            )}
          </g>
        );
      })}
    </svg>
  );
}
```

- [ ] **Step 5: Écrire `NutrientTile`**

`src/ui/NutrientTile.tsx` :

```tsx
import { NUTRIENT_LABELS, type NutrientKey } from '../domain/nutrients';
import { formatNutrient } from './format';
import { nutrientColor } from './nutrientColors';
import { ringProgress } from './Rings';

interface NutrientTileProps {
  nutrient: NutrientKey;
  /** `null` : valeur inconnue (supplément non renseigné), affichée « – ». */
  value: number | null;
  /** `null` : pas d'objectif pour ce nutriment (supplément sans objectif). */
  goal: number | null;
}

/** Tuile « valeur / objectif » avec barre plafonnée à 100 % et dépassement annoncé en texte. */
export function NutrientTile({ nutrient, value, goal }: NutrientTileProps) {
  const { from, to } = nutrientColor(nutrient);
  const unit = nutrient === 'kcal' ? 'kcal' : 'g';
  const progress = goal !== null && value !== null ? ringProgress(value, goal) : 0;
  const excess = goal !== null && value !== null && value > goal ? value - goal : 0;

  return (
    <div className="rounded-tile bg-card p-3 shadow-card">
      <p className="flex items-center gap-1.5 text-xs font-semibold text-mut">
        <span
          aria-hidden
          className="size-2 shrink-0 rounded-full"
          style={{ background: `linear-gradient(135deg, ${from}, ${to})` }}
        />
        {NUTRIENT_LABELS[nutrient]}
      </p>
      <p className="mt-1.5 font-head text-xl font-bold tabular-nums">
        {formatNutrient(nutrient, value)}
        <span className="block whitespace-nowrap font-body text-xs font-semibold text-mut">
          {goal !== null ? `/ ${formatNutrient(nutrient, goal)} ${unit}` : unit}
        </span>
      </p>
      {goal !== null && (
        <div aria-hidden className="mt-2 h-1.5 overflow-hidden rounded-full bg-track">
          <div
            data-progress
            className="h-full rounded-full transition-[width] duration-300 ease-out motion-reduce:transition-none"
            style={{ width: `${progress * 100}%`, background: `linear-gradient(90deg, ${from}, ${to})` }}
          />
        </div>
      )}
      {excess > 0 && (
        <p className="mt-1.5 text-xs font-bold text-status-bad-ink">
          +{formatNutrient(nutrient, excess)} {unit} au-delà
        </p>
      )}
    </div>
  );
}
```

Run: `npx vitest run src/ui src/features/today`
Expected: PASS. Le test de `TodayPreview` passe encore : son libellé d'anneau (« Énergie : 838 sur 1 650 kcal… ») commence de la même façon.

- [ ] **Step 6: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/styles/tokens.css src/ui src/features/today/TodayPreview.tsx
git commit -m "feat(ui): anneaux en variables CSS, mises à jour animées, tuile de nutriment" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Toasts, panneau du bas et limite d'erreur

**Files:**
- Modify: `src/styles/tokens.css`
- Create: `src/ui/Toast.tsx`, `src/ui/Toast.test.tsx`, `src/ui/Sheet.tsx`, `src/ui/Sheet.test.tsx`, `src/ui/ErrorBoundary.tsx`, `src/ui/ErrorBoundary.test.tsx`

- [ ] **Step 1: Écrire les tests**

`src/ui/Toast.test.tsx` :

```tsx
import { act, fireEvent, render, renderHook, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ToastProvider, useToast } from './Toast';

function Trigger({ onUndo }: { onUndo?: () => void }) {
  const toast = useToast();
  return (
    <>
      <button
        onClick={() =>
          toast({
            message: 'Repas supprimé',
            action: onUndo ? { label: 'Annuler', onAction: onUndo } : undefined,
          })
        }
      >
        supprimer
      </button>
      <button onClick={() => toast({ message: 'La saisie n’a pas été enregistrée.', tone: 'error' })}>
        échec
      </button>
    </>
  );
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

describe('Toast', () => {
  it('annonce le message puis le retire après 5 s', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    expect(screen.getByRole('status')).toHaveTextContent('Repas supprimé');
    act(() => vi.advanceTimersByTime(4999));
    expect(screen.getByRole('status')).toHaveTextContent('Repas supprimé');
    act(() => vi.advanceTimersByTime(1));
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
  it('déclenche l’action et ferme le toast', () => {
    const onUndo = vi.fn();
    render(
      <ToastProvider>
        <Trigger onUndo={onUndo} />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    fireEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onUndo).toHaveBeenCalledTimes(1);
    expect(screen.getByRole('status')).toBeEmptyDOMElement();
  });
  it('un nouveau toast remplace le précédent et repart pour 5 s', () => {
    render(
      <ToastProvider>
        <Trigger />
      </ToastProvider>,
    );
    fireEvent.click(screen.getByText('supprimer'));
    act(() => vi.advanceTimersByTime(3000));
    fireEvent.click(screen.getByText('échec'));
    expect(screen.getByRole('status')).toHaveTextContent('La saisie n’a pas été enregistrée.');
    act(() => vi.advanceTimersByTime(3000));
    expect(screen.getByRole('status')).toHaveTextContent('La saisie n’a pas été enregistrée.');
  });
  it('exige un ToastProvider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => renderHook(() => useToast())).toThrow('ToastProvider');
    vi.restoreAllMocks();
  });
});
```

`src/ui/Sheet.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Sheet } from './Sheet';

function Harness({ onClose = () => {} }: { onClose?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button onClick={() => setOpen(true)}>ouvrir</button>
      <Sheet
        open={open}
        title="Ajouter"
        onClose={() => {
          onClose();
          setOpen(false);
        }}
        footer={<button>valider</button>}
      >
        <button>premier</button>
      </Sheet>
    </>
  );
}

describe('Sheet', () => {
  it('ne rend rien fermé', () => {
    render(<Sheet open={false} title="Ajouter" onClose={() => {}} />);
    expect(screen.queryByRole('dialog')).toBeNull();
  });
  it('s’ouvre en dialogue modal nommé, prend le focus et bloque le défilement', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('ouvrir'));
    const dialog = screen.getByRole('dialog', { name: 'Ajouter' });
    expect(dialog).toHaveAttribute('aria-modal', 'true');
    expect(dialog).toHaveFocus();
    expect(document.body.style.overflow).toBe('hidden');
  });
  it('se ferme avec Échap, le bouton Fermer ou le fond, et rend le focus', async () => {
    const onClose = vi.fn();
    render(<Harness onClose={onClose} />);
    const opener = screen.getByText('ouvrir');
    await userEvent.click(opener);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(opener).toHaveFocus();
    expect(document.body.style.overflow).toBe('');
    await userEvent.click(opener);
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    await userEvent.click(opener);
    await userEvent.click(document.querySelector('[data-sheet-backdrop]')!);
    expect(onClose).toHaveBeenCalledTimes(3);
  });
  it('garde le focus clavier dans le panneau', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByText('ouvrir'));
    screen.getByText('valider').focus();
    await userEvent.tab();
    expect(screen.getByRole('button', { name: 'Fermer' })).toHaveFocus();
    await userEvent.tab({ shift: true });
    expect(screen.getByText('valider')).toHaveFocus();
  });
});
```

`src/ui/ErrorBoundary.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ErrorBoundary } from './ErrorBoundary';

function Boom(): never {
  throw new Error('panne');
}

beforeEach(() => vi.spyOn(console, 'error').mockImplementation(() => {}));
afterEach(() => vi.restoreAllMocks());

describe('ErrorBoundary', () => {
  it('affiche ses enfants', () => {
    render(
      <ErrorBoundary>
        <p>contenu</p>
      </ErrorBoundary>,
    );
    expect(screen.getByText('contenu')).toBeInTheDocument();
  });
  it('remplace un écran en panne par un message et un bouton « Recharger »', async () => {
    const onError = vi.fn();
    const onReload = vi.fn();
    render(
      <ErrorBoundary onError={onError} onReload={onReload}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Cet écran a rencontré un problème.');
    expect(screen.getByRole('alert')).not.toHaveTextContent('panne');
    expect(onError).toHaveBeenCalledWith(
      expect.objectContaining({ message: 'panne' }),
      expect.anything(),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Recharger' }));
    expect(onReload).toHaveBeenCalled();
  });
  it('accepte un affichage de repli personnalisé', () => {
    render(
      <ErrorBoundary fallback={<p>repli</p>}>
        <Boom />
      </ErrorBoundary>,
    );
    expect(screen.getByText('repli')).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/ui/Toast.test.tsx src/ui/Sheet.test.tsx src/ui/ErrorBoundary.test.tsx`
Expected: FAIL (modules introuvables).

- [ ] **Step 2: Animations du panneau**

Dans `src/styles/tokens.css`, à la fin du bloc `@theme { … }` (après `--radius-control: 14px;`) :

```css
  --animate-sheet-in: sheet-in 250ms cubic-bezier(0.2, 0.8, 0.2, 1);
  --animate-fade-in: fade-in 200ms ease-out;
  @keyframes sheet-in {
    from {
      transform: translateY(100%);
    }
  }
  @keyframes fade-in {
    from {
      opacity: 0;
    }
  }
```

- [ ] **Step 3: Écrire `Toast`**

`src/ui/Toast.tsx` :

```tsx
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

export interface ToastOptions {
  message: string;
  action?: { label: string; onAction: () => void };
  tone?: 'info' | 'error';
  /** Durée d'affichage ; 5 s par défaut (spec §9). */
  durationMs?: number;
}

type ShowToast = (options: ToastOptions) => void;

const ToastContext = createContext<ShowToast | null>(null);

/** Un seul toast à la fois, en bas de l'écran, au-dessus de la barre d'onglets. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<(ToastOptions & { id: number }) | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const nextId = useRef(0);

  const show = useCallback<ShowToast>((options) => {
    clearTimeout(timer.current);
    const id = ++nextId.current;
    setToast({ ...options, id });
    timer.current = setTimeout(
      () => setToast((current) => (current?.id === id ? null : current)),
      options.durationMs ?? 5000,
    );
  }, []);

  useEffect(() => () => clearTimeout(timer.current), []);

  function act(onAction: () => void) {
    clearTimeout(timer.current);
    setToast(null);
    onAction();
  }

  const tone =
    toast?.tone === 'error'
      ? 'bg-status-bad-bg text-status-bad-ink ring-1 ring-status-bad/30'
      : 'bg-ink text-bg';

  return (
    <ToastContext value={show}>
      {children}
      <div
        role="status"
        aria-live="polite"
        className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+6.5rem)] z-50 flex justify-center px-4"
      >
        {toast && (
          <div
            key={toast.id}
            className={`pointer-events-auto flex min-h-12 max-w-md items-center gap-3 rounded-control px-4 py-2 text-sm font-semibold shadow-card motion-safe:animate-fade-in ${tone}`}
          >
            <span>{toast.message}</span>
            {toast.action && (
              <button
                type="button"
                onClick={() => act(toast.action!.onAction)}
                className="ml-auto min-h-11 shrink-0 cursor-pointer rounded-[10px] px-2 font-bold underline underline-offset-4 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current"
              >
                {toast.action.label}
              </button>
            )}
          </div>
        )}
      </div>
    </ToastContext>
  );
}

export function useToast(): ShowToast {
  const show = useContext(ToastContext);
  if (!show) throw new Error('useToast doit être utilisé dans un ToastProvider.');
  return show;
}
```

- [ ] **Step 4: Écrire `Sheet`**

`src/ui/Sheet.tsx` :

```tsx
import { X } from 'lucide-react';
import { useEffect, useId, useRef, type KeyboardEvent, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface SheetProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** Zone fixe sous le contenu défilant (total, bouton principal). */
  footer?: ReactNode;
}

const FOCUSABLE =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Panneau modal qui monte du bas de l'écran : focus pris à l'ouverture et rendu à la fermeture,
 * Tab piégé dans le panneau, Échap et le fond ferment, défilement de la page bloqué.
 */
export function Sheet({ open, title, onClose, children, footer }: SheetProps) {
  const titleId = useId();
  const panel = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const previous = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const { overflow } = document.body.style;
    document.body.style.overflow = 'hidden';
    panel.current?.focus();
    return () => {
      document.body.style.overflow = overflow;
      previous?.focus();
    };
  }, [open]);

  if (!open) return null;

  function onKeyDown(event: KeyboardEvent<HTMLDivElement>) {
    if (event.key === 'Escape') {
      event.stopPropagation();
      onClose();
      return;
    }
    if (event.key !== 'Tab' || !panel.current) return;
    const focusables = [...panel.current.querySelectorAll<HTMLElement>(FOCUSABLE)];
    if (focusables.length === 0) return;
    const first = focusables[0];
    const last = focusables[focusables.length - 1];
    if (event.shiftKey && (document.activeElement === first || document.activeElement === panel.current)) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-40 flex items-end justify-center">
      <div
        aria-hidden
        data-sheet-backdrop
        className="absolute inset-0 bg-[#0b1b17]/45 backdrop-blur-[2px] motion-safe:animate-fade-in"
        onClick={onClose}
      />
      <div
        ref={panel}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onKeyDown={onKeyDown}
        className="relative flex max-h-[92dvh] w-full max-w-md flex-col rounded-t-[32px] bg-bg shadow-card outline-none motion-safe:animate-sheet-in"
      >
        <div aria-hidden className="mx-auto mt-2.5 h-1.5 w-10 shrink-0 rounded-full bg-status-none" />
        <header className="flex shrink-0 items-center justify-between gap-3 px-5 pb-2 pt-3">
          <h2 id={titleId} className="font-head text-2xl font-extrabold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            aria-label="Fermer"
            onClick={onClose}
            className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full bg-track text-ink transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
          >
            <X aria-hidden className="size-5" />
          </button>
        </header>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-4">
          {children}
        </div>
        {footer && (
          <div className="shrink-0 border-t border-line px-5 pb-[max(env(safe-area-inset-bottom),1rem)] pt-3">
            {footer}
          </div>
        )}
      </div>
    </div>,
    document.body,
  );
}
```

- [ ] **Step 5: Écrire `ErrorBoundary`**

`src/ui/ErrorBoundary.tsx` :

```tsx
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { Button } from './Button';

interface ErrorBoundaryProps {
  children: ReactNode;
  /** Journalisation (le détail technique ne s'affiche jamais : spec §9). */
  onError?: (error: unknown, info: ErrorInfo) => void;
  /** Remplace le message par défaut. */
  fallback?: ReactNode;
  /** Action du bouton « Recharger » ; recharge la page par défaut. */
  onReload?: () => void;
}

/** Message affiché à la place d'un écran en panne. */
export function ReloadFallback({ onReload = () => window.location.reload() }: { onReload?: () => void }) {
  return (
    <div role="alert" className="grid min-h-[50dvh] place-items-center px-5 text-center">
      <div>
        <p className="font-head text-xl font-bold">Cet écran a rencontré un problème.</p>
        <p className="mt-1 text-mut">Recharge l’app pour continuer.</p>
        <Button className="mt-4" onClick={onReload}>
          Recharger
        </Button>
      </div>
    </div>
  );
}

/** Limite d'erreur : une panne de rendu n'emporte que l'écran concerné (spec §9). */
export class ErrorBoundary extends Component<ErrorBoundaryProps, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError(): { failed: boolean } {
    return { failed: true };
  }

  componentDidCatch(error: unknown, info: ErrorInfo): void {
    this.props.onError?.(error, info);
  }

  render(): ReactNode {
    if (!this.state.failed) return this.props.children;
    return this.props.fallback ?? <ReloadFallback onReload={this.props.onReload} />;
  }
}
```

Run: `npx vitest run src/ui/Toast.test.tsx src/ui/Sheet.test.tsx src/ui/ErrorBoundary.test.tsx`
Expected: PASS.

- [ ] **Step 6: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/styles/tokens.css src/ui/Toast.tsx src/ui/Toast.test.tsx src/ui/Sheet.tsx src/ui/Sheet.test.tsx src/ui/ErrorBoundary.tsx src/ui/ErrorBoundary.test.tsx
git commit -m "feat(ui): toasts, panneau du bas accessible et limite d'erreur" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Champs numériques, pas de quantité, pastilles, onglets et glissement

**Files:**
- Create: `src/ui/numberInput.ts`, `src/ui/numberInput.test.ts`, `src/ui/NumberField.tsx`, `src/ui/NumberField.test.tsx`, `src/ui/roving.ts`, `src/ui/Chip.tsx`, `src/ui/Chip.test.tsx`, `src/ui/Segmented.tsx`, `src/ui/Segmented.test.tsx`, `src/ui/QuantityStepper.tsx`, `src/ui/QuantityStepper.test.tsx`, `src/ui/SwipeRow.tsx`, `src/ui/SwipeRow.test.tsx`

- [ ] **Step 1: Tester la lecture des nombres saisis**

`src/ui/numberInput.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { amountToText, parseAmount } from './numberInput';

const GRAMS = { decimals: 1, max: 9999 } as const;

describe('parseAmount', () => {
  it('lit la virgule ou le point, et accepte un séparateur final pendant la frappe', () => {
    expect(parseAmount('8,1', GRAMS)).toEqual({ ok: true, value: 8.1 });
    expect(parseAmount(' 8.1 ', GRAMS)).toEqual({ ok: true, value: 8.1 });
    expect(parseAmount('8,', GRAMS)).toEqual({ ok: true, value: 8 });
  });
  it('vide : null, ou erreur si la valeur est requise', () => {
    expect(parseAmount('', GRAMS)).toEqual({ ok: true, value: null });
    expect(parseAmount('  ', { ...GRAMS, required: true })).toEqual({
      ok: false,
      error: 'Saisis une valeur.',
    });
  });
  it('refuse signe, exposant, lettres et décimales en trop', () => {
    for (const text of ['-1', '1e3', 'abc', ',5', '0x10']) {
      expect(parseAmount(text, GRAMS)).toEqual({ ok: false, error: 'Nombre invalide.' });
    }
    expect(parseAmount('8,12', GRAMS)).toEqual({ ok: false, error: 'Une décimale maximum.' });
    expect(parseAmount('8,5', { decimals: 0, max: 9999 })).toEqual({
      ok: false,
      error: 'Nombre entier attendu.',
    });
  });
  it('applique les bornes', () => {
    expect(parseAmount('0', { ...GRAMS, positive: true })).toEqual({
      ok: false,
      error: 'Doit être supérieur à 0.',
    });
    expect(parseAmount('0', GRAMS)).toEqual({ ok: true, value: 0 });
    expect(parseAmount('10000', GRAMS)).toEqual({ ok: false, error: '9 999 maximum.' });
  });
});

describe('amountToText', () => {
  it('écrit la virgule décimale, et rien pour une valeur inconnue', () => {
    expect(amountToText(8.1)).toBe('8,1');
    expect(amountToText(220)).toBe('220');
    expect(amountToText(null)).toBe('');
  });
});
```

Run: `npx vitest run src/ui/numberInput.test.ts`
Expected: FAIL (module introuvable).

- [ ] **Step 2: Écrire `numberInput.ts`**

`src/ui/numberInput.ts` :

```ts
import { formatNumber } from './format';

export interface AmountRules {
  /** Décimales autorisées : 0 pour les kcal, 1 pour les grammes (numeric(7,1)). */
  decimals: 0 | 1;
  max: number;
  /** Strictement positif (quantités). */
  positive?: boolean;
  /** Champ vide refusé. */
  required?: boolean;
}

export type ParsedAmount = { ok: true; value: number | null } | { ok: false; error: string };

/** Chiffres, puis éventuellement un séparateur et des décimales (le séparateur seul est toléré pendant la frappe). */
const DECIMAL = /^\d+([.,]\d*)?$/;
const INTEGER = /^\d+$/;
const ONE_DECIMAL = /^\d+([.,]\d?)?$/;

/** Lit un nombre saisi au clavier français, avec les mêmes messages que les autres formulaires. */
export function parseAmount(text: string, rules: AmountRules): ParsedAmount {
  const value = text.trim();
  if (value === '') {
    return rules.required ? { ok: false, error: 'Saisis une valeur.' } : { ok: true, value: null };
  }
  if (!DECIMAL.test(value)) return { ok: false, error: 'Nombre invalide.' };
  if (rules.decimals === 0 && !INTEGER.test(value)) {
    return { ok: false, error: 'Nombre entier attendu.' };
  }
  if (rules.decimals === 1 && !ONE_DECIMAL.test(value)) {
    return { ok: false, error: 'Une décimale maximum.' };
  }
  const amount = Number(value.replace(',', '.'));
  if (rules.positive && amount <= 0) return { ok: false, error: 'Doit être supérieur à 0.' };
  if (amount > rules.max) return { ok: false, error: `${formatNumber(rules.max)} maximum.` };
  return { ok: true, value: amount };
}

/** Texte d'un champ : virgule décimale, vide pour une valeur inconnue. */
export function amountToText(value: number | null): string {
  return value === null ? '' : String(value).replace('.', ',');
}
```

Run: `npx vitest run src/ui/numberInput.test.ts`
Expected: PASS.

- [ ] **Step 3: Tester `NumberField`**

`src/ui/NumberField.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { NumberField } from './NumberField';

function Controlled({ initial = 8.1, onValue = () => {} }: { initial?: number | null; onValue?: (v: number | null) => void }) {
  const [value, setValue] = useState<number | null>(initial);
  return (
    <>
      <NumberField
        label="Protéines (g)"
        shortLabel="Prot."
        decimals={1}
        max={9999}
        value={value}
        onValueChange={(v) => {
          onValue(v);
          setValue(v);
        }}
      />
      <button onClick={() => setValue(9)}>recalculer</button>
    </>
  );
}

describe('NumberField', () => {
  it('affiche la valeur avec la virgule, sous un libellé court mais un nom accessible complet', () => {
    render(<Controlled />);
    const input = screen.getByRole('textbox', { name: 'Protéines (g)' });
    expect(input).toHaveValue('8,1');
    expect(input).toHaveAttribute('inputmode', 'decimal');
    expect(screen.getByText('Prot.')).toHaveAttribute('aria-hidden', 'true');
  });
  it('transmet chaque valeur valide, et pas les autres', async () => {
    const onValue = vi.fn();
    render(<Controlled onValue={onValue} />);
    const input = screen.getByRole('textbox', { name: 'Protéines (g)' });
    await userEvent.clear(input);
    await userEvent.type(input, '12,5');
    expect(onValue).toHaveBeenLastCalledWith(12.5);
    expect(input).toHaveValue('12,5');
    await userEvent.type(input, '5');
    expect(input).toHaveValue('12,55');
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(screen.getByText('Une décimale maximum.')).toBeInTheDocument();
    expect(onValue).toHaveBeenLastCalledWith(12.5);
  });
  it('garde « 8, » pendant la frappe', async () => {
    render(<Controlled initial={null} />);
    const input = screen.getByRole('textbox', { name: 'Protéines (g)' });
    await userEvent.type(input, '8,');
    expect(input).toHaveValue('8,');
    expect(input).not.toHaveAttribute('aria-invalid');
  });
  it('suit une valeur changée de l’extérieur', async () => {
    render(<Controlled />);
    await userEvent.click(screen.getByText('recalculer'));
    expect(screen.getByRole('textbox', { name: 'Protéines (g)' })).toHaveValue('9');
  });
  it('signale un champ requis vidé', async () => {
    render(
      <NumberField label="Quantité (g)" decimals={1} max={5000} positive required value={60} onValueChange={() => {}} />,
    );
    await userEvent.clear(screen.getByRole('textbox', { name: 'Quantité (g)' }));
    expect(screen.getByText('Saisis une valeur.')).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/ui/NumberField.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 4: Écrire `NumberField`**

`src/ui/NumberField.tsx` :

```tsx
import { useId, useState, type ChangeEvent } from 'react';
import { amountToText, parseAmount, type AmountRules } from './numberInput';

interface NumberFieldProps extends AmountRules {
  /** Nom accessible complet (« Protéines (g) »). */
  label: string;
  /** Libellé visible plus court ; le nom complet reste annoncé. */
  shortLabel?: string;
  /** Libellé seulement annoncé, pas affiché. */
  hideLabel?: boolean;
  value: number | null;
  /** Appelé pour chaque saisie valide, et seulement pour celles-là. */
  onValueChange: (value: number | null) => void;
  unit?: string;
  hint?: string;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
}

/**
 * Champ numérique au clavier français. Le texte saisi reste tel quel pendant la frappe (« 8, ») ;
 * une valeur changée de l'extérieur (recalcul, « Rétablir ») remplace le texte.
 */
export function NumberField({
  label,
  shortLabel,
  hideLabel = false,
  value,
  onValueChange,
  unit,
  hint,
  placeholder,
  className,
  inputClassName = '',
  ...rules
}: NumberFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const [text, setText] = useState(() => amountToText(value));
  const [shown, setShown] = useState(value);
  const [error, setError] = useState<string | null>(null);

  // Ajustement pendant le rendu (et non dans un effet) : pas de rendu intermédiaire périmé.
  if (!Object.is(value, shown)) {
    setShown(value);
    const parsed = parseAmount(text, rules);
    if (!parsed.ok || parsed.value !== value) {
      setText(amountToText(value));
      setError(null);
    }
  }

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.value;
    setText(next);
    const parsed = parseAmount(next, rules);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setShown(parsed.value);
    if (!Object.is(parsed.value, value)) onValueChange(parsed.value);
  }

  const message = error ?? hint;
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'mb-1 block text-xs font-semibold text-mut'}
      >
        {shortLabel && !hideLabel ? (
          <>
            <span aria-hidden="true">{shortLabel}</span>
            <span className="sr-only">{label}</span>
          </>
        ) : (
          label
        )}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={rules.decimals === 0 ? 'numeric' : 'decimal'}
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          onChange={handleChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`h-11 w-full rounded-control border border-field-line bg-bg px-3 text-base font-semibold tabular-nums text-ink outline-hidden transition-colors duration-200 placeholder:text-mut focus-visible:border-brand-to focus-visible:ring-2 focus-visible:ring-brand-from/40 aria-invalid:border-status-bad ${unit ? 'pr-9' : ''} ${inputClassName}`}
        />
        {unit && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm font-semibold text-mut"
          >
            {unit}
          </span>
        )}
      </div>
      {message && (
        <p
          id={messageId}
          className={error ? 'mt-1 text-xs font-semibold text-status-bad-ink' : 'mt-1 text-xs text-mut'}
        >
          {message}
        </p>
      )}
    </div>
  );
}
```

Run: `npx vitest run src/ui/NumberField.test.tsx`
Expected: PASS.

- [ ] **Step 5: Tester pastilles, onglets et pas de quantité**

`src/ui/Chip.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Sun, Sunrise } from 'lucide-react';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { Chip, ChipGroup } from './Chip';

const OPTIONS = [
  { value: 'breakfast', label: 'Petit-déj', icon: Sunrise },
  { value: 'lunch', label: 'Déjeuner', icon: Sun },
  { value: 'dinner', label: 'Dîner' },
] as const;

function Group() {
  const [value, setValue] = useState<'breakfast' | 'lunch' | 'dinner'>('lunch');
  return <ChipGroup label="Moment du repas" options={OPTIONS} value={value} onChange={setValue} />;
}

describe('Chip', () => {
  it('annonce son état pressé', async () => {
    const onClick = vi.fn();
    render(
      <Chip selected onClick={onClick}>
        100 g
      </Chip>,
    );
    const chip = screen.getByRole('button', { name: '100 g' });
    expect(chip).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(chip);
    expect(onClick).toHaveBeenCalled();
  });
});

describe('ChipGroup', () => {
  it('est un groupe radio : un seul choix, au clic ou aux flèches', async () => {
    render(<Group />);
    expect(screen.getByRole('radiogroup', { name: 'Moment du repas' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Déjeuner' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Petit-déj' })).toHaveAttribute('tabindex', '-1');
    await userEvent.click(screen.getByRole('radio', { name: 'Dîner' }));
    expect(screen.getByRole('radio', { name: 'Dîner' })).toBeChecked();
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('radio', { name: 'Petit-déj' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Petit-déj' })).toHaveFocus();
    await userEvent.keyboard('{ArrowLeft}');
    expect(screen.getByRole('radio', { name: 'Dîner' })).toBeChecked();
  });
});
```

`src/ui/Segmented.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { panelId, Segmented, tabId } from './Segmented';

const TABS = [
  { value: 'foods', label: 'Aliments' },
  { value: 'quick', label: 'Saisie rapide' },
  { value: 'favorites', label: 'Favoris' },
] as const;

function Harness() {
  const [tab, setTab] = useState<'foods' | 'quick' | 'favorites'>('foods');
  return (
    <>
      <Segmented label="Mode de saisie" idPrefix="t" options={TABS} value={tab} onChange={setTab} />
      <div role="tabpanel" id={panelId('t', tab)} aria-labelledby={tabId('t', tab)}>
        panneau {tab}
      </div>
    </>
  );
}

describe('Segmented', () => {
  it('se comporte comme des onglets liés à leur panneau', async () => {
    render(<Harness />);
    expect(screen.getByRole('tablist', { name: 'Mode de saisie' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Aliments' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Aliments' })).toHaveTextContent('panneau foods');
    await userEvent.click(screen.getByRole('tab', { name: 'Favoris' }));
    expect(screen.getByRole('tabpanel', { name: 'Favoris' })).toHaveTextContent('panneau favorites');
    await userEvent.keyboard('{ArrowRight}');
    expect(screen.getByRole('tab', { name: 'Aliments' })).toHaveFocus();
    expect(screen.getByRole('tab', { name: 'Aliments' })).toHaveAttribute('aria-selected', 'true');
  });
});
```

`src/ui/QuantityStepper.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { QuantityStepper } from './QuantityStepper';

function Harness({ initial = 40, portion = 40 as number | null, onChange = vi.fn() }) {
  const [value, setValue] = useState(initial);
  return (
    <QuantityStepper
      value={value}
      portionG={portion}
      onChange={(q) => {
        onChange(q);
        setValue(q);
      }}
    />
  );
}

describe('QuantityStepper', () => {
  it('ajoute et retire 10 g', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Plus 10 g' }));
    expect(screen.getByRole('textbox', { name: 'Quantité (g)' })).toHaveValue('50');
    await userEvent.click(screen.getByRole('button', { name: 'Moins 10 g' }));
    await userEvent.click(screen.getByRole('button', { name: 'Moins 10 g' }));
    expect(screen.getByRole('textbox', { name: 'Quantité (g)' })).toHaveValue('30');
  });
  it('ne descend pas à 0 et ne dépasse pas 5 000 g', () => {
    const { unmount } = render(<Harness initial={10} />);
    expect(screen.getByRole('button', { name: 'Moins 10 g' })).toBeDisabled();
    unmount();
    render(<Harness initial={4995} />);
    expect(screen.getByRole('button', { name: 'Plus 10 g' })).toBeDisabled();
  });
  it('propose la portion habituelle puis 50, 100 et 150 g', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const chips = screen.getAllByRole('button').filter((b) => b.hasAttribute('aria-pressed'));
    expect(chips.map((c) => c.textContent).sort()).toEqual(
      ['100 g', '150 g', '40 g · portion', '50 g'].sort(),
    );
    expect(screen.getByRole('button', { name: '40 g · portion' })).toHaveAttribute('aria-pressed', 'true');
    await userEvent.click(screen.getByRole('button', { name: '150 g' }));
    expect(onChange).toHaveBeenLastCalledWith(150);
  });
  it('ne répète pas une portion égale à un raccourci', () => {
    render(<Harness initial={100} portion={100} />);
    expect(screen.getAllByRole('button', { name: /^100 g/ })).toHaveLength(1);
    expect(screen.getByRole('button', { name: '100 g · portion' })).toBeInTheDocument();
  });
  it('accepte une quantité saisie au clavier', async () => {
    const onChange = vi.fn();
    render(<Harness onChange={onChange} />);
    const input = screen.getByRole('textbox', { name: 'Quantité (g)' });
    await userEvent.clear(input);
    await userEvent.type(input, '60');
    expect(onChange).toHaveBeenLastCalledWith(60);
  });
});
```

Run: `npx vitest run src/ui/Chip.test.tsx src/ui/Segmented.test.tsx src/ui/QuantityStepper.test.tsx`
Expected: FAIL (modules introuvables).

- [ ] **Step 6: Écrire `roving.ts`, `Chip`, `Segmented` et `QuantityStepper`**

`src/ui/roving.ts` :

```ts
import type { KeyboardEvent } from 'react';

const DELTAS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Navigation aux flèches dans un groupe à sélection unique (radios, onglets) : sélectionne
 * l'option voisine (en boucle) et lui donne le focus. Les options portent `data-value`.
 */
export function rovingKeyDown<T extends string>(
  event: KeyboardEvent<HTMLElement>,
  values: readonly T[],
  current: T,
  onChange: (value: T) => void,
): void {
  const delta = DELTAS[event.key];
  if (!delta) return;
  event.preventDefault();
  const index = values.indexOf(current);
  const next = values[(index + delta + values.length) % values.length];
  onChange(next);
  event.currentTarget.querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus();
}
```

`src/ui/Chip.tsx` :

```tsx
import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { rovingKeyDown } from './roving';

const BASE =
  'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to';
const ON = 'border-transparent bg-ink text-bg';
const OFF = 'border-line bg-card text-ink hover:border-field-line';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** Pastille cliquable (raccourci) ; `selected` est annoncé par `aria-pressed`. */
export function Chip({ selected = false, className = '', type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`${BASE} ${selected ? ON : OFF} ${className}`}
      {...rest}
    />
  );
}

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface ChipGroupProps<T extends string> {
  label: string;
  options: readonly ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Choix unique parmi des pastilles : un groupe radio (flèches pour changer). */
export function ChipGroup<T extends string>({ label, options, value, onChange }: ChipGroupProps<T>) {
  const values = options.map((option) => option.value);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={(event) => rovingKeyDown(event, values, value, onChange)}
      className="flex flex-wrap gap-2"
    >
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => {
        const checked = optionValue === value;
        return (
          <button
            key={optionValue}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            data-value={optionValue}
            onClick={() => onChange(optionValue)}
            className={`${BASE} ${checked ? ON : OFF}`}
          >
            {Icon && <Icon aria-hidden className="size-4" />}
            {optionLabel}
          </button>
        );
      })}
    </div>
  );
}
```

`src/ui/Segmented.tsx` :

```tsx
import { rovingKeyDown } from './roving';

export function tabId(prefix: string, value: string): string {
  return `${prefix}-tab-${value}`;
}

export function panelId(prefix: string, value: string): string {
  return `${prefix}-panel-${value}`;
}

interface SegmentedProps<T extends string> {
  label: string;
  /** Préfixe des identifiants des onglets et des panneaux (`tabId`, `panelId`). */
  idPrefix: string;
  options: readonly { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

/** Sélecteur segmenté à sémantique d'onglets ; le panneau porte `id={panelId(…)}`. */
export function Segmented<T extends string>({ label, idPrefix, options, value, onChange }: SegmentedProps<T>) {
  const values = options.map((option) => option.value);
  return (
    <div
      role="tablist"
      aria-label={label}
      onKeyDown={(event) => rovingKeyDown(event, values, value, onChange)}
      className="grid auto-cols-fr grid-flow-col gap-1 rounded-control bg-track p-1"
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <button
            key={option.value}
            id={tabId(idPrefix, option.value)}
            type="button"
            role="tab"
            aria-selected={selected}
            aria-controls={panelId(idPrefix, option.value)}
            tabIndex={selected ? 0 : -1}
            data-value={option.value}
            onClick={() => onChange(option.value)}
            className={`min-h-11 cursor-pointer rounded-[10px] px-2 text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to ${selected ? 'bg-card text-ink shadow-card' : 'text-mut hover:text-ink'}`}
          >
            {option.label}
          </button>
        );
      })}
    </div>
  );
}
```

`src/ui/QuantityStepper.tsx` :

```tsx
import { Minus, Plus } from 'lucide-react';
import { MAX_QUANTITY_G } from '../domain/limits';
import { Chip } from './Chip';
import { formatNumber } from './format';
import { NumberField } from './NumberField';

interface QuantityStepperProps {
  /** Quantité en grammes, > 0. */
  value: number;
  onChange: (quantityG: number) => void;
  /** Portion habituelle de l'aliment, proposée en premier raccourci. */
  portionG?: number | null;
  step?: number;
}

const SHORTCUTS_G = [50, 100, 150];
const STEP_BUTTON =
  'grid size-12 shrink-0 cursor-pointer place-items-center rounded-control bg-track text-ink transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to disabled:cursor-not-allowed disabled:opacity-40';

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Quantité en grammes : −/+ par pas de 10 g, saisie directe, raccourcis portion / 50 / 100 / 150 g. */
export function QuantityStepper({ value, onChange, portionG = null, step = 10 }: QuantityStepperProps) {
  const shortcuts = [...new Set([...(portionG ? [portionG] : []), ...SHORTCUTS_G])];
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label={`Moins ${step} g`}
          disabled={value <= step}
          onClick={() => onChange(roundTenth(value - step))}
          className={STEP_BUTTON}
        >
          <Minus aria-hidden className="size-5" />
        </button>
        <NumberField
          label="Quantité (g)"
          hideLabel
          decimals={1}
          max={MAX_QUANTITY_G}
          positive
          required
          value={value}
          onValueChange={(quantity) => {
            if (quantity !== null) onChange(quantity);
          }}
          unit="g"
          className="w-32"
          inputClassName="h-14 text-center font-head text-3xl font-bold"
        />
        <button
          type="button"
          aria-label={`Plus ${step} g`}
          disabled={value + step > MAX_QUANTITY_G}
          onClick={() => onChange(roundTenth(value + step))}
          className={STEP_BUTTON}
        >
          <Plus aria-hidden className="size-5" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {shortcuts.map((grams) => (
          <Chip key={grams} selected={value === grams} onClick={() => onChange(grams)}>
            {formatNumber(grams, 1)} g{grams === portionG ? ' · portion' : ''}
          </Chip>
        ))}
      </div>
    </div>
  );
}
```

Run: `npx vitest run src/ui/Chip.test.tsx src/ui/Segmented.test.tsx src/ui/QuantityStepper.test.tsx`
Expected: PASS.

- [ ] **Step 7: Tester puis écrire `SwipeRow`**

`src/ui/SwipeRow.test.tsx` :

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { SwipeRow } from './SwipeRow';

function setup() {
  const onSwipe = vi.fn();
  const onClick = vi.fn();
  render(
    <SwipeRow onSwipe={onSwipe} actionLabel="Supprimer">
      <button onClick={onClick}>Déjeuner</button>
    </SwipeRow>,
  );
  const button = screen.getByRole('button', { name: 'Déjeuner' });
  const row = button.parentElement!;
  return { onSwipe, onClick, button, row };
}

function swipe(row: HTMLElement, toX: number) {
  fireEvent.pointerDown(row, { clientX: 300, clientY: 20, pointerId: 1 });
  fireEvent.pointerMove(row, { clientX: toX, clientY: 22, pointerId: 1 });
  fireEvent.pointerUp(row, { clientX: toX, clientY: 22, pointerId: 1 });
}

describe('SwipeRow', () => {
  it('déclenche l’action quand on glisse assez loin vers la gauche', () => {
    const { onSwipe, row } = setup();
    swipe(row, 150);
    expect(onSwipe).toHaveBeenCalledTimes(1);
    expect(row.style.transform).toBe('translateX(0px)');
  });
  it('revient en place après un petit glissement', () => {
    const { onSwipe, row } = setup();
    swipe(row, 250);
    expect(onSwipe).not.toHaveBeenCalled();
    expect(row.style.transform).toBe('translateX(0px)');
  });
  it('ignore un glissement vers la droite ou vertical', () => {
    const { onSwipe, row } = setup();
    swipe(row, 500);
    fireEvent.pointerDown(row, { clientX: 300, clientY: 20, pointerId: 1 });
    fireEvent.pointerMove(row, { clientX: 290, clientY: 120, pointerId: 1 });
    fireEvent.pointerMove(row, { clientX: 100, clientY: 130, pointerId: 1 });
    fireEvent.pointerUp(row, { clientX: 100, clientY: 130, pointerId: 1 });
    expect(onSwipe).not.toHaveBeenCalled();
  });
  it('laisse passer un simple appui, mais pas le clic qui suit un glissement', () => {
    const { onClick, button, row } = setup();
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    swipe(row, 250);
    fireEvent.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
  });
});
```

`src/ui/SwipeRow.tsx` :

```tsx
import { Trash2 } from 'lucide-react';
import { useRef, useState, type MouseEvent, type PointerEvent, type ReactNode } from 'react';

interface SwipeRowProps {
  children: ReactNode;
  /** Appelé quand la ligne est glissée assez loin vers la gauche. */
  onSwipe: () => void;
  /** Texte révélé sous la ligne (décoratif : l'action doit exister ailleurs pour le clavier). */
  actionLabel: string;
}

const THRESHOLD_PX = 96;
const DEAD_ZONE_PX = 8;

/** Ligne qui se glisse vers la gauche pour révéler une action (suppression). */
export function SwipeRow({ children, onSwipe, actionLabel }: SwipeRowProps) {
  const [offset, setOffset] = useState(0);
  const [dragging, setDragging] = useState(false);
  const start = useRef<{ x: number; y: number } | null>(null);
  const moved = useRef(false);
  // Copie du décalage lisible au relâchement, même si React n'a pas encore rendu le dernier mouvement.
  const lastOffset = useRef(0);

  function onPointerDown(event: PointerEvent<HTMLDivElement>) {
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    start.current = { x: event.clientX, y: event.clientY };
    moved.current = false;
  }

  function onPointerMove(event: PointerEvent<HTMLDivElement>) {
    if (!start.current) return;
    const dx = event.clientX - start.current.x;
    const dy = event.clientY - start.current.y;
    if (!moved.current) {
      if (Math.abs(dx) < DEAD_ZONE_PX && Math.abs(dy) < DEAD_ZONE_PX) return;
      if (Math.abs(dy) > Math.abs(dx)) {
        start.current = null; // défilement vertical : on laisse faire la page
        return;
      }
      moved.current = true;
      setDragging(true);
      try {
        event.currentTarget.setPointerCapture(event.pointerId);
      } catch {
        // Pointeur déjà relâché ou capture non prise en charge : le glissement marche sans.
      }
    }
    lastOffset.current = Math.min(0, dx);
    setOffset(lastOffset.current);
  }

  function onPointerEnd() {
    if (start.current && lastOffset.current <= -THRESHOLD_PX) onSwipe();
    start.current = null;
    lastOffset.current = 0;
    setDragging(false);
    setOffset(0);
  }

  function onClickCapture(event: MouseEvent<HTMLDivElement>) {
    if (!moved.current) return;
    moved.current = false;
    event.preventDefault();
    event.stopPropagation();
  }

  return (
    <div className="relative overflow-hidden rounded-tile">
      <div
        aria-hidden
        className="absolute inset-0 flex items-center justify-end gap-2 bg-status-bad-bg px-5 text-sm font-bold text-status-bad-ink"
      >
        <Trash2 className="size-5" />
        {actionLabel}
      </div>
      <div
        className={`relative touch-pan-y bg-card ${dragging ? '' : 'transition-transform duration-200 ease-out motion-reduce:transition-none'}`}
        style={{ transform: `translateX(${offset}px)` }}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerEnd}
        onPointerCancel={onPointerEnd}
        onClickCapture={onClickCapture}
      >
        {children}
      </div>
    </div>
  );
}
```

`onPointerCancel` réutilise `onPointerEnd` : un geste annulé par le navigateur ne doit pas supprimer si le seuil n'est pas atteint ; s'il l'est, c'est bien l'intention de l'utilisateur.

Run: `npx vitest run src/ui/SwipeRow.test.tsx`
Expected: PASS.

- [ ] **Step 8: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/ui
git commit -m "feat(ui): champs numériques, quantité, pastilles, onglets et glissement" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: Éléments de l'écran Jour — date du jour, bandeau de 7 jours, carte, tuiles et liste des repas

**Files:**
- Create: `src/test/fixtures.ts`
- Create: `src/features/today/useToday.ts`, `src/features/today/useToday.test.ts`
- Create: `src/features/today/dayLabels.ts`, `src/features/today/dayLabels.test.ts`
- Create: `src/features/today/WeekStrip.tsx`, `src/features/today/WeekStrip.test.tsx`
- Create: `src/features/today/DaySummaryCard.tsx`, `src/features/today/DaySummaryCard.test.tsx`
- Create: `src/features/today/NutrientTiles.tsx`, `src/features/today/NutrientTiles.test.tsx`
- Create: `src/features/entry/slotStyle.ts`
- Create: `src/features/today/MealList.tsx`, `src/features/today/MealList.test.tsx`

- [ ] **Step 1: Données de test partagées**

`src/test/fixtures.ts` (utilisé par les tests des tâches 12 à 18, jamais par l'app) :

```ts
import type { Food } from '../domain/foods';
import type { Goal } from '../domain/goals';
import type { Meal, MealItem } from '../domain/meals';
import type { Nutrients } from '../domain/nutrients';
import type { IsoDate } from '../domain/period';
import type { MealSlot } from '../domain/slots';

/** Mercredi 9 décembre 2026 : semaine du lundi 7 au dimanche 13. */
export const TODAY: IsoDate = '2026-12-09';
export const YESTERDAY: IsoDate = '2026-12-08';

export const GOAL_VALUES: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
export const GOAL: Goal = { effectiveFrom: '2026-12-01', values: GOAL_VALUES };

export const OATS: Food = {
  id: 'f-oats',
  name: 'Flocons d’avoine',
  category: 'feculents',
  per100g: { kcal: 367, protein: 13.5, fat: 7, carbs: 59 },
  defaultPortionG: 40,
  archived: false,
};
export const EGG: Food = {
  id: 'f-egg',
  name: 'Œuf entier',
  category: 'proteines',
  per100g: { kcal: 140, protein: 12.5, fat: 9.9, carbs: 0.7 },
  defaultPortionG: 60,
  archived: false,
};
export const MILK: Food = {
  id: 'f-milk',
  name: 'Lait demi-écrémé',
  category: 'laitiers',
  per100g: { kcal: 46, protein: 3.3, fat: 1.6, carbs: 4.8 },
  defaultPortionG: 250,
  archived: false,
};
export const OLD_BREAD: Food = {
  id: 'f-old',
  name: 'Pain de mie',
  category: 'feculents',
  per100g: { kcal: 260, protein: 8, fat: 4, carbs: 48 },
  defaultPortionG: null,
  archived: true,
};
export const FOODS: Food[] = [OATS, EGG, MILK, OLD_BREAD];

/** 60 g de flocons d'avoine : le critère d'acceptation 13.2 de la spec. */
export const OATS_60G: MealItem = {
  foodId: OATS.id,
  label: OATS.name,
  quantityG: 60,
  values: { kcal: 220, protein: 8.1, fat: 4.2, carbs: 35.4 },
  overridden: [],
};

export function quickItem(label: string, kcal: number): MealItem {
  return {
    foodId: null,
    label,
    quantityG: null,
    values: { kcal, protein: 10, fat: 5, carbs: 20 },
    overridden: [],
  };
}

export function meal(
  id: string,
  slot: MealSlot,
  items: MealItem[],
  { eatenOn = TODAY, createdAt = `${TODAY}T08:00:00Z` }: { eatenOn?: IsoDate; createdAt?: string } = {},
): Meal {
  return { id, eatenOn, slot, name: null, items, createdAt };
}
```

- [ ] **Step 2: Écrire les tests de `useToday` et des libellés de date**

`src/features/today/useToday.test.ts` :

```ts
import { act, renderHook } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { useToday } from './useToday';

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime(new Date(2026, 11, 9, 23, 59, 30));
});
afterEach(() => vi.useRealTimers());

describe('useToday', () => {
  it('donne la date locale et passe au lendemain après minuit', () => {
    const { result } = renderHook(() => useToday());
    expect(result.current).toBe('2026-12-09');
    act(() => vi.advanceTimersByTime(60_000));
    expect(result.current).toBe('2026-12-10');
  });
  it('se met à jour quand on revient sur l’app', () => {
    const { result } = renderHook(() => useToday());
    vi.setSystemTime(new Date(2026, 11, 11, 8, 0));
    act(() => {
      document.dispatchEvent(new Event('visibilitychange'));
    });
    expect(result.current).toBe('2026-12-11');
  });
});
```

`src/features/today/dayLabels.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { daysOf, weekOf } from '../../domain/period';
import { dayOfMonth, dayPath, dayTitle, longDate, weekdayInitial, weekLabel } from './dayLabels';

describe('libellés de date', () => {
  it('écrit la date en toutes lettres, avec l’année seulement si elle diffère', () => {
    expect(longDate('2026-12-09', '2026-12-09')).toBe('Mercredi 9 décembre');
    expect(longDate('2025-12-31', '2026-01-02')).toBe('Mercredi 31 décembre 2025');
  });
  it('titre le jour : aujourd’hui, hier, puis la date', () => {
    expect(dayTitle('2026-12-09', '2026-12-09')).toBe('Aujourd’hui');
    expect(dayTitle('2026-12-08', '2026-12-09')).toBe('Hier');
    expect(dayTitle('2026-12-01', '2026-12-09')).toBe('Mardi 1er décembre');
  });
  it('nomme la semaine par son lundi', () => {
    expect(weekLabel('2026-12-07', '2026-12-09')).toBe('Semaine du 7 décembre');
    expect(weekLabel('2025-12-29', '2026-01-02')).toBe('Semaine du 29 décembre 2025');
  });
  it('donne l’initiale du jour et le numéro du mois', () => {
    expect(daysOf(weekOf('2026-12-09')).map(weekdayInitial)).toEqual([
      'L',
      'M',
      'M',
      'J',
      'V',
      'S',
      'D',
    ]);
    expect(dayOfMonth('2026-12-07')).toBe('7');
  });
  it('mène à l’accueil pour aujourd’hui, à /jour/… sinon', () => {
    expect(dayPath('2026-12-09', '2026-12-09')).toBe('/');
    expect(dayPath('2026-12-08', '2026-12-09')).toBe('/jour/2026-12-08');
  });
});
```

Run: `npx vitest run src/features/today/useToday.test.ts src/features/today/dayLabels.test.ts`
Expected: FAIL (modules introuvables).

- [ ] **Step 3: Écrire `useToday` et `dayLabels`**

`src/features/today/useToday.ts` :

```ts
import { useEffect, useState } from 'react';
import { toIsoDate, type IsoDate } from '../../domain/period';

/**
 * Date locale du jour. Vérifiée chaque minute et au retour sur l'app : une app restée ouverte
 * passe au lendemain sans rechargement.
 */
export function useToday(): IsoDate {
  const [today, setToday] = useState(() => toIsoDate(new Date()));
  useEffect(() => {
    const refresh = () => setToday(toIsoDate(new Date()));
    const timer = setInterval(refresh, 60_000);
    document.addEventListener('visibilitychange', refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener('visibilitychange', refresh);
    };
  }, []);
  return today;
}
```

`src/features/today/dayLabels.ts` :

```ts
import { format } from 'date-fns';
import { fr } from 'date-fns/locale';
import { addDaysIso, fromIsoDate, type IsoDate } from '../../domain/period';

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function sameYear(date: IsoDate, today: IsoDate): boolean {
  return date.slice(0, 4) === today.slice(0, 4);
}

/** « Mercredi 9 décembre », « Mardi 1er décembre » ; l'année quand elle diffère de celle d'aujourd'hui. */
export function longDate(date: IsoDate, today: IsoDate): string {
  const pattern = sameYear(date, today) ? 'EEEE do MMMM' : 'EEEE do MMMM yyyy';
  return capitalize(format(fromIsoDate(date), pattern, { locale: fr }));
}

/** « Semaine du 7 décembre », à partir du lundi de la semaine. */
export function weekLabel(start: IsoDate, today: IsoDate): string {
  const pattern = sameYear(start, today) ? 'do MMMM' : 'do MMMM yyyy';
  return `Semaine du ${format(fromIsoDate(start), pattern, { locale: fr })}`;
}

/** Titre de l'écran Jour. */
export function dayTitle(date: IsoDate, today: IsoDate): string {
  if (date === today) return 'Aujourd’hui';
  if (date === addDaysIso(today, -1)) return 'Hier';
  return longDate(date, today);
}

/** « L », « M », « M », « J »… */
export function weekdayInitial(date: IsoDate): string {
  return format(fromIsoDate(date), 'EEEEE', { locale: fr });
}

export function dayOfMonth(date: IsoDate): string {
  return format(fromIsoDate(date), 'd');
}

/** Adresse de l'écran Jour pour `date` : l'accueil pour aujourd'hui. */
export function dayPath(date: IsoDate, today: IsoDate): string {
  return date === today ? '/' : `/jour/${date}`;
}
```

Run: `npx vitest run src/features/today/useToday.test.ts src/features/today/dayLabels.test.ts`
Expected: PASS.

- [ ] **Step 4: Tester le bandeau de 7 jours**

`src/features/today/WeekStrip.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { daysOf, weekOf } from '../../domain/period';
import { evaluateDays } from '../../domain/stats';
import { GOAL_VALUES, TODAY, YESTERDAY } from '../../test/fixtures';
import { WeekStrip } from './WeekStrip';

const DAYS = evaluateDays(
  daysOf(weekOf(TODAY)),
  [{ day: '2026-12-07', totals: GOAL_VALUES, entriesCount: 3, goal: GOAL_VALUES }],
  TODAY,
);

function renderStrip(selected = TODAY) {
  return render(
    <MemoryRouter>
      <WeekStrip days={DAYS} selected={selected} today={TODAY} />
    </MemoryRouter>,
  );
}

describe('WeekStrip', () => {
  it('donne un lien par jour passé, avec son statut en texte', () => {
    renderStrip();
    expect(screen.getByRole('navigation', { name: 'Jours de la semaine' })).toBeInTheDocument();
    expect(screen.getAllByRole('link')).toHaveLength(3);
    expect(screen.getByRole('link', { name: 'Lundi 7 décembre, Dans la cible' })).toHaveAttribute(
      'href',
      '/jour/2026-12-07',
    );
    expect(screen.getByRole('link', { name: 'Mardi 8 décembre, Rien saisi' })).toHaveAttribute(
      'href',
      '/jour/2026-12-08',
    );
    expect(
      screen.getByRole('link', { name: 'Mercredi 9 décembre, Rien saisi, en cours' }),
    ).toHaveAttribute('href', '/');
  });
  it('ne rend pas les jours à venir cliquables', () => {
    renderStrip();
    expect(screen.getByText('Jeudi 10 décembre, à venir').closest('[aria-disabled]')).not.toBeNull();
  });
  it('marque le jour affiché', () => {
    renderStrip(YESTERDAY);
    expect(screen.getByRole('link', { name: /^Mardi 8 décembre/ })).toHaveAttribute(
      'aria-current',
      'date',
    );
    expect(screen.getByRole('link', { name: /^Mercredi 9 décembre/ })).not.toHaveAttribute(
      'aria-current',
    );
  });
});
```

Run: `npx vitest run src/features/today/WeekStrip.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 5: Écrire `WeekStrip`**

`src/features/today/WeekStrip.tsx` :

```tsx
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { IsoDate } from '../../domain/period';
import type { DayEvaluation } from '../../domain/stats';
import { STATUS_STYLE } from '../../ui/status';
import { dayOfMonth, dayPath, longDate, weekdayInitial } from './dayLabels';

interface WeekStripProps {
  /** Les 7 jours de la semaine affichée, du lundi au dimanche. */
  days: readonly DayEvaluation[];
  selected: IsoDate;
  today: IsoDate;
}

const CELL =
  'flex min-h-16 flex-col items-center justify-center gap-1 rounded-tile transition-colors duration-200';

/** Bandeau des 7 jours : initiale, numéro et pastille de statut ; le statut est aussi dit en texte. */
export function WeekStrip({ days, selected, today }: WeekStripProps) {
  return (
    <nav aria-label="Jours de la semaine" className="min-w-0 flex-1">
      <ol className="grid grid-cols-7 gap-1">
        {days.map(({ day, status, future, inProgress }) => {
          const description = future
            ? `${longDate(day, today)}, à venir`
            : `${longDate(day, today)}, ${STATUS_STYLE[status].label}${inProgress ? ', en cours' : ''}`;
          const content: ReactNode = (
            <>
              <span aria-hidden className="text-[11px] font-bold uppercase opacity-80">
                {weekdayInitial(day)}
              </span>
              <span aria-hidden className="font-head text-base font-bold tabular-nums">
                {dayOfMonth(day)}
              </span>
              <span
                aria-hidden
                className={`size-1.5 rounded-full ${future ? 'bg-transparent' : STATUS_STYLE[status].dot}`}
              />
              <span className="sr-only">{description}</span>
            </>
          );
          const isSelected = day === selected;
          return (
            <li key={day}>
              {future ? (
                <span aria-disabled="true" className={`${CELL} text-mut opacity-50`}>
                  {content}
                </span>
              ) : (
                <Link
                  to={dayPath(day, today)}
                  aria-current={isSelected ? 'date' : undefined}
                  className={`${CELL} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to ${isSelected ? 'bg-ink text-bg' : 'text-ink hover:bg-track'}`}
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
```

Run: `npx vitest run src/features/today/WeekStrip.test.tsx`
Expected: PASS.

- [ ] **Step 6: Tester la carte du jour et les tuiles**

`src/features/today/DaySummaryCard.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GOAL_VALUES } from '../../test/fixtures';
import { DaySummaryCard } from './DaySummaryCard';

const TOTALS = { kcal: 838, protein: 60.1, fat: 18.2, carbs: 95.4 };

describe('DaySummaryCard', () => {
  it('affiche les anneaux, les kcal restantes et le statut en cours', () => {
    render(<DaySummaryCard totals={TOTALS} goal={GOAL_VALUES} status="off_target" inProgress />);
    expect(
      screen.getByRole('img', {
        name: /^Énergie : 838 sur 1\s650 kcal, Protéines : 60,1 sur 100 g/,
      }),
    ).toBeInTheDocument();
    expect(screen.getByText('Restant')).toBeInTheDocument();
    expect(screen.getByText('812')).toBeInTheDocument();
    expect(screen.getByText(/^sur 1\s650 kcal$/)).toBeInTheDocument();
    expect(screen.getByText('En cours · Écart')).toBeInTheDocument();
  });
  it('annonce un dépassement', () => {
    render(
      <DaySummaryCard
        totals={{ ...TOTALS, kcal: 1800 }}
        goal={GOAL_VALUES}
        status="close"
        inProgress={false}
      />,
    );
    expect(screen.getByText('Dépassement')).toBeInTheDocument();
    expect(screen.getByText('+150')).toBeInTheDocument();
    expect(screen.getByText('Proche')).toBeInTheDocument();
  });
  it('dit « Rien saisi » sans « En cours » pour un jour vide', () => {
    render(
      <DaySummaryCard
        totals={{ kcal: 0, protein: 0, fat: 0, carbs: 0 }}
        goal={GOAL_VALUES}
        status="empty"
        inProgress
      />,
    );
    expect(screen.getByText('Rien saisi')).toBeInTheDocument();
  });
  it('sans objectif ce jour-là, affiche seulement le consommé', () => {
    render(<DaySummaryCard totals={TOTALS} goal={null} status="empty" inProgress={false} />);
    expect(screen.queryByRole('img')).toBeNull();
    expect(screen.getByText('Consommé')).toBeInTheDocument();
    expect(screen.getByText('Aucun objectif ce jour-là.')).toBeInTheDocument();
  });
});
```

`src/features/today/NutrientTiles.test.tsx` :

```tsx
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GOAL_VALUES } from '../../test/fixtures';
import { NutrientTiles } from './NutrientTiles';

const TOTALS = { kcal: 838, protein: 60.1, fat: 18.2, carbs: 95.4, fiber: 12.5 };

describe('NutrientTiles', () => {
  it('affiche une tuile par macro', () => {
    render(<NutrientTiles totals={TOTALS} goal={GOAL_VALUES} extras={[]} />);
    const tiles = screen.getByRole('region', { name: 'Nutriments' });
    for (const label of ['Protéines', 'Lipides', 'Glucides']) {
      expect(within(tiles).getByText(label)).toBeInTheDocument();
    }
    expect(within(tiles).queryByText('Fibres')).toBeNull();
    expect(within(tiles).getByText('60,1')).toBeInTheDocument();
  });
  it('ajoute les nutriments supplémentaires activés, même sans objectif', () => {
    render(<NutrientTiles totals={TOTALS} goal={GOAL_VALUES} extras={['fiber', 'salt']} />);
    expect(screen.getByText('Fibres')).toBeInTheDocument();
    expect(screen.getByText('12,5')).toBeInTheDocument();
    expect(screen.getByText('Sel')).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/features/today/DaySummaryCard.test.tsx src/features/today/NutrientTiles.test.tsx`
Expected: FAIL (modules introuvables).

- [ ] **Step 7: Écrire la carte et les tuiles**

`src/features/today/DaySummaryCard.tsx` :

```tsx
import type { DayStatus } from '../../domain/dayStatus';
import { BASE_NUTRIENTS, NUTRIENT_LABELS, type Nutrients } from '../../domain/nutrients';
import { formatNumber } from '../../ui/format';
import { nutrientColor } from '../../ui/nutrientColors';
import { Rings, type RingDatum } from '../../ui/Rings';
import { STATUS_STYLE } from '../../ui/status';

interface DaySummaryCardProps {
  totals: Nutrients;
  /** `null` : aucun objectif ne s'applique à ce jour. */
  goal: Nutrients | null;
  status: DayStatus;
  inProgress: boolean;
}

/** Anneaux kcal, protéines, lipides, glucides (de l'extérieur vers l'intérieur). */
export function dayRings(totals: Nutrients, goal: Nutrients): RingDatum[] {
  return BASE_NUTRIENTS.map((key) => ({
    key,
    label: NUTRIENT_LABELS[key],
    unit: key === 'kcal' ? 'kcal' : 'g',
    value: totals[key],
    target: goal[key],
    ...nutrientColor(key),
  }));
}

const CARD = 'rounded-card bg-card p-4 shadow-card';

export function DaySummaryCard({ totals, goal, status, inProgress }: DaySummaryCardProps) {
  if (!goal) {
    return (
      <section aria-label="Résumé du jour" className={CARD}>
        <p className="text-xs font-semibold text-mut">Consommé</p>
        <p className="font-head text-4xl font-bold leading-none tabular-nums">
          {formatNumber(totals.kcal)}
          <span className="ml-1 font-body text-sm font-semibold text-mut">kcal</span>
        </p>
        <p className="mt-2 text-sm text-mut">Aucun objectif ce jour-là.</p>
      </section>
    );
  }

  const style = STATUS_STYLE[status];
  const badge = inProgress && status !== 'empty' ? `En cours · ${style.label}` : style.label;
  const remaining = goal.kcal - totals.kcal;
  return (
    <section aria-label="Résumé du jour" className={`flex items-center gap-4 ${CARD}`}>
      <Rings data={dayRings(totals, goal)} size={150} className="shrink-0" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-mut">{remaining >= 0 ? 'Restant' : 'Dépassement'}</p>
        <p className="font-head text-4xl font-bold leading-none tabular-nums">
          {remaining >= 0 ? formatNumber(remaining) : `+${formatNumber(-remaining)}`}
        </p>
        <p className="text-xs font-semibold text-mut">sur {formatNumber(goal.kcal)} kcal</p>
        <p className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${style.badge}`}>
          {badge}
        </p>
      </div>
    </section>
  );
}
```

`src/features/today/NutrientTiles.tsx` :

```tsx
import type { ExtraNutrient, NutrientKey, Nutrients } from '../../domain/nutrients';
import { NutrientTile } from '../../ui/NutrientTile';

interface NutrientTilesProps {
  totals: Nutrients;
  goal: Nutrients | null;
  /** Nutriments supplémentaires activés dans le profil. */
  extras: readonly ExtraNutrient[];
}

export function NutrientTiles({ totals, goal, extras }: NutrientTilesProps) {
  const keys: NutrientKey[] = ['protein', 'fat', 'carbs', ...extras];
  return (
    <section aria-label="Nutriments" className="grid grid-cols-3 gap-2.5">
      {keys.map((key) => (
        <NutrientTile key={key} nutrient={key} value={totals[key] ?? null} goal={goal?.[key] ?? null} />
      ))}
    </section>
  );
}
```

Run: `npx vitest run src/features/today/DaySummaryCard.test.tsx src/features/today/NutrientTiles.test.tsx`
Expected: PASS.

- [ ] **Step 8: Style des moments de la journée**

`src/features/entry/slotStyle.ts` :

```ts
import { Apple, Moon, Sun, Sunrise, type LucideIcon } from 'lucide-react';
import type { MealSlot } from '../../domain/slots';

export interface SlotStyle {
  icon: LucideIcon;
  /** Pastille de l'icône, clair et sombre. L'icône est toujours accompagnée du nom du moment. */
  tint: string;
  /** Fin du bouton principal : « Ajouter au petit-déjeuner ». */
  target: string;
  /** Libellé court des pastilles de choix. */
  short: string;
}

export const SLOT_STYLE: Readonly<Record<MealSlot, SlotStyle>> = Object.freeze({
  breakfast: {
    icon: Sunrise,
    tint: 'bg-[#ffefc7] text-[#92400e] dark:bg-[#f59e0b]/20 dark:text-[#fcd34d]',
    target: 'au petit-déjeuner',
    short: 'Petit-déj',
  },
  lunch: {
    icon: Sun,
    tint: 'bg-[#dff4fd] text-[#0369a1] dark:bg-[#0ea5e9]/20 dark:text-[#7dd3fc]',
    target: 'au déjeuner',
    short: 'Déjeuner',
  },
  snack: {
    icon: Apple,
    tint: 'bg-[#ffe7da] text-[#c2410c] dark:bg-[#ff8a5b]/20 dark:text-[#fdba74]',
    target: 'à la collation',
    short: 'Collation',
  },
  dinner: {
    icon: Moon,
    tint: 'bg-[#ede5ff] text-[#6d28d9] dark:bg-[#8b5cf6]/20 dark:text-[#c4b5fd]',
    target: 'au dîner',
    short: 'Dîner',
  },
});
```

Le variant `dark:` de Tailwind v4 suit `prefers-color-scheme`, comme les tokens.

- [ ] **Step 9: Tester la liste des repas**

`src/features/today/MealList.test.tsx` :

```tsx
import { fireEvent, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { meal, OATS_60G, quickItem } from '../../test/fixtures';
import { MealList } from './MealList';

const BREAKFAST = meal('m1', 'breakfast', [OATS_60G], { createdAt: '2026-12-09T07:00:00Z' });
const COFFEE = meal('m2', 'breakfast', [quickItem('Café au lait', 60)], {
  createdAt: '2026-12-09T07:05:00Z',
});
const DINNER = meal('m3', 'dinner', [quickItem('Soupe', 300), quickItem('Pain', 120)]);
const SNACK = meal('m4', 'snack', [quickItem('Pomme', 80)]);
const MEALS = [DINNER, COFFEE, SNACK, BREAKFAST];

function renderList(meals = MEALS, isToday = true) {
  const handlers = { onEdit: vi.fn(), onDelete: vi.fn(), onAdd: vi.fn() };
  render(<MealList meals={meals} isToday={isToday} {...handlers} />);
  return handlers;
}

describe('MealList', () => {
  it('groupe les repas par moment, dans l’ordre de la journée, avec sous-totaux', () => {
    renderList();
    expect(screen.getAllByRole('heading', { level: 3 }).map((h) => h.textContent)).toEqual([
      'Petit-déjeuner',
      'Collation',
      'Dîner',
    ]);
    expect(screen.getByText('280 kcal')).toBeInTheDocument(); // 220 + 60
    expect(screen.getByText('5 saisies')).toBeInTheDocument();
    const rows = screen.getAllByRole('button', { name: /^Modifier : / });
    expect(rows.map((r) => r.getAttribute('aria-label'))).toEqual([
      'Modifier : Flocons d’avoine, 220 kcal',
      'Modifier : Café au lait, 60 kcal',
      'Modifier : Pomme, 80 kcal',
      'Modifier : Soupe, Pain, 420 kcal',
    ]);
  });
  it('ouvre un repas au toucher', async () => {
    const { onEdit } = renderList();
    await userEvent.click(screen.getByRole('button', { name: 'Modifier : Pomme, 80 kcal' }));
    expect(onEdit).toHaveBeenCalledWith(SNACK);
  });
  it('supprime un repas glissé vers la gauche', () => {
    const { onDelete } = renderList();
    const row = screen.getByRole('button', { name: 'Modifier : Pomme, 80 kcal' }).parentElement!;
    fireEvent.pointerDown(row, { clientX: 300, clientY: 10, pointerId: 1 });
    fireEvent.pointerMove(row, { clientX: 120, clientY: 12, pointerId: 1 });
    fireEvent.pointerUp(row, { clientX: 120, clientY: 12, pointerId: 1 });
    expect(onDelete).toHaveBeenCalledWith(SNACK);
  });
  it('invite à saisir le premier repas du jour', async () => {
    const { onAdd } = renderList([]);
    expect(screen.getByText('Ajoute ton premier repas')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Saisir un repas' }));
    expect(onAdd).toHaveBeenCalled();
  });
  it('signale un jour passé sans saisie', () => {
    renderList([], false);
    expect(screen.getByText('Rien de saisi ce jour-là')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Saisir un repas' })).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/features/today/MealList.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 10: Écrire `MealList`**

`src/features/today/MealList.tsx` :

```tsx
import { Plus } from 'lucide-react';
import { useId } from 'react';
import { groupBySlot, itemsTotals, mealDescription, type Meal } from '../../domain/meals';
import { SLOT_LABELS } from '../../domain/slots';
import { Button } from '../../ui/Button';
import { formatNumber } from '../../ui/format';
import { SwipeRow } from '../../ui/SwipeRow';
import { SLOT_STYLE } from '../entry/slotStyle';

interface MealListProps {
  meals: readonly Meal[];
  isToday: boolean;
  onEdit: (meal: Meal) => void;
  onDelete: (meal: Meal) => void;
  onAdd: () => void;
}

/** Repas du jour par moment. Supprimer : glisser vers la gauche, ou « Supprimer ce repas » dans l'édition. */
export function MealList({ meals, isToday, onEdit, onDelete, onAdd }: MealListProps) {
  const id = useId();
  const groups = groupBySlot(meals);
  const count = meals.reduce((total, m) => total + m.items.length, 0);

  return (
    <section aria-labelledby={`${id}-title`}>
      <div className="flex items-baseline justify-between gap-3">
        <h2 id={`${id}-title`} className="font-head text-lg font-bold">
          Repas
        </h2>
        {count > 0 && (
          <p className="text-xs font-semibold text-mut">
            {count} saisie{count > 1 ? 's' : ''}
          </p>
        )}
      </div>

      {groups.length === 0 ? (
        <div className="mt-2 rounded-card border border-dashed border-field-line p-5 text-center">
          <p className="font-head text-base font-bold">
            {isToday ? 'Ajoute ton premier repas' : 'Rien de saisi ce jour-là'}
          </p>
          <p className="mt-1 text-sm text-mut">
            {isToday ? 'Les anneaux se remplissent au fil de tes saisies.' : 'Tu peux encore le compléter.'}
          </p>
          <Button variant="ghost" className="mt-3" onClick={onAdd}>
            <Plus aria-hidden className="size-5" />
            Saisir un repas
          </Button>
        </div>
      ) : (
        <div className="mt-2 flex flex-col gap-4">
          {groups.map((group) => {
            const style = SLOT_STYLE[group.slot];
            const Icon = style.icon;
            const headingId = `${id}-${group.slot}`;
            return (
              <section key={group.slot} aria-labelledby={headingId}>
                <div className="mb-2 flex items-center gap-2">
                  <span aria-hidden className={`grid size-8 place-items-center rounded-full ${style.tint}`}>
                    <Icon className="size-4" />
                  </span>
                  <h3 id={headingId} className="font-semibold">
                    {SLOT_LABELS[group.slot]}
                  </h3>
                  <p className="ml-auto text-sm font-bold tabular-nums">
                    {formatNumber(group.totals.kcal)} kcal
                  </p>
                </div>
                <ul className="flex flex-col gap-2">
                  {group.meals.map((item) => {
                    const description = item.name ?? mealDescription(item);
                    const kcal = formatNumber(itemsTotals(item.items).kcal);
                    return (
                      <li key={item.id}>
                        <SwipeRow onSwipe={() => onDelete(item)} actionLabel="Supprimer">
                          <button
                            type="button"
                            onClick={() => onEdit(item)}
                            aria-label={`Modifier : ${description}, ${kcal} kcal`}
                            className="flex min-h-14 w-full cursor-pointer items-center gap-3 px-4 py-3 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-to"
                          >
                            <span className="min-w-0 flex-1 truncate font-semibold">{description}</span>
                            <span className="shrink-0 text-sm font-bold tabular-nums text-mut">
                              {kcal} kcal
                            </span>
                          </button>
                        </SwipeRow>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}
    </section>
  );
}
```

Run: `npx vitest run src/features/today`
Expected: PASS.

- [ ] **Step 11: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/test/fixtures.ts src/features/today src/features/entry/slotStyle.ts
git commit -m "feat(jour): bandeau de la semaine, carte du jour, tuiles et repas par moment" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Saisie rapide

Critère 13.3 : une saisie « Restaurant » de 850 kcal / 40 P / 35 L / 90 G. Un champ de macro vide compte 0 g ; des kcal vides sont calculées à partir des macros (`suggestKcal`).

**Files:**
- Create: `src/features/entry/quickEntrySchema.ts`, `src/features/entry/quickEntrySchema.test.ts`
- Create: `src/features/entry/QuickEntryForm.tsx`, `src/features/entry/QuickEntryForm.test.tsx`

- [ ] **Step 1: Tester le schéma**

`src/features/entry/quickEntrySchema.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { EMPTY_QUICK_ENTRY, quickEntrySchema, readGrams } from './quickEntrySchema';

function parse(input: Partial<typeof EMPTY_QUICK_ENTRY>) {
  return quickEntrySchema.safeParse({ ...EMPTY_QUICK_ENTRY, ...input });
}

function messages(input: Partial<typeof EMPTY_QUICK_ENTRY>) {
  const result = parse(input);
  return result.success ? {} : Object.fromEntries(result.error.issues.map((i) => [i.path[0], i.message]));
}

describe('quickEntrySchema', () => {
  it('lit une saisie complète (critère 13.3)', () => {
    expect(parse({ label: ' Restaurant ', kcal: '850', protein: '40', fat: '35', carbs: '90' }).data).toEqual({
      label: 'Restaurant',
      values: { kcal: 850, protein: 40, fat: 35, carbs: 90 },
    });
  });
  it('calcule les kcal laissées vides et compte 0 g pour une macro vide', () => {
    expect(parse({ label: 'Barre', protein: '10', carbs: '20,5' }).data).toEqual({
      label: 'Barre',
      values: { kcal: 122, protein: 10, fat: 0, carbs: 20.5 },
    });
  });
  it('exige un nom et au moins une valeur', () => {
    expect(messages({})).toEqual({
      label: 'Donne un nom à cette saisie.',
      kcal: 'Renseigne au moins une valeur.',
    });
    expect(messages({ label: 'x'.repeat(81), kcal: '10' })).toEqual({ label: '80 caractères maximum.' });
  });
  it('réutilise les messages des champs numériques', () => {
    expect(messages({ label: 'A', kcal: '12,5', protein: '8,55' })).toEqual({
      kcal: 'Nombre entier attendu.',
      protein: 'Une décimale maximum.',
    });
  });
  it('refuse des kcal calculées au-delà de 9 999', () => {
    expect(messages({ label: 'A', fat: '1200' })).toEqual({
      kcal: 'Plus de 9 999 kcal calculées : saisis les kcal.',
    });
  });
});

describe('readGrams', () => {
  it('lit un champ de grammes, ou null s’il est vide ou invalide', () => {
    expect(readGrams('8,5')).toBe(8.5);
    expect(readGrams('')).toBeNull();
    expect(readGrams('abc')).toBeNull();
  });
});
```

Run: `npx vitest run src/features/entry/quickEntrySchema.test.ts`
Expected: FAIL (module introuvable).

- [ ] **Step 2: Écrire le schéma**

`src/features/entry/quickEntrySchema.ts` :

```ts
import { z } from 'zod';
import { MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE } from '../../domain/limits';
import type { Nutrients } from '../../domain/nutrients';
import { suggestKcal } from '../../domain/quickEntry';
import { formatNumber } from '../../ui/format';
import { parseAmount, type AmountRules } from '../../ui/numberInput';

const KCAL: AmountRules = { decimals: 0, max: MAX_NUTRIENT_VALUE };
const GRAMS: AmountRules = { decimals: 1, max: MAX_NUTRIENT_VALUE };

/** Valeur d'un champ de grammes pendant la frappe (suggestion de kcal) ; `null` si vide ou invalide. */
export function readGrams(text: string): number | null {
  const parsed = parseAmount(text, GRAMS);
  return parsed.ok ? parsed.value : null;
}

/** Texte d'un champ → nombre, ou `null` s'il est vide ; mêmes messages que `NumberField`. */
function amount(rules: AmountRules) {
  return z.string().transform((text, ctx) => {
    const parsed = parseAmount(text, rules);
    if (parsed.ok) return parsed.value;
    ctx.addIssue({ code: 'custom', message: parsed.error });
    return z.NEVER;
  });
}

export const quickEntrySchema = z
  .object({
    label: z
      .string()
      .trim()
      .min(1, 'Donne un nom à cette saisie.')
      .max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH} caractères maximum.`),
    kcal: amount(KCAL),
    protein: amount(GRAMS),
    fat: amount(GRAMS),
    carbs: amount(GRAMS),
  })
  .refine((form) => [form.kcal, form.protein, form.fat, form.carbs].some((v) => v !== null), {
    message: 'Renseigne au moins une valeur.',
    path: ['kcal'],
  })
  .refine((form) => form.kcal !== null || (suggestKcal(form) ?? 0) <= MAX_NUTRIENT_VALUE, {
    message: `Plus de ${formatNumber(MAX_NUTRIENT_VALUE)} kcal calculées : saisis les kcal.`,
    path: ['kcal'],
  })
  .transform(({ label, kcal, protein, fat, carbs }): { label: string; values: Nutrients } => ({
    label,
    // Les nutriments supplémentaires restent inconnus (absents) : spec §5.4.
    values: {
      kcal: kcal ?? suggestKcal({ protein, fat, carbs }) ?? 0,
      protein: protein ?? 0,
      fat: fat ?? 0,
      carbs: carbs ?? 0,
    },
  }));

export type QuickEntryInput = z.input<typeof quickEntrySchema>;
export type QuickEntryOutput = z.output<typeof quickEntrySchema>;

export const EMPTY_QUICK_ENTRY: QuickEntryInput = {
  label: '',
  kcal: '',
  protein: '',
  fat: '',
  carbs: '',
};
```

Le premier `refine` garantit qu'une valeur au moins est renseignée : si les kcal sont vides, une macro l'est, et `suggestKcal` ne renvoie pas `null`. Le `?? 0` ne sert qu'au typage.

Run: `npx vitest run src/features/entry/quickEntrySchema.test.ts`
Expected: PASS. Pour « Barre » : 4 × 10 + 4 × 20,5 = 122 kcal.

- [ ] **Step 3: Tester le formulaire**

`src/features/entry/QuickEntryForm.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { QuickEntryForm } from './QuickEntryForm';

async function fill(values: Record<string, string>) {
  for (const [label, value] of Object.entries(values)) {
    await userEvent.type(screen.getByRole('textbox', { name: label }), value);
  }
}

describe('QuickEntryForm', () => {
  it('ajoute « Restaurant » 850 / 40 / 35 / 90 puis se vide (critère 13.3)', async () => {
    const onAdd = vi.fn();
    render(<QuickEntryForm onAdd={onAdd} />);
    await fill({
      Nom: 'Restaurant',
      'Énergie (kcal)': '850',
      'Protéines (g)': '40',
      'Lipides (g)': '35',
      'Glucides (g)': '90',
    });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(onAdd).toHaveBeenCalledWith('Restaurant', { kcal: 850, protein: 40, fat: 35, carbs: 90 });
    expect(screen.getByRole('textbox', { name: 'Nom' })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Énergie (kcal)' })).toHaveValue('');
  });
  it('propose les kcal calculées à partir des macros', async () => {
    const onAdd = vi.fn();
    render(<QuickEntryForm onAdd={onAdd} />);
    await fill({ Nom: 'Barre', 'Protéines (g)': '10', 'Glucides (g)': '20' });
    expect(screen.getByText('Laissé vide : 120 kcal calculées.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(onAdd).toHaveBeenCalledWith('Barre', { kcal: 120, protein: 10, fat: 0, carbs: 20 });
  });
  it('explique ce qui manque', async () => {
    const onAdd = vi.fn();
    render(<QuickEntryForm onAdd={onAdd} />);
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(await screen.findByText('Donne un nom à cette saisie.')).toBeInTheDocument();
    expect(screen.getByText('Renseigne au moins une valeur.')).toBeInTheDocument();
    expect(onAdd).not.toHaveBeenCalled();
  });
});
```

Run: `npx vitest run src/features/entry/QuickEntryForm.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 4: Écrire le formulaire**

`src/features/entry/QuickEntryForm.tsx` :

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { MAX_NAME_LENGTH } from '../../domain/limits';
import type { Nutrients } from '../../domain/nutrients';
import { suggestKcal } from '../../domain/quickEntry';
import { Button } from '../../ui/Button';
import { formatNumber } from '../../ui/format';
import { TextField } from '../../ui/TextField';
import {
  EMPTY_QUICK_ENTRY,
  quickEntrySchema,
  readGrams,
  type QuickEntryInput,
  type QuickEntryOutput,
} from './quickEntrySchema';

const FIELDS = [
  { name: 'kcal', label: 'Énergie (kcal)', inputMode: 'numeric' },
  { name: 'protein', label: 'Protéines (g)', inputMode: 'decimal' },
  { name: 'fat', label: 'Lipides (g)', inputMode: 'decimal' },
  { name: 'carbs', label: 'Glucides (g)', inputMode: 'decimal' },
] as const;

interface QuickEntryFormProps {
  /** Ajoute une ligne « saisie rapide » au repas en cours (rien n'est encore enregistré). */
  onAdd: (label: string, values: Nutrients) => void;
}

/** Totaux directs (restaurant, plat préparé) : un nom et au moins une valeur. */
export function QuickEntryForm({ onAdd }: QuickEntryFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<QuickEntryInput, unknown, QuickEntryOutput>({
    resolver: zodResolver(quickEntrySchema),
    defaultValues: EMPTY_QUICK_ENTRY,
  });
  const [kcal, protein, fat, carbs] = useWatch({
    control,
    name: ['kcal', 'protein', 'fat', 'carbs'],
  });
  const suggestion =
    kcal.trim() === ''
      ? suggestKcal({ protein: readGrams(protein), fat: readGrams(fat), carbs: readGrams(carbs) })
      : null;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ label, values }) => {
        onAdd(label, values);
        reset(EMPTY_QUICK_ENTRY);
      })}
      className="flex flex-col gap-3"
    >
      <TextField
        label="Nom"
        placeholder="Ex. Restaurant"
        autoComplete="off"
        maxLength={MAX_NAME_LENGTH}
        error={errors.label?.message}
        {...register('label')}
      />
      <div className="grid grid-cols-2 gap-3">
        {FIELDS.map(({ name, label, inputMode }) => (
          <TextField
            key={name}
            label={label}
            inputMode={inputMode}
            autoComplete="off"
            placeholder={name === 'kcal' && suggestion !== null ? String(suggestion) : undefined}
            hint={
              name === 'kcal' && suggestion !== null
                ? `Laissé vide : ${formatNumber(suggestion)} kcal calculées.`
                : undefined
            }
            error={errors[name]?.message}
            {...register(name)}
          />
        ))}
      </div>
      <p className="text-xs text-mut">Une macro laissée vide compte 0 g.</p>
      <Button type="submit" variant="ghost">
        Ajouter au repas
      </Button>
    </form>
  );
}
```

Run: `npx vitest run src/features/entry/QuickEntryForm.test.tsx`
Expected: PASS.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/entry/quickEntrySchema.ts src/features/entry/quickEntrySchema.test.ts src/features/entry/QuickEntryForm.tsx src/features/entry/QuickEntryForm.test.tsx
git commit -m "feat(saisie): saisie rapide avec kcal calculées à partir des macros" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 14: Recherche d'aliments et édition d'une ligne

**Files:**
- Create: `src/features/entry/FoodPicker.tsx`, `src/features/entry/FoodPicker.test.tsx`
- Create: `src/features/entry/LineEditor.tsx`, `src/features/entry/LineEditor.test.tsx`

- [ ] **Step 1: Tester la recherche**

`src/features/entry/FoodPicker.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { EGG, FOODS, OATS } from '../../test/fixtures';
import { FoodPicker } from './FoodPicker';

function setup() {
  const onPick = vi.fn();
  render(<FoodPicker foods={FOODS} onPick={onPick} />);
  return { onPick, search: screen.getByRole('searchbox', { name: 'Rechercher un aliment' }) };
}

describe('FoodPicker', () => {
  it('n’affiche rien avant la recherche', () => {
    setup();
    expect(screen.queryAllByRole('button')).toHaveLength(0);
  });
  it('trouve sans accents ni ligatures et ajoute l’aliment choisi', async () => {
    const { onPick, search } = setup();
    await userEvent.type(search, 'oeuf');
    expect(screen.getByRole('button', { name: /^Ajouter Œuf entier/ })).toBeInTheDocument();
    await userEvent.clear(search);
    await userEvent.type(search, 'flocons');
    await userEvent.click(screen.getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
    expect(onPick).toHaveBeenCalledWith(OATS);
    expect(search).toHaveValue('');
    expect(onPick).not.toHaveBeenCalledWith(EGG);
  });
  it('décrit chaque résultat (catégorie, kcal pour 100 g)', async () => {
    const { search } = setup();
    await userEvent.type(search, 'flocons');
    expect(
      screen.getByRole('button', {
        name: 'Ajouter Flocons d’avoine, Féculents et céréales, 367 kcal pour 100 g',
      }),
    ).toBeInTheDocument();
  });
  it('ignore les aliments archivés et le dit quand rien ne correspond', async () => {
    const { search } = setup();
    await userEvent.type(search, 'pain de mie');
    expect(screen.getByText('Aucun aliment ne correspond à « pain de mie ».')).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/features/entry/FoodPicker.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 2: Écrire `FoodPicker`**

`src/features/entry/FoodPicker.tsx` :

```tsx
import { Plus, Search } from 'lucide-react';
import { useId, useMemo, useState } from 'react';
import { CATEGORY_LABELS, searchFoods, type Food } from '../../domain/foods';
import { formatNumber } from '../../ui/format';

interface FoodPickerProps {
  foods: readonly Food[];
  onPick: (food: Food) => void;
}

/** Recherche dans les aliments de l'utilisateur ; un toucher ajoute l'aliment au repas. */
export function FoodPicker({ foods, onPick }: FoodPickerProps) {
  const id = useId();
  const [query, setQuery] = useState('');
  const results = useMemo(() => searchFoods(foods, query), [foods, query]);
  const searching = query.trim() !== '';

  return (
    <div>
      <label htmlFor={id} className="sr-only">
        Rechercher un aliment
      </label>
      <div className="relative">
        <Search
          aria-hidden
          className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-mut"
        />
        <input
          id={id}
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Rechercher un aliment"
          autoComplete="off"
          enterKeyHint="search"
          className="h-12 w-full rounded-control border border-field-line bg-bg pl-11 pr-3.5 text-base text-ink outline-hidden transition-colors duration-200 placeholder:text-mut focus-visible:border-brand-to focus-visible:ring-2 focus-visible:ring-brand-from/40"
        />
      </div>
      {!searching && (
        <p className="mt-2 text-sm text-mut">Ex. « flocons », « oeuf », « riz ».</p>
      )}
      {searching && results.length === 0 && (
        <p role="status" className="mt-3 text-sm text-mut">
          Aucun aliment ne correspond à « {query.trim()} ».
        </p>
      )}
      {results.length > 0 && (
        <ul className="mt-2 flex flex-col">
          {results.map((food) => {
            const detail = `${CATEGORY_LABELS[food.category]}, ${formatNumber(food.per100g.kcal)} kcal pour 100 g`;
            return (
              <li key={food.id}>
                <button
                  type="button"
                  aria-label={`Ajouter ${food.name}, ${detail}`}
                  onClick={() => {
                    onPick(food);
                    setQuery('');
                  }}
                  className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-tile px-2 py-2 text-left transition-colors duration-200 hover:bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-semibold">{food.name}</span>
                    <span className="block text-xs text-mut">{detail}</span>
                  </span>
                  <Plus aria-hidden className="size-5 shrink-0 text-brand-to" />
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
```

Run: `npx vitest run src/features/entry/FoodPicker.test.tsx`
Expected: PASS.

- [ ] **Step 3: Tester l'édition d'une ligne**

`src/features/entry/LineEditor.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { foodLine, quickLine, type DraftLine } from '../../domain/draft';
import type { ExtraNutrient } from '../../domain/nutrients';
import { OATS } from '../../test/fixtures';
import { LineEditor, LineSummary } from './LineEditor';

function Harness({
  initial,
  extras = [],
  onRemove = vi.fn(),
  onDone = vi.fn(),
}: {
  initial: DraftLine;
  extras?: ExtraNutrient[];
  onRemove?: () => void;
  onDone?: () => void;
}) {
  const [line, setLine] = useState(initial);
  return (
    <LineEditor line={line} extras={extras} onChange={setLine} onRemove={onRemove} onDone={onDone} />
  );
}

const field = (name: string) => screen.getByRole('textbox', { name });

async function setQuantity(grams: string) {
  await userEvent.clear(field('Quantité (g)'));
  await userEvent.type(field('Quantité (g)'), grams);
}

describe('LineEditor', () => {
  it('recalcule les valeurs d’un aliment selon la quantité (critère 13.2)', async () => {
    render(<Harness initial={foodLine('l1', OATS)} />);
    expect(screen.getByText('Flocons d’avoine')).toBeInTheDocument();
    expect(field('Quantité (g)')).toHaveValue('40');
    await setQuantity('60');
    expect(field('Énergie (kcal)')).toHaveValue('220');
    expect(field('Protéines (g)')).toHaveValue('8,1');
    expect(field('Lipides (g)')).toHaveValue('4,2');
    expect(field('Glucides (g)')).toHaveValue('35,4');
  });
  it('garde une valeur corrigée à la main et permet de la rétablir', async () => {
    render(<Harness initial={foodLine('l1', OATS, 60)} />);
    await userEvent.clear(field('Protéines (g)'));
    await userEvent.type(field('Protéines (g)'), '10');
    const reset = screen.getByRole('button', {
      name: 'Rétablir le calcul automatique : Protéines',
    });
    expect(reset).toHaveTextContent('corrigé');
    await userEvent.click(screen.getByRole('button', { name: 'Plus 10 g' }));
    expect(field('Protéines (g)')).toHaveValue('10');
    expect(field('Énergie (kcal)')).toHaveValue('257'); // 70 g : 256,9 kcal
    await userEvent.click(screen.getByRole('button', { name: 'Moins 10 g' }));
    await userEvent.click(reset);
    expect(field('Protéines (g)')).toHaveValue('8,1');
    expect(screen.queryByRole('button', { name: /^Rétablir/ })).toBeNull();
  });
  it('propose les nutriments supplémentaires activés pour un aliment', async () => {
    render(<Harness initial={foodLine('l1', OATS, 60)} extras={['fiber']} />);
    expect(field('Fibres (g)')).toHaveValue('');
    await userEvent.type(field('Fibres (g)'), '6');
    expect(
      screen.getByRole('button', { name: 'Rétablir le calcul automatique : Fibres' }),
    ).toBeInTheDocument();
  });
  it('édite une saisie rapide sans quantité ni correction', async () => {
    render(
      <Harness
        initial={quickLine('q1', 'Restaurant', { kcal: 850, protein: 40, fat: 35, carbs: 90 })}
        extras={['fiber']}
      />,
    );
    expect(screen.queryByRole('textbox', { name: 'Quantité (g)' })).toBeNull();
    expect(screen.queryByRole('textbox', { name: 'Fibres (g)' })).toBeNull();
    await userEvent.clear(field('Énergie (kcal)'));
    await userEvent.type(field('Énergie (kcal)'), '900');
    expect(screen.queryByRole('button', { name: /^Rétablir/ })).toBeNull();
    await userEvent.clear(field('Nom'));
    expect(screen.getByText('Donne un nom à cette saisie.')).toBeInTheDocument();
  });
  it('retire la ligne ou referme l’éditeur', async () => {
    const onRemove = vi.fn();
    const onDone = vi.fn();
    render(<Harness initial={foodLine('l1', OATS)} onRemove={onRemove} onDone={onDone} />);
    await userEvent.click(screen.getByRole('button', { name: 'Retirer Flocons d’avoine' }));
    await userEvent.click(screen.getByRole('button', { name: 'Terminé' }));
    expect(onRemove).toHaveBeenCalled();
    expect(onDone).toHaveBeenCalled();
  });
});

describe('LineSummary', () => {
  it('résume la ligne et permet de l’ouvrir ou de la retirer', async () => {
    const onEdit = vi.fn();
    const onRemove = vi.fn();
    render(<LineSummary line={foodLine('l1', OATS, 60)} onEdit={onEdit} onRemove={onRemove} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 60 g, 220 kcal' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Retirer Flocons d’avoine' }));
    expect(onEdit).toHaveBeenCalled();
    expect(onRemove).toHaveBeenCalled();
  });
  it('signale une saisie rapide et une valeur corrigée', () => {
    const line = {
      ...quickLine('q1', 'Restaurant', { kcal: 850, protein: 40, fat: 35, carbs: 90 }),
    };
    const { unmount } = render(<LineSummary line={line} onEdit={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText('Saisie rapide')).toBeInTheDocument();
    unmount();
    const corrected = { ...foodLine('l1', OATS, 60), overridden: ['protein' as const] };
    render(<LineSummary line={corrected} onEdit={vi.fn()} onRemove={vi.fn()} />);
    expect(screen.getByText('60 g · corrigé')).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/features/entry/LineEditor.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 4: Écrire `LineEditor` et `LineSummary`**

`src/features/entry/LineEditor.tsx` :

```tsx
import { Check, RotateCcw, Trash2, X } from 'lucide-react';
import {
  clearLineValue,
  resetLineValue,
  setLineQuantity,
  setLineValue,
  type DraftLine,
} from '../../domain/draft';
import { MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE } from '../../domain/limits';
import {
  BASE_NUTRIENTS,
  isExtraNutrient,
  NUTRIENT_LABELS,
  type ExtraNutrient,
  type NutrientKey,
} from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { formatNumber } from '../../ui/format';
import { NumberField } from '../../ui/NumberField';
import { QuantityStepper } from '../../ui/QuantityStepper';
import { TextField } from '../../ui/TextField';

/** Libellés visibles des champs, trop étroits pour le nom complet (qui reste annoncé). */
const SHORT_LABELS: Readonly<Record<NutrientKey, string>> = {
  kcal: 'kcal',
  protein: 'Prot.',
  fat: 'Lip.',
  carbs: 'Gluc.',
  fiber: 'Fibres',
  sugars: 'Sucres',
  salt: 'Sel',
  sat_fat: 'AG sat.',
};

function unitOf(key: NutrientKey): string {
  return key === 'kcal' ? 'kcal' : 'g';
}

function lineName(line: DraftLine): string {
  return line.label.trim() || 'cette ligne';
}

interface LineEditorProps {
  line: DraftLine;
  /** Nutriments supplémentaires activés : proposés pour les lignes d'aliment. */
  extras: readonly ExtraNutrient[];
  onChange: (line: DraftLine) => void;
  onRemove: () => void;
  onDone: () => void;
}

/**
 * Ligne ouverte. Aliment : quantité −/+, raccourcis, valeurs recalculées sauf celles corrigées
 * (badge « corrigé » pour rétablir). Saisie rapide : nom et valeurs directes.
 */
export function LineEditor({ line, extras, onChange, onRemove, onDone }: LineEditorProps) {
  const isFood = line.foodId !== null;
  const recalculable = line.per100g !== null;
  const keys: NutrientKey[] = [...BASE_NUTRIENTS, ...(isFood ? extras : [])];

  function changeValue(key: NutrientKey, value: number | null) {
    // Seul un supplément peut être vidé (les champs de base sont requis) : il redevient inconnu,
    // et reste inconnu si la quantité change (correction manuelle, badge « corrigé »).
    if (value === null) onChange(clearLineValue(line, key));
    else onChange(setLineValue(line, key, value));
  }

  return (
    <div className="rounded-tile bg-card p-4 shadow-card ring-2 ring-brand-from/50">
      {isFood ? (
        <p className="font-head text-lg font-bold">{line.label}</p>
      ) : (
        <TextField
          label="Nom"
          value={line.label}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          error={line.label.trim() === '' ? 'Donne un nom à cette saisie.' : undefined}
          onChange={(event) => onChange({ ...line, label: event.target.value })}
        />
      )}

      {recalculable && line.quantityG !== null && (
        <div className="mt-3">
          <QuantityStepper
            value={line.quantityG}
            portionG={line.portionG}
            onChange={(quantity) => onChange(setLineQuantity(line, quantity))}
          />
        </div>
      )}
      {isFood && !recalculable && (
        <p className="mt-1 text-sm text-mut">
          {line.quantityG !== null ? `${formatNumber(line.quantityG, 1)} g · ` : ''}
          aliment introuvable : valeurs figées.
        </p>
      )}

      <div className="mt-4 grid grid-cols-4 gap-2">
        {keys.map((key) => (
          <div key={key}>
            <NumberField
              label={`${NUTRIENT_LABELS[key]} (${unitOf(key)})`}
              shortLabel={SHORT_LABELS[key]}
              decimals={key === 'kcal' ? 0 : 1}
              max={MAX_NUTRIENT_VALUE}
              required={!isExtraNutrient(key)}
              value={line.values[key] ?? null}
              onValueChange={(value) => changeValue(key, value)}
              inputClassName="px-2 text-center"
            />
            {recalculable && line.overridden.includes(key) && (
              <button
                type="button"
                aria-label={`Rétablir le calcul automatique : ${NUTRIENT_LABELS[key]}`}
                onClick={() => onChange(resetLineValue(line, key))}
                className="mt-1 inline-flex min-h-11 w-full cursor-pointer items-center justify-center gap-1 rounded-full bg-status-mid-bg px-2 text-[11px] font-bold text-status-mid-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
              >
                <RotateCcw aria-hidden className="size-3" />
                corrigé
              </button>
            )}
          </div>
        ))}
      </div>

      <div className="mt-4 flex gap-2">
        <Button
          variant="ghost"
          aria-label={`Retirer ${lineName(line)}`}
          onClick={onRemove}
          className="flex-1 text-status-bad-ink"
        >
          <Trash2 aria-hidden className="size-4" />
          Retirer
        </Button>
        <Button variant="ghost" onClick={onDone} className="flex-1">
          <Check aria-hidden className="size-4" />
          Terminé
        </Button>
      </div>
    </div>
  );
}

interface LineSummaryProps {
  line: DraftLine;
  onEdit: () => void;
  onRemove: () => void;
}

/** Ligne refermée : nom, quantité (ou « Saisie rapide »), kcal. */
export function LineSummary({ line, onEdit, onRemove }: LineSummaryProps) {
  const name = lineName(line);
  const detail = line.quantityG !== null ? `${formatNumber(line.quantityG, 1)} g` : 'Saisie rapide';
  const kcal = formatNumber(line.values.kcal);
  return (
    <div className="flex items-center rounded-tile bg-card shadow-card">
      <button
        type="button"
        onClick={onEdit}
        aria-label={`Modifier ${name}, ${detail}, ${kcal} kcal`}
        className="flex min-h-14 min-w-0 flex-1 cursor-pointer items-center gap-3 rounded-tile px-4 py-2 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-to"
      >
        <span className="min-w-0 flex-1">
          <span className="block truncate font-semibold">{line.label.trim() || 'Sans nom'}</span>
          <span className="block text-xs text-mut">
            {detail}
            {line.overridden.length > 0 ? ' · corrigé' : ''}
          </span>
        </span>
        <span className="shrink-0 text-sm font-bold tabular-nums">{kcal} kcal</span>
      </button>
      <button
        type="button"
        aria-label={`Retirer ${name}`}
        onClick={onRemove}
        className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-mut transition-colors duration-200 hover:text-status-bad-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
      >
        <X aria-hidden className="size-4" />
      </button>
    </div>
  );
}
```

Sur une ligne d'aliment, un supplément vidé passe par `clearLineValue` : il reste vide et est marqué « corrigé » (décision de la revue de la tâche 4), même si la quantité change ensuite ; le bouton « Rétablir le calcul automatique » le remet à la valeur calculée.

Run: `npx vitest run src/features/entry/LineEditor.test.tsx`
Expected: PASS.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/entry/FoodPicker.tsx src/features/entry/FoodPicker.test.tsx src/features/entry/LineEditor.tsx src/features/entry/LineEditor.test.tsx
git commit -m "feat(saisie): recherche d'aliments et édition d'une ligne avec badge corrigé" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 15: Favoris, formulaire du panneau d'ajout et chargement des aliments

**Files:**
- Create: `src/features/entry/FavoritePicker.tsx`, `src/features/entry/FavoritePicker.test.tsx`
- Create: `src/features/entry/EntryForm.tsx`, `src/features/entry/EntryForm.test.tsx`
- Create: `src/features/entry/EntrySheet.tsx`, `src/features/entry/EntrySheet.test.tsx`

**Points reportés de la revue de la tâche 14 (à intégrer à `EntryForm` et à ses tests) :**
- **Focus après fermeture d'une ligne** : `LineEditor` prend le focus sur son conteneur à l'ouverture (tâche 14). Après « Terminé », le focus va au bouton de modification de la `LineSummary` de cette ligne ; après « Retirer », au bouton de modification de la ligne suivante (ou précédente), et au champ de recherche (onglet Aliments) s'il ne reste aucune ligne. Sinon le focus tombe sur `<body>` et le piège du panneau le renvoie au bouton de fermeture. Un test par cas.
- **Saisie rapide et favoris** : après l'ajout d'une saisie rapide ou d'un favori (aucune ligne ouverte), le focus reste dans l'onglet ; l'ajout est annoncé (région `role="status"` du formulaire, par exemple « Ligne ajoutée au repas. »).
- **À vérifier à l'écran (tâche 19)** : le badge « corrigé » apparaît sous un champ dès la première frappe et fait grandir la rangée ; si le saut gêne à 375 px, réserver sa hauteur sur les lignes d'aliment.
- **À vérifier à l'écran (tâche 19, revue de la tâche 15)** : en édition, le pied du panneau (totaux, alerte, bouton principal, « Supprimer ce repas ») fait environ 200 px ; clavier ouvert à 375 px, la zone qui défile peut devenir très petite. Si c'est le cas, déplacer « Supprimer ce repas » dans le contenu qui défile.

- [ ] **Step 1: Tester la liste des favoris**

`src/features/entry/FavoritePicker.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Favorite } from '../../data/favoritesRepo';
import { OATS_60G, quickItem } from '../../test/fixtures';
import { FavoritePicker } from './FavoritePicker';

const mocks = vi.hoisted(() => ({
  favorites: {} as { data?: unknown[]; isError?: boolean; refetch?: () => void },
}));
vi.mock('../../data/queries', () => ({ useFavorites: () => mocks.favorites }));

const USUAL: Favorite = {
  id: 'fav1',
  name: 'Petit-déj habituel',
  defaultSlot: 'breakfast',
  items: [OATS_60G, quickItem('Café au lait', 180)],
};

beforeEach(() => {
  mocks.favorites = { data: [USUAL], isError: false, refetch: vi.fn() };
});

describe('FavoritePicker', () => {
  it('liste les favoris avec leur contenu et ajoute celui choisi', async () => {
    const onPick = vi.fn();
    render(<FavoritePicker onPick={onPick} />);
    await userEvent.click(
      screen.getByRole('button', { name: 'Ajouter Petit-déj habituel, 2 lignes, 400 kcal' }),
    );
    expect(onPick).toHaveBeenCalledWith(USUAL);
  });
  it('explique comment créer un favori quand il n’y en a pas', () => {
    mocks.favorites = { data: [], isError: false };
    render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.getByText(/Aucun favori pour l’instant/)).toBeInTheDocument();
  });
  it('annonce le chargement, puis propose de réessayer en cas d’échec', async () => {
    mocks.favorites = { data: undefined, isError: false };
    const { unmount } = render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des favoris');
    unmount();
    const refetch = vi.fn();
    mocks.favorites = { data: undefined, isError: true, refetch };
    render(<FavoritePicker onPick={vi.fn()} />);
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger tes favoris.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalled();
  });
});
```

Run: `npx vitest run src/features/entry/FavoritePicker.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 2: Écrire `FavoritePicker`**

`src/features/entry/FavoritePicker.tsx` :

```tsx
import { Plus, Star } from 'lucide-react';
import type { Favorite } from '../../data/favoritesRepo';
import { useFavorites } from '../../data/queries';
import { itemsTotals } from '../../domain/meals';
import { Button } from '../../ui/Button';
import { formatNumber } from '../../ui/format';

/** Repas enregistrés comme favoris ; un toucher ajoute toutes leurs lignes au repas en cours. */
export function FavoritePicker({ onPick }: { onPick: (favorite: Favorite) => void }) {
  const favorites = useFavorites();

  if (!favorites.data) {
    if (favorites.isError) {
      return (
        <div role="alert" className="py-6 text-center">
          <p className="font-semibold">Impossible de charger tes favoris.</p>
          <Button variant="ghost" className="mt-3" onClick={() => void favorites.refetch()}>
            Réessayer
          </Button>
        </div>
      );
    }
    return (
      <p role="status" className="py-6 text-center text-sm text-mut">
        Chargement des favoris…
      </p>
    );
  }

  if (favorites.data.length === 0) {
    return (
      <p className="py-6 text-center text-sm text-mut">
        Aucun favori pour l’instant. Coche « Enregistrer comme favori » en ajoutant un repas.
      </p>
    );
  }

  return (
    <ul className="flex flex-col">
      {favorites.data.map((favorite) => {
        const count = favorite.items.length;
        const detail = `${count} ligne${count > 1 ? 's' : ''}, ${formatNumber(itemsTotals(favorite.items).kcal)} kcal`;
        return (
          <li key={favorite.id}>
            <button
              type="button"
              aria-label={`Ajouter ${favorite.name}, ${detail}`}
              onClick={() => onPick(favorite)}
              className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-tile px-2 py-2 text-left transition-colors duration-200 hover:bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
            >
              <Star aria-hidden className="size-5 shrink-0 text-status-mid" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{favorite.name}</span>
                <span className="block text-xs text-mut">{detail}</span>
              </span>
              <Plus aria-hidden className="size-5 shrink-0 text-brand-to" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
```

Run: `npx vitest run src/features/entry/FavoritePicker.test.tsx`
Expected: PASS.

- [ ] **Step 3: Tester le formulaire du panneau**

`src/features/entry/EntryForm.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ExtraNutrient } from '../../domain/nutrients';
import { FOODS, meal, OATS_60G, TODAY, YESTERDAY } from '../../test/fixtures';
import { EntryForm, type EntryRequest } from './EntryForm';

const mocks = vi.hoisted(() => ({ favorites: { data: [] as unknown[] } }));
vi.mock('../../data/queries', () => ({ useFavorites: () => mocks.favorites }));

const ADD: EntryRequest = { mode: 'add', date: TODAY, slot: 'breakfast' };

function setup(request: EntryRequest, extras: ExtraNutrient[] = []) {
  let n = 0;
  const handlers = { onClose: vi.fn(), onSubmit: vi.fn(), onDelete: vi.fn() };
  render(
    <EntryForm
      request={request}
      today={TODAY}
      foods={FOODS}
      extras={extras}
      newId={() => `id-${++n}`}
      {...handlers}
    />,
  );
  return handlers;
}

const textbox = (name: string) => screen.getByRole('textbox', { name });

async function pickOats() {
  await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher un aliment' }), 'flocons');
  await userEvent.click(screen.getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
}

async function replace(name: string, value: string) {
  await userEvent.clear(textbox(name));
  await userEvent.type(textbox(name), value);
}

beforeEach(() => {
  mocks.favorites = { data: [] };
});

describe('EntryForm', () => {
  it('ajoute 60 g de flocons d’avoine au petit-déjeuner (critère 13.2)', async () => {
    const { onSubmit } = setup(ADD);
    expect(screen.getByRole('dialog', { name: 'Ajouter' })).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Petit-déj' })).toBeChecked();
    await pickOats();
    expect(textbox('Quantité (g)')).toHaveValue('40');
    await replace('Quantité (g)', '60');
    expect(textbox('Énergie (kcal)')).toHaveValue('220');
    expect(textbox('Protéines (g)')).toHaveValue('8,1');
    expect(textbox('Lipides (g)')).toHaveValue('4,2');
    expect(textbox('Glucides (g)')).toHaveValue('35,4');
    expect(screen.getByText('220 kcal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(onSubmit).toHaveBeenCalledWith({
      meal: { id: 'id-1', eatenOn: TODAY, slot: 'breakfast', name: null, items: [OATS_60G] },
      favorite: null,
    });
  });
  it('mélange un aliment corrigé et une saisie rapide dans un même repas', async () => {
    const { onSubmit } = setup(ADD);
    await pickOats(); // 40 g : 147 kcal
    await replace('Protéines (g)', '10');
    await userEvent.click(screen.getByRole('button', { name: 'Terminé' }));
    expect(
      screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 40 g, 147 kcal' }),
    ).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Saisie rapide' }));
    await userEvent.type(textbox('Nom'), 'Restaurant');
    await userEvent.type(textbox('Énergie (kcal)'), '850');
    await userEvent.type(textbox('Protéines (g)'), '40');
    await userEvent.type(textbox('Lipides (g)'), '35');
    await userEvent.type(textbox('Glucides (g)'), '90');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
    expect(screen.getByText('997 kcal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(onSubmit.mock.calls[0][0].meal.items).toEqual([
      {
        foodId: 'f-oats',
        label: 'Flocons d’avoine',
        quantityG: 40,
        values: { kcal: 147, protein: 10, fat: 2.8, carbs: 23.6 },
        overridden: ['protein'],
      },
      {
        foodId: null,
        label: 'Restaurant',
        quantityG: null,
        values: { kcal: 850, protein: 40, fat: 35, carbs: 90 },
        overridden: [],
      },
    ]);
  });
  it('refuse un repas vide', async () => {
    const { onSubmit } = setup(ADD);
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Ajoute au moins un aliment ou une saisie rapide.',
    );
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('adapte le bouton principal au moment choisi', async () => {
    setup(ADD);
    await userEvent.click(screen.getByRole('radio', { name: 'Dîner' }));
    expect(screen.getByRole('button', { name: 'Ajouter au dîner' })).toBeInTheDocument();
  });
  it('modifie un repas d’hier, ou le supprime', async () => {
    const lunch = meal('m1', 'lunch', [OATS_60G], { eatenOn: YESTERDAY });
    const { onSubmit, onDelete } = setup({ mode: 'edit', meal: lunch });
    expect(screen.getByRole('dialog', { name: 'Modifier le repas' })).toBeInTheDocument();
    expect(screen.getByText('Pour hier')).toBeInTheDocument();
    expect(screen.getByRole('radio', { name: 'Déjeuner' })).toBeChecked();
    await userEvent.click(
      screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 60 g, 220 kcal' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Plus 10 g' }));
    expect(screen.getByText('257 kcal')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(onSubmit.mock.calls[0][0].meal).toMatchObject({
      id: 'm1',
      eatenOn: YESTERDAY,
      slot: 'lunch',
      items: [{ quantityG: 70, values: { kcal: 257 } }],
    });
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer ce repas' }));
    expect(onDelete).toHaveBeenCalledWith(lunch);
  });
  it('ajoute un favori et reprend son moment sur un repas vide', async () => {
    mocks.favorites = {
      data: [{ id: 'fav1', name: 'Bol du soir', defaultSlot: 'dinner', items: [OATS_60G] }],
    };
    setup({ mode: 'add', date: TODAY, slot: 'lunch' });
    await userEvent.click(screen.getByRole('tab', { name: 'Favoris' }));
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter Bol du soir, 1 ligne, 220 kcal' }));
    expect(screen.getByRole('radio', { name: 'Dîner' })).toBeChecked();
    expect(
      screen.getByRole('button', { name: 'Modifier Flocons d’avoine, 60 g, 220 kcal' }),
    ).toBeInTheDocument();
  });
  it('enregistre aussi le repas comme favori, nommé d’après ses aliments ou à la main', async () => {
    const { onSubmit } = setup(ADD);
    await pickOats();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Enregistrer comme favori' }));
    expect(textbox('Nom du favori')).toHaveAttribute('placeholder', 'Flocons d’avoine');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(onSubmit.mock.calls[0][0].favorite).toMatchObject({
      name: 'Flocons d’avoine',
      defaultSlot: 'breakfast',
    });
    await userEvent.type(textbox('Nom du favori'), 'Mon bol');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(onSubmit.mock.calls[1][0].favorite).toMatchObject({ name: 'Mon bol' });
  });
  it('se ferme avec le bouton Fermer', async () => {
    const { onClose } = setup(ADD);
    await userEvent.click(screen.getByRole('button', { name: 'Fermer' }));
    expect(onClose).toHaveBeenCalled();
  });
});
```

Run: `npx vitest run src/features/entry/EntryForm.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 4: Écrire `EntryForm`**

`src/features/entry/EntryForm.tsx` :

```tsx
import { useId, useMemo, useState } from 'react';
import type { Favorite, FavoriteInput } from '../../data/favoritesRepo';
import {
  defaultFavoriteName,
  draftError,
  draftToItems,
  draftTotals,
  foodLine,
  lineFromItem,
  quickLine,
  type DraftLine,
} from '../../domain/draft';
import type { Food } from '../../domain/foods';
import { MAX_NAME_LENGTH } from '../../domain/limits';
import type { Meal, MealInput } from '../../domain/meals';
import type { ExtraNutrient } from '../../domain/nutrients';
import type { IsoDate } from '../../domain/period';
import { DAY_SLOTS, defaultSlotForTime, type MealSlot } from '../../domain/slots';
import { Button } from '../../ui/Button';
import { ChipGroup } from '../../ui/Chip';
import { FormAlert } from '../../ui/FormAlert';
import { formatNumber, formatNutrient } from '../../ui/format';
import { panelId, Segmented, tabId } from '../../ui/Segmented';
import { Sheet } from '../../ui/Sheet';
import { TextField } from '../../ui/TextField';
import { dayTitle } from '../today/dayLabels';
import { FavoritePicker } from './FavoritePicker';
import { FoodPicker } from './FoodPicker';
import { LineEditor, LineSummary } from './LineEditor';
import { QuickEntryForm } from './QuickEntryForm';
import { SLOT_STYLE } from './slotStyle';

/** Ouverture du panneau : ajout à une date (moment présélectionné ou non), ou édition d'un repas. */
export type EntryRequest = { mode: 'add'; date: IsoDate; slot?: MealSlot } | { mode: 'edit'; meal: Meal };

export interface EntrySubmission {
  meal: MealInput;
  /** Favori à créer avec les mêmes lignes, ou `null`. */
  favorite: FavoriteInput | null;
}

type Tab = 'foods' | 'quick' | 'favorites';

const TABS = [
  { value: 'foods', label: 'Aliments' },
  { value: 'quick', label: 'Saisie rapide' },
  { value: 'favorites', label: 'Favoris' },
] as const;

const SLOT_OPTIONS = DAY_SLOTS.map((slot) => ({
  value: slot,
  label: SLOT_STYLE[slot].short,
  icon: SLOT_STYLE[slot].icon,
}));

export function entryTitle(request: EntryRequest): string {
  return request.mode === 'add' ? 'Ajouter' : 'Modifier le repas';
}

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

interface EntryFormProps {
  request: EntryRequest;
  today: IsoDate;
  foods: readonly Food[];
  extras: readonly ExtraNutrient[];
  /** Identifiants du repas et des lignes (UUID ; injecté pour les tests). */
  newId: () => string;
  onClose: () => void;
  onSubmit: (submission: EntrySubmission) => void;
  onDelete: (meal: Meal) => void;
}

/**
 * Panneau d'ajout ou d'édition : moment, onglets Aliments / Saisie rapide / Favoris qui ajoutent
 * des lignes au brouillon, lignes du repas, total, option favori. Rien n'est enregistré avant
 * le bouton principal.
 */
export function EntryForm({
  request,
  today,
  foods,
  extras,
  newId,
  onClose,
  onSubmit,
  onDelete,
}: EntryFormProps) {
  const editing = request.mode === 'edit' ? request.meal : null;
  const date = request.mode === 'edit' ? request.meal.eatenOn : request.date;
  const foodsById = useMemo(() => new Map(foods.map((food) => [food.id, food])), [foods]);
  const idPrefix = useId();

  const [mealId] = useState(() => editing?.id ?? newId());
  const [slot, setSlot] = useState<MealSlot>(() => {
    if (request.mode === 'edit') return request.meal.slot;
    return request.slot ?? defaultSlotForTime(new Date());
  });
  const [lines, setLines] = useState<DraftLine[]>(
    () => editing?.items.map((item) => lineFromItem(newId(), item, foodsById)) ?? [],
  );
  const [tab, setTab] = useState<Tab>('foods');
  const [openKey, setOpenKey] = useState<string | null>(null);
  const [asFavorite, setAsFavorite] = useState(false);
  const [favoriteName, setFavoriteName] = useState('');
  const [attempted, setAttempted] = useState(false);

  const problem = attempted ? draftError(lines) : null;
  const totals = draftTotals(lines);

  function addLines(added: DraftLine[], open: string | null = null) {
    setLines((current) => [...current, ...added]);
    setOpenKey(open);
  }

  function pickFood(food: Food) {
    const line = foodLine(newId(), food);
    addLines([line], line.key);
  }

  function pickFavorite(favorite: Favorite) {
    if (lines.length === 0 && favorite.defaultSlot) setSlot(favorite.defaultSlot);
    addLines(favorite.items.map((item) => lineFromItem(newId(), item, foodsById)));
  }

  function updateLine(next: DraftLine) {
    setLines((current) => current.map((line) => (line.key === next.key ? next : line)));
  }

  function removeLine(key: string) {
    setLines((current) => current.filter((line) => line.key !== key));
    if (openKey === key) setOpenKey(null);
  }

  function submit() {
    if (draftError(lines)) {
      setAttempted(true);
      return;
    }
    const items = draftToItems(lines);
    onSubmit({
      meal: { id: mealId, eatenOn: date, slot, name: editing?.name ?? null, items },
      favorite: asFavorite
        ? { name: favoriteName.trim() || defaultFavoriteName(lines), defaultSlot: slot, items }
        : null,
    });
  }

  const footer = (
    <div className="flex flex-col gap-3">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-semibold text-mut">Total du repas</p>
        <p className="font-head text-xl font-bold tabular-nums">{formatNumber(totals.kcal)} kcal</p>
      </div>
      <p className="-mt-2 text-right text-xs font-semibold text-mut tabular-nums">
        P {formatNutrient('protein', totals.protein)} g · L {formatNutrient('fat', totals.fat)} g · G{' '}
        {formatNutrient('carbs', totals.carbs)} g
      </p>
      {problem && <FormAlert tone="error">{problem}</FormAlert>}
      <Button onClick={submit}>{editing ? 'Enregistrer' : `Ajouter ${SLOT_STYLE[slot].target}`}</Button>
      {editing && (
        <Button variant="ghost" onClick={() => onDelete(editing)} className="text-status-bad-ink">
          Supprimer ce repas
        </Button>
      )}
    </div>
  );

  return (
    <Sheet open title={entryTitle(request)} onClose={onClose} footer={footer}>
      <div className="flex flex-col gap-4">
        {date !== today && (
          <p className="-mt-1 text-sm font-semibold text-mut">Pour {lowerFirst(dayTitle(date, today))}</p>
        )}
        <ChipGroup label="Moment du repas" options={SLOT_OPTIONS} value={slot} onChange={setSlot} />
        <Segmented label="Mode de saisie" idPrefix={idPrefix} options={TABS} value={tab} onChange={setTab} />
        <div role="tabpanel" id={panelId(idPrefix, tab)} aria-labelledby={tabId(idPrefix, tab)}>
          {tab === 'foods' && <FoodPicker foods={foods} onPick={pickFood} />}
          {tab === 'quick' && (
            <QuickEntryForm onAdd={(label, values) => addLines([quickLine(newId(), label, values)])} />
          )}
          {tab === 'favorites' && <FavoritePicker onPick={pickFavorite} />}
        </div>

        <section aria-labelledby={`${idPrefix}-lines`}>
          <h3 id={`${idPrefix}-lines`} className="font-head text-lg font-bold">
            Ce repas
          </h3>
          {lines.length === 0 ? (
            <p className="mt-1 text-sm text-mut">Aucune ligne pour l’instant.</p>
          ) : (
            <ul className="mt-2 flex flex-col gap-2">
              {lines.map((line) => (
                <li key={line.key}>
                  {line.key === openKey ? (
                    <LineEditor
                      line={line}
                      extras={extras}
                      onChange={updateLine}
                      onRemove={() => removeLine(line.key)}
                      onDone={() => setOpenKey(null)}
                    />
                  ) : (
                    <LineSummary
                      line={line}
                      onEdit={() => setOpenKey(line.key)}
                      onRemove={() => removeLine(line.key)}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        <div>
          <label className="flex min-h-11 cursor-pointer items-center gap-3 text-sm font-semibold">
            <input
              type="checkbox"
              checked={asFavorite}
              onChange={(event) => setAsFavorite(event.target.checked)}
              className="size-5 cursor-pointer accent-brand-to"
            />
            Enregistrer comme favori
          </label>
          {asFavorite && (
            <TextField
              className="mt-2"
              label="Nom du favori"
              value={favoriteName}
              placeholder={defaultFavoriteName(lines) || 'Ex. Petit-déj habituel'}
              maxLength={MAX_NAME_LENGTH}
              autoComplete="off"
              hint="Laissé vide : le nom des aliments."
              onChange={(event) => setFavoriteName(event.target.value)}
            />
          )}
        </div>
      </div>
    </Sheet>
  );
}
```

Run: `npx vitest run src/features/entry/EntryForm.test.tsx`
Expected: PASS.

- [ ] **Step 5: Tester puis écrire `EntrySheet`**

`src/features/entry/EntrySheet.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { FOODS, meal, OATS_60G, TODAY } from '../../test/fixtures';
import { EntrySheet } from './EntrySheet';

const mocks = vi.hoisted(() => ({
  foods: {} as { data?: unknown[]; isError?: boolean; error?: unknown; refetch?: () => void },
  profile: {} as { data?: { extraNutrients: string[] } },
}));
vi.mock('../../data/queries', () => ({
  useFoods: () => mocks.foods,
  useProfile: () => mocks.profile,
  useFavorites: () => ({ data: [] }),
}));

const handlers = () => ({ onClose: vi.fn(), onSubmit: vi.fn(), onDelete: vi.fn() });

beforeEach(() => {
  mocks.foods = { data: FOODS, isError: false, refetch: vi.fn() };
  mocks.profile = { data: { extraNutrients: [] } };
});

describe('EntrySheet', () => {
  it('annonce le chargement des aliments dans le panneau', () => {
    mocks.foods = { data: undefined, isError: false };
    render(<EntrySheet request={{ mode: 'add', date: TODAY }} {...handlers()} />);
    expect(screen.getByRole('dialog', { name: 'Ajouter' })).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des aliments');
  });
  it('propose de réessayer si les aliments ne se chargent pas', async () => {
    const refetch = vi.fn();
    mocks.foods = { data: undefined, isError: true, error: new Error('x'), refetch };
    render(
      <EntrySheet request={{ mode: 'edit', meal: meal('m1', 'lunch', [OATS_60G]) }} {...handlers()} />,
    );
    expect(screen.getByRole('dialog', { name: 'Modifier le repas' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger tes aliments.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalled();
  });
  it('affiche le formulaire avec les nutriments supplémentaires du profil', async () => {
    mocks.profile = { data: { extraNutrients: ['fiber'] } };
    render(<EntrySheet request={{ mode: 'add', date: TODAY }} {...handlers()} />);
    await userEvent.type(screen.getByRole('searchbox', { name: 'Rechercher un aliment' }), 'flocons');
    await userEvent.click(screen.getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
    expect(screen.getByRole('textbox', { name: 'Fibres (g)' })).toBeInTheDocument();
  });
});
```

`src/features/entry/EntrySheet.tsx` :

```tsx
import { userMessage } from '../../data/errors';
import { useFoods, useProfile } from '../../data/queries';
import type { Meal } from '../../domain/meals';
import type { ExtraNutrient } from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { useToday } from '../today/useToday';
import { EntryForm, entryTitle, type EntryRequest, type EntrySubmission } from './EntryForm';

const NO_EXTRAS: readonly ExtraNutrient[] = [];

function newId(): string {
  return crypto.randomUUID();
}

interface EntrySheetProps {
  request: EntryRequest;
  onClose: () => void;
  onSubmit: (submission: EntrySubmission) => void;
  onDelete: (meal: Meal) => void;
}

/** Charge les aliments et le profil, puis affiche le formulaire (aliments préchargés par EntryProvider). */
export function EntrySheet({ request, onClose, onSubmit, onDelete }: EntrySheetProps) {
  const today = useToday();
  const foods = useFoods();
  const extras = useProfile().data?.extraNutrients ?? NO_EXTRAS;

  if (!foods.data) {
    return (
      <Sheet open title={entryTitle(request)} onClose={onClose}>
        {foods.isError ? (
          <div role="alert" className="py-6 text-center">
            <p className="font-semibold">Impossible de charger tes aliments.</p>
            <p className="mt-1 text-sm text-mut">{userMessage(foods.error)}</p>
            <Button variant="ghost" className="mt-3" onClick={() => void foods.refetch()}>
              Réessayer
            </Button>
          </div>
        ) : (
          <p role="status" className="py-10 text-center text-sm text-mut">
            Chargement des aliments…
          </p>
        )}
      </Sheet>
    );
  }

  return (
    <EntryForm
      request={request}
      today={today}
      foods={foods.data}
      extras={extras}
      newId={newId}
      onClose={onClose}
      onSubmit={onSubmit}
      onDelete={onDelete}
    />
  );
}
```

Run: `npx vitest run src/features/entry`
Expected: PASS.

- [ ] **Step 6: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/entry
git commit -m "feat(saisie): panneau d'ajout et d'édition, favoris, enregistrement comme favori" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 16: `EntryProvider` — ouverture du panneau, enregistrement, suppression avec annulation

Le fournisseur est monté dans la coquille de l'app (tâche 18). Il reste monté quand le panneau se ferme : les toasts d'erreur des mutations et l'annulation d'une suppression fonctionnent après la fermeture. Les messages d'erreur passent par les options `onError` des hooks : un rappel donné à `mutate` serait perdu au démontage du panneau.

**Files:**
- Create: `src/features/entry/EntryProvider.tsx`, `src/features/entry/EntryProvider.test.tsx`

- [ ] **Step 1: Écrire les tests**

`src/features/entry/EntryProvider.test.tsx` :

```tsx
import { QueryClientProvider } from '@tanstack/react-query';
import { render, renderHook, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createQueryClient } from '../../data/queries';
import { toMealInput } from '../../domain/meals';
import { toIsoDate } from '../../domain/period';
import { FOODS, meal, OATS_60G } from '../../test/fixtures';
import { ToastProvider } from '../../ui/Toast';
import { DELETE_FAILED, EntryProvider, SAVE_FAILED, useEntry } from './EntryProvider';

const repos = vi.hoisted(() => ({ save: vi.fn(), remove: vi.fn(), createFavorite: vi.fn() }));
vi.mock('../../data/repos', () => ({
  getRepos: () => ({
    foods: { list: () => Promise.resolve(FOODS) },
    profile: { get: () => Promise.resolve({ extraNutrients: [] }) },
    favorites: { list: () => Promise.resolve([]), create: repos.createFavorite },
    meals: { save: repos.save, remove: repos.remove },
  }),
}));

const DAY = toIsoDate(new Date());
const LUNCH = meal('m1', 'lunch', [OATS_60G], { eatenOn: DAY });

function Harness() {
  const { openAdd, deleteMeal } = useEntry();
  return (
    <>
      <button onClick={() => openAdd(DAY, 'breakfast')}>ajouter</button>
      <button onClick={() => deleteMeal(LUNCH)}>supprimer</button>
    </>
  );
}

function setup() {
  render(
    <QueryClientProvider client={createQueryClient()}>
      <ToastProvider>
        <EntryProvider>
          <Harness />
        </EntryProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
}

async function addRestaurant({ favorite = false } = {}) {
  await userEvent.click(screen.getByText('ajouter'));
  const sheet = await screen.findByRole('dialog', { name: 'Ajouter' });
  await userEvent.click(within(sheet).getByRole('tab', { name: 'Saisie rapide' }));
  await userEvent.type(within(sheet).getByRole('textbox', { name: 'Nom' }), 'Restaurant');
  await userEvent.type(within(sheet).getByRole('textbox', { name: 'Énergie (kcal)' }), '850');
  await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au repas' }));
  if (favorite) {
    await userEvent.click(within(sheet).getByRole('checkbox', { name: 'Enregistrer comme favori' }));
  }
  await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
}

// Le spy reste une variable : la règle `no-console` interdit d'écrire `console.error` hors de logError.
const consoleError = vi.fn();

beforeEach(() => {
  repos.save.mockReset().mockResolvedValue(undefined);
  repos.remove.mockReset().mockResolvedValue(undefined);
  repos.createFavorite.mockReset().mockResolvedValue({});
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => vi.restoreAllMocks());

describe('EntryProvider', () => {
  it('enregistre le repas saisi et referme le panneau', async () => {
    setup();
    await addRestaurant();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(repos.save).toHaveBeenCalledWith(
      expect.objectContaining({
        eatenOn: DAY,
        slot: 'breakfast',
        items: [
          expect.objectContaining({
            label: 'Restaurant',
            values: expect.objectContaining({ kcal: 850 }),
          }),
        ],
      }),
    );
    expect(repos.createFavorite).not.toHaveBeenCalled();
  });
  it('crée aussi le favori demandé', async () => {
    setup();
    await addRestaurant({ favorite: true });
    await waitFor(() =>
      expect(repos.createFavorite).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Restaurant', defaultSlot: 'breakfast' }),
      ),
    );
  });
  it('annonce un enregistrement raté et le journalise', async () => {
    repos.save.mockRejectedValue(new Error('réseau'));
    setup();
    await addRestaurant();
    expect(await screen.findByText(SAVE_FAILED)).toBeInTheDocument();
    expect(consoleError).toHaveBeenCalledWith(
      '[NutriSuivi] Enregistrement du repas',
      expect.any(Error),
    );
  });
  it('supprime tout de suite et rétablit le repas avec « Annuler »', async () => {
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    expect(await screen.findByText('Repas supprimé')).toBeInTheDocument();
    expect(repos.remove).toHaveBeenCalledWith('m1');
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    await waitFor(() => expect(repos.save).toHaveBeenCalledWith(toMealInput(LUNCH)));
  });
  it('annonce une suppression ratée et ne rétablit rien', async () => {
    repos.remove.mockRejectedValue(new Error('réseau'));
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    expect(await screen.findByText(DELETE_FAILED)).toBeInTheDocument();
    expect(repos.save).not.toHaveBeenCalled();
  });
  it('exige un EntryProvider', () => {
    expect(() => renderHook(() => useEntry())).toThrow('EntryProvider');
  });
});
```

Run: `npx vitest run src/features/entry/EntryProvider.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 2: Écrire `EntryProvider`**

`src/features/entry/EntryProvider.tsx` :

```tsx
import { createContext, useContext, useState, type ReactNode } from 'react';
import { useCreateFavorite, useDeleteMeal, useFoods, useSaveMeal } from '../../data/queries';
import { toMealInput, type Meal } from '../../domain/meals';
import type { IsoDate } from '../../domain/period';
import type { MealSlot } from '../../domain/slots';
import { ErrorBoundary, ReloadFallback } from '../../ui/ErrorBoundary';
import { logError } from '../../ui/logError';
import { Sheet } from '../../ui/Sheet';
import { useToast } from '../../ui/Toast';
import type { EntryRequest, EntrySubmission } from './EntryForm';
import { EntrySheet } from './EntrySheet';

export const SAVE_FAILED = 'La saisie n’a pas été enregistrée. Réessaie.';
export const DELETE_FAILED = 'Le repas n’a pas été supprimé. Réessaie.';
export const FAVORITE_FAILED = 'Le favori n’a pas été enregistré. Réessaie.';

export interface EntryContextValue {
  /** Ouvre le panneau d'ajout pour `date` ; sans `slot`, le moment est choisi selon l'heure. */
  openAdd: (date: IsoDate, slot?: MealSlot) => void;
  openEdit: (meal: Meal) => void;
  /** Supprime tout de suite ; « Annuler » dans le toast réenregistre le repas à l'identique. */
  deleteMeal: (meal: Meal) => void;
}

const EntryContext = createContext<EntryContextValue | null>(null);

export function EntryProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [request, setRequest] = useState<EntryRequest | null>(null);
  useFoods(); // préchargement : le panneau s'ouvre sans attendre les aliments

  function failure(message: string, context: string) {
    return (error: unknown) => {
      logError(error, context);
      toast({ message, tone: 'error' });
    };
  }
  const saveMeal = useSaveMeal({ onError: failure(SAVE_FAILED, 'Enregistrement du repas') });
  const removeMeal = useDeleteMeal({ onError: failure(DELETE_FAILED, 'Suppression du repas') });
  const createFavorite = useCreateFavorite({
    onError: failure(FAVORITE_FAILED, 'Création du favori'),
  });

  const close = () => setRequest(null);

  function submit({ meal, favorite }: EntrySubmission) {
    close();
    saveMeal.mutate(meal);
    if (favorite) createFavorite.mutate(favorite);
  }

  function deleteMeal(meal: Meal) {
    close();
    // L'échec est déjà annoncé par onError ; ici, on retient seulement s'il y a quelque chose à rétablir.
    const deleted = removeMeal.mutateAsync(meal).then(
      () => true,
      () => false,
    );
    toast({
      message: 'Repas supprimé',
      action: {
        label: 'Annuler',
        onAction: () =>
          void deleted.then((ok) => {
            if (ok) saveMeal.mutate(toMealInput(meal));
          }),
      },
    });
  }

  const value: EntryContextValue = {
    openAdd: (date, slot) => setRequest({ mode: 'add', date, slot }),
    openEdit: (meal) => setRequest({ mode: 'edit', meal }),
    deleteMeal,
  };

  return (
    <EntryContext value={value}>
      {children}
      {request && (
        <ErrorBoundary
          onError={(error) => logError(error, 'Panneau de saisie')}
          fallback={
            <Sheet open title="Saisie" onClose={close}>
              <ReloadFallback />
            </Sheet>
          }
        >
          <EntrySheet request={request} onClose={close} onSubmit={submit} onDelete={deleteMeal} />
        </ErrorBoundary>
      )}
    </EntryContext>
  );
}

export function useEntry(): EntryContextValue {
  const value = useContext(EntryContext);
  if (!value) throw new Error('useEntry doit être utilisé dans un EntryProvider.');
  return value;
}
```

Le panneau est démonté à chaque fermeture : la limite d'erreur repart de zéro à l'ouverture suivante.

Run: `npx vitest run src/features/entry/EntryProvider.test.tsx`
Expected: PASS. React journalise lui-même l'erreur levée par `renderHook` dans le dernier test : la console est neutralisée par le `beforeEach`.

- [ ] **Step 3: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/entry/EntryProvider.tsx src/features/entry/EntryProvider.test.tsx
git commit -m "feat(saisie): fournisseur du panneau, toasts d'échec et annulation de suppression" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 17: Écran Jour (`/` et `/jour/:date`)

**Files:**
- Create: `src/features/today/DayPage.tsx`, `src/features/today/DayPage.test.tsx`

**Point reporté de la revue de la tâche 12** : un jour qui a des repas mais aucun objectif (antérieur au premier objectif) s'affiche « Rien saisi » dans le bandeau. Le trancher ici (libellé et test), sans changer le comportement d'un jour réellement vide.

- [ ] **Step 1: Écrire les tests**

`src/features/today/DayPage.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Meal } from '../../domain/meals';
import { GOAL, meal, OATS_60G, quickItem, TODAY, YESTERDAY } from '../../test/fixtures';
import { DayPage } from './DayPage';

const mocks = vi.hoisted(() => ({
  meals: {} as { data?: Meal[]; isError?: boolean; error?: unknown; refetch?: () => void },
  profile: {} as { data?: unknown },
  range: vi.fn(),
  entry: { openAdd: vi.fn(), openEdit: vi.fn(), deleteMeal: vi.fn() },
}));
vi.mock('../../data/queries', () => ({
  useMealsBetween: (from: string, to: string) => {
    mocks.range(from, to);
    return mocks.meals;
  },
  useGoals: () => ({ data: [GOAL] }),
  useProfile: () => mocks.profile,
}));
vi.mock('../entry/EntryProvider', () => ({ useEntry: () => mocks.entry }));

const BREAKFAST = meal('m1', 'breakfast', [OATS_60G]);
const PIZZA = meal('m2', 'dinner', [quickItem('Pizza', 900)], { eatenOn: YESTERDAY });

function Where() {
  return <p data-testid="where">{useLocation().pathname}</p>;
}

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/" element={<DayPage />} />
        <Route path="/jour/:date" element={<DayPage />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
}

const where = () => screen.getByTestId('where').textContent;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  mocks.meals = { data: [BREAKFAST, PIZZA], isError: false, refetch: vi.fn() };
  mocks.profile = {
    data: { displayName: 'Théo', tolerances: { kcalPct: 10, macroPct: 15 }, extraNutrients: [] },
  };
  mocks.range.mockClear();
  Object.values(mocks.entry).forEach((fn) => fn.mockClear());
});
afterEach(() => vi.useRealTimers());

describe('DayPage', () => {
  it('affiche aujourd’hui : salutation, anneaux, repas et semaine', () => {
    renderAt('/');
    expect(screen.getByRole('heading', { level: 1, name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(screen.getByText('Bonjour Théo')).toBeInTheDocument();
    expect(screen.getByText('Mercredi 9 décembre')).toBeInTheDocument();
    expect(screen.getByText('Semaine du 7 décembre')).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-12-07', '2026-12-13');
    expect(screen.getByRole('img', { name: /^Énergie : 220 sur 1\s650 kcal/ })).toBeInTheDocument();
    expect(screen.getByText(/^1\s430$/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Modifier : Flocons d’avoine, 220 kcal' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Pizza/ })).toBeNull();
    expect(screen.getByRole('link', { name: 'Mardi 8 décembre, Écart' })).toBeInTheDocument();
  });
  it('affiche hier, avec un retour à aujourd’hui', () => {
    renderAt('/jour/2026-12-08');
    expect(screen.getByRole('heading', { level: 1, name: 'Hier' })).toBeInTheDocument();
    expect(screen.getByText('Mardi 8 décembre')).toBeInTheDocument();
    expect(screen.queryByText('Bonjour Théo')).toBeNull();
    expect(screen.getByRole('link', { name: 'Aujourd’hui' })).toHaveAttribute('href', '/');
    expect(screen.getByRole('button', { name: 'Modifier : Pizza, 900 kcal' })).toBeInTheDocument();
  });
  it('charge la semaine d’un jour plus ancien', () => {
    mocks.meals = { data: [], isError: false };
    renderAt('/jour/2026-12-01');
    expect(screen.getByRole('heading', { level: 1, name: 'Mardi 1er décembre' })).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-11-30', '2026-12-06');
  });
  it.each(['/jour/2026-12-09', '/jour/2026-12-10', '/jour/2026-13-01', '/jour/hier'])(
    'ramène %s à l’accueil',
    (path) => {
      renderAt(path);
      expect(where()).toBe('/');
      expect(screen.getByRole('heading', { level: 1, name: 'Aujourd’hui' })).toBeInTheDocument();
    },
  );
  it('navigue de semaine en semaine sans dépasser aujourd’hui', async () => {
    renderAt('/jour/2026-12-08');
    expect(screen.getByRole('button', { name: 'Semaine suivante' })).toBeDisabled();
    await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    expect(where()).toBe('/jour/2026-12-01');
    await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Semaine suivante' }));
    expect(where()).toBe('/jour/2026-12-01');
  });
  it('la semaine suivante s’arrête à aujourd’hui', async () => {
    renderAt('/jour/2026-12-03');
    await userEvent.click(screen.getByRole('button', { name: 'Semaine suivante' }));
    expect(where()).toBe('/');
  });
  it('affiche un squelette pendant le chargement, puis une erreur avec « Réessayer »', async () => {
    mocks.meals = { data: undefined, isError: false };
    const { unmount } = render(
      <MemoryRouter>
        <DayPage />
      </MemoryRouter>,
    );
    expect(screen.getByRole('status')).toHaveTextContent('Chargement des repas');
    unmount();
    const refetch = vi.fn();
    mocks.meals = { data: undefined, isError: true, error: new Error('x'), refetch };
    renderAt('/');
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger tes repas.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalled();
  });
  it('ouvre le panneau pour modifier un repas ou en ajouter un au jour affiché', async () => {
    renderAt('/');
    await userEvent.click(screen.getByRole('button', { name: 'Modifier : Flocons d’avoine, 220 kcal' }));
    expect(mocks.entry.openEdit).toHaveBeenCalledWith(BREAKFAST);
    mocks.meals = { data: [], isError: false };
    renderAt('/jour/2026-12-05');
    await userEvent.click(screen.getByRole('button', { name: 'Saisir un repas' }));
    expect(mocks.entry.openAdd).toHaveBeenCalledWith('2026-12-05');
  });
  it('affiche les tuiles des nutriments supplémentaires activés', () => {
    mocks.profile = {
      data: { displayName: null, tolerances: { kcalPct: 10, macroPct: 15 }, extraNutrients: ['fiber'] },
    };
    renderAt('/');
    expect(screen.getByText('Fibres')).toBeInTheDocument();
    expect(screen.getByText('Bonjour')).toBeInTheDocument();
  });
});
```

`vi.useFakeTimers({ toFake: ['Date'] })` ne simule que la date : `userEvent` garde ses vrais minuteurs. Dans le test « ouvre le panneau », le second `renderAt` s'ajoute au premier : le bouton « Saisir un repas » n'existe que dans le second (le premier jour a un repas).

Run: `npx vitest run src/features/today/DayPage.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 2: Écrire `DayPage`**

`src/features/today/DayPage.tsx` :

```tsx
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Link, Navigate, useNavigate, useParams } from 'react-router';
import { userMessage } from '../../data/errors';
import { useGoals, useMealsBetween, useProfile } from '../../data/queries';
import { DEFAULT_TOLERANCES } from '../../domain/dayStatus';
import { goalForDate } from '../../domain/goals';
import { mealsTotals, summarizeDays } from '../../domain/meals';
import { addDaysIso, daysOf, isIsoDate, weekOf, type IsoDate } from '../../domain/period';
import { evaluateDays } from '../../domain/stats';
import { Button } from '../../ui/Button';
import { useEntry } from '../entry/EntryProvider';
import { DaySummaryCard } from './DaySummaryCard';
import { dayPath, dayTitle, longDate, weekLabel } from './dayLabels';
import { MealList } from './MealList';
import { NutrientTiles } from './NutrientTiles';
import { useToday } from './useToday';
import { WeekStrip } from './WeekStrip';

/** `/` : aujourd'hui. `/jour/:date` : un jour passé ; une date invalide, future ou d'aujourd'hui ramène à `/`. */
export function DayPage() {
  const { date } = useParams();
  const today = useToday();
  if (date !== undefined && (!isIsoDate(date) || date >= today)) {
    return <Navigate to="/" replace />;
  }
  return <DayView date={date ?? today} today={today} />;
}

const NAV_BUTTON =
  'grid size-11 cursor-pointer place-items-center rounded-full text-ink transition-colors duration-200 hover:bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to disabled:cursor-not-allowed disabled:opacity-30';

function DaySkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Chargement des repas…</span>
      <div className="h-[182px] animate-pulse rounded-card bg-card motion-reduce:animate-none" />
      <div className="grid grid-cols-3 gap-2.5">
        {[0, 1, 2].map((i) => (
          <div key={i} className="h-24 animate-pulse rounded-tile bg-card motion-reduce:animate-none" />
        ))}
      </div>
      <div className="h-32 animate-pulse rounded-card bg-card motion-reduce:animate-none" />
    </div>
  );
}

function DayView({ date, today }: { date: IsoDate; today: IsoDate }) {
  const navigate = useNavigate();
  const week = weekOf(date);
  const meals = useMealsBetween(week.start, week.end);
  const goals = useGoals().data ?? [];
  const profile = useProfile().data;
  const { openAdd, openEdit, deleteMeal } = useEntry();

  const weekMeals = meals.data ?? [];
  const evaluations = evaluateDays(
    daysOf(week),
    summarizeDays(weekMeals, goals),
    today,
    profile?.tolerances ?? DEFAULT_TOLERANCES,
  );
  const evaluation = evaluations.find((e) => e.day === date);
  const dayMeals = weekMeals.filter((m) => m.eatenOn === date);
  const isToday = date === today;
  const title = dayTitle(date, today);
  const nextWeek = addDaysIso(date, 7);

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <header className="flex items-start justify-between gap-3">
        <div>
          {isToday && (
            <p className="text-sm font-semibold text-mut">
              {profile?.displayName ? `Bonjour ${profile.displayName}` : 'Bonjour'}
            </p>
          )}
          <h1 className="font-head text-3xl font-extrabold tracking-tight">{title}</h1>
          {title !== longDate(date, today) && (
            <p className="text-sm font-semibold text-mut">{longDate(date, today)}</p>
          )}
        </div>
        {!isToday && (
          <Link
            to="/"
            className="mt-1 inline-flex min-h-11 shrink-0 items-center rounded-full bg-track px-4 text-sm font-bold text-ink transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
          >
            Aujourd’hui
          </Link>
        )}
      </header>

      <div className="flex flex-col gap-1">
        <div className="flex items-center justify-between gap-2">
          <p className="text-sm font-bold text-mut">{weekLabel(week.start, today)}</p>
          <div className="flex gap-1">
            <button
              type="button"
              aria-label="Semaine précédente"
              onClick={() => navigate(dayPath(addDaysIso(date, -7), today))}
              className={NAV_BUTTON}
            >
              <ChevronLeft aria-hidden className="size-5" />
            </button>
            <button
              type="button"
              aria-label="Semaine suivante"
              disabled={week.end >= today}
              onClick={() => navigate(dayPath(nextWeek > today ? today : nextWeek, today))}
              className={NAV_BUTTON}
            >
              <ChevronRight aria-hidden className="size-5" />
            </button>
          </div>
        </div>
        <WeekStrip days={evaluations} selected={date} today={today} />
      </div>

      {meals.data ? (
        <>
          <DaySummaryCard
            totals={mealsTotals(dayMeals)}
            goal={goalForDate(goals, date)?.values ?? null}
            status={evaluation?.status ?? 'empty'}
            inProgress={isToday}
          />
          <NutrientTiles
            totals={mealsTotals(dayMeals)}
            goal={goalForDate(goals, date)?.values ?? null}
            extras={profile?.extraNutrients ?? []}
          />
          <MealList
            meals={dayMeals}
            isToday={isToday}
            onEdit={openEdit}
            onDelete={deleteMeal}
            onAdd={() => openAdd(date)}
          />
        </>
      ) : meals.isError ? (
        <div role="alert" className="rounded-card bg-card p-5 text-center shadow-card">
          <p className="font-head text-lg font-bold">Impossible de charger tes repas.</p>
          <p className="mt-1 text-sm text-mut">{userMessage(meals.error)}</p>
          <Button className="mt-3" onClick={() => void meals.refetch()}>
            Réessayer
          </Button>
        </div>
      ) : (
        <DaySkeleton />
      )}
    </main>
  );
}
```

Un rafraîchissement raté garde les repas en cache affichés (comme les objectifs dans `GoalsGate`) : l'erreur ne s'affiche que sans données.

Run: `npx vitest run src/features/today/DayPage.test.tsx`
Expected: PASS. Pizza : 900 kcal pour 1 650 (écart de 45 %), d'où « Écart » pour mardi.

- [ ] **Step 3: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/today/DayPage.tsx src/features/today/DayPage.test.tsx
git commit -m "feat(jour): écran Jour réel, navigation entre les jours et les semaines" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 18: Coquille de l'app — barre d'onglets, « + », routes, `GoalsGate`, limites d'erreur par écran

**Files:**
- Modify: `src/app/guards.tsx`, `src/app/guards.test.tsx`, `src/app/routes.tsx`, `src/app/App.tsx`, `src/app/App.test.tsx`
- Create: `src/app/ScreenBoundary.tsx`, `src/app/ScreenBoundary.test.tsx`, `src/app/AppShell.tsx`, `src/app/TabBar.tsx`, `src/app/TabBar.test.tsx`
- Create: `src/features/placeholder/ComingSoonPage.tsx`, `src/features/settings/SettingsPage.tsx`, `src/features/settings/SettingsPage.test.tsx`
- Delete: `src/features/today/TodayPreview.tsx`, `src/features/today/TodayPreview.test.tsx`

- [ ] **Step 1: Fusionner les gardes d'objectifs en `GoalsGate`**

Dans `src/app/guards.tsx`, remplacer les deux fonctions `RequireGoals` et `RequireNoGoals` (et leurs commentaires) par :

```tsx
/**
 * Garde d'objectifs. `need="goals"` : l'app n'a de sens qu'avec des objectifs, sans eux on passe
 * par le premier lancement. `need="no-goals"` : le premier lancement est réservé aux comptes sans
 * objectif. Un rafraîchissement raté garde les données en cache : l'erreur ne s'affiche que sans données.
 */
export function GoalsGate({ need }: { need: 'goals' | 'no-goals' }) {
  const goals = useGoals();
  if (goals.data) {
    const hasGoals = goals.data.length > 0;
    if (need === 'goals') return hasGoals ? <Outlet /> : <Navigate to="/bienvenue" replace />;
    return hasGoals ? <Navigate to="/" replace /> : <Outlet />;
  }
  if (goals.isError) return <GoalsError error={goals.error} onRetry={() => void goals.refetch()} />;
  return <Splash />;
}
```

Dans `src/app/guards.test.tsx` (et `src/app/App.test.tsx` pour le premier point) :
- `import type { Session } from '@supabase/supabase-js';` devient `import type { Session } from '../data/authRepo';` (point relevé à la revue de la tâche 1) ;
- l'import devient `import { GoalsGate, GuestOnly, RecoveryRedirect, RequireAuth, RequireRecovery } from './guards';` ;
- `<Route element={<RequireNoGoals />}>` devient `<Route element={<GoalsGate need="no-goals" />}>` ;
- `<Route element={<RequireGoals />}>` devient `<Route element={<GoalsGate need="goals" />}>`.

Les tests existants couvrent les deux valeurs de `need` (accueil, `/bienvenue`, attente, erreur, cache).

Run: `npx vitest run src/app/guards.test.tsx`
Expected: PASS.

- [ ] **Step 2: Limite d'erreur par écran**

`src/app/ScreenBoundary.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Link, MemoryRouter, Route, Routes } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ScreenBoundary } from './ScreenBoundary';

function Boom(): never {
  throw new Error('panne');
}

const consoleError = vi.fn();

beforeEach(() => {
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => vi.restoreAllMocks());

describe('ScreenBoundary', () => {
  it('isole un écran en panne, le journalise, et repart à zéro sur un autre écran', async () => {
    render(
      <MemoryRouter initialEntries={['/panne']}>
        <Link to="/ok">autre écran</Link>
        <Routes>
          <Route element={<ScreenBoundary />}>
            <Route path="/panne" element={<Boom />} />
            <Route path="/ok" element={<p>écran ok</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByRole('alert')).toHaveTextContent('Cet écran a rencontré un problème.');
    expect(consoleError).toHaveBeenCalledWith('[NutriSuivi] Écran /panne', expect.any(Error));
    await userEvent.click(screen.getByText('autre écran'));
    expect(screen.getByText('écran ok')).toBeInTheDocument();
  });
});
```

`src/app/ScreenBoundary.tsx` :

```tsx
import { Outlet, useLocation } from 'react-router';
import { ErrorBoundary } from '../ui/ErrorBoundary';
import { logError } from '../ui/logError';

/** Une limite d'erreur par écran (spec §9), remise à zéro à chaque changement d'adresse. */
export function ScreenBoundary() {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary key={pathname} onError={(error) => logError(error, `Écran ${pathname}`)}>
      <Outlet />
    </ErrorBoundary>
  );
}
```

Run: `npx vitest run src/app/ScreenBoundary.test.tsx`
Expected: PASS.

- [ ] **Step 3: Tester la barre d'onglets**

`src/app/TabBar.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { TabBar, viewedDay } from './TabBar';

const entry = vi.hoisted(() => ({ openAdd: vi.fn() }));
vi.mock('../features/entry/EntryProvider', () => ({ useEntry: () => entry }));

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <TabBar />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  entry.openAdd.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('TabBar', () => {
  it('mène aux quatre onglets et marque l’onglet actif', () => {
    renderAt('/jour/2026-12-08');
    const nav = screen.getByRole('navigation', { name: 'Navigation principale' });
    expect(nav).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Jour' })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: 'Historique' })).toHaveAttribute('href', '/historique');
    expect(screen.getByRole('link', { name: 'Bilan' })).toHaveAttribute('href', '/bilan');
    expect(screen.getByRole('link', { name: 'Réglages' })).not.toHaveAttribute('aria-current');
  });
  it('le « + » ajoute au jour affiché', async () => {
    renderAt('/jour/2026-12-08');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un repas' }));
    expect(entry.openAdd).toHaveBeenCalledWith('2026-12-08');
  });
  it('le « + » ajoute à aujourd’hui ailleurs', async () => {
    renderAt('/reglages');
    expect(screen.getByRole('link', { name: 'Réglages' })).toHaveAttribute('aria-current', 'page');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un repas' }));
    expect(entry.openAdd).toHaveBeenCalledWith('2026-12-09');
  });
});

describe('viewedDay', () => {
  it('ne retient qu’un jour passé valide', () => {
    expect(viewedDay('/', '2026-12-09')).toBe('2026-12-09');
    expect(viewedDay('/jour/2026-12-01', '2026-12-09')).toBe('2026-12-01');
    expect(viewedDay('/jour/2030-01-01', '2026-12-09')).toBe('2026-12-09');
    expect(viewedDay('/jour/abc', '2026-12-09')).toBe('2026-12-09');
  });
});
```

Run: `npx vitest run src/app/TabBar.test.tsx`
Expected: FAIL (module introuvable).

- [ ] **Step 4: Écrire `TabBar` et `AppShell`**

`src/app/TabBar.tsx` :

```tsx
import { CalendarDays, ChartColumn, History, Plus, Settings, type LucideIcon } from 'lucide-react';
import { Link, matchPath, useLocation } from 'react-router';
import { isIsoDate, type IsoDate } from '../domain/period';
import { useEntry } from '../features/entry/EntryProvider';
import { useToday } from '../features/today/useToday';

interface Tab {
  to: string;
  label: string;
  icon: LucideIcon;
  isActive: (pathname: string) => boolean;
}

const LEFT_TABS: Tab[] = [
  {
    to: '/',
    label: 'Jour',
    icon: CalendarDays,
    isActive: (p) => p === '/' || p.startsWith('/jour/'),
  },
  { to: '/historique', label: 'Historique', icon: History, isActive: (p) => p === '/historique' },
];
const RIGHT_TABS: Tab[] = [
  { to: '/bilan', label: 'Bilan', icon: ChartColumn, isActive: (p) => p === '/bilan' },
  { to: '/reglages', label: 'Réglages', icon: Settings, isActive: (p) => p === '/reglages' },
];

/** Jour affiché par l'écran courant (un jour passé de `/jour/:date`), sinon aujourd'hui. */
export function viewedDay(pathname: string, today: IsoDate): IsoDate {
  const date = matchPath('/jour/:date', pathname)?.params.date;
  return date && isIsoDate(date) && date < today ? date : today;
}

function TabLink({ tab, pathname }: { tab: Tab; pathname: string }) {
  const active = tab.isActive(pathname);
  const Icon = tab.icon;
  return (
    <Link
      to={tab.to}
      aria-current={active ? 'page' : undefined}
      className={`flex min-h-14 flex-col items-center justify-center gap-0.5 rounded-[20px] text-[11px] font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to ${active ? 'bg-status-ok-bg text-status-ok-ink' : 'text-mut hover:text-ink'}`}
    >
      <Icon aria-hidden className="size-5" />
      {tab.label}
    </Link>
  );
}

/** Barre d'onglets flottante : Jour · Historique · [+] · Bilan · Réglages (spec §6). */
export function TabBar() {
  const { pathname } = useLocation();
  const today = useToday();
  const { openAdd } = useEntry();

  return (
    <nav
      aria-label="Navigation principale"
      className="fixed inset-x-0 bottom-0 z-30 px-4 pb-[max(env(safe-area-inset-bottom),0.75rem)]"
    >
      <div className="mx-auto grid max-w-md grid-cols-5 items-center gap-1 rounded-[28px] bg-card p-1.5 shadow-card ring-1 ring-line">
        {LEFT_TABS.map((tab) => (
          <TabLink key={tab.to} tab={tab} pathname={pathname} />
        ))}
        <button
          type="button"
          aria-label="Ajouter un repas"
          onClick={() => openAdd(viewedDay(pathname, today))}
          className="mx-auto -mt-7 grid size-14 cursor-pointer place-items-center rounded-full bg-linear-to-br from-cta-from to-cta-to text-on-cta shadow-card transition-transform duration-200 hover:scale-105 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to motion-reduce:transition-none"
        >
          <Plus aria-hidden className="size-7" />
        </button>
        {RIGHT_TABS.map((tab) => (
          <TabLink key={tab.to} tab={tab} pathname={pathname} />
        ))}
      </div>
    </nav>
  );
}
```

`src/app/AppShell.tsx` :

```tsx
import { EntryProvider } from '../features/entry/EntryProvider';
import { ScreenBoundary } from './ScreenBoundary';
import { TabBar } from './TabBar';

/**
 * Écrans connectés : panneau d'ajout disponible partout, barre d'onglets toujours utilisable
 * (la limite d'erreur n'entoure que l'écran), marge basse pour ne rien cacher sous la barre.
 */
export function AppShell() {
  return (
    <EntryProvider>
      <div className="pb-[calc(env(safe-area-inset-bottom)+7rem)]">
        <ScreenBoundary />
      </div>
      <TabBar />
    </EntryProvider>
  );
}
```

Run: `npx vitest run src/app/TabBar.test.tsx`
Expected: PASS.

- [ ] **Step 5: Pages Historique, Bilan et Réglages**

`src/features/placeholder/ComingSoonPage.tsx` :

```tsx
/** Onglet prévu par la spec mais livré par un plan suivant. */
export function ComingSoonPage({ title, description }: { title: string; description: string }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <h1 className="font-head text-3xl font-extrabold tracking-tight">{title}</h1>
      <div className="rounded-card bg-card p-5 shadow-card">
        <p className="font-head text-lg font-bold">Bientôt disponible</p>
        <p className="mt-1 text-sm text-mut">{description}</p>
      </div>
    </main>
  );
}
```

`src/features/settings/SettingsPage.test.tsx` (reprend les tests de déconnexion de `TodayPreview`) :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsPage } from './SettingsPage';

const mocks = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth: { signOut: mocks.signOut } }) }));

function renderPage() {
  render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  );
}

const consoleError = vi.fn();

beforeEach(() => {
  mocks.signOut.mockReset().mockResolvedValue(undefined);
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => vi.restoreAllMocks());

describe('SettingsPage', () => {
  it('déconnecte au clic', async () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Réglages' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(mocks.signOut).toHaveBeenCalled();
  });
  it('affiche un message si la déconnexion échoue, et journalise l’erreur', async () => {
    mocks.signOut.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(consoleError).toHaveBeenCalledWith('[NutriSuivi] Déconnexion', expect.any(Error));
  });
  it('ne déconnecte qu’une fois en cas de double clic', async () => {
    mocks.signOut.mockReturnValue(new Promise(() => {}));
    renderPage();
    await userEvent.dblClick(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
  });
  it('mène à la politique de confidentialité', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
  });
});
```

`src/features/settings/SettingsPage.tsx` :

```tsx
import { ChevronRight, LogOut, ShieldCheck } from 'lucide-react';
import { useId, useState } from 'react';
import { Link } from 'react-router';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { logError } from '../../ui/logError';

/** Réglages minimaux du plan 3 ; objectifs, aliments, favoris et compte arrivent au plan 5. */
export function SettingsPage() {
  const accountId = useId();
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signOut() {
    setPending(true);
    setError(null);
    try {
      await getRepos().auth.signOut();
    } catch (cause) {
      logError(cause, 'Déconnexion');
      setError(userMessage(cause));
      setPending(false);
    }
  }

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <h1 className="font-head text-3xl font-extrabold tracking-tight">Réglages</h1>
      <p className="text-sm text-mut">
        Objectifs, tolérances, aliments et favoris seront réglables dans une prochaine version.
      </p>

      <section
        aria-labelledby={accountId}
        className="flex flex-col gap-3 rounded-card bg-card p-4 shadow-card"
      >
        <h2 id={accountId} className="font-head text-lg font-bold">
          Compte
        </h2>
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <Button variant="ghost" loading={pending} onClick={() => void signOut()}>
          <LogOut aria-hidden className="size-5" />
          Se déconnecter
        </Button>
      </section>

      <Link
        to="/confidentialite"
        className="flex min-h-14 items-center gap-3 rounded-card bg-card px-4 font-semibold shadow-card transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
      >
        <ShieldCheck aria-hidden className="size-5 text-brand-to" />
        <span className="flex-1">Confidentialité</span>
        <ChevronRight aria-hidden className="size-5 text-mut" />
      </Link>
    </main>
  );
}
```

Run: `npx vitest run src/features/settings`
Expected: PASS.

- [ ] **Step 6: Routes, `App` et suppression de l'aperçu**

`src/app/routes.tsx` devient :

```tsx
import { Navigate, Route, Routes } from 'react-router';
import { ForgotPasswordPage } from '../features/auth/ForgotPasswordPage';
import { LoginPage } from '../features/auth/LoginPage';
import { NewPasswordPage } from '../features/auth/NewPasswordPage';
import { SignupPage } from '../features/auth/SignupPage';
import { OnboardingPage } from '../features/onboarding/OnboardingPage';
import { ComingSoonPage } from '../features/placeholder/ComingSoonPage';
import { PrivacyPage } from '../features/privacy/PrivacyPage';
import { SettingsPage } from '../features/settings/SettingsPage';
import { DayPage } from '../features/today/DayPage';
import { AppShell } from './AppShell';
import { GoalsGate, GuestOnly, RecoveryRedirect, RequireAuth, RequireRecovery } from './guards';
import { ScreenBoundary } from './ScreenBoundary';

export function AppRoutes() {
  return (
    <Routes>
      <Route element={<ScreenBoundary />}>
        <Route element={<RecoveryRedirect />}>
          <Route element={<GuestOnly />}>
            <Route path="/connexion" element={<LoginPage />} />
            <Route path="/inscription" element={<SignupPage />} />
            <Route path="/mot-de-passe-oublie" element={<ForgotPasswordPage />} />
          </Route>
          <Route path="/confidentialite" element={<PrivacyPage />} />
          <Route element={<RequireAuth />}>
            <Route element={<RequireRecovery />}>
              <Route path="/nouveau-mot-de-passe" element={<NewPasswordPage />} />
            </Route>
            <Route element={<GoalsGate need="no-goals" />}>
              <Route path="/bienvenue" element={<OnboardingPage />} />
            </Route>
            <Route element={<GoalsGate need="goals" />}>
              <Route element={<AppShell />}>
                <Route path="/" element={<DayPage />} />
                <Route path="/jour/:date" element={<DayPage />} />
                <Route
                  path="/historique"
                  element={
                    <ComingSoonPage
                      title="Historique"
                      description="Le calendrier de tes journées arrive dans la prochaine version."
                    />
                  }
                />
                <Route
                  path="/bilan"
                  element={
                    <ComingSoonPage
                      title="Bilan"
                      description="Le bilan de la semaine et du mois arrive dans la prochaine version."
                    />
                  }
                />
                <Route path="/reglages" element={<SettingsPage />} />
              </Route>
            </Route>
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Route>
    </Routes>
  );
}
```

La limite de premier niveau couvre les pages hors coquille (connexion, premier lancement…) ; dans la coquille, celle d'`AppShell` attrape l'erreur avant elle et garde la barre d'onglets.

`src/app/App.tsx` : importer `import { ToastProvider } from '../ui/Toast';` et entourer `AuthProvider` :

```tsx
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider initialLinkError={linkError}>
          <HashRouter>
            <AppRoutes />
          </HashRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
```

Supprimer l'aperçu :

```bash
git rm src/features/today/TodayPreview.tsx src/features/today/TodayPreview.test.tsx
```

- [ ] **Step 7: Test d'intégration de l'app**

`src/app/App.test.tsx` devient :

```tsx
import { render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthListener, Session } from '../data/authRepo';
import type { Meal, MealInput } from '../domain/meals';
import { consumeAuthLinkError } from '../features/auth/authLinkError';
import { FOODS, GOAL } from '../test/fixtures';
import { App } from './App';

const mocks = vi.hoisted(() => ({
  session: null as unknown,
  goals: [] as unknown[],
  meals: [] as Meal[],
  save: vi.fn(),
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
    profile: {
      get: () =>
        Promise.resolve({
          displayName: 'Théo',
          tolerances: { kcalPct: 10, macroPct: 15 },
          extraNutrients: [],
        }),
    },
    foods: { list: () => Promise.resolve(FOODS) },
    favorites: { list: () => Promise.resolve([]), create: vi.fn() },
    meals: {
      listBetween: (from: string, to: string) =>
        Promise.resolve(mocks.meals.filter((m) => m.eatenOn >= from && m.eatenOn <= to)),
      save: mocks.save,
      remove: vi.fn(),
    },
  }),
}));

function signedInWithGoal() {
  mocks.session = { user: { id: 'u1' } };
  mocks.goals = [GOAL];
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 8, 0)); // 8 h : petit-déjeuner présélectionné
  window.location.hash = '';
  mocks.session = null;
  mocks.goals = [];
  mocks.meals = [];
  mocks.save.mockReset().mockImplementation(async (meal: MealInput) => {
    mocks.meals = [
      ...mocks.meals.filter((m) => m.id !== meal.id),
      { ...meal, createdAt: '2026-12-09T07:00:00Z' },
    ];
  });
});
afterEach(() => vi.useRealTimers());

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
    signedInWithGoal();
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(await screen.findByText('Bonjour Théo')).toBeInTheDocument();
    expect(await screen.findByText('Ajoute ton premier repas')).toBeInTheDocument();
  });
  it('le « + » ajoute 60 g de flocons et met à jour les anneaux (critère 13.2)', async () => {
    signedInWithGoal();
    render(<App />);
    await screen.findByText('Ajoute ton premier repas');
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un repas' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ajouter' });
    await userEvent.type(
      within(sheet).getByRole('searchbox', { name: 'Rechercher un aliment' }),
      'flocons',
    );
    await userEvent.click(within(sheet).getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
    const quantity = within(sheet).getByRole('textbox', { name: 'Quantité (g)' });
    await userEvent.clear(quantity);
    await userEvent.type(quantity, '60');
    expect(within(sheet).getByRole('textbox', { name: 'Énergie (kcal)' })).toHaveValue('220');
    expect(within(sheet).getByRole('textbox', { name: 'Protéines (g)' })).toHaveValue('8,1');
    expect(within(sheet).getByRole('textbox', { name: 'Lipides (g)' })).toHaveValue('4,2');
    expect(within(sheet).getByRole('textbox', { name: 'Glucides (g)' })).toHaveValue('35,4');
    await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({
        eatenOn: '2026-12-09',
        slot: 'breakfast',
        items: [
          expect.objectContaining({
            foodId: 'f-oats',
            quantityG: 60,
            values: expect.objectContaining({ kcal: 220, protein: 8.1, fat: 4.2, carbs: 35.4 }),
          }),
        ],
      }),
    );
    expect(
      await screen.findByRole('img', { name: /^Énergie : 220 sur 1\s650 kcal/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('button', { name: 'Modifier : Flocons d’avoine, 220 kcal' }),
    ).toBeInTheDocument();
  });
  it('la barre d’onglets mène à Historique, Bilan, Réglages et retour au Jour', async () => {
    signedInWithGoal();
    render(<App />);
    await userEvent.click(await screen.findByRole('link', { name: 'Historique' }));
    expect(await screen.findByRole('heading', { name: 'Historique' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Bilan' }));
    expect(await screen.findByRole('heading', { name: 'Bilan' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Réglages' }));
    expect(await screen.findByRole('button', { name: 'Se déconnecter' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('link', { name: 'Jour' }));
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
  });
  it('ouvre un jour passé par son adresse', async () => {
    signedInWithGoal();
    window.location.hash = '#/jour/2026-12-08';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Hier' })).toBeInTheDocument();
  });
  it('la politique de confidentialité est accessible déconnecté comme connecté', async () => {
    window.location.hash = '#/confidentialite';
    const { unmount } = render(<App />);
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    const title = screen.getByRole('heading', { level: 1 }).textContent;
    unmount();
    mocks.session = { user: { id: 'u1' } };
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: title ?? '' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/confidentialite');
  });
  it('une adresse inconnue redirige vers l’accueil', async () => {
    signedInWithGoal();
    window.location.hash = '#/n-importe-quoi';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });
  it('un lien expiré revenant avec l’erreur dans le hash mène à la connexion avec l’explication', async () => {
    window.history.replaceState(
      null,
      '',
      '/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
    );
    // Comme main.tsx : l'URL est lue et nettoyée avant le montage de HashRouter.
    const linkError = consumeAuthLinkError(window.location, window.history);
    render(<App linkError={linkError} />);
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Ce lien a expiré');
    expect(window.location.hash).toBe('#/connexion');
  });
});
```

Les types `AuthListener` et `Session` viennent de `src/data/authRepo.ts` (réexport de la tâche 1).

Run: `npx vitest run src/app`
Expected: PASS.

- [ ] **Step 8: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert. `grep -rn "TodayPreview\|RequireGoals\|RequireNoGoals" src` ne renvoie rien.

```bash
git add src/app src/features/placeholder src/features/settings
git commit -m "feat(app): barre d'onglets avec bouton +, écran Jour réel, limites d'erreur par écran, GoalsGate" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 19: Vérification finale, documentation et test réel

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md`, `docs/superpowers/specs/2026-12-08-nutrisuivi-design.md`

- [ ] **Step 1: Contrôles complets**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run test:coverage`
Expected: tout est vert ; 100 % de couverture sur `src/domain/`.

Run: `grep -rEo "sb_secret_[A-Za-z0-9_-]{10,}|service_role" dist || echo "aucune clé secrète dans le build"`
Expected: `aucune clé secrète dans le build`.

Run: `npm run verify:rls`
Expected: tous les contrôles passent, y compris ceux de `save_meal` et des favoris (tâche 5). Ne jamais afficher la clé utilisée.

- [ ] **Step 2: Conseils Supabase (contrôleur)**

Avec le connecteur Supabase **personnel**, projet `fhfsaimbwabjvakhgure` : `get_advisors` (types `security` et `performance`).
Expected: aucune alerte nouvelle liée à `save_meal` ou `check_favorite_items`.

- [ ] **Step 3: Vérification visuelle (contrôleur, avec le propriétaire)**

Démarrer l'aperçu avec la configuration `app` de `.claude/launch.json` (`npm run dev`, port 5173). Claude ne saisit pas de mot de passe : le propriétaire se connecte lui-même dans le panneau d'aperçu, puis le contrôleur vérifie, à 375 px, en clair puis en sombre :
- écran Jour : anneaux, tuiles, bandeau des 7 jours avec pastilles, liste des repas, état vide ;
- panneau d'ajout : les trois onglets, le pas de quantité, le badge « corrigé », le total et le bouton principal visibles au-dessus du clavier ;
- toast « Repas supprimé · Annuler » au-dessus de la barre d'onglets ;
- aucun texte coupé, contraste des pastilles de statut et des boutons, focus visible au clavier ;
- console du navigateur sans erreur.

Corriger tout défaut avant de continuer (nouveau commit `fix(…)`).

- [ ] **Step 4: Documentation**

`README.md` :
- tableau des plans : ligne 3 → `| 3   | Saisie et écran du jour      | ✅ fait (tag `plan-3-saisie-jour`)      |`, ligne 4 → `⏭️ prochain : plan à écrire` (Prettier réaligne le tableau) ;
- paragraphe d'état : « Aujourd'hui, on peut s'inscrire (email confirmé via Brevo), se connecter, fixer ses objectifs, réinitialiser son mot de passe, **saisir ses repas** (aliments, saisie rapide, favoris), les modifier ou les supprimer, et suivre sa journée et sa semaine sur l'écran Jour. Historique et Bilan arrivent au plan 4. » ;
- liste des migrations : ajouter `6. `…06_meal_entry.sql` : `save_meal` (repas et lignes en une transaction), contrôle des aliments cités par un favori ;` ;
- organisation du code : `features/  écrans par fonctionnalité (auth, onboarding, goals, privacy, today, entry, settings, placeholder)` et `app/       routes (HashRouter), gardes, coquille (barre d'onglets, bouton +)` ;
- documentation : ajouter `[plan 3](docs/superpowers/plans/2026-12-09-plan-3-saisie-jour.md)` aux plans exécutés ;
- « Continuer avec Claude Code », étape 3 : « Écris le plan 4 ».

`CLAUDE.md`, section « État » :
- « Plans 1, 2 et 3 terminés, fusionnés dans `main` et tagués (`plan-1-fondations`, `plan-2-supabase-comptes`, `plan-3-saisie-jour`). »
- « **Prochaine étape : écrire le plan 4** (historique et bilan) avec `superpowers:writing-plans`, à partir du code réel et de la spec, en intégrant les points « Plan 4 » de la feuille de route. »

Feuille de route :
- état en tête : plans 1 à 3 terminés (tag `plan-3-saisie-jour`) ; prochaine étape : écrire le plan 4 ;
- tableau : plan 3 → lien `[plan détaillé](2026-12-09-plan-3-saisie-jour.md)`, état ✅ fait ; plan 4 → ⏭️ prochain ;
- « Points reportés du plan 2 » : marquer les points « Plan 3 » comme traités ;
- nouvelle section « Points reportés lors du plan 3 » :
  - **Plan 4** : après une mutation de repas, invalider aussi les requêtes de `daily_summaries` (ou passer par la clé `['meals']`) ; un jour du calendrier mène à `/jour/:date` (déjà routé, `dayPath` dans `features/today/dayLabels.ts`) ; `summarizeDays` existe déjà pour des repas chargés côté client.
  - **Plan 5** : champs des nutriments supplémentaires dans la saisie rapide ; gestion des favoris (renommer, supprimer) ; un aliment supprimé ou archivé reste cité par les favoris et les repas (valeurs figées, `lineFromItem` le gère) ; les Réglages complètent `features/settings/SettingsPage.tsx`.
  - **Plan 6** : bandeau hors ligne ; boutons d'ajout visibles mais expliquant pourquoi la saisie est indisponible hors ligne (spec §9).
  - Ajouter tout écart constaté pendant l'exécution et les revues de ce plan.

Spec, §4 « Fonctions et triggers SQL » : ajouter
- « `save_meal(p_id, p_eaten_on, p_slot, p_items, p_name)` — `security invoker` : crée ou remplace un repas et toutes ses lignes en une transaction (identifiant généré par le client, ce qui rend les mises à jour optimistes et l'annulation d'une suppression exactes). »
- « `check_favorite_items()` — trigger `before insert or update` sur `favorite_meals` : `items` est un tableau de 1 à 50 lignes et chaque `food_id` cité appartient au propriétaire du favori. »

Run: `npx prettier --write . && npx prettier --check .`
Expected: vert.

```bash
git add README.md CLAUDE.md docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md docs/superpowers/specs/2026-12-08-nutrisuivi-design.md
git commit -m "docs: plan 3 terminé, points reportés et fonctions SQL à jour" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 5: Test réel par le propriétaire**

Le propriétaire teste dans son navigateur (`npm run dev`) puis sur son iPhone (même réseau : `npm run dev -- --host`, l'adresse doit figurer dans les Redirect URLs Supabase, sinon tester la connexion seulement sur l'ordinateur) :
1. ajouter deux aliments à un repas en moins de 30 secondes ;
2. critère 13.2 : 60 g de flocons d'avoine → 220 kcal, 8,1 P, 4,2 L, 35,4 G ; corriger une valeur, voir « corrigé », la rétablir ;
3. critère 13.3 : saisie rapide « Restaurant » 850 / 40 / 35 / 90, les anneaux bougent tout de suite ;
4. modifier un repas (quantité, moment) ;
5. glisser un repas vers la gauche pour le supprimer, puis « Annuler » ; supprimer depuis le panneau d'édition ;
6. enregistrer un repas comme favori, le réutiliser un autre jour ;
7. naviguer entre les jours et les semaines, ajouter un repas à hier ;
8. mode sombre du système ;
9. couper le réseau pendant un ajout : le repas disparaît et le toast « La saisie n’a pas été enregistrée. Réessaie. » s'affiche.

Les défauts trouvés sont corrigés (commits `fix(…)`), puis contrôles complets à nouveau.

- [ ] **Step 6: Tag et fusion (avec l'accord du propriétaire uniquement)**

Après l'accord explicite du propriétaire :

```bash
git tag plan-3-saisie-jour
git checkout main
git merge --no-ff feat/plan-3-saisie-jour -m "Merge branch 'feat/plan-3-saisie-jour': plan 3 saisie et écran du jour"
```

Pas de push sans son accord.
