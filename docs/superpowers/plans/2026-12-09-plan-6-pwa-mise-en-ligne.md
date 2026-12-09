# NutriSuivi — Plan 6 : PWA, CI/CD et mise en ligne

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Mettre NutriSuivi en ligne sur `https://theomaraval.github.io/nutrisuivi/` pour le propriétaire et quelques amis : app installable sur iPhone (manifest, icônes, service worker, mise à jour proposée), bandeau et comportement hors ligne clairs, liens d'email qui résistent aux analyseurs de liens, CI à chaque push et publication automatique de `main` sur GitHub Pages, workflow anti-pause Supabase, README de mise en ligne pas à pas.

**Architecture:**
- **Outillage** : `tsconfig` séparé (app / node), helpers de build testés dans `scripts/` (`publicBase`, `checkBuildEnv`, recherche de clés secrètes), vendeurs découpés en trois chunks (`codeSplitting` de Rolldown).
- **PWA** : `vite-plugin-pwa` 2.0.0 en mode `generateSW`, précache de l'interface seule (aucune réponse Supabase en cache), mise à jour **proposée** (`registerType: 'prompt'`). Icônes PNG générées une fois depuis `public/icon.svg` par `@vite-pwa/assets-generator` et commitées.
- **Hors ligne** : `useOnline` (`ui/`) alimente un bandeau global (`app/StatusBanners`) et bloque la saisie dans `EntryProvider` avec une explication ; les mutations TanStack Query échouent tout de suite hors ligne (`networkMode: 'always'`) au lieu de se mettre en pause.
- **Emails** : les modèles envoient `…/?token_hash=…&type=…` ; `main.tsx` déplace ces paramètres vers la route `#/lien`, où un clic appelle `verifyOtp`. Un analyseur de liens qui ouvre la page ne consomme plus rien, et le lien marche dans n'importe quel navigateur.
- **CI/CD** : un workflow `ci.yml` (lint, types, tests et couverture, Prettier, validation des workflows, build avec variables exigées, recherche de clés secrètes) à chaque push ; sur `main`, publication de `dist/` par `actions/deploy-pages`. Un workflow planifié appelle `rpc/ping`.

**Tech Stack:** React 19, TypeScript 6 strict, Vite 8.4 (Rolldown), Tailwind v4, TanStack Query 5, react-router 7 (`HashRouter`), supabase-js 2, Vitest 5 + Testing Library + jsdom ; ajouts : `vite-plugin-pwa` 2.0.0 (workbox 7.4), `@vite-pwa/assets-generator` 2.0.0 (sharp), `@action-validator/cli` et `@action-validator/core` 0.6.0 ; GitHub Actions `actions/checkout@v7`, `actions/setup-node@v7`, `actions/upload-pages-artifact@v5`, `actions/deploy-pages@v5`.

**Spec :** `docs/superpowers/specs/2026-12-08-nutrisuivi-design.md` (§2 point 10, §3, §6, §8, §9 « Hors ligne », §10 « CI », §11, critères 13.7 et 13.9).
**Feuille de route :** `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md` (tous les points « Plan 6 » et « Avant le plan 6 » ; point « Plan 6 (hors ligne) » du plan 4).

**Projet Supabase :** projet personnel `nutrisuivi`, réf. `fhfsaimbwabjvakhgure` (« Theo's Org »). **Uniquement le connecteur Supabase personnel, jamais les outils `kaizen-institute-database`.** Ce plan ne change pas la base ; seuls des réglages du tableau de bord (faits par le propriétaire) changent.

**Dépôt GitHub :** `TheoMaraval/nutrisuivi` (public). Pas de CLI `gh` : tout ce qui se fait sur github.com est fait par le propriétaire.

**Règles de travail (CLAUDE.md) :**
- branche `feat/plan-6-pwa-mise-en-ligne`, créée depuis `feat/plan-4-historique-bilan` (le plan 4 attend son test réel et sa fusion) ;
- avant chaque commit : `npx prettier --write .`, puis `npx vitest run`, `npm run lint`, `npm run typecheck`, `npx prettier --check .`, `npm run build`, tous au vert ; à partir de la tâche 2, aussi `npm run check:secrets` ;
- messages de commit en français, style `type(portée): …`, terminés par la ligne `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` ;
- interface en français, tutoiement, apostrophe typographique `’` dans les textes affichés ;
- **aucun secret** dans le code, le build, les workflows, les sorties de commande ou le chat ; ne jamais afficher `.env.local` ;
- Claude ne crée aucun compte, ne saisit aucun mot de passe, ne change aucun réglage de tableau de bord (GitHub, Supabase, Brevo) ;
- pas de push, de fusion ni de tag sans l'accord explicite du propriétaire.

---

## Décisions prises dans ce plan

1. **`vite-plugin-pwa` 2.0.0, compatible Vite 8.** Vérifié avec `npm view` le 2026-12-09 : peer `vite: ^3.1.0 || … || ^8.0.0`, dépendances `workbox-build` et `workbox-window` `^7.4.1` (dernière version 7.4.1), Node ≥ 20.19 (le projet tourne en 22). Pas de repli nécessaire. Mode `generateSW` : le service worker est généré, rien à écrire à la main.
2. **Le service worker ne met en cache que l'interface** (HTML, JS, CSS, icônes, polices latines). Aucune règle `runtimeCaching` : les réponses de Supabase (données de santé) ne sont jamais stockées par le service worker. Le cache TanStack Query reste en mémoire, sans persistance : hors ligne, l'app montre ce qui a déjà été chargé pendant la session, comme le dit la spec §9.
3. **Mise à jour proposée, pas automatique** (`registerType: 'prompt'`) : après une publication, un bandeau « Nouvelle version disponible » propose « Mettre à jour » ou « Plus tard ». Une mise à jour automatique rechargerait la page pendant une saisie ; la proposition garde l'ancienne version cohérente jusqu'au clic.
4. **Icônes** : un seul dessin, `public/icon.svg` (quatre éléments : fond encre `#0b1b17`, trois anneaux kcal / protéines / marque), décliné par `@vite-pwa/assets-generator` 2.0.0 (préréglage `minimal2023Preset`, sans marge : le dessin tient déjà dans la zone sûre des icônes masquables) en `favicon.ico`, `pwa-64x64.png`, `pwa-192x192.png`, `pwa-512x512.png`, `maskable-icon-512x512.png`, `apple-touch-icon-180x180.png`. Les PNG sont **générés une fois et commités** (`npm run icons` pour les refaire) : la CI ne dépend pas de sharp pour construire.
5. **Polices** : point reporté du plan 1, option « restreindre `globPatterns` ». Les imports `@fontsource-variable/*` ne changent pas (les paquets variables ne fournissent pas de CSS par sous-ensemble) ; le précache ne prend que `*-latin-wght-normal-*.woff2`. Le navigateur ne télécharge de toute façon que les sous-ensembles dont la page a besoin (`unicode-range`) ; le texte français (é, œ, ’, espace fine U+202F) est entièrement dans `latin`.
6. **Mutations hors ligne : `networkMode: 'always'`** (point reporté du plan 3). Une mutation de repas tente sa requête même hors ligne, échoue, restaure le cache et affiche le toast « La saisie n’a pas été enregistrée. Réessaie. » : plus de repas optimiste fantôme qui se perd à la fermeture de l'app. Les requêtes de lecture gardent le mode `online` par défaut.
7. **Saisie hors ligne bloquée en amont** (spec §9) : le bouton « + », « Ajouter un repas » de l'écran Jour et le glissement « Supprimer » restent visibles, mais hors ligne ils affichent le toast « Hors ligne : la saisie reviendra avec le réseau. » au lieu d'agir. Si le réseau tombe panneau ouvert, « Ajouter au … » affiche ce toast et **garde le panneau et la saisie**. Toucher un repas l'ouvre toujours (consultation). `navigator.onLine === false` est fiable ; `true` ne garantit pas que Supabase réponde, d'où la décision 6 en filet de sécurité.
8. **Bandeau hors ligne global** : `app/StatusBanners`, collé en haut de toutes les pages (y compris l'écran de chargement et Historique / Bilan, point reporté du plan 4), dans une zone `aria-live="polite"` montée en permanence (annoncée par les lecteurs d'écran). Sans rôle `status` pour ne pas gêner les tests qui ciblent le toast.
9. **Base GitHub Pages** : `VITE_BASE=/${{ github.event.repository.name }}/` dans le workflow, soit `/nutrisuivi/`. `publicBase` refuse une valeur sans les deux barres obliques (point reporté du plan 1). `HashRouter` évite tout 404 au rafraîchissement.
10. **CI** : un seul workflow, à chaque push (toutes branches), pull request et lancement manuel ; publication seulement sur `main`, si tout passe (spec §10). Le build échoue en CI si `VITE_SUPABASE_URL` ou `VITE_SUPABASE_PUBLISHABLE_KEY` manque (`checkBuildEnv` avec `CI=true`, posé par GitHub). Une pull request venant d'un fork n'a pas les variables et échouera : acceptable, le propriétaire est seul à contribuer. `verify:rls` reste local (il a besoin de la clé `sb_secret_`).
11. **Recherche de clés secrètes précise** (point reporté des plans 2 et 4) : `npm run check:secrets` cherche une **valeur** `sb_secret_` suivie d'au moins 8 caractères, ou un JWT dont le rôle décodé est `service_role`. La chaîne `'sb_secret_'` du garde-fou de `src/data/env.ts` ne déclenche plus de faux positif. Le script n'affiche jamais la valeur trouvée.
12. **Découpage du bundle par vendeurs, sans `React.lazy`** : trois groupes `codeSplitting` (React + routeur, Supabase, autres dépendances). Le chunk unique de ~778 kB passe sous l'avertissement de 500 kB, et les vendeurs gardent leur empreinte d'une publication à l'autre. Pas d'import dynamique par écran : après une publication, un écran pas encore chargé chercherait un chunk disparu, et les tests de routes deviendraient asynchrones.
13. **`tsconfig` séparé** (point reporté du plan 1) : `tsconfig.json` pour `src/` (types `vite/client`, plus de types Node), `tsconfig.node.json` pour `vite.config.ts`, `pwa-assets.config.ts` et `scripts/` (types Node, `allowImportingTsExtensions`). `vite.config.ts` importe avec l'extension `.ts` (avertissement `configLoader: 'native'` de Vite 8 levé).
14. **Liens d'email résistants aux analyseurs** (point reporté du plan 2) : les modèles envoient `{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email` (ou `recovery`) ; l'écran `#/lien` attend un clic avant `verifyOtp` (option 2 de la doc Supabase « Email prefetching »). Paramètres dans la requête et non le fragment : une redirection de suivi de clics (Brevo) garde toujours la requête. Bonus : `verifyOtp` n'a pas besoin du code PKCE, le lien marche dans n'importe quel navigateur (utile sur iPhone, où l'app installée ne partage pas le stockage de Safari). `signUp` passe désormais `emailRedirectTo` : un compte créé en local revient en local, un compte créé en ligne revient en ligne. Les anciens liens (`ConfirmationURL`, PKCE) continuent de marcher jusqu'au changement des modèles.
15. **Redirect URLs Supabase exactes** (point reporté du plan 2) : `https://theomaraval.github.io/nutrisuivi/` et `http://localhost:5173/`, Site URL `https://theomaraval.github.io/nutrisuivi/`. Fait par le propriétaire.
16. **CAPTCHA (Cloudflare Turnstile) reporté**, contrairement à la spec §8 : il faut un compte Cloudflare, un script tiers chargé depuis `challenges.cloudflare.com` (à déclarer sur la page Confidentialité, alors que la spec promet « aucun traceur ») et une clé dans Supabase. Pour un lien donné à quelques amis, les limites de Supabase Auth suffisent (30 emails par heure avec un SMTP personnalisé) ; Brevo plafonne à 300 emails par jour sur l'offre gratuite. À traiter avant toute diffusion publique du lien (feuille de route).
17. **Ce qui est acceptable sans le plan 5** : la page Confidentialité existe (consentement explicite à l'inscription) et ce plan la complète (GitHub Pages reçoit l'adresse IP des visiteurs, Brevo reçoit l'adresse email). L'export et la suppression du compte se font sur demande au propriétaire, comme la page le dit déjà ; ils arrivent dans l'app au plan 5. L'inscription reste ouverte avec confirmation d'email par Brevo (décision du 2026-12-09).
18. **Barre d'état iOS `default`** : avec `black-translucent`, l'heure s'écrirait en blanc sur le fond clair. Le contenu commence sous la barre d'état ; les marges `safe-area-inset-top` existantes restent valables.
19. **Point reporté du plan 3 traité** : `restoreMeal` ne restaure plus dans un cache vidé entre-temps (changement de compte) : il garde l'objet `Query` de chaque période et vérifie qu'il est toujours celui du cache. Les teintes des moments (`slotStyle.ts`) passent dans `tokens.css`.
20. **Reporté à une passe de finition (non bloquant pour la mise en ligne)** : le contraste < 3:1 des anneaux lipides / glucides en clair (palette fixée par la spec §7, valeurs toujours écrites à côté) et les points « À vérifier au test réel » / « Polissage » du plan 4.
21. **Anti-pause** : lundi et jeudi à 6 h 17 UTC, `POST /rest/v1/rpc/ping` avec l'en-tête `apikey` (clé publishable, mêmes variables GitHub ; pas d'en-tête `Authorization`, une clé `sb_publishable_` n'est pas un JWT). GitHub désactive un workflow planifié après 60 jours sans activité du dépôt : le README dit comment le réactiver.
22. **Validation locale des workflows** : `@action-validator/cli` 0.6.0 (schéma des workflows GitHub) en dépendance de développement, `npm run lint:workflows`, lancé aussi en CI. Ce qui ne peut pas se vérifier en local (permissions Pages, variables, environnement `github-pages`) est vérifié au premier push par le propriétaire.

## Structure des fichiers

```
tsconfig.json                    app (src/), types vite/client
tsconfig.node.json  (nouveau)    vite.config.ts, pwa-assets.config.ts, scripts/, types node
vite.config.ts                   base validée, variables exigées en CI, codeSplitting, VitePWA, alias de test
pwa-assets.config.ts (nouveau)   génération des icônes
index.html                       icônes, description, méta iOS
package.json                     scripts typecheck, build, check:secrets, lint:workflows, icons
public/                          icon.svg (+ PNG et favicon générés)
scripts/
  buildEnv.ts (+ test)           publicBase, checkBuildEnv
  secretScan.ts (+ test)         findSecretKinds
  check-secrets.ts               parcourt dist/, code de sortie 1 si une clé est trouvée
.github/workflows/
  ci.yml                         vérifier, construire, publier sur Pages (main)
  anti-pause.yml                 rpc/ping lundi et jeudi
src/
  main.tsx                       moveEmailLinkToRoute avant le rendu
  vite-env.d.ts                  types de virtual:pwa-register/react
  data/
    env.ts                       jwtRole exporté
    queries.ts (+ test)          networkMode 'always', restoreMeal sûr après changement de compte
    authRepo.ts (+ test)         signUp(…, redirectTo), verifyEmailLink, EmailLinkType
  ui/
    useOnline.ts (+ test)        état réseau du navigateur
    OfflineBanner.tsx (+ test)   « Hors ligne : consultation seule, saisie indisponible »
    UpdateBanner.tsx (+ test)    « Nouvelle version disponible »
  app/
    StatusBanners.tsx (+ test)   bandeaux hors ligne et mise à jour, enregistrement du service worker
    App.tsx (+ test)  routes.tsx  bandeaux, route /lien
  features/
    entry/EntryProvider.tsx (+ test)   saisie bloquée hors ligne
    auth/emailLink.ts (+ test)         moveEmailLinkToRoute, isEmailLinkType
    auth/EmailLinkPage.tsx (+ test)    écran #/lien
    auth/SignupPage.tsx  ForgotPasswordPage.tsx (+ tests)   redirection, textes
    privacy/PrivacyPage.tsx (+ test)   GitHub Pages, Brevo
    shared/slotStyle.ts                teintes des moments en tokens
  styles/tokens.css                    --slot-*
  test/network.ts  test/pwaRegister.ts (nouveaux)   état réseau simulé, module PWA factice
supabase/templates/confirmation.html  recovery.html   liens ?token_hash=…
README.md  CLAUDE.md  feuille de route  spec          mise en ligne documentée
```

Règle de dépendance inchangée : `features → data → domain`, `features → ui`, `ui → domain`. `scripts/` peut importer `src/data/env.ts` (garde-fou partagé), jamais l'inverse.

## Ce que le propriétaire fait lui-même

Claude prépare tout en local ; ces étapes demandent les comptes du propriétaire. L'ordre compte.

**A. Avant le premier push (GitHub, navigateur)**
1. **Variables du dépôt** : github.com/TheoMaraval/nutrisuivi › **Settings** › **Secrets and variables** › **Actions** › onglet **Variables** › **New repository variable**, deux fois :
   - Name `VITE_SUPABASE_URL`, Value : l'URL du projet (`https://<ref>.supabase.co`, sans chemin) ;
   - Name `VITE_SUPABASE_PUBLISHABLE_KEY`, Value : la clé `sb_publishable_…` (Supabase › Project Settings › API Keys).
   Des **variables**, pas des secrets : elles finissent dans le build public par conception. Jamais la clé `sb_secret_…`.
2. **Pages** : **Settings** › **Pages** › **Build and deployment** › **Source** : **GitHub Actions** (pas « Deploy from a branch »).

**B. Pushs (accord explicite au cas par cas, tâche 16)**
3. Accord pour `git push -u origin feat/plan-6-pwa-mise-en-ligne` : la CI tourne sur la branche, sans publier. Le propriétaire regarde l'onglet **Actions** › « CI » : le job « Vérifier et construire » doit être vert.
4. Test réel en local (tâche 16, étape 5).
5. Accord pour taguer et fusionner : d'abord le plan 4 (après son propre test réel), puis le plan 6, puis `git push origin main --tags`. **Actions** › « CI » : « Vérifier et construire » puis « Publier sur GitHub Pages » au vert ; l'URL `https://theomaraval.github.io/nutrisuivi/` s'affiche dans le second job.

**C. Après la première publication (Supabase, navigateur)**
6. **Authentication** › **URL Configuration** :
   - **Site URL** : `https://theomaraval.github.io/nutrisuivi/` (avec la barre oblique finale) ;
   - **Redirect URLs** : supprimer `http://localhost:5173/**`, ajouter exactement `https://theomaraval.github.io/nutrisuivi/` et `http://localhost:5173/`.
7. **Authentication** › **Emails** › **Templates** :
   - **Confirm signup** : coller le contenu de `supabase/templates/confirmation.html` (sujet inchangé : « Confirme ton adresse email pour NutriSuivi ») ;
   - **Reset password** : coller le contenu de `supabase/templates/recovery.html` (sujet inchangé : « Ton lien pour changer de mot de passe NutriSuivi »).
   À faire **après** la publication : les nouveaux liens mènent à l'écran `#/lien`, qui n'existe que dans la nouvelle version.
8. **Authentication** › **Rate Limits** : vérifier que la limite d'emails est à 30 par heure (valeur par défaut avec un SMTP personnalisé). Ne pas l'augmenter : Brevo gratuit plafonne à 300 emails par jour.
9. **Actions** › **Anti-pause Supabase** › **Run workflow** (branche `main`) : le job « Appeler rpc/ping » est vert et son journal se termine par `1`.

**D. Test réel en ligne** (tâche 16, étape 7), sur ordinateur puis iPhone, et diffusion du lien aux amis.

---

### Task 1: Outillage — `tsconfig` séparé, base publique et variables exigées en CI

La branche existe et ce plan y est commité (`docs(plan-6): plan détaillé de la PWA et de la mise en ligne`). Points reportés du plan 1 (`tsconfig` app / node, `VITE_BASE` avec deux barres obliques) et du plan 2 (build de CI en échec sans variables, extension `.ts` dans `vite.config.ts`).

**Files:**
- Create: `tsconfig.node.json`, `scripts/buildEnv.ts`, `scripts/buildEnv.test.ts`
- Modify: `tsconfig.json`, `package.json`, `vite.config.ts`

- [ ] **Step 1: Vérifier le point de départ**

Run: `git branch --show-current && git log --oneline -1`
Expected: `feat/plan-6-pwa-mise-en-ligne`, dernier commit `docs(plan-6): plan détaillé de la PWA et de la mise en ligne`.

- [ ] **Step 2: Écrire le test des helpers de build**

`scripts/buildEnv.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { checkBuildEnv, publicBase } from './buildEnv';

const VALID = {
  VITE_SUPABASE_URL: 'https://abcdefgh.supabase.co',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc123',
};

describe('publicBase', () => {
  it('vaut « / » sans valeur', () => {
    expect(publicBase(undefined)).toBe('/');
    expect(publicBase('')).toBe('/');
    expect(publicBase('   ')).toBe('/');
  });
  it('garde un chemin entouré de barres obliques', () => {
    expect(publicBase('/')).toBe('/');
    expect(publicBase('/nutrisuivi/')).toBe('/nutrisuivi/');
    expect(publicBase(' /nutrisuivi/ ')).toBe('/nutrisuivi/');
  });
  it.each(['nutrisuivi', '/nutrisuivi', 'nutrisuivi/', '//', '/a b/', 'https://x.fr/'])(
    'refuse %j',
    (value) => {
      expect(() => publicBase(value)).toThrow(/VITE_BASE/);
    },
  );
});

describe('checkBuildEnv', () => {
  it('laisse construire en local sans configuration Supabase', () => {
    expect(() => checkBuildEnv({}, { required: false })).not.toThrow();
  });
  it('exige les deux variables en CI', () => {
    expect(() => checkBuildEnv({}, { required: true })).toThrow(/Configuration Supabase manquante/);
    expect(() =>
      checkBuildEnv(
        { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
        { required: true },
      ),
    ).toThrow(/Configuration Supabase manquante/);
  });
  it('accepte une configuration valide en CI', () => {
    expect(() => checkBuildEnv(VALID, { required: true })).not.toThrow();
  });
  it('refuse une clé secrète même hors CI', () => {
    expect(() =>
      checkBuildEnv(
        { ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_abcdefgh' },
        { required: false },
      ),
    ).toThrow(/Clé secrète détectée/);
  });
});
```

Run: `npx vitest run scripts/buildEnv.test.ts`
Expected: FAIL (`Failed to resolve import "./buildEnv"`).

- [ ] **Step 3: Écrire `scripts/buildEnv.ts`**

```ts
import { readSupabaseEnv, type SupabaseEnvSource } from '../src/data/env.ts';

/** `/`, ou des segments simples entourés de barres obliques : `/nutrisuivi/`. */
const BASE_PATTERN = /^\/(?:[A-Za-z0-9._-]+\/)*$/;

/**
 * Chemin public du site (option `base` de Vite) : `/` en local, `/<dépôt>/` sur GitHub Pages.
 * Les deux barres obliques sont exigées : sans la dernière, les fichiers seraient cherchés à côté
 * du dossier du dépôt.
 */
export function publicBase(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return '/';
  if (!BASE_PATTERN.test(value)) {
    throw new Error('VITE_BASE doit commencer et finir par « / » (ex. /nutrisuivi/).');
  }
  return value;
}

/**
 * Garde-fou avant le build : configuration Supabase valide et sans clé secrète. En CI
 * (`required`), les deux variables sont exigées ; en local, un build sans `.env.local` reste
 * possible.
 */
export function checkBuildEnv(env: SupabaseEnvSource, { required }: { required: boolean }): void {
  const configured =
    env.VITE_SUPABASE_URL !== undefined || env.VITE_SUPABASE_PUBLISHABLE_KEY !== undefined;
  if (required || configured) readSupabaseEnv(env);
}
```

Run: `npx vitest run scripts/buildEnv.test.ts`
Expected: PASS (toutes les assertions).

- [ ] **Step 4: Séparer les `tsconfig`**

`tsconfig.json` (remplacer tout le fichier) :

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "jsx": "react-jsx",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "noEmit": true,
    "types": ["vite/client"]
  },
  "include": ["src"]
}
```

`tsconfig.node.json` (nouveau) :

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM"],
    "module": "ESNext",
    "moduleResolution": "bundler",
    "strict": true,
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "noFallthroughCasesInSwitch": true,
    "isolatedModules": true,
    "resolveJsonModule": true,
    "skipLibCheck": true,
    "noEmit": true,
    "allowImportingTsExtensions": true,
    "types": ["node"]
  },
  "include": ["vite.config.ts", "pwa-assets.config.ts", "scripts"]
}
```

`package.json`, scripts `build` et `typecheck` :

```json
    "build": "npm run typecheck && vite build",
    "typecheck": "tsc --noEmit -p tsconfig.json && tsc --noEmit -p tsconfig.node.json",
```

- [ ] **Step 5: Brancher les helpers dans `vite.config.ts`**

Remplacer le début du fichier jusqu'à `plugins: [react(), tailwindcss()],` inclus par :

```ts
/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { checkBuildEnv, publicBase } from './scripts/buildEnv.ts';

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    // Garde-fou : aucune clé secrète ni URL invalide dans dist/ ; en CI (GitHub pose CI=true),
    // les variables Supabase sont exigées.
    checkBuildEnv(loadEnv(mode, process.cwd(), 'VITE_'), { required: process.env.CI === 'true' });
  }
  return {
    base: publicBase(process.env.VITE_BASE),
    plugins: [react(), tailwindcss()],
```

Le reste (`test: { … }`) ne change pas.

- [ ] **Step 6: Vérifier**

Run: `npm run typecheck`
Expected: aucune erreur.

Run (contrôle que les types Node ne fuient plus dans `src/`) : `printf 'export const leak = process.env.X;\n' > src/leak-check.ts; npx tsc --noEmit -p tsconfig.json; rm src/leak-check.ts`
Expected: une erreur `Cannot find name 'process'` dans `src/leak-check.ts` (et le fichier est supprimé).

Run: `npx vite build 2>&1 | grep -c "configLoader" ; VITE_BASE=/nutrisuivi/ npx vite build >/dev/null && grep -o 'src="/nutrisuivi/assets/index-[^"]*\.js"' dist/index.html`
Expected: `0` (plus d'avertissement sur l'import sans extension), puis `src="/nutrisuivi/assets/index-….js"`.

Run: `VITE_BASE=/nutrisuivi npx vite build 2>&1 | grep -o "VITE_BASE doit commencer et finir par « / »"`
Expected: `VITE_BASE doit commencer et finir par « / »` (le build échoue).

- [ ] **Step 7: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build`
Expected: tout est vert.

```bash
git add tsconfig.json tsconfig.node.json package.json vite.config.ts scripts/buildEnv.ts scripts/buildEnv.test.ts
git commit -m "build: tsconfig app et node séparés, base publique validée, variables Supabase exigées en CI" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 2: Recherche de clés secrètes dans le build

Points reportés des plans 2 et 4 : le contrôle doit chercher une valeur de clé, pas la chaîne `sb_secret_` du garde-fou.

**Files:**
- Create: `scripts/secretScan.ts`, `scripts/secretScan.test.ts`, `scripts/check-secrets.ts`
- Modify: `src/data/env.ts` (export de `jwtRole`), `package.json`

- [ ] **Step 1: Écrire le test**

`scripts/secretScan.test.ts` :

```ts
import { describe, expect, it } from 'vitest';
import { findSecretKinds } from './secretScan';

function jwt(payload: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.c2lnbmF0dXJl`;
}

describe('findSecretKinds', () => {
  it('ignore le garde-fou du front (la chaîne seule, sans valeur)', () => {
    expect(findSecretKinds('if(e.startsWith("sb_secret_"))throw new Error("Clé")')).toEqual([]);
    expect(findSecretKinds("key.startsWith('sb_secret_')")).toEqual([]);
  });
  it('trouve une valeur de clé secrète au nouveau format', () => {
    expect(findSecretKinds('const k="sb_secret_AbCdEf12345678";')).toEqual(['clé sb_secret_']);
  });
  it('trouve un JWT service_role, pas un JWT anon', () => {
    expect(findSecretKinds(`a="${jwt({ role: 'anon' })}"`)).toEqual([]);
    expect(findSecretKinds(`a="${jwt({ role: 'service_role' })}"`)).toEqual(['JWT service_role']);
  });
  it('signale chaque type une seule fois', () => {
    const text = `sb_secret_AbCdEf12345678 sb_secret_ZyXwVu98765432 ${jwt({ role: 'service_role' })} ${jwt({ role: 'service_role' })}`;
    expect(findSecretKinds(text)).toEqual(['clé sb_secret_', 'JWT service_role']);
  });
  it('ignore une clé publishable', () => {
    expect(findSecretKinds('"sb_publishable_AbCdEf12345678"')).toEqual([]);
  });
});
```

Run: `npx vitest run scripts/secretScan.test.ts`
Expected: FAIL (`Failed to resolve import "./secretScan"`).

- [ ] **Step 2: Exporter `jwtRole` et écrire `secretScan.ts`**

`src/data/env.ts` : remplacer `function jwtRole(key: string): string | null {` par `export function jwtRole(key: string): string | null {` (rien d'autre ne change).

`scripts/secretScan.ts` :

```ts
import { jwtRole } from '../src/data/env.ts';

export type SecretKind = 'clé sb_secret_' | 'JWT service_role';

/** Une valeur de clé : le préfixe suivi d'au moins 8 caractères (le garde-fou n'a que le préfixe). */
const SB_SECRET_VALUE = /sb_secret_[A-Za-z0-9_-]{8,}/;
const JWT = /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;

/** Types de clés secrètes Supabase présents dans `text`, sans jamais renvoyer leur valeur. */
export function findSecretKinds(text: string): SecretKind[] {
  const kinds: SecretKind[] = [];
  if (SB_SECRET_VALUE.test(text)) kinds.push('clé sb_secret_');
  for (const [token] of text.matchAll(JWT)) {
    if (jwtRole(token) === 'service_role') {
      kinds.push('JWT service_role');
      break;
    }
  }
  return kinds;
}
```

Run: `npx vitest run scripts/secretScan.test.ts src/data/env.test.ts`
Expected: PASS.

- [ ] **Step 3: Écrire le script `check-secrets.ts`**

`scripts/check-secrets.ts` :

```ts
/**
 * Cherche une clé secrète Supabase dans un dossier de build (dist/ par défaut) : valeur
 * `sb_secret_…` ou JWT `service_role`. N'affiche jamais la valeur, seulement le fichier et le type.
 * Usage : npm run check:secrets
 */
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { findSecretKinds } from './secretScan.ts';

const root = process.argv[2] ?? 'dist';
if (!statSync(root, { throwIfNoEntry: false })?.isDirectory()) {
  console.error(`Dossier introuvable : ${root}. Lance d’abord npm run build.`);
  process.exit(1);
}

const TEXT_FILE = /\.(?:html|js|mjs|css|json|webmanifest|txt|map|svg)$/;
let found = 0;
for (const name of readdirSync(root, { recursive: true, encoding: 'utf8' })) {
  const file = join(root, name);
  if (!TEXT_FILE.test(file) || !statSync(file).isFile()) continue;
  for (const kind of findSecretKinds(readFileSync(file, 'utf8'))) {
    console.error(`Clé secrète possible (${kind}) dans ${file}`);
    found += 1;
  }
}
if (found > 0) process.exit(1);
console.log(`Aucune clé secrète dans ${root}/.`);
```

`package.json`, ajouter dans `scripts` (après `verify:rls`) :

```json
    "check:secrets": "tsx scripts/check-secrets.ts dist"
```

- [ ] **Step 4: Vérifier le script dans les deux sens**

Run: `npm run build && npm run check:secrets`
Expected: `Aucune clé secrète dans dist/.` (code de sortie 0, malgré la chaîne `sb_secret_` du garde-fou présente dans le bundle).

Run (faux positif volontaire, valeur inventée) : `d=$(mktemp -d) && printf 'const k="sb_secret_%s";\n' AbCdEf12345678 > "$d/a.js" && npx tsx scripts/check-secrets.ts "$d"; echo "code $?"; rm -rf "$d"`
Expected: `Clé secrète possible (clé sb_secret_) dans …/a.js` puis `code 1`.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add scripts/secretScan.ts scripts/secretScan.test.ts scripts/check-secrets.ts src/data/env.ts package.json
git commit -m "build(secrets): recherche de valeurs de clés secrètes dans dist (check:secrets)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 3: Découpage du bundle par vendeurs

Points reportés des plans 2 et 3 : bundle unique d'environ 778 kB (avertissement de Vite au-delà de 500 kB).

**Files:**
- Modify: `vite.config.ts`

- [ ] **Step 1: Mesurer l'état de départ**

Run: `npx vite build 2>&1 | grep -E "assets/index-.*\.js|larger than 500"`
Expected: une ligne `dist/assets/index-….js  ~778 kB` et l'avertissement `Some chunks are larger than 500 kB`.

- [ ] **Step 2: Ajouter les groupes `codeSplitting`**

Dans `vite.config.ts`, après `plugins: [react(), tailwindcss()],`, ajouter :

```ts
    build: {
      rolldownOptions: {
        output: {
          // Vendeurs à part : chunks sous 500 kB, et empreintes stables d'une publication à
          // l'autre (le navigateur et le service worker ne retéléchargent que le code de l'app).
          codeSplitting: {
            groups: [
              {
                name: 'react',
                test: /node_modules[\\/](react|react-dom|scheduler|react-router)[\\/]/,
                priority: 30,
              },
              { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
              { name: 'vendor', test: /node_modules[\\/]/, priority: 10 },
            ],
          },
        },
      },
    },
```

- [ ] **Step 3: Vérifier**

Run: `npx vite build 2>&1 | grep -E "\.js |larger than 500"`
Expected: quatre fichiers JS (`react-…`, `supabase-…`, `vendor-…`, `index-…`), chacun sous 500 kB, et **aucune** ligne `larger than 500`. Si `vendor-…` dépasse encore 500 kB, ajouter avant lui le groupe `{ name: 'forms', test: /node_modules[\\/](zod|react-hook-form|@hookform)[\\/]/, priority: 15 }` et relancer.

Run: `npx vite preview --port 4173 --strictPort` (dans un second terminal), ouvrir http://localhost:4173, puis arrêter le serveur.
Expected: la page de connexion s'affiche, console sans erreur de chargement de module.

- [ ] **Step 4: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add vite.config.ts
git commit -m "build: découpage du bundle en chunks React, Supabase et vendeurs" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 4: Icônes de l'app et en-tête HTML

**Files:**
- Create: `public/icon.svg`, `pwa-assets.config.ts`, fichiers générés dans `public/`
- Modify: `package.json`, `package-lock.json`, `index.html`

- [ ] **Step 1: Installer le générateur**

Run: `npm install -D @vite-pwa/assets-generator@2.0.0`
Expected: installation sans erreur (sharp arrive avec ses binaires précompilés `@img/*`).

Run: `grep -c '"node_modules/@img/sharp-linux-x64"' package-lock.json`
Expected: `1` (le binaire Linux est dans le verrou : `npm ci` passera en CI).

- [ ] **Step 2: Dessiner `public/icon.svg`**

```svg
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">
  <rect width="512" height="512" fill="#0b1b17"/>
  <g fill="none" stroke-linecap="round" stroke-width="34" transform="rotate(-90 256 256)">
    <circle cx="256" cy="256" r="158" stroke="#ff3d6e" stroke-opacity="0.22"/>
    <circle cx="256" cy="256" r="158" stroke="#ff3d6e" stroke-dasharray="745 993"/>
    <circle cx="256" cy="256" r="114" stroke="#a78bfa" stroke-opacity="0.22"/>
    <circle cx="256" cy="256" r="114" stroke="#a78bfa" stroke-dasharray="430 717"/>
    <circle cx="256" cy="256" r="70" stroke="#34d399" stroke-opacity="0.22"/>
    <circle cx="256" cy="256" r="70" stroke="#34d399" stroke-dasharray="374 440"/>
  </g>
</svg>
```

Anneaux à 75 %, 60 % et 85 % ; le bord extérieur (rayon 175) reste dans la zone sûre d'une icône masquable (cercle de rayon 204,8 = 40 % de 512).

- [ ] **Step 3: Configurer et lancer la génération**

`pwa-assets.config.ts` :

```ts
import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Icônes générées une fois depuis public/icon.svg et commitées (`npm run icons` pour les refaire).
// Le dessin occupe déjà la zone sûre des icônes masquables : aucune marge ajoutée.
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: {
    ...minimal2023Preset,
    transparent: { ...minimal2023Preset.transparent, padding: 0 },
    maskable: {
      ...minimal2023Preset.maskable,
      padding: 0,
      resizeOptions: { background: '#0b1b17' },
    },
    apple: { ...minimal2023Preset.apple, padding: 0, resizeOptions: { background: '#0b1b17' } },
  },
  images: ['public/icon.svg'],
});
```

`package.json`, ajouter dans `scripts` :

```json
    "icons": "pwa-assets-generator"
```

Run: `npm run icons && ls public`
Expected: `apple-touch-icon-180x180.png  favicon.ico  icon.svg  maskable-icon-512x512.png  pwa-192x192.png  pwa-512x512.png  pwa-64x64.png`. Si le générateur produit d'autres noms, garder les siens et les reporter tels quels dans `index.html` (étape 4) et dans le manifest (tâche 5).

Ouvrir `public/pwa-512x512.png` et `public/apple-touch-icon-180x180.png` (outil de lecture d'images) : fond encre plein jusqu'aux bords, trois anneaux centrés, aucun bord blanc.

Run: `npm run typecheck`
Expected: vert (`pwa-assets.config.ts` est couvert par `tsconfig.node.json`).

- [ ] **Step 4: En-tête de `index.html`**

Remplacer le `<head>` par :

```html
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta
      name="description"
      content="Suis tes apports du jour face à tes objectifs : calories, protéines, lipides, glucides."
    />
    <meta name="theme-color" content="#F3F7F5" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#05080F" media="(prefers-color-scheme: dark)" />
    <link rel="icon" href="/favicon.ico" sizes="48x48" />
    <link rel="icon" href="/icon.svg" sizes="any" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/apple-touch-icon-180x180.png" />
    <meta name="mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-capable" content="yes" />
    <meta name="apple-mobile-web-app-title" content="NutriSuivi" />
    <meta name="apple-mobile-web-app-status-bar-style" content="default" />
    <title>NutriSuivi</title>
  </head>
```

Run: `VITE_BASE=/nutrisuivi/ npx vite build >/dev/null && grep -oE 'href="/nutrisuivi/(favicon\.ico|icon\.svg|apple-touch-icon-180x180\.png)"' dist/index.html && ls dist | grep -E "png|ico|svg"`
Expected: les trois `href` préfixés par `/nutrisuivi/` (Vite réécrit les fichiers de `public/`), et les sept fichiers d'icônes copiés dans `dist/`.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add public pwa-assets.config.ts index.html package.json package-lock.json
git commit -m "feat(pwa): icônes de l'app, favicon et méta iOS" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 5: PWA — manifest, précache et service worker

**Files:**
- Create: `src/test/pwaRegister.ts`
- Modify: `package.json`, `package-lock.json`, `vite.config.ts`, `src/vite-env.d.ts`

- [ ] **Step 1: Installer le plugin**

Run: `npm install -D vite-plugin-pwa@2.0.0`
Expected: installation sans avertissement de peer dependency (`vite@8` accepté) ; `workbox-window` et `workbox-build` 7.4.x installés avec lui.

Run: `npm ls vite-plugin-pwa workbox-window`
Expected: `vite-plugin-pwa@2.0.0` et `workbox-window@7.4.1`, sans `invalid` ni `UNMET`.

- [ ] **Step 2: Configurer `VitePWA` dans `vite.config.ts`**

Imports, après `import tailwindcss from '@tailwindcss/vite';` :

```ts
import { fileURLToPath } from 'node:url';
import { VitePWA } from 'vite-plugin-pwa';
```

Remplacer `plugins: [react(), tailwindcss()],` par :

```ts
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Mise à jour proposée par StatusBanners (« Nouvelle version disponible »), jamais imposée
        // pendant une saisie. Enregistrement fait par virtual:pwa-register/react, pas de script injecté.
        registerType: 'prompt',
        injectRegister: false,
        manifest: {
          name: 'NutriSuivi',
          short_name: 'NutriSuivi',
          description:
            'Suis tes apports du jour face à tes objectifs : calories, protéines, lipides, glucides.',
          lang: 'fr',
          dir: 'ltr',
          display: 'standalone',
          orientation: 'portrait',
          background_color: '#F3F7F5',
          theme_color: '#F3F7F5',
          icons: [
            { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
            { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
            { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png' },
            {
              src: 'maskable-icon-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
        workbox: {
          // Interface seulement : aucune règle runtimeCaching, les réponses de Supabase (données
          // de santé) ne passent jamais par le cache du service worker. Polices : sous-ensemble
          // latin seul, le seul que le texte français utilise.
          globPatterns: ['**/*.{js,css,html,svg,png,ico}', '**/*-latin-wght-normal-*.woff2'],
          navigateFallback: 'index.html',
          cleanupOutdatedCaches: true,
        },
      }),
    ],
```

Dans `test: { … }`, ajouter après `setupFiles: ['./src/test/setup.ts'],` :

```ts
      // Aucun service worker dans jsdom : le module virtuel du plugin est remplacé par un module inerte.
      alias: {
        'virtual:pwa-register/react': fileURLToPath(
          new URL('./src/test/pwaRegister.ts', import.meta.url),
        ),
      },
```

- [ ] **Step 3: Types et module de test**

`src/vite-env.d.ts`, ajouter en deuxième ligne :

```ts
/// <reference types="vite-plugin-pwa/react" />
```

`src/test/pwaRegister.ts` :

```ts
import { useState } from 'react';

/** Remplace `virtual:pwa-register/react` dans Vitest : aucune mise à jour à proposer. */
export function useRegisterSW() {
  const needRefresh = useState(false);
  const offlineReady = useState(false);
  return { needRefresh, offlineReady, updateServiceWorker: async () => {} };
}
```

- [ ] **Step 4: Vérifier le build PWA**

Run: `VITE_BASE=/nutrisuivi/ npm run build && ls dist && cat dist/manifest.webmanifest`
Expected: `dist/sw.js`, `dist/workbox-….js` et `dist/manifest.webmanifest` présents ; le manifest contient `"start_url":"/nutrisuivi/"`, `"scope":"/nutrisuivi/"`, `"display":"standalone"`, `"lang":"fr"` et les quatre icônes.

Run: `grep -o 'rel="manifest" href="[^"]*"' dist/index.html`
Expected: `rel="manifest" href="/nutrisuivi/manifest.webmanifest"`.

Run: `grep -o 'manrope-latin-wght-normal' dist/sw.js | head -1; grep -c 'latin-ext\|cyrillic\|greek\|vietnamese' dist/sw.js; grep -c 'supabase\.co' dist/sw.js`
Expected: `manrope-latin-wght-normal`, puis `0`, puis `0` (polices latines seules ; aucune URL Supabase dans le service worker).

Run: `npm run check:secrets`
Expected: `Aucune clé secrète dans dist/.`

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add vite.config.ts src/vite-env.d.ts src/test/pwaRegister.ts package.json package-lock.json
git commit -m "feat(pwa): manifest, précache de l'interface et service worker (vite-plugin-pwa)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 6: Interface — état réseau, bandeau hors ligne et bandeau de mise à jour

**Files:**
- Create: `src/test/network.ts`, `src/ui/useOnline.ts`, `src/ui/useOnline.test.ts`, `src/ui/OfflineBanner.tsx`, `src/ui/OfflineBanner.test.tsx`, `src/ui/UpdateBanner.tsx`, `src/ui/UpdateBanner.test.tsx`

- [ ] **Step 1: Helper de test pour l'état réseau**

`src/test/network.ts` :

```ts
/** Simule l'état réseau vu par le navigateur (jsdom se dit toujours en ligne). */
export function setOnline(online: boolean): void {
  Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => online });
}

export function goOffline(): void {
  setOnline(false);
  window.dispatchEvent(new Event('offline'));
}

export function goOnline(): void {
  setOnline(true);
  window.dispatchEvent(new Event('online'));
}

/** Rend la main au `navigator.onLine` de jsdom (à appeler dans `afterEach`). */
export function resetOnline(): void {
  Reflect.deleteProperty(navigator, 'onLine');
}
```

- [ ] **Step 2: Écrire les tests**

`src/ui/useOnline.test.ts` :

```ts
import { act, renderHook } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { goOffline, goOnline, resetOnline, setOnline } from '../test/network';
import { useOnline } from './useOnline';

afterEach(resetOnline);

describe('useOnline', () => {
  it('lit navigator.onLine au montage', () => {
    setOnline(false);
    expect(renderHook(() => useOnline()).result.current).toBe(false);
  });
  it('suit les événements offline et online du navigateur', () => {
    const { result } = renderHook(() => useOnline());
    expect(result.current).toBe(true);
    act(() => goOffline());
    expect(result.current).toBe(false);
    act(() => goOnline());
    expect(result.current).toBe(true);
  });
});
```

`src/ui/OfflineBanner.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { OFFLINE_MESSAGE, OfflineBanner } from './OfflineBanner';

describe('OfflineBanner', () => {
  it('dit en texte que la saisie est indisponible ; l’icône est décorative', () => {
    const { container } = render(<OfflineBanner />);
    expect(OFFLINE_MESSAGE).toBe('Hors ligne : consultation seule, saisie indisponible');
    expect(screen.getByText(OFFLINE_MESSAGE)).toBeInTheDocument();
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden');
  });
});
```

`src/ui/UpdateBanner.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { UpdateBanner } from './UpdateBanner';

describe('UpdateBanner', () => {
  it('propose de mettre à jour ou de remettre à plus tard', async () => {
    const onUpdate = vi.fn();
    const onDismiss = vi.fn();
    render(<UpdateBanner onUpdate={onUpdate} onDismiss={onDismiss} />);
    expect(screen.getByText('Nouvelle version disponible.')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }));
    expect(onUpdate).toHaveBeenCalledOnce();
    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
    expect(onDismiss).toHaveBeenCalledOnce();
  });
});
```

Run: `npx vitest run src/ui/useOnline.test.ts src/ui/OfflineBanner.test.tsx src/ui/UpdateBanner.test.tsx`
Expected: FAIL (modules introuvables).

- [ ] **Step 3: Écrire les composants**

`src/ui/useOnline.ts` :

```ts
import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void): () => void {
  window.addEventListener('online', onChange);
  window.addEventListener('offline', onChange);
  return () => {
    window.removeEventListener('online', onChange);
    window.removeEventListener('offline', onChange);
  };
}

/**
 * Le navigateur a-t-il un réseau ? `false` est fiable (aucune connexion) ; `true` ne garantit pas
 * que Supabase réponde : les échecs de requête restent gérés à part (toasts, LoadError).
 */
export function useOnline(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => navigator.onLine,
    () => true,
  );
}
```

`src/ui/OfflineBanner.tsx` :

```tsx
import { WifiOff } from 'lucide-react';

export const OFFLINE_MESSAGE = 'Hors ligne : consultation seule, saisie indisponible';

/** Bandeau hors ligne (spec §9). Le texte porte le sens, l'icône est décorative. */
export function OfflineBanner() {
  return (
    <p className="mx-auto flex max-w-md items-center justify-center gap-2 rounded-control bg-status-mid-bg px-4 py-2 text-sm font-semibold text-status-mid-ink">
      <WifiOff aria-hidden className="size-4 shrink-0" />
      <span>{OFFLINE_MESSAGE}</span>
    </p>
  );
}
```

`src/ui/UpdateBanner.tsx` :

```tsx
import { RefreshCw } from 'lucide-react';

interface UpdateBannerProps {
  onUpdate: () => void;
  onDismiss: () => void;
}

const ACTION =
  'min-h-11 shrink-0 cursor-pointer rounded-[10px] px-3 font-bold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to';

/** Une nouvelle version de l'app est prête : la charger maintenant ou plus tard. */
export function UpdateBanner({ onUpdate, onDismiss }: UpdateBannerProps) {
  return (
    <div className="mx-auto flex max-w-md items-center gap-2 rounded-control bg-card px-4 py-1.5 text-sm font-semibold shadow-card ring-1 ring-line">
      <RefreshCw aria-hidden className="size-4 shrink-0 text-brand-to" />
      <span className="flex-1">Nouvelle version disponible.</span>
      <button type="button" onClick={onDismiss} className={`${ACTION} text-mut hover:text-ink`}>
        Plus tard
      </button>
      <button
        type="button"
        onClick={onUpdate}
        className={`${ACTION} bg-linear-to-br from-cta-from to-cta-to text-on-cta`}
      >
        Mettre à jour
      </button>
    </div>
  );
}
```

Run: `npx vitest run src/ui/useOnline.test.ts src/ui/OfflineBanner.test.tsx src/ui/UpdateBanner.test.tsx`
Expected: PASS.

- [ ] **Step 4: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add src/test/network.ts src/ui/useOnline.ts src/ui/useOnline.test.ts src/ui/OfflineBanner.tsx src/ui/OfflineBanner.test.tsx src/ui/UpdateBanner.tsx src/ui/UpdateBanner.test.tsx
git commit -m "feat(ui): état réseau, bandeau hors ligne et bandeau de mise à jour" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 7: App — bandeaux globaux et enregistrement du service worker

**Files:**
- Create: `src/app/StatusBanners.tsx`, `src/app/StatusBanners.test.tsx`
- Modify: `src/app/App.tsx`

- [ ] **Step 1: Écrire le test**

`src/app/StatusBanners.test.tsx` :

```tsx
import { act, render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { goOffline, goOnline, resetOnline } from '../test/network';
import { OFFLINE_MESSAGE } from '../ui/OfflineBanner';
import { StatusBanners } from './StatusBanners';

const sw = vi.hoisted(() => ({
  needRefresh: false,
  setNeedRefresh: vi.fn(),
  updateServiceWorker: vi.fn(),
  options: {} as { onRegisterError?: (error: unknown) => void },
}));
vi.mock('virtual:pwa-register/react', () => ({
  useRegisterSW: (options: typeof sw.options) => {
    sw.options = options;
    return {
      needRefresh: [sw.needRefresh, sw.setNeedRefresh],
      offlineReady: [false, vi.fn()],
      updateServiceWorker: sw.updateServiceWorker,
    };
  },
}));

// Le spy reste une variable : la règle `no-console` interdit d'écrire `console.error` hors de logError.
const consoleError = vi.fn();

beforeEach(() => {
  sw.needRefresh = false;
  sw.setNeedRefresh.mockReset();
  sw.updateServiceWorker.mockReset().mockResolvedValue(undefined);
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => {
  resetOnline();
  vi.restoreAllMocks();
});

describe('StatusBanners', () => {
  it('ne montre rien en ligne et à jour', () => {
    render(<StatusBanners />);
    expect(screen.queryByText(OFFLINE_MESSAGE)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Mettre à jour' })).toBeNull();
  });
  it('affiche le bandeau hors ligne puis le retire au retour du réseau', () => {
    render(<StatusBanners />);
    act(() => goOffline());
    expect(screen.getByText(OFFLINE_MESSAGE)).toBeInTheDocument();
    act(() => goOnline());
    expect(screen.queryByText(OFFLINE_MESSAGE)).toBeNull();
  });
  it('active la nouvelle version au clic sur « Mettre à jour »', async () => {
    sw.needRefresh = true;
    render(<StatusBanners />);
    await userEvent.click(screen.getByRole('button', { name: 'Mettre à jour' }));
    expect(sw.updateServiceWorker).toHaveBeenCalledWith(true);
  });
  it('« Plus tard » masque la proposition', async () => {
    sw.needRefresh = true;
    render(<StatusBanners />);
    await userEvent.click(screen.getByRole('button', { name: 'Plus tard' }));
    expect(sw.setNeedRefresh).toHaveBeenCalledWith(false);
  });
  it('journalise un échec d’enregistrement du service worker', () => {
    render(<StatusBanners />);
    sw.options.onRegisterError?.(new Error('sw'));
    expect(consoleError).toHaveBeenCalledWith('[NutriSuivi] Service worker', expect.any(Error));
  });
});
```

Run: `npx vitest run src/app/StatusBanners.test.tsx`
Expected: FAIL (`Failed to resolve import "./StatusBanners"`).

- [ ] **Step 2: Écrire `StatusBanners.tsx`**

```tsx
import { useRegisterSW } from 'virtual:pwa-register/react';
import { logError } from '../ui/logError';
import { OfflineBanner } from '../ui/OfflineBanner';
import { UpdateBanner } from '../ui/UpdateBanner';
import { useOnline } from '../ui/useOnline';

/**
 * Bandeaux en haut de toutes les pages, écran de chargement compris : hors ligne (spec §9) et
 * nouvelle version disponible. La zone `aria-live` reste montée pour que l'apparition d'un bandeau
 * soit annoncée ; sans rôle `status`, elle ne se confond pas avec le toast.
 */
export function StatusBanners() {
  const online = useOnline();
  const {
    needRefresh: [needRefresh, setNeedRefresh],
    updateServiceWorker,
  } = useRegisterSW({ onRegisterError: (error) => logError(error, 'Service worker') });
  const visible = !online || needRefresh;

  return (
    <div
      aria-live="polite"
      className={
        visible
          ? 'sticky top-0 z-40 flex flex-col gap-2 bg-bg px-4 pb-2 pt-[max(env(safe-area-inset-top),0.5rem)]'
          : undefined
      }
    >
      {!online && <OfflineBanner />}
      {needRefresh && (
        <UpdateBanner
          onUpdate={() => void updateServiceWorker(true)}
          onDismiss={() => setNeedRefresh(false)}
        />
      )}
    </div>
  );
}
```

- [ ] **Step 3: Monter les bandeaux dans `App.tsx`**

Ajouter l'import `import { StatusBanners } from './StatusBanners';` et placer le composant en tête du `ToastProvider` :

```tsx
      <ToastProvider>
        <StatusBanners />
        <AuthProvider initialLinkError={linkError}>
```

Run: `npx vitest run src/app`
Expected: PASS (les tests d'`App` utilisent le module PWA inerte de `src/test/pwaRegister.ts`).

- [ ] **Step 4: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add src/app/StatusBanners.tsx src/app/StatusBanners.test.tsx src/app/App.tsx
git commit -m "feat(app): bandeaux hors ligne et nouvelle version sur toutes les pages" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 8: Données — mutations hors ligne et restauration après changement de compte

Points reportés du plan 3 : mutations en pause hors ligne (repas optimiste sans toast, perdu à la fermeture) ; `restoreMeal` peut réinsérer un repas de A dans le cache de B.

**Files:**
- Modify: `src/data/queries.ts`, `src/data/queries.test.tsx`

- [ ] **Step 1: Écrire les tests**

`src/data/queries.test.tsx` : ajouter `onlineManager` à l'import de `@tanstack/react-query` et `afterEach` à l'import de `vitest` :

```tsx
import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
```

Ajouter à la fin du fichier :

```tsx
describe('hors ligne', () => {
  afterEach(() => onlineManager.setOnline(true));

  it('un enregistrement échoue tout de suite au lieu d’attendre le réseau', async () => {
    onlineManager.setOnline(false);
    repos.meals.save.mockRejectedValue(new Error('Failed to fetch'));
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, []);
    const { result } = renderHook(() => useSaveMeal({ onError }), { wrapper });
    act(() => result.current.mutate(BREAKFAST_INPUT));
    await waitFor(() => expect(onError).toHaveBeenCalledWith(expect.any(Error)));
    expect(repos.meals.save).toHaveBeenCalledWith(BREAKFAST_INPUT);
    expect(client.getQueryData(WEEK)).toEqual([]);
  });
});

describe('changement de compte pendant une mutation', () => {
  it('une suppression qui échoue après la bascule n’écrit pas dans le cache du nouveau compte', async () => {
    const remove = deferred<void>();
    repos.meals.remove.mockReturnValue(remove.promise);
    const onError = vi.fn();
    const { client, wrapper } = wrapperFor();
    client.setQueryData(WEEK, [BREAKFAST]);
    const { result } = renderHook(() => useDeleteMeal({ onError }), { wrapper });
    act(() => result.current.mutate(BREAKFAST));
    await waitFor(() => expect(client.getQueryData(WEEK)).toEqual([]));
    // AuthProvider vide le cache au changement d'utilisateur, puis l'écran relit la semaine de B.
    client.clear();
    client.setQueryData(WEEK, []);
    await act(async () => remove.reject(new Error('réseau')));
    await waitFor(() => expect(onError).toHaveBeenCalled());
    expect(client.getQueryData(WEEK)).toEqual([]);
  });
});
```

Run: `npx vitest run src/data/queries.test.tsx`
Expected: FAIL sur les deux nouveaux tests : le premier attend `onError` en vain (mutation en pause, `save` jamais appelé) ; le second trouve `[BREAKFAST]` au lieu de `[]`.

- [ ] **Step 2: `networkMode: 'always'` pour les mutations**

Dans `createQueryClient` :

```ts
export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: { staleTime: 30_000, retry: 1, refetchOnWindowFocus: false },
      // Hors ligne, une mutation échoue tout de suite (cache restauré, toast) au lieu de se mettre
      // en pause : un repas en attente serait perdu à la fermeture de l'app (spec §9).
      mutations: { retry: 0, networkMode: 'always' },
    },
  });
}
```

- [ ] **Step 3: Restaurer seulement dans la même entrée de cache**

Import : remplacer `type QueryKey,` par `type Query,` dans l'import de `@tanstack/react-query` (`QueryKey` n'est plus utilisé).

Remplacer `MealRollback`, `patchCachedMeals` et `restoreMeal` par :

```ts
/**
 * Par période en cache : la requête (`Query`) modifiée, la version du repas avant la mutation
 * (`undefined` : il n'y était pas) et sa présence juste après la mise à jour optimiste.
 */
type MealRollback = Array<[query: Query<Meal[]>, previous: Meal | undefined, presentAfter: boolean]>;

/** Applique `update` à chaque période de repas en cache ; note de quoi annuler pour le repas `id`. */
function patchCachedMeals(
  queryClient: QueryClient,
  id: string,
  update: (meals: Meal[], from: IsoDate, to: IsoDate) => Meal[],
): MealRollback {
  const cache = queryClient.getQueryCache();
  const rollback: MealRollback = [];
  for (const [key, meals] of queryClient.getQueriesData<Meal[]>({ queryKey: queryKeys.meals })) {
    const [, from, to] = key;
    if (!meals || typeof from !== 'string' || typeof to !== 'string') continue;
    const updated = update(meals, from, to);
    queryClient.setQueryData<Meal[]>(key, updated);
    const query = cache.find<Meal[]>({ queryKey: key, exact: true });
    if (query) {
      rollback.push([
        query,
        meals.find((meal) => meal.id === id),
        updated.some((meal) => meal.id === id),
      ]);
    }
  }
  return rollback;
}

/**
 * Annule la mutation du seul repas `id` dans le cache actuel, sans toucher aux mises à jour
 * optimistes des autres mutations. Si une mutation suivante a déjà ajouté ou retiré ce repas
 * dans une période, cette période est laissée telle quelle. Si le cache a été vidé entre-temps
 * (changement de compte), la période appartient peut-être à un autre compte : on n'y touche pas.
 */
function restoreMeal(queryClient: QueryClient, id: string, rollback: MealRollback): void {
  const cache = queryClient.getQueryCache();
  for (const [query, previous, presentAfter] of rollback) {
    if (cache.get(query.queryHash) !== query) continue;
    queryClient.setQueryData<Meal[]>(query.queryKey, (meals) => {
      if (!meals) return meals;
      const present = meals.some((meal) => meal.id === id);
      if (present !== presentAfter) return meals;
      if (present) {
        return previous
          ? meals.map((meal) => (meal.id === id ? previous : meal))
          : meals.filter((meal) => meal.id !== id);
      }
      return previous ? [...meals, previous] : meals;
    });
  }
}
```

Run: `npx vitest run src/data/queries.test.tsx`
Expected: PASS, y compris tous les tests existants de restauration (« l’échec d’un enregistrement ne retire que son repas », « remet un repas déplacé… », etc.).

- [ ] **Step 4: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add src/data/queries.ts src/data/queries.test.tsx
git commit -m "fix(data): mutations en échec immédiat hors ligne, restauration limitée au cache du même compte" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 9: Saisie hors ligne — boutons visibles qui expliquent

Spec §9 : « les boutons d'ajout restent visibles mais expliquent pourquoi ils ne fonctionnent pas ».

**Files:**
- Modify: `src/features/entry/EntryProvider.tsx`, `src/features/entry/EntryProvider.test.tsx`

- [ ] **Step 1: Écrire les tests**

`src/features/entry/EntryProvider.test.tsx` :
- imports : `act` en plus dans `@testing-library/react` ; `OFFLINE_ENTRY` en plus dans l'import de `./EntryProvider` ; et `import { goOffline, goOnline, resetOnline, setOnline } from '../../test/network';` ;
- remplacer `addRestaurant` par la version suivante (paramètre `beforeSubmit` en plus) :

```tsx
async function addRestaurant({
  favorite = false,
  beforeSubmit,
}: { favorite?: boolean; beforeSubmit?: () => void } = {}) {
  await userEvent.click(screen.getByText('ajouter'));
  const sheet = await screen.findByRole('dialog', { name: 'Ajouter' });
  await userEvent.click(within(sheet).getByRole('tab', { name: 'Saisie rapide' }));
  await userEvent.type(within(sheet).getByRole('textbox', { name: 'Nom' }), 'Restaurant');
  await userEvent.type(within(sheet).getByRole('textbox', { name: 'Énergie (kcal)' }), '850');
  await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au repas' }));
  if (favorite) {
    await userEvent.click(
      within(sheet).getByRole('checkbox', { name: 'Enregistrer comme favori' }),
    );
  }
  if (beforeSubmit) act(beforeSubmit);
  await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
}
```

- remplacer `afterEach(() => vi.restoreAllMocks());` par :

```tsx
afterEach(() => {
  resetOnline();
  vi.restoreAllMocks();
});
```

- ajouter à la fin du fichier :

```tsx
describe('EntryProvider hors ligne', () => {
  it('« ajouter » explique que la saisie est indisponible au lieu d’ouvrir le panneau', async () => {
    setOnline(false);
    setup();
    await userEvent.click(screen.getByText('ajouter'));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(screen.getByText(OFFLINE_ENTRY)).toBeInTheDocument();
  });
  it('ne supprime rien hors ligne et l’explique', async () => {
    setOnline(false);
    setup();
    await userEvent.click(screen.getByText('supprimer'));
    expect(repos.remove).not.toHaveBeenCalled();
    expect(screen.getByText(OFFLINE_ENTRY)).toBeInTheDocument();
  });
  it('garde le panneau et la saisie si le réseau tombe avant l’enregistrement', async () => {
    setup();
    await addRestaurant({ beforeSubmit: goOffline });
    expect(repos.save).not.toHaveBeenCalled();
    expect(screen.getByText(OFFLINE_ENTRY)).toBeInTheDocument();
    // Le réseau revient : la même saisie s'enregistre sans rien retaper.
    const sheet = screen.getByRole('dialog', { name: 'Ajouter' });
    act(goOnline);
    await userEvent.click(within(sheet).getByRole('button', { name: 'Ajouter au petit-déjeuner' }));
    await waitFor(() => expect(repos.save).toHaveBeenCalledOnce());
    expect(repos.save).toHaveBeenCalledWith(
      expect.objectContaining({
        items: [expect.objectContaining({ values: expect.objectContaining({ kcal: 850 }) })],
      }),
    );
  });
});
```

Run: `npx vitest run src/features/entry/EntryProvider.test.tsx`
Expected: FAIL (`OFFLINE_ENTRY` n'est pas exporté ; une fois exporté, le panneau s'ouvre et `save` / `remove` sont appelés).

- [ ] **Step 2: Bloquer la saisie hors ligne**

`src/features/entry/EntryProvider.tsx` :
- import : `import { useOnline } from '../../ui/useOnline';` ;
- après `FAVORITE_FAILED` :

```ts
export const OFFLINE_ENTRY = 'Hors ligne : la saisie reviendra avec le réseau.';
```

- dans `EntryProvider`, après `const [request, setRequest] = …` :

```ts
  const online = useOnline();
  const offlineNotice = useCallback(() => toast({ message: OFFLINE_ENTRY }), [toast]);
```

- `submit` commence par le contrôle (le panneau reste ouvert, la saisie est gardée) :

```ts
  function submit({ meal, favorite }: EntrySubmission) {
    if (!online) {
      offlineNotice();
      return;
    }
    close();
```

- `deleteMeal` : ajouter en tête du callback, et `online, offlineNotice` aux dépendances :

```ts
  const deleteMeal = useCallback(
    (meal: Meal) => {
      if (!online) {
        offlineNotice();
        return;
      }
      close();
```

```ts
    [close, offlineNotice, online, removeMealAsync, saveMeal, toast],
```

- `openAdd` :

```ts
  const openAdd = useCallback(
    (date: IsoDate, slot?: MealSlot) => {
      if (!online) {
        offlineNotice();
        return;
      }
      setRequest({ mode: 'add', date, slot });
    },
    [offlineNotice, online],
  );
```

`openEdit` ne change pas : ouvrir un repas reste possible hors ligne (consultation), seul l'enregistrement est bloqué.

Run: `npx vitest run src/features/entry src/app`
Expected: PASS (tests existants compris : jsdom est en ligne par défaut).

- [ ] **Step 3: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert, sans avertissement `react-hooks/exhaustive-deps`.

```bash
git add src/features/entry/EntryProvider.tsx src/features/entry/EntryProvider.test.tsx
git commit -m "feat(saisie): hors ligne, ajout et suppression expliquent pourquoi ils sont indisponibles" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 10: Liens d'email — `verifyEmailLink`, redirection de l'inscription, route `#/lien`

Point reporté du plan 2 : Microsoft Safe Links consomme les liens `/verify` au premier GET.

**Files:**
- Create: `src/features/auth/emailLink.ts`, `src/features/auth/emailLink.test.ts`
- Modify: `src/data/authRepo.ts`, `src/data/authRepo.test.ts`, `src/features/auth/SignupPage.tsx`, `src/features/auth/SignupPage.test.tsx`, `src/main.tsx`

- [ ] **Step 1: Tests du repository**

`src/data/authRepo.test.ts` :
- import : `import { DataError, GENERIC_ERROR, LINK_EXPIRED, SIGNUP_FAILED_ERROR } from './errors';` ;
- dans `setup()`, ajouter à `auth` : `verifyOtp: vi.fn().mockResolvedValue({ data: { session: {}, user: {} }, error: null }),` ;
- sous les imports : `const ROOT = 'http://localhost:5173/';` ;
- ajouter `, ROOT` comme second argument à **chaque** appel `repo.signUp(…)` du fichier ;
- remplacer l'attente du test « inscrit avec le consentement et le prénom dans les métadonnées » par :

```ts
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'theo@exemple.fr',
      password: 'secret123',
      options: { emailRedirectTo: ROOT, data: { consent: true, display_name: 'Théo' } },
    });
```

- ajouter dans `describe('authRepo', …)` :

```ts
  it('valide un lien d’email par son token_hash', async () => {
    const { auth, repo } = setup();
    await repo.verifyEmailLink('abc123', 'recovery');
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: 'abc123', type: 'recovery' });
  });
  it('explique un lien d’email expiré ou déjà utilisé', async () => {
    const { auth, repo } = setup();
    auth.verifyOtp.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { code: 'otp_expired', status: 403, message: 'Email link is invalid or has expired' },
    });
    await expect(repo.verifyEmailLink('abc123', 'email')).rejects.toEqual(
      new DataError(LINK_EXPIRED),
    );
  });
```

`src/features/auth/SignupPage.test.tsx`, test « crée le compte avec le prénom » :

```ts
    expect(auth.signUp).toHaveBeenCalledWith(
      { displayName: 'Théo', email: 'theo@exemple.fr', password: 'secret123' },
      expect.stringMatching(/^http:\/\/localhost(:\d+)?\/$/),
    );
```

Run: `npx vitest run src/data/authRepo.test.ts src/features/auth/SignupPage.test.tsx`
Expected: FAIL (`verifyEmailLink` absent, `emailRedirectTo` absent, second argument absent).

- [ ] **Step 2: `authRepo` et `SignupPage`**

`src/data/authRepo.ts` :
- après `export type SignUpResult = …` :

```ts
/** Lien d'email validé dans l'app : confirmation d'inscription ou réinitialisation du mot de passe. */
export type EmailLinkType = 'email' | 'recovery';
```

- `signUp` prend l'URL de retour des emails :

```ts
    /**
     * Le consentement est exigé par le trigger `handle_new_user` : l'interface l'a déjà recueilli.
     * `redirectTo` : adresse de l'app où ramène le lien de confirmation (`{{ .RedirectTo }}`).
     */
    async signUp(
      { email, password, displayName }: SignUpInput,
      redirectTo: string,
    ): Promise<SignUpResult> {
      const name = displayName.trim();
      if (name.length > MAX_NAME_LENGTH) {
        throw new DataError(`Le prénom ne doit pas dépasser ${MAX_NAME_LENGTH} caractères.`);
      }
      const { data, error } = await client.auth.signUp({
        email: normalizeEmail(email),
        password,
        options: { emailRedirectTo: redirectTo, data: { consent: true, display_name: name } },
      });
      if (error) fail(error, { signUp: true });
      return data.session ? 'signed-in' : 'confirmation-required';
    },
```

- après `updatePassword` :

```ts
    /**
     * Valide un lien d'email (`token_hash`), sans code PKCE : marche dans n'importe quel navigateur.
     * Ouvre la session ; pour `recovery`, Supabase émet PASSWORD_RECOVERY, qu'AuthProvider
     * transforme en mode « nouveau mot de passe ».
     */
    async verifyEmailLink(tokenHash: string, type: EmailLinkType): Promise<void> {
      const { error } = await client.auth.verifyOtp({ token_hash: tokenHash, type });
      if (error) fail(error);
    },
```

`src/features/auth/SignupPage.tsx` :
- import : `import { appRootUrl } from './redirect';` ;
- appel : `const result = await getRepos().auth.signUp({ displayName, email, password }, appRootUrl());`.

Run: `npx vitest run src/data/authRepo.test.ts src/features/auth/SignupPage.test.tsx`
Expected: PASS.

- [ ] **Step 3: Test du déplacement du lien vers la route**

`src/features/auth/emailLink.test.ts` :

```ts
import { beforeEach, describe, expect, it } from 'vitest';
import { isEmailLinkType, moveEmailLinkToRoute } from './emailLink';

function moveAt(path: string) {
  window.history.replaceState({ idx: 2 }, '', path);
  return moveEmailLinkToRoute(window.location, window.history);
}

beforeEach(() => window.history.replaceState(null, '', '/'));

describe('moveEmailLinkToRoute', () => {
  it('déplace token_hash et type de la requête vers la route #/lien', () => {
    expect(moveAt('/?token_hash=abc&type=email')).toBe(true);
    expect(window.location.pathname).toBe('/');
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#/lien?token_hash=abc&type=email');
  });
  it('garde le chemin de base, les autres paramètres et l’état de l’historique', () => {
    moveAt('/nutrisuivi/?lang=fr&token_hash=abc&type=recovery#/connexion');
    expect(window.location.pathname).toBe('/nutrisuivi/');
    expect(window.location.search).toBe('?lang=fr');
    expect(window.location.hash).toBe('#/lien?token_hash=abc&type=recovery');
    expect(window.history.state).toEqual({ idx: 2 });
  });
  it('transmet un lien sans type : l’écran expliquera qu’il est incomplet', () => {
    moveAt('/?token_hash=abc');
    expect(window.location.hash).toBe('#/lien?token_hash=abc');
  });
  it('ne touche pas une adresse sans token_hash', () => {
    expect(moveAt('/?code=xyz#/jour/2026-12-01')).toBe(false);
    expect(window.location.search).toBe('?code=xyz');
    expect(window.location.hash).toBe('#/jour/2026-12-01');
  });
});

describe('isEmailLinkType', () => {
  it('n’accepte que email et recovery', () => {
    expect(isEmailLinkType('email')).toBe(true);
    expect(isEmailLinkType('recovery')).toBe(true);
    expect(isEmailLinkType('signup')).toBe(false);
    expect(isEmailLinkType(null)).toBe(false);
  });
});
```

Run: `npx vitest run src/features/auth/emailLink.test.ts`
Expected: FAIL (`Failed to resolve import "./emailLink"`).

- [ ] **Step 4: Écrire `emailLink.ts` et l'appeler dans `main.tsx`**

`src/features/auth/emailLink.ts` :

```ts
import type { EmailLinkType } from '../../data/authRepo';

/** Écran où un lien d'email attend un clic avant d'être validé. */
export const EMAIL_LINK_PATH = '/lien';

const TYPES: readonly string[] = ['email', 'recovery'] satisfies EmailLinkType[];

export function isEmailLinkType(value: string | null): value is EmailLinkType {
  return value !== null && TYPES.includes(value);
}

/**
 * Les emails envoient `…/?token_hash=…&type=…` : dans la requête, que les redirections de suivi
 * des clics (Brevo) gardent toujours. Avant le montage de HashRouter, ces deux paramètres passent
 * dans la route `#/lien?…`, qui attend un clic avant de valider : un analyseur de liens qui ouvre
 * l'adresse (Microsoft Safe Links) ne consomme plus rien. Renvoie `true` si l'adresse a changé.
 */
export function moveEmailLinkToRoute(
  location: Pick<Location, 'href'>,
  history: Pick<History, 'state' | 'replaceState'>,
): boolean {
  const url = new URL(location.href);
  const tokenHash = url.searchParams.get('token_hash');
  if (!tokenHash) return false;
  const type = url.searchParams.get('type');
  url.searchParams.delete('token_hash');
  url.searchParams.delete('type');
  const params = new URLSearchParams({ token_hash: tokenHash });
  if (type !== null) params.set('type', type);
  url.hash = `#${EMAIL_LINK_PATH}?${params}`;
  history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
  return true;
}
```

`src/main.tsx` : importer `import { moveEmailLinkToRoute } from './features/auth/emailLink';` et remplacer le commentaire et la ligne `const linkError = …` par :

```tsx
// Avant tout rendu : un lien d'email (`?token_hash=…`) devient la route `#/lien`, et HashRouter
// lirait `#error=…` comme un chemin. Le client Supabase (créé plus tard, dans AuthProvider) n'a
// rien à faire de ces paramètres.
moveEmailLinkToRoute(window.location, window.history);
const linkError = consumeAuthLinkError(window.location, window.history);
```

Run: `npx vitest run src/features/auth`
Expected: PASS.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add src/data/authRepo.ts src/data/authRepo.test.ts src/features/auth/SignupPage.tsx src/features/auth/SignupPage.test.tsx src/features/auth/emailLink.ts src/features/auth/emailLink.test.ts src/main.tsx
git commit -m "feat(auth): liens d'email par token_hash, retour des emails d'inscription vers l'app d'origine" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 11: Écran `#/lien`, modèles d'email et textes

**Files:**
- Create: `src/features/auth/EmailLinkPage.tsx`, `src/features/auth/EmailLinkPage.test.tsx`
- Modify: `src/app/routes.tsx`, `src/app/App.test.tsx`, `src/features/auth/SignupPage.tsx`, `src/features/auth/ForgotPasswordPage.tsx`, `supabase/templates/confirmation.html`, `supabase/templates/recovery.html`, `docs/guides/brevo-smtp.md`

- [ ] **Step 1: Écrire le test de l'écran**

`src/features/auth/EmailLinkPage.test.tsx` :

```tsx
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError, LINK_EXPIRED } from '../../data/errors';
import { EmailLinkPage, INCOMPLETE_LINK } from './EmailLinkPage';

const auth = vi.hoisted(() => ({ verifyEmailLink: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/lien" element={<EmailLinkPage />} />
        <Route path="/" element={<p>accueil</p>} />
        <Route path="/nouveau-mot-de-passe" element={<p>nouveau mot de passe</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => auth.verifyEmailLink.mockReset().mockResolvedValue(undefined));

describe('EmailLinkPage', () => {
  it('ne valide rien à l’ouverture : un analyseur de liens ne consomme pas le lien', () => {
    renderAt('/lien?token_hash=abc&type=email');
    expect(screen.getByRole('heading', { name: 'Confirme ton adresse' })).toBeInTheDocument();
    expect(auth.verifyEmailLink).not.toHaveBeenCalled();
  });
  it('confirme l’adresse au clic puis ouvre l’app', async () => {
    renderAt('/lien?token_hash=abc&type=email');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer mon adresse' }));
    expect(auth.verifyEmailLink).toHaveBeenCalledWith('abc', 'email');
    expect(await screen.findByText('accueil')).toBeInTheDocument();
  });
  it('mène au choix du nouveau mot de passe pour un lien de réinitialisation', async () => {
    renderAt('/lien?token_hash=xyz&type=recovery');
    await userEvent.click(screen.getByRole('button', { name: 'Choisir un nouveau mot de passe' }));
    expect(auth.verifyEmailLink).toHaveBeenCalledWith('xyz', 'recovery');
    expect(await screen.findByText('nouveau mot de passe')).toBeInTheDocument();
  });
  it('explique un lien expiré et propose d’en redemander un', async () => {
    auth.verifyEmailLink.mockRejectedValueOnce(new DataError(LINK_EXPIRED));
    renderAt('/lien?token_hash=xyz&type=recovery');
    await userEvent.click(screen.getByRole('button', { name: 'Choisir un nouveau mot de passe' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(LINK_EXPIRED);
    expect(screen.getByRole('link', { name: 'Redemander un lien' })).toHaveAttribute(
      'href',
      '/mot-de-passe-oublie',
    );
  });
  it.each(['/lien?type=email', '/lien?token_hash=abc', '/lien?token_hash=abc&type=signup'])(
    'refuse un lien incomplet ou inconnu (%s)',
    (path) => {
      renderAt(path);
      expect(screen.getByRole('alert')).toHaveTextContent(INCOMPLETE_LINK);
      expect(screen.queryByRole('button')).toBeNull();
    },
  );
});
```

`src/app/App.test.tsx`, ajouter dans `describe('App', …)` :

```tsx
  it('un lien d’email s’ouvre sans session et attend un clic', async () => {
    window.location.hash = '#/lien?token_hash=abc&type=email';
    render(<App />);
    expect(
      await screen.findByRole('heading', { name: 'Confirme ton adresse' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Confirmer mon adresse' })).toBeInTheDocument();
  });
```

Run: `npx vitest run src/features/auth/EmailLinkPage.test.tsx src/app/App.test.tsx`
Expected: FAIL (`EmailLinkPage` introuvable ; dans `App`, `#/lien` redirige vers l'accueil puis la connexion).

- [ ] **Step 2: Écrire `EmailLinkPage.tsx`**

```tsx
import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router';
import type { EmailLinkType } from '../../data/authRepo';
import { userMessage } from '../../data/errors';
import { getRepos } from '../../data/repos';
import { AuthLayout, LINK_CLASS } from '../../ui/AuthLayout';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { isEmailLinkType } from './emailLink';

export const INCOMPLETE_LINK = 'Ce lien est incomplet. Ouvre-le en entier ou redemande un email.';

interface LinkCopy {
  title: string;
  subtitle: string;
  action: string;
  /** Où aller si le lien a expiré ou déjà servi. */
  again: { to: string; label: string };
}

const COPY: Readonly<Record<EmailLinkType, LinkCopy>> = {
  email: {
    title: 'Confirme ton adresse',
    subtitle: 'Un dernier geste pour activer ton compte NutriSuivi.',
    action: 'Confirmer mon adresse',
    again: { to: '/connexion', label: 'Aller à la connexion' },
  },
  recovery: {
    title: 'Mot de passe oublié',
    subtitle: 'Confirme pour choisir ton nouveau mot de passe.',
    action: 'Choisir un nouveau mot de passe',
    again: { to: '/mot-de-passe-oublie', label: 'Redemander un lien' },
  },
};

/**
 * Lien reçu par email (`#/lien?token_hash=…&type=…`). Rien n'est validé à l'ouverture : un
 * analyseur de liens (Microsoft Safe Links) peut charger la page sans consommer le lien. Le clic
 * appelle `verifyOtp`, qui ouvre la session dans ce navigateur, quel qu'il soit.
 */
export function EmailLinkPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const tokenHash = params.get('token_hash');
  const type = params.get('type');

  if (!tokenHash || !isEmailLinkType(type)) {
    return (
      <AuthLayout
        title="Lien incomplet"
        footer={
          <Link to="/connexion" className={LINK_CLASS}>
            Aller à la connexion
          </Link>
        }
      >
        <FormAlert tone="error">{INCOMPLETE_LINK}</FormAlert>
      </AuthLayout>
    );
  }

  const copy = COPY[type];
  // Copies rétrécies : la fonction ci-dessous ne revoit pas les gardes du `if`.
  const linkHash: string = tokenHash;
  const linkType: EmailLinkType = type;

  const confirm = async () => {
    setError(null);
    setPending(true);
    try {
      await getRepos().auth.verifyEmailLink(linkHash, linkType);
      // Réinitialisation : AuthProvider est déjà en mode récupération (PASSWORD_RECOVERY).
      void navigate(linkType === 'recovery' ? '/nouveau-mot-de-passe' : '/', { replace: true });
    } catch (caught) {
      setError(userMessage(caught));
      setPending(false);
    }
  };

  return (
    <AuthLayout
      title={copy.title}
      subtitle={copy.subtitle}
      footer={
        <Link to={copy.again.to} className={LINK_CLASS}>
          {copy.again.label}
        </Link>
      }
    >
      <div className="flex flex-col gap-4">
        {error && <FormAlert tone="error">{error}</FormAlert>}
        <Button loading={pending} onClick={() => void confirm()}>
          {copy.action}
        </Button>
      </div>
    </AuthLayout>
  );
}
```

- [ ] **Step 3: Route `/lien`**

`src/app/routes.tsx` : importer `import { EmailLinkPage } from '../features/auth/EmailLinkPage';` (à côté des autres imports `auth`) et ajouter la route juste après celle de la confidentialité (accessible connecté comme déconnecté) :

```tsx
          <Route path="/confidentialite" element={<PrivacyPage />} />
          <Route path="/lien" element={<EmailLinkPage />} />
```

Run: `npx vitest run src/features/auth src/app`
Expected: PASS.

- [ ] **Step 4: Textes des écrans d'inscription et de mot de passe oublié**

`src/features/auth/SignupPage.tsx`, message de succès :

```tsx
        <FormAlert tone="success">
          Compte créé. Ouvre le lien de confirmation reçu par email (sur cet appareil ou un autre),
          puis touche « Confirmer mon adresse ».
        </FormAlert>
```

`src/features/auth/ForgotPasswordPage.tsx`, message de succès :

```tsx
        <FormAlert tone="success">
          Si un compte existe pour cet email, tu vas recevoir un lien pour choisir un nouveau mot de
          passe.
        </FormAlert>
```

Run: `npx vitest run src/features/auth`
Expected: PASS (les tests vérifient « Compte créé » et « Si un compte existe pour cet email »).

- [ ] **Step 5: Modèles d'email**

Dans `supabase/templates/confirmation.html`, remplacer `href="{{ .ConfirmationURL }}"` par :

```html
                  href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=email"
```

et le paragraphe « Ouvre ce lien une seule fois, dans le navigateur où tu as créé ton compte. Il expire au bout d’une heure. » par :

```html
                <p style="margin: 0 0 8px; font-size: 14px; line-height: 1.6; color: #5b6b66">
                  Ce lien ne sert qu’une fois et expire au bout d’une heure. Tu peux l’ouvrir sur
                  n’importe quel appareil.
                </p>
```

Dans `supabase/templates/recovery.html`, remplacer `href="{{ .ConfirmationURL }}"` par :

```html
                  href="{{ .RedirectTo }}?token_hash={{ .TokenHash }}&type=recovery"
```

et le paragraphe « Ouvre ce lien une seule fois, dans le navigateur où tu as fait la demande. Il expire au bout d’une heure. » par le même paragraphe que ci-dessus.

Garder chaque balise Go `{{ … }}` sur une seule ligne (le dossier est exclu de Prettier).

Run: `grep -n "token_hash\|ConfirmationURL" supabase/templates/*.html`
Expected: une ligne `?token_hash={{ .TokenHash }}&type=email` dans `confirmation.html`, une ligne `…&type=recovery` dans `recovery.html`, plus aucune `ConfirmationURL`.

- [ ] **Step 6: Guide Brevo**

`docs/guides/brevo-smtp.md`, section « 4. Vérifier », remplacer le point 3 par :

```markdown
3. Le lien ouvre l'écran « Confirme ton adresse » ; le bouton « Confirmer mon adresse » ouvre l'app connectée, sur « Tes objectifs ». Le lien marche dans n'importe quel navigateur, mais une seule fois.
```

et ajouter à la fin de la section 3 :

```markdown
5. Les modèles envoient `{{ .RedirectTo }}?token_hash=…` : l'app valide le lien seulement après un clic, ce qui empêche les analyseurs de liens des messageries (Microsoft Safe Links) de le consommer. `RedirectTo` vaut l'adresse de l'app d'où l'email a été demandé, si elle figure dans **Authentication › URL Configuration › Redirect URLs** ; sinon la Site URL.
```

- [ ] **Step 7: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add src/features/auth/EmailLinkPage.tsx src/features/auth/EmailLinkPage.test.tsx src/app/routes.tsx src/app/App.test.tsx src/features/auth/SignupPage.tsx src/features/auth/ForgotPasswordPage.tsx supabase/templates/confirmation.html supabase/templates/recovery.html docs/guides/brevo-smtp.md
git commit -m "feat(auth): écran #/lien validé au clic, modèles d'email par token_hash" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 12: Confidentialité — hébergement de l'app et emails

Décision 17 : des amis vont utiliser l'app ; la page doit dire qui voit quoi une fois en ligne.

**Files:**
- Modify: `src/features/privacy/PrivacyPage.tsx`, `src/features/privacy/PrivacyPage.test.tsx`

- [ ] **Step 1: Écrire le test**

Dans le test « décrit les données, l’hébergement, la conservation et les droits », après `expect(where).toHaveTextContent(/Union européenne/);` :

```tsx
    expect(where).toHaveTextContent(/GitHub Pages/);
    expect(where).toHaveTextContent(/adresse IP/);
    expect(where).toHaveTextContent(/Brevo/);
```

Run: `npx vitest run src/features/privacy`
Expected: FAIL (`GitHub Pages` absent).

- [ ] **Step 2: Compléter la section « Où »**

Dans `SECTIONS`, remplacer le `body` de « Où » par :

```ts
    body: 'Tes données sont dans une base Supabase hébergée dans l’Union européenne (Paris). Chaque compte ne voit que ses propres données, ce que la base impose elle-même. L’app est une page servie par GitHub Pages (GitHub, États-Unis) : comme tout hébergeur web, GitHub reçoit l’adresse IP des visiteurs, mais aucune de tes données nutritionnelles. Les emails de confirmation et de réinitialisation partent par Brevo (France), qui reçoit ton adresse email.',
```

Run: `npx vitest run src/features/privacy`
Expected: PASS.

- [ ] **Step 3: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add src/features/privacy/PrivacyPage.tsx src/features/privacy/PrivacyPage.test.tsx
git commit -m "docs(confidentialité): hébergement GitHub Pages et envoi des emails par Brevo" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 13: Finition — teintes des moments dans les tokens

Point reporté du plan 3 : couleurs hexadécimales écrites en dur dans `slotStyle.ts`, hors de `tokens.css`.

**Files:**
- Modify: `src/styles/tokens.css`, `src/features/shared/slotStyle.ts`

- [ ] **Step 1: Ajouter les tokens**

`src/styles/tokens.css`, dans `:root` (clair), après `--ring-track-opacity: 0.14;` :

```css
  /* Pastilles des moments de la journée (icône toujours accompagnée du nom du moment). */
  --slot-breakfast-bg: #ffefc7;
  --slot-breakfast-ink: #92400e;
  --slot-lunch-bg: #dff4fd;
  --slot-lunch-ink: #0369a1;
  --slot-snack-bg: #ffe7da;
  --slot-snack-ink: #c2410c;
  --slot-dinner-bg: #ede5ff;
  --slot-dinner-ink: #6d28d9;
```

dans `:root` du bloc `@media (prefers-color-scheme: dark)`, après `--ring-track-opacity: 0.22;` :

```css
    --slot-breakfast-bg: rgb(245 158 11 / 0.2);
    --slot-breakfast-ink: #fcd34d;
    --slot-lunch-bg: rgb(14 165 233 / 0.2);
    --slot-lunch-ink: #7dd3fc;
    --slot-snack-bg: rgb(255 138 91 / 0.2);
    --slot-snack-ink: #fdba74;
    --slot-dinner-bg: rgb(139 92 246 / 0.2);
    --slot-dinner-ink: #c4b5fd;
```

dans `@theme inline`, après `--color-status-none-ink: var(--status-none-ink);` :

```css
  --color-slot-breakfast-bg: var(--slot-breakfast-bg);
  --color-slot-breakfast-ink: var(--slot-breakfast-ink);
  --color-slot-lunch-bg: var(--slot-lunch-bg);
  --color-slot-lunch-ink: var(--slot-lunch-ink);
  --color-slot-snack-bg: var(--slot-snack-bg);
  --color-slot-snack-ink: var(--slot-snack-ink);
  --color-slot-dinner-bg: var(--slot-dinner-bg);
  --color-slot-dinner-ink: var(--slot-dinner-ink);
```

- [ ] **Step 2: Utiliser les tokens dans `slotStyle.ts`**

Remplacer les quatre `tint` (mêmes couleurs qu'avant, clair et sombre) :

```ts
    tint: 'bg-slot-breakfast-bg text-slot-breakfast-ink',
```

```ts
    tint: 'bg-slot-lunch-bg text-slot-lunch-ink',
```

```ts
    tint: 'bg-slot-snack-bg text-slot-snack-ink',
```

```ts
    tint: 'bg-slot-dinner-bg text-slot-dinner-ink',
```

Run: `grep -rn "\[#" src --include=*.ts --include=*.tsx`
Expected: seulement `src/ui/Sheet.tsx` (voile du panneau, hors de ce point).

Run: `npm run build && grep -o "slot-breakfast-bg" dist/assets/*.css | head -1`
Expected: `…:slot-breakfast-bg` (la classe est générée par Tailwind).

- [ ] **Step 3: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add src/styles/tokens.css src/features/shared/slotStyle.ts
git commit -m "style(moments): teintes des moments dans tokens.css" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 14: Workflows — CI, publication sur GitHub Pages et anti-pause

**Files:**
- Create: `.github/workflows/ci.yml`, `.github/workflows/anti-pause.yml`
- Modify: `package.json`, `package-lock.json`

- [ ] **Step 1: Installer le validateur de workflows**

Run: `npm install -D @action-validator/cli@0.6.0 @action-validator/core@0.6.0`
Expected: installation sans erreur.

`package.json`, ajouter dans `scripts` :

```json
    "lint:workflows": "action-validator .github/workflows/ci.yml && action-validator .github/workflows/anti-pause.yml"
```

- [ ] **Step 2: Écrire `.github/workflows/ci.yml`**

```yaml
name: CI

# À chaque push et pull request : vérifier et construire. Sur main seulement : publier sur Pages.
on:
  push:
  pull_request:
  workflow_dispatch:

permissions:
  contents: read

jobs:
  verifier:
    name: Vérifier et construire
    runs-on: ubuntu-latest
    timeout-minutes: 15
    env:
      # Variables du dépôt (Settings › Secrets and variables › Actions › Variables) : publiques par
      # conception. Jamais la clé sb_secret_ ici. CI=true (posé par GitHub) les rend obligatoires.
      VITE_SUPABASE_URL: ${{ vars.VITE_SUPABASE_URL }}
      VITE_SUPABASE_PUBLISHABLE_KEY: ${{ vars.VITE_SUPABASE_PUBLISHABLE_KEY }}
      VITE_BASE: /${{ github.event.repository.name }}/
    steps:
      - uses: actions/checkout@v7
      - uses: actions/setup-node@v7
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - name: Lint
        run: npm run lint
      - name: Types
        run: npm run typecheck
      - name: Tests et couverture du domaine
        run: npm run test:coverage
      - name: Format
        run: npx prettier --check .
      - name: Workflows
        run: npm run lint:workflows
      - name: Build
        run: npm run build
      - name: Aucune clé secrète dans le build
        run: npm run check:secrets
      - name: Artefact GitHub Pages
        if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
        uses: actions/upload-pages-artifact@v5
        with:
          path: dist

  publier:
    name: Publier sur GitHub Pages
    needs: verifier
    if: github.ref == 'refs/heads/main' && github.event_name != 'pull_request'
    runs-on: ubuntu-latest
    timeout-minutes: 10
    permissions:
      pages: write
      id-token: write
    concurrency:
      group: pages
      cancel-in-progress: false
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v5
```

- [ ] **Step 3: Écrire `.github/workflows/anti-pause.yml`**

```yaml
name: Anti-pause Supabase

# Un projet Supabase Free se met en pause après 7 jours sans activité. GitHub désactive ce
# workflow après 60 jours sans activité du dépôt : le réactiver dans l'onglet Actions.
on:
  schedule:
    - cron: '17 6 * * 1,4'
  workflow_dispatch:

permissions: {}

jobs:
  ping:
    name: Appeler rpc/ping
    runs-on: ubuntu-latest
    timeout-minutes: 5
    env:
      SUPABASE_URL: ${{ vars.VITE_SUPABASE_URL }}
      SUPABASE_PUBLISHABLE_KEY: ${{ vars.VITE_SUPABASE_PUBLISHABLE_KEY }}
    steps:
      - name: Ping
        run: |
          if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_PUBLISHABLE_KEY" ]; then
            echo "::error::Variables VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY absentes (Settings › Secrets and variables › Actions › Variables)."
            exit 1
          fi
          curl --fail-with-body --silent --show-error --max-time 30 \
            --retry 3 --retry-delay 10 --retry-all-errors \
            --request POST "$SUPABASE_URL/rest/v1/rpc/ping" \
            --header "apikey: $SUPABASE_PUBLISHABLE_KEY" \
            --header 'Content-Type: application/json' \
            --data '{}'
```

- [ ] **Step 4: Valider en local**

Run: `npx prettier --write .github && npm run lint:workflows`
Expected: Prettier reformate au besoin ; `action-validator` ne signale aucune erreur (code de sortie 0).

Run (même appel que l'anti-pause, avec les valeurs de `.env.local`, sans les afficher) :

```bash
node --env-file=.env.local -e "fetch(process.env.VITE_SUPABASE_URL + '/rest/v1/rpc/ping', { method: 'POST', headers: { apikey: process.env.VITE_SUPABASE_PUBLISHABLE_KEY, 'Content-Type': 'application/json' }, body: '{}' }).then(async (r) => console.log(r.status, await r.text()))"
```

Expected: `200 1` (la clé publishable seule, dans `apikey`, suffit).

Run (build tel que la CI le fera, variables comprises) : `CI=true VITE_BASE=/nutrisuivi/ npm run build && npm run check:secrets`
Expected: build vert (les variables viennent de `.env.local`), puis `Aucune clé secrète dans dist/.`

Run: `npm run test:coverage`
Expected: vert, 100 % sur `src/domain/`.

- [ ] **Step 5: Contrôles et commit**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run build && npm run check:secrets`
Expected: tout est vert.

```bash
git add .github/workflows/ci.yml .github/workflows/anti-pause.yml package.json package-lock.json
git commit -m "ci: vérification à chaque push, publication de main sur GitHub Pages, anti-pause Supabase" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 15: README — mise en ligne pas à pas

**Files:**
- Modify: `README.md`, `.env.example`

- [ ] **Step 1: Section « Mise en ligne »**

Dans `README.md`, insérer avant `## Organisation du code` :

````markdown
## Mise en ligne (GitHub Pages)

L'app est publiée sur **https://theomaraval.github.io/nutrisuivi/** par le workflow [`ci.yml`](.github/workflows/ci.yml). À chaque push, il vérifie : lint, types, tests et couverture, Prettier, workflows, build, absence de clé secrète dans `dist/`. Sur `main` seulement, il publie ensuite `dist/` sur GitHub Pages.

### Réglages à faire une fois

1. **Variables GitHub** : Settings › Secrets and variables › Actions › onglet **Variables** › **New repository variable**, deux fois :
   - `VITE_SUPABASE_URL` : l'URL du projet (`https://<ref>.supabase.co`) ;
   - `VITE_SUPABASE_PUBLISHABLE_KEY` : la clé `sb_publishable_…`.

   Ce sont des _variables_, pas des secrets : elles finissent dans le site public, par conception. La clé `sb_secret_…` ne va jamais dans GitHub. Sans ces variables, le build de la CI échoue.

2. **Pages** : Settings › Pages › Build and deployment › Source : **GitHub Actions**.
3. **Supabase › Authentication › URL Configuration** :
   - Site URL : `https://theomaraval.github.io/nutrisuivi/` ;
   - Redirect URLs : exactement `https://theomaraval.github.io/nutrisuivi/` et `http://localhost:5173/`.

   Un lien d'email ramène à l'adresse de l'app d'où il a été demandé (en ligne ou en local), si elle figure dans cette liste ; sinon à la Site URL.

4. **Supabase › Authentication › Emails › Templates** : coller `supabase/templates/confirmation.html` (« Confirm signup ») et `supabase/templates/recovery.html` (« Reset password »), une fois la première version publiée.
5. **Brevo** : déjà branché ([guide](docs/guides/brevo-smtp.md)). Offre gratuite : 300 emails par jour ; Supabase en envoie au plus 30 par heure (Authentication › Rate Limits).

### Publier

Pousser `main` : onglet **Actions** › « CI », les jobs « Vérifier et construire » puis « Publier sur GitHub Pages » passent au vert ; l'adresse du site s'affiche dans le second. Les autres branches sont vérifiées sans être publiées.

Pour essayer le build de production en local, service worker compris (il n'est pas actif avec `npm run dev`) :

```powershell
$env:VITE_BASE = '/nutrisuivi/'; npm run build; Remove-Item Env:VITE_BASE
```

```powershell
npx vite preview
```

puis http://localhost:4173/nutrisuivi/.

### Installer l'app

- **iPhone** : Safari › https://theomaraval.github.io/nutrisuivi/ › Partager › **Sur l'écran d'accueil**. L'app installée a son propre stockage : il faut s'y connecter une fois. Les liens d'email s'ouvrent dans Safari, ce qui fonctionne (un clic les valide dans n'importe quel navigateur).
- **Ordinateur** (Chrome, Edge) : icône d'installation dans la barre d'adresse.
- Après une publication, l'app affiche « Nouvelle version disponible » : « Mettre à jour » charge la nouvelle version, « Plus tard » garde l'actuelle.
- Hors ligne, l'app s'ouvre (interface en cache), affiche le bandeau « Hors ligne : consultation seule, saisie indisponible » et montre ce qui a déjà été chargé pendant la session. Rien n'est enregistré hors ligne.

### Anti-pause Supabase

Un projet Supabase Free se met en pause après 7 jours sans activité. Le workflow « Anti-pause Supabase » ([`anti-pause.yml`](.github/workflows/anti-pause.yml)) appelle `rpc/ping` le lundi et le jeudi, avec les mêmes variables. Pour le tester : Actions › Anti-pause Supabase › **Run workflow** ; le journal se termine par `1`.

- GitHub désactive un workflow planifié après 60 jours sans activité sur le dépôt : Actions › Anti-pause Supabase › **Enable workflow**.
- Un projet en pause se relance depuis le tableau de bord Supabase (**Restore project**), sans perte de données.
````

- [ ] **Step 2: Commandes, emails et `.env.example`**

Tableau « Commandes », ajouter après la ligne `npm run build` :

```markdown
| `npm run check:secrets` | cherche une clé secrète Supabase dans `dist/` (lancé aussi par la CI) |
| `npm run lint:workflows` | valide les workflows GitHub Actions |
| `npm run icons` | régénère les icônes de `public/` depuis `public/icon.svg` |
```

Remplacer la ligne « Avant chaque commit : tests, lint, typecheck, Prettier et build au vert. » par « Avant chaque commit : tests, lint, typecheck, Prettier, build et `check:secrets` au vert. »

Section « Bon à savoir sur les emails », remplacer les deux premiers points par :

```markdown
- Un lien d'email ne sert qu'**une fois** et expire au bout d'une heure. Il s'ouvre sur **n'importe quel appareil** : l'app affiche « Confirmer mon adresse » ou « Choisir un nouveau mot de passe » et ne valide le lien qu'au clic. Les analyseurs de liens des messageries (Microsoft Safe Links) ne peuvent donc plus le consommer.
- Les emails envoyés avant le changement de modèles (plan 6) gardent l'ancien lien : un seul usage, dans le navigateur où la demande a été faite.
```

Section « Réglages du tableau de bord (déjà faits) », remplacer la ligne **URL Configuration** par :

```markdown
- **Authentication › URL Configuration** : Site URL `https://theomaraval.github.io/nutrisuivi/`, Redirect URLs `https://theomaraval.github.io/nutrisuivi/` et `http://localhost:5173/` (voir « Mise en ligne »).
```

`.env.example`, ajouter à la fin :

```
# Chemin public du site : posé par la CI (/nutrisuivi/). En local, seulement pour essayer le build
# de GitHub Pages (voir README, « Mise en ligne ») ; laisser vide sinon.
# VITE_BASE=/nutrisuivi/
```

Run: `npx prettier --write README.md && npx prettier --check .`
Expected: vert (Prettier réaligne les tableaux).

- [ ] **Step 3: Commit**

```bash
git add README.md .env.example
git commit -m "docs(readme): mise en ligne pas à pas (GitHub, Supabase, Brevo, anti-pause, installation)" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

---

### Task 16: Vérification finale, documentation et test réel

**Files:**
- Modify: `README.md`, `CLAUDE.md`, `docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md`, `docs/superpowers/specs/2026-12-08-nutrisuivi-design.md`, `.claude/launch.json`

- [ ] **Step 1: Contrôles complets**

Run: `npx prettier --write . && npx vitest run && npm run lint && npm run typecheck && npx prettier --check . && npm run lint:workflows && npm run test:coverage`
Expected: tout est vert ; 100 % de couverture sur `src/domain/`.

Run: `CI=true VITE_BASE=/nutrisuivi/ npm run build && npm run check:secrets`
Expected: build sans avertissement `larger than 500 kB` ni `configLoader`, puis `Aucune clé secrète dans dist/.`

Pas de `npm run verify:rls` : la base ne change pas.

- [ ] **Step 2: Vérification visuelle (contrôleur, avec le propriétaire)**

Ajouter à `.claude/launch.json` une configuration d'aperçu du build :

```json
    {
      "name": "preview",
      "runtimeExecutable": "npx",
      "runtimeArgs": ["vite", "preview", "--port", "4173", "--strictPort"],
      "port": 4173
    }
```

1. `npm run dev` (configuration `app`) : la page se charge, console sans erreur (le module PWA est inerte en développement).
2. Configuration `preview` (build de l'étape 1, base `/nutrisuivi/`) : ouvrir http://localhost:4173/nutrisuivi/. Le propriétaire se connecte lui-même (Claude ne saisit aucun mot de passe). À 375 px, en clair puis en sombre :
   - icône et titre de l'onglet ; manifest et service worker actifs (`navigator.serviceWorker.controller` non nul après un rechargement, via l'outil JavaScript) ;
   - bandeau hors ligne : simuler avec l'outil JavaScript `Object.defineProperty(navigator, 'onLine', { configurable: true, get: () => false }); dispatchEvent(new Event('offline'))` sur Jour, Historique, Bilan et l'écran de connexion ; contraste du bandeau, rien de masqué en haut de page ; « + » et « Ajouter un repas » affichent le toast ; revenir en ligne avec `get: () => true` et l'événement `online` ;
   - écran `#/lien?token_hash=essai&type=email` : titre, bouton, pied de page (ne pas cliquer : le jeton est factice) ; puis `type=inconnu` : « Lien incomplet » ;
   - pastilles des moments identiques à avant dans le panneau d'ajout et la liste des repas ;
   - aucun texte coupé, focus visible au clavier sur les bandeaux.

Corriger tout défaut avant de continuer (nouveau commit `fix(…)`).

- [ ] **Step 3: Documentation**

`README.md` :
- tableau des plans : ligne 6 → `✅ fait (tag `plan-6-pwa-mise-en-ligne`)`, ligne 5 → `⏭️ prochain : plan à écrire` ;
- paragraphe d'état : remplacer la dernière phrase par « L'app est en ligne sur https://theomaraval.github.io/nutrisuivi/, installable sur iPhone. Les réglages complets et l'export des données arrivent au plan 5. » ;
- documentation : ajouter `[plan 6](docs/superpowers/plans/2026-12-09-plan-6-pwa-mise-en-ligne.md)` aux plans exécutés ;
- organisation du code : ajouter `.github/workflows/   CI, publication sur GitHub Pages, anti-pause` et compléter `scripts/` (`verify-rls.ts`, `check-secrets.ts`, helpers de build) ;
- « Continuer avec Claude Code », étape 3 : « Écris le plan 5 ».

`CLAUDE.md` :
- « État » : « Plans 1, 2, 3, 4 et 6 terminés, fusionnés dans `main` et tagués (`plan-1-fondations`, `plan-2-supabase-comptes`, `plan-3-saisie-jour`, `plan-4-historique-bilan`, `plan-6-pwa-mise-en-ligne`). L'app est en ligne sur https://theomaraval.github.io/nutrisuivi/ (publication automatique de `main`). » et « **Prochaine étape : écrire le plan 5** (réglages et RGPD) avec `superpowers:writing-plans`, à partir du code réel et de la spec, en intégrant les points « Plan 5 » de la feuille de route. » ;
- « Méthode », contrôles avant commit : ajouter `npm run check:secrets` après `npm run build` ;
- « Règles » : ajouter « Les variables GitHub `VITE_SUPABASE_URL` et `VITE_SUPABASE_PUBLISHABLE_KEY` sont des variables de dépôt (publiques par conception) ; aucun secret dans GitHub. Tout push sur `main` publie le site. »

Feuille de route :
- état en tête : plans 1 à 4 et 6 terminés (tag `plan-6-pwa-mise-en-ligne`), app en ligne ; prochaine étape : écrire le plan 5 ;
- tableau : plan 6 → lien `[plan détaillé](2026-12-09-plan-6-pwa-mise-en-ligne.md)`, état ✅ fait ; plan 5 → ⏭️ prochain ;
- « Avant le plan 6 » : variables GitHub créées ;
- marquer « ✅ traité au plan 6 » : les points « Plan 6 » du plan 1, du plan 2 (sauf le CAPTCHA), du plan 3 (sauf le contraste des anneaux) et le point « Plan 6 (hors ligne) » du plan 4 ; le contrôle de secrets du plan 4 (« À surveiller ») ;
- nouvelle section « Points reportés lors du plan 6 », avec au moins :
  - **Avant toute diffusion publique du lien** : CAPTCHA (Cloudflare Turnstile) sur l'inscription et le mot de passe oublié, à déclarer sur la page Confidentialité (décision 16) ;
  - **Passe de finition** : contraste des anneaux lipides / glucides en clair ; points « À vérifier au test réel » et « Polissage » du plan 4 ;
  - **À surveiller** : quota Brevo (300 emails par jour) ; workflow anti-pause désactivé par GitHub après 60 jours sans activité ; une pull request depuis un fork échoue faute de variables ;
  - **Plan 5** : l'export et la suppression du compte restent « sur demande au propriétaire » d'ici là ; mettre à jour la page Confidentialité quand ils arrivent ;
  - tout écart constaté pendant l'exécution et les revues de ce plan.

Spec :
- §3, tableau « Stack », ligne « PWA » : `` `vite-plugin-pwa` 2 (`generateSW` : manifest, précache de l'interface sans réponse Supabase, mise à jour proposée) `` ;
- §8, « Protection contre les robots » : « limites de débit de Supabase Auth ; CAPTCHA invisible (Cloudflare Turnstile) avant toute diffusion publique du lien (reporté au-delà du plan 6, décision 16) » ;
- §9, « Hors ligne » : ajouter « les mutations échouent tout de suite hors ligne (cache restauré, toast), elles ne se mettent jamais en attente » et « le bouton « + », « Ajouter un repas » et la suppression affichent « Hors ligne : la saisie reviendra avec le réseau. » » ;
- §10, « CI » : « lint → typecheck → tests et couverture → Prettier → validation des workflows → build → recherche de clés secrètes, à chaque push et pull request » ;
- §11 : `base` lu du nom du dépôt dans le workflow ; liens d'email `{{ .RedirectTo }}?token_hash=…` validés au clic sur `#/lien` ; anti-pause le lundi et le jeudi à 6 h 17 UTC.

Run: `npx prettier --write . && npx prettier --check .`
Expected: vert.

```bash
git add README.md CLAUDE.md docs/superpowers/plans/2026-12-08-nutrisuivi-roadmap.md docs/superpowers/specs/2026-12-08-nutrisuivi-design.md .claude/launch.json
git commit -m "docs: plan 6 terminé, mise en ligne documentée, points reportés et spec à jour" -m "Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>"
```

- [ ] **Step 4: Premier push de la branche (accord du propriétaire uniquement)**

Prérequis : étapes A.1 et A.2 de « Ce que le propriétaire fait lui-même » faites. Après l'accord explicite du propriétaire :

```bash
git push -u origin feat/plan-6-pwa-mise-en-ligne
```

Le propriétaire ouvre **Actions** › « CI » : « Vérifier et construire » au vert, « Publier sur GitHub Pages » ignoré (branche autre que `main`). En cas d'échec, corriger (commit `fix(ci): …`) et repousser avec son accord.

- [ ] **Step 5: Test réel en local par le propriétaire**

Dans son navigateur, sur le build de production (`preview`, http://localhost:4173/nutrisuivi/) puis avec `npm run dev` :
1. l'app s'ouvre, icône dans l'onglet ; Chrome propose l'installation ;
2. Chrome DevTools › Network › **Offline** : bandeau hors ligne sur Jour, Historique et Bilan, données déjà chargées visibles ; « + » affiche le toast ; recharger la page hors ligne : l'interface s'affiche (service worker) ;
3. panneau d'ajout ouvert, passer hors ligne, « Ajouter au … » : toast, panneau et saisie conservés ; repasser en ligne et enregistrer ;
4. avec `npm run dev` : créer un compte de test avec une adresse personnelle, ouvrir le lien reçu **dans un autre navigateur** (les modèles ne sont pas encore changés : ce test se refait à l'étape 7 ; ici, vérifier seulement que l'ancien lien marche encore dans le même navigateur).

Les défauts trouvés sont corrigés (commits `fix(…)`), puis contrôles complets à nouveau.

- [ ] **Step 6: Tag, fusion et publication (accord du propriétaire uniquement)**

Le plan 4 doit être tagué et fusionné d'abord (après son propre test réel). Puis, après l'accord explicite du propriétaire :

```bash
git tag plan-6-pwa-mise-en-ligne
git checkout main
git merge --no-ff feat/plan-6-pwa-mise-en-ligne -m "Merge branch 'feat/plan-6-pwa-mise-en-ligne': plan 6 PWA, CI/CD et mise en ligne"
git push origin main --tags
```

Le propriétaire suit **Actions** › « CI » sur `main` : les deux jobs au vert, puis fait les étapes C.6 à C.9 (URL Supabase, modèles d'email, limites, anti-pause manuel).

- [ ] **Step 7: Test réel en ligne par le propriétaire**

Sur https://theomaraval.github.io/nutrisuivi/, ordinateur puis iPhone :
1. critère 13.9 : le site s'affiche ; rafraîchir sur `#/historique` ne donne pas de 404 ;
2. critère 13.7 : iPhone, Safari › Partager › Sur l'écran d'accueil ; l'app s'ouvre en plein écran avec son icône, la barre d'état est lisible, le mode sombre du système est suivi ;
3. se connecter dans l'app installée, saisir un repas, le voir dans l'Historique et le Bilan ;
4. inscription d'un compte de test depuis le site en ligne : l'email arrive (Brevo), le lien ouvert **dans un autre navigateur ou sur un autre appareil** affiche « Confirme ton adresse », le clic ouvre « Tes objectifs » ; supprimer ensuite ce compte de test dans le tableau de bord Supabase (Authentication › Users) ;
5. mot de passe oublié depuis le site en ligne : le lien mène à « Choisir un nouveau mot de passe », puis à l'écran du nouveau mot de passe ; se reconnecter avec ;
6. mode avion sur l'iPhone, rouvrir l'app installée : bandeau hors ligne, interface affichée ;
7. pousser un petit changement plus tard (avec accord) : l'app installée propose « Nouvelle version disponible » au lancement suivant ;
8. donner le lien aux amis.

Les défauts trouvés sont corrigés sur une branche `fix/…`, fusionnés et publiés avec l'accord du propriétaire.
