import type { Session } from '@supabase/supabase-js';
import { QueryClientProvider } from '@tanstack/react-query';
import { act, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthListener } from '../../data/authRepo';
import { createQueryClient } from '../../data/queries';
import { AuthProvider, useAuth } from './AuthProvider';

const listeners = vi.hoisted(() => ({ current: null as AuthListener | null }));
const unsubscribe = vi.hoisted(() => vi.fn());
vi.mock('../../data/repos', () => ({
  getRepos: () => ({
    auth: {
      onAuthChange: (listener: AuthListener) => {
        listeners.current = listener;
        return unsubscribe;
      },
    },
  }),
}));

const SESSION = { user: { id: 'u1' } } as Session;

function Probe() {
  const { session, loading, recovering, endRecovery } = useAuth();
  return (
    <div>
      <p>{loading ? 'chargement' : session ? `connecté:${session.user.id}` : 'anonyme'}</p>
      <p>{recovering ? 'récupération' : 'normal'}</p>
      <button onClick={endRecovery}>fin</button>
    </div>
  );
}

function renderProvider(client = createQueryClient()) {
  const view = render(
    <QueryClientProvider client={client}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  );
  return { client, ...view };
}

beforeEach(() => {
  listeners.current = null;
  unsubscribe.mockClear();
  window.history.replaceState(null, '', '/');
});

describe('AuthProvider', () => {
  it('reste en chargement jusqu’au premier événement', () => {
    renderProvider();
    expect(screen.getByText('chargement')).toBeInTheDocument();
    act(() => listeners.current?.('INITIAL_SESSION', null));
    expect(screen.getByText('anonyme')).toBeInTheDocument();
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
  it('vide le cache des requêtes à la déconnexion', () => {
    const { client } = renderProvider();
    client.setQueryData(['goals'], [1]);
    act(() => listeners.current?.('SIGNED_OUT', null));
    expect(client.getQueryData(['goals'])).toBeUndefined();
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
