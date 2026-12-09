import { describe, expect, it } from 'vitest';
import { checkBuildEnv, publicBase } from './buildEnv';

const VALID = {
  VITE_SUPABASE_URL: 'https://abcdefgh.supabase.co',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc123',
};

describe('publicBase', () => {
  it('vaut « / » sans valeur', () => {
    expect(publicBase(undefined)).toBe('/');
    expect(publicBase('')).toBe('/');
    expect(publicBase('   ')).toBe('/');
  });
  it('garde un chemin entouré de barres obliques', () => {
    expect(publicBase('/')).toBe('/');
    expect(publicBase('/nutrisuivi/')).toBe('/nutrisuivi/');
    expect(publicBase(' /nutrisuivi/ ')).toBe('/nutrisuivi/');
  });
  it.each(['nutrisuivi', '/nutrisuivi', 'nutrisuivi/', '//', '/a b/', 'https://x.fr/'])(
    'refuse %j',
    (value) => {
      expect(() => publicBase(value)).toThrow(/VITE_BASE/);
    },
  );
});

describe('checkBuildEnv', () => {
  it('laisse construire en local sans configuration Supabase', () => {
    expect(() => checkBuildEnv({}, { required: false })).not.toThrow();
  });
  it('exige les deux variables en CI', () => {
    expect(() => checkBuildEnv({}, { required: true })).toThrow(/Configuration Supabase manquante/);
    expect(() =>
      checkBuildEnv(
        { VITE_SUPABASE_URL: '', VITE_SUPABASE_PUBLISHABLE_KEY: '' },
        { required: true },
      ),
    ).toThrow(/Configuration Supabase manquante/);
  });
  it('accepte une configuration valide en CI', () => {
    expect(() => checkBuildEnv(VALID, { required: true })).not.toThrow();
  });
  it('refuse une clé secrète même hors CI', () => {
    expect(() =>
      checkBuildEnv(
        { ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_abcdefgh' },
        { required: false },
      ),
    ).toThrow(/Clé secrète détectée/);
  });
});
