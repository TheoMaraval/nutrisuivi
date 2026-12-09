import type { KeyboardEvent } from 'react';

const DELTAS: Record<string, number> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 };

/**
 * Navigation aux flèches dans un groupe à sélection unique (radios, onglets) : sélectionne
 * l'option voisine (en boucle) et lui donne le focus. Les options portent `data-value`.
 */
export function rovingKeyDown<T extends string>(
  event: KeyboardEvent<HTMLElement>,
  values: readonly T[],
  current: T,
  onChange: (value: T) => void,
): void {
  if (event.altKey || event.ctrlKey || event.metaKey) return; // Alt+← : retour du navigateur
  const delta = DELTAS[event.key];
  if (!delta) return;
  event.preventDefault();
  const index = values.indexOf(current);
  const next = values[(index + delta + values.length) % values.length];
  onChange(next);
  event.currentTarget.querySelector<HTMLElement>(`[data-value="${next}"]`)?.focus();
}
