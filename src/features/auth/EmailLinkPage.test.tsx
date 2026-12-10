import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DataError, LINK_EXPIRED } from '../../data/errors';
import { EmailLinkPage, INCOMPLETE_LINK } from './EmailLinkPage';

const auth = vi.hoisted(() => ({ verifyEmailLink: vi.fn() }));
vi.mock('../../data/repos', () => ({ getRepos: () => ({ auth }) }));

const authState = vi.hoisted(() => ({
  session: null as { user: { email: string } } | null,
}));
vi.mock('./AuthProvider', () => ({ useAuth: () => authState }));

function renderAt(path: string) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/lien" element={<EmailLinkPage />} />
        <Route path="/" element={<p>accueil</p>} />
        <Route path="/nouveau-mot-de-passe" element={<p>nouveau mot de passe</p>} />
      </Routes>
    </MemoryRouter>,
  );
}

beforeEach(() => {
  auth.verifyEmailLink.mockReset().mockResolvedValue(undefined);
  authState.session = null;
});

describe('EmailLinkPage', () => {
  it('prévient de la bascule de compte quand on est déjà connecté', () => {
    authState.session = { user: { email: 'moi@exemple.fr' } };
    renderAt('/lien?token_hash=abc&type=email');
    expect(screen.getByText(/Tu es connecté avec moi@exemple\.fr/)).toHaveTextContent(
      'tu basculeras sur celui-ci',
    );
  });
  it('n’avertit pas quand on est déconnecté', () => {
    renderAt('/lien?token_hash=abc&type=email');
    expect(screen.queryByText(/Tu es connecté avec/)).not.toBeInTheDocument();
  });
  it('ne valide rien à l’ouverture : un analyseur de liens ne consomme pas le lien', () => {
    renderAt('/lien?token_hash=abc&type=email');
    expect(screen.getByRole('heading', { name: 'Confirme ton adresse' })).toBeInTheDocument();
    expect(auth.verifyEmailLink).not.toHaveBeenCalled();
  });
  it('confirme l’adresse au clic puis ouvre l’app', async () => {
    renderAt('/lien?token_hash=abc&type=email');
    await userEvent.click(screen.getByRole('button', { name: 'Confirmer mon adresse' }));
    expect(auth.verifyEmailLink).toHaveBeenCalledWith('abc', 'email');
    expect(await screen.findByText('accueil')).toBeInTheDocument();
  });
  it('mène au choix du nouveau mot de passe pour un lien de réinitialisation', async () => {
    renderAt('/lien?token_hash=xyz&type=recovery');
    await userEvent.click(screen.getByRole('button', { name: 'Choisir un nouveau mot de passe' }));
    expect(auth.verifyEmailLink).toHaveBeenCalledWith('xyz', 'recovery');
    expect(await screen.findByText('nouveau mot de passe')).toBeInTheDocument();
  });
  it('explique un lien expiré et propose d’en redemander un', async () => {
    auth.verifyEmailLink.mockRejectedValueOnce(new DataError(LINK_EXPIRED));
    renderAt('/lien?token_hash=xyz&type=recovery');
    await userEvent.click(screen.getByRole('button', { name: 'Choisir un nouveau mot de passe' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(LINK_EXPIRED);
    expect(screen.getByRole('link', { name: 'Redemander un lien' })).toHaveAttribute(
      'href',
      '/mot-de-passe-oublie',
    );
  });
  it.each(['/lien?type=email', '/lien?token_hash=abc', '/lien?token_hash=abc&type=signup'])(
    'refuse un lien incomplet ou inconnu (%s)',
    (path) => {
      renderAt(path);
      expect(screen.getByRole('alert')).toHaveTextContent(INCOMPLETE_LINK);
      expect(screen.queryByRole('button')).toBeNull();
    },
  );
});
