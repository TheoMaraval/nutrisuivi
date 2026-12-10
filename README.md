# NutriSuivi

Application web mobile (PWA, en français) pour suivre ses apports nutritionnels du jour face à ses objectifs : calories, protéines, lipides, glucides, avec des anneaux façon « Activité ». Front React hébergé en statique, données dans Supabase, inscription ouverte avec email vérifié.

## Où en est le projet

Le projet est découpé en **7 plans** (détail dans la [feuille de route](docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md)) :

| #   | Plan                         | État                                     |
| --- | ---------------------------- | ---------------------------------------- |
| 1   | Fondations et logique métier | ✅ fait (tag `plan-1-fondations`)        |
| 2   | Supabase et comptes          | ✅ fait (tag `plan-2-supabase-comptes`)  |
| 3   | Saisie et écran du jour      | ✅ fait (tag `plan-3-saisie-jour`)       |
| 4   | Historique et bilan          | ✅ fait (tag `plan-4-historique-bilan`)  |
| 5   | Réglages et RGPD             | ✅ publié (tag `plan-5-reglages-rgpd`)¹  |
| 6   | PWA, CI/CD et mise en ligne  | ✅ fait (tag `plan-6-pwa-mise-en-ligne`) |
| 7   | Passe de finition            | ✅ exécuté, en attente du test réel²     |

¹ Le plan 5 a été publié le 2026-12-10 **sans test réel complet**, à la demande du propriétaire : export, changement de mot de passe, suppression de compte et renvoi de la confirmation n'ont pas été essayés sur un vrai compte avant la publication. Les points à vérifier en ligne sont listés dans la [feuille de route](docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md) (« Points reportés lors du plan 5 »).

² Le plan 7 (navigation, accessibilité, contraste, finitions des Réglages et de l'export, espaces insécables) a été exécuté le 2026-12-10 sur la branche `feat/plan-7-finition`, pas encore poussée ni fusionnée : il attend le test réel du propriétaire (liste dans « Points reportés lors du plan 7 » de la feuille de route), puis le tag `plan-7-finition` et la fusion dans `main`.

Aujourd'hui, on peut s'inscrire (email confirmé via Brevo), se connecter, fixer ses objectifs, réinitialiser son mot de passe, **saisir ses repas** (aliments, saisie rapide, favoris), les modifier ou les supprimer, suivre sa journée et sa semaine sur l'écran Jour, **parcourir son historique** (calendrier mensuel coloré par statut) et **lire son bilan** de la semaine ou du mois (score, série, calories, moyennes, répartition P/L/G). Les **Réglages** permettent de modifier ses objectifs (datés : les jours passés gardent les leurs), ses tolérances et ses nutriments suivis, de gérer **Mes aliments** (créer, modifier, archiver, supprimer) et **Mes favoris** (renommer, supprimer), et, dans **Compte**, de changer son mot de passe, d'**exporter toutes ses données** (JSON ou CSV) et de **supprimer son compte**. L'app est en ligne sur https://theomaraval.github.io/nutrisuivi/, installable sur iPhone (voir « Mise en ligne »).

## Reprendre sur une autre machine

### Prérequis

- Node.js 22 ou plus récent, et Git.
- Accès au projet Supabase personnel `nutrisuivi` (organisation « Theo's Org », région Paris).

### Installation

```powershell
git clone https://github.com/TheoMaraval/nutrisuivi.git
```

```powershell
cd nutrisuivi
```

```powershell
npm install
```

Copie `.env.example` en `.env.local` (ignoré par git) et remplis-le depuis le tableau de bord Supabase, **Project Settings › API Keys** :

| Variable                        | Valeur                                                   | Usage                                                                         |
| ------------------------------- | -------------------------------------------------------- | ----------------------------------------------------------------------------- |
| `VITE_SUPABASE_URL`             | URL du projet (`https://<ref>.supabase.co`, sans chemin) | front                                                                         |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | clé `sb_publishable_…`                                   | front                                                                         |
| `SUPABASE_SECRET_KEY`           | clé `sb_secret_…`                                        | **uniquement** `npm run verify:rls` ; jamais dans le front, GitHub ou un chat |

Le build refuse de démarrer si une clé secrète est placée dans une variable `VITE_…`.

```powershell
npm run dev
```

L'app s'ouvre sur http://localhost:5173. Le port est fixe : c'est le seul autorisé pour les redirections des emails dans Supabase, et la commande échoue s'il est déjà pris.

### Commandes

| Commande                             | Rôle                                                                                                                                |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                        | serveur de développement                                                                                                            |
| `npm test`                           | tests unitaires et de composants (Vitest)                                                                                           |
| `npm run test:coverage`              | couverture (100 % exigé sur `src/domain/`)                                                                                          |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript strict                                                                                                          |
| `npx prettier --check .`             | format (fins de ligne LF)                                                                                                           |
| `npm run build`                      | build de production                                                                                                                 |
| `npm run check:secrets`              | cherche une clé secrète Supabase dans `dist/` (lancé aussi par la CI)                                                               |
| `npm run lint:workflows`             | valide les workflows GitHub Actions                                                                                                 |
| `npm run icons`                      | régénère les icônes de `public/` depuis `public/icon.svg`                                                                           |
| `npm run verify:rls`                 | prouve sur le vrai projet Supabase qu'un utilisateur ne voit jamais les données d'un autre (crée puis supprime des comptes de test) |

Avant chaque commit : tests, lint, typecheck, Prettier, build et `check:secrets` au vert.

## Supabase

### Base de données

Les migrations sont dans [`supabase/migrations/`](supabase/migrations/), à appliquer dans l'ordre (SQL Editor, CLI Supabase ou connecteur MCP). Elles sont **déjà appliquées** sur le projet `nutrisuivi` :

1. `…01_schema.sql` : tables, RLS `user_id = auth.uid()` partout, clés étrangères composites ;
2. `…02_auth_triggers.sql` : à l'inscription, consentement exigé, création du profil, copie du catalogue d'aliments ;
3. `…03_functions.sql` : `daily_summaries`, `delete_my_account`, `ping` ;
4. `…04_food_catalog.sql` : 63 aliments de départ (Ciqual) ;
5. `…05_open_signup.sql` : suppression de l'ancienne allowlist (inscription ouverte depuis le 2026-12-09) ;
6. `…06_meal_entry.sql` : `save_meal` (repas et lignes en une transaction), contrôle des aliments cités par un favori ;
7. `…07_delete_food.sql` : `delete_food` (supprime un aliment personnel, ou l'archive s'il est cité par un repas ou un favori) ;
8. `…08_delete_food_robuste.sql` : `delete_food` verrouille l'aliment, compare les uuid et archive en cas de conflit.

Après un changement de schéma, régénère `src/data/database.types.ts` (connecteur MCP `generate_typescript_types` ou CLI Supabase).

### Réglages du tableau de bord (déjà faits)

- **Authentication › Sign In / Providers › Email** : **Confirm email** activé, longueur minimale du mot de passe 8.
- **Authentication › URL Configuration** : Site URL `https://theomaraval.github.io/nutrisuivi/`, Redirect URLs `https://theomaraval.github.io/nutrisuivi/` et `http://localhost:5173/` (voir « Mise en ligne »). Ces valeurs sont à poser après la première publication.
- **Authentication › Emails › SMTP Settings** : Brevo. Pas à pas et pièges : [`docs/guides/brevo-smtp.md`](docs/guides/brevo-smtp.md).
- **Authentication › Emails › Templates** : « Confirm signup » et « Reset password » avec les modèles français de [`supabase/templates/`](supabase/templates/) (le sujet est en commentaire sur la 1re ligne de chaque fichier).

### Bon à savoir sur les emails

- Un lien d'email ne sert qu'**une fois** et expire au bout d'une heure. Il s'ouvre sur **n'importe quel appareil** : l'app affiche « Confirmer mon adresse » ou « Choisir un nouveau mot de passe » et ne valide le lien qu'au clic. Les analyseurs de liens des messageries (Microsoft Safe Links) ne peuvent donc plus le consommer.
- Les emails envoyés avant le changement de modèles (plan 6) gardent l'ancien lien : un seul usage, dans le navigateur où la demande a été faite.
- Avec une adresse Gmail comme expéditeur, Brevo envoie depuis `…@brevosend.com` ; un nom de domaine personnel améliorera la délivrabilité.

## Mise en ligne (GitHub Pages)

L'app est publiée sur **https://theomaraval.github.io/nutrisuivi/** par le workflow [`ci.yml`](.github/workflows/ci.yml). À chaque push, il vérifie : lint, types, tests et couverture, Prettier, workflows, build, absence de clé secrète dans `dist/` (le job a 25 minutes, la suite de tests est longue). Sur `main` seulement, il publie ensuite `dist/` sur GitHub Pages.

### Réglages à faire une fois

À faire **avant le premier push** : sans les deux variables et sans la source Pages, le build de la CI échoue avec un message qui renvoie aux variables GitHub.

1. **Variables GitHub** : Settings › Secrets and variables › Actions › onglet **Variables** › **New repository variable**, deux fois :
   - `VITE_SUPABASE_URL` : l'URL du projet (`https://<ref>.supabase.co`, sans chemin) ;
   - `VITE_SUPABASE_PUBLISHABLE_KEY` : la clé `sb_publishable_…`.

   Ce sont des _variables_, pas des secrets : elles finissent dans le site public, par conception. La clé `sb_secret_…` ne va jamais dans GitHub.

2. **Pages** : Settings › Pages › Build and deployment › Source : **GitHub Actions** (pas « Deploy from a branch »).

À faire **après la première publication** :

3. **Supabase › Authentication › URL Configuration** :
   - Site URL : `https://theomaraval.github.io/nutrisuivi/` (avec la barre oblique finale) ;
   - Redirect URLs : exactement `https://theomaraval.github.io/nutrisuivi/` et `http://localhost:5173/` (c'est pourquoi `npm run dev` exige le port 5173 et échoue s'il est occupé).

   Un lien d'email ramène à l'adresse de l'app d'où il a été demandé (en ligne ou en local), si elle figure dans cette liste ; sinon à la Site URL.

4. **Supabase › Authentication › Emails › Templates** : coller `supabase/templates/confirmation.html` (« Confirm signup ») et `supabase/templates/recovery.html` (« Reset password »). Ces modèles utilisent `{{ .RedirectTo }}?token_hash=…` et mènent à l'écran `#/lien`, qui n'existe que dans la nouvelle version : à faire **après** la première publication. Tant que tu ne les as pas collés, les anciens liens continuent de marcher.
5. **Supabase › Authentication › Rate Limits** : laisser 30 emails par heure (valeur par défaut avec un SMTP personnalisé). **Brevo** est déjà branché ([guide](docs/guides/brevo-smtp.md)) ; offre gratuite : 300 emails par jour.

### Publier

Pousser une branche : onglet **Actions** › « CI », le job « Vérifier et construire » doit être vert (sans publication). Pousser `main` : « Vérifier et construire » puis « Publier sur GitHub Pages » passent au vert ; l'adresse du site s'affiche dans le second.

Pour essayer le build de production en local, service worker compris (il n'est pas actif avec `npm run dev`), dans PowerShell :

```powershell
$env:VITE_BASE = '/nutrisuivi/'; npm run build; Remove-Item Env:VITE_BASE
```

```powershell
npx vite preview
```

puis http://localhost:4173/nutrisuivi/. Dans Git Bash, `VITE_BASE=/nutrisuivi/ …` est réécrit en chemin Windows : utilise PowerShell, ou préfixe la commande par `MSYS_NO_PATHCONV=1` (par exemple `MSYS_NO_PATHCONV=1 VITE_BASE=/nutrisuivi/ npm run build`).

### Installer l'app

- **iPhone** : Safari › https://theomaraval.github.io/nutrisuivi/ › Partager › **Sur l'écran d'accueil**. L'app installée a son propre stockage : il faut s'y connecter une fois. Les liens d'email s'ouvrent dans Safari, ce qui fonctionne (un clic les valide dans n'importe quel navigateur).
- **Ordinateur** (Chrome, Edge) : icône d'installation dans la barre d'adresse.
- L'icône est ton logo (`public/icon.svg`) ; `npm run icons` régénère les PNG à partir de lui.
- Après une publication, l'app affiche « Nouvelle version disponible » : « Mettre à jour » charge la nouvelle version, « Plus tard » garde l'actuelle.
- Hors ligne, l'app s'ouvre (interface en cache), affiche le bandeau « Hors ligne : consultation seule, saisie indisponible » et montre ce qui a déjà été chargé pendant la session. Rien n'est enregistré hors ligne.

### Anti-pause Supabase

Un projet Supabase Free se met en pause après 7 jours sans activité. Le workflow « Anti-pause Supabase » ([`anti-pause.yml`](.github/workflows/anti-pause.yml)) appelle `rpc/ping` le lundi et le jeudi, avec les mêmes variables. Pour le tester : Actions › Anti-pause Supabase › **Run workflow** ; le journal se termine par `1`.

- GitHub désactive un workflow planifié après 60 jours sans activité sur le dépôt : Actions › Anti-pause Supabase › **Enable workflow**.
- Un projet en pause se relance depuis le tableau de bord Supabase (**Restore project**), sans perte de données.

## Organisation du code

```
src/
  domain/    logique métier pure (nutriments, objectifs, statuts, stats), testée à 100 %
  data/      seul endroit qui parle à Supabase : client, repositories, erreurs, hooks TanStack Query
  features/  écrans par fonctionnalité (auth, onboarding, goals, privacy, today, entry, history, report, settings) et modules partagés (shared)
  app/       routes (HashRouter), gardes, coquille (barre d'onglets, bouton +)
  ui/        composants partagés (Button, TextField, Rings…) et format
  styles/    tokens du design system (Tailwind v4, clair et sombre)
scripts/                verify-rls.ts (isolation sur le vrai projet), check-secrets.ts (clé secrète dans dist/), helpers de build
.github/workflows/      CI, publication sur GitHub Pages, anti-pause
supabase/               migrations SQL et modèles d'email
docs/                   spec, plans, maquettes, guides
```

Stack : React 19, TypeScript strict, Vite, Tailwind v4, TanStack Query, react-router (HashRouter), react-hook-form + zod, supabase-js, Vitest + Testing Library. Polices Bricolage Grotesque (titres) et Manrope (texte).

## Documentation

- [Spec de conception](docs/superpowers/specs/2026-12-08-nutrisuivi-design.md) : la référence fonctionnelle et technique.
- [Feuille de route](docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md) : les 7 plans et les points reportés à traiter dans chacun.
- Plans détaillés exécutés : [plan 1](docs/superpowers/plans/2026-12-08-plan-1-fondations-domaine.md), [plan 2](docs/superpowers/plans/2026-12-08-plan-2-supabase-comptes.md), [plan 3](docs/superpowers/plans/2026-12-09-plan-3-saisie-jour.md), [plan 4](docs/superpowers/plans/2026-12-09-plan-4-historique-bilan.md), [plan 5](docs/superpowers/plans/2026-12-09-plan-5-reglages-rgpd.md), [plan 6](docs/superpowers/plans/2026-12-09-plan-6-pwa-mise-en-ligne.md), [plan 7](docs/superpowers/plans/2026-12-10-plan-7-finition.md) (exécuté, en attente du test réel).
- [Maquettes](docs/design/maquettes.html) : à ouvrir dans un navigateur.
- [Guide Brevo](docs/guides/brevo-smtp.md).
- [`CLAUDE.md`](CLAUDE.md) : consignes pour reprendre le travail avec Claude Code.

## Continuer avec Claude Code

1. Ouvre le dossier du projet dans Claude Code : `CLAUDE.md` est lu automatiquement.
2. Installe les plugins **Superpowers** et **UI UX Pro Max**, et connecte le connecteur **Supabase** avec ton compte **personnel**.
3. Les plans 1 à 6 sont écrits, exécutés et publiés ; le plan 7 est exécuté, en attente de ton test réel. Demande la suite d'après la [feuille de route](docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md) (test réel du plan 7 puis tag et fusion, test en ligne du plan 5, CAPTCHA avant une diffusion publique) : Claude suit le cycle Superpowers (plan détaillé à partir du code réel, exécution par sous-agents avec revues, test réel par toi, puis tag et fusion dans `main`).
