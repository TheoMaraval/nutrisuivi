# NutriSuivi — Plan 4 : Historique et bilan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Remplacer les pages « Bientôt disponible » des onglets Historique et Bilan. L'Historique affiche un calendrier mensuel coloré par statut (un jour mène à l'écran Jour), avec les tuiles taux, moyenne kcal et meilleure série. Le Bilan propose Semaine / Mois : score « n / N jours », série en cours, barres kcal par jour avec la ligne d'objectif, moyennes des macros vs objectif et répartition P/L/G réelle vs cible.

**Architecture:**
- **Base** : aucune migration. Historique et Bilan lisent `daily_summaries` (une ligne par jour saisi, déjà couverte par `verify:rls`) : pas de limite de 1 000 lignes à craindre, quelle que soit la période.
- **Domaine** (pur, 100 % couvert) : `attachGoals` est le seul endroit qui associe des totaux de jour à l'objectif en vigueur et les arrondit comme en base. L'écran Jour (repas chargés, via `summarizeDays`) et l'Historique (`daily_summaries`) donnent donc le même statut au même jour. S'y ajoutent la grille d'un mois (`calendarWeeks`), les barres kcal (`kcalBars`, objectif retrouvé pour les jours vides), la fenêtre de la série en cours (`streakWindow`) et des moyennes qui laissent `null` un supplément sans objectif.
- **Données** : `summariesRepo` (RPC `daily_summaries`) et `useDaySummaries` (clé `['summaries', from, to]`). Les mutations de repas invalident aussi `['summaries']`, une fois la dernière terminée.
- **Interface** : `useDayEvaluations` (feature partagée) transforme des jours en statuts. `HistoryPage` et `ReportPage` gardent la période affichée dans l'adresse (`?du=…`, `?vue=mois&du=…`), ce qui rend le retour arrière exact. Les graphiques sont en HTML/CSS (pas de Recharts), toujours doublés des valeurs en texte.

**Tech Stack:** React 19, TypeScript strict, Vite 8, Tailwind v4, TanStack Query 5, react-router 7 (`HashRouter`, `useSearchParams`), supabase-js 2, date-fns 4 (`fr`), lucide-react, Vitest 5 + Testing Library + jsdom 29.

**Spec :** `docs/superpowers/specs/2026-12-08-nutrisuivi-design.md` (§5.6–5.9, §6 « Historique » et « Bilan », §7, §10, critères 13.4–13.5).
**Feuille de route :** `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md` (points « Plan 4 » reportés des plans 1, 2 et 3, tous traités ici).

**Projet Supabase :** projet personnel `nutrisuivi`, réf. `fhfsaimbwabjvakhgure` (« Theo's Org »). **Uniquement le connecteur Supabase personnel, jamais les outils `kaizen-institute-database`.** Ce plan ne change pas la base.

**Règles de travail (CLAUDE.md) :**
- branche `feat/plan-4-historique-bilan` ;
- avant chaque commit : `npx prettier --write .`, puis `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`, `npm run build`, tous au vert ;
- messages de commit en français, style `type(portée): …`, terminés par la ligne `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` ;
- interface en français, tutoiement, apostrophe typographique `’` dans les textes affichés ;
- pas de push, de fusion ni de tag sans l'accord du propriétaire ; aucun secret dans le code, les sorties de commande ou le chat.

---

## Décisions prises dans ce plan

1. **Historique et Bilan lisent `daily_summaries`, pas les repas.** Une ligne par jour saisi : un mois, ou la fenêtre de 90 jours de la série, tient en moins de 100 lignes. `mealsRepo.listBetween` reste réservé à la semaine de l'écran Jour : le point « 1 000 lignes PostgREST » de la feuille de route est réglé en n'utilisant jamais `listBetween` sur une longue période (commentaire ajouté).
2. **Un seul chemin entre totaux et statut : `attachGoals`.** `summarizeDays` (écran Jour) devient `attachGoals(dayTotalsOf(meals), goals)`, et `daily_summaries` passe aussi par `attachGoals`. Les totaux y sont arrondis comme en base (kcal entières, grammes à 0,1) avant le calcul du statut : un jour pile à la limite d'une tolérance a le même statut sur les deux écrans. En SQL, la somme de `numeric(7,1)` est déjà exacte à 0,1 ; l'arrondi côté client absorbe le bruit binaire de JavaScript et une éventuelle valeur renvoyée en chaîne.
3. **Les résumés ne sont pas mis à jour de façon optimiste.** Après la dernière mutation de repas en cours, `['meals']` **et** `['summaries']` sont invalidés : un repas ajouté depuis l'onglet Historique (bouton « + ») colore le jour dès la relecture, en une requête. L'écran Jour reste optimiste, comme au plan 3.
4. **Série en cours sur 90 jours.** `currentStreak` ne compte que dans la fenêtre fournie : le Bilan charge les 90 jours qui précèdent aujourd'hui (`streakWindow`). Une série qui remplit toute la fenêtre s'affiche « 90 j et plus ». La carte du Bilan montre la série en cours (toujours au jour d'aujourd'hui) et la meilleure série de la période affichée ; l'Historique montre la meilleure série du mois (spec §5.9).
5. **Graphiques en HTML/CSS, sans Recharts.** Barres de hauteur proportionnelle, repère d'objectif en pointillés par jour (la ligne suit un changement d'objectif en cours de période), repère de statut sous chaque barre (même forme que le bandeau de l'écran Jour), tableau des valeurs pour les lecteurs d'écran (spec §7). Aucune dépendance ajoutée, rendu testable dans jsdom, tokens et mode sombre gérés comme le reste. La spec (tableau « Stack ») est mise à jour.
6. **La période affichée vit dans l'adresse** : `#/historique?du=2026-11-01`, `#/bilan?vue=mois&du=2026-11-01`. Le retour depuis un jour ouvert dans le calendrier retrouve le bon mois. Une valeur absente, invalide ou future donne la période en cours ; la période en cours n'a pas de paramètre `du`. Passer de Semaine à Mois (et inversement) garde le jour le plus récent de la période affichée.
7. **Couleur jamais seule.** Le repère de statut (point plein, anneau, barre, point gris) passe de `WeekStrip` à `STATUS_STYLE.marker` et sert au bandeau, au calendrier, aux barres et à une légende commune. Chaque jour du calendrier a un libellé textuel (« Mardi 1er décembre, Dans la cible »), le jour en cours dit « en cours ».
8. **Moyennes des suppléments** : un supplément est moyenné sur les seuls éléments où il est connu, et vaut `null` s'il n'est connu nulle part. Les totaux de jour comptent un supplément inconnu pour 0 (spec §5.4), donc leur moyenne ne change pas ; un objectif sans fibres donne « sans objectif » au lieu de « / 0 g ». Le Bilan n'affiche que les suppléments activés dans le profil.
9. **Modules partagés** : `dayLabels`, `useToday` et `slotStyle` quittent `features/today` et `features/entry` pour `src/features/shared/`, avec `periodParams` et `useDayEvaluations`. `formatNumber` passe dans le domaine (`domain/numberFormat.ts`, réexporté par `ui/format.ts`) pour que `draftError` n'ait plus son propre séparateur de milliers ; `roundTenth` (domaine) remplace la copie de `QuantityStepper`.
10. **Cibles tactiles du calendrier** : chaque jour est un carré de 44 × 44 px (spec §7). À 375 px, la carte du calendrier n'a que 6 px de marge horizontale pour que 7 colonnes de 44 px tiennent.
11. **Carte de score lisible** : fond en dégradé émeraude du bouton principal (`cta`) avec le texte foncé `on-cta` (contraste ≥ 5,6:1), au lieu du texte blanc de la maquette (≈ 2,5:1).
12. **`ComingSoonPage` est supprimé** : plus aucun onglet n'en a besoin.

## Structure des fichiers

```
src/
  domain/
    numberFormat.ts (+ test)       formatNumber (fr-FR), déplacé depuis ui/format.ts
    nutrients.ts                   + roundTenth, roundTotals ; averageNutrients garde null
    draft.ts                       formatNumber au lieu de formatLimit
    meals.ts                       + dayTotalsOf ; summarizeDays via attachGoals ; groupBySlot départage par id
    stats.ts                       + DayTotals, attachGoals, STREAK_WINDOW_DAYS, streakWindow
    period.ts                      + calendarWeeks
    report.ts (+ test)             kcalBars, chartCeiling, kcalGoalRange
  data/
    summariesRepo.ts (+ test)      RPC daily_summaries → DayTotals
    repos.ts  queries.ts (+ test)  summaries, useDaySummaries, invalidation après mutation de repas
    mealsRepo.ts                   commentaire : listBetween réservé aux courtes périodes
  ui/
    format.ts                      réexporte formatNumber
    QuantityStepper.tsx            roundTenth du domaine
    status.ts (+ test)             + marker (forme du statut)
    StatusMarker.tsx  StatusLegend.tsx  StatTile.tsx  LoadError.tsx  PeriodNav.tsx (+ tests)
  features/
    shared/  dayLabels.ts  useToday.ts  slotStyle.ts   (déplacés)
             periodParams.ts  useDayEvaluations.ts      (nouveaux, + tests)
    today/   WeekStrip.tsx (marker partagé)  DayPage.tsx (LoadError, ICON_BUTTON)  MealList.tsx
    entry/   EntryForm.tsx  EntrySheet.tsx (imports)
    history/ MonthCalendar.tsx  HistoryPage.tsx (+ tests)
    report/  ScoreCard.tsx  KcalChart.tsx  MacroAverages.tsx  EnergySplitCard.tsx  ReportPage.tsx (+ tests)
    placeholder/ComingSoonPage.tsx  supprimé
  app/
    routes.tsx  TabBar.tsx  App.test.tsx
```

Règle de dépendance inchangée : `features → data → domain`, `features → ui`, `ui → domain`. `features/shared` est importé par les autres features et par `app`, jamais l'inverse.

## Ce que le propriétaire fait lui-même

- Rien à régler dans les tableaux de bord : pas de migration, pas de nouvelle variable.
- Le **test réel** de la tâche 13, dans son navigateur et sur son iPhone, avant le tag.

---

### Task 1: Branche et modules partagés entre écrans

Point reporté du plan 3 : imports croisés entre `features/today` et `features/entry` (`slotStyle`, `dayLabels`, `useToday`). Historique et Bilan en ont besoin aussi.

**Files:**
- Move: `src/features/today/dayLabels.ts` (+ test), `src/features/today/useToday.ts` (+ test), `src/features/entry/slotStyle.ts` → `src/features/shared/`
- Modify: `src/app/TabBar.tsx`, `src/features/entry/EntryForm.tsx`, `src/features/entry/EntrySheet.tsx`, `src/features/today/DayPage.tsx`, `src/features/today/MealList.tsx`, `src/features/today/WeekStrip.tsx`

- [ ] **Step 1: Créer la branche et y committer ce plan**

```bash
git switch -c feat/plan-4-historique-bilan
git add docs/superpowers/plans/2026-12-09-plan-4-historique-bilan.md
git commit -m "docs(plan-4): plan détaillé de l'historique et du bilan" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 2: Déplacer les fichiers**

```bash
mkdir -p src/features/shared
git mv src/features/today/dayLabels.ts src/features/shared/dayLabels.ts
git mv src/features/today/dayLabels.test.ts src/features/shared/dayLabels.test.ts
git mv src/features/today/useToday.ts src/features/shared/useToday.ts
git mv src/features/today/useToday.test.ts src/features/shared/useToday.test.ts
git mv src/features/entry/slotStyle.ts src/features/shared/slotStyle.ts
```

Les fichiers déplacés n'importent que `../../domain/…` ou `./…` : la profondeur ne change pas, ils restent tels quels.

Run: `npm run typecheck`
Expected: FAIL, imports introuvables dans les 6 fichiers listés ci-dessous.

- [ ] **Step 3: Corriger les imports**

Remplacer exactement :

| Fichier | Avant | Après |
| --- | --- | --- |
| `src/app/TabBar.tsx` | `'../features/today/useToday'` | `'../features/shared/useToday'` |
| `src/features/entry/EntryForm.tsx` | `'../today/dayLabels'` | `'../shared/dayLabels'` |
| `src/features/entry/EntryForm.tsx` | `'./slotStyle'` | `'../shared/slotStyle'` |
| `src/features/entry/EntrySheet.tsx` | `'../today/useToday'` | `'../shared/useToday'` |
| `src/features/today/DayPage.tsx` | `'./dayLabels'` | `'../shared/dayLabels'` |
| `src/features/today/DayPage.tsx` | `'./useToday'` | `'../shared/useToday'` |
| `src/features/today/MealList.tsx` | `'../entry/slotStyle'` | `'../shared/slotStyle'` |
| `src/features/today/WeekStrip.tsx` | `'./dayLabels'` | `'../shared/dayLabels'` |

Run: `grep -rnE "today/(useToday|dayLabels)|entry/slotStyle|'\./(dayLabels|useToday|slotStyle)'" src`
Expected: seulement `src/features/shared/dayLabels.test.ts` et `src/features/shared/useToday.test.ts` (leurs propres imports `./…`).

- [ ] **Step 4: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert, même nombre de tests qu'avant.

```bash
git add -A src/features/shared src/features/today src/features/entry src/app/TabBar.tsx
git commit -m "refactor(features): dayLabels, useToday et slotStyle dans features/shared" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Domaine — helpers dédoublonnés, arrondis et moyennes

Points reportés : helpers en double (`formatLimit`, `roundTenth`) ; `averageNutrients` transforme un supplément absent partout en 0 (« / 0 g ») ; option `groupBySlot` (départage par identifiant).

**Files:**
- Create: `src/domain/numberFormat.ts`, `src/domain/numberFormat.test.ts`
- Modify: `src/domain/nutrients.ts`, `src/domain/nutrients.test.ts`, `src/domain/draft.ts`, `src/domain/meals.ts`, `src/domain/meals.test.ts`, `src/ui/format.ts`, `src/ui/QuantityStepper.tsx`

- [ ] **Step 1: Écrire le test de `formatNumber` dans le domaine**

`src/domain/numberFormat.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { formatNumber } from './numberFormat';

describe('formatNumber', () => {
  it('écrit les nombres en fr-FR : virgule décimale, espace fine insécable entre les milliers', () => {
    expect(formatNumber(8.1, 1)).toBe('8,1');
    expect(formatNumber(1650)).toBe('1 650');
    expect(formatNumber(5000)).toBe('5 000');
  });
  it('arrondit à l’unité par défaut', () => {
    expect(formatNumber(8.16)).toBe('8');
    expect(formatNumber(1707.5)).toBe('1 708');
  });
});
```

Run: `npx vitest run src/domain/numberFormat.test.ts`
Expected: FAIL (`Failed to resolve import "./numberFormat"`).

- [ ] **Step 2: Écrire `numberFormat.ts`**

`src/domain/numberFormat.ts` :

```ts
const FORMATTERS = {
  0: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }),
  1: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }),
} as const;

/** Nombre au format fr-FR : virgule décimale, espace fine insécable (U+202F) entre les milliers. */
export function formatNumber(value: number, maxDecimals: 0 | 1 = 0): string {
  return FORMATTERS[maxDecimals].format(value);
}
```

Run: `npx vitest run src/domain/numberFormat.test.ts`
Expected: PASS. (Si Node renvoie une autre espace que U+202F, s'arrêter et le signaler : `draft.test.ts` attend U+202F.)

- [ ] **Step 3: Brancher `ui/format.ts` et `draft.ts` sur `formatNumber`**

`src/ui/format.ts` devient :

```ts
import { formatNumber } from '../domain/numberFormat';
import type { NutrientKey } from '../domain/nutrients';

export { formatNumber };

export function formatNutrient(key: NutrientKey, value: number | null | undefined): string {
  if (value == null) return '–';
  return formatNumber(value, key === 'kcal' ? 0 : 1);
}
```

Dans `src/domain/draft.ts` :
1. ajouter `import { formatNumber } from './numberFormat';` après l'import de `./limits` ;
2. remplacer `formatLimit(MAX_QUANTITY_G)` par `formatNumber(MAX_QUANTITY_G)` et `formatLimit(MAX_NUTRIENT_VALUE)` par `formatNumber(MAX_NUTRIENT_VALUE)` ;
3. supprimer la fonction `formatLimit` et son commentaire (« Nombre entier avec espace fine insécable… »).

Run: `npx vitest run src/domain/draft.test.ts src/ui/format.test.ts`
Expected: PASS (les messages « 5 000 g » et « 9 999 » sont identiques).

- [ ] **Step 4: Écrire les tests de `roundTenth`, `roundTotals` et des moyennes**

Dans `src/domain/nutrients.test.ts`, ajouter `roundTenth,` et `roundTotals,` à l'import (après `roundNutrient,`), puis ajouter après le bloc `describe('roundNutrient', …)` :

```ts
describe('roundTenth', () => {
  it('arrondit à 0,1 en absorbant le bruit binaire', () => {
    expect(roundTenth(59.99999999999999)).toBe(60);
    expect(roundTenth(0.1 + 0.2)).toBe(0.3);
    expect(roundTenth(4.25)).toBe(4.3);
  });
});

describe('roundTotals', () => {
  it('arrondit des totaux comme en base, un supplément inconnu compte pour 0', () => {
    expect(
      roundTotals({ kcal: 1815.4, protein: 115.04, fat: 0.1 + 0.2, carbs: 10, fiber: null }),
    ).toEqual({
      kcal: 1815,
      protein: 115,
      fat: 0.3,
      carbs: 10,
      fiber: 0,
      sugars: 0,
      salt: 0,
      sat_fat: 0,
    });
  });
});
```

Remplacer le test `it('calcule la moyenne arrondie de chaque nutriment', …)` du bloc `describe('averageNutrients', …)` par :

```ts
  it('calcule la moyenne arrondie de chaque nutriment ; un supplément inconnu partout vaut null', () => {
    expect(
      averageNutrients([
        { kcal: 1610, protein: 100, fat: 55, carbs: 180 },
        { kcal: 1721, protein: 90, fat: 50, carbs: 175.5 },
      ]),
    ).toEqual({
      kcal: 1666,
      protein: 95,
      fat: 52.5,
      carbs: 177.8,
      fiber: null,
      sugars: null,
      salt: null,
      sat_fat: null,
    });
  });
  it('moyenne un supplément sur les seuls éléments où il est connu', () => {
    expect(
      averageNutrients([
        { kcal: 1, protein: 1, fat: 1, carbs: 1, fiber: 30 },
        { kcal: 3, protein: 3, fat: 3, carbs: 3, fiber: null },
        { kcal: 2, protein: 2, fat: 2, carbs: 2, fiber: 25, salt: 0 },
      ]),
    ).toEqual({
      kcal: 2,
      protein: 2,
      fat: 2,
      carbs: 2,
      fiber: 27.5,
      sugars: null,
      salt: 0,
      sat_fat: null,
    });
  });
```

Run: `npx vitest run src/domain/nutrients.test.ts`
Expected: FAIL (`roundTenth` et `roundTotals` absents ; moyennes à 0 au lieu de `null`).

- [ ] **Step 5: Implémenter dans `nutrients.ts`**

Dans `src/domain/nutrients.ts`, remplacer `roundNutrient` par :

```ts
/** Arrondi à 0,1 (grammes), sans le bruit binaire. */
export function roundTenth(value: number): number {
  return Math.round(clean(value * 10)) / 10;
}

export function roundNutrient(key: NutrientKey, value: number): number {
  if (key === 'kcal') return Math.round(clean(value));
  return roundTenth(value);
}
```

Remplacer `averageNutrients` par :

```ts
/**
 * Moyenne arrondie de chaque nutriment. Un supplément est moyenné sur les éléments où il est
 * connu, et vaut `null` s'il n'est connu nulle part (ex. des objectifs sans fibres) : jamais
 * « / 0 g ». Les totaux de jour comptent déjà un supplément inconnu pour 0 (spec §5.4).
 */
export function averageNutrients(list: readonly Nutrients[]): Nutrients | null {
  if (list.length === 0) return null;
  const result = {} as Record<NutrientKey, number | null>;
  for (const key of ALL_NUTRIENTS) {
    const known = list.map((item) => item[key]).filter((value): value is number => value != null);
    result[key] =
      known.length === 0
        ? null
        : roundNutrient(key, known.reduce((sum, value) => sum + value, 0) / known.length);
  }
  return result as Nutrients;
}

/** Totaux arrondis comme en base (kcal entières, grammes à 0,1) ; un supplément inconnu vaut 0. */
export function roundTotals(values: Nutrients): Nutrients {
  return roundAll(rawTotals([values]));
}
```

Run: `npx vitest run src/domain/nutrients.test.ts src/domain/stats.test.ts`
Expected: PASS (les tests de `summarizePeriod` utilisent `toMatchObject` sur les nutriments de base).

- [ ] **Step 6: `QuantityStepper` utilise `roundTenth`**

Dans `src/ui/QuantityStepper.tsx` :
1. ajouter `import { roundTenth } from '../domain/nutrients';` sous l'import de `../domain/limits` ;
2. supprimer la fonction locale :

```ts
function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}
```

Run: `npx vitest run src/ui/QuantityStepper.test.tsx`
Expected: PASS.

- [ ] **Step 7: Test du départage de `groupBySlot`**

Dans `src/domain/meals.test.ts`, ajouter dans `describe('groupBySlot', …)` :

```ts
  it('départage deux repas saisis à la même heure par identifiant', () => {
    const b = meal('b', '2026-12-08', 'lunch', [item('Riz', values(1))]);
    const a = meal('a', '2026-12-08', 'lunch', [item('Poulet', values(1))]);
    expect(groupBySlot([b, a])[0].meals.map((m) => m.id)).toEqual(['a', 'b']);
  });
```

Run: `npx vitest run src/domain/meals.test.ts`
Expected: FAIL (`['b', 'a']`).

- [ ] **Step 8: Départager par identifiant**

Dans `src/domain/meals.ts`, dans `groupBySlot`, remplacer :

```ts
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
```

par :

```ts
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id));
```

et le commentaire de la fonction par :

```ts
/**
 * Repas par moment, dans l'ordre de la journée ; moments vides omis ; dans un moment, par heure
 * de saisie puis par identifiant (ordre stable quel que soit l'ordre renvoyé par le serveur).
 */
```

Run: `npx vitest run src/domain/meals.test.ts`
Expected: PASS.

- [ ] **Step 9: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run test:coverage`
Expected: tout est vert ; 100 % de couverture sur `src/domain/`.

```bash
git add src/domain/numberFormat.ts src/domain/numberFormat.test.ts src/domain/nutrients.ts src/domain/nutrients.test.ts src/domain/draft.ts src/domain/meals.ts src/domain/meals.test.ts src/ui/format.ts src/ui/QuantityStepper.tsx
git commit -m "refactor(domaine): formatNumber et roundTenth partagés, moyennes sans « / 0 g »" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Domaine — totaux de jour et objectif en vigueur (`attachGoals`)

Points reportés : `summariesRepo` construit `DaySummary` à partir des totaux de `daily_summaries` et de `goalForDate` ; commentaire de `DaySummary` ; arrondi aligné entre `summarizeDays` et `daily_summaries`.

**Files:**
- Modify: `src/domain/stats.ts`, `src/domain/stats.test.ts`, `src/domain/meals.ts`, `src/domain/meals.test.ts`

- [ ] **Step 1: Écrire les tests de `attachGoals`**

Dans `src/domain/stats.test.ts` :
1. ajouter `import type { Goal } from './goals';` en tête ;
2. ajouter `attachGoals,` et `type DayTotals,` à l'import de `./stats` ;
3. ajouter à la fin du fichier :

```ts
describe('attachGoals', () => {
  const GOAL_B: Nutrients = { ...GOAL, kcal: 1800 };
  const GOALS: Goal[] = [
    { effectiveFrom: '2026-12-01', values: GOAL },
    { effectiveFrom: '2026-12-05', values: GOAL_B },
  ];
  const ZERO_EXTRAS = { fiber: 0, sugars: 0, salt: 0, sat_fat: 0 };

  it('ajoute l’objectif en vigueur à chaque jour et trie par jour', () => {
    const rows: DayTotals[] = [
      { day: '2026-12-06', totals: GOAL, entriesCount: 2 },
      { day: '2026-11-30', totals: GOAL, entriesCount: 1 },
    ];
    expect(attachGoals(rows, GOALS)).toEqual([
      // avant le premier objectif : le premier s'applique
      { day: '2026-11-30', totals: { ...GOAL, ...ZERO_EXTRAS }, entriesCount: 1, goal: GOAL },
      { day: '2026-12-06', totals: { ...GOAL, ...ZERO_EXTRAS }, entriesCount: 2, goal: GOAL_B },
    ]);
  });
  it('ne résume rien sans objectif', () => {
    expect(attachGoals([{ day: '2026-12-06', totals: GOAL, entriesCount: 2 }], [])).toEqual([]);
  });
  it('arrondit les totaux comme l’écran Jour : un jour pile à la tolérance reste dans la cible', () => {
    // 115,04 g de protéines pour 100 g d'objectif : 15,04 % brut (orange), 115,0 g arrondi (vert).
    const [summary] = attachGoals(
      [{ day: '2026-12-02', totals: { ...GOAL, protein: 115.04 }, entriesCount: 1 }],
      GOALS,
    );
    expect(summary.totals.protein).toBe(115);
    expect(evaluateDays(['2026-12-02'], [summary], '2026-12-08')[0].status).toBe('on_target');
  });
});
```

Run: `npx vitest run src/domain/stats.test.ts`
Expected: FAIL (`attachGoals` n'existe pas).

- [ ] **Step 2: Implémenter `DayTotals` et `attachGoals`**

Dans `src/domain/stats.ts` :
1. remplacer les imports par :

```ts
import { dayStatus, DEFAULT_TOLERANCES, type DayStatus, type Tolerances } from './dayStatus';
import { goalForDate, type Goal } from './goals';
import { averageNutrients, roundTotals, type Nutrients } from './nutrients';
import { addDaysIso, type IsoDate } from './period';
```

2. remplacer l'interface `DaySummary` et son commentaire par :

```ts
/** Totaux d'un jour saisi : une ligne de `daily_summaries`, ou les repas chargés (`dayTotalsOf`). */
export interface DayTotals {
  day: IsoDate;
  totals: Nutrients;
  entriesCount: number;
}

/** Jour saisi avec l'objectif en vigueur : toujours construit par `attachGoals`. */
export interface DaySummary extends DayTotals {
  goal: Nutrients;
}

/**
 * Ajoute à chaque jour l'objectif en vigueur (`goalForDate`), après avoir arrondi ses totaux
 * comme en base (kcal entières, grammes à 0,1). L'écran Jour (repas chargés) et l'historique
 * (`daily_summaries`) passent tous deux par ici : un même jour a le même statut partout, même
 * pile à la limite d'une tolérance. Sans aucun objectif, rien n'est résumé. Trié par jour.
 */
export function attachGoals(days: readonly DayTotals[], goals: readonly Goal[]): DaySummary[] {
  const summaries: DaySummary[] = [];
  for (const { day, totals, entriesCount } of days) {
    const goal = goalForDate(goals, day);
    if (!goal) continue;
    summaries.push({ day, totals: roundTotals(totals), entriesCount, goal: goal.values });
  }
  return summaries.sort((a, b) => a.day.localeCompare(b.day));
}
```

Run: `npx vitest run src/domain/stats.test.ts`
Expected: PASS.

- [ ] **Step 3: Écrire les tests de `dayTotalsOf` et de l'alignement**

Dans `src/domain/meals.test.ts` :
1. ajouter `dayTotalsOf,` à l'import de `./meals` (avant `groupBySlot,`) ;
2. ajouter `import { attachGoals } from './stats';` après l'import de `./slots` ;
3. ajouter à la fin du fichier :

```ts
describe('dayTotalsOf', () => {
  it('additionne les repas de chaque jour et compte leurs lignes, comme daily_summaries', () => {
    expect(
      dayTotalsOf([
        meal('m3', '2026-12-10', 'lunch', [item('a', values(700, 40, 20, 80))]),
        meal('m1', '2026-12-07', 'lunch', [item('b', values(500)), item('c', values(100))]),
        meal('m2', '2026-12-07', 'dinner', [item('d', values(400))]),
      ]),
    ).toEqual([
      { day: '2026-12-07', totals: expect.objectContaining({ kcal: 1000 }), entriesCount: 3 },
      {
        day: '2026-12-10',
        totals: expect.objectContaining({ kcal: 700, protein: 40 }),
        entriesCount: 1,
      },
    ]);
  });
  it('donne le même résumé que daily_summaries pour le même jour', () => {
    const meals = [
      meal('m1', '2026-12-08', 'lunch', [item('a', values(100, 0.1)), item('b', values(50, 0.2))]),
    ];
    // daily_summaries additionne des numeric(7,1) : 0,3 g exactement, suppléments à 0.
    const fromSql = attachGoals(
      [
        {
          day: '2026-12-08',
          totals: { kcal: 150, protein: 0.3, fat: 0, carbs: 0, fiber: 0, sugars: 0, salt: 0, sat_fat: 0 },
          entriesCount: 2,
        },
      ],
      GOALS,
    );
    expect(summarizeDays(meals, GOALS)).toEqual(fromSql);
  });
});
```

Run: `npx vitest run src/domain/meals.test.ts`
Expected: FAIL (`dayTotalsOf` n'existe pas).

- [ ] **Step 4: `dayTotalsOf` et `summarizeDays` via `attachGoals`**

Dans `src/domain/meals.ts` :
1. remplacer `import { goalForDate, type Goal } from './goals';` par `import type { Goal } from './goals';` ;
2. remplacer `import type { DaySummary } from './stats';` par `import { attachGoals, type DaySummary, type DayTotals } from './stats';` ;
3. remplacer toute la fonction `summarizeDays` (et son commentaire) par :

```ts
/** Totaux et nombre de lignes de chaque jour saisi, comme `daily_summaries`, triés par jour. */
export function dayTotalsOf(meals: readonly Meal[]): DayTotals[] {
  const byDay = new Map<IsoDate, Meal[]>();
  for (const meal of meals) byDay.set(meal.eatenOn, [...(byDay.get(meal.eatenOn) ?? []), meal]);
  return [...byDay]
    .map(([day, list]) => ({
      day,
      totals: mealsTotals(list),
      entriesCount: list.reduce((count, meal) => count + meal.items.length, 0),
    }))
    .sort((a, b) => a.day.localeCompare(b.day));
}

/**
 * Résumés des jours saisis pour `evaluateDays` (écran Jour). Même chemin que `daily_summaries`
 * (`attachGoals`), donc même statut. Sans aucun objectif, rien n'est résumé.
 */
export function summarizeDays(meals: readonly Meal[], goals: readonly Goal[]): DaySummary[] {
  return attachGoals(dayTotalsOf(meals), goals);
}
```

Run: `npx vitest run src/domain`
Expected: PASS.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run test:coverage`
Expected: tout est vert ; 100 % de couverture sur `src/domain/`.

```bash
git add src/domain/stats.ts src/domain/stats.test.ts src/domain/meals.ts src/domain/meals.test.ts
git commit -m "feat(domaine): attachGoals, même statut depuis les repas ou daily_summaries" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Domaine — grille du mois, barres kcal et fenêtre de la série

Point reporté du plan 1 : `evaluateDays` laisse `goal` à `null` les jours vides ; le graphique retrouve leur objectif avec `goalForDate`. `currentStreak` ne compte que dans la fenêtre fournie.

**Files:**
- Modify: `src/domain/period.ts`, `src/domain/period.test.ts`, `src/domain/stats.ts`, `src/domain/stats.test.ts`
- Create: `src/domain/report.ts`, `src/domain/report.test.ts`

- [ ] **Step 1: Écrire les tests de `calendarWeeks`**

Dans `src/domain/period.test.ts`, ajouter `calendarWeeks,` en tête de l'import de `./period`, puis à la fin du fichier :

```ts
describe('calendarWeeks', () => {
  it('commence le lundi et complète la dernière semaine (décembre 2026)', () => {
    const weeks = calendarWeeks(monthOf('2026-12-09'));
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(weeks[4]).toEqual(['2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', null, null, null]);
  });
  it('tient sur 6 semaines pour un mois qui commence un dimanche (novembre 2026)', () => {
    const weeks = calendarWeeks(monthOf('2026-11-15'));
    expect(weeks).toHaveLength(6);
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(weeks[5]).toEqual(['2026-11-30', null, null, null, null, null, null]);
  });
  it('tient sur 4 semaines pleines pour février 2027', () => {
    const weeks = calendarWeeks(monthOf('2027-02-10'));
    expect(weeks).toHaveLength(4);
    expect(weeks.flat()).not.toContain(null);
    expect(weeks[0][0]).toBe('2027-02-01');
  });
});
```

Run: `npx vitest run src/domain/period.test.ts`
Expected: FAIL (`calendarWeeks` n'existe pas).

- [ ] **Step 2: Implémenter `calendarWeeks`**

Dans `src/domain/period.ts`, ajouter `getISODay,` à l'import de `date-fns` (après `format,`), puis à la fin du fichier :

```ts
/**
 * Semaines d'un mois pour un calendrier qui commence le lundi : 4 à 6 lignes de 7 cases, `null`
 * pour les cases hors du mois.
 */
export function calendarWeeks(period: Period): Array<Array<IsoDate | null>> {
  const lead = getISODay(fromIsoDate(period.start)) - 1; // lundi → 0, dimanche → 6
  const cells: Array<IsoDate | null> = [
    ...Array.from({ length: lead }, () => null),
    ...daysOf(period),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: Array<Array<IsoDate | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
```

Run: `npx vitest run src/domain/period.test.ts`
Expected: PASS.

- [ ] **Step 3: Écrire le test de `streakWindow`**

Dans `src/domain/stats.test.ts`, ajouter `STREAK_WINDOW_DAYS,` et `streakWindow,` à l'import de `./stats`, puis à la fin du fichier :

```ts
describe('streakWindow', () => {
  it('couvre les 90 jours qui précèdent aujourd’hui, du plus ancien à hier', () => {
    const days = streakWindow('2026-12-09');
    expect(STREAK_WINDOW_DAYS).toBe(90);
    expect(days).toHaveLength(90);
    expect(days[0]).toBe('2026-09-10');
    expect(days[days.length - 1]).toBe('2026-12-08');
  });
});
```

Run: `npx vitest run src/domain/stats.test.ts`
Expected: FAIL.

- [ ] **Step 4: Implémenter `streakWindow`**

Dans `src/domain/stats.ts`, juste avant `currentStreak` :

```ts
/** Jours chargés pour la série en cours : une série qui les remplit tous s'affiche « 90 j et plus ». */
export const STREAK_WINDOW_DAYS = 90;

/** Les `STREAK_WINDOW_DAYS` jours qui précèdent `today`, du plus ancien à hier inclus. */
export function streakWindow(today: IsoDate): IsoDate[] {
  return Array.from({ length: STREAK_WINDOW_DAYS }, (_, i) =>
    addDaysIso(today, i - STREAK_WINDOW_DAYS),
  );
}
```

Run: `npx vitest run src/domain/stats.test.ts`
Expected: PASS.

- [ ] **Step 5: Écrire les tests des barres kcal**

`src/domain/report.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import type { Goal } from './goals';
import type { Nutrients } from './nutrients';
import { chartCeiling, kcalBars, kcalGoalRange, type KcalBar } from './report';
import { evaluateDays } from './stats';

const GOAL: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
const GOAL_B: Nutrients = { ...GOAL, kcal: 1800 };
const GOALS: Goal[] = [
  { effectiveFrom: '2026-12-01', values: GOAL },
  { effectiveFrom: '2026-12-08', values: GOAL_B },
];

function bar(kcal: number | null, goal: number | null): KcalBar {
  return { day: '2026-12-01', kcal, goal, status: 'empty', inProgress: false, future: false };
}

describe('kcalBars', () => {
  it('donne les kcal des jours saisis et l’objectif de chaque jour, même vide ou futur', () => {
    const evaluations = evaluateDays(
      ['2026-12-06', '2026-12-07', '2026-12-08', '2026-12-09'],
      [
        { day: '2026-12-06', totals: { ...GOAL, kcal: 2050 }, entriesCount: 2, goal: GOAL },
        { day: '2026-12-08', totals: GOAL_B, entriesCount: 1, goal: GOAL_B },
      ],
      '2026-12-08',
    );
    expect(kcalBars(evaluations, GOALS)).toEqual([
      { day: '2026-12-06', kcal: 2050, goal: 1650, status: 'off_target', inProgress: false, future: false },
      { day: '2026-12-07', kcal: null, goal: 1650, status: 'empty', inProgress: false, future: false },
      { day: '2026-12-08', kcal: 1800, goal: 1800, status: 'on_target', inProgress: true, future: false },
      { day: '2026-12-09', kcal: null, goal: 1800, status: 'empty', inProgress: false, future: true },
    ]);
  });
  it('laisse l’objectif vide quand il n’y a aucun objectif', () => {
    const [only] = kcalBars(evaluateDays(['2026-12-07'], [], '2026-12-08'), []);
    expect(only.goal).toBeNull();
  });
});

describe('chartCeiling', () => {
  it('ajoute 10 % à la plus grande valeur (kcal ou objectif), arrondi à la centaine supérieure', () => {
    expect(chartCeiling([bar(2050, 1650), bar(null, 1650)])).toBe(2300);
    expect(chartCeiling([bar(900, 1650)])).toBe(1900);
    expect(chartCeiling([bar(1000, null)])).toBe(1100);
  });
  it('vaut 100 au minimum', () => {
    expect(chartCeiling([])).toBe(100);
    expect(chartCeiling([bar(null, null)])).toBe(100);
  });
});

describe('kcalGoalRange', () => {
  it('donne le plus petit et le plus grand objectif de la période', () => {
    expect(kcalGoalRange([bar(1, 1650), bar(null, 1800), bar(2, null)])).toEqual({
      min: 1650,
      max: 1800,
    });
  });
  it('vaut null sans objectif', () => {
    expect(kcalGoalRange([bar(1, null)])).toBeNull();
  });
});
```

Run: `npx vitest run src/domain/report.test.ts`
Expected: FAIL (`Failed to resolve import "./report"`).

- [ ] **Step 6: Implémenter `report.ts`**

`src/domain/report.ts` :

```ts
import type { DayStatus } from './dayStatus';
import { goalForDate, type Goal } from './goals';
import type { IsoDate } from './period';
import type { DayEvaluation } from './stats';

/** Une barre du graphique « kcal par jour vs objectif » du Bilan. */
export interface KcalBar {
  day: IsoDate;
  /** `null` : rien saisi (pas de barre). */
  kcal: number | null;
  /** Objectif kcal du jour, même sans saisie : la ligne d'objectif ne s'interrompt pas. */
  goal: number | null;
  status: DayStatus;
  inProgress: boolean;
  future: boolean;
}

/** `evaluateDays` laisse `goal` à `null` les jours vides : il est retrouvé avec `goalForDate`. */
export function kcalBars(
  evaluations: readonly DayEvaluation[],
  goals: readonly Goal[],
): KcalBar[] {
  return evaluations.map((e) => ({
    day: e.day,
    kcal: e.totals?.kcal ?? null,
    goal: e.goal?.kcal ?? goalForDate(goals, e.day)?.values.kcal ?? null,
    status: e.status,
    inProgress: e.inProgress,
    future: e.future,
  }));
}

/**
 * Haut de l'échelle : la plus grande valeur (kcal ou objectif) plus 10 %, arrondie à la centaine
 * supérieure, 100 au minimum. Calcul en entiers (× 11 / 1 000) pour éviter le bruit binaire.
 */
export function chartCeiling(bars: readonly KcalBar[]): number {
  const max = Math.max(0, ...bars.flatMap((b) => [b.kcal ?? 0, b.goal ?? 0]));
  return Math.max(100, Math.ceil((max * 11) / 1000) * 100);
}

/** Plus petit et plus grand objectif kcal de la période (ils diffèrent si l'objectif a changé). */
export function kcalGoalRange(bars: readonly KcalBar[]): { min: number; max: number } | null {
  const goals = bars.flatMap((b) => (b.goal === null ? [] : [b.goal]));
  if (goals.length === 0) return null;
  return { min: Math.min(...goals), max: Math.max(...goals) };
}
```

Run: `npx vitest run src/domain/report.test.ts`
Expected: PASS.

- [ ] **Step 7: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run test:coverage`
Expected: tout est vert ; 100 % de couverture sur `src/domain/`.

```bash
git add src/domain/period.ts src/domain/period.test.ts src/domain/stats.ts src/domain/stats.test.ts src/domain/report.ts src/domain/report.test.ts
git commit -m "feat(domaine): grille du mois, barres kcal et fenêtre de la série" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: Données — `summariesRepo`, `useDaySummaries` et invalidation

Points reportés du plan 3 : invalider `daily_summaries` après une mutation de repas ; `listBetween` est limité à 1 000 lignes par PostgREST.

**Files:**
- Create: `src/data/summariesRepo.ts`, `src/data/summariesRepo.test.ts`
- Modify: `src/data/repos.ts`, `src/data/queries.ts`, `src/data/queries.test.tsx`, `src/data/mealsRepo.ts`

- [ ] **Step 1: Écrire les tests du repository**

`src/data/summariesRepo.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { fakeQuery, fakeRpcClient } from '../test/fakeSupabase';
import { DataError } from './errors';
import { createSummariesRepo, toDayTotals } from './summariesRepo';

const ROW = {
  day: '2026-12-08',
  kcal: 1650,
  protein: 100.5,
  fat: 55,
  carbs: 180,
  fiber: 0,
  sugars: 12.3,
  salt: 0,
  sat_fat: 0,
  entries_count: 4,
};

describe('toDayTotals', () => {
  it('convertit une ligne de daily_summaries', () => {
    expect(toDayTotals(ROW)).toEqual({
      day: '2026-12-08',
      totals: {
        kcal: 1650,
        protein: 100.5,
        fat: 55,
        carbs: 180,
        fiber: 0,
        sugars: 12.3,
        salt: 0,
        sat_fat: 0,
      },
      entriesCount: 4,
    });
  });
  it('accepte un numeric renvoyé en chaîne', () => {
    expect(toDayTotals({ ...ROW, protein: '100.5' as unknown as number }).totals.protein).toBe(
      100.5,
    );
  });
  it('refuse un jour invalide', () => {
    expect(() => toDayTotals({ ...ROW, day: '2026-13-01' })).toThrow(DataError);
  });
});

describe('summariesRepo', () => {
  it('appelle daily_summaries sur la période', async () => {
    const query = fakeQuery({ data: [ROW], error: null });
    const { client, rpc } = fakeRpcClient(query);
    const result = await createSummariesRepo(client).listBetween('2026-12-01', '2026-12-31');
    expect(rpc).toHaveBeenCalledWith('daily_summaries', {
      p_from: '2026-12-01',
      p_to: '2026-12-31',
    });
    expect(result).toEqual([toDayTotals(ROW)]);
  });
  it('transforme une erreur en DataError', async () => {
    const query = fakeQuery({ data: null, error: { message: 'boom' } });
    const { client } = fakeRpcClient(query);
    await expect(
      createSummariesRepo(client).listBetween('2026-12-01', '2026-12-31'),
    ).rejects.toBeInstanceOf(DataError);
  });
});
```

Run: `npx vitest run src/data/summariesRepo.test.ts`
Expected: FAIL (`Failed to resolve import "./summariesRepo"`).

- [ ] **Step 2: Écrire `summariesRepo.ts`**

`src/data/summariesRepo.ts` :

```ts
import { isIsoDate, type IsoDate } from '../domain/period';
import type { DayTotals } from '../domain/stats';
import type { Database } from './database.types';
import { DataError, GENERIC_ERROR, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type SummaryRow = Database['public']['Functions']['daily_summaries']['Returns'][number];

/**
 * Ligne de `daily_summaries` → totaux d'un jour. PostgREST renvoie les numeric en nombres JSON ;
 * `Number()` protège d'un passage en chaîne. L'arrondi et l'objectif viennent de `attachGoals`.
 */
export function toDayTotals(row: SummaryRow): DayTotals {
  if (!isIsoDate(row.day)) {
    throw new DataError(GENERIC_ERROR, {
      cause: new RangeError(`Jour invalide : « ${row.day} »`),
    });
  }
  return {
    day: row.day,
    totals: {
      kcal: Number(row.kcal),
      protein: Number(row.protein),
      fat: Number(row.fat),
      carbs: Number(row.carbs),
      fiber: Number(row.fiber),
      sugars: Number(row.sugars),
      salt: Number(row.salt),
      sat_fat: Number(row.sat_fat),
    },
    entriesCount: Number(row.entries_count),
  };
}

export function createSummariesRepo(client: AppSupabaseClient) {
  return {
    /**
     * Totaux des jours saisis de `from` à `to` inclus : une ligne par jour, quel que soit le
     * nombre de repas. Pour l'historique et le bilan, sur des périodes longues.
     */
    async listBetween(from: IsoDate, to: IsoDate): Promise<DayTotals[]> {
      const rows = unwrap(await client.rpc('daily_summaries', { p_from: from, p_to: to }));
      return rows.map(toDayTotals);
    },
  };
}

export type SummariesRepo = ReturnType<typeof createSummariesRepo>;
```

Run: `npx vitest run src/data/summariesRepo.test.ts`
Expected: PASS.

- [ ] **Step 3: Brancher le repository**

Dans `src/data/repos.ts` :
1. ajouter `import { createSummariesRepo, type SummariesRepo } from './summariesRepo';` après l'import de `./profileRepo` ;
2. ajouter `summaries: SummariesRepo;` à l'interface `Repos`, après `favorites: FavoritesRepo;` ;
3. ajouter `summaries: createSummariesRepo(client),` dans `getRepos`, après `favorites: createFavoritesRepo(client),`.

Dans `src/data/mealsRepo.ts`, remplacer le commentaire de `listBetween` (`/** Repas des jours `from` à `to` inclus, avec leurs lignes. */`) par :

```ts
    /**
     * Repas des jours `from` à `to` inclus, avec leurs lignes. Réservé aux courtes périodes
     * (l'écran Jour charge une semaine) : PostgREST plafonne la réponse à 1 000 repas sans le
     * signaler. Historique et Bilan passent par `summariesRepo` (`daily_summaries`).
     */
```

- [ ] **Step 4: Écrire les tests des hooks**

Dans `src/data/queries.test.tsx` :
1. ajouter `useDaySummaries,` à l'import de `./queries` (après `useCreateFavorite,`) ;
2. ajouter `summaries: { listBetween: vi.fn() },` à l'objet `repos` de `vi.hoisted`, après la ligne `meals: …` ;
3. dans `describe('lectures', …)`, ajouter :

```tsx
  it('useDaySummaries lit les totaux de la période', async () => {
    repos.summaries.listBetween.mockResolvedValue(['jour']);
    const { wrapper } = wrapperFor();
    const { result } = renderHook(() => useDaySummaries('2026-12-01', '2026-12-31'), {
      wrapper,
    });
    await waitFor(() => expect(result.current.data).toEqual(['jour']));
    expect(repos.summaries.listBetween).toHaveBeenCalledWith('2026-12-01', '2026-12-31');
  });
```

4. dans `describe('mutations de repas concurrentes', …)` (où `renderMealMutations` et `LUNCH_INPUT` sont définis), ajouter :

```tsx
  it('relit aussi les résumés de jours, après la dernière mutation seulement', async () => {
    const month = queryKeys.summariesBetween('2026-12-01', '2026-12-31');
    const first = deferred<void>();
    const second = deferred<void>();
    repos.meals.save.mockReturnValueOnce(first.promise).mockReturnValueOnce(second.promise);
    const { client, result } = renderMealMutations();
    client.setQueryData(month, []);
    act(() => result.current.first.mutate(BREAKFAST_INPUT));
    act(() => result.current.second.mutate(LUNCH_INPUT));
    await act(async () => first.resolve());
    await waitFor(() => expect(repos.meals.save).toHaveBeenCalledTimes(2));
    expect(client.getQueryState(month)?.isInvalidated).toBe(false);
    await act(async () => second.resolve());
    await waitFor(() => expect(client.getQueryState(month)?.isInvalidated).toBe(true));
  });

  it('une suppression relit aussi les résumés de jours', async () => {
    const month = queryKeys.summariesBetween('2026-12-01', '2026-12-31');
    repos.meals.remove.mockResolvedValue(undefined);
    const { client, result } = renderMealMutations();
    client.setQueryData(month, []);
    await act(() => result.current.remove.mutateAsync(BREAKFAST));
    await waitFor(() => expect(client.getQueryState(month)?.isInvalidated).toBe(true));
  });
```

Run: `npx vitest run src/data/queries.test.tsx`
Expected: FAIL (`useDaySummaries` et `queryKeys.summariesBetween` absents).

- [ ] **Step 5: Implémenter dans `queries.ts`**

Dans `src/data/queries.ts` :
1. dans `queryKeys`, après `mealsBetween: …`, ajouter :

```ts
  /** Préfixe de tous les résumés de jours en cache (Historique, Bilan). */
  summaries: ['summaries'] as const,
  summariesBetween: (from: IsoDate, to: IsoDate) => ['summaries', from, to] as const,
```

2. après `useMealsBetween`, ajouter :

```ts
/** Totaux par jour saisi (`daily_summaries`) ; l'objectif s'ajoute avec `attachGoals`. */
export function useDaySummaries(from: IsoDate, to: IsoDate) {
  return useQuery({
    queryKey: queryKeys.summariesBetween(from, to),
    queryFn: () => getRepos().summaries.listBetween(from, to),
  });
}
```

3. remplacer `invalidateMealsAfterLast` (fonction et commentaire) par :

```ts
/**
 * Relit les périodes de repas et les résumés de jours (Historique, Bilan) une fois la dernière
 * mutation de repas terminée : relire plus tôt ferait réapparaître ou disparaître des repas dont
 * la mutation est encore en cours. Pendant `onSettled`, la mutation courante compte encore parmi
 * celles en cours. Les résumés ne sont pas mis à jour de façon optimiste.
 */
function invalidateMealsAfterLast(queryClient: QueryClient) {
  if (queryClient.isMutating({ mutationKey: queryKeys.meals }) > 1) return undefined;
  return Promise.all([
    queryClient.invalidateQueries({ queryKey: queryKeys.meals }),
    queryClient.invalidateQueries({ queryKey: queryKeys.summaries }),
  ]);
}
```

`patchCachedMeals` ne lit que les clés `['meals', …]` : les résumés (`['summaries', …]`) n'y passent jamais.

Run: `npx vitest run src/data`
Expected: PASS.

- [ ] **Step 6: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/data/summariesRepo.ts src/data/summariesRepo.test.ts src/data/repos.ts src/data/queries.ts src/data/queries.test.tsx src/data/mealsRepo.ts
git commit -m "feat(données): résumés de jours, relus après chaque mutation de repas" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Interface — repère de statut, légende, tuile, erreur de chargement, navigation de période

**Files:**
- Modify: `src/ui/status.ts`, `src/ui/status.test.ts`, `src/features/today/WeekStrip.tsx`, `src/features/today/DayPage.tsx`
- Create: `src/ui/StatusMarker.tsx`, `src/ui/StatusLegend.tsx`, `src/ui/StatusLegend.test.tsx`, `src/ui/StatTile.tsx`, `src/ui/StatTile.test.tsx`, `src/ui/LoadError.tsx`, `src/ui/LoadError.test.tsx`, `src/ui/PeriodNav.tsx`, `src/ui/PeriodNav.test.tsx`

- [ ] **Step 1: Écrire le test des formes de statut**

Dans `src/ui/status.test.ts`, ajouter dans le `it.each` la ligne `expect(style.marker).not.toBe('');`, puis dans le `describe` :

```ts
  it('donne une forme différente à chaque statut (la couleur n’est jamais seule)', () => {
    const markers = STATUSES.map((status) => STATUS_STYLE[status].marker);
    expect(new Set(markers).size).toBe(STATUSES.length);
    expect(STATUS_STYLE.close.marker).toContain('border-2');
  });
```

Run: `npx vitest run src/ui/status.test.ts`
Expected: FAIL (`marker` absent).

- [ ] **Step 2: Ajouter `marker` à `STATUS_STYLE`**

`src/ui/status.ts` devient :

```ts
import type { DayStatus } from '../domain/dayStatus';

export interface StatusStyle {
  label: string;
  badge: string;
  dot: string;
  /** Repère : une couleur et une forme (point plein, anneau, barre, point gris). */
  marker: string;
}

/** Libellé et classes Tailwind d'un statut : la couleur n'est jamais le seul indicateur. */
export const STATUS_STYLE: Record<DayStatus, StatusStyle> = {
  empty: {
    label: 'Rien saisi',
    badge: 'bg-status-none-bg text-status-none-ink',
    dot: 'bg-status-none',
    marker: 'size-1.5 rounded-full bg-status-none',
  },
  on_target: {
    label: 'Dans la cible',
    badge: 'bg-status-ok-bg text-status-ok-ink',
    dot: 'bg-status-ok',
    marker: 'size-1.5 rounded-full bg-status-ok',
  },
  close: {
    label: 'Proche',
    badge: 'bg-status-mid-bg text-status-mid-ink',
    dot: 'bg-status-mid',
    marker: 'size-1.5 rounded-full border-2 border-status-mid bg-transparent',
  },
  off_target: {
    label: 'Écart',
    badge: 'bg-status-bad-bg text-status-bad-ink',
    dot: 'bg-status-bad',
    marker: 'h-1.5 w-3 rounded-sm bg-status-bad',
  },
};
```

Dans `src/features/today/WeekStrip.tsx` :
1. supprimer le bloc `/** Un statut = une couleur et une forme … */ const MARKER: Record<DayStatus, string> = { … };` ;
2. remplacer `MARKER.empty` par `STATUS_STYLE.empty.marker` et `MARKER[status]` par `STATUS_STYLE[status].marker` ;
3. supprimer `import type { DayStatus } from '../../domain/dayStatus';`, qui n'est plus utilisé.

Run: `npx vitest run src/ui/status.test.ts src/features/today/WeekStrip.test.tsx`
Expected: PASS (mêmes classes qu'avant).

- [ ] **Step 3: Écrire les tests de la légende et de la tuile**

`src/ui/StatusLegend.test.tsx` :

```tsx
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatusLegend } from './StatusLegend';

describe('StatusLegend', () => {
  it('associe chaque forme à son libellé', () => {
    const { container } = render(<StatusLegend />);
    const legend = screen.getByRole('list', { name: 'Légende des statuts' });
    expect(within(legend).getAllByRole('listitem').map((li) => li.textContent)).toEqual([
      'Dans la cible',
      'Proche',
      'Écart',
      'Rien saisi',
    ]);
    expect(container.querySelector('[data-status="close"]')).toHaveAttribute('aria-hidden', 'true');
  });
  it('peut se limiter à certains statuts', () => {
    render(<StatusLegend statuses={['on_target', 'off_target']} />);
    expect(screen.getAllByRole('listitem')).toHaveLength(2);
  });
});
```

`src/ui/StatTile.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatTile } from './StatTile';

describe('StatTile', () => {
  it('affiche le libellé, la valeur et l’unité', () => {
    render(<StatTile label="Taux" value="71" unit="%" />);
    expect(screen.getByText('Taux').nextElementSibling).toHaveTextContent('71 %');
  });
  it('fonctionne sans unité', () => {
    render(<StatTile label="Moy. kcal" value="1 632" />);
    expect(screen.getByText('Moy. kcal').nextElementSibling).toHaveTextContent('1 632');
  });
});
```

Run: `npx vitest run src/ui/StatusLegend.test.tsx src/ui/StatTile.test.tsx`
Expected: FAIL (modules absents).

- [ ] **Step 4: Écrire `StatusMarker`, `StatusLegend` et `StatTile`**

`src/ui/StatusMarker.tsx` :

```tsx
import type { DayStatus } from '../domain/dayStatus';
import { STATUS_STYLE } from './status';

/** Repère décoratif d'un statut : sa forme double la couleur ; le libellé est donné à côté en texte. */
export function StatusMarker({ status }: { status: DayStatus }) {
  return (
    <span
      aria-hidden
      data-status={status}
      className={`inline-block shrink-0 ${STATUS_STYLE[status].marker}`}
    />
  );
}
```

`src/ui/StatusLegend.tsx` :

```tsx
import type { DayStatus } from '../domain/dayStatus';
import { STATUS_STYLE } from './status';
import { StatusMarker } from './StatusMarker';

const ALL: readonly DayStatus[] = ['on_target', 'close', 'off_target', 'empty'];

/** Légende : chaque forme de repère avec son libellé. */
export function StatusLegend({
  statuses = ALL,
  className = '',
}: {
  statuses?: readonly DayStatus[];
  className?: string;
}) {
  return (
    <ul
      aria-label="Légende des statuts"
      className={`flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-semibold text-mut ${className}`}
    >
      {statuses.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <StatusMarker status={status} />
          {STATUS_STYLE[status].label}
        </li>
      ))}
    </ul>
  );
}
```

`src/ui/StatTile.tsx` :

```tsx
interface StatTileProps {
  label: string;
  /** Valeur déjà formatée (« 71 », « 1 632 », « – »). */
  value: string;
  unit?: string;
}

/** Tuile de statistique : libellé, puis valeur en chiffres tabulaires. */
export function StatTile({ label, value, unit }: StatTileProps) {
  return (
    <div className="rounded-tile bg-card p-3 shadow-card">
      <p className="text-xs font-semibold text-mut">{label}</p>
      <p className="mt-1.5 font-head text-2xl font-bold tabular-nums">
        {value}
        {unit && <span className="font-body text-sm font-semibold text-mut">{` ${unit}`}</span>}
      </p>
    </div>
  );
}
```

Run: `npx vitest run src/ui/StatusLegend.test.tsx src/ui/StatTile.test.tsx`
Expected: PASS.

- [ ] **Step 5: Écrire les tests de `LoadError` et `PeriodNav`**

`src/ui/LoadError.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { LoadError } from './LoadError';

describe('LoadError', () => {
  it('explique l’erreur et propose de réessayer', async () => {
    const onRetry = vi.fn();
    render(
      <LoadError
        title="Impossible de charger ton bilan."
        message="Vérifie ton réseau."
        onRetry={onRetry}
      />,
    );
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Impossible de charger ton bilan.Vérifie ton réseau.',
    );
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
});
```

`src/ui/PeriodNav.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it } from 'vitest';
import { PeriodNav } from './PeriodNav';

/** Période 0 = période en cours : « Suivante » y est indisponible. */
function Harness() {
  const [n, setN] = useState(0);
  return (
    <PeriodNav
      label={`Période ${n}`}
      previousLabel="Précédente"
      nextLabel="Suivante"
      onPrevious={() => setN(n - 1)}
      onNext={() => setN(n + 1)}
      nextDisabled={n >= 0}
    />
  );
}

describe('PeriodNav', () => {
  it('affiche la période en titre et désactive « suivant » sur la période en cours', () => {
    render(<Harness />);
    expect(screen.getByRole('heading', { level: 2, name: 'Période 0' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Suivante' })).toBeDisabled();
  });
  it('change de période en gardant le focus sur le bouton', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Précédente' }));
    expect(screen.getByRole('heading', { name: 'Période -1' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Précédente' })).toHaveFocus();
  });
  it('place le focus sur le titre quand « suivant » devient indisponible', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Précédente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Suivante' }));
    expect(screen.getByRole('heading', { name: 'Période 0' })).toHaveFocus();
  });
});
```

Run: `npx vitest run src/ui/LoadError.test.tsx src/ui/PeriodNav.test.tsx`
Expected: FAIL (modules absents).

- [ ] **Step 6: Écrire `LoadError` et `PeriodNav`**

`src/ui/LoadError.tsx` :

```tsx
import { Button } from './Button';

interface LoadErrorProps {
  title: string;
  /** Message pour l'utilisateur (`userMessage(error)`), jamais le détail technique. */
  message: string;
  onRetry: () => void;
}

/** Échec de chargement d'un écran, avec « Réessayer ». */
export function LoadError({ title, message, onRetry }: LoadErrorProps) {
  return (
    <div role="alert" className="rounded-card bg-card p-5 text-center shadow-card">
      <p className="font-head text-lg font-bold">{title}</p>
      <p className="mt-1 text-sm text-mut">{message}</p>
      <Button className="mt-3" onClick={onRetry}>
        Réessayer
      </Button>
    </div>
  );
}
```

`src/ui/PeriodNav.tsx` :

```tsx
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';

/** Bouton rond à icône (navigation entre périodes), cible de 44 × 44 px. */
export const ICON_BUTTON =
  'grid size-11 cursor-pointer place-items-center rounded-full text-ink transition-colors duration-200 hover:bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to disabled:cursor-not-allowed disabled:opacity-30';

interface PeriodNavProps {
  /** Période affichée (« Décembre 2026 », « 7 – 13 déc. »), en titre de niveau 2. */
  label: string;
  previousLabel: string;
  nextLabel: string;
  onPrevious: () => void;
  onNext: () => void;
  /** La période suivante serait dans le futur. */
  nextDisabled: boolean;
}

/**
 * Titre de la période et boutons précédent / suivant. Le titre est annoncé quand il change. Si
 * « suivant » devient indisponible sous le doigt, le focus passe au titre au lieu d'être perdu.
 */
export function PeriodNav({
  label,
  previousLabel,
  nextLabel,
  onPrevious,
  onNext,
  nextDisabled,
}: PeriodNavProps) {
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movedForward = useRef(false);
  useEffect(() => {
    if (!movedForward.current) return;
    movedForward.current = false;
    if (nextDisabled) headingRef.current?.focus();
  }, [label, nextDisabled]);

  return (
    <div className="flex items-center justify-between gap-2">
      <h2
        ref={headingRef}
        tabIndex={-1}
        aria-live="polite"
        className="font-head text-lg font-bold focus:outline-none"
      >
        {label}
      </h2>
      <div className="flex shrink-0 gap-1">
        <button
          type="button"
          aria-label={previousLabel}
          onClick={onPrevious}
          className={ICON_BUTTON}
        >
          <ChevronLeft aria-hidden className="size-5" />
        </button>
        <button
          type="button"
          aria-label={nextLabel}
          disabled={nextDisabled}
          onClick={() => {
            movedForward.current = true;
            onNext();
          }}
          className={ICON_BUTTON}
        >
          <ChevronRight aria-hidden className="size-5" />
        </button>
      </div>
    </div>
  );
}
```

Run: `npx vitest run src/ui/LoadError.test.tsx src/ui/PeriodNav.test.tsx`
Expected: PASS.

- [ ] **Step 7: L'écran Jour réutilise `LoadError` et `ICON_BUTTON`**

Dans `src/features/today/DayPage.tsx` :
1. remplacer `import { Button } from '../../ui/Button';` par :

```tsx
import { LoadError } from '../../ui/LoadError';
import { ICON_BUTTON } from '../../ui/PeriodNav';
```

2. supprimer la constante `NAV_BUTTON` (`const NAV_BUTTON = '…';`) et remplacer ses deux usages `className={NAV_BUTTON}` par `className={ICON_BUTTON}` ;
3. remplacer le bloc d'erreur :

```tsx
        <div role="alert" className="rounded-card bg-card p-5 text-center shadow-card">
          <p className="font-head text-lg font-bold">Impossible de charger tes repas.</p>
          <p className="mt-1 text-sm text-mut">{userMessage(meals.error)}</p>
          <Button className="mt-3" onClick={() => void meals.refetch()}>
            Réessayer
          </Button>
        </div>
```

par :

```tsx
        <LoadError
          title="Impossible de charger tes repas."
          message={userMessage(meals.error)}
          onRetry={() => void meals.refetch()}
        />
```

Run: `npx vitest run src/features/today`
Expected: PASS (le test « … une erreur avec « Réessayer » » ne change pas).

- [ ] **Step 8: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/ui src/features/today/WeekStrip.tsx src/features/today/DayPage.tsx
git commit -m "feat(ui): repère et légende des statuts, tuile, erreur de chargement, navigation de période" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: Features partagées — libellés de période, période dans l'adresse, statuts des jours

**Files:**
- Modify: `src/features/shared/dayLabels.ts`, `src/features/shared/dayLabels.test.ts`
- Create: `src/features/shared/periodParams.ts`, `src/features/shared/periodParams.test.ts`, `src/features/shared/useDayEvaluations.ts`, `src/features/shared/useDayEvaluations.test.ts`

- [ ] **Step 1: Écrire les tests des libellés de période**

Dans `src/features/shared/dayLabels.test.ts` :
1. remplacer l'import de `../../domain/period` par `import { daysOf, monthOf, weekOf } from '../../domain/period';` ;
2. ajouter `monthTitle,` et `periodLabel,` à l'import de `./dayLabels` ;
3. ajouter dans le `describe` :

```ts
  it('nomme un mois, avec son année', () => {
    expect(monthTitle('2026-12-09')).toBe('Décembre 2026');
    expect(periodLabel(monthOf('2026-11-15'), '2026-12-09')).toBe('Novembre 2026');
  });
  it('nomme une semaine du bilan par ses bornes, avec l’année si elle diffère', () => {
    expect(periodLabel(weekOf('2026-12-09'), '2026-12-09')).toBe('7 – 13 déc.');
    expect(periodLabel(weekOf('2026-12-01'), '2026-12-09')).toBe('30 nov. – 6 déc.');
    expect(periodLabel(weekOf('2025-12-10'), '2026-12-09')).toBe('8 – 14 déc. 2025');
    expect(periodLabel(weekOf('2025-12-31'), '2026-12-09')).toBe('29 déc. 2025 – 4 janv. 2026');
  });
```

Run: `npx vitest run src/features/shared/dayLabels.test.ts`
Expected: FAIL.

- [ ] **Step 2: Écrire `monthTitle` et `periodLabel`**

Dans `src/features/shared/dayLabels.ts` :
1. remplacer l'import de `../../domain/period` par `import { addDaysIso, fromIsoDate, type IsoDate, type Period } from '../../domain/period';` ;
2. ajouter à la fin du fichier :

```ts
/** « Décembre 2026 » : le mois de `date`. */
export function monthTitle(date: IsoDate): string {
  return capitalize(format(fromIsoDate(date), 'MMMM yyyy', { locale: fr }));
}

/**
 * Période du bilan : « Décembre 2026 » pour un mois ; pour une semaine, « 7 – 13 déc. »,
 * « 30 nov. – 6 déc. », avec l'année si elle diffère de celle d'aujourd'hui.
 */
export function periodLabel(period: Period, today: IsoDate): string {
  if (period.kind === 'month') return monthTitle(period.start);
  const crossYear = !sameYear(period.start, period.end);
  const showYear = crossYear || !sameYear(period.end, today);
  const sameMonth = period.start.slice(0, 7) === period.end.slice(0, 7);
  const startPattern = sameMonth ? 'd' : crossYear ? 'd MMM yyyy' : 'd MMM';
  const endPattern = showYear ? 'd MMM yyyy' : 'd MMM';
  const start = format(fromIsoDate(period.start), startPattern, { locale: fr });
  const end = format(fromIsoDate(period.end), endPattern, { locale: fr });
  return `${start} – ${end}`;
}
```

Run: `npx vitest run src/features/shared/dayLabels.test.ts`
Expected: PASS.

- [ ] **Step 3: Écrire les tests de `periodParams`**

`src/features/shared/periodParams.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { monthOf, weekOf } from '../../domain/period';
import { periodSearch, readPeriod } from './periodParams';

const TODAY = '2026-12-09';
const params = (query: string) => new URLSearchParams(query);

describe('readPeriod', () => {
  it('donne la semaine en cours par défaut', () => {
    expect(readPeriod(params(''), TODAY)).toEqual(weekOf(TODAY));
  });
  it('lit la vue et un jour quelconque de la période', () => {
    expect(readPeriod(params('vue=mois&du=2026-11-15'), TODAY)).toEqual(monthOf('2026-11-15'));
    expect(readPeriod(params('vue=semaine&du=2026-12-02'), TODAY)).toEqual(weekOf('2026-11-30'));
  });
  it('impose le type de période demandé', () => {
    expect(readPeriod(params('vue=semaine&du=2026-10-15'), TODAY, 'month')).toEqual(
      monthOf('2026-10-01'),
    );
  });
  it('ramène une date invalide ou future à la période en cours', () => {
    expect(readPeriod(params('vue=mois&du=2026-02-30'), TODAY)).toEqual(monthOf(TODAY));
    expect(readPeriod(params('vue=mois&du=2027-01-05'), TODAY)).toEqual(monthOf(TODAY));
    expect(readPeriod(params('du=2026-12-14'), TODAY)).toEqual(weekOf(TODAY));
  });
});

describe('periodSearch', () => {
  it('omet la date de la période en cours', () => {
    expect(periodSearch(weekOf(TODAY), TODAY)).toBe('?vue=semaine');
    expect(periodSearch(monthOf(TODAY), TODAY, false)).toBe('');
  });
  it('écrit la vue et le premier jour d’une autre période', () => {
    expect(periodSearch(monthOf('2026-11-15'), TODAY)).toBe('?vue=mois&du=2026-11-01');
    expect(periodSearch(weekOf('2026-12-02'), TODAY, false)).toBe('?du=2026-11-30');
  });
  it('fait l’aller-retour avec readPeriod', () => {
    const period = weekOf('2026-10-14');
    expect(readPeriod(params(periodSearch(period, TODAY)), TODAY)).toEqual(period);
  });
});
```

Run: `npx vitest run src/features/shared/periodParams.test.ts`
Expected: FAIL.

- [ ] **Step 4: Écrire `periodParams.ts`**

`src/features/shared/periodParams.ts` :

```ts
import {
  isIsoDate,
  periodOf,
  type IsoDate,
  type Period,
  type PeriodKind,
} from '../../domain/period';

const KIND_PARAM: Record<PeriodKind, string> = { week: 'semaine', month: 'mois' };

/**
 * Période lue dans l'adresse (`?vue=mois&du=2026-11-01`) ; `du` peut être n'importe quel jour de
 * la période. Une valeur absente, invalide ou future donne la période en cours. `forcedKind`
 * ignore `vue` (l'Historique est toujours mensuel).
 */
export function readPeriod(
  params: URLSearchParams,
  today: IsoDate,
  forcedKind?: PeriodKind,
): Period {
  const kind: PeriodKind = forcedKind ?? (params.get('vue') === 'mois' ? 'month' : 'week');
  const current = periodOf(kind, today);
  const date = params.get('du');
  if (date === null || !isIsoDate(date)) return current;
  const period = periodOf(kind, date);
  return period.start > current.start ? current : period;
}

/** Paramètres d'adresse de `period` (pour `setSearchParams`) ; la période en cours n'a pas de date. */
export function periodSearch(period: Period, today: IsoDate, withKind = true): string {
  const params = new URLSearchParams();
  if (withKind) params.set('vue', KIND_PARAM[period.kind]);
  if (period.start !== periodOf(period.kind, today).start) params.set('du', period.start);
  const query = params.toString();
  return query ? `?${query}` : '';
}
```

Run: `npx vitest run src/features/shared/periodParams.test.ts`
Expected: PASS.

- [ ] **Step 5: Écrire les tests de `useDayEvaluations`**

`src/features/shared/useDayEvaluations.test.ts` :

```ts
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { DayTotals } from '../../domain/stats';
import { GOAL, GOAL_VALUES, TODAY } from '../../test/fixtures';
import { useDayEvaluations } from './useDayEvaluations';

const mocks = vi.hoisted(() => ({
  summaries: {} as {
    data?: DayTotals[];
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
  },
  profile: {} as { data?: unknown; isPending: boolean },
  range: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useDaySummaries: (from: string, to: string) => {
    mocks.range(from, to);
    return mocks.summaries;
  },
  useGoals: () => ({ data: [GOAL] }),
  useProfile: () => mocks.profile,
}));

const DAYS = ['2026-12-07', '2026-12-08', '2026-12-09'];
// 1 850 kcal pour 1 650 : 12,1 % d'écart, dans la cible à 15 %, « Proche » à 10 %.
const MONDAY: DayTotals = {
  day: '2026-12-07',
  totals: { ...GOAL_VALUES, kcal: 1850 },
  entriesCount: 2,
};

beforeEach(() => {
  mocks.summaries = { data: [MONDAY], isError: false, refetch: vi.fn() };
  mocks.profile = { data: { tolerances: { kcalPct: 15, macroPct: 15 } }, isPending: false };
  mocks.range.mockClear();
});

describe('useDayEvaluations', () => {
  it('évalue chaque jour avec l’objectif en vigueur et les tolérances du profil', () => {
    const { result } = renderHook(() => useDayEvaluations(DAYS, TODAY));
    expect(mocks.range).toHaveBeenCalledWith('2026-12-07', '2026-12-09');
    expect(result.current.evaluations?.map((e) => e.status)).toEqual([
      'on_target',
      'empty',
      'empty',
    ]);
    expect(result.current.evaluations?.[2].inProgress).toBe(true);
    expect(result.current.goals).toEqual([GOAL]);
    expect(result.current.error).toBeNull();
  });
  it('applique les tolérances par défaut si le profil est illisible', () => {
    mocks.profile = { data: undefined, isPending: false };
    const { result } = renderHook(() => useDayEvaluations(DAYS, TODAY));
    expect(result.current.evaluations?.[0].status).toBe('close');
  });
  it('attend les totaux et le profil', () => {
    mocks.profile = { data: undefined, isPending: true };
    expect(renderHook(() => useDayEvaluations(DAYS, TODAY)).result.current.evaluations).toBeNull();
    mocks.profile = { data: undefined, isPending: false };
    mocks.summaries = { data: undefined, isError: false };
    expect(renderHook(() => useDayEvaluations(DAYS, TODAY)).result.current.evaluations).toBeNull();
  });
  it('signale l’erreur de chargement et relance la lecture', () => {
    const error = new Error('réseau');
    const refetch = vi.fn();
    mocks.summaries = { data: undefined, isError: true, error, refetch };
    const { result } = renderHook(() => useDayEvaluations(DAYS, TODAY));
    expect(result.current.error).toBe(error);
    result.current.retry();
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
```

Run: `npx vitest run src/features/shared/useDayEvaluations.test.ts`
Expected: FAIL.

- [ ] **Step 6: Écrire `useDayEvaluations.ts`**

`src/features/shared/useDayEvaluations.ts` :

```ts
import { useDaySummaries, useGoals, useProfile } from '../../data/queries';
import { DEFAULT_TOLERANCES } from '../../domain/dayStatus';
import type { Goal } from '../../domain/goals';
import type { IsoDate } from '../../domain/period';
import { attachGoals, evaluateDays, type DayEvaluation } from '../../domain/stats';

export interface DayEvaluations {
  /** Un statut par jour de `days`, dans l'ordre ; `null` pendant le chargement ou après un échec. */
  evaluations: DayEvaluation[] | null;
  goals: Goal[];
  /** Échec de lecture des totaux, sans données en cache. */
  error: unknown;
  retry: () => void;
}

/**
 * Statut de chaque jour de `days` (jours consécutifs, du plus ancien au plus récent) depuis
 * `daily_summaries`, avec l'objectif en vigueur et les tolérances du profil. Si le profil ne se
 * lit pas, les tolérances par défaut s'appliquent.
 */
export function useDayEvaluations(days: readonly IsoDate[], today: IsoDate): DayEvaluations {
  const summaries = useDaySummaries(days[0], days[days.length - 1]);
  const goals = useGoals().data ?? [];
  const profile = useProfile();
  const data = summaries.data;
  const evaluations =
    data !== undefined && !profile.isPending
      ? evaluateDays(
          days,
          attachGoals(data, goals),
          today,
          profile.data?.tolerances ?? DEFAULT_TOLERANCES,
        )
      : null;
  return {
    evaluations,
    goals,
    error: data === undefined && summaries.isError ? summaries.error : null,
    retry: () => void summaries.refetch(),
  };
}
```

Run: `npx vitest run src/features/shared`
Expected: PASS.

- [ ] **Step 7: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/shared
git commit -m "feat(partagé): libellés de période, période dans l'adresse, statuts des jours" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Historique — calendrier du mois

Spec §6 « Historique » et §10 (« calendrier de l'historique : couleur et libellé par statut »).

**Files:**
- Create: `src/features/history/MonthCalendar.tsx`, `src/features/history/MonthCalendar.test.tsx`

- [ ] **Step 1: Écrire les tests du calendrier**

`src/features/history/MonthCalendar.test.tsx` :

```tsx
import { render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { daysOf, monthOf, type Period } from '../../domain/period';
import { evaluateDays, type DayEvaluation, type DaySummary } from '../../domain/stats';
import { GOAL_VALUES, TODAY } from '../../test/fixtures';
import { MonthCalendar } from './MonthCalendar';

const DECEMBER = monthOf(TODAY);
const summary = (day: string, kcal: number): DaySummary => ({
  day,
  totals: { ...GOAL_VALUES, kcal },
  entriesCount: 2,
  goal: GOAL_VALUES,
});
// 1er : dans la cible ; 2 : proche (1 480) ; 3 : écart (2 050) ; 4 : rien ; 9 (aujourd'hui) : dans la cible.
const EVALUATIONS = evaluateDays(
  daysOf(DECEMBER),
  [
    summary('2026-12-01', 1650),
    summary('2026-12-02', 1480),
    summary('2026-12-03', 2050),
    summary('2026-12-09', 1650),
  ],
  TODAY,
);

function renderCalendar(evaluations: DayEvaluation[] | null = EVALUATIONS, month: Period = DECEMBER) {
  return render(
    <MemoryRouter>
      <MonthCalendar month={month} evaluations={evaluations} today={TODAY} />
    </MemoryRouter>,
  );
}

describe('MonthCalendar', () => {
  it('donne à chaque jour la couleur, la forme et le libellé de son statut', () => {
    renderCalendar();
    const cases = [
      ['Mardi 1er décembre, Dans la cible', 'bg-status-ok-bg', 'on_target'],
      ['Mercredi 2 décembre, Proche', 'bg-status-mid-bg', 'close'],
      ['Jeudi 3 décembre, Écart', 'bg-status-bad-bg', 'off_target'],
    ] as const;
    for (const [name, background, status] of cases) {
      const link = screen.getByRole('link', { name });
      expect(link).toHaveClass(background);
      expect(link.querySelector('[data-status]')).toHaveAttribute('data-status', status);
    }
    const empty = screen.getByRole('link', { name: 'Vendredi 4 décembre, Rien saisi' });
    expect(empty.className).not.toMatch(/bg-status-/);
    expect(empty.querySelector('[data-status]')).toHaveAttribute('data-status', 'empty');
  });
  it('marque le jour en cours et mène chaque jour à l’écran Jour', () => {
    renderCalendar();
    const today = screen.getByRole('link', { name: 'Mercredi 9 décembre, Dans la cible, en cours' });
    expect(today).toHaveAttribute('aria-current', 'date');
    expect(today).toHaveAttribute('href', '/');
    expect(screen.getByRole('link', { name: 'Mardi 1er décembre, Dans la cible' })).toHaveAttribute(
      'href',
      '/jour/2026-12-01',
    );
  });
  it('ne rend pas les jours à venir cliquables', () => {
    renderCalendar();
    expect(screen.getByText('Jeudi 10 décembre, à venir').closest('[aria-disabled]')).not.toBeNull();
    expect(screen.queryByRole('link', { name: /^Jeudi 10 décembre/ })).toBeNull();
  });
  it('n’annonce aucun statut pendant le chargement', () => {
    renderCalendar(null);
    expect(screen.getByRole('link', { name: 'Mardi 1er décembre' })).toBeInTheDocument();
    expect(screen.queryByText(/Dans la cible|Rien saisi/)).toBeNull();
  });
  it('nomme le mois et les jours, et tient sur 6 lignes si besoin', () => {
    const november = monthOf('2026-11-15');
    renderCalendar(evaluateDays(daysOf(november), [], TODAY), november);
    const table = screen.getByRole('table', { name: 'Novembre 2026' });
    expect(within(table).getByRole('columnheader', { name: 'lundi' })).toBeInTheDocument();
    expect(within(table).getAllByRole('row')).toHaveLength(7); // en-tête + 6 semaines
  });
});
```

Run: `npx vitest run src/features/history/MonthCalendar.test.tsx`
Expected: FAIL (`Failed to resolve import "./MonthCalendar"`).

- [ ] **Step 2: Écrire `MonthCalendar.tsx`**

`src/features/history/MonthCalendar.tsx` :

```tsx
import { Link } from 'react-router';
import { calendarWeeks, type IsoDate, type Period } from '../../domain/period';
import type { DayEvaluation } from '../../domain/stats';
import { STATUS_STYLE } from '../../ui/status';
import { StatusMarker } from '../../ui/StatusMarker';
import { dayOfMonth, dayPath, longDate, monthTitle } from '../shared/dayLabels';

const WEEKDAYS = [
  ['L', 'lundi'],
  ['M', 'mardi'],
  ['M', 'mercredi'],
  ['J', 'jeudi'],
  ['V', 'vendredi'],
  ['S', 'samedi'],
  ['D', 'dimanche'],
] as const;

/** Case d'un jour : 44 × 44 px (spec §7), numéro et repère de statut. */
const CELL =
  'mx-auto flex size-11 flex-col items-center justify-center gap-0.5 rounded-control transition-colors duration-200';

interface MonthCalendarProps {
  month: Period;
  /** Statut de chaque jour du mois ; `null` pendant le chargement (aucun statut annoncé). */
  evaluations: readonly DayEvaluation[] | null;
  today: IsoDate;
}

/** Calendrier mensuel coloré par statut ; un jour passé ou le jour en cours ouvre l'écran Jour. */
export function MonthCalendar({ month, evaluations, today }: MonthCalendarProps) {
  const byDay = new Map((evaluations ?? []).map((e) => [e.day, e]));
  return (
    <table className="w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-1">
      <caption className="sr-only">{monthTitle(month.start)}</caption>
      <thead>
        <tr>
          {WEEKDAYS.map(([short, long]) => (
            <th key={long} scope="col" className="pb-1 text-[11px] font-bold text-mut">
              <span aria-hidden>{short}</span>
              <span className="sr-only">{long}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {calendarWeeks(month).map((week, row) => (
          <tr key={`${month.start}-${row}`}>
            {week.map((day, column) => (
              <td key={day ?? `vide-${column}`} className="p-0 text-center">
                {day && (
                  <DayCell
                    day={day}
                    evaluation={byDay.get(day)}
                    loading={evaluations === null}
                    today={today}
                  />
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface DayCellProps {
  day: IsoDate;
  evaluation: DayEvaluation | undefined;
  loading: boolean;
  today: IsoDate;
}

function DayCell({ day, evaluation, loading, today }: DayCellProps) {
  const future = day > today;
  const inProgress = day === today;
  const status = evaluation?.status ?? 'empty';
  const description = future
    ? `${longDate(day, today)}, à venir`
    : loading
      ? longDate(day, today)
      : `${longDate(day, today)}, ${STATUS_STYLE[status].label}${inProgress ? ', en cours' : ''}`;
  const content = (
    <>
      <span aria-hidden className="font-head text-sm font-bold tabular-nums">
        {dayOfMonth(day)}
      </span>
      {future ? (
        <span aria-hidden className="h-1.5" />
      ) : (
        <StatusMarker status={loading ? 'empty' : status} />
      )}
      <span className="sr-only">{description}</span>
    </>
  );
  if (future) {
    return (
      <span aria-disabled="true" className={`${CELL} text-mut opacity-50`}>
        {content}
      </span>
    );
  }
  const tone =
    loading || status === 'empty'
      ? 'text-ink hover:bg-track'
      : `${STATUS_STYLE[status].badge} hover:opacity-80`;
  return (
    <Link
      to={dayPath(day, today)}
      aria-current={inProgress ? 'date' : undefined}
      className={`${CELL} ${tone} ${inProgress ? 'ring-2 ring-ink ring-inset' : ''} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to`}
    >
      {content}
    </Link>
  );
}
```

Run: `npx vitest run src/features/history/MonthCalendar.test.tsx`
Expected: PASS.

- [ ] **Step 3: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/history
git commit -m "feat(historique): calendrier du mois coloré par statut" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Historique — écran `/historique`

**Files:**
- Create: `src/features/history/HistoryPage.tsx`, `src/features/history/HistoryPage.test.tsx`
- Modify: `src/app/routes.tsx`, `src/app/App.test.tsx`

- [ ] **Step 1: Écrire les tests de l'écran**

`src/features/history/HistoryPage.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DayTotals } from '../../domain/stats';
import { GOAL, GOAL_VALUES } from '../../test/fixtures';
import { HistoryPage } from './HistoryPage';

const mocks = vi.hoisted(() => ({
  summaries: {} as {
    data?: DayTotals[];
    isError?: boolean;
    error?: unknown;
    refetch?: () => void;
  },
  range: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useDaySummaries: (from: string, to: string) => {
    mocks.range(from, to);
    return mocks.summaries;
  },
  useGoals: () => ({ data: [GOAL] }),
  useProfile: () => ({
    data: { tolerances: { kcalPct: 10, macroPct: 15 }, extraNutrients: [] },
    isPending: false,
  }),
}));

const totals = (day: string, kcal: number): DayTotals => ({
  day,
  totals: { ...GOAL_VALUES, kcal },
  entriesCount: 2,
});
// Au 9 décembre : 1er et 2 dans la cible, 3 proche, 4 écart ; le 9 (en cours) ne compte pas.
const DECEMBER = [
  totals('2026-12-01', 1650),
  totals('2026-12-02', 1650),
  totals('2026-12-03', 1480),
  totals('2026-12-04', 2050),
  totals('2026-12-09', 900),
];

function Where() {
  const { pathname, search } = useLocation();
  return <p data-testid="where">{pathname + search}</p>;
}

function renderAt(path = '/historique') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/historique" element={<HistoryPage />} />
        <Route path="/jour/:date" element={<p>Écran Jour</p>} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
}

const where = () => screen.getByTestId('where').textContent;
const tile = (label: string) => screen.getByText(label).nextElementSibling;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  mocks.summaries = { data: DECEMBER, isError: false, refetch: vi.fn() };
  mocks.range.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('HistoryPage', () => {
  it('affiche le mois en cours : calendrier, légende et tuiles', () => {
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Historique' })).toBeInTheDocument();
    expect(screen.getByRole('heading', { level: 2, name: 'Décembre 2026' })).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-12-01', '2026-12-31');
    expect(screen.getByRole('link', { name: 'Jeudi 3 décembre, Proche' })).toBeInTheDocument();
    expect(screen.getByRole('list', { name: 'Légende des statuts' })).toBeInTheDocument();
    expect(tile('Taux')).toHaveTextContent('50 %');
    expect(tile('Moy. kcal')).toHaveTextContent(/^1\s708$/);
    expect(tile('Meilleure série')).toHaveTextContent('2 j');
    expect(screen.getByRole('button', { name: 'Mois suivant' })).toBeDisabled();
  });
  it('passe d’un mois à l’autre en gardant le mois dans l’adresse', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('button', { name: 'Mois précédent' }));
    expect(where()).toBe('/historique?du=2026-11-01');
    expect(screen.getByRole('heading', { level: 2, name: 'Novembre 2026' })).toBeInTheDocument();
    expect(mocks.range).toHaveBeenLastCalledWith('2026-11-01', '2026-11-30');
    await userEvent.click(screen.getByRole('button', { name: 'Mois suivant' }));
    expect(where()).toBe('/historique');
    expect(screen.getByRole('heading', { level: 2, name: 'Décembre 2026' })).toHaveFocus();
  });
  it('lit le mois dans l’adresse', () => {
    renderAt('/historique?du=2026-10-15');
    expect(screen.getByRole('heading', { level: 2, name: 'Octobre 2026' })).toBeInTheDocument();
  });
  it('ramène un mois futur au mois en cours', () => {
    renderAt('/historique?du=2027-03-01');
    expect(screen.getByRole('heading', { level: 2, name: 'Décembre 2026' })).toBeInTheDocument();
  });
  it('ouvre un jour du calendrier dans l’écran Jour', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('link', { name: /^Mardi 1er décembre/ }));
    expect(where()).toBe('/jour/2026-12-01');
  });
  it('invite à saisir quand le mois n’a aucun jour terminé', () => {
    mocks.summaries = { data: [], isError: false };
    renderAt();
    expect(screen.getByText(/Aucune journée terminée n’est saisie ce mois-ci/)).toBeInTheDocument();
    expect(tile('Taux')).toHaveTextContent('–');
    expect(tile('Moy. kcal')).toHaveTextContent('–');
  });
  it('affiche l’erreur et relance la lecture', async () => {
    const refetch = vi.fn();
    mocks.summaries = { data: undefined, isError: true, error: new Error('x'), refetch };
    renderAt();
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger ton historique.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
  it('annonce le chargement', () => {
    mocks.summaries = { data: undefined, isError: false };
    renderAt();
    expect(screen.getByRole('status')).toHaveTextContent('Chargement de l’historique…');
  });
});
```

Run: `npx vitest run src/features/history/HistoryPage.test.tsx`
Expected: FAIL (`Failed to resolve import "./HistoryPage"`).

- [ ] **Step 2: Écrire `HistoryPage.tsx`**

`src/features/history/HistoryPage.tsx` :

```tsx
import { useSearchParams } from 'react-router';
import { userMessage } from '../../data/errors';
import { daysOf, monthOf, shiftPeriod } from '../../domain/period';
import { summarizePeriod } from '../../domain/stats';
import { formatNumber } from '../../ui/format';
import { LoadError } from '../../ui/LoadError';
import { PeriodNav } from '../../ui/PeriodNav';
import { StatTile } from '../../ui/StatTile';
import { StatusLegend } from '../../ui/StatusLegend';
import { monthTitle } from '../shared/dayLabels';
import { periodSearch, readPeriod } from '../shared/periodParams';
import { useDayEvaluations } from '../shared/useDayEvaluations';
import { useToday } from '../shared/useToday';
import { MonthCalendar } from './MonthCalendar';

/** `/historique` : calendrier du mois (`?du=2026-11-01` pour un mois passé) et ses tuiles. */
export function HistoryPage() {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const month = readPeriod(params, today, 'month');
  const { evaluations, error, retry } = useDayEvaluations(daysOf(month), today);
  const stats = evaluations ? summarizePeriod(evaluations) : null;
  const rate = stats?.rate ?? null;
  const averageKcal = stats?.averages?.kcal ?? null;
  const show = (delta: number) =>
    setParams(periodSearch(shiftPeriod(month, delta), today, false));

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <h1 className="font-head text-3xl font-extrabold tracking-tight">Historique</h1>
      <PeriodNav
        label={monthTitle(month.start)}
        previousLabel="Mois précédent"
        nextLabel="Mois suivant"
        onPrevious={() => show(-1)}
        onNext={() => show(1)}
        nextDisabled={month.start >= monthOf(today).start}
      />
      {error ? (
        <LoadError
          title="Impossible de charger ton historique."
          message={userMessage(error)}
          onRetry={retry}
        />
      ) : (
        <>
          {!evaluations && (
            <p role="status" className="sr-only">
              Chargement de l’historique…
            </p>
          )}
          <section aria-label="Calendrier" className="rounded-card bg-card px-1.5 py-4 shadow-card">
            <MonthCalendar month={month} evaluations={evaluations} today={today} />
            <StatusLegend className="mt-3 px-2" />
          </section>
          <div className="grid grid-cols-3 gap-2.5">
            <StatTile
              label="Taux"
              value={rate === null ? '–' : formatNumber(rate * 100)}
              unit={rate === null ? undefined : '%'}
            />
            <StatTile
              label="Moy. kcal"
              value={averageKcal === null ? '–' : formatNumber(averageKcal)}
            />
            <StatTile
              label="Meilleure série"
              value={stats ? String(stats.bestStreak) : '–'}
              unit={stats ? 'j' : undefined}
            />
          </div>
          {stats?.loggedDays === 0 && (
            <p className="rounded-card bg-card p-4 text-sm text-mut shadow-card">
              Aucune journée terminée n’est saisie ce mois-ci. Ajoute tes repas avec le bouton + :
              le calendrier se colore jour après jour.
            </p>
          )}
        </>
      )}
    </main>
  );
}
```

Run: `npx vitest run src/features/history`
Expected: PASS.

- [ ] **Step 3: Brancher la route et le faux repository de l'app**

Dans `src/app/routes.tsx` :
1. ajouter `import { HistoryPage } from '../features/history/HistoryPage';` après l'import de `ForgotPasswordPage` ;
2. remplacer la route `/historique` (son `ComingSoonPage`) par :

```tsx
                <Route path="/historique" element={<HistoryPage />} />
```

Dans `src/app/App.test.tsx` :
1. remplacer `import type { Meal, MealInput } from '../domain/meals';` par `import { dayTotalsOf, type Meal, type MealInput } from '../domain/meals';` ;
2. dans le faux `getRepos`, après le bloc `meals: { … },`, ajouter :

```tsx
    summaries: {
      listBetween: (from: string, to: string) =>
        Promise.resolve(
          dayTotalsOf(mocks.meals.filter((m) => m.eatenOn >= from && m.eatenOn <= to)),
        ),
    },
```

Run: `npx vitest run src/app`
Expected: PASS (le test de la barre d'onglets trouve toujours le titre « Historique »).

- [ ] **Step 4: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/history src/app/routes.tsx src/app/App.test.tsx
git commit -m "feat(historique): écran Historique (calendrier, tuiles, mois dans l'adresse)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Bilan — carte de score et barres kcal

**Files:**
- Create: `src/features/report/ScoreCard.tsx`, `src/features/report/ScoreCard.test.tsx`, `src/features/report/KcalChart.tsx`, `src/features/report/KcalChart.test.tsx`

- [ ] **Step 1: Écrire les tests de la carte de score**

`src/features/report/ScoreCard.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PeriodStats } from '../../domain/stats';
import { ScoreCard } from './ScoreCard';

const STATS: PeriodStats = {
  loggedDays: 6,
  onTargetDays: 4,
  rate: 4 / 6,
  averages: null,
  averageGoal: null,
  realSplit: null,
  targetSplit: null,
  bestStreak: 2,
};

const card = () => screen.getByRole('region', { name: 'Jours dans l’objectif' });

describe('ScoreCard', () => {
  it('affiche le score, le taux et les séries', () => {
    render(<ScoreCard stats={STATS} streak={3} />);
    expect(card()).toHaveTextContent('4 sur 6 jours saisis');
    expect(card()).toHaveTextContent('67 % des jours terminés saisis');
    expect(card()).toHaveTextContent('Série en cours : 3 j');
    expect(card()).toHaveTextContent('Meilleure série : 2 j');
  });
  it('dit « 90 j et plus » quand la série remplit toute la fenêtre chargée', () => {
    render(<ScoreCard stats={STATS} streak={90} />);
    expect(card()).toHaveTextContent('Série en cours : 90 j et plus');
  });
  it('invite à saisir quand aucun jour terminé n’est saisi', () => {
    render(
      <ScoreCard stats={{ ...STATS, loggedDays: 0, onTargetDays: 0, rate: null, bestStreak: 0 }} streak={0} />,
    );
    expect(card()).toHaveTextContent('Aucune journée terminée n’est saisie sur cette période.');
    expect(card()).not.toHaveTextContent('jours saisis');
  });
});
```

Run: `npx vitest run src/features/report/ScoreCard.test.tsx`
Expected: FAIL.

- [ ] **Step 2: Écrire `ScoreCard.tsx`**

`src/features/report/ScoreCard.tsx` :

```tsx
import { Flame } from 'lucide-react';
import { useId } from 'react';
import { STREAK_WINDOW_DAYS, type PeriodStats } from '../../domain/stats';
import { formatNumber } from '../../ui/format';

/** « 3 j », ou « 90 j et plus » quand la série remplit toute la fenêtre chargée. */
function streakText(days: number): string {
  return days >= STREAK_WINDOW_DAYS ? `${STREAK_WINDOW_DAYS} j et plus` : `${days} j`;
}

interface ScoreCardProps {
  stats: PeriodStats;
  /** Série en cours, comptée jusqu'à hier quelle que soit la période affichée. */
  streak: number;
}

const PILL = 'inline-flex items-center gap-1.5 rounded-full bg-white/40 px-3 py-1.5';

/**
 * Jours dans l'objectif sur les jours terminés saisis de la période (spec §5.8), série en cours
 * et meilleure série. Fond émeraude du bouton principal, texte foncé (contraste ≥ 5,6:1).
 */
export function ScoreCard({ stats, streak }: ScoreCardProps) {
  const titleId = useId();
  const { onTargetDays, loggedDays, rate, bestStreak } = stats;
  return (
    <section
      aria-labelledby={titleId}
      className="rounded-card bg-linear-to-br from-cta-from to-cta-to p-5 text-on-cta shadow-card"
    >
      <h2 id={titleId} className="text-sm font-bold">
        Jours dans l’objectif
      </h2>
      {rate !== null ? (
        <>
          <p className="mt-1 flex items-end gap-2 font-head font-bold tabular-nums">
            <span aria-hidden className="text-5xl leading-none">
              {onTargetDays}
            </span>
            <span aria-hidden className="pb-1 text-2xl">
              {`/ ${loggedDays}`}
            </span>
            <span className="sr-only">{`${onTargetDays} sur ${loggedDays} jours saisis`}</span>
          </p>
          <p className="mt-1 text-sm font-semibold">
            {`${formatNumber(rate * 100)} % des jours terminés saisis`}
          </p>
        </>
      ) : (
        <p className="mt-2 text-sm font-semibold">
          Aucune journée terminée n’est saisie sur cette période. Ajoute tes repas : ton score se
          remplit jour après jour.
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2 text-sm font-bold">
        <span className={PILL}>
          <Flame aria-hidden className="size-4" />
          {`Série en cours : ${streakText(streak)}`}
        </span>
        <span className={PILL}>{`Meilleure série : ${bestStreak} j`}</span>
      </div>
    </section>
  );
}
```

Run: `npx vitest run src/features/report/ScoreCard.test.tsx`
Expected: PASS.

- [ ] **Step 3: Écrire les tests des barres kcal**

`src/features/report/KcalChart.test.tsx` :

```tsx
import { render, screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Goal } from '../../domain/goals';
import { daysOf, monthOf, weekOf } from '../../domain/period';
import { kcalBars } from '../../domain/report';
import { evaluateDays, type DaySummary } from '../../domain/stats';
import { GOAL, GOAL_VALUES, TODAY } from '../../test/fixtures';
import { KcalChart } from './KcalChart';

const summary = (day: string, kcal: number): DaySummary => ({
  day,
  totals: { ...GOAL_VALUES, kcal },
  entriesCount: 2,
  goal: GOAL_VALUES,
});
// Semaine du 7 au 13 décembre, au 9 : lundi dans la cible, mardi écart, mercredi en cours.
const WEEK_SUMMARIES = [
  summary('2026-12-07', 1650),
  summary('2026-12-08', 2050),
  summary('2026-12-09', 900),
];
const WEEK_BARS = kcalBars(evaluateDays(daysOf(weekOf(TODAY)), WEEK_SUMMARIES, TODAY), [GOAL]);
const CEILING = 2300; // 2 050 + 10 %, à la centaine supérieure

const height = (element: Element | null) => parseFloat((element as HTMLElement | null)?.style.height ?? '');
const bottom = (element: Element | null) => parseFloat((element as HTMLElement | null)?.style.bottom ?? '');

describe('KcalChart', () => {
  it('dessine une barre par jour saisi, à l’échelle et colorée par statut', () => {
    const { container } = render(<KcalChart bars={WEEK_BARS} kind="week" today={TODAY} average={1850} />);
    expect(container.querySelectorAll('[data-bar]')).toHaveLength(3);
    const monday = container.querySelector('[data-bar="2026-12-07"]');
    expect(height(monday)).toBeCloseTo((1650 / CEILING) * 100);
    expect(monday).toHaveClass('bg-status-ok');
    expect(container.querySelector('[data-bar="2026-12-08"]')).toHaveClass('bg-status-bad');
    expect(container.querySelector('[data-bar="2026-12-09"]')).toHaveClass('opacity-50');
  });
  it('repère l’objectif de chaque jour, même vide ou à venir', () => {
    const { container } = render(<KcalChart bars={WEEK_BARS} kind="week" today={TODAY} average={1850} />);
    const goals = container.querySelectorAll('[data-goal]');
    expect(goals).toHaveLength(7);
    expect(bottom(goals[6])).toBeCloseTo((1650 / CEILING) * 100);
    expect(screen.getByText(/^Pointillés : objectif 1\s650 kcal$/)).toBeInTheDocument();
  });
  it('signale un changement d’objectif dans la période', () => {
    const goals: Goal[] = [GOAL, { effectiveFrom: '2026-12-10', values: { ...GOAL_VALUES, kcal: 1800 } }];
    const bars = kcalBars(evaluateDays(daysOf(weekOf(TODAY)), WEEK_SUMMARIES, TODAY), goals);
    render(<KcalChart bars={bars} kind="week" today={TODAY} average={1850} />);
    expect(screen.getByText(/^Pointillés : objectif de 1\s650 à 1\s800 kcal$/)).toBeInTheDocument();
  });
  it('donne les valeurs en texte pour les lecteurs d’écran', () => {
    render(<KcalChart bars={WEEK_BARS} kind="week" today={TODAY} average={1850} />);
    const table = screen.getByRole('table', { name: 'Calories par jour' });
    const rows = within(table).getAllByRole('row');
    expect(rows).toHaveLength(4); // en-tête + 7, 8 et 9 décembre (jours à venir omis)
    expect(rows[1]).toHaveTextContent(/Lundi 7 décembre\s*1\s650 kcal\s*1\s650 kcal\s*Dans la cible/);
    expect(rows[3]).toHaveTextContent(/900 kcal.*Écart, en cours/);
    expect(screen.getByText(/^moy\.\s*1\s850\s*kcal$/)).toBeInTheDocument();
  });
  it('n’étiquette que quelques jours sur un mois', () => {
    const month = monthOf(TODAY);
    const bars = kcalBars(evaluateDays(daysOf(month), WEEK_SUMMARIES, TODAY), [GOAL]);
    render(<KcalChart bars={bars} kind="month" today={TODAY} average={null} />);
    expect(screen.getByText('15')).toBeInTheDocument();
    expect(screen.queryByText('16')).toBeNull();
    expect(screen.getByText(/^moy\.\s*–\s*kcal$/)).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/features/report/KcalChart.test.tsx`
Expected: FAIL.

- [ ] **Step 4: Écrire `KcalChart.tsx`**

`src/features/report/KcalChart.tsx` :

```tsx
import { useId } from 'react';
import type { IsoDate, PeriodKind } from '../../domain/period';
import { chartCeiling, kcalGoalRange, type KcalBar } from '../../domain/report';
import { formatNumber } from '../../ui/format';
import { STATUS_STYLE } from '../../ui/status';
import { StatusLegend } from '../../ui/StatusLegend';
import { StatusMarker } from '../../ui/StatusMarker';
import { dayOfMonth, longDate, weekdayInitial } from '../shared/dayLabels';

const MONTH_TICKS = new Set(['1', '8', '15', '22', '29']);

function axisLabel(day: IsoDate, kind: PeriodKind): string {
  if (kind === 'week') return weekdayInitial(day);
  const n = dayOfMonth(day);
  return MONTH_TICKS.has(n) ? n : '';
}

function goalText({ min, max }: { min: number; max: number }): string {
  return min === max
    ? `${formatNumber(min)} kcal`
    : `de ${formatNumber(min)} à ${formatNumber(max)} kcal`;
}

interface KcalChartProps {
  bars: readonly KcalBar[];
  kind: PeriodKind;
  today: IsoDate;
  /** Moyenne des jours terminés saisis, `null` s'il n'y en a pas. */
  average: number | null;
}

/**
 * Calories par jour, colorées par statut, avec l'objectif du jour en pointillés (la ligne suit un
 * changement d'objectif). Le dessin est décoratif : les valeurs sont dans un tableau lu par les
 * lecteurs d'écran (spec §7).
 */
export function KcalChart({ bars, kind, today, average }: KcalChartProps) {
  const titleId = useId();
  const ceiling = chartCeiling(bars);
  const range = kcalGoalRange(bars);
  const percent = (value: number) => `${(value / ceiling) * 100}%`;

  return (
    <section aria-labelledby={titleId} className="rounded-card bg-card p-4 shadow-card">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={titleId} className="font-head text-lg font-bold">
          Calories
        </h2>
        <p className="text-sm font-semibold text-mut">
          moy.{' '}
          <span className="font-head font-bold text-ink tabular-nums">
            {average === null ? '–' : formatNumber(average)}
          </span>{' '}
          kcal
        </p>
      </div>
      <div aria-hidden className="mt-3 flex h-36 items-end gap-0.5">
        {bars.map((bar) => (
          <div key={bar.day} className="relative h-full flex-1">
            {bar.kcal !== null && (
              <div
                data-bar={bar.day}
                className={`absolute inset-x-0 bottom-0 rounded-t-md ${STATUS_STYLE[bar.status].dot} ${bar.inProgress ? 'opacity-50' : ''}`}
                style={{ height: percent(bar.kcal) }}
              />
            )}
            {bar.goal !== null && (
              <div
                data-goal={bar.day}
                className="absolute inset-x-0 border-t-2 border-dashed border-mut"
                style={{ bottom: percent(bar.goal) }}
              />
            )}
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1.5 flex gap-0.5">
        {bars.map((bar) => (
          <div key={bar.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            <span className="flex h-1.5 items-center">
              {bar.kcal !== null && <StatusMarker status={bar.status} />}
            </span>
            <span className="text-[11px] font-bold whitespace-nowrap text-mut">
              {axisLabel(bar.day, kind)}
            </span>
          </div>
        ))}
      </div>
      {range && (
        <p className="mt-3 text-xs font-semibold text-mut">{`Pointillés : objectif ${goalText(range)}`}</p>
      )}
      <StatusLegend statuses={['on_target', 'close', 'off_target']} className="mt-2" />
      <table className="sr-only">
        <caption>Calories par jour</caption>
        <thead>
          <tr>
            <th scope="col">Jour</th>
            <th scope="col">Calories</th>
            <th scope="col">Objectif</th>
            <th scope="col">Statut</th>
          </tr>
        </thead>
        <tbody>
          {bars
            .filter((bar) => !bar.future)
            .map((bar) => (
              <tr key={bar.day}>
                <th scope="row">{longDate(bar.day, today)}</th>
                <td>{bar.kcal === null ? '–' : `${formatNumber(bar.kcal)} kcal`}</td>
                <td>{bar.goal === null ? '–' : `${formatNumber(bar.goal)} kcal`}</td>
                <td>{`${STATUS_STYLE[bar.status].label}${bar.inProgress ? ', en cours' : ''}`}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </section>
  );
}
```

Run: `npx vitest run src/features/report/KcalChart.test.tsx`
Expected: PASS.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/report
git commit -m "feat(bilan): carte de score et barres kcal par jour" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Bilan — moyennes vs objectif et répartition de l'énergie

Point reporté du plan 1 : ne jamais afficher « / 0 g » pour un supplément sans objectif.

**Files:**
- Create: `src/features/report/MacroAverages.tsx`, `src/features/report/MacroAverages.test.tsx`, `src/features/report/EnergySplitCard.tsx`, `src/features/report/EnergySplitCard.test.tsx`

- [ ] **Step 1: Écrire les tests des moyennes**

`src/features/report/MacroAverages.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { Nutrients } from '../../domain/nutrients';
import { GOAL_VALUES } from '../../test/fixtures';
import { MacroAverages } from './MacroAverages';

const AVERAGES: Nutrients = {
  kcal: 1600,
  protein: 94,
  fat: 58,
  carbs: 171,
  fiber: 22.4,
  sugars: 0,
  salt: 0,
  sat_fat: 0,
};
// Moyenne d'objectifs sans suppléments : averageNutrients les laisse à null.
const GOAL: Nutrients = { ...GOAL_VALUES, fiber: null, sugars: null, salt: null, sat_fat: null };

const fillWidths = (container: HTMLElement) =>
  [...container.querySelectorAll<HTMLElement>('[data-fill]')].map((el) => parseFloat(el.style.width));

describe('MacroAverages', () => {
  it('compare chaque macro à son objectif, en texte et en barre (objectif aux 4/5)', () => {
    const { container } = render(<MacroAverages averages={AVERAGES} goal={GOAL} extras={[]} />);
    expect(screen.getByText('Protéines : 94 g en moyenne, objectif 100 g')).toBeInTheDocument();
    expect(screen.getByText('Lipides : 58 g en moyenne, objectif 55 g')).toBeInTheDocument();
    expect(screen.getByText('Glucides : 171 g en moyenne, objectif 180 g')).toBeInTheDocument();
    const widths = fillWidths(container);
    expect(widths).toHaveLength(3);
    expect(widths[0]).toBeCloseTo(75.2);
    expect(widths[1]).toBeCloseTo((58 / 55) * 80);
  });
  it('ajoute les suppléments activés, sans barre ni « / 0 g » s’ils n’ont pas d’objectif', () => {
    const { container } = render(<MacroAverages averages={AVERAGES} goal={GOAL} extras={['fiber']} />);
    expect(screen.getByText('Fibres : 22,4 g en moyenne, sans objectif')).toBeInTheDocument();
    expect(screen.queryByText(/\/ 0 g/)).toBeNull();
    expect(fillWidths(container)).toHaveLength(3);
  });
  it('invite à saisir sans moyenne', () => {
    render(<MacroAverages averages={null} goal={null} extras={[]} />);
    expect(
      screen.getByText('Les moyennes apparaissent dès le premier jour terminé saisi.'),
    ).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/features/report/MacroAverages.test.tsx`
Expected: FAIL.

- [ ] **Step 2: Écrire `MacroAverages.tsx`**

`src/features/report/MacroAverages.tsx` :

```tsx
import { useId } from 'react';
import {
  NUTRIENT_LABELS,
  type ExtraNutrient,
  type NutrientKey,
  type Nutrients,
} from '../../domain/nutrients';
import { formatNutrient } from '../../ui/format';
import { nutrientColor } from '../../ui/nutrientColors';

const MACROS = ['protein', 'fat', 'carbs'] as const;
/** Repère d'objectif aux 4/5 de la barre : un dépassement reste visible jusqu'à 125 %. */
const GOAL_AT = 0.8;

interface MacroAveragesProps {
  averages: Nutrients | null;
  /** Moyenne des objectifs des mêmes jours ; un supplément sans objectif vaut `null`. */
  goal: Nutrients | null;
  /** Suppléments activés dans le profil. */
  extras: readonly ExtraNutrient[];
}

/** Moyennes des macros (et des suppléments activés) face à l'objectif : barre et repère. */
export function MacroAverages({ averages, goal, extras }: MacroAveragesProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="rounded-card bg-card p-4 shadow-card">
      <h2 id={titleId} className="font-head text-lg font-bold">
        Moyennes vs objectif
      </h2>
      {averages ? (
        <ul className="flex flex-col">
          {[...MACROS, ...extras].map((key) => (
            <MacroRow
              key={key}
              nutrient={key}
              value={averages[key] ?? null}
              goal={goal?.[key] ?? null}
            />
          ))}
        </ul>
      ) : (
        <p className="mt-2 text-sm text-mut">
          Les moyennes apparaissent dès le premier jour terminé saisi.
        </p>
      )}
    </section>
  );
}

interface MacroRowProps {
  nutrient: NutrientKey;
  value: number | null;
  goal: number | null;
}

function MacroRow({ nutrient, value, goal }: MacroRowProps) {
  const { from, to } = nutrientColor(nutrient);
  const label = NUTRIENT_LABELS[nutrient];
  const spokenGoal = goal === null ? 'sans objectif' : `objectif ${formatNutrient(nutrient, goal)} g`;
  const width = goal !== null && goal > 0 && value !== null ? Math.min((value / goal) * GOAL_AT, 1) : 0;
  return (
    <li className="mt-3">
      <p className="sr-only">{`${label} : ${formatNutrient(nutrient, value)} g en moyenne, ${spokenGoal}`}</p>
      <div aria-hidden className="flex justify-between gap-2 text-sm font-semibold">
        <span>{label}</span>
        <span>
          <span className="font-head font-bold tabular-nums">{formatNutrient(nutrient, value)}</span>
          <span className="text-mut">
            {goal === null ? ' g · sans objectif' : ` / ${formatNutrient(nutrient, goal)} g`}
          </span>
        </span>
      </div>
      {goal !== null && (
        <div aria-hidden className="relative mt-1.5 h-2.5 rounded-full bg-track">
          <div
            data-fill
            className="h-full rounded-full"
            style={{ width: `${width * 100}%`, background: `linear-gradient(90deg, ${from}, ${to})` }}
          />
          <div
            className="absolute -top-1 h-4.5 w-[3px] rounded-sm bg-ink"
            style={{ left: `${GOAL_AT * 100}%` }}
          />
        </div>
      )}
    </li>
  );
}
```

Run: `npx vitest run src/features/report/MacroAverages.test.tsx`
Expected: PASS.

- [ ] **Step 3: Écrire les tests de la répartition**

`src/features/report/EnergySplitCard.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { EnergySplitCard } from './EnergySplitCard';

describe('EnergySplitCard', () => {
  it('compare la répartition réelle à la cible, en texte et en segments', () => {
    const { container } = render(
      <EnergySplitCard
        real={{ protein: 24, fat: 31, carbs: 45 }}
        target={{ protein: 25, fat: 31, carbs: 44 }}
      />,
    );
    expect(
      screen.getByText('Réel : Protéines 24 % · Lipides 31 % · Glucides 45 %'),
    ).toBeInTheDocument();
    expect(
      screen.getByText('Cible : Protéines 25 % · Lipides 31 % · Glucides 44 %'),
    ).toBeInTheDocument();
    const protein = container.querySelectorAll<HTMLElement>('[data-segment="protein"]');
    expect([...protein].map((el) => el.style.width)).toEqual(['24%', '25%']);
  });
  it('invite à saisir sans répartition', () => {
    render(<EnergySplitCard real={null} target={null} />);
    expect(
      screen.getByText('La répartition apparaît dès le premier jour terminé saisi.'),
    ).toBeInTheDocument();
  });
});
```

Run: `npx vitest run src/features/report/EnergySplitCard.test.tsx`
Expected: FAIL.

- [ ] **Step 4: Écrire `EnergySplitCard.tsx`**

`src/features/report/EnergySplitCard.tsx` :

```tsx
import { useId } from 'react';
import { NUTRIENT_LABELS } from '../../domain/nutrients';
import type { EnergySplit } from '../../domain/stats';
import { nutrientColor } from '../../ui/nutrientColors';

const MACROS = ['protein', 'fat', 'carbs'] as const;

interface EnergySplitCardProps {
  real: EnergySplit | null;
  target: EnergySplit | null;
}

/** Part de l'énergie apportée par P, L et G (4 / 9 / 4 kcal par gramme), réelle et cible. */
export function EnergySplitCard({ real, target }: EnergySplitCardProps) {
  const titleId = useId();
  return (
    <section aria-labelledby={titleId} className="rounded-card bg-card p-4 shadow-card">
      <h2 id={titleId} className="font-head text-lg font-bold">
        Répartition de l’énergie
      </h2>
      <p className="mt-0.5 text-xs font-semibold text-mut">
        Part des kcal apportée par chaque macro (4, 9 et 4 kcal par gramme).
      </p>
      {real ? (
        <div className="mt-3 flex flex-col gap-3">
          <SplitRow label="Réel" split={real} />
          {target && <SplitRow label="Cible" split={target} />}
        </div>
      ) : (
        <p className="mt-2 text-sm text-mut">
          La répartition apparaît dès le premier jour terminé saisi.
        </p>
      )}
    </section>
  );
}

function SplitRow({ label, split }: { label: string; split: EnergySplit }) {
  return (
    <div>
      <div aria-hidden className="flex h-3 gap-0.5 overflow-hidden rounded-full">
        {MACROS.map((key) => {
          const { from, to } = nutrientColor(key);
          return (
            <div
              key={key}
              data-segment={key}
              style={{ width: `${split[key]}%`, background: `linear-gradient(90deg, ${from}, ${to})` }}
            />
          );
        })}
      </div>
      <p className="mt-1.5 text-sm">
        {`${label} : ${MACROS.map((key) => `${NUTRIENT_LABELS[key]} ${split[key]} %`).join(' · ')}`}
      </p>
    </div>
  );
}
```

Run: `npx vitest run src/features/report`
Expected: PASS.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add src/features/report
git commit -m "feat(bilan): moyennes vs objectif et répartition de l'énergie" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: Bilan — écran `/bilan`, routes et parcours complets

**Files:**
- Create: `src/features/report/ReportPage.tsx`, `src/features/report/ReportPage.test.tsx`
- Modify: `src/app/routes.tsx`, `src/app/App.test.tsx`
- Delete: `src/features/placeholder/ComingSoonPage.tsx`

- [ ] **Step 1: Écrire les tests de l'écran**

`src/features/report/ReportPage.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { DayTotals } from '../../domain/stats';
import { GOAL, GOAL_VALUES } from '../../test/fixtures';
import { ReportPage } from './ReportPage';

type Summaries = { data?: DayTotals[]; isError?: boolean; error?: unknown; refetch?: () => void };

const STREAK_FROM = '2026-09-10'; // 90 jours avant le 9 décembre
const mocks = vi.hoisted(() => ({
  period: {} as Summaries,
  streak: {} as Summaries,
  range: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useDaySummaries: (from: string, to: string) => {
    mocks.range(from, to);
    return from === '2026-09-10' ? mocks.streak : mocks.period;
  },
  useGoals: () => ({ data: [GOAL] }),
  useProfile: () => ({
    data: { tolerances: { kcalPct: 10, macroPct: 15 }, extraNutrients: [] },
    isPending: false,
  }),
}));

const totals = (day: string, kcal: number): DayTotals => ({
  day,
  totals: { ...GOAL_VALUES, kcal },
  entriesCount: 2,
});

function Where() {
  const { pathname, search } = useLocation();
  return <p data-testid="where">{pathname + search}</p>;
}

function renderAt(path = '/bilan') {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/bilan" element={<ReportPage />} />
      </Routes>
      <Where />
    </MemoryRouter>,
  );
}

const where = () => screen.getByTestId('where').textContent;
const periodTitle = (name: string) => screen.getByRole('heading', { level: 2, name });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  // Semaine en cours : lundi et mardi dans la cible ; mercredi (aujourd'hui) en cours.
  mocks.period = {
    data: [totals('2026-12-07', 1650), totals('2026-12-08', 1650), totals('2026-12-09', 900)],
    isError: false,
    refetch: vi.fn(),
  };
  // Série : 6, 7 et 8 décembre dans la cible, rien le 5.
  mocks.streak = {
    data: [totals('2026-12-06', 1650), totals('2026-12-07', 1650), totals('2026-12-08', 1650)],
    isError: false,
    refetch: vi.fn(),
  };
  mocks.range.mockClear();
});
afterEach(() => vi.useRealTimers());

describe('ReportPage', () => {
  it('affiche la semaine en cours : score, série, calories, moyennes et répartition', () => {
    renderAt();
    expect(screen.getByRole('heading', { level: 1, name: 'Bilan' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Semaine' })).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tabpanel', { name: 'Semaine' })).toBeInTheDocument();
    expect(periodTitle('7 – 13 déc.')).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-12-07', '2026-12-13');
    expect(mocks.range).toHaveBeenCalledWith(STREAK_FROM, '2026-12-08');
    const score = screen.getByRole('region', { name: 'Jours dans l’objectif' });
    expect(score).toHaveTextContent('2 sur 2 jours saisis');
    expect(score).toHaveTextContent('Série en cours : 3 j');
    expect(score).toHaveTextContent('Meilleure série : 2 j');
    expect(screen.getByRole('region', { name: 'Calories' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Moyennes vs objectif' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Répartition de l’énergie' })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semaine suivante' })).toBeDisabled();
  });
  it('passe au mois puis revient à la semaine, en gardant la vue dans l’adresse', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('tab', { name: 'Mois' }));
    expect(where()).toBe('/bilan?vue=mois');
    expect(periodTitle('Décembre 2026')).toBeInTheDocument();
    expect(mocks.range).toHaveBeenCalledWith('2026-12-01', '2026-12-31');
    await userEvent.click(screen.getByRole('tab', { name: 'Semaine' }));
    expect(where()).toBe('/bilan?vue=semaine');
  });
  it('navigue vers la semaine précédente', async () => {
    renderAt();
    await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
    expect(where()).toBe('/bilan?vue=semaine&du=2026-11-30');
    expect(periodTitle('30 nov. – 6 déc.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Semaine suivante' })).toBeEnabled();
  });
  it('passer d’un mois passé à la semaine garde le dernier jour de ce mois', async () => {
    renderAt('/bilan?vue=mois&du=2026-10-01');
    expect(periodTitle('Octobre 2026')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('tab', { name: 'Semaine' }));
    expect(where()).toBe('/bilan?vue=semaine&du=2026-10-26');
    expect(periodTitle('26 oct. – 1 nov.')).toBeInTheDocument();
  });
  it('affiche l’erreur et relance la lecture', async () => {
    const refetch = vi.fn();
    mocks.period = { data: undefined, isError: true, error: new Error('x'), refetch };
    renderAt();
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger ton bilan.');
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
  it('annonce le chargement', () => {
    mocks.period = { data: undefined, isError: false };
    renderAt();
    expect(screen.getByRole('status')).toHaveTextContent('Chargement du bilan…');
  });
});
```

Run: `npx vitest run src/features/report/ReportPage.test.tsx`
Expected: FAIL (`Failed to resolve import "./ReportPage"`).

- [ ] **Step 2: Écrire `ReportPage.tsx`**

`src/features/report/ReportPage.tsx` :

```tsx
import { useSearchParams } from 'react-router';
import { userMessage } from '../../data/errors';
import { useProfile } from '../../data/queries';
import { daysOf, periodOf, shiftPeriod, type Period, type PeriodKind } from '../../domain/period';
import { kcalBars } from '../../domain/report';
import { currentStreak, streakWindow, summarizePeriod } from '../../domain/stats';
import { LoadError } from '../../ui/LoadError';
import { PeriodNav } from '../../ui/PeriodNav';
import { panelId, Segmented, tabId } from '../../ui/Segmented';
import { periodLabel } from '../shared/dayLabels';
import { periodSearch, readPeriod } from '../shared/periodParams';
import { useDayEvaluations } from '../shared/useDayEvaluations';
import { useToday } from '../shared/useToday';
import { EnergySplitCard } from './EnergySplitCard';
import { KcalChart } from './KcalChart';
import { MacroAverages } from './MacroAverages';
import { ScoreCard } from './ScoreCard';

const KINDS: readonly { value: PeriodKind; label: string }[] = [
  { value: 'week', label: 'Semaine' },
  { value: 'month', label: 'Mois' },
];

const NAV_LABELS: Record<PeriodKind, { previous: string; next: string }> = {
  week: { previous: 'Semaine précédente', next: 'Semaine suivante' },
  month: { previous: 'Mois précédent', next: 'Mois suivant' },
};

function ReportSkeleton() {
  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Chargement du bilan…</span>
      <div className="h-40 animate-pulse rounded-card bg-card motion-reduce:animate-none" />
      <div className="h-56 animate-pulse rounded-card bg-card motion-reduce:animate-none" />
      <div className="h-44 animate-pulse rounded-card bg-card motion-reduce:animate-none" />
    </div>
  );
}

/** `/bilan` : Semaine ou Mois (`?vue=mois&du=…`), score, série, calories, moyennes, répartition. */
export function ReportPage() {
  const today = useToday();
  const [params, setParams] = useSearchParams();
  const period = readPeriod(params, today);
  const periodData = useDayEvaluations(daysOf(period), today);
  const streakData = useDayEvaluations(streakWindow(today), today);
  const extras = useProfile().data?.extraNutrients ?? [];

  const show = (next: Period) => setParams(periodSearch(next, today));
  // Changer de vue garde le jour le plus récent de la période affichée.
  const switchKind = (kind: PeriodKind) =>
    show(periodOf(kind, period.end < today ? period.end : today));

  const evaluations = periodData.evaluations;
  const stats = evaluations ? summarizePeriod(evaluations) : null;
  const bars = evaluations ? kcalBars(evaluations, periodData.goals) : null;
  const streak = streakData.evaluations ? currentStreak(streakData.evaluations, today) : null;
  const error = periodData.error ?? streakData.error;
  const nav = NAV_LABELS[period.kind];

  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <h1 className="font-head text-3xl font-extrabold tracking-tight">Bilan</h1>
      <Segmented
        label="Période du bilan"
        idPrefix="bilan"
        options={KINDS}
        value={period.kind}
        onChange={switchKind}
      />
      <div
        role="tabpanel"
        id={panelId('bilan', period.kind)}
        aria-labelledby={tabId('bilan', period.kind)}
        className="flex flex-col gap-4"
      >
        <PeriodNav
          label={periodLabel(period, today)}
          previousLabel={nav.previous}
          nextLabel={nav.next}
          onPrevious={() => show(shiftPeriod(period, -1))}
          onNext={() => show(shiftPeriod(period, 1))}
          nextDisabled={period.start >= periodOf(period.kind, today).start}
        />
        {error != null ? (
          <LoadError
            title="Impossible de charger ton bilan."
            message={userMessage(error)}
            onRetry={() => {
              periodData.retry();
              streakData.retry();
            }}
          />
        ) : stats && bars && streak !== null ? (
          <>
            <ScoreCard stats={stats} streak={streak} />
            <KcalChart
              bars={bars}
              kind={period.kind}
              today={today}
              average={stats.averages?.kcal ?? null}
            />
            <MacroAverages averages={stats.averages} goal={stats.averageGoal} extras={extras} />
            <EnergySplitCard real={stats.realSplit} target={stats.targetSplit} />
          </>
        ) : (
          <ReportSkeleton />
        )}
      </div>
    </main>
  );
}
```

Run: `npx vitest run src/features/report/ReportPage.test.tsx`
Expected: PASS.

- [ ] **Step 3: Route, suppression de la page d'attente**

Dans `src/app/routes.tsx` :
1. supprimer `import { ComingSoonPage } from '../features/placeholder/ComingSoonPage';` ;
2. ajouter `import { ReportPage } from '../features/report/ReportPage';` après l'import de `PrivacyPage` ;
3. remplacer la route `/bilan` (son `ComingSoonPage`) par :

```tsx
                <Route path="/bilan" element={<ReportPage />} />
```

```bash
git rm src/features/placeholder/ComingSoonPage.tsx
```

Run: `grep -rn "ComingSoonPage\|placeholder" src`
Expected: aucune ligne.

- [ ] **Step 4: Écrire les parcours complets dans `App.test.tsx`**

Dans `src/app/App.test.tsx`, ajouter dans `describe('App', …)` :

```tsx
  it('l’historique colore un jour saisi et l’ouvre dans l’écran Jour', async () => {
    signedInWithGoal();
    mocks.meals = [
      meal('m1', 'breakfast', [OATS_60G], {
        eatenOn: '2026-12-08',
        createdAt: '2026-12-08T07:00:00Z',
      }),
    ];
    window.location.hash = '#/historique';
    render(<App />);
    await userEvent.click(await screen.findByRole('link', { name: 'Mardi 8 décembre, Écart' }));
    expect(await screen.findByRole('heading', { level: 1, name: 'Hier' })).toBeInTheDocument();
  });
  it('un repas ajouté depuis l’historique colore le jour en cours (résumés relus)', async () => {
    signedInWithGoal();
    window.location.hash = '#/historique';
    render(<App />);
    await screen.findByRole('link', { name: 'Mercredi 9 décembre, Rien saisi, en cours' });
    await userEvent.click(screen.getByRole('button', { name: 'Ajouter un repas' }));
    const sheet = await screen.findByRole('dialog', { name: 'Ajouter' });
    await userEvent.type(
      within(sheet).getByRole('searchbox', { name: 'Rechercher un aliment' }),
      'flocons',
    );
    await userEvent.click(within(sheet).getByRole('button', { name: /^Ajouter Flocons d’avoine/ }));
    await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    expect(
      await screen.findByRole('link', { name: 'Mercredi 9 décembre, Écart, en cours' }),
    ).toBeInTheDocument();
  });
  it('le bilan s’ouvre sur la semaine en cours et passe au mois (critère 13.5)', async () => {
    signedInWithGoal();
    mocks.meals = [
      meal('m1', 'breakfast', [OATS_60G], {
        eatenOn: '2026-12-08',
        createdAt: '2026-12-08T07:00:00Z',
      }),
      meal('m2', 'breakfast', [OATS_60G]),
    ];
    window.location.hash = '#/bilan';
    render(<App />);
    expect(await screen.findByRole('heading', { level: 2, name: '7 – 13 déc.' })).toBeInTheDocument();
    // Le jour en cours (9 décembre) est exclu du score : seul le 8 compte.
    expect(
      await screen.findByRole('region', { name: 'Jours dans l’objectif' }),
    ).toHaveTextContent('0 sur 1 jours saisis');
    await userEvent.click(screen.getByRole('tab', { name: 'Mois' }));
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Décembre 2026' }),
    ).toBeInTheDocument();
    expect(window.location.hash).toBe('#/bilan?vue=mois');
  });
```

Run: `npx vitest run src/app`
Expected: PASS.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add -A src/features/report src/features/placeholder src/app/routes.tsx src/app/App.test.tsx
git commit -m "feat(bilan): écran Bilan semaine / mois, onglets Historique et Bilan branchés" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Vérification finale, documentation et test réel

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md`, `docs/superpowers/specs/2026-12-08-nutrisuivi-design.md`

- [ ] **Step 1: Contrôles complets**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run test:coverage`
Expected: tout est vert ; 100 % de couverture sur `src/domain/`.

Run: `grep -rEo "sb_secret_[A-Za-z0-9_-]{10,}|service_role" dist || echo "aucune clé secrète dans le build"`
Expected: `aucune clé secrète dans le build`.

Pas de `npm run verify:rls` : la base ne change pas, et `daily_summaries` y est déjà contrôlée (A voit son jour, B ne voit rien de A, refus sans connexion).

- [ ] **Step 2: Vérification visuelle (contrôleur, avec le propriétaire)**

Démarrer l'aperçu avec la configuration de `.claude/launch.json` (`npm run dev`, port 5173). Claude ne saisit pas de mot de passe : le propriétaire se connecte lui-même dans le panneau d'aperçu. Le contrôleur vérifie ensuite, à 375 px, en clair puis en sombre :
- Historique : 7 colonnes de 44 px sans débordement horizontal, couleurs et formes des statuts, anneau du jour en cours, jours à venir grisés, légende, tuiles, navigation entre mois ;
- Bilan : sélecteur Semaine / Mois, carte de score lisible (texte foncé sur émeraude), barres et pointillés d'objectif sur une semaine puis sur un mois de 31 jours, repères sous les barres, moyennes avec leur repère, répartition ;
- aucun texte coupé, focus visible au clavier, retour arrière du navigateur depuis un jour ouvert dans le calendrier (le mois est conservé) ;
- console du navigateur sans erreur.

Corriger tout défaut avant de continuer (nouveau commit `fix(…)`).

- [ ] **Step 3: Documentation**

`README.md` :
- tableau des plans : ligne 4 → `✅ fait (tag `plan-4-historique-bilan`)`, ligne 5 → `⏭️ prochain : plan à écrire` (Prettier réaligne le tableau) ;
- paragraphe d'état : « Aujourd'hui, on peut s'inscrire (email confirmé via Brevo), se connecter, fixer ses objectifs, réinitialiser son mot de passe, **saisir ses repas** (aliments, saisie rapide, favoris), les modifier ou les supprimer, suivre sa journée et sa semaine sur l'écran Jour, **parcourir son historique** (calendrier mensuel coloré par statut) et **lire son bilan** de la semaine ou du mois (score, série, calories, moyennes, répartition P/L/G). Les réglages complets et l'export des données arrivent au plan 5. » ;
- organisation du code : `features/  écrans par fonctionnalité (auth, onboarding, goals, privacy, today, entry, history, report, settings) et modules partagés (shared)` ;
- documentation : ajouter `[plan 4](docs/superpowers/plans/2026-12-09-plan-4-historique-bilan.md)` aux plans exécutés ;
- « Continuer avec Claude Code », étape 3 : « Écris le plan 5 ».

`CLAUDE.md`, section « État » :
- « Plans 1 à 4 terminés, fusionnés dans `main` et tagués (`plan-1-fondations`, `plan-2-supabase-comptes`, `plan-3-saisie-jour`, `plan-4-historique-bilan`). »
- « **Prochaine étape : écrire le plan 5** (réglages et RGPD) avec `superpowers:writing-plans`, à partir du code réel et de la spec, en intégrant les points « Plan 5 » de la feuille de route. »

Feuille de route :
- état en tête : plans 1 à 4 terminés (tag `plan-4-historique-bilan`) ; prochaine étape : écrire le plan 5 ;
- tableau : plan 4 → lien `[plan détaillé](2026-12-09-plan-4-historique-bilan.md)`, état ✅ fait ; plan 5 → ⏭️ prochain ;
- marquer « ✅ traité au plan 4 » : les points « Plan 4 (Bilan) » du plan 1 (objectif des jours vides, fenêtre de la série, « / 0 g »), le point « Plan 4 » du plan 2 (`summariesRepo`, commentaire de `DaySummary`) et tous les points « Plan 4 » du plan 3, y compris l'option `groupBySlot` ;
- nouvelle section « Points reportés lors du plan 4 », avec au moins :
  - **À surveiller** : les résumés de l'Historique et du Bilan ne sont pas optimistes (une relecture après la dernière mutation de repas) ; la série en cours est plafonnée à « 90 j et plus » (`STREAK_WINDOW_DAYS`) ;
  - **Plan 5** : quand l'objectif change, l'Historique et le Bilan suivent sans relecture (objectif appliqué côté client) ; les tolérances modifiées dans les Réglages doivent invalider `['profile']` pour recolorer le calendrier ;
  - **Plan 6** : hors ligne, Historique et Bilan affichent les données en cache (`daily_summaries`) ; vérifier le message hors ligne sur ces écrans ;
  - ajouter tout écart constaté pendant l'exécution et les revues de ce plan.

Spec :
- §3, tableau « Stack », ligne « Graphiques » : `Anneaux en SVG maison ; barres du bilan en HTML/CSS maison, doublées d'un tableau de valeurs (pas de Recharts)` ;
- §3, « Organisation du code » : ajouter `shared/` à la liste de `features/` et `StatusMarker, StatusLegend, PeriodNav, LoadError` à la liste de `ui/`.

Run: `npx prettier --write . && npx prettier --check .`
Expected: vert.

```bash
git add README.md CLAUDE.md docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md docs/superpowers/specs/2026-12-08-nutrisuivi-design.md
git commit -m "docs: plan 4 terminé, points reportés et spec à jour" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 4: Test réel par le propriétaire**

Le propriétaire teste dans son navigateur (`npm run dev`) puis sur son iPhone :
1. Historique : le mois en cours se colore selon les jours saisis aux plans précédents ; le jour en cours porte l'anneau et dit « en cours » (lecteur d'écran ou inspection) ;
2. un tap sur un jour passé ouvre l'écran Jour à cette date ; le retour arrière revient au même mois ;
3. naviguer vers le mois précédent, puis revenir ; « Mois suivant » est indisponible sur le mois en cours ;
4. depuis l'onglet Historique, ajouter un repas avec « + » : le jour en cours change de couleur après l'enregistrement ;
5. Bilan, Semaine : score « n / N », série en cours, barres et pointillés d'objectif, moyennes P/L/G, répartition ; le jour en cours n'entre pas dans le score (critère 13.5) ;
6. Bilan, Mois : 28 à 31 barres lisibles à la largeur d'un iPhone ;
7. critère 13.4 : dans le tableau de bord Supabase (Table Editor, table `goals`), ajouter pour son compte un objectif daté d'aujourd'hui avec d'autres valeurs, puis recharger l'app : les jours passés gardent leur couleur, seul le jour en cours peut changer. Supprimer ensuite cette ligne si besoin (l'écran des objectifs arrive au plan 5) ;
8. mode sombre du système sur les deux écrans.

Les défauts trouvés sont corrigés (commits `fix(…)`), puis contrôles complets à nouveau.

- [ ] **Step 5: Tag et fusion (avec l'accord du propriétaire uniquement)**

Après l'accord explicite du propriétaire :

```bash
git tag plan-4-historique-bilan
git checkout main
git merge --no-ff feat/plan-4-historique-bilan -m "Merge branch 'feat/plan-4-historique-bilan': plan 4 historique et bilan"
```

Pas de push sans son accord.
