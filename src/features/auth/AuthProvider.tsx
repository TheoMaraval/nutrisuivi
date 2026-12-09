import type { Session } from '../../data/authRepo';
import { useQueryClient } from '@tanstack/react-query';
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { getRepos, type Repos } from '../../data/repos';
import { useDismissToast } from '../../ui/Toast';
import { hasAuthCode, pkceFailureMessage } from './authLinkError';

export interface AuthContextValue {
  session: Session | null;
  /** Vrai tant que supabase-js n'a pas fini de restaurer la session (ou d'échanger un code PKCE). */
  loading: boolean;
  /** Vrai après l'ouverture d'un lien « mot de passe oublié » : l'app doit demander un nouveau mot de passe. */
  recovering: boolean;
  endRecovery: () => void;
  /** Échec d'un lien d'email (expiré, autre navigateur…) à expliquer sur la page de connexion. */
  linkError: string | null;
  clearLinkError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

/** Mémorise le mode récupération pour l'onglet : un rechargement garde l'écran « nouveau mot de passe ». */
const RECOVERY_KEY = 'nutrisuivi.recovering';

function readRecovering(): boolean {
  try {
    return sessionStorage.getItem(RECOVERY_KEY) === '1';
  } catch {
    return false;
  }
}

function writeRecovering(value: boolean): void {
  try {
    if (value) sessionStorage.setItem(RECOVERY_KEY, '1');
    else sessionStorage.removeItem(RECOVERY_KEY);
  } catch {
    // sessionStorage indisponible (navigation privée stricte…) : l'état reste en mémoire.
  }
}

/** Retire `?code=` de l'URL une fois l'échange PKCE fait par supabase-js. */
function clearAuthCodeFromUrl(): void {
  const url = new URL(window.location.href);
  if (!url.searchParams.has('code')) return;
  url.searchParams.delete('code');
  // URL absolue : un chemin relatif commençant par `//` serait lu comme un autre hôte (SecurityError).
  window.history.replaceState(window.history.state, '', url.href);
}

export function AuthProvider({
  children,
  initialLinkError = null,
}: {
  children: ReactNode;
  /** Erreur de lien lue et retirée de l'URL au démarrage (voir `consumeAuthLinkError`, main.tsx). */
  initialLinkError?: string | null;
}) {
  const queryClient = useQueryClient();
  const dismissToast = useDismissToast();
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [recovering, setRecoveringState] = useState(readRecovering);
  const [linkError, setLinkError] = useState(initialLinkError);
  // Lu au premier rendu, avant que supabase-js (créé dans l'effet) ou clearAuthCodeFromUrl ne retire le code.
  const [hadAuthCode] = useState(() => hasAuthCode(window.location.href));
  const userIdRef = useRef<string | null>(null);
  // Configuration absente ou invalide (VITE_SUPABASE_*) : un message plutôt qu'une page blanche.
  const [startup] = useState<{ repos: Repos } | { error: string }>(() => {
    try {
      return { repos: getRepos() };
    } catch (error) {
      return { error: error instanceof Error ? error.message : String(error) };
    }
  });

  const setRecovering = useCallback((value: boolean) => {
    writeRecovering(value);
    setRecoveringState(value);
  }, []);

  useEffect(() => {
    if (!('repos' in startup)) return;
    let loadingTimer: ReturnType<typeof setTimeout> | undefined;
    const unsubscribe = startup.repos.auth.onAuthChange((event, nextSession) => {
      // Les clés de cache ne contiennent pas l'id utilisateur : tout changement d'utilisateur
      // (A→rien, rien→B, A→B) vide le cache, y compris des requêtes relancées sans session.
      // Le toast affiché part aussi : son action (« Annuler » une suppression) réenregistrerait
      // un repas de l'ancien compte dans le nouveau.
      const userId = nextSession?.user.id ?? null;
      if (userId !== userIdRef.current || event === 'SIGNED_OUT') {
        userIdRef.current = userId;
        queryClient.clear();
        dismissToast();
      }
      if (event === 'PASSWORD_RECOVERY') setRecovering(true);
      else if (!nextSession) setRecovering(false);
      clearAuthCodeFromUrl();
      setSession(nextSession);
      // Une session ouverte rend l'erreur de lien caduque (lien rouvert dans un onglet déjà
      // connecté, analyseur de liens…) : sinon elle réapparaîtrait à la déconnexion.
      if (nextSession) setLinkError(null);
      if (event === 'INITIAL_SESSION' && !nextSession && hadAuthCode) {
        // Code PKCE présent mais aucune session : l'échange a échoué (lien ouvert dans un autre
        // navigateur, flux expiré…). auth-js ne le signale que par un log de débogage.
        setLinkError((current) => current ?? pkceFailureMessage());
      }
      if (event === 'INITIAL_SESSION') {
        // Lien de récupération PKCE : auth-js (GoTrueClient._initialize) programme
        // PASSWORD_RECOVERY dans un setTimeout(0) AVANT que initializePromise ne se résolve,
        // donc avant INITIAL_SESSION. Un setTimeout(0) programmé ici passe après le sien
        // (même délai → ordre FIFO) : les gardes ne voient jamais la session sans le mode récupération.
        clearTimeout(loadingTimer);
        loadingTimer = setTimeout(() => setLoading(false), 0);
      } else {
        setLoading(false);
      }
    });
    return () => {
      clearTimeout(loadingTimer);
      unsubscribe();
    };
  }, [queryClient, dismissToast, setRecovering, hadAuthCode, startup]);

  const endRecovery = useCallback(() => setRecovering(false), [setRecovering]);
  const clearLinkError = useCallback(() => setLinkError(null), []);
  const value = useMemo<AuthContextValue>(
    () => ({ session, loading, recovering, endRecovery, linkError, clearLinkError }),
    [session, loading, recovering, endRecovery, linkError, clearLinkError],
  );
  if ('error' in startup) {
    return (
      <main className="grid min-h-dvh place-items-center p-6">
        <p role="alert" className="max-w-md text-center text-sm font-semibold text-status-bad-ink">
          {startup.error}
        </p>
      </main>
    );
  }
  return <AuthContext value={value}>{children}</AuthContext>;
}

export function useAuth(): AuthContextValue {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth doit être utilisé dans un AuthProvider.');
  return context;
}
