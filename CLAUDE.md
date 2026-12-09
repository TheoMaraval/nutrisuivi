# CLAUDE.md — consignes pour NutriSuivi

Lis d'abord le [README](README.md) (état du projet, installation), puis la [feuille de route](docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md) : elle liste, plan par plan, les points reportés à traiter.

## État

- Plans 1 à 3 terminés, fusionnés dans `main` et tagués (`plan-1-fondations`, `plan-2-supabase-comptes`, `plan-3-saisie-jour`).
- Plan 4 terminé et revu sur `feat/plan-4-historique-bilan` ; **il attend le test réel du propriétaire** (tâche 13, étapes 2 et 4) avant le tag `plan-4-historique-bilan` et la fusion dans `main`.
- Plan 6 (PWA, CI/CD et mise en ligne) terminé et revu sur `feat/plan-6-pwa-mise-en-ligne` (tirée de `feat/plan-4-historique-bilan`). Décision du 2026-12-09 : il passe avant le plan 5, pour donner tôt un lien aux amis du propriétaire.
- **Prochaines étapes, à la main du propriétaire** : (1) réglages GitHub (variables de dépôt `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY`, Pages › Source : GitHub Actions) ; (2) accord pour pousser la branche ; (3) test réel des plans 4 et 6 ; puis tags `plan-4-historique-bilan` et `plan-6-pwa-mise-en-ligne`, fusions `--no-ff` dans `main` (plan 4 d'abord), push, publication sur https://theomaraval.github.io/nutrisuivi/ ; ensuite, dans le tableau de bord Supabase, URL Configuration, collage des deux nouveaux modèles d'email **après** la publication, limites de débit, et un lancement manuel d'« Anti-pause Supabase ». **Ensuite : écrire le plan 5** (réglages et RGPD) avec `superpowers:writing-plans`, en intégrant les points « Plan 5 » de la feuille de route.
- Décision du 2026-12-09 : inscription ouverte à tous, « Confirm email » activé, emails envoyés par Brevo. L'allowlist décrite dans le plan 2 n'existe plus.

## Méthode

- Cycle Superpowers : plan détaillé → exécution par sous-agents (un par tâche, TDD) → revue de conformité puis de qualité → revue finale → test réel par le propriétaire → tag `plan-N-…` → fusion `--no-ff` dans `main`.
- Une branche par plan : `feat/plan-N-<nom>`.
- Avant chaque commit : `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`, `npm run build`, `npm run check:secrets`. Après un changement de base : `npm run verify:rls`.
- Design : UI UX Pro Max et les tokens de `src/styles/tokens.css` ; vérifier les écrans en clair et en sombre, à 375 px.

## Règles

- **Comptes personnels uniquement.** Supabase : organisation « Theo's Org », projet `nutrisuivi` (ref `fhfsaimbwabjvakhgure`), via le connecteur Supabase personnel. Ne jamais utiliser les outils ou bases Kaizen (`kaizen-institute-database`…). GitHub : `TheoMaraval/nutrisuivi` (public).
- **Aucun secret** dans le code, le build, GitHub ou le chat : ni clé `sb_secret_`, ni `service_role`, ni clé SMTP. Ne jamais afficher `.env.local` ; masquer toute clé dans une sortie de commande.
- Les variables GitHub `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` sont des variables de dépôt (publiques par conception) ; aucun secret dans GitHub. Tout push sur `main` publie le site.
- Claude ne crée pas de compte et ne saisit pas de mot de passe : le propriétaire fait les tests réels et les réglages des tableaux de bord.
- Pas de push, de fusion ni de tag sans accord du propriétaire.
- Interface en français, tutoiement. Messages de commit en français, style `type(portée): …`, terminés par la ligne `Co-Authored-By` de Claude.
- Fins de ligne LF (Prettier). `supabase/templates/` est exclu de Prettier : garder les balises Go `{{ … }}` sur une ligne.
- Toute la sécurité des données repose sur Postgres (RLS, triggers, clés composites) ; le front ne parle à Supabase que dans `src/data/`.
- Migrations : nouveau fichier daté dans `supabase/migrations/`, appliqué sur le projet, puis régénérer `src/data/database.types.ts`.
