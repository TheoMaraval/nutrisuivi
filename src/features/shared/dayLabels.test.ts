import { describe, expect, it } from 'vitest';
import { daysOf, monthOf, weekOf } from '../../domain/period';
import {
  dayOfMonth,
  dayPath,
  dayTitle,
  longDate,
  monthTitle,
  periodLabel,
  weekdayInitial,
  weekLabel,
} from './dayLabels';

describe('libellés de date', () => {
  it('écrit la date en toutes lettres, avec l’année seulement si elle diffère', () => {
    expect(longDate('2026-12-09', '2026-12-09')).toBe('Mercredi 9 décembre');
    expect(longDate('2025-12-31', '2026-01-02')).toBe('Mercredi 31 décembre 2025');
  });
  it('titre le jour : aujourd’hui, hier, puis la date', () => {
    expect(dayTitle('2026-12-09', '2026-12-09')).toBe('Aujourd’hui');
    expect(dayTitle('2026-12-08', '2026-12-09')).toBe('Hier');
    expect(dayTitle('2026-12-01', '2026-12-09')).toBe('Mardi 1er décembre');
  });
  it('nomme la semaine par son lundi', () => {
    expect(weekLabel('2026-12-07', '2026-12-09')).toBe('Semaine du 7 décembre');
    expect(weekLabel('2025-12-29', '2026-01-02')).toBe('Semaine du 29 décembre 2025');
  });
  it('donne l’initiale du jour et le numéro du mois', () => {
    expect(daysOf(weekOf('2026-12-09')).map(weekdayInitial)).toEqual([
      'L',
      'M',
      'M',
      'J',
      'V',
      'S',
      'D',
    ]);
    expect(dayOfMonth('2026-12-07')).toBe('7');
  });
  it('mène à l’accueil pour aujourd’hui, à /jour/… sinon', () => {
    expect(dayPath('2026-12-09', '2026-12-09')).toBe('/');
    expect(dayPath('2026-12-08', '2026-12-09')).toBe('/jour/2026-12-08');
  });
  it('nomme un mois, avec son année', () => {
    expect(monthTitle('2026-12-09')).toBe('Décembre 2026');
    expect(periodLabel(monthOf('2026-11-15'), '2026-12-09')).toBe('Novembre 2026');
  });
  it('nomme une semaine du bilan par ses bornes, avec l’année si elle diffère', () => {
    expect(periodLabel(weekOf('2026-12-09'), '2026-12-09')).toBe('7 – 13 déc.');
    expect(periodLabel(weekOf('2026-12-01'), '2026-12-09')).toBe('30 nov. – 6 déc.');
    expect(periodLabel(weekOf('2025-12-10'), '2026-12-09')).toBe('8 – 14 déc. 2025');
    expect(periodLabel(weekOf('2025-12-31'), '2026-12-09')).toBe('29 déc. 2025 – 4 janv. 2026');
  });
});
