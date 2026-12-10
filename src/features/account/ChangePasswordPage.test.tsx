import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { ChangePasswordPage } from './ChangePasswordPage';

const mocks = vi.hoisted(() => ({ changePassword: vi.fn() }));
vi.mock('../../data/repos', () => ({
  getRepos: () => ({ auth: { changePassword: mocks.changePassword } }),
}));
vi.mock('../auth/AuthProvider', () => ({
  useAuth: () => ({ session: { user: { email: 'theo@example.com' } } }),
}));

function renderPage() {
  render(
    <MemoryRouter>
      <ChangePasswordPage />
    </MemoryRouter>,
  );
}

async function fill(current: string, password: string, confirm: string) {
  await userEvent.type(screen.getByLabelText('Mot de passe actuel'), current);
  await userEvent.type(screen.getByLabelText('Nouveau mot de passe'), password);
  await userEvent.type(screen.getByLabelText('Confirmation'), confirm);
}

beforeEach(() => {
  mocks.changePassword.mockReset().mockResolvedValue(undefined);
});

describe('ChangePasswordPage', () => {
  it('affiche le titre et un retour vers Compte', () => {
    renderPage();
    expect(screen.getByRole('heading', { level: 1, name: 'Mot de passe' })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Compte' })).toHaveAttribute(
      'href',
      '/reglages/compte',
    );
  });
  it('change le mot de passe puis vide les champs', async () => {
    renderPage();
    await fill('ancien-mdp', 'nouveau-mdp', 'nouveau-mdp');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Mot de passe modifié.')).toBeInTheDocument();
    expect(mocks.changePassword).toHaveBeenCalledWith(
      'theo@example.com',
      'ancien-mdp',
      'nouveau-mdp',
    );
    expect(screen.getByLabelText('Mot de passe actuel')).toHaveValue('');
    expect(screen.getByLabelText('Nouveau mot de passe')).toHaveValue('');
    expect(screen.getByLabelText('Confirmation')).toHaveValue('');
  });
  it('affiche l’erreur du repository', async () => {
    mocks.changePassword.mockRejectedValue(new DataError('Mot de passe actuel incorrect.'));
    renderPage();
    await fill('faux-mdp-1', 'nouveau-mdp', 'nouveau-mdp');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Mot de passe actuel incorrect.');
    expect(screen.queryByText('Mot de passe modifié.')).not.toBeInTheDocument();
  });
  it('refuse une confirmation différente sans appeler le repository', async () => {
    renderPage();
    await fill('ancien-mdp', 'nouveau-mdp', 'autre-mdp-xx');
    await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
    expect(await screen.findByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(mocks.changePassword).not.toHaveBeenCalled();
  });
  it('un double clic n’envoie qu’une demande', async () => {
    mocks.changePassword.mockImplementation(
      () => new Promise((resolve) => setTimeout(resolve, 30)),
    );
    renderPage();
    await fill('ancien-mdp', 'nouveau-mdp', 'nouveau-mdp');
    await userEvent.dblClick(screen.getByRole('button', { name: 'Enregistrer' }));
    await waitFor(() => expect(screen.getByText('Mot de passe modifié.')).toBeInTheDocument());
    expect(mocks.changePassword).toHaveBeenCalledTimes(1);
  });
});
