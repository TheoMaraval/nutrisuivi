import { beforeEach, describe, expect, it, vi } from 'vitest';
import { consumeAuthLinkError, hasAuthCode, pkceFailureMessage } from './authLinkError';

const EXPIRED = 'Ce lien a expiré ou a déjà servi. Redemande un email.';
const OTHER_BROWSER =
  'Ouvre le lien dans le navigateur où tu as demandé l’email, ou redemande-en un.';

function consumeAt(path: string) {
  window.history.replaceState({ idx: 3 }, '', path);
  return consumeAuthLinkError(window.location, window.history);
}

beforeEach(() => window.history.replaceState(null, '', '/'));

describe('consumeAuthLinkError', () => {
  it('lit l’erreur dans la query string et nettoie l’URL', () => {
    const message = consumeAt(
      '/?error=access_denied&error_code=otp_expired&error_description=Email+link+is+invalid',
    );
    expect(message).toBe(EXPIRED);
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('');
  });
  it('lit l’erreur dans le hash, que HashRouter prendrait sinon pour un chemin', () => {
    const message = consumeAt(
      '/#error=access_denied&error_code=flow_state_not_found&error_description=x',
    );
    expect(message).toBe(OTHER_BROWSER);
    expect(window.location.hash).toBe('');
  });
  it('retombe sur `error` sans `error_code`', () => {
    expect(consumeAt('/?error=bad_code_verifier')).toBe(OTHER_BROWSER);
  });
  it('donne le message « lien expiré » pour un code inconnu', () => {
    expect(consumeAt('/?error=server_error&error_code=quelque_chose')).toBe(EXPIRED);
    expect(consumeAt('/#error_description=Erreur+inconnue')).toBe(EXPIRED);
  });
  it('garde les autres paramètres, le chemin de base et le hash de route', () => {
    consumeAt('/app/?lang=fr&error=access_denied&error_code=otp_expired#/connexion');
    expect(window.location.pathname).toBe('/app/');
    expect(window.location.search).toBe('?lang=fr');
    expect(window.location.hash).toBe('#/connexion');
  });
  it('garde les paramètres non liés à l’erreur dans le hash', () => {
    consumeAt('/#error_code=otp_expired&autre=1');
    expect(window.location.hash).toBe('#autre=1');
  });
  it('conserve l’état de l’historique', () => {
    consumeAt('/?error_code=otp_expired');
    expect(window.history.state).toEqual({ idx: 3 });
  });
  it('ne touche pas une URL sans erreur', () => {
    window.history.replaceState(null, '', '/?code=abc#/connexion');
    const replaceState = vi.spyOn(window.history, 'replaceState');
    expect(consumeAuthLinkError(window.location, window.history)).toBeNull();
    expect(replaceState).not.toHaveBeenCalled();
    replaceState.mockRestore();
    expect(window.location.search).toBe('?code=abc');
    expect(window.location.hash).toBe('#/connexion');
  });
  it('survit à un chemin commençant par // (une URL relative serait lue comme un autre hôte)', () => {
    window.history.replaceState(null, '', '/');
    const href = `${window.location.origin}//evil.example/?error=access_denied&error_code=otp_expired`;
    expect(() => consumeAuthLinkError({ href }, window.history)).not.toThrow();
    expect(window.location.origin).toBe('http://localhost:3000');
    expect(window.location.pathname).toBe('//evil.example/');
    expect(window.location.search).toBe('');
  });
});

describe('hasAuthCode', () => {
  it('repère un code PKCE dans la query string', () => {
    expect(hasAuthCode('https://exemple.fr/?code=abc#/')).toBe(true);
    expect(hasAuthCode('https://exemple.fr/#/connexion')).toBe(false);
  });
});

describe('pkceFailureMessage', () => {
  it('invite à ouvrir le lien dans le bon navigateur', () => {
    expect(pkceFailureMessage()).toBe(OTHER_BROWSER);
  });
});
