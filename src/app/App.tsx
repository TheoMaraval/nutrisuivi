import { QueryClientProvider } from '@tanstack/react-query';
import { useState } from 'react';
import { HashRouter } from 'react-router';
import { createQueryClient } from '../data/queries';
import { AuthProvider } from '../features/auth/AuthProvider';
import { ToastProvider } from '../ui/Toast';
import { AppRoutes } from './routes';
import { StatusBanners } from './StatusBanners';

/** `linkError` : erreur de lien d'email lue dans l'URL par main.tsx, avant le montage du routeur. */
export function App({ linkError = null }: { linkError?: string | null }) {
  const [queryClient] = useState(createQueryClient);
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <StatusBanners />
        <AuthProvider initialLinkError={linkError}>
          <HashRouter>
            <AppRoutes />
          </HashRouter>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
