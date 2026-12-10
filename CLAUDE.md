# CLAUDE.md — consignes pour NutriSuivi

Lis d'abord le [README](README.md) (état du projet, installation), puis la [feuille de route](docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md) : elle liste, plan par plan, les points reportés à traiter.

## État

- Plans 1, 2, 3, 4, 6 et 7 terminés, testés par le propriétaire, fusionnés dans `main` et tagués (`plan-1-fondations`, `plan-2-supabase-comptes`, `plan-3-saisie-jour`, `plan-4-historique-bilan`, `plan-6-pwa-mise-en-ligne`, `plan-7-finition`). Plan 5 fusionné et tagué sans test réel (voir plus bas). Décision du 2026-12-09 : le plan 6 est passé avant le plan 5, pour donner tôt un lien aux amis du propriétaire. L'app est publiée sur https://theomaraval.github.io/nutrisuivi/ (publication automatique de `main`).
- Le 2026-12-09, le propriétaire a fait les réglages Supabase d'après publication (URL Configuration, nouveaux modèles d'email par `token_hash`, limites de débit) et lancé « Anti-pause Supabase » (vert).
- Le 2026-12-10, le plan 5 (réglages et RGPD, [plan détaillé](docs/superpowers/plans/2026-12-09-plan-5-reglages-rgpd.md)) a été exécuté, tagué `plan-5-reglages-rgpd`, fusionné dans `main` et publié. **Écart au cycle, décidé par le propriétaire : publié sans son test réel.** Export, changement de mot de passe, suppression de compte et renvoi de la confirmation n'ont jamais été essayés sur un vrai compte. **Prochaine étape : ce test réel sur le site en ligne** (liste dans la feuille de route, « Points reportés lors du plan 5 »), en traitant d'abord tout bug signalé par les utilisateurs. Le 2026-12-10 également : correctif publié (inscription avec une adresse déjà utilisée), et [plan 7 — passe de finition](docs/superpowers/plans/2026-12-10-plan-7-finition.md) exécuté (décisions du propriétaire : remplacement d'historique, Bilan sans série, retour au mois d'origine, espaces insécables partout), testé par le propriétaire le même jour (écrans, Objectifs, export CSV avec `a_propos.csv`), tagué `plan-7-finition`, fusionné dans `main` et publié. Non confirmés à ce test : lecture des décimales dans Excel FR, VoiceOver. **Prochaine étape : le test réel du plan 5 sur le site en ligne** (liste dans la feuille de route, « Points reportés lors du plan 5 »), en traitant d'abord tout bug signalé par les utilisateurs. Ensuite : CAPTCHA et page Confidentialité (responsable, contact, CNIL) avant toute diffusion publique ; les autres points reportés sont dans « Points reportés lors du plan 7 ».
- Décision du 2026-12-09 : inscription ouverte à tous, « Confirm email » activé, emails envoyés par Brevo. L'allowlist décrite dans le plan 2 n'existe plus.

## Méthode

- Cycle Superpowers : plan détaillé → exécution par sous-agents (un par tâche, TDD) → revue de conformité puis de qualité → revue finale → test réel par le propriétaire → tag `plan-N-…` → fusion `--no-ff` dans `main`.
- Une branche par plan : `feat/plan-N-<nom>`.
- Avant chaque commit : `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`, `npm run build`, `npm run check:secrets`. Après un changement de base : `npm run verify:rls`.
- Construire en local avec la base de la production, sous Git Bash : `VITE_BASE=/nutrisuivi/` est réécrit par la conversion de chemins MSYS ; préfixer par `MSYS_NO_PATHCONV=1` (ex. `MSYS_NO_PATHCONV=1 VITE_BASE=/nutrisuivi/ npm run build`). Voir aussi le README (« Mise en ligne »).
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
