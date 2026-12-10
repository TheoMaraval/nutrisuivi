import {
  isIsoDate,
  monthOf,
  periodOf,
  weekOf,
  type IsoDate,
  type Period,
  type PeriodKind,
} from '../../domain/period';

const KIND_PARAM: Record<PeriodKind, string> = { week: 'semaine', month: 'mois' };

/**
 * Période lue dans l'adresse (`?vue=mois&du=2026-11-01`) ; `du` peut être n'importe quel jour de
 * la période. Une valeur absente, invalide ou future donne la période en cours. `forcedKind`
 * ignore `vue` (l'Historique est toujours mensuel).
 */
export function readPeriod(
  params: URLSearchParams,
  today: IsoDate,
  forcedKind?: PeriodKind,
): Period {
  const kind: PeriodKind = forcedKind ?? (params.get('vue') === 'mois' ? 'month' : 'week');
  const current = periodOf(kind, today);
  const date = params.get('du');
  if (date === null || !isIsoDate(date)) return current;
  const period = periodOf(kind, date);
  return period.start > current.start ? current : period;
}

/** Paramètres d'adresse de `period` (pour `setSearchParams`) ; la période en cours n'a pas de date. */
export function periodSearch(period: Period, today: IsoDate, withKind = true): string {
  const params = new URLSearchParams();
  if (withKind) params.set('vue', KIND_PARAM[period.kind]);
  if (period.start !== periodOf(period.kind, today).start) params.set('du', period.start);
  const query = params.toString();
  return query ? `?${query}` : '';
}

/**
 * Période de l'autre vue du Bilan. Mois → semaine : la semaine du dernier jour du mois (ou
 * d'aujourd'hui pour le mois en cours). Semaine → mois : le mois où commence la semaine, ce qui
 * ramène au mois d'origine après un aller-retour ; la semaine en cours donne le mois d'aujourd'hui.
 */
export function switchPeriodKind(period: Period, kind: PeriodKind, today: IsoDate): Period {
  if (kind === period.kind) return period;
  if (kind === 'week') return weekOf(period.end < today ? period.end : today);
  const containsToday = period.start <= today && today <= period.end;
  return monthOf(containsToday ? today : period.start);
}
