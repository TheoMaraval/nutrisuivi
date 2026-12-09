import { userMessage } from '../../data/errors';
import { useFoods, useProfile } from '../../data/queries';
import type { Meal } from '../../domain/meals';
import type { ExtraNutrient } from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { Sheet } from '../../ui/Sheet';
import { useToday } from '../shared/useToday';
import { EntryForm, entryTitle, type EntryRequest, type EntrySubmission } from './EntryForm';

const NO_EXTRAS: readonly ExtraNutrient[] = [];

function newId(): string {
  return crypto.randomUUID();
}

interface EntrySheetProps {
  request: EntryRequest;
  onClose: () => void;
  onSubmit: (submission: EntrySubmission) => void;
  onDelete: (meal: Meal) => void;
}

/** Charge les aliments et le profil, puis affiche le formulaire (aliments préchargés par EntryProvider). */
export function EntrySheet({ request, onClose, onSubmit, onDelete }: EntrySheetProps) {
  const today = useToday();
  const foods = useFoods();
  const extras = useProfile().data?.extraNutrients ?? NO_EXTRAS;

  if (!foods.data) {
    return (
      <Sheet open title={entryTitle(request)} onClose={onClose}>
        {foods.isError ? (
          <div role="alert" className="py-6 text-center">
            <p className="font-semibold">Impossible de charger tes aliments.</p>
            <p className="mt-1 text-sm text-mut">{userMessage(foods.error)}</p>
            <Button variant="ghost" className="mt-3" onClick={() => void foods.refetch()}>
              Réessayer
            </Button>
          </div>
        ) : (
          <p role="status" className="py-10 text-center text-sm text-mut">
            Chargement des aliments…
          </p>
        )}
      </Sheet>
    );
  }

  return (
    <EntryForm
      request={request}
      today={today}
      foods={foods.data}
      extras={extras}
      newId={newId}
      onClose={onClose}
      onSubmit={onSubmit}
      onDelete={onDelete}
    />
  );
}
