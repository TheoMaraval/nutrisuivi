import { Link } from 'react-router';
import { calendarWeeks, type IsoDate, type Period } from '../../domain/period';
import type { DayEvaluation } from '../../domain/stats';
import { STATUS_STYLE } from '../../ui/status';
import { StatusMarker } from '../../ui/StatusMarker';
import { dayOfMonth, dayPath, longDate, monthTitle } from '../shared/dayLabels';

const WEEKDAYS = [
  ['L', 'lundi'],
  ['M', 'mardi'],
  ['M', 'mercredi'],
  ['J', 'jeudi'],
  ['V', 'vendredi'],
  ['S', 'samedi'],
  ['D', 'dimanche'],
] as const;

/**
 * Case d'un jour : 44 × 44 px (spec §7), numéro et repère de statut ; contour de focus intérieur.
 *
 * Le contour de focus est intérieur (dehors, il déborde sur la case voisine à 375 px), donc posé sur le fond du statut :
 * il prend la couleur du texte pour rester à 3:1 minimum. Décalé de 6 px, il laisse un espace avec l'anneau du jour
 * en cours (au bord) : le jour focalisé s'en distingue, et un jour en cours focalisé montre un double anneau.
 * Le contenu (≈ 28 px de haut) laisse 8 px en haut et en bas de la case de 44 px : le contour (4 à 6 px) ne le recouvre pas.
 */
const CELL =
  'mx-auto flex size-11 flex-col items-center justify-center gap-0.5 rounded-control transition-[background-color,box-shadow] duration-200';

interface MonthCalendarProps {
  month: Period;
  /** Statut de chaque jour du mois ; `null` pendant le chargement (aucun statut annoncé). */
  evaluations: readonly DayEvaluation[] | null;
  today: IsoDate;
}

/** Calendrier mensuel coloré par statut ; un jour passé ou le jour en cours ouvre l'écran Jour. */
export function MonthCalendar({ month, evaluations, today }: MonthCalendarProps) {
  const byDay = new Map((evaluations ?? []).map((e) => [e.day, e]));
  return (
    <table className="w-full table-fixed border-separate border-spacing-x-0 border-spacing-y-1">
      <caption className="sr-only">{monthTitle(month.start)}</caption>
      <thead>
        <tr>
          {WEEKDAYS.map(([short, long]) => (
            <th key={long} scope="col" className="pb-1 text-[11px] font-bold text-mut">
              <span aria-hidden>{short}</span>
              <span className="sr-only">{long}</span>
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {calendarWeeks(month).map((week, row) => (
          <tr key={`${month.start}-${row}`}>
            {week.map((day, column) => (
              <td key={day ?? `vide-${column}`} className="p-0 text-center">
                {day && (
                  <DayCell
                    day={day}
                    evaluation={byDay.get(day)}
                    loading={evaluations === null}
                    today={today}
                  />
                )}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

interface DayCellProps {
  day: IsoDate;
  evaluation: DayEvaluation | undefined;
  loading: boolean;
  today: IsoDate;
}

function DayCell({ day, evaluation, loading, today }: DayCellProps) {
  const future = day > today;
  const inProgress = day === today;
  const status = evaluation?.status ?? 'empty';
  const description = future
    ? `${longDate(day, today)}, à venir`
    : loading
      ? longDate(day, today)
      : `${longDate(day, today)}, ${STATUS_STYLE[status].label}${inProgress ? ', en cours' : ''}`;
  const content = (
    <>
      <span aria-hidden className="font-head text-sm font-bold tabular-nums">
        {dayOfMonth(day)}
        {dayOfMonth(day) === '1' && <sup className="text-[0.6em]">er</sup>}
      </span>
      {future || loading ? (
        <span aria-hidden className="h-1.5" />
      ) : (
        <StatusMarker status={status} />
      )}
      <span className="sr-only">{description}</span>
    </>
  );
  if (future) {
    return <span className={`${CELL} text-mut opacity-50`}>{content}</span>;
  }
  const tone =
    loading || status === 'empty'
      ? 'text-ink hover:bg-track'
      : `${STATUS_STYLE[status].badge} ${inProgress ? '' : 'hover:ring-2 hover:ring-current hover:ring-inset'}`;
  return (
    <Link
      to={dayPath(day, today)}
      aria-current={inProgress ? 'date' : undefined}
      className={`${CELL} ${tone} ${inProgress ? 'ring-2 ring-ink ring-inset' : ''} focus-visible:outline-2 focus-visible:-outline-offset-[6px] focus-visible:outline-current`}
    >
      {content}
    </Link>
  );
}
