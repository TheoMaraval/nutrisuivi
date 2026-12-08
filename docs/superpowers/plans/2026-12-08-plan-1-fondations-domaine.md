# NutriSuivi — Plan 1 : Fondations et logique métier

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Poser un projet React/TypeScript outillé et testé, avec le design system NutriSuivi (tokens, polices, anneaux) et toute la logique métier pure de `src/domain/`, développée en TDD avec 100 % de couverture.

**Architecture:** Application Vite + React 19 + TypeScript strict, stylée avec Tailwind CSS v4, dont les tokens sont des variables CSS qui basculent automatiquement en mode sombre. `src/domain/` contient des fonctions pures, sans React ni Supabase ; une règle ESLint l'impose. `src/ui/` contient les composants de présentation. `src/app/App.tsx` affiche, à la fin de ce plan, un aperçu statique de l'écran « Aujourd'hui » construit avec le domaine et les anneaux.

**Tech Stack:** Node 22, Vite, React 19, TypeScript, Tailwind CSS v4 (`@tailwindcss/vite`), date-fns, Vitest + Testing Library + jsdom, `@vitest/coverage-v8`, ESLint (flat config) + typescript-eslint, Prettier, `@fontsource-variable/bricolage-grotesque` et `@fontsource-variable/manrope`.

**Spec:** `docs/superpowers/specs/2026-12-08-nutrisuivi-design.md` (sections 3, 5, 7, 10).
**Référence visuelle:** `docs/design/maquettes.html`.

---

## Structure des fichiers créés par ce plan

```
package.json, tsconfig.json, vite.config.ts, index.html, eslint.config.js, .prettierrc.json, .prettierignore
src/
  vite-env.d.ts
  main.tsx                    point d'entrée (polices, tokens, App)
  test/setup.ts               jest-dom pour Vitest
  styles/tokens.css           Tailwind + tokens clair/sombre + animation des anneaux
  app/App.tsx                 aperçu statique de l'écran Aujourd'hui
  app/App.test.tsx
  domain/
    nutrients.ts (+ .test.ts) types, libellés, arrondis, somme, moyenne
    portion.ts   (+ .test.ts) valeurs d'un aliment pour une quantité, corrections manuelles
    quickEntry.ts(+ .test.ts) suggestion kcal = 4P + 9L + 4G
    period.ts    (+ .test.ts) dates ISO, semaines (lundi), mois, décalage
    goals.ts     (+ .test.ts) objectif en vigueur à une date
    dayStatus.ts (+ .test.ts) statut d'un jour
    stats.ts     (+ .test.ts) évaluation des jours, bilan de période, séries, répartition énergétique
    slots.ts     (+ .test.ts) moments de repas et présélection selon l'heure
  ui/
    format.ts    (+ .test.ts) formatage fr-FR des nombres et nutriments
    nutrientColors.ts         dégradés par nutriment
    status.ts                 libellés et classes des statuts
    Rings.tsx    (+ .test.tsx) anneaux concentriques animés et accessibles
```

Toutes les commandes se lancent depuis la racine du dépôt `C:\Users\TMARAVAL\code\nutriSuivi`.

---

### Task 1: Squelette du projet (Vite + React + TS + Vitest)

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/vite-env.d.ts`, `src/main.tsx`, `src/app/App.tsx`, `src/test/setup.ts`
- Test: `src/app/App.test.tsx`

- [ ] **Step 1: Créer `package.json`**

```json
{
  "name": "nutrisuivi",
  "private": true,
  "version": "0.1.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "build": "tsc --noEmit && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "test:coverage": "vitest run --coverage",
    "typecheck": "tsc --noEmit",
    "lint": "eslint .",
    "format": "prettier --write ."
  }
}
```

- [ ] **Step 2: Installer les dépendances**

Run:
```bash
npm install react react-dom date-fns @fontsource-variable/bricolage-grotesque @fontsource-variable/manrope
npm install -D vite @vitejs/plugin-react typescript @types/react @types/react-dom @types/node vitest @vitest/coverage-v8 jsdom @testing-library/react @testing-library/dom @testing-library/jest-dom @testing-library/user-event tailwindcss @tailwindcss/vite eslint @eslint/js typescript-eslint eslint-plugin-react-hooks globals prettier
```
Expected: `added N packages`, aucune erreur `ERR!`. Un `package-lock.json` est créé.

- [ ] **Step 3: Créer `tsconfig.json`**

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
    "types": ["vite/client", "node"]
  },
  "include": ["src", "vite.config.ts"]
}
```

- [ ] **Step 4: Créer `vite.config.ts`**

```ts
/// <reference types="vitest/config" />
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  base: process.env.VITE_BASE ?? '/',
  plugins: [react(), tailwindcss()],
  test: {
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    coverage: {
      provider: 'v8',
      include: ['src/domain/**/*.ts'],
      exclude: ['src/domain/**/*.test.ts'],
      thresholds: { lines: 100, branches: 100, functions: 100, statements: 100 },
    },
  },
});
```

- [ ] **Step 5: Créer `index.html`**

```html
<!doctype html>
<html lang="fr">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover" />
    <meta name="theme-color" content="#F3F7F5" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#05080F" media="(prefers-color-scheme: dark)" />
    <title>NutriSuivi</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

- [ ] **Step 6: Créer `src/vite-env.d.ts` et `src/test/setup.ts`**

`src/vite-env.d.ts` :
```ts
/// <reference types="vite/client" />
```

`src/test/setup.ts` :
```ts
import '@testing-library/jest-dom/vitest';
```

- [ ] **Step 7: Écrire le test de fumée (qui échoue)**

`src/app/App.test.tsx` :
```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App', () => {
  it('affiche le titre de l’application', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'NutriSuivi' })).toBeInTheDocument();
  });
});
```

- [ ] **Step 8: Lancer le test pour vérifier qu'il échoue**

Run: `npm test`
Expected: FAIL — `Failed to resolve import "./App"`.

- [ ] **Step 9: Implémenter `App` et `main.tsx`**

`src/app/App.tsx` :
```tsx
export function App() {
  return (
    <main>
      <h1>NutriSuivi</h1>
    </main>
  );
}
```

`src/main.tsx` :
```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 10: Vérifier tests, typecheck et build**

Run: `npm test`
Expected: PASS — `1 passed`.

Run: `npm run build`
Expected: aucune erreur TypeScript, `dist/index.html` généré, `✓ built in …`.

- [ ] **Step 11: Commit**

```bash
git add package.json package-lock.json tsconfig.json vite.config.ts index.html src
git commit -m "chore: squelette Vite + React + TypeScript + Vitest"
```

---

### Task 2: Lint, formatage et pureté du domaine

**Files:**
- Create: `eslint.config.js`, `.prettierrc.json`, `.prettierignore`
- Test: fichier temporaire `src/domain/__lint_probe__.ts` (créé puis supprimé)

- [ ] **Step 1: Créer `eslint.config.js`**

```js
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import tseslint from 'typescript-eslint';

export default tseslint.config(
  { ignores: ['dist', 'coverage', 'docs'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.recommended],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks },
    rules: {
      'react-hooks/rules-of-hooks': 'error',
      'react-hooks/exhaustive-deps': 'warn',
    },
  },
  {
    files: ['src/domain/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['react', 'react-dom', 'react/*', 'react-dom/*', '@supabase/*', '**/data', '**/data/**', '**/features', '**/features/**', '**/ui', '**/ui/**', '**/app', '**/app/**'],
              message: 'src/domain doit rester pur : aucune dépendance au framework, aux données ou à l’UI.',
            },
          ],
        },
      ],
    },
  },
);
```

- [ ] **Step 2: Créer la configuration Prettier**

`.prettierrc.json` :
```json
{ "singleQuote": true, "semi": true, "printWidth": 100, "trailingComma": "all" }
```

`.prettierignore` :
```
dist
coverage
package-lock.json
docs/design
```

- [ ] **Step 3: Vérifier que la règle de pureté échoue sur une sonde**

Créer `src/domain/__lint_probe__.ts` :
```ts
import { useState } from 'react';
export const probe = useState;
```

Run: `npx eslint src/domain/__lint_probe__.ts`
Expected: FAIL — `'react' import is restricted from being used by a pattern. src/domain doit rester pur…`

- [ ] **Step 4: Supprimer la sonde et lancer le lint complet**

Run (bash) : `rm src/domain/__lint_probe__.ts && npm run lint`
Expected: aucune erreur, aucune sortie de lint.

- [ ] **Step 5: Formater et commit**

```bash
npm run format
git add eslint.config.js .prettierrc.json .prettierignore src
git commit -m "chore: ESLint, Prettier et règle de pureté du domaine"
```

---

### Task 3: Tokens du design system et polices

**Files:**
- Create: `src/styles/tokens.css`
- Modify: `src/main.tsx` (fichier complet ci-dessous)

- [ ] **Step 1: Créer `src/styles/tokens.css`**

```css
@import 'tailwindcss';

/* Valeurs qui changent entre clair et sombre */
:root {
  color-scheme: light dark;
  --ink: #0b1b17;
  --mut: #5b6b66;
  --line: #e3ece8;
  --card: #ffffff;
  --bg: #f3f7f5;
  --track: #eef3f1;
  --status-ok-bg: #d6f5e8;
  --status-ok-ink: #047857;
  --status-mid-bg: #ffefc7;
  --status-mid-ink: #92400e;
  --status-bad-bg: #ffdce4;
  --status-bad-ink: #be123c;
  --status-none-bg: #eef3f1;
  --status-none-ink: #5b6b66;
  --halo-a: #d9f7ea;
  --halo-b: #ffe7dd;
}

@media (prefers-color-scheme: dark) {
  :root {
    --ink: #f2f6f5;
    --mut: #8c9aa6;
    --line: #1c2636;
    --card: #111827;
    --bg: #05080f;
    --track: #1c2636;
    --status-ok-bg: rgb(16 185 129 / 0.18);
    --status-ok-ink: #6ee7b7;
    --status-mid-bg: rgb(245 158 11 / 0.18);
    --status-mid-ink: #fcd34d;
    --status-bad-bg: rgb(255 61 110 / 0.18);
    --status-bad-ink: #fda4af;
    --status-none-bg: #1c2636;
    --status-none-ink: #8c9aa6;
    --halo-a: rgb(16 185 129 / 0.22);
    --halo-b: rgb(255 61 110 / 0.18);
  }
}

@theme {
  --font-head: 'Bricolage Grotesque Variable', system-ui, sans-serif;
  --font-body: 'Manrope Variable', system-ui, sans-serif;
  --color-brand-from: #34d399;
  --color-brand-to: #0d9488;
  --color-status-ok: #10b981;
  --color-status-mid: #f59e0b;
  --color-status-bad: #ff3d6e;
  --color-status-none: #c9d6d1;
  --radius-card: 24px;
  --radius-tile: 20px;
  --radius-control: 14px;
  --shadow-card: 0 1px 2px rgb(11 27 23 / 0.05), 0 8px 24px -12px rgb(11 27 23 / 0.12);
}

@theme inline {
  --color-ink: var(--ink);
  --color-mut: var(--mut);
  --color-line: var(--line);
  --color-card: var(--card);
  --color-bg: var(--bg);
  --color-track: var(--track);
  --color-status-ok-bg: var(--status-ok-bg);
  --color-status-ok-ink: var(--status-ok-ink);
  --color-status-mid-bg: var(--status-mid-bg);
  --color-status-mid-ink: var(--status-mid-ink);
  --color-status-bad-bg: var(--status-bad-bg);
  --color-status-bad-ink: var(--status-bad-ink);
  --color-status-none-bg: var(--status-none-bg);
  --color-status-none-ink: var(--status-none-ink);
}

html,
body {
  background:
    radial-gradient(120% 60% at 0% 0%, var(--halo-a) 0%, transparent 60%),
    radial-gradient(90% 50% at 100% 10%, var(--halo-b) 0%, transparent 55%),
    var(--bg);
  background-attachment: fixed;
  color: var(--ink);
  font-family: 'Manrope Variable', system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
  -webkit-tap-highlight-color: transparent;
}

@media (prefers-color-scheme: dark) {
  .shadow-card {
    box-shadow: 0 0 0 1px rgb(255 255 255 / 0.06);
  }
}

/* Anneaux : tracé animé, coupé si l'utilisateur réduit les animations */
.ring-arc {
  animation: ring-draw 1.1s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
}
@keyframes ring-draw {
  from {
    stroke-dashoffset: var(--c);
  }
}
@media (prefers-reduced-motion: reduce) {
  .ring-arc {
    animation: none;
  }
}
```

- [ ] **Step 2: Remplacer `src/main.tsx`**

```tsx
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bricolage-grotesque';
import '@fontsource-variable/manrope';
import './styles/tokens.css';
import { App } from './app/App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
```

- [ ] **Step 3: Vérifier le build et le rendu**

Run: `npm run build`
Expected: succès. `dist/assets/` contient un fichier `.css` et des fichiers de police `.woff2` (bricolage-grotesque…, manrope…).

Run: `npm run dev`, ouvrir `http://localhost:5173`.
Expected: fond clair légèrement teinté menthe/pêche, titre « NutriSuivi » en Manrope. En mode sombre du système, fond quasi noir. Arrêter le serveur (Ctrl+C).

- [ ] **Step 4: Commit**

```bash
git add src/styles/tokens.css src/main.tsx
git commit -m "feat(ui): tokens du design system clair/sombre et polices auto-hébergées"
```

---

### Task 4: `domain/nutrients` — types, arrondis, somme, moyenne

**Files:**
- Create: `src/domain/nutrients.ts`
- Test: `src/domain/nutrients.test.ts`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/domain/nutrients.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import {
  ALL_NUTRIENTS,
  averageNutrients,
  emptyNutrients,
  NUTRIENT_LABELS,
  roundNutrient,
  sumNutrients,
  withValue,
} from './nutrients';

describe('roundNutrient', () => {
  it('arrondit les kcal à l’unité', () => {
    expect(roundNutrient('kcal', 220.2)).toBe(220);
    expect(roundNutrient('kcal', 220.5)).toBe(221);
  });
  it('arrondit les grammes à 0,1 en absorbant les erreurs flottantes', () => {
    expect(roundNutrient('protein', 8.100000000000001)).toBe(8.1);
    expect(roundNutrient('fat', 4.25)).toBe(4.3);
    expect(roundNutrient('salt', 1.04)).toBe(1);
  });
});

describe('emptyNutrients', () => {
  it('renvoie les 8 nutriments à zéro', () => {
    expect(emptyNutrients()).toEqual({
      kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugars: 0, salt: 0, sat_fat: 0,
    });
  });
});

describe('sumNutrients', () => {
  it('additionne, compte les nutriments absents ou nuls comme 0 et arrondit', () => {
    expect(
      sumNutrients([
        { kcal: 100, protein: 1.1, fat: 2, carbs: 3, sugars: null },
        { kcal: 50, protein: 2.2, fat: 0, carbs: 1, fiber: 2 },
      ]),
    ).toEqual({ kcal: 150, protein: 3.3, fat: 2, carbs: 4, fiber: 2, sugars: 0, salt: 0, sat_fat: 0 });
  });
  it('renvoie zéro partout pour une liste vide', () => {
    expect(sumNutrients([])).toEqual(emptyNutrients());
  });
});

describe('averageNutrients', () => {
  it('renvoie null pour une liste vide', () => {
    expect(averageNutrients([])).toBeNull();
  });
  it('calcule la moyenne arrondie de chaque nutriment', () => {
    expect(
      averageNutrients([
        { kcal: 1610, protein: 100, fat: 55, carbs: 180 },
        { kcal: 1721, protein: 90, fat: 50, carbs: 175.5 },
      ]),
    ).toEqual({ kcal: 1666, protein: 95, fat: 52.5, carbs: 177.8, fiber: 0, sugars: 0, salt: 0, sat_fat: 0 });
  });
});

describe('withValue', () => {
  it('renvoie une copie avec la valeur remplacée', () => {
    const base = { kcal: 100, protein: 1, fat: 2, carbs: 3 };
    const next = withValue(base, 'protein', 9);
    expect(next).toEqual({ kcal: 100, protein: 9, fat: 2, carbs: 3 });
    expect(base.protein).toBe(1);
  });
});

describe('catalogue des nutriments', () => {
  it('liste les nutriments de base puis supplémentaires, tous libellés en français', () => {
    expect(ALL_NUTRIENTS).toEqual(['kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugars', 'salt', 'sat_fat']);
    expect(NUTRIENT_LABELS.protein).toBe('Protéines');
    expect(NUTRIENT_LABELS.sat_fat).toBe('AG saturés');
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/domain/nutrients.test.ts`
Expected: FAIL — `Failed to resolve import "./nutrients"`.

- [ ] **Step 3: Implémenter `src/domain/nutrients.ts`**

```ts
export const BASE_NUTRIENTS = ['kcal', 'protein', 'fat', 'carbs'] as const;
export const EXTRA_NUTRIENTS = ['fiber', 'sugars', 'salt', 'sat_fat'] as const;
export const ALL_NUTRIENTS = [...BASE_NUTRIENTS, ...EXTRA_NUTRIENTS] as const;

export type BaseNutrient = (typeof BASE_NUTRIENTS)[number];
export type ExtraNutrient = (typeof EXTRA_NUTRIENTS)[number];
export type NutrientKey = BaseNutrient | ExtraNutrient;

/** Valeurs nutritionnelles : kcal en kcal, le reste en grammes. Un supplément inconnu vaut null ou est absent. */
export type Nutrients = Record<BaseNutrient, number> & Partial<Record<ExtraNutrient, number | null>>;

export const NUTRIENT_LABELS: Record<NutrientKey, string> = {
  kcal: 'Énergie',
  protein: 'Protéines',
  fat: 'Lipides',
  carbs: 'Glucides',
  fiber: 'Fibres',
  sugars: 'Sucres',
  salt: 'Sel',
  sat_fat: 'AG saturés',
};

export function roundNutrient(key: NutrientKey, value: number): number {
  if (key === 'kcal') return Math.round(value);
  return Math.round((value + Number.EPSILON) * 10) / 10;
}

export function emptyNutrients(): Nutrients {
  return { kcal: 0, protein: 0, fat: 0, carbs: 0, fiber: 0, sugars: 0, salt: 0, sat_fat: 0 };
}

export function sumNutrients(list: readonly Nutrients[]): Nutrients {
  const total = emptyNutrients() as Record<NutrientKey, number>;
  for (const item of list) {
    for (const key of ALL_NUTRIENTS) total[key] += item[key] ?? 0;
  }
  for (const key of ALL_NUTRIENTS) total[key] = roundNutrient(key, total[key]);
  return total;
}

export function averageNutrients(list: readonly Nutrients[]): Nutrients | null {
  if (list.length === 0) return null;
  const total = sumNutrients(list) as Record<NutrientKey, number>;
  const average = emptyNutrients() as Record<NutrientKey, number>;
  for (const key of ALL_NUTRIENTS) average[key] = roundNutrient(key, total[key] / list.length);
  return average;
}

export function withValue(values: Nutrients, key: NutrientKey, value: number | null): Nutrients {
  return { ...values, [key]: value } as Nutrients;
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/domain/nutrients.test.ts`
Expected: PASS — `9 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/nutrients.ts src/domain/nutrients.test.ts
git commit -m "feat(domain): nutriments, arrondis, somme et moyenne"
```

---

### Task 5: `domain/portion` — valeurs d'un aliment et corrections manuelles

**Files:**
- Create: `src/domain/portion.ts`
- Test: `src/domain/portion.test.ts`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/domain/portion.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import type { Nutrients } from './nutrients';
import { changeQuantity, computePortion, createPortionLine, overrideValue, resetValue } from './portion';

const OATS: Nutrients = { kcal: 367, protein: 13.5, fat: 7, carbs: 59, fiber: 10, sugars: null };

describe('computePortion', () => {
  it('calcule les valeurs pour la quantité (60 g de flocons d’avoine)', () => {
    expect(computePortion(OATS, 60)).toEqual({
      kcal: 220, protein: 8.1, fat: 4.2, carbs: 35.4, fiber: 6, sugars: null,
    });
  });
  it('renvoie zéro pour 0 g et omet les suppléments absents de l’aliment', () => {
    expect(computePortion({ kcal: 100, protein: 1, fat: 1, carbs: 1 }, 0)).toEqual({
      kcal: 0, protein: 0, fat: 0, carbs: 0,
    });
  });
});

describe('PortionLine', () => {
  it('crée une ligne non corrigée', () => {
    expect(createPortionLine(OATS, 60)).toEqual({
      quantityG: 60, values: computePortion(OATS, 60), overridden: [],
    });
  });

  it('enregistre une correction manuelle arrondie, sans doublon', () => {
    const line = overrideValue(overrideValue(createPortionLine(OATS, 60), 'protein', 9.04), 'protein', 9);
    expect(line.values.protein).toBe(9);
    expect(line.overridden).toEqual(['protein']);
  });

  it('recalcule à la nouvelle quantité sauf les valeurs corrigées, sans muter l’original', () => {
    const corrected = overrideValue(createPortionLine(OATS, 60), 'protein', 9);
    const next = changeQuantity(corrected, OATS, 100);
    expect(next).toEqual({
      quantityG: 100,
      values: { kcal: 367, protein: 9, fat: 7, carbs: 59, fiber: 10, sugars: null },
      overridden: ['protein'],
    });
    expect(corrected.quantityG).toBe(60);
    expect(corrected.values.kcal).toBe(220);
  });

  it('rétablit le calcul automatique d’une valeur corrigée', () => {
    const corrected = overrideValue(createPortionLine(OATS, 60), 'protein', 9);
    expect(resetValue(corrected, OATS, 'protein')).toEqual(createPortionLine(OATS, 60));
  });

  it('rétablir un supplément inconnu de l’aliment le remet à null', () => {
    const food: Nutrients = { kcal: 100, protein: 1, fat: 1, carbs: 1 };
    const corrected = overrideValue(createPortionLine(food, 100), 'salt', 2);
    expect(resetValue(corrected, food, 'salt').values.salt).toBeNull();
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/domain/portion.test.ts`
Expected: FAIL — `Failed to resolve import "./portion"`.

- [ ] **Step 3: Implémenter `src/domain/portion.ts`**

```ts
import { ALL_NUTRIENTS, type NutrientKey, type Nutrients, roundNutrient, withValue } from './nutrients';

/** Une ligne de repas issue d'un aliment : quantité, valeurs finales et nutriments corrigés à la main. */
export interface PortionLine {
  quantityG: number;
  values: Nutrients;
  overridden: NutrientKey[];
}

/** Valeurs pour `quantityG` grammes d'un aliment décrit pour 100 g. */
export function computePortion(per100g: Nutrients, quantityG: number): Nutrients {
  const result: Partial<Record<NutrientKey, number | null>> = {};
  for (const key of ALL_NUTRIENTS) {
    const value = per100g[key];
    if (value === undefined) continue;
    result[key] = value === null ? null : roundNutrient(key, (value * quantityG) / 100);
  }
  return result as Nutrients;
}

export function createPortionLine(per100g: Nutrients, quantityG: number): PortionLine {
  return { quantityG, values: computePortion(per100g, quantityG), overridden: [] };
}

export function overrideValue(line: PortionLine, key: NutrientKey, value: number): PortionLine {
  return {
    quantityG: line.quantityG,
    values: withValue(line.values, key, roundNutrient(key, value)),
    overridden: line.overridden.includes(key) ? [...line.overridden] : [...line.overridden, key],
  };
}

export function changeQuantity(line: PortionLine, per100g: Nutrients, quantityG: number): PortionLine {
  let values = computePortion(per100g, quantityG);
  // Une valeur corrigée est toujours un nombre (posée par overrideValue).
  for (const key of line.overridden) values = withValue(values, key, line.values[key] as number);
  return { quantityG, values, overridden: [...line.overridden] };
}

export function resetValue(line: PortionLine, per100g: Nutrients, key: NutrientKey): PortionLine {
  const computed = computePortion(per100g, line.quantityG);
  return {
    quantityG: line.quantityG,
    values: withValue(line.values, key, computed[key] ?? null),
    overridden: line.overridden.filter((k) => k !== key),
  };
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/domain/portion.test.ts`
Expected: PASS — `7 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/portion.ts src/domain/portion.test.ts
git commit -m "feat(domain): calcul des portions et corrections manuelles"
```

---

### Task 6: `domain/quickEntry` — suggestion de kcal

**Files:**
- Create: `src/domain/quickEntry.ts`
- Test: `src/domain/quickEntry.test.ts`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/domain/quickEntry.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { suggestKcal } from './quickEntry';

describe('suggestKcal', () => {
  it('applique 4 kcal/g pour P et G, 9 kcal/g pour L', () => {
    expect(suggestKcal({ protein: 40, fat: 35, carbs: 90 })).toBe(835);
  });
  it('compte les macros manquantes comme 0', () => {
    expect(suggestKcal({ protein: 10 })).toBe(40);
    expect(suggestKcal({ fat: 10 })).toBe(90);
    expect(suggestKcal({ carbs: 10 })).toBe(40);
  });
  it('arrondit à l’unité', () => {
    expect(suggestKcal({ protein: 1.1, fat: 1.1, carbs: 1.1 })).toBe(19);
  });
  it('ne suggère rien si aucune macro n’est renseignée', () => {
    expect(suggestKcal({})).toBeNull();
    expect(suggestKcal({ protein: null, fat: null, carbs: null })).toBeNull();
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/domain/quickEntry.test.ts`
Expected: FAIL — `Failed to resolve import "./quickEntry"`.

- [ ] **Step 3: Implémenter `src/domain/quickEntry.ts`**

```ts
export interface MacroInput {
  protein?: number | null;
  fat?: number | null;
  carbs?: number | null;
}

/** Suggestion d'énergie pour une saisie rapide : 4·P + 9·L + 4·G, ou null si aucune macro. */
export function suggestKcal({ protein, fat, carbs }: MacroInput): number | null {
  if (protein == null && fat == null && carbs == null) return null;
  return Math.round(4 * (protein ?? 0) + 9 * (fat ?? 0) + 4 * (carbs ?? 0));
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/domain/quickEntry.test.ts`
Expected: PASS — `4 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/quickEntry.ts src/domain/quickEntry.test.ts
git commit -m "feat(domain): suggestion de kcal pour la saisie rapide"
```

---

### Task 7: `domain/period` — dates ISO, semaines et mois

**Files:**
- Create: `src/domain/period.ts`
- Test: `src/domain/period.test.ts`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/domain/period.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { addDaysIso, daysOf, monthOf, periodOf, shiftPeriod, toIsoDate, weekOf } from './period';

describe('dates ISO', () => {
  it('formate une date locale en yyyy-MM-dd', () => {
    expect(toIsoDate(new Date(2026, 11, 8, 23, 30))).toBe('2026-12-08');
  });
  it('ajoute ou retire des jours en traversant les mois', () => {
    expect(addDaysIso('2026-12-01', -1)).toBe('2026-11-30');
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('weekOf', () => {
  it('commence le lundi et finit le dimanche', () => {
    expect(weekOf('2026-12-08')).toEqual({ kind: 'week', start: '2026-12-07', end: '2026-12-13' });
    expect(weekOf('2026-12-13')).toEqual({ kind: 'week', start: '2026-12-07', end: '2026-12-13' });
  });
});

describe('monthOf', () => {
  it('couvre le mois civil, années bissextiles comprises', () => {
    expect(monthOf('2026-02-10')).toEqual({ kind: 'month', start: '2026-02-01', end: '2026-02-28' });
    expect(monthOf('2028-02-10').end).toBe('2028-02-29');
    expect(monthOf('2026-12-08').end).toBe('2026-12-31');
  });
});

describe('periodOf', () => {
  it('choisit la semaine ou le mois', () => {
    expect(periodOf('week', '2026-12-08')).toEqual(weekOf('2026-12-08'));
    expect(periodOf('month', '2026-12-08')).toEqual(monthOf('2026-12-08'));
  });
});

describe('shiftPeriod', () => {
  it('décale une semaine', () => {
    expect(shiftPeriod(weekOf('2026-12-08'), -1)).toEqual({ kind: 'week', start: '2026-11-30', end: '2026-12-06' });
  });
  it('décale un mois', () => {
    expect(shiftPeriod(monthOf('2026-12-08'), 1)).toEqual({ kind: 'month', start: '2027-01-01', end: '2027-01-31' });
  });
});

describe('daysOf', () => {
  it('liste chaque jour de la période', () => {
    expect(daysOf(weekOf('2026-12-08'))).toEqual([
      '2026-12-07', '2026-12-08', '2026-12-09', '2026-12-10', '2026-12-11', '2026-12-12', '2026-12-13',
    ]);
    expect(daysOf(monthOf('2026-02-01'))).toHaveLength(28);
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/domain/period.test.ts`
Expected: FAIL — `Failed to resolve import "./period"`.

- [ ] **Step 3: Implémenter `src/domain/period.ts`**

```ts
import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

/** Date locale au format yyyy-MM-dd (comparable lexicographiquement). */
export type IsoDate = string;
export type PeriodKind = 'week' | 'month';
export interface Period {
  kind: PeriodKind;
  start: IsoDate;
  end: IsoDate;
}

const WEEK = { weekStartsOn: 1 } as const;

export function toIsoDate(date: Date): IsoDate {
  return format(date, 'yyyy-MM-dd');
}

export function fromIsoDate(date: IsoDate): Date {
  return parseISO(date);
}

export function addDaysIso(date: IsoDate, days: number): IsoDate {
  return toIsoDate(addDays(fromIsoDate(date), days));
}

export function weekOf(date: IsoDate): Period {
  const d = fromIsoDate(date);
  return { kind: 'week', start: toIsoDate(startOfWeek(d, WEEK)), end: toIsoDate(endOfWeek(d, WEEK)) };
}

export function monthOf(date: IsoDate): Period {
  const d = fromIsoDate(date);
  return { kind: 'month', start: toIsoDate(startOfMonth(d)), end: toIsoDate(endOfMonth(d)) };
}

export function periodOf(kind: PeriodKind, date: IsoDate): Period {
  return kind === 'week' ? weekOf(date) : monthOf(date);
}

export function shiftPeriod(period: Period, delta: number): Period {
  const start = fromIsoDate(period.start);
  return period.kind === 'week'
    ? weekOf(toIsoDate(addWeeks(start, delta)))
    : monthOf(toIsoDate(addMonths(start, delta)));
}

export function daysOf(period: Period): IsoDate[] {
  return eachDayOfInterval({ start: fromIsoDate(period.start), end: fromIsoDate(period.end) }).map(toIsoDate);
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/domain/period.test.ts`
Expected: PASS — `8 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/period.ts src/domain/period.test.ts
git commit -m "feat(domain): périodes semaine (lundi) et mois"
```

---

### Task 8: `domain/goals` — objectif en vigueur

**Files:**
- Create: `src/domain/goals.ts`
- Test: `src/domain/goals.test.ts`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/domain/goals.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { goalForDate, type Goal } from './goals';

const NOV: Goal = { effectiveFrom: '2026-11-01', values: { kcal: 1800, protein: 110, fat: 60, carbs: 200 } };
const DEC: Goal = { effectiveFrom: '2026-12-01', values: { kcal: 1650, protein: 100, fat: 55, carbs: 180 } };
const GOALS = [DEC, NOV]; // volontairement non trié

describe('goalForDate', () => {
  it('renvoie null sans objectif', () => {
    expect(goalForDate([], '2026-12-08')).toBeNull();
  });
  it('prend le plus récent objectif dont la date d’effet est passée', () => {
    expect(goalForDate(GOALS, '2026-12-08')).toBe(DEC);
    expect(goalForDate(GOALS, '2026-11-30')).toBe(NOV);
  });
  it('inclut le jour même de la date d’effet', () => {
    expect(goalForDate(GOALS, '2026-12-01')).toBe(DEC);
  });
  it('utilise le premier objectif pour un jour antérieur à tous', () => {
    expect(goalForDate(GOALS, '2026-10-15')).toBe(NOV);
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/domain/goals.test.ts`
Expected: FAIL — `Failed to resolve import "./goals"`.

- [ ] **Step 3: Implémenter `src/domain/goals.ts`**

```ts
import type { Nutrients } from './nutrients';
import type { IsoDate } from './period';

export interface Goal {
  effectiveFrom: IsoDate;
  values: Nutrients;
}

/** Objectif en vigueur à `date` ; avant le tout premier objectif, ce premier objectif s'applique. */
export function goalForDate(goals: readonly Goal[], date: IsoDate): Goal | null {
  if (goals.length === 0) return null;
  const sorted = [...goals].sort((a, b) => a.effectiveFrom.localeCompare(b.effectiveFrom));
  let current = sorted[0];
  for (const goal of sorted) if (goal.effectiveFrom <= date) current = goal;
  return current;
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/domain/goals.test.ts`
Expected: PASS — `4 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/goals.ts src/domain/goals.test.ts
git commit -m "feat(domain): objectif en vigueur à une date"
```

---

### Task 9: `domain/dayStatus` — statut d'un jour

**Files:**
- Create: `src/domain/dayStatus.ts`
- Test: `src/domain/dayStatus.test.ts`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/domain/dayStatus.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import type { Nutrients } from './nutrients';
import { dayStatus, DEFAULT_TOLERANCES, deviationPct } from './dayStatus';

const GOAL: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
const day = (over: Partial<Nutrients>): Nutrients => ({ ...GOAL, ...over });

describe('deviationPct', () => {
  it('mesure l’écart relatif en %', () => {
    expect(deviationPct(1815, 1650)).toBe(10);
    expect(deviationPct(1485, 1650)).toBe(10);
  });
  it('gère un objectif nul', () => {
    expect(deviationPct(0, 0)).toBe(0);
    expect(deviationPct(5, 0)).toBe(Number.POSITIVE_INFINITY);
  });
});

describe('dayStatus', () => {
  it('a des tolérances par défaut de 10 % (kcal) et 15 % (macros)', () => {
    expect(DEFAULT_TOLERANCES).toEqual({ kcalPct: 10, macroPct: 15 });
  });
  it('est vide sans saisie, quelles que soient les valeurs', () => {
    expect(dayStatus(day({}), GOAL, 0)).toBe('empty');
  });
  it('respecte exactement les bornes kcal (10 % / 20 %)', () => {
    expect(dayStatus(day({ kcal: 1815 }), GOAL, 3)).toBe('on_target');
    expect(dayStatus(day({ kcal: 1485 }), GOAL, 3)).toBe('on_target');
    expect(dayStatus(day({ kcal: 1817 }), GOAL, 3)).toBe('close');
    expect(dayStatus(day({ kcal: 1980 }), GOAL, 3)).toBe('close');
    expect(dayStatus(day({ kcal: 1982 }), GOAL, 3)).toBe('off_target');
  });
  it('respecte exactement les bornes macros (15 % / 30 %)', () => {
    expect(dayStatus(day({ protein: 115 }), GOAL, 3)).toBe('on_target');
    expect(dayStatus(day({ protein: 116 }), GOAL, 3)).toBe('close');
    expect(dayStatus(day({ carbs: 234 }), GOAL, 3)).toBe('close');
    expect(dayStatus(day({ fat: 72 }), GOAL, 3)).toBe('off_target');
  });
  it('utilise des tolérances personnalisées', () => {
    expect(dayStatus(day({ kcal: 1733 }), GOAL, 3, { kcalPct: 5, macroPct: 5 })).toBe('close');
  });
  it('ignore les nutriments supplémentaires', () => {
    expect(dayStatus(day({ fiber: 0 }), { ...GOAL, fiber: 30 }, 3)).toBe('on_target');
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/domain/dayStatus.test.ts`
Expected: FAIL — `Failed to resolve import "./dayStatus"`.

- [ ] **Step 3: Implémenter `src/domain/dayStatus.ts`**

```ts
import type { Nutrients } from './nutrients';

export type DayStatus = 'empty' | 'on_target' | 'close' | 'off_target';

export interface Tolerances {
  /** Écart maximal sur les kcal, en % de l'objectif. */
  kcalPct: number;
  /** Écart maximal sur chaque macro (P, L, G), en % de l'objectif. */
  macroPct: number;
}

export const DEFAULT_TOLERANCES: Tolerances = { kcalPct: 10, macroPct: 15 };

const MACROS = ['protein', 'fat', 'carbs'] as const;
const EPSILON = 1e-9;

export function deviationPct(actual: number, target: number): number {
  if (target <= 0) return actual === 0 ? 0 : Number.POSITIVE_INFINITY;
  return (Math.abs(actual - target) * 100) / target;
}

/** Statut d'une journée : vert dans les tolérances, orange dans le double, rouge au-delà. */
export function dayStatus(
  totals: Nutrients,
  goal: Nutrients,
  entriesCount: number,
  tolerances: Tolerances = DEFAULT_TOLERANCES,
): DayStatus {
  if (entriesCount === 0) return 'empty';
  const within = (factor: number) =>
    deviationPct(totals.kcal, goal.kcal) <= tolerances.kcalPct * factor + EPSILON &&
    MACROS.every((key) => deviationPct(totals[key], goal[key]) <= tolerances.macroPct * factor + EPSILON);
  if (within(1)) return 'on_target';
  if (within(2)) return 'close';
  return 'off_target';
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/domain/dayStatus.test.ts`
Expected: PASS — `8 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/dayStatus.ts src/domain/dayStatus.test.ts
git commit -m "feat(domain): statut d'une journée selon les tolérances"
```

---

### Task 10: `domain/stats` — évaluation des jours, bilan, séries

**Files:**
- Create: `src/domain/stats.ts`
- Test: `src/domain/stats.test.ts`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/domain/stats.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import type { Nutrients } from './nutrients';
import { daysOf, weekOf } from './period';
import {
  bestStreak,
  currentStreak,
  energySplit,
  evaluateDays,
  summarizePeriod,
  type DaySummary,
} from './stats';

const GOAL: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
const summary = (day: string, kcal: number): DaySummary => ({
  day,
  totals: { kcal, protein: 100, fat: 55, carbs: 180 },
  entriesCount: 3,
  goal: GOAL,
});

// Semaine du 30 nov. au 6 déc. 2026, entièrement passée au 8 déc.
// 1610 vert, 1720 vert, 1480 orange, 1655 vert, 2050 rouge, (5 déc. vide), 1600 vert
const PAST_WEEK = daysOf(weekOf('2026-11-30'));
const PAST_SUMMARIES = [
  summary('2026-11-30', 1610),
  summary('2026-12-01', 1720),
  summary('2026-12-02', 1480),
  summary('2026-12-03', 1655),
  summary('2026-12-04', 2050),
  summary('2026-12-06', 1600),
];

describe('evaluateDays', () => {
  it('attribue un statut à chaque jour, vide si non saisi', () => {
    const evals = evaluateDays(PAST_WEEK, PAST_SUMMARIES, '2026-12-08');
    expect(evals.map((e) => e.status)).toEqual([
      'on_target', 'on_target', 'close', 'on_target', 'off_target', 'empty', 'on_target',
    ]);
    expect(evals[5]).toEqual({
      day: '2026-12-05', status: 'empty', inProgress: false, future: false, totals: null, goal: null,
    });
  });
  it('marque le jour en cours et les jours futurs', () => {
    const evals = evaluateDays(daysOf(weekOf('2026-12-08')), [summary('2026-12-08', 900)], '2026-12-08');
    expect(evals[1]).toMatchObject({ day: '2026-12-08', status: 'off_target', inProgress: true, future: false });
    expect(evals[2]).toMatchObject({ day: '2026-12-09', status: 'empty', future: true });
  });
  it('applique les tolérances fournies', () => {
    const evals = evaluateDays(['2026-12-01'], [summary('2026-12-01', 1720)], '2026-12-08', {
      kcalPct: 3,
      macroPct: 15,
    });
    expect(evals[0].status).toBe('close');
  });
});

describe('summarizePeriod', () => {
  it('compte les jours saisis et terminés, et calcule taux, moyennes et répartitions', () => {
    const stats = summarizePeriod(evaluateDays(PAST_WEEK, PAST_SUMMARIES, '2026-12-08'));
    expect(stats.loggedDays).toBe(6);
    expect(stats.onTargetDays).toBe(4);
    expect(stats.rate).toBeCloseTo(4 / 6);
    expect(stats.averages).toMatchObject({ kcal: 1686, protein: 100, fat: 55, carbs: 180 });
    expect(stats.averageGoal).toMatchObject(GOAL);
    expect(stats.realSplit).toEqual({ protein: 25, fat: 31, carbs: 44 });
    expect(stats.targetSplit).toEqual({ protein: 25, fat: 31, carbs: 44 });
    expect(stats.bestStreak).toBe(2);
  });
  it('exclut le jour en cours et les jours futurs', () => {
    const evals = evaluateDays(
      daysOf(weekOf('2026-12-08')),
      [summary('2026-12-07', 1650), summary('2026-12-08', 900)],
      '2026-12-08',
    );
    const stats = summarizePeriod(evals);
    expect(stats.loggedDays).toBe(1);
    expect(stats.onTargetDays).toBe(1);
    expect(stats.rate).toBe(1);
  });
  it('renvoie des valeurs nulles sans jour comptabilisable', () => {
    const stats = summarizePeriod(evaluateDays(daysOf(weekOf('2026-12-14')), [], '2026-12-08'));
    expect(stats).toEqual({
      loggedDays: 0, onTargetDays: 0, rate: null, averages: null, averageGoal: null,
      realSplit: null, targetSplit: null, bestStreak: 0,
    });
  });
});

describe('séries', () => {
  it('bestStreak ignore le jour en cours et le futur', () => {
    const evals = evaluateDays(
      daysOf(weekOf('2026-12-08')),
      [summary('2026-12-07', 1650), summary('2026-12-08', 1650)],
      '2026-12-08',
    );
    expect(bestStreak(evals)).toBe(1);
  });
  it('currentStreak compte les jours verts consécutifs jusqu’à hier', () => {
    const evals = evaluateDays(PAST_WEEK, PAST_SUMMARIES, '2026-12-08');
    expect(currentStreak(evals, '2026-12-07')).toBe(1); // 6 déc. vert, 5 déc. vide
    expect(currentStreak(evals, '2026-12-02')).toBe(2); // 1er déc. et 30 nov. verts
    expect(currentStreak(evals, '2026-12-08')).toBe(0); // 7 déc. absent de la liste
  });
});

describe('energySplit', () => {
  it('répartit l’énergie des macros en % (total 100)', () => {
    expect(energySplit(GOAL)).toEqual({ protein: 25, fat: 31, carbs: 44 });
  });
  it('renvoie null sans énergie', () => {
    expect(energySplit({ kcal: 0, protein: 0, fat: 0, carbs: 0 })).toBeNull();
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/domain/stats.test.ts`
Expected: FAIL — `Failed to resolve import "./stats"`.

- [ ] **Step 3: Implémenter `src/domain/stats.ts`**

```ts
import { dayStatus, DEFAULT_TOLERANCES, type DayStatus, type Tolerances } from './dayStatus';
import { averageNutrients, type Nutrients } from './nutrients';
import { addDaysIso, type IsoDate } from './period';

/** Agrégat d'un jour saisi, tel que renvoyé par `daily_summaries`. */
export interface DaySummary {
  day: IsoDate;
  totals: Nutrients;
  entriesCount: number;
  goal: Nutrients;
}

export interface DayEvaluation {
  day: IsoDate;
  status: DayStatus;
  inProgress: boolean;
  future: boolean;
  totals: Nutrients | null;
  goal: Nutrients | null;
}

export interface EnergySplit {
  protein: number;
  fat: number;
  carbs: number;
}

export interface PeriodStats {
  loggedDays: number;
  onTargetDays: number;
  rate: number | null;
  averages: Nutrients | null;
  averageGoal: Nutrients | null;
  realSplit: EnergySplit | null;
  targetSplit: EnergySplit | null;
  bestStreak: number;
}

export function evaluateDays(
  days: readonly IsoDate[],
  summaries: readonly DaySummary[],
  today: IsoDate,
  tolerances: Tolerances = DEFAULT_TOLERANCES,
): DayEvaluation[] {
  const byDay = new Map(summaries.map((s) => [s.day, s]));
  return days.map((day) => {
    const s = byDay.get(day);
    return {
      day,
      status: s ? dayStatus(s.totals, s.goal, s.entriesCount, tolerances) : 'empty',
      inProgress: day === today,
      future: day > today,
      totals: s?.totals ?? null,
      goal: s?.goal ?? null,
    };
  });
}

function isCounted(e: DayEvaluation): boolean {
  return e.status !== 'empty' && !e.inProgress && !e.future;
}

/** Part de l'énergie apportée par chaque macro (4/9/4 kcal/g), en % arrondis dont la somme fait 100. */
export function energySplit(values: Nutrients): EnergySplit | null {
  const p = values.protein * 4;
  const f = values.fat * 9;
  const c = values.carbs * 4;
  const total = p + f + c;
  if (total <= 0) return null;
  const protein = Math.round((p * 100) / total);
  const fat = Math.round((f * 100) / total);
  return { protein, fat, carbs: 100 - protein - fat };
}

export function bestStreak(evaluations: readonly DayEvaluation[]): number {
  const sorted = [...evaluations].sort((a, b) => a.day.localeCompare(b.day));
  let best = 0;
  let run = 0;
  for (const e of sorted) {
    if (e.inProgress || e.future) continue;
    run = e.status === 'on_target' ? run + 1 : 0;
    best = Math.max(best, run);
  }
  return best;
}

/** Jours verts consécutifs jusqu'à hier inclus ; un jour absent ou non vert arrête la série. */
export function currentStreak(evaluations: readonly DayEvaluation[], today: IsoDate): number {
  const byDay = new Map(evaluations.map((e) => [e.day, e]));
  let count = 0;
  let day = addDaysIso(today, -1);
  while (byDay.get(day)?.status === 'on_target') {
    count += 1;
    day = addDaysIso(day, -1);
  }
  return count;
}

export function summarizePeriod(evaluations: readonly DayEvaluation[]): PeriodStats {
  const counted = evaluations.filter(isCounted);
  const onTargetDays = counted.filter((e) => e.status === 'on_target').length;
  const averages = averageNutrients(counted.map((e) => e.totals as Nutrients));
  const averageGoal = averageNutrients(counted.map((e) => e.goal as Nutrients));
  return {
    loggedDays: counted.length,
    onTargetDays,
    rate: counted.length > 0 ? onTargetDays / counted.length : null,
    averages,
    averageGoal,
    realSplit: averages ? energySplit(averages) : null,
    targetSplit: averageGoal ? energySplit(averageGoal) : null,
    bestStreak: bestStreak(evaluations),
  };
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/domain/stats.test.ts`
Expected: PASS — `10 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/stats.ts src/domain/stats.test.ts
git commit -m "feat(domain): évaluation des jours, bilan de période et séries"
```

---

### Task 11: `domain/slots` — moments de repas

**Files:**
- Create: `src/domain/slots.ts`
- Test: `src/domain/slots.test.ts`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/domain/slots.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { defaultSlotForTime, MEAL_SLOTS, SLOT_LABELS } from './slots';

const at = (h: number, m: number) => new Date(2026, 11, 8, h, m);

describe('moments de repas', () => {
  it('sont ordonnés et libellés en français', () => {
    expect(MEAL_SLOTS).toEqual(['breakfast', 'lunch', 'dinner', 'snack']);
    expect(SLOT_LABELS).toEqual({
      breakfast: 'Petit-déjeuner', lunch: 'Déjeuner', dinner: 'Dîner', snack: 'Collation',
    });
  });
});

describe('defaultSlotForTime', () => {
  it.each([
    [0, 30, 'breakfast'],
    [10, 29, 'breakfast'],
    [10, 30, 'lunch'],
    [14, 29, 'lunch'],
    [14, 30, 'snack'],
    [17, 59, 'snack'],
    [18, 0, 'dinner'],
    [23, 0, 'dinner'],
  ] as const)('%i:%i → %s', (h, m, slot) => {
    expect(defaultSlotForTime(at(h, m))).toBe(slot);
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/domain/slots.test.ts`
Expected: FAIL — `Failed to resolve import "./slots"`.

- [ ] **Step 3: Implémenter `src/domain/slots.ts`**

```ts
export const MEAL_SLOTS = ['breakfast', 'lunch', 'dinner', 'snack'] as const;
export type MealSlot = (typeof MEAL_SLOTS)[number];

export const SLOT_LABELS: Record<MealSlot, string> = {
  breakfast: 'Petit-déjeuner',
  lunch: 'Déjeuner',
  dinner: 'Dîner',
  snack: 'Collation',
};

/** Moment présélectionné : avant 10 h 30, 10 h 30–14 h 30, 14 h 30–18 h, après 18 h. */
export function defaultSlotForTime(date: Date): MealSlot {
  const minutes = date.getHours() * 60 + date.getMinutes();
  if (minutes < 10 * 60 + 30) return 'breakfast';
  if (minutes < 14 * 60 + 30) return 'lunch';
  if (minutes < 18 * 60) return 'snack';
  return 'dinner';
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/domain/slots.test.ts`
Expected: PASS — `9 passed`.

- [ ] **Step 5: Commit**

```bash
git add src/domain/slots.ts src/domain/slots.test.ts
git commit -m "feat(domain): moments de repas et présélection selon l'heure"
```

---

### Task 12: `ui/format`, couleurs, statuts et composant `Rings`

**Files:**
- Create: `src/ui/format.ts`, `src/ui/nutrientColors.ts`, `src/ui/status.ts`, `src/ui/Rings.tsx`
- Test: `src/ui/format.test.ts`, `src/ui/Rings.test.tsx`

- [ ] **Step 1: Écrire les tests (qui échouent)**

`src/ui/format.test.ts` :
```ts
import { describe, expect, it } from 'vitest';
import { formatNumber, formatNutrient } from './format';

describe('formatNumber', () => {
  it('utilise la virgule décimale et un séparateur de milliers fr-FR', () => {
    expect(formatNumber(8.1, 1)).toBe('8,1');
    expect(formatNumber(1650)).toMatch(/^1[\s\u202f]650$/);
    expect(formatNumber(8.16)).toBe('8');
  });
});

describe('formatNutrient', () => {
  it('formate selon le nutriment et affiche un tiret si inconnu', () => {
    expect(formatNutrient('kcal', 220.4)).toBe('220');
    expect(formatNutrient('protein', 35.4)).toBe('35,4');
    expect(formatNutrient('sugars', null)).toBe('–');
    expect(formatNutrient('salt', undefined)).toBe('–');
  });
});
```

`src/ui/Rings.test.tsx` :
```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { formatNumber } from './format';
import { ringProgress, Rings, type RingDatum } from './Rings';

const DATA: RingDatum[] = [
  { key: 'kcal', label: 'Énergie', unit: 'kcal', value: 1190, target: 1650, from: '#FF8A5B', to: '#FF3D6E' },
  { key: 'protein', label: 'Protéines', unit: 'g', value: 120, target: 100, from: '#B79BFF', to: '#7C3AED' },
];

describe('ringProgress', () => {
  it('borne la progression entre 0 et 1', () => {
    expect(ringProgress(50, 100)).toBe(0.5);
    expect(ringProgress(150, 100)).toBe(1);
    expect(ringProgress(-5, 100)).toBe(0);
  });
  it('gère un objectif nul', () => {
    expect(ringProgress(0, 0)).toBe(0);
    expect(ringProgress(5, 0)).toBe(1);
  });
});

describe('Rings', () => {
  it('expose une description textuelle de chaque anneau', () => {
    render(<Rings data={DATA} />);
    expect(
      screen.getByRole('img', {
        name: `Énergie : ${formatNumber(1190)} sur ${formatNumber(1650)} kcal, Protéines : 120 sur 100 g`,
      }),
    ).toBeInTheDocument();
  });
  it('remplit entièrement un anneau dépassé et partiellement les autres', () => {
    const { container } = render(<Rings data={DATA} />);
    const arcs = container.querySelectorAll('circle.ring-arc');
    expect(arcs).toHaveLength(2);
    expect(Number(arcs[1].getAttribute('stroke-dashoffset'))).toBe(0);
    expect(Number(arcs[0].getAttribute('stroke-dashoffset'))).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 2: Lancer les tests pour vérifier l'échec**

Run: `npx vitest run src/ui`
Expected: FAIL — `Failed to resolve import "./format"` et `"./Rings"`.

- [ ] **Step 3: Implémenter `src/ui/format.ts`**

```ts
import type { NutrientKey } from '../domain/nutrients';

const FORMATTERS = {
  0: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 0 }),
  1: new Intl.NumberFormat('fr-FR', { maximumFractionDigits: 1 }),
} as const;

export function formatNumber(value: number, maxDecimals: 0 | 1 = 0): string {
  return FORMATTERS[maxDecimals].format(value);
}

export function formatNutrient(key: NutrientKey, value: number | null | undefined): string {
  if (value == null) return '–';
  return formatNumber(value, key === 'kcal' ? 0 : 1);
}
```

- [ ] **Step 4: Implémenter `src/ui/nutrientColors.ts` et `src/ui/status.ts`**

`src/ui/nutrientColors.ts` :
```ts
import type { BaseNutrient } from '../domain/nutrients';

/** Dégradés des anneaux et barres, du clair au foncé (spec §7). */
export const NUTRIENT_COLORS: Record<BaseNutrient, { from: string; to: string }> = {
  kcal: { from: '#FF8A5B', to: '#FF3D6E' },
  protein: { from: '#B79BFF', to: '#7C3AED' },
  fat: { from: '#FFD166', to: '#F59E0B' },
  carbs: { from: '#5EDBFF', to: '#0EA5E9' },
};
```

`src/ui/status.ts` :
```ts
import type { DayStatus } from '../domain/dayStatus';

/** Libellé et classes Tailwind d'un statut : la couleur n'est jamais le seul indicateur. */
export const STATUS_STYLE: Record<DayStatus, { label: string; badge: string; dot: string }> = {
  empty: { label: 'Rien saisi', badge: 'bg-status-none-bg text-status-none-ink', dot: 'bg-status-none' },
  on_target: { label: 'Dans la cible', badge: 'bg-status-ok-bg text-status-ok-ink', dot: 'bg-status-ok' },
  close: { label: 'Proche', badge: 'bg-status-mid-bg text-status-mid-ink', dot: 'bg-status-mid' },
  off_target: { label: 'Écart', badge: 'bg-status-bad-bg text-status-bad-ink', dot: 'bg-status-bad' },
};
```

- [ ] **Step 5: Implémenter `src/ui/Rings.tsx`**

```tsx
import { useId, type CSSProperties } from 'react';
import { formatNumber } from './format';

export interface RingDatum {
  key: string;
  label: string;
  unit: string;
  value: number;
  target: number;
  from: string;
  to: string;
}

export function ringProgress(value: number, target: number): number {
  if (target <= 0) return value > 0 ? 1 : 0;
  return Math.min(Math.max(value / target, 0), 1);
}

interface RingsProps {
  data: readonly RingDatum[];
  size?: number;
}

/** Anneaux concentriques façon app Santé : le premier élément est l'anneau extérieur. */
export function Rings({ data, size = 160 }: RingsProps) {
  const uid = useId().replace(/[^a-zA-Z0-9_-]/g, '');
  const stroke = size * 0.085;
  const gap = size * 0.022;
  const center = size / 2;
  const label = data
    .map((d) => `${d.label} : ${formatNumber(d.value)} sur ${formatNumber(d.target)} ${d.unit}`)
    .join(', ');

  return (
    <svg role="img" aria-label={label} width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <defs>
        {data.map((d) => (
          <linearGradient key={d.key} id={`${uid}-${d.key}`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={d.from} />
            <stop offset="1" stopColor={d.to} />
          </linearGradient>
        ))}
      </defs>
      {data.map((d, i) => {
        const radius = center - stroke / 2 - i * (stroke + gap);
        const circumference = 2 * Math.PI * radius;
        const offset = circumference * (1 - ringProgress(d.value, d.target));
        const arcStyle = { '--c': circumference, animationDelay: `${i * 120}ms` } as CSSProperties;
        return (
          <g key={d.key}>
            <circle
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={d.to}
              strokeOpacity={0.14}
              strokeWidth={stroke}
            />
            <circle
              className="ring-arc"
              cx={center}
              cy={center}
              r={radius}
              fill="none"
              stroke={`url(#${uid}-${d.key})`}
              strokeWidth={stroke}
              strokeLinecap="round"
              strokeDasharray={circumference}
              strokeDashoffset={offset}
              transform={`rotate(-90 ${center} ${center})`}
              style={arcStyle}
            />
          </g>
        );
      })}
    </svg>
  );
}
```

- [ ] **Step 6: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/ui`
Expected: PASS — `6 passed`.

- [ ] **Step 7: Commit**

```bash
git add src/ui
git commit -m "feat(ui): formatage fr-FR, couleurs, statuts et anneaux accessibles"
```

---

### Task 13: Aperçu statique de l'écran « Aujourd'hui »

**Files:**
- Modify: `src/app/App.tsx` (remplacement complet)
- Test: `src/app/App.test.tsx` (remplacement complet)

- [ ] **Step 1: Réécrire le test (qui échoue)**

`src/app/App.test.tsx` :
```tsx
import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { App } from './App';

describe('App (aperçu)', () => {
  it('affiche l’écran Aujourd’hui avec les anneaux calculés par le domaine', () => {
    render(<App />);
    expect(screen.getByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    // 60 g de flocons (220 kcal) + déjeuner (618 kcal) = 838 kcal
    expect(screen.getByRole('img', { name: /^Énergie : 838 sur 1[\s\u202f]650 kcal/ })).toBeInTheDocument();
    expect(screen.getByText('812')).toBeInTheDocument(); // kcal restantes
    expect(screen.getByText(/En cours/)).toBeInTheDocument();
  });
  it('affiche une tuile par macro', () => {
    render(<App />);
    for (const label of ['Protéines', 'Lipides', 'Glucides']) {
      expect(screen.getByText(label)).toBeInTheDocument();
    }
  });
});
```

- [ ] **Step 2: Lancer le test pour vérifier l'échec**

Run: `npx vitest run src/app`
Expected: FAIL — `Unable to find an accessible element with the role "heading" and name "Aujourd’hui"`.

- [ ] **Step 3: Réécrire `src/app/App.tsx`**

```tsx
import { dayStatus } from '../domain/dayStatus';
import { NUTRIENT_LABELS, sumNutrients, type Nutrients } from '../domain/nutrients';
import { computePortion } from '../domain/portion';
import { formatNumber, formatNutrient } from '../ui/format';
import { NUTRIENT_COLORS } from '../ui/nutrientColors';
import { Rings, type RingDatum } from '../ui/Rings';
import { STATUS_STYLE } from '../ui/status';

// Données de démonstration : remplacées par les vraies saisies au plan 3.
const GOAL: Nutrients = { kcal: 1650, protein: 100, fat: 55, carbs: 180 };
const OATS_PER_100G: Nutrients = { kcal: 367, protein: 13.5, fat: 7, carbs: 59 };
const LUNCH: Nutrients = { kcal: 618, protein: 52, fat: 14, carbs: 60 };
const MACROS = ['protein', 'fat', 'carbs'] as const;

export function App() {
  const totals = sumNutrients([computePortion(OATS_PER_100G, 60), LUNCH]);
  const status = STATUS_STYLE[dayStatus(totals, GOAL, 2)];
  const remaining = Math.max(GOAL.kcal - totals.kcal, 0);
  const rings: RingDatum[] = [
    { key: 'kcal', label: NUTRIENT_LABELS.kcal, unit: 'kcal', value: totals.kcal, target: GOAL.kcal, ...NUTRIENT_COLORS.kcal },
    ...MACROS.map((key) => ({
      key,
      label: NUTRIENT_LABELS[key],
      unit: 'g',
      value: totals[key],
      target: GOAL[key],
      ...NUTRIENT_COLORS[key],
    })),
  ];

  return (
    <main className="mx-auto flex min-h-dvh max-w-md flex-col gap-4 px-5 pb-10 pt-[max(env(safe-area-inset-top),1.5rem)]">
      <header>
        <p className="text-sm font-semibold text-mut">Aperçu du design system</p>
        <h1 className="font-head text-3xl font-extrabold tracking-tight">Aujourd’hui</h1>
      </header>

      <section className="flex items-center gap-4 rounded-card bg-card p-4 shadow-card">
        <Rings data={rings} size={150} />
        <div>
          <p className="text-xs font-semibold text-mut">Restant</p>
          <p className="font-head text-4xl font-bold leading-none tabular-nums">{formatNumber(remaining)}</p>
          <p className="text-xs font-semibold text-mut">sur {formatNumber(GOAL.kcal)} kcal</p>
          <p className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${status.badge}`}>
            En cours · {status.label}
          </p>
        </div>
      </section>

      <section className="grid grid-cols-3 gap-2.5">
        {MACROS.map((key) => {
          const { from, to } = NUTRIENT_COLORS[key];
          const pct = Math.min((totals[key] / GOAL[key]) * 100, 100);
          return (
            <div key={key} className="rounded-tile bg-card p-3 shadow-card">
              <p className="flex items-center gap-1.5 text-xs font-semibold text-mut">
                <span className="size-2 rounded-full" style={{ background: `linear-gradient(135deg, ${from}, ${to})` }} />
                {NUTRIENT_LABELS[key]}
              </p>
              <p className="mt-1.5 font-head text-xl font-bold tabular-nums">
                {formatNutrient(key, totals[key])}
                <span className="font-body text-xs font-semibold text-mut"> / {formatNumber(GOAL[key])} g</span>
              </p>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-track">
                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: `linear-gradient(90deg, ${from}, ${to})` }} />
              </div>
            </div>
          );
        })}
      </section>
    </main>
  );
}
```

- [ ] **Step 4: Lancer les tests pour vérifier le succès**

Run: `npx vitest run src/app`
Expected: PASS — `2 passed`.

- [ ] **Step 5: Vérification visuelle**

Run: `npm run dev`, ouvrir `http://localhost:5173` en largeur mobile (375 px).
Expected :
- titre « Aujourd’hui » en Bricolage Grotesque ;
- les 4 anneaux en dégradé s'animent au chargement ;
- « 812 » kcal restantes et badge rose « En cours · Écart » ;
- 3 tuiles P/L/G avec barres en dégradé ;
- en mode sombre du système, fond quasi noir et cartes `#111827`.

Arrêter le serveur.

- [ ] **Step 6: Commit**

```bash
git add src/app
git commit -m "feat(app): aperçu statique de l'écran Aujourd'hui"
```

---

### Task 14: Vérification finale du plan 1

**Files:** aucun nouveau fichier.

- [ ] **Step 1: Couverture du domaine**

Run: `npm run test:coverage`
Expected: tous les tests PASS ; tableau de couverture pour `src/domain/*.ts` à 100 % (Stmts, Branch, Funcs, Lines) ; aucune erreur `ERROR: Coverage for … does not meet threshold`.

- [ ] **Step 2: Lint, typecheck et build**

Run: `npm run lint && npm run typecheck && npm run build`
Expected: aucune erreur ; `✓ built in …`.

- [ ] **Step 3: Formatage**

Run: `npx prettier --check .`
Expected: `All matched files use Prettier code style!`. Sinon : `npm run format`, puis commit `style: formatage Prettier`.

- [ ] **Step 4: Tag de fin de plan**

```bash
git tag plan-1-fondations
git log --oneline | head -20
```
Expected: environ 13 commits depuis la spec, le tag `plan-1-fondations` est posé.
