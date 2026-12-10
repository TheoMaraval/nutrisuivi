/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath } from 'node:url';
import { VitePWA } from 'vite-plugin-pwa';
import { checkBuildEnv, publicBase } from './scripts/buildEnv.ts';

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    // Garde-fou : aucune clé secrète ni URL invalide dans dist/ ; en CI (GitHub pose CI=true),
    // les variables Supabase sont exigées.
    checkBuildEnv(loadEnv(mode, process.cwd(), 'VITE_'), { required: process.env.CI === 'true' });
  }
  const base = publicBase(process.env.VITE_BASE);
  return {
    base,
    // Les Redirect URLs de Supabase listent exactement http://localhost:5173/ : port fixe, sinon Vite
    // passerait en silence sur 5174 et Supabase renverrait vers la production.
    server: { port: 5173, strictPort: true },
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        // Mise à jour proposée par StatusBanners (« Nouvelle version disponible »), jamais imposée
        // pendant une saisie. Enregistrement fait par virtual:pwa-register/react, pas de script injecté.
        registerType: 'prompt',
        injectRegister: false,
        // Les icônes PNG sont déjà préchargées par globPatterns : sans cela, le plugin les ajoute une 2e fois.
        includeManifestIcons: false,
        manifest: {
          id: base,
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
              // Export CSV (zip) : chargé à la demande par import dynamique, hors du démarrage.
              { name: 'fflate', test: /node_modules[\\/]fflate[\\/]/, priority: 25 },
              { name: 'supabase', test: /node_modules[\\/]@supabase[\\/]/, priority: 20 },
              { name: 'vendor', test: /node_modules[\\/]/, priority: 10 },
            ],
          },
        },
      },
    },
    test: {
      environment: 'jsdom',
      // tokens.test.ts lit le texte de tokens.css (?raw) ; sans cela, Vitest renvoie une chaîne vide.
      css: { include: [/tokens\.css/] },
      setupFiles: ['./src/test/setup.ts'],
      // Aucun service worker dans jsdom : le module virtuel du plugin est remplacé par un module inerte.
      alias: {
        'virtual:pwa-register/react': fileURLToPath(
          new URL('./src/test/pwaRegister.ts', import.meta.url),
        ),
      },
      // Les parcours userEvent prennent ~2 s seuls, mais dépassent 5 s quand toute la suite tourne
      // en parallèle sur une machine chargée.
      testTimeout: 15_000,
      coverage: {
        provider: 'v8',
        include: ['src/domain/**/*.ts'],
        exclude: ['src/domain/**/*.test.ts'],
        thresholds: { lines: 100, branches: 100, functions: 100, statements: 100 },
      },
    },
  };
});
