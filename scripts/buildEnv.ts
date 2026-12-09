import { readSupabaseEnv, type SupabaseEnvSource } from '../src/data/env.ts';

/** `/`, ou des segments simples entourés de barres obliques : `/nutrisuivi/`. */
const BASE_PATTERN = /^\/(?:[A-Za-z0-9._-]+\/)*$/;

/**
 * Chemin public du site (option `base` de Vite) : `/` en local, `/<dépôt>/` sur GitHub Pages.
 * Les deux barres obliques sont exigées : sans la dernière, les fichiers seraient cherchés à côté
 * du dossier du dépôt.
 */
export function publicBase(raw: string | undefined): string {
  const value = raw?.trim();
  if (!value) return '/';
  if (!BASE_PATTERN.test(value)) {
    throw new Error('VITE_BASE doit commencer et finir par « / » (ex. /nutrisuivi/).');
  }
  return value;
}

/**
 * Garde-fou avant le build : configuration Supabase valide et sans clé secrète. En CI
 * (`required`), les deux variables sont exigées ; en local, un build sans `.env.local` reste
 * possible.
 */
export function checkBuildEnv(env: SupabaseEnvSource, { required }: { required: boolean }): void {
  const configured =
    env.VITE_SUPABASE_URL !== undefined || env.VITE_SUPABASE_PUBLISHABLE_KEY !== undefined;
  if (required || configured) readSupabaseEnv(env);
}
