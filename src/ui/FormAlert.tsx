import type { ReactNode, Ref } from 'react';

/** Message de formulaire : erreur (annoncée immédiatement) ou confirmation (annoncée poliment). */
export function FormAlert({
  tone,
  children,
  ref,
  tabIndex,
}: {
  tone: 'error' | 'success';
  children: ReactNode;
  /** Pour déplacer le focus sur le message (avec `tabIndex={-1}`) quand il remplace l'élément cliqué. */
  ref?: Ref<HTMLParagraphElement>;
  tabIndex?: number;
}) {
  const style =
    tone === 'error'
      ? 'bg-status-bad-bg text-status-bad-ink'
      : 'bg-status-ok-bg text-status-ok-ink';
  return (
    <p
      ref={ref}
      tabIndex={tabIndex}
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-control px-3.5 py-3 text-sm font-semibold outline-hidden ${style}`}
    >
      {children}
    </p>
  );
}
