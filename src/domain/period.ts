import {
  addDays,
  addMonths,
  addWeeks,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  getISODay,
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

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/** Vrai si `value` est une date calendaire valide au format strict yyyy-MM-dd. */
export function isIsoDate(value: string): value is IsoDate {
  if (!ISO_DATE.test(value)) return false;
  const parsed = parseISO(value);
  return !Number.isNaN(parsed.getTime()) && toIsoDate(parsed) === value;
}

export function fromIsoDate(date: IsoDate): Date {
  if (!isIsoDate(date)) throw new RangeError(`Date ISO invalide : « ${date} »`);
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

/**
 * Semaines d'un mois pour un calendrier qui commence le lundi : 4 à 6 lignes de 7 cases, `null`
 * pour les cases hors du mois.
 */
export function calendarWeeks(period: Period): Array<Array<IsoDate | null>> {
  const lead = getISODay(fromIsoDate(period.start)) - 1; // lundi → 0, dimanche → 6
  const cells: Array<IsoDate | null> = [
    ...Array.from({ length: lead }, () => null),
    ...daysOf(period),
  ];
  while (cells.length % 7 !== 0) cells.push(null);
  const weeks: Array<Array<IsoDate | null>> = [];
  for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
  return weeks;
}
