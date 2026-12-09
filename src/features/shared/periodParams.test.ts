import { describe, expect, it } from 'vitest';
import { monthOf, weekOf } from '../../domain/period';
import { periodSearch, readPeriod } from './periodParams';

const TODAY = '2026-12-09';
const params = (query: string) => new URLSearchParams(query);

describe('readPeriod', () => {
  it('donne la semaine en cours par défaut', () => {
    expect(readPeriod(params(''), TODAY)).toEqual(weekOf(TODAY));
  });
  it('lit la vue et un jour quelconque de la période', () => {
    expect(readPeriod(params('vue=mois&du=2026-11-15'), TODAY)).toEqual(monthOf('2026-11-15'));
    expect(readPeriod(params('vue=semaine&du=2026-12-02'), TODAY)).toEqual(weekOf('2026-11-30'));
  });
  it('impose le type de période demandé', () => {
    expect(readPeriod(params('vue=semaine&du=2026-10-15'), TODAY, 'month')).toEqual(
      monthOf('2026-10-01'),
    );
  });
  it('ramène une date invalide ou future à la période en cours', () => {
    expect(readPeriod(params('vue=mois&du=2026-02-30'), TODAY)).toEqual(monthOf(TODAY));
    expect(readPeriod(params('vue=mois&du=2027-01-05'), TODAY)).toEqual(monthOf(TODAY));
    expect(readPeriod(params('du=2026-12-14'), TODAY)).toEqual(weekOf(TODAY));
  });
});

describe('periodSearch', () => {
  it('omet la date de la période en cours', () => {
    expect(periodSearch(weekOf(TODAY), TODAY)).toBe('?vue=semaine');
    expect(periodSearch(monthOf(TODAY), TODAY, false)).toBe('');
  });
  it('écrit la vue et le premier jour d’une autre période', () => {
    expect(periodSearch(monthOf('2026-11-15'), TODAY)).toBe('?vue=mois&du=2026-11-01');
    expect(periodSearch(weekOf('2026-12-02'), TODAY, false)).toBe('?du=2026-11-30');
  });
  it('fait l’aller-retour avec readPeriod', () => {
    const period = weekOf('2026-10-14');
    expect(readPeriod(params(periodSearch(period, TODAY)), TODAY)).toEqual(period);
  });
});
