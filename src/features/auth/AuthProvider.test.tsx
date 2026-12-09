import type { Session } from '../../data/authRepo';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthListener } from '../../data/authRepo';
import { createQueryClient } from '../../data/queries';
import { ToastProvider, useToast } from '../../ui/Toast';
import { AuthProvider, useAuth } from './AuthProvider';

const listeners = vi.hoisted(() => ({ current: null as AuthListener | null }));
const unsubscribe = vi.hoisted(() => vi.fn());
const startup = vi.hoisted(() => ({ error: null as Error | null }));
vi.mock('../../data/repos', () => ({
  getRepos: () => {
    if (startup.error) throw startup.error;
    return {
      auth: {
        onAuthChange: (listener: AuthListener) => {
          listeners.current = listener;
          return unsubscribe;
        },
      },
    };
  },
}));

const SESSION = { user: { id: 'u1' } } as Session;
const SESSION_B = { user: { id: 'u2' } } as Session;
const RECOVERY_KEY = 'nutrisuivi.recovering';

function Probe({ onRender }: { onRender?: (state: string) => void }) {
  const { session, loading, recovering, endRecovery, linkError, clearLinkError } = useAuth();
  const toast = useToast();
  onRender?.(`${loading ? 'chargement' : 'prêt'}|${session ? 'session' : 'aucune'}|${recovering}`);
  return (
    <div>
      <p>{loading ? 'chargement' : session ? `connecté:${session.user.id}` : 'anonyme'}</p>
      <p>{recovering ? 'récupération' : 'normal'}</p>
      <button onClick={endRecovery}>fin</button>
      <p>lien:{linkError ?? 'aucun'}</p>
      <button onClick={clearLinkError}>oublier</button>
      <button
        onClick={() =>
          toast({ message: 'Repas supprimé', action: { label: 'Annuler', onAction: () => {} } })
        }
      >
        supprimer
      </button>
    </div>
  );
}

function renderProvider(
  client = createQueryClient(),
  onRender?: (state: string) => void,
  initialLinkError: string | null = null,
) {
  const view = render(
    <QueryClientProvider client={client}>
      <ToastProvider>
        <AuthProvider initialLinkError={initialLinkError}>
          <Probe onRender={onRender} />
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>,
  );
  return { client, ...view };
}

beforeEach(() => {
  listeners.current = null;
  startup.error = null;
  unsubscribe.mockClear();
  window.history.replaceState(null, '', '/');
  sessionStorage.clear();
});
afterEach(() => vi.useRealTimers());

describe('AuthProvider', () => {
  it('affiche un écran d’erreur au lieu d’une page blanche si la configuration manque', () => {
    startup.error = new Error('Configuration Supabase manquante : définis VITE_SUPABASE_URL.');
    renderProvider();
    expect(screen.getByRole('alert')).toHaveTextContent('Configuration Supabase manquante');
    expect(screen.queryByText('chargement')).not.toBeInTheDocument();
    expect(listeners.current).toBeNull();
  });

  it('reste en chargement jusqu’au premier événement', () => {
    vi.useFakeTimers();
    renderProvider();
    expect(screen.getByText('chargement')).toBeInTheDocument();
    act(() => listeners.current?.('INITIAL_SESSION', null));
    act(() => vi.runAllTimers());
    expect(screen.getByText('anonyme')).toBeInTheDocument();
  });
  it('attend un PASSWORD_RECOVERY émis juste après INITIAL_SESSION avant de finir le chargement', () => {
    vi.useFakeTimers();
    const states: string[] = [];
    renderProvider(createQueryClient(), (state) => states.push(state));
    // auth-js programme PASSWORD_RECOVERY (setTimeout 0) avant d'émettre INITIAL_SESSION.
    setTimeout(() => listeners.current?.('PASSWORD_RECOVERY', SESSION), 0);
    act(() => listeners.current?.('INITIAL_SESSION', SESSION));
    act(() => vi.advanceTimersToNextTimer());
    act(() => vi.advanceTimersToNextTimer());
    expect(states).not.toContain('prêt|session|false');
    expect(states.at(-1)).toBe('prêt|session|true');
  });
  it('annule la fin de chargement différée au démontage', () => {
    vi.useFakeTimers();
    const { unmount } = renderProvider();
    act(() => listeners.current?.('INITIAL_SESSION', null));
    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
  it('conserve le mode récupération après un rechargement', () => {
    sessionStorage.setItem(RECOVERY_KEY, '1');
    renderProvider();
    expect(screen.getByText('récupération')).toBeInTheDocument();
    act(() => listeners.current?.('SIGNED_IN', SESSION));
    expect(screen.getByText('récupération')).toBeInTheDocument();
  });
  it('oublie un mode récupération mémorisé si aucune session n’est restaurée', () => {
    sessionStorage.setItem(RECOVERY_KEY, '1');
    renderProvider();
    act(() => listeners.current?.('INITIAL_SESSION', null));
    expect(screen.getByText('normal')).toBeInTheDocument();
    expect(sessionStorage.getItem(RECOVERY_KEY)).toBeNull();
  });
  it('mémorise le mode récupération et l’oublie à la fin', () => {
    renderProvider();
    act(() => listeners.current?.('PASSWORD_RECOVERY', SESSION));
    expect(sessionStorage.getItem(RECOVERY_KEY)).toBe('1');
    act(() => screen.getByRole('button', { name: 'fin' }).click());
    expect(sessionStorage.getItem(RECOVERY_KEY)).toBeNull();
  });
  it('quitte le mode récupération à la déconnexion', () => {
    renderProvider();
    act(() => listeners.current?.('PASSWORD_RECOVERY', SESSION));
    act(() => listeners.current?.('SIGNED_OUT', null));
    expect(screen.getByText('normal')).toBeInTheDocument();
    expect(sessionStorage.getItem(RECOVERY_KEY)).toBeNull();
  });
  it('fonctionne sans sessionStorage disponible', () => {
    const getItem = vi.spyOn(Storage.prototype, 'getItem').mockImplementation(() => {
      throw new Error('indisponible');
    });
    const setItem = vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('indisponible');
    });
    renderProvider();
    act(() => listeners.current?.('PASSWORD_RECOVERY', SESSION));
    expect(screen.getByText('récupération')).toBeInTheDocument();
    getItem.mockRestore();
    setItem.mockRestore();
  });
  it('suit la session', () => {
    renderProvider();
    act(() => listeners.current?.('SIGNED_IN', SESSION));
    expect(screen.getByText('connecté:u1')).toBeInTheDocument();
  });
  it('passe en mode récupération sur PASSWORD_RECOVERY et retire le code de l’URL', () => {
    window.history.replaceState(null, '', '/?code=abc#/');
    renderProvider();
    act(() => listeners.current?.('PASSWORD_RECOVERY', SESSION));
    expect(screen.getByText('récupération')).toBeInTheDocument();
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#/');
    act(() => screen.getByRole('button', { name: 'fin' }).click());
    expect(screen.getByText('normal')).toBeInTheDocument();
  });
  it('retire le code même quand le chemin commence par // (une URL relative serait lue comme un autre hôte)', () => {
    window.history.replaceState(null, '', '/');
    window.history.replaceState(null, '', `${window.location.origin}//evil.example/?code=abc#/`);
    renderProvider();
    expect(() => act(() => listeners.current?.('INITIAL_SESSION', SESSION))).not.toThrow();
    expect(window.location.origin).toBe('http://localhost:3000');
    expect(window.location.pathname).toBe('//evil.example/');
    expect(window.location.search).toBe('');
  });
  it('vide le cache des requêtes à la déconnexion', () => {
    const { client } = renderProvider();
    client.setQueryData(['goals'], [1]);
    act(() => listeners.current?.('SIGNED_OUT', null));
    expect(client.getQueryData(['goals'])).toBeUndefined();
  });
  it('vide le cache quand un autre utilisateur se connecte sans déconnexion', () => {
    const { client } = renderProvider();
    act(() => listeners.current?.('SIGNED_IN', SESSION));
    client.setQueryData(['goals'], ['de u1']);
    act(() => listeners.current?.('SIGNED_IN', SESSION_B));
    expect(client.getQueryData(['goals'])).toBeUndefined();
  });
  it('revide le cache à la connexion suivante après une déconnexion', () => {
    const { client } = renderProvider();
    act(() => listeners.current?.('SIGNED_IN', SESSION));
    act(() => listeners.current?.('SIGNED_OUT', null));
    // Requête relancée sans session après la déconnexion : la RLS renvoie [].
    client.setQueryData(['goals'], []);
    act(() => listeners.current?.('SIGNED_IN', SESSION_B));
    expect(client.getQueryData(['goals'])).toBeUndefined();
  });
  it('garde le cache quand le jeton du même utilisateur est rafraîchi', () => {
    const { client } = renderProvider();
    act(() => listeners.current?.('SIGNED_IN', SESSION));
    client.setQueryData(['goals'], ['de u1']);
    act(() => listeners.current?.('TOKEN_REFRESHED', SESSION));
    expect(client.getQueryData(['goals'])).toEqual(['de u1']);
  });
  it.each([
    ['à la déconnexion', 'SIGNED_OUT' as const, null],
    ['quand un autre utilisateur se connecte', 'SIGNED_IN' as const, SESSION_B],
  ])(
    'efface le toast affiché %s : son « Annuler » ne vise plus le bon compte',
    (_, event, nextSession) => {
      renderProvider();
      act(() => listeners.current?.('SIGNED_IN', SESSION));
      act(() => screen.getByRole('button', { name: 'supprimer' }).click());
      expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
      act(() => listeners.current?.(event, nextSession));
      expect(screen.queryByRole('button', { name: 'Annuler' })).toBeNull();
      expect(screen.queryByText('Repas supprimé')).toBeNull();
    },
  );
  it('garde le toast quand le jeton du même utilisateur est rafraîchi', () => {
    renderProvider();
    act(() => listeners.current?.('SIGNED_IN', SESSION));
    act(() => screen.getByRole('button', { name: 'supprimer' }).click());
    act(() => listeners.current?.('TOKEN_REFRESHED', SESSION));
    expect(screen.getByRole('button', { name: 'Annuler' })).toBeInTheDocument();
  });
  it('expose l’erreur de lien lue au démarrage et permet de l’oublier', () => {
    renderProvider(createQueryClient(), undefined, 'Ce lien a expiré.');
    expect(screen.getByText('lien:Ce lien a expiré.')).toBeInTheDocument();
    act(() => screen.getByRole('button', { name: 'oublier' }).click());
    expect(screen.getByText('lien:aucun')).toBeInTheDocument();
  });
  it('signale un échange PKCE raté : code dans l’URL mais aucune session', () => {
    window.history.replaceState(null, '', '/?code=abc#/');
    renderProvider();
    act(() => listeners.current?.('INITIAL_SESSION', null));
    expect(screen.getByText(/lien:Ouvre le lien dans le navigateur/)).toBeInTheDocument();
    expect(window.location.search).toBe('');
  });
  it('garde l’erreur lue dans l’URL plutôt que celle de l’échange PKCE', () => {
    window.history.replaceState(null, '', '/?code=abc#/');
    renderProvider(createQueryClient(), undefined, 'Ce lien a expiré.');
    act(() => listeners.current?.('INITIAL_SESSION', null));
    expect(screen.getByText('lien:Ce lien a expiré.')).toBeInTheDocument();
  });
  it('ne signale rien quand le code a ouvert une session', () => {
    window.history.replaceState(null, '', '/?code=abc#/');
    renderProvider();
    act(() => listeners.current?.('INITIAL_SESSION', SESSION));
    expect(screen.getByText('lien:aucun')).toBeInTheDocument();
  });
  it('oublie l’erreur de lien dès qu’une session existe : rien ne réapparaît à la déconnexion', () => {
    // Lien rouvert dans un 2e onglet déjà connecté : l'erreur ne concerne plus personne.
    renderProvider(createQueryClient(), undefined, 'Ce lien a expiré.');
    act(() => listeners.current?.('INITIAL_SESSION', SESSION));
    act(() => listeners.current?.('SIGNED_OUT', null));
    expect(screen.getByText('lien:aucun')).toBeInTheDocument();
  });
  it('ne signale rien sans code dans l’URL', () => {
    renderProvider();
    act(() => listeners.current?.('INITIAL_SESSION', null));
    expect(screen.getByText('lien:aucun')).toBeInTheDocument();
  });
  it('se désabonne au démontage', () => {
    const { unmount } = renderProvider();
    unmount();
    expect(unsubscribe).toHaveBeenCalled();
  });
  it('refuse useAuth hors du provider', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    expect(() => render(<Probe />)).toThrow(/AuthProvider/);
    spy.mockRestore();
  });
});
