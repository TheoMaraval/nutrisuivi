import type { DayStatus } from '../domain/dayStatus';
import { STATUS_STYLE } from './status';

/** Repère décoratif d'un statut : sa forme double la couleur ; le libellé est donné à côté en texte. */
export function StatusMarker({ status }: { status: DayStatus }) {
  return (
    <span
      aria-hidden
      data-status={status}
      className={`inline-block shrink-0 ${STATUS_STYLE[status].marker}`}
    />
  );
}
