import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';
import { resetOnline } from './network';

// `globals` est désactivé : Testing Library n'enregistre donc pas son nettoyage automatique.
afterEach(() => {
  cleanup();
  // L'état réseau simulé ne doit jamais fuir d'un test à l'autre.
  resetOnline();
});
