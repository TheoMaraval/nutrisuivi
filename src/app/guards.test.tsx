import type { Session } from '@supabase/supabase-js';
import { render, screen } from '@testing-library/react';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import {
  GuestOnly,
  RecoveryRedirect,
  RequireAuth,
  RequireGoals,
  RequireNoGoals,
  RequireRecovery,
} from './guards';

const state = vi.hoisted(() => ({
  auth: { session: null as unknown, loading: false, recovering: false, endRecovery: () => {} },
  goals: {
    isPending: false,
    isError: false,
    data: [] as unknown[] | undefined,
    error: null,
    refetch: () => {},
  },
}));
vi.mock('../features/auth/AuthProvider', () => ({ useAuth: () => state.auth }));
vi.mock('../data/queries', () => ({ useGoals: () => state.goals }));

const SESSION = { user: { id: 'u1' } } as Session;

function renderAt(path: string) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route element={<RecoveryRedirect />}>
          <Route element={<GuestOnly />}>
            <Route path="/connexion" element={<p>page connexion</p>} />
          </Route>
          <Route element={<RequireAuth />}>
            <Route element={<RequireRecovery />}>
              <Route path="/nouveau-mot-de-passe" element={<p>page nouveau mot de passe</p>} />
            </Route>
            <Route element={<RequireNoGoals />}>
              <Route path="/bienvenue" element={<p>page bienvenue</p>} />
            </Route>
            <Route element={<RequireGoals />}>
              <Route path="/" element={<p>page accueil</p>} />
              <Route path="/historique" element={<p>page historique</p>} />
            </Route>
          </Route>
        </Route>
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  state.auth = { session: null, loading: false, recovering: false, endRecovery: () => {} };
  state.goals = { isPending: false, isError: false, data: [], error: null, refetch: () => {} };
});

describe('gardes de navigation', () => {
  it('affiche l’écran d’attente pendant la restauration de la session', () => {
    state.auth.loading = true;
    renderAt('/');
    expect(screen.getByRole('status')).toHaveTextContent('Chargement');
  });
  it('renvoie vers la connexion sans session', () => {
    renderAt('/');
    expect(screen.getByText('page connexion')).toBeInTheDocument();
  });
  it('mémorise la page demandée en renvoyant vers la connexion', () => {
    function FromProbe() {
      const from = (useLocation().state as { from?: { pathname: string } } | null)?.from;
      return <p>depuis {from?.pathname}</p>;
    }
    render(
      <MemoryRouter initialEntries={['/historique']}>
        <Routes>
          <Route path="/connexion" element={<FromProbe />} />
          <Route element={<RequireAuth />}>
            <Route path="/historique" element={<p>page historique</p>} />
          </Route>
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('depuis /historique')).toBeInTheDocument();
  });
  it('ramène à la page mémorisée une fois connecté', () => {
    state.auth.session = SESSION;
    render(
      <MemoryRouter
        initialEntries={[{ pathname: '/connexion', state: { from: { pathname: '/historique' } } }]}
      >
        <Routes>
          <Route element={<GuestOnly />}>
            <Route path="/connexion" element={<p>page connexion</p>} />
          </Route>
          <Route path="/historique" element={<p>page historique</p>} />
        </Routes>
      </MemoryRouter>,
    );
    expect(screen.getByText('page historique')).toBeInTheDocument();
  });
  it('envoie un utilisateur connecté sans objectif vers le premier lancement', () => {
    state.auth.session = SESSION;
    renderAt('/');
    expect(screen.getByText('page bienvenue')).toBeInTheDocument();
  });
  it('affiche l’accueil quand des objectifs existent', () => {
    state.auth.session = SESSION;
    state.goals.data = [{}];
    renderAt('/');
    expect(screen.getByText('page accueil')).toBeInTheDocument();
  });
  it('attend les objectifs avant de décider', () => {
    state.auth.session = SESSION;
    state.goals.isPending = true;
    state.goals.data = undefined;
    renderAt('/');
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
  it('propose de réessayer si les objectifs ne se chargent pas', () => {
    state.auth.session = SESSION;
    state.goals.isError = true;
    state.goals.data = undefined;
    renderAt('/');
    expect(screen.getByRole('alert')).toHaveTextContent('Impossible de charger tes objectifs');
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });
  it('garde les objectifs en cache quand un rafraîchissement échoue', () => {
    state.auth.session = SESSION;
    state.goals.isError = true;
    state.goals.data = [{}];
    renderAt('/');
    expect(screen.getByText('page accueil')).toBeInTheDocument();
  });
  it('renvoie un compte avec objectifs de /bienvenue vers l’accueil', () => {
    state.auth.session = SESSION;
    state.goals.data = [{}];
    renderAt('/bienvenue');
    expect(screen.getByText('page accueil')).toBeInTheDocument();
  });
  it('affiche le premier lancement à un compte sans objectif', () => {
    state.auth.session = SESSION;
    renderAt('/bienvenue');
    expect(screen.getByText('page bienvenue')).toBeInTheDocument();
  });
  it('attend les objectifs avant d’afficher le premier lancement', () => {
    state.auth.session = SESSION;
    state.goals.isPending = true;
    state.goals.data = undefined;
    renderAt('/bienvenue');
    expect(screen.getByRole('status')).toBeInTheDocument();
  });
  it('propose de réessayer sur /bienvenue si les objectifs ne se chargent pas', () => {
    state.auth.session = SESSION;
    state.goals.isError = true;
    state.goals.data = undefined;
    renderAt('/bienvenue');
    expect(screen.getByRole('button', { name: 'Réessayer' })).toBeInTheDocument();
  });
  it.each(['/nouveau-mot-de-passe', '/connexion', '/inscription', '/mot-de-passe-oublie'])(
    'ignore la page mémorisée %s et retombe sur l’accueil',
    (pathname) => {
      state.auth.session = SESSION;
      state.goals.data = [{}];
      render(
        <MemoryRouter initialEntries={[{ pathname: '/connexion', state: { from: { pathname } } }]}>
          <Routes>
            <Route element={<GuestOnly />}>
              <Route path="/connexion" element={<p>page connexion</p>} />
            </Route>
            <Route path="/" element={<p>page accueil</p>} />
            <Route path="*" element={<p>page interdite</p>} />
          </Routes>
        </MemoryRouter>,
      );
      expect(screen.getByText('page accueil')).toBeInTheDocument();
    },
  );
  it('laisse un utilisateur en récupération sur la page du nouveau mot de passe', () => {
    state.auth.session = SESSION;
    state.auth.recovering = true;
    renderAt('/nouveau-mot-de-passe');
    expect(screen.getByText('page nouveau mot de passe')).toBeInTheDocument();
  });
  it('écarte un utilisateur connecté des pages invités', () => {
    state.auth.session = SESSION;
    state.goals.data = [{}];
    renderAt('/connexion');
    expect(screen.getByText('page accueil')).toBeInTheDocument();
  });
  it('impose le nouveau mot de passe en mode récupération', () => {
    state.auth.session = SESSION;
    state.auth.recovering = true;
    state.goals.data = [{}];
    renderAt('/');
    expect(screen.getByText('page nouveau mot de passe')).toBeInTheDocument();
  });
  it('refuse le nouveau mot de passe à un utilisateur connecté hors récupération', () => {
    state.auth.session = SESSION;
    state.goals.data = [{}];
    renderAt('/nouveau-mot-de-passe');
    expect(screen.getByText('page accueil')).toBeInTheDocument();
  });
  it('renvoie vers la connexion un visiteur déconnecté sur le nouveau mot de passe', () => {
    renderAt('/nouveau-mot-de-passe');
    expect(screen.getByText('page connexion')).toBeInTheDocument();
  });
});
