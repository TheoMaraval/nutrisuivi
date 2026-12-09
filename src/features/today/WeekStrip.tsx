import type { ReactNode } from 'react';
import { Link } from 'react-router';
import type { DayStatus } from '../../domain/dayStatus';
import type { IsoDate } from '../../domain/period';
import type { DayEvaluation } from '../../domain/stats';
import { STATUS_STYLE } from '../../ui/status';
import { dayOfMonth, dayPath, longDate, weekdayInitial } from '../shared/dayLabels';

interface WeekStripProps {
  /** Les 7 jours de la semaine affichée, du lundi au dimanche. */
  days: readonly DayEvaluation[];
  selected: IsoDate;
  today: IsoDate;
  /** Jours avec des repas mais sans objectif en vigueur : « Sans objectif », et non « Rien saisi ». */
  noGoalDays?: ReadonlySet<IsoDate>;
  /** Repas pas encore chargés : aucun statut n'est annoncé. */
  loading?: boolean;
}

const NO_GOAL_LABEL = 'Sans objectif';
const NO_GOAL_MARKER = 'h-0.5 w-2.5 rounded-full bg-status-none';

/** Un statut = une couleur et une forme : plein (cible), anneau (proche), barre (écart). */
const MARKER: Record<DayStatus, string> = {
  empty: 'size-1.5 rounded-full bg-status-none',
  on_target: 'size-1.5 rounded-full bg-status-ok',
  close: 'size-1.5 rounded-full border-2 border-status-mid bg-transparent',
  off_target: 'h-1.5 w-3 rounded-sm bg-status-bad',
};

const CELL =
  'flex min-h-16 flex-col items-center justify-center gap-1 rounded-tile transition-colors duration-200';

/** Bandeau des 7 jours : initiale, numéro et pastille de statut ; le statut est aussi dit en texte. */
export function WeekStrip({ days, selected, today, noGoalDays, loading }: WeekStripProps) {
  return (
    <nav aria-label="Jours de la semaine" className="min-w-0 flex-1">
      <ol className="grid grid-cols-7 gap-1">
        {days.map(({ day, status, future, inProgress }) => {
          const noGoal = !future && !loading && noGoalDays?.has(day) === true;
          const description = future
            ? `${longDate(day, today)}, à venir`
            : loading
              ? longDate(day, today)
              : `${longDate(day, today)}, ${noGoal ? NO_GOAL_LABEL : STATUS_STYLE[status].label}${inProgress ? ', en cours' : ''}`;
          const content: ReactNode = (
            <>
              <span aria-hidden className="text-[11px] font-bold uppercase opacity-80">
                {weekdayInitial(day)}
              </span>
              <span aria-hidden className="font-head text-base font-bold tabular-nums">
                {dayOfMonth(day)}
              </span>
              <span
                aria-hidden
                data-status={future ? 'future' : loading ? 'loading' : noGoal ? 'no_goal' : status}
                className={
                  future
                    ? 'size-1.5 rounded-full bg-transparent'
                    : loading
                      ? MARKER.empty
                      : noGoal
                        ? NO_GOAL_MARKER
                        : MARKER[status]
                }
              />
              <span className="sr-only">{description}</span>
            </>
          );
          const isSelected = day === selected;
          return (
            <li key={day}>
              {future ? (
                <span aria-disabled="true" className={`${CELL} text-mut opacity-50`}>
                  {content}
                </span>
              ) : (
                <Link
                  to={dayPath(day, today)}
                  aria-current={isSelected ? 'date' : undefined}
                  className={`${CELL} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-to ${isSelected ? 'bg-ink text-bg' : 'text-ink hover:bg-track'}`}
                >
                  {content}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}
