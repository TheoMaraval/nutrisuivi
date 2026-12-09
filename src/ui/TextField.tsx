import { useId, type InputHTMLAttributes, type Ref } from 'react';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  ref?: Ref<HTMLInputElement>;
}

/** Champ libellé, texte en 16 px (pas de zoom iOS) ; l'erreur remplace l'aide et décrit le champ. */
export function TextField({
  label,
  hint,
  error,
  id,
  className,
  ref,
  'aria-describedby': extraDescribedBy,
  ...input
}: TextFieldProps) {
  const autoId = useId();
  const inputId = id ?? autoId;
  const messageId = `${inputId}-message`;
  const message = error ?? hint;
  // Le message du champ, puis les descriptions supplémentaires fournies par l’appelant.
  const describedBy = [message ? messageId : undefined, extraDescribedBy].filter(Boolean).join(' ');

  return (
    <div className={className}>
      <label htmlFor={inputId} className="mb-1.5 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input
        ref={ref}
        id={inputId}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy || undefined}
        className="h-12 w-full rounded-control border border-field-line bg-bg px-3.5 text-base text-ink outline-hidden transition-colors duration-200 placeholder:text-mut focus-visible:border-brand-to focus-visible:ring-2 focus-visible:ring-brand-from/40 aria-invalid:border-status-bad"
        {...input}
      />
      {message && (
        <p
          id={messageId}
          className={
            error ? 'mt-1.5 text-sm font-semibold text-status-bad-ink' : 'mt-1.5 text-xs text-mut'
          }
        >
          {message}
        </p>
      )}
    </div>
  );
}
