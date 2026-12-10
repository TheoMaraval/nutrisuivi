import { useId, type Ref, type SelectHTMLAttributes } from 'react';

interface SelectFieldProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label: string;
  options: readonly { value: string; label: string }[];
  error?: string;
  ref?: Ref<HTMLSelectElement>;
}

/** Liste déroulante native libellée, même apparence que TextField (16 px, pas de zoom iOS). */
export function SelectField({
  label,
  options,
  error,
  id,
  className,
  ref,
  'aria-describedby': extraDescribedBy,
  ...select
}: SelectFieldProps) {
  const autoId = useId();
  const selectId = id ?? autoId;
  const messageId = `${selectId}-message`;
  const describedBy = [error ? messageId : undefined, extraDescribedBy].filter(Boolean).join(' ');
  return (
    <div className={className}>
      <label htmlFor={selectId} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className="h-12 w-full cursor-pointer rounded-control border border-field-line bg-bg px-3 text-base text-ink outline-hidden transition-colors duration-200 focus-visible:border-brand-to focus-visible:ring-2 focus-visible:ring-brand-from/40 aria-invalid:border-status-bad"
        {...select}
      >
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error && (
        <p id={messageId} className="mt-1.5 text-sm font-semibold text-status-bad-ink">
          {error}
        </p>
      )}
    </div>
  );
}
