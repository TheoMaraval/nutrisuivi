import type { DayStatus } from '../domain/dayStatus';

export interface StatusStyle {
  label: string;
  badge: string;
  dot: string;
  /**
   * Repère : une forme (point plein, anneau, barre, trait gris) dans la teinte foncée du statut,
   * lisible à plus de 3:1 sur la carte comme sur le fond teinté d'un jour du calendrier.
   */
  marker: string;
}

/** Libellé et classes Tailwind d'un statut : la couleur n'est jamais le seul indicateur. */
export const STATUS_STYLE: Record<DayStatus, StatusStyle> = {
  empty: {
    label: 'Rien saisi',
    badge: 'bg-status-none-bg text-status-none-ink',
    dot: 'bg-status-none',
    marker: 'my-0.5 h-0.5 w-2 rounded-full bg-status-none-ink', // 6 px de haut, comme les autres
  },
  on_target: {
    label: 'Dans la cible',
    badge: 'bg-status-ok-bg text-status-ok-ink',
    dot: 'bg-status-ok',
    marker: 'size-1.5 rounded-full bg-status-ok-ink',
  },
  close: {
    label: 'Proche',
    badge: 'bg-status-mid-bg text-status-mid-ink',
    dot: 'bg-status-mid',
    marker: 'size-1.5 rounded-full border-2 border-status-mid-ink bg-transparent',
  },
  off_target: {
    label: 'Écart',
    badge: 'bg-status-bad-bg text-status-bad-ink',
    dot: 'bg-status-bad',
    marker: 'h-1.5 w-3 rounded-sm bg-status-bad-ink',
  },
};
