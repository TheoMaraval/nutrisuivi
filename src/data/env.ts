export interface SupabaseEnv {
  url: string;
  publishableKey: string;
}

export type SupabaseEnvSource = Partial<
  Record<'VITE_SUPABASE_URL' | 'VITE_SUPABASE_PUBLISHABLE_KEY', string>
>;

const MISSING =
  'Configuration Supabase manquante : définis VITE_SUPABASE_URL et VITE_SUPABASE_PUBLISHABLE_KEY dans .env.local.';

/** Rôle porté par une ancienne clé Supabase au format JWT, ou null si ce n'en est pas une. */
export function jwtRole(key: string): string | null {
  const parts = key.split('.');
  if (parts.length !== 3) return null;
  try {
    const payload: unknown = JSON.parse(atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')));
    if (typeof payload === 'object' && payload !== null && 'role' in payload) {
      return typeof payload.role === 'string' ? payload.role : null;
    }
    return null;
  } catch {
    return null;
  }
}

/** Lit la configuration publique de Supabase et refuse toute clé secrète côté front. */
export function readSupabaseEnv(env: SupabaseEnvSource): SupabaseEnv {
  const url = env.VITE_SUPABASE_URL?.trim();
  const publishableKey = env.VITE_SUPABASE_PUBLISHABLE_KEY?.trim();
  if (!url || !publishableKey) throw new Error(MISSING);

  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    throw new Error('VITE_SUPABASE_URL invalide.');
  }
  const local =
    parsed.hostname === 'localhost' ||
    parsed.hostname === '127.0.0.1' ||
    parsed.hostname === '[::1]';
  if (parsed.protocol !== 'https:' && !(local && parsed.protocol === 'http:')) {
    throw new Error('VITE_SUPABASE_URL doit être en https.');
  }
  if (
    parsed.username ||
    parsed.password ||
    parsed.search ||
    parsed.hash ||
    parsed.pathname !== '/'
  ) {
    throw new Error(
      'VITE_SUPABASE_URL doit être une origine seule (https://xxx.supabase.co), sans identifiants, chemin, requête ni fragment.',
    );
  }
  if (publishableKey.startsWith('sb_secret_') || jwtRole(publishableKey) === 'service_role') {
    throw new Error(
      'Clé secrète détectée dans VITE_SUPABASE_PUBLISHABLE_KEY : seule la clé publishable va dans le front.',
    );
  }
  return { url: parsed.origin, publishableKey };
}
