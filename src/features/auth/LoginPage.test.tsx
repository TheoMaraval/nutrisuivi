import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError } from '../../data/errors';
import { markAccountDeleted, wasAccountDeleted } from './accountDeleted';
import { LoginPage } from './LoginPage';

const auth = vi.hoisted(() => ({ signIn: vi.fn(), resendConfirmation: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));
const authState = vi.hoisted(() => ({ linkError: null as string | null, clearLinkError: vi.fn() }));
vi.mock('./AuthProvider', () => ({ useAuth: () => authState }));

function renderPage() {
  render(
    <MemoryRouter>
      <LoginPage />
    </MemoryRouter>,
  );
}

beforeEach(() => {
  sessionStorage.clear();
  auth.signIn.mockReset().mockResolvedValue(undefined);
  auth.resendConfirmation.mockReset().mockResolvedValue(undefined);
  authState.linkError = null;
  authState.clearLinkError.mockReset();
});

describe('LoginPage', () => {
  it('confirme la suppression du compte, une seule fois', () => {
    markAccountDeleted();
    renderPage();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Ton compte et toutes tes données ont été supprimés.',
    );
    expect(wasAccountDeleted()).toBe(false);
  });
  it('donne le focus au message de suppression pour qu’il soit annoncé', () => {
    markAccountDeleted();
    renderPage();
    expect(screen.getByRole('status')).toHaveFocus();
  });
  it('n’affiche pas ce message sans suppression', () => {
    renderPage();
    expect(screen.queryByText(/ont été supprimés/)).not.toBeInTheDocument();
  });
  it('valide les champs avant d’appeler Supabase', async () => {
    renderPage();
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByText('Saisis ton email.')).toBeInTheDocument();
    expect(screen.getByText('Saisis ton mot de passe.')).toBeInTheDocument();
    expect(auth.signIn).not.toHaveBeenCalled();
  });
  it('se connecte avec les identifiants saisis', async () => {
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(auth.signIn).toHaveBeenCalledWith({ email: 'theo@exemple.fr', password: 'secret123' });
  });
  it('affiche l’erreur traduite', async () => {
    auth.signIn.mockRejectedValueOnce(new DataError('Email ou mot de passe incorrect.'));
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'faux');
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Email ou mot de passe incorrect.');
  });
  it('propose l’inscription et le mot de passe oublié', () => {
    renderPage();
    expect(screen.getByRole('link', { name: 'Créer un compte' })).toHaveAttribute(
      'href',
      '/inscription',
    );
    expect(screen.getByRole('link', { name: 'Mot de passe oublié ?' })).toHaveAttribute(
      'href',
      '/mot-de-passe-oublie',
    );
  });
  it('explique un lien de réinitialisation expiré et propose d’en redemander un', async () => {
    authState.linkError = 'Ce lien a expiré ou a déjà servi. Redemande un email.';
    renderPage();
    expect(screen.getByRole('alert')).toHaveTextContent('Ce lien a expiré');
    const link = screen.getByRole('link', { name: 'Redemander un lien' });
    expect(link).toHaveAttribute('href', '/mot-de-passe-oublie');
    await userEvent.click(link);
    expect(authState.clearLinkError).toHaveBeenCalled();
  });
  it('oublie l’erreur de lien à la tentative de connexion', async () => {
    authState.linkError = 'Ce lien a expiré ou a déjà servi. Redemande un email.';
    renderPage();
    await userEvent.type(screen.getByLabelText('Email'), 'theo@exemple.fr');
    await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123');
    await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    expect(authState.clearLinkError).toHaveBeenCalled();
  });
  describe('email non confirmé', () => {
    const RESEND = 'Renvoyer l’email de confirmation';

    async function failUnconfirmed() {
      auth.signIn.mockRejectedValueOnce(
        new DataError('Confirme ton adresse email.', { cause: { code: 'email_not_confirmed' } }),
      );
      renderPage();
      await userEvent.type(screen.getByLabelText('Email'), 't@e.com');
      await userEvent.type(screen.getByLabelText('Mot de passe'), 'secret123');
      await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
    }

    it('propose de renvoyer l’email puis confirme l’envoi', async () => {
      await failUnconfirmed();
      await userEvent.click(await screen.findByRole('button', { name: RESEND }));
      expect(auth.resendConfirmation).toHaveBeenCalledWith('t@e.com', expect.any(String));
      expect(await screen.findByRole('status')).toHaveTextContent('Email renvoyé');
      expect(screen.queryByRole('button', { name: RESEND })).not.toBeInTheDocument();
      expect(screen.getByRole('status')).toHaveFocus();
    });
    it('ne propose pas le renvoi pour une autre erreur', async () => {
      auth.signIn.mockRejectedValueOnce(new DataError('Email ou mot de passe incorrect.'));
      renderPage();
      await userEvent.type(screen.getByLabelText('Email'), 't@e.com');
      await userEvent.type(screen.getByLabelText('Mot de passe'), 'faux');
      await userEvent.click(screen.getByRole('button', { name: 'Se connecter' }));
      await screen.findByRole('alert');
      expect(screen.queryByRole('button', { name: RESEND })).not.toBeInTheDocument();
    });
    it('affiche une alerte si le renvoi échoue', async () => {
      auth.resendConfirmation.mockRejectedValueOnce(new DataError('Trop de demandes.'));
      await failUnconfirmed();
      await userEvent.click(await screen.findByRole('button', { name: RESEND }));
      expect(await screen.findByText('Trop de demandes.')).toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
      expect(screen.getByText('Trop de demandes.')).toHaveFocus();
    });
  });
  it('n’affiche aucune alerte sans erreur de lien', () => {
    renderPage();
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    expect(screen.queryByRole('link', { name: 'Redemander un lien' })).not.toBeInTheDocument();
  });
});
