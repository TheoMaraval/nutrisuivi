import { Trash2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { DataError, userMessage } from '../../data/errors';
import { useDeleteGoal, useGoals, useProfile, useSaveGoal } from '../../data/queries';
import { goalForDate, type Goal } from '../../domain/goals';
import { isIsoDate } from '../../domain/period';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { FormAlert } from '../../ui/FormAlert';
import { LoadError } from '../../ui/LoadError';
import { logError } from '../../ui/logError';
import { TextField } from '../../ui/TextField';
import { GoalForm } from '../goals/GoalForm';
import { goalToInput, type GoalFormOutput } from '../goals/goalSchema';
import { longDate } from '../shared/dayLabels';
import { useToday } from '../shared/useToday';
import { GoalSummary } from './goalSummary';
import { SettingsCard, SettingsSubpage } from './SettingsSubpage';

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

export function GoalsSettingsPage() {
  const today = useToday();
  const goals = useGoals();
  const profile = useProfile();
  const saveGoal = useSaveGoal();
  const deleteGoal = useDeleteGoal();
  const ids = { current: useId(), edit: useId(), history: useId() };
  // Pas de date choisie : aujourd'hui, qui suit minuit (useToday).
  const [pickedDate, setPickedDate] = useState<string | null>(null);
  const date = pickedDate ?? today;
  const [dateError, setDateError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const historyTitle = useRef<HTMLHeadingElement>(null);
  const edits = useRef(0);
  const savedMessage = useRef<HTMLParagraphElement>(null);
  const dateInput = useRef<HTMLInputElement>(null);

  // Le formulaire n'est créé qu'une fois objectifs et profil chargés : react-hook-form ne relit pas
  // ses valeurs par défaut, des suppléments arrivés après coup seraient donc vidés à l'envoi.
  if (!goals.data || !profile.data) {
    return (
      <SettingsSubpage title="Objectifs">
        {goals.isError ? (
          <LoadError
            title="Impossible de charger tes objectifs."
            message={userMessage(goals.error)}
            onRetry={() => void goals.refetch()}
          />
        ) : profile.isError ? (
          <LoadError
            title="Impossible de charger tes réglages."
            message={userMessage(profile.error)}
            onRetry={() => void profile.refetch()}
          />
        ) : (
          <p role="status" className="text-sm text-mut">
            Chargement des objectifs…
          </p>
        )}
      </SettingsSubpage>
    );
  }

  const extras = profile.data.extraNutrients;
  const list = goals.data;
  // Sous GoalsGate la liste n'est jamais vide ; sinon (null), on n'affiche ni « En vigueur » ni
  // formulaire, seulement l'historique vide.
  const current = goalForDate(list, today);
  const history = [...list].sort((a, b) => b.effectiveFrom.localeCompare(a.effectiveFrom));
  // Valeurs proposées : l'objectif en vigueur à la date choisie (aujourd'hui par défaut).
  const atDate = isIsoDate(date) ? goalForDate(list, date) : current;

  const dateHint = `Un objectif déjà enregistré à cette date sera remplacé. ${
    isIsoDate(date) && date < today
      ? `Les jours depuis le ${lowerFirst(longDate(date, today))} suivront ce nouvel objectif.`
      : 'Les jours passés gardent leur objectif.'
  }`;

  function validateDate(): boolean {
    if (isIsoDate(date)) {
      setDateError(null);
      return true;
    }
    setDateError('Choisis une date.');
    // Placée avant les valeurs : c'est la première erreur rencontrée.
    dateInput.current?.focus();
    return false;
  }

  async function handleSubmit(values: GoalFormOutput): Promise<boolean> {
    if (!isIsoDate(date)) return false; // déjà signalé par validateDate
    setSaved(false);
    setFormError(null);
    const editsBefore = edits.current;
    try {
      await saveGoal.mutateAsync({ effectiveFrom: date, values });
      // Une modification faite pendant l'envoi : le message serait trompeur et le focus volé à la saisie.
      if (edits.current !== editsBefore) return true;
      // Le message remplace le bouton cliqué (en chargement) comme repère : il reçoit le focus.
      flushSync(() => setSaved(true));
      savedMessage.current?.focus();
      return true;
    } catch (error) {
      if (!(error instanceof DataError)) logError(error, 'Enregistrement des objectifs');
      setFormError(userMessage(error));
      return false;
    }
  }

  async function confirmDelete() {
    if (!toDelete) return;
    setDeleting(true);
    setDeleteError(null);
    try {
      await deleteGoal.mutateAsync(toDelete.effectiveFrom);
      // Le panneau se ferme d'abord (il rend le focus au bouton supprimé), puis le focus va au titre.
      flushSync(() => setToDelete(null));
      setSaved(false);
      historyTitle.current?.focus();
    } catch (error) {
      if (!(error instanceof DataError)) logError(error, 'Suppression d’un objectif');
      setDeleteError(userMessage(error));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <SettingsSubpage title="Objectifs">
      {current && (
        <SettingsCard title="En vigueur" titleId={ids.current}>
          <p className="text-sm text-mut">
            {current.effectiveFrom > today
              ? `À partir du ${lowerFirst(longDate(current.effectiveFrom, today))} ; faute d’objectif plus ancien, il s’applique aussi aux jours précédents.`
              : `Depuis le ${lowerFirst(longDate(current.effectiveFrom, today))}`}
          </p>
          <p className="font-semibold tabular-nums">
            <GoalSummary values={current.values} extras={extras} />
          </p>
        </SettingsCard>
      )}

      {current && atDate && (
        <SettingsCard title="Modifier" titleId={ids.edit}>
          {saved && (
            <FormAlert ref={savedMessage} tabIndex={-1} tone="success">
              Objectifs enregistrés.
            </FormAlert>
          )}
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <TextField
            ref={dateInput}
            label="À partir du"
            type="date"
            value={date}
            onChange={(event) => {
              setPickedDate(event.target.value);
              setDateError(null);
              edits.current += 1;
              setSaved(false);
            }}
            hint={dateHint}
            error={dateError ?? undefined}
          />
          <GoalForm
            // Remonté si les suppléments suivis changent ; l'objectif de la date choisie, lui, est
            // repris sans remonter, pour ne pas effacer la saisie.
            key={extras.join(',')}
            defaultValues={goalToInput(atDate.values)}
            extras={extras}
            submitLabel="Enregistrer"
            validateExtra={validateDate}
            onEdit={() => {
              edits.current += 1;
              setSaved(false);
            }}
            onSubmit={handleSubmit}
          />
        </SettingsCard>
      )}

      <SettingsCard title="Historique" titleId={ids.history} titleRef={historyTitle}>
        <ul role="list" className="flex flex-col divide-y divide-line">
          {history.map((goal) => {
            const label = longDate(goal.effectiveFrom, today);
            const badge =
              goal === current ? 'En vigueur' : goal.effectiveFrom > today ? 'À venir' : null;
            return (
              <li key={goal.effectiveFrom} className="flex items-center gap-2 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">
                    {label}
                    {badge && (
                      <span className="ml-2 rounded-full bg-track px-2 py-0.5 text-xs font-bold text-mut">
                        {badge}
                      </span>
                    )}
                  </p>
                  <p className="text-sm tabular-nums text-mut">
                    <GoalSummary values={goal.values} extras={extras} />
                  </p>
                </div>
                {list.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Supprimer l’objectif du ${lowerFirst(label)}`}
                    onClick={() => {
                      setDeleteError(null);
                      setToDelete(goal);
                    }}
                    className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full text-mut transition-colors duration-200 hover:bg-track hover:text-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to"
                  >
                    <Trash2 aria-hidden className="size-5" />
                  </button>
                )}
              </li>
            );
          })}
        </ul>
      </SettingsCard>

      <ConfirmDialog
        open={toDelete !== null}
        title={
          toDelete
            ? `Supprimer l’objectif du ${lowerFirst(longDate(toDelete.effectiveFrom, today))} ?`
            : ''
        }
        confirmLabel="Supprimer"
        danger
        pending={deleting}
        error={deleteError}
        onConfirm={() => void confirmDelete()}
        onClose={() => setToDelete(null)}
      >
        Les jours concernés suivront l’objectif qui reste en vigueur à leur date.
      </ConfirmDialog>
    </SettingsSubpage>
  );
}
