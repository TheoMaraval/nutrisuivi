import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '../../ui/Button';
import { TextField } from '../../ui/TextField';
import { goalSchema, type GoalFormInput, type GoalFormOutput } from './goalSchema';

interface GoalFormProps {
  defaultValues: GoalFormInput;
  submitLabel: string;
  onSubmit: (values: GoalFormOutput) => Promise<void>;
}

const FIELDS = [
  { name: 'kcal', label: 'Énergie (kcal)', inputMode: 'numeric' },
  { name: 'protein', label: 'Protéines (g)', inputMode: 'decimal' },
  { name: 'fat', label: 'Lipides (g)', inputMode: 'decimal' },
  { name: 'carbs', label: 'Glucides (g)', inputMode: 'decimal' },
] as const;

export function GoalForm({ defaultValues, submitLabel, onSubmit }: GoalFormProps) {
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
      onSubmit={handleSubmit((values) => onSubmit(values))}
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
      <Button type="submit" loading={isSubmitting}>
        {submitLabel}
      </Button>
    </form>
  );
}
