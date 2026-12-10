import { useId } from 'react';
import type { DayStatus } from '../../domain/dayStatus';
import type { IsoDate, PeriodKind } from '../../domain/period';
import { chartCeiling, kcalGoalRange, type KcalBar } from '../../domain/report';
import { formatNumber } from '../../ui/format';
import { STATUS_STYLE } from '../../ui/status';
import { StatusLegend } from '../../ui/StatusLegend';
import { StatusMarker } from '../../ui/StatusMarker';
import { NBSP } from '../../ui/typography';
import { dayOfMonth, longDate, weekdayInitial } from '../shared/dayLabels';

const MONTH_TICKS = new Set(['1', '8', '15', '22', '29']);

/** Haut de barre dans la teinte foncée du statut : la hauteur reste lisible (> 3:1) sur la carte. */
const BAR_EDGE: Record<DayStatus, string> = {
  empty: 'border-status-none-ink',
  on_target: 'border-status-ok-ink',
  close: 'border-status-mid-ink',
  off_target: 'border-status-bad-ink',
};

function axisLabel(day: IsoDate, kind: PeriodKind): string {
  if (kind === 'week') return weekdayInitial(day);
  const n = dayOfMonth(day);
  return MONTH_TICKS.has(n) ? n : '';
}

function goalText({ min, max }: { min: number; max: number }): string {
  return min === max
    ? `${formatNumber(min)} kcal`
    : `de ${formatNumber(min)} à ${formatNumber(max)} kcal`;
}

interface KcalChartProps {
  bars: readonly KcalBar[];
  kind: PeriodKind;
  today: IsoDate;
  /** Moyenne des jours terminés saisis, `null` s'il n'y en a pas. */
  average: number | null;
}

/**
 * Calories par jour, colorées par statut, avec l'objectif du jour en pointillés (la ligne suit un
 * changement d'objectif). Le dessin est décoratif : les valeurs sont dans un tableau lu par les
 * lecteurs d'écran (spec §7).
 */
export function KcalChart({ bars, kind, today, average }: KcalChartProps) {
  const titleId = useId();
  const ceiling = chartCeiling(bars);
  const range = kcalGoalRange(bars);
  const percent = (value: number) => `${(value / ceiling) * 100}%`;

  return (
    <section aria-labelledby={titleId} className="rounded-card bg-card p-4 shadow-card">
      <div className="flex items-baseline justify-between gap-2">
        <h2 id={titleId} className="font-head text-lg font-bold">
          Calories
        </h2>
        <p className="text-sm font-semibold text-mut">
          moy.{' '}
          <span className="font-head font-bold text-ink tabular-nums">
            {average === null ? '–' : formatNumber(average)}
          </span>
          {NBSP}kcal
        </p>
      </div>
      <div aria-hidden className="mt-3 flex h-36 items-end gap-0.5">
        {bars.map((bar) => (
          <div key={bar.day} className="relative h-full flex-1">
            {bar.kcal !== null && (
              <div
                data-bar={bar.day}
                className={`absolute inset-x-0 bottom-0 rounded-t-md border-t-2 ${STATUS_STYLE[bar.status].dot} ${BAR_EDGE[bar.status]} ${bar.inProgress ? 'opacity-50' : ''}`}
                style={{ height: percent(bar.kcal) }}
              />
            )}
            {bar.goal !== null && (
              <div
                data-goal={bar.day}
                // Liseré couleur de carte : la ligne reste visible quand elle traverse une barre.
                className="absolute inset-x-0 border-t-2 border-dashed border-ink shadow-[0_0_0_1px_var(--card)]"
                style={{ bottom: percent(bar.goal) }}
              />
            )}
          </div>
        ))}
      </div>
      <div aria-hidden className="mt-1.5 flex gap-0.5">
        {bars.map((bar) => (
          <div key={bar.day} className="flex min-w-0 flex-1 flex-col items-center gap-1">
            {/* En vue mois, une colonne fait ~8 px à 375 px : le repère « Écart » y est rogné. */}
            <span className="flex h-1.5 max-w-full items-center overflow-hidden">
              {bar.kcal !== null && <StatusMarker status={bar.status} />}
            </span>
            <span className="text-[11px] font-bold whitespace-nowrap text-mut">
              {axisLabel(bar.day, kind)}
            </span>
          </div>
        ))}
      </div>
      {range && (
        <p
          aria-hidden
          className="mt-3 text-xs font-semibold text-mut"
        >{`Pointillés : objectif ${goalText(range)}`}</p>
      )}
      <StatusLegend statuses={['on_target', 'close', 'off_target']} className="mt-2" />
      <table className="sr-only">
        <caption>Calories par jour</caption>
        <thead>
          <tr>
            <th scope="col">Jour</th>
            <th scope="col">Calories</th>
            <th scope="col">Objectif</th>
            <th scope="col">Statut</th>
          </tr>
        </thead>
        <tbody>
          {bars
            .filter((bar) => !bar.future)
            .map((bar) => (
              <tr key={bar.day}>
                <th scope="row">{longDate(bar.day, today)}</th>
                <td>{bar.kcal === null ? '–' : `${formatNumber(bar.kcal)} kcal`}</td>
                <td>{bar.goal === null ? '–' : `${formatNumber(bar.goal)} kcal`}</td>
                <td>{`${STATUS_STYLE[bar.status].label}${bar.inProgress ? ', en cours' : ''}`}</td>
              </tr>
            ))}
        </tbody>
      </table>
    </section>
  );
}
