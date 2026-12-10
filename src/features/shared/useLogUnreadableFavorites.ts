import { useEffect } from 'react';
import { logError } from '../../ui/logError';

/** Journalise (une fois par liste) les favoris illisibles que `favoritesRepo.list()` a mis à part. */
export function useLogUnreadableFavorites(
  unreadable: readonly { id: string; name: string }[] | undefined,
): void {
  const ids = unreadable?.map((favorite) => favorite.id).join(',') ?? '';
  useEffect(() => {
    if (ids === '') return;
    logError(new Error(`Favoris mal formés en base : ${ids}`), 'Favoris illisibles');
  }, [ids]);
}
