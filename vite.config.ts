/// <reference types="vitest/config" />
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { readSupabaseEnv } from './src/data/env';

export default defineConfig(({ command, mode }) => {
  if (command === 'build') {
    // Garde-fou : aucune clé secrète ni URL invalide ne doit atteindre dist/.
    const env = loadEnv(mode, process.cwd(), 'VITE_');
    if (env.VITE_SUPABASE_URL !== undefined || env.VITE_SUPABASE_PUBLISHABLE_KEY !== undefined) {
      readSupabaseEnv(env);
    }
  }
  return {
    base: process.env.VITE_BASE || '/',
    plugins: [react(), tailwindcss()],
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
