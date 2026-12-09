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
  it('nomme les variables manquantes et renvoie vers les variables GitHub en CI', () => {
    const message = (env: Record<string, string>) => {
      try {
        checkBuildEnv(env, { required: true });
      } catch (error) {
        return (error as Error).message;
      }
      return '';
    };
    const both = message({});
    expect(both).toMatch(/VITE_SUPABASE_URL/);
    expect(both).toMatch(/VITE_SUPABASE_PUBLISHABLE_KEY/);
    expect(both).toMatch(/Settings/);
    expect(both).toMatch(/Variables/);
    expect(both).not.toMatch(/\.env\.local/);
    const onlyKey = message({
      VITE_SUPABASE_URL: VALID.VITE_SUPABASE_URL,
      VITE_SUPABASE_PUBLISHABLE_KEY: ' ',
    });
    expect(onlyKey).toMatch(/VITE_SUPABASE_PUBLISHABLE_KEY/);
    expect(onlyKey).not.toMatch(/VITE_SUPABASE_URL/);
    expect(onlyKey).toMatch(/ajoute-la /);
    expect(both).toMatch(/ajoute-les /);
    const onlyUrl = message({
      VITE_SUPABASE_URL: ' ',
      VITE_SUPABASE_PUBLISHABLE_KEY: VALID.VITE_SUPABASE_PUBLISHABLE_KEY,
    });
    expect(onlyUrl).toMatch(/VITE_SUPABASE_URL/);
    expect(onlyUrl).not.toMatch(/VITE_SUPABASE_PUBLISHABLE_KEY/);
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
