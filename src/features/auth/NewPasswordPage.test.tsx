import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { NewPasswordPage } from './NewPasswordPage';

const auth = vi.hoisted(() => ({ updatePassword: vi.fn() }));
const endRecovery = vi.hoisted(() => vi.fn());
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));
vi.mock('./AuthProvider', () => ({ useAuth: () => ({ endRecovery }) }));

function renderPage() {
  render(
    <MemoryRouter initialEntries={['/nouveau-mot-de-passe']}>
      <Routes>
        <Route path="/nouveau-mot-de-passe" element={<NewPasswordPage />} />
        <Route path="/" element={<p>accueil</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

async function submit(password: string, confirm: string) {
  await userEvent.type(screen.getByLabelText('Nouveau mot de passe'), password);
  await userEvent.type(screen.getByLabelText('Confirmation'), confirm);
  await userEvent.click(screen.getByRole('button', { name: 'Enregistrer' }));
}

beforeEach(() => {
  auth.updatePassword.mockReset().mockResolvedValue(undefined);
  endRecovery.mockReset();
});

describe('NewPasswordPage', () => {
  it('refuse une confirmation différente', async () => {
    renderPage();
    await submit('nouveau123', 'nouveau124');
    expect(await screen.findByText('Les mots de passe ne correspondent pas.')).toBeInTheDocument();
    expect(auth.updatePassword).not.toHaveBeenCalled();
  });
  it('enregistre, quitte le mode récupération et ouvre l’app', async () => {
    renderPage();
    await submit('nouveau123', 'nouveau123');
    expect(auth.updatePassword).toHaveBeenCalledWith('nouveau123');
    expect(endRecovery).toHaveBeenCalled();
    expect(await screen.findByText('accueil')).toBeInTheDocument();
  });
  it('affiche l’erreur sans quitter la page', async () => {
    auth.updatePassword.mockRejectedValueOnce(
      new DataError('Choisis un mot de passe différent de l’actuel.'),
    );
    renderPage();
    await submit('nouveau123', 'nouveau123');
    expect(await screen.findByRole('alert')).toHaveTextContent('différent');
    expect(endRecovery).not.toHaveBeenCalled();
  });
});
