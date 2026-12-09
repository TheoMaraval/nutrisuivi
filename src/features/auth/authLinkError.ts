import { authErrorMessage, GENERIC_ERROR, LINK_EXPIRED } from '../../data/errors';

/** Paramètres ajoutés par Supabase Auth quand un lien d'email échoue (expiré, déjà servi…). */
const ERROR_PARAMS = ['error', 'error_code', 'error_description'] as const;

function hasErrorParam(params: URLSearchParams): boolean {
  return ERROR_PARAMS.some((name) => params.has(name));
}

function linkErrorMessage(params: URLSearchParams): string {
  const code = params.get('error_code') || params.get('error') || undefined;
  const message = code ? authErrorMessage({ code }) : GENERIC_ERROR;
  return message === GENERIC_ERROR ? LINK_EXPIRED : message;
}

/**
 * Lit l'erreur d'un lien d'email renvoyée par Supabase Auth (`?error_code=…` ou `#error_code=…`),
 * la retire de l'URL et renvoie le message à montrer, ou `null` sans erreur.
 *
 * À appeler une seule fois, avant le montage de HashRouter : sinon `#error=…` serait lu comme un
 * chemin. Les autres paramètres et un hash de route (`#/…`) sont conservés.
 */
export function consumeAuthLinkError(
  location: Pick<Location, 'href'>,
  history: Pick<History, 'state' | 'replaceState'>,
): string | null {
  const url = new URL(location.href);
  const hash = url.hash.slice(1);
  const hashParams = hash && !hash.startsWith('/') ? new URLSearchParams(hash) : null;
  const source = hasErrorParam(url.searchParams)
    ? url.searchParams
    : hashParams && hasErrorParam(hashParams)
      ? hashParams
      : null;
  if (!source) return null;

  const message = linkErrorMessage(source);
  for (const name of ERROR_PARAMS) {
    url.searchParams.delete(name);
    hashParams?.delete(name);
  }
  if (hashParams) url.hash = hashParams.toString();
  history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
  return message;
}

/** Vrai si l'URL porte un code PKCE (`?code=…`) que supabase-js doit échanger contre une session. */
export function hasAuthCode(href: string): boolean {
  return new URL(href).searchParams.has('code');
}

/**
 * Échange PKCE raté (vérificateur absent : autre navigateur ; flux expiré ou déjà servi) :
 * supabase-js n'émet aucun événement d'erreur, seulement INITIAL_SESSION sans session.
 */
export function pkceFailureMessage(): string {
  return authErrorMessage({ code: 'flow_state_not_found' });
}
