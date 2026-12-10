import type { DayStatus } from '../../domain/dayStatus';
import {
  BASE_NUTRIENTS,
  NUTRIENT_LABELS,
  roundNutrient,
  type Nutrients,
} from '../../domain/nutrients';
import { formatNumber } from '../../ui/format';
import { nutrientColor } from '../../ui/nutrientColors';
import { Rings, type RingDatum } from '../../ui/Rings';
import { STATUS_STYLE } from '../../ui/status';
import { NBSP } from '../../ui/typography';

interface DaySummaryCardProps {
  totals: Nutrients;
  /** `null` : aucun objectif ne s'applique à ce jour. */
  goal: Nutrients | null;
  status: DayStatus;
  inProgress: boolean;
}

/** Anneaux kcal, protéines, lipides, glucides (de l'extérieur vers l'intérieur). */
export function dayRings(totals: Nutrients, goal: Nutrients): RingDatum[] {
  return BASE_NUTRIENTS.map((key) => ({
    key,
    label: NUTRIENT_LABELS[key],
    unit: key === 'kcal' ? 'kcal' : 'g',
    value: totals[key],
    target: goal[key],
    ...nutrientColor(key),
  }));
}

const CARD = 'rounded-card bg-card p-4 shadow-card';

export function DaySummaryCard({ totals, goal, status, inProgress }: DaySummaryCardProps) {
  if (!goal) {
    return (
      <section aria-label="Résumé du jour" className={CARD}>
        <p className="text-xs font-semibold text-mut">Consommé</p>
        <p className="font-head text-4xl font-bold leading-none tabular-nums">
          {formatNumber(totals.kcal)}
          <span className="font-body text-sm font-semibold text-mut">{NBSP}kcal</span>
        </p>
        <p className="mt-2 text-sm text-mut">Aucun objectif ce jour-là.</p>
      </section>
    );
  }

  const style = STATUS_STYLE[status];
  const badge = inProgress && status !== 'empty' ? `En cours · ${style.label}` : style.label;
  // Comparé à la précision affichée (kcal entières) : jamais « Dépassement 0 ».
  const remaining = roundNutrient('kcal', goal.kcal) - roundNutrient('kcal', totals.kcal);
  return (
    <section aria-label="Résumé du jour" className={`flex items-center gap-4 ${CARD}`}>
      <Rings data={dayRings(totals, goal)} size={150} className="shrink-0" />
      <div className="min-w-0">
        <p className="text-xs font-semibold text-mut">
          {remaining >= 0 ? 'Restant' : 'Dépassement'}
        </p>
        <p className="font-head text-4xl font-bold leading-none tabular-nums">
          {remaining >= 0 ? formatNumber(remaining) : `+${formatNumber(-remaining)}`}
        </p>
        <p className="text-xs font-semibold text-mut">sur {formatNumber(goal.kcal)} kcal</p>
        <p
          className={`mt-2 inline-block rounded-full px-2.5 py-1 text-xs font-bold ${style.badge}`}
        >
          {badge}
        </p>
      </div>
    </section>
  );
}
