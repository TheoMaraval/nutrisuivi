import type { EmailLinkType } from '../../data/authRepo';

/** Écran où un lien d'email attend un clic avant d'être validé. */
export const EMAIL_LINK_PATH = '/lien';

const TYPES: readonly string[] = ['email', 'recovery'] satisfies EmailLinkType[];

export function isEmailLinkType(value: string | null): value is EmailLinkType {
  return value !== null && TYPES.includes(value);
}

/**
 * Les emails envoient `…/?token_hash=…&type=…` : dans la requête, que les redirections de suivi
 * des clics (Brevo) gardent toujours. Avant le montage de HashRouter, ces deux paramètres passent
 * dans la route `#/lien?…`, qui attend un clic avant de valider : un analyseur de liens qui ouvre
 * l'adresse (Microsoft Safe Links) ne consomme plus rien. Renvoie `true` si l'adresse a changé.
 */
export function moveEmailLinkToRoute(
  location: Pick<Location, 'href'>,
  history: Pick<History, 'state' | 'replaceState'>,
): boolean {
  const url = new URL(location.href);
  const tokenHash = url.searchParams.get('token_hash');
  if (!tokenHash) return false;
  const type = url.searchParams.get('type');
  url.searchParams.delete('token_hash');
  url.searchParams.delete('type');
  const params = new URLSearchParams({ token_hash: tokenHash });
  if (type !== null) params.set('type', type);
  url.hash = `#${EMAIL_LINK_PATH}?${params}`;
  history.replaceState(history.state, '', `${url.pathname}${url.search}${url.hash}`);
  return true;
}
