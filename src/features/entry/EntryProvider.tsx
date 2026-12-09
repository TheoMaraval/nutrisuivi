import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useCreateFavorite, useDeleteMeal, useFoods, useSaveMeal } from '../../data/queries';
import { toMealInput, type Meal } from '../../domain/meals';
import type { IsoDate } from '../../domain/period';
import type { MealSlot } from '../../domain/slots';
import { ErrorBoundary, ReloadFallback } from '../../ui/ErrorBoundary';
import { logError } from '../../ui/logError';
import { Sheet } from '../../ui/Sheet';
import { useToast } from '../../ui/Toast';
import { useOnline } from '../../ui/useOnline';
import type { EntryRequest, EntrySubmission } from './EntryForm';
import { EntrySheet } from './EntrySheet';

export const SAVE_FAILED = 'La saisie n’a pas été enregistrée. Réessaie.';
export const DELETE_FAILED = 'Le repas n’a pas été supprimé. Réessaie.';
export const FAVORITE_FAILED = 'Le favori n’a pas été enregistré. Réessaie.';
export const OFFLINE_ENTRY = 'Hors ligne : la saisie reviendra avec le réseau.';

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
  const online = useOnline();
  // Les callbacks de toast vivent plus longtemps que le rendu qui les a créés : ils lisent l'état courant.
  const onlineRef = useRef(online);
  useEffect(() => {
    onlineRef.current = online;
  }, [online]);
  const offlineNotice = useCallback(() => toast({ message: OFFLINE_ENTRY }), [toast]);
  useFoods(); // préchargement : le panneau s'ouvre sans attendre les aliments

  const failure = (message: string, context: string) => (error: unknown) => {
    logError(error, context);
    toast({ message, tone: 'error' });
  };
  const { mutate: saveMeal, mutateAsync: saveMealAsync } = useSaveMeal({
    onError: failure(SAVE_FAILED, 'Enregistrement du repas'),
  });
  const { mutateAsync: removeMealAsync } = useDeleteMeal({
    onError: failure(DELETE_FAILED, 'Suppression du repas'),
  });
  const { mutate: createFavorite } = useCreateFavorite({
    onError: failure(FAVORITE_FAILED, 'Création du favori'),
  });

  const close = useCallback(() => setRequest(null), []);

  function submit({ meal, favorite }: EntrySubmission) {
    if (!online) {
      offlineNotice();
      return;
    }
    close();
    // Le favori n'est créé qu'une fois le repas enregistré ; l'échec est déjà annoncé par onError.
    void saveMealAsync(meal).then(
      () => {
        if (favorite) createFavorite(favorite);
      },
      () => {},
    );
  }

  const deleteMeal = useCallback(
    (meal: Meal) => {
      if (!online) {
        offlineNotice();
        return;
      }
      close();
      // L'échec est déjà annoncé par onError ; ici, on retient seulement s'il y a quelque chose à rétablir.
      const deleted = removeMealAsync(meal).then(
        () => true,
        () => false,
      );
      // Hors ligne au moment du tap, on garde l'annulation plutôt que de perdre le repas.
      const undo = {
        label: 'Annuler',
        onAction: () => {
          if (!onlineRef.current) {
            toast({ message: OFFLINE_ENTRY, action: undo });
            return;
          }
          void deleted.then((ok) => {
            if (ok) saveMeal(toMealInput(meal));
          });
        },
      };
      toast({ message: 'Repas supprimé', action: undo });
    },
    [close, offlineNotice, online, removeMealAsync, saveMeal, toast],
  );

  const openAdd = useCallback(
    (date: IsoDate, slot?: MealSlot) => {
      if (!online) {
        offlineNotice();
        return;
      }
      setRequest({ mode: 'add', date, slot });
    },
    [offlineNotice, online],
  );
  const openEdit = useCallback((meal: Meal) => setRequest({ mode: 'edit', meal }), []);
  const value = useMemo<EntryContextValue>(
    () => ({ openAdd, openEdit, deleteMeal }),
    [openAdd, openEdit, deleteMeal],
  );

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
