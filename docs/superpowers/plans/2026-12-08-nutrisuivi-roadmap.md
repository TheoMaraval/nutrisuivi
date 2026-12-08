# NutriSuivi — Feuille de route d'implémentation

Spec de référence : [`docs/superpowers/specs/2026-12-08-nutrisuivi-design.md`](../specs/2026-12-08-nutrisuivi-design.md)

La spec est découpée en 6 plans successifs. Chacun produit un logiciel qui fonctionne et se teste. Un plan n'est rédigé en détail qu'une fois le précédent terminé, à partir du code réel, pour que chemins, types et signatures restent exacts.

| # | Plan | Livrable vérifiable | Sections de la spec |
|---|---|---|---|
| 1 | **Fondations et logique métier** — [plan détaillé](2026-12-08-plan-1-fondations-domaine.md) | Projet Vite/React/TS/Tailwind outillé (lint, typecheck, tests, couverture), tokens du design system, polices, tout `src/domain/` en TDD (100 % de couverture), composant `Rings` et écran d'aperçu statique | 3, 5, 7, 10 (domaine) |
| 2 | **Supabase et comptes** | Migrations SQL (tables, RLS, triggers, fonctions), catalogue de ~60 aliments, client Supabase, repositories, écrans connexion / inscription / mot de passe oublié / premier lancement (objectifs), garde d'authentification, script `verify:rls` | 4, 8, 13.1, 13.6 |
| 3 | **Saisie et écran du jour** | Écran Jour réel (anneaux, tuiles, repas, navigation entre jours), panneau d'ajout complet (Aliments / Saisie rapide / Favoris), édition, suppression avec annulation, mutations optimistes, barre d'onglets + FAB | 5, 6 (Jour, Ajout), 9, 13.2–13.3 |
| 4 | **Historique et bilan** | Calendrier mensuel par statut, Bilan semaine / mois (score, série, barres kcal, moyennes, répartition P/L/G) | 5.6–5.9, 6 (Historique, Bilan), 13.4–13.5 |
| 5 | **Réglages et RGPD** | Objectifs historisés, tolérances, nutriments supplémentaires, Mes aliments, Mes favoris, compte (mot de passe, export JSON/CSV, suppression), page Confidentialité | 6 (Réglages), 8, 13.8 |
| 6 | **PWA, CI/CD et mise en ligne** | `vite-plugin-pwa` (manifest, icônes, cache, bandeau hors ligne), workflow CI + déploiement GitHub Pages, workflow anti-pause, README pas à pas (Supabase, Brevo, variables GitHub) | 6 (hors ligne), 11, 13.7, 13.9 |

## Prérequis à fournir par le propriétaire

- **Avant le plan 2** : un projet Supabase gratuit (région UE) créé par toi, puis son URL et sa clé publishable dans `.env.local`.
- **Avant le plan 6** :
  - ton nom d'utilisateur GitHub et un dépôt public créé (nom par défaut : `nutriSuivi`) ;
  - un compte Brevo pour le SMTP.
