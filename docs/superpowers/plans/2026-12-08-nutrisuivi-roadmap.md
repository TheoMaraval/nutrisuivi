# NutriSuivi — Feuille de route d'implémentation

Spec de référence : [`docs/superpowers/specs/2026-12-08-nutrisuivi-design.md`](../specs/2026-12-08-nutrisuivi-design.md)

**État au 2026-12-10 : plans 1 à 4 et 6 terminés, testés par le propriétaire, fusionnés dans `main` et tagués** (`plan-1-fondations`, `plan-2-supabase-comptes`, `plan-3-saisie-jour`, `plan-4-historique-bilan`, `plan-6-pwa-mise-en-ligne`). **Décision du propriétaire (2026-12-09) : le plan 6 est passé avant le plan 5**, pour mettre l'app en ligne et en donner le lien à des amis. L'app est publiée sur https://theomaraval.github.io/nutrisuivi/. **Le 2026-12-10, le plan 5 a été exécuté sur `feat/plan-5-reglages-rgpd`, tagué (`plan-5-reglages-rgpd`), fusionné dans `main` et publié. Écart au cycle : décision du propriétaire, il est parti en ligne sans test réel complet (voir « Points reportés lors du plan 5 »). Prochaine étape : ce test réel, sur le site en ligne, puis le CAPTCHA avant toute diffusion publique.** **Le 2026-12-10, le plan 7 (passe de finition) a été exécuté, testé par le propriétaire, tagué (`plan-7-finition`), fusionné dans `main` et publié. Le test réel du plan 5 reste à faire ; ensuite CAPTCHA et page Confidentialité avant toute diffusion publique.**

La spec est découpée en 6 plans successifs, suivis d'une passe de finition (plan 7). Chacun produit un logiciel qui fonctionne et se teste. Un plan n'est rédigé en détail qu'une fois le précédent terminé, à partir du code réel, pour que chemins, types et signatures restent exacts.

| # | Plan | Livrable vérifiable | Sections de la spec | État |
|---|---|---|---|---|
| 1 | **Fondations et logique métier** — [plan détaillé](2026-12-08-plan-1-fondations-domaine.md) | Projet Vite/React/TS/Tailwind outillé (lint, typecheck, tests, couverture), tokens du design system, polices, tout `src/domain/` en TDD (100 % de couverture), composant `Rings` et écran d'aperçu statique | 3, 5, 7, 10 (domaine) | ✅ fait |
| 2 | **Supabase et comptes** — [plan détaillé](2026-12-08-plan-2-supabase-comptes.md) | Migrations SQL (tables, RLS, triggers, fonctions), catalogue de ~60 aliments, client Supabase, repositories `auth` / `profile` / `goals`, écrans connexion / inscription / mot de passe oublié / premier lancement (objectifs), page Confidentialité, gardes de navigation, script `verify:rls` | 4, 8, 13.1, 13.6 | ✅ fait |
| 3 | **Saisie et écran du jour** — [plan détaillé](2026-12-09-plan-3-saisie-jour.md) | Écran Jour réel (anneaux, tuiles, repas, navigation entre jours), panneau d'ajout complet (Aliments / Saisie rapide / Favoris), édition, suppression avec annulation, mutations optimistes, barre d'onglets + FAB | 5, 6 (Jour, Ajout), 9, 13.2–13.3 | ✅ fait |
| 4 | **Historique et bilan** — [plan détaillé](2026-12-09-plan-4-historique-bilan.md) | Calendrier mensuel par statut, Bilan semaine / mois (score, série, barres kcal, moyennes, répartition P/L/G) | 5.6–5.9, 6 (Historique, Bilan), 13.4–13.5 | ✅ fait |
| 5 | **Réglages et RGPD** — [plan détaillé](2026-12-09-plan-5-reglages-rgpd.md) | Objectifs historisés, tolérances, nutriments supplémentaires, Mes aliments, Mes favoris, compte (mot de passe, export JSON/CSV, suppression) | 6 (Réglages), 8, 13.8 | ✅ publié, test réel à faire en ligne |
| 6 | **PWA, CI/CD et mise en ligne** — [plan détaillé](2026-12-09-plan-6-pwa-mise-en-ligne.md) | `vite-plugin-pwa` (manifest, icônes, cache, bandeau hors ligne), workflow CI + déploiement GitHub Pages, workflow anti-pause, README pas à pas (Supabase, Brevo, variables GitHub) | 6 (hors ligne), 11, 13.7, 13.9 | ✅ fait |
| 7 | **Passe de finition** — [plan détaillé](2026-12-10-plan-7-finition.md) | Retour arrière sans étapes de période, Semaine → Mois au mois d'origine, Bilan sans série en échec, contraste des anneaux, accessibilité (listes, tuiles, calendrier, annonces), finitions des Réglages, de Mes aliments, des favoris et de l'export, espaces insécables | points reportés des plans 4 à 6 | ✅ fait |

## Prérequis à fournir par le propriétaire

- **Avant le plan 2** : fait. Projet Supabase personnel `nutrisuivi` (Paris) ; URL et clé publishable dans `.env.local`.
- **Pendant le plan 2** : fait. Réglages du tableau de bord Supabase et clé secrète locale pour `verify:rls`.
- **Inscription ouverte** : fait le 2026-12-09. Brevo branché comme SMTP de Supabase, modèles français installés, parcours réel testé (inscription, confirmation, réinitialisation). Pas à pas : [`docs/guides/brevo-smtp.md`](../../guides/brevo-smtp.md).
- **Avant le plan 6** :
  - dépôt public : fait (`TheoMaraval/nutrisuivi`, donc `VITE_BASE=/nutrisuivi/`) ;
  - variables GitHub `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` et Pages › Source : GitHub Actions : fait le 2026-12-09 (première CI verte sur la branche du plan 6) ;
  - de préférence un nom de domaine personnel pour l'expéditeur Brevo (SPF, DKIM, DMARC).

## Points reportés lors des revues du plan 1

- **Plan 4 (Bilan) — ✅ traité au plan 4** : `evaluateDays` laisse `goal` à `null` les jours vides. Le graphique « kcal par jour vs objectif » doit retrouver l'objectif de ces jours avec `goalForDate`. `currentStreak` ne compte que dans la fenêtre fournie : charger environ 60 jours.
- **Plan 6 (PWA / déploiement) — ✅ traité au plan 6** :
  - séparer `tsconfig` en app (`vite/client`) et node (`vite.config.ts`), pour que les types Node ne fuient pas dans `src/` ;
  - n'importer que le sous-ensemble `latin` des polices, ou restreindre `globPatterns` du précache PWA ;
  - définir `VITE_BASE=/<dépôt>/` avec les deux barres obliques.
- **Accessibilité (tous les plans UI)** : la couleur des anneaux et des statuts ne doit jamais être le seul indicateur ; toujours un libellé à côté.
- **Plan 3 (réutilisation de `Rings`) — ✅ traité au plan 3** :
  - le libellé accessible doit utiliser les mêmes décimales que les tuiles (`formatNutrient`) ;
  - couleurs néon et opacité de piste à 0,22 en mode sombre, via des variables CSS `--ring-*` ;
  - transition `stroke-dashoffset` de 300 ms pour les mises à jour en direct (coupée si réduction des animations) ;
  - aucun point visible à 0 % de progression ;
  - option `decorative` et `className` ;
  - `key` limitée à `NutrientKey` ;
  - test d'unicité des identifiants de dégradé ;
  - test vérifiant que chaque `DayStatus` a un libellé non vide.
- **Plan 3 (tuiles) — ✅ traité au plan 3** :
  - Afficher les objectifs en grammes avec `formatNutrient` (les objectifs sont en `numeric(7,1)`).
  - Calculer la progression avec `ringProgress` plutôt qu'une division sans garde.
  - Prévoir des couleurs, ou une couleur neutre de repli, pour les nutriments supplémentaires : `NUTRIENT_COLORS` ne couvre que les 4 nutriments de base.
- **Plan 4 (bilan) — ✅ traité au plan 4** : `averageNutrients` transforme une valeur supplémentaire absente partout en 0. Il faut conserver `null`, ou filtrer selon `profile.extra_nutrients`, pour ne pas afficher « / 0 g ».

## Points reportés lors des revues du plan 2

Écarts du code réel par rapport au plan 2, issus des revues. Les plans suivants partent de ce code :
- gardes supplémentaires : `RequireNoGoals` (sur `/bienvenue`) et `RequireRecovery` (sur `/nouveau-mot-de-passe`) ;
- `consumeAuthLinkError` (`main.tsx`) et `linkError` dans le contexte d'authentification : les liens d'email expirés ou ouverts dans un autre navigateur s'affichent sur la page de connexion ;
- `Button` en chargement : `aria-disabled` et non `disabled`, clics ignorés, texte masqué « Envoi en cours… » ;
- objectifs validés par expression régulière avant conversion (entier pour les kcal, une décimale pour les macros) ;
- `readSupabaseEnv` n'accepte qu'une origine et le build échoue si une clé secrète est configurée côté navigateur.

À traiter :
- **Plan 3 — ✅ traité au plan 3** :
  - limite d'erreur par écran (spec §9) et journalisation unique (`TodayPreview` utilise encore `console.error`) ;
  - fusionner `RequireGoals` / `RequireNoGoals` en un seul `GoalsGate` ;
  - `favorite_meals.items` est un jsonb sans clé étrangère : vérifier que les aliments référencés appartiennent à l'utilisateur ;
  - réexporter le type `Session` depuis `src/data/` et interdire `@supabase/*` dans `src/features` par ESLint ;
  - une seule constante TypeScript pour la longueur maximale du prénom (80).
- **Plan 4 — ✅ traité au plan 4** : `summariesRepo` construit `DaySummary` à partir de `daily_summaries` (totaux seuls) et de `goalForDate` ; mettre à jour le commentaire de `DaySummary` dans `stats.ts`.
- **Plan 5 — ✅ traité au plan 5** :
  - le changement de mot de passe depuis les Réglages a besoin d'un autre chemin que `RequireRecovery`, qui ne s'ouvre qu'après un lien de réinitialisation ;
  - brancher `delete_my_account` et l'export, puis mettre à jour la page Confidentialité.
- **Plan 6 — ✅ traité au plan 6 (sauf le CAPTCHA, reporté)** :
  - redirect URLs Supabase : exactement `https://theomaraval.github.io/nutrisuivi/` et `http://localhost:5173/` ;
  - le build de CI doit échouer si les variables `VITE_SUPABASE_*` manquent ;
  - découper le bundle (~690 kB) et ajouter `.ts` à l'import de `vite.config.ts` une fois le `tsconfig` séparé ;
  - le contrôle « aucune clé secrète dans le build » doit chercher une valeur de clé (`sb_secret_` suivi de caractères), pas la simple chaîne, présente légitimement dans le code de garde ;
  - README : compléter la partie déploiement (le README de développement existe depuis le plan 2 ; il signale déjà qu'un lien d'email ne fonctionne que dans le navigateur qui l'a demandé) ;
  - CAPTCHA invisible (Cloudflare Turnstile, pris en charge par Supabase Auth) sur l'inscription et le mot de passe oublié, avant la mise en ligne publique ;
  - liens d'email résistants aux analyseurs (Microsoft Safe Links fait des GET sur les liens, constaté dans les logs d'auth) : passer aux liens `{{ .SiteURL }}/?token_hash={{ .TokenHash }}&type=…` vérifiés par `verifyOtp` après un clic dans l'app, plutôt qu'un `/verify` consommé au premier GET.
- **Sécurité** : `RequireRecovery` est une garde d'interface, pas une frontière de sécurité ; une session de récupération est une session complète.
- **Décision du 2026-12-09 : inscription ouverte.** L'allowlist est supprimée (migration `20261209000005_open_signup.sql`) ; « Confirm email » reste activé, ce qui impose Brevo dès maintenant (le SMTP par défaut n'écrit qu'à l'équipe du projet).

## Points reportés lors du plan 3

Issus de l'exécution et des revues du plan 3 (tag `plan-3-saisie-jour`).

Résolus :
- ✅ **Plan 3, tâche 17** : un jour qui a des repas mais aucun objectif affiche « Sans objectif » avec un tiret. En pratique, seulement quand aucun objectif n'existe : `goalForDate` applique le premier objectif aux jours antérieurs.
- ✅ **Plan 3, tâche 18** : `Session` est importé depuis `src/data/authRepo` partout ; aucun import `@supabase/*` hors de `src/data`.

À traiter :
- **Plan 4 — ✅ traité au plan 4** :
  - après une mutation de repas, invalider aussi les requêtes de `daily_summaries` (ou passer par la clé `['meals']`) ;
  - un jour du calendrier mène à `/jour/:date` (déjà routé, `dayPath` dans `features/today/dayLabels.ts`) ;
  - `summarizeDays` existe déjà pour des repas chargés côté client ;
  - l'écran Jour arrondit les macros à 0,1 g avant de calculer le statut du jour, `daily_summaries` ne le fait pas. Un jour pile à la limite de tolérance pourrait changer de statut selon la source du résumé : aligner les deux ;
  - `mealsRepo.listBetween` est soumis à la limite de 1 000 lignes de PostgREST, sans signal de troncature. Sans effet sur une semaine ; paginer ou passer par `daily_summaries` pour les longues périodes ;
  - option (plan 4 ou plus tard) : `groupBySlot` trie seulement sur `createdAt`, les égalités suivent l'ordre du serveur ; départager par identifiant si besoin.
  - imports croisés entre `features/today` et `features/entry` (`slotStyle`, `dayLabels`, `useToday`) : les déplacer dans un module partagé ;
  - helpers en double : `formatLimit` (`domain/draft.ts`) refait le séparateur de milliers de `ui/format.ts`, `roundTenth` (`ui/QuantityStepper.tsx`) recoupe `roundNutrient` (`domain/nutrients.ts`).
- **Plan 5 — ✅ traité au plan 5** :
  - champs des nutriments supplémentaires dans la saisie rapide ;
  - gestion des favoris (renommer, supprimer) ; un seul favori mal formé en base fait échouer tout `favoritesRepo.list()` : ignorer (et journaliser) les lignes illisibles, ou ajouter `remove` avec la gestion des favoris ;
  - un aliment supprimé ou archivé reste cité par les favoris et les repas (valeurs figées, `lineFromItem` le gère) ;
  - `favorite_meals.items` n'a pas de clé étrangère : un aliment cité seulement par un favori peut être supprimé pour de bon, après quoi le favori ne peut plus être modifié (23503 de `check_favorite_items`) ni appliqué via `save_meal`. Bloquer ou archiver ces suppressions, ou élaguer les lignes, avec la gestion des aliments ;
  - les Réglages complètent `features/settings/SettingsPage.tsx`.
  - l'erreur de chargement des favoris (`FavoritePicker`) n'affiche pas `userMessage(error)`, contrairement à celle des aliments dans `EntrySheet`.
- **Plan 6 — ✅ traité au plan 6 (sauf le contraste des anneaux, reporté)** :
  - bandeau hors ligne ; boutons d'ajout visibles mais expliquant pourquoi la saisie est indisponible hors ligne (spec §9) ;
  - hors ligne, les mutations TanStack Query (mode réseau `online` par défaut) se mettent en pause au lieu d'échouer : le repas optimiste s'affiche, sans toast, et se perd si l'app est fermée avant le retour du réseau. Choisir : toast « hors ligne » ou `networkMode: 'always'` pour échouer tout de suite (spec §9). Le contrôle de la tâche 19 (« couper le réseau pendant un ajout ») montre donc aujourd'hui le repas optimiste sans toast : le test réel doit s'y attendre ;
  - à vérifier au test réel puis à la finition : en mode clair, le contraste des anneaux lipides (`#ffd166` → `#f59e0b`) et glucides (`#5edbff` → `#0ea5e9`) sur fond blanc est inférieur à 3:1 ; les teintes des moments dans `src/features/entry/slotStyle.ts` sont des couleurs hexadécimales écrites en dur, hors de `tokens.css`.
  - échec d'une suppression après un changement de compte (A puis B) : `restoreMeal` (`data/queries.ts`) peut réinsérer le repas de A dans le cache de B jusqu'au prochain rechargement. Garder les objets `Query` du retour arrière et ne restaurer que si `queryCache.get(hash)` est toujours le même ;
  - bundle d'environ 758 kB : découper le code (import dynamique par écran).
- **À surveiller** :
  - annuler une suppression réenregistre le repas avec un nouveau `created_at` ; il passe alors en fin de son moment dans `groupBySlot`. Accepté par la décision 3 du plan 3 ; transmettre `created_at` si l'ordre exact compte ;
  - `save_meal` remplace les lignes : les `meal_items` reçoivent de nouveaux identifiants et `created_at` à chaque enregistrement. Ne jamais garder d'identifiant de ligne dans le cache ;
  - sans option `onError`, un échec de mutation de repas n'est journalisé nulle part. Tous les appels du plan 3 en passent une ; garder cette règle.
  - branches défensives inatteignables : `noGoalDays` (`DayPage`) et la branche sans objectif (`goal === null`) de `DaySummaryCard` (`goalForDate` applique le premier objectif aux jours antérieurs). Les garder documentées ou les retirer ;
  - aucun test au niveau `App` des anneaux mis à jour pendant que l'enregistrement est en cours : le « immédiatement » du critère 13.3 n'est prouvé que par les tests des hooks ;
  - `EntryProvider.test` utilise la vraie date au chargement du module : figer l'heure avant de construire les données de test.
- **Option** : `p_eaten_on` n'a pas de bornes de date dans `save_meal` (qualité des données, pas sécurité).

## Points reportés lors du plan 4

Issus de l'exécution et des revues du plan 4 (tag `plan-4-historique-bilan`). Les quatre points mineurs de la revue de qualité de la tâche 2 ont été perdus (session interrompue) et n'ont pas été reconstitués.

Corrigés en cours de plan :
- ✅ **Marqueurs de statut** : par rapport à la conception du plan, « Rien saisi » est un trait gris (`h-0.5 w-2`, forme distincte de « Dans la cible ») et non un point plein ; les repères sont dessinés dans la teinte `-ink` du statut (contraste d'environ 2:1 relevé à 4,7–6,2:1 sur fond teinté) ; le repère du jour sélectionné du bandeau de la semaine prend la couleur du texte (`bg-current`), le fond encre le rendait quasi invisible en sombre ; « Sans objectif » à 6 px, en `-ink` ;
- ✅ **Barres kcal** : haut de barre en teinte `-ink`, ligne d'objectif en encre avec liseré couleur de carte, repère rogné à la colonne en vue mois ;
- ✅ **Bilan** : répartition de l'énergie quand les jours n'ont que des kcal ; repère d'objectif des moyennes avec liseré ; « 1 sur 1 jour saisi » ;
- ✅ **Historique** : tuile « Meilleure série » à « – » quand rien n'est saisi ; message du mois vide adapté à un mois passé ; trait « Rien saisi » à 6 px de haut (le numéro des jours vides n'est plus décalé) ;
- ✅ **Commentaires et cache** : commentaires de `currentStreak` et de `DaySummary` ; clé de cache de `useDaySummaries` vérifiée ; limite PostgREST de 1 000 lignes du RPC documentée ;
- ✅ **Outillage** : `testTimeout: 15_000` ajouté à Vitest (la suite complète dépassait 5 s sous charge, `EntryForm` en tête) ; fichier parasite `src/features/report/old.tsx` retiré (il cassait lint et typecheck).

À vérifier au test réel :
- ✅ traité au plan 7 : **VoiceOver** : `PeriodNav` rend un `h2` à la fois `aria-live` et focalisé quand « suivante » devient indisponible, l'annonce peut être double. Piste : un `span` `sr-only` `aria-live` séparé (attention aux `getByText` des tests des écrans) ;
- à 375 px : libellés des tuiles de l'Historique (« Meilleure série » en `text-xs` passe sans doute sur deux lignes, valeurs décalées), reste à voir au test réel ; ✅ traité au plan 7 : « Cible : Protéines 25 % · … » ne se coupe plus entre le nombre et « % » (espaces insécables, aussi `ScoreCard`) ;
- à 375 px : mois de 31 jours du Bilan, une colonne fait environ 7,8 px et le repère « Écart » rogné reste proche du point de 6 px ;
- couleurs des repères en clair et en sombre (bandeau de la semaine, calendrier, barres), et trait gris « Rien saisi » ;
- contraste en clair : `status-none` (`#c9d6d1`) sur carte blanche (≈ 1,4:1, sous les 3:1 de WCAG 1.4.11, compensé par le libellé : laissé tel quel, décision 6 du plan 7) ; ✅ traité au plan 7 : remplissages lipides / glucides et anneaux (fins de dégradé à 3:1 au moins en clair) ; le mode sombre ne change pas.

Décisions du propriétaire à prendre :
- ✅ traité au plan 7 : l'Historique (`HistoryPage.tsx`) et le Bilan (`ReportPage.tsx`) ajoutent une entrée d'historique à chaque changement de mois, de période ou d'onglet Semaine / Mois : le retour arrière remonte les périodes. Garder (push) ou remplacer (`replace`) ?
- ✅ traité au plan 7 : l'échec de la seule fenêtre de série (90 j) masque tout le Bilan (`ReportPage.tsx`) : le garder, ou afficher le reste du bilan sans la série ? Décision du propriétaire : le Bilan s'affiche sans la série.
- ✅ traité au plan 7 : Mois (octobre) → Semaine (26 oct – 1er nov) → Mois donne novembre et non octobre (décision 6 du plan appliquée à la lettre) : acceptable ?

À surveiller :
- les résumés de l'Historique et du Bilan ne sont pas optimistes : une relecture après la dernière mutation de repas. `onSettled` attend la relecture des repas et des résumés (`data/queries.ts`) et une mutation suivante attend derrière ; si lenteur, `void invalidateQueries(summaries)` ;
- la série en cours est plafonnée à « 90 j et plus » (`STREAK_WINDOW_DAYS`) ;
- `DayPage` évalue avec les tolérances par défaut pendant le chargement du profil, `useDayEvaluations` attend le profil : le bandeau peut brièvement différer de l'Historique si les tolérances diffèrent (différence voulue) ;
- ✅ traité au plan 7 : `MACROS` (`['protein','fat','carbs']`) est défini deux fois (`EnergySplitCard`, `MacroAverages`) : l'exporter depuis `domain/nutrients` ;
- changement de période : squelette à chaque fois (pas de `placeholderData`), la page saute (reste reporté) ; ✅ traité au plan 7 : pendant le chargement, le calendrier ne montre plus de trait « Rien saisi » (espaceur neutre ; `WeekStrip` le dessine encore, voir plan 7) ; tuiles à « – » avant la valeur (la spec §6 demande des placeholders) ;
- ✅ traité au plan 7 : `role="status"` monté déjà rempli (Historique, Bilan) : pas toujours annoncé par NVDA / JAWS ;
- `Number()` d'une valeur absurde du RPC donne `NaN` sans erreur (`summariesRepo.ts`, risque nul : `coalesce` en SQL) ; `goalForDate` re-trie les objectifs à chaque jour ou barre (négligeable à 90 jours) ;
- `useDayEvaluations` : `days` vide non vérifié (à documenter « non vide »), `evaluations`, `goals` et `retry` recréés à chaque rendu (`useMemo` si un écran les met en dépendance) ;
- `calendarWeeks` accepte une période semaine (une ligne) ; `ICON_BUTTON` exporté depuis `PeriodNav.tsx` (style dans un module composant) ; `DayPage` ne profite pas du repli de focus de `PeriodNav` ; `NO_GOAL_MARKER` reste local à `WeekStrip` ;
- tests absents ou à compléter : cas de bord d'arrondi (115,04 g non arrondi ; kcal 1815,4 / 1815,6 pour un objectif de 1650 à 10 %), `kcalBars([])`, jour saisi à 0 kcal, passage d'année et `du` mal formé dans `periodParams`, `useDayEvaluations` (erreur, cache puis relecture en échec), `MonthCalendar` (absence de teinte au chargement, autre année, anneau du jour), `HistoryPage` (décision 6 : ouvrir un jour, revenir, retrouver le mois), `KcalChart` (`aria-hidden`, repères, jours vides), `MacroAverages` (plafond à 125 %, supplément avec objectif, valeur `null`), `ReportPage` (série seule en échec, retry de la série, semaine à cheval sur deux mois, filtrage des suppléments), `PeriodNav` (focus conservé quand « Suivante » reste disponible) ; `STREAK_FROM` à utiliser dans `ReportPage.test.tsx` au lieu de `'2026-09-10'` ;
- un jour saisi à 0 kcal montre un repère mais pas de barre ; le jour en cours n'est signalé que par `opacity-50`, sans entrée de légende ;
- ✅ traité au plan 6 (`npm run check:secrets`) : le contrôle de secrets du plan (`grep service_role dist`) donne un faux positif sur le garde-fou de `src/data/env.ts` ; aucune clé `sb_secret_` dans le build. Affiner le motif (voir le point du plan 6 sur le même sujet) ;
- les commits des tâches 2 et 3 portent la ligne `Co-Authored-By: Claude Sonnet 5.5` (implémenteurs Sonnet) au lieu de la ligne Opus du plan ; sans conséquence.

Polissage et accessibilité (à traiter avec une passe de finition) :
- ✅ traité au plan 7 : `role="list"` sur `StatusLegend`, `EnergySplitCard` et les listes sans puces (le `list-style: none` fait perdre le rôle liste à VoiceOver / Safari) ;
- ✅ traité au plan 7 : `MonthCalendar` : `aria-disabled` sur un `<span>` sans rôle n'a aucun effet (idem `WeekStrip`, le sens est porté par « , à venir ») ; `hover:opacity-80` baisse le contraste du texte et ne s'anime pas ; le contour de focus déborde d'environ 2 px sur la case voisine à 375 px ; « 1 » visible contre « 1er » dans le nom accessible (WCAG 2.5.3) ;
- ✅ traité au plan 7 : `StatTile` : libellé et valeur dans deux `<p>` non reliés ; espaces insécables avant les unités (« 71 % » ne doit pas se couper) ;
- ✅ traité au plan 7 : `KcalChart` : « Pointillés : objectif … » est lu par les lecteurs d'écran alors que le dessin est masqué (`aria-hidden` possible) ;
- ✅ traité au plan 7 : `MacroAverages` : « Fibres : – g en moyenne, sans objectif » est maladroit pour une valeur inconnue ; légende « Trait : ton objectif » absente ; pastille de couleur devant chaque libellé d'`EnergySplitCard` pour lier couleur et macro ;
- cosmétique : `calendarWeeks` renvoie un type non `readonly` ; « 90 j et plus » (texte d'interface) dans un commentaire du domaine ; import de `HistoryPage` entre deux imports `auth` dans `routes.tsx` ; mock de `queries.test.tsx` qui renvoie `['jour']` au lieu d'un `DayTotals` ; helper `tile()` de `HistoryPage.test` lié au DOM de `StatTile`.

Plan 5 (Réglages et RGPD) — ✅ traité au plan 5 :
- quand l'objectif change, l'Historique et le Bilan suivent sans relecture (objectif appliqué côté client) ;
- les tolérances modifiées dans les Réglages doivent invalider `['profile']` pour recolorer le calendrier ;
- un objectif de supplément à 0 est permis en base et afficherait « / 0 g » dans `MacroAverages` : traiter `goal <= 0` comme `null`, ou l'interdire dans l'écran des objectifs.

Plan 6 (hors ligne) — ✅ traité au plan 6 :
- hors ligne, Historique et Bilan affichent les données en cache (`daily_summaries`) ; vérifier le message hors ligne sur ces écrans.

## Points reportés lors du plan 6

Issus de l'exécution et des revues du plan 6 (tag `plan-6-pwa-mise-en-ligne` à poser après le test réel).

Avant toute diffusion publique du lien :
- CAPTCHA (Cloudflare Turnstile) sur l'inscription et le mot de passe oublié, à déclarer sur la page Confidentialité (décision 16).

Passe de finition :
- ✅ traité au plan 7 : contraste des anneaux lipides / glucides en clair, et « Polissage » du plan 4 (sauf cosmétique) ; les points « À vérifier au test réel » du plan 4 restent reportés quand ils demandent un iPhone ou un test réel.

Écarts du plan :
- logo du propriétaire (pomme au bol, `public/icon.svg` vectorisé) au lieu des anneaux ;
- précache à 18 entrées (`includeManifestIcons: false`, `id` du manifest = base) ;
- bandeau de mise à jour sur deux lignes ;
- recherche de mise à jour à chaque retour dans l'app (`visibilitychange`) ;
- « Annuler » une suppression hors ligne garde l'annulation (toast de 5 s) ;
- port de dev fixe 5173 (`strictPort`) ;
- réécritures d'URL absolues (`url.href`) dans `emailLink`, `authLinkError` et `AuthProvider` ;
- délai du job CI porté à 25 minutes ;
- `vite preview` doit recevoir `--base /nutrisuivi/` (configuration `preview` de `.claude/launch.json`).

À vérifier au test réel :
- barre d'état iOS `default` en mode sombre : passer à `black-translucent` si elle jure (marges safe-area déjà en place) ;
- double marge haute quand un bandeau est affiché (wrapper + pages) ;
- écran de chargement qui défile légèrement avec un bandeau ;
- toast hors ligne affiché panneau ouvert : position à 375 px, annonce VoiceOver hors de la boîte modale ;
- l'échec hors ligne d'une mutation peut tarder (~30 s) si le jeton de session doit être renouvelé ;
- le bandeau sticky à fond `bg-bg` coupe le dégradé décoratif du haut de page.

À surveiller :
- quota Brevo (300 emails par jour) ;
- workflow anti-pause désactivé par GitHub après 60 jours sans activité ;
- une pull request depuis un fork échoue faute de variables ;
- `npm audit` signale 4 vulnérabilités modérées, de build seulement (`vite-plugin-pwa` → `workbox-build` → `glob` / `minimatch`), 0 en production : ne pas lancer `npm audit fix --force` (il rétrograderait `vite-plugin-pwa`) ; revoir quand `workbox-build` 7.4.2+ ou `vite-plugin-pwa` 2.0.1+ sort ;
- un toast d'erreur d'une mutation de l'ancien compte peut apparaître après un changement de compte (pas de fuite de données) ;
- un `onRegisteredSW` appelé deux fois remplace l'inscription suivie (normal en production).

Plan 5 / UX — ✅ traité au plan 5 (sauf les tests manquants, reportés) :
- l'export et la suppression du compte restent « sur demande au propriétaire » d'ici là ; mettre à jour la page Confidentialité quand ils arrivent ;
- ouvrir un lien d'email en étant connecté à un autre compte bascule silencieusement sur le compte du lien : prévenir ou proposer de se déconnecter ;
- aucun moyen de redemander l'email de confirmation (« Redemande un email » sans bouton) ;
- tests manquants : double clic sur `#/lien`, parcours de récupération complet jusqu'à `/nouveau-mot-de-passe`, enregistrement d'un repas existant et « Supprimer ce repas » hors ligne.

## Points reportés lors du plan 5

Issus de l'exécution et des revues du plan 5 (tag `plan-5-reglages-rgpd`).

Corrigé après publication :
- ✅ 2026-12-10 : s'inscrire avec une adresse déjà confirmée affichait « Compte créé » (Supabase répond 200 sans erreur, `user_repeated_signup`, aucun email). Un utilisateur renvoyé sans identité affiche maintenant « Un compte existe déjà avec cet email. Connecte-toi. » (`authRepo.signUp`). Contrepartie assumée : la page d'inscription révèle qu'une adresse a un compte.

**Écart au cycle (décision du propriétaire, 2026-12-10)** : le plan 5 a été tagué, fusionné dans `main` et publié **sans le test réel par le propriétaire**. Ce qui a été vérifié avant la publication : 968 tests, lint, typecheck, Prettier, build et `check:secrets` au vert ; `verify:rls` prouve sur le vrai projet que `delete_my_account` supprime toutes les lignes du compte et seulement elles ; correctif du défilement entre écrans vérifié dans le navigateur. Ce qui ne l'a pas été : aucun écran connecté du plan 5 n'a été essayé sur un vrai compte, en particulier l'export, le changement de mot de passe, la suppression d'un compte et le renvoi de l'email de confirmation. Les migrations `delete_food` (`…07`, `…08`) étaient déjà appliquées avant la publication.

Tests réels à faire par le propriétaire, sur le site en ligne (aucun n'a été fait avant la publication) :
- modifier un objectif à la date du jour : les jours passés gardent leur statut (critère 13.4) ; un objectif daté dans le passé s'applique bien depuis cette date ;
- changer les tolérances : le calendrier se recolore ; cocher un nutriment suivi : il apparaît dans le Jour, la saisie rapide et le bilan ;
- Mes aliments : créer, modifier, archiver, désarchiver, supprimer un aliment jamais utilisé (supprimé) et un aliment utilisé par un favori ou un repas (archivé) ;
- Mes favoris : renommer, supprimer ;
- changer le mot de passe (mot de passe actuel faux, puis juste) ;
- exporter en JSON et en CSV (zip), ouvrir les fichiers, y compris sur iPhone en PWA installée (flux « Préparer » puis « Enregistrer ») ;
- supprimer un compte **de test** et vérifier qu'il ne peut plus se connecter (critère 13.8) ; rouvrir le panneau de suppression après « Annuler » : le champ est vide ;
- si un ami a Android : exporter depuis la PWA installée (repli vers le téléchargement quand le partage refuse le fichier) ;
- écrans Réglages, Objectifs, Suivi, Mes aliments, Mes favoris, Compte, Mot de passe et panneau de suppression à 375 px, en clair et en sombre (libellés de tolérance sur deux lignes, contraste des badges « En vigueur » / « À venir »).

Réglage du tableau de bord à envisager :
- l'alerte Supabase « Leaked Password Protection Disabled » (vérification des mots de passe fuités, Authentication › Passwords) ; elle dépend de l'offre du projet.

Objectifs et suivi :
- ✅ traité au plan 7 : préremplir le formulaire avec l'objectif en vigueur à la date choisie (`goalForDate`) plutôt qu'avec celui d'aujourd'hui ;
- ✅ traité au plan 7 : libellé « En vigueur » quand il ne reste qu'un objectif à venir ;
- ✅ traité au plan 7 : résumé d'objectif construit deux fois (sommaire et sous-page) ; « P / L / G » mal lu par les lecteurs d'écran ;
- ✅ traité au plan 7 : erreur de date affichée seulement après validation du reste ; date par défaut qui ne suit pas minuit ; « Réglages enregistrés. » reste affiché après une nouvelle modification ;
- ✅ traité au plan 7 : espace insécable avant « % » à décider pour tout le projet ;
- ✅ traité au plan 7 : les règles de saisie numérique existent encore en deux versions (`goalSchema` et `features/shared/amountSchema`), aux messages différents.

Navigation et formulaires :
- ✅ traité au plan 7 : le lien « Réglages » des sous-pages empile une entrée d'historique (même choix push / replace que l'Historique et le Bilan) ;
- quitter une sous-page, archiver un aliment ou fermer une fiche abandonne les saisies en cours sans prévenir ; `GoalForm` utilise `isDirty` : après une suppression, le formulaire d'Objectifs ne reprend l'objectif de la date choisie que s'il n'est pas modifié ; l'avertissement avant de quitter un formulaire modifié reste reporté ;
- ✅ traité au plan 7 : les erreurs inattendues des enregistrements (Objectifs, Suivi) ne passent pas par `logError` ;
- ✅ traité au plan 7 : le bouton de fermeture du `Sheet` reste actif pendant un envoi (`busy`) ; le focus initial va sur le panneau (reste tel quel).

Aliments et favoris :
- ✅ traité au plan 7 : le toast d'archivage ne dit pas que l'aliment est masqué tant que « Afficher les archivés » est décoché ;
- `delete_food` : `check_favorite_items` ne verrouille pas les aliments cités (course négligeable entre deux appareils) ; un `DELETE` direct sur `foods` par l'API contourne l'archivage (propres données seulement) ;
- ✅ traité au plan 7 : les favoris illisibles ne sont pas journalisés (une fois par montage, voir plan 7) ;
- modifier un aliment change le recalcul d'un ancien repas ou d'un favori quand on y modifie une quantité (comportement du plan 3, devenu atteignable) ;
- tests : « `mutateAsync` attend la relecture » n'est pas prouvé par un test avec observateur ; tests `setQueryData` de `queries.test.tsx` peu probants ; mocks inutiles (`goals.list`, `profile.get`).

Confidentialité (avant une diffusion plus large) :
- la page ne donne ni l'identité ni le contact du responsable, ni le droit de réclamation auprès de la CNIL (RGPD, art. 13) : adresse de contact à fournir par le propriétaire ;
- les journaux techniques (Supabase Auth, Brevo) survivent à la suppression du compte : mentionné sur la page, durée exacte à préciser si besoin.

Export :
- ✅ traité au plan 7 : le zip CSV ne contient ni l'email ni la date d'export, contrairement au JSON (`a_propos.csv`) ;
- ✅ traité au plan 7 : CSV au format RFC 4180 (virgule, point décimal) : une phrase d'aide sur l'ouverture dans Excel est affichée ; à vérifier dans Excel FR au test réel ;
- pas de neutralisation des formules (`=`, `+`, `-`, `@`) : données brutes de l'utilisateur, choix assumé.

Tests manquants reportés du plan 6 : double clic sur `#/lien`, parcours de récupération complet jusqu'à `/nouveau-mot-de-passe`, enregistrement d'un repas existant et « Supprimer ce repas » hors ligne.

## Points reportés lors du plan 7

Issus de l'exécution et des revues du plan 7 (tag `plan-7-finition`, fusionné dans `main` et publié le 2026-12-10).

Hors périmètre du plan (décision 15), toujours reportés :
- CAPTCHA (Cloudflare Turnstile) sur l'inscription et le mot de passe oublié ;
- identité et contact du responsable sur la page Confidentialité, droit de réclamation auprès de la CNIL (adresse de contact à fournir par le propriétaire) ;
- avertissement avant de quitter un formulaire modifié (`isDirty` ; `useBlocker` n'existe pas avec `HashRouter`) ;
- tests manquants des plans 4 à 6 (listés plus haut) ;
- points qui demandent un iPhone : barre d'état, double marge des bandeaux, toast hors ligne ;
- cosmétique du plan 4 : `calendarWeeks` en `readonly`, mock de `queries.test.tsx`, helper `tile()`, ordre des imports de `routes.tsx` ;
- espace insécable avant « : », « ; », « ! », « ? ».

Nouveaux points, issus des revues :
- Bilan : après un « Réessayer » réussi (série ou page), le focus clavier retombe en haut de page ; aucun retour visuel pendant la relecture ;
- changement de période sans cache : « Chargement… » puis le libellé de période sont annoncés à la suite (VoiceOver iOS peut les fusionner) ; piste : n'afficher le texte de chargement qu'après environ 500 ms ;
- la pastille de série de la carte de score est démontée puis remontée à chaque chargement et peut être relue ;
- `WeekStrip` affiche « 1 » au lieu de « 1er » et dessine encore un repère vide pendant le chargement ;
- focus du jour en cours dans le calendrier : ✅ corrigé (commit 97e87e3), contour de focus à 6 px à l'intérieur de la case, double anneau sur le jour en cours ; le focus clavier du calendrier reste dans la liste du test réel ;
- anneau kcal contre sa piste teintée : 2,86:1 (la valeur est aussi donnée en texte) ;
- `parseAmount` refuse un nombre recopié avec séparateur de milliers (« 1 650 » avec U+202F) ; piste : retirer les blancs entre chiffres ;
- export CSV : décimale en point, à vérifier dans Excel FR pendant le test réel (phrase d'aide affichée dans Compte ; ouverture et nombres décimaux à vérifier dans Excel FR au test réel) ; valeurs commençant par `=`, `+`, `-` ou `@` non neutralisées (risque faible, données de l'utilisateur) ;
- favoris illisibles journalisés une fois par montage (pas de déduplication) ;
- légende « Pointillés » du graphique kcal : compte aussi les objectifs des jours à venir ;
- un supplément en erreur masque l'indice « Facultatif » ;
- écran Jour : changer de jour ajoute encore une entrée d'historique (la décision ne visait que l'Historique et le Bilan) ;
- « / 1 650 kcal » garde une espace normale après « / » (span en `nowrap`, sans effet) ;
- à confirmer par le propriétaire : depuis la semaine passée du 30 nov. au 6 déc., « Mois » affiche novembre (mois où commence la semaine, règle choisie) ; autre cas : pour un mois passé dont la dernière semaine contient aujourd'hui (ex. novembre consulté le 2 décembre), Semaine → Mois mène à décembre ;
- écart de la décision 6 : `--ring-fat-to` vaut `#c2610a` (et non `#d97706` comme dans le plan) pour tenir 3:1 aussi sur la piste des barres (`--track`), vérifié par `tokens.test.ts` ;
- VoiceOver au test réel : vérifier que « Objectifs enregistrés. » / « Réglages enregistrés. » n'est lu qu'une fois (message `role="status"` qui reçoit aussi le focus ; si double lecture, retirer `role="status"`) ;
- dette : motif dupliqué « compteur d'éditions + flushSync + focus du message » dans `GoalsSettingsPage` et `TrackingSettingsPage` → futur hook `useSavedNotice()` ; idem pour le lien « recule au lieu d'empiler » (`SettingsSubpage`, `PrivacyPage`) → helper commun ;
- Entrée dans le champ date d'Objectifs n'envoie plus le formulaire (date hors du `<form>`, voulu).

Test réel fait par le propriétaire le 2026-12-10, en local : écrans, Réglages › Objectifs (date au-dessus, message selon la date), export CSV (`a_propos.csv` présent ; fichiers vérifiés : virgule, point décimal, marque UTF-8, JSON des favoris bien échappé). Non confirmés, à vérifier à l'occasion : lecture des décimales dans Excel FR, VoiceOver (annonces, double lecture des messages « enregistré »). Liste d'origine :
- retour arrière après un changement de mois ou de période (Historique, Bilan) : il ramène à l'écran précédent, pas au mois précédent ;
- lien « Réglages » d'une sous-page (et Compte → Mot de passe) : il n'ajoute pas d'étape de retour ;
- Bilan : Semaine → Mois revient au mois d'origine ;
- Bilan quand la série échoue (difficile à provoquer : couper le réseau) : le reste du bilan reste affiché, « Réessayer la série » ;
- anneaux lipides et glucides lisibles en clair (écran Jour, Bilan) ;
- calendrier de l'Historique : survol, focus clavier, « 1er », tuiles « Meilleure série » ;
- Réglages › Objectifs : date au-dessus des valeurs, préremplissage selon la date, saisie conservée quand la date change, messages « enregistré » effacés à la modification, focus sur le message ou la première erreur ;
- Réglages › Suivi : message d'enregistrement effacé à la modification ;
- Mes aliments : toast d'archivage (dit que l'aliment est masqué) ;
- panneaux (aliment, favori, suppression de compte) qui ne se ferment pas pendant un envoi (Fermer, Échap, fond) ;
- export CSV : `a_propos.csv` (app, date d'export, email), phrase d'aide, ouverture dans Excel FR ;
- espaces insécables : « 25 % », « 100 g », « 1 650 kcal » jamais coupés ;
- lecteur d'écran si possible (VoiceOver) : annonce unique de la période, listes, tuiles de statistiques, légendes.
