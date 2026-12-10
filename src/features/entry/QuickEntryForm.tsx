import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { MAX_NAME_LENGTH } from '../../domain/limits';
import { NUTRIENT_LABELS, type ExtraNutrient, type Nutrients } from '../../domain/nutrients';
import { suggestKcal } from '../../domain/quickEntry';
import { Button } from '../../ui/Button';
import { formatNumber } from '../../ui/format';
import { TextField } from '../../ui/TextField';
import {
  EMPTY_QUICK_ENTRY,
  quickEntrySchema,
  readGrams,
  type QuickEntryInput,
  type QuickEntryOutput,
} from './quickEntrySchema';

const FIELDS = [
  { name: 'kcal', label: 'Énergie (kcal)', inputMode: 'numeric' },
  { name: 'protein', label: 'Protéines (g)', inputMode: 'decimal' },
  { name: 'fat', label: 'Lipides (g)', inputMode: 'decimal' },
  { name: 'carbs', label: 'Glucides (g)', inputMode: 'decimal' },
] as const;

/** Consigne des macros, reliée aux trois champs de macros. */
const RULE_ID = 'quick-entry-macros-rule';

interface QuickEntryFormProps {
  /** Ajoute une ligne « saisie rapide » au repas en cours (rien n'est encore enregistré). */
  onAdd: (label: string, values: Nutrients) => void;
  /** Signale une saisie non ajoutée (un champ rempli) ; faux après l'ajout et au démontage. */
  onPendingChange?: (pending: boolean) => void;
  /** Nutriments supplémentaires suivis, proposés en plus des quatre de base (facultatifs). */
  extras?: readonly ExtraNutrient[];
}

/** Totaux directs (restaurant, plat préparé) : un nom et au moins une valeur. */
export function QuickEntryForm({ onAdd, onPendingChange, extras = [] }: QuickEntryFormProps) {
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors },
  } = useForm<QuickEntryInput, unknown, QuickEntryOutput>({
    resolver: zodResolver(quickEntrySchema),
    defaultValues: EMPTY_QUICK_ENTRY,
  });
  const [label, kcal, protein, fat, carbs, fiber, sugars, salt, satFat] = useWatch({
    control,
    name: ['label', 'kcal', 'protein', 'fat', 'carbs', 'fiber', 'sugars', 'salt', 'sat_fat'],
  });
  const pending = [label, kcal, protein, fat, carbs, fiber, sugars, salt, satFat].some(
    (text) => text.trim() !== '',
  );
  useEffect(() => {
    onPendingChange?.(pending);
  }, [pending, onPendingChange]);
  useEffect(() => () => onPendingChange?.(false), [onPendingChange]);
  const suggestion =
    kcal.trim() === ''
      ? suggestKcal({ protein: readGrams(protein), fat: readGrams(fat), carbs: readGrams(carbs) })
      : null;

  return (
    <form
      noValidate
      onSubmit={handleSubmit(({ label, values }) => {
        onAdd(label, values);
        reset(EMPTY_QUICK_ENTRY);
      })}
      className="flex flex-col gap-3"
    >
      <TextField
        label="Nom"
        placeholder="Ex. Restaurant"
        autoComplete="off"
        maxLength={MAX_NAME_LENGTH}
        error={errors.label?.message}
        {...register('label')}
      />
      <div className="grid grid-cols-2 gap-3">
        {FIELDS.map(({ name, label, inputMode }) => (
          <TextField
            key={name}
            label={label}
            inputMode={inputMode}
            autoComplete="off"
            placeholder={
              name === 'kcal' && suggestion !== null ? formatNumber(suggestion) : undefined
            }
            hint={
              name === 'kcal' && suggestion !== null
                ? `Laissé vide : ${formatNumber(suggestion)} kcal calculées.`
                : undefined
            }
            error={errors[name]?.message}
            {...register(name, name === 'kcal' ? undefined : { deps: ['kcal'] })}
            aria-describedby={name === 'kcal' ? undefined : RULE_ID}
          />
        ))}
      </div>
      <p id={RULE_ID} className="text-xs text-mut">
        Une macro laissée vide compte 0 g.
      </p>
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
      <Button type="submit" variant="ghost">
        Ajouter au repas
      </Button>
    </form>
  );
}
