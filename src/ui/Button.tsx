import { Loader2 } from 'lucide-react';
import type { ButtonHTMLAttributes, MouseEvent } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'ghost' | 'danger';
  loading?: boolean;
}

const VARIANTS = {
  primary: 'bg-linear-to-br from-cta-from to-cta-to text-on-cta shadow-card',
  ghost: 'border border-line bg-card text-ink',
  danger: 'bg-status-bad-ink text-bg shadow-card',
} as const;

/**
 * Pendant `loading`, le bouton n'est pas désactivé nativement (il garderait sinon le focus perdu) :
 * il est marqué `aria-disabled` et ignore l'activation, y compris l'envoi implicite par Entrée.
 */
export function Button({
  variant = 'primary',
  loading = false,
  disabled,
  type = 'button',
  className = '',
  children,
  onClick,
  ...rest
}: ButtonProps) {
  function handleClick(event: MouseEvent<HTMLButtonElement>) {
    if (loading) {
      event.preventDefault();
      return;
    }
    onClick?.(event);
  }

  return (
    <button
      type={type}
      disabled={disabled}
      aria-disabled={loading || undefined}
      aria-busy={loading || undefined}
      className={`inline-flex min-h-12 cursor-pointer items-center justify-center gap-2 rounded-control px-5 font-head text-base font-bold transition-opacity duration-200 hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to disabled:cursor-not-allowed disabled:opacity-60 aria-disabled:cursor-not-allowed aria-disabled:opacity-60 ${VARIANTS[variant]} ${className}`}
      onClick={handleClick}
      {...rest}
    >
      {loading && (
        <>
          <Loader2 aria-hidden className="size-5 animate-spin motion-reduce:animate-none" />
          <span className="sr-only">Envoi en cours…</span>
        </>
      )}
      {children}
    </button>
  );
}
