import type { Session } from '@supabase/supabase-js';
import { useQueryClient } from '@tanstack/react-query';
import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { getRepos } from '../../data/repos';

export interface AuthContextValue {
  session: Session | null;
  /** Vrai tant que supabase-js n'a pas fini de restaurer la session (ou d'échanger un code PKCE). */
  loading: boolean;
  /** Vrai après l'ouverture d'un lien « mot de passe oublié » : l'app doit demander un nouveau mot de passe. */
  recovering: boolean;
  endRecovery: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Retire `?code=` de l'URL une fois l'échange PKCE fait par supabase-js. */
function clearAuthCodeFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('code')) return;
  url.searchParams.delete('code');
  window.history.replaceState(window.history.state, '', `${url.pathname}${url.search}${url.hash}`);
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const queryClient = useQueryClient();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecovering] = useState(false);

  useEffect(
    () =>
      getRepos().auth.onAuthChange((event, nextSession) => {
        if (event === 'SIGNED_OUT') {
          queryClient.clear();
          setRecovering(false);
        }
        if (event === 'PASSWORD_RECOVERY') setRecovering(true);
        clearAuthCodeFromUrl();
        setSession(nextSession);
        setLoading(false);
      }),
    [queryClient],
  );

  const value = useMemo<AuthContextValue>(
    () => ({ session, loading, recovering, endRecovery: () => setRecovering(false) }),
    [session, loading, recovering],
  );
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans un AuthProvider.');
  return context;
}
