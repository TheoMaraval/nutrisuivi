# Plan 5 — Réglages et RGPD : plan d'implémentation

> **Pour les agents :** sous-compétence requise : superpowers:subagent-driven-development (recommandée) ou superpowers:executing-plans, tâche par tâche. Les étapes utilisent des cases à cocher (`- [ ]`).

**Objectif :** rendre réglables depuis l'app les objectifs (historisés), les tolérances, les nutriments suivis, les aliments et les favoris, et donner à chaque utilisateur ses droits RGPD (changement de mot de passe, export JSON/CSV, suppression du compte).

**Architecture :** l'onglet Réglages devient un sommaire qui mène à des sous-pages (`/reglages/objectifs`, `/reglages/suivi`, `/reglages/aliments`, `/reglages/favoris`, `/reglages/compte`, `/reglages/mot-de-passe`), toutes sous `AppShell`. Les écrans ne parlent à Supabase que par `src/data/` (repositories + hooks TanStack Query). Une seule migration : la fonction `delete_food` (archive un aliment cité, supprime sinon). L'export lit toutes les tables par pages de 1 000 lignes et produit un JSON ou un zip de CSV (bibliothèque `fflate`).

**Stack :** React 19, TypeScript strict, React Router (hash), TanStack Query 5, React Hook Form + Zod 4, Supabase JS 2, Vitest + Testing Library, `fflate` (nouveau, zip côté navigateur).

**Spec :** [`docs/superpowers/specs/2026-12-08-nutrisuivi-design.md`](../specs/2026-12-08-nutrisuivi-design.md) §2 (point 8), §4, §5.5, §6 (Réglages, Mes aliments), §8 (Droits), §13.4 et §13.8. **Feuille de route :** points « Plan 5 » de [`2026-12-08-nutrisuivi-roadmap.md`](2026-12-08-nutrisuivi-roadmap.md).

---

## Découpage et livraisons

Le plan a trois parties. Chacune se termine par un point de contrôle : suite complète verte, revue, puis **test réel possible par le propriétaire et publication indépendante** (décision du propriétaire : la modification des objectifs doit pouvoir sortir seule, en premier).

| Partie | Tâches | Livrable |
|---|---|---|
| A — Objectifs et suivi | 1 à 8 | Sommaire des Réglages, objectifs historisés modifiables (date d'effet, suppléments), tolérances, nutriments suivis, suppléments dans la saisie rapide |
| B — Aliments et favoris | 9 à 15 | Migration `delete_food`, Mes aliments (recherche, catégories, création, édition, archivage, suppression), Mes favoris (renommer, supprimer, favoris illisibles) |
| C — Compte et RGPD | 16 à 21 | Changement de mot de passe, export JSON / CSV, suppression du compte, page Confidentialité, renvoi de l'email de confirmation, avertissement de bascule de compte, documentation |

## Décisions de conception

1. **Sous-pages plutôt qu'un long écran.** `SettingsPage` est un sommaire (objectif en vigueur résumé, liens). Chaque sous-page a un titre `h1`, un lien « Réglages » de retour (`SettingsSubpage`) et reste sous `AppShell` (barre d'onglets visible). L'onglet Réglages est actif sur toute URL qui commence par `/reglages`.
2. **Objectifs historisés (spec §5.5).** Enregistrer crée l'objectif à la date d'effet choisie (aujourd'hui par défaut) ou remplace celui de cette date (`upsert` existant). L'historique liste les objectifs du plus récent au plus ancien, marque « En vigueur » et « À venir », et permet d'en supprimer un tant qu'il en reste au moins deux (sinon le compte repartirait au premier lancement). Une suppression demande confirmation.
3. **Objectifs des suppléments.** Les champs des nutriments supplémentaires *activés* apparaissent dans le formulaire d'objectifs ; vide = « sans objectif » (`null`), sinon > 0. Un objectif de supplément à 0 reste possible en base (anciennes données) : `MacroAverages` le traite comme absent (point de la feuille de route).
4. **Tolérances et nutriments suivis** dans une même sous-page « Suivi » : deux entiers de 1 à 50 % (contrainte SQL) et quatre cases. L'enregistrement remplace le profil en cache (`setQueryData`) puis le relit : calendrier, bandeau et bilan se recolorent sans recharger.
5. **`profiles.update` filtre sur `user_id`** : Supabase refuse les `UPDATE` sans `WHERE` (extension `safeupdate`), la RLS ne suffit pas comme filtre.
6. **Suppression d'un aliment = fonction SQL `delete_food`.** Si l'aliment est cité par une ligne de repas ou par un favori, il est archivé (les favoris restent applicables, les repas gardent leur lien) ; sinon il est supprimé. Cela règle le point de la feuille de route sur `favorite_meals.items` sans clé étrangère. La réponse (`archived` / `deleted`) est annoncée à l'utilisateur.
7. **Mes aliments** montre aussi les aliments archivés sur demande (case « Afficher les archivés ») ; un aliment archivé se désarchive. Les quatre suppléments sont toujours éditables dans la fiche d'un aliment (valeurs facultatives).
8. **Favoris illisibles.** `favoritesRepo.list()` ne lève plus d'erreur pour une ligne mal formée : il renvoie `{ favorites, unreadable }`. Le sélecteur de favoris n'affiche que les lisibles ; Mes favoris liste aussi les illisibles, avec un bouton « Supprimer ».
9. **Changement de mot de passe depuis les Réglages** : nouvelle page `/reglages/mot-de-passe`, hors de `RequireRecovery`. Le mot de passe actuel est vérifié (`signInWithPassword`, même utilisateur : le cache n'est pas vidé) avant `updateUser`. Un appareil resté ouvert ne suffit donc pas à changer le mot de passe.
10. **Export (spec §8).** JSON : un fichier `nutrisuivi-export-AAAA-MM-JJ.json` avec `exportedAt` et les lignes brutes de chaque table (colonnes de la base). CSV : un zip `nutrisuivi-export-AAAA-MM-JJ.zip` avec un fichier par table (`profil.csv`, `objectifs.csv`, `aliments.csv`, `repas.csv`, `lignes_de_repas.csv`, `favoris.csv`), CSV RFC 4180 (séparateur virgule, point décimal, fin de ligne CRLF, UTF-8 avec BOM pour Excel). L'en-tête est écrit même si la table est vide. Chaque table est lue par pages de 1 000 lignes (limite de PostgREST).
11. **Suppression du compte (spec §8) : double confirmation.** Un bouton ouvre un panneau qui explique les conséquences et demande d'écrire `SUPPRIMER` ; seul ce texte active « Supprimer définitivement ». Après `delete_my_account`, la session locale est fermée et la page de connexion affiche « Ton compte et toutes tes données ont été supprimés. » (drapeau en `sessionStorage`, lu sans effet de bord au rendu).
12. **Renvoi de l'email de confirmation** : quand la connexion échoue avec `email_not_confirmed`, la page de connexion propose « Renvoyer l'email de confirmation » (`auth.resend`, type `signup`).
13. **Lien d'email ouvert en étant connecté** : `EmailLinkPage` prévient « Tu es connecté avec … ; si ce lien concerne un autre compte, tu basculeras sur celui-ci. » avant le clic (on ne peut pas savoir à l'avance à quel compte appartient le lien).
14. **Hors périmètre** : CAPTCHA Turnstile (compte Cloudflare et réglages du tableau de bord à la charge du propriétaire, avant diffusion publique), passe de finition et d'accessibilité des plans 4 et 6.
15. **Design.** Tokens de `src/styles/tokens.css`, composants de `src/ui/`, cartes `rounded-card bg-card p-4 shadow-card`, cibles de 44 px minimum, focus visible, aucun emoji. Chaque écran est vérifié en clair et en sombre, à 375 px (compétence UI UX Pro Max pour les choix visuels).

## Structure des fichiers

Créés :
- `src/ui/ConfirmDialog.tsx` (+ test) — panneau de confirmation générique (spec §3 l'annonce dans `ui/`).
- `src/ui/download.ts` (+ test) — téléchargement d'un `Blob`.
- `src/domain/csv.ts` (+ test) — sérialisation CSV RFC 4180.
- `src/data/accountRepo.ts` (+ test) — export brut paginé, suppression du compte.
- `src/features/settings/SettingsSubpage.tsx` — mise en page commune des sous-pages.
- `src/features/settings/GoalsSettingsPage.tsx` (+ test) — objectifs et historique.
- `src/features/settings/TrackingSettingsPage.tsx` (+ test), `trackingSchema.ts` (+ test) — tolérances et suppléments.
- `src/features/shared/amountSchema.ts` (+ test) — champ numérique texte → nombre pour Zod.
- `src/features/foods/foodSchema.ts` (+ test), `FoodSheet.tsx` (+ test), `FoodsPage.tsx` (+ test).
- `src/features/favorites/FavoritesPage.tsx` (+ test).
- `src/features/account/AccountPage.tsx` (+ test), `DeleteAccountSheet.tsx` (+ test), `exportFiles.ts` (+ test), `accountDeleted.ts` (+ test), `ChangePasswordPage.tsx` (+ test).
- `supabase/migrations/20261209000007_delete_food.sql`.

Modifiés : `src/app/routes.tsx`, `src/app/TabBar.tsx` (+ test), `src/features/settings/SettingsPage.tsx` (+ test), `src/features/goals/goalSchema.ts`, `GoalForm.tsx` (+ tests), `src/data/goalsRepo.ts`, `profileRepo.ts`, `foodsRepo.ts`, `favoritesRepo.ts`, `authRepo.ts`, `errors.ts`, `repos.ts`, `queries.ts` (+ tests), `src/domain/foods.ts` (+ test), `src/features/entry/quickEntrySchema.ts`, `QuickEntryForm.tsx`, `EntryForm.tsx`, `FavoritePicker.tsx` (+ tests), `src/features/report/MacroAverages.tsx` (+ test), `src/features/auth/LoginPage.tsx`, `EmailLinkPage.tsx`, `schemas.ts` (+ tests), `src/features/privacy/PrivacyPage.tsx` (+ test), `src/data/database.types.ts`, `scripts/verify-rls.ts`, `README.md`, feuille de route, `CLAUDE.md`.

## Règles communes à toutes les tâches

- TDD : écrire le test, le voir échouer, implémenter, le voir passer.
- Avant chaque commit : `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`. Au point de contrôle de chaque partie, en plus : `npm run build` puis `npm run check:secrets`.
- Interface en français, tutoiement, apostrophe typographique `’` dans les textes affichés (comme le code existant).
- Les tests de pages simulent `../../data/queries` (et `../../data/repos` si besoin) avec `vi.mock`, comme `HistoryPage.test.tsx` et `SettingsPage.test.tsx`.
- Commits en français, style `type(portée): …`, terminés par `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.
- Aucune journalisation hors de `logError` (`src/ui/logError.ts`) : la règle ESLint `no-console` s'applique à tout `src/`.

---

# Partie A — Objectifs et suivi

### Tâche 1 : objectifs des nutriments supplémentaires dans le schéma et le formulaire

**Fichiers :**
- Modifier : `src/features/goals/goalSchema.ts`, `src/features/goals/GoalForm.tsx`
- Tests : `src/features/goals/goalSchema.test.ts`, `src/features/goals/GoalForm.test.tsx`

- [ ] **Étape 1 : tests du schéma (à ajouter à `goalSchema.test.ts`)**

```ts
import { goalToInput } from './goalSchema';

describe('goalSchema — suppléments', () => {
  const base = { kcal: '1650', protein: '100', fat: '55', carbs: '180' };

  it('un supplément vide ou absent vaut null', () => {
    const parsed = goalSchema.parse({ ...base, fiber: '' });
    expect(parsed).toEqual({
      kcal: 1650,
      protein: 100,
      fat: 55,
      carbs: 180,
      fiber: null,
      sugars: null,
      salt: null,
      sat_fat: null,
    });
  });
  it('accepte un supplément décimal à virgule', () => {
    expect(goalSchema.parse({ ...base, fiber: '30,5' }).fiber).toBe(30.5);
  });
  it.each([
    ['abc', 'Nombre invalide.'],
    ['1,25', 'Une décimale maximum.'],
    ['0', 'Doit être supérieur à 0, ou laisse vide.'],
    ['10000', '9 999 maximum.'],
  ])('refuse « %s » pour un supplément', (fiber, message) => {
    const result = goalSchema.safeParse({ ...base, fiber });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({ path: ['fiber'], message });
  });
});

describe('goalToInput', () => {
  it('reprend les valeurs d’un objectif en texte de formulaire', () => {
    expect(
      goalToInput({ kcal: 1650, protein: 100, fat: 55.5, carbs: 180, fiber: 30, salt: null }),
    ).toEqual({
      kcal: '1650',
      protein: '100',
      fat: '55,5',
      carbs: '180',
      fiber: '30',
      sugars: '',
      salt: '',
      sat_fat: '',
    });
  });
});
```

Le message « 9 999 maximum. » utilise l'espace insécable étroite de `formatNumber` : reprendre la valeur exacte avec `` `${formatNumber(MAX_NUTRIENT_VALUE)} maximum.` `` dans le test si l'égalité de chaîne échoue.

- [ ] **Étape 2 : lancer `npx vitest run src/features/goals/goalSchema.test.ts`** — échec attendu (`goalToInput` n'existe pas, `fiber` absent de la sortie).

- [ ] **Étape 3 : implémentation dans `goalSchema.ts`**

Ajouter, après `positive` :

```ts
import { EXTRA_NUTRIENTS, type ExtraNutrient, type Nutrients } from '../../domain/nutrients';
import { amountToText } from '../../ui/numberInput';

/** Objectif d'un nutriment supplémentaire : vide (ou absent) = sans objectif, sinon > 0. */
function optionalPositive() {
  return z
    .string()
    .optional()
    .transform((text, ctx) => {
      const value = (text ?? '').trim();
      if (value === '') return null;
      const issue = (message: string) => {
        ctx.addIssue({ code: 'custom', message });
        return z.NEVER;
      };
      if (!DECIMAL.test(value)) return issue('Nombre invalide.');
      if (!ONE_DECIMAL.test(value)) return issue('Une décimale maximum.');
      const amount = Number(value.replace(',', '.'));
      if (amount <= 0) return issue('Doit être supérieur à 0, ou laisse vide.');
      if (amount > MAX_NUTRIENT_VALUE) {
        return issue(`${formatNumber(MAX_NUTRIENT_VALUE)} maximum.`);
      }
      return amount;
    });
}
```

Remplacer `goalSchema`, `DEFAULT_GOAL_INPUT` et ajouter `goalToInput` :

```ts
/** Saisie d'objectifs : chaînes du formulaire (virgule acceptée) → nombres. */
export const goalSchema = z.object({
  kcal: positive('les kcal', { integer: true }),
  protein: positive('les protéines'),
  fat: positive('les lipides'),
  carbs: positive('les glucides'),
  fiber: optionalPositive(),
  sugars: optionalPositive(),
  salt: optionalPositive(),
  sat_fat: optionalPositive(),
});

export type GoalFormInput = z.input<typeof goalSchema>;
export type GoalFormOutput = z.output<typeof goalSchema>;

export const DEFAULT_GOAL_INPUT: GoalFormInput = {
  kcal: '1650',
  protein: '100',
  fat: '55',
  carbs: '180',
  fiber: '',
  sugars: '',
  salt: '',
  sat_fat: '',
};

/** Texte de formulaire d'un objectif existant (préremplissage). */
export function goalToInput(values: Nutrients): GoalFormInput {
  const extras = Object.fromEntries(
    EXTRA_NUTRIENTS.map((key) => [key, amountToText(values[key] ?? null)]),
  ) as Record<ExtraNutrient, string>;
  return {
    kcal: String(values.kcal),
    protein: amountToText(values.protein),
    fat: amountToText(values.fat),
    carbs: amountToText(values.carbs),
    ...extras,
  };
}
```

`GoalFormOutput` est assignable à `Nutrients` (suppléments `number | null`) : `useSaveGoal` et `OnboardingPage` ne changent pas.

- [ ] **Étape 4 : relancer le test du schéma** — vert. Les anciens tests qui comparent la sortie complète du schéma (`goalSchema.test.ts`, et les appels attendus de `useSaveGoal` dans `OnboardingPage.test.tsx`) reçoivent désormais aussi `fiber`, `sugars`, `salt` et `sat_fat` à `null` : les adapter (`expect.objectContaining` ou ajout des quatre clés).

- [ ] **Étape 5 : tests du formulaire (à ajouter à `GoalForm.test.tsx`)**

```tsx
it('affiche les champs des suppléments demandés et transmet leur valeur', async () => {
  const onSubmit = vi.fn().mockResolvedValue(undefined);
  render(
    <GoalForm
      defaultValues={DEFAULT_GOAL_INPUT}
      extras={['fiber', 'salt']}
      submitLabel="Enregistrer"
      onSubmit={onSubmit}
    />,
  );
  expect(screen.queryByLabelText('Sucres (g)')).not.toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Fibres (g)'), '30');
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
  expect(onSubmit).toHaveBeenCalledWith(
    expect.objectContaining({ fiber: 30, salt: null, sugars: null }),
  );
});
it('affiche le contenu supplémentaire avant le bouton', () => {
  render(
    <GoalForm defaultValues={DEFAULT_GOAL_INPUT} submitLabel="OK" onSubmit={vi.fn()}>
      <p>Date d’effet</p>
    </GoalForm>,
  );
  expect(screen.getByText('Date d’effet')).toBeInTheDocument();
});
```

- [ ] **Étape 6 : implémentation de `GoalForm.tsx`**

```tsx
import type { ReactNode } from 'react';
import { NUTRIENT_LABELS, type ExtraNutrient } from '../../domain/nutrients';

interface GoalFormProps {
  defaultValues: GoalFormInput;
  submitLabel: string;
  onSubmit: (values: GoalFormOutput) => Promise<void>;
  /** Nutriments supplémentaires suivis : leurs objectifs sont facultatifs. */
  extras?: readonly ExtraNutrient[];
  /** Champs propres à l'écran (date d'effet), affichés avant le bouton. */
  children?: ReactNode;
}
```

Dans le rendu, après la grille des quatre champs de base, ajouter :

```tsx
{extras.length > 0 && (
  <div className="grid grid-cols-2 gap-3">
    {extras.map((key) => (
      <TextField
        key={key}
        label={`${NUTRIENT_LABELS[key]} (g)`}
        inputMode="decimal"
        autoComplete="off"
        hint="Facultatif"
        error={errors[key]?.message}
        {...register(key)}
      />
    ))}
  </div>
)}
{children}
```

avec `extras = []` comme valeur par défaut dans la déstructuration des props.

- [ ] **Étape 7 : relancer `npx vitest run src/features/goals src/features/onboarding`** — vert.

- [ ] **Étape 8 : commit**

```bash
git add src/features/goals
git commit -m "feat(objectifs): objectifs facultatifs des nutriments supplémentaires"
```

### Tâche 2 : supprimer un objectif, mettre à jour le profil (couche données)

**Fichiers :**
- Modifier : `src/data/goalsRepo.ts`, `src/data/profileRepo.ts`, `src/data/queries.ts`
- Tests : `src/data/goalsRepo.test.ts`, `src/data/profileRepo.test.ts`, `src/data/queries.test.tsx`

- [ ] **Étape 1 : tests des repositories**

Dans `goalsRepo.test.ts` :

```ts
describe('goalsRepo.remove', () => {
  it('supprime l’objectif de cette date d’effet', async () => {
    const query = fakeQuery({ data: null, error: null });
    const { client, from } = fakeTableClient(query);
    await createGoalsRepo(client).remove('2026-12-08');
    expect(from).toHaveBeenCalledWith('goals');
    expect(query.calls).toEqual([
      ['delete', []],
      ['eq', ['effective_from', '2026-12-08']],
    ]);
  });
  it('refuse une date invalide sans appeler la base', async () => {
    const { client, from } = fakeTableClient(fakeQuery({ data: null, error: null }));
    await expect(createGoalsRepo(client).remove('2026-02-30')).rejects.toBeInstanceOf(RangeError);
    expect(from).not.toHaveBeenCalled();
  });
  it('lève une DataError si la suppression échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createGoalsRepo(client).remove('2026-12-08')).rejects.toBeInstanceOf(DataError);
  });
});
```

Dans `profileRepo.test.ts` (réutiliser la ligne `ROW` du fichier) :

```ts
describe('profileRepo.update', () => {
  it('enregistre tolérances et nutriments suivis de cet utilisateur', async () => {
    const query = fakeQuery({
      data: { ...ROW, tolerance_kcal_pct: 12, tolerance_macro_pct: 20, extra_nutrients: ['fiber'] },
      error: null,
    });
    const { client, from } = fakeTableClient(query);
    const profile = await createProfileRepo(client).update('u1', {
      tolerances: { kcalPct: 12, macroPct: 20 },
      extraNutrients: ['fiber'],
    });
    expect(from).toHaveBeenCalledWith('profiles');
    expect(query.calls).toEqual([
      [
        'update',
        [{ tolerance_kcal_pct: 12, tolerance_macro_pct: 20, extra_nutrients: ['fiber'] }],
      ],
      ['eq', ['user_id', 'u1']],
      ['select', []],
      ['single', []],
    ]);
    expect(profile.tolerances).toEqual({ kcalPct: 12, macroPct: 20 });
    expect(profile.extraNutrients).toEqual(['fiber']);
  });
  it('n’envoie que les champs fournis', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client } = fakeTableClient(query);
    await createProfileRepo(client).update('u1', { extraNutrients: [] });
    expect(query.calls[0]).toEqual(['update', [{ extra_nutrients: [] }]]);
  });
  it('lève une DataError si l’enregistrement échoue', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'boom' } }));
    await expect(createProfileRepo(client).update('u1', {})).rejects.toBeInstanceOf(DataError);
  });
});
```

Si `profileRepo.test.ts` n'a pas de constante `ROW`, en créer une conforme au type `profiles.Row` de `database.types.ts` (`user_id: 'u1'`, `display_name: 'Théo'`, tolérances 10 / 15, `extra_nutrients: []`, `consented_at` et `created_at` en ISO).

- [ ] **Étape 2 : lancer les deux fichiers de test** — échec attendu.

- [ ] **Étape 3 : implémentation**

`goalsRepo.ts` — importer `ensureOk` depuis `./errors` et ajouter :

```ts
    /** Supprime l'objectif de cette date d'effet (l'écran garde toujours au moins un objectif). */
    async remove(effectiveFrom: IsoDate): Promise<void> {
      if (!isIsoDate(effectiveFrom)) {
        throw new RangeError(`Date d'effet invalide : « ${effectiveFrom} »`);
      }
      ensureOk(await client.from('goals').delete().eq('effective_from', effectiveFrom));
    },
```

`profileRepo.ts` :

```ts
export interface ProfileUpdate {
  tolerances?: Tolerances;
  extraNutrients?: readonly ExtraNutrient[];
}

type ProfileRowUpdate = Database['public']['Tables']['profiles']['Update'];

    /**
     * Le filtre `user_id` est obligatoire : Supabase refuse un UPDATE sans WHERE (safeupdate),
     * la RLS restreint ensuite aux lignes de l'utilisateur.
     */
    async update(userId: string, patch: ProfileUpdate): Promise<Profile> {
      const row: ProfileRowUpdate = {};
      if (patch.tolerances) {
        row.tolerance_kcal_pct = patch.tolerances.kcalPct;
        row.tolerance_macro_pct = patch.tolerances.macroPct;
      }
      if (patch.extraNutrients) row.extra_nutrients = [...patch.extraNutrients];
      return toProfile(
        unwrap(await client.from('profiles').update(row).eq('user_id', userId).select().single()),
      );
    },
```

- [ ] **Étape 4 : tests des hooks (à ajouter à `queries.test.tsx`, en suivant le modèle des tests de `useSaveGoal` du fichier : faux `getRepos` via `vi.mock('./repos')`, `QueryClientProvider` de test)**

```tsx
describe('useDeleteGoal', () => {
  it('retire l’objectif du cache puis relit les objectifs', async () => {
    // cache initial : deux objectifs ; repos.goals.remove résolu
    // après mutateAsync('2026-12-08') : le cache ne contient plus que l'autre,
    // et goals.list a été rappelé (invalidation).
  });
});
describe('useUpdateProfile', () => {
  it('remplace le profil en cache par le profil enregistré', async () => {
    // repos.profile.update résout un profil aux tolérances 12 / 20
    // après mutateAsync({ userId: 'u1', patch }) : getQueryData(queryKeys.profile) le contient
  });
});
```

Écrire ces deux tests en entier avec les helpers déjà présents dans `queries.test.tsx` (lire le fichier : `renderHook` avec un `wrapper`, `mocks.repos`…). Chaque test vérifie l'appel au repository avec les bons arguments et l'état du cache après la mutation.

- [ ] **Étape 5 : implémentation des hooks dans `queries.ts`**

```ts
import type { Profile, ProfileUpdate } from './profileRepo';

export function useDeleteGoal() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (effectiveFrom: IsoDate) => getRepos().goals.remove(effectiveFrom),
    onSuccess: (_, effectiveFrom) => {
      queryClient.setQueryData<Goal[]>(queryKeys.goals, (old = []) =>
        old.filter((goal) => goal.effectiveFrom !== effectiveFrom),
      );
      return queryClient.invalidateQueries({ queryKey: queryKeys.goals });
    },
  });
}

export interface UpdateProfileInput {
  userId: string;
  patch: ProfileUpdate;
}

/** Tolérances et nutriments suivis : calendrier, bandeau et bilan se recolorent aussitôt. */
export function useUpdateProfile() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ userId, patch }: UpdateProfileInput) =>
      getRepos().profile.update(userId, patch),
    onSuccess: (saved) => {
      queryClient.setQueryData<Profile>(queryKeys.profile, saved);
      return queryClient.invalidateQueries({ queryKey: queryKeys.profile });
    },
  });
}
```

- [ ] **Étape 6 : `npx vitest run src/data`** — vert.

- [ ] **Étape 7 : commit**

```bash
git add src/data
git commit -m "feat(donnees): suppression d'un objectif et mise à jour du profil"
```

### Tâche 3 : panneau de confirmation générique

**Fichiers :**
- Créer : `src/ui/ConfirmDialog.tsx`, `src/ui/ConfirmDialog.test.tsx`

- [ ] **Étape 1 : test**

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { ConfirmDialog } from './ConfirmDialog';

function renderDialog(props: Partial<Parameters<typeof ConfirmDialog>[0]> = {}) {
  const onConfirm = vi.fn().mockResolvedValue(undefined);
  const onClose = vi.fn();
  render(
    <ConfirmDialog
      open
      title="Supprimer cet objectif ?"
      confirmLabel="Supprimer"
      onConfirm={onConfirm}
      onClose={onClose}
      {...props}
    >
      Les jours concernés reprendront l’objectif précédent.
    </ConfirmDialog>,
  );
  return { onConfirm, onClose };
}

describe('ConfirmDialog', () => {
  it('affiche le titre, le message et confirme', async () => {
    const { onConfirm } = renderDialog();
    expect(screen.getByRole('dialog', { name: 'Supprimer cet objectif ?' })).toBeInTheDocument();
    expect(screen.getByText(/reprendront l’objectif précédent/)).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });
  it('« Annuler » ferme sans confirmer', async () => {
    const { onConfirm, onClose } = renderDialog();
    await userEvent.click(screen.getByRole('button', { name: 'Annuler' }));
    expect(onClose).toHaveBeenCalled();
    expect(onConfirm).not.toHaveBeenCalled();
  });
  it('affiche l’erreur fournie', () => {
    renderDialog({ error: 'La suppression a échoué.' });
    expect(screen.getByRole('alert')).toHaveTextContent('La suppression a échoué.');
  });
  it('pendant l’envoi, le bouton est occupé et Annuler désactivé', () => {
    renderDialog({ pending: true });
    expect(screen.getByRole('button', { name: /Supprimer/ })).toHaveAttribute('aria-busy', 'true');
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeDisabled();
  });
});
```

- [ ] **Étape 2 : lancer le test** — échec (module absent).

- [ ] **Étape 3 : implémentation**

```tsx
import type { ReactNode } from 'react';
import { Button } from './Button';
import { FormAlert } from './FormAlert';
import { Sheet } from './Sheet';

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  confirmLabel: string;
  onConfirm: () => void;
  onClose: () => void;
  /** Texte d'explication des conséquences. */
  children?: ReactNode;
  pending?: boolean;
  /** Message d'échec, déjà traduit (`userMessage`). */
  error?: string | null;
  /** Action destructrice : bouton rouge. */
  danger?: boolean;
}

/** Demande de confirmation dans un panneau du bas ; l'appelant gère l'envoi et l'erreur. */
export function ConfirmDialog({
  open,
  title,
  confirmLabel,
  onConfirm,
  onClose,
  children,
  pending = false,
  error = null,
  danger = false,
}: ConfirmDialogProps) {
  return (
    <Sheet
      open={open}
      title={title}
      onClose={pending ? () => {} : onClose}
      footer={
        <div className="flex flex-col gap-2">
          <Button loading={pending} onClick={onConfirm} variant={danger ? 'danger' : 'primary'}>
            {confirmLabel}
          </Button>
          <Button variant="ghost" disabled={pending} onClick={onClose}>
            Annuler
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-3">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        {children && <p className="leading-relaxed text-mut">{children}</p>}
      </div>
    </Sheet>
  );
}
```

Ajouter à `src/ui/Button.tsx` la variante `danger` (le type `variant` devient `'primary' | 'ghost' | 'danger'`) : `danger: 'bg-status-bad-ink text-bg shadow-card'`. En clair, texte `#F3F7F5` sur `#BE123C` (≈ 5,5:1) ; en sombre, texte `#05080F` sur `#FDA4AF` (≈ 11:1). Pas de texte blanc sur `status-bad` (`#FF3D6E`, ≈ 3,4:1). Ajouter à `Button.test.tsx` un test qui vérifie la classe `bg-status-bad-ink` de la variante, et inclure `src/ui/Button.tsx` et son test dans le commit.

- [ ] **Étape 4 : lancer le test** — vert.

- [ ] **Étape 5 : commit**

```bash
git add src/ui/ConfirmDialog.tsx src/ui/ConfirmDialog.test.tsx src/ui/Button.tsx src/ui/Button.test.tsx
git commit -m "feat(ui): panneau de confirmation générique et bouton destructif"
```

### Tâche 4 : sommaire des Réglages, mise en page des sous-pages, routes

**Fichiers :**
- Créer : `src/features/settings/SettingsSubpage.tsx`
- Modifier : `src/features/settings/SettingsPage.tsx`, `src/app/routes.tsx`, `src/app/TabBar.tsx`
- Tests : `src/features/settings/SettingsPage.test.tsx`, `src/app/TabBar.test.tsx`

Les sous-pages des tâches suivantes sont routées au fur et à mesure ; cette tâche crée le sommaire avec tous ses liens. Tant qu'une sous-page n'existe pas, son lien mène à la route `*` (retour au Jour) : acceptable entre deux commits, réglé à la fin de la partie concernée. **Ne pas fusionner une partie dont un lien est mort** : les liens « Mes aliments », « Mes favoris » et « Compte » ne sont ajoutés au sommaire qu'aux tâches 13, 15 et 19.

- [ ] **Étape 1 : test du sommaire (remplacer le contenu de `SettingsPage.test.tsx`)**

La déconnexion part dans la page Compte à la tâche 19 ; jusque-là elle reste sur le sommaire, tests existants conservés. Ajouter :

```tsx
const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  goals: { data: [] as Goal[] } as { data?: Goal[] },
}));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth: { signOut: mocks.signOut } }) }));
vi.mock('../../data/queries', () => ({ useGoals: () => mocks.goals }));

it('résume l’objectif en vigueur et mène aux objectifs', () => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  mocks.goals = { data: [GOAL] };
  renderPage();
  const link = screen.getByRole('link', { name: /Objectifs/ });
  expect(link).toHaveAttribute('href', '/reglages/objectifs');
  expect(link).toHaveTextContent('1 650 kcal');
  vi.useRealTimers();
});
it('mène au suivi (tolérances et nutriments)', () => {
  renderPage();
  expect(screen.getByRole('link', { name: /Suivi/ })).toHaveAttribute('href', '/reglages/suivi');
});
it('n’annonce plus de « prochaine version »', () => {
  renderPage();
  expect(screen.queryByText(/prochaine version/)).not.toBeInTheDocument();
});
```

(`GOAL` vient de `src/test/fixtures.ts` ; « 1 650 » s'écrit avec l'espace de `formatNumber` : comparer avec `` formatNumber(1650) `` si besoin.)

- [ ] **Étape 2 : test de la barre d'onglets (à ajouter à `TabBar.test.tsx`)**

```tsx
it('l’onglet Réglages reste actif dans une sous-page', () => {
  renderAt('/reglages/objectifs');
  expect(screen.getByRole('link', { name: 'Réglages' })).toHaveAttribute('aria-current', 'page');
});
```

- [ ] **Étape 3 : lancer les tests** — échec attendu.

- [ ] **Étape 4 : `SettingsSubpage.tsx`**

```tsx
import { ChevronLeft } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';

/** Mise en page d'une sous-page des Réglages : retour, titre, contenu en cartes. */
export function SettingsSubpage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="mx-auto flex max-w-md flex-col gap-4 px-5 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <Link
        to="/reglages"
        className="-ml-2 inline-flex min-h-11 items-center gap-1 self-start rounded-control px-2 text-sm font-semibold text-mut transition-colors duration-200 hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
      >
        <ChevronLeft aria-hidden className="size-5" />
        Réglages
      </Link>
      <h1 className="font-head text-3xl font-extrabold tracking-tight">{title}</h1>
      {children}
    </main>
  );
}

/** Carte titrée d'une sous-page. */
export function SettingsCard({
  title,
  titleId,
  children,
}: {
  title: string;
  titleId: string;
  children: ReactNode;
}) {
  return (
    <section
      aria-labelledby={titleId}
      className="flex flex-col gap-3 rounded-card bg-card p-4 shadow-card"
    >
      <h2 id={titleId} className="font-head text-lg font-bold">
        {title}
      </h2>
      {children}
    </section>
  );
}
```

- [ ] **Étape 5 : sommaire dans `SettingsPage.tsx`**

Remplacer le paragraphe « … dans une prochaine version » par une liste de liens, avant la carte Compte :

```tsx
import { ChevronRight, LogOut, ShieldCheck, SlidersHorizontal, Target, type LucideIcon } from 'lucide-react';
import { useGoals } from '../../data/queries';
import { goalForDate } from '../../domain/goals';
import { formatNumber } from '../../ui/format';
import { useToday } from '../shared/useToday';

const ROW_CLASS =
  'flex min-h-14 items-center gap-3 rounded-card bg-card px-4 py-3 shadow-card transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to';

function SettingsLink({
  to,
  icon: Icon,
  label,
  detail,
}: {
  to: string;
  icon: LucideIcon;
  label: string;
  detail?: string;
}) {
  return (
    <Link to={to} className={ROW_CLASS}>
      <Icon aria-hidden className="size-5 shrink-0 text-brand-to" />
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{label}</span>
        {detail && <span className="block truncate text-sm text-mut">{detail}</span>}
      </span>
      <ChevronRight aria-hidden className="size-5 shrink-0 text-mut" />
    </Link>
  );
}
```

Dans `SettingsPage` :

```tsx
const today = useToday();
const goals = useGoals();
const current = goals.data ? goalForDate(goals.data, today) : null;
const goalDetail = current
  ? `${formatNumber(current.values.kcal)} kcal · P ${formatNutrient('protein', current.values.protein)} g · L ${formatNutrient('fat', current.values.fat)} g · G ${formatNutrient('carbs', current.values.carbs)} g`
  : undefined;
// …
<nav aria-label="Réglages" className="flex flex-col gap-2">
  <SettingsLink to="/reglages/objectifs" icon={Target} label="Objectifs" detail={goalDetail} />
  <SettingsLink
    to="/reglages/suivi"
    icon={SlidersHorizontal}
    label="Suivi"
    detail="Tolérances et nutriments suivis"
  />
</nav>
```

Le lien Confidentialité existant passe dans la même `nav` avec `SettingsLink` (icône `ShieldCheck`). Mettre à jour le commentaire du composant (« Sommaire des Réglages »).

- [ ] **Étape 6 : `TabBar.tsx`** — `isActive: (p) => p === '/reglages' || p.startsWith('/reglages/')`.

- [ ] **Étape 7 : tests** — `npx vitest run src/features/settings src/app` vert.

- [ ] **Étape 8 : commit**

```bash
git add src/features/settings src/app/TabBar.tsx src/app/TabBar.test.tsx
git commit -m "feat(reglages): sommaire des réglages et mise en page des sous-pages"
```

### Tâche 5 : sous-page Objectifs (valeurs en vigueur, modification datée, historique)

**Fichiers :**
- Créer : `src/features/settings/GoalsSettingsPage.tsx`, `src/features/settings/GoalsSettingsPage.test.tsx`
- Modifier : `src/app/routes.tsx`

Comportement :
- Carte « En vigueur » : objectif de `goalForDate(goals, today)`, « Depuis le {longDate} » (si le seul objectif est daté dans le futur, `goalForDate` le renvoie quand même : la carte affiche alors sa date telle quelle), valeurs kcal / P / L / G et les suppléments **suivis** qui ont un objectif.
- Carte « Modifier » : `GoalForm` prérempli avec l'objectif en vigueur (`goalToInput`), suppléments suivis (`useProfile().data?.extraNutrients`), un champ `type="date"` « À partir du » (aujourd'hui par défaut) passé en `children`, aide « Un objectif déjà enregistré à cette date sera remplacé. Les jours passés gardent leur objectif. » Bouton « Enregistrer ». Succès : `FormAlert` « Objectifs enregistrés. » Échec : `FormAlert` d'erreur avec `userMessage`.
- Carte « Historique » : objectifs du plus récent au plus ancien ; chaque ligne : date (`longDate`), badge « En vigueur » ou « À venir » (date > aujourd'hui), résumé des valeurs, bouton icône « Supprimer l’objectif du {longDate} » (corbeille `Trash2`, 44 px) absent quand il ne reste qu'un objectif. Le bouton ouvre `ConfirmDialog` « Supprimer cet objectif ? », message « Les jours concernés reprendront l’objectif précédent. », `danger`.
- Chargement : `role="status"` « Chargement des objectifs… » ; échec : `LoadError` « Impossible de charger tes objectifs. ».
- Le formulaire est remonté (prop `key`) quand l'objectif en vigueur change, pour reprendre ses valeurs.

- [ ] **Étape 1 : tests**

```tsx
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Goal } from '../../domain/goals';
import { GOAL, GOAL_VALUES } from '../../test/fixtures';
import { GoalsSettingsPage } from './GoalsSettingsPage';

const OLD: Goal = { effectiveFrom: '2026-11-01', values: { ...GOAL_VALUES, kcal: 1800 } };
const NEXT: Goal = { effectiveFrom: '2026-12-20', values: { ...GOAL_VALUES, kcal: 1500 } };

const mocks = vi.hoisted(() => ({
  goals: {} as { data?: Goal[]; isError?: boolean; error?: unknown; refetch?: () => void },
  extras: [] as string[],
  save: vi.fn(),
  remove: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useGoals: () => mocks.goals,
  useProfile: () => ({ data: { extraNutrients: mocks.extras } }),
  useSaveGoal: () => ({ mutateAsync: mocks.save }),
  useDeleteGoal: () => ({ mutateAsync: mocks.remove }),
}));

function renderPage() {
  render(
    <MemoryRouter>
      <GoalsSettingsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
  mocks.goals = { data: [OLD, GOAL, NEXT], isError: false, refetch: vi.fn() };
  mocks.extras = [];
  mocks.save.mockReset().mockResolvedValue(GOAL);
  mocks.remove.mockReset().mockResolvedValue(undefined);
});
afterEach(() => vi.useRealTimers());

describe('GoalsSettingsPage', () => {
  it('montre l’objectif en vigueur aujourd’hui', () => {
    renderPage();
    const current = screen.getByRole('region', { name: 'En vigueur' });
    expect(current).toHaveTextContent('Depuis le mardi 1er décembre');
    expect(current).toHaveTextContent('1 650');
  });
  it('enregistre un nouvel objectif daté d’aujourd’hui par défaut', async () => {
    renderPage();
    const kcal = screen.getByLabelText('Énergie (kcal)');
    await userEvent.clear(kcal);
    await userEvent.type(kcal, '1700');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.save).toHaveBeenCalledWith({
      effectiveFrom: '2026-12-09',
      values: expect.objectContaining({ kcal: 1700, protein: 100 }),
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Objectifs enregistrés.');
  });
  it('enregistre à la date choisie', async () => {
    renderPage();
    const date = screen.getByLabelText('À partir du');
    await userEvent.clear(date);
    await userEvent.type(date, '2026-12-15');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.save).toHaveBeenCalledWith(
      expect.objectContaining({ effectiveFrom: '2026-12-15' }),
    );
  });
  it('refuse une date vide', async () => {
    renderPage();
    await userEvent.clear(screen.getByLabelText('À partir du'));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(screen.getByText('Choisis une date.')).toBeInTheDocument();
    expect(mocks.save).not.toHaveBeenCalled();
  });
  it('affiche les champs des suppléments suivis', () => {
    mocks.extras = ['fiber'];
    renderPage();
    expect(screen.getByLabelText('Fibres (g)')).toBeInTheDocument();
  });
  it('affiche l’erreur d’enregistrement', async () => {
    mocks.save.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
  });
  it('liste l’historique du plus récent au plus ancien, avec les badges', () => {
    renderPage();
    const items = within(screen.getByRole('region', { name: 'Historique' })).getAllByRole(
      'listitem',
    );
    expect(items.map((item) => item.textContent)).toEqual([
      expect.stringMatching(/Dimanche 20 décembre.*À venir/),
      expect.stringMatching(/Mardi 1er décembre.*En vigueur/),
      expect.stringMatching(/Dimanche 1er novembre/),
    ]);
  });
  it('supprime un objectif après confirmation', async () => {
    renderPage();
    await userEvent.click(
      screen.getByRole('button', { name: 'Supprimer l’objectif du dimanche 20 décembre' }),
    );
    await userEvent.click(screen.getByRole('button', { name: 'Supprimer' }));
    expect(mocks.remove).toHaveBeenCalledWith('2026-12-20');
  });
  it('ne propose pas de supprimer le dernier objectif', () => {
    mocks.goals = { data: [GOAL] };
    renderPage();
    expect(screen.queryByRole('button', { name: /Supprimer l’objectif/ })).not.toBeInTheDocument();
  });
  it('propose de réessayer si le chargement échoue', async () => {
    mocks.goals = { isError: true, error: new Error('boom'), refetch: vi.fn() };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(mocks.goals.refetch).toHaveBeenCalled();
  });
});
```

Notes : `useFakeTimers({ toFake: ['Date'] })` laisse `userEvent` fonctionner (seule la date est figée, comme dans `HistoryPage.test.tsx`). Les noms accessibles des boutons de suppression mettent la date en minuscule (`longDate(...).toLowerCase()` n'est pas voulu : construire `` `Supprimer l’objectif du ${lowerFirst(longDate(date, today))}` `` avec un petit `lowerFirst` local). La saisie dans un `input type="date"` sous jsdom accepte `userEvent.type(date, '2026-12-15')` après `clear` ; si ce n'est pas le cas, utiliser `fireEvent.change(date, { target: { value: '2026-12-15' } })`.

- [ ] **Étape 2 : lancer le test** — échec (module absent).

- [ ] **Étape 3 : implémentation**

```tsx
import { Trash2 } from 'lucide-react';
import { useId, useState } from 'react';
import { userMessage } from '../../data/errors';
import { useDeleteGoal, useGoals, useProfile, useSaveGoal } from '../../data/queries';
import { goalForDate, type Goal } from '../../domain/goals';
import { NUTRIENT_LABELS, type Nutrients } from '../../domain/nutrients';
import { isIsoDate, type IsoDate } from '../../domain/period';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { FormAlert } from '../../ui/FormAlert';
import { formatNumber, formatNutrient } from '../../ui/format';
import { LoadError } from '../../ui/LoadError';
import { TextField } from '../../ui/TextField';
import { GoalForm } from '../goals/GoalForm';
import { goalToInput, type GoalFormOutput } from '../goals/goalSchema';
import { longDate } from '../shared/dayLabels';
import { useToday } from '../shared/useToday';
import { SettingsCard, SettingsSubpage } from './SettingsSubpage';

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** « 1 650 kcal · P 100 g · L 55 g · G 180 g », puis les suppléments suivis qui ont un objectif. */
function goalSummary(values: Nutrients, extras: readonly ExtraNutrient[]): string {
  const parts = [
    `${formatNumber(values.kcal)} kcal`,
    `P ${formatNutrient('protein', values.protein)} g`,
    `L ${formatNutrient('fat', values.fat)} g`,
    `G ${formatNutrient('carbs', values.carbs)} g`,
  ];
  for (const key of extras) {
    const value = values[key];
    if (value != null) parts.push(`${NUTRIENT_LABELS[key]} ${formatNutrient(key, value)} g`);
  }
  return parts.join(' · ');
}

export function GoalsSettingsPage() {
  const today = useToday();
  const goals = useGoals();
  const extras = useProfile().data?.extraNutrients ?? [];
  const saveGoal = useSaveGoal();
  const deleteGoal = useDeleteGoal();
  const ids = { current: useId(), edit: useId(), history: useId() };
  const [date, setDate] = useState<IsoDate>(today);
  const [dateError, setDateError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!goals.data) {
    return (
      <SettingsSubpage title="Objectifs">
        {goals.isError ? (
          <LoadError
            title="Impossible de charger tes objectifs."
            message={userMessage(goals.error)}
            onRetry={() => void goals.refetch()}
          />
        ) : (
          <p role="status" className="text-sm text-mut">
            Chargement des objectifs…
          </p>
        )}
      </SettingsSubpage>
    );
  }

  const list = goals.data;
  const current = goalForDate(list, today);
  const history = [...list].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));

  async function handleSubmit(values: GoalFormOutput): Promise<void> {
    setSaved(false);
    setFormError(null);
    if (!isIsoDate(date)) {
      setDateError('Choisis une date.');
      return;
    }
    setDateError(null);
    try {
      await saveGoal.mutateAsync({ effectiveFrom: date, values });
      setSaved(true);
    } catch (error) {
      setFormError(userMessage(error));
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteGoal.mutateAsync(toDelete.effectiveFrom);
      setToDelete(null);
    } catch (error) {
      setDeleteError(userMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <SettingsSubpage title="Objectifs">
      {current && (
        <SettingsCard title="En vigueur" titleId={ids.current}>
          <p className="text-sm text-mut">Depuis le {lowerFirst(longDate(current.effectiveFrom, today))}</p>
          <p className="font-semibold tabular-nums">{goalSummary(current.values, extras)}</p>
        </SettingsCard>
      )}

      <SettingsCard title="Modifier" titleId={ids.edit}>
        {saved && <FormAlert tone="success">Objectifs enregistrés.</FormAlert>}
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <GoalForm
          key={current?.effectiveFrom ?? 'aucun'}
          defaultValues={goalToInput(current?.values ?? { kcal: 1650, protein: 100, fat: 55, carbs: 180 })}
          extras={extras}
          submitLabel="Enregistrer"
          onSubmit={handleSubmit}
        >
          <TextField
            label="À partir du"
            type="date"
            value={date}
            onChange={(event) => {
              setDate(event.target.value);
              setDateError(null);
            }}
            hint="Un objectif déjà enregistré à cette date sera remplacé. Les jours passés gardent leur objectif."
            error={dateError ?? undefined}
          />
        </GoalForm>
      </SettingsCard>

      <SettingsCard title="Historique" titleId={ids.history}>
        <ul className="flex flex-col divide-y divide-line">
          {history.map((goal) => {
            const label = longDate(goal.effectiveFrom, today);
            const badge =
              goal.effectiveFrom > today ? 'À venir' : goal === current ? 'En vigueur' : null;
            return (
              <li key={goal.effectiveFrom} className="flex items-center gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {label}
                    {badge && (
                      <span className="ml-2 rounded-full bg-track px-2 py-0.5 text-xs font-bold text-mut">
                        {badge}
                      </span>
                    )}
                  </p>
                  <p className="text-sm tabular-nums text-mut">{goalSummary(goal.values, extras)}</p>
                </div>
                {list.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Supprimer l’objectif du ${lowerFirst(label)}`}
                    onClick={() => {
                      setDeleteError(null);
                      setToDelete(goal);
                    }}
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-mut transition-colors duration-200 hover:bg-track hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer cet objectif ?"
        confirmLabel="Supprimer"
        danger
        pending={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onClose={() => setToDelete(null)}
      >
        Les jours concernés reprendront l’objectif précédent.
      </ConfirmDialog>
    </SettingsSubpage>
  );
}
```

Importer `type ExtraNutrient` avec `NUTRIENT_LABELS`. `goal === current` fonctionne car `goalForDate` renvoie un élément du tableau. Le `FormAlert` de succès est un `role="status"` ; en cas d'enregistrement, il est le seul `status` affiché (le message de chargement n'est plus là).

- [ ] **Étape 4 : route** — dans `routes.tsx`, sous `AppShell` : `<Route path="/reglages/objectifs" element={<GoalsSettingsPage />} />`.

- [ ] **Étape 5 : tests** — `npx vitest run src/features/settings` vert.

- [ ] **Étape 6 : commit**

```bash
git add src/features/settings src/app/routes.tsx
git commit -m "feat(reglages): objectifs en vigueur, modification datée et historique"
```

### Tâche 6 : sous-page Suivi (tolérances, nutriments suivis)

**Fichiers :**
- Créer : `src/features/settings/trackingSchema.ts` (+ test), `src/features/settings/TrackingSettingsPage.tsx` (+ test)
- Modifier : `src/app/routes.tsx`

- [ ] **Étape 1 : test du schéma**

```ts
import { describe, expect, it } from 'vitest';
import { trackingSchema } from './trackingSchema';

describe('trackingSchema', () => {
  it('convertit les tolérances et garde les nutriments cochés', () => {
    expect(
      trackingSchema.parse({ kcalPct: ' 12 ', macroPct: '20', extraNutrients: ['fiber', 'salt'] }),
    ).toEqual({ tolerances: { kcalPct: 12, macroPct: 20 }, extraNutrients: ['fiber', 'salt'] });
  });
  it('accepte « aucun nutriment » sous la forme false (aucune case cochée)', () => {
    expect(
      trackingSchema.parse({ kcalPct: '10', macroPct: '15', extraNutrients: false }).extraNutrients,
    ).toEqual([]);
  });
  it.each([
    ['', 'Saisis une tolérance.'],
    ['abc', 'Nombre entier attendu.'],
    ['12,5', 'Nombre entier attendu.'],
    ['0', '1 % minimum.'],
    ['51', '50 % maximum.'],
  ])('refuse « %s »', (kcalPct, message) => {
    const result = trackingSchema.safeParse({ kcalPct, macroPct: '15', extraNutrients: [] });
    expect(result.error?.issues[0]).toMatchObject({ path: ['kcalPct'], message });
  });
  it('refuse un nutriment inconnu', () => {
    expect(
      trackingSchema.safeParse({ kcalPct: '10', macroPct: '15', extraNutrients: ['iron'] }).success,
    ).toBe(false);
  });
});
```

- [ ] **Étape 2 : lancer** — échec.

- [ ] **Étape 3 : `trackingSchema.ts`**

```ts
import { z } from 'zod';
import { EXTRA_NUTRIENTS, type ExtraNutrient } from '../../domain/nutrients';
import type { Tolerances } from '../../domain/dayStatus';

/** Bornes de la contrainte SQL `profiles.tolerance_*_pct`. */
export const MIN_TOLERANCE = 1;
export const MAX_TOLERANCE = 50;

const tolerance = z
  .string()
  .trim()
  .min(1, 'Saisis une tolérance.')
  .regex(/^\d+$/, 'Nombre entier attendu.')
  .transform(Number)
  .pipe(
    z
      .number()
      .min(MIN_TOLERANCE, `${MIN_TOLERANCE} % minimum.`)
      .max(MAX_TOLERANCE, `${MAX_TOLERANCE} % maximum.`),
  );

/** React Hook Form donne `false` quand aucune case d'un groupe n'est cochée. */
const extras = z
  .union([z.array(z.enum(EXTRA_NUTRIENTS)), z.literal(false)])
  .transform((value): ExtraNutrient[] => (value === false ? [] : value));

export const trackingSchema = z
  .object({ kcalPct: tolerance, macroPct: tolerance, extraNutrients: extras })
  .transform(
    ({ kcalPct, macroPct, extraNutrients }): { tolerances: Tolerances; extraNutrients: ExtraNutrient[] } => ({
      tolerances: { kcalPct, macroPct },
      extraNutrients,
    }),
  );

export type TrackingInput = z.input<typeof trackingSchema>;
export type TrackingOutput = z.output<typeof trackingSchema>;
```

Les messages « 1 % minimum. » utilisent une espace ordinaire : si Prettier ou la revue demandent l'espace insécable (` `), l'employer dans le schéma **et** dans les tests.

- [ ] **Étape 4 : test de la page**

```tsx
const mocks = vi.hoisted(() => ({
  profile: {} as { data?: unknown; isError?: boolean; error?: unknown; refetch?: () => void },
  update: vi.fn(),
}));
vi.mock('../../data/queries', () => ({
  useProfile: () => mocks.profile,
  useUpdateProfile: () => ({ mutateAsync: mocks.update }),
}));

const PROFILE = {
  userId: 'u1',
  displayName: 'Théo',
  tolerances: { kcalPct: 10, macroPct: 15 },
  extraNutrients: ['fiber'],
  consentedAt: '2026-12-01T10:00:00Z',
};

beforeEach(() => {
  mocks.profile = { data: PROFILE, isError: false, refetch: vi.fn() };
  mocks.update.mockReset().mockResolvedValue(PROFILE);
});

describe('TrackingSettingsPage', () => {
  it('préremplit les tolérances et les nutriments suivis', () => {
    renderPage();
    expect(screen.getByLabelText('Tolérance sur les kcal (%)')).toHaveValue('10');
    expect(screen.getByLabelText('Tolérance sur chaque macro (%)')).toHaveValue('15');
    expect(screen.getByRole('checkbox', { name: 'Fibres' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Sel' })).not.toBeChecked();
  });
  it('explique les couleurs avec les valeurs saisies', async () => {
    renderPage();
    const kcal = screen.getByLabelText('Tolérance sur les kcal (%)');
    await userEvent.clear(kcal);
    await userEvent.type(kcal, '8');
    expect(screen.getByText(/écart d’au plus 8 % sur les kcal/)).toBeInTheDocument();
  });
  it('enregistre les réglages de cet utilisateur', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Sel' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.update).toHaveBeenCalledWith({
      userId: 'u1',
      patch: { tolerances: { kcalPct: 10, macroPct: 15 }, extraNutrients: ['fiber', 'salt'] },
    });
    expect(await screen.findByRole('status')).toHaveTextContent('Réglages enregistrés.');
  });
  it('enregistre aucun nutriment suivi', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('checkbox', { name: 'Fibres' }));
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(mocks.update).toHaveBeenCalledWith(
      expect.objectContaining({ patch: expect.objectContaining({ extraNutrients: [] }) }),
    );
  });
  it('affiche l’erreur de validation et n’enregistre pas', async () => {
    renderPage();
    const macro = screen.getByLabelText('Tolérance sur chaque macro (%)');
    await userEvent.clear(macro);
    await userEvent.type(macro, '60');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('50 % maximum.')).toBeInTheDocument();
    expect(mocks.update).not.toHaveBeenCalled();
  });
  it('affiche l’échec d’enregistrement', async () => {
    mocks.update.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
  });
  it('propose de réessayer si le profil ne se charge pas', async () => {
    mocks.profile = { isError: true, error: new Error('x'), refetch: vi.fn() };
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Réessayer' }));
    expect(mocks.profile.refetch).toHaveBeenCalled();
  });
});
```

(`renderPage` : `MemoryRouter` autour de `<TrackingSettingsPage />`.) L'ordre des suppléments envoyés suit `EXTRA_NUTRIENTS` (`fiber`, `sugars`, `salt`, `sat_fat`) : le schéma les réordonne. Ajouter à la transformation : `extraNutrients: EXTRA_NUTRIENTS.filter((key) => extraNutrients.includes(key))`.

- [ ] **Étape 5 : `TrackingSettingsPage.tsx`**

Structure :

```tsx
export function TrackingSettingsPage() {
  const profile = useProfile();
  // chargement / erreur : comme GoalsSettingsPage (« Chargement de tes réglages… »,
  // LoadError « Impossible de charger tes réglages. »)
  // ensuite : <TrackingForm profile={profile.data} key={profile.data.userId} />
}

function TrackingForm({ profile }: { profile: Profile }) {
  const updateProfile = useUpdateProfile();
  const ids = { tolerances: useId(), extras: useId() };
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const { register, handleSubmit, control, formState: { errors, isSubmitting } } =
    useForm<TrackingInput, unknown, TrackingOutput>({
      resolver: zodResolver(trackingSchema),
      defaultValues: {
        kcalPct: String(profile.tolerances.kcalPct),
        macroPct: String(profile.tolerances.macroPct),
        extraNutrients: [...profile.extraNutrients],
      },
    });
  const [kcalPct, macroPct] = useWatch({ control, name: ['kcalPct', 'macroPct'] });

  const onSubmit = handleSubmit(async (values) => {
    setSaved(false);
    setFormError(null);
    try {
      await updateProfile.mutateAsync({ userId: profile.userId, patch: values });
      setSaved(true);
    } catch (error) {
      setFormError(userMessage(error));
    }
  });
  // rendu : <form noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
  //   alertes saved / formError
  //   SettingsCard « Tolérances » : deux TextField (inputMode numeric, autoComplete off)
  //     « Tolérance sur les kcal (%) », « Tolérance sur chaque macro (%) »,
  //     puis <p className="text-sm text-mut"> :
  //     « Vert : écart d’au plus {k} % sur les kcal et {m} % sur chaque macro. Orange : jusqu’au double. Rouge : au-delà. »
  //     où k et m sont kcalPct.trim() || '…' et macroPct.trim() || '…'.
  //   SettingsCard « Nutriments suivis » : <p> « Affichés dans le Jour, la saisie et le bilan. Ils n’entrent pas dans le statut du jour. »
  //     puis une liste de 4 cases : <label className="flex min-h-11 items-center gap-3">
  //       <input type="checkbox" value={key} className="size-5 accent-brand-to" {...register('extraNutrients')} />
  //       {NUTRIENT_LABELS[key]}</label>
  //   <Button type="submit" loading={isSubmitting}>Enregistrer</Button>
}
```

Écrire le JSX complet en suivant ce schéma et la mise en page de `GoalsSettingsPage` (cartes `SettingsCard`, `SettingsSubpage title="Suivi"`).

- [ ] **Étape 6 : route** `/reglages/suivi` → `<TrackingSettingsPage />`.

- [ ] **Étape 7 : tests** — `npx vitest run src/features/settings` vert.

- [ ] **Étape 8 : commit**

```bash
git add src/features/settings src/app/routes.tsx
git commit -m "feat(reglages): tolérances et nutriments suivis"
```

### Tâche 7 : nutriments supplémentaires dans la saisie rapide

**Fichiers :**
- Modifier : `src/features/entry/quickEntrySchema.ts`, `src/features/entry/QuickEntryForm.tsx`, `src/features/entry/EntryForm.tsx`
- Tests : `src/features/entry/quickEntrySchema.test.ts`, `src/features/entry/QuickEntryForm.test.tsx`

- [ ] **Étape 1 : tests du schéma**

```ts
it('garde un supplément saisi, et laisse absent un supplément vide', () => {
  const parsed = quickEntrySchema.parse({ ...EMPTY_QUICK_ENTRY, label: 'Resto', kcal: '850', fiber: '6,5' });
  expect(parsed.values).toEqual({ kcal: 850, protein: 0, fat: 0, carbs: 0, fiber: 6.5 });
  expect('salt' in parsed.values).toBe(false);
});
it('un supplément seul ne suffit pas', () => {
  const result = quickEntrySchema.safeParse({ ...EMPTY_QUICK_ENTRY, label: 'X', fiber: '3' });
  expect(result.error?.issues[0].message).toBe('Renseigne au moins une valeur.');
});
it('refuse un supplément invalide', () => {
  const result = quickEntrySchema.safeParse({ ...EMPTY_QUICK_ENTRY, label: 'X', kcal: '100', salt: '1,25' });
  expect(result.error?.issues[0]).toMatchObject({ path: ['salt'], message: 'Une décimale maximum.' });
});
```

- [ ] **Étape 2 : lancer** — échec.

- [ ] **Étape 3 : schéma**

Dans l'objet : `fiber: amount(GRAMS), sugars: amount(GRAMS), salt: amount(GRAMS), sat_fat: amount(GRAMS)`. `EMPTY_QUICK_ENTRY` reçoit les quatre clés à `''`. Transformation :

```ts
  .transform(({ label, kcal, protein, fat, carbs, ...extras }): { label: string; values: Nutrients } => {
    const values: Nutrients = {
      kcal: kcal ?? suggestKcal({ protein, fat, carbs }) ?? 0,
      protein: protein ?? 0,
      fat: fat ?? 0,
      carbs: carbs ?? 0,
    };
    // Un supplément laissé vide reste inconnu (absent) : spec §5.4.
    for (const key of EXTRA_NUTRIENTS) {
      const value = extras[key];
      if (value !== null) values[key] = value;
    }
    return { label, values };
  });
```

- [ ] **Étape 4 : tests du formulaire**

```tsx
it('affiche les champs des suppléments suivis et les transmet', async () => {
  const onAdd = vi.fn();
  render(<QuickEntryForm onAdd={onAdd} extras={['fiber']} />);
  expect(screen.queryByLabelText('Sel (g)')).not.toBeInTheDocument();
  await userEvent.type(screen.getByLabelText('Nom'), 'Resto');
  await userEvent.type(screen.getByLabelText('Énergie (kcal)'), '850');
  await userEvent.type(screen.getByLabelText('Fibres (g)'), '6');
  await userEvent.click(screen.getByRole('button', { name: 'Ajouter au repas' }));
  expect(onAdd).toHaveBeenCalledWith('Resto', { kcal: 850, protein: 0, fat: 0, carbs: 0, fiber: 6 });
});
it('un supplément rempli compte comme une saisie en attente', async () => {
  const onPendingChange = vi.fn();
  render(<QuickEntryForm onAdd={vi.fn()} extras={['fiber']} onPendingChange={onPendingChange} />);
  await userEvent.type(screen.getByLabelText('Fibres (g)'), '6');
  expect(onPendingChange).toHaveBeenLastCalledWith(true);
});
```

Les tests existants qui rendent `QuickEntryForm` sans `extras` restent valables (`extras` facultatif, `[]` par défaut).

- [ ] **Étape 5 : formulaire**

- prop `extras?: readonly ExtraNutrient[]` (défaut `[]`) ;
- `useWatch` lit aussi `fiber`, `sugars`, `salt`, `sat_fat` ; `pending` les inclut ;
- après la grille des quatre champs de base, une grille des suppléments suivis : `TextField` « {NUTRIENT_LABELS[key]} (g) », `inputMode="decimal"`, `hint="Facultatif"`, `error={errors[key]?.message}`, `{...register(key)}` ;
- `EntryForm.tsx` passe `extras={extras}` à `QuickEntryForm`.

- [ ] **Étape 6 : `npx vitest run src/features/entry`** — vert.

- [ ] **Étape 7 : commit**

```bash
git add src/features/entry
git commit -m "feat(saisie): nutriments supplémentaires dans la saisie rapide"
```

### Tâche 8 : objectif de supplément nul dans le bilan, point de contrôle de la partie A

**Fichiers :**
- Modifier : `src/features/report/MacroAverages.tsx`
- Test : `src/features/report/MacroAverages.test.tsx`

- [ ] **Étape 1 : test**

```tsx
it('traite un objectif de supplément à 0 comme absent', () => {
  render(
    <MacroAverages
      averages={{ kcal: 1600, protein: 90, fat: 50, carbs: 170, fiber: 12 }}
      goal={{ kcal: 1650, protein: 100, fat: 55, carbs: 180, fiber: 0 }}
      extras={['fiber']}
    />,
  );
  expect(screen.queryByText(/\/ 0 g/)).not.toBeInTheDocument();
  expect(screen.getByText(/sans objectif/)).toBeInTheDocument();
});
```

(Adapter les props au type exact de `MacroAveragesProps`, lu dans le fichier.)

- [ ] **Étape 2 : lancer** — échec.

- [ ] **Étape 3 : implémentation** — au début de `MacroRow`, remplacer `goal` par `const target = goal !== null && goal > 0 ? goal : null;` et utiliser `target` partout dans la fonction (libellé, largeur, repère).

- [ ] **Étape 4 : test vert, puis commit**

```bash
git add src/features/report
git commit -m "fix(bilan): un objectif de supplément à 0 compte comme absent"
```

- [ ] **Étape 5 : point de contrôle A**

1. `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`, `npm run build`, `npm run check:secrets` : tout vert.
2. Revue de la partie A (conformité au plan, puis qualité) par sous-agents ; corriger.
3. Vérifier à 375 px, en clair et en sombre (`preview_start` sur la configuration de développement de `.claude/launch.json`, compte de test du propriétaire déjà connecté dans le navigateur intégré, ou à défaut tests et captures sans connexion) : sommaire, Objectifs, Suivi, saisie rapide avec suppléments.
4. Annoncer au propriétaire : partie A testable et publiable seule. **Ne pas pousser, fusionner ni taguer sans son accord** ; continuer la partie B en attendant.

---

# Partie B — Aliments et favoris

### Tâche 9 : migration `delete_food`, application, types, `verify:rls`

**Exécutée par le contrôleur** (pas par un sous-agent) : elle applique une migration sur le projet Supabase personnel avec le connecteur Supabase personnel (outils `apply_migration` et `generate_typescript_types`, projet `fhfsaimbwabjvakhgure`). **Jamais les outils Kaizen.**

**Fichiers :**
- Créer : `supabase/migrations/20261209000007_delete_food.sql`
- Modifier : `src/data/database.types.ts` (régénéré), `scripts/verify-rls.ts`

- [ ] **Étape 1 : migration**

```sql
-- Suppression d'un aliment personnel depuis Mes aliments.
-- Cité par une ligne de repas ou par un favori : il est archivé (les repas gardent leur lien,
-- les favoris restent applicables, check_favorite_items accepte un aliment archivé).
-- Sinon il est supprimé. Renvoie 'archived' ou 'deleted'.
-- security invoker : la RLS limite tout aux aliments de l'utilisateur connecté.
create function public.delete_food(p_id uuid)
returns text
language plpgsql
security invoker
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'not_authenticated' using errcode = '28000';
  end if;
  if not exists (select 1 from public.foods where id = p_id and user_id = uid) then
    raise exception 'food_not_found' using errcode = 'P0002';
  end if;
  if exists (select 1 from public.meal_items where food_id = p_id and user_id = uid)
    or exists (
      select 1
      from public.favorite_meals f
      cross join lateral jsonb_array_elements(f.items) as lines(item)
      where f.user_id = uid and item ->> 'food_id' = p_id::text
    ) then
    update public.foods set archived = true where id = p_id and user_id = uid;
    return 'archived';
  end if;
  delete from public.foods where id = p_id and user_id = uid;
  return 'deleted';
end;
$$;

revoke execute on function public.delete_food(uuid) from public, anon;
grant execute on function public.delete_food(uuid) to authenticated;
```

- [ ] **Étape 2 : appliquer** avec `apply_migration` (nom `delete_food`, contenu ci-dessus) sur le projet `fhfsaimbwabjvakhgure`, puis `list_migrations` pour vérifier qu'elle y figure. Lancer `get_advisors` (sécurité) : aucune nouvelle alerte attendue.

- [ ] **Étape 3 : régénérer les types** avec `generate_typescript_types`, écrire le résultat dans `src/data/database.types.ts` (garder l'en-tête éventuel du fichier actuel), puis `npx prettier --write src/data/database.types.ts`. Le diff ne doit ajouter que `delete_food` dans `Functions`.

- [ ] **Étape 4 : contrôles dans `scripts/verify-rls.ts`**, juste après le contrôle « B ne peut pas modifier son favori pour citer un aliment de A » :

```ts
  // delete_food : n'agit que sur ses propres aliments ; archive un aliment cité, supprime sinon.
  const foreignFoodDelete = await b.client.rpc('delete_food', { p_id: food.id });
  checkCode(foreignFoodDelete.error, 'P0002', 'delete_food : B ne peut pas supprimer un aliment de A');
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
      .insert({ name: 'Aliment jetable', category: 'divers', kcal: 1, protein: 0, fat: 0, carbs: 0 })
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
  check(
    Boolean((await anon.rpc('delete_food', { p_id: spare.id })).error),
    'delete_food : refusé sans connexion',
  );
```

Vérifier que les noms `food`, `bFood`, `must`, `check`, `checkCode`, `anon` existent dans la portée (ils existent dans `main()`), et que l'aliment `food` de A n'est pas archivé plus tôt dans le script. `bFoodsBefore` est compté plus loin : le solde d'aliments de B est inchangé (un ajouté, un supprimé).

- [ ] **Étape 5 : `npm run typecheck`, `npm run lint`, puis `npm run verify:rls`** (clé secrète locale du propriétaire dans `.env.local`, jamais affichée). Tout doit être vert, nouveaux contrôles compris. Si `.env.local` n'a pas la clé secrète, noter le contrôle comme « à lancer par le propriétaire » dans le résumé de la partie B.

- [ ] **Étape 6 : commit**

```bash
git add supabase/migrations/20261209000007_delete_food.sql src/data/database.types.ts scripts/verify-rls.ts
git commit -m "feat(base): delete_food archive un aliment cité, supprime sinon"
```

### Tâche 10 : écriture des aliments (repository et hooks)

**Fichiers :**
- Modifier : `src/data/foodsRepo.ts`, `src/data/queries.ts`
- Tests : `src/data/foodsRepo.test.ts`, `src/data/queries.test.tsx`

- [ ] **Étape 1 : tests du repository** (réutiliser la ligne `ROW` de `foodsRepo.test.ts`, ou en créer une conforme à `foods.Row`)

```ts
const INPUT: FoodInput = {
  name: '  Skyr  ',
  category: 'laitiers',
  per100g: { kcal: 57.4, protein: 10.04, fat: 0.2, carbs: 3.6, fiber: null },
  defaultPortionG: 150,
};
const COLUMNS = {
  name: 'Skyr',
  category: 'laitiers',
  kcal: 57,
  protein: 10,
  fat: 0.2,
  carbs: 3.6,
  fiber: null,
  sugars: null,
  salt: null,
  sat_fat: null,
  default_portion_g: 150,
};

describe('foodsRepo.create', () => {
  it('insère l’aliment, nom nettoyé et valeurs arrondies comme en base', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client, from } = fakeTableClient(query);
    await createFoodsRepo(client).create(INPUT);
    expect(from).toHaveBeenCalledWith('foods');
    expect(query.calls).toEqual([
      ['insert', [COLUMNS]],
      ['select', []],
      ['single', []],
    ]);
  });
});
describe('foodsRepo.update', () => {
  it('modifie cet aliment', async () => {
    const query = fakeQuery({ data: ROW, error: null });
    const { client } = fakeTableClient(query);
    await createFoodsRepo(client).update('f1', INPUT);
    expect(query.calls).toEqual([
      ['update', [COLUMNS]],
      ['eq', ['id', 'f1']],
      ['select', []],
      ['single', []],
    ]);
  });
});
describe('foodsRepo.setArchived', () => {
  it('archive ou désarchive', async () => {
    const query = fakeQuery({ data: { ...ROW, archived: true }, error: null });
    const { client } = fakeTableClient(query);
    const food = await createFoodsRepo(client).setArchived('f1', true);
    expect(query.calls[0]).toEqual(['update', [{ archived: true }]]);
    expect(query.calls[1]).toEqual(['eq', ['id', 'f1']]);
    expect(food.archived).toBe(true);
  });
});
describe('foodsRepo.remove', () => {
  it.each(['archived', 'deleted'] as const)('renvoie « %s »', async (result) => {
    const query = fakeQuery({ data: result, error: null });
    const { client, rpc } = fakeRpcClient(query);
    expect(await createFoodsRepo(client).remove('f1')).toBe(result);
    expect(rpc).toHaveBeenCalledWith('delete_food', { p_id: 'f1' });
  });
  it('refuse une réponse inattendue', async () => {
    const { client } = fakeRpcClient(fakeQuery({ data: 'oops', error: null }));
    await expect(createFoodsRepo(client).remove('f1')).rejects.toBeInstanceOf(DataError);
  });
  it('lève une DataError si la fonction échoue', async () => {
    const { client } = fakeRpcClient(
      fakeQuery({ data: null, error: { code: 'P0002', message: 'x' } }),
    );
    await expect(createFoodsRepo(client).remove('f1')).rejects.toBeInstanceOf(DataError);
  });
});
```

- [ ] **Étape 2 : lancer** — échec.

- [ ] **Étape 3 : implémentation (`foodsRepo.ts`)**

```ts
import { isFoodCategory, type Food, type FoodCategory } from '../domain/foods';
import { roundTenth, type Nutrients } from '../domain/nutrients';
import { nutrientsFromColumns, nutrientsToColumns } from './columns';

/** Aliment saisi dans Mes aliments : valeurs pour 100 g. */
export interface FoodInput {
  name: string;
  category: FoodCategory;
  per100g: Nutrients;
  defaultPortionG: number | null;
}

/** Réponse de `delete_food` : archivé s'il est cité par un repas ou un favori, supprimé sinon. */
export type DeleteFoodResult = 'archived' | 'deleted';

function foodColumns(input: FoodInput) {
  return {
    name: input.name.trim(),
    category: input.category,
    ...nutrientsToColumns(input.per100g),
    default_portion_g: input.defaultPortionG === null ? null : roundTenth(input.defaultPortionG),
  };
}
```

et dans l'objet renvoyé par `createFoodsRepo` :

```ts
    async create(input: FoodInput): Promise<Food> {
      return toFood(unwrap(await client.from('foods').insert(foodColumns(input)).select().single()));
    },

    async update(id: string, input: FoodInput): Promise<Food> {
      return toFood(
        unwrap(await client.from('foods').update(foodColumns(input)).eq('id', id).select().single()),
      );
    },

    async setArchived(id: string, archived: boolean): Promise<Food> {
      return toFood(
        unwrap(await client.from('foods').update({ archived }).eq('id', id).select().single()),
      );
    },

    async remove(id: string): Promise<DeleteFoodResult> {
      const result = unwrap(await client.rpc('delete_food', { p_id: id }));
      if (result !== 'archived' && result !== 'deleted') {
        throw new DataError(GENERIC_ERROR, {
          cause: new RangeError(`Réponse inattendue de delete_food : « ${String(result)} »`),
        });
      }
      return result;
    },
```

- [ ] **Étape 4 : hooks (`queries.ts`) et leurs tests**

```ts
import type { DeleteFoodResult, FoodInput } from './foodsRepo';

export interface SaveFoodInput {
  /** Absent : création. */
  id?: string;
  input: FoodInput;
}

/** Mutation d'aliment : relit la liste ensuite (repas et favoris gardent leurs valeurs figées). */
function useFoodsMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.foods }),
  });
}

export function useSaveFood() {
  return useFoodsMutation(({ id, input }: SaveFoodInput) =>
    id ? getRepos().foods.update(id, input) : getRepos().foods.create(input),
  );
}

export function useSetFoodArchived() {
  return useFoodsMutation(({ id, archived }: { id: string; archived: boolean }) =>
    getRepos().foods.setArchived(id, archived),
  );
}

export function useDeleteFood() {
  return useFoodsMutation((id: string): Promise<DeleteFoodResult> => getRepos().foods.remove(id));
}
```

Tests dans `queries.test.tsx` (modèle des tests existants) : `useSaveFood` appelle `create` sans `id` et `update` avec, puis relit `foods` ; `useDeleteFood` renvoie le résultat du repository et relit `foods`.

- [ ] **Étape 5 : `npx vitest run src/data`** — vert. **Commit**

```bash
git add src/data
git commit -m "feat(donnees): création, modification, archivage et suppression d'aliments"
```

### Tâche 11 : filtre des aliments (domaine) et schéma du formulaire d'aliment

**Fichiers :**
- Modifier : `src/domain/foods.ts` (+ test)
- Créer : `src/features/shared/amountSchema.ts` (+ test), `src/features/foods/foodSchema.ts` (+ test)
- Modifier : `src/features/entry/quickEntrySchema.ts` (utilise `amount` partagé)

- [ ] **Étape 1 : tests du domaine (à ajouter à `foods.test.ts`, couverture 100 % exigée)**

Construire dans le test quatre aliments complets (type `Food` : `id`, `name`, `category`, `per100g`, `defaultPortionG`, `archived`) : « Skyr nature » (`laitiers`), « Riz basmati » (`feculents`), « Pâtes complètes » (`feculents`), « Ancien pain » (`feculents`, archivé), dans cet ordre dans `LIST`.

```ts
const names = (foods: Food[]) => foods.map((food) => food.name);

describe('filterFoods', () => {
  it('sans recherche ni catégorie : les actifs, par ordre alphabétique', () => {
    expect(names(filterFoods(LIST, { query: '', category: 'all', showArchived: false }))).toEqual([
      'Pâtes complètes',
      'Riz basmati',
      'Skyr nature',
    ]);
  });
  it('filtre par catégorie', () => {
    expect(
      names(filterFoods(LIST, { query: '', category: 'laitiers', showArchived: false })),
    ).toEqual(['Skyr nature']);
  });
  it('cherche tous les mots, sans accents ni casse', () => {
    expect(
      names(filterFoods(LIST, { query: 'PATES comp', category: 'all', showArchived: false })),
    ).toEqual(['Pâtes complètes']);
  });
  it('montre les archivés sur demande', () => {
    expect(
      names(filterFoods(LIST, { query: '', category: 'feculents', showArchived: true })),
    ).toEqual(['Ancien pain', 'Pâtes complètes', 'Riz basmati']);
  });
});
```

- [ ] **Étape 2 : implémentation (`foods.ts`)**

```ts
export interface FoodFilter {
  query: string;
  category: FoodCategory | 'all';
  showArchived: boolean;
}

/** Liste de Mes aliments : filtres cumulés, ordre alphabétique français. */
export function filterFoods(
  foods: readonly Food[],
  { query, category, showArchived }: FoodFilter,
): Food[] {
  const normalized = normalizeSearch(query);
  const words = normalized === '' ? [] : normalized.split(' ');
  return foods
    .filter((food) => showArchived || !food.archived)
    .filter((food) => category === 'all' || food.category === category)
    .filter((food) => {
      const name = normalizeSearch(food.name);
      return words.every((word) => name.includes(word));
    })
    .sort((a, b) => a.name.localeCompare(b.name, 'fr'));
}
```

- [ ] **Étape 3 : `amountSchema.ts` et son test**

Déplacer la fonction `amount` de `quickEntrySchema.ts` dans `src/features/shared/amountSchema.ts`, exportée, et ajouter `requiredAmount` :

```ts
import { z } from 'zod';
import { parseAmount, type AmountRules } from '../../ui/numberInput';

/** Texte d'un champ → nombre, ou `null` s'il est vide ; mêmes messages que `NumberField`. */
export function amount(rules: AmountRules) {
  return z.string().transform((text, ctx) => {
    const parsed = parseAmount(text, rules);
    if (parsed.ok) return parsed.value;
    ctx.addIssue({ code: 'custom', message: parsed.error });
    return z.NEVER;
  });
}

/** Comme `amount`, mais le champ est obligatoire : la sortie est toujours un nombre. */
export function requiredAmount(rules: Omit<AmountRules, 'required'>) {
  return z.string().transform((text, ctx) => {
    const parsed = parseAmount(text, { ...rules, required: true });
    if (parsed.ok && parsed.value !== null) return parsed.value;
    ctx.addIssue({ code: 'custom', message: parsed.ok ? 'Saisis une valeur.' : parsed.error });
    return z.NEVER;
  });
}
```

Tests : `amount` (vide → `null`, `'2,5'` → 2,5, `'x'` → « Nombre invalide. ») et `requiredAmount` (vide → « Saisis une valeur. », `'0'` accepté sans `positive`, `'12'` → 12). `quickEntrySchema.ts` importe `amount` depuis `../shared/amountSchema` ; ses tests restent verts sans changement.

- [ ] **Étape 4 : tests de `foodSchema.ts`**

```ts
import { describe, expect, it } from 'vitest';
import { OATS, OLD_BREAD } from '../../test/fixtures';
import { EMPTY_FOOD_INPUT, foodSchema, foodToInput } from './foodSchema';

const VALID = {
  ...EMPTY_FOOD_INPUT,
  name: ' Skyr ',
  category: 'laitiers' as const,
  kcal: '57',
  protein: '10',
  fat: '0,2',
  carbs: '3,6',
  defaultPortionG: '150',
};

describe('foodSchema', () => {
  it('produit un FoodInput', () => {
    expect(foodSchema.parse({ ...VALID, salt: '0,1' })).toEqual({
      name: 'Skyr',
      category: 'laitiers',
      per100g: {
        kcal: 57,
        protein: 10,
        fat: 0.2,
        carbs: 3.6,
        fiber: null,
        sugars: null,
        salt: 0.1,
        sat_fat: null,
      },
      defaultPortionG: 150,
    });
  });
  it('accepte une portion vide', () => {
    expect(foodSchema.parse({ ...VALID, defaultPortionG: '' }).defaultPortionG).toBeNull();
  });
  it.each([
    ['name', '   ', 'Donne un nom à cet aliment.'],
    ['name', 'x'.repeat(81), '80 caractères maximum.'],
    ['kcal', '', 'Saisis une valeur.'],
    ['kcal', '57,5', 'Nombre entier attendu.'],
    ['protein', '1,25', 'Une décimale maximum.'],
    ['defaultPortionG', '0', 'Doit être supérieur à 0.'],
  ] as const)('refuse %s = « %s »', (field, value, message) => {
    const result = foodSchema.safeParse({ ...VALID, [field]: value });
    expect(result.error?.issues[0]).toMatchObject({ path: [field], message });
  });
});

describe('foodToInput', () => {
  it('reprend un aliment existant', () => {
    expect(foodToInput(OATS)).toEqual({
      name: 'Flocons d’avoine',
      category: 'feculents',
      kcal: '367',
      protein: '13,5',
      fat: '7',
      carbs: '59',
      fiber: '',
      sugars: '',
      salt: '',
      sat_fat: '',
      defaultPortionG: '40',
    });
    expect(foodToInput(OLD_BREAD).defaultPortionG).toBe('');
  });
});
```

- [ ] **Étape 5 : implémentation (`foodSchema.ts`)**

```ts
import { z } from 'zod';
import type { FoodInput } from '../../data/foodsRepo';
import { FOOD_CATEGORIES, type Food, type FoodCategory } from '../../domain/foods';
import { MAX_NAME_LENGTH, MAX_NUTRIENT_VALUE, MAX_QUANTITY_G } from '../../domain/limits';
import { amountToText } from '../../ui/numberInput';
import { amount, requiredAmount } from '../shared/amountSchema';

const KCAL = { decimals: 0, max: MAX_NUTRIENT_VALUE } as const;
const GRAMS = { decimals: 1, max: MAX_NUTRIENT_VALUE } as const;
const PORTION = { decimals: 1, max: MAX_QUANTITY_G, positive: true } as const;

export const foodSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(1, 'Donne un nom à cet aliment.')
      .max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH} caractères maximum.`),
    category: z.enum(FOOD_CATEGORIES, { error: 'Choisis une catégorie.' }),
    kcal: requiredAmount(KCAL),
    protein: requiredAmount(GRAMS),
    fat: requiredAmount(GRAMS),
    carbs: requiredAmount(GRAMS),
    fiber: amount(GRAMS),
    sugars: amount(GRAMS),
    salt: amount(GRAMS),
    sat_fat: amount(GRAMS),
    defaultPortionG: amount(PORTION),
  })
  .transform(
    ({ name, category, defaultPortionG, ...per100g }): FoodInput => ({
      name,
      category,
      per100g,
      defaultPortionG,
    }),
  );

export type FoodFormInput = z.input<typeof foodSchema>;
export type FoodFormOutput = z.output<typeof foodSchema>;

export function emptyFoodInput(category: FoodCategory = 'divers'): FoodFormInput {
  return {
    name: '',
    category,
    kcal: '',
    protein: '',
    fat: '',
    carbs: '',
    fiber: '',
    sugars: '',
    salt: '',
    sat_fat: '',
    defaultPortionG: '',
  };
}
export const EMPTY_FOOD_INPUT = emptyFoodInput();

export function foodToInput(food: Food): FoodFormInput {
  const values = food.per100g;
  return {
    name: food.name,
    category: food.category,
    kcal: String(values.kcal),
    protein: amountToText(values.protein),
    fat: amountToText(values.fat),
    carbs: amountToText(values.carbs),
    fiber: amountToText(values.fiber ?? null),
    sugars: amountToText(values.sugars ?? null),
    salt: amountToText(values.salt ?? null),
    sat_fat: amountToText(values.sat_fat ?? null),
    defaultPortionG: amountToText(food.defaultPortionG),
  };
}
```

`features → data` est permis (type `FoodInput`).

- [ ] **Étape 6 : `npx vitest run src/domain src/features/shared src/features/foods src/features/entry`**, puis `npx vitest run --coverage` et vérifier 100 % des branches de `src/domain`. **Commit**

```bash
git add src/domain src/features/shared src/features/foods src/features/entry/quickEntrySchema.ts
git commit -m "feat(aliments): filtre de Mes aliments et schéma du formulaire d'aliment"
```

### Tâche 12 : champ de sélection et fiche d'aliment

**Fichiers :**
- Créer : `src/ui/SelectField.tsx` (+ test), `src/features/foods/FoodSheet.tsx` (+ test)

- [ ] **Étape 1 : `SelectField` (test puis code)**

Test : le libellé nomme le `select`, l'erreur le décrit (`aria-invalid`, `aria-describedby`), les options sont rendues.

```tsx
import { useId, type Ref, type SelectHTMLAttributes } from 'react';

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly { value: string; label: string }[];
  error?: string;
  ref?: Ref<HTMLSelectElement>;
}

/** Liste déroulante native libellée, même apparence que TextField (16 px, pas de zoom iOS). */
export function SelectField({
  label,
  options,
  error,
  id,
  className,
  ref,
  ...select
}: SelectFieldProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const messageId = `${selectId}-message`;
  return (
    <div className={className}>
      <label htmlFor={selectId} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? messageId : undefined}
        className="h-12 w-full cursor-pointer rounded-control border border-field-line bg-bg px-3 text-base text-ink outline-hidden transition-colors duration-200 focus-visible:border-brand-to focus-visible:ring-2 focus-visible:ring-brand-from/40 aria-invalid:border-status-bad"
        {...select}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={messageId} className="mt-1.5 text-sm font-semibold text-status-bad-ink">
          {error}
        </p>
      )}
    </div>
  );
}
```

- [ ] **Étape 2 : tests de `FoodSheet`**

`FoodSheet` reçoit `{ open: boolean; food: Food | null; defaultCategory?: FoodCategory; onClose: () => void }`. Simuler `../../data/queries` (`useSaveFood`, `useSetFoodArchived`, `useDeleteFood` → `{ mutateAsync }`) et rendre dans un `ToastProvider` (`src/ui/Toast.tsx`).

Cas à couvrir (écrire chaque test en entier) :
1. Création : titre « Nouvel aliment », champs vides, catégorie par défaut ; saisir nom + kcal + P + L + G, « Enregistrer » → `save.mutateAsync({ id: undefined, input: {…} })`, `onClose` appelé, toast « Aliment enregistré. ».
2. Validation : « Enregistrer » sans nom → « Donne un nom à cet aliment. », aucun appel.
3. Édition : titre « Modifier l’aliment », champs préremplis (`OATS`) ; « Enregistrer » → `save.mutateAsync({ id: 'f-oats', input: … })`.
4. Échec d'enregistrement : `FormAlert` d'erreur dans le panneau, `onClose` non appelé.
5. « Archiver » sur un aliment actif → `archive.mutateAsync({ id, archived: true })`, toast « « Flocons d’avoine » archivé. », `onClose`. Sur `OLD_BREAD` (archivé), le bouton s'appelle « Désarchiver » et envoie `archived: false`.
6. « Supprimer » → `ConfirmDialog` « Supprimer cet aliment ? » → « Supprimer » → `remove.mutateAsync('f-oats')` ; résultat `'deleted'` : toast « « Flocons d’avoine » supprimé. » ; résultat `'archived'` : toast « « Flocons d’avoine » est utilisé dans tes repas ou tes favoris : il a été archivé. ». Les deux panneaux se ferment.
7. Création : ni « Archiver » ni « Supprimer ».

- [ ] **Étape 3 : implémentation de `FoodSheet`**

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useState } from 'react';
import { useForm } from 'react-hook-form';
import { userMessage } from '../../data/errors';
import { useDeleteFood, useSaveFood, useSetFoodArchived } from '../../data/queries';
import { CATEGORY_LABELS, FOOD_CATEGORIES, type Food, type FoodCategory } from '../../domain/foods';
import { MAX_NAME_LENGTH } from '../../domain/limits';
import {
  BASE_NUTRIENTS,
  EXTRA_NUTRIENTS,
  NUTRIENT_LABELS,
  type NutrientKey,
} from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { FormAlert } from '../../ui/FormAlert';
import { SelectField } from '../../ui/SelectField';
import { Sheet } from '../../ui/Sheet';
import { TextField } from '../../ui/TextField';
import { useToast } from '../../ui/Toast';
import {
  emptyFoodInput,
  foodSchema,
  foodToInput,
  type FoodFormInput,
  type FoodFormOutput,
} from './foodSchema';

const CATEGORY_OPTIONS = FOOD_CATEGORIES.map((value) => ({ value, label: CATEGORY_LABELS[value] }));

function unitLabel(key: NutrientKey): string {
  return key === 'kcal' ? `${NUTRIENT_LABELS[key]} (kcal)` : `${NUTRIENT_LABELS[key]} (g)`;
}

interface FoodSheetProps {
  open: boolean;
  /** `null` : création. */
  food: Food | null;
  defaultCategory?: FoodCategory;
  onClose: () => void;
}

/** Création et modification d'un aliment (valeurs pour 100 g). Remonté à chaque ouverture (`key`). */
export function FoodSheet({ open, food, defaultCategory, onClose }: FoodSheetProps) {
  const formId = useId();
  const toast = useToast();
  const saveFood = useSaveFood();
  const setArchived = useSetFoodArchived();
  const deleteFood = useDeleteFood();
  const [formError, setFormError] = useState<string | null>(null);
  const [archiving, setArchiving] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FoodFormInput, unknown, FoodFormOutput>({
    resolver: zodResolver(foodSchema),
    defaultValues: food ? foodToInput(food) : emptyFoodInput(defaultCategory),
  });

  const onSubmit = handleSubmit(async (input) => {
    setFormError(null);
    try {
      await saveFood.mutateAsync({ id: food?.id, input });
      toast({ message: 'Aliment enregistré.' });
      onClose();
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  async function toggleArchived() {
    if (!food) return;
    setArchiving(true);
    setFormError(null);
    try {
      await setArchived.mutateAsync({ id: food.id, archived: !food.archived });
      toast({
        message: food.archived ? `« ${food.name} » désarchivé.` : `« ${food.name} » archivé.`,
      });
      onClose();
    } catch (error) {
      setFormError(userMessage(error));
      setArchiving(false);
    }
  }

  async function confirmDelete() {
    if (!food) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      const result = await deleteFood.mutateAsync(food.id);
      toast({
        message:
          result === 'deleted'
            ? `« ${food.name} » supprimé.`
            : `« ${food.name} » est utilisé dans tes repas ou tes favoris : il a été archivé.`,
      });
      setConfirming(false);
      onClose();
    } catch (error) {
      setDeleteError(userMessage(error));
      setDeleting(false);
    }
  }

  return (
    <>
      <Sheet
        open={open}
        title={food ? 'Modifier l’aliment' : 'Nouvel aliment'}
        onClose={onClose}
        footer={
          <div className="flex flex-col gap-2">
            <Button type="submit" form={formId} loading={isSubmitting} disabled={archiving}>
              Enregistrer
            </Button>
            {food && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="ghost"
                  loading={archiving}
                  disabled={isSubmitting}
                  onClick={() => void toggleArchived()}
                >
                  {food.archived ? 'Désarchiver' : 'Archiver'}
                </Button>
                <Button
                  variant="ghost"
                  disabled={isSubmitting || archiving}
                  onClick={() => {
                    setDeleteError(null);
                    setConfirming(true);
                  }}
                >
                  Supprimer
                </Button>
              </div>
            )}
          </div>
        }
      >
        <form id={formId} noValidate onSubmit={onSubmit} className="flex flex-col gap-4">
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <TextField
            label="Nom"
            autoComplete="off"
            maxLength={MAX_NAME_LENGTH}
            error={errors.name?.message}
            {...register('name')}
          />
          <SelectField
            label="Catégorie"
            options={CATEGORY_OPTIONS}
            error={errors.category?.message}
            {...register('category')}
          />
          <fieldset className="flex flex-col gap-3">
            <legend className="mb-2 text-sm font-semibold">Valeurs pour 100 g</legend>
            <div className="grid grid-cols-2 gap-3">
              {BASE_NUTRIENTS.map((key) => (
                <TextField
                  key={key}
                  label={unitLabel(key)}
                  inputMode={key === 'kcal' ? 'numeric' : 'decimal'}
                  autoComplete="off"
                  error={errors[key]?.message}
                  {...register(key)}
                />
              ))}
              {EXTRA_NUTRIENTS.map((key) => (
                <TextField
                  key={key}
                  label={unitLabel(key)}
                  inputMode="decimal"
                  autoComplete="off"
                  hint="Facultatif"
                  error={errors[key]?.message}
                  {...register(key)}
                />
              ))}
            </div>
          </fieldset>
          <TextField
            label="Portion habituelle (g)"
            inputMode="decimal"
            autoComplete="off"
            hint="Facultatif. Les liquides en grammes : 1 ml ≈ 1 g."
            error={errors.defaultPortionG?.message}
            {...register('defaultPortionG')}
          />
        </form>
      </Sheet>
      <ConfirmDialog
        open={confirming}
        title="Supprimer cet aliment ?"
        confirmLabel="Supprimer"
        danger
        pending={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onClose={() => setConfirming(false)}
      >
        S’il est utilisé dans un repas ou un favori, il sera archivé : il disparaîtra de la
        recherche, sans changer tes repas.
      </ConfirmDialog>
    </>
  );
}
```

- [ ] **Étape 4 : tests verts. Commit**

```bash
git add src/ui/SelectField.tsx src/ui/SelectField.test.tsx src/features/foods
git commit -m "feat(aliments): fiche de création et de modification d'un aliment"
```

### Tâche 13 : page Mes aliments

**Fichiers :**
- Créer : `src/features/foods/FoodsPage.tsx` (+ test)
- Modifier : `src/app/routes.tsx`, `src/features/settings/SettingsPage.tsx` (+ test)

Comportement :
- `SettingsSubpage title="Mes aliments"`.
- Bouton principal « Nouvel aliment » (icône `Plus`) : ouvre `FoodSheet` en création, catégorie par défaut = catégorie filtrée (ou `divers` si « Toutes »).
- `TextField type="search"` « Rechercher un aliment » ; `SelectField` « Catégorie » (option `all` « Toutes les catégories » + les 8) ; case « Afficher les aliments archivés » (`label` englobant, 44 px de haut).
- `<p role="status" className="text-sm text-mut">` : « 3 aliments », « 1 aliment », « Aucun aliment ne correspond. ».
- Liste (`ul`) : un bouton par aliment ; nom accessible = nom de l'aliment, suivi de « , archivé » s'il l'est ; détail « 367 kcal · P 13,5 g · L 7 g · G 59 g pour 100 g » ; badge visible « Archivé ». Toucher ouvre `FoodSheet` sur cet aliment.
- `FoodSheet` est monté avec une `key` qui change à chaque ouverture (compteur), pour repartir des bonnes valeurs.
- Aucun aliment du tout (liste vide sans filtre) : « Ajoute ton premier aliment. ».
- Chargement / erreur : comme `GoalsSettingsPage` (« Chargement de tes aliments… », `LoadError` « Impossible de charger tes aliments. »).

- [ ] **Étape 1 : tests** — simuler `useFoods` (données `FOODS` des fixtures) et `FoodSheet` :

```tsx
vi.mock('./FoodSheet', () => ({
  FoodSheet: (props: { open: boolean; food: Food | null; defaultCategory?: string }) =>
    props.open ? (
      <p>
        Fiche {props.food?.name ?? 'nouvelle'} ({props.defaultCategory ?? 'aucune'})
      </p>
    ) : null,
}));
```

Cas : liste des actifs triés (« Flocons d’avoine », « Lait demi-écrémé », « Œuf entier ») et « 3 aliments » ; recherche « lait » → 1 ; catégorie `laitiers` ; archivés affichés sur demande, avec « archivé » dans le nom accessible ; clic sur un aliment ouvre sa fiche ; « Nouvel aliment » après le filtre `laitiers` ouvre la fiche avec `laitiers` ; état vide ; erreur avec « Réessayer ».

- [ ] **Étape 2 : implémentation** selon le comportement ci-dessus (`filterFoods` du domaine, `formatNumber` / `formatNutrient` de `ui/format`, état `filter: FoodFilter` et `sheet: { food: Food | null; key: number } | null`).

- [ ] **Étape 3 : route et sommaire** — route `/reglages/aliments` ; dans `SettingsPage`, `<SettingsLink to="/reglages/aliments" icon={Apple} label="Mes aliments" detail="Valeurs pour 100 g, portions" />` (icône `Apple` de `lucide-react`) ; test du lien dans `SettingsPage.test.tsx`.

- [ ] **Étape 4 : tests verts. Commit**

```bash
git add src/features/foods src/features/settings src/app/routes.tsx
git commit -m "feat(aliments): page Mes aliments (recherche, catégories, archives)"
```

### Tâche 14 : favoris illisibles, renommer, supprimer (couche données)

**Fichiers :**
- Modifier : `src/data/favoritesRepo.ts`, `src/data/queries.ts`, `src/features/entry/FavoritePicker.tsx`
- Tests : `src/data/favoritesRepo.test.ts`, `src/data/queries.test.tsx`, `src/features/entry/FavoritePicker.test.tsx`, `src/features/entry/EntryForm.test.tsx`, `src/features/entry/EntrySheet.test.tsx`

- [ ] **Étape 1 : tests du repository** (réutiliser la ligne `ROW` de `favoritesRepo.test.ts`)

```ts
describe('favoritesRepo.list', () => {
  it('sépare les favoris illisibles au lieu d’échouer', async () => {
    const broken = { ...ROW, id: 'bad', name: 'Cassé', items: [{ label: 42 }] };
    const { client } = fakeTableClient(fakeQuery({ data: [ROW, broken], error: null }));
    const result = await createFavoritesRepo(client).list();
    expect(result.favorites.map((favorite) => favorite.id)).toEqual([ROW.id]);
    expect(result.unreadable).toEqual([{ id: 'bad', name: 'Cassé' }]);
  });
});
describe('favoritesRepo.rename', () => {
  it('renomme ce favori, nom nettoyé', async () => {
    const query = fakeQuery({ data: { ...ROW, name: 'Petit-déj' }, error: null });
    const { client } = fakeTableClient(query);
    const favorite = await createFavoritesRepo(client).rename(ROW.id, '  Petit-déj ');
    expect(query.calls).toEqual([
      ['update', [{ name: 'Petit-déj' }]],
      ['eq', ['id', ROW.id]],
      ['select', []],
      ['single', []],
    ]);
    expect(favorite.name).toBe('Petit-déj');
  });
});
describe('favoritesRepo.remove', () => {
  it('supprime ce favori', async () => {
    const query = fakeQuery({ data: null, error: null });
    const { client } = fakeTableClient(query);
    await createFavoritesRepo(client).remove('fav1');
    expect(query.calls).toEqual([
      ['delete', []],
      ['eq', ['id', 'fav1']],
    ]);
  });
  it('lève une DataError en cas d’échec', async () => {
    const { client } = fakeTableClient(fakeQuery({ data: null, error: { message: 'x' } }));
    await expect(createFavoritesRepo(client).remove('fav1')).rejects.toBeInstanceOf(DataError);
  });
});
```

Adapter le test existant de `list` à la nouvelle forme (`result.favorites`).

- [ ] **Étape 2 : implémentation** (importer `ensureOk`)

```ts
export interface UnreadableFavorite {
  id: string;
  name: string;
}

/** Une ligne mal formée en base ne bloque plus tous les favoris : elle est mise à part. */
export interface FavoriteList {
  favorites: Favorite[];
  unreadable: UnreadableFavorite[];
}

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
```

- [ ] **Étape 3 : hooks** — dans `queries.ts` :

```ts
function useFavoritesMutation<TVariables, TResult>(
  mutationFn: (variables: TVariables) => Promise<TResult>,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: queryKeys.favorites }),
  });
}

export function useRenameFavorite() {
  return useFavoritesMutation(({ id, name }: { id: string; name: string }) =>
    getRepos().favorites.rename(id, name),
  );
}

export function useDeleteFavorite() {
  return useFavoritesMutation((id: string) => getRepos().favorites.remove(id));
}
```

Tests correspondants dans `queries.test.tsx` (appel du repository, relecture de `favorites`).

- [ ] **Étape 4 : `FavoritePicker`** — lire `favorites.data.favorites` ; dans l'état d'erreur, afficher sous « Impossible de charger tes favoris. » un `<p className="mt-1 text-sm text-mut">{userMessage(favorites.error)}</p>` (point de la feuille de route). Mettre à jour les données simulées de `useFavorites` dans `FavoritePicker.test.tsx`, `EntryForm.test.tsx`, `EntrySheet.test.tsx` et `queries.test.tsx` : `{ favorites: [...], unreadable: [] }`. Ajouter un test : l'erreur de chargement affiche le message de `userMessage`.

- [ ] **Étape 5 : `npx vitest run`** (suite complète : la forme des données a changé). **Commit**

```bash
git add src/data src/features/entry
git commit -m "feat(favoris): favoris illisibles mis à part, renommer et supprimer"
```

### Tâche 15 : page Mes favoris, point de contrôle de la partie B

**Fichiers :**
- Créer : `src/features/favorites/FavoritesPage.tsx` (+ test)
- Modifier : `src/app/routes.tsx`, `src/features/settings/SettingsPage.tsx` (+ test)

Comportement :
- `SettingsSubpage title="Mes favoris"`, phrase d'aide « Pour créer un favori, coche « Enregistrer comme favori » en ajoutant un repas. »
- Liste des favoris lisibles : icône `Star`, nom, détail « {SLOT_LABELS[defaultSlot] ou « Tout moment »} · 2 lignes · 540 kcal » (`itemsTotals`, `formatNumber`), deux boutons icônes de 44 px : « Renommer {nom} » (`Pencil`) et « Supprimer {nom} » (`Trash2`).
- Renommer : `Sheet` « Renommer le favori » avec un `TextField` « Nom » (prérempli, 1 à 80 caractères après `trim`, messages « Donne un nom à ce favori. » / « 80 caractères maximum. »), bouton « Enregistrer » ; succès → fermeture ; échec → `FormAlert`.
- Supprimer : `ConfirmDialog` « Supprimer ce favori ? », « Tes repas déjà saisis ne changent pas. », `danger`.
- Section « Favoris illisibles » (si `unreadable` n'est pas vide) : « Ces favoris sont abîmés et ne peuvent plus être utilisés. Supprime-les. » ; chaque ligne : nom + bouton « Supprimer {nom} » (même confirmation).
- Vide (aucun favori, aucun illisible) : « Aucun favori pour l’instant. »
- Chargement / erreur : « Chargement de tes favoris… », `LoadError` « Impossible de charger tes favoris. ».

- [ ] **Étape 1 : tests** — simuler `useFavorites`, `useRenameFavorite`, `useDeleteFavorite`. Cas : liste et détail ; renommer (saisie, envoi `{ id, name }`, fermeture) ; renommer avec un nom vide (message, aucun envoi) ; échec du renommage ; suppression après confirmation ; favori illisible listé et supprimable ; état vide ; erreur de chargement et « Réessayer ».

- [ ] **Étape 2 : implémentation**, schéma du nom en local :

```ts
const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Donne un nom à ce favori.')
    .max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH} caractères maximum.`),
});
```

Le panneau de renommage est un composant local `RenameFavoriteSheet` monté avec `key={favorite.id}`.

- [ ] **Étape 3 : route** `/reglages/favoris` ; lien du sommaire `<SettingsLink to="/reglages/favoris" icon={Star} label="Mes favoris" detail="Renommer, supprimer" />` + test.

- [ ] **Étape 4 : tests verts. Commit**

```bash
git add src/features/favorites src/features/settings src/app/routes.tsx
git commit -m "feat(favoris): page Mes favoris"
```

- [ ] **Étape 5 : point de contrôle B** — même procédure qu'au point A (suite complète, build, `check:secrets`, revues, vérification visuelle de Mes aliments, de la fiche d'aliment et de Mes favoris à 375 px en clair et en sombre). Signaler au propriétaire : migration `delete_food` appliquée sur le projet, partie B testable.

---

# Partie C — Compte et RGPD

### Tâche 16 : changement de mot de passe et renvoi de confirmation (couche données)

**Fichiers :**
- Modifier : `src/data/authRepo.ts`, `src/data/errors.ts`
- Tests : `src/data/authRepo.test.ts`, `src/data/errors.test.ts`

- [ ] **Étape 1 : tests** (suivre le faux client `auth` déjà utilisé dans `authRepo.test.ts`)

```ts
describe('authRepo.changePassword', () => {
  it('vérifie le mot de passe actuel puis enregistre le nouveau', async () => {
    // signInWithPassword → { data: {}, error: null } ; updateUser → { data: {}, error: null }
    await repo.changePassword(' Theo@Example.com ', 'ancien-mdp', 'nouveau-mdp');
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'theo@example.com',
      password: 'ancien-mdp',
    });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nouveau-mdp' });
  });
  it('mot de passe actuel faux : message dédié, rien n’est modifié', async () => {
    // signInWithPassword → { error: { code: 'invalid_credentials', status: 400 } }
    await expect(repo.changePassword('t@e.com', 'faux', 'nouveau-mdp')).rejects.toThrow(
      'Mot de passe actuel incorrect.',
    );
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
  it('nouveau mot de passe refusé : message de Supabase Auth traduit', async () => {
    // updateUser → { error: { code: 'same_password' } }
    await expect(repo.changePassword('t@e.com', 'a', 'a')).rejects.toThrow(
      'Choisis un mot de passe différent de l’actuel.',
    );
  });
});
describe('authRepo.resendConfirmation', () => {
  it('renvoie l’email d’inscription vers l’app', async () => {
    await repo.resendConfirmation(' T@E.com ', 'https://app.test/');
    expect(auth.resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 't@e.com',
      options: { emailRedirectTo: 'https://app.test/' },
    });
  });
  it('traduit une erreur', async () => {
    // resend → { error: { code: 'over_email_send_rate_limit' } }
    await expect(repo.resendConfirmation('t@e.com', 'x')).rejects.toThrow('Trop de tentatives');
  });
});
```

Dans `errors.test.ts` :

```ts
describe('isEmailNotConfirmed', () => {
  it('reconnaît une connexion refusée faute de confirmation', () => {
    const error = new DataError('x', { cause: { code: 'email_not_confirmed' } });
    expect(isEmailNotConfirmed(error)).toBe(true);
  });
  it('faux pour les autres erreurs', () => {
    expect(isEmailNotConfirmed(new DataError('x', { cause: { code: 'invalid_credentials' } }))).toBe(false);
    expect(isEmailNotConfirmed(new Error('x'))).toBe(false);
  });
});
```

- [ ] **Étape 2 : implémentation**

`errors.ts` :

```ts
export const WRONG_CURRENT_PASSWORD = 'Mot de passe actuel incorrect.';

/** Connexion refusée parce que l'email n'est pas encore confirmé (proposer un renvoi). */
export function isEmailNotConfirmed(error: unknown): boolean {
  return (
    error instanceof DataError &&
    (error.cause as AuthErrorLike | undefined)?.code === 'email_not_confirmed'
  );
}
```

`authRepo.ts`, dans l'objet renvoyé :

```ts
    /**
     * Changement depuis les Réglages : le mot de passe actuel est vérifié d'abord (même compte,
     * la session est seulement renouvelée), pour qu'un appareil resté ouvert ne suffise pas.
     */
    async changePassword(email: string, current: string, next: string): Promise<void> {
      const check = await client.auth.signInWithPassword({
        email: normalizeEmail(email),
        password: current,
      });
      if (check.error) {
        if (check.error.code === 'invalid_credentials') {
          throw new DataError(WRONG_CURRENT_PASSWORD, { cause: check.error });
        }
        fail(check.error);
      }
      const { error } = await client.auth.updateUser({ password: next });
      if (error) fail(error);
    },

    /** Renvoie l'email de confirmation d'inscription ; le lien ramène à `redirectTo`. */
    async resendConfirmation(email: string, redirectTo: string): Promise<void> {
      const { error } = await client.auth.resend({
        type: 'signup',
        email: normalizeEmail(email),
        options: { emailRedirectTo: redirectTo },
      });
      if (error) fail(error);
    },
```

- [ ] **Étape 3 : tests verts. Commit**

```bash
git add src/data
git commit -m "feat(auth): changement de mot de passe vérifié et renvoi de la confirmation"
```

### Tâche 17 : page de changement de mot de passe

**Fichiers :**
- Modifier : `src/features/auth/schemas.ts` (+ test), `src/features/settings/SettingsSubpage.tsx`
- Créer : `src/features/account/ChangePasswordPage.tsx` (+ test)
- Modifier : `src/app/routes.tsx`

- [ ] **Étape 1 : schéma (test puis code)**

```ts
export const changePasswordSchema = z
  .object({
    current: z.string().min(1, 'Saisis ton mot de passe actuel.'),
    password: newPassword,
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    message: 'Les mots de passe ne correspondent pas.',
    path: ['confirm'],
  })
  .refine((values) => values.password !== values.current, {
    message: 'Choisis un mot de passe différent de l’actuel.',
    path: ['password'],
  });

export type ChangePasswordInput = z.input<typeof changePasswordSchema>;
export type ChangePasswordOutput = z.output<typeof changePasswordSchema>;
```

Tests : valide ; actuel vide ; nouveau trop court (« 8 caractères minimum. ») ; confirmation différente ; nouveau identique à l'actuel.

- [ ] **Étape 2 : `SettingsSubpage` accepte un retour personnalisé**

Ajouter la prop `back?: { to: string; label: string }` (par défaut `{ to: '/reglages', label: 'Réglages' }`) et l'utiliser dans le lien de retour.

- [ ] **Étape 3 : tests de la page**

Simuler `../../data/repos` (`auth.changePassword`) et `../auth/AuthProvider` (`useAuth: () => ({ session: { user: { email: 'theo@example.com' } } })`). Cas :
1. Titre « Mot de passe », retour « Compte » vers `/reglages/compte`.
2. Saisie valide → `changePassword('theo@example.com', 'ancien-mdp', 'nouveau-mdp')`, `FormAlert` « Mot de passe modifié. », champs vidés.
3. Erreur du repository (`new DataError('Mot de passe actuel incorrect.')`) → `role="alert"` avec ce texte.
4. Validation : confirmation différente → message, aucun appel.
5. Double clic sur « Enregistrer » → un seul appel.

- [ ] **Étape 4 : implémentation**

```tsx
import { zodResolver } from '@hookform/resolvers/zod';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { DataError, GENERIC_ERROR, userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { TextField } from '../../ui/TextField';
import { useAuth } from '../auth/AuthProvider';
import {
  changePasswordSchema,
  type ChangePasswordInput,
  type ChangePasswordOutput,
} from '../auth/schemas';
import { SettingsSubpage } from '../settings/SettingsSubpage';

const EMPTY: ChangePasswordInput = { current: '', password: '', confirm: '' };

export function ChangePasswordPage() {
  const email = useAuth().session?.user.email ?? null;
  const [formError, setFormError] = useState<string | null>(null);
  const [done, setDone] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting },
  } = useForm<ChangePasswordInput, unknown, ChangePasswordOutput>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: EMPTY,
  });

  const onSubmit = handleSubmit(async ({ current, password }) => {
    setFormError(null);
    setDone(false);
    try {
      if (!email) throw new DataError(GENERIC_ERROR);
      await getRepos().auth.changePassword(email, current, password);
      reset(EMPTY);
      setDone(true);
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <SettingsSubpage title="Mot de passe" back={{ to: '/reglages/compte', label: 'Compte' }}>
      <form
        noValidate
        onSubmit={onSubmit}
        className="flex flex-col gap-4 rounded-card bg-card p-4 shadow-card"
      >
        {done && <FormAlert tone="success">Mot de passe modifié.</FormAlert>}
        {formError && <FormAlert tone="error">{formError}</FormAlert>}
        <TextField
          label="Mot de passe actuel"
          type="password"
          autoComplete="current-password"
          error={errors.current?.message}
          {...register('current')}
        />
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
    </SettingsSubpage>
  );
}
```

- [ ] **Étape 5 : route** `/reglages/mot-de-passe` sous `AppShell` (pas sous `RequireRecovery`). Vérifier que `RecoveryRedirect` n'interfère pas : en mode récupération, toute navigation mène déjà à `/nouveau-mot-de-passe`.

- [ ] **Étape 6 : tests verts. Commit**

```bash
git add src/features/auth/schemas.ts src/features/auth/schemas.test.ts src/features/account src/features/settings/SettingsSubpage.tsx src/app/routes.tsx
git commit -m "feat(compte): changement de mot de passe depuis les réglages"
```

### Tâche 18 : export des données (CSV, lecture paginée, fichiers)

**Fichiers :**
- Dépendance : `npm install fflate`
- Créer : `src/domain/csv.ts` (+ test), `src/data/accountRepo.ts` (+ test), `src/features/account/exportFiles.ts` (+ test), `src/ui/download.ts` (+ test)
- Modifier : `src/data/repos.ts`

- [ ] **Étape 1 : `npm install fflate`** (MIT, sans dépendance, environ 8 kB pour `zipSync`). Vérifier `npm audit --omit=dev` : 0 vulnérabilité de production.

- [ ] **Étape 2 : tests de `csv.ts` (domaine, 100 % des branches)**

```ts
import { describe, expect, it } from 'vitest';
import { toCsv } from './csv';

describe('toCsv', () => {
  it('écrit l’en-tête puis une ligne par objet, en CRLF', () => {
    expect(toCsv([{ a: 1, b: 'x' }], ['a', 'b'])).toBe('a,b\r\n1,x\r\n');
  });
  it('écrit l’en-tête seul pour une table vide', () => {
    expect(toCsv([], ['a', 'b'])).toBe('a,b\r\n');
  });
  it('met entre guillemets et double les guillemets si besoin', () => {
    expect(toCsv([{ a: 'dit "oui", puis\nnon' }], ['a'])).toBe('a\r\n"dit ""oui"", puis\nnon"\r\n');
  });
  it('null et undefined donnent une cellule vide ; booléens et nombres en texte', () => {
    expect(toCsv([{ a: null, b: undefined, c: true, d: 10.5 }], ['a', 'b', 'c', 'd'])).toBe(
      'a,b,c,d\r\n,,true,10.5\r\n',
    );
  });
  it('tableaux et objets en JSON', () => {
    expect(toCsv([{ a: ['fiber', 'salt'], b: { x: 1 } }], ['a', 'b'])).toBe(
      'a,b\r\n"[""fiber"",""salt""]","{""x"":1}"\r\n',
    );
  });
});
```

- [ ] **Étape 3 : `csv.ts`**

```ts
/** Cellule CSV (RFC 4180) : guillemets si la valeur contient une virgule, un guillemet ou un saut de ligne. */
function cell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const text = typeof value === 'object' ? JSON.stringify(value) : String(value);
  return /[",\r\n]/.test(text) ? `"${text.replaceAll('"', '""')}"` : text;
}

/** Tableau d'objets → CSV RFC 4180 (virgule, CRLF), colonnes dans l'ordre donné, en-tête compris. */
export function toCsv(rows: readonly Record<string, unknown>[], columns: readonly string[]): string {
  const lines = [columns.join(','), ...rows.map((row) => columns.map((key) => cell(row[key])).join(','))];
  return `${lines.join('\r\n')}\r\n`;
}
```

- [ ] **Étape 4 : tests de `accountRepo.ts`**

Faux client propre au test : `from(table)` renvoie une requête factice dont le résultat est pris dans une file par table ; `rpc` et `auth.signOut` sont des `vi.fn`.

```ts
import { describe, expect, it, vi } from 'vitest';
import type { AppSupabaseClient } from './supabaseClient';
import { fakeQuery } from '../test/fakeSupabase';
import { createAccountRepo } from './accountRepo';
import { DataError } from './errors';

function fakeClient(pages: Record<string, unknown[][]>) {
  const queries: Record<string, Array<ReturnType<typeof fakeQuery>>> = {};
  const from = vi.fn((table: string) => {
    const query = fakeQuery({ data: pages[table]?.shift() ?? [], error: null });
    (queries[table] ??= []).push(query);
    return query.builder;
  });
  const rpc = vi.fn(() => fakeQuery({ data: null, error: null }).builder);
  const signOut = vi.fn().mockResolvedValue({ error: null });
  const client = { from, rpc, auth: { signOut } } as unknown as AppSupabaseClient;
  return { client, from, rpc, signOut, queries };
}

describe('accountRepo.exportData', () => {
  it('lit chaque table par pages de 1 000 lignes', async () => {
    const page = Array.from({ length: 1000 }, (_, i) => ({ id: `m${i}` }));
    const { client, queries } = fakeClient({
      profiles: [[{ user_id: 'u1' }]],
      meals: [page, [{ id: 'last' }]],
    });
    const data = await createAccountRepo(client).exportData();
    expect(data.profile).toEqual({ user_id: 'u1' });
    expect(data.meals).toHaveLength(1001);
    expect(data.goals).toEqual([]);
    expect(queries.meals.map((q) => q.calls.find(([name]) => name === 'range')?.[1])).toEqual([
      [0, 999],
      [1000, 1999],
    ]);
  });
  it('profil absent : null', async () => {
    const { client } = fakeClient({});
    expect((await createAccountRepo(client).exportData()).profile).toBeNull();
  });
  it('lève une DataError si une lecture échoue', async () => {
    const from = vi.fn(() => fakeQuery({ data: null, error: { message: 'boom' } }).builder);
    const client = { from } as unknown as AppSupabaseClient;
    await expect(createAccountRepo(client).exportData()).rejects.toBeInstanceOf(DataError);
  });
});

describe('accountRepo.deleteAccount', () => {
  it('supprime le compte puis ferme la session locale', async () => {
    const { client, rpc, signOut } = fakeClient({});
    await createAccountRepo(client).deleteAccount();
    expect(rpc).toHaveBeenCalledWith('delete_my_account');
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
  it('échec : DataError, la session reste ouverte', async () => {
    const { client, rpc, signOut } = fakeClient({});
    rpc.mockReturnValue(fakeQuery({ data: null, error: { message: 'boom' } }).builder);
    await expect(createAccountRepo(client).deleteAccount()).rejects.toBeInstanceOf(DataError);
    expect(signOut).not.toHaveBeenCalled();
  });
});
```

- [ ] **Étape 5 : `accountRepo.ts`**

```ts
import type { Database } from './database.types';
import { ensureOk, unwrap } from './errors';
import type { AppSupabaseClient } from './supabaseClient';

type Tables = Database['public']['Tables'];
type Row<T extends keyof Tables> = Tables[T]['Row'];

/** Lignes brutes de toutes les tables de l'utilisateur (colonnes de la base), pour l'export RGPD. */
export interface AccountExport {
  profile: Row<'profiles'> | null;
  goals: Row<'goals'>[];
  foods: Row<'foods'>[];
  meals: Row<'meals'>[];
  meal_items: Row<'meal_items'>[];
  favorite_meals: Row<'favorite_meals'>[];
}

/** Limite de lignes d'une réponse PostgREST. */
const PAGE_SIZE = 1000;

/** Lit toutes les lignes, page par page, jusqu'à une page incomplète. */
async function selectAll<T>(
  page: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<T[]> {
  const rows: T[] = [];
  for (let from = 0; ; from += PAGE_SIZE) {
    const batch = unwrap(await page(from, from + PAGE_SIZE - 1));
    rows.push(...batch);
    if (batch.length < PAGE_SIZE) return rows;
  }
}

export function createAccountRepo(client: AppSupabaseClient) {
  return {
    /** La RLS ne laisse lire que les lignes de l'utilisateur connecté ; l'ordre par id rend la pagination stable. */
    async exportData(): Promise<AccountExport> {
      const [profiles, goals, foods, meals, mealItems, favorites] = await Promise.all([
        selectAll((from, to) =>
          client.from('profiles').select('*').order('user_id').range(from, to),
        ),
        selectAll((from, to) => client.from('goals').select('*').order('id').range(from, to)),
        selectAll((from, to) => client.from('foods').select('*').order('id').range(from, to)),
        selectAll((from, to) => client.from('meals').select('*').order('id').range(from, to)),
        selectAll((from, to) =>
          client.from('meal_items').select('*').order('id').range(from, to),
        ),
        selectAll((from, to) =>
          client.from('favorite_meals').select('*').order('id').range(from, to),
        ),
      ]);
      return {
        profile: profiles[0] ?? null,
        goals,
        foods,
        meals,
        meal_items: mealItems,
        favorite_meals: favorites,
      };
    },

    /** Suppression définitive (cascade sur toutes les tables), puis fermeture de la session locale. */
    async deleteAccount(): Promise<void> {
      ensureOk(await client.rpc('delete_my_account'));
      // Le compte n'existe plus : la révocation côté serveur est inutile, seule la session locale reste.
      await client.auth.signOut({ scope: 'local' });
    },
  };
}

export type AccountRepo = ReturnType<typeof createAccountRepo>;
```

`repos.ts` : ajouter `account: AccountRepo` et `account: createAccountRepo(client)`. Si un `unwrap` sur `[]` pose problème (il n'en pose pas : `[]` n'est pas `null`), le noter.

- [ ] **Étape 6 : tests de `exportFiles.ts`**

```ts
import { strFromU8, unzipSync } from 'fflate';
import { describe, expect, it } from 'vitest';
import type { AccountExport } from '../../data/accountRepo';
import { buildCsvFiles, buildJsonExport, exportFileName, EXPORT_TABLES, zipFiles } from './exportFiles';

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

describe('exportFileName', () => {
  it('date le fichier', () => {
    expect(exportFileName('2026-12-09', 'zip')).toBe('nutrisuivi-export-2026-12-09.zip');
  });
});

describe('buildJsonExport', () => {
  it('contient la date, l’email et toutes les tables', async () => {
    const blob = buildJsonExport(DATA, { email: 't@e.com', exportedAt: '2026-12-09T12:00:00.000Z' });
    expect(blob.type).toBe('application/json');
    const doc = JSON.parse(await blob.text());
    expect(doc).toMatchObject({ app: 'NutriSuivi', exportedAt: '2026-12-09T12:00:00.000Z', email: 't@e.com' });
    expect(doc.profile.display_name).toBe('Théo');
    expect(Object.keys(doc)).toEqual(
      expect.arrayContaining(['goals', 'foods', 'meals', 'meal_items', 'favorite_meals']),
    );
  });
});

describe('buildCsvFiles', () => {
  it('un fichier par table, avec BOM et en-tête même vide', () => {
    const files = buildCsvFiles(DATA);
    expect(Object.keys(files)).toEqual([
      'profil.csv',
      'objectifs.csv',
      'aliments.csv',
      'repas.csv',
      'lignes_de_repas.csv',
      'favoris.csv',
    ]);
    expect(files['profil.csv'].startsWith('﻿user_id,display_name,')).toBe(true);
    expect(files['profil.csv']).toContain('u1,Théo,10,15,"[""fiber""]"');
    expect(files['objectifs.csv']).toBe(`﻿${EXPORT_TABLES[1].columns.join(',')}\r\n`);
  });
});

describe('zipFiles', () => {
  it('produit un zip relisible', () => {
    const bytes = zipFiles({ 'a.csv': 'x,y\r\n' });
    expect(strFromU8(unzipSync(bytes)['a.csv'])).toBe('x,y\r\n');
  });
});
```

Ajouter un test de couverture des colonnes : pour chaque table, une ligne d'exemple complète (toutes les colonnes de `database.types.ts`) et `expect([...columns].sort()).toEqual(Object.keys(row).sort())`. Les lignes d'exemple se recopient depuis les types générés.

- [ ] **Étape 7 : `exportFiles.ts`**

```ts
import { strToU8, zipSync } from 'fflate';
import type { AccountExport } from '../../data/accountRepo';
import type { Database } from '../../data/database.types';
import { toCsv } from '../../domain/csv';
import type { IsoDate } from '../../domain/period';

type Tables = Database['public']['Tables'];
type Columns<T extends keyof Tables> = readonly (keyof Tables[T]['Row'] & string)[];

const NUTRIENTS = ['kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugars', 'salt', 'sat_fat'] as const;

const PROFILE_COLUMNS = [
  'user_id',
  'display_name',
  'tolerance_kcal_pct',
  'tolerance_macro_pct',
  'extra_nutrients',
  'consented_at',
  'created_at',
] as const satisfies Columns<'profiles'>;
const GOAL_COLUMNS = ['id', 'user_id', 'effective_from', ...NUTRIENTS, 'created_at'] as const satisfies Columns<'goals'>;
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
const MEAL_COLUMNS = ['id', 'user_id', 'eaten_on', 'slot', 'name', 'created_at'] as const satisfies Columns<'meals'>;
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
const FAVORITE_COLUMNS = ['id', 'user_id', 'name', 'default_slot', 'items', 'created_at'] as const satisfies Columns<'favorite_meals'>;

/** Fichiers CSV de l'export, dans l'ordre du zip. */
export const EXPORT_TABLES = [
  { file: 'profil.csv', columns: PROFILE_COLUMNS, rows: (d: AccountExport) => (d.profile ? [d.profile] : []) },
  { file: 'objectifs.csv', columns: GOAL_COLUMNS, rows: (d: AccountExport) => d.goals },
  { file: 'aliments.csv', columns: FOOD_COLUMNS, rows: (d: AccountExport) => d.foods },
  { file: 'repas.csv', columns: MEAL_COLUMNS, rows: (d: AccountExport) => d.meals },
  { file: 'lignes_de_repas.csv', columns: MEAL_ITEM_COLUMNS, rows: (d: AccountExport) => d.meal_items },
  { file: 'favoris.csv', columns: FAVORITE_COLUMNS, rows: (d: AccountExport) => d.favorite_meals },
] as const;

/** Marque d'ordre des octets : Excel lit alors le CSV en UTF-8 (accents). */
const BOM = '﻿';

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
```

Si TypeScript refuse les `rows(d)` dans le tableau `as const` (fonctions de types différents), typer `EXPORT_TABLES` avec une interface `{ file: string; columns: readonly string[]; rows: (data: AccountExport) => readonly object[] }` et garder les `satisfies` sur les constantes de colonnes.

- [ ] **Étape 8 : `download.ts` (test puis code)**

Test : remplacer `URL.createObjectURL` / `URL.revokeObjectURL` par des `vi.fn` (absents de jsdom), espionner `HTMLAnchorElement.prototype.click`, horloge simulée ; vérifier `download`, `href`, un clic, le lien retiré du DOM, `revokeObjectURL` appelé après 60 s.

```ts
/** Propose le téléchargement d'un fichier produit dans le navigateur. */
export function downloadBlob(blob: Blob, fileName: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.rel = 'noopener';
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari lit le fichier après le clic : on libère l'URL plus tard.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}
```

- [ ] **Étape 9 : `npx vitest run`, `npm run typecheck`, `npm run lint`. Commit**

```bash
git add package.json package-lock.json src/domain/csv.ts src/domain/csv.test.ts src/data src/features/account src/ui/download.ts src/ui/download.test.ts
git commit -m "feat(compte): export de toutes les données en JSON et en CSV"
```

### Tâche 19 : page Compte, suppression du compte, sommaire final

**Fichiers :**
- Créer : `src/features/auth/accountDeleted.ts` (+ test), `src/features/account/DeleteAccountSheet.tsx` (+ test), `src/features/account/AccountPage.tsx` (+ test)
- Modifier : `src/features/auth/LoginPage.tsx` (+ test), `src/features/settings/SettingsPage.tsx` (+ test), `src/app/routes.tsx`

- [ ] **Étape 1 : `accountDeleted.ts` (test puis code)**

```ts
const KEY = 'nutrisuivi.accountDeleted';

/** Posé juste avant la suppression du compte, lu par la page de connexion qui suit la déconnexion. */
export function markAccountDeleted(): void {
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // sessionStorage indisponible : le message de confirmation ne s'affichera pas, rien de plus.
  }
}

export function clearAccountDeleted(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // idem
  }
}

export function wasAccountDeleted(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
```

Tests : marquer / lire / effacer ; `sessionStorage.getItem` qui lève → `false`.

- [ ] **Étape 2 : message sur la page de connexion**

Dans `LoginPage` :

```tsx
// Lu au premier rendu sans effet de bord (StrictMode appelle l'initialiseur deux fois), effacé ensuite.
const [accountDeleted] = useState(wasAccountDeleted);
useEffect(() => {
  if (accountDeleted) clearAccountDeleted();
}, [accountDeleted]);
// …en tête du formulaire :
{accountDeleted && (
  <FormAlert tone="success">Ton compte et toutes tes données ont été supprimés.</FormAlert>
)}
```

Test : avec le drapeau posé, le message s'affiche et le drapeau est effacé ; sans drapeau, pas de message.

- [ ] **Étape 3 : tests de `DeleteAccountSheet`**

Props `{ open: boolean; onClose: () => void }`. Simuler `../../data/repos` (`account.deleteAccount`). Cas :
1. Titre « Supprimer ton compte ? », conséquences listées (« ton compte et ton email », « tes objectifs, aliments, repas et favoris », « impossible à annuler »).
2. « Supprimer définitivement » désactivé tant que le champ « Pour confirmer, écris SUPPRIMER » ne contient pas `SUPPRIMER` (casse indifférente, espaces ignorés : « supprimer » accepté).
3. Confirmation → `markAccountDeleted` puis `deleteAccount` appelés (vérifier `sessionStorage` à `'1'`).
4. Échec → `role="alert"` avec `userMessage`, drapeau effacé, bouton de nouveau utilisable.

- [ ] **Étape 4 : `DeleteAccountSheet.tsx`**

```tsx
import { useState } from 'react';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { Sheet } from '../../ui/Sheet';
import { TextField } from '../../ui/TextField';
import { clearAccountDeleted, markAccountDeleted } from '../auth/accountDeleted';

const CONFIRM_WORD = 'SUPPRIMER';

/**
 * Seconde confirmation de la suppression du compte (spec §8). Après la suppression, la session
 * locale se ferme : AuthProvider et RequireAuth mènent à la connexion, qui affiche la confirmation.
 */
export function DeleteAccountSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [word, setWord] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const confirmed = word.trim().toLocaleUpperCase('fr') === CONFIRM_WORD;

  async function deleteAccount() {
    setPending(true);
    setError(null);
    // Posé avant l'appel : la déconnexion qui suit peut afficher la connexion avant la fin de l'await.
    markAccountDeleted();
    try {
      await getRepos().account.deleteAccount();
    } catch (cause) {
      clearAccountDeleted();
      setError(userMessage(cause));
      setPending(false);
    }
  }

  return (
    <Sheet
      open={open}
      title="Supprimer ton compte ?"
      onClose={pending ? () => {} : onClose}
      footer={
        <div className="flex flex-col gap-2">
          <Button
            loading={pending}
            disabled={!confirmed}
            onClick={() => void deleteAccount()}
            variant="danger"
          >
            Supprimer définitivement
          </Button>
          <Button variant="ghost" disabled={pending} onClick={onClose}>
            Annuler
          </Button>
        </div>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <p className="leading-relaxed text-mut">Seront effacés définitivement :</p>
        <ul className="list-disc pl-5 leading-relaxed text-mut">
          <li>ton compte et ton email ;</li>
          <li>tes objectifs, aliments, repas et favoris.</li>
        </ul>
        <p className="font-semibold">C’est impossible à annuler. Exporte tes données avant si tu veux les garder.</p>
        <TextField
          label={`Pour confirmer, écris ${CONFIRM_WORD}`}
          autoComplete="off"
          autoCapitalize="characters"
          value={word}
          onChange={(event) => setWord(event.target.value)}
        />
      </div>
    </Sheet>
  );
}
```

La variante `danger` de `Button` est celle de la tâche 3.

- [ ] **Étape 5 : tests de `AccountPage`**

Simuler `../../data/repos` (`auth.signOut`, `account.exportData`), `../auth/AuthProvider` (`useAuth` → `session.user.email`), `../../ui/download` (`downloadBlob: vi.fn()`) et `./DeleteAccountSheet` (rendu « Panneau de suppression » quand `open`). Horloge figée au 9 décembre 2026. Cas :
1. Titre « Compte », « Connecté avec theo@example.com », lien « Changer le mot de passe » vers `/reglages/mot-de-passe`.
2. « Exporter en JSON » → `exportData` puis `downloadBlob(expect.any(Blob), 'nutrisuivi-export-2026-12-09.json')`, statut « Export prêt : nutrisuivi-export-2026-12-09.json ».
3. « Exporter en CSV (zip) » → `downloadBlob(…, 'nutrisuivi-export-2026-12-09.zip')`.
4. Échec de l'export → `role="alert"` avec `userMessage`, et journalisation par `logError` (« Export des données »).
5. « Se déconnecter » → `auth.signOut` (reprendre les trois tests de déconnexion actuels de `SettingsPage.test.tsx` : clic, échec journalisé « Déconnexion », double clic).
6. « Supprimer mon compte » ouvre le panneau de suppression.

- [ ] **Étape 6 : `AccountPage.tsx`**

Structure (cartes `SettingsCard`) :
- « Connexion » : « Connecté avec {email} » ; `Link` en ligne de liste « Changer le mot de passe » (icône `KeyRound`, chevron) vers `/reglages/mot-de-passe` ; `Button variant="ghost"` « Se déconnecter » (icône `LogOut`, logique reprise telle quelle de `SettingsPage`).
- « Mes données » : « Télécharge une copie de toutes tes données : profil, objectifs, aliments, repas et favoris. » ; deux `Button variant="ghost"` « Exporter en JSON » (icône `FileJson`) et « Exporter en CSV (zip) » (icône `FileArchive`), chacun avec son état `loading`, l'autre désactivé pendant un export ; `FormAlert` de succès « Export prêt : {nom du fichier} » ou d'erreur.
- « Supprimer mon compte » : « Efface définitivement ton compte et toutes tes données. » ; bouton « Supprimer mon compte » (texte `text-status-bad-ink`, variante `ghost`) qui ouvre `DeleteAccountSheet`.

Export :

```tsx
async function runExport(kind: 'json' | 'zip') {
  setExporting(kind);
  setExportError(null);
  setExported(null);
  try {
    const data = await getRepos().account.exportData();
    const fileName = exportFileName(toIsoDate(new Date()), kind);
    const blob =
      kind === 'json'
        ? buildJsonExport(data, { email, exportedAt: new Date().toISOString() })
        : buildCsvZip(data);
    downloadBlob(blob, fileName);
    setExported(fileName);
  } catch (error) {
    logError(error, 'Export des données');
    setExportError(userMessage(error));
  } finally {
    setExporting(null);
  }
}
```

- [ ] **Étape 7 : sommaire et routes**

- `SettingsPage` : retirer la carte « Compte » et la déconnexion (désormais dans `AccountPage`) ; ajouter `<SettingsLink to="/reglages/compte" icon={UserRound} label="Compte" detail={email} />` (email via `useAuth`), avant « Confidentialité ». Les tests de déconnexion quittent `SettingsPage.test.tsx` pour `AccountPage.test.tsx` ; `SettingsPage.test.tsx` simule désormais `useAuth`.
- Ordre final du sommaire : Objectifs, Suivi, Mes aliments, Mes favoris, Compte, Confidentialité.
- Route `/reglages/compte` → `<AccountPage />`.

- [ ] **Étape 8 : tests verts (suite complète). Commit**

```bash
git add src/features src/app/routes.tsx
git commit -m "feat(compte): page Compte, export et suppression définitive du compte"
```

### Tâche 20 : Confidentialité, renvoi de la confirmation, lien ouvert en étant connecté

**Fichiers :**
- Modifier : `src/features/privacy/PrivacyPage.tsx` (+ test), `src/features/auth/LoginPage.tsx` (+ test), `src/features/auth/EmailLinkPage.tsx` (+ test)

- [ ] **Étape 1 : Confidentialité** — remplacer le texte de « Tes droits » par :

« Dans Réglages › Compte, tu peux exporter toutes tes données (JSON ou CSV) et supprimer ton compte. La suppression efface définitivement toutes tes données et retire ton consentement. Pour toute question, écris au propriétaire de l’app. »

Test : la section mentionne « Réglages › Compte », « exporter » et « supprimer ton compte » ; plus de « seront disponibles ».

- [ ] **Étape 2 : renvoi de la confirmation sur la page de connexion**

```tsx
const [unconfirmedEmail, setUnconfirmedEmail] = useState<string | null>(null);
const [resent, setResent] = useState(false);
const [resending, setResending] = useState(false);

// dans onSubmit, au début : setUnconfirmedEmail(null); setResent(false);
// dans le catch : if (isEmailNotConfirmed(error)) setUnconfirmedEmail(values.email);

async function resend() {
  if (!unconfirmedEmail) return;
  setResending(true);
  setFormError(null);
  try {
    await getRepos().auth.resendConfirmation(unconfirmedEmail, appRootUrl());
    setResent(true);
  } catch (error) {
    setFormError(userMessage(error));
  } finally {
    setResending(false);
  }
}

// rendu, sous l'alerte d'erreur :
{unconfirmedEmail && !resent && (
  <Button variant="ghost" loading={resending} onClick={() => void resend()}>
    Renvoyer l’email de confirmation
  </Button>
)}
{resent && (
  <FormAlert tone="success">Email renvoyé. Ouvre le lien qu’il contient pour activer ton compte.</FormAlert>
)}
```

Utiliser comme `redirectTo` exactement ce que `SignupPage` passe à `signUp` (lire `SignupPage.tsx` ; c'est `appRootUrl()` ou un équivalent). Tests : connexion refusée avec `new DataError('…', { cause: { code: 'email_not_confirmed' } })` → bouton → `resendConfirmation('t@e.com', …)` → message ; une autre erreur ne montre pas le bouton ; échec du renvoi → alerte.

- [ ] **Étape 3 : avertissement sur `EmailLinkPage`**

```tsx
const { session } = useAuth();
// … dans le contenu du lien valide, avant le bouton :
{session?.user.email && (
  <p className="rounded-control bg-track px-3.5 py-3 text-sm">
    Tu es connecté avec {session.user.email}. Si ce lien concerne un autre compte, tu basculeras
    sur celui-ci.
  </p>
)}
```

Tests (simuler `./AuthProvider` comme les autres tests du dossier, ou envelopper si `EmailLinkPage.test.tsx` utilise déjà un fournisseur) : connecté → l'avertissement mentionne l'email ; déconnecté → aucun avertissement.

- [ ] **Étape 4 : tests verts. Commit**

```bash
git add src/features/privacy src/features/auth
git commit -m "feat(rgpd): droits dans la confidentialité, renvoi de la confirmation, avertissement de bascule"
```

### Tâche 21 : documentation, point de contrôle C, revue finale

**Fichiers :**
- Modifier : `README.md`, `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md`, `CLAUDE.md`

- [ ] **Étape 1 : README** — section d'utilisation ou d'état : les Réglages (objectifs datés, tolérances, nutriments suivis, Mes aliments, Mes favoris, Compte : mot de passe, export, suppression) ; la migration `20261209000007_delete_food.sql` dans la liste des migrations à appliquer pour une nouvelle installation.

- [ ] **Étape 2 : feuille de route** — ligne du plan 5 : lien vers ce plan, état « fait » (après le test réel du propriétaire) ; marquer ✅ les points « Plan 5 » traités ; ajouter une section « Points reportés lors du plan 5 » avec les écarts et réserves notés pendant l'exécution.

- [ ] **Étape 3 : `CLAUDE.md`** — état : plan 5 exécuté sur `feat/plan-5-reglages-rgpd`, en attente du test réel ; prochaine étape (passe de finition, CAPTCHA avant diffusion publique).

- [ ] **Étape 4 : point de contrôle C** — suite complète, `npm run build`, `npm run check:secrets`, `npm run verify:rls` ; vérification visuelle de Compte, Mot de passe, panneau de suppression (sans supprimer de compte réel) à 375 px en clair et en sombre.

- [ ] **Étape 5 : revue finale** de toute la branche par un sous-agent `superpowers:code-reviewer` (diff `main...HEAD`), corrections, puis commit :

```bash
git add README.md CLAUDE.md docs/superpowers/plans
git commit -m "docs: plan 5 exécuté, en attente du test réel"
```

- [ ] **Étape 6 : remise au propriétaire** — liste des tests réels à faire (modifier un objectif aujourd'hui et vérifier que les jours passés gardent leur statut, critère 13.4 ; tolérances qui recolorent le calendrier ; créer, modifier, archiver, supprimer un aliment, dont un utilisé par un favori ; renommer et supprimer un favori ; changer le mot de passe ; exporter en JSON et en CSV et ouvrir les fichiers ; supprimer un compte **de test** et vérifier qu'il ne peut plus se connecter, critère 13.8). Pas de push, de fusion ni de tag sans son accord.
