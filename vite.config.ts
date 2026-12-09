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
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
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
