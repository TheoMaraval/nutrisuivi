# NutriSuivi — Spécification de conception (v1)

- **Date** : 2026-12-08
- **Statut** : validée en brainstorming, en attente de relecture
- **Référence visuelle** : [`docs/design/maquettes.html`](../../design/maquettes.html)

---

## 1. Contexte et objectif

NutriSuivi est une application web mobile-first de suivi nutritionnel. Elle répond à une question simple, jour après jour : **est-ce que je tiens mes objectifs nutritionnels ?** (ex. 1 650 kcal, 100 g de protéines, 55 g de lipides, 180 g de glucides par jour).

L'utilisateur saisit chaque repas ou collation, soit en choisissant des aliments dans une mini base (valeurs calculées selon la quantité, modifiables à la main), soit en entrant directement les totaux d'un repas. L'application montre la progression du jour sous forme de jauges circulaires concentriques (style app Santé iPhone) et des bilans semaine / mois avec historique.

### Critères de réussite

- Saisir un repas composé de 2 aliments prend moins de 30 secondes sur iPhone.
- On voit en un coup d'œil, sur l'écran du jour, où on en est par rapport à chaque objectif.
- On sait, pour la semaine et le mois, combien de jours l'objectif a été tenu.
- Chaque utilisateur n'a accès qu'à ses propres données, garanti au niveau de la base.
- L'application est hébergée gratuitement (GitHub Pages + Supabase Free).

## 2. Utilisateurs et périmètre

- **Utilisateurs** : le propriétaire, ses proches et toute personne qui s'inscrit. Inscription ouverte, adresse email vérifiée (décision du 2026-12-09, qui remplace la liste d'emails autorisés).
- **Appareil cible** : iPhone (PWA installable sur l'écran d'accueil), utilisable aussi sur ordinateur.
- **Langue** : français uniquement. Dates et nombres au format `fr-FR` (virgule décimale).

### Dans le périmètre v1

1. Comptes : inscription (email vérifié + consentement), connexion, déconnexion, mot de passe oublié, changement de mot de passe.
2. Objectifs journaliers historisés (date d'effet) : kcal, protéines, lipides, glucides et, si activés, fibres, sucres, sel, AG saturés.
3. Saisie par moment (petit-déjeuner, déjeuner, dîner, collation) :
   - par aliments de la base, avec quantité en grammes, valeurs calculées et correction manuelle possible ;
   - en saisie rapide d'un repas entier (totaux directs) ;
   - depuis un repas favori.
4. Modification et suppression de toute saisie.
5. Écran du jour : 4 anneaux, kcal restantes, détail des macros, liste des repas, navigation entre jours.
6. Historique : calendrier mensuel coloré par statut, ouverture d'un jour passé.
7. Bilan semaine / mois : score de jours dans l'objectif, série, kcal par jour vs objectif, moyennes des macros vs objectif, répartition P/L/G réelle vs cible.
8. Réglages :
   - objectifs avec leur historique ;
   - tolérances ;
   - nutriments supplémentaires ;
   - gestion des aliments (CRUD) ;
   - gestion des favoris ;
   - compte : export JSON/CSV, suppression du compte.
9. Mode clair par défaut, mode sombre automatique (selon le réglage du système).
10. PWA : installable, interface en cache, message clair hors ligne.

### Hors périmètre v1

Scan de code-barres / Open Food Facts, suivi du poids, hydratation, saisie hors ligne avec synchronisation, partage de données entre utilisateurs, notifications, multi-langue, sauvegardes automatiques de la base.

## 3. Architecture

```
iPhone / navigateur
   │  HTTPS
   ▼
GitHub Pages ── sert l'app statique (React + Vite, build par GitHub Actions)
   │  supabase-js (clé publishable, JWT utilisateur)
   ▼
Supabase (Free, région UE)
   ├─ Auth : email + mot de passe, SMTP personnalisé (Brevo) pour les emails
   └─ Postgres : tables + RLS + fonctions SQL
```

- **Front** : 100 % statique, sans serveur applicatif. Toute la sécurité d'accès aux données repose sur la **Row Level Security** de Postgres.
- La clé Supabase embarquée dans le front est la clé *publishable* (publique par nature). Aucune clé secrète (`service_role`) dans le code ni dans le build.

### Stack

| Rôle | Choix |
|---|---|
| Framework | React 19 + TypeScript (strict) + Vite |
| Style | Tailwind CSS v4 (tokens du design system en variables CSS) |
| Routage | React Router en mode hash (`HashRouter`) : aucun réglage de fallback nécessaire sur GitHub Pages |
| Données serveur | `@supabase/supabase-js` v2 (flow PKCE) + TanStack Query |
| Formulaires | React Hook Form + Zod |
| Graphiques | Anneaux en SVG maison ; barres du bilan en HTML/CSS maison, doublées d'un tableau de valeurs (pas de Recharts) |
| Icônes | `lucide-react` |
| Dates | `date-fns` + locale `fr` |
| Polices | Bricolage Grotesque (titres, chiffres) et Manrope (texte), auto-hébergées via `@fontsource-variable/*` (aucun appel à Google Fonts) |
| PWA | `vite-plugin-pwa` 2 (`generateSW` : manifest, précache de l'interface sans réponse Supabase, mise à jour proposée) |
| Tests | Vitest + Testing Library (+ jsdom) |
| Qualité | ESLint + Prettier + `tsc --noEmit` |
| CI/CD | GitHub Actions → GitHub Pages |

### Organisation du code

```
src/
  domain/            logique pure, sans React ni Supabase — 100 % testée
    nutrients.ts       types Nutrients, liste des nutriments, arrondis
    portion.ts         valeurs d'un aliment pour une quantité, corrections manuelles
    quickEntry.ts      suggestion kcal = 4P + 9L + 4G
    goals.ts           objectif en vigueur à une date
    dayStatus.ts       statut d'un jour (vert / orange / rouge / gris)
    stats.ts           score, série, moyennes, répartition sur une période
    period.ts          bornes semaine (lundi) / mois, jours d'une période
  data/              seul endroit qui parle à Supabase
    supabaseClient.ts
    goalsRepo.ts  foodsRepo.ts  mealsRepo.ts  favoritesRepo.ts  profileRepo.ts  summariesRepo.ts  accountRepo.ts
    queries.ts         hooks TanStack Query (clés, invalidations, mises à jour optimistes)
  features/
    auth/  today/  entry/  history/  report/  foods/  favorites/  settings/  onboarding/  privacy/  shared/
  ui/                composants génériques : Rings, Sheet, Segmented, Chip, NumberField, QuantityStepper,
                     StatTile, ProgressBar, TabBar, Fab, Toast, EmptyState, ConfirmDialog,
                     StatusMarker, StatusLegend, PeriodNav, LoadError
  styles/            tokens.css (clair + sombre), fonts
  app/               App.tsx, routes, providers, garde d'authentification
supabase/
  migrations/        SQL versionné (schéma, RLS, triggers, fonctions, catalogue d'aliments de départ)
scripts/
  verify-rls.ts      vérification d'isolation entre deux utilisateurs de test
```

Règle de dépendance : `features → data → domain` et `features → ui`. `domain` n'importe rien du projet. `ui` n'importe ni `data` ni `features`.

## 4. Modèle de données

Toutes les tables applicatives ont `user_id uuid not null references auth.users on delete cascade`, la RLS activée et une politique unique `user_id = auth.uid()` pour `select/insert/update/delete`. Les valeurs nutritionnelles sont en `numeric(7,1)` (grammes), sauf les kcal en `integer`.

**Nutriments** :
- de base : `kcal`, `protein`, `fat`, `carbs` ;
- supplémentaires, *nullable* : `fiber`, `sugars`, `salt`, `sat_fat`.

| Table | Colonnes principales | Notes |
|---|---|---|
| `profiles` | `user_id pk`, `display_name`, `tolerance_kcal_pct int default 10`, `tolerance_macro_pct int default 15`, `extra_nutrients text[] default '{}'`, `consented_at timestamptz` | Créé automatiquement à l'inscription. `extra_nutrients` ⊂ {`fiber`,`sugars`,`salt`,`sat_fat`}. |
| `goals` | `id`, `user_id`, `effective_from date`, nutriments (de base `not null`, supplémentaires nullable), `created_at` | Unicité (`user_id`, `effective_from`). |
| `food_catalog` | `id`, `name`, `category`, nutriments pour 100 g, `default_portion_g` | Global, lecture seule. Sert uniquement à initialiser les aliments de chaque utilisateur. |
| `foods` | `id`, `user_id`, `name`, `category`, nutriments **pour 100 g**, `default_portion_g numeric null`, `archived bool default false` | Copie personnelle du catalogue à l'inscription, puis libre. Supprimer un aliment utilisé = l'archiver. |
| `meals` | `id`, `user_id`, `eaten_on date`, `slot text check in ('breakfast','lunch','dinner','snack')`, `name text null`, `created_at` | Index (`user_id`, `eaten_on`). |
| `meal_items` | `id`, `meal_id references meals on delete cascade`, `user_id`, `food_id null references foods`, `label text`, `quantity_g numeric null`, nutriments (valeurs **finales**), `overridden text[] default '{}'`, `position int` | Valeurs **figées** à la saisie. `food_id` null ⇒ saisie rapide. `overridden` liste les nutriments corrigés à la main. |
| `favorite_meals` | `id`, `user_id`, `name`, `default_slot`, `items jsonb`, `created_at` | `items` = tableau de lignes au format `meal_items` (sans id). |

### Fonctions et triggers SQL

- `handle_new_user()` — trigger `after insert on auth.users` : crée le `profile` et copie `food_catalog` dans `foods` pour ce nouvel utilisateur.
- `daily_summaries(p_from date, p_to date)` — `security invoker`, renvoie une ligne par jour **saisi** : `day`, sommes des nutriments, `entries_count`.

  Ni l'objectif en vigueur ni le statut du jour ne sont calculés en SQL. Le client résout l'objectif avec `domain/goals.ts` (`goalForDate`) et le statut avec `domain/dayStatus.ts` : chaque règle n'existe qu'à un seul endroit.
- `save_meal(p_id, p_eaten_on, p_slot, p_items, p_name)` — `security invoker` : crée ou remplace un repas et toutes ses lignes en une transaction (identifiant généré par le client, ce qui rend les mises à jour optimistes et l'annulation d'une suppression exactes).
- `check_favorite_items()` — trigger `before insert or update` sur `favorite_meals` : `items` est un tableau de 1 à 50 lignes et chaque `food_id` cité appartient au propriétaire du favori.
- `delete_my_account()` — `security definer`, supprime `auth.users` où `id = auth.uid()` (cascade sur toutes les tables).
- `ping()` — exécutable par `anon`, renvoie `1`. Sert uniquement au maintien en activité du projet.

## 5. Règles métier

1. **Aliment → valeurs** : `valeur = valeur_100g × quantité_g / 100`. Les grammes sont arrondis à 0,1, les kcal à l'unité.
2. **Correction manuelle** :
   - une valeur modifiée à la main est ajoutée à `overridden` et n'est plus recalculée ;
   - changer la quantité recalcule uniquement les nutriments non corrigés ;
   - un bouton « Rétablir » remet le calcul automatique.
3. **Saisie rapide** :
   - un libellé est obligatoire ;
   - au moins un nutriment de base doit être renseigné ;
   - si les kcal sont vides et que P, L ou G sont renseignés, l'app suggère `4P + 9L + 4G`, arrondi, modifiable.
4. **Nutriments manquants** : un nutriment supplémentaire inconnu pour un aliment compte pour 0 dans les totaux et s'affiche « – ».
5. **Objectif en vigueur** :
   - c'est l'objectif dont la date d'effet est la plus récente parmi celles antérieures ou égales au jour ;
   - un jour antérieur au tout premier objectif utilise ce premier objectif ;
   - modifier les objectifs crée une nouvelle ligne datée du jour (ou d'une date choisie) au lieu d'écraser l'ancienne.
6. **Statut d'un jour** (tolérances `Tk` = kcal, `Tm` = macros, réglables) :
   - `empty` (gris) : aucune saisie ;
   - `on_target` (vert) : |kcal − objectif| ≤ Tk % **et** pour P, L, G : |valeur − objectif| ≤ Tm % ;
   - `close` (orange) : toutes ces conditions tiennent avec des tolérances doublées (2·Tk, 2·Tm) ;
   - `off_target` (rouge) : sinon ;
   - les nutriments supplémentaires sont informatifs et n'entrent pas dans le statut.
7. **Jour en cours** :
   - son statut est affiché avec la mention « en cours » ;
   - il est exclu du score, de la série et des moyennes jusqu'au lendemain.
8. **Bilan d'une période** (semaine du lundi au dimanche, ou mois civil), sur les jours saisis et terminés :
   - taux = jours `on_target` / jours saisis ;
   - moyennes des nutriments ;
   - répartition énergétique P/L/G (4/9/4 kcal/g) réelle vs cible.
9. **Série en cours** : nombre de jours consécutifs `on_target` jusqu'à hier inclus. Un jour `empty` casse la série. La « meilleure série » du mois suit le même calcul sur le mois.
10. **Fuseau horaire** : `eaten_on` est la date locale de l'appareil au moment de la saisie (modifiable).
11. **Moment présélectionné** selon l'heure locale :
    - avant 10 h 30 : petit-déjeuner ;
    - de 10 h 30 à 14 h 30 : déjeuner ;
    - de 14 h 30 à 18 h 00 : collation ;
    - après : dîner.

## 6. Écrans et parcours

Navigation par barre d'onglets flottante : **Jour · Historique · [+] · Bilan · Réglages**. Le bouton « + » central ouvre le panneau d'ajout depuis n'importe quel onglet.

| Écran | Contenu |
|---|---|
| **Connexion / Inscription** | Email, mot de passe, lien « Mot de passe oublié ». L'inscription ajoute une case de consentement obligatoire et un lien vers la page Confidentialité. Après l'inscription, message de succès invitant à ouvrir le lien de confirmation reçu par email. |
| **Premier lancement** | Saisie des objectifs initiaux (préremplis 1 650 / 100 / 55 / 180, modifiables). |
| **Jour** | Date et bandeau des 7 jours avec pastille de statut ; carte anneaux + « X kcal restantes » + badge de statut ; tuiles P/L/G (valeur / objectif + barre) ; tuiles des nutriments supplémentaires activés ; liste des repas par moment avec sous-total. Un tap sur un repas permet de le modifier, un glissement vers la gauche de le supprimer (avec annulation possible). |
| **Ajout / édition** (panneau du bas) | Choix du moment ; onglets **Aliments** (recherche, quantité −/+ et raccourcis portion/50/100/150 g, tuiles de valeurs éditables, badge « corrigé », plusieurs aliments par repas), **Saisie rapide**, **Favoris** ; total du repas ; bouton principal « Ajouter au … » ; option « Enregistrer comme favori ». |
| **Historique** | Calendrier mensuel coloré par statut, navigation par mois, tuiles taux / moyenne kcal / meilleure série. Un tap sur un jour ouvre l'écran Jour à cette date. |
| **Bilan** | Sélecteur Semaine / Mois, navigation par période ; carte score « n / N jours » + série ; barres kcal par jour colorées par statut + ligne d'objectif ; moyennes des macros vs objectif (barre + repère) ; répartition P/L/G réelle vs cible. |
| **Réglages** | Objectifs (valeurs en vigueur + historique daté), tolérances, nutriments supplémentaires, Mes aliments, Mes favoris, Compte (changer le mot de passe, exporter mes données, supprimer mon compte, se déconnecter), Confidentialité. |
| **Mes aliments** | Liste avec recherche et catégories ; création / édition (nom, catégorie, valeurs pour 100 g, portion habituelle) ; archivage. |

États vides rédigés comme des invitations (ex. « Ajoute ton premier repas »). Squelettes de chargement à la place des contenus asynchrones pour éviter les sauts de mise en page.

## 7. Design system

Référence visuelle : `docs/design/maquettes.html`.

- **Polices** :
  - Bricolage Grotesque (titres en 800, chiffres en 700, chiffres tabulaires) ;
  - Manrope (texte 400–700) ;
  - taille minimale du texte : 16 px dans les champs de saisie (évite le zoom automatique sur iOS), 12 px pour les légendes.
- **Couleurs par nutriment** (dégradé clair → foncé) :

  | Nutriment | Dégradé |
  |---|---|
  | kcal | `#FF8A5B → #FF3D6E` |
  | Protéines | `#B79BFF → #7C3AED` |
  | Lipides | `#FFD166 → #F59E0B` |
  | Glucides | `#5EDBFF → #0EA5E9` |

- **Couleurs de statut** :

  | Statut | Couleur | Fond pâle |
  |---|---|---|
  | Objectif tenu | `#10B981` | `#D6F5E8` |
  | Proche | `#F59E0B` | `#FFEFC7` |
  | Écart | `#FF3D6E` | `#FFDCE4` |
  | Non saisi | `#C9D6D1` | — |

  Le statut n'est jamais signalé par la couleur seule : il y a toujours aussi un libellé ou une icône.
- **Couleurs de marque** :
  - action principale en dégradé émeraude `#34D399 → #10B981` avec un texte foncé `#052E26` (contraste ≥ 5,6:1) ;
  - encre `#0B1B17`, texte secondaire `#5B6B66`, bordures `#E3ECE8`, fond `#F3F7F5` avec halos menthe et pêche.
- **Mode sombre** : fond `#05080F`, cartes `#111827`, anneaux en version néon, halos émeraude et rose. Bascule automatique via `prefers-color-scheme`.
- **Formes** :
  - cartes à 24 px de rayon, tuiles à 20 px, contrôles à 14 px ;
  - ombres douces en mode clair, contour léger à 6 % en mode sombre ;
  - barre d'onglets translucide (flou d'arrière-plan).
- **Anneaux** : 4 anneaux concentriques (kcal à l'extérieur, puis P, L, G), extrémités arrondies, piste à 14 % d'opacité, remplissage animé de 1,1 s avec un décalage de 120 ms entre anneaux. Au-delà de 100 %, l'anneau reste plein et la tuile affiche le dépassement.
- **Interaction** :
  - cibles tactiles d'au moins 44 × 44 px ;
  - focus visible ;
  - transitions de 150 à 300 ms ;
  - `prefers-reduced-motion` respecté ;
  - icônes SVG (Lucide), jamais d'emoji.
- **Accessibilité** : contraste du texte d'au moins 4,5:1 ; anneaux avec `role="img"` et libellé textuel (ex. « kcal : 1 190 sur 1 650 ») ; graphiques du bilan accompagnés des valeurs en texte.

## 8. Sécurité et RGPD

Les données nutritionnelles d'une personne identifiée sont traitées comme des **données de santé** (catégorie particulière, art. 9 RGPD). Base légale : **consentement explicite**.

- **Authentification** : Supabase Auth, email et mot de passe (8 caractères minimum), flow PKCE.
- **Inscription ouverte, confirmation d'email activée** : l'adresse doit être confirmée avant la première connexion. Les emails (confirmation, réinitialisation) partent par un SMTP personnalisé (Brevo, offre gratuite) avec des modèles en français (`supabase/templates/`).
- **Protection contre les robots** : limites de débit de Supabase Auth ; CAPTCHA invisible (Cloudflare Turnstile) avant toute diffusion publique du lien (reporté au-delà du plan 6, décision 16).
- **RLS** sur toutes les tables applicatives. `food_catalog` est lisible par les utilisateurs authentifiés uniquement.
- **Consentement** :
  - case non précochée à l'inscription, horodatée dans `profiles.consented_at` ;
  - la page Confidentialité indique les données stockées, leur finalité, l'hébergement (Supabase, UE), la durée de conservation (jusqu'à suppression du compte) et les droits de l'utilisateur.
- **Droits** :
  - **export** de toutes ses données (profil, objectifs, aliments, repas, favoris) en JSON et en CSV (un fichier par table, regroupés dans un zip) ;
  - **suppression** définitive du compte via `delete_my_account()`, après une double confirmation.
- **Aucun traceur** : pas d'analytics ni de cookies tiers ; polices et icônes embarquées.
- **Secrets** : seules l'URL du projet et la clé publishable sont injectées au build (`VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, variables GitHub Actions). La clé secrète (`SUPABASE_SECRET_KEY`, qui remplace l'ancienne clé `service_role`) n'est utilisée que localement par `scripts/verify-rls.ts`, via un `.env.local` ignoré par git ; sans préfixe `VITE_`, elle n'entre jamais dans le build.

## 9. Gestion des erreurs

- **Validation (Zod)** :
  - quantité > 0 et ≤ 5 000 g ;
  - nutriments entre 0 et 9 999 ;
  - nom d'aliment de 1 à 80 caractères ;
  - les objectifs P, L, G et kcal doivent être > 0.

  Les messages s'affichent sous le champ concerné, en français.
- **Mutations optimistes** (ajout, édition, suppression de repas) :
  - l'interface est mise à jour immédiatement ;
  - en cas d'échec, l'état est restauré et un toast l'explique (« La saisie n'a pas été enregistrée. Réessaie. »).
- **Suppression** : un toast « Repas supprimé · Annuler » reste affiché 5 s.
- **Hors ligne** :
  - un bandeau « Hors ligne : consultation seule, saisie indisponible » s'affiche ;
  - les boutons d'ajout restent visibles mais expliquent pourquoi ils ne fonctionnent pas ;
  - TanStack Query affiche les dernières données en cache ;
  - les mutations échouent tout de suite hors ligne (cache restauré, toast), elles ne se mettent jamais en attente ;
  - le bouton « + », « Ajouter un repas » et la suppression affichent « Hors ligne : la saisie reviendra avec le réseau. »
- **Session expirée ou invalide** : redirection vers la connexion, puis retour à l'écran d'origine.
- **Erreurs inattendues** : un error boundary par écran propose un bouton « Recharger ». Le détail technique va dans `console.error`, jamais dans l'interface.

## 10. Tests

- **`src/domain/`** — écrit en TDD avec Vitest, objectif de couverture de 100 % des branches :
  - calcul des portions et arrondis ;
  - corrections manuelles et rétablissement ;
  - suggestion de kcal ;
  - objectif en vigueur (avant le premier objectif, changement en cours de période) ;
  - statuts aux bornes exactes des tolérances (kcal : écart de 10 % pile = vert, 10,1 % = orange, 20 % pile = orange, 20,1 % = rouge ; idem pour les macros avec 15 % / 30 %) ;
  - jour en cours exclu ;
  - série cassée par un jour vide ;
  - semaine commençant le lundi, mois de 28 à 31 jours.
- **Composants** (Testing Library) :
  - panneau d'ajout : calcul en direct, correction manuelle et rétablissement, saisie rapide et suggestion de kcal, validation ;
  - `Rings` : libellés accessibles, plafonnement à 100 % ;
  - formulaire d'objectifs ;
  - calendrier de l'historique : couleur et libellé par statut.
- **Couche `data/`** : testée via des mocks du client Supabase, pour la construction des requêtes et la gestion des erreurs.
- **Isolation des données** : `scripts/verify-rls.ts`, lancé à la demande (`npm run verify:rls`) contre le projet Supabase :
  - crée deux utilisateurs de test et vérifie que A ne peut ni lire, ni modifier, ni supprimer les données de B, sur chaque table ;
  - nettoie ensuite.
- **CI** : lint → typecheck → tests et couverture → Prettier → validation des workflows → build → recherche de clés secrètes, à chaque push et pull request. Le déploiement ne se fait que sur `main`, si tout passe.

## 11. Déploiement et exploitation

- **Dépôt GitHub public** : GitHub Pages est gratuit pour les dépôts publics. Le code ne contient aucun secret ; la clé publishable est publique par conception.
- **GitHub Pages** :
  - `vite build` avec `base: '/<nom-du-depot>/'` ;
  - publication via le workflow officiel `actions/deploy-pages` ;
  - URL : `https://<utilisateur>.github.io/<nom-du-depot>/`.
- **Supabase** :
  - projet Free en région UE (Paris `eu-west-3` ou Francfort `eu-central-1`) ;
  - migrations appliquées depuis `supabase/migrations/` (via le SQL editor ou la CLI Supabase) ;
  - URL de redirection autorisée = l'URL GitHub Pages (et `http://localhost:5173` en développement).
- **Mot de passe oublié** : `resetPasswordForEmail` redirige vers l'URL racine de l'app. Au démarrage, l'app échange le `code` PKCE et, sur l'événement `PASSWORD_RECOVERY`, ouvre l'écran « Nouveau mot de passe ».
- **SMTP** : Brevo (offre gratuite), configuré dans Supabase → Authentication → SMTP. Le guide pas à pas est dans `docs/guides/brevo-smtp.md`.
- **Anti-pause** : un workflow GitHub Actions planifié (lundi et jeudi) appelle `rpc/ping` avec la clé publishable. Ce workflow peut être désactivé par GitHub après 60 jours sans commit ; un projet en pause se réactive depuis le tableau de bord Supabase sans perte de données.
- **Plan 6** : `base` lu du nom du dépôt dans le workflow ; liens d'email `{{ .RedirectTo }}?token_hash=…` validés au clic sur `#/lien` ; anti-pause le lundi et le jeudi à 6 h 17 UTC.
- **README** : prérequis, création du projet Supabase, application des migrations, configuration SMTP, variables GitHub, développement local, déploiement. Le README de développement existe depuis le plan 2 ; le déploiement s'y ajoute au plan 6.

## 12. Aliments de départ (`food_catalog`)

Environ 60 aliments courants, valeurs pour 100 g issues de la table de composition Ciqual (ANSES), avec une portion habituelle quand elle est pertinente. Catégories :

- féculents et céréales (riz, pâtes, pain, flocons d'avoine, pomme de terre, quinoa…) ;
- protéines animales (poulet, bœuf haché 5 %, saumon, thon, œuf…) ;
- produits laitiers (lait demi-écrémé, skyr, fromage blanc, yaourt nature, emmental…) ;
- légumineuses (lentilles, pois chiches, haricots rouges) ;
- légumes (brocoli, courgette, carotte, tomate, salade, haricots verts…) ;
- fruits (banane, pomme, orange, fruits rouges…) ;
- matières grasses et oléagineux (huile d'olive, beurre, amandes, noix, beurre de cacahuète) ;
- divers (chocolat noir, miel, confiture, compote sans sucre ajouté).

Les liquides sont exprimés en grammes, avec l'approximation 1 ml ≈ 1 g affichée à l'utilisateur.

## 13. Critères d'acceptation v1

1. Une personne peut s'inscrire, confirmer son email, se connecter, se déconnecter et réinitialiser son mot de passe.
2. Avec l'objectif 1 650 / 100 / 55 / 180, saisir 60 g de flocons d'avoine affiche 220 kcal, 8,1 g P, 4,2 g L, 35,4 g G (valeurs du catalogue), modifiables à la main.
3. Une saisie rapide « Restaurant » de 850 kcal / 40 P / 35 L / 90 G met à jour les anneaux immédiatement.
4. Changer l'objectif aujourd'hui ne modifie pas le statut des jours passés.
5. Le calendrier et le bilan affichent les statuts conformément aux règles de la section 5 ; le jour en cours est marqué « en cours » et exclu du score.
6. L'utilisateur A ne voit jamais les données de l'utilisateur B (`npm run verify:rls` passe).
7. L'app s'installe sur l'écran d'accueil d'un iPhone, s'ouvre en plein écran et suit le mode sombre du système.
8. L'export produit les données complètes de l'utilisateur ; la suppression du compte efface toutes ses données.
9. Le pipeline CI passe et le site est publié sur GitHub Pages.

## 14. Points à fournir au moment de l'implémentation

- Dépôt GitHub : fourni, `TheoMaraval/nutrisuivi` (public), d'où `base: '/nutrisuivi/'` et l'URL `https://theomaraval.github.io/nutrisuivi/`.
- Projet Supabase : créé par le propriétaire, `nutrisuivi` (Paris) ; URL et clé publishable dans `.env.local`. Les variables GitHub seront créées au plan 6.
- Compte Brevo : créé et branché comme SMTP de Supabase le 2026-12-09 (Claude ne crée pas de compte à la place du propriétaire).
