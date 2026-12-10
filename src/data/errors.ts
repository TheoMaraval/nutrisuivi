/** Erreur de la couche données dont le message peut être montré tel quel à l'utilisateur. */
export class DataError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options);
    this.name = 'DataError';
  }
}

export const GENERIC_ERROR = 'Une erreur est survenue. Réessaie dans un instant.';
export const SIGNUP_FAILED_ERROR =
  'Inscription impossible pour le moment. Vérifie ta saisie et réessaie.';
const RATE_LIMITED = 'Trop de tentatives. Réessaie dans quelques minutes.';
const NETWORK = 'Connexion impossible. Vérifie ton réseau.';
export const LINK_EXPIRED = 'Ce lien a expiré ou a déjà servi. Redemande un email.';
export const ALREADY_EXISTS = 'Un compte existe déjà avec cet email. Connecte-toi.';
const OTHER_BROWSER =
  'Ouvre le lien dans le navigateur où tu as demandé l’email, ou redemande-en un.';
const SESSION_EXPIRED = 'Ta session a expiré. Reconnecte-toi.';

const AUTH_MESSAGES: Record<string, string> = {
  invalid_credentials: 'Email ou mot de passe incorrect.',
  user_already_exists: ALREADY_EXISTS,
  email_exists: ALREADY_EXISTS,
  weak_password:
    'Mot de passe trop faible : choisis-en un plus long et moins courant (8 caractères minimum).',
  same_password: 'Choisis un mot de passe différent de l’actuel.',
  email_address_invalid: 'Adresse email invalide.',
  over_request_rate_limit: RATE_LIMITED,
  over_email_send_rate_limit: RATE_LIMITED,
  session_expired: SESSION_EXPIRED,
  session_not_found: SESSION_EXPIRED,
  refresh_token_not_found: SESSION_EXPIRED,
  otp_expired: LINK_EXPIRED,
  flow_state_expired: LINK_EXPIRED,
  flow_state_not_found: OTHER_BROWSER,
  bad_code_verifier: OTHER_BROWSER,
  email_address_not_authorized:
    'Impossible d’envoyer un email à cette adresse pour le moment. Vérifie l’adresse ou réessaie plus tard.',
  email_not_confirmed: 'Confirme d’abord ton email avec le lien que tu as reçu, puis connecte-toi.',
  validation_failed: 'Email ou mot de passe invalide.',
  signup_disabled: 'Les inscriptions sont fermées pour le moment.',
};

export interface AuthErrorLike {
  code?: string;
  status?: number;
  message?: string;
  name?: string;
}

function isNetworkError(error: { name?: string; message?: string }): boolean {
  return (
    error.name === 'AuthRetryableFetchError' ||
    /Failed to fetch|NetworkError|Load failed/.test(error.message ?? '')
  );
}

/**
 * Message en français pour une erreur Supabase Auth ; jamais de détail technique.
 * Avec `signUp`, un échec serveur est un refus du trigger d'inscription (consentement manquant).
 */
export function authErrorMessage(error: AuthErrorLike, context?: { signUp?: boolean }): string {
  if (
    context?.signUp &&
    (error.code === 'unexpected_failure' ||
      error.message?.includes('Database error saving new user'))
  ) {
    return SIGNUP_FAILED_ERROR;
  }
  if (error.code && Object.hasOwn(AUTH_MESSAGES, error.code)) return AUTH_MESSAGES[error.code];
  if (error.status === 429) return RATE_LIMITED;
  if (isNetworkError(error)) return NETWORK;
  return GENERIC_ERROR;
}

export const WRONG_CURRENT_PASSWORD = 'Mot de passe actuel incorrect.';

/** Connexion refusée parce que l'email n'est pas encore confirmé (proposer un renvoi). */
export function isEmailNotConfirmed(error: unknown): boolean {
  return (
    error instanceof DataError &&
    (error.cause as AuthErrorLike | undefined)?.code === 'email_not_confirmed'
  );
}

/** Message à afficher pour une erreur quelconque. */
export function userMessage(error: unknown): string {
  return error instanceof DataError ? error.message : GENERIC_ERROR;
}

function toDataError(error: unknown): DataError {
  const { code, message } = error as { code?: string; message?: string };
  let text = GENERIC_ERROR;
  if (code === 'PGRST301' || code === 'PGRST303') text = SESSION_EXPIRED;
  else if (isNetworkError({ message })) text = NETWORK;
  return new DataError(text, { cause: error });
}

/** Données d'une réponse PostgREST, ou DataError (la cause garde le détail). */
export function unwrap<T>(result: { data: T | null; error: unknown }): NonNullable<T> {
  const { data, error } = result;
  if (error) throw toDataError(error);
  if (data == null) throw new DataError(GENERIC_ERROR, { cause: new Error('Réponse vide') });
  return data;
}

/** Pour une requête sans données en retour (suppression) : DataError en cas d'échec. */
export function ensureOk(result: { error: unknown }): void {
  if (result.error) throw toDataError(result.error);
}
