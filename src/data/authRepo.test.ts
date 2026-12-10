import { describe, expect, it, vi } from 'vitest';
import { createAuthRepo } from './authRepo';
import {
  ALREADY_EXISTS,
  DataError,
  GENERIC_ERROR,
  LINK_EXPIRED,
  SIGNUP_FAILED_ERROR,
} from './errors';
import type { AppSupabaseClient } from './supabaseClient';

const ROOT = 'http://localhost:5173/';

function setup() {
  const unsubscribe = vi.fn();
  const auth = {
    signInWithPassword: vi.fn().mockResolvedValue({ data: { session: {} }, error: null }),
    signUp: vi.fn().mockResolvedValue({ data: { session: {} }, error: null }),
    verifyOtp: vi.fn().mockResolvedValue({ data: { session: {}, user: {} }, error: null }),
    signOut: vi.fn().mockResolvedValue({ error: null }),
    resetPasswordForEmail: vi.fn().mockResolvedValue({ data: {}, error: null }),
    updateUser: vi.fn().mockResolvedValue({ data: { user: {} }, error: null }),
    resend: vi.fn().mockResolvedValue({ data: {}, error: null }),
    onAuthStateChange: vi.fn().mockReturnValue({ data: { subscription: { unsubscribe } } }),
  };
  const repo = createAuthRepo({ auth } as unknown as AppSupabaseClient);
  return { auth, repo, unsubscribe };
}

describe('authRepo', () => {
  it('se connecte avec un email normalisé', async () => {
    const { auth, repo } = setup();
    await repo.signIn({ email: '  Theo@Exemple.FR ', password: 'secret123' });
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'theo@exemple.fr',
      password: 'secret123',
    });
  });
  it('traduit une erreur de connexion en DataError', async () => {
    const { auth, repo } = setup();
    auth.signInWithPassword.mockResolvedValueOnce({
      data: { session: null },
      error: { code: 'invalid_credentials', status: 400, message: 'Invalid login credentials' },
    });
    await expect(repo.signIn({ email: 'a@b.fr', password: 'x' })).rejects.toEqual(
      new DataError('Email ou mot de passe incorrect.'),
    );
  });
  it('demande de confirmer l’email quand la connexion est refusée pour ce motif', async () => {
    const { auth, repo } = setup();
    auth.signInWithPassword.mockResolvedValueOnce({
      data: { session: null },
      error: { code: 'email_not_confirmed', status: 400, message: 'Email not confirmed' },
    });
    await expect(repo.signIn({ email: 'a@b.fr', password: 'x' })).rejects.toEqual(
      new DataError('Confirme d’abord ton email avec le lien que tu as reçu, puis connecte-toi.'),
    );
  });
  it('inscrit avec le consentement et le prénom dans les métadonnées', async () => {
    const { auth, repo } = setup();
    await repo.signUp(
      { email: 'Theo@exemple.fr', password: 'secret123', displayName: ' Théo ' },
      ROOT,
    );
    expect(auth.signUp).toHaveBeenCalledWith({
      email: 'theo@exemple.fr',
      password: 'secret123',
      options: { emailRedirectTo: ROOT, data: { consent: true, display_name: 'Théo' } },
    });
  });
  it('valide un lien d’email par son token_hash', async () => {
    const { auth, repo } = setup();
    await repo.verifyEmailLink('abc123', 'recovery');
    expect(auth.verifyOtp).toHaveBeenCalledWith({ token_hash: 'abc123', type: 'recovery' });
  });
  it('explique un lien d’email expiré ou déjà utilisé', async () => {
    const { auth, repo } = setup();
    auth.verifyOtp.mockResolvedValueOnce({
      data: { session: null, user: null },
      error: { code: 'otp_expired', status: 403, message: 'Email link is invalid or has expired' },
    });
    await expect(repo.verifyEmailLink('abc123', 'email')).rejects.toEqual(
      new DataError(LINK_EXPIRED),
    );
  });
  it('signale un échec d’inscription', async () => {
    const { auth, repo } = setup();
    auth.signUp.mockResolvedValueOnce({
      data: { user: null, session: null },
      error: { code: 'unexpected_failure', status: 500, message: 'Database error saving new user' },
    });
    await expect(
      repo.signUp({ email: 'x@y.fr', password: 'secret123', displayName: '' }, ROOT),
    ).rejects.toEqual(new DataError(SIGNUP_FAILED_ERROR));
  });
  it('refuse un prénom de plus de 80 caractères sans appeler Supabase', async () => {
    const { auth, repo } = setup();
    await expect(
      repo.signUp(
        { email: 'x@y.fr', password: 'secret123', displayName: ` ${'a'.repeat(81)} ` },
        ROOT,
      ),
    ).rejects.toEqual(new DataError('Le prénom ne doit pas dépasser 80 caractères.'));
    expect(auth.signUp).not.toHaveBeenCalled();
    await repo.signUp(
      { email: 'x@y.fr', password: 'secret123', displayName: 'a'.repeat(80) },
      ROOT,
    );
    expect(auth.signUp).toHaveBeenCalledTimes(1);
  });
  it('refuse une adresse qui a déjà un compte confirmé (aucune identité renvoyée)', async () => {
    const { auth, repo } = setup();
    // Avec « Confirm email », Supabase répond 200 sans erreur (user_repeated_signup) : seule la
    // liste vide des identités trahit l'adresse déjà utilisée.
    auth.signUp.mockResolvedValueOnce({
      data: { user: { identities: [] }, session: null },
      error: null,
    });
    await expect(
      repo.signUp({ email: 'x@y.fr', password: 'secret123', displayName: '' }, ROOT),
    ).rejects.toEqual(new DataError(ALREADY_EXISTS));
  });
  it('accepte une nouvelle adresse qui renvoie une identité', async () => {
    const { auth, repo } = setup();
    auth.signUp.mockResolvedValueOnce({
      data: { user: { identities: [{ provider: 'email' }] }, session: null },
      error: null,
    });
    await expect(
      repo.signUp({ email: 'x@y.fr', password: 'secret123', displayName: '' }, ROOT),
    ).resolves.toBe('confirmation-required');
  });
  it('indique une inscription en attente de confirmation par email (pas une erreur)', async () => {
    const { auth, repo } = setup();
    auth.signUp.mockResolvedValueOnce({ data: { user: {}, session: null }, error: null });
    await expect(
      repo.signUp({ email: 'x@y.fr', password: 'secret123', displayName: '' }, ROOT),
    ).resolves.toBe('confirmation-required');
  });
  it('indique une inscription connectée quand la session est ouverte', async () => {
    const { auth, repo } = setup();
    auth.signUp.mockResolvedValueOnce({ data: { user: {}, session: {} }, error: null });
    await expect(
      repo.signUp({ email: 'x@y.fr', password: 'secret123', displayName: '' }, ROOT),
    ).resolves.toBe('signed-in');
  });
  it('se déconnecte', async () => {
    const { auth, repo } = setup();
    await repo.signOut();
    expect(auth.signOut).toHaveBeenCalled();
  });
  it('se déconnecte localement si la déconnexion globale échoue', async () => {
    const { auth, repo } = setup();
    auth.signOut
      .mockResolvedValueOnce({ error: { name: 'AuthRetryableFetchError' } })
      .mockResolvedValueOnce({ error: null });
    await expect(repo.signOut()).resolves.toBeUndefined();
    expect(auth.signOut).toHaveBeenLastCalledWith({ scope: 'local' });
  });
  it('propage l’erreur si la déconnexion locale échoue aussi', async () => {
    const { auth, repo } = setup();
    auth.signOut.mockResolvedValue({ error: { name: 'AuthRetryableFetchError' } });
    await expect(repo.signOut()).rejects.toThrow('Connexion impossible. Vérifie ton réseau.');
  });
  it('demande un email de réinitialisation avec l’URL de retour', async () => {
    const { auth, repo } = setup();
    await repo.requestPasswordReset(' Theo@exemple.fr', 'http://localhost:5173/');
    expect(auth.resetPasswordForEmail).toHaveBeenCalledWith('theo@exemple.fr', {
      redirectTo: 'http://localhost:5173/',
    });
  });
  it('propage une erreur de réinitialisation', async () => {
    const { auth, repo } = setup();
    auth.resetPasswordForEmail.mockResolvedValueOnce({ data: null, error: { status: 429 } });
    await expect(repo.requestPasswordReset('a@b.fr', 'http://x/')).rejects.toThrow(
      /Trop de tentatives/,
    );
  });
  it('traite unexpected_failure hors inscription comme une erreur générique', async () => {
    const { auth, repo } = setup();
    auth.resetPasswordForEmail.mockResolvedValueOnce({
      data: null,
      error: { code: 'unexpected_failure', status: 500, message: 'Error sending recovery email' },
    });
    await expect(repo.requestPasswordReset('a@b.fr', 'http://x/')).rejects.toEqual(
      new DataError(GENERIC_ERROR),
    );
  });
  it('change le mot de passe', async () => {
    const { auth, repo } = setup();
    await repo.updatePassword('nouveau123');
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nouveau123' });
  });
  it('propage une erreur de changement de mot de passe', async () => {
    const { auth, repo } = setup();
    auth.updateUser.mockResolvedValueOnce({
      data: { user: null },
      error: { code: 'same_password' },
    });
    await expect(repo.updatePassword('x')).rejects.toThrow(/différent/);
  });
  it('changement de mot de passe : vérifie l’actuel puis enregistre le nouveau', async () => {
    const { auth, repo } = setup();
    await repo.changePassword(' Theo@Example.com ', 'ancien-mdp', 'nouveau-mdp');
    expect(auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'theo@example.com',
      password: 'ancien-mdp',
    });
    expect(auth.updateUser).toHaveBeenCalledWith({ password: 'nouveau-mdp' });
  });
  it('changement de mot de passe : actuel faux, message dédié et rien n’est modifié', async () => {
    const { auth, repo } = setup();
    auth.signInWithPassword.mockResolvedValueOnce({
      data: { session: null },
      error: { code: 'invalid_credentials', status: 400 },
    });
    await expect(repo.changePassword('t@e.com', 'faux', 'nouveau-mdp')).rejects.toThrow(
      'Mot de passe actuel incorrect.',
    );
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
  it('changement de mot de passe : autre erreur de vérification traduite, rien modifié', async () => {
    const { auth, repo } = setup();
    auth.signInWithPassword.mockResolvedValueOnce({
      data: { session: null },
      error: { code: 'over_request_rate_limit', status: 429 },
    });
    await expect(repo.changePassword('t@e.com', 'a', 'b')).rejects.toThrow('Trop de tentatives');
    expect(auth.updateUser).not.toHaveBeenCalled();
  });
  it('changement de mot de passe : nouveau refusé, message traduit', async () => {
    const { auth, repo } = setup();
    auth.updateUser.mockResolvedValueOnce({
      data: { user: null },
      error: { code: 'same_password' },
    });
    await expect(repo.changePassword('t@e.com', 'a', 'a')).rejects.toThrow(
      'Choisis un mot de passe différent de l’actuel.',
    );
  });
  it('renvoie l’email d’inscription vers l’app', async () => {
    const { auth, repo } = setup();
    await repo.resendConfirmation(' T@E.com ', 'https://app.test/');
    expect(auth.resend).toHaveBeenCalledWith({
      type: 'signup',
      email: 't@e.com',
      options: { emailRedirectTo: 'https://app.test/' },
    });
  });
  it('traduit une erreur de renvoi', async () => {
    const { auth, repo } = setup();
    auth.resend.mockResolvedValueOnce({
      data: null,
      error: { code: 'over_email_send_rate_limit' },
    });
    await expect(repo.resendConfirmation('t@e.com', 'x')).rejects.toThrow('Trop de tentatives');
  });
  it('s’abonne aux changements de session et renvoie la désinscription', () => {
    const { auth, repo, unsubscribe } = setup();
    const listener = vi.fn();
    const stop = repo.onAuthChange(listener);
    expect(auth.onAuthStateChange).toHaveBeenCalledWith(listener);
    stop();
    expect(unsubscribe).toHaveBeenCalled();
  });
});
