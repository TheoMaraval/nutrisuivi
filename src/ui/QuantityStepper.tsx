import { Minus, Plus } from 'lucide-react';
import { MAX_QUANTITY_G } from '../domain/limits';
import { Chip } from './Chip';
import { formatNumber } from './format';
import { NumberField } from './NumberField';

interface QuantityStepperProps {
  /** Quantité en grammes, > 0. */
  value: number;
  onChange: (quantityG: number) => void;
  /** Voir `NumberField` : la quantité saisie est invalide (`false`) ou le redevient (`true`). */
  onValidityChange?: (valid: boolean) => void;
  /** Portion habituelle de l'aliment, proposée en premier raccourci. */
  portionG?: number | null;
  step?: number;
}

const SHORTCUTS_G = [50, 100, 150];
const STEP_BUTTON =
  'grid size-12 shrink-0 cursor-pointer place-items-center rounded-control bg-track text-ink transition-opacity duration-200 hover:opacity-80 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to disabled:cursor-not-allowed disabled:opacity-40';

function roundTenth(value: number): number {
  return Math.round(value * 10) / 10;
}

/** Quantité en grammes : −/+ par pas de 10 g, saisie directe, raccourcis portion / 50 / 100 / 150 g. */
export function QuantityStepper({
  value,
  onChange,
  onValidityChange,
  portionG = null,
  step = 10,
}: QuantityStepperProps) {
  const shortcuts = [...new Set([...(portionG ? [portionG] : []), ...SHORTCUTS_G])];
  return (
    <div>
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          aria-label={`Moins ${step} g`}
          disabled={value <= step}
          onClick={() => onChange(roundTenth(value - step))}
          className={STEP_BUTTON}
        >
          <Minus aria-hidden className="size-5" />
        </button>
        <NumberField
          label="Quantité (g)"
          hideLabel
          decimals={1}
          max={MAX_QUANTITY_G}
          positive
          required
          value={value}
          onValueChange={(quantity) => {
            if (quantity !== null) onChange(quantity);
          }}
          onValidityChange={onValidityChange}
          unit="g"
          className="min-w-0 flex-1"
          inputClassName="h-14 text-center font-head text-3xl font-bold"
        />
        <button
          type="button"
          aria-label={`Plus ${step} g`}
          disabled={value + step > MAX_QUANTITY_G}
          onClick={() => onChange(roundTenth(value + step))}
          className={STEP_BUTTON}
        >
          <Plus aria-hidden className="size-5" />
        </button>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-2">
        {shortcuts.map((grams) => (
          <Chip key={grams} selected={value === grams} onClick={() => onChange(grams)}>
            {formatNumber(grams, 1)} g{grams === portionG ? ' · portion' : ''}
          </Chip>
        ))}
      </div>
    </div>
  );
}
