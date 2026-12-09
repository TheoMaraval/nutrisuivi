import { beforeEach, describe, expect, it } from 'vitest';
import { isEmailLinkType, moveEmailLinkToRoute } from './emailLink';

function moveAt(path: string) {
  window.history.replaceState({ idx: 2 }, '', path);
  return moveEmailLinkToRoute(window.location, window.history);
}

beforeEach(() => window.history.replaceState(null, '', '/'));

describe('moveEmailLinkToRoute', () => {
  it('déplace token_hash et type de la requête vers la route #/lien', () => {
    expect(moveAt('/?token_hash=abc&type=email')).toBe(true);
    expect(window.location.pathname).toBe('/');
    expect(window.location.search).toBe('');
    expect(window.location.hash).toBe('#/lien?token_hash=abc&type=email');
  });
  it('garde le chemin de base, les autres paramètres et l’état de l’historique', () => {
    moveAt('/nutrisuivi/?lang=fr&token_hash=abc&type=recovery#/connexion');
    expect(window.location.pathname).toBe('/nutrisuivi/');
    expect(window.location.search).toBe('?lang=fr');
    expect(window.location.hash).toBe('#/lien?token_hash=abc&type=recovery');
    expect(window.history.state).toEqual({ idx: 2 });
  });
  it('transmet un lien sans type : l’écran expliquera qu’il est incomplet', () => {
    moveAt('/?token_hash=abc');
    expect(window.location.hash).toBe('#/lien?token_hash=abc');
  });
  it('ne touche pas une adresse sans token_hash', () => {
    expect(moveAt('/?code=xyz#/jour/2026-12-01')).toBe(false);
    expect(window.location.search).toBe('?code=xyz');
    expect(window.location.hash).toBe('#/jour/2026-12-01');
  });
  it('survit à un chemin commençant par // (une URL relative serait lue comme un autre hôte)', () => {
    window.history.replaceState(null, '', '/');
    const href = `${window.location.origin}//evil.example/?token_hash=abc&type=email`;
    expect(() => moveEmailLinkToRoute({ href }, window.history)).not.toThrow();
    expect(window.location.origin).toBe('http://localhost:3000');
    expect(window.location.pathname).toBe('//evil.example/');
    expect(window.location.hash).toBe('#/lien?token_hash=abc&type=email');
  });
});

describe('isEmailLinkType', () => {
  it('n’accepte que email et recovery', () => {
    expect(isEmailLinkType('email')).toBe(true);
    expect(isEmailLinkType('recovery')).toBe(true);
    expect(isEmailLinkType('signup')).toBe(false);
    expect(isEmailLinkType(null)).toBe(false);
  });
});
