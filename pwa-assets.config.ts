import { defineConfig, minimal2023Preset } from '@vite-pwa/assets-generator/config';

// Icônes générées une fois depuis public/icon.svg (logo du propriétaire) et commitées
// (`npm run icons` pour les refaire). Préréglage tel quel : marge de 5 % sur fond transparent
// (favicon, pwa-*), marge de 30 % sur fond blanc (icône masquable, icône iPhone).
export default defineConfig({
  headLinkOptions: { preset: '2023' },
  preset: minimal2023Preset,
  images: ['public/icon.svg'],
});
