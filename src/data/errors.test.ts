import { describe, expect, it } from 'vitest';
import {
  authErrorMessage,
  DataError,
  ensureOk,
  GENERIC_ERROR,
  isEmailNotConfirmed,
  SIGNUP_FAILED_ERROR,
  unwrap,
  userMessage,
} from './errors';

const DIFFERENT_BROWSER =
  'Ouvre le lien dans le navigateur où tu as demandé l’email, ou redemande-en un.';

describe('authErrorMessage', () => {
  it.each([
    ['invalid_credentials', 'Email ou mot de passe incorrect.'],
    ['user_already_exists', 'Un compte existe déjà avec cet email. Connecte-toi.'],
    ['email_exists', 'Un compte existe déjà avec cet email. Connecte-toi.'],
    [
      'weak_password',
      'Mot de passe trop faible : choisis-en un plus long et moins courant (8 caractères minimum).',
    ],
    ['same_password', 'Choisis un mot de passe différent de l’actuel.'],
    ['email_address_invalid', 'Adresse email invalide.'],
    ['over_request_rate_limit', 'Trop de tentatives. Réessaie dans quelques minutes.'],
    ['over_email_send_rate_limit', 'Trop de tentatives. Réessaie dans quelques minutes.'],
    ['session_expired', 'Ta session a expiré. Reconnecte-toi.'],
    ['otp_expired', 'Ce lien a expiré ou a déjà servi. Redemande un email.'],
    ['flow_state_expired', 'Ce lien a expiré ou a déjà servi. Redemande un email.'],
    ['bad_code_verifier', DIFFERENT_BROWSER],
    ['flow_state_not_found', DIFFERENT_BROWSER],
    [
      'email_address_not_authorized',
      'Impossible d’envoyer un email à cette adresse pour le moment. Vérifie l’adresse ou réessaie plus tard.',
    ],
    [
      'email_not_confirmed',
      'Confirme d’abord ton email avec le lien que tu as reçu, puis connecte-toi.',
    ],
    ['validation_failed', 'Email ou mot de passe invalide.'],
    ['signup_disabled', 'Les inscriptions sont fermées pour le moment.'],
    ['unexpected_failure', GENERIC_ERROR],
  ])('traduit le code %s', (code, message) => {
    expect(authErrorMessage({ code })).toBe(message);
  });
  it('traduit un 429 sans code', () => {
    expect(authErrorMessage({ status: 429 })).toBe(
      'Trop de tentatives. Réessaie dans quelques minutes.',
    );
  });
  it('reconnaît le refus du trigger d’inscription seulement dans le contexte signUp', () => {
    const error = {
      code: 'unexpected_failure',
      status: 500,
      message: 'Database error saving new user',
    };
    expect(authErrorMessage(error, { signUp: true })).toBe(SIGNUP_FAILED_ERROR);
    expect(authErrorMessage({ message: error.message }, { signUp: true })).toBe(
      SIGNUP_FAILED_ERROR,
    );
    expect(authErrorMessage({ code: 'unexpected_failure' }, { signUp: true })).toBe(
      SIGNUP_FAILED_ERROR,
    );
    expect(authErrorMessage(error)).toBe(GENERIC_ERROR);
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
    expect(authErrorMessage({ message: 'NetworkError when attempting to fetch resource.' })).toBe(
      'Connexion impossible. Vérifie ton réseau.',
    );
  });
  it('ne se laisse pas tromper par les propriétés héritées et renvoie le message générique', () => {
    expect(authErrorMessage({ code: 'toString' })).toBe(GENERIC_ERROR);
    expect(authErrorMessage({})).toBe(GENERIC_ERROR);
  });
});

describe('isEmailNotConfirmed', () => {
  it('reconnaît une connexion refusée faute de confirmation', () => {
    const error = new DataError('x', { cause: { code: 'email_not_confirmed' } });
    expect(isEmailNotConfirmed(error)).toBe(true);
  });
  it('faux pour les autres erreurs', () => {
    expect(
      isEmailNotConfirmed(new DataError('x', { cause: { code: 'invalid_credentials' } })),
    ).toBe(false);
    expect(isEmailNotConfirmed(new DataError('x'))).toBe(false);
    expect(isEmailNotConfirmed(new Error('x'))).toBe(false);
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
  it.each(['PGRST301', 'PGRST303'])('traduit le code JWT %s en session expirée', (code) => {
    expect(() => unwrap({ data: null, error: { code, message: 'JWT expired' } })).toThrow(
      'Ta session a expiré. Reconnecte-toi.',
    );
  });
  it('traduit une coupure réseau', () => {
    for (const message of ['Failed to fetch', 'NetworkError when attempting', 'Load failed']) {
      expect(() => unwrap({ data: null, error: { message } })).toThrow(
        'Connexion impossible. Vérifie ton réseau.',
      );
    }
  });
  it('lève aussi une DataError si la réponse est vide', () => {
    expect(() => unwrap({ data: null, error: null })).toThrow(DataError);
  });
});

describe('ensureOk', () => {
  it('ne fait rien sans erreur', () => {
    expect(() => ensureOk({ error: null })).not.toThrow();
  });
  it('lève la même DataError que unwrap', () => {
    expect(() => ensureOk({ error: { message: 'Failed to fetch' } })).toThrow(
      'Connexion impossible. Vérifie ton réseau.',
    );
    expect(() => ensureOk({ error: { message: 'boom' } })).toThrow(GENERIC_ERROR);
  });
});
