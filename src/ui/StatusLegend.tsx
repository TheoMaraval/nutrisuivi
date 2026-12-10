import type { DayStatus } from '../domain/dayStatus';
import { STATUS_STYLE } from './status';
import { StatusMarker } from './StatusMarker';

const ALL: readonly DayStatus[] = ['on_target', 'close', 'off_target', 'empty'];

/** Légende : chaque forme de repère avec son libellé. */
export function StatusLegend({
  statuses = ALL,
  className = '',
}: {
  statuses?: readonly DayStatus[];
  className?: string;
}) {
  return (
    <ul
      role="list"
      aria-label="Légende des statuts"
      className={`flex flex-wrap justify-center gap-x-4 gap-y-1 text-xs font-semibold text-mut ${className}`}
    >
      {statuses.map((status) => (
        <li key={status} className="flex items-center gap-1.5">
          <StatusMarker status={status} />
          {STATUS_STYLE[status].label}
        </li>
      ))}
    </ul>
  );
}
