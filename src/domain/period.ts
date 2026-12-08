import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  parseISO,
  startOfMonth,
  startOfWeek,
} from 'date-fns';

/** Date locale au format yyyy-MM-dd (comparable lexicographiquement). */
export type IsoDate = string;
export type PeriodKind = 'week' | 'month';
export interface Period {
  kind: PeriodKind;
  start: IsoDate;
  end: IsoDate;
}

const WEEK = { weekStartsOn: 1 } as const;

export function toIsoDate(date: Date): IsoDate {
  return format(date, 'yyyy-MM-dd');
}

export function fromIsoDate(date: IsoDate): Date {
  return parseISO(date);
}

export function addDaysIso(date: IsoDate, days: number): IsoDate {
  return toIsoDate(addDays(fromIsoDate(date), days));
}

export function weekOf(date: IsoDate): Period {
  const d = fromIsoDate(date);
  return {
    kind: 'week',
    start: toIsoDate(startOfWeek(d, WEEK)),
    end: toIsoDate(endOfWeek(d, WEEK)),
  };
}

export function monthOf(date: IsoDate): Period {
  const d = fromIsoDate(date);
  return { kind: 'month', start: toIsoDate(startOfMonth(d)), end: toIsoDate(endOfMonth(d)) };
}

export function periodOf(kind: PeriodKind, date: IsoDate): Period {
  return kind === 'week' ? weekOf(date) : monthOf(date);
}

export function shiftPeriod(period: Period, delta: number): Period {
  const start = fromIsoDate(period.start);
  return period.kind === 'week'
    ? weekOf(toIsoDate(addWeeks(start, delta)))
    : monthOf(toIsoDate(addMonths(start, delta)));
}

export function daysOf(period: Period): IsoDate[] {
  return eachDayOfInterval({ start: fromIsoDate(period.start), end: fromIsoDate(period.end) }).map(
    toIsoDate,
  );
}
