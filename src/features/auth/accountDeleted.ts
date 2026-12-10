const KEY = 'nutrisuivi.accountDeleted';

/** Posé juste avant la suppression du compte, lu par la page de connexion qui suit la déconnexion. */
export function markAccountDeleted(): void {
  try {
    sessionStorage.setItem(KEY, '1');
  } catch {
    // sessionStorage indisponible : le message de confirmation ne s'affichera pas, rien de plus.
  }
}

export function clearAccountDeleted(): void {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // idem
  }
}

export function wasAccountDeleted(): boolean {
  try {
    return sessionStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}
