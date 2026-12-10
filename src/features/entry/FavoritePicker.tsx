import { Plus, Star } from 'lucide-react';
import type { Favorite } from '../../data/favoritesRepo';
import { userMessage } from '../../data/errors';
import { useFavorites } from '../../data/queries';
import { itemsTotals } from '../../domain/meals';
import { Button } from '../../ui/Button';
import { formatNumber } from '../../ui/format';
import { useLogUnreadableFavorites } from '../shared/useLogUnreadableFavorites';

/** Repas enregistrés comme favoris ; un toucher ajoute toutes leurs lignes au repas en cours. */
export function FavoritePicker({ onPick }: { onPick: (favorite: Favorite) => void }) {
  const favorites = useFavorites();
  useLogUnreadableFavorites(favorites.data?.unreadable);

  if (!favorites.data) {
    if (favorites.isError) {
      return (
        <div role="alert" className="py-6 text-center">
          <p className="font-semibold">Impossible de charger tes favoris.</p>
          <p className="mt-1 text-sm text-mut">{userMessage(favorites.error)}</p>
          <Button variant="ghost" className="mt-3" onClick={() => void favorites.refetch()}>
            Réessayer
          </Button>
        </div>
      );
    }
    return (
      <p role="status" className="py-6 text-center text-sm text-mut">
        Chargement des favoris…
      </p>
    );
  }

  if (favorites.data.favorites.length === 0) {
    if (favorites.data.unreadable.length > 0) {
      return (
        <p className="py-6 text-center text-sm text-mut">
          Certains favoris sont abîmés : supprime-les dans Réglages, Mes favoris.
        </p>
      );
    }
    return (
      <p className="py-6 text-center text-sm text-mut">
        Aucun favori pour l’instant. Coche « Enregistrer comme favori » en ajoutant un repas.
      </p>
    );
  }

  return (
    <ul role="list" className="flex flex-col">
      {favorites.data.favorites.map((favorite) => {
        const count = favorite.items.length;
        const detail = `${count} ligne${count > 1 ? 's' : ''}, ${formatNumber(itemsTotals(favorite.items).kcal)} kcal`;
        return (
          <li key={favorite.id}>
            <button
              type="button"
              aria-label={`Ajouter ${favorite.name}, ${detail}`}
              onClick={() => onPick(favorite)}
              className="flex min-h-14 w-full cursor-pointer items-center gap-3 rounded-tile px-2 py-2 text-left transition-colors duration-200 hover:bg-track focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
            >
              <Star aria-hidden className="size-5 shrink-0 text-status-mid" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{favorite.name}</span>
                <span className="block text-xs text-mut">{detail}</span>
              </span>
              <Plus aria-hidden className="size-5 shrink-0 text-brand-to" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
