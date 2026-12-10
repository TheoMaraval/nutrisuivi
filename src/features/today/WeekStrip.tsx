import type { ReactNode } from 'react';
import { Link } from 'react-router';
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
const NO_GOAL_MARKER = 'my-0.5 h-0.5 w-2.5 rounded-full bg-status-none-ink';

/** Sur le jour sélectionné (fond encre), le repère prend la couleur du texte : sa forme suffit. */
function onInk(marker: string): string {
  return marker.replace(/\b(bg|border)-status-[a-z]+-ink\b/g, (_, prop: string) =>
    prop === 'bg' ? 'bg-current' : 'border-current',
  );
}

const CELL =
  'flex min-h-16 flex-col items-center justify-center gap-1 rounded-tile transition-colors duration-200';

/** Bandeau des 7 jours : initiale, numéro et pastille de statut ; le statut est aussi dit en texte. */
export function WeekStrip({ days, selected, today, noGoalDays, loading }: WeekStripProps) {
  return (
    <nav aria-label="Jours de la semaine" className="min-w-0 flex-1">
      {/* role="list" : Tailwind retire les puces, et Safari / VoiceOver ne lit alors plus une liste. */}
      <ol role="list" className="grid grid-cols-7 gap-1">
        {days.map(({ day, status, future, inProgress }) => {
          const noGoal = !future && !loading && noGoalDays?.has(day) === true;
          const description = future
            ? `${longDate(day, today)}, à venir`
            : loading
              ? longDate(day, today)
              : `${longDate(day, today)}, ${noGoal ? NO_GOAL_LABEL : STATUS_STYLE[status].label}${inProgress ? ', en cours' : ''}`;
          const isSelected = day === selected;
          const marker = future
            ? 'size-1.5 rounded-full bg-transparent'
            : loading
              ? STATUS_STYLE.empty.marker
              : noGoal
                ? NO_GOAL_MARKER
                : STATUS_STYLE[status].marker;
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
                className={isSelected ? onInk(marker) : marker}
              />
              <span className="sr-only">{description}</span>
            </>
          );
          return (
            <li key={day}>
              {future ? (
                <span className={`${CELL} text-mut opacity-50`}>{content}</span>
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
