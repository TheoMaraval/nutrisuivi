import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Goal } from '../../domain/goals';
import { formatNumber } from '../../ui/format';
import { GOAL } from '../../test/fixtures';
import { SettingsPage } from './SettingsPage';

const mocks = vi.hoisted(() => ({
  signOut: vi.fn(),
  goals: { data: [] as Goal[] } as { data?: Goal[] },
}));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth: { signOut: mocks.signOut } }) }));
vi.mock('../../data/queries', () => ({ useGoals: () => mocks.goals }));

function renderPage() {
  render(
    <MemoryRouter>
      <SettingsPage />
    </MemoryRouter>,
  );
}

const consoleError = vi.fn();

beforeEach(() => {
  mocks.signOut.mockReset().mockResolvedValue(undefined);
  mocks.goals = { data: [] };
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('SettingsPage', () => {
  it('déconnecte au clic', async () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Réglages' })).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(mocks.signOut).toHaveBeenCalled();
  });
  it('affiche un message si la déconnexion échoue, et journalise l’erreur', async () => {
    mocks.signOut.mockRejectedValue(new Error('boom'));
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Une erreur est survenue');
    expect(consoleError).toHaveBeenCalledWith('[NutriSuivi] Déconnexion', expect.any(Error));
  });
  it('ne déconnecte qu’une fois en cas de double clic', async () => {
    mocks.signOut.mockReturnValue(new Promise(() => {}));
    renderPage();
    await userEvent.dblClick(screen.getByRole('button', { name: 'Se déconnecter' }));
    expect(mocks.signOut).toHaveBeenCalledTimes(1);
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
