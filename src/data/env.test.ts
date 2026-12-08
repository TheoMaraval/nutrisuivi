import { describe, expect, it } from 'vitest';
import { readSupabaseEnv } from './env';

function jwt(payload: object): string {
  const encode = (value: object) =>
    btoa(JSON.stringify(value)).replace(/=+$/, '').replace(/\+/g, '-').replace(/\//g, '_');
  return `${encode({ alg: 'HS256', typ: 'JWT' })}.${encode(payload)}.signature`;
}

const VALID = {
  VITE_SUPABASE_URL: 'https://abcdefgh.supabase.co',
  VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_publishable_abc123',
};

describe('readSupabaseEnv', () => {
  it('renvoie l’URL et la clé publishable', () => {
    expect(readSupabaseEnv(VALID)).toEqual({
      url: 'https://abcdefgh.supabase.co',
      publishableKey: 'sb_publishable_abc123',
    });
  });
  it('retire les espaces et la barre oblique finale', () => {
    expect(
      readSupabaseEnv({
        VITE_SUPABASE_URL: ' https://abcdefgh.supabase.co/ ',
        VITE_SUPABASE_PUBLISHABLE_KEY: ' sb_publishable_abc123 ',
      }),
    ).toEqual({ url: 'https://abcdefgh.supabase.co', publishableKey: 'sb_publishable_abc123' });
  });
  it('exige les deux variables', () => {
    expect(() => readSupabaseEnv({ VITE_SUPABASE_URL: VALID.VITE_SUPABASE_URL })).toThrow(
      /Configuration Supabase manquante/,
    );
    expect(() =>
      readSupabaseEnv({ VITE_SUPABASE_PUBLISHABLE_KEY: VALID.VITE_SUPABASE_PUBLISHABLE_KEY }),
    ).toThrow(/Configuration Supabase manquante/);
    expect(() => readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: '   ' })).toThrow(
      /Configuration Supabase manquante/,
    );
  });
  it('refuse une URL invalide ou non chiffrée', () => {
    expect(() => readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'pas une url' })).toThrow(
      /VITE_SUPABASE_URL invalide/,
    );
    expect(() => readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'http://exemple.fr' })).toThrow(
      /https/,
    );
  });
  it('ne répète jamais la valeur de l’URL dans l’erreur', () => {
    expect(() => readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'sb_secret_abc' })).toThrow(
      /VITE_SUPABASE_URL invalide/,
    );
    try {
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'sb_secret_abc' });
    } catch (error) {
      expect((error as Error).message).not.toContain('sb_secret_abc');
    }
  });
  it.each([
    ['des identifiants', 'https://u:p@x.supabase.co'],
    ['un chemin', 'https://x.supabase.co/rest/v1'],
    ['une requête', 'https://x.supabase.co?x=1'],
    ['un fragment', 'https://x.supabase.co#h'],
  ])('refuse une URL avec %s', (_label, value) => {
    expect(() => readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: value })).toThrow(/origine/);
    try {
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: value });
    } catch (error) {
      expect((error as Error).message).not.toContain(value);
    }
  });
  it('accepte http pour une boucle locale IPv6', () => {
    expect(readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'http://[::1]:54321' }).url).toBe(
      'http://[::1]:54321',
    );
  });
  it('accepte http pour un Supabase local', () => {
    expect(readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'http://localhost:54321' }).url).toBe(
      'http://localhost:54321',
    );
    expect(readSupabaseEnv({ ...VALID, VITE_SUPABASE_URL: 'http://127.0.0.1:54321' }).url).toBe(
      'http://127.0.0.1:54321',
    );
  });
  it('refuse une clé secrète au nouveau format', () => {
    expect(() =>
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: 'sb_secret_xyz' }),
    ).toThrow(/Clé secrète détectée/);
  });
  it('refuse une ancienne clé service_role (JWT)', () => {
    expect(() =>
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: jwt({ role: 'service_role' }) }),
    ).toThrow(/Clé secrète détectée/);
  });
  it('accepte une ancienne clé anon (JWT) et ignore un jeton illisible', () => {
    const anon = jwt({ role: 'anon' });
    expect(readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: anon }).publishableKey).toBe(
      anon,
    );
    expect(
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: 'a.%%%.c' }).publishableKey,
    ).toBe('a.%%%.c');
    const noRole = jwt({ sub: 'x' });
    expect(
      readSupabaseEnv({ ...VALID, VITE_SUPABASE_PUBLISHABLE_KEY: noRole }).publishableKey,
    ).toBe(noRole);
  });
});
