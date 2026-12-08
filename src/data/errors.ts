/** Erreur de la couche données dont le message peut être montré tel quel à l'utilisateur. */
export class DataError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'DataError';
  }
}

export const GENERIC_ERROR = 'Une erreur est survenue. Réessaie dans un instant.';
export const NOT_ALLOWED_ERROR =
  'Cet email n’est pas autorisé à créer un compte. Demande au propriétaire de l’app de t’ajouter.';
const RATE_LIMITED = 'Trop de tentatives. Réessaie dans quelques minutes.';
const NETWORK = 'Connexion impossible. Vérifie ton réseau.';
const LINK_EXPIRED = 'Ce lien a expiré ou a déjà servi. Redemande un email.';
const ALREADY_EXISTS = 'Un compte existe déjà avec cet email. Connecte-toi.';
const SESSION_EXPIRED = 'Ta session a expiré. Reconnecte-toi.';

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Email ou mot de passe incorrect.',
  user_already_exists: ALREADY_EXISTS,
  email_exists: ALREADY_EXISTS,
  weak_password: 'Mot de passe trop faible : 8 caractères minimum.',
  same_password: 'Choisis un mot de passe différent de l’actuel.',
  email_address_invalid: 'Adresse email invalide.',
  over_request_rate_limit: RATE_LIMITED,
  over_email_send_rate_limit: RATE_LIMITED,
  session_expired: SESSION_EXPIRED,
  session_not_found: SESSION_EXPIRED,
  refresh_token_not_found: SESSION_EXPIRED,
  otp_expired: LINK_EXPIRED,
  flow_state_expired: LINK_EXPIRED,
  flow_state_not_found: LINK_EXPIRED,
  bad_code_verifier: LINK_EXPIRED,
  signup_disabled: 'Les inscriptions sont fermées pour le moment.',
  // Levée quand un trigger refuse l'inscription (email hors allowlist).
  unexpected_failure: NOT_ALLOWED_ERROR,
};

export interface AuthErrorLike {
  code?: string;
  status?: number;
  message?: string;
  name?: string;
}

/** Message en français pour une erreur Supabase Auth ; jamais de détail technique. */
export function authErrorMessage(error: AuthErrorLike): string {
  if (error.code && Object.hasOwn(AUTH_MESSAGES, error.code)) return AUTH_MESSAGES[error.code];
  if (error.status === 429) return RATE_LIMITED;
  if (error.message?.includes('Database error saving new user')) return NOT_ALLOWED_ERROR;
  if (
    error.name === 'AuthRetryableFetchError' ||
    error.message === 'Failed to fetch' ||
    error.message === 'Load failed'
  ) {
    return NETWORK;
  }
  return GENERIC_ERROR;
}

/** Message à afficher pour une erreur quelconque. */
export function userMessage(error: unknown): string {
  return error instanceof DataError ? error.message : GENERIC_ERROR;
}

/** Données d'une réponse PostgREST, ou DataError générique (la cause garde le détail). */
export function unwrap<T>(result: { data: T | null; error: unknown }): T {
  if (result.error || result.data === null) {
    throw new DataError(GENERIC_ERROR, { cause: result.error ?? new Error('Réponse vide') });
  }
  return result.data;
}
