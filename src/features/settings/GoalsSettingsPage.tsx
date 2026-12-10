import { Trash2 } from 'lucide-react';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { userMessage } from '../../data/errors';
import { useDeleteGoal, useGoals, useProfile, useSaveGoal } from '../../data/queries';
import { goalForDate, type Goal } from '../../domain/goals';
import { NUTRIENT_LABELS, type ExtraNutrient, type Nutrients } from '../../domain/nutrients';
import { isIsoDate } from '../../domain/period';
import { ConfirmDialog } from '../../ui/ConfirmDialog';
import { FormAlert } from '../../ui/FormAlert';
import { formatNumber, formatNutrient } from '../../ui/format';
import { LoadError } from '../../ui/LoadError';
import { TextField } from '../../ui/TextField';
import { GoalForm } from '../goals/GoalForm';
import { goalToInput, type GoalFormOutput } from '../goals/goalSchema';
import { longDate } from '../shared/dayLabels';
import { useToday } from '../shared/useToday';
import { SettingsCard, SettingsSubpage } from './SettingsSubpage';

function lowerFirst(text: string): string {
  return text.charAt(0).toLowerCase() + text.slice(1);
}

/** « 1 650 kcal · P 100 g · L 55 g · G 180 g », puis les suppléments suivis qui ont un objectif. */
function goalSummary(values: Nutrients, extras: readonly ExtraNutrient[]): string {
  const parts = [
    `${formatNumber(values.kcal)} kcal`,
    `P ${formatNutrient('protein', values.protein)} g`,
    `L ${formatNutrient('fat', values.fat)} g`,
    `G ${formatNutrient('carbs', values.carbs)} g`,
  ];
  for (const key of extras) {
    const value = values[key];
    if (value != null) parts.push(`${NUTRIENT_LABELS[key]} ${formatNutrient(key, value)} g`);
  }
  return parts.join(' · ');
}

export function GoalsSettingsPage() {
  const today = useToday();
  const goals = useGoals();
  const profile = useProfile();
  const saveGoal = useSaveGoal();
  const deleteGoal = useDeleteGoal();
  const ids = { current: useId(), edit: useId(), history: useId() };
  const [date, setDate] = useState<string>(today);
  const [dateError, setDateError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Goal | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const historyTitle = useRef<HTMLHeadingElement>(null);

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

  const dateHint = `Un objectif déjà enregistré à cette date sera remplacé. ${
    isIsoDate(date) && date < today
      ? `Les jours depuis le ${lowerFirst(longDate(date, today))} suivront ce nouvel objectif.`
      : 'Les jours passés gardent leur objectif.'
  }`;

  async function handleSubmit(values: GoalFormOutput): Promise<void> {
    setSaved(false);
    setFormError(null);
    if (!isIsoDate(date)) {
      setDateError('Choisis une date.');
      return;
    }
    setDateError(null);
    try {
      await saveGoal.mutateAsync({ effectiveFrom: date, values });
      setSaved(true);
    } catch (error) {
      setFormError(userMessage(error));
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
            Depuis le {lowerFirst(longDate(current.effectiveFrom, today))}
          </p>
          <p className="font-semibold tabular-nums">{goalSummary(current.values, extras)}</p>
        </SettingsCard>
      )}

      {current && (
        <SettingsCard title="Modifier" titleId={ids.edit}>
          {saved && <FormAlert tone="success">Objectifs enregistrés.</FormAlert>}
          {formError && <FormAlert tone="error">{formError}</FormAlert>}
          <GoalForm
            key={`${current.effectiveFrom}|${extras.join(',')}`}
            defaultValues={goalToInput(current.values)}
            extras={extras}
            submitLabel="Enregistrer"
            onSubmit={handleSubmit}
          >
            <TextField
              label="À partir du"
              type="date"
              value={date}
              onChange={(event) => {
                setDate(event.target.value);
                setDateError(null);
              }}
              hint={dateHint}
              error={dateError ?? undefined}
            />
          </GoalForm>
        </SettingsCard>
      )}

      <SettingsCard title="Historique" titleId={ids.history} titleRef={historyTitle}>
        <ul role="list" className="flex flex-col divide-y divide-line">
          {history.map((goal) => {
            const label = longDate(goal.effectiveFrom, today);
            const badge =
              goal.effectiveFrom > today ? 'À venir' : goal === current ? 'En vigueur' : null;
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
                    {goalSummary(goal.values, extras)}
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
