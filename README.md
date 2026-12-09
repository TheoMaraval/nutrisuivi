# NutriSuivi

Application web mobile (PWA, en français) pour suivre ses apports nutritionnels du jour face à ses objectifs : calories, protéines, lipides, glucides, avec des anneaux façon « Activité ». Front React hébergé en statique, données dans Supabase, inscription ouverte avec email vérifié.

## Où en est le projet

Le projet est découpé en **6 plans** (détail dans la [feuille de route](docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md)) :

| #   | Plan                         | État                                    |
| --- | ---------------------------- | --------------------------------------- |
| 1   | Fondations et logique métier | ✅ fait (tag `plan-1-fondations`)       |
| 2   | Supabase et comptes          | ✅ fait (tag `plan-2-supabase-comptes`) |
| 3   | Saisie et écran du jour      | ✅ fait (tag `plan-3-saisie-jour`)      |
| 4   | Historique et bilan          | ✅ fait (tag `plan-4-historique-bilan`) |
| 5   | Réglages et RGPD             | après le plan 6                         |
| 6   | PWA, CI/CD et mise en ligne  | ⏭️ prochain : plan à écrire             |

Aujourd'hui, on peut s'inscrire (email confirmé via Brevo), se connecter, fixer ses objectifs, réinitialiser son mot de passe, **saisir ses repas** (aliments, saisie rapide, favoris), les modifier ou les supprimer, suivre sa journée et sa semaine sur l'écran Jour, **parcourir son historique** (calendrier mensuel coloré par statut) et **lire son bilan** de la semaine ou du mois (score, série, calories, moyennes, répartition P/L/G). La mise en ligne (plan 6) passe avant les réglages complets et l'export des données (plan 5).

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

L'app s'ouvre sur http://localhost:5173. Utilise ce port : c'est celui autorisé pour les redirections des emails dans Supabase.

### Commandes

| Commande                             | Rôle                                                                                                                                |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------- |
| `npm run dev`                        | serveur de développement                                                                                                            |
| `npm test`                           | tests unitaires et de composants (Vitest)                                                                                           |
| `npm run test:coverage`              | couverture (100 % exigé sur `src/domain/`)                                                                                          |
| `npm run lint` / `npm run typecheck` | ESLint / TypeScript strict                                                                                                          |
| `npx prettier --check .`             | format (fins de ligne LF)                                                                                                           |
| `npm run build`                      | build de production                                                                                                                 |
| `npm run verify:rls`                 | prouve sur le vrai projet Supabase qu'un utilisateur ne voit jamais les données d'un autre (crée puis supprime des comptes de test) |

Avant chaque commit : tests, lint, typecheck, Prettier et build au vert.

## Supabase

### Base de données

Les migrations sont dans [`supabase/migrations/`](supabase/migrations/), à appliquer dans l'ordre (SQL Editor, CLI Supabase ou connecteur MCP). Elles sont **déjà appliquées** sur le projet `nutrisuivi` :

1. `…01_schema.sql` : tables, RLS `user_id = auth.uid()` partout, clés étrangères composites ;
2. `…02_auth_triggers.sql` : à l'inscription, consentement exigé, création du profil, copie du catalogue d'aliments ;
3. `…03_functions.sql` : `daily_summaries`, `delete_my_account`, `ping` ;
4. `…04_food_catalog.sql` : 63 aliments de départ (Ciqual) ;
5. `…05_open_signup.sql` : suppression de l'ancienne allowlist (inscription ouverte depuis le 2026-12-09) ;
6. `…06_meal_entry.sql` : `save_meal` (repas et lignes en une transaction), contrôle des aliments cités par un favori.

Après un changement de schéma, régénère `src/data/database.types.ts` (connecteur MCP `generate_typescript_types` ou CLI Supabase).

### Réglages du tableau de bord (déjà faits)

- **Authentication › Sign In / Providers › Email** : **Confirm email** activé, longueur minimale du mot de passe 8.
- **Authentication › URL Configuration** : Site URL `http://localhost:5173`, Redirect URLs `http://localhost:5173/**`. L'URL GitHub Pages sera ajoutée au plan 6.
- **Authentication › Emails › SMTP Settings** : Brevo. Pas à pas et pièges : [`docs/guides/brevo-smtp.md`](docs/guides/brevo-smtp.md).
- **Authentication › Emails › Templates** : « Confirm signup » et « Reset password » avec les modèles français de [`supabase/templates/`](supabase/templates/) (le sujet est en commentaire sur la 1re ligne de chaque fichier).

### Bon à savoir sur les emails

- Un lien d'email ne sert qu'**une fois**, et seulement **dans le navigateur** où l'inscription ou la demande a été faite.
- Les messageries d'entreprise (Microsoft Safe Links) peuvent ouvrir le lien avant toi et le consommer : un correctif est prévu au plan 6.
- Avec une adresse Gmail comme expéditeur, Brevo envoie depuis `…@brevosend.com` ; un nom de domaine personnel améliorera la délivrabilité.

## Organisation du code

```
src/
  domain/    logique métier pure (nutriments, objectifs, statuts, stats), testée à 100 %
  data/      seul endroit qui parle à Supabase : client, repositories, erreurs, hooks TanStack Query
  features/  écrans par fonctionnalité (auth, onboarding, goals, privacy, today, entry, history, report, settings) et modules partagés (shared)
  app/       routes (HashRouter), gardes, coquille (barre d'onglets, bouton +)
  ui/        composants partagés (Button, TextField, Rings…) et format
  styles/    tokens du design system (Tailwind v4, clair et sombre)
scripts/verify-rls.ts   contrôle d'isolation sur le vrai projet
supabase/               migrations SQL et modèles d'email
docs/                   spec, plans, maquettes, guides
```

Stack : React 19, TypeScript strict, Vite, Tailwind v4, TanStack Query, react-router (HashRouter), react-hook-form + zod, supabase-js, Vitest + Testing Library. Polices Bricolage Grotesque (titres) et Manrope (texte).

## Documentation

- [Spec de conception](docs/superpowers/specs/2026-12-08-nutrisuivi-design.md) : la référence fonctionnelle et technique.
- [Feuille de route](docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md) : les 6 plans et les points reportés à traiter dans chacun.
- Plans détaillés exécutés : [plan 1](docs/superpowers/plans/2026-12-08-plan-1-fondations-domaine.md), [plan 2](docs/superpowers/plans/2026-12-08-plan-2-supabase-comptes.md), [plan 3](docs/superpowers/plans/2026-12-09-plan-3-saisie-jour.md), [plan 4](docs/superpowers/plans/2026-12-09-plan-4-historique-bilan.md).
- [Maquettes](docs/design/maquettes.html) : à ouvrir dans un navigateur.
- [Guide Brevo](docs/guides/brevo-smtp.md).
- [`CLAUDE.md`](CLAUDE.md) : consignes pour reprendre le travail avec Claude Code.

## Continuer avec Claude Code

1. Ouvre le dossier du projet dans Claude Code : `CLAUDE.md` est lu automatiquement.
2. Installe les plugins **Superpowers** et **UI UX Pro Max**, et connecte le connecteur **Supabase** avec ton compte **personnel**.
3. Demande : « Écris le plan 6 ». Claude suit le cycle Superpowers : plan détaillé à partir du code réel, exécution par sous-agents avec revues, test réel par toi, puis tag et fusion dans `main`.
