import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes, useLocation } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Goal } from '../../domain/goals';
import { formatNumber } from '../../ui/format';
import { GOAL } from '../../test/fixtures';
import { SettingsPage } from './SettingsPage';
import { backState } from './SettingsSubpage';

const mocks = vi.hoisted(() => ({
  goals: { data: [] as Goal[] } as { data?: Goal[] },
}));
vi.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({ session: { user: { email: 'theo@example.com' } } }),
}));
vi.mock('../../data/queries', () => ({ useGoals: () => mocks.goals }));

function renderPage() {
  render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  mocks.goals = { data: [] };
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

function Arrival() {
  return <p data-testid="state">{JSON.stringify(useLocation().state)}</p>;
}

describe('SettingsPage', () => {
  it('pose l’état de retour en menant à une sous-page', async () => {
    render(
      <MemoryRouter initialEntries={['/reglages']}>
        <Routes>
          <Route path="/reglages" element={<SettingsPage />} />
          <Route path="/reglages/objectifs" element={<Arrival />} />
        </Routes>
      </MemoryRouter>,
    );
    await userEvent.click(screen.getByRole('link', { name: /Objectifs/ }));
    expect(screen.getByTestId('state')).toHaveTextContent(JSON.stringify(backState('/reglages')));
  });
  it('affiche le titre et ne propose plus la déconnexion', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Réglages' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Se déconnecter' })).not.toBeInTheDocument();
  });
  it('mène au compte, avec l’email', () => {
    renderPage();
    const link = screen.getByRole('link', { name: /Compte/ });
    expect(link).toHaveAttribute('href', '/reglages/compte');
    expect(link).toHaveTextContent('theo@example.com');
  });
  it('liste les rubriques dans l’ordre', () => {
    renderPage();
    const labels = within(screen.getByRole('navigation', { name: 'Réglages' }))
      .getAllByRole('link')
      .map((link) => link.querySelector('.font-semibold')?.textContent);
    expect(labels).toEqual([
      'Objectifs',
      'Suivi',
      'Mes aliments',
      'Mes favoris',
      'Compte',
      'Confidentialité',
    ]);
  });
  it('mène à la politique de confidentialité', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Confidentialité' })).toHaveAttribute(
      'href',
      '/confidentialite',
    );
  });
  it('résume l’objectif en vigueur et mène aux objectifs', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 9, 12, 0));
    mocks.goals = { data: [GOAL] };
    renderPage();
    const link = screen.getByRole('link', { name: /Objectifs/ });
    expect(link).toHaveAttribute('href', '/reglages/objectifs');
    expect(link).toHaveTextContent(`${formatNumber(1650).replace(/\s/g, ' ')} kcal`);
  });
  it('n’affiche pas de résumé sans objectif', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Objectifs' })).toBeInTheDocument();
  });
  it('mène au suivi (tolérances et nutriments)', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /Suivi/ })).toHaveAttribute('href', '/reglages/suivi');
  });
  it('mène à Mes aliments', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /Mes aliments/ })).toHaveAttribute(
      'href',
      '/reglages/aliments',
    );
  });
  it('mène à Mes favoris', () => {
    renderPage();
    expect(screen.getByRole('link', { name: /Mes favoris/ })).toHaveAttribute(
      'href',
      '/reglages/favoris',
    );
  });
  it('n’annonce plus de « prochaine version »', () => {
    renderPage();
    expect(screen.queryByText(/prochaine version/)).not.toBeInTheDocument();
  });
});
