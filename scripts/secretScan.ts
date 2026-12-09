import { jwtRole } from '../src/data/env.ts';

export type SecretKind = 'clé sb_secret_' | 'JWT service_role';

/** Une valeur de clé : le préfixe suivi d'au moins 8 caractères (le garde-fou n'a que le préfixe). */
const SB_SECRET_VALUE = /sb_secret_[A-Za-z0-9_-]{8,}/;
const JWT = /eyJ[A-Za-z0-9_-]+\.eyJ[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/g;

/** Types de clés secrètes Supabase présents dans `text`, sans jamais renvoyer leur valeur. */
export function findSecretKinds(text: string): SecretKind[] {
  const kinds: SecretKind[] = [];
  if (SB_SECRET_VALUE.test(text)) kinds.push('clé sb_secret_');
  for (const [token] of text.matchAll(JWT)) {
    if (jwtRole(token) === 'service_role') {
      kinds.push('JWT service_role');
      break;
    }
  }
  return kinds;
}
