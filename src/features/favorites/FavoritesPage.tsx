import { zodResolver } from '@hookform/resolvers/zod';
import { Pencil, Star, Trash2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { userMessage } from '../../data/errors';
import type { Favorite } from '../../data/favoritesRepo';
import { useDeleteFavorite, useFavorites, useRenameFavorite } from '../../data/queries';
import { MAX_NAME_LENGTH } from '../../domain/limits';
import { itemsTotals } from '../../domain/meals';
import { SLOT_LABELS } from '../../domain/slots';
import { Button } from '../../ui/Button';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { FormAlert } from '../../ui/FormAlert';
import { formatNumber } from '../../ui/format';
import { LoadError } from '../../ui/LoadError';
import { Sheet } from '../../ui/Sheet';
import { TextField } from '../../ui/TextField';
import { useToast } from '../../ui/Toast';
import { useLogUnreadableFavorites } from '../shared/useLogUnreadableFavorites';
import { SettingsCard, SettingsSubpage } from '../settings/SettingsSubpage';

const nameSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Donne un nom à ce favori.')
    .max(MAX_NAME_LENGTH, `${MAX_NAME_LENGTH} caractères maximum.`),
});
type NameInput = z.input<typeof nameSchema>;
type NameOutput = z.output<typeof nameSchema>;

const ICON_BUTTON_CLASS =
  'grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-mut transition-colors duration-200 hover:bg-track hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to';

function favoriteDetail(favorite: Favorite): string {
  const count = favorite.items.length;
  const slot = favorite.defaultSlot ? SLOT_LABELS[favorite.defaultSlot] : 'Tout moment';
  return `${slot} · ${count} ligne${count > 1 ? 's' : ''} · ${formatNumber(itemsTotals(favorite.items).kcal)} kcal`;
}

/** Panneau de renommage ; monté avec `key={favorite.id}` pour repartir du nom courant. */
function RenameFavoriteSheet({ favorite, onClose }: { favorite: Favorite; onClose: () => void }) {
  const formId = useId();
  const rename = useRenameFavorite();
  const toast = useToast();
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<NameInput, unknown, NameOutput>({
    resolver: zodResolver(nameSchema),
    defaultValues: { name: favorite.name },
  });

  const onSubmit = handleSubmit(async ({ name }) => {
    setFormError(null);
    if (name === favorite.name) {
      onClose();
      return;
    }
    try {
      await rename.mutateAsync({ id: favorite.id, name });
      toast({ message: 'Favori renommé.' });
      onClose();
    } catch (error) {
      setFormError(userMessage(error));
    }
  });

  return (
    <Sheet
      open
      title="Renommer le favori"
      busy={isSubmitting}
      onClose={onClose}
      footer={
        <div className="flex flex-col gap-2">
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <Button type="submit" form={formId} loading={isSubmitting}>
            Enregistrer
          </Button>
        </div>
      }
    >
      <form id={formId} noValidate onSubmit={onSubmit}>
        <TextField
          label="Nom"
          autoComplete="off"
          maxLength={MAX_NAME_LENGTH}
          error={errors.name?.message}
          {...register('name')}
        />
      </form>
    </Sheet>
  );
}

interface FavoriteToDelete {
  id: string;
  name: string;
}

/** Mes favoris : renommer ou supprimer les repas enregistrés comme favoris. */
export function FavoritesPage() {
  const favorites = useFavorites();
  useLogUnreadableFavorites(favorites.data?.unreadable);
  const deleteFavorite = useDeleteFavorite();
  const toast = useToast();
  const idPrefix = useId();
  const unreadableTitleId = `${idPrefix}-unreadable`;
  const status = useRef<HTMLParagraphElement>(null);
  const [renaming, setRenaming] = useState<Favorite | null>(null);
  const [toDelete, setToDelete] = useState<FavoriteToDelete | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  if (!favorites.data) {
    return (
      <SettingsSubpage title="Mes favoris">
        {favorites.isError ? (
          <LoadError
            title="Impossible de charger tes favoris."
            message={userMessage(favorites.error)}
            onRetry={() => void favorites.refetch()}
          />
        ) : (
          <p role="status" className="text-sm text-mut">
            Chargement de tes favoris…
          </p>
        )}
      </SettingsSubpage>
    );
  }

  const { favorites: readable, unreadable } = favorites.data;
  const statusText =
    readable.length === 0 && unreadable.length === 0
      ? 'Aucun favori pour l’instant.'
      : readable.length === 0
        ? 'Aucun favori utilisable.'
        : readable.length === 1
          ? '1 favori'
          : `${readable.length} favoris`;

  function askDelete(target: FavoriteToDelete) {
    setDeleteError(null);
    setToDelete(target);
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteFavorite.mutateAsync(toDelete.id);
      toast({ message: `« ${toDelete.name} » supprimé.` });
      // Le panneau se ferme d'abord (il rend le focus au bouton supprimé, qui n'existe plus), puis
      // le focus va sur le compteur, cible stable de la page.
      flushSync(() => setToDelete(null));
      status.current?.focus();
    } catch (error) {
      setDeleteError(userMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <SettingsSubpage title="Mes favoris">
      <p className="text-sm text-mut">
        Pour créer un favori, coche « Enregistrer comme favori » en ajoutant un repas.
      </p>
      <p ref={status} role="status" tabIndex={-1} className="text-sm font-semibold outline-none">
        {statusText}
      </p>

      {readable.length > 0 && (
        <ul role="list" className="flex flex-col gap-2">
          {readable.map((favorite) => (
            <li
              key={favorite.id}
              className="flex items-center gap-2 rounded-card bg-card py-2 pl-4 pr-2 shadow-card"
            >
              <Star aria-hidden className="size-5 shrink-0 text-status-mid" />
              <div className="min-w-0 flex-1">
                <p className="break-words font-semibold">{favorite.name}</p>
                <p id={`${idPrefix}-${favorite.id}`} className="text-sm text-mut">
                  {favoriteDetail(favorite)}
                </p>
              </div>
              <button
                type="button"
                aria-label={`Renommer ${favorite.name}`}
                aria-describedby={`${idPrefix}-${favorite.id}`}
                onClick={() => setRenaming(favorite)}
                className={ICON_BUTTON_CLASS}
              >
                <Pencil aria-hidden className="size-5" />
              </button>
              <button
                type="button"
                aria-label={`Supprimer ${favorite.name}`}
                aria-describedby={`${idPrefix}-${favorite.id}`}
                onClick={() => askDelete({ id: favorite.id, name: favorite.name })}
                className={ICON_BUTTON_CLASS}
              >
                <Trash2 aria-hidden className="size-5" />
              </button>
            </li>
          ))}
        </ul>
      )}

      {unreadable.length > 0 && (
        <SettingsCard title="Favoris illisibles" titleId={unreadableTitleId}>
          <p className="text-sm text-mut">
            Ces favoris sont abîmés et ne peuvent plus être utilisés. Supprime-les.
          </p>
          <ul role="list" className="flex flex-col divide-y divide-line">
            {unreadable.map((favorite) => (
              <li key={favorite.id} className="flex items-center gap-2 py-1.5">
                <p className="min-w-0 flex-1 break-words font-semibold">{favorite.name}</p>
                <button
                  type="button"
                  aria-label={`Supprimer ${favorite.name}`}
                  onClick={() => askDelete({ id: favorite.id, name: favorite.name })}
                  className={ICON_BUTTON_CLASS}
                >
                  <Trash2 aria-hidden className="size-5" />
                </button>
              </li>
            ))}
          </ul>
        </SettingsCard>
      )}

      {renaming && (
        <RenameFavoriteSheet
          key={renaming.id}
          favorite={renaming}
          onClose={() => setRenaming(null)}
        />
      )}

      <ConfirmDialog
        open={toDelete !== null}
        title="Supprimer ce favori ?"
        confirmLabel="Supprimer"
        danger
        pending={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onClose={() => setToDelete(null)}
      >
        {toDelete ? `« ${toDelete.name} » sera supprimé. ` : ''}Tes repas déjà saisis ne changent
        pas.
      </ConfirmDialog>
    </SettingsSubpage>
  );
}
