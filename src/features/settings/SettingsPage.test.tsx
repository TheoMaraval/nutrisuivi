import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SettingsPage } from './SettingsPage';

const mocks = vi.hoisted(() => ({ signOut: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth: { signOut: mocks.signOut } }) }));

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
  consoleError.mockClear();
  vi.spyOn(console, 'error').mockImplementation(consoleError);
});
afterEach(() => vi.restoreAllMocks());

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
});
