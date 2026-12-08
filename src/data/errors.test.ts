import { describe, expect, it } from 'vitest';
import {
  authErrorMessage,
  DataError,
  GENERIC_ERROR,
  NOT_ALLOWED_ERROR,
  unwrap,
  userMessage,
} from './errors';

describe('authErrorMessage', () => {
  it.each([
    ['invalid_credentials', 'Email ou mot de passe incorrect.'],
    ['user_already_exists', 'Un compte existe déjà avec cet email. Connecte-toi.'],
    ['email_exists', 'Un compte existe déjà avec cet email. Connecte-toi.'],
    ['weak_password', 'Mot de passe trop faible : 8 caractères minimum.'],
    ['same_password', 'Choisis un mot de passe différent de l’actuel.'],
    ['email_address_invalid', 'Adresse email invalide.'],
    ['over_request_rate_limit', 'Trop de tentatives. Réessaie dans quelques minutes.'],
    ['over_email_send_rate_limit', 'Trop de tentatives. Réessaie dans quelques minutes.'],
    ['session_expired', 'Ta session a expiré. Reconnecte-toi.'],
    ['otp_expired', 'Ce lien a expiré ou a déjà servi. Redemande un email.'],
    ['bad_code_verifier', 'Ce lien a expiré ou a déjà servi. Redemande un email.'],
    ['signup_disabled', 'Les inscriptions sont fermées pour le moment.'],
    ['unexpected_failure', NOT_ALLOWED_ERROR],
  ])('traduit le code %s', (code, message) => {
    expect(authErrorMessage({ code })).toBe(message);
  });
  it('traduit un 429 sans code', () => {
    expect(authErrorMessage({ status: 429 })).toBe(
      'Trop de tentatives. Réessaie dans quelques minutes.',
    );
  });
  it('reconnaît le refus du trigger d’inscription par son message', () => {
    expect(authErrorMessage({ message: 'Database error saving new user' })).toBe(NOT_ALLOWED_ERROR);
  });
  it('reconnaît une coupure réseau', () => {
    expect(authErrorMessage({ name: 'AuthRetryableFetchError' })).toBe(
      'Connexion impossible. Vérifie ton réseau.',
    );
    expect(authErrorMessage({ message: 'Failed to fetch' })).toBe(
      'Connexion impossible. Vérifie ton réseau.',
    );
    expect(authErrorMessage({ message: 'Load failed' })).toBe(
      'Connexion impossible. Vérifie ton réseau.',
    );
  });
  it('ne se laisse pas tromper par les propriétés héritées et renvoie le message générique', () => {
    expect(authErrorMessage({ code: 'toString' })).toBe(GENERIC_ERROR);
    expect(authErrorMessage({})).toBe(GENERIC_ERROR);
  });
});

describe('userMessage', () => {
  it('renvoie le message d’une DataError et masque les autres erreurs', () => {
    expect(userMessage(new DataError('Message clair.'))).toBe('Message clair.');
    expect(userMessage(new Error('stack technique'))).toBe(GENERIC_ERROR);
    expect(userMessage('oups')).toBe(GENERIC_ERROR);
  });
});

describe('unwrap', () => {
  it('renvoie les données d’une réponse réussie', () => {
    expect(unwrap({ data: [1, 2], error: null })).toEqual([1, 2]);
  });
  it('lève une DataError générique en cas d’erreur, avec la cause', () => {
    const cause = { message: 'permission denied' };
    const error = (() => {
      try {
        unwrap({ data: null, error: cause });
      } catch (e) {
        return e;
      }
    })();
    expect(error).toBeInstanceOf(DataError);
    expect((error as DataError).message).toBe(GENERIC_ERROR);
    expect((error as DataError).cause).toBe(cause);
  });
  it('lève aussi une DataError si la réponse est vide', () => {
    expect(() => unwrap({ data: null, error: null })).toThrow(DataError);
  });
});
