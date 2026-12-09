import type { ReactNode } from 'react';

/** Message de formulaire : erreur (annoncée immédiatement) ou confirmation (annoncée poliment). */
export function FormAlert({ tone, children }: { tone: 'error' | 'success'; children: ReactNode }) {
  const style =
    tone === 'error'
      ? 'bg-status-bad-bg text-status-bad-ink'
      : 'bg-status-ok-bg text-status-ok-ink';
  return (
    <p
      role={tone === 'error' ? 'alert' : 'status'}
      className={`rounded-control px-3.5 py-3 text-sm font-semibold ${style}`}
    >
      {children}
    </p>
  );
}
