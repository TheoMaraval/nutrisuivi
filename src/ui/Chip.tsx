import type { LucideIcon } from 'lucide-react';
import type { ButtonHTMLAttributes } from 'react';
import { rovingKeyDown } from './roving';

const BASE =
  'inline-flex min-h-11 cursor-pointer items-center gap-1.5 rounded-full border px-3.5 text-sm font-bold transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to';
const ON = 'border-transparent bg-ink text-bg';
const OFF = 'border-line bg-card text-ink hover:border-field-line';

interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  selected?: boolean;
}

/** Pastille cliquable (raccourci) ; `selected` est annoncé par `aria-pressed`. */
export function Chip({ selected = false, className = '', type = 'button', ...rest }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={`${BASE} ${selected ? ON : OFF} ${className}`}
      {...rest}
    />
  );
}

export interface ChipOption<T extends string> {
  value: T;
  label: string;
  icon?: LucideIcon;
}

interface ChipGroupProps<T extends string> {
  label: string;
  options: readonly ChipOption<T>[];
  value: T;
  onChange: (value: T) => void;
}

/** Choix unique parmi des pastilles : un groupe radio (flèches pour changer). */
export function ChipGroup<T extends string>({
  label,
  options,
  value,
  onChange,
}: ChipGroupProps<T>) {
  const values = options.map((option) => option.value);
  return (
    <div
      role="radiogroup"
      aria-label={label}
      onKeyDown={(event) => rovingKeyDown(event, values, value, onChange)}
      className="flex flex-wrap gap-2"
    >
      {options.map(({ value: optionValue, label: optionLabel, icon: Icon }) => {
        const checked = optionValue === value;
        return (
          <button
            key={optionValue}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            data-value={optionValue}
            onClick={() => onChange(optionValue)}
            className={`${BASE} ${checked ? ON : OFF}`}
          >
            {Icon && <Icon aria-hidden className="size-4" />}
            {optionLabel}
          </button>
        );
      })}
    </div>
  );
}
