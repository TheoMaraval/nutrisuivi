import '@testing-library/jest-dom/vitest';
import { cleanup } from '@testing-library/react';
import { afterEach } from 'vitest';

// `globals` est désactivé : Testing Library n'enregistre donc pas son nettoyage automatique.
afterEach(cleanup);
