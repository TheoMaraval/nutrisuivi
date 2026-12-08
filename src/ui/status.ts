import type { DayStatus } from '../domain/dayStatus';

/** Libellé et classes Tailwind d'un statut : la couleur n'est jamais le seul indicateur. */
export const STATUS_STYLE: Record<DayStatus, { label: string; badge: string; dot: string }> = {
  empty: {
    label: 'Rien saisi',
    badge: 'bg-status-none-bg text-status-none-ink',
    dot: 'bg-status-none',
  },
  on_target: {
    label: 'Dans la cible',
    badge: 'bg-status-ok-bg text-status-ok-ink',
    dot: 'bg-status-ok',
  },
  close: { label: 'Proche', badge: 'bg-status-mid-bg text-status-mid-ink', dot: 'bg-status-mid' },
  off_target: {
    label: 'Écart',
    badge: 'bg-status-bad-bg text-status-bad-ink',
    dot: 'bg-status-bad',
  },
};
