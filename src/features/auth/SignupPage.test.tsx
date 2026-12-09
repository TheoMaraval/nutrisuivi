import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError, SIGNUP_FAILED_ERROR } from '../../data/errors';
import { SignupPage } from './SignupPage';

const auth = vi.hoisted(() => ({ signUp: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));

function renderPage() {
  render(
    <MemoryRouter>
      <SignupPage />
    </MemoryRouter>,
  );
}

async function fill({ consent = true } = {}) {
  await userEvent.type(screen.getByLabelText('Prénom (facultatif)'), 'Théo');
  await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
  await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123');
  if (consent) await userEvent.click(screen.getByRole('checkbox'));
  await userEvent.click(screen.getByRole('button', { name: 'Créer mon compte' }));
}

beforeEach(() => auth.signUp.mockReset().mockResolvedValue('signed-in'));

describe('SignupPage', () => {
  it('annonce le compte créé en attente de confirmation comme un succès, sans formulaire', async () => {
    auth.signUp.mockResolvedValueOnce('confirmation-required');
    renderPage();
    await fill();
    expect(await screen.findByRole('status')).toHaveTextContent(/Compte créé/);
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Créer mon compte' })).not.toBeInTheDocument();
  });
  it('exige le consentement, case non précochée', async () => {
    renderPage();
    expect(screen.getByRole('checkbox')).not.toBeChecked();
    await fill({ consent: false });
    expect(
      await screen.findByText('Ton consentement est nécessaire pour créer un compte.'),
    ).toBeInTheDocument();
    expect(auth.signUp).not.toHaveBeenCalled();
  });
  it('crée le compte avec le prénom', async () => {
    renderPage();
    await fill();
    expect(auth.signUp).toHaveBeenCalledWith(
      { displayName: 'Théo', email: 'theo@exemple.fr', password: 'secret123' },
      expect.stringMatching(/^http:\/\/localhost(:\d+)?\/$/),
    );
  });
  it('explique un échec d’inscription', async () => {
    auth.signUp.mockRejectedValueOnce(new DataError(SIGNUP_FAILED_ERROR));
    renderPage();
    await fill();
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Inscription impossible pour le moment',
    );
  });
  it('relie le consentement à la page Confidentialité, dans un nouvel onglet', () => {
    renderPage();
    // jsdom retire l'espace de tête du texte masqué ; un navigateur lit « En savoir plus (nouvel onglet) ».
    const link = screen.getByRole('link', { name: /^En savoir plus ?\(nouvel onglet\)$/ });
    expect(link).toHaveAttribute('href', '/confidentialite');
    // Nouvel onglet : la saisie en cours n'est pas perdue.
    expect(link).toHaveAttribute('target', '_blank');
    expect(link).toHaveAttribute('rel', expect.stringContaining('noopener'));
  });
});
