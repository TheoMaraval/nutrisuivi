import { zodResolver } from '@hookform/resolvers/zod';
import { useId, useRef, useState } from 'react';
import { flushSync } from 'react-dom';
import { useForm, useWatch } from 'react-hook-form';
import { DataError, userMessage } from '../../data/errors';
import type { Profile } from '../../data/profileRepo';
import { useProfile, useUpdateProfile } from '../../data/queries';
import { EXTRA_NUTRIENTS, NUTRIENT_LABELS } from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { FormAlert } from '../../ui/FormAlert';
import { LoadError } from '../../ui/LoadError';
import { logError } from '../../ui/logError';
import { TextField } from '../../ui/TextField';
import { SettingsCard, SettingsSubpage } from './SettingsSubpage';
import { trackingSchema, type TrackingInput, type TrackingOutput } from './trackingSchema';

export function TrackingSettingsPage() {
  const profile = useProfile();

  if (!profile.data) {
    return (
      <SettingsSubpage title="Suivi">
        {profile.isError ? (
          <LoadError
            title="Impossible de charger tes réglages."
            message={userMessage(profile.error)}
            onRetry={() => void profile.refetch()}
          />
        ) : (
          <p role="status" className="text-sm text-mut">
            Chargement de tes réglages…
          </p>
        )}
      </SettingsSubpage>
    );
  }

  return (
    <SettingsSubpage title="Suivi">
      <TrackingForm profile={profile.data} key={profile.data.userId} />
    </SettingsSubpage>
  );
}

/** Valeur saisie pour la phrase d'explication : « … » tant qu'elle n'est pas un entier. */
function shown(value: string | undefined): string {
  const trimmed = value?.trim() ?? '';
  return /^\d+$/.test(trimmed) ? trimmed : '…';
}

function TrackingForm({ profile }: { profile: Profile }) {
  const updateProfile = useUpdateProfile();
  const ids = { tolerances: useId(), extras: useId() };
  const edits = useRef(0);
  const savedMessage = useRef<HTMLParagraphElement>(null);
  const [saved, setSaved] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    control,
    formState: { errors, isSubmitting },
  } = useForm<TrackingInput, unknown, TrackingOutput>({
    resolver: zodResolver(trackingSchema),
    defaultValues: {
      kcalPct: String(profile.tolerances.kcalPct),
      macroPct: String(profile.tolerances.macroPct),
      extraNutrients: [...profile.extraNutrients],
    },
  });
  const [kcalWatch, macroWatch] = useWatch({ control, name: ['kcalPct', 'macroPct'] });
  const kcalPct = shown(kcalWatch);
  const macroPct = shown(macroWatch);

  const onSubmit = handleSubmit(async (values) => {
    setSaved(false);
    setFormError(null);
    const editsBefore = edits.current;
    try {
      await updateProfile.mutateAsync({ userId: profile.userId, patch: values });
      // Une modification faite pendant l'envoi : le message serait trompeur et le focus volé à la saisie.
      if (edits.current !== editsBefore) return;
      // Le message remplace le bouton cliqué (en chargement) comme repère : il reçoit le focus.
      flushSync(() => setSaved(true));
      savedMessage.current?.focus();
    } catch (error) {
      if (!(error instanceof DataError)) logError(error, 'Enregistrement du suivi');
      setFormError(userMessage(error));
    }
  });

  return (
    <form
      noValidate
      onChange={() => {
        edits.current += 1;
        setSaved(false);
      }}
      onSubmit={onSubmit}
      className="flex flex-col gap-4"
    >
      {saved && (
        <FormAlert ref={savedMessage} tabIndex={-1} tone="success">
          Réglages enregistrés.
        </FormAlert>
      )}
      {formError && <FormAlert tone="error">{formError}</FormAlert>}

      <SettingsCard title="Tolérances" titleId={ids.tolerances}>
        <div className="grid grid-cols-2 gap-3">
          <TextField
            label="Tolérance sur les kcal (%)"
            inputMode="numeric"
            autoComplete="off"
            error={errors.kcalPct?.message}
            {...register('kcalPct')}
          />
          <TextField
            label="Tolérance sur chaque macro (%)"
            inputMode="numeric"
            autoComplete="off"
            error={errors.macroPct?.message}
            {...register('macroPct')}
          />
        </div>
        <p className="text-sm text-mut">
          Vert : écart d’au plus {kcalPct} % sur les kcal et {macroPct} % sur chaque macro. Orange :
          jusqu’au double. Rouge : au-delà.
        </p>
      </SettingsCard>

      <SettingsCard title="Nutriments suivis" titleId={ids.extras}>
        <p className="text-sm text-mut">
          Affichés dans le Jour, la saisie et le bilan. Ils n’entrent pas dans le statut du jour.
        </p>
        <div role="group" aria-labelledby={ids.extras} className="flex flex-col">
          {EXTRA_NUTRIENTS.map((key) => (
            <label key={key} className="flex min-h-11 cursor-pointer items-center gap-3">
              <input
                type="checkbox"
                value={key}
                className="size-5 accent-brand-to"
                {...register('extraNutrients')}
              />
              {NUTRIENT_LABELS[key]}
            </label>
          ))}
        </div>
      </SettingsCard>

      <Button type="submit" loading={isSubmitting}>
        Enregistrer
      </Button>
    </form>
  );
}
