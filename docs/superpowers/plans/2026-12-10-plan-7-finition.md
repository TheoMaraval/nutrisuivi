# Plan 7 — Passe de finition : plan d'implémentation

> **Pour les agents :** sous-compétence requise : superpowers:subagent-driven-development (recommandée) ou superpowers:executing-plans, tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** régler les points de finition reportés des plans 4 à 6 : navigation et Bilan (décisions du propriétaire du 2026-12-10), contraste et accessibilité, finitions des Réglages, de Mes aliments, des favoris et de l'export, puis typographie française (espaces insécables) dans toute l'interface.

**Architecture :** aucun changement de base ni de dépendance. Les règles nouvelles sont tenues par des tests de garde qui lisent les sources (`import.meta.glob(…, { query: '?raw' })`) : chaque `<ul>` garde son rôle de liste, aucune espace normale entre un nombre et son unité ni à l'intérieur des guillemets, contraste des anneaux ≥ 3:1 en clair. Les écrans ne parlent toujours à Supabase que par `src/data/`.

**Stack :** React 19, TypeScript strict, React Router (hash), TanStack Query 5, React Hook Form + Zod 4, Vitest + Testing Library, Tailwind v4.

**Feuille de route :** points « Passe de finition », « À vérifier au test réel », « Polissage et accessibilité » et « Décisions du propriétaire » des plans 4, 5 et 6 de [`2026-12-08-nutrisuivi-roadmap.md`](2026-12-08-nutrisuivi-roadmap.md).

---

## Découpage et livraisons

| Partie | Tâches | Livrable |
|---|---|---|
| A — Navigation et Bilan | 1 à 4 | Retour arrière qui ne remonte plus les périodes, retour aux Réglages sans étape en trop, Semaine → Mois qui revient au mois d'origine, Bilan affiché même si la série échoue |
| B — Contraste et accessibilité | 5 à 8 | Anneaux lipides / glucides lisibles en clair, listes, tuiles, légendes et calendrier accessibles, annonces uniques |
| C — Réglages, aliments, favoris, export | 9 à 14 | Résumé d'objectif partagé et bien lu, formulaire d'objectifs prérempli à la date choisie, règles numériques unifiées, messages « enregistré » qui s'effacent, panneaux non fermables pendant un envoi, toasts d'archivage explicites, export CSV complet |
| D — Typographie et clôture | 15 et 16 | Espaces insécables partout, garde automatique, documentation, vérification à 375 px en clair et en sombre |

Chaque partie se termine par un point de contrôle : suite complète verte, `npm run build`, `npm run check:secrets`, revue.

## Décisions de conception

Décisions du propriétaire (2026-12-10), prises sur recommandation :

1. **Changer de période remplace l'entrée d'historique** (Historique, Bilan : mois, semaine, onglet Semaine / Mois). Le retour arrière ramène à l'écran précédent, pas au mois précédent.
2. **Le lien « Réglages » d'une sous-page n'empile pas d'étape.** Si l'on vient du sommaire (état de navigation `{ from: '/reglages' }`), le lien revient en arrière (`navigate(-1)`) ; sinon il remplace l'entrée (`replace`). Même règle pour Compte → Mot de passe (`{ from: '/reglages/compte' }`).
3. **Le Bilan s'affiche même si la série échoue.** Seule la pastille « Série en cours » dit « indisponible », avec un bouton « Réessayer la série ». Une erreur sur la période garde l'écran d'erreur complet.
4. **Semaine → Mois revient au mois d'origine.** Règle sans état : le mois où commence la semaine, sauf pour la semaine qui contient aujourd'hui (mois d'aujourd'hui). Mois → Semaine ne change pas (dernier jour du mois, ou aujourd'hui).
5. **Espaces insécables partout.** Espace fine insécable U+202F avant « % » et à l'intérieur des guillemets « » ; espace insécable U+00A0 entre un nombre et « g », « kcal », « j », « ml ». Caractères littéraux dans les sources (la règle ESLint `no-irregular-whitespace` les tolère dans les chaînes, gabarits et textes JSX), constantes `NBSP` / `NNBSP` de `src/ui/typography.ts` dans les expressions JSX. Hors périmètre : espace avant « : », « ; », « ! », « ? ».

Décisions techniques :

6. **Contraste des anneaux (WCAG 1.4.11).** La fin du dégradé de chaque nutriment fait au moins 3:1 sur la carte blanche en clair : lipides `#fbbf24 → #d97706` (3,19:1), glucides `#38bdf8 → #0284c7` (4,10:1). Le mode sombre ne change pas. *Écart à l'exécution : `#c2610a` (3:1 aussi sur `--track`).* `status-none` (`#c9d6d1`) reste tel quel : il ne sert qu'à la poignée décorative du panneau et au remplissage des barres, dont le haut est dessiné en `-ink`.
7. **Tuiles de statistiques en liste de définitions** (`<dl>`, `<dt>`, `<dd>`) : libellé et valeur sont reliés.
8. **Annonce unique de la période** : le titre `h2` n'est plus `aria-live` ; une zone `sr-only` `aria-live` annonce le nouveau libellé, sauf quand le focus passe au titre (le lecteur d'écran le lit déjà).
9. **`role="status"` toujours monté** sur l'Historique et le Bilan, vide une fois chargé : NVDA et JAWS annoncent alors le texte de chargement.
10. **Formulaire d'objectifs** : la date d'effet passe au-dessus des valeurs et hors du formulaire ; les valeurs se préremplissent avec l'objectif en vigueur à la date choisie. Le formulaire n'est pas remonté quand cet objectif change : les valeurs proposées ne sont reprises que s'il n'est pas modifié, la saisie n'est jamais effacée (après un enregistrement réussi, il repart non modifié, sauf saisie faite pendant l'envoi). La date est vérifiée en même temps que les autres champs ; le focus va à la première erreur dans l'ordre affiché. La date par défaut suit `useToday` (minuit) tant que l'utilisateur n'en a pas choisi une.
11. **Un seul objectif, daté dans le futur**, est « En vigueur » (il s'applique aussi aux jours précédents, `goalForDate`).
12. **Règles numériques unifiées** : `goalSchema` passe par `amount` / `requiredAmount` (`parseAmount`). Messages communs : « Saisis une valeur. », « Doit être supérieur à 0. » (au lieu de « Saisis les kcal. », « Doit être supérieur à 0, ou laisse vide. »).
13. **Panneaux occupés** : `Sheet` reçoit `busy` ; pendant un envoi, le bouton Fermer est désactivé, Échap et le fond sont sans effet.
14. **Export CSV** : le zip commence par `a_propos.csv` (`app,exported_at,email`), comme l'en-tête du JSON. Une phrase explique l'ouverture dans Excel.
15. **Hors périmètre** (reportés) : CAPTCHA, identité et contact du responsable sur la page Confidentialité, avertissement avant de quitter un formulaire modifié (`useBlocker` n'existe pas avec `HashRouter`), tests manquants listés dans la feuille de route, points qui demandent un iPhone (barre d'état, double marge des bandeaux, toast hors ligne), retouches cosmétiques du plan 4 (`calendarWeeks` en `readonly`, mock de `queries.test.tsx`, helper `tile()`, ordre des imports de `routes.tsx`).

## Structure des fichiers

Créés :
- `src/ui/typography.ts` — constantes `NBSP`, `NNBSP`.
- `src/test/markup.test.ts` — garde : chaque `<ul>` a `role="list"`.
- `src/test/typography.test.ts` — garde : espaces insécables.
- `src/styles/tokens.test.ts` — contraste des fins de dégradé.
- `src/features/settings/SettingsSubpage.test.tsx`.
- `src/features/settings/goalSummary.tsx` (+ test) — résumé d'objectif court et lu.
- `src/features/shared/useLogUnreadableFavorites.ts` (+ test).

Modifiés : `HistoryPage`, `ReportPage`, `ScoreCard`, `KcalChart`, `MacroAverages`, `EnergySplitCard`, `MonthCalendar`, `WeekStrip`, `PeriodNav`, `StatTile`, `StatusLegend`, `Sheet`, `ConfirmDialog`, `SettingsSubpage`, `SettingsPage`, `GoalsSettingsPage`, `TrackingSettingsPage`, `GoalForm`, `goalSchema`, `AccountPage`, `DeleteAccountSheet`, `FoodSheet`, `FavoritesPage`, `FavoritePicker`, `exportFiles`, `periodParams`, `domain/nutrients.ts`, `tokens.css`, `eslint.config.js`, toutes les listes `<ul>`, leurs tests, `README.md`, feuille de route, `CLAUDE.md`.

## Règles communes à toutes les tâches

- Branche `feat/plan-7-finition`.
- TDD : écrire le test, le voir échouer, implémenter, le voir passer.
- Avant chaque commit : `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`. Aux points de contrôle, en plus : `npm run build` puis `npm run check:secrets`.
- Interface en français, tutoiement, apostrophe typographique `’` dans les textes affichés.
- Jusqu'à la tâche 15, écrire les textes avec des espaces normales (la tâche 15 les convertit toutes d'un coup), sauf là où le plan utilise `NBSP` / `NNBSP`.
- Les tests de Testing Library normalisent les espaces (`\s` couvre U+00A0 et U+202F) pour `getByText` et `toHaveTextContent`, pas pour `toBe`, `toEqual` ni les noms exacts de `getByRole`.
- Aucune journalisation hors de `logError` (`src/ui/logError.ts`) ; une erreur inattendue (pas une `DataError`) est journalisée avant d'afficher `userMessage(error)`.
- Commits en français, style `type(portée): …`, terminés par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

---

# Partie A — Navigation et Bilan

### Tâche 1 : changer de période ne crée plus d'étape d'historique

**Fichiers :**
- Modifier : `src/features/history/HistoryPage.tsx`, `src/features/report/ReportPage.tsx`
- Tests : `src/features/history/HistoryPage.test.tsx`, `src/features/report/ReportPage.test.tsx`

- [ ] **Étape 1 : tests**

Dans `HistoryPage.test.tsx`, importer `useNavigate` depuis `react-router`, puis ajouter (définir `const where = () => screen.getByTestId('where').textContent;` s'il n'existe pas) :

```tsx
function Back() {
  const navigate = useNavigate();
  return (
    <button type="button" onClick={() => void navigate(-1)}>
      Retour
    </button>
  );
}

it('changer de mois n’ajoute pas d’étape au retour arrière', async () => {
  mocks.summaries = { data: DECEMBER, isError: false, refetch: vi.fn() };
  render(
    <MemoryRouter initialEntries={['/', '/historique']} initialIndex={1}>
      <Routes>
        <Route path="/" element={<p>Accueil</p>} />
        <Route path="/historique" element={<HistoryPage />} />
      </Routes>
      <Back />
      <Where />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Mois précédent' }));
  expect(where()).toBe('/historique?du=2026-11-01');
  await userEvent.click(screen.getByRole('button', { name: 'Retour' }));
  expect(where()).toBe('/');
});
```

Dans `ReportPage.test.tsx`, même composant `Back` (import de `useNavigate`), puis :

```tsx
it('changer de période ou de vue n’ajoute pas d’étape au retour arrière', async () => {
  render(
    <MemoryRouter initialEntries={['/', '/bilan']} initialIndex={1}>
      <Routes>
        <Route path="/" element={<p>Accueil</p>} />
        <Route path="/bilan" element={<ReportPage />} />
      </Routes>
      <Back />
      <Where />
    </MemoryRouter>,
  );
  await userEvent.click(screen.getByRole('button', { name: 'Semaine précédente' }));
  await userEvent.click(screen.getByRole('tab', { name: 'Mois' }));
  expect(where()).toMatch(/^\/bilan\?vue=mois/);
  await userEvent.click(screen.getByRole('button', { name: 'Retour' }));
  expect(where()).toBe('/');
});
```

- [ ] **Étape 2 : lancer `npx vitest run src/features/history/HistoryPage.test.tsx src/features/report/ReportPage.test.tsx`** — échec attendu : le retour mène à la période précédente.

- [ ] **Étape 3 : implémentation**

`HistoryPage.tsx`, ligne de `show` :

```tsx
  // Changer de mois remplace l'entrée : le retour arrière ramène à l'écran précédent.
  const show = (delta: number) =>
    setParams(periodSearch(shiftPeriod(month, delta), today, false), { replace: true });
```

`ReportPage.tsx`, ligne de `show` :

```tsx
  // Période ou vue changée : l'entrée d'historique est remplacée (décision 1 du plan 7).
  const show = (next: Period) => setParams(periodSearch(next, today), { replace: true });
```

- [ ] **Étape 4 : relancer les deux fichiers de test** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src/features/history src/features/report
git commit -m "fix(navigation): changer de mois ou de période ne remplit plus le retour arrière" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 2 : le lien de retour des sous-pages n'empile pas d'étape

**Fichiers :**
- Modifier : `src/features/settings/SettingsSubpage.tsx`, `src/features/settings/SettingsPage.tsx`, `src/features/account/AccountPage.tsx`
- Créer : `src/features/settings/SettingsSubpage.test.tsx`

- [ ] **Étape 1 : test (`SettingsSubpage.test.tsx`)**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation, useNavigate } from 'react-router';
import { describe, expect, it } from 'vitest';
import { SettingsSubpage } from './SettingsSubpage';

function Where() {
  const { pathname } = useLocation();
  return <p data-testid="where">{pathname}</p>;
}

function Moves() {
  const navigate = useNavigate();
  return (
    <>
      <button type="button" onClick={() => void navigate(-1)}>
        Reculer
      </button>
      <button type="button" onClick={() => void navigate(1)}>
        Avancer
      </button>
    </>
  );
}

type Entry = string | { pathname: string; state: unknown };

function renderAt(entries: Entry[]) {
  render(
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Routes>
        <Route path="/" element={<p>Accueil</p>} />
        <Route path="/reglages" element={<p>Sommaire</p>} />
        <Route
          path="/reglages/objectifs"
          element={<SettingsSubpage title="Objectifs">contenu</SettingsSubpage>}
        />
      </Routes>
      <Where />
      <Moves />
    </MemoryRouter>,
  );
}

const where = () => screen.getByTestId('where').textContent;

describe('SettingsSubpage', () => {
  it('revient en arrière quand on vient du sommaire des Réglages', async () => {
    renderAt(['/reglages', { pathname: '/reglages/objectifs', state: { from: '/reglages' } }]);
    await userEvent.click(screen.getByRole('link', { name: 'Réglages' }));
    expect(where()).toBe('/reglages');
    // La sous-page est restée devant : c'était bien un retour arrière.
    await userEvent.click(screen.getByRole('button', { name: 'Avancer' }));
    expect(where()).toBe('/reglages/objectifs');
  });
  it('remplace la sous-page quand on y arrive directement', async () => {
    renderAt(['/', '/reglages/objectifs']);
    await userEvent.click(screen.getByRole('link', { name: 'Réglages' }));
    expect(where()).toBe('/reglages');
    await userEvent.click(screen.getByRole('button', { name: 'Reculer' }));
    expect(where()).toBe('/');
  });
});
```

- [ ] **Étape 2 : lancer `npx vitest run src/features/settings/SettingsSubpage.test.tsx`** — échec attendu (« Avancer » ne mène nulle part, « Reculer » revient à la sous-page).

- [ ] **Étape 3 : implémentation**

`SettingsSubpage.tsx` : importer `useLocation` et `useNavigate` depuis `react-router`, puis dans `SettingsSubpage` :

```tsx
  const location = useLocation();
  const navigate = useNavigate();
  // Venu de la page de retour (état posé par son lien) : on recule au lieu d'empiler une étape.
  const cameFromBack = (location.state as { from?: unknown } | null)?.from === back.to;
```

et le lien :

```tsx
      <Link
        to={back.to}
        replace
        onClick={(event) => {
          if (!cameFromBack) return;
          event.preventDefault();
          void navigate(-1);
        }}
        className="-ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-control px-2 text-sm font-semibold text-mut transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
      >
```

`SettingsPage.tsx`, dans `SettingsLink` : `<Link to={to} state={{ from: '/reglages' }} className={ROW_CLASS}>`.

`AccountPage.tsx`, lien « Changer le mot de passe » : ajouter `state={{ from: '/reglages/compte' }}` (la page Mot de passe a `back={{ to: '/reglages/compte', label: 'Compte' }}`).

- [ ] **Étape 4 : relancer le test, puis `npx vitest run src/features/settings src/features/account`** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src/features/settings src/features/account/AccountPage.tsx
git commit -m "fix(reglages): le retour aux Réglages recule au lieu d'empiler une étape" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 3 : Semaine → Mois revient au mois d'origine

**Fichiers :**
- Modifier : `src/features/shared/periodParams.ts`, `src/features/report/ReportPage.tsx`
- Tests : `src/features/shared/periodParams.test.ts`, `src/features/report/ReportPage.test.tsx`

- [ ] **Étape 1 : tests**

`periodParams.test.ts` (ajouter `switchPeriodKind` à l'import) :

```ts
describe('switchPeriodKind', () => {
  it('mois → semaine : la semaine du dernier jour du mois, ou d’aujourd’hui', () => {
    expect(switchPeriodKind(monthOf('2026-10-01'), 'week', TODAY)).toEqual(weekOf('2026-10-31'));
    expect(switchPeriodKind(monthOf(TODAY), 'week', TODAY)).toEqual(weekOf(TODAY));
  });
  it('semaine → mois : le mois où commence la semaine', () => {
    // 26 oct. – 1er nov. : retour à octobre (aller-retour depuis le mois d'octobre).
    expect(switchPeriodKind(weekOf('2026-10-26'), 'month', TODAY)).toEqual(monthOf('2026-10-01'));
  });
  it('semaine en cours → mois d’aujourd’hui, même si elle commence le mois d’avant', () => {
    expect(switchPeriodKind(weekOf('2026-12-02'), 'month', '2026-12-02')).toEqual(
      monthOf('2026-12-02'),
    );
  });
  it('même vue : période inchangée', () => {
    const week = weekOf('2026-11-10');
    expect(switchPeriodKind(week, 'week', TODAY)).toBe(week);
  });
});
```

`ReportPage.test.tsx`, à la fin du test « passer d’un mois passé à la semaine garde le dernier jour de ce mois » :

```tsx
    await userEvent.click(screen.getByRole('tab', { name: 'Mois' }));
    expect(where()).toBe('/bilan?vue=mois&du=2026-10-01');
    expect(periodTitle('Octobre 2026')).toBeInTheDocument();
```

- [ ] **Étape 2 : lancer `npx vitest run src/features/shared/periodParams.test.ts src/features/report/ReportPage.test.tsx`** — échec attendu.

- [ ] **Étape 3 : implémentation**

`periodParams.ts` : ajouter `monthOf` et `weekOf` à l'import de `../../domain/period`, puis :

```ts
/**
 * Période de l'autre vue du Bilan. Mois → semaine : la semaine du dernier jour du mois (ou
 * d'aujourd'hui pour le mois en cours). Semaine → mois : le mois où commence la semaine, ce qui
 * ramène au mois d'origine après un aller-retour ; la semaine en cours donne le mois d'aujourd'hui.
 */
export function switchPeriodKind(period: Period, kind: PeriodKind, today: IsoDate): Period {
  if (kind === period.kind) return period;
  if (kind === 'week') return weekOf(period.end < today ? period.end : today);
  const containsToday = period.start <= today && today <= period.end;
  return monthOf(containsToday ? today : period.start);
}
```

`ReportPage.tsx` : remplacer `switchKind` et son commentaire par

```tsx
  const switchKind = (kind: PeriodKind) => show(switchPeriodKind(period, kind, today));
```

importer `switchPeriodKind` depuis `../shared/periodParams` et retirer `periodOf` de l'import s'il n'est plus utilisé (il l'est encore pour `nextDisabled`).

- [ ] **Étape 4 : relancer les tests** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src/features/shared/periodParams.ts src/features/shared/periodParams.test.ts src/features/report
git commit -m "fix(bilan): semaine puis mois ramène au mois d'origine" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 4 : Bilan affiché quand seule la série échoue, point de contrôle A

**Fichiers :**
- Modifier : `src/features/report/ScoreCard.tsx`, `src/features/report/ReportPage.tsx`
- Tests : `src/features/report/ScoreCard.test.tsx`, `src/features/report/ReportPage.test.tsx`

- [ ] **Étape 1 : tests**

`ScoreCard.test.tsx` : remplacer `streak={3}` par `streak={{ status: 'ready', days: 3 }}`, `streak={90}` par `streak={{ status: 'ready', days: 90 }}`, `streak={0}` par `streak={{ status: 'ready', days: 0 }}`, puis ajouter :

```tsx
  it('annonce une série indisponible et propose de la relire', async () => {
    const onRetry = vi.fn();
    render(<ScoreCard stats={STATS} streak={{ status: 'error', onRetry }} />);
    expect(screen.getByText('Série en cours : indisponible')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer la série' }));
    expect(onRetry).toHaveBeenCalledTimes(1);
  });
  it('indique le chargement de la série', () => {
    render(<ScoreCard stats={STATS} streak={{ status: 'loading' }} />);
    expect(screen.getByText('Série en cours : chargement…')).toBeInTheDocument();
  });
```

(importer `userEvent` et `vi` si absents).

`ReportPage.test.tsx` :

```tsx
  it('affiche le bilan sans la série quand seule la série échoue', async () => {
    const refetch = vi.fn();
    mocks.streak = { data: undefined, isError: true, error: new Error('x'), refetch };
    renderAt();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    const score = screen.getByRole('region', { name: 'Jours dans l’objectif' });
    expect(score).toHaveTextContent('2 sur 2 jours saisis');
    expect(score).toHaveTextContent('Série en cours : indisponible');
    expect(screen.getByRole('region', { name: 'Calories' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer la série' }));
    expect(refetch).toHaveBeenCalledTimes(1);
  });
```

- [ ] **Étape 2 : lancer `npx vitest run src/features/report`** — échec attendu (types et textes).

- [ ] **Étape 3 : implémentation**

`ScoreCard.tsx` :

```tsx
/** Série en cours : prête, en cours de lecture, ou en échec (le reste du bilan reste affiché). */
export type StreakState =
  | { status: 'ready'; days: number }
  | { status: 'loading' }
  | { status: 'error'; onRetry: () => void };

function streakLine(streak: StreakState): string {
  if (streak.status === 'ready') return `Série en cours : ${streakText(streak.days)}`;
  return streak.status === 'loading'
    ? 'Série en cours : chargement…'
    : 'Série en cours : indisponible';
}
```

Props : `streak: StreakState;` (commentaire : « Série en cours, comptée jusqu'à hier quelle que soit la période affichée. »). Remplacer le bloc des pastilles par :

```tsx
      <div className="mt-4 flex flex-wrap items-center gap-2 text-sm font-bold">
        <span className={PILL}>
          <Flame aria-hidden className="size-4" />
          {streakLine(streak)}
        </span>
        <span className={PILL}>{`Meilleure série : ${bestStreak} j`}</span>
        {streak.status === 'error' && (
          <button
            type="button"
            onClick={streak.onRetry}
            className="min-h-11 cursor-pointer rounded-full px-3 font-bold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-on-cta"
          >
            Réessayer la série
          </button>
        )}
      </div>
```

`ReportPage.tsx` : importer `type StreakState` depuis `./ScoreCard`, puis remplacer `streak` et `error` :

```tsx
  // La série (90 jours) peut échouer seule : le reste du bilan s'affiche quand même.
  const streak: StreakState = streakData.evaluations
    ? { status: 'ready', days: currentStreak(streakData.evaluations, today) }
    : streakData.error != null
      ? { status: 'error', onRetry: streakData.retry }
      : { status: 'loading' };
  const error = periodData.error;
```

La condition d'affichage devient `stats && bars ? (` (sans `streak !== null`), `onRetry` de `LoadError` devient `periodData.retry`, et `<ScoreCard stats={stats} streak={streak} />` reste.

- [ ] **Étape 4 : relancer `npx vitest run src/features/report`** — succès attendu.

- [ ] **Étape 5 : point de contrôle A** — suite complète, lint, typecheck, Prettier, `npm run build`, `npm run check:secrets`.

- [ ] **Étape 6 : commit**

```bash
git add src/features/report
git commit -m "fix(bilan): une série illisible n'efface plus tout le bilan" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

# Partie B — Contraste et accessibilité

### Tâche 5 : anneaux lipides et glucides lisibles en clair

**Fichiers :**
- Modifier : `src/styles/tokens.css`
- Créer : `src/styles/tokens.test.ts`

- [ ] **Étape 1 : test (`tokens.test.ts`)**

```ts
import { describe, expect, it } from 'vitest';
import css from './tokens.css?raw';

/** Luminance relative WCAG d'une couleur `#rrggbb`. */
function luminance(hex: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((v) => (v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

/** Valeurs du thème clair : le premier bloc `:root`, avant la requête média du mode sombre. */
const LIGHT = css.split('@media')[0];

function token(name: string): string {
  const match = LIGHT.match(new RegExp(`--${name}:\\s*(#[0-9a-f]{6})`));
  if (!match) throw new Error(`Jeton introuvable : --${name}`);
  return match[1];
}

describe('tokens (clair)', () => {
  it.each(['kcal', 'protein', 'fat', 'carbs', 'extra'])(
    'la fin du dégradé %s fait au moins 3:1 sur la carte (WCAG 1.4.11)',
    (nutrient) => {
      expect(contrast(token(`ring-${nutrient}-to`), token('card'))).toBeGreaterThanOrEqual(3);
    },
  );
});
```

Si `css` est une chaîne vide sous Vitest (import `?raw` d'un `.css` non transmis), le remplacer par `Object.values(import.meta.glob<string>('./tokens.css', { query: '?raw', import: 'default', eager: true }))[0]`.

- [ ] **Étape 2 : lancer `npx vitest run src/styles/tokens.test.ts`** — échec attendu pour `fat` (2,15:1) et `carbs` (2,77:1).

- [ ] **Étape 3 : implémentation** — dans le premier bloc `:root` de `tokens.css` :

```css
  --ring-fat-from: #fbbf24;
  --ring-fat-to: #d97706; /* Écart à l'exécution : #c2610a (3:1 aussi sur --track) */
  --ring-carbs-from: #38bdf8;
  --ring-carbs-to: #0284c7;
```

et compléter le commentaire au-dessus des anneaux : `/* Anneaux et barres par nutriment (spec §7) ; la fin de chaque dégradé fait ≥ 3:1 sur la carte (tokens.test.ts). Les suppléments partagent une teinte neutre. */`

- [ ] **Étape 4 : relancer le test** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src/styles
git commit -m "fix(design): anneaux lipides et glucides contrastés en mode clair" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 6 : listes, tuiles et légendes lues correctement

**Fichiers :**
- Créer : `src/ui/typography.ts`, `src/test/markup.test.ts`
- Modifier : `src/domain/nutrients.ts`, `src/ui/StatTile.tsx`, `src/features/history/HistoryPage.tsx`, `src/features/report/KcalChart.tsx`, `src/features/report/MacroAverages.tsx`, `src/features/report/EnergySplitCard.tsx`, et chaque fichier qui contient un `<ul` sans `role`
- Tests : `src/ui/StatTile.test.tsx`, `src/features/report/MacroAverages.test.tsx`, `src/features/report/EnergySplitCard.test.tsx`

- [ ] **Étape 1 : garde et tests**

`src/test/markup.test.ts` :

```ts
import { describe, expect, it } from 'vitest';

const SOURCES = import.meta.glob<string>(['/src/**/*.tsx', '!/src/**/*.test.tsx'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('balisage', () => {
  it('chaque <ul> garde son rôle de liste (Safari et VoiceOver le perdent sans puces)', () => {
    const missing = Object.entries(SOURCES).flatMap(([file, text]) =>
      [...text.matchAll(/<ul\b(?![^>]*\brole=)/g)].map(() => file),
    );
    expect(missing).toEqual([]);
  });
});
```

`StatTile.test.tsx`, remplacer le contenu :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { StatTile } from './StatTile';

describe('StatTile', () => {
  it('relie le libellé et la valeur dans une liste de définitions', () => {
    render(
      <dl>
        <StatTile label="Taux" value="71" unit="%" />
      </dl>,
    );
    expect(screen.getByRole('term')).toHaveTextContent('Taux');
    expect(screen.getByRole('definition')).toHaveTextContent('71 %');
  });
  it('fonctionne sans unité', () => {
    render(
      <dl>
        <StatTile label="Moy. kcal" value="1 632" />
      </dl>,
    );
    expect(screen.getByRole('definition')).toHaveTextContent('1 632');
  });
});
```

`MacroAverages.test.tsx`, ajouter (en reprenant le rendu des tests existants) :

```tsx
  it('dit qu’il n’y a pas de moyenne pour une valeur inconnue, sans « – g »', () => {
    render(
      <MacroAverages
        averages={{ ...GOAL_VALUES, fiber: null }}
        goal={{ ...GOAL_VALUES, fiber: null }}
        extras={['fiber']}
      />,
    );
    expect(screen.getByText('Fibres : pas de moyenne, sans objectif')).toBeInTheDocument();
    expect(screen.queryByText(/– g/)).not.toBeInTheDocument();
  });
  it('légende le trait d’objectif', () => {
    render(<MacroAverages averages={GOAL_VALUES} goal={GOAL_VALUES} extras={[]} />);
    expect(screen.getByText('Trait vertical : ton objectif')).toBeInTheDocument();
  });
```

(importer `GOAL_VALUES` depuis `../../test/fixtures` si absent ; si le type `Nutrients` refuse `fiber: null`, utiliser la forme déjà employée par les tests du fichier pour un supplément inconnu).

`EnergySplitCard.test.tsx` : remplacer les trois textes attendus `'Réel : Protéines 24 % · Lipides 31 % · Glucides 45 %'` et `'Cible : Protéines 25 % · Lipides 31 % · Glucides 44 %'` par `'Réel : Protéines 24 %, Lipides 31 %, Glucides 45 %'` et `'Cible : Protéines 25 %, Lipides 31 %, Glucides 44 %'`.

- [ ] **Étape 2 : lancer `npx vitest run src/test/markup.test.ts src/ui/StatTile.test.tsx src/features/report`** — échecs attendus.

- [ ] **Étape 3 : implémentation**

`src/ui/typography.ts` :

```ts
/** Espace insécable (U+00A0) : entre un nombre et son unité (« 100 g », « 1 650 kcal »). */
export const NBSP = ' ';
/** Espace fine insécable (U+202F) : avant « % » et à l'intérieur des guillemets « ». */
export const NNBSP = ' ';
```

`src/domain/nutrients.ts`, après `ALL_NUTRIENTS` :

```ts
/** Les trois macros de la répartition de l'énergie et des moyennes du bilan. */
export const MACRO_NUTRIENTS = ['protein', 'fat', 'carbs'] as const;
```

`StatTile.tsx` :

```tsx
import { NBSP } from './typography';

interface StatTileProps {
  label: string;
  /** Valeur déjà formatée (« 71 », « 1 632 », « – »). */
  value: string;
  unit?: string;
}

/** Tuile de statistique, à placer dans un `<dl>` : libellé (`dt`), puis valeur (`dd`). */
export function StatTile({ label, value, unit }: StatTileProps) {
  return (
    <div className="rounded-tile bg-card p-3 shadow-card">
      <dt className="text-xs font-semibold text-mut">{label}</dt>
      <dd className="mt-1.5 font-head text-2xl font-bold tabular-nums">
        {value}
        {unit && (
          <span className="font-body text-sm font-semibold text-mut">{`${NBSP}${unit}`}</span>
        )}
      </dd>
    </div>
  );
}
```

`HistoryPage.tsx` : `<div className="grid grid-cols-3 gap-2.5">` devient `<dl className="grid grid-cols-3 gap-2.5">` (et sa balise fermante `</dl>`).

`KcalChart.tsx` : le paragraphe « Pointillés : objectif … » reçoit `aria-hidden` (le tableau `sr-only` donne déjà l'objectif de chaque jour).

`MacroAverages.tsx` :
- remplacer `const MACROS = ['protein', 'fat', 'carbs'] as const;` par l'import de `MACRO_NUTRIENTS` (et `[...MACROS, ...extras]` par `[...MACRO_NUTRIENTS, ...extras]`) ;
- importer `NBSP` depuis `../../ui/typography` ;
- dans `MacroAverages`, juste après le `h2`, quand il y a des moyennes et au moins un objectif :

```tsx
      {averages && [...MACRO_NUTRIENTS, ...extras].some((key) => (goal?.[key] ?? 0) > 0) && (
        <p aria-hidden className="mt-0.5 text-xs font-semibold text-mut">
          Trait vertical : ton objectif
        </p>
      )}
```

- dans `MacroRow`, remplacer le calcul du texte lu et la partie droite visible :

```tsx
  const spokenValue =
    value === null ? 'pas de moyenne' : `${formatNutrient(nutrient, value)} g en moyenne`;
  const after =
    target !== null
      ? ` / ${formatNutrient(nutrient, target)}${NBSP}g`
      : value === null
        ? ' · sans objectif'
        : `${NBSP}g · sans objectif`;
```

```tsx
      <p className="sr-only">{`${label} : ${spokenValue}, ${spokenGoal}`}</p>
      <div aria-hidden className="flex justify-between gap-2 text-sm font-semibold">
        <span>{label}</span>
        <span>
          <span className="font-head font-bold tabular-nums">
            {formatNutrient(nutrient, value)}
          </span>
          <span className="text-mut">{after}</span>
        </span>
      </div>
```

- ajouter `role="list"` au `<ul className="flex flex-col">`.

`EnergySplitCard.tsx` : importer `MACRO_NUTRIENTS` (retirer la constante locale `MACROS`), et remplacer le paragraphe de `SplitRow` par une phrase lue et une ligne visible avec pastilles :

```tsx
      <p className="sr-only">
        {`${label} : ${MACRO_NUTRIENTS.map((key) => `${NUTRIENT_LABELS[key]} ${split[key]} %`).join(', ')}`}
      </p>
      <p aria-hidden className="mt-1.5 flex flex-wrap gap-x-3 gap-y-1 text-sm">
        <span className="font-semibold">{`${label} :`}</span>
        {MACRO_NUTRIENTS.map((key) => (
          <span key={key} className="inline-flex items-center gap-1.5">
            <span
              className="size-2.5 shrink-0 rounded-full"
              style={{ background: nutrientColor(key).to }}
            />
            {`${NUTRIENT_LABELS[key]} ${split[key]} %`}
          </span>
        ))}
      </p>
```

Listes : lancer `npx vitest run src/test/markup.test.ts` ; pour chaque fichier signalé, ajouter `role="list"` au `<ul>` (attendus : `StatusLegend`, `MacroAverages`, `GoalsSettingsPage`, `FoodsPage`, `FavoritesPage` (2), `FoodPicker`, `FavoritePicker`, `EntryForm`, `MealList`, `DeleteAccountSheet`).

- [ ] **Étape 4 : relancer la suite complète** — succès attendu. Un test qui cherche le texte de `EnergySplitCard` avec `getByText` trouve maintenant la phrase `sr-only`.

- [ ] **Étape 5 : commit**

```bash
git add src
git commit -m "fix(a11y): listes, tuiles de statistiques et légendes du bilan bien lues" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 7 : calendrier et bandeau de la semaine

**Fichiers :**
- Modifier : `src/features/history/MonthCalendar.tsx`, `src/features/today/WeekStrip.tsx`
- Tests : `src/features/history/MonthCalendar.test.tsx`, `src/features/today/WeekStrip.test.tsx`

- [ ] **Étape 1 : tests (`MonthCalendar.test.tsx`)**

Remplacer le test « ne rend pas les jours à venir cliquables » par :

```tsx
  it('ne rend pas les jours à venir cliquables, sans aria-disabled sans effet', () => {
    renderCalendar();
    const future = screen.getByText('Jeudi 10 décembre, à venir');
    expect(future.closest('a')).toBeNull();
    expect(future.closest('[aria-disabled]')).toBeNull();
  });
```

Remplacer le test « n’annonce aucun statut pendant le chargement » par (en reprenant la façon de rendre du fichier, `evaluations={null}`) :

```tsx
  it('n’annonce ni ne dessine aucun statut pendant le chargement', () => {
    const { container } = render(
      <MemoryRouter>
        <MonthCalendar month={monthOf('2026-12-09')} evaluations={null} today="2026-12-09" />
      </MemoryRouter>,
    );
    expect(container.querySelector('[data-status]')).toBeNull();
    expect(screen.getByRole('link', { name: 'Mardi 1er décembre' })).toBeInTheDocument();
  });
```

Ajouter :

```tsx
  it('affiche « 1er » comme dans le nom du jour (WCAG 2.5.3)', () => {
    renderCalendar();
    expect(screen.getByRole('link', { name: /^Mardi 1er décembre/ })).toHaveTextContent(/^1er/);
  });
```

(`renderCalendar` désigne le rendu standard du fichier ; adapter le nom au helper existant.)

`WeekStrip.test.tsx` : remplacer toute attente sur `[aria-disabled]` par `closest('a')` nul et `closest('[aria-disabled]')` nul.

- [ ] **Étape 2 : lancer `npx vitest run src/features/history src/features/today`** — échecs attendus.

- [ ] **Étape 3 : implémentation (`MonthCalendar.tsx`)**

```tsx
/** Case d'un jour : 44 × 44 px (spec §7), numéro et repère de statut ; contour de focus intérieur. */
const CELL =
  'mx-auto flex size-11 flex-col items-center justify-center gap-0.5 rounded-control transition-[background-color,box-shadow] duration-200';
```

Dans `DayCell`, le numéro :

```tsx
      <span aria-hidden className="font-head text-sm font-bold tabular-nums">
        {dayOfMonth(day)}
        {dayOfMonth(day) === '1' && <sup className="text-[0.6em]">er</sup>}
      </span>
      {future || loading ? (
        <span aria-hidden className="h-1.5" />
      ) : (
        <StatusMarker status={status} />
      )}
```

le jour à venir sans `aria-disabled` :

```tsx
      <span className={`${CELL} text-mut opacity-50`}>{content}</span>
```

et la teinte au survol sans baisse de contraste :

```tsx
  const tone =
    loading || status === 'empty'
      ? 'text-ink hover:bg-track'
      : `${STATUS_STYLE[status].badge} ${inProgress ? '' : 'hover:ring-2 hover:ring-current hover:ring-inset'}`;
```

```tsx
      className={`${CELL} ${tone} ${inProgress ? 'ring-2 ring-ink ring-inset' : ''} focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-brand-to`}
```

`WeekStrip.tsx` : retirer `aria-disabled="true"` du `<span>` des jours à venir.

- [ ] **Étape 4 : relancer les tests** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src/features/history src/features/today
git commit -m "fix(historique): calendrier lisible au survol, focus intérieur, « 1er » et chargement neutre" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 8 : une seule annonce par changement, statuts toujours montés, point de contrôle B

**Fichiers :**
- Modifier : `src/ui/PeriodNav.tsx`, `src/features/history/HistoryPage.tsx`, `src/features/report/ReportPage.tsx`
- Tests : `src/ui/PeriodNav.test.tsx`, `src/features/history/HistoryPage.test.tsx`, `src/features/report/ReportPage.test.tsx`

- [ ] **Étape 1 : tests**

`PeriodNav.test.tsx`, ajouter :

```tsx
  it('annonce la nouvelle période une seule fois, hors du titre', async () => {
    render(<Harness />);
    const heading = screen.getByRole('heading', { level: 2, name: 'Période 0' });
    expect(heading).not.toHaveAttribute('aria-live');
    await userEvent.click(screen.getByRole('button', { name: 'Précédente' }));
    const live = document.querySelector('[aria-live="polite"]');
    expect(live).toHaveTextContent('Période -1');
  });
  it('n’annonce rien quand le focus passe au titre (il est déjà lu)', async () => {
    render(<Harness />);
    await userEvent.click(screen.getByRole('button', { name: 'Précédente' }));
    await userEvent.click(screen.getByRole('button', { name: 'Suivante' }));
    expect(screen.getByRole('heading', { name: 'Période 0' })).toHaveFocus();
    expect(document.querySelector('[aria-live="polite"]')).toHaveTextContent('');
  });
```

`HistoryPage.test.tsx` et `ReportPage.test.tsx`, ajouter (avec les données chargées du `beforeEach`) :

```tsx
  it('garde une zone de statut montée et vide une fois chargé', () => {
    renderAt();
    expect(screen.getByRole('status')).toHaveTextContent('');
  });
```

Dans `HistoryPage.test.tsx`, `mocks.summaries` doit contenir des données dans ce test (`{ data: DECEMBER, isError: false, refetch: vi.fn() }`).

- [ ] **Étape 2 : lancer `npx vitest run src/ui/PeriodNav.test.tsx src/features/history src/features/report`** — échecs attendus.

- [ ] **Étape 3 : implémentation**

`PeriodNav.tsx` : importer `useState`, puis remplacer l'effet et le titre :

```tsx
  const headingRef = useRef<HTMLHeadingElement>(null);
  const movedForward = useRef(false);
  const mounted = useRef(false);
  // Texte de la zone d'annonce : vide au montage, et quand le focus passe au titre (déjà lu).
  const [announcement, setAnnouncement] = useState('');
  useEffect(() => {
    if (!mounted.current) {
      mounted.current = true;
      return;
    }
    const focusHeading = movedForward.current && nextDisabled;
    movedForward.current = false;
    if (focusHeading) {
      setAnnouncement('');
      headingRef.current?.focus();
    } else {
      setAnnouncement(label);
    }
  }, [label, nextDisabled]);
```

```tsx
      <h2
        ref={headingRef}
        tabIndex={-1}
        className="font-head text-lg font-bold focus:outline-none"
      >
        {label}
      </h2>
      <p aria-live="polite" className="sr-only">
        {announcement}
      </p>
```

Mettre à jour le commentaire du composant : « Le nouveau libellé est annoncé par une zone `sr-only` ; si « suivant » devient indisponible sous le doigt, le focus passe au titre au lieu d'être perdu, sans seconde annonce. »

`HistoryPage.tsx` : retirer le bloc `{!evaluations && (<p role="status" …>…</p>)}` et ajouter, juste après `PeriodNav` :

```tsx
      <p role="status" className="sr-only">
        {!error && !evaluations ? 'Chargement de l’historique…' : ''}
      </p>
```

`ReportPage.tsx` : dans `ReportSkeleton`, retirer `role="status"` et le `span` `sr-only`, et mettre `aria-hidden` sur le `div` englobant. Dans `ReportPage`, juste après `PeriodNav` :

```tsx
        <p role="status" className="sr-only">
          {error == null && !(stats && bars) ? 'Chargement du bilan…' : ''}
        </p>
```

- [ ] **Étape 4 : relancer les tests** — succès attendu. Un test qui cherchait le libellé de période avec `getByText` trouve maintenant aussi l'annonce : passer par `getByRole('heading', …)`.

- [ ] **Étape 5 : point de contrôle B** — suite complète, lint, typecheck, Prettier, `npm run build`, `npm run check:secrets`.

- [ ] **Étape 6 : commit**

```bash
git add src/ui src/features/history src/features/report
git commit -m "fix(a11y): une seule annonce par changement de période, statuts de chargement toujours montés" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

# Partie C — Réglages, aliments, favoris, export

### Tâche 9 : résumé d'objectif partagé et bien lu

**Fichiers :**
- Créer : `src/features/settings/goalSummary.tsx`, `src/features/settings/goalSummary.test.tsx`
- Modifier : `src/features/settings/GoalsSettingsPage.tsx`, `src/features/settings/SettingsPage.tsx`

- [ ] **Étape 1 : test (`goalSummary.test.tsx`)**

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { GOAL_VALUES } from '../../test/fixtures';
import { GoalSummary, goalSummarySpoken, goalSummaryText } from './goalSummary';

/** Espaces insécables ramenées à des espaces normales pour comparer. */
const plain = (text: string) => text.replace(/[  ]/g, ' ');

describe('goalSummary', () => {
  it('résumé court : kcal puis P, L, G', () => {
    expect(plain(goalSummaryText(GOAL_VALUES))).toBe('1 650 kcal · P 100 g · L 55 g · G 180 g');
  });
  it('ajoute les suppléments suivis qui ont un objectif', () => {
    expect(plain(goalSummaryText({ ...GOAL_VALUES, fiber: 30 }, ['fiber', 'salt']))).toBe(
      '1 650 kcal · P 100 g · L 55 g · G 180 g · Fibres 30 g',
    );
  });
  it('version lue : noms complets', () => {
    expect(plain(goalSummarySpoken(GOAL_VALUES))).toBe(
      '1 650 kcal, Protéines 100 g, Lipides 55 g, Glucides 180 g',
    );
  });
  it('le composant montre le résumé court et fait lire la version complète', () => {
    render(<GoalSummary values={GOAL_VALUES} />);
    expect(screen.getByText(/P 100 g/)).toHaveAttribute('aria-hidden');
    expect(screen.getByText(/Protéines 100 g/)).toHaveClass('sr-only');
  });
});
```

- [ ] **Étape 2 : lancer `npx vitest run src/features/settings/goalSummary.test.tsx`** — échec attendu (module absent).

- [ ] **Étape 3 : implémentation (`goalSummary.tsx`)**

```tsx
import { NUTRIENT_LABELS, type ExtraNutrient, type Nutrients } from '../../domain/nutrients';
import { formatNumber, formatNutrient } from '../../ui/format';

const MACRO_LETTERS = [
  ['protein', 'P'],
  ['fat', 'L'],
  ['carbs', 'G'],
] as const;

function parts(values: Nutrients, extras: readonly ExtraNutrient[], short: boolean): string[] {
  const list = [`${formatNumber(values.kcal)} kcal`];
  for (const [key, letter] of MACRO_LETTERS) {
    list.push(`${short ? letter : NUTRIENT_LABELS[key]} ${formatNutrient(key, values[key])} g`);
  }
  for (const key of extras) {
    const value = values[key];
    if (value != null) list.push(`${NUTRIENT_LABELS[key]} ${formatNutrient(key, value)} g`);
  }
  return list;
}

/** « 1 650 kcal · P 100 g · L 55 g · G 180 g », puis les suppléments suivis qui ont un objectif. */
export function goalSummaryText(values: Nutrients, extras: readonly ExtraNutrient[] = []): string {
  return parts(values, extras, true).join(' · ');
}

/** Même résumé pour les lecteurs d'écran : noms complets au lieu de « P », « L », « G ». */
export function goalSummarySpoken(
  values: Nutrients,
  extras: readonly ExtraNutrient[] = [],
): string {
  return parts(values, extras, false).join(', ');
}

/** Résumé visible court, version complète lue par les lecteurs d'écran. */
export function GoalSummary({
  values,
  extras = [],
}: {
  values: Nutrients;
  extras?: readonly ExtraNutrient[];
}) {
  return (
    <>
      <span aria-hidden>{goalSummaryText(values, extras)}</span>
      <span className="sr-only">{goalSummarySpoken(values, extras)}</span>
    </>
  );
}
```

`GoalsSettingsPage.tsx` : supprimer la fonction locale `goalSummary` et son import inutile (`NUTRIENT_LABELS`, `formatNumber`, `formatNutrient`, `ExtraNutrient`, `Nutrients` s'ils ne servent plus), importer `GoalSummary` depuis `./goalSummary`, puis remplacer `{goalSummary(current.values, extras)}` par `<GoalSummary values={current.values} extras={extras} />` et `{goalSummary(goal.values, extras)}` par `<GoalSummary values={goal.values} extras={extras} />`.

`SettingsPage.tsx` : `detail` de `SettingsLink` devient `detail?: ReactNode` (import de `type ReactNode` depuis `react`), le `goalDetail` devient

```tsx
  const goalDetail = current ? <GoalSummary values={current.values} /> : undefined;
```

et les imports `formatNutrient`, `formatNumber` disparaissent.

- [ ] **Étape 4 : `npx vitest run src/features/settings`** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src/features/settings
git commit -m "refactor(reglages): un seul résumé d'objectif, lu avec les noms complets" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 10 : formulaire d'objectifs (date, préremplissage, messages, journalisation)

**Fichiers :**
- Modifier : `src/features/goals/GoalForm.tsx`, `src/features/settings/GoalsSettingsPage.tsx`
- Tests : `src/features/goals/GoalForm.test.tsx`, `src/features/settings/GoalsSettingsPage.test.tsx`

- [ ] **Étape 1 : tests**

`GoalForm.test.tsx` (en reprenant le rendu existant du fichier) :

```tsx
  it('vérifie les champs extérieurs en même temps que les siens', async () => {
    const onSubmit = vi.fn();
    const validateExtra = vi.fn().mockReturnValue(false);
    render(
      <GoalForm
        defaultValues={DEFAULT_GOAL_INPUT}
        submitLabel="Valider"
        onSubmit={onSubmit}
        validateExtra={validateExtra}
      />,
    );
    await userEvent.clear(screen.getByLabelText('Énergie (kcal)'));
    await userEvent.click(screen.getByRole('button', { name: 'Valider' }));
    expect(validateExtra).toHaveBeenCalledTimes(1);
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveAccessibleDescription(/Saisis/);
    expect(onSubmit).not.toHaveBeenCalled();
  });
  it('signale chaque modification', async () => {
    const onEdit = vi.fn();
    render(
      <GoalForm
        defaultValues={DEFAULT_GOAL_INPUT}
        submitLabel="Valider"
        onSubmit={vi.fn()}
        onEdit={onEdit}
      />,
    );
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '1');
    expect(onEdit).toHaveBeenCalled();
  });
```

(si `TextField` ne relie pas l'erreur par `aria-describedby`, remplacer l'attente par `expect(screen.getByText(/Saisis/)).toBeInTheDocument()`.)

`GoalsSettingsPage.test.tsx` : ajouter `logError: vi.fn()` aux `mocks`, `vi.mock('../../ui/logError', () => ({ logError: mocks.logError }));`, `mocks.logError.mockReset();` dans `beforeEach`, puis :

```tsx
  it('préremplit avec l’objectif en vigueur à la date choisie', async () => {
    renderPage();
    const date = screen.getByLabelText('À partir du');
    await userEvent.clear(date);
    await userEvent.type(date, '2026-12-25');
    expect(screen.getByLabelText('Énergie (kcal)')).toHaveValue('1500');
  });
  it('signale la date manquante en même temps que les autres erreurs', async () => {
    renderPage();
    await userEvent.clear(screen.getByLabelText('À partir du'));
    await userEvent.clear(screen.getByLabelText('Énergie (kcal)'));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('Choisis une date.')).toBeInTheDocument();
    expect(screen.getByText(/^Saisis /)).toBeInTheDocument();
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it('efface « Objectifs enregistrés. » à la modification suivante', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Objectifs enregistrés.')).toBeInTheDocument();
    await userEvent.type(screen.getByLabelText('Protéines (g)'), '1');
    expect(screen.queryByText('Objectifs enregistrés.')).not.toBeInTheDocument();
  });
  it('un seul objectif, daté dans le futur, est « En vigueur »', () => {
    mocks.goals = { data: [NEXT], isError: false, refetch: vi.fn() };
    renderPage();
    expect(screen.getByRole('region', { name: 'En vigueur' })).toHaveTextContent(
      'il s’applique aussi aux jours précédents',
    );
    const history = screen.getByRole('region', { name: 'Historique' });
    expect(history).toHaveTextContent('En vigueur');
    expect(history).not.toHaveTextContent('À venir');
  });
  it('journalise une erreur inattendue d’enregistrement', async () => {
    const boom = new Error('boom');
    mocks.save.mockRejectedValueOnce(boom);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await screen.findByRole('alert');
    expect(mocks.logError).toHaveBeenCalledWith(boom, 'Enregistrement des objectifs');
  });
```

- [ ] **Étape 2 : lancer `npx vitest run src/features/goals src/features/settings`** — échecs attendus.

- [ ] **Étape 3 : implémentation**

`GoalForm.tsx`, props supplémentaires :

```tsx
  /**
   * Vérifie les champs hors du formulaire (date d'effet) en même temps que les siens, pour que
   * toutes les erreurs s'affichent ensemble ; `false` bloque l'envoi.
   */
  validateExtra?: () => boolean;
  /** Appelé à chaque modification d'un champ (efface un message « enregistré »). */
  onEdit?: () => void;
```

et le formulaire :

```tsx
    <form
      noValidate
      onChange={onEdit}
      onSubmit={(event) => {
        const extraValid = validateExtra?.() ?? true;
        void handleSubmit(async (values) => {
          if (extraValid) await onSubmit(values);
        })(event);
      }}
      className="flex flex-col gap-4"
    >
```

`GoalsSettingsPage.tsx` :
- imports : `DataError` depuis `../../data/errors`, `logError` depuis `../../ui/logError` ;
- état de la date : remplacer `const [date, setDate] = useState<string>(today);` par

```tsx
  // Pas de date choisie : aujourd'hui, qui suit minuit (useToday).
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const date = pickedDate ?? today;
```

- après `history` :

```tsx
  // Valeurs proposées : l'objectif en vigueur à la date choisie (aujourd'hui par défaut).
  const atDate = isIsoDate(date) ? goalForDate(list, date) : current;
```

- remplacer `handleSubmit` et ajouter `validateDate` :

```tsx
  function validateDate(): boolean {
    if (isIsoDate(date)) {
      setDateError(null);
      return true;
    }
    setDateError('Choisis une date.');
    return false;
  }

  async function handleSubmit(values: GoalFormOutput): Promise<void> {
    if (!isIsoDate(date)) return; // déjà signalé par validateDate
    setSaved(false);
    setFormError(null);
    try {
      await saveGoal.mutateAsync({ effectiveFrom: date, values });
      setSaved(true);
    } catch (error) {
      if (!(error instanceof DataError)) logError(error, 'Enregistrement des objectifs');
      setFormError(userMessage(error));
    }
  }
```

- dans `confirmDelete`, avant `setDeleteError(userMessage(error));` : `if (!(error instanceof DataError)) logError(error, 'Suppression d’un objectif');` ;
- carte « En vigueur » :

```tsx
          <p className="text-sm text-mut">
            {current.effectiveFrom > today
              ? `À partir du ${lowerFirst(longDate(current.effectiveFrom, today))} ; faute d’objectif plus ancien, il s’applique aussi aux jours précédents.`
              : `Depuis le ${lowerFirst(longDate(current.effectiveFrom, today))}`}
          </p>
```

- carte « Modifier » : la date passe au-dessus et hors du formulaire, qui se préremplit à la date choisie :

```tsx
      {current && atDate && (
        <SettingsCard title="Modifier" titleId={ids.edit}>
          {saved && <FormAlert tone="success">Objectifs enregistrés.</FormAlert>}
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <TextField
            label="À partir du"
            type="date"
            value={date}
            onChange={(event) => {
              setPickedDate(event.target.value);
              setDateError(null);
              setSaved(false);
            }}
            hint={dateHint}
            error={dateError ?? undefined}
          />
          <GoalForm
            // Remonté quand l'objectif de la date choisie change : ses valeurs sont proposées.
            key={`${atDate.effectiveFrom}|${extras.join(',')}`}
            defaultValues={goalToInput(atDate.values)}
            extras={extras}
            submitLabel="Enregistrer"
            validateExtra={validateDate}
            onEdit={() => setSaved(false)}
            onSubmit={handleSubmit}
          />
        </SettingsCard>
      )}
```

- badge de l'historique :

```tsx
            const badge =
              goal === current ? 'En vigueur' : goal.effectiveFrom > today ? 'À venir' : null;
```

- [ ] **Étape 4 : relancer les tests** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src/features/goals src/features/settings
git commit -m "fix(objectifs): valeurs de la date choisie, date vérifiée avec le reste, message effacé à la modification" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 11 : une seule version des règles de saisie numérique

**Fichiers :**
- Modifier : `src/features/goals/goalSchema.ts`
- Tests : `src/features/goals/goalSchema.test.ts`, et tout test qui attend les anciens messages

- [ ] **Étape 1 : tests**

Lister les anciens messages : `grep -rn "Saisis les \|ou laisse vide" src`. Dans les tests trouvés (`goalSchema.test.ts`, `GoalForm.test.tsx`, `OnboardingPage.test.tsx`…), remplacer « Saisis les kcal. », « Saisis les protéines. », « Saisis les lipides. », « Saisis les glucides. » par « Saisis une valeur. », et « Doit être supérieur à 0, ou laisse vide. » par « Doit être supérieur à 0. ». Ajouter à `goalSchema.test.ts` :

```ts
  it('accepte un séparateur décimal final, comme les autres champs', () => {
    expect(goalSchema.parse({ ...base, protein: '100,' }).protein).toBe(100);
  });
```

(`base` est l'objet de saisie valide déjà défini dans le fichier ; le créer sinon : `{ kcal: '1650', protein: '100', fat: '55', carbs: '180' }`.)

- [ ] **Étape 2 : lancer `npx vitest run src/features/goals src/features/onboarding`** — échecs attendus (anciens messages produits).

- [ ] **Étape 3 : implémentation (`goalSchema.ts`)** — remplacer tout ce qui précède `export type GoalFormInput` par :

```ts
import { z } from 'zod';
import { MAX_NUTRIENT_VALUE } from '../../domain/limits';
import type { Nutrients } from '../../domain/nutrients';
import { amountToText } from '../../ui/numberInput';
import { amount, requiredAmount } from '../shared/amountSchema';

/**
 * Mêmes règles et messages que tous les champs numériques (`parseAmount`) : kcal entières,
 * grammes à une décimale (numeric(7, 1)), strictement positifs et au plus 9 999.
 */
const KCAL = { decimals: 0, max: MAX_NUTRIENT_VALUE, positive: true } as const;
const GRAMS = { decimals: 1, max: MAX_NUTRIENT_VALUE, positive: true } as const;

/** Saisie d'objectifs : chaînes du formulaire (virgule acceptée) → nombres. Supplément vide : sans objectif. */
export const goalSchema = z.object({
  kcal: requiredAmount(KCAL),
  protein: requiredAmount(GRAMS),
  fat: requiredAmount(GRAMS),
  carbs: requiredAmount(GRAMS),
  fiber: amount(GRAMS).default(null),
  sugars: amount(GRAMS).default(null),
  salt: amount(GRAMS).default(null),
  sat_fat: amount(GRAMS).default(null),
});
```

(le reste du fichier — types, `DEFAULT_GOAL_INPUT`, `goalToInput` — ne change pas ; `formatNumber` n'est plus importé).

- [ ] **Étape 4 : suite complète et `npm run typecheck`** — succès attendu. Si `.default(null)` ne compile pas, écrire `z.string().optional().transform((text, ctx) => …)` en réutilisant `parseAmount(text ?? '', GRAMS)`.

- [ ] **Étape 5 : commit**

```bash
git add src/features
git commit -m "refactor(objectifs): règles et messages numériques communs à tous les formulaires" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 12 : sous-page Suivi (message et journalisation)

**Fichiers :**
- Modifier : `src/features/settings/TrackingSettingsPage.tsx`
- Test : `src/features/settings/TrackingSettingsPage.test.tsx`

- [ ] **Étape 1 : tests**

Ajouter `logError: vi.fn()` aux `mocks`, `vi.mock('../../ui/logError', () => ({ logError: mocks.logError }));`, `mocks.logError.mockReset();` dans `beforeEach`, puis :

```tsx
  it('efface « Réglages enregistrés. » à la modification suivante', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Réglages enregistrés.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Sel' }));
    expect(screen.queryByText('Réglages enregistrés.')).not.toBeInTheDocument();
  });
  it('journalise une erreur inattendue d’enregistrement', async () => {
    const boom = new Error('boom');
    mocks.update.mockRejectedValueOnce(boom);
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    await screen.findByRole('alert');
    expect(mocks.logError).toHaveBeenCalledWith(boom, 'Enregistrement du suivi');
  });
```

- [ ] **Étape 2 : lancer le fichier de test** — échecs attendus.

- [ ] **Étape 3 : implémentation** — `<form noValidate onChange={() => setSaved(false)} onSubmit={onSubmit} …>` ; dans le `catch` : `if (!(error instanceof DataError)) logError(error, 'Enregistrement du suivi');` avant `setFormError(…)` (imports `DataError`, `logError`).

- [ ] **Étape 4 : relancer** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src/features/settings
git commit -m "fix(suivi): message effacé à la modification, erreurs inattendues journalisées" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 13 : panneaux occupés, archivage expliqué, favoris illisibles journalisés

**Fichiers :**
- Modifier : `src/ui/Sheet.tsx`, `src/ui/ConfirmDialog.tsx`, `src/features/foods/FoodSheet.tsx`, `src/features/account/DeleteAccountSheet.tsx`, `src/features/favorites/FavoritesPage.tsx`, `src/features/entry/FavoritePicker.tsx`
- Créer : `src/features/shared/useLogUnreadableFavorites.ts` (+ test)
- Tests : `src/ui/Sheet.test.tsx`, `src/features/foods/FoodSheet.test.tsx`

- [ ] **Étape 1 : tests**

`Sheet.test.tsx` :

```tsx
  it('occupé : bouton Fermer désactivé, Échap et fond sans effet', async () => {
    const onClose = vi.fn();
    render(
      <Sheet open busy title="Ajouter" onClose={onClose}>
        <button>premier</button>
      </Sheet>,
    );
    expect(screen.getByRole('button', { name: 'Fermer' })).toBeDisabled();
    await userEvent.keyboard('{Escape}');
    await userEvent.click(document.querySelector('[data-sheet-backdrop]') as HTMLElement);
    expect(onClose).not.toHaveBeenCalled();
  });
```

`FoodSheet.test.tsx` : les textes attendus deviennent
- `'« Flocons d’avoine » archivé. Coche « Afficher les aliments archivés » pour le retrouver.'`
- `'« Flocons d’avoine » est utilisé dans tes repas ou tes favoris : il a été archivé. Coche « Afficher les aliments archivés » pour le retrouver.'`

`src/features/shared/useLogUnreadableFavorites.test.ts` :

```ts
import { renderHook } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { useLogUnreadableFavorites } from './useLogUnreadableFavorites';

const logError = vi.hoisted(() => vi.fn());
vi.mock('../../ui/logError', () => ({ logError }));

beforeEach(() => logError.mockReset());

describe('useLogUnreadableFavorites', () => {
  it('journalise une fois les favoris illisibles', () => {
    const list = [{ id: 'f1', name: 'Petit-déj' }];
    const { rerender } = renderHook(({ items }) => useLogUnreadableFavorites(items), {
      initialProps: { items: list },
    });
    rerender({ items: [...list] });
    expect(logError).toHaveBeenCalledTimes(1);
    expect(logError).toHaveBeenCalledWith(expect.any(Error), 'Favoris illisibles');
  });
  it('ne journalise rien sans favori illisible', () => {
    renderHook(() => useLogUnreadableFavorites([]));
    renderHook(() => useLogUnreadableFavorites(undefined));
    expect(logError).not.toHaveBeenCalled();
  });
});
```

- [ ] **Étape 2 : lancer `npx vitest run src/ui/Sheet.test.tsx src/features/foods src/features/shared`** — échecs attendus.

- [ ] **Étape 3 : implémentation**

`Sheet.tsx` : prop `busy?: boolean` (« Envoi en cours : le panneau ne se ferme pas (bouton désactivé, Échap et fond sans effet). »). Garder sa valeur dans une référence lue par l'écouteur clavier :

```tsx
  const busyRef = useRef(busy);
  useEffect(() => {
    onCloseRef.current = onClose;
    busyRef.current = busy;
  });
```

Dans `onKeyDown`, Échap : `if (!busyRef.current) onCloseRef.current();` (garder `event.preventDefault()`). Fond : `onClick={busy ? undefined : onClose}`. Bouton Fermer : `disabled={busy}` et classes `disabled:cursor-not-allowed disabled:opacity-40`.

`ConfirmDialog.tsx` : `<Sheet … busy={pending} onClose={onClose}>` (au lieu de `onClose={pending ? () => {} : onClose}`).

Appelants : `FoodSheet` → `busy={isSubmitting || archiving}` et `onClose={onClose}` ; `DeleteAccountSheet` → `busy={pending}` et `onClose={close}` ; panneau de renommage de `FavoritesPage` → `busy={isSubmitting}` et `onClose={onClose}`.

`FoodSheet.tsx`, messages :

```tsx
const FIND_ARCHIVED = 'Coche « Afficher les aliments archivés » pour le retrouver.';
```

```tsx
        message: food.archived
          ? `« ${food.name} » désarchivé.`
          : `« ${food.name} » archivé. ${FIND_ARCHIVED}`,
```

```tsx
            : `« ${food.name} » est utilisé dans tes repas ou tes favoris : il a été archivé. ${FIND_ARCHIVED}`,
```

(libellé de la case de `FoodsPage` : « Afficher les aliments archivés ».)

`useLogUnreadableFavorites.ts` :

```ts
import { useEffect } from 'react';
import { logError } from '../../ui/logError';

/** Journalise (une fois par liste) les favoris illisibles que `favoritesRepo.list()` a mis à part. */
export function useLogUnreadableFavorites(
  unreadable: readonly { id: string; name: string }[] | undefined,
): void {
  const ids = unreadable?.map((favorite) => favorite.id).join(',') ?? '';
  useEffect(() => {
    if (ids === '') return;
    logError(new Error(`Favoris mal formés en base : ${ids}`), 'Favoris illisibles');
  }, [ids]);
}
```

L'appeler en tête de `FavoritesPage` et de `FavoritePicker`, avant tout retour anticipé : `useLogUnreadableFavorites(favorites.data?.unreadable);`.

- [ ] **Étape 4 : suite complète** — succès attendu.

- [ ] **Étape 5 : commit**

```bash
git add src
git commit -m "fix(panneaux): fermeture bloquée pendant un envoi, archivage expliqué, favoris illisibles journalisés" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 14 : export CSV complet et aide Excel, point de contrôle C

**Fichiers :**
- Modifier : `src/features/account/exportFiles.ts`, `src/features/account/AccountPage.tsx`
- Tests : `src/features/account/exportFiles.test.ts`, `src/features/account/AccountPage.test.tsx`

- [ ] **Étape 1 : tests (`exportFiles.test.ts`)**

Définir `const META = { email: 'theo@exemple.fr', exportedAt: '2026-12-10T08:00:00.000Z' };`, passer `META` en second argument à chaque appel de `buildCsvFiles` et `buildCsvZip`, puis :
- liste des fichiers attendue : `['a_propos.csv', 'profil.csv', 'objectifs.csv', 'aliments.csv', 'repas.csv', 'lignes_de_repas.csv', 'favoris.csv']` ;
- `buildCsvZip` : `toHaveLength(7)` ;
- nouveau test :

```ts
  it('a_propos.csv donne l’app, la date d’export et l’email, comme le JSON', () => {
    expect(buildCsvFiles(DATA, META)['a_propos.csv']).toBe(
      '﻿app,exported_at,email\r\nNutriSuivi,2026-12-10T08:00:00.000Z,theo@exemple.fr\r\n',
    );
  });
```

`AccountPage.test.tsx` :

```tsx
  it('explique comment ouvrir les CSV dans Excel', () => {
    renderPage();
    expect(screen.getByText(/Données › À partir d’un fichier texte\/CSV/)).toBeInTheDocument();
  });
```

(`renderPage` désigne le rendu standard du fichier.)

- [ ] **Étape 2 : lancer `npx vitest run src/features/account`** — échecs attendus.

- [ ] **Étape 3 : implémentation**

`exportFiles.ts` :

```ts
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
  const about = toCsv([{ app: 'NutriSuivi', exported_at: meta.exportedAt, email: meta.email }], [
    'app',
    'exported_at',
    'email',
  ]);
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

export async function buildCsvZip(data: AccountExport, meta: ExportMeta): Promise<Blob> {
  // Copie dans un ArrayBuffer ordinaire : le type de `zipSync` n'est pas un BlobPart pour TypeScript.
  return new Blob([new Uint8Array(await zipFiles(buildCsvFiles(data, meta)))], {
    type: 'application/zip',
  });
}
```

`AccountPage.tsx` : construire `const meta = { email, exportedAt: now.toISOString() };` et appeler `buildJsonExport(data, meta)` / `await buildCsvZip(data, meta)`. Sous le paragraphe d'introduction de « Mes données » :

```tsx
        <p className="text-sm text-mut">
          Dans Excel, ouvre les CSV par Données › À partir d’un fichier texte/CSV : ils utilisent la
          virgule comme séparateur et le point comme décimale.
        </p>
```

- [ ] **Étape 4 : relancer** — succès attendu.

- [ ] **Étape 5 : point de contrôle C** — suite complète, lint, typecheck, Prettier, `npm run build`, `npm run check:secrets`.

- [ ] **Étape 6 : commit**

```bash
git add src/features/account
git commit -m "feat(export): le zip CSV donne la date d'export et l'email, aide pour Excel" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

# Partie D — Typographie et clôture

### Tâche 15 : espaces insécables dans toute l'interface

**Fichiers :**
- Créer : `src/test/typography.test.ts`
- Modifier : `eslint.config.js`, tous les fichiers `src/**/*.{ts,tsx}` concernés (par script), `src/features/report/KcalChart.tsx`

- [ ] **Étape 1 : garde (`src/test/typography.test.ts`)**

```ts
import { describe, expect, it } from 'vitest';

const SOURCES = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Espaces normales interdites dans le code (les commentaires et les lignes `typo-ok` sont ignorés). */
const RULES: readonly { name: string; pattern: RegExp }[] = [
  { name: 'espace normale avant %', pattern: /[\d}] %/ },
  { name: 'espace normale avant une unité', pattern: /[\d}] (?:g|kcal|j|ml)(?![\p{L}\d_-])/u },
  { name: 'espace normale après «', pattern: /« / },
  { name: 'espace normale avant »', pattern: / »/ },
];

function isComment(line: string): boolean {
  const text = line.trim();
  return ['//', '*', '/*', '{/*'].some((start) => text.startsWith(start));
}

describe('typographie', () => {
  it('espaces insécables avant les unités et dans les guillemets', () => {
    const problems = Object.entries(SOURCES).flatMap(([file, text]) =>
      text.split('\n').flatMap((line, index) =>
        isComment(line) || line.includes('typo-ok')
          ? []
          : RULES.filter(({ pattern }) => pattern.test(line)).map(
              ({ name }) => `${file}:${index + 1} ${name}`,
            ),
      ),
    );
    expect(problems).toEqual([]);
  });
});
```

- [ ] **Étape 2 : lancer `npx vitest run src/test/typography.test.ts`** — échec attendu, avec la liste des lignes.

- [ ] **Étape 3 : conversion par script.** Créer `scripts/tmp-typo.mjs` (fichier temporaire, non commité) :

```js
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const NBSP = ' ';
const NNBSP = ' ';

function walk(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return walk(path);
    return /\.(ts|tsx)$/.test(name) ? [path] : [];
  });
}

function isComment(line) {
  const text = line.trim();
  return ['//', '*', '/*', '{/*'].some((start) => text.startsWith(start));
}

let changed = 0;
for (const file of walk('src')) {
  const before = readFileSync(file, 'utf8');
  const after = before
    .split('\n')
    .map((line) =>
      isComment(line) || line.includes('typo-ok')
        ? line
        : line
            .replace(/([\d}]) %/g, `$1${NNBSP}%`)
            .replace(/([\d}]) (g|kcal|j|ml)(?![\p{L}\d_-])/gu, `$1${NBSP}$2`)
            .replace(/« /g, `«${NNBSP}`)
            .replace(/ »/g, `${NNBSP}»`),
    )
    .join('\n');
  if (after !== before) {
    writeFileSync(file, after);
    changed += 1;
    console.log(file);
  }
}
console.log(`${changed} fichiers modifiés`);
```

Lancer `node scripts/tmp-typo.mjs`, puis supprimer `scripts/tmp-typo.mjs`. Le script traite aussi les tests, pour que leurs chaînes exactes suivent les sources.

- [ ] **Étape 4 : cas que le script ne voit pas.** Lancer :

```bash
grep -rnE "' (g|kcal|%)\b|\{' '\}$" src --include=*.tsx --include=*.ts | grep -v "\.test\."
```

et convertir chaque texte affiché trouvé, au minimum :
- `KcalChart.tsx` : `</span>{' '}` suivi de `kcal` sur la ligne suivante devient `</span>{NBSP}kcal` (import `NBSP` depuis `../../ui/typography`) ;
- tout `' g · …'` ou `' %'` qui suit une valeur affichée : `${NBSP}g` / `${NNBSP}%`.

Laisser les espaces normales des chaînes qui ne suivent pas un nombre (« Valeurs pour » est suivi de « 100 g », déjà converti).

- [ ] **Étape 5 : ESLint.** Dans `eslint.config.js`, bloc `files: ['**/*.{ts,tsx}']`, ajouter aux `rules` :

```js
      // Espaces insécables littérales voulues dans les textes (typographie française, plan 7).
      'no-irregular-whitespace': [
        'error',
        { skipStrings: true, skipTemplates: true, skipJSXText: true, skipComments: false },
      ],
```

- [ ] **Étape 6 : vérification** — suite complète, `npm run lint`, `npm run typecheck`, `npx prettier --check .`. Relire `git diff --stat` puis un échantillon du diff : seuls des textes affichés, messages d'erreur et commentaires de fin de ligne doivent changer, jamais une expression de calcul.

- [ ] **Étape 7 : commit**

```bash
git add src eslint.config.js
git commit -m "fix(typo): espaces insécables avant les unités, les pourcentages et dans les guillemets" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

### Tâche 16 : documentation, vérification visuelle, revue finale

**Fichiers :**
- Modifier : `README.md`, `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md`, `CLAUDE.md`

- [ ] **Étape 1 : vérification dans le navigateur** (`preview_start` `app`, ou `npm run dev`), à 375 px, en clair puis en sombre, sur un compte de démonstration du propriétaire ou des écrans non connectés quand c'est possible : Historique (calendrier, survol, focus clavier, « 1er », tuiles « Meilleure série »), Bilan (pastilles de la série, légendes, répartition), écran Jour (anneaux lipides et glucides en clair), Réglages › Objectifs (date au-dessus, préremplissage), Mes aliments (toast d'archivage). Noter dans le compte rendu ce qui n'a pas pu être vu connecté.

- [ ] **Étape 2 : documentation**
- feuille de route : ligne « 7 — Passe de finition » dans le tableau (lien vers ce plan), marquer « ✅ traité au plan 7 » chaque point couvert par les tâches 1 à 15, garder les points du §15 des décisions comme reportés ;
- README : tableau des plans (7), phrase d'état ;
- `CLAUDE.md` : état et prochaine étape (test réel du plan 7 par le propriétaire, puis tag `plan-7-finition` et fusion, puis CAPTCHA et page Confidentialité avant toute diffusion publique).

- [ ] **Étape 3 : point de contrôle final** — `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`, `npm run build`, `npm run check:secrets`.

- [ ] **Étape 4 : commit**

```bash
git add README.md CLAUDE.md docs
git commit -m "docs: plan 7 exécuté, en attente du test réel" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Étape 5 : revue finale** (superpowers:requesting-code-review) sur `main..feat/plan-7-finition`, corrections, puis test réel par le propriétaire avant tag et fusion.
