import { createContext, useContext, useState, type ReactNode } from 'react';
import { useCreateFavorite, useDeleteMeal, useFoods, useSaveMeal } from '../../data/queries';
import { toMealInput, type Meal } from '../../domain/meals';
import type { IsoDate } from '../../domain/period';
import type { MealSlot } from '../../domain/slots';
import { ErrorBoundary, ReloadFallback } from '../../ui/ErrorBoundary';
import { logError } from '../../ui/logError';
import { Sheet } from '../../ui/Sheet';
import { useToast } from '../../ui/Toast';
import type { EntryRequest, EntrySubmission } from './EntryForm';
import { EntrySheet } from './EntrySheet';

export const SAVE_FAILED = 'La saisie n’a pas été enregistrée. Réessaie.';
export const DELETE_FAILED = 'Le repas n’a pas été supprimé. Réessaie.';
export const FAVORITE_FAILED = 'Le favori n’a pas été enregistré. Réessaie.';

export interface EntryContextValue {
  /** Ouvre le panneau d'ajout pour `date` ; sans `slot`, le moment est choisi selon l'heure. */
  openAdd: (date: IsoDate, slot?: MealSlot) => void;
  openEdit: (meal: Meal) => void;
  /** Supprime tout de suite ; « Annuler » dans le toast réenregistre le repas à l'identique. */
  deleteMeal: (meal: Meal) => void;
}

const EntryContext = createContext<EntryContextValue | null>(null);

export function EntryProvider({ children }: { children: ReactNode }) {
  const toast = useToast();
  const [request, setRequest] = useState<EntryRequest | null>(null);
  useFoods(); // préchargement : le panneau s'ouvre sans attendre les aliments

  function failure(message: string, context: string) {
    return (error: unknown) => {
      logError(error, context);
      toast({ message, tone: 'error' });
    };
  }
  const saveMeal = useSaveMeal({ onError: failure(SAVE_FAILED, 'Enregistrement du repas') });
  const removeMeal = useDeleteMeal({ onError: failure(DELETE_FAILED, 'Suppression du repas') });
  const createFavorite = useCreateFavorite({
    onError: failure(FAVORITE_FAILED, 'Création du favori'),
  });

  const close = () => setRequest(null);

  function submit({ meal, favorite }: EntrySubmission) {
    close();
    saveMeal.mutate(meal);
    if (favorite) createFavorite.mutate(favorite);
  }

  function deleteMeal(meal: Meal) {
    close();
    // L'échec est déjà annoncé par onError ; ici, on retient seulement s'il y a quelque chose à rétablir.
    const deleted = removeMeal.mutateAsync(meal).then(
      () => true,
      () => false,
    );
    toast({
      message: 'Repas supprimé',
      action: {
        label: 'Annuler',
        onAction: () =>
          void deleted.then((ok) => {
            if (ok) saveMeal.mutate(toMealInput(meal));
          }),
      },
    });
  }

  const value: EntryContextValue = {
    openAdd: (date, slot) => setRequest({ mode: 'add', date, slot }),
    openEdit: (meal) => setRequest({ mode: 'edit', meal }),
    deleteMeal,
  };

  return (
    <EntryContext value={value}>
      {children}
      {request && (
        <ErrorBoundary
          onError={(error) => logError(error, 'Panneau de saisie')}
          fallback={
            <Sheet open title="Saisie" onClose={close}>
              <ReloadFallback />
            </Sheet>
          }
        >
          <EntrySheet request={request} onClose={close} onSubmit={submit} onDelete={deleteMeal} />
        </ErrorBoundary>
      )}
    </EntryContext>
  );
}

export function useEntry(): EntryContextValue {
  const value = useContext(EntryContext);
  if (!value) throw new Error('useEntry doit être utilisé dans un EntryProvider.');
  return value;
}
