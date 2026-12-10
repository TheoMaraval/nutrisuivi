import { zodResolver } from '@hookform/resolvers/zod';
import type { ReactNode } from 'react';
import { useForm } from 'react-hook-form';
import { NUTRIENT_LABELS, type ExtraNutrient } from '../../domain/nutrients';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { goalSchema, type GoalFormInput, type GoalFormOutput } from './goalSchema';

interface GoalFormProps {
  defaultValues: GoalFormInput;
  submitLabel: string;
  onSubmit: (values: GoalFormOutput) => Promise<void>;
  /** Nutriments supplémentaires suivis : leurs objectifs sont facultatifs. */
  extras?: readonly ExtraNutrient[];
  /** Champs propres à l'écran (date d'effet), affichés avant le bouton. */
  children?: ReactNode;
  /**
   * Vérifie les champs hors du formulaire (date d'effet) en même temps que les siens, pour que
   * toutes les erreurs s'affichent ensemble ; `false` bloque l'envoi.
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
  children,
  validateExtra,
  onEdit,
}: GoalFormProps) {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<GoalFormInput, unknown, GoalFormOutput>({
    resolver: zodResolver(goalSchema),
    defaultValues,
  });

  return (
    <form
      noValidate
      onChange={onEdit}
      onSubmit={(event) => {
        const extraValid = validateExtra?.() ?? true;
        void handleSubmit(async (values) => {
          if (extraValid) await onSubmit(values);
        })(event);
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
      {children}
      <Button type="submit" loading={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}
