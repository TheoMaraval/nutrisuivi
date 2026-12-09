import { describe, expect, it } from 'vitest';
import {
  addDaysIso,
  calendarWeeks,
  daysOf,
  fromIsoDate,
  isIsoDate,
  monthOf,
  periodOf,
  shiftPeriod,
  toIsoDate,
  weekOf,
} from './period';

describe('dates ISO', () => {
  it('formate une date locale en yyyy-MM-dd', () => {
    expect(toIsoDate(new Date(2026, 11, 8, 23, 30))).toBe('2026-12-08');
  });
  it('ajoute ou retire des jours en traversant les mois', () => {
    expect(addDaysIso('2026-12-01', -1)).toBe('2026-11-30');
    expect(addDaysIso('2026-12-31', 1)).toBe('2027-01-01');
  });
});

describe('isIsoDate', () => {
  it('accepte une date calendaire yyyy-MM-dd', () => {
    expect(isIsoDate('2026-12-08')).toBe(true);
  });
  it.each(['2026-13-01', '2026-02-30', '', '20261208', '2026-12-08T10:00:00Z'])(
    'refuse « %s »',
    (value) => {
      expect(isIsoDate(value)).toBe(false);
    },
  );
});

describe('validation des dates ISO', () => {
  it('fromIsoDate refuse une date inexistante', () => {
    expect(() => fromIsoDate('2026-02-30')).toThrow(RangeError);
  });
  it('addDaysIso refuse une date mal formée', () => {
    expect(() => addDaysIso('nope', 1)).toThrow(RangeError);
  });
});

describe('weekOf', () => {
  it('commence le lundi et finit le dimanche', () => {
    expect(weekOf('2026-12-08')).toEqual({ kind: 'week', start: '2026-12-07', end: '2026-12-13' });
    expect(weekOf('2026-12-13')).toEqual({ kind: 'week', start: '2026-12-07', end: '2026-12-13' });
  });
});

describe('monthOf', () => {
  it('couvre le mois civil, années bissextiles comprises', () => {
    expect(monthOf('2026-02-10')).toEqual({
      kind: 'month',
      start: '2026-02-01',
      end: '2026-02-28',
    });
    expect(monthOf('2028-02-10').end).toBe('2028-02-29');
    expect(monthOf('2026-12-08').end).toBe('2026-12-31');
  });
});

describe('periodOf', () => {
  it('choisit la semaine ou le mois', () => {
    expect(periodOf('week', '2026-12-08')).toEqual(weekOf('2026-12-08'));
    expect(periodOf('month', '2026-12-08')).toEqual(monthOf('2026-12-08'));
  });
});

describe('shiftPeriod', () => {
  it('décale une semaine', () => {
    expect(shiftPeriod(weekOf('2026-12-08'), -1)).toEqual({
      kind: 'week',
      start: '2026-11-30',
      end: '2026-12-06',
    });
  });
  it('décale un mois', () => {
    expect(shiftPeriod(monthOf('2026-12-08'), 1)).toEqual({
      kind: 'month',
      start: '2027-01-01',
      end: '2027-01-31',
    });
  });
});

describe('daysOf', () => {
  it('liste chaque jour de la période', () => {
    expect(daysOf(weekOf('2026-12-08'))).toEqual([
      '2026-12-07',
      '2026-12-08',
      '2026-12-09',
      '2026-12-10',
      '2026-12-11',
      '2026-12-12',
      '2026-12-13',
    ]);
    expect(daysOf(monthOf('2026-02-01'))).toHaveLength(28);
  });
});

describe('calendarWeeks', () => {
  it('commence le lundi et complète la dernière semaine (décembre 2026)', () => {
    const weeks = calendarWeeks(monthOf('2026-12-09'));
    expect(weeks).toHaveLength(5);
    expect(weeks[0]).toEqual([
      null,
      '2026-12-01',
      '2026-12-02',
      '2026-12-03',
      '2026-12-04',
      '2026-12-05',
      '2026-12-06',
    ]);
    expect(weeks[4]).toEqual([
      '2026-12-28',
      '2026-12-29',
      '2026-12-30',
      '2026-12-31',
      null,
      null,
      null,
    ]);
  });
  it('tient sur 6 semaines pour un mois qui commence un dimanche (novembre 2026)', () => {
    const weeks = calendarWeeks(monthOf('2026-11-15'));
    expect(weeks).toHaveLength(6);
    expect(weeks[0]).toEqual([null, null, null, null, null, null, '2026-11-01']);
    expect(weeks[5]).toEqual(['2026-11-30', null, null, null, null, null, null]);
  });
  it('tient sur 4 semaines pleines pour février 2027', () => {
    const weeks = calendarWeeks(monthOf('2027-02-10'));
    expect(weeks).toHaveLength(4);
    expect(weeks.flat()).not.toContain(null);
    expect(weeks[0][0]).toBe('2027-02-01');
  });
});
