import { useState } from 'react';

/** Remplace `virtual:pwa-register/react` dans Vitest : aucune mise à jour à proposer. */
export function useRegisterSW() {
  const needRefresh = useState(false);
  const offlineReady = useState(false);
  return { needRefresh, offlineReady, updateServiceWorker: async () => {} };
}
