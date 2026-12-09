import { useEffect, useEffectEvent, useId, useState, type ChangeEvent } from 'react';
import { amountToText, parseAmount, type AmountRules } from './numberInput';

interface NumberFieldProps extends AmountRules {
  /** Nom accessible complet (« Protéines (g) »). */
  label: string;
  /** Libellé visible plus court ; le nom complet reste annoncé. */
  shortLabel?: string;
  /** Libellé seulement annoncé, pas affiché. */
  hideLabel?: boolean;
  value: number | null;
  /** Appelé pour chaque saisie valide, et seulement pour celles-là. */
  onValueChange: (value: number | null) => void;
  /**
   * Appelé quand l'erreur affichée apparaît (`false`) ou disparaît (`true`, y compris au démontage
   * d'un champ en erreur) : le texte invalide n'est jamais transmis, le parent doit le savoir.
   */
  onValidityChange?: (valid: boolean) => void;
  unit?: string;
  hint?: string;
  placeholder?: string;
  className?: string;
  inputClassName?: string;
}

/**
 * Champ numérique au clavier français. Le texte saisi reste tel quel pendant la frappe (« 8, ») ;
 * une valeur changée de l'extérieur (recalcul, « Rétablir ») remplace le texte.
 */
export function NumberField({
  label,
  shortLabel,
  hideLabel = false,
  value,
  onValueChange,
  onValidityChange,
  unit,
  hint,
  placeholder,
  className,
  inputClassName = '',
  ...rules
}: NumberFieldProps) {
  const id = useId();
  const messageId = `${id}-message`;
  const [text, setText] = useState(() => amountToText(value));
  const [shown, setShown] = useState(value);
  const [error, setError] = useState<string | null>(null);

  // Ajustement pendant le rendu (et non dans un effet) : pas de rendu intermédiaire périmé.
  if (!Object.is(value, shown)) {
    setShown(value);
    const parsed = parseAmount(text, rules);
    if (!parsed.ok || parsed.value !== value) {
      setText(amountToText(value));
      setError(null);
    }
  }

  const invalid = error !== null;
  const reportValidity = useEffectEvent((valid: boolean) => onValidityChange?.(valid));
  useEffect(() => {
    if (!invalid) return;
    reportValidity(false);
    return () => reportValidity(true);
  }, [invalid]);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const next = event.target.value;
    setText(next);
    const parsed = parseAmount(next, rules);
    if (!parsed.ok) {
      setError(parsed.error);
      return;
    }
    setError(null);
    setShown(parsed.value);
    if (!Object.is(parsed.value, value)) onValueChange(parsed.value);
  }

  const message = error ?? hint;
  return (
    <div className={className}>
      <label
        htmlFor={id}
        className={hideLabel ? 'sr-only' : 'mb-1 block text-xs font-semibold text-mut'}
      >
        {shortLabel && !hideLabel ? (
          <>
            <span aria-hidden="true">{shortLabel}</span>
            <span className="sr-only">{label}</span>
          </>
        ) : (
          label
        )}
      </label>
      <div className="relative">
        <input
          id={id}
          type="text"
          inputMode={rules.decimals === 0 ? 'numeric' : 'decimal'}
          autoComplete="off"
          value={text}
          placeholder={placeholder}
          onChange={handleChange}
          aria-invalid={error ? true : undefined}
          aria-describedby={message ? messageId : undefined}
          className={`h-11 w-full rounded-control border border-field-line bg-bg px-3 text-base font-semibold tabular-nums text-ink outline-hidden transition-colors duration-200 placeholder:text-mut focus-visible:border-brand-to focus-visible:ring-2 focus-visible:ring-brand-from/40 aria-invalid:border-status-bad ${unit ? 'pr-9' : ''} ${inputClassName}`}
        />
        {unit && (
          <span
            aria-hidden
            className="pointer-events-none absolute inset-y-0 right-3 grid place-items-center text-sm font-semibold text-mut"
          >
            {unit}
          </span>
        )}
      </div>
      {message && (
        <p
          id={messageId}
          className={
            error ? 'mt-1 text-xs font-semibold text-status-bad-ink' : 'mt-1 text-xs text-mut'
          }
        >
          {message}
        </p>
      )}
    </div>
  );
}
