# NutriSuivi — Feuille de route d'implémentation

Spec de référence : [`docs/superpowers/specs/2026-12-08-nutrisuivi-design.md`](../specs/2026-12-08-nutrisuivi-design.md)

**État au 2026-12-09 : plans 1 et 2 terminés** (tags `plan-1-fondations`, `plan-2-supabase-comptes`, fusionnés dans `main`). **Prochaine étape : écrire le plan 3.**

La spec est découpée en 6 plans successifs. Chacun produit un logiciel qui fonctionne et se teste. Un plan n'est rédigé en détail qu'une fois le précédent terminé, à partir du code réel, pour que chemins, types et signatures restent exacts.

| # | Plan | Livrable vérifiable | Sections de la spec | État |
|---|---|---|---|---|
| 1 | **Fondations et logique métier** — [plan détaillé](2026-12-08-plan-1-fondations-domaine.md) | Projet Vite/React/TS/Tailwind outillé (lint, typecheck, tests, couverture), tokens du design system, polices, tout `src/domain/` en TDD (100 % de couverture), composant `Rings` et écran d'aperçu statique | 3, 5, 7, 10 (domaine) | ✅ fait |
| 2 | **Supabase et comptes** — [plan détaillé](2026-12-08-plan-2-supabase-comptes.md) | Migrations SQL (tables, RLS, triggers, fonctions), catalogue de ~60 aliments, client Supabase, repositories `auth` / `profile` / `goals`, écrans connexion / inscription / mot de passe oublié / premier lancement (objectifs), page Confidentialité, gardes de navigation, script `verify:rls` | 4, 8, 13.1, 13.6 | ✅ fait |
| 3 | **Saisie et écran du jour** | Écran Jour réel (anneaux, tuiles, repas, navigation entre jours), panneau d'ajout complet (Aliments / Saisie rapide / Favoris), édition, suppression avec annulation, mutations optimistes, barre d'onglets + FAB | 5, 6 (Jour, Ajout), 9, 13.2–13.3 | ⏭️ prochain |
| 4 | **Historique et bilan** | Calendrier mensuel par statut, Bilan semaine / mois (score, série, barres kcal, moyennes, répartition P/L/G) | 5.6–5.9, 6 (Historique, Bilan), 13.4–13.5 | à venir |
| 5 | **Réglages et RGPD** | Objectifs historisés, tolérances, nutriments supplémentaires, Mes aliments, Mes favoris, compte (mot de passe, export JSON/CSV, suppression) | 6 (Réglages), 8, 13.8 | à venir |
| 6 | **PWA, CI/CD et mise en ligne** | `vite-plugin-pwa` (manifest, icônes, cache, bandeau hors ligne), workflow CI + déploiement GitHub Pages, workflow anti-pause, README pas à pas (Supabase, Brevo, variables GitHub) | 6 (hors ligne), 11, 13.7, 13.9 | à venir |

## Prérequis à fournir par le propriétaire

- **Avant le plan 2** : fait. Projet Supabase personnel `nutrisuivi` (Paris) ; URL et clé publishable dans `.env.local`.
- **Pendant le plan 2** : fait. Réglages du tableau de bord Supabase et clé secrète locale pour `verify:rls`.
- **Inscription ouverte** : fait le 2026-12-09. Brevo branché comme SMTP de Supabase, modèles français installés, parcours réel testé (inscription, confirmation, réinitialisation). Pas à pas : [`docs/guides/brevo-smtp.md`](../../guides/brevo-smtp.md).
- **Avant le plan 6** :
  - dépôt public : fait (`TheoMaraval/nutrisuivi`, donc `VITE_BASE=/nutrisuivi/`) ;
  - variables GitHub `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` à créer au plan 6 ;
  - de préférence un nom de domaine personnel pour l'expéditeur Brevo (SPF, DKIM, DMARC).

## Points reportés lors des revues du plan 1

- **Plan 4 (Bilan)** : `evaluateDays` laisse `goal` à `null` les jours vides. Le graphique « kcal par jour vs objectif » doit retrouver l'objectif de ces jours avec `goalForDate`. `currentStreak` ne compte que dans la fenêtre fournie : charger environ 60 jours.
- **Plan 6 (PWA / déploiement)** :
  - séparer `tsconfig` en app (`vite/client`) et node (`vite.config.ts`), pour que les types Node ne fuient pas dans `src/` ;
  - n'importer que le sous-ensemble `latin` des polices, ou restreindre `globPatterns` du précache PWA ;
  - définir `VITE_BASE=/<dépôt>/` avec les deux barres obliques.
- **Accessibilité (tous les plans UI)** : la couleur des anneaux et des statuts ne doit jamais être le seul indicateur ; toujours un libellé à côté.
- **Plan 3 (réutilisation de `Rings`)** :
  - le libellé accessible doit utiliser les mêmes décimales que les tuiles (`formatNutrient`) ;
  - couleurs néon et opacité de piste à 0,22 en mode sombre, via des variables CSS `--ring-*` ;
  - transition `stroke-dashoffset` de 300 ms pour les mises à jour en direct (coupée si réduction des animations) ;
  - aucun point visible à 0 % de progression ;
  - option `decorative` et `className` ;
  - `key` limitée à `NutrientKey` ;
  - test d'unicité des identifiants de dégradé ;
  - test vérifiant que chaque `DayStatus` a un libellé non vide.
- **Plan 3 (tuiles)** :
  - Afficher les objectifs en grammes avec `formatNutrient` (les objectifs sont en `numeric(7,1)`).
  - Calculer la progression avec `ringProgress` plutôt qu'une division sans garde.
  - Prévoir des couleurs, ou une couleur neutre de repli, pour les nutriments supplémentaires : `NUTRIENT_COLORS` ne couvre que les 4 nutriments de base.
- **Plan 4 (bilan)** : `averageNutrients` transforme une valeur supplémentaire absente partout en 0. Il faut conserver `null`, ou filtrer selon `profile.extra_nutrients`, pour ne pas afficher « / 0 g ».

## Points reportés lors des revues du plan 2

Écarts du code réel par rapport au plan 2, issus des revues. Les plans suivants partent de ce code :
- gardes supplémentaires : `RequireNoGoals` (sur `/bienvenue`) et `RequireRecovery` (sur `/nouveau-mot-de-passe`) ;
- `consumeAuthLinkError` (`main.tsx`) et `linkError` dans le contexte d'authentification : les liens d'email expirés ou ouverts dans un autre navigateur s'affichent sur la page de connexion ;
- `Button` en chargement : `aria-disabled` et non `disabled`, clics ignorés, texte masqué « Envoi en cours… » ;
- objectifs validés par expression régulière avant conversion (entier pour les kcal, une décimale pour les macros) ;
- `readSupabaseEnv` n'accepte qu'une origine et le build échoue si une clé secrète est configurée côté navigateur.

À traiter :
- **Plan 3** :
  - limite d'erreur par écran (spec §9) et journalisation unique (`TodayPreview` utilise encore `console.error`) ;
  - fusionner `RequireGoals` / `RequireNoGoals` en un seul `GoalsGate` ;
  - `favorite_meals.items` est un jsonb sans clé étrangère : vérifier que les aliments référencés appartiennent à l'utilisateur ;
  - réexporter le type `Session` depuis `src/data/` et interdire `@supabase/*` dans `src/features` par ESLint ;
  - une seule constante TypeScript pour la longueur maximale du prénom (80).
- **Plan 4** : `summariesRepo` construit `DaySummary` à partir de `daily_summaries` (totaux seuls) et de `goalForDate` ; mettre à jour le commentaire de `DaySummary` dans `stats.ts`.
- **Plan 5** :
  - le changement de mot de passe depuis les Réglages a besoin d'un autre chemin que `RequireRecovery`, qui ne s'ouvre qu'après un lien de réinitialisation ;
  - brancher `delete_my_account` et l'export, puis mettre à jour la page Confidentialité.
- **Plan 6** :
  - redirect URLs Supabase : exactement `https://theomaraval.github.io/nutrisuivi/` et `http://localhost:5173/` ;
  - le build de CI doit échouer si les variables `VITE_SUPABASE_*` manquent ;
  - découper le bundle (~690 kB) et ajouter `.ts` à l'import de `vite.config.ts` une fois le `tsconfig` séparé ;
  - le contrôle « aucune clé secrète dans le build » doit chercher une valeur de clé (`sb_secret_` suivi de caractères), pas la simple chaîne, présente légitimement dans le code de garde ;
  - README : compléter la partie déploiement (le README de développement existe depuis le plan 2 ; il signale déjà qu'un lien d'email ne fonctionne que dans le navigateur qui l'a demandé) ;
  - CAPTCHA invisible (Cloudflare Turnstile, pris en charge par Supabase Auth) sur l'inscription et le mot de passe oublié, avant la mise en ligne publique ;
  - liens d'email résistants aux analyseurs (Microsoft Safe Links fait des GET sur les liens, constaté dans les logs d'auth) : passer aux liens `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=…` vérifiés par `verifyOtp` après un clic dans l'app, plutôt qu'un `/verify` consommé au premier GET.
- **Sécurité** : `RequireRecovery` est une garde d'interface, pas une frontière de sécurité ; une session de récupération est une session complète.
- **Décision du 2026-12-09 : inscription ouverte.** L'allowlist est supprimée (migration `20261209000005_open_signup.sql`) ; « Confirm email » reste activé, ce qui impose Brevo dès maintenant (le SMTP par défaut n'écrit qu'à l'équipe du projet).

## Points reportés lors de l'exécution du plan 3

- **Plan 3, tâche 17** : un jour qui a des repas mais aucun objectif (antérieur au premier objectif) s'affiche « Rien saisi » dans le bandeau des 7 jours. Trancher l'affichage (par exemple « Sans objectif ») en écrivant `DayPage`.
- **Plan 3, tâche 18** : `src/app/guards.test.tsx` et `src/app/App.test.tsx` importent encore `Session` depuis `@supabase/supabase-js` ; l'importer depuis `src/data/authRepo`.
- **Plan 4** : l'écran Jour arrondit les macros à 0,1 g avant de calculer le statut du jour, `daily_summaries` ne le fait pas. Un jour pile à la limite de tolérance pourrait changer de statut selon la source du résumé : aligner les deux.
- **Plan 4** : `mealsRepo.listBetween` est soumis à la limite de 1 000 lignes de PostgREST, sans signal de troncature. Sans effet sur une semaine ; paginer ou passer par `daily_summaries` pour les longues périodes.
- **Plan 5 (Mes favoris)** : un seul favori mal formé en base fait échouer tout `favoritesRepo.list()`, et il n'existe pas encore de suppression. Ignorer (et journaliser) les lignes illisibles, ou ajouter `remove` avec la gestion des favoris.
- **À surveiller (tâche 16)** : annuler une suppression réenregistre le repas avec un nouveau `created_at` ; il passe alors en fin de son moment dans `groupBySlot`. Accepté par la décision 3 du plan 3 ; transmettre `created_at` si l'ordre exact compte.
- **Plan 6 (PWA)** : hors ligne, les mutations TanStack Query (mode réseau `online` par défaut) se mettent en pause au lieu d'échouer : le repas optimiste s'affiche, sans toast, et se perd si l'app est fermée avant le retour du réseau. Choisir : toast « hors ligne » ou `networkMode: 'always'` pour échouer tout de suite (spec §9).
- **À surveiller** : sans option `onError`, un échec de mutation de repas n'est journalisé nulle part. Tous les appels prévus au plan 3 en passent une ; garder cette règle.
