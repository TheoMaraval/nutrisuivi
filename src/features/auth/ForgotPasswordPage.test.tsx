import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { ForgotPasswordPage } from './ForgotPasswordPage';

const auth = vi.hoisted(() => ({ requestPasswordReset: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));

function renderPage() {
  render(
    <MemoryRouter>
      <ForgotPasswordPage />
    </MemoryRouter>,
  );
}

beforeEach(() => auth.requestPasswordReset.mockReset().mockResolvedValue(undefined));

describe('ForgotPasswordPage', () => {
  it('envoie le lien avec l’URL racine de l’app, sans révéler si le compte existe', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer le lien' }));
    expect(auth.requestPasswordReset).toHaveBeenCalledWith(
      'theo@exemple.fr',
      expect.stringMatching(/^http:\/\/localhost(:\d+)?\/$/),
    );
    expect(await screen.findByRole('status')).toHaveTextContent(
      'Si un compte existe pour cet email',
    );
  });
  it('affiche une erreur d’envoi', async () => {
    auth.requestPasswordReset.mockRejectedValueOnce(
      new DataError('Trop de tentatives. Réessaie dans quelques minutes.'),
    );
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.click(screen.getByRole('button', { name: 'Envoyer le lien' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Trop de tentatives');
  });
});
