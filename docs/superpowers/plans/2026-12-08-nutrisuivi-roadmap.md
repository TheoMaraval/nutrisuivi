# NutriSuivi — Feuille de route d'implémentation

Spec de référence : [`docs/superpowers/specs/2026-12-08-nutrisuivi-design.md`](../specs/2026-12-08-nutrisuivi-design.md)

**État au 2026-12-09 : plans 1 à 3 terminés** (tags `plan-1-fondations`, `plan-2-supabase-comptes`, `plan-3-saisie-jour`) ; **plan 4 terminé et revu**, en attente du test réel du propriétaire avant son tag `plan-4-historique-bilan`. **Décision du propriétaire (2026-12-09) : le plan 6 passe avant le plan 5**, pour mettre l'app en ligne et en donner le lien à des amis ; Réglages et RGPD suivent. **Plan 6 terminé et revu** sur `feat/plan-6-pwa-mise-en-ligne` : il attend les réglages GitHub du propriétaire, son accord pour pousser, puis son test réel (plans 4 et 6) avant les tags, les fusions dans `main` (plan 4 d'abord) et la publication sur https://theomaraval.github.io/nutrisuivi/. **Ensuite : écrire le plan 5.**

La spec est découpée en 6 plans successifs. Chacun produit un logiciel qui fonctionne et se teste. Un plan n'est rédigé en détail qu'une fois le précédent terminé, à partir du code réel, pour que chemins, types et signatures restent exacts.

| # | Plan | Livrable vérifiable | Sections de la spec | État |
|---|---|---|---|---|
| 1 | **Fondations et logique métier** — [plan détaillé](2026-12-08-plan-1-fondations-domaine.md) | Projet Vite/React/TS/Tailwind outillé (lint, typecheck, tests, couverture), tokens du design system, polices, tout `src/domain/` en TDD (100 % de couverture), composant `Rings` et écran d'aperçu statique | 3, 5, 7, 10 (domaine) | ✅ fait |
| 2 | **Supabase et comptes** — [plan détaillé](2026-12-08-plan-2-supabase-comptes.md) | Migrations SQL (tables, RLS, triggers, fonctions), catalogue de ~60 aliments, client Supabase, repositories `auth` / `profile` / `goals`, écrans connexion / inscription / mot de passe oublié / premier lancement (objectifs), page Confidentialité, gardes de navigation, script `verify:rls` | 4, 8, 13.1, 13.6 | ✅ fait |
| 3 | **Saisie et écran du jour** — [plan détaillé](2026-12-09-plan-3-saisie-jour.md) | Écran Jour réel (anneaux, tuiles, repas, navigation entre jours), panneau d'ajout complet (Aliments / Saisie rapide / Favoris), édition, suppression avec annulation, mutations optimistes, barre d'onglets + FAB | 5, 6 (Jour, Ajout), 9, 13.2–13.3 | ✅ fait |
| 4 | **Historique et bilan** — [plan détaillé](2026-12-09-plan-4-historique-bilan.md) | Calendrier mensuel par statut, Bilan semaine / mois (score, série, barres kcal, moyennes, répartition P/L/G) | 5.6–5.9, 6 (Historique, Bilan), 13.4–13.5 | ✅ fait |
| 5 | **Réglages et RGPD** | Objectifs historisés, tolérances, nutriments supplémentaires, Mes aliments, Mes favoris, compte (mot de passe, export JSON/CSV, suppression) | 6 (Réglages), 8, 13.8 | ⏭️ prochain (après la mise en ligne du plan 6) |
| 6 | **PWA, CI/CD et mise en ligne** — [plan détaillé](2026-12-09-plan-6-pwa-mise-en-ligne.md) | `vite-plugin-pwa` (manifest, icônes, cache, bandeau hors ligne), workflow CI + déploiement GitHub Pages, workflow anti-pause, README pas à pas (Supabase, Brevo, variables GitHub) | 6 (hors ligne), 11, 13.7, 13.9 | ✅ fait, en attente du test réel et de la mise en ligne |

## Prérequis à fournir par le propriétaire

- **Avant le plan 2** : fait. Projet Supabase personnel `nutrisuivi` (Paris) ; URL et clé publishable dans `.env.local`.
- **Pendant le plan 2** : fait. Réglages du tableau de bord Supabase et clé secrète locale pour `verify:rls`.
- **Inscription ouverte** : fait le 2026-12-09. Brevo branché comme SMTP de Supabase, modèles français installés, parcours réel testé (inscription, confirmation, réinitialisation). Pas à pas : [`docs/guides/brevo-smtp.md`](../../guides/brevo-smtp.md).
- **Avant le plan 6** :
  - dépôt public : fait (`TheoMaraval/nutrisuivi`, donc `VITE_BASE=/nutrisuivi/`) ;
  - variables GitHub `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` : **à créer par le propriétaire** (Settings › Secrets and variables › Actions › Variables), avec Pages › Source : GitHub Actions, avant le premier push ;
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
- **Plan 5** :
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
- **Plan 5** :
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
- **VoiceOver** : `PeriodNav` rend un `h2` à la fois `aria-live` et focalisé quand « suivante » devient indisponible, l'annonce peut être double. Piste : un `span` `sr-only` `aria-live` séparé (attention aux `getByText` des tests des écrans) ;
- à 375 px : libellés des tuiles de l'Historique (« Meilleure série » en `text-xs` passe sans doute sur deux lignes, valeurs décalées) ; « Cible : Protéines 25 % · … » se coupe entre le nombre et « % » (espaces insécables, aussi `ScoreCard`) ;
- à 375 px : mois de 31 jours du Bilan, une colonne fait environ 7,8 px et le repère « Écart » rogné reste proche du point de 6 px ;
- couleurs des repères en clair et en sombre (bandeau de la semaine, calendrier, barres), et trait gris « Rien saisi » ;
- contraste en clair : `status-none` (`#c9d6d1`) sur carte blanche (≈ 1,4:1, sous les 3:1 de WCAG 1.4.11, compensé par le libellé) et remplissages lipides / glucides sur leur piste (≈ 1,3–2,5:1, valeurs imprimées au-dessus) ; même motif que les anneaux du plan 3.

Décisions du propriétaire à prendre :
- l'Historique (`HistoryPage.tsx`) et le Bilan (`ReportPage.tsx`) ajoutent une entrée d'historique à chaque changement de mois, de période ou d'onglet Semaine / Mois : le retour arrière remonte les périodes. Garder (push) ou remplacer (`replace`) ?
- l'échec de la seule fenêtre de série (90 j) masque tout le Bilan (`ReportPage.tsx`) : le garder, ou afficher le reste du bilan sans la série ?
- Mois (octobre) → Semaine (26 oct – 1er nov) → Mois donne novembre et non octobre (décision 6 du plan appliquée à la lettre) : acceptable ?

À surveiller :
- les résumés de l'Historique et du Bilan ne sont pas optimistes : une relecture après la dernière mutation de repas. `onSettled` attend la relecture des repas et des résumés (`data/queries.ts`) et une mutation suivante attend derrière ; si lenteur, `void invalidateQueries(summaries)` ;
- la série en cours est plafonnée à « 90 j et plus » (`STREAK_WINDOW_DAYS`) ;
- `DayPage` évalue avec les tolérances par défaut pendant le chargement du profil, `useDayEvaluations` attend le profil : le bandeau peut brièvement différer de l'Historique si les tolérances diffèrent (différence voulue) ;
- `MACROS` (`['protein','fat','carbs']`) est défini deux fois (`EnergySplitCard`, `MacroAverages`) : l'exporter depuis `domain/nutrients` ;
- changement de période : squelette à chaque fois (pas de `placeholderData`), la page saute ; pendant le chargement, chaque jour passé du calendrier et du bandeau montre le trait « Rien saisi » (un espaceur neutre serait plus juste) ; tuiles à « – » avant la valeur (la spec §6 demande des placeholders) ;
- `role="status"` monté déjà rempli (Historique, Bilan) : pas toujours annoncé par NVDA / JAWS ;
- `Number()` d'une valeur absurde du RPC donne `NaN` sans erreur (`summariesRepo.ts`, risque nul : `coalesce` en SQL) ; `goalForDate` re-trie les objectifs à chaque jour ou barre (négligeable à 90 jours) ;
- `useDayEvaluations` : `days` vide non vérifié (à documenter « non vide »), `evaluations`, `goals` et `retry` recréés à chaque rendu (`useMemo` si un écran les met en dépendance) ;
- `calendarWeeks` accepte une période semaine (une ligne) ; `ICON_BUTTON` exporté depuis `PeriodNav.tsx` (style dans un module composant) ; `DayPage` ne profite pas du repli de focus de `PeriodNav` ; `NO_GOAL_MARKER` reste local à `WeekStrip` ;
- tests absents ou à compléter : cas de bord d'arrondi (115,04 g non arrondi ; kcal 1815,4 / 1815,6 pour un objectif de 1650 à 10 %), `kcalBars([])`, jour saisi à 0 kcal, passage d'année et `du` mal formé dans `periodParams`, `useDayEvaluations` (erreur, cache puis relecture en échec), `MonthCalendar` (absence de teinte au chargement, autre année, anneau du jour), `HistoryPage` (décision 6 : ouvrir un jour, revenir, retrouver le mois), `KcalChart` (`aria-hidden`, repères, jours vides), `MacroAverages` (plafond à 125 %, supplément avec objectif, valeur `null`), `ReportPage` (série seule en échec, retry de la série, semaine à cheval sur deux mois, filtrage des suppléments), `PeriodNav` (focus conservé quand « Suivante » reste disponible) ; `STREAK_FROM` à utiliser dans `ReportPage.test.tsx` au lieu de `'2026-09-10'` ;
- un jour saisi à 0 kcal montre un repère mais pas de barre ; le jour en cours n'est signalé que par `opacity-50`, sans entrée de légende ;
- ✅ traité au plan 6 (`npm run check:secrets`) : le contrôle de secrets du plan (`grep service_role dist`) donne un faux positif sur le garde-fou de `src/data/env.ts` ; aucune clé `sb_secret_` dans le build. Affiner le motif (voir le point du plan 6 sur le même sujet) ;
- les commits des tâches 2 et 3 portent la ligne `Co-Authored-By: Claude Sonnet 5.5` (implémenteurs Sonnet) au lieu de la ligne Opus du plan ; sans conséquence.

Polissage et accessibilité (à traiter avec une passe de finition) :
- `role="list"` sur `StatusLegend`, `EnergySplitCard` et les listes sans puces (le `list-style: none` fait perdre le rôle liste à VoiceOver / Safari) ;
- `MonthCalendar` : `aria-disabled` sur un `<span>` sans rôle n'a aucun effet (idem `WeekStrip`, le sens est porté par « , à venir ») ; `hover:opacity-80` baisse le contraste du texte et ne s'anime pas ; le contour de focus déborde d'environ 2 px sur la case voisine à 375 px ; « 1 » visible contre « 1er » dans le nom accessible (WCAG 2.5.3) ;
- `StatTile` : libellé et valeur dans deux `<p>` non reliés ; espaces insécables avant les unités (« 71 % » ne doit pas se couper) ;
- `KcalChart` : « Pointillés : objectif … » est lu par les lecteurs d'écran alors que le dessin est masqué (`aria-hidden` possible) ;
- `MacroAverages` : « Fibres : – g en moyenne, sans objectif » est maladroit pour une valeur inconnue ; légende « Trait : ton objectif » absente ; pastille de couleur devant chaque libellé d'`EnergySplitCard` pour lier couleur et macro ;
- cosmétique : `calendarWeeks` renvoie un type non `readonly` ; « 90 j et plus » (texte d'interface) dans un commentaire du domaine ; import de `HistoryPage` entre deux imports `auth` dans `routes.tsx` ; mock de `queries.test.tsx` qui renvoie `['jour']` au lieu d'un `DayTotals` ; helper `tile()` de `HistoryPage.test` lié au DOM de `StatTile`.

Plan 5 (Réglages et RGPD) :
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
- contraste des anneaux lipides / glucides en clair ; points « À vérifier au test réel » et « Polissage » du plan 4.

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

Plan 5 / UX :
- l'export et la suppression du compte restent « sur demande au propriétaire » d'ici là ; mettre à jour la page Confidentialité quand ils arrivent ;
- ouvrir un lien d'email en étant connecté à un autre compte bascule silencieusement sur le compte du lien : prévenir ou proposer de se déconnecter ;
- aucun moyen de redemander l'email de confirmation (« Redemande un email » sans bouton) ;
- tests manquants : double clic sur `#/lien`, parcours de récupération complet jusqu'à `/nouveau-mot-de-passe`, enregistrement d'un repas existant et « Supprimer ce repas » hors ligne.
