import type { Session } from '@supabase/supabase-js';
import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AuthListener } from '../data/authRepo';
import { consumeAuthLinkError } from '../features/auth/authLinkError';
import { App } from './App';

const mocks = vi.hoisted(() => ({
  session: null as unknown,
  goals: [] as unknown[],
}));
vi.mock('../data/repos', () => ({
  getRepos: () => ({
    auth: {
      onAuthChange: (listener: AuthListener) => {
        listener('INITIAL_SESSION', mocks.session as Session | null);
        return () => {};
      },
      signOut: vi.fn(),
    },
    goals: { list: () => Promise.resolve(mocks.goals) },
    profile: { get: () => Promise.resolve({ displayName: 'Théo' }) },
  }),
}));

beforeEach(() => {
  window.location.hash = '';
  mocks.session = null;
  mocks.goals = [];
});

describe('App', () => {
  it('sans session, affiche la connexion', async () => {
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
  });
  it('connecté sans objectif, affiche le premier lancement', async () => {
    mocks.session = { user: { id: 'u1' } };
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Tes objectifs' })).toBeInTheDocument();
  });
  it('connecté avec un objectif, affiche Aujourd’hui', async () => {
    mocks.session = { user: { id: 'u1' } };
    mocks.goals = [
      { effectiveFrom: '2026-12-08', values: { kcal: 1650, protein: 100, fat: 55, carbs: 180 } },
    ];
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(await screen.findByText('Bonjour Théo')).toBeInTheDocument();
  });
  it('la politique de confidentialité est accessible déconnecté comme connecté', async () => {
    window.location.hash = '#/confidentialite';
    const { unmount } = render(<App />);
    expect(await screen.findByRole('heading', { level: 1 })).toBeInTheDocument();
    const title = screen.getByRole('heading', { level: 1 }).textContent;
    unmount();
    mocks.session = { user: { id: 'u1' } };
    render(<App />);
    expect(await screen.findByRole('heading', { level: 1, name: title ?? '' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/confidentialite');
  });
  it('une adresse inconnue redirige vers l’accueil', async () => {
    mocks.session = { user: { id: 'u1' } };
    mocks.goals = [
      { effectiveFrom: '2026-12-08', values: { kcal: 1650, protein: 100, fat: 55, carbs: 180 } },
    ];
    window.location.hash = '#/n-importe-quoi';
    render(<App />);
    expect(await screen.findByRole('heading', { name: 'Aujourd’hui' })).toBeInTheDocument();
    expect(window.location.hash).toBe('#/');
  });
  it('un lien expiré revenant avec l’erreur dans le hash mène à la connexion avec l’explication', async () => {
    window.history.replaceState(
      null,
      '',
      '/#error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
    );
    // Comme main.tsx : l'URL est lue et nettoyée avant le montage de HashRouter.
    const linkError = consumeAuthLinkError(window.location, window.history);
    render(<App linkError={linkError} />);
    expect(await screen.findByRole('heading', { name: 'Connexion' })).toBeInTheDocument();
    expect(screen.getByRole('alert')).toHaveTextContent('Ce lien a expiré');
    expect(window.location.hash).toBe('#/connexion');
  });
});
