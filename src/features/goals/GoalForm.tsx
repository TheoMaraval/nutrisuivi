import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useRef } from 'react';
import { useForm, type FieldErrors } from 'react-hook-form';
import { NUTRIENT_LABELS, type ExtraNutrient } from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { goalSchema, type GoalFormInput, type GoalFormOutput } from './goalSchema';

interface GoalFormProps {
  defaultValues: GoalFormInput;
  submitLabel: string;
  /**
   * Enregistre les valeurs et dit si l'enregistrement a réussi. Réussi, le formulaire repart non
   * modifié sur ces valeurs ; échoué (`false`), la saisie reste « modifiée » et n'est pas remplacée
   * par de nouvelles valeurs proposées.
   */
  onSubmit: (values: GoalFormOutput) => Promise<boolean>;
  /** Nutriments supplémentaires suivis : leurs objectifs sont facultatifs. */
  extras?: readonly ExtraNutrient[];
  /**
   * Vérifie les champs hors du formulaire (date d'effet) en même temps que les siens, pour que
   * toutes les erreurs s'affichent ensemble ; `false` bloque l'envoi. Ces champs étant placés
   * avant le formulaire, c'est à elle de focaliser le sien quand il est invalide.
   */
  validateExtra?: () => boolean;
  /** Appelé à chaque modification d'un champ (efface un message « enregistré »). */
  onEdit?: () => void;
}

const FIELDS = [
  { name: 'kcal', label: 'Énergie (kcal)', inputMode: 'numeric' },
  { name: 'protein', label: 'Protéines (g)', inputMode: 'decimal' },
  { name: 'fat', label: 'Lipides (g)', inputMode: 'decimal' },
  { name: 'carbs', label: 'Glucides (g)', inputMode: 'decimal' },
] as const;

export function GoalForm({
  defaultValues,
  submitLabel,
  onSubmit,
  extras = [],
  validateExtra,
  onEdit,
}: GoalFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    getValues,
    setFocus,
    formState: { errors, isSubmitting, isDirty },
  } = useForm<GoalFormInput, unknown, GoalFormOutput>({
    resolver: zodResolver(goalSchema),
    defaultValues,
    // Focus géré ci-dessous : un champ extérieur invalide, placé avant, doit le garder.
    shouldFocusError: false,
  });

  // Nouvelles valeurs proposées (autre date d'effet, objectif enregistré) : reprises seulement si
  // l'utilisateur n'a rien saisi, sa saisie n'est jamais effacée. Comparées par contenu, l'appelant
  // recréant l'objet à chaque rendu.
  const defaultsKey = JSON.stringify(defaultValues);
  const appliedDefaults = useRef(defaultsKey);
  useEffect(() => {
    if (defaultsKey === appliedDefaults.current) return;
    appliedDefaults.current = defaultsKey;
    if (!isDirty) reset(JSON.parse(defaultsKey) as GoalFormInput);
  }, [defaultsKey, isDirty, reset]);

  function focusFirstError(fieldErrors: FieldErrors<GoalFormInput>) {
    const first = [...FIELDS.map((field) => field.name), ...extras].find(
      (name) => fieldErrors[name],
    );
    if (first) setFocus(first);
  }

  return (
    <form
      noValidate
      onChange={onEdit}
      onSubmit={(event) => {
        const extraValid = validateExtra?.() ?? true;
        void handleSubmit(
          async (values) => {
            if (!extraValid) return;
            const submitted = getValues();
            if (!(await onSubmit(values))) return;
            // Enregistré : la saisie devient la référence, le formulaire n'est plus « modifié »,
            // sauf si elle a changé pendant l'envoi (les champs restent modifiables).
            if (JSON.stringify(getValues()) === JSON.stringify(submitted)) reset(submitted);
          },
          (fieldErrors) => {
            if (extraValid) focusFirstError(fieldErrors);
          },
        )(event);
      }}
      className="flex flex-col gap-4"
    >
      <div className="grid grid-cols-2 gap-3">
        {FIELDS.map(({ name, label, inputMode }) => (
          <TextField
            key={name}
            label={label}
            inputMode={inputMode}
            autoComplete="off"
            error={errors[name]?.message}
            {...register(name)}
          />
        ))}
      </div>
      {extras.length > 0 && (
        <div className="grid grid-cols-2 gap-3">
          {extras.map((key) => (
            <TextField
              key={key}
              label={`${NUTRIENT_LABELS[key]} (g)`}
              inputMode="decimal"
              autoComplete="off"
              hint="Facultatif"
              error={errors[key]?.message}
              {...register(key)}
            />
          ))}
        </div>
      )}
      <Button type="submit" loading={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}
